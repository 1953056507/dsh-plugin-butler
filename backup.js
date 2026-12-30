// Host-side backup storage and restore for Plugin Butler.
//
// A backup is a local directory under DSH_HOME/plugin-butler-backups/<id>/:
//   backup.json   snapshot metadata (plugin id, version, enabled state, ...)
//   package/      the installed plugin package files (no .git/node_modules)
//
// Restore never edits the profile by hand. It packs the backed-up package
// into a tarball under the profile and asks DSH's official pluginManager to
// install it, so compatibility checks, pnpm, locking and HMR still own the
// profile mutation. Existing extra plugins are never removed.

import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { cp, mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { basename, isAbsolute, join, resolve } from "node:path";

const SELF_NAME = "dsh-plugin-butler";
const ROOT_DIRNAME = "plugin-butler-backups";
const RESTORE_CACHE_DIRNAME = ".plugin-butler-restored";
const BACKUP_SCHEMA = 1;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_DIAGNOSTIC_LENGTH = 500;

const ROUTE_LIST = "/plugin-butler/backups";
const ROUTE_CREATE = "/plugin-butler/backups/create";
const ROUTE_RESTORE = "/plugin-butler/backups/restore";
const ROUTE_DELETE = "/plugin-butler/backups/delete";
const ROUTE_GIT_STATUS = "/plugin-butler/backups/git";
const ROUTE_GIT_CONFIG = "/plugin-butler/backups/git/config";
const ROUTE_GIT_PUSH = "/plugin-butler/backups/git/push";
const ROUTE_GIT_LIST = "/plugin-butler/backups/git/list";
const ROUTE_GIT_PULL = "/plugin-butler/backups/git/pull";
const ROUTE_GIT_DELETE = "/plugin-butler/backups/git/delete";
const GIT_CONFIG_FILENAME = "git-config.json";
const GIT_STATUS_FILENAME = "git-status.json";
const GIT_WORK_DIRNAME = ".git-work";
const GIT_REMOTE_DIRNAME = "plugin-butler-backups";
const GIT_DEFAULT_BRANCH = "plugin-butler-backups";
const GIT_TIMEOUT_MS = 180 * 1000;
const GIT_WORK_BRANCH = "plugin-butler-sync";

class BackupError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function warn(ctx, message, error) {
  const suffix = error === undefined ? "" : `: ${error instanceof Error ? error.message : String(error)}`;
  try {
    if (typeof ctx.logger?.warn === "function") ctx.logger.warn(`[plugin-butler] ${message}${suffix}`);
    else console.warn(`[plugin-butler] ${message}${suffix}`);
  } catch {
    // A diagnostic must never break the request.
  }
}

function sendJson(res, status, body, extraHeaders = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(text),
    "cache-control": "no-store",
    ...extraHeaders
  });
  res.end(text);
}

async function readBody(req, cap) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > cap) throw new BackupError(413, "BODY_TOO_LARGE", "request body is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function readJson(req) {
  const text = await readBody(req, MAX_BODY_BYTES);
  try {
    const value = JSON.parse(text);
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("not an object");
    }
    return value;
  } catch {
    throw new BackupError(400, "BAD_JSON", "request body must be a JSON object");
  }
}

function isSafeBackupId(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{7,64}$/i.test(value);
}

function isSafePluginName(value) {
  return typeof value === "string" && value.length <= 214
    && /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/i.test(value)
    && !value.split("/").includes("..");
}

function isSafeVersion(value) {
  return typeof value === "string" && value.length > 0 && value.length <= 128
    && !/[\u0000-\u001f\u007f]/.test(value);
}

function sourceKind(source) {
  if (typeof source !== "string") return "registry";
  const lower = source.trim().toLowerCase();
  if (lower.startsWith("link:")) return "link";
  if (lower.startsWith("file:")) return "file";
  if (/^(?:git\+|git:|github:|gitlab:|bitbucket:|ssh:|https?:\/\/)/.test(lower)) return "git";
  if (/^[a-z]:[\\/]/.test(lower) || lower.startsWith("/") || lower.startsWith(".")) return "path";
  return "registry";
}

function cloneMeta(meta) {
  if (meta === null || typeof meta !== "object") return undefined;
  try {
    const json = JSON.stringify(meta);
    if (json.length > 16 * 1024) return undefined;
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

function backupRoot(ctx) {
  const home = ctx.profileContext?.home;
  if (typeof home !== "string" || home.length === 0) {
    throw new BackupError(500, "NO_DSH_HOME", "DSH home directory is unavailable");
  }
  return join(home, ROOT_DIRNAME);
}

function backupDir(ctx, id) {
  if (!isSafeBackupId(id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
  return join(backupRoot(ctx), id);
}

function publicRecord(record) {
  return {
    id: record.id,
    createdAt: record.createdAt,
    sizeBytes: record.sizeBytes,
    plugin: {
      name: record.plugin.name,
      version: record.plugin.version,
      enabled: record.plugin.enabled,
      sourceKind: record.plugin.sourceKind,
      ...(record.plugin.meta === undefined ? {} : { meta: record.plugin.meta })
    }
  };
}

function validateRecord(record, id) {
  if (record === null || typeof record !== "object") return false;
  if (record.schemaVersion !== BACKUP_SCHEMA || record.id !== id) return false;
  if (typeof record.createdAt !== "string" || Number.isNaN(Date.parse(record.createdAt))) return false;
  if (!Number.isSafeInteger(record.sizeBytes) || record.sizeBytes < 0) return false;
  const plugin = record.plugin;
  if (plugin === null || typeof plugin !== "object") return false;
  if (!isSafePluginName(plugin.name) || !isSafeVersion(plugin.version)) return false;
  if (typeof plugin.enabled !== "boolean") return false;
  return true;
}

async function readRecord(ctx, id) {
  const dir = backupDir(ctx, id);
  let record;
  try {
    record = JSON.parse(await readFile(join(dir, "backup.json"), "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist");
    throw new BackupError(500, "BACKUP_UNREADABLE", "backup metadata cannot be read");
  }
  if (!validateRecord(record, id)) throw new BackupError(500, "BACKUP_CORRUPT", "backup metadata is invalid");
  return { dir, record };
}

function compareSnapshotAge(left, right) {
  return Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id.localeCompare(right.id);
}

// Retention policy: a plugin has only one local backup. When several exist
// (for example after upgrading from 1.3.0), keep the requested snapshot or
// the newest one for each plugin and remove the rest.
async function pruneLocalBackups(ctx, { keepIds = [] } = {}) {
  const root = backupRoot(ctx);
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw error;
  }
  const requested = new Set(keepIds.filter(isSafeBackupId));
  const groups = new Map();
  for (const entry of entries) {
    if (!entry.isDirectory() || !isSafeBackupId(entry.name)) continue;
    try {
      const { record } = await readRecord(ctx, entry.name);
      const list = groups.get(record.plugin.name) ?? [];
      list.push(record);
      groups.set(record.plugin.name, list);
    } catch (error) {
      warn(ctx, `ignored an unreadable backup entry (${entry.name})`, error);
    }
  }
  const removed = [];
  for (const records of groups.values()) {
    const requestedRecords = records.filter((record) => requested.has(record.id));
    const candidates = requestedRecords.length > 0 ? requestedRecords : records;
    const keeper = candidates.slice().sort(compareSnapshotAge).at(-1);
    for (const record of records) {
      if (record.id === keeper.id) continue;
      try {
        await rm(join(root, record.id), { recursive: true, force: false });
        removed.push(record.id);
      } catch (error) {
        warn(ctx, `could not remove the old local backup ${record.id}`, error);
      }
    }
  }
  return removed;
}

async function listBackups(ctx) {
  await pruneLocalBackups(ctx);
  const root = backupRoot(ctx);
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw new BackupError(500, "BACKUP_LIST_FAILED", "backup directory cannot be read");
  }
  const backups = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isSafeBackupId(entry.name)) continue;
    try {
      const { record } = await readRecord(ctx, entry.name);
      backups.push(publicRecord(record));
    } catch (error) {
      warn(ctx, `ignored an unreadable backup entry (${entry.name})`, error);
    }
  }
  backups.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id.localeCompare(left.id));
  return backups;
}

async function measureDirectory(path) {
  let total = 0;
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const child = join(path, entry.name);
    if (entry.isDirectory()) total += await measureDirectory(child);
    else {
      try {
        total += (await stat(child)).size;
      } catch {
        // A dangling symlink still occupies its directory entry; ignore its size.
      }
    }
  }
  return total;
}

function shouldCopyPackageEntry(source) {
  const name = basename(source);
  // Git history and installed dependencies are not part of the package
  // payload. pnpm resolves declared dependencies again on installation.
  return name !== ".git" && name !== "node_modules" && name !== ".DS_Store";
}

async function resolveInstalledPackage(ctx, name) {
  let bundle;
  try {
    const listed = await ctx.pluginManager.listBundles({ names: [name] });
    bundle = Array.isArray(listed) ? listed[0] : undefined;
  } catch {
    throw new BackupError(500, "PLUGIN_LIST_FAILED", "DSH plugin list could not be read");
  }
  if (bundle === undefined) throw new BackupError(404, "PLUGIN_NOT_FOUND", "plugin is not known to this profile");
  if (bundle.name !== name || bundle.installed !== true || bundle.availability !== "profile") {
    throw new BackupError(400, "NOT_BACKUPABLE", "only installed profile plugins can be backed up");
  }
  if (bundle.official === true || name === SELF_NAME || name.startsWith("@deepseek-ai/dsh-")) {
    throw new BackupError(400, "NOT_BACKUPABLE", "this plugin is protected from Plugin Butler backups");
  }
  const packageLink = join(ctx.profileContext.dir, "node_modules", ...name.split("/"));
  let sourceDir;
  try {
    sourceDir = await realpath(packageLink);
  } catch {
    throw new BackupError(409, "SOURCE_MISSING", "the installed plugin files could not be found");
  }
  let manifest;
  try {
    manifest = JSON.parse(await readFile(join(sourceDir, "package.json"), "utf8"));
  } catch {
    throw new BackupError(409, "SOURCE_UNREADABLE", "the installed plugin package.json could not be read");
  }
  if (manifest?.name !== name || !isSafeVersion(manifest?.version)) {
    throw new BackupError(409, "SOURCE_INVALID", "the installed plugin package manifest does not match");
  }
  return { bundle, sourceDir, manifest };
}

async function createBackup(ctx, name) {
  if (!isSafePluginName(name)) throw new BackupError(400, "BAD_PLUGIN_NAME", "invalid plugin name");
  const { bundle, sourceDir, manifest } = await resolveInstalledPackage(ctx, name);
  const root = backupRoot(ctx);
  await mkdir(root, { recursive: true });
  const id = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}`;
  const tempDir = join(root, `.tmp-${id}`);
  const finalDir = join(root, id);
  const createdAt = new Date().toISOString();
  try {
    await mkdir(tempDir, { recursive: true });
    await cp(sourceDir, join(tempDir, "package"), {
      recursive: true,
      force: false,
      errorOnExist: true,
      dereference: false,
      filter: shouldCopyPackageEntry
    });
    const sizeBytes = await measureDirectory(join(tempDir, "package"));
    const record = {
      schemaVersion: BACKUP_SCHEMA,
      id,
      createdAt,
      sizeBytes,
      plugin: {
        name,
        version: manifest.version,
        enabled: bundle.enabled === true,
        sourceKind: sourceKind(bundle.source),
        ...(typeof bundle.source === "string" ? { originalSource: bundle.source } : {}),
        ...(cloneMeta(bundle.meta) === undefined ? {} : { meta: cloneMeta(bundle.meta) })
      }
    };
    await writeFile(join(tempDir, "backup.json"), JSON.stringify(record, null, 2), "utf8");
    await rename(tempDir, finalDir);
    const replaced = await pruneLocalBackups(ctx, { keepIds: [id] });
    return { ...publicRecord(record), replaced };
  } catch (error) {
    try {
      await rm(tempDir, { recursive: true, force: true });
    } catch {
      // Best-effort cleanup of an unfinished backup.
    }
    if (error instanceof BackupError) throw error;
    warn(ctx, `failed to create a backup for ${name}`, error);
    throw new BackupError(500, "BACKUP_CREATE_FAILED", "the plugin files could not be copied into a backup");
  }
}

function runTar(args) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn("tar", args, { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      if (stderr.length < 4000) stderr += chunk.toString();
    });
    child.on("error", rejectPromise);
    child.on("close", (code) => {
      if (code === 0) resolvePromise();
      else rejectPromise(new Error(`tar exited with ${String(code)}: ${stderr.trim().slice(0, 1000)}`));
    });
  });
}

async function backupPackageIsValid(dir, record) {
  try {
    const manifest = JSON.parse(await readFile(join(dir, "package", "package.json"), "utf8"));
    const info = await stat(join(dir, "package"));
    return info.isDirectory() && manifest?.name === record.plugin.name && manifest?.version === record.plugin.version;
  } catch {
    return false;
  }
}

async function ensureRestoreArchive(ctx, dir, record) {
  if (!(await backupPackageIsValid(dir, record))) {
    throw new BackupError(409, "BACKUP_INCOMPLETE", "the backup package files are missing or damaged");
  }
  const cacheDir = join(ctx.profileContext.dir, RESTORE_CACHE_DIRNAME);
  await mkdir(cacheDir, { recursive: true });
  const digest = createHash("sha256").update(`${record.id}\0${record.plugin.name}\0${record.plugin.version}`, "utf8").digest("hex").slice(0, 24);
  const archive = join(cacheDir, `${digest}.tgz`);
  try {
    const existing = await stat(archive);
    if (existing.isFile() && existing.size > 0) return archive;
  } catch {
    // Build the archive below.
  }
  const temp = join(cacheDir, `.tmp-${digest}-${randomBytes(4).toString("hex")}.tgz`);
  try {
    await runTar(["-czf", temp, "-C", dir, "package"]);
    await rm(archive, { force: true });
    await rename(temp, archive);
    return archive;
  } catch (error) {
    try {
      await rm(temp, { force: true });
    } catch {
      // Ignore cleanup failure; the original error is reported.
    }
    warn(ctx, "could not package a backup for restore", error);
    throw new BackupError(500, "BACKUP_ARCHIVE_FAILED", "the backup could not be prepared for installation");
  }
}

function diagnostic(result) {
  const error = result?.error;
  if (error === null || typeof error !== "object") return "";
  const text = typeof error.diagnostic === "string" && error.diagnostic.trim().length > 0
    ? error.diagnostic.trim()
    : typeof error.message === "string" ? error.message.trim() : "";
  return text.slice(0, MAX_DIAGNOSTIC_LENGTH);
}

function failureFromChange(result, message) {
  const reason = typeof result?.error?.code === "string" ? result.error.code : "operation-error";
  const detail = diagnostic(result);
  return new BackupError(409, "RESTORE_FAILED", message, {
    reason,
    ...(detail.length > 0 ? { diagnostic: detail } : {}),
    application: result?.application ?? "failed"
  });
}

async function restoreBackup(ctx, id) {
  const { dir, record } = await readRecord(ctx, id);
  const plugin = record.plugin;
  const manager = ctx.pluginManager;
  let existing;
  try {
    const listed = await manager.listBundles({ names: [plugin.name] });
    existing = Array.isArray(listed) ? listed[0] : undefined;
  } catch {
    throw new BackupError(500, "PLUGIN_LIST_FAILED", "DSH plugin list could not be read");
  }

  if (existing?.installed === true) {
    if (existing.version !== plugin.version) {
      throw new BackupError(409, "VERSION_CONFLICT", "another version of this plugin is currently installed", {
        currentVersion: existing.version ?? null,
        backupVersion: plugin.version
      });
    }
    if (existing.enabled === plugin.enabled) {
      return {
        status: "already-installed",
        plugin: { name: plugin.name, version: plugin.version, enabled: plugin.enabled },
        application: "unchanged"
      };
    }
    const change = await manager.setBundleEnabled(plugin.name, plugin.enabled);
    if (change.application === "failed" || change.application === "cancelled") {
      throw failureFromChange(change, "DSH could not restore the plugin's enabled state");
    }
    return {
      status: "state-restored",
      plugin: { name: plugin.name, version: plugin.version, enabled: plugin.enabled },
      application: change.application,
      ...(change.restartReason === undefined ? {} : { restartReason: change.restartReason })
    };
  }

  const archive = await ensureRestoreArchive(ctx, dir, record);
  const spec = archive.replaceAll("\\", "/");
  const change = await manager.installBundle(spec, {
    enabled: plugin.enabled,
    expected: { name: plugin.name, version: plugin.version }
  });
  if (change.application === "failed" || change.application === "cancelled") {
    throw failureFromChange(change, "DSH plugin manager could not install this backup");
  }
  let after;
  try {
    const listed = await manager.listBundles({ names: [plugin.name] });
    after = Array.isArray(listed) ? listed[0] : undefined;
  } catch {
    after = undefined;
  }
  if (after?.installed !== true || after.version !== plugin.version) {
    throw new BackupError(500, "RESTORE_UNVERIFIED", "DSH reported success but the backed-up plugin is not installed");
  }
  return {
    status: "restored",
    plugin: { name: plugin.name, version: plugin.version, enabled: after.enabled === true },
    application: change.application,
    ...(change.restartReason === undefined ? {} : { restartReason: change.restartReason })
  };
}

async function deleteBackup(ctx, id) {
  const { dir } = await readRecord(ctx, id);
  try {
    await rm(dir, { recursive: true, force: false });
  } catch (error) {
    if (error?.code === "ENOENT") throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist");
    throw new BackupError(500, "BACKUP_DELETE_FAILED", "the backup could not be removed");
  }
}

// ---------------------------------------------------------------------------
// Optional private Git repository mirror
// ---------------------------------------------------------------------------

function validateGitRemote(value) {
  if (typeof value !== "string") throw new BackupError(400, "GIT_BAD_REMOTE", "repository URL must be a string");
  const remote = value.trim();
  if (remote.length === 0 || remote.length > 2048 || /[\u0000-\u001f\u007f]/.test(remote) || remote.startsWith("-")) {
    throw new BackupError(400, "GIT_BAD_REMOTE", "invalid repository URL");
  }
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(remote)) {
    let url;
    try {
      url = new URL(remote);
    } catch {
      throw new BackupError(400, "GIT_BAD_REMOTE", "invalid repository URL");
    }
    if (url.protocol === "https:") {
      if (url.username || url.password) throw new BackupError(400, "GIT_REMOTE_CREDENTIALS", "credentials must not be embedded in the repository URL");
      if (url.pathname === "" || url.pathname === "/") throw new BackupError(400, "GIT_BAD_REMOTE", "repository URL must name a repository");
      return remote;
    }
    if (url.protocol === "ssh:") {
      if (url.password) throw new BackupError(400, "GIT_REMOTE_CREDENTIALS", "passwords must not be embedded in the repository URL");
      return remote;
    }
    if (url.protocol === "file:") return remote;
    throw new BackupError(400, "GIT_BAD_REMOTE", "use an HTTPS, SSH or file:// repository URL");
  }
  if (/^[^@\s/:]+@[^:\s]+:.+$/.test(remote)) return remote;
  if (isAbsolute(remote)) return remote;
  throw new BackupError(400, "GIT_BAD_REMOTE", "use an HTTPS or SSH Git URL, or an absolute local repository path");
}

function validateGitBranch(value) {
  if (typeof value !== "string") throw new BackupError(400, "GIT_BAD_BRANCH", "branch name must be a string");
  const branch = value.trim();
  if (branch.length === 0 || branch.length > 120 || !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch)
      || branch.includes("..") || branch.includes("//") || branch.includes("@{") || branch.endsWith("/")
      || branch.endsWith(".") || branch.endsWith(".lock")) {
    throw new BackupError(400, "GIT_BAD_BRANCH", "invalid Git branch name");
  }
  return branch;
}

function validateGitProxy(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new BackupError(400, "GIT_BAD_PROXY", "proxy URL must be a string");
  const proxy = value.trim();
  if (proxy.length === 0) return "";
  if (proxy.length > 1024 || /[\u0000-\u001f\u007f\s]/.test(proxy) || proxy.startsWith("-")) {
    throw new BackupError(400, "GIT_BAD_PROXY", "invalid proxy URL");
  }
  let url;
  try {
    url = new URL(proxy);
  } catch {
    throw new BackupError(400, "GIT_BAD_PROXY", "invalid proxy URL");
  }
  if (!["http:", "https:", "socks5:", "socks5h:"].includes(url.protocol)) {
    throw new BackupError(400, "GIT_BAD_PROXY", "proxy must use http, https, socks5 or socks5h");
  }
  if (url.username || url.password) throw new BackupError(400, "GIT_PROXY_CREDENTIALS", "proxy credentials must not be stored in the plugin");
  if (!url.hostname) throw new BackupError(400, "GIT_BAD_PROXY", "invalid proxy URL");
  return proxy;
}

function gitConfigPath(ctx) {
  return join(backupRoot(ctx), GIT_CONFIG_FILENAME);
}

function gitStatusPath(ctx) {
  return join(backupRoot(ctx), GIT_STATUS_FILENAME);
}

async function readGitConfig(ctx) {
  let raw;
  try {
    raw = JSON.parse(await readFile(gitConfigPath(ctx), "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") {
      return { remote: "", branch: GIT_DEFAULT_BRANCH, autoPush: true, proxy: "" };
    }
    throw new BackupError(500, "GIT_CONFIG_INVALID", "Git backup configuration cannot be read");
  }
  try {
    return {
      remote: validateGitRemote(raw?.remote),
      branch: validateGitBranch(raw?.branch === undefined ? GIT_DEFAULT_BRANCH : raw.branch),
      autoPush: raw?.autoPush !== false,
      proxy: validateGitProxy(raw?.proxy)
    };
  } catch (error) {
    if (error instanceof BackupError) throw new BackupError(500, "GIT_CONFIG_INVALID", "Git backup configuration is invalid");
    throw error;
  }
}

async function readGitStatus(ctx) {
  try {
    const value = JSON.parse(await readFile(gitStatusPath(ctx), "utf8"));
    if (value !== null && typeof value === "object") return value;
  } catch {
    // Missing or malformed status is reported as "never pushed".
  }
  return {};
}

async function writeGitStatus(ctx, patch) {
  const root = backupRoot(ctx);
  await mkdir(root, { recursive: true });
  const previous = await readGitStatus(ctx);
  const next = { ...previous, ...patch };
  const target = gitStatusPath(ctx);
  const temp = join(root, `.tmp-status-${randomBytes(6).toString("hex")}`);
  await writeFile(temp, JSON.stringify(next, null, 2), "utf8");
  try {
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

async function gitInfo(ctx) {
  const config = await readGitConfig(ctx);
  const status = await readGitStatus(ctx);
  const sameTarget = status.lastBranch === config.branch;
  return {
    configured: config.remote.length > 0,
    remote: config.remote,
    branch: config.branch,
    autoPush: config.autoPush,
    proxy: config.proxy,
    lastPushAt: sameTarget && typeof status.lastPushAt === "string" ? status.lastPushAt : null,
    lastCommit: sameTarget && typeof status.lastCommit === "string" ? status.lastCommit : null,
    lastError: sameTarget && typeof status.lastError === "string" ? status.lastError : null
  };
}

async function saveGitConfig(ctx, body) {
  const config = {
    remote: validateGitRemote(body.remote),
    branch: validateGitBranch(body.branch === undefined || body.branch === "" ? GIT_DEFAULT_BRANCH : body.branch),
    autoPush: body.autoPush !== false,
    proxy: validateGitProxy(body.proxy)
  };
  if (body.autoPush !== undefined && typeof body.autoPush !== "boolean") {
    throw new BackupError(400, "GIT_BAD_CONFIG", "autoPush must be a boolean");
  }
  const root = backupRoot(ctx);
  await mkdir(root, { recursive: true });
  const target = gitConfigPath(ctx);
  const temp = join(root, `.tmp-config-${randomBytes(6).toString("hex")}`);
  await writeFile(temp, JSON.stringify(config, null, 2), "utf8");
  try {
    await rm(target, { force: true });
    await rename(temp, target);
  } catch (error) {
    await rm(temp, { force: true });
    throw new BackupError(500, "GIT_CONFIG_SAVE_FAILED", "Git backup configuration could not be saved");
  }
  await rm(gitStatusPath(ctx), { force: true }).catch(() => {});
  return config;
}

function redactGitText(value, remote) {
  let text = String(value ?? "").trim();
  if (typeof remote === "string" && remote.length > 0) text = text.split(remote).join("<remote>");
  text = text.replace(/https?:\/\/[^/\s@]+@/gi, "https://<redacted>@");
  text = text.replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "<redacted>");
  text = text.replace(/([?&](?:token|access_token|auth|key|signature|sig)=)[^&\s]+/gi, "$1<redacted>");
  return text.slice(0, 800);
}

function runGit(args, { cwd, timeoutMs = GIT_TIMEOUT_MS, proxy = "" } = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    let child;
    try {
      // HTTP/1.1 and a larger send buffer avoid receive-pack failures seen
      // with some local HTTP proxies for larger pushes. Both are per invocation.
      child = spawn(
        "git",
        ["-c", "http.version=HTTP/1.1", "-c", "http.postBuffer=524288000", ...args],
        {
          cwd,
          windowsHide: true,
          stdio: ["ignore", "pipe", "pipe"],
          env: {
            ...process.env,
            GIT_TERMINAL_PROMPT: "0",
            GCM_INTERACTIVE: "never",
            LC_ALL: "C",
            LANG: "C",
            ...(typeof proxy === "string" && proxy.length > 0
              ? { HTTPS_PROXY: proxy, HTTP_PROXY: proxy, https_proxy: proxy, http_proxy: proxy }
              : {})
          }
        }
      );
    } catch (error) {
      rejectPromise(error);
      return;
    }
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill();
      } catch {
        // The process may already have exited.
      }
    }, timeoutMs);
    child.stdout.on("data", (chunk) => {
      if (stdout.length < 1024 * 1024) stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      if (stderr.length < 1024 * 1024) stderr += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      rejectPromise(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolvePromise({ code, stdout, stderr, timedOut });
    });
  });
}

function classifyGitFailure(result) {
  const text = `${result?.stderr ?? ""}\n${result?.stdout ?? ""}`.toLowerCase();
  if (result?.timedOut || /timed out|timeout/.test(text)) return ["GIT_TIMEOUT", 504];
  if (/authentication failed|could not read username|could not read password|permission denied|repository not found|access denied|terminal prompts disabled|http basic: access denied|\b(?:401|403)\b/.test(text)) {
    return ["GIT_AUTH_FAILED", 502];
  }
  if (/unable to access|could not resolve host|failed to connect|connection refused|connection reset|network is unreachable|ssl|tls|proxy|operation too slow/.test(text)) {
    return ["GIT_NETWORK", 502];
  }
  return ["GIT_FAILED", 500];
}

function gitFailure(action, result, remote) {
  const detail = redactGitText(`${result?.stderr ?? ""}\n${result?.stdout ?? ""}`.trim() || `exit code ${String(result?.code ?? "unknown")}`, remote);
  if (result?.timedOut && !detail.includes("timed out")) {
    return new BackupError(504, "GIT_TIMEOUT", `Git ${action} timed out`, { detail });
  }
  const [code, status] = classifyGitFailure(result);
  return new BackupError(status, code, `Git ${action} failed`, { detail });
}

async function runGitChecked(args, { cwd, remote, action, timeoutMs, proxy } = {}) {
  let result;
  try {
    result = await runGit(args, { cwd, timeoutMs, proxy });
  } catch (error) {
    throw new BackupError(500, "GIT_NOT_AVAILABLE", "the git executable is not available", {
      detail: redactGitText(error instanceof Error ? error.message : String(error), remote)
    });
  }
  if (result.timedOut || result.code !== 0) throw gitFailure(action ?? "operation", result, remote);
  return result;
}

function gitWorkDir(ctx) {
  return join(backupRoot(ctx), GIT_WORK_DIRNAME);
}

async function initializeGitWorkDir(workDir, remote, proxy) {
  await rm(workDir, { recursive: true, force: true });
  await mkdir(workDir, { recursive: true });
  await runGitChecked(["init", "-q"], { cwd: workDir, remote, proxy, action: "init" });
  await runGitChecked(["remote", "add", "origin", remote], { cwd: workDir, remote, proxy, action: "configure remote" });
  await runGitChecked(["config", "core.autocrlf", "false"], { cwd: workDir, remote, proxy, action: "configure repository" });
  await runGitChecked(["config", "core.eol", "lf"], { cwd: workDir, remote, proxy, action: "configure repository" });
  await runGitChecked(["symbolic-ref", "HEAD", `refs/heads/${GIT_WORK_BRANCH}`], { cwd: workDir, remote, proxy, action: "configure branch" });
}

async function remoteBranchExists(remote, branch, cwd, proxy) {
  let result;
  try {
    result = await runGit(["ls-remote", "--exit-code", "--heads", remote, `refs/heads/${branch}`], { cwd, proxy });
  } catch (error) {
    throw new BackupError(500, "GIT_NOT_AVAILABLE", "the git executable is not available", {
      detail: redactGitText(error instanceof Error ? error.message : String(error), remote)
    });
  }
  if (result.timedOut) throw gitFailure("connect", result, remote);
  if (result.code === 0) return true;
  if (result.code === 2) return false;
  throw gitFailure("connect", result, remote);
}

async function prepareGitWorkDir(ctx, config, { createIfMissing = true } = {}) {
  const root = backupRoot(ctx);
  await mkdir(root, { recursive: true });
  const workDir = gitWorkDir(ctx);
  let hasRepository = false;
  try {
    hasRepository = (await stat(join(workDir, ".git"))).isDirectory();
  } catch {
    hasRepository = false;
  }
  const exists = await remoteBranchExists(config.remote, config.branch, hasRepository ? workDir : root, config.proxy);
  if (!exists) {
    if (!createIfMissing) return { workDir, empty: true, remoteHead: null };
    await initializeGitWorkDir(workDir, config.remote, config.proxy);
    return { workDir, empty: true, remoteHead: null };
  }
  if (hasRepository) {
    await runGitChecked(["remote", "set-url", "origin", config.remote], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "configure remote" });
  } else {
    await initializeGitWorkDir(workDir, config.remote, config.proxy);
  }
  await runGitChecked(["fetch", "--no-tags", "origin", `refs/heads/${config.branch}`], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "fetch" });
  const remoteHead = (await runGitChecked(["rev-parse", "--verify", "FETCH_HEAD"], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "read remote revision" })).stdout.trim();
  await runGitChecked(["checkout", "-f", "-B", GIT_WORK_BRANCH, "FETCH_HEAD"], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "checkout" });
  await runGitChecked(["reset", "--hard", "FETCH_HEAD"], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "refresh worktree" });
  await runGitChecked(["clean", "-fdx"], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "clean worktree" });
  return { workDir, empty: false, remoteHead };
}

function isNonFastForward(result) {
  const text = `${result?.stdout ?? ""}\n${result?.stderr ?? ""}`;
  return /non-fast-forward|fetch first|stale info|force-with-lease|\[rejected\]|failed to push some refs|cannot lock ref/i.test(text);
}

// Every successful sync publishes an orphan commit containing only the current
// snapshot set. The branch therefore has a single commit and no previous
// package versions. --force-with-lease is pinned to the revision fetched at
// the start of this attempt, so a concurrent update rejects the push and the
// caller refetches, re-merges and retries instead of overwriting it blindly.
async function stageAndPush(ctx, config, workDir, message, { expectedRemoteHead = null } = {}) {
  await runGitChecked(["add", "-A", "--", GIT_REMOTE_DIRNAME], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "stage backups" });
  const diff = await runGit(["diff", "--cached", "--quiet"], { cwd: workDir, proxy: config.proxy });
  if (diff.timedOut) throw gitFailure("inspect changes", diff, config.remote);
  if (diff.code !== 0 && diff.code !== 1) throw gitFailure("inspect changes", diff, config.remote);
  if (diff.code === 0) {
    return { status: "up-to-date", commit: expectedRemoteHead };
  }
  const tree = (await runGitChecked(["write-tree"], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "build snapshot tree" })).stdout.trim();
  const commit = (await runGitChecked([
    "-c", "user.name=plugin-butler",
    "-c", "user.email=plugin-butler@localhost",
    "-c", "commit.gpgsign=false",
    "commit-tree", tree, "-m", message
  ], { cwd: workDir, remote: config.remote, proxy: config.proxy, action: "commit latest snapshot" })).stdout.trim();
  const ref = `refs/heads/${config.branch}`;
  const pushArgs = ["push"];
  if (expectedRemoteHead !== null) pushArgs.push(`--force-with-lease=${ref}:${expectedRemoteHead}`);
  pushArgs.push("origin", `${commit}:${ref}`);
  const push = await runGit(pushArgs, { cwd: workDir, proxy: config.proxy });
  if (push.timedOut || push.code !== 0) {
    if (!push.timedOut && isNonFastForward(push)) return { status: "conflict" };
    throw gitFailure("push", push, config.remote);
  }
  return { status: "pushed", commit };
}

async function discardGitWorkDir(ctx) {
  try {
    await rm(gitWorkDir(ctx), { recursive: true, force: true });
  } catch (error) {
    warn(ctx, "could not discard the temporary Git cache after pushing", error);
  }
}

async function copyLocalSnapshotToWork(ctx, workDir, id) {
  const { dir, record } = await readRecord(ctx, id);
  if (!(await backupPackageIsValid(dir, record))) {
    throw new BackupError(409, "BACKUP_INCOMPLETE", "the local backup package files are missing or damaged");
  }
  const parent = join(workDir, GIT_REMOTE_DIRNAME);
  const destination = join(parent, id);
  await mkdir(parent, { recursive: true });
  await rm(destination, { recursive: true, force: true });
  await cp(dir, destination, { recursive: true, force: false, errorOnExist: true });
  return record;
}

async function readValidRemoteSnapshots(workDir) {
  const remoteRoot = join(workDir, GIT_REMOTE_DIRNAME);
  let entries;
  try {
    entries = await readdir(remoteRoot, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw new BackupError(500, "GIT_REMOTE_READ_FAILED", "the Git backups directory could not be read");
  }
  const records = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isSafeBackupId(entry.name)) continue;
    const dir = join(remoteRoot, entry.name);
    try {
      const record = await readRemoteRecord(dir, entry.name);
      if (await backupPackageIsValid(dir, record)) records.push(record);
    } catch {
      // Ignore an unrelated or damaged directory on the backup branch.
    }
  }
  return records;
}

// Reconcile a checked-out branch so its working tree has at most one valid
// snapshot per plugin. New local snapshots win ties against remote ones; an
// actually newer remote snapshot is never replaced by an older local copy.
// Legacy duplicate directories from 1.3.0 are collapsed to the newest one.
async function retainLatestRemoteSnapshots(ctx, workDir, incomingRecords) {
  const remoteRoot = join(workDir, GIT_REMOTE_DIRNAME);
  const remoteRecords = await readValidRemoteSnapshots(workDir);
  const incomingLatest = new Map();
  for (const record of incomingRecords) {
    const previous = incomingLatest.get(record.plugin.name);
    if (!previous || compareSnapshotAge(record, previous) >= 0) incomingLatest.set(record.plugin.name, record);
  }
  const winners = new Map();
  for (const record of remoteRecords) {
    const previous = winners.get(record.plugin.name);
    if (!previous || compareSnapshotAge(record, previous.record) > 0) winners.set(record.plugin.name, { record, incoming: false });
  }
  for (const [name, record] of incomingLatest) {
    const previous = winners.get(name);
    if (!previous || compareSnapshotAge(record, previous.record) >= 0) winners.set(name, { record, incoming: true });
  }
  const existingIds = new Set(remoteRecords.map((record) => record.id));
  const removed = [];
  for (const record of remoteRecords) {
    const winner = winners.get(record.plugin.name);
    if (winner.record.id === record.id) continue;
    await rm(join(remoteRoot, record.id), { recursive: true, force: true });
    removed.push(record.id);
  }
  const promoted = [];
  for (const winner of winners.values()) {
    if (!winner.incoming) continue;
    promoted.push(winner.record.id);
    if (!existingIds.has(winner.record.id)) await copyLocalSnapshotToWork(ctx, workDir, winner.record.id);
  }
  return {
    incomingKept: promoted.length,
    skippedIncoming: incomingLatest.size - promoted.length,
    removed
  };
}

async function rememberGitError(ctx, config, error) {
  const detail = error instanceof BackupError
    ? (typeof error.extra.detail === "string" && error.extra.detail.length > 0 ? error.extra.detail : error.message)
    : "Git operation failed";
  try {
    await writeGitStatus(ctx, {
      lastBranch: config.branch,
      lastError: detail.slice(0, 800),
      lastErrorAt: new Date().toISOString()
    });
  } catch {
    // Status reporting is best-effort.
  }
}

async function pushSnapshotSet(ctx, ids, { actionLabel = "sync latest backups" } = {}) {
  const config = await readGitConfig(ctx);
  if (config.remote.length === 0) throw new BackupError(409, "GIT_NOT_CONFIGURED", "no Git backup repository is configured");
  if (!Array.isArray(ids) || ids.length === 0) throw new BackupError(409, "NO_LOCAL_BACKUPS", "there are no local backups to push");
  const unique = Array.from(new Set(ids));
  for (const id of unique) if (!isSafeBackupId(id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
  const incomingRecords = [];
  for (const id of unique) incomingRecords.push((await readRecord(ctx, id)).record);
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const prepared = await prepareGitWorkDir(ctx, config, { createIfMissing: true });
      const retention = await retainLatestRemoteSnapshots(ctx, prepared.workDir, incomingRecords);
      const result = await stageAndPush(
        ctx,
        config,
        prepared.workDir,
        `plugin-butler: ${actionLabel} (${retention.incomingKept})`,
        { expectedRemoteHead: prepared.remoteHead }
      );
      if (result.status === "conflict") {
        await rm(prepared.workDir, { recursive: true, force: true }).catch(() => {});
        continue;
      }
      await discardGitWorkDir(ctx);
      const pushedAt = new Date().toISOString();
      await writeGitStatus(ctx, {
        lastBranch: config.branch,
        lastPushAt: pushedAt,
        lastCommit: result.commit,
        lastError: null
      });
      return {
        status: result.status,
        branch: config.branch,
        commit: result.commit,
        count: retention.incomingKept,
        removed: retention.removed.length,
        skipped: retention.skippedIncoming
      };
    }
    throw new BackupError(409, "GIT_PUSH_CONFLICT", "the remote branch changed repeatedly; try again shortly");
  } catch (error) {
    await rememberGitError(ctx, config, error);
    throw error;
  }
}

async function maybeAutoPush(ctx, id) {
  let config;
  try {
    config = await readGitConfig(ctx);
  } catch (error) {
    return { status: "failed", code: error instanceof BackupError ? error.code : "GIT_FAILED", detail: "Git configuration is invalid" };
  }
  if (config.remote.length === 0 || !config.autoPush) return { status: "disabled" };
  try {
    const result = await pushSnapshotSet(ctx, [id], { actionLabel: "sync latest backup" });
    return { status: result.status, branch: result.branch, commit: result.commit, removed: result.removed };
  } catch (error) {
    return {
      status: "failed",
      code: error instanceof BackupError ? error.code : "GIT_FAILED",
      detail: error instanceof BackupError && typeof error.extra.detail === "string" ? error.extra.detail : "Git push failed"
    };
  }
}

async function readRemoteRecord(dir, id) {
  let record;
  try {
    record = JSON.parse(await readFile(join(dir, "backup.json"), "utf8"));
  } catch {
    throw new BackupError(409, "BACKUP_INCOMPLETE", "a Git backup has no readable metadata");
  }
  if (!validateRecord(record, id)) throw new BackupError(409, "BACKUP_INCOMPLETE", "a Git backup has invalid metadata");
  return record;
}

async function listRemoteBackups(ctx) {
  const config = await readGitConfig(ctx);
  if (config.remote.length === 0) throw new BackupError(409, "GIT_NOT_CONFIGURED", "no Git backup repository is configured");
  const prepared = await prepareGitWorkDir(ctx, config, { createIfMissing: false });
  if (prepared.empty) return [];
  const remoteRoot = join(prepared.workDir, GIT_REMOTE_DIRNAME);
  let entries;
  try {
    entries = await readdir(remoteRoot, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") return [];
    throw new BackupError(500, "GIT_REMOTE_READ_FAILED", "the Git backups directory could not be read");
  }
  const result = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !isSafeBackupId(entry.name)) continue;
    const dir = join(remoteRoot, entry.name);
    try {
      const record = await readRemoteRecord(dir, entry.name);
      if (!(await backupPackageIsValid(dir, record))) continue;
      result.push({ ...publicRecord(record), source: "git" });
    } catch {
      // Ignore an unrelated or damaged directory on the backup branch.
    }
  }
  result.sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id.localeCompare(left.id));
  return result;
}

async function cacheRemoteSnapshot(ctx, config, prepared, id) {
  if (prepared.empty) throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist on the configured Git branch");
  const source = join(prepared.workDir, GIT_REMOTE_DIRNAME, id);
  try {
    if (!(await stat(source)).isDirectory()) throw new Error("not a directory");
  } catch {
    throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist on the configured Git branch");
  }
  const record = await readRemoteRecord(source, id);
  if (!(await backupPackageIsValid(source, record))) {
    throw new BackupError(409, "BACKUP_INCOMPLETE", "the Git backup package files are missing or damaged");
  }
  const root = backupRoot(ctx);
  const destination = join(root, id);
  try {
    const existing = await readRecord(ctx, id);
    if (!(await backupPackageIsValid(existing.dir, existing.record))) {
      throw new BackupError(409, "BACKUP_INCOMPLETE", "a different local backup with this id is damaged");
    }
    await pruneLocalBackups(ctx, { keepIds: [id] });
    return existing.record;
  } catch (error) {
    if (error instanceof BackupError && error.code !== "BACKUP_NOT_FOUND" && error.status !== 404) throw error;
  }
  const temp = join(root, `.tmp-pull-${id}-${randomBytes(5).toString("hex")}`);
  try {
    await cp(source, temp, { recursive: true, force: false, errorOnExist: true });
    await rename(temp, destination);
    await pruneLocalBackups(ctx, { keepIds: [id] });
  } catch (error) {
    await rm(temp, { recursive: true, force: true }).catch(() => {});
    if (error instanceof BackupError) throw error;
    throw new BackupError(500, "GIT_DOWNLOAD_FAILED", "the Git backup could not be copied into local backups");
  }
  return record;
}

async function pullRemoteBackup(ctx, id, restore) {
  if (!isSafeBackupId(id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
  const config = await readGitConfig(ctx);
  if (config.remote.length === 0) throw new BackupError(409, "GIT_NOT_CONFIGURED", "no Git backup repository is configured");
  const prepared = await prepareGitWorkDir(ctx, config, { createIfMissing: false });
  const record = await cacheRemoteSnapshot(ctx, config, prepared, id);
  const backup = publicRecord(record);
  if (restore !== true) return { backup };
  const result = await restoreBackup(ctx, id);
  return { backup, result };
}

async function deleteRemoteBackup(ctx, id) {
  if (!isSafeBackupId(id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
  const config = await readGitConfig(ctx);
  if (config.remote.length === 0) throw new BackupError(409, "GIT_NOT_CONFIGURED", "no Git backup repository is configured");
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const prepared = await prepareGitWorkDir(ctx, config, { createIfMissing: false });
      if (prepared.empty) throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist on the configured Git branch");
      const target = join(prepared.workDir, GIT_REMOTE_DIRNAME, id);
      try {
        if (!(await stat(target)).isDirectory()) throw new Error("not a directory");
      } catch {
        throw new BackupError(404, "BACKUP_NOT_FOUND", "backup does not exist on the configured Git branch");
      }
      await rm(target, { recursive: true, force: true });
      const retention = await retainLatestRemoteSnapshots(ctx, prepared.workDir, []);
      const result = await stageAndPush(
        ctx,
        config,
        prepared.workDir,
        `plugin-butler: remove backup ${id}`,
        { expectedRemoteHead: prepared.remoteHead }
      );
      if (result.status === "conflict") {
        await rm(prepared.workDir, { recursive: true, force: true }).catch(() => {});
        continue;
      }
      await discardGitWorkDir(ctx);
      await writeGitStatus(ctx, {
        lastBranch: config.branch,
        lastPushAt: new Date().toISOString(),
        lastCommit: result.commit,
        lastError: null
      });
      return {
        deleted: id,
        status: result.status,
        branch: config.branch,
        commit: result.commit,
        pruned: retention.removed
      };
    }
    throw new BackupError(409, "GIT_PUSH_CONFLICT", "the remote branch changed repeatedly; try again shortly");
  } catch (error) {
    await rememberGitError(ctx, config, error);
    throw error;
  }
}

function methodNotAllowed(res, allow) {
  return sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "method not allowed" }, { allow });
}

/**
 * Register the authenticated same-origin backup endpoints. Mutations are
 * serialized: a second concurrent backup/restore/delete receives 409 BUSY.
 */
export function registerBackupRoutes(ctx) {
  let busy = false;
  const exclusive = async (task) => {
    if (busy) throw new BackupError(409, "BUSY", "another backup operation is in progress");
    busy = true;
    try {
      return await task();
    } finally {
      busy = false;
    }
  };

  const handle = (action) => async (req, res) => {
    try {
      if (action === "list") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        return sendJson(res, 200, { ok: true, backups: await listBackups(ctx) });
      }
      if (action === "git-status") {
        if (req.method !== "GET") return methodNotAllowed(res, "GET");
        return sendJson(res, 200, { ok: true, git: await gitInfo(ctx) });
      }
      if (req.method !== "POST") return methodNotAllowed(res, "POST");
      const body = await readJson(req);
      if (action === "create") {
        const created = await exclusive(async () => {
          const backup = await createBackup(ctx, body.name);
          const git = await maybeAutoPush(ctx, backup.id);
          return { backup, git };
        });
        return sendJson(res, 201, { ok: true, backup: created.backup, git: created.git });
      }
      if (action === "git-config") {
        let connection = { ok: true };
        let remote = [];
        await exclusive(async () => {
          await saveGitConfig(ctx, body);
          try {
            remote = await listRemoteBackups(ctx);
          } catch (error) {
            if (!(error instanceof BackupError)) throw error;
            connection = { ok: false, code: error.code, error: error.message, ...error.extra };
          }
        });
        return sendJson(res, 200, { ok: true, git: await gitInfo(ctx), connection, remote });
      }
      if (action === "git-push") {
        const result = await exclusive(async () => {
          const config = await readGitConfig(ctx);
          if (config.remote.length === 0) throw new BackupError(409, "GIT_NOT_CONFIGURED", "no Git backup repository is configured");
          let ids;
          if (body.id !== undefined) {
            if (!isSafeBackupId(body.id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
            await readRecord(ctx, body.id);
            ids = [body.id];
          } else {
            ids = (await listBackups(ctx)).map((backup) => backup.id);
            if (ids.length === 0) throw new BackupError(409, "NO_LOCAL_BACKUPS", "there are no local backups to push");
          }
          return pushSnapshotSet(ctx, ids, { actionLabel: body.id === undefined ? "sync latest backups" : "sync latest backup" });
        });
        return sendJson(res, 200, { ok: true, result, git: await gitInfo(ctx) });
      }
      if (action === "git-list") {
        const remote = await exclusive(() => listRemoteBackups(ctx));
        return sendJson(res, 200, { ok: true, git: await gitInfo(ctx), remote });
      }
      if (action === "git-pull") {
        if (!isSafeBackupId(body.id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
        const pulled = await exclusive(() => pullRemoteBackup(ctx, body.id, body.restore === true));
        return sendJson(res, 200, { ok: true, ...pulled, git: await gitInfo(ctx) });
      }
      if (action === "git-delete") {
        if (!isSafeBackupId(body.id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
        const result = await exclusive(() => deleteRemoteBackup(ctx, body.id));
        return sendJson(res, 200, { ok: true, result, git: await gitInfo(ctx) });
      }
      if (!isSafeBackupId(body.id)) throw new BackupError(400, "BAD_BACKUP_ID", "invalid backup id");
      if (action === "restore") {
        const result = await exclusive(() => restoreBackup(ctx, body.id));
        return sendJson(res, 200, { ok: true, result });
      }
      if (action === "delete") {
        await exclusive(() => deleteBackup(ctx, body.id));
        return sendJson(res, 200, { ok: true, deleted: body.id });
      }
      return methodNotAllowed(res, "GET, POST");
    } catch (error) {
      if (error instanceof BackupError) {
        return sendJson(res, error.status, { ok: false, code: error.code, error: error.message, ...error.extra });
      }
      warn(ctx, `backup request failed (${action})`, error);
      return sendJson(res, 500, { ok: false, code: "INTERNAL_ERROR", error: "unexpected backup error" });
    }
  };

  ctx.effect(() => {
    const routes = [
      { kind: "exact", path: ROUTE_LIST, handler: handle("list") },
      { kind: "exact", path: ROUTE_CREATE, handler: handle("create") },
      { kind: "exact", path: ROUTE_RESTORE, handler: handle("restore") },
      { kind: "exact", path: ROUTE_DELETE, handler: handle("delete") },
      { kind: "exact", path: ROUTE_GIT_STATUS, handler: handle("git-status") },
      { kind: "exact", path: ROUTE_GIT_CONFIG, handler: handle("git-config") },
      { kind: "exact", path: ROUTE_GIT_PUSH, handler: handle("git-push") },
      { kind: "exact", path: ROUTE_GIT_LIST, handler: handle("git-list") },
      { kind: "exact", path: ROUTE_GIT_PULL, handler: handle("git-pull") },
      { kind: "exact", path: ROUTE_GIT_DELETE, handler: handle("git-delete") }
    ];
    const disposers = routes.map((route) => ctx.webServer.register(route));
    return () => {
      for (const dispose of disposers) {
        try {
          dispose();
        } catch {
          // Unloading continues even if one route was already removed.
        }
      }
    };
  }, "plugin-butler: backup routes");
}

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
import { basename, join, resolve } from "node:path";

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

async function listBackups(ctx) {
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
    return publicRecord(record);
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

function methodNotAllowed(res, allow) {
  return sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: "method not allowed" }, { allow });
}

/**
 * Register the four authenticated same-origin backup endpoints. Mutations are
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
      if (req.method !== "POST") return methodNotAllowed(res, "POST");
      const body = await readJson(req);
      if (action === "create") {
        const backup = await exclusive(() => createBackup(ctx, body.name));
        return sendJson(res, 201, { ok: true, backup });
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
      { kind: "exact", path: ROUTE_DELETE, handler: handle("delete") }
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

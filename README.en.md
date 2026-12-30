# Plugin Butler · dsh-plugin-butler

English | [简体中文](README.md)

**A dedicated management tab for the DeepSeek Harness (DSH) Plugins page: see what is installed, enable or disable it, back it up locally or to a private Git repository, restore it, and remove one or several plugins with a clear confirmation flow.**

Version **1.3.0**, supporting **DSH 0.3.0-rc.4 and 0.4.0-rc.1** (`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`); the 1.3.0 local and private-Git backup/restore feature is verified on **DSH 0.4.0-rc.1**.

![Plugin Butler in an isolated test profile](docs/butler-overview.png)

## Installation (start here)

GitHub repository: <https://github.com/1953056507/dsh-plugin-butler>

### Requirements

- DeepSeek Harness Desktop **0.3.x or 0.4.x** (listing/enable/disable/remove 1.0.0 tested on 0.3.0-rc.4; 1.3.0 backups, private-Git push/pull restore, enable/disable and removal tested on 0.4.0-rc.1; 0.5 and later are not yet supported).
- Access to GitHub. DSH's bundled pnpm/Node installs and hot-loads the plugin; no separate `npm install` is required.

### Option A — install from the DSH Plugins page (recommended)

1. Open DeepSeek Harness and select **Plugins** in the left sidebar.
2. Select **Add plugin** at the top right.
3. Paste this repository URL and select **Install**:

   ```text
   https://github.com/1953056507/dsh-plugin-butler
   ```

4. Wait for **Installed**, then select **Enable now**.
5. If the new tab does not appear yet, press `F5`. The Plugins page should now show the **Butler** tab. DSH 0.4 labels its own tab **My plugins** (Chinese UI: **我的**); DSH 0.3 uses **Installed** (Chinese UI: **已安装**).
6. Select **Butler** (the Chinese UI labels it **插件管家**). Seeing the installed-plugin list means installation succeeded.

> DSH displays its third-party plugin trust notice during installation. This plugin reads only DSH's public plugin metadata and performs enable/disable/remove/restore through DSH's official plugin manager. Listing and local backups make no network requests themselves. After you configure a private Git repository, the local `git` executable contacts only the remote you entered when you choose **Save and test connection**, **Push all to Git**, **Refresh Git backups**, **Restore from Git**, or enable auto-push. When restoring a plugin whose external dependencies are not in the local pnpm cache, the official plugin manager may contact package registries according to pnpm's normal rules.

### Option B — install with the DSH CLI

```powershell
dsh plugin --profile desktop add "https://github.com/1953056507/dsh-plugin-butler"
```

If `dsh` is not on `PATH`, invoke the CLI inside your DSH installation directly (replace `<DSH_INSTALL_DIR>` with its actual directory):

```powershell
& "<DSH_INSTALL_DIR>\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "https://github.com/1953056507/dsh-plugin-butler"
```

Restart DSH after installation, or let a hot-reload-capable profile apply it. Then confirm **Plugin Butler / 插件管家** is enabled on the Plugins page (**My plugins** in 0.4, **Installed** in 0.3).

### Verify

- The Plugins page shows the **Butler / 插件管家** tab (**My plugins | Butler** in 0.4; **Installed | Butler** in 0.3).
- The Butler tab lists installed plugins with versions, state badges, search, and backup/delete/enable/disable controls, plus a **Plugin backups** section below the list.
- Butler itself is at the bottom of the list with its toggle and delete controls disabled. This is intentional self-protection.

### Disable and uninstall

- **Disable**: use the official **Plugins → My plugins** (0.3: **Installed**) switch for Butler itself, or disable other plugins from the Butler list.
- **Uninstall Butler**: open **Plugins → My plugins → Plugin Butler** (0.3: **Installed**) and select Uninstall on its detail page. Butler cannot remove itself from its own tab by design.
- A plugin installed as a local `link:` keeps its source directory after uninstalling.

### Local development installs

The development machine uses a local `link:` install so source edits are served directly. When sharing or moving to another machine, install from the GitHub repository with either method above.

## Where it lives

Open **Plugins** at the top of the sidebar and select **Butler** (本地化名称“插件管家” in Chinese) to manage the bundles installed in the current DSH profile. DSH 0.4 presents its own tab as **My plugins** (Chinese UI: **我的**); DSH 0.3 uses **Installed** (Chinese UI: **已安装**).

The tab is contributed through DSH's official `plugins.tab` slot. Disabling or removing Plugin Butler removes this tab; other plugins are unaffected.

## Features

- **Inventory**: localized title, package name, version, description, enabled/disabled/error badges, plus Local and self markers.
- **Search and filters**: find by title, package name, description, version or source; filter All / Enabled / Disabled / Removable.
- **Refresh**: manual refresh plus live refresh on the host's `plugin-manager/changed` event.
- **Enable / disable**: calls the official `pluginManager.setBundleEnabled`, persists through the profile, and reports restart or override notices when relevant.
- **Single deletion**: **Delete** on a row opens a confirmation dialog naming the plugin. Confirming calls the official `pluginManager.removeBundle`.
- **Batch deletion**: select removable rows (or select all filtered removable rows), choose **Delete selected (N)**, review the list, and confirm. Items are removed sequentially with per-item success/failure reporting.
- **Back up one plugin / all**: **Back up** on a plugin row saves that plugin's installed package, version and current enabled/disabled state locally. **Back up all (N)** snapshots every backupable third-party plugin in sequence. Plugin Butler itself and DSH built-in/official bundles are excluded.
- **Restore**: each backup has **Restore**. A missing plugin is installed from the local backup; an installed matching version only has its saved enabled state synchronized; an exact matching version and state disables Restore; a different installed version is refused instead of overwritten.
- **Delete backup**: removes only the local snapshot. Installed plugins and their configuration are unaffected.
- **Private Git repository backup**: the **Private Git repository backup** card accepts a private repository URL and branch. It uses the machine's existing Git credentials and never stores a token. Auto-push after each local backup can be enabled, or **Push all to Git** can be triggered manually.
- **Git remote backups**: the card lists snapshots on the remote branch. **Restore from Git** downloads to local backups first and restores through the official manager. **Delete Git backup** removes only the remote snapshot and pushes a commit.
- **Protection**: Plugin Butler cannot disable, back up, or delete itself from this tab. Built-in, installation-owned and other protected bundles have the relevant controls disabled with an explanation.

## What deletion does

Plugin Butler never edits profile files or calls `rm` on its own. It delegates every read and mutation to DSH's official `pluginManager` Remote:

1. deselects the bundle in the current profile;
2. uninstalls the dependency through DSH's pnpm path and lets DSH recompose/reload the profile;
3. updates the profile manifest/lockfile and in-memory inventory;
4. the tab reloads. Failures such as `bundle-in-use`, `not-removable` or `stop-profile` are surfaced with their reason.

It does **not** delete sessions, workspaces, model credentials or other user data, and it does **not** remove local `link:` plugin source folders. For a local link dependency, pnpm may leave an unreferenced symbolic link under the profile's `node_modules` after the dependency is removed; DSH no longer lists, selects or loads it, and the source folder is kept.

## Local plugin backup and restore (1.2.0+)

Plugin Butler's **Plugin backups** area keeps local snapshots of installed plugins:

- **Location and format**: `DSH_HOME/plugin-butler-backups/<backup-id>/` contains `backup.json` (package name, version, saved enabled state, creation time, size) and `package/` with the installed plugin's package files. By default snapshots stay local; when a private Git repository is configured, the 1.3.0 Git backup card mirrors them to that remote.
- **What is included**: the third-party plugin's own package files, version and enabled/disabled state. Copying excludes `.git`, `node_modules` and `.DS_Store`. Sessions, workspaces, model credentials, profile configuration (`cordis.patch.yml`), plugin runtime data and external dependency `node_modules` are not included.
- **Scope**: only external bundles installed in the current profile (`installed: true`). `dsh-plugin-butler` itself and `@deepseek-ai/dsh-*` built-in/official bundles cannot be backed up here; keep Butler's source checkout or GitHub repository separately.
- **State labels**: every backup shows the saved version, enabled state, time and size, plus **Currently installed**, **Not installed**, or **Another version installed**. Restore is disabled when the current version and enabled state already match.
- **Restoring a missing plugin**: the host packs the backed-up `package/` into `.plugin-butler-restored/<digest>.tgz` inside the current profile, then asks the official DSH `pluginManager.installBundle(<tgz>, { enabled: savedState, expected: { name, version } })` to install it. Compatibility checks, pnpm, locking and HMR remain DSH's responsibility. A plugin saved as disabled is installed with `enabled: false`. The stable archive lives in the profile, so deleting the backup record later does not break the restored plugin.
- **Restoring an installed matching version**: existing program files are not overwritten; the host only calls official `setBundleEnabled` to synchronize the saved enabled state. If version and state already match, it returns a no-op.
- **Version-conflict protection**: if another version of the same package is installed, the API returns `VERSION_CONFLICT` without uninstalling or overwriting it. Delete the current version in the plugin list first, then restore the older backup. Restoring never removes other plugins added later.
- **Validation and cleanup**: backup IDs accept only letters, digits and hyphens. Restore validates backup metadata and the backed-up `package/package.json` name/version before building the archive; deleting a backup asks for confirmation. Because `.git`/`node_modules` are not copied, restoring a package's external dependencies may rely on the local pnpm cache or package registries.

## Private Git repository backup (1.3.0)

Use the **Private Git repository backup** card inside the Plugin backups area:

1. **Prepare a private repository**: any Git host or self-hosted bare repository works (private GitHub repository, Gitea, GitLab, or SSH-reachable repo). The plugin uses only the URL and branch you give it; it does not create remote repositories.
2. **Local credentials**: first make sure the machine's Git setup can access that private repository (Git Credential Manager, SSH key / `~/.ssh/config`, or `gh auth`). The host runs `git` with `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, so missing credentials fail clearly instead of hanging on a prompt. The plugin never stores usernames, passwords, tokens or private keys.
3. **Fill and test**: enter the **Private repository URL** (HTTPS/SSH Git URL, or an absolute local bare-repository path for testing), **Branch** (default `plugin-butler-backups`) and an optional **Proxy** such as `http://127.0.0.1:7897`. The proxy is injected as `HTTPS_PROXY`/`HTTP_PROXY` only into that Git child process; system and global Git configuration are untouched. Choose whether to **push to Git after each local backup**, then select **Save and test connection**. URLs must not embed `user:password@`, tokens or query credentials; plaintext `http://` and `git://` destinations and proxies with embedded credentials are rejected (`file://` or absolute local paths are accepted for local tests). Configuration lives in `DSH_HOME/plugin-butler-backups/git-config.json` and contains only `remote`, `branch`, `autoPush` and `proxy`, never credentials.
4. **Auto-push**: when enabled, every successful local backup (row **Back up** or **Back up all**) also mirrors the new snapshot to Git. A push failure never rolls back the local backup; the UI distinguishes “local saved, Git failed”, and you can fix credentials/network and use **Push all to Git** later.
5. **Manual push and dedupe**: **Push all to Git (N)** merges every valid local snapshot into the remote branch; remote-only older snapshots are never deleted. Pushing identical content again reports up-to-date without creating a commit.
6. **Remote browsing and restore**: **Git remote backups (N)** lists snapshots in the branch. **Restore from Git** first downloads the snapshot into local backups if needed, then restores through DSH's official plugin manager with exactly the same rules as local Restore (missing plugin installed with saved enabled state; matching version only synchronizes state; different version refused). After restore, deleting the remote or local backup does not uninstall the plugin.
7. **Delete remote backup**: after confirmation, **Delete Git backup** removes that snapshot from the backup branch and pushes a commit. A local backup with the same ID and installed plugins are unaffected.

**Remote layout**: the backup branch contains `plugin-butler-backups/<backup-id>/backup.json` and `plugin-butler-backups/<backup-id>/package/...`. Every snapshot is a normal Git commit, so history is browsable. The plugin writes only inside that directory and leaves other files on the branch alone. Push never uses `--force`; on a non-fast-forward rejection it re-fetches, reapplies the requested snapshots and retries up to 3 times before reporting a conflict.

**Cache**: `DSH_HOME/plugin-butler-backups/.git-work` is a dedicated working clone (never a project repository) configured with `core.autocrlf=false` and fixed commit identity `plugin-butler <plugin-butler@localhost>`, so global Git configuration is unchanged. `.git-status.json` stores the last push time/commit and a redacted error. Snapshots may contain third-party plugin code: keep the repository private and its branch writable only by you.

## Safety

- Every deletion requires confirmation; the dialog lists each package, explains the impact, states that local source is kept, focuses **Cancel** first, and supports Escape or backdrop cancel.
- Self toggle/delete/select controls are disabled so the management surface cannot vanish mid-operation.
- Non-removable bundles cannot be deleted from the UI; the host manager still rechecks permissions and compatibility.
- Mutations are serialized: while an operation runs, conflicting buttons are disabled.
- Errors are shown explicitly; partial batch results list both failures and successful removals.
- Backup endpoints are host routes under DSH Web's default authentication, accept JSON bodies up to 16 KB, and allow plugin names only from the current official `listBundles` result rather than arbitrary paths. Backup/restore/delete are serialized. Butler, built-in plugins, model credentials, sessions and plugin configuration are not backed up. Restore goes through DSH's official manager and checks expected name/version.
- Git operations spawn `git` directly with an argument array (no shell), require `git` on PATH, and reject leading-dash/option-like URLs, invalid branch names, embedded credentials in URLs or proxies, non-HTTP(S)/SOCKS proxies and plaintext HTTP/Git protocols. Terminal and GCM prompts are disabled. The optional proxy is injected only into the Git child environment. Error output replaces the remote URL and redacts common token shapes. No global Git config is edited and pushes are never forced. Remote reads are limited to valid snapshot directories under `plugin-butler-backups/`. Git credentials remain owned by the system Credential Manager, SSH agent or gh, never by plugin configuration.
- The UI reads only plugin metadata and does not inspect credentials or session content. Backup data leaves the machine only when you configure a Git remote and trigger a push/test/refresh/restore (or enable auto-push).

## Implementation

- Browser half: `window.__ModuleLoader__.load` factory returning `{ apply, inject }`; injects `slots`, `locale`, `remote`, `remote.pluginManager`.
- Slot: `plugins.tab`, id `plugin-butler`, order `40`.
- Remote calls: `listBundles({})`, `setBundleEnabled(name, enabled)`, `removeBundle(name)`; event: `plugin-manager/changed`.
- Host half: `index.js` injects `webServer`, `pluginManager`, `profileContext` and registers authenticated same-origin backup routes; `backup.js` stores snapshots and restores through the official manager. Browser mutations still use the official `pluginManager` Remote.
- Backup routes: `GET /plugin-butler/backups`; `POST /plugin-butler/backups/create {name}`; `POST /plugin-butler/backups/restore {id}`; `POST /plugin-butler/backups/delete {id}`.
- Git backup routes: `GET /plugin-butler/backups/git` (config/status); `POST .../git/config {remote,branch,autoPush,proxy?}`; `POST .../git/push {id?}`; `POST .../git/list`; `POST .../git/pull {id,restore?}`; `POST .../git/delete {id}`.
- Git implementation: invokes the local `git` executable for `ls-remote` / `fetch` / `checkout` / `commit` / `push`. Every child uses `-c http.version=HTTP/1.1 -c http.postBuffer=524288000` and, when configured, receives `HTTPS_PROXY`/`HTTP_PROXY` in its own environment only; system and global Git configuration are untouched. The default branch name `plugin-butler-backups` is independent of public plugin source branches. Remote snapshots live under `plugin-butler-backups/<id>/`; the dedicated cache is `DSH_HOME/plugin-butler-backups/.git-work`.
- Restore uses `ctx.pluginManager.installBundle(tgz, {enabled, expected})` or `setBundleEnabled`; it does not hand-edit profile `package.json`. Per-profile restore archives stay under `.plugin-butler-restored/`.
- No runtime imports of `@deepseek-ai/*`; only the shared browser `react` module is required.
- The list contains externally installed bundles from the current profile (`installed: true` or `availability: "profile"`). DSH core infrastructure under `@deepseek-ai/dsh-*` and installation-shipped optional bundles stay on DSH's own Installed / Experimental page.

## Verification

### 1.3.0 private Git repository backups (DSH 0.4.0-rc.1, isolated environment + real machine)

- An isolated bare Git repository simulated a private remote. Through the real UI: unconfigured state → enter URL/branch/auto-push → save and test connection (empty branch succeeds) → saved config contains only `remote/branch/autoPush/proxy`, with no token or password. Credential-bearing `user:secret@` URLs, invalid branch names, proxies with embedded credentials and non-HTTP(S)/SOCKS proxy schemes were rejected by the API with 400.
- **Back up all (3)** auto-pushed three snapshots to the remote branch, each with `backup.json` and `package/...`; the first three commits were created, fixture A's disabled state was preserved, and every local item gained **Synced to Git**. Pushing again returned up-to-date with no new commit.
- The remote list showed **Git remote backups (N)** and per-item state. Cancelling remote deletion changed nothing; confirming removed that remote snapshot and pushed one new commit, while local backups, cached remote list and installed plugin stayed usable and the local item lost **Synced to Git**.
- **Git-only restore**: after deleting disabled plugin A and its local backup, the remote item showed **Not installed**. **Restore from Git** returned `restored / applied`, `enabled:false`, correct version; A returned to the plugin list still disabled, local backup cache was recreated, and no new remote commit was made.
- With auto-push disabled, a new backup stayed local-only until **Push all to Git** synced it and updated the badge; another push was a no-op.
- An intentionally missing remote made connection testing fail; creating another local backup still succeeded locally and the UI reported “Local backup saved, but the Git push failed”. The real remote and its commit count were untouched; restoring the valid URL reconnected and allowed a manual push.
- The only browser console resource error came from the intentionally invalid test remote's background refresh (HTTP 500). All normal, auto-push, restore and recovery flows produced zero console/page errors.
- **Real machine (Windows, DSH 0.4.0-rc.1)**: after deploying 1.3.0, the real plugin UI was configured with the dedicated private GitHub repository `1953056507/dsh-plugin-butler-backups`, branch `plugin-butler-backups`, optional proxy `http://127.0.0.1:7897`, and auto-push enabled; the connection test succeeded. `git-config.json` contained only the four non-secret fields `remote/branch/autoPush/proxy`. The UI showed the auto-push confirmation and local snapshots gained the **Synced to Git** badge; all seven local snapshots were present on the remote branch. A fresh real `dsh-purge-community@1.9.8` backup (6,260,090 bytes) auto-pushed successfully as commit `c792ede2f04f5765c69e7e30889575a9f4ec639d`; `git ls-remote` and the GitHub API returned that same remote branch SHA, `git-status.json` reported `lastError: null`, and GitHub's recursive tree listed the snapshot's `backup.json` and `package/` files.
- Diagnosis on this machine's route to GitHub through a local HTTP proxy: per-invocation `http.version=HTTP/1.1` and a larger `http.postBuffer` made both large auto-pushes and manual push-all succeed. These options are never written to user or system Git configuration. Details are recorded in the local verification report outside the release repository.

### 1.2.0 plugin backups (DSH 0.4.0-rc.1, isolated environment)

- The empty state showed **Plugin backups (0)** with guidance. All three disposable third-party fixtures were backupable; Butler's own backup button was disabled and a direct request to back up itself returned `400 NOT_BACKUPABLE`.
- After disabling fixture A, **Back up all (3)** produced three independent snapshots: A recorded `enabled: false`, B/C `true`. Each contains `backup.json` plus `package/package.json`, `index.js` and `cordis.patch.yml`, excludes `.git`/`node_modules`, and leaves no temporary directory. The row-level **Back up** on B produced another independent snapshot.
- Restore was disabled for an installed matching version and enabled state. After disabling B, restoring its backup returned `state-restored` with `application: applied`; B became enabled again in both the list and profile bundle selection.
- Deleting the enabled fixture C through the real UI and restoring it returned `restored`; its dependency became `.plugin-butler-restored/…tgz`, C reappeared enabled, and its fixture source remained. Deleting disabled fixture A and restoring it installed A with `enabled: false`; its backup row changed to **Currently installed**.
- Cancelling backup deletion changed nothing; confirming removed only the chosen backup directory and row while the installed plugin stayed usable. After page reload and a full host restart, A stayed disabled, B/C stayed enabled, all three remaining backups were listed, and browser console/page errors were zero.
- API guards: `GET create` returned 405; restoring an unknown backup returned 404 `BACKUP_NOT_FOUND`; a traversal-like `id` returned 400 `BAD_BACKUP_ID`; an installed different version returned 409 `VERSION_CONFLICT` without changing storage.
- **Real-package rehearsal**: installed the actual `dsh-purge-community@1.9.8` package (~6.0 MB with client, lib, docs, skills, etc.) in a separate isolated profile, backed it up through the Butler UI (6,260,090-byte snapshot), removed it through the official plugin manager, then restored it from backup. The result was `restored / applied`, version 1.9.8, enabled, with its dependency pointing to the profile-local `.plugin-butler-restored` archive.

### 1.1.0 compatibility fix (DSH 0.4.0-rc.1)

DSH 0.4 strictly enforces `engines.dsh`. Version 1.0.0 declared `>=0.3.0-rc.4 <0.4.0-0`, so 0.4.0-rc.1 refused to load it and showed an incompatible-plugin warning. Checking the 0.4 runtime confirmed that the `plugins.tab` slot, `ctx.slots.inject`, `ctx.locale`, the three `ctx.remote.pluginManager` methods used here, and the `plugin-manager/changed` event all remain compatible. Version 1.1.0 widens `engines.dsh` to `>=0.3.0-rc.4 <0.5.0-0` and updates the version metadata. It does not use a version exemption or bypass the plugin manager's compatibility check.

Real-browser end-to-end checks against an isolated DSH **0.4.0-rc.1** Web profile (separate `DSH_HOME`, no real user data) verified:

- `dsh plugin add` rejected 1.0.0 at install time for its `engines.dsh`; the updated 1.1.0 loaded, showed the **插件管家** tab, and produced zero console/page errors.
- The list showed three disposable test plugins plus Butler itself with correct versions and counts; search and filters worked; Butler's own toggle, delete and checkbox controls were disabled.
- Disabling fixture A changed it to **已停用**, kept the profile dependency and removed the bundle selection; the Disabled filter showed it; enabling it again restored both.
- Single deletion: Cancel left the manifest and row untouched. Confirm removed fixture A from the list, profile dependencies and bundle selections while keeping its source directory.
- Batch deletion: selecting fixtures B and C opened a confirmation listing both; confirming removed both and left only Butler, with their source directories kept.
- After a page reload the state persisted, Butler remained usable, and console/page errors stayed at zero.

### 1.0.0 baseline (DSH 0.3.0-rc.4)

Real-browser end-to-end checks against an isolated DSH 0.3.0-rc.4 Web profile verified loading, search, filters, disable/enable persistence, cancel, single deletion, batch deletion, self-protection, and zero console/page errors. Only disposable test fixtures were removed.

## Limits

- Requires the official plugin manager and `plugins.tab` slot shipped by DSH 0.3.0-rc.4+ in the 0.3 and 0.4 lines. 0.2.x lacks this slot contract; 0.5 and later are untested and excluded by `engines.dsh`.
- Manages bundles of the current profile only; installation remains in the official Installed → Add plugin flow. Backups cover only third-party plugin packages in the current profile, not sessions, model credentials, profile/plugin configuration or runtime data.
- Keeps local link source folders and respects DSH's compatibility and management-required protections.
- Local snapshots are not automatically cleaned up; Git backup is explicit mirroring, not live bidirectional sync. Deleting a local backup does not delete the Git copy; deleting a remote backup does not delete the local copy; clearing Git configuration does not erase remote data. Disk and repository quotas remain yours to manage; no automatic rotation/compression.
- Git backup requires `git` installed and working system credentials for the private repository. Plaintext HTTP/Git protocols and credentials embedded in URLs are unsupported. Authentication, network and timeout errors are shown with a localized message plus a redacted Git summary. The plugin never creates a remote repository; you must create it and keep it private.
- Backups and Git backup were tested on DSH 0.4.0-rc.1 only; DSH 0.3 inherits the older list/enable/disable/remove features, and 0.2 is unsupported.

## License

MIT.

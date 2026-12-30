# Plugin Butler · dsh-plugin-butler

English | [简体中文](README.md)

**A dedicated management tab for the DeepSeek Harness (DSH) Plugins page: see what is installed, enable or disable it, keep latest-only backups locally or in a private Git repository and restore them, and remove one or several plugins with a clear confirmation flow.**

Version **1.4.0**, supporting **DSH 0.3.0-rc.4 and 0.4.0-rc.1** (`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`); 1.4.0 latest-only local/cloud retention, private-Git replacement sync and restore are verified on **DSH 0.4.0-rc.1**.

![Plugin Butler in an isolated test profile](docs/butler-overview.png)

## Installation (start here)

GitHub repository: <https://github.com/1953056507/dsh-plugin-butler>

### Requirements

- DeepSeek Harness Desktop **0.3.x or 0.4.x** (listing/enable/disable/remove 1.0.0 tested on 0.3.0-rc.4; 1.4.0 latest-only backups, private-Git replacement sync/pull restore, enable/disable and removal tested on 0.4.0-rc.1; 0.5 and later are not yet supported).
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

> DSH displays its third-party plugin trust notice during installation. This plugin reads only DSH's public plugin metadata and performs enable/disable/remove/restore through DSH's official plugin manager. Listing and local backups make no network requests themselves. After you configure a private Git repository, the local `git` executable contacts only the remote you entered when you choose **Save and test connection**, **Sync latest to Git**, **Refresh Git backups**, **Restore from Git**, or enable auto-sync. When restoring a plugin whose external dependencies are not in the local pnpm cache, the official plugin manager may contact package registries according to pnpm's normal rules.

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
- The Butler tab lists installed plugins with versions, state badges, search, and backup/delete/enable/disable controls, plus a **Latest local backups** section below the list.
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
- **Back up one plugin / all**: **Back up** on a plugin row saves that plugin's installed package, version and current enabled/disabled state as its single latest local backup, replacing that plugin's older local snapshot. **Back up all (N)** refreshes the latest local backup of every backupable third-party plugin in sequence. Repeating it does not accumulate versions. Plugin Butler itself and DSH built-in/official bundles are excluded.
- **Restore**: each backup has **Restore**. A missing plugin is installed from the local backup; an installed matching version only has its saved enabled state synchronized; an exact matching version and state disables Restore; a different installed version is refused instead of overwritten.
- **Delete backup**: removes only the local snapshot. Installed plugins and their configuration are unaffected.
- **Private Git repository backup**: the **Private Git backup · latest only** card accepts a private repository URL, branch and optional proxy. It uses the machine's existing Git credentials and never stores a token. Auto-sync after each local backup can be enabled, or **Sync latest to Git** can be triggered manually. The cloud keeps only the latest snapshot per plugin.
- **Latest backups in Git cloud**: the card lists the cloud's latest snapshots. **Restore from Git** downloads the latest snapshot, replaces that plugin's old local backup, and restores through the official manager. **Delete Git backup** removes only that snapshot from the cloud's latest set.
- **Protection**: Plugin Butler cannot disable, back up, or delete itself from this tab. Built-in, installation-owned and other protected bundles have the relevant controls disabled with an explanation.

## What deletion does

Plugin Butler never edits profile files or calls `rm` on its own. It delegates every read and mutation to DSH's official `pluginManager` Remote:

1. deselects the bundle in the current profile;
2. uninstalls the dependency through DSH's pnpm path and lets DSH recompose/reload the profile;
3. updates the profile manifest/lockfile and in-memory inventory;
4. the tab reloads. Failures such as `bundle-in-use`, `not-removable` or `stop-profile` are surfaced with their reason.

It does **not** delete sessions, workspaces, model credentials or other user data, and it does **not** remove local `link:` plugin source folders. For a local link dependency, pnpm may leave an unreferenced symbolic link under the profile's `node_modules` after the dependency is removed; DSH no longer lists, selects or loads it, and the source folder is kept.

## Latest-only local backup and restore (introduced in 1.2.0, latest-only since 1.4.0)

Plugin Butler's **Latest local backups** area keeps exactly one local snapshot per plugin:

- **Location and format**: `DSH_HOME/plugin-butler-backups/<backup-id>/` contains `backup.json` (package name, version, saved enabled state, creation time, size) and `package/` with the installed plugin's package files. By default snapshots stay local; when a private Git repository is configured, the Git card syncs them to that remote.
- **Latest only**: backing up the same plugin again writes the new snapshot first and then removes that plugin's older local snapshots. Repeating **Back up all** therefore does not accumulate duplicates. On upgrade from 1.3.0, the first backup-list read or backup creation collapses legacy duplicates to the newest snapshot per plugin. Older versions can no longer be restored locally; keep separate source archives before upgrading if you need rollback.
- **What is included**: the third-party plugin's own package files, version and enabled/disabled state. Copying excludes `.git`, `node_modules` and `.DS_Store`. Sessions, workspaces, model credentials, profile configuration (`cordis.patch.yml`), plugin runtime data and external dependency `node_modules` are not included.
- **Scope**: only external bundles installed in the current profile (`installed: true`). `dsh-plugin-butler` itself and `@deepseek-ai/dsh-*` built-in/official bundles cannot be backed up here; keep Butler's source checkout or GitHub repository separately.
- **State labels**: every backup shows the saved version, enabled state, time and size, plus **Currently installed**, **Not installed**, or **Another version installed**. Restore is disabled when the current version and enabled state already match.
- **Restoring a missing plugin**: the host packs the backed-up `package/` into `.plugin-butler-restored/<digest>.tgz` inside the current profile, then asks the official DSH `pluginManager.installBundle(<tgz>, { enabled: savedState, expected: { name, version } })` to install it. Compatibility checks, pnpm, locking and HMR remain DSH's responsibility. A plugin saved as disabled is installed with `enabled: false`. The stable archive lives in the profile, so deleting the backup record later does not break the restored plugin.
- **Restoring an installed matching version**: existing program files are not overwritten; the host only calls official `setBundleEnabled` to synchronize the saved enabled state. If version and state already match, it returns a no-op.
- **Version-conflict protection**: if another version of the same package is installed, the API returns `VERSION_CONFLICT` without uninstalling or overwriting it. Delete the current version in the plugin list first, then restore this latest backup. Restoring never removes other plugins added later.
- **Validation and cleanup**: backup IDs accept only letters, digits and hyphens. Restore validates backup metadata and the backed-up `package/package.json` name/version before building the archive; deleting a backup asks for confirmation. Because `.git`/`node_modules` are not copied, restoring a package's external dependencies may rely on the local pnpm cache or package registries.

## Private Git cloud backup (introduced in 1.3.0, latest-only since 1.4.0)

Use the **Private Git backup · latest only** card inside the Latest local backups area:

1. **Prepare a private repository**: any Git host or self-hosted bare repository works (private GitHub repository, Gitea, GitLab, or SSH-reachable repo). The plugin uses only the URL and branch you give it; it does not create remote repositories.
2. **Local credentials**: first make sure the machine's Git setup can access that private repository (Git Credential Manager, SSH key / `~/.ssh/config`, or `gh auth`). The host runs `git` with `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, so missing credentials fail clearly instead of hanging on a prompt. The plugin never stores usernames, passwords, tokens or private keys.
3. **Fill and test**: enter the **Private repository URL** (HTTPS/SSH Git URL, or an absolute local bare-repository path for testing), **Branch** (default `plugin-butler-backups`) and an optional **Proxy** such as `http://127.0.0.1:7897`. The proxy is injected as `HTTPS_PROXY`/`HTTP_PROXY` only into that Git child process; system and global Git configuration are untouched. Choose whether to **sync latest to Git after each local backup**, then select **Save and test connection**. URLs must not embed `user:password@`, tokens or query credentials; plaintext `http://` and `git://` destinations and proxies with embedded credentials are rejected (`file://` or absolute local paths are accepted for local tests). Configuration lives in `DSH_HOME/plugin-butler-backups/git-config.json` and contains only `remote`, `branch`, `autoPush` and `proxy`, never credentials.
4. **Auto-sync**: when enabled, every successful local backup (row **Back up** or **Back up all**) syncs the plugin's new snapshot to the cloud and replaces older cloud snapshots of that plugin. The UI reports whether syncing happened and how many old snapshots were removed. A sync failure never rolls back the new local backup; the UI distinguishes “local saved, Git failed”, and the cloud keeps its previous valid snapshot. Fix credentials/network and choose **Sync latest to Git** to upload the new latest and clean up the old one.
5. **Manual sync**: **Sync latest to Git (N)** writes the latest local snapshot of each backed-up plugin and removes older cloud snapshots of the same plugins. Cloud snapshots of other plugins are preserved, not deleted because they are absent locally. Legacy duplicate cloud snapshots created by 1.3.0 for the same plugin are collapsed to the newest one. Syncing identical content again returns up-to-date without creating a commit.
6. **Cloud browsing and restore**: **Latest backups in Git cloud (N)** lists the cloud snapshots. **Restore from Git** first pulls that latest snapshot into local backups, replacing the old local backup for that plugin, then restores through DSH's official plugin manager with the same rules as local Restore (missing plugin installed with saved enabled state; matching version only synchronizes state; different version refused). After restore, deleting the cloud or local backup does not uninstall the plugin.
7. **Delete cloud backup**: after confirmation, **Delete Git backup** removes that snapshot from the latest set and updates the cloud's single commit. Local backups and installed plugins are unaffected. Deleting a local backup also does not automatically delete its cloud snapshot.

**Cloud layout and history (truly latest-only)**: the backup branch tree contains only the current latest `plugin-butler-backups/<backup-id>/backup.json` and `package/...` for each plugin. Every successful sync creates a new **root commit with no parent** and updates the branch using `--force-with-lease` pinned to the remote SHA just fetched. The branch therefore always has exactly **one commit** and its history never accumulates old plugin packages. The lease is a compare-and-swap guard: if another device updates the branch concurrently, the push is rejected, the plugin re-fetches, merges by newest `createdAt` per plugin, and retries up to 3 times instead of blindly overwriting a newer snapshot. If branch protection forbids forced updates, allow it for this dedicated backup branch. After a successful sync or delete the local `.git-work` cache is discarded and the next refresh retrieves only the single remote commit. A Git host may delay reclaiming unreachable objects according to its own policy; the visible branch history and backup set contain only the latest versions.

**Cache**: `DSH_HOME/plugin-butler-backups/.git-work` is a dedicated temporary working clone (never a project repository) configured with `core.autocrlf=false` and fixed commit identity `plugin-butler <plugin-butler@localhost>`, so global Git configuration is unchanged. It is discarded after each successful sync and only the latest single commit is fetched into it later. `.git-status.json` stores the last sync time/commit and a redacted error. Snapshots may contain third-party plugin code: keep the repository private and its branch writable only by you.

## Safety

- Every deletion requires confirmation; the dialog lists each package, explains the impact, states that local source is kept, focuses **Cancel** first, and supports Escape or backdrop cancel.
- Self toggle/delete/select controls are disabled so the management surface cannot vanish mid-operation.
- Non-removable bundles cannot be deleted from the UI; the host manager still rechecks permissions and compatibility.
- Mutations are serialized: while an operation runs, conflicting buttons are disabled.
- Errors are shown explicitly; partial batch results list both failures and successful removals.
- Backup endpoints are host routes under DSH Web's default authentication, accept JSON bodies up to 16 KB, and allow plugin names only from the current official `listBundles` result rather than arbitrary paths. Backup/restore/delete are serialized. Butler, built-in plugins, model credentials, sessions and plugin configuration are not backed up. Restore goes through DSH's official manager and checks expected name/version.
- Git operations spawn `git` directly with an argument array (no shell), require `git` on PATH, and reject leading-dash/option-like URLs, invalid branch names, embedded credentials in URLs or proxies, non-HTTP(S)/SOCKS proxies and plaintext HTTP/Git protocols. Terminal and GCM prompts are disabled. The optional proxy is injected only into the Git child environment. Error output replaces the remote URL and redacts common token shapes. No global Git config is edited. To implement latest-only cloud retention, sync creates an orphan single commit and pushes it with `--force-with-lease=<ref>:<fetched-old-sha>`; this guards against blind concurrent overwrite, merges other plugins' newer snapshots, and retries a conflict up to 3 times. Remote reads are limited to valid snapshot directories under `plugin-butler-backups/`. Git credentials remain owned by the system Credential Manager, SSH agent or gh, never by plugin configuration.
- The UI reads only plugin metadata and does not inspect credentials or session content. Backup data leaves the machine only when you configure a Git remote and trigger a sync/test/refresh/restore (or enable auto-sync).

## Implementation

- Browser half: `window.__ModuleLoader__.load` factory returning `{ apply, inject }`; injects `slots`, `locale`, `remote`, `remote.pluginManager`.
- Slot: `plugins.tab`, id `plugin-butler`, order `40`.
- Remote calls: `listBundles({})`, `setBundleEnabled(name, enabled)`, `removeBundle(name)`; event: `plugin-manager/changed`.
- Host half: `index.js` injects `webServer`, `pluginManager`, `profileContext` and registers authenticated same-origin backup routes; `backup.js` stores snapshots and restores through the official manager. Browser mutations still use the official `pluginManager` Remote.
- Backup routes: `GET /plugin-butler/backups` (also collapses legacy duplicate local snapshots); `POST /plugin-butler/backups/create {name}` (replaces older local snapshots of that plugin; response `backup.replaced` lists removed IDs); `POST /plugin-butler/backups/restore {id}`; `POST /plugin-butler/backups/delete {id}`.
- Git backup routes: `GET /plugin-butler/backups/git` (config/status); `POST .../git/config {remote,branch,autoPush,proxy?}`; `POST .../git/push {id?}`; `POST .../git/list`; `POST .../git/pull {id,restore?}`; `POST .../git/delete {id}`.
- Git implementation: invokes the local `git` executable for `ls-remote` / `fetch` / `checkout` / `write-tree` / `commit-tree` / `push`. Every child uses `-c http.version=HTTP/1.1 -c http.postBuffer=524288000` and, when configured, receives `HTTPS_PROXY`/`HTTP_PROXY` in its own environment only; system and global Git configuration are untouched. Each sync removes older snapshots of the same plugin from the latest tree, creates a single root commit with `commit-tree`, then updates the branch atomically using `push --force-with-lease=<ref>:<expectedSha>`; `.git-work` is discarded on success. The default branch name `plugin-butler-backups` is independent of public plugin source branches. Cloud snapshots live under `plugin-butler-backups/<id>/`.
- Restore uses `ctx.pluginManager.installBundle(tgz, {enabled, expected})` or `setBundleEnabled`; it does not hand-edit profile `package.json`. Per-profile restore archives stay under `.plugin-butler-restored/`.
- No runtime imports of `@deepseek-ai/*`; only the shared browser `react` module is required.
- The list contains externally installed bundles from the current profile (`installed: true` or `availability: "profile"`). DSH core infrastructure under `@deepseek-ai/dsh-*` and installation-shipped optional bundles stay on DSH's own Installed / Experimental page.

## Verification

### 1.4.0 latest-only retention (DSH 0.4.0-rc.1, isolated environment with real UI)

- An out-of-repository internal Playwright E2E ran against a separate `DSH_HOME`, profile and local bare Git remote. After **Back up all (3)**, local and cloud each held three snapshots (one per plugin); `git rev-list --count` on the branch was 1, its root commit had no parents, and `.git-work` also contained exactly one reachable commit.
- Backing up B again returned the old B ID in `backup.replaced`, deleted the old local directory and kept local count at 3. Auto-sync removed old B from the cloud, published new B, and left the branch at one new root commit with one cached commit. A repeated sync returned `up-to-date: count=3, removed=0` without a new commit.
- Deleting cloud C (cancel, then confirm) removed only cloud C while local C and the installed plugin stayed; the local row lost its synced badge, the cloud held two snapshots, and the updated branch was still one root commit. Git-only restore of disabled A recreated the local snapshot with `enabled:false` and made no remote commit.
- With auto-sync disabled, a new B backup replaced old local B while the cloud still held old B (two snapshots). Manual sync returned `count=3, removed=1`, replaced cloud B, preserved other plugins, and the UI reported one old cloud snapshot removed. Another sync was a no-op.
- Upgrade migration: a deliberately injected 1.3.0-style duplicate cloud snapshot for B (two commits, four cloud snapshots) was collapsed by manual sync with `removed=1`, returning to one snapshot per plugin and one root commit. A duplicate older local directory for B was automatically pruned when the backup list was read, keeping only the newest.
- With an intentionally nonexistent remote, backing up C still replaced old local C (count remained 3) and reported “Local backup saved, but the Git push failed”; the real remote SHA and single commit were untouched. After reconnecting the valid remote, manual sync returned `count=3, removed=1`, uploaded new C over old cloud C, cleared `lastError`, and restored every **Synced to Git** badge.
- Credential-bearing URLs, invalid branches, credential-bearing proxies and non-HTTP(S)/SOCKS proxies were all rejected with 400. Config held only `remote/branch/autoPush/proxy`. The only browser console resource error came from the intentionally invalid remote's background refresh (HTTP 500); all other flows logged zero errors.
- **Real private GitHub verification**: v1.4.0 ran in a separate staging DSH profile with the actual installed `dsh-session-backup@1.1.1`, `@kagurazakayashi/dsh-delete-session@1.5.0-local.1`, `dsh-memory-continuum@0.2.0` and `dsh-purge-community@1.9.8` packages and auto-synced them through the real UI to the dedicated PRIVATE repository `1953056507/dsh-plugin-butler-backups`. The cloud previously held 12 accumulated snapshots; the final branch is one new **parentless root commit** `556d26c4e8f3b0d3fa028ea61792b14d5db3a0fa`. The GitHub API reports `parents=0`, a recursive tree of 607 entries with `truncated=false`, and exactly four snapshots (376,744 / 216,044 / 495,085 / 6,260,090 bytes, one per plugin), each with `backup.json` and `package/package.json`. `.git-work` reports `rev-list --all --count=1`; `git-status.json` has `lastError:null` and that `lastCommit`. Real GitHub accepted the single-commit lease-pinned replacement through the local proxy, leaving no previous versions on the branch.

### 1.3.0 private Git repository backups (historical multi-snapshot behavior; DSH 0.4.0-rc.1, isolated environment + real machine)

- An isolated bare Git repository simulated a private remote. Through the real UI: unconfigured state → enter URL/branch/auto-push → save and test connection (empty branch succeeds) → saved config contains only `remote/branch/autoPush/proxy`, with no token or password. Credential-bearing `user:secret@` URLs, invalid branch names, proxies with embedded credentials and non-HTTP(S)/SOCKS proxy schemes were rejected by the API with 400.
- **Back up all (3)** auto-pushed three snapshots to the remote branch, each with `backup.json` and `package/...`; the first three commits were created, fixture A's disabled state was preserved, and every local item gained **Synced to Git**. Pushing again returned up-to-date with no new commit.
- The remote list showed **Git remote backups (N)** and per-item state. Cancelling remote deletion changed nothing; confirming removed that remote snapshot and pushed one new commit, while local backups, cached remote list and installed plugin stayed usable and the local item lost **Synced to Git**.
- **Git-only restore**: after deleting disabled plugin A and its local backup, the remote item showed **Not installed**. **Restore from Git** returned `restored / applied`, `enabled:false`, correct version; A returned to the plugin list still disabled, local backup cache was recreated, and no new remote commit was made.
- With auto-push disabled, a new backup stayed local-only until **Push all to Git** synced it and updated the badge; another push was a no-op.
- An intentionally missing remote made connection testing fail; creating another local backup still succeeded locally and the UI reported “Local backup saved, but the Git push failed”. The real remote and its commit count were untouched; restoring the valid URL reconnected and allowed a manual push.
- The only browser console resource error came from the intentionally invalid test remote's background refresh (HTTP 500). All normal, auto-push, restore and recovery flows produced zero console/page errors.
- **Real machine (Windows, DSH 0.4.0-rc.1)**: after deploying 1.3.0, the real plugin UI was configured with the dedicated private GitHub repository `1953056507/dsh-plugin-butler-backups`, branch `plugin-butler-backups`, optional proxy `http://127.0.0.1:7897`, and auto-push enabled; the connection test succeeded. `git-config.json` contained only the four non-secret fields `remote/branch/autoPush/proxy`. The UI showed the auto-push confirmation and local snapshots gained the **Synced to Git** badge; all seven local snapshots were present on the remote branch. A fresh real `dsh-purge-community@1.9.8` backup (6,260,090 bytes) auto-pushed successfully as commit `c792ede2f04f5765c69e7e30889575a9f4ec639d`; `git ls-remote` and the GitHub API returned that same remote branch SHA, `git-status.json` reported `lastError: null`, and GitHub's recursive tree listed the snapshot's `backup.json` and `package/` files.
- Diagnosis on this machine's route to GitHub through a local HTTP proxy: per-invocation `http.version=HTTP/1.1` and a larger `http.postBuffer` made both large auto-pushes and manual push-all succeed. These options are never written to user or system Git configuration. Details are recorded in the local verification report outside the release repository.

### 1.2.0 plugin backups (historical multi-snapshot behavior; DSH 0.4.0-rc.1, isolated environment)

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
- **Both local and cloud retention keep only the latest snapshot per plugin and no version history.** A new backup replaces older local snapshots of the same plugin and removes older same-plugin cloud snapshots, so this cannot roll back to older versions; archive old versions separately before upgrading if needed. Deleting a local backup does not automatically delete the cloud copy; deleting a cloud backup does not delete the local copy; clearing Git configuration does not erase existing remote data. A sync rewrites the branch as one root commit, but a Git host may delay reclaiming unreachable objects under its own policy.
- Profile-local `.plugin-butler-restored/` archives belong to installed plugins restored from backups, not to the backup list, and are not automatically removed. Deleting them would break plugins installed from those archives; keep them while those installed plugins exist. pnpm caches and external dependency space remain user-managed.
- Git backup requires `git` installed, working system credentials for the private repository, and a branch that permits `--force-with-lease` updates. If a host or protection rule forbids forced updates, latest-only sync fails with an error. Plaintext HTTP/Git protocols and credentials embedded in URLs are unsupported. Authentication, network and timeout errors are shown with a localized message plus a redacted Git summary. The plugin never creates a remote repository; you must create it and keep it private.
- Latest-only backups and replacement sync were tested on DSH 0.4.0-rc.1 only; DSH 0.3 inherits the older list/enable/disable/remove features, and 0.2 is unsupported.

## License

MIT.

# Plugin Butler · dsh-plugin-butler

English | [简体中文](README.md)

**A dedicated management tab for the DeepSeek Harness (DSH) Plugins page: see what is installed, enable or disable it, back it up and restore it, and remove one or several plugins with a clear confirmation flow.**

Version **1.2.0**, supporting **DSH 0.3.0-rc.4 and 0.4.0-rc.1** (`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`); the 1.2.0 backup/restore feature is verified on **DSH 0.4.0-rc.1**.

![Plugin Butler in an isolated test profile](docs/butler-overview.png)

## Installation (start here)

GitHub repository: <https://github.com/1953056507/dsh-plugin-butler>

### Requirements

- DeepSeek Harness Desktop **0.3.x or 0.4.x** (listing/enable/disable/remove 1.0.0 tested on 0.3.0-rc.4; 1.2.0 listing, backup/restore, enable/disable and removal tested on 0.4.0-rc.1; 0.5 and later are not yet supported).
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

> DSH displays its third-party plugin trust notice during installation. This plugin reads only DSH's public plugin metadata and performs enable/disable/remove/restore through DSH's official plugin manager. Listing and local backup operations make no network requests themselves; when restoring a plugin whose external dependencies are not in the local pnpm cache, the official plugin manager may contact package registries according to pnpm's normal rules.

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
- **Protection**: Plugin Butler cannot disable, back up, or delete itself from this tab. Built-in, installation-owned and other protected bundles have the relevant controls disabled with an explanation.

## What deletion does

Plugin Butler never edits profile files or calls `rm` on its own. It delegates every read and mutation to DSH's official `pluginManager` Remote:

1. deselects the bundle in the current profile;
2. uninstalls the dependency through DSH's pnpm path and lets DSH recompose/reload the profile;
3. updates the profile manifest/lockfile and in-memory inventory;
4. the tab reloads. Failures such as `bundle-in-use`, `not-removable` or `stop-profile` are surfaced with their reason.

It does **not** delete sessions, workspaces, model credentials or other user data, and it does **not** remove local `link:` plugin source folders. For a local link dependency, pnpm may leave an unreferenced symbolic link under the profile's `node_modules` after the dependency is removed; DSH no longer lists, selects or loads it, and the source folder is kept.

## Plugin backup and restore (1.2.0)

Plugin Butler's **Plugin backups** area keeps local snapshots of installed plugins:

- **Location and format**: `DSH_HOME/plugin-butler-backups/<backup-id>/` contains `backup.json` (package name, version, saved enabled state, creation time, size) and `package/` with the installed plugin's package files. Nothing is uploaded.
- **What is included**: the third-party plugin's own package files, version and enabled/disabled state. Copying excludes `.git`, `node_modules` and `.DS_Store`. Sessions, workspaces, model credentials, profile configuration (`cordis.patch.yml`), plugin runtime data and external dependency `node_modules` are not included.
- **Scope**: only external bundles installed in the current profile (`installed: true`). `dsh-plugin-butler` itself and `@deepseek-ai/dsh-*` built-in/official bundles cannot be backed up here; keep Butler's source checkout or GitHub repository separately.
- **State labels**: every backup shows the saved version, enabled state, time and size, plus **Currently installed**, **Not installed**, or **Another version installed**. Restore is disabled when the current version and enabled state already match.
- **Restoring a missing plugin**: the host packs the backed-up `package/` into `.plugin-butler-restored/<digest>.tgz` inside the current profile, then asks the official DSH `pluginManager.installBundle(<tgz>, { enabled: savedState, expected: { name, version } })` to install it. Compatibility checks, pnpm, locking and HMR remain DSH's responsibility. A plugin saved as disabled is installed with `enabled: false`. The stable archive lives in the profile, so deleting the backup record later does not break the restored plugin.
- **Restoring an installed matching version**: existing program files are not overwritten; the host only calls official `setBundleEnabled` to synchronize the saved enabled state. If version and state already match, it returns a no-op.
- **Version-conflict protection**: if another version of the same package is installed, the API returns `VERSION_CONFLICT` without uninstalling or overwriting it. Delete the current version in the plugin list first, then restore the older backup. Restoring never removes other plugins added later.
- **Validation and cleanup**: backup IDs accept only letters, digits and hyphens. Restore validates backup metadata and the backed-up `package/package.json` name/version before building the archive; deleting a backup asks for confirmation. Because `.git`/`node_modules` are not copied, restoring a package's external dependencies may rely on the local pnpm cache or package registries.

## Safety

- Every deletion requires confirmation; the dialog lists each package, explains the impact, states that local source is kept, focuses **Cancel** first, and supports Escape or backdrop cancel.
- Self toggle/delete/select controls are disabled so the management surface cannot vanish mid-operation.
- Non-removable bundles cannot be deleted from the UI; the host manager still rechecks permissions and compatibility.
- Mutations are serialized: while an operation runs, conflicting buttons are disabled.
- Errors are shown explicitly; partial batch results list both failures and successful removals.
- Backup endpoints are host routes under DSH Web's default authentication, accept JSON bodies up to 16 KB, and allow plugin names only from the current official `listBundles` result rather than arbitrary paths. Backup/restore/delete are serialized. Butler, built-in plugins, model credentials, sessions and plugin configuration are not backed up. Restore goes through DSH's official manager and checks expected name/version.
- The UI reads only plugin metadata, does not inspect credentials or session content, and backup files never leave the machine.

## Implementation

- Browser half: `window.__ModuleLoader__.load` factory returning `{ apply, inject }`; injects `slots`, `locale`, `remote`, `remote.pluginManager`.
- Slot: `plugins.tab`, id `plugin-butler`, order `40`.
- Remote calls: `listBundles({})`, `setBundleEnabled(name, enabled)`, `removeBundle(name)`; event: `plugin-manager/changed`.
- Host half: `index.js` injects `webServer`, `pluginManager`, `profileContext` and registers authenticated same-origin backup routes; `backup.js` stores snapshots and restores through the official manager. Browser mutations still use the official `pluginManager` Remote.
- Backup routes: `GET /plugin-butler/backups`; `POST /plugin-butler/backups/create {name}`; `POST /plugin-butler/backups/restore {id}`; `POST /plugin-butler/backups/delete {id}`.
- Restore uses `ctx.pluginManager.installBundle(tgz, {enabled, expected})` or `setBundleEnabled`; it does not hand-edit profile `package.json`. Per-profile restore archives stay under `.plugin-butler-restored/`.
- No runtime imports of `@deepseek-ai/*`; only the shared browser `react` module is required.
- The list contains externally installed bundles from the current profile (`installed: true` or `availability: "profile"`). DSH core infrastructure under `@deepseek-ai/dsh-*` and installation-shipped optional bundles stay on DSH's own Installed / Experimental page.

## Verification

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
- Backups are local snapshots, not cloud sync. They are not automatically rotated; delete old snapshots in the UI to reclaim space. Restored plugins are independent copies installed from an archive under the profile and no longer track edits to the original local source. The 1.2.0 backup feature was tested on 0.4.0-rc.1 only; 0.3 support for it is not claimed.

## License

MIT.

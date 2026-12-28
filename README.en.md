# Plugin Butler · dsh-plugin-butler

English | [简体中文](README.md)

**A dedicated management tab for the DeepSeek Harness (DSH) Plugins page: see what is installed, enable or disable it, and remove one or several plugins with a clear confirmation flow.**

Version **1.1.0**, supporting **DSH 0.3.0-rc.4 and 0.4.0-rc.1** (`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).

![Plugin Butler in an isolated test profile](docs/butler-overview.png)

## Installation (start here)

GitHub repository: <https://github.com/1953056507/dsh-plugin-butler>

### Requirements

- DeepSeek Harness Desktop **0.3.x or 0.4.x** (1.0.0 tested on 0.3.0-rc.4; 1.1.0 tested on 0.4.0-rc.1; 0.5 and later are not yet supported).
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

> DSH displays its third-party plugin trust notice during installation. This plugin reads only DSH's public plugin metadata and performs enable/disable/remove through DSH's official plugin manager; it makes no external network requests.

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
- The Butler tab lists installed plugins with versions, state badges, search, and enable/disable/delete controls.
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
- **Protection**: Plugin Butler cannot disable or delete itself from this tab. Built-in, installation-owned and other protected bundles have delete disabled with an explanation.

## What deletion does

Plugin Butler never edits profile files or calls `rm` on its own. It delegates every read and mutation to DSH's official `pluginManager` Remote:

1. deselects the bundle in the current profile;
2. uninstalls the dependency through DSH's pnpm path and lets DSH recompose/reload the profile;
3. updates the profile manifest/lockfile and in-memory inventory;
4. the tab reloads. Failures such as `bundle-in-use`, `not-removable` or `stop-profile` are surfaced with their reason.

It does **not** delete sessions, workspaces, model credentials or other user data, and it does **not** remove local `link:` plugin source folders. For a local link dependency, pnpm may leave an unreferenced symbolic link under the profile's `node_modules` after the dependency is removed; DSH no longer lists, selects or loads it, and the source folder is kept.

## Safety

- Every deletion requires confirmation; the dialog lists each package, explains the impact, states that local source is kept, focuses **Cancel** first, and supports Escape or backdrop cancel.
- Self toggle/delete/select controls are disabled so the management surface cannot vanish mid-operation.
- Non-removable bundles cannot be deleted from the UI; the host manager still rechecks permissions and compatibility.
- Mutations are serialized: while an operation runs, conflicting buttons are disabled.
- Errors are shown explicitly; partial batch results list both failures and successful removals.
- The UI reads only plugin metadata, does not inspect credentials or session content, and makes no external network requests.

## Implementation

- Browser half: `window.__ModuleLoader__.load` factory returning `{ apply, inject }`; injects `slots`, `locale`, `remote`, `remote.pluginManager`.
- Slot: `plugins.tab`, id `plugin-butler`, order `40`.
- Remote calls: `listBundles({})`, `setBundleEnabled(name, enabled)`, `removeBundle(name)`; event: `plugin-manager/changed`.
- Host half: a no-op bundle row so DSH serves the declared `dsh.client` bundle; no extra tools, routes or permissions.
- No runtime imports of `@deepseek-ai/*`; only the shared browser `react` module is required.
- The list contains externally installed bundles from the current profile (`installed: true` or `availability: "profile"`). DSH core infrastructure under `@deepseek-ai/dsh-*` and installation-shipped optional bundles stay on DSH's own Installed / Experimental page.

## Verification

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
- Manages bundles of the current profile only; installation remains in the official Installed → Add plugin flow.
- Keeps local link source folders and respects DSH's compatibility and management-required protections.

## License

MIT.

// dsh-plugin-butler — browser half.
//
// A dedicated "插件管家" tab on DSH's official Plugins page. Every mutation
// goes through the official `pluginManager` Remote: this bundle never edits
// profile files or deletes package directories itself. That keeps DSH's
// profile lock, compatibility checks, pnpm uninstall and hot unloading in
// charge of the destructive work, while this plugin supplies the management
// surface, confirmation flow and batch cleanup.
window.__ModuleLoader__.load({
  id: "dsh-plugin-butler",
  factory: (require) => {
    "use strict";

    const React = require("react");
    const h = React.createElement;
    const NS = "pluginButler";
    const SELF_NAME = "dsh-plugin-butler";
    const CSS_TAG_ID = "dsh-plugin-butler/butler.css";

    const STRINGS = {
      zh: {
        tabLabel: "插件管家",
        heading: "插件管家",
        subtitle: "集中查看、启停、备份、恢复和删除当前 DSH 配置中已安装的插件。更改会立即写入当前 profile，并对此 profile 的所有会话生效。",
        refresh: "刷新",
        refreshing: "读取中…",
        searchPlaceholder: "按名称、包名或说明搜索插件",
        searchAria: "搜索插件",
        filterAll: "全部",
        filterEnabled: "已启用",
        filterDisabled: "已停用",
        filterRemovable: "可删除",
        statInstalled: "已安装",
        statEnabled: "已启用",
        statRemovable: "可删除",
        statSelected: "已选择",
        selectAll: "全选当前列表中的可删除插件",
        selectAriaPrefix: "选择插件 ",
        deleteSelected: "删除所选",
        deleteSelectedAria: "删除所选插件",
        loading: "正在读取插件列表…",
        loadFailed: "读取插件列表失败",
        retry: "重试",
        empty: "没有符合条件的插件",
        emptyHint: "换一个关键词或筛选条件试试。",
        noDescription: "这个插件没有填写说明。",
        badgeEnabled: "已启用",
        badgeDisabled: "已停用",
        badgeError: "异常",
        badgeSelf: "本插件",
        badgeLocal: "本地",
        badgeProtected: "受保护",
        enable: "启用",
        disable: "停用",
        delete: "删除",
        deleteAriaPrefix: "删除插件 ",
        toggleAriaPrefix: "切换插件启用状态 ",
        protectedRemove: "此插件不是由当前 profile 安装，或由 DSH 自身管理，不能在这里删除。",
        protectedToggle: "这个插件开关由 DSH 或其他配置层管理，不能在这里切换。",
        selfHint: "插件管家不能删除或停用自己，以免管理界面在执行中消失。",
        protectedHint: "由 DSH 提供或受保护的插件不可删除。",
        localHint: "本地源码目录不会被删除。",
        dismissNotice: "关闭提示",
        removingNotice: "正在卸载所选插件，请稍候…",
        confirmTitleOne: "删除这个插件？",
        confirmTitleMany: "删除所选插件？",
        confirmIntroOne: "将从当前 DSH 配置卸载以下插件：",
        confirmIntroMany: "将从当前 DSH 配置依次卸载以下插件：",
        confirmNotice: "这会移除它的依赖声明和启用配置，相关功能会停止。操作不会删除你的会话、工作区或其他数据。",
        confirmKeepSource: "如果这是通过本地 link 安装的插件，只会解除安装，源码文件夹会保留。",
        confirmCancel: "取消",
        confirmRemoveOne: "确认删除",
        confirmRemoveMany: "确认删除所选",
        removingItem: "卸载中",
        removedPrefix: "已删除：",
        toggleFailedPrefix: "操作失败：",
        enableSuccessPrefix: "已启用：",
        disableSuccessPrefix: "已停用：",
        restartHint: "更改已保存，需要重启 DSH 后生效。",
        overrideHint: "更改已保存，但可能被更高优先级的配置覆盖。",
        removeFailedPrefix: "删除未全部完成",
        partialSuccessPrefix: "已成功删除：",
        unknownError: "DSH 没有返回具体原因，请稍后重试。",
        errNotRemovable: "DSH 拒绝删除：该插件由安装包提供或受保护。",
        errBundleInUse: "仍有其他配置层在使用这个插件，请先停用对应配置后重试。",
        errStopProfile: "当前 profile 以仅启动时应用的模式运行；请停止 DSH 后通过命令行卸载。",
        errManagementRequired: "这是插件管理自身依赖的组件，不能删除。",
        errUnaddressable: "这个配置项没有可持久化修改的唯一位置，无法在这里删除。",
        requestFailed: "请求失败，请检查 DSH 是否仍在运行。",
        footerNote: "删除与恢复由 DSH 官方插件管理器执行：会卸载或安装依赖并应用配置变更，不会手动删除本地插件源码。",
        backup: "备份",
        backupAll: "备份全部",
        backupBusy: "备份中…",
        backupsTitle: "插件备份",
        backupsSubtitle: "把已安装插件的程序包、版本与启用状态保存到本机。误删后可从备份恢复；不包含会话或模型凭据。",
        backupsRefresh: "刷新备份",
        backupsLoading: "正在读取备份…",
        backupsLoadFailed: "读取备份失败",
        backupsEmpty: "还没有插件备份。",
        backupsEmptyHint: "点插件行的「备份」，或点「备份全部」创建第一份备份。",
        backupNoPlugins: "当前没有可备份的已安装第三方插件。",
        backupsLocation: "备份只保存在本机 DSH_HOME/plugin-butler-backups，不会上传网络。",
        backupSuccessPrefix: "已备份：",
        backupsPartialFailed: "部分插件未能备份",
        backupFailedPrefix: "备份失败：",
        backupStateInstalled: "当前已安装",
        backupStateMissing: "当前未安装",
        backupStateConflict: "当前已安装其他版本",
        backupAlreadyCurrent: "当前已安装相同版本，且启用状态一致。",
        backupConflictHint: "请先在插件列表中删除当前已安装的版本，再恢复这份备份。",
        backupSelfHint: "插件管家不备份自身；请直接保留它的安装源码或 GitHub 仓库。",
        restore: "恢复",
        restoring: "恢复中…",
        restoreTitle: "从备份恢复插件？",
        restoreIntro: "将使用 DSH 官方插件管理器恢复：",
        restoreNotice: "不会删除后来新增的其他插件；如果当前已安装同名但不同版本，为安全起见不会覆盖。相同版本则按备份同步启用状态。",
        restoreConfirm: "确认恢复",
        restoreSuccessPrefix: "已从备份恢复：",
        restoreStateSuccessPrefix: "已从备份同步启用状态：",
        restoreAlready: "插件已安装且状态一致，无需改动：",
        restoreFailedPrefix: "恢复失败：",
        deleteBackup: "删除备份",
        deleteBackupBusy: "删除中…",
        deleteBackupTitle: "删除这份备份？",
        deleteBackupNotice: "只会删除本机的备份文件；已经安装的插件和它的配置不会受影响。",
        deleteBackupConfirm: "确认删除备份",
        deleteBackupSuccess: "已删除备份：",
        deleteBackupFailedPrefix: "删除备份失败：",
        backupErrBusy: "另一个备份操作正在进行，请稍后再试。",
        backupErrPluginNotFound: "插件已不在当前 profile 的已安装列表中。",
        backupErrNotBackupable: "这个插件受保护，或不是当前 profile 安装的第三方插件，不能备份。",
        backupErrSourceMissing: "找不到已安装插件的程序文件，无法备份。",
        backupErrSourceInvalid: "已安装插件的 package.json 不完整，或与插件列表不一致。",
        backupErrNotFound: "备份不存在，可能已被删除。",
        backupErrIncomplete: "备份文件不完整或已损坏，无法恢复。",
        backupErrArchive: "无法打包备份文件，恢复未开始。",
        backupErrRestore: "DSH 插件管理器未能安装这份备份。",
        backupErrIncompatible: "该插件与当前 DSH 版本不兼容。",
        backupErrCreate: "复制插件文件失败，请检查磁盘空间和权限。",
        backupErrDelete: "删除备份目录失败，请检查文件是否被占用。",
        backupErrList: "读取备份目录失败。",
        backupErrNetwork: "无法连接插件备份服务，请确认 DSH 仍在运行。",
        backupErrGeneric: "操作失败，请稍后重试。",
      },
      en: {
        tabLabel: "Butler",
        heading: "Plugin Butler",
        subtitle: "Review, enable, disable, back up, restore, and remove plugins installed in this DSH profile. Changes are saved to the profile and apply to all of its sessions.",
        refresh: "Refresh",
        refreshing: "Loading…",
        searchPlaceholder: "Search by title, package name, or description",
        searchAria: "Search plugins",
        filterAll: "All",
        filterEnabled: "Enabled",
        filterDisabled: "Disabled",
        filterRemovable: "Removable",
        statInstalled: "installed",
        statEnabled: "enabled",
        statRemovable: "removable",
        statSelected: "selected",
        selectAll: "Select all removable plugins in this list",
        selectAriaPrefix: "Select plugin ",
        deleteSelected: "Delete selected",
        deleteSelectedAria: "Delete selected plugins",
        loading: "Reading installed plugins…",
        loadFailed: "Could not read the plugin list",
        retry: "Retry",
        empty: "No plugins match",
        emptyHint: "Try another keyword or filter.",
        noDescription: "This plugin has no description.",
        badgeEnabled: "Enabled",
        badgeDisabled: "Disabled",
        badgeError: "Error",
        badgeSelf: "This plugin",
        badgeLocal: "Local",
        badgeProtected: "Protected",
        enable: "Enable",
        disable: "Disable",
        delete: "Delete",
        deleteAriaPrefix: "Delete plugin ",
        toggleAriaPrefix: "Toggle plugin ",
        protectedRemove: "This plugin is supplied by DSH or is not a profile dependency, so it cannot be removed here.",
        protectedToggle: "This switch is controlled by DSH or another configuration layer.",
        selfHint: "Plugin Butler protects itself so its management UI cannot disappear mid-operation.",
        protectedHint: "This plugin is supplied or protected by DSH and cannot be removed.",
        localHint: "The local source directory is kept.",
        dismissNotice: "Dismiss notice",
        removingNotice: "Uninstalling the selected plugin(s)…",
        confirmTitleOne: "Delete this plugin?",
        confirmTitleMany: "Delete the selected plugins?",
        confirmIntroOne: "This plugin will be uninstalled from the current DSH profile:",
        confirmIntroMany: "These plugins will be uninstalled from the current DSH profile, in order:",
        confirmNotice: "Its dependency declaration and enablement are removed and its features stop. Your sessions, workspaces and other data are not deleted.",
        confirmKeepSource: "For a plugin installed from a local link, only the installation is removed; the source folder is kept.",
        confirmCancel: "Cancel",
        confirmRemoveOne: "Delete plugin",
        confirmRemoveMany: "Delete selected",
        removingItem: "Uninstalling",
        removedPrefix: "Removed: ",
        toggleFailedPrefix: "Action failed: ",
        enableSuccessPrefix: "Enabled: ",
        disableSuccessPrefix: "Disabled: ",
        restartHint: "The change was saved and takes effect after DSH restarts.",
        overrideHint: "The change was saved but may be overridden by a higher-priority layer.",
        removeFailedPrefix: "Deletion did not complete",
        partialSuccessPrefix: "Successfully removed: ",
        unknownError: "DSH returned no further details. Try again.",
        errNotRemovable: "DSH refused: this plugin is installation-owned or protected.",
        errBundleInUse: "Another configuration layer still uses this bundle. Disable that configuration and retry.",
        errStopProfile: "This profile applies changes only at startup. Stop DSH and uninstall from the command line.",
        errManagementRequired: "This component is required by plugin management and cannot be removed.",
        errUnaddressable: "This entry has no unique persistent target, so it cannot be removed here.",
        requestFailed: "The request failed. Check that DSH is still running.",
        footerNote: "Removal and restore use DSH's official plugin manager: it uninstalls or installs the dependency and applies profile changes, without deleting local plugin source folders.",
        backup: "Back up",
        backupAll: "Back up all",
        backupBusy: "Backing up…",
        backupsTitle: "Plugin backups",
        backupsSubtitle: "Save installed plugin packages, versions and enabled state on this machine so deleted plugins can be restored. Sessions and model credentials are not included.",
        backupsRefresh: "Refresh backups",
        backupsLoading: "Reading backups…",
        backupsLoadFailed: "Could not read backups",
        backupsEmpty: "No plugin backups yet.",
        backupsEmptyHint: "Use Back up on a plugin row, or Back up all, to create your first backup.",
        backupNoPlugins: "There are no installed third-party plugins to back up.",
        backupsLocation: "Backups stay on this machine in DSH_HOME/plugin-butler-backups and are never uploaded.",
        backupSuccessPrefix: "Backed up: ",
        backupsPartialFailed: "Some plugins were not backed up",
        backupFailedPrefix: "Backup failed: ",
        backupStateInstalled: "Currently installed",
        backupStateMissing: "Not installed",
        backupStateConflict: "Another version installed",
        backupAlreadyCurrent: "The same version is already installed with the same enabled state.",
        backupConflictHint: "Delete the currently installed version from the plugin list first, then restore this backup.",
        backupSelfHint: "Plugin Butler does not back up itself; keep its installation source or GitHub repository instead.",
        restore: "Restore",
        restoring: "Restoring…",
        restoreTitle: "Restore plugin from backup?",
        restoreIntro: "DSH's official plugin manager will restore:",
        restoreNotice: "Plugins added later are not removed. A different installed version of the same plugin is not overwritten for safety. For an installed matching version, its enabled state is synchronized from the backup.",
        restoreConfirm: "Restore plugin",
        restoreSuccessPrefix: "Restored from backup: ",
        restoreStateSuccessPrefix: "Restored saved enabled state: ",
        restoreAlready: "Already installed with the same state: ",
        restoreFailedPrefix: "Restore failed: ",
        deleteBackup: "Delete backup",
        deleteBackupBusy: "Deleting…",
        deleteBackupTitle: "Delete this backup?",
        deleteBackupNotice: "Only the local backup files are removed. Installed plugins and their configuration are not affected.",
        deleteBackupConfirm: "Delete backup",
        deleteBackupSuccess: "Backup deleted: ",
        deleteBackupFailedPrefix: "Could not delete backup: ",
        backupErrBusy: "Another backup operation is already running. Try again shortly.",
        backupErrPluginNotFound: "The plugin is no longer in this profile's installed list.",
        backupErrNotBackupable: "This plugin is protected or is not a third-party plugin installed in this profile, so it cannot be backed up.",
        backupErrSourceMissing: "The installed plugin files could not be found.",
        backupErrSourceInvalid: "The installed plugin's package.json is incomplete or no longer matches the plugin list.",
        backupErrNotFound: "The backup does not exist; it may already have been deleted.",
        backupErrIncomplete: "The backup files are missing or damaged and cannot be restored.",
        backupErrArchive: "The backup could not be packaged for restore; nothing was installed.",
        backupErrRestore: "DSH's plugin manager could not install this backup.",
        backupErrIncompatible: "This plugin is incompatible with the current DSH version.",
        backupErrCreate: "The plugin files could not be copied. Check free disk space and permissions.",
        backupErrDelete: "The backup directory could not be removed. Check whether a file is in use.",
        backupErrList: "The backup directory could not be read.",
        backupErrNetwork: "Could not reach the local backup service. Check that DSH is still running.",
        backupErrGeneric: "The operation failed. Try again.",
      },
    };

    const CODE_KEYS = {
      "not-removable": "errNotRemovable",
      "bundle-in-use": "errBundleInUse",
      "stop-profile": "errStopProfile",
      "management-required": "errManagementRequired",
      "unaddressable": "errUnaddressable",
    };

    const CSS = [
      ".dshpb-root{box-sizing:border-box;display:flex;flex-direction:column;gap:14px;width:100%;max-width:1040px;padding-bottom:32px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;}",
      ".dshpb-root *,.dshpb-dialog *{box-sizing:border-box;}",
      ".dshpb-head{display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap;}",
      ".dshpb-headText{min-width:220px;flex:1;}",
      ".dshpb-title{margin:0;font-size:18px;font-weight:650;line-height:1.4;letter-spacing:.01em;color:var(--dsw-alias-label-primary);}",
      ".dshpb-sub{margin:4px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12.5px;line-height:1.65;}",
      ".dshpb-stats{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px;}",
      ".dshpb-stat{display:inline-flex;align-items:baseline;gap:4px;padding:2px 9px;border:.5px solid var(--dsw-alias-border-l4);border-radius:999px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:1.6;white-space:nowrap;}",
      ".dshpb-stat strong{font-size:12.5px;font-weight:650;color:var(--dsw-alias-label-primary);}",
      ".dshpb-statSelected{border-color:rgba(79,125,255,.38);background:rgba(79,125,255,.09);color:var(--dsw-alias-brand-primary,#4f7dff);}",
      ".dshpb-statSelected strong{color:inherit;}",
      ".dshpb-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}",
      ".dshpb-search{position:relative;flex:1 1 240px;min-width:200px;max-width:390px;}",
      ".dshpb-search svg{position:absolute;left:10px;top:50%;width:15px;height:15px;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary);pointer-events:none;}",
      ".dshpb-input{appearance:none;width:100%;height:34px;padding:0 12px 0 32px;border:.5px solid var(--dsw-alias-border-l4);border-radius:9px;background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1.5;outline:none;transition:border-color .15s,background .15s;}",
      ".dshpb-input::placeholder{color:var(--dsw-alias-label-tertiary);}",
      ".dshpb-input:hover{border-color:var(--dsw-alias-label-dimmed);}",
      ".dshpb-input:focus-visible{border-color:var(--dsw-alias-brand-primary,#4f7dff);box-shadow:0 0 0 2px rgba(79,125,255,.15);}",
      ".dshpb-filters{display:inline-flex;align-items:center;gap:3px;padding:3px;border:.5px solid var(--dsw-alias-border-l4);border-radius:10px;background:var(--dsw-alias-bg-layer-3);flex-wrap:wrap;}",
      ".dshpb-filter{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);height:27px;padding:0 10px;border-radius:7px;font:inherit;font-size:12px;line-height:1.5;cursor:pointer;white-space:nowrap;transition:color .15s,background .15s;}",
      ".dshpb-filter:hover{color:var(--dsw-alias-label-primary);}",
      ".dshpb-filter[aria-pressed=true]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 .5px 2px rgba(15,23,42,.1);}",
      ".dshpb-spacer{flex:1;}",
      ".dshpb-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:30px;padding:0 11px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.5;white-space:nowrap;cursor:pointer;transition:border-color .15s,background .15s,color .15s,opacity .15s;}",
      ".dshpb-btn:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-dimmed);background:var(--dsw-alias-interactive-bg-hover);}",
      ".dshpb-btn:focus-visible,.dshpb-rowCheck:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4f7dff);outline-offset:2px;}",
      ".dshpb-btn:disabled{opacity:.45;cursor:default;}",
      ".dshpb-btnDanger{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:rgba(220,38,38,.32);background:rgba(220,38,38,.045);}",
      ".dshpb-btnDanger:hover:not(:disabled){color:#fff;border-color:var(--dsw-alias-state-error-primary,#dc2626);background:var(--dsw-alias-state-error-primary,#dc2626);}",
      ".dshpb-btnDangerSolid{color:#fff;border-color:var(--dsw-alias-state-error-primary,#dc2626);background:var(--dsw-alias-state-error-primary,#dc2626);}",
      ".dshpb-btnDangerSolid:hover:not(:disabled){color:#fff;border-color:var(--dsw-alias-state-error-primary,#dc2626);background:var(--dsw-alias-state-error-primary,#dc2626);filter:brightness(1.06);}",
      ".dshpb-btnPrimary{color:#fff;border-color:var(--dsw-alias-brand-primary,#4f7dff);background:var(--dsw-alias-brand-primary,#4f7dff);}",
      ".dshpb-btnPrimary:hover:not(:disabled){color:#fff;border-color:var(--dsw-alias-brand-primary,#4f7dff);background:var(--dsw-alias-brand-primary,#4f7dff);filter:brightness(1.06);}",
      ".dshpb-btn svg{width:13px;height:13px;flex:none;}",
      ".dshpb-btnRefresh svg{transition:transform .5s ease;}",
      ".dshpb-btnRefresh.dshpb-spinning svg{animation:dshpb-spin 1s linear infinite;}",
      "@keyframes dshpb-spin{to{transform:rotate(360deg);}}",
      ".dshpb-notice{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:10px;background:var(--dsw-alias-bg-layer-3);font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary);}",
      ".dshpb-noticeSuccess{border-color:rgba(34,160,90,.32);background:rgba(34,160,90,.075);color:var(--dsw-alias-label-primary);}",
      ".dshpb-noticeError{border-color:rgba(220,38,38,.32);background:rgba(220,38,38,.065);color:var(--dsw-alias-label-primary);}",
      ".dshpb-noticeInfo{border-color:rgba(79,125,255,.32);background:rgba(79,125,255,.065);color:var(--dsw-alias-label-primary);}",
      ".dshpb-noticeBody{flex:1;min-width:0;overflow-wrap:anywhere;}",
      ".dshpb-noticeTitle{font-weight:600;margin-bottom:2px;}",
      ".dshpb-noticeList{margin:3px 0 0;padding-left:18px;}",
      ".dshpb-noticeList li{margin:1px 0;overflow-wrap:anywhere;}",
      ".dshpb-noticeClose{appearance:none;flex:none;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);width:22px;height:22px;padding:0;border-radius:6px;font:inherit;font-size:17px;line-height:20px;cursor:pointer;}",
      ".dshpb-noticeClose:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover);}",
      ".dshpb-listHead{display:flex;align-items:center;gap:8px;min-height:28px;padding:0 2px;}",
      ".dshpb-checkLabel{display:inline-flex;align-items:center;gap:7px;color:var(--dsw-alias-label-tertiary);font-size:12px;cursor:pointer;user-select:none;}",
      ".dshpb-rowCheck{width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-brand-primary,#4f7dff);cursor:pointer;flex:none;}",
      ".dshpb-rowCheck:disabled{cursor:default;opacity:.45;}",
      ".dshpb-countNote{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-size:11.5px;white-space:nowrap;}",
      ".dshpb-list{display:flex;flex-direction:column;gap:7px;}",
      ".dshpb-row{display:grid;grid-template-columns:22px minmax(0,1fr) auto;align-items:center;gap:10px;padding:11px 13px;border:.5px solid var(--dsw-alias-border-l4);border-radius:12px;background:var(--dsw-alias-bg-layer-3);list-style:none;transition:border-color .16s,background .16s;}",
      ".dshpb-row:hover{border-color:var(--dsw-alias-label-dimmed);}",
      ".dshpb-rowSelected{border-color:rgba(79,125,255,.45);background:rgba(79,125,255,.055);}",
      ".dshpb-rowError{border-color:rgba(220,38,38,.25);}",
      ".dshpb-checkCell{display:flex;align-items:center;justify-content:center;align-self:start;padding-top:3px;}",
      ".dshpb-content{min-width:0;display:flex;flex-direction:column;gap:2px;}",
      ".dshpb-rowTop{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;}",
      ".dshpb-name{font-size:13.5px;font-weight:600;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;}",
      ".dshpb-badges{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;}",
      ".dshpb-badge{display:inline-flex;align-items:center;height:19px;padding:0 6px;border:.5px solid var(--dsw-alias-border-l4);border-radius:5px;font-size:10.5px;line-height:1.5;font-weight:500;white-space:nowrap;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-layer-2);}",
      ".dshpb-badgeOk{color:var(--dsw-alias-state-success-primary,#16a34a);border-color:rgba(34,160,90,.3);background:rgba(34,160,90,.075);}",
      ".dshpb-badgeBad{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:rgba(220,38,38,.3);background:rgba(220,38,38,.065);}",
      ".dshpb-badgeBrand{color:var(--dsw-alias-brand-primary,#4f7dff);border-color:rgba(79,125,255,.3);background:rgba(79,125,255,.07);}",
      ".dshpb-badgeWarn{color:#b45309;border-color:rgba(180,83,9,.3);background:rgba(180,83,9,.08);}",
      ".dshpb-desc{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.55;overflow-wrap:anywhere;}",
      ".dshpb-pkgLine{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.6;}",
      ".dshpb-pkgName{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;overflow-wrap:anywhere;}",
      ".dshpb-dot{width:2px;height:2px;border-radius:50%;background:currentColor;opacity:.7;}",
      ".dshpb-rowErrorText{margin-top:2px;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:11.5px;line-height:1.55;overflow-wrap:anywhere;}",
      ".dshpb-rowHint{margin-top:1px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.5;}",
      ".dshpb-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;}",
      ".dshpb-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:190px;padding:28px 16px;border:.5px dashed var(--dsw-alias-border-l4);border-radius:12px;color:var(--dsw-alias-label-tertiary);text-align:center;font-size:12.5px;}",
      ".dshpb-stateTitle{color:var(--dsw-alias-label-primary);font-size:13.5px;font-weight:600;}",
      ".dshpb-spinner{width:20px;height:20px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary,#4f7dff);border-radius:50%;animation:dshpb-spin .8s linear infinite;}",
      ".dshpb-foot{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.65;}",
      ".dshpb-backups{margin-top:6px;padding-top:16px;border-top:.5px solid var(--dsw-alias-border-l4);display:flex;flex-direction:column;gap:10px;}",
      ".dshpb-backupsHead{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap;}",
      ".dshpb-backupsTitleWrap{flex:1;min-width:220px;}",
      ".dshpb-backupsTitle{margin:0;color:var(--dsw-alias-label-primary);font-size:15px;font-weight:650;line-height:1.45;}",
      ".dshpb-backupsSub{margin:3px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.6;}",
      ".dshpb-backupsActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".dshpb-backupList{display:flex;flex-direction:column;gap:7px;margin:0;padding:0;list-style:none;}",
      ".dshpb-backupItem{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:11px;background:var(--dsw-alias-bg-layer-3);}",
      ".dshpb-backupMain{flex:1;min-width:220px;display:flex;flex-direction:column;gap:2px;}",
      ".dshpb-backupTop{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;}",
      ".dshpb-backupName{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600;line-height:1.5;overflow-wrap:anywhere;}",
      ".dshpb-backupMeta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.6;overflow-wrap:anywhere;}",
      ".dshpb-backupActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;}",
      ".dshpb-backupState{display:flex;align-items:center;justify-content:center;min-height:72px;padding:16px 14px;border:.5px dashed var(--dsw-alias-border-l4);border-radius:11px;color:var(--dsw-alias-label-tertiary);text-align:center;font-size:12px;line-height:1.6;}",
      ".dshpb-backupStateText{display:flex;flex-direction:column;align-items:center;gap:3px;}",
      ".dshpb-backupStateTitle{color:var(--dsw-alias-label-primary);font-weight:600;}",
      ".dshpb-backupFoot{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.65;}",
      ".dshpb-overlay{position:fixed;inset:0;z-index:2500;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.48);backdrop-filter:blur(2px);}",
      ".dshpb-dialog{width:min(470px,calc(100vw - 40px));max-height:min(620px,calc(100vh - 48px));overflow:auto;padding:20px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-base);box-shadow:0 18px 60px rgba(15,23,42,.28);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.6;}",
      ".dshpb-dialogTitle{margin:0 0 6px;font-size:16px;font-weight:650;line-height:1.45;}",
      ".dshpb-dialogText{margin:0 0 8px;color:var(--dsw-alias-label-secondary);font-size:12.5px;}",
      ".dshpb-confirmList{list-style:none;margin:0 0 10px;padding:0;display:flex;flex-direction:column;gap:5px;max-height:180px;overflow:auto;}",
      ".dshpb-confirmItem{display:flex;flex-direction:column;gap:1px;padding:7px 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:8px;background:var(--dsw-alias-bg-layer-3);}",
      ".dshpb-confirmItem strong{font-size:12.5px;font-weight:600;overflow-wrap:anywhere;}",
      ".dshpb-confirmItem code{color:var(--dsw-alias-label-tertiary);font-size:10.5px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere;}",
      ".dshpb-dialogNote{margin:0 0 6px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:1.65;}",
      ".dshpb-dialogActions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;flex-wrap:wrap;}",
      "@media (max-width:720px){.dshpb-row{grid-template-columns:22px minmax(0,1fr);align-items:start;}.dshpb-actions{grid-column:2;justify-content:flex-start;}.dshpb-head{gap:8px;}.dshpb-toolbar{align-items:stretch;}.dshpb-search{max-width:none;}.dshpb-spacer{display:none;}.dshpb-btnRefresh{margin-left:auto;}}",
      "@media (prefers-reduced-motion:reduce){.dshpb-spinner,.dshpb-btnRefresh.dshpb-spinning svg{animation:none;}}",
    ].join("\n");

    const ICON_SEARCH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.4"></circle><path d="m10.4 10.4 3 3"></path></svg>';
    const ICON_REFRESH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.2 7.3A5.3 5.3 0 1 1 11.7 3.8"></path><path d="M11.8 1.8v2.5H9.3"></path></svg>';
    const ICON_TRASH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.7 4.2h10.6M6.2 4.2V2.9c0-.4.3-.7.7-.7h2.2c.4 0 .7.3.7.7v1.3m-5.7 0 .5 8.3c0 .5.4.8.9.8h4.9c.5 0 .9-.3.9-.8l.5-8.3M6.4 7v3.6M9.6 7v3.6"></path></svg>';
    const ICON_BACKUP = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2v6.9M5.5 6.7 8 9.2l2.5-2.5M3.1 10.2v2c0 .6.5 1.1 1.1 1.1h7.6c.6 0 1.1-.5 1.1-1.1v-2"></path></svg>';

    function dictString(key) {
      return (STRINGS.zh[key] === undefined ? key : STRINGS.zh[key]);
    }

    function tOf(props) {
      const t = typeof props.t === "function" ? props.t : dictString;
      return (key) => {
        try {
          const value = t(key);
          return typeof value === "string" ? value : dictString(key);
        } catch {
          return dictString(key);
        }
      };
    }

    function localized(value, resolveText) {
      if (typeof value === "string") return value;
      if (value === null || typeof value !== "object") return "";
      if (typeof resolveText === "function") {
        try {
          const text = resolveText(value);
          if (typeof text === "string" && text.length > 0) return text;
        } catch {
          // Fall through to a conservative local fallback.
        }
      }
      if (typeof value.zh === "string") return value.zh;
      if (typeof value.en === "string") return value.en;
      for (const candidate of Object.values(value)) {
        if (typeof candidate === "string" && candidate.length > 0) return candidate;
      }
      return "";
    }

    function titleOf(bundle, props) {
      return localized(bundle && bundle.meta ? bundle.meta.title : undefined, props.resolveText) || bundle.name;
    }

    function descriptionOf(bundle, props, t) {
      return localized(bundle && bundle.meta ? bundle.meta.description : undefined, props.resolveText)
        || (typeof bundle.description === "string" && bundle.description.trim().length > 0 ? bundle.description.trim() : "")
        || t("noDescription");
    }

    function isManaged(bundle) {
      return bundle !== null && typeof bundle === "object" && typeof bundle.name === "string"
        && !bundle.name.startsWith("@deepseek-ai/dsh-")
        && (bundle.installed === true || bundle.availability === "profile");
    }

    function isLocalSource(source) {
      if (typeof source !== "string") return false;
      const s = source.trim().toLowerCase();
      return s.startsWith("link:") || s.startsWith("file:") || s.startsWith(".") || s.startsWith("~/")
        || /^[a-z]:[\\/]/.test(s) || s.startsWith("/");
    }

    function canRemove(bundle) {
      return bundle !== null && bundle.removable === true && bundle.name !== SELF_NAME
        && !bundle.name.startsWith("@deepseek-ai/dsh-");
    }

    function canBackup(bundle) {
      return bundle !== null && typeof bundle === "object"
        && bundle.installed === true && bundle.availability === "profile"
        && bundle.name !== SELF_NAME && !bundle.name.startsWith("@deepseek-ai/dsh-");
    }

    const BACKUP_ERROR_KEYS = {
      BUSY: "backupErrBusy",
      PLUGIN_NOT_FOUND: "backupErrPluginNotFound",
      NOT_BACKUPABLE: "backupErrNotBackupable",
      SOURCE_MISSING: "backupErrSourceMissing",
      SOURCE_UNREADABLE: "backupErrSourceInvalid",
      SOURCE_INVALID: "backupErrSourceInvalid",
      BACKUP_NOT_FOUND: "backupErrNotFound",
      BACKUP_INCOMPLETE: "backupErrIncomplete",
      BACKUP_CORRUPT: "backupErrIncomplete",
      BACKUP_UNREADABLE: "backupErrList",
      BACKUP_ARCHIVE_FAILED: "backupErrArchive",
      RESTORE_FAILED: "backupErrRestore",
      BACKUP_CREATE_FAILED: "backupErrCreate",
      BACKUP_DELETE_FAILED: "backupErrDelete",
      BACKUP_LIST_FAILED: "backupErrList",
      NO_DSH_HOME: "backupErrGeneric",
      INTERNAL_ERROR: "backupErrGeneric",
    };

    async function callBackupApi(path, options) {
      let response;
      try {
        response = await fetch(path, Object.assign({ credentials: "same-origin", cache: "no-store" }, options || {}));
      } catch {
        const error = new Error("backup service unreachable");
        error.code = "NETWORK";
        throw error;
      }
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (!response.ok || payload === null || typeof payload !== "object" || payload.ok !== true) {
        const error = new Error(payload && typeof payload.error === "string" ? payload.error : "backup request failed");
        if (payload !== null && typeof payload === "object") Object.assign(error, payload);
        if (typeof error.code !== "string" || error.code.length === 0) error.code = "REQUEST_FAILED";
        throw error;
      }
      return payload;
    }

    function backupErrorText(error, t) {
      if (error === null || error === undefined) return t("backupErrGeneric");
      const code = typeof error === "object" && typeof error.code === "string" ? error.code : "";
      if (code === "NETWORK") return t("backupErrNetwork");
      if (code === "VERSION_CONFLICT") {
        const current = typeof error.currentVersion === "string" && error.currentVersion.length > 0 ? " v" + error.currentVersion : "";
        const backup = typeof error.backupVersion === "string" && error.backupVersion.length > 0 ? " v" + error.backupVersion : "";
        return t("backupStateConflict") + " (" + (current || "?") + " → " + (backup || "?") + "). " + t("backupConflictHint");
      }
      if (code !== "" && BACKUP_ERROR_KEYS[code] !== undefined) {
        let text = t(BACKUP_ERROR_KEYS[code]);
        if (code === "RESTORE_FAILED" && typeof error.reason === "string" && error.reason.length > 0) {
          if (error.reason === "incompatible-version") text += " " + t("backupErrIncompatible");
          else text += " (" + error.reason + ")";
        }
        return text;
      }
      if (typeof error.message === "string" && error.message.trim().length > 0) return error.message.trim();
      return t("backupErrGeneric");
    }

    function backupApplicationSuffix(application, t) {
      if (application === "restart-required") return " " + t("restartHint");
      if (application === "overridden") return " " + t("overrideHint");
      return "";
    }

    function backupTitleOf(backup, props) {
      return localized(backup && backup.plugin && backup.plugin.meta ? backup.plugin.meta.title : undefined, props.resolveText)
        || (backup && backup.plugin ? backup.plugin.name : "");
    }

    function formatBytes(bytes) {
      if (typeof bytes !== "number" || !isFinite(bytes) || bytes < 0) return "";
      if (bytes < 1024) return Math.round(bytes) + " B";
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
      return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    }

    function formatBackupTime(value) {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return typeof value === "string" ? value : "";
      return date.toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    }

    function errorMessage(error, t) {
      if (error === null || error === undefined) return t("unknownError");
      if (typeof error === "string") {
        const trimmed = error.trim();
        return trimmed.length > 0 ? trimmed : t("unknownError");
      }
      if (typeof error !== "object") return t("unknownError");
      const code = typeof error.code === "string" ? error.code : "";
      if (code !== "" && CODE_KEYS[code] !== undefined) return t(CODE_KEYS[code]);
      const detail = typeof error.diagnostic === "string" && error.diagnostic.trim().length > 0
        ? error.diagnostic.trim()
        : (typeof error.message === "string" ? error.message.trim() : "");
      if (detail.length > 0) return detail;
      return code.length > 0 ? code : t("unknownError");
    }

    function changeFailure(answer, t) {
      if (answer === null || answer === undefined || typeof answer !== "object") return t("unknownError");
      if (answer.ok === false) return errorMessage(answer.error, t);
      if (answer.ok !== true) return t("unknownError");
      const value = answer.value;
      if (value === null || value === undefined || typeof value !== "object") return t("unknownError");
      if (value.application === "failed") {
        const base = errorMessage(value.error, t);
        const output = value.packageResult && typeof value.packageResult.output === "string"
          ? value.packageResult.output.trim()
          : "";
        if (value.error && value.error.code === "operation-error" && output.length > 0) {
          return base + " " + output.split(/\r?\n/).slice(-3).join(" ").slice(0, 320);
        }
        return base;
      }
      if (value.application === "cancelled") return t("requestFailed");
      return null;
    }

    function changeSuffix(answer, t) {
      const application = answer && answer.ok === true && answer.value ? answer.value.application : "";
      if (application === "restart-required") return " " + t("restartHint");
      if (application === "overridden") return " " + t("overrideHint");
      return "";
    }

    function Badge(props) {
      return h("span", { className: "dshpb-badge " + (props.tone ? "dshpb-badge" + props.tone : "") }, props.children);
    }

    function Notice(props) {
      const notice = props.notice;
      return h(
        "div",
        { className: "dshpb-notice dshpb-notice" + notice.kind, role: notice.kind === "error" ? "alert" : "status", "data-dshpb-notice": notice.kind },
        h(
          "div",
          { className: "dshpb-noticeBody" },
          notice.title ? h("div", { className: "dshpb-noticeTitle" }, notice.title) : null,
          notice.text ? h("div", null, notice.text) : null,
          Array.isArray(notice.lines) && notice.lines.length > 0
            ? h("ul", { className: "dshpb-noticeList" }, notice.lines.map((line, index) => h("li", { key: index }, line)))
            : null
        ),
        h("button", { type: "button", className: "dshpb-noticeClose", "aria-label": props.t("dismissNotice"), title: props.t("dismissNotice"), onClick: props.onDismiss }, "×")
      );
    }

    function ButlerTab(props) {
      const t = tOf(props);
      const listBundles = props.listBundles;
      const subscribe = props.subscribe;
      const [status, setStatus] = React.useState("loading");
      const [bundles, setBundles] = React.useState([]);
      const [loadError, setLoadError] = React.useState(null);
      const [refreshing, setRefreshing] = React.useState(false);
      const [busy, setBusy] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [confirm, setConfirm] = React.useState(null);
      const [backups, setBackups] = React.useState([]);
      const [backupStatus, setBackupStatus] = React.useState("loading");
      const [backupError, setBackupError] = React.useState(null);
      const [backupRefreshing, setBackupRefreshing] = React.useState(false);
      const [backupDialog, setBackupDialog] = React.useState(null);
      const [query, setQuery] = React.useState("");
      const [filter, setFilter] = React.useState("all");
      const [selected, setSelected] = React.useState(() => new Set());
      const aliveRef = React.useRef(true);
      const requestSeq = React.useRef(0);
      const backupSeq = React.useRef(0);

      React.useEffect(() => {
        aliveRef.current = true;
        return () => {
          aliveRef.current = false;
          requestSeq.current++;
          backupSeq.current++;
        };
      }, []);

      const load = React.useCallback(async (initial) => {
        const seq = ++requestSeq.current;
        setRefreshing(true);
        if (initial) setStatus("loading");
        try {
          const answer = await listBundles();
          if (!aliveRef.current || seq !== requestSeq.current) return;
          if (answer === null || answer === undefined || typeof answer !== "object") throw new Error("empty plugin-manager response");
          if (answer.ok !== true) {
            const reason = answer.error && typeof answer.error === "object" ? answer.error : { message: String(answer.error || "plugin-manager request failed") };
            const error = new Error(reason.message || "plugin-manager request failed");
            error.code = reason.code;
            error.diagnostic = reason.diagnostic;
            throw error;
          }
          const next = Array.isArray(answer.value) ? answer.value.filter(isManaged) : [];
          setBundles(next);
          setStatus("ready");
          setLoadError(null);
          setSelected((previous) => {
            const valid = new Set(next.filter(canRemove).map((bundle) => bundle.name));
            const kept = new Set();
            for (const name of previous) if (valid.has(name)) kept.add(name);
            return kept.size === previous.size ? previous : kept;
          });
        } catch (error) {
          if (!aliveRef.current || seq !== requestSeq.current) return;
          setLoadError(error);
          setStatus((previous) => previous === "ready" ? "ready" : "error");
        } finally {
          if (aliveRef.current && seq === requestSeq.current) setRefreshing(false);
        }
      }, [listBundles]);

      const loadBackups = React.useCallback(async (initial) => {
        const seq = ++backupSeq.current;
        setBackupRefreshing(true);
        if (initial) setBackupStatus("loading");
        try {
          const answer = await callBackupApi("/plugin-butler/backups", { method: "GET" });
          if (!aliveRef.current || seq !== backupSeq.current) return;
          const next = Array.isArray(answer.backups) ? answer.backups : [];
          setBackups(next);
          setBackupStatus("ready");
          setBackupError(null);
        } catch (error) {
          if (!aliveRef.current || seq !== backupSeq.current) return;
          setBackupError(error);
          setBackupStatus((previous) => previous === "ready" ? "ready" : "error");
        } finally {
          if (aliveRef.current && seq === backupSeq.current) setBackupRefreshing(false);
        }
      }, []);

      React.useEffect(() => {
        let unsubscribe = () => {};
        if (typeof subscribe === "function") {
          try {
            unsubscribe = subscribe(() => { void load(false); }) || unsubscribe;
          } catch {
            // A missing live event should not stop the initial read.
          }
        }
        void load(true);
        void loadBackups(true);
        return () => {
          try { unsubscribe(); } catch {}
        };
      }, [load, loadBackups, subscribe]);

      React.useEffect(() => {
        if (!confirm && backupDialog === null) return undefined;
        const onKeyDown = (event) => {
          if (event.key === "Escape" && busy === null) {
            setConfirm(null);
            setBackupDialog(null);
          }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
      }, [confirm, backupDialog, busy]);

      const toggleSelected = (name) => {
        setSelected((previous) => {
          const next = new Set(previous);
          if (next.has(name)) next.delete(name);
          else next.add(name);
          return next;
        });
      };

      const toggleBundle = async (bundle) => {
        if (busy !== null) return;
        const enable = !bundle.enabled;
        const title = titleOf(bundle, props);
        setNotice(null);
        setBusy({ action: "toggle", name: bundle.name });
        let answer;
        try {
          answer = await props.setEnabled(bundle.name, enable);
        } catch (error) {
          answer = { ok: false, error };
        }
        if (!aliveRef.current) return;
        const failure = changeFailure(answer, t);
        if (failure !== null) {
          setNotice({ kind: "error", title: t("toggleFailedPrefix") + title, lines: [failure] });
        } else {
          setNotice({ kind: "success", text: (enable ? t("enableSuccessPrefix") : t("disableSuccessPrefix")) + title + changeSuffix(answer, t) });
        }
        setBusy(null);
        await load(false);
      };

      const removeBundles = async (names) => {
        if (busy !== null || !Array.isArray(names) || names.length === 0) return;
        const requested = names.slice();
        const labels = new Map();
        for (const name of requested) {
          const bundle = bundles.find((candidate) => candidate.name === name);
          labels.set(name, bundle ? titleOf(bundle, props) : name);
        }
        setConfirm(null);
        setNotice({ kind: "info", text: t("removingNotice") });
        setBusy({ action: "remove", names: requested });
        const succeeded = [];
        const failed = [];
        const pendingRestart = [];
        const overridden = [];
        for (const name of requested) {
          let answer;
          try {
            answer = await props.removeBundle(name);
          } catch (error) {
            answer = { ok: false, error };
          }
          const failure = changeFailure(answer, t);
          if (failure !== null) {
            failed.push(labels.get(name) + " (" + name + "): " + failure);
            continue;
          }
          succeeded.push(labels.get(name));
          const application = answer.value && answer.value.application;
          if (application === "restart-required") pendingRestart.push(name);
          if (application === "overridden") overridden.push(name);
        }
        if (!aliveRef.current) return;
        setBusy(null);
        if (failed.length === 0) {
          const separator = t("confirmCancel") === "Cancel" ? ", " : "、";
          let text = t("removedPrefix") + succeeded.join(separator);
          if (pendingRestart.length > 0) text += " " + t("restartHint");
          else if (overridden.length > 0) text += " " + t("overrideHint");
          setNotice({ kind: "success", text });
        } else {
          const lines = failed.slice();
          if (succeeded.length > 0) lines.push(t("partialSuccessPrefix") + succeeded.join("、"));
          setNotice({ kind: "error", title: t("removeFailedPrefix"), lines });
        }
        await load(false);
      };

      const backupPlugins = async (names) => {
        if (busy !== null || !Array.isArray(names) || names.length === 0) return;
        const requested = Array.from(new Set(names));
        const labels = new Map();
        for (const name of requested) {
          const bundle = bundles.find((candidate) => candidate.name === name);
          labels.set(name, bundle ? titleOf(bundle, props) : name);
        }
        setBackupDialog(null);
        setNotice(null);
        setBusy({ action: "backup", names: requested });
        const succeeded = [];
        const failed = [];
        for (const name of requested) {
          try {
            const answer = await callBackupApi("/plugin-butler/backups/create", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name })
            });
            const version = answer.backup && answer.backup.plugin ? " v" + answer.backup.plugin.version : "";
            succeeded.push(labels.get(name) + version);
          } catch (error) {
            failed.push(labels.get(name) + " (" + name + "): " + backupErrorText(error, t));
          }
        }
        if (!aliveRef.current) return;
        setBusy(null);
        if (failed.length === 0) {
          const separator = t("confirmCancel") === "Cancel" ? ", " : "、";
          setNotice({ kind: "success", text: t("backupSuccessPrefix") + succeeded.join(separator) });
        } else {
          const lines = failed.slice();
          if (succeeded.length > 0) lines.push(t("partialSuccessPrefix") + succeeded.join("、"));
          setNotice({ kind: "error", title: t("backupsPartialFailed"), lines });
        }
        await loadBackups(false);
      };

      const restoreSavedBackup = async (backup) => {
        if (busy !== null || !backup) return;
        const label = backupTitleOf(backup, props) + " v" + backup.plugin.version;
        setBackupDialog(null);
        setNotice(null);
        setBusy({ action: "restore", id: backup.id });
        let answer;
        try {
          answer = await callBackupApi("/plugin-butler/backups/restore", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: backup.id })
          });
        } catch (error) {
          if (!aliveRef.current) return;
          setBusy(null);
          setNotice({ kind: "error", title: t("restoreFailedPrefix") + label, lines: [backupErrorText(error, t)] });
          await load(false);
          return;
        }
        if (!aliveRef.current) return;
        setBusy(null);
        const result = answer.result && typeof answer.result === "object" ? answer.result : {};
        let text;
        if (result.status === "already-installed") text = t("restoreAlready") + label;
        else if (result.status === "state-restored") {
          const enabledLabel = result.plugin && result.plugin.enabled ? t("badgeEnabled") : t("badgeDisabled");
          text = t("restoreStateSuccessPrefix") + label + " (" + enabledLabel + ")" + backupApplicationSuffix(result.application, t);
        } else text = t("restoreSuccessPrefix") + label + backupApplicationSuffix(result.application, t);
        setNotice({ kind: "success", text });
        await load(false);
      };

      const removeSavedBackup = async (backup) => {
        if (busy !== null || !backup) return;
        const label = backupTitleOf(backup, props) + " v" + backup.plugin.version;
        setBackupDialog(null);
        setNotice(null);
        setBusy({ action: "deleteBackup", id: backup.id });
        try {
          await callBackupApi("/plugin-butler/backups/delete", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: backup.id })
          });
          if (!aliveRef.current) return;
          setNotice({ kind: "success", text: t("deleteBackupSuccess") + label });
        } catch (error) {
          if (!aliveRef.current) return;
          setNotice({ kind: "error", title: t("deleteBackupFailedPrefix") + label, lines: [backupErrorText(error, t)] });
        }
        if (!aliveRef.current) return;
        setBusy(null);
        await loadBackups(false);
      };

      const removableCount = bundles.filter(canRemove).length;
      const backupableCount = bundles.filter(canBackup).length;
      const enabledCount = bundles.filter((bundle) => bundle.enabled).length;
      const normalizedQuery = query.trim().toLowerCase();
      const filtered = bundles.filter((bundle) => {
        if (filter === "enabled" && !bundle.enabled) return false;
        if (filter === "disabled" && bundle.enabled) return false;
        if (filter === "removable" && !canRemove(bundle)) return false;
        if (normalizedQuery.length === 0) return true;
        const haystack = [bundle.name, titleOf(bundle, props), descriptionOf(bundle, props, t), bundle.version || "", bundle.source || ""].join(" ").toLowerCase();
        return haystack.includes(normalizedQuery);
      }).sort((a, b) => {
        if (a.name === SELF_NAME && b.name !== SELF_NAME) return 1;
        if (b.name === SELF_NAME && a.name !== SELF_NAME) return -1;
        if (Boolean(a.enabled) !== Boolean(b.enabled)) return a.enabled ? -1 : 1;
        return titleOf(a, props).localeCompare(titleOf(b, props), "zh-CN");
      });
      const selectable = filtered.filter(canRemove).map((bundle) => bundle.name);
      const allSelected = selectable.length > 0 && selectable.every((name) => selected.has(name));
      const toggleAll = () => {
        setSelected((previous) => {
          const next = new Set(previous);
          if (allSelected) for (const name of selectable) next.delete(name);
          else for (const name of selectable) next.add(name);
          return next;
        });
      };
      const confirmNames = Array.isArray(confirm) ? confirm.filter((name) => bundles.some((bundle) => bundle.name === name && canRemove(bundle))) : [];
      const filterOptions = [
        ["all", "filterAll"],
        ["enabled", "filterEnabled"],
        ["disabled", "filterDisabled"],
        ["removable", "filterRemovable"],
      ];

      const header = h(
        "div",
        { className: "dshpb-head" },
        h(
          "div",
          { className: "dshpb-headText" },
          h("h2", { className: "dshpb-title" }, t("heading")),
          h("p", { className: "dshpb-sub" }, t("subtitle")),
          h(
            "div",
            { className: "dshpb-stats", "aria-label": t("heading") },
            h("span", { className: "dshpb-stat" }, h("strong", null, String(bundles.length)), " ", t("statInstalled")),
            h("span", { className: "dshpb-stat" }, h("strong", null, String(enabledCount)), " ", t("statEnabled")),
            h("span", { className: "dshpb-stat" }, h("strong", null, String(removableCount)), " ", t("statRemovable")),
            selected.size > 0 ? h("span", { className: "dshpb-stat dshpb-statSelected" }, h("strong", null, String(selected.size)), " ", t("statSelected")) : null
          )
        )
      );

      if (status === "loading") {
        return h("div", { className: "dshpb-root", "data-dshpb-root": "" }, header, h("div", { className: "dshpb-state", role: "status" }, h("div", { className: "dshpb-spinner" }), h("div", null, t("loading"))));
      }
      if (status === "error") {
        return h(
          "div",
          { className: "dshpb-root", "data-dshpb-root": "" },
          header,
          h(
            "div",
            { className: "dshpb-state", role: "alert" },
            h("div", { className: "dshpb-stateTitle" }, t("loadFailed")),
            h("div", null, errorMessage(loadError, t)),
            h("button", { type: "button", className: "dshpb-btn dshpb-btnPrimary", onClick: () => { void load(true); }, disabled: refreshing }, t("retry"))
          )
        );
      }

      const toolbar = h(
        "div",
        { className: "dshpb-toolbar" },
        h("div", { className: "dshpb-search" }, h("span", { dangerouslySetInnerHTML: { __html: ICON_SEARCH } }), h("input", { type: "search", className: "dshpb-input", value: query, onChange: (event) => setQuery(event.target.value), placeholder: t("searchPlaceholder"), "aria-label": t("searchAria"), autoComplete: "off", spellCheck: false })),
        h("div", { className: "dshpb-filters", role: "group", "aria-label": t("filterAll") }, filterOptions.map(([key, label]) => h("button", { key, type: "button", className: "dshpb-filter", "aria-pressed": filter === key, onClick: () => setFilter(key) }, t(label)))),
        h("span", { className: "dshpb-spacer" }),
        h("button", { type: "button", className: "dshpb-btn dshpb-btnRefresh" + (refreshing ? " dshpb-spinning" : ""), onClick: () => { void load(false); void loadBackups(false); }, disabled: refreshing || busy !== null, "aria-label": t("refresh"), title: t("refresh") }, h("span", { dangerouslySetInnerHTML: { __html: ICON_REFRESH } }), t("refresh")),
        h("button", { type: "button", className: "dshpb-btn", "data-action": "backup-all", disabled: backupableCount === 0 || busy !== null, title: backupableCount === 0 ? t("backupNoPlugins") : undefined, onClick: () => { void backupPlugins(bundles.filter(canBackup).map((bundle) => bundle.name)); } }, h("span", { dangerouslySetInnerHTML: { __html: ICON_BACKUP } }), t("backupAll") + (backupableCount > 0 ? " (" + backupableCount + ")" : "")),
        h("button", { type: "button", className: "dshpb-btn dshpb-btnDanger", disabled: selected.size === 0 || busy !== null, "aria-label": t("deleteSelectedAria"), "data-action": "remove-selected", onClick: () => setConfirm(Array.from(selected)) }, h("span", { dangerouslySetInnerHTML: { __html: ICON_TRASH } }), t("deleteSelected") + (selected.size > 0 ? " (" + selected.size + ")" : ""))
      );

      const noticeNodes = [];
      if (loadError !== null) {
        noticeNodes.push(h(Notice, { key: "load-error", notice: { kind: "error", title: t("loadFailed"), text: errorMessage(loadError, t) }, t, onDismiss: () => setLoadError(null) }));
      }
      if (notice !== null) {
        noticeNodes.push(h(Notice, { key: "operation-notice", notice, t, onDismiss: () => setNotice(null) }));
      }
      if (backupError !== null && backupStatus === "ready") {
        noticeNodes.push(h(Notice, { key: "backup-error", notice: { kind: "error", title: t("backupsLoadFailed"), text: backupErrorText(backupError, t) }, t, onDismiss: () => setBackupError(null) }));
      }

      const showRemoving = busy !== null && busy.action === "remove";
      const showBackingUp = busy !== null && busy.action === "backup";
      const listHead = filtered.length > 0 ? h(
        "div",
        { className: "dshpb-listHead" },
        h("label", { className: "dshpb-checkLabel", title: selectable.length === 0 ? t("protectedHint") : undefined }, h("input", { type: "checkbox", className: "dshpb-rowCheck", checked: allSelected, disabled: selectable.length === 0 || busy !== null, onChange: toggleAll, "aria-label": t("selectAll") }), t("selectAll")),
        h("span", { className: "dshpb-countNote" }, String(filtered.length) + " / " + String(bundles.length))
      ) : null;

      const rows = filtered.map((bundle) => {
        const name = bundle.name;
        const title = titleOf(bundle, props);
        const description = descriptionOf(bundle, props, t);
        const protectedDelete = !canRemove(bundle);
        const deleteReason = name === SELF_NAME ? t("selfHint") : protectedDelete ? t("protectedHint") : undefined;
        const toggleReason = name === SELF_NAME ? t("selfHint") : bundle.readOnlyReason ? t("protectedToggle") : undefined;
        const checked = selected.has(name);
        const isBusyToggle = busy !== null && busy.action === "toggle" && busy.name === name;
        const backupable = canBackup(bundle);
        const backupReason = name === SELF_NAME ? t("backupSelfHint") : !backupable ? t("backupErrNotBackupable") : undefined;
        const statusTone = bundle.error ? "Bad" : bundle.enabled ? "Ok" : "";
        const statusLabel = bundle.error ? t("badgeError") : bundle.enabled ? t("badgeEnabled") : t("badgeDisabled");
        return h(
          "li",
          { key: name, className: "dshpb-row" + (checked ? " dshpb-rowSelected" : "") + (bundle.error ? " dshpb-rowError" : ""), "data-dshpb-row": name, "data-plugin-name": name },
          h(
            "span",
            { className: "dshpb-checkCell" },
            h("input", { type: "checkbox", className: "dshpb-rowCheck", checked, disabled: protectedDelete || busy !== null, onChange: () => toggleSelected(name), "aria-label": t("selectAriaPrefix") + title, title: deleteReason })
          ),
          h(
            "div",
            { className: "dshpb-content" },
            h(
              "div",
              { className: "dshpb-rowTop" },
              h("span", { className: "dshpb-name" }, title),
              h(
                "span",
                { className: "dshpb-badges" },
                h(Badge, { tone: statusTone }, statusLabel),
                name === SELF_NAME ? h(Badge, { tone: "Brand" }, t("badgeSelf")) : null,
                isLocalSource(bundle.source) ? h(Badge, null, t("badgeLocal")) : null,
                !canRemove(bundle) && name !== SELF_NAME ? h(Badge, null, t("badgeProtected")) : null
              )
            ),
            h("p", { className: "dshpb-desc" }, description),
            h(
              "div",
              { className: "dshpb-pkgLine" },
              h("span", { className: "dshpb-pkgName" }, name),
              bundle.version ? h("span", { className: "dshpb-dot" }) : null,
              bundle.version ? h("span", null, "v" + bundle.version) : null,
              bundle.source && isLocalSource(bundle.source) ? h("span", { className: "dshpb-dot" }) : null,
              bundle.source && isLocalSource(bundle.source) ? h("span", null, t("localHint")) : null
            ),
            bundle.error ? h("div", { className: "dshpb-rowErrorText" }, errorMessage(bundle.error, t)) : null,
            name === SELF_NAME ? h("div", { className: "dshpb-rowHint" }, t("selfHint")) : null
          ),
          h(
            "div",
            { className: "dshpb-actions" },
            h("button", { type: "button", className: "dshpb-btn", "data-action": "backup", "aria-label": t("backup") + " " + title, title: backupReason, disabled: !backupable || busy !== null, onClick: () => { setNotice(null); setConfirm(null); void backupPlugins([name]); } }, showBackingUp && busy.names.includes(name) ? t("backupBusy") : t("backup")),
            h("button", { type: "button", className: "dshpb-btn", "data-action": "toggle", "aria-label": t("toggleAriaPrefix") + title, title: toggleReason, disabled: busy !== null || Boolean(bundle.readOnlyReason) || name === SELF_NAME, onClick: () => { void toggleBundle(bundle); } }, isBusyToggle ? t("refreshing") : (bundle.enabled ? t("disable") : t("enable"))),
            h("button", { type: "button", className: "dshpb-btn dshpb-btnDanger", "data-action": "remove", "aria-label": t("deleteAriaPrefix") + title, title: deleteReason, disabled: protectedDelete || busy !== null, onClick: () => { setNotice(null); setConfirm([name]); } }, showRemoving && busy.names.includes(name) ? t("removingItem") : t("delete"))
          )
        );
      });

      const list = filtered.length === 0 ? h("div", { className: "dshpb-state" }, h("div", { className: "dshpb-stateTitle" }, t("empty")), h("div", null, t("emptyHint"))) : h("ul", { className: "dshpb-list", role: "list" }, rows);

      const backupItems = backups.map((backup) => {
        if (!backup || !backup.plugin || typeof backup.plugin.name !== "string") return null;
        const title = backupTitleOf(backup, props);
        const installed = bundles.find((candidate) => candidate.installed === true && candidate.name === backup.plugin.name);
        let stateKey = "missing";
        let stateTone = "";
        let stateLabel = t("backupStateMissing");
        if (installed) {
          if (installed.version === backup.plugin.version) {
            stateKey = "same";
            stateTone = "Ok";
            stateLabel = t("backupStateInstalled");
          } else {
            stateKey = "conflict";
            stateTone = "Warn";
            stateLabel = t("backupStateConflict") + (installed.version ? " v" + installed.version : "");
          }
        }
        const stateMatches = stateKey === "same" && installed && installed.enabled === backup.plugin.enabled;
        const restoreBusy = busy !== null && busy.action === "restore" && busy.id === backup.id;
        const deleteBusy = busy !== null && busy.action === "deleteBackup" && busy.id === backup.id;
        const restoreDisabled = busy !== null || stateKey === "conflict" || Boolean(stateMatches);
        const restoreTitle = stateKey === "conflict"
          ? t("backupConflictHint")
          : stateMatches ? t("backupAlreadyCurrent") : undefined;
        return h(
          "li",
          { key: backup.id, className: "dshpb-backupItem", "data-dshpb-backup": backup.id, "data-plugin-name": backup.plugin.name },
          h(
            "div",
            { className: "dshpb-backupMain" },
            h(
              "div",
              { className: "dshpb-backupTop" },
              h("span", { className: "dshpb-backupName" }, title),
              h(Badge, { tone: backup.plugin.enabled ? "Ok" : "" }, backup.plugin.enabled ? t("badgeEnabled") : t("badgeDisabled")),
              h(Badge, { tone: stateTone }, stateLabel)
            ),
            h(
              "div",
              { className: "dshpb-backupMeta" },
              h("span", { className: "dshpb-pkgName" }, backup.plugin.name),
              h("span", { className: "dshpb-dot" }),
              h("span", null, "v" + backup.plugin.version),
              h("span", { className: "dshpb-dot" }),
              h("span", null, formatBackupTime(backup.createdAt)),
              typeof backup.sizeBytes === "number" ? h("span", { className: "dshpb-dot" }) : null,
              typeof backup.sizeBytes === "number" ? h("span", null, formatBytes(backup.sizeBytes)) : null
            )
          ),
          h(
            "div",
            { className: "dshpb-backupActions" },
            h("button", {
              type: "button",
              className: "dshpb-btn",
              "data-action": "restore-backup",
              "data-backup-id": backup.id,
              title: restoreTitle,
              disabled: restoreDisabled,
              onClick: () => { setNotice(null); setBackupDialog({ kind: "restore", id: backup.id }); }
            }, restoreBusy ? t("restoring") : t("restore")),
            h("button", {
              type: "button",
              className: "dshpb-btn dshpb-btnDanger",
              "data-action": "delete-backup",
              "data-backup-id": backup.id,
              disabled: busy !== null,
              onClick: () => { setNotice(null); setBackupDialog({ kind: "delete", id: backup.id }); }
            }, deleteBusy ? t("deleteBackupBusy") : t("deleteBackup"))
          )
        );
      }).filter(Boolean);

      let backupBody;
      if (backupStatus === "loading") {
        backupBody = h("div", { className: "dshpb-backupState", role: "status" }, h("div", { className: "dshpb-backupStateText" }, h("div", { className: "dshpb-backupStateTitle" }, t("backupsLoading"))));
      } else if (backupStatus === "error" && backupItems.length === 0) {
        backupBody = h(
          "div",
          { className: "dshpb-backupState", role: "alert" },
          h(
            "div",
            { className: "dshpb-backupStateText" },
            h("div", { className: "dshpb-backupStateTitle" }, t("backupsLoadFailed")),
            h("div", null, backupError !== null ? backupErrorText(backupError, t) : t("backupErrList")),
            h("button", { type: "button", className: "dshpb-btn dshpb-btnPrimary", onClick: () => { void loadBackups(true); }, disabled: backupRefreshing }, t("retry"))
          )
        );
      } else if (backupItems.length === 0) {
        backupBody = h(
          "div",
          { className: "dshpb-backupState" },
          h("div", { className: "dshpb-backupStateText" }, h("div", { className: "dshpb-backupStateTitle" }, t("backupsEmpty")), h("div", null, t("backupsEmptyHint")))
        );
      } else {
        backupBody = h("ul", { className: "dshpb-backupList", role: "list" }, backupItems);
      }

      const backupsSection = h(
        "section",
        { className: "dshpb-backups", "data-dshpb-backups": "", "aria-label": t("backupsTitle") },
        h(
          "div",
          { className: "dshpb-backupsHead" },
          h(
            "div",
            { className: "dshpb-backupsTitleWrap" },
            h("h3", { className: "dshpb-backupsTitle" }, t("backupsTitle") + (backupStatus === "ready" ? " (" + String(backups.length) + ")" : "")),
            h("p", { className: "dshpb-backupsSub" }, t("backupsSubtitle"))
          ),
          h(
            "div",
            { className: "dshpb-backupsActions" },
            h("button", {
              type: "button",
              className: "dshpb-btn dshpb-btnRefresh" + (backupRefreshing ? " dshpb-spinning" : ""),
              "data-action": "refresh-backups",
              disabled: backupRefreshing || busy !== null,
              onClick: () => { void loadBackups(false); }
            }, h("span", { dangerouslySetInnerHTML: { __html: ICON_REFRESH } }), t("backupsRefresh"))
          )
        ),
        backupBody,
        h("p", { className: "dshpb-backupFoot" }, t("backupsLocation"))
      );

      const dialog = confirmNames.length > 0 ? h(
        "div",
        { className: "dshpb-overlay", onMouseDown: (event) => { if (event.target === event.currentTarget && busy === null) setConfirm(null); } },
        h(
          "div",
          { className: "dshpb-dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "dshpb-confirm-title", "data-dshpb-confirm": "" },
          h("h3", { className: "dshpb-dialogTitle", id: "dshpb-confirm-title" }, confirmNames.length > 1 ? t("confirmTitleMany") : t("confirmTitleOne")),
          h("p", { className: "dshpb-dialogText" }, confirmNames.length > 1 ? t("confirmIntroMany") : t("confirmIntroOne")),
          h("ul", { className: "dshpb-confirmList" }, confirmNames.map((name) => {
            const bundle = bundles.find((candidate) => candidate.name === name);
            return h("li", { key: name, className: "dshpb-confirmItem" }, h("strong", null, bundle ? titleOf(bundle, props) : name), h("code", null, name));
          })),
          h("p", { className: "dshpb-dialogNote" }, t("confirmNotice")),
          h("p", { className: "dshpb-dialogNote" }, t("confirmKeepSource")),
          h(
            "div",
            { className: "dshpb-dialogActions" },
            h("button", { type: "button", className: "dshpb-btn", autoFocus: true, disabled: busy !== null, onClick: () => setConfirm(null), "data-dialog-action": "cancel" }, t("confirmCancel")),
            h("button", { type: "button", className: "dshpb-btn dshpb-btnDangerSolid", disabled: busy !== null, onClick: () => { void removeBundles(confirmNames); }, "data-dialog-action": "confirm" }, confirmNames.length > 1 ? t("confirmRemoveMany") : t("confirmRemoveOne"))
          )
        )
      ) : null;

      const pendingBackup = backupDialog !== null && typeof backupDialog.id === "string"
        ? backups.find((backup) => backup && backup.id === backupDialog.id)
        : undefined;
      const backupDialogNode = backupDialog !== null && pendingBackup !== undefined ? h(
        "div",
        { className: "dshpb-overlay", onMouseDown: (event) => { if (event.target === event.currentTarget && busy === null) setBackupDialog(null); } },
        h(
          "div",
          { className: "dshpb-dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "dshpb-backup-dialog-title", "data-dshpb-backup-dialog": backupDialog.kind },
          h("h3", { className: "dshpb-dialogTitle", id: "dshpb-backup-dialog-title" }, backupDialog.kind === "restore" ? t("restoreTitle") : t("deleteBackupTitle")),
          backupDialog.kind === "restore" ? h("p", { className: "dshpb-dialogText" }, t("restoreIntro")) : null,
          h(
            "ul",
            { className: "dshpb-confirmList" },
            h(
              "li",
              { className: "dshpb-confirmItem" },
              h("strong", null, backupTitleOf(pendingBackup, props) + " v" + pendingBackup.plugin.version),
              h("code", null, pendingBackup.plugin.name + " · " + formatBackupTime(pendingBackup.createdAt))
            )
          ),
          h("p", { className: "dshpb-dialogNote" }, backupDialog.kind === "restore" ? t("restoreNotice") : t("deleteBackupNotice")),
          h(
            "div",
            { className: "dshpb-dialogActions" },
            h("button", { type: "button", className: "dshpb-btn", autoFocus: true, disabled: busy !== null, onClick: () => setBackupDialog(null), "data-dialog-action": "cancel-backup" }, t("confirmCancel")),
            h("button", {
              type: "button",
              className: "dshpb-btn " + (backupDialog.kind === "restore" ? "dshpb-btnPrimary" : "dshpb-btnDangerSolid"),
              disabled: busy !== null,
              onClick: () => {
                if (backupDialog.kind === "restore") void restoreSavedBackup(pendingBackup);
                else void removeSavedBackup(pendingBackup);
              },
              "data-dialog-action": backupDialog.kind === "restore" ? "confirm-restore" : "confirm-delete-backup"
            }, backupDialog.kind === "restore" ? (busy !== null && busy.action === "restore" ? t("restoring") : t("restoreConfirm")) : t("deleteBackupConfirm"))
          )
        )
      ) : null;

      return h(
        "div",
        { className: "dshpb-root", "data-dshpb-root": "", "aria-busy": busy !== null || refreshing || backupRefreshing ? "true" : "false" },
        header,
        toolbar,
        noticeNodes,
        listHead,
        list,
        backupsSection,
        h("p", { className: "dshpb-foot" }, t("footerNote")),
        dialog,
        backupDialogNode
      );
    }

    function mountStyle() {
      if (typeof document === "undefined") return null;
      const selector = "style[data-plugin-css=" + JSON.stringify(CSS_TAG_ID) + "]";
      if (document.querySelector(selector) !== null) return null;
      const tag = document.createElement("style");
      tag.dataset.plugin = "dsh-plugin-butler";
      tag.dataset.pluginCss = CSS_TAG_ID;
      tag.textContent = CSS;
      document.head.appendChild(tag);
      return tag;
    }

    function apply(ctx) {
      const t = ctx.locale.bind(NS);
      const style = mountStyle();
      ctx.effect(() => ctx.locale.register(NS, STRINGS), "plugin-butler: dictionaries");
      const listeners = new Set();
      let offChange = null;
      let disposed = false;
      const notify = () => {
        for (const listener of Array.from(listeners)) {
          try { listener(); } catch {}
        }
      };
      const subscribe = (listener) => {
        if (typeof listener !== "function" || disposed) return () => {};
        listeners.add(listener);
        if (offChange === null) {
          try {
            const maybeOff = ctx.remote.$on("plugin-manager/changed", notify);
            offChange = typeof maybeOff === "function" ? maybeOff : () => {};
          } catch {
            offChange = () => {};
          }
        }
        return () => {
          listeners.delete(listener);
          if (listeners.size === 0 && offChange !== null) {
            try { offChange(); } catch {}
            offChange = null;
          }
        };
      };
      const face = {
        listBundles: () => ctx.remote.pluginManager.listBundles({}),
        removeBundle: (name) => ctx.remote.pluginManager.removeBundle(name),
        setEnabled: (name, enabled) => ctx.remote.pluginManager.setBundleEnabled(name, enabled),
        subscribe,
        resolveText: (value) => ctx.locale.resolveText(value),
      };
      ctx.slots.inject("plugins.tab", () => ctx.slots.register({
        name: "plugins.tab",
        id: "plugin-butler",
        order: 40,
        label: () => t("tabLabel"),
        locale: NS,
        inject: () => face,
      }, ButlerTab));
      ctx.effect(() => () => {
        disposed = true;
        if (offChange !== null) {
          try { offChange(); } catch {}
          offChange = null;
        }
        listeners.clear();
        if (style !== null && style.parentNode) style.parentNode.removeChild(style);
      }, "plugin-butler: cleanup");
    }

    const inject = ["slots", "locale", "remote", "remote.pluginManager"];

    return { apply, inject };
  }
});

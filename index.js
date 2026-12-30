// Plugin Butler's list/toggle/remove UI stays client-side and calls DSH's own
// pluginManager Remote. The host half only stores local plugin backups and
// asks the same official pluginManager to install a backed-up package again.
import { registerBackupRoutes } from "./backup.js";

export const name = "plugin-butler";
export const inject = ["webServer", "pluginManager", "profileContext"];

export function apply(ctx) {
  // The browser half registers the "插件管家" tab through dsh.client. These
  // authenticated same-origin routes expose local backup create/list/restore/delete.
  registerBackupRoutes(ctx);
}

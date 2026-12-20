// Plugin Butler is deliberately client-side only. It uses DSH's own
// pluginManager Remote for every read and mutation, so profile locking,
// compatibility checks, pnpm uninstall, and hot unloading stay in DSH itself.
export const name = "plugin-butler";
export const inject = [];

export function apply() {
  // The browser half registers the "插件管家" tab through dsh.client.
}

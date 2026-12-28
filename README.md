# 插件管家 · dsh-plugin-butler

[English](README.en.md) | 简体中文

**给 DeepSeek Harness（DSH）插件页加一个真正顺手的插件管理标签：看清装了什么、按需启停、单项或批量卸载。**

当前版本 **1.1.0**，适配 **DSH 0.3.0-rc.4 / 0.4.0-rc.1**（`engines.dsh`：`>=0.3.0-rc.4 <0.5.0-0`）。

![插件管家界面（隔离测试环境）](docs/butler-overview.png)

## 安装教程（先看这里）

GitHub 仓库：<https://github.com/1953056507/dsh-plugin-butler>

### 环境要求

- DeepSeek Harness Desktop **0.3.x / 0.4.x**（1.0.0 已在 0.3.0-rc.4 实测；1.1.0 已在 0.4.0-rc.1 实测；0.5 及以上暂未支持）。
- 能访问 GitHub。依赖安装和热加载由 DSH 自带的 pnpm／Node 完成，不需要单独执行 `npm install`。

### 方法一：在 DSH 插件页安装（推荐）

1. 打开 DeepSeek Harness，点击左侧栏的 **插件**。
2. 点击页面右上角的 **添加插件**。
3. 在输入框中粘贴 GitHub 仓库地址，然后点 **安装**：

   ```text
   https://github.com/1953056507/dsh-plugin-butler
   ```

4. 等待界面显示 **已安装**，再点 **立即启用**。
5. 如果顶部还没出现新标签，按 `F5` 刷新页面。插件页顶部应出现 **插件管家** 标签（DSH 0.4 的内置标签为 **我的**，0.3 为 **已安装**）。
6. 点击 **插件管家**，能看到已安装插件列表，即表示安装成功。

> 安装过程中 DSH 会显示第三方插件的信任提示；本插件只读取 DSH 公开的插件元数据，并通过官方插件管理器执行启停和卸载，不发起外部网络请求。

### 方法二：用 DSH CLI 安装

在终端执行：

```powershell
dsh plugin --profile desktop add "https://github.com/1953056507/dsh-plugin-butler"
```

如果提示找不到 `dsh` 命令，在 Windows 上可直接调用 DSH 安装目录里的 CLI：

```powershell
& "<DSH安装目录>\resources\runtime\cli\bin\dsh.cmd" plugin --profile desktop add "https://github.com/1953056507/dsh-plugin-butler"
```

例如安装目录是 `D:\Program Files\DeepSeek Harness` 时，把 `<DSH安装目录>` 换成该路径即可。安装完成后重启 DSH，或在支持热重载的 profile 中等待其生效；然后在 **插件 → 已安装** 里确认「插件管家」处于启用状态。

### 验证安装成功

- 侧栏 **插件** 页面顶部出现 **插件管家** 标签；DSH 0.4 显示为 **我的 | 插件管家**，0.3 显示为 **已安装 | 插件管家**。
- 点击 **插件管家**，能看到当前 profile 安装的插件、版本、启用状态、搜索框与「删除/启用/停用」按钮。
- 列表底部是「插件管家」自己，其停用和删除按钮为灰色不可用，这是自保护。

### 停用与卸载

- **停用**：官方 **插件 → 我的**（0.3 为 **已安装**）页面关闭「插件管家」开关，或在管家列表中停用其他插件。
- **卸载插件管家**：官方 **插件 → 我的 → 插件管家**（0.3 为 **已安装**）详情页点卸载。管家不能从自己的标签页里删除自己，这是刻意保护。
- 如果是从本地源码目录以 `link:` 安装，卸载不会删除源码目录。

### 开发安装说明

当前开发机使用本地 `link:` 安装，因此修改源码后刷新页面即可生效。对外分享或迁移到其他机器时，直接按上面任一方法从 GitHub 安装即可。

## 它在哪里

打开侧栏顶部的 **插件** → 顶部标签栏会出现 **插件管家**（DSH 0.4 的内置标签为 **我的**，0.3 为 **已安装**）。点击 **插件管家** 即可管理当前 DSH profile 里已安装的插件。

> 这个标签本身由本插件通过官方 `plugins.tab` 槽位提供；如果停用或删除本插件，标签会随之消失，其他插件不受影响。

## 能做什么

| 能力 | 行为 |
| --- | --- |
| 查看 | 列出当前 profile 已安装／受管的插件：本地化名称、包名、版本、说明、状态、是否本地 link |
| 搜索 | 按名称、包名、说明、版本或来源实时筛选 |
| 筛选 | 全部 / 已启用 / 已停用 / 可删除 |
| 刷新 | 手动读取最新状态；也会在 DSH 收到 `plugin-manager/changed` 后自动刷新 |
| 启用 / 停用 | 调用官方 `pluginManager.setBundleEnabled`，把变更写回当前 profile；会提示是否需要重启或被更高优先级覆盖 |
| 单项删除 | 点某行的 **删除** → 弹出确认对话框，列出将要卸载的插件 → 确认后调用官方 `pluginManager.removeBundle` |
| 批量删除 | 勾选多个可删除插件，或全选当前筛选结果中的可删除项 → **删除所选 (N)** → 一次确认后按顺序卸载，并汇总成功／失败原因 |
| 保护 | 不能在这里停用或删除插件管家自己；DSH 内建、安装包自带或非当前 profile 依赖的插件禁用删除按钮并说明原因 |

## 删除到底做了什么

插件管家**不自己改配置文件，也不自己 `rm` 插件目录**。所有读取和变更都交给 DSH 的官方 `pluginManager` Remote：

1. 去掉该插件在当前 profile 的启用选择（bundle 层）；
2. 通过 DSH 的 pnpm 路径卸载依赖（`pnpm remove`），并触发热重载／发布变更；
3. 写入 profile 清单与锁文件，更新内存中的插件清单；
4. 成功后界面刷新行列表；失败时保留或显示 DSH 返回的原因（如 `bundle-in-use`、`not-removable`、`stop-profile`）。

**不会删除：**

- 你的会话、工作区、模型凭据或其他用户数据；
- 本地 `link:` 插件的源码文件夹（只解除 profile 的安装与选择）；
- 其他插件的配置。

> 说明：对于本地 `link:` 依赖，DSH 调用 pnpm 卸载后可能会在 `node_modules` 留下一个不再被清单引用的符号链接。它不在依赖、bundle 选择或插件列表里，DSH 不会加载它；源码文件夹同样保留。需要彻底清理时可手动确认该链接后再删除。

## 使用步骤

1. 侧栏点 **插件**；
2. 点 **插件管家**；
3. 找到目标插件：
   - 暂时不用：点 **停用**，需要时再点 **启用**；
   - 不再需要：点 **删除**，在对话框里核对包名后点 **确认删除**；
   - 清理多个：勾选多个复选框 → **删除所选 (N)** → **确认删除所选**。
4. 若底部提示“更改已保存，需要重启 DSH 后生效”，重启后生效；否则热重载已完成。

## 安全设计

- **二次确认**：任何删除都先弹出对话框，明确列出名称、包名、影响与“源码会保留”，初始焦点在 **取消**；支持 Escape／点击遮罩取消。
- **自保护**：`dsh-plugin-butler` 自己的停用、删除、勾选按钮均禁用，避免界面在执行中消失。
- **受保护插件只读**：不满足 `removable` 的插件与自身在删除前均被界面拦截；Host 官方管理器仍会再做一次权限和兼容检查。
- **串行操作**：操作进行期间其他启停／删除按钮禁用，避免并发改写 profile。
- **错误透明**：区分读取失败、远程拒绝、卸载失败与部分成功；批量删除即使部分失败也会逐项汇报。
- **隐私**：只显示插件元数据，不读取模型凭据、会话内容或插件业务数据，不发起任何外部网络请求。

## 技术实现

```text
dsh-plugin-butler/
├─ package.json        dsh.bundle.patch + dsh.client（platform: web）
├─ cordis.patch.yml    插入 id: plugin-butler，name: dsh-plugin-butler
├─ index.js            Host 半：极薄的占位入口（不注册额外工具／权限）
├─ client.js           Browser 半：window.__ModuleLoader__.load → React 组件 + 官方 Remote
├─ icon.svg            插件图标
├─ locale/{zh,en}.json 插件列表中的标题、简介与详情文档
├─ docs/               界面截图
└─ README*.md          文档
```

- 客户端注入：`slots`, `locale`, `remote`, `remote.pluginManager`。
- 槽位：`plugins.tab`（`id: plugin-butler`, `order: 40`），由 `@deepseek-ai/dsh-client-ui-plugin-manager` 提供。
- Remote：`listBundles({})`、`setBundleEnabled(name, enabled)`、`removeBundle(name)`；事件：`plugin-manager/changed`。
- 不依赖 `@deepseek-ai/*` 的运行时 import；只用 bundle 浏览器端提供的共享 `react`。
- 列表只保留当前 profile 实际安装的外部插件（`installed: true` 或 `availability: "profile"`），并隐藏 `@deepseek-ai/dsh-*` 这类 DSH 核心基础设施与安装包内置的可选插件；官方插件仍由官方「已安装／实验性插件」界面管理。

## 已验证

### 1.1.0 兼容性修复（DSH 0.4.0-rc.1）

DSH 0.4 的插件管理器会严格校验 `engines.dsh`。1.0.0 声明的是 `>=0.3.0-rc.4 <0.4.0-0`，因此在 0.4.0-rc.1 中被拒绝加载，插件页显示“此插件与当前 DSH 版本不兼容”。核对 0.4 运行时源码后确认，本插件使用的 `plugins.tab` 槽位、`ctx.slots.inject`、`ctx.locale`、`ctx.remote.pluginManager` 的三个 Remote 方法与 `plugin-manager/changed` 事件都保持兼容。1.1.0 将 `engines.dsh` 放宽到 `>=0.3.0-rc.4 <0.5.0-0` 并更新版本，未使用版本豁免，也没有绕过插件管理器的兼容性检查。

在 **DSH 0.4.0-rc.1** 的隔离 Web profile（独立 `DSH_HOME`，不影响真实数据）真实浏览器端到端验证：

- 旧版 1.0.0 在安装阶段被 `dsh plugin add` 明确以 `engines.dsh` 不兼容拒绝；更新声明后的 1.1.0 成功加载并显示「插件管家」标签，页面 console/page error 为 0。
- 列表正确显示三个临时测试插件与插件管家自身及版本，统计、搜索、筛选正常；自身的停用、删除和勾选均为禁用。
- 停用测试插件 A：列表标记变为「已停用」，profile 依赖保留、bundle 选择移除；筛选「已停用」可见；重新启用后恢复。
- 单项删除：先取消不改变清单；确认后测试插件 A 从列表、profile 依赖与 bundle 选择中移除，源码目录保留。
- 批量删除：勾选测试插件 B、C，确认框逐项列出；确认后两者均被移除，仅剩插件管家自身，源码目录保留。
- 刷新页面后状态持久，剩留的插件管家仍可正常显示，console/page error 仍为 0。

### 1.0.0（继承）· DSH 0.3.0-rc.4

在 DSH **0.3.0-rc.4** 的隔离 Web profile（独立 `DSH_HOME`，不影响真实数据）真实浏览器端到端验证：

- 成功加载并显示「插件管家」标签，零 console/page error；
- 内置插件与本地插件标题／说明正常，自身删除、停用、勾选均禁用；
- 搜索、筛选、停用→恢复启用并核对 profile 清单变化；
- 单项删除：取消不改变状态；确认后插件从列表、依赖与 bundle 选择中移除；
- 批量删除两个临时测试插件：确认框列出两项，确认后两者均移除，最终仅剩「删除会话」与本插件；
- 清理后删除会话插件仍正常，说明管家本身可安全保留。

## 已知边界

- 依赖 DSH **0.3.0-rc.4 及以上（0.3 / 0.4 系列）** 自带的官方插件管理器与 `plugins.tab` 槽位；0.2.x 没有该槽位契约，不适用；0.5 及以后尚未验证，已在 `engines.dsh` 中排除。
- 仅管理**当前 profile** 的 bundle；不跨 profile、不管理模型账号、不提供远程插件市场或安装功能（安装用官方「已安装 → 添加插件」）。
- 不删除本地 link 源码，也不绕过 DSH 的兼容性检查或插件管理自身保护。
- 若其他窗口／CLI 在 DSH 之外改写 profile，页面需等下一次变更事件或手动「刷新」才会更新。

## 许可

MIT。

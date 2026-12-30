# 插件管家 · dsh-plugin-butler

[English](README.en.md) | 简体中文

**给 DeepSeek Harness（DSH）插件页加一个真正顺手的插件管理标签：看清装了什么、按需启停、本机与私有 Git 仓库的“仅最新版”备份恢复、单项或批量卸载。**

当前版本 **1.4.0**，适配 **DSH 0.3.0-rc.4 / 0.4.0-rc.1**（`engines.dsh`：`>=0.3.0-rc.4 <0.5.0-0`）；1.4.0 的本机/云端仅保留最新版、私有 Git 覆盖同步与恢复已在 **DSH 0.4.0-rc.1** 实测。

![插件管家界面（隔离测试环境）](docs/butler-overview.png)

## 安装教程（先看这里）

GitHub 仓库：<https://github.com/1953056507/dsh-plugin-butler>

### 环境要求

- DeepSeek Harness Desktop **0.3.x / 0.4.x**（列表/启停/删除 1.0.0 已在 0.3.0-rc.4 实测；1.4.0 的仅最新版备份、私有 Git 覆盖同步/拉取恢复、启停/删除已在 0.4.0-rc.1 实测；0.5 及以上暂未支持）。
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

> 安装过程中 DSH 会显示第三方插件的信任提示；本插件只读取 DSH 公开的插件元数据，并通过官方插件管理器执行启停、卸载和恢复。列表与本地备份本身不联网；配置私有 Git 仓库后，只会在你点「保存并测试连接」「同步最新版到 Git」「刷新 Git 备份」「从 Git 恢复」或开启自动同步时，由本机 `git` 访问你填写的那个远端。恢复时若被恢复插件的外部依赖不在本机 pnpm 缓存中，官方插件管理器可能按 pnpm 规则访问软件源。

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
- 点击 **插件管家**，能看到当前 profile 安装的插件、版本、启用状态、搜索框与「备份/删除/启用/停用」按钮，以及底部的「本机最新备份」区域。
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
| 备份单个插件 | 点插件行的 **备份**，把已安装的程序包、版本与当前启用/停用状态保存为**该插件唯一的最新本机备份**；该插件旧的本机快照会被替换删除 |
| 备份全部 | 工具栏 **备份全部 (N)** 逐个刷新所有可备份第三方插件的最新本机备份（不含插件管家自身、DSH 内建/官方内置插件） |
| 恢复 | 备份列表每项有 **恢复**：插件已删除时从本机备份重新安装；同版本已安装时只同步保存的启用状态；同版本且状态一致时按钮禁用；当前是其他版本时拒绝覆盖并提示先删除当前版本 |
| 删除备份 | 只删除对应备份目录，不影响已经安装的插件和它的配置 |
| Git 私有仓库备份 | 填私有仓库地址、分支与可选代理；使用本机 Git 凭据，不保存 Token。可开启本机备份后自动同步最新版，或手动「同步最新版到 Git」；云端每个插件也只保留最新一份 |
| Git 云端最新备份 | 显示云端当前最新版；「从 Git 恢复」会先拉取并替换该插件的旧本机备份，再按官方管理器恢复；「删除 Git 备份」只从云端最新集合移除该份 |
| 保护 | 不能在这里停用、备份或删除插件管家自己；DSH 内建、安装包自带或非当前 profile 依赖的插件禁用相应按钮并说明原因 |

## 本机最新备份与恢复（1.2.0 起提供；1.4.0 起仅保留最新版）

插件管家在「本机最新备份」区域提供本机插件快照，**每个插件只保留最近一次备份**：

- **备份目录**：`DSH_HOME/plugin-butler-backups/<备份ID>/`，每份包含 `backup.json`（包名、版本、保存时的启用状态、创建时间、大小等）与 `package/`（安装后的插件程序包文件）。默认只在本机；配置私有 Git 仓库后由 Git 卡片同步。
- **仅最新版**：同一插件再次备份时，新快照先完整写入，再删除该插件的旧本机快照；`备份全部` 反复执行也不会累积重复版本。从 1.3.0 升级时，启动后首次读取/备份会把遗留的重复本机快照收敛为每个插件最新一份。旧版本不能再从本机恢复；需要回滚旧版本时请在升级前另行保留源码/归档。
- **备份内容**：已安装第三方插件自己的程序包文件、版本与启用/停用状态；复制时排除 `.git`、`node_modules` 与 `.DS_Store`。不包含会话、工作区、模型凭据、profile 配置（`cordis.patch.yml`）、插件运行数据或外部依赖的 `node_modules`。
- **备份范围**：只备份当前 profile 中 `installed: true` 的外部插件；`dsh-plugin-butler` 自身与 `@deepseek-ai/dsh-*` 内建/官方内置插件不能在这里备份（自身请保留安装源码或 GitHub 仓库）。
- **状态提示**：每份备份显示保存的版本、启用状态、时间、大小，以及当前是「当前已安装」「当前未安装」还是「当前已安装其他版本」。若当前版本和启用状态与备份一致，「恢复」禁用。
- **恢复已删除插件**：Host 将备份的 `package/` 打包到当前 profile 的 `.plugin-butler-restored/<摘要>.tgz`，再调用 DSH 官方 `pluginManager.installBundle(<tgz>, { enabled: 备份时的状态, expected: { name, version } })`。恢复由 DSH 做兼容性、pnpm、锁与热重载；备份时是停用的插件会以 `enabled: false` 安装。之后即使删除备份记录，已恢复插件依赖的归档仍在 profile 内，不受影响。
- **恢复已安装的同版本插件**：不覆盖现有程序文件，只调用官方 `setBundleEnabled` 把启用/停用状态同步为备份保存的状态。同版本同状态直接返回无需改动。
- **版本冲突保护**：同名插件当前装的是另一个版本时返回 `VERSION_CONFLICT`，不会先卸载或覆盖；请先在插件列表删除当前版本，再恢复这份最新备份。恢复不会删除后来新增的其他插件。
- **备份格式校验与清理**：备份 ID 只接受字母数字与连字符；恢复前检查备份元数据、`package/package.json` 的包名/版本与归档文件；备份删除需确认。清理 `.git`/`node_modules` 后，被恢复包自身的外部依赖可能依赖本机 pnpm 缓存或软件源。

## 私有 Git 云端备份（1.3.0 起提供；1.4.0 起仅保存最新版）

在「本机最新备份」区域查看 **Git 私有仓库备份 · 仅最新版** 卡片：

1. **准备私有仓库**：任意 Git 托管或自建 Git 均可（如 GitHub 私有仓库、Gitea、GitLab 或 SSH 可达的裸仓库）。插件只使用仓库地址与分支，不创建远端仓库。
2. **本机凭据**：先在系统里配置能访问该私有仓库的 Git 凭据（Git Credential Manager、`gh auth`、SSH key 或 `~/.ssh/config`）。Host 执行 `git` 时设置 `GIT_TERMINAL_PROMPT=0`、`GCM_INTERACTIVE=never`，缺少凭据会明确失败，不会卡在交互提示；插件不保存用户名、密码、Token 或私钥。
3. **填写并测试**：填 **私有仓库地址**（HTTPS/SSH Git URL，或本机绝对裸仓库路径）、**分支**（默认 `plugin-butler-backups`）与 **代理（可选）**（如 `http://127.0.0.1:7897`，仅在本次 Git 子进程环境中设置 `HTTPS_PROXY`/`HTTP_PROXY`，不改系统或全局 Git 配置），选择是否 **本机备份后自动同步最新版到 Git**，点 **保存并测试连接**。地址里不能内嵌 `user:password@`、Token 或查询凭据；`http://`、`git://` 明文协议和带内嵌账号/密码的代理不支持（本机测试可用 `file://` 或绝对裸仓库路径）。配置保存在 `DSH_HOME/plugin-butler-backups/git-config.json`，只包含 `remote`、`branch`、`autoPush`、`proxy`，均不含凭据。
4. **自动同步**：启用后，每次本机备份创建成功（单行「备份」或「备份全部」）都会把该插件的新快照同步到云端，并替换云端同名插件旧快照；界面提示是否已同步及清理旧版数量。同步失败不回滚新的本机备份，会分别提示“本地已保存、Git 失败”，云端保留上一份有效快照；修复凭据/网络后在卡片点「同步最新版到 Git」即可补传并清理旧版。
5. **手动同步**：**同步最新版到 Git (N)** 把本机每个插件的最新快照写入云端，同时移除云端同插件的旧快照；云端其他插件的快照保留，不会因为本机未推送而被删。1.3.0 遗留的同插件云端重复项也会被自动收敛到最新一份。相同内容再次同步返回 up-to-date，不产生新提交。
6. **云端浏览与恢复**：卡片下方 **Git 云端最新备份 (N)** 显示云端快照。点 **从 Git 恢复**：Host 先拉取该最新版到本机，**替换该插件的旧本机快照**，再走官方插件管理器恢复，语义与本机「恢复」一致（缺失插件按保存时的启用状态安装；同版本已安装则同步启用状态；同名不同版本拒绝覆盖）。恢复后即使删除云端或本机备份，已安装插件仍保留。
7. **删除云端备份**：**删除 Git 备份** 二次确认后，从最新集合移除该份并更新云端单提交；本机备份和已安装插件不受影响。删除本机备份也不会自动删除云端对应快照。

**云端结构（真正只留最新版）**：备份分支的工作树只包含当前每个插件最新一份 `plugin-butler-backups/<备份ID>/backup.json` 与 `package/...`。每次成功同步都会创建一个**无父提交的新根提交**，并用 `--force-with-lease` 钉住刚拉取的远端 SHA 后更新备份分支，分支历史因此始终只有 **1 个提交**，不会在提交历史里累积旧版插件包。`--force-with-lease` 是带预期旧 SHA 的条件更新：其他设备并发更新时本次推送会被拒绝，插件会重新拉取、按每插件 `createdAt` 合并保留最新项并重试最多 3 次，不会盲目覆盖较新的云端版本。分支若启用了禁止强推的保护规则需先允许该备份分支的强制更新。同步/删除后插件会删除本机 `.git-work` 缓存，下次只从单提交远端重新获取。Git 托管方可能按自身策略延迟回收已不可达对象；从分支可见历史与备份集合看只保留最新版。

**同步缓存位置**：`DSH_HOME/plugin-butler-backups/.git-work` 是专用临时工作克隆（不是任何项目仓库），配置了 `core.autocrlf=false`、固定提交身份 `plugin-butler <plugin-butler@localhost>`，避免改动全局 Git 配置；每次成功同步后丢弃，只保留最新单提交的临时副本。`.git-status.json` 记录最近同步时间/提交与脱敏错误。备份仍可能含第三方插件代码；请确保填写的仓库是**私有**且仅自己可写，不要把仓库地址分享给不可信的人。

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
   - 先留后路：点 **备份**，或工具栏 **备份全部 (N)**；需要时到下方「本机最新备份」点 **恢复**。若配置了私有 Git 仓库，可在该卡片确认同步状态或从云端恢复；
   - 不再需要：点 **删除**，在对话框里核对包名后点 **确认删除**；
   - 清理多个：勾选多个复选框 → **删除所选 (N)** → **确认删除所选**。
4. 若底部提示“更改已保存，需要重启 DSH 后生效”，重启后生效；否则热重载已完成。

## 安全设计

- **二次确认**：任何删除都先弹出对话框，明确列出名称、包名、影响与“源码会保留”，初始焦点在 **取消**；支持 Escape／点击遮罩取消。
- **自保护**：`dsh-plugin-butler` 自己的停用、删除、勾选按钮均禁用，避免界面在执行中消失。
- **受保护插件只读**：不满足 `removable` 的插件与自身在删除前均被界面拦截；Host 官方管理器仍会再做一次权限和兼容检查。
- **串行操作**：操作进行期间其他启停／删除按钮禁用，避免并发改写 profile。
- **错误透明**：区分读取失败、远程拒绝、卸载失败与部分成功；批量删除即使部分失败也会逐项汇报。
- **备份安全**：Host 端提供 10 个受 DSH Web 默认认证保护的同源接口（4 个本地备份 + 6 个 Git 配置/状态/推送/列表/拉取/删除）；请求体上限 16 KB；插件名只从当前官方 `listBundles` 列表选取，不按任意文件路径读取；备份/恢复/删除/Git 操作串行执行，同时只允许一个操作；不备份自身、内建插件、模型凭据、会话或插件配置；恢复通过官方插件管理器并校验包名与版本。
- **Git 安全**：使用数组参数直接 `spawn('git', ...)`，不经过 shell；拒绝以 `-` 开头的地址/非法分支、地址或代理内嵌凭据、不支持的非 HTTP(S)/SOCKS 代理与明文 HTTP/Git 协议；强制关闭终端/GCM 交互提示；可选代理只注入该次 Git 子进程环境；错误输出会去掉远端地址并脱敏常见 Token 形状后才显示；不写全局 Git 配置。为落实云端仅最新版，同步用无父单提交加 `--force-with-lease=<分支>:<刚拉取的旧SHA>` 条件强推，防并发盲目覆盖，并可自动合并其他插件的新快照；冲突重拉最多 3 次。远端目录只读取 `plugin-butler-backups/` 下带合法 `backup.json` 的快照。Git 凭据由系统/用户自己的 Credential Manager、SSH agent 或 gh 管理，插件配置不含凭据。
- **隐私**：界面只显示插件元数据；本机备份复制只发生在插件安装目录与本机 `plugin-butler-backups` 之间，不读取模型凭据或会话内容。仅当你配置并触发 Git 推送时，插件包及其元数据才会发送到你填写的那个远端仓库。

## 技术实现

```text
dsh-plugin-butler/
├─ package.json        dsh.bundle.patch + dsh.client（platform: web）
├─ cordis.patch.yml    插入 id: plugin-butler，name: dsh-plugin-butler
├─ index.js            Host 入口：注入 webServer/pluginManager/profileContext，注册备份路由
├─ backup.js           Host 备份：本地快照、清单校验、归档、官方 pluginManager 恢复、私有 Git 镜像
├─ client.js           Browser 半：window.__ModuleLoader__.load → React 组件 + 官方 Remote + 备份接口
├─ icon.svg            插件图标
├─ locale/{zh,en}.json 插件列表中的标题、简介与详情文档
├─ docs/               界面截图
└─ README*.md          文档
```

- 客户端注入：`slots`, `locale`, `remote`, `remote.pluginManager`。
- 槽位：`plugins.tab`（`id: plugin-butler`, `order: 40`），由 `@deepseek-ai/dsh-client-ui-plugin-manager` 提供。
- Remote：`listBundles({})`、`setBundleEnabled(name, enabled)`、`removeBundle(name)`；事件：`plugin-manager/changed`。
- 本机备份接口（走 DSH Web 默认认证）：`GET /plugin-butler/backups`（同时收敛遗留重复项）、`POST /plugin-butler/backups/create {name}`（新备份替换同插件旧本机快照，响应 `backup.replaced` 列出被替换 ID）、`POST /plugin-butler/backups/restore {id}`、`POST /plugin-butler/backups/delete {id}`。
- Git 备份接口：`GET /plugin-butler/backups/git`（配置/状态）、`POST .../git/config {remote,branch,autoPush,proxy?}`、`POST .../git/push {id?}`、`POST .../git/list`、`POST .../git/pull {id,restore?}`、`POST .../git/delete {id}`。
- Git 实现：调用本机 `git` 的 `ls-remote` / `fetch` / `checkout` / `write-tree` / `commit-tree` / `push`；每次子进程使用 `-c http.version=HTTP/1.1 -c http.postBuffer=524288000` 并按配置注入可选 `HTTPS_PROXY`/`HTTP_PROXY`（只作用于该子进程，不修改系统或全局 Git 配置）。每次同步在最新树上去掉同插件旧快照，以 `commit-tree` 创建单根提交，再用 `push --force-with-lease=<ref>:<expectedSha>` 原子更新分支；成功后丢弃 `.git-work`。默认分支名 `plugin-butler-backups` 与公开插件代码分支相互独立，云端目录为 `plugin-butler-backups/<id>/`。
- Host 恢复使用 `ctx.pluginManager.installBundle(tgz, {enabled, expected})` / `setBundleEnabled`，不手改 profile `package.json`；恢复归档固定在当前 profile 的 `.plugin-butler-restored/`。
- 不依赖 `@deepseek-ai/*` 的运行时 import；只用 bundle 浏览器端提供的共享 `react`。
- 列表只保留当前 profile 实际安装的外部插件（`installed: true` 或 `availability: "profile"`），并隐藏 `@deepseek-ai/dsh-*` 这类 DSH 核心基础设施与安装包内置的可选插件；官方插件仍由官方「已安装／实验性插件」界面管理。

## 已验证

### 1.4.0 仅保留最新版（DSH 0.4.0-rc.1，隔离环境真实 UI）

- 仓库外的内部 Playwright 端到端验收在独立 `DSH_HOME`、独立 profile、本机 bare Git 远端上跑通。`备份全部 (3)` 后本机与云端各 3 份（每插件 1 份），云端分支 `git rev-list --count` 为 1、根提交无父提交，本机 `.git-work` 的 `rev-list --all --count` 同样为 1。
- 再次备份 B：响应 `backup.replaced` 含旧 B ID，旧本机目录被删、本机仍 3 份；新 B 自动同步后旧 B 云端目录消失，分支仍只有 1 个新的根提交，缓存仍 1 个提交。重复同步返回 `up-to-date: count=3, removed=0`，不产生提交。
- 云端删除 C（先取消后确认）：只移除云端 C，本机 C/已装插件保留且不再显示同步；最新集合剩 2 份，更新后仍为单根提交。只从 Git 恢复已停用的 A：本机缓存恢复、`enabled:false` 保持、云端无新提交。
- 关闭自动同步后重新备份 B：新 B 替换本机旧 B，但云端仍是旧 B（2 份）。手动同步返回 `count=3, removed=1`，云端换成新 B 且其他插件保留，界面提示“移除云端旧版 1 份”；再次同步 no-op。
- 旧版迁移：直接向测试远端写入一份 1.3.0 风格的同插件重复快照（人为产生 2 个提交、4 个云端快照），手动同步后重复项被收敛，返回 `removed=1`、云端回到每插件 1 份且分支恢复单根提交；直接在本机放入同插件旧重复目录后请求备份列表，旧目录被自动清理、只留最新。
- 故意配置不存在远端再备份 C：新 C 已替换旧本机 C（本机仍 3 份）且真实远端 SHA/单提交不变；界面报“本地备份已保存，但 Git 推送失败”。重连有效远端后手动同步返回 `count=3, removed=1`，用新 C 替换云端旧 C、`lastError=null`，全部本机项重新显示「Git 已同步」。
- 其他边界回归：凭据内嵌仓库 URL、非法分支、带凭据代理、非 HTTP(S)/SOCKS 代理均 400 拒绝；配置文件仅 `remote/branch/autoPush/proxy`；唯一 console resource error 来自故意不存在远端的后台刷新（HTTP 500），其余流程零错误。
- **真实 GitHub 私有仓库验证**：在独立 staging DSH profile 运行 v1.4.0，并用实际已安装的 `dsh-session-backup@1.1.1`、`@kagurazakayashi/dsh-delete-session@1.5.0-local.1`、`dsh-memory-continuum@0.2.0`、`dsh-purge-community@1.9.8` 通过真实 UI 自动同步到专用 PRIVATE 仓库 `1953056507/dsh-plugin-butler-backups`。同步前云端有 12 份旧累积快照；最终分支只剩一个新的**无父根提交** `556d26c4e8f3b0d3fa028ea61792b14d5db3a0fa`，GitHub API 显示 `parents=0`、递归树 607 项且 `truncated=false`，恰好 4 份快照（376,744 / 216,044 / 495,085 / 6,260,090 字节，各一份）且每份均有 `backup.json` 与 `package/package.json`。`.git-work` 的 `rev-list --all --count=1`；`git-status.json` 为 `lastError:null`、`lastCommit` 为上述 SHA。真实 GitHub 经本机代理接受了带旧 SHA 租约的单提交覆盖，未遗留历史旧版本。

### 1.3.0 私有 Git 仓库备份（历史版本：多快照累积；DSH 0.4.0-rc.1，隔离环境 + 实机）

- 隔离环境用本机 bare Git 仓库模拟私有远端，通过真实 UI 完成：未配置状态 → 填地址/分支/自动推送 → 保存并测试连接（空分支成功）→ 本地配置只含 `remote/branch/autoPush/proxy`，不含 Token/密码；带 `user:secret@` 的地址、非法分支、带账号密码的代理与非 HTTP(S)/SOCKS 代理被 API 400 拒绝。
- 「备份全部 (3)」后 3 份快照自动推送到远端分支，每份含 `backup.json` 与 `package/...`，远端产生 3 个提交，A 的停用状态保留；本地每项出现「Git 已同步」。再次「推送全部」返回 up-to-date，不增加提交。
- 远端列表显示「Git 远端备份 (N)」与每项状态；取消删除远端备份无变化，确认后远端移除该快照并新增一个提交，本机备份、远端列表缓存和已安装插件仍可用，本机对应项去掉「Git 已同步」。
- **仅从 Git 恢复**：删除已停用插件 A 及其本机备份后，远端项显示「当前未安装」，点「从 Git 恢复」→ 拉取到本机 → `restored / applied`、`enabled:false`、版本正确，A 回到插件列表但仍停用，本机备份缓存恢复，远端无新提交。
- 关闭自动推送后新建本地备份只存在本机；点「推送全部到 Git」补齐远端并更新徽标；重复推送不新增提交。
- 故意配置不存在的远端：测试连接明确失败；再创建本地备份仍成功保存在本机，界面显示“本地备份已保存，但 Git 推送失败”，真实远端和提交数不受影响；重新填有效地址即可恢复连接并手动补推。
- 唯一出现的一条浏览器 console resource error 来自故意使用不存在远端的后台刷新（HTTP 500）；所有正常、自动推送、恢复及恢复连接流程均无 console/page error。
- **实机（Windows，DSH 0.4.0-rc.1）**：部署 1.3.0 后经真实插件 UI 配置专用私有 GitHub 仓库 `1953056507/dsh-plugin-butler-backups`、分支 `plugin-butler-backups`、可选代理 `http://127.0.0.1:7897` 并开启自动推送，连接测试成功。`git-config.json` 只有 `remote/branch/autoPush/proxy` 四个非敏感字段；界面显示“已推送到 Git”“Git 已同步”，本机 7 份快照均在远端分支。新建真实 `dsh-purge-community@1.9.8` 备份（6,260,090 字节）后自动推送成功，产生提交 `c792ede2f04f5765c69e7e30889575a9f4ec639d`；`git ls-remote` 与 GitHub API 读取的远端分支 SHA 一致，`git-status.json` 为 `lastError: null`，GitHub 递归树完整列出该快照的 `backup.json` 与 `package/`。
- 本机网络经本地 HTTP 代理访问 GitHub 的诊断：加入每次调用的 `http.version=HTTP/1.1` 与较大 `http.postBuffer` 后，大快照的自动推送与手动全量推送均成功（见内部验收记录）。这些参数不写入用户或系统 Git 配置。

### 1.2.0 插件备份（历史版本：多快照累积；DSH 0.4.0-rc.1，隔离环境）

- 初始空状态显示「插件备份 (0)」与引导；3 个临时第三方夹具可备份，插件管家自身的备份按钮禁用，直接请求备份自身返回 `400 NOT_BACKUPABLE`。
- 停用夹具 A 后点「备份全部 (3)」：产生 3 份独立快照，A 记录 `enabled: false`，B/C 为 `true`；每份均包含 `backup.json` 与 `package/package.json`、`index.js`、`cordis.patch.yml`，不含 `.git`/`node_modules`，无临时目录残留。单行「备份」B 再产生一份独立快照。
- 已安装同版本同状态时「恢复」禁用；把 B 停用后「恢复」启用：返回 `state-restored`（`application: applied`），B 恢复为已启用并在 profile bundle 中选择，界面实时更新。
- 通过真实界面删除 C（原本启用）后从备份恢复：返回 `restored`，profile 依赖变为 `.plugin-butler-restored/…tgz`，C 重新出现且已启用，原夹具源码目录仍在；同法删除停用的 A 后恢复，A 以 `enabled: false` 安装回列表，备份记录为「当前已安装」。
- 删除备份取消不改磁盘；确认后仅对应备份目录与列表项消失，已安装插件不受影响。刷新页面并重启同一隔离 `DSH_HOME` 后，A 仍停用、B/C 仍启用、3 条备份记录仍在，浏览器 console/page error 为 0。
- API 边界：`GET create` 返回 405；不存在备份恢复返回 404 `BACKUP_NOT_FOUND`；非法 `id`（含路径遍历）返回 400 `BAD_BACKUP_ID`；版本冲突返回 409 `VERSION_CONFLICT`。
- **真实包演练**：在隔离 profile 安装真实 `dsh-purge-community@1.9.8`（约 6.0 MB，包含 client、lib、docs、skills 等）→ 通过界面备份得到 6,260,090 字节副本 → 用官方管家删除该插件 → 从备份恢复返回 `restored / applied`，版本 1.9.8、已启用，依赖指向 profile 内 `.plugin-butler-restored` 归档。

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
- 仅管理**当前 profile** 的 bundle；不跨 profile、不管理模型账号、不提供远程插件市场或安装功能（安装用官方「已安装 → 添加插件」）。备份列表只覆盖当前 profile 的第三方插件包，不备份会话、模型凭据或 profile/插件配置。
- 不删除本地 link 源码，也不绕过 DSH 的兼容性检查或插件管理自身保护。
- 若其他窗口／CLI 在 DSH 之外改写 profile，页面需等下一次变更事件或手动「刷新」才会更新。
- **本机仅保留最新一份、云端仅保留每插件最新一份，均不保留版本历史**。新备份会替换同插件旧本机快照并移除云端同名旧快照，因此不能用它回滚到旧版本；需要旧版归档时请自行在升级前保存。删除本机备份不会自动删云端；删除云端备份不会删本机；清空/修改 Git 配置不会清理已有远端数据。云端每次同步重写为单个根提交，但 Git 托管方可能按自身策略延迟回收不可达对象。
- 为恢复已安装插件而写入 profile `.plugin-butler-restored/` 的安装归档与当前插件依赖相关，不属于备份列表，不会自动删除；删除它会破坏以该归档安装的插件，请保持。pnpm 缓存与外部依赖可用空间仍由用户管理。
- Git 功能依赖本机已安装 `git`、能通过系统凭据访问仓库，且目标分支允许 `--force-with-lease` 条件更新；若平台/保护规则禁止强推，仅最新版同步会失败并报错。不支持明文 HTTP/Git 协议或地址内嵌 Token。认证失败、网络不可达、超时会以本地化错误显示（附脱敏后的 Git 摘要）；修复后可重试。不会自动创建私有仓库，仓库必须由你预先创建并保持私有。
- 1.4.0 的仅最新版备份与 Git 覆盖同步只在 DSH 0.4.0-rc.1 实测，0.3 仅继承旧版列表/启停/删除管理功能；0.2 不适用。

## 许可

MIT。

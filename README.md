# 雕龙阁 · Creator Studio

> 一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，面向一人内容工作室：在 DSH 原生会话里与 Bot 直聊，完成从想法、任务书、执行到交付与继续修改的完整创作闭环；也可以在「工作位置」切换到远端主机，用同一套创作界面继续工作。

## 产品定位

雕龙阁是 DSH 的**创作入口与任务状态层**，不是第二套 Agent 运行时，也不是内容库：

- 不重建 Agent loop、模型调用或会话存储；Bot 直聊、任务书确认、执行与继续修改都发生在同一条 DSH 原生会话里。
- 不保存最终稿件；任务书与交付文件留在原生会话工作目录，雕龙阁只记录任务状态、交付清单与 DSH 引用。
- 本地与远端各自保留独立的 API、列表、草稿、忙碌状态与错误边界；远端故障不会阻断本地创作，本地库出错时侧栏、工作位置选择器与远端配置仍可用。

## 主要能力

### Bot 直聊与同会话任务

- **一个对话固定一个 Bot。** 创作页只有一个 composer；Bot 选择器位于标题下的上下文条，是必选项。未选 Bot 不能发送；首条消息创建 DSH 原生会话后 Bot 锁定，换 Bot 需要新建对话。
- **会话级模型。** 选中 Bot 后上下文条显示当前有效模型、推理等级与绑定的 Skill 摘要。首条消息前可按会话覆盖模型 / 推理等级，或显式跟随 DSH 默认；覆盖只影响当前对话，不修改 Bot 默认。首条消息后模型锁定。
- **同一条会话走完闭环。** 聊天 → Bot 用工具保存任务书 → 顶栏「任务」入口显示待确认 → 审阅并修改标题 / 正文 → 点击「开始创作」→ Host 在同一会话发出执行提示 → Bot 完成后登记交付文件 → 继续在同一对话里提修改。执行后不能重写任务书或再次执行。
- **完整对话生命周期。** 顶栏提供「新对话」「对话」与「在 DSH 中打开」；对话 Drawer 支持切换、重命名、归档 / 恢复与删除确认。归档保护未完成任务书 / 执行中任务与回复中的对话；删除只对已归档对话提供，且只删除 Studio 记录与该对话的待用附件，不删除 DSH 原生会话、附件或文件。
- **消息流**：助手每条输出消息独立成块，各自显示 sparkle 头像与 Bot 名，并保持正常消息间距；不再合并连续回复。用户消息靠右显示为浅品牌气泡。回复用安全 Markdown 渲染，支持标题、列表、任务列表、表格、代码块、引用、强调、删除线、显式 http(s) 图片与可点击链接 / 裸 URL 自动链接；原始 HTML 不执行，图片懒加载且不发送 Referer。
- **会话顶部**：标题使用展示字体并配「创作」眉题胶囊；上下文条为无外框的轻量胶囊条，独占标题下方整行；每项以图标 + 小标签 + 值展示工作位置、Bot、模型 / 推理等级、Skill 与 Preset（远端），五个胶囊按内容宽度完整显示、不压缩截断；空间足够时单行，较窄窗口自然换行。任务状态以胶囊显示，顶部操作右对齐。
- **任务与交付 Drawer**：任务卡在 Drawer 内以无外框的任务头部展示「当前任务」、阶段徽标与任务书 / 审阅操作，任务标题在其下；交付文件在下方折叠 / 展开；展开后交付区填满 Drawer 剩余高度并内部滚动，支持图片、Markdown、文本预览与其他类型下载。远端「放弃本次创作」与终止 / 外部任务提示固定在 Drawer 底部 footer，不占用任务内容区。

### Bot、模型与 Skill

- **Bot 管理**：每个 Bot 有领域简介、领域设定、绑定 Skill、DSH Agent preset 与可选的默认模型 / 推理等级。模型目录与凭据来自 DSH，雕龙阁不保存密钥。仍被任一对话引用或只剩最后一个 Bot 时禁止删除。
- **Skill 管理**：符合 Agent Skills 标准文件夹（根 `SKILL.md` + UTF-8 文本资源）。可通过 Bot 作者会话写草稿，或上传 ZIP / 文件夹直接成为 stable 版本；支持查看文件树、发布、回滚、删除保护与 A / B 文件差异和运行对比。仍被 Bot 绑定的 Skill 不能删除。
- **内置内容**：新库 seed 5 个 Bot（4 个领域 Bot 与 Agent Harness研究员）和 6 个 Skill（内置审稿「小红书发布合规与限流应对」、内置写作「链接深读 · 小红书图文」与图像 / 视频 / 音频 / 3D 四个生成 Skill）。所有 Skill 都只有被 Bot 显式绑定后才进入会话；未绑定的生成 Skill 不挂载、不进 prompt。
- **模型配置**：本地模型与凭据由 DSH 管理；侧栏「远端」当前主机工作区的「模型」标签可查看远端 DSH 的模型服务与默认模型状态，并通过显式确认把所选本机模型服务配置（可选凭据）同步到远端，不自动复制、不回显密钥。

### 附件与交付文件

- composer 支持图片 / 文件附件与粘贴；每个对话最多 8 个待用附件，单文件不超过 **200 MB**。附件通过流式上传写入临时文件，再由 `attachment.add` 的 `uploadId` 消费；旧版 base64 JSON 兼容路径仍限制 20 MB。附件由 DSH `attachments` 服务保存与准入，雕龙阁只保存元数据与 DSH 引用；待用附件按对话隔离。
- 交付文件是原生会话工作目录中的真实文件，最多登记 80 项；Host 在会话目录写入交付清单，不把文件字节复制进 SQLite。预览 / 下载通过同源 `/creator-studio/api/artifact` **流式传输**，单文件下载上限 **2 GB**；只服务已索引文件；归档对话不展示交付文件。远端交付文件经 Host 流式转发，不整包缓冲。
- 附件或媒体服务不可用时显式报错（如 `ATTACHMENTS_UNAVAILABLE`），不退回本地存储或静默替代。

### 远端工作位置

- **统一外壳**：侧栏固定为 **创作 / Bot / Skill / 远端**，没有顶部「本地创作 / 远端创作」切换条。创作页上下文条最左是「工作位置」弹层（此计算机 / SSH / 管理远端…），本地与远端复用同一套 `CreateWorkspace`。
- **远端主机**：自动读取本机标准 OpenSSH 配置（`~/.ssh/config` 与 Include）中的别名，或手动添加主机；保留「已有受信服务」接入方式。使用系统 SSH 与严格 host key，不保存密码 / 私钥内容，不改写 `~/.ssh/config`。
- **远端配置**：配置页左侧为主机列表（已保存主机与 SSH 发现，当前主机高亮），右侧为当前主机工作区：按主机状态提供「连接并预检」「准备环境并连接」「更新并连接」「用此主机创作」「断开观察」等操作；确认「更新并连接」后弹窗立即关闭，更新在后台执行并显示进度面板，可切换页面，失败可在面板内重试；状态未知导致更新延期时，可在确认后选择「忽略未知状态更新」，明确存在运行中任务时仍会延期。就绪后以「模型 / Bot 副本 / 执行运行时」标签切换，不再纵向堆叠；执行运行时标签展示 DSH / Codex / Claude Code 的状态、CLI 与 ACP 2.0 适配器版本、模型目录，并可显式确认准备 Codex / Claude Code（只在远端私有目录安装适配器、导入最小配置，不修改系统 CLI 或全局配置）；技术信息收在主机名旁的 info 图标里，悬浮、聚焦或点击显示信息卡片。确认「准备环境并连接」后弹窗立即关闭，准备在后台继续，进度面板展示 6 个关键步骤与失败定位，可切换到其他页面，完成后通过提示告知。
- **自动连接与重连**：应用启动恢复上次远端位置、选择主机或从远端配置进入创作时自动连接（每轮最多 3 次，失败后暂停并由网络恢复 / 窗口聚焦 / 页面可见 / 低频探测恢复）；切换侧栏页面不触发连接。Host 在后台重建 mux，观察流跨重连继续工作。
- **重连期间保留缓存**：已有缓存快照时，`connecting` / `disconnected` 不显示全屏「连接中」门禁，而是继续显示上次确认的工作区与已加载消息，并在输入区上方内联提示重连状态；发送、停止、清空队列等写操作在连接恢复前保持禁用。需要用户处理的状态（鉴权、版本不兼容、需要更新、连接错误）仍显示门禁并优先引导远端配置。
- **切换页面保留对话**：在创作 / Bot / Skill / 远端之间切换再回到远端创作时，复用该对话已加载的聊天窗口与消息，不重新闪出「正在读取对话…」或误报空会话；首次历史尚未返回时只显示读取状态，确认历史为空后才显示空会话提示。
- **首屏只读最近几条**：打开远端会话先加载最近 5 条消息，更早历史按需分页；follow 在后台补充最新窗口，切换页面复用已加载窗口，不再重复读取整段历史。Host 只读会话校验复用已确认的 Studio 快照，减少每次状态 / 历史 / 观察请求的额外远端往返。
- **远端操作**：停止当前轮次、放弃本次创作嵌入共享 composer / 任务区域；停止入口按远端 `sessionState` 与 follow 状态显示。待发送队列在 composer 上方以可见 Dock 展示每条消息内容与附件摘要，逐条操作使用图标按钮 + 悬停提示：立即追加（当前轮次运行中可用）、移除，以及整队清空；已追加但尚未被当前步骤领取的消息会作为待确认用户气泡显示在聊天流中，持久消息到达后去重。所有远端写操作使用明确资源、operationId 与 CAS，未知结果先核对原操作，不换 ID 盲重发。
- **单活跃远端**：可以保存多台主机，但同一时间只有一个活跃远端。切换主机只断开旧主机的本地观察，不取消远端任务、不迁移对话或数据；旧主机对话保留在原主机。
- **会话级执行运行时**：新对话可在上下文条选择 DSH / Codex / Claude Code（远端配置页准备后可用）；开始对话后运行时锁定。Codex / Claude Code 通过 ACP 2.0 在远端私有目录启动真实 CLI，支持 Bot 设定、绑定 Skill 挂载（`.codex/skills` / `.claude/skills`）、任务书保存 / 完成与四个媒体生成工具（通过 Studio MCP Server）、权限交互、会话恢复、模型 / 推理强度 / 权限模式选择、待发送队列与停止；Skill / 工具 / 会话闭环与 DSH 一致。

### 本地数据与兼容性

- 业务状态保存在 DSH 数据目录下的 `studio.db`（SQLite + Drizzle，WAL）；当前 `user_version = 6`，5 张表：`bots / skills / conversations / creations / pending_attachments`，`conversations` 带可空 JSON `model_override` 与 `runtime / runtime_config`。
- 旧 v4 / v5 库在事务中只加列并无损升级到 v6；v1–v3、未知版本及旧 `studio.json` / `memory.json` 不读取、不迁移。加载已有库时会清理已退役的「B 站视频策划」「审稿红线」副本及绑定，并幂等补齐缺失的内置 Skill / Bot；同 ID / slug / 名称的用户版本优先保留。
- 本地共 26 个动作、7 个 Host 工具；工具只注册在雕龙阁自己的 Agent scope，不进入普通 DSH 会话。任务书在 `<数据目录>/briefs/`，原生会话工作目录在 `<数据目录>/sessions/<sessionId>/`；长期记忆由官方 MemOS 插件管理，雕龙阁只提供 MemOS Viewer 外链。
- 升级前建议备份 `studio.db*`、`briefs/` 与 `sessions/`；卸载或删除对话不会删除 DSH 原生会话、附件、任务书或已生成文件。

## 快速开始

### 环境

- Node.js ≥ 22；pnpm 10（开发与打包）。
- DSH Desktop，兼容范围见 `package.json` 的 `engines.dsh`（`^0.3.0-rc.2 || ^0.4.0-rc.1`）；需启用可用的 DSH 模型与 `attachments` 服务。远端工作位置使用 DSH 0.4.0-rc.1 公开接口。
- 可选：官方 MemOS 本地插件 `@memtensor/memos-local-plugin@2.0.22`（提供 Viewer 外链）。未启用时雕龙阁的 Bot 直聊仍可用。
- 生成媒体还需在 DSH 模型设置 / Ark 提供商中配置对应生成模型与 `ARK_API_KEY` 凭据；缺失时媒体工具明确报错。

### 从发布包安装

日常与最终安装使用最新 `main` tag 的打包 tarball，不安装开发工作区源码。

```bash
git fetch origin --tags --prune
tag=$(git describe --tags --abbrev=0 origin/main)
pnpm release:pack "$tag"
```

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或执行：

```text
plugin_manager action="install_bundle" target="file:/…/.releases/<tag>/<tarball>.tgz"
```

刷新 DSH 后从侧栏 **雕龙阁** 进入。首次打开会在数据目录创建 `studio.db` 并 seed 5 Bot / 6 Skill。

### 从源码开发

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage（含设计契约）、Promptfoo 离线 golden 与 bench；也可以单独运行 `pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm eval:promptfoo`、`pnpm bench`。开发、真实回归与发布流程见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 使用流程

1. 打开侧栏 **雕龙阁 → 创作**。默认工作位置是「此计算机」；可在上下文条最左的「工作位置」切换到已保存的 SSH 主机或进入「管理远端…」。
2. 在上下文条选择 Bot（未选不能发送）；需要时在首条消息前选择执行运行时（DSH / Codex / Claude Code，开始后锁定）与模型 / 推理等级。Codex / Claude Code 的模型、推理强度与权限模式来自远端运行时目录。写下想法、添加图片或文件附件，点「发送」或按 `Enter`（`Shift+Enter` 换行）。
3. 需要正式产出时，让 Bot 整理任务书并保存。顶栏出现「任务」入口，打开右侧「任务与交付」Drawer 预览并审阅任务书；可以修改标题 / 正文后点「开始创作」。
4. Host 把任务书写入会话数据目录，并在同一条 DSH 原生会话里发出执行提示；任务阶段变为「执行中」。
5. Bot 完成后登记交付文件，任务变为「已完成」。在 Drawer 展开交付文件可预览图片 / Markdown / 文本或下载；继续修改直接在同一个对话里说。
6. 用顶栏「对话」管理对话：切换、重命名、归档 / 恢复；删除前需先归档。需要查看原生会话时点「在 DSH 中打开」。

## 文档

- [使用指南](docs/USAGE.md) — 完整操作说明、状态含义、常见问题与边界
- [产品定位与边界](docs/PRODUCT.md) — 产品模型、角色 / 数据对象 / 流程与能力范围
- [实现说明](docs/IMPLEMENTATION.md) — 架构、SQLite v6、26 个动作 / 7 个工具、同会话 Prompt、Skill 同步、ACP 2.0 运行时与 HTTP API
- [远端工作位置与配置](docs/REMOTE.md) — SSH 主机、远端运行时、连接 / 更新 / 部署、远端模型与协议安全
- [多执行运行时](docs/EXECUTION-RUNTIMES.md) — DSH / Codex / Claude Code 的 ACP 2.0 实现、配置隔离、Skill / MCP / 权限、验证结果与边界
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [组件与控件复用规范](docs/COMPONENTS.md) — UI kit 组件 API、共享 CreateWorkspace / 工作位置 / 远端配置页与可访问性约定
- [第三方开源组件与许可](docs/THIRD-PARTY-NOTICES.md) — Lucide 图标与 Radix UI 的许可与归属
- [设计规范](DESIGN.md) — 暖纸与墨绿的视觉规范、token 与布局约束
- [页面验收记录](docs/UI-ACCEPTANCE.md) — 真实 DSH 窗口截图、逐页判定与未验证边界
- [测试与验证](docs/TESTING.md) — 当前自动化结果、覆盖率、真实远端只读验证与历史验证记录
- [发布记录](docs/CHANGELOG.md) — 按版本倒序的产品变化、发布与验收事实
- [远端验收映射](docs/REMOTE-ACCEPTANCE.md) — 远端能力的验收映射与实机证据
- [DSH 兼容性](docs/DSH-COMPATIBILITY.md) — DSH 版本兼容声明与升级检查
- [v0.6 设计复盘](docs/UX-REVIEW.md) — 仅历史（≤v0.18）设计背景，不代表当前界面

当前版本、官方 tarball 哈希与安装事实以 `package.json`、git tag 与 [发布记录](docs/CHANGELOG.md) 为准；[测试与验证](docs/TESTING.md) 保存各版本的实际验证结果。

## 开发与验证

- 自动化最低门槛是 `pnpm verify`，不等于真实窗口验收；功能改动还需在真实 DSH 窗口操作受影响页面并记录证据。
- 页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 [DESIGN.md](DESIGN.md) 的评估记录；逐页判定与未验证范围写入 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。
- 覆盖率门槛为 lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%；不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。
- 只通过 feature / fix / docs / chore 分支与 PR 合入 `main`；合并后在 `origin/main` 当前 HEAD 创建 annotated tag；本机最终安装必须来自 main tag 的打包 tarball。

## 已知边界

- 真实对话、任务书、执行与 Skill 作者化都需要 DSH 中配置可用模型；调用会产生模型费用，失败显式报错，不静默回退到模板或一次性 LLM。
- 媒体生成会产生 Ark 模型费用；真实图片 / 视频 / 音频 / 3D 质量与耗时取决于账号已开通的模型与上游服务。产物保存在会话工作目录的 `outputs/`；雕龙阁不建素材库、不自动发布。
- 长期记忆归官方 MemOS 插件所有；雕龙阁不维护自研记忆存储、不提供记忆审核 / 编辑工具。
- 附件必须由 DSH 原生 `attachments` 服务保存与准入；图片是否被模型直接理解取决于文本模型的多模态能力，其他文件由模型按需读取只读路径。
- Skill 上传只接受 UTF-8 文本文件夹（最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符）；ZIP 客户端限制 3 MB / 40 条目 / 单条 512 KB / 解压总量 2 MB；不执行 `scripts/`，不保存二进制资源。
- 雕龙阁是任务入口与状态记录，不是内容库：不保存最终稿件、不做审稿 / 最终确认 / 导出；交付文件只在原生会话目录，不进入 `studio.db`。删除对话不删除 DSH 原生会话、附件、任务书或已生成文件。
- 只支持 DSH 作为执行环境；跨执行环境派发（Claude Code / Codex）、任意工具白名单、自动发布、定时任务、多人审批、成本账本、审计导出、内容历史版本与模板市场未实现。
- 主题固定浅色，界面为简体中文；真实 Agent 会话可能较慢，耗时不构成 SLA。

完整限制与操作说明见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标：MIT，见 [LICENSE](LICENSE)。
- 长期记忆使用官方开源 [MemOS 本地插件](https://www.npmjs.com/package/@memtensor/memos-local-plugin)（MIT），其数据与 Viewer 归该插件管理。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

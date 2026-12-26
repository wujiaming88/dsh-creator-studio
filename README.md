# 雕龙阁 · Creator Studio

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，是面向一人内容工作室的 **DSH 原生会话创作入口**。v0.19.0 起采用 **Bot 直聊**：在创作页的 composer 里选一个 Bot，直接和它说话；**一个对话固定一个 Bot**，聊天、任务书确认、执行与继续修改都在**同一条 DSH 原生会话**里完成。它不自建 Agent loop，不保存稿件，也不做审稿 / 导出 / 素材库。

适配 DSH `0.3.0-rc.2+` · **v0.19.1** · SQLite 终态数据（`user_version = 4`，5 张表：bots / skills / conversations / creations / pending_attachments）· fresh-only（旧 v3 库不读取、不迁移）。

> **当前版本是 v0.19.1「Bot 直聊 + 14 个内置 Skill」。** v0.19.1 把旧版自建的审稿 Skill「小红书发布合规与限流应对」纳入内置 Skill 种子，并让现有 v4 库在加载时幂等补齐；不改变界面、动作或数据结构。Bot 直聊模型由 v0.19.0 引入并替换旧版「主 Bot / 子 Bot + 独立任务书会话 / 执行会话」，其全链路验收保留为历史。v0.19.1 的 Skill / Bot 影响页验收见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 与 [v0191-manifest.json](docs/screenshots/v0191-manifest.json)；`docs/screenshots/` 中 v0.19.0 及更早的截图与 manifest 只是历史记录，不能作为本版的当前页面证据。

## v0.19.0 Bot 直聊：核心变化

- **一个对话 = 一个 Bot = 一条 DSH 原生会话。** 创作页只有 composer 一个入口；composer 里的 **Bot 选择器是必选项**（为了兼容既有 `Select` 约束，仍是原生 `<select>`）。未选 Bot 不能发送：点击「发送」会提示「请先选择 Bot 再发送消息。」并要求先选 Bot；Host 也会以 `VALIDATION_ERROR` 拒绝。首条消息发出后 `sessionId` 生效，Bot **锁定**，选择器禁用；要换 Bot 必须新建对话。旧的主 Bot / 子 Bot、主 Bot 模型位、总控派发与审批卡全部删除。
- **同一条会话走完闭环。** 普通聊天 → Bot 用 `creator_studio_brief_save` 保存任务书 → 页面任务卡显示「待确认」→ 打开审阅并修改标题 / 正文 → 点击「开始创作」（`creation.execute`）→ Host 把 `[用户已确认任务书，开始执行]` 与任务书文件路径发进**同一会话** → Bot 完成后调用 `creator_studio_execution_complete`（可带 `deliverables`）→ 任务卡「已完成」→ 用户继续在这个对话里提修改。执行中或完成后的补充都走同一会话，不重写任务书、不新建 creation、不新建确认卡。
- **完整对话生命周期。** 顶栏有「新对话」「对话」与（已有会话时）「在 DSH 中打开」；对话 Drawer 用分段「进行中 / 已归档」管理对话，支持切换、inline 重命名、归档 / 恢复、删除确认。归档会拒绝「仍有待确认任务书 / 执行中任务」的对话；当前对话仍在回复时归档按钮也禁用。**删除必须先归档**（界面只在已归档列表提供删除）；删除只删 Studio 的 conversation / creation 记录与该对话的 `pending_attachments`，**不删 DSH 原生会话、不删附件**。仍被任一对话引用的 Bot 禁止删除；**一个对话最多一个 creation**（SQLite `creations.conversation_id` 唯一，Zod 也校验）。对话标题在首条消息后自动取前 32 字，手动重命名最多 60 字且之后不被消息覆盖。
- **数据终态是 fresh-only 的 SQLite v4。** 5 张表：`bots`、`skills`、`conversations`、`creations`、`pending_attachments`（待用附件按 conversationId 归属，快照只暴露当前对话的待用附件）。没有 `main_conversations` / `main_jobs` / `main_approvals` / `creation_drafts` / `channels`；`user_version != 4` 的旧库（含 v3）直接报错、不读取、不迁移。新库首次打开 seed 4 个 Bot / 14 个 Skill（6 个方法 Skill + 1 个内置审稿 Skill「小红书发布合规与限流应对」+ 3 个格式 Skill + 4 个生成 Skill），0 conversation / 0 creation；现有 v4 库加载时会补齐缺失的内置审稿 Skill，同 ID / 同 slug 的用户版本优先、不覆盖。
- **快照与动作收敛。** `StudioData` 为 `roles, skills, creations, conversations, pendingAttachments, activeConversationId`，另加仅随 snapshot 返回的运行时的 `executionCatalog` 与 `artifacts`；没有 `mainBot`、`creationDraft`、jobs / approvals、channels。动作只有 24 个：`conversation.create / select / bot.set / chat / rename / archive / restore / delete`、`brief.submit`、`creation.execute`、`execution.complete`、`attachment.add / remove / clear`、`role.save / delete`、`skill.*`、`model.catalog`。`attachment.add / remove / clear` 是当前附件动作名（不是旧 attachment alias）。
- **Host 工具只注册 7 个，且只在雕龙阁自己的会话 scope 可见。** `creator_studio_brief_save`、`creator_studio_execution_complete`、`creator_studio_skill_save`，加上 `creator_studio_image_generate`、`creator_studio_video_generate`、`creator_studio_audio_generate`、`creator_studio_3d_generate`。没有 `creator_studio_main_*`、`main.*` / `creator_studio_main_snapshot` 等旧工具，也不注册到普通 DSH 会话。
- **Skill 同步。** 新建或恢复持久 Bot 会话时调用 `syncBotSkills`：用 `.creator-studio/skills.json` 的 manifest signature 对比 Bot 绑定的 stable Skill 文件夹，相同则 no-op；绑定变化时清理旧目录并重建，再写 manifest（`src/host/skill-mount.ts`）。未绑定的生成 Skill 不挂载、不进 prompt。
- **界面。** 创作页仍全宽全高：顶栏「创作 · Bot」（左侧衬线「创作」+ 当前 Bot 名，没选时显示「选择 Bot」）+ 当前对话标题，右侧「新对话」「对话」「在 DSH 中打开」；composer 是唯一输入，含必选 Bot 选择器、附件、清空与发送。**没有**旧「工作台」Drawer、主 Bot 模型位、审批卡或 `MainModelPicker` / `MainQuestionDialog`。任务卡在对话流末尾显示「任务与交付」，有任务书预览 /「审阅并开始」、执行中 / 已完成状态、交付文件的图片缩略图、Markdown / 文本预览与下载；对话 Drawer 底部保留 MemOS Viewer 外链。若 Bot 在 DSH 里发起原生 `ask_user_question`，页面用当前 Bot 名的弹窗（`BotQuestionDialog`）呈现并回传同一会话。

## 使用流程

1. 打开侧栏 **雕龙阁 → 创作**。全局导航只有 **创作 / Bot / Skill** 三项。
2. 在 composer 的 **Bot** 下拉里选一个 Bot（不选不能发送）；写下想法、按需加图片 / 文件附件，点「发送」或按 `Enter`（`Shift+Enter` 换行）。首条消息会启动这条对话的 DSH 原生会话，并把 Bot 锁定。
3. 和 Bot 聊到需要正式产出时，Bot 在**同一会话**里写好任务书，调用 `creator_studio_brief_save` 保存。对话流末尾的「任务与交付」卡变为「待确认」，可点书图标预览、点「审阅并开始」编辑任务书标题 / 正文。
4. 在「审阅任务书」里确认后点「开始创作」。Host 把任务书写入 `<数据目录>/briefs/<creationId>.md`，并在同一条会话里发出执行提示；任务卡变为「执行中」。
5. Bot 完成全部交付后调用 `creator_studio_execution_complete`（`deliverables` 登记真实交付文件）。任务卡变为「已完成」，在卡片内预览图片 / Markdown / 文本或下载。**继续修改**就在同一个对话里继续说，不需要重新确认，也不会新建任务。
6. 用顶栏「对话」管理对话：切换、重命名、归档 / 恢复；删除前必须先归档。需要查看原生会话时点「在 DSH 中打开」。

## 主要能力

- **Bot 直聊**：每条消息都进入当前对话固定的 Bot 的 DSH 原生会话（`conversation.chat`）。恢复已有 `sessionId` 时复用原会话；恢复失败才按 Host 规则新建一条会话并沿用同一 creation / 标题。消息正文用安全 Markdown 渲染（标题、列表、表格、代码块、链接等）；每条消息有角色头（Bot 名 / 你）。
- **任务书与执行同会话**：`brief.submit` 只保存任务书，`creation.execute` 只在用户点击「开始创作」时触发并写 `executedAt`；执行后 `brief.submit` 与第二次 `creation.execute` 都被拒绝。任务书 / 执行 prompt 由同一个 Bot 会话承载；任务书文件在工作目录的 `briefs/`，执行 Agent 先完整读它再执行。
- **完成与交付文件**：`creator_studio_execution_complete` 幂等写 `completedAt`；`deliverables` 是相对会话工作目录的路径数组（最多 80 项、只接受会话目录内实际存在的常规文件），Host 在 `<会话目录>/.creator-studio/deliverables.json` 登记清单。文件字节仍只存在原生会话目录，Studio 不复制进 SQLite；没有清单的已完成旧任务可从会话目录整理并标 `discovered`。图片 / Markdown / 文本可预览，其他类型只下载；预览 / 下载通过同源 `/creator-studio/api/artifact`，只服务已索引文件。已归档对话不展示交付文件。
- **完整对话生命周期**：见上。归档：有待确认任务书或执行中任务（`brief || executedAt` 且未 `completedAt`）时 Host 拒绝；当前对话 `chat.running` 时 UI 禁用并解释。恢复只清 `archivedAt`、不自动选中；归档当前对话会切到最近活跃的另一条。删除只对已归档对话提供确认；只删 Studio 记录与该对话的待用附件。Bot 删除保护：仍被任一对话引用或只剩最后一个 Bot 时拒绝。
- **Bot 与模型**：Bot 有领域简介、领域设定、绑定 Skill、DSH Agent preset、可选的模型服务 / 模型 / 推理等级（`model: null` 跟随 DSH 默认）。同一 Bot 的整条对话（聊天、任务书、执行）都使用它的 preset / 模型；修改从之后新建或恢复的会话生效。Skill 创作 / 迭代 / A/B 使用 DSH 默认模型。
- **Skill（Agent Skills 标准文件夹）**：根 `SKILL.md` + UTF-8 文本资源；Agent 在作者会话用 `creator_studio_skill_save` 写草稿，或上传 ZIP / 文件夹直接成为 stable 版本；支持查看文件树、发布、回滚、删除保护与 A/B（A → B 文件差异 + 运行对比）。内置 Skill 包括 6 个默认方法 Skill、内置审稿 Skill「小红书发布合规与限流应对」（4 个文件，slug `xhs-publish-guard`）、3 个格式 Skill 与 4 个生成 Skill；所有内置 Skill 都只有被 Bot 显式绑定后才生效。
- **附件**：composer 可点回形针或直接粘贴图片 / 文件；每个对话最多 8 个待用附件，单个不超过 20 MB。PNG / JPEG / WebP / GIF 走 DSH 原生图片附件块，其他文件走原生文件附件块（只读路径）；Studio 只存元数据与 DSH 引用。待用附件按 `conversationId` 隔离，切换对话只显示该对话的；发送时随消息进入同一会话并从未发送列表移除。DSH `attachments` 服务不可用时报 `ATTACHMENTS_UNAVAILABLE`，不退回本地存储。
- **本地优先与边界**：业务状态在 `<数据目录>/studio.db`（SQLite + Drizzle，WAL）；任务书 Markdown 在 `<数据目录>/briefs/`；原生会话工作目录在 `<数据目录>/sessions/<sessionId>/`；长期记忆由官方 MemOS 插件自己管理，Studio 不读写其数据库，对话 Drawer 只提供 MemOS Viewer 外链。雕龙阁不保存最终稿件，不删除 DSH 会话 / 附件 / 已生成文件。
- **面向用户的默认数据**：4 个领域 Bot（大模型研究 / 云原生技术 / AI 产品与创业 / 软件工程与架构，默认各绑 6 个方法 Skill）、14 个 Skill；其中内置审稿 Skill「小红书发布合规与限流应对」默认不绑定，3 个格式 Skill（小红书图文格式 / X thread 格式 / B 站视频策划）默认不绑定，4 个内置生成 Skill（图像 / 视频 / 音频 / 3D）默认不绑定。

## 快速开始

### 环境

- Node.js ≥ 22；pnpm 10
- DSH Desktop `0.3.0-rc.2+`，并已启用可用的 DSH 模型与 `attachments` 服务（v0.19.1 官方包在 `0.3.0-rc.4` 真实窗口复核 Skill / Bot 影响页；v0.19.0 全链路验收见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)）
- 可选：官方 MemOS 本地插件 `@memtensor/memos-local-plugin@2.0.22`（`http://127.0.0.1:18801` 提供 Viewer）。未启用时对话 Drawer 的 MemOS Viewer 链接打不开，但 Studio 的 Bot 直聊仍可用，图标只是外链，不依赖它运行。
- 生成媒体还需在 DSH 模型设置 / Ark 提供商中配置对应生成模型（`doubao-seedream-5-5-*`、`doubao-seedance-2-5-flash-*`、`doubao-seed-audio-1-5-*`、`doubao-seed3d-2-0-*`）与 `ARK_API_KEY` 凭据（通过 DSH credentials 读取）；缺少时媒体工具明确报错。

### 安装

通过 DSH 的 Plugin Manager 安装；日常与最终安装使用最新 `main` tag 的打包 tarball，不安装开发工作区源码。

```bash
git fetch origin --tags --prune
tag=$(git describe --tags --abbrev=0 origin/main)
pnpm release:pack "$tag"
```

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。刷新 DSH 后从侧栏 **雕龙阁** 进入；第一次打开会在数据目录直接创建 `studio.db` 并 seed（4 Bot / 14 Skill）。

**旧数据不兼容**：v0.19.x 只接受 `user_version = 4` 的新库；v0.17.x 及更早的 7 表 v3 库（以及 v2 及更早库、旧 `studio.json` / `memory.json`）**不读取、不迁移**。升级前请备份旧 `studio.db*`，成功后以新库启动；旧 `briefs/`、`sessions/` 与 DSH 原生会话不会被删除，但新库不会引用它们。不要在旧库上尝试启动本版本。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage（含设计契约）、Promptfoo 离线 golden 与 bench。v0.19.1 的自动化记录见 [docs/TESTING.md](docs/TESTING.md)，真实窗口验收、官方包与截图证据见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) / [v0191-manifest.json](docs/screenshots/v0191-manifest.json)（v0.19.0 及更早的截图与 manifest 仅是历史记录）。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

**页面完成门禁**：功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录，三者缺一不算完成。v0.19.1 的 Skill / Bot 影响页在真实 DSH 窗口复验；v0.19.0 的全链路 9 张截图保留为历史。逐页判定与未验证边界见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — v0.19.1 的 Bot 直聊产品模型、角色 / 数据对象 / 流程 / 边界
- [使用指南](docs/USAGE.md) — v0.19.1 Bot 直聊完整指南：入口、选 Bot、新建 / 续聊、附件、任务书确认、执行完成、继续修改、归档恢复删除、模型与执行环境、技能、数据、常见问题
- [实现说明](docs/IMPLEMENTATION.md) — SQLite v4 + Drizzle、Zod、24 个动作、7 个工具、同会话 Prompt、Skill 同步、原生会话与 HTTP API
- [测试说明](docs/TESTING.md) — 当前自动化结果、v0.19 测试范围、覆盖率；历史验证记录（≤v0.18）
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [组件与控件复用规范](docs/COMPONENTS.md) — UI kit 组件 API、v0.19 组件组合、Radix 原语、可访问性约定
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md) — 当前说明保持 v0.19.1；v0.19.1 Skill / Bot 影响页与 v0.19.0 全链路证据均保留，旧证据索引均为历史
- [v0.6 设计复盘](docs/UX-REVIEW.md) — 仅历史（≤v0.18）设计背景，不代表当前界面

## 已知边界

- 真实对话、任务书、执行与 Skill 作者化都需要 DSH 中有可用模型；Bot 的模型 / 推理等级未配置时跟随 DSH 默认。调用会产生模型费用；失败显式报错，不静默回退到本地模板或一次性 LLM。
- 长期记忆归官方 MemOS 插件所有；Studio 不维护自研记忆存储、不提供记忆审核 / 编辑工具。对话 Drawer 只保留 MemOS Viewer 外链。
- 附件必须由 DSH 原生 `attachments` 服务保存与准入；服务不可用时返回 `ATTACHMENTS_UNAVAILABLE`。图片是否被模型直接理解取决于文本模型的多模态能力；其他文件由模型按需读取只读路径。
- 媒体生成会产生 Ark 模型费用；真实图片 / 视频 / 音频 / 3D 质量与耗时取决于账号已开通的模型与上游服务。生成产物保存在对应会话工作目录的 `outputs/`；雕龙阁不建素材库、不自动发布。
- Skill 上传只接受 UTF-8 文本文件夹（最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符）；ZIP 客户端限制 3 MB / 40 条目 / 单条 512 KB / 解压总量 2 MB；不执行 `scripts/`，不保存二进制资源。
- 雕龙阁是**任务入口与状态记录**，不是内容库：不保存最终稿件、不做审稿 / 最终确认 / 导出；交付文件只在原生会话目录里，不进入 `studio.db`。删除对话不删除 DSH 原生会话、附件、`briefs/` 任务书文件或 `outputs/` 产物。
- 只支持 DSH 作为执行环境；跨执行环境（Claude Code / Codex）、任意工具白名单、自动发布、定时任务、多人审批与成本账本未实现。
- 主题固定浅色，UI 为简体中文。真实 Agent 会话可能较慢，耗时不构成 SLA。

完整限制与操作说明见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 发展记录

### v0.19.1 — 内置「小红书发布合规与限流应对」（当前）

把旧版用户自建的审稿 Skill「小红书发布合规与限流应对」（ID `skill_3a0a08e6cb26`，slug `xhs-publish-guard`，4 个文件 / 7896 字符）内置到种子：新库 seed 4 Bot / 14 Skill；现有 v4 库加载时幂等补齐，已有同 ID 或同 slug 的 Skill 不被覆盖；默认不绑定 4 个内置领域 Bot。v0.19.0 的 Bot 直聊模型、界面与动作保持不变。自动化结果见 [docs/TESTING.md](docs/TESTING.md)，官方包与真实窗口影响页证据见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) / [v0191-manifest.json](docs/screenshots/v0191-manifest.json)。

### v0.19.0 — Bot 直聊（历史）

把雕龙阁从「主 Bot / 子 Bot + 独立任务书 / 执行会话」改为 **Bot 直聊**：一个对话固定一个 Bot；创作页 composer 的 Bot 选择器必选，首条消息后锁定；聊天、任务书、用户确认后的执行与继续修改都在同一条 DSH 原生会话完成。新增完整对话生命周期（新建 / 切换 / 重命名 / 归档 / 恢复 / 删除）；归档拒绝待确认或执行中的对话，删除前须归档且只删 Studio 记录与待用附件；仍被引用的 Bot 禁止删除；一个对话最多一个 creation。数据换成 fresh-only 的 SQLite `user_version = 4`、5 张表（bots / skills / conversations / creations / pending_attachments），旧 v3 库不读取、不迁移。Host 工具收敛为 7 个（任务书保存 / 执行完成 / Skill 保存 + 4 个媒体工具），旧 `main.*`、主 Bot 工具、draft / attachment alias 等全部删除。共享快照字段为 `roles, skills, creations, conversations, pendingAttachments, executionCatalog, activeConversationId`（以及运行时 `artifacts`）。UI 全宽全高：顶栏「创作 · Bot」+「新对话 / 对话 / 在 DSH 中打开」，composer 内原生 Bot 选择器，对话 Drawer（进行中 / 已归档、inline 重命名、归档 / 恢复 / 删除确认、MemOS Viewer 链接），任务书预览 / 审阅与「任务与交付」卡（图片 / Markdown / 文本预览与下载）。Skill 同步改为每次新建或恢复持久 Bot 会话时用 `.creator-studio/skills.json` manifest signature 对 Bot 绑定的 stable Skill 做增删对账。本版自动化与静态验证结果见 [docs/TESTING.md](docs/TESTING.md)；真实窗口验收、官方 v0.19.0 包 / tag / SHA-256 与 9 张截图见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) / [v0190-manifest.json](docs/screenshots/v0190-manifest.json)。

### 历史记录（≤v0.18，仅存档，不代表当前实现）

> 以下都是已过期的版本记录，仅用于追溯。v0.19.0 已删除主 Bot 总控、工作台 Drawer、主 Bot 模型位、主 Bot 确认卡 / 任务 job、平台、双重任务书 / 执行会话与旧 `main.*` 动作；不要把它们当作当前规范。更详细的历史验证事实（含哈希 / 截图）保留在 [docs/TESTING.md](docs/TESTING.md) 的「历史验证记录（≤v0.18）」与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 的旧章节，旧 manifest 与截图都在 [`docs/screenshots/`](docs/screenshots/)（仅历史）。

- **v0.18.x**：删除「平台」一等概念，全局导航固定 创作 / Bot / Skill；三个平台预设改为「格式」分类下的 3 个可选 Skill；SQLite 当时为 `user_version = 3`、7 张表。
- **v0.17.x**：执行中补充经主 Bot 转达 `steer` 到同一执行会话；只装配 Bot 实际绑定的 Skill；插件卸载关闭 SQLite；文件预览 footer 按钮对齐。
- **v0.16.0**：Skill A/B 弹窗加入 A → B 文件差异与行级 diff。
- **v0.15.0 / v0.14.0**：Bot 表单压缩与 Skill 库搜索；主 Bot 多对话 Drawer 与生命周期（旧 `mainConversations` / `main.chat`）。
- **v0.13.x**：全宽全高主 Bot 会话工作区、安全 Markdown、按需工作台 Drawer、主 Bot 模型位、主 Bot `ask_user_question` 弹窗与任务与交付卡。
- **v0.10.0–v0.12.x**：主 Bot 总控 + 独立任务书 / 执行会话、唯一创作入口与主 Bot 对话 composer、SQLite 终态数据；这些模型在 v0.19.0 已被 Bot 直聊整体替换。

## 许可与致谢

- 代码与原创图标：MIT，见 [LICENSE](LICENSE)。
- 长期记忆使用官方开源 [MemOS 本地插件](https://www.npmjs.com/package/@memtensor/memos-local-plugin)（MIT），其数据与 Viewer 归该插件管理。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

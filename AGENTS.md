# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

产品面向简体中文用户；代码标识符、提交信息可用英文。对用户统一称 **Bot**（协同创作的领域助手），不要再用「岗位」或「主理人」。数据模型的内部兼容命名仍为 `RoleProfile / roleId / roles`，不要把这些标识符暴露给用户；旧备份 / 历史截图中的过时文案不属于当前界面。产品中文名 **雕龙阁**，英文名 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要改。**v0.18.0 起不再有「平台」一等概念**（`ChannelPack / channels / PlatformsPage / ChannelChip`、`channel.*` 动作均已删除），平台规范用 Skill 表达；**v0.19.0 起不再有主 Bot / 子 Bot、主 Bot 总控、工作台 Drawer、主 Bot 模型位、主 Bot 授权卡 / 审批卡 / 任务 job、draft / 旧附件 alias**。不要让这些旧模型以任何形式回到当前界面、数据、动作或工具里。

## 当前产品（v0.19.1 · Bot 直聊）

**v0.19.0 把雕龙阁改成 Bot 直聊：一个对话固定绑定一个 Bot；聊天、任务书、确认后的执行与继续修改都在同一条 DSH 原生会话里完成。** 没有主 Bot 总控，也没有独立的「任务书工作会话 / 执行会话」两段式；Bot 在对话里直接完成一切。v0.19.1 只把审稿 Skill「小红书发布合规与限流应对」纳入内置种子并给现有 v4 库幂等补齐，不改对话模型、界面或动作。

- **一个对话一个 Bot**：`Conversation.botId` 在 composer 的原生 `Select` 里必选；未选 Bot 不能发送（页面提示「请先选择 Bot 再发送消息。」，Host 返回 `VALIDATION_ERROR`）。首条成功消息创建 DSH session 后 Bot 锁定：`Select` 禁用，`conversation.bot.set` 与不匹配的 `conversation.chat.botId` 都返回 `INVALID_STATE`；换 Bot 只能新建对话。
- **同会话闭环**：`conversation.chat` 首次在 `sessions.<Bot 的 preset / model / stable Skills>` 上启动 DSH 原生会话（`source.kind = 'creator-studio'`），并创建该对话唯一的 `CreationRecord`（idea = 首条文本，roleId / roleName / attachments）；后续消息恢复同一 `sessionId` 并 `followup`。Bot 用 `creator_studio_brief_save` 调 `brief.submit` 保存 `TaskBrief` 并写 `<studioRoot>/briefs/<creationId>.md`；页面任务卡显示待确认，用户点「开始创作」＝ `creation.execute`（写 execution prompt、`executedAt`）；`creator_studio_execution_complete` → `execution.complete` 幂等写 `completedAt`（可带 `deliverables`）。执行后 `brief.submit` 与第二次 `creation.execute` 都被拒；执行中或完成后的补充继续走 `conversation.chat` 的同一会话，不新建 creation，不重写任务书，不新建确认卡。
- **一个对话最多一个 creation**：`CreationRecord.conversationId`；SQLite `creations.conversation_id TEXT NOT NULL UNIQUE`；`studioDataSchema` 也拒绝同 conversation 的第二条。`creation.execute` 之后再次执行、`brief.submit` 重写都被拒；没有「重新打开 / 重新执行」的独立动作。
- **对话生命周期**：`conversation.create / select / bot.set / chat / rename / archive / restore / delete`。新对话（无 session 的空 placeholder）可复用；`select` 拒绝已归档；`rename` 压空白 / 最多 60 字 / 置 `titleEdited`；首条成功消息在未手动命名时取前 32 字作标题。**归档**：对话有 `brief || executedAt` 且没有 `completedAt` 时 Host 拒绝（`INVALID_STATE`）；当前对话 `chat.running` 时 UI 也禁用并解释。归档 active 后按 `lastActiveAt` 回退到其他未归档对话，可为 null；`restore` 只清 `archivedAt`、不自动选中。**删除**：已开始（`sessionId` 非空）且未归档的对话 Host 拒绝（先归档）；界面只在「已归档」分段提供删除。删除只移除该 conversation、其 creation（含附件元数据）与其 `pendingAttachments`，**绝不删除 DSH 原生会话 / 附件 / briefs 文件 / sessions 目录**。**Bot 删除保护**：至少保留一个 Bot；仍被任一对话（含已归档）的 `botId` 引用则拒绝。
- **数据终态**：fresh-only SQLite `user_version = 4`，5 张表 `bots / skills / conversations / creations / pending_attachments`；没有 `main_conversations` / `main_jobs` / `main_approvals` / `creation_drafts` / `channels`。`user_version !== 4` 的旧库（含 v3）一律拒绝、不读取、不迁移；旧 `studio.json` / `memory.json` 同样不读。WAL、`foreign_keys=ON`、`busy_timeout`；每集合 `ordinal`；`conversations.active` 持久化唯一当前指针；`pending_attachments` 一行 JSON 数组（附件带 `conversationId`，snapshot 只暴露当前对话的待用附件）。新库 seed 4 Bot / 14 Skill（6 默认方法 + 1 内置审稿「小红书发布合规与限流应对」+ 3 格式 + 4 生成）；现有 v4 库加载时由 `ensureXhsPublishGuardSkill` 幂等补齐缺失的内置审稿 Skill，同 ID 或同 slug 的用户 Skill 不被覆盖；该内置审稿 Skill 默认不绑定任何领域 Bot。
- **共享快照字段**：`StudioData = { roles, skills, creations, conversations, activeConversationId, pendingAttachments, executionCatalog?, artifacts? }`。`executionCatalog` / `artifacts` 只随 snapshot 运行时返回，不落 SQLite。没有 `mainBot`、`mainConversations`、`activeMainConversationId`、`creationDraft`、`jobs`、`approvals`、`channels`、`version`、`memories`。
- **字段形状**：`Conversation = { id, botId: string|null, title, titleEdited, sessionId, agentPreset: string|null, createdAt, updatedAt, lastActiveAt, archivedAt? }`；**没有持久化的 status 字段**。界面阶段由数据推导：任务卡有 `brief` 且未 `executedAt` =「待确认」，`executedAt` 且未 `completedAt` =「执行中」，`completedAt` =「已完成」；对话是否正在回复来自 DSH `session.running`（运行时）。`CreationRecord = { id, conversationId, idea, roleId, roleName, attachments, brief: TaskBrief|null, executedAt?, completedAt?, createdAt, updatedAt }`。`RoleProfile`（= 用户可见 Bot）仍保留内部旧名，字段 `id / name / description / instructions / skillIds / revision / updatedAt / execution / model`；`execution = { environmentId: 'dsh', agentId: string|null }`；`model: TextModelSelection|null`（null 跟随 DSH 默认）。`Skill` 与 `SkillVersion` 沿用 Agent Skills 标准。
- **动作共 24 个**：Bot / Skill：`role.save`、`role.delete`、`skill.publish`、`skill.rollback`、`skill.delete`、`skill.agentSave`、`skill.upload`、`skill.compare`、`skill.authoring.start`；对话：`conversation.create`、`conversation.select`、`conversation.bot.set`、`conversation.chat`、`conversation.rename`、`conversation.archive`、`conversation.restore`、`conversation.delete`；任务 / 附件：`brief.submit`、`creation.execute`、`execution.complete`、`attachment.add`、`attachment.remove`、`attachment.clear`；只读：`model.catalog`。`actionPayloadSchemas` 的键必须与此一一对应；`test/action-schemas.test.ts` 锁定全部 case。没有 `main.*`、`creation.start`、`creation.draft.save`、`main.approval.decide`、`attachment.list` / `attachment.get` 等旧动作。
- **Host 工具恰好 7 个**：`creator_studio_brief_save`、`creator_studio_execution_complete`、`creator_studio_skill_save`，以及 4 个媒体工具 `creator_studio_image_generate`、`creator_studio_video_generate`、`creator_studio_audio_generate`、`creator_studio_3d_generate`。它们只注册到雕龙阁自己的 Agent scope（`creator-studio-` sessionId 且 cwd = `<studioRoot>/sessions/<sessionId>`），插件 root 不注册；普通 DSH 会话不可见。没有主控 / 批准 / 执行 / 发布 / 记忆写入工具。
- **Skill 同步**：持久 Bot 会话每次新建或恢复时，`agent-session.ts` 在 preset 支持 DSH 原生 Skill 的前提下调用 `syncBotSkills(cwd, skills)`。`skill-mount.ts` 用 `.creator-studio/skills.json` 的 `{ version:1, signature, slugs }` 对 Bot 绑定的 stable Skill（slug + 文件路径 + 内容排序哈希）对账：signature 相同为 no-op；变化时删除新旧 slug 目录并重建绑定目录 `<cwd>/.dsh/skills/<slug>/`，再写 manifest；无绑定时清掉旧目录。非原生 preset 时 `buildBotConversationSystemPrompt` 内联 stable 全文。任何情况下都只使用 `role.skillIds` 的 stable 版本，未绑定生成 Skill 不挂载、不进 prompt。
- **UI 当前状态**：全局导航 **创作 / Bot / Skill**（默认创作）。创作页全宽全高：顶栏「创作 · Bot」——`.cs-createTop` 左 `h1 创作` + `.cs-createScope`（Bot 名或「选择 Bot」）+ 当前对话标题，右「新对话」「对话」「在 DSH 中打开」；唯一 composer（`.cs-chatComposer`）内有必选原生 `Select`（`.cs-botSelect`，`aria-label="选择 Bot"`）、附件、清空、发送；会话流末尾「任务与交付」任务卡含任务书预览 /「审阅并开始」；`Modal title="审阅任务书"` 内可编辑标题 / 正文并「开始创作」；`ArtifactPreviewModal` 预览图片 / Markdown / 文本并下载；`Drawer title="对话"` 有「进行中 / 已归档」`SegmentedControl`（`ariaLabel="对话状态"`）、inline 重命名、归档 / 恢复 / 删除 `IconButton`、删除 `ConfirmDialog`、footer MemOS Viewer 外链；若有 DSH 原生 `ask_user_question`，`BotQuestionDialog` 用当前 Bot 名标题的 `Modal` 呈现。**没有**「工作台」Drawer、主 Bot 模型位 / `MainModelPicker`、`MainQuestionDialog`、`MainApprovalList`、`MainJobList`、平台页，也没有 `creationDraft` UI。任务卡只在 `brief || executedAt` 后出现；任务书「审阅并开始」与「开始创作」是确认动作，不是第二个 composer。
- **自动化与验收状态**：见 [docs/TESTING.md](docs/TESTING.md) 的 v0.19.1 段（自动化 / 静态验证通过）；v0.19.1 已发布并完成真实窗口影响页复验（内置审稿 Skill 出现在 Skill 库 / 恢复的 Bot 绑定），v0.19.0 的官方包全链路验收保留为历史（9 张截图与 [v0190-manifest.json](docs/screenshots/v0190-manifest.json)）；当前影响页证据见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 与 [v0191-manifest.json](docs/screenshots/v0191-manifest.json)。`docs/screenshots/` 中 v0.19.0 及更早的截图 / manifest 为历史基线；未在真实窗口覆盖的边界（待回答弹窗、归档保护、多模型 / 附件 / 媒体 / MemOS 等）不得说成已手测。

## 产品能力与数据不变量

- **Bot**：`id / name / description / instructions / skillIds / model / revision / updatedAt / execution`。`execution = { environmentId: 'dsh', agentId: string | null }`；`role.save` 只接受 `dsh`。Bot 模型未配置时跟随 DSH 默认；Bot 的整条对话（聊天 / 任务书 / 执行）使用它的 preset、模型与推理等级；Skill 创作 / 迭代 / A/B 使用 DSH 默认。至少保留一个 Bot。模型目录 / 凭据来自 DSH，不在 Studio 存密钥。Bot 仍被任一对话引用时不能删除。
- **Skill**：符合 [Agent Skills 开放标准](https://agentskills.io/specification)。根 `SKILL.md`（YAML frontmatter 的 `name` / `description` + 非空 Markdown），可带 UTF-8 文本 `references/`、`scripts/`、`assets/`；Host 校验 32 文件 / 单文件 64,000 字符 / 全目录 256,000 字符、slug 1–64 小写规则与 `name` 一致。UI 只读展示整个文件夹。双通道：作者会话经 `creator_studio_skill_save` 写草稿；上传 ZIP / 文件夹校验后直接 stable。发布 / 回滚由用户点击；A/B 不写回。四个内置生成 Skill（image / video / audio / 3d）来自 `src/builtin-skills/`，由 `pnpm sync:builtin-skills` 生成 `src/host/generation-skill-files.generated.ts`，不要手改 generated 文件。v0.19.1 把原用户自建审稿 Skill「小红书发布合规与限流应对」（ID `skill_3a0a08e6cb26`、slug `xhs-publish-guard`、4 文件 / 7896 字符）内置到 `src/host/xhs-publish-guard.ts`，随种子提供并在旧 v4 库加载时幂等补齐；同 ID / 同 slug 的现有用户版本优先、不覆盖。它是可选审稿 Skill，默认不绑定；所有内置生成 Skill 与审稿 Skill 都只有 `role.skillIds` 实际绑定时才进入会话；不得无条件注入或挂载。仍被 Bot 绑定的 Skill 不能删除。
- **附件**：DSH `attachments` 服务保存与准入；PNG / JPEG / WebP / GIF 用 image block，其余文件用 file block 只读路径。Studio 只保存元数据与 DSH 引用（`CreationAttachment`，`conversationId` 标记待用归属）。未发送的待用附件按对话隔离，每个对话最多 8 个、单文件 20 MB；snapshot 的 `pendingAttachments` 只暴露 active 对话的。发送时 `chooseAttachments` 只接受属于该对话的 id，并从未发送列表移除；首条消息把所选用附件写进 `creation.attachments`，之后的消息附件随 DSH 消息进入同一会话。服务缺失报 `ATTACHMENTS_UNAVAILABLE`，不绕过。
- **任务书**：`TaskBrief = { title, content, submittedAt }`；`brief.submit` 只由 `creator_studio_brief_save` 工具经调用会话触发（`sessionId` 必填），只在该 session 属于未归档对话且有 creation 时可写；写 `<studioRoot>/briefs/<creationId>.md`，格式 `# 标题` + 空行 + 正文。已 `executedAt` 后拒绝重写。`creation.execute` 只由页面「开始创作」触发（`creationId` + 可编辑的 `title` / `content`，都必填）；要求对话未归档、未执行、已有 session，会重写 brief 文件、恢复同一 session、发送 `[用户已确认任务书，开始执行]` 执行 prompt，写 `executedAt`。`execution.complete` 仅通过 `creator_studio_execution_complete` 工具（`sessionId`）调用；要求该 session 的 creation 已执行、对话未归档；幂等写 `completedAt`。
- **交付文件**：`deliverables` 为相对当前会话工作目录的路径数组（≤80 项、≤500 字符、必须是会话目录内实际存在的常规文件）；Host 写 `<sessionDir>/.creator-studio/deliverables.json`，不写 Studio DB。`StudioEngine.view()` 只为**未归档且已 executed + completed** 的 creation 生成运行时 `artifacts[creationId]`（最多 80 项；kind image / markdown / text / other；source declared / discovered；无清单才从 `images/` / `outputs/` / `exports/` / `deliverables/` 限深整理）。文件字节只在同源 `GET /creator-studio/api/artifact?creationId&path[&download=1]` 读取：必须在已索引清单内、realpath 不能越出会话目录；图片 inline、文本 `text/plain; charset=utf-8` + CSP、其他 / 下载 attachment + nosniff + no-store；不得提供通用文件浏览器。归档后不展示 artifacts；删除对话不删文件。
- **唯一写路径**：所有 Studio 状态只通过 `StudioEngine.dispatch`；内存 clone → 校验 / 应用 → SQLite 单事务写入 → 成功才替换快照；snapshot 返回独立副本。不得绕开 engine 直接写 `studio.db`；不读 / 写旧 JSON。
- **原生会话**：`src/host/agent-session.ts` 使用真实 DSH `agents.create`、`agents.resume`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup` 与 `source.kind='creator-studio'`；不建第二套 Agent loop。`launchConversation` 是新会话 / 恢复会话的唯一入口：新会话带 Bot 的系统上下文、greeting 与附件；恢复时重新 `syncBotSkills`、按当前 Bot route 选择模型（不会重建旧 session 的已发消息）。恢复失败（`SESSION_RESUME_FAILED`）才会以新 session 继续并保留原 creation / 标题（首条文本作为 greeting）。`conversation.sessionId` 指向最新会话。
- **Prompt**：`src/host/session-prompt.ts` 的 `buildBotConversationSystemPrompt`（Bot 身份、绑定 Skill、聊天 / 任务书 / 执行 / 完成 / 完成后继续的规则）、`buildBotExecutionPrompt`（`[用户已确认任务书，开始执行]` + `briefFile` 的绝对路径 + 读后执行 / 完成工具 / deliverables）、`buildSkillAuthoringSystemPrompt` / `buildSkillAuthoringPrompt`。不要把旧主 Bot / 派发 / 审批 / `main.*` 约束写回来。
- **不含旧主线**：不恢复旧 project / workflow / run / review / approve / export / media / assets / template / 全局配置页 / 自研记忆 / 平台 / 主 Bot / 工作台 / 审批卡。四个媒体工具从 DSH 模型目录与 DSH credentials 解析 Ark 模型与 key，视频 / 3D 走官方异步任务，产物在会话 `outputs/`。不要声称未真实验证的能力已通过。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围真实回归。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建 tarball 在真实 DSH 窗口操作受影响功能并记录证据。真实模型 / Agent 调用会产生费用，记录 provider / model / 范围与未验证项。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`。feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
5. **数据终态不做兼容迁移。** 升业务结构时同步 `src/shared/types.ts`、`schemas.ts`、`schema.ts`、seed、fixtures、文档、设计契约与测试。当前数据是 SQLite `user_version=4`（5 张表），仅新库 + seed；旧 `studio.json` / `memory.json` 与 v3 及更早的 `studio.db` 一律不读取、不迁移。测试 / benchmark 用 `mkdtemp`。不要把真实数据 / `.releases/` / `coverage/` 提交。

## 设计与页面验收（强制）

- 设计规范是根目录 [DESIGN.md](DESIGN.md)；组件与控件的复用 API / 变体 / Radix 约定见 [docs/COMPONENTS.md](docs/COMPONENTS.md)；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这三份文件。
- **组件复用门禁**：页面新增 / 修改通用按钮、输入、字段、分段切换、提示条、空态、卡片、弹窗时，必须使用 kit 或先扩展 kit，不得在页面复制原子类。扩展时更新 `docs/COMPONENTS.md`、`test/client-ui-kit.test.tsx` 与 `test/ui-kit-contract.test.ts`；`pages-create.tsx` / `pages-studio.tsx` 不得出现 `.cs-btn`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-iconButton`、`.cs-inlineNotice`、`.cs-empty` 等原子类，也不得直接写裸的 `input / textarea / select`（唯一例外是 Skill 多选卡的 `type="checkbox"`；composer 的 Bot 选择器用 kit 的 `Select`，底层仍是原生 `<select>`）。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成；每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性与能力边界文案，在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- 全局生效：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次；页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与截图。截图只保留雕龙阁区域，不得包含 DSH 侧栏私人会话名、账号或其他产品内容。
- **当前截图契约（v0.19.1）**：当前影响页真实窗口视觉证据是 [v0191-manifest.json](docs/screenshots/v0191-manifest.json)；[v0190-manifest.json](docs/screenshots/v0190-manifest.json) 的 9 张 2193×1557 PNG（标注 `official-v0.19.0` 的 4 张来自官方安装包，`candidate-v0.19.0-same-commit` 的 5 张来自同提交候选包）保留为 v0.19.0 全链路历史证据；逐页判定与未验证边界见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。`v0181-manifest.json` / `v017*` / `v016*` / `v015*` 等旧 manifest 与截图只作为 **≤v0.18 的历史证据**保留，不得称为当前页面视觉基线；旧 manifest 的哈希事实不要改。`test/design-contract.test.ts` 的静态契约（版本、Bot 直聊文案、v4 五表、工具 / 动作、UI 结构、旧专页删除）仍必须通过。后续可见改动要更新截图、manifest 与 UI-ACCEPTANCE。
- 插件详情元数据 `locale/*.json` 的 `meta.detail` 必须指向真实存在、随包发布的本地化文档（当前 `docs/DETAIL.md` / `docs/DETAIL.zh.md` + `docs/preview.svg`），由 `test/plugin-detail.test.ts` 守护；DETAIL 是单行 `![alt](preview.svg)` 图片文档，alt ≥ 8 字符。`docs/MAIN-BOT.md` 与 `docs/MULTI-TASK.md` 已删除，不要重新添加或恢复指向它们的当前链接。

## 常用命令

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（含 design-contract）
pnpm design:check       # vitest run test/design-contract.test.ts
pnpm eval:promptfoo     # 6 离线 golden / 44 assertions（v0.19）
pnpm bench              # 本地性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + eval:promptfoo + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 干净 worktree 打 tarball
```

不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。门槛仍是 lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。最新实测见 [docs/TESTING.md](docs/TESTING.md)（v0.19 自动化通过；真实窗口验收通过，未覆盖边界见 UI-ACCEPTANCE）。

## 目录（当前）

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口；只为雕龙阁自己的 Agent scope 注册 7 个会话级工具（任务书保存 + 执行完成 + Skill 保存 + 4 媒体），并注册 HTTP 路由；插件 root 不注册工具 |
| `src/shared/types.ts` | 领域类型：Bot（`RoleProfile`）、Skill、`CreationAttachment`、`TaskBrief`、`CreationRecord`、`Conversation`、`StudioData`、`TextModelSelection`；没有 MainConversation / MainJob / MainApproval / CreationDraft / MainBot |
| `src/shared/schemas.ts` / `action-schemas.ts` | Zod domain / 持久化 schema 与 24 个 action payload 的 loose shape schema；`studioDataSchema` 校验 conversation / creation 归属、唯一性、active 未归档等 |
| `src/host/db/schema.ts` / `studio-db.ts` | SQLite + Drizzle 5 表终态 schema（`user_version = 4`：bots / skills / conversations / creations / pending_attachments）/ StudioDatabase 单事务读写、fresh-only 初始化 |
| `src/host/studio.ts` | StudioEngine：seed、校验、全部业务动作（conversation / creation / brief / attachment / role / skill）、运行时 artifacts 索引与 artifactFileInfo、`close()` |
| `src/host/xhs-publish-guard.ts` | v0.19.1 内置审稿 Skill「小红书发布合规与限流应对」的固定 4 文件内容与构造器（原用户自建内容逐字节保留） |
| `src/host/agent-session.ts` | DSH 原生会话桥：`launchConversation`（新建 / 恢复 / 恢复失败替换）、`followup`、Skill 同步、Skill 作者会话与 A/B；`onAgent` 幂等补注册本会话工具 |
| `src/host/skill-mount.ts` | stable Skill 挂载 `mountBotSkills` 与持久会话同步 `syncBotSkills`（`.creator-studio/skills.json` manifest signature；no-op / 清理旧目录 / 重建） |
| `src/host/session-prompt.ts` | `buildBotConversationSystemPrompt` / `buildBotExecutionPrompt` / Skill 作者 prompt；同一 Bot 会话的聊天、任务书、执行规则；没有主 Bot prompt |
| `src/host/brief-tool.ts` / `skill-tool.ts` / `execution-tool.ts` / `media-tools.ts` | 3 个写回工具 + 4 个 DSH 原生媒体工具；`execution.complete` / `brief.submit` 的会话归属与参数校验；`deliverables` 路径清单 |
| `src/host/artifacts.ts` / `src/client/artifacts.ts` | 交付清单读写（`.creator-studio/deliverables.json`）、路径规范化 / realpath、分类、旧任务扫描；同源 artifact URL 构造 |
| `src/host/server.ts` | `/creator-studio/api` 的 `/snapshot`、`/action`、`/artifact`（已索引交付文件的同源预览 / 下载）；Zod envelope 校验 |
| `src/client/pages-create.tsx` | 创作页：全宽全高对话、composer（Bot 选择器 / 附件 / 清空 / 发送）、`BotQuestionDialog`、`ConversationTaskPanel` / `ConversationTaskCard`、`TaskBriefPreviewModal`、审阅、`ArtifactPreviewModal`、对话 `Drawer` 与重命名 / 归档 / 恢复 / 删除确认；不含 `MainModelPicker` / `MainQuestionDialog` / 工作台 |
| `src/client/chat-messages.ts` | DSH 原生会话事件 → 消息投影（`chatMessages`），保留角色、正文、附件与「加载更早」；没有 `buildMainComposerMessage` |
| `src/client/pages-studio.tsx` | Bot / Skill 管理：Bot 编辑（名称 / 简介 / 设定 / Agent / 模型服务 / 模型 / 推理等级 / Skill 多选），Skill 库搜索 / 分类 / 上传 / 发布 / 回滚 / 删除 / A/B 文件差异与运行对比 |
| `src/client/ui-kit.tsx` / `styles.ts` | UI kit 唯一组件源（Radix Dialog / AlertDialog / Switch / Drawer；原生 Select；v0.13.1 MultiSelect 通用；`Markdown` 安全渲染；`ButtonLink`；`ErrorBoundary` 等）/ 暖纸墨绿 token 与 CSS（v0.19 层加 `.cs-bot*`、`.cs-chatComposer` 轨道等） |
| `src/client/markdown.ts` | 无依赖安全 Markdown parser：typed AST + `safeMarkdownUrl`；只允许显式 http(s) / mailto；图片只转链接 |
| `src/client/factory.tsx` | 应用壳、三项导航、`chatAccess.retainSession`、快照 action / toast / busy 队列、错误边界；不再有历史 MainPage / pages-main 引用 |
| `src/client/pages-main.tsx` / `src/host/main-tools.ts` | **已删除，不要恢复**（由 v0.19 设计契约测试断言不存在） |
| `evals/promptfoo/` / `scripts/eval-promptfoo.ts` | v0.19 离线 golden：6 cases / 44 assertions（工具面、Prompt 核心约束、同会话确认执行完成、未选 Bot 拒绝、Skill 校验）；无网络 / 无付费模型 |
| `test/` | Vitest：**39 files / 351 tests 全通过**（`pnpm verify` exit 0，2026-12-26 20:42，含 `design-contract.test.ts` 6 用例；coverage statements 96.89% / branches 90.06% / functions 98.21% / lines 98.69%；详见 [docs/TESTING.md](docs/TESTING.md)）。含新增 `xhs-publish-guard-skill.test.ts`（5 个用例），以及 `conversations.test.ts`、`client-create-chat.test.tsx`、`client-chat-messages.test.ts`、`client-artifacts-entry.test.ts`、`skill-mount.test.ts` / `agent-session.test.ts` / `studio.test.ts` / `studio-db.test.ts` / `schemas.test.ts` 等 |
| `docs/` | 当前：USAGE / PRODUCT / IMPLEMENTATION / DEVELOPMENT / COMPONENTS / TESTING / UI-ACCEPTANCE / DETAIL*.md；历史：UX-REVIEW.md（v0.6 复盘）；`docs/MAIN-BOT.md` 与 `docs/MULTI-TASK.md` **已删除** |
| `docs/screenshots/` | 当前 v0.19.1：[v0191-manifest.json](docs/screenshots/v0191-manifest.json)；v0.19.0：9 张 `v0190-*.png` + `v0190-manifest.json`（全链路历史证据）；≤v0.18 的旧 manifest 与截图仅历史，不得把旧图当当前证据 |
| `locale/*.json` / `docs/DETAIL*.md` | 插件详情元数据：名称 / 描述 / tagline / 本地化详情；v0.19 描述必须写 Bot 直聊，不含主 Bot / 子 Bot / 平台 / 0.18.1 |

## 架构不变量与修改指引

1. 状态只通过 `StudioEngine.dispatch` 改变；snapshot 返回独立副本；dispatch 串行，clone 后应用，事务成功才提交，失败不污染状态。`model.catalog` 等只读动作不写入 DB。不要直接写 `studio.db`。
2. Host 是校验最终关口；Zod 先管形状，`applyAction` 管领域规则与错误码。HTTP 非法 envelope → 400 `INVALID_ACTION`；动作 payload 形状错 → `VALIDATION_ERROR`；领域状态错保持 `NOT_FOUND / INVALID_STATE / FORBIDDEN / CORRUPT_STATE / IO_ERROR`。
3. **对话 / 任务生命周期**：`conversation.chat` 首次 → 创建 DSH session 与唯一 creation；`brief.submit` 可多次覆盖直到 `executedAt`；`creation.execute` 仅一次（必须已 brief、未 executed、对话未归档、已有 session）；`execution.complete` 幂等写 `completedAt`；执行后继续修改一律 `conversation.chat` 复用同一 session。不要把旧 `creation.start` / `creation.reopen` / `main.task.*` / job / approval 状态机带回来。
4. **归档 / 删除 / Bot 删除保护**：Host 必须保持当前规则（有待确认任务书或执行中创作拒绝归档；已启动且未归档拒绝删除；删除只删 conversation + creation + 该对话 pending attachments；仍被对话引用的 Bot 拒绝删除；最后一个 Bot 拒绝删除）。UI 的禁用 / 解释只是补充，不是唯一防线。
5. **工具面**：恰好 7 个（`createSkillSaveTool`、`createBriefSaveTool`、`createExecutionCompleteTool`、`...createMediaTools`）；`test/host-plugin.test.ts` / `test/agent-tools.test.ts` / `test/design-contract.test.ts` 锁定。只在 own Agent scope 注册，通过 `agent/created` 与 `onAgent` 新建 / 恢复 / 复用幂等补注册；root 不注册；内部消息 `source.kind='creator-studio'`，不改普通用户的 `'user'`。不要为工具再加主控 / 批准 / 记忆入口。
6. **数据结构**：同步 `types.ts`、`schemas.ts`、`db/schema.ts`、`studio-db.ts`、seed、fixtures、文档、设计契约与测试；不写旧 JSON / 旧库迁移或兼容分支。新 action 必须在 `action-schemas.ts` 有 schema，并补 `test/action-schemas.test.ts` + Host 生命周期 / UI 失败路径。`user_version` 只能是 4；5 张表名不得改；`creations.conversation_id` 保持 UNIQUE。
7. **会话与 prompt**：`session-prompt.ts` 与 `agent-session.ts` 的 durable user message 是完整上下文；不在 Studio 进程内建 Agent loop。`launchConversation` 必须每次都按当前 Bot route / preset / stable Skills 装配；`syncBotSkills` 在新建 / 恢复时对账，manifest signature 相同不得抖动目录。执行 prompt 只给 brief 文件路径与完成 / deliverables 指引，不重复任务书全文。
8. **Skill 装配**：只用 `role.skillIds` 的 stable 版本（`stableSkillFiles`）；未绑定生成 Skill 不挂载、不写进 prompt；绑定变化时旧目录必须清理；无绑定也要清掉旧目录（sync 传空数组）。预设不支持原生 Skill 时用内联 stable 全文。不要恢复无条件内置生成 Skill 注入。
9. **Promptfoo**：改 Bot 会话 prompt / 执行 prompt / 工具面 / 对话或任务生命周期时同步 `evals/promptfoo/golden.json`、`oracle.ts` 与断言；`pnpm eval:promptfoo` 必须 6/6（44 assertions）。普通 CI 不调付费模型。
10. **视觉 / 可访问性**：token 集中在 `styles.ts .cs-shell`；标题衬线，正文 UI 字体；Switch 用 Radix switch，Dialog / AlertDialog / Drawer 交 Radix 焦点管理；**Select 原生**（composer Bot 选择器也必须是原生 select，便于既有约束 / 测试）；仅图标按钮必有 `aria-label` + `title`；focus 环与 `prefers-reduced-motion` 不可移除。`--cs-chat-rail: 960px` / `--cs-chat-scrollbar: 15px` 与 composer / 任务卡 / 助手消息对齐是 v0.19 设计契约的一部分。
11. **交互可靠性（v0.10.1 起，不可回退）**：客户端 bundle 必须 external 宿主共享 `react` / `react-dom` / `react/jsx-runtime`，由宿主 React 创建插件（不得把第二份 React 打进 `dist/client.js`）；异步动作有超时 / 错误反馈 / 忙碌锁 / 重复点击防护；页面与壳层有可重试 `ErrorBoundary`；Modal / ConfirmDialog 在 busy 时阻断关闭；失败不得误关确认框或清空旧 snapshot。新增交互补 `test/client-resilience.test.tsx` 风格回归。
12. **插件生命周期（v0.17.1）**：`src/index.ts` 必须通过 `ctx.effect` 为 `StudioEngine` 注册 `close()` 清理；`close()` 幂等、同步关闭 SQLite 并拒绝关闭后的公开调用；`StudioDatabase` 构造失败与 `StudioEngine.load` 失败必须关闭连接。不得留给 finalizer 或依赖 DSH 重启回收。
13. **交付预览（延续）**：带文字的「下载文件」必须用共享 `ButtonLink` + `.cs-artifactPreviewDownload`（标准 `.cs-btn`、`flex: 0 0 auto`），不得复用 30px 图标链接 `.cs-artifactDownload`；预览弹窗 footer 用 `.cs-modalFoot` 的 flex / 右对齐 / 8px gap / `flex-wrap: wrap`，不得改绝对定位或固定宽度。图片只加载同源 `/artifact`，文本预览要 CSP，路径必须重新 realpath 校验。
14. 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据 / 密钥。

## 何时必须说“未实现”

跨执行环境派发（Claude Code / Codex）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX 为稿件、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。长期记忆的抽取 / 召回质量、真实费用与时长以 MemOS 插件和当次原生会话为准；v0.19.1 已于 2026-12-26 发布并完成真实窗口影响页复验，v0.19.0 全链路验收保留为历史；但 `BotQuestionDialog`、归档保护 / 回复中禁用、附件 / 媒体 / 多模型 / MemOS 联动等仍未在真实窗口手测（边界见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)），不要把自动化通过说成这些项已手测，也不要把未验证的模型 / 平台 / 设备说成已通过。

## 历史记录（≤v0.18，仅存档，不再指导当前实现）

> 以下架构在 v0.19.0 已被整体替换。保留仅为追溯与避免误恢复；**不要按下列旧约束实现或测试当前版本。** 详细历史事实见 [docs/TESTING.md](docs/TESTING.md)「历史验证记录（≤v0.18）」与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 旧章节；旧截图 manifest 在 `docs/screenshots/`。

- **v0.10.0–v0.18.x**：主 Bot 总控（独立持久 DSH 会话）通过 15 个工具派发任务书 / 执行 / Skill，主 Bot 确认卡按内容摘要批准；`main.chat`、`main.task.start` / `revise`、`main.approval.decide`、`main.model.save` 等动作；`mainConversations` + `activeMainConversationId` + `main_jobs` + `main_approvals` + `creation_drafts`；SQLite 曾为 v2 / v3、7 张表；v0.13 全宽全高主 Bot 会话、工作台 Drawer、主 Bot 模型位 `MainModelPicker`、`MainQuestionDialog`、任务与交付卡；v0.14 多对话 Drawer；v0.15 Bot 表单 / Skill 库；v0.16 Skill A/B 文件差异；v0.17 执行中 `main.task.revise` + `steer`、绑定-only Skill、关闭 DB、预览 footer；v0.18 删除平台、可选格式 Skill。
- 以上模块 / 类型 / 动作 / 表 / 组件（`main-tools.ts`、`pages-main.tsx`、`main-chat.ts`、`MainConversation`、`MainJob`、`MainApproval`、`CreationDraft`、`MainBot`、`MainModelPicker`、`MainQuestionDialog`、`MainApprovalList`、`MainJobList`、`.cs-model*` 等）**已删除，不要恢复**。v0.13.5 起 15 工具隔离 / `creator-studio` source 的边界仍以 7 工具形式延续；v0.17.1 的关闭数据库、v0.10.1 的 React external 与交互可靠性、v0.17.3 的预览 footer 约束仍适用于当前。

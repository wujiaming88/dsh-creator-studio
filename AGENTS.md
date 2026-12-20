# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

本文件面向在此仓库中工作的编码 Agent 与贡献者。产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，统一称 **Bot**（协同创作的领域助手），不要再用「岗位」或把人设化的「主理人」当作用户可见概念。数据模型的内部兼容命名仍为 `RoleProfile / roleId / roles`，不要把这些标识符暴露给用户；旧备份 / 历史截图中的过时文案不属于当前界面。

**v0.10.0 新增主 Bot 总控**：侧栏第一项与默认页是「主 Bot」，独立持久 DSH 原生会话只负责总控对话与派发，所有执行在领域 Bot 会话。主 Bot 页面显示待确认卡、任务、记忆与模型设置；确认只能由用户点击，批准执行 / 发布前按内容摘要校验，旧稿使旧卡 superseded。主对话可派发内容任务（任务书→确认→执行）、Skill 新建 / 迭代 / A-B / 发布申请与本地记忆（preference / decision / fact；候选不进入召回；active + enabled + 未替代才可召回；来源、替代链、置顶、暂停、导入导出）。完整方案与动作表见 [docs/MAIN-BOT.md](docs/MAIN-BOT.md)。

产品中文名是 **雕龙阁**，英文名仍为 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要跟着改。用户可见的频道概念称 **平台**（内部 `ChannelPack / channels` 字段保持兼容）。

## 当前产品（v0.10.0 / 数据 v9）

v0.3 把产品收敛为 **DSH 原生会话的创作启动器 + Bot / Skill / 平台管理**，v0.4 做界面减法，v0.5.0 做「创作全生命周期升级」；v0.6.0 做 **UX/UI 全局改版**（暖纸与墨绿设计系统、互斥的待确认 / 新创作视图、可见的 `Bot` / `平台` 控件标签、浅纸弹窗、逐页真实截图与 manifest）。v0.6.1 把控件固化为可复用 **UI kit**（`src/client/ui-kit.tsx`，规范见 [docs/COMPONENTS.md](docs/COMPONENTS.md)）。v0.6.2 重写任务书生成 prompt。v0.7.0 把 Bot 绑定的 stable Skill 挂载为 DSH 原生 project Skills；v0.7.1 补全验证记录。**v0.8.0** 新增任务书落盘、执行完成工具、四个内置生成 Skill 与四个 DSH 原生媒体工具，数据 v7、界面与动作不变。**v0.9.0** 把模型与推理等级配置从全局移入每个 Bot：① `RoleProfile.model` 为 `{ provider, model, label, reasoningEffort?, reasoningLabel? } | null`（null = 跟随 DSH 默认）；② Bot 编辑弹窗新增「Bot 模型服务」「Bot 模型」「Bot 推理等级」，目录来自 `model.catalog`，切换模型重置推理等级；Bot 卡片显示摘要；③ 任务书 / 执行会话传当前 Bot 的 route，Skill 创作 / 迭代 / A/B 走 DSH 默认；④ 删除全局「配置」页、`settings.textModel`、`model.text.save` 与 `MODEL_NOT_CONFIGURED` 门禁；⑤ 数据升为 v8，并对真实 v7 做一次性自动升级：旧 `settings.textModel` 复制到每个 Bot 的 `model`，旧全局无模型则全部为 `model: null`，写回 v8，原数据保留。**v0.9.1** 修复真实会话的默认模型解析：Bot `model:null` 与 Skill 创作 / 迭代 / A/B 在启动时读取 DSH `agentDefaultModel.currentSelection()`，并显式传 provider / model / 可选 reasoningEffort；界面、数据 v8 与 v7→v8 迁移不变。**v0.9.2** 修复 DSH 插件详情页的详情元数据：`locale/en.json` / `locale/zh.json` 的 `meta.detail` 指向随包发布且真实存在的单图文档 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 与共享预览 `docs/preview.svg`，并新增 `test/plugin-detail.test.ts` 防回归；界面、数据与运行时行为不变。v0.8.0 不搬运独立 Python CLI、`SEEDREAM_API_KEY` / `SEEDANCE_API_KEY` 或自建密钥脚本，也不恢复旧内容库 / 工作流 / 独立媒体库。完整审计与取舍见 `docs/UX-REVIEW.md`、`DESIGN.md`、`docs/IMPLEMENTATION.md`。产品能力如下：

1. **Bot**：协同创作的领域助手（`name / description / instructions / skillIds / model / execution`）。在 Bot 页设定领域、协作方式、模型与推理等级、绑定 Skill；编辑弹窗的 Skill 选择器显示每个方法的说明、分类、`vN stable`、stable 文件数与 `草稿待发布`。每次创作选一个 Bot，与它在一条 DSH 原生会话里协作。绑定 stable Skill 与四个始终可用的生成 Skill 会在任务书 / 执行会话挂载为 DSH 原生 Skill；执行会话在 preset 不支持原生 Skill 时仍读 cwd 的 `.dsh/skills/<slug>/SKILL.md`，只有挂载失败才回退全文注入。
2. **Skill**：符合 [Agent Skills 开放标准](https://agentskills.io/specification) 的可复用方法文件夹。每个 Skill 以 `<slug>/SKILL.md` 为必需入口（YAML frontmatter + Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等相对路径的 UTF-8 文本资源；UI 只读展示**整个文件夹**，没有名称 / 正文编辑表单。初始数据含 6 个写作 / 核实 Skill 与 4 个生成 Skill（图像 / 视频 / 音频 / 3D，源在 `src/builtin-skills/`，打包前由 `pnpm sync:builtin-skills` 生成 `src/host/generation-skill-files.generated.ts`；**不要手改 generated 文件**）；已有 v7 数据加载时按 id / slug 去重补齐四个内置，slug 被用户占用时保留用户 Skill。双通道写入：
   - **Agent**：新建 / 迭代在原生 DSH 会话里完成，经全局工具 `creator_studio_skill_save` 提交完整 `files: [{path, content}]` 并调 `skill.agentSave` 写草稿；发布 / 回滚仍由用户点击。
   - **上传**：`上传 Skill` 接受 ZIP 或文件夹（根级 `SKILL.md`，或单一顶层文件夹自动剥前缀）；经 `prepareUploadedSkillFolder` + Agent Skills 统一校验。新 slug 立即 stable v1 可用（名称默认 slug、分类「上传」）；已有 slug 直接追加 stable 版本（相同 stable 返回 updated:false），无需发布步骤；校验失败不改状态。客户端 ZIP 上限：3 MB / 40 条目 / 单条 512 KB / 总解压 2 MB，Host 仍为权威校验。仍保留 A/B、发布、回滚与删除保护。
3. **平台**：`「平台」` tab 维护平台规则（内部 `ChannelPack`：name / platform / format / context 等）；`context` 是纯自然语言并进入任务书与执行会话的平台上下文，不做数字长度校验。至少保留一个平台。模型设置不在平台页，而在 Bot 编辑弹窗内。
4. **Bot 模型与推理等级**：每个 Bot 的 `model` 可选 DSH 目录里的模型服务、模型与推理等级；凭据由 DSH 管理。任务书 `startBrief` 与执行 `startExecution` 传当前 Bot 的 `{ provider, model, reasoningEffort? }`（`reasoningEffort` 仅在显式选等级时传）。`model: null` 或未配置时，以及 Skill 创作 / 迭代与 A/B，启动前从 Host 的 `agentDefaultModel.currentSelection()` 读取 DSH 当前默认 `{ provider, model, reasoningEffort? }` 并显式传入 `agents.create` 的 `agentOptions`（A/B 另带 `maxTokens`）；不在 Studio 数据中另存默认模型，每次启动读取当前值。DSH 未提供 `agentDefaultModel` 或默认配置缺失时报 `MODEL_UNAVAILABLE`，不创建空模型会话；Skill A/B 的 `agentSessions.run` 在调用层不传显式 route，由 bridge 解析默认。`model.catalog` 返回 DSH 目录（含 reasoning efforts / defaultEffort）；`role.save` 的 `model` 支持省略保留原值 / null 清空 / 对象设置，并校验 provider / model 非空与 `reasoningEffort` 字符串（≤80）。没有 Agent Session bridge 报 `MODEL_UNAVAILABLE`；Agent Session 错误保留其 code；其他映射为 `MODEL_ERROR`。不静默回退到本地模板或一次性 LLM。全局「配置」页 / `model.text.save` / `MODEL_NOT_CONFIGURED` 已移除。媒体生成另由 DSH 模型目录里已配置的 Ark 生成模型 + DSH credentials 提供，不在 Bot 设置或 Studio 数据中另存密钥。
5. **创作全生命周期**：写想法 + 选 Bot / 平台 + 上传附件 → 可显式「保存草稿」/「清空」→「生成任务书」启动任务书会话 → 待确认（可改标题 / 正文或让 Agent 修改）→「开始创作」启动执行会话 → 进行中 → 可手动或由执行完成工具标记「已完成」→ 可重新打开 / 归档 / 恢复 / 复用为新创作；已归档记录可删除本地入口（需确认）。**两段式授权不变**：Agent 只能保存任务书草稿，`creation.execute` 只能由用户确认后触发；`brief.submit` 在已有执行会话后拒绝，`creation.execute` 对同一 creation 只允许一次。确认后的任务书写入 `<root>/briefs/<creationId>.md`；执行首条消息只给路径与短指令（详见第 7 条）。完成后仍可在原 DSH 执行会话继续聊；Studio 不保存最终稿件、不做审稿 / 确认成稿 / 导出 / 内容库或独立媒体库；生成产物只在会话 cwd 的 `outputs/`。
6. **附件**：创作时可上传图片或文件；每次创作最多 8 个、单文件 ≤20 MB（本插件限制）。PNG / JPEG / WebP / GIF 走 DSH `attachments.saveImage` → image block；其他文件走 `saveFile` → file attachment block（模型按只读路径读取）。首条任务书与执行 user message 都带同一组附件引用；`admitPromptContent` 负责 DSH 准入。Studio 只在 `studio.json` 保存元数据与 DSH 引用，不保存二进制；删除草稿 / 附件 / 记录不删除 DSH 附件存储。无 attachments 服务时上传 / 带附件启动报 `ATTACHMENTS_UNAVAILABLE`，不绕过 DSH 自建存储。

- **数据当前为 v9**（`StudioData.version = 9`）：在 v8 的 Bot `model`、Skill、平台、创作、草稿与附件上新增 `mainBot: MainBotState | null`、`jobs: MainJob[]`、`approvals: MainApproval[]`；记忆条目在独立 `memory.json`（`MemoryEntry`，带 `enabled`、`formedBy`、`supersedes`、`supersededBy`、来源会话/任务 id）。`load()` 只自动升级 **v8→v9**：保留 Bot / Skill / 平台 / 记录并补齐运行字段，迁移前不覆盖原始备份；v7 及更早、缺少当前字段或损坏 JSON 被拒绝并报 `CORRUPT_STATE`；不保留长期旧版写回路径。
- **写路径**：所有 Studio 状态只通过 `StudioEngine.dispatch` 改变；快照返回独立副本、dispatch 串行、写盘成功后才提交。Agent 工具：`creator_studio_brief_save` → `brief.submit`（同时写 `briefs/<id>.md`）、`creator_studio_skill_save` → `skill.agentSave`、`creator_studio_execution_complete` → `execution.complete`（仅执行会话，幂等）、四个 `creator_studio_*_generate` 媒体工具（写当前会话 `outputs/`，不改 Studio 状态）。主 Bot 另有 12 个全局工具（`creator_studio_main_snapshot`、main_* 7 个、memory_* 4 个）：只接受当前 `mainBot.sessionId` 调用，派发写入同一 Host；主 Bot 没有批准 / 执行 / 发布工具，`main.approval.decide` 只能由页面或 HTTP 用户操作触发。全部全局工具通过 Host `tools` 服务注册，不依赖 scoped setup。
- **原生会话**：`src/host/agent-session.ts` 使用真实 DSH `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup`，A/B 对比用 `whenIdle` + session log 收 usage；任务书 / 执行 / Skill 作者化用 `launchNative` 启动后持有 handle 不 dispose（会话必须持续可聊）。任务书会话首条仍带任务书上下文；执行会话首条是短 durable message（`briefFile` 路径 + 完成工具 + Skill / 附件提示），完整任务书在 `<root>/briefs/<creationId>.md`，保证 resume / 重启后仍可读；Skill 另有 `<cwd>/.dsh/skills/<slug>/` 的 stable 快照文件，DSH filesystem provider 可在 resume 后重新发现。systemPrompt.section 只随 live agentCtx 存在，不承载完整上下文。附件以 followup content 的 image / file blocks 进入首条消息，文本 prompt 也说明「本次附件」；仅文本无附件时不调用准入。
- **无旧主线（v0.8.0 更新）**：不要恢复旧 project / workflow / run / review / approve / export / media / assets / template 模型或接口，也不要新建独立媒体库；v0.8.0 的生成能力只通过内置生成 Skill + DSH 原生媒体工具，产物保存在会话 cwd 的 `outputs/`。`src/host/llm.ts` 只负责读取 DSH 模型目录；`src/host/execution.ts` 只读取 Agent Preset 目录；`src/host/media-tools.ts` 不再自建模型表 / 密钥表，而是使用 DSH 模型目录与 DSH credentials。
- **Bot** 字段为 `id, name, description, instructions, skillIds, model, revision, updatedAt, execution`；`execution = { environmentId: 'dsh', agentId: string | null }`（目前只支持 DSH；null = 默认 Agent）。颜色 / 首字由 name 派生；至少保留一个 Bot。
- **Skill 数据**：`id, slug, name, description, category, icon, color, draftFiles, stableVersion, stableHistory, versions[{version, files, note, createdAt}], updatedAt`。`slug` 是标准 `name` 与文件夹名（1-64 个小写 a-z / 0-9 / 单连字符，创建后不可变）；`name` 是 Studio 的显示标题；`files` 只保存 UTF-8 文本（最多 32 个、单路径 ≤200、单文件 ≤64,000 字符、全目录 ≤256,000 字符；路径必须为 POSIX 相对路径）。`draftFiles` 与 `stableVersion` 分离；`stableHistory` 记录稳定指针栈；`versions` 永不覆盖；发布需整个文件夹草稿与 stable 不同；回滚只回上一稳定版；`skill.agentSave` 之后只写 draftFiles 与可选显示元数据，不自动发布；`skill.upload` 校验通过直接成为 stable 或追加 stable 版本。A/B 通过真实 DSH Agent Session，可选用第三个 judge；不改写 Skill，不写回任何稿件。
- **UI 约束（v0.6.1 暖纸与墨绿 + UI kit）**：正常界面只保留对象名、必要状态、真实内容与下一步动作；页头可有一行 13px 短说明，composer 的 `Bot` / `平台` 字段标签与待确认任务书的确认 hint 是可见的。说明文字其余仍留在占位符、tooltip、`aria-label`、错误提示与编辑弹窗；不要加回老 eyebrow / 长副标题、装饰性 chips、Bot 提示块、空创作记录区、版本列表、平台 revision、Skill 草稿长提示或常驻不可用按钮。发布 / 回滚 / 生命周期动作按状态渲染，状态用少量 Badge，优先用选择器 / 开关 / toggle / 图标表达。新增仅图标按钮必须有 `aria-label` 与 `title`；弹窗只使用 `core.Modal` / `ConfirmDialog`。固定浅色 **暖纸与墨绿**（骨白纸面、220px 暖炭侧栏、衬线标题、浅纸弹窗）；v0.6 样式集中在 `styles.ts` 末尾 `/* v0.6 — warm paper & moss ink */` 层，token 只在 `.cs-shell` 顶部定义。存在待确认任务书时，创作页用 `.cs-createModes` 在待确认与 `新创作` composer 之间互斥切换，一屏只显示一个主任务；不得恢复两张大卡同时叠放。**通用原子控件必须从 `core` 解构 UI kit**（`Button` / `IconButton` / `Field` / `TextInput` / `TextArea` / `Select` / `FileInput` / `SegmentedControl` / `Notice` / `InlineError` / `InlineLoading` / `EmptyState` / `SectionHeader` / `Card` / `Chip` / `FormGrid` / `ConfirmDialog` 等），不在页面手写 `.cs-btn*` / `.cs-input` 等原子类或新增一套按钮、输入、弹窗。只有 Skill 列表项、文件树、上传选择卡、多选 checkbox、A/B 结果面板与 shell 导航等专属组合可留在页面。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围做真实回归与冒烟。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建 tarball 在真实 DSH 窗口查看 / 操作受影响功能，记录证据。真实模型 / Agent 调用会产生费用；记录 provider / model / 范围与未验证项。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`。feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
5. **数据模型只对上一版真实数据做一次性升级。** 升版本时同步 `package.json`、seed、fixtures、文档、设计契约与测试；验收前备份 `~/.dsh/creator-studio/studio.json`，不要删旧备份。当前 v9：`load()` 仅接受 v9，遇到 v8 时先校验、补齐 `mainBot / jobs / approvals` 并写回 v9；v7 及更早或结构损坏在 seed 前被拒绝。不要保留长期旧版兼容分支或旧版写回路径。

## 设计与页面验收（强制）

- 设计规范是根目录 [DESIGN.md](DESIGN.md)；组件与控件的复用 API / 变体 / 扩展检查清单是 [docs/COMPONENTS.md](docs/COMPONENTS.md)；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这三份文件；通用控件优先使用 `src/client/ui-kit.tsx` 的现有 API。
- **组件复用门禁**：页面新增 / 修改通用按钮、输入、字段、分段切换、提示条、空态、卡片、弹窗时，必须使用 kit 或先扩展 kit，不得在页面复制原子类。扩展时更新 `docs/COMPONENTS.md`、`test/client-ui-kit.test.tsx` 与 `test/ui-kit-contract.test.ts`；`pages-create.tsx` / `pages-studio.tsx` 不得出现 `cs-btn`、`cs-input`、`cs-textarea`、`cs-select`、`cs-field`、`cs-iconButton`、`cs-inlineNotice`、`cs-empty`、`cs-createMode*`、`cs-recordFilter*`、`cs-briefTab*`、`cs-formGrid` 等原子类，也不得直接写裸的 `input / textarea / select`（唯一例外是 Skill 多选卡的 `type="checkbox"`；其他领域组合按钮必须是自有场景类）。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成；每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性与能力边界文案，在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- 全局生效：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次；页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与截图。当前 `v06-*` 截图必须逐张人工核对内容归属，并在 `docs/screenshots/v06-manifest.json` 登记页面 / 状态 / 复核说明 / SHA-256；哈希只能防止复核后被替换，不能替代人工看图。v0.5.0 tag 的 `v05-create.png` 误拍记录在 `docs/UX-REVIEW.md`，不得再作为证据引用。
- 截图只保留雕龙阁区域，不得包含 DSH 侧栏私人会话名、账号或其他产品内容。当前验收环境为 DSH Desktop 浅色 / 简体中文 / 桌面宽度；深色、窄屏、英文 UI 等未覆盖项如实记录。
- 插件详情元数据（`locale/*.json` 的 `meta.title` / `meta.description` / `meta.detail`）是安装后 DSH 插件详情页的门禁：`meta.detail` 必须指向真实存在、随 `files` 打包的本地化 Markdown；当前为单图详情 `docs/DETAIL.md`（英文）/ `docs/DETAIL.zh.md`（中文）与共享的 640×300 自包含 `docs/preview.svg`，由 `test/plugin-detail.test.ts` 校验。缺失或非法声明会让详情区报错，DSH 不会回退到 README。
- 快速校验：`pnpm design:check` 检查 DESIGN 结构、token 与运行时一致性、截图存在与格式、AGENTS / README 门禁引用。

## 常用命令

环境：Node ≥ 22、pnpm 10、DSH 0.3.0-rc.4（兼容 rc.2+）。

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（含 design-contract）
pnpm design:check
pnpm bench              # 本地性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 的干净 worktree 打 tarball
```

不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。当前门槛：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。最新实测见 [docs/TESTING.md](docs/TESTING.md)。

## 目录

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口：取可选 `webServer / tools / agents / agentPresets / sessionTitle / llm / modelController / attachments / credentials / workingDirectory`，注册 19 个全局工具（Skill/Brief/完成 + 4 媒体 + 主 Bot 11 个动作 + snapshot；共 12 个新主控/记忆工具）与 HTTP prefix 路由 |
| `src/shared/types.ts` | v9 数据模型：Bot、Skill、平台、`CreationDraft`、`CreationAttachment`、`CreationRecord`、`MainBotState`、`MainJob`、`MainApproval`、`MemoryEntry` |
| `src/shared/constants.ts` | API 前缀、产品名、3 个 Studio 写工具名 + 4 个媒体工具名、附件数量 / 单文件上限等常量 |
| `src/host/studio.ts` | `StudioEngine`：种子 / 校验 / 持久化 / 串行 dispatch，草稿、附件、生命周期、Skill、主 Bot 任务与审批动作 |
| `src/host/main-tools.ts` / `src/host/memory.ts` | 12 个主 Bot 工具与记忆账本（候选 / 确认 / 替代 / 搜索 / 导入导出 / 持久化） |
| `src/client/pages-main.tsx` | 主 Bot 页面：确认卡、任务、记忆管理、模型弹窗 |
| `src/host/attachments.ts` | DSH attachments 服务桥（saveImage / saveFile / admitPromptContent）与可用性检查 |
| `src/host/skill-folder.ts` | Agent Skills 文件夹校验、规范化、比较与 prompt 渲染；`prepareUploadedSkillFolder` 处理根级 / 单顶层文件夹上传 |
| `src/host/seed.ts` | v9 初始数据：4 个领域 Bot、6 个写作 / 核实 Skills + 4 个内置生成 Skills、3 个平台、空 creation / draft、空主 Bot 运行字段 |
| `src/host/agent-session.ts` | DSH 原生会话桥：图片 / 文件附件块、A/B 一次性读取、任务书 / 执行 / 作者化的长驻 launch 与标题、按 preset 能力选择原生 / 回退 Skill 提示 |
| `src/host/skill-mount.ts` | 把 Bot 绑定的 stable Skill 完整文件夹写入 `<sessionCwd>/.dsh/skills/<slug>/`；只挂载在 cwd 为 project root 且写入成功的会话，失败清理并让调用方回退 |
| `src/host/session-prompt.ts` | 任务书（含四个生成 Skill 点名约束）、短执行 prompt（Markdown 路径 + 完成工具）、挂载失败回退 prompt、Skill 作者化首条 durable user message 与系统强调 |
| `src/host/brief-tool.ts` / `skill-tool.ts` / `execution-tool.ts` | 3 个写回工具的定义、校验、调用 `engine.dispatch`；完成工具按执行会话 id 幂等标完成 |
| `src/builtin-skills/` / `src/host/generation-skills.ts` / `generation-skill-files.generated.ts` | 四个生成 Skill 的 Markdown 源、同步脚本、生成数据与 `builtinGenerationSkills(now)`（stable v1 文件夹） |
| `src/host/media-tools.ts` | 4 个 DSH 原生媒体工具：从 DSH 模型目录 / 凭据服务解析，调用 Ark 官方生成接口，下载产物到会话 `outputs/` |
| `src/host/server.ts` | 仅 `GET /snapshot`、`POST /action` 的本地路由与状态码映射；JSON body 上限 30 MB |
| `src/host/llm.ts` / `execution.ts` | 只读 DSH 模型目录 / Agent Preset 目录 |
| `src/client/factory.tsx` | App shell、四入口导航、runAction、刷新、`waitForNativeSession`、slot / sidebar 注册 |
| `src/client/pages-create.tsx` | 草稿与附件 composer、待确认任务书审阅卡、创作记录生命周期操作 |
| `src/client/pages-studio.tsx` | Bot / Skill / 平台 / 配置管理、Skill 上传与编辑弹窗、A/B 弹窗 |
| `src/client/skill-upload.ts` | 浏览器端文件夹 / ZIP 读取、UTF-8 与体积校验（fflate） |
| `src/client/ui-kit.tsx` / `core.tsx` / `styles.ts` | UI kit 唯一组件源（`createUiKit(React)`）/ 数据辅助 + `core` 聚合入口 / 暖纸与墨绿 token 与全部 CSS；组件复用规范见 `docs/COMPONENTS.md` |
| `test/` | Vitest 自动化；`client-ui-kit.test.tsx` / `ui-kit-contract.test.ts` 守护组件变体、无障碍与页面复用；`deterministic-model.ts` 是仅测试 / benchmark 用的确定性桥与附件桥 |
| `docs/screenshots/` | 已裁剪真实 DSH 窗口截图：v0.6 视觉基线、v0.8 / v0.9 增补与 v0.10 主 Bot 验收截图；各版本 manifest 记录哈希 |
| `docs/` | PRODUCT / USAGE / IMPLEMENTATION / TESTING / DEVELOPMENT / UI-ACCEPTANCE |

## 架构不变量

1. **状态只通过 `StudioEngine.dispatch` 改变**；snapshot 返回独立副本；dispatch 串行，clone 后应用，写盘成功才提交，失败不污染状态。`model.catalog` 等只读动作与 `executionCatalog` 运行时目录不写入 `studio.json`。
2. **Host 是校验最终关口**；UI disabled / tooltip 不替代引擎校验。`brief.submit` 是工具专用路径（不暴露给 UI），以 `briefSessionId` 找 creation；`creation.execute` 只能由用户确认 / 修改后触发。
3. **两段式生命周期**：`creation.start` → 记录 `CreationRecord(brief:null, briefSessionId, attachments)`、清空草稿 → `brief.submit` 保存草稿并写 `briefs/<id>.md`（可重复覆盖）→ 用户点击「开始创作」→ `creation.execute` 重新读取**当前** Bot / 平台 / **当前 Bot 的模型与推理等级** / 6 个绑定 Skills + 4 个生成 Skills，重写当前 brief Markdown 并传 `briefFile`，写 `executionSessionId` / `executionAgentPreset` / `executedAt`。之后 `brief.submit` 与该 creation 的第二次 execute 都被拒绝。执行后内容留在原生会话里，不写回 Studio；执行 Agent 可经 `creator_studio_execution_complete` → `execution.complete` 幂等写 `completedAt`（仅未归档的执行会话）。任务书开始时同样读取当前 Bot 的模型与推理等级作为会话 route。
4. **新增生命周期规则**：`creation.draft.save` / `clear`、`creation.attachment.add` / `remove` 只作用于 `creationDraft`（add 时无草稿则创建；移除最后一个且无想法时清空草稿）；`startBrief` 只在草稿附件中选 `payload.attachmentIds`（缺省全选），缺失 id 报 `VALIDATION_ERROR`。`creation.complete` 仅执行已启动且未归档记录可标；`reopen` 清完成时间（归档 / 未完成会报 `INVALID_STATE`）；`archive` / `restore` 幂等；`delete` 仅允许已归档并只删本地记录；`reuse` 在草稿已有想法或附件时拒绝，否则复制记录想法、仍存在的 Bot / 平台选择与附件引用到新草稿。`deleteRole` / `deleteChannel` 会清理草稿中的 live 选择。
5. **附件存储路径**：`src/host/attachments.ts` 只桥接 DSH `attachments` 服务的 `saveImage / saveFile / admitPromptContent`。`addAttachment` 校验 JSON base64 / 大小 / 数量，图片媒体类型白名单 → `saveImage`（存 `image` ref），其他 → `saveFile`（存 `file` ref），错误统一包成 VALIDATION_ERROR；服务缺失为 `ATTACHMENTS_UNAVAILABLE`。`agent-session.ts` 用 `encodedBytes = uploadBytes` 构造 image block，file block 直接引用 `file` ref，并在发送前 `admitPromptContent`；无服务或准入失败为 `ATTACHMENTS_UNAVAILABLE`。Studio 不写附件二进制、不删 DSH 附件。
6. **Agent Session 错误映射**：预设不可用 `AGENT_PRESET_UNAVAILABLE`；建会话 / 工作目录失败 `SESSION_CREATE_FAILED`；A/B 运行失败 `SESSION_FAILED`；中断 `SESSION_ABORTED`；空结果 `EMPTY_RESPONSE`；launch 后 follow-up 失败 `SESSION_START_FAILED`；judge 输出不合法 `MODEL_OUTPUT_INVALID`；附件不可用 `ATTACHMENTS_UNAVAILABLE`。session 出错不创建新的 creation / 不标记执行已启动。
7. **Skill 文件夹与 Agent Skills 标准**：Host `src/host/skill-folder.ts` 是唯一标准校验器；任何 `files` 写入都必须通过 `prepareSkillFolder` 或 `prepareUploadedSkillFolder`（四个内置 Skill 也通过该标准测试）：必需根 `SKILL.md`、frontmatter 仅允许 `name/description/license/compatibility/metadata/allowed-tools`、`name` 必须等于 slug 并遵守命名规则、description 1-1024 字符、compatibility ≤500、metadata 为字符串映射、allowed-tools 为字符串、正文非空；未知字段与缺少 `SKILL.md` 均 `VALIDATION_ERROR`。四个内置生成 Skill 随种子 / 加载补齐并始终进入两段会话（当前数据版本优先；与 Bot 绑定 Skills 按 id / slug 去重，内置在前）。任务书会话仅当所选 preset 经 `agentPresets.inspectCompositions()` 确认同时挂载 `@deepseek-ai/dsh-skill-filesystem` 与 `@deepseek-ai/dsh-tool-skill`、cwd 是 DSH 的 project root 且写入成功时用原生 prompt，否则任务书回退 stable 全文。执行会话 `mountPolicy:'always'` 始终挂载并优先使用短 prompt：preset 支持原生 Skill 时让模型用 `skill` 工具，未带原生插件但文件挂载成功时让模型读 cwd 的 `.dsh/skills/<slug>/SKILL.md`，只有挂载失败才回退为完整内联上下文。只写 stable，不泄露 draft。A/B 与 Skill 作者化继续直接用 `renderSkillFolderForPrompt` 渲染整个文件夹。`draftFiles` 与 `stable` 分离；`publish` 只在文件夹有差异时递增版本并追加 `stableHistory`；`rollback` 只能回上一稳定版并还原 `draftFiles`；`skill.agentSave` 写草稿 / 新建 stable v1；`skill.upload` 校验通过即创建 stable v1 或追加 stable 版本（不增量则 only metadata）。`skill.compare` 用 A/B（+ 可选 judge）真实会话输出与 usage，不写回 Skill。官方标准：<https://agentskills.io/specification>；本项目不执行 scripts/、不保存二进制资源。
8. **数据目录**：`studioRoot` 默认 `$DSH_PROFILE_DIR/data/creator-studio`（profile 模式）否则 `~/.dsh/creator-studio`；状态文件 `studio.json` 是 `version: 9`（v8 首次加载时一次性升级并写回）；任务书 Markdown 在 `<root>/briefs/<creation-id>.md`；原生会话工作目录在 `<root>/sessions/<session-id>`；媒体生成产物在 `<cwd>/outputs/{image,video,audio,3d}/`。所有测试 / benchmark 用 `mkdtemp`。加载 v9 时幂等补齐缺失的内置生成 Skill（不修改版本号）；只有 v8→v9 一次性升级，不保留旧版写回路径。
9. **DSH 集成**：Host 通过可选 `ctx.get(...)` 取服务；`inject = ['webServer','tools']`。3 个写回工具与 4 个媒体工具都用标准 JSON Schema、`host: 'independent'`，在 root tools 注册（媒体工具另声明 `timeoutMs` 并透传 `exec.signal`）。媒体工具通过 DSH `llm.catalog()` 的模型前缀解析已配置的 Ark 生成模型，通过 DSH `credentials.resolve('ARK_API_KEY')` 取凭据（仅服务缺席时读进程环境），通过 `workingDirectory.ensure(exec.agent, exec.signal)` 取会话 cwd；不向对话索要、不保存、不打印密钥。Client 通过 `slots.inject('main' | 'sidebar.panellist')` 注册；`inject = ['slots','uiWorkspace','sessions']`，打开会话前用 `sessions.refresh()` 等列表知道 id 再 `uiWorkspace.openSession(id)`。路由 `kind: 'prefix'`, `auth: 'required'`。
10. **主题与可访问性**：固定浅色暖纸与墨绿（暖炭侧栏保留）；token 集中在 `styles.ts .cs-shell`，标题使用 `--cs-font-display`，正文使用 `--cs-font-ui`；通用控件只走 `src/client/ui-kit.tsx`（由 `core` 展开），`Modal` / `ConfirmDialog` 为浅纸弹窗；按钮保持 `<button>`，平台选择用 `aria-pressed`，创作视图切换用 `aria-pressed`，Switch 用 `role="switch"` + `aria-checked`；仅图标按钮必须有 `aria-label` 与 `title`；focus 环与 `prefers-reduced-motion` 不可移除；扩展 kit 同步 `docs/COMPONENTS.md` 与契约测试。
11. **浏览器端刷新**：App 在 mount / reload 时读取 snapshot；手动刷新按钮兜底。不要引入自建轮询存储或第二套会话推送；原生会话保存后返回 Studio 会重新挂载读取。
12. **不含旧内容闭环（v0.8.0 更新）**：不保存稿件、不审核、不确认成稿、不导出、不建独立媒体库/素材库；v0.8.0 的媒体生成只通过四个内置 Skill 与 DSH 原生媒体工具，产物保存在当前会话 `outputs/`，不进入 Studio 数据模型或页面；不冒充发布平台，也不把 A/B 评审说成绝对质量分。若用户问未实现能力，直接说未实现。

## 修改指引

- 新动作：在 `StudioEngine.applyAction` 添加 case，必要扩展 shared types；补 Host 生命周期测试与 UI 失败路径；动作变化时同步文档动作表。
- 新页面 / 改 UI：先读 DESIGN.md 与 UI-ACCEPTANCE；所有按钮需 loading / empty / error / disabled；补 jsdom 测试、真实 DSH 窗口截图与判定。
- 新会话 / prompt：改 `session-prompt.ts` 与 `agent-session.ts`，保留首条 durable user message 作为完整上下文，补 prompt 与 bridge 测试；不要在 Studio 进程内自建 Agent loop。
- 修改数据结构：直接对齐最新结构，提升 `StudioData.version`、`package.json`、seed、fixtures、文档与测试；仅在有真实上一版数据时做一次性升级并写测试（v7→v8 是现有先例），不保留长期兼容字段或旧版写回路径。
- 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据。不要提交任何密钥 / 账号凭据；不要清理 `.releases/` 中属于本机安装的 tarball。

## 何时必须说“未实现”

跨执行环境派发（Claude Code / Codex）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX 为稿件、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。会话 / 任务书 / Skill 的真实费用、时长与结果以当次原生会话为准；不要把未验证的模型 / 平台 / 设备说成已通过。

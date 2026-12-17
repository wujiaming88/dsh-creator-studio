# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

本文件面向在此仓库里工作的编码 Agent 与贡献者。产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，统一称 **Bot**（协同创作的领域助手），不要再用「岗位」或把人设化的「主理人」当作用户可见概念。数据模型的内部兼容命名仍为 `RoleProfile / roleId / roles`，不要把这些标识符暴露给用户；旧备份 / 历史截图中的「岗位」属于已过时的界面文案。

产品中文名是 **雕龙阁**，英文名仍为 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要跟着改。

## 当前产品（v0.4.0 / 数据 v6）

v0.3 把产品收敛为 **DSH 原生会话的创作启动器 + Bot / Skill / 渠道管理**；v0.4.0 在此基础上做界面减法，数据与功能不变：

1. **Bot**：协同创作的领域助手（`name / description / instructions / skillIds / execution`）。在 Bot 页设定它的领域、协作方式与绑定 Skill；每次创作选一个 Bot，与它在一条 DSH 原生会话里协作。绑定 Skill 的 stable 文件夹进入会话上下文。
2. **Skill**：符合 [Agent Skills 开放标准](https://agentskills.io/specification) 的可复用方法文件夹。每个 Skill 以 `<slug>/SKILL.md` 为必需入口（YAML frontmatter + Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等相对路径的 UTF-8 文本资源。**新建与迭代都由 Agent 在原生 DSH 会话里完成**，通过全局工具 `creator_studio_skill_save` 提交完整 `files: [{path, content}]` 并调 `skill.agentSave` 写入草稿；UI 只读展示**整个文件夹**，并提供发布、回滚、删除与 A/B 调试，没有名称 / 正文编辑表单。发布 / 回滚仍由用户在 Studio 点击。
3. **进行创作**：用户写想法（同时给背景、诉求、方向），选 Bot 与渠道 → `creation.start` 启动**任务书会话** → 用户回雕龙阁审阅 / 修改任务书 → 点「开始创作」才启动**执行会话**。执行会话首条 user message 带入已确认任务书、Bot 设定、stable Skills、渠道上下文与完整工作方式；创作、自审、修订与最终确认都在这一条原生会话里继续。Studio 不保存稿件、不做审稿 / 确认 / 导出 / 内容库 / 媒体。

- **数据当前为 v6**（`StudioData.version = 6`）。只接受最新结构，不迁移旧数据；v5 或缺少当前字段的数据会被 `isStudioData` 拒绝并报 `CORRUPT_STATE`。
- **写路径**：所有状态只通过 `StudioEngine.dispatch` 改变；快照返回独立副本、dispatch 串行、写盘成功后才提交。两个 Agent 工具：`creator_studio_brief_save` → `brief.submit`，`creator_studio_skill_save` → `skill.agentSave`。全局工具通过 Host `tools` 服务注册，不依赖 scoped setup。
- **原生会话**：`src/host/agent-session.ts` 使用真实 DSH `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup`，A/B 对比用 `whenIdle` + session log 收 usage；任务书 / 执行 / Skill 作者化用 `launchNative` 启动后持有 handle 不 dispose（会话必须持续可聊）。**首条 durable user message 是跨 resume / 重启唯一可靠的上下文载体**；systemPrompt.section 只随 live agentCtx 存在。
- **两段式授权**：Agent 只能保存任务书草稿，**不能自行启动执行会话**；`creation.execute` 只能由用户确认 / 修改后触发。`brief.submit` 在已有执行会话后拒绝修改；`creation.execute` 对同一 creation 只允许一次。
- **无旧主线**：不要恢复 project / workflow / run / review / approve / export / media / assets / template 等模型或接口。`src/host/llm.ts` 只负责读取 DSH 模型目录，不生成文本；`src/host/execution.ts` 只读取 Agent Preset 目录。
- **模型**：`settings.textModel` 来自 `model.catalog`；未选择报 `MODEL_NOT_CONFIGURED`；没有 Agent Session bridge 报 `MODEL_UNAVAILABLE`；Agent Session 错误保留其 code；其他映射为 `MODEL_ERROR`。不静默回退到本地模板或一次性 LLM。
- **Bot** 字段为 `id, name, description, instructions, skillIds, revision, updatedAt, execution`；`execution = { environmentId: 'dsh', agentId: string | null }`（目前只支持 DSH；null = 默认 Agent）。颜色 / 首字由 name 派生。
- **渠道**字段为 `id, name, platform, format, color, context, revision, updatedAt`；`context` 是纯自然语言并进入任务书与执行会话的渠道上下文，没有数字长度校验。至少保留一个 Bot / 一个渠道；仍被 Bot 绑定的 Skill 不可删除。
- **Skill 数据**：`id, slug, name, description, category, icon, color, draftFiles, stableVersion, stableHistory, versions[{version, files, note, createdAt}], updatedAt`。`slug` 是标准 `name` 与文件夹名（1-64 个小写 a-z / 0-9 / 单连字符，创建后不可变）；`name` 是 Studio 的中文显示标题；`description` 来自 SKILL.md frontmatter；`files` 只保存 UTF-8 文本（最多 32 个、单路径 ≤200、单文件 ≤64,000 字符、全目录 ≤256,000 字符；路径必须为 POSIX 相对路径）。`draftFiles` 与 `stableVersion` 分离；`stableHistory` 记录稳定指针栈；`versions` 永不覆盖；发布需整个文件夹草稿与 stable 不同；回滚只回上一稳定版；`skill.agentSave` 新建即 stable v1，之后只写 draftFiles 与可选显示元数据，不自动发布。A/B 通过真实 DSH Agent Session 做 A/B，可选用第三个 judge；不改写 Skill，不写回任何稿件。
- **UI 控件优先（v0.4 界面减法约束）**：正常界面只保留对象名、必要状态、真实内容与下一步动作。说明文字留到占位符、tooltip、`aria-label`、错误提示与编辑弹窗；不要加回页面 eyebrow / 长副标题、装饰性 chips、Bot 提示块、空最近会话、版本列表、渠道 revision、Skill 草稿长提示或常驻不可用按钮。发布 / 回滚按状态渲染，状态用少量 Badge，优先用选择器 / 开关 / toggle / 图标表达。新增仅图标按钮必须有 `aria-label` 与 `title`；沿用 `core.Modal` 的可访问对话框契约。固定 **Retool · 暖炭与骨白** 浅色主题。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围做真实回归与冒烟。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建 tarball 在真实 DSH 窗口查看 / 操作受影响功能，记录证据。真实模型 / Agent 调用会产生费用；记录 provider / model / 范围与未验证项。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`。feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 设计与页面验收（强制）

- 唯一设计规范是根目录 [DESIGN.md](DESIGN.md)；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这两份文件。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成；每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性与能力边界文案，在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- 全局生效：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次；页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与截图。
- 截图只保留雕龙阁区域，不得包含 DSH 侧栏私人会话名、账号或其他产品内容。当前验收环境为 DSH Desktop 浅色 / 简体中文 / 桌面宽度；深色、窄屏、英文 UI 等未覆盖项如实记录。
- 快速校验：`pnpm design:check` 检查 DESIGN 结构、token 与运行时一致性、截图存在与格式、AGENTS / README 门禁引用。

## 常用命令

环境：Node ≥ 22、pnpm 10、DSH 0.3.0-rc.2。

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
| `src/index.ts` | Host 入口：取可选 `webServer / tools / agents / agentPresets / sessionTitle / llm / modelController`，注册两个全局工具与 HTTP prefix 路由 |
| `src/shared/types.ts` | v6 数据模型：Bot、Skill、渠道、设置与 `CreationRecord`（任务书 + 会话 id）；无稿件 |
| `src/shared/constants.ts` | API 前缀、产品名、两个工具名常量 |
| `src/host/studio.ts` | `StudioEngine`：种子 / 校验 / 持久化 / 串行 dispatch，两段式 creation 与 Skill 动作 |
| `src/host/skill-folder.ts` | Agent Skills 文件夹校验、规范化、比较与 prompt 渲染（SKILL.md frontmatter、路径与资源上限） |
| `src/host/seed.ts` | v6 初始数据：4 个领域 Bot、6 个写作 / 核实 Skills（符合标准的文件夹，含 references 示例）、3 个渠道 |
| `src/host/agent-session.ts` | DSH 原生会话桥：A/B 一次性读取、任务书 / 执行 / 作者化的长驻 launch 与标题 |
| `src/host/session-prompt.ts` | 任务书、执行、Skill 作者化三种首条 durable user message 与系统强调 |
| `src/host/brief-tool.ts` / `skill-tool.ts` | 两个全局工具的定义、校验、调用 `engine.dispatch` |
| `src/host/server.ts` | 仅 `GET /snapshot`、`POST /action` 的本地路由与状态码映射 |
| `src/host/llm.ts` / `execution.ts` | 只读 DSH 模型目录 / Agent Preset 目录 |
| `src/client/factory.tsx` | App shell、导航、runAction、刷新、`waitForNativeSession`、slot / sidebar 注册 |
| `src/client/pages-create.tsx` | 创作 composer、待确认任务书审阅卡、最近会话列表 |
| `src/client/pages-studio.tsx` | Bot / Skill / 模型与渠道管理、编辑弹窗、A/B 弹窗 |
| `src/client/core.tsx` / `styles.ts` | 共享控件与 Retool 主题 token / 全部 CSS |
| `test/` | Vitest 自动化；`deterministic-model.ts` 是仅测试 / benchmark 用的确定性桥 |
| `docs/screenshots/` | 已裁剪真实 DSH v0.4 窗口截图（沿用 `v03-*` 稳定文件名，仅当前版本） |
| `docs/` | PRODUCT / USAGE / IMPLEMENTATION / TESTING / DEVELOPMENT / UI-ACCEPTANCE |

## 架构不变量

1. **状态只通过 `StudioEngine.dispatch` 改变**；snapshot 返回独立副本；dispatch 串行，clone 后应用，写盘成功才提交，失败不污染状态。`model.catalog` 等只读动作与 `executionCatalog` 运行时目录不写入 `studio.json`。
2. **Host 是校验最终关口**；UI disabled / tooltip 不替代引擎校验。`brief.submit` 是工具专用路径（不暴露给 UI），以 `briefSessionId` 找 creation；`creation.execute` 只能由用户确认 / 修改后触发。
3. **两段式生命周期**：`creation.start` → 写 `CreationRecord(brief:null, briefSessionId)` → `brief.submit` 保存草稿（可重复覆盖）→ 用户点击「开始创作」→ `creation.execute` 重新读取**当前** Bot / 渠道 / 文本模型 / stable Skills → 写 `executionSessionId` / `executionAgentPreset` / `executedAt`。之后 `brief.submit` 与该 creation 的第二次 execute 都被拒绝。执行后内容留在原生会话里，不写回 Studio。
4. **Agent Session 错误映射**：预设不可用 `AGENT_PRESET_UNAVAILABLE`；建会话 / 工作目录失败 `SESSION_CREATE_FAILED`；A/B 运行失败 `SESSION_FAILED`；中断 `SESSION_ABORTED`；空结果 `EMPTY_RESPONSE`；launch 后 follow-up 失败 `SESSION_START_FAILED`；judge 输出不合法 `MODEL_OUTPUT_INVALID`。session 出错不创建新的 creation / 不标记执行已启动。
5. **Skill 文件夹与 Agent Skills 标准**：Host `src/host/skill-folder.ts` 是唯一标准校验器；任何 `files` 写入都必须通过 `prepareSkillFolder`：必需根 `SKILL.md`、frontmatter 仅允许 `name/description/license/compatibility/metadata/allowed-tools`、`name` 必须等于 slug 并遵守命名规则、description 1-1024 字符、compatibility ≤500、metadata 为字符串映射、allowed-tools 为字符串、正文非空；未知字段与缺少 `SKILL.md` 均 `VALIDATION_ERROR`。Prompt 按文件夹渲染 stable Skills（`SKILL.md` + 所有文本资源），A/B 也使用整个文件夹；执行时只注入 stable，不泄露 draft。`draftFiles` 与 `stable` 分离；`publish` 只在文件夹有差异时递增版本并追加 `stableHistory`；`rollback` 只能回上一稳定版并还原 `draftFiles`；`skill.agentSave` 唯一 Agent 写入路径（新建需 slug、显示 name 与 files，stable=v1=draftFiles；之后只改 draftFiles / 显示 name/category，slug 不可变且每次必须提交完整 files）。`skill.compare` 用 A/B（+ 可选 judge）真实会话输出与 usage，不写回 Skill。官方标准：<https://agentskills.io/specification>；本项目不执行 scripts/、不保存二进制文件。
6. **数据目录**：`studioRoot` 默认 `$DSH_PROFILE_DIR/data/creator-studio`（profile 模式）否则 `~/.dsh/creator-studio`；状态文件 `studio.json` 是 `version: 6`；原生会话工作目录在 `<root>/sessions/<session-id>`；所有测试 / benchmark 用 `mkdtemp`。不写旧版本迁移 / 兼容补齐。
7. **DSH 集成**：Host 通过可选 `ctx.get(...)` 取服务；`inject = ['webServer','tools']`。两个工具用标准 JSON Schema、`host: 'independent'`，在 root tools 注册。Client 通过 `slots.inject('main' | 'sidebar.panellist')` 注册；`inject = ['slots','uiWorkspace','sessions']`，打开会话前用 `sessions.refresh()` 等列表知道 id 再 `uiWorkspace.openSession(id)`。路由 `kind: 'prefix'`, `auth: 'required'`。
8. **主题与可访问性**：固定浅色 Retool 暖炭 / 骨白；token 集中在 `styles.ts .cs-shell`；Modal 使用 `core.Modal`；按钮保持 `<button>`，渠道选择用 `aria-pressed`，Switch 用 `role="switch"` + `aria-checked`；仅图标按钮必须有 `aria-label` 与 `title`。
9. **浏览器端刷新**：App 在 mount / reload 时读取 snapshot；手动刷新按钮兜底。不要引入自建轮询存储或第二套会话推送；原生会话保存后返回 Studio 会重新挂载读取。
10. **不含旧内容闭环**：不保存稿件、不审核、不确认成稿、不导出、不生成媒体；不冒充发布平台，也不把 A/B 评审说成绝对质量分。若用户问未实现能力，直接说未实现。

## 修改指引

- 新动作：在 `StudioEngine.applyAction` 添加 case，必要扩展 shared types；补 Host 生命周期测试与 UI 失败路径；动作变化时同步文档动作表。
- 新页面 / 改 UI：先读 DESIGN.md 与 UI-ACCEPTANCE；所有按钮需 loading / empty / error / disabled；补 jsdom 测试、真实 DSH 窗口截图与判定。
- 新会话 / prompt：改 `session-prompt.ts` 与 `agent-session.ts`，保留首条 durable user message 作为完整上下文，补 prompt 与 bridge 测试；不要在 Studio 进程内自建 Agent loop。
- 修改数据结构：直接对齐最新结构，提升 `StudioData.version`、`package.json`、seed、fixtures、文档与测试；不写旧版本迁移或兼容字段。
- 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据。不要提交任何密钥 / 账号凭据；不要清理 `.releases/` 中属于本机安装的 tarball。

## 何时必须说“未实现”

跨执行环境派发（Claude Code / Codex）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。会话 / 任务书 / Skill 的真实费用、时长与结果以当次原生会话为准；不要把未验证的模型 / 渠道 / 设备说成已通过。

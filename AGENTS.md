# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

本文件面向在此仓库中工作的编码 Agent 与贡献者。产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，把人设 / 角色统一称为 **岗位 / RoleProfile**，不要引入 “Bot” 作为本产品概念。

产品中文名是 **雕龙阁**，英文名仍为 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要跟着改。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围做真实回归与冒烟。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建在真实 DSH 窗口查看 / 操作受影响功能，记录证据。真实模型 / Agent 调用会产生什么副作用、哪些状态未验证，都要如实写。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 打包的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`；feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。

完整步骤与回归矩阵见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 先看真实边界（v0.2.0 / 数据 v5）

- **数据当前为 v5**（见 `package.json` 与 `src/shared/types.ts`）。只接受最新结构，不迁移旧数据；v4 或缺少当前字段的数据会被 `isStudioData` 拒绝并报 `CORRUPT_STATE`。`docs/design/` 是早期产品与技术设计，不是已实现清单。
- **产品内核是 DSH 原生 Agent Session**。自动生成步骤与 Skill A/B 调试都经 `src/host/agent-session.ts` 调用 DSH 原生 `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup` / `whenIdle` 与 Session 日志读取。插件不自建 Agent loop、工具白名单或另一套会话存储；工具与权限由所选 DSH Agent preset / profile 决定。模型选择仍来自 `ctx.get('modelController')` 的目录；创建 / 执行失败要显式报错，**不静默回退到本地模板或一次性 LLM 生成**。`src/host/llm.ts` 现在只负责模型目录读取。
- **生成流程**（`src/host/model-generation.ts`）：`research → master → adapt` 各创建一个真实 Agent Session；`review` 是本地确定性检查；`confirm` / `export` 是人工闸门。每个步骤取创作流中该步骤的 `roleId`，使用岗位的 `execution.agentId`（`null` = DSH 默认 preset）、岗位 `instructions`、绑定 Skill 的 **stable** 内容。`adapt` 只使用该渠道的 `context` 自然语言上下文。每个会话的 `sessionId` / `agentPreset` / `usage` / `durationMs` 记录在 `project.generation.sessions` 与 `RunStep.sessionId` / `agentPreset`。单渠道重生成只跑 `adapt`，并保留已有 research / master trace。
- **岗位**只有 `id, name, instructions, skillIds, revision, updatedAt, execution`。没有 `tagline` / `description` / `color` / `initials` / `tools` 字段；岗位颜色和首字由 name 派生。`execution = { environmentId, agentId }` 必填，当前只支持 `environmentId: 'dsh'`；`agentId: null` 跟随 DSH 默认 Agent。保存新岗位要求名称和职责与定位非空。
- **渠道**只有 `id, name, platform, format, color, context, revision, updatedAt`。`context` 是纯自然语言规则 / 定位，进入 `adapt` 系统上下文。**所有渠道标题、正文、话题标签的数字校验都已经移除**：`evaluateProject` 不再产生 `title_too_long` / `body_too_short` / `body_too_long` / `hashtag_too_few`，不会为了凑数补齐或截断内容。渠道可增删改；仍被项目引用的渠道不能删除。初始内置渠道可以改名 / 改上下文，也可删除但受引用保护。
- **Skill**：`draft` 与 `stable` 分离，可保存草稿、发布、回滚；可新建 / 编辑名称、说明、分类 / 删除（初始媒体 Skills 不可删除；仍被岗位绑定的 Skill 需先解绑）。`skill.compare` 通过真实 DSH Agent Session 做 A/B 效果对比：A / B 可指定历史版本或 `draft`，可选用第三个会话做评审并返回 winner、分数、理由；没有 judge 时只返回两份输出。对比只记录一条活动，不改写 Skill 或项目。Skill 草稿尚未保存时 UI 禁用 A/B 按钮。
- **创作流**：固定六个阶段且固定依赖顺序 `research → master → adapt → review → confirm → export`；支持新建（复制当前流程）、改名 / 描述 / 步骤标题 / 岗位 / 指令、删除（至少保留一条；仍被无快照项目引用时回退到首条流程）。历史生成使用 `workflowSnapshot`，不受后续编辑影响。已移除步骤上 / 下移。
- **内容库**只保留列表视图（搜索、状态、渠道筛选）；总览页的生产看板保留。
- **媒体**仍由 `src/host/media.ts` 直连火山方舟官方 API，四个初始媒体 Skills 可真实调用，可能产生费用；凭据只通过 `ctx.get('credentials').resolve(ref)` 解析，不读取、记录或保存密钥值。媒体调用不建 DSH Agent Session，不自称 Agent；真实媒体证据只覆盖已记录的能力与模型档案。
- **内容闭环**：编辑母稿会标记渠道稿 `stale`、重新规则审稿并清空旧确认 / `exportId`；只能为当前项目已选渠道重生成。`project.attachMedia` / `detachMedia` 与导出 ZIP（含渠道 TXT、素材原件、manifest 与 JSON 校验记录）保留。媒体生成不会自动发布到社交平台。
- **UI 控件优先**：减少说明文字、标签堆叠与长表单；用选择器 / 开关 / 分段控件 / 色点 / 数量 / 适量图标表达。新增仅图标按钮必须有 `aria-label` 与 `title`（tooltip）；沿用 `core.Modal` 的可访问对话框契约。保持 **Retool · 暖炭与骨白** 固定浅色主题。

## 设计与页面验收（强制）

- **唯一设计规范是根目录 [DESIGN.md](DESIGN.md)**；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这两份文件。方向是 **Retool · 暖炭与骨白**：固定浅色主题、228px 炭黑侧栏、骨白方格画布、1px 发丝边、2px 方角、无卡片阴影；不要回到旧暖纸 / 钴蓝 / 大圆角 / 营销 hero。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 `DESIGN.md` 的评估记录。只跑过 vitest 或 jsdom、只看过代码、或只有过期截图都不算完成；**没有新截图与判定的页面，不得标记为完成**。每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性、能力边界文案；在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- **全局生效**：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次，页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类；不要新建页面级主题、重复 hex 或平行按钮 / 卡片体系。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与受影响页面截图。
- 截图只保留雕龙阁区域，不得包含 DSH 侧栏的私人会话名、账号或其他产品内容。当前截图验收环境是 DSH Desktop 浅色桌面 / 简体中文 / 桌面宽度；深色、窄屏、英文 UI、键盘 / 读屏手测等未覆盖项在验收记录中如实标出。主题固定浅色，没有深色模式或英文 UI。
- 快速校验：`pnpm design:check`。它检查 DESIGN.md 结构、token 与 runtime 样式一致性、`AGENTS.md` / `README.md` 门禁引用，以及已提交页面截图的评估引用（当前 51 张：47 张历史基线 + 4 张 v0.2.0 新增）。

## 常用命令

环境：Node ≥ 22、pnpm 10、DSH 0.3.0-rc.2。

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（含 design-contract）
pnpm design:check       # DESIGN.md 契约与截图检查
pnpm bench              # 性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 的干净 worktree 打 tarball 到 .releases/
```

不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。当前门槛：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。最新实测见 `docs/TESTING.md`。

## 目录

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口：取可选 `llm` / `modelController` / `credentials` / `agents` / `agentPresets`，注入模型目录、Agent Session、媒体与执行环境 bridge |
| `src/host/studio.ts` | `StudioEngine`：v5 状态、动作分发、CRUD / 对比 / 校验 / 持久化 / 导出 |
| `src/host/agent-session.ts` | DSH 原生 Agent Session 桥：preset、隔离 cwd、systemPrompt 作用域、followup、收 usage 与错误 |
| `src/host/model-generation.ts` | research / master / adapt 步骤级 Agent Session 编排、prompt 上下文与 JSON 输出规范化 |
| `src/host/generator.ts` | 种子 / 测试 fixture 的确定性内容与确定性规则审稿（不再含渠道数字阈值） |
| `src/host/llm.ts` | DSH 模型目录读取（不再生成文本） |
| `src/host/seed.ts` | v5 首次启动示例数据：新岗位 / 渠道 / Skill / 流程 |
| `src/host/workflow.ts` | 三个默认流程、固定步骤顺序校验、六步运行记录（含会话 trace 引用） |
| `src/host/media.ts` / `media-library.ts` | 火山方舟媒体调用与初始媒体 Skills / 模型档案 |
| `src/client/pages-content.tsx` | 总览看板、**仅列表**的内容库、内容详情与弹窗 |
| `src/client/pages-studio.tsx` | 创作流 / 岗位 / Skill / 渠道 CRUD、A/B 调试、模型、执行绑定与媒体弹窗 |
| `src/client/core.tsx` | 通用图标、徽章、派生岗位头像、分段控件、Switch、Modal 等 |
| `src/client/styles.ts` | 固定 Retool 主题 token 与全部样式 |
| `test/` | Vitest 自动化；`deterministic-model.ts` 是仅测试 / benchmark 用的确定性 Agent Session / 目录桥 |
| `docs/screenshots/` | 已裁剪真实 DSH 窗口截图（历史 47 张基线 + v0.2.0 新增 4 张；7 张受 v0.2.0 影响页面同名重截） |
| `docs/` | PRODUCT / USAGE / IMPLEMENTATION / TESTING / DEVELOPMENT / UI-ACCEPTANCE / evidence |

## 架构不变量

1. **状态只通过 `StudioEngine.dispatch` 改变**；snapshot 返回独立副本；dispatch 串行，clone 后应用，写盘成功才提交，失败不污染状态。Agent Session 调用发生在这条队列内，失败不回滚已持久化旧状态或提交新草稿。
2. **Host 是校验最终关口**；UI disabled / tooltip 不替代引擎校验。模型输出只是草稿，确认 / 导出仍由规则审稿和人工闸门决定。
3. **生命周期**：`idea → in_review | needs_changes → approved → exported`。确认只允许 `in_review` 且 0 个硬错误；导出只允许 `approved`；修改母稿 / 渠道稿或绑定素材后重新审稿并清除确认 / `exportId`。编辑母稿把全部渠道稿标 `stale`；单渠道重生成只清除该渠道 stale。
4. **审稿是确定性的**：硬问题阻塞确认，提醒不阻塞；`score = max(0, 100 - 25*errors - 5*warnings)`。硬错误包含缺失字段 / 渠道 / 变体、过期稿等；**不要恢复任何渠道标题、正文、话题标签数量阈值**。
5. **Skill**：`draft` 与 `stable` 分离；`publish` 递增版本并追加 `stableHistory`；`rollback` 只回上一稳定版；`versions` 永不覆盖。A/B 调试通过真实 Agent Session，不写入项目或 Skill。
6. **导出**：只有 `approved` 能导出；完整发布包包含每个渠道 UTF-8 TXT 与 manifest，绑定素材复制为快照并记入 `ExportRecord.mediaFiles`，`readExportArchive` 生成 ZIP；JSON 归档保留 `formatVersion: 1`、`generation.sessions`、`contentHash` 与 generator；缺失 / 失败原件不静默跳过。旧 JSON-only 导出记录仍可读并标注旧版。
7. **数据目录**：`studioRoot` 默认 `DSH_PROFILE_DIR/data/creator-studio`，否则 `~/.dsh/creator-studio`；状态文件 `studio.json` 为 `version: 5`；Agent Session 工作目录在 `<root>/sessions/<session-id>`；媒体在 `media/`。测试 / 基准必须用 `mkdtemp` 临时目录。不写旧版本迁移 / 兼容补齐；`executionCatalog` 只随 snapshot 返回。
8. **DSH 集成**：Host 入口只通过可选 `ctx.get('llm' | 'modelController' | 'credentials' | 'agents' | 'agentPresets')` 取服务。生成需要 `agents.create` + `agentPresets.resolve/mount`；缺失报 `MODEL_UNAVAILABLE`。Agent Session 错误码：`AGENT_PRESET_UNAVAILABLE` / `SESSION_CREATE_FAILED` / `SESSION_FAILED` / `SESSION_ABORTED` / `EMPTY_RESPONSE`。模型目录缺失 / 未选择与媒体缺少凭据 / 模型档案都要返回明确错误，不假装成功。路由 `kind: 'prefix'`, `auth: 'required'`；Client 通过 `slots.inject('main', ...)` 与 `slots.inject('sidebar.panellist', ...)` 注册，主页面 key / 侧栏 id 为 `creator-studio`。
9. **主题与可访问性**：固定浅色 Retool 暖炭 / 骨白；token 集中在 `styles.ts` 的 `.cs-shell`；Modal 使用 `core.Modal`，按钮保持 `<button>` 语义，开关用 `role="switch"` + `aria-checked`，分段 / 步骤用 `aria-pressed`；仅图标按钮必须有 `aria-label` 和 `title`。
10. **错误映射**：未选文本模型 `MODEL_NOT_CONFIGURED`；bridge 缺失 `MODEL_UNAVAILABLE`；JSON / 字段不合法 `MODEL_OUTPUT_INVALID`；Agent Session 错误保留其 code；其他 `MODEL_ERROR`。媒体错误保留 `MEDIA_*`。失败不写回项目 / 不新增成功媒体记录，也不静默回退。

## 修改指引

- 新动作：在 `StudioEngine.applyAction` 添加 case，必要时扩展类型；补 Host 生命周期测试与 UI 失败路径；动作变化时同步文档中的动作表。
- 新页面 / 改 UI：先读 `DESIGN.md` 与 `docs/UI-ACCEPTANCE.md`；所有按钮需要 loading / empty / error 或 disabled 状态；补 jsdom 测试；真实 DSH 窗口截图并更新 `docs/UI-ACCEPTANCE.md` 后才算完成。
- 新生成 / 审稿规则：文本生成只改 `model-generation.ts` 的步骤级 Agent Session 编排；不要引入一次性 LLM 或本地模板兜底；`generator.ts` 只用于种子 / fixture 与确定性审稿。新增 stale 类问题必须阻塞确认。
- 新文案：简体中文短句；状态文案来自集中定义。不要把 Skill A/B 说成绝对质量评分，不要冒充任意模型 / 工具 / 发布平台已验证。
- 修改数据结构：直接对齐最新结构，提升 `StudioData.version` 并同步 `isStudioData`、seed、fixtures、文档与测试；不写旧版本迁移或兼容字段。
- 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据。不要提交任何密钥 / 账号凭据。

## 何时必须说“未实现”

跨执行环境派发（Claude Code / Codex）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。四个初始媒体 Skills 的真实调用仅覆盖已记录的能力 / 模型档案。不要把这些说成已实现。

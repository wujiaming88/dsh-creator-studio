# 实现说明（数据结构 v5 · v0.2.0）

本文档描述**已经实现并有自动化测试覆盖**的行为。产品调研与远期方案在 [design/](design/README.md)，不是已实现清单。包版本见 [package.json](../package.json)，本地数据 `StudioData.version = 5`。v0.2.0 把内容生成接到真实 DSH Agent Session，精简岗位、把渠道规则改成自然语言上下文、补齐资产 CRUD 与 Skill A/B 对比，并移除渠道数字校验。不写旧版本迁移。

## 1. 进程与入口

- **Host**：`src/index.ts` 导出 `name = 'creator-studio'`、`inject = ['webServer']`、`apply(ctx, config)`。
  - `config.studioRoot`：未提供时若设置了 `DSH_PROFILE_DIR` 则为 `<profile>/data/creator-studio`，否则为 `~/.dsh/creator-studio`。
  - `config.apiPath`：默认 `/creator-studio/api`；必须以 `/` 开头，尾斜杠去掉；空或 `/` 回退默认。
  - `apply` 通过公开的 `ctx.get(...)` 可选取得：
    - `llm` / `modelController` → `createDshLlmBridge` 的模型目录（`llm.ts` 不再生成文本）；
    - `credentials` → `createMediaBridge`；
    - `agentPresets` → `createDshExecutionBridge` 的岗位 Agent 目录；
    - `agents` + `agentPresets` → `createDshAgentSessionBridge({ rootDir, now? })`，注入 `StudioEngine` 的 `agentSessions`。
  - 没有 Agent bridge 时生成报 `MODEL_UNAVAILABLE`；没有凭据服务时媒体 bridge 仍可创建（只依赖显式注入或环境变量 fallback），缺少引用值返回 `MEDIA_CREDENTIAL_MISSING`；没有本地模板或一次性 LLM 兜底。
  - `apply` 创建 `StudioEngine` 与 `createStudioRoute`，用 `ctx.effect` 注册和注销路由。没有导入 DSH 运行时内部模块；构建产物是独立 ESM。
- **Client**：`src/client/factory.tsx` 创建 `App` / `Icon` / `__components`；`bootstrap.ts` 以包名调用 `window.__ModuleLoader__.load({ id, factory })`。
  - `apply(ctx)` 注册主页面 slot `main`（key `creator-studio`）与侧栏 `sidebar.panellist`（id `creator-studio`，order 12，label 雕龙阁）。
  - 页面用 `fetch` 调同源 `/creator-studio/api`；`createApi(fetcher, base)` 可在测试中注入。
  - 所有样式在 `STUDIO_CSS`，由组件内 `<style>` 注入；固定浅色 Retool token 在 `.cs-shell` 顶部定义。
- **构建**：`scripts/build.mjs` 用 esbuild 产出 `dist/index.js`（ESM、platform node）与 `dist/client.js`（IIFE、browser、JSX classic）。`dist/` 提交进仓库。

## 2. 数据模型

类型定义在 `src/shared/types.ts`。`StudioData`（`studio.json`，`version: 5`）包含：

| 字段 | 内容 |
| --- | --- |
| `channels` | `ChannelPack[]`：`id, name, platform, format, color, context, revision, updatedAt`。`context` 是纯自然语言规则 / 定位，没有数字字段、tagline、description 或 ruleLines。 |
| `models` | `ModelProfile[]`：能力 `text \| image \| video \| audio \| 3d`，状态 `ready \| preview \| not_configured`，可选 `model` / `endpoint` / `credentialRef`，以及 `revision` / `updatedAt`。seed 只含四个真实 Ark 媒体档案（`provider: 'ark'`、默认端点、`credentialRef: 'ARK_API_KEY'`），没有本地文本模板档案。 |
| `media` | `MediaGeneration[]`：真实媒体生成记录；字段同 v4（id、skillId / skillName、capability、provider / model / modelLabel / endpoint / credentialRef、prompt 或 sourceImageUrl、status、taskId、fileName / format / mime / bytes / width / height / durationMs / usage、error、createdAt / updatedAt / completedAt）。不保存密钥值。 |
| `skills` | `Skill[]`：稳定字段 `id, name, description, category, color, draft, stableVersion, stableHistory, versions[], updatedAt`；文本 Skill 可带 `builtin`，初始媒体 Skill 带 `media` 规格和 `builtin`。`versions[]` 为 `{ version, content, note, createdAt }`，永不覆盖。 |
| `roles` | `RoleProfile[]`：只有 `id, name, instructions, skillIds, revision, updatedAt, execution`。`instructions` 是职责与定位 / Agent 指令；`execution = { environmentId: 'dsh', agentId: string \| null }` 必填，`agentId: null` 跟随 DSH 默认 preset。没有 tools / 颜色 / 首字母 / 标签 / 描述字段。 |
| `workflows` | `Workflow[]`：id / 名称 / 说明 / 六个 `WorkflowStep` / revision / updatedAt。每步 `kind`、`title`、可选 `roleId`、`instruction`；kind 固定为 research、master、adapt、review、confirm、export，顺序也固定。 |
| `settings` | 只有 `{ textModel: TextModelSelection \| null }`。`textModel` 为 `{ provider, model, label }`；`generationEngine` 与 `settings.save` 不存在。 |
| `projects` | 选题：状态、母稿、渠道稿（`stale?`）、review、approval、runId、exportId；可选 `workflowId`、`workflowSnapshot`、`generation`、`masterRevision`、`isSample`、渠道素材绑定 `attachments`。 |
| `runs` | 每次生成的六步运行记录；`refreshRun` 从项目状态与流程派生步骤状态和提示，记录 `workflowId / workflowName / workflowRevision / modelLabel`；RunStep 可带从 generation.sessions 回填的 `sessionId` / `agentPreset`。 |
| `activities` | 最近 60 条动态（新在前）；kind 包含 project / review / approval / export / skill / role / workflow / channel / model / media。 |
| `exports` | 导出记录：projectId、版本号、JSON 校验文件哈希 / 文件名 / 字节数、`publishFiles`、`mediaFiles?`（导出时复制的素材快照）。 |

`Project.status`：`idea`（待生成）→ `in_review`（待确认）或 `needs_changes`（待修改）→ `approved`（已确认）→ `exported`（已导出）。

`Project.generation`（`GenerationSnapshot`）：`workflowId / workflowName / workflowRevision`、可选 `modelLabel / provider / model / usage`、`generatedAt`、`sessions?: GenerationSessionTrace[]`、可选 `masterSessionId` 等由步骤记录派生；没有 `engine` 字段。`GenerationSessionTrace` 为 `{ kind, roleId?, roleName?, sessionId, agentPreset?, durationMs?, usage? }`。种子示例由 `Project.isSample` 标记，UI 没有模型标签时显示「示例内容」。

初始数据由 `src/host/seed.ts` 的 `createSeedData(now, makeId)` 提供：3 个示例选题、6 个岗位（都带 `execution = { environmentId: 'dsh', agentId: null }`）、10 个 Skill（6 个文本 Skill 中 3 个草稿与 stable 不同，加 4 个初始媒体 Skill）、3 个内置渠道（使用自然语言 `context`）、4 个 Ark 媒体模型档案、3 个内置创作流、默认 `settings = { textModel: null }`、若干 run 与 activity；`exports` 与 `media` 初始为空。

### 仅接受最新结构（不迁移）

**没有 `upgradeStudioData`、`ensureMediaLibrary` 旧数据刷新或旧字段兼容。** `isStudioData` 只接受 `version: 5` 且必需字段 / 集合完整的当前结构：岗位必须有新的精简字段集合与 `execution`，渠道必须有 `context` 且不含旧数字规则字段，workflow 的六步必须齐备且顺序为 research → master → adapt → review → confirm → export。v4 及更早数据、缺少当前字段的数据在 `load()` 被拒绝为 `CORRUPT_STATE`，不改写原文件、不补齐默认值。验收 / 开发重置时先备份旧数据目录，再移走 / 备份 `studio.json` 让首次启动重新 seed。

### 运行态执行环境目录

- `ExecutionBridge.catalog()` 读取 DSH Agent Presets；`createDshExecutionBridge(service)` 在 `service.list` 缺失时返回 `null`，`StudioEngine` 用 `unavailableExecutionCatalog()` 给出 `available: false` 的 DSH 环境。
- `ExecutionCatalog`：`{ defaultEnvironmentId: 'dsh', environments: ExecutionEnvironment[] }`；环境有 `id / name / kind / available / agents / defaultAgentId / message?`，Agent 有 `id / name / description? / isDefault? / broken?`。
- `createDshExecutionBridge` 过滤无效 preset，按 order / 名称 / id 排序；`resolve()` 得到默认 Agent 并标 `isDefault`；`broken` 原样保留供 UI 禁用；列表异常返回不可用目录与「DSH Agent 目录读取失败：…」；空列表提示「DSH 当前没有可用的 Agent Preset。」。
- 该目录只随 snapshot / dispatch 响应返回，不写入 `studio.json`。当前只映射 DSH 一个环境，`claude-code` / `codex` 仅存在于类型与后续适配器边界。
- `role.save`：新岗位默认 `execution = { environmentId: 'dsh', agentId: null }`；payload 带 `execution` 时校验环境只能是 `dsh`，`agentId` trim 后空串存 `null`，超过 120 字报 `VALIDATION_ERROR`；不立即校验 agentId 是否在当前目录（目录可能离线 / 变更）；未带 `execution` 的更新保留原绑定。
- 工作流节点只保存 `roleId`，没有节点级执行绑定；FlowsPage 只读显示选中岗位的环境 / Agent。自动步骤实际按岗位的 `agentId` 创建 DSH Agent Session（见 3.2）。

### 持久化与并发

- 状态文件：`<studioRoot>/studio.json`；导出目录：`<studioRoot>/exports/`；媒体目录：`<studioRoot>/media/`；Agent 会话工作目录：`<studioRoot>/sessions/<sessionId>/`。
- `StudioEngine.init()` 单飞；读文件时 JSON 坏 / version 不是 5 / 当前结构缺失 → `StudioError(..., 'CORRUPT_STATE')`；`ENOENT` → 创建 seed 并写盘；其他读失败 `IO_ERROR`。
- `dispatch` 用内存 Promise 队列串行：`clone(data)` → `applyAction`（可能等待 Agent Session）→ 写临时文件 `studio.json.<pid>.tmp` → `rename` 覆盖 → 替换内存状态并返回 `{ snapshot, result }`。动作抛错或写盘失败不提交新状态；成功结果 `undefined` 对外规范为 `null`。
- `snapshot()` 等待初始化与队列中的待处理写入后返回 `structuredClone`。这是单进程写协调，没有文件锁或多实例协调。

## 3. 生成、媒体与审稿

### 3.1 唯一文本生成路径

`StudioEngine.generateProject` / `regenerateVariant` 必须同时有 `settings.textModel` 与 `agentSessions` bridge：缺少模型报 `MODEL_NOT_CONFIGURED`，缺少 bridge 报 `MODEL_UNAVAILABLE`。文本生成只走 step-level DSH Agent Session（3.2 / 3.3），没有本地模板或 `llm.stream` 备用路径。

`src/host/generator.ts` 仍导出 `buildContent` / `buildVariantFromMaster` 与 `evaluateProject`，只用于 seed 示例、单测 fixture 与 `test/deterministic-model.ts` 的确定性 test bridge；它们不读取流程 / 岗位 / Skill 指令，也不参与真实产品生成。种子示例 `Project.isSample` 为 true。导出 JSON 的 `generator` 对 DSH 生成写 `dsh-agent-session`，对种子示例写 `sample-content`。

### 3.2 DSH Agent Session 桥（`src/host/agent-session.ts`）

`createDshAgentSessionBridge({ agents, agentPresets }, { rootDir, now? })` 在 `agents.create` 或 `agentPresets.resolve/mount` 不可用时返回 `null`。

调用 `bridge.run(call)`（`AgentSessionCall = { task?, agentPreset?, provider, model, system, user, maxTokens? }`）的流程：

1. `agentPresets.resolve(call.agentPreset || undefined)`；`null` 时显式传 `undefined` 让 DSH 解析默认 preset；失败或空 id → `AGENT_PRESET_UNAVAILABLE`。插件不自行选择 / 编译 preset。
2. 创建隔离的 session 工作目录 `<rootDir>/sessions/<sessionId>`，sessionId 形如 `creator-studio-<uuid>`。
3. `agents.create({ sessionId, meta: { cwd, agentPreset }, agentOptions: { provider, model, ...(maxTokens ? { maxTokens } : {}) }, setup })`。`maxTokens` 是桥的可选入参，生成与 Skill 对比调用**不传它**，由 DSH preset / 模型默认决定输出上限；只有测试或调用方显式传入时才写入 `agentOptions`。`setup` 先 `agentPresets.mount(agentCtx, presetId)`，再向 `agentCtx.get('systemPrompt')`（或 `.systemPrompt`）注册一个作用域 section：`name: 'creator-studio:session-context', order: 450, text: call.system`。插件**不加工具白名单、不改权限**，工具 / 权限由 DSH preset / profile 决定；若 DSH 未提供 `systemPrompt.section` 则创建失败。
4. 发一条真实用户消息 `{ id, role: 'user', content: [{ type: 'text', text: call.user }], source: { kind: 'user' } }` → `agent.followup(...)` → `await agent.whenIdle()`。
5. `handle.agent.session.readEvents(baseSeq)` 读取本次 turn 的事件（baseSeq 为创建前的 `session.seq`）。只处理 `assistant/message` 与 `turn/end`：取最后一段非空 text；累加 `usage` 的 input / output / total tokens（缺失或非有限值安全处理）；`turn/end.reason.kind` 为 `error` → `SESSION_FAILED`，`aborted` / `interrupted` → `SESSION_ABORTED`；没有任何非空 assistant 文本 → `EMPTY_RESPONSE`。
6. 返回 `{ sessionId: agent.session.header.id ?? agent.id ?? 生成的 sessionId, text, usage?, agentPreset: presetId, durationMs? }`。`sessionId` 用实际 header，便于追溯 DSH 真实会话。
7. `finally` 里 `dispose()` 关闭 handle；dispose 失败不覆盖已经读到的结果。followup / whenIdle / 事件读取的其他错误映射 `SESSION_FAILED`；`agents.create`、mount、systemPrompt 注册、mkdir 的失败映射 `SESSION_CREATE_FAILED`。

**错误码**：`AGENT_PRESET_UNAVAILABLE` / `SESSION_CREATE_FAILED` / `SESSION_FAILED` / `SESSION_ABORTED` / `EMPTY_RESPONSE`。`StudioEngine` 捕获 `LlmCallError | AgentSessionError` 并保留 code；其他错误映射 `MODEL_ERROR`。失败不写回项目、不新增成功会话记录，也不回退模板。

### 3.3 Step-level 生成编排（`src/host/model-generation.ts`）

自动步骤按当前流程顺序运行 `research → master → adapt`，每个步骤都创建一个真实 DSH Agent Session：

- 每一步从执行时使用的 `workflowSnapshot` 取该 kind 的 step 与 `roleId`，用对应岗位的 `name / instructions / skillIds / execution.agentId`；若岗位不存在或绑定缺失，步骤仍会执行但使用「自动步骤」兜底上下文（测试覆盖）。
- 每步的 system prompt 由 `roleContext` 拼装：流程名与岗位名、岗位「职责与定位」（`role.instructions`）、步骤要求（`step.instruction`）、该岗位绑定 Skill 的 **stable** 内容（`stableVersion` 对应版本；缺失时回退 `draft`，每段截断约 3200 字符；空内容跳过）、渠道上下文（仅 adapt 注入所选每个渠道的 `context` 自然语言原文；缺失渠道注明档案缺失）。不回退读取草稿以外的隐藏全局 prompt。
- 每一步的输出约定都说明这是内容生产任务、不是软件工程任务，所需材料已在提示中给出；Agent 不需要读取本地文件、查看应用数据或调用工具。**这只是 prompt 边界，不是工具白名单或硬隔离**——工具仍由 DSH preset / profile 决定；插件的实窗口用例中默认 `ptc` 在移除强制 token 上限并明确该边界后未再调用工具。
- `research`：user prompt 含选题、简报、角度、主理人岗位指令和输出要求；返回纯文本，clip 到约 6000 字符后喂给 master。
- `master`：要求严格 JSON `{ thesis, body, sources }`；`thesis` / `body` 必须非空；sources 规范化（title / note / url，最多 5 条），缺省时补「项目简报」卡。
- `adapt`：要求严格 JSON `{ variants: [{ channelId, title, body, hashtags }] }`；`variants` 必须覆盖本次每个 `channelId`，每个 `title` / `body` 非空；`hashtags` 去空并补 `#`。没有数字长度裁剪 / 补齐。
- `existingMaster`（单渠道重生成）时只跑 `adapt`；母稿、之前的 research / master 会话 trace 保留，只替换 adapt trace。新生成时 research / master 的 trace 也写入 `generation.sessions`。
- `review` 仍是本地确定性 `evaluateProject`；`confirm` / `export` 仍是人工闸门，不创建 Agent Session。
- 每个 trace 记录 `kind / roleId? / roleName? / sessionId / agentPreset / durationMs / usage`；`generation.usage` 为所有 trace 的聚合 tokens，`generation.modelLabel` 由 DSH 模型目录提供或保存的 model 名派生。
- JSON 解析接受纯 JSON、```json 代码块或前后夹解释文字的 JSON（取首 `{` 到末 `}`）；缺失字段 / 缺渠道 / 空标题或正文等 → `MODEL_OUTPUT_INVALID`。任何失败不替换项目、不写盘。

### 3.4 Skill 对比（`skill.compare`）

`compareSkill` 只读当前 Skill 内容并创建真实 Agent Session，不修改项目 / Skill；成功后写一条 `skill` activity。

- payload：`skillId`, `input`（必填，≤8000 字）, `a?`, `b?`, `judge?`, `criteria?`。
- A / B 可为版本号、`'draft'` 或 `'stable'` / 省略：默认 A = `stable`，B = `draft`。版本不存在 → `NOT_FOUND`；无效版本 → `VALIDATION_ERROR`；两个候选内容相同 → `INVALID_STATE`。
- 两次候选会话（task `skill-a` / `skill-b`）各以「雕龙阁 Skill 调试用的 DSH Agent Session」身份、候选版本的完整 Skill 内容 + 测试任务为上下文，并要求直接完成内容评测任务、不需要读取本地文件 / 调用工具；未指定 `judge: false` 时再创建第三个评审会话（task `skill-judge`，可在 payload 给评审标准）。三次调用都不传 `maxTokens`。评审要求输出 JSON `{ winner: 'A'|'B'|'tie', scores: { A, B }, summary, reasonsA, reasonsB }`。
- 返回 `{ candidates: { a, b }, judge, usage }`；每个 candidate 含 `{ label, version?, output, usage?, sessionId, agentPreset?, durationMs? }`，`judge` 为无评审时的 `null` 或 `{ winner, scores, summary, reasonsA, reasonsB, usage?, sessionId, agentPreset?, durationMs? }`，`usage` 为聚合。
- 没有 `settings.textModel` → `MODEL_NOT_CONFIGURED`；没有 Agent bridge → `MODEL_UNAVAILABLE`；Agent Session 错误保留 code；输出不合法 → `MODEL_OUTPUT_INVALID`。

### 3.5 火山方舟媒体 Skills（`media.generate` / `media.refresh`）

媒体能力仍由 `src/host/media.ts` 直连火山方舟官方 API，**不走 Agent Session**；4 个初始媒体 Skill 带 `media` 规格，默认 4 个 Ark 模型档案。`createMediaBridge({ credentials, fetchImpl?, env? })` 每次 submit / poll 时通过 `credentials.resolve(credentialRef)` 取值，没有 store 时以环境变量 fallback，供独立测试；不保存 / 返回 / 记录密钥值。图像 Seedream 5.5 同步 2K PNG；视频 Seedance 2.5 Flash 异步轮询 MP4；音频 Seed Audio 1.5 同步 WAV；3D Seed3D 2.0 异步 ZIP（OBJ + MTL + 贴图，参考图 URL 由 UI 填）。`media.generate` 校验 Skill 有 `media`、bridge 可用、按 capability 找到第一个非空模型档案、endpoint / credentialRef 非空、提示词非空 ≤4000 字（3D 可空）；视频 / 3D 记 pending + taskId 立即返回；`media.refresh` 轮询 pending。下载成功后记录 `succeeded` 并落盘 `<root>/media/<id>.<ext>`；失败不写成功记录。真实证据与范围见 [evidence/media/README.md](evidence/media/README.md)。

### 3.6 规则审稿（`evaluateProject`）

审稿只读项目，不修改内容；输出 `{ issues, reviewedAt, summary, score }`，始终由本地确定性规则生成。

硬问题（`level: 'error'`）的 code：

| code | 触发 |
| --- | --- |
| `missing_channels` | `project.channelIds` 为空 |
| `missing_thesis` | 母稿 thesis trim 后为空 |
| `empty_master` | 母稿 body trim 后为空 |
| `unknown_channel` | 所选渠道 id 不在 `channels` |
| `missing_variant` | 没有该渠道的 variant |
| `stale_variant` | 渠道稿 `stale === true`（基于旧母稿） |
| `missing_title` | variant 标题 trim 后为空 |
| `empty_variant` | variant 正文 trim 后为空 |

**没有** `title_too_long` / `body_too_short` / `body_too_long` / `hashtag_too_few`；也不按 Unicode 长度计数或截断内容。提醒（`level: 'warning'`）：

- `absolute_claim`：标题或正文命中 `/全网第一|绝对有效|100%|保证有效|最有效/`；
- `no_sources`：母稿 `sources` 为空。

`score = max(0, 100 - 25 * errors - 5 * warnings)`；只有 `errors === 0` 才允许确认。审稿不验证事实真伪、不调用模型、不产生质量评分。

### 3.7 生命周期与失效

- `project.generate`：按当前流程生成母稿与渠道稿，要求模型与 Agent bridge；覆盖母稿 / 渠道稿 / review，清 `approval`、删 `exportId`，创建新 run 并设为 `project.runId`；新 variants `stale: false`。有硬问题时进入 `needs_changes`，否则 `in_review`。
- `project.updateMaster`：`masterRevision + 1`；非 idea 项目先把所有 variants 标 `stale = true`，再 `revalidate`（重新审稿、按错误置状态、清 approval / exportId、刷新 run）。idea 项目只记录字段与 activity，不生成、不标 stale。
- `project.updateVariant`：更新标题 / 正文 / 标签；`revalidate` 清 approval / exportId；**不清除 stale**。
- `project.regenerateVariant`：只接受当前 `project.channelIds` 中的渠道；只用当前母稿执行一次 adapt Agent Session，替换该渠道 variant 并置 `stale: false`；保留 research / master trace，合并新 adapt trace，按 traces 重算 usage；随后 `revalidate`，返回 `remainingStale`。其他过期渠道继续阻塞确认。
- `project.review`：禁止直接审稿 idea；重新评估；硬问题 → `needs_changes` 并清 approval / exportId；修复后 → `in_review`；approved / exported 且无错误时保持原状态并更新 review / 时间。
- `project.requestChanges`：仅 `in_review` → `needs_changes`，清 approval / exportId。
- `project.approve`：仅 `in_review` 且 `countErrors(review) === 0`；写 `{ by, at, note }`（空 by → 本地创作者），置 `approved`，刷新 run。
- `project.export`：仅 `approved`。
- `project.attachMedia` / `detachMedia`：拒绝 idea；渠道须属于项目；attach 只接受 succeeded 且带 fileName 的媒体，重复 `(channelId, mediaId)` 幂等；成功后 `revalidate` 使确认 / 导出失效；detach 未绑定 → `NOT_FOUND`。
- `runs` 六步由流程步骤与项目状态派生；research / master 在已生成后 done，adapt 有过期渠道时 error，review 看硬问题，confirm / export 看状态；RunStep 从 `generation.sessions` 回填 sessionId / agentPreset。

### 3.8 随机 ID 与时钟

生产环境用 `crypto.randomUUID` 与 `Date.now`；测试可注入 `makeId` / `now`。所有时间戳为 ISO 字符串。

## 4. 发布包导出与完整性

`project.export` 仅允许 `approved`：

1. `collectExportMedia` 按 channels 顺序遍历 attachments（只当前渠道），每条绑定必须 succeeded 且带 fileName；读取原件失败（`ENOENT`→`NOT_FOUND`，其他→`IO_ERROR`）或记录缺失（`INVALID_STATE`）时整个导出失败。素材复制为 `exports/<exportId>-<channelId>-NN-<原文件名>`，记录 `ExportMediaFile`。
2. clone 当前 project 作为 baseBundle.project；含 `format: 'dsh-creator-studio.export'`、`formatVersion: 1`、`exportedAt`、`project`、channels、`approval`、`review`、`workflow`（优先 workflowSnapshot）、`generation`（含 sessions）；`contentHash = sha256(JSON.stringify(baseBundle))`，写 `exports/<exportId>.json`。
3. `buildPublishExport` 为每个有 variant 的选中渠道生成 UTF-8 TXT：顶部标题、渠道名、版本、导出编号、确认人 / 时间（北京时间）；正文只补不在正文里的标签；manifest 列各渠道文件、统计、复制说明与素材副本；没有附件就不出现素材行。
4. 记录 `publishFiles`、`mediaFiles`（新导出无素材也写 `[]`），JSON 哈希 / 字节数；项目置 exported、写 exportId；再次确认并导出递增 version，不覆盖旧导出文件。
5. 导出时复制素材快照，因此之后追加素材 / 移除绑定 / 替换源文件不改变既有导出包；项目再次导出前必须重新确认。

读取与 ZIP：`readExport` 读取 JSON 记录；`readExportFile` 只按记录的 publishFiles 读 TXT；`readExportMedia` 只按 mediaFiles 读素材副本（校验文件名安全）；`readExportArchive` 按 publishFiles → mediaFiles → JSON 自身组装 stored ZIP（UTF-8 文件名、CRC32、确定性、拒绝不安全条目）；旧记录没有 publishFiles 时 ZIP 报 `NOT_FOUND`，JSON 仍可读。Client 详情页先给「下载完整发布包」ZIP，再列各渠道 TXT / 绑定素材 / manifest / JSON。

## 5. 动作表（`POST /action`，共 29 个）

所有动作返回 `{ snapshot, result }`；payload 不是对象按 `{}`，字符串字段非字符串按空处理。失败都为 `StudioError` / `HttpError`，不改状态。

| type | payload | 约束与 result |
| --- | --- | --- |
| `project.create` | `title` 必填, `brief?`, `angle?`, `channelIds`（非空、去重、已配置）, `workflowId?` | 新建 idea，置顶；未指定流程用列表第一个；`{ projectId }` |
| `project.generate` | `projectId`, `channelIds?`, `workflowId?` | 真实 research / master / adapt Agent Session；覆盖并清旧确认；可改所选渠道；`{ projectId, runId, workflowId }` |
| `project.regenerateVariant` | `projectId`, `channelId` 必填 | 仅项目已选渠道；只跑 adapt 并保留旧 trace；`{ projectId, channelId, variantId, remainingStale }` |
| `project.review` | `projectId` | 不得为 idea；更新 review / 状态；`{ projectId }` |
| `project.updateMaster` | `projectId`, `title?`, `brief?`, `angle?`, `thesis?`, `body?`, `sources?` | title 出现时非空（截 120）；非 idea 将全部 variants 标 stale 并 revalidate；`{ projectId }` |
| `project.updateVariant` | `projectId`, `variantId`, `title?`, `body?`, `hashtags?` | 标签去空补 `#`；revalidate；不清 stale；`{ projectId, variantId }` |
| `project.requestChanges` | `projectId` | 仅 in_review；清 approval / exportId；`{ projectId }` |
| `project.approve` | `projectId`, `by?`, `note?` | 仅 in_review 且 0 硬问题；`{ projectId }` |
| `project.export` | `projectId` | 仅 approved；`{ projectId, exportId }` |
| `project.attachMedia` | `projectId`, `channelId`, `mediaId` | 仅非 idea；渠道属于项目；succeeded 且带 fileName；重复幂等；revalidate；`{ projectId, channelId, mediaId }` |
| `project.detachMedia` | `projectId`, `channelId`, `mediaId` | 渠道属于项目且已绑定；revalidate；`{ projectId, channelId, mediaId }` |
| `skill.saveDraft` | `skillId`, `content`（必填非空） | 只改 draft 与更新时间；`{ skillId }` |
| `skill.publish` | `skillId`, `note?` | draft 非空且与 stable 不同；新版本号 = 最大版本 + 1；更新 stableVersion / stableHistory / draft；`{ skillId, version }` |
| `skill.rollback` | `skillId` | 要求 stableHistory ≥ 2；回退到前一项；版本记录缺失 → `CORRUPT_STATE`；`{ skillId, version }` |
| `skill.create` | `name`, `category?`, `description?`, `content`（必填非空） | 新建 Skill，stable v1 / stableHistory [1]；置顶；`{ skillId }` |
| `skill.update` | `skillId`（兼容 id）, `name?`, `description?`, `category?` | 更新名称（必填非空，截 60）/ 说明（截 300）/ 分类（empty → 自定义，截 30）；不改内容 / stable；`{ skillId }` |
| `skill.delete` | `skillId` | 初始媒体 Skill 或仍被岗位绑定 → `INVALID_STATE`；删除；`{ skillId }` |
| `skill.compare` | `skillId`, `input`, `a?`, `b?`, `judge?`, `criteria?` | 真实 Agent Session 对比 / 可选评审（见 3.4）；`{ candidates, judge, usage }`；不改 Skill / 项目 |
| `role.save` | `id?`, `name?`, `instructions?`, `skillIds?`, `execution?` | 有 id 必须存在；无 id 新建且 name / instructions 必填；新岗位默认 DSH + null Agent；execution 仅 dsh，agentId trim 空 → null、≤120；未带 execution 的更新保留旧绑定；skillIds 必须存在且去重；revision +1；`{ roleId }` |
| `workflow.save` | `workflowId`（或 id）, `name?`, `description?`, `steps?` | 流程必须存在；name 截 60 / description 截 200；steps 六种齐全、无重复、顺序固定为 research→master→adapt→review→confirm→export（不可调序）；title 必填截 44，roleId 可选且必须存在，instruction 截 2000；revision +1；`{ workflowId, revision }` |
| `workflow.create` | `fromWorkflowId?` | 复制指定 / 默认流程，命名 `<原名称> · 副本`，置末；`{ workflowId }` |
| `workflow.delete` | `workflowId` | 至少保留一条；删除目标；无 workflowSnapshot 的旧项目回落首条 workflow 并 syncRun；`{ workflowId }` |
| `channel.save` | `id?`, `name?`, `platform?`, `format?`, `context?`, `color?` | 有 id 更新须存在；无 id 新建且 name / platform / format / context 必填；context ≤4000 纯自然语言；支持只更新部分字段；color 空保留旧 / 新渠道调色板；revision 只增不改；`{ channelId }` |
| `channel.delete` | `channelId` | 被任项目引用 → `INVALID_STATE`；删除；`{ channelId }` |
| `model.catalog` | 无 | 只读模型目录 `{ available, providers, default, failures }`；不写状态 |
| `model.text.save` | `provider`, `model` 必填；`label?` | 保存 settings.textModel；不读取 / 返回密钥；不校验目录；`{ textModel }` |
| `model.save` | `id?`, `name?`, `provider?`, `capability?`, `model?`, `endpoint?`, `credentialRef?`, `description?`, `note?` | id 存在更新，无 id 新建（name / provider 必填）；capability 仅 image/video/audio/3d，拒绝 text；credentialRef 清空→undefined；status = model ? preview : not_configured；revision +1；`{ modelId }` |
| `media.generate` | `skillId`, `prompt`（≤4000，3D 可空）, `imageUrl?`（3D 须 http/https，≤8192） | Skill 须有 media 规格；按 capability 找模型档案并校验 bridge / endpoint / 凭据引用；图 / 音同步成功记 succeeded，视频 / 3D 返回 pending + taskId；失败不写成功记录；`{ mediaId, status }` |
| `media.refresh` | `mediaId` 必填 | 只轮询 pending；需要 taskId；pending 不新提交、failed 带 error、succeeded 下载并置成功；`{ mediaId, status }` |

未知动作 `UNKNOWN_ACTION`（400）。`skill.debug`、步骤调序动作已不存在。

## 6. HTTP 层

`src/host/server.ts` 的 `createStudioHandler(engine)`：

| 路径 | 方法 | 行为 |
| --- | --- | --- |
| `/creator-studio/api/snapshot` | GET | JSON snapshot（含运行态 executionCatalog，不落盘），no-store |
| `/creator-studio/api/action` | POST | 读取 JSON（≤1 MiB）、要求对象、type 非空字符串、payload 为非数组对象否则 `{}`、调 `engine.dispatch` |
| `/creator-studio/api/export/:id` | GET | 下载 JSON 版本校验记录 |
| `/creator-studio/api/export/:id/files/:key` | GET | 下载渠道 TXT 或 manifest（只按记录 publishFiles） |
| `/creator-studio/api/export/:id/media/:key` | GET | 下载导出时复制的素材副本 |
| `/creator-studio/api/export/:id/package.zip` | GET | `readExportArchive` → `application/zip`，文件名 `<exportId>-publish-pack.zip`；旧导出无发布文件 404 |
| `/creator-studio/api/media/:id` | GET | 按 mediaId 返回原始字节（MIME / attachment 3D / inline 其他 / Content-Length / no-store / nosniff） |
| 其他 | 任意 | 404 `NOT_FOUND` |

- 同时接受带前缀完整路径与仅后缀（`/snapshot` 等）；实际注册的是带前缀的 prefix 路由。
- 错误映射：`NOT_FOUND` / `INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED` / `CORRUPT_STATE` / `IO_ERROR` / `PAYLOAD_TOO_LARGE` 等映射到对应 HTTP 状态；`StudioError` 的模型 / 媒体 / Agent 错误默认 400；非 StudioError 500 对外只返回「工作台内部错误，请稍后重试。」并 console.error；未知异常 500 `INTERNAL_ERROR`。
- 方法不允许 405 + `Allow`；响应 `X-Content-Type-Options: nosniff`；JSON 带 Content-Length；无 CORS 头。
- `createStudioRoute(engine, path = '/creator-studio/api')` 返回 `{ kind: 'prefix', path, auth: 'required', handler }`。

## 7. 客户端结构

- `factory.tsx`：`NAV_ITEMS`（总览、内容、素材库、创作流、岗位、Skill、模型与渠道）；`App` 状态包括 snapshot / loading / loadError / busy / toast / view / projectId / newProjectOpen；`runAction(type,payload?,success?)` 是唯一写入口，带 busyRef 防重入，成功后替换 snapshot 并按需 toast，失败显示错误 toast 返回 null；`refresh` 类似；toast 自动消失。顶栏显示「DSH 模型」，没有本地模板 / 引擎切换。切换 view / projectId 时主滚动容器回顶。素材与导出 URL 注入。
- `pages-content.tsx`：总览 `ProjectBoard` / 指标 / 五列阶段 / 最近导出 / 动态保留；**内容库 ContentListPage 只有列表**（搜索、状态、渠道筛选），没有看板 / 列表切换、没有看板视图；`ProjectDetailPage`（渠道素材托盘、导出 ZIP / 素材链接）、`AssetPickerModal`、新建 / 编辑母稿 / 编辑渠道稿 / 确认弹窗。渠道稿编辑弹窗展示 `channel.context` 纯文本；空标签提示「还没有添加话题标签。」；详情元信息只显示 platform · format，不显示字数 / 长度阈值。生成标签显示 modelLabel，没有时种子示例「示例内容」、其他「DSH 模型」；渠道 tab 显示「需更新」；重新生成 / 定位过期渠道保留。新建成功但生成失败时保留已建选题与弹窗。
- `pages-studio.tsx`：
  - `FlowsPage`：流程下拉、名称 / 说明编辑、六步只读流程顺序、深色 inspector（步骤标题 / 岗位 / 指令 / 只读继承执行绑定）、保存与最近运行；移除 ↑↓ 调序；流程选择器旁两个仅图标按钮：复制为新创作流（`workflow.create`，fromWorkflowId）、删除当前创作流（`workflow.delete`），均带 aria-label / title。步骤 chips 显示岗位 + 只读继承环境 / Agent，不提供节点级选择。
  - `RolesPage` + `RoleEditorModal`：岗位卡显示名称、职责首行（title 全文）、执行环境 / Agent、绑定 Skill、revision + 步数 + 时间，编辑按钮；弹窗只有名称、职责与定位 textarea、Skill 多选、执行环境、岗位 Agent；没有标签 / 描述 / 工具 / 颜色 / 首字母字段。岗位执行环境 / Agent 下拉来自 `snapshot.executionCatalog`，默认 Agent 首项跟随环境默认，broken 禁用，保留当前不在目录中的已保存 id；保存 payload 带 execution；提示职责作为 Agent 指令注入 DSH Agent Session，工具 / 权限由 Agent preset 决定。
  - `SkillsPage`：按全部 / 文本 / 媒体筛选；选择、草稿、保存、发布、回滚、期望返回 stable 动作保留；`PageHeading` 有「新建 Skill」；`SkillMetaModal` 创建（名称 / 分类 / 说明 / 初始内容）与编辑名称 / 分类 / 说明；选中项底部有编辑 / 删除仅图标按钮（aria-label + title；初始媒体或岗位绑定项禁删并给原因）。按钮「A/B 调试」（旧「本地预览」已移除）；未保存草稿或没有可对比版本时禁用；`SkillCompareModal` 有 A / B 版本下拉、测试任务 textarea、DSH 评审 Switch、评审标准、同版本禁用和提示、内联两候选卡片（输出、tokens、截断 sessionId）及评审结论 / 分数 / summary / reasons；无评审只显示两候选。`ChannelEditorModal` 不再由 SkillsPage 导出。媒体入口 `MediaRunModal` / `MediaArtifact` 保留。
  - `AssetsPage` + `AssetBindModal` + `MediaGenerateModal`：素材类型 / 已使用筛选、真实预览、使用位置 chips、用于项目、生成入口。
  - `CapabilitiesPage`：工作流执行环境区显示 DSH 宿主、岗位可绑定目标环境、Agent Presets chips / 默认 / 不可用 / 未连接状态；文本模型区单张 DSH 模型卡 + `TextModelModal`；媒体模型档案 `MediaModelModal`；渠道区新增「新建渠道」仅图标按钮，渠道卡片显示 name、platform·format、自然语言 `context` 全文、revision / 时间 / 使用数，编辑 / 删除仅图标按钮（aria-label + title；被项目使用或禁删时 disabled / 给原因）；`ChannelEditorModal` 名称 / 平台 / 产物形态 / 规则上下文 textarea 保存 `channel.save`。没有本地模板 / 切换按钮或只读数字规则。
  - `SkillsPage` 可按全部 / 文本 / 媒体筛选；`MediaRunModal` 保留 4 秒后首次自动 `media.refresh`、之后每 5 秒，卸载 / 非 pending 清理定时器，另有「刷新状态」；成功后用 `api.mediaUrl(mediaId)` 显示真实 `<img>` / `<video controls>` / `<audio controls>` / 3D 文件包。`diffSummary` 是 LCS 简化实现，只用于显示差异计数。
- `core.tsx`：`Icon`（本地 SVG path 表，无外部图标包）、`Badge` / `StatusBadge` / `RoleAvatar` / `roleTone` / `roleInitial` / `ChannelChip` / `SegmentedControl` / `Switch` / `ScoreRing` / `PageHeading` / `Field` / `Modal` / `ProjectMiniRow` / `ProjectRowBig` / `channelFor` / `stableContentOf` / `isSkillDraftChanged`。岗位头像颜色由名称 hash 取固定色板，首字取名称首字符，不持久化。
- `format.ts`：状态文案、`relativeTime`、`issueBadge`、`stageIndex` 等纯函数。
- 所有 UI 可见文本为简体中文；插件元数据有中英双语，但未见 Client locale 切换 UI（已知限制）。
- 设计系统：根目录 `DESIGN.md` 是唯一视觉 / 交互规范，`docs/UI-ACCEPTANCE.md` 是真实窗口截图与逐页判定证据；`test/design-contract.test.ts` 核对 token 与 styles.ts、`.cs-btn` 链接按钮颜色、门禁引用与 47 张已提交截图的 PNG / 大小。v0.2 样式在 `styles.ts` 末尾追加 `.cs-roleBrief`、`.cs-channelActions / .cs-channelContext / .cs-channelFoot`、`.cs-compare*`、`.cs-judgePanel / .cs-judgeHead / .cs-judgeScore / .cs-judgeSummary / .cs-judgeReasons`、`.cs-modalSummaryMeta` 等；800px 断点 A/B 单列。主题固定浅色，无深色模式。

### 可访问性与交互

- `Modal`：`role="dialog"`、`aria-modal="true"`、`aria-labelledby` 指向标题；打开后聚焦 dialog，Tab / Shift+Tab 循环，Escape 关闭，点击遮罩关闭（点击内容不关闭），卸载时还原焦点。无单独背景滚动锁。
- `aria-label` 覆盖侧栏、刷新、返回、表单字段、渠道选择、确认备注、搜索、样例、A/B 版本 / 评审标准、渠道名称 / 平台 / 产物形态 / 规则上下文等；仅图标按钮同时有 aria-label + title。
- 自定义 tab 有 `role="tablist"` / `role="tab"` / `aria-selected`；流程步骤按钮有 `aria-pressed`；DSH 评审开关用 `role="switch"` + `aria-checked`。
- 响应式断点：1120px / 860px / 620px（外加 1280px 页面宽度约束）；新增 A/B 在 800px 断点单列；尊重 `prefers-reduced-motion`。真实窗口只验收桌面宽度；窄屏只有样式 / 单测约束。
- token 为 `--cs-*`，固定 Retool 暖炭 / 骨白；旧 v1 覆盖样式不新增平行主题。

## 8. 明确不在本实现中的内容

- 跨执行环境派发（Claude Code / Codex）、按节点覆盖执行环境 / Agent、工具白名单 / 工具治理、Agent preset 编译或自建 Agent loop、Agent 会话取消 / 重试 / 队列、后台调度。
- Agent Session 只有文本生成（research / master / adapt）和 Skill A/B 调试两处；`review` 仍确定性，媒体仍直连火山方舟固定接口，不写 DSH 会话日志。
- 图片 / 视频 / 音频 / 3D 生成只支持 3.5 的固定能力与参数；不支持上传、参考图编辑、图生视频、取消 / 重试队列、批量生成、裁切 / 转码 / 富媒体编辑、素材角色 / 排序或标签搜索；媒体模型档案不能自定义任意路由或 protocol。
- 社交平台发布、OAuth、定时任务、平台指标回流。
- 多用户、权限、并发文件锁、审计日志、多人审批流、成本账本。
- 内容版本历史 / 撤销、导出包删除 / 批量操作、岗位删除、主题 / 语言切换、任意 Skill 导入。
- 创作流阶段增删 / 重排 / 条件分支 / 循环 / 重试 / 后台调度；流程只影响 prompt 上下文与派生运行记录，不是通用工作流引擎。
- 外部数据库；只有本地 JSON、`media/`、`sessions/` 与最新 v5 结构，不迁移旧数据。Agent Session 真实调用会产生费用；媒体产物仅在本机，不承诺云端持久化或成本 / 余额查询。

这些限制同步写在 README 与插件元数据中；后续增加能力必须更新这里和测试。完整布局见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [DESIGN.md](../DESIGN.md)。

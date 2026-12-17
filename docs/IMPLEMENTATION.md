# 实现说明（数据结构 v4）

本文档描述**已经实现并经过测试**的行为。产品调研与远期方案在 [design/](design/README.md)，不要把它们当作当前能力。包版本见 [package.json](../package.json)，本地数据 `StudioData.version = 4`。v4 在岗位上加入 `execution` 执行环境和 Agent 绑定，并删除旧引擎字段及全部旧数据迁移；当前只开放 DSH 目标环境，工作流始终在当前 DSH 中运行。

## 1. 进程与入口

- **Host**：`src/index.ts` 导出 `name = 'creator-studio'`、`inject = ['webServer']`、`apply(ctx, config)`。
  - `config.studioRoot`：数据根目录；未提供时若设置了 `DSH_PROFILE_DIR` 则为 `<profile>/data/creator-studio`，否则为 `~/.dsh/creator-studio`。
  - `config.apiPath`：默认 `/creator-studio/api`；必须以 `/` 开头，尾斜杠会被去掉；空或仅 `/` 时回退默认值。
  - `apply` 从 `ctx.get('llm')` 与 `ctx.get('modelController')` 取可选的 DSH 服务，经 `createDshLlmBridge` 生成 `LlmBridge | null`；另取可选的 `ctx.get('credentials')` 注入 `createMediaBridge` 的 `MediaBridge | null`；再取可选的 `ctx.get('agentPresets')` 传给 `createDshExecutionBridge` 生成 `ExecutionBridge | null`。没有 `llm.stream` 时文本 bridge 为 null，文本生成报 `MODEL_UNAVAILABLE`（无本地模板兜底）；没有凭据服务时媒体 bridge 仍可创建（只依赖显式注入的 store 或环境变量 fallback），缺少引用值时返回 `MEDIA_CREDENTIAL_MISSING`，不会假装调用成功。
  - `apply` 创建 `StudioEngine` 与 `createStudioRoute`，通过 `ctx.effect(() => ctx.webServer.register(route))` 注册；返回的清理函数会注销路由。
  - 没有导入 DSH 运行时内部模块；构建产物是独立 ESM。DSH 服务仅通过公开的 `ctx.get(...)` 可选取得。
- **Client**：`src/client/factory.tsx` 创建 `App`、`Icon` 与测试可注入的 `__components`；`src/client/bootstrap.ts` 以包名调用 `window.__ModuleLoader__.load({ id, factory })`，`factory` 从 `react` 取 React。
  - `apply(ctx)`：`slots.inject('main', () => slots.register({ name: 'main', key: 'creator-studio' }, App))`；`slots.inject('sidebar.panellist', () => slots.register({ name: 'sidebar.panellist', id: 'creator-studio', order: 12, label: '自媒体工作台' }, StudioIcon))`。
  - 页面用 `fetch` 调同源 `/creator-studio/api`。`createApi(fetcher, base)` 可在测试中注入。
  - 所有样式在 `STUDIO_CSS` 中，以组件内 `<style>` 注入、随卸载移除；v2 token 在 `.cs-shell` 顶部定义，当前固定浅色 Retool 主题。
- **构建**：`scripts/build.mjs` 用 esbuild 分别产出 `dist/index.js`（ESM、platform node）与 `dist/client.js`（IIFE、platform browser、JSX classic runtime）。`dist/` 已提交，便于把仓库目录直接安装为插件。

## 2. 数据模型

类型定义在 `src/shared/types.ts`。

`StudioData`（`studio.json`，`version: 4`）包含：

| 字段 | 内容 |
| --- | --- |
| `channels` | `ChannelPack[]`：id / 名称 / 平台 / 描述 / 颜色 / 标题上限 / 正文最小与最大长度 / 最少话题标签 / 规则文案。只读。 |
| `models` | `ModelProfile[]`：能力 `text \| image \| video \| audio \| 3d`，状态 `ready \| preview \| not_configured`，可选 `model` / `endpoint` / `credentialRef`，以及 `revision` / `updatedAt`。seed 只含四个真实 Ark 媒体档案（`provider: 'ark'`、默认端点、`credentialRef: 'ARK_API_KEY'`），不再有本地文本模板档案。媒体档案可由 UI 编辑，一个媒体 Skill 按能力取第一个模型 ID 非空的档案。 |
| `media` | `MediaGeneration[]`：真实媒体生成记录（见 3.3），按 `unshift` 新在前；id、skillId / skillName / capability / provider / model / modelLabel / endpoint / credentialRef、prompt（3D 另存 `sourceImageUrl`）、status、taskId、fileName / format / mime / bytes / width / height / durationMs / usage、error、createdAt / updatedAt / completedAt。`endpoint` 与 `credentialRef` 只在本地存储，不含密钥值。 |
| `skills` | `Skill[]`：`draft`、稳定版本 `stableVersion`、`stableHistory`、`versions[]`（内容 + note + 时间） |
| `roles` | `RoleProfile[]`：名称、标签、说明、工作指令、绑定的 Skill / 工具、颜色、首字母、revision，以及必填的 `execution: RoleExecution`（`{ environmentId: string; agentId: string \| null }`）。`agentId: null` 表示跟随环境的默认 Agent。 |
| `workflows` | `Workflow[]`：id / 名称 / 说明 / 六个 `WorkflowStep` / revision / updatedAt。每步有 `kind`、`title`、可选 `roleId`、`instruction`。kind 固定为 research、master、adapt、review、confirm、export。 |
| `settings` | 只有 `{ textModel: TextModelSelection \| null }`；`textModel` 只保存 `{ provider, model, label }`。`generationEngine` 与 `settings.save` 已删除。 |
| `projects` | 选题：状态、母稿、渠道稿（`stale?`）、review、approval、runId、exportId；可选 `workflowId`、`workflowSnapshot`、`generation`、`masterRevision`、`isSample`，以及渠道素材绑定 `attachments?: { mediaId, channelId, addedAt }[]`。 |
| `runs` | 每次生成创建的六步运行记录；`refreshRun` 从项目状态与对应流程派生步骤状态与提示；记录 `workflowId / workflowName / workflowRevision / modelLabel`，不再有 `engine`。 |
| `activities` | 最近 60 条动态（新在前）；kind 包含 project / review / approval / export / skill / role / workflow / model / media。 |
| `exports` | 导出记录：projectId、版本号、JSON 校验文件哈希 / 文件名 / 字节数，`publishFiles`（manifest 与各渠道 TXT 的 key / kind / 文件名 / 字节数），以及 `mediaFiles?`（导出时复制的素材快照：key=`channelId:mediaId`、mediaId、channelId / channelName、capability、文件名、MIME、字节数）。旧记录可以没有 `publishFiles` / `mediaFiles`；新导出即使没有素材也会写 `mediaFiles: []`。 |

`Project.status`：`idea`（待生成）→ `in_review`（待确认）或 `needs_changes`（待修改）→ `approved`（已确认）→ `exported`（已导出）。

`Project.generation`（`GenerationSnapshot`）：`workflowId / workflowName / workflowRevision`、可选 `modelLabel / provider / model / usage`、`generatedAt`；没有 `engine` 字段。种子示例由 `Project.isSample` 标记；UI 优先用 `modelLabel`，种子示例没有模型标签时显示「示例内容」。`runs` 同样没有 `engine`。

初始数据由 `src/host/seed.ts` 的 `createSeedData(now, makeId)` 提供：3 个示例选题（in_review / approved / idea）、6 个岗位（每个 `execution = { environmentId: 'dsh', agentId: null }`）、10 个 Skill（6 个文本 Skill 中 3 个草稿与 stable 不同，加 4 个初始媒体 Skill）、3 个内置渠道、4 个 Ark 媒体模型档案、3 个内置创作流、默认 `settings = { textModel: null }`、若干 run 与 activity；`exports` 与 `media` 初始为空。岗位「视觉制作 / 短视频制作」的工具与说明已指向真实 Seedream / Seedance 媒体 Skills。

### 仅接受最新结构（不迁移）

工作台处于设计打磨阶段：**没有 `upgradeStudioData`、`ensureMediaLibrary` 旧数据刷新或旧引擎字段兼容。** `isStudioData` 只接受 `version: 4`、必需集合为数组、且每个岗位 `execution` 为 `{ environmentId: string, agentId: string | null }` 的当前结构。旧版本（v1/v2/v3）、缺少 `role.execution`、仍依赖旧 `workflowId` 补全等旧结构都会在 `load()` 被拒绝为 `CORRUPT_STATE`，不会改写原文件，不会补齐默认值或保留旧示例。验收 / 开发重置旧 profile 时先备份旧数据目录，再移走 `studio.json` 让首次启动重新 seed。

#### 运行态执行环境目录

- `ExecutionBridge.catalog()` 读取 DSH Agent Presets；`createDshExecutionBridge(service)` 在 `service.list` 缺失时返回 `null`，`StudioEngine` 用 `unavailableExecutionCatalog()` 给出 `available: false` 的 DSH 环境。
- `ExecutionCatalog`：`{ defaultEnvironmentId: 'dsh', environments: ExecutionEnvironment[] }`；每个环境有 `id / name / kind ('dsh' | 'claude-code' | 'codex') / available / agents / defaultAgentId / message?`，每个 Agent 有 `id / name / description? / isDefault? / broken?`。
- `createDshExecutionBridge` 过滤无效 preset，按 `order`、名称、id 排序；`resolve()` 得到默认 Agent 并标 `isDefault`；`broken` 原样保留供 UI 禁用；列表异常返回不可用目录与 `DSH Agent 目录读取失败：…`；空列表提示「DSH 当前没有可用的 Agent Preset。」。`resolve` 失败或缺失不阻止环境可用，只是没有默认 Agent。
- 该目录只随 `snapshot()` / `dispatch()` 响应返回，**不写入 `studio.json`**；当前只映射 DSH 一个环境，`claude-code` / `codex` 仅存在于类型与后续适配器边界。
- `role.save`：新岗位默认 `execution = { environmentId: 'dsh', agentId: null }`；payload 带 `execution` 时校验环境只能是 `dsh`，`agentId` 经 trim 后空串存 `null`，长度超过 120 报 `VALIDATION_ERROR`。本轮不校验 agentId 是否已在当前目录中（目录可能离线 / 变更）；未带 `execution` 的更新保留原绑定。
- 工作流节点只保存 `roleId`，没有节点级 `execution`。`FlowsPage` 只读显示选中岗位的环境 / Agent；当前文本生成仍是 3.2 的一次性 DSH `llm.stream` 路径，**尚未按岗位执行绑定真正调度 Agent**。

### 持久化与并发

- 状态文件：`<studioRoot>/studio.json`；导出目录：`<studioRoot>/exports/`；媒体目录：`<studioRoot>/media/`。
- `StudioEngine.init()` 单飞（single-flight）；读取时：
  - JSON 坏、version 不是 4，或缺少当前结构 / 岗位 `execution` → `StudioError(..., 'CORRUPT_STATE')`；不做迁移。
  - 文件不存在（`ENOENT`）→ 创建 seed 并写盘。
  - 其他读失败 → `IO_ERROR`。
- `dispatch` 通过内存 Promise 队列串行。每次：`clone(data)` → `applyAction`（可能等待模型）→ 写临时文件（`studio.json.<pid>.tmp`）→ `rename` 覆盖 → 才替换内存状态并返回 `{ snapshot, result }`。动作抛错或写盘失败不会提交新状态。成功结果若为 `undefined`，对外规范为 `null`。
- `snapshot()` 等待初始化与队列中的待处理写入后返回 `structuredClone`。
- 这是**单进程**写协调；没有文件锁或多实例协调。

## 3. 生成、媒体与审稿

### 3.1 文本生成唯一路径与种子示例

文本生成只走 3.2 的 DSH 模型路径。本地模板不再出现在设置、UI、动作表或运行时生成分支中：`StudioEngine.generateProject` / `regenerateVariant` 只检查 `settings.textModel` 与 `llm`；缺少时分别抛 `MODEL_NOT_CONFIGURED` / `MODEL_UNAVAILABLE`。`settings` 只有 `textModel`；`generationEngine` 与 `settings.save` 已删除。

`src/host/generator.ts` 仍导出 `buildContent` / `buildVariantFromMaster`，只用于 `createSeedData` 的示例项目、单测 fixture 与 `test/deterministic-model.ts` 的本地确定性 DSH bridge；它们不读取流程 / 岗位 / Skill 指令，也不参与真实产品生成。种子示例由 `Project.isSample` 标记，`GenerationSnapshot` / `Run` 不再有 `engine`。导出 JSON 的 `generator` 对 DSH 生成写 `dsh-llm`，对种子示例项目写 `sample-content`（已存在的旧导出文件保持原样；asset-loop 的历史文件仍为当时的 `studio-local-template-engine`）。

### 3.2 DSH 文本模型生成

入口：`generateWithModel`（`src/host/model-generation.ts`），bridge 由 `src/host/llm.ts` 创建。

1. `buildModelPrompt` 取流程中 `research / master / adapt / review` 四个自动步骤（confirm / export 是人工闸门，不进入 prompt），按步骤附上：
   - 步骤标题与指令；
   - 该步骤绑定岗位的 name / tagline 与岗位指令；
   - 该岗位绑定 Skill 的 **stable** 文本（stableVersion 对应版本，取不到时回退 draft；每段截断到约 2600 字符）。
   - 所选渠道的标题 / 正文 / 标签限制与 `ruleLines`，以及标题、简报、角度与当前流程名称。
   - 单渠道重生成时附上已有母稿，要求保留核心判断与事实，只改指定渠道。
2. `bridge.generate` 调 `llm.stream({ provider, model, system, messages: [{ role: 'user', content: [{ type: 'text', text }] }], temperature: 0.45, maxTokens: 3200 })`，收集 `text-delta` 与 `usage`，处理 `finish` 的 error / aborted，及空响应。它**不创建 DSH Agent Session、不注册工具、不写 Session 日志**。
3. 严格解析：接受纯 JSON、```json 代码块或夹着解释文字的 JSON（取首 `{` 到末 `}`）；`thesis`、`body` 非空；`variants` 必须覆盖本次的每一个 channelId，每个有非空 `title` 与 `body`；缺失或空字段抛 `MODEL_OUTPUT_INVALID`，不写回项目。`hashtags` 去空并补 `#`；`sources` 最多取 5 条并规范化，空时补「项目简报」卡。
4. 成功才写入项目：母稿、按本次渠道生成的 variants、`stale: false`、`workflowSnapshot`、`generation`（provider、model、modelLabel、usage、time），`masterRevision + 1`，重新规则审稿，清除旧 approval 与 exportId，新建 run。模型输出不会自动通过确认。`generation` 与 run 均不写 `engine`。

失败路径：

- 未选择文本模型：`MODEL_NOT_CONFIGURED`；
- 没有 bridge：`MODEL_UNAVAILABLE`；
- bridge / provider 抛出的 `LlmCallError` code（默认 `LLM_ERROR`，空响应 `EMPTY_RESPONSE`，被中止 `ABORTED` 或 failure code）经 `StudioError` 原样抛出；
- JSON / 字段 / 缺渠道等：`MODEL_OUTPUT_INVALID`；
- 其他错误：`MODEL_ERROR`。
- 任何失败都不替换当前 `data`，不写盘，**不静默回退**。新建选题时若生成失败，选题本身已创建（弹窗保留并给「打开选题」）。

`model.catalog` 优先调 `modelController.catalog()`，对 `groups[].models[]` 与 `default` 做规范化；失败且 `llm.listProviders` 存在时降级逐个 provider 列 model，否则返回 `{ available: true/false, providers, default, failures }`。它只读，不修改状态；模型目录与 bridge 都是 DSH 可选服务，standalone 情况下返回 `available: false`。

**真实证据（2026-12-17 整站验收）**：真实 DSH Desktop 窗口使用已保存的 `ark / deepseek-v4-1-flash-261214` 完成首次双渠道生成（约 15 s，usage 1183 / 1832 / 3015）和两次单渠道重生成（约 12 s / 13 s，最终 usage 1600 / 2373 / 3973）；母稿修改使两篇 stale（50 分），逐渠道重生成后回到 100 分，人工确认后导出并真实下载 13,322 B 的 `export_0033e7315bd0.json`（`generator: dsh-llm`，文件与 contentHash 均重算一致）。完整轨迹、管理编辑、两处修复与范围在 [evidence/acceptance/README.md](evidence/acceptance/README.md) 与 [manifest.json](evidence/acceptance/manifest.json)。失败 / 超时 / 其他 provider 仍未在真实窗口验证，由上节 fake bridge 与 Host 测试覆盖。

### 3.3 火山方舟媒体 Skills（`media.generate` / `media.refresh`）

这个版本把火山方舟官方文档的 4 类媒体调用封装成 **Creator Studio Skill 库的初始 Skills**，并在 Host 中真实执行，而不是只检查模型目录或做单元测试：

| Skill（均 `builtin: true`、stable v1、`media` 规格） | capability | 默认模型 / 实际调用 | 成功产物 |
| --- | --- | --- | --- |
| 图像生成 · Seedream 5.5 | image | `doubao-seedream-5-5-261028`，`POST /images/generations` | 2K PNG 无水印，记录宽高与 usage |
| 视频生成 · Seedance 2.5 Flash | video | `doubao-seedance-2-5-flash-261115`，`POST /contents/generations/tasks` → `GET /tasks/{id}` | 720p 16:9 5 秒 MP4，记录任务 ID 与 usage |
| 音频生成 · Seed Audio 1.5 | audio | `doubao-seed-audio-1-5-261128`，`POST /contents/generations` | WAV，记录时长与 usage |
| 3D 生成 · Seed3D 2.0 | 3d | `doubao-seed3d-2-0-260328`，异步任务；content 为 `--subdivisionlevel medium --fileformat obj` + 参考图 URL | ZIP（OBJ + MTL + 贴图），记录任务 ID 与 usage |

- **初始库**：`media-library.ts` 定义 4 个初始媒体 Skills（text 只是使用说明，API 绑定在 Host 代码与模型档案）和 4 个默认 Ark 档案（端点 `https://ark.cn-beijing.volces.com/api/v3`、凭据引用 `ARK_API_KEY`、`status: 'preview'`）。它们只在 `createSeedData` 首次加载时写入；已删除 `ensureMediaLibrary` 及全部旧占位槽 / 旧岗位文案迁移，不做补缺或覆盖逻辑。初始 Skills 默认 `media.defaultPrompt`，3D default prompt 为空，需 UI 填公网参考图 URL。
- **入口与凭据**：`createMediaBridge({ credentials, fetchImpl?, env? })` 在每次 submit / poll 时调用 `credentials.resolve(credentialRef)`（只取 `.value`），没有 store 或 store 无值时以环境变量 fallback 供独立运行 / 测试；不保存、不返回、不记录密钥值。请求失败只显示脱敏后的 `error.message` 等通用信息；binaries 与签名 URL 不落日志。
- **图像**：body 固定 `model`、`prompt`、`size: '2K'`、`response_format: 'url'`、`output_format: 'png'`、`watermark: false`；解析 `data[0].url` 或 `b64_json`，以及可选 `size` 宽高与 usage。同步成功后立即下载并写盘。
- **音频**：body 固定 `model`、`content: [{ type: 'text', text: prompt }]`、`output_format: 'wav'`；解析 `content.audios[0].url`（兼容字符串 / url 对象与 audio fallback）、`output_format`、usage 的 `duration_ms` / `final_duration_ms`。同步成功后立即下载并写盘。
- **视频 / 3D 异步**：创建任务后 `status: 'pending'`、taskId 写入记录并立即返回（不阻塞 Action 队列等待数分钟）；`media.refresh` 再调 `poll`。queued / running / pending 继续 pending；failed / cancelled / expired 置 failed 并保存 error；succeeded 后视频取 `content.video_url`、3D 取 `content.file_url`，再 `storeMedia` 下载。3D 只有在成功拿到文件 URL 后才下载 ZIP；HTTP 下载超时 120s / 300s（提交 / 下载）并分别映射 `MEDIA_REQUEST_FAILED` / `MEDIA_DOWNLOAD_FAILED` 等错误。
- **写入与校验**：`media.generate` 校验 Skill 有 `media` 规格、bridge 可用、按 capability 找到第一个非空模型 ID 的档案且 endpoint / credentialRef 非空；提示词非空 ≤4000 字（3D 可空并有默认 `从参考图生成 3D 模型`）；3D 的 `imageUrl` 必须是 http/https、≤8192 字。submit / poll / download 抛出的 `MediaCallError.code` 由 `asStudioError` 转为同名 `StudioError.code`，动作失败不会提交新 `data`。成功记录写入 `data.media.unshift(record)` 并写 activity；同 Skill 弹窗按记录顺序展示历史。
- **产物安全**：`storeMedia` 用 `mediaId` 清洗后生成 `<root>/media/<id>.<ext>`；下载失败不写成功字段 / 不提交记录。`readMedia(mediaId)` 只按 `data.media` 查 id，fileName 过 `safeFilePart`，读 `<mediaDir>`；HTTP `GET /media/:id` 用记录的 MIME 返回原始字节，3D 用 attachment，其他 inline，`Cache-Control: no-store`。
- **真实证据**：4 个能力均由真实 DSH Desktop 窗口 → Skill 页 →「生成媒体」触发，结果成功落盘经 sips / ffprobe / afinfo / unzip 检查；记录、耗时、校验与 SHA-256 在 [evidence/media/manifest.json](evidence/media/manifest.json) 与 [evidence/media/README.md](evidence/media/README.md)。探针 API 验证、UI 自动刷新和失败路径由测试与本文件说明分开，不把本地 fake 说成真实调用。

### 3.4 规则审稿（`evaluateProject`）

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
| `title_too_long` | 标题字数 > `channel.maxTitle` |
| `body_too_short` | 正文非空且字数 < `channel.minBody` |
| `body_too_long` | 正文 > `channel.maxBody` |
| `hashtag_too_few` | 话题标签数 < `channel.minHashtags` |

提醒（`level: 'warning'`）：

- `absolute_claim`：标题或正文命中 `/全网第一|绝对有效|100%|保证有效|最有效/`；
- `no_sources`：母稿 `sources` 为空。

字数使用 `Array.from(text).length`（按 Unicode code point），emoji 等按一个字符计。`score = max(0, 100 - 25 * errors - 5 * warnings)`；`summary` 按「有硬问题（可带提醒）/ 无硬问题有提醒 / 全部通过」生成。只有 `errors === 0` 才允许确认。审稿不验证事实真伪、不调用模型、不产生质量评分。

### 3.5 生命周期与失效

- `project.generate`：只走 DSH 模型（未选模型 → `MODEL_NOT_CONFIGURED`；无 bridge → `MODEL_UNAVAILABLE`）；覆盖母稿 / 渠道稿 / review，清 `approval`、删 `exportId`，创建新 run 并设为 `project.runId`。所有新生成的 variants `stale: false`。通常进入 `in_review`；审稿有硬问题时为 `needs_changes`。每次生成都会新建 run。
- `project.updateMaster`：非 `idea` 项目会先把**所有** variants 标为 `stale = true`，`masterRevision + 1`，然后 `revalidate` —— 重新审稿、按错误置状态、清 approval / exportId、更新时间并刷新 run。`idea` 项目的母稿编辑只记录字段与 activity，不生成、不标 stale。
- `project.updateVariant`：更新标题 / 正文 / 标签；`revalidate` 会清 approval / exportId。**不会清除 stale**，也不能替代单渠道重生成。
- `project.regenerateVariant`：仅接受当前 `project.channelIds` 中的渠道；只走 DSH 模型，用当前母稿只生成并替换该 channel 的 variant，置 `stale: false`，更新 workflowSnapshot / generation（含 usage）；随后 `revalidate` 整个项目，返回 `remainingStale`。若还有其他过期渠道，项目仍为 `needs_changes`，确认继续被 `stale_variant` 阻塞。模型必须返回该渠道的 variant，否则不写回。
- `project.review`：禁止直接审稿 `idea`；重新评估；有硬问题 → `needs_changes` 并清除 approval / exportId；之前为 `needs_changes` 且已修复（包括要清 stale 后）→ `in_review` 并清 approval；`approved` / `exported` 且无错误时保持原状态（仅更新 review 与时间）。已有审批若仍处于 approved / exported 状态且通过 review，不会被清除。
- `project.requestChanges`：只允许 `in_review` → `needs_changes`，清 approval / exportId，改时间、刷新 run。
- `project.approve`：只允许 `in_review`；随后 `countErrors(review) > 0` → `REVIEW_BLOCKED`；`!review` → `REVIEW_REQUIRED`；写 `{ by, at, note }`（by 空则「本地创作者」），置 `approved`，刷新 run。没有多人审批 / 会签。
- `project.export`：只允许 `approved`。
- `project.attachMedia`：拒绝 `idea`；`channelId` 必须在项目已选渠道中（否则 `VALIDATION_ERROR`）；只接受 `media` 中 `status === 'succeeded'` 且带 `fileName` 的记录；重复挂载同一 `(channelId, mediaId)` 幂等；成功后 `revalidate`（旧确认与 `exportId` 失效），记 media 动态。
- `project.detachMedia`：只移除当前项目渠道的已绑定素材；未绑定 → `NOT_FOUND`；成功后同样 `revalidate`。素材绑定属于当前内容项目版本，不是全局媒体属性。

`runs` 的六步由流程步骤派生：research / master 在已生成后为 done；adapt 有过期渠道时为 error（提示 n 篇需要重新生成）；review 看硬问题；confirm 在 in_review 时 active、approved/exported done；export 在 approved active / exported done。运行记录只是派生视图。

### 3.6 随机 ID 与时钟

生产环境使用 `crypto.randomUUID` 与 `Date.now`；测试可注入 `makeId` / `now`，以便断言。所有时间戳是 ISO 字符串。

## 4. 发布包导出、素材快照与 JSON 校验记录

`project.export` 仅允许 `approved`：

1. `collectExportMedia` 按 `channels` 顺序遍历当前项目的 `attachments`，只处理当前选中渠道。每条绑定必须是 `status === 'succeeded'` 且带 `fileName` 的素材记录；读取 `<root>/media/` 原件失败（`ENOENT` → `NOT_FOUND`；其他 → `IO_ERROR`）或记录已失效 / 缺失（`INVALID_STATE`）时，整个导出失败，不静默跳过。素材原件复制为 `exports/<exportId>-<channelId>-NN-<原文件名>` 并生成 `ExportMediaFile`（`key = channelId:mediaId`，含渠道名、能力、MIME、字节数）。
2. clone 当前 project 作为 `baseBundle.project`（包含 `attachments`）。`baseBundle` 含 `format: 'dsh-creator-studio.export'`、`formatVersion: 1`、`exportedAt`、`project`、选中 `channels`、`approval`、`review`、`workflow`（优先 `workflowSnapshot`）与 `generation`；`contentHash = sha256(JSON.stringify(baseBundle))`，JSON 另加 `generator` 与末尾换行后写入 `exports/<exportId>.json`。
3. `src/host/publish-export.ts` 的 `buildPublishExport` 为每个有 variant 的选中渠道生成 UTF-8 TXT：文件头含项目标题、渠道名、版本、导出编号、确认人与确认时间（北京时间）；`【标题】` 后放 `variant.title`；`【正文（含话题标签）】` 后放已确认正文并只补正文中不存在的标签（已有标签不重复追加）。manifest 列各渠道文件名、标题 / 正文 / 标签统计、复制说明，并在对应渠道摘要下列出 `素材：<导出副本文件名>（图像 / 视频 / 音频 / 3D）`。导出时点没有附件就不会出现素材行。
4. 渠道稿 TXT、manifest、素材副本都写入 `exports/`；`ExportRecord` 记录 JSON 哈希 / 字节数、`publishFiles`、`mediaFiles`（新导出即使没有素材也为 `[]`）；项目置 `exported`、写入 `exportId`、刷新 run、记 export activity。同一项目重新确认后再导出，`version` 递增，不会覆盖旧导出文件（新 `exportId` 前缀）。
5. 因为导出时复制素材快照，之后在媒体库追加新素材、移除绑定或替换源文件，不会改变既有导出包；项目再次导出前必须重新确认当前版本。

读取与完整性：

- `readExport(exportId)`：读取 JSON 校验记录；找不到记录 / 文件或文件名非法按统一错误码返回。
- `readExportFile(exportId, fileKey)`：只在记录的 `publishFiles` 中按 key 查文件名并读取 TXT；记录或 key 不存在 → `NOT_FOUND`「找不到这个发布文件。」，磁盘文件不存在 → `NOT_FOUND`「发布文件不存在。」。
- `readExportMedia(exportId, mediaKey)`：只在记录的 `mediaFiles` 中按 key 查文件名，经 `safeFilePart` 校验后返回 `{ record, file, bytes }`；非法文件名抛「导出文件名不安全。」，找不到记录 / key / 文件均为 `NOT_FOUND`，其他读取失败为 `IO_ERROR`。
- `readExportArchive(exportId)`：同一校验后组装 ZIP，条目顺序固定为 `publishFiles` → `mediaFiles` → 记录自身的 JSON 校验文件。`src/host/publish-archive.ts` 是无外部依赖的 stored（不压缩）ZIP 写入器：UTF-8 文件名（flag 0x0800）、CRC32、DOS 时间取记录 `createdAt`（非法或早于 1980 回退 1980-01-01）、确定性输出；拒绝空 / 绝对 / `..` / 反斜杠 / 重名条目。旧记录没有 `publishFiles` 时抛 `NOT_FOUND`「这个导出没有可打包的发布文件。」，其 JSON `readExport` 仍可读。

Client 详情页「确认与导出」在已确认状态提供「导出发布包」。导出后先给「下载完整发布包」ZIP，再列每个渠道 TXT（带字节数）及其绑定素材下载，再列发布清单，JSON 收进默认折叠的「版本校验记录（JSON）」。旧记录没有 `publishFiles` 时显示「旧版导出」，只提供原 JSON 校验包，不伪装成新发布包。

## 5. 动作表（`POST /action`，共 22 个）

所有动作返回 `{ snapshot, result }`；下表仅列 `result` 与关键约束。`payload` 不是对象时按 `{}` 处理；字符串字段非字符串按空处理（必填项会因此报 `VALIDATION_ERROR`）。

| type | payload | 约束与 result |
| --- | --- | --- |
| `project.create` | `title`（必填）, `brief?`, `angle?`, `channelIds`（必填，非空、已配置、去重）, `workflowId?` | 新建 idea，置顶项目列表；未指定流程用列表第一个；`{ projectId }` |
| `project.generate` | `projectId`, `channelIds?`, `workflowId?` | 只走 DSH 模型；覆盖并清旧确认；`channelIds` 可改所选渠道；`{ projectId, runId, workflowId }`（无 engine）；未选模型 / 无 bridge 分别报 `MODEL_NOT_CONFIGURED` / `MODEL_UNAVAILABLE`，见 3.2 |
| `project.regenerateVariant` | `projectId`, `channelId`（必填） | 仅该项目已选渠道；只走 DSH 模型并在当前母稿基础上替换该渠道，`stale: false`；其余仍过期需再处理；`{ projectId, channelId, variantId, remainingStale }` |
| `project.review` | `projectId` | 不得为 idea；更新 review 与状态；`{ projectId }` |
| `project.updateMaster` | `projectId`, `title?`, `brief?`, `angle?`, `thesis?`, `body?` | `title` 出现时不能为空（截断 120）；非 idea 将所有 variants 置 stale 并 revalidate；`{ projectId }` |
| `project.updateVariant` | `projectId`, `variantId`, `title?`, `body?`, `hashtags?` | 标签去空并补 `#`；revalidate；不清 stale；`{ projectId, variantId }` |
| `project.requestChanges` | `projectId` | 仅 in_review；清 approval / exportId；`{ projectId }` |
| `project.approve` | `projectId`, `by?`, `note?` | 仅 in_review 且 0 硬问题；`{ projectId }` |
| `project.export` | `projectId` | 仅 approved；`{ projectId, exportId }` |
| `project.attachMedia` | `projectId`, `channelId`, `mediaId` | 仅非 idea；渠道须属于项目；只接受 succeeded 且带 fileName 的媒体；重复绑定幂等；`revalidate` 清除旧确认 / 导出引用；`{ projectId, channelId, mediaId }` |
| `project.detachMedia` | `projectId`, `channelId`, `mediaId` | 渠道须属于项目且该素材已绑定；`revalidate` 清除旧确认 / 导出引用；未绑定 → `NOT_FOUND`；`{ projectId, channelId, mediaId }` |
| `skill.saveDraft` | `skillId`, `content`（必填非空） | 只改 draft 与更新时间；`{ skillId }` |
| `skill.publish` | `skillId`, `note?` | draft 非空且与 stable 不同；新版本号 = 当前最大版本 + 1；更新 stableVersion / stableHistory / draft；note 默认「发布新版本」；`{ skillId, version }` |
| `skill.rollback` | `skillId` | 要求 stableHistory 至少 2 项；弹出最后一项并回到新的末项；版本记录缺失 → `CORRUPT_STATE`；`{ skillId, version }` |
| `skill.debug` | `skillId`, `sample?`, `content?` | 只读本地预览；`content` 为非空字符串时按其统计当前编辑内容（无需先保存），否则读已保存 `draft`。返回 `{ skillId, mode: 'local_preview', stableVersion, draftChanged, sampleCharacters, previewCharacters, trace[4], output }`；不调模型、不写状态、不建项目 |
| `role.save` | `id?`, `name?`, `tagline?`, `description?`, `instructions?`, `skillIds?`, `tools?`, `color?`, `initials?`, `execution?` | 有 id 必须存在；无 id 新建且 name 必填；新岗位默认 `execution: { environmentId: 'dsh', agentId: null }`；`execution` 只允许 `dsh` 环境，`agentId` trim 后空串存 `null`，拒绝超过 120；未带 execution 的更新保留旧绑定；skillIds 必须已存在且去重；tools 去重去空；颜色空时保留旧值 / 新岗位用调色板；首字母优先 payload，其次名称首字；revision + 1；`{ roleId }` |
| `workflow.save` | `workflowId`（或 `id`）, `name?`, `description?`, `steps?` | 流程必须已存在；可改名称（截 60）/ 说明（截 200）/ steps；steps 必须是非空数组，kind 只能为六种、无重复且六种齐全，每个 title 必填并截 44，roleId 可选且必须存在，instruction 截 2000；revision + 1；`{ workflowId, revision }`。服务端不额外限制步骤顺序，界面只开放前四步调序 |
| `model.catalog` | 无 | 只读返回 `{ available, providers:[{id,name,models:[{id,name}]}], default, failures }`；无 bridge 时 `{ available:false, providers:[], default:null, failures:[] }`；不写状态 |
| `model.text.save` | `provider`, `model`（必填）；`label?` | 保存 `settings.textModel`（label 空则用 model）；不读取 / 返回密钥，不校验目录；`{ textModel }`（无 generationEngine） |
| `model.save` | `id?`, `name?`, `provider?`, `capability?`, `model?`, `endpoint?`, `credentialRef?`, `description?`, `note?` | id 存在则更新，不存在且无 id 时新建（name/provider 必填）；capability 为 image / video / audio / 3d，**拒绝 text**；`credentialRef` 清空则 undefined；`status = model ? 'preview' : 'not_configured'`；revision + 1；`{ modelId }` |
| `media.generate` | `skillId`, `prompt`（必填，3D 可空；≤4000 字）, `imageUrl?`（仅 3D，必须 http/https，≤8192） | Skill 必须有 `media` 规格；按 capability 找第一个非空模型档案；校验 bridge / endpoint / 凭据引用；图像和音频同步下载成功后记 succeeded，视频 / 3D 返回 pending + taskId；失败不写成功记录；`{ mediaId, status }` |
| `media.refresh` | `mediaId`（必填） | 只对 pending 记录轮询，非 pending 原样返回；需要 taskId；pending 不新提交、failed 带 error、succeeded 下载并置成功；`{ mediaId, status }` |

校验失败都为 `StudioError` 或 `HttpError`，不会改变状态。未知动作返回 `UNKNOWN_ACTION`（400）。

## 6. HTTP 层

`src/host/server.ts` 的 `createStudioHandler(engine)`：

| 路径 | 方法 | 行为 |
| --- | --- | --- |
| `/creator-studio/api/snapshot` | GET | `sendJson(200, snapshot)`；快照带运行态 `executionCatalog`（不落盘）；`Cache-Control: no-store` |
| `/creator-studio/api/action` | POST | 读取 JSON（最多 1 MiB，按字节累计）、要求对象、`type` 为非空字符串；`payload` 为非数组对象，否则 `{}`；调 `engine.dispatch` |
| `/creator-studio/api/export/:id` | GET | `decodeURIComponent(id)` → `readExport` → 下载 JSON 版本校验记录，`Content-Type: application/json; charset=utf-8`，文件名用记录的 `<exportId>.json`；不再是 UI 的主下载入口 |
| `/creator-studio/api/export/:id/files/:key` | GET | `decodeURIComponent` 后 → `readExportFile` → 下载发布 TXT；`Content-Type: text/plain; charset=utf-8`，`Content-Disposition: attachment; filename="<记录文件名>"`，`Cache-Control: no-store`；key 为渠道 ID 或 `manifest`；非 GET → 405 `Allow: GET`，文件缺失 / 未绑定 → 404 |
| `/creator-studio/api/export/:id/media/:key` | GET | `readExportMedia` → 按 `ExportMediaFile.mime` 返回原始字节，attachment，文件名用导出副本名；同样带 `no-store` / `nosniff`；非 GET 405，缺失 / 未绑定 404 |
| `/creator-studio/api/export/:id/package.zip` | GET | `readExportArchive` → `application/zip`，attachment 文件名 `<exportId>-publish-pack.zip`；缺失 / 旧导出无发布文件 404，非 GET 405 |
| `/creator-studio/api/media/:id` | GET | 按 `mediaId` → `readMedia` → 返回原始字节；`Content-Type` 为记录 MIME（图像 PNG / 音频 WAV / 视频 MP4 / 3D `application/zip`），`Content-Disposition: inline`（3D 为 `attachment`，文件名用记录 fileName），`Content-Length`、`Cache-Control: no-store`、`X-Content-Type-Options: nosniff`；找不到记录 / 文件 404 |
| 其他 | 任意 | 404 `NOT_FOUND` |

- 同时接受带前缀的完整路径与仅后缀（`/snapshot` 等），兼容路由实现传入不同形态的 `req.url`；实际注册的是带前缀的前缀路由。
- 错误映射：`HttpError` / `StudioError` 的 code → `NOT_FOUND` 404；`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED` 409；`CORRUPT_STATE` / `IO_ERROR` 500；`PAYLOAD_TOO_LARGE` 413；其余 `StudioError` 400（含 `MODEL_*`、`MEDIA_*` 与 `EMPTY_RESPONSE` / `ABORTED`）。`StudioError` 的 500 仍返回其具体消息；非 `StudioError` 的 500 对外只返回「工作台内部错误，请稍后重试。」并 `console.error` 原始错误。未知异常 → 500 `INTERNAL_ERROR`。
- 方法不允许时 405，并带 `Allow` 头（GET/POST 按路径）。
- 响应带 `X-Content-Type-Options: nosniff`；JSON 写入 `Content-Length`。没有 CORS 头：客户端与 DSH 页面同源。
- `createStudioRoute(engine, path = '/creator-studio/api')` 返回 `{ kind: 'prefix', path, auth: 'required', handler }`。`auth` 由 DSH 的 webServer 处理。

## 7. 客户端结构

- `factory.tsx`：`NAV_ITEMS`（总览、内容、素材库、创作流、岗位、Skill、模型与渠道）；`App` 状态包括 snapshot / loading / loadError / busy / toast / view / projectId / newProjectOpen；`runAction(type,payload?,success?)` 是唯一写入口，带 `busyRef` 防重入，成功后替换 snapshot 并按需 toast，失败捕获并显示错误 toast、返回 null；`refresh` 类似；`notify` 与自动消失的 toast。顶栏 pill 固定显示「DSH 模型」，busy 时「处理中…」；UI 不提供本地模板或引擎切换。主区 `.cs-scroll` 的 ref 在 `view` / `projectId` 变化时把 `scrollTop` 复位为 0，避免长详情滚动后切页仍停在旧偏移。素材库页接入 `api.mediaUrl`，详情页接入媒体 URL / 导出的单个素材与 ZIP URL。
- `pages-content.tsx`：`ProjectBoard` + 生产总览（KPI 入口、五列阶段、最近导出 / 动态）、内容库（搜索、状态筛选、渠道筛选、列表 / 看板切换）、`ProjectDetailPage`（含渠道素材托盘、导出 ZIP / 素材链接）、`AssetPickerModal`，以及新建 / 编辑母稿 / 编辑渠道稿 / 确认弹窗。详情页把 `master`、渠道 `variants`、`review`、`approval`、导出记录与 `attachments` 映射为布局；生成标签显示 `modelLabel`，没有时种子示例显示「示例内容」、其余显示「DSH 模型」；渠道 tab 显示「需更新」与过期提示；提供「重新生成」和「定位过期渠道」；`NewProjectModal` 在创建成功但生成失败时保留已建选题与弹窗，让用户打开选题后再处理。
- `pages-studio.tsx`：`FlowsPage`（流程下拉、名称、六步按钮、深色 inspector、前四步 ↑↓ 调序、保存与最近运行；步骤 chips 显示岗位 + 继承环境；岗位字段下只读显示「执行绑定（继承自岗位「…」）」的环境 / Agent，不提供节点级环境选择器）、`RolesPage` + `RoleEditorModal`（岗位卡显示执行环境与 Agent；弹窗有 `岗位执行环境` / `岗位 Agent` 下拉：环境来自 `snapshot.executionCatalog`，Agent 第一项跟随环境默认，broken 项禁用，保留当前不在目录中的已保存 id；保存 payload 带 `execution`；提示工作流始终在 DSH 中运行，逐节点调度尚未接入）、`SkillsPage` + `SkillDebugModal` + `MediaRunModal` / `MediaArtifact`、`AssetsPage` + `AssetBindModal` + `MediaGenerateModal`（按类型 / 已使用筛选、真实预览、使用位置 chips、用于项目、生成入口）、`CapabilitiesPage`（顶部「工作流执行环境」区显示 DSH 执行宿主、岗位可绑定目标环境、真实 Agent Presets chips / 默认 / 不可用 / 未连接状态；其下「文本模型」区单张 DSH 模型卡、`TextModelModal`、媒体模型档案 `MediaModelModal`、只读渠道规则；无本地模板 / 切换按钮）。`SkillsPage` 可按全部 / 文本 / 媒体筛选，选中项、草稿文本与 debug 打开状态为本地 state；`MediaRunModal` 按媒体 Skill 展示默认提示词、口播文本或参考图 URL，调用 `media.generate` 提交，pending 时 4 秒后首次自动 `media.refresh`、随后每 5 秒，卸载 / 非 pending 时清除定时器，另有「刷新状态」按钮；成功后用 `api.mediaUrl(mediaId)`（fallback `/creator-studio/api/media/:id`）显示真实 `<img>` / `<video controls>` / `<audio controls>` / 3D 文件包，显示大小 / 规格 / 任务状态与下载链接，并可按历史记录切换。`diffSummary` 是 LCS 简化实现，只用于显示差异计数，不参与保存。
- `core.tsx`：`Icon`（本地 SVG path 表，无外部图标包）、`Badge` / `StatusBadge` / `RoleAvatar` / `ChannelChip` / `SegmentedControl` / `Switch` / `ScoreRing` / `PageHeading` / `Field` / `Modal` / `ProjectMiniRow` / `ProjectRowBig` / `channelFor` / `stableContentOf` / `isSkillDraftChanged`。
- `format.ts`：状态文案、`relativeTime`、`issueBadge`、`stageIndex` 等纯函数。
- 所有 UI 可见文本为简体中文；没有接入 Client locale 动态切换（插件元数据有中英双语）。属于已知限制。
- 设计系统：根目录 `DESIGN.md` 是唯一视觉 / 交互规范，`docs/UI-ACCEPTANCE.md` 是真实窗口截图与逐页判定证据；`test/design-contract.test.ts` 核对 DESIGN.md token 与 `styles.ts` 的一致性、`.cs-btn` 链接按钮颜色不被 `.cs-shell a` 覆盖、截图门禁引用和 47 张已提交截图的有效性。v2 颜色 / 字体 / 圆角 / 间距 token 集中在 `.cs-shell` 顶部，页面与组件只消费 `var(--cs-*)` 和共享 `.cs-*` 类；执行环境区与只读执行绑定复用现有卡片 / chip / scope 语言，只新增少量 `.cs-execution*` / `.cs-flowExecution` 类；全局 token 修改必须重截所有受影响页面。

### 可访问性与交互

- `Modal`：`role="dialog"`、`aria-modal="true"`、`aria-labelledby` 指向标题；打开后聚焦 dialog，Tab / Shift+Tab 在可聚焦元素间循环，Escape 关闭，点击遮罩关闭（点击内容不关闭），卸载时把焦点还给打开前的元素。没有单独的背景滚动锁。
- `aria-label` 覆盖侧栏、刷新、返回、表单字段、渠道选择、确认备注、搜索、预览样例等；自定义 tab 有 `role="tablist"` / `role="tab"` / `aria-selected`；流程步骤按钮有 `aria-pressed`。
- 响应式断点：1120px / 860px / 620px（外加 v2 的 1280px 页面宽度约束）；尊重 `prefers-reduced-motion`。真实窗口只验收了桌面宽度，窄屏只有样式 / 单测约束。
- 固定浅色主题；Retool 暖炭 / 骨白视觉与旧 v1 的覆盖样式都在 `styles.ts`，不要新增平行主题。token 为 `--cs-*`；旧的 `--dsw-alias-*` 不再作为主题来源。

## 8. 明确不在本实现中的内容

- 逐节点真实 Agent 调度 / 跨执行环境派发 / 结果回收 / DSH Agent Session 建立 / 工具调用 / Agent Preset 编译；本轮只落位岗位 `execution` 配置模型、目录读取、保存与只读继承，文本仍只做一次性 `llm.stream`，媒体只调用四个初始 Ark Skills 的官方固定接口，不写会话日志，不提供任意供应商 Key 或任意请求体编辑。当前目标环境只有 DSH；本地 / 远端 Claude Code、Codex 未接入。
- 图片 / 视频 / 音频 / 3D 生成只支持第 3.3 节列出的固定能力与参数；生成素材可挂到项目渠道并随发布包导出为原件副本，但不支持上传、参考图编辑、图生视频、取消 / 重试队列、批量生成、裁切 / 转码 / 富媒体编辑、素材角色 / 排序或标签搜索；媒体模型档案不能自定义任意路由或 protocol。
- 社交平台发布、OAuth、定时任务、平台指标回流。
- 多用户、权限、并发文件锁、审计日志、多人审批流、成本账本。
- 内容版本历史 / 撤销、导出包删除 / 批量操作、渠道规则 UI 编辑、Skill 新建 / 删除 / 导入、岗位删除、主题 / 语言切换。
- 创作流六阶段增删 / 任意后两步重排 / 条件分支 / 循环 / 重试 / 后台调度；现有流程只影响提示词上下文与派生运行记录，不是可执行工作流引擎。
- 外部数据库；只有本地 JSON 文件、`media/` 文件与最新 v4 结构，不迁移旧数据。媒体产物仅在本机，不承诺云端持久化或成本 / 余额查询。

这些限制同时写在 README 与插件元数据 `meta.description` 中；如果后续增加能力，必须同步更新这里和测试。

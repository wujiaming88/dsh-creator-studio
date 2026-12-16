# 实现说明（数据结构 v3）

本文档描述**已经实现并经过测试**的行为。产品调研与远期方案在 [design/](design/README.md)，不要把它们当作当前能力。当前包版本仍为 `0.1.0`，本地数据 `StudioData.version = 3`。v3 在数据上新增真实媒体生成记录与媒体库；v2 视觉方向不变。

## 1. 进程与入口

- **Host**：`src/index.ts` 导出 `name = 'creator-studio'`、`inject = ['webServer']`、`apply(ctx, config)`。
  - `config.studioRoot`：数据根目录；未提供时若设置了 `DSH_PROFILE_DIR` 则为 `<profile>/data/creator-studio`，否则为 `~/.dsh/creator-studio`。
  - `config.apiPath`：默认 `/creator-studio/api`；必须以 `/` 开头，尾斜杠会被去掉；空或仅 `/` 时回退默认值。
  - `apply` 从 `ctx.get('llm')` 与 `ctx.get('modelController')` 取可选的 DSH 服务，经 `createDshLlmBridge` 生成 `LlmBridge | null`；另取可选的 `ctx.get('credentials')` 注入 `createMediaBridge` 的 `MediaBridge | null`。没有 `llm.stream` 时文本 bridge 为 null，本地模板路径可用；没有凭据服务时媒体 bridge 仍可创建（只依赖显式注入的 store 或环境变量 fallback），缺少引用值时返回 `MEDIA_CREDENTIAL_MISSING`，不会假装调用成功。
  - `apply` 创建 `StudioEngine` 与 `createStudioRoute`，通过 `ctx.effect(() => ctx.webServer.register(route))` 注册；返回的清理函数会注销路由。
  - 没有导入 DSH 运行时内部模块；构建产物是独立 ESM。DSH 服务仅通过公开的 `ctx.get(...)` 可选取得。
- **Client**：`src/client/factory.tsx` 创建 `App`、`Icon` 与测试可注入的 `__components`；`src/client/bootstrap.ts` 以包名调用 `window.__ModuleLoader__.load({ id, factory })`，`factory` 从 `react` 取 React。
  - `apply(ctx)`：`slots.inject('main', () => slots.register({ name: 'main', key: 'creator-studio' }, App))`；`slots.inject('sidebar.panellist', () => slots.register({ name: 'sidebar.panellist', id: 'creator-studio', order: 12, label: '自媒体工作台' }, StudioIcon))`。
  - 页面用 `fetch` 调同源 `/creator-studio/api`。`createApi(fetcher, base)` 可在测试中注入。
  - 所有样式在 `STUDIO_CSS` 中，以组件内 `<style>` 注入、随卸载移除；v2 token 在 `.cs-shell` 顶部定义，当前固定浅色 Retool 主题。
- **构建**：`scripts/build.mjs` 用 esbuild 分别产出 `dist/index.js`（ESM、platform node）与 `dist/client.js`（IIFE、platform browser、JSX classic runtime）。`dist/` 已提交，便于把仓库目录直接安装为插件。

## 2. 数据模型

类型定义在 `src/shared/types.ts`。

`StudioData`（`studio.json`，`version: 3`）包含：

| 字段 | 内容 |
| --- | --- |
| `channels` | `ChannelPack[]`：id / 名称 / 平台 / 描述 / 颜色 / 标题上限 / 正文最小与最大长度 / 最少话题标签 / 规则文案。只读。 |
| `models` | `ModelProfile[]`：能力 `text \| image \| video \| audio \| 3d`，状态 `ready \| preview \| not_configured`，可选 `model` / `endpoint` / `credentialRef`，以及 `revision` / `updatedAt`。seed 含一个本地文本模型档案与四个真实 Ark 媒体档案（`provider: 'ark'`、默认端点、`credentialRef: 'ARK_API_KEY'`）；媒体档案可由 UI 编辑，一个媒体 Skill 按能力取第一个模型 ID 非空的档案。 |
| `media` | `MediaGeneration[]`：真实媒体生成记录（见 3.3），按 `unshift` 新在前；id、skillId / skillName / capability / provider / model / modelLabel / endpoint / credentialRef、prompt（3D 另存 `sourceImageUrl`）、status、taskId、fileName / format / mime / bytes / width / height / durationMs / usage、error、createdAt / updatedAt / completedAt。`endpoint` 与 `credentialRef` 只在本地存储，不含密钥值。 |
| `skills` | `Skill[]`：`draft`、稳定版本 `stableVersion`、`stableHistory`、`versions[]`（内容 + note + 时间） |
| `roles` | `RoleProfile[]`：名称、标签、说明、工作指令、绑定的 Skill / 工具、颜色、首字母、revision |
| `workflows` | `Workflow[]`：id / 名称 / 说明 / 六个 `WorkflowStep` / revision / updatedAt。每步有 `kind`、`title`、可选 `roleId`、`instruction`。kind 固定为 research、master、adapt、review、confirm、export。 |
| `settings` | `{ generationEngine: 'local' \| 'dsh', textModel: TextModelSelection \| null }`；`textModel` 只保存 `{ provider, model, label }`。 |
| `projects` | 选题：状态、母稿、渠道稿（`stale?`）、review、approval、runId、exportId；可选 `workflowId`、`workflowSnapshot`、`generation`、`masterRevision`、`isSample`。 |
| `runs` | 每次生成创建的六步运行记录；`refreshRun` 从项目状态与对应流程派生步骤状态与提示；记录 `workflowId / workflowName / workflowRevision / engine / modelLabel`。 |
| `activities` | 最近 60 条动态（新在前）；kind 包含 project / review / approval / export / skill / role / workflow / model / media。 |
| `exports` | 导出记录：projectId、版本号、JSON 校验文件哈希 / 文件名 / 字节数，以及 `publishFiles`（manifest 与各渠道 TXT 的 key / kind / 文件名 / 字节数）。旧记录可以没有 `publishFiles`。 |

`Project.status`：`idea`（待生成）→ `in_review`（待确认）或 `needs_changes`（待修改）→ `approved`（已确认）→ `exported`（已导出）。

`Project.generation`（`GenerationSnapshot`）：`engine`（local / dsh）、`workflowId / workflowName / workflowRevision`、可选 `modelLabel / provider / model / usage`、`generatedAt`。只有 DSH 生成成功才写入 provider / model / usage。

初始数据由 `src/host/seed.ts` 的 `createSeedData(now, makeId)` 提供：3 个示例选题（in_review / approved / idea）、6 个岗位、10 个 Skill（6 个 v2 文本 Skill 中 3 个草稿与 stable 不同，加 4 个初始媒体 Skill）、3 个内置渠道、5 个模型档案（本地文本模板 + 4 个 Ark 媒体）、3 个内置创作流、默认 `settings = { generationEngine: 'local', textModel: null }`、若干 run 与 activity；`exports` 与 `media` 初始为空。岗位「视觉制作 / 短视频制作」的工具与说明已指向真实 Seedream / Seedance 媒体 Skills。

### v1 / v2 → v3 升级

`StudioEngine.load()` 接受 `version: 1`、`2` 或 `3` 的既有结构；`upgradeStudioData` 在每次加载时幂等运行，并比较升级前后的 JSON，有变化就写回（所以同版本 profile 也能收到修正文案，如本轮的旧岗位文案）。读到 v1 时：

- `version` 先设为 2，补齐 `workflows = defaultWorkflows(now)` 与 `settings`（默认 local、无文本模型）；
- 给缺少 `workflowId` 的旧项目填第一个流程 id，已有内容、确认、导出与 Skill 历史保持不变；
- 补齐模型的 `revision = 1` 与 `updatedAt = now`（v2 文件缺这些字段时也补齐）；
- 然后统一升级到 v3：保证 `media` 为数组，调用 `ensureMediaLibrary(data, now)` 补齐 4 个媒体 Skills 与 4 个 Ark 模型档案、移除 v2 未改动的旧占位槽。未改动的旧岗位说明 / 工具（`图片能力槽（未连接）` / `视频能力槽（未连接）`）替换为真实媒体 Skills 并 bump revision；用户改过的岗位描述或其他岗位保持原样。真实 profile 的 v2 → v3 升级、媒体记录与岗位文案写回已在 DSH 窗口验证。
- 旧项目没有 `workflowSnapshot` / `generation` 时，运行与导出按当前工作流 / 本地模板回退；不会假装它们曾由 DSH 模型生成。

### 持久化与并发

- 状态文件：`<studioRoot>/studio.json`；导出目录：`<studioRoot>/exports/`；媒体目录：`<studioRoot>/media/`。
- `StudioEngine.init()` 单飞（single-flight）；读取时：
  - JSON 坏或结构不符合（version 为 1/2/3 且各必需集合为数组）→ `StudioError(..., 'CORRUPT_STATE')`。
  - 文件不存在（`ENOENT`）→ 创建 seed 并写盘。
  - 其他读失败 → `IO_ERROR`。
- `dispatch` 通过内存 Promise 队列串行。每次：`clone(data)` → `applyAction`（可能等待模型）→ 写临时文件（`studio.json.<pid>.tmp`）→ `rename` 覆盖 → 才替换内存状态并返回 `{ snapshot, result }`。动作抛错或写盘失败不会提交新状态。成功结果若为 `undefined`，对外规范为 `null`。
- `snapshot()` 等待初始化与队列中的待处理写入后返回 `structuredClone`。
- 这是**单进程**写协调；没有文件锁或多实例协调。

## 3. 生成、媒体与审稿

### 3.1 本地模板生成

`buildContent({ title, brief, angle, channelIds, channels, now, makeId })`：

- 同一输入、同一时钟与 ID 工厂得到相同文本（ID 与时间戳会变）。
- 标题 trim 后为空回退「未命名选题」；brief 为空回退围绕选题的固定句；thesis 取 angle 的首句，空则取 brief 首句，再空则固定句。
- 母稿：背景开场（取简报首句，避免与 thesis 重复）+ 三个拆解问题 + 一次收束判断 + 行动结尾；来源卡最多包含简报中的 3 个 URL，并始终追加一张「项目简报」卡。
- 渠道分支：
  - 小红书：限长标题（默认 20）、图文结构、标签 `#内容创作 #AI工作流 #效率工具`；
  - X：限长标题（默认 80）、正文 clamp（默认 280）、标签 `#CreatorEconomy #Workflow`；
  - B 站：标题前缀 `【深度拆解】`（默认 80）、长正文、无标签；
  - 其它渠道 id：通用简报式结构。
- 若传入渠道定义，则按 `minBody` 循环补「补充说明：<brief>」（最多 20 次）直至达到最小长度或次数上限，再按 `maxBody` 裁剪；标签按 `minHashtags` 补 `#话题N`。如果 `maxTitle` 为 0 等极端规则导致无法满足审稿，会由审稿产生硬问题并进入 `needs_changes`。
- `buildVariantFromMaster` 为单渠道重生成提供本地实现：保留当前母稿的核心判断 / 正文事实，按同一渠道规则重建一个 variant。它不读取岗位 / Skill / 流程指令。

本地模板调用时不读取 `workflows.steps[].instruction`、岗位指令或 Skill 文本；生成时仍记录 `workflowSnapshot`、`generation.engine = 'local'` 与 masterRevision 递增。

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
4. 成功才写入项目：母稿、按本次渠道生成的 variants、`stale: false`、`workflowSnapshot`、`generation`（engine dsh、provider、model、modelLabel、usage、time），`masterRevision + 1`，重新规则审稿，清除旧 approval 与 exportId，新建 run。模型输出不会自动通过确认。

失败路径：

- 未选择文本模型：`MODEL_NOT_CONFIGURED`；
- 没有 bridge：`MODEL_UNAVAILABLE`；
- bridge / provider 抛出的 `LlmCallError` code（默认 `LLM_ERROR`，空响应 `EMPTY_RESPONSE`，被中止 `ABORTED` 或 failure code）经 `StudioError` 原样抛出；
- JSON / 字段 / 缺渠道等：`MODEL_OUTPUT_INVALID`；
- 其他错误：`MODEL_ERROR`。
- 任何失败都不替换当前 `data`，不写盘，**不静默回退本地模板**。新建选题时若生成失败，选题本身已创建（弹窗保留并给「打开选题」）。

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

- **初始库与迁移**：`media-library.ts` 定义 4 个初始媒体 Skills（text 只是使用说明，API 绑定在 Host 代码与模型档案）和 4 个默认 Ark 档案（端点 `https://ark.cn-beijing.volces.com/api/v3`、凭据引用 `ARK_API_KEY`、`status: 'preview'`）。`ensureMediaLibrary` 幂等补缺；仅删除未改动的 `model-cover-slot` / `model-video-slot` 旧占位；同名 / 同 provider+model+capability 已存在时不覆盖用户自定义档案。初始 Skills 默认 `media.defaultPrompt`，3D default prompt 为空，需 UI 填公网参考图 URL。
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

- `project.generate`：按当前 `settings.generationEngine` 走本地模板或 DSH 模型；覆盖母稿 / 渠道稿 / review，清 `approval`、删 `exportId`，创建新 run 并设为 `project.runId`。所有新生成的 variants `stale: false`。通常进入 `in_review`；审稿有硬问题时为 `needs_changes`。每次生成都会新建 run。
- `project.updateMaster`：非 `idea` 项目会先把**所有** variants 标为 `stale = true`，`masterRevision + 1`，然后 `revalidate` —— 重新审稿、按错误置状态、清 approval / exportId、更新时间并刷新 run。`idea` 项目的母稿编辑只记录字段与 activity，不生成、不标 stale。
- `project.updateVariant`：更新标题 / 正文 / 标签；`revalidate` 会清 approval / exportId。**不会清除 stale**，也不能替代单渠道重生成。
- `project.regenerateVariant`：仅接受当前 `project.channelIds` 中的渠道。用当前母稿在本地或 DSH 路径下只生成并替换该 channel 的 variant，置 `stale: false`，更新 workflowSnapshot / generation（DSH 含 usage）；随后 `revalidate` 整个项目，返回 `remainingStale`。若还有其他过期渠道，项目仍为 `needs_changes`，确认继续被 `stale_variant` 阻塞。渠道在 DSH 路径下必须返回该渠道的 variant，否则不写回。
- `project.review`：禁止直接审稿 `idea`；重新评估；有硬问题 → `needs_changes` 并清除 approval / exportId；之前为 `needs_changes` 且已修复（包括要清 stale 后）→ `in_review` 并清 approval；`approved` / `exported` 且无错误时保持原状态（仅更新 review 与时间）。已有审批若仍处于 approved / exported 状态且通过 review，不会被清除。
- `project.requestChanges`：只允许 `in_review` → `needs_changes`，清 approval / exportId，改时间、刷新 run。
- `project.approve`：只允许 `in_review`；随后 `countErrors(review) > 0` → `REVIEW_BLOCKED`；`!review` → `REVIEW_REQUIRED`；写 `{ by, at, note }`（by 空则「本地创作者」），置 `approved`，刷新 run。没有多人审批 / 会签。
- `project.export`：只允许 `approved`。

`runs` 的六步由流程步骤派生：research / master 在已生成后为 done；adapt 有过期渠道时为 error（提示 n 篇需要重新生成）；review 看硬问题；confirm 在 in_review 时 active、approved/exported done；export 在 approved active / exported done。运行记录只是派生视图。

### 3.6 随机 ID 与时钟

生产环境使用 `crypto.randomUUID` 与 `Date.now`；测试可注入 `makeId` / `now`，以便断言。所有时间戳是 ISO 字符串。

## 4. 发布稿导出与 JSON 校验记录

`project.export` 仅允许 `approved`：

1. 生成 `exportId`（默认 `export_<12位随机十六进制>`），先 clone 当前 project 作为 `baseBundle.project`（包内状态为 `approved`）。
2. `baseBundle` 含 `format: 'dsh-creator-studio.export'`、`formatVersion: 1`、`exportedAt`、`project`、选中 `channels`、`approval`、`review`、完整 `workflow` 快照（优先 `workflowSnapshot`，否则当前项目流程）、`generation`（旧数据为 `null` 或本地引擎快照）。
3. `contentHash = sha256(JSON.stringify(baseBundle))`；再加 `generator: 'dsh-llm' | 'studio-local-template-engine'`，连同末尾换行写入 `exports/<exportId>.json`。
4. `src/host/publish-export.ts` 的 `buildPublishExport` 为每个有 variant 的选中渠道生成 UTF-8 `.txt`：文件头含项目标题、渠道名、版本、导出编号、确认人与确认时间（北京时间）；`【标题】` 后放 variant.title；`【正文（含话题标签）】` 后放已确认正文，并只补正文中不存在的标签（已有标签行尾则合并到同一行，不重复）。另生成 `manifest`：确认备注、各渠道文件名 / 标题与正文字数 / 标签数、复制说明，以及不会自动发布、不含未绑定媒体文件的边界说明。
5. 发布 TXT 写入 `exports/<exportId>-<key>.txt`（key 为渠道 ID，清单为 `manifest`）；`ExportRecord.publishFiles` 只保存元数据，不把正文塞进 `studio.json`。同一项目再次从 approved 状态导出则 version 递增（正常情况下导出后状态变为 exported，需重新修改 / 确认后才能再次导出）。
6. `ExportRecord` 同时记录 JSON 文件字节数与文件 SHA-256；项目置 `exported`、写入 `exportId`、刷新 run、记 activity。

`readExport(exportId)` 找不到记录抛 `NOT_FOUND`；文件名经 `safeFilePart`（`basename` 一致且不含 `..`）检查，否则抛「导出文件名不安全。」。`readExportFile(exportId, fileKey)` 只在对应导出记录的 `publishFiles` 里按 key 查文件名（不接受任意路径），再读取 TXT；导出记录或 key 不存在抛 `NOT_FOUND`「找不到这个发布文件。」，记录存在但文件不在磁盘抛 `NOT_FOUND`「发布文件不存在。」，非法文件名同样经过安全校验。旧导出没有 `publishFiles` 时 `readExportFile` 返回 `NOT_FOUND`，但旧 JSON `readExport` 仍可用。

Client 详情页「确认与导出」在已确认状态提供「导出发布文件」；导出后先列出每个渠道 TXT 与发布清单的下载链接（带字节数），JSON 收进默认折叠的「版本校验记录（JSON）」。旧记录没有 `publishFiles` 时单独显示「校验记录」及旧版 JSON 导出说明，不伪装成新发布稿。

## 5. 动作表（`POST /action`，共 21 个）

所有动作返回 `{ snapshot, result }`；下表仅列 `result` 与关键约束。`payload` 不是对象时按 `{}` 处理；字符串字段非字符串按空处理（必填项会因此报 `VALIDATION_ERROR`）。

| type | payload | 约束与 result |
| --- | --- | --- |
| `project.create` | `title`（必填）, `brief?`, `angle?`, `channelIds`（必填，非空、已配置、去重）, `workflowId?` | 新建 idea，置顶项目列表；未指定流程用列表第一个；`{ projectId }` |
| `project.generate` | `projectId`, `channelIds?`, `workflowId?` | 按当前 settings 生成；覆盖并清旧确认；`channelIds` 可改所选渠道；`{ projectId, runId, engine, workflowId }`；失败见 3.2 |
| `project.regenerateVariant` | `projectId`, `channelId`（必填） | 仅该项目已选渠道；本地或 DSH 只替换该渠道，`stale: false`；其余仍过期需再处理；`{ projectId, channelId, variantId, remainingStale }` |
| `project.review` | `projectId` | 不得为 idea；更新 review 与状态；`{ projectId }` |
| `project.updateMaster` | `projectId`, `title?`, `brief?`, `angle?`, `thesis?`, `body?` | `title` 出现时不能为空（截断 120）；非 idea 将所有 variants 置 stale 并 revalidate；`{ projectId }` |
| `project.updateVariant` | `projectId`, `variantId`, `title?`, `body?`, `hashtags?` | 标签去空并补 `#`；revalidate；不清 stale；`{ projectId, variantId }` |
| `project.requestChanges` | `projectId` | 仅 in_review；清 approval / exportId；`{ projectId }` |
| `project.approve` | `projectId`, `by?`, `note?` | 仅 in_review 且 0 硬问题；`{ projectId }` |
| `project.export` | `projectId` | 仅 approved；`{ projectId, exportId }` |
| `skill.saveDraft` | `skillId`, `content`（必填非空） | 只改 draft 与更新时间；`{ skillId }` |
| `skill.publish` | `skillId`, `note?` | draft 非空且与 stable 不同；新版本号 = 当前最大版本 + 1；更新 stableVersion / stableHistory / draft；note 默认「发布新版本」；`{ skillId, version }` |
| `skill.rollback` | `skillId` | 要求 stableHistory 至少 2 项；弹出最后一项并回到新的末项；版本记录缺失 → `CORRUPT_STATE`；`{ skillId, version }` |
| `skill.debug` | `skillId`, `sample?`, `content?` | 只读本地预览；`content` 为非空字符串时按其统计当前编辑内容（无需先保存），否则读已保存 `draft`。返回 `{ skillId, mode: 'local_preview', stableVersion, draftChanged, sampleCharacters, previewCharacters, trace[4], output }`；不调模型、不写状态、不建项目 |
| `role.save` | `id?`, `name?`, `tagline?`, `description?`, `instructions?`, `skillIds?`, `tools?`, `color?`, `initials?` | 有 id 必须存在；无 id 新建且 name 必填；skillIds 必须已存在且去重；tools 去重去空；颜色空时保留旧值 / 新岗位用调色板；首字母优先 payload，其次名称首字；revision + 1；`{ roleId }` |
| `workflow.save` | `workflowId`（或 `id`）, `name?`, `description?`, `steps?` | 流程必须已存在；可改名称（截 60）/ 说明（截 200）/ steps；steps 必须是非空数组，kind 只能为六种、无重复且六种齐全，每个 title 必填并截 44，roleId 可选且必须存在，instruction 截 2000；revision + 1；`{ workflowId, revision }`。服务端不额外限制步骤顺序，界面只开放前四步调序 |
| `model.catalog` | 无 | 只读返回 `{ available, providers:[{id,name,models:[{id,name}]}], default, failures }`；无 bridge 时 `{ available:false, providers:[], default:null, failures:[] }`；不写状态 |
| `model.text.save` | `provider`, `model`（必填）；`label?` | 保存 `settings.textModel`（label 空则用 model），并把 `generationEngine` 设为 `dsh`；不读取 / 返回密钥，不校验目录；`{ textModel, generationEngine: 'dsh' }` |
| `model.save` | `id?`, `name?`, `provider?`, `capability?`, `model?`, `endpoint?`, `credentialRef?`, `description?`, `note?` | id 存在则更新，不存在且无 id 时新建（name/provider 必填）；capability 为 image / video / audio / 3d，**拒绝 text**；`credentialRef` 清空则 undefined；`status = model ? 'preview' : 'not_configured'`；revision + 1；`{ modelId }` |
| `settings.save` | `generationEngine`（`local` 或 `dsh`） | 切 `dsh` 要求已有 textModel 且 bridge 可用，否则 `MODEL_NOT_CONFIGURED` / `MODEL_UNAVAILABLE`；`{ settings }` |
| `media.generate` | `skillId`, `prompt`（必填，3D 可空；≤4000 字）, `imageUrl?`（仅 3D，必须 http/https，≤8192） | Skill 必须有 `media` 规格；按 capability 找第一个非空模型档案；校验 bridge / endpoint / 凭据引用；图像和音频同步下载成功后记 succeeded，视频 / 3D 返回 pending + taskId；失败不写成功记录；`{ mediaId, status }` |
| `media.refresh` | `mediaId`（必填） | 只对 pending 记录轮询，非 pending 原样返回；需要 taskId；pending 不新提交、failed 带 error、succeeded 下载并置成功；`{ mediaId, status }` |

校验失败都为 `StudioError` 或 `HttpError`，不会改变状态。未知动作返回 `UNKNOWN_ACTION`（400）。

## 6. HTTP 层

`src/host/server.ts` 的 `createStudioHandler(engine)`：

| 路径 | 方法 | 行为 |
| --- | --- | --- |
| `/creator-studio/api/snapshot` | GET | `sendJson(200, snapshot)`；`Cache-Control: no-store` |
| `/creator-studio/api/action` | POST | 读取 JSON（最多 1 MiB，按字节累计）、要求对象、`type` 为非空字符串；`payload` 为非数组对象，否则 `{}`；调 `engine.dispatch` |
| `/creator-studio/api/export/:id` | GET | `decodeURIComponent(id)` → `readExport` → 下载 JSON 版本校验记录，`Content-Type: application/json; charset=utf-8`，文件名用记录的 `<exportId>.json`；不再是 UI 的主下载入口 |
| `/creator-studio/api/export/:id/files/:key` | GET | `decodeURIComponent` 后 → `readExportFile` → 下载发布 TXT；`Content-Type: text/plain; charset=utf-8`，`Content-Disposition: attachment; filename="<记录文件名>"`，`Cache-Control: no-store`；key 为渠道 ID 或 `manifest`；非 GET → 405 `Allow: GET`，文件缺失 / 未绑定 → 404 |
| `/creator-studio/api/media/:id` | GET | 按 `mediaId` → `readMedia` → 返回原始字节；`Content-Type` 为记录 MIME（图像 PNG / 音频 WAV / 视频 MP4 / 3D `application/zip`），`Content-Disposition: inline`（3D 为 `attachment`，文件名用记录 fileName），`Content-Length`、`Cache-Control: no-store`、`X-Content-Type-Options: nosniff`；找不到记录 / 文件 404 |
| 其他 | 任意 | 404 `NOT_FOUND` |

- 同时接受带前缀的完整路径与仅后缀（`/snapshot` 等），兼容路由实现传入不同形态的 `req.url`；实际注册的是带前缀的前缀路由。
- 错误映射：`HttpError` / `StudioError` 的 code → `NOT_FOUND` 404；`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED` 409；`CORRUPT_STATE` / `IO_ERROR` 500；`PAYLOAD_TOO_LARGE` 413；其余 `StudioError` 400（含 `MODEL_*`、`MEDIA_*` 与 `EMPTY_RESPONSE` / `ABORTED`）。`StudioError` 的 500 仍返回其具体消息；非 `StudioError` 的 500 对外只返回「工作台内部错误，请稍后重试。」并 `console.error` 原始错误。未知异常 → 500 `INTERNAL_ERROR`。
- 方法不允许时 405，并带 `Allow` 头（GET/POST 按路径）。
- 响应带 `X-Content-Type-Options: nosniff`；JSON 写入 `Content-Length`。没有 CORS 头：客户端与 DSH 页面同源。
- `createStudioRoute(engine, path = '/creator-studio/api')` 返回 `{ kind: 'prefix', path, auth: 'required', handler }`。`auth` 由 DSH 的 webServer 处理。

## 7. 客户端结构

- `factory.tsx`：`NAV_ITEMS`（总览、内容、创作流、岗位、Skill、模型与渠道）；`App` 状态包括 snapshot / loading / loadError / busy / toast / view / projectId / newProjectOpen；`runAction(type,payload?,success?)` 是唯一写入口，带 `busyRef` 防重入，成功后替换 snapshot 并按需 toast，失败捕获并显示错误 toast、返回 null；`refresh` 类似；`notify` 与自动消失的 toast。顶栏 engine pill 读取 `snapshot.settings.generationEngine`，显示「本地模板」或「DSH 模型」，busy 时「处理中…」。主区 `.cs-scroll` 的 ref 在 `view` / `projectId` 变化时把 `scrollTop` 复位为 0，避免长详情滚动后切页仍停在旧偏移。
- `pages-content.tsx`：v2 总览（炭黑焦点面板 + 统计 + 接下来 + 最近内容 / 动态）、内容库、`ProjectDetailPage`，以及新建 / 编辑母稿 / 编辑渠道稿 / 确认弹窗。详情页把 `master`、渠道 `variants`、`review`、`approval`、导出记录映射为布局；渠道 tab 显示「需更新」与过期提示；提供「重新生成」和「定位过期渠道」；`NewProjectModal` 在创建成功但生成失败时保留已建选题与弹窗，让用户打开选题后再处理。
- `pages-studio.tsx`：`FlowsPage`（流程下拉、名称、六步按钮、深色 inspector、前四步 ↑↓ 调序、保存与最近运行）、`RolesPage` + `RoleEditorModal`、`SkillsPage` + `SkillDebugModal` + `MediaRunModal` / `MediaArtifact`、`CapabilitiesPage`（引擎卡、`TextModelModal`、媒体模型档案 `MediaModelModal`、只读渠道规则）。`SkillsPage` 选中项、草稿文本与 debug 打开状态为本地 state；`MediaRunModal` 按媒体 Skill 展示默认提示词、口播文本或参考图 URL，调用 `media.generate` 提交，pending 时 4 秒后首次自动 `media.refresh`、随后每 5 秒，卸载 / 非 pending 时清除定时器，另有「刷新状态」按钮；成功后用 `api.mediaUrl(mediaId)`（fallback `/creator-studio/api/media/:id`）显示真实 `<img>` / `<video controls>` / `<audio controls>` / 3D 文件包，显示大小 / 规格 / 任务状态与下载链接，并可按历史记录切换。`diffSummary` 是 LCS 简化实现，只用于显示差异计数，不参与保存。
- `core.tsx`：`Icon`（本地 SVG path 表，无外部图标包）、`Badge` / `StatusBadge` / `RoleAvatar` / `ChannelChip` / `ScoreRing` / `PageHeading` / `Field` / `Modal` / `ProjectMiniRow` / `ProjectRowBig` / `channelFor` / `stableContentOf` / `isSkillDraftChanged`。
- `format.ts`：状态文案、`relativeTime`、`issueBadge`、`stageIndex` 等纯函数。
- 所有 UI 可见文本为简体中文；没有接入 Client locale 动态切换（插件元数据有中英双语）。属于已知限制。
- 设计系统：根目录 `DESIGN.md` 是唯一视觉 / 交互规范，`docs/UI-ACCEPTANCE.md` 是真实窗口截图与逐页判定证据；`test/design-contract.test.ts` 核对 DESIGN.md token 与 `styles.ts` 的一致性、`.cs-btn` 链接按钮颜色不被 `.cs-shell a` 覆盖、截图门禁引用和 30 张已提交截图的有效性。v2 颜色 / 字体 / 圆角 / 间距 token 集中在 `.cs-shell` 顶部，页面与组件只消费 `var(--cs-*)` 和共享 `.cs-*` 类；媒体生成弹窗沿用 `.cs-modal--wide` 与 `.cs-media*` 共享类，没有新主题 / 新配色；全局 token 修改必须重截所有受影响页面。

### 可访问性与交互

- `Modal`：`role="dialog"`、`aria-modal="true"`、`aria-labelledby` 指向标题；打开后聚焦 dialog，Tab / Shift+Tab 在可聚焦元素间循环，Escape 关闭，点击遮罩关闭（点击内容不关闭），卸载时把焦点还给打开前的元素。没有单独的背景滚动锁。
- `aria-label` 覆盖侧栏、刷新、返回、表单字段、渠道选择、确认备注、搜索、预览样例等；自定义 tab 有 `role="tablist"` / `role="tab"` / `aria-selected`；流程步骤按钮有 `aria-pressed`。
- 响应式断点：1120px / 860px / 620px（外加 v2 的 1280px 页面宽度约束）；尊重 `prefers-reduced-motion`。真实窗口只验收了桌面宽度，窄屏只有样式 / 单测约束。
- 固定浅色主题；Retool 暖炭 / 骨白视觉与旧 v1 的覆盖样式都在 `styles.ts`，不要新增平行主题。token 为 `--cs-*`；旧的 `--dsw-alias-*` 不再作为主题来源。

## 8. 明确不在本实现中的内容

- DSH Agent Session / 工具调用 / Agent Preset 编译；文本只做一次性 `llm.stream`，媒体只调用四个初始 Ark Skills 的官方固定接口，不写会话日志，不提供任意供应商 Key 或任意请求体编辑。
- 图片 / 视频 / 音频 / 3D 生成只支持第 3.3 节列出的固定能力与参数；不支持上传、参考图编辑、图生视频、取消 / 重试队列、批量生成、富媒体编辑或把媒体写入内容稿 / 发布包 / JSON 校验记录（媒体产物尚未绑定到项目渠道）；媒体模型档案不能自定义任意路由或 protocol。
- 社交平台发布、OAuth、定时任务、平台指标回流。
- 多用户、权限、并发文件锁、审计日志、多人审批流、成本账本。
- 内容版本历史 / 撤销、导出包删除 / 批量操作、渠道规则 UI 编辑、Skill 新建 / 删除 / 导入、岗位删除、主题 / 语言切换。
- 创作流六阶段增删 / 任意后两步重排 / 条件分支 / 循环 / 重试 / 后台调度；现有流程只影响提示词上下文与派生运行记录，不是可执行工作流引擎。
- 外部数据库；只有本地 JSON 文件、`media/` 文件与 v1 / v2 → v3 迁移。媒体产物仅在本机，不承诺云端持久化或成本 / 余额查询。

这些限制同时写在 README 与插件元数据 `meta.description` 中；如果后续增加能力，必须同步更新这里和测试。

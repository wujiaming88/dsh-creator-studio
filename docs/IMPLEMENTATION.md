# 实现说明（v0.10.0）

> v0.5.0 在 v0.3 / v0.4 的会话式架构上新增创作全生命周期、DSH 原生附件、平台规则与 Skill 上传，数据升级为 **v7**。v0.6.0 做 UX/UI 全局改版：暖纸与墨绿设计系统、待确认 / 新创作互斥视图、可见的 composer 字段标签、浅纸弹窗、两列 Bot / 平台纸卡、重分层 Skill 与记录区，并把截图证据升级为 `v06-*` + SHA-256 manifest + 人工内容复核。v0.6.1 把控件固化到 `src/client/ui-kit.tsx`；v0.6.2 只重写任务书 generation prompt；v0.7.0 新增 DSH 原生 Skill 挂载；v0.7.1 只补全验证记录。v0.8.0 新增任务书 Markdown 落盘、短执行首条消息、`creator_studio_execution_complete`、四个内置生成 Skill 与四个 DSH 原生媒体工具，数据仍为 v7。**v0.9.0 数据升级为 v8，四入口导航（创作 / Bot / Skill / 平台）**：① 删除全局「配置」页、全局 `settings.textModel`、`model.text.save` 与 `MODEL_NOT_CONFIGURED`；② 每个 Bot 带 `model: TextModelSelection | null`（`provider / model / label / reasoningEffort? / reasoningLabel?`，null = 跟随 DSH 默认），Bot 编辑弹窗从 `model.catalog` 选「模型服务 / 模型 / 推理等级」，卡片显示模型摘要；③ 任务书与执行会话传当前 Bot 的路由；Skill 创作 / 迭代 / A/B 走 DSH 默认；④ `load()` 只对真实 v7 做一次性升级：校验旧结构，把旧全局模型复制到每个 Bot 的 `model`，移除 `settings` 并写回 v8；v6 及更早仍拒绝。**v0.9.1 只修复默认模型解析**：DSH `agents.create` 需要显式 provider / model；没有 Bot 显式 route 的会话（Bot `model:null` 与 Skill 创作 / 迭代 / A/B）现在在每次启动前读取 Host 的 `agentDefaultModel.currentSelection()`，并把 provider / model / 可选 reasoningEffort 写入 `agentOptions`，不再依赖省略 `agentOptions`；数据仍为 v8，界面不变。**v0.9.2 只修复插件详情页元数据**：`locale/en.json` 的 `meta.detail` 为 `docs/DETAIL.md`，`locale/zh.json` 的 `meta.detail` 为 `docs/DETAIL.zh.md`，两份文档各是一行本地化图片 Markdown，共同引用 `docs/preview.svg`（640×300、无文字、自包含 SVG）。`package.json` 的 `files` 已包含 `docs`，无需副本；`test/plugin-detail.test.ts` 校验 locale 声明、文档存在、图片存在 / 体积 / SVG 规范与包内声明，防止再次出现「插件声明的详细介绍文件无效」。不改变界面、数据 v8、动作或模型路由。不恢复旧项目 / 工作流 / 内容库 / 导出实现，也不新增独立媒体库或旧 `media` 集合。不改变界面、数据 v8、动作或模型路由。**v0.10.0 新增主 Bot 总控，数据升级为 v9**：`StudioData` 增加 `mainBot: MainBotState | null`、`jobs: MainJob[]`、`approvals: MainApproval[]`；独立 `memory.json` 保存 `{ version: 1, entries: MemoryEntry[] }`，包含候选 / 确认 / 暂停 / 替代链 / 来源会话与任务 id。`load()` 只自动升级 **v8→v9**：保留原 Bot / Skill / 平台 / 记录并补空运行字段后写回，v7 及更早或损坏数据拒绝。12 个全局主控 / 记忆工具（`creator_studio_main_snapshot`、main_*、memory_*）只接受当前主 Bot 会话调用；`main.approval.decide` 仅由页面 / HTTP 用户触发，批准前按任务书 / Skill 草稿内容摘要重新校验，旧卡失效。主 Bot 动作、任务状态机、确认卡与记忆语义见 [MAIN-BOT.md](MAIN-BOT.md)。

## 1. 数据模型（`src/shared/types.ts`）

```ts
StudioData {
  version: 9
  roles: RoleProfile[]
  skills: Skill[]
  channels: ChannelPack[]              // 用户界面称「平台」，内部字段保持兼容
  creations: CreationRecord[]
  creationDraft: CreationDraft | null
  mainBot: MainBotState | null       // { sessionId, agentPreset, model, createdAt, updatedAt }
  jobs: MainJob[]                     // brief / execution / skill_authoring / skill_iteration / skill_compare
  approvals: MainApproval[]           // execute / publish，含 kind / status / contentDigest / creationId / skillId
  executionCatalog?: ExecutionCatalog  // 运行时目录，不写盘
}

CreationDraft {
  idea: string
  roleId: string | null
  channelIds: string[]
  attachments: CreationAttachment[]
  createdAt: string; updatedAt: string
}

CreationAttachment {
  id: string; kind: 'image' | 'file'; name: string; mediaType: string
  uploadBytes: number; createdAt: string
  image?: ImageAttachmentRef   // DSH attachments.saveImage 返回的引用 + 原始字节数在 uploadBytes
  file?: FileAttachmentRef     // DSH attachments.saveFile 返回的引用
}

CreationRecord {
  id, idea, roleId, roleName, channelIds[], channelNames[],
  attachments: CreationAttachment[],
  briefSessionId, briefAgentPreset, brief: TaskBrief | null,
  executionSessionId?, executionAgentPreset?, executedAt?,
  completedAt?, archivedAt?, createdAt, updatedAt
}
```

- **RoleProfile**（用户统一称 **Bot**；内部 `RoleProfile / roleId / roles` 不迁移）：`id, name, description, instructions, skillIds, model, revision, updatedAt, execution`；`execution = { environmentId: 'dsh', agentId: string | null }`；`model: { provider, model, label, reasoningEffort?, reasoningLabel? } | null`。名称最多 60 字，description 160 字，instructions 4000 字；新 Bot 必须名称 + 领域设定；新 Bot `model` 默认 `null`。`provider/model` 非空，label 可回退 model；`reasoningEffort` 须为字符串（trim 后 ≤80）；`reasoningLabel` 在没有 `reasoningEffort` 时忽略，有 effort 时回退 effort 文本。没有 `settings` 字段。
- **Skill**（[Agent Skills 标准](https://agentskills.io/specification) 文件夹）：`id, slug, name, description, category, icon, color, draftFiles, stableVersion, stableHistory, versions[{version, files, note, createdAt}], updatedAt`。`slug` 创建后不可变；`name` 是 Studio 显示标题；`description` 来自 `SKILL.md` frontmatter；`files: {path, content}[]` 只保存 UTF-8 文本。`draftFiles` 是当前完整文件夹快照，stable 由 `versions.find(v => v.version === stableVersion).files` 读取。`skill.upload` 新 slug 默认名称 = slug、分类 = 「上传」。
- **ChannelPack**（用户称「平台」）：`id, name, platform, format, color, context, revision, updatedAt`；`context` 为纯自然语言。运行时错误与提示中的名称统一为「平台」。
- **TaskBrief**：`title, content, submittedAt`。
- **ExecutionCatalog**（仅 snapshot）：由 Host 的 Agent Preset / 执行桥运行时生成。
- `CreationRecord.completedAt / archivedAt` 是本地生命周期时间戳；没有 `status` 字段或稿件字段。`attachments` 从 v7 起必填；旧记录不迁移。

`isStudioData` 严格校验 v9 的每个集合、草稿、附件引用、Bot `model`、主 Bot 运行字段与确认 / 任务结构；非 v8/v9 的版本、缺字段、类型不符、损坏 JSON 抛 `CORRUPT_STATE`。`load()` 遇到 v8 时校验后一次性补齐 `mainBot: null`、`jobs: []`、`approvals: []` 并写回 v9，原 Bot / Skill / 平台 / 记录 / 草稿保持不变；v7 及更早不迁移。加载 v9 时 `ensureGenerationSkills` 只补齐缺少的四个内置生成 Skill（按 id，slug 冲突时保留用户已有 Skill）；主任务与新审批数量按保留策略裁剪。首次打开空目录写入 seed v9（4 个领域 Bot 且 `model: null`、**6 个写作 / 核实 Skill + 4 个内置生成 Skill**、3 个平台、空 `creations` / `creationDraft: null`、`mainBot: null`、空 `jobs` / `approvals`）；初始 `来源核查` 与 `小红书语感` 的 `draftFiles` 与 stable 不同。任务书 Markdown 在 `<root>/briefs/`，记忆账本在 `<root>/memory.json`，不属于 `StudioData`。

## 2. `StudioEngine` 与动作表（`src/host/studio.ts`）

所有写动作都走 `dispatch({type, payload})`；内部队列串行：snapshot → 深拷贝 → 修改 → 写 `studio.json`（临时文件 + rename）→ 提交到内存，失败不提交。`snapshot()` 等待在途队列；`executionCatalog` 只附加在返回的 snapshot，不落盘。`StudioEngine` options 新增可选 `attachments?: AttachmentBridge | null`，运行时来自 `ctx.get('attachments')`。

| type | 用途 | 主要校验 / 结果 |
| --- | --- | --- |
| `role.save` / `role.delete` | Bot 管理 | `role.save` 的 `payload.model`：`undefined` 保留原值（新 Bot / seed 默认 null）；`null` 清空为跟随 DSH 默认；对象校验 provider / model 非空、label 与可选 reasoning effort / label（≤80）并保存。删除清理草稿 `roleId`；至少保留 1 个 Bot |
| `channel.save` / `channel.delete` | 平台规则管理 | 删除清理草稿 `channelIds`；至少保留 1 个平台；错误文案为「平台」 |
| `model.catalog` | DSH 模型目录（含推理等级） | 只读不落盘；每个 provider group 的模型保留 `reasoning: { efforts, defaultEffort, description? }` 与默认模型的 `reasoningEffort`；失败返回 `available:false` 与 failures，不污染已保存 Bot 配置 |
| `skill.publish` / `skill.rollback` / `skill.delete` | Skill 稳定版本管理 | 同 v0.4；绑定 Bot 的 Skill 不可删；回滚只上一版 |
| `skill.agentSave` | Agent 技能写入 | 新 Skill stable v1 = draftFiles = files；已有只改 draftFiles / 显示元数据；slug 不可变；description 来自 frontmatter |
| `skill.upload` | 手动上传 Skill | `files` 经 `prepareUploadedSkillFolder` → 统一校验；新 slug：显示名 slug、分类「上传」、stable v1（「通过上传创建」）；已有 slug：保留 id / 显示名，追加 stable 版本（「通过上传更新」）并 push stableHistory；内容相同只更新说明 / 草稿并返回 `updated:false`；返回 `{skillId, created, updated, version, slug}` |
| `skill.compare` / `skill.authoring.start` | A/B 与 Agent 作者化 | 调用层不传显式模型 route；bridge 在启动时读取 DSH `agentDefaultModel.currentSelection()`，把当前 `{provider, model, reasoningEffort?}` 显式传给 `agents.create`（A/B 的 `run` 另带 `maxTokens`）；默认缺失报 `MODEL_UNAVAILABLE`，不创建空模型会话；技能作者化不写 Skill 本身 |
| `creation.start` | 启动任务书会话 | 需想法、roleId、至少一个现有平台、bridge；不再需要全局模型；从 `data.creationDraft.attachments` 按 `attachmentIds`（缺省全部；缺失 id → VALIDATION_ERROR）挑附件并 clone 进记录与 `launchBrief`；`roleRoute(role)` 得当前 Bot 的 `{provider, model, reasoningEffort?}` 或省略；`model:null` 时 bridge 在启动前解析 DSH 当前默认 selection 并把 provider/model/可选 reasoningEffort 显式传入；成功写 `CreationRecord(brief:null, attachments, briefSessionId)` **并清空 `creationDraft`**；最多 100 条 |
| `brief.submit` | Agent 工具保存任务书 | 现在是 async；已有执行会话后拒绝；上限标题 120 / 正文 16000；保存成功后写 `<root>/briefs/<creationId>.md`（`# 标题` + 正文） |
| `creation.execute` | 确认后启动执行会话 | 需 creationId/title/content；已执行 → INVALID_STATE；先写/覆盖任务书 Markdown 得到 `briefFile`；重新解析当前 Bot（含其模型与推理等级）/ 平台 / 6 个绑定 Skills + 4 个内置生成 Skills（当前数据版本优先），并把 `briefFile`、`brief`、`attachments` 与 Bot 路由传给 `launchExecution`；成功后写执行会话字段并保留用户修改任务书 |
| `execution.complete` | 执行完成工具专用 | 以当前执行会话 id 查找 creation（`executionSessionId`）；仅未归档且已启动的可标；幂等；返回 `{creationId, title, completedAt, alreadyCompleted}`；复用 `completeCreation` 的语义 |
| `creation.draft.save` | 保存草稿 | `idea` trim 后最多 8000；`roleId` / `channelIds` 过滤为当前存在对象；想法空且无附件 → VALIDATION_ERROR；保留 createdAt、更新 updatedAt；返回 `{draft}` |
| `creation.draft.clear` | 清空草稿 | `creationDraft = null`，返回 `{cleared:true}` |
| `creation.attachment.add` | 上传附件到草稿 | 需 attachments 桥；base64 正则 / 长度 / 解码后大小 / 数量校验；图片白名单走 `saveImage`（`kind:'image'`、`image` ref），其他走 `saveFile`（`kind:'file'`、`file` ref）；`uploadBytes` 为原始字节数；无草稿时以空想法 / 空选择创建；返回 `{attachmentId, attachment}` |
| `creation.attachment.remove` | 移除草稿附件 | 找不到 NOT_FOUND；只剩空想法且无附件时 `creationDraft = null`；返回 `{attachmentId}` |
| `creation.complete` | 标记已完成 | 仅未归档且已有执行会话可标；幂等；写 `completedAt`，返回 `{creationId, completedAt}` |
| `creation.reopen` | 重新打开 | 仅未归档且已完成可调用；清 `completedAt`，返回 `{creationId}` |
| `creation.archive` / `creation.restore` | 归档 / 恢复 | 未归档可归档（写 `archivedAt`）；已归档可恢复（清 `archivedAt`）；对象不存在 NOT_FOUND；幂等 |
| `creation.delete` | 删除本地记录入口 | **仅允许已归档**，否则 INVALID_STATE；只移除 `creations` 里的记录，不删 DSH 会话 / 附件；返回 `{creationId, deleted:true}` |
| `creation.reuse` | 复用为新创作草稿 | 当前草稿已有想法或附件时 INVALID_STATE；记录不存在 NOT_FOUND；复制想法、仍存在的 roleId、仍存在的 channelIds 与附件引用成新草稿，不复制会话 / 任务书 / 完成 / 归档状态；返回 `{creationId, draft}` |

未知 type → `UNKNOWN_ACTION`。`StudioError` 代码：`VALIDATION_ERROR / NOT_FOUND / INVALID_STATE / CORRUPT_STATE / IO_ERROR / UNKNOWN_ACTION / MODEL_UNAVAILABLE / MODEL_ERROR / MODEL_OUTPUT_INVALID / AGENT_PRESET_UNAVAILABLE / SESSION_CREATE_FAILED / SESSION_FAILED / SESSION_ABORTED / EMPTY_RESPONSE / SESSION_START_FAILED / ATTACHMENTS_UNAVAILABLE` 等。`MODEL_NOT_CONFIGURED` 已随全局模型设置移除。session bridge 的 `AgentSessionError` code 原样保留。

注意：`creation.start` 只保存当时的 Bot 名 / 平台名作为展示；`creation.execute` 会重新按 `roleId` / `channelIds` 查当前记录。Bot 或平台在确认前被删会 NOT_FOUND 并提示重新发起；草稿选择在 `role.delete` / `channel.delete` 时被清理。

## 3. 两段式创作与生命周期

```text
创建草稿（可选）
  POST creation.draft.save / clear；creation.attachment.add / remove
  → DSH attachments.saveImage / saveFile 保存二进制并返回引用
  → studio.json 只存引用元数据

POST creation.start { idea, roleId, channelIds, attachmentIds? }
  → 不需要全局模型；agentSessions bridge 存在
  → 从草稿挑附件（缺省全选）；roleRoute(role) 得 {provider, model, reasoningEffort?}（Bot model:null 时省略）
  → bridge 在 agents.create 前解析默认：有显式 route 用自己的，否则读取 DSH agentDefaultModel.currentSelection()；得到 {provider, model, reasoningEffort?} 并写入 agentOptions（默认缺失 → MODEL_UNAVAILABLE，不建会话）
  → sessions.launchBrief({ idea, role, skills(stable), channels, ...route, agentPreset, attachments })
  → 首条 durable user message：文本 + image / file blocks（先 admitPromptContent）
  → append CreationRecord(brief:null, briefSessionId, attachments)；清空 creationDraft

Agent 任务书会话
  → creator_studio_brief_save → brief.submit（sessionId 来自当前会话）
  → TaskBrief 保存（可重复覆盖；已执行后拒绝）并写 briefs/<creationId>.md

用户在 Studio 审阅 / 修改任务书或直接提交
  POST creation.execute { creationId, title, content }
  → 写/覆盖 briefs/<creationId>.md；重新解析 role / channels / skills(stable + 4 生成) 与当前 Bot 的 route（model + reasoningEffort?）
  → sessions.launchExecution({ ..., brief, briefFile, attachments: record.attachments, ...route })
  → 再次 admitPromptContent；首条消息只给 briefFile 路径、短指令、完成工具与附件名称
  → append executionSessionId / executionAgentPreset / executedAt，保留 brief 修改

执行之后
  → 对话与稿件继续在同一执行会话；Studio 不保存稿件
  → Agent 全部完成并自检后调用 creator_studio_execution_complete → execution.complete → completedAt
  → creation.complete / reopen / archive / restore / delete / reuse 只改本地入口状态
```

### 附件桥（`src/host/attachments.ts`）

- `createDshAttachmentBridge(attachments)`：仅当 `attachments` 上 `saveImage`、`saveFile`、`admitPromptContent` 都是函数时返回桥，否则返回 `null`。桥只是把调用转给 DSH 服务，不复制存储。
- `isImageMediaType(mediaType)` 白名单为 `image/png`、`image/jpeg`、`image/webp`、`image/gif`；其他媒体类型一律走 `saveFile`。客户端不自行决定；Host 根据 mediaType 选择。
- `creation.attachment.add` 的 data 是浏览器端 base64（无 `data:` 前缀）；Host 校验后得到字节，上限 `MAX_ATTACHMENT_BYTES = 20 MB`、每次 `MAX_CREATION_ATTACHMENTS = 8`。`AttachmentBridge` 抛错被包装为 VALIDATION_ERROR；服务不存在为 `ATTACHMENTS_UNAVAILABLE`。
- `agent-session.ts` 的 `promptContent(userText, attachments)` 先构造 `{type:'text', text}`，再为图片加 `{type:'image', attachment: item.image, encodedBytes: item.uploadBytes}`、为文件加 `{type:'file', attachment: item.file}`。有附件时调用 `attachments.admitPromptContent(content)` 并发送返回的 blocks；无桥或准入抛错 → `AgentSessionError(..., 'ATTACHMENTS_UNAVAILABLE')`。没有附件时不调用准入，行为与 v0.4 一致。`promptContent` 在 `launchNative` 的 `agents.create` 之前构造（preset resolve 与 Skill cwd 挂载之后）；附件失败不会创建会话。
- **不进入 `studio.json` 的内容**：附件二进制、DSH attachment id 以外的存储内容、稿件。`CreationAttachment` 只保留 `uploadBytes` 与 DSH 引用（`image` 中的 `attachmentId / mediaType / bytes / width / height / originalDimensions?`；`file` 中的 `attachmentId / name / bytes`）。
- 清空草稿 / 移除附件 / 删除记录不会调用 DSH 删除接口，也不清理 `~/.dsh/attachments`；这是有意的非破坏行为。

### `src/host/session-prompt.ts`

- `buildBriefPrompt(input, options = {})`：首条 durable user message；idea 后是 `## 本次附件（n）`（说明图片可直接看到、其他文件由模型按只读路径读取，列 `- 图片：name` / `- 文件：name`），再是 `## 领域 Bot`、Skill 段、`## 本次指定的交付平台`。默认 Skill 段为 `## 已绑定的 Skill（stable）` + `renderSkillFolderForPrompt` 全文；`options.nativeSkills` 为真时为 `## 已绑定的 Skill（DSH 原生）` + 绑定 slug / 显示名 / 说明 +「先调用 DSH 的 `skill` 工具加载全部绑定 Skill」的要求，不重复 stable 正文。v0.6.2 的「写一份精炼、可执行的任务书」块不再列 9 个必写章节，而是要求先立核心判断、保留用户观点、按任务本身组织 5 类内容、一般约 800–1600 中文字、正文不重复 title / 不照抄 Skill、不确定事实标为待核实 / 假设；工作方式要求修改时只改相关部分、重新保存；保存说明要求工具失败时修正重试，成功后简短点出待拍板取舍，不得自行启动执行会话。`buildBriefSystemPrompt()` 同步要求「精炼、有主见、可直接执行」、不套固定目录、修订后再次保存、使用已绑定 Skill。
- `buildBriefPrompt` 额外包含「生成类基础 Skill（始终可用）」段：列出 `image-generation` / `video-generation` / `audio-generation` / `3d-generation` 及中文名；要求需要生成时只写用途、数量、规格 / 风格与流程位置并一句点名 Skill，**不要在任务书里展开模型 ID / API 字段 / 调用步骤或长提示词模板**；不需要时不要强行安排。另说明任务书会被保存为 Markdown 文件，必须自包含、不能只交摘要。`buildBriefSystemPrompt()` 同步强调这两点。
- `buildExecutionPrompt(input, options = {})`：现在是**短执行消息**，输入仅 `{briefFile, attachments?}`。输出 `# 开始执行`、任务书 Markdown 绝对路径、「完整读完任务书后直接按任务书执行，不要重新写或只给提纲」、Skill 加载提示（`options.nativeSkills` → 用 DSH `skill` 工具；`options.skillFilesAvailable` → 读当前工作目录 `.dsh/skills/<slug>/SKILL.md`）、有附件时 `## 本次附件（n）` 名称说明，以及「全部交付物完成并自检后调用 `creator_studio_execution_complete`，未真正完成前不要调用」。不再携带 brief 全文、原始想法、Bot 设定或平台上下文。
- `buildExecutionFallbackPrompt(input, options = {})`：仅在 stable Skill 文件夹挂载失败时兜底；保留旧的完整内联上下文（任务书 + 原始想法 + 附件 + Bot + Skill + 平台 + 工作方式），工作方式末尾同样要求完成后调用 `creator_studio_execution_complete`。`buildExecutionPrompt` 的短消息用于正常路径，避免长 prompt。
- `buildSkillAuthoringPrompt(input)` / system：不变（新建 / 迭代的完整文件上下文与 `creator_studio_skill_save` 指引；迭代同时附 draft 与 stable）。
- 系统强调由 `buildBriefSystemPrompt()` / `buildSkillAuthoringSystemPrompt(skill?)` 生成，只通过 `setup` 的 `systemPrompt.section` 注入。任务书、Bot 设定、平台上下文等完整信息仍在首条 user message；原生 Skill 的完整正文由 cwd 下的 stable 文件承载，resume / 重启后由 DSH filesystem provider 重新发现。

## 4. 原生会话桥（`src/host/agent-session.ts`）

接口 `AgentSessionBridge`：

- `run(call)`：仅 Skill A/B 一次性任务（`skill-a | skill-b | skill-judge`）。resolve preset → mkdir `sessions/<id>` → `agents.create` → mount + systemPrompt.section → followup → whenIdle → readEvents → 取最后 assistant text 与 usage → dispose。错误按 code 映射；中断 `SESSION_ABORTED`，空文本 `EMPTY_RESPONSE`。
- `launchBrief` / `launchExecution` / `launchSkillAuthoring`：内部 `launchNative` 启动，返回 `{sessionId, agentPreset}`；不 await whenIdle、不 dispose（handle 留在 Map，可继续聊）。followup 失败 dispose 并抛 `SESSION_START_FAILED`；create / mount / systemPrompt / mkdir 失败映射 `SESSION_CREATE_FAILED` / `AGENT_PRESET_UNAVAILABLE`。启动前附件准入失败 `ATTACHMENTS_UNAVAILABLE`，不会调用 agents.create。`BriefLaunchCall / ExecutionLaunchCall` 均可带 `attachments?: CreationAttachment[]`。
- **原生 Skill 选择**：`launchNative` 在 `resolvePreset` → `makeWorkingDirectory` 后挂载 Skill。`mountPolicy: 'always'`（执行）始终尝试写 `<cwd>/.dsh/skills/`；任务书保持默认 `'native'`（仅确认 preset 支持原生 Skill 才挂载，否则全文回退）。`nativeUserText` 仅在 `presetSupportsNativeSkills(agentPresets, presetId)` 为真且 Skills 已挂载（或无 Skills）时使用；若 preset 不支持原生 Skill 但 `mountedUserText` 存在且文件挂载成功，则用 `mountedUserText`（指向 cwd 的 `.dsh/skills/<slug>/SKILL.md`）；否则保留 `userText` 的完整内联兜底。`presetSupportsNativeSkills` 调用 `agentPresets.inspectCompositions()`，要求同一 preset 的 active modules 同时包含 `@deepseek-ai/dsh-skill-filesystem` 与 `@deepseek-ai/dsh-tool-skill`；方法缺失、抛错或结构异常返回 false。`run`（A/B）与 `launchSkillAuthoring` 不挂载 Bot Skill；无新增错误码。
- 标题（可选 `sessionTitle` 服务）：任务书 `Bot · 任务书 · idea 首行摘要`；执行 `Bot · 执行 · 任务书标题`；Skill 迭代 `Skill 迭代 · 名称`，新建 `新建 Skill`。
- preset：`agentPresets.resolve(agentPreset ?? undefined)`；实际 preset id 写入 `meta.agentPreset` 并返回。会话 cwd 为 `<root>/sessions/<sessionId>`。
- 任务书会话首条 durable user message 仍承载任务书上下文；执行会话首条只给 `briefFile` 路径与短指令（完整任务书在 `<root>/briefs/<creationId>.md`，原生 Skill 另在 `<cwd>/.dsh/skills/<slug>/`）；systemPrompt.section 是 live agentCtx 的作用域强调，不写入日志。执行 system 强调领域 Bot 名、完整阅读任务书并直接执行、使用任务书点名的 Skill、完成后调用 `creator_studio_execution_complete`。

## 5. Agent Skills 文件夹标准与上传（`src/host/skill-folder.ts`）

标准来源：<https://agentskills.io/specification>。`prepareSkillFolder(files, slug)` 是统一校验；失败抛 `SkillFolderError`，引擎映射为 `StudioError('VALIDATION_ERROR')`。

- **必需入口**：根 `SKILL.md`（大小写精确），YAML frontmatter 首尾 `---`，后为非空 Markdown 正文；其他文件可放 `references/`、`scripts/`、`assets/` 或任意子目录。
- **frontmatter 白名单**：仅允许 `name / description / license / compatibility / metadata / allowed-tools`；`name` 必填并等于 slug（`^[a-z0-9]+(?:-[a-z0-9]+)*$`，≤64）；`description` 1-1024；`compatibility` ≤500；`metadata` 为字符串映射；`allowed-tools` 字符串；未知字段与缺少字段拒绝。
- **路径 / 上限**：POSIX 相对路径、≤200 字符；最多 32 文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符（换行归一后计）；只保存 UTF-8 文本，不支持二进制资源，不执行 `scripts/`。
- **规范化与比较**：`normalizeSkillFiles` 将 `SKILL.md` 排第一、其余按路径排序；`skillFilesKey` / `skillFilesEqual` 用于 draft / stable / 版本 / A/B 同内容判断；`skillMdOf` 读取根文件。
- **prompt 渲染**：`renderSkillFolderForPrompt(slug, files)` 输出文件夹名与各文件路径 + 按内容最长反引号串适配的围栏代码块，用于任务书 / 执行的回退全文 prompt、Skill 迭代与 A/B 上下文。

### 原生 Skill 挂载（`src/host/skill-mount.ts`）

- `stableSkillFiles(skill)`：取 `versions` 中 `stableVersion` 指向的不可变文件夹；不存在或无文件时返回 `null`（draft 永远不参与）。
- `projectRootIsSessionCwd(cwd)`：从解析后的 cwd 向上找 `.git`；只有不存在 `.git` 或 `.git` 就在 cwd 本身时返回 true。DSH filesystem provider 以最近 `.git` 祖先或 cwd 自身为 project root；studioRoot 位于别的 git 仓库内时不能用 project Skills 挂载，回退全文。
- `mountBotSkills(cwd, skills)`：逐个 `validateSkillSlug` / `validateSkillFilePath`，把 stable 文件夹（含 `references/` 等全部文本）写到 `<cwd>/.dsh/skills/<slug>/<path>`；没有 skills、不在 project-root 条件或任一 stable 缺失时返回 `null`；任一步失败会 `rm` 整棵 `<cwd>/.dsh/skills` 并返回 `null`，调用方走全文回退。
- 原生 catalog 由 DSH `dsh-skill-filesystem` 发现项目 `.dsh/skills`、`dsh-tool-skill` 在首个 pre-step 发出 `<available_skills>` 并提供 `skill({name})`；加载返回 `SKILL.md` 等正文与 `resourceBase`，引用文件由模型按需读取。雕龙阁不另写全局 DSH skills、不回写 `studio.json`、不做使用回执或硬门禁。
- **上传适配 `prepareUploadedSkillFolder(value)`**：`value` 必须为非空文件数组，每项 `path` / `content` 都必须是字符串（失败消息含具体项）。若路径里没有根 `SKILL.md`，只有当所有路径共享同一个首段（如 `my-skill/...`）时才剥去该前缀并把该首段作为 slug；否则报「根目录必须包含 SKILL.md」类错误。根级 `SKILL.md` 时仅解析 frontmatter 的 `name` 作为 slug（完整校验随后仍由 `prepareSkillFolder` 执行），`name` 非字符串 / 为空 / 格式非法会明确报错。随后调用统一校验。

## 6. 全局 Agent 工具与内置生成 Skill

以下工具由 `src/index.ts` 注册到 Host `ctx.get('tools').register(...)`（root 工具，resume 后仍可用）：

- `creator_studio_brief_save`（`brief-tool.ts`）：schema `{title, content}` 必填，`additionalProperties:false`；从当前 session id 推 sessionId，dispatch `brief.submit`，返回 `{creationId,title}`；render 提示回雕龙阁确认 / 修改。`isConcurrencySafe:()=>false`。
- `creator_studio_skill_save`（`skill-tool.ts`）：schema `skillId?, slug?, name?, category?, files`（required 仅 `files`，files 每项严格 `{path, content}`）；dispatch `skill.agentSave`，返回 `{skillId, created, slug}`；新建需 `slug + name + files`，迭代 `skillId + files`，slug 不可变。工具只写草稿，不自动发布。
- `creator_studio_execution_complete`（`execution-tool.ts`）：无参数严格 schema；仅在当前会话是雕龙阁执行会话、全部交付物完成并自检后调用。从当前 session id 推 `sessionId`，dispatch `execution.complete`，返回 `{creationId, title, completedAt, alreadyCompleted}`；render 分别提示新完成 / 此前已完成；`isConcurrencySafe:()=>false`，`timeoutMs:30000`。提前调用、非执行会话、已归档会明确失败。
- 上述三个 Agent 工具只通过引擎 dispatch；brief 工具会触发任务书 Markdown 写盘（`briefs/`），这是仅有的额外文件副作用。手动上传不经过工具，由 `skill.upload` 引擎动作写入并立即可用。

### 内置生成 Skill 与 DSH 原生媒体工具

- **来源与生成**：人工可编辑源在 `src/builtin-skills/<slug>/`（`SKILL.md` + `references/api.md` + `references/prompt-guide.md`），`scripts/sync-builtin-skills.mjs`（`pnpm sync:builtin-skills`）生成 `src/host/generation-skill-files.generated.ts` 并随 esbuild 打进 Host bundle，运行时不依赖源文件。`src/host/generation-skills.ts` 导出 `GENERATION_SKILL_REFS`（任务书 prompt 用的 slug / 中文名）、`GENERATION_SKILL_IDS` 与 `builtinGenerationSkills(now)`；每个 Skill 是标准 `Skill` 对象（stable v1、versions[1]、draftFiles = stable）。`createSeedData` 为 6 个编辑 Skill + 4 个生成 Skill；`StudioEngine.load` 对已有 v7 数据按 id / slug 去重补齐；sessionSkills 把四个内置放在前、Bot 绑定在后，始终加入会话（若用户发布过同名内置，使用数据中的副本）。四个不绑定到任何 Bot 的 `skillIds`，但始终随会话挂载。
- **内容写法**：Skill 仅提供「何时用、选模式 / 字段、提示词与验收、失败恢复、官方约束」；不携带独立 Python / shell 脚本，不要求 `SEEDREAM_API_KEY` / `SEEDANCE_API_KEY` 等自管密钥；调用入口明确指向 DSH 工具，不要求模型自己 curl。参考用户提供 zip 的写法与官方文档，但按 **DSH 的模型目录 + 凭据服务 + 原生工具** 改写（模型为 `doubao-seedream-5-5-*`、`doubao-seedance-2-5-flash-*`、`doubao-seed-audio-1-5-*`、`doubao-seed3d-2-0-*`）。
- **媒体工具（`src/host/media-tools.ts`）**：`createMediaTools({runtime})` 返回四个工具：`creator_studio_image_generate`（timeout 600000）、`creator_studio_audio_generate`（1800000）、`creator_studio_video_generate`（120000）、`creator_studio_3d_generate`（120000）；全部 `host:'independent'`、`isConcurrencySafe:()=>false`、标准输出 schema / render。`request` 是官方请求体去掉 `model` 的对象，宿主注入模型；image 字段白名单 / audio、video、3d 基本枚举与模式互斥校验在本地做一遍，服务端仍为最终关口。本地图片 / 音频路径转为 Data URI（视频本地不支持），网络 URL / `data:` / `speaker://` / `file://` 等按需透传。
- **模型与凭据**：`resolveModel(kind)` 调用注入的 `llm.catalog()`，按 `doubao-seedream-5-5-\d+` / `doubao-seedance-2-5-flash-\d+` / `doubao-seed-audio-1-5-\d+` / `doubao-seed3d-2-0-\d+` 匹配，优先 Ark provider；没有 DSH 模型目录时 `MEDIA_MODEL_UNAVAILABLE`。`resolveKey` 调用 DSH `credentials.resolve('ARK_API_KEY')`；只有凭据服务不存在时才读 `process.env.ARK_API_KEY`；无值时 `MEDIA_AUTH_MISSING`。密钥只进入 Authorization header，错误文本经 `redact` 去掉；不写进日志 / 产物。
- **API**：`POST {baseUrl}/images/generations`（Seedream 5.5，同步）、`POST {baseUrl}/contents/generations`（Seed-Audio 1.5，同步）、`POST {baseUrl}/contents/generations/tasks` 与 `GET /…/tasks/{id}`（Seedance 2.5 flash / Seed3D 2.0，异步）；默认 baseUrl `https://ark.cn-beijing.volces.com/api/v3`，测试可注入。`fetch`、`sleep`、`now` 可注入。成功的图像 / 音频下载到 `<cwd>/outputs/{image|audio}/<时间>-<随机>/` 并写 `manifest.json`（音频另写 `response.json`）；视频 / 3D 创建后先写 `<cwd>/outputs/{video|3d}/<taskId>/task.json`，成功后下载视频 + 可选尾帧 / `model.zip` 并写 `manifest.json` / `response.json`。`wait` 本地最多 25 秒（默认 20），超时只返回当前状态、不取消远端任务；`get` 成功也会下载。
- **工具输出**：统一 `{kind, message, model?, taskId?, status?, outDir?, files?}`；render 输出 message / taskId / status / outDir / 文件列表。媒体工具使用 `runtime.workingDirectory.ensure(exec.agent, exec.signal)` 获取会话 cwd，失败时回退 `exec.agent.session.header.cwd` / `session.cwd`；没有 cwd 时 `MEDIA_CWD_UNAVAILABLE`。`exec.signal` 透传 fetch / download / wait，在 DSH `timeoutMs` 策略下可取消。

## 7. Host 入口与路由

`src/index.ts`：

- `inject = ['webServer','tools']`；`name = 'creator-studio'`。
- `apply(ctx, config)` 读取可选 `ctx.get('agents' | 'agentPresets' | 'sessionTitle' | 'llm' | 'modelController' | 'attachments' | 'credentials' | 'workingDirectory')`。构造单个 `llm = createDshLlmBridge(...)` 同时供 StudioEngine 与媒体工具使用；构造 `agentSessions`、`execution` 与 `createDshAttachmentBridge(attachments)`。
- 根目录：`config.studioRoot` 优先；否则 `$DSH_PROFILE_DIR/data/creator-studio`，再否则 `~/.dsh/creator-studio`。`apiPath` 默认 `/creator-studio/api`，去尾斜杠。
- 注册 7 个工具：`createSkillSaveTool`、`createBriefSaveTool`、`createExecutionCompleteTool` 与 `createMediaTools({runtime:{credentials, llm, workingDirectory}})` 的四个工具；`ctx.effect(() => ctx.webServer.register(createStudioRoute(engine, apiPath)))`。
- `llm.ts` / `execution.ts`：只读 DSH 模型目录 / Agent Preset 目录，不生成文本、不派发执行环境；媒体工具直接用官方 Ark API，属于用户明确要求的生成能力，不是旧媒体库 / 稿件模型。

### HTTP（`src/host/server.ts`）

- `createStudioRoute(engine, path='/creator-studio/api')` → `{kind:'prefix', path, auth:'required', handler}`。
- `GET {prefix}/snapshot` 或后缀 `/snapshot`：200 JSON `StudioData`（含运行时 executionCatalog）。
- `POST {prefix}/action` 或后缀 `/action`：请求 JSON `{type,payload?}`；`payload` 非对象按 `{}`；缺 type → 400 `INVALID_ACTION`；成功 200 `{snapshot, result?}`。
- **JSON body 上限 `MAX_BODY_BYTES = 30 MiB`**（`MAX_BODY_BYTES` 导出）；`createStudioHandler(engine, options?)` 可注入 `maxBodyBytes` 供测试；超过上限 → 413 `PAYLOAD_TOO_LARGE`。这是为允许 base64 编码的 20 MB 附件；客户端仍先行校验。
- 未匹配 → 404；方法错误 → 405 + Allow；空 / 非法 JSON / 非对象 → 400 `INVALID_JSON`。
- 错误体 `{error:{code,message}}`；`StudioError` 映射：NOT_FOUND 404、INVALID_STATE 409、CORRUPT_STATE / IO_ERROR 500、其余 400；未知异常 500 `INTERNAL_ERROR`。`Cache-Control:no-store`、`X-Content-Type-Options:nosniff`。无 export / media / read 路由。

## 8. Client（`src/client/`）

- `bootstrap.ts` 注册模块加载器，暴露 `createClientPlugin(React)`；`factory.tsx` 的 `inject = ['slots','uiWorkspace','sessions']`。`apply` 注册 main 与 sidebar panel（id `creator-studio`、label 雕龙阁）。
- `openSession(sessionId)`：优先 `props.__openSession`（测试 / 嵌入），否则 `waitForNativeSession` → `ctx.uiWorkspace.openSession(id)`；失败 toast 文案提示从「创作记录」重试。
- `App`：`__api` / `__view` / `__openSession` 注入；mount 时 snapshot；`runAction(type,payload,success?)` 防重入、成功后 setSnapshot + toast、失败 error toast 并返回 null；`refresh()` busy 时重读；toast 3.6s 自动消失。导航为 **创作 / Bot / Skill / 平台** 四项；badge 计数仍是待确认任务书（未归档 brief 且无 executionSessionId）与未发布 Skill 草稿。
- `pages-create.tsx`：
  - **CreatePage**：本地 state `idea / roleId / channelIds` 由 `snapshot.creationDraft` 初始化；`savedDraft` 由 snapshot 派生；附件来自 `savedDraft.attachments`。`保存草稿` 显式调用 `creation.draft.save`（toast「草稿已保存。」）；`清空` 调 `creation.draft.clear`，成功才重置本地；不自动 debounce 保存。`附件` 触发隐藏 file input；`uploadFiles` 客户端限制数量 / 单文件大小，`file.arrayBuffer()` → base64 → 顺序 `creation.attachment.add`；有成功上传后调 `creation.draft.save` 同步当前想法 / Bot / 平台；捕获读取错误并显示在 `.cs-uploadError`。`移除附件` 调 `creation.attachment.remove`。
  - `creation.start` payload 含 `attachmentIds: savedDraft.attachments.map(a => a.id)`；成功后清空本地 idea 并 `await onOpenSession(result.sessionId)`。附件草稿的 chips 用 `title` 提供名称 / 大小 / 图片尺寸；按钮可访问名称完整。
  - **BriefReview**：同 v0.4；保留只读 `本次附件` 名称列表（`.cs-briefFiles`）；移除全局模型门禁与跳转「配置」；确认逻辑不变。
  - **记录**：`stageOf`：archived → `已归档`；completedAt → `已完成`；executionSessionId → `进行中`；brief → `待确认`；否则 `生成中`。`recordFilter` 默认 `current`；`当前 / 已归档 / 全部` 带计数，`aria-pressed`。`pending` 只含未归档且 brief 无执行记录；`waiting` 只含未归档无 brief 无执行记录。行动作与 icon button：审阅任务书、打开执行会话、查看会话、任务书会话、标记完成 / 重新打开、归档 / 恢复 / 复用、删除（已归档，确认 Modal）。`reuse` 用返回 snapshot 的 `creationDraft` 回填本地状态并聚焦输入框。
- `pages-studio.tsx`：
  - `RolesPage` / `RoleEditorModal`：Bot 卡显示名称 / 简介 / `.cs-roleModel` 摘要（`label · provider`，有显式推理等级时追加 `· reasoningLabel`，无模型显示「跟随 DSH 默认模型」）。编辑弹窗保留 v0.4 字段，新增挂载时 `model.catalog`（try/catch/finally）：`provider` 来自 groups（首项空值「跟随 DSH 默认模型」），`model` 来自当前 provider 组，`reasoningEffort` 来自模型 `reasoning` 的 efforts / defaultEffort；切换 provider 清空模型并重置 effort；切换模型重置 effort 为模型默认；已保存但目录缺失的 provider / model / effort 保留为「当前配置」并可清回默认；目录不可用显示原因且不丢当前值；无 efforts 时提示使用模型默认。保存 `role.save` 的 `model` 为 `{ provider, model, label, reasoningEffort?, reasoningLabel? }` 或 `null`。Skill 选择区仍为 `.cs-skillPicker` / `.cs-skillPick`。
  - `SkillsPage`：页头 actions 为「上传 Skill」（次按钮，`!runAction` 时禁用）与「新建 Skill」（主按钮，只受 busy 控制，无全局模型门禁）；空态与正常态都可打开 `SkillUploadModal`。成功上传后更新 `selectedId` 与 `previewPath='SKILL.md'`。Skill 新建 / 迭代 / A/B 都使用 DSH 默认模型，不需要 Bot 或全局模型。`SkillCompareModal` 说明「A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。」；其余只读详情 / 文件树 / A/B / 发布 / 回滚 / 删除同 v0.4。
  - `SkillUploadModal`：两个 choice buttons（选择 ZIP / 选择文件夹）分别触发隐藏 inputs；`skillFilesFromZip` / `skillFilesFromFolder` → `runAction('skill.upload', {files}, 'Skill 已上传，校验通过并已可直接使用。')`；响应 null → 内联错误「未通过校验，请根据提示修正后重试。」；异常消息内联；成功 `onUploaded(skillId)` + `onClose()`；`working` 显示「正在校验…」并禁用。客户端解析器在 `src/client/skill-upload.ts`（fflate）；所有路径仍由 Host 最终校验。
  - **移除旧 `CapabilitiesPage`、`ConfigPage`、`TextModelModal` 与全局模型门禁**；保留 `PlatformsPage`（平台规则：`.cs-channelGrid` / `.cs-channelCard`，编辑 / 删除 aria-label 用「平台」，至少保留一个平台，空态「还没有平台」）。`ChannelEditorModal` 标题与字段用平台术语（`平台名称` / `所属平台` / `产物形态` / `平台规则上下文`）。
  - `SkillCompareModal` 延续 v0.4 语义并去掉全局模型依赖；A/B 与 judge 调用层不传显式模型 route，由 bridge 在每次 `run` 启动时解析 DSH 当前默认并传入 `agentOptions`（含 `maxTokens`）。
- `ui-kit.tsx`（**v0.6.1 唯一通用组件源**）：`createUiKit(React)` 返回 `Icon`（`paperclip` / `upload` / `archive` / `platform` / `settings` 等 name）、`Spinner`、`Button`（primary / secondary / quiet / danger × md / sm；icon、iconAfter、iconSize、loading + loadingLabel）、`IconButton`（必填 label、danger tone）、`Card`（`.cs-surface` 纸面基元）、`Badge`、`Chip`、`ChannelChip`、`RoleAvatar`、`Switch`、`PageHeading`、`Field`、`FieldGroup`、`FormGrid`、`TextInput`、`TextArea`、`Select`、`FileInput`、`SegmentedControl`（pill / compact / tabs，原生 button + aria-pressed）、`Notice`、`InlineError`、`InlineLoading`、`EmptyState`、`SectionHeader`、`Modal`（focus trap / Esc / backdrop / form submit）与 `ConfirmDialog`。原有 `Modal` 的焦点行为、`aria-*` 与结构保持不变；`RoleAvatar` 的名称派生色 / 首字 helper 也移入 kit 并由 `core` re-export。组件目录与扩展规则见 [COMPONENTS.md](COMPONENTS.md)。
- `core.tsx`：聚合 `createUiKit(React)`（展开到页面消费的 `core`）与 `stableFilesOf`、`skillFilesKey`、`skillMdText`、`isSkillDraftChanged` 数据辅助；`pages-create.tsx` / `pages-studio.tsx` 继续解构 `core`，不直接依赖 UI kit React 实例。
- `pages-create.tsx` / `pages-studio.tsx`：原子按钮、icon 按钮、输入、字段、分段切换、提示、空态、卡片与删除确认全部改由 kit 渲染；领域组合（Skill 列表 / 文件树 / 多选 checkbox、上传选择卡、A/B 结果卡、应用外壳导航 / toast）留下。DOM 可访问名与交互不变。`factory.tsx` 的加载错误重试改用 `Button`、加载 spinner 改用 `Spinner`。`test/ui-kit-contract.test.ts` 扫描两个页面文件，禁止回写 `cs-btn` / `cs-input` 等原子类与裸 `textarea` / `select`（仅允许 Skill 多选 checkbox）。
- `styles.ts`：token 仍只在 `.cs-shell` 顶部（v0.6 更新色板、字体、圆角、阴影）；`/* v0.6 — warm paper & moss ink */` 层开头新增 `.cs-shell .cs-surface`（纸底 + 发丝边 + 14px 圆角 + `--cs-shadow-soft`），末尾新增 v0.6.1 kit 适配与 v0.9.0 的 `.cs-roleModel`（11.5px muted 单行省略）。`.cs-iconBtn.cs-sessionIconBtn` 选择器同步为 `.cs-iconButton.cs-sessionIconBtn`（记录行紧接着 v0.6 的紧凑 30px 规则）。v0.5 与更早规则保留作历史信息、不再新增；旧全局配置样式（`.cs-configSection` / `.cs-engineHint`）已无页面使用。`PageHeading` 可选 `description`（四个页面传入一行短说明）；`CreatePage` 用 `SegmentedControl` 维护 `createView`（存在待确认时互斥切换，新待确认 / reuse / reviewBrief 同步切视图）；composer 字段标签（`Bot` / `平台`）仍可见；`.cs-briefFoot` 确认 hint 保留；记录「审阅任务书」仍为墨绿主按钮；`RoleEditorModal` 的 Skill 选择器滚动与其余 v0.6 视觉不变。

## 9. 验收与测试实现提示

- `test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`，记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`（含可选 `provider / model / reasoningEffort` 与 attachments，未传的字段不出现）；模型目录含 `TEST_REASONING_MODEL` 的 efforts / defaultEffort；`configureTestModel(engine, roleId)` 通过 `role.save` 设置该 Bot 模型。`deterministicAttachments()` 记录 `images / files / admitted`，供 Studio / bridge 生命周期测试。不启动真实进程 / 网络。
- `test/lifecycle.test.ts` 覆盖草稿保存 / 清空、附件 add / remove、上传限制 / 服务缺失 / 存储异常、start / execute 附件复用、生命周期转换、复用与 Skill 上传（新 slug、同名更新、幂等、校验失败、顶层文件夹、root frontmatter slug）。
- `test/attachments.test.ts` 覆盖桥的方法检查、白名单与委托；`test/skill-upload.test.ts` 覆盖浏览器文件夹 / ZIP 解析、UTF-8、junk 过滤与 ZIP 限制。
- `test/studio.test.ts` 覆盖 v8 seed / 损坏 / 校验、v7→v8 迁移（旧全局模型复制到每个 Bot、旧无模型为 null、损坏旧格式拒绝）、`role.save` 的模型 / 推理等级保存与清理、Bot 模型目录、任务书 / 执行按当前 Bot route（含 reasoningEffort）、Bot 未配置模型时调用层不传 route、Skill 创作 / A/B 调用层不传显式 route，以及原 Bot / 平台 / Skill / 两段式 creation 生命周期；`test/agent-session.test.ts` 覆盖 reasoningEffort、缺省 route 时读取 `agentDefaultModel.currentSelection()` 并显式传默认 provider/model/可选 reasoningEffort、maxTokens 与默认 route 同传、每次启动重新读取默认、默认缺失 / 非法 / 读取抛错 → `MODEL_UNAVAILABLE` 且不创建会话、任务书 / 执行路由与 Skill 作者化 / A/B 默认解析、附件准入与原生挂载切换 / 回退；`test/host-plugin.test.ts` 断言从 Host 读取 `agentDefaultModel` 并注入 bridge；`test/llm.test.ts` 覆盖 DSH reasoning efforts / defaultEffort 规范化；`test/skill-compare.test.ts` 覆盖 A/B 调用层不传显式模型 route。其余 `skill-mount` / `session-prompt` 测试维持既有覆盖。
- `test/client-ui-kit.test.tsx`（v0.6.1 新增）覆盖 Button 变体 / loading / 图标槽、IconButton label / danger、Card / Chip、Notice / EmptyState / InlineError / InlineLoading / SectionHeader、Field / FieldGroup / 文本控件 / FileInput、SegmentedControl 三种变体与 ConfirmDialog 回调；`test/ui-kit-contract.test.ts` 守护唯一组件源、页面不绕过 kit、文档链接与复用规则。
- 客户端：`client-create.test.tsx` 覆盖草稿 / 附件 / 生命周期 / 复用 / 删除确认与 Bot 未配置模型时仍可生成 / 执行（无全局模型门禁）；`client-skills.test.tsx` 覆盖上传弹窗（ZIP、文件夹、拒绝、本地错误、空 / 非空库）与 Skill 创作 / 迭代 / A/B 使用 DSH 默认文案；`client-roles.test.tsx` 覆盖模型摘要、新建跟随默认、编辑模型与推理等级、切换模型重置、目录不可用保留当前值、清空跟随默认、删除保护与 Skill picker；`client-capabilities.test.tsx` 覆盖 `PlatformsPage`（配置页与 TextModelModal 已移除）；`client-app.test.tsx` 覆盖四入口导航与 Bot 卡片模型摘要。
- 真实 DSH 窗口中的 `tools.register`、attachments 服务、任务书 / 执行 / Skill 会话标题与 UI 刷新路径必须按 `docs/UI-ACCEPTANCE.md` 记录；不要用确定性桥结果代替真实窗口证据。

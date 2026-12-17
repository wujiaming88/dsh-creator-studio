# 实现说明（v0.4.0）

> v0.4.0 在 v0.3 会话式架构上只做客户端界面减法，数据、Host 动作、两个 Agent 工具与两段式流程不变。数据 v6；不兼容 v5；所有旧项目 / 工作流 / 媒体 / 导出实现已删除。

## 1. 数据模型（`src/shared/types.ts`）

```ts
StudioData {
  version: 6
  roles: RoleProfile[]
  skills: Skill[]
  channels: ChannelPack[]
  settings: { textModel: TextSelection | null }
  creations: CreationRecord[]
  executionCatalog?: ExecutionCatalog   // 运行时目录，不写盘
}
```

- **RoleProfile**（v0.3.1 起用户统一称 **Bot**；内部类型 / JSON 字段仍保留 `RoleProfile / roleId / roles`，不迁移已发布 v0.3.x 数据）：`id, name, description, instructions, skillIds, revision, updatedAt, execution`。`execution = { environmentId: 'dsh', agentId: string | null }`。名称最多 60 字，description 160 字，instructions 4000 字；新 Bot 必须名称 + 领域设定，revision 从 1 起。`description` 为 v0.3 新字段。界面 / 动作错误 / prompt 统一使用 Bot；seed instructions 也改为「领域 Bot」的协作口吻。
- **Skill**（符合 [Agent Skills 标准](https://agentskills.io/specification) 的文件夹）：`id, slug, name, description, category, icon, color, draftFiles, stableVersion, stableHistory, versions[{version, files, note, createdAt}], updatedAt`。`slug` 是标准 `name` 与文件夹名（1-64 个小写 a-z / 0-9 / 单连字符，不得首尾或连续 `-`，创建后不可变）；`name` 是 Studio 的人类可读显示标题；`description` 来自 `SKILL.md` frontmatter。`files: {path, content}[]` 只保存 UTF-8 文本；`versions` 永不覆盖；stable 由 `versions.find(version === stableVersion).files` 读取。`draftFiles` 是当前可编辑的完整文件夹快照。
- **ChannelPack**：`id, name, platform, format, color, context, revision, updatedAt`；context 为纯自然语言。
- **TaskBrief**：`title, content, submittedAt`。
- **CreationRecord**：`id, idea, roleId, roleName, channelIds[], channelNames[], briefSessionId, briefAgentPreset, brief: TaskBrief | null, executionSessionId?, executionAgentPreset?, executedAt?, createdAt, updatedAt`。**不保存任何稿件 / 评分 / 导出**。
- **ExecutionCatalog**（仅 snapshot）：由 Host 的 Agent Preset / 执行桥运行时生成；含环境、可用性、默认 Agent 与 agents（含 broken 说明）。

`isStudioData` 严格校验 v6 每个集合和字段；旧 v5、缺字段、类型不符、损坏 JSON 都抛 `CORRUPT_STATE`，不迁移。首次打开空目录写入 seed v6（`src/host/seed.ts`：4 个领域 Bot、6 个符合 Agent Skills 标准的文本 Skill 文件夹、3 个渠道、空 creations、textModel null）。`来源核查`（`source-check/`）含 `references/source-card-template.md`，`审稿红线`（`review-redlines/`）含 `references/red-lines.md`；初始 `来源核查` 与 `小红书语感` 的 `draftFiles` 与 stable 文件夹不同，用于展示草稿状态。

## 2. `StudioEngine`（`src/host/studio.ts`）

所有写动作都走 `dispatch({type, payload})`。内部队列串行：snapshot → 深拷贝 → 修改 → 写 `studio.json`（临时文件 + rename）→ 提交到内存；失败保持原状态。`snapshot()` 也等待在途队列。运行时 `executionCatalog` 只附加在返回的 snapshot，不落盘。ID 默认 `prefix_<12位 hex>`（可注入 `makeId` 供测试）。

### 动作表

| type | 用途 | 主要校验 / 结果 |
| --- | --- | --- |
| `role.save` | 新建或更新 Bot | 新建需 `name + instructions`；可用 `roleId` 或 `id` 更新；`description`/`skillIds` 可缺省保持；未知 skill / 非 dsh 环境 / agentId>120 → 错误 |
| `role.delete` | 删除 Bot | 找不到 `NOT_FOUND`；至少保留 1 个 Bot，否则 `INVALID_STATE` |
| `channel.save` | 新建 / 更新渠道 | 新建需 name/platform/format/context；至少保留 1 个渠道由 delete 检查；`channelId` 或 `id` |
| `channel.delete` | 删除渠道 | 至少保留 1 个；找不到 `NOT_FOUND` |
| `model.catalog` | 读取 DSH 模型目录 | 只读结果 `{available, providers, default, failures}`；不写盘 |
| `model.text.save` | 保存文本模型 | `provider/model` 必填；label 为空回退 model；写 `settings.textModel` |
| `skill.publish` | 发布草稿文件夹为 stable | `draftFiles` 与 stable 的整个文件夹相同 → `INVALID_STATE`；追加带 `files` 的版本、stableVersion、stableHistory；note 可覆盖默认「发布新版本」 |
| `skill.rollback` | 回滚上一稳定版 | 无上一版 → `INVALID_STATE`；从 stableHistory 弹栈，`draftFiles` 恢复成该版本完整文件夹；不改 versions |
| `skill.delete` | 删除 Skill | 被任何 Bot 引用 → `INVALID_STATE` |
| `skill.agentSave` | **唯一 Agent 写入路径** | `files` 必填且必须是完整文件夹（`[{path, content}]`）；新建还需 `slug` + 显示 `name`（`category` 可选，缺省「自定义」），stable v1 = draftFiles = files，入 stableHistory，返回 `{skillId, created:true, slug}`；已有传 `skillId + files`，可选显示 name/category，只更新 `draftFiles` 与元数据、不发布，返回 `{skillId, created:false, slug}`；`slug` 创建后不可变，传入不同 slug → `INVALID_STATE`；`description` 自动取 SKILL.md frontmatter，不接受顶层 description |
| `skill.compare` | A/B 调试（只读） | `skillId`、`input` 必填；A/B 默认 stable/draft，可指定历史版本或 `'draft'`；文件夹相同 → `INVALID_STATE`；需要模型 + bridge；可选 judge（默认 true），第三个 DSH 会话评审并解析 winner/scores/summary/reasons/usage；候选上下文是完整 Skill 文件夹 |
| `skill.authoring.start` | 启动 Skill 作者化原生会话 | 无 `skillId` = 新建；有则迭代；返回 `{sessionId, skillId?}`；不写 Skill 本身 |
| `creation.start` | 启动任务书会话 | 需 idea、roleId、至少一个已存在渠道、模型、bridge；把 Bot / stable Skills / 渠道组装进首条消息；成功后写 `CreationRecord(brief:null)`，返回 `{creationId, sessionId}`；最多保留 100 条 |
| `brief.submit` | Agent 工具专用：保存任务书 | 需 `sessionId` 匹配某 creation 的 `briefSessionId`；未知会话 `NOT_FOUND`；已有执行会话 `INVALID_STATE`；标题最多 120、正文最多 16000；返回 `{creationId, title}`；**不对外暴露 UI 表单** |
| `creation.execute` | 用户确认后启动执行会话 | 需 creationId、title、content；已执行 → `INVALID_STATE`；重新解析当前 Bot / 渠道 / 文本模型 / stable Skills；启动成功后写 `executionSessionId/executionAgentPreset/executedAt` 并保留用户修改后的 brief；返回 `{creationId, sessionId}` |

未知 type → `UNKNOWN_ACTION`。`StudioError` 代码：`VALIDATION_ERROR / NOT_FOUND / INVALID_STATE / CORRUPT_STATE / IO_ERROR / UNKNOWN_ACTION / MODEL_NOT_CONFIGURED / MODEL_UNAVAILABLE / MODEL_ERROR / MODEL_OUTPUT_INVALID / AGENT_PRESET_UNAVAILABLE / SESSION_CREATE_FAILED / SESSION_FAILED / SESSION_ABORTED / EMPTY_RESPONSE / SESSION_START_FAILED` 等。session bridge 的 `AgentSessionError` code 原样保留。

注意：`creation.start` 只保存当时的 Bot 名 / 渠道名作为展示；`creation.execute` 会重新按 `roleId` / `channelIds` 查当前记录。Bot 或渠道在确认前被删，会 `NOT_FOUND` 并提示重新发起，不会用旧快照偷偷执行。

## 3. 两段式创作

```text
POST action creation.start
  → 必须已选 text model，agentSessions bridge 存在
  → sessions.launchBrief({ idea, role, skills(role绑定), channels, provider, model, agentPreset })
  → agents.create + 首条 durable user message（完整任务书提示）
  → append CreationRecord(brief null, briefSessionId)

Agent 任务书会话
  → 全局工具 creator_studio_brief_save
  → engine.dispatch brief.submit（sessionId 由 exec.agent.session.id / header.id 得出）
  → TaskBrief 保存（可重复覆盖）

用户在 Studio 审阅 / 修改任务书
  → POST action creation.execute {creationId,title,content}
  → 重新解析 role / channels / skills(stable) / textModel
  → sessions.launchExecution({ idea, brief, role, skills, channels, provider, model, agentPreset })
  → append executionSessionId 等，保留 brief 修改

后续
  → 所有对话与稿件继续在同一执行会话；Studio 不再提供确认 / 导出 / 稿件保存
```

### `src/host/session-prompt.ts`

- `buildBriefPrompt(input)`：首条 durable user message；以用户 idea 开头，随后 `## 领域 Bot`（name + description + instructions）、`## 已绑定的 Skill（stable）`（只取 stable 文件夹，按 `Skill 文件夹 slug/（Agent Skills 标准；以下给出全部文本文件）` + 每个文件的路径和围栏代码块渲染；缺 stable 显示占位）、`## 本次指定的交付渠道`，再给出任务书必写章节、工作方式与工具保存说明。要求 Agent 先直接产出完整任务书、不要大量追问；保存后提醒用户回雕龙阁确认；**不得自行启动执行会话**。
- `buildExecutionPrompt(input)`：`# 开始执行` + 已确认任务书（优先依据）+ 原始想法 + Bot 设定 + stable Skills + 渠道上下文 + 工作方式（端到端、事实 / 观点 / 推测区分、渠道适配、自审、等待确认、后续可在本会话继续）。
- `buildSkillAuthoringPrompt(input)` / system：新建或迭代的上下文与 `creator_studio_skill_save` 指引；系统说明 Agent Skills 标准（slug / frontmatter 必填与可选字段、禁止未知字段、名称与目录一致、`references/` 等可选目录、建议 500 行以内、UTF-8 文本限制和退出/安全说明），并要求每次传**完整 files 数组**，新建传 `slug + 显示 name + files`，迭代传 `skillId + files`（slug 不变）。迭代 user message 同时附当前 `draftFiles` 与 stable 的完整文件夹（逐文件路径 + 代码块；缺 stable 显示「（当前没有 stable 内容。）」），不是单段正文。
- 系统强调由 `buildBriefSystemPrompt()` / `buildSkillAuthoringSystemPrompt(skill?)` 生成，只在创建时通过 `setup` 的 `systemPrompt.section` 注入；完整信息在首条 user message，因此 resume / 重启后仍保留。

## 4. 原生会话桥（`src/host/agent-session.ts`）

接口 `AgentSessionBridge`：

- `run(call)`：仅用于 Skill A/B 的一次性任务（`task: 'skill-a' | 'skill-b' | 'skill-judge'`）。resolve preset → mkdir `sessions/<id>` → `agents.create({sessionId, meta:{cwd,agentPreset}, agentOptions:{provider,model,...}, setup})` → mount preset + systemPrompt.section → `followup` → await `whenIdle` → readEvents(seq) → 取最后 assistant text 与 usage → dispose。失败按代码映射并释放 handle；读事件失败也是 `SESSION_FAILED`；中断 `SESSION_ABORTED`；空文本 `EMPTY_RESPONSE`。
- `launchBrief(input)` / `launchExecution(input)` / `launchSkillAuthoring(input)`：通过内部 `launchNative` 启动，返回 `{sessionId, agentPreset}`。**不 await whenIdle、不 dispose**（handle 留在闭包 Map 中，保持真实会话可继续；插件卸载时由 DSH 清理）。followup 失败会 dispose 并抛 `SESSION_START_FAILED`；之前 create / mount / systemPrompt / mkdir 失败抛 `SESSION_CREATE_FAILED` / `AGENT_PRESET_UNAVAILABLE`。
- 标题（可选 `sessionTitle` 服务，失败忽略）：任务书 `Bot · 任务书 · idea 首行摘要`；执行 `Bot · 执行 · 任务书标题`；Skill 迭代 `Skill 迭代 · 名称`，新建 `新建 Skill`。
- preset：`agentPresets.resolve(agentPreset ?? undefined)`；`null` / 未指定使用 DSH 默认 preset；实际 preset id 写入 `meta.agentPreset` 并返回。会话 cwd 为 `<root>/sessions/<sessionId>`。
- 上下文：持久化的首条 user message 是唯一跨 resume / 重启依赖；`systemPrompt.section` 是 live agentCtx 的作用域强调，不写入日志。

## 5. Agent Skills 文件夹标准（`src/host/skill-folder.ts`）

标准来源：<https://agentskills.io/specification>（及官方 `skills-ref` parser / validator 的约束）。产品把「一个 Skill」建模为一个文件夹快照，由纯函数 `prepareSkillFolder(files, slug)` 在 Host 校验；失败抛 `SkillFolderError`，`StudioEngine` 映射为 `StudioError('VALIDATION_ERROR')`，中文消息直接返回给 Agent 让它修正重试。

- **必需入口**：根 `SKILL.md`（大小写精确），YAML frontmatter 第一行与闭合行均为 `---`，后面必须是非空 Markdown 正文；其他文件可放 `references/`、`scripts/`、`assets/` 或任意子目录。
- **frontmatter 白名单**：仅允许 `name`、`description`、`license`、`compatibility`、`metadata`、`allowed-tools`，未知字段拒绝。`name` 必填（1-64 字符，`^[a-z0-9]+(?:-[a-z0-9]+)*$`，无首尾 / 连续连字符），并且必须等于文件夹名 `slug`；`description` 必填 1-1024 字符；`license` 可选非空字符串；`compatibility` 可选字符串 ≤500 字符；`metadata` 可选 `Record<string,string>`；`allowed-tools` 可选字符串（空格分隔，实验性）。解析用 `yaml`（`parse`），输出用 `stringify({lineWidth:0})`。
- **文件路径**：非空、POSIX 相对路径，段间单个 `/`；不能有反斜杠、控制字符、空段、`.`、`..`、开头 / 结尾斜杠，前后不能空白；单路径 ≤200 字符。路径重复、非数组、非字符串内容一律拒绝。
- **资源上限**：最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符（换行归一为 `\n` 后计）。仅保存 UTF-8 文本，不支持二进制 / 图片 / PDF；`scripts/` 仅作为文本资源保存和展示，不执行、不安装依赖。官方规范允许任意资源文件；这是本产品的明确能力边界，不声称支持二进制 Skill。
- **规范化与比较**：`normalizeSkillFiles` 去重后把 `SKILL.md` 排第一，其余按路径排序；`skillFilesKey` / `skillFilesEqual` 对整个有序文件数组比较（CRLF 归一），用于草稿 / stable、版本与 A/B 同内容判断；`skillMdOf` 读取根文件。
- **prompt 渲染**：`renderSkillFolderForPrompt(slug, files)` 输出文件夹名与所有文件的相对路径，每个文件放入比内容中最长反引号串多一个的围栏代码块中；`session-prompt.ts` 用它注入 stable 上下文、迭代提示与 A/B 候选系统提示。因 Studio 会话不挂载 Skill 目录，文本资源随首条 durable user message 一起进入上下文，保证跨 resume / 重启可靠。
- **seed 与测试**：`makeSkillFolder(slug, description, body, extras?, optional?)` 构造带合规 frontmatter 的文件夹；6 个 seed 全部使用它（2 个带 references 示例，2 个 draft 与 stable 不同）。`test/skill-folder.test.ts` 覆盖命名、路径、上限、YAML、标准字段、围栏渲染与全部错误分支。

## 6. 全局 Agent 工具

`src/index.ts` 把两个工具注册到 Host `ctx.get('tools').register(...)`（root 工具；不是 scoped，所以 resume 后仍可用）：

### `creator_studio_brief_save`（`src/host/brief-tool.ts`）

- 标准 JSON Schema：`{title: string, content: string}`，required 两者，`additionalProperties:false`。
- `execute(args, exec)`：要求对象参数；从 `exec.agent.session.id ?? exec.agent.session.header.id ?? exec.agent.id` 取当前会话 id；调 `engine.dispatch({type:'brief.submit', payload:{...args, sessionId}})`；返回 `{creationId,title}`。session 不属于任务书 → `NOT_FOUND`。
- output schema `{creationId,title}`；render 文案提示回雕龙阁确认 / 修改。
- `host:'independent'`、timeout 30000、`isConcurrencySafe:()=>false`。

### `creator_studio_skill_save`（`src/host/skill-tool.ts`）

- 标准 JSON Schema：`skillId?, slug?, name?, category?, files`；required 仅 `files`；`additionalProperties:false`。`files` 是数组，元素严格为 `{path:string, content:string}`（`required:['path','content']`、`additionalProperties:false`）；不再有旧 `content` 或顶层 `description`。工具 description 明确引用 <https://agentskills.io/specification>，写入标准规则、大小限制与「每次完整文件夹」。
- `execute(args)`：要求对象参数；直接 dispatch `skill.agentSave`，返回 `{skillId, created, slug}`。新建需 `slug + name + files`（`category` 可选）；迭代已有 Skill 传 `skillId + files`（`name/category` 可选，`slug` 不可变）。
- output schema `{skillId:string, created:boolean, slug:string}`；render 区分创建（「已创建并保存符合 Agent Skills 标准的 Skill 文件夹 {slug}/」）/ 更新草稿（「已保存 Skill 文件夹 {slug}/ 的草稿」），均提示再次调用 `creator_studio_skill_save`。描述强调只用于雕龙阁 Skill 会话，保存的是完整文件夹。
- 说明：skill tool 不按会话 id 限制调用；host 的 `skill.agentSave` 更新已有 Skill 仅写 `draftFiles` 与可选显示元数据，不自动发布。真正新建时 slug、显示 name、files 必填；不能把非 Skill 会话变成写入路径。

两个工具只通过引擎 dispatch 写入，不直接访问文件系统 / 不绕过校验；`execute` 返回输出 schema 对象，由 DSH 渲染文本。

## 7. Host 入口与路由

`src/index.ts`：

- `inject = ['webServer','tools']`；`name = 'creator-studio'`。
- `apply(ctx, config)` 读取可选 `ctx.get('agents' | 'agentPresets' | 'sessionTitle' | 'llm' | 'modelController')`，构造：
  - `llm: createDshLlmBridge({llm, modelController})`
  - `agentSessions: createDshAgentSessionBridge({agents, agentPresets, sessionTitle}, {rootDir})`
  - `execution: createDshExecutionBridge(agentPresets)`
- `StudioEngine` 根目录：`config.studioRoot` 优先；否则 `$DSH_PROFILE_DIR/data/creator-studio`，再否则 `~/.dsh/creator-studio`。`config.apiPath` 为空用 `/creator-studio/api`；不以 `/` 开头抛错；去尾斜杠。
- 注册两个工具（`tools.register` 可选）；`ctx.effect(() => ctx.webServer.register(createStudioRoute(engine, apiPath)))`。
- 模型适配器 `llm.ts`：优先 `modelController.catalog()`，可回退 `llm.listProviders()` + `listModels(id)`；对目录字段做规范化 / failure 收集；adapter 缺失返回 `available:false`。
- `execution.ts`：只读取 Agent Preset 目录、可用 / broken / default；不派发执行环境。

### HTTP（`src/host/server.ts`）

- `createStudioRoute(engine, path='/creator-studio/api')` → `{kind:'prefix', path, auth:'required', handler}`。
- `GET {prefix}/snapshot` 或后缀 `/snapshot`：200 JSON `StudioData`（含运行时 executionCatalog）。
- `POST {prefix}/action` 或后缀 `/action`：请求 JSON `{type, payload?}`；`payload` 非对象按 `{}`；缺 `type` → 400 `INVALID_ACTION`；成功 200 `{snapshot, result?}`。
- 未匹配 → 404 `{error:{code:'NOT_FOUND'}}`；方法错误 → 405 + Allow (`GET` / `POST`)；空 / 非法 JSON / 非对象 → 400 `INVALID_JSON`；>1 MiB → 413 `PAYLOAD_TOO_LARGE`。
- 错误体 `{error:{code,message}}`。`StudioError` 映射：`NOT_FOUND` 404、`INVALID_STATE` 409、`CORRUPT_STATE` / `IO_ERROR` 500、其余 400；未知异常 500 `INTERNAL_ERROR` 并 console.error（不泄漏内部 message）。响应带 `Cache-Control:no-store`、`X-Content-Type-Options:nosniff`。
- 无 export / media / read 路由。

## 8. Client（`src/client/`）

- `bootstrap.ts` 只做模块加载器注册，暴露 `createClientPlugin(React)`；`factory.tsx` 返回 `inject = ['slots','uiWorkspace','sessions']`。
- `apply(ctx)`：`slots.inject('main', () => slots.register({name:'main',key:'creator-studio'}, App))` 与 `slots.inject('sidebar.panellist', ... {id:'creator-studio',order:12,label:'雕龙阁'})`。侧栏组件用 sparkle 图标；品牌按钮回创作。
- `openSession(sessionId)`：优先测试注入 `props.__openSession`，否则 `waitForNativeSession(ctx.sessions, id)` → `ctx.uiWorkspace.openSession(id)`。`waitForNativeSession` 先看 `sessions.list.getSnapshot().byId[id]`，不命中则 `sessions.refresh()`（异常忽略），随后每 100ms 检查、每 5 次再 refresh，默认 30 次；失败抛中文错误（UI toast 提示从最近会话重试）。打开成功后 DSH 自动切主视图并关侧栏面板。
- `App`：`__api` 注入 `StudioApi`（默认 `defaultApi` 同源 HTTP）；`__view` 可指定默认页；`__openSession` 注入 opener。mount 时 `api.snapshot()`；错误显示加载失败 + 重新加载；`runAction(type,payload,success?)` 防重入（busyRef）、成功后 setSnapshot + success toast、失败 error toast（unknown 文案兜底），返回 response / null。`refresh()` busy 时重读 snapshot 并 info toast。toast 3.6s 自动消失（可点关闭）。顶栏只保留右侧刷新与忙碌文字 `处理中…`，不渲染面包屑 / `DSH 模型` pill；侧栏不渲染英文副标题与保存状态。
- 导航 `创作 / Bot / Skill / 模型与渠道`；badge 计数：待确认任务书（brief 且无 executionSessionId）与未发布 Skill 草稿（`skillFilesKey(draftFiles) !== skillFilesKey(stableFilesOf(skill))`）；仅显示数字，单位放在 `title`（如「2 项待发布」），按钮 `aria-label` 如「Skill 2」。
- `pages-create.tsx`：
  - `CreatePage`：roleId 默认首位、channelIds toggle、idea、working；提交 `creation.start`，成功后清空 idea 并 `await onOpenSession(result.sessionId)`；Cmd/Ctrl+Enter 提交；无模型 warning「选择文本模型后才能开始。」+「去选择」+ 导航到 capabilities；composer 控制栏只用图标 + 选择器 / chips，不渲染可见字段标签、Bot hint、绑定 Skills、两段式说明或空最近会话；`creations.length > 0` 才渲染最近会话（无计数）。
  - `BriefReview`：标题 / 正文受控 state 来自 `creation.brief`；`useEffect` 在 `[creation.id, brief?.submittedAt]` 重置；确认 `creation.execute`，成功打开执行会话并重置 executing（失败保持编辑内容）；顶部只显示 `待确认` Badge、Bot 与渠道；动作是「让 Agent 修改」（打开 briefSessionId）与「开始创作」；无模型 / 空标题 / 空正文禁用，不再另给 hint；「原始想法」为折叠 details；多个待确认任务书用标题标签切换。
  - 阶段：已执行「已开始」/ 有 brief「待确认」/ 无 brief「生成中」；按钮按阶段提供打开执行会话 / 任务书会话 / 审阅任务书 / 查看会话。
- `pages-studio.tsx`：
  - `RolesPage`：Bot 卡只留头像 / 名称 / 单行简介 / 铅笔 icon button；`RoleEditorModal` 只有短字段（名称 / 简介 / 设定 / Agent / Skill）与「保存 / 删除 Bot」，不再渲染副标题、帮助段落、Skill category 行或 `executionLabel`（Agent 目录不可用 / broken / 未知当前值仍显示）；空态只有图标 + 标题；`ConfirmDialog` 通用确认。
  - `SkillsPage`：列表只留图标 / 名称 / 草稿圆点；详情顶部只留说明与 `v{stableVersion} stable` / 条件 `草稿待发布` Badge；无草稿长提示、文件类型小字、只读提示、文件计数说明或版本列表。启动 `skill.authoring.start`（有 `authoring` / `!modelReady` 防重入）；主按钮「和 Agent 迭代」、`A/B`（不可比 / 无模型时禁用）与删除（绑定 Bot 时禁用并解释）；「发布」（`aria-label="发布 stable"`）只在 draftChanged 时渲染，「回滚」（`aria-label="回滚上一版"`）只在 `stableHistory.length > 1` 时渲染。`previewPath` state 默认 `SKILL.md`，选中 Skill 时重置；`skillFileGroups` 按首个目录段分组（`根目录` / `references/` / `scripts/` / `assets/`）。文件按钮 `aria-label="查看文件 {path}"`、`aria-pressed`、`title`；右侧 `<pre aria-label="Skill 文件 {path}">` 显示原始文件（SKILL.md 含 frontmatter）。内容区标题只显示「草稿」/「文件」。
  - `SkillCompareModal`：标题 `A/B · {name}`，无副标题；A / B 版本选择（历史版本 / draft）、任务、DSH 评审 Switch、可选 criteria；结果展示候选输出、token、judge 结论 / 分数 / 理由，不显示 Session 脚注；同版本禁用并提示「A、B 不能相同。」；对比不写 Skill。
  - `TextModelModal`：`model.catalog` 读取，优先当前 provider/project，再 default，再第一组；选择 provider 后 model 取回退；保存 `model.text.save`；目录失败 / 空态 / 无 runAction 保存禁用；错误保留 failure 信息。
  - `ChannelEditorModal`：新建 / 编辑渠道，字段标签为名称 / 平台 / 形式 / 说明，主按钮「保存 / 创建」，四字段必填才可保存；`CapabilitiesPage` 的模型区是 `.cs-engineRow` 单行（更换 / 选择），渠道区标题「渠道」，卡只留名称 / 平台 · 形式 / 三行 context 摘要（`title` 为全文），删除 / 编辑带 aria-label，最后一个渠道禁用删除，无 runAction 时按钮禁用。
- `core.tsx`：`Icon`（带 fallback；含 `folder` 图标）、`Badge`、`RoleAvatar`、`ChannelChip`、`Switch`、`PageHeading`（只接收 title 与 actions，不渲染 eyebrow / subtitle）、`Field`（仍供通用组件测试，页面不再使用）、`Modal`（focus trap / Esc / backdrop / form submit；仍支持可选 subtitle，页面不传）；`stableFilesOf`、`skillFilesKey`、`skillMdText`、`isSkillDraftChanged`、`roleTone`、`roleInitial`（空名回退 `B`）。所有共享 token 在 `styles.ts .cs-shell`；`styles.ts` 末尾新增 `/* v0.4 — quiet UI */` 层，包含 `.cs-engineRow`、渠道三行 clamp、Skill 摘要两行 clamp 与 860 / 620px 响应式修正；旧的 v0.2 / v0.3 规则保留但不再有对应节点。

## 9. 验收与测试实现提示

- `test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`，记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`，返回 `creator-studio-test-N` sessionId；不启动任何真实进程 / 网络。
- `test/studio.test.ts` 覆盖 v6 seed / 损坏 / 角色 / 渠道 / 模型 / Skill 文件夹生命周期 / Agent save / 两段式 creation / 旧 v5 拒载；`skill-folder.test.ts` 覆盖 Agent Skills 命名 / frontmatter / 路径 / 上限 / 渲染；`agent-session.test.ts` 覆盖 run / launch 成功与失败；`agent-tools.test.ts` 覆盖两个工具 schema & session id 解析；`skill-compare.test.ts` 覆盖文件夹 A/B / judge / 失败 / 用量；`server.test.ts` / `host-plugin.test.ts` 覆盖路由、错误码、工具与插件注册；客户端按 `client-*.test.tsx` 分页覆盖（含 Bot 文案、文件夹预览切换）；`session-prompt.test.ts` / `llm.test.ts` 覆盖 Bot prompt 与目录 adapter；`execution.test.ts` 保留执行目录 / Bot execution 绑定；`design-contract.test.ts` 检查 DESIGN / token / Bot 术语 / 12 张截图证据。
- 真实 DSH 窗口中的 `tools.register`、任务书 / 执行 / Skill 会话标题、`uiWorkspace.openSession` 与 UI 刷新路径，必须按 `docs/UI-ACCEPTANCE.md` 记录；不要用确定性桥的结果代替真实截图 / 真实工具保存证据。

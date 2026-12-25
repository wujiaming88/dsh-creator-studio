# 实现说明（v0.18.0 移除平台 / v0.17.3 预览弹窗动作布局 / v0.17.2 绑定-only Skill 装配 / v0.17.1 卸载关闭数据库 / v0.17.0 执行中补充要求 / v0.14.0 主 Bot 多对话生命周期）

> 本文记录 v0.10.0 架构终态、v0.10.1 交互可靠性补丁、v0.11.0 合并创作入口、v0.12.x 唯一主 Bot 对话 composer、v0.13.0 会话优先 UX（全高会话、安全 Markdown、按需工作台 Drawer）、v0.13.1 composer 交互（Enter 发送、粘贴附件）、v0.13.2 composer 模型位（锚定模型 / 推理等级下钻菜单、首条消息前预选）、 v0.13.3 消息角色卡 + 按需 `ask_user_question` 弹窗、v0.13.4 主对话任务书预览与交付文件、v0.13.8 次级动作图标化的实际实现。v0.14.0 将单例 `mainBot` 改为 `mainConversations` + `activeMainConversationId`：新增 `main.conversation.create / select / rename / archive / restore / delete`，任务 / 确认 / 通知 / 附件按对话归属隔离，终态 SQLite `user_version=2`；按用户决定不写历史数据迁移。v0.17.0 给 `main.task.revise` 增加执行中分流：`execution` job 为 `running` / `waiting` 时通过 `AgentSessionBridge.steer` 发往同一执行会话，不改任务书、不新建任务或确认卡；工具面仍为 8 个主控工具。v0.17.1 是插件停用 / 热重载生命周期修复：`src/index.ts` 为 `StudioEngine` 注册 `ctx.effect` 清理并调用 `close()`；`StudioEngine.close()` 幂等关闭 SQLite、清空内存快照并拒绝关闭后的公开操作；`StudioDatabase` 构造失败与 `StudioEngine.load` 失败时关闭半开连接。无界面或数据结构变化。
v0.18.0 移除 `ChannelPack / channels` 一等概念及全部引用：`StudioDatabase` 为 7 表 + `user_version=3`；`StudioEngine` 删除 `channel.save` / `channel.delete` 与 creation / draft 的平台字段；`main.task.start`、`creation.start`、`creation.draft.save` 不再接受 `channelIds`；任务书 / 执行 prompt 删除平台上下文段；主 Bot snapshot 与工具参数不再暴露 channels；全局导航只剩创作 / Bot / Skill。三个平台预设（小红书图文 / X thread / B 站视频策划）转成可选 Skill（`skill-xhs-format` / `skill-x-format` / `skill-bilibili-plan`），由 `builtinSkills` seed 但不加入 `ALL_SKILLS`，必须显式绑定到 Bot 才会进入会话。

旧版本的 `studio.json` v9 / v8→v9 迁移与自研记忆引擎已在架构迁移中删除；历史说明不再作为当前行为依据。

## 1. 技术栈与边界

| 层 | 当前实现 |
|---|---|
| 业务持久化 | SQLite（`better-sqlite3@13.0.3`）+ Drizzle ORM（`drizzle-orm@0.45.4`），`StudioDatabase` 单事务整库写；新库直接 seed；**不读取旧 JSON、不迁移** |
| 领域 / 边界校验 | Zod `4.6.7`：`src/shared/schemas.ts`（23 个 schema + `studioDataSchema`）、`src/shared/action-schemas.ts`（每个 Studio action 的 payload 形状）、`server.ts` 的 `actionRequestSchema`；领域状态规则仍在 `StudioEngine` |
| UI 交互原语 | `radix-ui@1.9.1`：Modal→Dialog、ConfirmDialog→AlertDialog、Switch→Switch；Select 暂保留原生 `<select>`（既有 `<option>` children API） |
| 长期记忆 | 官方 MemOS DSH 本地插件 `@memtensor/memos-local-plugin@2.0.22`；雕龙阁无自研记忆 store / action / tool / UI |
| 离线评测 | `promptfoo@0.120.0` 程序化 `evaluate()`；17 golden cases / 76 assertions；不依赖 CLI dashboard，不调用模型 API |
| 其他 | TypeScript、React、esbuild（`dist/index.js` / `dist/client.js` 提交）、fflate、yaml、Vitest v5 |

`src/shared/types.ts` 保留领域 TypeScript 接口；`src/shared/schemas.ts` 的 Zod 推断类型与接口有一致性测试。`StudioData` 无 `version` 与 `memories` 字段。旧 `MemoryEntry` / 记忆作用域等类型已删除。

### 客户端 bundle 与交互边界（v0.10.1）

- **宿主 React 唯一性：** `scripts/build.mjs` 的客户端 esbuild 将 `react`、`react-dom`、`react/jsx-runtime` 设为 external；输出包进 `__ModuleLoader__.load({ id, factory(require) { ... } })`，由宿主 `require('react')` 得到的 React 调用 `createPlugin(React)`。`dist/client.js` 中不包含第二份 React；否则 Radix Dialog / AlertDialog / Switch 首次渲染会抛 hooks 错误并白屏。
- **API 超时与中止：** `src/client/api.ts` 的 `createApi` 用 `AbortController` + 超时 Promise 包住请求与 JSON 响应体读取；`snapshot` 默认 10 秒、普通 action 120 秒、`skill.compare` 600 秒；超时映射为 `StudioApiError(code='TIMEOUT')`，普通 fetch 失败仍是 `NETWORK_ERROR`。
- **渲染与加载恢复：** `factory.tsx` 的 `App` 外层与页面区各有 `ErrorBoundary`（页面失败可切换到其他页或重试 / 重新加载；壳层失败有完整样式化 fallback）；`assertStudioSnapshot` 在进入页面状态前校验顶层数组、`mainConversations` / `activeMainConversationId` 与 `creationDraft` 形状；加载使用序号防止迟到响应覆盖，会话刷新有 400ms 超时。
- **动作与交互状态：** `runAction` / `refresh` 经 `enqueueTask` 串行排队，busy 在所有任务完成后才复位；页面收到 `busy` 并禁用重复入口；Modal / ConfirmDialog 接受 `busy` 并阻断关闭，表单字段在请求期间 disabled；`openSession` 防止重入并给即时 toast。失败不会关闭确认框或清空旧 snapshot。

## 2. SQLite + Drizzle

- 实现：`src/host/db/schema.ts`（7 张表）、`src/host/db/studio-db.ts`（`StudioDatabase`）。
- 路径：`<studioRoot>/studio.db`。`studioRoot` 默认 profile 模式 `$DSH_PROFILE_DIR/data/creator-studio`（当前桌面 profile 即 `~/.dsh/creator-studio`），否则 `~/.dsh/creator-studio`。
- 表：`bots`、`skills`、`creations`、`creation_drafts`、`main_conversations`、`main_jobs`、`main_approvals`。每条集合用 `ordinal` 保持数组顺序；`creation_drafts` 是 0 或 1 行，`main_conversations` 可多行并用 `active` 列持久化唯一当前指针；`main_approvals.main_session_id` 保存归属主会话，`creation_drafts.attachments` JSON 中每个附件可带 `conversationId`。JSON 字段由 Drizzle 的 `text({ mode: 'json' })` 管理。
- SQLite 设置：WAL、`foreign_keys=ON`、`busy_timeout`；只在新库写 `PRAGMA user_version=3`。读到其他版本（含 v2 / v1）、缺表、坏表或 Zod 不接受的字段，统一报错，不覆盖旧数据。按用户决定不写 v2→v3 迁移，旧本地 Studio DB 备份后清理并重新 seed。
- `read()` 逐表读出并按 ordinal 组装 `StudioData`，缺失的可选字段不写入对象（`undefined` 而非 `null`），`brief` / `model` / `activeMainConversationId` / `creationDraft` 的 null 语义保持；`mainConversations` 按 ordinal 读出并映射 `archivedAt?`；随后 `studioDataSchema.parse()`（校验 id 唯一、非空 sessionId 唯一、active 存在且未归档）。
- `write(data)` 在一个 `db.transaction` 内先清空全部表再按 ordinal 插入当前集合；成功才提交。`StudioEngine.dispatch` 只在事务成功后替换内存快照，失败保持旧状态。
- `load()` 变成：打开 DB → 读/校验 → 幂等补齐内置生成 Skill → 标记恢复态；**没有 JSON 读取、备份升级、v8/v9 校验或任何迁移分支**。
- 旧 `studio.json` 与 `memory.json` 即使留在数据目录也不会被读取；旧备份、旧 sessions / briefs 在本次验收时按用户授权归档到 `/tmp` 后清理，不进入运行时数据。

## 3. Zod 边界

1. **HTTP envelope** `server.ts`：`actionRequestSchema` 校验 `{ type: string, payload?: looseObject }`；非法 body / payload 数组 / 字符串 / 缺 type → HTTP 400 `INVALID_ACTION`。缺少 payload 视作 `{}`。
2. **动作 payload** `studio.ts dispatch`：每个 `case` 在 `actionPayloadSchemas` 有一个 looseObject schema；`safeParse` 失败在 `applyAction` 前抛 `StudioError('操作参数格式不正确：…', 'VALIDATION_ERROR')`，不修改状态。loose 保留未知字段给领域层；必填文本、id 存在性、状态机、不可重复执行等仍由 `applyAction` 的业务规则抛原错误码。
3. **持久化结构**：`StudioDatabase.read()` 用 `studioDataSchema.parse`；`schemas.ts` 另导出各子 schema、`parseStudioData`、`safeParseStudioData`。`studioDataSchema` 默认 strip 未知字段，不保留旧 `version` / `memories`。v0.14.0 起 `mainConversationSchema.sessionId` 允许空字符串表示尚未创建 DSH 会话的本地对话（placeholder）；`saveMainModel` 只更新 active 对话（无 active 且 model 非空时创建一条对话，null 且无 active 时不创建），`startMainBot` 首次启动时沿用该 model。`studioDataSchema.superRefine` 校验对话 id 唯一、非空 sessionId 不重复、active 指向存在且未归档的对话。
4. **工具参数**：Host 工具由标准 JSON Schema 声明形状，调用后经 `engine.dispatch` 再经过同一套 Zod + 领域校验；schema 文件不负责业务状态。`test/action-schemas.test.ts` 枚举 `StudioEngine.applyAction` 的全部 case，确保每个 action 都有 schema，并用类型错误样例确认不写状态。

## 4. StudioEngine 动作表

所有状态变更只经 `StudioEngine.dispatch`；`snapshot` 返回独立副本，dispatch 串行。`model.catalog` 只读。动作按当前 case 列出（共 40 个）：

| 组 | 动作 |
|---|---|
| 创作 | `creation.start`、`creation.execute`、`creation.draft.save`、`creation.draft.clear`、`creation.attachment.add`、`creation.attachment.remove`、`creation.complete`、`creation.reopen`、`creation.archive`、`creation.restore`、`creation.reuse`、`creation.delete`、`brief.submit`、`execution.complete` |
| Bot / Skill | `role.save`、`role.delete`、`skill.agentSave`、`skill.upload`、`skill.publish`、`skill.rollback`、`skill.delete`、`skill.authoring.start`、`skill.compare` |
| 主 Bot 会话与任务 | `main.chat`、`main.start`、`main.model.save`、`main.task.start`、`main.task.revise`、`main.job.status`、`main.job.worker_event`、`main.skill.start`、`main.skill.followup`、`main.skill.compare`、`main.skill.compare_done`、`main.skill.compare_failed`、`main.request.publish`、`main.approval.decide` |
| 目录 | `model.catalog`（只读） |

**唯一对话入口**：`main.chat { text, attachmentIds? }` 先校验文本（8000 字符内）和附件 id；没有主会话时用本次文本作为首条 greeting 启动持久主会话（`source.kind = creator-studio`），已有会话也走 `followup`（`source.kind = creator-studio`）；v0.13.5 起雕龙阁发起的全部首轮与后续消息都是插件来源，原生 DSH 直接用户输入仍是 `'user'`；`resumed` 时的转发失败或没有 followup 桥映射为 `MODEL_UNAVAILABLE`，dispatch 回滚 clone。成功后清空 draft 的 idea / roleId，保留 attachments 作为待用附件；`main.task.start` 省略 `attachmentIds` 即继承全部待用附件，`[]` 为不用，成功后 draft 整体清空。

**两段式授权**：`creation.start` 建创作记录并启动任务书会话；`brief.submit`（工具专用）保存草稿并写 `briefs/<id>.md`，可重复覆盖；用户点「开始创作」才触发 `creation.execute`，读取当前 Bot / 模型与绑定 Skill，写 `executionSessionId` / `executionAgentPreset` / `executedAt` 并启动执行。此后 `brief.submit` 与同一 creation 的第二次 execute 被拒绝。执行 Agent 可经 `creator_studio_execution_complete` → `execution.complete` 幂等写 `completedAt`。

主 Bot 的确认卡只能由 `main.approval.decide` 改变；批准执行会重新检查卡状态、`contentDigest` 与是否已有执行会话，再调用 `startExecution` 并创建 execution job；旧卡或重复点击不二次启动。Skill 发布卡同样绑定草稿摘要，Skill 任意变化使其 pending 发布卡 superseded。

**卸载关闭数据库（v0.17.1）**：`StudioEngine.close()` 同步关闭当前 SQLite 连接、清空 `database` / `data` / `initPromise` 并置 `closed=true`，之后 `init` / `snapshot` / `artifactFileInfo` / `dispatch` 以 `StudioError('本地工作区已关闭，请重新启用雕龙阁。', 'INVALID_STATE')` 拒绝；重复 `close()` 无副作用，构造后未打开数据库也可安全关闭。`apply()` 在创建 engine 后立即 `ctx.effect(() => () => engine.close())`，插件卸载时先有路由 / 监听清理再释放数据库；`StudioDatabase` 的构造在 PRAGMA、schema 校验或 `initialize()` 失败时关闭刚打开的连接；`StudioEngine.load()` 在读取 / 持久化失败时关闭连接，避免初始化失败后残留锁。

**文件预览弹窗底部动作布局（v0.17.3）**：`ArtifactPreviewModal` 的「下载文件」由复用交付列表的 `cs-linkBtn cs-artifactDownload` 改为共享 `ButtonLink`（实现 `.cs-btn` + `cs-artifactPreviewDownload`，`icon="download"`，保留原生 `href` / `download`），与 `Modal` 的「关闭」主按钮同高、同圆角并排右对齐。新增 `ButtonLink` 到 `src/client/ui-kit.tsx`，与 `Button` 共用 variant / size / 图标尺寸映射（`buttonVariantClass`），供必须保留 `<a>` 语义的受控动作使用，页面不手写 `.cs-btn`。`.cs-artifactPreviewDownload` 只加 `flex: 0 0 auto` 防止带文字按钮收缩；`.cs-modalFoot` 继续用 flex、右对齐、8px gap 与 `flex-wrap: wrap`。`.cs-artifactDownload` 仍是 30×30 图标下载，只用于交付列表。无 Host / 数据结构变化。

**绑定-only Skill 装配（v0.17.2）**：`StudioEngine` 移除无条件合并 `builtinGenerationSkills` 的 `sessionSkills`；`startBrief` / `startExecution` 直接把当前 `roleSkills(data, role)` 传给 `launchBrief` / `launchExecution`。`buildBriefPrompt` 的生成类说明改为按实际绑定 slug 过滤的 `generationSkillsBlock(skills)`，没有绑定生成 Skill 时整段省略；`buildBriefSystemPrompt` 只提示点名本次实际绑定的 Skill。`buildExecutionPrompt` 只在 `call.skills.length > 0` 时附加 Skill 加载提示，执行无绑定 Skill 时 prompt 不出现 `skill` 工具或 `.dsh/skills` 指引。未绑定的生成 Skill 不进入原生挂载、已绑定列表或生成提示；四个内置生成 Skill 仍由 seed / 补齐留在 Skill 库中，可由 Bot 显式绑定，执行会话仍按启动当时当前 Bot 的绑定取集合。

**执行中补充要求（v0.17.0）**：`main.task.revise { mainSessionId, creationId, message }` 先按 caller 归属取创作。`creation.executionSessionId` 不存在时沿用任务书修订（`agentSessions.followup` 到 `briefSessionId`，旧 pending 执行卡 `superseded`，返回 `target: 'brief'`）。存在执行会话时查 `kind: 'execution'` 的 job：仅当 job 属于 caller 且状态为 `running` / `waiting` 才通过 `agentSessions.steer(job.workerSessionId ?? creation.executionSessionId, "[主 Bot 转达用户补充要求]\\n" + message + ...)` 发送；消息正文写明原任务书仍有效、冲突以最新要求为准、不要重写任务书、完成后仍调用 `creator_studio_execution_complete`。成功后仅修改 job 的 `status = 'running'` / `updatedAt` / `summary` / `lastEvent` 并清除 error，重新 `armWorkerWatch`；`creation.brief`、`executionSessionId`、jobs 与 approvals 集合均不变，返回 `{ sent: true, target: 'execution', jobId, creationId }`。`completed` / `failed` / `interrupted`、无执行 job、非归属 caller 或 `steer` 不可用 / 返回 false / 抛错时拒绝，不发消息。`AgentSessionBridge.steer` 是可选方法，真实桥通过 DSH `agent.steer` 发送 `source.kind = 'creator-studio'` 的 user message；DSH 会在下一步边界消费，idle 时开启下一轮。整个能力不新增 action / 主控工具、不新增 SQLite 字段或 UI 组件。

草稿 / 附件规则、归档 / 恢复 / 复用 / 删除保护、Skill 草稿与稳定版本不变量的完整逻辑仍在 `src/host/studio.ts`；`test/studio.test.ts`、`test/main-bot.test.ts`、`test/lifecycle.test.ts`、`test/generation-skills.test.ts` 覆盖。

## 5. 会话、Prompt 与工具

- `src/host/agent-session.ts`：真实 DSH `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup`、`steer`、`whenIdle`；任务书 / 执行 / Skill 作者化是持久可聊会话；A/B 使用 `compareSkill` 的一次性会话。`steer` 与 `followup` 同样仅对 live / agents map 中的 Agent 调用，调用前 `notifyAgent` 补注册，失败返回 false 而不抛出。
- Prompt：`src/host/session-prompt.ts`。主 Bot prompt 包含 8 个工具的职责、确认卡闸门、来源标注规则、MemOS 插件边界与 `<memos_context>` 可能过时的说明；主 Bot 内部轮次不会被自动召回 / 采集，需要历史时通过官方只读 `memos_*` 工具按需检索。`creator_studio_main_snapshot` 不含 memories。任务书 / 执行 / Skill / 媒体 Prompt 仍由该文件生成，Promptfoo 断言其关键契约。
- v0.13.5 会话隔离：`src/index.ts` 不在插件 root 注册工具。`agent/created` 时只对 own Agent（`creator-studio-` 前缀且 cwd 为 `<root>/sessions/<sessionId>`）通过 `agent.ctx.get('tools')` / `ctx.tools` 注册 15 个会话级工具；`main-session` 桥的 `onAgent` 在新建、DSH 自行恢复、插件重载后复用已有 Agent 时幂等补注册，`agent/disposed` 与插件卸载释放。内部首轮（brief / 执行 / Skill / 主 Bot）与 `run` 全部以 `source.kind = 'creator-studio'` 发送，只有普通用户原生输入用 `'user'`；MemOS 读取 `source.kind === 'user'` 决定自动召回 / 采集，因此内部轮次不会进入其记忆。`test/host-plugin.test.ts`、`test/agent-session.test.ts`、`test/main-session-bridge.test.ts` 覆盖。
- `src/host/main-tools.ts`：8 个主控工具只在 caller 为任一未归档 `mainConversations` 的 `sessionId` 时可用；snapshot / `main.job.status` 按 caller session 过滤 jobs / approvals / pendingAttachments，任务修改、Skill 跟进与发布关联也校验归属；工具面不含批准 / 执行 / 发布 / 记忆写入。v0.17.0 的 `creator_studio_main_task_revise` 描述、render 与主 Bot prompt 明确按 snapshot 的 execution job 状态分流，render 在 `target: 'execution'` 时告知无需重新确认；worker 停下提问的通知也按 job.kind 提示对应 revise / followup 工具。工具清单与插件工具总数（3 写回 + 8 主控 + 4 媒体 = 15）由 `test/main-tools.test.ts`、`test/host-plugin.test.ts` 断言；v0.13.5 起这 15 个工具同时只对雕龙阁 own Agent scope 可见，普通 DSH 会话的 prompt / 工具目录中不出现 `creator_studio_*`。
- 写回工具：`src/host/brief-tool.ts`、`skill-tool.ts`、`execution-tool.ts`；媒体工具：`src/host/media-tools.ts`（模型与 key 从 DSH 模型目录 / DSH credentials 解析，产物写会话 cwd `outputs/`）。
- 原生 Skill 挂载：`src/host/skill-mount.ts` 把 stable 文件夹写入会话 cwd 的 `.dsh/skills/<slug>/`；preset 支持原生 Skill 时走 `skill` 工具，挂载失败才回退全文注入。`generation-skill-files.generated.ts` 由 `pnpm sync:builtin-skills` 生成，不要手改。

## 6. 统一创作工作台、Radix 与长期记忆 UI

- `src/client/factory.tsx`：全局导航只保留创作 / Bot / Skill 三项并默认创作（`__view='main'` 仅作为兼容别名落到创作）；没有主 Bot 页面分支。`创作` 的全局徽标统一聚合 `pending approvals + pending briefs`。品牌按钮回创作对话。`mainChatAccess.retainSession` 由 factory 注入：先 `waitForNativeSession`（刷新并等待会话进入 DSH 列表），再 `sessions.retain(sessionId, { source:'gateway', facets:{ conversation:true } })`；不可用时报明确错误。`createClientPlugin(React)` 仍为唯一客户端入口，宿主共享 React external 约束不变。
- `src/client/pages-create.tsx` 是唯一创作工作台，v0.13.0 改为全宽全高：
  - **布局**：`.cs-page.cs-createPage` 是 flex 列并填满 `.cs-shell.cs-shell--create .cs-scroll`（无内边距 / 无 max-width）；`.cs-createTop` 放 h1「创作」+ 小号「主 Bot」+ 当前对话标题 `.cs-conversationCurrentTitle`，右侧依次是 `新对话`、`对话`（`aria-label="主 Bot 对话列表"`）、`工作台`（带 `.cs-topCount` 当有 pending）与 `在 DSH 中打开`（仅 active 对话 `sessionId` 非空）；`.cs-createStage` 为 `flex:1; min-height:0`，默认 `.cs-mainChat`，`showingReview` 时为可独立滚动的 `.cs-createStage--review` + `.cs-briefArea--full`。不再有 `PageHeading`、`cs-createWorkspace` / `cs-createRail`、`.cs-mainChatHead` / `.cs-mainChatWelcome`、顶部 pending Notice，也没有可见字段 label。`createView` 仍取 `chat / review`；新任务书保存并从未待确认变待确认时自动进入 `review`；审阅顶部「返回对话」。
  - **主 Bot 多对话（v0.14.0）**：`mainConversations` 来自 snapshot，`mainBot` 由 `activeMainConversationId` 派生（只取未归档）；上传统一写入 active 对话的 `conversationId`，无 active 时写入 null bucket。`creation.draft.clear` / 附件上限 / 移除只作用于当前对话 bucket；`snapshot.creationDraft.attachments` 只暴露该 bucket（`StudioEngine.view()` 过滤，`data` 仍保留全部）。`main.conversation.create` 复用当前空 placeholder 或新建并继承模型；切换 active 时重置输入 / 错误 / 展开态并关闭对话 Drawer；对话 Drawer 与工作台 Drawer 互斥。`对话` Drawer 位于页面 JSX 末尾（`Drawer title="主 Bot 对话"`），含进行中 / 已归档 `SegmentedControl`、`.cs-conversationList` 行、inline 重命名表单、归档 / 恢复 / 删除 `IconButton` 与 `EmptyState`；删除由页面级 `ConfirmDialog` 确认（`conversationBusyId` 绑定 busy），不会直接调用删除。归档按钮在有运行中任务 / pending approval 或当前对话 `chat.running` 时禁用并给 `title` 原因；有任务记录时删除按钮禁用并说明只能归档。
  - **主对话与 Markdown**：`useMainConversation(mainChat, mainBot?.sessionId)` 仍发布 messages / hasMore / running / sessionError / retry / loadOlder（`mainBot` 是当前 active 对话，其 sessionId 变化会重绑订阅）；`showChatLog` 仅在存在消息、`hasMore`、running 或 loading / error / unavailable / sessionError 时渲染 `.cs-mainChatLog`，否则不渲染任何 log 或欢迎句。`.cs-mainChatLog` 占满剩余高度并滚动，`.cs-chatStream` 最大 1100px，消息间距 28px；**v0.13.3** 每条消息先渲染 `.cs-chatMeta` 角色头：助手是 26px 浅品牌圆底 `sparkle` `.cs-chatAvatar` +「主 Bot」，用户右对齐显示「你」；助手 `.cs-chatBubble` 是独立浅纸卡（宽度 100%、发丝边、不对称圆角、柔阴影），用户消息靠右轻品牌气泡；连续助手回复各自成 article / 角色头 / 卡片。`article aria-label="你的消息 / 主 Bot 的回复"` 保留语义。每条消息正文用 `<Markdown text={message.text}>`；`.cs-chatFiles` 仍显示附件名；自动滚到底部、加载更早与「主 Bot 正在处理…」/ `sessionError` 状态保留。空态由 `.cs-mainChat--empty` 在剩余高度垂直居中唯一 composer。
  - **唯一 composer**：空态 `.cs-chatComposer--start` + `TextArea` rows=5（min-height 132px / 17px），有历史时 rows=2（min-height 58px）；`aria-label="给主 Bot 发消息"`，占位符「给主 Bot 发消息…」。**v0.13.3 起不再渲染 Bot `Select` 或任何平台选择器（v0.18.0 删除平台），也不拼 `【本次指定】`**：工具栏左侧只有附件按钮，右侧 `.cs-composerActions` 放 `MainModelPicker`、低权重「清空输入」与主按钮「发送」/「发送中…」。`TextArea.onKeyDown` 在无修饰的 Enter 上阻止默认并调用 `sendMainMessage`，`Shift+Enter` 留给换行，`isComposing` / `nativeEvent.isComposing` / keyCode 229 时不发送；`Cmd/Ctrl+Enter` 仍按发送处理。`form.onPaste` 读取 `clipboardData.files` 或 file `items` 转 `File[]`，有文件时阻止默认并调用同一 `uploadFiles`（包含 `MAX_CREATION_ATTACHMENTS` / `MAX_ATTACHMENT_BYTES` / 失败提示；无文件名的粘贴文件按图片 / 其他生成「粘贴图片-1.png」/「粘贴附件-2」），纯文本粘贴不拦截。忙碌 / 上传 / 空文本禁用。`sendMainMessage` 直接发 `idea.trim()` 与 `attachmentIds`（`buildMainComposerMessage` 仅保留导出 / 旧单测，不在创建页使用）；发送成功只清空文本并保留待用附件，失败保留；`clearDraft` 只清文本 / 附件，`reuse` 只从记录恢复想法 / 可用附件、不恢复固定 Bot / 平台选择。不调用 `creation.start` / `creation.draft.save` / `main.start`。
  - **按需选择弹窗（v0.13.3）**：`useMainPendingQuestion(dshClient, sessionId)` 用 `useSyncExternalStore` 订阅 `dshClient.uiSession.pendingInteractions`；`getSnapshot()` 稳定返回该主会话且 `kind==='question'` 的 `PendingQuestion`，否则返回稳定空值；无 session / 无 uiSession 时不订阅。`MainQuestionDialog({ pending })` 通过 `pending.subscribe` / `pending.snapshot()` 读出生效状态，再订阅该 snapshot 的 `subscribe`；`channel: 'waterfall' | 'rpc'` 且非 closed 才可提交，`'none'` 时显示连接提示并禁用。`Modal` 标题「主 Bot 想确认一下」，副标题根据问题数切换「选好后交给主 Bot 继续。」/「点选后交给主 Bot 继续。」；`.cs-askList` / `.cs-askItem` 渲染多个问题，`.cs-askHeader` / `.cs-askMode` 写「单选」/「可多选」，`.cs-askOptions` 内是带 `role="radio"` / `role="checkbox"` + `aria-checked` 的 `.cs-askOption` 按钮（`.cs-askCheck` 勾选标记、`.cs-askOptionText/Label/Desc` 文案与说明），自定义回答是 `.cs-askCustomLabel` + `TextInput`。单选自定义文本替换并清空已选；多选自定义与已选共存。至少每题有选项或自定义才算 answered，否则「提交选择」禁用。提交调用 `pending.answer({ answers: [{ id, selected, custom? }] })`，成功后本地 `sent` 隐藏并 `finally` 解锁；失败保留输入、显示 `InlineError` 并允许重试；等待使用「正在提交…」。页脚「跳过」调用同一 submit 传空选择；`Modal` 的关闭 X / Esc / 遮罩走 `onClose`，也提交空 answers，避免原生 blocking 工具永久挂起；空答在 DSH 有「用户显式跳过」语义（不是许可）。`pending.key` 变化时重置本地 answers / sent / error；`snapshot.closed` 或不再为 question 时不渲染；父级 `CreatePage` 末尾仅在该 pending 存在时显示弹窗，正常主对话中不占空间。实现没有直接调用 `remote.userQuestions.answer` / 没有绑定 `conversation.composer` / 没有新增 Host 工具。
  - **工作台 Drawer**：`workbench` state 为 `null | 'approvals' | 'tasks' | 'records'`；`openWorkbench()` 默认选待确认 > 任务 > 创作记录中首个非空分区，`closeWorkbench()` 关闭。顶栏按钮 `aria-label` 有 pending 时「工作台，N 项待确认」，否则「工作台」；`Drawer` 内把 `SegmentedControl ariaLabel="工作台分区"` 的 tabs 作为唯一分区标题（有内容时 label 附数量）。待确认分区 = `decisionNote` Notice + 复用 `MainApprovalList` + `.cs-briefQueue` 待确认任务书 + 无 pending 时 `EmptyState`；任务分区复用 `MainJobList`；记录分区复用 `.cs-recordFilters` 与 `.cs-sessionList` / 生命周期动作 / 删除确认。footer 仅 `.cs-workbenchMemory` 的「长期记忆」+ `MEMOS_VIEWER_URL` 外链。`reviewBrief` 与 `reuse` 都先关抽屉；`reuse` 回 composer 并聚焦 `#cs-creation-idea`。busy / deciding 锁与 `main.approval.decide` / `creation.*` 动作不变。
  - **主 Bot 模型位（v0.13.2）**：`MainModelPicker` 定义在 `pages-create.tsx` 的 `useMainConversation` 之后；state `open / pane(root|model|effort) / catalog / loading / reload / saving`，`rootRef`、`triggerRef`、`useId()` 连接 `aria-controls`。打开时 effect 调 `runAction('model.catalog')`（alive guard、异常 / 非法结果回退为 unavailable），`mousedown` + `touchstart` 外部监听关闭并重置 pane。触发器在 `.cs-composerActions` 内，显示 `sparkle` / 保存中 `Spinner` + `baseLabel`（`current.label || current.model || '跟随 DSH 默认模型'`）+ `effortLabel` + `chevronDown`；`aria-label`、`aria-haspopup="menu"`、`aria-expanded`、`aria-controls`、`aria-busy`；仅 `busy || working || uploading || saving` 时禁用，`mainBot: null` 时仍可打开。根 pane 的两行 `.cs-modelMenuRow` 是 `role="menuitem"`，有 efforts 时才显示「推理等级」；模型 pane 提供「跟随 DSH 默认模型」+ 按 provider 分组（`.cs-modelGroup` / `role="group"`）的 `role="menuitemradio"` + `aria-checked`，当前配置不在目录时追加「当前配置」分组，空目录 / 失败 / 加载中提示与「重试」；推理 pane 提供「模型默认推理等级」与 efforts 选项。选择走 `main.model.save`（保持菜单打开 on null 返回、`finally` 解锁、成功 close），已选中的值或「无当前模型时选默认」只关闭不发请求；保存期间 `.cs-modelTrigger` 与选项禁用。`onKeyDown` 处理 Escape（子 pane 回根 / 根关闭并 focus trigger）与 ArrowUp / ArrowDown 循环；`menuId` 用 `useId()`。
  - **状态与滚动**：删除了 `workspaceView`、`workspaceTopRef`、`chatWelcome` 与旧的 rail 滚动 effect；改为 `.cs-chatStream` / `.cs-mainChatLog` 自然滚动。审阅时滚动到 `#cs-brief-review` 的 effect 保留（`showingReview` 时）。旧 `modelOpen` state、顶栏「模型」Button、`MainModelModal` JSX 已从 `CreatePage` 删除；`MainModelModal` 只在历史 `MainPage` 使用。
- `src/client/markdown.ts`：无依赖纯函数 Markdown parser，导出 `parseMarkdown(source)` → typed block AST（heading / paragraph / code / list / blockquote / table / rule）、`parseMarkdownInline(text)` → inline AST（text / strong / em / del / code / link），以及 `safeMarkdownUrl(raw)`（仅显式 http(s) / mailto）。支持 fenced code（语言标签）、无序 / 有序 / 任务列表、GFM 对齐表格、引用、分隔线、反斜杠转义；软换行保留在段落 / 列表文本里；未闭合 fence / 强调按字面文本安全保留。图片语法 `![alt](url)` 只生成链接，不生成 `<img>`；原始 HTML 当字面文本；明确拒绝 `javascript:` / `data:` / `file:` / 协议相对等 URL。
- `src/client/ui-kit.tsx`：新增 `Markdown`（只把 AST 映射到 React 语义元素，不 `dangerouslySetInnerHTML`；代码块 `pre aria-label="{lang} 代码块"`，表格 `.cs-mdTableWrap` + align style，任务列表 `.cs-mdTask[data-checked]`，不可用链接 `.cs-mdLinkText`）与 `Drawer`（Radix Dialog + portal 留在 `.cs-shell`；`.cs-drawerBackdrop` / `.cs-drawer`；closeRef 保持 onClose 最新；`onOpenAutoFocus` 记原焦点、`onCloseAutoFocus` preventDefault 后归还；Esc / backdrop mousedown / 关闭按钮调用 onClose）。Modal / ConfirmDialog / Switch 的既有 Radix 实现与 API 不变；Select 仍保留原生 `<select>`。
- `src/client/styles.ts`：v0.13 在 `.cs-shell` 下重写创作页层（删掉 v0.11 / v0.12 的 `.cs-createWorkspace` / `.cs-createRail` / `.cs-railNavItem` / `.cs-mainChatHead` / `.cs-mainChatWelcome` 以及旧 1040 / 760 规则）：新增 `.cs-createTop` / `.cs-createHeading` / `.cs-createScope` / `.cs-topCount` / `.cs-createStage*`、全高 `.cs-mainChat` / `.cs-mainChat--empty` / `.cs-mainChatLog*` / `.cs-chatStream`、Drawer（backdrop / 460px sheet / head / body / foot / `.cs-workbenchPane` / `.cs-workbenchMemory` / 抽屉内 session row 换行）、Markdown `.cs-md*`（段落 pre-wrap、衬线标题、行内 code、代码块 / 表格横向滚动、任务复选框、引用与分隔线），以及 1040 / 860 / 760px 响应式覆盖。**v0.13.3** 在现有 token 上追加 `.cs-chatMeta` / `.cs-chatAvatar` / `.cs-chatAuthor`（角色头与 26px 头像）、助手 `.cs-chatBubble` 浅纸卡（width 100%、17px 20px 19px padding、发丝边、4px 16px 16px 16px 圆角、柔阴影）与 `.cs-ask*` 系列（列表 / 题头 / 单多选提示 / 选项 / 勾选框 / 两行文字 / 自定义标签 / TextInput 内距）；`.cs-chatStream` gap 28、`.cs-chatMsg` gap 8。无新增 token、无新主题或第二套弹窗。`.cs-shell.cs-shell--create .cs-scroll` 设 `padding:0; overflow:hidden; display:flex; flex-direction:column`。
- `src/client/pages-main.tsx`：不再作为一级页面；保留并导出 `MainModelModal`（仅供历史 MainPage / 对应测试，不再被创作页调用）、`MainApprovalList`、`MainJobList`（仍供创作页复用），`MainPage` 只为历史组件与 `test/client-main.test.tsx` 的组件级测试对象（不在导航中渲染）。`createMainPages` 在 `factory.tsx` 中先于 `createCreatePages` 创建并传入。
- 长期记忆：工作台抽屉 footer 只展示「长期记忆」+ MemOS Viewer；旧记忆卡片、候选审核、启停、编辑、导入 / 导出等 UI 与 CSS 已删除。`test/client-create-workspace.test.tsx` 断言顶栏「工作台」/ Drawer 分区 / 计数 / 主 Bot 对话行为；`test/client-main-chat.test.tsx` 断言 retained session 投影、错误 / 重试 / loadOlder / 卸载释放、附件气泡与 Markdown 渲染；`test/markdown.test.tsx` 单独断言 parser / 安全 URL / 语义渲染。
- 页面通过 snapshot / action HTTP 读取 / 写入；主 Bot 消息复用 DSH retained session 的 `eventSource` / `session`（`mainChatAccess.retainSession`）；打开工作会话与「在 DSH 中打开」用 `uiWorkspace.openSession`；`src/client/factory.tsx` 提供 App shell / runAction / 恢复入口。
## 7. Promptfoo 离线 golden 与 CI

- `evals/promptfoo/golden.json`：17 个 case（主 Bot 工具面、9 类 golden 路由、聊天确认≠点击确认卡、MemOS 不写记忆、确认卡摘要失效、执行中补充要求、任务书 / Skill / 执行 Prompt 契约）。
- `evals/promptfoo/oracle.ts`：确定性 oracle，直接调用真实 `createMainTools`、真实 prompt builder、真实 `StudioEngine` / fixture 验证摘要失效与执行中 `steer` 路由；不调用模型、不联网。
- `scripts/eval-promptfoo.ts`：读取 golden，调用 Promptfoo `evaluate()`，用函数型 provider 与 javascript assertions；打印 `Promptfoo offline golden: 17/17 passed`（76 assertions，含 v0.13.3 的 `ask_user_question`、`不是每条消息都需要提问`、`multi_select: true`、v0.13.4 的主对话直接展示任务书 / 交付文件、执行完成 `deliverables` 清单与禁登记过程文件，以及 v0.17.0 的执行中补充不重写 brief / 不增 job 或 approval / 恢复 running / prompt 引导）；失败设置 exitCode。
- 命令：`pnpm eval:promptfoo`；`pnpm verify` 顺序为 `typecheck → build → test:coverage → eval:promptfoo → bench`。
- `.github/workflows/ci.yml`：Node 24 + pnpm 10.32.1，`pnpm install --frozen-lockfile` 后 `pnpm verify`。不把付费模型评测放进普通 CI。
- Promptfoo CLI 的本地 SQLite dashboard 依赖嵌套 `better-sqlite3@12.11.1` 原生绑定；当前用程序化 API 避开该 CLI 依赖，不要求额外批准构建脚本。相关背景见 `docs/TESTING.md`。

## 8. 数据目录与运行时

- `<studioRoot>/studio.db`（+ WAL/SHM）：Studio 业务状态。
- `<studioRoot>/briefs/<creationId>.md`：确认后的任务书 Markdown（文件仍由 Host 原子写）。
- `<studioRoot>/sessions/<session-id>/`：原生会话 cwd；Skill 挂载在 `.dsh/skills/`，媒体产物在 `outputs/{image,video,audio,3d}/`。
- `~/.dsh/memos-plugin/data/memos.db`、`~/.dsh/memos-plugin/`：MemOS 官方插件自有数据；Viewer `http://127.0.0.1:18801`。雕龙阁不读写它的表，也不在 Studio schema 中建 memories。
- 旧 `studio.json`、`memory.json`、旧 `briefs/`、旧 `sessions/` 与旧备份在本次验收时已归档出数据目录，不参与运行时；没有任何旧 JSON 恢复 / 迁移路径。

## 9. 测试与命令

```bash
pnpm verify              # typecheck + build + coverage + promptfoo + bench
pnpm test                # vitest
pnpm test:coverage       # 门槛 lines≥98 / functions≥95 / statements≥95 / branches≥90
pnpm design:check        # 设计契约 + 截图证据
pnpm eval:promptfoo      # 17 离线 golden / 76 assertions
pnpm bench               # 本地性能预算
pnpm build               # dist/index.js + dist/client.js
```

当前实测见 [docs/TESTING.md](TESTING.md)：48 test files / 523 tests，statements 96.91% / branches 90.32% / functions 97.60% / lines 98.68%，Promptfoo 17/17（76 assertions）。**不降低 `vitest.config.ts` 阈值。**

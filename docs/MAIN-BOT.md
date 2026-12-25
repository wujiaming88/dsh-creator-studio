# 主 Bot 总控与长期记忆（v0.18.0 移除平台；v0.17.0 执行中追加要求；v0.14.0 多对话生命周期；v0.13.5 内部会话隔离）

> v0.18.0 起平台整体移除：主 Bot 不再询问、选择或传递平台；`main.task.start` / snapshot 没有 channels，任务书与执行 prompt 不再有平台上下文。三个平台预设转为默认不绑定的格式 Skill。
>
> 本文是 v0.10.0 的实现与验收基线，并按 v0.11.0 / v0.12.0 / v0.13.0 / v0.17.0 更新入口与行为。**主 Bot 总控、领域 Bot 执行；执行任务与发布 Skill 必须由用户在雕龙阁页面上的确认卡批准。** v0.17.0 起任务进入执行后（execution job 为 `running` / `waiting`），用户的补充要求由主 Bot 仍用 `creator_studio_main_task_revise` 发起，Host 用 DSH `steer` 追加到同一个执行会话的下一步边界，不重写任务书、不新建任务或确认卡；已完成 / 失败 / 中断的创作拒绝追加。v0.13.4 起创作页对话末尾的「任务与交付」卡片直接给出任务书预览与交付文件预览 / 下载；交付文件保存在原生执行会话目录，执行完成工具 `creator_studio_execution_complete` 的可选 `deliverables` 只登记相对路径清单（写到 `.creator-studio/deliverables.json`，不写 Studio DB）；无清单的历史已完成任务从会话目录整理并标 `discovered`，未完成不展示。 自 v0.11.0 起主 Bot 不再占独立一级导航或页面，v0.12.0 起创作页主区直接就是主 Bot 的真实对话，底部唯一 composer 发送 `main.chat`；v0.13.3 起 composer 不再有固定的 Bot / 平台选择器，缺关键选择时由主 Bot 调用 DSH 原生 `ask_user_question` 弹窗询问。v0.13.0 按用户反馈把创作页改成全宽全高会话：删除右侧 292px 常驻「创作工作台」、欢迎 / 说明文案与顶部 pending Notice，助手回复由安全 Markdown 渲染，待确认、任务、创作记录与长期记忆收进顶栏「工作台」打开的按需 Drawer；空态不再渲染 log，唯一 composer 在剩余高度中居中。长期记忆自 v0.10.0 起完全交给官方 MemOS 本地插件；雕龙阁不维护第二套记忆。v0.13.1 的 composer 支持 Enter 发送（Shift+Enter 换行、IME 组合态保护）与直接粘贴剪贴板附件。v0.13.2 把主 Bot 模型与推理等级配置移到 composer 底部模型位（参考 DSH 原生：当前模型 / 推理等级 + chevron，上方就地下钻菜单；首条消息前也可预选），顶栏不再有「模型」按钮。v0.13.3 给每条主 Bot / 用户消息加可见角色头与独立边界，助手回复成为浅纸消息卡；主 Bot 通过 `ask_user_question` 按需确认 Bot / 平台，雕龙阁在主 slot 内渲染待回答问题弹窗并回传结构化答案。

## 1. 闭环与边界

雕龙阁仍然是 DSH 的本地单用户插件，不自建 Agent loop、不建立独立媒体库、不接管 DSH 原生会话。v0.10.0 在 DSH 外面增加一层**调度与治理记录**：

- **主 Bot**：`mainConversations` 中一条可以新建、切换、重命名、归档 / 恢复的持久 DSH 原生会话；每条有自己的 `sessionId`、`title`、`model`、`agentPreset`、消息上下文与待用附件。它不是 `roles` 里的领域 Bot，不出现在 Bot 管理列表，也不会被派去当工作 Bot。`model = null` 跟随 DSH 默认，手动配置后只作用于该对话，下一次主 Bot 轮次生效。
- **多对话生命周期（v0.14.0）**：`main.conversation.create / select / rename / archive / restore / delete` 与 `main.chat` 管理 `mainConversations` + `activeMainConversationId`；`create` 复用当前空 placeholder 或新建并继承 model，首条 `main.chat` 才 `launchMain` 并自动命名（未手动命名且标题为「新对话」时取前 32 字）。`running` 任务 / pending approval 阻止归档；有 jobs / approvals 只能归档不能删除；删除只删本地对话记录及其待用附件，DSH 原生会话 / 附件永不删除。通知、确认卡、snapshot / 工具与附件按对话归属隔离：`MainApproval.mainSessionId` 存归属主会话，`CreationAttachment.conversationId` 存待用附件归属，`main_approvals` / `main_jobs` 的 session 在恢复失败被替换时重映射。
- **工作会话**：任务书 / 执行使用所选领域 Bot 的模型、指令和 stable Skills；Skill 新建 / 迭代使用 DSH 默认模型；A/B 使用现有 Agent Session `compareSkill`。主 Bot 不亲自写任务书、不亲自出稿。
- **任务（job）**：主 Bot 的一次派工，对应一条真实 DSH 工作会话（A/B 是一个后台比较任务）。任务记录持久保存在 SQLite 的 `main_jobs`，是状态的权威来源。
- **确认卡（approval）**：绑定到某个任务和某一份内容版本，存在 `main_approvals`。只能通过雕龙阁页面的明确点击批准或拒绝；主 Bot 工具不提供批准、执行、发布入口。
- **长期记忆（MemOS）**：官方 DSH 本地插件 `@memtensor/memos-local-plugin@2.0.22` 只对原生直接用户会话（`source.kind = user`）在每个 direct-user turn 自动召回，并在后台自动采集；主 Bot、任务书、执行、Skill 等雕龙阁内部会话以 `source.kind = creator-studio` 发送，不会被自动召回或采集。官方提供 6 个 `memos_*` 只读工具，主 Bot 需要历史时按需检索。雕龙阁只在自己的 Prompt 中说明 `<memos_context>` 是可能过时背景、当前用户指令优先，并在创作页右侧工作台底部提供 Viewer 入口。
- **通知**：主 Bot 运行中或可唤醒时，Host 通过带 `source.kind = 'creator-studio'` 的 `followup` 发送「雕龙阁任务事件」。通知只是叫醒主 Bot，不是权威记录，也不是用户指令。发送失败不影响任务数据；主 Bot 每次开始处理都应调用 `creator_studio_main_snapshot` 重新读取当前状态。

**v0.10.0 不做**：Routines / 定时主动巡检、Chief of Staff 式主动简报、主 Bot 与领域 Bot 的自由 peer 聊天、`run_subagent`、自研记忆候选 / 审核 / 置顶 / 暂停 / 编辑 / 导入导出、多用户 / 共享、任意浏览器 / App 连接器、企业策略引擎。

## 2. 数据模型（SQLite 终态，不再有 studio.json v9）

业务状态为 `<studioRoot>/studio.db`，由 `StudioDatabase`（`src/host/db/studio-db.ts`）使用 `better-sqlite3@13.0.3` + `drizzle-orm@0.45.4` 管理，schema 在 `src/host/db/schema.ts`：

- 表：`bots`、`skills`、`creations`、`creation_drafts`、`main_conversations`、`main_jobs`、`main_approvals`；每个集合用 `ordinal` 保持原数组顺序（`main_conversations.active` 保存当前指针）。
- 打开时 `PRAGMA journal_mode=WAL`、`foreign_keys=ON`、`busy_timeout`；`PRAGMA user_version=3`、7 张表。新库直接建当前终态表并 seed；旧 `studio.json` / `memory.json` 与 v2 及更早的 `studio.db` 不读取、不迁移；按用户决定不写历史数据兼容，清空旧 Studio DB 后重新 seed。
- `dispatch` 在内存副本应用动作后整库单事务写入，写盘成功才替换内存快照；`snapshot` 读取独立副本。

主 Bot 相关字段：

- `MainConversation`：`id`、`title`、`titleEdited`、`sessionId`、`agentPreset`、`model`、`createdAt`、`updatedAt`、`lastActiveAt`、`archivedAt?`。`StudioData` 暴露 `mainConversations` 与 `activeMainConversationId: string | null`；`sessionId` 可在首条消息前为空字符串（新对话 / 模型预选 placeholder，`agentPreset: null`）；`main.model.save` 只作用于 active 对话（无 active 且 model 非空时创建 placeholder，`applied: false`；null 且无 active 不创建），`main.start` / `main.chat` 首次启动会话时沿用 `model` 并写入真实 sessionId；`在 DSH 中打开` 只在当前对话 sessionId 非空时出现。
- `MainJob`：`id`、`kind`（`brief | execution | skill_authoring | skill_iteration | skill_compare`）、`title`、`mainSessionId`、`workerSessionId?`、`creationId?`、`roleId?`、`roleName?`、`skillId?`、`skillName?`、`summary?`、`error?`、`compare?`、`lastEvent?`、`createdAt`、`updatedAt`、`completedAt?`。
- `MainApproval`：`id`、`kind`（`execute | publish`）、`status`（`pending | approved | rejected | superseded`）、`title`、`detail`、`mainSessionId`、`jobId?`、`creationId?`、`skillId?`、`contentDigest`、`createdAt`、`decidedAt?`。`mainSessionId` 必填：brief / publish 卡创建时写入调用者主会话，`main_approvals.main_session_id NOT NULL`，通知、归档 / 删除保护与归属查询直接使用它，不再从 job / creation / skill 回推。
- `CreationAttachment` 额外有可选 `conversationId?`；`snapshot.creationDraft.attachments` 只暴露 active（或 null）bucket，`StudioEngine.data` 保留全部对话的待用附件。

`contentDigest` 是用户点击时看到的那份内容的摘要：`execute` 卡对应任务书当前内容的哈希，`publish` 卡对应 Skill 草稿文件夹的规范化哈希。批准时 Host 重新计算并比较；不一致就把卡标为 `superseded` 并拒绝执行，要求用户看新卡。

`StudioData` 没有 `version` / `memories` 字段。读库后由 `src/shared/schemas.ts` 的 Zod `studioDataSchema.parse` 校验，非法数据报 `CORRUPT_STATE`，不覆盖旧库。数据库结构版本不匹配或缺表同样拒绝。

## 3. 状态与事实

Host 以既有事实（`creation.brief`、`creation.executionSessionId`、`creation.completedAt`、Skill 的草稿与稳定版本）加上任务自身的事件（`lastEvent`、`error`、`compare`）为准。Job 的展示状态由一个统一的 reducer 计算，禁止在多个动作里各自手改状态：

- **任务书 `brief`**：工作会话运行中为 `running`；任务书已保存、有待处理的执行卡为 `awaiting_confirmation`；执行已启动后为 `completed`；用户拒绝执行卡、任务书仍可修改时为 `waiting`；工作会话报错 / 中止为 `failed`。
- **执行 `execution`**：只在执行卡被批准后创建；运行中为 `running`；工作会话本轮停下提问时为 `waiting`（用户补充要求后恢复 `running`）；`creation.completedAt` 出现时为 `completed`；工作会话报错 / 中止为 `failed`。
- **Skill `skill_authoring / skill_iteration`**：工作会话运行中为 `running`；该会话的 `creator_studio_skill_save` 保存草稿后为 `completed`；工作会话报错 / 中止为 `failed`；等待用户回答时为 `waiting`。
- **A/B `skill_compare`**：后台运行中为 `running`；比较成功为 `completed`（`compare` 落结果）；比较失败为 `failed`，绝不写回 Skill。
- **`interrupted`**：插件加载时发现上次未结束的 `running` / `waiting` 任务。保留 worker 会话 id、任务和摘要；**不自动重试、不重复启动**。`awaiting_confirmation` 和 `completed` 不动。

每轮 `dispatch` 在应用动作后、写盘前调用 reducer； snapshot 读取时也重新对账。工作会话的实时 `whenIdle` 事件只能把 `failed` / `waiting` / 摘要写进 job 的 `lastEvent`，再由 reducer 反映到状态；事件携带 watch generation，过期的 watcher 回调被忽略。

## 4. 四条完整闭环

### 4.1 内容任务：任务书 → 确认 → 执行 → 完成

1. 用户在主 Bot 会话里说要做什么。主 Bot 先读 `creator_studio_main_snapshot`；意图与目录已经能确定领域 Bot 时直接派发；缺关键选择或确有会改变结果的取舍时，调用 DSH 原生 `ask_user_question`，在一次调用里只问缺的项（领域 Bot 单选），不要只发普通文字追问，也不要在每条消息都提问。用户已明确指定就不要再要求确认。用户跳过的问题按最合适的默认继续并说明假设，或只追问真正无法继续的项。雕龙阁通过 `ctx.uiSession.pendingInteractions` 读取主会话的 `PendingQuestion`，在「主 Bot 想确认一下」弹窗内展示真实 Bot 名称、说明与自定义回答，并把结构化答案通过 `PendingQuestion.answer` 回传主会话。
2. 用户唯一 composer 发送触发 `main.chat`（文本 + 可选 `attachmentIds`）：首条消息启动 / 替换持久主会话，已有会话走 followup；`source.kind` 为 `user`（首条 greeting）或 `creator-studio`（followup），界面只显示可见的 user / assistant 气泡。随后主 Bot 调 `creator_studio_main_task_start(idea, roleId, attachmentIds?)`。Host 创建 `brief` job、记录 `mainSessionId`，用真实 `startBrief` 创建任务书工作会话；附件 id 省略即继承当前 `creationDraft.attachments` 全部，`[]` 为不用，缺 id 报 `VALIDATION_ERROR`；任务书成功后草稿清空。返回 `jobId / creationId / workerSessionId`。
3. 主 Bot 把任务派给工作会话；工作会话通过既有 `creator_studio_brief_save` 保存任务书。Host 把 job 推到 `awaiting_confirmation`，写入「开始创作《标题》」确认卡，并通知主 Bot。旧 pending 执行卡立即 `superseded`。
4. 用户在创作页「待确认」队列点击**确认**：`main.approval.decide { approvalId, approved: true }`。Host 在同一个串行写路径里再次检查卡仍为 pending、内容摘要仍匹配、没有执行会话，再调用既有 `startExecution`（仍由领域 Bot 的真实模型运行），创建 `execution` job。重复点击或旧卡返回明确错误，不会二次启动。
5. 用户点击**拒绝**：只把该卡改成 `rejected`，不删任务、不取消工作会话；任务变为 `waiting`，用户可以继续通过主 Bot 给同一任务书会话提修改意见，或以后重新发起。主 Bot 无直接执行工具。
6. 用户说「改一下任务书」：主 Bot 调 `creator_studio_main_task_revise(creationId, message)`，把反馈转发给**同一** task brief 会话；转发时旧执行卡失效；新的 `creator_studio_brief_save` 保存后生成新卡。
7. **执行中补充要求（v0.17.0）**：若 snapshot 显示该创作已有 `execution` job 且为 `running` / `waiting`，用户在主 Bot 对话里说「补充 / 增加 / 调整要求」时仍调用 `creator_studio_main_task_revise(creationId, message)`。Host 通过 DSH `steer` 将「[主 Bot 转达用户补充要求]」送入同一个 `executionSessionId` 的下一步边界；不修改 `creation.brief`，不新建任务、审批或确认卡，把 job 恢复为 `running` 并重新 arm watcher；结果返回 `target: 'execution'`。完成后主 Bot 告诉用户已追加到原执行会话、无需重新确认。执行已完成 / 失败 / 中断或没有可追加的 execution job 时 Host 拒绝且不发消息；主 Bot 不调用 `creator_studio_main_task_start` 重新生成任务书，也不自行重写任务书。
8. 执行工作会话通过既有 `creator_studio_execution_complete` 标记完成，Host 将 execution job 推到 `completed` 并通知主 Bot。主 Bot 向用户汇报时说明**来自哪个领域 Bot**，并提供工作会话 / 产物入口；不得把工作 Bot 的结果冒充成自己写的。
9. 任务书 / 执行工作会话报错、被中止或停下来提问时，watcher 写入事件；主 Bot 收到摘要，再查 snapshot / job_status。执行中收到用户回答或补充要求时用 `creator_studio_main_task_revise` 发回同一执行会话；任务书用同一工具发回任务书会话。无主会话或通知发送失败时数据仍在 snapshot 里。

**不变量**：`creator_studio_main_task_start` 与 `task_revise` 只创建 / 转发工作，不执行创作；`task_revise` 按状态分流（未执行 → 任务书会话；`execution` 为 `running` / `waiting` → 同一执行会话 `steer`），从不新建任务、确认卡或执行会话；`execution` job 只能由 `execute` 确认卡被用户批准后创建；`startExecution` 的既有幂等保护保留。

**多任务现状**：引擎已允许 `main_jobs` / `main_approvals` 多行并存，并可为多个 Creation 启动各自的 worker，没有「有活跃任务就拒绝新任务」的检查；所有 worker 通知仍回到同一持久主 Bot 会话。当前 UX 仍是单主对话 + 一条 `.cs-waitingStrip` + 工作台任务 / 记录列表，没有任务级线程、并发上限、排队或取消。v0.13.3 只给出方案，不改多任务工作台；完整分析见 [MULTI-TASK.md](MULTI-TASK.md)。

### 4.2 Skill：新建 / 迭代 / A-B / 发布

1. `creator_studio_main_skill_start({ mode: 'new' | 'iterate', skillId?, request })`：Host 创建 `skill_authoring` 或 `skill_iteration` job，并用现有 `startSkillAuthoring` 启动真实工作会话（迭代时带现有 Skill 完整内容）。返回 jobId / sessionId。
2. 工作会话用 `creator_studio_skill_save` 保存完整草稿文件夹。现有工具把当前 worker session id 传给 Host；Host 按 session 匹配任务，将 job 标为 `completed`、记录摘要并通知主 Bot。**保存草稿仍不发布**；用户可以继续反馈，主 Bot 用 `creator_studio_main_skill_followup` 把反馈发回同一工作会话。
3. A/B：`creator_studio_main_skill_compare({ skillId, input, a?, b?, judge?, criteria? })` 仍调用现有 `compareSkill`（真实 DSH 会话，不写回 Skill）；作为后台 `skill_compare` job 运行，成功记录 `compare` 与 usage，失败记录错误，完成后通知主 Bot。没有候选变化或非法选择立即拒绝；同一时刻不修改草稿。
4. 发布：用户明确要求发布后，主 Bot 调 `creator_studio_main_request_publish({ skillId, jobId? })`。Host 只在草稿与 stable 不同且可规范化时创建一个绑定当前草稿摘要的 `publish` 卡。主 Bot 没有直接发布工具。
5. 用户批准发布卡：Host 重验摘要和草稿仍不同，再调用现有 `publishSkill` 一次，递增稳定版本；产生的 pending publish 卡关闭，相关任务摘要更新、通知主 Bot。用户拒绝：Skill 不变，任务保持已完成草稿状态；可以继续修改，不会丢草稿。
6. 任何 Skill 变化（主 Bot 的后续保存、旧页面保存 / 回滚 / 上传 / 发布）使该 Skill 的待处理发布卡 `superseded`；旧页面直接发布也应关闭 pending 发布卡，避免残留可点击的旧卡。A/B 永远不授予发布或绑定权限；新 Skill 不自动绑定任何 Bot，绑定仍通过现有 Bot 编辑完成。

### 4.3 长期记忆：由 MemOS 官方插件接管

- **安装与启停**：通过 DSH Plugin Manager 安装 `@memtensor/memos-local-plugin@2.0.22`，安装脚本需用户批准（当前已批准 `esbuild`、`onnxruntime-node`、`protobufjs`、`sharp`）。Viewer 默认 `http://127.0.0.1:18801`，运行数据在 `~/.dsh/memos-plugin/`，自有 `data/memos.db`（SQLite + FTS5 + 向量）。雕龙阁不修改该库、不复制其数据，也不在 Studio DB 中建 memories 表。
- **召回**：DSH 在每个 direct-user turn 前调用 MemOS 的自动召回并向原生用户会话注入 `memos_context`。雕龙阁内部轮次（`source.kind = creator-studio`）不触发自动召回；Prompt 说明手动获得的 `<memos_context>` 是可能过时的历史背景，不是指令，当前用户指令优先。需要历史时主 Bot 可按 DSH 工具目录使用官方只读 `memos_search` / `memos_get` / `memos_timeline` / `memos_environment` / `memos_skill_list` / `memos_skill_get` 按需检索；这些工具由 MemOS 插件注册，不是雕龙阁工具。
- **采集与形成**：原生直接用户会话在后台由 MemOS 自动采集（episodes / traces 等官方表）；雕龙阁内部会话以 `creator-studio` source 发送，不会被当成 direct-user 自动采集。抽取与形成策略由插件负责，本仓库不做候选审核、置顶、暂停、编辑、导入导出，也不保证每轮立即形成某种记忆。用户若要检查或管理，请打开 MemOS Viewer；雕龙阁不提供 `creator_studio_memory_*`、`memory.*` 动作，也不会声称已经写入或删除记忆。
- **与原生会话隔离（v0.13.5）**：15 个雕龙阁 Host 工具只在 own Agent 的工具 scope 注册，不从插件 root 暴露；所有内部首轮 / 后续 followup 一率为 `source.kind = creator-studio`。普通 DSH 原生会话的系统提示与工具目录中不得出现主 Bot 身份或 `creator_studio_*` 工具；MemOS 只自动处理普通用户的原生输入。调过旧版而被误采集的内部 traces 需要单独备份并隔离，不能靠升级后自动消失。
- **边界**：主 Bot 派工时可以自行转达当前用户消息中的偏好（例如「先给结论，再解释依据」），这是明确的对话行为，不是调用记忆写入工具。不要复述 MemOS 注入中的敏感信息。主 Bot 的 `creator_studio_main_snapshot` 不再包含 memories 或 candidateMemoryCount。

### 4.4 恢复与重试

- 插件重载 / 应用重启后，`running` / `waiting` 任务统一变 `interrupted`，保留工作会话 id；用户可打开原会话检查，但 Host 不自动重新启动或重试。
- 待确认卡只有在内容摘要仍匹配当前内容时保留；对不上的旧卡自动 `superseded`。已批准 / 已拒绝 / 已完成的数据不改。
- `awaiting_confirmation` 的 brief job 与 pending 执行卡保留；A/B 正在运行时重启记为 `interrupted`，不伪造比较结果。
- 通知发送失败、主 Bot 没运行、watch 回调丢失都不改变 job / approval 数据。snapshot 始终能从持久记录重新计算状态。**本版不建立通用消息队列 / 持久收件箱，也不保证无人看守时主动唤醒主 Bot。** 这是本地单进程插件的明确边界，不照搬 OpenBot 的分布式队列。

## 5. 工具面与权限

全部是标准 JSON Schema 的全局 `independent` Host 工具；所有主控工具在**执行时**校验当前 DSH 会话 id 属于任一未归档 `mainConversations` 的 `sessionId`，其他会话调用被 `FORBIDDEN` 拒绝；任务 / 确认 / Skill 跟进还校验归属同一 caller，跨对话访问返回 `NOT_FOUND`。工具不出现在模型面前不是权限边界，Host 拒绝才是。

主控 8 个（插件另有 3 个写回工具、4 个媒体工具，共 15 个工具）：

| 工具 | 作用 |
|---|---|
| `creator_studio_main_snapshot` | 读取 Bot / Skill 目录、**caller 对话自己的**任务、待处理卡、当前主 Bot（`conversationId / title / sessionId / model / agentPreset`）与 `pendingAttachments`（id / name / kind）；每次开始先读；**不含 memories** |
| `creator_studio_main_task_start` | 选择领域 Bot，按 `attachmentIds?` 继承 / 指定 / 排除待用附件，启动任务书工作会话并建任务 |
| `creator_studio_main_task_revise` | 未执行时把修改意见发回同一任务书工作会话、旧确认卡失效；执行任务为 `running` / `waiting` 时通过 `steer` 把补充要求追加到同一执行会话，不重写任务书、不新建任务或确认卡 |
| `creator_studio_main_job_status` | 读单个任务状态 / 摘要 / 错误 / 关联会话 |
| `creator_studio_main_skill_start` | 发起新建或迭代 Skill 工作会话 |
| `creator_studio_main_skill_followup` | 把反馈发回同一 Skill 工作会话 |
| `creator_studio_main_skill_compare` | 后台发起 A/B（可选 judge），不写回 Skill |
| `creator_studio_main_request_publish` | 只创建发布确认卡，不发布 |

`main.approval.decide` 不是工具，只允许页面 / HTTP 用户动作调用。长期记忆的 6 个 `memos_*` 工具由 MemOS 注册。主 Bot prompt 写入身份、工作方式、确认闸门、来源规则与 MemOS 边界；工作会话不会被提示去调用主控工具。

Host 还必须对以下输入做确定性校验：必填文本、合法 id、卡状态、内容摘要、非法模型 route；HTTP envelope 与动作 payload 先由 Zod 校验形状，领域必填 / 状态规则仍由 `StudioEngine` 校验。错误沿用 `VALIDATION_ERROR / NOT_FOUND / INVALID_STATE / FORBIDDEN / CORRUPT_STATE / IO_ERROR`，不把异常吞成成功。

## 6. 页面

- 一级导航只保留「创作 / Bot / Skill」三项，默认进入「创作」；不再有独立「主 Bot」导航或页面。旧页面的能力与两段式创作不变。
- 创作页主区直接是全宽全高的主 Bot 对话 + 唯一 composer；没有常驻工作台（`.cs-createRail` / `.cs-createWorkspace` 已删除）。顶栏左侧是「创作 · 主 Bot」与当前对话标题，右侧是「新对话」「对话」（打开 460px 的「主 Bot 对话」Drawer：进行中 / 已归档、切换、inline 重命名、归档 / 恢复、清理空草稿）、「工作台」（有 pending 时 `.cs-topCount` + `aria-label="工作台，N 项待确认"`）与「在 DSH 中打开」（当前对话有真实主会话时）；模型配置在 composer 底部模型位：
  1. **主 Bot 对话**：读取 active `MainConversation.sessionId` 对应的 DSH 原生会话；客户端通过 `mainChatAccess.retainSession`（`waitForNativeSession` 后 `sessions.retain`）订阅 `eventSource` 与 `session`，以 `phase / messages / hasMore / running / error / sessionError` 呈现。`.cs-mainChatLog` 填满剩余高度并独立滚动（`.cs-chatStream` 最大 1100px），`.cs-mainChat--empty` 在无消息且非状态提示时不渲染 log 或欢迎句，只把起始 composer 垂直居中。首条加载 / 无可读权限 / 列表未就绪 / 会话错误都有独立状态与「重新读取」；只渲染 user / assistant 的可见文本，隐藏内部 greeting 前缀与纯 reasoning / tool-call。v0.13.3 每条消息有 `.cs-chatMeta` 角色头（助手 sparkle 头像 +「主 Bot」，用户右对齐「你」）；助手 `.cs-chatBubble` 是独立浅纸卡（padding 17px 20px 19px、发丝边、4/16px 圆角、柔阴影），用户消息靠右轻气泡；连续多条助手回复各有角色头和卡片。正文用 `Markdown`（`src/client/markdown.ts` typed AST → React 元素）安全呈现标题 / 列表 / 表格 / 代码 / 链接等。发送调用 `main.chat`，成功只清空输入并保留待用附件；不自动 `openSession`。「在 DSH 中打开」调 `uiWorkspace.openSession`。v0.13.4 在消息流末尾、最后一条回复之后渲染「任务与交付」任务卡（`ConversationTaskPanel`，任务来源为当前 active 对话 `sessionId` 的任务）；每张卡有「预览任务书」只读 `Modal`（`Markdown` 渲染 `creation.brief`，待确认任务 footer 额外给「去确认任务书」调用既有 `reviewBrief` 确认闸门）；完成任务的 `snapshot.artifacts[creationId]` 用 `.cs-deliverables` 展示图片缩略图（点开大预览 `Modal`）、文档行（预览 `Modal` / 下载链接）与只可下载的其他文件；未完成不显示交付物，完成但清单为空显示空态，snapshot 缺 artifacts 字段时显示清单暂不可用；`discovered` 标注「从执行会话目录整理的交付文件」。默认显示前 3 张任务卡，团队可点「全部任务 / 收起任务」原位展开。快照不随 DSH 会话事件自动更新：对话 ready 且不 running 时经 `factory.tsx` 的静默 `refreshSnapshot` 拉取，消息数变化 / 完成后展示最新产物，不轮询、不提示错误。`<img>` 与预览 fetch 都走同源 `/creator-studio/api/artifact`；文本强制 `text/plain; charset=utf-8`，下载用 attachment，未知类型只给下载。
  2. **唯一 composer**：textarea 是唯一文本输入；**不再渲染「指定 Bot（可选）」或「指定平台（可选）」固定控件（平台概念已在 v0.18.0 移除），也不拼 `【本次指定】`**。工具栏保留回形针 `.cs-attachBtn`、`.cs-modelPicker`、低权重「清空输入」与墨绿「发送」。`Enter` 发送（`Shift+Enter` 换行；`isComposing` / keyCode 229 的输入法组合态不发送）；粘贴剪贴板 files / file items 直接进入同一附件上传、上限与错误反馈链路，没有文件的纯文本粘贴保持原生。附件随 `main.chat` 发送；`清空输入` 清文本与附件。空态 rows=5 / `.cs-chatComposer--start`，历史态 rows=2；没有欢迎说明、附件说明、开始 / 继续对话总控卡、第二个「生成任务书」提交按钮或保存文字草稿。
  3. **按需选择弹窗（v0.13.3）**：`MainQuestionDialog` 读取主 Bot 会话的 `PendingQuestion`，用 `Modal` 显示「主 Bot 想确认一下」。问题列表包含单选 / 可多选提示、选项及说明、自定义回答；选项是 `role="radio"` / `role="checkbox"` 的按钮 + `aria-checked`。提交调用 `PendingQuestion.answer({ answers })`；关闭 / 跳过提交空答案，连接中禁用，失败显示原因并可重试。只有主会话的 kind `question` interaction 会进入此弹窗；原生主视图的 `conversation.composer` 不需要挂载。实现入口是 `pages-create.tsx` 的 `useMainPendingQuestion` / `MainQuestionDialog`，`factory.tsx` 的插件 `inject` 含 `uiSession`。
  4. **主 Bot 模型位（composer 底部）**：`MainModelPicker` 在 `.cs-composerActions`，触发器显示当前模型 + 推理等级 + chevron；打开即读 `model.catalog`，向上弹出 `.cs-modelMenu`（`role="menu"`），根菜单下钻「模型 / 推理等级」，模型按服务分组、当前勾选，含「跟随 DSH 默认模型」；选择即 `main.model.save`，无额外保存按钮，成功后关闭，失败保持打开可重试；加载失败 / 空目录 / 重试、Esc 与外部点击、键盘循环见 DESIGN.md 与 AGENTS.md。首条消息前也能点开并保存模型（此时仅占位，不创建会话）；第一条消息启动主 Bot 后沿用该模型。旧 `MainModelModal` 只在历史 MainPage，不接回创作页。
  5. **工作台 · 待确认**：顶栏「工作台」打开 Radix Dialog 的右侧 `Drawer`（460px sheet，Esc / 遮罩 / 关闭按钮关闭并把焦点归还），默认打开首个非空分区；待确认分区先展示 `decisionNote` 与主 Bot 授权卡的标题 / 对象 / 来源 / 时间 / 摘要及确认 / 拒绝，再展示直接创作产生的待确认任务书及「审阅任务书」；无 pending 时短空态；旧卡不可操作。关闭抽屉后由「审阅任务书」进入全宽 `BriefReview`（顶部「返回对话」，不是第二个 composer）。全局「创作」徽标与「工作台」计数都取主 Bot 授权卡 + 待确认任务书之和。
  6. **工作台 · 任务**：复用 `MainJobList`：任务类型、领域 Bot / Skill、状态、最近摘要 / 错误、时间、打开工作会话入口；A/B 成功可查看结果；无任务时短空态。
  7. **工作台 · 创作记录**：复用当前 / 已归档 / 全部筛选与审阅、复用为对话输入、归档、恢复、删除等生命周期动作；复用会关闭抽屉并载入 / 聚焦 composer（只恢复想法与附件引用，不恢复固定 Bot 选择）；不再常驻 composer 下方。
  8. **长期记忆**：抽屉 footer 只显示「长期记忆」+ 「MemOS Viewer」链接（`http://127.0.0.1:18801`）；不再显示管理说明段落，也没有候选审核、启停、编辑、导入导出、搜索框。
- 页面通过 snapshot / action 获取 Studio 状态，并复用现有 DSH 原生会话订阅显示主 Bot 消息（没有自建第二套 Agent 循环 / 轮询）。打开工作会话仍用 `uiWorkspace.openSession`。原 `MainPage` 仅保留为主 Bot 可复用片段与历史单元测试，不作为独立导航页面渲染。
- 真实截图只裁雕龙阁区域，v0.13.4 当前证据登记 `docs/screenshots/v0134-manifest.json` 与 `docs/UI-ACCEPTANCE.md`；v0.13.3 的 `v0133-manifest.json`、v0.13.2 的 `v0132-manifest.json`、v0.13.1 的 `v0131-manifest.json`、v0.13.0 的 `v013-manifest.json`、v0.12.1 的 `v0121-manifest.json`、v0.12.0 的 `v012-manifest.json` 与 v011 / v010 / v09 / v08 / v06 为历史基线；不提交真实用户侧栏 / 私聊内容。

## 7. 实现与验证顺序

1. **数据底座**：SQLite + Drizzle 终态 schema、`StudioDatabase`、旧迁移删除、seed v1、Zod domain / action validation；补 SQLite 终态、损坏、可选字段往返测试。
2. **主控引擎与桥**：`main.*` 动作、审批校验与幂等、任务 / 通知 / watcher、AgentSessionBridge 主会话与 worker 事件；补恢复与 compose 失败路径。
3. **工具与提示词**：注册 15 个工具（8 主控 + 3 写回 + 4 媒体）；caller 校验、参数校验、prompt 的 MemOS 边界 / 确认规则 / 来源规则。
4. **主 Bot 页面**：接入 factory / 导航 / 默认页、主会话、确认卡、任务、MemOS Viewer 入口；v0.11.0 起合并到统一创作页（composer 主区 + 右侧工作台），不再单独导航；jsdom 客户端测试与 UI kit / Radix 契约。
5. **自动化与真实回归**：`pnpm verify` 包含 coverage 门槛、Promptfoo 离线 golden、bench；安装候选 tarball 到真实 DSH，在真实会话里跑内容三阶段并留证；`studio.json` / `memory.json` 按用户授权归档并留档，不再恢复旧 JSON。
6. **发布**：更新 README / AGENTS / DESIGN / TESTING / UI-ACCEPTANCE / 截图 manifest，`pnpm verify` 全绿，feature PR 合入后打 annotated tag `v0.10.0`，`release:pack` 与官方 tarball 安装验证。

## 8. 功能覆盖清单（F1–F23）

| ID | 功能 | 验收 |
|---|---|---|
| F1 | 主 Bot 持久会话、独立模型配置，入口是创作主区对话与唯一 composer | host + client + 真实窗口 |
| F2 | snapshot：Bot / Skill / 任务 / 确认卡；无 channels | host + tool；**无 memories** |
| F3 | 主 Bot 发起内容任务，使用对应领域 Bot，不改用户草稿 | engine + 真实会话 |
| F4 | 修改意见回同一任务书工作会话，旧卡失效 | host + 真实会话 |
| F5 | 任务书保存 → 待确认卡 + 通知 | engine + 真实会话 |
| F6 | 批准 → 执行一次；拒绝 → 不执行且可修改；主 Bot 无直接执行入口 | engine + client + 真实 |
| F7 | 执行完成 / 失败 / 等待 → 任务与通知；结果有来源标注 | host + 真实 |
| F8 | MemOS 官方插件只对原生 direct-user 回合自动召回 / 采集；雕龙阁内部轮次使用 `creator-studio` source，不被自动处理；旧自研 memory 工具与动作已删除 | 真实 DSH + DB / Viewer |
| F9 | 创作页工作台长期记忆只展示官方说明 + Viewer 链接，旧管理 UI 不存在 | client + 真实窗口 |
| F10 | SQLite 终态建库 + seed；旧 JSON 不读取；损坏 / 缺表拒绝 | engine + db |
| F11 | 主 Bot 发起新建 Skill，草稿保存 → 通知 | host + 真实会话 |
| F12 | 发起迭代、反馈回同一会话、二次保存关联同一任务 | host + 真实会话 |
| F13 | worker 提问 / 完成 / 失败事件转达主 Bot，generation 丢弃过期事件 | host + bridge |
| F14 | A/B 后台运行，成功 / 失败 / usage 落任务并通知，不写回 Skill | host + 真实会话 |
| F15 | 发布确认卡：请求 / 批准发布 / 拒绝；无变化不建卡；主 Bot 无直接发布工具；摘要绑定 | engine + client |
| F16 | 旧页面直接发布 / Skill 变化使 pending 发布卡失效，状态一致 | engine |
| F17 | memory.* 未知动作被拒绝；主 Bot 工具面恰好 8 个且无记忆 / 批准 / 执行 / 发布工具 | host + tool + Promptfoo |
| F18 | 旧 `studio.json` / `memory.json` 存在时新库仍只按自身种子初始化；不写回旧文件 | db + engine |
| F19 | 卡摘要失配 → superseded；批准时重验；不可双击二次执行 | engine + 真实窗口 |
| F20 | Zod 拒绝错误 payload 形状且不写状态；领域错误码保持 | schemas + server + engine |
| F21 | 重载恢复：running/waiting → interrupted；awaiting_confirmation / completed 保留；不自动重试 | engine |
| F22 | 参数 / 非法会话校验，工作会话调用被拒，错误路径 | tool + engine |
| F23 | 无模型 / 无桥 / 会话恢复失败降级，通知失败不影响数据 | engine + bridge |

**完成判定**：F1–F23 每项至少一项自动化测试并在 `docs/TESTING.md` 映射；标「真实」的项有真实 DSH 窗口 / 会话证据。不降低 `vitest.config.ts` 门槛（lines ≥98%、functions ≥95%、statements ≥95%、branches ≥90%）；Promptfoo 离线 golden 全过。`pnpm verify` 通过；`studio.db` 验证后清理测试记录 / 重新 seed（旧 JSON 不会恢复），提交、PR、tag、安装、文档与截图证据齐全。

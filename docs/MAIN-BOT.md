# 主 Bot 总控与记忆（v0.10.0 实施与验收方案）

> 本文件是 v0.10.0 的实现与验收基线。已确认的产品边界不变：**主 Bot 总控、领域 Bot 执行；执行任务与发布 Skill 必须由用户在雕龙阁页面上的确认卡批准；记忆只在用户明确说「记住」或已确认决策时直接激活；主 Bot 是独立的内置 Bot，模型默认跟随 DSH，可单独配置。**

## 1. 闭环与边界

雕龙阁仍然是 DSH 的本地单用户插件，不自建 Agent loop、不建立独立媒体库、不接管 DSH 原生会话。v0.10.0 新增的是 DSH 外面的一层**调度与治理记录**：

- **主 Bot**：一条持久的 DSH 原生会话，标题「雕龙阁 · 主 Bot」。它不是 `roles` 里的领域 Bot，不出现在 Bot 管理列表，也不会被派去当工作 Bot。`mainBot.model = null` 跟随 DSH 默认，手动配置后只作用于主 Bot，下一次主 Bot 轮次生效。
- **工作会话**：任务书 / 执行使用所选领域 Bot 的模型、指令和 stable Skills；Skill 新建 / 迭代使用 DSH 默认模型；A/B 使用现有 Agent Session `compareSkill`。主 Bot 不亲自写任务书、不亲自出稿。
- **任务（job）**：主 Bot 的一次派工，对应一条真实 DSH 工作会话（A/B 是一个后台比较任务）。任务记录持久保存在 Host 的 `studio.json` 中，是状态的权威来源。
- **确认卡（approval）**：绑定到某个任务和某一份内容版本。只能通过雕龙阁页面的明确点击批准或拒绝；主 Bot 工具不提供批准、执行、发布入口。
- **记忆（memory）**：独立本地文件 `<studioRoot>/memory.json`，只为本插件的主 Bot 使用；不上云，不读取其他 DSH 会话，不自动注入领域 Bot 的工作会话。作用域用于治理和主 Bot 的定向检索。
- **通知**：主 Bot 运行中或可唤醒时，Host 通过带 `source.kind = 'creator-studio'` 的 `followup` 发送「雕龙阁任务事件」。通知只是叫醒主 Bot，不是权威记录，也不是用户指令。发送失败不影响任务数据；主 Bot 每次开始处理都应调用 `creator_studio_main_snapshot` 重新读取当前状态。

**v0.10.0 不做**：Routines / 定时主动巡检、Chief of Staff 式主动简报、主 Bot 与领域 Bot 的自由 peer 聊天、`run_subagent`、领域 Bot 自动召回记忆、多用户 / 共享、任意浏览器 / App 连接器、企业策略引擎。这些不进入本次功能清单。

## 2. 数据模型

### 2.1 `studio.json` v9

在 v8 上新增三个字段，既有 `roles / skills / channels / creations / creationDraft` 的语义不变：

- `mainBot: MainBotState | null`：`sessionId`、`agentPreset`、`model`、`createdAt`、`updatedAt`。
- `jobs: MainJob[]`：`id`、`kind`（`brief | execution | skill_authoring | skill_iteration | skill_compare`）、`title`、`mainSessionId`、`workerSessionId?`、`creationId?`、`roleId?`、`roleName?`、`skillId?`、`skillName?`、`summary?`、`error?`、`compare?`、`lastEvent?`、`createdAt`、`updatedAt`、`completedAt?`。
- `approvals: MainApproval[]`：`id`、`kind`（`execute | publish`）、`status`（`pending | approved | rejected | superseded`）、`title`、`detail`、`jobId?`、`creationId?`、`skillId?`、`contentDigest`、`createdAt`、`decidedAt?`。

`contentDigest` 是用户点击时看到的那份内容的摘要：`execute` 卡对应任务书当前内容的哈希，`publish` 卡对应 Skill 草稿文件夹的规范化哈希。批准时 Host 重新计算并比较；不一致就把卡标为 `superseded` 并拒绝执行，要求用户看新卡。

`studio.json` 只接受 v9；加载真实 v8 时一次性校验并迁移成 v9（补 `mainBot: null`、空 `jobs`、空 `approvals`，原有字段逐项保留），写盘成功后才算迁移完成。v7 及更早、缺少 v8 必需字段或损坏 JSON 都报 `CORRUPT_STATE`，不写盘。

### 2.2 `memory.json` v1

单独文件 `{ version: 1, entries: MemoryEntry[] }`，原子写。不存在时视为空，直到第一次记忆动作才创建；损坏时报 `CORRUPT_STATE`，不覆盖旧文件。

`MemoryEntry`：

- `id`、`kind`（`preference | decision | fact`）、`scope`（`global | bot | skill | project`）、`scopeId?`（非 global 必填，global 不得填写）、`text`、`pinned`、`enabled`、`status`（`active | candidate`）；
- `formedBy`（`user | main_bot | host_decision | import`）、`sourceSessionId?`、`sourceJobId?`；
- `supersedes?: string[]`、`supersededBy?: string`；
- `createdAt`、`updatedAt`。

**事实、偏好、决策进 Memory；做事方法 / 经验进 Skill，不放进 Memory。** `learning` 不是有效的记忆类型。

## 3. 状态与事实

Host 以 `studio.json` 中的既有事实（`creation.brief`、`creation.executionSessionId`、`creation.completedAt`、Skill 的草稿与稳定版本）加上任务自身的事件（`lastEvent`、`error`、`compare`）为准。Job 的展示状态由一个统一的 reducer 计算，禁止在多个动作里各自手改状态：

- **任务书 `brief`**：工作会话运行中为 `running`；任务书已保存、有待处理的执行卡为 `awaiting_confirmation`；执行已启动后为 `completed`；用户拒绝执行卡、任务书仍可修改时为 `waiting`；工作会话报错 / 中止为 `failed`。
- **执行 `execution`**：只在执行卡被批准后创建；运行中为 `running`；`creation.completedAt` 出现时为 `completed`；工作会话报错 / 中止为 `failed`。
- **Skill `skill_authoring / skill_iteration`**：工作会话运行中为 `running`；该会话的 `creator_studio_skill_save` 保存草稿后为 `completed`；工作会话报错 / 中止为 `failed`；等待用户回答时为 `waiting`。
- **A/B `skill_compare`**：后台运行中为 `running`；比较成功为 `completed`（`compare` 落结果）；比较失败为 `failed`，绝不写回 Skill。
- **`interrupted`**：插件加载时发现上次未结束的 `running` / `waiting` 任务。保留 worker 会话 id、任务和摘要；**不自动重试、不重复启动**。`awaiting_confirmation` 和 `completed` 不动。

每轮 `dispatch` 在应用动作后、写盘前调用 reducer；snapshot 读取时也重新对账。工作会话的实时 `whenIdle` 事件只能把 `failed` / `waiting` / 摘要写进 job 的 `lastEvent`，再由 reducer 反映到状态；事件携带 watch generation，过期的 watcher 回调被忽略。

## 4. 四条完整闭环

### 4.1 内容任务：任务书 → 确认 → 执行 → 完成

1. 用户在主 Bot 会话里说要做什么。主 Bot 先读 `creator_studio_main_snapshot`，缺 Bot / 平台就简短询问，不编造选择。
2. 主 Bot 调 `creator_studio_main_task_start(idea, roleId, channelIds)`。Host 创建 `brief` job、记录 `mainSessionId`，用真实 `startBrief` 创建任务书工作会话；不改变用户原来的 `creationDraft`。返回 `jobId / creationId / workerSessionId`。
3. 主 Bot 把任务派给工作会话；工作会话通过既有 `creator_studio_brief_save` 保存任务书。Host 把 job 推到 `awaiting_confirmation`，写入「开始创作《标题》」确认卡，并通知主 Bot。旧 pending 执行卡立即 `superseded`。
4. 用户在主 Bot 页面点击**确认**：`main.approval.decide { approvalId, approved: true }`。Host 在同一个串行写路径里再次检查卡仍为 pending、内容摘要仍匹配、没有执行会话，再调用既有 `startExecution`（仍由领域 Bot 的真实模型运行），创建 `execution` job。重复点击或旧卡返回明确错误，不会二次启动。
5. 用户点击**拒绝**：只把该卡改成 `rejected`，不删任务、不取消工作会话；任务变为 `waiting`，用户可以继续通过主 Bot 给同一任务书会话提修改意见，或以后重新发起。主 Bot 无直接执行工具。
6. 用户说「改一下任务书」：主 Bot 调 `creator_studio_main_task_revise(creationId, message)`，把反馈转发给**同一** task brief 会话；转发时旧执行卡失效；新的 `creator_studio_brief_save` 保存后生成新卡。
7. 执行工作会话通过既有 `creator_studio_execution_complete` 标记完成，Host 将 execution job 推到 `completed` 并通知主 Bot。主 Bot 向用户汇报时说明**来自哪个领域 Bot**，并提供工作会话 / 产物入口；不得把工作 Bot 的结果冒充成自己写的。
8. 任务书工作会话报错、被中止或停下来提问时，watcher 写入事件；主 Bot 收到摘要，再查 snapshot / job_status。无主会话或通知发送失败时数据仍在 snapshot 里。

**不变量**：`creator_studio_main_task_start` 与 `task_revise` 只创建 / 转发工作，不执行创作；`execution` job 只能由 `execute` 确认卡被用户批准后创建；`startExecution` 的既有幂等保护保留。

### 4.2 Skill：新建 / 迭代 / A-B / 发布

1. `creator_studio_main_skill_start({ mode: 'new' | 'iterate', skillId?, request })`：Host 创建 `skill_authoring` 或 `skill_iteration` job，并用现有 `startSkillAuthoring` 启动真实工作会话（迭代时带现有 Skill 完整内容）。返回 jobId / sessionId。
2. 工作会话用 `creator_studio_skill_save` 保存完整草稿文件夹。现有工具把当前 worker session id 传给 Host；Host 按 session 匹配任务，将 job 标为 `completed`、记录摘要并通知主 Bot。**保存草稿仍不发布**；用户可以继续反馈，主 Bot 用 `creator_studio_main_skill_followup` 把反馈发回同一工作会话。
3. A/B：`creator_studio_main_skill_compare({ skillId, input, a?, b?, judge?, criteria? })` 仍调用现有 `compareSkill`（真实 DSH 会话，不写回 Skill）；作为后台 `skill_compare` job 运行，成功记录 `compare` 与 usage，失败记录错误，完成后通知主 Bot。没有候选变化或非法选择立即拒绝；同一时刻不修改草稿。
4. 发布：用户明确要求发布后，主 Bot 调 `creator_studio_main_request_publish({ skillId, jobId? })`。Host 只在草稿与 stable 不同且可规范化时创建一个绑定当前草稿摘要的 `publish` 卡。主 Bot 没有直接发布工具。
5. 用户批准发布卡：Host 重验摘要和草稿仍不同，再调用现有 `publishSkill` 一次，递增稳定版本；产生的 pending publish 卡关闭，相关任务摘要更新、通知主 Bot。用户拒绝：Skill 不变，任务保持已完成草稿状态；可以继续修改，不会丢草稿。
6. 任何 Skill 变化（主 Bot 的后续保存、旧页面保存 / 回滚 / 上传 / 发布）使该 Skill 的待处理发布卡 `superseded`；旧页面直接发布也应关闭 pending 发布卡，避免残留可点击的旧卡。A/B 永远不授予发布或绑定权限；新 Skill 不自动绑定任何 Bot，绑定仍通过现有 Bot 编辑完成。

### 4.3 记忆：写入、审核、召回、管理

**写入只走 `StudioEngine.dispatch`**：

- 用户在记忆页手动添加：直接 `active`、`formedBy = 'user'`。
- 已确认决策：Host 在用户批准执行或发布卡后，确定性地保存一条 `decision` 记忆（执行归属到领域 Bot scope；发布归属到 Skill scope；`formedBy = 'host_decision'`，来源记 approval / job）。被拒绝的卡不写决策记忆。
- 主 Bot 的 `creator_studio_memory_save`：只有 Host 确认当前主会话最近一条真实用户消息明确要求「记住」时才写入 active；Host 未看到该依据、或消息只是推断性陈述时，只写候选并在结果中说明「等待用户确认」，不能自行把 `main_bot` 推断提升为 active。Host 事件消息不算用户消息。
- `creator_studio_memory_suggest`：永远写 `candidate`，不进入召回。
- 导入：验证整个文件后才写入，保留条目内容，`formedBy = 'import'`；候选仍是候选。

**召回**：只召回 `status = active && enabled = true` 的条目。snapshot 的核心上下文包含置顶 + global + 适量内容，按字符预算截断；`creator_studio_memory_search` 只搜索可召回的 active / enabled，并按 `scope` / `scopeId` / 关键词过滤和限制条数。候选、暂停、已被替代的记忆永不进入核心或搜索召回。领域 Bot 的工作会话不自动读记忆；主 Bot 可在派工时把检索到的相关事实写进请求，属于主 Bot 的明确行为。

**替代 / 审核**：`supersedes` 标记旧条目 `supersededBy`，旧记录保留在文件与导出中，但不参与召回。候选确认 → active；忽略 → 删除候选。文本 / 作用域 / 类型的编辑生成替代条目（不能悄悄改历史）；置顶、暂停、恢复只改当前条目的标志。相同范围、类型、文本的重复候选合并为一条；重复 active 不新增。上限：500 条、单条 2000 字符、单次搜索 1–20 条。

**管理 UI**：主 Bot 页「记忆」区展示 active 与候选，能添加、编辑、删除（确认）、置顶 / 暂停、确认 / 忽略候选、导出和导入 JSON。导出用 `{ version: 1, entries }`；导入用页面弹窗上传 JSON 文本 / 文件，Host 全部校验合法才一次性写入，merge 以 id 更新、新 id 追加，不删除现有条目。状态始终由 Host 返回的 snapshot 重绘。

### 4.4 恢复与重试

- 插件重载 / 应用重启后，`running` / `waiting` 任务统一变 `interrupted`，保留工作会话 id；用户可打开原会话检查，但 Host 不自动重新启动或重试。
- 待确认卡只有在内容摘要仍匹配当前内容时保留；对不上的旧卡自动 `superseded`。已批准 / 已拒绝 / 已完成的数据不改。
- `awaiting_confirmation` 的 brief job 与 pending 执行卡保留；A/B 正在运行时重启记为 `interrupted`，不伪造比较结果。
- 通知发送失败、主 Bot 没运行、watch 回调丢失都不改变 job / approval / memory 数据。snapshot 始终能从持久记录重新计算状态。**本版不建立通用消息队列 / 持久收件箱，也不保证无人看守时主动唤醒主 Bot。** 这是本地单进程插件的明确边界，不照搬 OpenBot 的分布式队列。

## 5. 工具面与权限

全部是标准 JSON Schema 的全局 `independent` Host 工具；所有主控与记忆工具在**执行时**校验当前 DSH 会话 id 等于 `mainBot.sessionId`，工作会话调用被 `FORBIDDEN` 拒绝。工具不出现在模型面前不是权限边界，Host 拒绝才是。

主控 8 个：

| 工具 | 作用 |
|---|---|
| `creator_studio_main_snapshot` | 读取 Bot / 平台 / Skill 目录、任务、待处理卡、当前主 Bot 与核心记忆；每次开始先读 |
| `creator_studio_main_task_start` | 选择领域 Bot 与平台，启动任务书工作会话并建任务 |
| `creator_studio_main_task_revise` | 把修改意见发回同一任务书工作会话；旧确认卡失效 |
| `creator_studio_main_job_status` | 读单个任务状态 / 摘要 / 错误 / 关联会话 |
| `creator_studio_main_skill_start` | 发起新建或迭代 Skill 工作会话 |
| `creator_studio_main_skill_followup` | 把反馈发回同一 Skill 工作会话 |
| `creator_studio_main_skill_compare` | 后台发起 A/B（可选 judge），不写回 Skill |
| `creator_studio_main_request_publish` | 只创建发布确认卡，不发布 |

记忆 4 个：`creator_studio_memory_save`、`creator_studio_memory_search`、`creator_studio_memory_suggest`、`creator_studio_memory_forget`。`decide` 不是工具，只允许 `main.approval.decide`（页面 HTTP 动作）调用。主 Bot prompt 写入身份、工作方式、确认闸门、记忆写入规则、署名 / 来源规则；工作会话不会被提示去调用主控工具。

Host 还必须对以下输入做确定性校验：必填文本、合法 id、kind / scope / scopeId 组合、非空候选、无变化发布卡、卡状态、内容摘要、非法模型 route。错误沿用 `VALIDATION_ERROR / NOT_FOUND / INVALID_STATE / FORBIDDEN / CORRUPT_STATE / IO_ERROR`，不把异常吞成成功。

## 6. 页面

- 新的一级导航「主 Bot」排第一位并作为默认页；保留「创作 / Bot / Skill / 平台」。旧页面的能力与两段式创作不变。
- 主 Bot 页四大区，全部使用 `core` UI kit 控件，不在页面手写原子按钮 / 输入类：
  1. **会话与模型**：开始 / 继续对话（`main.start` → `openSession`），独立模型选择（跟随 DSH / 指定 route），显示会话未创建 / 恢复失败 / 可继续等状态。
  2. **待确认**：显示标题、对象、来源 Bot / Skill、创建时间与摘要；确认 / 拒绝按钮；无 pending 时有短空态；已在别处关闭的旧卡不可操作。
  3. **任务**：任务类型、领域 Bot / Skill、状态、最近摘要 / 错误、时间、打开工作会话入口；A/B 成功可查看结果。
  4. **记忆**：active / 候选分区，置顶、暂停、替代来源、确认 / 忽略候选、添加 / 编辑 / 删除弹窗，导入 / 导出弹窗；空态、错误和禁用态齐全。
- 页面只通过现有 snapshot / action 获取状态，不用新的轮询或第二套会话推送；用户返回页面时重新挂载读取，另有现有刷新机制对账。打开工作会话仍用 `uiWorkspace.openSession`。
- 真实截图只裁雕龙阁区域，登记 `docs/screenshots/v010-manifest.json` 与 `docs/UI-ACCEPTANCE.md`；不提交真实用户侧栏 / 私聊内容。

## 7. 实施顺序

1. **数据与记忆底座**：shared 类型 v9、MemoryStore（CRUD、候选、替代、启停、导入导出、搜索、预算）、StudioEngine reducer / 迁移 / 恢复、动态 memory snapshot。先写 Host 集成测试。
2. **主控引擎与桥**：`main.*` 动作、审批校验与幂等、任务 / 通知 / watcher、AgentSessionBridge 主会话与 worker 事件、真实 DSH API 形状对齐；补 compose 失败路径。
3. **工具与提示词**：注册 12 个工具、caller 校验、参数校验、prompt 上下文 / 确认规则 / 署名规则。
4. **主 Bot 页面**：接入 factory / 导航 / 默认页、主会话、确认卡、任务、记忆管理；jsdom 客户端测试与 UI kit 契约。
5. **覆盖率与真实回归**：提升四类阈值到 ≥98%，把 F1–F23 逐项映射自动化测试；安装候选 tarball 到真实 DSH，备份真实数据后跑三阶段真实会话并留证；恢复原始数据并校验字节一致。
6. **发布**：更新 README / AGENTS / DESIGN / TESTING / UI-ACCEPTANCE / 截图 manifest，`pnpm verify` 全绿，feature PR 合入后打 annotated tag `v0.10.0`，`release:pack` 与官方 tarball 安装验证。

## 8. 功能覆盖清单（F1–F23）

| ID | 功能 | 验收 |
|---|---|---|
| F1 | 主 Bot 独立入口、持久会话、独立模型配置 | host + client + 真实窗口 |
| F2 | snapshot：Bot / 平台 / Skill / 任务 / 确认卡 / 记忆目录 | host + tool |
| F3 | 主 Bot 发起内容任务，使用对应领域 Bot / 平台，不改用户草稿 | engine + 真实会话 |
| F4 | 修改意见回同一任务书工作会话，旧卡失效 | host + 真实会话 |
| F5 | 任务书保存 → 待确认卡 + 通知 | engine + 真实会话 |
| F6 | 批准 → 执行一次；拒绝 → 不执行且可修改；主 Bot 无直接执行入口 | engine + client + 真实 |
| F7 | 执行完成 / 失败 / 等待 → 任务与通知；结果有来源标注 | host + 真实 |
| F8 | active 记忆添加 / 置顶 / 编辑（替代）/ 删除 / 启停、核心注入、搜索过滤 | memory + engine + client |
| F9 | 记忆 UI：空态、编辑、候选确认 / 忽略、导入 / 导出 | client + 真实窗口 |
| F10 | Studio v8 → v9 一次性迁移；memory.json 独立初始化；损坏不写盘 | engine + memory |
| F11 | 主 Bot 发起新建 Skill，草稿保存 → 通知 | host + 真实会话 |
| F12 | 发起迭代、反馈回同一会话、二次保存关联同一任务 | host + 真实会话 |
| F13 | worker 提问 / 完成 / 失败事件转达主 Bot，generation 丢弃过期事件 | host + bridge |
| F14 | A/B 后台运行，成功 / 失败 / usage 落任务并通知，不写回 Skill | host + 真实会话 |
| F15 | 发布确认卡：请求 / 批准发布 / 拒绝；无变化不建卡；主 Bot 无直接发布工具；摘要绑定 | engine + client |
| F16 | 旧页面直接发布 / Skill 变化使 pending 发布卡失效，状态一致 | engine |
| F17 | 候选不召回；确认 / 忽略；重复候选合并；主 Bot 直接写入只在明确依据下成立 | memory + engine + client |
| F18 | 替代 / 冲突：旧条目保留、不召回；编辑生成替代；上限 / 去重 | memory + engine |
| F19 | scope / scopeId / 关键词检索、排序、条数；enabled=false 不召回 | memory |
| F20 | 导出 / 导入全量校验、merge 不丢现有、同 id 更新、formedBy=import | memory + client |
| F21 | 重载恢复：running/waiting → interrupted；awaiting_confirmation / completed 保留；不自动重试 | engine |
| F22 | 参数 / 非法会话校验，工作会话调用被拒，错误路径 | tool + engine |
| F23 | 无模型 / 无桥 / 会话恢复失败降级，通知失败不影响数据 | engine + bridge |

**完成判定**：F1–F23 每项至少一项自动化测试并在 `docs/TESTING.md` 映射；标「真实」的项有真实 DSH 窗口 / 会话证据。vitest statements / branches / functions / lines 全部 ≥98%（实际测出，不放宽阈值）。`pnpm verify` 通过；真实验证前备份 `~/.dsh/creator-studio/studio.json` 与可能存在的 `memory.json`，验证后恢复并核对 SHA-256；提交、PR、tag、安装、文档与截图证据齐全。

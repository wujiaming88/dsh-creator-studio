# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

产品面向简体中文用户；代码标识符、提交信息可用英文。对用户统一称 **Bot**（协同创作的领域助手），不要再用「岗位」或「主理人」。数据模型的内部兼容命名仍为 `RoleProfile / roleId / roles`，不要把这些标识符暴露给用户；旧备份 / 历史截图中的过时文案不属于当前界面。产品中文名 **雕龙阁**，英文名 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要改。

当前产品没有「平台」一等概念（平台规范用 Skill 表达），也没有主 Bot / 子 Bot、主 Bot 总控、工作台 Drawer、主 Bot 模型位、主 Bot 授权卡 / 审批卡 / 任务 job、draft / 旧附件 alias；不要让这些旧模型以任何形式回到当前界面、数据、动作或工具里。

## 文档职责（强制）

- **README.md 是产品入口文档，不是 release log。** 只写产品定位、主要能力、安装 / 快速开始、使用流程、文档索引、开发验证与已知边界；不得追加逐版本标题、版本更新日志、发布哈希清单或「发展记录」。安装方式使用动态获取最新 tag 的命令，不写死当前版本号。
- **AGENTS.md 是稳定的当前工作指南，不是迭代记录。** 只描述当前产品、架构不变量、开发 / 设计规则、目录与验证要求；不得按版本追加「某版本改了什么」的段落、发布哈希或测试计数。当前行为直接写成规则；版本变化写入 `docs/CHANGELOG.md`。
- **版本级变化与发布事实写入 [docs/CHANGELOG.md](docs/CHANGELOG.md)**（按时间倒序，新版本在顶部）；自动化结果与真实远端只读验证写入 [docs/TESTING.md](docs/TESTING.md)；真实窗口验收写入 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 与 [docs/REMOTE-ACCEPTANCE.md](docs/REMOTE-ACCEPTANCE.md)；发布步骤与安装状态写入 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。合并新版本时更新这些文档，不回写 README.md / AGENTS.md 的版本历史。
- 需要修改产品当前状态（功能、数据模型、动作 / 工具、设计规范）时，直接更新 README.md / AGENTS.md 的当前描述；历史事实保留在 CHANGELOG 与验收记录，不搬回入口文档。
- `test/design-contract.test.ts` 锁定 README.md / AGENTS.md 不得出现版本日志标题，并校验 `docs/CHANGELOG.md` 顶部版本与 `package.json` 一致。

## 当前产品

当前插件版本以 `package.json` 为准；当前远端运行时版本以 `src/shared/remote.ts` 的 `REMOTE_RUNTIME_VERSION`、`src/host/remote/service-manager.ts` 的 `MANAGED_RUNTIME_VERSION` 与 `dist/remote-runtime-manifest.json` 为准。

### 统一外壳与工作位置

- 侧栏固定为 **创作 / Bot / Skill / 远端**；没有顶部「本地创作 / 远端创作」切换条，也没有独立远端页面。
- 创作页上下文条最左是 DSH 风格「工作位置」弹层（此计算机 / SSH / 管理远端…）；可保存 / 发现多台主机，但同一时间只有一个活跃远端。切换主机只断开旧主机的本地观察、不取消远端任务、不迁移数据，旧主机对话保留在原主机。
- 本地与远端复用共享 `CreateWorkspace`（消息流、上下文条、composer、任务与交付 Drawer、对话 Drawer、任务书审阅与交付预览）；远端只通过 `src/client/remote/create-page.tsx` 适配器接入自己的 API / store / 草稿 / busy / 错误边界。
- 本地与远端各自保留独立的 API、列表、草稿、忙碌状态与错误边界；本地库错误时外壳、工作位置选择器与远端配置仍可用。
- 侧栏「远端」配置页负责当前主机引导操作、已保存主机、SSH 配置发现、手动新增 / 已有受信服务、主机名旁 info 图标悬浮 / 聚焦 / 点击显示技术信息卡片、远端模型配置与远端 Bot 副本部署。

### Bot 直聊与同会话任务

- **一个对话固定一个 Bot、一条原生会话（DSH 或远端 ACP）。** 对话的 Bot 选择器必选；未选 Bot 不能发送，Host 返回 `VALIDATION_ERROR`；首条成功消息创建 session 后 Bot 锁定，`conversation.bot.set` 与不匹配的 `conversation.chat.botId` 都返回 `INVALID_STATE`；换 Bot 只能新建对话。
- **会话级模型覆盖**：`Conversation.modelOverride?` 为 `{mode:'default'}`（显式跟随 DSH 默认）或 `{mode:'custom', model}`（固定 route）；缺省跟随 Bot 的 `role.model`（null = DSH 默认）。`conversation.model.set` 只在未开始草稿上允许；`model` 缺省清除覆盖、`null` 显式默认、对象自定义；切换 Bot 时清空覆盖。聊天启动、恢复、失败重建与 `creation.execute` 都使用同一有效 route。
- **同会话闭环**：`conversation.chat` 首次创建 DSH 原生会话或远端 ACP 会话与该对话唯一的 `CreationRecord`；Bot 用 `creator_studio_brief_save` 调 `brief.submit` 保存 `TaskBrief` 并写 `<studioRoot>/briefs/<creationId>.md`；用户点击「开始创作」触发 `creation.execute`，写入 `executedAt` 并在同一 session 发送执行提示；`creator_studio_execution_complete` 调 `execution.complete` 幂等写 `completedAt`（可带 `deliverables`）。执行后拒绝重写任务书或再次执行；后续修改继续 `conversation.chat` 同一 session，不新建 creation。
- **对话生命周期**：`conversation.create / select / bot.set / model.set / chat / rename / archive / restore / delete`。`select` 拒绝已归档；`rename` 压空白、最多 60 字、置 `titleEdited`；首条成功消息未手动命名时取前 32 字作标题。归档拒绝 `brief || executedAt` 且未 `completedAt` 的对话；当前对话 `chat.running` 时 UI 禁用归档。归档 active 后按 `lastActiveAt` 回退到其他未归档对话（可为 null）；`restore` 只清 `archivedAt`、不自动选中。删除只对已归档对话开放，只删除 conversation、creation（含附件元数据）与该对话的 `pending_attachments`，绝不删除 DSH 原生会话 / 附件 / briefs 文件 / sessions 目录。
- **Bot 删除保护**：至少保留一个 Bot；仍被任一对话（含已归档）引用则拒绝删除。
- **任务与交付 Drawer**：`ConversationTaskCard` 在 Drawer 内去外框，头部为「当前任务」+ 阶段徽标 + 任务书 / 审阅操作，任务标题在其下以展示字体显示；交付区保持折叠 / 展开；展开时 `.cs-taskCard--deliverablesOpen` 使任务面板 / 列表 / 卡片 / 交付区填满 Drawer 剩余高度，`.cs-deliverablesBody` 取消固定 `max-height` 并内部滚动，避免大段空白。远端 `taskExtras`（终止 / 外部任务提示与「放弃本次创作」）通过 `Drawer` footer 渲染在底部；无提示且无需放弃时不渲染空 footer。
- **消息流**：每条助手输出（`assistant/message`）独立渲染为 `.cs-chatMsg--assistant`，各自显示 `.cs-chatMeta`（sparkle 头像 + Bot 名），使用 `.cs-chatStream` 的 24px 间距；不得用 `cs-chatMsg--continued` / 负 margin 合并连续回复。用户消息不显示角色名。消息正文用 `.cs-md` 安全 Markdown 渲染：支持标题、列表 / 任务列表、表格、代码块、引用、强调 / 删除线、显式 http(s) 图片（懒加载、`no-referrer`、figure / caption）、链接与裸 URL / 尖括号自动链接；原始 HTML 仅作文本，`javascript:` / `data:` / 相对图片不加载；助手图片附件保留为 `.cs-chatFiles` 项，有安全 URL 时显示 `.cs-chatImage` 预览。
- **会话顶部**：`.cs-createTop` 底部有细分隔线；标题 `.cs-createTitle` 使用展示字体 24px（移动端 20px），`.cs-createEyebrow` 为品牌浅底胶囊；`.cs-createContext` 为无外框的轻量胶囊条，直接子项 `.cs-createContext > *` 为 32px 高、999px 圆角的浅底胶囊（无竖线分隔，gap 6px、子项左右内边距 9px；`.cs-createHeading` 为 `display: contents`，标题行与顶部操作同排，胶囊条 `order:3; flex:1 0 100%` 独占标题下方整行；五个胶囊按内容宽度完整显示、不压缩截断，空间足够时单行、较窄窗口自然换行），每项由图标 + `.cs-contextLabel` / `.cs-botPickerLabel` / `.cs-workLocationTriggerLabel` 10.5px 小标签 + 13px / 600 值组成；模型组图标在标签前、触发器内 sparkle 在上下文条隐藏（保存 Spinner 保留）；任务入口 `.cs-taskEntryMeta` 按阶段 tone 使用状态胶囊。
- **界面当前状态**：顶栏为小号「创作」眉题 + 当前对话 / 任务书标题 H1；右侧「新对话」、有任务时出现的「任务」入口（阶段 + 交付数）、「对话」、有会话时的「在 DSH 中打开」。标题下上下文条依次为工作位置、必选 Bot、模型 / 推理等级、Skill 摘要；远端当前对话额外显示运行时选择器与 Preset（仅 DSH 显示 Preset，ACP 运行时改由运行时模型选择器显示模型 / 推理等级）。任务卡只在「任务与交付」Drawer 内，不常驻消息流。未开始 session 的空对话在 composer 上方显示 `.cs-startHero`：未选 Bot 时为 Bot 卡片选择；已选 Bot 时为头像、`和 {Bot} 一起创作`、简介与 quiet「更换 Bot」。

### 远端工作位置与运行时

- 零依赖 `dsh-remote-ssh` 使用系统 SSH、严格 host key 与自有回环隧道；自动读取 `~/.ssh/config` 及 Include，或手动添加主机；不保存密码 / 私钥内容、不改写 `~/.ssh/config`。准备 / 启动 / 更新 / 移除等有影响操作显式确认。
- 远端 DSH 使用专用用户目录内固定的 Node / DSH / runtime，校验官方依赖与精确运行包哈希；远端 Bot 运行副本显式部署，不替换系统环境。永久远端 profile 不得被重启或升级覆盖，只通过官方 CLI 更新自有依赖。
- **远端配置页布局**：`RemoteConfigPage` 为双栏工作区：左侧 `aside` 主机栏合并「已保存主机」（含当前主机高亮、切换确认、移除）与「从本机 SSH 配置发现」（添加 / 重新读取）；右侧当前主机卡显示主机名、模式 / 阶段徽标、状态摘要、按阶段的主操作、后台准备进度面板，以及主机名旁 info 图标触发的「技术信息」悬浮卡片（不是折叠块）。就绪后工作区用 `模型` / `Bot 副本` / `执行运行时` 三个 tabpanel 切换，不再纵向堆叠；模型区只保留概览、刷新 / 同步本机模型、provider 行与默认模型设置，Bot 区只保留计数、刷新 / 部署与运行副本，执行运行时区展示 DSH / Codex / Claude Code 状态、CLI / 适配器版本、模型数与显式确认准备按钮。页面不写大段说明，安全 / 影响说明仅保留在确认弹窗与必要错误提示；窄屏（≤900px）堆叠为单列。
- **环境准备进度**：配置页确认「准备环境并连接」后立即关闭确认弹窗；`RemoteControlStore.startPrepareConnect()` 在共享 store 中后台执行 prepare → start → connect，轮询 Host `GET /prepare/progress`（`LocalRemoteController.prepareProgress()`）更新 verify / node / upload / install 子步骤，并在本地补充 start / connect 步骤。远端配置页用非模态 `.cs-remotePreparePanel` 展示 6 个步骤、进度条、步骤详情、跳过 / 失败状态与重试 / 关闭；准备中禁用冲突的主机操作与工作位置切换，但允许切换侧栏页面，后台任务与结果在 store 中保留，完成后通过 shell toast 提示。失败时标记具体失败步骤并保留错误信息；准备期间从远端创作页手动连接会提示等待后台完成。
- **连接与自动重连**：应用启动恢复上次远端位置、选择主机、从远端配置进入创作与门禁「连接并预检」走 `RemoteControlStore.autoConnect()`；每轮最多 3 次（首次立即，失败后 1.5s / 4s 退避），耗尽后暂停并保留低频监督，不无限重试。暂停后监听 `online`、窗口 `focus`、页面重新可见并每 30s 只读探测；显式「断开观察」抑制自动连接，手动「连接并预检」立即打断退避。连接状态由应用级 store 持有；创作 / Bot / Skill / 远端之间切换只渲染视图，不调用 connect。
- **Host 自动重连**：Host 在 mux 重连与全量 `connect(true)` 回退时保留 `/events`、`/session/follow` SSE 与等待者，恢复后同一流继续收到 `ready` / 新快照，并用 `reconnectInProgress` 防重入；自动重连时向浏览器 yield `reconnecting` 而非 `disconnected`。`RemoteDshClient.follow()` 发送 `maxMessages:15` + `turnWindow:{minMessages:5,minTurns:1}`，历史由 `readSession` 分页；默认 ws maxPayload 16MB，逻辑流队列 8MB，单流超限只结束该流并映射为 `LIMIT`。`client/remote/api.ts` 为观察流提供 3 秒宽限期；SSE 首帧写入 `retry: 1000`。
- **重连与重新进入保留缓存**：Host status 的 `runtime` 保留上次确认的运行时快照。`client/factory.tsx` 的 `getRemoteSessionStore()` 在新建空 store 且 `RemoteView.runtime` 属于当前主机时用 `store.replace(remoteView.runtime)` 预填；`RemoteCreatePage` 从 store 快照初始化 loading 与当前会话（优先 `activeConversationId`，否则最近会话），后台仍请求最新快照。已有缓存快照且 `view.phase` 为 `connecting` / `disconnected` 时继续渲染 `CreateWorkspace`，在 composer 上方显示内联 `Notice`（disconnected 提供「重新连接」按钮）；`ready` 仍为 false，发送 / 停止 / 清空队列禁用。`RemoteSessionStore` 按 `conversationId:sessionId` 缓存 `RemoteChatWindow`，`RemoteCreatePage` 在挂载与切换对话时复用对应窗口，因此切换侧栏页面、重新挂载或 `ready → connecting → ready` 都不会重置已加载消息；离开 `ready` 时重置页面观察连接状态，观察错误重试成功后清除 `RemoteChatWindow.error` 并重新订阅。`RemoteChatWindow.historyLoaded` 只在 follow snapshot 或 `readSession` 返回后置 true，初始历史未返回前 chat phase 保持 `loading`（显示「正在读取对话…」），不得仅因 `sessionState` 返回 `running:false` 就显示空会话提示；确认历史为空后才显示空会话 `Notice`。`auth-required` / `incompatible` / `needs-update` / `error` 与无缓存场景仍走全屏门禁；首次进入且 Host 无缓存或 Host 重启后仍加载一次。
- **首屏历史与按需分页**：`RemoteCreatePage` 首屏只用 `readSession(sessionId, undefined, 5)` 取最近 5 条消息，并并发启动 follow 与 sessionState；follow 的有界快照（15 条消息窗口）在后台合并，不再在首屏读取默认 100 条 / 全量历史。`loadOlder` 按页读取 `readSession(sid, before, 15)`。缓存窗口 `historyLoaded` 为 true 时重挂载不再调用 `readSession`；`RemoteChatWindow.apply` 对带 `hasMore` 的窗口快照按 seq 合并而不是覆盖，保留已加载的更早消息并保留已有 `hasMore`。Host `LocalRemoteController.owned()` 对只读 `sessionState` / `readSession` / `follow` 使用最近确认的 `view.runtime` 快照校验会话归属与终止状态（未知会话回退到远端快照，写操作始终刷新）；显式 `snapshot()` 与 action 更新该缓存，因此首屏不再为每个只读调用额外请求远端 `/snapshot`。
- **远端 composer 与待发送队列**：`RemoteChatWindow` 从 `sessionState`（初始 + 2 秒轮询）与 follow 的 `snapshot` / `state` / `session` 帧读取 `running` / `queue`；`queue` 按 placement 只投影 `queued` 条目（id / text / 附件摘要）。仅在 `running === true` 或存在待核对 `conversation.chat` 时显示停止；运行中空草稿时主操作变为 40px 圆形实心停止按钮，运行中有草稿时停止为发送旁的紧凑圆形图标；无创建记录时的放弃恢复入口用 danger 图标。队列非空（或存在待核对 chat）时在 composer 上方渲染可见的 `.cs-remoteQueueDock`：逐条显示消息文本与附件摘要，操作使用 28px `IconButton` + `title` / `aria-label` 悬停提示（立即追加：`arrowRight`，steer 仅 `running === true` 时可用；单条移除：`close`；整队清空：`trash`，确认后 `session.queue.clear`），列表以细线分隔、不再嵌套卡片；空闲且队列为空时不渲染队列 Dock。`placement:'steering'` 的条目（已追加但当前 step 尚未领取）不在队列 Dock 中显示，而是作为待确认用户气泡追加到聊天流末尾；`chatMessages` 保留 `user/message.data.id`，当同 id 的 durable `user/message` 到达后去重并移除待确认气泡。`LocalRemoteController.updateQueue(sessionId,itemId,{kind})` 先以 fresh snapshot 校验归属 / 终止 / 归档，再通过 `RemoteDshClient.updateQueue` 调用 DSH `session/updateQueue`（本地路由 `POST /session/queue`）；成功或错误后刷新权威 `sessionState`，`QUEUE_ITEM_NOT_FOUND` / `STEER_UNAVAILABLE` 给出明确提示。清空成功后本地队列立即清空，停止后等待远端权威状态。
- **远端执行运行时（ACP 2.0）**：`src/host/remote/acp/` 实现 Codex / Claude Code 的会话级运行时。`AcpRuntimeProfiles` 在远端检测 CLI、安装锁定版本的 ACP 2.0 适配器到 `~/.local/share/dsh-creator-studio/acp/v2`（`CS_ACP_RUNTIME_DIR` 可覆盖），并把 `~/.codex` / `~/.claude` 最小配置（模型目录、provider.env、auth / settings / credentials）导入 `<studioRoot>/runtime-profiles/<runtime>` 私有目录；`HOME` / `CODEX_HOME` / `CLAUDE_CONFIG_DIR` 隔离，不改系统 CLI 或全局配置。`AcpRuntimeManager` 启动 / 恢复真实 ACP 2.0 会话（`session/new`、`session/resume`、`session/prompt`、`session/cancel`、`_session/steering`、`session/set_config_option`），挂载 Bot 绑定 Skill 到 `.codex/skills` / `.claude/skills`，注入 Bot 设定、Studio MCP Server（任务书保存 / 完成工具 + 图像 / 视频 / 音频 / 3D 四个媒体生成工具；媒体调用由协调器按 `mediaReceipt` / `epoch` 语义执行，模型与凭据来自远端 DSH）与权限交互；事件日志写入 `<cwd>/.creator-studio/runtime-events.ndjson`。会话级运行时与模型 / 推理强度 / 权限模式由 `conversation.runtime.set` 在开始前设置，开始后锁定；ACP 对话禁止 `conversation.model.set` / `conversation.preset.set`。远端 `/runtimes`、`/runtime/prepare`、`/session/state|events|follow|queue`、`/interactions`、`/interaction/answer` 路由与 `RemoteDshClient` / `LocalRemoteController` 分发已接通；配置页「执行运行时」tab 显式确认准备。
- **远端模型配置**：`host/remote/model-config.ts` 兼容 `models/catalog` 的 `groups` / `routableProviders`，返回 `defaultAvailable/defaultMessage`；`/model-default` 显式设置远端 DSH 默认模型（CAS 重试、清空旧 reasoningEffort）；`/model-sync` 支持 `includeCredential:false`；同步仅针对所选本机 `llm-pi-ai` 服务，需显式确认，不回显密钥。`host/remote/runtime.ts` 在 `conversation.chat` / `creation.execute` 前校验远端模型提供方，不可用时以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝，不创建 session / creation、不投递输入。
- **远端升级与身份**：`capabilities().activeWork` 不把没有 Native Agent 的冷历史绑定判为未知，仍保留运行中会话、待处理 / 未知发件箱、终止请求与未知媒体任务的延期保护；同步图片 / 音频调用的终态错误（`VALIDATION_ERROR` / `MEDIA_AUTH_MISSING` / `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_UNAVAILABLE` / `MEDIA_API_ERROR` / `MEDIA_DOWNLOAD_FAILED` / `MEDIA_ABORTED`）不再视为未知工作，`sending` 或真正未知的异步媒体 / 网络失败仍保持保护。旧运行时 `activeWork: null` 时，`RemoteServiceManager.probeActiveWork()` 只读检查远端控制表与 DSH `session/state`，只以 `running` / `queue` / `pendingInput` 判定，不把会话 `active:true` 当运行中；全部空闲才允许更新。`upgrade` 停服前 `IDLE_CHECK` 使用同一 `runtimeWorkState`；`upgrade(confirmed, ignoreUnknown)` 仅在 `activeWork === null` 且用户显式确认「忽略未知状态更新」时跳过未知判定，明确活跃（`true` / `BUSY`）始终延期；更新确认后立即关闭弹窗，由 `RemoteControlStore.startUpgrade(ignoreUnknown, connectAfter)` 后台执行并复用准备进度面板（`mode:'upgrade'`，Host 通过 `/prepare/progress` 暴露 verify/node/upload/install 进度），可切换页面、失败可重试；更新延期只在配置页显示一条 Host 状态说明，不叠加 actionNotice，进度面板显示期间隐藏独立 `view.message`。显式 `prepare` 成功且远端尚无托管环境（`fresh`）且无未结算操作时清理该主机旧身份固定项与旧 `host.deploymentId`；既有环境显式 `start` 核验运行时版本、归档哈希与部署身份后只释放旧 `hostHash`，保留部署身份 / 操作 / 部署引用命名空间；`connect` 固定缓存部署身份；`NOT_PREPARED` / `HOST_IDENTITY` 给出明确中文文案。
- **远端命令协议**：使用明确资源 / `operationId` / CAS，operation / domain / outbox 同 SQLite 事务；prepared Native 绑定先落库才投递，unknown 不换 ID 盲重发。task / artifact revision 分离，交付只使用已验证的 64hex 版本。二次 owner 准入需要 `connection` 与 `connection:authentication` 注入。附件上传走 owner-only `POST /creator-studio/runtime/attachment/upload`（流式临时文件 + `attachment.add` 的 `uploadId`）；交付下载经 Host 流式透传，单文件上限 2 GB。放弃不伪造 completed，审批严格原生事件与词汇；外部 Native owner / 媒体任务与费用停止不承诺。配置与能力范围见 [docs/REMOTE.md](docs/REMOTE.md)。
- **DSH 兼容**：`engines.dsh = ^0.3.0-rc.2 || ^0.4.0-rc.1`，保留 0.3 系列；profile 尚无库时沿用主目录旧库（其他命名 profile 保持隔离），已有 profile 库或显式 `studioRoot` 优先，不搬移或合并数据。详见 [docs/DSH-COMPATIBILITY.md](docs/DSH-COMPATIBILITY.md)。

### 数据与工具面

- SQLite `user_version = 6`，5 张表：`bots / skills / conversations / creations / pending_attachments`；`conversations` 有可空 JSON 列 `model_override`、`runtime`（`dsh` / `codex` / `claude-code`）与 `runtime_config`（模型 / 推理强度 / 权限模式）；`creations.conversation_id` 唯一。没有 `main_conversations` / `main_jobs` / `main_approvals` / `creation_drafts` / `channels`。
- 新库 seed 5 Bot / 6 Skill：4 个领域 Bot（大模型研究 / 云原生技术 / AI 产品与创业 / 软件工程与架构，初始 `skillIds` 为空）与 Agent Harness研究员（默认绑定 `xhs-publish-guard` / `xhs-deep-read` / `image-generation`，模型 `ark / deepseek-v4-1-flash-261214 / Max`，preset `standard`）；内置 Skill 为「小红书发布合规与限流应对」「链接深读 · 小红书图文」与图像 / 视频 / 音频 / 3D 四个生成 Skill。任何 Skill 只有被 Bot 显式绑定才进入会话。
- 旧 v4 / v5 库由 `migrateLegacy` 在事务中只加缺失列并升级到 v6（v4 加 `model_override`，v5 加 `runtime` / `runtime_config`），业务数据保留；旧 v1–v3、未知版本与旧 `studio.json` / `memory.json` 拒绝读取、不迁移。加载旧 v5 库时由 `removeRetiredSkills` 按 ID 或 slug 删除已退役的「B 站视频策划」「审稿红线」副本并清理 Bot 引用、递增受影响 Bot 的 `revision` / `updatedAt`；其他历史旧副本不自动删除。`ensureGenerationSkills` / `ensureXhsPublishGuardSkill` / `ensureXhsDeepReadSkill` / `ensureAgentHarnessRole` 幂等补齐缺失内置项，同 ID / slug / 名称的用户版本不被覆盖。
- 本地动作恰好 26 个：`role.save`、`role.delete`、`skill.publish`、`skill.rollback`、`skill.delete`、`skill.agentSave`、`skill.upload`、`skill.compare`、`skill.authoring.start`、`conversation.create`、`conversation.select`、`conversation.bot.set`、`conversation.model.set`、`conversation.runtime.set`、`conversation.chat`、`conversation.rename`、`conversation.archive`、`conversation.restore`、`conversation.delete`、`brief.submit`、`creation.execute`、`execution.complete`、`attachment.add`、`attachment.remove`、`attachment.clear`、`model.catalog`。`actionPayloadSchemas` 的键必须一一对应；`test/action-schemas.test.ts` 锁定全部 case。没有 `main.*`、`creation.start`、`creation.draft.save`、`main.approval.decide`、`attachment.list` / `attachment.get` 等旧动作。
- Host 工具恰好 7 个：`creator_studio_brief_save`、`creator_studio_execution_complete`、`creator_studio_skill_save` 与 `creator_studio_image_generate`、`creator_studio_video_generate`、`creator_studio_audio_generate`、`creator_studio_3d_generate`。只注册到雕龙阁自己的 Agent scope（`creator-studio-` sessionId 且 cwd = `<studioRoot>/sessions/<sessionId>`），插件 root 不注册，普通 DSH 会话不可见；ACP 会话的 Studio MCP Server 暴露其中 6 个（任务书保存 / 完成 + 4 个媒体工具，不含 `creator_studio_skill_save`），媒体工具执行复用 `mediaReceipt` 幂等、`businessRevision` 与终止 epoch 隔离；通过 `agent/created` 与 `onAgent` 新建 / 恢复 / 复用幂等补注册；内部消息 `source.kind='creator-studio'`。没有主控 / 批准 / 记忆写入工具。

## 产品能力与数据不变量

- **Bot**：`id / name / description / instructions / skillIds / model / revision / updatedAt / execution`；`execution = { environmentId: 'dsh', agentId: string | null }`；`role.save` 只接受 `dsh`。Bot 模型未配置时跟随 DSH 默认；Bot 的 `model` 是默认，聊天 / 任务书 / 执行使用「会话显式覆盖优先，否则 Bot 默认」的有效 route；没有覆盖的对话随 Bot 默认变更，显式覆盖后固定到该 route。标题下上下文条显示有效模型 / 推理等级与 `role.skillIds` 绑定的 Skill；Skill 创作 / 迭代 / A/B 使用 DSH 默认。模型目录 / 凭据来自 DSH，不在 Studio 存密钥。
- **Skill**：符合 [Agent Skills 开放标准](https://agentskills.io/specification)。根 `SKILL.md`（YAML frontmatter 的 `name` / `description` + 非空 Markdown），可带 UTF-8 文本 `references/`、`scripts/`、`assets/`；Host 校验 32 文件 / 单文件 64,000 字符 / 全目录 256,000 字符、slug 1–64 小写规则与 `name` 一致。UI 只读展示整个文件夹。双通道：作者会话经 `creator_studio_skill_save` 写草稿；上传 ZIP / 文件夹校验后直接 stable。发布 / 回滚由用户点击；A/B 不写回。四个内置生成 Skill 来自 `src/builtin-skills/`，由 `pnpm sync:builtin-skills` 生成 `src/host/generation-skill-files.generated.ts`，不要手改 generated 文件。内置审稿 Skill「小红书发布合规与限流应对」在 `src/host/xhs-publish-guard.ts`（ID `skill_3a0a08e6cb26`、slug `xhs-publish-guard`、4 文件 / 7896 字符），内置写作 Skill「链接深读 · 小红书图文」在 `src/host/xhs-deep-read.ts`（ID `skill_2cd28bd76430`、slug `xhs-deep-read`、4 文件 / 26077 字符）；旧库加载时幂等补齐，同 ID / slug 的用户版本优先、不覆盖。所有内置 Skill 都只有 `role.skillIds` 实际绑定时才进入会话；仍被 Bot 绑定的 Skill 不能删除。
- **附件**：DSH `attachments` 服务保存与准入；PNG / JPEG / WebP / GIF 用 image block，其余文件用 file block 只读路径。Studio 只保存元数据与 DSH 引用（`CreationAttachment`，`conversationId` 标记待用归属）。未发送的待用附件按对话隔离，每个对话最多 8 个、单文件 200 MB；上传通过 `POST /creator-studio/api/attachment/upload`（远端为 `/creator-studio/runtime/attachment/upload`）流式写入 `<studioRoot>/uploads/` 临时文件，再由 `attachment.add` 的 `uploadId` 消费；旧 base64 JSON 兼容路径上限 20 MB。snapshot 的 `pendingAttachments` 只暴露 active 对话的。发送时 `chooseAttachments` 只接受属于该对话的 id，并从未发送列表移除；首条消息把所选用附件写进 `creation.attachments`，之后的消息附件随 DSH 消息进入同一会话。服务缺失报 `ATTACHMENTS_UNAVAILABLE`，不绕过。
- **任务书**：`TaskBrief = { title, content, submittedAt }`；`brief.submit` 只由 `creator_studio_brief_save` 工具经调用会话触发（`sessionId` 必填），只在该 session 属于未归档对话且有 creation 时可写；写 `<studioRoot>/briefs/<creationId>.md`，格式 `# 标题` + 空行 + 正文。已 `executedAt` 后拒绝重写。`creation.execute` 只由页面「开始创作」触发（`creationId` + 可编辑的 `title` / `content`，都必填）；要求对话未归档、未执行、已有 session，会重写 brief 文件、恢复同一 session、发送 `[用户已确认任务书，开始执行]` 执行 prompt，写 `executedAt`。`execution.complete` 仅通过 `creator_studio_execution_complete` 工具（`sessionId`）调用；要求该 session 的 creation 已执行、对话未归档；幂等写 `completedAt`。
- **交付文件**：`deliverables` 为相对当前会话工作目录的路径数组（≤80 项、≤500 字符、必须是会话目录内实际存在的常规文件）；Host 写 `<sessionDir>/.creator-studio/deliverables.json`，不写 Studio DB。`StudioEngine.view()` 只为**未归档且已 executed + completed** 的 creation 生成运行时 `artifacts[creationId]`（最多 80 项；kind image / markdown / text / other；source declared / discovered；无清单才从 `images/` / `outputs/` / `exports/` / `deliverables/` 限深整理）。文件字节只在同源 `GET /creator-studio/api/artifact?creationId&path[&download=1]` 读取并流式响应，单文件上限 2 GB；远端经 `RemoteDshClient.artifact` 与 Host 控制层流式透传、不整包缓冲：必须在已索引清单内、realpath 不能越出会话目录；图片 inline、文本 `text/plain; charset=utf-8` + CSP、其他 / 下载 attachment + nosniff + no-store；不得提供通用文件浏览器。归档后不展示 artifacts；删除对话不删文件。
- **唯一写路径**：所有 Studio 状态只通过 `StudioEngine.dispatch`；内存 clone → 校验 / 应用 → SQLite 单事务写入 → 成功才替换快照；snapshot 返回独立副本。不得绕开 engine 直接写 `studio.db`；不读 / 写旧 JSON。
- **原生会话**：`src/host/agent-session.ts` 使用真实 DSH `agents.create`、`agents.resume`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup` 与 `source.kind='creator-studio'`；不建第二套 Agent loop。`launchConversation` 是新会话 / 恢复会话的唯一入口：新会话带 Bot 的系统上下文、greeting 与附件；恢复时重新 `syncBotSkills`、按会话有效模型 route（`conversation.modelOverride` 或 Bot 默认）装配（不会重建旧 session 的已发消息）。恢复失败（`SESSION_RESUME_FAILED`）才会以新 session 继续并保留原 creation / 标题（首条文本作为 greeting）。`conversation.sessionId` 指向最新会话。
- **Prompt**：`src/host/session-prompt.ts` 的 `buildBotConversationSystemPrompt`（Bot 身份、绑定 Skill、聊天 / 任务书 / 执行 / 完成 / 完成后继续的规则）、`buildBotExecutionPrompt`（`[用户已确认任务书，开始执行]` + `briefFile` 的绝对路径 + 读后执行 / 完成工具 / deliverables）、`buildSkillAuthoringSystemPrompt` / `buildSkillAuthoringPrompt`。不要把旧主 Bot / 派发 / 审批 / `main.*` 约束写回来。
- **共享快照字段**：`StudioData = { roles, skills, creations, conversations, activeConversationId, pendingAttachments, executionCatalog?, runtimeCatalog?, artifacts? }`。`executionCatalog` / `artifacts` 只随 snapshot 运行时返回，不落 SQLite。没有 `mainBot`、`mainConversations`、`activeMainConversationId`、`creationDraft`、`jobs`、`approvals`、`channels`、`version`、`memories`。
- **字段形状**：`Conversation = { id, botId: string|null, title, titleEdited, sessionId, agentPreset: string|null, modelOverride?, runtime?, runtimeConfig?, createdAt, updatedAt, lastActiveAt, archivedAt? }`；没有持久化 status 字段。任务阶段由数据推导：`brief` 且未 `executedAt` =「待确认」，`executedAt` 且未 `completedAt` =「执行中」，`completedAt` =「已完成」；对话是否正在回复来自 DSH `session.running`（运行时）。`CreationRecord = { id, conversationId, idea, roleId, roleName, attachments, brief: TaskBrief|null, executedAt?, completedAt?, createdAt, updatedAt }`。`RoleProfile`（= 用户可见 Bot）字段 `id / name / description / instructions / skillIds / revision / updatedAt / execution / model`；`model: TextModelSelection|null`（null 跟随 DSH 默认）。`Skill` 与 `SkillVersion` 沿用 Agent Skills 标准。
- **Skill 同步**：持久 DSH Bot 会话每次新建或恢复时，`agent-session.ts` 在 preset 支持 DSH 原生 Skill 的前提下调用 `syncBotSkills(cwd, skills)`；ACP 会话由 `AcpRuntimeManager` 调用 `syncBotSkills(cwd, skills, runtime)`。`skill-mount.ts` 用 `.creator-studio/skills.json` 的 `{ version:1, signature, slugs }` 对 Bot 绑定的 stable Skill（slug + 文件路径 + 内容排序哈希）对账：signature 相同为 no-op；变化时删除新旧 slug 目录并重建绑定目录 `<cwd>/.dsh/skills/<slug>/`，再写 manifest；无绑定时清掉旧目录。非原生 preset 时 `buildBotConversationSystemPrompt` 内联 stable 全文。任何情况下都只使用 `role.skillIds` 的 stable 版本，未绑定生成 Skill 不挂载、不进 prompt。
- **不含旧主线**：不恢复旧 project / workflow / run / review / approve / export / media / assets / template / 全局配置页 / 自研记忆 / 平台 / 主 Bot / 工作台 / 审批卡。四个媒体工具从 DSH 模型目录与 DSH credentials 解析 Ark 模型与 key，视频 / 3D 走官方异步任务，产物在会话 `outputs/`。不要声称未真实验证的能力已通过。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围真实回归。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建 tarball 在真实 DSH 窗口操作受影响功能并记录证据。真实模型 / Agent 调用会产生费用，记录 provider / model / 范围与未验证项。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`。feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
5. **数据结构与迁移。** 升业务结构时同步 `src/shared/types.ts`、`schemas.ts`、`schema.ts`、`seed`、fixtures、文档、设计契约与测试。当前数据是 SQLite `user_version = 6`（5 张表 + `conversations.model_override` / `runtime` / `runtime_config`）：新库直接 seed；v4 / v5 库通过 `migrateLegacy` 无损加法迁移（仅加缺失列），不得丢数据；旧 v1–v3、旧 `studio.json` / `memory.json` 仍不读取、不迁移。新增 schema 变更必须设计并测试迁移 / 拒绝路径。测试 / benchmark 用 `mkdtemp`。不要把真实数据 / `.releases/` / `coverage/` 提交。
6. **文档边界。** 遵循开头「文档职责」：README.md 只维护产品入口内容，AGENTS.md 只维护稳定的当前工作指南；版本变化、发布哈希、测试计数与验收事实写入 `docs/CHANGELOG.md` / `docs/TESTING.md` / `docs/UI-ACCEPTANCE.md` / `docs/REMOTE-ACCEPTANCE.md` / `docs/DEVELOPMENT.md`。不要在下一次发布时把新版本段落追加到 README.md 或 AGENTS.md。

## 设计与页面验收（强制）

- 设计规范是根目录 [DESIGN.md](DESIGN.md)；组件与控件的复用 API / 变体 / Radix 约定见 [docs/COMPONENTS.md](docs/COMPONENTS.md)；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这三份文件。
- **组件复用门禁**：页面新增 / 修改通用按钮、输入、字段、分段切换、提示条、空态、卡片、弹窗时，必须使用 kit 或先扩展 kit，不得在页面复制原子类。扩展时更新 `docs/COMPONENTS.md`、`test/client-ui-kit.test.tsx` 与 `test/ui-kit-contract.test.ts`；`pages-create.tsx` / `pages-studio.tsx` 不得出现 `.cs-btn`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-iconButton`、`.cs-inlineNotice`、`.cs-empty` 等原子类，也不得直接写裸的 `input / textarea / select`（唯一例外是 Skill 多选卡的 `type="checkbox"`；标题下上下文条的 Bot 选择器用 kit 的 `Select`，底层仍是原生 `<select>`）。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成；每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性与能力边界文案，在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- 全局生效：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次；页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与截图。截图只保留雕龙阁区域，不得包含 DSH 侧栏私人会话名、账号或其他产品内容。
- **当前截图契约**：当前视觉证据是 [docs/screenshots/v0273-manifest.json](docs/screenshots/v0273-manifest.json)（远端模型配置：5 张真窗截图，含默认模型不可用 / 就绪、同步弹窗、仅同步模型配置、默认模型确认）。近期无可见样式的版本沿用该证据；其他按版本命名的 manifest 与截图仅作历史，不得称为当前视觉基线，旧 manifest 的哈希事实不要改。任何后续可见改动都要更新截图、manifest 与 UI-ACCEPTANCE；当前视觉沿用关系与最新验收边界以 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 为准。
- 插件详情元数据 `locale/*.json` 的 `meta.detail` 必须指向真实存在、随包发布的本地化文档（当前 `docs/DETAIL.md` / `docs/DETAIL.zh.md` + `docs/preview.svg`），由 `test/plugin-detail.test.ts` 守护；DETAIL 是单行 `![alt](preview.svg)` 图片文档，alt ≥ 8 字符。`docs/MAIN-BOT.md` 与 `docs/MULTI-TASK.md` 已删除，不要重新添加或恢复指向它们的当前链接。

## 常用命令

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（含 design-contract）
pnpm design:check       # vitest run test/design-contract.test.ts
pnpm eval:promptfoo     # 6 离线 golden / 44 assertions
pnpm bench              # 本地性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + eval:promptfoo + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 干净 worktree 打 tarball
```

不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。门槛仍是 lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。最新实测与未覆盖边界以 [docs/TESTING.md](docs/TESTING.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 为准。

## 目录（当前）

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口；只为雕龙阁自己的 Agent scope 注册 7 个会话级工具（任务书保存 + 执行完成 + Skill 保存 + 4 媒体），并注册 HTTP 路由；插件 root 不注册工具 |
| `src/shared/types.ts` | 领域类型：Bot（`RoleProfile`）、Skill、`CreationAttachment`、`TaskBrief`、`CreationRecord`、`Conversation`、`StudioData`、`TextModelSelection`；没有 MainConversation / MainJob / MainApproval / CreationDraft / MainBot |
| `src/shared/schemas.ts` / `action-schemas.ts` | Zod domain / 持久化 schema 与 26 个 action payload 的 loose shape schema；`conversationModelOverrideSchema`、`studioDataSchema` 校验 conversation / creation 归属、唯一性、active 未归档等 |
| `src/host/db/schema.ts` / `studio-db.ts` | SQLite + Drizzle 5 表 schema（`user_version = 6`：bots / skills / conversations / creations / pending_attachments，conversations 有 `model_override` / `runtime` / `runtime_config`）/ StudioDatabase 单事务读写、新库 seed 初始化、v4 / v5→v6 无损迁移 |
| `src/host/studio.ts` | StudioEngine：seed、校验、全部业务动作（conversation / creation / brief / attachment / role / skill）、运行时 artifacts 索引与 artifactFileInfo、`close()` |
| `src/host/xhs-publish-guard.ts` | 内置审稿 Skill「小红书发布合规与限流应对」的固定 4 文件内容与构造器（原用户自建内容逐字节保留） |
| `src/host/xhs-deep-read.ts` | 内置写作 Skill「链接深读 · 小红书图文」的 4 文件内容与构造器（用户交付内容逐文件 SHA-256 锁定） |
| `src/host/agent-session.ts` | DSH 原生会话桥：`launchConversation`（新建 / 恢复 / 恢复失败替换）、`followup`、Skill 同步、Skill 作者会话与 A/B；`onAgent` 幂等补注册本会话工具 |
| `src/host/skill-mount.ts` | stable Skill 挂载 `mountBotSkills` 与持久会话同步 `syncBotSkills`（按运行时挂载 `.dsh/skills` / `.codex/skills` / `.claude/skills`；`.creator-studio/skills.json` manifest signature 含运行时；no-op / 清理旧目录 / 重建） |
| `src/host/session-prompt.ts` | `buildBotConversationSystemPrompt` / `buildBotExecutionPrompt` / Skill 作者 prompt；同一 Bot 会话的聊天、任务书、执行规则；按运行时（DSH / Codex / Claude Code）生成会话与 Skill 加载文案；没有主 Bot prompt |
| `src/host/brief-tool.ts` / `skill-tool.ts` / `execution-tool.ts` / `media-tools.ts` | 3 个写回工具 + 4 个 DSH 原生媒体工具；`execution.complete` / `brief.submit` 的会话归属与参数校验；`deliverables` 路径清单 |
| `src/host/artifacts.ts` / `src/client/artifacts.ts` | 交付清单读写（`.creator-studio/deliverables.json`）、路径规范化 / realpath、分类、旧任务扫描；同源 artifact URL 构造 |
| `src/host/server.ts` | `/creator-studio/api` 的 `/snapshot`、`/action`、`/attachment/upload`（原始请求体流式落临时文件）、`/artifact`（已索引交付文件的流式同源预览 / 下载）；Zod envelope 校验 |
| `src/host/uploads.ts` | 流式附件临时存储：`saveUploadStream` 流式写入 `<root>/uploads/upload-<uuid>.bin`（`.part` 原子改名、0600、200 MB 上限、24h 过期清理）；`readUpload` 校验并读取消费后删除 |
| `src/client/pages-create.tsx` | 共享 `CreateWorkspace`（标题 H1 + 上下文条槽 / Bot / 模型 / Skill / 远端 Preset、去卡片化消息流、任务入口 + 任务与交付 Drawer、精简 composer、交付预览、对话 Drawer、任务书审阅、`archiveBlocked` 覆盖）与本地 `CreatePage` 包装；远端 `create-page.tsx` 复用同一组件，不复制页面结构 |
| `src/client/composer-model-picker.tsx` | 会话模型选择器：DSH 使用 `conversation.model.set`；ACP 运行时使用 `createRuntimeModelPicker`（模型 / 推理等级，动作 `conversation.runtime.set`）；含 catalog 加载 / 错误 / 重试 |
| `src/client/chat-messages.ts` | DSH 原生会话事件 → 消息投影（`chatMessages`），保留角色、正文、附件与「加载更早」；没有 `buildMainComposerMessage` |
| `src/client/pages-studio.tsx` | Bot / Skill 管理：Bot 编辑（名称 / 简介 / 设定 / Agent / 模型服务 / 模型 / 推理等级 / Skill 多选），Skill 库搜索 / 分类 / 上传 / 发布 / 回滚 / 删除 / A/B 文件差异与运行对比 |
| `src/client/ui-kit.tsx` / `styles.ts` | UI kit 唯一组件源（Radix Dialog / AlertDialog / Switch / Drawer；原生 Select；`MultiSelect` 通用；`Markdown` 安全渲染；`ButtonLink`；`ErrorBoundary` 等）/ 暖纸墨绿 token 与 CSS |
| `src/client/markdown.ts` | 无依赖安全 Markdown parser：typed AST + `safeMarkdownUrl` / `safeMarkdownImageUrl`；链接仅显式 http(s) / mailto，图片仅显式 http(s)（懒加载 / `no-referrer`），支持裸 URL / 尖括号自动链接；原始 HTML 不执行 |
| `src/client/factory.tsx` | 统一应用壳、四项导航、`chatAccess.retainSession`、快照 action / toast / busy 队列、本地草稿 map、远端控制 store 与独立错误边界 |
| `src/client/work-location.tsx` | 紧凑 DSH 风格工作位置弹层：此计算机 / SSH 主机列表 / 管理远端；多主机候选、单活跃远端；无主机时引导配置；aria / Esc / 外部点击关闭 |
| `src/client/remote/create-page.tsx` | 远端创作适配器：把远程 API / `RemoteSessionStore` / `RemoteChatWindow` / CAS / 交互事件 / 停止 / 清空队列 / 放弃 / 交付版本接入共享 `CreateWorkspace`；上下文条提供会话级执行运行时选择（开始后锁定）与 ACP 模型 / 推理选择器；`uploadAttachment` 先确保对话再流式上传字节，由共享 composer 提交 `attachment.add`；缓存工作区与重连状态 |
| `src/client/remote/config-page.tsx` | 侧栏「远端」配置页：当前主机引导操作、已保存主机、SSH 配置发现、手动新增 / 已有受信服务、主机名旁 info 图标悬浮技术信息卡片、远端模型、远端 Bot 副本部署与执行运行时准备（显式确认） |
| `src/client/remote/control-store.ts` | 本地 Host 远端观察状态：status / hosts / sshConfig / connect / disconnect / autoConnect（每轮最多 3 次、暂停后由 online / focus / 可见 / 30s 探测恢复的监督器）/ prepare / start / upgrade / save / activate / remove / deploy；init 仍只读 status + hosts，不自动连接；显式 connect 保持单次语义 |
| `src/client/pages-main.tsx` / `src/host/main-tools.ts` | **已删除，不要恢复**（由设计契约测试断言不存在） |
| `evals/promptfoo/` / `scripts/eval-promptfoo.ts` | 离线 golden：6 cases / 44 assertions（工具面、Prompt 核心约束、同会话确认执行完成、未选 Bot 拒绝、Skill 校验）；无网络 / 无付费模型 |
| `test/` | Vitest：当前自动化结果以 [docs/TESTING.md](docs/TESTING.md) 最新实测为准；覆盖 UI / 交互、会话与任务生命周期、数据迁移、Host / Client / 远端协议、Skill 与交付等 |
| `docs/` | 当前：USAGE / PRODUCT / IMPLEMENTATION / DEVELOPMENT / COMPONENTS / TESTING / UI-ACCEPTANCE / REMOTE / REMOTE-ACCEPTANCE / CHANGELOG / DSH-COMPATIBILITY / DETAIL*.md；历史：UX-REVIEW.md；`docs/MAIN-BOT.md` 与 `docs/MULTI-TASK.md` **已删除** |
| `docs/screenshots/` | 当前视觉证据：[v0273-manifest.json](docs/screenshots/v0273-manifest.json)（远端模型配置）；其他 manifest 与截图仅历史，不得当作当前视觉基线 |
| `locale/*.json` / `docs/DETAIL*.md` | 插件详情元数据：名称 / 描述 / tagline / 本地化详情；描述必须写 Bot 直聊，不含主 Bot / 子 Bot / 平台 / 0.18.1 |

## 架构不变量与修改指引

1. 状态只通过 `StudioEngine.dispatch` 改变；snapshot 返回独立副本；dispatch 串行，clone 后应用，事务成功才提交，失败不污染状态。`model.catalog` 等只读动作不写入 DB。不要直接写 `studio.db`。
2. Host 是校验最终关口；Zod 先管形状，`applyAction` 管领域规则与错误码。HTTP 非法 envelope → 400 `INVALID_ACTION`；动作 payload 形状错 → `VALIDATION_ERROR`；领域状态错保持 `NOT_FOUND / INVALID_STATE / FORBIDDEN / CORRUPT_STATE / IO_ERROR`。
3. **对话 / 任务生命周期**：`conversation.chat` 首次 → 创建 DSH session 与唯一 creation；`brief.submit` 可多次覆盖直到 `executedAt`；`creation.execute` 仅一次（必须已 brief、未 executed、对话未归档、已有 session）；`execution.complete` 幂等写 `completedAt`；执行后继续修改一律 `conversation.chat` 复用同一 session。不要把旧 `creation.start` / `creation.reopen` / `main.task.*` / job / approval 状态机带回来。
4. **归档 / 删除 / Bot 删除保护**：Host 必须保持当前规则（有待确认任务书或执行中创作拒绝归档；已启动且未归档拒绝删除；删除只删 conversation + creation + 该对话 pending attachments；仍被对话引用的 Bot 拒绝删除；最后一个 Bot 拒绝删除）。UI 的禁用 / 解释只是补充，不是唯一防线。
5. **工具面**：恰好 7 个（`createSkillSaveTool`、`createBriefSaveTool`、`createExecutionCompleteTool`、`...createMediaTools`）；`test/host-plugin.test.ts` / `test/agent-tools.test.ts` / `test/design-contract.test.ts` 锁定。只在 own Agent scope 注册，通过 `agent/created` 与 `onAgent` 新建 / 恢复 / 复用幂等补注册；root 不注册；内部消息 `source.kind='creator-studio'`，不改普通用户的 `'user'`。不要为工具再加主控 / 批准 / 记忆入口。
6. **数据结构**：同步 `types.ts`、`schemas.ts`、`db/schema.ts`、`studio-db.ts`、seed、fixtures、文档、设计契约与测试；当前 schema 为 `user_version = 6`，v4 / v5→v6 迁移只加列 / 保数据，旧 v1–v3 与旧 JSON 不迁移。新 action 必须在 `action-schemas.ts` 有 schema，并补 `test/action-schemas.test.ts` + Host 生命周期 / UI 失败路径。5 张表名不得改；`creations.conversation_id` 保持 UNIQUE；`model_override` 保持可空 JSON 与三态语义（缺省跟随 Bot / `mode:'default'` / `mode:'custom'`）。
7. **会话与 prompt**：`session-prompt.ts` 与 `agent-session.ts` 的 durable user message 是完整上下文；DSH 会话不建第二套 Agent loop，ACP 会话由远端 `AcpRuntimeManager` 驱动真实 CLI。`conversation.runtime` 只在未开始草稿上可改，开始后锁定；ACP 会话禁止 DSH 的模型 / 预设动作。`launchConversation` 必须每次都按**该会话有效 route**（`conversation.modelOverride` 优先于 Bot 默认）/ preset / stable Skills 装配；`conversation.model.set` 只在未开始草稿上允许，`conversation.bot.set` 与首条切换 Bot 清空覆盖；`conversation.chat` 首次 / 恢复 / 恢复失败重建与 `creation.execute` 不可绕过 `conversationRoute`。`syncBotSkills` 在新建 / 恢复时对账，manifest signature 相同不得抖动目录。执行 prompt 只给 brief 文件路径与完成 / deliverables 指引，不重复任务书全文。
8. **Skill 装配**：只用 `role.skillIds` 的 stable 版本（`stableSkillFiles`）；未绑定生成 Skill 不挂载、不写进 prompt；绑定变化时旧目录必须清理；无绑定也要清掉旧目录（sync 传空数组）。DSH 使用 `.dsh/skills`，Codex / Claude Code 使用 `.codex/skills` / `.claude/skills`；预设不支持原生 Skill 时用内联 stable 全文。不要恢复无条件内置生成 Skill 注入。
9. **Promptfoo**：改 Bot 会话 prompt / 执行 prompt / 工具面 / 对话或任务生命周期时同步 `evals/promptfoo/golden.json`、`oracle.ts` 与断言；`pnpm eval:promptfoo` 必须 6/6（44 assertions）。普通 CI 不调付费模型。
10. **视觉 / 可访问性**：token 集中在 `styles.ts .cs-shell`；标题衬线，正文 UI 字体；Switch 用 Radix switch，Dialog / AlertDialog / Drawer 交 Radix 焦点管理；**Select 原生**（标题下上下文条的 Bot 选择器也必须是原生 select，便于既有约束 / 测试）；仅图标按钮必有 `aria-label` + `title`；focus 环与 `prefers-reduced-motion` 不可移除。`--cs-chat-rail: 960px` / `--cs-chat-scrollbar: 15px` 与 composer / 助手消息对齐是当前创作页布局的一部分；任务卡只在任务 Drawer 内，不参与主会话轨。
11. **交互可靠性（不可回退）**：客户端 bundle 必须 external 宿主共享 `react` / `react-dom` / `react/jsx-runtime`，由宿主 React 创建插件（不得把第二份 React 打进 `dist/client.js`）；异步动作有超时 / 错误反馈 / 忙碌锁 / 重复点击防护；页面与壳层有可重试 `ErrorBoundary`；Modal / ConfirmDialog 在 busy 时阻断关闭；失败不得误关确认框或清空旧 snapshot。新增交互补 `test/client-resilience.test.tsx` 风格回归。
12. **插件生命周期**：`src/index.ts` 必须通过 `ctx.effect` 为 `StudioEngine` 注册 `close()` 清理；`close()` 幂等、同步关闭 SQLite 并拒绝关闭后的公开调用；`StudioDatabase` 构造失败与 `StudioEngine.load` 失败必须关闭连接。不得留给 finalizer 或依赖 DSH 重启回收。
13. **交付预览**：带文字的「下载文件」必须用共享 `ButtonLink` + `.cs-artifactPreviewDownload`（标准 `.cs-btn`、`flex: 0 0 auto`），不得复用 30px 图标链接 `.cs-artifactDownload`；预览弹窗 footer 用 `.cs-modalFoot` 的 flex / 右对齐 / 8px gap / `flex-wrap: wrap`，不得改绝对定位或固定宽度。图片只加载同源 `/artifact`，文本预览要 CSP，路径必须重新 realpath 校验。
14. 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据 / 密钥。修改 composer 模型 / Skill 影响页时，同步 `docs/UI-ACCEPTANCE.md`、manifest 与真实窗口截图。

## 何时必须说“未实现”

本地执行环境派发（Claude Code / Codex 仅支持远端 ACP 2.0 会话）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX 为稿件、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。长期记忆的抽取 / 召回质量、真实费用与时长以 MemOS 插件和当次原生会话为准。真实窗口验收与未手测边界以 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 与 [docs/REMOTE-ACCEPTANCE.md](docs/REMOTE-ACCEPTANCE.md) 为准；不要把自动化通过说成真实窗口手测，也不要把未验证的模型 / 平台 / 设备说成已通过。

## 不要恢复的旧主线

以下架构与模块已被 Bot 直聊和统一外壳整体替换，不要恢复，也不要按这些旧约束实现或测试当前版本：

- 旧主 Bot / 子 Bot 总控、主 Bot 派发与审批、独立任务书 / 执行会话、平台与格式预设、工作台 Drawer、主 Bot 模型位、主 Bot 确认卡 / 任务 job、`creationDraft`、旧附件 alias。
- 已删除模块 / 类型 / 组件：`src/host/main-tools.ts`、`src/client/pages-main.tsx`、`src/client/main-chat.ts`、`MainConversation`、`MainJob`、`MainApproval`、`CreationDraft`、`MainBot`、`MainModelPicker`、`MainQuestionDialog`、`MainApprovalList`、`MainJobList`、`.cs-model*`。
- 已删除或退役的动作 / 表：`main.*`、`creation.start`、`creation.reopen`、`creation.draft.save`、`main.approval.decide`、`attachment.list` / `attachment.get`、`main_conversations` / `main_jobs` / `main_approvals` / `creation_drafts` / `channels`。
- 旧 SQLite v1–v3 / 7 表模型与旧 `studio.json` / `memory.json` 不读取、不迁移；旧 `briefs/`、`sessions/` 与 DSH 原生会话保留为历史文件，不删除也不作为新库引用。

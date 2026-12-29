# 实现说明 · v0.27.29 上下文胶囊整行完整显示 + 统一工作位置 / 远端配置 + Bot 直聊

> **v0.27.29 上下文胶囊整行完整显示**：`client/styles.ts` 将 `.cs-createHeading` 改为 `display: contents`，`.cs-createTitleRow` 设为 `order:1; flex:1 1 auto`、`.cs-createTopActions` 设为 `order:2`，`.cs-createContext` 设为 `order:3; flex:1 0 100%`，让胶囊条独占标题下方整行并移除 `@media (min-width: 1800px)` 强制单行；五个胶囊按内容宽度完整显示，空间不足时自然换行。无数据、动作、工具或组件 API 变更；插件版本 `0.27.29`，远端运行时保持 `0.27.6`。
>
> **v0.27.28 远端更新后台进度**：`RemoteControlStore.startUpgrade(ignoreUnknown, connectAfter)` 在共享 store 中后台执行 `api.upgrade`，复用 `prepareConnectState` 进度状态（新增 `mode:'upgrade'`、`connectAfter`、`ignoreUnknown`），轮询 `GET /prepare/progress` 更新 verify / node / upload / install 并补 start / connect 步骤；失败时标记失败步骤并保留「重试更新 / 重试更新并连接」，成功且 `connectAfter` 时自动 `connect()`。`RemoteServiceManager.upgrade(..., onProgress)` 把进度透传给 `prepareInternal(onProgress)`；`LocalRemoteController.lifecycle('upgrade')` 在升级期间维护 `prepareState` 并暴露 `/prepare/progress`。配置页 `handleConfirm` 对 upgrade / upgradeConnect 立即关闭弹窗并调用 `startUpgrade`，进度面板按 `mode` 切换标题 / aria-label / 完成文案 / 重试按钮；面板显示期间隐藏独立 `view.message`，失败步骤详情不重复完整错误。插件版本 `0.27.28`；远端运行时保持 `0.27.6`。
>
> **v0.27.27 远端更新未知状态处理**：`host/remote/runtime.ts` 与 `host/remote/service-manager.ts` 对同步图片 / 音频媒体调用的终态错误（`VALIDATION_ERROR` / `MEDIA_CWD_UNAVAILABLE` / `MEDIA_AUTH_MISSING` / `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_UNAVAILABLE` / `MEDIA_API_ERROR` / `MEDIA_DOWNLOAD_FAILED` / `MEDIA_ABORTED`）不再视为未知工作；`runtimeWorkState` 的 DSH 会话判定只看 `running` / `queue` / `pendingInput`，不再把 `active:true` 当运行中。`LocalRemoteController.upgrade(confirmed, ignoreUnknown)`、`RemoteServiceManager.upgrade(confirmed, activeWork, ignoreUnknown)`、`client/remote/api.ts` 与 `control-store.ts` 打通显式忽略未知状态：仅 `activeWork===null` 且用户确认时跳过未知判定，`true` / `BUSY` 始终延期。配置页移除延期时的 actionNotice，只保留 `view.message` 一条 Notice；新增「忽略未知状态更新」次级按钮与强确认弹窗。`REMOTE_RUNTIME_VERSION` / `MANAGED_RUNTIME_VERSION` 提升到 `0.27.6`；插件版本 `0.27.27`。
>
> **v0.27.26 宽屏单行上下文胶囊**：`client/styles.ts` 将 `.cs-createContext` 的 gap 从 8px 收紧到 6px、直接子项左右内边距从 11px 收紧到 9px，并新增 `@media (min-width: 1800px) { .cs-shell .cs-createContext { flex-wrap: nowrap; } }`；较窄窗口仍保留自然换行。长值（模型名 / 工作位置 / 下拉选项）沿用既有省略或原生裁剪；不改变组件 API、数据、动作或工具；插件版本 `0.27.26`，远端运行时保持 `0.27.5`。
>
> **v0.27.25 流式附件上传与交付下载**：新增 `host/uploads.ts`（`saveUploadStream` 流式写入 `<root>/uploads/upload-<uuid>.bin`，`.part` 原子改名、0600、24h 过期清理、超限 `PAYLOAD_TOO_LARGE`；`readUpload` 校验并消费后删除）。`host/server.ts` 与 `host/remote/server.ts` 新增原始流 `POST /attachment/upload` 路由；`StudioEngine.addAttachment` 支持 `payload.uploadId`，旧 base64 JSON 路径上限 `MAX_JSON_ATTACHMENT_BYTES=20MB`，流式上限 `MAX_ATTACHMENT_BYTES=200MB`。`client/api.ts` 与 `client/remote/api.ts` 直接发送 Blob/File 字节并设置 30 分钟上传超时；`client/pages-create.tsx` 先流式上传取得 `uploadId`，再 `attachment.add`，远端适配器 `uploadAttachment` 确保对话后上传。下载侧：`host/remote/client.ts` 的 `artifact()` 不再整包 `readBytes`，改为流式 Response 并按 `content-length` 校验 `MAX_ARTIFACT_DOWNLOAD_BYTES=2GB`；`host/remote/control.ts` 用 `Readable.fromWeb(...).pipe(res)` 透传并转发 content-length / revision；本地与远端 `/artifact` 都在开始前校验 2 GB。`REMOTE_RUNTIME_VERSION` / `MANAGED_RUNTIME_VERSION` 提升到 `0.27.5`。未改变数据模型、25 个动作、7 个工具或本地 SQLite schema（`attachment.add` payload 仅新增可选 `uploadId`）；插件版本 `0.27.25`。
>
> **v0.27.24 会话顶部轻量胶囊条（方案 A）**：`client/styles.ts` 将 `.cs-createContext` 改为无边框、无底色、无内边距的 flex 胶囊行（gap 8px / 窄屏 6px），直接子项 `.cs-createContext > *` 改为 32px 高、999px 圆角浅底胶囊，移除竖线与首尾 padding 规则；`.cs-contextLabel` / `.cs-botPickerLabel` / `.cs-workLocationTriggerLabel` 统一 10.5px，值 13px / 600；模型触发器内 sparkle 在上下文条隐藏、Spinner 保留。`client/work-location.tsx` 触发器内增加「工作位置」小标签；`client/pages-create.tsx` 为 Bot / 模型 / Skill 标签前补 `role` / `sparkle` / `capability` 图标；`client/remote/create-page.tsx` 为 Preset 标签前补 `settings` 图标。
>
> **v0.27.23 远端待发送队列图标化**：`client/ui-kit.tsx` 的 `IconButton` 新增 `loading`（Spinner 替换图标、`disabled`、`aria-busy`）；`client/remote/create-page.tsx` 将清空队列、立即追加、单条移除的 `Button` 替换为 `IconButton`（`trash` / `arrowRight` / `close`，`label` + `title`）；`client/styles.ts` 调整 `.cs-remoteQueueDock` / `.cs-remoteQueueHead` / `.cs-remoteQueueItem` / `.cs-remoteQueueItemActions` 的紧凑间距、发丝分隔与 28px 图标按钮，并移除窄屏操作组换行占满整行的规则。
>
> **v0.27.22 消息 Markdown 渲染优化**：`client/markdown.ts` 新增 `safeMarkdownImageUrl`、图片 inline / block 节点、裸 URL 与尖括号自动链接（`AUTOLINK_RE` / `BARE_URL_RE`）；`client/ui-kit.tsx` 的 `Markdown` 渲染 `figure.cs-mdFigure` / `.cs-mdImageWrap` 图片、链接类名与安全属性（`loading="lazy"`、`referrerPolicy="no-referrer"`）；`client/chat-messages.ts` 保留助手附件并从 `url` / `src` / `attachment` 提取安全图片地址；`client/pages-create.tsx` 渲染 `.cs-chatImage` 预览；`client/styles.ts` 调整 `.cs-md` 正文 / 标题 / 列表 / 引用 / 表格 / 代码块 / 链接 / 图片样式并新增 `.cs-chatImage`。
>
> **v0.27.21 任务抽屉交付区填充**：`client/pages-create.tsx` 的 `ConversationTaskCard` 在 `deliverablesOpen` 时添加 `cs-taskCard--deliverablesOpen`；`client/styles.ts` 新增 `.cs-drawerBody .cs-taskPanel` / `.cs-taskList` 的 `flex:1 1 auto; min-height:0`，以及 `.cs-taskCard--deliverablesOpen` 下卡片、`.cs-deliverables` 与 `.cs-deliverablesBody` 的填充规则（交付内容 `max-height:none`，继续 `overflow-y:auto`）。`test/client-create-chat.test.tsx` 断言展开状态类，`test/design-contract.test.ts` 锁定填充规则。
>
> **v0.27.20 远端技术信息悬浮卡片**：`client/remote/config-page.tsx` 移除 `<details className='cs-remoteConfigDetails'>`，在 `.cs-remoteMainTitleRow` 的主机名后新增 `.cs-remoteTechInfo` 容器、`IconButton` info 图标（`aria-label='查看技术信息'`、`aria-haspopup='dialog'`、`aria-expanded`、`aria-controls`）与 `.cs-remoteTechInfoCard`（`role='dialog' aria-label='技术信息'`）；`onMouseOver` / `onFocus` / `onClick` 打开，`onMouseOut` / `onBlur` / `Escape` / 外部 `pointerdown` / 关闭按钮关闭。`client/remote/styles.ts` 删除 `.cs-remoteConfigDetails` 样式，新增 `.cs-remoteTechInfo*` 浮层（`--cs-overlay`、`--cs-border`、`--cs-shadow-soft`、箭头与移动端单列）。`test/client-remote-config.test.tsx` 与 `test/design-contract.test.ts` 锁定图标位置、悬浮卡片交互与无 `cs-remoteConfigDetails`。
>
> **v0.27.19 会话顶部层级优化**：`client/pages-create.tsx` 为任务入口阶段添加 `cs-taskEntryMeta--{tone}` 类；`client/styles.ts` 调整 `.cs-createTop`（底部分隔线）、`.cs-createTitle`（24px，移动端 20px）、`.cs-createEyebrow`（品牌浅底胶囊）、`.cs-createContext`（浅底边框容器 + 直接子项竖线分隔）、`.cs-contextLabel` / `.cs-botPickerLabel`（11px）、Bot / 模型 / Preset 值（13.5px / 600）、`.cs-composerModelTriggerEffort`（品牌浅底胶囊）、`.cs-contextSkillSummary`（去外框）、`.cs-workLocationTrigger`（26px）与 `.cs-taskEntryMeta`（按 tone 着色的胶囊）。
>
> **v0.27.18 助手输出消息独立展示**：`client/pages-create.tsx` 的消息列表移除 `continued` 判定与 `.cs-chatMsg--continued` 类，每条 `assistant/message` 独立渲染 `.cs-chatMsg--assistant` 并始终显示 `.cs-chatMeta`（sparkle 头像 + Bot 名）；`client/styles.ts` 删除 `.cs-chatMsg--assistant.cs-chatMsg--continued` 的 `margin-top: -12px`，由 `.cs-chatStream` 的 24px gap 统一分隔。`test/client-create-chat.test.tsx` 与 `test/design-contract.test.ts` 锁定每条助手消息独立身份且不存在 `cs-chatMsg--continued`。
>
> **v0.27.17 任务与交付抽屉布局优化**：`client/pages-create.tsx` 的 `ConversationTaskCard` 将「当前任务」与阶段徽标 / 任务书 / 审阅操作放在 `.cs-taskHeading` 同一行，任务标题移到其下 `.cs-taskTitle`；`CreateWorkspace` 将 `taskExtras` 从 Drawer body 移到 `Drawer footer`（`.cs-taskDrawerFoot`）。`client/remote/create-page.tsx` 的 `taskExtras` 在无终止 / 外部任务提示且无需放弃时返回 `null`，避免空 footer。`client/styles.ts` 调整 `.cs-taskTop` / `.cs-taskHeading` / `.cs-taskTitle`，并在 `.cs-drawerBody` 内去除任务卡边框 / 阴影 / 内边距、放大标题，新增 `.cs-taskDrawerFoot` 底部布局。
>
> **v0.27.16 远端配置页 UX 重构**：`client/remote/config-page.tsx` 将原纵向卡片堆叠改为双栏工作区：`aside.cs-remoteHostsPane` 合并已保存主机（`role='region' aria-label='已保存主机'`，当前主机 `aria-current` 高亮、切换确认、移除）与「从本机 SSH 配置发现」；右侧 `cs-remoteMain` 当前主机卡展示主机名、模式 / 阶段徽标、状态摘要、按阶段主操作、后台准备进度与折叠技术信息。就绪后通过 `workspaceTab` 状态在「模型 / Bot 副本」两个 `role='tabpanel'` 间切换；切换主机时重置为模型标签。移除页面说明与重复提示、合并当前主机与已保存主机、移除 needs-update 重复「检查并更新」和不兼容阶段「重试连接」、压缩弹窗文案；`client/remote/styles.ts` 新增 `.cs-remoteWorkspace` / `.cs-remoteHostsPane` / `.cs-remoteHost*` / `.cs-remoteMain*` / `.cs-remoteTabs` / `.cs-remoteTab*`，≤900px 单列堆叠。
>
> **v0.27.15 环境准备后台任务与步骤进度**：`host/remote/service-manager.ts` 的 `prepare()` 接收可选进度监听，在 verify / node / upload / install 边界发出阶段事件（复用已验证环境时 node / upload / install 标记 `skipped`）；`host/remote/control.ts` 的 `LocalRemoteController` 保存 `prepareState` 并暴露 `prepareProgress()`，新增 `GET /creator-studio/api/remote/prepare/progress`；`client/remote/api.ts` 增加 `prepareProgress()`。`client/remote/control-store.ts` 新增 `startPrepareConnect()`：在共享 store 中后台执行 `prepare → start → connect`，轮询 Host 进度并合并到本地 6 步状态（start / connect 由 store 补充），失败时定位具体步骤并保留错误；配置页卸载 / 切换页面不丢失状态。`client/remote/config-page.tsx` 确认后立即关闭弹窗，渲染非模态 `.cs-remotePreparePanel`（进度条、6 步列表、跳过 / 失败状态、重试 / 关闭）；`client/factory.tsx` 在准备完成 / 失败时发 shell toast，并阻止准备期间从远端创作门禁手动连接。
>
> **v0.27.14 立即追加消息保持可见**：`client/remote/session-store.ts` 的 `RemoteChatWindow` 将 `sessionState` / follow 的 `queue` 拆为 `queue`（`placement:'queued'`）与 `steering`（`placement:'steering'`）；`client/chat-messages.ts` 的 `ChatMessage` 保留 `user/message.data.id`。`client/remote/create-page.tsx` 把尚未持久化的 `steering` 条目转换为聊天流末尾的待确认用户气泡（含附件），并按 id 与 durable `user/message` 去重；`clearQueue()` 同时清理 `steering`。未改变数据模型、25 个动作、7 个工具、UI 样式或本地 SQLite schema；插件版本 0.27.14，远端运行时保持 0.27.4。
>
> **v0.27.13 远端待发送队列 Dock**：`client/remote/session-store.ts` 的 `RemoteChatWindow` 从 `sessionState` / follow 帧的 `queue` 投影 `RemoteQueueItem`（id、placement、文本、附件摘要，仅 `queued`），新增 `setSessionState` / `clearQueue`；`client/remote/create-page.tsx` 在 composer 上方渲染 `.cs-remoteQueueDock`，逐条提供「立即追加」（steer，仅 running 可用）与「移除」，顶部保留整队「清空队列」。`host/remote/control.ts` 新增 `updateQueue()` 与本地路由 `POST /session/queue`：先以 fresh snapshot 校验归属 / 终止 / 归档，再调用 `RemoteDshClient.updateQueue()` → DSH `session/updateQueue`；`host/remote/client.ts` 映射 `session/queue-item-not-found` → `QUEUE_ITEM_NOT_FOUND`、`session/steer-unavailable` → `STEER_UNAVAILABLE`，`shared/remote.ts` 提供中文错误文案。未改变数据模型、25 个动作、7 个工具或本地 SQLite schema；插件版本 0.27.13，远端运行时保持 0.27.4。
>
> **v0.27.12 远端会话首屏加载优化**：`host/remote/control.ts` 的 `owned()` 对只读 `sessionState` / `readSession` / `follow` 优先用最近确认的 `this.view.runtime` 校验会话归属与终止状态；缓存中找不到会话时回退 `this.snapshot()`，写操作始终刷新；`snapshot()` / action 通过 `accept()` 更新该缓存。`client/remote/create-page.tsx` 首屏 `readSession(sessionId, undefined, 5)` 只取最近 5 条消息，`loadOlder` 按 `readSession(sid, before, 15)` 分页；缓存窗口 `historyLoaded` 时重挂载不再调用 `readSession`。`client/remote/session-store.ts` 的 `RemoteChatWindow.apply` 对带 `hasMore` 的窗口快照按 seq 合并，保留已加载的更早消息与既有 `hasMore`；`hasMore` 仅在本次读取页不小于已有窗口时更新。未改变数据模型、25 个动作、7 个工具、UI 样式或本地 SQLite schema；插件版本 0.27.12，远端运行时保持 0.27.4。
>
> **v0.27.11 远端切换页面不误报空会话**：`client/remote/session-store.ts` 的 `RemoteSessionStore` 新增 `windows` map 与 `chatWindow(key)`，按 `conversationId:sessionId` 缓存 `RemoteChatWindow`；`RemoteChatWindow` 新增 `historyLoaded`，在 follow `snapshot` 与 `readSession` / `loadOlder` 成功返回后置 true。`client/remote/create-page.tsx` 用 store 的缓存窗口初始化与切换会话，chat phase 仅在已有 records 或 `historyLoaded` 时进入 `ready`；因此初始历史未返回时保持 `loading`（「正在读取对话…」），不会仅因 `sessionState` 返回 `running:false` 就触发空会话 `Notice`。切换侧栏页面导致远端创作页卸载 / 重挂载时，同一 store 的窗口与消息直接复用。未改变数据模型、25 个动作、7 个工具、UI 样式或本地 SQLite schema；插件版本 0.27.11，远端运行时保持 0.27.4。
>
> **v0.27.10 远端重连保留缓存工作区**：`client/remote/create-page.tsx` 将 `RemoteChatWindow` 的重建从 follow / sessionState effect 中拆出，仅在 `[api, sessionId, conversation?.id]` 变化时新建窗口；`ready → connecting → ready` 期间保留已加载消息，观察流恢复后继续合并新帧。页面在 `normalizedSnapshot()` 存在且 `view.host` 存在、`view.phase` 为 `connecting` / `disconnected` 时绕过全屏门禁继续渲染 `CreateWorkspace`，在 composer 上方显示内联 `Notice`（connecting 追加「已显示上次确认的内容。」；disconnected 提供「重新连接」按钮）；`ready` 仍为 false，写操作保持禁用。离开 `ready` 时重置页面观察连接状态，避免残留观察错误；观察错误重试成功后清除 `RemoteChatWindow.error` 并重新订阅。`auth-required` / `incompatible` / `needs-update` / `error` 与无缓存场景仍走原门禁。未改变数据模型、25 个动作、7 个工具、UI 样式或本地 SQLite schema；插件版本 0.27.10，远端运行时保持 0.27.4。
>
> **v0.27.9 远端重新进入免全屏加载**：`client/factory.tsx` 的 `getRemoteSessionStore()` 在新建 `RemoteSessionStore` 时，若 store 尚无快照且 `RemoteView.runtime` 属于当前主机，先 `store.replace(remoteView.runtime)` 预填。`client/remote/create-page.tsx` 新增 `initialConversationId()`，从 store 快照优先选 activeConversationId、否则最近会话；`loading` 初始值与 `loadInitial()` 开头改为只在 store 无快照时为 true。后台 `api.snapshot()` 仍会刷新，失败时保留缓存并显示内联错误。未改变数据模型、25 个动作、7 个工具、UI 样式或本地 SQLite schema；插件版本 0.27.9，远端运行时保持 0.27.4。
>
> **v0.27.8 远端 composer 状态感知与入口**：`client/remote/session-store.ts` 的 `RemoteChatWindow` 新增 `queueCount`，从 follow 的 `snapshot` / `state` / `session` 帧与 `sessionState` 读取 `queue` 长度；`client/remote/create-page.tsx` 在初始状态读取与 2 秒轮询中同步 `running` / `queue`，仅在 `running === true` 或存在待核对 `conversation.chat` 时显示停止，仅在 `queueCount > 0` 或待核对 chat 时显示清空队列，清空成功后立即归零。`client/pages-create.tsx` 的 `CreateWorkspace` 新增 `onStop` / `stopVisible` / `stopDisabled`：运行中空草稿时以圆形停止按钮替换发送，运行中有草稿时在发送旁显示紧凑停止图标；`client/ui-kit.tsx` 的 `IconButton` 新增可选 `badge`（数量徽标，`aria-hidden`），`client/icons.ts` 新增 `stop` / `queue` 图标，`client/styles.ts` 增加 `.cs-composerStop*` / `.cs-composerQueue` / `.cs-composerAbandon` / `.cs-iconButtonBadge` 样式。未改变数据模型、25 个动作、7 个工具或本地 SQLite schema；插件版本 0.27.8，远端运行时保持 0.27.4。
>
> **v0.27.7 远端自动连接与不断连观察**：`client/remote/control-store.ts` 新增 `autoConnect()`、`autoConnectSuppressed`、`connectRun` / `connectGeneration`、恢复监督器（`online` / `focus` / `visibilitychange` / 30s `setInterval`）、重试等待取消与 `dispose()`；每轮最多 `AUTO_CONNECT_MAX_ATTEMPTS=3`，延迟 `[1500,4000]`，网络 / 超时耗尽后暂停，鉴权 / 版本 / 主机身份 / 配置 / 未准备等不可重试错误立即停止并抛出明确中文文案。显式 `connect()` 保持单次语义；`disconnect()`、主机变更与生命周期操作会暂停监督器并 fence 迟到结果。`client/factory.tsx` 在启动恢复、选择主机、`onUseForCreation` 与门禁连接改走 `autoConnect(true)`，卸载时 `dispose()`；`client/remote/create-page.tsx` 门禁按 connecting / needsConfig / 可重试状态渲染 Spinner 或对应主按钮，不在页面挂载时连接。`host/remote/control.ts` 的 `events()` / `follow()` 改为跨重连循环，保留观察者与 `reconnectWaiters`；`cleanup(preserveObservation)` 与 `connect(true)` 让全量重连回退也保留 SSE，`reconnectInProgress` 防止重入；`follow` 每轮更新 generation epoch，`events` / `follow` 只把 DISCONNECTED / CLOSED 当作可重连传输错误。未改变数据模型、25 个动作、7 个工具、UI 布局或本地 SQLite schema；插件版本 0.27.7，远端运行时保持 0.27.4。
>
> **v0.27.6 根治超大 follow 快照断开**：`host/remote/client.ts` 的 `follow()` 现在发送 `maxMessages: 15` + `turnWindow: {minMessages:5,minTurns:1}`，由 DSH `session/follow` 协议限制初始快照，旧历史继续走 `readSession` 分页；默认单消息 / `ws` maxPayload 从 4MB 提升到 16MB，逻辑流队列保持 8MB，`Inbox` 超限只结束该流并发送 cancel，不再让整个 mux 断开；`ws` 的 `WS_ERR_UNSUPPORTED_MESSAGE_LENGTH` 映射为 `LIMIT`。`host/remote/control.ts` 在自动重连时向浏览器 yield `reconnecting` 帧（而非 `disconnected`），只有自动重连不可用 / 放弃时才发送终止 `disconnected` 并标记 disconnected。`client/remote/create-page.tsx` 单独维护 `connection` / `connectionError`，2 秒轮询、初始状态读取与初始快照在传输错误时不写入持久 `error`；重连中禁用 composer 与停止 / 队列操作并显示 info 提示，恢复后清除并刷新快照。未改变数据模型、25 个动作、7 个工具、UI 布局或本地 SQLite schema；插件版本 0.27.6，远端运行时保持 0.27.4。
>
> **v0.27.5 远端实时观察自动重连**：`host/remote/control.ts` 在 `events()` 收到 `disconnected` 或异常时调用 `scheduleReconnect()`，按 500ms / 1s / 2s / 4s / 8s / 10s 退避，最多 8 次；托管远端通过 `muxReconnect` 复用现有 `LoopbackTunnel` 与上次 `serviceInfo` 读取的 token，仅重建 `RemoteDshClient`、mux 和快照（实测约 1.4 秒恢复），失败再回退完整 `connect()`。手动 `disconnect()`、`saveHost` / `activateHost` / `removeHost` 清理、`upgrade` 清理、`close()` 都会关闭自动重连；成功连接后启用。`sse()` 首帧附加 `retry: 1000`。`client/remote/api.ts` 为两个 EventSource 增加 3 秒宽限期：期间恢复不调用 `fail`，超过宽限期才显示原提示；恢复时调用可选 `recover()`。`client/remote/create-page.tsx` 在 follow 恢复时清除 `win.error`，在 events 的 `ready` 或恢复回调中清除观察错误；`chat.retry` 先通过 `props.onConnect()` 真正重连再重订阅并刷新快照。`scripts/build.mjs` 从 `src/shared/remote.ts` 的 `REMOTE_RUNTIME_VERSION` 读取远端运行时版本（保持 0.27.4），插件 `package.json` 可独立提升到 0.27.5；远端运行时行为未变，已有 0.27.4 远端无需升级。未改变数据模型、25 个动作、7 个工具、UI 布局或本地 SQLite schema。
>
> **v0.27.4 修复冷会话阻塞远端升级**：`host/remote/runtime.ts` 的 `capabilities()` 对取不到 Native Agent 的冷历史绑定不再置 `activeWork=null`，继续保留运行中、待处理 / 未知发件箱、终止请求与未知媒体保护。`host/remote/service-manager.ts` 在 prelude 中新增只读 `controlWorkState()`（读取远端 `data/studio/studio.db` 的 `binding` / `termination` / `mediaReceipt` / `remote_outbox`）与 `runtimeWorkState()`（调用运行时 `capabilities` / `snapshot` 并逐个查询 DSH `session/state`），新增 `probeActiveWork()`；`upgrade` 的 `IDLE_CHECK` 改用 `runtimeWorkState()`。`host/remote/control.ts` 在 `activeWork()` 遇到旧运行时 `null` 时调用托管主机的 `probeActiveWork()`，确认空闲才把 `false` 交给服务管理器。未改变数据模型、25 个动作、7 个工具、UI 或本地 SQLite schema；远端运行时版本提升到 `0.27.4`。
>
> **v0.27.3 远端模型配置完善**：`host/remote/model-config.ts` 支持 DSH `models/catalog` 的 `groups` 结构与 `routableProviders`，计算 `defaultAvailable/defaultMessage`；新增 `applyRemoteDefaultModel`（owner-only `/model-default`，写入 `agent-default-model`，CAS 冲突重试，优先 `replace` 清空旧 reasoningEffort，兼容 `mutate/update`）。`syncModel` 支持 `includeCredential=false`，关闭时不解析、不迁移、不发送本机凭据。`remote/config-page.tsx` 重做「远端模型」卡片（概览、服务卡与模型标签、默认模型状态与设置、空态 / 失败 / 加载）和同步弹窗（本机服务选择卡、同步预览、远端覆盖提示、凭据开关、动态主按钮）；新增 `.cs-remoteModel*` 布局类，全部消费既有暖纸墨绿 token。`host/remote/runtime.ts` 发送前校验不再无条件放行不可用的 DSH 默认模型。远端运行时版本提升到 `0.27.3`；数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
>
> **v0.27.2 远端会话反馈与恢复**：`client/remote/session-store.ts` 的 `RemoteChatWindow` 增加 `sessionError`（从 `turn/end` 的 error 映射 `NO_ADAPTER` 等模型错误为中文说明）并按 cursor 合并 snapshot；`remote/create-page.tsx` 在 follow 之外调用 `readSession` 回填历史，空会话时由共享 `CreateWorkspace` 显示可重试提示，避免「有 session 但空白」。`factory.tsx` 用 `localStorage` 记住 local / remote 工作位置；重新进入且上次为远端时自动连接并加载最新对话，主机不存在时回退本地（`__initialLocation` 仍可覆盖）。`host/remote/runtime.ts` 在 `conversation.chat` 与 `creation.execute` 发送前用远端 `llm.catalog()` 校验有效路由；不可用时以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝，不创建 session / creation、不投递输入。`remoteFailure` 与客户端 `safeFailure` 白名单同步新增模型错误码。`host/remote/model-config.ts` 读取本机/远端 `llm-pi-ai` 设置与凭据状态，远端运行时新增 `/model-config`（owner-only）与 `RemoteDshClient.modelConfig/modelSync`，本地控制路由新增 `/model-sources` / `/model-config` / `/model-sync`；远端配置页「远端模型」区可显式同步所选本机模型服务配置与凭据。远端模型与凭据仍不自动从本机复制；数据模型、动作、工具与远端协议语义不变。
>
> **v0.27.1 已选 Bot 空态整理**：`pages-create.tsx` 的已选 Bot Hero 去掉眉题与独立居中提示，改为 `.cs-startHeroTop`（与 composer 同宽左对齐）内的 `RoleAvatar size="role"` + `.cs-startHeroCopy`；`.cs-startHeroHead` 同一行相邻放置 `和 {Bot} 一起创作` 与 quiet `Button`「更换 Bot」（`refresh` 图标，`title="重新选择 Bot"`），下方 Bot 简介与 `.cs-startHeroNote`（`book` 图标 +「Bot 会先和你确认任务书，再开始执行。」）。`styles.ts` 删除 `.cs-startHeroHint`，`.cs-startHeroHead` 在 `<=760px` 可换行；未选 Bot 卡片态、数据模型、动作、工具与远端协议不变。
>
> **v0.27.0 创作页空态**：共享 `CreateWorkspace` 在 `chatIsEmpty && !activeConversation?.sessionId` 时渲染 `.cs-startHero`：未选 Bot 显示所有可用 Bot 的 `.cs-startBotCard`（点击走 `conversation.bot.set`，无 Bot 用 `EmptyState inline`），已选 Bot 显示摘要与「更换 Bot」（清空 Bot 回到卡片）；未选 Bot 的静态提示改为仅在输入非空或 `botError` 时显示，占位符改为「选择 Bot 后，描述你想创作的内容…」。Hero 只在未开始 session 的空态出现，不覆盖 loading / error / unavailable；本地与远端适配器自动共享，无数据模型 / 动作 / 工具变化。
>
> **v0.26.1 远端身份兼容修复**：`RemoteServiceManager.prepare` 返回本次准备是否为全新环境（`fresh`）；`LocalRemoteController.prepare` 在全新环境且无未结算操作时清理该主机旧身份固定项与旧 host deploymentId，`start` 在核验当前运行时版本、归档哈希与部署身份后仅释放旧 hostHash 固定项，`connect` 同时固定缓存的部署身份（host 配置缺失 deploymentId 时也不放宽）。`remoteFailure` 为 `NOT_PREPARED` / `HOST_IDENTITY` 提供明确中文文案。页面结构、数据模型、动作与远端协议语义不变。
>
> **v0.26.0 UI 实现**：单一雕龙阁外壳、四项侧栏导航（创作 / Bot / Skill / 远端）；`pages-create.tsx` 的 `CreateWorkspace` 是本地与远端共用的创作界面，本地 `CreatePage` 与远端 `remote/create-page.tsx` 各自提供适配器。工作位置选择器在 `work-location.tsx`；`remote/control-store.ts` 保存本地 Host 的远端观察状态；`remote/config-page.tsx` 是侧栏「远端」配置页；旧 `remote/pages.tsx` 独立远端页面与顶部切换条已删除。本地和远端仍各自保留 API、store、草稿、busy 与错误边界；工作位置选择与主机切换不迁移数据。
>
> **远端实现**：本地入口保留 SQLite v5 / 五业务表 / 25 个动作和 7 个工具；远端入口有独立控制存储、`remote_*` 控制表、显式资源与 CAS、持久 operation / outbox / fence、不可变任务书与交付版本、Cookie / mux 客户端、标准 SSH 回环隧道及托管 ServiceManager。构建还产出无 Client 的 `@wujiaming88/dsh-creator-studio-runtime` 精确压缩包。双端共用 UI kit 与创作组件，但运行状态与错误隔离。模块边界、原生准入与恢复语义、停止 / 放弃口径和文件权限见 [REMOTE.md](REMOTE.md)，验证证据见 [REMOTE-ACCEPTANCE.md](REMOTE-ACCEPTANCE.md)。不依赖 `dsh-remote-ssh`。以下内容是本地实现与版本沿革。

> 本文描述 v0.24.0 的当前实现：**一个对话固定一个 Bot**，聊天 / 任务书 / 确认后的执行 / 完成 / 继续修改都在同一条 DSH 原生会话里；数据为 SQLite `user_version = 5`（5 张表，`conversations.model_override` 为新增可空 JSON 列，支持 v4→v5 无损迁移）；Host 工具恰好 7 个；动作 25 个；`StudioData` 只含 `roles / skills / creations / conversations / pendingAttachments / activeConversationId` 及运行时 `executionCatalog / artifacts`。v0.20.0 增加会话模型 / 推理等级选择与 Bot 默认模型 / 绑定 Skill 展示；模型覆盖只写入当前 `Conversation.modelOverride`，不改 Bot 默认。v0.21.0 精简新库内置 Skill 种子：不再 seed 来源核查、母稿结构、小红书语感、小红书图文格式、X thread 格式、封面简报、视频分镜；当时保留 B 站视频策划、审稿红线、小红书发布合规与限流应对与 4 个生成 Skill，并把 `xhs-deep-read` 与 Agent Harness研究员 Bot 纳入内置。v0.24.0 彻底移除 B 站视频策划与审稿红线，新库 5 Bot / 6 Skill：4 个领域 Bot 初始不绑定 Skill；Agent Harness研究员默认绑 `xhs-publish-guard` / `xhs-deep-read` / `image-generation`，沿用 `standard` preset 与 `ark / deepseek-v4-1-flash-261214 / Max`。v0.22.0 只把创作页重排：H1 用当前任务书标题 / 手动对话标题，Bot / 模型 / Skill 上移到 `.cs-createContext`，助手消息去卡片化，任务条移出消息流、常驻 composer 上方，composer 只保留输入 / 附件 / 清空 / 发送；后端、SQLite、动作、工具、模型注入不变。
>
> v0.18.0 及更早的主 Bot 总控、工作台 Drawer、主 Bot 模型位、任务书 / 执行双会话、job / approval、平台 / draft 等实现均已删除。旧验证事实只保留在 [TESTING.md](TESTING.md)「历史验证记录（≤v0.18）」与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 旧章节，不再作为当前依据。

> **v0.22.1 补丁**：只在 `.cs-mainChatLog` 上新增 `overflow-x: hidden` 与 design-contract 回归断言，数据 / 动作 / 工具 / Prompt 无变化。
>
> **v0.23.0 入口迁移**：任务与交付条从主对话移到顶栏「任务」入口打开的 `Drawer title="任务与交付"`；只改客户端组件组合、样式与测试，数据 / 动作 / 工具 / Prompt 无变化。
>
> **v0.24.0 移除旧内置 Skill**：新库不再 seed B 站视频策划 / 审稿红线；`load()` 对旧 v5 库执行 `removeRetiredSkills`（按 ID 或 slug 删除、清除所有 Bot 绑定、递增受影响 Bot 的 revision 与 updatedAt，幂等）。只改 seed / 旧库加载清理与 fixtures；SQLite 结构、动作、工具、Prompt 与模型注入无变化。

> **v0.24.1 DSH 0.4 适配**：兼容声明保留 0.3 并新增 `^0.4.0-rc.1`；Desktop profile 尚无库时沿用主目录旧库。其他命名 profile 不回退，保持隔离；显式 studioRoot 与已有 profile 库仍优先。不搬移 / 合并库，现有会话、任务书与交付文件路径不变，详细证据见 [DSH-COMPATIBILITY.md](DSH-COMPATIBILITY.md)。

## 1. 技术栈与边界

| 层 | 当前实现 |
|---|---|
| 业务持久化 | SQLite（`better-sqlite3@13.0.3`）+ Drizzle ORM（`drizzle-orm@0.45.4`）；`StudioDatabase` 整库单事务写；新库直接 seed；**不读取旧 JSON、不迁移旧 SQLite** |
| 领域 / 边界校验 | Zod `4.6.7`：`src/shared/schemas.ts`（领域与持久化 schema、`conversationModelOverrideSchema`、`studioDataSchema`）、`src/shared/action-schemas.ts`（25 个 action 的 loose payload schema）、`server.ts` 的 `actionRequestSchema`；领域状态规则仍在 `StudioEngine` |
| UI 交互原语 | `radix-ui@1.9.1`：Modal → Dialog、ConfirmDialog → AlertDialog、Switch → Switch、Drawer → Dialog 右侧 sheet；`Select` 保持原生 `<select>`（composer Bot 选择器与既有 `<option>` children API） |
| 长期记忆 | 官方 MemOS DSH 本地插件 `@memtensor/memos-local-plugin@2.0.22`；雕龙阁无自研记忆 store / action / tool / UI，只在对话 Drawer footer 提供 MemOS Viewer 外链 |
| 离线评测 | `promptfoo@0.120.0` 程序化 `evaluate()`；v0.19 golden **6 cases / 44 assertions**；不依赖 CLI dashboard，不调用模型 API |
| 其他 | TypeScript、React（宿主 React external）、esbuild（`dist/index.js` / `dist/client.js` 提交进仓库）、fflate、yaml、Vitest v5 |

`src/shared/types.ts` 保留领域 TypeScript 接口；`schemas.ts` 的 Zod 推断类型与接口有一致性测试。`StudioData` 无 `version` / `memories` / `mainBot` / `jobs` / `approvals` / `creationDraft` / `channels`。

### 客户端 bundle 与交互边界（延续 v0.10.1）

- **宿主 React 唯一性：** `scripts/build.mjs` 的客户端 esbuild 将 `react`、`react-dom`、`react/jsx-runtime` 设为 external；输出包进 `__ModuleLoader__.load({ id, factory(require) { ... } })`，由宿主 `require('react')` 得到的 React 调用 `createPlugin(React)`。`dist/client.js` 中不包含第二份 React；否则 Radix Dialog / AlertDialog / Drawer / Switch 首次渲染会白屏。
- **API 超时与中止：** `src/client/api.ts` 的 `createApi` 用 `AbortController` + 超时 Promise 包住请求与 JSON 响应体读取；`snapshot` 默认 10 秒、普通 action 120 秒、`skill.compare` 600 秒、附件上传 30 分钟；超时映射为 `StudioApiError(code='TIMEOUT')`，普通 fetch 失败为 `NETWORK_ERROR`。`uploadAttachment(file, meta)` 以原始 Blob 发送到 `/attachment/upload`，校验 `{uploadId, bytes}`。
- **渲染与加载恢复：** `factory.tsx` 的 `App` 外层与页面区各有 `ErrorBoundary`（页面失败可切换其他页或重试 / 重新加载；壳层失败有样式化 fallback）；快照进入页面前校验顶层数组为 `roles / skills / creations / conversations / pendingAttachments` 并校验 `activeConversationId`；加载用序号防迟到响应覆盖，会话刷新有超时。
- **动作与交互状态：** `runAction` / `refresh` 经 `enqueueTask` 串行排队，busy 在所有任务完成后复位；页面收到 `busy` 并禁用重复入口；Modal / ConfirmDialog 接受 `busy` 并阻断关闭，字段期间 disabled；`openSession` 防重入并 toast。失败不关闭确认框、不清空旧 snapshot。

## 2. SQLite + Drizzle（v5，v4→v5 迁移）

- 实现：`src/host/db/schema.ts`（5 表）、`src/host/db/studio-db.ts`（`StudioDatabase`，`STUDIO_SCHEMA_VERSION = 5`）。
- 路径：`<studioRoot>/studio.db`。显式 `studioRoot` 配置优先；profile 模式默认 `$DSH_PROFILE_DIR/data/creator-studio`，仅 `DSH_PROFILE=desktop` 且此处没有库、`~/.dsh/creator-studio/studio.db` 存在时沿用旧主目录库。已有 profile 库不回退，其他命名 profile 保持隔离；无 profile 目录时仍为 `~/.dsh/creator-studio`。
- 表：
  - `bots`（id / ordinal / name / description / instructions / skill_ids JSON / revision / updated_at / execution JSON / model JSON）
  - `skills`（id / ordinal / slug UNIQUE / name / description / category / icon / color / draft_files JSON / stable_version / stable_history JSON / versions JSON / updated_at）
  - `conversations`（id / ordinal / bot_id / title / title_edited / active / session_id / agent_preset / model_override / archived_at / created_at / updated_at / last_active_at）——`model_override` 为可空 JSON，旧行默认 NULL；`Conversation.modelOverride?` 缺省表示跟随 Bot 默认
  - `creations`（id / ordinal / conversation_id UNIQUE / idea / role_id / role_name / attachments JSON / brief JSON / executed_at / completed_at / created_at / updated_at）
  - `pending_attachments`（id / attachments JSON；单行）
- 每条集合以 `ordinal` 保持数组顺序；`conversations.active` 唯一当前指针；`creations.conversation_id` 在 SQLite 唯一，强制一个对话最多一个 creation；`pending_attachments` 里每个附件带 `conversationId`（`CreationAttachment.conversationId?`），snapshot 只暴露 active 对话的一组。
- SQLite 设置：WAL、`foreign_keys=ON`、`busy_timeout=5000`；新库在事务内建 5 张表并写 `PRAGMA user_version = 5`。打开 v4 库时先执行 `migrateV4ToV5`：在事务中给 `conversations` 增加 `model_override` 可空 JSON 列，再把 `user_version` 设为 5；旧行全部保留且 `modelOverride` 缺省。读到 v1–v3、未知版本或缺表直接报错（「不支持的本地数据库版本」/「本地数据库缺少数据表」），不覆盖旧数据；`StudioDatabase` 构造失败或 `StudioEngine.load()` 失败会关闭半开连接。
- `read()` 逐表读出按 ordinal 组装 `StudioData`；可选字段保持 `undefined`（如 `archivedAt`、`executedAt`、`completedAt`、`brief`、`modelOverride`），JSON 中的 null 语义保持；`model_override` 非法 JSON 或缺列等错误走现有 `CORRUPT_STATE` / 数据库错误路径；随后 `studioDataSchema.parse()` 校验（见 §3）。
- `write(data)` 在一个 `db.transaction` 内清空全部 5 表并按 ordinal 插入当前集合；成功才提交。`StudioEngine.dispatch` 只在事务成功后替换内存快照，失败保持旧状态。
- `load()`：打开 DB（v4→v5）→ 读 / 校验 → 执行 `removeRetiredSkills`（v0.24.0：按 ID 或 slug 删除旧内置 B 站视频策划 / 审稿红线，并从所有 Bot 的 `skillIds` 移除对应引用、递增受影响 Bot 的 `revision` 与 `updatedAt`；未命中不写库，重复加载幂等）→ 幂等补齐内置生成 Skill（`ensureGenerationSkills`）、v0.19.1 内置审稿 Skill（`ensureXhsPublishGuardSkill`）、v0.21.0 内置写作 Skill（`ensureXhsDeepReadSkill`）与 Agent Harness研究员 Bot（`ensureAgentHarnessRole`）→ 内存快照就绪。**没有旧 JSON 读取；没有 v3 及更早的迁移分支。** `ensureXhsPublishGuardSkill` / `ensureXhsDeepReadSkill` 在已有同 ID 或同 slug 的 Skill 时跳过，不覆盖用户修改；它们分别是 `src/host/xhs-publish-guard.ts`（4 文件）与 `src/host/xhs-deep-read.ts`（4 文件 / 26077 字符）的固定内容。`ensureAgentHarnessRole` 在已有同 ID 或同名称的 Bot 时跳过，且只在所需 Skill ID 都存在于库中时补入。seed 为 5 Bot / 6 Skill / 0 creation / 0 conversation / `activeConversationId=null` / 0 pendingAttachments；`builtinSkills` 返回小红书发布合规与限流应对、链接深读 · 小红书图文，`builtinGenerationSkills` 追加 4 个生成 Skill；`builtinRoles` 返回 4 个领域 Bot + Agent Harness研究员（4 个领域 Bot 初始 `skillIds=[]`）。其他历史 Skill 副本（来源核查 / 母稿结构 / 小红书语感 / 小红书图文格式 / X thread 格式 / 封面简报 / 视频分镜）仍不自动删除。
- `StudioEngine.close()`（v0.17.1 保留）：同步、幂等关闭 SQLite，清空内存快照并拒绝关闭后的 `init` / `snapshot` / `artifactFileInfo` / `dispatch`；`src/index.ts` 通过 `ctx.effect(() => () => engine.close())` 注册。

## 3. Zod 边界

1. **HTTP envelope** `server.ts`：`actionRequestSchema` 校验 `{ type: string, payload?: looseObject }`；非法 body / payload 数组 / 字符串 / 缺 type → HTTP 400 `INVALID_ACTION`。缺少 payload 视作 `{}`。附件上传是独立原始流端点 `/attachment/upload`，不经过 JSON envelope 或 `MAX_BODY_BYTES`；`/artifact` 同样不走 JSON。
2. **动作 payload** `studio.ts dispatch`：每个 action 在 `actionPayloadSchemas` 有一个 looseObject schema（25 个，键与 `applyAction` case 一一对应，见 `test/action-schemas.test.ts`）；`safeParse` 失败在 `applyAction` 前抛 `StudioError('操作参数格式不正确：…', 'VALIDATION_ERROR')`，不改状态。loose 保留未知字段给领域层；必填文本、id 存在性、状态机等由 `applyAction` 的业务规则抛错误码。
3. **持久化结构**：`StudioDatabase.read()` 用 `studioDataSchema.parse`；`schemas.ts` 导出各子 schema、`conversationModelOverrideSchema`、`parseStudioData`、`safeParseStudioData`。`studioDataSchema` 校验：数组与 id 唯一；所有 `conversation.botId`（非空）引用真实 Bot；`conversation.sessionId` 非空必须 `botId` 非空且 sessionId 唯一；`modelOverride` 只能是 `{mode:'default'}` 或 `{mode:'custom', model: TextModelSelection}`（无其他键），`model_override` 缺失为 `undefined`；`archivedAt?` / `titleEdited` 等形状；`activeConversationId` 指向存在且未归档的对话（或 null）；`creation.conversationId` 存在且每个对话最多一条 creation；`creation.roleId` 存在；`brief` 等字段形状；`pendingAttachments` 的 conversationId 合法。运行时 `executionCatalog` / `artifacts` 不持久化。
4. **工具参数**：Host 工具的 JSON Schema 声明形状，调用后经 `engine.dispatch` 再走同一套 Zod + 领域校验；schema 文件不负责业务状态。

## 4. StudioEngine 动作表（25 个）

所有状态变更只经 `StudioEngine.dispatch`；`snapshot` 返回独立副本，dispatch 串行。`model.catalog` 只读。

| 组 | 动作 |
|---|---|
| Bot / Skill（9） | `role.save`、`role.delete`、`skill.publish`、`skill.rollback`、`skill.delete`、`skill.agentSave`、`skill.upload`、`skill.compare`、`skill.authoring.start` |
| 对话（9） | `conversation.create`、`conversation.select`、`conversation.bot.set`、`conversation.model.set`、`conversation.chat`、`conversation.rename`、`conversation.archive`、`conversation.restore`、`conversation.delete` |
| 任务 / 附件（6） | `brief.submit`、`creation.execute`、`execution.complete`、`attachment.add`、`attachment.remove`、`attachment.clear` |
| 目录（1） | `model.catalog`（只读） |

### 4.1 对话与任务

- **`conversation.create`**：当前 active 是「无 session、无 creation、无待用附件」的空草稿时复用它（`botId=null`、title「新对话」、`titleEdited=false`），返回 `created:false`；否则新建空 placeholder 并设为 active（`created:true`）。新对话不继承 Bot。
- **`conversation.select`**：已归档拒绝（`INVALID_STATE`）；设为 active，把无归属附件 adopt 给该对话，更新 `lastActiveAt`。
- **`conversation.bot.set`**：只在 `sessionId` 为空且未归档时允许；`botId` 可为 null 或必须指向存在的 Bot；`sessionId` 非空后拒绝「这段对话已经开始，不能再切换 Bot；如需更换 Bot，请新建对话。」。切换到不同 `botId` 时清空 `modelOverride`；重选同一个 Bot 保留覆盖；切换 Bot 不改 Bot 默认。
- **`conversation.model.set`**：仅允许未开始（`sessionId` 为空）、未归档、已有 Bot 的当前草稿。payload 可选 `conversationId`（缺省 = active placeholder）与可选 `model`：字段缺省（或 `undefined`）清空覆盖恢复 Bot 默认；`model: null` 保存 `{mode:'default'}` 显式跟随 DSH 默认；`model: TextModelSelection` 保存 `{mode:'custom', model}`。模型对象按 `textModelSelectionSchema` 校验（provider / model / label / 可选 reasoningEffort / reasoningLabel）。没有 Bot 或 Bot 不存在、对话未找到返回 `NOT_FOUND` / `VALIDATION_ERROR` 对应错误；已开始 / 已归档返回 `INVALID_STATE`（已开始时包含「不能再修改模型」）。只改当前对话的 `modelOverride`，不改 `role.model` 或其他对话；返回 `{ conversationId, modelOverride }`（不返回旧字段别名）。
- **`conversation.chat`**：先校验文本（≤8000 字符）和附件 id；已有 `sessionId` 时若带 `botId` 且与 `conversation.botId` 不符则 `INVALID_STATE`；没有 `botId` 则 `VALIDATION_ERROR`（「请先选择 Bot 再发送消息。」）。`ensureActiveConversation` 可在无 active 时创建。首条消息：用 `StudioEngine.conversationRoute(conversation, role)`（`modelOverride` 优先，否则 Bot 默认）启动 DSH 原生会话（preset / 有效 route / 绑定 stable Skill），如 `botId` 变化清空覆盖，创建唯一 `CreationRecord { conversationId, idea: text, roleId, roleName, attachments: 本次所选用附件 }`，写 `sessionId` / `agentPreset`，若 `!titleEdited && title === '新对话'` 则取 `nextConversationTitle`（空白压缩后前 32 字）。后续消息：`launchConversation({ sessionId })` 恢复同一会话（重新 `syncBotSkills`、按该会话有效 route 选择模型）并 `followup(text, attachments)`。发送的附件从 `pendingAttachments` 移除（只移除属于该对话且被选中的）；首条之后的消息附件进入 DSH 消息，不改 `creation.attachments`。成功后 `updatedAt` / `lastActiveAt` 更新；失败不推进快照。
- **`conversation.rename`**：必填标题；压缩空白并最多 60 字；置 `titleEdited=true`；空 / 缺失 `VALIDATION_ERROR`。
- **`conversation.archive`**：已有 `archivedAt` 幂等返回；若 `creationForConversation` 存在且 `(brief || executedAt) && !completedAt` → `INVALID_STATE`（「这段对话还有待确认的任务书或进行中的创作，处理后再归档。」）。写 `archivedAt`；若它是 active，则按 `lastActiveAt` / `updatedAt` 找最近未归档对话，找不到为 null。`chat.running` 由 UI 另外拦截（Host 不知道非 active 的实时运行态）。
- **`conversation.restore`**：清 `archivedAt`、`updatedAt`；不自动设为 active。
- **`conversation.delete`**：`sessionId` 非空且未归档 → 拒绝（先归档）；否则从 `conversations` 删除该条，删除其 `creations`（含 creation.attachments 元数据），删除属于它的 `pendingAttachments`；若是 active，回退到最近未归档对话 / null。**不删** DSH session / 附件 / briefs / session 目录 / outputs。
- **`brief.submit`**：工具专用，`sessionId` 必填。通过 `conversationBySession` 找对话；未归档且有 creation；若 `executedAt` 已存在 → `INVALID_STATE`（任务书已确认并开始执行，请在同一个对话里继续提出补充要求）。标题最多 120 字、正文最多 16000 字，写 `creation.brief = { title, content, submittedAt }` 并原子写 `<root>/briefs/<creationId>.md`（`# 标题\n\n正文\n`）。
- **`creation.execute`**：页面「开始创作」调用，`creationId` + `title` + `content` 必填。要求对话存在 / 未归档 / `sessionId` 存在 / 未 `executedAt` / Bot 仍在；重写 brief 文件；通过 `conversationRoute(conversation, role)` 解析该对话的模型 route，使用 `launchConversation({ sessionId, role, skills, ... })` 恢复同一会话；`followup` 执行 prompt（`[用户已确认任务书，开始执行]`、brief 文件绝对路径、读后执行、完成与 deliverables 提示）。若恢复失败（`SESSION_RESUME_FAILED`）则用同 Bot 与同一有效 route 新建 session 并把执行 prompt 作为 greeting（`replaced:true`），**仍然**更新 `conversation.sessionId` / `agentPreset`、写 `executedAt`、保留同一 creation；发送失败 / 桥不可用 → `MODEL_UNAVAILABLE` / `MODEL_ERROR`。成功返回 `{ creationId, sessionId, executedAt, replaced }`。执行后 `brief.submit` 与再次 execute 都被拒。**没有单独的重开 / 再次执行动作**。
- **`execution.complete`**：工具专用，`sessionId` 必填；通过 `conversationBySession` 找对话（已归档拒绝：「已归档的对话不能标记完成，请先恢复对话。」）与 creation（必须 `executedAt`，否则 `INVALID_STATE`）；校验可选 `deliverables` 字符串数组（最多 80 项、每项 ≤500 字符）；若已 `completedAt` 幂等返回（不重写）；否则写 `completedAt`，校验 / 写 `deliverables` manifest，返回完成结果。
- **附件**：`attachment.add` 只在 DSH 附件桥可用时；优先按 `uploadId` 调用 `readUpload` 读取并消费流式临时文件，否则走旧 base64 解码（≤20 MB）；文件名截 240 字、mediaType 截 100 字；每个对话待用附件 ≤8、单文件 ≤200 MB；通过 DSH `attachments` 保存（图片 → image block 元数据；其他 → file block），存 `pendingAttachments` 并带当前 `conversationId`。`attachment.remove` 只允许当前对话的附件 id；`attachment.clear` 只清当前对话的待用附件。删除 / 发送不会删除 DSH 附件存储。

### 4.2 归档 / 删除 / Bot 删除保护（Host 必守）

- 有待确认任务书或执行中创作（`(brief || executedAt) && !completedAt`）的对话归档 → `INVALID_STATE`。
- `sessionId` 非空且未归档的对话删除 → `INVALID_STATE`。
- 删除只过滤 `conversations`、`creations`（以 `conversationId`）与 `pendingAttachments`（以 `conversationId`）；不触碰任何磁盘会话 / briefs / 附件。
- `role.delete`：`data.roles.length <= 1` → `INVALID_STATE`（至少保留一个 Bot）；`data.conversations.some(c => c.botId === role.id)`（含已归档）→ `INVALID_STATE`（先在对话列表归档并删除这些对话）。`skill.delete`：仍被任一 `role.skillIds` 绑定 → `INVALID_STATE`。
- `conversation.chat` 不创建第二个 creation：`creationForConversation` 复用已有记录，`creations.conversation_id` 唯一 + Zod 双重保证。

### 4.3 Bot / Skill 规则（沿用）

- `role.save`：名称 ≤60、简介 ≤160、设定 ≤4000；`execution.environmentId` 只接受 `dsh`，否则 `VALIDATION_ERROR`；`agentId` 空为 `null`；`model` 为可选 `TextModelSelection` 或 null；`skillIds` 去重并校验存在；新建追加，修改 `revision += 1`；字段都必填时校验。
- Skill：`skill.agentSave` 只写草稿（作者会话专用）；`skill.upload` 经 `prepareUploadedSkillFolder` 校验后新 slug 直接 stable v1、已有 slug 追加 stable 版本（立即生效，无额外发布）；`skill.publish` 比较草稿与 stable 差异后追加版本 / stable pointer；`skill.rollback` 弹 `stableHistory` 回上一版本；`skill.delete` 有绑定即拒；`skill.authoring.start` 启动 Skill 作者会话；`skill.compare` 用一次性原生会话跑 A/B（DSH 默认模型；可带 DSH 评审），结果不写回。`test/studio.test.ts`、`test/skill-*.test.ts` 覆盖。
- 附件 / 草稿 / 归档 / Skill 草稿与稳定版本不变量逻辑都在 `src/host/studio.ts`。

## 5. 会话、Prompt 与工具（7 个）

- **`src/host/agent-session.ts`**：真实 DSH `agents.create`、`agents.resume`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup`；A/B / 单次运行走 `run`（`create` + `followup` + `whenIdle` + `readEvents`）。`launchConversation` 是新 / 恢复会话的唯一入口；传入的 `model` 是会话有效 route（由 `StudioEngine.conversationRoute(conversation, role)` 解析 `conversation.modelOverride`，缺省回退 Bot `role.model`）：
  - 新会话：`resolvePreset`、`buildBotConversationSystemPrompt`（Bot 设定 + 绑定 stable Skill + 对话 / 任务书 / 执行规则）、`launchNative`（系统 prompt + greeting + 附件）；返回 `resumed:false`。
  - 已有 `sessionId`：取 live / `agents.get` 已有 Agent；若 preset 支持原生 Skill，`syncBotSkills(cwd, call.skills)`；无 handle 则 `agents.resume` 并 `mount` + 系统 prompt 重新装配；按会话有效 route 尽力 `agent.model.select(route)`；返回 `resumed:true`。恢复失败抛 `AgentSessionError('SESSION_RESUME_FAILED')`（`creation.execute` / `conversation.chat` 可据此用新会话接续，保留 creation / 标题与有效 route）。
  - 所有发给 DSH 的 user message 都带 `source.kind = 'creator-studio'`；只有普通原生用户的直接输入是 `'user'`。
- **Prompt**（`src/host/session-prompt.ts`）：`buildBotConversationSystemPrompt`——Bot 身份、绑定 Skill（原生时只给 slug 列表与 `skill` 工具加载指引）、普通聊天不建任务书、信息够才 `creator_studio_brief_save` 保存、用户确认前不得执行 / 写最终稿、确认后 Host 会发 `[用户已确认任务书，开始执行]`、执行阶段必须产出成稿并自检后调用完成工具、完成后仍可在同会话继续修改；`buildBotExecutionPrompt`——确认标记 + brief 文件绝对路径 + 「完整读完、按任务书执行、不自写任务书、不重跑确认」+ deliverables 要求；`buildSkillAuthoringPrompt` / `buildSkillAuthoringSystemPrompt`。Promptfoo 6 golden 锁定关键条款。**没有主 Bot prompt / 主控工具说明 / MemOS 记忆管理指令。**
- **工具注册**：`src/index.ts` 的 `createCreatorStudioTools` 返回恰好 7 个：`createSkillSaveTool`、`createBriefSaveTool`、`createExecutionCompleteTool`、`...createMediaTools`（image / video / audio / 3d）。插件 root 不调用 `tools.register`；`registerCreatorStudioTools` 只在 `isCreatorStudioAgent`（`creator-studio-` 前缀且 `cwd === <root>/sessions/<sessionId>`）的 Agent 上注册；`agent/created` 与 `onAgent`（新建 / 恢复 / 复用已有 Agent）幂等补注册，`agent/disposed` 与卸载释放。`test/host-plugin.test.ts` / `test/agent-tools.test.ts` / `test/design-contract.test.ts` 锁定。
- **写回工具**：`brief-tool.ts` 调 `brief.submit`；`execution-tool.ts` 调 `execution.complete`（校验 `deliverables` 形状并按 Host 规则登记）；`skill-tool.ts` 调 `skill.agentSave`。工具用 JSON Schema 声明参数，schema 失败返回中文错误；工具不直接写数据库。
- **原生 Skill 同步**（`src/host/skill-mount.ts`）：`syncBotSkills(cwd, skills)` 对 Bot 绑定的 stable Skill 计算 signature（slug + 相对路径 + 文件内容排序哈希）；读 `<cwd>/.creator-studio/skills.json` 的 `{ version:1, signature, slugs }`；signature 相同直接 no-op；不同则清理旧 manifest 的 slugs 与本次改变涉及的目录、把 `stableSkillFiles` 写入 `<cwd>/.dsh/skills/<slug>/`（文件路径校验、拒绝越界 / 二进制风险），最后写新 manifest。空技能集合也会清旧目录。若 cwd 不是该 session 目录则返回 null 不写。preset 不支持 DSH 原生 Skill 时 `buildBotConversationSystemPrompt` 直接内联 stable 全文（`nativeSkills:false`），不挂载。只使用 `role.skillIds` 的 stable 版本（`stableSkillFiles`），不注入未绑定生成 Skill。
- **媒体工具**（`src/host/media-tools.ts`）：`creator_studio_image_generate` / `..._video_generate` / `..._audio_generate` / `..._3d_generate`；模型与 Ark key 从 DSH 模型目录 / DSH credentials 解析；产物写会话 cwd 的 `outputs/`。视频 / 3D 走官方异步任务；失败给出中文错误。不写 Studio DB。
- **`src/host/artifacts.ts`**：`deliverables` manifest 在 `<sessionDir>/.creator-studio/deliverables.json`；路径规范化（仅清洁相对 POSIX 路径、≤500 字）、realpath 校验必须在 session 目录内；最多 80 项；分类 `image / markdown / text / other`；没有 manifest 才从 `images/` / `outputs/` / `exports/` / `deliverables/` 限深 3 的已知目录整理（`source: 'discovered'`），有 manifest（含空数组）则权威。`StudioEngine.view()` 只为**未归档且 executed + completed** 的 creation 生成运行时 `artifacts`；`artifactFileInfo` + `server.ts` 的 `/artifact` 以流式响应读取字节（单文件上限 2 GB）；远端 `RemoteDshClient.artifact` 返回流式 Response，Host 控制层 pipe 透传、不整包缓冲；不提供通用文件浏览器。

## 6. 客户端

- **`src/client/pages-create.tsx`**：`CreatePage` 及其领域组件。
  - `useConversation(chatAccess, sessionId)` 订阅 DSH 原生会话消息 / 运行态 / 加载更多（`loadingOlder`）；`chatMessages`（`src/client/chat-messages.ts`）投影可见消息与附件，过滤 `creator-studio` 内部 source / 系统 source（确认与执行 prompt 不显示为用户消息）与畸形事件；运行状态来自 `session.running`。
  - `usePendingQuestion` 读 `dshClient.uiSession.pendingInteractions` 中当前 `sessionId` 的 `kind === 'question'`，`BotQuestionDialog` 用 `Modal` 呈现并由 `PendingQuestion.answer({ answers })` 回传。
  - 顶部：`.cs-createTitleRow` 内小号 `创作` 眉题 + H1 `.cs-createTitle`；标题来源 `titleEdited ? conversation.title : brief.title || conversationDisplayTitle(conversation.title)`（首条 URL 标题退为「链接 · 域名」，空标题「新对话」）。右侧 `新对话`、有任务时出现的 `任务` 入口（`aria-label` 含阶段与交付数、`aria-haspopup="dialog"` / `aria-expanded`）、`对话` / `在 DSH 中打开`。
  - 标题下 `.cs-createContext`：必选 `Select`（`aria-label="选择 Bot"`，`sessionId` 后 disabled + title 锁定）；`模型` + `ConversationModelPicker`（`.cs-composerModelMenu` 向下打开）；`Skill` + `<details class="cs-contextSkillDetails"><summary class="cs-contextSkillSummary">` 摘要（`Skill N 个` /「未绑定」）+ `.cs-contextSkillPanel` 名称 / 简短说明列表。没有 active Bot 时模型与 Skill 不渲染；未选 Bot 时 composer 内提示「请先选择 Bot，再开始对话。」。
  - composer：只有 `TextArea`（`aria-label="给 Bot 发消息"`，`resize:none`，空态 `.cs-chatComposer--start`）、回形针 + `FileInput`、有内容 / 错误才渲染的 `clear` 与发送；`onPaste` 抽文件；`clear` 清文本 / 待用附件 / 错误。`onSubmit={sendMessage}` 全页只有这一个。
  - 任务与交付：主对话不再渲染 `ConversationTaskPanel`；`taskEntry` / `stageOf` 决定顶栏「任务」按钮的可见性与 `aria-label` / 阶段 / 交付数（`artifactIndex[taskId]` 长度）。点击后 `taskDrawerOpen` 渲染 `Drawer title="任务与交付"`，内含 `ConversationTaskPanel` / `ConversationTaskCard`（`aria-label="当前任务与交付"`，始终 `showTitle`），`当前任务` + `Badge` + `任务书` 按钮 / `审阅并开始`；完成后 `.cs-deliverablesToggle` 默认收起、展开 `.cs-deliverablesBody` 限高滚动；`TaskBriefPreviewModal`、`BriefReview`（`Modal title="审阅任务书"`；`creation.execute`）、`ArtifactPreviewModal`（`/artifact`；`ButtonLink` 下载 / `Button` 关闭）不变。活动对话切换 / 任务消失时关闭 Drawer；`showChatLog` / `chatIsEmpty` 只看消息 / 运行 / 错误态，不再用 tasks 维持主 log。
  - 对话 Drawer：`Drawer title="对话"`，`SegmentedControl ariaLabel="对话状态"`，`conversation.create / select / rename / archive / restore / delete`，inline 重命名表单、`ConfirmDialog`「删除这段对话？」（`busy` 锁、确认「删除对话」），footer MemOS Viewer 外链；没有旧工作台分区。
  - 任务与交付 Drawer：`Drawer title="任务与交付"`，只承载 `ConversationTaskPanel`；任务书预览 / 审阅与交付文件预览 Modal 可叠在 Drawer 上，关闭后回到 Drawer；主对话不再有常驻任务条。
  - 归档禁用看 `activeWork`（creation 未完成且有 brief / executedAt）与 `isCurrent && chat.running`；图标按钮带含标题的 `aria-label` 与 `title`；错误走 `runAction` toast（`InlineError` 用于就地校验，如未选 Bot / 附件）。
- **`src/client/composer-model-picker.tsx`**（v0.20.0 新增，v0.22.0 移入标题下上下文条）：`createConversationModelPicker` 生成的 `ConversationModelPicker` 接收 `conversation` / `role` / `runAction` / `busy`；本地 `effectiveModel` 按 `conversation.modelOverride` 优先、否则 `role.model` 展示有效 route 与模型 / 推理等级菜单。菜单是无 Radix 的受控 `div`（`role="menu"`、`aria-haspopup` / `aria-expanded`；Escape 返回上层或关闭、ArrowUp / ArrowDown 在菜单项间移动、点击外部关闭），根面板 → 模型面板 / 推理等级面板 → 返回根面板；打开菜单时自行 `runAction('model.catalog')` 拉取目录，失败 / 空 / 加载中分别显示，失败可「重试」。动作 `conversation.model.set` 由 `runAction` 发送，成功后关闭并 toast；saving / busy / 已开始均禁用。加载中 / 空目录 / 当前配置不在目录显示明确提示；开始时锁定并 disabled。v0.22.0 只在 CSS 中把菜单改为向下展开，组件逻辑与文案不变。
- **`src/client/pages-studio.tsx`**：Bot 列表 / `RoleEditorModal`（名称 / 简介 / 设定 / Agent / 默认模型服务 / 模型 / 推理等级 / Skill 多选）；Skill 库搜索 / 分类筛选、只读文件树 / 文件预览、上传 / 创建 / 和 Agent 迭代 / 发布 / 回滚 / 删除、`SkillCompareModal`（A/B 文件差异 + 运行对比）。模型目录只从 `model.catalog` 取值；Skill A/B 用 DSH 默认。
- **`src/client/ui-kit.tsx` / `styles.ts`**：UI kit 唯一来源（`Button` / `ButtonLink` / `IconButton` / `Card` / `Badge` / `Field` / `TextInput` / `TextArea` / `Select` / `MultiSelect` / `FileInput` / `SegmentedControl` / `Notice` / `InlineError` / `InlineLoading` / `ErrorBoundary` / `EmptyState` / `SectionHeader` / `Modal` / `Drawer` / `Markdown` / `ConfirmDialog` / `Switch` / `RoleAvatar` / `Spinner` / `Icon` / `Chip` / `PageHeading` / `FieldGroup` / `FormGrid`）。`Modal` / `Drawer` 为 Radix Dialog、`ConfirmDialog` 为 AlertDialog、`Switch` 为 Radix Switch；`Select` 保持原生。v0.19 新增 `.cs-botPicker` / `.cs-botSelect` / `.cs-botSelect--missing` / `.cs-botPrompt` 与对话 Drawer 相关类；v0.20.0 新增 `.cs-composerModel*` / `.cs-composerSkill*`；v0.22.0 新增 `.cs-createTitleRow` / `.cs-createEyebrow` / `.cs-createContext` / `.cs-context*` / `.cs-chatMsg--continued` / `.cs-taskHeading` / `.cs-taskControls` / `.cs-deliverablesToggle` / `.cs-deliverablesBody`，保留 `--cs-chat-rail: 960px`、`--cs-chat-scrollbar: 15px` 会话轨与宽度补偿。
- **`src/client/factory.tsx`**：统一应用壳、四项导航（创作 / Bot / Skill / 远端）、`chatAccess.retainSession`（等待会话列表 → `sessions.retain`）、快照 action 的 `enqueueTask` 队列 / toast / 忙碌锁、本地草稿 map（受控 draftController 跨页面保留）、`RemoteControlStore` / `RemoteSessionStore` 注入、工作位置选择、`onOpenSession`（`在 DSH 中打开`）与运行时 `refreshSnapshot`；本地 snapshot 失败时仍渲染导航、工作位置与远端配置。无旧 `MainPage` / `pages-main` 引用、无顶部入口切换条。
- **`src/client/markdown.ts`**：无依赖安全 Markdown parser（typed AST + `safeMarkdownUrl`）；只允许显式 `http(s)` / `mailto`，原始 HTML 不注入，图片只转链接。`ui-kit.tsx` 的 `Markdown` 用 React 元素渲染。
- **`src/client/artifacts.ts`**：`artifactUrl(creationId, path, download?)` 构造同源 `/creator-studio/api/artifact?creationId=…&path=…[&download=1]`，编码中文 / 嵌套路径。

## 7. 统一创作入口、Radix 与长期记忆 UI

- **创作页是唯一对话入口**：没有主 Bot 页面 / 导航；没有 `pages-main.tsx`、`main-tools.ts`、`main-chat.ts`；history 旧编译产物中若残留名字不算当前实现（设计契约测试断言这三个文件不存在）。`docs/MAIN-BOT.md` / `docs/MULTI-TASK.md` 已删除。
- **Radix 原语**：`radix-ui@1.9.1`；Modal、Drawer、ConfirmDialog、Switch 与页面共用宿主 React；Radix Dialog / AlertDialog 负责 role、aria-modal、焦点圈定 / 归还、Esc / 遮罩关闭；`busy` 时阻断关闭。`Select` 明确保持原生（含 composer Bot 选择器）。不要写回自绘 focus trap / 自定义 Switch。
- **长期记忆**：归官方 MemOS 本地插件；Studio 无自研 store / action / tool / UI。对话 Drawer footer 只有「长期记忆」+ MemOS Viewer 外链。雕龙阁内部会话以 `source.kind = 'creator-studio'` 发送，不被当作原生直接用户输入自动处理。不要声称 Studio 写入 / 删除 MemOS 记忆，也不要恢复旧记忆 UI。
- **`locale/*.json` / `docs/DETAIL*.md`**：插件详情元数据；`meta.detail` 指向真实存在的一行图片 Markdown（`docs/DETAIL.md` / `DETAIL.zh.md` + `docs/preview.svg`）；`test/plugin-detail.test.ts` 守护。v0.19 描述写 Bot 直聊，不写主 Bot / 子 Bot / 平台 / 0.18.1。

## 8. Promptfoo 离线 golden 与 CI

- `promptfoo@0.120.0`，`pnpm eval:promptfoo` 用程序化 `evaluate()` + 确定性 provider；v0.19 是 **6 cases / 44 assertions**，无网络 / 无付费模型调用；已纳入 `pnpm verify` 与 CI。
- 6 个 golden：直聊 Bot 会话 7 工具面与系统提示（没有主 Bot 编排 / 确认 / 记忆工具）；不声称自研记忆写入 / 删除，引导 MemOS Viewer；统一 Bot 对话 prompt 核心约束（同会话、确认前不执行）；确认后的执行 prompt（引用 brief、自检完成、登记实际交付物）；Skill 创作 prompt 标准与保存约束；未选 Bot 被拒 + 首条创建会话 / 任务 + 确认 / 执行 / 完成始终同一条会话。
- 改 Bot 会话 prompt / 执行 prompt / 工具面 / 生命周期时同步 `evals/promptfoo/golden.json`、`oracle.ts` 与断言；普通 CI 不调付费模型。

## 9. 数据目录与运行时

- `<studioRoot>/studio.db`：SQLite v5（5 表 + `conversations.model_override`，可从 v4 自动无损迁移）；`<studioRoot>/briefs/<creationId>.md`：任务书 Markdown（`brief.submit` 与 `creation.execute` 写，`# 标题\n\n正文`）。
- `<studioRoot>/sessions/<session-id>/`：原生会话 cwd；`<cwd>/.dsh/skills/<slug>/`：原生 Skill 挂载目录（`syncBotSkills`）；`<cwd>/.creator-studio/skills.json`：Skill 同步 manifest；`<cwd>/.creator-studio/deliverables.json`：交付清单；媒体产物在 `outputs/`。这些都不在 Studio DB 里。
- DSH attachments：二进制由 DSH 原生存储；Studio 只保存元数据与引用。删除 / 清空 / 移除附件不删除 DSH 存储。
- 长期记忆：`~/.dsh/memos-plugin/`、`~/.dsh/memos-plugin/data/memos.db` 与 Viewer `http://127.0.0.1:18801` 属 MemOS 官方插件；雕龙阁不读写其表。
- 旧 `studio.json`、`memory.json`、旧 DB（v3 / v2 / v1）、旧 `briefs/` / `sessions/` 不在运行时路径中，不读取 / 不迁移；v4 是唯一会自动迁移的旧库版本，备份后重建才可用 v0.20.0。

## 10. 测试与命令

```bash
pnpm verify              # typecheck + build + coverage + promptfoo + bench
pnpm test                # vitest
pnpm test:coverage       # 门槛 lines≥98 / functions≥95 / statements≥95 / branches≥90
pnpm design:check        # test/design-contract.test.ts（v0.21 静态契约）
pnpm eval:promptfoo      # 6 离线 golden / 44 assertions
pnpm bench               # 本地性能预算（8 个操作）
pnpm build               # dist/index.js + dist/client.js
```

当前实测见 [docs/TESTING.md](TESTING.md)：**42 test files / 383 tests 全部通过**（2026-12-27 发布前最终全量，含 `test/design-contract.test.ts` 7/7；新增 `test/removed-builtin-skills.test.ts` 2 用例；既有种子 / 绑定测试同步 5 Bot / 6 Skill）；statements 96.94% / branches 90.35% / functions 98.34% / lines 98.74%；Promptfoo 6/6（44 assertions）；bench 8 个操作通过；typecheck / build 通过。v0.21.0 的真实窗口、live 清理与官方包证据见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0210-manifest.json](screenshots/v0210-manifest.json)；v0.24.0 的当前验收见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；v0.23.0 及更早证据为历史；不降低 `vitest.config.ts` 阈值。

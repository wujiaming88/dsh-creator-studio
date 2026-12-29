# v0.27.17 远端验收映射与实机证据

> **v0.27.17 任务与交付抽屉布局**：共享任务抽屉中的任务卡去外框，头部显示「当前任务」、阶段徽标与任务书 / 审阅操作，标题移至下一行；远端终止 / 外部任务提示与「放弃本次创作」改由 Drawer footer 固定在底部，无内容时不渲染空 footer。未在真实 DSH 窗口重载 / 截图；任务层级、底部放弃入口、空 footer 与交付区由 jsdom 测试覆盖。详见 [TESTING.md](TESTING.md) 的 v0.27.17 段。
>
> **v0.27.16 远端配置页 UX 重构**：`RemoteConfigPage` 改为双栏工作区：左侧主机栏合并已保存主机与 SSH 配置发现（当前主机高亮、切换确认、移除、发现添加 / 重新读取）；右侧当前主机卡显示主机名 / 模式与阶段徽标、状态摘要、按阶段主操作、后台准备进度与折叠技术信息；就绪后通过「模型 / Bot 副本」标签切换，不再纵向堆叠。移除页面说明、重复提示与重复同步 / 更新入口；保留确认弹窗的安全说明与必要错误提示。未在真实 DSH 窗口重载 / 截图；主机列表、标签切换、紧凑模型 / Bot 行、准备进度与跨页行为由 jsdom / 外壳测试覆盖。发布：PR [#113](https://github.com/wujiaming88/dsh-creator-studio/pull/113)，merge `0937fa6a3d71b8640e54fdb5ff9d04b2c30b917f`，tag `v0.27.16`，官方 tarball SHA-256 `0c8ae5f6b6008981a780e6b714204b557dfac7152c72a09d299e6f53536d203d`，desktop profile 已正式安装（plugin `0.27.16`，dist 哈希 `4518b918…` / `190ed274…` / `cbdc1a53…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.16 段。
>
> **v0.27.15 环境准备后台任务与步骤进度**：`RemoteControlStore.startPrepareConnect()` 在共享 store 中执行 `prepare → start → connect`，确认后关闭弹窗并允许切换侧栏页面；Host `GET /prepare/progress` 返回 `RemoteServiceManager.prepare()` 的 verify / node / upload / install 阶段状态，客户端轮询并补充 start / connect 步骤，在远端配置页展示 6 步进度、跳过 / 失败步骤与重试。未对真实远端执行准备 / 启动（会修改远端专用目录并启动服务），未在真实 DSH 窗口重载 / 截图；阶段事件、失败定位、跨页面后台任务与完成 / 失败提示由自动化覆盖。发布：PR [#111](https://github.com/wujiaming88/dsh-creator-studio/pull/111)，merge `adbc5529f4dfb89cc048f6cc6ced6e8d3d6d11aa`，tag `v0.27.15`，官方 tarball SHA-256 `2d2c756625359e8ebc09ba2837e88ccb335e7a3e9379eda547563ad982b00b40`，desktop profile 已正式安装（plugin `0.27.15`，dist 哈希 `4518b918…` / `d5bcd7e3…` / `6341b1d7…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.15 段。
>
> **v0.27.14 立即追加消息保持可见**：DSH `agent.steer` 将队列条目移入 next-step inbox（`sessionState.queue` 中 `placement:'steering'`），当前 step 领取前尚无 durable `user/message`。`RemoteChatWindow` 单独投影 `steering` 条目；聊天流把它们作为待确认用户气泡显示（含附件），durable `user/message` 到达后按 id 去重；`steering` 不计入队列 Dock 数量。依据 DSH `agent.steer` / `session/state` 源码语义与 jsdom 测试覆盖；未对真实远端执行立即追加（会修改用户会话），未在真实 DSH 窗口重载 / 截图。发布：PR [#109](https://github.com/wujiaming88/dsh-creator-studio/pull/109)，merge `1bc94cd2c49fd51088448ff5598b8ec36de9b2a1`，tag `v0.27.14`，官方 tarball SHA-256 `286c8d44f0e8a323746683b32fa0cdff6738611f2926a07840609fb3d71504f4`，desktop profile 已正式安装（plugin `0.27.14`，dist 哈希 `607da1da…` / `f4183195…` / `869565b4…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.14 段。
>
> **v0.27.13 远端待发送队列 Dock**：`RemoteChatWindow` 从 `sessionState` 与 follow 状态帧投影 `queued` 条目（文本 / 附件摘要）；composer 上方可见 Dock 逐条展示内容并提供「立即追加」（steer）、单条「移除」与整队「清空队列」。Host `POST /session/queue` → `updateQueue()` 先以 fresh snapshot 校验归属 / 终止 / 归档，再调用 DSH `session/updateQueue`，映射 `QUEUE_ITEM_NOT_FOUND` / `STEER_UNAVAILABLE`。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读核对：运行中会话 `rawQueue:1` 投影为 `queued:1`（文本内容可用、无附件）；用不存在的随机 itemId 调用 `updateQueue` 返回 `QUEUE_ITEM_NOT_FOUND`，未修改真实队列；未发送业务动作、未重启 / 升级远端（PID 117841 未变）。功能由 jsdom 测试覆盖，未在真实窗口执行立即追加 / 移除（会修改用户队列）。发布：PR [#107](https://github.com/wujiaming88/dsh-creator-studio/pull/107)，merge `751e218930e944d2dd046715a7adc6ce0df0ae4d`，tag `v0.27.13`，官方 tarball SHA-256 `7259b58ba455fa1420a49f5edc9645f5ed1986cdab6a5c47eac5182ba2256835`，desktop profile 已正式安装（plugin `0.27.13`，dist 哈希 `607da1da…` / `756e4386…` / `52516155…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.13 段。
>
> **v0.27.12 远端会话首屏加载优化**：`LocalRemoteController.owned()` 对只读 `sessionState` / `readSession` / `follow` 复用最近确认的 `view.runtime` 快照校验归属与终止状态（未知会话回退远端快照，写操作始终刷新）；`RemoteCreatePage` 首屏只读取最近 5 条消息，更早历史按 15 条消息分页，缓存窗口 `historyLoaded` 时重挂载不再读取历史，窗口快照按 seq 合并。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读对比：优化前 follow 首帧约 0.9s、并发全量 `readSession` 约 1.0s / 7.7MB；优化后首屏读取 5 条消息约 **0.25s**（39 条记录 / 205KB）、follow 首帧约 **0.18–0.37s**、`sessionState` 约 0.25s；缓存命中后 follow 窗口合并保留完整 463 条历史与 `hasMore:false`。未发送业务动作、未重启 / 升级远端（PID 117841 未变）。发布：PR [#105](https://github.com/wujiaming88/dsh-creator-studio/pull/105)，merge `92671842b6234d2a0afcf0bef7b7d668b9a38ec4`，tag `v0.27.12`，官方 tarball SHA-256 `2a80ff434a1a030274b4583f507d9a06e8ca1153627f9e61e01fad71578caf17`，desktop profile 已正式安装（plugin `0.27.12`，dist 哈希 `1fc7793d…` / `5ac022de…` / `bd686ab8…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.12 段。
>
> **v0.27.11 远端切换页面不误报空会话**：`RemoteSessionStore` 按 `conversationId:sessionId` 缓存 `RemoteChatWindow`，切换侧栏页面后复用已加载消息；`RemoteChatWindow.historyLoaded` 只在 follow snapshot / `readSession` 返回后置 true，初始历史未返回前保持「正在读取对话…」，确认历史为空后才显示空会话提示。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读核对：某条有历史的会话返回 463 条记录；并发读取时 `sessionState` 472.7ms、`readSession` 982.8ms，历史晚约 0.5s 返回；窗口初始 `historyLoaded=false` / 0 条记录，合并历史后 463 条，store 再次取到同一窗口。未发送业务动作、未重启 / 升级远端（PID 117841 未变）。行为由 jsdom 测试覆盖。发布：PR [#103](https://github.com/wujiaming88/dsh-creator-studio/pull/103)，merge `33ad6c8a3dbdf004e4acf023de7f9914c25a40c0`，tag `v0.27.11`，官方 tarball SHA-256 `514098778bb4d53d857edf05e7109b862ad75b63dba5191281eee973152db401`，desktop profile 已正式安装（plugin `0.27.11`，dist 哈希 `ca2167c0…` / `6aec2b18…` / `12e340d8…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.11 段。
>
> **v0.27.10 远端自动重连保留缓存工作区**：`connecting` / `disconnected` 且已有缓存快照时，`RemoteCreatePage` 继续渲染工作区与当前会话，composer 上方显示内联重连提示；`RemoteChatWindow` 只在会话 / 对话变化时重建，`ready → connecting → ready` 保留已加载消息；鉴权 / 版本 / 更新 / 错误状态仍走全屏门禁。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读核对：临时状态副本 `connect()` 13.07s、断开后 `status().phase='disconnected'` 且保留 runtime（2 个会话）、用该 runtime 预填 store 可立即得到快照，再次 `connect()` 12.62s 恢复 `ready` 且 runtime 稳定；未发送业务动作、未重启 / 升级远端（PID 117841 未变）。重连保留缓存与消息保持由 jsdom 测试覆盖。发布：PR [#100](https://github.com/wujiaming88/dsh-creator-studio/pull/100)，merge `68f166a7ec1b36aa197f831ca2f7747c67978873`，tag `v0.27.10`，官方 tarball SHA-256 `487fa45c519573dc0cc62469d921cb33b70c61c1d7d6c68640fd89f8d8406be9`，desktop profile 已正式安装（plugin `0.27.10`，dist 哈希 `ca2167c0…` / `6709e04a…` / `1527b4c1…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.10 段。
>
> **v0.27.9 重新进入远端工作区免全屏加载**：Host status 已包含上次确认的 `runtime` 快照；factory 用它预填新的 `RemoteSessionStore`，`RemoteCreatePage` 从快照初始化当前会话与 loading，首帧直接渲染，后台再请求最新快照。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读核对：连续两次 Host status 的 `runtime` 稳定存在；用该 runtime 预填 store 无需网络、耗时 **0.5ms**，含 2 个会话（activeConversationId 为空时回退最近会话）。未发送业务动作、未重启 / 升级远端。重入行为由 jsdom 测试覆盖。发布：PR [#98](https://github.com/wujiaming88/dsh-creator-studio/pull/98)，merge `b8ef217111da581c98ab837d15c890758c8af7f8`，tag `v0.27.9`，官方 tarball SHA-256 `bcf9d67cd5a26749aae9a1f5a1b6b0abd9e2f0d4c1218e6dc7de27e9d0da6f3c`，desktop profile 已正式安装（plugin `0.27.9`，dist 哈希 `ca2167c0…` / `48081ff5…` / `2dd8df63…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.9 段。
>
> **v0.27.8 composer 会话状态感知与操作入口**：远端创作页从 `sessionState` 与 follow 状态帧读取 `running` / `queue`；空闲且队列为空时不再显示停止与清空队列。运行中空草稿时主按钮变为圆形停止图标；有草稿时停止为紧凑图标；队列非空时显示带数量徽标的队列图标。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读核对当前会话 `running:false, active:true, queue:0, pendingInput:0`，与用户截图的空闲场景一致；未发送业务动作、未重启 / 升级远端。运行 / 队列态切换由 jsdom 测试覆盖。发布：PR [#96](https://github.com/wujiaming88/dsh-creator-studio/pull/96)，merge `18af3228807ca0c2300002391f8e26a1f9174c25`，tag `v0.27.8`，官方 tarball SHA-256 `fac6cb9c7538f3d37ad22a6955648bca9db9ba10752775444ec4874469bd9035`，desktop profile 已正式安装（plugin `0.27.8`，dist 哈希 `ca2167c0…` / `15db504a…` / `4d7ae7f6…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.8 段。
>
> **v0.27.7 自动连接与不断连观察**：应用启动恢复 / 选择主机 / 进入远端时自动连接，每轮最多 3 次（1.5s / 4s 退避），失败后暂停并由 `online` / `focus` / 页面可见 / 30s 探测自动恢复；切页不调用 connect，Host 无观察者也会后台重连。真实 `devbox_sg` / `remote-primary`（v0.27.4）只读验证：主动断开本地 mux 后，存在 events / follow 观察者时 1.388s 恢复 `reconnecting → ready`，follow 继续收到 766,708B snapshot；无观察者时 2.011s 后台恢复；远端会话始终 `running:false, active:true`，未发送动作、未重启 / 升级远端。远端运行时保持 `0.27.4`。发布：PR [#94](https://github.com/wujiaming88/dsh-creator-studio/pull/94)，merge `90d9c782ad9b01009d7113bfcb178345a7511d80`，tag `v0.27.7`，官方 tarball SHA-256 `56891f221999de068ecd692df20c4e25e823a3a693da91026006ef9913767638`，desktop profile 已正式安装（plugin `0.27.7`，dist 哈希 `ca2167c0…` / `88a95ea2…` / `5e5cd921…` 与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.7 段。
>
> **v0.27.6 根治超大 follow 快照断开**：真实 `devbox_sg` / `remote-primary`（v0.27.4）会话 JSONL 解压 7.29MB，无窗口 follow 快照约 7.33MB，超过本地 ws maxPayload 4MB；探针直接捕获 `WS_ERR_UNSUPPORTED_MESSAGE_LENGTH`。修复后 follow 使用 `maxMessages:15` + `turnWindow:{minMessages:5,minTurns:1}`，同一会话探针快照 974,042B，持续 60 秒稳定无重连。远端运行时保持 `0.27.4`，无需升级。发布：PR [#92](https://github.com/wujiaming88/dsh-creator-studio/pull/92)，merge `ef1edc05ed1fa76286f8a0e50f56df0c225c8207`，tag `v0.27.6`，官方 tarball SHA-256 `1e1e9aaf13397e07729fcfaecb333dde397837b3dae9d0969b108196dec8525e`，desktop profile 已正式安装（plugin `0.27.6`，dist 哈希与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.6 段。
>
> **v0.27.5 远端实时观察自动重连**：在真实 `devbox_sg` / `remote-primary`（v0.27.4）上以 7 秒事件循环阻塞复现 mux 心跳超时：观察流收到 `disconnected` 后，Host 复用现有隧道与凭据约 1.4 秒恢复 `events`（`ready`）；重连前后远端会话仍 `running:true`，未重发输入。远端运行时版本保持 `0.27.4`，无需再次升级。发布：PR [#90](https://github.com/wujiaming88/dsh-creator-studio/pull/90)，merge `b79234432da56263f31f3b9c875c1223176c96de`，tag `v0.27.5`，官方 tarball SHA-256 `2f0d638480eef2cfea5a1c74ba73ac7d3aa6b0600804e07ffa6b88322a90105a`，desktop profile 已正式安装（plugin `0.27.5`，dist 哈希与 tag 一致；远端运行时仍为 `0.27.4`）。详见 [TESTING.md](TESTING.md) 的 v0.27.5 段。
>
> **v0.27.4 修复冷会话阻塞远端升级**：运行时 `activeWork` 不再把无 Native Agent 的冷历史绑定判为未知；旧运行时由本地 `probeActiveWork()` 与停服前 `IDLE_CHECK` 只读检查控制表（绑定 / 发件箱 / 媒体回执 / 终止请求）并查询 DSH `session/state`，确认全部空闲后才允许更新。真实 `devbox_sg` 的 `remote-primary`（v0.27.2）只读验证：旧能力返回 `activeWork:null`，DSH 会话 `running:false`、`active:false`、`queue:null`、`pendingInput:[]`，发件箱 `admitted`，无终止请求 / 媒体回执，新 `probeActiveWork()` 返回 `false`；未替用户执行真实升级。发布：PR [#88](https://github.com/wujiaming88/dsh-creator-studio/pull/88)，merge `b922425bf974e698304fc56849ab4b2c72645d83`，tag `v0.27.4`，官方 tarball SHA-256 `141a4760996ad06e3e6cc1a3cd16e04ace3a370209985d7b11e3948d7cd06487`，desktop profile 已正式安装（dist 哈希与 tag 一致）。详见 [TESTING.md](TESTING.md) 的 v0.27.4 段。
>
> **v0.27.3 远端模型配置完善**：远端模型目录解析兼容 DSH `groups` / `routableProviders`，新增默认模型可用性说明与 owner-only `/model-default`（本地 `/model-default`）显式设置；`/model-sync` 支持 `includeCredential:false`。远端配置页「远端模型」卡片与同步弹窗重做；发送前校验不再无条件放行不可用的 DSH 默认模型。远端运行时版本提升到 `0.27.3`，升级后需在「远端」配置页执行「更新并连接」。真窗验证：官方 DSH Web 0.4.0-rc.1、隔离 profile、合成本机模型服务 / 合成凭据、`devbox_sg` 隔离根 `verify-v0273`；实际验证卡片、同步 `ark` 与合成凭据、关闭凭据开关同步 `Ark Agent Plan`、默认模型不可用提示与通过确认弹窗设为 `ark / deepseek-v4-1-flash-261214`，并以远端 DSH 官方 RPC 核对 `agent-default-model` 与 `models/catalog.default`。候选 / 官方包截图与逐图哈希见 [v0273-manifest.json](screenshots/v0273-manifest.json)；发布：PR [#86](https://github.com/wujiaming88/dsh-creator-studio/pull/86)，merge `7762a5b1e636e8a3a800a032b9b4a9956ae09f8d`，tag `v0.27.3`，官方 tarball SHA-256 `1e6fc4787f972025885a227c8f67d2236c5e5dcae6668b3c4b260933eaa7d551`，desktop profile 已正式安装（dist 哈希与 tag 一致）。用户真实远端 `remote-primary` 未升级；升级后即可使用新默认模型设置。详见 [TESTING.md](TESTING.md) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 的 v0.27.3 段。
>
> **v0.27.2 补丁**：修复远端会话「有 session 但无消息/无状态」与重进找不到会话的问题：follow + `readSession` 回填消息，`turn/end` 错误投影为中文模型配置说明，空会话显示可重试提示；工作位置记住 local / remote 并自动回到远端最新对话；发送前校验远端模型目录，模型提供方不可用时以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝且不创建会话/创作、不投递输入。远端模型与凭据仍不自动复制；但远端配置页「远端模型」区可通过「同步本机模型…」把所选本机 DSH 模型服务配置与凭据显式同步到远端 DSH，无需登录远端（凭据不回显，只同步所选服务）。远端运行时版本随包提升到 `0.27.2`，升级后需在「远端」配置页执行「更新并连接」。发布时 `devbox_sg` 仍为 `0.27.1`；已通过远端 DSH 官方 RPC 验证 `settings/update` 写入 provider 后 `models/catalog` 立即刷新（临时 provider 已清理，未写入真实模型凭据），真实桌面窗口的远端升级与本机模型同步待解锁后执行。
>
> **v0.27.1 补丁**：已选 Bot 空态整理只改共享 `CreateWorkspace` 的展示层（去掉眉题与漂浮提示、统一左对齐、quiet「更换 Bot」与任务书说明收敛），本地与远端创作页同时生效；不改远端协议、控制表或数据。远端运行时版本常量随包提升到 `0.27.1`，升级后需在「远端」配置页执行「更新并连接」。发布后在真实 DSH Desktop 窗口对 `我的远端`（devbox_sg）完成升级：远端运行时 `0.27.1`、stage `v0.27.1-a8f4190b3b0bfe36`、hostHash `e4690a12…`、archiveHash `a8f4190b…`，deploymentId `02dbcd08-67fc-40b9-a131-51c514981bb6` 保留，页面显示「已就绪」，现有远端草稿显示新的已选 Bot 空态。验证记录见 [TESTING.md](TESTING.md) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。
>
> **v0.27.0 补丁**：创作页空态优化（开始创作 Hero、Bot 选择卡、已选 Bot 摘要与提示收敛）由共享 `CreateWorkspace` 承载，本地与远端创作页同时生效；不改远端协议、控制表或运行环境。v0.27.0 的自动化、真窗与正式安装验证见 [TESTING.md](TESTING.md) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。发布后在正式桌面窗口对 `我的远端`（devbox_sg）执行「更新并连接」：远端运行时由 `0.26.1` 升级到 `0.27.0`，部署身份 `02dbcd08-67fc-40b9-a131-51c514981bb6` 保留，配置页「已就绪」且远端创作页显示新的 Bot 选择空态；详见 TESTING.md / UI-ACCEPTANCE.md 的 v0.27.0 段。
>
> **v0.26.1 补丁**：修复从 v0.25.0 升级后旧 hostHash 固定项阻止连接新运行时的问题，并明确 NOT_PREPARED / HOST_IDENTITY 错误文案；不改变 v0.26.0 的 UX 映射、远端协议或页面结构。v0.26.1 的自动化与正式安装后真实连接验证见 [TESTING.md](TESTING.md) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。
>
> **v0.26.0 UX 变更**：远端不再有独立页面或顶部切换条；统一外壳、工作位置弹层、远端配置页与复用共享 `CreateWorkspace` 的真实窗口验收见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 的 v0.26.0 节与 [v0260-manifest.json](screenshots/v0260-manifest.json)。候选 0.26.0 的远端测试服务由配置页显式准备，使用隔离 devbox_sg 测试根与合成数据；只进行了连接 / 读取已有完成会话 / 任务交付 Drawer / v2 文件预览，没有发起新的付费模型调用或媒体任务。
>
> 下方 v0.25.0 的真实 Ark 文本闭环、SSH 初始化、协议 / 事务 / 恢复证据仍是后端能力的实机证据；v0.26.0 未修改这些协议与状态机，新增的是工作位置、远端配置页、SSH 配置发现 / 手动主机字段与共享 UI 适配器。它们由 v0.26.0 自动化与真窗证据分别覆盖，不能把旧 UI 截图当作新 UX 通过证据。



## 判定口径

这是设计 B01–B44 的测试映射，不将某文件通过等同该场景所有真实组合通过。最后自动化结果以 [TESTING.md](TESTING.md) 为准；v0.26.0 真实窗口验收见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)，但未在最终真窗逐项手测所有远端操作。媒体费用、外部任务取消、全部 Native owner 强控制、远端 Skill 作者 / A/B / MemOS Viewer 均不在本次已验能力内。

## 实机核心闭环（隔离目录）

- devbox_sg 独立 Node24.22.3 / DSH0.4.0-rc.1 / runtime0.25，实际 SQLite13.0.3 memory SELECT1 与 owner / Cookie / mux 健康通过，不依赖 SSH 插件，不替换系统 Node22.23.4。
- 运行包：7af3b1135a63b3b32564f7f3add3c09c8987654dfa2c443c936b553864888c18；同部署 b05245c4-1569-4316-85ca-655127a1b2b6。
- 模型：ark / deepseek-v4-1-flash-261214；文本、小量回合，无媒体。通过本机公开凭据服务仅取 Ark，经 SSH stdin→Native credentials API 使用独立测试引用。
- 正常 Case：conversation `proof-conversation-99265167-a46b-46c9-81a8-84b2f157277c`；creation `creation_7bb6a143a7ca`；Session `creator-studio-7916b115-1a05-43c5-92d2-b9f13a16cde3` 全程保持。
- 模型真实工具保存任务书，用户确认 execute 返回 admitted。测试客户端于 2026-12-27T16:08:56.171Z 退出观察，远端于 16:09:15.110Z 写完成，比断开晚约19秒；新进程读取交付。
- v1：211 bytes，文件 SHA256 a8645d291fd7f6081c50e1494ec698607f5fcf8864c9776304d8cedef353356c，artifact revision82cde6bf2d1a1b8e670d7fa59556ae523a5c66447959f993e1ad10cc06690aaf。
- 同 Session 继续修改成 v2：278 bytes，文件 SHA256 c6e6e88edd17f41215475a76da805c8a785970fa50ef2563d60252a39d0a0115，revision a349a5341582f17d7f305a3292bf9338511b9776838b07fb6b2c5cfb5a613104，旧版本读取被拒。未新 creation、未重确认。
- 结束时 Native idle / queue[] / pendingInput[]，69条事件。独立 Ark 引用已 API unset 并确认 cleared，官方 settings 删除测试 provider，服务 PID1555797 / supervisor1555790 已不存活；本机原凭据未写。
- 第一个失败 Case 在 Native 创建后遇到服务晚就绪，但模型输入0；原ID未重发，经明确放弃与被动原op对账为终态。它是诊断记录，不计作完整Bot成功，也未用替代Session掩盖恢复。

## B01–B44 覆盖映射

| ID | 场景 | 自动化文件 | 实机范围 |
| --- | --- | --- | --- |
| B01 | 未配置/首次配置 | [remote-config](../test/remote-config.test.ts)、[client-remote](../test/client-remote.test.tsx)、[client-feature-isolation](../test/client-feature-isolation.test.tsx) | 新隔离配置/自有初始化通过；真窗未验 |
| B02 | SSH失败/未知指纹/票据失效 | [remote-ssh](../test/remote-ssh.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B03 | 隧道成功但DSH未就绪 | [remote-service](../test/remote-service.test.ts)、[remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts) | 登录/mux/runtime健康通过 |
| B04 | DSH鉴权失败/撤销/过期 | [remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts) | 真实多次重连同部署通过；撤销边界自动化 |
| B05 | 版本/协议/插件缺失 | [remote-client](../test/remote-client.test.ts)、[remote-service](../test/remote-service.test.ts)、[remote-build-contract](../test/remote-build-contract.test.ts) | 实际固定Node/DSH/runtime/SQLite通过 |
| B06 | 模型/preset/7工具缺失 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx)、[host-plugin](../test/host-plugin.test.ts) | 实际Ark目录/极简preset/brief与complete写回通过；媒体未测 |
| B07 | Bot/Skill部署冲突/被改名 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际显式独立文本Bot部署通过 |
| B08 | 草稿切换Host/Bot | [client-remote](../test/client-remote.test.tsx)、[client-feature-isolation](../test/client-feature-isolation.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B09 | 首发双击/回执丢失 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际旧未准入case原ID保留并明确放弃；正常新case单Session |
| B10 | Agent创建后DB失败 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B11 | 同operationId不同payload | [remote-runtime](../test/remote-runtime.test.ts)、[remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B12 | 运行中换Host/删除连接 | [remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B13 | 本地退出/断网 | [remote-client](../test/remote-client.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际客户端退出后19秒远端完成通过 |
| B14 | 远端Host重启/冷会话 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B15 | 提问/权限等待时断线 | [remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B16 | 两窗口或原生UI同时控制 | [remote-control](../test/remote-control.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B17 | 任务书被更新/确认迟到 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际brief摘要确认与同Session执行通过 |
| B18 | 完成后继续修改 | [remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际v1→v2、同creation/session、旧revision拒读通过 |
| B19 | 停止当前轮次/队列残留 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B20 | 超限/失败/跨对话附件 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx)、[attachments](../test/attachments.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B21 | 上传中断/重复上传 | [remote-client](../test/remote-client.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B22 | 交付缺失/软链越界/恶意文件名 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-runtime-server](../test/remote-runtime-server.test.ts)、[remote-control](../test/remote-control.test.ts)、[artifacts](../test/artifacts.test.ts) | 实际211/278字节文件、真实hash/revision、读取通过 |
| B23 | 下载中断/凭据失效 | [remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B24 | 磁盘满/清单与DB提交中断 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B25 | 待确认/执行中归档 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B26 | 删除归档对话/断线删除 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B27 | 主机换身份/停用后历史 | [remote-config](../test/remote-config.test.ts)、[remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B28 | 本地卸载/远端卸载/停服务 | [remote-service](../test/remote-service.test.ts)、[remote-client](../test/remote-client.test.ts)、[host-plugin](../test/host-plugin.test.ts) | 实际自有客户端/服务收尾通过 |
| B29 | 普通本机/普通DSH会话 | [host-plugin](../test/host-plugin.test.ts)、[agent-tools](../test/agent-tools.test.ts)、[client-feature-isolation](../test/client-feature-isolation.test.tsx)、[conversations](../test/conversations.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B30 | 旧库/schema/配置升级 | [studio-db](../test/studio-db.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[remote-config](../test/remote-config.test.ts)、[remote-service](../test/remote-service.test.ts) | 实际fresh SQLite13.0.3内存及独立v5初始化；旧本机回归自动化 |
| B31 | 独立入口与故障隔离 | [host-plugin](../test/host-plugin.test.ts)、[client-feature-isolation](../test/client-feature-isolation.test.tsx)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B32 | 入口切换/未发送草稿 | [client-feature-isolation](../test/client-feature-isolation.test.tsx)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B33 | 两窗口分别选择对话后发送/上传 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B34 | 放弃→归档→删除 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际旧case被动确证放弃；归档/删除自动化 |
| B35 | 放弃/完成并发与迟到工具 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B36 | 无brief/旧brief确认 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |
| B37 | 归档/放弃/删除后旧artifact URL | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[remote-runtime-server](../test/remote-runtime-server.test.ts)、[remote-control](../test/remote-control.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B38 | 伪造creator-studio Session ID/cwd | [host-plugin](../test/host-plugin.test.ts)、[remote-runtime](../test/remote-runtime.test.ts) | 实际合法工具写回通过；伪造隔离自动化 |
| B39 | 更新模板/远端原生UI外部改组成 | [remote-runtime](../test/remote-runtime.test.ts)、[remote-service](../test/remote-service.test.ts)、[client-remote](../test/client-remote.test.tsx) | 实际官方settings配置跨新版启动保留；外部组成漂移自动化 |
| B40 | 清缓存/ledger GC/删对话后重放旧op | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts)、[remote-config](../test/remote-config.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B41 | Native创建后绑定DB失败 | [remote-runtime](../test/remote-runtime.test.ts)、[host-plugin](../test/host-plugin.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B42 | 已完成后第二次manifest提交失败 | [remote-runtime](../test/remote-runtime.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B43 | 放弃fence下Host重启且有旧Inbox | [remote-runtime](../test/remote-runtime.test.ts)、[remote-control](../test/remote-control.test.ts) | 确定性自动化；未逐项实机/真窗 |
| B44 | DB已commit但snapshot/view失败 | [remote-engine](../test/remote-engine.test.ts)、[remote-runtime](../test/remote-runtime.test.ts)、[remote-client](../test/remote-client.test.ts)、[remote-control](../test/remote-control.test.ts)、[client-remote](../test/client-remote.test.tsx) | 确定性自动化；未逐项实机/真窗 |

## 真窗验收（隔离官方 DSH Web，2026-12-28）

候选 0.25.0 tarball（SHA-256 `24f498dfb81e415f2e1007d9dd169b7fd06427db21ab06464c42587ef1108ac0`）经官方 CLI 安装到隔离 `DSH_HOME` 的 `web` profile，在本机真实官方 DSH Web 0.4.0-rc.1 页面（独立干净 Chrome 无痕窗口）验收；不是 jsdom，不是旧截图，也没有用户私人数据。验证范围：双入口与本地未发送草稿跨切换保留；SSH 托管主机页面“连接并预检”到“已就绪”，展示 Node 24.22.3 / DSH 0.4.0-rc.1 / runtime 0.25.0 及部署身份；远端 Bot 运行副本；完成会话聊天、任务入口、任务与交付 Drawer 及真实 278 字节 v2 文件预览。截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0250-manifest.json](screenshots/v0250-manifest.json)。

真窗未发送新的模型消息，也未逐一点击停止 / 放弃 / 审批 / 继续修改 / 下载；这些操作的自动化与 Ark CLI 闭环证据见上。DSH Desktop 0.4.0-rc.1 不显示浏览器版配对设置，故未在 DSH Desktop 设置中测试；真窗使用同版本官方 Web 页面。

## 剩余验收

真窗已覆盖受影响页面与连接 / 展示 / 任务交付预览的主路径，并保存 6 张截图；窄屏 / 深色 / 读屏全流程、远端 Skill 作者 / A/B / MemOS Viewer、媒体费用与外部任务停止不在本次通过范围。正式 PR / main annotated tag / 双端最终安装状态见发布后记录；临时凭据已清理，测试根无非测试凭据。

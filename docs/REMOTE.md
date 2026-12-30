# 远端工作位置与配置（v0.29.7）

> **配置页页头操作去重（v0.29.7）**：页头不再放「刷新状态」「添加主机」文字按钮。顶栏刷新图标在远端配置页会刷新 Host store 并驱动配置页静默重载 Bot 快照 / 模型配置 / 运行时目录；手动添加入口在有已保存主机时位于左侧「主机」标题右侧的 + IconButton（`label='添加主机'`），无已保存主机时仅由右侧空卡 `EmptyState` 的「手动添加主机」承担，SSH 发现行仍逐条提供 + 添加。
> **折叠导航图标有提示（v0.29.6）**：侧栏收起为图标轨道后，导航图标在悬停 / 聚焦时用共享 `Tooltip` 在右侧显示入口名与待办数量；从任意页面折叠侧栏，仍可通过提示识别「远端」入口。仅客户端外壳改动，远端运行时 / 协议不变。
> **提示浮层清晰可读（v0.29.5）**：`Tooltip` / `InfoTip` 通过壳内 `.cs-tooltipHost` Portal 渲染，继承 `.cs-shell` 的暖纸墨绿 token；远端配置页「运行中任务」等说明使用深墨底 + 浅色字，不再透明叠在标题 / 按钮上。位置与内容规则不变。
> **提示体系与后台刷新降噪（v0.29.4）**：远端创作页的后台刷新状态从 composer 上方横幅改为页头标题旁的 quiet 状态「正在后台刷新…」（`title` 保留完整说明），不自动朗读、不占输入区；连接与需行动的状态仍按上下文使用 inline / strong 提示。提示的类型、等级、载体与选型规则见 [DESIGN.md](../DESIGN.md)「提示与反馈体系」。
> **主导航可收起（v0.29.3）**：全局外壳主导航可在展开态与 68px 图标轨道之间切换，远端配置页随之获得更多横向空间；偏好保存于浏览器，窄屏保持顶部横向导航。远端运行时与协议不变。
> **提示不遮挡主机信息（v0.29.2）**：配置页「运行中任务」胶囊旁使用独立 `InfoTip` 按钮，悬停 / 聚焦 / 点击后在右侧（`side='right'`、`align='start'`）展开带标题的说明，不再把整个状态胶囊包成悬浮触发器；`Tooltip` / `InfoTip` 默认延迟 250ms，避免鼠标扫过时闪现。

## 一个外壳、一个工作位置

顶部「本地创作 / 远端创作」横条已删除。侧栏固定为 **创作 / Bot / Skill / 远端**；创作页上下文条最左的「工作位置」弹层选择「此计算机」或已保存的 SSH 主机，也可进入「管理远端…」。本地与远端仍分别保留自己的列表、选择、未发送草稿、附件、忙碌锁和错误；不自动同步、迁移、切换后端或在失败时回退。

可以保存、发现多台主机，但同一时间只有一个活跃远端。切换主机只断开旧主机的本地观察，不取消旧主机正在运行的任务，不迁移或删除对话；旧主机对话保留在原主机，切回后会自动连接并继续查看。本地未发送草稿按对话保留在工作区内存中，切到远端再切回仍可见；远端草稿由 `RemoteSessionStore` 按主机 / 对话保留；关闭应用不承诺恢复未发送草稿。

远端创作不再是独立页面：消息流、上下文条、composer、任务书审阅、任务与交付 Drawer、对话 Drawer 和交付预览都复用共享 `CreateWorkspace`；远端仅通过适配器接入自己的 API、CAS / operation / fence、草稿、交互事件与停止 / 队列 / 放弃操作。任务与交付 Drawer 的任务卡去外框、标题独立成行，远端「放弃本次创作」与终止 / 外部任务提示固定在 Drawer 底部 footer。

## 远端配置页

- 侧栏「远端」是正常配置页：当前主机、已保存主机、本机标准 OpenSSH 配置发现、手动添加主机（显示名称 / 主机地址 / 用户名 / 端口 / 可选身份文件）以及「已有受信服务」接入方式。
- 自动发现只读 `~/.ssh/config` 与 Include，跳过通配符 / 否定别名，不读取私钥 / 密码，也不修改 `~/.ssh/config`；复杂 ProxyJump 等通过标准 SSH config 自动发现。使用系统 `ssh` 与严格 host key 校验，零 `dsh-remote-ssh` 依赖；不保存密码或私钥内容。
- 配置页为双栏：左侧主机栏合并「已保存主机」与「从本机 SSH 配置发现」，当前主机高亮，可切换 / 移除 / 添加；右侧当前主机工作区显示主机名、模式与阶段徽标、状态摘要、按阶段主操作、后台准备进度，以及主机名旁 info 图标悬浮 / 聚焦 / 点击显示的技术信息卡片（不再使用折叠块；卡片含运行时版本、协议、Node、DSH、部署身份、主机摘要、启动标识、主机 ID、接入方式、SSH 别名 / 地址 / 身份文件、远端目录与绑定部署）。就绪后以「模型 / Bot 副本 / 执行运行时」标签切换，避免纵向堆叠。执行运行时标签展示 DSH / Codex / Claude Code 的状态、CLI / 适配器版本、模型数；Codex / Claude Code 通过显式确认准备，在远端私有目录安装锁定版本 ACP 2.0 适配器并导入最小配置，不修改系统 CLI 或全局配置。主按钮按状态引导：未连接「连接并预检」、未初始化「准备环境并连接」（确认后关闭弹窗，在共享 store 中后台 prepare → start → connect）、待更新「更新并连接」、已就绪「用此主机创作」；准备 / 启动 / 更新 / 移除均需确认。准备期间进度面板展示 6 步（检查运行包与远端环境、准备 Node 运行时、上传雕龙阁运行时、安装 DSH 与雕龙阁插件、启动远端服务、连接并预检），支持跳过复用、失败定位、重试与关闭；可切换到其他页面，完成 / 失败时发 shell toast。
- 远端 Bot 运行副本与「从本机模板部署」移到配置页；只有点开并确认部署时才读取本机模板，本地库失败只影响该区域，不阻断主机连接或远端创作。

本地创作沿用本机 profile 的 SQLite v6（`conversations.runtime` / `runtime_config`）。远端控制配置、凭据引用及操作恢复元数据独立存放；只有显式「加载本地模板」或「部署」会读取本地业务库，本地库损坏不能阻断已部署的远端 Bot。

## 远端执行运行时（ACP 2.0）

- 远端对话可在开始前选择 **DSH / Codex / Claude Code**（`conversation.runtime.set`，首条消息后锁定）；DSH 继续使用远端原生 Agent，Codex / Claude Code 由 `src/host/remote/acp/` 启动远端真实 CLI 的 ACP 2.0 会话（`@agentclientprotocol/sdk@2.16.1`，Codex 适配器 `2.18.0` / Claude Code 适配器 `0.120.1` 固定版本）。
- 准备运行时需在配置页显式确认；确认后弹窗立即关闭，`RemoteControlStore.startPrepareRuntime()` 在共享 store 中后台执行，配置页以非模态提示显示准备中 / 完成 / 失败，可切换页面并在返回后保留状态，完成后自动刷新运行时列表。
- 准备流程：安装适配器到 `~/.local/share/dsh-creator-studio/acp/v2`（`CS_ACP_RUNTIME_DIR` 可覆盖），把 `~/.codex` / `~/.claude` 最小配置导入 `<studioRoot>/runtime-profiles/<runtime>` 私有目录，以私有 `HOME` / `CODEX_HOME` / `CLAUDE_CONFIG_DIR` 启动；不改系统 CLI、全局配置，不把凭据返回本机。
- 会话支持 Bot 设定（systemPrompt append）、绑定 Skill 挂载（`.codex/skills` / `.claude/skills`）、模型 / 推理强度 / 权限模式（`session/set_config_option`）、Studio MCP 工具（任务书保存 / 完成 + 图像 / 视频 / 音频 / 3D 媒体生成）、权限交互（`allowed-once` / `rejected`，重复决策幂等）、会话恢复（`session/resume` 不重放历史）、待发送队列 / `_session/steering`、取消与放弃。
- 停止等待权限确认的 ACP 会话时，待确认权限会被取消并清理，避免停止后仍被判定为活跃任务。
- 执行运行时卡片展示已准备运行时的默认模型、默认推理强度与默认权限模式（含模式 ID），便于确认新对话默认配置。
- 默认权限：新建对话的 Codex 默认 `agent-full-access`、Claude Code 默认 `bypassPermissions`（目录不提供时回退 `workspace-write` / `acceptEdits`）；已准备 profile 自动采用新默认，旧对话保留原配置；适配器退出 / 停止无法确证时返回明确 unknown / 错误状态，不伪造完成。事件日志在会话目录 `.creator-studio/runtime-events.ndjson`。
- ACP 会话使用 `/creator-studio/runtime/session/state|events|follow|queue`、`/interactions`、`/interaction/answer`、`/runtimes`、`/runtime/prepare`；本机 Host 按对话运行时分发，`capabilities().activeWork` 纳入 ACP 活跃会话与待确认权限。

## 配置与初始化

1. 在侧栏「远端」打开配置页，选择本机发现的标准 SSH 别名、手动填写主机，或选择已有可信服务。
2. 托管环境可使用标准 SSH 别名或手动主机字段（用户名 / 端口 / 可选身份文件）；系统 ssh config、ssh-agent、Kerberos 可用，不读取或依赖 dsh-remote-ssh。未知主机指纹、密码、验证码与票据必须先在自己的系统终端处理，插件不自动接受指纹、不关闭他人的 SSH。
3. 保存配置不会连接、安装或启动。点击「准备环境并连接」并确认影响范围后，弹窗立即关闭，Host 在专用用户目录初始化固定 Node 24.22.3、DSH 0.4.0-rc.1、pnpm 10.32.1 和精确运行时包，再启动并连接；`GET /prepare/progress` 返回 verify / node / upload / install 阶段状态，客户端补充 start / connect 并显示 6 步进度，可切换到其他页面；不替换系统 Node、不覆盖日常 profile。
4. 只有认证、协议、版本、部署身份与能力检查成功才报告可运行。连接只创建自有回环隧道与鉴权 Peer，不隐式初始化；独立「连接并预检」不会安装或启动服务。
5. 已有服务只接受可信 HTTPS 或明确 loopback HTTP，禁止 URL 用户信息、token 查询参数、跳转到其它地址及关闭 TLS 校验。配置里只保存授权引用；令牌由 DSH credentials 保存，不回显。

配置页在 v0.29.0 改为控件优先与图标化表达：工作区切换使用 Radix `Tabs`（模型 / Bot 副本 / 执行运行时，各带图标），模型概览用 `Stat`，主机 / 模型 / Bot / 运行时元数据使用带图标的 `Chip` / `Badge`，Bot 简介与运行时说明等简单解释收进 `InfoTip`（悬停、聚焦或点击查看）。不要在页面重新引入整段说明文字或手写 `role="tab"` 文本按钮。

托管连接不再重复探测环境：`serviceInfo()` 用一次 SSH 完成 root 校验与 `service.json` 读取（Node 不存在返回 null）；`connect()` 的首次登录复用刚读取的 `info.token`，后续 token 读取仍重新核验服务。2026-12-30 在真实 `devbox2` 上实测完整 `connect()` 从 5.0–5.5 秒降至约 2.3 秒（多轮 2.28–3.12 秒）；剩余耗时约为一次服务信息 SSH、一次隧道 SSH、客户端登录 / 握手与一次工作区快照。

托管环境首版支持 Linux x64/arm64，需要标准 ssh、curl、tar、GNU realpath 与 SHA-256 工具。默认位于远端用户专用目录，程序、缓存和版本目录与永久 data/home、data/studio 分开。初始化可重试，只复用验证过的阶段。

## 身份固定项与升级兼容（v0.26.1）

远端运行时的 `deploymentId` 由远端控制库首次初始化时生成并持久化，跨同一数据目录的运行时重启 / 升级保持不变；`hostHash` 标识运行时实现。本地 `remote-control.json` 同时固定两者，防止连接被静默替换。

- **新用户首次使用**：保存主机后直接「准备环境并连接」；远端尚无托管环境时准备结果带 `fresh` 标记，启动并首次连接成功后保存 `deploymentId` 与 `hostHash`，无需预先存在身份记录。
- **全新环境重装**：显式 `prepare` 成功且 `fresh=true` 时，如果该主机仍有旧身份固定项或旧 `host.deploymentId`，且没有未结算操作，则清理失效固定项，让后续 `start` / `connect` 建立新环境身份；有未结算操作时保留旧锁并提示先核对原操作。旧环境仍存在时 `fresh=false`，不会触发清理。
- **既有环境启动**：显式 `start` 在核验当前运行时版本、归档哈希与既有 `deploymentId` 后，只释放旧 `hostHash` 固定项，保留部署身份、操作与部署引用命名空间；健康核验失败、部署身份不一致或持久化失败时保留旧锁并拒绝连接。
- **连接校验**：`connect` 使用 host 配置中的 `deploymentId`，缺失时回退到已缓存的部署身份；即使 host 配置缺少 `deploymentId`，也不能接受不同的远端部署身份。
- **错误文案**：`NOT_PREPARED` 明确提示先「准备环境并连接」，`HOST_IDENTITY` 明确提示主机身份与已保存记录不一致，不再统一显示笼统的远端操作失败。

模型与凭据属于远端 DSH，不自动复制本机密钥。实际模型和推理等级来自远端目录，preset 缺失或模型不可用会拒绝发送，不擅自改 Bot。v0.27.2 起，`conversation.chat` 与 `creation.execute` 在发送前用远端 `llm.catalog()` 校验有效路由；提供方或模型不在目录中时返回 `MODEL_PROVIDER_UNAVAILABLE`，不创建 session / creation，也不投递输入。远端会话消息由 follow 与 `readSession` 共同保证可见；`turn/end` 的模型错误会投影为会话提示（如 `NO_ADAPTER` 说明远端缺少该模型服务）。上次工作位置会保存在本机，重新进入时自动回到远端并打开最新对话；远端模型与凭据仍需在远端 DSH 配置，或在新对话发送前选择远端可用的模型。远端 MemOS Viewer、Skill 作者 / A/B / 完整模板编辑不在首版范围；媒体工具（DSH 原生与 ACP 会话）仅在远端有对应生成模型和 `ARK_API_KEY` 凭据时可用；ACP 调用复用同一组媒体工具定义，经协调器按 `mediaReceipt` 幂等与终止 epoch 隔离执行，产物写会话 `outputs/`。未验证的媒体计费与外部取消能力不得称为已通过。

### 即时展示与浏览器快照缓存（v0.29.1）

- **问题与修复**：Host status 的 `runtime` 只保存在 Host 进程内存，Host 重启后会丢失；store 又只在首次创建时预填，因此打开创作页可能 store 为空而整屏显示加载。v0.29.1 起，`RemoteSessionStore` 在 `replace()` 成功后把最后一次确认快照写入 `localStorage`（key `creator-studio.remote.snapshot.v1.<hostId>`），读取时校验 deploymentId 与基本结构，不匹配 / 损坏则移除；超 1.5M 字符或 quota 错误直接放弃缓存，不保存草稿或密钥。
- **首帧**：factory 新建 / 部署身份重置后的 store 时，优先用属于当前主机且部署身份一致的 `RemoteView.runtime`，否则读取匹配当前 deploymentId 的浏览器缓存。`RemoteCreatePage` 同时在 `view.phase === 'ready'` 时把 `RemoteView.runtime` 作为只读 fallback 立即渲染（不等待 store / API），把 fallback 同步进 store，并用它初始化当前会话；后台仍请求最新 `api.snapshot()`。
- **后台刷新提示**：已有快照且后台刷新进行中时，在页头标题旁显示 quiet 状态「正在后台刷新…」（`title` 保留完整说明「正在后台刷新远端工作区… 当前显示上次确认的内容。」），不占 composer 上方、不自动朗读；刷新完成或失败后清除刷新状态，保留已确认内容并按既有规则显示错误。
- **冷启动骨架**：store / runtime 都没有时渲染 `.cs-remoteSkeleton`：保留主机名、「正在读取远端工作区」与后台加载标签，呈上下文胶囊、消息与 composer 占位；`prefers-reduced-motion` 时关闭脉冲动画。它不是整屏加载门禁，真实内容返回后直接替换。
- **并发去重**：fallback 数据触发当前会话回退时不额外调用 `refreshFor`，避免同一目标重复请求；`auth-required` / `incompatible` / `needs-update` / `error` 仍走全屏门禁。
- **边界**：浏览器快照只用于首次展示，后台仍以 Host 最新快照为准；缓存随部署身份变化而失效，不跨主机复用。

### 远端模型与凭据配置（v0.27.2）

- 远端配置页的「远端模型」区读取远端 `llm-pi-ai` 设置与 `credentials.describe`，显示提供方、模型数与凭据是否配置，不显示密钥。
- 点击「同步本机模型…」后，本地 Host 读取本机 DSH `llm-pi-ai` 设置中的所选提供方（仅同步允许的路由字段：`apiKeyEnv` / `displayName` / `api` / `baseURL` / `models` / `modelOverrides` / `compat` 等；不复制 `headers` 或 `apiKey` 字段），并通过本机 `credentials.resolve` 读取凭据；经已认证的远端隧道写入远端 `llm-pi-ai` settings 与 `credentials.set`。同步必须由用户在弹窗中显式点击，不自动复制，不返回或回显密钥。
- 远端运行时新增 owner-only `/creator-studio/runtime/model-config`（GET 读取，POST 写入）。写入 settings 时带 revision 并在冲突时重试；settings 写入失败会回滚本次新写入的凭据。
- 同步后远端模型目录刷新，`conversation.chat` / `creation.execute` 的发送前校验会放行已配置的模型；未配置的模型仍以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝。
- **v0.27.3 补充**：目录解析兼容 DSH 的 `groups` 结构与 `routableProviders`；模型配置视图增加 `defaultAvailable/defaultMessage`，说明默认模型是否可用。远端运行时新增 owner-only `/creator-studio/runtime/model-default`（POST，写入 `agent-default-model`，CAS 冲突重试；默认清除旧 reasoningEffort），本地控制路由新增 `/model-default`；`/model-sync` 支持 `includeCredential:false`，关闭时本地不解析凭据、不迁移 inline apiKey、也不发送凭据。发送前校验不再无条件放行 DSH 默认模型，只有目录中可路由或远端设置中已配置的模型才放行。

### 冷历史会话与升级安全（v0.27.4）

- 远端运行时的 `activeWork` 不再把没有 Native Agent 的冷历史绑定判为 `null`；仅运行中会话、待处理 / 未知发件箱、终止请求与未知媒体任务会触发延期或未知。
- 为兼容旧运行时（v0.27.2/v0.27.3），本地 `probeActiveWork()` 与升级停服前的 `IDLE_CHECK` 在 `activeWork:null` 时只读检查远端控制表（`binding` / `outbox` / `mediaReceipt` / `termination`）并调用 DSH `session/state`；确认无待处理 / 未知工作且所有会话 `running:false`、`active:false`、队列与待输入为空后，才允许更新。任何读取失败、会话运行中、待处理 / 未知发件箱、未知媒体或终止请求都会继续延期。
- 外部受信服务主机在旧运行时返回 `activeWork:null` 时仍保守延期；升级到 v0.27.4 后返回明确布尔值。

### 立即追加后的待确认气泡（v0.27.14）

- **现象原因**：DSH `agent.steer` 把消息从 next-turn 队列移到 next-step inbox（`sessionState.queue` 中 `placement:'steering'`），当前 step 尚未领取时还没有 durable `user/message`；只投影 `queued` 会导致消息从 Dock 消失且聊天流也看不到。
- **显示与去重**：`RemoteChatWindow` 单独保存 `steering` 条目；聊天流把它们作为待确认用户气泡追加到末尾（文本 + 附件），待同 id 的 durable `user/message` 到达后移除待确认副本；`steering` 不计入待发送队列 Dock 数量。
- **边界**：未在真实 DSH 窗口重载 / 截图；真实远端未执行立即追加（会修改用户会话），该行为由 DSH `agent.steer` / `session/state` 语义与 jsdom 测试覆盖。

### 待发送队列 Dock 与立即追加（v0.27.13）

- **内容投影**：`RemoteChatWindow` 从 `sessionState` 与 follow 的 `queue` 投影 `queued` 条目（id / placement / 文本 / 附件摘要），不把 steering / context 内部项当作待发送消息；队列非空时在 composer 上方渲染可见 Dock，逐条展示内容。
- **逐条操作**：每条消息可「立即追加」（steer，仅当前轮次运行中可用）或「移除」；顶部保留整队「清空队列」确认。操作通过本地 Host `POST /session/queue` → `LocalRemoteController.updateQueue()` → DSH `session/updateQueue`；先以 fresh snapshot 校验归属 / 终止 / 归档。成功或错误后刷新权威 `sessionState`；`STEER_UNAVAILABLE` 保留消息并说明当前轮次已结束，`QUEUE_ITEM_NOT_FOUND` 说明消息已被处理或移除。
- **真实远端只读核对**：`devbox_sg` / `remote-primary`（v0.27.4）上运行中会话 `rawQueue:1` 投影为 `queued:1`（文本内容可用、无附件）；用不存在的随机 itemId 调用 `updateQueue` 返回 `QUEUE_ITEM_NOT_FOUND`，未修改真实队列；未发送业务动作、未重启 / 升级远端。
- **边界**：未在真实 DSH 窗口重载 / 截图；真实远端未执行立即追加或单条移除（会修改用户队列），动作与错误路径由 jsdom / Host / Client 测试覆盖。

### 首屏历史加载与按需分页（v0.27.12）

- **只取首屏所需**：`RemoteCreatePage` 首屏调用 `readSession(sessionId, undefined, 5)` 取最近 5 条消息；follow 的有界快照（15 条消息窗口）在后台合并，更早历史由「加载更早消息」按 `readSession(sid, before, 15)` 分页加载，不再首屏读取默认 100 条 / 整段历史。
- **缓存窗口不重复读取**：`RemoteSessionStore` 按 `conversationId:sessionId` 缓存的窗口在 `historyLoaded` 为 true 时，重挂载 / 切换页面不再调用 `readSession`；窗口快照按 seq 合并，保留已加载的更早消息与 `hasMore`。
- **Host 只读校验复用快照**：`LocalRemoteController.owned()` 对只读 `sessionState` / `readSession` / `follow` 使用最近确认的 `view.runtime` 校验会话归属与终止状态；未知会话回退远端快照，写操作始终刷新；显式 `snapshot()` / action 更新缓存。每次只读请求不再额外请求远端 `/snapshot`。
- **真实远端只读对比**：`devbox_sg` / `remote-primary`（v0.27.4）上，优化前 follow 首帧约 0.9s、并发全量 `readSession` 约 1.0s / 7.7MB；优化后首屏 5 条消息读取约 0.25s（39 条记录 / 205KB），follow 首帧约 0.18–0.37s，`sessionState` 约 0.25s；缓存命中后 follow 窗口合并保留完整 463 条历史与 `hasMore:false`。未发送业务动作、未重启 / 升级远端。
- **边界**：只读校验信任 Host 最近确认的 Studio 快照，远端会话删除 / 终止在下一次 snapshot / action 刷新后生效；聊天窗口只缓存在当前插件会话内存，整页刷新或 Host 重启后需重新读取首屏 5 条消息（仍不误报空会话）。

### 切换页面与空会话判定（v0.27.11）

- **聊天窗口缓存**：`RemoteSessionStore` 按 `conversationId:sessionId` 缓存 `RemoteChatWindow`；切换创作 / Bot / Skill / 远端导致页面卸载后，回到远端创作时复用已加载消息，不再重置窗口。
- **历史加载前不判空**：`RemoteChatWindow.historyLoaded` 只在 follow snapshot 或 `readSession` 返回后置 true；初始历史未返回前显示「正在读取对话…」，确认历史为空后才显示空会话提示。`sessionState` 返回 `running:false` 只更新运行 / 队列状态，不能单独证明会话没有消息。
- **真实远端只读核对**：`devbox_sg` / `remote-primary`（v0.27.4）某条有历史的会话返回 463 条记录；并发读取 `sessionState` 472.7ms、`readSession` 982.8ms，历史晚约 0.5s 返回；窗口初始 `historyLoaded=false`、合并历史后 463 条，store 复用同一窗口。未发送业务动作、未重启 / 升级远端。
- **边界**：窗口只缓存在当前插件会话内存，不持久化到 SQLite / localStorage；整页刷新或 Host 重启后仍需重新读取历史，读取期间显示加载状态。

### 连接中断与重连保留工作区（v0.27.10）

- **重连时不再整页消失**：`RemoteControlStore.autoConnect()` 重连期间会把 `view.phase` 设为 `connecting`，耗尽后退到 `disconnected`，同时保留上次确认的 `runtime`。远端创作页在已有缓存快照时，这两种 phase 继续渲染工作区和当前会话，不再显示全屏门禁。
- **内联提示与只读保护**：composer 上方显示「正在连接远端… 已显示上次确认的内容。」（或 Host 给出的重试进度）；断开时显示 Host 消息或「远端连接已断开；已显示上次确认的内容，可重新连接。」并提供「重新连接」按钮。连接恢复前 `ready` 仍为 false，发送、停止、清空队列等写操作禁用。
- **已加载消息保留**：`RemoteChatWindow` 只在会话 / 对话变化时重建；`ready → connecting → ready` 期间保留已加载消息，观察流恢复后继续合并新帧。重试观察错误时清除过期错误并重新订阅。
- **仍走门禁的状态**：`auth-required` / `incompatible` / `needs-update` / `error` 即使有缓存也显示全屏门禁并优先引导远端配置；没有任何缓存时显示工作区骨架（见 v0.29.1）。
- **真实远端只读核对**：使用临时状态副本连接 `devbox_sg` / `remote-primary`（v0.27.4），真实 `connect()` 耗时 13.07s、重连 12.62s；断开后 Host status 仍保留 runtime（2 个会话），可直接预填 `RemoteSessionStore`；重连前后 runtime 稳定。未发送业务动作、未重启 / 升级远端。

### 重新进入与快照复用（v0.27.9）

- **Host 缓存**：Host status 的 `runtime` 保留上次确认的远端运行时快照。factory 在为新主机创建 `RemoteSessionStore` 时，若 store 为空且 `RemoteView.runtime` 属于当前主机，先用它预填 store。
- **首帧渲染**：`RemoteCreatePage` 从 store 快照初始化 loading 与当前会话（优先 activeConversationId，否则最近会话），重新进入时直接渲染工作区，不再先显示全屏「正在读取远端工作区」。
- **后台刷新**：`loadInitial()` 仍请求最新 `api.snapshot()` 并替换快照；失败时保留已渲染的 Host 快照并显示内联错误。
- **真实远端只读核对**：`devbox_sg` / `remote-primary`（v0.27.4）连接后连续两次 Host status 的 `runtime` 稳定存在；用该 runtime 预填 `RemoteSessionStore` 无需网络、耗时 0.5ms，含 2 个会话。未发送业务动作、未重启 / 升级远端。
- **边界**：v0.29.1 起浏览器缓存覆盖 DSH Host 重启后的首次进入；仍完全没有任何缓存时显示工作区骨架而非整屏旋转器。

### Composer 会话状态与操作入口（v0.27.8）

- **状态来源**：远端创作页从 `sessionState`（初始读取 + 2 秒轮询）与 `/session/follow` 的 `snapshot` / `state` 帧读取 `running` 与 `queue`。`RemoteChatWindow` 维护 `queueCount`；清空队列成功后立即归零，停止后等待远端权威状态收起。
- **停止按状态出现**：只有远端轮次运行中（`running === true`）或存在待核对的 `conversation.chat` 提交时才显示停止；空闲时隐藏。
- **清空队列按状态出现**：只有权威 `queue` 非空（或存在待核对 chat 提交）时才显示；空闲且队列为空时隐藏。点击仍弹出既有确认框，说明只移除未处理输入、不停止当前轮次。
- **对齐 DSH 原生 composer**：运行中且草稿为空时，主操作变为 40px 圆形实心停止按钮（方形图标，替换发送）；运行中已有草稿时，停止作为紧凑圆形图标留在发送旁；队列非空时显示带数量徽标的队列圆形图标；无创建记录时的放弃恢复入口用 danger 图标。长文字按钮不再常驻 composer。
- **真实远端只读核对**：`devbox_sg` / `remote-primary`（v0.27.4）当前会话 `running:false, active:true, queue:0, pendingInput:0`；该空闲场景下新逻辑隐藏停止与清空队列。未发送业务动作、未重启 / 升级远端。详见 [TESTING.md](TESTING.md) 的 v0.27.8 段。
- 远端运行时保持 `0.27.4`；插件版本 `0.27.8`。

### 自动连接与不断连观察（v0.27.7）

- **自动探测与有限自动连接**：应用启动恢复上次远端位置、在「工作位置」选择主机、从远端配置进入创作、以及远端创作门禁的「连接并预检」都走 `RemoteControlStore.autoConnect()`。每轮首次立即尝试，失败后按 1.5s / 4s 退避，最多 3 次；3 次仍失败则暂停，不抛错、不弹持久错误。
- **恢复无需用户操作**：暂停后保持低频监督：浏览器 `online`、窗口 `focus`、页面重新可见会立即触发新一轮；页面可见时每 30s 做一次只读探测。恢复后自动连接并刷新快照。显式「断开观察」会停止自动连接并尊重用户意图；此时手动「连接并预检」会立即打断退避。
- **切页不触发连接**：连接状态由应用级 `RemoteControlStore` 持有；创作 / Bot / Skill / 远端之间切换只渲染视图，不调用 connect。Host 的自动重连独立于页面 SSE 观察者，没有观察者时也会重建 mux；已就绪的工作区不会因 Host 后台重连被切成连接门禁。
- **观察流跨重连保持**：Host 自动重连保留 `/events` 与 `/session/follow` SSE 和等待者；快速 mux 重连与隧道 / 凭据失效后的全量 `connect(true)` 回退都不主动关闭观察流，恢复后同一流继续收到 `ready` / 新 follow 快照。`reconnectInProgress` 防止重连进行中再次排队造成抖动。
- **原因分类与文案**：网络 / 超时 → 「网络暂时不可用，正在自动重试（n/3）…」；耗尽 → 「网络暂时不可用，自动连接已暂停；网络恢复后会自动继续。」；鉴权、版本不兼容、主机身份、配置无效、环境未准备分别给出对应处理文案，并优先引导远端配置页。
- **真实远端只读验证**：`devbox_sg` / `remote-primary`（v0.27.4）上主动断开 mux：存在观察者时 events 1.388s 内恢复 `reconnecting → ready`，follow 继续收到 766,708B snapshot；无观察者时后台 2.011s 恢复；远端会话始终 `running:false, active:true`。未发送业务动作、未重启 / 升级远端。详见 [TESTING.md](TESTING.md) 的 v0.27.7 段。
- 远端运行时保持 `0.27.4`；插件版本 `0.27.7`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。

### 大快照与 follow 窗口（v0.27.6）

- `session/follow` 只取最近 `maxMessages:15` 与 `turnWindow:{minMessages:5,minTurns:1}` 的窗口；更早历史由 `readSession` 分页加载。长会话不再把整段历史放进一个 follow 快照。
- mux 单消息 / `ws` maxPayload 为 16MB，逻辑流队列为 8MB；单个 follow 流超出队列只结束该流并 cancel，不再关闭整个 mux；`ws` 超大帧错误映射为 `LIMIT`（「远端传输超过限额」）。
- Host 自动重连时向浏览器发送 `reconnecting`，只有重连不可用 / 放弃时才发送终止 `disconnected`；浏览器单独维护连接状态与连接错误，后台轮询的瞬时传输错误不会留下持久错误，恢复后自动刷新。
- 远端运行时保持 `0.27.4`；以上使用 DSH 已有 follow 窗口能力，无需远端升级。
### 实时观察与自动重连（v0.27.5）

- 远端 DSH 网关的 mux 心跳默认每 2 秒一次，连续 2 次未收到 pong 会终止 mux；本地 Host 卡顿数秒可能触发。远端任务、Native Session 与费用不因观察断开而停止。
- 本地控制层在 `/events` 观察流收到 `disconnected` 或异常时自动重连，500ms 起退避、最长 10s、最多 8 次；托管远端优先复用现有 SSH 隧道与上次 `serviceInfo` token，只重建 mux 并刷新快照；失败回退完整 `connect()`。
- 手动断开、切换主机、升级、移除或关闭时关闭自动重连；重新连接不重发输入、不取消远端任务。DSH 网关会把未结算的转发事件重放给新的 owner `$events` 流。
- 浏览器 `/events` 与 `/session/follow` 的 SSE 首帧写入 `retry: 1000`；断流后 3 秒内恢复不显示错误，恢复后清除观察错误；「重新读取」会真正触发重连。
- 远端运行时版本仍为 `0.27.4`；插件版本 `0.27.5` 仅包含本地观察 / 客户端修复，已有 v0.27.4 远端无需升级。
## 流式附件上传与交付下载（v0.27.25）

- **附件上传**：浏览器 → 本地 Host `POST /creator-studio/api/attachment/upload`（远端模式经 `POST /creator-studio/api/remote/attachment/upload` 转发到 owner-only `POST /creator-studio/runtime/attachment/upload`）直接流式写入 `<studioRoot>/uploads/` 临时文件，返回 `{uploadId, bytes}`；随后 `attachment.add` 只携带 `uploadId`（旧 base64 JSON 路径上限 20 MB，流式上限 200 MB）。临时文件由 `attachment.add` 消费后删除，未消费文件在后续上传时按 24 小时过期清理。
- **交付下载**：`RemoteDshClient.artifact()` 不再 `readBytes` 整包缓冲，直接返回流式 Response；Host 控制层把远端 body pipe 到浏览器并转发 `Content-Length` / `X-Creator-Studio-Revision`。本地与远端运行时都在流开始前校验单文件 ≤2 GB，超过返回 413 `PAYLOAD_TOO_LARGE`；客户端对声明的 `content-length` 也做同样校验。
- **版本要求**：远端运行时提升到 `0.27.5`（新增 `/attachment/upload` 路由与下载上限检查）。`0.27.4` 远端仍可只读观察，但需在远端配置页显式「更新并连接」后才能使用流式附件上传；升级会重启远端服务，活跃 / 未知工作仍按既有规则延期。插件版本 `0.27.25`。

## 未知状态与更新（v0.27.27）

- **活跃工作判定**：同步图片 / 音频调用的终态错误（`VALIDATION_ERROR` / `MEDIA_CWD_UNAVAILABLE` / `MEDIA_AUTH_MISSING` / `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_UNAVAILABLE` / `MEDIA_API_ERROR` / `MEDIA_DOWNLOAD_FAILED` / `MEDIA_ABORTED`）不再视为未知工作；`sending` 或真正未知的异步媒体 / 网络失败仍保持保护。旧运行时的只读探测只按 `running` / `queue` / `pendingInput` 判断会话，不再把 `active:true`（当前会话标记）当作运行中。
- **显式忽略未知状态**：`upgrade(confirmed, ignoreUnknown)` 仅在 `activeWork === null` 且用户显式确认「忽略未知状态更新」时跳过未知判定；`activeWork === true` 或停服前检查为 `BUSY` 时始终延期。确认弹窗会说明可能中断仍在进行的任务且不会自动重放。
- **提示去重**：更新延期时只显示一条状态说明，区分「运行中任务」与「状态未知」；不再同时叠加顶部 actionNotice。
- **后台更新进度（v0.27.28）**：确认「更新并连接」后立即关闭弹窗，由 `RemoteControlStore.startUpgrade(ignoreUnknown, connectAfter)` 后台执行；复用初始化进度面板（6 步 verify / node / upload / install / start / connect），Host 在升级期间通过 `/prepare/progress` 暴露 prepareInternal 进度；可切换页面、失败可重试，成功且需要连接时自动重新连接。
- **版本**：远端运行时 `0.27.6`；插件 `0.27.28`。

## 更新保证

本地包内携带精确远端运行时与版本、协议、Host 哈希、压缩包哈希清单。远端版本不匹配可观察历史，但禁止新写动作和部署。远端离线不保证即时更新，只能保证不在未经验证的旧版本上启动新任务。

更新必须用户确认。先准备并校验独立新版本，再检查 Agent、队列、发件箱、审批及媒体操作；活跃或未知默认延期，不强制停止 Bot。安全窗口备份永久数据并切换服务，健康成功后恢复准入。失败保留旧版、备份和诊断；仅确证业务文件树未变、无新服务继续写且旧包哈希仍正确时恢复旧 profile 并启动旧版，启动不冒称已健康。既有原生 owner 可在最后检查后发起外部操作，因此不承诺跨所有 Native owner 的原子维护锁。

## 完整会话与可靠恢复

远端 DB、原生日志、任务书和交付文件是权威，不需要回写本机才能完成。一个对话固定一个 Bot 和一个 Native Session，依次完成聊天、任务书、用户审阅确认、执行、交付与继续修改。首次提交即锁定目标 Spec；unknown 期间不能换目标或新 ID 重发。

写动作带 operationId、明确对话 / 创作 ID 与资源版本；同 ID 不同内容拒绝。业务变更、操作记录与发件箱在同一个 SQLite 事务提交；预先持久关联后才创建 Agent 和投递输入。执行还校验用户审阅的任务书摘要，只执行一次，不用替代 Session 掩盖恢复失败。

超时不等于失败。结果未知先查询原操作；查询只从现存 Agent Inbox / 日志被动对账，不创建或重新发送。若缺少接受证据，明确保持未知并要求核对。删除、清缓存和断开鉴权不清掉持久操作墓碑。

本地退出、取消订阅或 SSH 断开只释放观察，远端 Agent 仍运行。重连重新鉴权、建立 mux / 事件观察并读取新快照，历史按序号去重且有界。七个工具只注册在持久所属且固定 Spec 匹配的 Agent，普通 Native 会话不能通过仿造前缀获得它们；工具入口与完成写回都检查隔离状态。

## 停止、放弃与交付

「停止当前轮次」不等于清空队列，不等于停止全部外部任务。「清空待发送队列」是独立动作；「放弃创作」先写持久隔离请求，再确认目标 turn、队列与发件箱处置，最后进入真实 abandoned 终态，不伪填 completedAt。停止结果未知不标完成或放弃成功。

放弃后不接受迟到聊天、工具、执行、Skill / 媒体结果发布或旧审批，也不能继续原 creation；新需求新建对话。外部媒体任务可能仍继续计费，不能保证费用立即停止；Native owner 的手工操作属于外部边界。

任务书与交付清单使用不可变版本，数据库只发布已提交指针。业务已提交但视图失败返回已提交回执和 viewUnavailable，不诱导重执。交付预览 / 下载只读归属匹配、未归档、已执行且完成、未放弃的已索引真实文件，Host 重新检查路径与版本；旧 URL、缓存和同名修改不能绕过。删除业务记录不删除原生 Session 或文件。

## 验证状态

自动化、完整真实模型闭环、独立 SSH 初始化及真实窗口是不同证据。当前开发候选的最终验收记录见 [TESTING.md](TESTING.md)、[REMOTE-ACCEPTANCE.md](REMOTE-ACCEPTANCE.md) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；只有实际执行并保存证据的项目才能标通过，不能用空会话或 jsdom 替代完整实机验收。DSH Desktop 0.4.0-rc.1 不挂载浏览器版的远程连接 / 配对设置；真实窗口验收使用同版本官方 DSH Web 的隔离合成环境。

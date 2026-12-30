# 雕龙阁（Creator Studio）产品模型 · v0.29.1 远端 ACP 2.0 执行运行时 + 统一工作位置 / 远端配置 + Bot 直聊

> **v0.29.1 远端工作区先展示、后台刷新。** 打开远端创作页先显示 Host 或浏览器缓存的上次确认工作区，后台刷新并在输入区上方提示；Host 重启后也能先显示上次内容。完全没有缓存时先显示保留主机信息与页面结构的工作区骨架，而不是整屏「正在读取远端工作区」旋转器。
>
> **v0.29.0 控件优先与图标系统。** 配置、状态与元数据使用 Radix / UI kit 的正确控件与 Lucide 图标；简单说明收进 `InfoTip` 图标提示。远端配置页、Bot / Skill 卡片、创作页提示与工作位置弹层同步整理。
>
> **v0.28.6 托管远端连接提速。** 连接时服务元数据读取合并为一次 SSH，首次登录复用刚读取的服务令牌；`devbox2` 实测完整连接约 5.0–5.5 秒降至约 2.3 秒（多轮 2.28–3.12 秒）。
>
> **v0.28.5 ACP 会话媒体工具。** 远端 Codex / Claude Code 会话的 Studio MCP Server 补齐 4 个媒体生成工具（图像 / 视频 / 音频 / 3D）；媒体调用由远端协调器执行，复用远端 DSH 的生成模型目录与 `ARK_API_KEY` 凭据，产物写会话 `outputs/`，并按 `mediaReceipt` 幂等与终止 epoch 隔离。
>
> **v0.27.29 上下文胶囊整行完整显示。** 标题与顶部操作同排，上下文胶囊条独占标题下方整行；五个胶囊按内容宽度完整显示、不压缩截断，空间足够时自然单行、较窄窗口自然换行；移除 `>=1800px` 强制单行规则。
>
> **v0.28.4 运行时配置摘要。** 远端配置页执行运行时卡片展示已准备运行时的默认模型、默认推理强度与默认权限模式（含最大权限模式 ID），便于确认新对话的默认配置。
>
> **v0.28.3 停止清理权限。** 停止等待权限确认的 ACP 会话时，待确认权限一并取消并清理；停止后不再因残留权限请求阻塞远端更新。
>
> **v0.28.2 默认最大权限。** 新建对话的 Codex 默认 `agent-full-access`、Claude Code 默认 `bypassPermissions`（运行时目录不提供时回退 `workspace-write` / `acceptEdits`）；已准备运行时无需重新准备，旧对话保留原权限配置，需新建对话生效。
>
> **v0.28.1 运行时准备后台化。** 确认「准备运行时」后弹窗立即关闭，准备在共享 store 中后台进行；执行运行时 tab 以非模态提示显示进度 / 结果，可切换页面，返回后仍保留状态；完成后自动刷新运行时列表，失败显示原因并可直接重试。
>
> **v0.28.0 远端 ACP 2.0 执行运行时。** 远端对话可在开始前选择 DSH / Codex / Claude Code，开始后锁定；Codex / Claude Code 通过 ACP 2.0 启动远端真实 CLI，支持 Bot 设定、绑定 Skill、模型 / 推理强度 / 权限模式、任务书保存 / 完成工具、权限交互、会话恢复、待发送队列与停止。远端配置页新增「执行运行时」tab，展示运行时状态与版本并可显式确认准备（私有目录安装适配器、导入最小配置，不改系统 CLI / 全局配置）。SQLite 升级到 v6（`conversations.runtime` / `runtime_config`），新增 `conversation.runtime.set` 动作（共 26 个）。
>
> **v0.27.28 远端更新后台进度。** 确认「更新并连接」后弹窗立即关闭，更新在后台执行并复用初始化进度面板（6 步 verify / node / upload / install / start / connect），显示「正在更新远端运行时 / 远端运行时更新完成 / 远端运行时更新失败」，可切换页面、失败可重试；成功且需要连接时自动重新连接，仅检查更新时提示手动连接。
>
> **v0.27.27 远端更新未知状态处理。** 更新延期提示只保留一处；同步图片 / 音频调用的终态错误不再永久视为未知工作；旧运行时探测不把会话 `active:true` 误判为运行中；状态未知且用户确认无运行中任务时，可显式选择「忽略未知状态更新」，明确存在运行中任务时仍会延期。
>
> **v0.27.26 宽屏单行上下文胶囊。** 上下文条收紧胶囊间距至 6px、子项左右内边距至 9px；`>=1800px` 视口强制工作位置 / Bot / 模型 / Skill / Preset 五个胶囊保持一行，较窄窗口仍自然换行；不改变任何选择、菜单与数据行为。
>
> **v0.27.25 流式附件上传与交付下载。** 附件上传改为流式临时文件（`attachment.add` 的 `uploadId`），单文件上限提升到 200 MB；交付文件下载改为真正流式，单文件上限提升到 2 GB；旧 base64 JSON 兼容路径保持 20 MB。远端运行时同步提升到 0.27.5（新增上传端点与下载上限）。
>
> **v0.27.24 会话顶部轻量胶囊条（方案 A）。** 上下文条去掉大边框容器与竖线，工作位置、Bot、模型 / 推理等级、Skill 与 Preset 收进等权的浅底胶囊，每项以图标 + 小标签 + 值展示；桌面单行、窄屏自然换行，减少框内留白和换行失衡。
>
> **v0.27.23 远端待发送队列图标化。** 待发送队列的整队清空、立即追加与移除改为图标按钮 + 悬停提示，队列 Dock 使用更紧凑的头部、细线分隔与内联操作，减少文字按钮和嵌套卡片带来的视觉负担。
>
> **v0.27.22 消息 Markdown 渲染优化。** 会话消息支持安全 http(s) 图片、裸 URL / 尖括号自动链接与助手图片附件预览；标题、正文、列表、引用、表格、代码块与链接的字号、间距和视觉层级进一步优化，同时保持原始 HTML 与不安全图片地址不执行。
>
> **v0.27.21 任务抽屉交付区填充。** 「任务与交付」Drawer 展开交付文件后，交付区填满抽屉剩余高度并内部滚动，不再固定限高留下大段空白；折叠时保持收起。
>
> **v0.27.20 远端技术信息悬浮卡片。** 远端配置页的「技术信息」不再占用折叠区，改为主机名旁的 info 图标；悬浮、聚焦或点击显示信息卡片，集中展示运行时版本、协议、Node、DSH、部署身份、主机摘要、启动标识、主机 ID、接入方式与 SSH 信息，减少纵向占用。
>
> **v0.27.19 会话顶部层级优化。** 标题使用 24px 展示字体与品牌浅底「创作」眉题；上下文条改为浅底边框容器，以竖线分组工作位置、Bot、模型 / 推理等级、Skill 与 Preset；标签弱化、值强调，任务状态以按阶段着色的胶囊显示。
>
> **v0.27.18 助手输出消息独立展示。** 每条 Agent 输出消息独立成块，各自显示 sparkle 头像与 Bot 名，保持正常消息间距；不再合并连续回复，避免多段输出挤压在一起。
>
> **v0.27.17 任务与交付抽屉布局优化。** 抽屉内任务卡去外框，头部为「当前任务」+ 阶段徽标 + 任务书 / 审阅操作，任务标题在下一行以展示字体显示；远端「放弃本次创作」与终止 / 外部任务提示固定在 Drawer 底部，无内容时不渲染空 footer。
>
> **v0.27.16 远端配置页 UX 重构。** 配置页改为双栏：左侧主机栏合并已保存主机与 SSH 发现，右侧当前主机工作区展示状态、主操作、准备进度与折叠技术信息；就绪后以「模型 / Bot 副本」标签切换，减少说明文字、重复入口与上下滚动。
>
> **v0.27.15 环境准备后台任务与步骤进度。** 确认「准备环境并连接」后弹窗立即关闭，准备在后台继续，用户可切换到其他页面；远端配置页以 6 步进度面板展示检查运行包与远端环境、准备 Node、上传运行时、安装 DSH 与雕龙阁插件、启动远端服务、连接并预检，支持跳过复用、失败定位、重试与关闭；完成或失败通过 shell toast 提示。
>
> **v0.27.14 立即追加消息保持可见。** 点击「立即追加」后，消息在 DSH 当前步骤领取前以 `placement:'steering'` 留在 next-step inbox；界面把它作为待确认用户气泡显示在聊天流末尾，持久 `user/message` 到达后按消息 id 去重，不再出现「队列里消失、聊天里也看不到」的中间空档。
>
> **v0.27.13 远端待发送队列可见化与立即追加。** composer 上方用可见 Dock 逐条展示待发送消息文本与附件摘要；每条消息可「立即追加」（steer，仅当前轮次运行中可用）或「移除」，整队仍可「清空队列」。队列内容来自权威 `sessionState` 与 follow 状态帧，操作后刷新权威状态。
>
> **v0.27.12 远端会话首屏加载优化。** 打开远端会话先只读取最近 5 条消息，更早历史按页加载；follow 在后台补充最近窗口并合并已加载历史。Host 对只读会话校验复用最近确认的 Studio 快照，不再让每次状态 / 历史 / 观察请求都额外往返一次远端 `/snapshot`；未知会话与写操作仍会刷新远端状态。
>
> **v0.27.11 远端切换页面不误报空会话。** 聊天窗口按会话缓存在当前主机 store 中，切换创作 / Bot / Skill / 远端再回来时保留已加载消息；初始历史未返回前显示「正在读取对话…」，确认历史为空后才显示空会话提示，不再把「状态已返回、历史未返回」误判为空会话。
>
> **v0.27.10 远端重连时保留上次确认的工作区。** 远端连接暂时中断并自动重连 / 断开期间，如果 Host 已有缓存快照，继续显示上次确认的工作区与已加载消息，只在 composer 上方内联提示连接状态；发送、停止等写操作在连接恢复前保持禁用。需要用户处理的状态（鉴权、版本不兼容、需要更新、错误）仍显示全屏门禁并优先引导远端配置；没有任何缓存时仍显示一次加载。
>
> **v0.27.9 远端重新进入免全屏加载。** Host status 已携带上次确认的 runtime 快照；重新进入远端工作区时先用它预填本地会话 store，首帧直接渲染工作区与当前 / 最近会话，后台再刷新最新快照。只有首次进入且 Host 没有任何缓存快照、或 Host 重启后才需要显示一次加载。
>
> **v0.27.8 远端 composer 感知会话状态。** 停止与清空队列不再是常驻的长文字按钮：空闲且无队列时 composer 只保留发送；轮次运行且草稿为空时主操作变为圆形停止；运行且已有草稿时停止为紧凑图标；权威队列非空时显示带数量徽标的队列图标，点击仍确认后清空。状态来自远端 `sessionState` 与 follow 状态帧；空状态隐藏、运行态收敛、清空后立即收起。
>
> **v0.27.7 远端自动连接与不断连观察。** 正常远端路径不再要求用户每次手动连接：启动恢复上次远端位置、选择主机、从远端配置进入创作时自动探测并最多连接 3 次；失败后暂停，网络恢复、窗口可见 / 聚焦或 30s 低频探测会自动继续，显式「断开观察」则尊重用户意图。创作 / Bot / Skill / 远端之间切换只渲染视图，不触发连接；Host 在后台重建 mux，即使没有页面观察者也会自动恢复，并让 events / follow 观察流跨重连继续工作。网络、超时、鉴权、版本、主机身份、配置、未准备分别给出清晰中文原因与下一步；远端任务继续运行，远端运行时保持 0.27.4。
>
> **v0.27.6 根治超大 follow 快照断开远端观察。** 长会话的 follow 初始快照不再返回整段历史，而只取最近 15 条消息（约 1MB 量级），更早历史由 `readSession` 分页加载；mux 单消息上限提升到 16MB，单个 follow 流超限只结束该流，不再拖垮整个观察连接；ws 超大帧错误会明确显示为「远端传输超过限额」。Host 自动重连时向浏览器发送 `reconnecting` 状态，浏览器单独维护连接状态与错误，后台轮询的瞬时传输失败不再留下持久错误，恢复后自动清除并刷新。远端任务继续运行；远端运行时保持 0.27.4，无需升级。
>
> **v0.27.5 远端实时观察自动重连。** 远端任务运行期间，本地观察流可能因本地 DSH Host 卡顿触发远端 mux 心跳超时而断开；任务本身继续运行。v0.27.5 在 Host 自动退避重连（托管远端优先复用现有 SSH 隧道与凭据，约 1–2 秒恢复；失败回退完整重连），浏览器在 3 秒宽限期内不显示瞬时错误，恢复后清除观察错误并恢复 follow / events；手动「重新读取」也会真正重连。手动断开、切换主机、升级或关闭时不自动重连；远端运行时版本保持 0.27.4，已有远端无需升级。
>
> **v0.26.0 统一外壳与工作位置。** 侧栏固定为 **创作 / Bot / Skill / 远端**；顶部「本地创作 / 远端创作」横条与独立远端页面已删除。创作页上下文条最左的「工作位置」弹层选择此计算机或已保存的 SSH 主机；可保存 / 发现多台主机，但同一时间只有一个活跃远端，切换只断开旧主机本地观察、不取消旧任务、不迁移数据，旧主机对话保留在原主机。远端创作复用共享 `CreateWorkspace`，只通过适配器接入远端 API、CAS / operation / fence、草稿、交互事件与停止 / 队列 / 放弃；本地与远端仍各自保留 API、列表、草稿、附件、busy 与错误边界，不自动迁移、同步或失败回退。侧栏「远端」配置页自动读取标准 OpenSSH 配置或手动新增主机，引导连接 / 准备并连接 / 更新 / 用此主机创作，并承载远端 Bot 运行副本与显式部署；不保存密码 / 私钥、不改写 `~/.ssh/config`，继续使用系统 SSH 与严格 host key 校验。远端协议、停止 / 放弃、交付版本与未实现范围以 [REMOTE.md](REMOTE.md) 和 [REMOTE-ACCEPTANCE.md](REMOTE-ACCEPTANCE.md) 为准。

> **v0.26.1 远端升级兼容修复。** 新用户首次保存主机后可直接「准备环境并连接」并建立身份；从 v0.25.0 升级后，全新环境重装会清理失效旧身份，既有环境在健康核验后释放旧 hostHash 固定项并保留部署 / 操作命名空间；连接始终固定部署身份与主机摘要，未结算操作或核验失败时保留旧锁。页面结构与产品边界不变。
>
> **v0.27.4 修复冷会话阻塞远端升级。** 远端存在历史冷会话（Native Agent 未加载）时，不再被误判为「状态未知」而无限延期更新；新运行时正确区分冷空闲与真正运行中 / 待处理 / 未知工作，旧运行时由本地插件通过只读控制表与 DSH 会话状态确认空闲后才允许升级。升级安全边界不变：任何运行中会话、待处理或未知输入、终止请求与未知媒体任务仍会延期。
>
> **v0.27.3 远端模型配置完善。** 远端模型区从「服务列表 + 同步按钮」升级为完整配置入口：显示服务 / 模型 / 凭据概览、模型标签、接口信息与 DSH 默认模型可用性；默认模型不可用时说明原因，并可从已配置模型显式设为默认。同步弹窗用本机服务卡片与同步预览替代原生下拉，允许关闭凭据同步只同步模型配置；凭据仍不显示、不回显。远端目录解析支持 DSH `groups` / `routableProviders`，发送前校验不再放行不可用的默认模型。
>
> **v0.27.2 远端会话反馈与恢复。** 远端会话保留并显示用户消息与原生事件；模型调用失败（如远端未配置模型提供方）会在消息流中给出中文说明，不再空白。发送前校验远端模型目录，模型不可用时拒绝发送且不创建会话 / 创作、不投递输入。上次选择的工作位置会被记住：重新进入时若上次为远端，自动连接并打开最新远端对话；主机不存在时回退本地。远端模型与凭据仍属于远端 DSH，不自动复制本机密钥；但可在侧栏「远端」的「远端模型」区显式点击「同步本机模型…」，选择本机 DSH 中已配置的模型服务后，把该服务的模型配置与凭据同步到远端，无需登录远端。同步前弹窗说明将发送凭据，密钥不会显示或回显；只同步所选服务，不复制其他服务或远端会话。
>
> **v0.27.1 已选 Bot 空态整理。** 已选 Bot 后不再重复「开始创作」眉题或漂浮的居中提示：头像、`和 {Bot} 一起创作`、Bot 简介与任务书说明统一左对齐，与 composer 共用同一条 960px 轨；「更换 Bot」作为标题旁的 quiet 操作，不再孤立在右侧。未选 Bot 的 Bot 卡片选择、对话开始后的 Bot 锁定与全部产品规则不变。
>
> **v0.27.0 创作页空态优化。** 还没有消息且对话尚未开始时，创作页先用「开始创作」Hero 展示所有可用 Bot：每张卡片包含头像、名称与简介，点击即可选择并进入该 Bot 的创作；已选 Bot 后显示摘要与「更换 Bot」，输入区就绪。未选 Bot 时不再重复静态提示；对话开始后 Bot 锁定等产品规则不变。
>
> 面向一人内容工作室的 **DSH 原生会话创作入口**。
>
> 不是 AI 写手，也不是自动发布器；不保存最终稿件，不做内容库。
>
> v0.19.0 起是 **Bot 直聊**：**一个对话固定一个 Bot**；聊天、任务书、确认后的执行与继续修改都在**同一条 DSH 原生会话**里完成。旧的主 Bot / 子 Bot、主 Bot 总控、工作台、主 Bot 模型位、审批卡与平台对象已经整体移除。v0.19.1 把审稿 Skill「小红书发布合规与限流应对」纳入内置 Skill 种子并给现有 v4 库幂等补齐。v0.20.0 增加会话上下文条：选中 Bot 后展示当前有效模型 / 推理等级与绑定 Skill，并允许在首条消息前按会话覆盖模型 / 推理等级；不修改 Bot 默认，不改变其他对话。v0.21.0 精简内置 Skill：不再内置来源核查、母稿结构、小红书语感、小红书图文格式、X thread 格式、封面简报、视频分镜；保留 B 站视频策划、审稿红线、小红书发布合规与限流应对与 4 个生成 Skill，并把链接深读 · 小红书图文与 Agent Harness研究员 Bot 纳入内置。v0.22.0 只重排创作页：当前对话 / 任务书标题成为 H1，Bot / 模型 / Skill 上移到标题下的上下文条，助手消息去卡片化，任务条当时放在 composer 上方（v0.23.0 已移入顶栏任务入口 + Drawer），composer 只保留输入、附件、清空与发送；后端、数据与模型注入不变。v0.23.0 把常驻任务条移出主对话，改为顶栏「任务」入口（阶段 + 交付数）打开「任务与交付」Drawer；数据、动作、工具、模型注入不变。v0.22.1 是防溢出加固补丁：仅给 `.cs-mainChatLog` 加 `overflow-x: hidden` 并补 design contract 断言，数据、动作与模型注入不变。v0.24.0 彻底移除「B 站视频策划」与「审稿红线」两个内置 Skill：新库 5 Bot / 6 Skill，4 个领域 Bot 初始不绑定 Skill；旧 v5 库加载时按 ID 或 slug 清理这两个 Skill 及所有 Bot 的对应绑定。本文只描述当前模型；v0.18 及更早的产品说明作为历史记录保留在 git 与 [TESTING.md](TESTING.md) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 的旧章节，不再指导实现。

## 1. 为谁解决什么问题

独立创作者、小团队的内容负责人常常在两处来回：在 Studio 里整理「这次到底要写什么、让谁写、写成什么样」，再切到 DSH 会话里实际写。旧做法会在「总控派发 + 任务书会话 + 执行会话」之间丢掉上下文，也会让用户面对多个 Bot、多张确认卡和多条会话。

v0.19.0 把这一切压回一个对象：**对话**。用户选一个 Bot，打开一条 DSH 原生会话，直接对 Bot 说出想法；Bot 在同一条会话里理解目标、保存任务书、等用户确认后执行、完成后继续接受修改。Studio 只做入口、任务书确认与状态记录，不另建 Agent loop，也不复制稿件。

## 2. 核心对象与关系

```text
Bot (RoleProfile)
  ├─ name / description / instructions
  ├─ execution { environmentId: 'dsh', agentId: string | null }
  ├─ model: TextModelSelection | null   （null = 跟随 DSH 默认）
  └─ skillIds[] ── stable Skill 文件夹（只在绑定时进入会话）

Conversation（一个对话固定一个 Bot）
  ├─ botId (null = 还没选；首次发消息前必须选)
  ├─ sessionId ('' = 尚未开始；非空后 Bot 锁定)
  ├─ modelOverride? { mode:'default' } | { mode:'custom', model }（缺省跟随 Bot 默认；非空后模型锁定）
  ├─ agentPreset, title, titleEdited, archivedAt?, createdAt/updatedAt/lastActiveAt
  └─ 1──0..1 CreationRecord
        ├─ idea / roleId / roleName / attachments[]（首条消息所带附件）
        ├─ brief: TaskBrief | null（Bot 通过 creator_studio_brief_save 保存）
        ├─ executedAt?（用户「开始创作」触发 creation.execute）
        ├─ completedAt?（Bot 调用 creator_studio_execution_complete）
        └─ 运行时 artifacts[]（仅未归档且已完成时由 Studio 索引，不在 DB）

pendingAttachments[]（按 conversationId 归属；snapshot 只暴露当前对话）
StudioData  = roles / skills / creations / conversations / activeConversationId /
              pendingAttachments + 运行时 executionCatalog / artifacts
```

- **一个对话最多一个 Creation**：`creations.conversation_id` 在 SQLite 唯一，Zod 也拒绝重复；`creation.execute` 与 `brief.submit` 在 `executedAt` 之后都被拒绝。
- **状态没有单独字段**：对话 / 任务阶段由 `sessionId`、`brief`、`executedAt`、`completedAt`、`archivedAt` 以及 DSH 运行态 (`chat.running`) 推导。UI 任务卡阶段：待确认 / 执行中 / 已完成。
- **模型 route**：`Conversation.modelOverride` 缺省时跟随 `role.model`（Bot 模型为 null 即跟随 DSH 默认）；`{mode:'default'}` 显式跟随 DSH 默认（不受 Bot 默认影响）；`{mode:'custom', model}` 固定为自定义 provider / model / reasoningEffort。标题下上下文条显示、聊天启动 / 恢复与 `creation.execute` 都使用同一个有效 route。覆盖只属于当前未开始对话，不修改 Bot 的默认；首条消息后锁定，切换 Bot 清空覆盖。
- **数据**：SQLite `user_version = 6`，5 张表 `bots / skills / conversations / creations / pending_attachments`，`conversations` 有可空 JSON 列 `model_override`、`runtime`、`runtime_config`。v4 / v5 库加载时在事务中无损迁移到 v6（保留全部业务数据），并幂等补齐内置审稿 Skill；旧 v1–v3（含 7 表 v3）及更早库、旧 `studio.json` / `memory.json` 不读取、不迁移。新库 seed 5 Bot / 6 Skill（内置审稿「小红书发布合规与限流应对」+ 内置写作「链接深读 · 小红书图文」+ 4 生成），0 conversation / 0 creation；4 个默认领域 Bot 初始 `skillIds` 为空；内置 Agent Harness研究员默认绑 `xhs-publish-guard`、`xhs-deep-read`、`image-generation`，其余内置 Skill 默认不绑定。旧 v5 库加载先由 `removeRetiredSkills` 按 ID 或 slug 删除 v0.21.0 遗留的 B 站视频策划 / 审稿红线（含被改过 ID 或 slug 的副本），并从所有 Bot 的 `skillIds` 移除对应引用、递增受影响 Bot 的 `revision` 与 `updatedAt`；未命中不写库，重复加载幂等。随后仍幂等补齐缺失的 xhs-deep-read Skill 与 Agent Harness研究员 Bot；同 ID / slug 的 Skill、同 ID / 名称的 Bot 保留用户版本。其他历史 Skill 副本（来源核查 / 母稿结构 / 小红书语感 / 小红书图文格式 / X thread 格式 / 封面简报 / 视频分镜）不自动删除。

## 3. 用户流程

1. **入口与工作位置**：侧栏 **雕龙阁 → 创作**（全局导航 创作 / Bot / Skill / 远端）。创作页顶部：「创作」眉题 + 当前对话 / 任务书标题 H1，标题下的上下文条是 **工作位置 / Bot / 模型 / Skill**（远端当前对话另有 Preset），右侧「新对话 / 有任务时的任务入口（阶段 + 交付数） / 对话 / 在 DSH 中打开」。工作位置弹层默认「此计算机」，可展开 SSH 主机列表、选择已保存主机或进入「管理远端…」；切换位置不移动已有对话，远端未就绪时在统一创作页内给出连接 / 管理引导。
2. **对话、Bot 与模型**：标题下的原生 Bot 选择器必选；未选不能发送。选中后同一上下文条显示有效模型 / 推理等级与 `Skill N 个` 摘要（可展开名称与说明）；首条消息前可通过模型菜单选择模型与推理等级，或恢复 Bot 默认 / 显式跟随 DSH 默认。写想法、加附件、发送；首条成功消息创建该对话唯一的 DSH 原生会话与唯一 creation，并把 Bot 与模型锁定；之后这条对话只能继续这个 Bot 与模型 route。
3. **任务书**：随时聊天；需要正式产出时，Bot 在同一会话里整理并调用 `creator_studio_brief_save` 保存任务书。顶栏「任务」入口出现并显示「待确认」，打开 Drawer 可预览任务书、打开审阅并修改标题 / 正文。
4. **确认并执行**：只有用户点「开始创作」才触发 `creation.execute`。Host 写入 `briefs/<creationId>.md` 并在同一条会话里发送执行提示；顶栏任务入口与 Drawer 内任务卡变为「执行中」。
5. **完成**：Bot 完成后调用 `creator_studio_execution_complete`，可带 `deliverables`。Host 幂等写 `completedAt`，索引交付文件；顶栏任务入口与 Drawer 内任务卡变「已完成」，展开「交付文件 N」预览 / 下载图片、Markdown、文本。
6. **继续修改**：执行中或完成后，在同一个对话里继续发消息即可。同一会话继续，不重写任务书、不新建 creation、不需要再次确认。
7. **生命周期**：顶栏「对话」Drawer 有进行中 / 已归档分段，支持切换、inline 重命名、归档、恢复、删除确认。删除前必须先归档；删除只删 Studio 记录与待用附件，不动 DSH 原生会话 / 附件。
8. **方法与模型**：Bot 页管理领域 Bot 的设定、Agent preset、默认模型服务 / 模型 / 推理等级与 Skill 绑定；Skill 页管理可复用的 Agent Skills 文件夹（作者会话、上传、发布、回滚、A/B）。对话默认沿用 Bot 的默认模型 / preset / 绑定 Skill；在标题下模型菜单中做出的覆盖只属于当前对话。

## 4. 边界与不变量

- **一个对话固定一个 Bot**：首条消息前可选、可改；有 `sessionId` 后锁定；换 Bot 必须新建对话。`conversation.bot.set` 与不匹配的 `conversation.chat.botId` 返回 `INVALID_STATE`。
- **模型覆盖是会话级**：`conversation.model.set` 仅修改未开始（`sessionId` 为空）的当前草稿；已开始 / 已归档 / 未选 Bot 都拒绝。`model` 缺省 = 恢复跟随 Bot 默认，`model:null` = 显式跟随 DSH 默认，对象 = 自定义 route。切换 Bot（`conversation.bot.set` 或首条 chat 的 botId 变化）会清空覆盖；同一 Bot 重选保留。Bot 默认与 Conversation 的覆盖在 `StudioData` 中同时可见。
- **一个对话最多一个 Creation**：不新建「第二个任务」，没有重新执行 / 重开动作；完成后继续修改仍是同一个 creation。
- **同会话**：任务书保存、用户确认后的执行、继续修改都在 `conversation.sessionId` 的 DSH 原生会话里；没有独立任务书 / 执行会话、没有主 Bot 总控、没有 job / approval 状态机、没有主 Bot 授权卡。
- **归档保护**：对话存在待确认任务书或执行中的创作（`brief || executedAt` 且无 `completedAt`）时 Host 拒绝归档；当前对话仍在回复时 UI 也禁用。归档当前对话会回退到最近活跃的另一条。恢复只清 `archivedAt`，不自动选中。
- **删除**：界面只在已归档列表提供；Host 也拒绝「已开始且未归档」的删除。删除只移除该 conversation、其 creation（含附件元数据）和该对话的待用附件；**不删除** DSH 原生会话、DSH 附件、`briefs/` 任务书文件、`sessions/` 或 `outputs/` 产物。
- **引用保护**：仍被任一对话（含已归档）引用的 Bot 不能删；至少保留一个 Bot；仍被 Bot 绑定的 Skill 不能删。
- **工具 / 动作**：Host 工具恰好 7 个（`creator_studio_brief_save`、`creator_studio_execution_complete`、`creator_studio_skill_save` + 4 个媒体工具），只在雕龙阁自己的 Agent scope 可见；ACP 会话的 Studio MCP Server 暴露其中 6 个（任务书保存 / 完成 + 4 个媒体工具，不含 `creator_studio_skill_save`）；动作 26 个（含 `conversation.model.set`、`conversation.runtime.set`），全部经 `StudioEngine.dispatch`。没有 `main.*`、主控 / 批准 / 执行 / 发布 / 记忆写入工具，也没有旧 draft / attachment alias。
- **Skill**：Agent Skills 标准文件夹；只有 `role.skillIds` 的 stable 版本进入会话。新建或恢复持久 Bot 会话时用 `.creator-studio/skills.json` manifest signature 同步：无变化 no-op，绑定变化清理旧目录并重建；preset 不支持原生 Skill 时用 stable 全文内联。Skill 写入只来自 Agent 作者会话或上传，UI 只读。
- **附件**：DSH `attachments` 服务保存二进制与准入；Studio 保存元数据与引用。每个对话最多 8 个待用附件、单个 ≤200 MB；上传通过流式临时文件 + `attachment.add` 的 `uploadId`，旧 base64 JSON 兼容路径 ≤20 MB；按 `conversationId` 隔离；发送时进入同一 DSH 会话并从未发送列表移除。服务缺失时明确报 `ATTACHMENTS_UNAVAILABLE`。
- **交付文件**：仅未归档、已执行且已完成的 creation 才索引运行时 `artifacts`（图片 / Markdown / 文本 / other）；清单在 `<会话目录>/.creator-studio/deliverables.json`，字节不进 Studio DB，只通过同源 `/creator-studio/api/artifact` 按已索引相对路径提供流式预览 / 下载（realpath 不越界，单文件下载上限 2 GB）；远端交付文件经 Host 流式透传。归档后不展示；删除不删文件。
- **记忆与模型**：长期记忆归官方 MemOS 插件；Studio 不维护自研记忆 store / 审核 UI，只在对话 Drawer footer 提供 MemOS Viewer 外链。模型目录 / 推理等级 / 凭据来自 DSH；Bot 模型未配置时跟随 DSH 默认；上下文条的会话覆盖优先于 Bot 默认；Skill 创作 / A/B 用 DSH 默认模型。
- **数据**：本地 SQLite + Drizzle（WAL），只经 engine 写入；当前 v6，v4 / v5→v6 自动无损加法迁移，旧 v1–v3 与旧 JSON 不迁移。`StudioData` 不含旧 mainBot / jobs / approvals / creationDraft / channels / memories / version。
- **工作位置与远端边界**：每个对话固定属于本地或当前活跃远端，不迁移、不同步、不自动回退；远端配置页可发现 / 手动添加多台主机，但同一时间只连接一个活跃远端。切换主机只断开旧主机的本地观察，不取消旧主机任务；旧主机对话保留在原主机，切回并重新连接后可继续查看。远端配置页读取标准 SSH 配置不读私钥 / 密码、不改写用户 SSH 配置；准备 / 启动 / 更新 / 移除与远端 Bot 部署都需显式确认。

## 5. 不做 / 未实现

不做内容库、审稿、最终确认、导出 ZIP、素材库、独立媒体库、平台 / 渠道对象、自动发布、定时任务、多人审批、成本账本、跨设备同步、模板市场、导入 Markdown / DOCX 为稿件、任意工具白名单、本地执行环境派发（Claude Code / Codex 仅支持远端 ACP 2.0 会话）、多用户 / 权限、审计导出、内容历史版本、自研长期记忆。四个媒体工具生成的文件只在会话工作目录，不自动发布。

## 6. 当前验证状态

- **已通过（自动化 / 静态）**：当前 **42 test files / 383 tests**、覆盖率（statements 96.94% / branches 90.35% / functions 98.34% / lines 98.74%）、typecheck、build、设计契约 `test/design-contract.test.ts` 7/7、Promptfoo 离线 golden 6/6（44 assertions）与 bench 8 个操作。具体数字以 [TESTING.md](TESTING.md) 的 v0.24.0 段为准。
- **已通过（官方 v0.24.0 包真实窗口）**：官方包安装后首次打开雕龙阁，旧 live 自动从 8 Skill / 4 个领域 Bot 旧绑定清理为 6 Skill / 0 绑定；Skill 库 6/6 不再出现「B 站视频策划」「审稿红线」，领域 Bot 编辑已选 0/6，Agent Harness研究员编辑已选 3/6，合成对话上下文条显示 Skill 未绑定；4 张 2193×1557 官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0240-manifest.json](screenshots/v0240-manifest.json)。窗口只读、未发送付费模型消息；live 5 Bots / 6 Skills / 2 conversations / 2 creations 保留，active 为用户原对话，合成对话归档。
- **历史（官方 v0.23.0 包真实窗口）**：当时在真实 DSH Desktop 窗口验证主对话不再常驻任务条、顶栏「任务 已完成 1」入口打开「任务与交付」Drawer、任务书预览 Modal 叠层并在关闭后返回 Drawer、`交付文件 1` 默认收起 / 展开后显示 `上下文工程简介.md` 与预览 / 下载图标；4 张 2193×1557 官方截图与逐图哈希见 [v0230-manifest.json](screenshots/v0230-manifest.json)。v0.23.0 的官方证据不再代表 v0.24.0 的界面。
- **历史（v0.21.0）**：官方 v0.21.0 tarball（SHA-256 `7225f88a…3ab07`）在真实窗口验证了 8 个内置 Skill / 5 个内置 Bot 的清理与补入、Skill 文件与 Bot 绑定；5 张截图与逐图哈希见 [v0210-manifest.json](screenshots/v0210-manifest.json)。
- **历史（v0.20.0）**：官方 v0.20.0 tarball（SHA-256 `954f5978…e191d01`）在真实窗口验证了 composer 上下文条、模型与推理等级菜单、High 覆盖持久化 / 恢复 Bot 默认和 live v4→v5 迁移；8 张截图与逐图哈希见 [v0200-manifest.json](screenshots/v0200-manifest.json)。
- **未在真实窗口覆盖**：v0.24.0 未发送付费模型消息，未在窗口手测新建库首次 seed、Skill 上传 / 发布 / 回滚 / 删除、Bot 保存、待回答弹窗、归档保护、发送后真实模型路由、附件 / 媒体 / MemOS 联动与窄屏 / 深色 / 英文 / 键盘与读屏全流程；这些边界由自动化回归覆盖，不能称为真实窗口手测（详见 UI-ACCEPTANCE 的「未验证 / 边界」）。v0.23.0 及更早的自动化与窗口验证保留为历史，旧截图 / manifest 不能当作 v0.24.0 的当前证据。

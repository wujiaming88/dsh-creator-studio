# 01 · 调研报告

> 调研日期：2026-12-16
>
> 问题：本机 Grok Bot 实际怎么被使用？DSH 能承载到什么程度？已有插件能复用多少？渠道侧真正需要做的是什么？
>
> 术语：`Grok Bot` 是被调研的外部产品专名，保留原名；本报告按工作台的新术语，把其内部所谓 Bot 对象统一称为「岗位」。

## 1. 调研方法与边界

- **Grok Bot**：只读检查 `/Applications/Grok Bot.app/Contents/Info.plist`、`Resources/app.asar` 的顶层结构和本机 `~/Library/Application Support/Grok Bot/sand-client-persistence` 中非密钥的 roster / sidebar / transcript 记录，并观察了正在运行的界面。没有读取 `sand-secrets.json`、Cookies、账号 token，也没有调用 Grok Bot 的私有接口。
- **DSH**：以当前运行的 **0.3.0-rc.2** 为准，使用 `cordis_inspect` 查看实时 Service / Slot，再读安装包内的 README、源码与文档。没有把源码 checkout 或记忆中的旧版本当作事实。
- **插件生态**：读取 `dshopen.org/index.json`（1,702 个条目）与 jsDelivr 索引，按「自媒体 / 渠道 / 视频 / 生图 / 工作流 / 发布」筛选后，逐个核对候选项目的 README、package.json 和许可证。
- **平台侧**：用户已确认本阶段**不需要打通平台发布**；调研发现在平台风格、格式与合规上有直接影响的约束，不把发布 API 当作前置条件。

---

## 2. 本机 Grok Bot 的使用基线

### 2.1 应用与数据

| 项 | 值 |
|---|---|
| 应用 | Grok Bot 1.11.1，`com.anysphere.sand` |
| 包描述 | `Grok Bot desktop agent`，Electron 应用，主入口 `dist/electron-main/main.cjs` |
| 本地持久化 | `sand-client-persistence/` 下以 base32 编码 key 的 `.blob` 文件，值形如 `{schemaVersion, value}` |
| 可读到的结构 | roster（岗位花名册）、sidebar sections、account slot、transcript replicas（会话尾部）、云 Agent 信息、UI 状态等 |
| 当前 roster | 16 个岗位 |
| 本地 transcript 副本 | 20 份，多出的几份属于已不在当前名单中的旧岗位（例如「AI 晨报」） |

只读核对时能确认：Grok Bot 的岗位是带名字、头像、描述、会话和记忆的独立对象；侧边栏分组中包含 `redbook` 与 `xiaomei`；transcript 中包含 `send-message`、`message`、附件、交互卡片和 `automation-changed` 等事件。可见它已经在用「岗位名单 → 分组 → 会话 → 自动化」的组织方式，而不是一个单会话助手。

### 2.2 与自媒体直接相关的岗位

以下来自本机 roster 的 name/description 和最近会话，不涉及凭据或云端完整历史：

| 岗位 | 它实际在做的事 | 对工作台的要求 |
|---|---|---|
| **X到小红书同步** | 每天上午约 10 点做泛 AI 速递小红书；多源采集；标题「今日AI速递」；结构化卡片 + 疏朗正文；合规复述；指定账号发布 | 多源输入、时效性、渠道化卡片、定时、账号风格、去重 |
| **YT到小红书** | 把 YouTube 内容做成小红书图文；真实视频帧 + 示意图；标题、正文、配图 | 视频转图文、截图/帧资产管理、来源与版权记录 |
| **github到小红书** | 读 README 与目录结构，再按小红书风格产出图文；配图使用架构图/流程图/亮点图等 | 深度调研、长文/代码仓理解、图解渲染 |
| **周报定时任务 / 周报到小红书** | 把每日入库的研究周报母稿提炼成 8–15 张信息卡并发布；有下午 15:00 左右的定时安排；要求同主题避免重发 | 母稿 → 渠道变体、定时、去重、来源追溯 |
| **短视频制作师** | 标题、口播脚本、封面、分镜、关键帧与视频；现有规则提到用 gpt-image-2 默认 9:16、1152×2048、high，并接 Seedance；默认画面比例与禁用词有约定 | 媒体生成适配、视觉规范、视频分镜、模型/提示词配置、成本控制 |
| **小红书运营专家** | 发布前审稿：只判 A/B 级硬问题，其余建议放行；只审不发布；对「AI 合成内容」勾选等发布设置做检查 | **审稿岗位与人工批准分离**；硬错误/建议分级；审稿规则版本化 |

同一台机器还有「技术负责人」「AI技术研究专家」「开源/闲鱼」「课程/抖音运营」「课件逐字稿」「iOS」「GitHub Pages」等岗位。它们证明 Grok Bot 同时承担了通用个人助理与业务工作台的角色，**不属于本次自媒体工作台必须复刻的范围**。

### 2.3 从真实使用中提炼出的产品约束

1. **「岗位 + Skill」是主工作单元。** 例如制作岗位维护 `github-to-xhs`、`xhs-codex-production`，审稿岗位维护 `xhs-prepublish-review`、`xhs-throttle`。如果工作台只有「一个输入框 + 一段提示词」，会丢失用户已经建立的生产知识。
2. **技能必须能按岗位隔离。** 制作岗位不应默认加载审稿规范；反过来审稿岗位也不应改写制作规范。共享的只有被明确允许的账号规则、品牌知识或项目事实。目录隔离还需要配合工具读边界：DSH 普通文件工具不限制读，不能把「没给它 Skill 目录」当成权限隔离。
3. **稳定规范与临时决定要分层。** 用户明确要求过「选题和发布频率由用户当场定，不要写进审稿技能/记忆/routine」。因此：固定规范进 Skill，某次任务的目标/频率/取舍进运行输入（Brief），两者不能混。
4. **审稿 ≠ 批准，更 ≠ 发布。** 审稿岗位做标准检查；发布前仍需人明确确认。生成流程不应偷偷越过这一步。
5. **定时不是简单的 cron。** 它需要和「已发过什么」「同题是否重复」「今天是否和另一个频道撞题」联动；运行前要读最近的产物。
6. **模型/工具规则会迭代。** 例如生图工具从 Seedream 切到 gpt-image-2、比例从方图改到 9:16。因此渠道、岗位、Skill 和 Prompt 都要有版本，旧内容不能因新规则改变含义。
7. **协作是交接不是群聊。** 用户当前主要靠 @ 某个岗位并转达审核意见来交接；工作台需要把交接关系显式化，而不是依赖复制聊天内容。
8. **用户补充：模型不只一种，而且会经常换。** 可能接入图片、视频、语音、3D 生成模型。模型名、能力边界和价格不能写死在岗位/Skill 里；需要把「要什么能力」和「这次用哪个模型档案」分开，并让旧运行可追溯。
9. **用户补充：Skill 会经常修改。** 如果每改一句话都要求重新发布岗位和流程，Skill 就会退化成不敢动的文档；但直接原地改又会让旧运行漂移。因此要有低摩擦的草稿/发布/回滚，以及运行开始的版本快照。
10. **用户补充：Skill 还需要调试。** 改得快还要看得清：一次试跑不只是给结果，还要能看懂模型看到的上下文、可见/实际读取的 Skill、工具调用、失败位置、输出差异和花费。Skill 是自然语言规则和工具编排，不是可逐行断点的普通源代码。

### 2.4 短期替换的边界

**要替换**：上述与内容生产相关的 6 类岗位的工作流，尤其是「来源 → 母稿 → 小红书/多渠道素材 → 审稿 → 导出」这条主线。

**暂不替换**：通用云电脑、跨应用登录与填写、邮件/日历/IM/电话、支付/密码库、课程与闲鱼运营、iOS 开发、站点维护等。Grok Bot 官方文档也把这些作为其核心能力；它们不是自媒体工作台的差异化，不应拖慢 M2。

**迁移原则**：不依赖 Grok Bot 的私密数据。可复用材料通过用户主动导入或重建；先重建最重要的 3–6 份 Skill 和 2 条流程，再根据跑起来的结果扩充。

---

## 3. DSH 扩展面核对

### 3.1 页面与 UI

- 实时 `Slots.listSubTree` 中存在 `main` 和 `sidebar.panellist`。当前「自动化任务」页的官方 `dsh-client-ui-schedule` 正是通过 `ctx.slots.inject('main', ...)` 与 `sidebar.panellist` 注册页面与入口，说明侧栏一级页面 + 主面板是当前产品支持的形态。
- 第三方插件不需要 fork Web UI。可以按官方装饰模板打包 `client.js`（`window.__ModuleLoader__.load`），通过 `ctx.slots.register` 注册；组件用宿主主题 token 和 locale 服务，不直接 import DSH Client 内部组件包。
- 如果想扩展示例，现有 `dsh-media-desk` 也证明了在 `sidebar.panellist` / `main` 挂完整工作台页的路线在 DSH 0.3.x 可用。

**设计结论**：工作台作为 DSH 一级入口，内容在 `main` 面板中；不另起独立浏览器页面，不写第二套导航壳，聊天回到 DSH 原生会话。

### 3.2 Host 与 Client 的通信

当前 DSH 的内部业务服务使用 Typert `@Remote` 生成 Host/Client 契约；这是应用自带包最顺的方式，但给独立插件用会引入较重的生成链。第三方插件已经有一条更轻的可行路径：

- Host 插件用 `ctx.webServer.register({ kind: 'prefix', path: '/...', auth: 'required', handler })` 注册路由；
- 路由默认要求 DSH 的 Connection 鉴权，handler 会收到已认证的 `peer`；
- `dsh-media-desk` 2.9.0 的 `src/host.js` 就使用 `ctx.webServer.register({ kind: 'prefix', path: '/media-desk', auth: 'required', ... })`，并在 handler 里再做请求校验；
- Client 用同源 `fetch` 调用并订阅进度。

**设计结论**：主插件使用一个认证前缀路由 `/creator-studio` 作为 UI ↔ Host 数据通道；不在浏览器直连模型/媒体提供方，不把凭据暴露给前端。Typert Remote 可在未来需要与应用内服务深度互操作时再考虑。

### 3.3 岗位与 Skill 的技术承载

这是整个方案最关键、也最需要 Spike 的部分。

**已核对的接口与实际行为**

- `dsh-agent-preset` 声明 Agent 的组成：`persona`（系统提示）、工具包、Skill 提供者、压缩等；每个预设是一个独立的 composition。
- `agentPresets.register(definition)` 是实时 Service 上的公开方法，可被插件调用；注册后可创建记录 `agentPreset` 的会话。
- `dsh-skill-filesystem` 支持 `customSkillDirs` 和 `includeDefaultRoots`（默认 `true`）。把它设为 `false` 并只指向某岗位的目录，可以在**该 Preset 的范围内**只发布这些 Skill。
- 官方 `standard` preset 使用同样的结构（只是配置了全局技能目录）并挂载 `dsh-tool-skill`；说明「Preset 内 Skill 提供者 → Skill 消费者」是官方已用的组合。
- `sessionController.create({ cwd, agentPreset })` 可创建指定预设的会话；`sessionController.prompt`、`wait`、`cancel` 和 state/events 接口支持程序化运行与回收。

**据此形成的机制**

1. 工作台里的岗位记录是源数据；修改岗位产生新 revision。
2. Host 把岗位 revision 与**运行开始时解析出的 Skill revision 集**编译成一个受控 Agent Preset：固定人格、只含本次解析 Skill 的目录、工具白名单、LLM 路由与输出契约。绑定默认跟随 Skill 的 stable，也可固定版本；发布 stable 后下一轮自动解析到新组合，无需新岗位 revision。普通内容岗位不给通用文件读工具或 shell；旧编译产物在 Host 重启后、恢复会话前要重新注册。
3. 流程节点按岗位版本创建 DSH Session 运行，记录 session id。会话日志继续作为运行的真实轨迹。
4. 不把「Skill」当成纯提示词拼接；Skill 是带版本的目录包，通过 DSH 的 Skill 工具按需加载。

**为什么不用「全局 Skill + 在提示词里告诉模型只用某几个」**

因为模型可能看到但被要求忽略其它岗位的 Skill；这不是能力边界。我们要的是**Skill 目录只发布本岗位的 Skill**，同时**没有通用文件读取/shell 去读到别的目录**。已核对安装版 `dsh-fs-sandbox` 文档：它只限制写，读、列目录、metadata 不限制，所以后者不能靠它来保证；这是目录可见性 + 工具范围，不是 OS 级保密。

**待 Spike 验证的点**

> 本节已核对 Service 与方法存在、官方预设提供了同类组合，但**尚未在本次只读调研中动态注册并运行**。因此实施第一步必须做真实原型：
>
> - 动态注册→新建会话→确认 Skill 目录过滤 → dispose 清理；
> - 用每个已启用工具按路径读另一岗位的 Skill 文件，验证负例；检查实际工具清单不含通用读/shell；
> - 预热后会话可见的 `skill` 目录与系统提示是否符合预期；
> - Preset 频繁变更时的旧会话保留、资源释放与启动顺序；重启后重注册旧 revision 再恢复会话。
> - 发布 Skill stable 后，新运行解析到新 revision；固定版本和旧运行保持旧版；回滚只影响之后的新运行。
>
> 如果其中任一环不成立，降级方案是「静态岗位模板」，而不是把 Skill 隔离交给提示词保证。

### 3.4 流程执行与恢复

- DSH 有 `sessionController`（创建/提示/等待/取消/观察）与 `agentPresets`，可以把 Agent 步骤作为受控子运行。
- 有 `storageDomain`：schema 校验、按表 KV、同步读、写入完成即持久、变更事件；适合放工作台的查询投影/索引。它**没有跨表事务、二级索引**，所以不作为运行状态唯一真源；运行事件写用户目录的追加日志，索引可重放重建。
- 有 `schedule`：支持 at/every/daily/weekly/cron/rrule，默认交付到一个现有会话或新建会话；持久化任务但需要 Host 在线，重启后重复任务只补最近一次错过的触发。契约是**投递至少一次、无失败重试、回执入库不等于会话执行了工具**；服务公开 `history(...)`/`lastDelivery`。因此定时触发由 Host 的 TriggerWatcher 读回执后直接调用 RunCoordinator，不以「调度会话里的模型会去调启动工具」为依赖；任务仍可见于 DSH 自动化任务页。
- 有 `jobs`：适合附着在某个会话下、由控制器可取消的后台命令，但其所有者是 Session；工作台跨会话、跨步骤的流程运行不适合直接拿它当主数据库。
- 有 `workflowEngine`：是 PTC/脚本式工作流，启动时要一个父 Agent，脚本由模型发起；适合 Agent 自己编排的子任务，不等于可给普通用户编辑并持久恢复的素材流引擎。

**设计结论**：工作台自己实现一个薄而明确的 `RunCoordinator`：状态机 + 版本化 stages + 步骤记录 + 人工闸门 + 恢复策略；每个 Agent 步骤调用 DSH Session，定时沿用 DSH Schedule 的可见任务但由 Host 读回执启动。这样把「确定性控制面」和「智能执行面」分开。

### 3.5 数据与文件

- `storageDomain` 可放工作台的查询索引/投影（内容、步骤的列表与搜索等），但内容 revision、运行事件、审批和费用以用户目录中的文件和追加日志为真源；删除索引后可以从文件和事件重放恢复。
- DSH `attachments` 面向会话图片/附件，不宜作为工作台素材库的二进制存储；素材应留在用户工作目录中的普通文件，界面通过文件路径 + manifest 引用。
- 工作区文件、图片和视频需要独立于 DSH session 存活；卸载插件不能丢素材。因此「文件系统是真源，数据库是索引」是设计底线。
- 运行状态要能表达「运行中 Host 挂掉」：重启后步骤进入 `interrupted`，保留已产出的文件与会话链接；不会自动重跑付费生成，除非用户确认或策略明确允许幂等重试。

### 3.6 DSH 原生聊天与定时

- 岗位的常规对话应直接打开 DSH 原生会话；工作台不需要重造消息列表、工具调用卡片、停止按钮。
- 定时任务可以在 DSH 现有自动化任务页可见（使用同一 Schedule 服务），也可在工作台看运行结果；不要让用户在两套互不相通的定时系统里找任务。
- 会话标题可派生自「岗位名 · 项目名」；工作台按钮负责导航到该会话。

### 3.7 模型与媒体能力（本轮补充核对）

本轮实时读取安装版 **0.3.0-rc.2** 的 Service 目录和相关契约，未安装或调用任何模型供应商：

- `llm` 是对话模型的适配器注册表与流式调用 API，有 provider 目录、可配置 provider、模型发现等入口；模型输入可含图片，但这是理解图片，不是图片生成。工作台文字/Agent 应继续走它。
- `textToSpeech` 是语音合成注册表：可 `register` 提供方，`snapshot`/`follow` 观察可用性，`resolve` 捕获当前选中的提供方与音色，`synthesize` 输出音频流。提供方元数据包含语音列表、字符上限与音频格式，服务当前选择是全局设置，没有在调用里直接指定另一提供方并自动回退的参数。
- `speechToText` 是语音转写注册表：有提供方列表/快照、`configure` 选择、`prepare` 准备与 `resolve`/转写入口，同样保留当前选择的提供方。
- Service 目录中**没有发现**通用的图片生成、视频生成、3D 生成注册表/服务。

**设计结论**：文字和语音复用 DSH 原生能力及设置；图片/视频/3D 由工作台定义统一的能力槽位、模型档案与异步适配器，不假装宿主已支持。无论原生还是适配器，运行都必须记录实际解析到的模型/提供方；两者都不能在没记录的情况下静默换模型。但「运行开始冻结、只影响下一轮」只对工作台托管的槽位成立：DSH 的 TTS 当前选择是全局设置，已开始的运行若在闸门后继续，后续调用可能跟到新设置；文字模型是否可按运行固定仍需另行验证，因此宿主托管部分按每次调用记录，不承诺运行级 pin。

**未验证**：DSH 当前是否配置了可用的 TTS/STT 提供方及其价格；按次切换语音提供方与并发调用的宿主行为；任何图片/视频/3D 供应商的账号、接口兼容性、价格与生成质量。这些要由 M0/S7 与真实凭据确认。

### 3.8 Skill 调试可用的 DSH 观测面（本轮补充核对）

为确认「Skill 调试」不用改 DSH 内核，本轮只读核对了两组运行时契约（安装版 0.3.0-rc.2）：

- `sessionQuery` 提供 `readSession(sessionId)`（完整、可重放校验的会话日志）、`readSurface`（当前模型可见表面）和 `listEvents` / `filterEvents` / `readEvent` 等事件读法。会话事件包含 `turn/start|end`、`step/start|end`、`user/message`、`developer/message`、`system/message`、`assistant/message`（含 usage 与流式记录）、`tool/call`（name/arguments）、`tool/result`（结果、错误、meta）和 `request/header`（provider/model、tools 等）。这足以把一次真实会话展示成「回合/步骤 → 模型消息 → 工具调用 → 结果」的调试轨迹。
- `sessionSkillCatalog.list(sessionId)` 返回某个会话可见的 Skill 元数据（名称、描述、路径、是否可由模型调用），不加载正文；`skills.list/snapshot/get` 可读取 Skill 完整定义与来源。**「可见目录」与「模型实际读取/加载了哪个 Skill」要分开呈现**：目录来自列出接口，是否加载要看会话里的 Skill 工具调用/结果。
- 这些是接口存在性及字段核对；第三方 bundle 在桌面/Web 上实际读长会话的性能、分页与权限边界要在 M0/S8 验证。

**设计结论**：调试台可以直接复用真实 DSH 会话与 `sessionQuery` 读出的轨迹，并链接 DSH 原生会话看完整记录；工作台只保存调试元数据/摘要，不复制第二份会话真源。第一版不承诺运行中的逐回合暂停、逐行断点或拦截任意工具（这些需要额外的 agent-loop 扩展点，本轮未验证），先把「可观察、可重跑、可比较、生产隔离」做扎实。

---

## 4. 插件生态：能借什么，不该借什么

### 4.1 候选对照

| 插件 | 许可证 / 版本 / 兼容性 | 可借鉴或复用 | 不满足的核心点 |
|---|---|---|---|
| **dsh-media-desk** | MIT · 2.9.0 · `dsh >=0.2.1-rc.5 <0.4.0-0` | 单条内容工作区、成稿/文章双工作流、封面/配图、分镜、账号与风格、排期、复盘、CSV/JSON 导入、18 个 CLI/MCP 工具、鉴权路由做法 | 平台列表在 `src/platforms.js` 写死；多平台通过子内容/副本；没有岗位/Skill 编排、没有自由流程、没有母稿/事实卡与同源变体；其 CLAUDE/资产模型与我们要的模型不同 |
| **dsh-workflow-lite** | MIT（附第三方声明）· 0.13.2 · DSH 0.3.x | 画布与「展示模式」、步骤资源、每步预设/模型、触发器体验、版本与导出 | 自身没有独立执行引擎，靠模型按提示词执行并回报进度；数据格式仍在实验期，不适合作为可靠的素材生产运行引擎 |
| **dsh-tongflow** | AGPL-3.0-only · 1.1.1 · 兼容声明至 0.2.1-alpha | 媒体项目的文件夹组织、确定性媒体节点、内嵌画布、运行记录 | 当前与 0.3.0-rc.2 的兼容声明不匹配；依赖 Python/插件安装/较重运行环境；不承担渠道风格、母稿和岗位/Skill 模型 |
| **@dickpy/dsh-imagegen** | Apache-2.0 · 1.27.0 | 生图/改图、提示词反推、画廊、参考图一致性；可作为「生图工具」候选 | 只解决图片，不是内容工作台 |
| **dsh-postiz** | AGPL-3.0 · 0.1.0 | 未来如果有发布需求：连接 Postiz 的 MCP，渠道列表、规则、草稿、排期和统计 | 当前明确不做平台打通；且发布账号风险不应内置到内容生产主线 |
| **Jacky Creator** | MIT · 0.1.0-beta.10 · 主适配 0.2.2-rc.3 | 本地「每条内容一个文件夹」、运营看板、灵感库、内容生命周期 | 公布版本落后当前 DSH；没有本方案的动态岗位/Skill、渠道包和母稿模型 |

检索到 `dsh-media-desk` 时，其 README 已经写到多平台支持、多账号、排期与复盘，也有面向 Grok Bot 的 `media-desk` CLI 使用说明。这说明「让其它 Agent 调用一个本地内容工作台」的路径是可行的；同时也意味着，**单纯做一个更宽的素材编辑器没有差异化**。真正的缺口是：岗位化的执行配置、可隔离的 Skill 绑定、母稿到多渠道原生生稿、用户可编排且可恢复的生成流。

### 4.2 推荐的复用边界

- **借鉴，不复制整套**：`dsh-media-desk` 的 UI 信息密度、账号/风格模型、鉴权路由、导出和幂等 receipt 思路可以在实现时 MIT 合规复用。
- **可作临时替补**：在自建版未完成前，如果希望立刻降低对 Grok Bot 的依赖，可单独试用 `dsh-media-desk` 的单平台写作与导出；但它不算本项目的完成。
- **不要引入为硬依赖**：`dsh-workflow-lite`、`dsh-tongflow`、`@dickpy/dsh-imagegen`、`dsh-postiz`。把生图、渲染、视频、未来发布都定义为适配器；用户装了就接，不装核心仍可产出文案和导出包。
- **媒体渲染**：底层卡图/封面可以先用成熟的确定性渲染（HTML/SVG → PNG 或现有 MIT 插件里的实现思路）；视频渲染作为可插拔环节，不在 M1/M2 把完整视频合成绑死。

---

## 5. 渠道侧：真正要处理的是「平台母语」

用户已经确认：不一定非要和平台 API 打通，按照平台风格产出即可。这使「渠道」从集成问题变成了**内容表达与交付格式问题**。

### 5.1 渠道差异至少有四层

1. **结构**：小红书图文是封面/多图/标题/正文/话题；X 是短帖、thread、引用和媒体组合；B 站以视频标题、封面、简介、分区、标签、分段节奏为主。
2. **叙事节奏与语气**：首屏钩子、句子长度、是否使用小标题、emoji、口语化程度、CTA 方式、标签密度都不同。直接翻译母稿通常会变成「每个平台都能发，但哪个都不像原生内容」。
3. **视觉规格**：比例、尺寸、封面安全区、卡片文字密度、视频横竖屏、画中画、字幕位置等。硬约束应交给确定性规则和模板，不交给模型自由发挥。
4. **合规与平台治理**：AI 内容标识、不得伪装真实经历、不得虚假互动等。平台政策变化快；工作台不应只做「文风仿写」，还要保留可解释的来源、AI 声明与人工确认。

### 5.2 据此确定渠道包模型

渠道包不应只是一段风格提示词。至少包含：

- 元数据与兼容版本；
- 支持的体裁（图文、短帖/thread、横屏/竖屏视频等）；
- 字段 schema 与表单配置；
- 风格指南（写给模型）与审稿 rubric（写给审稿者）；
- 版式/封面/卡片/分镜模板；
- 确定性校验（标题长度、媒体数量、比例、大小、缺项）；
- 导出布局与可复制文本；
- 示例（正例/反例）与「最后复核时间」。

默认起步包：

| 渠道包 | M2 输出 | 明确的非目标 |
|---|---|---|
| **小红书 · 图文** | 标题、正文、话题、3:4 信息卡/封面、导出目录 | 不自动登录、不发笔记、不抓取数据 |
| **X · 短帖/thread** | 首帖、thread 分段、配图建议/图片、可选 ALT 文本、导出文本 | 不调用 X API、不读私信、不自动互动 |
| **B 站 · 视频策划包** | 标题、简介、分区/标签建议、口播稿、分镜、封面文案、关键帧需求与导出包 | M2 不保证生成最终成片；不自动投稿 |

规则不写死在代码里。例如「小红书标题不超过 20 个汉字」这类常用限制可以作为默认值，但放在版本化渠道包里，由用户/维护者复核；超限先给出可定位的提示，而不是让模型默默改写。

### 5.3 合规备注

2026-03-10 小红书发布过治理公告，明确禁止利用技术手段模拟真人、非真实内容创作或虚假互动，并对 AI 托管代发采取警告到封禁的处置。无论此后细则如何变化，以下设计原则都不变且合理：

- 默认不自动发布，不自动评论、私信、关注或模拟互动；
- 人决定选题、表达和最终导出；
- 保留来源与 AI 生成信息，支持在发布时披露；
- 不以「批量养号」「AI 托管」为卖点。

这也是把「渠道包」与「发布适配器」分开的另一个理由：**内容能力先做对，是否连接平台是另一个需要单独授权与风控的决定。**

---

## 6. 调研对设计的直接影响

| 调研发现 | 方案里的对应决定 |
|---|---|
| 岗位与 Skill 是当前真实的使用单位，Skill 会高频修改 | 岗位有一等对象和受控 Agent Preset；Skill 草稿/发布/回滚，默认跟随 stable，运行开始解析并快照 |
| 审稿岗位只审、用户最终确认 | 「审稿意见」与「人工确认闸门」分开；自动检查只阻断硬错误 |
| 当前用多个岗位以 @ 方式交接 | 把交接放进流程节点和岗位关系；不靠复制聊天 |
| 用户区分固定规范与临时选题/频率 | Skill（稳定规则）与运行 Brief（临时输入）分层 |
| 同一选题多平台需要一致事实 | 母稿 + 事实引用；变体记录母稿版本并有过期检测 |
| 现有工作流已有 3 个平台且常出图文 | M1 以小红书图文做真实岗位闭环，M2 做 X、B 站包；先把图文做扎实 |
| 现有 DSH 能注册页面、会话、定时、存储和路由，但动态 Preset 尚未实测 | M0 Spike 优先验证；失败则退回静态岗位模板 |
| DSH 有 `llm`、`textToSpeech`、`speechToText`，没有通用图片/视频/3D 生成服务 | 文字/语音复用宿主并按调用记录实际解析；工作台定义图片/视频/3D 能力槽位、模型档案与异步适配器，运行开始冻结模型计划 |
| DSH 的 `sessionQuery` 可读会话日志/模型表面，事件含回合、消息、工具调用与 usage；`sessionSkillCatalog` 列会话可见 Skill | Skill 调试台复用真实会话与日志做轨迹/对比/重跑；展示可见目录与实际加载证据，第一版不做逐行断点或未验证的暂停钩子 |
| 用户要频繁更换图片/视频/语音/3D 模型 | 工作台托管槽位换默认在模型页完成并只影响下一轮；宿主托管文本/语音受宿主设置语义限制、按调用记录；不兼容预检、固定档案与显式 fallback 并存 |
| 已有插件强在单平台/单模态，没有覆盖全部要求 | 新 bundle；复用思路和可选能力，不把现成插件当引擎 |
| 用户不要求平台 API | 渠道包主打风格/模板/校验/导出；发布器只是未来可选项 |

---

## 7. 事实、推断与待验证项

**已核实的事实**

- Grok Bot 1.11.1 已在运行；本机 roster 有 16 个岗位，能看到媒体相关岗位与对应说明/最近会话。
- DSH 0.3.0-rc.2 中存在 `main` / `sidebar.panellist`，存在 Agent Preset、每 Preset 的 skill filesystem、`sessionController`、Schedule、storageDomain、认证 Web 路由等接口。
- DSH 0.3.0-rc.2 的实时 Service 目录包含 `llm`、`textToSpeech`、`speechToText`；未发现通用图片/视频/3D 生成服务。以上是接口存在性核对，**不是供应商已接入或已试生成的证明**。
- DSH 0.3.0-rc.2 的 `sessionQuery` 可读完整会话日志、当前模型表面与事件窗口；事件包含回合/步骤、消息、`tool/call`、`tool/result`、usage 等。`sessionSkillCatalog.list` 可列某会话可见的 Skill 元数据，`skills.get` 可读完整定义。以上仍只是运行时契约核对，未实测第三方页面的读取性能与权限边界。
- 所列的 5 个社区插件真实存在，版本与许可证来自各自仓库/索引（日期为 2026-12-16）。
- 小红书治理公告与 X / B 站官方能力说明确实存在（链接见下）。

**设计推断（未当作事实声称）**

- 用户用岗位 + Skill 的方式可以迁移成工作台的岗位模板。这是由本机 roster、摘要与用户补充直接支撑的推断。
- 母稿 → 渠道变体比复制内容更合适。这是产品设计判断，需要用试点数据验证。
- 平台风格包可以让用户不依赖平台 API 就得到可用的成稿。这符合用户的目标，但各平台的具体规则要由试点校订。

**必须由原型或后续调研验证**

1. 在 DSH 0.3.0-rc.2 中从第三方插件动态调用 `agentPresets.register` 的生命周期和稳定性；重启后重注册旧编译产物再恢复旧会话；发布 Skill stable 后新运行自动解析而旧运行保持旧版。
2. 按岗位设置 `includeDefaultRoots: false` + `customSkillDirs` 是否达到预期的 Skill 目录过滤；在只有工作台任务工具时，是否无法借通用工具读取其它 Skill；旧会话是否能保留旧版本。
3. 通过认证前缀路由 + 同源 fetch 在 DSH 桌面端/Web 端是否都顺畅，SSE 长连接是否需要额外配置。
4. 本机可用的文本、图片、视频、语音、3D 提供方及凭据（未检查密钥）；DSH 当前 TTS/STT 提供方、音色、可用性与价格；按步骤切换原生语音是否可行。
5. 实际制作一段 B 站视频所需的最低输出标准（纯策划包还是需要合成成片）。
6. TriggerWatcher 用 `schedule.history`/`lastDelivery` 驱动启动时，事件通知或轮询在重启、重复回执、错过窗口下是否满足幂等与不漏启动。
7. 模型能力层：默认切换/固定档案/能力预检/异步任务恢复是否可按设计工作；旧运行与固定步骤不因默认切换而漂移；显式 fallback 是否可观测且不重复计费。
8. Skill 调试：第三方 bundle 用 `sessionQuery` 读取长会话的分页/性能/鉴权；用 draft Skill 创建的 debug preset 与实际岗位工具边界一致、不写生产路径、不自动进定时/发布；现有事件是否足以稳定展示「可见目录 vs 实际加载」与实际工具失败。

---

## 8. 参考资料

**Grok Bot / 本机**

- 本机 `Grok Bot.app` 1.11.1 的 `Info.plist`、`app.asar/package.json` 与 `sand-client-persistence` 非密钥记录（2026-12-16 只读检查）。
- [Grok Bot 官方文档 · Overview](https://docs.grok.com/grok-bot/overview)
- [Grok Bot 官方文档 · How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works)
- [Grok Bot 能力与可接入面调研（0.71.2）](https://github.com/TuDouPn/dsh-grok-xai/blob/main/docs/grok-bot-capabilities.md)
- [Grok Bot 本地 transcript 调研（relayhistory）](https://github.com/agentworkforce/relayhistory/blob/ddde81a75ffb1acbd37fb47011ecdc3ec6d232a1/plans/history-providers/grok-bot.md)
- [Homebrew Cask · grok-bot](https://github.com/Homebrew/homebrew-cask/blob/main/Casks/g/grok-bot.rb)

**DSH（本机安装包，版本 0.3.0-rc.2）**

- `@deepseek-ai/dsh` 文档：`docs/api-gateway.md`、`docs/subsystems/{typert,web-server,slots,schedule,storage}.md`
- `@deepseek-ai/dsh-agent-preset`、`@deepseek-ai/dsh-agent-preset-registry`、`@deepseek-ai/dsh-skill-filesystem`、`@deepseek-ai/dsh-tool-skill` 的 README 与源码
- `@deepseek-ai/dsh-client-ui-schedule`、`@deepseek-ai/dsh-client-ui-layout`、`@deepseek-ai/dsh-client-ui-sidebar`
- 实时 `cordis_inspect` 查询：Services（`agentPresets`、`sessionController`、`schedule`、`storageDomain`、`workflowEngine`、`jobs`、`webServer`）与 Client Slots
- `cordis_inspect` / `dsh-doc` 技能文档：插件开发、用户操作、验证、组合与配置

**插件生态**

- [Open DSH Plugin Market 索引](https://dshopen.org/index.json)（2026-12-16 查询，1,702 条）
- [dsh-media-desk](https://github.com/woniuniuniu/dsh-media-desk)（重点：README、`docs/GROK_BOT.md`、`docs/automation.md`、`docs/multi-account-workspaces.md`、`src/platforms.js`、`src/host.js`）
- [dsh-workflow-lite](https://github.com/xiaoso456/dsh-workflow-lite)
- [dsh-tongflow](https://github.com/tong-io/tongflow/tree/main/packages/dsh-tongflow)
- [@dickpy/dsh-imagegen](https://github.com/dickpy/dsh-imagegen)
- [dsh-postiz](https://github.com/gitroomhq/postiz-agent/tree/main/plugins/dsh-postiz)
- [Jacky Creator](https://github.com/Jackywxsz/DSH-Creator)

**平台侧**

- [小红书平台关于打击 AI 托管运营账号的治理公告（2026-03-10，光明网转载）](https://m.gmw.cn/2026-03/10/content_1304371172.htm)
- [X API · Media upload endpoints](https://github.com/xdevplatform/docs/blob/59ea342234aaf8458df22ff5cb75641fcca9e43f/x-api/media/introduction.mdx)（未来可选发布适配器的技术背景）
- [哔哩哔哩开放平台 · 视频稿件管理](https://open.bilibili.com/doc#1)（未来可选发布适配器的技术背景）

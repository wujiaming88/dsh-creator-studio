# 雕龙阁（Creator Studio）产品定位

> 面向一人内容工作室的 **DSH 原生会话创作入口**。
>
> 不是 AI 写手，也不是自动发布器；不保存稿件，不做内容库。

## 1. 为谁解决什么问题

独立创作者、小团队的内容负责人常常在两处之间来回：先在 Studio 里整理“这次到底要写什么、让谁写、写成什么样”，再切到 DSH 会话里实际写。切来切去会丢掉上下文、Bot 设定和方法要求，而且很难把一次创作的角色、方法、资料、任务书和后续修改留在同一条可继续的会话里。

v0.10.0 引入 **主 Bot 总控**：一个独立、持久的 DSH 原生总控会话负责理解目标、派发领域 Bot 的任务书 / 执行与 Skill 工作，并把需要用户决定的事项变成页面确认卡。v0.11.0 起把它并入唯一「创作」入口；v0.12.0 起创作页主区直接就是主 Bot 的真实对话，底部只有唯一 composer，发送即对主 Bot 说话；v0.13.0 起创作页是全宽全高的会话工作区：删除右侧常驻「创作工作台」、欢迎 / 说明文案与顶部提示，助手回复用安全 Markdown 呈现，空态不渲染 log，唯一 composer 在剩余高度中居中；待确认、任务、创作记录与长期记忆入口收进顶栏及按需打开的右侧 Drawer。全局导航只保留创作 / Bot / Skill 并默认进创作；**v0.13.3 起 composer 不再有固定的「指定 Bot」选择器**（平台与固定选择器在后续版本移除），需要时由主 Bot 使用 DSH 原生 `ask_user_question` 弹窗询问，用户可选择或跳过，不是每条消息都问。每条消息有可见角色头和独立边界，助手回复是浅纸卡；意图明确时直接派发。待确认把主 Bot 授权卡和待确认任务书合成一个队列。长期记忆自 v0.10.0 起由 MemOS 官方本地插件自动召回与后台采集，雕龙阁不再自研记忆账本或审核 UI（工作台抽屉 footer 提供 Viewer 入口）。主 Bot 不直接执行任务、不保存稿件、不能批准自己的请求；所有领域 Bot 的模型、Skill 与执行语义保持不变（平台在 v0.18.0 移除）。v0.13.1 让 composer 支持 Enter 发送（Shift+Enter 换行、输入法组合态保护）、直接粘贴图片 / 文件附件（走同一上传与限制）。v0.13.2 把主 Bot 模型与推理等级配置从顶栏移到 composer 底部（参考 DSH 原生：当前模型 + 推理等级 + chevron，向上就地菜单、模型服务分组与下钻），首条消息前可预选并在启动主会话时沿用；领域 Bot 的模型配置仍在各自编辑弹窗。v0.13.4 在主 Bot 对话末尾增加「任务与交付」：有任务书即可打开只读任务书预览，待确认任务可从预览进入确认；完成任务的交付文件（图片缩略图 / 文档行 / 预览 / 下载）直接在对话内展示，无需跳去创作页或工作台。交付文件由执行完成工具的可选 `deliverables` 登记，字节仍只存在原生执行会话目录；未登记清单的历史已完成任务自动整理目录并明确标注，未完成任务不展示半成品。多任务能力现状、限制和建议 UX 见 [MULTI-TASK.md](MULTI-TASK.md)（讨论稿，本版未重构工作台）。设计见 [MAIN-BOT.md](MAIN-BOT.md)。v0.13.5 修正插件与原生 DSH 的边界：雕龙阁 15 个 Host 工具只在自身 Agent scope 可见；主 Bot / 任务书 / 执行 / Skill 内部轮次使用 `creator-studio` source，不再被 MemOS 当作普通用户输入自动召回或采集，也不向普通 DSH 新会话注入主 Bot 身份或工具。 v0.17.3 修正文件预览弹窗底部动作布局：「下载文件」为带文字次级按钮，与主按钮「关闭」同高并排右对齐，不再出现文字溢出 / 遮挡；不改产品能力、接口或数据结构。

v0.14.0 在主 Bot 对话之外加入 **多对话与生命周期**：顶栏「新对话」在干净上下文开始新任务（未发送的空草稿复用，首次发送才启动新 DSH session），「对话」Drawer 提供切换、inline 重命名、归档、恢复、清理空草稿与空态。每条主对话拥有自己的 session、标题、模型、消息上下文、待用附件与「任务与交付」任务列表；归档受运行中任务 / 待确认保护，有任务记录的对话只能归档不能删除，删除只删本地对话记录和它的待用附件、绝不删除 DSH 原生会话或附件。任务事件、确认卡与发布通知只回到发起任务的对话，工具按调用者 session 隔离；切换对话不会把旧上下文或待用附件带进新任务。工作台计数与任务 / 记录视图仍全局汇总，但每个对话主区只显示属于它的任务。数据模型为 `mainConversations` + `activeMainConversationId`（SQLite `user_version=2`）；按用户决定不写历史数据迁移，v0.13 及更早的本地 Studio DB 清理后以新库 seed 启动。

雕龙阁把一次创作从想法到收尾的**入口与状态**收口：

1. **把意图和资料收成任务书**：用户在唯一 composer 写想法并给背景、诉求、方向、上传图片 / 文件；需要时主 Bot 通过 `ask_user_question` 弹窗确认领域 Bot，会话理解目标后派发任务书工作会话，产出结构化任务书，用户可以在 Studio 直接改。附件随对话交给主 Bot，并默认由下一份任务书继承。
2. **把任务书和同一组附件交给真正的执行会话**：只有用户确认后才启动第二条原生会话。完整任务书写入 Markdown 文件 `briefs/<creationId>.md`，执行首条消息只给该文件路径与短指令；执行者先完整读任务书，再按任务书使用已绑定的对应 Skill。Bot 设定、当前 Bot 的模型与推理等级、当前实际绑定的 stable Skill（包括已绑定的内置生成 Skill；未绑定的生成 Skill 不挂载、不提示；挂载为 DSH 原生 Skill，由 `skill` 工具按需加载）与附件引用一起进入执行会话；之后的创作、自审、修订、定稿确认都在这个会话里继续。
3. **把可复用的方法管理好**：Bot 是协同创作的领域助手；Skill 可由 Agent 在原生会话里创建 / 迭代，也可直接上传符合标准的 ZIP / 文件夹，校验通过即 stable 可用。除现有六个写作 / 核实 Skill 外，内置图像、视频、音频（语音）、3D 四个生成 Skill 也随库提供；它们和其他 Skill 一样必须由 Bot 显式绑定，未绑定的生成 Skill 不进入任务书 / 执行会话。
4. **把创作生命周期记清楚**：任务书待确认、执行进行中、已完成 / 重新打开、归档 / 恢复、复用为对话输入、归档后删除本地入口；这些只是入口与状态，不是稿件库。执行 Agent 在全部交付物完成并自检后，通过 `creator_studio_execution_complete` 标记完成。
5. **用 DSH 的方式调用模型**：每个 Bot 可单独选择模型服务、模型与推理等级，用于它全部的任务书 / 执行会话；不配置则跟随 DSH 默认模型与默认推理等级。Skill 创作 / 迭代 / A/B 统一使用 DSH 默认模型。四个 Host 媒体工具从 DSH 模型目录解析已配置的 Ark 生成模型、从 DSH 凭据服务读取 Ark Key，调用火山方舟官方接口并把产物下载到会话 cwd 的 `outputs/`；Skill 只写方法、约束与验收，不携带独立 Python CLI 或密钥脚本。

## 2. 核心对象与关系

```text
DSH 模型目录 ──可选──▶ Bot.model（provider / model / reasoningEffort?；null = 跟随 DSH 默认）
DSH 默认模型 ──未配置 Bot 时──▶ 任务书会话 / 执行会话 / Skill 创作 / Skill A/B
DSH attachments 服务 ──保存引用──▶ CreationAttachment[]（元数据在 studio.db）

Bot RoleProfile（领域简介 / 设定 / Agent preset / model / 绑定 Skill）
   │  Skill 文件夹（stable：SKILL.md + 文本资源在任务书 / 执行会话挂载为 DSH 原生 Skill；Skill 创作与 A/B 走 DSH 默认）
   ▼
主 Bot 对话（main.chat）──文本 + 附件──▶ 持久主会话
CreationDraft（仅待用附件 / 旧草稿兼容）──默认继承──▶ main.task.start ──▶ CreationRecord
   ├─ attachments[] ──同一组 DSH 引用──▶ main.chat 消息 + 任务书会话 + 执行会话首条消息
   ├─ briefSessionId ──▶ 任务书会话（Agent 产出 TaskBrief）
   ├─ brief ──用户审阅 / 修改──▶ briefs/<creationId>.md ──▶ 开始创作
   ├─ executionSessionId ─▶ 执行会话（持续聊天）
   └─ completedAt? / archivedAt? ──▶ 完成（UI 或执行完成工具）、归档、复用、恢复、删除入口

Skill 文件夹 ──draft / stable / versions──▶ 发布、回滚、A/B 调优；上传新 slug 即 stable v1
图像 / 视频 / 音频 / 3D 生成 Skill ──方法──▶ DSH 原生媒体工具 ──模型/凭据──▶ DSH + Ark ──▶ cwd/outputs/
可选「格式」Skill ──显式绑定到 Bot──▶ 任务书会话 + 执行会话（不再有平台对象；平台规范由 Skill 承载）
```

| 对象 | 用户视角 | 作用 |
| --- | --- | --- |
| 创作草稿（CreationDraft） | 待用附件与旧草稿兼容 | 只有 idea / roleId / attachments，不再有平台字段；新 UI 只在附件上传时写入，主 Bot 的下一份任务书默认继承全部附件，成功后清空。UI 不写文字草稿 |
| 创作（CreationRecord） | 一次创作会话链路 + 生命周期状态 | 原始想法、Bot 快照、附件引用、任务书、会话 ID、完成 / 归档时间；不保存最终稿件 |
| 附件（CreationAttachment） | 本次创作的参考图片 / 文件 | 元数据 + DSH 引用；随唯一 composer 的 `main.chat` 消息进入主 Bot，并保留为待用附件；图片走 image 块，其他文件走只读路径文件块；二进制不写入 studio.db |
| 任务书（TaskBrief） | 这次要做什么的确认稿 | 标题 + Markdown 正文；由任务书 Agent 通过工具写入，用户可改，确认后才触发执行 |
| 任务书文件 | 执行者阅读的完整任务书 | `<数据目录>/briefs/<creationId>.md`；保存 / 执行时由 Host 写入，内容为 `# 标题` + 完整正文 |
| Bot（内部 `RoleProfile`） | 协同创作的领域助手 | 领域简介、领域设定、绑定 Skill、DSH Agent preset、可选模型服务 / 模型 / 推理等级（null 跟随 DSH 默认）；每次创作选一个 Bot，其任务书与执行会话都使用这套模型配置 |
| Skill | 可复用的方法 / 判断标准，符合 [Agent Skills 标准](https://agentskills.io/specification) 的文件夹 | 根 `SKILL.md` + 可选 UTF-8 文本资源；Agent 新建 / 迭代或手动上传；draft 与 stable 分离；发布、回滚、删除、A/B；不执行脚本 |
| 格式 Skill（可选） | 小红书图文格式 / X thread 格式 / B 站视频策划 | 原平台预设转为 Skill 库「格式」分类的 3 个可选 Skill；默认不绑定任何 Bot，只在 Bot 显式绑定后进入任务书与执行会话 |
| 模型与 Agent | 由 DSH 提供 | 模型目录（含推理等级 efforts / defaultEffort）与 Agent preset 来自 DSH；模型选择收在 Bot 编辑弹窗，没有全局模型设置页；凭据由 DSH 管理 |

## 3. 用户动线（必须保持）

### Bot 增删改

在「Bot」页编辑设定、选 Agent preset、按需选择模型服务 / 模型 / 推理等级、勾选要绑定的 Skill；Skill 选择器显示说明、分类、stable 版本、文件数与草稿状态。模型留空表示跟随 DSH 默认模型与默认推理等级，修改只影响之后启动的会话。至少保留一位 Bot。Bot 不保存稿件，不承载内容生产流程。

### Skill 创作 / 上传 / 删除 / 回滚 / A/B

- **新建 Skill**：点「新建 Skill」→ 直接打开原生 DSH 会话，和 Agent 对话；Agent 调用 `creator_studio_skill_save` 保存草稿。没有名称 / 正文表单。
- **上传 Skill**：点「上传 Skill」→ 选 ZIP 或文件夹（根 SKILL.md 或单一顶层文件夹）。Host 做 Agent Skills 统一校验；新 slug 立即 stable v1 可用，同名 slug 直接追加 stable 版本；校验失败不改状态。
- **迭代 Skill**：在 Skill 详情点「和 Agent 迭代」→ 打开该 Skill 的原生会话；Agent 保存回草稿。已绑定的 Bot 仍使用 stable，只有发布或上传更新才切换。
- **删除 / 回滚 / A/B**：都在 Studio 中操作；仍被 Bot 绑定的 Skill 不可删除；A/B 可指定历史版本 / 草稿，并可选 DSH 评审；Skill 创作、迭代与 A/B 都使用 DSH 默认模型与默认推理等级。

### 创作全生命周期

1. 用户在创作主区的唯一 composer 写入想法、添加图片 / 文件附件（最多 8 个、单个 ≤20 MB），点「发送」；需要时主 Bot 先通过 `ask_user_question` 弹窗确认领域 Bot。`main.chat` 把首条消息（或对已有主会话的 followup）和附件交给主 Bot；首条消息会启动持久主 Bot 会话。输入清空，附件保留为待用附件。
2. 主 Bot 判断任务后调用 `main.task.start`（省略 `attachmentIds` 即继承全部待用附件，显式 `[]` 才不用）启动**任务书工作会话**。工作 Agent 调用 `creator_studio_brief_save` 保存标题 + Markdown；**Agent 不得自行启动执行会话**。
3. 用户回到雕龙阁，在待确认任务书卡审阅（可直接改标题与正文，或让 Agent 修改）；有附件时卡上只读列出名称。
4. 只有用户点「开始创作」才调用 `creation.execute`，重新解析当前 Bot、当前 stable Skills 与当前 Bot 的模型 / 推理等级（未配置则 DSH 默认），并把 stable Skills 挂载为执行会话的 DSH 原生 Skill、同一组附件引用放进执行会话首条消息。
5. Host 在执行前把确认后的标题与正文（优先于原任务书草稿）重新写入 `briefs/<creationId>.md`。执行首条消息很短：给任务书文件的绝对路径，要求完整阅读后直接执行，并提示全部交付物完成并自检后调用 `creator_studio_execution_complete`。任务书点名的已绑定 Skill 先加载再执行；当前 Bot 实际绑定的 stable Skill（含其绑定的内置生成 Skill）的文件夹写到会话 cwd 的 `.dsh/skills/<slug>/`，由 DSH 原生 catalog 与 `skill` 工具按需加载；未绑定的生成 Skill 不写目录、不进入提示；未带原生 Skill 插件的 preset 仍挂载文件并给「读取 `.dsh/skills/<slug>/SKILL.md`」短提示；只有文件夹挂载失败时才回退到完整内联上下文。同一组附件仍以图片 / 文件块进入首条消息。执行、自审、修订都在此会话内完成；Studio 不保存稿件。
6. 执行会话启动后进入「进行中」，用户可标记「已完成」，执行 Agent 也可在完成并自检后调用 `creator_studio_execution_complete` 标记完成（幂等，未执行 / 归档 / 非执行会话会被拒绝）。之后可重新打开、归档 / 恢复、复用为对话输入；归档后可删除本地记录。删除记录、清空输入都不删除 DSH 会话、附件或已生成的媒体文件。
7. 两个原生会话都只使用任务书 / 执行当时绑定的上下文与 Bot 模型配置；已生成的会话不会因 Studio 之后改 Bot / Skill / 模型而回溯变化。

## 4. 明确不做 / 已移除

- 内容库、总览看板、内容项目、母稿成稿、规则审稿、人工确认成稿与导出 ZIP。
- 独立的「平台」对象、平台页 / 平台 CRUD、平台选择器、平台上下文注入与 `channels` 数据表全部移除；平台规范由格式 Skill 承载，不再保留隐藏的平台字段。
- 创作流、流程步骤、运行记录、活动记录；生命周期不是稿件状态机。
- 素材库、素材绑定、媒体档案与独立媒体存储；附件只作为本次会话的 DSH 引用，生成产物只保存在会话 cwd 的 `outputs/`，不是素材库。生成能力由 Bot 绑定的内置生成 Skill 方法与 DSH 原生媒体工具提供；未绑定的生成 Skill 不注入会话，不恢复旧的内容库 / 工作流模型。
- 多份成稿的保存 / 重生成；执行会话里交付，不在 Studio 汇总。
- 社交平台自动发布、跨执行环境（Claude Code / Codex）、任意工具白名单、定时任务、模板市场、多用户 / 权限、成本账本、审计导出。
- 数据终态：只使用 SQLite `studio.db` 与 Drizzle（v0.18.0 为 `user_version=3`、7 张表）；旧 `studio.json` / `memory.json` 与 v2 及更早的数据库不读取、不迁移，也不保留长期兼容分支。不会重建旧 project / workflow / 配置页。

## 5. 成功标准

- 用户能在一条清晰动线里完成：写想法 / 加附件 / 存草稿 → 拿到任务书 → 修改 / 确认 → 进入以 Markdown 任务书为入口的短 prompt 执行会话 → 在会话里继续聊并按需生成图片 / 视频 / 音频 / 3D → 完成标记，并在创作记录里管理入口状态。
- 附件在真实 DSH 会话里可验证地被引用：图片以 image block、其他文件以 file block / 只读路径进入首条 user message；服务不可用时显式失败。
- 上传的 Skill 通过统一 Host 标准校验后立即可绑定、可启动会话；未通过时给出具体中文错误且不落盘；同名上传的版本 / stableHistory 可核对。
- Agent 每次提交的 Skill 文件夹都通过统一校验（必填 `SKILL.md`、frontmatter 白名单与必填字段、slug 与 name 一致、路径安全、UTF-8 文本上限）。
- 任务书文件在执行前存在且是完整 Markdown；执行首条消息只含路径、短执行要求、按实际绑定情况给出的 Skill 加载提示、附件说明与完成工具提示，不重复全文。Bot 设定、Bot 实际绑定的 stable Skill 文件夹（包括已绑定的内置生成 Skill；未绑定的生成 Skill 不进入）与附件可核对地进入会话；原生挂载可用时 Skill 正文由 DSH `skill` 工具按需加载，未带原生 Skill 插件的 preset 读 cwd 文件，只有挂载失败才回退全文；draft 不进入上下文；绑定集合外的生成 Skill 不出现在列表、挂载目录或 prompt 中。
- 四个内置生成 Skill 通过统一 Agent Skills 校验、不包含独立 API 密钥脚本，可作为可选 Skill 绑定，未绑定不进入会话；媒体工具只使用 DSH 模型目录与 DSH 凭据服务，缺模型 / 缺凭据时给出清楚错误，不自动换取其他供应商或模型。
- 每个 Bot 的模型与推理等级按预期进入它的任务书与执行会话；未配置时跟随 DSH 默认，Skill 创作 / A/B 走 DSH 默认；真实请求头与界面摘要可核对。模型目录不可用、无 session bridge、无可用模型、无 attachments 服务、无 Agent preset、非法 Tool 调用、绑定约束、旧数据、未归档删除、复用覆盖草稿等都给出清楚错误或明确空态，不假装成功。
- 界面继续保持 v0.4 的减法原则（对象名、必要状态、真实内容、下一步动作）；新增的附件、草稿与生命周期控件仍用具体状态 / 操作表达。

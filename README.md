# 雕龙阁 · Creator Studio

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，是面向一人内容工作室的 **DSH 原生会话创作入口**：把领域 Bot、可复用 Skill、任务书确认、执行会话与创作生命周期放在同一个轻量工作台里。它不自建 Agent loop，不保存稿件，也不做审稿 / 导出 / 素材库。

适配 DSH `0.3.0-rc.2+` · v0.18.1 · SQLite 终态数据（`user_version = 3`）。

v0.18.1 只清理插件发布元数据：`package.json` 描述、中英文 `locale` 插件详情与详情图替代文本中残留的「平台 / platform」措辞全部移除；功能、数据与界面与 v0.18.0 相同。

v0.18.0 去掉「平台」这个一等概念：全局导航只剩 **创作 / Bot / Skill**，平台页、平台 CRUD、创作字段与主 Bot 的工具参数 / 快照 / 提示词都不再有平台上下文。原来三套平台预设（小红书图文 / X thread / B 站视频策划）转为 Skill 库「格式」分类下的 3 个可选 Skill（`xiaohongshu-note-format` / `x-thread-format` / `bilibili-video-plan`），默认不绑给任何 Bot；需要时在 Bot 编辑中显式绑定，和这版 Skill 版本化 / 挂载链路一致。SQLite 升级为 `user_version = 3` 的 7 表结构（移除 channels 表与 creation / draft 的平台字段）；按不做兼容迁移的既定规则，旧库需要备份后重建，新版首次打开会 seed 4 Bot / 13 Skill。

v0.17.3 修复文件预览弹窗底部「下载文件」与「关闭」的布局：下载链接不再误用 30px 的图标下载样式，而是标准带文字的次级按钮，与主按钮同高、同圆角，按 8px 间距并排右对齐；文字不再溢出或压住关闭。只影响弹窗底部动作，不改变接口、数据结构或其他页面。

v0.17.2 修复任务书 / 执行会话的 Skill 装配：只使用 Bot 实际绑定的 Skill，未绑定的内置生成 Skill 不再注入、不挂载、不写入 prompt。生成 Skill 仍在 Skill 库中，可显式绑定到 Bot；无界面、工具面或数据结构变化。

v0.17.1 修复插件停用 / 热重载时 Studio SQLite 连接未关闭的问题：插件卸载时关闭数据库，数据库构造或加载失败时也释放半开连接；无界面、工具或数据结构变化。

v0.17.0 修复任务已进入执行后，用户补充的新要求被当成重做任务书的问题。主 Bot 继续调用 `creator_studio_main_task_revise`，Host 按任务状态分流：任务尚未执行时仍修改任务书并让旧执行卡失效；执行任务为 `running` / `waiting` 时，通过 DSH `steer` 把补充要求追加到同一个执行会话的下一步边界，不重写任务书、不新建任务、不新建确认卡，并把任务恢复为 `running`、重新挂上 worker 监听后继续原来的完成通知。已完成、失败或中断的执行任务明确拒绝追加；工具面仍是 8 个主控工具，数据结构与页面结构未改变。

v0.16.0 给 Skill A/B 增加 **文件对比**。A/B 弹窗默认打开「文件差异」：A 是基准、B 是候选，按文件列出修改 / 新增 / 删除 / 相同与 `+新增行 / −删除行` 汇总；选中文件后用 A/B 双行号、增 / 删行与折叠的未变上下文查看逐行 diff。切换版本或方向会即时重算，不调用模型、不写回 Skill；空文件夹、空文件与没有差异都有明确文案。仍可切到「运行对比」继续填任务、选择 DSH 评审与评审标准、查看双候选输出和评审结论；切换视图保留本地输入与结果，A、B 相同仍禁止运行。Host 动作、SQLite 数据结构与模型调用链未改变，全部差异在客户端用纯函数计算。

v0.15.0 优化 Bot 编辑和 Skill 库布局。新建 / 编辑 Bot 的 Agent 选项使用 DSH 内置中文名称：标准模式、聊天模式、PTC 模式、极简模式、创造模式（仅在 DSH 未发布自定义名称时跟随中文副本；自定义或已改名 preset 保留原文），并在「Agent / 模型服务」下方显示所选模式的说明；表单压缩为更紧凑的设定输入、Agent / 模型服务与模型 / 推理等级双列、聚合提示，以及限高独立滚动的 Skill 多选区（显示已选数量、单行说明）。Skill 页左侧改为独立滚动的 Skill 库：可搜索名称 / 说明 / 分类 / slug、按分类筛选、显示「可见 / 总数」，无匹配时给出清除筛选的出口；当前选中与只读详情 / 文件预览保持，Skill 变多时仅库内滚动而不把详情推走。数据、动作与保存 payload 未改变。

v0.14.0 给主 Bot 加入 **多对话与完整生命周期**。创作页顶栏的「新对话」在干净上下文中开启新任务（未发送的空草稿会复用，不堆积空行），「对话」打开主 Bot 对话 Drawer，可切换、inline 重命名、归档、查看已归档、恢复或清理空草稿；有运行中任务 / 待确认时禁止归档，已有任务记录的对话只能归档、不能删除，删除只移除雕龙阁的对话记录和该对话的待用附件，绝不删除 DSH 原生会话。每条对话拥有独立的 DSH session、模型、标题、消息上下文、待用附件与任务列表；任务事件和确认通知只回到所属主会话，不会漂移到当前打开的另一条对话。主 Bot 工具按调用者 session 校验归属，跨对话的任务修改 / Skill 跟进返回 NOT_FOUND。旧单例 `main_bot` / `mainBot` 已彻底删除；数据模型为 `mainConversations` + `activeMainConversationId`（SQLite `user_version = 2`）。按用户决定不写历史数据迁移：v0.13 及更早的本地 Studio 数据库不再读取，请清理旧 `studio.db*` 后以新库种子启动。

v0.13.8 回应「习惯用文字按钮或者控件，有些入口或说明用图标即可」：把通用次级操作收成图标——附件（回形针）、清空未发送草稿（橡皮）、在 DSH 中打开（外链）、预览任务书（书）、文件预览（眼睛）、文件 / 图片下载（下载）；删除「任务与交付」的冗余说明副标题，自动整理来源只保留 info 图标（tooltip 与 `aria-label`）；发送、确认、状态词与工作台入口仍保留文字。所有图标入口保留 `aria-label` / `title`，不改变动作、权限与数据逻辑。

v0.13.7 补齐 1512×874 点等较窄桌面窗口的对齐：会话流未触及 960px 上限时，`.cs-mainChatLog` 左右对称滚动槽仍会让任务卡比 composer 每侧窄约 15px；现以 `--cs-chat-scrollbar: 15px` 让 composer / 等待条宽度同步扣除 2 倍滚动槽，状态日志 padding 同步补偿，窄窗口也保持任务卡、助手消息与 composer 同一左右边缘。

v0.13.6 修复创作页主对话底部任务面板与 composer 的横向错位：助手消息、任务与交付面板、等待条与唯一 composer 统一到 `--cs-chat-rail: 960px` 居中内容轨道，会话日志滚动槽改为左右对称的 `scrollbar-gutter: stable both-edges`，两者的左右边缘不再相差 140px / 约 7.5px。该版不改任务逻辑、文案或交互。

v0.13.0 按用户「会话 UX 需要大幅度优化、充分利用页面、简洁实用」的反馈重做创作页：**全宽全高的主 Bot 会话工作区**。右侧 292px 常驻「创作工作台」、页面说明句、顶部待确认提示、欢迎文案与可见字段标签都已删除；对话区填满剩余高度并独立滚动，助手消息直接排版为安全的语义 Markdown（标题 / 列表 / 表格 / 代码块 / 引用 / 任务列表等），用户消息靠右成轻气泡。待确认、任务、创作记录与长期记忆收进顶栏「工作台」按钮打开的右侧 Drawer（Radix Dialog，Esc / 遮罩 / 关闭按钮，焦点归还）；待确认计数只在按钮徽标显示。「在 DSH 中打开」仍在顶栏。空态不渲染 log 或欢迎句，唯一 composer 在剩余高度中居中；发送即对主 Bot 说话，附件随消息进入主 Bot 并默认由下一份任务书继承。v0.12.0 的唯一主 Bot 对话 composer 与 v0.10.1 的宿主 React 修复、API 超时与中止、错误边界、动作串行队列、忙碌锁约束保持不变。v0.13.1 进一步打磨 composer：**Enter 发送、Shift+Enter 换行**（输入法组合态不误发送）；支持在 composer **直接粘贴截图 / 图片 / 文件**，走同一附件上传与限制，纯文本粘贴保持浏览器原生行为。v0.13.2 把主 Bot 模型配置从顶栏移入 **composer 底部的模型位**（参考 DSH 原生）：触发器显示当前模型与推理等级 + chevron，点击在触发器上方打开就地菜单，根菜单可下钻「模型 / 推理等级」，模型按服务分组并显示当前勾选，支持加载失败重试、Esc 逐级返回、外部点击关闭与保存中锁定；首条消息前也可先保存模型，启动主 Bot 会话时沿用。创作页顶栏不再有「模型」按钮，旧 `MainModelModal` 仅保留给历史 MainPage。v0.13.3 回应主 Bot 对话反馈：**每条消息有可见角色标识，助手回复是独立浅纸消息卡，连续回复不再像一整块文本**；**composer 移除固定的 Bot / 平台选择器**，改由主 Bot 在意图需要时通过 DSH 原生 `ask_user_question` 弹出问题；雕龙阁在创作页内展示「主 Bot 想确认一下」的选择弹窗，并把结构化答案送回主会话。意图明确时直接派发，不是每条消息都问；多任务能力现状与建议另见 [多任务方案讨论稿](docs/MULTI-TASK.md)（本版不重构多任务工作台）。v0.13.4 回应主 Bot 最终回复的交付物不便查找：主 Bot 对话末尾直接展示「任务与交付」卡片，任务书可就地预览（待确认时从预览进入确认），已完成的交付文件按清单展示图片缩略图 / 文档行 / 预览 / 下载；旧任务无清单时从执行会话目录整理并明示来源；执行完成工具新增可选 `deliverables` 相对路径清单，文件仍保存在原生执行会话目录，不复制进 Studio DB。真实窗口复核、自动化回归与截图见 [测试说明](docs/TESTING.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)。v0.13.5 修复插件污染原生 DSH 会话的问题：15 个 Host 工具只注册到雕龙阁自己的 Agent 会话（主 Bot / 任务书 / 执行 / Skill）；所有内部 followup 改用 `source.kind = creator-studio`，MemOS 不再把内部提示当 direct-user 自动召回或采集，需要记忆时主 Bot 通过官方只读 `memos_*` 工具按需检索。普通 DSH 新会话不再看到 `creator_studio_*` 工具或收到主 Bot 身份。

v0.10.0 引入 **主 Bot 总控**：独立持久 DSH 原生会话通过 Host 工具派发内容任务与 Skill 工作；卡片只由用户点击批准，内容摘要绑定防止旧稿误执行。v0.11.0 起主 Bot 不再占全局导航或独立页面，v0.12.0 起它的对话就是创作页主区；待确认、任务、模型与长期记忆都收进创作页侧栏及主区聚焦视图。v0.10.0 的架构基线仍然有效：

- **长期记忆交给 MemOS 官方本地插件**（`@memtensor/memos-local-plugin@2.0.22`）。DSH 只对原生直接用户回合（`source.kind = user`）自动召回、在后台自动采集；雕龙阁内部会话（主 Bot / 任务书 / 执行 / Skill）以 `source.kind = creator-studio` 发送，不会被自动召回或采集。Viewer 默认 `http://127.0.0.1:18801`。雕龙阁不再有自研记忆引擎、`memory.json`、候选审核、置顶 / 暂停 / 编辑或主 Bot 记忆管理 UI；工作台抽屉底部只保留 MemOS Viewer 外链。
- **Studio 业务状态为 SQLite + Drizzle 终态**：`StudioDatabase` + `src/host/db/schema.ts` 直接建新库并 seed；`studio.json`（v8/v9 或更早）与 `memory.json` 不再读取、不迁移。旧格式校验与迁移代码已删除，旧数据可按用户授权归档 / 清理。
- **边界用 Zod**：`src/shared/schemas.ts` 管领域 / 持久化结构，`src/shared/action-schemas.ts` 管动作 payload，`server.ts` 用 Zod 管 HTTP action envelope；领域规则与错误码仍由 `StudioEngine` 决定。
- **UI 原语用 Radix**：Modal → Radix Dialog、Drawer → Radix Dialog 右侧 sheet、ConfirmDialog → Radix AlertDialog、Switch → Radix Switch；`Select` 因跨页面 `<option>` children / `onChange` 既有 API 暂保留原生 `<select>`（见 `docs/COMPONENTS.md`）。
- **CI 评测接 Promptfoo**：`promptfoo@0.120.0` 以程序化 `evaluate()` 跑 17 个离线 golden / 80 assertions，无 API key、无付费模型调用；`pnpm eval:promptfoo` 已纳入 `pnpm verify` 与 GitHub Actions。

完整设计、状态机、动作表、工具与边界见 [主 Bot 方案](docs/MAIN-BOT.md)、[实现说明](docs/IMPLEMENTATION.md) 和 [测试说明](docs/TESTING.md)。

![雕龙阁 v0.16.0 Skill A/B 文件差异：A → B 文件列表、修改状态与逐行增删对比](docs/screenshots/v016-skill-ab-files.png)

![雕龙阁 v0.16.0 Skill A/B 选择新增文件：查看 references/checklist.md 的完整新增内容](docs/screenshots/v016-skill-ab-added-file.png)

![雕龙阁 v0.16.0 Skill A/B 运行对比：保留任务、DSH 评审、评审标准与开始对比](docs/screenshots/v016-skill-ab-run.png)

> 上面为官方 v0.16.0 包在 1920×975 点真实窗口的公开合成验收截图（三张主窗口 PNG）。图内只含雕龙阁区域，详细 manifest / 人工复核 / 未验证范围见 [docs/screenshots/v016-manifest.json](docs/screenshots/v016-manifest.json) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)；v0.15.0 的 Bot 表单 / Skill 库截图与更早记录保留在该验收记录和各自 manifest 中。
>
> v0.17.3 只修复文件预览弹窗底部动作，主页面仍沿用以上 v0.16.0 视觉基线；v0.17.2 / v0.17.1 无界面变化；v0.17.0 不新增页面、组件或样式。官方 v0.17.0 包真实窗口的执行中追加 / 完成态证据见 [docs/screenshots/v017-manifest.json](docs/screenshots/v017-manifest.json)（2 张对话截图）；v0.17.3 的预览弹窗真实窗口证据见 [docs/screenshots/v0173-manifest.json](docs/screenshots/v0173-manifest.json)（1 张图），运行时回归见 [docs/TESTING.md](docs/TESTING.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。

**v0.18.1 当前页面证据（官方包真实窗口）**：v0.18.0 删除了全局「平台」导航与平台页，主页面视觉基线由 [v0181-manifest.json](docs/screenshots/v0181-manifest.json) 的 4 张 2193×1557 PNG 接管（1512×874 点真实窗口，CUA 原始 2693×1557 裁掉 DSH 外部侧栏）。创作空态只有「创作 / Bot / Skill」三项导航；Skill 库 13 / 13 并列出「小红书图文格式」「X thread 格式」「B 站视频策划」三个格式 Skill；「大模型研究」Bot 编辑显示已选 6 / 13，三个格式 Skill 均未绑定。

- [创作空态 · 三项导航](docs/screenshots/v0181-create.png) — 无平台入口，空态 composer。
- [Skill 库 · 三个格式 Skill](docs/screenshots/v0181-skill-formats.png) — 13 / 13，含原平台预设转成的 3 个可选 Skill。
- [Bot 列表](docs/screenshots/v0181-bots.png) — 4 个领域 Bot。
- [Bot 编辑 · 格式 Skill 未勾选](docs/screenshots/v0181-bot-format-skill.png) — 已选 6 / 13；需要格式规范时显式勾选绑定。

## 主要能力

- **主 Bot 多对话**：创作页主区显示当前主对话的 DSH 原生会话（不占领域 Bot 列表）真实历史与回复；每条消息有可见角色头（「主 Bot」/「你」），助手回复是独立浅纸消息卡；底部唯一 composer 发送 `main.chat`，不再有固定的 Bot 选择器；主 Bot 按需通过 DSH 原生 `ask_user_question` 确认领域 Bot，并用 Host 工具派发任务书、执行、Skill 新建 / 迭代 / A-B 与发布申请。主 Bot 没有批准、执行或发布工具，所有确认都来自待确认队列（主 Bot 授权卡 + 待确认任务书）。「新对话」创建或复用空草稿；「对话」管理切换 / 重命名 / 归档 / 恢复 / 删除；每条对话独立 session、标题、模型、消息与待用附件，通知与任务归属只跟随创建它的对话。composer 底部的模型位打开就地菜单，可下钻配置当前对话的主 Bot 模型与推理等级（首条消息前即可预选，发送第一条消息时生效）；「在 DSH 中打开」进入当前对话的原生会话。长期记忆由 MemOS 官方插件管理：它只自动处理原生直接用户会话；主 Bot 需要历史信息时可使用官方提供的 6 个只读 `memos_*` 工具按需检索（不是雕龙阁工具），雕龙阁内部轮次不会被自动采集或召回。
- **内容任务闭环**：主 Bot 建任务书工作会话 → 子会话保存任务书 → 页面出现确认卡 → 用户批准后启动现有执行会话 → 执行完成工具回写；执行中用户补充要求会作为 `steer` 追加到同一执行会话，不重写任务书或新建确认卡；拒绝只处理该卡并保留任务书可改，旧卡摘要失配自动 superseded。
- **Skill 主对话入口**：新建 / 迭代在真实 DSH 作者会话完成并只写草稿；主 Bot 可发起 A-B 对比（不写回）；`main.request.publish` 只创建发布确认卡，用户批准后发布；任何 Skill 改动使旧发布卡失效。
- **任务恢复**：插件重载把 running / waiting 任务标为 interrupted，不自动重试；awaiting_confirmation 与 completed 保留，确认卡摘要仍有效。
- **全生命周期创作**：和主 Bot 说说想法、添加附件；需要时主 Bot 用 ask question 弹窗确认领域 Bot；主 Bot 生成的任务书进入待确认，用户可以直接改标题 / 正文或点「让 Agent 修改」；只有点「开始创作」才启动执行会话。执行会话启动后记录进入「进行中」，可从「工作台 → 创作记录」查看并标记「已完成」、重新打开继续，或归档 / 恢复 / 复用为新的对话输入。归档后的记录可删除入口，但雕龙阁不删除 DSH 原会话。
- **任务书落盘与完成工具**：确认后的任务书是 `<数据目录>/briefs/<creationId>.md` 的完整 Markdown；执行 prompt 只给路径并简要要求读完即执行。执行 Agent 在全部交付物完成并自检后调用 `creator_studio_execution_complete`，Host 按调用会话找到创作并幂等写入 `completedAt`。
- **四个内置生成 Skill**：图像、视频、音频（语音）与 3D 生成随数据种子提供，作为可绑定 Skill 使用；只有 Bot 实际勾选绑定的生成 Skill 才进入任务书 / 执行会话，任务书 prompt 只点名已绑定 Skill，不展开模型 ID / API 字段 / 长提示词模板。四个 DSH 原生媒体工具从 DSH 模型目录解析模型、从 DSH 凭据服务取 Ark Key；图片 / 音频同步调用，视频 / 3D 通过官方异步任务 `create → wait / get` 并自动下载产物到 `outputs/`。
- **附件随当前主对话进入主 Bot 并隔离**：点「附件」选择或在 composer 直接粘贴剪贴板图片 / 文件；每次创作最多 8 个附件、单文件上限 20 MB；Enter 发送（Shift+Enter 换行），纯文本粘贴不拦截；需要 Bot 选择时由主 Bot 通过 `ask_user_question` 弹窗按需询问。PNG / JPEG / WebP / GIF 使用 DSH 原生图片附件块，其他文件使用 DSH 文件附件块；待用附件标记所属对话，切换对话时只显示该对话的待用附件，清空 / 开始任务书只消费所属对话的草稿；附件先随 `main.chat` 消息进入主 Bot，作为待用附件保留，主 Bot 的下一份任务书默认继承全部（显式 `attachmentIds: []` 才不用），同一组引用再进入任务书 / 执行会话。Studio 只保存元数据与 DSH 引用，不保存二进制。
- **Bot 是协作助手**：每个 Bot 有领域简介、领域设定、要用的 Skill、DSH Agent preset、模型服务、模型与推理等级。Agent 选项按 DSH 内置中文名称显示并在选中后给出说明；模型未配置时跟随 DSH 默认；Bot 卡片显示模型摘要。Bot 可增删改。
- **Agent Skills 标准文件夹**：根 `SKILL.md`（YAML frontmatter 的 `name` / `description` + Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等 UTF-8 文本资源；Host 校验 slug 与 frontmatter `name` 一致、必填字段、标准外字段、路径安全与大小限制。
- **Skill 双通道**：原生作者会话经 `creator_studio_skill_save` 写草稿；也可在 Skill 页上传 ZIP 或文件夹，校验通过即成为 stable v1 或追加新的 stable 版本。UI 只读展示整个 Skill 文件夹，不提供名称 / 正文字段编辑表单；Skill 库提供按名称 / 说明 / 分类 / slug 搜索、分类筛选与匹配计数。
- **交付格式靠 Skill，不再有平台对象**：小红书图文 / X thread / B 站视频策划三个平台预设现在是 Skill 库「格式」分类下的可选 Skill（「小红书图文格式」「X thread 格式」「B 站视频策划」），默认不绑给任何 Bot；给某个 Bot 用就在 Bot 编辑里显式绑定。主 Bot 只选领域 Bot；平台页、平台 CRUD 与所有平台字段均已删除。Agent Preset 目录随运行时读取；凭据由 DSH 管理，不在雕龙阁保存。
- **本地优先**：业务状态在 `~/.dsh/creator-studio/studio.db`；长期记忆在 MemOS 自己的 `~/.dsh/memos-plugin/data/memos.db`（Studio 不复制、不修改 MemOS 数据）。任务书 Markdown 在 `<数据目录>/briefs/`，原生会话工作目录在 `<数据目录>/sessions/`。

## 快速开始

### 环境

- Node.js ≥ 22
- pnpm 10
- DSH Desktop `0.3.0-rc.2+`（`0.3.0-rc.4` 实测），并已启用可用的 DSH 模型与 `attachments` 服务
- 长期记忆需要安装并启用官方 MemOS 本地插件 `@memtensor/memos-local-plugin@2.0.22`（首次安装可能要求允许其安装脚本）；未启用时主 Bot 仍可工作，只是没有按需检索已有记忆的能力；工作台抽屉 footer 仍提供 Viewer 外链，打不开时请检查插件并重启 DSH
- 生成媒体还需要在 DSH 模型设置 / Ark 提供商中配置 `doubao-seedream-5-5-*`、`doubao-seedance-2-5-flash-*`、`doubao-seed-audio-1-5-*`、`doubao-seed3d-2-0-*`，并配置 `ARK_API_KEY` 凭据；缺少时媒体工具会明确报错

### 安装

通过 DSH 的 Plugin Manager 安装。日常与最终安装使用最新 `main` tag 的打包 tarball，不安装开发工作区源码。

```bash
git fetch origin --tags --prune
tag=$(git describe --tags --abbrev=0 origin/main)
pnpm release:pack "$tag"
```

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。刷新 DSH 后从侧栏 **雕龙阁** 进入；第一次打开当前版本会在数据目录直接创建 `studio.db` 并 seed（4 Bot / 13 Skill，含 3 个可选格式 Skill；无平台）。`user_version = 3` 不接受 v2 及更早的数据库；旧 `studio.json` / `memory.json` 同样不读取、不迁移。升级前请备份旧库，再在首次打开时重建。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage + design contract、Promptfoo 离线 golden、bench。页面 / 样式改动还须按 [DESIGN.md](DESIGN.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 做真实 DSH 窗口验收；`pnpm design:check` 校验设计契约与截图证据。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

**页面完成门禁**：功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录，三者缺一不算完成。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — 用户、核心对象、工作方式、明确不做
- [使用指南](docs/USAGE.md) — 唯一主 Bot 对话 composer、按需 ask 弹窗与附件、创作全生命周期、Bot 模型与推理等级、Skill 上传 / Agent 迭代、格式 Skill
- [主 Bot 方案](docs/MAIN-BOT.md) — 主 Bot 总控、确认卡摘要、三阶段闭环、MemOS 边界与恢复语义
- [多任务方案讨论稿](docs/MULTI-TASK.md) — 主 Bot 多任务能力现状、限制、推荐产品 / UX 调整与分阶段路线（v0.13.4 未实施）
- [实现说明](docs/IMPLEMENTATION.md) — SQLite + Drizzle 终态数据、Zod、动作表、会话级工具注册、DSH 原生媒体工具、原生会话与 HTTP API
- [测试说明](docs/TESTING.md) — 自动化覆盖、Promptfoo 离线 golden、性能基准与真实窗口验收范围
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [组件与控件复用规范](docs/COMPONENTS.md) — UI kit 组件 API、变体、Radix 原语、可访问性约定与扩展检查清单
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)

## 已知边界

- 真实任务书、执行与 Skill 作者化都需要 DSH 中至少有一个可用模型；任务书与执行使用当前 Bot 的模型与推理等级（或 DSH 默认），Skill 创作 / 迭代与 A/B 使用 DSH 默认模型。调用会产生模型费用，耗时 / 用量以当次会话为准。失败会显式报错，不静默回退到本地模板或一次性 LLM。
- MemOS 的记忆抽取、自动召回与 Viewer 数据归官方插件所有；雕龙阁不维护第二套记忆、不提供记忆审核 / 编辑工具。需要查看或管理记忆时请打开 MemOS Viewer。自动召回内容可能过时，当前用户指令优先；雕龙阁内部轮次不会被自动召回或采集。
- 附件必须由 DSH 原生 `attachments` 服务保存与准入；服务不可用时返回 `ATTACHMENTS_UNAVAILABLE`。图片是否被模型实际理解取决于当前文本模型的多模态能力；其他文件由模型按需使用工具读取只读路径。
- 媒体生成会产生 Ark 模型费用，真实图片 / 视频 / 音频 / 3D 质量与耗时取决于账号已开通的模型与上游服务；四个工具都有 mock 传输层自动化验证，真实调用范围与耗时记录在 [测试说明](docs/TESTING.md)。生成的产物保存在对应 DSH 会话工作目录的 `outputs/` 下，雕龙阁不新建媒体库，也不替用户自动发布。
- Skill 上传只接受 UTF-8 文本文件夹（最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符）；ZIP 客户端限制 3 MB / 40 条目 / 单条 512 KB / 解压总量 2 MB；不执行 `scripts/`，不保存二进制资源。
- 雕龙阁的生命周期是**任务入口与状态记录**，不是内容库：不保存最终稿件、不做审稿 / 最终确认 / 导出；媒体生成文件只保存在 DSH 会话工作目录，不进入 `studio.db`。删除创作记录不删除 DSH 会话、附件或已生成文件。
- 只支持 DSH 作为执行环境；Claude Code / Codex 等跨执行环境适配、任意工具白名单、自动发布、定时任务、多人审批与成本账本未实现。
- 主题固定浅色，UI 为简体中文。真实 Agent 会话可能较慢，耗时不构成 SLA。

完整限制见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标：MIT，见 [LICENSE](LICENSE)。
- 长期记忆使用官方开源 [MemOS 本地插件](https://www.npmjs.com/package/@memtensor/memos-local-plugin)（MIT），其数据与 Viewer 归该插件管理。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

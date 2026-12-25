# AGENTS.md — 在雕龙阁（Creator Studio）仓库里工作

产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，统一称 **Bot**（协同创作的领域助手），不要再用「岗位」或把人设化的「主理人」当作用户可见概念。数据模型的内部兼容命名仍为 `RoleProfile / roleId / roles`，不要把这些标识符暴露给用户；旧备份 / 历史截图中的过时文案不属于当前界面。产品中文名是 **雕龙阁**，英文名仍为 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要改。用户可见的频道概念称 **平台**（内部 `ChannelPack / channels` 保留）。

## 当前产品（v0.17.0）

v0.17.0 修复主 Bot 在任务已开始执行后把用户补充要求误处理成重新生成任务书的问题。不新增第 9 个主控工具：`main.task.revise`（`creator_studio_main_task_revise`）按状态分流。`creation.executionSessionId` 不存在时保持任务书修订：意见发回同一 task brief 会话，旧 pending 执行卡 `superseded`，新任务书保存后生成新卡。已有 `execution` job 且状态为 `running` / `waiting` 时，Host 通过 `AgentSessionBridge.steer` 调用真实 DSH `agent.steer`，把 `[主 Bot 转达用户补充要求]` 发到同一个执行会话的下一步边界；不修改 `creation.brief`、不新建 job / approval / execution session、不新开确认卡，设置 job 为 `running`、更新 summary / lastEvent、清 error 并重新 `armWorkerWatch`；返回 `{ sent: true, target: 'execution', jobId, creationId }`，工具 render 与主 Bot prompt 要求告诉用户“无需重新确认”。`completed` / `failed` / `interrupted` 及无 execution job / 非归属 caller 的请求拒绝且不发送。`waiting` 时同样走 `steer`（DSH idle driver 会开新 turn）；不要用 `followup` 做执行中追加，以免先被 `execution_complete` 标成 completed 后错过追加轮次。主 Bot prompt、`main.task.revise` 描述与 worker 事件通知都明确：判断 snapshot 中 execution job 状态，直接用 task revise 追加，不调用 `main.task.start` 重新生成任务书。`v016-manifest.json` 仍是当前视觉基线（v0.17.0 无界面 / 样式变更）；`v017-manifest.json` 记录两张官方 v0.17.0 包真实窗口行为证据（执行中追加 / 完成态）。离线 Promptfoo 增加执行中补充的 golden / oracle / 断言。

v0.16.0 在 Skill A/B Modal 增加文件对比。A/B 弹窗在版本选择下用 `SegmentedControl`（`ariaLabel="A/B 视图"`）切「文件差异 / 运行对比」，默认「文件差异」；`A → B` 固定为 A 基准、B 候选。差异在客户端纯函数 `src/client/skill-diff.ts` 的 `diffSkillFiles` 计算，不调用模型、不写回、不改 Host 动作或数据：文件状态 added / removed / modified / unchanged，`SKILL.md` 优先按路径并集排序；行级 LCS 对齐、A/B 双行号、前后 3 行上下文、gap 折叠与大文件回退；CRLF 归一化、末尾换行差异用 note 行表达。UI 类以 `.cs-skillDiff*` 为前缀：文件列表按钮 `aria-label="查看差异 <path>（<状态>）"` + `aria-pressed` 并显示文字状态与 `+ − ~ =`；行级表格 `aria-label="<path> 文件差异"`，外层可聚焦 region；新增 / 删除行有符号、浅色底与 `.cs-srOnly` 文案，不能只靠颜色。默认选首个非 unchanged 文件；切换版本清空旧运行结果并重置文件选中。运行视图完整保留任务输入、DSH 评审、评审标准、开始 / 重新对比与结果；切页保留本地输入，文件视图 footer 的「去运行对比」只切页不提交，A、B 相同仍禁用运行。`v016-manifest.json` 是当前证据。

v0.15.0 优化 Bot 编辑与 Skill 库布局。Bot 表单（`.cs-roleForm`）在 840px Modal 中把「设定」压缩为 `.cs-roleInstructions`（min-height 100px），两行 `.cs-roleFormGrid` 分别为「Agent / 模型服务」「模型 / 推理等级」，中间 `.cs-roleAgentHint` 展示当前 Agent（或环境错误）的说明，`.cs-roleFormNotes` 聚合模型提示，Skill 多选区 `.cs-roleForm .cs-skillPicker` 限制 max-height 164px 独立滚动并用 `.cs-roleSkillCount` 显示已选；保留名称 / 简介双列与全部字段及可访问名称，不改保存 payload。Host `execution.ts` 按 DSH 内置 Agent preset 的中文 copy 本地化未发布 `name` 的 `standard / chat / ptc / minimal / cordis`：标准模式 / 聊天模式 / PTC 模式 / 极简模式 / 创造模式，并带对应 description；自定义或已重命名的 preset 元数据绝不覆盖，UI 不得把 `ptc` / `chat` 等原始 id 当可见名称（内部仍只存稳定 id）。默认选项使用「默认 Agent · <本地化名称>」。

v0.15.0 的 Skill 页 `.cs-skillSidebar` 是独立可滚动的「Skill 库」（sticky；max-height `min(760px, calc(100vh - 190px))`）：`.cs-skillLibraryHead` 显示标题和 `.cs-skillLibraryCount`（可见数 / 总数）；`TextInput type="search"` 的 `.cs-skillSearchInput`（aria-label「搜索 Skill」）不区分大小写匹配 name / description / category / slug，有输入时 `.cs-skillSearchClear` 可清空；`.cs-skillCategoryFilter` 是「全部分类 + 当前分类」的 Select。`.cs-skillList` 是库内滚动区；当前选中优先保留，否则显示首个匹配；分类列表变化导致当前分类消失时自动回到「全部分类」。无匹配时显示 `.cs-skillListEmpty` 与右侧 `.cs-skillEmptyPane`（「没有匹配的 Skill」+「清除筛选」）；没有 Skill 时保留原空态。<=860px 单列，库工具栏保持可见、列表横向滚动，右侧详情仍可查看文件树与只读预览。v0.15.0 的历史证据为 `v015-manifest.json`。

v0.14.0 给主 Bot 增加 **多对话与完整生命周期**：`StudioData` 由单例 `mainBot` 改为 `mainConversations: MainConversation[]` + `activeMainConversationId: string | null`，持久化在 SQLite `main_conversations` 表（另有 `main_approvals.main_session_id TEXT NOT NULL`、`creation_attachments.conversationId`）。`MainConversation` 字段为 `id / title / titleEdited / sessionId / agentPreset / model / archivedAt? / createdAt / updatedAt / lastActiveAt`；SQLite 内以 `active` 列持久化当前指针，Zod 对外只暴露 `activeMainConversationId` 并校验 id 唯一、非空 `sessionId` 不重复、active 必须存在且未归档。**`mainBot` / `main_bot` 单例与所有旧字段已删除，不得恢复。** 按用户明确决定不做任何历史数据兼容 / 迁移：SQLite `user_version = 2` 只接受新库 + seed；v0.13 及更早的本地 `studio.db` 不读取，清空旧 Studio 数据后启动。不要再写 `main_bot` → `main_conversations` 的迁移分支。

v0.14.0 的 UI：创作页顶栏左侧 `创作 · 主 Bot` 后显示当前对话标题 `.cs-conversationCurrentTitle`；右侧 `新对话`（`plus` + 文字）与 `对话`（`folder` + 文字，`aria-label="主 Bot 对话列表"`）是重要入口，保留图标 + 文字，不改成纯图标；然后才是 `工作台` 与 `在 DSH 中打开`。`对话` 打开 `Drawer title="主 Bot 对话"`，顶部 `SegmentedControl` 分 `进行中 / 已归档`，行内 `IconButton` 提供重命名 / 归档或恢复 / 删除（必须含对话标题的 `aria-label` 与解释性 `title`），重命名是 `.cs-conversationRename` inline `TextInput` +「保存 / 取消」文字按钮；有运行中任务或待确认事项时的归档按钮禁用并解释原因，有任务记录的对话删除按钮禁用并说明只能归档，空对话删除前 `ConfirmDialog` 明确不删 DSH 原生会话。对话 Drawer 与工作台 Drawer 互斥，不新增第二套 composer / 独立主 Bot 导航；不要删除发送、确认、取消、删除、返回等文字动作。设计与选择器见 DESIGN.md「主 Bot 多对话与生命周期（v0.14.0）」。

v0.14.0 的领域规则（`StudioEngine`）：`main.conversation.create` 在当前对话 `sessionId === ''` 且无任务时复用并返回 `created:false`，否则新建 placeholder 并继承当前 model；首条 `main.chat` 时才 `launchMain`，首条成功消息在 `!titleEdited && title === '新对话'` 时自动取前 32 字；手动 `rename` 去多余空白、最多 60 字、置 `titleEdited=true`。`select` 不可打开已归档；`archive` 有 `running` 任务或属于该对话的 pending approval 时返回 `INVALID_STATE`（文案「这段对话还有进行中的任务或待确认事项，处理后再归档。」），归档 active 时按 `lastActiveAt` fallback，可为 null；`restore` 只清 `archivedAt` 不自动选中；`delete` 对已启动且未归档的拒绝（先归档），对有 jobs / approvals 的拒绝（只能归档），只删没有任务记录的空 / 已归档对话与其待用附件，绝不删除 DSH 原生会话或附件。非 active 对话是否有 DSH turn 在跑 Host 无法知道，UI 只对当前对话的 `chat.running` 额外禁用归档；Host 仍守卫任务 / 确认。

v0.14.0 的归属约束：`MainApproval.mainSessionId` 必填并直接存归属主会话（brief / publish 生成时写调用者，旧数据不再迁移），`main_approvals.main_session_id TEXT NOT NULL`；归档 / 删除保护、确认卡决定与通知都只用它，不再从 job / creation / skill 回推，也不保留待选 fallback。`CreationAttachment.conversationId` 标记待用附件归属；`snapshot.creationDraft.attachments` 只暴露 active 对话（或 null bucket）的附件，`data.creationDraft` 仍保存全部。`main.chat` / `select` 把无归属附件（无 active 时上传）adopt 给目标对话；`main.task.start`、`creation.draft.clear`、附件数量上限、移除校验只作用于所属 / 当前对话。通知 `notifyMain(text, mainSessionId)` 必须显式传所属 `job.mainSessionId` / `approval.mainSessionId`；`deliverMainNotice(data, notice)` 只 followup 到对应且未归档的主会话，绝不发给当前 active。`assertMainCaller` 接受任何未归档 main conversation 的 `sessionId`；`main.job.status` 与 snapshot tool 按 caller session 过滤 jobs / approvals / pendingAttachments；`main.task.revise`、`main.skill.followup`、publish 的 related job 必须属于 caller，否则 `NOT_FOUND` / 忽略。主会话恢复失败被替换时，同步把该旧 session 的 jobs `mainSessionId` 与 approvals `mainSessionId` 改到新 session。

v0.12.0 按用户确认把「创作」变成 **唯一的主 Bot 对话 composer**；v0.13.0 按用户「会话 UX 需要大幅度优化、充分利用页面、简洁实用」的反馈改成 **全宽全高的会话工作区**。全局导航仍只保留 **创作 / Bot / Skill / 平台** 四项并默认打开创作；创作页不再有常驻右侧「创作工作台」、`.cs-createRail` / `.cs-createWorkspace` 两栏、`PageHeading` 说明句、顶部 `.cs-inlineNotice`、欢迎文案或可见字段标签。主区直接显示主 Bot 对话（复用 DSH 原生会话的 `SessionReference` / `eventSource` / `session` 订阅），占满剩余高度并独立滚动；底部唯一的 composer 发送即调用 `main.chat`，进入主 Bot 会话。**v0.13.3 起 composer 不再渲染「指定 Bot / 指定平台」固定控件；发送时不拼 `【本次指定】`，只传原始输入与待用附件。需要 Bot / 平台时由主 Bot 按意图用 DSH 原生 `ask_user_question` 弹窗询问（不是每条消息都问）；意图明确就直接派发。不要再加回第二个 composer、独立「主 Bot」一级导航或页面、主 Bot「开始 / 继续对话」总控卡；也不要恢复直接「生成任务书」第二提交路径或固定 Bot / 平台控件。** 待确认任务书审阅与「开始创作」是确认动作，不是输入框。待确认计数是主 Bot 授权卡 + 待确认任务书的并集，只在顶栏「工作台」按钮的 `.cs-topCount` 徽标与 `aria-label="工作台，N 项待确认"` 中出现；「工作台」「在 DSH 中打开」（有主会话时）在 `.cs-createTop`，主 Bot 模型配置在 composer 底部 `.cs-modelPicker`，不在顶栏。创作记录、任务与长期记忆（MemOS Viewer 外链，不再有说明段落）都在工作台 Drawer 中。从全局 nav 回创作默认回主 Bot 对话。`main.start` / `creation.start` 后端动作仍保留给旧 API 与历史 MainPage，但 UI 不再调用。实现集中在 `src/client/pages-create.tsx`、`src/client/main-chat.ts`、`src/client/markdown.ts` 与 `src/client/ui-kit.tsx` 的 `Markdown` / `Drawer`；`src/client/factory.tsx` 提供 `mainChatAccess.retainSession`（先等待会话列表、再 `sessions.retain`），并保留 `MainModelModal` 给历史 MainPage 的测试（创作页当前使用页面内的 `MainModelPicker`）、`MainApprovalList` / `MainJobList`。

v0.13.4 回应「主 Bot 最终回复只列交付物，用户还要去创作页找」：创作页主 Bot 对话末尾新增「任务与交付」任务卡（`.cs-taskPanel` / `.cs-taskCard`，位于 `.cs-chatStream` 内、最后一条回复之后），与主 Bot 同会话展示；每个与当前主会话任务关联的创建都有「预览任务书」按钮，打开只读 `Modal` + `Markdown`（待确认任务可从 footer「去确认任务书」进入原确认闸门）；完成后的任务展示 `snapshot.artifacts[creationId]` 的交付文件索引：图片缩略图可点开宽预览 `Modal`，Markdown / 文本可预览，全部文件有下载链接，不可预览类型只提供下载。超过 3 张任务卡默认折叠，可在原位的「全部任务 / 收起任务」展开，不得把产物入口藏进工作台。快照不会随 DSH 会话事件自动更新：`factory.tsx` 提供静默 `refreshSnapshot`（不 toast），`CreatePage` 在对话 ready 且不 running、消息数变化后 350ms 防抖调用，成功后静默替换 snapshot；不得轮询，也不得在 snapshot 重渲染时循环触发。

v0.13.5 修复插件侵入原生 DSH 会话：15 个 Host 工具不再在插件 root 注册，而是仅注册到 cwd 为本插件 `sessions/<sessionId>` 的 Creator Studio Agent 自己的工具 scope；`agent/created`（含 DSH 自行恢复）与桥内已存在 Agent 的复用 / 恢复都会幂等确保注册，`agent/disposed` / 插件卸载释放。所有内部首轮 / followup（主 Bot、brief、执行、Skill、A/B）一律 `source.kind = 'creator-studio'`，只有原生直接用户输入保留 `'user'`；因此 MemOS 的 direct-user 自动召回 / 采集不会命中内部提示，主 Bot 需要记忆时使用官方只读 `memos_*` 工具按需检索。普通 DSH 新会话不得注入主 Bot system prompt 或任何 `creator_studio_*` 工具。v0.13.5 当时无视觉变更，沿用 v0.13.4 的页面截图；之后以最新版 v0.13.8 截图作为当前视觉证据。

v0.13.6 修复主对话底部横向错位：在 `.cs-shell` token 区定义 `--cs-chat-rail: 960px`，`.cs-chatStream`、`.cs-chatMsg--assistant`、`.cs-taskPanel`、`.cs-waitingStrip`、`.cs-chatComposer` 都共用该 max-width；`.cs-mainChatLog` 使用 `scrollbar-gutter: stable both-edges`（不得再写只占右侧的 `stable`，也不得给任务面板 / composer 写不同的 max-width）。任务与交付面板与 composer 的左右边缘必须在同一条 960px 居中轨道上；`.cs-briefArea--full` 审阅区仍独立保持 1100px 上限。`test/design-contract.test.ts` 锁定这些约束与 v0.13.6 截图 manifest。

v0.13.7 补齐窄窗口：当会话流未触及 960px 上限（例如 1512×874 点窗口），`scrollbar-gutter: stable both-edges` 的 2×15px 对称滚动槽仍会让任务卡比 composer 每侧窄约 15px。因此在 `.cs-shell` 定义 `--cs-chat-scrollbar: 15px`，`.cs-chatComposer` / `.cs-waitingStrip` 的宽度必须为 `calc(100% - 左右留白 - 2 * var(--cs-chat-scrollbar))`，并在 `<=1040px` / `<=760px` 两个断点分别用 48px / 32px 留白同步计算；`.cs-mainChatLog--status` 的左右 padding 也要加同一滚动槽补偿。不得只让 max-width 相等而忽略实际滚动槽宽度，也不得在不同断点写回未补偿的旧 width。`test/design-contract.test.ts` 同时锁定 `--cs-chat-scrollbar: 15px`、三个断点的宽度公式与 v0.13.7 窄窗口截图 manifest。

v0.13.8 回应「习惯用文字按钮或者控件，有些功能的入口或说明用图标或插图即可」：**通用次级动作优先图标，不重复文字**——`在 DSH 中打开`（`external` 图标按钮）、`预览任务书`（`book` 图标按钮 `.cs-taskPreviewAction`）、文档预览（`eye` 图标按钮 `.cs-artifactAction`）、图片 / 文档下载（`download` 图标链接 `.cs-artifactDownload`）、添加附件（回形针图标按钮 `.cs-attachBtn.cs-iconAction`）、清空草稿（`eraser` 图标按钮 `.cs-draftSave.cs-iconAction`）。必须保留 `aria-label` 与 `title`，图标本身 `aria-hidden`；不能用纯图标替代发送、确认、取消、删除、返回对话、查看会话与状态词等需要文字的动作 / 状态。`.cs-taskPanelHint`（「在本对话中直接查看」）已删除，不得恢复；自动整理来源 `discovered` 只用 `.cs-artifactSource` 的 info 图标（`role="img"` + `aria-label` + `title`），不再输出整句文字。图标集合在 `src/client/icons.ts`，新增 `eye` / `external` / `eraser`；不要把通用图标入口退回为文字按钮。`test/design-contract.test.ts` 与 `test/client-conversation-artifacts.test.tsx` / `client-create*.test.tsx` 锁定图标入口、空文字节点、可访问名称与 tooltip。

v0.13.1 的 composer 交互（其中平台固定选择部分已被 v0.13.3 移除）：`Enter` 发送（`Cmd/Ctrl+Enter` 同样发送）、`Shift+Enter` 换行；输入法组合态（`isComposing` / `nativeEvent.isComposing` / keyCode 229）不得发送，事件必须让浏览器处理组合输入。v0.13.1 曾用 `ui-kit.tsx` 的 `MultiSelect` 多选下拉列表（触发按钮 `aria-label="指定平台（可选）"`、`role="listbox"`、`role="option"` 等）；**v0.13.3 起创作 composer 不再渲染该控件，也不得恢复平台胶囊、固定 Bot / 平台选择器或第二输入框；`MultiSelect` kit 组件与其单元测试保留。** 在 composer 粘贴带文件 / 图片的剪贴板内容（`clipboardData.files` 或 file `items`）必须 `preventDefault` 后复用同一 `uploadFiles` 上传、8 个 / 20 MB 限制与错误提示；无文件名回退为「粘贴图片-1.png」/「粘贴附件-2」；无文件的纯文本粘贴不要拦截。

v0.13.2 的主 Bot 模型位（参考 DSH 原生 composer，不得退回顶栏按钮 + `MainModelModal`）：`pages-create.tsx` 的 `MainModelPicker` 放在 `.cs-composerActions` 内，触发器 `.cs-modelTrigger` 是安静的文字按钮（图标 + 当前模型 + 推理等级 + chevron），`aria-label="主 Bot 模型：<当前模型与推理等级>"`、`aria-haspopup="menu"`、`aria-expanded`、`aria-controls`；菜单 `.cs-modelMenu` 锚定在触发器上方（`.cs-modelPicker` 为 relative），`role="menu" aria-label="主 Bot 模型设置"`，根菜单有「模型」与（有 efforts 时）「推理等级」两个下钻行；模型 pane 按 provider 分组、选项是 `role="menuitemradio"` + `aria-checked`，提供「跟随 DSH 默认模型」并保留目录外的当前模型分组；推理等级 pane 提供「模型默认推理等级」与各级选项；选择即 `main.model.save`（无额外保存按钮），成功后关闭菜单，失败保持打开并解锁重试，保存中 `Spinner` 与禁用；`Escape` 在子 pane 只回根、根处关闭并把焦点还给触发器；外部 `mousedown` / `touchstart` 关闭；`ArrowUp/Down` 在可用菜单项间循环；打开后读取 `model.catalog`，加载失败/不可用/空目录有可读提示与「重试」。**首条消息前即可配置**：当前对话的 `sessionId` 允许空字符串占位（新对话本身就是 placeholder；无 active 时保存非空模型会创建一条对话），`main.model.save` 只作用于 active 对话并更新模型（`applied:false`；无 active 且 model 为 null 不创建对话），`main.start` / `main.chat` 首次启动会话沿用该模型；`在 DSH 中打开` 只在当前对话的 `sessionId` 非空时显示；首条消息前保存模型不得因此调用 `selectModel` 或创建 DSH 会话。`MainModelModal` 仅保留给历史 MainPage；不要删除它或旧 MainPage 的测试。

v0.13.0 的会话与工作台约束：**没有可显示消息且没有任务卡时不渲染 `.cs-mainChatLog`，也不再有 `.cs-mainChatWelcome` 或任何欢迎 / 解释文案**（v0.13.4 起有任务卡时即使消息为空也渲染 log 与任务卡）；`.cs-mainChat--empty` 在剩余高度中垂直居中唯一 composer，空态 composer 加 `.cs-chatComposer--start`（textarea rows=5 / min-height 132px / 17px）作为首屏主体；有历史时 rows=2 / min-height 58px，`.cs-mainChatLog` 填满剩余高度并独立滚动（`.cs-chatStream` 与任务面板、助手消息、等待条、composer 统一 `--cs-chat-rail: 960px`）。**v0.13.3 更新消息可读性**：`.cs-chatStream` 间距 28px；每条消息先渲染 `.cs-chatMeta` 角色头（助手 `.cs-chatAvatar` 浅品牌圆底 sparkle +「主 Bot」，用户右对齐「你」）；助手 `.cs-chatBubble` 为独立浅纸卡（padding 17px 20px 19px、发丝边、4px 16px 16px 16px 圆角、`--cs-shadow-soft`），用户消息靠右、浅品牌底圆角气泡；不再是无角色、无边界的一整块纯文本。`article aria-label` 保留语义，但不得再把可见角色头和卡片分隔当作可删除装饰。loading / error / 无桥接等无消息提示用透明 `.cs-mainChatLog--status`。**主 Bot 回复必须用 `src/client/markdown.ts` + `ui-kit.tsx` 的 `<Markdown>` 渲染**：支持标题、段落、粗体 / 斜体 / 删除线、行内代码、链接、无序 / 有序 / 任务列表、引用、GFM 对齐表格、围栏代码块、分隔线；文本用 React 元素渲染，不 `dangerouslySetInnerHTML`，原始 HTML / SVG 不注入，图片 `![alt](url)` 仅转为链接，不自动请求远程资源，链接仅允许显式 `http(s):` / `mailto:`（其他协议渲染为 `.cs-mdLinkText` 不可点击文本）。不要把 Markdown 回复退回成裸 `message.text` 文本。

v0.13.0 的按需工作台：顶栏「工作台」按钮（aria-label 有 pending 时「工作台，N 项待确认」，否则「工作台」）打开 `Drawer`，它是基于 Radix Dialog 的右侧 sheet（`.cs-drawerBackdrop` + `.cs-drawer`，宽 `min(460px, 100%)`、全高、focus trap、Esc / 遮罩 / 关闭按钮关闭并把焦点归还原元素）。内部 tabs（`ariaLabel="工作台分区"`，`待确认 / 任务 / 创作记录`，有内容才附数量）默认选待确认 > 任务 > 创作记录中首个非空分区。待确认分区为 `decisionNote` + `MainApprovalList` + 待确认任务书队列；任务分区复用 `MainJobList`；记录分区复用筛选（当前 / 已归档 / 全部）与 `.cs-sessionList`（无 SectionHeader 重复标题）。点「审阅任务书」或「复用为对话输入」先关闭抽屉再回主区；footer 只保留「长期记忆」+ MemOS Viewer 外链。不要在抽屉里嵌套第二套 composer / 确认动作，也不要恢复常驻 rail。

附件挂在这个唯一 composer 上：DSH image / file blocks 随 `main.chat` 消息进入主 Bot，并作为待用附件保留，主 Bot 的下一份任务书默认继承全部（显式 `attachmentIds: []` 才不用）；任务书成功后清空待用附件。发送消息只清空输入，不再有 Bot / 平台选择状态，不保存文字草稿。

v0.10.1 的交互可靠性约束不可回退：`scripts/build.mjs` 的客户端 bundle 必须 external 宿主共享的 `react` / `react-dom` / `react/jsx-runtime`，并在 `__ModuleLoader__.load` 的 `factory(require)` 中由宿主 React 创建插件；**绝不能把第二份 React 打进 `dist/client.js`**，否则 Radix Dialog / AlertDialog / Drawer / Switch 首次渲染会白屏。客户端所有异步动作都要有超时 / 错误反馈 / 忙碌锁与重复点击防护，页面与壳层都要有可重试的渲染错误边界。新增交互必须补 `test/client-resilience.test.tsx` 风格的失败 / 迟到 / 拒绝对话框关闭 / 双击回归。

v0.10.0 引入 **主 Bot 总控**：独立持久 DSH 原生会话只负责总控对话与派发，所有执行在领域 Bot 会话。v0.11.0 把入口并入创作；v0.12.0 进一步让创作页主区直接就是这条主 Bot 对话；v0.13.0 把待确认、任务、创作记录与长期记忆收进顶栏「工作台」按需打开的右侧 Drawer，审阅时主区切成全宽 `BriefReview`。v0.13.2 起主 Bot 模型位在 composer 底部，顶栏不再有「模型」按钮。v0.13.3 起缺 Bot / 平台时主 Bot 用 `ask_user_question` 按需询问；确认只能由用户点击，批准执行 / 发布前按内容摘要校验，旧稿使旧卡 superseded。v0.13.4 起执行完成工具支持可选 `deliverables`（相对执行会话工作目录的路径数组，最多 80 个），Host 校验它们是会话目录内的常规文件后，把清单元数据写到 `<执行会话目录>/.creator-studio/deliverables.json`（不写 Studio DB）；无清单的已完成旧任务从根目录与 `images/` / `outputs/` / `exports/` / `deliverables/` 自动整理并标 `source: "discovered"`。文件字节只通过同源 `GET /creator-studio/api/artifact?creationId&path[&download=1]` 访问：必须先在该 creation 的已索引清单内、重新 realpath 校验不越出会话目录；图片 inline，文本强制 `text/plain; charset=utf-8` + CSP，其他类型与 `download=1` 用 attachment + nosniff + no-store；不得提供通用文件浏览器。主对话可派发内容任务（任务书→确认→执行）与 Skill 新建 / 迭代 / A-B / 发布申请。完整方案与动作表见 [docs/MAIN-BOT.md](docs/MAIN-BOT.md)；**多任务能力与 UX 方案见 [docs/MULTI-TASK.md](docs/MULTI-TASK.md)（目前是讨论稿，本版未重构多任务工作台）。**

v0.13.3 的按需选择实现约束：`pages-create.tsx` 的 `MainQuestionDialog` 只读 `ctx.uiSession.pendingInteractions` 中主 Bot 会话的待回答 `PendingQuestion`（kind `question`），通过 `PendingQuestion.answer({ answers })` 回传结构化答案；**不要自行调用 `remote.userQuestions.answer` 或抢注第二个 waterfall，也不要新增第 9 个主控 Host 工具**。弹窗使用 `Modal`，问题列表 `.cs-askList` / `.cs-askItem`，选项按钮 `role="radio"` / `role="checkbox"` + `aria-checked`，并有单选 / 可多选提示与「其他回答」`TextInput`；单击 / 多选切换、自定义回答、跳过 / 关闭、连接中禁用、失败重试、长延迟与迟到请求都要覆盖。`factory.tsx` 的 `inject` 必须含 `uiSession`，但测试传给 `CreatePage` 的 `dshClient` 可为空。主 Bot prompt / `creator_studio_main_task_start` 描述都要求：意图明确直接派发，缺关键选择时才在一次 `ask_user_question` 里问缺的项；Bot 单选、平台 `multi_select: true`，options 用 snapshot 真实名称并推荐项第一；不是每条消息都问。不要把问句退回成普通长文字追问。

v0.13.5 的工具隔离实现约束：`src/index.ts` 不再调用插件 root 的 `tools.register`；`agent/created` / `agent/disposed` 只管理自己 Agent 的会话级工具注册，且 `agent-session.ts` 的 `onAgent` 回调会在新建、恢复以及复用已有 Agent 时幂等补注册（插件热重载后仍活着的 Agent 也必须拿到工具）。判断 own scope 必须同时校验 `creator-studio-` 前缀与 `cwd === <root>/sessions/<sessionId>`。不要用全局 prompt 或 root 工具过滤来伪装隔离；不要把普通用户 `source.kind = 'user'` 改成别的 source。`test/host-plugin.test.ts`、`test/agent-session.test.ts`、`test/main-session-bridge.test.ts` 锁定这些约束。

v0.13.4 的交付索引与预览实现约束：`src/host/artifacts.ts` 负责路径规范化、清单读写、旧任务扫描、分类与重新 realpath 边界；`StudioEngine.view()` 只为**未归档且 completedAt 存在**的创作添加运行时 `artifacts?: Record<creationId, CreationArtifact[]>`（无 session 目录则缺省），不写入 SQLite schema，不复制文件字节。`execution.complete` 的可选 `deliverables` 在 `completeCreation` 通过后校验并写 manifest；已登记的空数组是权威结果，不回退扫描；坏清单 / 删除的文件降级。`StudioEngine.artifactFileInfo` + `server.ts` 的 `/artifact` 才能读字节。弹窗 / 下载仍使用原生 `fetch` + `AbortController`（15s 超时）、错误重试和可关闭；`<img>` 只加载同源 `/artifact`。`scripts/eval-promptfoo.ts` 对主 prompt 的「任务书预览 / 直接展示已登记交付文件」「不要只说去创作页下载」与执行 prompt 的 `deliverables` 禁用过程文件有离线断言。主 Bot 工具仍恰好 8 个、总工具 15 个，不得为预览新增主控工具。

v0.10.0 的架构终态（不能退回旧方案）：

1. **长期记忆由官方 MemOS 本地插件接管**：`@memtensor/memos-local-plugin@2.0.22` 只对原生直接用户会话（`source.kind = user`）在每个 direct-user turn 自动召回、后台自动采集；雕龙阁内部会话以 `creator-studio` source 发送，不在其列。官方 6 个 `memos_*` 只读工具，Viewer 默认 `http://127.0.0.1:18801`，数据在 `~/.dsh/memos-plugin/`。雕龙阁没有自研 MemoryStore、`memory.json`、`memory.*` 动作、`creator_studio_memory_*` 工具、候选审核 / 置顶 / 暂停 / 编辑 / 导入导出 UI。工作台抽屉底部只保留长期记忆标题与 MemOS Viewer 外链（不再放管理说明段落）。
2. **Studio 业务状态为 SQLite + Drizzle 终态**：`StudioDatabase`（`src/host/db/studio-db.ts`）与 `src/host/db/schema.ts`；`~/.dsh/creator-studio/studio.db`，8 张表（bots / skills / channels / creations / creation_drafts / main_conversations / main_jobs / main_approvals），WAL、`PRAGMA user_version=2`、ordinal 排序。仅新库 + seed；**旧 studio.json（v8/v9 等）与 memory.json 不读取、不迁移**；v0.13 及更早的 `studio.db`（`user_version=1` / `main_bot`）也不迁移、不读取，清除旧 Studio DB 后重新 seed。`StudioData` 无 `version` / `memories`。
3. **Zod 4.6.7 边界校验**：`src/shared/schemas.ts`（领域 / 持久化 schema，23 个；含运行时 artifacts 索引）与 `src/shared/action-schemas.ts`（每个 action 的 loose payload schema）；`server.ts` 用 Zod 校验 HTTP envelope；`StudioDatabase.read()` 用 `studioDataSchema.parse`。领域规则 / 错误码仍在 StudioEngine。
4. **Radix 原语**：`radix-ui@1.9.1`；Modal → Radix Dialog、Drawer → Radix Dialog 右侧 sheet、ConfirmDialog → Radix AlertDialog、Switch → Radix Switch，portal 留在 `.cs-shell` 内。**Select 暂保留原生 `<select>`**（页面 / 测试直接用 `<option>` children + `onChange(event)`）；不要再写回自绘焦点 trap / 自定义 Switch。Radix 与页面必须共用宿主 React；`dist/client.js` 也由 `test/client-bootstrap.test.ts` 直接执行并用宿主模块解析来守护。
5. **Promptfoo 离线评测**：`promptfoo@0.120.0`，`pnpm eval:promptfoo` 用程序化 `evaluate()` + 确定性 provider，17 golden / 76 assertions，无付费模型调用；已纳入 `pnpm verify` 和 `.github/workflows/ci.yml`。不要求 Promptfoo CLI 的本地 SQLite dashboard。

## 产品能力与数据不变量

- **Bot**：`id / name / description / instructions / skillIds / model / revision / updatedAt / execution`。`execution = { environmentId: 'dsh', agentId: string | null }`。Bot 模型未配置时跟随 DSH 默认；Skill 创作 / 迭代 / A/B 使用 DSH 默认。至少保留一个 Bot。模型目录 / 凭据来自 DSH，不在 Studio 存密钥。
- **Skill**：符合 [Agent Skills 开放标准](https://agentskills.io/specification)。根 `SKILL.md`（YAML frontmatter 的 `name` / `description` + 非空 Markdown），可带 UTF-8 文本 `references/`、`scripts/`、`assets/`；Host 校验 32 文件 / 单文件 64,000 字符 / 全目录 256,000 字符、slug 1-64 小写规则与 `name` 一致。UI 只读展示整个文件夹。双通道：作者会话经 `creator_studio_skill_save` 写草稿；上传 ZIP / 文件夹校验后直接 stable。发布 / 回滚仍由用户点击；A/B 不写回。四个内置生成 Skill（image / video / audio / 3d）来自 `src/builtin-skills/`，由 `pnpm sync:builtin-skills` 生成 `src/host/generation-skill-files.generated.ts`，不要手改 generated 文件。
- **创作两段式**：`creation.start` 启动任务书会话；`brief.submit` 只保存任务书并写 `<root>/briefs/<creationId>.md`；用户确认后才由 `creation.execute` 启动执行会话。执行首条消息只给任务书路径、完成工具和附件 / Skill 提示。`creator_studio_execution_complete` → `execution.complete` 仅由执行会话幂等标记完成；v0.13.4 起可带 `deliverables` 相对路径数组登记交付文件（80 个上限、只允许当前会话目录内的常规文件，清单写在会话目录的 `.creator-studio/deliverables.json`，不进入 Studio DB）。归档后可删除本地记录；雕龙阁不删除 DSH 会话 / 附件，不保存最终成稿。
- **主 Bot 三阶段**：`main.chat` 是创作页唯一输入动作（文本 + 可选 `attachmentIds`）；`main.task.start` → 任务书工作会话 → `creator_studio_brief_save` → 待确认卡；用户点击 `main.approval.decide` 后 Host 重验卡状态 / `contentDigest` / 是否已有执行会话，再启动执行；旧稿或重复点击不会二次启动。主 Bot 的 8 个工具只在 caller 为任一未归档 `mainConversations` 的 `sessionId` 时可用（归属见上）。**主 Bot 工具恰好 8 个**（插件共 15 个：8 主控 + 3 写回 + 4 媒体），不含批准 / 执行 / 发布 / 记忆写入工具。`main.approval.decide` 只能由页面 / HTTP 用户动作触发。
- **恢复**：插件加载把 `running` / `waiting` 任务标为 `interrupted`，不自动重试；`awaiting_confirmation` / `completed` 保留。摘要不匹配的 pending 卡自动 superseded。主 Bot 与 worker 的通知失败不改变数据。
- **持久化唯一写路径**：所有 Studio 状态只通过 `StudioEngine.dispatch`；内存副本 → 校验 / 应用 → SQLite 单事务写入 → 成功才替换快照；snapshot 返回独立副本。不得绕开 engine 直接写 `studio.db`。不要读 / 写旧 JSON 数据文件。
- **原生会话**：`src/host/agent-session.ts` 用真实 DSH `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup` 与 `steer`；主 Bot 任务书修改 / 执行中追加均走同一个原生会话，不建第二套 Agent loop。Skill 挂载到 `<cwd>/.dsh/skills/<slug>/`；媒体产物只在会话 `outputs/`，都在 Studio 数据之外。
- **附件**：DSH `attachments` 服务保存与准入；PNG/JPEG/WebP/GIF 用 image block，其余文件用 file attachment block；Studio 只保存元数据与 DSH 引用。服务缺失报 `ATTACHMENTS_UNAVAILABLE`，不绕过。
- **不含旧主线**：不恢复旧 project / workflow / run / review / approve / export / media / assets / template / 全局配置页 / 自研记忆模型或接口；不新建独立媒体库。四个媒体工具从 DSH 模型目录与 DSH credentials 解析，视频 / 3D 走官方异步任务。不要声称未真实验证的能力已通过。

## 开发流程（强制）

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，不能直接推送远端 `main`。合入必须通过 PR。
2. **按改动范围真实回归。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时构建 tarball 在真实 DSH 窗口操作受影响功能并记录证据。真实模型 / Agent 调用会产生费用，记录 provider / model / 范围与未验证项。
3. **每次合并后打 tag。** 合并前提升 `package.json` 版本；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`。feature 开发 / 验证期间允许临时构建安装，验证后必须恢复为最新 main tag。不要手改 profile 的 `package.json` / `cordis.patch.yml`。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。
5. **数据终态不做兼容迁移。** 升业务结构时同步 `src/shared/types.ts`、`schemas.ts`、`schema.ts`、seed、fixtures、文档、设计契约与测试。当前数据是 SQLite `user_version=2`，仅新库 + seed；旧 `studio.json` / `memory.json` 与 v0.13 及更早的 `studio.db` 一律不读取、不迁移。测试 / benchmark 用 `mkdtemp`。不要把真实数据 / `.releases/` / `coverage/` 提交。

## 设计与页面验收（强制）

- 设计规范是根目录 [DESIGN.md](DESIGN.md)；组件与控件的复用 API / 变体 / Radix 约定见 [docs/COMPONENTS.md](docs/COMPONENTS.md)；页面完成定义、截图证据与逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这三份文件。
- **组件复用门禁**：页面新增 / 修改通用按钮、输入、字段、分段切换、提示条、空态、卡片、弹窗时，必须使用 kit 或先扩展 kit，不得在页面复制原子类。扩展时更新 `docs/COMPONENTS.md`、`test/client-ui-kit.test.tsx` 与 `test/ui-kit-contract.test.ts`；`pages-create.tsx` / `pages-studio.tsx` 不得出现 `.cs-btn`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-iconButton`、`.cs-inlineNotice`、`.cs-empty` 等原子类，也不得直接写裸的 `input / textarea / select`（唯一例外是 Skill 多选卡的 `type="checkbox"`）。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成；每个受影响页面在 build 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/`），逐项检查正确性、视觉一致性、边界 / 错误 / 禁用态、可读可访问性与能力边界文案，在 `docs/UI-ACCEPTANCE.md` 写「通过 / 有条件通过 / 不通过」、剩余问题与未验证范围。
- 全局生效：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次；页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类。改用新 token / 组件时同步 `DESIGN.md`、实现、`test/design-contract.test.ts` 与截图。截图只保留雕龙阁区域，不得包含 DSH 侧栏私人会话名、账号或其他产品内容。
- 当前截图契约：`docs/screenshots/v016-manifest.json` 是 v0.16.0 的官方窗口证据，也是 v0.17.0 当前沿用的视觉基线（v0.17.0 只改主 Bot 执行中追加要求的 Host / prompt 行为，无界面或样式变更，不伪称重拍）；`v017-manifest.json` 是 v0.17.0 官方包真实窗口的执行中追加 / 完成态行为证据（2 张对话区域截图，裁剪去掉 DSH 外部侧栏 / 顶栏 / 浮层，不替换视觉基线）。`v015-manifest.json` 是 v0.15.0 的 Bot Agent 中文表达、紧凑表单与 Skill 库搜索 / 滚动历史证据；`v014-manifest.json` 是 v0.14.0 多对话 Drawer / 已归档管理 / 切换后的独立上下文证据；`v0138-manifest.json` 是 v0.13.8 图标减法证据；`v0137-manifest.json`（v0.13.7 窄窗口候选 + 宽窗口官方证据）、`v0136-manifest.json`（v0.13.6 在 1920×975 点宽窗口的轨道证据）、`v0134-manifest.json`（主对话内任务卡、任务书预览、Markdown / 图片预览与文档下载）、`v0133-manifest.json`（消息角色头与独立卡片、无固定选择器的 composer、主 Bot 按需 `ask_user_question` 弹窗与官方包真实发送）、`v0132-manifest.json`、`v0131-manifest.json`、`v013-manifest.json`、`v0121-manifest.json`、`v012-manifest.json`、`v011-manifest.json`、`v010-manifest.json` 及更早 manifest 是历史视觉基线（不代表当前界面）。每个 manifest 记录页面 / 状态 / 人工复核说明 / SHA-256；哈希只防替换，不替代人工看图。
- 插件详情元数据 `locale/*.json` 的 `meta.detail` 必须指向真实存在、随包发布的本地化文档（当前 `docs/DETAIL.md` / `docs/DETAIL.zh.md` + `docs/preview.svg`），由 `test/plugin-detail.test.ts` 守护。

## 常用命令

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（含 design-contract）
pnpm design:check
pnpm eval:promptfoo     # 17 离线 golden / 76 assertions
pnpm bench              # 本地性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + eval:promptfoo + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 干净 worktree 打 tarball
```

不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。当前门槛：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。最新实测见 [docs/TESTING.md](docs/TESTING.md)。

## 目录（当前）

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口；只为雕龙阁自己的 Agent scope 注册 15 个会话级工具（3 写回 + 8 主控 + 4 媒体），并注册 HTTP 路由；插件 root 不注册工具 |
| `src/shared/types.ts` | 领域类型：Bot、Skill、平台、CreationDraft、CreationAttachment、CreationRecord、MainConversation、MainJob、MainApproval；无 memories / version |
| `src/shared/schemas.ts` / `action-schemas.ts` | Zod domain / 持久化 schema（23 个）与每个 action payload 的 loose shape schema |
| `src/host/db/schema.ts` / `studio-db.ts` | SQLite + Drizzle 8 表终态 schema / StudioDatabase 单事务读写 |
| `src/host/studio.ts` | StudioEngine：seed、校验、业务动作、主 Bot 任务与审批、恢复；运行时 artifacts 索引与 artifactFileInfo |
| `src/host/main-tools.ts` | 8 个主控 Host 工具（无 memory / 批准 / 执行 / 发布） |
| `src/host/session-prompt.ts` | 主 Bot / 任务书 / 执行 / Skill prompt；MemOS 边界、确认规则与 v0.13.4 主对话交付引导 |
| `src/host/agent-session.ts` / `skill-mount.ts` | DSH 原生会话桥 / stable Skill 挂载 |
| `src/host/brief-tool.ts` / `skill-tool.ts` / `execution-tool.ts` / `media-tools.ts` | 写回工具 + 4 个 DSH 原生媒体工具；`execution-tool.ts` 的 `deliverables` 可选路径清单 |
| `src/host/artifacts.ts` / `src/client/artifacts.ts` | 交付文件索引 / 会话清单 / 路径与媒体类型 / 同源 artifact URL 构造 |
| `src/host/server.ts` | `/creator-studio/api` 的 `/snapshot`、`/action`、`/artifact`（已索引交付文件的同源预览 / 下载）；Zod envelope 校验 |
| `src/client/pages-main.tsx` | 主 Bot 可复用片段（历史 MainModelModal、审批 / 任务列表）与历史 MainPage 测试组件；当前入口与 composer 模型位在 pages-create |
| `src/client/pages-create.tsx` / `pages-studio.tsx` | 创作（消息角色卡、`MainModelPicker`、`MainQuestionDialog`）、Bot / Skill / 平台管理 |
| `src/client/ui-kit.tsx` / `styles.ts` | UI kit 唯一组件源（Radix Dialog/AlertDialog/Switch 与 v0.13.0 Drawer；Select 原生；v0.13.1 MultiSelect 下拉；Markdown 安全渲染）/ 暖纸墨绿 token 与 CSS |
| `src/client/markdown.ts` | v0.13.0 无依赖安全 Markdown parser：typed AST + `safeMarkdownUrl`；只允许显式 http(s) / mailto |
| `evals/promptfoo/` / `scripts/eval-promptfoo.ts` | 17 golden / 76 assertions 离线 Promptfoo 评测 |
| `test/` | Vitest：SQLite、Zod、action schema、主 Bot 多对话生命周期、唯一主 Bot composer、composer 模型位、ask_user_question 弹窗、Radix 契约、设计契约、交互可靠性等 48 files / 517 tests |
| `docs/screenshots/` | v016 当前视觉基线（v0.17.0 无视觉变更沿用）+ v017 官方真实窗口行为证据（2 张对话图，不替换基线）+ v015/v014/v0138/v0137/v0136/v0134/v0133/v0132/v0131/v013/v012/v0121/v011/v010/v09/v08/v06 历史基线，各 manifest 记录哈希 |
| `docs/MULTI-TASK.md` | v0.13.3 讨论稿：主 Bot 多任务现状、限制、产品 / UX 建议与分阶段范围（未实施） |

## 架构不变量与修改指引

1. 状态只通过 `StudioEngine.dispatch` 改变；snapshot 返回独立副本；dispatch 串行，clone 后应用，事务成功才提交，失败不污染状态。`model.catalog` 等只读动作不写入 DB。不要直接写 `studio.db`。
2. Host 是校验最终关口；Zod 先管形状，`applyAction` 管领域规则与错误码。HTTP 非法 envelope → 400 `INVALID_ACTION`；动作 payload 形状错 → `VALIDATION_ERROR`；领域状态错保持 `NOT_FOUND / INVALID_STATE / FORBIDDEN / CORRUPT_STATE / IO_ERROR`。
3. 两段式生命周期：`creation.start` → `brief.submit`（写 Markdown）→ 用户确认 `creation.execute`（写 executionSessionId / preset / executedAt）→ `execution.complete` 幂等写 `completedAt`。`brief.submit` 在已有执行会话后拒绝；同一 creation 的第二次 execute 被拒。
4. 主 Bot：`main.task.start` / `revise` 只创建工作或转发，不执行；v0.17.0 的 `revise` 在未执行时修改任务书，在 `execution` job 为 `running` / `waiting` 时通过 `steer` 追加到同一执行会话（不改 brief、不建 job / approval；完成后拒绝）；`main.approval.decide` 只能页面 / HTTP，批准时重验 pending + digest + 无执行会话，再启动一次；所有旧卡 / 旧发布卡 superseded。worker 事件携带 generation，过期忽略；恢复把 running/waiting 标 interrupted，不重试。
5. 修改工具面同步 `test/main-tools.test.ts`（恰好 8 主控 / 无 memory）与 `test/host-plugin.test.ts`（15 工具）。不要让主 Bot prompt 暗示可以写入 / 删除 MemOS 记忆，也不要恢复自研 memory UI。
6. 修改数据结构：同步 `types.ts`、`schemas.ts`、`db/schema.ts`、`studio-db.ts`、seed、fixtures、文档、设计契约与测试；不写旧 JSON 迁移或兼容分支。新 action 必须在 `action-schemas.ts` 有 schema，并补 `test/action-schemas.test.ts` + Host 生命周期 / UI 失败路径。
7. 原生会话：`session-prompt.ts` 与 `agent-session.ts` 的 durable user message 是完整上下文；不在 Studio 进程内建 Agent loop。执行首条只给任务书路径与完成工具。
8. Promptfoo 评测是离线确定性 golden：改主 Bot prompt / 工具面 / 确认卡 / 摘要逻辑时同步 `evals/promptfoo/golden.json`、oracle 与断言，`pnpm eval:promptfoo` 必须全过。普通 CI 不调付费模型。
9. 视觉 / 广播：token 集中在 `styles.ts .cs-shell`；标题衬线，正文 UI 字体；Switch 用 Radix 的 switch 语义，Dialog / AlertDialog 交给 Radix 焦点管理；Select 原生是明确现状。focus 环与 `prefers-reduced-motion` 不可移除。
10. 提交前检查 `git status`：`dist/` 必须最新构建；不要提交 `coverage/`、`.releases/` 或真实用户数据 / 密钥。

## 何时必须说“未实现”

跨执行环境派发（Claude Code / Codex）、任意工具白名单、社交平台自动发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX 为稿件、模板市场、多用户 / 权限、成本账本、审计导出、内容历史版本、多人审批流仍未实现。长期记忆的抽取 / 召回质量、真实费用与时长以 MemOS 插件和当次原生会话为准；不要把未验证的模型 / 平台 / 设备说成已通过。

# 雕龙阁 UI Kit · 组件与控件复用规范

> 版本：**v0.29.7（页头操作去重与就近放置）**。雕龙阁只有一个外壳：侧栏 **创作 / Bot / Skill / 远端**。创作页由共享 `CreateWorkspace` 承载，本地与远端各自提供适配器；上下文条最左是 `WorkLocationPicker`（此计算机 / SSH / 管理远端…），随后是必选 Bot、模型、Skill 摘要；远端当前对话另有 Preset。侧栏「远端」是正常配置页（`RemoteConfigPage`）。**v0.19.0 删除了**旧 `MainQuestionDialog`、`MainModelPicker`、旧「工作台」Drawer、`MainApprovalList` / `MainJobList`、`ChannelChip` 与平台页；**v0.20.0 的会话级 `ConversationModelPicker` 保留**。视觉 token 与使用红线见 [DESIGN.md](../DESIGN.md)；组件实现唯一来源是 [`src/client/ui-kit.tsx`](../src/client/ui-kit.tsx)，图标唯一来源是 [`src/client/icons.ts`](../src/client/icons.ts)（Lucide，许可见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)）。本文是后续页面的组件选用、组合与扩展指南。

## 0. v0.24.0 创作页 Bot 直聊组件组合

### v0.26.0 统一外壳、工作位置与共享创作界面

应用只有一个外壳和四个侧栏入口：**创作 / Bot / Skill / 远端**；没有顶部「本地创作 / 远端创作」切换条，也没有独立远端创作页 / 远端页头 tab / 旧远端布局 CSS。桌面侧栏主导航可收起为 68px 图标轨道（`.cs-sidebar--collapsed`），切换按钮 `.cs-sidebarToggle` 位于 `.cs-sidebarHead` 品牌行右侧，偏好存 `creator-studio.sidebar.collapsed`；收起时仅保留品牌标、图标与计数徽标；导航按钮保留 `aria-label`（含数量），并通过共享 `Tooltip`（`side='right'`）在悬停 / 聚焦时显示入口名与待处理数量（如「Skill · 2 项待发布」），不再使用原生 `title`；展开态不显示提示。≤860px 保持顶部横向导航并隐藏切换按钮。`src/client/factory.tsx` 负责导航、工作位置状态、远端 `RemoteControlStore`、本地草稿 map 与独立错误边界；本地 snapshot 失败时仍渲染外壳、工作位置选择器与远端配置入口。`VisibilityScope({ active, children })` 仍是共享 kit 的可见性边界（inactive 时 Modal / Drawer / ConfirmDialog 不渲染 Portal、不获取焦点）。

- **工作位置（`work-location.tsx`）**：紧凑 `Button` 触发器 + 绝对定位弹层（`role="dialog" aria-label="工作位置"`），显示「此计算机 / SSH（主机列表）/ 管理远端…」。主机行用 `aria-pressed`，状态用文字 + 小圆点；Esc / 外部点击关闭、触发按钮带 `aria-haspopup` / `aria-expanded`。可保存 / 发现多台主机，但单活跃远端；无主机时显示「还没有配置远端主机」与配置入口。样式只用暖纸墨绿 token（`.cs-workLocation*` 在 `styles.ts`）。
- **共享 `CreateWorkspace`（`pages-create.tsx`）**：props 除原有本地行为外，支持 `chat`、`artifactHref` / `artifactAvailable` / `loadArtifactText`、`draftController`、`composerDisabled`、`specLocked`、`locationPicker`、`extraContext`、`titleStatus`、`composerNotices`、`extraComposerActions`、`taskExtras`、`stageForCreation`、`archiveBlocked`。本地 `CreatePage` 包装保留 `useConversation` / `usePendingQuestion` 与本地 artifact URL；`factory` 以受控 `draftController` 按对话保留本地草稿。远端适配器传入远程 chat、CAS `runAction`、远端交互弹窗、Preset、停止 / 队列 / 放弃与权威 `archiveBlocked`；不再复制消息流、composer、任务 / 对话 Drawer 或预览 Modal。
- **远端配置页（`remote/config-page.tsx`）**：普通 `.cs-page`，用 `PageHeading` / `Card` / `SectionHeader` / `Field` / `TextInput` / `Select` / `SegmentedControl` / `Tabs` / `TabPanel` / `Button` / `Badge` / `Chip` / `Stat` / `InfoTip` / `Tooltip` / `Notice` / `EmptyState` / `Modal` / `ConfirmDialog` 组合；布局类仅在 `remote/styles.ts` 的 `.cs-remoteWorkspace` / `.cs-remoteHostsPane` / `.cs-remoteHost*` / `.cs-remoteMain*` / `.cs-remoteTechInfo*` / `.cs-remoteConfig*` / `.cs-remotePrepare*`，不定义第二套颜色。页面为双栏：左侧主机栏（已保存主机 + SSH 发现）使用 `Button` / `IconButton` / `Badge` / `InlineLoading` / `InlineError`，右侧当前主机工作区使用 `Card` / `Badge` / `Chip` / `Stat` / `Button` / `Icon` / `Spinner` / `Notice` / `InfoTip` / `InlineError`；就绪后以 `Tabs` / `TabPanel` 切换模型 / Bot 副本 / 执行运行时，模型概览用 `Stat`，Bot / 运行时元数据用图标 `Chip`，简介 / 解释用 `InfoTip`；窄屏（≤900px）单列堆叠。「运行中任务」使用 `.cs-remoteWorkStatus` 内紧邻的 `InfoTip`（`side='right'`、`align='start'`、`heading='运行中任务'`），不把状态胶囊整体包成悬浮触发器；v0.29.0 起不再使用 `.cs-remoteTabs` / `.cs-remoteTab*` 手写 tabs，也不再把手写 `role="tab"` 按钮放在 `.cs-remoteTabs` 中；test 直接按 tab 名查找 `tabpanel`（Radix 用 `aria-labelledby` 关联触发器）。页头 `PageHeading` 不再放「刷新状态」「添加主机」文字按钮：全局刷新由壳层顶栏刷新图标承担（`refreshToken` 传入 `RemoteConfigPage`，变化时重载 Bot 快照 / 模型配置 / 运行时目录）；有已保存主机时，手动添加入口在左侧主机栏 `主机` 标题右侧，使用 `IconButton`（`icon='plus'`、`label='添加主机'`、`title='手动添加主机'`）+ 计数 `Badge` 的 `.cs-remotePaneHeadActions` 分组；无已保存主机时不渲染该按钮，仅由右侧空卡 `EmptyState` 的「手动添加主机」主按钮提供，避免重复入口。`RemoteControlStore` 只加载本地 Host 数据（status / hosts / sshConfig），不自动连接、准备或启动；显式确认「准备环境并连接」后，store 持有后台准备任务与 6 步进度状态，配置页卸载 / 切换页面不丢失。
- **远端创作适配器（`remote/create-page.tsx`）**：用共享 `CreateWorkspace` 渲染远程快照；v0.29.1 起优先用 Host `runtime` 或浏览器缓存（`RemoteSessionStore` 按 hostId + deploymentId 写入 `localStorage`）立即渲染，后台请求最新快照并在页头标题旁显示 quiet 状态「正在后台刷新…」（`title` 保留完整说明「正在后台刷新远端工作区… 当前显示上次确认的内容。」，不占 composer 上方、不自动朗读）；没有任何缓存时显示 `.cs-remoteSkeleton` 工作区骨架（保留主机名、「正在读取远端工作区」与后台加载标签）。远程快照规范化 `activeConversationId` / `pendingAttachments` / 已验证交付；`RemoteSessionStore` 按主机 / 对话保留草稿与未知操作；`RemoteChatWindow` 跟随会话并在 follow 之外用 `readSession` 回填历史；snapshot 按 cursor 合并，不覆盖更新的事件；`turn/end` 错误投影为 `sessionError`（`NO_ADAPTER` 映射为中文模型配置说明）；交互问答 / 审批用现有 `.cs-ask*` 结构；停止 / 清空队列 / 放弃与 Preset 通过槽位嵌入。工厂用 `localStorage` 记住上次 local / remote 工作位置；上次为远端且主机仍存在时自动连接并加载最新对话，主机不存在时回退本地。远端配置页的「远端模型」`Card`（v0.27.3）：显示服务 / 模型 / 凭据概览、服务卡与模型标签、接口信息、DSH 默认模型可用性；默认模型不可用时说明原因，并可用 `Select` + `ConfirmDialog` 从已配置模型显式设为默认。同步弹窗使用 `Modal wide`、本机服务选择卡（`Button` + `aria-pressed`，页面专属 `.cs-remoteModelSource*`）、同步预览、远端覆盖 / 新增提示与 `Switch` 凭据同步开关；主按钮随选择显示「同步配置与凭据」或「仅同步模型配置」。复用 `Badge` / `Chip` / `FieldGroup` / `Switch` / `InlineLoading` / `Notice` / `EmptyState` / `ConfirmDialog` / `Modal`；不新增 kit 通用组件或 API。未就绪时在同一个创作页框架显示连接 / 管理引导。

- **入口与 H1**：`pages-create.tsx` 顶部左侧 `.cs-createHeading` → `.cs-createTitleRow` 内是可选 `.cs-createEyebrow`「创作」品牌浅底胶囊 + 24px 展示字体 H1 `.cs-createTitle`（移动端 20px）；有任务书且未手动改名时 H1 用任务书标题，手动 `titleEdited` 优先，自动首条 URL 标题退成「链接 · 主机名」/「链接对话」，空标题「新对话」。右侧 `.cs-createTopActions` 与标题行对齐，`Button`（`size="sm" variant="quiet"`）承载「新对话」（`icon="plus"`）与「对话」（`icon="folder"`，`aria-label="对话列表"`），已有 `sessionId` 时用 `IconButton`「在 DSH 中打开」（`external` 图标，`label` / `title`）。「新对话」「对话」是重要入口，保留图标 + 文字，不改成纯图标。v0.23.0 在同一动作区加入「任务」入口：`book` 图标 + 可见「任务」+ `.cs-taskEntryMeta` 阶段胶囊（按 `taskEntryStage.tone` 使用 `--success/--warning/--danger` 色调）+ 有交付时的 `.cs-deliverablesCount`，`aria-label` 含状态与交付数，`aria-haspopup="dialog"` / `aria-expanded`；只在当前对话有 `brief || executedAt` 后渲染。
- **标题下上下文条**：`.cs-createContext`（`aria-label="当前 Bot 上下文"`）为无外框的轻量胶囊条，直接子项 `.cs-createContext > *` 为 32px 高、999px 圆角浅底胶囊（gap 8px / 窄屏 6px，无竖线分隔），依次放工作位置、必选 Bot 选择器、模型 / 推理等级、Skill 摘要与远端 Preset；每项由图标 + 小标签 + 值组成，`.cs-contextLabel` / `.cs-botPickerLabel` / `.cs-workLocationTriggerLabel` 为 10.5px muted，值为 13px / 600。Bot 用 `.cs-botPicker` + kit `Select` 渲染原生 `<select className="cs-botSelect" aria-label="选择 Bot">`；未选时 `.cs-botSelect--missing`，首条消息后 `Select disabled`、去边框和箭头并保持可读。`.cs-contextGroup` 里是 `模型` + `.cs-composerModelPicker`，以及 `Skill` + `<details className="cs-contextSkillDetails">`，`summary.cs-contextSkillSummary`（`aria-label="查看已绑定 Skill：N 个"`）显示 `Skill N 个` /「未绑定」，面板 `.cs-contextSkillPanel` 用 `.cs-contextSkillList` / `.cs-contextSkillItem` / `.cs-composerSkill` 名称 + `.cs-contextSkillDesc` 说明，未绑定 `.cs-composerSkillEmpty`「未绑定 Skill」。模型推理等级 `.cs-composerModelTriggerEffort` 为品牌浅底胶囊；上下文条内模型组图标位于标签前、触发器内 sparkle 隐藏（保存 Spinner 保留）；Skill 摘要 `.cs-contextSkillSummary` 在上下文条内去外框；模型菜单仍用 `.cs-composerModelMenu`（`.cs-createContext .cs-composerModelMenu` 向下展开），不改 `role="menu"` / `menuitemradio` 行为。组件实现仍是 `ConversationModelPicker`，只调用 `model.catalog` / `conversation.model.set`。此组合是页面专属，不新增 kit 通用 API。
- **composer**：唯一 `<form className="cs-chatComposer">`（`onSubmit={sendMessage}`）只放 `TextArea.cs-composerInput`（`resize:none`）、回形针 `IconButton` + hidden `FileInput`、有文本 / 附件 / botError 时才渲染的「橡皮」`IconButton` 与主操作按钮。`.cs-botPrompt` 内用 `InlineError` 提示「请先选择 Bot 再发送消息。」；未选 Bot 且已输入内容或发送被拒时才显示「请先选择 Bot，再开始对话。」，初始空态不再重复静态提示。**v0.27.8 起**支持 `onStop` / `stopVisible` / `stopDisabled`：远端轮次运行且草稿为空时，主操作变为 40px 圆形实心停止按钮（方形图标，替换发送）；运行且已有草稿时，停止作为紧凑圆形图标留在发送旁；空闲时不渲染停止。远端 `extraComposerActions` 用 `IconButton`（`queue` 图标 + `badge` 数量）只在权威队列非空或存在待核对 chat 提交时显示清空队列；无创建记录时的放弃恢复入口用 danger 图标；不再使用长文字按钮。不要再把 Bot / 模型 / Skill 选择器放回 composer，不要恢复旧「指定 Bot（可选）」、平台控件或主 Bot 模型位。
- **消息流**：`.cs-chatStream` 内每条消息仍是 `article.cs-chatMsg`；助手回复的 `.cs-chatBubble` 去边框 / 背景 / 阴影，正文直接排纸面并保留 34px 左内边距；每条助手输出消息独立成块，各自渲染 `.cs-chatMeta`（sparkle 头像 + `.cs-chatAuthor`）并使用正常 24px 间距；不再使用 `.cs-chatMsg--continued` 或负 margin 合并连续回复。用户消息靠右浅品牌气泡，不渲染角色头或「你」。正文用 `Markdown`：`.cs-md` 支持安全图片（`.cs-mdFigure` / `.cs-mdImageWrap`）、自动链接、标题 / 列表 / 表格 / 引用 / 代码；附件名走 `.cs-chatFiles` / `.cs-briefFile`，助手图片附件有安全 URL 时渲染 `.cs-chatImage` 预览；运行中 `.cs-mainChatState` 只写「正在处理…」；`Notice` + `Button` 做读取失败重试；不渲染旧欢迎语。
- **待回答问题（`BotQuestionDialog`）**：页面专属组合，用 `Modal`（标题「{当前 Bot 名} 想确认一下」）+ `Button` / `TextInput` / `Notice` / `InlineError` 原子，`.cs-askList` / `.cs-askItem` / `.cs-askMeta` / `.cs-askQuestion` / `.cs-askOptions` / `.cs-askOption` / `.cs-askCheck` / `.cs-askOptionText` / `.cs-askCustomLabel` 负责布局。选项 `role="radio"` 或 `role="checkbox"` + `aria-checked`；只读 `uiSession.pendingInteractions` 中当前会话的 `PendingQuestion`（kind `question`），通过 `PendingQuestion.answer({ answers })` 回传；关闭 / 跳过提交空答案；提交中禁用、失败可重试。它不替代 kit 表单控件；不在页面复制 `.cs-btn` / `.cs-input` 原子类。旧 `MainQuestionDialog` 已删除，不要恢复。
- **任务书预览 / 审阅**：`TaskBriefPreviewModal` 用 `Modal`（wide）+ `.cs-briefPreview` / `.cs-briefPreviewMeta` + `Markdown`；待确认 footer 有 `Button`「去确认任务书」。审阅用 `Modal title="审阅任务书" subtitle="{Bot} · 确认后会在当前对话开始执行" wide` + `Card.cs-briefReview`，内部 `Field` + `TextInput.cs-briefTitleInput` / `TextArea.cs-briefEditor`（标题 / 正文必须可编辑、必填）、`<details className="cs-briefIdea">`、只读 `.cs-briefFiles`、`.cs-briefHint` 与 quiet「取消」+ primary「开始创作」。两个 Modal 都从当前对话的 creation 读取；不是第二个 composer。
- **任务入口与「任务与交付」Drawer**：`ConversationTaskPanel` / `ConversationTaskCard` 使用 `Card` + `Badge` + `Button`，从主对话移到顶栏「任务」入口打开的 `Drawer title="任务与交付"`；`aria-label="当前任务与交付"`。`.cs-taskPanel` 仅存在于 Drawer 内，`width:100%`、无外边距；Drawer 内 `.cs-taskPanel` / `.cs-taskList` 为 `flex:1 1 auto`，交付展开时 `.cs-taskCard--deliverablesOpen` 让卡片与 `.cs-deliverables` 填满剩余高度，`.cs-deliverablesBody` 取消固定 `max-height` 并内部滚动（展开前仍默认收起）；`.cs-drawerBody .cs-taskCard` 去外框 / 阴影 / 内边距，`.cs-taskHeading` 一行显示「当前任务」与 `.cs-taskControls`（阶段 Badge + 任务书 / 审阅），`.cs-taskTitle` 移到下一行以展示字体完整显示。远端 `taskExtras` 通过 `Drawer footer` 的 `.cs-taskDrawerFoot` 固定在底部；无提示且无需放弃时不渲染 footer。类 `.cs-taskPanel` / `.cs-taskList` / `.cs-taskCard` / `.cs-taskTop` / `.cs-taskHeading` / `.cs-taskPanelTitle`「当前任务」/ `.cs-taskTitle` / `.cs-taskControls` / `.cs-taskActions` / `.cs-taskEntryMeta`。有 brief 时是带文字 `Button`「任务书」（`aria-label="预览任务书：{title}"`），待确认时还有「审阅并开始」。不再渲染 `RoleAvatar`、Bot 名或相对时间。交付文件默认收起，用 `.cs-deliverablesToggle`（`aria-expanded`）展开 `.cs-deliverablesBody`（限高内部滚动）；其余 `.cs-artifactImages` / `.cs-artifactThumb` / `.cs-artifactFiles` / `.cs-artifactFile*` / `.cs-artifactDownload` / `.cs-artifactAction` 不变。任务书预览 / 审阅和交付文件预览 Modal 可叠在 Drawer 上，关闭后回到 Drawer。
- **交付文件预览**：`ArtifactPreviewModal` 用 `Modal`（wide）+ `.cs-artifactPreview` / `.cs-artifactPreviewBody` / `.cs-artifactPreviewLoading`（`Spinner` + 文案）/ `.cs-artifactPreviewImage` / `.cs-artifactMarkdown` / `.cs-artifactText` / `.cs-artifactPreviewEmpty`；footer 是 quiet/primary 的 `Button`「关闭」与 `ButtonLink`「下载文件」（`.cs-artifactPreviewDownload`，`flex: 0 0 auto`）。下载链接有原生 `<a>` 语义，不能手写 `.cs-btn` 或复用 30px 图标 `.cs-artifactDownload`。
- **对话 Drawer**：`Drawer title="对话"` 内 `SegmentedControl`（`ariaLabel="对话状态"`、`variant="tabs"`）切「进行中 / 已归档」，右侧「新对话」次按钮；行 `.cs-conversationRow` 用一个原生行主体 `<button className="cs-conversationOpen">` 与 `IconButton` 动作组（重命名、归档 / 恢复 / 删除）。删除只在已归档段显示，用 `ConfirmDialog`（标题「删除这段对话？」、确认按钮「删除对话」、`busy` 绑 `conversationBusyId`）；归档 / 恢复 / 重命名复用 `Button` / `TextInput`（inline 表单仍在同一行，`aria-label="对话标题"`、`maxLength=60`、autoFocus、保存 / 取消文字按钮）；空列表 `EmptyState inline`；footer 只放「长期记忆」+ `MemOS Viewer` 外链（`.cs-workbenchMemory` 为历史类名，只作布局修饰）。切换对话复用同一个 composer，不在 Drawer 内嵌输入框或任务卡。任务与交付 Drawer 也复用同一 `Drawer`，只用 `ConversationTaskPanel`，不另造抽屉原语。
- **空态 / 反馈**：没有消息且当前对话未开始 session 时，在 `.cs-mainChat--start` 内渲染 `.cs-startHero`：未选 Bot 时显示「开始创作」眉题、H2「选择一位 Bot，开始这次创作」、说明与 `.cs-startBotGrid`（所有可用 Bot 的 `.cs-startBotCard`：`RoleAvatar size="role"` + 名称 + 最多三行简介 + chevron；`aria-label="选择 {Bot 名}"`、`aria-describedby` 简介；点击走 `conversation.bot.set`；忙碌 / 锁定禁用；无 Bot 时 `EmptyState inline`）。已选 Bot 时不显示眉题与卡片：`.cs-startHeroTop` 与 composer 同宽左对齐，`RoleAvatar size="role"` + `.cs-startHeroCopy`；`.cs-startHeroHead` 同一行相邻放置衬线 `和 {Bot} 一起创作` 与 quiet `Button`「更换 Bot」（`refresh` 图标，`title="重新选择 Bot"`，清空 Bot 回到选择卡；忙碌 / 锁定禁用），空间不足时换行；下方是 Bot 简介与 `.cs-startHeroNote`（`book` 图标 +「Bot 会先和你确认任务书，再开始执行。」），不使用独立居中提示。卡片桌面三列、5 张时第二行居中，`<=760px` 两列、`<=560px` 单列。已有 session 但没有可显示消息时，显示可重试的 info `Notice`「这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。」，不渲染空白；远端 `sessionError` 用 warning `Notice` 显示在消息流末尾。不渲染 `.cs-mainChatLog` 或旧欢迎文案（即使有任务，也只通过顶栏入口查看）；有 `brief || executedAt` 后顶栏「任务」入口才出现。成功 / 失败反馈走既有 `runAction` toast 与就地 `InlineError`，动作串行锁。新增图标按钮必须有 `aria-label` + `title`（如 `归档对话：{title}`、`删除这段对话…`）。

## 1. 为什么固化、固化在哪里

v0.6.0 重做了视觉与交互，但控件当时仍由页面里重复的 JSX 拼装。v0.6.1 把通用控件收进 **UI kit**；v0.19.0 继续沿用这套 kit 边界，不改视觉语言。

```text
src/client/ui-kit.tsx     组件实现（通过注入的 React 创建 hooks）
src/client/core.tsx       数据 / 文案辅助 + createUiKit 聚合入口
src/client/pages-*.tsx    只做页面组合与领域控件（Bot 问句 / 任务卡 / 审阅 / 预览 / 对话 Drawer / Skill 文件树 / 上传 / A/B）
src/client/chat-messages.ts  DSH 原生会话事件 → 对话消息投影
src/client/styles.ts      token（顶部）+ 组件样式（v0.6 层 + v0.6.1 kit 适配层 + 当前页面层）
test/client-ui-kit.test.tsx      组件变体、状态、可访问性回归
test/ui-kit-contract.test.ts     页面不得绕过 kit 重新拼原子类 / 原生表单控件
docs/COMPONENTS.md        本文件
```

**怎么用：** 页面工厂签名保持 `(React, core)`，从 `core` 解构组件即可；不要从 `ui-kit.tsx` 单独 new 一套 React 运行时。

```tsx
export function createExamplePages(React: any, core: any) {
  const {
    PageHeading, SectionHeader, Card, Button, IconButton, Badge,
    Field, TextInput, SegmentedControl, EmptyState, Notice,
  } = core;

  return function ExamplePage() {
    return (
      <div className="cs-page cs-examplePage">
        <PageHeading
          title="示例"
          description="一行短说明，解释这一页做什么。"
          actions={<Button variant="primary" icon="plus" onClick={() => openCreate()}>新建</Button>}
        />
        <Notice>模型目录不可用时，用一句原因 + 一个低优先级的出路。</Notice>
        <Card as="section" className="cs-exampleCard">
          <SectionHeader title="最近" actions={<Badge tone="success">已保存</Badge>} />
          <Field label="名称" hint="给用户看的名字">
            <TextInput value={name} onChange={event => setName(event.target.value)} aria-label="名称" />
          </Field>
          <Button icon="check" loading={saving} loadingLabel="正在保存…" onClick={save}>保存</Button>
          <IconButton icon="trash" tone="danger" label="删除示例" onClick={() => setConfirmOpen(true)} />
        </Card>
        <EmptyState icon="file" title="还没有示例" description="创建后会出现在这里。" />
      </div>
    );
  };
}
```

## 2. 规则速览

1. **原子控件只从 kit 取，配置不是纯文本。** 页面里不得再出现 `cs-btn` / `cs-iconBtn` / `cs-input` / `cs-textarea` / `cs-select` / `cs-field` 等原子类或裸的 `input / textarea / select`。可选 / 可切换 / 可编辑的配置必须由 `Select`、`Switch`、`SegmentedControl`、`Tabs`、`Button` 等正确控件承载，不能用 `<span>` / `<div>` / 段落文本冒充标签或选项。需要新控件先改 kit，再加测试与本文。唯一例外是 Skill 多选卡的 `type="checkbox"`；标题下上下文条的 Bot 选择器用 kit `Select`（底层是原生 `<select>`）。
2. **页面专属布局留在页面。** `.cs-page`、`.cs-roleGrid`、`.cs-skillLayout`、`.cs-briefReview`、`.cs-task*`、`.cs-artifact*`、`.cs-ask*`、`.cs-conversation*` 这类布局 / 领域类仍可由页面组合；原子样式不能复制。
3. **只消费语义变体。** `Button` 用 `variant` / `size`；`IconButton` 用 `tone`；`Notice` 用 `tone`；`EmptyState` 用 `inline`。不要用 `style` 或新 className 重造颜色、圆角、阴影。
4. **上下文修饰类允许但不滥用。** 例如 `.cs-roleEdit`、`.cs-sessionIconBtn`、`.cs-composerSend`、`.cs-quietBtn`、`.cs-attachBtn`、`.cs-attachmentRemove`、`.cs-botSelect`、`.cs-botSelect--missing`、`.cs-botPrompt`、`.cs-artifactPreviewDownload` 只处理布局或紧凑尺寸；**不要**在 className 里塞 `--primary`、新颜色、新圆角。
5. **一屏一个主任务、一个主按钮。** 同屏只留一个 `variant="primary"` 作为用户下一步；其他动作按层级降为 `secondary` / `quiet`；破坏性操作才用 `danger`。
6. **可访问性是组件 API 的一部分。** 仅图标按钮必须给 `label`；表单控件用 `Field` 包住（或已有 `aria-label`）；切换用 `aria-pressed`、开关用 `role="switch"`；错误用 `role="alert"`、加载与提示用 `role="status"`；不能删掉 focus 环。
7. **v0.6 的审美是基线。** 暖纸与墨绿、衬线标题 400、220px 暖炭侧栏、浅纸卡 + 淡阴影、10px 控件圆角、40px 主控件、浅纸弹窗与 fixed footer。新组件默认继承这些，不另开视觉风格。
8. **图标是信息载体，不是装饰。** 所有图标从 `Icon` 取，语义名称统一在 [`src/client/icons.ts`](../src/client/icons.ts) 维护；页面不得手写 SVG path 或直接 import 第三方图标。状态 / 元数据优先 `Badge` / `Chip` + `icon`，概览数字用 `Stat`，简单说明用 `InfoTip` / `Tooltip`，不把说明常驻为整段正文。仅图标按钮必须有 `label` + `title`；状态不能只靠颜色或图标表达，仍保留可访问文字。
9. **开源基元在仓库内可修改。** Dialog / AlertDialog / Switch / Tabs / Tooltip 基于 `radix-ui`；新控件优先复用 Radix + kit，再考虑新增。图标来自 Lucide（ISC / Feather MIT），许可与归属见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
10. **真实窗口证据是门禁。** v0.20.0 已于 2026-12-26 完成官方包真实窗口验收（8 张截图见 [v0200-manifest.json](screenshots/v0200-manifest.json) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)）；v0.19.1 / v0.19.0 及更早 screenshot / manifest 只作历史，不能当当前版本验收；未手测的边界以 UI-ACCEPTANCE 为准。数据属性 / 角色 / 焦点 / `aria-*`、原有 open / close / busy 行为不得为了新样式删除。

## 3. 组件目录

### 3.1 版面与容器

| 组件 | 关键 props | 用途 / 约定 | 产出类名（勿绕过组件手写） |
| --- | --- | --- | --- |
| `PageHeading` | `title`（必填）、`description?`、`actions?` | 管理页唯一主标题；`description` 只写一行短说明，不写教程；`actions` 放页面级动作（通常一个主按钮 + 一个次按钮）。创作页不使用（全宽会话顶栏自建）。 | `.cs-viewHead` / `.cs-viewTitle` / `.cs-viewSub` / `.cs-headActions` |
| `SectionHeader` | `title`、`actions?`、`className?` | 页内分区标题；`actions` 放筛选器或小型次操作，不放主 CTA。 | `.cs-sectionHead` / `.cs-sectionTitle` |
| `Card` | `as?`（默认 `article`）、`className?`、其原生属性 | 纸张卡面基元；默认带暖纸底、发丝边、14px 圆角与 low shadow。用 `className` 接具体卡片排版类（`.cs-roleCard`、`.cs-skillCard`、`.cs-briefReview`、`.cs-taskCard` 等）。 | `.cs-surface` + 页面类 |
| `EmptyState` | `icon?`、`title?`、`description?`、`inline?`、`children?` | 真正没有对象时使用。`inline` 用于弹窗 / Drawer 内部；`children` 放失败原因等附加说明。 | `.cs-empty` / `.cs-empty--inline` / `.cs-emptyIcon` / `.cs-emptyTitle` / `.cs-emptyText` |
| `FormGrid` | `children`、`className?` | 两列表单行（<=860px 单列）；放两个 `Field`。 | `.cs-formGrid` |

### 3.2 动作控件

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Button` | `variant`: `'primary' \| 'secondary' \| 'quiet' \| 'danger'`（默认 `secondary`）；`size`: `'md' \| 'sm'`；`icon?` / `iconAfter?`（Icon 名）；`iconSize?`；`loading?`；`loadingLabel?`；`disabled?`；`type`（默认 `button`）；`className?`；其余原生 button 属性透传 | **primary** 墨绿实心，一屏一个主行动；**secondary** 纸底描边（取消 / 普通动作）；**quiet** 透明，仅低权重动作（新对话、对话、清空、审阅取消）；**danger** 错误色描边，用于已确认的删除。`loading` 会禁用按钮、前导 icon 换成 spinner、并用 `loadingLabel` 替换文字；`iconAfter` 在 loading 时隐藏。`type="submit"` 用于弹窗表单提交。 |
| `ButtonLink` | `variant`: `'primary' \| 'secondary' \| 'quiet' \| 'danger'`（默认 `secondary`）；`size`: `'md' \| 'sm'`；`icon?` / `iconAfter?`（Icon 名）；`iconSize?`；`className?`；原生 `<a>` 属性透传（如 `href`、`download`） | 链接版按钮，仅用于必须保留原生链接语义的受控动作（如下载），与 `Button` 共用 `.cs-btn` 变体、尺寸、圆角与间距；不提供 `loading` / `disabled`。页面不得手写 `cs-btn` 链接；带文字下载不得复用 30px 图标下载样式 `.cs-artifactDownload`。 |
| `IconButton` | `icon`（必填）、`label`（必填，作为 `aria-label`）、`title?`（默认同 label）、`tone`: `'default' \| 'danger'`、`iconSize?`（默认 14）、`loading?`（可选，显示 Spinner 并禁用 / `aria-busy`）、`badge?`（可选数量徽标，`aria-hidden`）、`className?`、原生 button 属性 | 仅图标按钮。语义是「删除」时用 `tone="danger"`；`label` 要带对象名（如 `归档对话：{title}`、`预览任务书：{title}`）；`title` 可更短。`loading` 时用 Spinner 替代图标并保持按钮宽度，避免异步队列操作抖动。`badge` 只显示紧凑数量，不改变 `aria-label`，因此 `label` 仍须包含数量（如 `清空待发送队列（2 条）`）。`disabled` + `title` 解释为何不可用。上下文紧凑尺寸用 `.cs-sessionIconBtn`、`.cs-taskPreviewAction`、`.cs-artifactAction`、`.cs-remoteQueueDock .cs-iconButton` 等修饰类。 |
| `SegmentedControl` | `ariaLabel`（必填）、`value`、`onChange(value)`、`items: [{ value, label, count? }]`、`variant`: `'pill' \| 'compact' \| 'tabs'`（默认 `pill`）、`className?` | 原生 `<button aria-pressed>` 分段切换。`pill`：视图切换（如 A/B 的文件差异 / 运行对比）；`compact`：筛选；`tabs`：v0.19 的对话状态「进行中 / 已归档」用 `ariaLabel="对话状态"`。`value` 必须唯一；切换不会重置页面其他输入状态，调用方自己保证。 |
| `Tabs` / `TabPanel` | `Tabs`: `ariaLabel`、`value`、`onChange(value)`、`items: [{ value, label, icon?, count?, title? }]`、`children`；`TabPanel`: `value`、`children`、`aria-label?` | v0.29.0 起用 Radix Tabs 承载真实 tablist / tab / tabpanel（触发器和面板用 `aria-controls` / `aria-labelledby` 关联；`TabPanel` 的 accessible name 来自触发器文字）。配置页工作区与未来任何页内分段切换用它；不要再手写 `role="tab"` 按钮。`TabPanel` 由主动值挂载，未激活面板不进入 DOM。 |

按钮禁用与 loading：`Button` 在 `loading` 时自动 `disabled` 与 `aria-busy`，调用方仍可传自己的 `disabled` 条件。不要手写 spinner 在按钮里；需要不同加载文案时传 `loadingLabel`。

### 3.3 展示、标识与反馈

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Badge` | `tone`: `neutral` / `success` / `warning` / `danger` / `info` 等；`icon?`；`children`；`className?`；原生 span 属性 | 状态、阶段、草稿标记。始终「色 + 文字」双编码；不给普通装饰使用。任务书「待确认」warning；「执行中」「已完成」success。带 `icon` 时以图标替代默认圆点（`cs-badge--icon`）。 |
| `Chip` | `small?`、`dot?`、`icon?`、`tone?`（色调）、`className?`、原生 span 属性 | 静态胶囊标签；不可点击的标签不要伪装成按钮。`icon` 用图标替代圆点承载模型 / 版本 / 来源 / Skill 等元数据；`title` 可提供完整值。 |
| `Stat` | `icon?`、`label`、`value`、`tone?`、`title?`、`className?` | 图标 + 标签 + 数值的概览项（模型服务数 / 模型数 / 凭据就绪等）。用 `Stat` 替代「模型服务 3 模型 20 凭据就绪 3/3」的平铺文本；文本节点保留 `label + 空格 + value` 以便读屏与测试。 |
| `Tooltip` | `content`、`children`、`side?`、`align?`、`heading?`、`delayDuration?`（默认 250ms） | Radix Tooltip 的薄封装；用于悬停 / 聚焦的简短解释。`content` 为空时原样返回 `children`；`heading` 渲染为提示标题，正文放在 `.cs-tooltipText`；`align` 默认 `center`。提示要避开标题与操作区时显式传 `side` + `align`。Portal 挂到组件内渲染的 `.cs-tooltipHost` 固定图层（作为 `.cs-shell` 后代继承 `--cs-*` token），**不要**直接挂到 `document.body`，否则背景 / 文字 token 失效。需要支持点击 / 触屏入口时用 `InfoTip`。 |
| `InfoTip` | `label`（必填，无障碍名）、`children`（说明内容）、`side?`、`align?`、`heading?`、`delayDuration?`、`iconSize?` | 图标化的说明入口（22px info 按钮）；悬停、聚焦或点击时通过 Portal 显示说明，不把说明常驻为正文。默认延迟 250ms；`heading` + 正文形成「标题 / 说明」结构。仅用于解释 / 帮助，不替代错误提示或关键状态文字；`label` 由调用方写成具体问题（如「运行中任务说明」）。状态胶囊本身不要整体包成提示触发器；紧邻放置 `InfoTip`，并用 `side` / `align` 避开标题与操作区。与 `Tooltip` 共用 `.cs-tooltipHost` 固定图层，确保深墨底 / 浅字来自壳内主题 token。 |
| `RoleAvatar` | `role`（至少 name）、`size`: `'sm' \| 'big' \| 'role'` | 首字圆形头像，颜色由名称派生；`aria-label` = role.name。 |
| `Switch` | `checked`、`onChange(next)`、`label`、`disabled?` | 二元设置（如 DSH 评审）。v0.10.0 起由 Radix Switch 提供（`radix-ui`），保留 `role="switch"` / `aria-checked` / label 可见；表单内自动用隐藏 input 支持提交。 |
| `Spinner` | `size?`（默认 14） | 纯视觉 spinner，无文字时可放在已带 `role="status"` 的容器内。不要单独作为加载反馈而不给文字。 |
| `InlineLoading` | `label`、`className?` | 行内加载（读取模型目录 / 校验上传）；自带 `role="status"` 与 spinner + 短句。 |
| `InlineError` | `children`、`className?` | 表单 / 附件 / 上传 / 未选 Bot 的错误文案，`role="alert"`；错误原因用中文、可理解，不静默吞错。 |
| `Notice` | `tone`: `'neutral' \| 'info' \| 'success' \| 'warning' \| 'error'`（兼容 `warn` / `danger`；默认 `warning`）、`prominence`: `'quiet' \| 'inline' \| 'strong'`（默认 `inline`）、`icon?`、`action?`、`children`、`className?`、`live?` | 页内提示条，一条只讲一件事。`quiet`：低干扰状态（无边框 / 无底色、11.5px muted、可省略、附标题或所属区块、`aria-live="off"`，不占 composer / 主操作）；`inline`：浅纸底 + 色条 + 图标，就近放在所属区域；`strong`：需行动的高优先级提示，增强边框 / 字重，`action` 一般是一个 `size="sm"` 次按钮，warning / error 自动 `alert`。tone 决定图标 / 颜色；默认 warning 用 alert icon，success 用 check，info / neutral 用 info。依据 [DESIGN.md](../DESIGN.md)「提示与反馈体系」选型；不要放长教程或多颗按钮。 |
| `Toast` | `tone`: `'neutral' \| 'info' \| 'success' \| 'warning' \| 'error'`（默认 `info`，兼容 `warn` / `danger`）；`icon?`；`children`；`className?` | 全局一次性反馈：由壳层固定底部居中并计时自动关闭，只放一句动作结果。success / info / warning 为 polite `status`，error 为 assertive `alert`；不承载输入校验、长教程或需要持续操作的内容（分别用 `InlineError` / `Notice` / `Modal`）。壳层不再手写 `.cs-toast` 结构。 |

### 3.4 表单控件

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Field` | `label?`、`hint?`、`children`、`className?` | 单个控件的 `<label>` 外壳。可见 `label` + 控件 + 可选 `hint`。短标题（如任务书标题）可只给控件 `aria-label` 而 `label` 留空，但必须保留可访问名。 |
| `FieldGroup` | `label?`、`children`、`className?` | 多个控件的字段组（例如 Skill 多选卡）；用 `<div class="cs-field">`，不把一组 checkbox 包进 `<label>`。 |
| `TextInput` | 原生 input 属性；`className?` | 单行输入。默认 `.cs-input`；在具体场景可追加 `.cs-briefTitleInput` / `.cs-conversationRenameInput` 等排版修饰类；`aria-label` 用于与可见 label 不同的精确可访问名。 |
| `TextArea` | 原生 textarea 属性；`className?` | 多行输入（任务书正文 / 领域设定 / A/B 任务），默认 `.cs-textarea`；高度用 `style.minHeight` 或场景类，不另造边框。 |
| `Select` | 原生 select 属性；`children` options；`className?` | **保留原生 `<select>`**：标题下上下文条的必选 Bot 选择器（`.cs-botSelect`，`aria-label="选择 Bot"`）与 Bot / Skill 表单里的 Agent / 模型 / 分类选择都用它；既有页面与测试直接传 `<option>` children 并读 `onChange(event)` / `fireEvent.change`，不要迁成 Radix Select 破坏 API。`aria-label` 给精确名称。其它 Dialog / AlertDialog / Drawer / Switch 已迁 Radix。 |
| `MultiSelect` | `ariaLabel`、`value: string[]`、`onChange(next)`、`options: { value, label, color? }[]`、`placeholder?`、`disabled?`、`className?` | v0.13.1 引入的通用多选下拉（`ariaLabel`、`listbox`、`option`）仅保留为 kit 基础组件；**v0.13.3 起创作 composer 不再使用，v0.18.0 起也不用于平台**；组件与单元测试保留，其他确实需要多选的场景可复用。 |
| `FileInput` | `label`（必填，作为 aria-label）、`inputRef`、其余原生 file 属性 | 隐藏的原生文件选择器（`.cs-fileInput`）。点击触发由调用方的可见 `Button` / 上传选择卡负责；`inputRef` 兼容现有 ref 用法。 |

所有输入都保留 focus 环与可读对比度；`disabled` 状态必须明显降权；错误用 `InlineError` 就近呈现。新增表单时优先 `Field` + `TextInput / TextArea / Select`，不要直接写 `<input className="cs-input">`。

### 3.5 弹窗与确认

| 组件 | 关键 props | 用途 / 约定 |
| --- | --- | --- |
| `Modal` | `title`、`subtitle?`、`onClose`、`children`、`footer?`、`onSubmit?`、`wide?`、`busy?` | 唯一对话框基元。v0.10.0 起基于 `radix-ui/dialog`（Radix Dialog / Portal）；`role="dialog"`、`aria-modal`、标题关联、Esc / 遮罩关闭、焦点圈定与归还由 Radix 提供。通过 `.cs-modalHost` portal 留在 `.cs-shell` 内；`wide` 用于复杂编辑 / 审阅 / 预览（840px），body 是唯一滚动区。带 `onSubmit` 时自动用 form 包裹，footer 内主按钮用 `type="submit"`。**v0.10.1**：`busy` 请求中时 Esc / 遮罩 / 关闭按钮都不能关闭弹窗，调用方同时禁用字段与按钮。v0.19 的 `BotQuestionDialog`（待回答问题）、`TaskBriefPreviewModal`、审阅与 `ArtifactPreviewModal` 都复用它。 |
| `ConfirmDialog` | `title`、`message`、`confirmLabel?`（默认「确认删除」）、`busy?`、`busyLabel?`（默认「处理中…」）、`onCancel`、`onConfirm` | 删除 / 不可恢复动作的确认。v0.10.0 起基于 `radix-ui/alert-dialog`（Radix AlertDialog）；保留 `role="dialog"` / `aria-modal="true"`、纸底取消 + `danger` 主按钮。v0.19 对话删除为标题「删除这段对话？」、确认「删除对话」，`busy` 时取消 / 确认都禁用并阻断关闭；失败留在原地给错误反馈。 |
| `Drawer` | `title`、`onClose`、`children`、`footer?` | 右侧按需抽屉。v0.19 的「对话」Drawer 与 v0.23.0 的「任务与交付」Drawer 都用它；基于 `radix-ui/dialog`（与 `Modal` 同一 portal 留在 `.cs-shell`）；`role="dialog"`、`aria-modal="true"`、Radix 标题关联 / focus trap、Esc / 遮罩 / 标题栏关闭按钮、关闭后焦点归还原元素。`width: min(460px, 100%)`、全高，`.cs-drawerHead` / `.cs-drawerBody`（滚动区；任务 Drawer 的 `.cs-deliverablesBody` 为展开态内部滚动区）/ `.cs-drawerFoot`；不要用它做页内常驻侧栏，也不要嵌套第二套确认。 |
| `Markdown` | `text: string`、`className?` | 安全 Markdown 渲染器（配套 `src/client/markdown.ts` 的 typed AST）。输出 React 语义元素：h2–h6 / p / strong / em / del / a / code / pre / ul / ol / task list / blockquote / table / hr / figure / img；不 `dangerouslySetInnerHTML`，原始 HTML 转义为文本；链接仅允许显式 http(s) / mailto，支持裸 URL / 尖括号自动链接；图片仅显式 http(s) 渲染为图片（`loading="lazy"`、`referrerPolicy="no-referrer"`，可点击打开原图），其他地址降级为文字 / 安全链接。样式由 `.cs-md*` 承担；Bot 回复 / 任务书预览 / 任务书正文 / 交付 Markdown 预览都用它，不要退回纯文本。 |

**v0.10.1 新增 `ErrorBoundary`（从 `core` 导出）：** `ErrorBoundary({ children, fallback, resetKey? })`；`fallback` 接收 `(error, reset)`。页面区和应用壳层各有一层，fallback 必须给用户可操作的「重试显示 / 重新加载页面」入口，不能返回空白。错误信息只在 UI 显示安全的 message，不记录敏感数据。

## 4. 领域组合：仍然是页面自己的部分

以下模式不是“没迁移”，而是领域语义强、组合布局特殊，继续放在页面文件中；它们应使用 kit 原子作为内部零件，不要复制一套通用按钮：

- **Skill 列表项 / Skill 文件树**：`.cs-skillItem`、`.cs-skillFileButton` 的选中态与树结构；按钮本身是 bespoke 可切换控件，靠 `aria-pressed`。
- **Skill 多选卡**：`.cs-skillPick`（checkbox + 两行说明 + stable / draft 状态）放在 `FieldGroup` 内，是领域数据展示卡片而不是通用 Button。
- **上传选择卡**：`.cs-uploadChoice` 两张卡片（ZIP / 文件夹）带图标 + 标题 + 辅助说明；用 `Button` 会破坏卡片的双行布局。
- **A/B 输出 / 评审面板**：`.cs-compareCard`、`.cs-judgePanel`、`.cs-skillDiff*` 展示模型输出与文件差异，不是卡面基元 `Card` 的 shadow 规格。
- **`BotQuestionDialog`（页面专属）**：`Modal` + `Button` / `TextInput` / `Notice` / `InlineError` + `.cs-ask*`；只读当前会话的原生 `PendingQuestion` 并回传。不能自造第二套 userQuestions 通道或第二个弹窗框架。
- **`ConversationModelPicker`（页面专属，v0.20.0）**：`Button` 触发器 + `role="menu"` / `role="menuitemradio"` 自绘菜单 + `Spinner` / 文案；`.cs-composerModel*` 只作为 composer 模型选择器专属布局，不是全局弹层，不复用旧 `MainModelPicker`。菜单的根 / 模型 / 推理等级三层面板由 `aria-expanded` 与焦点管理驱动。
- **应用外壳导航 / 品牌**：侧栏 `cs-brand`、`cs-sidebarHead`、`cs-sidebarToggle`、`cs-navItem` 是 shell 级专属元素；只保留现有样式，不升级为通用 Button。收起态由 `.cs-sidebar--collapsed`（仅 ≥861px 生效）承载，图标使用本地注册表的 `sidebarCollapse` / `sidebarExpand`。加载错误里的重试按钮使用 kit `Button`；全局一次性反馈使用 kit `Toast`，壳层只负责计时与传入文案。
- **创作会话主区（v0.19.0）**：`.cs-createPage` / `.cs-createTop` / `.cs-createHeading` / `.cs-createStage` / `.cs-mainChat*` / `.cs-startHero` / `.cs-startHeroTop` / `.cs-startHeroHead` / `.cs-startHeroNote` / `.cs-startBotGrid` / `.cs-startBotCard` / `.cs-chatStream` / `.cs-chatMsg` / `.cs-chatMeta` / `.cs-chatBubble` / `.cs-chatFiles` / `.cs-chatComposer` / `.cs-chatComposer--start` / `.cs-composer*` / `.cs-botPicker` / `.cs-botSelect*` / `.cs-botPrompt` / `.cs-task*` / `.cs-deliverables*` / `.cs-artifact*` / `.cs-briefPreview*` / `.cs-briefReview` / `.cs-conversation*` / `.cs-ask*` / `.cs-md*` 是创作页专属组合布局。v0.27.0 起空态由 `.cs-startHero`（Bot 选择卡 / 已选 Bot 摘要）与起始 composer 组成；`.cs-mainChatLog--status` 只是无消息状态提示。卡片 / 确认 / 表单仍复用 `Card`、`Button`、`IconButton`、`Notice`、`EmptyState`、`SegmentedControl` 等 kit 原子；不要为此另起第二套全局 nav 或通用组件。
- **已删除，不是当前组合**（不得恢复）：`MainQuestionDialog`、`MainModelPicker`、`MainModelModal`、`MainApprovalList`、`MainJobList`、旧「工作台」Drawer 的待确认 / 任务 / 创作记录分区、平台 `ChannelChip` / `PlatformsPage`、`.cs-model*` / `.cs-rail*` / `.cs-createWorkspace`。v0.19 的「对话」Drawer 不是旧工作台；`docs/MAIN-BOT.md` / `docs/MULTI-TASK.md` 已删除。

当某段页面 JSX 同时满足「跨页面使用 + 有独立交互语义 + 可以只靠现有 token 表达」时，就把它从页面提升进 UI kit，并同步本文与测试。

## 5. 上下文修饰类（允许的 className）

以下 className 只负责**位置与局部尺寸**，不改变组件语义颜色；由页面传入 kit 组件是预期用法：

| 场景 | className | 作用 |
| --- | --- | --- |
| Bot 卡编辑 icon | `cs-roleEdit` | 推到卡片右上，微调负边距 |
| 对话行动作 icon | `cs-sessionIconBtn` / `.cs-conversationRowActions .cs-iconButton` | 28–30px 紧凑方形，悬停才提亮 |
| 弹窗关闭 | `cs-modalClose`（由 Modal 内部使用） | 34px，浅纸 hover |
| composer 清空输入 | `cs-draftSave` / `cs-quietBtn` | 低权重，图标 + `aria-label="清空输入"` |
| composer 发送 | `cs-composerSend` | 40px 墨绿主按钮，窄屏可伸展 |
| composer 附件 | `cs-attachBtn` / `cs-attachmentRemove` | 36px 图标按钮 / 24px 圆形移除 |
| 标题下上下文条 / 模型菜单 | `cs-createContext` / `cs-contextGroup` / `cs-contextSkill*` / `cs-composerModel*` / `cs-composerSkill` | 浅底边框容器 + 竖线分组；标签 11px、值 13.5px；仅当选中 Bot 时显示模型与 `Skill N 个` 摘要；Skill 展开列名称 + 简短说明；模型菜单与推理等级为会话级选择，不修改 Bot 默认；`cs-sessionModel*` / `cs-composerContext*` 是旧前缀、不得恢复 |
| Bot 选择器 | `cs-botPicker` / `cs-botSelect` / `cs-botSelect--missing` / `cs-botPrompt` | 标题下上下文条最左侧；标签 + 原生下拉；未选时暖色边与就地 `InlineError`；开始后只读去边框并保留 `disabled` |
| 任务入口 | `cs-taskEntryMeta` / `cs-deliverablesCount` | 顶栏 `Button` 内的阶段胶囊（按 tone 着色）与交付数；只在 `brief || executedAt` 后出现，不占主对话行 |
| 任务卡动作 | `cs-taskActions` / `cs-deliverablesToggle` / `cs-artifactAction` / `cs-artifactDownload` / `cs-artifactPreviewDownload` | 任务书是带文字 `Button`，其余是 30px 图标 / 带文字下载链接；`cs-artifactDownload` 只服务列表内图标下载，不能给弹窗「下载文件」文字链接复用 |
| 页面堆叠 / 文案宽度 | 页面 `.cs-*Page` / `.cs-briefEditor` 等 | 只调布局或字号，不改 token 与颜色 |

规范提醒：上面这些修饰类由 `styles.ts` 的 v0.6 / v0.6.1 层与 v0.19 层统一维护。新增上下文类前先问「它能不能用已有 className 或组件 prop 表达」；不能就把规则写进 `docs/COMPONENTS.md` 与 CSS / 契约测试。`--cs-chat-rail: 960px`、`--cs-chat-scrollbar: 15px` 以及 `.cs-shell .cs-botPicker` / `.cs-botSelect` / `.cs-botSelect--missing` / `.cs-botPrompt` 已被 v0.19 设计契约固定，不得改名或写回未补偿的宽度。

## 6. 扩展组件检查清单

- [ ] 先找 `ui-kit.tsx` 是否已有同语义组件；优先加变体，而不是复制另一个组件。
- [ ] 只用 `--cs-*` token；圆角 / 字重 / 色值对齐 [DESIGN.md](../DESIGN.md)。不新增第二套按钮或弹窗。
- [ ] API 覆盖：默认、hover、focus-visible、disabled、loading / 空 / 错误（如适用）；loading 自动禁用。
- [ ] 可访问：原生 button / input / select；仅图标有 `aria-label` + `title`；toggle 用 `aria-pressed`；Radix Switch 的 `role="switch"` / `aria-checked`；Radix Dialog / AlertDialog 的焦点圈定、Esc 与焦点归还；错误 `role="alert"`；状态 `role="status"`。
- [ ] 迁移现有页面中重复的同类写法；页面里不得留原子类手拼。
- [ ] 加 `test/client-ui-kit.test.tsx` 分支测试；确保 `test/ui-kit-contract.test.ts` 仍然通过；必要时更新 `test/design-contract.test.ts`。
- [ ] 更新本文 + DESIGN.md 的组件章节；在真实 DSH 窗口重拍受影响页面并更新 UI-ACCEPTANCE / manifest。**当前官方证据是 [v0273-manifest.json](screenshots/v0273-manifest.json) 的 5 张远端模型配置截图；其他按版本命名的 manifest 与截图仅作历史。v0.29.1 / v0.29.0 的可见改动尚未完成真实窗口截图（抓取时桌面会话锁定），以 UI-ACCEPTANCE 的「有条件通过 · 待补」为准；未覆盖的状态不要声称已完成。**
- [ ] `pnpm verify` 全绿后才算完成。

## 7. 版本记录

- **v0.29.7（当前）**：远端配置页去掉页头的「刷新状态」「添加主机」文字按钮；刷新由顶栏刷新图标统一触发并带动配置页重载，手动添加入口移到左侧主机栏标题右侧的 `+` IconButton（无主机时由空态「手动添加主机」承担）；新增 `.cs-remotePaneHeadActions` 分组；无新 token。
- **v0.29.6**：折叠侧栏的四个主导航图标在悬停 / 聚焦时用共享 `Tooltip` 显示入口名与待处理数量（如「Skill · 2 项待发布」），`aria-label` 保留、移除原生 `title`；复用 `.cs-tooltipHost` / 既有 token，无新样式体系。
- **v0.29.5**：`Tooltip` / `InfoTip` 的 Portal 改挂到壳内 `.cs-tooltipHost` 固定图层，继承 `.cs-shell` 的 `--cs-*` token；修复浮层直接挂 body 导致背景透明、与下层文字 / 按钮叠加不可读。无新 token。
- **v0.29.4**：建立提示体系：`Notice` 支持 `tone`（neutral / info / success / warning / error，兼容 warn / danger）与 `prominence`（quiet / inline / strong）及读屏语气；新增可复用 `Toast`；后台刷新改为页头标题旁 quiet 状态，不占 composer 上方。新增 `.cs-inlineNotice--quiet` / `--strong`、tone 变体与 `.cs-toastBody` / toast tone 样式；无新 token。
- **v0.29.3**：桌面主导航可收起为 68px 图标轨道并以按钮切换；收起时只保留品牌标、导航图标与计数徽标，导航按钮保留 `aria-label` / `title`，偏好持久化，窄屏保持横向导航。新增 `sidebarCollapse` / `sidebarExpand` 图标与 `.cs-sidebarHead` / `.cs-sidebarToggle` / `.cs-sidebarToggleLabel` / `.cs-sidebar--collapsed` 局部样式；无新 token。
- **v0.29.2**：`Tooltip` / `InfoTip` 支持 `heading`、`align`、`delayDuration`；远端配置页「运行中任务」改为紧邻 InfoTip + 右侧顶部对齐的结构化提示，不遮挡主机标题与徽标；默认延迟改为 250ms。
- **v0.29.1**：远端创作页优先使用 Host / 浏览器按 hostId + deploymentId 缓存的上次确认快照立即渲染，后台刷新显示内联提示；完全无缓存时显示 `.cs-remoteSkeleton` 工作区骨架（上下文胶囊、消息、composer 占位 + 主机名），不再整屏旋转器。
- **v0.29.0**：引入 Lucide 本地图标注册表、`Tooltip` / `InfoTip` / `Stat` / `Tabs` / `TabPanel`、`Badge` / `Chip` 图标与控件优先规则；远端配置页改用 Radix Tabs / Stat / InfoTip。
- **v0.28.6**：托管远端建连合并服务信息读取并复用首次令牌；无组件 / 样式变更。
- **v0.28.5**：ACP 会话的 Studio MCP Server 暴露任务书保存 / 完成与 4 个媒体生成工具；无组件 / 样式变更。
- **v0.28.4**：执行运行时卡片新增 `.cs-remoteRuntimeConfig` 默认配置摘要（模型 / 推理 / 权限）；复用既有卡片、字体与 token。
- **v0.28.3**：停止 ACP 会话时清理待确认权限并广播取消交互；无组件 / 样式变更。
- **v0.28.2**：Codex / Claude Code 默认权限模式改为最大权限（`agent-full-access` / `bypassPermissions`，不可用时回退原安全默认）；无组件 / 样式变更。
- **v0.28.1**：运行时准备确认后弹窗立即关闭，`RemoteControlStore.startPrepareRuntime` 在共享 store 中后台执行；执行运行时 tab 用既有 `Notice` 显示准备中 / 完成 / 失败，可切换页面并在返回后恢复状态，完成后自动刷新；无新组件 / token。
- **v0.28.0**：远端创作页上下文条新增会话级运行时选择（DSH / Codex / Claude Code，开始后锁定）与 `createRuntimeModelPicker`（模型 / 推理等级，调用 `conversation.runtime.set`）；远端配置页新增「执行运行时」tab，展示运行时状态、CLI / 适配器版本、模型数与显式确认准备弹窗；复用既有 Button / Badge / Notice / Modal / Select 与 `.cs-remote*` 样式，新增运行时卡片局部类；真实窗口截图待补。
- **v0.27.29**：上下文胶囊独占标题下方整行，五个胶囊按内容宽度完整显示、不压缩截断；移除 `>=1800px` 强制单行；复用既有胶囊与控件，无 kit API 变更；真实窗口截图待补。
- **v0.27.28**：远端更新确认后弹窗立即关闭，复用既有准备进度面板展示「正在更新远端运行时」6 步进度与重试；无 kit API 变更；真实窗口截图待补。
- **v0.27.27**：远端配置页更新延期只显示一条 Notice；状态未知时新增次级「忽略未知状态更新」Button + 强确认 ConfirmDialog；复用既有控件，无 kit API 变更；真实窗口截图待补。
- **v0.27.26**：上下文胶囊 gap 6px、子项左右内边距 9px；`>=1800px` 强制单行，较窄窗口仍自然换行；复用既有胶囊与控件，无组件 API 变更；真实窗口截图待补。
- **v0.27.25**：附件改为流式上传（单文件 200 MB），交付文件改为流式下载（单文件 2 GB）；复用既有附件 chip / 错误提示 / 交付预览与下载按钮，无组件 / 样式 / 交互 API 变更；真实窗口截图待补。
- **v0.27.14**：立即追加后尚未被当前步骤领取的消息以既有用户气泡样式显示在聊天流末尾，持久消息到达后去重；无组件 / 样式 / 交互 API 变更；真实窗口截图待补。
- **v0.27.13**：远端待发送队列改为 composer 上方的可见 Dock，逐条显示文本 / 附件摘要并提供「立即追加」「移除」，顶部保留整队清空；新增 `.cs-remoteQueueDock*` 布局样式，复用既有 Button / IconButton / Icon，无 kit API 变更；真实窗口截图待补。
- **v0.27.12**：远端会话首屏只读取最近 5 条消息，更早历史按需分页；Host 只读校验复用已确认快照，缓存窗口重挂载不重复读取；无组件 / 样式 / 交互 API 变更；截图沿用 v0.27.3。
- **v0.27.11**：远端切换页面时复用会话 store 中缓存的聊天窗口与消息；历史未返回前显示「正在读取对话…」，确认历史为空后才显示空会话提示；无组件 / 样式 / 交互 API 变更；截图沿用 v0.27.3。
- **v0.27.10**：远端自动重连 / 断开且已有缓存快照时继续显示工作区与已加载消息，composer 上方用既有 `Notice` 内联提示重连状态，断开提示带「重新连接」按钮；无组件 / 样式 / 交互 API 变更；截图沿用 v0.27.3。
- **v0.27.9**：远端重新进入时复用 Host runtime 快照预填 store，首帧直接渲染工作区，后台刷新；无组件 / 样式 / 交互 API 变更；截图沿用 v0.27.3。
- **v0.27.8**：远端 composer 感知运行 / 队列状态，停止与清空队列改为 DSH 原生风格紧凑图标入口；`IconButton` 新增可选 `badge` 数量徽标，复用既有 Button / IconButton / ConfirmDialog，无新 token；截图沿用 v0.27.3。
- **v0.27.7**：远端自动连接与不断连观察；远端创作门禁的自动连接中状态复用既有 Spinner，暂停 / 错误文案与「前往远端配置」「连接并预检」复用既有 Button / Notice，无组件 / 样式 API 变更；截图沿用 v0.27.3。
- **v0.27.6**：根治超大 follow 快照断开远端观察；重连提示复用 Notice / Button，无组件 / 样式 API 变更；截图沿用 v0.27.3。
- **v0.27.5**：修复远端实时观察自动重连与断流恢复，无 UI / 组件 / 样式变更；截图沿用 v0.27.3。
- **v0.27.4**：修复冷历史会话阻塞远端升级，无 UI / 组件 / 样式变更；截图沿用 v0.27.3。
- **v0.27.3**：远端模型配置完善。远端配置页新增 `.cs-remoteModelSummary` / `.cs-remoteModelProvider*` / `.cs-remoteModelChips` / `.cs-remoteModelDefault*` / `.cs-remoteModelSyncRow` / `.cs-remoteModelSource*` / `.cs-remoteModelPreview*` / `.cs-remoteModelCredential` 布局类；复用既有 `Card` / `Badge` / `Chip` / `Button` / `Select` / `Switch` / `Modal` / `ConfirmDialog` / `Notice` / `EmptyState`，不新增 kit 通用 API。
- **v0.24.0**：无组件 / 样式 / 交互 API 变更。内置 Skill 种子与旧 v5 库清理移除「B 站视频策划」「审稿红线」；Skill 库和 Bot 编辑的 Skill 多选不再显示它们，旧库中它们的所有 Bot 绑定由 Host 清理。
- **v0.23.0**：任务与交付条从主对话移入顶栏「任务」入口 + `Drawer title="任务与交付"`；新增 `.cs-taskEntryMeta` 文字样式，`.cs-taskPanel` 改为 Drawer 内 `width:100%` 并移除主轨宽度规则；`.cs-drawerBody .cs-taskTitle` 允许完整换行。没有新增 kit 通用组件 API；`ConversationTaskPanel` / `ConversationTaskCard` 与任务书 / 交付预览链路原样复用。UI 回归新增任务入口移出主对话、无任务不显示入口两条测试。
- **v0.22.1**：在 v0.22.0 创作页重排基础上，仅给 `.cs-mainChatLog` 加 `overflow-x: hidden` 作为防溢出加固，并增加 design-contract 回归断言；官方 v0.22.1 三张真窗截图见 [v0221-manifest.json](screenshots/v0221-manifest.json)。未新增 kit 通用 API。
- **v0.22.0**：创作页信息层级重排（`.cs-createTitleRow` / `.cs-createEyebrow` / `.cs-createContext` / `.cs-contextSkill*` / `.cs-taskHeading` / `.cs-taskControls` / `.cs-deliverablesToggle`）；新增页面专属 Skill 摘要 `<details>`（复用现有 `Icon`，不新增 kit 通用 API）；composer 去掉 Bot / 模型 / Skill 选择器与 resize 手柄，清空按钮只在有内容时渲染。回复连续分组只显示一次身份，交付文件展开区限高滚动。
- **v0.20.0**：composer 新增页面专属 `ConversationModelPicker` 与 `.cs-composerContext*` / `.cs-composerModel*` / `.cs-composerSkill*`；无新增 kit 通用 API。模型 / 推理等级在首条消息前按会话修改，选中 Bot 后显示有效 route 与绑定 Skill；Bot 默认仍在 Bot 编辑弹窗。官方包真实窗口验收与 8 张截图见 [v0200-manifest.json](screenshots/v0200-manifest.json) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；未手测边界见 UI-ACCEPTANCE。
- **v0.19.0（历史）**：`BotQuestionDialog` 取代旧 `MainQuestionDialog`；任务卡 / 任务书预览 / 审阅 / 交付文件预览与对话 Drawer 沿用 kit `Modal` / `Drawer` / `ConfirmDialog` / `ButtonLink` / `Markdown` / `SegmentedControl` / `TextInput` / `Button` / `IconButton`。composer 新增原生 Bot 选择器（`Select` + `.cs-botPicker` / `.cs-botSelect` / `.cs-botSelect--missing` / `.cs-botPrompt`）；删除 `MainModelPicker`、`MainQuestionDialog`、旧工作台 Drawer 分区、`MainApprovalList` / `MainJobList` 与平台 UI。没有新增 kit 通用组件 API；设计契约固定 `--cs-chat-rail: 960px`、composer 宽度补偿与 Bot 选择器类。**v0.19.0 真实窗口验收 / 9 张截图已归档（2026-12-26；[v0190-manifest.json](screenshots/v0190-manifest.json)）；真实窗口未覆盖边界见 UI-ACCEPTANCE。**
- **v0.18.0**：移除平台页与平台编辑 UI（`PlatformsPage`、`ChannelEditorModal`、`ChannelChip`、`.cs-channel*` / `.cs-platformsPage` 视觉类）；平台规范改由 3 个可选格式 Skill 承载。`MultiSelect` 与 `.cs-optionDot` 保留为通用基础组件。
- **v0.17.3**：新增 `ButtonLink`（原生 `<a>` 的按钮外观，与 `Button` 共用 variant / size / 图标，用于下载等必须保留链接语义的受控动作）。文件预览弹窗的「下载文件」改用 `ButtonLink` + `.cs-artifactPreviewDownload`；`.cs-artifactDownload` 仍只服务列表内 30px 图标下载。
- **v0.13.4**：新增页面专属「任务与交付」卡片与预览：`ConversationTaskPanel` / `ConversationTaskCard` / `TaskBriefPreviewModal` / `ArtifactPreviewModal`，复用 `Card`、`Badge`、`RoleAvatar`、`Button`、`InlineLoading`、`InlineError`、`Modal` + `Markdown`；新增 `.cs-task*` / `.cs-deliverables*` / `.cs-artifact*` / `.cs-briefPreview*` 布局类与 `src/client/artifacts.ts` 的 `artifactUrl`；`factory.tsx` 静默 `refreshSnapshot` 刷新任务卡。
- **v0.13.3**：新增 `.cs-chatMeta` 角色头 / 助手浅纸卡；新增 `MainQuestionDialog`（v0.19 已替换为 `BotQuestionDialog`）；当時の composer 删除了固定 Bot / 平台选择器（**v0.19 已重新引入必选 Bot 选择器**）。
- **v0.13.2**：创作页新增 `MainModelPicker`（composer 底部模型位）；**v0.19 已删除**（模型只在 Bot 编辑弹窗配置）。
- **v0.13.1**：新增 `MultiSelect`（仅通用保留）、composer Enter 发送 / Shift+Enter 换行 / IME 组合态保护、粘贴附件；v0.19 仍保持这些 composer 键位与粘贴行为。
- **v0.13.0**：新增 `Markdown`（安全语义渲染，v0.19 继续用于 Bot 回复 / 任务书 / 交付预览）与 `Drawer`（Radix Dialog 右侧按需抽屉；v0.19 用于「对话」Drawer 而不是旧工作台）；删除常驻 rail 布局与空态欢迎文案（v0.27.0 以 Bot 选择 Hero 形式重新引入空态引导）。
- **v0.6.1**：建立 `ui-kit.tsx`，新增 `Button` / `IconButton` / `Card` / `Chip` / `FieldGroup` / `FormGrid` / `TextInput` / `TextArea` / `Select` / `FileInput` / `SegmentedControl` / `Notice` / `InlineError` / `InlineLoading` / `EmptyState` / `SectionHeader` / `Spinner` / `ConfirmDialog`；把 `Icon` / `Badge` / `RoleAvatar` / `Switch` / `PageHeading` / `Field` / `Modal` 迁入；加入页面不得绕过 kit 的静态契约。
- **v0.6.0**：暖纸与墨绿设计系统、浅纸弹窗与管理页重做；本 kit 冻结其视觉 / 交互基线。

> 以上 v0.18 及更早条目是 **历史（≤v0.18）**，仅用于追溯组件沿革；其中主 Bot / 平台 / 工作台相关组件与规则在 v0.19.0 已删除，不再指导实现。

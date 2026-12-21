---
version: 0.12.1
name: creator-studio-design-paper-moss
description: "雕龙阁（Creator Studio）v0.12.1 的视觉规范：暖纸与墨绿。保留 220px 暖炭侧栏与骨白网格画布，以可读的衬线标题、浅纸卡片、10px 控件圆角、单一墨绿强调色与全浅色弹窗重建层级；v0.6.1 把控件固化为 src/client/ui-kit.tsx 的共享 UI kit（见 docs/COMPONENTS.md），v0.6.2 优化任务书生成 prompt，v0.7.0 接入 DSH 原生 Skill 挂载，v0.7.1 补全验证文档，v0.8.0 增加四个内置生成 Skill 与 DSH 原生媒体工具，v0.9.0 把模型与推理等级配置收进 Bot 编辑弹窗、卡片显示模型摘要、移除全局配置入口；v0.9.1 修复默认模型解析、v0.9.2 修复插件详情元数据；v0.10.0 新增主 Bot 总控（确认卡、任务、模型弹窗与 MemOS Viewer 入口）；v0.11.0 把主 Bot 总控并入唯一「创作」入口：全局导航只保留创作 / Bot / Skill / 平台，创作页以 composer 为主区、右侧 292px「创作工作台」侧栏承载主 Bot 总控卡、新创作、待确认、任务、创作记录与长期记忆，待确认聚合主 Bot 授权卡与待确认任务书。v0.12.0 把创作主区收成主 Bot 的真实对话，底部只保留一个输入 composer；可选 Bot / 平台默认不选，主 Bot 总控卡与开始 / 继续对话按钮移除。v0.12.1 修正空态：没有消息时不再渲染大面积空 log 卡，composer 是首屏主体；有消息后对话区才按内容自适应出现。Dialog / AlertDialog / Switch 改由 Radix 提供，Select 暂保留原生。规范以 src/client/styles.ts 的运行时 token 为准。"
reference: "internal v0.6 redesign after the v0.5 UX/UI review (docs/UX-REVIEW.md); v0.6.1 component hardening (docs/COMPONENTS.md); v0.6.2 task-brief prompt refinement; v0.7.0 native DSH Skill mounting; v0.7.1 validation records only; v0.8.0 task-brief Markdown, completion tool and built-in generation Skills; v0.9.0 per-Bot model and reasoning settings; v0.9.1 default-model resolution fix; v0.9.2 plugin-detail metadata fix; v0.10.0 main Bot control page on the same visual baseline; v0.11.0 single 创作 entry with composer-first workspace and right-side 创作工作台 rail; v0.12.0 one main Bot conversation composer with optional Bot / platform overrides and read-only message history; v0.12.1 removes the empty inert log card and promotes the start composer"

colors:
  canvas: "#edece4"
  surface: "#faf9f4"
  surface-2: "#e7e6dc"
  overlay: "#f9f8f2"
  border: "rgba(27, 31, 26, .13)"
  border-strong: "rgba(27, 31, 26, .28)"
  ink: "#1e221d"
  ink-muted: "#6b6e63"
  brand: "#294a39"
  on-brand: "#f7f6ef"
  success: "#2f6048"
  warn: "#8b5a22"
  error: "#a44635"
  idle: "#7e8075"
  charcoal: "#1c211c"
  charcoal-raised: "#2b312a"
  charcoal-hairline: "rgba(236, 236, 226, .15)"
  bone: "#ecece2"
  bone-muted: "#b0b6a9"
  sky: "#e2ece9"
  send-blue: "#3e7c7c"
  clay: "#b36249"

typography:
  display:
    fontFamily: '"Iowan Old Style", "Palatino Linotype", "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif'
    fontSize: "clamp(30px, 3vw, 38px)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.012em"
  card-title:
    fontFamily: "var(--cs-font-display)"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, SF Pro Text, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  meta:
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.045em"
  button:
    fontSize: 13px
    fontWeight: 550
    lineHeight: 1.2

rounded:
  control: 10px
  small: 9px
  card: 14px
  modal: 16px
  chip: 999px
  circle: 50%

spacing:
  base: 4px
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 28px
  xxl: 40px

components:
  shell:
    background: "var(--cs-bg)"
    textColor: "{colors.ink}"
    sidebarWidth: 220px
    contentMaxWidth: 1180px
    createWidth: 1180px
    createRail: 292px
    manageWidth: 1120px
    configWidth: 720px
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.control}"
    minHeight: 40px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.control}"
    minHeight: 40px
  composer:
    backgroundColor: "{colors.surface}"
    borderColor: "color-mix(in srgb, var(--cs-border) 92%, var(--cs-text) 8%)"
    rounded: "{rounded.modal}"
    padding: "20px 24px"
  brief-review:
    backgroundColor: "{colors.surface}"
    borderColor: "color-mix(in srgb, var(--cs-brand) 24%, var(--cs-border))"
    rounded: "{rounded.modal}"
    padding: "24px 28px 20px"
  form:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
  modal:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.modal}"
---

# 雕龙阁 Design System · v0.12.1（暖纸与墨绿）

> 本版由用户对 v0.5 创作页「布局太乱、一点美感没有」的反馈驱动。完整审计、优先级与取舍见 [docs/UX-REVIEW.md](docs/UX-REVIEW.md)。v0.6 是界面与设计系统改版，随后 v0.6.1 固化 UI kit、v0.6.2 重写任务书生成 prompt、v0.7.0 接入 DSH 原生 Skill 挂载、v0.7.1 补全验证记录、v0.8.0 新增四个内置生成 Skill 与 DSH 原生媒体工具。v0.9.0 保持同一视觉系统，把模型与推理等级配置从全局「配置」页收进 Bot 编辑弹窗，Bot 卡显示模型摘要；数据升级为 v8（`StudioData.version = 8`），后端两段式授权语义保持。v0.9.1 只修复真实 DSH 会话的默认模型解析（`agentDefaultModel` 显式传入），v0.9.2 只补齐插件详情文档与预览元数据。v0.10.0 新增主 Bot 总控（确认卡、任务、模型弹窗与 MemOS Viewer 入口）；v0.11.0 按用户确认把主 Bot 总控并入唯一「创作」入口；v0.12.0 再把创作主区收成主 Bot 的真实对话与唯一 composer：主区直接显示原生会话气泡，底部发送即 `main.chat`，可选指定 Bot / 平台默认不选且不阻断输入，附件事后仍作为下一份任务书的待用附件。全局导航只保留创作 / Bot / Skill / 平台并默认打开创作，右侧 292px「创作工作台」只保留「对话 / 待确认 / 任务 / 创作记录」与长期记忆外链，主 Bot 总控卡与开始 / 继续对话按钮已经移除，「模型」在对话标题旁，「在 DSH 中打开」显式打开同一条原生会话。待确认聚合主 Bot 授权卡和待确认任务书，待确认 / 任务 / 记录作为侧栏入口在主区聚焦展示。v0.12.1 修正空态：没有消息时不渲染大面积无功能 log 卡，只留左对齐一行紧凑欢迎提示；`.cs-chatComposer--start` 的 textarea 为 rows=5 / min-height 132px，composer 是首屏主体；消息出现后才显示自适应高度的 log（max-height min(34vh, 340px)），加载 / 错误 / 无桥接等无消息状态用无边框的 `.cs-mainChatLog--status`。仍复用 UI kit、暖纸纸卡、墨绿主按钮与衬线标题，不新增全局 token。Studio 业务状态为 SQLite + Drizzle 终态；Dialog / AlertDialog / Switch 用 Radix 原语，Select 保留原生。页面视觉证据以 `docs/UI-ACCEPTANCE.md` 的 `v0121-manifest.json` 为当前版本，`v012-manifest.json`（v0.12.0）、`v011-manifest.json`、`v010-manifest.json`、`v09-manifest.json` 与 `v06-*` / `v08-*` 保留为历史基线。

## 01 / Visual Theme & Atmosphere

雕龙阁是 DeepSeek Harness 里的本地创作入口，不是内容生产流水线。v0.6 的语言是 **暖纸与墨绿**：保留 **暖炭** 侧栏与 **骨白** 纸面，但把主色从生硬纯黑改为低饱和墨绿（moss）；页面标题使用衬线字（Iowan Old Style / Songti SC / STSong），正文和控件使用现代无衬线。浅纸卡片、轻发丝边、低阴影与克制的圆角取代 v0.5 的「线框 + 纯黑 + 大圆 / 方角混用」。

v0.6 的四个气质关键词：**安静、清晰、有编辑感、有准备**。页面只承担四类工作：

1. **创作**：主区先是一条主 Bot 对话与底部唯一 composer；写想法、按需指定 Bot / 平台或添加附件，发送后由主 Bot 推进任务书。待确认任务书审阅与主对话是互斥视图，一屏只做一个主任务；审阅和「开始创作」是确认动作，不是第二个输入框。
2. **管理方法**：Bot 是协同创作的领域助手（设定 + 模型与推理等级 + 绑定 Skill）；Skill 只读展示、对比、发布、回滚与删除，写入只来自 Agent 对话或上传。
3. **维护平台规则**：在「平台」页维护平台自然语言上下文。
4. **为 Bot 配置模型**：在 Bot 编辑弹窗选择模型服务、模型与推理等级；该 Bot 的任务书与执行会话使用这里的配置，留空跟随 DSH 默认模型。Skill 创作与 A/B 使用 DSH 默认模型；凭据与调用留在 DSH。全局「配置」页已移除。

不要恢复旧内容库 / 审稿 / 导出 / 媒体闭环，也不要把管理页做成仪表盘。美感来自比例、字体、留白、统一几何与颜色克制，而不是新增装饰。

## 02 / Color Palette & Roles

全部运行时 token 只定义在 `src/client/styles.ts` 顶部 `.cs-shell`。页面与弹窗只消费 `var(--cs-*)` 或 `color-mix`。

- `canvas` `#edece4`：暖纸主画布；叠一层极淡的 80px 网格与顶部暖光。
- `surface` `#faf9f4`：浅纸卡面（composer、任务书、Bot / 平台卡、弹窗）；`surface-2` `#e7e6dc`：控件底、分段控件轨道、分隔。
- `overlay` `#f9f8f2`：弹窗纸面（v0.6 起弹窗为浅色，不再使用深色 sheet）。
- `ink` `#1e221d`、`ink-muted` `#6b6e63`：正文与次级文字；`border` / `border-strong`：1px 发丝边与 hover 边。
- `brand` `#294a39`（墨绿）：唯一主强调色。主按钮、当前选择、active tab、主要链接式状态使用它；`on-brand` `#f7f6ef`。
- `charcoal` / `charcoal-raised` / `charcoal-hairline` / `bone` / `bone-muted`：220px 暖炭侧栏及其文字 / 边线。
- `success` `#2f6048`、`warn` `#8b5a22`、`error` `#a44635`、`idle` `#7e8075`：阶段 badge、草稿、风险与等待态；状态始终是「色 + 文字 + 小点」双编码。
- `sky` `#e2ece9`、`send-blue` `#3e7c7c`：次要信息；`clay` `#b36249`：少量暖色标识（平台色点等的降饱和参考）。
- 平台原始色只作为 6–8px 小圆点出现；当前选中的平台 chip 会把点收敛为 currentColor，避免彩虹噪点。
- **禁止**第二套页面主题、在组件内重复 hex、用渐变替代层级、彩色大面积底或高饱和霓虹。

## 03 / Typography Rules

- **页面标题**：衬线展示字，`clamp(30px, 3vw, 38px)`、`font-weight: 400`、`line-height: 1.1`、`letter-spacing: -0.012em`。只在页头出现一次；对象名用「创作 / Bot / Skill / 平台」。标题下可有一行 13px 的短说明（说明这一页做什么，不写功能清单）。
- **分区标题**：如「创作记录」22px 衬线 400；卡片主名（Bot 名、平台名）22px 衬线 400；Skill 详情标题 30px 衬线 400；弹窗标题 26px 衬线 400；任务书标题 24–30px 衬线 400。衬线是气质，不是装饰：只在标题与对象名上使用。
- **正文 / 控件**：Inter / SF / PingFang 无衬线，14px 基准。composer 输入 16.5px / 1.75 行高；任务书正文 13.5px / 1.85；Skill 只读文件 12px 等宽 / 1.8（`ui-monospace, SFMono-Regular, Menlo`）。正文可读宽度约 60–78ch，不超长行。
- **标签**：`Bot`、`平台` 等 composer 字段标签是 11px / 600 / 0.045em 大写节奏的小标签；表单标签 12px / 600 用 muted 色。标签用中文或产品术语（Bot），不把内部字段名暴露给用户。
- **元数据 / 附件**：11–12px muted；数字使用 tabular-nums；长文件名在 chip 内省略，完整名字与大小由 `title` / `aria-label` 提供。不要用 nowrap 截断任务书正文或 Skill 正文。
- 字重停在 400（衬线标题）、500–550（正文强调 / 按钮）、600（小标签 / badge），不回到 v0.4 的 330 纸片细字或 700 的沉重粗字。

## 04 / Component Stylings

### 外壳与导航

- 220px 暖炭侧栏（`linear-gradient(180deg,#1f251f,#191e19)`），品牌圆形骨白 mark + 衬线「雕龙阁」，点击回 `创作` 入口。全局四个入口：创作、Bot、Skill、平台；v0.11.0 移除独立「主 Bot」一级入口与页面，全部二级入口在创作页右侧的「创作工作台」侧栏；v0.12.0 起主 Bot 总控卡与开始 / 继续对话按钮移除，主区直接承载对话，模型按钮在对话标题旁。当前页用 `.cs-navItem--active`（浅面提亮 + 内边）与 `aria-current="page"`。创作徽标聚合主 Bot 待确认授权卡和待确认任务书；待发布徽标只统计 Skill。待确认 / 待发布数字徽标只显示数字，含义由 `aria-label` 与 `title` 补足。「配置」页已移除，Bot 模型设置仍只在 Bot 编辑弹窗，主 Bot 模型在对话标题旁打开独立弹窗。
- 顶栏不放重复当前页的面包屑或常驻模型 pill；右侧保留带 `aria-label="刷新工作区"` 的浅纸方形刷新按钮；忙碌时显示「处理中…」。`.cs-scroll` 是唯一主滚动区。
- 内容居中：`.cs-page` 最大 1180px；`.cs-createPage` 1180px，内部为 `minmax(0, 1fr) + 292px` 的 `.cs-createWorkspace` 两栏（主区 `.cs-createMain` + 右侧 `.cs-createRail`）；Bot / 平台 1120px；Bot 编辑弹窗 wide 840px。水平内边距 40px，窄屏收窄到 17px。

### 创作主对话 composer 与附件

- **一屏一个主任务**：创作页默认显示主 Bot 对话与底部唯一 composer；即使有待确认任务书也不自动切走，待确认只在对话上方给一条 `.cs-inlineNotice`「有 {n} 项等待你确认。」+「查看待确认」，并同步到侧栏计数。只有用户点击审阅或新任务书变为待确认时才显示 `.cs-briefReview`；审阅时顶部有「返回对话」与多任务书 Tab；侧栏「对话」总是回到主对话。旧版 `.cs-createModes`、主 Bot 总控卡、开始 / 继续对话按钮与第二个「生成任务书」提交路径均已删除。
- **右侧创作工作台**：`.cs-createRail` 是 292px 浅纸 / 发丝边 / 16px 圆角的粘性侧栏（`position: sticky`），不是第二套全局导航。顶部 `.cs-railHeading` 后直接是 `.cs-railNav` 的「对话 / 待确认 / 任务 / 创作记录」入口，每项 `button` + `aria-current="page"` + 数量 `.cs-railNavCount`；底部 `.cs-railMemory` 只给 MemOS 官方自动管理说明与 Viewer 外链。主 Bot 不再有独立页面或总控卡；模型按钮在对话标题旁打开原 `MainModelModal`，「在 DSH 中打开」只是显式入口，不会在发送后自动跳走。
- **主对话区**：`.cs-mainChat` 是主区第一张卡，`.cs-mainChatHead` 放主 Bot 身份、模型摘要、`.cs-mainChatHeadActions`（模型 / 在 DSH 中打开）。`.cs-mainChatLog` 只在有消息、hasMore、running 或状态提示时渲染；高度随内容自适应、上限 `min(34vh, 340px)`（不再固定 220px 最小高度），是可滚动 `role="log"` 气泡区。无消息的加载 / 错误 / 无桥接提示用 `.cs-mainChatLog--status`（透明、无边框、无阴影、无内边距），不得再伪装成一张大卡片。`.cs-chatMsg` 分 user / assistant 对齐，`.cs-chatRole` 是小标签，`.cs-chatBubble` 是浅纸气泡，`.cs-chatFiles` 显示消息附件名；「加载更早消息」是 `.cs-mainChatOlder`。新消息追加后自动滚到底部；纯 reasoning / tool-call 与内部通知前缀不展示成用户气泡。
- **唯一 composer**：`.cs-composer.cs-chatComposer` 是浅纸主卡（16px 圆角、1px 发丝边、低阴影，focus-within 墨绿边 + 4px 柔光）。textarea `aria-label="给主 Bot 发消息"`（占位符「给主 Bot 发消息，聊聊你想创作什么…」，16.5px / 1.75）是唯一文本输入；有历史时 rows=3，空态自动加 `.cs-chatComposer--start` 并使用 rows=5 / min-height 132px / 17px，使起始输入框成为视觉主体。下方可选「指定 Bot（可选）」「指定平台（可选）」字段和 `.cs-attachBtn` 附件按钮；Bot 首项固定「由主 Bot 选择」，平台胶囊默认全部未选，可随时取消，不阻断发送。`.cs-chatComposer` 底栏只有「清空输入」与墨绿主按钮「发送」/「发送中…」，`Cmd/Ctrl+Enter` 等效；没有任何草稿保存 / 生成任务书按钮。`.cs-composerNote` 说明附件随对话交给主 Bot 并在下一份任务书中使用。
- **空态**：没有可显示消息且不是加载 / 错误时，不渲染 `.cs-mainChatLog`；只保留 `.cs-mainChatWelcome` 一行式左对齐欢迎提示（18px 衬线标题 + 12px muted 说明，无图标、无底卡、无居中留白），位置在 header 与 composer 之间。不得用装饰性大空白冒充内容；空态的核心是输入框。
- **附件**：回形针按钮达到 8 个上限后禁用并 tooltip；隐藏的 `<input type="file" multiple aria-label="上传图片或文件">` 负责本地选择；上传时显示 spinner 与「正在添加附件…」。`.cs-attachmentList` / `.cs-attachmentChip`（纸底、10px 圆角、图标小方块、名称 / 大小（图片含尺寸）/ 移除 `aria-label="移除附件 {name}"`）位于 textarea 下方、字段上方；错误在附件区用 `.cs-uploadError`（`role="alert"`）。附件随 `main.chat` 进入会话后仍保留为待用附件；待确认卡只读显示 `.cs-briefFiles`（`aria-label="本次附件"`），不在审阅卡编辑附件。composer 下不铺 Bot 简介、Skill chips、空创作记录区或教程段落。
- 窄屏（<=1040px）：`.cs-createWorkspace` 单列，`.cs-createRail` 不粘性、变成页头下的一排横向入口条；主区仍保持主对话与唯一 composer 优先；<=860px 字段块占满一行，底栏按钮保持至少 36px 高；<=760px 对话标题操作换行、log 改为 `height:auto; max-height:42vh`、消息最大宽 94%。
### 待确认任务书与创作记录

- 生成中若有 `.cs-waitingStrip`，仅一条纸底提示「{Bot}」正在生成任务书 + 查看会话；它不抢待确认主任务。待确认视图内有多个任务书时用 `.cs-briefTabs` 胶囊切换。
- 侧栏「待确认」进入主区的聚焦确认队列：顶部 `SectionHeader`「待确认」+ 总数，先复用 `MainApprovalList` 展示主 Bot 授权卡（拒绝 / 确认执行 / 确认发布，沿用 busy 锁与失败提示），再以 `.cs-briefQueue` 展示待确认任务书的标题 / Bot / 平台 / 时间与「审阅任务书」。点击审阅进入 `BriefReview`（不是第二个 composer，顶部「返回对话」）；无待确认时用 `EmptyState`「没有等待你确认的卡片」。`decisionNote` 在确认视图内用 `Notice` 显示拒绝 / 已确认 / 旧卡失效。
- 侧栏「任务」进入主区的聚焦任务视图，复用 `MainJobList`：状态 Badge、摘要、错误、A/B details、workerSessionId 的「打开工作会话」；无任务时 `EmptyState`「还没有任务」。侧栏「创作记录」进入记录聚焦视图；无记录时也保留侧栏入口并显示一句空态，不把记录列表常驻在 composer 下。
- `.cs-briefReview` 是浅纸主卡：16px 圆角、墨绿 24% 混色发丝边、低阴影；顶部 `.cs-briefTop` 一行（`待确认` Badge、Bot 头像 / 名称、平台 chips），任务书标题输入使用衬线 24–30px、透明底 + 下划线（不是表单框），正文 `.cs-briefEditor` 为纸底内嵌 12px 圆角、13.5px / 1.85，可独立滚动。`.cs-briefIdea` 是可折叠的「原始想法」，`.cs-briefFiles` 只读附件。
- 卡底 `.cs-briefFoot` 带顶部分隔线：左侧 `.cs-briefHint`「只有点击「开始创作」才会启动执行会话。」，右侧两个动作：`让 Agent 修改`（次按钮）与 `开始创作`（墨绿主按钮）。确认才启动执行会话；没有全局模型门禁，Bot 未配置模型时跟 DSH 默认，真正缺少模型或会话服务时由启动失败 toast 显式报错。
- 创作记录在侧栏「创作记录」聚焦视图中展示（不再只在存在 creation 时才出现；没有记录时显示空态）：`.cs-sectionHead.cs-recordHead` 左侧衬线 22px「创作记录」，右侧 `.cs-recordFilters` 分段胶囊（`当前 / 已归档 / 全部` + 数字，`role="group" aria-label="筛选创作记录"`，`aria-pressed`，默认当前）。从记录行点「审阅任务书」或「复用为新创作」会切回 composer 流。
- `.cs-sessionList` 是一个浅纸圆角 14px 容器（非裸线）；每行 `.cs-sessionRow` 为头像 + 标题 / 阶段 badge / 元数据（Bot、平台、附件回形针计数、相对时间）+ 操作组。标题 14px / 560；元数据 11.5px muted，分隔符由 CSS 生成不进入可读文本。hover 时行底变浅暖纸。
- 行动作按状态出现并有明确主次：待确认给墨绿实心「审阅任务书」；生成中给「查看会话」；已执行给墨绿实心「打开执行会话」（归档时为描边次按钮）+ 低权重静默「任务书会话」。生命周期 icon（30px 小方按钮，muted，hover 才提亮）都有 `aria-label`（含任务标题）与 `title`：进行中「标记完成」，已完成「重新打开」，未归档「归档」「复用为新创作」，已归档「恢复」「复用为新创作」「删除记录」。`cs-delete` 等危险动作只在已归档记录的终点。
- 空筛选只用一句短状态（`.cs-recordEmpty`，虚线纸底容器）：如「没有已归档的创作。」；当前为空但有归档时提示可恢复。删除前 `core.Modal` 确认，文案写清只删本地记录、不删 DSH 会话。

### Bot

- `Bot` 页头 = 衬线对象名 + 一行短说明（「为不同领域设定协作方式、模型与 Skill。」）+ 右上墨绿主按钮「新建 Bot」。空态：纸底虚线空态 + 图标 / 「还没有 Bot」。
- `.cs-roleGrid` 为**两列**浅纸卡（<=860px 一列）；`.cs-roleCard` 14px 圆角、1px 发丝边、低阴影、hover 轻抬升。每卡：42px 墨炭圆形头像 + 衬线 22px 名称 + **两行可读简介**（`-webkit-line-clamp: 2`，不是单行省略）+ `.cs-roleModel` 模型摘要行 + 右上 36px 静默编辑按钮（`aria-label="编辑 {名称}"`、`title="编辑"`）。摘要显示 `${label} · ${provider}`，选了显式推理等级时追加 `· ${reasoningLabel}`；Bot 未配置模型时显示「跟随 DSH 默认模型」，11.5px muted 单行省略。无说明时回退到领域设定首行；`title` 保留完整简介。不显示 Agent / Skill chips / revision。
- `RoleEditorModal` 是浅纸 840px 弹窗：衬线标题「编辑 Bot · 名称 / 新建 Bot」；字段 名称 / 简介（两列 `.cs-formGrid`）、设定 textarea、Agent select、**Bot 模型服务 / Bot 模型**（两列 `.cs-formGrid`）、**Bot 推理等级** select、说明文案、Skill 选择器；footer 固定且有顶部分隔线，含「取消」与「保存」（≥2 Bot 时有「删除 Bot」在次位置）。模型下拉来自 `model.catalog`：模型服务首项「跟随 DSH 默认模型」，模型 / 推理等级在未选服务时禁用；模型列表取当前 provider 的组，推理等级列表取当前模型在 DSH 目录的 efforts（空值项「模型默认」，有默认 effort 时显示「模型默认 · {名}」，对应项带「（默认）」）；当前已保存但不在目录里的 provider / model / effort 保留为「当前配置」，不丢失；切换模型把推理等级重置为空（模型默认）。说明文案「这个 Bot 生成任务书和执行会话时都使用这里的模型与推理等级；修改从下次会话生效。」；跟随默认时提示「这个 Bot 的任务书和执行会话跟随 DSH 默认模型与默认推理等级；可在上面选择自己的模型与推理等级。」。弹窗 body 是唯一滚动区；错误用 toast。
- `.cs-skillPicker` 两列选择卡（<=860px 单列；<=620px 也单列，但**不在内部再套滚动**，由弹窗 body 滚动）；`.cs-skillPick` 纸底 11px 圆角，选中态 = checkbox + 墨绿 45% 边框 + 7% 墨绿底 + 内环，不只靠颜色；包含名称、`vN stable`、有差异时 `草稿待发布`、最多两行说明、`分类 · N 个文件`。checkbox 保持原生语义，完整信息在选择器承载，Bot 卡不重复。

### Skill

- Skill 页头 = 衬线 `Skill` + 一行说明（「只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。」）+「上传 Skill」次按钮 /「新建 Skill」主按钮；空态同样给这两个入口。没有全局模型门禁：新建 Skill、和 Agent 迭代、A/B 调试都可用，创作 / 迭代 / A/B 使用 DSH 默认模型与默认推理等级（没有桥接服务时由 Host 报 `MODEL_UNAVAILABLE`）。
- `.cs-skillLayout` 为 `256px + minmax(0,1fr)` 两栏（<=1120px 232px；<=860px 上下堆叠），gap 18px。`.cs-skillList` 是浅纸圆角 16px 列表，内边距 8px；`.cs-skillItem` 行高约 50px、圆角 11px、图标 32px 小方块；**选中态**是浅墨绿底 + 18% 墨绿边 + 墨绿 icon 方块（不再用粗黑框或左侧黑条）；未发布草稿用小橙点 + `cs-srOnly` + `title`。
- 详情卡 `.cs-skillLayout > .cs-card`：16px 圆角、浅纸底、低阴影、26–28px 内边距。头部：衬线 30px 名称、最多两行说明、两个状态 Badge（`v{stableVersion} stable` / `草稿待发布`）；右侧动作组 `和 Agent 迭代`（墨绿主按钮，`aria-label` / `title` 说明会在 DSH 迭代）、`A/B`（`aria-label="A/B 调试"`）、有差异时 `发布`（`aria-label="发布 stable"`）、多版本时 `回滚`（`aria-label="回滚上一版"`）、删除 icon（被 Bot 使用时禁用并 tooltip）。详情页**不提供名称 / 正文编辑表单**，新建与迭代只能去原生会话。
- Skill 文件区：`.cs-skillContentHead` 顶部分隔线 + 小标签「草稿 / 文件」；`.cs-skillFolder` 为 `218px + 1fr`（<=860px 单列），左 `.cs-skillTree` 纸底 12px 圆角文件树（根路径 `.cs-skillRoot`、分组、`aria-label="查看文件 {path}"` + `aria-pressed`；选中为 9% 墨绿底 + 墨绿字 + 2px 内墨绿线，圆角 8px）；右 `.cs-skillFilePane` 是圆角 12px 边框容器，`.cs-skillFilePath` 顶条 + `.cs-skillReadonly` 只读 `<pre>`（`aria-label="Skill 文件 {path}"`，12px 等宽 / 1.8）。展示当前草稿完整文件夹；切 Skill 回到 SKILL.md，路径失效回退。内容只预览不执行 `scripts/`，不支持二进制。
- 每个 Skill 是 Agent Skills 标准文件夹（<https://agentskills.io/specification>）：根 `SKILL.md`（YAML frontmatter + Markdown 正文）+ 可选文本资源；`draftFiles` / `stableVersion` / `stableHistory` 分离。草稿待发布、发布、回滚由 Host 校验；A/B 用真实 DSH 会话且不写回 Skill。
- `SkillUploadModal`（标题「上传 Skill」）浅纸弹窗，一句说明「ZIP 或文件夹，根目录包含 SKILL.md；校验通过后直接可用。」+ `.cs-uploadChoices` 两选一纸卡（38px 图标方块、标题、`.zip` / 含 SKILL.md 目录小字；<=860px 单列）+ 取消；`.cs-uploadChoice` 用浅纸底与 12px 圆角、hover 墨绿 5% 底，不再是虚/实线混用。进行时显示「正在校验…」；错误 `.cs-uploadError`（`role="alert"`）留在弹窗内。隐藏 input 的 `aria-label="选择 Skill ZIP 文件"` / `"选择 Skill 文件夹"`。
- `SkillCompareModal`（`A/B · {name}`，wide 840px 浅纸）：A / B 版本下拉、任务 textarea、DSH 评审 Switch 与可选评审标准；底部说明「A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。」；`.cs-compareCard` 为纸底圆角输出卡，`.cs-judgePanel` 为浅纸评审面板；同版本提示「A、B 不能相同。」并禁用。能力边界（≤32 文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符、仅 UTF-8 文本、不执行脚本）沿用 v0.5。

### 平台

- 「平台」页头 = 衬线对象名 + 一行说明（「记下每个平台的读者、语气与交付习惯。」）+ 墨绿主按钮「新建平台」。`.cs-channelGrid` 为**两列**纸卡（v0.5 三列压缩换两列；<=860px 一列），16px gap。`.cs-channelCard` 14px 圆角、20–22px 内边距、低阴影；顶部为 8px 平台色点 + 衬线 22px 名称 + 11.5px muted 的「所属平台 · 产物形态」+ 右侧 32px 静默编辑 / 删除按钮（`aria-label="编辑平台 {name}"` / `"删除平台 {name}"`）。`.cs-channelContext` **完整显示** 12.5px / 1.75 的上下文（不再 3 行截断，也不显示 revision / 时间 / 数量）。至少保留一个平台，最后删除禁用 + `title="至少保留一个平台"`；空态「还没有平台」。
- `ChannelEditorModal` 浅纸弹窗：标题「编辑平台 · {name}」/「新建平台」，短标签 名称 / 所属平台 / 形式 / 说明（`aria-label` 补全语义：平台名称 / 所属平台 / 产物形态 / 平台规则上下文），主按钮「保存 / 创建」；错误 toast。

### 弹窗、反馈与空态

- 统一使用 `core.Modal` / `ConfirmDialog`（v0.10.0 起分别由 Radix Dialog / AlertDialog 提供，保留 `role="dialog"`、`aria-modal`、关闭按钮、Esc / 点击背景关闭，焦点圈定与焦点归还交给 Radix）。v0.6 所有弹窗都是**浅纸**：`.cs-modal` 用 `surface`；16px 圆角；大阴影；遮罩 `rgba(19,24,19,.46)` + 6px blur；标题衬线 26px；`cs-modalBody` 是唯一滚动区，footer 固定且带顶部发丝线；宽度 560 / wide 840（<=860px 100%）；<=620px 外距 12px、圆角 14px、body / footer 内边距缩为 16–18px。
- `.cs-input` / `.cs-textarea` / `.cs-select` 统一 42px 高（输入框）、10px 圆角、纸底、1px 发丝边、墨绿 focus 环；tag / badge 是 999px 胶囊；只有 chip / 状态 / 分段选择用全圆，卡片 / 按钮 / 输入不混圆角家族。
- 按钮四级：主按钮 `.cs-btn--primary`（墨绿实心 + 轻影）、次按钮 `.cs-btn`（浅纸 + 发丝边）、静默 `.cs-btn--subtle` / `.cs-draftSave`（透明边 + muted）、危险 `.cs-btn--danger`（错误色描边，hover 浅红纸底）。最小 40px（sm 34px，session action 32px / icon 30px 等紧凑区）；hover 抬升最多 1px；`prefers-reduced-motion` 把动效降到 0.01ms。
- 空态 `.cs-empty`：虚线发丝框 + 浅纸底 + 44px 圆角 12px 图标方块 + 衬线 21px 标题；只出现真正无对象时，不显示假卡片或占位条文。加载态保留 spinner + 短句 + 重试；错误 toast 仍是深墨胶囊，`role="alert"` / `role="status"` 不省略。
- 仅图标按钮必须有 `aria-label` 与 `title`；checkbox 保持原生语义，Switch 自 v0.10.0 起由 Radix Switch 提供并保留 `role="switch"` / `aria-checked`；`Select` 暂保留原生。阶段、草稿、等待态以文字 + 色彩双编码；错误不静默重置输入。

## 04.5 / UI Kit 组件复用接口

- **唯一组件源**是 `src/client/ui-kit.tsx` 的 `createUiKit(React)`；`src/client/core.tsx` 通过 `createCore(React)` 把它展开到 `core`，页面工厂继续从 `core` 解构控件。组件目录、props、用法与扩展检查清单见 [docs/COMPONENTS.md](docs/COMPONENTS.md)。
- 原子控件已固化为语义 API：`Button`（`primary` / `secondary` / `quiet` / `danger` × `md` / `sm`，`loading` 自动禁用 + spinner）、`IconButton`（必填 `label`，`tone="danger"` 用于删除）、`Field` / `FieldGroup` / `TextInput` / `TextArea` / `Select` / `FileInput`、`SegmentedControl`（`pill` 视图切换 / `compact` 带计数筛选 / `tabs` 任务书切换）、`Card`（`.cs-surface` 纸面基元）、`Notice` / `InlineError` / `InlineLoading` / `EmptyState` / `SectionHeader` / `Spinner`、`Modal`（Radix Dialog）/ `ConfirmDialog`（Radix AlertDialog），以及自 v0.6 延续的 `Icon` / `Badge` / `Chip` / `ChannelChip` / `RoleAvatar` / `Switch`（Radix Switch）/ `PageHeading`。`Select` 暂留原生 `<select>`，不创建第二套 dropdown。
- 页面不得再手写 `.cs-btn*`、`.cs-iconButton*`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-createMode*`、`.cs-recordFilter*`、`.cs-briefTab*`、`.cs-inlineNotice`、`.cs-empty*`、`.cs-formGrid`；`test/ui-kit-contract.test.ts` 会扫描 `pages-create.tsx` / `pages-studio.tsx` 拒绝回退。允许保留的页面专属组合只有 Skill 列表项、文件树按钮、上传选择卡、Skill 多选 checkbox、A/B 结果面板、应用外壳导航 / 品牌 / toast 等壳层元素。
- 上下文修饰类（如 `.cs-sessionIconBtn`、`.cs-roleEdit`、`.cs-quietBtn`、`.cs-composerSend`、`.cs-attachBtn`）只调局部尺寸 / 排布，不改变 token、颜色与圆角；新增语义变体必须先改 `ui-kit.tsx`、测试与 [docs/COMPONENTS.md](docs/COMPONENTS.md)，再同步本文件与 design-contract。
- `Card` 的 `.cs-surface` 基元 = 暖纸底 `--cs-surface` + 发丝边 + 14px 圆角 + `--cs-shadow-soft`；具体卡片类（`.cs-roleCard` / `.cs-channelCard` / `.cs-briefReview` / `.cs-sessionList` / `.cs-card`）继续定义各自的间距与布局。图标危险态 `.cs-iconButton--danger` 只在 hover 时换成错误色描边 / 浅红纸底，与 `.cs-btn--danger` 同一语气。
- 扩展流程：优先加组件变体而非复制页面类；补 `test/client-ui-kit.test.tsx` 分支测试与静态契约；更新 COMPONENTS / DESIGN；真实窗口重拍受影响页面；`pnpm verify` 全绿。

## 05 / Layout Principles

- 220px 侧栏 + 居中主区：普通页与创作页 `max-width: 1180px`，Bot / 平台 1120px；`.cs-scroll` 水平内边距 40px，顶栏 46px 起，`.cs-page` 底部 24px。内容起始节奏：页头 margin-bottom 28px，标题与副说明间距 9px。
- 创作页双栏：页头 → `.cs-createWorkspace`（`grid-template-areas: "main rail"`，主区 `minmax(0,1fr)` + 右侧 292px `.cs-createRail`，gap 24px）。主区默认是主 Bot 对话与唯一 composer，可按侧栏入口切为确认队列 / 任务 / 记录聚焦视图；审阅任务书时主区为 `BriefReview`，侧栏保留。侧栏顺序：对话 / 待确认 / 任务 / 创作记录 → 长期记忆外链；侧栏 sticky，主区切换时 `#cs-create-workspace-top` 回到顶部。没有全局模型提示条，也不把记录列表常驻在 composer 下方。
- 管理页：Bot / 平台两列纸卡；Skill `256px + 详情`（<=1120px 232px）。网格在 860px 以下变单列；Skill 列表在窄屏变横向可滑行，详情与文件预览上下堆叠。
- 留白为节奏服务，不为空而空：正文 / 表单行宽 60–78ch；区块间距 14–36px；卡片内 16–28px；页面最大宽度与内容类型匹配。不要把每个对象都塞进同一张卡或堆叠多个同级 Primary 按钮。
- 响应式断点：1120px（Skill 侧栏变窄）、1040px（创作工作台从右侧粘性栏收成页头下横向入口条，`.cs-createWorkspace` 单列 `grid-template-areas: "rail" "main"`，主区仍优先 composer）、860px（全局侧栏变横向顶栏；页面与网格单列；composer 底栏换行但保持右对齐；弹窗 wide 100%；Skill 选择器 / 上传选择 / 表单变单列）、620px（内边距与 footer 进一步收窄；记录筛查换行；任务书 footer 列排；保存 / 生成按钮可扩展）。所有 `@media (max-width: ...)` 规则在 `styles.ts` 的 v0.6 / v0.11 层中与 DESIGN 同步。

## 06 / Depth & Elevation

- 关闭「零阴影平面」时代：浅纸卡（composer、任务书、Bot / 平台卡、Skill 详情、记录列表）用低阴影 `--cs-shadow-soft`（0 1px 2px + 0 16px 36px -28px），hover 才略微增强；不堆叠大投影。
- 弹窗用 `--cs-shadow`（0 28px 64px -24px + 低层 2px 8px）；toast 用深墨胶囊；遮罩为暖墨 46% + blur 6px。阴影只用来表示「离开画布」，不用于装饰每条线。
- 圆角家族：输入 / 按钮 10px（小按钮 9px）、卡片 14px、大卡 / 弹窗 16px、小内嵌区 8–12px、状态 / 选择 chip 999px；同一元素不同时混用方角与胶囊。1px 发丝边与背景明度仍负责主要层级。

## 07 / Do's and Don'ts

### Do

- 先给用户一个明确的下一步：在唯一 composer 写想法 → 发送给主 Bot → 主 Bot 派发任务书 → 待确认任务书 → 开始创作 → 原生执行会话；执行后用记录行的「标记完成 / 重新打开 / 归档」管理。创作页在主 Bot 对话、待确认与审阅间用侧栏切换，**一屏一个主任务**。
- 把真实写入路径讲清楚：任务书与 Agent 新建 / 迭代的 Skill 由原生会话中的工具保存；上传的 Skill 经 Host 统一校验后直接可用；Studio 只展示真实保存结果。
- 让不可用状态可理解：模型目录不可用 / 模型未提供推理等级 / 无 Agent bridge / 无 attachments 服务 / 绑定 Bot / 同版本 / 最后一个 Bot 或平台 / 附件超限 / 校验失败都解释原因并提供出路；disabled 状态在视觉上明确降权。Bot 未配置模型不是错误态，而是「跟随 DSH 默认模型」。
- 用短中文、具体动词、真实对象名。说明只出现在能帮助决策的位置：页头一行、字段标签、占位符、tooltip、`aria-label`、错误与确认 hint。内容（简介、上下文、任务书、Skill 原文）优先于装饰。
- 统一复用 token 与组件：优先使用 [docs/COMPONENTS.md](docs/COMPONENTS.md) 里的 `Button` / `IconButton` / `Field` / `TextInput` / `Card` / `SegmentedControl` / `Notice` / `EmptyState` / `Modal` / `ConfirmDialog` 等 kit 组件；只有布局和领域组合才写 `.cs-composer*`、`.cs-brief*`、`.cs-session*`、`.cs-role*`、`.cs-skill*`、`.cs-channel*` 这类场景类。新增样式先改本文件与 design-contract，再改代码。
- 每次页面 / 样式 / 文案改动后：`pnpm design:check`、`pnpm verify`，然后在真实 DSH Desktop 窗口重拍、逐张人工复核、写入当前 manifest 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。

### Don't

- 不要恢复旧版内容库、创作流、审稿、人工确认、导出 ZIP、素材库或独立媒体库；v0.8.0 的媒体生成只通过四个内置生成 Skill 与 DSH 原生媒体工具完成，产物保存在会话 `outputs/`，不进入 Studio 导航 / 数据页面，当前只保留会话启动器 + 管理 + 创作入口状态。
- 不要在 UI 里给 Skill 名称 / 正文编辑表单，也不要在任务书会话外启动执行会话。
- 不要把附件或生命周期状态扩展成稿件存储 / 素材库 / 审批流；删除创作记录不删除 DSH 会话或附件存储。
- 不要用静默回退的离线模板 / 一次性 LLM 冒充 Agent；不要篡改真实工具保存结果；无 DSH `attachments` 时不要伪造附件成功。
- 不要新增第二套页面主题、重复 hex、随机混用圆角 / 描边家族、彩虹底、渐变球、玻璃拟态或大面积高饱和色；不要用隐藏标签的代价值替清晰（v0.6 起 composer 的 `Bot` / `平台` 标签必须可见）。
- 不要把设计规范、字段解释或操作教程铺到正常界面上；同一信息不要用页头 eyebrow + 卡片说明 + 提示条 + 脚注重复四次。
- 不要恢复旧版本列表、平台 revision / 时间、Skill 分类与绑定 Bot chips、常驻禁用发布 / 回滚、空创作记录区或空态长说明。
- 不要把 jsdom、尺寸检查或旧截图当成真实窗口验收；不能用非对应页面的截图冒充当前版本的证据。

## 08 / Responsive Behavior

- `>1120px`：220px 侧栏 + 居中主区；普通页与创作页 1180px、Bot / 平台 1120px；创作页内为 composer 主区 + 292px 右侧创作工作台，gap 24px；Skill 列表 256px + 详情；Bot 2 列；平台 2 列；记录行动作右对齐。
- `<=1120px`：Skill 布局 232px + 详情，间距 16px；其余内容宽随窗口收窄（`.cs-scroll` 仍留 40px 内边距）；`<=1040px` 时创作页工作台不粘性、在页头下先收成横向入口条（侧栏入口 + 长期记忆外链，主 Bot 总控卡已移除），主区紧随其后。
- `<=860px`：`.cs-shell` 纵向堆叠；侧栏变横向暖炭顶栏（品牌文字隐藏，导航横滑，数字徽标隐藏但 `aria-label` 保留）；顶栏刷新按钮仍在右；`.cs-scroll` 内边距 0 17px 44px；页头换行、标题 32px；Bot / 平台 / Skill 网格单列；Skill 列表变横向可滑行；composer 底栏折行（字段满行、操作右对齐）；记录行与动作组左对齐换行；弹窗 `wide` 100%，Skill 选择器 / 上传选择 / 表单单列。
- `<=620px`：弹窗 backdrop 12px、modal 圆角 14px、body / footer 内边距 16–18px；任务书 footer 列排、任务书按钮伸展；清空输入 / 发送保持主次并可伸展；Bot / 平台卡内边距收窄；记录元数据分隔点隐藏。
- 当前只对 **DSH Desktop 1512×874（截图裁切 2207×1557）/ 浅色 / 简体中文 / 桌面宽度** 做真实窗口验收；窄屏、深色、英文 UI 未手测时写入「尚未验证」。

## 09 / Agent Prompt Guide

- 开始 UI 工作前先读本文件、[docs/COMPONENTS.md](docs/COMPONENTS.md)、[docs/UX-REVIEW.md](docs/UX-REVIEW.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)，再看 `src/client/ui-kit.tsx`、`core.tsx`、`pages-create.tsx`、`pages-studio.tsx` 与 `styles.ts`。原子控件从 kit 解构，不绕开 v0.6 层重复定义。
- 运行时 token 只在 `.cs-shell` 顶部；`--cs-font-display` 用于衬线标题，`--cs-font-ui` 用于正文；v0.6 全站覆盖层在 `styles.ts` 末尾 `/* v0.6 — warm paper & moss ink */`，带 `.cs-shell` 前缀确保覆盖历史规则，旧层暂留作回滚信息、不再新增。
- 新 UI 必须同时有空态、加载态、错误态、禁用态、键盘 focus 与 `aria-label` / `title`；修改交互同步 jsdom 测试与真实 DSH 窗口截图。不要把「写了 CSS」当完成。
- Agent 写回工具：`creator_studio_brief_save` / `creator_studio_skill_save` / `creator_studio_execution_complete`；媒体生成走四个 `creator_studio_*_generate` 工具（产物在会话 `outputs/`）；手动上传走 `skill.upload` → `prepareUploadedSkillFolder`；所有 Studio 状态只经 `StudioEngine.dispatch`。
- 任何「页面完成」结论必须引用 UI-ACCEPTANCE 中的截图、manifest 哈希与逐页判定。v0.5.0 tag 的 `v05-create.png` 内容误拍已在 UX-REVIEW 记录；`v06-*` / `v08-*` 保留为历史基线；v0.9.x 的 Bot / Skill / 创作 / 平台基线由 `v09-manifest.json` 登记，v0.10.x 的主 Bot / 交互修复历史证据由 `v010-manifest.json` 登记；v0.11.0 合并后的创作页历史态由 `v011-manifest.json` 登记；v0.12.0 的唯一主 Bot 对话历史态由 `v012-manifest.json` 登记；v0.12.1 的空态修正当前态由 `v0121-manifest.json` 登记。

### 快速令牌

- 画布 `var(--cs-bg)`、暖纸卡 `var(--cs-surface)`、内嵌底 `var(--cs-surface2)`、正文 `var(--cs-text)`、次级 `var(--cs-muted)`、发丝边 `var(--cs-border)`、主强调 `var(--cs-brand)`。
- 语义色：`var(--cs-success)`、`var(--cs-warn)`、`var(--cs-error)`、`var(--cs-blue)`、`var(--cs-accent)`。
- 主按钮 `.cs-btn--primary`；静默 `.cs-btn--subtle` / `.cs-draftSave`；icon 按钮 `.cs-iconBtn` / `.cs-iconButton`；状态 `.cs-chip`、`.cs-badge`；输入 `.cs-input` / `.cs-textarea` / `.cs-select`；弹窗 `.cs-modal`（浅纸）。
- 关键布局类：`.cs-briefReview`、`.cs-briefTop`、`.cs-skillLayout`、`.cs-channelGrid`、`.cs-roleGrid`、`.cs-roleModel`、`.cs-composerBar`、`.cs-composerNote`、`.cs-inlineNotice`、`.cs-sessionRow`、`.cs-skillFolder`、`.cs-skillTree`、`.cs-skillFileButton`、`.cs-skillFilePane`、`.cs-createWorkspace`、`.cs-createRail`、`.cs-railNavItem`、`.cs-mainChat`、`.cs-mainChatLog`、`.cs-mainChatLog--status`、`.cs-mainChatWelcome`、`.cs-chatMsg`、`.cs-chatBubble`、`.cs-chatFiles`、`.cs-chatComposer`、`.cs-chatComposer--start`、`.cs-briefQueue`、`.cs-composerLabel`、`.cs-briefHint`；响应式规则与这组类名一同维护。

## 10 / 页面完成门禁

**页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。** 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。每次页面 / 样式 / 文案或交互改动，必须在 build 后重新进入真实 DSH 窗口，截图保存到 `docs/screenshots/`，并在 `docs/UI-ACCEPTANCE.md` 写明通过 / 有条件通过 / 不通过、剩余问题与尚未验证范围。没有真实截图和判定记录的页面不算完成。

截图只保留雕龙阁区域（从真实 DSH Desktop 窗口裁掉 DSH 外部侧栏，不包含私人会话名、账号或其他产品内容）；当前验收环境是 DSH Desktop 浅色 / 简体中文 / 桌面宽度。每张 `v09-*` 当前截图必须为 2207×1557 PNG、被 UI-ACCEPTANCE 引用并在 `docs/screenshots/v09-manifest.json` 登记内容复核标签、宽高与 SHA-256；`v06-*` 与 `v08-*` 由各自 manifest 保留为历史视觉基线。`test/design-contract.test.ts` 重新计算所有 manifest 的哈希并拒绝任何未登记文件。**哈希与尺寸只能防止「复核后被掉包」；页面内容归属仍由逐张 `read_image` 人工复核与验收记录证明。**

## 11 / Known Gaps（不是通过项）

- 窄屏 / 深色 / 英文 UI、键盘与读屏全流程手测未覆盖；固定浅色主题没有深色模式。
- 真实长任务耗时 / 用量只记录验收当次范围，不做跨机器 SLA、成本账本或并发竞态证明。
- Skill A/B 的评审结果由模型生成，不是绝对质量分；本轮真实模型调用范围见 UI-ACCEPTANCE / TESTING。展示态 fixture 不是本轮模型输出。
- 附件依赖 DSH `attachments` 服务；服务缺失时上传与带附件启动被阻断。图片能否被模型直接理解取决于多模态能力，其他文件由模型按需读取，不承诺所有格式可解析。
- 上传 ZIP 的客户端解析上限（3 MB / 40 条目 / 单条 512 KB / 解压 2 MB）与 Host 校验均在 v0.5 覆盖；v0.6 没改上传协议，本轮只回归上传入口与校验失败路径。
- 生命周期状态在本地 SQLite `studio.db`，不跨设备同步；长期记忆在 MemOS 官方插件自有数据中；不保存最终稿件，也不删除 DSH 会话或附件存储。
- Bot 模型目录与推理等级由 DSH 提供；目录读不到时编辑弹窗保留已保存的「当前配置」并允许清空回 DSH 默认。本轮真实请求头验证了 `ark / deepseek-v4-1-flash-261017 / low` 同时用于任务书与执行会话，其他提供商、其他推理等级和未配置 Bot 跟随当前 DSH 默认的真实请求未逐一穷举；Skill 创作 / A/B 的默认路由由单元与桥接测试覆盖，本轮未重跑真实 A/B 生成。
- v0.5.0 tag 中 `v05-create.png` 的误拍证据是历史 tag 的缺陷；v0.6 不能改写已推送 tag，只通过新标签、新截图和 manifest 更正，审计记录保留在 UX-REVIEW。

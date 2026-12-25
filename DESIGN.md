---
version: 0.18.1
name: creator-studio-design-paper-moss
description: "雕龙阁（Creator Studio）v0.18.1 的视觉规范：暖纸与墨绿。保留 220px 暖炭全局导航侧栏与骨白网格画布、可读衬线标题、浅纸卡片、10px 控件圆角、单一墨绿强调色与全浅色弹窗；v0.6.1 把控件固化为 src/client/ui-kit.tsx 的共享 UI kit（见 docs/COMPONENTS.md），其后各版本在同一视觉系统上迭代：v0.7 接入 DSH 原生 Skill 挂载与内置生成 Skill，v0.8 加入四个内置生成 Skill 与 DSH 原生媒体工具，v0.9 把模型与推理等级配置收进 Bot 编辑弹窗，v0.10 新增主 Bot 总控与确认卡，v0.11 合并为唯一「创作」入口。v0.12.0 把创作主区收成主 Bot 的真实对话且只保留唯一 composer；v0.12.1 修正空态不再渲染大面积空 log。v0.13.0 把创作页改成全宽全高的会话工作区：删除右侧 292px 常驻「创作工作台」、PageHeading 说明句、顶部待确认提示、欢迎文案与可见字段标签；对话填满主区并独立滚动，助手消息用安全的语义 Markdown 渲染（标题 / 列表 / 表格 / 代码块等），用户消息靠右成轻气泡；待确认、任务、创作记录与长期记忆入口改由右上「工作台」按钮打开按需的 460px 右侧 Drawer，工作台不再占据会话宽度。全局导航仍只保留 创作 / Bot / Skill / 平台。Dialog / AlertDialog / Switch 由 Radix 提供，v0.13.0 新增 Drawer（Radix Dialog 的右侧 sheet 变体）。v0.13.1 把平台多选胶囊改为 MultiSelect 下拉列表，composer 支持 Enter 发送（Shift+Enter 换行、IME 组合态保护）与直接粘贴附件。v0.13.2 把主 Bot 模型配置从顶栏移到 composer 底部的安静模型位，参考 DSH 原生：当前模型 + 推理等级 + chevron 向上展开就地菜单，根菜单下钻「模型 / 推理等级」，服务分组与勾选态，无独立保存按钮；首条消息前也可预选并在首次启动会话时沿用。v0.13.3 回应三条用户反馈：每条主 Bot / 用户消息有可见角色头和独立边界，助手回复成为浅纸消息卡，用户气泡靠右并标注「你」；composer 不再有固定的 Bot / 平台 Select 与 MultiSelect，改由主 Bot 在意图需要时通过 DSH 原生 ask_user_question 弹窗询问，雕龙阁在主 slot 内渲染待回答卡片并把结构化答案送回主会话；多任务能力与 UX 方案另见 docs/MULTI-TASK.md（本版不重构多任务工作台）。v0.13.4 在主 Bot 对话末尾直接展示「任务与交付」卡片：有任务书的任务可打开只读任务书预览，待确认任务可从预览进入确认；完成且已登记的交付文件按清单显示图片缩略图、文档行与预览 / 下载入口，历史任务无清单时从执行会话目录整理并明示来源。完成工具新增可选 deliverables 相对路径清单；文件仍留在原生执行会话目录，不复制进 Studio DB。规范以 src/client/styles.ts 的运行时 token 为准。v0.13.5 是会话隔离修复，无视觉或交互变更；v0.13.6 把主对话的任务与交付面板、助手消息、等待条和 composer 统一到 960px 居中内容轨道（新增 `--cs-chat-rail`），并用左右对称滚动槽消除横向错位；v0.13.7 补齐窄窗口场景：新增 `--cs-chat-scrollbar: 15px`，composer / 等待条宽度同步扣除 2 倍滚动槽，在未触及 960px 上限的 1512×874 点窗口也与会话流 / 任务卡同宽对齐。v0.13.8 回应「习惯用文字按钮 / 控件，有些入口或说明一个图标就够」：通用次级动作改为图标按钮（附件、清空、在 DSH 中打开、预览任务书、文件预览 / 下载、图片下载），删除「任务与交付」的冗余副标题，把自动整理来源收成一个 info 图标；主操作、确认与必要状态词仍保留文字，`aria-label` 与 `title` 不省略；页面证据以 v0.13.8 截图为准。v0.14.0 增加主 Bot 多对话与生命周期：顶栏「新对话」「对话」入口、当前对话标题、460px 对话管理 Drawer、inline 重命名、归档 / 恢复 / 删除确认与空态；继续只消费现有暖纸 / 墨绿 token 与 UI kit。v0.15.0 优化 Bot 编辑与 Skill 库：Bot 表单压缩纵向间距并将 Agent 下拉改为 DSH 内置中文名称（标准模式 / 聊天模式 / PTC 模式 / 极简模式 / 创造模式），自定义 preset 保留原文；Skill 页左侧改为独立滚动 Skill 库，增加搜索、分类筛选、匹配计数与无结果清除出口，移动端单列且列表横向滚动。v0.16.0 在 Skill A/B Modal 增加文件对比：默认「文件差异」视图按文件列出新增 / 删除 / 修改 / 相同与行级增删，A 为基准、B 为候选（A → B），保留「运行对比」表单与结果。v0.17.3 修复文件预览弹窗底部「下载文件」链接误用 30px 图标下载样式导致文字溢出并压到「关闭」按钮的问题：下载动作改为标准带文字次级按钮（`.cs-btn.cs-artifactPreviewDownload`，`flex: 0 0 auto`），与主按钮同高同圆角、右对齐留 8px 间距。"
reference: "internal v0.6 redesign after the v0.5 UX/UI review (docs/UX-REVIEW.md); v0.6.1 component hardening (docs/COMPONENTS.md); v0.6.2 task-brief prompt refinement; v0.7.0 native DSH Skill mounting; v0.7.1 validation records only; v0.8.0 task-brief Markdown, completion tool and built-in generation Skills; v0.9.0 per-Bot model and reasoning settings; v0.10.0 main Bot control page; v0.11.0 single 创作 entry with composer-first workspace; v0.12.0 one main Bot conversation composer with read-only message history; v0.12.1 composer-led empty state; v0.13.0 full-height conversation workspace, on-demand workbench Drawer and safe Markdown replies; v0.13.1 composer Enter-send, platform MultiSelect dropdown and paste attachments; v0.13.2 main Bot model slot inside the composer with anchored model/effort drill-down menu; v0.13.3 visible message role cards and on-demand ask_user_question selection instead of fixed Bot/platform composer controls; v0.13.4 in-conversation task brief preview, declared deliverables index and preview/download from the main conversation"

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
    createWidth: "100% (full-height conversation)"
    createStreamMaxWidth: 960px
    createScrollbarWidth: 15px
    createDrawerWidth: 460px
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

# 雕龙阁 Design System · v0.18.1（暖纸与墨绿）

> **v0.18.1** 只清理插件元数据中残留的「平台 / platform」描述（`package.json` / `locale` / `docs/DETAIL*.md`），不改功能、视觉或数据。
>
> **v0.18.0** 删除「平台」一等概念：全局导航只剩创作 / Bot / Skill；平台页、平台卡、平台编辑弹窗、平台色胶囊与 `.cs-channel*` / `.cs-platformsPage` 样式全部移除。平台规范改由 Skill 库「格式」分类的 3 个可选 Skill 承载，默认不绑定任何 Bot；视觉系统本身不变。

> 本版由用户对 v0.5 创作页「布局太乱、一点美感没有」的反馈驱动。完整审计、优先级与取舍见 [docs/UX-REVIEW.md](docs/UX-REVIEW.md)。v0.6 是界面与设计系统改版，随后 v0.6.1 固化 UI kit、v0.6.2 重写任务书生成 prompt、v0.7.0 接入 DSH 原生 Skill 挂载、v0.7.1 补全验证记录、v0.8.0 新增四个内置生成 Skill 与 DSH 原生媒体工具。v0.9.0 保持同一视觉系统，把模型与推理等级配置从全局「配置」页收进 Bot 编辑弹窗，Bot 卡显示模型摘要；数据升级为 v8（`StudioData.version = 8`），后端两段式授权语义保持。v0.9.1 只修复真实 DSH 会话的默认模型解析（`agentDefaultModel` 显式传入），v0.9.2 只补齐插件详情文档与预览元数据。v0.10.0 新增主 Bot 总控（确认卡、任务、模型弹窗与 MemOS Viewer 入口）；v0.11.0 按用户确认把主 Bot 总控并入唯一「创作」入口；v0.12.0 把创作主区收成主 Bot 的真实对话与唯一 composer，v0.12.1 修正空态。v0.13.0 按用户「会话 UX 需要大幅度优化、充分利用页面、简洁实用」的反馈重做创作页：删除右侧 292px 常驻工作台与页面说明文案，变成全宽全高的主 Bot 会话；顶栏只留「创作 · 主 Bot」与「工作台 / 在 DSH 中打开」，待确认、任务、创作记录和长期记忆收进按需打开的右侧 Drawer。消息正文由 `.cs-md` 安全 Markdown 渲染器呈现粗体、链接、列表、引用、表格与代码块，原始 HTML 与不安全 URL 不执行、不加载远程图片。仍复用 UI kit、暖纸纸卡、墨绿主按钮与衬线标题，不新增全局颜色 token。v0.13.1 继续打磨 composer：Enter 发送（Shift+Enter 换行、输入法组合态不发送），平台改由多选下拉列表选择（保留多选、不再占一排胶囊），粘贴图片 / 文件时直接进入同一附件上传链路，纯文本仍由浏览器原生粘贴。v0.13.2 把主 Bot 模型配置移入 composer 底部模型位：安静触发器显示当前模型 / 推理等级 + chevron，向上弹出就地菜单，根菜单下钻「模型 / 推理等级」，服务分组、勾选态、失败重试、Esc 逐级返回、外部点击关闭、保存中锁定；首条消息前也可预选。创作页顶栏不再有「模型」按钮。v0.13.3 回应主 Bot 对话可读性：流间距增至 28px，每条消息有 `.cs-chatMeta` 角色头，助手头为 sparkle 头像 +「主 Bot」，用户为右对齐「你」；助手回复是独立浅纸卡（`.cs-chatBubble` 纸底、发丝边、4/16px 圆角、柔阴影），用户消息仍为右对齐浅品牌底气泡。composer 删除固定 Bot / 平台选择器，只剩唯一输入、附件、模型位、清空与发送；需要 Bot / 平台时主 Bot 用 DSH 原生的 `ask_user_question`，雕龙阁内以 `.cs-ask*` 弹窗展示待回答问题并提交结构化答案。多任务能力现状与建议见 [docs/MULTI-TASK.md](docs/MULTI-TASK.md)。Studio 业务状态为 SQLite + Drizzle 终态；Dialog / AlertDialog / Switch / Drawer 用 Radix 原语，Select 保留原生。v0.13.4 在主 Bot 对话末尾加入「任务与交付」任务卡：任务卡使用 `Card` 纸面，`Badge` 显示阶段，RoleAvatar 显示 Bot；有任务书即可预览（只读 `Modal` + `Markdown`），待确认任务可从预览进入确认；交付文件区分已登记清单与历史任务自动整理，文档行提供预览 / 下载，图片缩略图可点开大预览。`Modal` 预览仍使用浅纸、宽 840px、固定 footer 与唯一滚动 body，不引入第二套弹窗。v0.13.6 修正主对话底部的横向错位：任务与交付面板、助手消息、等待条和 composer 统一到 `--cs-chat-rail: 960px` 居中内容轨道，`.cs-mainChatLog` 改为 `scrollbar-gutter: stable both-edges`，任务面板、composer 与助手消息的左右边缘在同一条 960px 轨道上对齐。页面视觉证据以 `docs/UI-ACCEPTANCE.md` 的 `v0136-manifest.json` 为当前版本；v0.13.4 的 `v0134-manifest.json`、v0.13.3 的 `v0133-manifest.json`、v0.13.2 的 `v0132-manifest.json`、v0.13.1 的 `v0131-manifest.json`、v0.13.0 的 `v013-manifest.json`、`v0121-manifest.json`（v0.12.1 空态修正）、`v012-manifest.json`（v0.12.0）、`v011-manifest.json`、`v010-manifest.json`、`v09-manifest.json` 与 `v06-*` / `v08-*` 保留为历史基线。

## 01 / Visual Theme & Atmosphere

雕龙阁是 DeepSeek Harness 里的本地创作入口，不是内容生产流水线。v0.6 的语言是 **暖纸与墨绿**：保留 **暖炭** 侧栏与 **骨白** 纸面，但把主色从生硬纯黑改为低饱和墨绿（moss）；页面标题使用衬线字（Iowan Old Style / Songti SC / STSong），正文和控件使用现代无衬线。浅纸卡片、轻发丝边、低阴影与克制的圆角取代 v0.5 的「线框 + 纯黑 + 大圆 / 方角混用」。

v0.6 的四个气质关键词：**安静、清晰、有编辑感、有准备**。页面只承担四类工作：

1. **创作**：主区先是一条主 Bot 对话与底部唯一 composer；写想法、添加附件，发送后由主 Bot 推进任务书；需要时主 Bot 用 `ask_user_question` 弹窗确认领域 Bot。待确认任务书审阅与主对话是互斥视图，一屏只做一个主任务；审阅和「开始创作」是确认动作，不是第二个输入框。
2. **管理方法**：Bot 是协同创作的领域助手（设定 + 模型与推理等级 + 绑定 Skill）；Skill 只读展示、对比、发布、回滚与删除，写入只来自 Agent 对话或上传。
3. **可选的格式方法**：平台规范不再有独立对象或页面，转由 Skill 库「格式」分类下的 3 个可选 Skill 承载；用户显式绑定到 Bot 后才进入任务书 / 执行会话。
4. **为 Bot 配置模型**：在 Bot 编辑弹窗选择模型服务、模型与推理等级；该 Bot 的任务书与执行会话使用这里的配置，留空跟随 DSH 默认模型。Skill 创作与 A/B 使用 DSH 默认模型；凭据与调用留在 DSH。全局「配置」页已移除。

不要恢复旧内容库 / 审稿 / 导出 / 媒体闭环，也不要把管理页做成仪表盘。美感来自比例、字体、留白、统一几何与颜色克制，而不是新增装饰。

## 02 / Color Palette & Roles

全部运行时 token 只定义在 `src/client/styles.ts` 顶部 `.cs-shell`。页面与弹窗只消费 `var(--cs-*)` 或 `color-mix`。

- `canvas` `#edece4`：暖纸主画布；叠一层极淡的 80px 网格与顶部暖光。
- `surface` `#faf9f4`：浅纸卡面（composer、任务书、Bot 卡、弹窗）；`surface-2` `#e7e6dc`：控件底、分段控件轨道、分隔。
- `overlay` `#f9f8f2`：弹窗纸面（v0.6 起弹窗为浅色，不再使用深色 sheet）。
- `ink` `#1e221d`、`ink-muted` `#6b6e63`：正文与次级文字；`border` / `border-strong`：1px 发丝边与 hover 边。
- `brand` `#294a39`（墨绿）：唯一主强调色。主按钮、当前选择、active tab、主要链接式状态使用它；`on-brand` `#f7f6ef`。
- `charcoal` / `charcoal-raised` / `charcoal-hairline` / `bone` / `bone-muted`：220px 暖炭侧栏及其文字 / 边线。
- `success` `#2f6048`、`warn` `#8b5a22`、`error` `#a44635`、`idle` `#7e8075`：阶段 badge、草稿、风险与等待态；状态始终是「色 + 文字 + 小点」双编码。
- `sky` `#e2ece9`、`send-blue` `#3e7c7c`：次要信息；`clay` `#b36249`：少量暖色标识（选项色点等的降饱和参考）。
- 对象原始色只作为 6–8px 小圆点出现在下拉选项里（通用 `.cs-optionDot`）；不再有一排常驻胶囊，避免彩虹噪点。
- **禁止**第二套页面主题、在组件内重复 hex、用渐变替代层级、彩色大面积底或高饱和霓虹。

## 03 / Typography Rules

- **页面标题**：衬线展示字，`clamp(30px, 3vw, 38px)`、`font-weight: 400`、`line-height: 1.1`、`letter-spacing: -0.012em`。只在页头出现一次；对象名用「创作 / Bot / Skill」。标题下可有一行 13px 的短说明（说明这一页做什么，不写功能清单）。
- **分区标题**：如「创作记录」22px 衬线 400；卡片主名（Bot 名、Skill 名）22px 衬线 400；Skill 详情标题 30px 衬线 400；弹窗标题 26px 衬线 400；任务书标题 24–30px 衬线 400。衬线是气质，不是装饰：只在标题与对象名上使用。
- **正文 / 控件**：Inter / SF / PingFang 无衬线，14px 基准。composer 输入 16.5px / 1.75 行高；任务书正文 13.5px / 1.85；Skill 只读文件 12px 等宽 / 1.8（`ui-monospace, SFMono-Regular, Menlo`）。正文可读宽度约 60–78ch，不超长行。
- **标签**：v0.13.3 起 composer 不再有固定 Bot 字段，v0.18.0 起平台字段整体移除；需要确认时只通过主 Bot 的 `ask_user_question` 弹窗询问领域 Bot。其他表单标签 12px / 600 用 muted 色。标签用中文或产品术语（Bot），不把内部字段名暴露给用户。
- **元数据 / 附件**：11–12px muted；数字使用 tabular-nums；长文件名在 chip 内省略，完整名字与大小由 `title` / `aria-label` 提供。不要用 nowrap 截断任务书正文或 Skill 正文。
- 字重停在 400（衬线标题）、500–550（正文强调 / 按钮）、600（小标签 / badge），不回到 v0.4 的 330 纸片细字或 700 的沉重粗字。

## 04 / Component Stylings

### 图标与文字的使用边界（v0.13.8）

- **通用次级动作优先图标。** 下载（`download`）、预览文件（`eye`）、预览任务书（`book`）、添加附件（`paperclip`）、清空未发送草稿（`eraser`）、在 DSH 中打开（`external`）使用图标按钮或图标链接，不再在旁边重复文字。图标按钮必须用 `IconButton`（或带 `.cs-iconButton` / `.cs-artifactDownload` 的语义链接），保留 `aria-label` 与 `title`；图标本身 `aria-hidden`。
- **主操作与有歧义的动作保留文字。** 发送、开始创作、确认、取消、删除、返回对话、查看会话、工作台入口等继续显示文字；涉及确认、破坏性操作或含义不够通用的动作不做纯图标。状态词（已完成 / 待确认）、字段名、错误与必要空态说明保持可读文字，可配图标但不能只剩图标。
- **说明能省则省，省下来的信息交给 tooltip。** 删除「在本对话中直接查看」这类无决策价值的副标题；从执行会话目录自动整理交付文件只用 `.cs-artifactSource` 的 info 图标（`title` + `aria-label` / `role="img"`）说明，不铺一行文字。不要把图标当作猜测题：有 hover 提示、可访问名称，装饰性图标 `aria-hidden="true"`。

### 主 Bot 多对话与生命周期（v0.14.0）

- **顶栏入口**：`.cs-createHeading` 从左到右是衬线 `h1`「创作」、小号 `.cs-createScope`「主 Bot」与当前对话标题 `.cs-conversationCurrentTitle`（12px mute、单行省略、`title="当前对话：{title}"`；无当前对话时不渲染）。`.cs-createTopActions` 依次放「新对话」「对话」「工作台」「在 DSH 中打开」。「新对话」和「对话」都是重要入口，使用 `Button size="sm" variant="quiet"` + 图标 + 文字，不改成纯图标；「新对话」`plus`，在发送 / 上传 / 忙碌时禁用并显示「正在开启…」；「对话」使用 `folder` 图标，`aria-label="主 Bot 对话列表"`，打开 460px 的 `Drawer`（Radix Dialog）。对话 Drawer 与工作台 Drawer 互斥，打开一个会关掉另一个。
- **对话管理 Drawer**：`Drawer title="主 Bot 对话"`，`.cs-conversationPanelHead` 左侧 `SegmentedControl`（`ariaLabel="主 Bot 对话状态"`，`variant="tabs"`，`进行中 N` / `已归档 N`），右侧「新对话」次按钮；其下 `.cs-conversationHint` 简短说明新对话从干净上下文开始、原消息 / 任务 / 附件各自保留，可随时切回。列表 `.cs-conversationList` 的每一行是 `.cs-conversationRow`：左侧 `.cs-conversationOpen` 是整行的切换按钮（`.cs-conversationName` 13.5px / 600 单行省略，`.cs-conversationMeta` 11px mute 显示「当前对话 / 已开始 / 尚未发送」、进行中提示与相对时间），当前行加 `.cs-conversationRow--current` 与 `aria-current="true"`。右侧 `.cs-conversationRowActions` 是 28px 的 `IconButton`：重命名（`edit`）、归档（`archive`）或恢复（`refresh`）/ 删除（`trash`，`tone="danger"`）。每个 icon 按钮必须带含对话标题的 `aria-label` 与解释性 `title`；进度的文字状态不可只剩颜色。
- **重命名**：点重命名后该行原地变为 `.cs-conversationRename` 表单，`TextInput`（`.cs-conversationRenameInput`，`aria-label="对话标题"`，`maxLength=60`，autoFocus）保留「保存」「取消」文字按钮；空标题禁用保存，标题由 Host 压缩空白并最多 60 字。保存成功退出编辑；手动命名后消息不再覆盖标题。
- **禁用与解释**：归档按钮在对话有 `running` 任务或待确认事项时禁用，`title` 写明「这段对话还有进行中的任务或待确认事项，处理后再归档。」；当前对话 `chat.running` 时也禁用并解释。已归档行只提供「恢复」「删除」；有任务记录的对话删除按钮禁用，`title` 写明「这段对话已有任务记录，只能归档，不能删除。」空对话删除前打开 `ConfirmDialog`（标题「删除这段对话？」，正文写清删除雕龙阁对话记录、不删除 DSH 原生会话）。不要用纯图标替代确认 / 取消 / 删除文字。
- **空态**：进行中 / 已归档为空时用 `EmptyState inline`：「还没有主 Bot 对话」+「点「新对话」，或在输入框发送第一条消息开始。」；或「没有已归档的对话」+「归档的对话会出现在这里，可恢复或清理空草稿。」。空态不要放大插画或增加教程段落。
- **响应式**：<=760px `.cs-conversationCurrentTitle` 最大宽 160px，顶栏操作组换行；Drawer 宽度仍为 `min(460px, 100%)`（现有约束），`.cs-conversationRow` 保持标题可省略、行动作可达；重命名表单允许换行。所有新选择器只消费现有 `var(--cs-*)` / `color-mix` token，不新增全局颜色；`prefers-reduced-motion` 规则保持。当前证据为 v0.14.0 的 `v014-manifest.json`。

### Bot 表单与 Skill 库布局（v0.15.0）

- **Bot 编辑表单更紧凑。** 新建 / 编辑 Bot 的 Modal 仍 `wide`（840px），内部 `.cs-roleForm` 间距 8px；名称 + 简介保持双列；「设定」textarea 使用 `.cs-roleInstructions`，min-height 100px；执行设置改用两行 `.cs-roleFormGrid`（Agent + 模型服务 / 模型 + 推理等级），`.cs-roleAgentHint` 紧随第一行展示当前 Agent 的说明或环境错误，`.cs-roleFormNotes` 聚合模型目录提示与模型行为说明。每个字段的 label、aria-label、保存 payload 不变。
- **Agent 使用 DSH 的中文表达。** Host 把 built-in id 映射到 DSH 自己的中文名称与说明：标准模式、聊天模式、PTC 模式、极简模式、创造模式（`standard / chat / ptc / minimal / cordis`）；仅在 preset 未发布自定义 name 时本地化。默认选项为「默认 Agent · <中文名称>」，选中 / 默认 Agent 的中文说明展示在 `.cs-roleAgentHint`。自定义 preset / 自定义名称保留原文；原始 id 只用于后台存储和提交。
- **Skill 多选区限高滚动。** `.cs-roleForm .cs-skillPicker` 仍两列，但 `max-height: 164px` 独立滚动，卡片简化为单行说明（`.cs-roleForm .cs-skillPickDesc` line-clamp 1），保留名称、stable 版本、草稿标记与分类 / 文件数；`.cs-roleSkillCount` 显示「已选 N / 总数」。字段仍可通过键盘 Tab / Space 多选，`aria-label` 够用，不改上传 / 新建 / 发布。
- **Skill 库左侧独立滚动。** Skill 页保持「Skill 库 + 详情」双栏（256px + 详情），但左栏改为 `.cs-skillSidebar`：sticky、`max-height: min(760px, calc(100vh - 190px))`，头 `.cs-skillLibraryHead` 显示「Skill 库」和 `visible / total` 的 `.cs-skillLibraryCount`，工具区包含带搜索图标的 `TextInput type="search"` `.cs-skillSearchInput`（`aria-label="搜索 Skill"`，placeholder「搜索名称、说明或分类」）与 `.cs-skillCategoryFilter`（`Select`，`aria-label="按分类筛选 Skill"`：全部分类 + 当前分类）。搜索输入有值时显示 `.cs-skillSearchClear` 图标按钮（`aria-label="清空 Skill 搜索"`）。搜索忽略大小写，匹配 name / description / category / slug；分类与关键词可叠加。
- **保留上下文并给出空结果出口。** `.cs-skillList` 是 `.cs-skillSidebar` 内部的滚动列表，优先保留当前选中；当前选中不在筛选结果时自动显示首个匹配。分类消失时回到「全部分类」。无匹配时列表内 `.cs-skillListEmpty` 和右侧 `.cs-skillEmptyPane` 同时显示「没有匹配的 Skill」并提供文字按钮「清除筛选」。没有 Skill 时仍是原「还没有 Skill」空态。切换 / 搜索不改变 Skill 文件内容与只读预览。
- **响应式。** <=1120px 左栏 232px；<=860px 变单列：`.cs-skillSidebar` 取消 sticky/max-height，库工具栏保持可见，`.cs-skillList` 横向滚动（不挤压后续条目），详情文件树与预览仍单列；`.cs-roleForm .cs-skillPicker` 单列，max-height: 164px 保持。焦点环、`aria-label`、`prefers-reduced-motion` 约束保持。当前证据为 `v015-manifest.json`。

### Skill A/B 文件差异（v0.16.0）

- **入口与方向。** Skill 页 A/B 仍由 `wide` Modal（840px）承载，标题 `A/B · <Skill>`，保留「A 版本」「B 版本」选择。`A` 是基准，`B` 是候选，文件卡片用 `A → B` 明示方向；「新增 / 删除」只相对 B / A 各自独有，「修改」表示两侧路径相同但内容规范化后不同，「相同」表示规范化 CRLF 后一致。切换 A / B 即时重算差异、清空上次运行结果并回到首个有变化的文件；不调用模型、不写回 Skill。
- **双视图。** 版本选择下使用 kit `SegmentedControl`（`ariaLabel="A/B 视图"`、`variant="tabs"`，`.cs-abViewTabs` 收紧底部间距）提供「文件差异」与「运行对比」；默认「文件差异」。运行视图保持原任务 textarea（`aria-label="A/B 测试任务"`）、DSH 评审 Switch、评审标准输入、开始 / 重新对比与双候选 + 评审结果，不在文件视图挂载输入；切换视图保留本地输入与结果。文件视图 footer 主按钮是「去运行对比」（仅切页），运行视图才是提交型「开始对比 / 重新对比」。A、B 选到同一项时两个视图都显示「A、B 不能相同。」，运行按钮禁用。
- **文件级差异。** `src/client/skill-diff.ts` 是纯函数模块，`diffSkillFiles(A, B)` 以路径并集排序（`SKILL.md` 优先），返回每个文件的 `status: added | removed | modified | unchanged`、`addedLines`、`removedLines`、`lines` 以及全局计数；`src/client/pages-studio.tsx` 的 `SkillCompareModal` 在 `useMemo` 中计算。文件列表是 `.cs-skillDiffFiles`（`nav aria-label="A/B 差异文件列表"`），每行 `.cs-skillDiffFile` 是带 `aria-pressed` 的按钮，`aria-label` 为「查看差异 <path>（<状态>）」；`.cs-skillDiffGlyph` 的 `+` / `−` / `~` / `=` 和文字状态并用，状态色只作强化。默认选中第一个非 `unchanged` 文件；点击其它文件只切换右侧内容。列表头部 `.cs-skillDiffHead` 显示「文件差异」、`A → B`、`N 个文件有变化`（或「文件内容完全相同」）及 `+新增行 / −删除行` 汇总。
- **行级差异。** 修改文件和仅在单侧存在的文件都生成行级视图：旧 / 新行号列（A 行 / B 行）、变化列（`+` 新增 / `−` 删除 / 上下文留空）、内容列使用等宽字体、`white-space: pre` 横向滚动；新增 / 删除行有 `.cs-skillDiffRow--add` / `.cs-skillDiffRow--del` 浅色底和对应符号，纯颜色不是唯一线索，符号带 `.cs-srOnly` 文案。以 LCS 对齐，前后各保留 3 行上下文，折叠段为 `.cs-skillDiffRow--gap`（「⋯ 隐藏 N 行未变更内容」）；只有文件末尾换行不同时给 `.cs-skillDiffRow--note`。整体使用语义 `<table>`（`.cs-skillDiffTable`），`aria-label="<path> 文件差异"`，外层 `.cs-skillDiffScroll` 可聚焦（`role="region"`、`aria-label="<path> 文件差异内容"`）。超过 LCS 单元格阈值的大文件退化为方向正确的整块删除 + 新增，保持交互响应。没有文件时显示「没有可比较的文件」与「两个版本都没有可展示的文件。」；空文件显示「这个文件没有可展示的文本行。」。
- **布局与响应式。** `.cs-skillDiff` 是轻纸卡片，头部下 `.cs-skillDiffLayout` 为 196px 文件列表 + 右侧 `.cs-skillDiffPane`，高 336px；文件列表 / 表格区各自独立滚动，`.cs-skillDiffScroll` 的横向滚动不带动页面。`<=860px` 文件列为 168px、高 300px；`<=680px` 改为上下堆叠（文件按钮横向滚动）、高 430px。所有新样式只消费 `--cs-*` token 与 `color-mix`，不新增全局颜色；保留 `:focus-visible` 与 `prefers-reduced-motion`。当前证据为 `v016-manifest.json`。

### 执行中补充要求（v0.17.0，无新增视觉层）

- **无新增视觉组件。** 沿用 v0.16.0 的官方截图与全部 token / UI kit；不改客户端布局、样式或静态页面文案。当前视觉证据仍为 `v016-manifest.json`；真实窗口行为证据见 `v017-manifest.json`（官方 v0.17.0 包：执行中追加 / 完成态 2 张对话证据图，2453×850 / 2453×950；不改变视觉基线）。
- **同会话追加。** 任务书确认并已创建 `execution` job 后，用户在主 Bot 对话中补充要求，主 Bot 仍调用 `creator_studio_main_task_revise`。Host 在 `running` / `waiting` 时通过 DSH `steer` 把「[主 Bot 转达用户补充要求]」发入同一个 `executionSessionId` 的下一步边界：不修改 `creation.brief`，不新建 job 或 approval，不新开确认卡；返回 `target: 'execution'` 使工具回执 / 主 Bot 告诉用户无需重新确认。任务恢复 `running` 并重新 arm watcher。
- **边界。** 尚未执行仍按原逻辑修改任务书并令旧执行卡失效；`completed` / `failed` / `interrupted` 和无执行 job 的创作拒绝追加，不偷偷重开任务。主 Bot 只有原有 8 个主控工具，不增加「执行中修改」入口；主 Bot prompt 与 worker 事件文案明确引导用 task revise 追加，不调用 `creator_studio_main_task_start` 重新生成任务书。

### 文件预览弹窗动作对齐（v0.17.3）

- **底部动作是带文字按钮，不是图标按钮。** 图片 / Markdown / 文本预览弹窗 footer 的「下载文件」链接由共享 `ButtonLink` 渲染为 `.cs-btn.cs-artifactPreviewDownload`（次级按钮、`flex: 0 0 auto`），图标 15px、文字与图标间距 7px，与主按钮「关闭」同高（40px）、同圆角（10px），同排在 footer 右侧，间距沿用 `.cs-modalFoot` 的 8px。文字不再压在「关闭」上，窄窗口需要换行时整颗按钮换行而不是裁切。
- **只服务列表的小图标样式保持原样。** `.cs-artifactDownload` 仍是 30×30 的图标下载链接，只用于交付清单里的图片 / 文件行；带文字的预览 footer 禁止复用它。`v0173` 真实窗口截图 [v0173-artifact-preview-actions.png](docs/screenshots/v0173-artifact-preview-actions.png)（manifest [v0173-manifest.json](docs/screenshots/v0173-manifest.json)）记录修复后的图片预览弹窗。

### 绑定-only Skill 装配（v0.17.2，无新增视觉层）

- **内部 prompt 修复。** 任务书 / 执行会话只使用 Bot 实际绑定的 stable Skill（`role.skillIds`），移除无条件加入四个内置生成 Skill 的旧行为；未绑定的生成 Skill 不挂载、不写进已绑定列表、不出现在生成 Skill 提示或生成类系统提示中。生成 Skill 仍留在 Skill 库中供 Bot 编辑时显式绑定。无界面、token、布局或静态文案变更；`v016-manifest.json` 仍是视觉基线，`v017-manifest.json` 证据继续有效。

### 卸载数据库清理（v0.17.1，无新增视觉层）

- **内部生命周期修复。** 插件停用 / 热重载时通过 `ctx.effect` 清理关闭 Studio 的 SQLite 连接（`StudioEngine.close()`）；`StudioDatabase` 构造失败与 `StudioEngine.load` 失败时也关闭半开连接；`close()` 后拒绝新的 `snapshot` / `artifactFileInfo` / `dispatch`。无界面、token、布局或静态文案变更；`v016-manifest.json` 仍是视觉基线，`v017-manifest.json` 行为证据继续有效。

### 外壳与导航

- 220px 暖炭侧栏（`linear-gradient(180deg,#1f251f,#191e19)`），品牌圆形骨白 mark + 衬线「雕龙阁」，点击回 `创作` 入口。全局三个入口：创作、Bot、Skill（v0.18.0 删除平台）；v0.11.0 移除独立「主 Bot」一级入口与页面，v0.13.0 起待确认、任务、创作记录收进顶栏「工作台」按需 Drawer；主 Bot 总控卡与开始 / 继续对话按钮已移除，主区直接承载对话。当前页用 `.cs-navItem--active`（浅面提亮 + 内边）与 `aria-current="page"`。创作徽标聚合主 Bot 待确认授权卡和待确认任务书；待发布徽标只统计 Skill。待确认 / 待发布数字徽标只显示数字，含义由 `aria-label` 与 `title` 补足。「配置」页已移除，Bot 模型设置仍只在 Bot 编辑弹窗；v0.13.2 起主 Bot 模型位在 composer 底部 `.cs-modelPicker`，顶栏「模型」按钮与 `MainModelModal` 入口已移除（`MainModelModal` 仅保留给历史 MainPage）。
- 顶栏不放重复当前页的面包屑或常驻模型 pill；右侧保留带 `aria-label="刷新工作区"` 的浅纸方形刷新按钮；忙碌时显示「处理中…」。创作顶栏的「在 DSH 中打开」是 `external` 图标按钮（`aria-label="在 DSH 中打开"`，tooltip 说明打开主 Bot 的 DSH 原生视图），「工作台」保留文字与待确认数字徽标。`.cs-scroll` 是唯一主滚动区。
- 内容居中：普通管理页 `.cs-page` 最大 1180px，Bot 1120px；Bot 编辑弹窗 wide 840px。创作页 `.cs-createPage` 改为全宽全高：`.cs-shell.cs-shell--create .cs-scroll` 清掉内边距并设为 flex 列，页面填满 `.cs-main` 的可用高度，没有 `max-width`；任务面板、助手消息与 composer 同一 960px 居中内容轨道（`--cs-chat-rail`），左、右边缘对齐；内容区未触及 960px 上限时，composer 宽度同步扣除 2 × `--cs-chat-scrollbar`（15px）滚动槽，仍与 `.cs-mainChatLog` 的实际内容区同宽。全局侧栏 220px 不动。

### 创作主对话 composer 与附件

- **一屏一个主任务**：创作页默认只显示全宽 / 全高的主 Bot 对话与底部唯一 composer。`PageHeading` 说明句、右侧常驻「创作工作台」、顶部 `.cs-inlineNotice`、聊天气泡卡片与欢迎文案全部删除；待确认只在顶栏「工作台」按钮的计数徽标（`.cs-topCount` + aria-label）体现。只有用户点击「工作台 → 审阅任务书」或新任务书变为待确认时才显示 `.cs-briefReview`；审阅时顶部有「返回对话」与多任务书 Tab。旧版 `.cs-createModes`、主 Bot 总控卡、开始 / 继续对话按钮与第二个「生成任务书」提交路径均已删除。
- **按需工作台**：顶栏「工作台」打开右侧 `Drawer`（Radix Dialog 原语，`.cs-drawerBackdrop` dim + `.cs-drawer` 宽 460px，高 100%，Esc / 遮罩 / 关闭按钮关闭并把焦点归还原元素）。抽屉内顶部 SegmentedControl tabs 为「待确认 / 任务 / 创作记录」，仅在有内容时附带数量；打开时默认选择 待确认 > 任务 > 创作记录 中首个非空分区。审阅或复用动作会先关闭抽屉再回到主区。抽屉底 `.cs-workbenchMemory` 只保留长期记忆标题与 MemOS Viewer 外链，不再出现说明段落。抽屉不再常驻，因此创作页没有 `.cs-createRail`、`.cs-railNav` 或 292px 网格列。
- **主对话区**：`.cs-mainChat` 是填满 `.cs-createStage` 的 flex 列，没有卡片边框、背景或阴影；`.cs-mainChatLog` 占满剩余高度并独立滚动（`role="log"`、`scrollbar-gutter: stable both-edges`），`.cs-chatStream` 最大宽 960px 居中（与 composer 同一 `--cs-chat-rail`），消息间距 **28px**。v0.13.3 每条消息都有可见角色头：`.cs-chatMeta` 位于气泡上方，助手显示 26px 浅品牌圆底 sparkle 头像 +「主 Bot」，用户右对齐显示「你」；`article aria-label` 仍保留。助手回复不再是无边界文本：`.cs-chatMsg--assistant .cs-chatBubble` 为宽度 100% 的浅纸卡（padding 17px 20px 19px、发丝边、4px 16px 16px 16px 圆角、`--cs-shadow-soft`），用户消息 `.cs-chatMsg--user` 靠右、浅品牌底、16px 圆角气泡。连续多条助手回复各自有角色头和卡片，不能合并成一整块文本。`.cs-chatFiles` 保留消息附件名；「加载更早消息」是 `.cs-mainChatOlder`。新消息自动滚到底部；纯 reasoning / tool-call 与内部通知不展示成用户气泡。loading / unavailable / error 的无消息状态用 `.cs-mainChatLog--status`（透明、无边框、无阴影、无内边距）。
- **Markdown 呈现**：`src/client/markdown.ts` 把主 Bot 回复解析为 typed AST，`.cs-md` 用 React 语义元素渲染标题 h2–h6、段落、粗体 / 斜体 / 删除线、行内代码与链接、无序 / 有序 / 任务列表、引用、GFM 对齐表格、围栏代码块（语言标签 + 可横向滚动）与分隔线。段落和列表保留软换行（`white-space: pre-wrap`）；代码与表格只在自身容器内横向滚动。所有文本走 React 转义，原始 HTML 不注入；图片只渲染成链接，不自动请求远程资源；链接只允许显式 `http(s):` 与 `mailto:`，其他协议渲染为不可点击文本。Markdown 是文本呈现，不解析或执行 HTML / SVG。
- **唯一 composer**：`.cs-composer.cs-chatComposer` 是浮在页面上的浅纸输入面板（18px 圆角、发丝边、focus-within 墨绿柔光），宽 `calc(100% - 64px - 2 * var(--cs-chat-scrollbar))` 最大 960px（与任务面板、助手消息同一 `--cs-chat-rail`；`--cs-chat-scrollbar: 15px` 对应 `.cs-mainChatLog` 的左右对称滚动槽）、底部 20px。textarea `aria-label="给主 Bot 发消息"`，占位符只写「给主 Bot 发消息…」；空态 rows=5 / min-height 132px / 17px 且加 `.cs-chatComposer--start`，有历史时 rows=2 / min-height 58px。工具栏只保留回形针附件图标按钮（`.cs-attachBtn.cs-iconAction`，`aria-label="添加附件"`）、右侧 `.cs-modelPicker` 主 Bot 模型位、低权重橡皮清空图标按钮（`.cs-draftSave.cs-iconAction`，`aria-label="清空输入"`）与墨绿主按钮「发送」。**v0.13.3 移除 composer 中的 Bot / 平台固定选择器**（`Select` / `MultiSelect` 不再渲染）；发送 `main.chat` 只传用户原始输入与待用附件，不拼 `【本次指定】`。不渲染可见字段标签、附件说明或占位提示段落。`Enter` 发送，`Shift+Enter` 换行；输入法组合态（`isComposing` / keyCode 229）不发送。
- **主 Bot 模型位（v0.13.2）**：放在 `.cs-composerActions` 内，不在顶栏。触发器 `.cs-modelTrigger` 为 400 字重、36px 高的安静文字按钮：`sparkle` 图标（保存中换 `Spinner`）+ 当前模型名 / 「跟随 DSH 默认模型」+ 可选的推理等级 + `.cs-modelChevron`；`aria-label="主 Bot 模型：…"`、`aria-haspopup="menu"`、`aria-expanded`、`aria-controls`、`aria-busy`；无主会话时也可点，首条消息前就能保存模型。菜单 `.cs-modelMenu` 在 `.cs-modelPicker` 内向上展开（`bottom: calc(100% + 8px)`，右对齐、8px 间距，宽度 `min(320px, calc(100vw - 48px))`、最大高度 `min(420px, calc(100vh - 132px))`、纸底发丝边与柔阴影，`role="menu"`）；根 pane 是两行「模型 / 推理等级」下钻（各带当前值与右 chevron），子 pane 顶部有 28px 返回按钮与标题。模型选项按服务分组（`.cs-modelGroup` / `.cs-modelGroupLabel`），当前勾选用 `.cs-modelOptionCheck` 墨绿 check；`role="menuitemradio"` + `aria-checked`；另有「跟随 DSH 默认模型」「模型默认推理等级」、加载 / 失败 / 空目录提示与「重试」按钮。不使用大号 Button 或 Modal；菜单任何尺寸下不覆盖触发器，不溢出视口。
- **主 Bot 模型位交互**：打开即读取 `model.catalog`；选择行即调用 `main.model.save`，成功后关闭，失败保持打开并恢复可操作（错误由既有动作提示承载）；保存中按钮禁用并显示 spinner；Esc 在子 pane 回到根、根级关闭并把焦点还给 `.cs-modelTrigger`；外部 `mousedown` / `touchstart` 关闭；`ArrowUp` / `ArrowDown` 在菜单可用项间循环。首条消息前保存模型时，当前对话的 `sessionId` 允许为空占位，不创建 DSH 会话、不调用 `selectModel`；首次发送才创建会话并沿用该模型。`MainModelModal` 只供历史 MainPage 使用，不重新接回创作页。
- **按需选择弹窗（v0.13.3）**：当主 Bot 需要用户确认领域 Bot、任务归属或其他选择时，使用 DSH 原生 `ask_user_question` 工具；不是每条消息都问。雕龙阁主 slot 读取 `ctx.uiSession.pendingInteractions` 中主 Bot 会话的待回答 `PendingQuestion`，以 `Modal` 弹窗「主 Bot 想确认一下」呈现，不依赖原生 main 视图内的 `conversation.composer`。弹窗内 `.cs-askList` / `.cs-askItem` 列问题与类型（单选 / 可多选），`.cs-askOptions` 的选项为 `role="radio"` / `role="checkbox"` + `aria-checked` 的 `.cs-askOption` 行，带 `.cs-askCheck` 勾选标记、说明与「其他回答」；`Modal` 提供焦点圈定、关闭与 Esc，关闭或「跳过」会提交空答案，不让工具调用悬挂。提交调用 `PendingQuestion.answer({ answers })` 回传结构化答案；loading 时禁用并显示「正在提交…」，连接中 / 失败有可读反馈与重试。没有待回答问题时该弹窗不渲染；`plan-review` 等其他 pending interaction 不冒用这个通用弹窗。
- **主对话任务与交付（v0.13.4；v0.13.8 图标减法）**：主 Bot 对话流末尾渲染 `.cs-taskPanel`（与助手消息同宽，最大 960px；`.cs-taskPanelHead` / `.cs-taskPanelHeading` / `.cs-taskPanelIcon` / `.cs-taskPanelTitle`），标题旁不再显示副标题。每个任务一张 `.cs-taskCard`（`Card` 纸面），`.cs-taskTop` / `.cs-taskIdentity` / `.cs-taskTitleBlock` / `.cs-taskTitle` / `.cs-taskMeta` / `.cs-taskDot` 显示 Bot 名称、平台与时间，右侧 `Badge` 为阶段；`.cs-taskActions` 的 `book` 图标按钮（`.cs-taskPreviewAction`，`aria-label="预览任务书：{title}"`、tooltip「预览任务书」）打开只读任务书 `Modal`（`.cs-briefPreview` / `.cs-briefPreviewMeta`，正文使用安全 `Markdown`），待确认任务 footer 提供「去确认任务书」进入既有确认闸门。完成任务的交付物区域用 `.cs-deliverables` / `.cs-deliverablesHead` / `.cs-deliverablesTitle` / `.cs-deliverablesCount`；图片网格 `.cs-artifactImages` / `.cs-artifactImage` / `.cs-artifactThumb` / `.cs-artifactImageMeta` / `.cs-artifactImageName`，图片下载是 `.cs-artifactDownload` 图标链接；文档列表 `.cs-artifactFiles` / `.cs-artifactFile` / `.cs-artifactFileIcon` / `.cs-artifactFileText` / `.cs-artifactFileName` / `.cs-artifactFileMeta` / `.cs-artifactFileActions`，文档预览用 `.cs-artifactAction` 的 `eye` 图标按钮，下载用 `.cs-artifactDownload` 的 `download` 图标链接。预览弹窗 `.cs-artifactPreview` / `.cs-artifactPreviewBody` / `.cs-artifactPreviewLoading` / `.cs-artifactPreviewImage` / `.cs-artifactMarkdown` / `.cs-artifactText` / `.cs-artifactPreviewEmpty`。空清单用 `.cs-artifactEmpty`；自动整理来源用 `.cs-artifactSource` 的 info 图标（`title` + `aria-label` / `role="img"`），不再显示整句。未完成任务不展示半成品。超过三张任务卡先折叠，「全部任务」/「收起任务」在原位展开，不把产物入口藏进工作台。
- **空态**：无可显示消息且没有任务卡、也不是加载 / 错误时不渲染 `.cs-mainChatLog`，也不再显示 `.cs-mainChatWelcome` 或任何欢迎句；`.cs-mainChat--empty` 在剩余高度中垂直居中唯一 composer（padding 12px 0 44px），让输入框成为首屏唯一主体。没有 header 卡、提示卡或装饰性 contour。
- **附件**：回形针按钮达到 8 个上限后禁用并 tooltip；隐藏的 `<input type="file" multiple aria-label="上传图片或文件">`；上传时 spinner 与「正在添加附件…」。`.cs-attachmentList` / `.cs-attachmentChip`（纸底、10px 圆角、名称 / 大小、移除 `aria-label="移除附件 {name}"`）位于 textarea 下方；错误用 `.cs-uploadError`（`role="alert"`）。在 composer 粘贴含图片 / 文件的剪贴板内容（`files` 或 file `items`）会拦截默认粘贴并走同一 `uploadFiles` 上传 / 校验 / 上限 / 错误反馈链路；无文件的纯文本粘贴不拦截。附件随 `main.chat` 进入会话后仍作为待用附件；待确认卡只读 `.cs-briefFiles`（`aria-label="本次附件"`）。composer 下不铺 Bot 简介、Skill chips、空创作记录区或教程段落。
- **响应式**：<=1040px 会话与 composer 水平内边距收窄到 24px；<=860px 创作壳仍为全高 flex（侧栏变横向顶栏），`.cs-mainChat` 保持 `min-height:0`；<=760px 顶栏换行、log 与 composer 左右 16px、用户消息最大宽 88%、审阅主区 16px 内边距、抽屉 `min(440px,100%)`。所有新动画在 `prefers-reduced-motion` 下禁用。
### 待确认任务书与创作记录

- 生成中若有 `.cs-waitingStrip`，仅一条纸底提示「{Bot}」正在生成任务书 + 查看会话，宽与 composer 对齐；不抢待确认主任务。审阅视图内多个任务书用 `.cs-briefTabs` 胶囊切换。
- 顶栏「工作台」的待确认分区（`.cs-workbenchPane`）直接显示：`decisionNote`（`Notice`）、复用 `MainApprovalList` 的主 Bot 授权卡（拒绝 / 确认执行 / 确认发布，busy 锁与失败提示不变）、`.cs-briefQueue` 的待确认任务书（标题 / Bot / 时间 + 「审阅任务书」）；没有待确认时用 `EmptyState`「没有等待你确认的卡片」。抽屉不再放 SectionHeader 标题与重复计数，由 tab 与 `.cs-briefQueueHead` 承担。
- 工作台「任务」分区复用 `MainJobList`（状态 Badge、摘要、错误、A/B details、workerSessionId 的「打开工作会话」）；无任务时 `EmptyState`「还没有任务」。`MainJobList` 在 460px 抽屉内保持可读、操作可达。
- 工作台「创作记录」分区直接显示 `.cs-recordFilters`（`当前 / 已归档 / 全部` + 数字，`role="group" aria-label="筛选创作记录"`，`aria-pressed`，默认当前，不再重复 `SectionHeader` 标题）与 `.cs-sessionList`；空态保留在抽屉内。无记录时仍可打开工作台并从 tabs 进入。从记录行点「审阅任务书」切到主区聚焦审阅；点「复用为对话输入」关闭抽屉、载入 composer 并聚焦。
- `.cs-briefReview` 是浅纸主卡（16px 圆角、墨绿 24% 混色发丝边、低阴影），审阅时主区 `.cs-briefArea--full` 最大宽 1100px 居中，`.cs-createStage--review` 独立滚动；不再保留右侧栏。顶部 `.cs-briefTop` 一行（`待确认` Badge、Bot 头像 / 名称），任务书标题用衬线 24–30px 透明底 + 下划线，正文 `.cs-briefEditor` 为纸底内嵌 12px 圆角、13.5px / 1.85 可独立滚动。`.cs-briefIdea` 可折叠「原始想法」，`.cs-briefFiles` 只读附件。
- 卡底 `.cs-briefFoot` 带顶部分隔线：左侧 `.cs-briefHint`「只有点击「开始创作」才会启动执行会话。」，右侧两个动作：`让 Agent 修改`（次按钮）与 `开始创作`（墨绿主按钮）。确认才启动执行会话；没有全局模型门禁，Bot 未配置模型时跟 DSH 默认，缺少模型或会话服务时由启动失败 toast 显式报错。
- `.cs-sessionList` 是一个浅纸圆角 14px 容器；每行 `.cs-sessionRow` 为头像 + 标题 / 阶段 badge / 元数据（Bot、附件回形针计数、相对时间）+ 操作组。在 460px 抽屉内 `.cs-sessionRow` 允许换行，`.cs-sessionActions` 独占一行并左对齐；标题 14px / 560，元数据 11.5px muted，分隔符由 CSS 生成不进入可读文本，hover 行底变浅暖纸。
- 行动作按状态出现并有明确主次：待确认给墨绿实心「审阅任务书」；生成中给「查看会话」；已执行给墨绿实心「打开执行会话」（归档时为描边次按钮）+ 低权重静默「任务书会话」。生命周期 icon（30px 小方按钮，muted，hover 才提亮）都有 `aria-label`（含任务标题）与 `title`：进行中「标记完成」，已完成「重新打开」，未归档「归档」「复用为对话输入」，已归档「恢复」「复用为对话输入」「删除记录」。危险删除只在已归档记录终点。
- 空筛选只用一句短状态（`.cs-recordEmpty`）：如「没有已归档的创作。」；当前为空但有归档时提示可恢复。删除前 `ConfirmDialog` 确认，文案写清只删本地记录、不删 DSH 会话。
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

### 格式 Skill（v0.18.0 取代平台）

- v0.18.0 起没有平台页、平台卡、平台编辑弹窗或平台色胶囊；原三个平台预设（小红书图文 / X thread / B 站视频策划）转为 Skill 库「格式」分类的 3 个可选 Skill（「小红书图文格式」「X thread 格式」「B 站视频策划」），默认不绑给任何 Bot。
- 需要某种交付格式时，在 Bot 编辑弹窗的 Skill 多选区勾选对应格式 Skill。它和普通 Skill 共用详情、版本、A/B、发布、回滚与删除保护；任务书 / 执行 prompt 不再有平台上下文段。Skill 库搜索、分类筛选应能查到这三个「格式」Skill。

### 弹窗、反馈与空态

- 统一使用 `core.Modal` / `ConfirmDialog`（v0.10.0 起分别由 Radix Dialog / AlertDialog 提供，保留 `role="dialog"`、`aria-modal`、关闭按钮、Esc / 点击背景关闭，焦点圈定与焦点归还交给 Radix）。v0.6 所有弹窗都是**浅纸**：`.cs-modal` 用 `surface`；16px 圆角；大阴影；遮罩 `rgba(19,24,19,.46)` + 6px blur；标题衬线 26px；`cs-modalBody` 是唯一滚动区，footer 固定且带顶部发丝线；宽度 560 / wide 840（<=860px 100%）；<=620px 外距 12px、圆角 14px、body / footer 内边距缩为 16–18px。v0.13.3 的 `MainQuestionDialog` 是页面专属组合，直接复用 `Modal`、`Button`、`TextInput`、`Notice`、`InlineError` 与 `.cs-ask*` 布局类，不添加第二套弹窗；v0.13.4 的任务书与交付文件预览同样复用 `Modal`（wide 840px）与 `Markdown`，不添加第二套弹窗。
- `.cs-input` / `.cs-textarea` / `.cs-select` 统一 42px 高（输入框）、10px 圆角、纸底、1px 发丝边、墨绿 focus 环；tag / badge 是 999px 胶囊；只有 chip / 状态 / 分段选择用全圆，卡片 / 按钮 / 输入不混圆角家族。
- 按钮四级：主按钮 `.cs-btn--primary`（墨绿实心 + 轻影）、次按钮 `.cs-btn`（浅纸 + 发丝边）、静默 `.cs-btn--subtle` / `.cs-draftSave`（透明边 + muted）、危险 `.cs-btn--danger`（错误色描边，hover 浅红纸底）。最小 40px（sm 34px，session action 32px / icon 30px 等紧凑区）；hover 抬升最多 1px；`prefers-reduced-motion` 把动效降到 0.01ms。
- 空态 `.cs-empty`：虚线发丝框 + 浅纸底 + 44px 圆角 12px 图标方块 + 衬线 21px 标题；只出现真正无对象时，不显示假卡片或占位条文。加载态保留 spinner + 短句 + 重试；错误 toast 仍是深墨胶囊，`role="alert"` / `role="status"` 不省略。
- 仅图标按钮必须有 `aria-label` 与 `title`；checkbox 保持原生语义，Switch 自 v0.10.0 起由 Radix Switch 提供并保留 `role="switch"` / `aria-checked`；`Select` 暂保留原生。阶段、草稿、等待态以文字 + 色彩双编码；错误不静默重置输入。

## 04.5 / UI Kit 组件复用接口

- **唯一组件源**是 `src/client/ui-kit.tsx` 的 `createUiKit(React)`；`src/client/core.tsx` 通过 `createCore(React)` 把它展开到 `core`，页面工厂继续从 `core` 解构控件。组件目录、props、用法与扩展检查清单见 [docs/COMPONENTS.md](docs/COMPONENTS.md)。
- 原子控件已固化为语义 API：`Button`（`primary` / `secondary` / `quiet` / `danger` × `md` / `sm`，`loading` 自动禁用 + spinner）、`IconButton`（必填 `label`，`tone="danger"` 用于删除）、`Field` / `FieldGroup` / `TextInput` / `TextArea` / `Select` / `FileInput`、`SegmentedControl`（`pill` 视图切换 / `compact` 带计数筛选 / `tabs` 任务书切换）、`Card`（`.cs-surface` 纸面基元）、`Notice` / `InlineError` / `InlineLoading` / `EmptyState` / `SectionHeader` / `Spinner`、`Modal`（Radix Dialog）/ `ConfirmDialog`（Radix AlertDialog），以及自 v0.6 延续的 `Icon` / `Badge` / `Chip` / `ChannelChip` / `RoleAvatar` / `Switch`（Radix Switch）/ `PageHeading` 与 v0.13.1 的 `MultiSelect`。`Select` 暂留原生 `<select>`，不创建第二套 dropdown；v0.13.3 起创作 composer 不渲染 `Select` / `MultiSelect`（组件仍保留给其他页面与 kit 测试）。`MainQuestionDialog` 是创作页专属组合，不是通用 kit 原子。
- 页面不得再手写 `.cs-btn*`、`.cs-iconButton*`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-createMode*`、`.cs-recordFilter*`、`.cs-briefTab*`、`.cs-inlineNotice`、`.cs-empty*`、`.cs-formGrid`；`test/ui-kit-contract.test.ts` 会扫描 `pages-create.tsx` / `pages-studio.tsx` 拒绝回退。允许保留的页面专属组合只有 Skill 列表项、文件树按钮、上传选择卡、Skill 多选 checkbox、A/B 结果面板、应用外壳导航 / 品牌 / toast 等壳层元素。
- 上下文修饰类（如 `.cs-sessionIconBtn`、`.cs-roleEdit`、`.cs-quietBtn`、`.cs-composerSend`、`.cs-attachBtn`）只调局部尺寸 / 排布，不改变 token、颜色与圆角；新增语义变体必须先改 `ui-kit.tsx`、测试与 [docs/COMPONENTS.md](docs/COMPONENTS.md)，再同步本文件与 design-contract。
- `Card` 的 `.cs-surface` 基元 = 暖纸底 `--cs-surface` + 发丝边 + 14px 圆角 + `--cs-shadow-soft`；具体卡片类（`.cs-roleCard` / `.cs-skillCard` / `.cs-briefReview` / `.cs-sessionList` / `.cs-card`）继续定义各自的间距与布局。图标危险态 `.cs-iconButton--danger` 只在 hover 时换成错误色描边 / 浅红纸底，与 `.cs-btn--danger` 同一语气。
- 扩展流程：优先加组件变体而非复制页面类；补 `test/client-ui-kit.test.tsx` 分支测试与静态契约；更新 COMPONENTS / DESIGN；真实窗口重拍受影响页面；`pnpm verify` 全绿。

## 05 / Layout Principles

- 220px 侧栏 + 居中主区：普通管理页 `max-width: 1180px`，Bot 1120px；创作页 `max-width: none`，以 `.cs-shell.cs-shell--create` 全高 flex 工作区占满剩余空间，`.cs-createTop` 高约 58px，`.cs-createStage` 承载会话或审阅。`.cs-scroll` 水平内边距 40px（创作页除外），顶栏 46px 起，普通 `.cs-page` 底部 24px。内容起始节奏：页头 margin-bottom 28px，标题与副说明间距 9px。
- 创作页单列全高：`.cs-shell--create .cs-scroll` → `.cs-createPage`（flex 列、`min-height:0`）→ `.cs-createTop`（左侧衬线「创作」+ 小号「主 Bot」，右侧「工作台 / 模型 / 在 DSH 中打开」）→ `.cs-createStage`（`flex:1; min-height:0`）→ 默认 `.cs-mainChat`（flex 列：可滚动 `.cs-mainChatLog` + 底部 composer）或审阅时的 `.cs-briefArea--full`。工作台只在点「工作台」后以 portal Drawer 覆盖右侧，不挤压或替换会话列。没有全局模型提示条，也不把记录列表常驻在 composer 下方；正文阅读宽度由统一的 960px 居中会话轨控制（`.cs-chatStream`、助手消息 `.cs-chatMsg--assistant`、`.cs-taskPanel`、`.cs-waitingStrip`、`.cs-chatComposer` 都使用 `var(--cs-chat-rail)`，v0.13.6 起任务面板不再比 composer 窄 140px；`.cs-mainChatLog` 使用 `scrollbar-gutter: stable both-edges`，避免滚动条只占右侧导致会话流整列左偏）。v0.13.7 补齐窄窗口：当会话流未触及 960px 上限时，both-edges 的 2×15px 滚动槽仍会令任务卡比 composer 每侧窄 15px；现新增 `--cs-chat-scrollbar: 15px`，`.cs-chatComposer` / `.cs-waitingStrip` 用 `calc(100% - 左右留白 - 2 * var(--cs-chat-scrollbar))` 与滚动内容区同宽，状态日志的左右 padding 也增加同一滚动槽补偿（<=1040px / <=760px 的 24px / 16px 留白同样适用）。v0.13.4 的「任务与交付」任务卡位于 `.cs-chatStream` 内、最后一条回复之后，与助手消息同宽（最大 960px），在会话内随消息滚动；它不是新 composer，也不是常驻 rail。
- 管理页：Bot 两列纸卡；Skill `256px + 详情`（<=1120px 232px）。网格在 860px 以下变单列；Skill 列表在窄屏变横向可滑行，详情与文件预览上下堆叠。
- 留白为节奏服务，不为空而空：正文 / 表单行宽 60–78ch；区块间距 14–36px；卡片内 16–28px；页面最大宽度与内容类型匹配。不要把每个对象都塞进同一张卡或堆叠多个同级 Primary 按钮。
- 响应式断点：1120px（Skill 侧栏变窄）、1040px（创作页会话 / composer 左右内边距 24px，顶栏 24px）、860px（全局侧栏变横向顶栏；创作壳保持全高；页面与网格单列；composer 底栏允许换行；弹窗 wide 100%；Skill 选择器 / 上传选择 / 表单变单列）、620px（内边距与 footer 进一步收窄；记录筛查换行；任务书 footer 列排；保存 / 生成按钮可扩展）。所有 `@media (max-width: ...)` 规则在 `styles.ts` 的 v0.6 / v0.13 层中与 DESIGN 同步。

## 06 / Depth & Elevation

- 关闭「零阴影平面」时代：浅纸卡（composer、任务书、Bot 卡、Skill 详情、记录列表）用低阴影 `--cs-shadow-soft`（0 1px 2px + 0 16px 36px -28px），hover 才略微增强；不堆叠大投影。
- 弹窗用 `--cs-shadow`（0 28px 64px -24px + 低层 2px 8px）；toast 用深墨胶囊；遮罩为暖墨 46% + blur 6px。阴影只用来表示「离开画布」，不用于装饰每条线。
- 圆角家族：输入 / 按钮 10px（小按钮 9px）、卡片 14px、大卡 / 弹窗 16px、小内嵌区 8–12px、状态 / 选择 chip 999px；同一元素不同时混用方角与胶囊。1px 发丝边与背景明度仍负责主要层级。

## 07 / Do's and Don'ts

### Do

- 先给用户一个明确的下一步：在唯一 composer 写想法 → 发送给主 Bot → 主 Bot 按需用 `ask_user_question` 确认领域 Bot 并派发任务书 → 待确认任务书 → 开始创作 → 原生执行会话；执行后用记录行的「标记完成 / 重新打开 / 归档」管理。创作页在主 Bot 对话、待确认与审阅间用侧栏切换，**一屏一个主任务**；多任务方案只作讨论稿，不要擅自加第二个常驻任务栏。
- 把真实写入路径讲清楚：任务书与 Agent 新建 / 迭代的 Skill 由原生会话中的工具保存；上传的 Skill 经 Host 统一校验后直接可用；Studio 只展示真实保存结果。
- 让不可用状态可理解：模型目录不可用 / 模型未提供推理等级 / 无 Agent bridge / 无 attachments 服务 / 绑定 Bot / 同版本 / 最后一个 Bot / 附件超限 / 校验失败都解释原因并提供出路；disabled 状态在视觉上明确降权。Bot 未配置模型不是错误态，而是「跟随 DSH 默认模型」。
- 用短中文、具体动词、真实对象名。说明只出现在能帮助决策的位置：页头一行、字段标签、占位符、tooltip、`aria-label`、错误与确认 hint。内容（简介、上下文、任务书、Skill 原文）优先于装饰。
- 有通用图标的次级动作优先图标按钮（图标 + `title` + `aria-label`），不重复「预览 / 下载 / 附件 / 清空」等文字；冗余说明句删掉或收进 tooltip。主操作、确认动作与状态词保留文字，详见 04「图标与文字的使用边界」。
- 统一复用 token 与组件：优先使用 [docs/COMPONENTS.md](docs/COMPONENTS.md) 里的 `Button` / `IconButton` / `Field` / `TextInput` / `Select` / `MultiSelect` / `Card` / `SegmentedControl` / `Notice` / `EmptyState` / `Modal` / `ConfirmDialog` 等 kit 组件；只有布局和领域组合才写 `.cs-composer*`、`.cs-brief*`、`.cs-session*`、`.cs-role*`、`.cs-skill*`、`*` 这类场景类。新增样式先改本文件与 design-contract，再改代码。
- 每次页面 / 样式 / 文案改动后：`pnpm design:check`、`pnpm verify`，然后在真实 DSH Desktop 窗口重拍、逐张人工复核、写入当前 manifest 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。

### Don't

- 不要恢复旧版内容库、创作流、审稿、人工确认、导出 ZIP、素材库或独立媒体库；v0.8.0 的媒体生成只通过四个内置生成 Skill 与 DSH 原生媒体工具完成，产物保存在会话 `outputs/`，不进入 Studio 导航 / 数据页面，当前只保留会话启动器 + 管理 + 创作入口状态。
- 不要在 UI 里给 Skill 名称 / 正文编辑表单，也不要在任务书会话外启动执行会话。
- 不要把附件或生命周期状态扩展成稿件存储 / 素材库 / 审批流；删除创作记录不删除 DSH 会话或附件存储。
- 不要用静默回退的离线模板 / 一次性 LLM 冒充 Agent；不要篡改真实工具保存结果；无 DSH `attachments` 时不要伪造附件成功。
- 不要新增第二套页面主题、重复 hex、随机混用圆角 / 描边家族、彩虹底、渐变球、玻璃拟态或大面积高饱和色；不要用隐藏标签代替清晰：v0.13.3 起 composer 不恢复平台字段或固定 Bot 字段，选择必须通过 `ask_user_question` 弹窗的明确问题与选项出现。
- 不要把设计规范、字段解释或操作教程铺到正常界面上；同一信息不要用页头 eyebrow + 卡片说明 + 提示条 + 脚注重复四次。
- 不要恢复旧版本列表、平台 revision / 时间、Skill 分类与绑定 Bot chips、常驻禁用发布 / 回滚、空创作记录区或空态长说明。
- 不要把 jsdom、尺寸检查或旧截图当成真实窗口验收；不能用非对应页面的截图冒充当前版本的证据。

## 08 / Responsive Behavior

- `>1120px`：220px 全局导航侧栏 + 主区；普通管理页 1180px、Bot 1120px；创作页为全宽全高会话工作区，会话流 / 任务面板 / 助手消息 / composer 统一 960px 居中内容轨道，内容左右留 32px；按需工作台是覆盖在右侧的 460px 抽屉；Skill 库 256px + 详情（v0.15.0 起独立滚动，含搜索与分类筛选）；Skill A/B Modal 的文件差异为 196px 文件列表 + 行级 diff 两栏（v0.16.0）；Bot 2 列；记录行动作右对齐。
- `<=1120px`：Skill 布局 232px + 详情，间距 16px；其余内容宽随窗口收窄（普通页 `.cs-scroll` 仍留 40px 内边距）；`<=1040px` 创作页会话流 / composer / 审阅区水平内边距收至 24px，顶栏同时收窄。
- `<=860px`：`.cs-shell` 纵向堆叠；侧栏变横向暖炭顶栏（品牌文字隐藏，导航横滑，数字徽标隐藏但 `aria-label` 保留）；顶栏刷新按钮仍在右；普通页 `.cs-scroll` 内边距 0 17px 44px；创作页 `.cs-shell--create` 保持 100% 高度、主区 `flex:1; min-height:0`，顶栏换行、标题 32px；Bot / Skill 网格单列；Skill 库变单列且工具栏保留、列表横向滚动；Bot 表单双列改单列且 Skill 多选区限高滚动；composer 工具栏折行（操作可右对齐）；记录行与动作组左对齐换行；弹窗 `wide` 100%，Skill 选择器 / 上传选择 / 表单单列。
- `<=620px`：弹窗 backdrop 12px、modal 圆角 14px、body / footer 内边距 16–18px；任务书 footer 列排、任务书按钮伸展；清空输入 / 发送保持主次并可伸展；Bot 卡内边距收窄；记录元数据分隔点隐藏。`<=760px` 创作页顶栏换行、log / composer 左右 16px、用户气泡最大宽 88%、审阅区 16px、抽屉 `min(440px,100%)`。
- 当前真实窗口环境（v0.16.0 官方包）：**DSH Desktop 0.3.0-rc.4 / macOS / 浅色 / 简体中文 / 1920×975 点窗口（CUA 2873×1459；三张主窗口截图裁剪左侧 DSH 外部侧栏后 2453×1459）**；当前真实窗口证据见 `v016-manifest.json`（官方 v0.16.0 包，official 字段与截图哈希已回填）。v0.17.0 另在 `v017-manifest.json` 记录官方 v0.17.0 包真实窗口的执行中追加 / 完成态行为证据（2 张对话截图，2453×850 / 2453×950；不替换视觉基线）。v0.15.0 的 `v015-manifest.json`（Bot 表单 / Skill 库与 790×332 原生菜单辅助图）、v0.14.0 的 `v014-manifest.json`（1512×874 点窗口 2193×1557）与 v0.13.8 的 `v0138-manifest.json`（图标减法）、v0.13.7 / v0.13.6 / v0.13.4 的官方或候选证据保留为历史基线。深色、英文 UI 未手测时写入「尚未验证」。

## 09 / Agent Prompt Guide

- 开始 UI 工作前先读本文件、[docs/COMPONENTS.md](docs/COMPONENTS.md)、[docs/UX-REVIEW.md](docs/UX-REVIEW.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)，再看 `src/client/ui-kit.tsx`、`core.tsx`、`pages-create.tsx`、`pages-studio.tsx` 与 `styles.ts`。原子控件从 kit 解构，不绕开 v0.6 层重复定义。
- 运行时 token 只在 `.cs-shell` 顶部；`--cs-font-display` 用于衬线标题，`--cs-font-ui` 用于正文；v0.6 全站覆盖层在 `styles.ts` 末尾 `/* v0.6 — warm paper & moss ink */`，带 `.cs-shell` 前缀确保覆盖历史规则，旧层暂留作回滚信息、不再新增。
- 新 UI 必须同时有空态、加载态、错误态、禁用态、键盘 focus 与 `aria-label` / `title`；修改交互同步 jsdom 测试与真实 DSH 窗口截图。不要把「写了 CSS」当完成。
- Agent 写回工具：`creator_studio_brief_save` / `creator_studio_skill_save` / `creator_studio_execution_complete`；媒体生成走四个 `creator_studio_*_generate` 工具（产物在会话 `outputs/`）；手动上传走 `skill.upload` → `prepareUploadedSkillFolder`；所有 Studio 状态只经 `StudioEngine.dispatch`。
- 任何「页面完成」结论必须引用 UI-ACCEPTANCE 中的截图、manifest 哈希与逐页判定。v0.5.0 tag 的 `v05-create.png` 内容误拍已在 UX-REVIEW 记录；`v06-*` / `v08-*` 保留为历史基线；v0.9.x 的 Bot / Skill / 创作 / 平台基线由 `v09-manifest.json` 登记，v0.10.x 的主 Bot / 交互修复历史证据由 `v010-manifest.json` 登记；v0.11.0 合并后的创作页历史态由 `v011-manifest.json` 登记；v0.12.0 的唯一主 Bot 对话历史态由 `v012-manifest.json` 登记；v0.12.1 的空态修正历史态由 `v0121-manifest.json` 登记；v0.13.0 的全高会话、Markdown 与按需工作台由 `v013-manifest.json` 登记；v0.13.1 的 Enter 发送、平台下拉与粘贴附件历史态由 `v0131-manifest.json` 登记；v0.13.2 的 composer 模型位、模型 / 推理等级下钻与官方包真实发送证据由 `v0132-manifest.json` 登记；v0.13.3 的消息角色卡与按需选择弹窗由 `v0133-manifest.json` 登记；v0.13.4 的主对话任务书预览、交付文件清单、图片 / Markdown 预览与下载由 `v0134-manifest.json` 登记；v0.18.1 移除平台后的当前页面证据（三项导航、Skill 库 13 / 13 含三个格式 Skill、Bot 编辑 6 / 13 格式 Skill 未绑定）由 `v0181-manifest.json` 登记（4 张 2193×1557）。

### 快速令牌

- 画布 `var(--cs-bg)`、暖纸卡 `var(--cs-surface)`、内嵌底 `var(--cs-surface2)`、正文 `var(--cs-text)`、次级 `var(--cs-muted)`、发丝边 `var(--cs-border)`、主强调 `var(--cs-brand)`。
- 语义色：`var(--cs-success)`、`var(--cs-warn)`、`var(--cs-error)`、`var(--cs-blue)`、`var(--cs-accent)`。
- 主按钮 `.cs-btn--primary`；静默 `.cs-btn--subtle` / `.cs-draftSave`；icon 按钮 `.cs-iconBtn` / `.cs-iconButton`；状态 `.cs-chip`、`.cs-badge`；输入 `.cs-input` / `.cs-textarea` / `.cs-select`；弹窗 `.cs-modal`（浅纸）。
- 关键布局类：`.cs-createPage`、`.cs-createTop`、`.cs-createStage`、`.cs-createStage--review`、`.cs-mainChat`、`.cs-mainChat--empty`、`.cs-mainChatLog`、`.cs-mainChatLog--status`、`.cs-chatStream`、`.cs-chatMsg`、`.cs-chatMeta`、`.cs-chatAvatar`、`.cs-chatAuthor`、`.cs-chatBubble`、`.cs-chatFiles`、`.cs-askList`、`.cs-askItem`、`.cs-askMeta`、`.cs-askHeader`、`.cs-askMode`、`.cs-askQuestion`、`.cs-askOptions`、`.cs-askOption`、`.cs-askCheck`、`.cs-askOptionText`、`.cs-askOptionLabel`、`.cs-askOptionDesc`、`.cs-askCustomLabel`、`.cs-taskPanel`、`.cs-taskPanelHead`、`.cs-taskPanelHeading`、`.cs-taskPanelIcon`、`.cs-taskPanelTitle`、`.cs-taskPanelHint`、`.cs-taskList`、`.cs-taskCard`、`.cs-taskTop`、`.cs-taskIdentity`、`.cs-taskTitleBlock`、`.cs-taskTitle`、`.cs-taskMeta`、`.cs-taskDot`、`.cs-taskActions`、`.cs-taskWaitingText`、`.cs-deliverables`、`.cs-deliverablesHead`、`.cs-deliverablesTitle`、`.cs-deliverablesCount`、`.cs-artifactImages`、`.cs-artifactImage`、`.cs-artifactThumb`、`.cs-artifactImageMeta`、`.cs-artifactImageName`、`.cs-artifactFiles`、`.cs-artifactFile`、`.cs-artifactFileIcon`、`.cs-artifactFileText`、`.cs-artifactFileName`、`.cs-artifactFileMeta`、`.cs-artifactFileActions`、`.cs-artifactDownload`、`.cs-artifactEmpty`、`.cs-artifactSource`、`.cs-briefPreview`、`.cs-briefPreviewMeta`、`.cs-artifactPreview`、`.cs-artifactPreviewBody`、`.cs-artifactPreviewLoading`、`.cs-artifactPreviewImage`、`.cs-artifactMarkdown`、`.cs-artifactText`、`.cs-artifactPreviewEmpty`、`.cs-chatComposer`、`.cs-chatComposer--start`、`.cs-drawerBackdrop`、`.cs-drawer`、`.cs-drawerHead`、`.cs-drawerBody`、`.cs-drawerFoot`、`.cs-workbenchPane`、`.cs-workbenchMemory`、`.cs-topCount`、`.cs-md`、`.cs-mdCode`、`.cs-mdTableWrap`、`.cs-mdTask`、`.cs-mdLinkText`、`.cs-briefReview`、`.cs-briefTop`、`.cs-briefQueue`、`.cs-briefFiles`、`.cs-briefHint`、`.cs-skillLayout`、`.cs-roleGrid`、`.cs-roleModel`、`.cs-composerBar`、`.cs-multiSelect`、`.cs-multiSelectButton`、`.cs-multiSelectMenu`、`.cs-multiSelectOption`、`.cs-attachmentChip`、`.cs-uploadError`、`.cs-sessionRow`、`.cs-skillFolder`、`.cs-skillTree`、`.cs-skillFileButton`、`.cs-skillFilePane`、`.cs-briefFiles`；响应式规则与这组类名一同维护。v0.11 / v0.12 的 `.cs-createWorkspace`、`.cs-createRail`、`.cs-railNavItem`、`.cs-mainChatHead`、`.cs-mainChatWelcome`、`.cs-composerNote`、`.cs-composerLabel` 不再出现在当前页面，不得作为布局依赖恢复。v0.13.3 起 `.cs-composerSelect` 与创作 composer 里的 `MultiSelect` 不再渲染，不得恢复为固定 Bot 选择器；平台选择器已随 v0.18.0 移除。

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

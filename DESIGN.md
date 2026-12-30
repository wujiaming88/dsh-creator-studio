---
version: 0.27.0
name: creator-studio-design-paper-moss
description: "雕龙阁（Creator Studio）v0.27.29 的视觉规范：暖纸与墨绿。v0.19.0 起采用 Bot 直聊，v0.22.0 把它重排为安静的创作页——顶栏品牌浅底「创作」眉题胶囊 + 24px 展示字体标题 H1 与「新对话 / 任务 / 对话 / 在 DSH 中打开」，标题下的浅底边框上下文条包含工作位置、必选原生 Bot 选择器、会话模型 / Skill 摘要（远端另有 Preset），附件、清空、发送收进精简 composer，首条消息后 Bot 与模型锁定；对话 Drawer 管理进行中 / 已归档、inline 重命名、归档 / 恢复 / 删除确认与 MemOS Viewer 外链；顶栏「任务」入口（显示状态与交付数）打开右侧「任务与交付」Drawer，提供任务书预览 / 审阅并开始、执行中 / 已完成状态与可展开的交付文件，主对话不再常驻任务条；助手正文直接排在纸面，每条助手输出消息独立显示头像与身份。没有旧主 Bot 模型位、工作台 Drawer、审批卡或平台对象。视觉 token 与共享 UI kit 沿用暖纸 / 墨绿系统（220px 暖炭侧栏、衬线标题、10px 控件圆角、单一墨绿强调、Radix Dialog / AlertDialog / Switch / Drawer、原生 Select、可访问性与 reduced-motion）。v0.20.0 增加会话模型 / 推理等级菜单，v0.21.0 精简旧内置并补入 xhs-deep-read 与 Agent Harness研究员 Bot；v0.22.0 只重排创作页，不改数据库、动作、工具或模型注入；v0.22.1 给创作消息日志加上 `overflow-x: hidden`，作为内容水平溢出的防溢出加固。v0.23.0 把常驻任务条移入顶栏入口 + 任务与交付 Drawer，不改数据库、动作、工具或模型注入；v0.24.0 彻底移除「B 站视频策划」与「审稿红线」两个旧内置 Skill（seed 与旧 v5 库清理），页面布局与视觉不变；规范以 src/client/styles.ts 的运行时 token 为准；v0.25.0 首次引入本地 / 远端独立入口与远端运行环境；v0.26.0 改为统一外壳（侧栏 创作 / Bot / Skill / 远端），删除顶部切换条与独立远端页面，创作页上下文条加入工作位置弹层（此计算机 / SSH / 管理远端），远端配置页负责 SSH 自动发现、手动主机、引导连接 / 初始化 / 更新与远端 Bot 副本，远端创作复用共享 CreateWorkspace 与同一套视觉，本地 / 远端仍保持独立数据、草稿、busy 与错误边界。v0.26.1 修复远端升级兼容：旧 hostHash 固定项在显式全新准备成功后清理，既有环境启动健康核验后释放，连接继续固定部署身份，并补充 NOT_PREPARED / HOST_IDENTITY 错误文案；页面结构、布局与视觉 token 不变。v0.27.0 重做创作页空态：加入开始创作 Hero、Bot 选择卡与已选 Bot 摘要，空态由 Bot 选择引导，减少重复提示，页面结构与视觉 token 其余不变。规范以 src/client/styles.ts 的运行时 token 为准；真实窗口验收证据见 docs/UI-ACCEPTANCE.md。"
reference: "internal v0.6 redesign after the v0.5 UX/UI review (docs/UX-REVIEW.md, historical only); v0.6.1 component hardening (docs/COMPONENTS.md); v0.6.2 task-brief prompt refinement; v0.7.0 native DSH Skill mounting; v0.8.0 task-brief Markdown, completion tool and built-in generation Skills; v0.9.0 per-Bot model and reasoning settings; v0.10.0–v0.18.x main Bot / workbench / platform history (retired, not current); v0.19.0 Bot direct chat with one conversation ↔ one Bot, same-session brief and execution, full conversation lifecycle, fresh-only SQLite v4; v0.19.1 built-in Xiaohongshu publish-compliance Skill added to seed and existing v4 databases; v0.20.0 composer Bot model / Skill context strip with per-conversation model and reasoning override, SQLite v5 with v4→v5 additive migration; v0.21.0 retires seven built-in method/format Skills and seeds xhs-deep-read plus the Agent Harness researcher Bot; v0.22.0 quiet create page rewrite with a conversation-led H1, header context bar, unboxed assistant messages, docked task strip and compact composer; v0.22.1 clips horizontal overflow in the create chat log"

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
    padding: "16px 20px 14px"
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

# 雕龙阁 Design System · v0.29.7（暖纸与墨绿 · 页头操作去重与就近放置）

> **v0.29.7：页头操作去重。** 远端配置页页头去掉「刷新状态」「添加主机」两个文字按钮：刷新统一使用壳层顶栏刷新图标，配置页在 `refreshToken` 变化时静默重载 Bot 快照 / 模型 / 运行时数据；手动添加入口在有已保存主机时移到左侧主机栏标题右侧的 `+` `IconButton`，无主机时仅保留右侧空卡的「手动添加主机」主按钮，SSH 发现行保留逐条 `+`；左侧主机栏头部新增 `.cs-remotePaneHeadActions` 分组。无新颜色 token；真实窗口截图待补。
>
> **v0.29.6：折叠导航提供可读提示。** 侧栏收起为图标轨道后，四个导航按钮用共享 `Tooltip`（`side='right'`、`align='center'`、250ms）在悬停 / 聚焦时显示入口名称；有待处理数量时显示「Skill · 2 项待发布」/「创作 · 1 项待确认」。移除导航按钮的原生 `title`，避免不显示 / 延迟不一致和双提示；`aria-label`（含数量）继续保留。沿用 v0.29.5 的壳内 `.cs-tooltipHost` 深墨浮层，无新 token；真实窗口截图待补。
>
> **v0.29.5：提示浮层继承主题 token，不再透明叠加。** `Tooltip` / `InfoTip` 之前用 Radix Portal 直接挂到 `document.body`，脱离了 `.cs-shell` 的 CSS 变量作用域，`background: var(--cs-ink)` 与 `color: var(--cs-ink-bone)` 失效，在浅色内容上呈现透明底并与下层文字 / 按钮叠加。现在两者都渲染一个壳内 `.cs-tooltipHost` 固定图层并把 Portal 挂进去，继承 `--cs-*` token，得到不透明的深墨底与浅纸色文字、阴影和箭头；无新颜色 token；真实窗口截图待补。
>
> **v0.29.4：提示体系与后台刷新降噪。** 建立按重要性（quiet / inline / strong）与类型（neutral / info / success / warning / error）划分的提示规范；`Notice` 统一支持 `tone` + `prominence` 与读屏语气，新增可复用 `Toast`；后台刷新从 composer 上方横幅降为标题旁 quiet 状态「正在后台刷新…」，不打断输入。新增 `.cs-inlineNotice--quiet` / `--strong`、tone 变体和 `.cs-toastBody` / toast tone 样式；无新颜色 token；真实窗口截图待补。
>
> **v0.29.3：主导航可收起为图标轨道。** 桌面侧栏在 220px 展开与 68px 图标轨道之间切换，品牌行右侧提供「收起」切换按钮；收起后只显示品牌标、导航图标与计数徽标，导航项保留 `aria-label` / `title`；宽度偏好保存在浏览器，≤860px 仍为顶部横向导航并隐藏切换按钮。新增 `.cs-sidebarHead` / `.cs-sidebarToggle` / `.cs-sidebarToggleLabel` 与 `.cs-sidebar--collapsed` 局部样式及 `sidebarCollapse` / `sidebarExpand` 图标；复用暖炭侧栏与 ink token，无新颜色 token；真实窗口截图待补。
>
> **v0.29.2：悬停提示不遮挡关键信息。** `Tooltip` / `InfoTip` 支持 `heading` / `align` / `delayDuration`；远端配置页「运行中任务」不再把整个状态胶囊做成悬浮触发器，改为紧邻的 20px `InfoTip` 按钮，说明在右侧与触发项顶部对齐并分为标题与正文，不遮挡主机标题与徽标。新增 `.cs-tooltipTitle` / `.cs-tooltipText` 与 `.cs-remoteWorkStatus` 局部样式，无新颜色 token；真实窗口截图待补。
>
> **v0.29.1：远端创作页先展示、后台刷新。** 打开远端工作区时先显示上次确认的浏览器 / Host 快照并在后台刷新；没有任何缓存时显示带主机信息的工作区骨架（上下文胶囊、消息、composer 占位），不再整屏旋转器。复用既有暖纸墨绿 token 与卡片 / 胶囊体系，新增 `.cs-remoteSkeleton*` 局部骨架类，无新颜色 token；真实窗口截图待补。
>
> **v0.29.0：控件优先、图标承载信息。** 新增本地 Lucide 图标注册表（`src/client/icons.ts`，页面禁止手绘 SVG）与 `Tabs` / `TabPanel` / `Tooltip` / `InfoTip` / `Stat` 组件，`Badge` / `Chip` 支持 `icon`。远端配置页改为 Radix `Tabs` + 图标胶囊 + `Stat` 概览 + `InfoTip` 说明；Bot / Skill / 创作页与工作位置说明同步改为图标胶囊 / 提示。新增 `.cs-tooltip*` / `.cs-stat*` / `.cs-tabs*` 局部样式；无新颜色 token、字体或阴影体系。真实窗口截图待补。
>
> **v0.28.6：缩短托管远端建连耗时。** 无界面样式 / 组件 API 变更；优化本地 Host 的 SSH 服务信息读取与首次令牌复用。
>
> **v0.28.5：ACP 会话支持媒体生成工具。** 无界面样式 / 组件 API 变更；远端 Codex / Claude Code 会话的 Studio MCP Server 补齐 4 个媒体生成工具。
>
> **v0.28.4：执行运行时卡片展示默认配置。** Codex / Claude Code 卡片新增默认模型、默认推理强度、默认权限模式摘要（最大权限显示 `agent-full-access` / `bypassPermissions`）；复用既有卡片与字体 / 颜色 token，新增 `.cs-remoteRuntimeConfig` 局部布局类，无新 token。
>
> **v0.28.3：停止 ACP 会话时清理待确认权限。** 无界面样式 / 组件 API 变更；修复停止后仍被视为活跃任务的问题。
>
> **v0.28.2：Codex / Claude Code 默认最大权限。** 新建对话的 Codex 默认 `agent-full-access`、Claude Code 默认 `bypassPermissions`（不可用时回退原安全默认）；无界面样式 / 组件 API 变更。
>
> **v0.28.1：远端执行运行时准备改为后台流程。** 确认弹窗点击「准备运行时」后立即关闭；执行运行时 tab 以非模态 `Notice` 显示「正在准备… / 已准备 / 失败原因」，不再阻断页面或阻止切换侧栏页面；完成后自动刷新运行时列表。复用既有 Button / Badge / Notice / Modal 与 `.cs-remote*` 样式，无新 token 或组件 API 变更；真实窗口截图待补。
>
> **v0.28.0：远端 ACP 执行运行时（Codex / Claude Code）。** 远端创作页上下文条新增会话级「运行时」胶囊（开始后锁定）与 ACP 模型 / 推理选择器；远端配置页新增「执行运行时」tab，展示 DSH / Codex / Claude Code 状态、CLI / 适配器版本、模型数与显式确认准备按钮；复用既有 Select、Button、Badge、Notice、Modal 与 `.cs-remote*` 样式，新增 `.cs-remoteRuntimeList` / `.cs-remoteRuntimeCard` / `.cs-remoteRuntimeHead` / `.cs-remoteRuntimeName` / `.cs-remoteRuntimeSelect` 局部布局类，无新 token。真实窗口截图待补，当前视觉证据沿用 v0.27.3。
>
> **v0.27.29：上下文胶囊独占整行，完整显示文字。** `.cs-createHeading` 改为 `display: contents`，标题行与顶部操作同排（`order:1` / `order:2`），胶囊条 `order:3; flex:1 0 100%` 独占标题下方整行；移除 `>=1800px` 强制单行，五个胶囊按内容宽度完整显示、不压缩截断，空间足够时自然单行、较窄窗口自然换行。复用既有胶囊样式与 token，无新 token / 组件 / 样式。本版未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3，修复后的真实窗口视觉验收待补。
>
> **v0.27.28：远端更新改为后台进度。** 确认更新后弹窗立即关闭，复用初始化 `.cs-remotePreparePanel` 展示「正在更新远端运行时 / 远端运行时更新完成 / 远端运行时更新失败」、6 步进度、后台提示、失败重试与关闭；面板显示期间不叠加独立 `view.message`。复用既有 Button / Notice / Badge / Spinner 与暖纸墨绿 token，无新 token / 组件 / 样式。本版未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3，修复后的真实窗口视觉验收待补。
>
> **v0.27.27：远端更新提示去重与未知状态处理。** 更新延期时只保留一条状态说明，不再叠加顶部 actionNotice；状态未知且用户确认无运行中任务时，提供次级「忽略未知状态更新」按钮与强确认弹窗（说明可能中断仍在进行的任务、不会自动重放）。复用既有 Button / Notice / ConfirmDialog 与暖纸墨绿 token，无新 token / 组件 / 样式。本版未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3，修复后的真实窗口视觉验收待补。
>
> **v0.27.26：宽屏上下文胶囊保持单行。** 收紧 `.cs-createContext` gap 至 6px、直接子项左右内边距至 9px；`>=1800px` 视口强制胶囊条单行（空间不足时 flex 收缩并按既有规则省略长值），较窄窗口仍自然换行。复用既有 token / 组件，不新增字体、颜色或控件；本版未在真实 DSH 窗口重新截图，当前视觉证据沿用 v0.27.3，修复后的真实窗口视觉验收待补。
>
> **v0.27.25：无新增视觉样式。** 附件改为流式上传（单文件 200 MB）、交付文件改为流式下载（单文件 2 GB）；只调整传输路径与上限，复用既有附件 chip / 错误提示 / 下载按钮与暖纸墨绿 token，不新增 token、组件或样式。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收沿用既有证据；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](docs/screenshots/v0273-manifest.json)。
>
> **v0.27.24：会话顶部轻量胶囊条（方案 A）。** 移除 `.cs-createContext` 的外框、底色、内边距与直接子项竖线；5 个上下文项改为 32px 高、999px 圆角的浅底胶囊，桌面 gap 8px / 窄屏 6px，窄屏自然换行。每个胶囊由图标 + 10.5px muted 小标签 + 13px / 600 值组成：工作位置在触发器内显示小标签，Bot / 模型 / Skill / Preset 在标签前补图标（模型触发器内 sparkle 在上下文条隐藏，保存 Spinner 保留）。复用既有暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.23：远端待发送队列图标化。** `.cs-remoteQueueDock` 的整队清空、逐条立即追加与移除全部改为 28px `IconButton`（垃圾桶 / 箭头 / 关闭图标），通过 `aria-label` 与 `title` 提供悬停提示；IconButton 新增 `loading` 状态（Spinner 替换图标、禁用、`aria-busy`）。队列 Dock 内边距缩为 8px 10px，标题 12px、计数胶囊 10.5px，头部与列表用细线分隔，列表项去掉嵌套卡片与圆角边框，改为 6px 纵向内边距 + 发丝分隔线；窄屏操作保持右侧图标组，不再换行占满整行。复用既有暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.22：消息 Markdown 渲染优化。** 消息正文支持安全 http(s) 图片（独立图片为 `.cs-mdFigure` + caption，内联图片为 `.cs-mdImageWrap`；懒加载、`no-referrer`、可点击打开原图）、裸 URL 与尖括号自动链接、助手图片附件预览（`.cs-chatImage`，仅安全 URL）；正文 15px / 1.8 行高，段落间距 12px，h2 24px + 细分隔线、h3 20px、h4 17px，列表 / 引用 / 表格 / 代码块 / 链接均有更清晰的间距、底色与悬停反馈。原始 HTML 仍只作文本，`javascript:` / `data:` / 相对图片不加载。复用既有暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.21：任务与交付抽屉交付区填充。** 交付文件展开时，`.cs-taskCard--deliverablesOpen` 让 `.cs-taskPanel` / `.cs-taskList` / `.cs-taskCard` / `.cs-deliverables` 以 `flex: 1 1 auto; min-height: 0` 填满 Drawer 剩余高度；`.cs-deliverablesBody` 取消固定 `max-height`，由 `flex: 1 1 auto` 在可用高度内滚动，避免 300px 限高留下大段空白。交付折叠时保持默认收起，不影响任务头部；复用既有暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.20：远端技术信息悬浮卡片。** 远端配置页不再渲染折叠的「技术信息」块；主机名右侧改为 24px info 图标按钮（`.cs-remoteTechInfoButton`），悬浮、聚焦或点击显示 `.cs-remoteTechInfoCard` 浮层卡片（浅纸底、发丝边、柔阴影、顶部箭头、`role="dialog"`）。卡片头部为 11.5px muted 标题 + 关闭图标；内容用等宽值双列 `<dl>` 展示运行时版本、协议、Node、DSH、部署身份、主机摘要、启动标识、主机 ID、接入方式、SSH 别名 / 地址 / 身份文件、远端目录与绑定部署；移动端单列。复用既有 IconButton / Icon 与暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.19：会话顶部层级优化。** 标题提升为 24px 展示字体（移动端 20px），「创作」眉题为品牌浅底胶囊；上下文条改为浅底边框容器与竖线分组，标签 11px、值 13.5px 半粗，模型推理等级为品牌浅底胶囊；任务状态改为按阶段 tone 着色的胶囊；顶部操作与标题行对齐。复用既有控件与暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.18：助手输出消息独立展示。** 移除 `.cs-chatMsg--continued` 与负 margin；每条助手消息各自渲染 `.cs-chatMeta`（sparkle 头像 + Bot 名）并使用正常 24px 间距。复用既有消息样式与暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.17：任务与交付抽屉布局优化。** 抽屉内任务卡去外框，头部为「当前任务」+ 阶段徽标 + 任务书 / 审阅操作，任务标题在下一行以展示字体显示；远端「放弃本次创作」与终止 / 外部任务提示固定在 Drawer footer，无内容时不渲染空 footer。复用既有 Drawer / Badge / Button / Icon / Notice 与暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.16：远端配置页改为双栏与标签工作区。** 左侧 `.cs-remoteHostsPane` 主机栏（已保存主机 + SSH 发现），右侧 `.cs-remoteMain` 当前主机工作区；就绪后以 `.cs-remoteTabs` / `.cs-remoteTab` 在「模型 / Bot 副本」间切换，减少纵向堆叠与滚动；窄屏 ≤900px 单列。复用既有 Button / IconButton / Badge / Icon / Spinner / Notice / InlineError / EmptyState 与暖纸墨绿 token，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.15：新增远端环境准备进度面板。** 远端配置页以非模态 `.cs-remotePreparePanel` 展示标题 / 状态徽标、进度条、完成计数与 6 步列表（待处理 / 进行中 / 已完成 / 已跳过 / 失败及详情），支持重试与关闭；复用既有 Button / Badge / Icon / Spinner / Notice / InlineError、暖纸墨绿 token 与圆角体系，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.14：无新增视觉样式。** 立即追加后尚未被当前步骤领取的消息复用既有用户气泡与附件展示，显示在聊天流末尾；持久消息到达后去重。未新增 token / 组件 / 样式；真实窗口视觉验收仍待补，当前其余视觉证据沿用 v0.27.3 截图。
>
> **v0.27.13：新增远端待发送队列 Dock 布局。** composer 上方以 `.cs-remoteQueueDock` 逐条展示待发送消息文本与附件摘要，提供「立即追加」「移除」与整队「清空队列」；复用既有 Button / IconButton / Icon、暖纸墨绿 token 与圆角体系，不新增 token、字体或阴影。本版未在真实 DSH 窗口重载 / 截图，真实窗口视觉验收待补；其余当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.12：无可见视觉变化。** 远端会话首屏只读取最近 5 条消息、更早历史按需分页，Host 只读校验复用已确认快照以缩短「正在读取对话…」等待；加载态沿用既有样式，不新增 token、组件或样式，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.11：无可见视觉变化。** 远端切换侧栏页面时保留已加载聊天窗口；初始历史未返回前显示既有「正在读取对话…」加载态，确认历史为空后才显示空会话 `Notice`。不新增 token、组件或样式，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.10：无新增视觉样式。** 远端自动重连 / 断开且已有缓存快照时，保留上次确认的工作区与已加载消息，在 composer 上方用既有 `Notice` 内联提示「正在连接远端… 已显示上次确认的内容。」；断开时提供既有 `Button` 的「重新连接」入口。需要用户处理的状态仍走全屏门禁；不新增 token、组件或样式，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.9：无可见视觉变化。** 重新进入远端工作区时复用 Host runtime 快照预填 store，首帧直接渲染工作区，不再每次出现全屏「正在读取远端工作区」；不新增 token、组件或样式，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.8：远端 composer 感知会话状态，操作入口对齐 DSH 原生 composer。** 空闲且无队列时只保留发送；轮次运行且草稿为空时，主操作变为 40px 圆形实心停止按钮（方形图标）；运行且已有草稿时，停止为发送旁的紧凑圆形图标；权威队列非空时显示带数量徽标的队列圆形图标。复用既有品牌墨绿 / 纸面 / 发丝边 token 与 IconButton / Button / ConfirmDialog，不新增 token、字体或阴影体系。当前视觉证据沿用 v0.27.3 截图，本版未在真实 DSH 窗口重载截图。
>
> **v0.27.7：新增远端自动连接中门禁状态与暂停 / 恢复文案，沿用既有 Spinner / Button / Notice 与暖纸墨绿 token。** 连接中显示「正在连接远端…」或「网络暂时不可用，正在自动重试（n/3）…」；3 次失败后显示「…自动连接已暂停；网络恢复后会自动继续。」；鉴权 / 版本 / 待更新优先「前往远端配置」。不新增 token、组件或样式。当前视觉证据沿用 v0.27.3 截图，本版未在真实 DSH 窗口重载截图。
>
> **v0.27.6：新增远端观察重连提示态，沿用既有 Notice / Button 与暖纸墨绿 token。** 重连中显示 info「远端观察暂时中断，正在自动重新连接…」，断开后显示 warning +「重新连接」按钮；不新增 token、组件或样式。当前视觉证据沿用 v0.27.3 截图，本版未在真实 DSH 窗口重载截图。
>
> **v0.27.5：无可见视觉变化。** 仅修复远端实时观察自动重连与断流恢复；不新增 token、组件或样式，断流提示文案与错误状态沿用既有组件，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.4：无可见视觉变化。** 仅修复冷历史会话阻塞远端升级的运行时判定与本地升级预检；不新增 token、组件或样式，当前视觉证据沿用 v0.27.3 截图。
>
> **v0.27.3：远端模型配置完善。** 「远端模型」卡片显示模型服务 / 模型 / 凭据概览、服务卡与模型标签、默认模型可用性与原因，并可从已配置模型显式设为默认；同步弹窗使用宽弹窗、本机服务选择卡、同步预览、远端覆盖 / 新增提示与凭据同步开关。仅新增 `.cs-remoteModel*` 布局类，全部消费既有暖纸墨绿 token；不新增全局颜色、阴影或字体 token，不改变数据模型 / 动作 / 工具 / 远端协议语义。
>
> **v0.26.0：统一外壳与工作位置。** 侧栏只有一组导航：**创作 / Bot / Skill / 远端**。顶部「本地创作 / 远端创作」横条与独立远端页面已删除；远端创作复用共享 `CreateWorkspace`，不再有第二套页头、消息流、composer、任务交付或预览样式。创作页上下文条最左是紧凑的「工作位置」弹层（此计算机 / SSH / 管理远端…），样式参考 DSH 原生工作位置菜单：浅纸底、12px 圆角、发丝边、低阴影、宿主墨绿选中态；可保存 / 发现多台主机，但同一时间只有一个活跃远端。远端配置页是正常 `.cs-page`，用 `PageHeading` / `Card` / `Field` / `Select` / `Button` / `Notice` / `Badge` / `EmptyState` / `ConfirmDialog` / `Modal` 组合；暖纸墨绿 token 只从 `src/client/styles.ts` 与 kit 消费，不能新建远端专用颜色或复制原子类。

> **数据与边界。** 本地与远端仍是独立 API、store、列表、草稿、busy 与错误边界；每个对话固定在其工作位置 / 后端，不迁移、不同步、不自动回退。切换远端主机只断开旧主机的本地观察，不取消远端任务；旧主机对话保留在原主机，切回并重新连接后可继续查看。工作位置弹层和侧栏在本地库出错时仍可用；远端故障不阻挡本地。未知结果保留原输入与 operationId，不自动重发；权威 `abandonedAt` 之后允许归档已放弃对话，`requestedAt` 未结算时仍阻止。远端准备 / 启动 / 更新 / 移除等有影响操作都需显式确认；配置页默认折叠部署 ID、哈希与版本信息。

> **Bot 直聊与安静创作页（v0.19–v0.25 延续）。** 一个对话固定一个 Bot；聊天、任务书确认、执行与继续修改都在同一条 DSH 原生会话。v0.22.0 的标题层级、上下文条、去卡片化消息与精简 composer，v0.23.0 的顶栏「任务」入口 + 「任务与交付」Drawer，v0.24.0 的旧内置 Skill 移除全部保留；v0.25.0 的远端独立入口已由本版统一外壳替代。

> **v0.19.0–v0.21.0 的 Bot 直聊布局（历史）。** 一个对话固定一个 Bot；唯一 composer 在创作页里，Bot 选择器在 composer 内且首条消息后锁定；聊天、任务书、确认后的执行与继续修改都在同一条 DSH 原生会话里。v0.20.0 在 composer 增加上下文条：选中 Bot 后显示当前有效模型 / 推理等级与绑定 Skill；首条消息前可通过模型菜单选择模型与推理等级，首条消息后锁定。设计重心是：顶栏「创作 · Bot」+ 当前对话、composer（含模型 / Skill 上下文条）、任务卡 / 任务书审阅、交付文件预览，以及对话 Drawer 的完整生命周期。v0.21.0 的内置调整只改 Seed / 旧库补齐与默认绑定：Bot 页会出现第 5 个内置 Bot「Agent Harness研究员」，Skill 库会出现第 8 个内置 Skill「链接深读 · 小红书图文」，页面布局与视觉 token 不变。
>
> **没有**旧主 Bot 模型位 / 主 Bot 对话、没有「工作台」Drawer、没有主 Bot 授权卡 / 审批卡 / 任务 job、没有平台页或平台选择器。旧版设计段落只在本文末尾的「历史记录（≤v0.18）」里作为存档，已不再指导实现。
>
> **v0.21.0 的内置 Skill / Bot 精简与补入已于 2026-12-26 在官方 v0.21.0 包完成真实窗口只读验收。** 5 张 2193×1557 截图（Skill 库 8 / 8 选中链接深读、Bot 列表 5 个、领域 Bot 编辑 已选 1 / 8、Agent Harness 编辑 已选 3 / 8 及滚动视图）与逐图哈希见 [v0210-manifest.json](docs/screenshots/v0210-manifest.json)；逐页判定与未验证边界见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 的 v0.21.0 段。v0.20.0 的 composer 影响页验收记录（[v0200-manifest.json](docs/screenshots/v0200-manifest.json)）、[v0191-manifest.json](docs/screenshots/v0191-manifest.json)（Skill 库 14 / 14 与新内置审稿 Skill）及 [v0190-manifest.json](docs/screenshots/v0190-manifest.json) 保留为历史记录。旧 v0.18.1 及更早截图与 manifest 同为历史记录。

## 01 / Visual Theme & Atmosphere

雕龙阁是 DeepSeek Harness 里的本地创作入口，不是内容生产流水线。视觉语言仍是 **暖纸与墨绿**：保留 **暖炭** 侧栏与 **骨白** 纸面，主色是低饱和墨绿（moss）；页面标题使用衬线字（Iowan Old Style / Songti SC / STSong），正文和控件使用现代无衬线。浅纸卡片、轻发丝边、低阴影与克制的圆角。

四个气质关键词：**安静、清晰、有编辑感、有准备**。界面只承担三类工作：

1. **创作（Bot 直聊 + 工作位置）**：全宽全高的当前对话；顶部是当前对话 / 任务书标题和「工作位置 / Bot / 模型 / Skill / 远端 Preset」上下文条，中段是直接排在暖纸上的语义 Markdown 消息，底部只有唯一 composer；任务书、审阅与交付都在同一个对话里，通过顶栏「任务」入口打开右侧「任务与交付」Drawer。工作位置弹层可在「此计算机」与已保存 SSH 主机之间切换，不迁移已有对话。
2. **管理 Bot**：Bot 是协同创作的领域助手（领域简介 / 设定 / 绑定 Skill / Agent preset / 可选模型与推理等级）。至少保留一个 Bot；仍被对话引用的 Bot 不能删除。
3. **管理 Skill**：Skill 是可复用的 Agent Skills 标准文件夹；只读查看、对比、发布、回滚、删除与 A/B；写入只来自 Agent 对话或上传。

不要恢复旧内容库 / 审稿 / 导出 / 平台 / 主 Bot 仪表盘。美感来自比例、字体、留白、统一几何与颜色克制。

## 02 / Color Palette & Roles

全部运行时 token 只定义在 `src/client/styles.ts` 顶部 `.cs-shell`。页面与弹窗只消费 `var(--cs-*)` 或 `color-mix`。

- `canvas` `#edece4`：暖纸主画布；叠一层极淡的 80px 网格与顶部暖光。
- `surface` `#faf9f4`：浅纸卡面（composer、任务书、Bot 卡、弹窗）；`surface-2` `#e7e6dc`：控件底、分段控件轨道、分隔。
- `overlay` `#f9f8f2`：弹窗 / Drawer 纸面。
- `ink` `#1e221d`、`ink-muted` `#6b6e63`：正文与次级文字；`border` / `border-strong`：1px 发丝边与 hover 边。
- `brand` `#294a39`（墨绿）：唯一主强调色。主按钮、当前选择、active tab、主要链接式状态使用它；`on-brand` `#f7f6ef`。
- `charcoal` / `charcoal-raised` / `charcoal-hairline` / `bone` / `bone-muted`：220px 暖炭侧栏及其文字 / 边线。
- `success` `#2f6048`、`warn` `#8b5a22`、`error` `#a44635`、`idle` `#7e8075`：阶段 badge、草稿、风险与等待态；状态始终是「色 + 文字」双编码。
- `sky` `#e2ece9`、`send-blue` `#3e7c7c`：次要信息；`clay` `#b36249`：少量暖色标识。
- 对象原始色只作为 6–8px 小圆点出现在下拉选项等小面积处（通用 `.cs-optionDot`）；不做成排放的彩色胶囊。
- **禁止**第二套页面主题、在组件内重复 hex、用渐变替代层级、彩色大面积底或高饱和霓虹。

## 03 / Typography Rules

- **页面标题**：衬线展示字，`clamp(30px, 3vw, 38px)`、`font-weight: 400`、`line-height: 1.1`、`letter-spacing: -0.012em`。管理页只在页头出现一次（创作 / Bot / Skill）；创作页把「创作」收为品牌浅底胶囊眉题（11px），当前对话 / 任务书标题是 24px 衬线 H1（`.cs-createTitle`，桌面单行省略、窄屏 20px 折两行）。标题与上下文形成明确层级：标题 > 上下文条 > 10.5px 标签 / 13px 值。
- **分区 / 卡片标题**：Bot 名、Skill 名 22px 衬线 400；Skill 详情标题 30px 衬线 400；弹窗标题 26px 衬线 400；任务书标题 24–30px 衬线 400。衬线只用于标题与对象名。
- **正文 / 控件**：Inter / SF / PingFang 无衬线，14px 基准。空态 composer 输入 17px / min-height 132px；有历史时 58px；任务书正文 13.5px / 1.85；Skill 只读文件 12px 等宽 / 1.8。正文可读宽度约 60–78ch。
- **标签**：标题下上下文条为无外框的轻量胶囊条；Bot 选择器有可见小标签 `Bot`（`.cs-botPickerLabel`，10.5px muted），模型、Skill、工作位置与 Preset 使用同一排 10.5px muted 标签，值统一 13px / 600；每个胶囊为 32px 高、999px 圆角浅底。表单标签 12px / 600 用 muted 色；标签用中文或产品术语（Bot），不把内部字段名暴露给用户。
- **元数据 / 附件**：11–12px muted；数字使用 tabular-nums；长文件名在 chip 内省略，完整名字与大小由 `title` / `aria-label` 提供。不要用 nowrap 截断任务书正文或 Skill 正文。
- 字重停在 400（衬线标题）、500–550（正文强调 / 按钮）、600（小标签 / badge）；不回到 700 的沉重粗字。

## 04 / Component Stylings

### 控件优先与图标系统（v0.29.0）

- **配置不是文本。** 可选项、开关、分段、页内切换与表单值必须由 `Select`、`Switch`、`SegmentedControl`、`Tabs`、`Field`、`TextInput`、`TextArea`、`Button` 等控件承载；不得用手写 `role="tab"` 的文本按钮、裸 `<span>` / `<div>` 配置标签或整段平铺文本代替控件。
- **图标是信息的载体。** 图标统一从 `Icon` 读取，语义名称在 [`src/client/icons.ts`](src/client/icons.ts) 注册（Lucide，ISC / Feather MIT，许可见 [docs/THIRD-PARTY-NOTICES.md](docs/THIRD-PARTY-NOTICES.md)）；页面不得手写 SVG path 或直接 import 图标包。简单说明用 `InfoTip` / `Tooltip`，状态与元数据用 `Badge` / `Chip` + `icon`，概览数字用 `Stat`，页内切换用 `Tabs`。
- **图标不单独承担重要信息。** 仅图标按钮必须有 `label`（`aria-label`）与 `title`；只靠颜色或图标无法表达的阶段 / 状态仍保留可见文字或 `aria-label` / 提示。工具提示只放简短解释，不放错误详情或关键操作。
- **提示不抢内容。** 状态胶囊只承载状态，不把整块胶囊做成悬浮触发器；需要解释时使用紧邻的 `InfoTip` 按钮，说明内容分为 `heading` 标题 + 正文，并通过 `side` / `align` 避开标题、状态与操作区（例如配置页使用 `side='right'` + `align='start'`）。悬浮提示默认延迟 250ms，短到不抢焦点，长到不因扫过而闪现。
- **开源基元留在仓库内。** 交互基于 `radix-ui`（Dialog / AlertDialog / Switch / Tabs / Tooltip），视觉由 `ui-kit.tsx` 与 `styles.ts` 的 token 统一承载；新增或修改控件先扩展 kit、图标注册表与许可记录，再在页面复用。

### 提示与反馈体系（v0.29.4）

提示先按**重要性**选载体，再按**类型**定颜色、图标和读屏语气；不要在页面里直接拼提示条、自造 toast 或另写一套颜色。

| 重要性 / 载体 | 何时用 | 形态与位置 | 组件 / 类 |
| --- | --- | --- | --- |
| L0 低语状态 | 后台刷新、自动同步、非阻塞进度；用户无需立刻处理 | 无边框 / 无底色、11.5px muted、单行、可省略；附在所属标题或区块；不占 composer / 主操作 / 屏幕中央；不自动朗读 | `Notice prominence="quiet"` / `.cs-inlineNotice--quiet`；`aria-live="off"` |
| L1 上下文提示 | 页面 / 区块的现状、约束、结果说明，需要可回看 | 浅纸底 + 3px 色条 + 15px 图标 + 12.5px 正文；就近放在所属卡片或区域；一条只讲一件事 | `Notice`（默认 `prominence="inline"`） |
| L2 需行动提示 | 需要用户处理，或提供明确的下一步操作 | 在 L1 上增强边框 / 内阴影与字重；`action` 只放一个 `size="sm"` 次按钮；不强制阻断 | `Notice prominence="strong"` + `action`；warning / error 为 alert |
| 字段 / 局部动作错误 | 输入校验、局部提交失败 | 就地红字，紧贴字段或操作 | `InlineError`（alert） |
| 全局一次性反馈 | 动作完成 / 失败 / 后台准备完成，离开页面后无需保留 | 底部居中深色 toast，由壳层计时自动关闭；不承载长教程或需要持续点击的内容 | `Toast` |
| 解释 / 定义 | 用户主动了解「这是什么」时 | 极短悬停 / 聚焦 / 点击浮层，避开标题与操作区 | `Tooltip` / `InfoTip` |
| 阻断决策 | 删除、覆盖、不可逆或影响远端的确认 | 独立 Modal / ConfirmDialog，保留焦点管理 | `Modal` / `ConfirmDialog` |

**类型（tone）**：`neutral`（中性过程 / 辅助状态，`info` 图标、muted）· `info`（上下文说明 / 连接 / 非错误状态，`info` 图标、blue 左条）· `success`（已保存 / 已连接 / 已完成，`check` 图标、success 左条 + 浅绿底）· `warning`（有风险 / 延期 / 需要留意，`alert` 图标、warn 左条 + 浅褐底）· `error`（失败 / 不可用，`alert` 图标、error 左条 + 浅红底）。兼容旧值：`warn` → `warning`、`danger` → `error`；默认 warning，必须显式选类型。

**硬规则：**

- **先问用户必须现在知道吗。** 必须时才进入 composer / 主操作附近或使用 `strong`；非必需用 `quiet`，或放到所属标题 / 区块。
- **同一区域不堆多条 banner。** 全局动作结果用 `Toast`，不在页面重复同一条消息（除非还要继续说明）；阻断只留给真正的决策。
- **载体不混用。** 输入校验用 `InlineError`；普通说明不用 Modal；错误与关键状态不用 Tooltip / InfoTip；`Badge` / `Chip` 只表达静态状态，不做动态反馈。
- **低语不抢注意力。** `quiet` 不抢焦点、不自动朗读（`aria-live="off"`），仍保留可见文本，必要时用 `title` 补充完整说明；颜色 / 图标必须与文字一起表达语义。
- **后台活动不进 composer。** 后台刷新 / 自动同步等低语状态放在所属标题行（如 `CreateWorkspace` 的 `titleStatus` 槽位、远端创作页标题旁），不放进 composer 上方；连接、需操作、错误才进入 `composerNotices`。
- **新提示必须复用 `Notice` / `Toast` / `InlineError`。** 需要新增类型或等级时先扩展 UI kit、`styles.ts`、`test/client-ui-kit.test.tsx`、`test/ui-kit-contract.test.ts` 与本文，再在页面使用；页面不得复制 `.cs-inlineNotice`、自造 toast 类或另定颜色。
- **提示浮层留在主题作用域内。** `Tooltip` / `InfoTip` 通过壳内 `.cs-tooltipHost`（`position: fixed; inset: 0; z-index: 130; pointer-events: none`）的 Portal 渲染，作为 `.cs-shell` 后代继承 `--cs-*` token；背景使用 `var(--cs-ink)`、文字使用 `var(--cs-ink-bone)`。不得把浮层直接挂到 `document.body`，否则 token 未定义会变成透明背景并与下层文字 / 按钮叠加。
### 远端工作区加载（v0.29.1）

- 远端创作页优先用上次确认的快照（Host `runtime` 或按 hostId + deploymentId 缓存的浏览器快照）渲染真实工作区，后台 `snapshot` 刷新期间只在 composer 上方显示内联 `Notice`，不把页面替换成整屏 spinner。缓存键只包含已确认快照，不保存未发送草稿或密钥。
- 没有任何缓存时渲染 `.cs-remoteSkeleton`：保留主机名、「正在读取远端工作区」与「后台加载」提示，以及上下文胶囊、消息、composer 的结构占位；读取完成后直接替换为真实内容。骨架动画遵循 `prefers-reduced-motion`。

### 外壳与导航

- 220px 暖炭侧栏（`linear-gradient(180deg,#1f251f,#191e19)`），品牌圆形骨白 mark + 衬线「雕龙阁」，点击回创作。全局只有四个入口：**创作 / Bot / Skill / 远端**（v0.18.0 起没有平台；v0.19.0 没有「主 Bot」独立入口；v0.26.0 把远端从顶部切换条收进正常侧栏页面）。当前页用 `.cs-navItem--active` 与 `aria-current="page"`。创作徽标聚合待确认任务书数量；待发布徽标只统计 Skill 草稿差异；远端入口不显示计数，状态在配置页与工作位置弹层内显示。徽标只显示数字，含义由 `aria-label` / `title` 补足。
- 顶栏不放大段说明或重复当前页面包屑；右侧保留带 `aria-label="刷新工作区"` 的浅纸方形刷新按钮；忙碌时显示「处理中…」。`.cs-scroll` 是唯一主滚动区。管理页内容居中：普通页 1180px、Bot 1120px；Bot 编辑 `wide` 840px。
- 长期记忆不在 Studio 里做成页面；**对话 Drawer** 底部 `.cs-workbenchMemory` 只保留「长期记忆」+ MemOS Viewer 外链（`http://127.0.0.1:18801`）。这个旧类名只是历史遗留样式名，界面结构是对话 Drawer footer，不是旧工作台。

### 创作页 · 安静创作页（v0.22.0）

- **顶部是对话 / 任务标题**：`.cs-createTop` 左 `.cs-createHeading` → `.cs-createTitleRow` 内 `.cs-createEyebrow`「创作」+ H1 `.cs-createTitle`。对话有任务书且未手动改名时 H1 用任务书标题，手动 `titleEdited` 优先；未编辑的首条 URL 标题退为「链接 · 主机名」（无法解析为「链接对话」），空标题「新对话」。`title` 保留「当前对话：…」。右 `.cs-createTopActions` 与标题行对齐，依序是「新对话」、有任务时出现的「任务」入口（`book` 图标 + `.cs-taskEntryMeta` 状态胶囊（按阶段 tone 着色）+ `.cs-deliverablesCount` 交付数，`aria-label="任务与交付，{状态}[，N 个交付文件]"` / `aria-haspopup="dialog"` / `aria-expanded`）、「对话」、「在 DSH 中打开」；窄屏 H1 可折两行。
- **上下文条在标题下**：`.cs-createContext`（`aria-label="当前 Bot 上下文"`）为无外框的轻量胶囊条，直接子项 `.cs-createContext > *` 为 32px 高、999px 圆角浅底胶囊（gap 6px、子项左右内边距 9px，无竖线分隔；胶囊条独占标题下方整行，五个胶囊按内容宽度完整显示、不压缩截断，空间足够时单行、较窄窗口自然换行），依次放工作位置、必选 `.cs-botPicker` / 原生 `Select`（开始后 disabled，去边框与箭头但保持可读）、`.cs-contextGroup`「模型」+ `ConversationModelPicker`、Skill 摘要 `<details class="cs-contextSkillDetails">` + `summary.cs-contextSkillSummary`（`Skill N 个` /「未绑定」，去外框）展开 `.cs-contextSkillPanel` 列 `.cs-contextSkillList` 的 `.cs-composerSkill` 名称 + `.cs-contextSkillDesc` 简短说明；未绑定文字「未绑定 Skill」仍在面板内。每项由图标 + 小标签 + 值组成：工作位置触发器内显示 `.cs-workLocationTriggerLabel`；Bot / 模型 / Skill / Preset 标签前各有图标；模型推理等级 `.cs-composerModelTriggerEffort` 为品牌浅底胶囊；模型菜单仍用 `.cs-composerModelMenu`，在上下文条里改为向下展开；首条消息后触发器禁用、无 chevron。`aria-label="Bot 绑定的 Skill"` 仍在 Skill 组。Skill 面板宽 `min(360px, calc(100vw - 48px))`。
- **消息**：`.cs-mainChatLog` 独立滚动，`.cs-chatStream` 24px 间距；助手 `.cs-chatBubble` 去边框 / 背景 / 阴影，只保留 `padding: 0 4px 0 34px` 的正文轨道；每条助手输出消息独立成块，各自渲染 `.cs-chatMeta`（24px sparkle 圆头像 + Bot 名），使用 `.cs-chatStream` 的正常 24px 间距；不再使用 `.cs-chatMsg--continued` 或负 margin 合并连续回复。用户消息无角色头、无「你」，仍右对齐浅品牌气泡。运行态只写 `正在处理…`，不再重复 Bot 名；任务状态在顶栏「任务」入口与 Drawer 中。消息高度、角色 `aria-label` 与 Markdown 规则不变。
- **任务入口与 Drawer**：主对话不再渲染 `.cs-taskPanel`；顶栏 `.cs-createTopActions` 的「任务」按钮只在当前对话有任务（`brief || executedAt`）时出现，显示 `.cs-taskEntryMeta` 阶段与 `.cs-deliverablesCount` 数量，点击打开 `Drawer title="任务与交付"`（Radix Dialog 右侧 sheet）。Drawer 内 `ConversationTaskPanel`（`aria-label="当前任务与交付"`）仅一张 `ConversationTaskCard`，`showTitle` 显示完整任务标题；`.cs-taskPanel` `width:100%`、无外边距，`.cs-drawerBody .cs-taskTitle` 允许换行完整显示。`.cs-taskTop` / `.cs-taskPanelTitle` / `.cs-taskTitle` / `Badge` / `.cs-taskActions` 结构不变：有任务书时带文字 `Button`「任务书」（`aria-label="预览任务书：{title}"`），待确认时还有「审阅并开始」。任务书预览 / 审阅 Modal 可叠在 Drawer 上，关闭后回 Drawer；切换活动对话、任务消失或关闭按钮 / Esc / 遮罩时 Drawer 关闭并归还焦点。
- **交付文件**：任务 Drawer 内的 `.cs-deliverables` 默认收起，`.cs-deliverablesToggle`（`aria-expanded`，交付文件 + `.cs-deliverablesCount`，chevron）展开 `.cs-deliverablesBody`（基础 `max-height:min(300px,34vh)`、内部滚动、`overscroll-behavior:contain`；在任务 Drawer 中交付展开时由 `.cs-taskCard--deliverablesOpen` 填满剩余高度并取消固定 `max-height`）；其他 `.cs-artifact*` 缩略图 / 文件行 / 预览下载不变，未完成不显示。
- **composer**：`.cs-chatComposer` 只放 textarea（`resize:none`，固定 2 行 / 空态 5 行）、`.cs-composerControls` 的附件 + 隐藏 `FileInput`、`.cs-composerActions` 的发送与「有文本 / 附件 / botError 才渲染」的清空图标；没有 Bot / 模型 / Skill 选择器。保留 `aria-label="给 Bot 的消息输入"`、textarea `aria-label="给 Bot 发消息"`、Enter / Shift+Enter / IME、粘贴附件与全部错误提示。未选 Bot 且已输入内容（或发送被拒）时才显示「请先选择 Bot，再开始对话。」；空态占位符为「选择 Bot 后，描述你想创作的内容…」，发送校验仍「请先选择 Bot 再发送消息。」。
- **开始创作空态（v0.27.0，v0.27.1 整理已选态）**：没有消息且当前对话未开始 session（`!activeConversation.sessionId`）时，在 composer 上方渲染 `.cs-startHero`（与 composer 同宽、最大 `--cs-chat-rail`；`.cs-mainChat--start` 在不足高度时允许滚动，并用自动外边距居中）。未选 Bot 时显示「开始创作」眉题、衬线 H2「选择一位 Bot，开始这次创作」、说明与 `.cs-startBotGrid`：每个可用 Bot 一张 `.cs-startBotCard`（`RoleAvatar size="role"` + 名称 + 最多三行简介 + chevron；`aria-label="选择 {Bot 名}"`，`aria-describedby` 关联简介；点击走 `conversation.bot.set`，忙碌 / 锁定禁用）。桌面端三列等宽、5 张时第二行居中；`<=760px` 两列，`<=560px` 单列。无可用 Bot 时用 `EmptyState inline`「还没有可用的 Bot」。已选 Bot 时不显示眉题与卡片：`.cs-startHeroTop` 占满 composer 轨并左对齐，`RoleAvatar size="role"` + `.cs-startHeroCopy`；`.cs-startHeroHead` 同一行相邻放置衬线 `和 {Bot} 一起创作` 与 quiet `Button`「更换 Bot」（`refresh` 图标，`title="重新选择 Bot"`，清空 Bot 并回到选择卡；忙碌 / 锁定禁用），空间不足时换行；下方是 Bot 简介与 `.cs-startHeroNote`（`book` 图标 +「Bot 会先和你确认任务书，再开始执行。」），不使用独立居中提示。Hero 只在未开始 session 的空态出现，不覆盖 loading / error / unavailable 状态；复用 `RoleAvatar` / `Button` / `Icon` / `EmptyState`，不新增 kit 通用 API。
- **响应式**：`<=1040px` composer 与 `.cs-startHero` 缩到 48px 边距；`<=760px` H1 两行、上下文条换行、composer 32px 轨、Bot 卡片两列、`.cs-startHeroHead` 可换行、Skill 面板收窄、Drawer 440px、任务卡标题换行显示；`<=560px` Bot 卡片单列。不改变颜色、字体、圆角、阴影 token。

### 创作页 · Bot 直聊（v0.19.0–v0.21.0，历史布局）

- **全宽全高**：`.cs-page.cs-createPage` 填满 `.cs-shell.cs-shell--create .cs-scroll`（去内边距 / 无 max-width），是 flex 列；`.cs-createTop` 约 58px；`.cs-createStage` `flex:1; min-height:0`；`.cs-mainChat` flex 列，`.cs-mainChatLog` 占满剩余高度并独立滚动。没有 `.cs-createRail` / `.cs-createWorkspace` 常驻侧栏，没有 `PageHeading` 说明句或欢迎文案。
- **顶栏**：`.cs-createHeading` 依序为衬线 `h1「创作」`、`.cs-createScope`（当前 Bot 名，未选时「选择 Bot」）、`.cs-conversationCurrentTitle`（12px muted、单行省略、`title="当前对话：{title}"`）。`.cs-createTopActions` 依次是「新对话」（`plus` 图标 + 文字，quiet）「对话」（`folder` 图标 + 文字，`aria-label="对话列表"`）与（`activeConversation.sessionId` 非空时）`IconButton`「在 DSH 中打开」（external 图标，`aria-label` / `title`）。新对话与对话入口不改成纯图标。
- **唯一 composer**：`.cs-composer.cs-chatComposer` 是浅纸输入面板（16px 圆角、发丝边、focus-within 墨绿柔光），宽 `calc(100% - 64px - 2 * var(--cs-chat-scrollbar))`、最大 `var(--cs-chat-rail)`（960px），与 `.cs-mainChatLog` 实际内容区同宽；`--cs-chat-scrollbar: 15px` 对应 `.cs-mainChatLog` 的左右对称滚动槽；空态 `.cs-chatComposer--start` 的 textarea `rows=5`（min-height 132px、17px）。`aria-label="给 Bot 的消息输入"`，textarea `aria-label="给 Bot 发消息"`，占位符为「给 {Bot 名} 发消息… / 请先选择 Bot，再描述你想创作的内容…」。`Enter` 发送、`Shift+Enter` 换行、IME 组合态不发送；粘贴图片 / 文件走同一上传链路（无文件纯文本不拦截）。
- **会话上下文条（v0.20.0）**：选中 Bot 后、工具栏上方显示 `.cs-composerContext`：左侧 `模型` 标签 + `.cs-composerModelPicker` 的安静触发器（sparkle + 当前有效模型名 + 可选推理等级；`aria-label="本次会话模型：…"`，`aria-haspopup="menu"`），右侧 `Skill` 标签 + `.cs-composerSkill` 名称 chip（最多宽 230px、单行省略、`title` 含说明；未绑定时「未绑定 Skill」）。触发器打开 `.cs-composerModelMenu`：根面板显示 `模型` / `推理等级`（有 effort 时）两行、`Bot 默认：…` 提示与覆盖时的「使用 Bot 默认」恢复按钮；模型面板首项「跟随 DSH 默认模型」+ provider 分组模型；推理等级面板首项「模型默认推理等级」+ 该模型的 effort 名称。目录读取中 / 不可用 / 空目录分别显示提示与「重试」。首条消息后触发器禁用，title 说明模型已锁定；切换未开始对话的 Bot 清空覆盖并展示新 Bot 默认。
- **必选 Bot 选择器**：composer 工具栏左侧 `.cs-botPicker`：可见 `Bot` 标签 + 原生 `Select`（`.cs-botSelect`，`aria-label="选择 Bot"`，首项「选择 Bot」，其后是真实 Bot 名；未选时加 `.cs-botSelect--missing` 暖色边）。它固定存在于 composer 内，**不是**旧版可忽略的「指定 Bot（可选）」控件：不选 Bot 不能发送——点击发送时 `.cs-botPrompt` 显示 `InlineError`「请先选择 Bot 再发送消息。」并要求先选择；Host 也用 `VALIDATION_ERROR` 拒绝。`sessionId` 非空后 `Select` 禁用（`disabled`），title 为「对话已开始，Bot 已锁定；如需更换 Bot，请新建对话」；切换 Bot 走 `conversation.bot.set`。文本非空但未选 Bot 时按钮仍可点（从而触发提示），不要把它做成静默禁用。
- **附件与发送**：工具栏左侧还有回形针 `IconButton`（`.cs-attachBtn`，`aria-label="添加附件"`；达到 8 个上限禁用并给 tooltip）与隐藏 `FileInput`（`aria-label="上传图片或文件"`）。右侧 `.cs-composerActions` 放低权重橡皮清空（`aria-label="清空输入"`，`.cs-draftSave`）与墨绿「发送」主按钮（`.cs-composerSend`；忙碌 / 上传 / 空文本时禁用，发送中显示「发送中…」）。`cs-composerControls` 容纳 Bot 选择器 + 附件；窄屏折行。**不再有旧主 Bot 模型位**（Bot 编辑弹窗里的模型是默认值；`MainModelPicker` 已删除，composer 只保留 v0.20.0 的会话模型选择器）。
- **消息流**：`.cs-chatStream` 28px 间距、最大 960px；每条消息是 `article`，先 `.cs-chatMeta` 角色头（Bot 回复是 sparkle 浅品牌圆头像 + 当前 Bot 名，用户右对齐「你」），助手 `.cs-chatBubble` 浅纸卡，用户消息靠右浅品牌气泡；`aria-label` 为「你的消息」/「{Bot name} 的回复」。回复用 `Markdown`（`src/client/markdown.ts` + `ui-kit.tsx`）渲染为安全语义元素，不注入 HTML、不自动加载远程图片，链接只允许 http(s) / mailto；`cs-chatFiles` 展示消息附件名。运行中一行 `.cs-mainChatState`「「{Bot}」正在处理…」；「加载更早消息」为 quiet `Button`。无可显示消息且无任务卡时 `.cs-mainChat--empty` 把 composer 在剩余高度中居中。
- **待回答问题**：若 Bot 在当前 DSH 会话里发起原生 `ask_user_question`，`pages-create.tsx` 的 `BotQuestionDialog` 用 `Modal` 呈现；标题为「{当前 Bot 名} 想确认一下」，副标题「选好后交给 Bot 继续。/ 点选后交给 Bot 继续。」。`.cs-askList` / `.cs-askItem` / `.cs-askMeta`（header + 单选 / 可多选）/ `.cs-askQuestion` / `.cs-askOptions` 内的 `role="radio"` 或 `role="checkbox"` `.cs-askOption` 行、`.cs-askCheck`、`.cs-askOptionText`、自定义回答 `TextInput` 与 `.cs-askCustomLabel`；「提交选择」/「跳过」；提交时禁用并显示「正在提交…」，失败 `InlineError` 可重试。答案通过 `PendingQuestion.answer({ answers })` 回传同一会话。没有待回答问题时弹窗不渲染；其他 pending interaction 不冒用。
- **任务卡「任务与交付」**：对话流末尾、最后一条回复之后渲染 `.cs-taskPanel`（与助手消息同宽 ≤960px），标题只写「任务与交付」，不再有副标题。创建了任务书 / 已执行后才有任务卡；每个对话最多一张（因为它最多一个 creation）。`.cs-taskCard` 是 `Card` 纸面：`.cs-taskTop`（`RoleAvatar`、`.cs-taskTitle`、`.cs-taskMeta` Bot 名与相对时间、右侧 `Badge` —「待确认」warning /「执行中」success /「已完成」success）。`.cs-taskActions` 有任务书时 `IconButton` 预览（book 图标，`aria-label="预览任务书：{title}"`，`.cs-taskPreviewAction`），任务书待确认时还显示主按钮「审阅并开始」。任务书预览 `Modal`（wide）用 `.cs-briefPreview` / `.cs-briefPreviewMeta` + `Markdown`，待确认任务 footer 有「去确认任务书」；关闭为 quiet。**不再折叠超过 3 张卡**（每对话只有一张）。
- **任务书审阅**：`Modal title="审阅任务书"`、`subtitle="{Bot} · 确认后会在当前对话开始执行"`、`wide`；内部 `Card` `.cs-briefReview`（`aria-label="待确认任务书"`）含 `Badge 待确认` + `RoleAvatar` + Bot 名、可编辑的 `.cs-briefTitleInput`（`aria-label="任务书标题"`，maxLength 120）、`.cs-briefEditor`（`aria-label="任务书正文"`，13.5px / 1.85）、可折叠「原始想法」`.cs-briefIdea`、只读附件 `.cs-briefFiles`。底部 `.cs-briefHint` 写「只有点击「开始创作」才会在当前对话开始执行；想改内容也可以先关掉，直接继续和 Bot 说。」，动作是 quiet「取消」+ 主按钮「开始创作」（play 图标，loading「正在开始…」；标题或正文为空时禁用）。审阅中不可直接「让 Agent 修改」按钮——关掉弹窗继续和 Bot 说即可。
- **交付文件**：已完成且未归档的任务显示 `.cs-deliverables`（`.cs-deliverablesTitle`「交付文件」+ 数量）。图片网格 `.cs-artifactImages` / `.cs-artifactImage` / `.cs-artifactThumb`（按钮，`aria-label="预览图片 {name}"`）/ `.cs-artifactImageMeta` / `.cs-artifactImageName` + `.cs-artifactDownload` 30px 下载图标链接；文档列表 `.cs-artifactFiles` / `.cs-artifactFile` / `.cs-artifactFileIcon` / `.cs-artifactFileText` / `.cs-artifactFileName` / `.cs-artifactFileMeta` / `.cs-artifactFileActions`，可预览类型用 `eye` `.cs-artifactAction`，下载用 `.cs-artifactDownload`。没有清单时 `.cs-artifactEmpty` 说明；自动整理来源只用 `.cs-artifactSource` 的 info 图标（`role="img"` + `aria-label` + `title`）。未完成不显示半成品。
- **预览弹窗**：`ArtifactPreviewModal` 为 840px 浅纸 `Modal`，body `.cs-artifactPreview` / `.cs-artifactPreviewBody` / `.cs-artifactPreviewLoading` / `.cs-artifactPreviewImage` / `.cs-artifactMarkdown` / `.cs-artifactText` / `.cs-artifactPreviewEmpty`；图片按同源 `/creator-studio/api/artifact` 加载，Markdown 用安全 `Markdown`，文本等宽；footer 是 `ButtonLink` + `.cs-artifactPreviewDownload` 的带文字次级「下载文件」与主按钮「关闭」，同高同圆角、右对齐 8px 间距、窄屏整颗换行（`ButtonLink` 与 `Button` 共用 `.cs-btn` 外观）。
- **空态 / 状态**：没有消息且无任务卡时只渲染居中的空态 composer（`.cs-mainChat--empty`），无欢迎语、教程或提示卡（v0.27.0 起当前空态见上文「开始创作空态」Hero；此处为历史布局）。已有 session 但当前没有可显示消息且未运行时，在消息流中显示 info `Notice`「这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。」与 quiet「重新读取」，不出现空白；远端 `sessionError`（如 `NO_ADAPTER`）用 warning `Notice` 显示在消息流末尾，文案说明远端模型配置问题。loading / unavailable / error 用透明 `.cs-mainChatLog--status` 与 `Notice` / `Spinner` / 「重新读取」；`unavailable` 文案提示发送仍进入同一个 Bot 会话。

### 对话 Drawer 与生命周期（v0.19.0）

- **入口**：顶栏「对话」打开 `Drawer title="对话"`（Radix Dialog 右侧 sheet，`.cs-drawerBackdrop` + `.cs-drawer`，宽 `min(460px, 100%)`，全高，Esc / 遮罩 / 关闭按钮，焦点归还）。创作页当前有两个 Drawer：顶栏「对话」打开本 Drawer，顶栏「任务」打开「任务与交付」Drawer；两者互不替代，没有与「工作台」互斥的旧抽屉。打开时默认「进行中」分段。
- **头部**：`.cs-conversationPanelHead` 左 `SegmentedControl`（`ariaLabel="对话状态"`、`variant="tabs"`，`进行中 N` / `已归档 N`；为 0 时不带数字）右「新对话」次按钮（plus 图标）。其下 `.cs-conversationHint`：「一段对话固定一个 Bot；新对话需要重新选择 Bot。每段对话的消息、任务和附件各自保留。」
- **列表行**：`.cs-conversationList` 内每行 `.cs-conversationRow`；当前行 `.cs-conversationRow--current`。左侧整行按钮 `.cs-conversationOpen`（切换）含 `.cs-conversationName`（13.5px / 600 单行省略）与 `.cs-conversationMeta`（Bot 名 · 当前对话 / 已开始 / 尚未发送 · 有待处理任务 · 相对时间）。右侧 `.cs-conversationRowActions` 是 28px `IconButton`：重命名（edit）；进行中分段显示归档（archive，`aria-label="归档对话：{title}"`），已归档分段显示恢复（refresh）与危险删除（trash）；
- **重命名**：原地 `<form className="cs-conversationRename">` + `TextInput`（`aria-label="对话标题"`、`maxLength=60`、autoFocus）+「保存」「取消」文字按钮；空标题禁用保存；Host 压缩多余空白并截到 60 字，置 `titleEdited=true`。
- **归档保护**：存在的 creation 若 `brief || executedAt` 且未 `completedAt`（待确认任务书 / 执行中），归档按钮禁用，title「这段对话还有待确认的任务书或进行中的创作，处理后再归档。」；当前对话 `chat.running` 时 title「当前对话仍在回复，请稍后归档。」。Host 对 active work 做最终校验（`INVALID_STATE`）。归档当前对话会切到最近活跃的另一条，没有则 `activeConversationId = null`。
- **已归档**：已归档对话不能在主区打开（先恢复再切换）；「恢复」只清 `archivedAt`、不自动选中；可以进行重命名 / 删除。
- **删除**：只在已归档分段显示。点 trash 打开 `ConfirmDialog`，标题「删除这段对话？」，正文写清「将删除…的雕龙阁对话记录及其任务记录；DSH 原生会话和附件不会被删除。」，确认按钮「删除对话」。Host 还会拒绝「已开始但未归档」的删除（先归档）；删除只过滤 `conversations`、`creations`（及其附件元数据）与 `pendingAttachments`，不触碰 DSH 会话、附件、`briefs/` 或 `sessions/`。
- **空态**：`EmptyState inline`：「还没有对话」+「点「新对话」，在输入框选择 Bot 并发起第一条消息。」；或「没有已归档的对话」+「归档的对话会出现在这里，可恢复或删除。」。
- **footer**：`.cs-workbenchMemory` 只放「长期记忆」+ `MemOS Viewer` 链接（`cs-linkBtn`，新窗口）。不要加记忆管理 UI 或教程。
- **响应式**：`<=760px` 当前对话标题 `max-width:160px`、顶栏折行；Drawer `min(440px,100%)`；行内重命名允许折行；所有交互保留可访问名称。

### 任务与交付 Drawer（v0.23.0）

- **入口**：顶栏 `.cs-createTopActions` 的「任务」按钮（quiet `Button` + `book` 图标，`aria-label="任务与交付，{状态}[，N 个交付文件]"`、`aria-haspopup="dialog"`、`aria-expanded`）只在当前对话有任务（`brief || executedAt`）时出现；可见文字「任务」+ `.cs-taskEntryMeta` 阶段 + 有交付时的 `.cs-deliverablesCount`。
- **内容**：打开 `Drawer title="任务与交付"`，内部 `ConversationTaskPanel`（`aria-label="当前任务与交付"`）复用到 `ConversationTaskCard` 与原有任务书预览 / 审阅并开始、状态 `Badge`、`.cs-deliverables` 展开、`.cs-artifact*` 预览 / 下载链路；`showTitle` 始终显示任务标题，`.cs-drawerBody .cs-taskTitle` 可换行显示完整标题。
- **布局**：`.cs-taskPanel` 只存在于此 Drawer，`width:100%`、无外边距；`.cs-deliverablesBody` 仍 `max-height:min(300px,34vh)` 内部滚动，避免挤走抽屉以外的上下文。主对话 `.cs-mainChat` 只保留 `.cs-mainChatLog` 与 `.cs-chatComposer`，不再渲染常驻任务条；任务存在但无消息时按空对话处理（`showChatLog` 只看消息 / 运行 / 错误态）。
- **交互**：任务书预览 / 审阅和交付文件预览 `Modal` 可以叠在 Drawer 上；关闭 Modal 回到 Drawer。关闭按钮 / Esc / 遮罩关闭任务 Drawer 并归还焦点；切换活动对话、任务消失时自动关闭。

### Bot

- Bot 页头 = 衬线对象名 + 一行短说明（「为不同领域设定协作方式、模型与 Skill。」）+ 右上墨绿主按钮「新建 Bot」。空态：纸底虚线空态 + 图标 /「还没有 Bot」。
- `.cs-roleGrid` 两列浅纸卡（<=860px 一列）；每卡：42px 墨炭圆形头像 + 衬线 22px 名称 + 两行可读简介 + `.cs-roleModel` 模型摘要行 + 右上静默编辑按钮（`aria-label="编辑 {名称}"`、`title="编辑"`）。摘要显示 `${label} · ${provider}`，选了显式推理等级时追加 `· ${reasoningLabel}`；未配置时「跟随 DSH 默认模型」。不显示 Agent / Skill chips / revision。
- `RoleEditorModal` 840px 浅纸弹窗；字段：名称 / 简介双列、设定 textarea、Agent select、模型服务 / 模型双列、推理等级 select、说明、Skill 多选区；footer 固定，含「取消」「保存」（>=2 Bot 时有「删除 Bot」）。模型目录来自 DSH `model.catalog`；「跟随 DSH 默认模型」是首项；目录缺失时保留「当前配置」；切换模型会把推理等级重置为模型默认。文案：「这个 Bot 生成任务书和执行会话时都使用这里的模型与推理等级；修改从下次会话生效。」Bot 这里的模型是该 Bot 的默认；没有会话级覆盖的对话跟随它，composer 中显式覆盖的对话固定自己的 route。Skill 创作 / 迭代 / A/B 始终使用 DSH 默认。
- Agent 选项使用 DSH 中文名称（标准模式 / 聊天模式 / PTC 模式 / 极简模式 / 创造模式），自定义 preset 保留原文；默认项为「默认 Agent · <中文名>」，说明显示在 `.cs-roleAgentHint`。`.cs-roleForm` 紧凑（gap 8px）、`.cs-roleInstructions` min-height 100px、两行 `.cs-roleFormGrid`、`.cs-roleFormNotes` 聚合提示。
- **Skill 多选区** `.cs-roleForm .cs-skillPicker` 两列（<=860px 单列）、`max-height:164px` 独立滚动，卡片单行说明；`.cs-roleSkillCount` 显示「已选 N / 总数」。每项 checkbox + 名称 + `vN stable` / `草稿待发布` + 说明 + `分类 · 文件数`；原生 checkbox 语义保留。
- **删除 Bot**：至少保留一个；仍被任一对话（`conversation.botId`，含已归档）引用时 Host 拒绝并提示先在对话列表归档并删除这些对话。不要在前端伪造删除成功。

### Skill

- Skill 页头 = 衬线 `Skill` + 一行说明「只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。」+「上传 Skill」次按钮 /「新建 Skill」主按钮。没有全局模型门禁。
- `.cs-skillLayout` 256px + 详情（<=1120px 232px；<=860px 上下堆叠）。左侧 `.cs-skillSidebar` 是独立滚动「Skill 库」（sticky、`max-height: min(760px, calc(100vh - 190px))`）；`.cs-skillLibraryHead` 显示「Skill 库」+ `.cs-skillLibraryCount`（可见 / 总数）；`.cs-skillSearchInput`（type=search，`aria-label="搜索 Skill"`）匹配 name / description / category / slug，忽略大小写；`.cs-skillCategoryFilter` 为「全部分类」+ 已有分类；有搜索时 `.cs-skillSearchClear`（`aria-label="清空 Skill 搜索"`）可清空。无匹配时 `.cs-skillListEmpty` + `.cs-skillEmptyPane` 的「没有匹配的 Skill」与「清除筛选」。选中优先保留，否则首个匹配；分类消失回到「全部分类」。
- 详情卡：`.cs-skillLayout > .cs-card` 浅纸 16px 圆角；头部衬线 30px 名称、两行说明、状态 Badge（`vN stable` / `草稿待发布`）；动作组「和 Agent 迭代」（主）、`A/B`、有差异时「发布」、多版本时「回滚」、删除 icon（被 Bot 使用时禁用并 tooltip）。详情**不提供名称 / 正文编辑表单**；Skill 写入只有 Agent 会话与上传。
- 文件区 `.cs-skillFolder`（218px + 1fr）左 `.cs-skillTree` 只读文件树（`aria-label="查看文件 {path}"`、`aria-pressed`），右 `.cs-skillFilePath` + `.cs-skillReadonly` `<pre>`（`aria-label="Skill 文件 {path}"`）。切 Skill 回 `SKILL.md`，路径失效回退。只读，不执行 `scripts/`，不支持二进制。
- `SkillUploadModal`（「上传 Skill」、wide 840px）：`SegmentedControl` / 两张 `.cs-uploadChoice` 卡选 ZIP 或文件夹；隐藏 input 可访问名「选择 Skill ZIP 文件」/「选择 Skill 文件夹」；进行中「正在校验…」；错误 `.cs-uploadError`（`role="alert"`）留在弹窗内。
- `SkillCompareModal`（`A/B · {name}`，wide 840px）：A/B 版本下拉、`SegmentedControl ariaLabel="A/B 视图"` 的「文件差异 / 运行对比」；默认「文件差异」，`A → B` 方向；文件列表 `.cs-skillDiffFiles`（`nav aria-label="A/B 差异文件列表"`），每行 `.cs-skillDiffFile` 按钮带 `aria-pressed`，`aria-label="查看差异 <path>（<状态>）"`，符号 + 文字状态双编码；行级表 `.cs-skillDiffTable`（`aria-label="<path> 文件差异"`）含 A/B 双行号、变化列、`.cs-skillDiffRow--add` / `--del` 浅底与 `.cs-srOnly` 文案、gap 折叠行。运行视图保留任务 textarea（`aria-label="A/B 测试任务"`）、DSH 评审 `Switch`、评审标准、开始 / 重新对比与双候选 / 评审结果；切视图保留本地输入；A、B 相同禁用运行。底部说明「A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。」
- 当前没有内置的「格式」分类 Skill；「小红书图文格式」「X thread 格式」从 v0.21.0 起不再内置，「B 站视频策划」在 v0.24.0 也被移除。需要格式方法时由用户上传或新建，默认不绑定，只在 Bot 编辑里显式勾选后才进入绑定集合；Skill 库搜索 / 分类筛选仍应支持用户自建的格式 Skill。

### 弹窗、反馈与空态

- 统一使用 `core.Modal` / `ConfirmDialog` / `Drawer`，分别由 Radix Dialog / AlertDialog / Dialog sheet 提供 `role="dialog"`、`aria-modal`、关闭按钮、Esc / 点击遮罩关闭、焦点圈定与归还。v0.19 的任务书预览 / 审阅 / 交付预览都复用 `Modal`（wide 840px 或默认宽）与 `Markdown`，不新增第二套弹窗原语。
- `.cs-input` / `.cs-textarea` / `.cs-select` 统一约 42px 高、10px 圆角、纸底、1px 发丝边、墨绿 focus 环；tag / badge 是 999px 胶囊；只有 chip / 状态 / 分段选择用全圆。
- 按钮四级：主按钮 `.cs-btn--primary`（墨绿实心 + 轻影）、次按钮（浅纸 + 发丝边）、静默（透明 + muted）、危险（错误色描边）。最小 40px（sm 34px，行内图标 28–30px）；hover 抬升最多 1px；`prefers-reduced-motion` 动效降到 0.01ms。
- 空态 `.cs-empty`：虚线发丝框 + 浅纸底 + 图标方块 + 衬线标题；只在真正无对象时使用。加载态 spinner + 短句 + 重试；错误 toast 仍是深墨胶囊，`role="alert"` / `role="status"` 不省略。
- 仅图标按钮必须有 `aria-label` 与 `title`；switch 用 Radix `role="switch"` / `aria-checked`；**`Select` 仍保留原生 `<select>`**（包括 composer 的 Bot 选择器，既有 `<option>` children / `onChange` API 即约束）。阶段、草稿、等待态用文字 + 色彩双编码；错误不静默重置输入。

## 04.5 / UI Kit 组件复用接口

- **唯一组件源**是 `src/client/ui-kit.tsx` 的 `createUiKit(React)`；`src/client/core.tsx` 通过 `createCore(React)` 把组件展开到 `core`，页面从 `core` 解构。组件目录、props 与扩展清单见 [docs/COMPONENTS.md](docs/COMPONENTS.md)。
- 当前 kit：`Icon` / `Spinner` / `Button` / `ButtonLink` / `IconButton` / `Card` / `Badge` / `Chip` / `RoleAvatar` / `Switch` / `PageHeading` / `Field` / `FieldGroup` / `FormGrid` / `TextInput` / `TextArea` / `Select` / `MultiSelect` / `FileInput` / `SegmentedControl` / `Notice` / `InlineError` / `InlineLoading` / `ErrorBoundary` / `EmptyState` / `SectionHeader` / `Modal` / `Drawer` / `Markdown` / `ConfirmDialog`。没有 `ChannelChip`；不要恢复已删除的旧主 Bot 组件。
- 页面专属组合（不是未迁移）：`BotQuestionDialog`（`.cs-ask*`）、`ConversationTaskPanel` / `ConversationTaskCard` / `TaskBriefPreviewModal` / `ArtifactPreviewModal`（`.cs-task*` / `.cs-deliverables*` / `.cs-artifact*` / `.cs-briefPreview*`）、`.cs-createPage` / `.cs-createTop` / `.cs-createStage` / `.cs-mainChat*` / `.cs-chatMsg` / `.cs-chatBubble` / `.cs-chatComposer` / `.cs-botPicker` / `.cs-botSelect` / `.cs-botPrompt` / `.cs-conversation*` / `.cs-drawer*` / `.cs-workbenchMemory`、Skill 列表项 / 文件树 / 上传选择卡 / Skill 多选 checkbox / A/B 差异与结果面板、应用外壳导航 / 品牌 / toast。
- 页面不得再手写 `.cs-btn*`、`.cs-iconButton*`、`.cs-input`、`.cs-textarea`、`.cs-select`、`.cs-field`、`.cs-inlineNotice`、`.cs-empty*`、`.cs-formGrid`；`test/ui-kit-contract.test.ts` 扫描 `pages-create.tsx` / `pages-studio.tsx` 拒绝回退。上下文修饰类（`.cs-composerSend`、`.cs-attachBtn`、`.cs-draftSave`、`.cs-artifactAction`、`.cs-artifactDownload` 等）只调局部尺寸 / 排布；新增语义变体先改 kit、测试与 COMPONENTS，再同步本文件。
- `Card` 的 `.cs-surface` = 暖纸底 + 发丝边 + 14px 圆角 + `--cs-shadow-soft`；`.cs-roleCard` / `.cs-skillCard` / `.cs-briefReview` / `.cs-taskCard` / `.cs-conversationList` 等定义各自排布。图标危险态 `.cs-iconButton--danger` 只在 hover 换成错误色描边 / 浅红纸底。
- 扩展流程：加变体而不是复制页面类；补 `test/client-ui-kit.test.tsx` 分支测试与静态契约；更新 COMPONENTS / DESIGN；真实窗口重拍受影响页面；`pnpm verify` 全绿。

## 05 / Layout Principles

- 220px 侧栏 + 居中主区：普通管理页 max-width 1180px、Bot 1120px；创作页 `max-width: none`，`.cs-shell.cs-shell--create` 全高 flex 工作区占满。`.cs-createTop` 约 92px（小号眉题 + H1 + 上下文条，窄屏可换行）；`.cs-createStage` 承载对话 / 审阅；`.cs-scroll` 水平内边距 40px（创作页除外）。
- 创作页单列全高：`.cs-shell--create .cs-scroll` → `.cs-createPage`（flex 列、`min-height:0`）→ `.cs-createTop` → `.cs-createStage` → `.cs-mainChat`（可滚动 `.cs-mainChatLog` + 底部 `.cs-chatComposer`）。任务入口在 `.cs-createTopActions`；任务 / 交付内容在 `Drawer` 的 `.cs-taskPanel`，主对话下方不再有常驻任务条；H1 / 上下文条在 `.cs-createTop`。
- 会话轨：`--cs-chat-rail: 960px` 被 `.cs-chatStream`、助手消息、`.cs-waitingStrip`、`.cs-chatComposer` 共用；`.cs-taskPanel` 只存在于任务 Drawer 内（宽度 100%，不参与主会话轨）；`.cs-mainChatLog` 用 `scrollbar-gutter: stable both-edges`；composer 宽度 `calc(100% - 64px - 2 * var(--cs-chat-scrollbar))`，`--cs-chat-scrollbar: 15px`。审阅走 `Modal`（`wide` 840px），不是把主区切成第二套全宽审阅页；旧 `.cs-createStage--review` / `.cs-briefArea--full` 不再由当前页面渲染，样式只作历史遗留。
- 管理页：Bot 两列纸卡；Skill 256px 库 + 详情（<=1120px 232px），860px 以下单列，Skill 库链接横向滚动；留白为节奏服务（正文 / 表单 60–78ch；区块 14–36px；卡片内 16–28px）；一屏一个主 CTA。
- 响应式断点：1120px（Skill 侧栏变窄）、1040px（创作页 24px 内边距）、860px（全局侧栏变横向顶栏；创作壳保持全高；页面与网格单列；composer 折行；弹窗 wide 100%）、760px 创作页 16px 内边距 / H1 折两行 / 上下文条换行 / Drawer 440px、620px（内边距与 footer 再收窄；任务书 footer 列排）。`@media (max-width: ...)` 规则随 `styles.ts` 维护。

## 06 / Depth & Elevation

- 浅纸卡（composer、任务书、Bot 卡、Skill 详情、任务卡）用低阴影 `--cs-shadow-soft`（0 1px 2px + 0 16px 36px -28px），hover 才略微增强；不堆叠大投影。
- 弹窗 / Drawer 用 `--cs-shadow`（0 28px 64px -24px + 低层 2px 8px）；toast 深墨胶囊；遮罩暖墨 46% + blur 6px。阴影只表示「离开画布」。
- 圆角家族：输入 / 按钮 10px（小按钮 9px）、卡片 14px、大卡 / 弹窗 16px、内嵌区 8–12px、状态 / 选择 chip 999px；不在同一元素上混用方角与胶囊。1px 发丝边与背景明度负责主要层级。

## 07 / Do's and Don'ts

### Do

- 先给用户明确的下一步：在标题下的上下文条选 Bot → 写想法 / 加附件 → 发送 → 和 Bot 直聊 → 任务书待确认 → 审阅并开始 → 同会话执行 → 完成 → 继续修改。一屏一个主任务。
- 把真实写入路径讲清楚：任务书由 Bot 在会话里调用 `creator_studio_brief_save` 保存，用户点击「开始创作」后才执行；Skill 只由 Agent `creator_studio_skill_save` 或上传写入；所有 Studio 状态只经 `StudioEngine.dispatch`。
- 让不可用状态可理解：未选 Bot 不能发送；已开始的对话 Bot 锁定；有待确认 / 执行中任务不能归档；Bot 仍被对话引用 / 最后一个 Bot / Skill 仍被绑定 / 附件超限 / 上传校验失败等都有明确中文原因与出路。Bot 未配置模型不是错误，是「跟随 DSH 默认模型」。
- 用短中文、具体动词、真实对象名。说明只出现在帮助决策的位置：页头一行、字段标签、占位符、tooltip、`aria-label`、错误与确认 hint。内容（Bot 设定、任务书、Skill 原文、交付文件）优先于装饰。
- 通用次级动作优先图标（附件、清空、在 DSH 中打开、预览 / 下载交付文件），保留 `aria-label` 与 `title`；任务书、发送、审阅并开始、开始创作、取消、删除、对话 / 新对话、保存等主操作 / 有歧义动作保留文字。
- 统一复用 token 与 kit；新增样式先改本文件、COMPONENTS 与 design-contract，再改代码。
- 每次页面 / 样式 / 文案改动后：`pnpm design:check`、`pnpm verify`，然后在真实 DSH Desktop 窗口重拍、逐张人工复核、写入当前 manifest 与 UI-ACCEPTANCE。当前 v0.24.0 证据见 [v0240-manifest.json](docs/screenshots/v0240-manifest.json)；v0.23.0 及更早的 Skill / Bot 与页面证据保留为历史；后续可见改动必须同步替换受影响截图并更新当前 manifest。

### Don't

- 不要恢复旧版内容库、审稿、导出 ZIP、素材库、独立媒体库、主 Bot 总控、工作台 Drawer、主 Bot 模型位、审批 / 发布确认卡或 `main.*` 动作 / 工具。四个生成 Skill 与 DSH 原生媒体工具负责生成，产物在会话 `outputs/`。
- 不要在 UI 里给 Skill 名称 / 正文编辑表单，也不要另开独立任务书 / 执行会话；同一个对话只有一条 DSH 会话，任务书与执行都在里面完成。
- 不要把附件或生命周期状态扩展成稿件存储 / 素材库 / 审批流；删除对话不删除 DSH 会话、附件、`briefs/` 或生成文件。
- 不要用静默回退的离线模板 / 一次性 LLM 冒充 Agent；不要篡改真实工具保存结果；无 DSH `attachments` 时不要伪造附件成功。
- 不要新增第二套页面主题、重复 hex、随机混用圆角 / 描边家族、彩虹底、渐变球、玻璃拟态或大面积高饱和色；不要用隐藏标签代替清晰；不要恢复平台选择器、固定可选 Bot / 平台控件、composer 模型位 `MainModelPicker`、`MainQuestionDialog` 旧组件名或 `MainApprovalList` / `MainJobList`。
- 不要把设计规范、字段解释或操作教程铺到正常界面上；同一信息不要重复四次。
- 不要把 jsdom、尺寸检查或旧截图当成真实窗口验收；不能用旧版本截图冒充当前版本的证据。

## 08 / Responsive Behavior

- `>1120px`：220px 侧栏 + 主区；创作页全宽全高，会话轨 960px，内容左右留 32px；对话 Drawer 覆盖右侧 460px；Bot 两列；Skill 库 256px + 详情；A/B 文件差异 196px 列表 + 行级 diff。
- `<=1120px`：Skill 232px + 详情；普通页内容随窗口收窄；`<=1040px` 创作页 24px 内边距、顶栏 24px。
- `<=860px`：全局侧栏变横向暖炭顶栏（品牌文字隐藏，徽标隐藏但 `aria-label` 保留）；创作页保持 100% 高度、顶栏折行；Bot / Skill 网格单列；Skill 库单列且工具栏保留、列表横向滚动；Bot 表单单列且 Skill 多选区限高滚动；composer 工具栏折行；弹窗 wide 100%。
- `<=760px`：创作页顶栏折行、H1 折两行、上下文条换行、log / composer 左右 16px、用户气泡最大宽 88%、Drawer `min(440px, 100%)`、审阅 footer 可列排。
- `<=620px`：弹窗内边距 16–18px；任务书 / 预览 footer 列排、按钮可伸展；Bot 卡内边距收窄；记录元数据分隔点隐藏。
- v0.24.0 当前影响页真实窗口基线为 1512×874 点（CUA 原始 2693×1557，裁后 2193×1557）；官方 v0.24.0 包合成对话 4 张截图（create-context / skill-library / domain-bot-editor / harness-bot-editor）与逐图哈希见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) / [v0240-manifest.json](docs/screenshots/v0240-manifest.json)。v0.23.0 及更早截图保留为历史。只验收桌面宽度，窄窗 / 移动响应式仍由 CSS 媒体查询与 jsdom 回归覆盖，不能据此宣称已手测。

## 09 / Agent Prompt Guide

- 开始 UI 工作前先读本文件、[docs/COMPONENTS.md](docs/COMPONENTS.md)、[docs/USAGE.md](docs/USAGE.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)，再看 `src/client/ui-kit.tsx`、`core.tsx`、`pages-create.tsx`、`pages-studio.tsx` 与 `styles.ts`。原子控件从 kit 解构，不绕开 v0.6 层重复定义。（[docs/UX-REVIEW.md](docs/UX-REVIEW.md) 是历史复盘，只作背景。）
- 运行时 token 只在 `.cs-shell` 顶部；`--cs-font-display` 用于衬线标题，`--cs-font-ui` 用于正文；v0.6 全站覆盖层在 `styles.ts` 末尾 `/* v0.6 — warm paper & moss ink */`，旧层暂留作回滚信息、不再新增。
- 新 UI 必须同时有空态、加载态、错误态、禁用态、键盘 focus 与 `aria-label` / `title`；修改交互同步 jsdom 测试与真实 DSH 窗口截图。不要把「写了 CSS」当完成。
- Agent 写回工具：`creator_studio_brief_save` / `creator_studio_skill_save` / `creator_studio_execution_complete`；媒体生成走四个 `creator_studio_*_generate`；手动上传走 `skill.upload` → `prepareUploadedSkillFolder`；所有 Studio 状态只经 `StudioEngine.dispatch`。
- 当前 UI 主要类：`.cs-createPage` / `.cs-createTop` / `.cs-createHeading` / `.cs-createTitleRow` / `.cs-createEyebrow` / `.cs-createTitle` / `.cs-createContext` / `.cs-contextGroup` / `.cs-contextSkillDetails` / `.cs-contextSkillSummary` / `.cs-contextSkillPanel` / `.cs-createStage` / `.cs-mainChat*` / `.cs-chatStream` / `.cs-chatMsg` / `.cs-chatMeta` / `.cs-chatAvatar` / `.cs-chatAuthor` / `.cs-chatBubble` / `.cs-chatFiles` / `.cs-chatComposer` / `.cs-chatComposer--start` / `.cs-composerInput` / `.cs-composerBar` / `.cs-composerControls` / `.cs-composerActions` / `.cs-botPicker` / `.cs-botSelect` / `.cs-botSelect--missing` / `.cs-botPrompt` / `.cs-attachBtn` / `.cs-draftSave` / `.cs-composerSend` / `.cs-taskPanel` / `.cs-taskList` / `.cs-taskCard` / `.cs-taskTop` / `.cs-taskHeading` / `.cs-taskControls` / `.cs-taskActions` / `.cs-deliverables*` / `.cs-artifact*` / `.cs-briefPreview*` / `.cs-briefReview` / `.cs-briefTitleInput` / `.cs-briefEditor` / `.cs-briefIdea` / `.cs-briefFiles` / `.cs-briefFoot` / `.cs-briefHint` / `.cs-ask*` / `.cs-conversation*` / `.cs-drawer*` / `.cs-workbenchMemory` / `.cs-md*` / `.cs-composerModel*` / `.cs-composerSkill*`。旧 `.cs-sessionModelPicker` / `.cs-sessionModelMenu` / `.cs-mainChatWelcome` / `.cs-createWorkspace` / `.cs-createRail` / `.cs-briefArea--full`（当前不再渲染）等只作历史遗留，不得作为当前依赖恢复。
- **任何「页面完成」结论必须引用 UI-ACCEPTANCE 中当前版本的截图、manifest 哈希与逐页判定。** v0.24.0 的当前证据以 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 顶部 v0.24.0 节与官方 [v0240-manifest.json](docs/screenshots/v0240-manifest.json) 为准；v0.23.0 及更早证据只作历史。未在该节列出的边界（待回答弹窗、归档保护、窄屏 / 深色 / 英文 / 读屏等）仍不算已手测。

## 10 / 页面完成门禁

**页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。** 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。每次页面 / 样式 / 文案或交互改动，必须在 build 后重新进入真实 DSH 窗口，截图保存到 `docs/screenshots/`，并在 `docs/UI-ACCEPTANCE.md` 写明通过 / 有条件通过 / 不通过、剩余问题与尚未验证范围。没有真实截图和判定记录的页面不算完成。

截图只保留雕龙阁区域（从真实 DSH Desktop 窗口裁掉 DSH 外部侧栏，不包含私人会话名、账号或其他产品内容）；当前验收环境记录为 DSH Desktop 浅色 / 简体中文 / 桌面宽度。每个 manifest 记录截图尺寸、内容复核标签与 SHA-256。**哈希与尺寸只能防止「复核后被掉包」，不替代逐张看图与人工复核。v0.24.0 的当前截图 / manifest / 官方包哈希见 [v0240-manifest.json](docs/screenshots/v0240-manifest.json)；v0.23.0 及更早的截图保留为历史；新增或替换截图时必须更新 manifest 与 UI-ACCEPTANCE。**

## 11 / Known Gaps（不是通过项）

- v0.19.0 真实窗口已验收：空态未选 Bot、选 Bot 发送与锁定、对话 Drawer 生命周期（重命名 / 归档 / 恢复 / 空白对话删除确认）、任务书预览 / 审阅 / 编辑、同会话执行 / 完成、交付 Markdown 预览、同会话继续修改与官方包 follow-up（见 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)）。**尚未手测**：`BotQuestionDialog`、待确认 / 执行中归档保护、正在回复中禁用、下载保存文件、图片 / 文本预览、归档后隐藏交付、附件 / 媒体 / Skill 同步、错误态、窄屏 / 深色 / 英文 / 键盘与读屏全流程；这些由自动化或静态约束覆盖，不能算已手测。
- 窄屏 / 深色 / 英文 UI、键盘与读屏全流程手测未在 v0.19 覆盖；固定浅色主题没有深色模式。
- 真实模型调用只验证了「大模型研究」（`model: null` 跟随 DSH 默认）一条真实 DSH 原生会话的任务书 / 执行 / 完成后继续修改与官方包 follow-up；未记录精确 provider / model、token 与费用，未重跑多模型 / 推理等级路由；真实长任务不做跨机器 SLA、成本账本或并发竞态证明。
- 附件依赖 DSH `attachments` 服务；服务缺失时上传与带附件启动被阻断。图片能否被模型直接理解取决于多模态能力，其他文件由模型按需读取。
- Skill 上传 ZIP 的客户端限制（3 MB / 40 条目 / 单条 512 KB / 解压 2 MB）与 Host 校验沿用以来的约束；v0.19 的自动化覆盖以当前测试为准（见 TESTING）。
- 生命周期状态在本地 SQLite `studio.db`，不跨设备同步；长期记忆在 MemOS 官方插件自有数据中；不保存最终稿件，也不删除 DSH 会话、附件、`briefs/` 或生成文件。
- Bot 模型目录与推理等级由 DSH 提供；目录读不到时 Bot 编辑弹窗保留已保存的「当前配置」并允许清回 DSH 默认。真实多模型 / 推理等级路由未在 v0.19 重新逐一验证。
- v0.20.0 官方包真实窗口验证了 composer 模型 / Skill 显示、模型与推理等级菜单、High 覆盖的持久化与恢复 Bot 默认；**未发送付费模型消息**，因此 High / 自定义 / 显式 DSH 默认 route 的真实模型输出与执行路由未实测；加载 / 失败 / 重试 / 空目录、开始后锁定、键盘 / 读屏 / 窄屏 / 深色 / 英文等由自动化覆盖，不算已手测。
- v0.21.0 官方包真实窗口只读验证了 Skill 库 8 / 8、Bot 列表 5 个与两个 Bot 编辑弹窗的 1 / 8、3 / 8 已选状态；**未发送模型消息**，未保存 Bot 编辑，未运行任务书 / 执行 / 媒体 / 附件 / MemOS / Skill A-B / Skill 同步。缺内置时的旧库补齐与用户版本保留由自动化覆盖；窄屏 / 深色 / 英文 / 键盘与读屏全流程仍不算已手测。
- Skill A/B 的评审结果由模型生成，不是绝对质量分；其运行结果 / 评审范围以当次会话为准。

## 12 / 历史记录（≤v0.18，仅存档，不再指导当前实现）

以下旧设计段落已被 v0.19.0 的 Bot 直聊替换，**不再是当前规范**；不要按它们实现或断言当前界面。更早的「主 Bot 总控 / 主 Bot 会话与模型位 / 工作台 Drawer / 主 Bot 确认卡 / 多任务 v0.14 对话 / 平台页与格式 Skill / Skill A/B 文件差异 / 执行中补充」等设计记录见 git 历史、[docs/UX-REVIEW.md](docs/UX-REVIEW.md)（v0.6 历史复盘）与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 的旧章节与 `docs/screenshots/*.json`。

- **v0.18.x**：全局导航 创作 / Bot / Skill；平台对象删除，3 个可选格式 Skill 承载平台规范；主 Bot 是创作页唯一对话，`main.chat` / `main.task.*` / 审批卡 / 工作台 Drawer 仍在。
- **v0.17.x**：主 Bot 执行中补充走 `main.task.revise` + `steer`；绑定-only Skill 装配；卸载关闭 DB；图片预览 footer 使用带文字的 `ButtonLink`。
- **v0.16.0**：Skill A/B 文件差异（A → B）。
- **v0.15.0 / v0.14.0**：紧凑 Bot 表单、Skill 库搜索 / 分类；主 Bot 多对话 Drawer 与生命周期。
- **v0.13.x**：主 Bot 会话工作区、安全 Markdown、工作台 Drawer、主 Bot 模型位、按需 `ask_user_question` 与任务与交付卡。
- **v0.10.0–v0.12.x**：主 Bot 总控、SQLite + Drizzle 终态、唯一创作入口与主 Bot 对话 composer。

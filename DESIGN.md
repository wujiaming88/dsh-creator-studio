---
version: 0.2.0
name: creator-studio-design-retool-warm
description: "Creator Studio 终态视觉规范：Retool 式暖炭与骨白。深炭导航、骨白工作画布、发丝方格、轻字重展示标题、方角数据格与极少量 sky / send-blue。规范以 src/client/styles.ts 的 v2 运行时 token 为准。"
reference: "https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/retool/DESIGN.md"

colors:
  canvas: "#e9ebdf"
  surface: "#f4f4ee"
  surface-2: "#dfe0d4"
  overlay: "#1c1c1b"
  border: "rgba(21, 21, 21, .16)"
  border-strong: "rgba(21, 21, 21, .3)"
  ink: "#151515"
  ink-muted: "#64645d"
  brand: "#151515"
  on-brand: "#f5f6f0"
  success: "#245f45"
  warn: "#7a4f1e"
  error: "#9d3e2e"
  idle: "#77776e"
  charcoal: "#151515"
  charcoal-raised: "#242424"
  charcoal-hairline: "#3f3f3d"
  bone: "#e9ebdf"
  bone-muted: "#b6b8af"
  sky: "#d8e6f3"
  send-blue: "#518dd2"

typography:
  display:
    fontFamily: 'Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: "clamp(36px, 3.5vw, 52px)"
    fontWeight: 330
    lineHeight: 1.05
    letterSpacing: "-0.045em"
  page-title:
    fontSize: "clamp(36px, 3.5vw, 52px)"
    fontWeight: 330
    lineHeight: 1.05
    letterSpacing: "-0.045em"
  detail-title:
    fontSize: "clamp(32px, 3.4vw, 46px)"
    fontWeight: 360
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  focus-title:
    fontSize: "clamp(30px, 3.1vw, 44px)"
    fontWeight: 360
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  section-title:
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  card-title:
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  reading:
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.95
  meta:
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.55
  button:
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.2

rounded:
  square: 0px
  hairline: 2px
  modal: 4px
  pill: 999px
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
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    minHeight: 38px
    padding: 9px 16px
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    borderColor: "{colors.border-strong}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    minHeight: 38px
    padding: 9px 16px
  card:
    backgroundColor: "color-mix(surface 48%, transparent)"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.hairline}"
    padding: 26px
  text-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.hairline}"
    height: 40px
  modal:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.bone}"
    borderColor: "{colors.charcoal-hairline}"
    rounded: "{rounded.modal}"
    width: "min(560px, 100%)"
  focus-panel:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.bone}"
    rounded: "{rounded.hairline}"
    minHeight: 322px
  inspector:
    backgroundColor: "{colors.charcoal-raised}"
    textColor: "{colors.bone}"
    rounded: "{rounded.hairline}"
    padding: 26px
  nav-item:
    textColor: "{colors.bone-muted}"
    rounded: 10px
    minHeight: 40px
  status-badge:
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "0"
---

# Creator Studio Design System · v2

> 本文件是 Creator Studio 的**唯一视觉与交互规范**。v2 选择 **Retool · 暖炭与骨白**，完全取代 v0.1 的“暖纸 + 钴蓝 + 大圆角卡片 + 解释文案”方向。
> 视觉参考：[VoltAgent/awesome-design-md · retool](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/retool/DESIGN.md)。只参考其原则与本项目的本地化取舍，不照搬其产品文案或字体资产。
> 实现：`src/client/styles.ts` 顶部 `.cs-shell` token 与末尾 v2 覆盖；`src/client/pages-content.tsx` / `pages-studio.tsx` 负责页面结构与状态；`src/client/factory.tsx` 负责壳层；`src/client/core.tsx` 负责可访问基础组件。
> 页面完成、截图证据与逐页判定：`docs/UI-ACCEPTANCE.md`。**没有真实截图和判定记录的页面不算完成。**

## 01 / Visual Theme & Atmosphere

**产品**：DeepSeek Harness 内的自媒体内容工作台。用「模型与渠道」里选择的 DSH 已配置文本模型生成，再进入本地规则审稿、人工确认与导出；Skill 库另带四个可真实调用火山方舟的初始媒体 Skills（Seedream 图像、Seedance 视频、Seed Audio 音频、Seed3D 3D）。**工作流始终在当前 DSH 中运行；执行环境与 Agent 绑定在岗位上，工作流节点只引用岗位并只读继承。** 当前只开放 DSH Agent Presets；本地 / 远端 Claude Code、Codex 是后续适配器。

**核心气质**：Retool 式暖炭与骨白编辑台。深炭侧栏压住整个界面，骨白画布上的 64px 发丝方格提供工具感；信息像数据板一样以细线、编号、数字和留白组织。几乎不用圆角卡片、渐变或投影，层级靠**暖炭 / 骨白 / 抬升炭面**三种明度与 1px 发丝线建立。

**高级感来自克制，不来自装饰**：轻字重的大标题、紧字距、一行标题就能说清当前重点；深炭焦点面板承载“现在等你处理什么”；列表行以细线和合理留白分开。绝不回到营销 hero、指标卡片墙、满屏粉彩小标签或成段的小字说明。

**气质标记**：

- 暖炭 `#151515`、抬升炭 `#242424`、骨白 `#e9ebdf`、骨白纸面 `#f4f4ee`；不为追求“更白”而扩大到纯白。
- 极少量 sky `#d8e6f3` 只做冷调提示（过期标签、焦点面板的微光、少量链接 / hashtag 的 send-blue `#518dd2`）。
- 展示标题 330–380 字重、负字距；小标签与元信息保持 12px，且数量少。
- 胶囊只用于按钮与小状态；卡片、输入框、数据槽为 2px 方角；无卡片阴影、无玻璃拟态堆叠。
- 深色只出现在创作流检查器、模态框和素材预览台；总览已改为骨白底上的指标、看板与数据列表，深色不再承担「焦点」装饰。
- 状态使用「小圆点 + 文字」而非彩色药丸。能力边界用状态和选择器直接表达，不靠堆解释段落。

**不要做**：旧 v1 的暖纸底 / 钴蓝按钮 / 17–26px 大圆角 / 4 个指标卡 / 「把一个好选题，走完整个流程」营销 hero / 每张卡下面一段小字说明。

## 02 / Color Palette & Roles

运行时 token 全部定义在 `src/client/styles.ts` 的 `.cs-shell` 顶部。**页面只能引用 `--cs-*` 语义 token**；v2 不读取 DSH 默认主题变量，固定浅色暖炭 / 骨白。`.cs-modal` 与 `.cs-flowInspector` 局部重映射相同语义变量，从而复用按钮 / 输入 / 徽章样式并得到正确的深底对比。

| 语义 | 运行时 token | 值 | 角色 |
| --- | --- | --- | --- |
| Canvas / bone | `--cs-bg` | `#e9ebdf` | 工作画布、骨白字（深底上下文复用 `--cs-ink-bone`） |
| Surface | `--cs-surface` | `#f4f4ee` | 骨白纸面、输入、卡片的 48% 透明混合 |
| Surface 2 | `--cs-surface2` | `#dfe0d4` | 次级填充、hover 表面 |
| Overlay / ink | `--cs-overlay` / `--cs-ink` | `#1c1c1b` / `#151515` | 模态底、侧栏、焦点面板、主按钮 |
| Ink raised | `--cs-ink-surface` | `#242424` | 深色创作流检查器 |
| Hairline | `--cs-border` | `rgba(21, 21, 21, .16)` | 主区 1px 发丝线、输入边框 |
| Hairline strong | `--cs-border-strong` | `rgba(21, 21, 21, .3)` | 次按钮、hover 与强调边界 |
| Ink text | `--cs-text` | `#151515` | 主文字 |
| Ink muted | `--cs-muted` | `#64645d` | 元信息、次说明、占位 |
| Bone text | `--cs-ink-bone` | `#e9ebdf` | 深底主文字 |
| Bone muted | `--cs-ink-muted` | `#b6b8af` | 深底元信息 / 次级文案 |
| Charcoal hairline | `--cs-ink-border` | `#3f3f3d` | 深底边界、分栏线 |
| Brand | `--cs-brand` | `#151515` | 单色主强调：主按钮、focus-visible、选中态 |
| On brand | `--cs-on-brand` | `#f5f6f0` | 主按钮文字 |
| Success | `--cs-success` | `#245f45` | 已确认、通过、已保存 |
| Warn | `--cs-warn` | `#7a4f1e` | 待确认、需注意 |
| Error | `--cs-error` | `#9d3e2e` | 硬问题、失败、删除性状态 |
| Idle | `--cs-idle` | `#77776e` | 未开始 / 未连接 |
| Sky | `--cs-sky` | `#d8e6f3` | 过期标签底、焦点面板微光 |
| Send blue | `--cs-blue` | `#518dd2` | 链接 / hashtag / 少量信息状态，只做点缀 |

**透明的派生**：`--cs-brand-soft` = brand 7% 混 transparent；`--cs-brand-soft-strong` = 14%。卡片使用 `color-mix(in srgb, var(--cs-surface) 48%, transparent)`，让骨白画布与方格隐约透出。主区的悬停使用 text 色 4–6% 混合，而不是第二套蓝色。

**数据 tone**：渠道 / 角色仍可把数据里的 `color` 传到内联 `--cs-tone`，但 v2 只把它用于 6px 圆点、封面左侧 3px 色条、选中角色头像的字形颜色 / 底部细线；不再铺大面积渐变色。`sky` / `send-blue` 是唯一允许的额外色相。

**语义状态**：所有状态必须同时有点与文字（如 `● 待确认`）；不能只用颜色。焦点面板、深色检查器、深色模态中通过局部重映射变量自动得到 bone 文字、炭底与浅色状态色。

## 03 / Typography Rules

**字体**：不加载外部字体、CDN 或脚本。标题与正文使用 `Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`；代码 / Skill 编辑区使用系统等宽 `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`。Retool 参考使用 Saans / Px Grotesk；本项目以系统字体近似其轻字重和紧字距，不引入许可不明字体。

| 用途 | 规格 | 实现 |
| --- | --- | --- |
| 页面展示标题 | `clamp(36px, 3.5vw, 52px)` / 1.05 / **330** / `-.045em` | `.cs-viewTitle` |
| 详情标题 | `clamp(32px, 3.4vw, 46px)` / 1.08 / 360 / `-.04em` | `.cs-detailTitle` |
| 总览焦点标题 | `clamp(30px, 3.1vw, 44px)` / 1.12 / 360 / `-.035em` | `.cs-focusTitle` |
| 区块 / 列表标题 | 18px / 1.3 / 500 / `-.015em` | `.cs-sectionLabel`、`.cs-listHead h2` |
| 卡片标题 | 19px / 1.3 / 500 / `-.02em` | `.cs-cardTitle` |
| 正文 | 14px / 1.5 / 400 | `.cs-shell` 基准 |
| 母稿 / 渠道正文 | 15px / 1.95；渠道 14px / 1.9 | `.cs-masterBody`、`.cs-variantBody` |
| 元信息 | 12px；状态 12px / 500 | `.cs-metaText`、`.cs-badge` |
| 表单标签 / 按钮 | 12–13.5px / 500 | `.cs-fieldLabel`、`.cs-btn` |
| 展示数字 | 32px / 350 / `-.04em` | `.cs-focusStat strong` |

**排版与文案规则**：

- 标题要轻、紧、大；正文要小、短、可读。一个区域最多三层文字（标题 → 正文 → 元信息），正文以下只留真正需要读的元数据。
- **产品自己说话**：说明段落默认删除。页面副标题 `.cs-viewSub`、eyebrow、`.cs-cardSub`、`.cs-modalSubtitle`、`.cs-fieldHint`、角色描述 / tagline、旧渠道 / 模型长描述在 v2 中不再展示。边界只保留短标签、空态一句话或 `.cs-flowScope` 的单行说明（12px、最多两句）。
- 所有可见产品文案为简体中文；短句、动词开头；保留 `stable`、`Skill`、`DSH`、模型名等必要专名。中文与数字 / 英文之间保留半角空格。
- 禁止重新引入“AI 生成”“智能审稿”“可读性评分”这类不诚实形容词。审稿始终是规则校验；文本生成唯一路径是 DSH 模型，只有成功调用后才显示模型标签；种子示例标「示例内容」。

## 04 / Component Stylings

所有组件复用 `.cs-*` 与 `--cs-*`。以下为 v2 的当前契约：

### Buttons

- `.cs-btn`：胶囊（`border-radius: 999px`），高 38px，padding `9px 16px`，13px / 500，透明底 + `--cs-border-strong` 1px 边框，hover 边框变 ink、底变 6% ink；**无 translateY、无阴影**。
- `.cs-btn--primary`：暖炭实底 + 骨白文字，hover 到 `#0b0b0a` / `#f7f8f4`。每个决策区最多一个 primary。
- `.cs-btn--sm`：高 32px，padding `7px 12px`，12.5px，仍为胶囊。`.cs-btn--iconOnly` 38px 圆形。
- 深色面板内：`.cs-btn--bone`（骨白底 / 炭字）是 primary 等效；`.cs-btn--inkGhost`（透明 + 炭面边框 + 骨白字）是次按钮。普通 `.cs-btn` 在深色上下文自动变成浅字 / 浅边。
- `.cs-btn--subtle` 透明无边框低强调；`.cs-btn--danger` 用 error 语义色描边。disabled 统一 opacity .45 + not-allowed。
- 焦点可见由全局 `:focus-visible` 2px `--cs-brand` outline 保证；深底变量重映射后为骨白环。

### Surfaces / Cards

- `.cs-card`：2px 方角、1px hairline、透明 / 48% surface 混合、padding 26px、**无阴影**。详情主栏为大面板，右栏审稿 / 确认各一张小面板；总览不再用卡片墙。
- `.cs-focusCard`：暖炭底 + 右上角极淡 sky 径向微光、2px 方角、padding `30px 32px 0`、最小高约 322px。底部 4 格统计用 `--cs-ink-border` 竖线分隔；数字大于标签。
- `.cs-roleCard` / `.cs-mediaCard` / `.cs-channelCard`：不再是带影卡片；是顶部 / 底部一条 1px 线的数据列。角色只展示头像、姓名、绑定 Skill / 工具与编辑；角色长描述与 tagline 隐藏。
- `.cs-flowInspector`：抬升炭 `#242424`、2px 方角、padding 26px、sticky；局部语义变量映射成深色版本。左右布局中它是唯一的深色矩形。
- `.cs-cover`：暖炭底 + 左侧 3px `--cs-tone` 色条 + 骨白字形；`.cs-cover--big` 84px。小行封面 58px 左右；不使用彩色渐变。
- 空态 `.cs-empty` 保留标题、简短一句与单一行动；总览内空态 `.cs-empty--inline` 无边框、左对齐。

### Inputs / Forms

- `.cs-input` / `.cs-select` 高 40px；`.cs-textarea` 默认可 resize；边框 1px、2px 方角、骨白面。focus 只换 border 为 ink，不再有蓝色光圈。
- 标签 12px / 500，必填只靠按钮禁用来阻止空提交；租户内的错误仍用 toast 或弹窗内持久状态。
- 渠道选择 `.cs-choice` 2px 方角 + hairline；active 用净墨 2px 底边；真实 checkbox 保留。
- `skill` 文本域仍用 `.cs-textarea.cs-textarea--code` 双类选择器，**min-height: 360px**，等宽 13px / 1.8，骨白纸面，padding 18px。
- 新建选题：标题、简报、角度、创作流选择、渠道；主按钮文案「创建并生成」。**若选题创建成功但生成失败**：弹窗不关闭、不重复建题，切换到「选题已保存」状态，主按钮变「打开选题」；错误由全局 toast 展示，用户进入详情后可再次生成。成功才 `onCreated` 跳转。
- 编辑母稿 / 渠道稿 / 确认 / 模型 / 流程设置仍用同一整套 Modal，不新增第二套弹窗样式。

### Navigation & Shell

- `.cs-sidebar`：**228px** 宽、暖炭底、padding `26px 18px 18px`；顶部骨白圆标 + 白色粗体 `Creator Studio` + 低对比「自媒体工作台」。
- `.cs-newBtn`：骨白底、炭字、全圆胶囊、高 42px、右侧自绘 `→`；是侧栏常驻唯一主入口。focus-visible 仍可见。
- 导航项高 40px、10px 圆角（唯一允许的非胶囊软圆角之一）；默认 `--cs-ink-muted`；hover 骨白 7%；active 骨白 11% 底 + 1px 边框 + 骨白字。导航计数仍带单位；空计数不显示。
- 侧栏底部只保留一行「本地已保存」与绿色状态点；副文案隐藏，不放第二套状态卡。
- 顶栏 `.cs-topbar` 高 54px，左侧面包屑；右侧 `DSH 模型` pill 与圆形刷新按钮。busy 时显示「处理中…」，不隐藏旧内容。
- `.cs-page` **max-width: 1280px**；`.cs-scroll` padding `10px 40px 64px`；画布是 64px 的 3.5% ink 发丝方格。
- 页头 `PageHeading` 默认只有大标题与右侧操作；v2 通常隐藏 eyebrow / subtitle。不要在所有页面重复顶部 `新建选题` 与侧栏入口以外的营销文案。

### Status / Badges / Chips

- `.cs-badge`：无底色、无边框、无药丸；`::before` 5px 状态点 + 12px 文字；语义色只作用于文字与点。不要做彩虹标签。
- `.cs-chip`：不再是独立 pill；是 12px muted 文本 + 可选 tone 点 / 小图标，角色绑定与工具直接排成一行。
- `.cs-staleTag`：sky 底、深蓝灰字、全圆小标签，仅用于「需更新」；只在渠道 tab 与问题提示内出现。
- 状态词沿用 `PROJECT_STATUS` / `RUN_STATUS`；导航计数必须有单位（待处理 / 待发布）。

### Content Detail

- 顶部：返回圆章 + 轻字重标题 + 状态点 / 渠道 / 更新时间 / 模型标签；无副标题。种子示例显示「示例内容」，没有模型标签的历史项目不冒充 DSH 生成，不显示已被移除的本地模板选项。
- 5 段进度条仍由内容状态派生；完成圆点变实心 ink，当前为空心描边，错误用 error。步骤状态不是后台任务调度。
- 母稿：浅骨白大卡、无卡副标题；核心判断左侧 2px ink 竖线；正文 max-width 68ch、15px / 1.95。来源卡为数据列。无来源时只留一句短空态。
- 渠道：tab 为 13px 下划线式，active 2px ink 底线；tab 上有「需更新」sky 标签。渠道标题 21px / 480；右上放「重新生成本渠道」「编辑」胶囊按钮。
- **过期闭环**：母稿被编辑后所有渠道稿标记 `stale`，审稿产生 `stale_variant` 硬错误；不能确认。右侧醒目组件「渠道稿需要更新」显示数量 +「定位过期渠道」；当前渠道的「重新生成本渠道」按当前 DSH 文本模型只生成这一个渠道。全部重新生成并审过才能回到待确认。
- 规则审稿：卡标题直接叫「规则审稿」，不再有长副标题。分数环为 62px ink 圆环；不宣称模型质量评分。问题仍分硬问题 / 建议。
- 渠道素材：渠道稿标签区域下方是「渠道素材」托盘，标题旁是数量徽章，右上是「添加素材」小按钮；已绑定素材显示 42px 缩略图（图像为真实封面，其他按能力显示图标）、提示词一行、能力 / 首图标识与移除按钮。未挂载时是一整行虚线按钮「未挂载素材」，点击打开素材选择弹窗（按类型分段筛选、显示真实缩略图 / 模型 / 时间、已添加禁用、可用「去素材库生成」跳转）。绑定或移除会使旧确认失效，由 host 重新审稿并清除旧 `exportId`。
- 确认与导出：一张卡完成确认、导出、下载；已确认主按钮是「导出发布包」，不写长提示段。导出后先给全宽主按钮「下载完整发布包」ZIP，再列「发布包 v{版本}」及 N 个渠道 / N 个素材 / 时间；发布列表先列每个渠道 TXT 与其绑定素材下载（带字节数），再列发布清单；`【标题】` / `【正文（含话题标签）】` 由用户分别复制。JSON 只放在默认折叠的「版本校验记录（JSON）」里，不占据主下载入口；旧导出显示「旧版导出」与字节数 / 时间，只提供原校验包下载。确认绑定版本与导出引用，任何修改 / 重新生成 / 素材变更都会使旧确认失效并删掉旧 `exportId`。空 map / 无渠道的旧数据仍有 fallback 空态和错误 toast。

### Production Board / Asset Library

- **总览 = 生产看板**：页面标题「总览」+ 右上唯一 primary「新建选题」。第一行是 4 格 KPI 指标按钮：待处理（待确认 + 待修改）、待导出（已确认）、已导出、素材；每格有 label / 大号数字 / 一行 caption / 右上箭头，点击跳到对应项目或素材库；零值也保留可点，用于回到内容库或素材库。骨白底、顶部 1px ink 横线、格间 hairline，无焦点大卡。
- **五列阶段看板**：待生成 / 待修改 / 待确认 / 已确认 / 已导出。列头是 6px 状态色点 + 名称 + 数量，顶部 2px 状态色线；卡片是 2px 方角骨白卡，包含渠道 chips、标题（最多 3 行）、渠道数 / 素材数 / 审稿分（描边小圆角徽章）与箭头。卡片整张是按钮，不伪造拖拽改阶段。空列只显示一条破折号。最多 3 个渠道 chip，避免长内容溢出。
- **最近导出与动态**：下方两栏 `minmax(0,1.16fr) minmax(0,1fr)`；最近导出行含标题、`vN · N 个渠道 · N 个素材 · 相对时间`，有 `publishFiles` 的导出右侧有 ZIP 图标按钮；旧版导出标「旧版 JSON」且无 ZIP。最近动态用 22px 方框图标 + 单行截断文本 + 相对时间，项目动态整行可点。
- **内容库控件**：搜索框、渠道 `<select>` 与「列表 / 看板」分段控件同一行；下一行是状态 pills（带数量）。看板与总览复用同一个五列组件。窄屏时控件行换行。
- **素材库**：一级侧栏入口「素材库」。顶部「生成素材」primary；工具栏为「全部 / 图像 / 视频 / 音频 / 3D」类型分段控件（带数量）、「只看已使用」开关与结果数量。卡片网格桌面 3 列、≤1100px 2 列、≤800px 1 列；每张卡上方是 16:10 深色预览台（真实图像 / 视频 / 音频控件 / 3D 图示，左上能力标签），下方为模型 / 时间、2 行提示词、规格 / 大小、使用位置 chips（点击打开项目）与「用于项目 / 下载」按钮。未使用显示「未挂载到项目」；筛选为空给「清除筛选」，完全无素材给「生成第一份素材」。
- **共享控件**：`.cs-segmented` 为描边胶囊分段控件，active 为炭底骨白字，用 `aria-pressed`；`.cs-switch` 是真实 `role="switch"` + `aria-checked`，开启时轨道炭黑、白色滑块。两者沿用现有 token，不新增主题色。

### Models & Channels

- 页面标题「模型与渠道」，没有副标题或大段边界说明。顶部新增「工作流执行环境」区：一张 DSH 执行宿主卡（`cs-executionCard`，最大 680px），写明工作流始终在当前 DSH 中运行、DSH 按岗位的执行环境与 Agent 配置驱动；「岗位可绑定的目标环境」行显示 DSH、已连接 / 未连接、Agent Presets chips（`ptc · 默认`、`broken · 不可用` 等）与一条适配器边界短说明。环境未连接 / 目录为空时落在同卡内的短 scope 空态，不造 Agent。**不提供流程级环境切换**；账号 / 密钥 / 任意供应商 Key 不在此显示。
- 其下「文本模型」区只有一张 DSH 模型卡（`cs-engineGrid--single`，最大 680px，顶部 3px ink 内边线 + 「当前」标记）；有模型时显示 `模型名 · provider` 与「更换模型」，未选模型时显示「尚未选择模型」与「选择模型」，不再出现本地模板卡或切换按钮。
- DSH 文本模型选择弹窗在打开时调用 `model.catalog`，通过 DSH 的 modelController 目录读取 provider → model；目录不可用 / 空 provider / failures 都显示明确状态与禁用主按钮。保存调用 `model.text.save`，记录当前文本模型。
- 媒体模型档案接收图片 / 视频 / 语音 / 3D：标题、服务、模型 ID、端点、能力、凭据引用；`model.save` 以 revision 保存；有非空模型 ID 即标「已配置」，否则「未配置」。初次 seed 带入四个 Ark 真实模型档案（Seedream 5.5 / Seedance 2.5 Flash / Seed Audio 1.5 / Seed3D 2.0）；页面用「当前 / 已配置 / 未配置」徽章与模型档案标题表达，不再堆 helper 说明。凭据引用只显示引用名，不显示或回显密钥值；缺引用或未配置时给出明确空 / 禁态，不造成「已接入任意模型」的误解。
- 渠道规则块展示各渠道的标题 / 正文 / 标签限制与前两条规则。当前只读，不在 UI 中假冒可编辑。
- 顶栏 pill 固定显示 `DSH 模型`；模型页的文本模型卡显示实际选择或「尚未选择模型」。不再有本地模板 / 引擎切换入口。

### Flows

- 页面标题「创作流」，右上「新建选题 / 保存流程」；不保留旧 hero 大楼与说明卡。
- 流程选择器 + 版本行 vN（保存成功后 snapshot 更新）；名称可为内联样式输入。
- 六步列表：`01` 编号、步骤标题、岗位名 · 执行环境 / 人工闸门 / 系统导出；当前项为黑底骨白字数据行（无圆角、hover 轻微 ink 底），其余为 hairline 行。
- 右侧炭黑检查器：STEP 编号 + 轻字重步骤标题；标题、岗位、指令均可编辑；`↑ ↓` 只能调整前四步编辑阶段顺序，确认与导出固定在最后。岗位 select 下方是只读的「执行绑定（继承自岗位「…」）」小卡：环境 chip + Agent chip（无自定义 Agent 时为「默认 · {名字}」或「环境默认 Agent」）与一句「工作流始终在 DSH 中运行；DSH 按岗位绑定的执行环境与 Agent 调度」。**节点中没有环境 / Agent 选择器**，不把岗位绑定复制成节点字段。检查器底部用 chips 表示步骤读取范围：本步骤指令、当前岗位、该岗位绑定的 Skills；未绑定岗位不显示执行绑定；人工确认 / 系统导出显示锁定闸门 chip，不写长解释句。保存校验仍在 host：六种 kind 各一次、标题非空、role 存在、instruction ≤2000。**不支持增删阶段或更改系统节点语义**。
- 最近运行：hairline 行，标题 + 时间 / 渠道数 / 流程名 + 模型标签 + 状态点；不再显示已删除的引擎字段；步骤状态 chips 不再有底色，错误 / 活动用前缀点与字重区分；点击打开内容。
- 保存成功由 snapshot 的 revision 驱动，保存中禁止重复；保存失败保留 draft。

### Roles / Skills

- 岗位：无 long description；头像 44px 圆形深炭骨白字 + 3px 数据色底边，姓名 18px / 500；姓名下方第一行是执行环境与 Agent 两个 muted chips（如 `DSH`、`默认 · ptc` / `standard`），再接 Skill / 工具行；底部只保留右下编辑按钮，版本 / 使用步数等副信息不在卡片里堆字。编辑弹窗保留说明与 tagline 字段供 DSH 模型读取。没有岗位时只留标题 + 新建按钮。
- 岗位编辑器保留名称、标签、说明、指令、绑定 Skill、工具；在名称 / 一句话职责之后加入两列表单：`岗位执行环境` select（当前只有 `DSH`，未连接时标「未连接」）与 `岗位 Agent` select（第一项「默认 Agent · {默认名}」/「环境默认 Agent」，列出当前环境 Agent Presets，`broken` 项 disabled 并标「不可用」，已保存但不在目录中的 Agent 保留「当前配置」选项）。切换环境重置 Agent 为默认。下方一条 `.cs-flowScope` 说明：「工作流始终在 DSH 中运行；DSH 会按这里绑定的执行环境与 Agent 调度这个岗位。当前先保存岗位绑定，逐节点 Agent 调度尚未接入。」保存 payload 带 `execution: { environmentId, agentId }`。说明 / tagline 作为供 DSH 模型读取的结构化配置仍可编辑，但列表里不堆字。角色指令、绑定 Skill 的 stable 文本和工具会影响 DSH prompt。
- Skill 列表：左边 268px 宽，顶部 ink hairline，选中项左侧 3px ink 条、图标黑底骨白；无说明段。页头与列表之间有「全部 / 文本 / 媒体」分段筛选（带数量），筛选结果为空给「没有匹配的 Skill」和清除按钮；切换筛选会自动把编辑区重置到首个可见 Skill 的草稿。右侧编辑器标题 28px / 420，按钮横排；保存草稿为普通按钮，发布 stable 为唯一 primary，回滚为普通。
- Skill 文本域 `min-height: 360px`。底部一行简短边界：文本 Skill 显示「DSH 读取 stable · 本地预览只统计字符与列表项」；媒体 Skill 显示「{能力}模型档案」chip + 「文本作为使用说明」。不再写长说明段。
- 本地预览模态保留：只统计字符与以 `-` 开头列表项，不调用模型、不写项目；标题「本地预览」，没有长 callout。真实 DSH 会话调试仍未接入。
- 版本列表仍展示 vN、备注、时间与当前 stable 徽章（状态点样式）。
- 初始媒体 Skills 在列表与编辑器用同一套图标 / 版式，另标「初始媒体 · 图像 / 视频 / 音频 / 3D」。选中它们时右侧操作区隐藏「本地预览」并改为唯一 primary「生成媒体」；没有可用模型 ID 时在弹窗内一行提示先到「模型与渠道」配置。底部说明继续只讲 Skill 读取边界，不写营销文案。导入、裁切等限制保留在 README 与本文件 Known Gaps，不在产品界面重复说明。
- **媒体生成弹窗**：沿用深色 `.cs-modal--wide`，标题是 Skill 名称；元信息行左侧为能力图标 + `模型名 · ark`，右侧为「官方文档」文字链接。表单字段是深色 textarea「提示词」/「口播文本」，或 3D 的「参考图 URL」单行输入；下面一行 muted 固定参数说明（图像 2K PNG 无水印；视频 720p 16:9 5 秒；音频 WAV；3D medium OBJ ZIP）。主按钮在 foot 右侧，名称是「生成图像 / 生成视频 / 生成音频 / 生成 3D」，空输入或 3D 缺 URL 时禁用。
- **媒体结果卡**：放在弹窗 body 底部、与表单同宽，1px `--cs-ink-border` 深色边、无圆角、无新配色。顶部左侧状态「正在生成… / 生成完成 / 生成失败」、右侧模型名；图像使用受 max-height 限制的 `<img>`，视频 `controls`，音频 `controls`，3D 只有文件包卡片（不伪造预览）。结果元信息一行显示尺寸 / 时长 / 格式 / 大小；主下载是带下划线的文字，可访问名称明确（「下载原文件」或「下载 3D 压缩包」）。结果较长时由弹窗 body 内滚动，不撑破视口；不能把预览图裁成变形。历史记录是同一媒体 Skill 的顶部横向 chip / 按钮，能切换旧结果；pending 时自动刷新并在完成后停表，另提供「刷新状态」按钮，失败直接显示原因，不用假进度。

### Modals & Overlays

- `.cs-modalBackdrop`：52% 近黑蒙层 + 5px blur，仅用于模态背景，不是主视觉玻璃拟态；`prefers-reduced-motion` 禁用入场。
- `.cs-modal`：宽 `min(560px, 100%)`、`.cs-modal--wide` `min(720px, 100%)`、max-height `min(86vh, 860px)`、2px 方角（移动 / 小于 620 时 4px）、深炭底 `#1c1c1b`、1px `#3f3f3d` 边框、`0 32px 100px rgba(0,0,0,.42)`。局部变量的文字 / 边框 / 输入 / 状态色全部重映射成深色主题的骨白版本。
- head padding `26px 28px 0`，body `22px 28px 8px`，foot `18px 28px 26px`；body 内部滚动。标题 24px / 380。
- 保留：`role="dialog"`、`aria-modal`、`aria-labelledby`、焦点环、Esc、遮罩点击关闭、卸载恢复焦点；关闭为真实按钮并有名称。
- 弹窗按钮主右次左；危险 / 保存 / 取消语义清晰。保存失败保持打开与输入不清空；新建失败提示与「打开选题」留在同一深色表单。
- 含信息提示的空态在 modal 中用 muted 小字（最多一行 / 一句）；不做白卡套深卡。

### Feedback / Empty / Loading

- 加载屏标题 15px / 500、说明 12.5px；spinner 用 ink / 骨白自适应。
- 空态：标题 18px / 450、说明 13px muted，最多一个动作；能区分「没有内容」「没有匹配筛选」「这个渠道还没有稿」等具体状态。
- Toast 保持胶囊、深炭底骨白字与 error 边框变体；3.6s 自动消失，成功 / 错误具体文字。错误 toast 不会因为新建失败跳转而丢失：失败时留在表单并使用「选题已保存」状态。
- 所有破坏性 / 保存操作失败都保留当前输入与弹窗。

### Data / Provenance

- `Run` 记录 `workflowId / workflowName / workflowRevision / engine / modelLabel`；步骤状态由内容状态派生，不宣称后台调度。
- 导出包 `baseBundle` 新增完整的 `workflow` 快照与 `generation`（engine、workflowRevision、provider、model、modelLabel、usage、generatedAt），hash 覆盖它们；`generator` 是 `studio-local-template-engine` 或 `dsh-llm`。
- `publishFiles` 保存 manifest 与渠道 TXT 的 key / kind / label / 文件名 / 字节数；TXT 正文不写入 `studio.json`。渠道 TXT 保留已确认正文，标签只补缺失项（已在末尾标签行时并入该行）、不重复；清单包含确认信息、字数 / 标签数、复制步骤与「不含未绑定媒体、不自动发布」的边界。
- DSH 模型是一次性 `llm.stream` 调用；不写入 DSH Session 日志，也不等于真实 DSH Agent Session / Skill 调试会话。凭据由 DSH 管理，插件只保存 `{provider, model, label}`，永不保存 key。
- 媒体记录 `MediaGeneration` 保存 Skill / capability / 模型 / prompt（3D 另存参考图 URL）/ status（pending | succeeded | failed）/ taskId / 本地文件 / MIME / bytes / 宽高 / durationMs / usage / error 与时间戳；成功产物在 `<root>/media/`，下载 URL 只在生成 / 轮询当次使用，不把带签名的临时地址写入导出包或文档。媒体调用只用 DSH 凭据引用名（默认 `ARK_API_KEY`，由 DSH 凭据服务解析），不保存密钥值；usage 是服务返回的快照，不冒充账单。视频 / 3D 的后台任务由用户在弹窗内刷新，不是宿主常驻调度。
- 审稿始终由本地确定性规则执行；模型 prompt 会带上 workflow 中调研 / 母稿 / 渠道 / 审稿步骤的指令，但不会把模型结论冒充规则分。

## 05 / Layout Principles

- **节奏**：4px 基础单位；主要用 8 / 12 / 16 / 20 / 28 / 40px。页面外层左右 40px，顶栏 54px，页面标题区下方约 30px；卡片 padding 26px（单列 / 移动 18–20px）。不要随意引入 13–17px 的新内边距。
- **外壳**：暖炭侧栏 228px + 主区 flex；主区背景骨白 + 64px 细格；顶栏 54px；滚动仅在 `.cs-scroll`（移动端壳层纵向）。`.cs-page` max-width 1280px，不撑满超宽视口。
- **总览**：标题区之下是 `repeat(4,1fr)` KPI 横条（无卡墙）；其下「生产看板」为 `repeat(5,minmax(0,1fr))` 五列；再下方 `cs-overviewFooter` 为 `minmax(0,1.16fr) minmax(0,1fr)` 的最近导出 / 最近动态。指标和卡片不做巨大空白；KPI 数字 34px / 330，卡片最小高度由内容撑开。
- **内容库**：首行搜索 / 渠道 select / 分段视图切换，次行状态 pills；列表是顶部 1px ink 起头、每行下 hairline 的编辑式条目：84px 炭黑封面 + 标题 + 一行简报摘录 + 元信息；看板为共享五列组件。行 hover 仅标题下划线。
- **详情**：上方标题 + 进度；下方 `minmax(0,1.55fr) minmax(310px,.7fr)`；母稿 / 渠道大卡在左、规则审稿 / 确认与导出在右。母稿与渠道正文不得被挤成窄列。
- **创作流**：可选流程条 -> `minmax(0,1fr) 430px` 两步布局；左流程步骤与最近运行；右检查器 sticky，最大宽 430px。≤1120px 单列时检查器取消 sticky。
- **模型与渠道**：工作流执行环境卡与文本模型卡均为单列（最大 680px）；环境卡内 Agent chips 自动换行；媒体档案与渠道规则各 3 列 hairline 数据列，≤1120px 两列，≤620px 单列。
- **岗位 / Skill**：岗位 auto-fill min 260px、行 gap 34px；Skill 268px + 1fr；≤1120px Skill 改 242px + 1fr，移动变单列。
- **素材库**：工具栏为分段控件 + switch + 结果数量；卡片 `repeat(3,minmax(0,1fr))`，≤1100px 两列、≤800px 单列；预览台 16:10 深色，卡片正文紧凑，操作按钮在底部对齐。渠道素材托盘只在详情右栏（约 310px 宽）或窄屏单列里出现，不改变母稿 / 渠道稿左栏宽度。
- **断点**：1120px / 860px / 620px（顺序不可变），新增素材库与看板的响应式补充规则自包含在样式末尾：≤1100px 看板可横向滚动、素材 2 列；≤800px 看板 KPI 2×2、最近导出 / 动态单列、素材 1 列、内容控件换行。860px 壳层变纵向，侧栏变顶部横条可滑导航、品牌文字 / 底部隐藏、新建按钮缩为胶囊；页面标题 30px。620px 时档案单列、表单和卡片 padding 缩小、modal 圆角 4px。
- **触控缺口**：桌面按钮 32–42px 高，未达到 44px 触控建议；窄屏没有专门把全部按钮提升到 44px，不能声称通过触控 / WCAG 认证。

## 06 / Depth & Elevation

| 层级 | 表现 | 使用 |
| --- | --- | --- |
| 0 / 平面 | 无阴影；仅 hairline 与明暗表面 | 主画布、卡片、列表、输入 |
| 1 / 发丝 | 1px `--cs-border` 或 ink hairline；顶部 1px ink 划分组 | 数据列、角色、流程步骤、运行行 |
| 2 / 反转 | 暖炭 `#151515` 或抬升炭 `#242424` 整块反白 | 焦点面板、检查器、按钮、侧栏 |
| 3 / 模态 | 深炭 sheet + 1px `#3f3f3d` + `0 32px 100px rgba(0,0,0,.42)`；蒙层 52% + 5px blur | Modal |
| 4 / 轻提示 | 炭黑胶囊 toast 带微弱外投 | 短暂操作反馈 |

- 主区几乎不用影子；层级来自**表面反差、发丝线、字重与留白**。卡片、按钮、输入、tab 都无投影。
- 阴影只在模态、toast 与 backdrop 使用；不要添加新的 drop-shadow 堆叠或玻璃拟态。
- z-index 保持：侧栏 2、modal backdrop 1000、toast 1200。动效限制在 150ms 颜色 / 边框 / 透明度反馈与入场；`prefers-reduced-motion` 全局禁用。不使用旋转 / 脉冲作为唯一状态反馈。

## 07 / Do's and Don'ts

### Do

- 改 UI 前先读本文件与 `docs/UI-ACCEPTANCE.md`；任何布局 / token 变更同步 `test/design-contract.test.ts`。
- 优先用留白、字阶、明暗表面和 1px 线表达层级；卡片 / 数据列能用细线就不加独立圆角卡。
- 标题用 330–380 的轻字重与负字距，正文 13–15px；所有元信息只在 12px 至少保留可读对比。
- 状态使用点 + 文字；数量带量词；文本生成只走 DSH 模型，模型页只出现一张 DSH 模型卡；模型标签只在成功生成后出现，种子示例标「示例内容」。岗位 / 流程上把「工作流始终在 DSH 中运行」与「岗位绑定目标环境与 Agent」说清，不画成任意节点执行环境选择器。
- 让产物自己说话：显示真实母稿、渠道正文、审稿问题、来源、版本与状态，不堆解释性小字段落。
- 保持四条诚实边界：真实媒体调用只限四个初始 Skills 的官方固定参数（失败 / 缺凭据 / 长任务要直说）；Skill 本地预览只统计字符 / 列表项，不是真实 Skill 执行；DSH 会话日志 / 真实 Agent Session 未接入；岗位执行环境 / Agent 本轮只做到配置、保存、目录读取与只读继承，**逐节点 Agent 调度未接入**，当前只开放 DSH 目标环境。结果卡要显示真实状态与规格，pending / failed 不能画成成功。
- 每个决策区至多一个 primary；在深色面板用 bone / ghost 反相按钮，不用两个同权重 primary。
- 新页面必须经过真实 DSH 窗口截图 + `docs/UI-ACCEPTANCE.md` 逐页判定后才能标记完成。

### Don't

- 不要回退到旧 v1：暖纸、钴蓝主按钮、17–26px 大圆角、投影卡片、渐变光斑、营销 hero、指标卡墙、满屏药丸标签、整段边界说明。
- 不要把说明段落到 `.cs-viewSub` / `.cs-cardSub` / `.cs-fieldHint` 里又重新显示；默认删除，不靠隐藏字段来塞新长文案。
- 不要在按钮、卡片上新增阴影 / 位移动画；不要做玻璃拟态、装饰渐变或赛博紫。
- 不要暗示已支持任意图片 / 视频 / 音频 / 3D 模型或任意 API 参数、图生视频、参考图编辑或社交发布；不要写“模型生成审稿结论”“真实 Skill 调试”；不要把规则审稿称为模型质量评分。
- 不要捏造 DSH Agent Session 日志、供应商推理过程、真实 token 计费或模型余额；`llm.stream` 的 usage 只作为成功生成快照展示，不自行估算价格。
- 不要用纯蓝替代单一 primary；不要把 sky / send-blue 大面积铺底；不要给每张数据列加不同颜色。
- 不要把 `.cs-textarea.cs-textarea--code` 的提权选择器改回单类，不要把它降到 360px 以下。
- 不要在截图中包含 DSH 侧栏私人会话名、账号、头像或其他产品内容；不得提交未裁剪的整窗口原图。
- 不要只改本文件或只跑 jsdom 就说页面完成。

## 08 / Responsive Behavior

| 断点 | 行为 |
| --- | --- |
| 默认 ≥1121px | 228px 炭黑侧栏 + 骨白主区；总览看板 5 列、最近导出 / 动态双栏；详情双栏；流程 1fr + 430px；模型 / 渠道 3 列；素材库 3 列；角色 auto-fill 260px；Skill 268px + 1fr |
| ≤1120px | 详情、流程改单列（检查器取消 sticky）；看板保留 5 列并可横向滚动；素材 / 媒体 / 渠道 3→2 列；角色 2 列；Skill 改 242px + 1fr（旧断点保持） |
| ≤860px | 壳层纵向；侧栏为顶部暖炭横条，品牌文字 / 本地状态隐藏，导航横滑，自绘箭头隐藏；内容 padding 18px；页面标题 30px；角色单列；媒体 / 渠道 2 列；编辑器 toolbar 换行 |
| ≤620px | 焦点统计 2×2；媒体 / 渠道单列；卡片 padding 18px、圆角 2px；项目行 padding 17px，封面 64px；搜索框占满；Skill 单列横滑列表；modal 近全宽、4px 圆角、padding 20/17px |

**原则**：卡片 / 网格再窄也不横向溢出；只允许元信息单行省略；母稿、渠道正文、Skill 文本在窄屏完整可读。导航不允许压成 30px 窄列。手机 / 触屏截图与读屏验收未完成，断点实现不等于移动验收通过。窄屏下 ≥44px 的触控热区尚未全量实现，见 Known Gaps。

## 09 / Agent Prompt Guide

### 开始任何 UI 任务前

```text
先读 /Users/bytedance/Workspace/dsh-creator-studio/DESIGN.md 与 docs/UI-ACCEPTANCE.md。
只使用 .cs-shell 的 --cs-* token 与 v2 共享类；不要新建每页主题、圆角卡或小字段落。
修改 UI 后按「页面完成门禁」：
1) pnpm typecheck && pnpm test:coverage（含 design-contract 与受影响页面测试）
2) pnpm build 并在真实 DSH 窗口重载插件
3) 对每个受影响页面截图（裁掉 DSH 侧栏）保存到 docs/screenshots/
4) 对照本文件自评「对 / 好 / 待改进」，更新 docs/UI-ACCEPTANCE.md
没有新截图与判定的页面，不得称为完成。
```

### 快速令牌

- 画布 `--cs-bg #e9ebdf`；纸面 `--cs-surface #f4f4ee`；次面 `--cs-surface2 #dfe0d4`；炭 `--cs-ink #151515`；抬升炭 `--cs-ink-surface #242424`；深底骨白字 `--cs-ink-bone #e9ebdf`；深底 muted `--cs-ink-muted #b6b8af`；深底线 `--cs-ink-border #3f3f3d`；sky `--cs-sky #d8e6f3`；send-blue `--cs-blue #518dd2`。
- 主文字 `--cs-text #151515`；次文字 `--cs-muted #64645d`；主强调 `--cs-brand` = ink；on-brand `--cs-on-brand #f5f6f0`；状态 success `#245f45` / warn `#7a4f1e` / error `#9d3e2e` / idle `#77776e`。
- 展示标题 330–380；区块 18/500；正文 14；母稿 15/1.95；元信息 12。侧栏 228；页宽 1280；页面 padding 40；卡片 26；断点 1120 / 860 / 620。
- 禁止：新硬编码颜色、旧钴蓝、大圆角、阴影卡片、营销 hero、未实现能力话术、无单位导航数字、重复 primary、只靠颜色表达状态。

### 何时改全局

| 想改变 | 先改 | 同时更新 |
| --- | --- | --- |
| 颜色 / 主题 / 状态色 | `.cs-shell` token + 本文件 02 | 本文件 front matter `colors` + contract test |
| 字阶 / 圆角 / 布局 | 本文件 03–05 + `styles.ts` v2 共享类 | 受影响页面 + 全部重截 |
| 共享按钮 / Modal / 焦点面板 | `styles.ts` / `core.tsx` / `pages-*` | 本文件 04 + 组件测试 + 截图 |
| 单页 | 对应 `pages-*.tsx` + 该页截图 | `docs/UI-ACCEPTANCE.md` 对应行（本轮为 `skills.png`、`skills-media.png`、四张 `skill-media-*.png`） |
| 验收 / 贡献规则 | 本文件 + `AGENTS.md` | README + contract test |

**顺序**：改 DESIGN.md / 契约 → 改 `styles.ts` 与组件 → `pnpm design:check` → 构建并真实 DSH 截图 → 更新 UI-ACCEPTANCE → `pnpm verify`。

## 10 / 页面完成门禁

> **页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。三者缺一不可。**
> 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。

1. 先列会复用的 token / 组件与页面状态，再修改。
2. 运行 `pnpm typecheck`、相关测试和 `pnpm build`；在真实 DSH 窗口通过 Plugin Manager / HMR 重载插件。不要只在 jsdom 验证样式。
3. 逐页打开 DSH 内的 Creator Studio，截完整窗口后**裁掉 DSH 侧栏与其他产品内容**，只保留 Creator Studio 区域；保存 `docs/screenshots/<page>.png`。状态不同且重要的另存（例如 `new-project-modal.png`、`skill-preview.png`、模型选择 modal）。
4. 对照五项：**对（Correctness）** 数据 / 状态 / 按钮与 DSH 文本模型一致，空 / 错 / 禁用态正确；**好（Craft）** 字阶、明暗、线、对齐、留白符合 v2；**稳（Resilience）** 长标题 / 空数据 / 窄宽不溢出，弹窗焦点不回归；**可读（Accessibility）** 有名称、非仅颜色、focus 可见、禁用可理解；**诚实（Honesty）** 文本生成只有 DSH 模型路径、旧内容为历史 / 示例，初始媒体 Skills 的真实调用边界与本地预览 / 未接入边界清晰，不把 pending / failed 画成成功。
5. 在 `docs/UI-ACCEPTANCE.md` 写环境、日期、截图、每页「对 / 好 / 待改进 / 未验证范围」与是否通过。发现阻断问题先修再重截；不能把已知阻断写成通过。
6. 修改全局 token / 共享组件 → 重截所有受影响页面；只改一页 → 至少重截该页。旧判定自动过期。
7. 提交前确认 `DESIGN.md`、`docs/UI-ACCEPTANCE.md` 与新截图同批提交，`pnpm verify` 通过（含 design contract）。

### 截图记录模板

```md
### 页面名 / 状态

- 截图：`docs/screenshots/<name>.png`
- 环境：DSH Desktop 0.3.0-rc.2 · 日期 · 主题 · 语言 · 实际窗口 / 裁剪尺寸
- 结论：通过 / 有条件通过 / 不通过（条件：…）
- 对（正确性）：…
- 好（视觉 / 层级）：…
- 待改进：…（阻塞 / 应修 / 可选）
- 未验证：深色 / 窄屏 / 英文 / 读屏 / 键盘手测等
```

## 11 / Known Gaps（不是通过项）

- **固定浅色主题**：v2 用固定暖炭 / 骨白 token，不跟随 DSH 深色主题；深色系统下的显示一致性尚未截图验收。
- **字体近似**：用系统字体近似 Retool 的 Saans / Px Grotesk，未引入许可字体文件；字重在 Windows / 其他系统可能略有差异。
- **窄屏 / 触控 / 读屏 / 英文**：有 1120 / 860 / 620 断点与少量响应式规则，未逐页做窄屏 / 移动截图；按钮热区多数小于 44px；未完成 VoiceOver 与全键盘手测；英文界面未验收。
- **真实 DSH 模型**：文本仅通过宿主可选 `llm.stream` 一次性生成；媒体通过宿主直连火山方舟官方 REST 的初始 Skills。两者都不写入 DSH Session 日志，不是真实 DSH Agent Session / Skill 调试会话。模型可用性与输出质量取决于 DSH / 方舟当前配置，文本生成失败（未选模型 / bridge 不可用 / 输出不合法）不写回、不回退；旧示例与历史内容可作为已有内容保留。
- **媒体边界 / 渠道规则**：四个初始媒体 Skills 已真实端到端验证（见 `docs/evidence/media/README.md`），参数固定（图像 2K PNG 无水印、视频 720p 16:9 5 秒 MP4、音频 WAV、3D medium OBJ ZIP 且需要公网参考图 URL）；视频 / 3D 为异步任务，弹窗关闭后不保证继续轮询，可用「刷新状态」；生成产物可在素材库预览 / 下载 / 用于项目，并随已确认项目导出为发布包中的素材快照。无取消 / 重试队列 / 批量生成 / 上传 / 裁切或转码 / 素材角色与排序 / 标签搜索；渠道规则只读；导入渠道包 / 大素材库 / 社交发布 / 定时调度 / 多用户未实现。
- **创作流**：只能编辑名称、步骤标题 / 岗位 / 指令与前四个编辑步骤顺序；六阶段 kind 固定、系统人工确认与导出闸门不可删改或插到前面；不能任意增删步骤或编辑渠道规则。
- **Skill 调试**：`skill.debug` 仍只有本地字符 / 列表项统计，不调用模型、不写回项目、不写 DSH 日志；没有真实 DSH 会话调试。
- **审稿**：是确定性规则校验（字数、缺失、话题、绝对化措辞、过期渠道），不是模型质量评分；不验证事实真伪。模型生成可能包含错误，仍需人工确认。
- **截图与验证档期**：实际 UI 验收环境与逐页状态见 `docs/UI-ACCEPTANCE.md`；未列入的页面 / 状态 / 主题视为未验证，不是通过。
- **历史文档**：`docs/design/` 是早期愿景稿，不代表当前已实现能力；以 README、IMPLEMENTATION 与本文件为准。

---

**维护规则**：本文件 front matter 的颜色 / 字号与 `src/client/styles.ts` v2 的一致性由 `test/design-contract.test.ts` 校验；修改规范先改契约再改实现与截图。页面证据见 `docs/UI-ACCEPTANCE.md`，不是新的规范来源。

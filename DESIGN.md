---
version: 0.1.0
name: creator-studio-design
description: "Creator Studio 的本地优先编辑型工作台：暖纸色底面、钴蓝单一主强调色、紧凑但可读的中文工作界面。颜色、字体、间距与组件必须来自同一套 token 与共享类；每个页面完成后必须以真实 DSH 截图对照本文件并在 docs/UI-ACCEPTANCE.md 留下判定。"

colors:
  canvas: "#f6f5f0"
  surface: "#ffffff"
  surface-2: "#f8f7f4"
  overlay: "#ffffff"
  border: "rgba(24, 28, 45, .10)"
  border-strong: "rgba(24, 28, 45, .18)"
  ink: "#1d2130"
  ink-muted: "#6a7080"
  brand: "#4b63e8"
  on-brand: "#ffffff"
  success: "#15803d"
  warn: "#b45309"
  error: "#be123c"
  idle: "#8b8f9d"

typography:
  hero:
    fontFamily: 'Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: "clamp(30px, 4.1vw, 46px)"
    fontWeight: 780
    lineHeight: 1.14
    letterSpacing: "-0.04em"
  page-title:
    fontFamily: 'Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
    fontSize: 28px
    fontWeight: 760
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  detail-title:
    fontSize: "clamp(22px, 2.5vw, 31px)"
    fontWeight: 770
    lineHeight: 1.3
    letterSpacing: "-0.03em"
  section-title:
    fontSize: 16px
    fontWeight: 730
    lineHeight: 1.45
    letterSpacing: "-0.01em"
  card-title:
    fontSize: 15px
    fontWeight: 720
    lineHeight: 1.45
  body:
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.55
  body-sm:
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.6
  meta:
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.55
  micro:
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.45
  button:
    fontSize: 13px
    fontWeight: 650
    lineHeight: 1.2
  eyebrow:
    fontSize: 11px
    fontWeight: 750
    lineHeight: 1.4
    letterSpacing: "0.12em"
  code:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace'
    fontSize: 12.5px
    fontWeight: 400
    lineHeight: 1.8

rounded:
  xs: 7px
  sm: 9px
  button: 10px
  input: 11px
  nav: 12px
  panel: 17px
  card: 20px
  modal: 22px
  hero: 26px
  pill: 999px
  circle: 50%

spacing:
  base: 4px
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 21px
  xl: 30px
  xxl: 42px

components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    minHeight: 36px
    padding: 8px 13px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    minHeight: 36px
    padding: 8px 13px
  button-small:
    typography: "{typography.micro}"
    rounded: "{rounded.sm}"
    minHeight: 30px
    padding: 6px 10px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.card}"
    padding: 21px
  metric-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: 15px 16px
  text-input:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.input}"
    height: 39px
  modal:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border}"
    rounded: "{rounded.modal}"
    width: 580px
  nav-item:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.nav}"
    minHeight: 42px
    padding: 9px 11px
  chip:
    textColor: "{colors.ink-muted}"
    borderColor: "{colors.border}"
    typography: "{typography.micro}"
    rounded: "{rounded.pill}"
    padding: 3px 8px
  status-badge:
    typography: "{typography.micro}"
    rounded: "{rounded.pill}"
    padding: 3px 8px
---

# Creator Studio Design System

> 本文件是 Creator Studio 的**唯一视觉与交互规范**：新增页面、改样式、做截图评审都先读它。
> 格式参考 [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) 的 Stitch DESIGN.md 结构，内容由本项目原创维护，不摘录任何品牌的令牌。
> 实现代码：`src/client/styles.ts`（运行时 token 与共享类）、`src/client/core.tsx`（基础组件）、`src/client/factory.tsx`（壳层）、`src/client/pages-content.tsx` / `pages-studio.tsx`（页面）。
> 页面完成定义、截图证据与逐页判定：`docs/UI-ACCEPTANCE.md`。**没有真实截图和判定记录的页面不算完成。**

## 01 / Visual Theme & Atmosphere

**产品类型**：DeepSeek Harness 内的本地优先自媒体内容生产工作台。

**核心气质**：温暖纸张上的编辑台。浅暖纸色画布（`{colors.canvas}`）托住白色工作卡片，钴蓝（`{colors.brand}`）只负责方向与行动；状态色只表达真实状态，不做装饰。界面应当显得**可信、清醒、可审阅**，不是一个闪闪发光的 AI 玩具。

**信息密度**：中等。桌面工作台可以在首屏放标题、指标与一屏任务，但每个卡片只承担一个清晰任务；主要阅读区域（母稿正文、Skill 文本）必须保留呼吸感。

**设计哲学**：**内容先于装饰，状态先于颜色，用户确认先于导出。** 产品是一个「把好选题走完流程」的工作台，不是营销落地页；最高效的视觉层级应让用户立刻看到：我现在在哪、下一步做什么、哪些还需要我决定。

**必须保留的气质标记**：

- 暖纸底 + 白色卡片 + 低对比发丝边框，不用纯黑大面积背景，也不默认用紫色 AI 渐变。
- 一个钴蓝主强调色；成功 / 警告 / 错误 / 闲置只用于状态、反馈与数据驱动的角色 / 渠道色。
- 粗而紧的标题（`{typography.hero}`）与克制的 11–14px 正文形成编辑感；中文排版不牺牲可读性。
- 20px 圆角卡片、17px 圆角指标卡、22px 圆角弹层、药丸形状态徽章；同一类元素只用一个圆角档位。
- 品牌标记保留一枚深绿圆角方块，作为应用导航的锚点；不要把它扩张成大面积背景。
- 清楚标出本地模板、离线预览、未连接槽位等能力边界；诚实说明是设计的一部分。

**不要做**：通用管理后台的深灰顶栏、大圆角玻璃拟态堆叠、多个同级高饱和按钮、把「已就绪 / 已确认」做成装饰性彩虹标签。

## 02 / Color Palette & Roles

运行时 token 全部定义在 `.cs-shell` 顶部（`src/client/styles.ts`），首先读取 DSH 的 `--dsw-alias-*` 主题变量，括号内是独立预览 / 测试回退值。**页面与组件只能引用 `--cs-*` 语义 token；不要新增页面级颜色表。**

| 语义名 | 运行时 token | 回退值 | 角色与用法 |
| --- | --- | --- | --- |
| Canvas | `--cs-bg` | `#f6f5f0` | 应用外底色；由 DSH `--dsw-alias-bg-base` 驱动 |
| Surface | `--cs-surface` | `#ffffff` | 卡片、侧栏主面、弹窗以外的抬升表面 |
| Surface 2 | `--cs-surface2` | `#f8f7f4` | 输入框、次级按钮、低强调填充 |
| Overlay | `--cs-overlay` | `#ffffff` | 弹窗表面 |
| Border | `--cs-border` | `rgba(24,28,45,.10)` | 1px 发丝边框、分隔线 |
| Border strong | `--cs-border-strong` | `rgba(24,28,45,.18)` | 悬停边框、需要加强的边界 |
| Ink | `--cs-text` | `#1d2130` | 标题与正文主色 |
| Ink muted | `--cs-muted` | `#6a7080` | 说明、元信息、次级标签（不要用作唯一的关键状态） |
| Brand | `--cs-brand` | `#4b63e8` | 主按钮、链接、当前导航、焦点环、品牌标记 |
| On brand | `--cs-on-brand` | `#ffffff`（经 `--dsw-alias-bg-base`） | 主按钮文字 / 图标 |
| Success | `--cs-success` | `#15803d` | 已确认、通过、已保存等成功状态 |
| Warn | `--cs-warn` | `#b45309` | 待确认、待发布、需注意的提醒 |
| Error | `--cs-error` | `#be123c` | 硬问题、错误、需要修复的状态 |
| Idle | `--cs-idle` | `#8b8f9d` | 未开始 / 中立 / 未连接 |

**透明与派生色**（只用 `color-mix` 计算，不另造色值）：

- `--cs-brand-soft` = brand 12% 混 transparent；`--cs-brand-soft-strong` = 20%。用于当前导航、图标底、焦点 / 选中态。
- 浅状态底用语义色 5–12% 混 surface / surface2；文字仍取原语义色。不要把语义色铺满整卡。
- `--cs-shadow` / `--cs-shadow-soft` 用 text 色混低透明度；阴影不允许写死黑色。

**数据驱动的 tone 色**：角色头像、渠道封面 / 标签可以读数据里的 `color`（内联 `--cs-tone`），这是唯一允许的 per-item 色相来源；tint 仍走 `color-mix`，不要把 `--cs-tone` 用于页面背景或大按钮。品牌标记内部的绿色渐变是唯一的多色品牌图形，不要复制到其他组件。

**状态色规则**：颜色永远要配文字（例如 `● 待确认`、`已确认`、`未连接`），不能只靠红绿点传递含义；语义色的边框 / 底色只是辅助。对比度以实际 DSH 浅 / 深主题为准，不能拿回退色当成已完成的主题验收。

## 03 / Typography Rules

**字体家族**（不加载外部字体、CDN 或脚本）：

- 正文 / 标题：`Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`。中文优先使用系统苹方 / 雅黑，避免为中文引入重型 webfont。
- 代码 / Skill 编辑区：`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace`，只用等宽字号 `12.5px / 1.8`。

**层级表**（实现即规格，页面不得随意引入新字号）：

| 用途 | 字号 / 行高 | 字重 / 字距 | 代表类 / 说明 |
| --- | --- | --- | --- |
| Hero | `clamp(30px, 4.1vw, 46px) / 1.14` | 780 / `-0.04em` | `.cs-heroTitle`；总览首屏最多两行 |
| 详情标题 | `clamp(22px, 2.5vw, 31px) / 1.3` | 770 / `-0.03em` | `.cs-detailTitle` |
| 页面标题 | `28px / 1.25` | 760 / `-0.025em` | `.cs-viewTitle`；小屏 25px |
| 区块标题 | `16px / 1.45` | 730 / `-0.01em` | `.cs-sectionTitle` |
| 卡片标题 | `15px / 1.45` | 720 / `-0.01em` | `.cs-cardTitle`；编辑器标题 19px |
| 正文 | `14px / 1.55` | 400 | `.cs-shell` 基准；母稿正文按段落展开 |
| 次级正文 | `13px / 1.6` | 400 | 表单控件、说明、按钮 13px / 650 |
| 元信息 | `12px / 1.55` | 400–650 | 卡片副标题、更新时间、路径、提示 |
| 微型标签 | `11px / 1.45` | 400–750 | 徽章、chip、导航副文案；不要用 10px 以下承载正文 |
| Eyebrow | `11px / 1.4` | 750 / `+0.12em` | `.cs-eyebrow`，蓝或 muted，全大写英文仅用于装饰性英文短词 |
| 指标数字 | `26px / 1.15` | 760 / `-0.035em` | `.cs-metricValue`；hero 面板大数字 32px |

**原则**：

- 标题重而紧、正文轻而松；每个卡片最多三级字号（标题 → 正文 → 元信息）。不要用全大写长中文标题。
- 正文不设固定高度，只靠行高 / 段落间距（`white-space: pre-wrap` 用于母稿与渠道稿）。长列表用 `text-overflow: ellipsis` 单行截断，并保留可打开全文的入口。
- 界面文案：**所有产品可见文案为简体中文**，使用短句、动词开头、可操作；插件元数据可中英双语。不要把技能名、品牌名、模型名意译；状态词沿用 `PROJECT_STATUS` / `RUN_STATUS` 的既定翻译。
- 诚实边界优先于营销形容词：写「本地模板」「规则校验」「仅统计字符与列表项」，不要写「AI 生成」「智能审稿」「可读性评分」或暗示调用真实模型。
- 中文与数字 / 英文之间保留半角空格（例如 `stable v1`、`105 个测试`）；不要堆叠感叹号。

## 04 / Component Stylings

所有组件必须复用 `.cs-*` 共享类和 `--cs-*` token。以下数值是当前实现契约：

### Buttons

| 变体 | 规格 | 用法 |
| --- | --- | --- |
| 主按钮 `.cs-btn.cs-btn--primary` | 高 36px、padding `8px 13px`、radius 10px、13px/650、brand 底 + on-brand 字、8px 品牌投影 | 每个决策区只放一个主行动；如「新建选题」「确认通过」「导出 JSON 内容包」 |
| 次按钮 `.cs-btn` | 同上尺寸，surface 底、1px border、ink 字 | 次要行动：「继续待确认内容」「查看全部」「重新审稿」 |
| 轻量 `.cs-btn--subtle` | 透明底、muted 字；hover 才出现极浅底 | 「退回修改」等低强调且非破坏性的行动 |
| 危险 `.cs-btn--danger` | error 8% 底、error 28% 边框、error 字 | 只在真正破坏性操作使用；当前主要用于错误状态提示 |
| 小按钮 `.cs-btn--sm` | 高 30px、padding `6px 10px`、radius 9px、12px | 卡片内编辑、弹窗快捷动作；不要在小按钮上放唯一主行动（除行内紧凑表格外） |
| 图标按钮 `.cs-btn--iconOnly` | 34×34px、无文字 | 只给已有无障碍名称的刷新 / 关闭类动作 |

- hover：边框加强、底色切到 surface2、`translateY(-1px)`；active 回落到 0；disabled 用 opacity .45 且 `cursor: not-allowed`，不要保留投影或悬停动画。
- 所有 `button` / `a.cs-btn` 都须有可见的 focus-visible 2px brand outline（全局已定义）。
- 不要给同一决策区域两个并列主按钮；长页面顶栏不重复右侧卡内的主行动（详情页待确认只保留「确认通过」一个入口）。

### Cards & Containers

- 标准卡 `.cs-card`：surface 底、1px border、radius 20px、padding 21px、`--cs-shadow-soft`；卡间距 16px，三/两列网格 gap 13–16px。
- 指标卡 `.cs-metric`：radius 17px、padding `15px 16px`，左图标 + 右内容；数字用 `--cs-metricValue`。
- Hero 区：radius 26px、轻品牌 / 成功氛围渐变 + 光斑，只用于总览首屏；不要复制到其他页面。文字最大宽度约 700px；右边的「等待你」面板 224px，融入画面但不能盖过主标题。
- 嵌套层级最多两层「大地图 → 卡片」；不要给白卡再套 elevation 白卡。空态用 `.cs-empty`（图标 + 标题 + 说明 + 可选单一动作），不要只显示一段裸灰字。
- 右侧栏 `aside` 承担状态 / 下一步：审稿结果卡 + 确认与导出卡；两张卡之间 16px。

### Inputs & Forms

- `.cs-input`：高 39px、padding `8px 11px`、radius 11px、surface2 底；`.cs-textarea`：min-height 92px、padding `9px 11px`、可垂直 resize。
- 标签 12px / 680；提示 11.5px / muted；`placeholder` 用 muted 72% 透明。表单 gap 12–14px，两个短字段用 `.cs-formGrid`（1fr 1fr，≤620px 单列）。
- focus 使用品牌 55% 边框 + 3px brand-soft 外圈；错误用 error 语义色 + 文字说明，不要只变红。
- Skill 编辑区的代码文本框使用 `.cs-textarea.cs-textarea--code`，min-height: 330px、padding 14px 15px、等宽 12.5px / 1.8；**选择器必须保持双类优先级**，防止被通用 `.cs-textarea` 的 min-height 覆盖。
- 渠道选择用真实 checkbox + `.cs-choice` label 块：名称、格式说明必须分两行（`.cs-choiceLabel` / `.cs-choiceDesc` 均为 block）；选中态用 `--cs-tone` 边框和 8% tint。
- 必填项靠表单与提交按钮状态共同约束；当前仅对标题必填，空标题或未选渠道时主按钮 disabled。不要用假 enabled 按钮放过非法提交。

### Navigation & Shell

- `.cs-shell`：100% 宽高，最小高度 720px，flex；`background: var(--cs-bg)`、14px 基准字号、Inter 字族。
- 侧栏宽 244px、padding `22px 15px 16px`、右边 1px border、底部状态卡固定在底部（margin-top auto）。品牌点击回总览；`新建选题` 是侧栏常驻首要入口。
- 导航项 `.cs-navItem` 高 42px、radius 12px；默认 muted，hover 5% ink 底，当前项 brand-soft 底 + brand 16% border + 700 字重 + `aria-current="page"`。
- 导航计数：只有存在待处理项才显示 badge；badge 必须同时显示单位（「待处理 1」「待发布 3」）并给出 `title` / `aria-label`。禁止出现无单位的裸数字（容易被误读为内容总数）。
- 顶栏 `.cs-topbar`：min-height 58px，左侧面包屑，右侧「Studio 本地引擎」pill + 刷新按钮；不要增加全局搜索 / 用户菜单等未实现入口。
- 主滚动区 `.cs-scroll`：padding `12px 30px 42px`；页面 `.cs-page` max-width 1320px 居中。

### Status, Chips & Badges

- `.cs-badge`：药丸 radius、11px / 650、11px 高内边距、前面 5px 圆点；只使用 neutral / brand / info / success / warning / danger 六种语义色，并始终带文字。
- `.cs-chip`：1px border、pill、11px；小型化 `.cs-chip--sm` 10.5px；channel chip 前面有 8px tone dot。
- 状态词表来自 `PROJECT_STATUS` / `RUN_STATUS`（待生成、待确认、待修改、已确认、已导出、等待确认、可导出等）；不要把「草稿」「stable」换成同义新词。
- 数量必须带量词或上下文（「3 个 Skill 草稿待发布」「1 篇内容等待你确认」），避免孤立的数字和含糊的「1」。

### Modals & Overlays

- `.cs-modalBackdrop`：fixed inset 0、z-index 1000、37% ink 透明遮罩 + 4px blur、居中；`prefers-reduced-motion` 下禁用入场动画。
- `.cs-modal`：宽 `min(580px, 100%)`（`.cs-modal--wide` 760px）、max-height `min(86vh, 860px)`、radius 22px、overlay 底、1px border、大投影；head padding `22px 23px 0`，body `19px 23px 4px`，foot `17px 23px 22px`，body 内部滚动。
- 交互可访问性不可回退：`role="dialog"`、`aria-modal="true"`、`aria-labelledby`、打开聚焦对话框、Tab / Shift+Tab 焦点环绕、Escape 关闭、遮罩点击关闭、卸载时恢复触发元素焦点。关闭按钮必须是真实 `button` 且有可访问名称。
- 弹窗里删除 / 提交 / 取消的措辞要明确：主行动动词在右，取消在左；不要用「确定」承担两种语义。

### Feedback & Empty / Error / Loading States

- 页面初始加载：`.cs-loadingScreen` 居中 spinner + 标题，F5 / 刷新按钮要有 `aria-label`；加载失败显示真实错误文案 + 重试，不只显示「出错了」。
- 操作结果：`.cs-toast` 底部居中、z-index 1200、最长 520px、3.6s 自动消失、`role="status"`；错误保持可读并带具体原因。
- 数据为空：给出为什么为空、下一步去哪；列表空结果给出清除搜索 / 筛选的动作。
- 永久性说明用 `.cs-callout`（信息图标 + 标题 + 正文）：用于离线能力边界、模型未连接、规则校验范围；不要用 toast 承载必须长期可见的边界说明。
- 保存 / 发布 / 回滚 / 刷新失败时必须保留用户当前输入和弹窗，不要静默清空或乐观关闭。

### Data Display Patterns

- 进度 `.cs-stages`：五段（选题简报 → 生成初稿 → 自动审稿 → 人工确认 → 导出包）；完成态用 success 勾，当前态用中性描边深色点，needs_changes 当前态用 error，等待态用 idle。
- 列表行 `.cs-projRow` / `.cs-projRowBig`：左封面（渠道 tone）→ 标题 + 摘要 → 状态与渠道 → 右侧行动；hover 只做轻微横移和表面变化。
- 审稿卡：`ScoreRing`（68px，内圈 54px，值 18px，`/100` 9.5px）只做规则评分，不冒充模型质量；卡副标题必须说明「本地规则校验 · 不代表模型质量判断」。
- 创作流 / 最近记录必须写清「步骤状态由内容状态派生，不是后台任务调度；岗位与 Skill 配置不参与本地模板生成」，不要把派生记录画成真实 AI 任务。
- Skill 预览：只统计当前编辑器内容（含未保存）的字符数与以 `-` 开头的列表项；不得把「0 条列表项」包装成「检查通过 / 可读性分」。真实 DSH 会话调试尚未接入。

### 组件与源码映射

| 规范区块 | 实现 | 变更时必须同步 |
| --- | --- | --- |
| 色彩 / 阴影 / 字体 token | `src/client/styles.ts` `.cs-shell` 顶部 | 本文件 `colors` / 排版表 + `test/design-contract.test.ts` |
| 按钮 / 卡片 / 输入 / 导航 / 徽章 | `src/client/styles.ts` `.cs-btn*`、`.cs-card`、`.cs-input`、`.cs-navItem`、`.cs-badge` | 本文件组件表 + 验收截图 |
| 可访问 Modal / 图标 / 徽章组件 | `src/client/core.tsx` | 本文件弹窗 / 可访问性规则 + `test/client-core.test.tsx` |
| 壳层、导航、侧栏计数、顶栏 | `src/client/factory.tsx` | 本文件导航 / 布局规则 + `test/client-app.test.tsx` |
| 六个页面及弹窗 | `src/client/pages-content.tsx`、`pages-studio.tsx` | 本文件 + `docs/UI-ACCEPTANCE.md` 对应行 + 截图 |

## 05 / Layout Principles

- **基础单位**：4px。常用节奏：4 / 8 / 12 / 16 / 21 / 30 / 42px；同组间距用 12–16px，卡片内边距 21px，页面左右 30px、底部 42px。不要出现随意 17 / 23px 的新间距（已有视觉细节除外，新增必须从节奏中选）。
- **应用外壳**：侧栏 244px + 右侧 `.cs-main` flex 填充；顶栏 58px；滚动只发生在 `.cs-scroll` 或弹窗 body。不要出现整页双滚动条。
- **页面容器**：`.cs-page` max-width 1320px 居中；首屏顺序固定为 PageHeading（eyebrow → 标题 → 说明 → 右侧主行动）→ 页面主体。标题区底部 margin 22px。
- **热区与折线**：桌面 1512×874 下首屏必须看到页面主行动与第一屏核心内容；总览首屏允许 hero 占据原始宽度，但 hero 下方应立刻出现指标与待办入口，不要增加无内容的装饰区块。
- **网格**：总览主区 `minmax(0, 1.55fr) minmax(300px, .85fr)`；详情双栏 `minmax(0, 1.25fr) minmax(286px, .75fr)`；角色 `auto-fill minmax(270px, 1fr)`；Skill 编辑区 `282px + 1fr`；能力 / 渠道 3 列。所有网格必须 `min-width: 0` 防内容撑破。
- **对齐**：数字、头部操作与卡片标题左侧对齐；卡片右侧操作底边对齐；不要把按钮用绝对定位飘到内容上。文本容器必须允许换行，不出现横向滚动；用 `min-width: 0` / `overflow-wrap: anywhere` 兜底。
- **移动 / 窄屏**：严格按 08 的断点；触屏单列时展示完整内容，不允许靠横向溢出隐藏文字。当前只对 ≥1120 桌面宽度做过截图验收（见 Known Gaps）。
- **留白哲学**：留白是为了让审稿结果、边界说明和下一步更清楚，不是为了「高级感」而拉大行距。大空区必须有信息或行动承载；没有就删除它。

## 06 / Depth & Elevation

| 层级 | 表现 | 使用场景 |
| --- | --- | --- |
| 0 平面 | 无阴影、无边框或仅分隔线 | 页面底、表单项内部、正文 |
| 1 发丝抬升 | surface 底 + 1px border + `--cs-shadow-soft`（2px 10px，text 5%） | 普通卡片、项目行、指标卡、弹窗内说明卡 |
| 2 强调抬升 | 稍强 border / tint + `--cs-shadow`（12px 34px，text 7%） | hover、hero 面板、Toast 等需要浮起的局部 |
| 3 模态 | overlay 底 + 1px border + `0 28px 90px color-mix(text 28%)`；遮罩 37% ink + 4px blur | 仅 Modal |
| 4 导航 | 侧栏右侧 1px 分隔线，无阴影 | 壳层导航 |

- 层次优先使用**表面差 + 边框**，其次才是阴影；同类卡片不要同时使用不同阴影强度。
- 品牌标记的 `6px 16px` 绿 / 蓝投影可保留为品牌特例；Hero 光斑和背景渐变是唯一允许的装饰性深度，不得泛滥。
- z-index 只使用约定档：侧栏 2、Modal backdrop 1000、Toast 1200；不要新造 9999 等魔法数。
- 动效限于 150–180ms 的底色 / 边框 / 位移反馈与 0.16–0.18s 入场；必须尊重 `prefers-reduced-motion`，不要做持续闪烁或把动画当作状态唯一反馈。

## 07 / Do's and Don'ts

### Do

- 改任何界面前先读本文件，改完用 `docs/UI-ACCEPTANCE.md` 的流程留截图与判定。
- 颜色、圆角、阴影、字体首先用 `.cs-shell` 的 `--cs-*` token 或共享 `.cs-*` 类；新 token 先改这里和 `src/client/styles.ts`，再让页面消费。
- 一个决策区只有一个最高优先级主按钮；确认 / 导出 / 下载沿用同一命名：「确认通过」「导出 JSON 内容包」「下载 JSON 内容包」。
- 状态必须同时有色与文字 / 图标；数量必须带量词或单位；待办导航徽标写清「待处理 / 待发布」。
- 让诚实的能力边界在打开页面、新建内容、审稿、Skill 预览、插件详情五处保持一致：本地模板、规则校验、仅字符统计、未连接、未实现。
- 重要信息先说结论：页面标题先回答「这是什么」，卡片副标题先回答「这里能做什么 / 这个数字代表什么」。
- 可访问性默认达标：语义化 `button` / `a`、可见 focus、Modal 焦点环、aria-label / aria-labelledby、禁用原因（若不可通过 title 传达，应另给可读文本）。
- 修改后在真实 DSH 窗口用浅色桌面截图对照并记录；涉及全部页面的 token 修改要重截全部页面。

### Don't

- **不要**在组件里写死新的十六进制色、`rgba()` 或 `#fff` 叠在数据色上（现有 token 定义 / tone 例外除外）；不要新增第二套蓝紫色渐变主题。
- **不要**把状态色当作装饰性配色；不要把 error / warning 的 100 分环或成功绿当成「模型评分」。
- **不要**在未实现的能力上使用「AI 生成 / 智能体协作 / 真实 Skill 调试 / 可读性检查 / 已连接」等词；不要把岗位和 Skill 的配置说成会影响输出。
- **不要**重复主 CTA；不要在同一个页面同时放两套「确认通过」或两种含义不清的导出命名。
- **不要**用裸数字做导航徽标、用只有颜色的小圆点表达草稿改动、用 `title` 当作唯一的禁用原因说明。
- **不要**用超过 44px 高的巨型装饰标题挤压首屏，也不要为了紧凑把正文降到 11px 以下；不要把 `cs-textarea--code` 的提权规则改回单类，避免编辑区被压扁。
- **不要**用只有图标没有可访问名称的按钮；不要移除 Modal 的 `aria-labelledby` / Escape / 焦点恢复。
- **不要**在截图里包含 DSH 侧栏的私人会话名、账号或其他非 Creator Studio 内容；不要提交未裁剪的全窗口截图。
- **不要**只改本文件而不改 `styles.ts` / 测试；也不要把测试通过当作页面完成的唯一证据。

## 08 / Responsive Behavior

实现中的断点（`src/client/styles.ts`）：

| 断点 | 变化 |
| --- | --- |
| 默认 / ≥1121px | 桌面完整布局；侧栏 244px；总览主区 / 详情双栏；指标 4 列；Skill 282px + 1fr；能力 / 渠道 3 列；角色 auto-fill 270px |
| ≤1120px | 总览 / 详情 / 双栏网格变单列；指标 4→2 列；能力 / 渠道 3→2 列；Skill 列表 282→242px |
| ≤860px | 壳层变纵向；侧栏变顶部横条（品牌文字与底部状态隐藏，导航可横滑，数字徽标隐藏）；hero 纵向且面板全宽；页面标题区纵排；Skill 布局单列，Skill 列表横滑 |
| ≤620px | 指标 / 能力 / 渠道 / 表单网格单列；hero 标题 30px、卡片 padding 16 / radius 17；详情标题 23px；Modal 靠底、宽 100%、最大高 92vh；阶段条最小宽 83px |

**响应式原则**：

- 顶部导航不得把桌面侧栏简单压扁成无法读的窄列；860px 下用横向可滑动导航。
- 卡片 / 网格到单列后保持同样的内边距节奏；按钮可以换行，但不允许溢出卡片。
- 截断只用于单行元信息；正文 / Skill 文本在窄屏必须完整可读（通过滚动或换行）。
- **触控与可访问性差距（已知）**：当前桌面主按钮 36px、小按钮 30px、图标按钮 34px，未达到触屏推荐的 44px；不要声称已通过触控 / 移动 WCAG 验收。新增触屏关键操作应扩大热区（可在 860px 以下提升到 44px），并纳入下一次截图验收。
- **状态验收边界**：本轮实际截图仅在 DSH Desktop 1512×874、浅色主题、简体中文、≥1120px 桌面宽度下完成。深色、英文 UI、窄屏与屏幕阅读器 / 纯键盘手测未完成，见 Known Gaps。

## 09 / Agent Prompt Guide

### 开始任何 UI 任务前（直接照抄）

```text
先读 /Users/bytedance/Workspace/dsh-creator-studio/DESIGN.md 与 docs/UI-ACCEPTANCE.md。
只使用 .cs-shell 定义的颜色 / 字体 / 圆角 token 与现有 .cs-* 组件；不要新建每页主题。
修改 UI 后必须按「页面完成门禁」执行：
1) pnpm typecheck && pnpm test:coverage（至少跑 design-contract + 相关页面测试）
2) pnpm build 并在真实 DSH 窗口重载插件
3) 对每个受影响页面截图（裁掉 DSH 侧栏）保存到 docs/screenshots/
4) 对照 DESIGN.md 的 Checklist 自评「对 / 好 / 待改进」，更新 docs/UI-ACCEPTANCE.md 的判定
没有新截图与判定的页面，不得称为完成。
```

### 快速令牌参考

- 画布 `var(--cs-bg)`；卡片 `var(--cs-surface)`；次面 `var(--cs-surface2)`；边框 `var(--cs-border)` / `--cs-border-strong`。
- 主色 `var(--cs-brand)`；主按钮文字 `var(--cs-on-brand)`；成功 / 警告 / 错误 / 闲置 `--cs-success` / `--cs-warn` / `--cs-error` / `--cs-idle`。
- 主按钮 radius 10 / 高 36；卡片 radius 20 / padding 21；弹层 radius 22；徽章 / chip pill。正文 14px；编辑正文 13px；元信息 12px；微型标签 11px。
- 页面最大宽 1320；侧栏 244；页面间距 16；页面 padding 30；断点 1120 / 860 / 620。
- 禁止：新硬编码色、AI 话术、无单位数字、重复主 CTA、把 title 当作禁用原因的唯一载体。

### 什么时候改全局

| 想要改变 | 先改哪里 | 必须同时更新 |
| --- | --- | --- |
| 颜色、主题、状态色、阴影 | `.cs-shell` 顶部 token | 本文件 `colors` + `test/design-contract.test.ts` |
| 字体 / 字号 / 圆角 / 间距 | 本文件对应 token 表与 `src/client/styles.ts` 共享类 | 受影响组件与全部页面截图 |
| 一个共享组件（按钮 / 卡片 / Modal / 导航） | `src/client/styles.ts` / `core.tsx` | 本文件 04 + 组件测试 + 受影响页面截图 |
| 单个页面 | 对应 `pages-*.tsx` + 该页截图 | `docs/UI-ACCEPTANCE.md` 对应行 |
| 新增 / 修改规则 | 本文件 + `AGENTS.md` | `README.md`「设计与验收」与截图 Checklist |

**修改顺序**：先改 DESIGN.md 的规则与 token → 改 `src/client/styles.ts` 的 token / 共享类或组件实现 → 跑 `pnpm design:check` → 真实窗口截图对照 → 更新 `docs/UI-ACCEPTANCE.md` → 跑 `pnpm verify`。若改了全局 token，所有页面都要重新截图与判定，不能只选一页。

## 10 / 页面完成门禁（必须执行）

> **页面「做完」= 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。三者缺一不可。**
> 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。

1. **实现前**：读 `DESIGN.md` 与本文件 09 的 prompt；确认会复用的组件 / token；列出当前页面状态。
2. **实现后**：`pnpm typecheck`、相关测试通过，`pnpm build` 完成；在真实 DSH 窗口通过 Plugin Manager / HMR 重载插件（不要只在 jsdom 里验证样式）。
3. **截图**：打开该页面的真实 DSH 视图，截取完整窗口后裁掉 DSH 外部侧栏，只保留 Creator Studio 区域；保存为 `docs/screenshots/<page>.png`。一个页面有多个重要状态时分别保存（例如 `content-detail.png`、`new-project-modal.png`、`skill-preview.png`）。截图不得含私人会话名、账号、手机号或其他产品内容。
4. **对照**：按下面五项逐条检查并写结论：
   - **对（Correctness）**：数据、状态、数量、按钮结果与底层引擎规则一致；空 / 错误 / 加载 / 禁用态正确；没有暗示未实现能力。
   - **好（Craft）**：层级、间距、字重、圆角、对齐、颜色、边界 / 阴影符合本文件；首屏能看出下一步。
   - **稳（Resilience）**：长标题、长列表、窄宽、空数据不溢出；弹窗 / 键盘 / 焦点不回归。
   - **可读（Accessibility）**：正文与状态不只靠颜色；按钮有名称；禁用原因可理解；focus 可见。
   - **诚实（Honesty）**：模板 / 模型 / 岗位 / Skill / 预览 / 未连接边界与 README 和插件描述一致。
5. **判定与修复**：在 `docs/UI-ACCEPTANCE.md` 记录环境、截图链接、逐页结论、剩余问题及优先级。发现阻断或本文件「不要」清单中的问题 → 修复 → 重新截图 → 重新判定，直到通过。不能把已知阻断写成「通过」；剩余问题必须诚实记录，并区分「已接受的小问题」与「未验证范围」。
6. **变更后复验**：改了全局 token / 共享组件必须重截所有受影响页面；改了单页只少要重截该页。没重截前，旧判定自动视为过期。
7. **提交前**：`git status` 里应包含更新后的 `DESIGN.md`（若规则变化）、`docs/UI-ACCEPTANCE.md` 与相应截图；`pnpm verify` 必须通过（包含 design contract 测试）。

### 新页面截图记录模板

```md
### 页面名 / 状态名

- 截图：`docs/screenshots/<name>.png`
- 验收环境：DSH Desktop 0.3.0-rc.2 · 1512×874 · 浅色 · 简体中文
- 结论：通过 / 有条件通过 / 不通过（条件：…）
- 对（正确性）：…
- 好（视觉 / 层级）：…
- 待改进：…（阻塞 / 应修 / 可选）
- 未验证范围：深色 / 窄屏 / 英文 / 读屏 / 键盘手测等
```

## 11 / Known Gaps（不是通过项）

- **深色主题**：CSS 全部用 DSH token + fallback，但本轮只完成浅色截图验收；深色下对比度与 token 表现未做截图认证。
- **英文界面**：所有 UI 文案为简体中文；`locale/en.json` 只有插件元数据英文。英文 UI 未做视觉验收。
- **窄屏 / 触控**：样式有 1120 / 860 / 620 断点与单元测试，但本轮没有逐页窄屏截图；小按钮 30–36px、图标按钮 34px 低于 44px 触屏建议，见 08。
- **键盘 / 读屏**：Modal 焦点环、Escape、aria 属性有自动化测试与代码约束，但没有完成人工键盘 / VoiceOver 测试；`title` 仍承担部分禁用按钮的原因说明，后续应加可见文案或 `aria-describedby`。
- **对比度**：未逐项计算所有 token 在浅 / 深主题下的 WCAG 对比度；不要声称已通过完整 WCAG AA 审计。
- **内容示例数据**：已有 profile 若在模板更新前完成首次 seed，示例母稿仍可能是旧模板文案（例如可见「先给判断」重复句）；新生成 / 重新生成或重新 seed 的项目会走已更新的模板。截图评审应先区分示例数据状态与布局问题。重置 seed 会清空当前示例数据，必须先备份。
- **未实现能力**：没有真实 LLM / DSH Agent Session、真实 Skill 调试、图片 / 视频生成、社交平台发布、多用户或定时调度。设计要求它们显示为未连接 / 仅配置 / 统计，不要补写不存在的入口。

---

**维护规则**：本文件与 `src/client/styles.ts` 的 token 一致性由 `test/design-contract.test.ts` 校验；改设计规范必须同步改实现与测试。历史决策与远期愿景在 `docs/design/`，不是实现清单。页面验收证据在 `docs/UI-ACCEPTANCE.md`，不是新的规范来源。

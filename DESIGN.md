---
version: 0.3.1
name: creator-studio-design-retool-warm
description: "雕龙阁（Creator Studio）v0.3 会话式创作入口的视觉规范：Retool 式暖炭与骨白。深炭导航、骨白工作画布、发丝方格、轻字重展示标题、方角数据格与极少量 sky / send-blue。任务书审阅与原生会话入口是新的视觉中心，规范以 src/client/styles.ts 的运行时 token 为准。"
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
  card-title:
    fontSize: 19px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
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
  shell:
    background: "var(--cs-bg)"
    textColor: "{colors.ink}"
    sidebarWidth: 228px
    contentMaxWidth: 1280px
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.pill}"
    minHeight: 38px
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    borderColor: "{colors.border-strong}"
    rounded: "{rounded.pill}"
  composer:
    backgroundColor: "color-mix(surface 82%, transparent)"
    borderColor: "{colors.ink}"
    rounded: "{rounded.hairline}"
    padding: 26px
  brief-review:
    backgroundColor: "color-mix(surface 82%, transparent)"
    borderColor: "{colors.ink}"
    rounded: "{rounded.hairline}"
    padding: "24px 26px"
  form:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.bone}"
    rounded: "{rounded.modal}"
  modal:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.bone}"
    rounded: "{rounded.modal}"
---

# 雕龙阁 Design System · v0.3.1（会话式创作）

## 01 / Visual Theme & Atmosphere

雕龙阁是 DeepSeek Harness 里的一个本地创作入口，不是内容生产流水线。视觉延续 **Retool · 暖炭与骨白**：228px 炭黑侧栏、骨白方格画布、1px 发丝边、2px 方角、固定浅色主题、无卡片阴影。页面轻量、留白充足，用户主要做三件事：

1. **创作**：在一个 composer 里写下想法、背景、诉求与方向，选 Bot 和渠道，先生成任务书；审阅 / 修改后才启动执行会话。
2. **管理方法**：Bot 是协同创作的领域助手（设定 + 绑定 Skill）；Skill 的创建和迭代由 Agent 对话完成，这里只读、对比、发布、回滚与删除。
3. **运行配置**：选择一个 DSH 文本模型，维护渠道的自然语言上下文。

视觉层级只保留三层：炭黑导航 → 骨白页面 → 用户当前要做的那一张工作卡（composer、待确认任务书、Skill 详情、Bot 卡或渠道卡）。不要把管理页面做成仪表盘；不显示生产看板、内容库、发布包、媒体库等 v0.2 旧实体。

## 02 / Color Palette & Roles

全部颜色 token 只在 `src/client/styles.ts` 的 `.cs-shell` 中定义一次，页面只消费 token。

- `canvas` `#e9ebdf`：骨白画布与方格线底色。
- `surface` / `surface-2` `#f4f4ee` / `#dfe0d4`：审阅卡、输入底与分层。
- `overlay` `#1c1c1b`：弹窗、toast；弹窗上使用 `bone` `#e9ebdf` 与 `charcoal-hairline` `#3f3f3d`。
- `ink` `#151515` 与 `ink-muted` `#64645d`：正文与次级信息；品牌按钮用 ink 底 + on-brand 字。
- `charcoal` / `charcoal-raised` / `charcoal-hairline` / `bone` / `bone-muted`：228px 炭黑侧栏及暗色表面。
- `success` `#245f45`、`warn` `#7a4f1e`、`error` `#9d3e2e`、`idle` `#77776e`：task brief / Skill 草稿状态、风险与等待态。只在语义处点色。
- `sky` `#d8e6f3`、`send-blue` `#518dd2`：信息提示左边线、少量链接式强调；不做大面积主色。

颜色可使用 `color-mix` 与 `transparent` 调透明度，但不能在页面里新造第二套主题。

## 03 / Typography Rules

- 页面标题使用 36–52px 的极轻展示字：`clamp(36px, 3.5vw, 52px)`、`font-weight: 330`、紧字距；这是唯一的大字号。
- 页面说明用 13–14px 的 muted 正文；任务书审阅卡标题 26px，卡片标题 18–19px、500 字重。
- 所有正文和控件为简体中文；标签与输入提示用 12px 左右；技能文件使用等宽只读 `<pre>`（13px，1.8 行高）展示原始 UTF-8 文本（`SKILL.md` 含 YAML frontmatter 与 Markdown），不展示可编辑表单。
- 代码 / Markdown 内容只读展示，保留换行和标点；不要用 `white-space: nowrap` 截断任务书正文或 Skill 正文。

## 04 / Component Stylings

### 外壳与导航

- 228px 炭黑侧栏，品牌「雕龙阁 / Creator Studio」点击回创作入口；四个入口：创作、Bot、Skill、模型与渠道。
- 当前页用深色高亮与 `aria-current="page"`；创作待确认数、Skill 未发布草稿数进入 `navBadge`，数字旁写明「待确认 / 待发布」，不只用颜色。
- 顶栏只保留面包屑、忙碌文字「· 处理中…」、`DSH 模型` 状态 pill 与刷新按钮。顶栏下方 `.cs-scroll` 是唯一滚动区。

### 创作 composer 与任务书审阅

- composer 是页面第一视觉中心：大 textarea（`aria-label="创作想法"`）、Bot 选择、可选多渠道 toggle（`aria-pressed`）、「生成任务书」主按钮。无文本模型时显示 warning 提示与「去选择模型」，按钮禁用。
- composer 下方是当前 Bot 的简介与绑定 Skill chips（最多 3 个再显示 `+N`）；再下方用两条短句说明「先出任务书 / 确认后再执行」，不写长篇说明。
- 生成中显示 `.cs-waitingStrip`，可打开任务书原生会话；待确认时在 `.cs-briefReview` 卡内直接编辑 **任务书标题** 与 **任务书正文**。卡内必须有「继续和 Agent 修改」与「确认并开始创作」两个动作；确认才启动执行会话。
- 最近会话列表展示每个 creation 的阶段（任务书生成中 / 待确认 / 执行会话已启动）、Bot、渠道、相对时间与可继续的原生会话入口。它是轻量历史，不是内容库，不保存稿件。
- 多个待确认任务书用 `.cs-briefTabs` 切换；确认后的记录保留任务书会话与执行会话入口。

### Bot

- Bot 页标题 `Bot`、eyebrow `协作 Bot`、右上「新建 Bot」；空态提示还没有 Bot 并给出新建入口。Bot 卡显示派生头像、Bot 名称、领域简介、Agent / DSH 环境 chips、绑定 Skill chips、revision 与「编辑设定」按钮；无说明时回退到领域设定首行。
- `RoleEditorModal`：标题「编辑 Bot · 名称」/「新建 Bot」，Bot 名称、领域简介、领域设定（textarea）、Agent Preset 选择、绑定 Skill checkbox 行；底部有「保存 Bot」与（≥2 Bot 时）「删除 Bot」。帮助文字说明设定 / stable Skill 进入两段会话，默认 Agent 留空；错误以 toast 显示。
- Agent preset 目录不可用 / broken / 当前未知值都要显式显示，不假装可用。

### Skill

- Skill 页面是只读方法库：左侧 268px 列表（未发布草稿用小圆点 + `cs-srOnly` 文字标记），右侧一张详情卡。
- 顶部主按钮「新建 Skill」直接打开 Agent 创作会话，**不提供名称 / 正文编辑表单**；详情「和 Agent 迭代」也启动原生会话。
- 每个 Skill 是一个 **Agent Skills 标准文件夹**（<https://agentskills.io/specification>）：根目录必须有 `SKILL.md`（YAML frontmatter + Markdown 正文），还可有 `references/`、`scripts/`、`assets/` 等 UTF-8 文本文件。详情显示说明、分类、文件夹 slug、stable 版本、草稿状态、绑定 Bot badges、**整个文件夹的只读浏览器**、版本列表与发布时间（含文件数）。按钮：A/B 调试、发布 stable、回滚上一版、删除（绑定 Bot 时禁用并 tooltip 解释）。
- 文件夹浏览使用 `.cs-skillFolder` 两栏：左侧 `.cs-skillTree` 224px 文件树（根 `.cs-skillRoot` 显示 `slug/` 与文件数；`.cs-skillGroup` 按 `references/`、`scripts/`、`assets/` 等目录分组）；文件按钮 `.cs-skillFileButton` 带文件夹 / 文件图标、`aria-label="查看文件 {path}"`、`aria-pressed`、`title={path}`。右侧 `.cs-skillFilePane` 顶部显示 `slug/path` 与类型，下面只读 `<pre class="cs-skillReadonly" aria-label="Skill 文件 {path}">` 展示选中文件原始内容。默认选中 `SKILL.md`，切Skill 时回到 `SKILL.md`；若当前 path 不在草稿中则回退到 `SKILL.md`。展示的是当前草稿文件夹（若与 stable 一致即完整 Skill），不能在此编辑或新建文件。
- 文件树与内容面板在 860px 以下上下堆叠；620px 以下隐藏文件类型小字、标题行改纵向。视觉只使用既有 `--cs-surface / --cs-surface2 / --cs-border / --cs-ink / --cs-muted`，不新增主题 token；高亮由选中文件左侧 2px 炭黑线 + `surface2` 底 + `aria-pressed` 共同表达，不只用颜色。
- 草稿与 stable 不同时显示 info 提示，强调 Bot 仍用 stable；发布 / 回滚由 Host 校验。
- `SkillCompareModal`：A/B 版本下拉（历史版本 / 草稿）、测试任务、DSH 评审 Switch 与可选评审标准、两个候选输出卡、评审结论（winner 徽章 / 分数 / 摘要 / 理由 / tokens）。同文件夹或同版本禁用并解释；对比只在真实 DSH 会话中运行，以整个 Skill 文件夹为上下文，不写回 Skill。
- 能力边界文案：只支持 UTF-8 文本（≤32 个、单文件 ≤64,000 字符、全目录 ≤256,000 字符），不支持二进制 / 图片 / PDF 上传或 `scripts/` 自动执行；文件内容只预览不渲染。

### 模型与渠道

- 文本模型区是一张 engine 卡：当前 label + provider 或「尚未选择模型」，一个「选择 / 更换模型」按钮。`TextModelModal` 从 DSH `model.catalog` 读取服务与模型，凭据由 DSH 提供；无模型或目录失败显示空态与失败原因，保存按钮禁用。
- 渠道规则区显示 `渠道数量`、新建渠道 icon button、三列渠道卡（名称、平台 · 形态、完整自然语言上下文、revision 与「作为自然语言上下文」chip）；编辑 / 删除使用带 `aria-label` 的 icon button，至少保留一个渠道。
- `ChannelEditorModal` 只有名称、平台、产物形态、规则上下文；自然语言进入两段会话的渠道上下文，不做数字长度校验。

### 弹窗、反馈与空态

- 统一使用 `core.Modal`：`role="dialog"`、`aria-modal`、关闭按钮、Esc / 点击背景关闭、焦点圈定在弹窗内。危险操作（删除 Bot / Skill）留在编辑弹窗或 `ConfirmDialog` 中，文案写明后果。
- 所有异步操作在按钮上显示「正在…」与 spinner，并置 `disabled`；失败以 toast（error）或内联 warning 显示，不静默重置输入。
- 空态：Bot / Skill / 最近会话 / 模型目录 / 渠道均有明确空态与下一步按钮；不使用装饰性图表。
- 仅图标按钮必须有 `aria-label` 与 `title`；checkbox / switch 保持原生语义；阶段用文字徽章与色彩双编码。

## 05 / Layout Principles

- 侧栏 228px，内容最大 `max-width: 1280px`；页面水平内边距 40px（窄屏收窄），顶栏 54px 起。
- 创作页为单列主要工作流：composer → Bot 提示 → 任务书审阅（若存在）→ 最近会话。管理页 Bot 最多两列卡片；Skill 为「列表 + 详情」两栏；模型与渠道上下两区。
- 留白优先于分隔线：使用发丝边、顶线与 2px 方角；不要阴影浮层、圆角卡片堆叠或大 marketing hero。
- 响应式断点：1120px（管理页两栏收窄 / Skill 栏调整）、860px（侧栏与内容改为窄屏排布）、620px（单列、内边距与按钮换行）。断点规则在 `styles.ts` 的 `@media (max-width: ...)` 中，必须与 DESIGN 同步。

## 06 / Depth & Elevation

- 固定浅色平面体系；卡片 0 阴影，只用 1px border、炭黑顶线与背景明度区分层级。
- 唯一允许的阴影是 toast / 浮层用于离开画布；modal 用遮罩 `overlay` + 轻阴影，背景页面不可交互。
- 方角：卡片 2px，modal 4px；pill 只用于状态 tags、渠道 chips 与主按钮。不要恢复 v0.1 的大圆角 / 暖纸主题。

## 07 / Do's and Don'ts

### Do

- 先给用户一个明确的下一步：「生成任务书」→ 审阅卡 →「确认并开始创作」→ 原生执行会话。
- 把 Agent 写入路径讲清楚：任务书与 Skill 都由原生会话中的工具保存回本地库，UI 只展示真实保存结果。
- 让不可用状态可理解：无模型 / 无 Agent bridge / 绑定 Bot / 同版本 / 最后一个 Bot 或渠道都要解释原因并提供出路。
- 用短中文、具体动词、真实对象名；空态与禁用态都写出当前条件。
- 所有页面、样式、文案改动后，先跑 `pnpm design:check` 与 `pnpm verify`，再做真实 DSH 窗口截图与 UI-ACCEPTANCE 判定。

### Don't

- 不要恢复内容库、创作流、审稿、人工确认、导出 ZIP、媒体库或素材生成；v0.3 只保留会话启动器 + 管理。
- 不要在 UI 里给 Skill 名称 / 正文编辑表单，也不要在任务书会话外启动执行会话。
- 不要用静默回退的离线模板 / 一次性 LLM 充当 Agent；不要篡改真实工具保存结果。
- 不要增加第二套 token、页面级主题、重复 hex、卡片阴影或大圆角；不要隐藏关键状态文字只靠颜色。
- 不要把未做真实窗口验收的页面写成通过；不要用 jsdom 或旧截图替代新截图。

## 08 / Responsive Behavior

- `>1120px`：228px 侧栏 + 1280px 主区；Skill 列表 268px + 详情；Bot 2 列；渠道 3 列。
- `<=1120px`：内容左右内边距收窄，Skill 布局与 Bot 列宽调整；渠道仍尽量多列以保持可扫读。
- `<=860px`：侧栏压缩为 icon rail（不丢 `aria-label`）；顶栏 / 页头换行；渠道网格改为 2 列。
- `<=620px`：主区单列；composer 底栏、任务书 footer、渠道卡与弹窗 footer 自动换行；所有按钮保持至少 38px 高。固定桌面浅色是验收范围；窄屏、深色、英文 UI 未手测时在验收记录中如实标出。

## 09 / Agent Prompt Guide

- 开始 UI 工作前先读本文件与 `docs/UI-ACCEPTANCE.md`，再查 `src/client/core.tsx`、`pages-create.tsx`、`pages-studio.tsx` 与 `styles.ts` 的现有类，优先复用 `.cs-btn`、`.cs-chip`、`.cs-card`、`.cs-inlineNotice`、`.cs-brief*`、`.cs-skill*`、`.cs-channel*`。
- 全局 token 只改 `.cs-shell` 顶部；新增颜色 / 圆角 / 字重必须同步本文件与 design-contract。页面级局部 class 只能消费 `var(--cs-*)`。
- 新增 UI 必须同时提供：空态、加载态、错误态、禁用态与 `aria-label` / `title`；修改交互要补 jsdom 测试和真实 DSH 窗口复验。
- 任务书与 Skill 的写路径只有 `creator_studio_brief_save`、`creator_studio_skill_save` 两个工具；客户端 / Host 不可绕过 `StudioEngine.dispatch` 直接写状态。
- 任何「页面完成」结论必须引用 `docs/UI-ACCEPTANCE.md` 中对应截图和判定；尚未在真实窗口验证的项明确写「尚未验证」。

### 快速令牌

- 画布 `var(--cs-bg)`，卡面 `var(--cs-surface)` / `color-mix(...)`，文字 `var(--cs-text)` / `var(--cs-muted)`，发丝边 `var(--cs-border)`。
- 语义色：`var(--cs-success)`、`var(--cs-warn)`、`var(--cs-error)`、`var(--cs-blue)`。
- 主按钮 `.cs-btn--primary`；图标按钮 `.cs-iconButton` 必须有 `aria-label` + `title`；状态 `.cs-chip`、`.cs-badge`；任务书审阅 `.cs-briefReview`。
- 关键布局类：`.cs-briefReview`、`.cs-briefTop`、`.cs-skillLayout`、`.cs-channelGrid`、`.cs-roleGrid`、`.cs-composerBar`、`.cs-inlineNotice`、`.cs-sessionRow`；响应式规则与这组类名一同维护。

## 10 / 页面完成门禁

**页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。** 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。每次页面 / 样式 / 文案或交互改动，必须在 build 后重新进入真实 DSH 窗口，截图保存到 `docs/screenshots/`，并在 `docs/UI-ACCEPTANCE.md` 写明通过 / 有条件通过 / 不通过、剩余问题与尚未验证范围。没有真实截图和判定记录的页面不算完成。

截图只保留雕龙阁区域（裁掉 DSH 外部侧栏，不包含私人会话名、账号或其他产品内容）；当前验收环境是 DSH Desktop 浅色桌面 / 简体中文 / 桌面宽度。每张截图必须大于 100 KB、为 PNG，被 UI-ACCEPTANCE 引用，并被 `test/design-contract.test.ts` 检查存在与格式。

## 11 / Known Gaps（不是通过项）

- 窄屏 / 深色 / 英文 UI、键盘和读屏全流程手测未覆盖；固定浅色主题没有深色模式。
- 真实长任务耗时 / 用量只记录验收当次会话，不做跨机器 SLA、成本账本或并发竞态证明。
- Skill A/B 的评审结果由模型生成，不是绝对质量分；最终真实 A/B 的成功 / 失败证据需按 UI-ACCEPTANCE 记录的验收范围为准。
- 自动刷新 / 原生会话列表同步取决于 DSH `sessions` 服务；未验证的 DSH 版本或其他 profile 不保证。

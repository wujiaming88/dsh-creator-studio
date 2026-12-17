---
version: 0.5.0
name: creator-studio-design-retool-warm
description: "雕龙阁（Creator Studio）v0.5 创作全生命周期的视觉规范：Retool 式暖炭与骨白。深炭导航、骨白工作画布、发丝方格、轻字重展示标题、方角数据格与极少量 sky / send-blue。v0.5 保留 v0.4 的界面减法，并新增附件、草稿与创作生命周期控件；规范以 src/client/styles.ts 的运行时 token 为准。"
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

# 雕龙阁 Design System · v0.5.0（创作全生命周期）

## 01 / Visual Theme & Atmosphere

雕龙阁是 DeepSeek Harness 里的一个本地创作入口，不是内容生产流水线。视觉延续 **Retool · 暖炭与骨白**：228px 炭黑侧栏、骨白方格画布、1px 发丝边、2px 方角、固定浅色主题、无卡片阴影。页面轻量、留白充足，用户主要做四件事：

1. **创作**：在一个 composer 里写下想法、背景、诉求与方向，选 Bot 和平台，按需添加图片 / 文件附件与保存草稿；先生成任务书，审阅 / 修改后才启动执行会话。记录区承接生成中、待确认、进行中、已完成、已归档的入口状态。
2. **管理方法**：Bot 是协同创作的领域助手（设定 + 绑定 Skill）；Skill 的创建和迭代由 Agent 对话或用户上传 ZIP / 文件夹完成，这里只读、对比、发布、回滚与删除。
3. **维护平台规则**：在独立的「平台」页维护平台自然语言上下文。
4. **配置模型**：在独立的「配置」页选择一个 DSH 文本模型。

视觉层级只保留三层：炭黑导航 → 骨白页面 → 用户当前要做的那一张工作卡（composer、待确认任务书、Skill 详情、Bot 卡、平台卡）。不要把管理页面做成仪表盘；不显示生产看板、内容库、发布包、媒体库等 v0.2 旧实体。v0.5 的新增成分只服务于「把资料带进会话」与「管理一次创作的入口状态」，不把附件或记录做成第二个内容库。

## 02 / Color Palette & Roles

全部颜色 token 只在 `src/client/styles.ts` 的 `.cs-shell` 中定义一次，页面只消费 token。

- `canvas` `#e9ebdf`：骨白画布与方格线底色。
- `surface` / `surface-2` `#f4f4ee` / `#dfe0d4`：审阅卡、输入底、附件 chip 与分层。
- `overlay` `#1c1c1b`：弹窗、toast；弹窗上使用 `bone` `#e9ebdf` 与 `charcoal-hairline` `#3f3f3d`。
- `ink` `#151515` 与 `ink-muted` `#64645d`：正文与次级信息；品牌按钮用 ink 底 + on-brand 字。
- `charcoal` / `charcoal-raised` / `charcoal-hairline` / `bone` / `bone-muted`：228px 炭黑侧栏及暗色表面。
- `success` `#245f45`、`warn` `#7a4f1e`、`error` `#9d3e2e`、`idle` `#77776e`：阶段、草稿状态、风险与等待态。只在语义处点色。
- `sky` `#d8e6f3`、`send-blue` `#518dd2`：信息提示左边线、少量链接式强调；不做大面积主色。

颜色可使用 `color-mix` 与 `transparent` 调透明度，但不能在页面里新造第二套主题。

## 03 / Typography Rules

- 页面标题使用 36–52px 的极轻展示字：`clamp(36px, 3.5vw, 52px)`、`font-weight: 330`、紧字距；这是唯一的大字号。
- 页面标题只保留对象名（创作 / Bot / Skill / 平台 / 配置），不配 eyebrow 或长副标题。页面说明不再铺在画布上；用户证据是输入框、对象内容与控件本身。
- 表单只在编辑弹窗内保留短标签（名称 / 简介 / 设定 / Agent / Skill / 服务 / 模型 / 所属平台 / 产物形态 / 平台规则上下文）；提示语只留占位符，不写第二段解释。状态用少量 Badge 或条件渲染的按钮表达。
- 任务书审阅卡保留 28px 的卡片标题（任务名）与 15px 标题输入，正文为 13.5px 等宽编辑器；卡片标题 18–19px、500 字重。所有正文和控件为简体中文。
- 技能文件使用等宽只读 `<pre>`（13px，1.8 行高）展示原始 UTF-8 文本（`SKILL.md` 含 YAML frontmatter 与 Markdown），不展示可编辑表单。
- 附件名称、大小和元数据用 12–12.5px；长文件名在 chip 内省略，完整名称 / 大小 / 图片尺寸由 `title` 与 `aria-label` 提供。不要用 `white-space: nowrap` 截断任务书正文或 Skill 正文。

## 04 / Component Stylings

### 外壳与导航

- 228px 炭黑侧栏，品牌只显示「雕龙阁」并点击回创作入口；五个入口：创作、Bot、Skill、平台、配置。不显示英文副标题与底部「本地已保存 / 仅本机」。
- 当前页用深色高亮与 `aria-current="page"`。创作待确认数、Skill 未发布草稿数使用只显示数字的 `.cs-navBadge`；含义由 `aria-label`（如「Skill 2」）与 `title`（如「2 项待发布」）补足，不只用颜色。
- 顶栏不显示重复当前页的面包屑或常驻 `DSH 模型` pill；只在右侧保留带 `aria-label` 的刷新按钮，忙碌时紧邻显示「处理中…」。顶栏下方 `.cs-scroll` 是唯一滚动区。

### 创作 composer、草稿与附件

- composer 是页面第一视觉中心：大 textarea（`aria-label="创作想法"`，单行占位符「写下你的想法、背景、诉求和方向…」）、带角色图标的 Bot 选择（`aria-label="选择 Bot"`）、带平台图标的平台 toggle 组（`role="group"`，`aria-label="选择交付平台"`，按钮 `aria-pressed`）与「生成任务书」主按钮。无文本模型时才显示 warning「选择文本模型后才能开始。」与「去选择」，按钮禁用。不显示可见的「Bot」「平台」文字标签。
- 草稿存在时在 composer 顶部显示 `草稿` Badge 和「清空」（`aria-label="清空创作草稿"`，仅文字按钮，不抢主线）。底栏在「生成任务书」左侧提供次按钮「保存草稿」，保存中显示 spinner；没有内容时禁用。保存是显式动作，不做焦点竞争式的隐式并发自动保存。
- 回形针「附件」按钮位于 Bot / 平台选择之后、主按钮之前；`aria-label="添加附件"`，达到 8 个上限后禁用并给出 tooltip。隐藏的 `<input type="file" multiple aria-label="上传图片或文件">` 负责本地选择；上传 / 启动时按钮显示 spinner 与「正在添加附件…」「正在启动…」。
- 附件区在 textarea 下方、底栏上方，使用 `.cs-attachmentList` 与 `.cs-attachmentChip`：图标、名称、大小（图片含 `宽×高`）、移除 icon button（`aria-label="移除附件 {name}"`、带 `title`）。上传时出现「正在添加附件…」状态；本地读取 / 数量 / 单文件超限或 Host 校验错误在附件区用 `.cs-uploadError`（`role="alert"`）说明，不静默吞掉。
- 已保存草稿被「生成任务书」消费后，附件引用与本次创作绑定；待确认任务书卡只读显示 `.cs-briefFiles` 附件名称（`aria-label="本次附件"`），不在审阅卡编辑附件，也不会额外上传一份。
- composer 下方不铺 Bot 简介、绑定 Skill chips、「先出任务书 / 确认后再执行」说明或空记录列表。

### 待确认任务书与创作记录

- 生成中显示单行 `.cs-waitingStrip`（「{Bot}」正在生成任务书）与「查看会话」；待确认时在 `.cs-briefReview` 卡顶部显示 `待确认` Badge、Bot 头像 / 名称与平台 chips，直接编辑任务书标题输入与正文 textarea（`aria-label="任务书标题"` / `"任务书正文"`，不显示可见字段标签）。卡内只有「让 Agent 修改」与「开始创作」两个动作，以及折叠的「原始想法」；有附件时只读展示文件名；确认才启动执行会话。
- 创作记录区只在存在 creation 时出现，标题「创作记录」；右侧 `role="group" aria-label="筛选创作记录"` 的「当前 / 已归档 / 全部」文字按钮带数量（`aria-pressed`），默认「当前」。归档记录不再渲染在待确认 / 生成中区域。
- 每行 `.cs-sessionRow` 展示头像、任务标题（无 task brief 时用想法摘要）、阶段 Badge、Bot、平台、附件回形针计数（有附件时，`title` 列出名称）与相对时间。阶段为 `生成中` / `待确认` / `进行中` / `已完成` / `已归档`；这是轻量入口状态，不是内容库，不保存稿件。
- 行内文字动作按状态出现：待确认（未归档、未执行）给「审阅任务书」；无任务书且未归档给「查看会话」；已执行给「打开执行会话」（归档时为次按钮）和「任务书会话」。生命周期 icon button 全部有 `aria-label`（含任务标题）与 `title`：进行中给「标记完成」，已完成给「重新打开」，任意未归档给「归档」「复用为新创作」，已归档给「恢复」「复用为新创作」「删除记录」。
- 归档筛选无结果时显示「没有已归档的创作。」；当前筛选为空但存在归档时显示简短恢复提示。删除前用 `core.Modal` 确认，标题「删除创作记录」，说明只删除本地记录、不删除 DSH 原会话。
- 多个待确认任务书用 `.cs-briefTabs` 切换，标签标题代替额外说明；确认后的记录保留任务书会话与执行会话入口。

### Bot

- Bot 页只有标题 `Bot` 与右上「新建 Bot」；空态只显示图标与「还没有 Bot」，不重复说明和按钮。Bot 卡只显示派生头像、名称、单行领域简介，以及右上带 `aria-label="编辑 {名称}"` 的铅笔 icon button；不显示 Agent / DSH / 绑定 Skill chips、`+N` 或 revision。无说明时回退到领域设定首行；完整简介通过 `title` 可读。
- `RoleEditorModal`：标题「编辑 Bot · 名称」/「新建 Bot」，字段为名称、简介、设定（textarea）、Agent、Skill 选择器；底部有「保存」与（≥2 Bot 时）「删除 Bot」。不显示副标题、帮助段落；无 Skill 时只留一句「还没有 Skill」。错误以 toast 显示。
- Skill 选择器使用 `.cs-skillPicker` 两列滚动卡（<=860px 单列，<=620px 限高）与 `.cs-skillPick`：checkbox、名称、`vN stable`、有差异时 `草稿待发布`、最多两行的 `description`、`分类 · N 个文件`（N 为 stable 文件数）。选中态由 `aria-checked` 的 checkbox、边框与 `--cs-tone` 共同表达。完整说明由选择器承载，Bot 卡不重复。
- Agent preset 目录不可用 / broken / 当前未知值仍要显式显示（环境 message、`不可用`、`当前配置` option），不假装可用。

### Skill

- Skill 页面是只读方法库：左侧 268px 列表只显示图标、名称与未发布草稿的小圆点（`cs-srOnly` + `title` 文字），右侧一张详情卡。页面标题 `Skill` 与页头按钮「上传 Skill」「新建 Skill」；空态同样提供这两个入口（上传不依赖文本模型，新建依赖文本模型）。
- 「新建 Skill」直接打开 Agent 创作会话，**不提供名称 / 正文编辑表单**；详情「和 Agent 迭代」也启动原生会话，A/B 按钮可见文字为 `A/B`、`aria-label="A/B 调试"`。
- 「上传 Skill」打开 `SkillUploadModal`：标题「上传 Skill」，只含一句说明「ZIP 或文件夹，根目录包含 SKILL.md；校验通过后直接可用。」、`.cs-uploadChoices` 中的两个选择按钮（「选择 ZIP」/「选择文件夹」，带文件图标与 `.zip` / 含 SKILL.md 目录小字）和取消；`working` 时显示「正在校验…」并禁用选择与取消。失败 / 读取错误以 `.cs-uploadError`（`role="alert"`）内联显示并保持弹窗；成功后调用 `onUploaded` 并关闭。隐藏的 file input 有 `aria-label="选择 Skill ZIP 文件"` / `"选择 Skill 文件夹"`。
- 每个 Skill 是一个 **Agent Skills 标准文件夹**（<https://agentskills.io/specification>）：根目录必须有 `SKILL.md`（YAML frontmatter + Markdown 正文），还可有 `references/`、`scripts/`、`assets/` 等 UTF-8 文本文件。详情顶部只有名称、最多两行的说明与两个状态 Badge：`v{stableVersion} stable`，草稿有差异时再显示 `草稿待发布`。不显示分类、slug chip、绑定 Bot Badge、`草稿与 stable 一致` 或长警告。
- 动作按状态出现：`A/B` 在不可比或没有模型时禁用并 tooltip 说明；`发布`（`aria-label="发布 stable"`）只在草稿有差异时渲染；`回滚`（`aria-label="回滚上一版"`）只在 `stableHistory.length > 1` 时渲染；删除 icon button 绑定 Bot 时禁用并以 tooltip 说明。缺少的历史仍可在 A/B 版本下拉中选择；底部版本列表已删除。发布 / 回滚由 Host 校验。
- 文件夹浏览使用 `.cs-skillFolder` 两栏：左侧 `.cs-skillTree` 224px 文件树（根 `.cs-skillRoot` 显示 `slug/` 与文件数；`.cs-skillGroup` 按 `references/`、`scripts/`、`assets/` 等目录分组）；文件按钮 `.cs-skillFileButton` 带文件夹 / 文件图标、`aria-label="查看文件 {path}"`、`aria-pressed`、`title={path}`。右侧 `.cs-skillFilePane` 顶部只显示 `slug/path`，下面只读 `<pre class="cs-skillReadonly" aria-label="Skill 文件 {path}">` 展示选中文件原始内容。默认选中 `SKILL.md`，切 Skill 时回到 `SKILL.md`；若当前 path 不在草稿中则回退到 `SKILL.md`。展示的是当前草稿文件夹（若与 stable 一致即完整 Skill），不能在此编辑或新建文件。内容区标题只显示 `草稿` 或 `文件`，不写文件类型小字、计数说明或只读提醒。
- 文件树与内容面板在 860px 以下上下堆叠。视觉只使用既有 `--cs-surface / --cs-surface2 / --cs-border / --cs-ink / --cs-muted`，不新增主题 token；高亮由选中文件左侧 2px 炭黑线 + `surface2` 底 + `aria-pressed` 共同表达，不只用颜色。
- `SkillCompareModal`：标题 `A/B · {name}`，无副标题；A / B 版本下拉（历史版本 / 草稿）、任务、DSH 评审 Switch 与可选评审标准、两个候选输出卡、评审结论（winner 徽章 / 分数 / 摘要 / 理由 / tokens），不显示 Session 技术脚注。同版本时提示「A、B 不能相同。」并禁用；对比只在真实 DSH 会话中运行，以整个 Skill 文件夹为上下文，不写回 Skill。
- 能力边界文案：只支持 UTF-8 文本（≤32 个、单文件 ≤64,000 字符、全目录 ≤256,000 字符），不支持二进制 / 图片 / PDF 文件成为 Skill 资源，也不自动执行 `scripts/`；文件内容只预览不渲染。手动上传只接受 ZIP / 文件夹并受客户端 ZIP 体积 / 条目 / 解压上限与 Host 统一校验约束。

### 平台

- 「平台」页标题 `平台`；右上主按钮「新建平台」（带 plus 图标）。平台卡沿用 `.cs-channelGrid` / `.cs-channelCard`：名称、所属平台 · 产物形态、最多三行的自然语言上下文摘要，`title` 保留全文；不显示平台数量、revision、时间或「作为自然语言上下文」chip。
- 卡内编辑 / 删除 icon button 带 `aria-label="编辑平台 {name}"` / `"删除平台 {name}"`；至少保留一个平台，最后一个禁用并 `title="至少保留一个平台"`。空态「还没有平台」。
- `ChannelEditorModal` 标题「编辑平台 · {name}」/「新建平台」；可见短标签为 名称 / 所属平台 / 形式 / 说明，具体语义由 `aria-label` 补足：`平台名称` / `所属平台` / `产物形态` / `平台规则上下文`；主按钮「保存 / 创建」。不显示帮助段落或长 placeholder。自然语言进入两段会话的平台上下文，不做数字长度校验。

### 配置

- 「配置」页标题 `配置`；只包含 `<section aria-label="DSH 文本模型">` 的一条 `.cs-engineRow`：左侧圆形图标、`文本模型`、模型 label · provider（或「未选择」），右侧只显示「更换」或「选择」（`aria-label="更换模型"` / `"选择模型"`）。不显示「当前」chip、底部说明或大块 engine 卡，也不混入平台规则。
- `TextModelModal` 标题「选择模型」，从 DSH `model.catalog` 读取服务与模型；字段为「服务」「模型」，主按钮「启用」；无模型或目录失败显示空态、失败原因与禁用按钮。

### 弹窗、反馈与空态

- 统一使用 `core.Modal`：`role="dialog"`、`aria-modal`、关闭按钮、Esc / 点击背景关闭、焦点圈定在弹窗内。危险操作（删除 Bot / Skill、删除创作记录）留在编辑弹窗或 `ConfirmDialog` / `Modal` 中，文案写明后果。
- 所有异步操作在按钮上显示「正在…」与 spinner，并置 `disabled`；失败以 toast（error）或内联 warning / alert 显示，不静默重置输入；附件本地校验错误保留在附件区。
- 空态：Bot / Skill 只保留图标 + 标题，下一步动作由页头主按钮承担；没有创作记录时整个记录区隐藏；模型目录空态给出 DSH 设置出路与禁用主按钮；当前筛选无记录时只给一句短状态。不使用装饰性图表或第二段解释。
- 仅图标按钮必须有 `aria-label` 与 `title`；checkbox / switch 保持原生语义；阶段与草稿状态用文字徽章与色彩双编码。

### v0.5 增量审计（产品经理视角）

| 层级 | 新增 / 调整 | 表达方式 | 必须保留 |
| --- | --- | --- | --- |
| 导航 | 「模型与渠道」拆为「平台」「配置」 | 五个入口：创作 / Bot / Skill / 平台 / 配置，各自独立页 | 当前页 `aria-current`、数字徽标与可读单位 |
| 创作 | 草稿、附件与生命周期状态 | 草稿 Badge + 保存 / 清空；回形针按钮与附件 chip；记录阶段 Badge、筛选与 icon button；删除用确认弹窗 | 想法与任务书正文、附件名称 / 大小 / 移除、原文与操作可读、错误 toast / inline、没有最终稿件库 |
| Bot | Skill 选择信息更完整 | 两列滚动选择卡：名称、`vN stable`、`草稿待发布`、两行说明、`分类 · N 个文件` | checkbox 绑定、至少一个 Bot、无 Skill 空态、Agent 可用性 |
| Skill | 上传即用 | 页头「上传 Skill」+ 两选一弹窗 + 校验错误 inline；成功后直接是 stable 或最新 stable 版本 | 只读文件夹、发布 / 回滚 / A/B / 删除保护、UTF-8 文本上限、无名称 / 正文编辑表单 |
| 平台 / 配置 | 拆分职责 | 平台页只维护规则；配置页只选择文本模型；字段标签用平台 / 所属平台 / 规则上下文 / 服务 / 模型 | 至少一个平台、最后保护、模型目录失败原因、模型选择 / 更换 |
| 可访问性 | 新增图标动作与上传入口 | 全部 icon button 带 `aria-label` + `title`；上传选择是 button + 隐藏 input；附件移除含文件名；筛选 `aria-pressed` | 键盘路径、focus trap、`aria-pressed` / `aria-current`、文字 + 色彩双编码 |

## 05 / Layout Principles

- 侧栏 228px，内容最大 `max-width: 1280px`；页面水平内边距 40px（窄屏收窄），顶栏 54px 起。
- 创作页为单列主要工作流：待确认任务书 / 生成中提示（若存在）→ composer（草稿、附件、Bot / 平台、保存草稿 / 生成）→ 无模型提示 → 创作记录（仅存在记录时）。管理页 Bot 最多两列卡片；Skill 为「列表 + 详情」两栏；平台、配置各自独立页面。
- 附件 chip 在 composer 内自动换行，不占用超出卡宽；记录行动作在 860px 以下靠左并可换行；Bot Skill 选择器在 860px 以下单列，620px 以下限高滚动。
- 留白优先于分隔线：使用发丝边、顶线与 2px 方角；不要阴影浮层、圆角卡片堆叠或大 marketing hero。
- 响应式断点：1120px（管理页两栏收窄 / Skill 栏调整）、860px（侧栏与内容改为窄屏排布）、620px（单列、内边距与按钮换行）。断点规则在 `styles.ts` 的 `@media (max-width: ...)` 中，必须与 DESIGN 同步。

## 06 / Depth & Elevation

- 固定浅色平面体系；卡片 0 阴影，只用 1px border、炭黑顶线与背景明度区分层级。
- 唯一允许的阴影是 toast / 浮层用于离开画布；modal 用遮罩 `overlay` + 轻阴影，背景页面不可交互。
- 方角：卡片 2px，modal 4px；pill 只用于状态 tags、平台 chips 与主按钮。附件 chip 沿用 2px 发丝边方角，不做浮卡。不要恢复 v0.1 的大圆角 / 暖纸主题。

## 07 / Do's and Don'ts

### Do

- 先给用户一个明确的下一步：「生成任务书」→ 待确认任务书 →「开始创作」→ 原生执行会话；执行后利用记录行的「标记完成 / 重新打开 / 归档」管理入口。
- 把 Agent 写入路径讲清楚：任务书与 Agent 新建 / 迭代的 Skill 都由原生会话中的工具保存回本地库，UI 只展示真实保存结果；手动上传的 Skill 由 Host 统一校验后立即可用。
- 让不可用状态可理解：无模型 / 无 Agent bridge / 无 attachments 服务 / 绑定 Bot / 同版本 / 最后一个 Bot 或平台 / 附件超限 / 校验失败都要解释原因并提供出路。
- 用短中文、具体动词、真实对象名；一屏只给一个主线动作。只有用户可能不知道下一步或危险后果时才写一句话，条件能由状态 / 按钮表达就不再加第二行文字。
- 对象内容（Bot 简介、Skill 说明、平台上下文、任务书正文、附件名称）是内容，不是说明文；说明文只留在编辑弹窗的占位符、tooltip、`aria-label` 与错误提示里。
- 所有页面、样式、文案改动后，先跑 `pnpm design:check` 与 `pnpm verify`，再做真实 DSH 窗口截图与 UI-ACCEPTANCE 判定。

### Don't

- 不要恢复内容库、创作流、审稿、人工确认、导出 ZIP、媒体库或素材生成；当前版本只保留会话启动器 + 管理 + 创作入口状态。
- 不要在 UI 里给 Skill 名称 / 正文编辑表单，也不要在任务书会话外启动执行会话。
- 不要把附件或生命周期状态扩展成稿件存储 / 素材库 / 审批流；删除创作记录不删除 DSH 会话或附件存储，脚本不能暗示它会。
- 不要用静默回退的离线模板 / 一次性 LLM 充当 Agent；不要篡改真实工具保存结果，也不要在没有 DSH `attachments` 服务时伪造附件成功。
- 不要增加第二套 token、页面级主题、重复 hex、卡片阴影或大圆角；不要隐藏关键状态文字只靠颜色。
- 不要把设计规范、字段解释或操作教程铺到正常界面上；不要用三个同义标签重复同一状态（页头 eyebrow、卡片说明、提示条与底部附注只留一个最靠近决策的位置）。
- 不要恢复已删除的版本列表、平台 revision / 时间、Skill 分类与绑定 Bot chips、常驻禁用发布 / 回滚按钮、空创作记录区或空态长说明。需要时用状态 Badge、条件渲染、tooltip 与弹窗内内容承载。
- 不要把未做真实窗口验收的页面写成通过；不要用 jsdom 或旧截图替代新截图。

## 08 / Responsive Behavior

- `>1120px`：228px 侧栏 + 1280px 主区；Skill 列表 268px + 详情；Bot 2 列；平台 3 列；记录行动作右对齐。
- `<=1120px`：内容左右内边距收窄，Skill 布局与 Bot 列宽调整；平台仍尽量多列以保持可扫读。
- `<=860px`：侧栏压缩为 icon rail（不丢 `aria-label`）；顶栏 / 页头换行；平台网格改为 2 列；Bot Skill 选择器改单列；记录行与操作区靠左、可换行。
- `<=620px`：主区单列；composer 底栏、任务书 footer、平台卡与弹窗 footer 自动换行；保存草稿 / 生成任务书保持至少 38px 高；Bot Skill 选择器限高滚动；上传来源选择改单列。固定桌面浅色是验收范围；窄屏、深色、英文 UI 未手测时在验收记录中如实标出。

## 09 / Agent Prompt Guide

- 开始 UI 工作前先读本文件与 `docs/UI-ACCEPTANCE.md`，再查 `src/client/core.tsx`、`pages-create.tsx`、`pages-studio.tsx` 与 `styles.ts` 的现有类，优先复用 `.cs-btn`、`.cs-chip`、`.cs-card`、`.cs-inlineNotice`、`.cs-brief*`、`.cs-skill*`、`.cs-channel*`、`.cs-attachment*`、`.cs-record*`。
- 全局 token 只改 `.cs-shell` 顶部；新增颜色 / 圆角 / 字重必须同步本文件与 design-contract。页面级局部 class 只能消费 `var(--cs-*)`；v0.5 样式集中在 `styles.ts` 末尾的 `/* v0.5 — attachments, upload and creation lifecycle. */` 层，旧规则保留但不新增重复 token。
- 新增 UI 必须同时提供：空态、加载态、错误态、禁用态与 `aria-label` / `title`；修改交互要补 jsdom 测试和真实 DSH 窗口复验。
- 任务书与 Agent Skill 的写路径只有 `creator_studio_brief_save`、`creator_studio_skill_save` 两个工具；手动 Skill 上传走 `skill.upload` 引擎动作并经过 `prepareUploadedSkillFolder` 统一校验；所有状态只经 `StudioEngine.dispatch`。
- 任何「页面完成」结论必须引用 `docs/UI-ACCEPTANCE.md` 中对应截图和判定；尚未在真实窗口验证的项明确写「尚未验证」。

### 快速令牌

- 画布 `var(--cs-bg)`，卡面 `var(--cs-surface)` / `color-mix(...)`，文字 `var(--cs-text)` / `var(--cs-muted)`，发丝边 `var(--cs-border)`。
- 语义色：`var(--cs-success)`、`var(--cs-warn)`、`var(--cs-error)`、`var(--cs-blue)`。
- 主按钮 `.cs-btn--primary`；图标按钮 `.cs-iconBtn` / `.cs-iconButton` 必须有 `aria-label` + `title`；状态 `.cs-chip`、`.cs-badge`；任务书审阅 `.cs-briefReview`。
- 关键布局类：`.cs-briefReview`、`.cs-briefTop`、`.cs-skillLayout`、`.cs-channelGrid`、`.cs-roleGrid`、`.cs-composerBar`、`.cs-inlineNotice`、`.cs-sessionRow`、`.cs-skillFolder`、`.cs-skillTree`、`.cs-skillFileButton`、`.cs-skillFilePane`；响应式规则与这组类名一同维护。

## 10 / 页面完成门禁

**页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录。** 只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成。每次页面 / 样式 / 文案或交互改动，必须在 build 后重新进入真实 DSH 窗口，截图保存到 `docs/screenshots/`，并在 `docs/UI-ACCEPTANCE.md` 写明通过 / 有条件通过 / 不通过、剩余问题与尚未验证范围。没有真实截图和判定记录的页面不算完成。

截图只保留雕龙阁区域（裁掉 DSH 外部侧栏，不包含私人会话名、账号或其他产品内容）；当前验收环境是 DSH Desktop 浅色桌面 / 简体中文 / 桌面宽度。每张截图必须大于 100 KB、为 PNG，被 UI-ACCEPTANCE 引用，并被 `test/design-contract.test.ts` 检查存在与格式。

## 11 / Known Gaps（不是通过项）

- 窄屏 / 深色 / 英文 UI、键盘和读屏全流程手测未覆盖；固定浅色主题没有深色模式。
- 真实长任务耗时 / 用量只记录验收当次会话，不做跨机器 SLA、成本账本或并发竞态证明。
- Skill A/B 的评审结果由模型生成，不是绝对质量分；最终真实 A/B 的成功 / 失败证据需按 UI-ACCEPTANCE 记录的验收范围为准。
- 附件依赖 DSH `attachments` 服务；服务缺失时上传与带附件启动被阻断。图片是否能被模型直接理解取决于模型多模态能力，其他文件由模型按需读取只读路径，不在本轮对所有格式作支持承诺。
- 上传 ZIP 的解析在客户端完成，Host 仍是最终校验关口；未验证超大二进制 / 非 UTF-8 / 任意编码 ZIP 的所有边界，只按 UI-ACCEPTANCE 范围记录。
- 生命周期状态保存在本地 `studio.json`，不跨设备同步；不保存最终稿件，也不删除 DSH 会话或附件存储。
- 自动刷新 / 原生会话列表同步取决于 DSH `sessions` 服务；未验证的 DSH 版本或其他 profile 不保证。

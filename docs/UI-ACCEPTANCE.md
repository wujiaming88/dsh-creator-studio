# 雕龙阁 v0.4.0 · 真实 DSH 窗口验收记录

> 验收时间：2026-12-18 00:31–00:36（Asia/Shanghai）。
> 环境：DSH Desktop `0.3.0-rc.2`，macOS，简体中文，固定浅色主题，桌面宽度；DSH 原始窗口截图 2693×1557，按 x=486 裁掉 DSH 外部侧栏后为 2207×1557 PNG。
> 安装：`feat/ui-declutter` 工作树临时构建 `.releases/_tmp/v04-declutter/wujiaming88-dsh-creator-studio-0.4.0.tgz`，经 `plugin_manager install_bundle` 安装，返回 `application: applied`、version `0.4.0`；不是工作区 `link:`。
> 数据：验收前备份当前数据根为 `studio.backup-v0.4.0-preacceptance-20261218-003035.json`；基础状态为 v6、4 Bot / 7 Skill / 3 渠道 / 0 creation，文本模型 `ark / deepseek-v4-1-flash-261214`。
> 历史：v0.3.1 及更早轮次的完整验收记录仍可从 tag `v0.3.1` 的 `docs/UI-ACCEPTANCE.md` 查看；本文件只记录 v0.4.0 的当前界面证据。v0.4.0 只做 UI 减法，不改数据、Host 动作、Agent 工具或两段式流程。

## 总体结论

**通过（v0.4.0 界面减法的真实窗口外观与基础交互验收）；有条件通过（未重跑的真实模型写路径见「尚未验证」）。**

v0.4.0 的核心验收点是「页面是否更少文字、更清晰可操作」，不是重做功能验收：

- **顶部与侧栏**：只留品牌「雕龙阁」、四个导航、纯数字徽标与刷新按钮。英文副标题、底部本地保存状态、面包屑、常驻 `DSH 模型` pill 与加载页第二行全部消失；当前页仍由高亮、`aria-current="page"` 与标题可见。
- **创作**：页面只有「创作」标题与 composer；Bot 简介、绑定 Skill chips、两段式说明、空「最近会话」与长 placeholder 均不再出现。待确认任务书卡只留「待确认」Badge、Bot / 渠道身份、标题输入、正文编辑、「原始想法」折叠项与「让 Agent 修改 / 开始创作」两个动作。最近会话仅在存在记录时出现，行内只显示阶段、标题、Bot / 渠道 / 时间和当前需要的动作。
- **Bot**：四张卡只显示头像、名称、一行简介和铅笔按钮；编辑弹窗只留名称 / 简介 / 设定 / Agent / Skill 短字段，「保存」与「删除 Bot」在底部，不再有副标题、帮助段落或每项 Skill 的 category / stable 小字。
- **Skill**：列表去掉第二行；详情只留两行以内的说明、`v1 stable` 与条件 Badge `草稿待发布`。不再有版本列表、草稿长提示、文件类型小字、文件计数说明或只读提醒；「发布」仅在草稿有差异时出现，「回滚」仅在 `stableHistory > 1` 时出现。文件树与只读原文预览保持不变。
- **模型与渠道**：模型压成单行（图标 +「文本模型」+ 模型 label · provider + 「更换」）；渠道不显示数量、revision / 时间或上下文 chip，三列卡只保留名称 / 平台 · 形式 / 三行 context 摘要，`title` 保留全文。模型弹窗只有服务、模型、取消、启用；渠道弹窗只有名称、平台、形式、说明与取消、保存。

**12 张截图全部按 v0.4.0 重拍**：10 张为当前临时构建的直接窗口截图；`v03-brief-review.png` 与 `v03-execution-started.png` 为真实 DSH 窗口显示第一轮真实落盘的 `CreationRecord` 恢复展示态，拍摄后已恢复 0 creation 基础状态（见「数据边界」）。本轮没有新增真实模型调用。文件沿用 `v03-*` 稳定命名，内容均为 v0.4.0，不表示 v0.3 界面。

| 页面 / 能力 | 结论 | 真实窗口证据 | 本轮看到的 v0.4.0 结果 |
| --- | --- | --- | --- |
| 创作：空态与 composer | 通过 | [v03-create.png](screenshots/v03-create.png) | 仅标题「创作」+ 骨白 composer；无需滚动即看到全部内容。Bot 选择只显示图标与「大模型研究」，渠道为三个 dot + 名称 toggle，按钮为「生成任务书」；无 Bot 简介、Skill chips、两段式说明、空最近会话；模型已选，故不出现 warning |
| 创作：待确认任务书 | 通过（真实记录恢复展示态） | [v03-brief-review.png](screenshots/v03-brief-review.png) | 顶部一行 `待确认` + 头像 + 大模型研究 + 小红书图文；下方直接是任务书标题与 7,294 字正文（无可见「任务标题 / 任务书」标签）；底部「原始想法」折叠项、让 Agent 修改、开始创作；无 eyebrow、说明段或确认前提示 |
| 创作：已开始与最近会话 | 通过（真实记录恢复展示态） | [v03-execution-started.png](screenshots/v03-execution-started.png) | 空 composer 不再出现待确认提示；「最近会话」在存在记录时出现且无数量；行内显示头像、标题、`已开始`、大模型研究 / 小红书图文 / 相对时间，以及「打开执行会话」「任务书会话」两个动作 |
| Bot：列表 | 通过 | [v03-roles.png](screenshots/v03-roles.png) | 标题 `Bot` + 「新建 Bot」；4 张卡只保留头像、名称、单行简介和带圆形细边的铅笔按钮；无 Agent / 环境 / Skill chips、`+N`、revision 或「编辑设定」文字 |
| Bot：编辑弹窗 | 通过 | [v03-role-editor.png](screenshots/v03-role-editor.png) | `编辑 Bot · 大模型研究`；字段只有名称、简介、设定、Agent、Skill；无副标题和帮助段落；7 个 Skill checkbox 换行排列，无 category / stable 小字；底部删除 Bot、取消、保存 |
| Skill：列表与草稿状态 | 通过 | [v03-skills.png](screenshots/v03-skills.png) | 左侧列表只有图标 + 名称 + 草稿圆点；选中 `来源核查` 后详情只留标题、两行说明、`v1 stable`、`草稿待发布`、`和 Agent 迭代`、`A/B`、`发布`、删除；无 info 提示、分类 / slug / 绑定 Bot Badge、版本列表、文件类型小字或只读提示；内容区标题只有「草稿」 |
| Skill：references 原文预览 | 通过 | [v03-skill-reference.png](screenshots/v03-skill-reference.png) | 点 `查看文件 references/source-card-template.md` 后，文件树高亮与右侧 `source-check/references/source-card-template.md` 路径头同步，预览 `# 来源卡模板` 原文；无类型小字 |
| Skill：先前 Agent 新建的 Skill | 通过（沿用第二轮真实数据） | [v03-skill-created.png](screenshots/v03-skill-created.png) | 选择 `pre-publish-fact-check` 后显示说明与 `v1 stable`，无 `草稿待发布`、无 `发布` / `回滚` 按钮、`A/B` 因不可比而禁用并带 tooltip；2 个文件和 `references/fact-check-template.md` 可切换 |
| Skill：A/B 弹窗 | 有条件通过 | [v03-skill-compare.png](screenshots/v03-skill-compare.png) | 标题 `A/B · 来源核查`，无「真实 DSH Agent Session」副标题；只有 A / B 版本、任务、DSH 评审 Switch、可选评审标准、关闭 / 开始对比；A=v1 stable，B=草稿；无 Session 技术脚注。填写任务后「开始对比」变为可用，随后关闭，未运行 |
| 模型与渠道：页面 | 通过 | [v03-capabilities.png](screenshots/v03-capabilities.png) | 单行文本模型（图标 + 文本模型 + 模型 label · provider + 更换）；渠道区标题「渠道」+ 加号；三列卡只有名称、平台 · 形式、最多三行 context 摘要；无数量、revision / 时间、context chip 或说明段落 |
| 模型与渠道：模型弹窗 | 通过 | [v03-model-modal.png](screenshots/v03-model-modal.png) | 标题「选择模型」；只有「服务」（ark）、「模型」（deepseek-v4-1-flash-261214）、取消与启用；无长说明、长按钮或底部凭据注 |
| 模型与渠道：渠道编辑弹窗 | 通过 | [v03-channel-editor.png](screenshots/v03-channel-editor.png) | `编辑渠道 · 小红书图文`；字段为名称、平台、形式、说明；无副标题、帮助段落或长 placeholder；底部取消 / 保存 |

## 逐页评估（对照 DESIGN.md）

### 应用壳层

- 228px 炭黑侧栏只显示品牌图标 +「雕龙阁」；当前项用深色背景与文字颜色双编码。创作徽标在有待确认时为 `1`，Skill 徽标在有草稿差异时为 `2`；数字的语义只在 `title` 与 `aria-label` 中补足，不再显示「待确认 / 待发布」的常驻小字。
- 顶栏不再重复面包屑或常驻模型状态，只在最右保留刷新 icon button 与忙碌文字。未选模型时，warning 仍只在对应页面出现；模型状态在「模型与渠道」中可见。
- 空「最近会话」、底部保存状态与加载第二行都改为留白；错误页保留原因与「重新加载」。自动化测试覆盖了加载、错误、忙碌与重试，本轮真实窗口只看到正常加载态。

### 创作页（composer / 任务书审阅 / 最近会话）

- 页面只保留大标题「创作」与 composer，去除了 eyebrow、subtitle、可见「Bot / 渠道」文字标签、Bot 简介与绑定 Skill chips、`先出任务书 / 确认后再执行` 两段说明、长占位符与空「最近会话」。选择器本身带角色图标、渠道带各自色点，含义仍可辨；`aria-label="选择 Bot"` / `aria-label="选择交付渠道"` 保留。
- 待确认卡顶部一行身份与 `待确认` Badge 足以让用户知道下一步；标题与正文仍可编辑，字段可见 label 已删，`aria-label="任务书标题"` / `"任务书正文"` 保留。「原始想法」仍可展开。确认 / 返回会话改为「开始创作」/「让 Agent 修改」，与单一主动作原则一致。
- 最近会话只在有记录时出现；本轮恢复展示态中为「已开始」一行，并提供「打开执行会话」「任务书会话」。生成中 / 待确认行的「查看会话」「审阅任务书」由自动化覆盖，本轮未制造等待中状态。
- 任务书标题与正文、原始想法、渠道 chip 为难得的真实内容；不把它们截成摘要（与渠道 / 说明文字不同）。

### Bot 页与 RoleEditorModal

- 四张卡只负责识别与进入编辑；头像、名称、简介、圆形铅笔按钮在 3 + 1 的换行中完整显示。卡面简介单行省略，完整简介通过 `title` 与编辑弹窗可读。
- 弹窗使用近黑 overlay，去掉副标题、两段帮助文字和每项 Skill 的第二行。Agent preset 的默认 / 不可用 / 未知当前值仍会在下拉与环境中显示（自动化覆盖）。
- 本轮真实动作：打开 `编辑 Bot · 大模型研究`，核对 7 个 Skill checkbox；点选未绑定的 `发布前事实核对清单`，读屏值从 0→1，表示改动能生效，然后点取消退出，没有保存，也没有改变数据。

### Skill 页、A/B 弹窗

- 列表第二行、详情 `category / slug / 绑定 Bot` chips、整段草稿说明、文件类型与只读提醒、文件计数说明、版本列表全部删除；草稿状态保留 `草稿待发布` Badge + 列表圆点 / `cs-srOnly` 双编码。状态由最靠近动作的位置表达。
- 动作随状态出现：`来源核查` 有草稿 ⇒ 出现「发布」；`pre-publish-fact-check` 无草稿且无历史 ⇒ 无发布 / 回滚；只有 `stableHistory > 1` 才有「回滚」（自动化覆盖，本轮真实数据未产生第二稳定版）。A/B 在不可比时仍显示但禁用，带 tooltip；在可比时有完整 `aria-label="A/B 调试"`。
- 「整个文件夹」仍是只读文件树 + 原始文本；本轮真实切换 `SKILL.md` → `references/source-card-template.md` 正常，内容与高亮同步。历史版本没有丢失：底部列表虽删除，A/B 下拉仍包含所有 `versions`（自动化覆盖），回滚动作仍由 Host 校验。
- A/B 弹窗去掉副标题与 Session 脚注；本轮只打开并输入任务，验证按钮从禁用到可用，没有运行真实模型调用。

### 模型与渠道页、TextModelModal / ChannelEditorModal

- 模型从 156px 高的大卡改为单行 `.cs-engineRow`，保留模型 label · provider 与「更换 / 选择」；凭据与用途长注只在文档中保留，不占界面。弹窗只有「服务 / 模型」两字段与「启用」。
- 渠道卡仅保留名称、平台 · 形式和 3 行 context 摘要；完整自然语言内容仍在 DOM 与 `title` 中，不丢失功能上下文。新建 / 编辑 / 删除按钮都保留 `aria-label` 与 tooltip；至少保留一个渠道的禁用逻辑未变。
- 本轮打开模型弹窗与渠道编辑弹窗后都取消；没有保存、新建或删除，也没有真实模型调用。目录为空 / 失败态与无 `runAction` 禁用由自动化覆盖。

## 数据边界与真实动作

- 真实窗口动作（均不写盘）：打开雕龙阁 → 遍历四页 → 选中「来源核查」与「发布前事实核对清单」→ 切换 references 文件 → 打开 A/B、填一条测试任务看到「开始对比」可用后关闭 → 打开 Bot 编辑弹窗、切换一个未绑定 Skill checkbox 后取消 → 打开模型弹窗后取消 → 打开渠道编辑弹窗后取消。没有点击保存 / 删除 / 发布 / 回滚 / 开始对比 / 新建 Skill / 和 Agent 迭代。
- 待确认任务书与执行已开始的截图使用保留的第一轮真实 `CreationRecord`（`creation_be11fb6d18a2`，`~/.dsh/creator-studio/studio.backup-v0.3-singletext-20261217-233237.json` 的 `creations[0]`，含 7,294 字任务书正文；待确认态仅删除 `executionSessionId / executionAgentPreset / executedAt`）。它们只用于证明当前 UI 外观，不代表本轮由模型重新生成或执行。拍摄后通过移除插件、写回 `/tmp/cs-v04-acceptance-base.json` 基础状态、重新安装临时包恢复；最终为 4 Bot / 7 Skill / 3 渠道 / 0 creation，数据模型与模型选择不变。
- 截图均为真实 DSH 窗口原始截图（2693×1557，webp）按 x=486 裁切后转 2207×1557 PNG；未重绘、未拼图、未用 jsdom 替代。`docs/screenshots/` 仅保留 12 张当前截图，全部 >100 KB 且被本文件与 `test/design-contract.test.ts` 引用。右下角的小圆形是 DSH 宿主浮层，不属于雕龙阁 UI，不纳入判定。
- 验收期间 macOS 曾锁定桌面一次，拍摄「模型与渠道」的截图被拦截；已请求用户解锁后继续，随后重新从 DSH 侧栏打开雕龙阁并重拍该页、两个弹窗及其后两张恢复态截图。最终 12 张均无遮挡、无侧栏 tooltip。

## 待改进（非阻断）

1. Bot 卡片简介仍是单行省略，完整内容依赖 `title` 或编辑弹窗；在可点击卡片上可进一步考虑让标题 / 简介区域也可进入编辑，但本轮已用带圆边的 32px 铅笔按钮补足指向性。
2. 渠道上下文默认只显示三行，触屏或键盘用户无法方便地看到 `title` 全文；后续若渠道文案继续变长，可考虑在编辑弹窗或详情中提供完整只读文本。当前三列桌面验收可接受。
3. 旧 v0.2 / v0.3 CSS 仍有未渲染节点对应规则（`.cs-roleHint`、`.cs-versionList`、`.cs-eyebrow` 等）；它们不再产生 UI 文本，但增加样式表体积。后续可做不改变视觉的清理。
4. 破坏性操作（删除 Bot / 渠道 / Skill）仍沿用既有直接确认 / 编辑弹窗确认方式；本轮未改动其交互与数据逻辑，不新增问题也不宣称已解决旧观察项。

## 尚未验证（不要当作通过）

- 真实模型写路径未在 v0.4.0 重跑：生成任务书、确认执行、Skill 新建 / 迭代 / 发布 / 回滚 / 删除、真实 A/B 对比、Bot / 渠道 / 模型保存与删除。以上由 `pnpm verify` 的自动化与确定性桥覆盖；本轮没有新增真实模型调用，也没有向数据根执行写操作。
- 待确认与已启动截图是恢复展示态（见「数据边界」），不证明当前模型能再次生成同样的任务书或执行稿件；`v03-skill-created.png` 选择的 `pre-publish-fact-check` 是第二轮真实 Agent 写入后保留的数据，不是本轮新建。
- 无模型 warning、模型目录失败 / 为空、Agent 目录 broken / 不可用、至少保留一个 Bot / 渠道、绑定中的 Skill 删除禁用、回滚 / 发布 / A/B 运行态与错误态由自动化覆盖，但本轮没有在真实窗口逐个触发。
- 窄屏（≤1120 / 860 / 620px）、深色（产品固定浅色，未支持）、英文 UI、完整键盘 / 读屏流程、多标签 / 多窗口并发、其他 DSH 版本与跨机器环境未手测；验收范围是桌面宽度、浅色、简体中文。
- 真实模型费用 / 账单 / 成本上限；本轮没有真实模型调用。最终 main tag 安装后的再次冒烟记录见文末「复验记录」。

## 自动化与静态校验（与真实窗口分开）

- 设计契约、Bot 术语、12 张截图文件名 / PNG / >100 KB / 被本文件引用由 `test/design-contract.test.ts` 断言；`pnpm design:check` 是通过入口。
- 版本、测试数量、覆盖率、bench 与构建产物大小见 [docs/TESTING.md](TESTING.md)；完整 `pnpm verify` 必须在提交前通过。
- `pnpm verify` 不替代本文件的真实窗口截图；本轮截图来自 0.4.0 临时构建 tarball（不是工作区 `link:`），最终 main tag 安装后再次安装同一构建产物并做窗口冒烟。

## 复验记录

- **2026-12-18 00:30**：备份当前数据根 → 生成 `.releases/_tmp/v04-declutter/wujiaming88-dsh-creator-studio-0.4.0.tgz` → 移除旧 0.3.1 安装 → 写入基础状态 → 安装临时 0.4.0，`plugin_manager` 返回 `application: applied`。临时包对应工作树构建的 `dist`；版本 `0.4.0`。
- **2026-12-18 00:31–00:32**：真实 DSH 窗口依次拍摄 `v03-create`、`v03-roles`、`v03-role-editor`、`v03-skills`、`v03-skill-reference`、`v03-skill-compare`、`v03-skill-created`；打开 A/B 并填写任务验证启用后关闭，打开 Bot 弹窗切换一个 Skill checkbox 后取消。
- **2026-12-18 00:33–00:34**：拍摄 `v03-capabilities`、`v03-model-modal`、`v03-channel-editor`。拍摄 capabilities 时桌面锁定被拦截；请求解锁后重新打开 Studio，重拍无遮挡的 capabilities 并完成两个弹窗截图。
- **2026-12-18 00:35**：以 `/tmp/cs-v04-brief-state.json` 和 `/tmp/cs-v04-exec-state.json` 分别恢复待确认 / 已执行展示态，重装临时包并拍摄 `v03-brief-review`、`v03-execution-started`；随后移除临时包、写回基础状态并重新安装临时包。当前基础状态为 4 Bot / 7 Skill / 3 渠道 / 0 creation，模型不变。
- **v0.4.0 自动化**：见 docs/TESTING.md「本次实测」；PR / tag / main tag 安装与最终冒烟将在发布后补记于本文件。

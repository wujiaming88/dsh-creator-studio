# UI 验收记录（v0.5.0）

> 本文件是 v0.5.0「创作全生命周期」的真实 DSH 窗口验收记录。验收对象是 **临时构建的 v0.5.0 tarball**（`.releases/_tmp/v05-lifecycle/wujiaming88-dsh-creator-studio-0.5.0.tgz`），不是正式 main tag。最终 main tag 安装与复验在「复验记录」末尾追加。
>
> 截图均在真实 DSH Desktop 0.3.0-rc.2 窗口拍摄：原始窗口截图 2693×1557，按 x=486 裁掉 DSH 外部侧栏得到 **2207×1557 PNG**，只保留雕龙阁区域（含插件自己的 228px 导航栏）。17 张均 >100 KB，存放在 `docs/screenshots/` 并以 `v05-*` 命名；旧 `v03-*` 截图已移除。所有截图不作为模型生成结果或历史数据的替代证据。

## 总体结论

**有条件通过。** v0.5 的五个入口（创作 / Bot / Skill / 平台 / 配置）、真实附件上传与草稿保存、真实 Skill ZIP 上传、Lifecycle 展示与只读交互均已在真实 DSH 窗口核对；界面与 DESIGN.md 的暖炭 / 骨白、材料、字号、布局与可读性一致，没有发现阻断性界面缺陷。自动化的 Host / 客户端 / 边界用例在 `pnpm verify` 中全绿（见 [docs/TESTING.md](TESTING.md)）。

**限制（决定“有条件”）**：本轮 `0` 次付费模型调用。`v05-brief-review`、`v05-execution-started`、`v05-create-records`、`v05-archived-records` 是**展示态**（由临时 v7 fixture 恢复，详见每张说明），不是本轮真实 Agent 生成或真实执行的结果；真实会话首条消息的附件块 / 准入、真实工具写入、A/B、发布 / 回滚与多数错误态只由自动化 / 确定性桥覆盖。真实窗口完成了 **图片 + Markdown 附件上传、草稿保存、Skill ZIP 上传**；Skill 文件夹上传与错误态未在真实窗口手动走。完整范围与未验证项见下。

## 环境、安装与证据

- **环境**：macOS / DSH Desktop 0.3.0-rc.2 / 简体中文 / 浅色 / 桌面宽度；文本模型 `ark / deepseek-v4-1-flash-261214`（沿用备份值，未在验收中切换或调用）。
- **数据备份**：验收前把当前 v6 `studio.json` 备份为 `~/.dsh/creator-studio/studio.backup-v0.6-pre-v0.5.0-20261218-011947.json`，没有删除任何旧备份或 `.releases/`。移除插件（让 Host 把状态写回）后写入 v7 seed：**4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 creationDraft**，模型保留；安装临时 v0.5.0 后 `plugin_manager` 返回 `application: applied`、`version: 0.5.0`。
- **自动验收**：`pnpm verify` 结果、覆盖率与 bench 见 [docs/TESTING.md](TESTING.md)。`test/design-contract.test.ts` 断言这 17 张 PNG 存在、>100 KB、是 PNG 且被本文件引用。
- **真实窗口操作清单**：
  1. 打开全部五个入口；Bot 页打开「大模型研究」编辑弹窗（看到 Skill picker 的 `v1 stable` / `草稿待发布` / 描述 / `分类 · N 个文件`），未保存，取消关闭。
  2. Skill 页切换「来源核查」的 `SKILL.md` 与 `references/source-card-template.md`；打开 A/B 弹窗并输入任务「请核查这段关于推理成本的说法。」，看到「开始对比」启用后关闭，未运行对比。
  3. 打开「上传 Skill」→「选择 ZIP」→ 原生文件选择器选 `/tmp/cs-v05-upload-method.zip`（817 B，内含 `upload-method/SKILL.md` 与 `upload-method/references/checklist.md`）。Toast「Skill 已上传，校验通过并已可直接使用。」新 Skill `upload-method` 选中，`v1 stable`，文件树 2 个文件，`category: 上传`；落盘 v7 中 `draftFiles` 与 stable 一致（`skills.length: 7`，第 7 个即本次真实上传）。最终交付前会复位到干净 seed，不用该验收 Skill 冒充 seed。
  4. 创作页用「添加附件」的真实系统文件选择器依次上传 `/tmp/cs-v05-attachment-cover.png`（900×560，12,050 B）与 `/tmp/cs-v05-attachment-notes.md`（223 B）。界面出现两张 chip（文件名 / 尺寸或大小 / 移除按钮）、`草稿` Badge；填写想法并选择「小红书图文」后点「保存草稿」，Toast「草稿已保存。」。
     - 落盘验证：`creationDraft.attachments` 两项分别引用 DSH image ref `sha256:0f53bd…1442b8` 与 file ref `sha256:b47359…ca819e`；DSH 本地存储实际存在对应 12,050 B 图像对象与 223 B 文件对象（`~/.dsh/attachments/v1/objects/0f/...`、`~/.dsh/attachments/v1/file-objects/b4/...`），证明 Studio 只存引用、二进制在 DSH store。
  5. 平台页打开「新建平台」弹窗；配置页打开「选择模型」弹窗；均未提交，取消关闭。
- **桌面锁定恢复**：验收过程中 macOS 两次锁定桌面，CUA 返回 `sessionLocked=true` / `SESSION_LOCKED`；按提示请用户解锁后重新检查 capability、重新打开雕龙阁并重取截图。最终 17 张均是在解锁、无遮挡、无系统弹窗的状态下拍摄；文件选择器只用于上传动作，不进入最终截图。
- **构建**：工作树 `pnpm build` → `pnpm pack` 到 `.releases/_tmp/v05-lifecycle/`；临时包内 `dist/index.js` 137.2 kb、`dist/client.js` 348.0 kb。

## 逐页 / 逐状态判定与证据

| 截图 | 页面 / 状态 | 判定 | 实际看到与核对 |
| --- | --- | --- | --- |
| [v05-create.png](screenshots/v05-create.png) | 创作 / 干净 seed 空态 | 通过 | 五入口「创作 / Bot / Skill / 平台 / 配置」；大标题「创作」；composer 占位符、Bot 选择 `大模型研究`、三个平台 toggle（未选）、附件按钮、禁用的「保存草稿」「生成任务书」；没有旧记录区或旧文案。 |
| [v05-create-attachments.png](screenshots/v05-create-attachments.png) | 创作 / 草稿 + 附件 | 通过（真实上传） | 图片与 Markdown 两张 chip（`900×560 · 12 KB`、`223 B`）、各自移除按钮（`aria-label` 含文件名）、`草稿` Badge、已填想法、`小红书图文` 选中（深色 + `aria-pressed`）、「保存草稿」Toast。来自本轮真实文件选择器上传与保存。 |
| [v05-create-records.png](screenshots/v05-create-records.png) | 创作 / 当前创作记录 | 有条件通过（展示态） | 3 条 fixture 记录：`当前 2 / 已归档 1 / 全部 3`；当前显示「进行中」「已完成」两行，标题 / Bot / 平台 / 回形针 ×2 / 相对时间 / 阶段 Badge 可读；行内有「打开执行会话」「任务书会话」与带 aria-label + title 的生命周期 icon 按钮（标记完成 / 重新打开、复用、归档）。**不是真实模型记录**。 |
| [v05-archived-records.png](screenshots/v05-archived-records.png) | 创作 / 已归档筛选 | 有条件通过（展示态） | `已归档 1` 选中后显示「发布说明写作任务书 · 已归档」；「打开执行会话」「任务书会话」「恢复」与复用 / 删除记录 icon 按钮可读，当前筛选内没有待确认或进行中记录。未点删除。fixture 同上。 |
| [v05-brief-review.png](screenshots/v05-brief-review.png) | 创作 / 待确认任务书 | 有条件通过（展示态） | 顶部 `待确认`、Bot 头像 / 名称、平台 chip；可编辑任务书标题与正文；折叠「原始想法」；底部只读附件名 `cs-v05-attachment-cover.png`、`cs-v05-attachment-notes.md`；只有「让 Agent 修改」「开始创作」。来自 `/tmp/cs-v05-brief.json` 恢复的展示态（真实附件引用 + 手写任务书），**不是本轮模型输出**。 |
| [v05-execution-started.png](screenshots/v05-execution-started.png) | 创作 / 执行已开始 | 有条件通过（展示态） | 只有一条「真实附件核查说明任务书 · 进行中」记录，含「打开执行会话」「任务书会话」、标记完成 / 复用 / 归档 icon 按钮；composer 为空，待确认卡已消失。来自 `/tmp/cs-v05-execution.json`（含占位 `executionSessionId: session-v05-exec-demo`），**不是实际启动的会话**。 |
| [v05-roles.png](screenshots/v05-roles.png) | Bot 页 | 通过 | 4 张 Bot 卡（大模型研究 / 云原生技术 / AI 产品与创业 / 软件工程与架构），名称、单行简介、编辑 icon 按钮；无旧角色 / 渠道文案。 |
| [v05-role-editor.png](screenshots/v05-role-editor.png) | Bot 编辑弹窗 | 通过（界面） | 标题「编辑 Bot · 大模型研究」；名称 / 简介 / 设定 / Agent；Skill 选择器为两列卡，能读到 `来源核查 v1 stable 草稿待发布`、完整两行说明、`核实 · 2 个文件`，以及 `母稿结构 v1 stable`、`写作 · 1 个文件`；底部删除 Bot / 取消 / 保存。未修改与保存。 |
| [v05-skills.png](screenshots/v05-skills.png) | Skill 库 | 通过 | 标题 Skill、页头「上传 Skill」「新建 Skill」；左侧 6 个 seed Skill 与未发布草稿小圆点；右侧「来源核查」只读详情，Badge `v1 stable` / `草稿待发布`，按钮「和 Agent 迭代」「A/B」「发布」；文件夹树与文件预览均渲染。 |
| [v05-skill-reference.png](screenshots/v05-skill-reference.png) | Skill 只读文件 | 通过 | 选中 `references/source-card-template.md`（`aria-pressed` + 选中底色 / 左线），右侧顶部 `source-check/references/source-card-template.md`，只读内容显示「来源卡模板」原文；没有可编辑表单。 |
| [v05-skill-upload.png](screenshots/v05-skill-upload.png) | 上传 Skill 弹窗 | 通过 | 标题「上传 Skill」；说明「ZIP 或文件夹，根目录包含 SKILL.md；校验通过后直接可用。」；「选择 ZIP」/「选择文件夹」两个来源按钮与取消。遮罩下页面模糊、无旧入口。 |
| [v05-skill-uploaded.png](screenshots/v05-skill-uploaded.png) | Skill 上传成功 | 通过（真实 ZIP 上传） | 新 `upload-method` 列表项处于选中态；`1 stable` v1，无「草稿待发布」；2 个文件 `SKILL.md`、`references/checklist.md`；底部 Toast「Skill 已上传，校验通过并已可直接使用。」这是本轮真实上传落盘。 |
| [v05-skill-compare.png](screenshots/v05-skill-compare.png) | A/B 调试弹窗 | 通过（界面）；未运行对比 | 标题「A/B · 来源核查」；A `v1 stable`、B `草稿`、任务「请核查这段关于推理成本的说法。」、DSH 评审 Switch、评审标准（可选）；「开始对比」启用。没有点击开始，不产生模型调用。 |
| [v05-platforms.png](screenshots/v05-platforms.png) | 平台页 | 通过 | 标题「平台」、主按钮「新建平台」；3 张平台规则卡（名称、所属平台·形态、自然语言上下文摘要、编辑 / 删除 icon 按钮，最后一个删除禁用）。页面不再混入模型选择或旧「模型与渠道」文案。 |
| [v05-config.png](screenshots/v05-config.png) | 配置页 | 通过 | 标题「配置」；只有一段 `DSH 文本模型` 行：`deepseek-v4-1-flash-261214 · ark`，右侧「更换」；没有平台规则或说明段落。 |
| [v05-model-modal.png](screenshots/v05-model-modal.png) | 选择模型弹窗 | 通过（界面） | 标题「选择模型」；服务 `ark`、模型 `deepseek-v4-1-flash-261214`；取消 / 启用。未切换、未保存。 |
| [v05-platform-editor.png](screenshots/v05-platform-editor.png) | 新建平台弹窗 | 通过（界面） | 标题「新建平台」；可见字段为 名称 / 所属平台 / 形式 / 说明，具体 `aria-label` 为 平台名称 / 所属平台 / 产物形态 / 平台规则上下文；取消 / 创建。未填写与保存。 |

截图最小 123,844 B，最大 637,778 B，全部为 2207×1557 PNG。

## 对 DESIGN.md 的评估

- **通过**：五入口与 v0.5 暖炭 / 骨白配色、轻字重展示标题、发丝方格画布、炭黑导航和 1px 边 / 2px 方角一致；没有新增第二套 token、卡片阴影或大圆角。
- **通过**：创作页的草稿 Badge、显式保存 / 清空、附件 chip、Bot 与平台 toggle、记录阶段 Badge、筛选与生命周期 icon 按钮都按 DESIGN 出现；图标按钮的可访问名称在 AX tree 中核对（如「归档：…」「复用为新创作：…」「删除记录：…」），并不只靠颜色。
- **通过**：Bot 选择器的 Skill 信息、Skill 只读文件夹、上传弹窗、A/B 弹窗、平台与配置职责分开，均与 DESIGN v0.5 的主体描述一致。
- **文档校准**：平台编辑弹窗的可见短标签是「名称 / 所属平台 / 形式 / 说明」，具体语义由 `aria-label`（平台名称 / 产物形态 / 平台规则上下文）补足；DESIGN v0.5 已按实际实现写清，不把表单的通用短标签误写成可见长标签。
- **未从截图完全判定**：focus trap 的键盘循环、读屏全流程、全部 hover / focus 样式只在 jsdom 或单点检查中覆盖，未做完整人工走查；窄屏断点与深色未纳入本轮实际窗口。

## 待改进（非阻断）

1. **付费主链路仍缺一轮真实窗口验收**：`creation.start` 之后由真实模型生成任务书、`brief.submit` 工具写入、用户确认后 `creation.execute` 真实启动执行，再检查原生会话首条消息里的 image / file blocks 与 `admitPromptContent`，能补上当前只由确定性桥覆盖的最后一公里。本轮因未获付费调用授权而标为尚未验证。
2. **真实窗口的错误 / 禁用态只做了代码与 jsdom 覆盖**：附件超限 / 读取失败、无 attachments 服务、Skill 校验失败、重复 slug 追加 stable 等没有在真实窗口逐一手动触发；错误文案与内联呈现仍建议在下一轮真实验收中抽测。
3. **平台编辑弹窗可见标签较泛**：「名称 / 形式 / 说明」对功能无碍且 aria 已更具体；若未来改 UI，建议可见标签直接采用「平台名称 / 产物形态 / 规则上下文」，减少视觉与语义的轻微落差。
4. **上传后的 Skill 命名**：真实上传的默认名是 slug（`upload-method`）而不是 frontmatter 的长标题；`SkillUploadModal` 文案已说明校验即用，但若要用户更容易辨认，可考虑在后续版本显示可读名称或提示改名入口（本轮不扩展）。

## 尚未验证

- **真实模型 / 付费调用**：本轮 0 次；Bot 任务书生成、执行、A/B 运行、Skill 新建 / 迭代的真实会话均未执行（历史 v0.3.1 / v0.4 的证据不冒充 v0.5 新结果）。`MODEL_ERROR`、`SESSION_*`、`ATTACHMENTS_UNAVAILABLE` 等只在自动化 / 确定性桥中覆盖。
- **真实附件进入会话**：真实窗口已证明上传、DSH 引用、草稿保存与落盘；**没有**真实模型调用去检查首条 durable user message 的 image / file block、`admitPromptContent` 或模型是否读懂图片 / 文件。此链路只有 `test/lifecycle.test.ts`、`test/agent-session.test.ts`、`test/session-prompt.test.ts` 对确定性桥的覆盖。
- **真实 Skill 上传的错误边界**：真实窗口只上传了一个合法 ZIP；文件夹来源、非法 ZIP / 超限 / 非 UTF-8 等只在 jsdom 与 Host 测试覆盖，未在真实系统文件选择器下逐项触发。
- **写操作**：真实窗口未点击保存 Bot / 平台 / 模型、发布 / 回滚 / 删除 Skill、运行 A/B、标记完成 / 重新打开 / 归档 / 恢复 / 复用 / 删除记录；这些仅由客户端与 Host 自动化覆盖。`v05-create-records` 等 lifecycle 动作是 fixture 展示态。
- **工具注册与全局工具实际调用**：`creator_studio_brief_save`、`creator_studio_skill_save` 的真实 Host 注册与调用未在本轮真实会话中重测；自动化 `agent-tools.test.ts` / `host-plugin.test.ts` 通过。
- **设备与可访问性**：窄屏、深色、英文 UI、完整键盘 / 读屏流程、跨 DSH 版本、跨机器性能 SLA 未手测；benchmark 只是本地确定性桥数值。

## 复验记录

- **2026-12-18 01:19**：备份 v6 数据；`pnpm pack` 生成临时 v0.5.0 tarball。移除旧 `0.4.0` 安装，写 v7 seed，安装临时 v0.5.0；`plugin_manager` 返回 `application: applied`。验收基础：4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型 `ark / deepseek-v4-1-flash-261214`。
- **01:26–01:28**：真实窗口拍摄 `v05-create`、`v05-roles`、`v05-role-editor`、`v05-skills`、`v05-skill-reference`、`v05-skill-compare`、`v05-skill-upload`。中途桌面第一次锁定；按提示待用户解锁后重新打开雕龙阁继续。A/B 任务输入后只关闭，未运行。
- **01:28–01:35**：第二次桌面锁定打断文件选择；解锁后重开上传弹窗，用系统文件选择器上传 ZIP 成功。`v05-skill-uploaded` 重拍为成功 Toast / `upload-method` 选中态；回读 `studio.json` 为 v7、7 个 Skill，`upload-method` stable v1 = draft（2 个文件）。
- **01:35–01:38**：拍摄 `v05-platforms`、`v05-platform-editor`、`v05-config`、`v05-model-modal`、`v05-create-attachments`。创作页真实上传图片与 Markdown、填想法、选平台并保存草稿；回读 draft 含 DSH refs，DSH store 对象存在。`v05-create-attachments` 为真实上传 / 草稿保存态。
- **01:38–01:40**：移除临时插件 → 写 `/tmp/cs-v05-showcase.json` → 重装临时 v0.5.0，打开创作页拍 `v05-create-records`，点击「已归档」拍 `v05-archived-records`；随后写 `/tmp/cs-v05-brief.json` 重装拍 `v05-brief-review`，写 `/tmp/cs-v05-execution.json` 重装拍 `v05-execution-started`。四张为**展示态 fixture**：由真实上传的附件引用 + 手写任务书 / 占位会话 id 构成，不是本轮真实模型 / 工具结果。没有删除任何旧备份。
- **自动化**：见 [docs/TESTING.md](TESTING.md)「本次实测」；`pnpm verify` 全绿后进入提交 / PR / tag / 最终 main tag 安装。最终正式安装与干净 seed 冒烟待「发布后复验」补记（不得把临时包验收写成正式 tag 验收）。
- **发布后复验**：待补记。

# 雕龙阁 v0.6.0 · 页面验收记录

> 验收对象：真实 DSH Desktop 窗口中的 **v0.6.0 最终候选包**（`.releases/_tmp/v06-final/wujiaming88-dsh-creator-studio-0.6.0.tgz`，SHA-256 `3f5296201993ecd831c4723f0b4e9260e451d619240178e7918a39b127519aab`；与 `pnpm verify` 全绿后的最终构建一致）。环境：macOS / DSH Desktop `0.3.0-rc.2` / 1512×874 窗口 / 浅色 / 简体中文 / 桌面宽度；原始截图 2693×1557，裁掉 DSH 外部侧栏后为 2207×1557。
>
> **证据索引**：[v06-manifest.json](screenshots/v06-manifest.json) 逐张登记页面 / 状态、数据来源、人工内容复核摘要、宽高与 SHA-256。17 张图均已逐张用 `read_image` 人工核对，确认画面是雕龙阁当前页面对应状态，不含 DSH 外部侧栏的私人会话或账号内容。哈希只用于防止复核后被替换；不能单独证明画面语义正确。

## 总体结论

**有条件通过（仅候选包 / 真实 DSH 窗口 / 桌面浅色）。** 用户对 v0.5 的两条核心批评——创作页布局混乱、整体缺少美感——在本轮有实质修复：

- 创作页一屏只有一个主任务：有待确认任务书时默认显示审阅卡，顶部 `.cs-createModes` 切到「新创作」才显示 composer；两者不再同时出现。待确认卡在 1512×874 窗口首屏可见「开始创作」与确认 hint。
- 设计语言从拼装控件升级为统一的暖纸与墨绿系统：衬线标题（weight 400）、220px 暖炭侧栏、浅纸主卡、统一 10px 控件圆角、墨绿主按钮与低权次操作、全浅纸弹窗与固定 footer。
- Bot / Skill / 平台 / 配置四个管理页不再是未打磨的次级界面：Bot 与平台为两列可读纸卡，Skill 列表与详情 / 文件分层清楚，配置为 720px 单卡；平台上下文全文显示。
- 自动化、真实窗口操作与证据闸门同步加强：新增创作视图互斥回归测试；`v06-manifest.json` + `design-contract` 重算哈希并拒绝未登记文件；旧 `v05-*` 截图不再留在当前版本目录。

**本轮真实窗口实际操作过的动作**：打开五个入口并滚动核对；打开并关闭新建 Bot、上传 Skill、A/B、编辑平台、选择模型弹窗；在真实 macOS 文件选择器中选取 `/tmp/cs-v05-upload-method.zip` 并实际上传，确认 Toast「Skill 已上传，校验通过并已可直接使用。」、新 Skill `upload-method v1 stable` 出现并被选中、只读树显示 `SKILL.md` 与 `references/checklist.md`；点选 Skill 文件树中的 `references/source-card-template.md`；切换记录筛选「已归档」。弹窗均用 Esc / 取消关闭。

**没有做的事**：本轮**没有触发真实模型调用**（0 次、无模型费用）。任务书 / 执行 / A/B 的结果画面使用展示态 fixture；fixture 里的手写任务书、记录、占位 session id 与附件引用不是本轮模型输出，也不是可点击打开的真实会话证据。最终 clean seed 恢复与 main tag 安装冒烟见文末「复验记录」与 PR 评论。

## 逐页判定

| # | 判定 | 页面 / 状态 | 证据（均来自真实 DSH 窗口） | 依据与备注 |
| --- | --- | --- | --- | --- |
| 1 | 通过 | 创作 · 空态 composer | [v06-create.png](screenshots/v06-create.png) | 衬线页头 + 一行说明；浅纸卡；可见 `BOT` / `平台` 标签同排；选中平台是墨绿胶囊；无待确认时无模式切换、无空记录区。clean seed。 |
| 2 | 通过 | 创作 · 草稿 + 附件 | [v06-create-attachments.png](screenshots/v06-create-attachments.png) | 草稿 Badge 与清空；已填想法；两张附件 chip（图片含 900×560 / 12 KB，文件 223 B）；选中平台、主 / 次按钮层级清楚。draft fixture。 |
| 3 | 通过 | 创作 · 新创作 + 记录 | [v06-create-records.png](screenshots/v06-create-records.png) | 记录区是一张圆角容器；分段筛选与计数清晰；当前两条记录以墨绿「打开执行会话」为主操作，任务书会话 / 生命周期 icon 降权。showcase fixture。 |
| 4 | 通过 | 创作 · 已归档筛选 | [v06-archived-records.png](screenshots/v06-archived-records.png) | 只显示「发布说明写作任务书」归档行；恢复 / 复用 / 删除入口可用，主按钮按状态降权；无旧记录或跨筛选残留。showcase fixture。 |
| 5 | 通过 | 创作 · 待确认审阅 | [v06-brief-review.png](screenshots/v06-brief-review.png) | 默认「待确认 1」active；审阅卡有衬线标题输入、正文、原始想法折叠、只读附件、确认 hint 与「开始创作」「让 Agent 修改」；composer 不在同屏。brief fixture。 |
| 6 | 通过 | 创作 · 执行已开始 | [v06-execution-started.png](screenshots/v06-execution-started.png) | 记录进入「进行中」，出现「打开执行会话」与任务书会话 / 标记完成 / 复用 / 归档；无待确认卡与 composer 竞争。execution fixture。 |
| 7 | 通过 | Bot · 列表 | [v06-roles.png](screenshots/v06-roles.png) | 两列浅纸卡；42px 头像 + 衬线 22px 名称 + 两行简介；编辑 icon 静默但可发现；「新建 Bot」主按钮明确。clean seed。 |
| 8 | 通过 | Bot · 新建弹窗 | [v06-role-editor.png](screenshots/v06-role-editor.png) | 浅纸 840px 弹窗；名称 / 简介两列，设定 / Agent / Skill 选择器；两列 Skill 卡含 stable 与草稿状态；body 滚动、footer 固定且不覆盖。clean seed。 |
| 9 | 通过 | Skill · 默认详情 | [v06-skills.png](screenshots/v06-skills.png) | 左 256px 纸卡列表、浅墨绿选中；右侧衬线名称、说明、状态 badge、主次操作；只读文件树与 SKILL.md 预览层级清楚。clean seed。 |
| 10 | 通过 | Skill · references 文件 | [v06-skill-reference.png](screenshots/v06-skill-reference.png) | 树中选中 `references/source-card-template.md` 的浅墨绿 active 与右侧只读 Markdown 对应；没有误显示旧文件内容。clean seed。 |
| 11 | 通过 | Skill · 上传入口 | [v06-skill-upload.png](screenshots/v06-skill-upload.png) | 浅纸弹窗；选择 ZIP / 选择文件夹两卡 + 取消；footer 固定；无嵌套滚动；背景为 Skill 页。clean seed。 |
| 12 | 通过 | Skill · 实际 ZIP 上传后 | [v06-skill-uploaded.png](screenshots/v06-skill-uploaded.png) | 真实 ZIP 上传后新 `upload-method v1 stable` 排在列表首位并被选中，右侧显示只读 SKILL.md 与 references/checklist.md；底部仍可见真实成功 Toast「Skill 已上传，校验通过并已可直接使用。」clean seed + ZIP。 |
| 13 | 通过 | Skill · A/B 弹窗 | [v06-skill-compare.png](screenshots/v06-skill-compare.png) | 浅纸 840px 弹窗；A `v1 stable` / B `草稿`；任务 textarea、DSH 评审 switch 与评审标准输入；未填任务时「开始对比」禁用。clean seed。 |
| 14 | 通过 | 平台 · 列表 | [v06-platforms.png](screenshots/v06-platforms.png) | 两列三张纸卡；全文显示平台上下文，无截断；名称衬线 22px；静默编辑 / 删除 icon，主按钮新建平台明确。clean seed。 |
| 15 | 通过 | 配置 · 文本模型卡 | [v06-config.png](screenshots/v06-config.png) | 720px 单卡居中：46px 图标块、文本模型标签、`ark · deepseek-v4-1-flash-261214`、DSH 托管 hint、更换入口；无多余设置。clean seed。 |
| 16 | 通过 | 配置 · 选择模型弹窗 | [v06-model-modal.png](screenshots/v06-model-modal.png) | 浅纸弹窗；服务 / 模型两个字段带值；取消次按钮 + 启用墨绿主按钮；无「确定」歧义。clean seed。 |
| 17 | 通过 | 平台 · 编辑弹窗 | [v06-platform-editor.png](screenshots/v06-platform-editor.png) | 「编辑平台 · 小红书图文」浅纸弹窗；名称 / 所属平台 / 形式 / 说明完整；长上下文在 textarea 内可滚动；取消 / 保存层级明确。clean seed。 |

### 数据来源声明

| 状态 | 来源 | 用途 |
| --- | --- | --- |
| clean seed | `/tmp/cs-v06-base.json`：4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft；模型选择 `ark / deepseek-v4-1-flash-261214` | 截图 1、7–11、13–17；截图 12 在此状态上真实上传后拍摄 |
| 真实 ZIP 上传 | `/tmp/cs-v05-upload-method.zip`，817 B，2 个文件（`upload-method/SKILL.md` + `references/checklist.md`） | 截图 12；通过原生文件选择器实际选取 |
| draft fixture | `/tmp/cs-v05-state-real-draft.json`；手写想法 + 早前真实上传的 DSH 附件引用（`cs-v05-attachment-cover.png`、`cs-v05-attachment-notes.md`） | 截图 2 |
| showcase fixture | `/tmp/cs-v05-showcase.json`；3 条手写记录（2 当前、1 已归档）、每行 2 个附件引用、占位 session id | 截图 3、4 |
| brief fixture | `/tmp/cs-v05-brief.json`；1 条待确认手写任务书 + 2 个附件引用 | 截图 5 |
| execution fixture | `/tmp/cs-v05-execution.json`；1 条含 `executionSessionId` 占位的手写记录 | 截图 6 |

fixture 仅用于展示态的视觉验收，**不是本轮真实模型结果**；在真实会话中点击这些占位 session id 不会打开有效会话。v0.6 没改数据模型，这些均为 `StudioData.version = 7`。每换一个 fixture 都经 `plugin_manager remove_bundle` → 写 `studio.json` → `install_bundle` 重新加载，因为 Host 的 `StudioEngine` 在启用时把状态读入内存，直接改文件后点 UI 刷新不会重读。验收结束恢复 clean seed。

### 证据缺陷更正（重要）

**v0.5.0 tag 的 `v05-create.png` 不是创作页**：它实际是一张 DSH 对话截图，含与本次验收无关的私人文字，且出现在当时被当成交付证据的截图目录。v0.5 的 `design-contract` 只检查文件名、PNG 头、尺寸与 >100 KB，因此错误内容没有被拦住。这是验收流程的失败，不是单纯排版问题；在此明确记录，不把它继续当历史通过证据。

v0.6 的处理：

1. 当前分支的 `docs/screenshots/` 已删除全部 `v05-*`，只保留 17 张重拍的 `v06-*` 与 manifest；旧 v0.5.0 tag 与已发布 tarball 不可改写，本记录保留审计事实。
2. 每张 v0.6 截图来自真实 DSH 窗口的当前插件区域，逐张 `read_image` 人工核对页面归属、对象和状态，再写 `reviewed: true`、`contentReview`、状态与 fixture 来源。
3. `test/design-contract.test.ts` 现在要求 manifest 版本 0.6.0、文件顺序与 17 项严格一致、逐项 `reviewed` / 宽高 / 人工复核摘要、重算 SHA-256 与文件一致，并拒绝目录里出现未登记或旧版本 PNG。
4. 内容语义仍由人工复核负责：哈希只能证明「复核后的文件没有被替换」，不能证明「拍的是对的页面」。因此本轮先用看图确认内容，再生成 manifest 哈希；后续任何截图替换都必须重跑这些步骤。

## 待改进

不阻断 v0.6.0 发布，但应在后续版本继续处理：

1. **Bot 编辑器 Skill 选择器仍较长**：新建 Bot 弹窗首屏只露出前两行 Skill 卡，其余要滚动 body 才能看到。v0.6 已去掉嵌套滚动、固定 footer 不盖内容，但若 Skill 数继续增加，可考虑默认折叠已选项 / 搜索；本轮未擅自加交互。
2. **占位会话与真实内容边界**：截图 2–6 的 fixture 有展示用占位 session id 和手写任务书；它们适合检验视觉层级，不适合证明「回到原生会话」「模型输出质量」。不能拿这些图声称 v0.6 已真实验证生成 / 执行 / A/B。
3. **原生选择框外观**：Bot / 平台 / 模型弹窗中的 `<select>` 保留系统箭头（在浅纸控件里可读、对比度正常），没有自绘复杂 dropdown；若后续要统一微交互，可替换，但属于打磨项。
4. **高密度数据**：平台全文显示在 3 条 seed 上下文下舒适；很长的上下文会让卡片更高。当前选择保留完整内容，后续可评估折行 / 展开，不应无声截成三行。
5. **系统大字号 / 页面缩放**：弹窗固定 footer + body 滚动在 100% 桌面缩放通过；系统字号放大或 200% 缩放下 footer 会挤压阅读区，未实测，后续需要评估。
6. **主题只有浅色**：固定暖纸 / 墨绿是产品选择；深色模式未实现，不应把它当作通过项。

## 尚未验证

- **真实模型链路（本轮 0 调用，无费用）**：生成任务书、任务书工具回写、用户点「开始创作」后的真实执行会话、真实「让 Agent 修改」、真实 Skill 作者化 / 发布 / 回滚、真实 A/B 与 DSH 评审、真实附件由模型读取，都未在 v0.6.0 重新执行；它们由 v0.5 的自动化 / 当轮记录覆盖，v0.6 只改界面与显示文案。不能把 v0.6 验收表述为端到端模型回归通过。
- **点击 fixture 的会话入口**：未在 v0.6 测试占位会话，因为不是可打开的真实会话；未修改 / 取消 / 删除真实记录来检验生命周期写路径（由自动化与 v0.5 覆盖）。
- **窄屏真机**：1120 / 860 / 620 的响应式 CSS 已实现，但本轮只在 DSH Desktop 1512×874 窗口截图；未用手机 / 窄窗 / 触屏手测，不能声称像素级通过。
- **深色、英文、Windows / Linux、其他 DSH 版本**：未测。
- **读屏与完整键盘流程**：使用 `core.Modal` 焦点圈定与语义化控件，做了代码 / jsdom 级回归；本轮未做 VoiceOver 全流程走查。
- **上传的文件夹路线与错误态**：本轮真实走了 ZIP 成功路径并看到成功 toast；未在 v0.6 重新走「选择文件夹」成功、超大 ZIP / 重复更新 / 校验失败提示等分支（自动化与 v0.5 有覆盖，但不能代替真实窗口结论）。
- **性能 / p95**：自动化 bench 有门槛；真实大型工作区（大量 Bot / Skill / 记录）的滚动与长列表未做压力验收。
- **正式 main tag 的最终安装**：本文件记录的是候选 tarball 的真实验收；PR 合并后按 tag 安装的最终冒烟另见 PR 评论，不能把候选验收说成 tag 安装已完成。

## 复验记录

| 时间（Asia/Shanghai） | 对象 / 方式 | 结果 |
| --- | --- | --- |
| 2026-12-18 02:11–02:21 | `pnpm build`；在 design contract 发现 `.cs-configSection` 缺少运行时样式后补上无视觉影响的布局规则并重建；`pnpm verify` 全绿（183 tests / 23 files，覆盖率与 bench 达标）；`pnpm pack` 生成最终候选 `v06-final` tarball；`plugin_manager install_bundle` 返回 `version: 0.6.0`、`application: applied` | 通过；17 张截图从这份最终构建重拍 |
| 2026-12-18 02:22–02:27 | 真实 DSH Desktop 窗口重拍：五入口 + 创作记录 / 归档筛选 / 草稿附件 / 待确认 / 执行已开始 + 五类弹窗 + Skill 文件切换；实际 ZIP 上传并截到成功 Toast | 通过；17 张 `read_image` 人工核对并写入 manifest（文件顺序 / 哈希见索引） |
| 2026-12-18 | 验收完成后恢复 `/tmp/cs-v06-base.json`（4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型保留 `ark/deepseek-v4-1-flash-261214`）；移除候选包并改从 `origin/main` tag 的 tarball 安装 | 以最终 PR 证据评论为准；本记录不替代 tag 安装冒烟 |
| 2026-12-18 | 完整自动化：`pnpm design:check`、`pnpm verify`（typecheck / build / coverage / bench） | 见 [TESTING.md](TESTING.md)「本次实测」；实际通过后发布 v0.6.0 |

# 雕龙阁 v0.3.1 · 真实 DSH 窗口验收记录（含 v0.3.0 两轮）

> 验收时间：第一轮（会话化重构）2026-12-17 22:49–23:11；第二轮（Agent Skills 标准文件夹）2026-12-17 23:32–23:43；第三轮（v0.3.1 Bot 术语更名）2026-12-18 00:01–00:06（Asia/Shanghai）。
> 环境：DSH Desktop `0.3.0-rc.2`，macOS，简体中文，固定浅色主题，桌面宽度（DSH 窗口截图 2693×1557；裁掉 DSH 外部侧栏后雕龙阁截图 2207×1557）。
> 安装：feature 临时构建 tarball，经 `plugin_manager install_bundle` 安装并显示 `application: applied`；不是工作区 `link:`。第一轮为 feature 分支 `feat/v0.3-session-first` 的 `.releases/_tmp/v03-feature/wujiaming88-dsh-creator-studio-0.3.0.tgz`；第二轮为 `.releases/_tmp/v03-folder/wujiaming88-dsh-creator-studio-0.3.0.tgz`；第三轮为 Bot 术语更名工作树的 `.releases/_tmp/v031-bot/wujiaming88-dsh-creator-studio-0.3.1.tgz`。第一轮前备份并移走旧 v5 状态；第二轮前备份并移走旧单文本 v6 状态（`~/.dsh/creator-studio/studio.backup-v0.3-singletext-20261217-233237.json`），重新 seed 为文件夹结构的 v6，不做数据迁移。第三轮沿用第二轮数据根，先备份为 `studio.backup-v0.3.0-final-20261217160127.json`，再用 v0.3.1 seed 刷新 4 个 Bot 的示例设定并保留 7 个 Skill / 3 个渠道 / 已选模型。为 `v03-brief-review.png`、`v03-execution-started.png` 两张外观证据，第三轮临时并入第一轮真实落盘的 `CreationRecord`（待确认态删除 execution 字段，执行态原样），拍摄后恢复为 0 creation 的基础状态。最终发布的 main tag 安装与再次冒烟记录见文末「复验记录」。
> 真实模型：`ark / deepseek-v4-1-flash-261214`（DSH 模型目录的真实入口，凭据由 DSH 提供）。本记录中的 usage / 耗时均为当次界面显示值，不等于价格或 SLA。

## 总体结论

**通过（真实窗口主流程 + Agent Skills 文件夹 + v0.3.1 Bot 术语验收）；有条件通过（未在真实窗口复跑的长尾交互，见「尚未验证」）。** 第一轮验证了四个页面、两段式任务书 → 确认 → 执行会话、Agent 工具回写任务书、旧版单文本 Skill 新建、模型选择持久化、Bot 与渠道编辑 / 新建 / 删除。第二轮在独立 seed 的新文件夹 schema 上验证了：真实窗口只读浏览 `SKILL.md` 与 `references/` 文件切换；真实模型 Agent 按新工具 schema 提交完整 `files`，成功保存为 stable v1 的《发布前事实核对清单》（2 个文件），并立即出现在 Studio。返回雕龙阁会自动重新挂载并读取新 snapshot。第三轮在同一文件夹数据根上验证 v0.3.1 Bot 术语：真实窗口导航 / 页面标题 / composer 选择器 / Bot 编辑弹窗 / Skill 绑定提示全部显示 Bot；12 张截图全部按当前版本重新拍摄。第三轮没有新发起模型会话；两张任务书相关截图使用第一轮真实记录恢复的展示态（见上）。所有真实截图都只保留雕龙阁区域，旧 v0.2 截图已移除。

| 页面 / 能力 | 结论 | 真实窗口证据 | 说明 |
| --- | --- | --- | --- |
| 创作：空态 / composer / 填写态 | 通过 | [v03-create.png](screenshots/v03-create.png) | 第一轮初始 v6 seed 后可见四入口、模型未选 warning 与「去选择模型」；填写想法、Bot 与「小红书图文」后「生成任务书」可用。第三轮 v0.3.1 重拍：nav「Bot」、composer 标签「Bot」、默认选择「大模型研究」，填写态与按钮可用 |
| 创作：待确认任务书 | 通过（历史记录恢复态） | [v03-brief-review.png](screenshots/v03-brief-review.png) | 第一轮真正由任务书 Agent 调用工具保存后验证了待确认、直接编辑与确认流程；第三轮没有重新调用模型，将第一轮落盘的 7,294 字 brief 恢复为待确认态重拍。当前 UI 显示「待确认 · 任务书」「Bot 设定、stable Skill 与渠道上下文」与「确认并开始创作」等 Bot 文案 |
| 创作：确认 → 执行会话 | 通过（历史记录恢复态） | [v03-execution-started.png](screenshots/v03-execution-started.png) | 第一轮修改标题后点确认，自动打开新执行会话；返回后最近会话显示「执行会话已启动」与两个原生会话入口。第三轮用第一轮已执行的真实 `CreationRecord` 重拍当前 UI，未重新执行或打开旧会话 |
| Bot：列表 / 编辑 / 新建 / 删除 | 通过（第三轮重拍） | [v03-roles.png](screenshots/v03-roles.png)、[v03-role-editor.png](screenshots/v03-role-editor.png) | 4 张 Bot 卡、标题 `Bot`、说明、`新建 Bot` / `编辑设定` 完整。第三轮打开编辑弹窗核对「编辑 Bot · 大模型研究」「Bot 名称」「Bot Agent」「保存 Bot」「删除 Bot」与新的示例设定后取消，未重复写盘；第一轮真实 UI 编辑 / 恢复 / 新建临时 Bot / 删除已验证，动作逻辑与数据格式未变 |
| Skill：标准文件夹 / 只读预览 / Agent 新建 | 通过（第二轮行为；第三轮重拍） | [v03-skills.png](screenshots/v03-skills.png)、[v03-skill-reference.png](screenshots/v03-skill-reference.png)、[v03-skill-created.png](screenshots/v03-skill-created.png) | 第二轮真实点文件按钮切换 `SKILL.md` 与 `references/source-card-template.md`，真实模型 Agent 保存《发布前事实核对清单》`pre-publish-fact-check/`（`SKILL.md` + `references/fact-check-template.md`，stable v1，官方 `skills-ref validate` valid）；第三轮重拍当前 UI，Info 提示已为「Bot 仍在使用 stable v1」；新 Skill 仍可选中与切换文件。迭代 / 发布 / 回滚 / 删除未单独手测（见下） |
| Skill：A/B 调试弹窗 | 有条件通过 | [v03-skill-compare.png](screenshots/v03-skill-compare.png) | 第三轮在文件夹版 Skill 页重开弹窗截图；A/B 默认 v1 stable / 草稿（已保存），测试任务、「DSH 评审」Switch 与「开始对比」禁用态布局正确。三轮都**没有**重跑真实模型 A/B（避免额外付费调用），真实 A/B 运行结果仍以自动化与确定性桥验证为限 |
| 模型与渠道：模型选择 | 通过 | [v03-capabilities.png](screenshots/v03-capabilities.png)、[v03-model-modal.png](screenshots/v03-model-modal.png) | 第一轮真实窗口保存模型并持久化；第三轮重拍页面与弹窗，当前模型 `ark / deepseek-v4-1-flash-261214` 读取正常。本轮未重新保存模型 |
| 模型与渠道：渠道列表 / 编辑 / 新建 / 删除 | 通过（第三轮重拍） | [v03-capabilities.png](screenshots/v03-capabilities.png)、[v03-channel-editor.png](screenshots/v03-channel-editor.png) | 第一轮真实验证渠道编辑 / 恢复 / 新建 / 删除，3 张渠道卡与数据保持不变；第三轮打开「编辑渠道 · 小红书图文」弹窗核对后取消，当前 UI / 数据正常 |

## 逐页评估（对照 DESIGN.md）

### 1. 创作页（composer / 任务书审阅 / 最近会话）

- **视觉 / 布局**：228px 炭黑侧栏 + 骨白方格画布 + 发丝边；标题「创作」为极轻展示字，eyebrow「会话式创作」与副标题可见；composer 的 2px 方角、骨白卡面与炭黑主按钮一致，无旧内容库 / 导出入口。确认此前的 CSS 隐藏规则取消后，eyebrow / 副标题 / 提示文字没有溢出或重叠。
- **交互 / 状态**：未选模型时显示 warning 与跳转按钮；填写后主按钮由禁用到可用；提交后清空 composer 并自动打开 DSH 原生任务书会话；任务书保存前没有本地占位卡，保存后返回即出现待确认卡。待确认期 direct edit 标题、正文与真实保存结果均验证。第三轮 v0.3.1 真实窗口确认 composer 标签是 `Bot`、选择器 aria-label 是「选择 Bot」、默认值「大模型研究」；当前填写态截图使用这一构建（不触发提交）。
- **边界 / 可访问性**：textarea 有 `aria-label="创作想法"`；Bot 选择为 popup，渠道为 `aria-checked` toggle，渠道按钮可辨。多待确认任务书标签、多选渠道、无 Bot / 无渠道等未真实窗口手测（自动化覆盖）。

### 2. Bot 页与 RoleEditorModal

- **视觉 / 布局**：四张 `cs-roleGrid` 卡（三列 + 第四张换行）；派生头像、名称、简介、agent/DSH 与绑定 Skill chips、revision 操作区齐全；编辑弹窗使用 dark overlay 主题，字段分组清楚，6 个绑定 Skill checkbox 在可滚动区域内，footer 的取消 / 保存 / 删除位置正确。第三轮重拍时页面 eyebrow 为「协作 Bot」、标题 `Bot`、按钮「新建 Bot」；eyebrow 按设计 token 显示为小型大写。四张卡的示例简介 / 绑定未变。
- **真实行为**：第一轮已验证编辑、恢复、新建临时 Bot、删除临时 Bot，文件变化与 toast 一致，删除后回到 4 个 Bot。第三轮（v0.3.1）打开「编辑 Bot · 大模型研究」弹窗，核对 Bot 名称 / 领域设定 / 帮助文字 / Bot Agent / 保存 Bot / 删除 Bot 后点取消，没有重复写盘；seed 的 4 条示例设定开头已更新为「你是雕龙阁的…领域 Bot」。Bot 卡简介在截图中单行省略（虽可进入编辑查看完整简介）；这是第一轮观察到的可改进点，不阻断。
- **边界 / 可访问性**：字段都有可见 label；skill checkbox 保留原生语义；按钮文字明确。Agent preset 切换与 broken preset 展示、至少保留一位 Bot 的错误状态由自动化覆盖，未在真实窗口逐个触发。

### 3. Skill 页与 A/B 弹窗（第二轮：Agent Skills 标准文件夹）

- **视觉 / 布局**：左列表 268px + 右详情。种子 `来源核查` 选中时显示 `source-check/` 根、2 个文件，文件树分「根目录 → SKILL.md」「references/ → source-card-template.md」；右侧路径头为 `source-check/SKILL.md` 与 `YAML frontmatter + Markdown`，下面是只读原始内容（含 YAML frontmatter）。点 `references/source-card-template.md` 后按钮左侧炭黑线与 `aria-pressed` 高亮切换，右侧路径头变 `source-check/references/source-card-template.md`、类型「文本文件」，预览为模板原文。没有名称 / 文件编辑表单，只读提示「只读 · 修改请让 Agent 迭代，由它保存回草稿」清楚可见。第二轮新保存的 Skill 自动排在首位并选中，显示 `pre-publish-fact-check/`、2 个文件（`SKILL.md`、`references/fact-check-template.md`）、stable v1 与「草稿与 stable 一致」，完整说明可见。
- **真实行为（第二轮）**：新工具 schema 首次真实使用。点「新建 Skill」→ 原生会话首条消息显示新的标准、slug / frontmatter 约束和完整 files 指引；Agent 先用一条普通文本消息问 3 个关键问题（本轮没有触发 `ask_user_question` 卡片），我在 DSH 输入框回复具体范围与「把详细核对清单模板放 references/fact-check-template.md」；Agent 生成并调用 `creator_studio_skill_save`，回复「已成功保存到雕龙阁 Skill 库」，列出显示名称、slug `pre-publish-fact-check`、分类「核实」与两个文件。该轮用时 3 分 14 秒，底部会话累计「2 轮 3 步」、`162K tok`、缓存命中 53%；最新回复用量 127K tok，首轮状态栏 35K tok。回雕龙阁后 Skill 立即出现并被选中。第三轮 v0.3.1 在同一数据根上重开 Skill 页：`pre-publish-fact-check/` 仍可选、两文件切换正常；切到 `来源核查` 后 info 提示显示「Bot 仍在使用 stable v1；发布后，新草稿才会成为绑定 Bot 使用的方法。」；未重新调用 Skill 作者化模型会话。
- **落盘结果（第二轮）**：`studio.json` 新增 `skill_5db32fde5ea2`：`slug=pre-publish-fact-check`、显示 `name=发布前事实核对清单`、`category=核实`、`description` 自动取自 frontmatter（165 字符）、`stableVersion=1`、`stableHistory=[1]`、`versions=[{version:1, files:[SKILL.md, references/fact-check-template.md]}]`。`SKILL.md` 4,747 字符，frontmatter 只有 `name` 与 `description`，`name` 与 slug 一致，正文有用途、硬规则、20 分钟时间盒、取证方法、最小修改、交付前自检与边界；模板 4,254 字符，SKILL.md 用相对链接 `[核对清单模板](references/fact-check-template.md)` 引用。没有旧 `content` 字符串写入。
- **官方交叉验证**：把当前持久化快照中的 6 个 seed（`source-check/`、`editorial-structure/`、`xiaohongshu-voice/`、`review-redlines/`、`cover-brief/`、`video-storyboard/`）与新建的 `pre-publish-fact-check/` 共 7 个文件夹物化到临时目录，用官方 agentskills 参考仓库的 `skills_ref.validator.validate`（按官方 `SKILL.md` 路径检查，`strictyaml` 只安装在临时目录）逐一运行，全部返回无错误（valid）。这是手工交叉验证，不是产品内的导入 / 导出功能。
- **历史对照（第一轮，已由第二轮文件夹版本取代）**：第一轮旧单文本 schema 的真实会话通过 DSH `ask_user_question` 卡片收集三问，Agent 调用旧 `creator_studio_skill_save` 保存《交稿前结论风险自查》（4013 字纯正文、stable v1、2 轮 4 步 / 163K tokens），这说明会话链路与工具回写可用，但旧格式没有 frontmatter 与资源文件，不满足 Agent Skills 标准；该状态保存在备份中，不作为 v0.3.0 交付数据。
- **待改进 / 限制**：A/B 弹窗只做真实窗口布局与可用性查看，三轮均没有重跑真实模型 A/B 调用；真实窗口的迭代已有 Skill、历史版本选择、运行对比、发布 / 回滚 / 删除未逐一人工操作，由自动化测试覆盖。新建会话中 Agent 是否用普通文本还是 `ask_user_question` 卡片由模型决定；第二轮为普通消息，用户仍需在 DSH 输入框发送答案。长路径（如 `pre-publish-fact-check/`、`source-check/references/source-card-template.md`）在 224px 文件树 / 较窄路径头会折行，但可完整辨认且不截断。

### 4. 模型与渠道页 / TextModelModal / ChannelEditorModal

- **视觉 / 布局**：模型卡、`DSH 模型` pill、渠道三列网格、`r3 · 13 分钟前` 元信息、右侧加号 / 行内编辑与删除图标。模型弹窗、渠道编辑弹窗均为 dark overlay，字段与说明可见，不存在旧「模型档案 / 素材 / 媒体」入口。第三轮 v0.3.1 重拍了页面、模型弹窗与渠道编辑弹窗；侧栏当前项为「模型与渠道」，左侧导航是「Bot」。
- **真实行为**：第一轮模型 modal 保存后展示 `deepseek-v4-1-flash-261214 · ark`；渠道上下文编辑保存 / 恢复与临时渠道新建 / 删除均持久化并 toast 准确。第三轮只打开模型 / 渠道弹窗核对后取消，未修改模型与渠道；数据仍为 3 个渠道与已选模型。
- **可访问性 / 边界**：渠道编辑 / 删除 icon button 有完整 `aria-label` 和 `title`；Switch / select 语义正确。观察：Bot 弹窗「删除 Bot」与渠道卡 icon 删除点击后直接生效（有 toast），没有二次确认；这是本轮发现的破坏性操作可改进项，不阻断主流程。最后一个 Bot / 渠道不可删除、模型目录为空 / 失败态由自动化覆盖，未在真实窗口手动制造。

### 5. 原生会话链路（DSH 原生界面，不在 docs/screenshots 内）

原生会话截图包含 DSH 外围界面（工作区 / 会话名），不满足「只保留雕龙阁区域」的截图约定，故只在此记录实际观察，不把原生窗口图作为仓库截图。所有操作均通过真实 DSH Desktop 窗口完成：

1. **任务书会话**：点「生成任务书」后自动打开标题 `大模型研究 · 任务书 · 请为工程团队写一篇关于上下文工程 — DeepSeek Harness` 的原生会话；首条 durable user message 包含 idea、领域设定、6 个绑定 Skill 的 stable 正文、小红书渠道上下文与任务书要求。第一轮实际 user message 的设定标题为旧术语；v0.3.1 已把注入标题 / 系统文案改为「领域 Bot」「Bot 设定」，由自动化覆盖，未为此重跑真实模型。Agent 运行约 3 分 53 秒，底部显示 133K tokens，调用 `creator_studio_brief_save` 的代码 / 结果后回复「任务书已保存……请回雕龙阁确认或修改」。保存出 `TaskBrief` 标题《Agent 上下文取舍三问》正文 7294 字（后由用户标题改为《Agent 上下文取舍三问｜验收修改》）。
2. **确认前未执行**：保存任务书后 `studio.json` 的 `executionSessionId` 不存在；只有点击「确认并开始创作」后（22:55:19）才写入 `executionSessionId=creator-studio-06823b39-43ca-460f-a565-4144056ee011` 与 `executionAgentPreset=ptc`，并打开标题 `大模型研究 · 执行 · Agent 上下文取舍三问｜验收修改 — DeepSeek Harness` 的新会话。
3. **执行会话首条消息**：可读到已确认任务书（含修改后的标题）、原始想法、Bot 设定、6 个 stable Skills、小红书渠道上下文与完整工作方式；核对了修改后的标题确实进入首条消息。执行首轮约 4 分钟，界面累计 344K tokens（1 轮 6 步）；完成后在同一条会话发一条短追问：「只回复一句：你这次依据的任务书标题是什么？不要调用工具，不要重写稿件。」同一会话回复「这次依据的任务书标题是《任务书｜Agent 上下文取舍三问》（验收修改）。」界面显示第 2 轮起 74.7K tokens、会话累计 418K tokens / 2 轮 7 步，证明同一执行会话可继续且保留已确认任务书上下文。
4. **Skill 作者化会话（第一轮旧单文本 schema）**：点「新建 Skill」直接打开原生会话，没有 Studio 侧 Skill 编辑表单；Agent 使用 DSH `ask_user_question` 原生卡片收集需求，调用旧 `creator_studio_skill_save` 成功保存并返回「已保存到雕龙阁 Skill 库」。回雕龙阁后新 Skill 立即在列表出现且被选中；文件新增 `skill_141b9bc28ee0`，name《交稿前结论风险自查》、category 审稿、stableVersion 1、stableHistory [1]、versions [{version:1, note:"由 Agent 创建", content:4013 字}]。该格式不满足 Agent Skills 标准，已由第二轮取代。
5. **任务书 / 执行续聊 / Skill 会话都保持真实原生对话**，Studio 进程没有自建 Agent loop、没有在本地生成稿件或模板。
6. **Skill 作者化会话（第二轮 Agent Skills 文件夹）**：点「新建 Skill」后标题为「新建 Skill」的 PTC 模式原生会话首条 user message 正确包含新的标准说明（含 `https://agentskills.io/specification`、slug / frontmatter 规则、完整 files 参数与 UTF-8 文本上限）。Agent 以普通消息问三问，收到回答后调用 `creator_studio_skill_save`（新 schema）保存成功并回复「已成功保存到雕龙阁 Skill 库……」；随后在真实 Studio 窗口看到新 Skill 文件夹、切换资源预览。原生会话底部显示会话累计 2 轮 3 步 / 162K tok；第二轮用时 3 分 14 秒。这是真实模型调用，未计算货币成本。
7. **第三轮（v0.3.1 Bot 更名）没有发起新的原生会话或模型调用**：在真实 DSH 窗口重验 Studio 四页、Bot 编辑弹窗、Skill A/B 弹窗、模型与渠道弹窗的 Bot 文案与截图；为任务书 / 执行页提供外观证据时只恢复第一轮真实记录的展示态。系统提示与 prompt 的 Bot 文案（「领域 Bot」「Bot 设定」等）由 `agent-session.test.ts` / `session-prompt.test.ts` 断言覆盖，未在真实模型回复中重新观察。

## 自动化与静态校验（与真实窗口分开）

- 完整 `pnpm verify` 结果、覆盖率与基准数字见 [docs/TESTING.md](TESTING.md) 与 PR；`pnpm design:check` 校验本文件引用、DESIGN token 与截图存在 / PNG / >100KB。
- 真实窗口截图均为 DSH 窗口原始截图（2693×1557）按 x=486 裁去 DSH 外部侧栏后输出 PNG（2207×1557）；未重绘、未拼图、未用 jsdom 替代。`docs/screenshots/` 仅保留 12 张当前截图（旧的 51 张已移除），**12 张均于第三轮 v0.3.1 重新拍摄**：10 张是 v0.3.1 构建的直接窗口截图；`v03-brief-review.png`、`v03-execution-started.png` 是真实 DSH 窗口显示第一轮真实记录恢复态的重拍，不是本轮模型运行结果。前两轮的原截图已被本轮覆盖；历史行为仍记录在本文件前述内容。
- 第三轮验收数据根 `~/.dsh/creator-studio`：验证后基础状态 `version=6`，4 个 Bot、7 个 Skill（6 个 seed + 1 个真实 Agent 新建的 `pre-publish-fact-check`）、3 个渠道、0 条 creation；真实模型选择仍为 `ark / deepseek-v4-1-flash-261214`。写入前备份 `studio.backup-v0.3.0-final-20261217160127.json`；第二轮旧单文本备份 `studio.backup-v0.3-singletext-20261217-233237.json` 保留。第三轮没有重跑创作主流程；临时并入的两张截图用 creation 记录在拍摄后已移除。

## 待改进（非阻断）

1. Bot 弹窗「删除 Bot」和渠道卡删除 icon 点击后立刻生效，仅有成功 toast，没有二次确认；对破坏性操作可在后续版本加确认。
2. Bot 卡上的领域简介在卡面单行截断，完整内容需进编辑弹窗查看；若未来强调可扫读，可把一行展示与 tooltip / 可展开说明做得更明确。
3. A/B 弹窗的「A 版本 / B 版本」使用两个并排下拉，若版本很多时搜索 / 更明确 diff 摘要可能更好；本轮不修改。
4. 任务书 body 是长 Markdown，当前 textarea 可滚动编辑；大篇幅时编辑体验一般，但满足本轮「直接改后确认」的需求。
5. 第二轮文件夹预览的 224px 文件树与路径头会对长 slug / 长资源路径自然折行；内容完整可读、未截断，但在 `pre-publish-fact-check/` 与 `references/source-card-template.md` 上能看到多行。后续若常见更长路径，可考虑可拖拽分栏或更宽的文件树。

## 尚未验证（不要当作通过）

- **真实窗口的 Skill 迭代**（对已有 Skill 点「和 Agent 迭代」并让 Agent 再次提交完整文件夹草稿）、Skill 发布 stable、回滚上一版、删除 Skill，以及真实模型 A/B 对比运行（弹窗布局已看，三轮均未运行）。以上由自动化 / 确定性桥验证覆盖，但未在 v0.3.1 本轮真实窗口重跑。
- 真实 Agent 收到非法 Skill 文件夹后看见 `VALIDATION_ERROR` 并自我修正重试的完整对话未在真实窗口触发（由单元 / 集成测试覆盖）；真实窗口只验证了一次按新 schema 成功保存的路径。
- Bot Agent preset 真实切换 / broken preset、Bot / Skill / 渠道各种服务端校验失败的真实 UI 提示、模型目录为空 / 失败的实时情况。
- v0.3.1 的 prompt / systemText Bot 文案只在自动化 / 确定性桥中断言，未在第三轮真实模型会话中观察；第三轮也没有再次执行 Bot 编辑 / 新建 / 删除 / 保存等写操作，只打开弹窗核对文案后取消。
- 窄屏（≤1120 / 860 / 620px）、深色（产品固定浅色，未支持）、英文 UI、完整键盘 / 读屏流程、多标签 / 多窗口并发、跨机器或 DSH 其他版本。
- 真实模型调用的费用货币、账单或成本上限；本记录仅界面显示 tokens / 耗时，未计算价格。执行会话当次是否完成了完整图文稿件包：本验收只确认会话运行完成并可继续、首条上下文正确，未人工逐项审阅 Agent 产出的最终文稿质量（这是用户可在会话中确认的内容，不在 Studio 存储）。

## 复验记录

- **2026-12-17 23:12**（临时 feature tarball）：上述真实窗口验收完成。最终将按 [docs/DEVELOPMENT.md](DEVELOPMENT.md) 发布 v0.3.0，再用 main tag tarball 重新安装并记录最终安装来源 / 窗口冒烟结果。
- **2026-12-17 23:43**（第二轮，临时 `v03-folder` tarball）：在真实 DSH 窗口完成 Agent Skills 标准文件夹验收。首次安装含打包版 `yaml` 的 Host 报 `Dynamic require of "process" is not supported`，改为将 `yaml` 声明为运行时 external 依赖并重建 / 重装（`application: applied`）后正常加载；随后重新 seed 文件夹 schema，确认 Skill 页文件树 + `SKILL.md` / `references/source-card-template.md` 切换预览（`v03-skills.png`、`v03-skill-reference.png`），真实模型 Agent 按新 schema 保存《发布前事实核对清单》（`pre-publish-fact-check/`，2 个文件，`v03-skill-created.png`），并重拍 `v03-skill-compare.png`。全部 6 个 seed 与新建 Skill 共 7 个文件夹均通过官方 `skills-ref.validator.validate` 手工交叉校验。
- **2026-12-18 00:01–00:06**（第三轮，临时 `v031-bot` tarball）：v0.3.1 Bot 更名专项。先备份第二轮数据根，用 v0.3.1 新 seed 刷新 4 个 Bot 的示例设定，保留 7 Skill / 3 渠道 / 模型；真实 DSH 窗口导航、创作页、Bot 页、Bot 编辑弹窗、Skill 页 / references 预览 / Agent 新建 Skill / A/B 弹窗、模型与渠道页 / 两个弹窗全部重验并拍摄，共重拍 12 张截图。为 `v03-brief-review.png`、`v03-execution-started.png` 先后并入第一轮真实 `CreationRecord` 的待确认态 / 已执行态并重装宿主重拍，随后恢复为 0 creation 基础状态。第三轮无新增真实模型调用，未写盘 Bot / 渠道 / Skill；`pnpm verify` 20 文件 / 148 tests 通过。
- 发布后的 main tag 安装来源 / 版本核对与真实窗口最终冒烟记录在 PR 评论与交付回复中；本文件记录的是 feature 临时包的完整真实验收与截图。

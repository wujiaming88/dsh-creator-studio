# 雕龙阁 v0.3.0 · 真实 DSH 窗口验收记录

> 验收时间：2026-12-17 22:49–23:11（Asia/Shanghai）
> 环境：DSH Desktop `0.3.0-rc.2`，macOS，简体中文，固定浅色主题，桌面宽度（DSH 窗口截图 2693×1557；裁掉 DSH 外部侧栏后雕龙阁截图 2207×1557）。
> 安装：feature 分支 `feat/v0.3-session-first` 的临时构建 tarball（`.releases/_tmp/v03-feature/wujiaming88-dsh-creator-studio-0.3.0.tgz`），经 `plugin_manager install_bundle` 安装并显示 `application: applied`；不是工作区 `link:`。验收前备份并移走旧 v5 状态，DSH 重启后由插件首次 seed 为 v6。最终发布的 main tag 安装与再次冒烟记录见文末「复验记录」。
> 真实模型：`ark / deepseek-v4-1-flash-261214`（DSH 模型目录的真实入口，凭据由 DSH 提供）。本记录中的 usage / 耗时均为当次界面显示值，不等于价格或 SLA。

## 总体结论

**通过（真实窗口主流程）；有条件通过（未在本轮真实窗口复跑的长尾交互，见「尚未验证」）。** 四个页面、两段式任务书 → 确认 → 执行会话、Agent 工具回写任务书、Agent 调用 `creator_studio_skill_save` 新建 Skill、模型选择持久化、岗位与渠道编辑 / 新建 / 删除均可工作；返回雕龙阁会自动重新挂载并读取新 snapshot。所有真实截图都只保留雕龙阁区域，旧 v0.2 截图已移除。

| 页面 / 能力 | 结论 | 真实窗口证据 | 说明 |
| --- | --- | --- | --- |
| 创作：空态 / composer / 填写态 | 通过 | [v03-create.png](screenshots/v03-create.png) | 初始 v6 seed 后进入创作页可见四入口、模型未选 warning 与「去选择模型」；填写想法、岗位与「小红书图文」后「生成任务书」可用 |
| 创作：待确认任务书 | 通过 | [v03-brief-review.png](screenshots/v03-brief-review.png) | 真正由任务书 Agent 调用工具保存后出现；导航「创作 1 · 待确认」，可直接编辑标题 / 正文，有「继续和 Agent 修改」与「确认并开始创作」 |
| 创作：确认 → 执行会话 | 通过 | [v03-execution-started.png](screenshots/v03-execution-started.png) | 修改标题后点确认，自动打开新的 DSH 原生执行会话；返回后最近会话显示「执行会话已启动」和两个原生会话入口 |
| 岗位：列表 / 编辑 / 新建 / 删除 | 通过 | [v03-roles.png](screenshots/v03-roles.png)、[v03-role-editor.png](screenshots/v03-role-editor.png) | 4 张岗位卡；真实 UI 编辑简介保存 → `studio.json` revision 2 并含新文案；恢复原文保存 → revision 3；真实 UI 新建「验收临时岗位」→ 保存 → 出现在列表与文件 → 编辑弹窗删除 → toast「岗位已删除」、文件回到 4 个岗位 |
| Skill：列表 / 只读正文 / 新建作者化会话 | 有条件通过 | [v03-skills.png](screenshots/v03-skills.png) | 真实点「新建 Skill」→ 原生会话用 `ask_user_question` 收集三问 → Agent 调用全局工具保存《交稿前结论风险自查》→ 回雕龙阁自动出现新 Skill、正文只读且 stable v1；真实窗口的迭代 / 发布 / 回滚 / 删除未单独手测（见下） |
| Skill：A/B 调试弹窗 | 有条件通过 | [v03-skill-compare.png](screenshots/v03-skill-compare.png) | 真实窗口点「A/B 调试」打开弹窗，A/B 默认 v1 stable / 草稿，测试任务、「DSH 评审」Switch 与「开始对比」禁用态布局正确；本轮**没有**重跑一次真实模型 A/B（避免额外付费调用），真实 A/B 运行结果仍以自动化 / 旧版本验证为限 |
| 模型与渠道：模型选择 | 通过 | [v03-capabilities.png](screenshots/v03-capabilities.png)、[v03-model-modal.png](screenshots/v03-model-modal.png) | 真实窗口打开模型弹窗，读取 `ark / deepseek-v4-1-flash-261214`，保存后 toast「DSH 模型已启用。」并写入 `settings.textModel`；后续所有真实会话均用此模型 |
| 模型与渠道：渠道列表 / 编辑 / 新建 / 删除 | 通过 | [v03-capabilities.png](screenshots/v03-capabilities.png)、[v03-channel-editor.png](screenshots/v03-channel-editor.png) | 3 张渠道卡；真实 UI 编辑「小红书图文」上下文并保存 → revision 2 且文件含新文案；恢复原文保存 → revision 3；真实 UI 新建「验收临时渠道」（必填四项）→ 出现 toast「渠道已创建。」且文件多一条 → 点删除 → toast「渠道已删除。」、回到 3 个渠道 |

## 逐页评估（对照 DESIGN.md）

### 1. 创作页（composer / 任务书审阅 / 最近会话）

- **视觉 / 布局**：228px 炭黑侧栏 + 骨白方格画布 + 发丝边；标题「创作」为极轻展示字，eyebrow「会话式创作」与副标题可见；composer 的 2px 方角、骨白卡面与炭黑主按钮一致，无旧内容库 / 导出入口。确认此前的 CSS 隐藏规则取消后，eyebrow / 副标题 / 提示文字没有溢出或重叠。
- **交互 / 状态**：未选模型时显示 warning 与跳转按钮；填写后主按钮由禁用到可用；提交后清空 composer 并自动打开 DSH 原生任务书会话；任务书保存前没有本地占位卡，保存后返回即出现待确认卡。待确认期 direct edit 标题、正文与真实保存结果均验证。
- **边界 / 可访问性**：textarea 有 `aria-label="创作想法"`；岗位选择为 popup，渠道为 `aria-checked` toggle，渠道按钮可辨。多待确认任务书标签、多选渠道、无岗位 / 无渠道等未真实窗口手测（自动化覆盖）。

### 2. 岗位页与 RoleEditorModal

- **视觉 / 布局**：四张 `cs-roleGrid` 卡（三列 + 第四张换行）；派生头像、名称、简介、agent/DSH 与绑定 Skill chips、revision 操作区齐全；编辑弹窗使用 dark overlay 主题，字段分组清楚，6 个绑定 Skill checkbox 在可滚动区域内，footer 的取消 / 保存 / 删除位置正确。
- **真实行为**：编辑、恢复、新建临时岗位、删除临时岗位均验证，文件变化与 toast 一致；删除后回到 4 个岗位。岗位卡简介在截图中单行省略（虽可进入编辑查看完整简介）；这是本轮观察到的可改进点，不阻断。
- **边界 / 可访问性**：字段都有可见 label；skill checkbox 保留原生语义；按钮文字明确。Agent preset 切换与 broken preset 展示、至少保留一位岗位的错误状态由自动化覆盖，未在真实窗口逐个触发。

### 3. Skill 页与 A/B 弹窗

- **视觉 / 布局**：左列表 268px + 右详情；新建后 7 个 Skill 全部可见；新 Skill 的名称、说明、分类、stable v1、只读 `Skill 正文` 与按钮均在一屏内可操作；没有名称 / 正文编辑表单，只读提示「只读 · 修改请让 Agent 迭代，由它保存回草稿」清楚可见。
- **真实行为**：新建会话通过真实 DSH `ask_user_question` 卡片收集三问（1/3→3/3），点击提交后把答案填回输入框并发送；Agent 调用 `creator_studio_skill_save` 保存成功并回复「已保存到雕龙阁 Skill 库……《交稿前结论风险自查》，分类为「审稿」」；回到雕龙阁自动显示该 Skill。真实会话 2 轮 4 步，底部累计显示 163K tokens（首轮 67.7K + 第二轮 95.2K）；新 Skill 草稿正文 4013 字、stable v1、versions 1 条。
- **待改进 / 限制**：A/B 弹窗只做真实窗口布局与可用性查看，没有重跑真实 A/B 调用；真实窗口的迭代已有 Skill、历史版本选择、运行对比、发布 / 回滚 / 删除未逐一人工操作，由自动化测试覆盖。新建会话需要用户在 DSH 原生问答卡中回答后按发送，这是 DSH `ask_user_question` 的原生行为，不是雕龙阁表单。

### 4. 模型与渠道页 / TextModelModal / ChannelEditorModal

- **视觉 / 布局**：模型卡、`DSH 模型` pill、渠道三列网格、`r3 · 13 分钟前` 元信息、右侧加号 / 行内编辑与删除图标。模型弹窗、渠道编辑弹窗均为 dark overlay，字段与说明可见，不存在旧「模型档案 / 素材 / 媒体」入口。
- **真实行为**：模型 modal 保存后展示 `deepseek-v4-1-flash-261214 · ark`；渠道上下文编辑保存 / 恢复与临时渠道新建 / 删除均持久化并 toast 准确。
- **可访问性 / 边界**：渠道编辑 / 删除 icon button 有完整 `aria-label` 和 `title`；Switch / select 语义正确。观察：岗位弹窗「删除岗位」与渠道卡 icon 删除点击后直接生效（有 toast），没有二次确认；这是本轮发现的破坏性操作可改进项，不阻断主流程。最后一个岗位 / 渠道不可删除、模型目录为空 / 失败态由自动化覆盖，未在真实窗口手动制造。

### 5. 原生会话链路（DSH 原生界面，不在 docs/screenshots 内）

原生会话截图包含 DSH 外围界面（工作区 / 会话名），不满足「只保留雕龙阁区域」的截图约定，故只在此记录实际观察，不把原生窗口图作为仓库截图。所有操作均通过真实 DSH Desktop 窗口完成：

1. **任务书会话**：点「生成任务书」后自动打开标题 `大模型研究 · 任务书 · 请为工程团队写一篇关于上下文工程 — DeepSeek Harness` 的原生会话；首条 durable user message 包含 idea、岗位设定、6 个绑定 Skill 的 stable 正文、小红书渠道上下文与任务书要求。Agent 运行约 3 分 53 秒，底部显示 133K tokens，调用 `creator_studio_brief_save` 的代码 / 结果后回复「任务书已保存……请回雕龙阁确认或修改」。保存出 `TaskBrief` 标题《Agent 上下文取舍三问》正文 7294 字（后由用户标题改为《Agent 上下文取舍三问｜验收修改》）。
2. **确认前未执行**：保存任务书后 `studio.json` 的 `executionSessionId` 不存在；只有点击「确认并开始创作」后（22:55:19）才写入 `executionSessionId=creator-studio-06823b39-43ca-460f-a565-4144056ee011` 与 `executionAgentPreset=ptc`，并打开标题 `大模型研究 · 执行 · Agent 上下文取舍三问｜验收修改 — DeepSeek Harness` 的新会话。
3. **执行会话首条消息**：可读到已确认任务书（含修改后的标题）、原始想法、岗位设定、6 个 stable Skills、小红书渠道上下文与完整工作方式；核对了修改后的标题确实进入首条消息。执行首轮约 4 分钟，界面累计 344K tokens（1 轮 6 步）；完成后在同一条会话发一条短追问：「只回复一句：你这次依据的任务书标题是什么？不要调用工具，不要重写稿件。」同一会话回复「这次依据的任务书标题是《任务书｜Agent 上下文取舍三问》（验收修改）。」界面显示第 2 轮起 74.7K tokens、会话累计 418K tokens / 2 轮 7 步，证明同一执行会话可继续且保留已确认任务书上下文。
4. **Skill 作者化会话**：点「新建 Skill」直接打开原生会话，没有 Studio 侧 Skill 编辑表单；Agent 使用 DSH `ask_user_question` 原生卡片收集需求，调用 `creator_studio_skill_save` 成功保存并返回「已保存到雕龙阁 Skill 库」。回雕龙阁后新 Skill 立即在列表出现且被选中；文件新增 `skill_141b9bc28ee0`，name《交稿前结论风险自查》、category 审稿、stableVersion 1、stableHistory [1]、versions [{version:1, note:"由 Agent 创建", content:4013 字}]。
5. **任务书 / 执行续聊 / Skill 会话都保持真实原生对话**，Studio 进程没有自建 Agent loop、没有在本地生成稿件或模板。

## 自动化与静态校验（与真实窗口分开）

- 完整 `pnpm verify` 结果、覆盖率与基准数字见 [docs/TESTING.md](TESTING.md) 与 PR；`pnpm design:check` 校验本文件引用、DESIGN token 与截图存在 / PNG / >100KB。
- 真实窗口截图均为 DSH 窗口原始截图（2693×1557）按 x=486 裁去 DSH 外部侧栏后输出 PNG（2207×1557）；未重绘、未拼图、未用 jsdom 替代。`docs/screenshots/` 仅保留 v0.3 的 10 张截图（旧的 51 张已移除）。
- 验收数据根 `~/.dsh/creator-studio`：最终状态 `version=6`，4 个岗位、7 个 Skill（6 个 seed + 1 个真实 Agent 新建）、3 个渠道、1 条 creation（任务书 / 执行会话 id 完整）；临时岗位 / 渠道已删除。真实模型选择为 `ark / deepseek-v4-1-flash-261214`。

## 待改进（非阻断）

1. 岗位弹窗「删除岗位」和渠道卡删除 icon 点击后立刻生效，仅有成功 toast，没有二次确认；对破坏性操作可在后续版本加确认。
2. 岗位卡上的领域简介在卡面单行截断，完整内容需进编辑弹窗查看；若未来强调可扫读，可把一行展示与 tooltip / 可展开说明做得更明确。
3. A/B 弹窗的「A 版本 / B 版本」使用两个并排下拉，若版本很多时搜索 / 更明确 diff 摘要可能更好；本轮不修改。
4. 任务书 body 是长 Markdown，当前 textarea 可滚动编辑；大篇幅时编辑体验一般，但满足本轮「直接改后确认」的需求。

## 尚未验证（不要当作通过）

- **真实窗口的 Skill 迭代**（对已有 Skill 点「和 Agent 迭代」并让 Agent 再次保存草稿）、Skill 发布 stable、回滚上一版、删除 Skill，以及真实模型 A/B 对比运行（弹窗布局已看，未运行）。以上由自动化 / 历史版本验证覆盖，但未在 v0.3.0 本轮真实窗口重跑。
- 岗位 Agent preset 真实切换 / broken preset、角色 / Skill / 渠道各种服务端校验失败的真实 UI 提示、模型目录为空 / 失败的实时情况。
- 窄屏（≤1120 / 860 / 620px）、深色（产品固定浅色，未支持）、英文 UI、完整键盘 / 读屏流程、多标签 / 多窗口并发、跨机器或 DSH 其他版本。
- 真实模型调用的费用货币、账单或成本上限；本记录仅界面显示 tokens / 耗时，未计算价格。执行会话当次是否完成了完整图文稿件包：本验收只确认会话运行完成并可继续、首条上下文正确，未人工逐项审阅 Agent 产出的最终文稿质量（这是用户可在会话中确认的内容，不在 Studio 存储）。

## 复验记录

- **2026-12-17 23:12**（临时 feature tarball）：上述真实窗口验收完成。最终将按 [docs/DEVELOPMENT.md](DEVELOPMENT.md) 发布 v0.3.0，再用 main tag tarball 重新安装并记录最终安装来源 / 窗口冒烟结果。
- 发布后的 main tag 安装来源 / 版本核对与真实窗口最终冒烟记录在 PR 评论与交付回复中；本文件记录的是 feature 临时包的完整真实验收与截图。

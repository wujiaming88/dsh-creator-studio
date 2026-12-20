# 雕龙阁 · 页面验收记录（v0.10.0 当前 / v0.6.1 历史基线）

> 验收对象：真实 DSH Desktop 窗口中的 **v0.6.1 最终候选包**（`.releases/_tmp/v061-final/wujiaming88-dsh-creator-studio-0.6.1.tgz`，SHA-256 `8843fc48e51063ad75f6460789182310b2ddf71023736c58dab0be9ffb209288`；与 `pnpm verify` 全绿后的最终构建一致）。环境：macOS / DSH Desktop `0.3.0-rc.2` / 1512×874 窗口 / 浅色 / 简体中文 / 桌面宽度；原始 CUA 截图 2693×1557，裁掉 DSH 外部侧栏后为 2207×1557。
>
> **v0.6.2 / v0.7.0 / v0.7.1 / v0.8.0 沿用说明**：v0.6.2 只优化 Host 任务书生成 prompt，v0.7.0 只新增 Host 的 DSH 原生 Skill 挂载与会话 prompt 切换，v0.7.1 只补全真实执行与回退验证记录；三者均未改客户端、组件、样式或页面文案。v0.8.0 同样不改客户端、组件与样式，但新增四个内置生成 Skill，因此在本页顶部增补 v0.8.0 范围说明与一张 Skill 列表截图（`v08-manifest.json`）；v0.6.1 的 17 张截图 / manifest 仍是视觉基线，没有伪称重拍。真实模型与原生 Skill 验证记录见 [docs/TESTING.md](TESTING.md)。
>
> **证据索引**：[v06-manifest.json](screenshots/v06-manifest.json)（`version: 0.6.1`）逐张登记页面 / 状态、数据来源、人工内容复核摘要、宽高与 SHA-256。17 张图均已逐张用 `read_image` 人工核对，确认画面是雕龙阁当前页面对应状态，不含 DSH 外部侧栏的私人会话或账号内容。哈希只用于防止复核后被替换；不能单独证明画面语义正确。
>
> **本轮范围**：v0.6.1 不改功能、数据模型或视觉基线，只把 v0.6 的控件固化为可复用 **UI kit**（`src/client/ui-kit.tsx`，经 `core` 展开给页面），迁移创作页 / 管理页与 shell 重试按钮，新增组件与静态契约测试，并把 API / 变体 / 扩展规则写进 [docs/COMPONENTS.md](COMPONENTS.md)。17 张 `v06-*` 均已从 **v0.6.1 候选包**重新拍摄（文件名保留是为了沿用证据链路），**没有复用 v0.6.0 的截图或哈希**。
>
> **v0.9.0 更新说明**：v0.9.0 修改了客户端（移除全局「配置」页与导航入口、Bot 卡片新增模型摘要、Bot 编辑弹窗新增 Bot 模型服务 / 模型 / 推理等级、Skill 页头与 A/B 弹窗改为 DSH 默认模型说明、取消全局模型门禁）。因此本页顶部新增 **v0.9.0 当前验收**，重新拍摄 12 月 20 日候选包上受影响页面 / 状态的真实 DSH 窗口截图（`v09-manifest.json`）。下面的 v0.6.1 与 v0.8.0 记录保留为历史基线；其中旧截图仍显示五项导航，不代表当前界面。

> **v0.9.1 更新说明**：v0.9.1 只修复真实 DSH 会话的默认模型解析——Bot `model:null` 与 Skill 创作 / 迭代 / A/B 在启动时读取 DSH 当前 `agentDefaultModel` 选择并显式传入 `agents.create`。客户端、样式、文案与数据 v8 均未变化，因此 6 张 `v09-*` 真实窗口截图与 `v09-manifest.json` 继续作为当前视觉基线，不伪称重拍。v0.9.1 的真实模型回归记录见 [docs/TESTING.md](TESTING.md) 的 v0.9.1 节；v0.9.0 节保留其当时范围与结论，其中的「默认模型未真实验证」限制由 v0.9.1 补测。

> **v0.9.2 更新说明**：v0.9.2 只修复 DSH 插件详情页的详情元数据——`locale/en.json` 与 `locale/zh.json` 的 `meta.detail` 现在分别指向真实存在并随包发布的单图文档 `docs/DETAIL.md` / `docs/DETAIL.zh.md`，共享自包含预览 `docs/preview.svg`。雕龙阁自身客户端、样式、文案与数据 v8 均未变化，因此 6 张 `v09-*` 截图与 `v09-manifest.json` 继续作为当前视觉基线，不伪称重拍；DSH 插件详情页的真实验证记录见 [docs/TESTING.md](TESTING.md) 的 v0.9.2 节。

## v0.10.0 验收（2026-12-20，候选包 / 真实 DSH 窗口 + 真实模型）

> **范围**：新增「主 Bot」为默认页与导航第一项；主 Bot 持久会话、待确认执行 / 发布卡、任务列表、记忆管理（候选 / 已确认 / 编辑 / 暂停 / 导入导出）与模型弹窗；数据 v8→v9（保留 4 Bot / 11 Skill / 3 平台 / 0 creation，主 Bot 运行字段为空）。真实窗口验证在已安装的 **v0.10.0 候选包** `.releases/_tmp/v010-candidate/wujiaming88-dsh-creator-studio-0.10.0.tgz`（SHA-256 `109bbafa12a068f099dace0c79116bf7698177d5e5edae82eb6e6a60527922f1`）上完成；真实模型为页面显示的 DSH 默认 `ark / deepseek-v4-1-flash-261214 / Max`（未改任何 Bot 模型）。
>
> **证据索引**：[v010-manifest.json](screenshots/v010-manifest.json)（`version: 0.10.0`）登记 5 张真实 DSH Desktop 窗口截图，原始 CUA 2693×1557 按 `(486,0,2693,1557)` 裁掉 DSH 外部侧栏后保存为 2207×1557 PNG，逐张人工看图并登记 `contentReview` / SHA-256。v0.6 / v0.8 / v0.9 截图与哈希保持为历史基线（v0.9 侧栏为四项导航，不是 v0.10 当前界面）。

| # | 判定 | 页面 / 状态 | 截图 | 观察与结论 |
| --- | --- | --- | --- | --- |
| 1 | 通过 | 主 Bot · 空态 | [v010-main-empty.png](screenshots/v010-main-empty.png) | 暖炭侧栏第一项为主 Bot，五项导航；主 Bot 总控卡为空态并显示跟随 DSH 默认模型；待确认与任务空态；无旧页面残留。 |
| 2 | 通过 | 主 Bot · 待确认执行卡 | [v010-main-approval.png](screenshots/v010-main-approval.png) | 真实任务书保存后出现「开始创作《上下文工程：窗口是工作台，不是仓库》」卡，显示 Bot / 平台、拒绝与确认按钮；任务书任务显示待确认；总控卡 1 项待确认 / 1 项进行中。 |
| 3 | 通过 | 主 Bot · 批准后执行已启动 | [v010-main-executing.png](screenshots/v010-main-executing.png) | 真实点击确认后旧卡消失、显示「已确认，Host 已按确认内容触发下一步。」；执行任务显示进行中，任务书任务已完成；记忆为空态（此时尚未添加）。 |
| 4 | 通过 | 主 Bot · 已确认记忆列表 | [v010-main-memory.png](screenshots/v010-main-memory.png) | 手动添加的偏好全局记忆与批准执行自动写入的 Bot 决策记忆同时显示，来源为「用户添加 / 已确认决策」；置顶、暂停、编辑、删除、搜索、导入导出入口齐全，暖纸 / 墨绿视觉与任务卡一致。 |
| 5 | 通过 | 主 Bot · Skill 草稿完成 | [v010-main-skill-complete.png](screenshots/v010-main-skill-complete.png) | 真实主 Bot 派发新建 Skill 后任务卡显示已完成并提示「已保存 Skill 草稿『结论先行』（新建），stable v1。」，可打开工作会话；下方执行任务仍进行中；总控计数正确。 |

**真实模型与数据验证（同一候选包 / 真实窗口）**：

- **迁移 / 数据保护**：验收前备份真实 v8 数据为 `/tmp/cs-v010-pre-acceptance-studio.json`，SHA-256 `fadf483ec43a79f2fa76971a1b6acc2c3e2f4ea55f5c1e5730b0c03ad363eae5`（4 Bot / 11 Skill / 3 平台 / 0 creation / 0 draft / 无 `mainBot`）；当时没有 `memory.json`。打开新候选包的主 Bot 页后 `studio.json` 变为 `version: 9`，原 4 Bot / 11 Skill / 3 平台 / 0 creation 保留，`mainBot: null`、`jobs: []`、`approvals: []`；未提前创建主 Bot 会话。未改真实模型选择。
- **主 Bot 启动与内容任务**：真实窗口点「开始对话」创建独立原生会话 `creator-studio-a4a0d485-b100-45cf-a93f-37c0c41c3026`，模型自动调用 snapshot 并完成中文欢迎。向主 Bot 说明「大模型研究 + 小红书图文 + 写《上下文工程不是塞更多材料》」后，主 Bot 创建任务书任务 `job_940ea9856c87`，工作会话 `creator-studio-f099f898-6c49-4b21-8840-c732484c8ac7`，creation `creation_7fb0e2f33ed3`；子会话调用 `creator_studio_brief_save` 保存《上下文工程：窗口是工作台，不是仓库》（3,695 字符）后 Host 产生 `approval_52c71213221d`（execute / pending）。
- **页面批准与执行**：真实点击卡片「确认 开始创作《…》」后，approval 变 approved、`decidedAt=2026-12-20T13:49:33.918Z`；`creation.executedAt=2026-12-20T13:49:34.026Z`，执行任务 `job_cb6e3f6ddfb2` 与执行会话 `creator-studio-f3ee57eb-f5c1-4fce-8cc3-c3dc72a334d3` 启动；任务书任务 completed，总控卡清空确认。真实执行在会话 `outputs/image/20261220135100-873bd29b/image-01.png` 生成了图片产物（`manifest.json` 同时生成），随后继续整理交付与自检。执行完成与最终恢复数据的结果见 [docs/TESTING.md](TESTING.md) 的 v0.10.0 节。
- **Host 自动决策记忆**：批准执行后 `memory.json` 立即出现 `decision / bot / role-llm-research / formedBy: host_decision` 的 active 条目「已确认任务《上下文工程：窗口是工作台，不是仓库》（Bot：大模型研究；平台：小红书图文）。」；该条由 Host 写，不是模型自行保存。
- **手动记忆与候选确认**：在真实记忆弹窗手动添加全局偏好「我偏好技术文章先给结论，再解释依据。」→ `memory.json` 中 `formedBy: user`、active、enabled。再在真实主 Bot 会话发送「把『团队写技术文章时默认先给结论』保存为候选偏好，不要直接确认」→ 主 Bot 调用记忆工具，落盘 `formedBy: main_bot`、`status: candidate`、`enabled: false`；真实主 Bot 页显示「1 条候选」及候选卡（此状态回读了页面 AX 文本，未单独保留一张合适截图）；点击卡片「确认」后条目变 `status: active`、`enabled: true`，主 Bot 页显示已确认记忆。
- **Skill 新建**：在真实主 Bot 会话要求新建 `conclusion-first`（显示名「结论先行」）并说明三步方法 / 检查清单；主 Bot 创建 `job_2ddf902d5abb`（skill_authoring），作者会话 `creator-studio-ba1444ff-b329-45bf-a40b-24cf40384c50` 保存完整草稿：`SKILL.md` + `references/checklist.md`。Host 记录 `skill_d2c9556cf062`，`stableVersion: 1`、`stableHistory: [1]`、`versions[0].note: 由 Agent 创建`；主 Bot 任务完成后真实页面刷新显示已完成（图 5）。没有执行发布或绕过用户确认。
- **视觉判定**：5 张图均通过：暖纸画布 + 暖炭五项侧栏、衬线标题、浅纸卡、单一墨绿主按钮、10px 控件圆角与 UI kit 一致；确认卡 / 任务 / 候选 / 已确认记忆分层清楚；没有新增 token 或破坏 v0.6 设计系统。长任务 / 候选确认时页面需点刷新才显示后台已完成状态（产品当前为手动刷新兜底，属已知体验边界）。

**总体结论（v0.10.0 候选包）**：**通过（真实窗口 + 真实模型候选包）**。主 Bot 独立会话可启动并自动读取 snapshot；内容任务从主对话→任务书→页面确认卡→执行→真实产物跑通；Host 自动决策记忆与主 Bot 候选记忆的写入 / 页面确认可回读；Skill 新建由主 Bot 派发并只保存草稿。**尚未验证 / 边界**：本轮未再经主 Bot 做 Skill 迭代、A-B 与发布申请的真实模型调用（由自动化测试覆盖状态机、摘要失效与工具桥）；未验证真实用户拒绝卡后的顶端路径；未验证重启 DSH 后 interrupted 标记的真实窗口表现（有 Host 重载单测）；未测窄屏、深色、英文、其他模型或 provider；真实执行完整结束状态、恢复真实数据与正式 tag 安装见 TESTING 与 PR 记录。

## v0.9.0 验收（2026-12-20，候选包 / 真实 DSH 窗口 + 真实模型）

> **范围**：每个 Bot 独立配置「模型服务 + 模型 + 推理等级」并用于该 Bot 的任务书与执行会话；不配置则跟随 DSH 默认；全局配置页移除；Skill 创作 / 迭代 / A/B 改用 DSH 默认模型；v7 用户数据一次性升级为 v8。真实模型验证在安装的 **v0.9.0 候选包** `.releases/_tmp/wujiaming88-dsh-creator-studio-0.9.0.tgz`（SHA-256 `e95c65b24ea99a1de3b53fa420bdfc9504a6e30e9ebaf415adec20cdcd49e1d0`）上完成；真实数据迁移、真实任务书 / 执行会话的模型与推理等级请求头均已回读。
>
> **证据索引**：[v09-manifest.json](screenshots/v09-manifest.json)（`version: 0.9.0`）登记 6 张由真实 DSH Desktop 窗口原始 2693×1557 CUA 截图裁掉 DSH 外部侧栏 `(486,0,2693,1557)` 后的 2207×1557 PNG；每张均用 `read_image` 人工核对并记录 `contentReview`、宽高与 SHA-256。v0.6.1（17 张）与 v0.8.0（1 张）的图片与哈希未改动，作为历史基线保留。

| # | 判定 | 页面 / 状态 | 截图 | 观察与结论 |
| --- | --- | --- | --- | --- |
| 1 | 通过 | 创作 · 干净的新创作视图 | [v09-create.png](screenshots/v09-create.png) | 侧栏只有创作 / Bot / Skill / 平台四项，无「配置」；composer 的 Bot=大模型研究、三个平台胶囊与附件按钮正常；无全局模型提示或禁用门禁；测试创作已清理，记录区为空。 |
| 2 | 通过 | Bot · 卡片与模型摘要 | [v09-roles.png](screenshots/v09-roles.png) | 四张 Bot 卡各自显示领域简介与模型摘要 `deepseek-v4-1-flash-261214 · ark`（由 v7 旧全局模型迁移而来）；页头说明已包含「模型与 Skill」；编辑入口可用。 |
| 3 | 通过 | Bot 编辑弹窗 · 模型配置字段 | [v09-role-editor.png](screenshots/v09-role-editor.png) | 弹窗显示 Agent、模型服务=ark、模型=deepseek-v4-1-flash-261214、推理等级=模型默认；浅纸弹窗 / 固定 footer / 取消保存正常；模型摘要与字段值一致。 |
| 4 | 通过 | 平台 · 列表 | [v09-platforms.png](screenshots/v09-platforms.png) | 四项导航，三张平台卡与自然语言上下文正常；全局模型设置不再混入平台页，无旧配置入口。 |
| 5 | 通过 | Skill · 列表与只读详情 | [v09-skills.png](screenshots/v09-skills.png) | 页头说明为「只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。」；自定义 Skill 与内置生成 Skill 正常展示，只读文件树 / 正文未变；无全局模型禁用提示。 |
| 6 | 通过 | Skill A/B 弹窗 | [v09-skill-compare.png](screenshots/v09-skill-compare.png) | 弹窗底部明确说明「A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。」；A=v1 stable、B=草稿、DSH 评审 Switch 与空任务禁用「开始对比」正常；未发起本轮 A/B 调用。 |

**真实模型与数据验证（同一候选包 / 真实窗口）**：

- **迁移与数据保护**：验收前把用户 v7 数据备份为 `/tmp/cs-v090-user-backup-1220-131521.json`（4 Bot / 11 Skill（6 写作核实 + 1 用户自定义 + 4 内置生成）/ 3 平台 / 0 creation / 0 draft，旧 `settings.textModel = ark/deepseek-v4-1-flash-261214`，SHA-256 `d9dd9ccd78d8d42aab7f2afdf96c6e6f0a0f37c3164e67f09b7d033f260944a5`）。候选包首次加载后自动写回 v8：无 `settings`，4 个 Bot 的 `model` 均从旧全局模型复制为 `{provider:'ark', model:'deepseek-v4-1-flash-261214', label:'deepseek-v4-1-flash-261214'}`（无显式推理等级，跟随模型默认），Bot / Skill / 平台 / 创作记录数量与内容不变。迁移后备份 `/tmp/cs-v090-migrated-user-backup-1220-132315.json`，SHA-256 `fadf483ec43a79f2fa76971a1b6acc2c3e2f4ea55f5c1e5730b0c03ad363eae5`。
- **编辑 Bot 模型 / 推理等级**：在真实 Bot 编辑弹窗把「大模型研究」改为模型服务 `ark`、模型 `deepseek-v4-1-flash-261017`、推理等级 `Low` 并保存。回读 `studio.json`：仅该 Bot 的 `model` 变为 `{provider:'ark', model:'deepseek-v4-1-flash-261017', label:'deepseek-v4-1-flash-261017', reasoningEffort:'low', reasoningLabel:'Low'}`，其余 3 个 Bot 保持 261214 / ark；Bot 卡片摘要真实显示 `deepseek-v4-1-flash-261017 · ark · Low`。切换模型时推理等级重置为「模型默认 · Off」，再从原生 select 选到 Low；DSH 目录显示的默认 effort 与 effort 列表均来自真实目录。
- **真实任务书会话**：在真实创作页用该 Bot 发起一个极简任务书想法（不生成媒体、不做平台稿）。自动化创建 `creator-studio-66d777e9-1532-4dcc-8a95-ddf421dd10e8`；DSH 会话输入框显示「选择模型，当前 deepseek-v4-1-flash-261017，推理等级 Low」。解压 DSH 原生 session log 查到首条 `request/header` 的 `config` 为 `{provider:'ark', model:'deepseek-v4-1-flash-261017', reasoningEffort:'low', maxTokens:128000}`，`request/context` 为 `ark / 261017`；Agent 成功保存《模型配置验证：仅输出一句成功确认》（`briefs/creation_5b839447f3bf.md`，1,391 B，正文 588 字符），`studio.json` 中 `briefSessionId` 与保存时间均回写，创作停在待确认。
- **真实执行会话**：用户点击「开始创作」后执行会话 `creator-studio-4202bee5-6830-44a8-9e47-e5376936bd8a` 的输入框同样显示 `deepseek-v4-1-flash-261017 / Low`。其 DSH session log 的 `request/header.config` 同为 `{provider:'ark', model:'deepseek-v4-1-flash-261017', reasoningEffort:'low', maxTokens:128000}`；执行 Agent 实际 `read` 了任务书、回复唯一一句「模型配置验证成功」，并调用 `creator_studio_execution_complete`；`studio.json` 的 `executedAt = 2026-12-20T05:31:47.704Z`、`completedAt = 2026-12-20T05:31:53.470Z`（执行会话用时 8 秒），回到雕龙阁记录为「已完成」。
- **清理 / 恢复**：真实测试创作经真实窗口归档后删除记录；`briefs/creation_5b839447f3bf.md` 与两个测试 session 工作目录已清理；`studio.json` 已从迁移后备份原样恢复（SHA-256 再次为 `fadf483ec…`，4 Bot / 11 Skill / 3 平台 / 0 creation / 0 draft，无 `settings`，全部 Bot 回到迁移后的 ark / 261214 默认等级）。原始 v7 备份保留未改动；DSH 原会话日志按产品语义保留在会话历史中。证据日志解压为 `/tmp/cs-v090-brief-session.jsonl` 与 `/tmp/cs-v090-exec-session.jsonl`。

**总体结论（v0.9.0 候选包）**：**通过（真实窗口 + 真实模型候选包；仍为单个模型 / 单个推理等级样本）**。每 Bot 模型与推理等级能独立保存并真实进入该 Bot 的任务书与执行会话；未配置模型不传路由，Skill 页面与 A/B 弹窗已切换为 DSH 默认说明，界面无全局配置入口。**尚未验证**：其他提供商 / 其他模型 / 其他 effort 的真实调用；Bot 未配置模型时真实会话请求是否完全等同 DSH 默认（仅有确定性桥不传 `agentOptions` 的测试）；本轮未重跑真实 Skill 创作 / A/B；官方 tag 安装后冒烟待 PR 记录；窄屏、深色、英文未复验。**条件**：旧 v0.6 / v0.8 截图中的五入口导航仅作历史视觉基线，当前以 v09 截图为准。

## v0.8.0 增补验收（2026-12-18，候选包 / 真实 DSH 窗口）

> **范围**：v0.8.0 不改客户端、组件、样式或页面文案；受影响的是任务书内容与执行链路（任务书 Markdown、短执行 prompt、完成工具）、Skill 列表内容（新增四个始终可用的内置生成 Skill）与 Host 媒体工具。此页的 v0.6.1 17 张截图仍作为视觉基线保留；v0.8.0 只增补 1 张真实窗口截图，不伪称重拍其余页面。
>
> **证据索引**：[v08-manifest.json](screenshots/v08-manifest.json)（`version: 0.8.0`）登记 [v08-skills.png](screenshots/v08-skills.png)，2207×1557 PNG，由真实 DSH Desktop 窗口原始 2693×1557 CUA 截图裁掉 DSH 外部侧栏 `(486,0,2693,1557)` 后保存；已用 `read_image` 人工核对画面为雕龙阁 Skill 页。候选 tarball `.releases/_tmp/wujiaming88-dsh-creator-studio-0.8.0.tgz`，SHA-256 `18549bf2a0cec26de4b969298b57e08dc9794ee8db235f3058ad30e813226d11`。
>
> **真实窗口 / 真实模型**：完整记录与耗时见 [TESTING.md](TESTING.md) 第 2 节 v0.8.0。真实任务书会话保存成功并写入 briefs Markdown；执行首条消息 252 字符，真实读取任务书、加载 image-generation Skill 并调用 4 次 DSH 原生图像工具（3 成功、1 次下载 `fetch failed`，未自动重发付费请求）；完成工具成功写入 `completedAt`，回到雕龙阁记录显示「已完成」。

**总体结论**：**有条件通过（候选包真实窗口 / 真实模型冒烟；其余见未验证）。** Skill 页的四个内置生成 Skill、只读正文与 references 展示正常；任务书落盘与执行短 prompt、完成工具在真实会话中端到端跑通；暖纸与墨绿视觉、导航与弹窗基线未改。条件：视频 / 音频 / 3D 真实生成未执行，图像工具真实出现一次下载瞬时失败；只做单次样本与桌面浅色窗口。

**待改进 / 已知边界**：① 图像下载偶发 `fetch failed` 时工具返回 `MEDIA_DOWNLOAD_FAILED` 并保留空输出目录；本轮未实现自动重试，真实执行代理自行重试成功；② 视频 / 音频 / 3D 只完成 mock 传输层、静态约束校验与工具注册验证；③ 冒烟产生的 DSH 会话日志按产品语义保留在 DSH 会话历史中，但 Studio 测试创作已归档删除，测试 brief 与媒体产物目录已清理；④ 真实执行代理自行额外生成了 4 次付费图片、做了多轮 Python 检查，属于该次模型行为与费用，不是插件内置步骤。

**尚未验证**：视频、音频、3D 的真实 Ark API 调用 / 产物下载 / 费用；图片 / 音频的参考素材上传与视频首尾帧 / 音频分轨等真实服务端行为；4 个模型的错误码与配额限制真实验证；DSH 进程重启后的媒体产物读取；minimal preset 在 v0.8.0 的执行回退复跑；窄屏、深色、英文 UI。

**复验记录**：见 [TESTING.md](TESTING.md) v0.8.0 实测与 `v08-manifest.json`。本节的 v0.8.0 增补证据不修改 v0.6.1 的 17 张截图及其哈希。

## 总体结论

**有条件通过（仅候选包 / 真实 DSH 窗口 / 桌面浅色；v0.6.1 组件层复验）。** v0.6.0 的视觉与交互结论仍成立：创作页一屏只有一个主任务，待确认审阅与新创作 composer 互斥；暖纸与墨绿的衬线标题、220px 暖炭侧栏、浅纸主卡 / 弹窗、统一 10px 控件圆角与一个墨绿主按钮保持一致；Bot / Skill / 平台 / 配置分层清楚。

- **组件固化落地**：`src/client/ui-kit.tsx` 是通用控件的唯一实现源，`createUiKit(React)` 通过 `core.tsx` 的 `createCore(React)` 展开；`pages-create.tsx` / `pages-studio.tsx` 的原子按钮、icon 按钮、表单字段、输入框、分段切换、提示条、卡片、空态与确认弹窗均已迁移。`factory.tsx` 加载错误重试改用 `Button`、加载指示改用 `Spinner`。Skill 列表项 / 文件树 / 多选 checkbox、上传选择卡、A/B 结果卡与 shell 导航 / toast 保留为文档化的领域组合。
- **真实窗口回归结论**：五入口与全部 17 个状态从最终候选包重新拍摄并逐张看图确认；分段筛选（已归档）、任务书审阅、技能文件切换、A/B / 模型 / 平台 / Bot 弹窗、真实 ZIP 上传后的 Toast 与只读文件预览都仍正常，未见组件迁移引起的布局或交互回退。
- **自动化**：最终构建 `pnpm verify` 全绿；25 个测试文件 / 194 项测试，覆盖率 Statements 99.19% / Branches 92.43% / Functions 99.43% / Lines 99.59%，9 项 benchmark 全 PASS。新增 `client-ui-kit.test.tsx` 8 项与 `ui-kit-contract.test.ts` 3 项；详见 [TESTING.md](TESTING.md)。
- **没有做的事**：本轮 **0 次真实模型调用 / 无费用**。任务书 / 执行 / A/B 画面来自展示态 fixture；fixture 里的手写任务书、占位 session id 与附件引用不是本轮模型输出，也不是可点击打开真实会话的证明。

**本轮真实窗口实际操作过的动作**：打开并切换五个入口；打开 / 关闭新建 Bot、上传 Skill、A/B、选择模型弹窗，用 Esc 关闭；切换记录筛选「已归档」；点选 `references/source-card-template.md`；在真实 macOS 文件选择器中选取 `/tmp/cs-v05-upload-method.zip` 并实际上传，确认 Toast「Skill 已上传，校验通过并已可直接使用。」、新 `upload-method v1 stable` 出现并被选中、只读树显示 `SKILL.md` 与 `references/checklist.md`；打开编辑平台弹窗并捕捉其布局，再 Esc 关闭。

**仅由 jsdom / 组件测试覆盖、未在本轮真实窗口重新触发的状态**：`Notice` / `InlineError` / `InlineLoading` / `EmptyState`（clean seed 未出现这些状态）、`Button` 的 loading 过程、`ConfirmDialog` 与 danger 操作、shell 加载错误的重试按钮、kbd Tab 焦点圈定与 `prefers-reduced-motion`。它们由 `test/client-ui-kit.test.tsx`、既有 client 测试与 `design-contract` 守护，不计入真实窗口已通过项。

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

fixture 仅用于展示态的视觉验收，**不是本轮真实模型结果**；在真实会话中点击这些占位 session id 不会打开有效会话。v0.6.1 没改数据模型，这些均为 `StudioData.version = 7`。每换一个 fixture 都经 `plugin_manager remove_bundle` → 写 `studio.json` → `install_bundle` 重新加载，因为 Host 的 `StudioEngine` 在启用时把状态读入内存，直接改文件后点 UI 刷新不会重读。验收结束恢复 clean seed。

### 证据缺陷更正（重要）

**v0.5.0 tag 的 `v05-create.png` 不是创作页**：它实际是一张 DSH 对话截图，含与本次验收无关的私人文字，且出现在当时被当成交付证据的截图目录。v0.5 的 `design-contract` 只检查文件名、PNG 头、尺寸与 >100 KB，因此错误内容没有被拦住。这是验收流程的失败，不是单纯排版问题；在此明确记录，不把它继续当历史通过证据。

v0.6.1 的处理：

1. 当前分支的 `docs/screenshots/` 已删除全部 `v05-*`，只保留 17 张重拍的 `v06-*` 与 manifest；旧 v0.5.0 tag 与已发布 tarball 不可改写，本记录保留审计事实。
2. 每张 v0.6.1 截图来自真实 DSH 窗口的当前插件区域，逐张 `read_image` 人工核对页面归属、对象和状态，再写 `reviewed: true`、`contentReview`、状态与 fixture 来源。
3. `test/design-contract.test.ts` 要求 manifest 版本 0.6.1、文件顺序与 17 项严格一致、逐项 `reviewed` / 宽高 / 人工复核摘要、重算 SHA-256 与文件一致，并拒绝目录里出现未登记或旧版本 PNG。
4. 内容语义仍由人工复核负责：哈希只能证明「复核后的文件没有被替换」，不能证明「拍的是对的页面」。因此本轮先用看图确认内容，再生成 manifest 哈希；后续任何截图替换都必须重跑这些步骤。

## 待改进

不阻断 v0.6.1 发布，但应在后续版本继续处理：

1. **Bot 编辑器 Skill 选择器仍较长**：新建 Bot 弹窗首屏只露出前两行 Skill 卡，其余要滚动 body 才能看到。v0.6 已去掉嵌套滚动、固定 footer 不盖内容，但若 Skill 数继续增加，可考虑默认折叠已选项 / 搜索；本轮未擅自加交互。
2. **占位会话与真实内容边界**：截图 2–6 的 fixture 有展示用占位 session id 和手写任务书；它们适合检验视觉层级，不适合证明「回到原生会话」「模型输出质量」。不能拿这些图声称 v0.6.1 已真实验证生成 / 执行 / A/B。
3. **原生选择框外观**：Bot / 平台 / 模型弹窗中的 `<select>` 保留系统箭头（在浅纸控件里可读、对比度正常），没有自绘复杂 dropdown；若后续要统一微交互，可替换，但属于打磨项。
4. **高密度数据**：平台全文显示在 3 条 seed 上下文下舒适；很长的上下文会让卡片更高。当前选择保留完整内容，后续可评估折行 / 展开，不应无声截成三行。
5. **系统大字号 / 页面缩放**：弹窗固定 footer + body 滚动在 100% 桌面缩放通过；系统字号放大或 200% 缩放下 footer 会挤压阅读区，未实测，后续需要评估。
6. **主题只有浅色**：固定暖纸 / 墨绿是产品选择；深色模式未实现，不应把它当作通过项。
7. **样式历史层仍保留**：v0.6.1 新增 UI kit 与适配胶水，但 `styles.ts` 的 v0.3–v0.5 规则仍作为历史覆盖层存在；组件迁移降低了新增页面再拼原子类的风险，却没有完成整份旧 CSS 清理，后续做视觉改动时仍需核对选择器优先级。

## 尚未验证

- **真实模型链路（本轮 0 调用，无费用）**：生成任务书、任务书工具回写、用户点「开始创作」后的真实执行会话、真实「让 Agent 修改」、真实 Skill 作者化 / 发布 / 回滚、真实 A/B 与 DSH 评审、真实附件由模型读取，都未在 v0.6.1 重新执行；它们由 v0.5 的自动化 / 当轮记录覆盖，v0.6.1 只做组件固化，不改模型链路或界面文案。不能把 v0.6.1 验收表述为端到端模型回归通过。
- **点击 fixture 的会话入口**：未在 v0.6.1 测试占位会话，因为不是可打开的真实会话；未修改 / 取消 / 删除真实记录来检验生命周期写路径（由自动化与 v0.5 覆盖）。
- **窄屏真机**：1120 / 860 / 620 的响应式 CSS 已实现，但本轮只在 DSH Desktop 1512×874 窗口截图；未用手机 / 窄窗 / 触屏手测，不能声称像素级通过。
- **深色、英文、Windows / Linux、其他 DSH 版本**：未测。
- **读屏与完整键盘流程**：使用 `core.Modal` 焦点圈定与语义化控件，做了代码 / jsdom 级回归；本轮未做 VoiceOver 全流程走查。
- **上传的文件夹路线与错误态**：本轮真实走了 ZIP 成功路径并看到成功 toast；未在 v0.6.1 重新走「选择文件夹」成功、超大 ZIP / 重复更新 / 校验失败提示等分支（自动化与 v0.5 有覆盖，但不能代替真实窗口结论）。
- **性能 / p95**：自动化 bench 有门槛；真实大型工作区（大量 Bot / Skill / 记录）的滚动与长列表未做压力验收。
- **正式 main tag 的最终安装**：本文件记录的是候选 tarball 的真实验收；PR 合并后按 tag 安装的最终冒烟另见 PR 评论，不能把候选验收说成 tag 安装已完成。

## 复验记录

> v0.6.0 02:11–02:27 的完整页面验收记录见 git history；以下为 v0.6.1 组件固化后的实际重验记录。最终 main tag 安装冒烟不预写，完成后记入 PR 证据评论。

| 时间（Asia/Shanghai） | 对象 / 方式 | 结果 |
| --- | --- | --- |
| 2026-12-18 08:44–08:45 | 完成 `ui-kit.tsx` / `core.tsx` 与页面 / shell 迁移、组件与契约测试、文档；`pnpm verify` 全绿（25 test files / 194 tests；覆盖率 Statements 99.19% / Branches 92.43% / Functions 99.43% / Lines 99.59%；9 项 bench PASS）；`pnpm pack` 生成候选 `.releases/_tmp/v061-final/wujiaming88-dsh-creator-studio-0.6.1.tgz`（SHA-256 `8843fc48e51063ad75f6460789182310b2ddf71023736c58dab0be9ffb209288`）；`install_bundle` 返回 `version: 0.6.1` / `application: applied` | 通过；`dist/index.js` 140,493 B、`dist/client.js` 407,279 B |
| 2026-12-18 08:46–09:03 | 在真实 DSH Desktop 窗口按候选包重拍 17 张（clean seed、draft、showcase、brief、execution、实际上传 ZIP 后、五入口与弹窗）；切换筛选、文件树、弹窗与 ZIP 真实上传重做 | 通过；逐张 `read_image` 人工复核，17 张 `v06-*` PNG 全部替换为候选截图；manifest `version: 0.6.1` 与哈希重算 |
| 2026-12-18 09:06 | 补齐 COMPONENTS / DESIGN / AGENTS / README / IMPLEMENTATION / TESTING / UI-ACCEPTANCE 后再次 `pnpm verify`；`pnpm design:check` 通过；核对 `dist/client.js` SHA-256 `6df70d6f5c83f30bb8fa4e22368e688fd7ea498a2f7e6aeefcc08589d790c37c` 与候选 tarball 内文件一致 | 通过；最终源码 / dist / 候选包一致 |
| 2026-12-18 | 验收结束恢复 `/tmp/cs-v06-base.json`（4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型保留 `ark/deepseek-v4-1-flash-261214`）；PR 合入后在 `origin/main` HEAD 打 annotated `v0.6.1`、`pnpm release:pack v0.6.1`、移除候选包并从 tag tarball 安装，真实窗口冒烟五入口与一个新组件交互 | 结果以最终 PR 证据评论为准；本文件不预写尚未完成的 tag 安装 |

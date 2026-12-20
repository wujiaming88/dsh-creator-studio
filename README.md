# 雕龙阁 · Creator Studio

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，是面向一人内容工作室的 **DSH 原生会话创作入口**：把领域 Bot、可复用 Skill、**平台**规则、任务书确认、执行会话与创作生命周期放在同一个轻量工作台里。它不自建 Agent loop，不保存稿件，也不做审稿 / 导出 / 素材库。

适配 DSH `0.3.0-rc.2+` · 数据结构 v9 · v0.10.0。

v0.5.0 把「生成任务书」扩成覆盖创作全生命周期的入口：附件随任务书与执行会话复用，平台与配置拆开，Skill 支持上传，创作记录可保存草稿、标记完成、重新打开、归档、恢复、复用与删除。v0.6.0 不改功能与数据模型，而是响应用户对创作页「布局太乱、一点美感没有」的反馈做 **UX/UI 全局改版**：暖纸与墨绿设计系统、衬线标题、浅纸卡与浅色弹窗、统一控件几何；创作页把待确认任务书与新创作 composer 做成互斥视图，一屏只做一个主任务；`Bot` / `平台` 控件标签重新可见；Bot / 平台卡改为两列可读纸卡，Skill 详情与记录区重新分层。审计与取舍见 [UX / UI 全局审计](docs/UX-REVIEW.md)。v0.6.1 不改功能、数据或视觉基线，把 v0.6 的按钮、表单、分段切换、提示、空态、卡片与弹窗固化为共享 **UI kit**，供后续页面直接复用；组件 API 与扩展规范见 [组件与控件复用规范](docs/COMPONENTS.md)。v0.6.2 不改界面、数据或动作，只优化任务书生成的 Host prompt：围绕一个核心判断组织可执行的任务书，按任务复杂度合并章节、一般约 800–1600 个中文字；正文不重复标题、不照抄 Skill 或平台规则，修改时只改相关部分并重新保存。v0.7.0 仍不改界面、数据或动作，只把 Bot 绑定的 stable Skill 在任务书 / 执行会话启动时挂载为 DSH 原生 project Skills：stable 文件夹写入该会话 cwd 的 `.dsh/skills/<slug>/`，由 DSH 原生 catalog 与 `skill` 工具按需加载完整内容，首条消息只列绑定名称与加载要求；所选 preset 不带原生 Skill 插件或挂载失败时回退到原来的 stable 全文注入。不做使用回执或硬门禁。v0.7.1 仅补全真实执行、真实 DSH 进程重启恢复与 `minimal` preset 回退的验证记录，不改运行时行为、界面、数据或操作方式。

v0.8.0 把任务书从「长 prompt」变成可读的 Markdown 文件：确认后的任务书写入数据目录 `briefs/<creationId>.md`，执行会话首条消息只给绝对路径、要求完整读完并直接执行；新增 `creator_studio_execution_complete` 让执行 Agent 在全部交付物完成并自检后标记完成。新增四个内置生成 Skill（`image-generation` / `video-generation` / `audio-generation` / `3d-generation`）作为基础能力始终进入任务书与执行会话：Skill 只负责方法、提示词与验收，真正调用模型由 DSH 原生 Host 工具 `creator_studio_image_generate` / `creator_studio_video_generate` / `creator_studio_audio_generate` / `creator_studio_3d_generate` 完成。工具从 **DSH 模型目录**解析已配置的 Ark 生成模型（Seedream 5.5、Seedance 2.5 flash、Seed-Audio 1.5、Seed3D 2.0），经 **DSH 凭据服务**取 `ARK_API_KEY`，把产物下载到当前会话工作目录；不搬运独立 Python CLI，也不让模型读取密钥。已有 v7 数据会在加载时补齐四个内置 Skill，不丢失原有 Bot / Skill / 平台 / 记录。界面与数据模型不变。

v0.9.0 把模型与推理等级配置收进**每个 Bot**：Bot 编辑弹窗可选模型服务、模型与推理等级，该 Bot 的**任务书会话**和**执行会话**都使用这套配置；不配置模型时跟随 DSH 的默认模型与默认推理等级。全局「配置」页与 `settings.textModel` 移除；Skill 创作、迭代与 A/B 评审统一使用 DSH 默认模型。已有 v7 数据首次加载时一次性升级为 v8：旧的全局文本模型复制到每个 Bot 的 `model`，随后移除 `settings` 并写回；原始 Bot / Skill / 平台 / 记录保留，旧数据无模型时 Bot 跟随 DSH 默认。v8 结构、迁移与真实推理等级验证见 [实现说明](docs/IMPLEMENTATION.md) 与 [测试说明](docs/TESTING.md)。

v0.9.1 修复 v0.9.0 在真实 DSH 会话中暴露的默认模型解析问题：DSH 创建 Agent 时必须收到显式的 provider / model。Bot 未配置模型以及 Skill 创作、迭代与 A/B 现在会在启动时读取 DSH 当前的 `agentDefaultModel` 选择（provider、model 与可选 reasoningEffort）并传入；Bot 显式配置仍按自己的 route 传入。界面、数据结构 v8 与 v7→v8 迁移不变；真实验证记录见 [测试说明](docs/TESTING.md) 与 [UI 验收记录](docs/UI-ACCEPTANCE.md)。

v0.9.2 修复 DSH 插件详情页的「插件声明的详细介绍文件无效」：`locale/en.json` 与 `locale/zh.json` 的 `meta.detail` 现在都指向真实存在并随包发布的单图详情文档（`docs/DETAIL.md` / `docs/DETAIL.zh.md`）与自包含预览 `docs/preview.svg`，并新增防回归契约测试。功能、界面与数据 v8 不变。

v0.10.0 新增 **主 Bot 总控**：侧栏第一项进入主 Bot，独立持久 DSH 原生会话通过 Host 工具派发内容任务与 Skill 工作，卡片只由用户点击批准，摘要绑定防止旧稿误执行；新增本地记忆账本 `memory.json`（`{version: 1, entries}`）、可见的候选确认 / 启停 / 编辑 / 替代 / 导入导出，以及 running / waiting 任务重载后标记 interrupted 的恢复语义。数据升级为 v9：v8 首次加载一次性升级，保留 Bot / Skill / 平台 / 记录并补齐 `mainBot / jobs / approvals / memories` 运行字段；v7 及更早不再迁移。完整设计、状态机、动作表、工具与边界见 [主 Bot 方案](docs/MAIN-BOT.md)。

![雕龙阁：v0.9.0 创作页](docs/screenshots/v09-create.png)

![雕龙阁：Bot 卡片显示模型服务与推理等级摘要](docs/screenshots/v09-roles.png)

## 主要能力

- **主 Bot 总控**：独立持久 DSH 原生会话（不占领域 Bot 列表），理解用户目标后调用 Host 工具派发任务书、执行、Skill 新建 / 迭代 / A-B 与发布申请；也能搜索和记录长期记忆。主 Bot 没有批准、执行或发布工具，所有确认都来自主 Bot 页面卡片。
- **内容任务闭环**：主 Bot 建任务书工作会话 → 子会话保存任务书 → 页面出现确认卡 → 用户批准后启动现有执行会话 → 执行完成工具回写；拒绝只处理该卡并保留任务书可改，旧卡摘要失配自动 superseded。
- **Skill 主对话入口**：新建 / 迭代在真实 DSH 作者会话完成并只写草稿；主 Bot 可发起 A-B 对比（不写回）；`main.request.publish` 只创建发布确认卡，用户批准后发布；任何 Skill 改动使旧发布卡失效。
- **本地记忆可见可管理**：`preference / decision / fact` 三种类型，`candidate → active`、置顶、暂停、替代历史、来源与来源会话/任务 id；候选永不召回，只取 active + enabled + 未替代，并按 global / project / bot / skill 作用域过滤。用户明确的“记住”才可由主 Bot 写 active，其余只进候选；已确认执行 / 发布由 Host 自动记决策记忆。
- **任务恢复**：插件重载把 running / waiting 任务标为 interrupted，不自动重试；awaiting_confirmation 与 completed 保留，确认卡摘要仍有效。

- **全生命周期创作**：写想法、选 Bot 与平台、添加附件；可显式「保存草稿」并稍后继续。生成任务书后进入待确认，用户可以直接改标题 / 正文或点「让 Agent 修改」；只有点「开始创作」才启动执行会话。执行会话启动后记录进入「进行中」，可在创作记录中标记「已完成」、重新打开继续，或归档 / 恢复 / 复用为新创作。归档后的记录可删除入口，但雕龙阁不删除 DSH 原会话。
- **任务书落盘与完成工具**：确认后的任务书是 `<数据目录>/briefs/<creationId>.md` 的完整 Markdown；执行 prompt 只给路径并简要要求读完即执行。执行 Agent 在全部交付物完成并自检后调用 `creator_studio_execution_complete`，Host 按调用会话找到创作并幂等写入 `completedAt`；提前调用或非执行会话会被拒绝。
- **四个内置生成 Skill**：图像、视频、音频（语音）与 3D 生成随数据种子并提供给已有 v7 数据；在任务书 prompt 中只点名 Skill，不展开模型 ID / API 字段 / 长提示词模板。四个 DSH 原生媒体工具从 DSH 模型目录解析模型、从 DSH 凭据服务取 Ark Key；图片 / 音频同步调用，视频 / 3D 通过官方异步任务 `create → wait / get` 并自动下载产物到 `outputs/<kind>/`。Skill 方法参考用户提供的 Seedream / Seedance 写法与火山方舟官方文档，按 DSH 工具模型改写。
- **附件随任务书与执行会话复用**：每次创作最多 8 个附件、单文件上限 20 MB。PNG / JPEG / WebP / GIF 使用 DSH 原生图片附件块，其他文件使用 DSH 文件附件块（模型按只读路径读取）；同一组 DSH 引用同时进入任务书会话与执行会话的首条消息。Studio 只保存名称、大小与引用元数据，不把二进制写进 `studio.json`，也不复制一份附件库。
- **Bot 是协作助手**：每个 Bot 有领域简介、领域设定（instructions）、要用的 Skill、DSH Agent preset、模型服务、模型与推理等级。编辑 / 新建 Bot 时，Skill 选择器展示每条方法的说明、分类、`vN stable`、文件数与 `草稿待发布`；模型服务列出 DSH 模型目录中的提供商，模型与推理等级来自 DSH 目录（可留空跟随 DSH 默认）。Bot 卡片显示 `模型 · 服务`（有显式推理等级时追加 `· 等级`），或将「跟随 DSH 默认模型」；配置都在编辑弹窗内完成，Bot 可增删改。
- **Agent Skills 标准文件夹**：每个 Skill 都必须符合 [agentskills.io 标准](https://agentskills.io/specification)：根目录 `SKILL.md`（YAML frontmatter 的 `name` / `description` + Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等 UTF-8 文本资源。Host 校验 slug 与 frontmatter `name` 一致、必填字段、标准外字段、路径安全与大小限制。
- **Skill 双通道**：新建 / 迭代仍可启动原生 DSH 会话，由 `creator_studio_skill_save` 保存草稿；也可以在 Skill 页点「上传 Skill」，选择 ZIP 或文件夹（根目录含 `SKILL.md`，或单一顶层文件夹）。校验通过后新 Skill 直接是 stable v1 并用；同名 slug 上传直接追加新的 stable 版本。UI 始终只读展示整个 Skill 文件夹，不提供名称 / 正文字段编辑表单。
- **平台**：**平台**页维护小红书图文 / X thread / B 站视频策划等平台规则的自然语言上下文。平台与 Agent Preset 目录随运行时读取，不写入 `studio.json`。全局「配置」页已移除，凭据继续由 DSH 管理，不在雕龙阁保存。
- **本地优先**：状态以 v9 `studio.json` 保存在本机，记忆在独立 `memory.json`；原生会话工作目录在数据目录的 `sessions/` 下。v8 数据首次加载时一次性升级为 v9（保留 Bot / Skill / 平台 / 记录并补齐主 Bot 运行字段）；v7 及更早或结构损坏仍拒绝，升级前先备份。

## 快速开始

### 环境

- Node.js ≥ 22
- pnpm 10
- DSH Desktop `0.3.0-rc.2`，并已启用可用的 DSH 模型与 `attachments` 服务（附件上传 / 引用需要）；每个 Bot 可指定模型与推理等级，未指定则跟随 DSH 默认模型
- 生成媒体还需要在 DSH 模型设置 / Ark 提供商中配置 `doubao-seedream-5-5-*`、`doubao-seedance-2-5-flash-*`、`doubao-seed-audio-1-5-*`、`doubao-seed3d-2-0-*`，并配置 `ARK_API_KEY` 凭据；缺少时媒体工具会明确报错，不会改用环境里来路不明的密钥或自行发请求

### 安装

通过 DSH 的 Plugin Manager 安装。日常与最终安装使用最新 `main` tag 的打包 tarball，不安装开发工作区源码。

```bash
git fetch origin --tags --prune
tag=$(git describe --tags --abbrev=0 origin/main)
pnpm release:pack "$tag"
```

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。刷新 DSH 后从侧栏 **雕龙阁** 进入；第一次打开当前版本会 seed 一个全新的 v9 数据目录。若本机是 v8 数据，首次加载会自动升级为 v9 并写回；若是 v7 或更旧数据，请先按 [开发流程](docs/DEVELOPMENT.md) 备份旧数据，当前版本不会迁移它。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage + design contract、bench。页面 / 样式改动还须按 [DESIGN.md](DESIGN.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 做真实 DSH 窗口验收；`pnpm design:check` 校验设计契约与截图证据。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

**页面完成门禁**：功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录，三者缺一不算完成。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — 用户、核心对象、工作方式、明确不做
- [使用指南](docs/USAGE.md) — 草稿与附件、创作全生命周期、Bot 模型与推理等级、Skill 上传 / Agent 迭代、平台
- [主 Bot 方案](docs/MAIN-BOT.md) — 主 Bot 总控、确认卡摘要、三阶段闭环、记忆状态机与恢复语义
- [实现说明](docs/IMPLEMENTATION.md) — v9 数据与 v8 升级、动作表、全局工具、DSH 原生媒体工具、原生会话与 HTTP API
- [测试说明](docs/TESTING.md) — 自动化覆盖、性能基准与真实窗口验收范围
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [组件与控件复用规范](docs/COMPONENTS.md) — v0.6.1 UI kit 的组件 API、变体、可访问性约定、上下文修饰类与扩展检查清单
- [UX / UI 全局审计](docs/UX-REVIEW.md) — v0.5 的问题分级、改版原则、取舍与证据缺陷说明
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)

## 已知边界

- 真实任务书、执行与 Skill 作者化都需要 DSH 中至少有一个可用模型；任务书与执行使用当前 Bot 的模型与推理等级（或 DSH 默认），Skill 创作 / 迭代与 A/B 使用 DSH 默认模型。调用会产生模型费用，耗时 / 用量以当次会话为准。失败会显式报错，不静默回退到本地模板或一次性 LLM。
- 附件必须由 DSH 原生 `attachments` 服务保存与准入；服务不可用时返回 `ATTACHMENTS_UNAVAILABLE`，不会绕过 DSH 写另一套附件存储。图片是否被模型实际理解取决于当前文本模型的多模态能力；其他文件由模型按需使用工具读取只读路径。
- 媒体生成会产生 Ark 模型费用，真实图片 / 视频 / 音频 / 3D 质量与耗时取决于账号已开通的模型与上游服务；四个工具都有 mock 传输层自动化验证，v0.8.0 另外用真实 DSH 会话验证了 Seedream 5.5 图片生成（3 次成功 / 1 次下载瞬时失败后由执行代理重试），视频 / 音频 / 3D 的真实调用尚未执行，范围记录在 [测试说明](docs/TESTING.md)。生成的产物保存在对应 DSH 会话工作目录的 `outputs/` 下，雕龙阁不新建媒体库，也不替用户自动发布。
- Skill 上传只接受 UTF-8 文本文件夹（最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符）；ZIP 客户端限制 3 MB / 40 条目 / 单条 512 KB / 解压总量 2 MB；不执行 `scripts/`，不保存二进制资源。
- 雕龙阁的生命周期是**任务入口与状态记录**，不是内容库：不保存最终稿件、不做审稿 / 最终确认 / 导出；媒体生成文件只保存在 DSH 会话工作目录，不进入 `studio.json`。删除创作记录不删除 DSH 会话、附件或已生成文件。
- 只支持 DSH 作为执行环境；Claude Code / Codex 等跨执行环境适配、任意工具白名单、自动发布、定时任务、多人审批与成本账本未实现。
- 当前数据结构为 v9，仅提供 v8→v9 的一次性自动升级；不迁移 v7 及更早版本。主题固定浅色，UI 为简体中文。真实 Agent 会话可能较慢，耗时不构成 SLA。

完整限制见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标：MIT，见 [LICENSE](LICENSE)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

# Creator Studio 自媒体工作台

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：面向一人内容工作室的「选题 → 渠道发布包」生产台。内容项目聚合母稿、渠道稿、**渠道绑定素材**、审稿与人工确认；确认后导出完整发布包（各渠道 TXT、素材原件、发布清单与 JSON 校验记录）。素材库、岗位、Skill、创作流和模型是支撑生产的可复用资产。产品定位、原则与后续范围见 [docs/PRODUCT.md](docs/PRODUCT.md)。

当前版本：**v0.1.1 · 数据结构 v4 · Retool 暖炭与骨白 UI**。适配 DSH `0.3.0-rc.2`，仓库自带构建产物 `dist/`。**2026-12-17：工作流始终在当前 DSH 中运行；执行环境与 Agent 绑定在岗位上，DSH 按岗位配置驱动执行。当前只接入 DSH Agent Presets；本地 / 远端 Claude Code、Codex 留作后续适配器。** 本地模板已移除，文本生成只走 DSH 模型。工作台仍在设计打磨阶段，只接受最新 v4 结构，不迁移旧数据。

![Creator Studio 生产看板：四格指标、五列阶段、最近导出与动态](docs/screenshots/acceptance-execution-workbench.png)

> **先读这一段：** 初稿写作统一使用你在「模型与渠道」选择的 **DSH 已配置的文本模型**。文本生成通过 DSH 的一次性 `llm.stream` 调用完成，不建立 DSH Agent Session、不调用工具，也不写 DSH Session 日志。**本地模板选项已移除**：未选择文本模型或没有 DSH bridge 时会直接提示配置，不会调用离线替代路径；种子示例仍可查看与导出，并标为「示例内容」。**执行环境与 Agent 绑定在岗位（`RoleProfile.execution`）上**：工作流节点只引用岗位，工作流始终在 DSH 中运行，DSH 按岗位绑定的目标环境和 Agent 调度。当前只开放 DSH，Agent 列表实时读取 `ctx.get('agentPresets')` 的 DSH Agent Presets；本轮落地配置、保存、快照和只读继承，逐节点的实际 Agent 调度尚未接入。Skill 库自带四个可直接调用的**火山方舟媒体 Skills**：Seedream（图像）、Seedance（视频）、Seed Audio（音频）与 Seed3D（3D）。从 Skill 页或素材库选中后点「生成素材」，Host 按火山方舟官方 REST 文档发起真实调用，结果保存到本地媒体库；视频与 3D 异步任务可刷新状态。文本与媒体调用都由 DSH 凭据服务按引用名解析密钥，插件不读取、不返回、不保存密钥值。DSH 文本生成会读取创作流自动阶段、岗位指令、绑定 Skill 的 stable 内容与渠道规则；调用失败会直接显示。规则审稿始终是本地确定性检查，不是模型质量评分。Skill 页的「本地预览」只统计字符与以 `-` 开头的列表项，**不是**真实 Skill 执行，也不触发模型；渠道规则只读。媒体调用会按你的操作把提示词或参考图 URL 发送到已配置的火山方舟端点，可能产生第三方费用。

## 功能

### 内容生产闭环

- **总览（生产看板）**：四格可点指标（待处理 / 待导出 / 已导出 / 素材）+ 五列阶段看板（待生成 / 待修改 / 待确认 / 已确认 / 已导出）；最近导出可直接下载完整发布包 ZIP（旧版导出只显示 JSON 标记）；下方是最近动态。指标、列与卡片都是入口，空状态给出下一步按钮。
- **内容库**：搜索（标题 / 简报 / 角度）、状态筛选、**渠道筛选**、**列表 / 看板视图切换**；看板与总览共用项目阶段卡片；空结果可一键清除搜索、状态与渠道筛选。
- **新建选题**：填写标题、简报、核心角度，选择创作流与一个或多个渠道；创建后立即生成母稿与渠道初稿。生成失败时保留已创建的选题，弹窗不丢输入、不重复创建，可稍后「打开选题」重试。
- **内容详情**：五段进度；母稿、来源卡、渠道 tab 与渠道稿；每个渠道下有**渠道素材托盘**（添加 / 移除，首个图像标为「首图」）；规则审稿（硬问题 / 提醒与分数）；编辑母稿、编辑渠道稿、重新审稿、确认、退回修改、导出与下载。母稿、渠道稿或素材绑定变化后重新审稿，并清除旧确认与旧导出引用。
- **素材库**：侧栏一级入口。卡片网格预览图像、视频、音频、3D；按类型分段筛选（全部 / 图像 / 视频 / 音频 / 3D）、「只看已使用」开关；显示模型、规格、生成时间、使用位置（项目 / 渠道 chips，点击打开项目）与下载；「用于项目」弹窗选择项目与渠道后挂载；「生成素材」选择已有媒体 Skill 直接调用生成弹窗；空态可去生成第一份素材。
- **过期与单渠道重生成**：编辑母稿会把全部渠道稿标记为「需更新」，并产生 `stale_variant` 硬问题阻塞确认。详情页可以「定位过期渠道」，再对当前渠道点「重新生成」；DSH 模型只替换选中的渠道稿，其他过期渠道仍需逐个重生成，全部清零后才能确认。
- **人工闸门**：只有 0 个硬问题且处于「待确认」的内容才能确认；确认绑定当前版本。任何后续修改都会使确认失效；审稿操作本身不把已确认 / 已导出内容降级。
- **导出（完整发布包）**：仅允许导出「已确认」的内容。Host 按渠道顺序校验并复制绑定素材原件到 `exports/`，写入 `ExportRecord.mediaFiles`；主下载是完整发布包 ZIP（各渠道 UTF-8 TXT、发布清单、已绑定素材原件、JSON 校验记录）以及逐个 TXT / 素材链接。渠道 TXT 保留 `【标题】` + `【正文（含话题标签）】` 并自动补齐标签但不重复；发布清单在每个渠道下列出素材文件与类型。JSON 仍只用于版本校验 / 归档。导出后项目变为「已导出」，不能直接重复导出；修改内容或素材绑定后需重新审稿、必要时重生成过期渠道并重新确认。不会自动发布到平台，也不会上传未绑定到该渠道的素材。
- **状态**：待生成、待确认、待修改、已确认、已导出；空、加载、失败（可重试）状态都有对应界面。

### 创作流配置

- 三个内置流程：**一篇母稿 · 多渠道**、**深度图文**、**快讯快评**。
- 六个阶段固定：调研 / 母稿 / 渠道改写 / 审稿 / 人工确认 / 导出，不能增删。
- 可编辑流程名称、每个步骤的标题、绑定岗位（前四步）与指令；前四个自动阶段可调序，人工确认 / 导出固定在后。
- 保存（`workflow.save`）递增 revision 并记录动态。项目生成时复制一份 `workflowSnapshot`，后续改流程不会追溯改写旧项目或已导出记录。
- 最近运行记录显示流程、版本、模型与状态；它仍由项目状态派生，不是后台任务调度器。工作流本身始终在 DSH 中执行，不提供流程级环境切换。

### 岗位与 Skill

- **岗位**：查看、新建与编辑职责、标签、说明、工作指令、绑定 Skill、工具白名单、颜色与首字母；每个岗位还绑定**目标执行环境**与 **Agent**（`execution: { environmentId, agentId }`）。当前只允许 DSH 环境；Agent 读自 DSH Agent Presets，`agentId: null` 表示跟随环境默认 Agent。DSH 模型会把步骤绑定岗位的指令与绑定 Skill 的 stable 文本加入提示词。每次保存 revision + 1；不能删除岗位。
- **Skill**：草稿与 stable 稳定版分离；保存草稿不影响 stable；发布生成新版本并追加 `stableHistory`；可以回滚到上一稳定版本；版本历史只追加。当前 UI 不允许新建或删除 Skill。
- **本地预览**：只统计当前编辑内容的字符数和以 `-` 开头的列表项，并返回 trace，`mode: 'local_preview'`；不是可读性评估、真实 Skill 执行或 DSH 模型调试。预览可选读取编辑区尚未保存的 `content`，但绝不写入 Skill，也不调用模型。

### 模型与渠道

- **文本模型**：文本生成只走 DSH 文本模型路径；顶栏显示 `DSH 模型`，模型页的「文本模型」区只有一张 DSH 模型卡，显示当前模型或「尚未选择模型」，不再提供本地模板选项。种子示例标为「示例内容」；重新生成会走当前 DSH 模型。
- **工作流执行环境**：模型页顶部说明工作流始终在当前 DSH 中运行，并显示当前可绑定的目标执行环境与 Agent 目录。本轮只有已连接的 DSH 环境；列出真实 DSH Agent Presets（如 `standard` / `chat` / `ptc` / `minimal` / `cordis`），标注默认与不可用项。本地 / 远端 Claude Code、Codex 仅保留适配器边界，本版不可选择、不可调用。
- **文本模型配置**：在「模型与渠道」打开 DSH 文本模型弹窗，实时调用 `model.catalog` 读取 DSH 的 provider → model 目录并选择；保存 `model.text.save` 会记录当前模型。目录不可用 / 为空 / 读取失败时显示对应状态与禁用主按钮，不会假装有模型。模型选择只保存 `provider / model / label`；不读取、不返回、不保存密钥。
- **生成前置条件**：未选择文本模型时 `project.generate` / `project.regenerateVariant` 报 `MODEL_NOT_CONFIGURED`；已选模型但 DSH bridge 不可用时报 `MODEL_UNAVAILABLE`；失败不写回项目，也不静默回退。`settings.save` 引擎切换动作已移除。
- **媒体 Skills 与真实生成**：初始 Skill 库追加 4 个媒体 Skills——「图像生成 · Seedream 5.5」「视频生成 · Seedance 2.5 Flash」「音频生成 · Seed Audio 1.5」「3D 生成 · Seed3D 2.0」，均标「初始媒体」、stable v1，带官方文档链接与默认提示词。选中后点「生成媒体」：图像（Seedream，2K / PNG / 无水印）与音频（Seed Audio，WAV）同步返回并立即下载；视频（Seedance，720p / 16:9 / 5 秒 / MP4）与 3D（Seed3D，medium 细分 / OBJ 打包 ZIP，需要公网参考图 URL）创建异步任务，弹窗内显示「正在生成」，自动轮询或点「刷新状态」直到完成 / 失败。成功产物保存 `<root>/media/`，弹窗支持预览、历史记录与下载；活动流记为媒体动态。默认 4 个 Ark 模型档案与 Skills 一一对应，凭据引用 `ARK_API_KEY`。
- **媒体模型档案**：可新建 / 编辑图片、视频、音频、3D 模型档案（名称、服务、模型 ID、端点、能力、凭据引用与备注），保存为 revision。有非空模型 ID 即显示「已配置」；一个媒体 Skill 按其能力选择第一个模型 ID 非空的档案。初始四个真实模型档案可编辑但不被其他同模型档案覆盖；没有配置档案 / 凭据时显示明确错误。端点与凭据引用由档案决定，调用参数仍按初始 Skill 的官方契约固定（未开放任意请求体编辑）。
- **渠道规则**：展示三个内置渠道的标题 / 正文 / 标签限制与规则，只读；规则由 `ChannelPack` 提供并随 JSON 校验记录写出。

### DSH 集成

- Host 入口注册 `webServer` 前缀路由 `/creator-studio/api`，`kind: 'prefix'`、`auth: 'required'`。
- Host 通过可选的 `ctx.get('llm')` 与 `ctx.get('modelController')` 建立桥：目录优先 `modelController.catalog()`，降级 `llm.listProviders()` / `llm.listModels()`；生成调用 `llm.stream`。没有 `llm.stream` 时 bridge 为 `null`，文本生成报 `MODEL_UNAVAILABLE`；本地模板回退路径已移除。
- Host 通过可选的 `ctx.get('agentPresets')` 读取 DSH Agent Presets 目录（`list()` 与可选 `resolve()`）并随 `snapshot.executionCatalog` 返回；目录未连接、读取失败或为空时，DSH 环境照常展示但标为不可用。该运行态目录不写入 `studio.json`。本轮不创建 Agent Session、不实际驱动 Agent 执行。
- Client bundle 通过 `slots.inject('main', ...)` 注册主页面 `creator-studio`，通过 `slots.inject('sidebar.panellist', ...)` 注册侧栏入口「自媒体工作台」。
- 插件元数据、英 / 中描述与图标在 `locale/`、`icon.svg`；`docs/preview.svg` 仍作为插件详情的示意图。
- 固定浅色 Retool 主题：样式只在 `src/client/styles.ts` 的 `.cs-shell` token 与 `.cs-*` 类中定义，不加载外部字体、脚本或 CDN；应用不使用 iframe。

## 快速开始

### 环境

- Node.js ≥ 22（本机验证用 v25.7.0）
- pnpm 10
- DSH Desktop `0.3.0-rc.2`

### 开发与验证

**流程约束（强制）**：从最新 `origin/main` 建 feature 分支开发，经 PR 合入，**不直接推送远端 `main`**；每次合并后提升版本并在 `main` 合并提交打不可变 annotated tag `vX.Y.Z`；本机日常 / 最终安装必须来自最新 main tag 的打包 tarball，feature 验证期间可临时安装分支构建但完成后要恢复。完整规则、按改动范围的真实回归矩阵与命令见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行：

1. `pnpm typecheck` — `tsc --noEmit`
2. `pnpm build` — esbuild 打包 `dist/index.js` 与 `dist/client.js`
3. `pnpm test:coverage` — 211 个功能 / UI / 集成 / 设计契约测试，并执行覆盖率门槛
4. `pnpm bench` — 本地性能基准、p95 预算与退出码

单独运行：

```bash
pnpm test
pnpm test:coverage   # 报告在 coverage/index.html
pnpm design:check    # DESIGN.md 契约与截图证据
pnpm bench
```

### 安装到 DSH

**日常与最终交付使用最新 `main` tag 的打包产物，不安装开发工作区源码。** 仓库已包含构建好的 `dist/`；从 tag 的干净 worktree 执行 `pnpm release:pack vX.Y.Z` 生成 `.releases/` 下的 tarball，再经 Plugin Manager 安装。不要把工作区目录作为长期安装来源。完整步骤见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

1. 在 DSH 中打开 **Plugins**（插件管理）。
2. 用 `plugin_manager action="install_bundle" target="file:/absolute/path/to/dsh-creator-studio/.releases/v0.1.1/wujiaming88-dsh-creator-studio-0.1.1.tgz"` 安装 tag tarball；或在 Plugins 中选择该 tarball / 安装包。
3. 确认插件行状态为已应用；打开或刷新页面后，侧栏会出现 **自媒体工作台**。点击即可进入总览。
4. 安装后核对 `plugin_manager list_bundles`：source 为 `file:/…/.releases/vX.Y.Z/…tgz`（不是 `link:`）、version 与 tag 一致；应用状态以 `application: applied` 与真实窗口冒烟为准。

> 不要手动修改 profile 的 `package.json` 或 `cordis.patch.yml`，也不要在 profile 目录运行 pnpm。插件安装、激活与重载由 DSH Plugin Manager 负责。
> feature 开发 / 验证期间允许临时安装分支构建（同样用打包 tarball，不用 `link:`）；验证结束后必须重新安装最新 main tag，最终本机安装状态不得停留在分支 / 临时版本。
> 从旧的 `link:` 源码安装切换到 tarball 时，先 `plugin_manager remove_bundle` 再 `install_bundle`，否则可能残留旧 symlink；详见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

### 数据放在哪里

- 优先 `$DSH_PROFILE_DIR/data/creator-studio/`
- 未设置 `DSH_PROFILE_DIR` 时回退到 `~/.dsh/creator-studio/`
- 状态文件：`studio.json`（`version: 4`，每个岗位必带 `execution: { environmentId, agentId }`；`settings` 只有 `textModel`；项目可带 `attachments: [{ mediaId, channelId, addedAt }]`，导出记录可带 `mediaFiles: [...]`）；真实媒体原件：`media/<mediaId>.<ext>`；发布包：`exports/<exportId>.json`、渠道 TXT、manifest，以及导出时复制的素材快照（`<exportId>-<channelId>-NN-<原文件名>`）。
- **不做数据迁移。** `load()` 只接受 `version: 4` 且结构完整的当前数据；旧版本（v1/v2/v3）、缺少 `role.execution` 等旧结构一律报 `CORRUPT_STATE`，不会自动升级或改写原文件。种子里的生成记录不再带 `engine`，`generationEngine` 设置和旧 `legacy` 引擎字段已删除。开发 / 验收需要最新示例时，停用插件并备份旧数据目录，移走 `studio.json` 后重新启用让插件重新 seed。
- 文本调用由 DSH 发出，插件只在本机保存生成快照（provider / model / label / 可选 usage）。媒体调用由 Host 直连档案中的端点：**仅在你主动点击生成时**，提示词会发送给火山方舟，3D 还会发送参考图 URL；媒体产物与 usage 快照保存在本机。插件不请求任何遥测服务；不使用模型功能时数据只留在本机。

首次加载会写入三条示例选题、六个岗位（默认绑定 DSH 与跟随环境默认 Agent）、十个 Skill（六个文本 Skill + 四个初始媒体 Skill）、三个渠道、四个火山方舟媒体模型档案、三个创作流与若干运行 / 动态；`settings.textModel` 为 `null`，`media` 初始为空，`executionCatalog` 不落盘。想回到初始示例：先停用插件并备份，再移走 `studio.json`（及旧的 `exports/`、`media/` 如需清理），重新启用后首次加载会重新 seed。不要在前端还打开时直接删文件。

## 使用指南

1. **配置模型与岗位执行绑定**：打开「模型与渠道」→「选择模型」，从 DSH 的 provider / model 目录里选一个文本模型并保存；模型页顶部可查看工作流执行宿主（DSH）与可用 Agent Presets。再到「岗位」编辑岗位，选择执行环境（当前仅 DSH）与 Agent（可跟随环境默认），保存后由工作流节点继承。文本生成没有本地兜底，未选择模型时会直接提示；逐节点 Agent 调度尚未接入。
2. **新建**：侧栏「新建选题」或总览按钮；填写标题 / 简报 / 角度，选创作流和至少一个渠道；点「创建并生成」。
3. **初稿**：创建后自动调用当前 DSH 文本模型生成并进入内容详情。若确定性检查未通过会显示「待修改」；模型输出不合法、未选模型或 bridge 不可用则保留选题、不写回半成品。
4. **编辑**：母稿可改标题 / 简报 / 核心角度 / 核心判断 / 正文；渠道稿可改标题 / 正文 / 话题标签。修改后自动重审并清除旧确认；修改母稿还会把所有渠道稿标为过期。
5. **过期渠道**：母稿修改后，点渠道稿上的「重新生成」逐个刷新；「重新审稿」不能绕过过期错误。全部渠道稿不过期且无硬问题后进入「待确认」。
6. **审稿**：硬问题阻塞确认；提醒（如绝对化表达、缺来源卡）只提醒，由你判断。点「重新审稿」可重算。
7. **确认**：填写可选备注并确认；确认绑定当前版本。需要回炉时点「退回修改」。
8. **挂载渠道素材**：先打开「素材库」确认已有素材（没有可点「生成素材」）；在内容详情的渠道页签下，点「添加素材」从已成功媒体中选择并挂载，可添加多个类型，也可点移除。变更素材绑定会使旧确认失效，需重新点「确认通过」锁定新版本；渠道稿 tab 下方会显示缩略图 / 素材名与「首图」标记。
9. **导出完整发布包**：已确认后点「导出发布包」。成功后右栏提供「下载完整发布包」ZIP，并列出每个渠道 TXT、绑定图 / 音频 / 视频下载、发布清单与折叠的「版本校验记录（JSON）」。ZIP 一次包含这些文件和 JSON；解压后即可按清单手工发布。旧导出仍显示为旧版导出，可下载原 JSON。没有「一键发布到平台」。
10. **流程**：在「创作流」选择流程，编辑名称 / 步骤标题 / 岗位 / 指令与前四步顺序，保存即递增版本；后续生成会使用新快照。步骤下方用 chips 显示当前绑定的岗位与继承的执行环境，右侧只读显示「执行绑定（继承自岗位「…」）」的环境与 Agent；节点本身没有环境 / Agent 选择器。人工确认 / 系统导出步骤显示为系统闸门。
11. **岗位 / Skill**：分别管理；Skill 顶部 draft 与 stable 不要混淆。发布 stable 后，DSH 模型生成时会读取该 Skill stable 文本。预览只是离线字符 / 列表项统计。Skill 页可按全部 / 文本 / 媒体切换。
12. **媒体生成**：在「素材库」点「生成素材」，或在「Skill」选中带「初始媒体」标记的 Skill 点「生成媒体」。填写提示词（3D 填公网参考图 URL）后生成；真实产物出现在弹窗下方，可预览 / 播放、查看大小与规格、下载原文件，并可在同弹窗切换历史记录；后续可在「素材库」按类型筛选与用于项目。视频与 3D 关闭弹窗后可稍后回来点「刷新状态」。凭据引用由「模型与渠道」的模型档案配置，默认 `ARK_API_KEY`；缺凭据或调用失败会直接显示原因且不写入成功记录。
13. **刷新**：顶栏刷新图标重新读取 Host 的当前快照；操作失败会以 toast 显示原因。

### 三个内置渠道的默认规则

| 渠道 | 标题上限 | 正文范围 | 最少标签 |
| --- | ---: | ---: | ---: |
| 小红书图文（`xiaohongshu`） | 20 字 | 60–1000 字 | 3 个 |
| X thread（`x`） | 80 字 | 60–280 字 | 1 个 |
| B 站视频策划（`bilibili`） | 60 字 | 120–5000 字 | 0 个 |

## 设计与页面验收

- [DESIGN.md](DESIGN.md) 是根目录的**唯一设计规范**（格式参考 [awesome-design-md](https://github.com/VoltAgent/awesome-design-md)）：当前 v2 方向为 **Retool · 暖炭与骨白**——固定浅色主题、228px 炭黑侧栏、骨白网格画布、1px 发丝边、2px 方角、无卡片阴影、发丝线列表与深色 inspector。颜色 / 排版 / 圆角 / 间距只在 `styles.ts` 的 `.cs-shell` 中定义一次。全局改样式前先改 `DESIGN.md` 与共享 token / 类，再重截所有受影响页面。
- **页面完成门禁**：每个页面 / 重要状态做完后，必须在真实 DSH 窗口截图（裁掉 DSH 外部侧栏），对照 DESIGN.md 逐项评估，并把「通过 / 有条件通过 / 不通过」、问题、未验证范围写进 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。只跑过 vitest 或 jsdom、只看过代码、只有旧截图都不算完成。当前 47 张验收截图位于 [docs/screenshots/](docs/screenshots/)。
- 快速校验：`pnpm design:check`（检查 DESIGN.md 结构、token 与 CSS 一致性、门禁引用与已提交截图证据）；`pnpm verify` 也会运行它。完整流程见 DESIGN.md 第 10 节与 [AGENTS.md](AGENTS.md)。
- 当前实际截图验收范围：DSH Desktop `0.3.0-rc.2`、1512×874、浅色、简体中文、桌面宽度；未覆盖的窄屏 / 英文 UI / 读屏与键盘手测已在验收记录里列明，不声称已通过。主题为**固定浅色**，没有深色模式。

## 架构

```
DSH Web 页面
  └─ Client bundle (dist/client.js)：sidebar.panellist + main slot
        └─ React App：总览 / 内容 / 素材库 / 创作流 / 岗位 / Skill / 模型与渠道
              └─ 同源 fetch → /creator-studio/api/{snapshot,action,export/:id,export/:id/media/:key,export/:id/package.zip}
                    └─ Host entry (dist/index.js)：studioRoot + apiPath
                          ├─ 可选 DSH services：ctx.get('llm') / ctx.get('modelController') / ctx.get('credentials')
                          └─ StudioEngine：串行 dispatch、生命周期校验、JSON 持久化
                                ├─ generator.ts：种子示例 / 测试 fixture 内容 + 规则审稿（非可选引擎）
                                ├─ workflow.ts：默认流程与六步运行派生
                                ├─ llm.ts：DSH 目录 / 一次性 llm.stream 桥
                                ├─ model-generation.ts：prompt + 严格 JSON 解析
                                ├─ media.ts：火山方舟图像 / 音频 / 视频 / 3D 官方 REST 桥
                                ├─ media-library.ts：四个初始媒体 Skills 与真实模型档案
                                ├─ publish-export.ts：按渠道 TXT 与发布清单
                                ├─ publish-archive.ts：无外部依赖的 stored ZIP 写入（UTF-8、CRC32、确定性时间）
                                └─ studio.json + media/* + exports/*（TXT / JSON / 素材快照）
```

- Host 与 Client 只共享 `src/shared/` 中的纯类型与常量；浏览器 import 的 React 由 DSH 的模块表提供，不重复打包 React。
- 没有外部运行时依赖（`dependencies` 为空）；模型调用能力来自 DSH 注入的可选服务，不引入第三方 SDK。
- 更细的动作表、数据结构、审稿错误码、模型路径与执行环境绑定见 [实现说明](docs/IMPLEMENTATION.md)。
- 测试策略与实测数据见 [测试说明](docs/TESTING.md)。
- 目录与开发约定见 [AGENTS.md](AGENTS.md)。

### HTTP API 摘要

| 请求 | 作用 |
| --- | --- |
| `GET /creator-studio/api/snapshot` | 返回当前 `StudioData` 快照（无缓存） |
| `POST /creator-studio/api/action` | 请求体 `{ "type": "...", "payload": { ... } }`，返回 `{ snapshot, result }` |
| `GET /creator-studio/api/export/:id` | 下载 JSON 版本校验记录（`Content-Disposition: attachment`，非主发布稿） |
| `GET /creator-studio/api/export/:id/files/:key` | 下载按渠道的 UTF-8 TXT 发布稿（`key` 为渠道 ID，例如 `xiaohongshu` / `x`）或发布清单（`manifest`）；`text/plain; charset=utf-8` + attachment |
| `GET /creator-studio/api/export/:id/media/:key` | 下载导出时复制的渠道绑定素材（`key` 为 `channelId:mediaId`，需 URL 编码）；按记录的 MIME 返回 attachment，同样带 `no-store` / `nosniff` |
| `GET /creator-studio/api/export/:id/package.zip` | 下载完整发布包 ZIP：发布清单、各渠道 TXT、渠道绑定素材原件、JSON 校验记录；`application/zip` + attachment |
| `GET /creator-studio/api/media/:id` | 预览或下载真实媒体产物；按 MIME 返回原始字节，图像 / 音频 / 视频 inline、3D ZIP attachment，`Cache-Control: no-store` |

- 请求体上限 1 MiB；错误统一为 `{ "error": { "code": "...", "message": "..." } }`。
- 常见错误码：`VALIDATION_ERROR`（400）、`NOT_FOUND`（404）、`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED`（409）、`PAYLOAD_TOO_LARGE`（413）、`CORRUPT_STATE` / `IO_ERROR`（500）、`INTERNAL_ERROR`（500）；文本模型相关：`MODEL_NOT_CONFIGURED`、`MODEL_UNAVAILABLE`、`MODEL_OUTPUT_INVALID`、`MODEL_ERROR`、`EMPTY_RESPONSE`、`ABORTED`；媒体相关：`MEDIA_NOT_CONFIGURED`、`MEDIA_CREDENTIAL_MISSING`、`MEDIA_ENDPOINT_INVALID`、`MEDIA_REQUEST_FAILED`、`MEDIA_API_ERROR`、`MEDIA_OUTPUT_INVALID`、`MEDIA_UNAVAILABLE` 等（见实现说明）。
- 22 个动作：`project.create`、`project.generate`、`project.regenerateVariant`、`project.review`、`project.updateMaster`、`project.updateVariant`、`project.requestChanges`、`project.approve`、`project.export`、`project.attachMedia`、`project.detachMedia`、`skill.saveDraft`、`skill.publish`、`skill.rollback`、`skill.debug`、`role.save`、`workflow.save`、`model.catalog`、`model.text.save`、`model.save`、`media.generate`、`media.refresh`。
- 插件配置（在 Cordis patch row 的 `config` 中）支持 `studioRoot`（默认见上）与 `apiPath`（默认 `/creator-studio/api`，必须以 `/` 开头）。

## 测试与实测结果

以下数字来自本仓库当前工作区的一次 `pnpm verify`（2026-12-17，岗位执行环境 / Agent 绑定迭代后；Node v25.7.0，darwin/arm64；性能数字随机器与运行时波动）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 / 用例 | 21 / 211，全部通过 | — |
| 行覆盖率 | **98.36%** | ≥ 98% |
| 语句覆盖率 | 97.14% | ≥ 95% |
| 函数覆盖率 | 96.82% | ≥ 95% |
| 分支覆盖率 | 90.27% | ≥ 90% |

覆盖范围包括：引擎 seed / 持久化 / 并发队列 / 生命周期 / 校验 / 导出安全 / 拒绝旧版本与缺字段旧结构的 `CORRUPT_STATE`；示例 / 测试 fixture 内容构建与确定性审稿规则（含 stale）；DSH 目录与流式调用的 fake bridge、模型 prompt、严格 JSON 解析与失败处理；仅 DSH 的文本生成 / 单渠道重生成（未选模型 `MODEL_NOT_CONFIGURED`、无 bridge `MODEL_UNAVAILABLE`、`settings.save` 已移除）；**DSH Agent Presets 目录桥与执行环境目录**、岗位 `execution` 默认值 / 保存 / 校验、Host `agentPresets` 注入、岗位卡片 / 编辑弹窗 / 流程只读继承 / 模型页环境区；火山方舟四类媒体的请求构造、异步轮询、下载、错误与凭据解析（全 fake fetch）；初始媒体 Skills / 模型档案、`media.generate` / `media.refresh` 流程、真实媒体 HTTP 路由；创作流编辑、岗位 / Skill / 模型动作；真实 Node HTTP server 的请求、错误映射与下载；Client API adapter；bootstrap / slot 注册；核心组件、Modal 可访问性、分段控件与 Switch；各页面及弹窗、生产看板、列表 ↔ 看板、素材库四类预览 / 使用位置 / 用于项目、四类媒体结果 / 历史 / 自动轮询；jsdom 下用真实引擎驱动 App 的「新建 → 生成 → 确认 → 导出发布包 → 下载」闭环、切页滚动复位与导出链接颜色回归；**发布稿导出**的标题 / 正文标签去重 / 清单 / TXT 下载 API / 旧导出兼容；**资产闭环**的绑定校验 / 确认失效 / 素材原件快照 / ZIP / 缺失与错误 / 导出后源文件删除仍可读归档 / 真实 UI 主次入口；以及 DESIGN.md 与 runtime token、门禁引用、已提交截图证据一致性的设计契约测试。**另有 4 次真实媒体窗口端到端调用**，见 [原生媒体调用实测](docs/evidence/media/README.md)；**整站真实产品验收**（真实 DSH 文本模型生成 / 母稿编辑 / 逐渠道重生成 / 确认 / 导出下载与哈希 / 管理编辑 / 规则闸门；含已移除的旧本地模板阶段，仅作历史）见 [整站验收证据](docs/evidence/acceptance/README.md)；本地模板移除后的真实窗口复验见 [UI 验收记录](docs/UI-ACCEPTANCE.md) 与 [测试说明](docs/TESTING.md)；**发布稿导出实测**见 [发布稿导出证据](docs/evidence/publish-export/README.md)；**资产闭环实测**（绑定三份真实素材 → 重新确认 → 导出 → 下载 ZIP 与 SHA-256 核对）见 [资产闭环证据](docs/evidence/asset-loop/README.md)；**岗位执行环境 / Agent 绑定迭代**见 [UI 验收记录](docs/UI-ACCEPTANCE.md) 与 [测试说明](docs/TESTING.md)。

`pnpm bench` 在临时目录中填充到 63 个项目、30 个导出（`studio.json` 约 497.9 KiB）后测量（一次实测，均值 / p95 / p95 预算，单位 ms；生成走 DSH 文本代码路径 + 测试专用确定性 bridge，不联网）：

| 操作 | 次数 | 均值 | p95 | p95 预算 |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.11 | 0.12 | 100 |
| `project.create` | 60 | 1.15 | 1.53 | 150 |
| `project.generate` | 60 | 3.19 | 4.40 | 150 |
| `project.approve` | 30 | 4.72 | 5.06 | 100 |
| `project.export` | 30 | 6.13 | 6.98 | 250 |
| `export.read` | 30 | 0.15 | 0.30 | 100 |
| `snapshot.read.large` | 30 | 1.29 | 1.44 | 200 |
| `skill.debug` | 60 | 5.11 | 5.46 | 100 |

全部预算通过。这些是本机 JSON 文件持久化与 DSH 文本路径（使用本地确定性测试 bridge，不联网）的测量，不是跨机器 SLA，也不包含真实模型推理延迟。复现：`pnpm bench`。完整说明见 [测试说明](docs/TESTING.md)。整站验收中真实 DSH 文本生成单次观察 12–15 秒，同样只是本机样本、未纳入上述预算。

## 已知限制与未实现范围

**能力边界**

- **真实模型调用的范围**：文本只支持 DSH 已配置文本模型的一次性 `llm.stream` 文本生成；媒体只支持四个初始 Skills 按火山方舟官方文档封装的图像 / 视频 / 音频 / 3D 请求（模型 ID、端点与凭据引用可在媒体模型档案中修改，请求体参数固定）。不提供任意供应商 SDK、任意请求体编辑、图生视频、参考图编辑、流式媒体、取消或权重 / 存储参数配置。文本与媒体都不建立 DSH Agent Session、不调用工具、不写 DSH 会话轨迹。媒体调用由用户点击触发，可能收取火山方舟费用，插件不估算账单或余额。工作流没有循环、条件分支、等待、重试或后台调度；自动阶段是提示词上下文与运行记录的派生。模型输出质量与可用性取决于 DSH / 火山方舟当前配置与模型服务，规则审稿不能验证事实真伪。
- **媒体能力的边界**：图像固定 2K / PNG / 无水印；视频固定 720p / 16:9 / 5 秒 / MP4；音频为 WAV，时长由模型返回；3D 固定 medium 细分 / OBJ 的 ZIP 包，需要公网可访问的参考图 URL。视频与 3D 为异步任务：弹窗打开时自动刷新状态，也可手动「刷新状态」；关闭弹窗后不保证后台持续轮询，但已提交任务记录会以 `pending` 保存，重新打开同一媒体 Skill 可继续查看。媒体产物保存在本机 `<root>/media/`，可在素材库按类型 / 使用状态筛选、预览、下载、用于项目，并在导出时复制绑定原件进发布包与 ZIP。没有取消 / 删除 / 重试任务、批量生成、上传本地素材、裁切 / 转码 / 编辑、素材标签 / 搜索、渠道内封面 / 内文角色或调整顺序、社交媒体发布。usage 仅作为成功快照，不代表计费结果。
- **没有社交平台发布**：生成按渠道 TXT、发布清单与完整 ZIP 交付，JSON 校验记录仅用于版本 / 哈希归档；不会自动登录、上传或发布到小红书 / X / B 站。没有 OAuth、定时发布、平台数据回流或互动管理。
- **没有多用户 / 多人审批 / 账号系统**：确认人来自请求或默认「本地创作者」；没有登录、角色权限、审计日志、会签审批流。
- **没有内容历史版本 / 撤销**：母稿与渠道稿只保留当前版本；Skill 有版本历史与回滚；导出记录不可变但不支持删除 / 批量合并 / 重导。
- **没有并发多进程写协调**：单进程内 `dispatch` 串行；不要在同一 `studioRoot` 上同时运行多个写入者。没有文件锁。
- **运行记录是派生的**：`runs` 中的步骤状态随项目状态刷新，不是持久任务引擎 / 调度器 / 重试队列。
- **没有成本账本、模型路由、定时任务、消息通知、重型 DAM（多人权限、上传、素材版本 / 裁切 / 搜索）、导入 Markdown / DOCX、模板市场、批量生成或外部采集**；模型 usage 只作为成功生成快照展示，不估算价格或余额。
- **创作流只能改不能增删**：六阶段固定，不能新增 / 删除 / 重排后两个人工阶段；界面无变量、循环、条件分支、输出 schema 编辑器。渠道规则只读；不能导入 / 导出渠道包。
- **岗位可建可改不可删**；Skill 不可新建 / 删除 / 导入 / 导出；初始媒体 Skills 的 API 封装固定在 Host 代码中，编辑其文本只改变展示 / 可被文本模型读取的内容；本地预览只统计字符与列表项，不是真实 Skill 执行或调试，不写 DSH 会话。
- **固定浅色 UI、简体中文**；插件元数据提供英 / 中两套，没有客户端 locale 切换或用户自定义主题色。没有深色模式。
- **执行环境与 Agent 调度**：本版只完成岗位执行环境 / Agent 的数据模型、数据库、快照、Host 目录读取与 UI；工作流始终在 DSH 中运行。实际把节点派发到岗位目标执行环境、驱动 Agent 执行、回收结果、失败重试 / 取消 / 权限隔离均未实现；当前文本生成仍是先前的 DSH 一次性 `llm.stream` 路径。环境列表目前仅 DSH，本地 / 远端 Claude Code、Codex 尚无适配器。
- **DSH 版本**：只对 `0.3.0-rc.2` 的 `llm` / `modelController` / `credentials` / `agentPresets` 可选服务做过调研与真实调用验证；模型目录 / 凭据解析 / Agent Presets 接口在其他 DSH 版本上的兼容性未验证。

**设计文档说明**：`docs/design/` 是产品设计阶段的调研与高保真方案（包括 M1/M2 范围、真实模型与 Agent 编排、成本与评测等未来规划）。它们保留作上下文与决策记录，**不是已实现清单**；以本 README、代码与测试为准。

## 常见问题

**页面显示「无法连接本地工作台」？**

确认插件已在 Plugins 中启用并应用；顶栏刷新重试。Host 路由需 `webServer` 服务正常运行。

**为什么不能直接生成初稿？**

文本生成只走 DSH 文本模型。打开「模型与渠道」→「选择模型」，从 DSH 的 provider / model 目录选一个文本模型并保存后再新建或重新生成。未选择模型报 `MODEL_NOT_CONFIGURED`，已选模型但 DSH bridge 不可用报 `MODEL_UNAVAILABLE`；不会假装已配置或悄悄改用离线模板。

**模型调用失败会回退到其他生成方式吗？**

不会静默回退。未选择模型 / 无可用 bridge / 输出不是合法 JSON / 缺少母稿或某个渠道稿时会显示错误，项目保持原状态（新建时选题保留，可稍后打开再生成）。本地模板选项已移除；种子示例只作为已有内容保留，不再生成新稿。

**为什么修改母稿后确认按钮不可用了？**

母稿修改会让全部渠道稿标记为过期，规则审稿产生 `stale_variant` 硬问题并清除旧确认。请在详情页对每个过期渠道点「重新生成」，等全部过期标记清除、审稿通过后再确认；只点「重新审稿」或手改过期渠道稿不会清除过期标记。

**能直接发布到小红书 / X / B 站吗？**

不能。当前按渠道导出完整发布包：可直接复制到平台填空的 UTF-8 TXT 发布稿、发布清单、绑定到该渠道的素材原件副本与 JSON 校验记录（可在详情页下载完整 ZIP 或单个文件）；你仍需自行登录平台粘贴 / 上传。素材先在素材库「用于项目」或在详情「添加素材」挂到对应渠道；不会自动发布，也不会上传未绑定到该渠道的素材。上传本地素材、裁切 / 转码与自动排版尚未实现。

**模型密钥配置在哪里？**

文本模型在 DSH 自己的模型设置中。媒体模型默认用 DSH 凭据引用 `ARK_API_KEY`（在 DSH 的凭据配置中提供真实值），初始模型档案已写好引用名；可在「模型与渠道」编辑档案的凭据引用。Creator Studio 不读取、不保存、不返回密钥值，只保存引用名、`provider / model / label` 选择与生成快照；缺凭据时返回 `MEDIA_CREDENTIAL_MISSING` 并提示检查引用。

**媒体调用在哪里、会花钱吗？**

在「Skill」选带「初始媒体」标记的 4 个 Skills，点「生成媒体」。真实调用会消耗火山方舟侧额度 / 费用；插件不发起后台无人值守调用，只有你点击生成或刷新 / 打开待查看任务时才会请求。视频与 3D 常见耗时为数十秒到数分钟，异步任务记录在 `studio.json.media`，产物在 `<root>/media/`；真实端到端样例、耗时与校验结果见 [docs/evidence/media/README.md](docs/evidence/media/README.md)。

**如何重算或重置示例数据？**

在内容详情点「重新审稿」重算；重置需要先停用插件，备份并删除 `studio.json` 后重新启用（会重新 seed）。不要在 DSH 正在写入时删除状态文件。

**导出文件安全吗？**

导出 ID 由服务端生成，JSON、TXT 发布稿和清单的文件名都经过 `basename` / `..` 检查；发布文件按导出记录的 `publishFiles` 键读取，未知 / 缺失文件返回 `NOT_FOUND`，不拼路径。本地数据文件损坏会返回 `CORRUPT_STATE` 而不是静默覆盖。它们不加密；请像保护其他本地草稿一样保护该目录。

## 许可与致谢

- 代码与原创图标 / 详情图：MIT，见 [LICENSE](LICENSE)。
- 设计调研与图示：见 [设计文档索引](docs/design/README.md)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

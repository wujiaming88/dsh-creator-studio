# AGENTS.md — 在 Creator Studio 仓库里工作

本文件面向在此仓库中工作的编码 Agent 与贡献者。产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，把人设 / 角色统一称为 **岗位 / RoleProfile**，不要引入 “Bot” 作为本产品概念（外部产品 “Grok Bot” 是专名，原样书写）。

产品中文名是 **雕龙阁**，英文名仍为 Creator Studio；`@wujiaming88/dsh-creator-studio`、API 前缀与 slot / 路由 id 等内部标识不要跟着改。

## 开发流程（强制，2026-12-17 起）

完整步骤、按改动范围的回归矩阵与命令见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。以下四条不可省略：

1. **只走 feature 分支与 PR。** 从最新 `origin/main` 建 `feat/`、`fix/`、`docs/` 或 `chore/` 分支；只推 feature 分支，**不能直接推送远端 `main`**。合入必须通过 PR。
2. **按改动范围做真实回归与冒烟。** `pnpm verify` 是最低自动化门槛，不等于真实窗口验证；feature 分支用临时 / 分支构建在真实 DSH 窗口查看 / 操作受影响功能，记下证据；文档改动也至少核对相关链接 / 契约并说明无产品行为变更。未执行的付费调用与未覆盖状态要如实写出。
3. **每次合并后打 tag。** feature 分支合并前提升 `package.json` 版本（文档 / 修复默认 patch）；PR 合入后在 `origin/main` 当前 HEAD 的合并提交打 annotated tag `v<version>` 并推送。已推送 tag 不可移动 / 删除；坏版本用新版本号和新 tag 修。
4. **本机安装以 main tag 为准。** 日常与最终交付时，雕龙阁必须从最新 `main` tag 打包的 tarball 经 `plugin_manager install_bundle` 安装（`pnpm release:pack <tag>`），来源是 `file:` 而非工作区 `link:`；**feature 开发 / 验证期间允许临时或分支构建安装用于测试，验证后必须恢复为最新 main tag**。不要手改 profile 的 `package.json` / `cordis.patch.yml`。

## 先看真实边界

- 当前代码是 **v2 视觉 / v4 数据的内容与多模态工作台**（包版本见 `package.json`，本地数据 `version: 4`）。工作台仍在设计打磨阶段，**只接受最新结构，不迁移旧数据**：旧版本或缺少当前必填字段（如 `role.execution`）的数据会被 `isStudioData` 拒绝并报 `CORRUPT_STATE`。`docs/design/` 是早期产品与技术设计，包含尚未实现的路线图，不要当作已实现清单。
- **文本生成只有 DSH 模型路径**：经宿主可选服务 `ctx.get('llm')` / `ctx.get('modelController')`，用一次性 `llm.stream` 生成；不建立 DSH Agent Session，不调用工具，不写 DSH Session 日志，不读取也不保存模型密钥（凭据由 DSH 管理）。`model.catalog` 读取真实目录；未选文本模型报 `MODEL_NOT_CONFIGURED`，bridge 不可用报 `MODEL_UNAVAILABLE`，输出不合法或调用失败时返回明确错误，**不静默回退**。本地模板生成选项与 `settings.save` 已移除。
- **真实媒体生成**：初始 Skill 库有 4 个可执行媒体 Skills（Seedream 图像 / Seedance 视频 / Seed Audio 音频 / Seed3D 3D），通过素材库「生成素材」或 Skill 页「生成媒体」→ `media.generate` / `media.refresh`。Host 的 `src/host/media.ts` 按火山方舟官方 REST 文档直连模型档案中的 endpoint，默认 `https://ark.cn-beijing.volces.com/api/v3`，模型 ID 在初始模型档案中；凭据引用默认 `ARK_API_KEY`，只通过 `ctx.get('credentials').resolve(ref)`（未注入时仅测试 / 环境变量 fallback）解析，绝不读取密钥值返回 / 记录 / 持久化。图像（2K PNG 无水印）与音频（WAV）同步；视频（720p 16:9 5 秒 MP4）与 3D（medium 细分 OBJ ZIP，需要公网参考图 URL）为异步任务。成功产物下载到 `<root>/media/<mediaId>.<ext>`，记录在 `StudioData.media`；下载 / 轮询失败不提交成功状态。媒体调用不建 DSH Agent Session，不调用工具；只有用户主动点击生成 / 刷新时才会把提示词（3D 还含参考图 URL）发到已配置的方舟端点，可能产生费用。成功素材可在「素材库」预览 / 下载 / 用于项目，挂载到项目具体渠道并随发布包导出为原件快照；渠道规则只读；任意自定义媒体 API / 参考图编辑 / 裁切 / 批量生成 / 素材角色与排序仍未实现。
- **DSH 模型读到什么**：`src/host/model-generation.ts` 把创作流里的调研 / 母稿 / 渠道改写 / 审稿步骤指令、步骤绑定的岗位（含指令）、岗位绑定 Skill 的 **stable** 内容、渠道规则，以及单渠道重生成时的已有母稿组成 prompt。人工确认与导出仍是人工闸门，不喂给模型。模型必须返回可解析的 JSON；结构不完整不写回项目。
- **种子示例与历史内容**：`generator.ts` 的 `buildContent` / `buildVariantFromMaster` 只为种子示例、验收 fixture 与测试 bridge 提供确定性内容，不是用户可选引擎；`GenerationSnapshot` / `Run` 不再带 `engine` 字段，种子示例由 `Project.isSample` 标记并在 UI 显示「示例内容」。自动审稿始终由本地确定性规则完成；模型生成不会替代规则审稿，也不代表质量判断。
- **创作流**：有三个默认流程；六个阶段（调研 / 母稿 / 渠道改写 / 审稿 / 确认 / 导出）固定，不能增删；可编辑流程名称、步骤标题、岗位与指令。界面只允许调整前四个自动阶段的顺序（人工确认 / 导出必须留作后两步）；保存递增 revision，新生成的项目复制当时的 `workflowSnapshot`，之后修改流程不会追溯改写旧项目或已导出包。
- **模型配置**：`settings` 只有 `textModel`（`{ provider, model, label } | null`），没有 `generationEngine`，`settings.save` 动作已移除。文本模型从 DSH 目录选择（`model.text.save`），新生成与单渠道重生成总是 DSH 模型。图片 / 视频 / 音频 / 3D 模型档案可新建 / 编辑（`model.save`），含 `endpoint` 与 `credentialRef`；一个媒体 Skill 按能力取第一个非空 `model` 的档案调用。初始 4 个媒体模型档案只在首次 seed 写入，不再有旧占位槽 / 旧岗位文案迁移；不做任意供应商 SDK / 请求体编辑器。渠道规则只读。
- **执行环境与 Agent 绑定**：`RoleProfile.execution = { environmentId, agentId }` 是必填字段；岗位决定目标执行环境和 Agent，工作流节点只保留 `roleId`。**工作流始终在当前 DSH 中运行，DSH 按岗位绑定的目标执行环境与 Agent 驱动执行**；不提供流程级或节点级环境选择器。当前只允许 `environmentId: 'dsh'`，`agentId: null` 表示跟随环境默认 Agent；Agent 列表由 Host 的可选 `ctx.get('agentPresets')`（`list` / 可选 `resolve`）实时映射为 `snapshot.executionCatalog`，不落盘。本轮仅完成配置模型、保存 / 继承 / 展示与目录读取，**逐节点真实 Agent 调度未接入**；本地 / 远端 Claude Code、Codex 仅保留未来适配器边界，不假装可用。
- **内容闭环**：编辑母稿会把所有渠道稿标记 `stale` 并重新审稿、清除旧确认与 `exportId`；过期的渠道稿产生 `stale_variant` 硬错误，阻塞确认。只能对当前项目已选渠道调用 `project.regenerateVariant` 单独重生成，成功后只清除该渠道的 stale；其余渠道仍需分别重生成。手改过期渠道稿不会自动清除 stale。
- **资产闭环**：`Project.attachments`（`mediaId`、`channelId`、`addedAt`）把已成功媒体绑定到项目具体渠道；`project.attachMedia` / `project.detachMedia` 校验渠道属于项目、素材已成功，修改后调用 `revalidate` 使旧确认与 `exportId` 失效；同一渠道重复绑定幂等。素材库是全局媒体资产视图，素材库挂载与详情托盘使用同一组动作，不在 UI 层直接改状态。导出时把绑定素材复制进 `exports/<exportId>-<channelId>-NN-<原名>` 并在 `ExportRecord.mediaFiles` 记录元数据；ZIP 一次包含发布 TXT、manifest、素材副本、JSON 校验记录。
- **Skill**：草稿与 stable 分离，可发布、回滚与本地预览。本地预览只统计字符数和以 `-` 开头的列表项，不调用模型、不写 DSH 会话、不写项目；DSH 文本模型只会把岗位绑定的 Skill 的 stable 文本作为提示词上下文，**预览不是真实 Skill 执行或调试**。
- 所有用户数据只保存在本机 DSH profile 下；唯一外发是用户主动发起的文本 / 媒体模型调用，分别发往 DSH 当前配置的模型与媒体档案指定的火山方舟端点。不要要求用户提供模型密钥，也不要加入偷偷的遥测。

## 设计与页面验收（强制）

- **唯一设计规范是根目录 [DESIGN.md](DESIGN.md)**；页面完成定义、截图证据和逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这两份文件。当前方向是 **Retool · 暖炭与骨白**：固定浅色主题、228px 炭黑侧栏、骨白方格画布、1px 发丝边、2px 方角、无卡片阴影；不要回到旧暖纸 / 钴蓝 / 大圆角 / 营销 hero / 小字段落。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 `DESIGN.md` 的评估记录。只跑过 vitest 或 jsdom、只看过代码、或只有过期截图都不算完成；**没有新截图与判定的页面，不得标记为完成**。
- **每个受影响页面**在 `pnpm build` 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/<page>.png`），逐项检查：正确性、视觉一致性、边界 / 错误 / 禁用态、可读与可访问性、能力边界文案。在 `docs/UI-ACCEPTANCE.md` 写下「通过 / 有条件通过 / 不通过」、剩余问题和未验证范围；有阻断或「不要」清单问题则修复后重新截图再判定。**全局 token / 共享组件变更必须重截所有受影响页面。**
- **全局生效**：颜色、阴影、字体、圆角等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次，页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类；不要新建页面级主题、重复 hex、平行的按钮 / 卡片体系。修改设计规则时同步改 `DESIGN.md`、实现、`test/design-contract.test.ts` 与受影响页面截图。
- 截图只保留雕龙阁（Creator Studio）区域，不得包含 DSH 侧栏的私人会话名、账号或其他产品内容。当前截图验收环境是 DSH Desktop 浅色桌面 / 简体中文 / 桌面宽度；深色、窄屏、英文 UI、键盘 / 读屏手测等未完成范围必须在验收记录里如实标出。当前值仍是**固定浅色主题**，没有深色模式或英文 UI。
- 快速校验：`pnpm design:check`。它检查 DESIGN.md 结构、token 与 runtime 样式一致性、`AGENTS.md` / `README.md` 的门禁引用，以及已提交页面截图的评估引用（当前 47 张）；完整的 `pnpm verify` 也会运行它。

## 常用命令

环境：Node ≥ 22（本机验证用 v25.7.0）、pnpm 10、DSH 0.3.0-rc.2。

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能 / UI / 集成测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告（包含 design-contract）
pnpm design:check       # DESIGN.md 契约与已提交页面截图检查
pnpm bench              # 性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + bench，提交前必须全过
pnpm release:pack vX.Y.Z # 从 origin/main HEAD 的 annotated tag 的干净 worktree 打 tarball 到 .releases/（见 docs/DEVELOPMENT.md）
```

不要通过放宽 `vitest.config.ts` 的阈值来让 `verify` 变绿。当前门槛：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。如果确需调整，应在 PR 说明理由并保持行覆盖 ≥ 98%。最新一次实测见 `docs/TESTING.md`。

## 目录

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口：读取 `studioRoot` / `apiPath`，取可选 `llm` / `modelController` / `credentials` / `agentPresets`，注入 bridge 并注册 DSH webServer 前缀路由 |
| `src/host/studio.ts` | `StudioEngine`：v4 状态、22 个动作分发（含素材绑定 / 解绑）、岗位执行绑定校验、拒绝旧数据结构、文件持久化、导出 / 素材快照与归档读取 |
| `src/host/execution.ts` | 执行环境目录契约；把 DSH `agentPresets` 映射为 `ExecutionCatalog`（排序、默认 Agent、broken / 空目录 / 失败降级），本轮只开放 DSH |
| `src/host/publish-export.ts` | 已确认版本的发布稿生成：渠道标题 / 正文 TXT、标签去重补齐、发布清单与字节数 |
| `src/host/publish-archive.ts` | 完整发布包 ZIP 写入（stored、UTF-8 文件名、CRC32、确定性时间、路径与重名校验） |
| `src/host/workflow.ts` | 三个默认创作流、步骤校验、六步运行记录派生 |
| `src/host/llm.ts` | DSH 可选服务 bridge：模型目录读取、一次性 `llm.stream`、错误与 usage 处理；不保存密钥 |
| `src/host/model-generation.ts` | 模型 prompt 组装、严格 JSON 解析、母稿 / 渠道稿规范化；不负责审稿 |
| `src/host/generator.ts` | 种子示例 / 测试 fixture 的确定性内容构建，以及确定性规则审稿（含 stale）；不是可选生成引擎 |
| `src/host/media.ts` | 火山方舟官方 REST 媒体桥：图像 / 音频同步、视频 / 3D 异步轮询、下载、凭据引用解析与错误码 |
| `src/host/media-library.ts` | 四个初始媒体 Skills、四个真实 Ark 模型档案（仅首次 seed 使用，不再做旧数据迁移） |
| `src/host/seed.ts` | v4 首次启动示例数据、流程 / 设置 / 带执行绑定的岗位 / Skill / 媒体模型档案 / 空媒体库 |
| `src/host/server.ts` | Node HTTP handler、错误映射、1 MiB 请求限制、`GET /media/:id`、导出素材下载与 `/export/:id/package.zip` |
| `src/client/api.ts` | 浏览器端同源 API adapter |
| `src/client/factory.tsx` | React `App` 壳层、导航、toast、DSH slot 注册 |
| `src/client/pages-content.tsx` | 生产看板总览、内容库（列表 / 看板 / 渠道筛选）、内容详情（渠道素材托盘 / 导出 ZIP）、素材选择器与新建 / 编辑 / 确认弹窗 |
| `src/client/pages-studio.tsx` | 素材库页、创作流（只读继承岗位执行绑定）、岗位（环境 / Agent 选择）、Skill、模型与渠道（工作流执行环境区），以及素材绑定 / 生成 / 媒体结果弹窗 |
| `src/client/core.tsx` | 通用图标、徽章、Avatar、评分环、分段控件、Switch、可访问 Modal 等 |
| `src/client/styles.ts` | 固定 Retool 主题 token 与全部页面样式（内联 `<style>`） |
| `src/client/format.ts` | 状态文案、相对时间、审稿徽章、diff 摘要 |
| `src/shared/` | 前后端共享类型与常量 |
| `scripts/build.mjs` | esbuild 构建：Host ESM + Client `__ModuleLoader__` IIFE |
| `scripts/benchmark.ts` | 性能基准脚本（临时目录，不碰真实 profile） |
| `scripts/pack-release.mjs` | 仅从当前 `origin/main` HEAD 的 annotated tag 干净 worktree 打发布 tarball；校验版本、tag 与 `dist/` |
| `test/` | Vitest 功能 / UI / 集成 / 设计契约测试；`test/deterministic-model.ts` 是仅测试 / benchmark 使用的确定性 DSH LLM / 执行环境桥（不进入 `src/` / `dist/`） |
| `docs/screenshots/` | 真实 DSH 窗口截图（已裁剪，不含私人侧栏；当前 47 张） |
| `docs/PRODUCT.md` | 产品定位、核心对象、JTBD、体验原则、范围与后续优先级 |
| `docs/USAGE.md` | 配置与生产步骤、渠道规则、数据、已知限制与常见问题 |
| `docs/DEVELOPMENT.md` | 强制的 feature 分支 / PR、版本与 tag、按范围真实回归、本机从 main tag 打包安装流程 |
| `docs/evidence/asset-loop/` | 素材绑定 → 重新确认 → ZIP / 素材下载的真实验收证据（见该目录 README） |
| `docs/evidence/media/` | 4 次真实 DSH UI 调用的产物、校验数据与 SHA-256 清单 |
| `docs/evidence/acceptance/` | 整站真实验收：DSH 文本闭环、真实下载导出包、脱敏 manifest 与未覆盖范围 |
| `docs/evidence/publish-export/` | 发布稿导出的真实窗口下载 TXT / 清单 / JSON 校验记录、SHA-256 与未覆盖范围 |

生成物 `dist/` 被提交以便直接作为 DSH 本地插件目录使用；改源码后必须重新 `pnpm build`（`pnpm verify` 已包含）。不要手改 `dist/` 内容。

## 架构不变量

1. **状态只通过 `StudioEngine.dispatch` 改变**。`snapshot()` 返回结构化克隆；`dispatch` 在内存队列中串行执行，先 clone 再应用、写盘成功后提交；失败不能污染当前状态。模型调用发生在这条队列内，失败不会提交新状态。
2. **Host 是校验的最终关口**。UI 隐藏按钮只是体验，不能替代引擎校验。模型输入只用于草稿，最终状态（确认 / 导出）仍由规则审稿与人工闸门决定。
3. **生命周期**：`idea → in_review | needs_changes → approved → exported`。确认只能从 `in_review` 且硬问题数为 0；导出只能从 `approved`；修改母稿 / 渠道稿或挂载 / 移除渠道素材后重新审稿并清空确认与 `exportId`。编辑母稿还标记全部渠道稿 stale 并产生 `stale_variant` 硬问题；单渠道重生成成功只清除该渠道的 stale。`review` 不把 `approved` / `exported` 降级。
4. **审稿是确定性的**：硬问题阻塞确认，提醒不阻塞；`score = max(0, 100 - 25*errors - 5*warnings)`。不要偷偷引入随机模型或把模型输出当审稿结论。
5. **Skill**：`draft` 与 `stable` 分离；`publish` 递增版本并追加 `stableHistory`；`rollback` 只能回到上一稳定版；`versions` 历史永不覆盖。不要把草稿保存写成直接改 stable。
6. **导出**：只有 `approved` 能导出。主入口是完整发布包：`publishFiles` 中每个渠道的 UTF-8 TXT（`【标题】` + `【正文（含话题标签）】`，只补缺失标签、不重复）与 `manifest` 发布清单写入 `<root>/exports/`；绑定素材从 `media/` 复制为 `<exportId>-<channel>-NN-<原名>`，记入 `ExportRecord.mediaFiles`（`key=channelId:mediaId`、capability、MIME、bytes）；`readExportArchive` 生成包含这些文件与 JSON 的 ZIP。`ExportRecord.publishFiles` / `mediaFiles` 只存元数据。JSON 校验文件 `exports/<exportId>.json` 保留 `formatVersion: 1`、`baseBundle`（项目、渠道、确认、审稿、workflow 快照、generation、绑定素材）、`contentHash` 与 generator；JSON 只作版本 / 哈希 / 审批归档，UI 主入口不得改回 JSON-only。读取发布 TXT / 素材必须按记录 key 查表并经 `safeFilePart` 防路径穿越；旧导出没有 `publishFiles` 时保留 JSON 下载并明确标注旧版导出。导出只含绑定到选中渠道的素材，不静默跳过缺失 / 失败原件，不自动登录或发布。
7. **数据目录**：`studioRoot` 默认取 `DSH_PROFILE_DIR/data/creator-studio`，否则 `~/.dsh/creator-studio`；状态文件 `studio.json` 为 `version: 4`（岗位必带 `execution`，`settings` 只有 `textModel`），媒体产物在 `media/`。测试和基准必须用 `mkdtemp` 临时目录，不能写真实 profile。**不写旧版本升级 / 兼容代码**：加载时只校验当前结构；`executionCatalog` 只随 snapshot 返回，不写入文件。同一路径重复加载要幂等，不重复 bump revision。
8. **DSH 集成**：Host 入口 `inject = ['webServer']`，并只通过可选的 `ctx.get('llm')` / `ctx.get('modelController')` / `ctx.get('credentials')` / `ctx.get('agentPresets')` 取文本模型、凭据与执行环境目录服务；没有 `llm.stream` 时 bridge 为 null，文本生成报 `MODEL_UNAVAILABLE`，没有本地模板兜底。`agentPresets.list()` 失败 / 缺失时返回 `available: false` 的 DSH 环境和说明，不阻止 snapshot，也不虚构 Agent。媒体缺少凭据 / 模型档案时返回明确 `MEDIA_*` 错误，不假装成功。路由 `kind: 'prefix'`, `auth: 'required'`；新增 `GET /media/:id` 返回原始字节（图像 / 音频 / 视频 inline，3D ZIP attachment，`Content-Type` 由记录 MIME 决定，`X-Content-Type-Options: nosniff`，`Cache-Control: no-store`），只按记录 ID 查表，不拼接文件名 / 用户路径。Client 通过 `slots.inject('main', ...)` 与 `slots.inject('sidebar.panellist', ...)` 注册。主页面 key / 侧栏 id 都是 `creator-studio`。不要把应用挂到 `document.body`，不要用 iframe。
9. **主题**：固定浅色 Retool 暖炭 / 骨白。v2 样式集中在 `styles.ts` 的 `.cs-shell` token 与 `.cs-*` 类，旧 v1 规则仅作兼容覆盖；不要重新引入 `--dsw-alias-*` 的大面积主题驱动或外部字体 / CDN。样式以内联 `<style>` 随 React 组件卸载移除。
10. **可访问性**：Modal 要有 `role="dialog"`, `aria-modal`, 关联 `aria-labelledby`，支持 Escape、Tab 焦点环、关闭后恢复焦点、点遮罩关闭。新增弹窗沿用 `core.Modal`。按钮保持真实 `<button>` 语义；分段控件用 `aria-pressed`，开关用 `role="switch"` + `aria-checked`，流程步骤用 `aria-pressed` 表达当前选择。
11. **模型错误**：`MODEL_NOT_CONFIGURED`（未选模型）、`MODEL_UNAVAILABLE`（无 DSH bridge）、`MODEL_OUTPUT_INVALID`（JSON / 字段缺失或不合法）、`MODEL_ERROR`（其他生成失败），以及 bridge 抛出的 `LlmCallError` 码（如 `EMPTY_RESPONSE` / `ABORTED`）。媒体：`MEDIA_NOT_CONFIGURED` / `MEDIA_CREDENTIAL_MISSING` / `MEDIA_ENDPOINT_INVALID` / `MEDIA_REQUEST_FAILED` / `MEDIA_API_ERROR` / `MEDIA_OUTPUT_INVALID` / `MEDIA_UNAVAILABLE`，bridge 的 `MediaCallError.code` 原样转 `StudioError.code`。失败不写回项目 / 不新增成功媒体记录，也不静默回退。

## 修改指引

- 新动作：在 `StudioEngine.applyAction` 添加 case，在 `StudioData` / `ActionRequest` 需要时扩展类型；补 Host 生命周期测试；在 UI 中调用时记得更新 snapshot / toast，并提供失败路径。动作数变化时同步 README / IMPLEMENTATION。
- 新页面：先读 `DESIGN.md` 与页面验收流程；接收 `snapshot` 与 `runAction`，所有按钮需要 loading / empty / error 或 disabled 状态；在 `factory.tsx` 的 `NAV_ITEMS` 与渲染分支接线；补 jsdom 测试；在真实 DSH 窗口截图并更新 `docs/UI-ACCEPTANCE.md` 后才算完成。
- 新生成 / 审稿规则：文本生成只改 DSH 模型路径（prompt / 输出格式在 `model-generation.ts`）；种子示例 / fixture 的确定性内容可在 `generator.ts` 调整，但它不是可选生成引擎；规则审稿在 `generator.ts`；不要削弱既有错误码。`evaluateProject` 的 `issues` 顺序要稳定，便于 UI 测试与导出复现；新增 stale 类问题必须能让确认被阻塞。
- 新文案：简体中文、短句、动词开头。状态徽章文案来自 `PROJECT_STATUS` / `RUN_STATUS`，不要在页面里散落硬编码同义状态。不要在 UI 中宣称「模型质量评分」「真实 Skill 调试」或「已验证任意模型 / 任意 API」；带「初始媒体」的四个 Skills 可以宣称真实调用，因为已有真实端到端证据；DSH 文本模型的真实成功生成与 usage 也有整站验收证据（[docs/evidence/acceptance/README.md](docs/evidence/acceptance/README.md)），但仍只覆盖当时选定的 provider / model。
- 修改数据结构：当前阶段**直接从第一性原理对齐最新结构**，不写旧版本迁移或兼容字段；结构性改动时提升 `StudioData.version`、同步 `isStudioData`、seed、fixtures 与文档，并用最新结构测试覆盖、用旧版本 / 缺字段用例确认会被拒绝（`CORRUPT_STATE`）。不要恢复 `generationEngine` / `generation.engine` / `engine` 等旧字段。
- 修改后：在 feature 分支完成 `pnpm verify` 与 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) 要求的真实回归 / 冒烟；更新 `README.md` / `docs/IMPLEMENTATION.md` / `docs/TESTING.md` 中受影响的事实（动作、阈值、限制、性能数字）；改了 UI 则同步 `DESIGN.md`（若规范变化）、`docs/screenshots/` 与 `docs/UI-ACCEPTANCE.md`。合入后按规范同步 `main`、打 tag、装 tag 并做 main tag 冒烟。
- 提交前检查 `git status`：`dist/` 须为最新构建；不要提交 `coverage/`、`.studio-data/`、`.releases/`、真实用户数据。`*.svg` 为原创资产（MIT），不要替换为无授权素材。
- 不提交任何模型密钥 / 账号凭据。当前实现不需要、也不应添加 `.env`。

## 何时必须说“未实现”

遇到下列主题，要明确说明当前边界，而不是给出愿望式描述：逐节点真实 Agent 调度 / 跨执行环境派发 / Agent Session 建立与结果回收、任意模型工具调用、Agent Preset 编译、真实 Skill 会话调试、任意供应商 / 任意请求体的媒体 API、图生视频 / 参考图编辑、社交媒体发布、定时任务、后台上传 / 大素材库、导入 Markdown / DOCX、模板市场、多用户与权限、成本账本、审计导出、内容历史版本、多人审批流。当前只开放 DSH 目标环境，Claude Code / Codex 未接入。Skill 本地预览只统计字符 / 列表项；渠道规则只读；创作流六阶段不可增删。四个初始媒体 Skills 的真实调用与固定参数边界见 [docs/USAGE.md](docs/USAGE.md) 的「已知限制与未实现范围」。

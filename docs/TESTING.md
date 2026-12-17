# 测试与性能说明

本文档记录当前 v2 视觉 / v4 数据工作台的验证方式与实测结果。所有命令都在仓库根目录、Node v25.7.0 / darwin-arm64 上执行。包版本见 [package.json](../package.json)，数据结构为 `version: 4`；岗位携带 `execution` 执行环境 / Agent 绑定，工作流始终在当前 DSH 中运行。当前只开放 DSH Agent Presets，逐节点真实 Agent 调度未接入。旧数据不迁移。开发 / 发布过程（feature 分支、PR、tag、tag 安装与真实回归）见 [DEVELOPMENT.md](DEVELOPMENT.md)。

> 品牌名说明：当前中文名为「雕龙阁」，英文名仍为 Creator Studio。较早轮次记录中的「自媒体工作台」是当时的入口名称，历史记录不改写。

## 1. 一键验证

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`verify` 的四个阶段都设置了非零退出：`tsc --noEmit` → `pnpm build` → `pnpm test:coverage` → `pnpm bench`。

- 单元、集成与 UI 测试：`pnpm test`（Vitest 5.1.2，Node 环境为主，UI 测试文件使用 jsdom）。
- 覆盖率：`pnpm test:coverage`（V8 provider），报告输出到 `coverage/`（被 git 忽略）。
- 设计契约：`pnpm design:check`（`test/design-contract.test.ts`；`test:coverage` / `verify` 也会运行它）。
- 性能：`pnpm bench`（tsx 执行 `scripts/benchmark.ts`）。

## 2. 当前结果

本工作区的一次 `pnpm test:coverage` 与一次 `pnpm bench`（2026-12-17，岗位执行环境 / Agent 绑定迭代后）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 | 21 | — |
| 测试用例 | 211 / 211 通过 | — |
| 行覆盖率 | **98.36%** | ≥ 98% |
| 语句覆盖率 | 97.14% | ≥ 95% |
| 函数覆盖率 | 96.82% | ≥ 95% |
| 分支覆盖率 | 90.27% | ≥ 90% |

覆盖率统计范围为 `src/**/*.{ts,tsx}`，排除 `*.d.ts`、`src/shared/types.ts`、`src/client/types.ts` 这些纯类型文件；`dist/` 不参与覆盖率统计（由 `pnpm build` 另验）。本轮删除旧数据迁移测试后新增 `execution.test.ts` 与客户端执行绑定用例，分支覆盖率比门槛高 0.27 个百分点；**不要删除测试或增加没有覆盖的防御分支**。门槛没有为了通过而降低。

### 测试文件分布

| 文件 | 用例 | 重点 |
| --- | ---: | --- |
| `test/studio.test.ts` | 21 | seed（4 个媒体模型档案、只有 `settings.textModel`、所有岗位带 `execution`）、v4 数据形态、原子持久化、并发队列、生命周期、失效、校验、导出安全、Skill 版本与本地预览、岗位保存、损坏 / IO 状态、异常渠道；发布稿 `publishFiles` 元数据 / TXT 与清单读取 / 标签不重复 / 缺失文件与篡改文件名、旧 JSON 仍可读 |
| `test/publish-export.test.ts` | 4 | 已确认正文补齐缺失标签并合并已有标签行 / 去重 / 裸 `#` 丢弃；每渠道 TXT 文件头、标题 / 正文 / 摘要字节；清单文件名 / 字数 / 标签数 / 复制说明 / 未绑定媒体边界；**绑定素材按渠道列在 manifest 摘要下**；缺失或非法确认时间回退 |
| `test/model-workflow.test.ts` | 16 | DSH bridge 的目录（modelController 优先 / list 降级 / failure）、流式 text-delta / usage / finish 错误 / 空响应 / 同步抛错；模型 prompt 含 workflow 指令 / 岗位 / stable Skill；严格 JSON 解析与规范化；未选模型报 `MODEL_NOT_CONFIGURED`、无 bridge 报 `MODEL_UNAVAILABLE`、错误不写回、不静默回退；仅 DSH 的生成 / 单渠道重生成；`settings.save` 返回 `UNKNOWN_ACTION`；workflow.save 校验；model.catalog / text.save / save；导出带 workflow / generation / generator（无 engine） |
| `test/media-bridge.test.ts` | 18 | 火山方舟媒体桥（全部 fake fetch）：四类请求构造与端点 / 模型 / 凭据、图像 URL / b64、音频 URL / 时长、视频 / 3D 任务创建与 queued / running / pending / failed / cancelled / expired / succeeded 轮询、下载与 data URL、缺凭据 / resolve 失败 / endpoint 无效 / 网络错 / 非 JSON / 空结果 / 超时 / 未知状态 / 非法数据、usage 与宽高提取、不泄漏密钥 |
| `test/media-skills.test.ts` | 12 | 四个初始媒体 Skills 与 Ark 档案、真实引擎的 media.generate / media.refresh（图像 / 音频 / 视频 / 3D 各路径）、pending → succeeded、failed、缺模型 / 缺凭据 / 非法 prompt / URL / 下载失败、任务刷新错误、活动与产物写盘、凭据引用编辑；旧数据迁移已删除 |
| `test/workflow.test.ts` | 4 | 三个默认流程、六步运行记录在 idea、needs_changes、stale、in_review、approved、exported 下的派生 |
| `test/generator.test.ts` | 10 | 种子示例 / fixture 内容构建（`buildContent` / `buildVariantFromMaster`，非产品可选引擎）：字数 / 截断 / 首句 helper、三个渠道与通用渠道、来源 URL、自定义限制；确定性审稿：全部错误码与提醒（含 stale_variant）、score / summary |
| `test/server.test.ts` | 7 | 真实 `node:http` 服务：snapshot（v4 与运行态执行目录）、action、旧 JSON 导出下载、真实媒体 `GET /media/:id`（inline / attachment / MIME / no-store / 404）、**TXT 发布稿 / 发布清单的 Content-Type / attachment / 正文 / 404 / 405**、**导出素材 `GET /export/:id/media/:key`、完整 ZIP `GET /export/:id/package.zip` 的 MIME / attachment / 字节 / 404 / 405**、方法 / 路径 / JSON / 大小 / 状态错误、`StudioError` 500 映射、route 元数据 |
| `test/api-client.test.ts` | 4 | 同源 snapshot / action、导出 JSON 与 `/files/:key` URL 编码、**导出素材 / ZIP URL 编码与默认 API**、错误 envelope、JSON 解析失败回退、网络错误 |
| `test/host-plugin.test.ts` | 6 | Host `apply` 路由注册 / 释放、`apiPath` 规范化、默认数据根、`DSH_PROFILE_DIR` 分支；可选 DSH 服务不存在时仍可注册；真实 HTTP snapshot 读到 `ctx.get('agentPresets')` 注入的 Agent 目录 |
| `test/execution.test.ts` | 9 | `createDshExecutionBridge` 的正常 / 缺失 / 列表失败 / resolve 失败 / 空列表 / broken / 排序 / 默认 Agent；`StudioEngine` 的 `executionCatalog` 运行态快照、落盘排除、桥缺失 / 抛错降级；seed 岗位默认 `dsh + null`、`role.save` 环境 / Agent 保存 / 清空 / 非 dsh / 超长拒绝、新岗位默认、工作流节点无 execution；v3 或缺少 role.execution 的旧结构被拒绝，不迁移 |
| `test/format.test.ts` | 6 | 状态标签、截断 / 预览、issue 计数、相对时间、阶段索引、LCS diff 与大输入退化 |
| `test/client-bootstrap.test.ts` | 2 | `__ModuleLoader__` 注册与 factory、DSH `slots.inject` / `register` 元数据 |
| `test/client-core.test.tsx` | 7 | 图标、徽章 / Avatar / 评分环、两种项目行、Modal 关闭 / 焦点环 / 表单提交、缺省文案回退、**SegmentedControl / Switch 的按下状态、禁用与切换** |
| `test/client-content.test.tsx` | 26 | 生产总览指标 / 五列看板 / 最近导出 ZIP 按钮 / 空态与回退路由 / 旧版导出、内容库搜索 / 状态 / 渠道筛选 / 列表 ↔ 看板切换、四个内容弹窗、生成失败保留已建选题与弹窗、详情页五种状态、过期渠道提示 / 定位 / 单渠道重生成 / remainingStale、失败 / 空字段回退、无渠道状态；已确认主按钮 / 已导出渠道 TXT 与清单 / **完整 ZIP 与导出素材链接** / **渠道素材托盘添加 / 移除 / 空态** / JSON 折叠入口 / 旧记录兼容 |
| `test/client-studio.test.tsx` | 26 | 流程选择 / 编辑 / 调序 / 保存与失败（含岗位 / Skill chips、系统闸门）、**流程只读继承岗位执行环境 / Agent 且节点没有环境选择器**、岗位创建 / 编辑 / 校验、**岗位卡环境与 Agent、选择 named preset、切换环境重置 Agent、broken 禁用**、Skill 选择 / 保存 / 发布 / 回滚 / 本地预览 / 失败保持、**Skill 全部 / 文本 / 媒体筛选与空筛选清除**、单张 DSH 文本模型卡（未选 / 已选模型、无本地模板控件）、**工作流执行环境区、真实 Agent Presets chips / 默认 / 不可用、未连接降级**、文本模型目录弹窗（加载 / 空 / 失败 / 保存 / 失败保持）、媒体模型新建 / 编辑与纯媒体能力校验、渠道规则 |
| `test/client-media.test.tsx` | 10 | 媒体 Skill 的「初始媒体」标记 / 隐藏本地预览 / 生成按钮；生成弹窗的默认值、空态、禁用态、提交 media.generate、四类真实元素（`<img>` / `<video>` / `<audio>` / 3D 文件包）、历史切换、自动轮询停在非 pending、刷新失败、3D URL、缺失模型提示；**素材库四类预览 / 类型与已使用筛选 / 使用位置跳转 / 用于项目弹窗与重新确认提示 / 空态生成入口** |
| `test/client-app.test.tsx` | 11 | 加载 / 失败重试、全部导航、刷新、默认 API、卸载后的异步回调、toast 错误与自动消失、切页 / 切项目时 `.cs-scroll` 滚动复位、真实引擎驱动的「新建 → 生成 → 确认 → 导出发布包 → 下载 TXT / ZIP」闭环 |
| `test/design-contract.test.ts` | 5 | DESIGN.md 必需章节与结构化 token；颜色 / 断点 / 布局与 `styles.ts` 的一致性；`.cs-btn` 链接按钮颜色不被 `.cs-shell a` 覆盖；AGENTS / README 的截图门禁与 `design:check` 脚本；47 张已提交截图的 PNG 有效性与 `UI-ACCEPTANCE.md` 引用 |
| `test/asset-loop.test.ts` | 4 | **Host 资产闭环**：attach / detach 校验、幂等、确认失效、活动文案；导出校验并复制多类型素材原件、`mediaFiles` 元数据、manifest 素材行、完整 ZIP 条目与内容；缺失 / 目录不可读 / 失效素材报错且不产生导出；旧导出不可打包但 JSON 可读；导出后删除素材源文件不影响已导出副本（通过导出后仍可读取副本验证） |
| `test/publish-archive.test.ts` | 3 | **stored ZIP 写入器**：本地 / 中央目录 / EOCD 头、UTF-8 flag、CRC32、大小与偏移、中文文件名、确定性、非法时间回退、空 / 绝对 / `..` / 反斜杠 / 重名拒绝 |

### 关键集成验证

`test/client-app.test.tsx` 的闭环用例不是用固定 mock API：它在 jsdom 中创建真实的 `StudioEngine` 临时目录，并以 `ApiLike` 适配器（`engine.snapshot` / `engine.dispatch` / 导出 TXT、素材与 ZIP URL）注入 `App`。用例从 UI 新建选题，等待生成和状态更新，打开确认弹窗提交备注，点击「导出发布包」，断言小红书 / X / 发布清单的 TXT 链接、完整 ZIP 入口与折叠的 JSON 入口，并通过 `engine.readExportFile` 读回真实渠道 TXT。这验证了 React 界面与 Host 领域逻辑的同构闭环（DSH 模型路径），而不仅是分段渲染。`test/asset-loop.test.ts` 进一步在真实 `StudioEngine` 上覆盖素材绑定 → 确认失效 → 重新确认 → 导出素材副本 → 读取素材 / 归档的完整资产链路，并验证 manifest 素材行、旧导出兼容与缺失文件错误。

`test/deterministic-model.ts` 是测试 / benchmark 专用的确定性 `LlmBridge` 与 `ExecutionBridge`：解析 prompt 后复用 `generator.ts` 的示例构建，同时实现 DSH 目录与 Agent Presets 的假数据；只供测试和基准使用，不在 `src/` 或 `dist/` 中，真实产品生成仍只经 DSH bridge。真实 Agent Presets 的窗内读取在 `docs/UI-ACCEPTANCE.md`，桥的正常 / 失败 / 空目录边界在 `test/execution.test.ts`。

`test/model-workflow.test.ts` 用 fake `LlmBridge` 驱动真实的 `StudioEngine`：模拟目录、模拟文本块 / usage / finish 错误，断言 DSH prompt 读取流程自动步骤、岗位指令和 stable Skill，模型 JSON 被规范化为母稿 / 渠道稿，单渠道重生成保留母稿，失败时项目和旧数据不被写回；同时验证 DSH 成功与失败路径均不静默回退。真实浏览器 / 真实模型调用不由这个测试替代。

`test/media-skills.test.ts` 用 fake `MediaBridge` 驱动真实的 `StudioEngine` 与临时目录：四个初始媒体 Skills 都能生成，真实产物地址被下载并写入 `<root>/media`，记录包含任务 / 格式 / 宽高 / 时长 / usage；刷新处理 pending → succeeded 与 failed；模型 / 凭据 / URL / 下载失败不提交成功状态；初始 seed 的媒体库只写入一次，不做旧数据迁移。`test/media-bridge.test.ts` 用 fake `fetch` 验证四类官方 REST 请求体、轮询状态机与凭据引用解析（缺凭据报 `MEDIA_CREDENTIAL_MISSING`，错误信息不泄露密钥）。这些是协议与产品路径的自动化约束，**不等同于真实火山方舟调用**；真实调用见下一节。

`test/server.test.ts` 用真实的 Node HTTP server 和 `fetch` 请求，验证了 JSON 错误 envelope、请求方法、1 MiB 上限、导出下载响应头、`StudioError` 映射与 `console.error` 路径，而不是只测 handler 函数的返回值。

`test/design-contract.test.ts` 是文档与实现之间的约束测试：读取 `DESIGN.md` 的 YAML front matter 语义 token、必需章节、断点与布局数值，与 `src/client/styles.ts` 的运行时声明核对；同时检查 `.cs-shell a:not(.cs-btn)` 与主按钮颜色规则、`AGENTS.md` / `README.md` 的截图门禁引用与 47 张 `docs/screenshots/*.png` 的真实 PNG 签名和非空体积。它不替代视觉评审：视觉、层级和逐页判定仍必须看真实 DSH 截图并记录在 `docs/UI-ACCEPTANCE.md`。

## 3. 性能基准

`scripts/benchmark.ts` 用 `mkdtemp` 创建唯一临时目录，结束后删除，不会触碰真实 DSH profile。先在临时工作区 seed 并配置测试专用确定性 DSH bridge，再测量（`project.generate` 走 DSH 文本路径，但本地 bridge 不联网、不调用真实模型）：

1. 60 次 `snapshot.read`（小状态）；
2. 60 次 `project.create`（每次两个渠道）；
3. 60 次 `project.generate`（DSH 文本路径 + 测试专用确定性 bridge）；
4. 对前 30 个生成项目 `project.approve`，再 `project.export`；
5. 30 次 `readExport`（读取内容包文件）；
6. 30 次大状态 `snapshot.read.large`；
7. 60 次 `skill.debug`（纯本地预览）。

每次操作单独用 `performance.now()` 计时；p95 为升序样本中 `ceil(n * 0.95)` 位置的样本。脚本对每项 p95 做预算断言，任何一项超预算都会设置失败退出码。一次本机实测（63 个项目、30 个导出，数据集 `studio.json` 497.9 KiB）：

| 操作 | 次数 | 均值 (ms) | p95 (ms) | p95 预算 (ms) |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.11 | 0.12 | 100 |
| `project.create` | 60 | 1.15 | 1.53 | 150 |
| `project.generate` | 60 | 3.19 | 4.40 | 150 |
| `project.approve` | 30 | 4.72 | 5.06 | 100 |
| `project.export` | 30 | 6.13 | 6.98 | 250 |
| `export.read` | 30 | 0.15 | 0.30 | 100 |
| `snapshot.read.large` | 30 | 1.29 | 1.44 | 200 |
| `skill.debug` | 60 | 5.11 | 5.46 | 100 |

全部预算通过。数字会随机器、磁盘与 Node 版本变化，**不是跨机器 SLA**。本基准经过 DSH 生成代码路径，但使用本地确定性测试 bridge，没有调用真实 DSH / 方舟模型，因此这些数字不包含也不代表真实模型推理延迟；`skill.debug` 测量的是本地字符与列表项统计；v4 数据集含岗位 `execution` 与 `media`（此基准初始为空），不含 `engine` / `generationEngine` 旧字段。真实媒体调用的耗时另在下一节记录，不纳入 p95 预算。

## 4. 测试覆盖的场景清单

**数据 / 引擎**

- seed 只发生一次；重新实例化读取同一 `studio.json` 不重 seed；v4 seed 含 workflows / `settings: { textModel: null }` / 空 media / 10 Skills / 4 个 Ark 媒体模型 / 6 个带 `{ environmentId: 'dsh', agentId: null }` 的岗位；`generation` 与 run 无 `engine`，`executionCatalog` 不落盘；v3 数据与缺少 `role.execution` 的结构报 `CORRUPT_STATE`，不迁移、不写回旧文件。
- 两次 `init` / 多次并发 dispatch、`snapshot` 等待排队写入；同进程串行。
- 损坏 JSON / 结构不完整 → `CORRUPT_STATE`；读失败 → `IO_ERROR`；`errorMessage` / `StudioError` 默认 code。
- 创建 → 生成 → 确认 → 导出 → 读 JSON 校验记录与渠道 TXT / 发布清单；项目快照在 JSON 内仍为 approved；哈希、字节数、workflow / generation / generator 存在；`publishFiles` 仅存元数据不内嵌正文，渠道标签补齐但不重复，清单含字数与媒体边界；缺失 key、缺失 TXT、篡改 `publishFiles` 文件名、旧记录无 `publishFiles` 均有回归。
- 未确认导出、未批准、缺项目、非法状态、缺少 payload、未知 action、空 / 未知 / 重复渠道。
- 编辑母稿将所有 variants 标记 stale 并进入 needs_changes；逐渠道重生成逐一清 stale，remainingStale 正确，未全部清除不能确认；编辑渠道稿不清 stale；修好并通过 review 后回到 in_review；确认后编辑清 approval / exportId；导出后 review 不降级；退回修改、再次退回报错。
- variant 的正文 / 标签更新（补 `#`）、只改标题；idea 编辑不生成。
- Skill 发布版本递增、稳定版本与历史追加、重复发布失败、回滚上一稳定版、无历史回滚失败、保存草稿不动 stable、本地预览不改状态、草稿变化与未变化两种 trace。
- 岗位创建 / 更新 revision / 首字母 / 颜色 / 空字段回退 / 未知 Skill / 空名称 / 未指定名称 / 工具去重；`execution` 默认值 / 保存环境与 Agent / 空 agent 存 null / 只接受 DSH / 超长 Agent 拒绝 / 新岗位默认 / 更新不带 execution 保留原绑定。
- 被篡改的导出文件名（`../evil.json`、`../evil.txt`）被拒绝；异常渠道规则导致 `needs_changes`。
- DSH bridge：目录规范化 / 降级 / failure；流式 text-delta 与 usage 聚合；finish error / aborted、空响应、同步调用抛错；无 bridge；未选模型；模型输出非 JSON / 缺 thesis / body / variant；生成 / 单渠道重生成失败不写回、不回退；成功时写入 generation / usage / workflowSnapshot，不写 engine。**执行环境桥**：preset 规范化 / 排序 / 默认 Agent / broken / 缺 list / list 失败 / resolve 失败 / 空列表；Engine 快照与 dispatch 带 `executionCatalog`、落盘排除、桥缺失 / 抛错降级；Host `agentPresets` 注入真实 HTTP 快照。
- 创作流：三个默认流程、保存改名称 / 步骤 / 岗位 / 指令；步骤 kind 重复 / 未知 / 缺失、引用未存在岗位、空标题 / 步骤非法均校验；revision 递增；旧项目流程快照不随流程编辑改变；运行记录读取新步骤标题。
- 模型配置：`model.catalog`；`model.text.save` 只保存 textModel（无 generationEngine）；未选模型生成 / 重生成报 `MODEL_NOT_CONFIGURED`、无 bridge 报 `MODEL_UNAVAILABLE`；`settings.save` 已移除并返回 `UNKNOWN_ACTION`；`model.save` 拒绝 text、媒体能力新建 / 更新 revision、有 model ID 为 preview / 空为 not_configured。
- 媒体：4 个初始 Skills / Ark 档案只在首次 seed 写入（无迁移补种）；四类官方请求 body；凭据只按引用解析（store 优先 / env fallback），错误不包含 key；图像 / 音频同步下载，视频 / 3D 异步 pending → refresh → succeeded；failed / cancelled / expired；轮询未知状态、POST 响应错误 / 非 JSON、下载失败、输出缺少 URL；提示词 / 3D URL / 端点 / 模型 / 凭据 / 下载校验；media.generate 失败不提交记录，media.refresh 对非 pending 幂等；`GET /media/:id` 原始字节与 MIME / disposition。

**HTTP / 集成**

- GET snapshot（version 4，含运行态 `executionCatalog`）、POST action、GET export、GET media（图像 / 音频 / 视频 inline，3D attachment）；Content-Disposition、Content-Type、Content-Length 与缓存头；404 / 缺失媒体 ID 的映射。
- 405 + Allow、404、非法 JSON、空体、非对象、缺 type、type 非字符串、超 1 MiB、状态冲突 400/409、`StudioError` 的 500 保留消息、未知异常 500 + `console.error`。
- prefix route 元数据（`kind`、`path`、`auth: 'required'`）；`apiPath` 自定义与规范化；默认 root 的环境变量 / home 回退。

**客户端**

- 核心组件与图标全集；Modal 点击遮罩 / 关闭按钮 / Escape 关闭、Tab 与 Shift+Tab 焦点环绕、打开 / 恢复焦点、带 / 不带 footer。
- 新总览：无待办焦点空态、待确认、待修改、最近内容 / 动态、create 入口；活动未知类型回退。
- 内容库搜索、状态过滤、空结果清除、空库入口、每行打开。
- 新建选题：默认渠道、X thread、小红书勾选 / 取消、无渠道与自定义渠道、无项目 id / 请求失败 / 生成失败时保留弹窗与已建选题的「打开选题」路径、表单提交守卫。
- 母稿 / 渠道稿 / 确认弹窗成功与失败、取消关闭、失败保持弹窗。
- 详情页 idea / in_review / needs_changes / approved / exported；切换渠道；空 variant、空标题正文、空来源、缺失 review、无渠道、缺失导出记录；提醒级 review 的文案与 issue 归属回退；stale 标记、定位过期渠道、重新生成按钮的 busy / 错误 / 成功与 remainingStale 提示。
- 流程：下拉切换、改名称 / 步骤标题 / 岗位 / 指令、前四步调序、保存失败保持、无 workflow 空态、最近运行元信息；节点只读继承岗位环境 / Agent（选岗位即更新），确认没有节点级环境 / Agent 控件。
- Skill：选择切换、保存草稿、在 dirty 时发布禁用、标记「有未保存改动」、发布、回滚及回滚失败、本地预览成功 / 失败 / 无 trace、无 brief 时的默认样例、无 Skill、stable 历史、版本 note 回退。
- 岗位：新建、编辑、无岗位空态、缺少 tagline / description、关联不存在 Skill、超过 3 个 Skill / 工具计数、smoke / cancel；卡片环境 / Agent chips；环境 / Agent 下拉（默认 Agent、named preset、broken 禁用、保留不在目录的当前配置、切换环境清空 Agent）；提交 payload 带 `execution`。
- 模型与渠道：工作流执行环境区（DSH 当前宿主、目标环境、Agent Presets 默认 / 不可用、未连接提示）；`model.catalog` 加载中 / 空 / failure / 成功、目录弹窗保存与失败保持、媒体模型新建 / 编辑（仅 image / video / audio）、未知能力标签回退、渠道规则、未连接状态；无本地模板 / 引擎切换。
- 媒体 UI：选带「初始媒体」的 Skill 时隐藏本地预览、出现「生成媒体」；弹窗默认 prompt / 口播文本 / 3D 参考图 URL；空值 / 缺 URL / 无模型时的禁用或提示；media.generate 提交、`<img>` / `<video controls>` / `<audio controls>` / 3D ZIP 结果、规格文案、真实下载链接、历史切换；pending 时自动 refresh、完成后清理定时器；刷新失败保留错误状态；API 不返回 mediaUrl 时 fallback 路由。
- App：加载 / 失败 / 重试、全部页面导航、刷新、默认 API（stub 全局 fetch）、无 `__api` 注入、未知 view 回退、异步卸载后回调、非 Error / 空 Error 文案回退、toast 自动消失、顶栏 `DSH 模型` pill、真实引擎端到端闭环。

## 5. 真实窗口 / 真实模型端到端验证（不是自动化测试）

### 5.1 整站真实产品验收（上一轮，2026-12-17 01:42–02:01 CST；记录旧 JSON-only 导出）

- **真实 DSH 文本模型闭环**：在真实 DSH Desktop 窗口中用已保存的 `ark / deepseek-v4-1-flash-261214` 配置新建「把复杂工作做简单」（小红书 + X），约 15 秒完成首次生成，规则审稿 100 / 0 issues，两篇渠道稿非 stale；首次 usage `1183 / 1832 / 3015`。改母稿后 `needs_changes`、`masterRevision 2`、两篇均 stale、50 分；只重生成小红书（约 12 秒）后剩 X stale、75 分；再重生成 X（约 13 秒）后回到 `in_review`、0 issues、100 分，最终 usage `1600 / 2373 / 3973`。这些数字来自 CUA 单次观察与真实 Host 快照，不是基准。
- **人工确认 → 导出 → 下载 → 哈希**：真实 UI 填写备注后确认，导出 `export_0033e7315bd0`；通过真实保存面板下载 `export_0033e7315bd0.json` 到磁盘。文件 13,322 B、SHA-256 `1672594f…f989fec`，`generator: dsh-llm`、`formatVersion: 1`；从包内去掉 `contentHash` / `generator` 后重算 SHA-256 与 `contentHash` 一致。PDF / 截屏之外的可核对原件在 [`docs/evidence/acceptance/export_0033e7315bd0.json`](evidence/acceptance/export_0033e7315bd0.json)，索引见 [`docs/evidence/acceptance/README.md`](evidence/acceptance/README.md)。
- **真实管理与规则路径**：Skill「母稿结构」草稿保存（stable 不动）→ 发布 stable v2 → 回滚 v1（versions 保留 [1,2]）；创作流改名保存 r2 → 恢复 r3；岗位「调研编辑」加工具 r4 → 恢复 r5；Seedream 5.5 名称改「（验收）」r2 → 恢复 r3（模型 ID / 端点 / 凭据引用未改）；真实切换 local 并生成「本地模板验收：内容闭环清单」（100 分），再切回 DSH。本地项目上验证「退回修改 → 重新审稿」与 21 字标题触发 `title_too_long`（75 分）→ 恢复后 100 分。
- **真实发现并修复**：导出后 `下载 JSON 内容包` 的 `<a>` 被 `.cs-shell a` 颜色规则压成黑底黑字不可见 → `.cs-shell a:not(.cs-btn)` + design-contract 回归；长内容详情滚动后切页仍保留旧 scrollTop、页头被截掉 → `.cs-scroll` 在 `view / projectId` 变化时复位 + `client-app` 回归。两次修复后重新 build、重载插件并在真实窗口复验（`acceptance-exported.png`、最新 `capabilities.png`）。
- **范围**：整站旅程真实写入了 profile 的 2 个项目与 revision 历史；未由本轮真实覆盖的模型失败 / 超时 / 非法 JSON、其他模型 / 供应商、新建 / 删除对象、窄屏 / 深色 / 英文 / VoiceOver / 纯键盘、成本与 SLA，见 [evidence/acceptance/README.md](evidence/acceptance/README.md) 与 `docs/UI-ACCEPTANCE.md`。这一节不能替代下面四类媒体专项的真实调用证据，也不能反过来说媒体已验证而文本仍未验证。

### 5.2 发布稿导出真实验收（上一轮，2026-12-17 02:29 CST；历史）

> 历史记录。下面「媒体库产物未绑定到项目渠道」的描述已被 5.3 的资产闭环真实验收取代；其余路径与文件证据仍有效。

- **旧记录兼容**：重新 build 并应用插件后，真实窗口打开上一轮的已导出项目 `把复杂工作做简单`（`export_0033e7315bd0`，记录没有 `publishFiles`）。详情页显示「校验记录 v1」与「这是旧版 JSON 导出，没有可直接复制的发布稿。再次确认后可生成 TXT 发布文件。」，只提供下载 JSON 校验包；没有把旧 JSON 说成发布稿。
- **重新确认生成发布稿**：在真实 UI 编辑小红书渠道稿标题加「（复验）」保存（状态 `in_review`、旧确认 / 导出引用清除），再恢复原标题保存；点「确认通过」并填写「发布稿复验：确认渠道稿件中的标题、正文与标签。」锁定版本。点「导出发布文件」后 Host 写出 `export_3c57eba84cbf`（v2、`generator: dsh-llm`）：新 JSON 校验记录 13,306 B、SHA-256 `6cc8e86a…76b26`，`contentHash` 重算一致；三个 TXT 元数据的字节数与磁盘一致。
- **真实下载与可复制性**：真实窗口右栏显示「发布文件 v2 · 2 个渠道」、小红书 `TXT · 1669 字节`、X thread `TXT · 1038 字节`、发布清单 `TXT · 1175 字节`；逐个点击 `AXLink` 并经 macOS 保存面板保存到 Downloads，再逐字节复制到仓库并核对与 Host 文件完全相同。小红书 TXT 标题 15 字、正文 464 字 + 4 个标签（`#效率 #团队协作 #时间管理 #工作方法`，各仅 1 次）；X thread 标题 22 字、正文 266 字，已有 `#工作方法 #团队协作`，每个只出现 1 次、没有重复追加；发布清单含版本 / 确认信息 / 各渠道字数与标签数 / 复制步骤 / 不自动发布且不含未绑定媒体文件的说明。文件、SHA-256 与下载过程见 [`docs/evidence/publish-export/README.md`](evidence/publish-export/README.md)，真实窗口截图为 `acceptance-publish-files.png`（30 张之一）。
- **范围**：发布稿导出只是把已确认渠道稿变成可人工使用的 TXT；不会自动登录或发布到任何平台。媒体库产物未绑定到项目渠道，不能假装已有多媒体投稿包；平台特定格式 / 长度二次校验也没有做。上面的真实路径只覆盖 DSH 文本项目两个渠道与一个清单；完整限制见 [发布稿导出证据](evidence/publish-export/README.md)。

### 5.3 资产闭环真实验收（上一轮，2026-12-17 09:58–10:08 CST）

- **真实窗口操作**：`pnpm build` 后经 `plugin_manager` 禁用再启用 `include:creator-studio`（`application: applied`，`warnings: []`）。在真实 DSH Desktop `0.3.0-rc.2` 窗口进入「自媒体工作台」→ 总览（指标 / 五列看板 / 旧版 JSON 兼容）→ 素材库（4 个真实 succeeded 素材、四类预览与类型计数）→ 对图像、音频、视频依次点「用于项目」挂到已确认的本地模板项目 `prj_ea1b0723dc1d` 的小红书图文渠道 → 素材库显示全部使用位置 chips → 从使用位置 chip 打开详情（待确认，渠道素材 3）→「确认通过」填写备注 `资产闭环复验：确认渠道稿与三份绑定素材（图像 / 音频 / 视频）。` →「导出发布包」→ 详情显示发布包 v1 / 1 个渠道 / 3 个素材与 TXT / 各素材字节数 → 点「下载完整发布包」经 macOS 保存面板写出 `export_a223a37e4a67-publish-pack.zip`。
- **真实文件核对**：ZIP 12,984,603 B，SHA-256 `d97509b970c17fa7983240932a6e5901d46c2394df74df35157a0abe5e0d58a8`；`unzip -t` 无错误，6 个条目（manifest 1,497 B、小红书图文 TXT 884 B、PNG 4,762,637 B、WAV 1,909,070 B、MP4 6,300,868 B、JSON 8,645 B）。解压三份素材与真实 profile `media/` 源文件 SHA-256 逐项一致；JSON `contentHash` 重算一致（`6938e1c5…7227c0`），`generator: studio-local-template-engine`；manifest 列出三份素材及类型、确认时间与备注。旧导出 `export_3c57eba84cbf`（v2）与 `export_0033e7315bd0`（v1，无 `publishFiles`）保留，新导出为 `export_a223a37e4a67`（v1）。真实 profile 的 `prj_ea1b0723dc1d` 现有 3 条 attachments，状态 exported。
- **真实窗口页面证据**：本轮重截总览（导出后最终态）、内容库列表 / 看板、详情渠道素材 / 导出面板、素材库默认 / 挂载后、创作流、岗位、Skill 筛选、模型与渠道首屏，共 11 张新 `acceptance-*.png`；逐页判定与未验证范围见 `docs/UI-ACCEPTANCE.md`，小型文本证据 / ZIP 清单 / 哈希 / 真实操作流程见 [`docs/evidence/asset-loop/README.md`](evidence/asset-loop/README.md) 和 manifest。本轮未发起新的方舟生成调用；未验证自动发布、平台排版、手动素材排序 / 角色或上传。

### 5.4 真实媒体专项（上一轮，2026-12-17 01:19–01:26 CST）

- **真实 DSH 页面与 4 次真实媒体调用**：2026-12-17 01:19–01:26（Asia/Shanghai）在 DSH Desktop `0.3.0-rc.2`（1512×874、浅色、简体中文）的真实窗口内，经侧栏「自媒体工作台」→ Skill → 对应初始媒体 Skill →「生成媒体」→ 点击「生成图像 / 生成视频 / 生成音频 / 生成 3D」。真实 profile 的 `studio.json` 是 v3；四类能力都返回 succeeded 并写入 `media/`；DSH 凭据 `ARK_API_KEY` 解析成功。点击到界面出现「生成完成」的观察耗时、规格与产物校验如下（均为同一窗口内端到端，不是接口探针）：

  | 能力 | 模型 | 初始模型 / Skill | 观察耗时 | 产物（已用系统工具复核） |
  | --- | --- | --- | ---: | --- |
  | 图像 | `doubao-seedream-5-5-261028` | Seedream 5.5 | 14.7 s | PNG 2496×1664，4,762,637 B |
  | 视频 | `doubao-seedance-2-5-flash-261115` | Seedance 2.5 Flash | 49 s | MP4 H.264 1280×720 + AAC，5.056 s，6,300,868 B |
  | 音频 | `doubao-seed-audio-1-5-261128` | Seed Audio 1.5 | 32 s | WAV 2ch 44.1 kHz Int16，10.701 s，1,909,070 B（usage duration_ms 10760） |
  | 3D | `doubao-seed3d-2-0-260328` | Seed3D 2.0 | 268 s | ZIP 19,987,599 B；含 OBJ 56,874,328 B、MTL 680 B、diffuse PNG 5,676,439 B |

  任务 ID（真实方舟返回）：视频 `cgt-20261217011942-7cwx9`、3D `cgt-20261217012156-7k4mj`；3D 使用了先前由 Seedream 5.5 真实生成的公网参考图 URL（签名 URL 不写入仓库）。成功记录里分别保存了 `taskId` / `usage`；图像 `usage.output_tokens = 16224`，视频 `total_tokens = 108900`，3D `total_tokens = 30000`。四个产物与脱敏 manifest（不含任何密钥 / 签名 URL）复制在 `docs/evidence/media/`，SHA-256 与提示词见该目录；当时真实窗口截图 16 张（11 张既有重截 + 5 张媒体新增），加上整站验收与发布稿导出专项现共 30 张，逐页评估在 `docs/UI-ACCEPTANCE.md`。
- **UI / 数据层验证**：真实窗口确认选中初始媒体 Skill 时显示「初始媒体 · 图像 / 视频 / 音频 / 3D」、官方文档链接、四类结果卡（图像 `<img>`、视频 / 音频 controls、3D ZIP 文件包）、规格 / 大小 / 下载 / 历史记录；视频与 3D 点击后显示「正在生成」并自动刷新到完成，音频 / 图像同步成功。真实 profile 的 v2 → v3 加载写回已发生；旧岗位工具文案迁移在真实 profile 验证。凭据未落盘：只看到引用名 `ARK_API_KEY`，`studio.json` 无密钥值、`media/` 无密钥；仓库不包含带签名的临时地址。
- **历史只读目录验证（已被 5.1 补证）**：媒体专项轮点击「选择模型」时 `model.catalog` 实际返回 `ark` / `deepseek-v4-1-flash-261214`，但当时没有保存、没有调用 `llm.stream`，所以那一轮只能声称目录读取已验证。整站验收使用真实 UI 保存的同一模型配置完成了 3 次真实 DSH 生成、usage、两篇渠道稿过期 / 重生成、确认与导出下载（见 5.1）；不能再把此处旧句当作当前状态。
- **历史只读验收**：较早一轮在 DSH Desktop 中只读浏览并截图总览、内容库、内容详情、创作流、岗位、Skill、本地预览、新建选题弹窗、模型与渠道、DSH 文本模型选择弹窗，未写真实 profile；本轮已用真实媒体生成数据和旧岗位文案迁移重截了受影响的总览 / 岗位 / Skill / Skill 本地预览 / 模型与渠道 / 文本模型选择弹窗，并新增媒体 Skill 与四类生成弹窗。
- **未做视觉验收的范围**：窄屏 / 移动宽度、深色（当前已固定浅色，没有深色模式）、英文 UI、VoiceOver / 纯键盘人工遍历、逐项 WCAG AA 对比度测量。响应式断点仅由 CSS 与单测约束。
- **无跨机器 / 低端设备的性能测试**；上面的真实媒体耗时是本机单次观察值，不是 SLA / 均值 / p95，也没有并发、取消、重试或成本测试。`pnpm bench` 经 DSH 文本路径与测试专用确定性 bridge，数据来自本机 JSON 文件持久化。
- 没有对 DSH `0.3.0-rc.2` 之外的版本做兼容性测试；`llm.stream` / `modelController.catalog` / `credentials.resolve` 的外部行为仅依据该版本实际服务与本地 fake 测试。真实火山方舟调用只覆盖四个初始 Skills 的固定参数；其他模型 / 参数 / 供应商兼容性未验证。
- 没有浏览器自动化测试（Playwright 等）；客户端交互由 jsdom + Testing Library 驱动。真实窗口只验收了桌面宽度。

### 5.5 移除本地模板复验（上一轮，2026-12-17 10:27–10:32 CST；历史）

- **真实窗口操作**：`pnpm build` 后经 `plugin_manager` 禁用再启用 `include:creator-studio`（`application: applied`，`warnings: []`），在 DSH Desktop `0.3.0-rc.2` 真实窗口进入「模型与渠道」、总览与历史项目详情。模型与渠道页「文本模型」区只有一张 DSH 模型卡（`deepseek-v4-1-flash-261214 · ark`、当前、更换模型），不再有「本地模板」卡 /「使用本地模板」/「使用此模型」/ 双引擎切换；顶栏 pill 为 `DSH 模型`。总览 KPI / 看板 / 3 个发布包与历史项目《本地模板验收：内容闭环清单》的 3 条渠道素材、审稿 100、导出 v1 保持可读；详情 generation 标签显示「旧版生成」。截图：`docs/screenshots/acceptance-models-channels.png`（重截）、`acceptance-workbench.png`（重截）、`acceptance-legacy-content.png`（新增，共 42 张）。
- **真实 profile 迁移**：加载后 `studio.json` 的 `settings.generationEngine = 'dsh'`，`settings.textModel` 保持真实配置；`models` 为 4 个 Ark 媒体档案，`model-local-text` 已移除；旧项目 / run 的 `local` 归一化为 `legacy`，项目、确认、导出与媒体记录未改动。未新建 / 删除项目，未发起新的文本或媒体模型调用（避免费用）；模型请求走 DSH bridge 的行为由 `test/model-workflow.test.ts` 等确定性测试覆盖。
- **范围**：该轮不重做真实模型调用；不验证目录 / 输出 / bridge 失败的真实 UI 截图；窄屏 / 深色 / 读屏 / 全键盘仍不在真实窗口验收范围。逐页判定见 `docs/UI-ACCEPTANCE.md` 的「本地模板移除复验」。该轮数据已随本轮验收前重置，不再作为当前 profile 状态。

### 5.6 岗位执行环境 / Agent 绑定真实窗口验收（本轮，2026-12-17 10:48–10:59 CST）

- **重置与构建**：`pnpm build` 后，先备份并把旧开发 profile 目录移到 `/tmp/creator-studio-pre-environment-20261217-105447`（旧数据不迁移；备份不进入仓库），再经 `plugin_manager` 禁用并启用 `include:creator-studio`（`application: applied`，`warnings: []`）。插件在空的真实数据目录重新 seed v4；总览显示 3 个种子项目、0 个导出，最近动态从初始状态开始。
- **真实 DSH Agent Presets 读取**：真实窗口进入「模型与渠道」。页面顶部显示「工作流执行环境」区：`DSH`「当前执行宿主」，文案为「工作流始终在当前 DSH 中运行；DSH 按岗位的执行环境与 Agent 配置驱动执行。」；「岗位可绑定的目标环境」显示 DSH 已连接，Agent chips 为真实 `ctx.get('agentPresets')` 返回的 `standard`、`chat`、`ptc · 默认`、`minimal`、`cordis`。下方仍是单张 DSH 文本模型卡（新 seed 为「尚未选择模型」），无本地模板；截图 `acceptance-execution-environments.png`。
- **岗位编辑与真实保存**：岗位页六个岗位均显示 `DSH` 与 `默认 · ptc` 两个 chips。打开「编辑岗位 · 主编」，弹窗有 `岗位执行环境 = DSH`、`岗位 Agent = 默认 Agent · ptc`；原生选择菜单实际列出 `standard / chat / ptc / minimal / cordis`，选 `standard` 后点「保存岗位」，toast「岗位已更新为新 revision。」，卡片更新为 `DSH` / `standard`。读取真实 `~/.dsh/creator-studio/studio.json`：`version = 4`，`role-editor.revision = 5`，`role-editor.execution = { environmentId: 'dsh', agentId: 'standard' }`，所有岗位都有 `execution`，文件中没有 `executionCatalog`。重新打开同一岗位的编辑弹窗仍为 `standard`，证明已保存并读回。截图 `acceptance-roles-execution.png`、`acceptance-role-editor-execution.png`。
- **工作流只读继承**：进入「创作流」，步骤列表显示「主编 · DSH」等岗位 + 继承环境；选中「02 母稿起草」，右侧仅保留岗位 select（`主编`），下方只读「执行绑定（继承自岗位「主编」）」显示 `DSH` 与 `standard`，没有节点级环境 / Agent 输入。截图 `acceptance-workflow-execution.png`。步骤仍只引用岗位；真实调度未执行（本轮没有点生成、没有发起任何真实文本 / 媒体模型调用，也未创建 Agent Session）。
- **范围**：验证了目录读取、岗位选择 / 保存 / 持久化、工作流只读继承、模型页说明与降级文案的自动化路径；本轮真实窗口未制造目录断开 / 读列表失败 / 空列表 / broken 状态，也未验证窄屏、深色、读屏或纯键盘。失败与空目录边界见 `test/execution.test.ts`；逐页判定见 `docs/UI-ACCEPTANCE.md` 的「岗位执行环境与 Agent 绑定复验」。本轮新增五张截图（总览、模型与渠道、岗位、岗位编辑、创作流），已提交截图总数为 47。
- **证据摘录**：[docs/evidence/execution/acceptance.json](evidence/execution/acceptance.json)（真实 profile 的 `version / role.execution / revision` 与目录不落盘）与 [docs/evidence/execution/README.md](evidence/execution/README.md)（操作轨迹、截图清单、未验证范围）。

## 6. 复现提示

- 当前验证命令：`pnpm verify`；其中 `pnpm test:coverage` 已包含设计契约测试与 47 张截图的引用 / PNG 判定。岗位执行环境 / Agent 绑定迭代后已重新运行并记录数字（2026-12-17：21 files / 211 tests，行 98.36% / 语句 97.14% / 函数 96.82% / 分支 90.27%，bench 全部预算通过）；最终一次 `pnpm verify` 结果见提交前检查。
- 若变更 UI：先 `pnpm build`，再在真实 DSH 窗口中重载插件并重新截图；仅修改 `docs/screenshots/` 而没有在 `docs/UI-ACCEPTANCE.md` 写判定不算完成。
- 若变更模型 / 流程 / 执行环境逻辑：至少同步运行 `pnpm typecheck`、`pnpm test:coverage`，并更新本文件的用例分布与实测结果。当前只测最新 v4 结构，不写旧数据迁移测试；旧版本 / 缺字段结构应显式断言 `CORRUPT_STATE`。
- 自动化测试与基准不得使用真实 DSH profile；只使用 `mkdtemp` 临时目录。真实窗口 / 真实媒体调用会写入真实 profile 并产生第三方费用，只在用户明确授权验收时执行；不要提交任何包含 DSH 侧栏私人信息、账号、密钥值或带签名的临时媒体 URL 的截图 / 文档。真实调用复现前先确认 DSH 凭据引用可用与方舟额度足够；本次真实产物与脱敏 manifest 见 `docs/evidence/media/`。

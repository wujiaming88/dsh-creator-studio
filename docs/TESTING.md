# 测试与性能说明

本文档记录当前 v2 视觉 / v3 数据工作台的验证方式与实测结果。所有命令都在仓库根目录、Node v25.7.0 / darwin-arm64 上执行。包版本仍是 `0.1.0`，数据结构为 `version: 3`，新增四个可真实调用的火山方舟媒体 Skills 与本地媒体库。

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

本工作区的一次 `pnpm test:coverage` 与一次 `pnpm bench`（2026-12-17）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 | 17 | — |
| 测试用例 | 176 / 176 通过 | — |
| 行覆盖率 | **98.48%** | ≥ 98% |
| 语句覆盖率 | 97.06% | ≥ 95% |
| 函数覆盖率 | 98.45% | ≥ 95% |
| 分支覆盖率 | 91.28% | ≥ 90% |

覆盖率统计范围为 `src/**/*.{ts,tsx}`，排除 `*.d.ts`、`src/shared/types.ts`、`src/client/types.ts` 这些纯类型文件；`dist/` 不参与覆盖率统计（由 `pnpm build` 另验）。分支覆盖率比门槛高 1.28 个百分点，**不要删除测试或增加没有覆盖的防御分支**。门槛没有为了通过而降低。

### 测试文件分布

| 文件 | 用例 | 重点 |
| --- | ---: | --- |
| `test/studio.test.ts` | 20 | seed、v3 数据形态、v1 / v2 迁移、原子持久化、并发队列、生命周期、失效、校验、导出安全、Skill 版本与本地预览、岗位保存、损坏 / IO 状态、异常渠道 |
| `test/model-workflow.test.ts` | 17 | DSH bridge 的目录（modelController 优先 / list 降级 / failure）、流式 text-delta / usage / finish 错误 / 空响应 / 同步抛错；模型 prompt 含 workflow 指令 / 岗位 / stable Skill；严格 JSON 解析与规范化；错误不写回、不静默回退；真实引擎路径下的 DSH 生成 / 单渠道重生成；workflow.save 校验；model.catalog / text.save / save / settings.save；v1 迁移；导出带 workflow / generation / generator |
| `test/media-bridge.test.ts` | 18 | 火山方舟媒体桥（全部 fake fetch）：四类请求构造与端点 / 模型 / 凭据、图像 URL / b64、音频 URL / 时长、视频 / 3D 任务创建与 queued / running / pending / failed / cancelled / expired / succeeded 轮询、下载与 data URL、缺凭据 / resolve 失败 / endpoint 无效 / 网络错 / 非 JSON / 空结果 / 超时 / 未知状态 / 非法数据、usage 与宽高提取、不泄漏密钥 |
| `test/media-skills.test.ts` | 15 | v2 → v3 迁移与媒体库补种、旧占位槽移除、自定义模型 / Skill 保留、v3 同版本旧岗位文案刷新与持久化、四个初始媒体 Skills 与 Ark 档案、真实引擎的 media.generate / media.refresh（图像 / 音频 / 视频 / 3D 各路径）、pending → succeeded、failed、缺模型 / 缺凭据 / 非法 prompt / URL / 下载失败、任务刷新错误、活动与产物写盘、凭据引用编辑 |
| `test/workflow.test.ts` | 4 | 三个默认流程、六步运行记录在 idea、needs_changes、stale、in_review、approved、exported 下的派生 |
| `test/generator.test.ts` | 10 | 字数 / 截断 / 首句 helper、三个渠道与通用渠道、来源 URL、自定义限制、全部审稿错误码与提醒（含 stale_variant）、score / summary |
| `test/server.test.ts` | 6 | 真实 `node:http` 服务：snapshot（v3）、action、导出下载、真实媒体 `GET /media/:id`（inline / attachment / MIME / no-store / 404）、方法 / 路径 / JSON / 大小 / 状态错误、`StudioError` 500 映射、route 元数据 |
| `test/api-client.test.ts` | 4 | 同源 snapshot / action、URL 编码、错误 envelope、JSON 解析失败回退、网络错误、默认 API |
| `test/host-plugin.test.ts` | 5 | Host `apply` 路由注册 / 释放、`apiPath` 规范化、默认数据根、`DSH_PROFILE_DIR` 分支；可选 DSH 服务不存在时仍可注册 |
| `test/format.test.ts` | 6 | 状态标签、截断 / 预览、issue 计数、相对时间、阶段索引、LCS diff 与大输入退化 |
| `test/client-bootstrap.test.ts` | 2 | `__ModuleLoader__` 注册与 factory、DSH `slots.inject` / `register` 元数据 |
| `test/client-core.test.tsx` | 6 | 图标、徽章 / Avatar / 评分环、两种项目行、Modal 关闭 / 焦点环 / 表单提交、缺省文案回退 |
| `test/client-content.test.tsx` | 20 | 新总览各状态与空态、内容库搜索 / 过滤 / 空态、四个内容弹窗、生成失败保留已建选题与弹窗、详情页五种状态、过期渠道提示 / 定位 / 单渠道重生成 / remainingStale、失败 / 空字段回退、无渠道状态 |
| `test/client-studio.test.tsx` | 21 | 流程选择 / 编辑 / 调序 / 保存与失败、岗位创建 / 编辑 / 校验、Skill 选择 / 保存 / 发布 / 回滚 / 本地预览 / 失败保持、引擎切换、文本模型目录弹窗（加载 / 空 / 失败 / 保存 / 失败保持）、媒体模型新建 / 编辑与纯媒体能力校验、渠道规则 |
| `test/client-media.test.tsx` | 8 | 媒体 Skill 的「初始媒体」标记 / 隐藏本地预览 / 生成按钮；生成弹窗的默认值、空态、禁用态、提交 media.generate、四类真实元素（`<img>` / `<video>` / `<audio>` / 3D 文件包）、历史切换、自动轮询停在非 pending、刷新失败、3D URL、缺失模型提示 |
| `test/client-app.test.tsx` | 10 | 加载 / 失败重试、全部导航、刷新、默认 API、卸载后的异步回调、toast 错误与自动消失、真实引擎驱动的「新建 → 生成 → 确认 → 导出 → 下载」闭环 |
| `test/design-contract.test.ts` | 4 | DESIGN.md 必需章节与结构化 token；颜色 / 断点 / 布局与 `styles.ts` 的一致性；AGENTS / README 的截图门禁与 `design:check` 脚本；16 张已提交截图的 PNG 有效性与 `UI-ACCEPTANCE.md` 引用 |

### 关键集成验证

`test/client-app.test.tsx` 的闭环用例不是用固定 mock API：它在 jsdom 中创建真实的 `StudioEngine` 临时目录，并以 `ApiLike` 适配器（`engine.snapshot` / `engine.dispatch` / 导出 URL）注入 `App`。用例从 UI 新建选题，等待生成和状态更新，打开确认弹窗提交备注，再点击导出，最后断言出现下载链接、引擎快照中项目为 `exported`、`exports` 中有对应记录。这验证了 React 界面与 Host 领域逻辑的同构闭环（本地模板路径），而不仅是分段渲染。

`test/model-workflow.test.ts` 用 fake `LlmBridge` 驱动真实的 `StudioEngine`：模拟目录、模拟文本块 / usage / finish 错误，断言 DSH prompt 读取流程自动步骤、岗位指令和 stable Skill，模型 JSON 被规范化为母稿 / 渠道稿，单渠道重生成保留母稿，失败时项目和旧数据不被写回；同时验证 DSH 成功与失败路径均不静默回退。真实浏览器 / 真实模型调用不由这个测试替代。

`test/media-skills.test.ts` 用 fake `MediaBridge` 驱动真实的 `StudioEngine` 与临时目录：四个初始媒体 Skills 都能生成，真实产物地址被下载并写入 `<root>/media`，记录包含任务 / 格式 / 宽高 / 时长 / usage；刷新处理 pending → succeeded 与 failed；模型 / 凭据 / URL / 下载失败不提交成功状态；v2 → v3 迁移补齐初始库且保留用户自定义。`test/media-bridge.test.ts` 用 fake `fetch` 验证四类官方 REST 请求体、轮询状态机与凭据引用解析（缺凭据报 `MEDIA_CREDENTIAL_MISSING`，错误信息不泄露密钥）。这些是协议与产品路径的自动化约束，**不等同于真实火山方舟调用**；真实调用见下一节。

`test/server.test.ts` 用真实的 Node HTTP server 和 `fetch` 请求，验证了 JSON 错误 envelope、请求方法、1 MiB 上限、导出下载响应头、`StudioError` 映射与 `console.error` 路径，而不是只测 handler 函数的返回值。

`test/design-contract.test.ts` 是文档与实现之间的约束测试：读取 `DESIGN.md` 的 YAML front matter 语义 token、必需章节、断点与布局数值，与 `src/client/styles.ts` 的运行时声明核对；同时检查 `AGENTS.md` / `README.md` 的截图门禁引用与 16 张 `docs/screenshots/*.png` 的真实 PNG 签名和非空体积。它不替代视觉评审：视觉、层级和逐页判定仍必须看真实 DSH 截图并记录在 `docs/UI-ACCEPTANCE.md`。

## 3. 性能基准

`scripts/benchmark.ts` 用 `mkdtemp` 创建唯一临时目录，结束后删除，不会触碰真实 DSH profile。先在临时工作区 seed，再测量（全部走本地模板，不调用模型）：

1. 60 次 `snapshot.read`（小状态）；
2. 60 次 `project.create`（每次两个渠道）；
3. 60 次 `project.generate`（本地模板）；
4. 对前 30 个生成项目 `project.approve`，再 `project.export`；
5. 30 次 `readExport`（读取内容包文件）；
6. 30 次大状态 `snapshot.read.large`；
7. 60 次 `skill.debug`（纯本地预览）。

每次操作单独用 `performance.now()` 计时；p95 为升序样本中 `ceil(n * 0.95)` 位置的样本。脚本对每项 p95 做预算断言，任何一项超预算都会设置失败退出码。一次本机实测（63 个项目、30 个导出，数据集 `studio.json` 472.1 KiB）：

| 操作 | 次数 | 均值 (ms) | p95 (ms) | p95 预算 (ms) |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.10 | 0.11 | 100 |
| `project.create` | 60 | 1.11 | 1.51 | 150 |
| `project.generate` | 60 | 2.93 | 4.17 | 150 |
| `project.approve` | 30 | 4.43 | 4.98 | 100 |
| `project.export` | 30 | 4.79 | 5.13 | 250 |
| `export.read` | 30 | 0.15 | 0.31 | 100 |
| `snapshot.read.large` | 30 | 1.23 | 1.61 | 200 |
| `skill.debug` | 60 | 5.20 | 9.13 | 100 |

全部预算通过。数字会随机器、磁盘与 Node 版本变化，**不是跨机器 SLA**。本基准没有调用 DSH / 方舟模型，因此这些数字不包含也不代表真实模型推理延迟；`skill.debug` 测量的是本地字符与列表项统计；v3 数据集因新增 `media`（此基准初始为空）与命名字段略有变化。真实媒体调用的耗时另在下一节记录，不纳入 p95 预算。

## 4. 测试覆盖的场景清单

**数据 / 引擎**

- seed 只发生一次；重新实例化读取同一 `studio.json` 不重 seed；v3 seed 含 workflows / settings / 空 media 与 10 Skills / 5 models；v1 / v2 数据升级后保留项目、导出、Skill 历史并补齐模型 revision / updatedAt；v2 旧占位槽与未改旧岗位文案迁移，用户自定义内容保留；v3 同版本旧岗位文案会在仅文案变化时写回且不反复 bump revision。
- 两次 `init` / 多次并发 dispatch、`snapshot` 等待排队写入；同进程串行。
- 损坏 JSON / 结构不完整 → `CORRUPT_STATE`；读失败 → `IO_ERROR`；`errorMessage` / `StudioError` 默认 code。
- 创建 → 生成 → 确认 → 导出 → 读导出包；项目快照在导出包内仍为 approved；哈希、字节数、workflow / generation / generator 存在。
- 未确认导出、未批准、缺项目、非法状态、缺少 payload、未知 action、空 / 未知 / 重复渠道。
- 编辑母稿将所有 variants 标记 stale 并进入 needs_changes；逐渠道重生成逐一清 stale，remainingStale 正确，未全部清除不能确认；编辑渠道稿不清 stale；修好并通过 review 后回到 in_review；确认后编辑清 approval / exportId；导出后 review 不降级；退回修改、再次退回报错。
- variant 的正文 / 标签更新（补 `#`）、只改标题；idea 编辑不生成。
- Skill 发布版本递增、稳定版本与历史追加、重复发布失败、回滚上一稳定版、无历史回滚失败、保存草稿不动 stable、本地预览不改状态、草稿变化与未变化两种 trace。
- 岗位创建 / 更新 revision / 首字母 / 颜色 / 空字段回退 / 未知 Skill / 空名称 / 未指定名称 / 工具去重。
- 被篡改的导出文件名（`../evil.json`）被拒绝；异常渠道规则导致 `needs_changes`。
- DSH bridge：目录规范化 / 降级 / failure；流式 text-delta 与 usage 聚合；finish error / aborted、空响应、同步调用抛错；无 bridge；未选模型；模型输出非 JSON / 缺 thesis / body / variant；生成 / 单渠道重生成失败不写回、不回退本地；成功时写入 generation / usage / workflowSnapshot。
- 创作流：三个默认流程、保存改名称 / 步骤 / 岗位 / 指令；步骤 kind 重复 / 未知 / 缺失、引用未存在岗位、空标题 / 步骤非法均校验；revision 递增；旧项目流程快照不随流程编辑改变；运行记录读取新步骤标题。
- 模型配置：`model.catalog`；`model.text.save` 自动切 dsh；`settings.save` 切 local / dsh、缺模型 / 缺 bridge 报错；`model.save` 拒绝 text、媒体能力新建 / 更新 revision、有 model ID 为 preview / 空为 not_configured。
- 媒体：4 个初始 Skills / Ark 档案的幂等补种与不覆盖用户档案；四类官方请求 body；凭据只按引用解析（store 优先 / env fallback），错误不包含 key；图像 / 音频同步下载，视频 / 3D 异步 pending → refresh → succeeded；failed / cancelled / expired；轮询未知状态、POST 响应错误 / 非 JSON、下载失败、输出缺少 URL；提示词 / 3D URL / 端点 / 模型 / 凭据 / 下载校验；media.generate 失败不提交记录，media.refresh 对非 pending 幂等；`GET /media/:id` 原始字节与 MIME / disposition。

**HTTP / 集成**

- GET snapshot（version 3）、POST action、GET export、GET media（图像 / 音频 / 视频 inline，3D attachment）；Content-Disposition、Content-Type、Content-Length 与缓存头；404 / 缺失媒体 ID 的映射。
- 405 + Allow、404、非法 JSON、空体、非对象、缺 type、type 非字符串、超 1 MiB、状态冲突 400/409、`StudioError` 的 500 保留消息、未知异常 500 + `console.error`。
- prefix route 元数据（`kind`、`path`、`auth: 'required'`）；`apiPath` 自定义与规范化；默认 root 的环境变量 / home 回退。

**客户端**

- 核心组件与图标全集；Modal 点击遮罩 / 关闭按钮 / Escape 关闭、Tab 与 Shift+Tab 焦点环绕、打开 / 恢复焦点、带 / 不带 footer。
- 新总览：无待办焦点空态、待确认、待修改、最近内容 / 动态、create 入口；活动未知类型回退。
- 内容库搜索、状态过滤、空结果清除、空库入口、每行打开。
- 新建选题：默认渠道、X thread、小红书勾选 / 取消、无渠道与自定义渠道、无项目 id / 请求失败 / 生成失败时保留弹窗与已建选题的「打开选题」路径、表单提交守卫。
- 母稿 / 渠道稿 / 确认弹窗成功与失败、取消关闭、失败保持弹窗。
- 详情页 idea / in_review / needs_changes / approved / exported；切换渠道；空 variant、空标题正文、空来源、缺失 review、无渠道、缺失导出记录；提醒级 review 的文案与 issue 归属回退；stale 标记、定位过期渠道、重新生成按钮的 busy / 错误 / 成功与 remainingStale 提示。
- 流程：下拉切换、改名称 / 步骤标题 / 岗位 / 指令、前四步调序、保存失败保持、无 workflow 空态、最近运行元信息。
- Skill：选择切换、保存草稿、在 dirty 时发布禁用、标记「有未保存改动」、发布、回滚及回滚失败、本地预览成功 / 失败 / 无 trace、无 brief 时的默认样例、无 Skill、stable 历史、版本 note 回退。
- 岗位：新建、编辑、无岗位空态、缺少 tagline / description、关联不存在 Skill、超过 3 个 Skill / 工具计数、smoke / cancel。
- 模型与渠道：本地 / DSH 引擎切换、`model.catalog` 加载中 / 空 / failure / 成功、目录弹窗保存与失败保持、媒体模型新建 / 编辑（仅 image / video / audio）、未知能力标签回退、渠道规则、未连接状态。
- 媒体 UI：选带「初始媒体」的 Skill 时隐藏本地预览、出现「生成媒体」；弹窗默认 prompt / 口播文本 / 3D 参考图 URL；空值 / 缺 URL / 无模型时的禁用或提示；media.generate 提交、`<img>` / `<video controls>` / `<audio controls>` / 3D ZIP 结果、规格文案、真实下载链接、历史切换；pending 时自动 refresh、完成后清理定时器；刷新失败保留错误状态；API 不返回 mediaUrl 时 fallback 路由。
- App：加载 / 失败 / 重试、全部页面导航、刷新、默认 API（stub 全局 fetch）、无 `__api` 注入、未知 view 回退、异步卸载后回调、非 Error / 空 Error 文案回退、toast 自动消失、顶栏引擎 pill、真实引擎端到端闭环。

## 5. 真实窗口 / 真实模型端到端验证（不是自动化测试）

- **真实 DSH 页面与 4 次真实媒体调用**：2026-12-17 01:19–01:26（Asia/Shanghai）在 DSH Desktop `0.3.0-rc.2`（1512×874、浅色、简体中文）的真实窗口内，经侧栏「自媒体工作台」→ Skill → 对应初始媒体 Skill →「生成媒体」→ 点击「生成图像 / 生成视频 / 生成音频 / 生成 3D」。真实 profile 的 `studio.json` 是 v3；四类能力都返回 succeeded 并写入 `media/`；DSH 凭据 `ARK_API_KEY` 解析成功。点击到界面出现「生成完成」的观察耗时、规格与产物校验如下（均为同一窗口内端到端，不是接口探针）：

  | 能力 | 模型 | 初始模型 / Skill | 观察耗时 | 产物（已用系统工具复核） |
  | --- | --- | --- | ---: | --- |
  | 图像 | `doubao-seedream-5-5-261028` | Seedream 5.5 | 14.7 s | PNG 2496×1664，4,762,637 B |
  | 视频 | `doubao-seedance-2-5-flash-261115` | Seedance 2.5 Flash | 49 s | MP4 H.264 1280×720 + AAC，5.056 s，6,300,868 B |
  | 音频 | `doubao-seed-audio-1-5-261128` | Seed Audio 1.5 | 32 s | WAV 2ch 44.1 kHz Int16，10.701 s，1,909,070 B（usage duration_ms 10760） |
  | 3D | `doubao-seed3d-2-0-260328` | Seed3D 2.0 | 268 s | ZIP 19,987,599 B；含 OBJ 56,874,328 B、MTL 680 B、diffuse PNG 5,676,439 B |

  任务 ID（真实方舟返回）：视频 `cgt-20261217011942-7cwx9`、3D `cgt-20261217012156-7k4mj`；3D 使用了先前由 Seedream 5.5 真实生成的公网参考图 URL（签名 URL 不写入仓库）。成功记录里分别保存了 `taskId` / `usage`；图像 `usage.output_tokens = 16224`，视频 `total_tokens = 108900`，3D `total_tokens = 30000`。四个产物与脱敏 manifest（不含任何密钥 / 签名 URL）复制在 `docs/evidence/media/`，SHA-256 与提示词见该目录；真实窗口截图保存为 16 张 PNG（11 张既有重截 + 5 张媒体新增），逐页评估在 `docs/UI-ACCEPTANCE.md`。
- **UI / 数据层验证**：真实窗口确认选中初始媒体 Skill 时显示「初始媒体 · 图像 / 视频 / 音频 / 3D」、官方文档链接、四类结果卡（图像 `<img>`、视频 / 音频 controls、3D ZIP 文件包）、规格 / 大小 / 下载 / 历史记录；视频与 3D 点击后显示「正在生成」并自动刷新到完成，音频 / 图像同步成功。真实 profile 的 v2 → v3 加载写回已发生；旧岗位工具文案迁移在真实 profile 验证。凭据未落盘：只看到引用名 `ARK_API_KEY`，`studio.json` 无密钥值、`media/` 无密钥；仓库不包含带签名的临时地址。
- **真实文本模型仍是只读目录验证**：点击「选择模型」打开 DSH 文本模型弹窗时，`model.catalog` 实际返回 DSH 当前 `ark` / `deepseek-v4-1-flash-261214`；随后没有保存选择、`settings.textModel` 保持 `null`、没有在真实窗口执行 `llm.stream`。因此真实目录读取已验证；真实 `llm.stream` 的端到端文本结果仍只由 fake bridge 的引擎测试覆盖，不能声称已在真实窗口完成文本模型生成。本次没有在真实 profile 执行新建选题、保存流程、确认或导出；这些写入闭环仍由 `test/client-app.test.tsx`（真实 `StudioEngine` 临时目录）与 `test/server.test.ts`（真实 HTTP + 导出下载）覆盖验证。
- **历史只读验收**：较早一轮在 DSH Desktop 中只读浏览并截图总览、内容库、内容详情、创作流、岗位、Skill、本地预览、新建选题弹窗、模型与渠道、DSH 文本模型选择弹窗，未写真实 profile；本轮已用真实媒体生成数据和旧岗位文案迁移重截了受影响的总览 / 岗位 / Skill / Skill 本地预览 / 模型与渠道 / 文本模型选择弹窗，并新增媒体 Skill 与四类生成弹窗。
- **未做视觉验收的范围**：窄屏 / 移动宽度、深色（当前已固定浅色，没有深色模式）、英文 UI、VoiceOver / 纯键盘人工遍历、逐项 WCAG AA 对比度测量。响应式断点仅由 CSS 与单测约束。
- **无跨机器 / 低端设备的性能测试**；上面的真实媒体耗时是本机单次观察值，不是 SLA / 均值 / p95，也没有并发、取消、重试或成本测试。`pnpm bench` 全部走本地模板，数据来自本机 JSON 文件持久化。
- 没有对 DSH `0.3.0-rc.2` 之外的版本做兼容性测试；`llm.stream` / `modelController.catalog` / `credentials.resolve` 的外部行为仅依据该版本实际服务与本地 fake 测试。真实火山方舟调用只覆盖四个初始 Skills 的固定参数；其他模型 / 参数 / 供应商兼容性未验证。
- 没有浏览器自动化测试（Playwright 等）；客户端交互由 jsdom + Testing Library 驱动。真实窗口只验收了桌面宽度。

## 6. 复现提示

- 当前验证命令：`pnpm verify`；其中 `pnpm test:coverage` 已包含设计契约测试与 16 张截图的引用 / PNG 判定。
- 若变更 UI：先 `pnpm build`，再在真实 DSH 窗口中重载插件并重新截图；仅修改 `docs/screenshots/` 而没有在 `docs/UI-ACCEPTANCE.md` 写判定不算完成。
- 若变更模型 / 流程 / 迁移逻辑：至少同步运行 `pnpm typecheck`、`pnpm test:coverage`，并更新本文件的用例分布与实测结果。
- 自动化测试与基准不得使用真实 DSH profile；只使用 `mkdtemp` 临时目录。真实窗口 / 真实媒体调用会写入真实 profile 并产生第三方费用，只在用户明确授权验收时执行；不要提交任何包含 DSH 侧栏私人信息、账号、密钥值或带签名的临时媒体 URL 的截图 / 文档。真实调用复现前先确认 DSH 凭据引用可用与方舟额度足够；本次真实产物与脱敏 manifest 见 `docs/evidence/media/`。

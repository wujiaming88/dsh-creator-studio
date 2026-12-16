# 测试与性能说明

本文档记录当前 v2 工作台的验证方式与实测结果。所有命令都在仓库根目录、Node v25.7.0 / darwin-arm64 上执行。包版本仍是 `0.1.0`，数据结构为 `version: 2`。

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
| 测试文件 | 14 | — |
| 测试用例 | 134 / 134 通过 | — |
| 行覆盖率 | **98.17%** | ≥ 98% |
| 语句覆盖率 | 96.56% | ≥ 95% |
| 函数覆盖率 | 98.23% | ≥ 95% |
| 分支覆盖率 | 90.15% | ≥ 90% |

覆盖率统计范围为 `src/**/*.{ts,tsx}`，排除 `*.d.ts`、`src/shared/types.ts`、`src/client/types.ts` 这些纯类型文件；`dist/` 不参与覆盖率统计（由 `pnpm build` 另验）。分支覆盖率只比门槛高 0.15 个百分点，**不要删除测试或增加没有覆盖的防御分支**。门槛没有为了通过而降低。

### 测试文件分布

| 文件 | 用例 | 重点 |
| --- | ---: | --- |
| `test/studio.test.ts` | 20 | seed、v2 数据形态、v1 → v2 迁移、原子持久化、并发队列、生命周期、失效、校验、导出安全、Skill 版本与本地预览、岗位保存、损坏 / IO 状态、异常渠道 |
| `test/model-workflow.test.ts` | 17 | DSH bridge 的目录（modelController 优先 / list 降级 / failure）、流式 text-delta / usage / finish 错误 / 空响应 / 同步抛错；模型 prompt 含 workflow 指令 / 岗位 / stable Skill；严格 JSON 解析与规范化；错误不写回、不静默回退；真实引擎路径下的 DSH 生成 / 单渠道重生成；workflow.save 校验；model.catalog / text.save / save / settings.save；v1 迁移；导出带 workflow / generation / generator |
| `test/workflow.test.ts` | 4 | 三个默认流程、六步运行记录在 idea、needs_changes、stale、in_review、approved、exported 下的派生 |
| `test/generator.test.ts` | 10 | 字数 / 截断 / 首句 helper、三个渠道与通用渠道、来源 URL、自定义限制、全部审稿错误码与提醒（含 stale_variant）、score / summary |
| `test/server.test.ts` | 5 | 真实 `node:http` 服务：snapshot（v2）、action、导出下载、方法 / 路径 / JSON / 大小 / 状态错误、`StudioError` 500 映射、route 元数据 |
| `test/api-client.test.ts` | 4 | 同源 snapshot / action、URL 编码、错误 envelope、JSON 解析失败回退、网络错误、默认 API |
| `test/host-plugin.test.ts` | 5 | Host `apply` 路由注册 / 释放、`apiPath` 规范化、默认数据根、`DSH_PROFILE_DIR` 分支；可选 DSH 服务不存在时仍可注册 |
| `test/format.test.ts` | 6 | 状态标签、截断 / 预览、issue 计数、相对时间、阶段索引、LCS diff 与大输入退化 |
| `test/client-bootstrap.test.ts` | 2 | `__ModuleLoader__` 注册与 factory、DSH `slots.inject` / `register` 元数据 |
| `test/client-core.test.tsx` | 6 | 图标、徽章 / Avatar / 评分环、两种项目行、Modal 关闭 / 焦点环 / 表单提交、缺省文案回退 |
| `test/client-content.test.tsx` | 20 | 新总览各状态与空态、内容库搜索 / 过滤 / 空态、四个内容弹窗、生成失败保留已建选题与弹窗、详情页五种状态、过期渠道提示 / 定位 / 单渠道重生成 / remainingStale、失败 / 空字段回退、无渠道状态 |
| `test/client-studio.test.tsx` | 21 | 流程选择 / 编辑 / 调序 / 保存与失败、岗位创建 / 编辑 / 校验、Skill 选择 / 保存 / 发布 / 回滚 / 本地预览 / 失败保持、引擎切换、文本模型目录弹窗（加载 / 空 / 失败 / 保存 / 失败保持）、媒体模型新建 / 编辑与纯媒体能力校验、渠道规则 |
| `test/client-app.test.tsx` | 10 | 加载 / 失败重试、全部导航、刷新、默认 API、卸载后的异步回调、toast 错误与自动消失、真实引擎驱动的「新建 → 生成 → 确认 → 导出 → 下载」闭环 |
| `test/design-contract.test.ts` | 4 | DESIGN.md 必需章节与结构化 token；颜色 / 断点 / 布局与 `styles.ts` 的一致性；AGENTS / README 的截图门禁与 `design:check` 脚本；11 张已提交截图的 PNG 有效性与 `UI-ACCEPTANCE.md` 引用 |

### 关键集成验证

`test/client-app.test.tsx` 的闭环用例不是用固定 mock API：它在 jsdom 中创建真实的 `StudioEngine` 临时目录，并以 `ApiLike` 适配器（`engine.snapshot` / `engine.dispatch` / 导出 URL）注入 `App`。用例从 UI 新建选题，等待生成和状态更新，打开确认弹窗提交备注，再点击导出，最后断言出现下载链接、引擎快照中项目为 `exported`、`exports` 中有对应记录。这验证了 React 界面与 Host 领域逻辑的同构闭环（本地模板路径），而不仅是分段渲染。

`test/model-workflow.test.ts` 用 fake `LlmBridge` 驱动真实的 `StudioEngine`：模拟目录、模拟文本块 / usage / finish 错误，断言 DSH prompt 读取流程自动步骤、岗位指令和 stable Skill，模型 JSON 被规范化为母稿 / 渠道稿，单渠道重生成保留母稿，失败时项目和旧数据不被写回；同时验证 DSH 成功与失败路径均不静默回退。真实浏览器 / 真实模型调用不由这个测试替代。

`test/server.test.ts` 用真实的 Node HTTP server 和 `fetch` 请求，验证了 JSON 错误 envelope、请求方法、1 MiB 上限、导出下载响应头、`StudioError` 映射与 `console.error` 路径，而不是只测 handler 函数的返回值。

`test/design-contract.test.ts` 是文档与实现之间的约束测试：读取 `DESIGN.md` 的 YAML front matter 语义 token、必需章节、断点与布局数值，与 `src/client/styles.ts` 的运行时声明核对；同时检查 `AGENTS.md` / `README.md` 的截图门禁引用与 11 张 `docs/screenshots/*.png` 的真实 PNG 签名和非空体积。它不替代视觉评审：视觉、层级和逐页判定仍必须看真实 DSH 截图并记录在 `docs/UI-ACCEPTANCE.md`。

## 3. 性能基准

`scripts/benchmark.ts` 用 `mkdtemp` 创建唯一临时目录，结束后删除，不会触碰真实 DSH profile。先在临时工作区 seed，再测量（全部走本地模板，不调用模型）：

1. 60 次 `snapshot.read`（小状态）；
2. 60 次 `project.create`（每次两个渠道）；
3. 60 次 `project.generate`（本地模板）；
4. 对前 30 个生成项目 `project.approve`，再 `project.export`；
5. 30 次 `readExport`（读取内容包文件）；
6. 30 次大状态 `snapshot.read.large`；
7. 60 次 `skill.debug`（纯本地预览）。

每次操作单独用 `performance.now()` 计时；p95 为升序样本中 `ceil(n * 0.95)` 位置的样本。脚本对每项 p95 做预算断言，任何一项超预算都会设置失败退出码。一次本机实测（63 个项目、30 个导出，数据集 `studio.json` 463.7 KiB）：

| 操作 | 次数 | 均值 (ms) | p95 (ms) | p95 预算 (ms) |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.09 | 0.13 | 100 |
| `project.create` | 60 | 2.17 | 3.80 | 150 |
| `project.generate` | 60 | 3.60 | 5.32 | 150 |
| `project.approve` | 30 | 4.63 | 5.95 | 100 |
| `project.export` | 30 | 5.05 | 6.34 | 250 |
| `export.read` | 30 | 0.18 | 0.37 | 100 |
| `snapshot.read.large` | 30 | 1.13 | 1.42 | 200 |
| `skill.debug` | 60 | 4.48 | 5.08 | 100 |

全部预算通过。数字会随机器、磁盘与 Node 版本变化，**不是跨机器 SLA**。本基准没有调用 DSH 模型，因此这些数字不包含也不代表真实模型推理延迟；`skill.debug` 测量的是本地字符与列表项统计；v2 数据集因多了 workflow / generation 快照而更大。

## 4. 测试覆盖的场景清单

**数据 / 引擎**

- seed 只发生一次；重新实例化读取同一 `studio.json` 不重 seed；v2 seed 含 workflows / settings；v1 数据升级后保留项目、导出、Skill 历史并补齐模型 revision / updatedAt。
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

**HTTP / 集成**

- GET snapshot（version 2）、POST action、GET export；Content-Disposition 与 JSON 附件内容；`Cache-Control: no-store`。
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
- App：加载 / 失败 / 重试、全部页面导航、刷新、默认 API（stub 全局 fetch）、无 `__api` 注入、未知 view 回退、异步卸载后回调、非 Error / 空 Error 文案回退、toast 自动消失、顶栏引擎 pill、真实引擎端到端闭环。

## 5. 不在自动化测试中的验证与真实窗口记录

- **真实 DSH 页面视觉验收不能用 jsdom 代替**。2026-12-17 在 DSH Desktop `0.3.0-rc.2`（1512×874 窗口、浅色、简体中文）中，通过 `plugin_manager` 将本插件 `include:creator-studio` 启用并应用到运行中的窗口（`application: applied`）。插件显示 v2 界面；真实 profile 的 v1 `studio.json` 在加载时升级为 v2，未报错。逐页只读浏览并截图：总览、内容库、内容详情、过期渠道未触发的详情下半屏、创作流、岗位、Skill、Skill 本地预览、新建选题弹窗、模型与渠道、DSH 文本模型选择弹窗。全部裁剪掉 DSH 外部侧栏后保存为 11 张 PNG，逐页评估在 `docs/UI-ACCEPTANCE.md`。
- **真实窗口模型相关只读验证**：点击「选择模型」打开 DSH 文本模型弹窗时，`model.catalog` 实际返回了 DSH 当前已配置的 provider / model（弹窗可见 `ark` 与 `deepseek-v4-1-flash-261214`）。随后点「取消」关闭，**没有保存选择、没有切换到 DSH 引擎、没有在真实 profile 发起模型生成或消耗模型调用**。因此真实目录读取已验证；真实 `llm.stream` 的端到端文本结果仍只由 fake bridge 的引擎测试覆盖，不能声称已在真实窗口完成。
- **真实窗口的写入边界**：截图验收只做了导航、读取、只读的 `model.catalog`、打开并取消弹窗；没有在用户 profile 中提交新建、保存流程 / 模型 / 设置、确认、导出或单渠道重生成（会真实写入被保留的 `data/creator-studio/`）。本地模板与模型路径的「新建 → 生成 → 确认 → 导出 → 下载」由 `test/client-app.test.tsx`（真实 `StudioEngine` 临时目录）与 `test/server.test.ts`（真实 HTTP + 导出下载）覆盖；模型生成成功 / 失败与单渠道重生成的宿主闭环由 `test/model-workflow.test.ts` 的 fake bridge 覆盖。
- **未做视觉验收的范围**：窄屏 / 移动宽度、深色（当前已固定浅色，没有深色模式）、英文 UI、VoiceOver / 纯键盘人工遍历、逐项 WCAG AA 对比度测量。响应式断点仅由 CSS 与单测约束。
- **无跨机器 / 低端设备的性能测试**；没有真实模型延迟、并发压测或成本测试。`pnpm bench` 全部走本地模板，数据来自本机 JSON 文件持久化。
- 没有对 DSH `0.3.0-rc.2` 之外的版本做兼容性测试；`llm.stream` / `modelController.catalog` 的外部行为仅依据该版本实际服务与本地 fake 测试。
- 没有浏览器自动化测试（Playwright 等）；客户端交互由 jsdom + Testing Library 驱动。真实窗口只验收了桌面宽度。

## 6. 复现提示

- 当前验证命令：`pnpm verify`；其中 `pnpm test:coverage` 已包含设计契约测试与 11 张截图的引用 / PNG 判定。
- 若变更 UI：先 `pnpm build`，再在真实 DSH 窗口中重载插件并重新截图；仅修改 `docs/screenshots/` 而没有在 `docs/UI-ACCEPTANCE.md` 写判定不算完成。
- 若变更模型 / 流程 / 迁移逻辑：至少同步运行 `pnpm typecheck`、`pnpm test:coverage`，并更新本文件的用例分布与实测结果。
- 测试与基准不得使用真实 DSH profile；只使用 `mkdtemp` 临时目录。真实窗口验收不要提交任何包含 DSH 侧栏私人信息、账号或模型密钥的截图。

# 测试与性能说明

本文档记录 **v0.2.0 / 数据 v5** 的验证方式与实测结果。命令均在仓库根目录、Node v25.7.0 / darwin-arm64 上执行；包版本见 [package.json](../package.json)，数据结构为 `version: 5`。产品内核、数据结构和边界见 [IMPLEMENTATION.md](IMPLEMENTATION.md)；真实窗口逐页判定见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；真实证据摘录见 [evidence/v02/](evidence/v02/README.md)。开发 / 发布流程见 [DEVELOPMENT.md](DEVELOPMENT.md)。

> 上一版（v0.1.3 / v4）的测试说明与真实窗口记录已不再代表当前实现，历史原文可通过 git 历史查看；[UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 保留了历史截图、逐页判定与历史验收段落。**不要用旧轮次的 211 tests / 21 files 等数字描述 v0.2.0。**

## 1. 一键验证

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`verify` 的四个阶段都带非零退出：`tsc --noEmit` → `pnpm build` → `pnpm test:coverage` → `pnpm bench`。

- 单元、集成与 UI 测试：`pnpm test`（Vitest 5.1.2，Node 环境为主，UI 测试文件使用 jsdom）。
- 覆盖率：`pnpm test:coverage`（V8 provider），报告输出到 `coverage/`（被 git 忽略）。
- 设计契约：`pnpm design:check`（`test/design-contract.test.ts`；`test:coverage` / `verify` 也会运行它）。
- 性能：`pnpm bench`（tsx 执行 `scripts/benchmark.ts`）。

## 2. 当前结果（v0.2.0，2026-12-17 21:57 CST）

最终 `pnpm verify`：**exit 0**（原始输出在 [evidence/v02/verify.txt](evidence/v02/verify.txt)）。

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 | **22 / 22** | — |
| 测试用例 | **232 / 232 通过** | — |
| 语句覆盖率（Stmts） | **96.54%** | ≥ 95% |
| 分支覆盖率（Branch） | **90.03%** | ≥ 90% |
| 函数覆盖率（Funcs） | **96.08%** | ≥ 95% |
| 行覆盖率（Lines） | **98.07%** | ≥ 98% |

覆盖率统计范围为 `src/**/*.{ts,tsx}`，排除 `*.d.ts`、`src/shared/types.ts`、`src/client/types.ts` 等纯类型文件；`dist/` 不参与覆盖率统计（由 `pnpm build` 另验）。**分支覆盖率距离门槛仅 0.03 个百分点**，新增防御分支时必须同时补用例，不要删测试或放宽 `vitest.config.ts`。

### 测试文件分布

| 文件 | 用例 | 重点（v0.2.0） |
| --- | ---: | --- |
| `test/agent-session.test.ts` | 10 | DSH 原生 Agent Session 桥：默认 / 指定 preset、隔离 cwd、systemPrompt 作用域、followup / whenIdle、增量 readEvents、usage 聚合、aborted / error / 空响应、缺失服务与清理。 |
| `test/model-workflow.test.ts` | 21 | 真实编排结构（fake AgentSession 桥）：research → master → adapt；岗位 / stable Skill / 渠道上下文进入 prompt；research 失败与 `max-tokens` 空文本、JSON 不规范、失败不写回；单渠道重生成只跑 adapt 并保留旧 trace；不传强制 `maxTokens`；不静默回退。 |
| `test/studio.test.ts` | 21 | v5 seed、严格数据校验、原子持久化 / 队列、生命周期、无渠道数字规则、渠道 CRUD + 引用保护、Skill CRUD / 草稿 / 发布 / 回滚、`skill.compare` 候选 / judge / 失败路径、岗位精简字段、流程复制 / 删除 / 快照、导出、旧结构拒绝。 |
| `test/client-studio.test.tsx` | 32 | 新 v5 管理 UI：流程只读继承、复制 / 删除；岗位精简编辑与 Agent preset；Skill 新建 / 编辑 / 删除、A/B 选择 / 评审开关 / 输出 / 错误、草稿 / stable 边界；自然语言渠道卡与编辑弹窗；模型目录 / 保存失败。 |
| `test/client-content.test.tsx` | 26 | 总览生产看板；**内容库只列表、无看板切换**；生成 / 编辑 / 确认 / 导出弹窗；详情状态、过期渠道、单渠道重生成、失败 / 空字段；素材挂载；旧记录兼容。 |
| `test/client-app.test.tsx` | 11 | 加载 / 重试 / 全导航 / 刷新 / 卸载异步 / toast；真实 `StudioEngine` + 测试确定性 Agent bridge 的「新建 → 生成 → 确认 → 导出 → 下载 ZIP / TXT」闭环。 |
| `test/media-bridge.test.ts` | 18 | 火山方舟媒体 REST（fake fetch）：四类请求、轮询、下载、失败、凭据引用、不泄密钥。 |
| `test/media-skills.test.ts` | 12 | 初始媒体 Skills / 4 个 Ark 档案、真实 `MediaBridge` fake 的生成 / 刷新 / 失败 / 产物写盘 / 凭据引用编辑。 |
| `test/execution.test.ts` | 9 | DSH Agent 目录桥、默认 Agent、`executionCatalog` 运行态快照不落盘、岗位 `execution` 保存 / 拒绝 / 旧结构拒绝。 |
| `test/server.test.ts` | 7 | 真实 `node:http`：snapshot（v5 + 运行态 `executionCatalog`）、action、导出 JSON / TXT / 素材 / ZIP、HTTP 方法 / 大小 / 错误 envelope。 |
| `test/host-plugin.test.ts` | 6 | Host `apply` 路由注册 / 释放、`apiPath` 归一化、默认数据根、DSH 服务注入（含真实 `agentPresets` 目录注入）。 |
| `test/generator.test.ts` | 10 | 种子 / fixture 内容构建（非产品可选引擎）与确定性规则审稿；确认不再产生渠道数字阈值问题。 |
| `test/workflow.test.ts` | 4 | 三个默认流程、固定六步顺序；idea / needs_changes / stale / in_review / approved / exported 下的六步运行记录与会话 trace 引用。 |
| `test/design-contract.test.ts` | 5 | DESIGN 语义 token / 运行时样式一致性、链接按钮规则、门禁引用、**51 张**已提交截图的 PNG 有效性及 `UI-ACCEPTANCE.md` 引用。 |
| `test/asset-loop.test.ts` | 4 | 渠道素材 attach / detach / 确认失效；导出的原件副本、manifest 与 ZIP；缺失原件的显式失败。 |
| `test/publish-export.test.ts` | 4 | TXT 导出元数据、标签合并 / 去重、manifest 摘要与素材行、确认时间回退。 |
| `test/publish-archive.test.ts` | 3 | stored ZIP 写入器：本地 / 中央目录 / EOCD、CRC32、UTF-8 文件名、确定性、非法路径与重名拒绝。 |
| `test/api-client.test.ts` | 4 | 同源 snapshot / action、导出 / ZIP URL、错误 envelope、JSON 解析失败回退、网络错误。 |
| `test/format.test.ts` | 6 | 状态标签、截断、issue 计数、相对时间、阶段索引、LCS diff 与大输入退化。 |
| `test/client-core.test.tsx` | 7 | 图标 / 徽章 / 评分环、项目行、Modal 焦点与表单、SegmentedControl / Switch。 |
| `test/client-bootstrap.test.ts` | 2 | `__ModuleLoader__` 注册 / factory 与 `slots.inject` 元数据。 |
| `test/client-media.test.tsx` | 10 | 媒体 Skill 与生成弹窗、四类元素预览、轮询、失败、素材库类型 / 已使用筛选 / 使用位置弹窗。 |

### 关键自动化验证

- **Agent Session 桥** (`test/agent-session.test.ts`) 用可控 fake `agents` / `agentPresets` 验证桥本身；`test/model-workflow.test.ts` 用 fake `AgentSessionBridge` 验证步骤编排与失败不写回；两者都不发起真实模型调用。真实窗口调用见第 4 节。
- **生成路径**：`research → master → adapt` 由三个真实 Agent Session 完成，trace 的 `sessionId / agentPreset / usage / durationMs` 写入 `project.generation.sessions` 与 `RunStep`。单渠道重生成只运行 adapt。`review` 始终是本地确定性 `evaluateProject`。
- **Skill A/B**：`skill.compare` 通过桥创建 A / B（+ 可选 judge）真实会话；测试覆盖候选版本存在性、同内容拒绝、judge 关闭、输出缺字段、调用失败不写活动；**不把模型评审当作绝对质量分**。
- **数据 v5 严格性**：v4 或缺少当前字段的结构被 `isStudioData` 拒绝并报 `CORRUPT_STATE`，不迁移、不写回旧数据。没有旧数据迁移测试。
- **UI 闭环**：`test/client-app.test.tsx` 在 jsdom 中用真实 `StudioEngine` 临时目录，经测试确定性 Agent bridge 走「新建 → 生成 → 确认 → 导出 → 读取 TXT / ZIP」；`test/design-contract.test.ts` 约束设计 token 与 51 张截图引用，但它不替代视觉评审。
- **无真实网络 / 真实 profile**：测试与基准只使用 `mkdtemp` 临时目录；`test/deterministic-model.ts` 仅测试 / 基准使用，不在 `src/` 或 `dist/` 中。真实产品文本生成只经 DSH Agent Session bridge，媒体才直连方舟固定接口。

## 3. 性能基准（v0.2.0 最终 verify）

`scripts/benchmark.ts` 用临时目录 seed 并注入测试确定性 Agent Session bridge；60 次快照、60 次新建、60 次生成（经真实 step 编排结构，不联网、不调用真实模型）、30 次确认、30 次导出、30 次读包、30 次大状态、60 次 `skill.compare`（`judge:false`）、30 次 `skill.meta.update`。每次单独用 `performance.now()` 计时，p95 为升序样本中 `ceil(n * 0.95)` 位置；任一超预算测失败。

一次最终本机实测：**63 个项目 · 30 个导出 · `studio.json` 590.8 KiB**。

| 操作 | n | 均值 (ms) | p95 (ms) | p95 预算 (ms) | 结果 |
| --- | ---: | ---: | ---: | ---: | --- |
| `snapshot.read` | 60 | 0.10 | 0.11 | 100 | PASS |
| `project.create` | 60 | 1.04 | 1.31 | 150 | PASS |
| `project.generate` | 60 | 3.44 | 5.25 | 150 | PASS |
| `project.approve` | 30 | 5.60 | 6.51 | 100 | PASS |
| `project.export` | 30 | 6.77 | 7.36 | 250 | PASS |
| `export.read` | 30 | 0.16 | 0.23 | 100 | PASS |
| `snapshot.read.large` | 30 | 1.48 | 1.73 | 200 | PASS |
| `skill.compare`（`judge:false`） | 60 | 5.72 | 6.36 | 250 | PASS |
| `skill.meta.update` | 30 | 5.66 | 6.45 | 100 | PASS |

全部预算通过。数字随机器 / 磁盘 / Node 版本变化，**不是跨机器 SLA**。这些路径经过 v0.2.0 的生成编排与 Skill 对比代码，但使用本地确定性测试 bridge，不包含真实模型推理延迟；真实的 33 / 26 / 27 秒会话耗时见下节，不计入 p95 预算。

## 4. 真实窗口 / 真实模型端到端验证（不是自动化测试）

### 4.1 v0.2.0 真实窗口验收（当前轮，2026-12-17 21:36–21:55 CST）

详见 [UI-ACCEPTANCE.md 的 v0.2.0 节](UI-ACCEPTANCE.md) 与 [evidence/v02/](evidence/v02/README.md)；这里只摘录可量化结果。

- **安装**：feature 临时构建 `.releases/_tmp/v02-feature-3/wujiaming88-dsh-creator-studio-0.2.0.tgz`，经 `plugin_manager install_bundle` 安装，`application: applied`、`warnings: []`。旧 v4 profile 先完整备份为 `~/.dsh/creator-studio.backup-v0.1.3-20261217-213414`（不迁移）；新 seed v5。**正式发布后的 main tag 安装冒烟另见 UI-ACCEPTANCE v0.2.0「复验记录」。**
- **模型选择**：真实窗口「模型与渠道」→「选择模型」→ DSH 目录弹窗 →「保存并启用」；`settings.textModel = { provider:'ark', model:'deepseek-v4-1-flash-261214', label:'deepseek-v4-1-flash-261214' }`。没有使用本地模板或一次性 LLM 回退。
- **真实生成**：新建《v0.2 真实 Agent 验收：让改写回到渠道语境》（小红书图文 + X thread）→「创建并生成」。项目 `prj_a6e5cb31157d` 进入 `in_review`；规则审稿 100、0 issues；母稿 1452 字，两 variant 1290 / 1086 字。`generation.sessions`：

  | 步骤 | 岗位 | DSH sessionId | preset | input / output / total tokens | durationMs |
  | --- | --- | --- | --- | --- | ---: |
  | research | 调研编辑 | `creator-studio-9a829d94-f0d9-423d-b272-90e674227878` | `ptc` | 32464 / 4392 / 36856 | 32861 |
  | master | 主编 | `creator-studio-957c7e6b-92a1-4c77-bf78-becdefb6ce97` | `ptc` | 34156 / 3764 / 37920 | 26011 |
  | adapt | 渠道写手 | `creator-studio-d7f17cb4-dbd1-47b0-80db-d49ddfe8ae4b` | `ptc` | 33732 / 5121 / 38853 | 27132 |

  合计 `100352 / 13277 / 113629` tokens；三个会话目录真实存在。真实 DSH session 日志中每步均 `turn/end: completed`、工具调用数 0。
- **真实发现并修复**：首次用旧 prompt + 强制 `maxTokens 2400` 时，默认 `ptc` 把调研当工程任务，反复调用工具（读本地文件、尝试建时间线），最后以 `turn/end: max-tokens` 结束且没有最终文本，UI 显示「初稿尚未生成」。修复：移除 research / master / adapt 与 A/B 的强制 `maxTokens`（由 DSH preset / 模型默认决定），prompt 明确内容生产任务、所需材料已给全、无需读取本地文件 / 调用工具。重新打包安装后第二次生成成功；失败样本保留在 `creator-studio-22096f15-…`，在最终 profile 7 个 session 目录中可辨认。
- **真实 Skill A/B**：对「来源核查」stable v1 vs 草稿执行测试任务，`DSH 评审` 开启 → 2 候选 + 1 评审会话（`16477d7a`、`d3d52146`、`2751d42d`）。UI 显示 token 总量 A `36184`、B `35260`、评审 `35853`；winner `tie`、A 9 / B 9；候选底部显示 DSH Session 短 id；`studio.json` 只新增一条活动，没有修改 Skill / 项目。详见截图 `skill-preview.png`、`v02-ab-verdict.png`。
- **真实 CRUD**：渠道「公众号深度长文」新建 r1 → 编辑上下文 r2 → 删除；Skill「验收用 · 三步提纲」新建 → 编辑名称 / 说明 → 删除；岗位「调研编辑」临时备注保存 → 恢复原文；创作流副本新建 → 删除。最终 3 渠道 / 10 Skill / 3 流程，无临时对象残留；6 个真实岗位，`role-researcher.revision = 3`。
- **本轮未覆盖**：真实媒体调用；v0.2.0 项目的真实确认 / 导出 / ZIP 下载（历史 v0.1.3 真实证据仍保留在下方旧记录与 UI-ACCEPTANCE 旧段）；跨执行环境 Claude Code / Codex；真实错误 / 超时 / 并发；窄屏 / 深色 / 读屏 / 纯键盘。不能把本轮文本生成验证当作媒体或平台发布验证。

### 4.2 历史真实验收索引（v0.1.3 及更早；不是 v0.2.0 当前结果）

以下轮次仍保留在 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 和 [docs/evidence/](evidence/) 中，用于解释媒体、发布包和资产闭环的历史证据；**v0.2.0 轮没有重新调用媒体模型，也没有重新做导出下载**。

- 2026-12-17 00:29–01:31：初始媒体专项，四类真实方舟调用成功（图像 / 视频 / 音频 / 3D）；产物、SHA-256 与脱敏 manifest 在 [evidence/media/](evidence/media/README.md)。
- 2026-12-17 01:42–02:01：v0.1.3 整站 DSH 文本闭环（真实 LLM stream 生成、编辑失效、逐渠道恢复、确认、导出下载）与 [evidence/acceptance/](evidence/acceptance/README.md)。
- 2026-12-17 02:29：发布稿 TXT / manifest 真实验收，见 [evidence/publish-export/](evidence/publish-export/README.md)。
- 2026-12-17 09:58–10:08：资产闭环真实窗口验收，见 [evidence/asset-loop/](evidence/asset-loop/README.md)。
- 2026-12-17 10:48–10:59：v0.1.3 的岗位执行环境 / Agent preset 读取与保存验收，见 [evidence/execution/](evidence/execution/README.md)；**那一轮真实的「逐节点 Agent 调度尚未接入」结论已被 v0.2.0 替代**。
- 2026-12-17 13:18–13:30：中文品牌名「雕龙阁」复验；无模型调用（历史截图保留在 `docs/screenshots/`，v0.2.0 同名重截 7 张）。

## 5. 复现与维护提示

- 验证命令：`pnpm verify`；本轮最终结果见 [evidence/v02/verify.txt](evidence/v02/verify.txt)（exit 0；22 files / 232 tests；coverage 96.54 / 90.03 / 96.08 / 98.07；bench 全过）。`pnpm design:check` 包含 **51 张**截图引用与 PNG 校验。
- 变更 UI：先 `pnpm build`，按 [DESIGN.md](../DESIGN.md) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 在真实 DSH 窗口重载、重截受影响页面并写判定；只改 `docs/screenshots/` 不写判定不算完成。
- 变更模型 / 流程 / Agent 逻辑：至少 `pnpm typecheck` 与 `pnpm test:coverage`；同步本文件、实现说明与真实窗口记录。不要重新引入一次性 LLM / 本地模板兜底、工具白名单或旧数据迁移。
- 自动化测试与基准不得使用真实 DSH profile；只用 `mkdtemp` 临时目录。真实窗口 / 模型调用会写入真实 profile 并产生第三方费用，只在明确授权的验收中进行；提交的截图 / 文档不得包含密钥、账号、带签名的临时 URL 或 DSH 侧栏私人会话名。真实 profile 数据不提交进仓库；证据只提交脱敏摘录。

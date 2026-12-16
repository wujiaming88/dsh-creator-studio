# 测试与性能说明

本文档记录 `v0.1.0` 的验证方式与当前提交的实测结果。所有命令都在仓库根目录、Node v25.7.0 / darwin-arm64 上执行。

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

本提交的一次 `pnpm verify`（2026-12-16）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 | 13 | — |
| 测试用例 | 109 / 109 通过 | — |
| 行覆盖率 | **99.04%** | ≥ 98% |
| 语句覆盖率 | 98.38% | ≥ 95% |
| 函数覆盖率 | 98.49% | ≥ 95% |
| 分支覆盖率 | 96.74% | ≥ 90% |

覆盖率统计范围为 `src/**/*.{ts,tsx}`，排除 `*.d.ts`、`src/shared/types.ts`、`src/client/types.ts` 这些纯类型文件；`dist/` 不参与覆盖率统计（由 `pnpm build` 另验）。未覆盖的少量行 / 分支主要是 Modal 无可聚焦元素时的防御分支、引擎对损坏状态的防御校验、以及部分经由页面标题入口触发的新建弹窗回调。门槛没有为了通过而降低。

### 测试文件分布

| 文件 | 用例 | 重点 |
| --- | ---: | --- |
| `test/studio.test.ts` | 20 | seed、原子持久化、并发队列、生命周期、失效、校验、导出安全、Skill 版本与本地预览（含未保存内容）、岗位保存、损坏 / IO 状态、异常渠道 |
| `test/workflow.test.ts` | 4 | 六步运行记录在 idea、needs_changes、in_review、approved、exported 下的派生 |
| `test/generator.test.ts` | 10 | 字数 / 截断 / 首句 helper、三个渠道与通用渠道、来源 URL、自定义限制、全部审稿错误码与提醒、score / summary |
| `test/server.test.ts` | 5 | 真实 `node:http` 服务：snapshot、action、导出下载、方法 / 路径 / JSON / 大小 / 状态错误、`StudioError` 500 映射、route 元数据 |
| `test/api-client.test.ts` | 4 | 同源 snapshot / action、URL 编码、错误 envelope、JSON 解析失败回退、网络错误、默认 API |
| `test/host-plugin.test.ts` | 5 | Host `apply` 路由注册 / 释放、`apiPath` 规范化、默认数据根、`DSH_PROFILE_DIR` 分支 |
| `test/format.test.ts` | 6 | 状态标签、截断 / 预览、issue 计数、相对时间、阶段索引、LCS diff 与大输入退化 |
| `test/client-bootstrap.test.ts` | 2 | `__ModuleLoader__` 注册与 factory、DSH `slots.inject` / `register` 元数据 |
| `test/client-core.test.tsx` | 6 | 图标、徽章 / Avatar / 评分环、两种项目行、Modal 关闭 / 焦点环 / 表单提交、缺省文案回退 |
| `test/client-content.test.tsx` | 19 | 总览各状态、内容库搜索 / 过滤 / 空态、四个内容弹窗、详情页五种状态、失败 / 空字段回退、无渠道状态 |
| `test/client-studio.test.tsx` | 14 | 创作流、岗位创建 / 编辑 / 校验、Skill 选择 / 保存 / 发布 / 回滚 / 本地预览（含当前编辑区未保存文本）/ 失败保持、权限 / 模型展示 |
| `test/client-app.test.tsx` | 10 | 加载 / 失败重试、全部导航、刷新、默认 API、卸载后的异步回调、toast 错误与自动消失、真实引擎驱动的「新建 → 生成 → 确认 → 导出 → 下载」闭环 |
| `test/design-contract.test.ts` | 4 | DESIGN.md 必需章节与结构化 token；颜色 / 断点 / 布局与 `styles.ts` 的一致性；AGENTS / README 的截图门禁与 `design:check` 脚本；9 张已提交截图的 PNG 有效性与 `UI-ACCEPTANCE.md` 引用 |

### 关键集成验证

`test/client-app.test.tsx` 的闭环用例不是用固定 mock API：它在 jsdom 中创建真实的 `StudioEngine` 临时目录，并以 `ApiLike` 适配器（`engine.snapshot` / `engine.dispatch` / 导出 URL）注入 `App`。用例从 UI 新建选题，等待生成和状态更新，打开确认弹窗提交备注，再点击导出，最后断言出现下载链接、引擎快照中项目为 `exported`、`exports` 中有对应记录。这验证了 React 界面与 Host 领域逻辑的同构闭环，而不仅是分段渲染。

`test/server.test.ts` 用真实的 Node HTTP server 和 `fetch` 请求，验证了 JSON 错误 envelope、请求方法、1 MiB 上限、导出下载响应头、`StudioError` 映射与 `console.error` 路径，而不是只测 handler 函数的返回值。

`test/design-contract.test.ts` 是文档与实现之间的约束测试：读取 `DESIGN.md` 的 YAML front matter 语义 token、必需章节、断点与布局数值，与 `src/client/styles.ts` 的运行时声明核对；同时检查 `AGENTS.md` / `README.md` 的截图门禁引用与 9 张 `docs/screenshots/*.png` 的真实 PNG 签名和非空体积。它不替代视觉评审：视觉、层级和逐页判定仍必须看真实 DSH 截图并记录在 `docs/UI-ACCEPTANCE.md`。

## 3. 性能基准

`scripts/benchmark.ts` 用 `mkdtemp` 创建唯一临时目录，结束后删除，不会触碰真实 DSH profile。先在临时工作区 seed，再测量：

1. 60 次 `snapshot.read`（小状态）；
2. 60 次 `project.create`（每次两个渠道）；
3. 60 次 `project.generate`；
4. 对前 30 个生成项目 `project.approve`，再 `project.export`；
5. 30 次 `readExport`（读取内容包文件）；
6. 30 次大状态 `snapshot.read.large`；
7. 60 次 `skill.debug`（纯本地预览）。

每次操作单独用 `performance.now()` 计时；p95 为升序样本中 `ceil(n * 0.95)` 位置的样本。脚本对每项 p95 做预算断言，任何一项超预算都会设置失败退出码。结果是一次本机实测（63 个项目、30 个导出的数据集，`studio.json` 315.1 KiB）：

| 操作 | 次数 | 均值 (ms) | p95 (ms) | p95 预算 (ms) |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.07 | 0.14 | 100 |
| `project.create` | 60 | 1.03 | 1.73 | 150 |
| `project.generate` | 60 | 2.48 | 3.65 | 150 |
| `project.approve` | 30 | 3.37 | 4.14 | 100 |
| `project.export` | 30 | 3.96 | 5.05 | 250 |
| `export.read` | 30 | 0.23 | 0.80 | 100 |
| `snapshot.read.large` | 30 | 0.82 | 1.34 | 200 |
| `skill.debug` | 60 | 3.47 | 4.23 | 100 |

全部预算通过。数字会随机器、磁盘与 Node 版本变化，**不是跨机器 SLA**。本实现没有调用 LLM，因此这些数字不包含也不代表真实模型推理延迟；`skill.debug` 测量的是本地字符与列表项统计。

## 4. 测试覆盖的场景清单

**数据 / 引擎**

- seed 只发生一次；重新实例化读取同一 `studio.json` 不重 seed。
- 两次 `init` / 多次并发 dispatch、`snapshot` 等待排队写入；同进程串行。
- 损坏 JSON / 结构不完整 → `CORRUPT_STATE`；读失败 → `IO_ERROR`；`errorMessage` / `StudioError` 默认 code。
- 创建 → 生成 → 确认 → 导出 → 读导出包；项目快照在导出包内仍为 approved；哈希与字节数存在。
- 未确认导出、未批准、缺项目、非法状态、缺少 payload、未知 action、空 / 未知 / 重复渠道。
- 编辑导致 `needs_changes`、修好后 `in_review`、确认后编辑清 approval / exportId、导出后 review 不降级、退回修改、再次退回报错。
- variant 的正文 / 标签更新（补 `#`）、只改标题；idea 编辑不生成。
- Skill 发布版本递增、稳定版本与历史追加、重复发布失败、回滚上一稳定版、无历史回滚失败、保存草稿不动 stable、本地预览不改状态、草稿变化与未变化两种 trace。
- 岗位创建 / 更新 revision / 首字母 / 颜色 / 空字段回退 / 未知 Skill / 空名称 / 未指定名称 / 工具去重。
- 被篡改的导出文件名（`../evil.json`）被拒绝；异常渠道规则导致 `needs_changes`。

**HTTP / 集成**

- GET snapshot、POST action、GET export；Content-Disposition 与 JSON 附件内容；`Cache-Control: no-store`。
- 405 + Allow、404、非法 JSON、空体、非对象、缺 type、type 非字符串、超 1 MiB、状态冲突 400/409、`StudioError` 的 500 保留消息、未知异常 500 + `console.error`。
- prefix route 元数据（`kind`、`path`、`auth: 'required'`）；`apiPath` 自定义与规范化；默认 root 的环境变量 / home 回退。

**客户端**

- 核心组件与图标全集；Modal 点击遮罩 / 关闭按钮 / Escape 关闭、Tab 与 Shift+Tab 焦点环绕、打开 / 恢复焦点、带 / 不带 footer。
- 总览的正常、只有待修改、只有待确认、无待办、无项目 / 无动态；活动未知类型回退。
- 内容库搜索、状态过滤、空结果清除、空库入口、每行打开。
- 新建选题：默认渠道、X thread、小红书勾选 / 取消、无渠道与自定义渠道、无项目 id / 请求失败 / 生成失败的处理、表单提交守卫。
- 母稿 / 渠道稿 / 确认弹窗成功与失败、取消关闭、失败保持弹窗。
- 详情页 idea / in_review / needs_changes / approved / exported；切换渠道；空 variant、空标题正文、空来源、缺失 review、无渠道、缺失导出记录；提醒级 review 的文案与 issue 归属回退。
- Skill：选择切换、保存草稿、在 dirty 时发布禁用、标记「有未保存改动」、发布、回滚及回滚失败、本地预览成功 / 失败 / 无 trace、无 brief 时的默认样例、无 Skill、stable 历史、版本 note 回退。
- 岗位：新建、编辑、无岗位空态、缺少 tagline / description、关联不存在 Skill、超过 3 个 Skill / 工具计数、smoke / cancel。
- 创作流：标准模板、所有内置角色映射、空运行记录、未知运行状态、缺失项目、空运行步骤、未绑定岗位回退。
- 模型与渠道：ready / preview / not_configured、未知能力标签回退、渠道规则。
- App：加载 / 失败 / 重试、全部页面导航、刷新、默认 API（stub 全局 fetch）、无 `__api` 注入、未知 view 回退、异步卸载后回调、非 Error / 空 Error 文案回退、toast 自动消失、真实引擎端到端闭环。

## 5. 不在自动化测试中的验证

- **真实 DSH 页面**的视觉验收不能用 jsdom 代替。本次在 DSH Desktop `0.3.0-rc.2`（1512×874 窗口、浅色主题、简体中文界面）中通过 `plugin_manager` 安装了本仓库（`application: applied`，`warnings: []`），并用 `cordis_inspect` 确认 `main` 与 `sidebar.panellist` 两个 slot 的 `creator-studio` occupant 均为 active。真实窗口中可见侧栏「自媒体工作台」，可打开总览并读取到首启 seed；已实际切换总览、内容库、创作流、岗位、Skill、模型与渠道六个页面，打开并关闭（未提交）新建选题与编辑母稿弹窗，查看待确认项目详情，执行只读的「刷新工作区」与「运行本地预览」。插件管理详情页实际显示了名称、中文描述、图标与 `preview.svg` 预览图。首轮修复后的频道选项换行与 100 分评分环、最终修复后的侧栏「待处理 / 待发布」徽标、单「确认通过」主入口、规则校验说明及 Skill 编辑区高度均在该窗口重新截图确认。最后在 Skill 编辑器写入未保存文本并运行本地预览，trace 与输出显示「当前编辑草稿（未保存）」、字符数和列表项数量，随后切换页面丢弃未保存编辑；没有写入真实 profile 的 Skill 或项目。此后按 `DESIGN.md` 的页面完成门禁，把 6 个页面与 3 个关键状态（内容详情、新建选题、Skill 本地预览）的裁剪截图提交在 `docs/screenshots/`，逐页评估与剩余问题记录在 `docs/UI-ACCEPTANCE.md`；截图评估本身不由自动化测试判断。
- **真实窗口的写入边界**：上面的真实窗口验收没有在用户 profile 中提交新建、保存、确认或导出（这些动作会真实写入 `data/creator-studio/`，本版本没有删除功能），只做了导航、读取、只读动作和打开后取消。完整「新建 → 生成 → 确认 → 导出 → 下载」链路由 `test/client-app.test.tsx`（真实 `StudioEngine`）与 `test/server.test.ts`（真实 HTTP + 导出下载）覆盖。真实窗口只验证了浅色；深色主题与英文界面切换未做视觉截图验收。响应式断点由样式与单元测试约束，实际窗口只验收了桌面宽度。
- 无跨机器 / 低端设备的性能测试；没有真实 LLM 延迟或并发压测，因为本版本没有这些能力。
- 没有对上游 DSH 0.3.0-rc.2 之外的版本做兼容性测试。
- 没有浏览器自动化测试（Playwright 等）；客户端交互由 jsdom + Testing Library 驱动。真实窗口只验收了桌面宽度，没有逐一做窄屏截图。

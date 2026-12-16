# AGENTS.md — 在 Creator Studio 仓库里工作

本文件面向在此仓库中工作的编码 Agent 与贡献者。产品面向简体中文用户；代码标识符、提交信息可用英文。涉及产品概念时，把人设 / 角色统一称为 **岗位 / RoleProfile**，不要引入 “Bot” 作为本产品概念（外部产品 “Grok Bot” 是专名，原样书写）。流程节点类型仍为 `agent`，字段名为 `roleProfile`（本实现未做流程图编辑器，见下）。

## 先看真实边界

- 当前版本是 **本地优先的 v0.1.0 MVP**，不是完整的 M2 设计稿。`docs/design/` 是早期产品与技术设计，包含尚未实现的能力、路线图与高保真示意；不要把它们写成“已实现”。
- 内容生成是 `src/host/generator.ts` 的**确定性本地模板引擎**，不是 LLM，也不调用 DSH Agent Session、工具、模型供应商或网络。
- 岗位与 Skill 当前只做本地配置管理，`buildContent` / `evaluateProject` 不读取它们，不要暗示发布或回滚会改变初稿或审稿。
- Skill 的「本地预览」只统计字符与以「-」开头的列表项，并返回 trace，是 `mode: 'local_preview'`；不是可读性评估、真实 Skill 执行或模型调试。预览可选读取当前编辑区尚未保存的 `content`，但绝不写入 Skill。
- 图片 / 视频模型槽在「模型与渠道」里显示为「未连接」；不要声称支持生成封面图或视频。
- 所有用户数据只保存在本地 DSH profile 下，不发送到外部。不要要求用户提供模型密钥，也不要加入偷偷的遥测。

## 设计与页面验收（强制）

- **唯一设计规范是根目录 [DESIGN.md](DESIGN.md)**；页面完成定义、截图证据和逐页判定在 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。新页面、改样式、改文案或改组件前先读这两份文件。
- **页面完成门禁**：页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 `DESIGN.md` 的评估记录。只跑过 jsdom / 测试、只看代码、或只有过期截图都不算完成；没有新截图与判定的页面，不得标记为完成。
- **每个受影响页面**在 `pnpm build` 后都要在真实 DSH 窗口重载并截图（裁掉 DSH 外部侧栏，保存到 `docs/screenshots/<page>.png`），逐项检查：正确性、视觉一致性、边界/错误/禁用态、可读与可访问性、能力边界文案。在 `docs/UI-ACCEPTANCE.md` 写下「通过 / 有条件通过 / 不通过」、剩余问题和未验证范围；有阻断或「不要」清单问题则修复后重新截图再判定。**全局 token / 共享组件变更必须重截所有受影响页面。**
- **全局生效**：颜色、阴影、字体等 token 只在 `src/client/styles.ts` 的 `.cs-shell` 顶部定义一次，页面只消费 `var(--cs-*)` 与共享 `.cs-*` 类；不要新建页面级主题、重复 hex、平行的按钮/卡片体系。修改设计规则时同步改 `DESIGN.md`、实现、`test/design-contract.test.ts` 与受影响页面截图。
- 截图只保留 Creator Studio 区域，不得包含 DSH 侧栏的私人会话名、账号或其他产品内容。当前截图验收环境是 DSH Desktop 浅色桌面 / 简体中文；深色、窄屏、英文 UI、键盘 / 读屏手测等未完成范围必须在验收记录里如实标出。
- 快速校验：`pnpm design:check`。它检查 DESIGN.md 结构、token 与 runtime 样式一致性、`AGENTS.md` / `README.md` 的门禁引用，以及九个已提交页面截图的评估引用；完整的 `pnpm verify` 也会运行它。

## 常用命令

环境：Node ≥ 22（本机验证用 v25.7.0）、pnpm 10、DSH 0.3.0-rc.2。

```bash
pnpm install
pnpm typecheck          # tsc --noEmit
pnpm test               # 功能测试
pnpm test:coverage      # 覆盖率门槛 + coverage/ 报告
pnpm design:check       # DESIGN.md 契约与已提交页面截图检查
pnpm bench              # 性能基准与 p95 预算
pnpm build              # esbuild -> dist/index.js, dist/client.js（dist 提交进仓库）
pnpm verify             # typecheck + build + test:coverage + bench，提交前必须全过
```

不要通过放宽 `vitest.config.ts` 的阈值来让 `verify` 变绿。当前门槛：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。如果确需调整，应在 PR 说明理由并保持行覆盖 ≥ 98%。

## 目录

| 路径 | 作用 |
| --- | --- |
| `src/index.ts` | Host 入口：读取 `studioRoot` / `apiPath`，注册 DSH webServer 前缀路由 |
| `src/host/studio.ts` | `StudioEngine`：状态、动作分发、文件持久化、导出读写 |
| `src/host/generator.ts` | 确定性草稿生成与自动审稿 |
| `src/host/workflow.ts` | 六步运行记录的派生 |
| `src/host/seed.ts` | 首次启动的示例数据、渠道 / Skill / 岗位 / 模型槽 |
| `src/host/server.ts` | Node HTTP handler、错误映射、1 MiB 请求限制 |
| `src/client/api.ts` | 浏览器端同源 API adapter |
| `src/client/factory.tsx` | React `App` 壳层、导航、toast、DSH slot 注册 |
| `src/client/pages-content.tsx` | 总览、内容库、内容详情、内容相关弹窗 |
| `src/client/pages-studio.tsx` | 创作流、岗位、Skill、模型与渠道 |
| `src/client/core.tsx` | 通用图标、徽章、Avatar、评分环、可访问 Modal 等 |
| `src/client/styles.ts` | 使用 DSH 主题 token 的内联样式表 |
| `src/client/format.ts` | 状态文案、相对时间、审稿徽章、diff 摘要 |
| `src/shared/` | 前后端共享类型与常量 |
| `scripts/build.mjs` | esbuild 构建：Host ESM + Client `__ModuleLoader__` IIFE |
| `scripts/benchmark.ts` | 性能基准脚本（临时目录，不碰真实 profile） |
| `test/` | Vitest 功能 / UI / 集成测试 |
| `docs/` | 使用与实现文档、设计稿副本、插件详情图 |

生成物 `dist/` 被提交以便直接作为 DSH 本地插件目录使用；改源码后必须重新 `pnpm build`（`pnpm verify` 已包含）。不要手改 `dist/` 内容。

## 架构不变量

1. **状态只通过 `StudioEngine.dispatch` 改变**。`snapshot()` 返回结构化克隆；`dispatch` 在内存队列中串行执行，先 clone 再应用、写盘成功后提交；失败不能污染当前状态。
2. **Host 是校验的最终关口**。UI 隐藏按钮只是体验，不能替代引擎校验。
3. **生命周期**：`idea → in_review | needs_changes → approved → exported`。确认只能从 `in_review` 且有 0 个硬问题；导出只能从 `approved`；修改母稿 / 渠道稿后重新审稿且清空确认与 `exportId`；`review` 不把 `approved` / `exported` 降级。
4. **审稿是确定性的**：硬问题阻塞确认，提醒不阻塞；`score = max(0, 100 - 25*errors - 5*warnings)`。不要偷偷引入随机模型或外部调用。
5. **Skill**：`draft` 与 `stable` 分离；`publish` 递增版本并追加 `stableHistory`；`rollback` 只能回到上一稳定版；`versions` 历史永不覆盖。不要把草稿保存写成直接改 stable。
6. **导出包**：JSON 文件写入 `<root>/exports/<exportId>.json`，记录 `contentHash` 与 `formatVersion: 1`；下载前必须经 `safeFilePart` 防路径穿越；已有导出记录不能覆盖。
7. **数据目录**：`studioRoot` 默认取 `DSH_PROFILE_DIR/data/creator-studio`，否则 `~/.dsh/creator-studio`。测试和基准必须用 `mkdtemp` 临时目录，不能写真实 profile。
8. **DSH 集成**：Host 入口 `inject = ['webServer']`，路由 `kind: 'prefix'`, `auth: 'required'`；Client 通过 `slots.inject('main', ...)` 与 `slots.inject('sidebar.panellist', ...)` 注册。主页面 key / 侧栏 id 都是 `creator-studio`。不要把应用挂到 `document.body`，不要用 iframe。
9. **主题**：样式使用 `--dsw-alias-*` token（带本地回退值），兼容浅色 / 深色；不要硬编码大面积颜色。样式以内联 `<style>` 随 React 组件卸载移除。
10. **可访问性**：Modal 要有 `role="dialog"`, `aria-modal`, 关联 `aria-labelledby`，支持 Escape、Tab 焦点环、关闭后恢复焦点、点遮罩关闭。新增弹窗沿用 `core.Modal`。

## 修改指引

- 新动作：在 `StudioEngine.applyAction` 添加 case，在 `StudioData` / `ActionRequest` 需要时扩展类型；补 Host 生命周期测试；在 UI 中调用时记得更新 snapshot / toast，并提供失败路径。
- 新页面：先读 `DESIGN.md` 与页面验收流程；接收 `snapshot` 与 `runAction`，所有按钮需要 loading / empty / error 或 disabled 状态；在 `factory.tsx` 的 `NAV_ITEMS` 与渲染分支接线；补 jsdom 测试；在真实 DSH 窗口截图并更新 `docs/UI-ACCEPTANCE.md` 后才算完成。
- 新生成 / 审稿规则：改 `generator.ts`，补单元测试；不要削弱既有错误码。`evaluateProject` 的 `issues` 顺序要稳定，便于 UI 测试与导出复现。
- 新文案：简体中文、短句、动词开头。状态徽章文案来自 `PROJECT_STATUS` / `RUN_STATUS`，不要在页面里散落硬编码同义状态。
- 修改后：`pnpm verify` 必须通过；更新 `README.md` / `docs/IMPLEMENTATION.md` / `docs/TESTING.md` 中受影响的事实（动作、阈值、限制、性能数字）；改了 UI 则同步 `DESIGN.md`（若规范变化）、`docs/screenshots/` 与 `docs/UI-ACCEPTANCE.md`。
- 提交前检查 `git status`：`dist/` 须为最新构建；不要提交 `coverage/`、`.studio-data/`、真实用户数据。`*.svg` 为原创资产（MIT），不要替换为无授权素材。
- 不提交任何模型密钥 / 账号凭据。当前实现不需要、也不应添加 `.env`。

## 何时必须说“未实现”

遇到下列主题，要明确说明当前边界，而不是给出愿望式描述：真实 LLM / DSH 会话、真实 Skill 调试、Agent Preset 编译、封面 / 视频生成、社交媒体发布、定时任务、多用户并发、成本账本、审计导出、内容历史版本、审批流多人协作。详见 [README](README.md) 的「已知限制」。

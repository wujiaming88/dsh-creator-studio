# 测试与验证（v0.3.0）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 工具回写证据见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。**自动化或 jsdom 通过不等于页面完成**。

## 1. 一键验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行：

1. `pnpm typecheck` — `tsc --noEmit`
2. `pnpm build` — esbuild → `dist/index.js`、`dist/client.js`
3. `pnpm test:coverage` — `vitest run --coverage`（含 `test/design-contract.test.ts`）
4. `pnpm bench` — 本地性能基准 + p95 预算

单独使用：`pnpm test`（不强制 coverage）、`pnpm design:check`（只跑设计契约）、`pnpm test:coverage`。

## 2. 本次实测（2026-12-17 23:13 Asia/Shanghai，Node v25.7.0 / darwin-arm64）

- **`pnpm verify`：全绿。**
- **测试文件**：19 passed / 19；**测试**：140 passed / 140（含 `design-contract.test.ts` 4 项）。
- **覆盖率**（v8，全部文件）：

| 指标 | 实测 | 门槛 |
| --- | --- | --- |
| Statements | 97.34% | ≥ 95% |
| Branches | 91.79% | ≥ 90% |
| Functions | 97.89% | ≥ 95% |
| Lines | 99.04% | ≥ 98% |

低于 100% 的主要文件（供后续补测参考）：`src/client/factory.tsx` 分支 82.6%、`pages-create.tsx` 分支 82.4%、`src/host/llm.ts` 分支 90.62%、`src/client/pages-studio.tsx` 分支 91.39%。没有降低 `vitest.config.ts` 门槛。

- **性能基准（本地、确定性桥，不是跨机器 SLA）**：dataset = 44 roles · 46 Skills · 43 channels · 40 creations · `studio.json` 105.3 KiB；9 项操作全部 PASS。

| 操作 | n | mean | p95 | budget |
| --- | ---: | ---: | ---: | ---: |
| snapshot.read | 60 | 0.03 ms | 0.03 ms | 100 ms |
| role.save | 40 | 0.53 ms | 0.64 ms | 150 ms |
| channel.save | 40 | 0.62 ms | 0.69 ms | 150 ms |
| skill.agentSave | 40 | 0.79 ms | 0.92 ms | 150 ms |
| creation.start | 40 | 1.18 ms | 1.53 ms | 200 ms |
| brief.submit | 40 | 1.47 ms | 2.84 ms | 150 ms |
| creation.execute | 30 | 1.28 ms | 1.45 ms | 250 ms |
| skill.compare | 30 | 1.30 ms | 1.66 ms | 250 ms |
| snapshot.read.large | 30 | 0.27 ms | 0.34 ms | 200 ms |

- **构建产物**：`dist/index.js` 96.3kb、`dist/client.js` 310.9kb。

## 3. 测试分层

| 文件 | 覆盖重点 |
| --- | --- |
| `test/studio.test.ts` | v6 seed、v5 / 损坏状态拒载、岗位 / 渠道 / 模型 / Skill 生命周期、`skill.agentSave`、两段式 creation、`brief.submit`、重新读取当前岗位 / 渠道 / Skills、错误与持久化 |
| `test/agent-session.test.ts` | DSH 原生 bridge：preset resolve / mount / systemPrompt.section / followup / whenIdle；launchBrief / launchExecution / launchSkillAuthoring 长驻会话；`run` A/B + judge；错误映射、事件解析、usage |
| `test/agent-tools.test.ts` | 两个全局工具的 schema / execute / 错误：`creator_studio_brief_save` 从 exec 会话 id 派生并调 `brief.submit`；`creator_studio_skill_save` 调 `skill.agentSave`；坏参数 / 非雕龙阁会话 / 工具输出 schema / render |
| `test/skill-compare.test.ts` | A/B 版本解析、默认 stable/draft、同版本拒绝、无 judge、judge winner / 分数 / 理由 / usage、非法 judge 输出、空结果 / 中断 / 失败 |
| `test/session-prompt.test.ts` | 任务书 / 执行 / Skill 作者化首条 user message：岗位设定、stable 而非 draft、渠道、已确认任务书、工作方式与工具名；不泄露旧内容闭环 |
| `test/server.test.ts` / `host-plugin.test.ts` | GET snapshot、POST action、405 / 400 / 413 / 404 / 错误码映射、无旧路由；Host 注册、两个工具注册、`inject`、API path 配置、路由 |
| `test/llm.test.ts` / `execution.test.ts` | DSH 模型目录适配、provider / model 规范化、failures、default；Agent preset 目录 / broken / 不可用；岗位 execution 默认值 |
| `test/client-*.test.tsx` / `client-bootstrap.test.ts` / `api-client.test.ts` / `format.test.ts` | App shell、四页渲染 / 状态 / 操作 / 弹窗 / 错误 toast；真实 API 客户端；时间格式化；模块加载与注册 |
| `test/design-contract.test.ts` | DESIGN 章节 / token 与 `styles.ts` 一致；三条断点；AGENTS / README 页面完成门禁；10 张真实 v0.3 截图存在、PNG、>100 KB、被 UI-ACCEPTANCE 引用；无旧截图 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`，返回确定性 sessionId；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要

完整逐页判定、截图、限制与尚未验证项在 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。本轮在临时 feature tarball 安装上实际做了：

- v6 seed 4 岗位 / 6 Skill / 3 渠道 / 0 creation / `textModel:null`；模型选择 `ark / deepseek-v4-1-flash-261214` 并持久化。
- 真实任务书会话 → `creator_studio_brief_save` 工具保存（7294 字任务书）；在 Studio 修改标题后确认 → 第二条真实执行会话；首条消息包含岗位设定、6 个 stable Skills、渠道上下文与已确认任务书；同一执行会话短追问能返回已确认任务书标题。
- 真实新建 Skill 会话：Agent 用 `ask_user_question` 收集需求、调用 `creator_studio_skill_save` 保存，Studio 自动显示《交稿前结论风险自查》。
- 岗位：真实 UI 编辑 / 恢复简介、新建临时岗位 / 删除；渠道：真实 UI 编辑 / 恢复上下文、新建临时渠道 / 删除。临时实体已清理。
- 真实模型用量（界面显示，仅当次）：任务书会话约 3 分 53 秒、133K tokens；执行首轮约 4 分钟、344K tokens，短追问后累计 2 轮 7 步、418K tokens；Skill 新建会话 2 轮 4 步、163K tokens。**未计算货币成本**。

**未在真实窗口验证**：Skill 迭代 / 发布 / 回滚 / 删除与真实 A/B 运行（弹窗已看）、Agent preset 切换与 broken 状态、空 / 错模型目录、窄屏 / 深色 / 英文、并发与跨 DSH 版本。不要把这些写成通过。

## 5. 本地障碍与排查

- Node / pnpm 版本不满足先切到 Node 22+、pnpm 10。
- jsdom 测试里焦点 / Modal / CSS 不会重现 DSH 实际样式；视觉与原生会话问题必须在真实窗口复验。
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 先去模型与渠道页选择模型，`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`CORRUPT_STATE` 是旧 / 损坏的 v5 状态，不在原文件上修复而是备份后重置。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

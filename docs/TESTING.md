# 测试与验证（v0.4.0）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 验收判定见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。**自动化或 jsdom 通过不等于页面完成**。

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

## 2. 本次实测（2026-12-18 00:39 Asia/Shanghai，Node v25.7.0 / darwin-arm64，v0.4.0 界面减法）

- **`pnpm verify`：全绿，exit 0。**
- **测试文件**：20 passed / 20；**测试**：148 passed / 148（`test/design-contract.test.ts` 5 项；`skill-folder.test.ts` 7 项）。客户端测试已按 v0.4.0 界面重写：显式断言旧的页面说明、重复标签、空最近会话、版本列表、草稿长提示、渠道 revision / chip、模型与渠道帮助段落、旧按钮名都不再出现；同时仍覆盖原功能与可访问名称。
- **覆盖率**（v8，全部文件）：

| 指标 | 实测 | 门槛 |
| --- | --- | --- |
| Statements | 97.72% | ≥ 95% |
| Branches | 92.39% | ≥ 90% |
| Functions | 98.51% | ≥ 95% |
| Lines | 99.22% | ≥ 98% |

低于 100% 的主要文件（供后续补测参考）：`src/client/factory.tsx` 分支 83.78%、`src/client/pages-create.tsx` 分支 84.68%、`src/client/core.tsx` 分支 86.66%、`src/host/session-prompt.ts` 分支 87.5%、`src/client/pages-studio.tsx` 分支 91.31%。没有降低 `vitest.config.ts` 门槛。

- **性能基准（本地、确定性桥，不是跨机器 SLA）**：dataset = 44 roles · 46 Skills · 43 channels · 40 creations · `studio.json` 140.8 KiB；9 项操作全部 PASS。本轮没有修改 Host、数据或 benchmark，数值变化仅来自当次运行。

| 操作 | n | mean | p95 | budget |
| --- | ---: | ---: | ---: | ---: |
| snapshot.read | 60 | 0.03 ms | 0.04 ms | 100 ms |
| role.save | 40 | 0.58 ms | 0.68 ms | 150 ms |
| channel.save | 40 | 0.66 ms | 0.75 ms | 150 ms |
| skill.agentSave | 40 | 1.25 ms | 1.48 ms | 150 ms |
| creation.start | 40 | 1.44 ms | 1.67 ms | 200 ms |
| brief.submit | 40 | 1.49 ms | 1.66 ms | 150 ms |
| creation.execute | 30 | 1.56 ms | 1.83 ms | 250 ms |
| skill.compare | 30 | 1.57 ms | 1.83 ms | 250 ms |
| snapshot.read.large | 30 | 0.36 ms | 0.39 ms | 200 ms |

- **构建产物**：`dist/index.js` 117.7kb（Host 未改；`yaml` 保持 external）、`dist/client.js` 298.0kb（v0.3.1 为 318.5kb；移除界面文案与节点后下降）。
- **设计契约**：`DESIGN.md` frontmatter `version: 0.4.0`、package `0.4.0`；token / 断点 / 大标题字号与样式表一致；`requiredRuntimeClasses` 仍都有运行时节点；12 张 `v03-*` 截图均为 v0.4.0 内容（保留稳定文件名），PNG、>100 KB、被 `docs/UI-ACCEPTANCE.md` 引用；Bot 术语检查更新为 `草稿待发布` / 新的模型提示，并断言已删旧提示不再出现。

## 3. 测试分层

| 文件 | 覆盖重点 |
| --- | --- |
| `test/studio.test.ts` | v6 seed、v5 / 损坏状态拒载、Bot / 渠道 / 模型 / Skill 生命周期、`skill.agentSave`、两段式 creation、`brief.submit`、重新读取当前 Bot / 渠道 / Skills、错误与持久化 |
| `test/agent-session.test.ts` | DSH 原生 bridge：preset resolve / mount / systemPrompt.section / followup / whenIdle；launchBrief / launchExecution / launchSkillAuthoring 长驻会话；`run` A/B + judge；错误映射、事件解析、usage |
| `test/agent-tools.test.ts` | 两个全局工具的 schema / execute / 错误：`creator_studio_brief_save` 从 exec 会话 id 派生并调 `brief.submit`；`creator_studio_skill_save` 调 `skill.agentSave`；坏参数 / 非雕龙阁会话 / 工具输出 schema / render |
| `test/skill-compare.test.ts` | A/B 版本解析、默认 stable/draft、同版本拒绝、无 judge、judge winner / 分数 / 理由 / usage、非法 judge 输出、空结果 / 中断 / 失败 |
| `test/session-prompt.test.ts` | 任务书 / 执行 / Skill 作者化首条 user message：Bot 设定、stable 而非 draft、渠道、已确认任务书、工作方式与工具名；不泄露旧内容闭环 |
| `test/skill-folder.test.ts` | Agent Skills 文件夹校验：slug / 路径 / 文件数 / 字符上限、YAML frontmatter 白名单与字段约束、name=slug、metadata / allowed-tools、CRLF 与排序比较、围栏渲染；6 个 seed 全部合规 |
| `test/server.test.ts` / `host-plugin.test.ts` | GET snapshot、POST action、405 / 400 / 413 / 404 / 错误码映射、无旧路由；Host 注册、两个工具注册、`inject`、API path 配置、路由 |
| `test/llm.test.ts` / `execution.test.ts` | DSH 模型目录适配、provider / model 规范化、failures、default；Agent preset 目录 / broken / 不可用；Bot execution 默认值 |
| `test/client-*.test.tsx` / `client-bootstrap.test.ts` / `api-client.test.ts` / `format.test.ts` | 四页渲染 / 状态 / 操作 / 弹窗 / 错误 toast；v0.4 减法契约（哪些文案 / 节点已被删除、哪些控件按状态出现、纯图标按钮的可访问名称、紧凑字段名、阶段标签）；真实 API 客户端；时间格式化；模块加载与注册 |
| `test/design-contract.test.ts` | DESIGN 章节 / token 与 `styles.ts` 一致；三条断点；AGENTS / README 页面完成门禁；用户可见源码 / locale / 文档统一 Bot 术语且内部 `RoleProfile` 兼容保留；12 张真实 v0.4 截图存在、PNG、>100 KB、被 UI-ACCEPTANCE 引用；无旧截图 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`，返回确定性 sessionId；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要（v0.4.0）

完整逐页判定、截图、限制与尚未验证项在 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。本轮验收目标是界面减法，不是重跑功能：

- **安装 / 数据**：工作树临时构建 `.releases/_tmp/v04-declutter/wujiaming88-dsh-creator-studio-0.4.0.tgz`，`install_bundle` 返回 `application: applied`、version `0.4.0`。数据根先备份为 `studio.backup-v0.4.0-preacceptance-20261218-003035.json`；基础状态 4 Bot / 7 Skill / 3 渠道 / 0 creation，文本模型 `ark / deepseek-v4-1-flash-261214`。
- **拍摄**：12 张全部在真实 DSH Desktop 0.3.0-rc.2 窗口重拍（2693×1557 原始 webp 按 x=486 裁切为 2207×1557 PNG，均 >100 KB）。截图文件名沿用 `v03-*` 稳定引用，内容是 v0.4.0。
- **直接窗口截图（10 张）**：`v03-create`、`v03-roles`、`v03-role-editor`、`v03-skills`、`v03-skill-reference`、`v03-skill-created`、`v03-skill-compare`、`v03-capabilities`、`v03-model-modal`、`v03-channel-editor`。其中 real window 实际操作：切换两个 Skill 与 references 文件、打开 A/B 并填任务使「开始对比」可用后关闭、打开 Bot 编辑弹窗切换一个 Skill checkbox 后取消、打开模型 / 渠道弹窗后取消。没有保存 / 删除 / 发布 / 回滚 / 运行 A/B / 启动真实会话。
- **恢复展示态（2 张）**：`v03-brief-review` 与 `v03-execution-started` 分别用第一轮真实落盘的 `CreationRecord`（`creation_be11fb6d18a2`，7,294 字任务书正文）的待确认态与已执行态展示；拍摄后移除临时插件、写回 0 creation 基础状态、重新安装临时包。它们只用于当前 UI 外观证据，不是本轮模型生成 / 执行结果。
- **真实模型调用**：本轮 0 次；未产生模型费用。`textModel`、Bot / Skill / 渠道数据与自动验收前一致（4 / 7 / 3 / 0）。
- **桌面锁定**：拍摄 capabilities 时 macOS 锁定桌面一次；经用户确认解锁后重新打开 Studio、重拍 capabilities 与后续弹窗、恢复态截图；最终 12 张均无遮挡与侧栏 tooltip。
- **历史验收**：v0.3.1 的三轮真实模型 / 文件夹 / Bot 术语验收记录仍可在 tag `v0.3.1` 的 `docs/TESTING.md` 与 `docs/UI-ACCEPTANCE.md` 查看。本轮未重复付费模型调用，不把历史生成结果写成 v0.4.0 新结果。

**未在真实窗口验证**：所有写路径（生成任务书、确认执行、Skill 新建 / 迭代 / 发布 / 回滚 / 删除、真实 A/B 对比、Bot / 渠道 / 模型保存与删除）；无模型 warning、目录失败 / 为空、Agent preset broken / 不可用、最后实体保护、绑定删除禁用、A/B 运行态与错误态只在自动化 / 确定性桥中覆盖。待确认 / 已开始截图是恢复展示态；`pre-publish-fact-check` 是第二轮真实 Agent 写入后保留的数据。窄屏 / 深色 / 英文、完整键盘 / 读屏流程、并发与跨 DSH 版本未手测。最终 main tag 安装与冒烟见 UI-ACCEPTANCE「复验记录」。

## 5. 本地障碍与排查

- Node / pnpm 版本不满足先切到 Node 22+、pnpm 10。
- jsdom 测试里焦点 / Modal / CSS 不会重现 DSH 实际样式；视觉与原生会话问题必须在真实窗口复验。
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 先去模型与渠道页选择模型，`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`CORRUPT_STATE` 是旧 / 损坏的 v6 状态，不在原文件上修复而是备份后重置。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

# 岗位执行环境 / Agent 绑定真实验收

日期：2026-12-17 10:48–10:59 CST（Asia/Shanghai）。

环境：DSH Desktop `0.3.0-rc.2`、macOS arm64、真实窗口 1512×874 points、简体中文、固定浅色主题。

## 操作与结果

1. `pnpm build`；将旧开发 profile 目录备份并移到 `/tmp/creator-studio-pre-environment-20261217-105447`（旧 v3 数据不迁移、不进入仓库）；经 `plugin_manager` 禁用再启用 `include:creator-studio`（`application: applied`，`warnings: []`）。插件重新 seed 最新 v4 profile。
2. 真实 DSH 窗口「模型与渠道」显示「工作流执行环境」区：DSH 是当前执行宿主；岗位可绑定的目标环境 DSH 已连接，Agent chips 来自真实 DSH Agent Presets：`standard`、`chat`、`ptc · 默认`、`minimal`、`cordis`。
3. 岗位页六个岗位默认显示 `DSH` 与 `默认 · ptc`。在「编辑岗位 · 主编」中通过原生 select 选中 `standard`，点击「保存岗位」后 toast「岗位已更新为新 revision。」；卡片显示 `DSH` / `standard`；重新打开弹窗仍读回 `standard`。
4. 创作流选择「02 母稿起草」：节点岗位 select 为 `主编`；下方只读「执行绑定（继承自岗位「主编」）」显示 `DSH` 与 `standard`。节点没有执行环境 / Agent 输入。
5. 读取真实 `~/.dsh/creator-studio/studio.json`：`version: 4`、`role-editor.revision: 5`、`role-editor.execution: { environmentId: 'dsh', agentId: 'standard' }`、所有岗位都有 `execution`，且 `executionCatalog` 未写入文件。摘录见同目录 `acceptance.json`。

## 截图（已裁剪至 Creator Studio 区域，2207×1557）

- `docs/screenshots/acceptance-execution-workbench.png`
- `docs/screenshots/acceptance-execution-environments.png`
- `docs/screenshots/acceptance-roles-execution.png`
- `docs/screenshots/acceptance-role-editor-execution.png`
- `docs/screenshots/acceptance-workflow-execution.png`

## 范围与未验证

- 本轮验证的是：DSH Agent Presets 目录读取、岗位执行环境 / Agent 选择与保存、真实 profile 持久化、岗位卡显示、工作流只读继承、模型页环境区。
- 本轮**没有**发起真实文本或媒体模型调用，没有创建 Agent Session，也没有逐节点真实 Agent 调度；该能力尚未实现（当前文本生成仍是原有 DSH 一次性 `llm.stream`）。
- 真实窗口没有制造目录断开、list 失败、空列表或 broken preset；这些状态由 `test/execution.test.ts` 与 `test/client-studio.test.tsx` 覆盖。
- 未覆盖窄屏 / 深色（当前无深色模式）/ 读屏 / 纯键盘；未切换到 Claude Code 或 Codex（尚无适配器，UI 只开放 DSH）。

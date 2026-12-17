# v0.2.0 真实验收证据

2026-12-17 21:36–21:55 CST，DSH Desktop `0.3.0-rc.2` / macOS arm64 / 固定浅色 / 简体中文。

- 安装来源：feature 分支临时构建 `.releases/_tmp/v02-feature-3/wujiaming88-dsh-creator-studio-0.2.0.tgz`，经 `plugin_manager install_bundle` 安装（`application: applied`、`warnings: []`）。正式 `main` tag 的最终安装冒烟见 `docs/UI-ACCEPTANCE.md` 的 v0.2.0「复验记录」。
- 旧开发数据：`~/.dsh/creator-studio`（v4）已备份为 `~/.dsh/creator-studio.backup-v0.1.3-20261217-213414`；不迁移、不覆盖。新 profile 首次启动 seed v5。
- [acceptance.json](acceptance.json)：真实 profile 的脱敏摘录。项目 `prj_a6e5cb31157d` 由真实 research / master / adapt 三个 Agent Session 生成，`status = in_review`、规则审稿 100；三个 session 的 id、preset、usage、durationMs 与 `studio.json` 一致。合计 `inputTokens = 100352`、`outputTokens = 13277`、`totalTokens = 113629`。
- [verify.txt](verify.txt)：最终一次 `pnpm verify` 的原始输出（exit 0；22 个测试文件 / 232 个用例；coverage 96.54 / 90.03 / 96.08 / 98.07；bench 全部预算通过）。
- Skill A/B：对「来源核查」stable v1 vs 草稿，真实创建 2 个候选 + 1 个评审 Agent Session（会话短 id 分别为 `16477d7a`、`d3d52146`、`2751d42d`）；UI 显示 token 总量 A `36184`、B `35260`、评审 `35853`，评审结论「持平 A 9 · B 9」。真实 `studio.json` 仅新增活动「调试 Skill『来源核查』：稳定版 v1 vs 草稿，DSH 评审：持平。」，未改写 Skill / 项目。对比结果本身是瞬时返回，未落盘；截图 `docs/screenshots/skill-preview.png` 与 `docs/screenshots/v02-ab-verdict.png` 记录结果。
- 真实 CRUD：渠道「公众号深度长文」创建 r1 → 编辑上下文 r2 → 删除；Skill「验收用 · 三步提纲」创建 → 编辑名称与说明 → 删除；岗位「调研编辑」临时追加验收备注保存（v2）→ 恢复原文保存（v3）；创作流复制为「一篇母稿 · 多渠道 · 副本」→ 删除。最终 profile 回到 3 个渠道 / 10 个 Skill / 3 条创作流，岗位备注无残留；活动记录保留了操作轨迹。
- 失败后修复：首次生成（feature-2，遗留强制 `maxTokens 2400`）时默认 `ptc` Agent 调用了工具并最终以 `turn/end: max-tokens` 结束、没有最终文本；该会话目录 `creator-studio-22096f15-…` 保留。修复为不传强制 `maxTokens`、prompt 明确内容生产任务无需读取本地文件 / 调用工具后，重新打包 feature-3 安装；第二次生成 3 个会话均 `completed`、工具调用数 0。Skill A/B 的三个会话同样工具调用数 0。
- 未在本轮重跑：真实媒体调用、v0.2.0 项目的确认 / 导出 / ZIP 下载、Claude / Codex、真实错误 / 超时 / 并发、窄屏 / 深色 / 读屏 / 纯键盘。详见 `docs/UI-ACCEPTANCE.md` v0.2.0 节。
- 截图（全部由真实 2693×1557 窗口裁去 DSH 外部侧栏 486 px，保存 2207×1557）：`overview.png`、`content.png`、`flows.png`、`roles.png`、`skills.png`、`skill-preview.png`、`capabilities.png` 同名重截；新增 `v02-ab-verdict.png`、`v02-channel-editor.png`、`v02-role-editor.png`、`v02-real-generated.png`。共 51 张已提交截图。

复现前须知：真实 Agent 调用会消耗本机已选 `ark / deepseek-v4-1-flash-261214` 的模型额度，并写入真实 profile。不要把真实 `studio.json` / `sessions/` 提交到仓库。

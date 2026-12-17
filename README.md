# 雕龙阁 · Creator Studio

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，是面向一人内容工作室的 **DSH 原生会话创作入口**：把领域 Bot、可复用 Skill、渠道上下文、任务书确认与执行会话放在同一个轻量工作台里。它不自建 Agent loop，不保存稿件，也不做审稿 / 导出 / 素材库。

适配 DSH `0.3.0-rc.2` · 数据结构 v6 · v0.4.0。

v0.4.0 做了一次界面减法：每页只保留对象名、必要状态、真实内容与下一步动作，去掉页面说明、重复标签、装饰性 chips、空态长文与常驻不可用按钮；功能、数据结构和 v0.3.x 数据保持不变。产品统一使用 **Bot**（协同创作的领域助手）这一称谓；内部 `RoleProfile / roleId / roles` 持久化字段保持不变。

![雕龙阁：会话式创作入口](docs/screenshots/v03-create.png)

## 主要能力

- **两段式创作**：写下想法与背景、选择 Bot 和渠道后，第一条真实 DSH 原生会话只负责和你把**任务书**打磨清楚；Agent 通过 `creator_studio_brief_save` 工具把 Markdown 任务书存回雕龙阁。你在待确认任务书卡里直接修改标题 / 正文，点「开始创作」才会启动第二条真实会话。执行会话带入已确认任务书、Bot 设定、binding Skill 的 **stable** 正文、渠道自然语言上下文与完整工作方式；之后的创作、自审、修订、定稿确认都在同一会话里继续。
- **Bot 是协作助手**：每个 Bot 有领域简介、领域设定（instructions）、要用的 Skill 与 DSH Agent preset。卡片只负责识别（头像、名称、一行简介）和进入编辑；全部配置在编辑弹窗内完成。每次创作选一个 Bot 与它协作，Bot 可增删改。
- **Agent Skills 标准文件夹**：每个 Skill 都必须符合 [agentskills.io 标准](https://agentskills.io/specification)：根目录 `SKILL.md`（YAML frontmatter 的 `name` / `description` + Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等 UTF-8 文本资源。Host 校验 slug 与 frontmatter `name` 一致、必填字段、标准外字段、路径安全与大小限制；Agent 工具只接受完整 `files` 数组并返回中文校验错误供重试。
- **Skill 由 Agent 创作与迭代**：新建和迭代都启动一条 DSH 原生会话，Agent 用 `creator_studio_skill_save` 保存完整文件夹草稿。Studio **只读展示整个 Skill 文件夹**（文件树 + 原始文本预览），并提供发布、回滚、删除与 A/B 调试；发布 / 回滚按状态出现，UI 不提供名称 / 正文编辑表单。任务书 / 执行 / A/B 注入 stable 文件夹的 `SKILL.md` 与全部文本资源。
- **能力边界**：Skill 仅支持 UTF-8 文本文件（最多 32 个、单文件 ≤64,000 字符、全目录 ≤256,000 字符），不保存二进制 / 图片 / PDF，也不执行 `scripts/`；产品不提供 Skill 文件夹导入 / 导出。
- **渠道与模型**：模型从 DSH 模型目录选择，凭据由 DSH 提供；渠道保持为可编辑的自然语言规则上下文，不设数字长度阈值。渠道与 Agent Preset 目录随运行时读取，不写入 `studio.json`。
- **本地优先**：状态以 v6 `studio.json` 保存在本机；原生会话工作目录在数据目录的 `sessions/` 下。只接受最新结构，不迁移旧 v5 数据。

v0.2 的内容库、创作流、规则审稿、人工确认、导出 ZIP、素材 / 媒体生成已全部移除；详见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 快速开始

### 环境

- Node.js ≥ 22
- pnpm 10
- DSH Desktop `0.3.0-rc.2`

### 安装

通过 DSH 的 Plugin Manager 安装。日常与最终安装使用最新 `main` tag 的打包 tarball，不安装开发工作区源码。

```bash
git fetch origin --tags --prune
tag=$(git describe --tags --abbrev=0 origin/main)
pnpm release:pack "$tag"
```

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。刷新 DSH 后从侧栏 **雕龙阁** 进入；第一次打开当前版本会 seed 一个全新的 v6 数据目录。若本机还是 v5 数据，请先按 [开发流程](docs/DEVELOPMENT.md) 备份旧数据，当前版本不会迁移它。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage + design contract、bench。页面 / 样式改动还须按 [DESIGN.md](DESIGN.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 做真实 DSH 窗口验收；`pnpm design:check` 校验设计契约与截图证据。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

**页面完成门禁**：功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录，三者缺一不算完成。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — 用户、核心对象、工作方式、明确不做
- [使用指南](docs/USAGE.md) — 从想法到任务书、确认执行、Skill 作者化、数据与已知限制
- [实现说明](docs/IMPLEMENTATION.md) — v6 数据、动作表、两个全局工具、原生会话与 HTTP API
- [测试说明](docs/TESTING.md) — 自动化覆盖、性能基准与真实窗口验收范围
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)

## 已知边界

- 真实任务书、执行与 Skill 作者化都需要已配置的 DSH 文本模型；调用会产生模型费用，耗时 / 用量以当次会话为准。失败会显式报错，不静默回退到本地模板或一次性 LLM。
- 只支持 DSH 作为执行环境；Claude Code / Codex 等跨执行环境适配未实现。Agent 可用工具由 DSH preset / profile 决定，本插件不提供任意工具白名单。
- 不自动发布到小红书 / X / B 站；不保存稿件、不做规则审稿 / 最终确认 / 导出；不提供媒体生成、素材库、定时任务或多人审批。
- 只接受 v6 数据结构，不迁移旧 v5 数据；主题固定浅色，UI 为简体中文。
- 真实 Agent 会话可能较慢（本轮验收一次任务书会话约 4 分钟、133K tokens）；这是当次观察，不是 SLA。

完整限制见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标：MIT，见 [LICENSE](LICENSE)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

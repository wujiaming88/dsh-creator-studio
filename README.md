# 雕龙阁 · Creator Studio

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，面向一人内容工作室的「选题 → 渠道发布包」生产台。它把母稿、渠道稿、渠道绑定素材、规则审稿、人工确认和完整发布包放在同一个工作台里，并让 **DSH 原生 Agent Session 成为生成内核**。

适配 DSH `0.3.0-rc.2` · 数据结构 v5。

![雕龙阁：内容生产总览](docs/screenshots/overview.png)

## 主要能力

- **Agent 驱动的内容生产**：调研、母稿、渠道改写三个阶段分别创建真实的 DSH Agent Session；每个岗位按自己的 Agent preset、职责与 stable Skill 工作，渠道改写读取该渠道的自然语言上下文。会话 ID、preset、token 用量与耗时进入生成记录，单渠道重生成只跑改写并保留之前的调研 / 母稿会话。插件不自建 Agent loop、工具白名单或另一套模型兜底。
- **内容生产闭环**：总览生产看板、列表式内容库、母稿与多渠道稿、过期渠道重生成、本地确定性规则审稿、人工确认与导出。规则审稿不再对渠道标题 / 正文 / 话题标签做数字长度校验或补齐截断。
- **素材与发布包**：素材库、渠道素材绑定，导出含各渠道 TXT、素材原件、发布清单与 JSON 校验记录的完整 ZIP。
- **可复用资产**：岗位（职责与定位 / 绑定 Skill / 执行环境与 DSH Agent）、可新建 / 编辑 / 删除的渠道与自然语言规则上下文、可新建 / 发布 / 回滚 / 删除的 Skill、可复制 / 删除的六阶段创作流。Skill 提供基于真实 DSH Agent Session 的 A/B 调试（可选第三个评审会话），不会把调试写回项目。
- **模型接入**：文本生成由 DSH 原生 Agent Session 执行，菜单中只读取 DSH 模型目录；媒体生成仍走火山方舟官方 API 的四个初始 Skills，可能产生费用。不会自动登录或发布到社交平台。
- **本地优先**：状态以 v5 `studio.json` 保存在本机；Agent 会话工作目录在数据目录的 `sessions/` 下；密钥由 DSH 凭据服务引用解析，插件不读取密钥值。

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

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。打开或刷新 DSH 后，从侧栏 **雕龙阁** 进入总览。完整步骤、临时分支验证与从旧安装迁移见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage + design contract、bench。页面 / 样式改动还须按 [DESIGN.md](DESIGN.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 做真实 DSH 窗口验收；`pnpm design:check` 校验设计契约与截图证据。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — 用户、核心对象、JTBD、明确不做
- [使用指南](docs/USAGE.md) — 生产步骤、渠道上下文、数据、已知限制与常见问题
- [实现说明](docs/IMPLEMENTATION.md) — 数据模型、动作表、Agent Session 编排、HTTP API、客户端结构
- [测试说明](docs/TESTING.md) — 自动化覆盖、性能基准与真实窗口验收
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)
- [设计调研](docs/design/README.md) — 早期调研与远期方案（不是已实现清单）
- [证据目录](docs/evidence/) — 真实生成、导出与验收产物

## 已知边界

- 自动生成步骤（research / master / adapt）和 Skill A/B 调试调用真实 DSH Agent Session；规则审稿仍为本地确定性检查，confirm / export 仍是人工闸门。
- 只接入四个初始媒体 Skills；媒体生成仍走火山方舟 API，不走 Agent Session。Claude Code / Codex 等跨执行环境适配尚未接入。
- 不自动登录或发布到小红书 / X / B 站；不支持多用户、内容历史版本、素材上传 / 编辑、条件分支或后台调度。
- 真实 Agent 与媒体生成可能产生模型费用；失败会显式报错，不静默回退到本地模板。
- 只接受最新 v5 数据结构，不迁移旧数据；主题固定浅色，UI 为简体中文。

完整限制见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标 / 详情图：MIT，见 [LICENSE](LICENSE)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

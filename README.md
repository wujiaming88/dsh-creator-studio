# Creator Studio 自媒体工作台

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件，面向一人内容工作室的「选题 → 渠道发布包」生产台。把母稿、渠道稿、渠道绑定素材、规则审稿、人工确认和完整发布包放在同一个工作台里。

适配 DSH `0.3.0-rc.2` · 数据结构 v4。

![Creator Studio 生产看板：四格指标、五列阶段、最近导出与动态](docs/screenshots/acceptance-execution-workbench.png)

## 主要能力

- **内容生产**：生产看板、内容库、母稿与多渠道稿、过期渠道重生成、确定性规则审稿和人工确认。
- **素材与发布包**：素材库、渠道素材绑定，导出含各渠道 TXT、素材原件、发布清单与 JSON 校验记录的完整 ZIP。
- **可复用资产**：岗位、Skill、创作流、文本模型与媒体模型档案；岗位绑定执行环境与 Agent，工作流节点只读继承。
- **模型接入**：文本生成走 DSH 已配置模型的一次性 `llm.stream`；媒体生成走火山方舟官方 API 的四个初始 Skills。不会自动登录或发布到社交平台。
- **本地优先**：状态以 v4 `studio.json` 保存在本机；没有外部运行时依赖，密钥由 DSH 凭据服务引用解析，插件不读取密钥值。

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

把脚本输出的 `.releases/<tag>/…tgz` 交给 DSH 的 **Plugins**，或用 `plugin_manager action="install_bundle" target="file:…tgz"` 安装。打开或刷新 DSH 后，从侧栏 **自媒体工作台** 进入总览。完整步骤、临时分支验证与从旧安装迁移见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行 typecheck、build、coverage + design contract、bench。页面 / 样式改动还须按 [DESIGN.md](DESIGN.md) 与 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md) 做真实 DSH 窗口验收；`pnpm design:check` 校验设计契约与截图证据。开发流程、按改动范围的回归矩阵与发布 tag 规则见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 文档

- [产品定位与边界](docs/PRODUCT.md) — 用户、核心对象、JTBD、明确不做
- [使用指南](docs/USAGE.md) — 生产步骤、渠道规则、数据、已知限制与常见问题
- [实现说明](docs/IMPLEMENTATION.md) — 数据模型、动作表、HTTP API、客户端结构
- [测试说明](docs/TESTING.md) — 自动化覆盖、性能基准与真实窗口验收
- [开发、验证与发布流程](docs/DEVELOPMENT.md) — feature 分支、PR、tag、真实回归与本机安装
- [设计规范](DESIGN.md) 与 [页面验收记录](docs/UI-ACCEPTANCE.md)
- [设计调研](docs/design/README.md) — 早期调研与远期方案（不是已实现清单）
- [证据目录](docs/evidence/) — 真实生成、导出与验收产物

## 已知边界

- 只接入 DSH 的文本模型一次性调用与四个初始媒体 Skills；逐节点真实 Agent 调度、Claude Code / Codex 适配器尚未接入。
- 不自动登录或发布到小红书 / X / B 站；不支持多用户、历史版本、素材上传 / 编辑、条件分支或后台调度。
- 真实媒体生成会调用火山方舟接口并可能产生费用；规则审稿是本地确定性检查，不是模型质量评分。
- 只接受最新 v4 数据结构，不迁移旧数据；主题固定浅色，UI 为简体中文。

完整限制见 [使用指南](docs/USAGE.md) 与 [实现说明](docs/IMPLEMENTATION.md)。

## 许可与致谢

- 代码与原创图标 / 详情图：MIT，见 [LICENSE](LICENSE)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

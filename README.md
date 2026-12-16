# Creator Studio 自媒体工作台

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：把「选题简报 → 母稿 → 多平台渠道稿 → 自动审稿 → 人工确认 → JSON 内容包」放进同一个工作台，同时管理岗位与 Skill 的草稿 / 稳定版本。

当前版本：**v0.1.0（本地优先 MVP）**。适配 DSH `0.3.0-rc.2`，仓库自带构建产物 `dist/`。

![Creator Studio 工作流示意：一个选题简报经过母稿与审校，成为带勾选的导出包](docs/preview.svg)

> **先读这一段：** 初稿由**确定性的本地模板引擎**生成，**不是大模型**，也不调用 DSH Agent Session、模型供应商或外部网络。岗位与 Skill 配置当前只做本地管理，不参与初稿生成或审稿。Skill 页的「本地预览」只统计当前编辑内容的字符与列表项，**不是真实模型调试**；「模型与渠道」中图片 / 视频能力槽显示为「未连接」。本仓库没有把这些边界说成已完成。

## 功能

### 内容生产闭环

- **总览**：待处理 / 已确认 / 全部选题 / Skill 待发布四个指标；内容流水线、最近动态、待办摘要（等待确认、需要修改、待发布 Skill、已确认可导出）。
- **内容库**：按标题 / 简报 / 角度搜索，按状态过滤（全部、待确认、待修改、已确认、已导出、待生成），空结果可一键清除筛选。
- **新建选题**：填写标题、简报、核心角度，勾选小红书图文、X thread、B 站视频策划中的一个或多个渠道；先创建，再生成母稿与渠道初稿。
- **内容详情**：五段进度（选题简报 / 生成初稿 / 自动审稿 / 人工确认 / 导出包）；母稿与各渠道稿分栏；来源卡；审稿评分与硬问题 / 提醒；编辑母稿、编辑渠道稿、重新审稿、确认通过、退回修改、导出内容包、下载导出包。
- **人工闸门**：只有 0 个硬问题且处于「待确认」的内容才能确认；确认后仍可查看；母稿或渠道稿的任何修改都会重新审稿、清除旧确认与旧导出引用。
- **导出**：只允许导出「已确认」的内容。导出包是带版本号与 SHA-256 内容哈希的 JSON 文件，记录确认人、确认时间、备注、渠道规则与审稿结果；可从界面下载。导出后项目变为「已导出」，不能直接再次导出；修改后需重新审稿和确认。
- **状态**：待生成、待确认、待修改、已确认、已导出；空、加载、失败（可重试）状态都有对应界面。

### 岗位与 Skill

- **岗位**：查看与编辑职责、标签、说明、工作指令、可用 Skill、工具白名单、颜色与首字母；每次保存 revision + 1；没有删除岗位或导入 / 导出岗位。
- **Skill**：草稿与 stable 稳定版分离；保存草稿不影响 stable；发布生成新版本并追加 `stableHistory`；可以回滚到上一稳定版本；版本历史只追加。当前 UI 不允许新建或删除 Skill。
- **本地预览**：「载入 Skill → 读取样例输入 → 内容统计 → 完成本地预览」四步；统计当前编辑内容的字符数和以「-」开头的列表项，不判断可读性或内容质量。明确标注离线预览 ≠ 真实模型调试；不会调用模型，不会写入项目或导出文件。
- **创作流**：展示六步标准内容生产流与最近运行记录；运行记录由项目状态派生，不是后台任务调度器。
- **模型与渠道**：展示三个模型的连接状态（本地文本引擎为 ready，封面图与视频槽未连接）与三个渠道的标题 / 正文 / 标签规则；此页只读。

### DSH 集成

- Host 入口注册 `webServer` 前缀路由 `/creator-studio/api`，`kind: 'prefix'`、`auth: 'required'`。
- Client bundle 通过 `slots.inject('main', ...)` 注册主页面 `creator-studio`，通过 `slots.inject('sidebar.panellist', ...)` 注册侧栏入口「自媒体工作台」。
- 插件元数据、英 / 中描述、原创图标与详情图在 `locale/`、`icon.svg`、`docs/DETAIL*.md`、`docs/preview.svg`。
- 样式使用 DSH `--dsw-alias-*` 主题 token（带本地回退色），不加载外部字体、脚本或 CDN；应用不使用 iframe。

## 快速开始

### 环境

- Node.js ≥ 22（本机验证用 v25.7.0）
- pnpm 10
- DSH Desktop `0.3.0-rc.2`

### 开发与验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行：

1. `pnpm typecheck` — `tsc --noEmit`
2. `pnpm build` — esbuild 打包 `dist/index.js` 与 `dist/client.js`
3. `pnpm test:coverage` — 109 个功能 / UI / 集成 / 设计契约测试，并执行覆盖率门槛
4. `pnpm bench` — 本地性能基准、p95 预算与退出码

单独运行：

```bash
pnpm test
pnpm test:coverage   # 报告在 coverage/index.html
pnpm bench
```

### 安装到 DSH

仓库已包含构建好的 `dist/`，本地目录安装不需要先跑构建（开发修改源码后需要 `pnpm build`）。

1. 在 DSH 中打开 **Plugins**（插件管理）。
2. 选择 **Add plugin**，指向本地仓库目录，例如 `/absolute/path/to/dsh-creator-studio`（使用你机器上的实际绝对路径）。
3. 确认插件行状态为已应用；打开或刷新页面后，侧栏会出现 **自媒体工作台**。点击即可进入总览。
4. 若通过 Agent 工具安装，等价动作是 `plugin_manager action="install_bundle" target="<上面的绝对路径>"`，并检查返回的 `application` 与 `warnings`。

> 不要手动修改 profile 的 `package.json` 或 `cordis.patch.yml`，也不要在 profile 目录运行 pnpm。插件安装、激活与重载由 DSH Plugin Manager 负责。

### 数据放在哪里

- 优先 `$DSH_PROFILE_DIR/data/creator-studio/`
- 未设置 `DSH_PROFILE_DIR` 时回退到 `~/.dsh/creator-studio/`
- 状态文件：`studio.json`；导出文件：`exports/<exportId>.json`
- 数据只在这台设备上，不请求外部服务。

首次加载会写入三条示例选题、六个岗位、六个 Skill、三个渠道与三个模型槽。想回到初始示例：先停用插件并备份，再删除 `studio.json`（及旧的 `exports/` 如需清理），重新启用后首次加载会重新 seed。不要在前端还打开时直接删文件。

## 使用指南

1. **新建**：侧栏「新建选题」或总览按钮；至少保留一个渠道；标题必填。
2. **初稿**：创建后自动生成并进入内容详情；如果确定性检查未通过会显示「待修改」。
3. **编辑**：母稿可改标题 / 简报 / 核心判断 / 正文；渠道稿可改标题 / 正文 / 话题标签；修改后自动重审并清除旧确认。
4. **审稿**：硬问题阻塞确认；提醒（如绝对化表达、缺来源卡）只提醒，由你判断。点「重新审稿」可重算。
5. **确认**：填写可选备注并确认；确认绑定当前版本。需要回炉时点「退回修改」。
6. **导出**：已确认后点「导出内容包」；成功后详情页提供下载链接，内容包可读、可归档。没有「一键发布到平台」。
7. **岗位 / Skill**：分别管理；Skill 顶部的 `draft` 与 `stable` 两个状态不要混淆；可「本地预览」，但它是离线字符与列表项统计。当前本地模板引擎不读取这两类配置。
8. **刷新**：顶栏刷新图标重新读取 Host 的当前快照；操作失败会以 toast 显示原因。

### 三个内置渠道的默认规则

| 渠道 | 标题上限 | 正文范围 | 最少标签 |
| --- | ---: | ---: | ---: |
| 小红书图文（`xiaohongshu`） | 20 字 | 60–1000 字 | 3 个 |
| X thread（`x`） | 80 字 | 60–280 字 | 1 个 |
| B 站视频策划（`bilibili`） | 60 字 | 120–5000 字 | 0 个 |

## 设计与页面验收

- [DESIGN.md](DESIGN.md) 是根目录的**唯一设计规范**（格式参考 [awesome-design-md](https://github.com/VoltAgent/awesome-design-md)）：固定主题、颜色 token、字体、圆角、间距、组件、布局、响应式、动效、Do / Don't 与 Agent prompt；页面只消费 `--cs-*` token 与共享 `.cs-*` 类。需要全局修改样式时先改 DESIGN.md 与 `src/client/styles.ts` 的 token / 共享类，再重截所有受影响页面。
- **页面完成门禁**：每个页面 / 重要状态做完后，必须在真实 DSH 窗口截图（裁掉 DSH 外部侧栏），对照 DESIGN.md 逐项评估，并把「通过 / 有条件通过 / 不通过」、问题、未验证范围写进 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。只跑测试、只看代码、只有旧截图都不算完成。当前 9 张验收截图位于 [docs/screenshots/](docs/screenshots/)。
- 快速校验：`pnpm design:check`（检查 DESIGN.md 结构、token 与 CSS 一致性、门禁引用与截图证据）；`pnpm verify` 也会运行它。完整流程见 DESIGN.md 第 10 节与 [AGENTS.md](AGENTS.md)。
- 当前实际截图验收范围：DSH Desktop `0.3.0-rc.2`、1512×874、浅色、简体中文、≥1120px 桌面；未覆盖的深色 / 窄屏 / 英文 UI / 读屏与键盘手测已在验收记录里列明，不声称已通过。

## 架构

```
DSH Web 页面
  └─ Client bundle (dist/client.js)：sidebar.panellist + main slot
        └─ React App：总览 / 内容 / 创作流 / 岗位 / Skill / 模型与渠道
              └─ 同源 fetch → /creator-studio/api/{snapshot,action,export/:id}
                    └─ Host entry (dist/index.js)：studioRoot + apiPath
                          └─ StudioEngine：串行 dispatch、生命周期校验、JSON 持久化
                                ├─ generator.ts：确定性模板生成与规则审稿
                                ├─ workflow.ts：六步运行派生
                                └─ studio.json + exports/*.json（本地 profile 数据）
```

- Host 与 Client 只共享 `src/shared/` 中的纯类型与常量；浏览器 import 的 React 由 DSH 的模块表提供，不重复打包 React。
- 没有外部运行时依赖（`dependencies` 为空），所有 npm 包都是开发 / 构建 / 测试用。
- 更细的动作表、数据结构、审稿错误码与状态机见 [实现说明](docs/IMPLEMENTATION.md)。
- 测试策略与实测数据见 [测试说明](docs/TESTING.md)。
- 目录与开发约定见 [AGENTS.md](AGENTS.md)。

### HTTP API 摘要

| 请求 | 作用 |
| --- | --- |
| `GET /creator-studio/api/snapshot` | 返回当前 `StudioData` 快照（无缓存） |
| `POST /creator-studio/api/action` | 请求体 `{ "type": "...", "payload": { ... } }`，返回 `{ snapshot, result }` |
| `GET /creator-studio/api/export/:id` | 下载导出 JSON 内容包（`Content-Disposition: attachment`） |

- 请求体上限 1 MiB；错误统一为 `{ "error": { "code": "...", "message": "..." } }`。
- 常见错误码：`VALIDATION_ERROR`（400）、`NOT_FOUND`（404）、`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED`（409）、`PAYLOAD_TOO_LARGE`（413）、`CORRUPT_STATE` / `IO_ERROR`（500）、`INTERNAL_ERROR`（500）。
- 13 个动作：`project.create`、`project.generate`、`project.review`、`project.updateMaster`、`project.updateVariant`、`project.requestChanges`、`project.approve`、`project.export`、`skill.saveDraft`、`skill.publish`、`skill.rollback`、`skill.debug`、`role.save`。
- 插件配置（在 Cordis patch row 的 `config` 中）支持 `studioRoot`（默认见上）与 `apiPath`（默认 `/creator-studio/api`，必须以 `/` 开头）。

## 测试与实测结果

以下数字来自本仓库当前提交的一次 `pnpm verify`（2026-12-16，Node v25.7.0，darwin/arm64；性能数字随机器与运行时波动）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 / 用例 | 13 / 109，全部通过 | — |
| 行覆盖率 | **99.04%** | ≥ 98% |
| 语句覆盖率 | 98.38% | ≥ 95% |
| 函数覆盖率 | 98.49% | ≥ 95% |
| 分支覆盖率 | 96.74% | ≥ 90% |

覆盖范围包括：引擎 seed / 持久化 / 并发队列 / 生命周期 / 校验 / 导出安全；生成器与审稿规则；真实 Node HTTP server 的请求、错误映射与下载；Client API adapter；bootstrap / slot 注册；核心组件、Modal 可访问性；六个页面及弹窗；jsdom 下用真实引擎驱动 App 的「新建 → 生成 → 确认 → 导出 → 下载」闭环；以及 DESIGN.md 与 runtime token、门禁引用、已提交截图证据一致性的设计契约测试。

`pnpm bench` 在临时目录中填充到 63 个项目、30 个导出（`studio.json` 约 315 KiB）后测量（一次实测，均值 / p95，单位 ms）：

| 操作 | 次数 | 均值 | p95 | p95 预算 |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.07 | 0.14 | 100 |
| `project.create` | 60 | 1.03 | 1.73 | 150 |
| `project.generate` | 60 | 2.48 | 3.65 | 150 |
| `project.approve` | 30 | 3.37 | 4.14 | 100 |
| `project.export` | 30 | 3.96 | 5.05 | 250 |
| `export.read` | 30 | 0.23 | 0.80 | 100 |
| `snapshot.read.large` | 30 | 0.82 | 1.34 | 200 |
| `skill.debug` | 60 | 3.47 | 4.23 | 100 |

全部预算通过。这些是本机 JSON 文件持久化的测量，不是跨机器 SLA，也不代表真实 LLM 推理延迟（本项目不调用模型）。复现：`pnpm bench`。完整说明见 [测试说明](docs/TESTING.md)。

## 已知限制与未实现范围

**能力边界**

- **没有真实 LLM / DSH Agent 会话 / Agent Preset 编译**：不生成调用模型的内容，不连接 DSH 工具与会话，不写真实 Skill 运行轨迹；`skill.debug` 只做本地字符与列表项统计。不要在文案或演示中称其为 AI 生成。
- **没有图片 / 视频生成**：封面图能力槽与视频能力槽只是状态展示（未连接）；没有上传、生成、预览或导出媒体文件。
- **没有社交平台发布**：只生成 JSON 内容包；没有 OAuth、定时发布、平台数据回流或互动管理。
- **没有多用户 / 多人审批 / 账号系统**：确认人来自请求或默认「本地创作者」；没有登录、角色权限、审计日志、审批流。
- **没有内容历史版本 / 撤销**：母稿与渠道稿只保留当前版本；Skill 有版本历史与回滚；导出记录不可变但不支持删除 / 复选合并。
- **没有并发多进程写协调**：单进程内 `dispatch` 串行；不要在同一 `studioRoot` 上同时运行多个写入者。
- **运行记录是派生的**：`runs` 中的步骤状态随项目状态刷新，不是持久任务引擎 / 调度器 / 重试队列。
- **没有成本账本、模型路由、定时任务、消息通知、导入 Markdown / DOCX、模板市场、批量生成或外部采集**。
- **UI 仅简体中文**；插件元数据提供英 / 中两套；没有客户端 locale 切换或用户自定义主题色。
- **岗位 / Skill 当前不参与生成**：岗位可建可改不可删；Skill 不可新建 / 删除 / 导入 / 导出；模型槽不可配置。本地模板引擎不读取岗位或 Skill 配置，发布 / 回滚只改变本地配置状态。
- **CHANNEL 规则内置**：渠道包保存在状态里并随导出包写出，但 UI 不能编辑渠道规则；种子中的渠道由代码提供。

**设计文档说明**：`docs/design/` 是产品设计阶段的调研与高保真方案（包括 M1/M2 范围、真实模型与 Agent 编排、成本与评测等未来规划）。它们保留作上下文与决策记录，**不是已实现清单**；以本 README、代码与测试为准。

## 常见问题

**页面显示「无法连接本地工作台」？**

确认插件已在 Plugins 中启用并应用；顶栏刷新重试。Host 路由需 `webServer` 服务正常运行。

**为什么生成的稿子像一个模板？**

因为 v0.1.0 就是确定性本地模板引擎，不调用模型。它的价值是把简报、渠道规则、审稿与人工确认的闭环先落地；真实模型接入是未来工作。

**为什么编辑后确认按钮不可用了？**

任何修改都会重新审稿并清除旧确认；这是设计的版本绑定，不是 bug。重新审稿通过后再确认即可。

**能直接发布到小红书 / X / B 站吗？**

不能。当前只导出 JSON 内容包，发布动作不在本版本范围。

**如何重算或重置示例数据？**

在内容详情点「重新审稿」重算；重置需要先停用插件，备份并删除 `studio.json` 后重新启用（会重新 seed）。不要在 DSH 正在写入时删除状态文件。

**导出包安全吗？**

导出 ID 由服务端生成，导出文件名经过 `basename` / `..` 检查；本地数据文件损坏会返回 `CORRUPT_STATE` 而不是静默覆盖。它不加密；请像保护其他本地草稿一样保护该目录。

## 许可与致谢

- 代码与原创图标 / 详情图：MIT，见 [LICENSE](LICENSE)。
- 设计调研与图示：见 [设计文档索引](docs/design/README.md)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

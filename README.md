# Creator Studio 自媒体工作台

一个本地优先的 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：把「选题简报 → 可编辑创作流 → 母稿 → 多平台渠道稿 → 规则审稿 → 人工确认 → JSON 内容包」放进同一个工作台，同时管理岗位、Skill 与模型配置。

当前版本：**v0.1.0 · 数据结构 v2 · Retool 暖炭与骨白 UI**。适配 DSH `0.3.0-rc.2`，仓库自带构建产物 `dist/`。

![Creator Studio v2 总览：暖炭侧栏、骨白网格与待确认焦点面板](docs/screenshots/overview.png)

> **先读这一段：** 初稿可以选择**确定性的 Studio 本地模板**，或在「模型与渠道」选择 **DSH 已配置的文本模型**。模型生成通过 DSH 的一次性 `llm.stream` 调用完成，不建立 DSH Agent Session、不调用工具，也不写 DSH Session 日志；凭据由 DSH 管理，插件不读取或保存密钥。DSH 生成时会读取创作流自动阶段、岗位指令、绑定 Skill 的 stable 内容与渠道规则；模型失败不会静默回退本地模板，错误会直接显示。规则审稿始终是本地确定性检查，不是模型质量评分。Skill 页的「本地预览」只统计字符与以 `-` 开头的列表项；图片 / 视频 / 音频模型只保存档案，尚不生成媒体；渠道规则只读。

## 功能

### 内容生产闭环

- **总览**：炭黑焦点面板呈现当前待处理内容（无待办时是明确空态）；四项统计（待处理 / 已确认 / 全部选题 / Skill 待发布）；右侧「接下来」与下方「最近内容 / 最近动态」。
- **内容库**：按标题 / 简报 / 角度搜索；按状态过滤（全部、待确认、待修改、已确认、已导出、待生成）；空结果可一键清除筛选。
- **新建选题**：填写标题、简报、核心角度，选择创作流与一个或多个渠道；创建后立即生成母稿与渠道初稿。生成失败时保留已创建的选题，弹窗不丢输入、不重复创建，可稍后「打开选题」重试。
- **内容详情**：五段进度；母稿、来源卡、渠道 tab 与渠道稿；规则审稿（硬问题 / 提醒与分数）；编辑母稿、编辑渠道稿、重新审稿、确认、退回修改、导出与下载。母稿或渠道稿修改后重新审稿，并清除旧确认与旧导出引用。
- **过期与单渠道重生成**：编辑母稿会把全部渠道稿标记为「需更新」，并产生 `stale_variant` 硬问题阻塞确认。详情页可以「定位过期渠道」，再对当前渠道点「重新生成」；本地模板或 DSH 模型都会只替换选中的渠道稿，其他过期渠道仍需逐个重生成，全部清零后才能确认。
- **人工闸门**：只有 0 个硬问题且处于「待确认」的内容才能确认；确认绑定当前版本。任何后续修改都会使确认失效；审稿操作本身不把已确认 / 已导出内容降级。
- **导出**：仅允许导出「已确认」的内容。导出包是带版本号、`contentHash`、确认记录、审稿结果、创作流快照、生成来源（引擎 / 模型 / 可选 usage）的 JSON 文件；`generator` 为 `studio-local-template-engine` 或 `dsh-llm`。导出后项目变为「已导出」，不能直接重复导出；修改后需重新审稿、重生成过期渠道并确认。
- **状态**：待生成、待确认、待修改、已确认、已导出；空、加载、失败（可重试）状态都有对应界面。

### 创作流配置

- 三个内置流程：**一篇母稿 · 多渠道**、**深度图文**、**快讯快评**。
- 六个阶段固定：调研 / 母稿 / 渠道改写 / 审稿 / 人工确认 / 导出，不能增删。
- 可编辑流程名称、每个步骤的标题、绑定岗位（前四步）与指令；前四个自动阶段可调序，人工确认 / 导出固定在后。
- 保存（`workflow.save`）递增 revision 并记录动态。项目生成时复制一份 `workflowSnapshot`，后续改流程不会追溯改写旧项目或已导出包。
- 最近运行记录显示流程、版本、引擎 / 模型与状态；它仍由项目状态派生，不是后台任务调度器。

### 岗位与 Skill

- **岗位**：查看、新建与编辑职责、标签、说明、工作指令、绑定 Skill、工具白名单、颜色与首字母；每次保存 revision + 1；不能删除岗位。DSH 模型会把步骤绑定岗位的指令与绑定 Skill 的 stable 文本加入提示词；本地模板不读取它们。
- **Skill**：草稿与 stable 稳定版分离；保存草稿不影响 stable；发布生成新版本并追加 `stableHistory`；可以回滚到上一稳定版本；版本历史只追加。当前 UI 不允许新建或删除 Skill。
- **本地预览**：只统计当前编辑内容的字符数和以 `-` 开头的列表项，并返回 trace，`mode: 'local_preview'`；不是可读性评估、真实 Skill 执行或 DSH 模型调试。预览可选读取编辑区尚未保存的 `content`，但绝不写入 Skill，也不调用模型。

### 模型与渠道

- **生成引擎**：`本地模板` 或 `DSH 模型`。当前引擎在顶栏显示为 `本地模板` / `DSH 模型`，并在模型页的引擎卡上标记「当前」。
- **文本模型配置**：在「模型与渠道」打开 DSH 文本模型弹窗，实时调用 `model.catalog` 读取 DSH 的 provider → model 目录并选择；保存 `model.text.save` 会把引擎切到 `dsh`。目录不可用 / 为空 / 读取失败时显示对应状态与禁用主按钮，不会假装有模型。
- **切换引擎**：`settings.save` 可切回 `local`；切回 `dsh` 要求已有文本模型且 DSH bridge 可用，否则报错。模型选择只保存 `provider / model / label`；不读取、不返回、不保存密钥。
- **媒体模型档案**：可新建 / 编辑图片、视频、音频模型档案（名称、服务、模型 ID、端点、能力、备注）；有模型 ID 即显示已配置，否则未配置。它们目前只保存档案，不生成图片 / 视频 / 音频，UI 明确写「媒体生成尚未接入」。
- **渠道规则**：展示三个内置渠道的标题 / 正文 / 标签限制与规则，只读；规则由 `ChannelPack` 提供并随导出包写出。

### DSH 集成

- Host 入口注册 `webServer` 前缀路由 `/creator-studio/api`，`kind: 'prefix'`、`auth: 'required'`。
- Host 通过可选的 `ctx.get('llm')` 与 `ctx.get('modelController')` 建立桥：目录优先 `modelController.catalog()`，降级 `llm.listProviders()` / `llm.listModels()`；生成调用 `llm.stream`。没有 `llm.stream` 时 bridge 为 `null`，本地模板路径仍可用，DSH 生成 / 切换会报 `MODEL_UNAVAILABLE`。
- Client bundle 通过 `slots.inject('main', ...)` 注册主页面 `creator-studio`，通过 `slots.inject('sidebar.panellist', ...)` 注册侧栏入口「自媒体工作台」。
- 插件元数据、英 / 中描述与图标在 `locale/`、`icon.svg`；`docs/preview.svg` 仍作为插件详情的示意图。
- 固定浅色 Retool 主题：样式只在 `src/client/styles.ts` 的 `.cs-shell` token 与 `.cs-*` 类中定义，不加载外部字体、脚本或 CDN；应用不使用 iframe。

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
3. `pnpm test:coverage` — 134 个功能 / UI / 集成 / 设计契约测试，并执行覆盖率门槛
4. `pnpm bench` — 本地性能基准、p95 预算与退出码

单独运行：

```bash
pnpm test
pnpm test:coverage   # 报告在 coverage/index.html
pnpm design:check    # DESIGN.md 契约与截图证据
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
- 状态文件：`studio.json`（`version: 2`）；导出文件：`exports/<exportId>.json`
- 读取旧版 `version: 1` 状态时会自动升级：保留已有项目、岗位、Skill、渠道、模型与导出记录，补齐三个默认流程、`settings`（默认本地模板）、项目 `workflowId`、模型 `revision / updatedAt`，然后写回 `studio.json`。
- 模型调用由 DSH 发出，插件只在本机保存生成快照（provider / model / label / 可选 usage）；用户数据本身只在这台设备，不请求任何遥测服务。

首次加载会写入三条示例选题、六个岗位、六个 Skill、三个渠道、三个模型档案（本地文本模板 + 封面图 / 视频媒体档案）、三个创作流与若干运行 / 动态。想回到初始示例：先停用插件并备份，再删除 `studio.json`（及旧的 `exports/` 如需清理），重新启用后首次加载会重新 seed。不要在前端还打开时直接删文件。

## 使用指南

1. **配置模型（可选）**：打开「模型与渠道」→「选择模型」，从 DSH 的 provider / model 目录里选一个文本模型并保存；想离线使用就切回「本地模板」。
2. **新建**：侧栏「新建选题」或总览按钮；填写标题 / 简报 / 角度，选创作流和至少一个渠道；点「创建并生成」。
3. **初稿**：创建后自动生成并进入内容详情；使用本地模板或 DSH 模型取决于当前引擎。若确定性检查未通过会显示「待修改」；模型输出不合法则保留选题、不写回半成品。
4. **编辑**：母稿可改标题 / 简报 / 核心角度 / 核心判断 / 正文；渠道稿可改标题 / 正文 / 话题标签。修改后自动重审并清除旧确认；修改母稿还会把所有渠道稿标为过期。
5. **过期渠道**：母稿修改后，点渠道稿上的「重新生成」逐个刷新；「重新审稿」不能绕过过期错误。全部渠道稿不过期且无硬问题后进入「待确认」。
6. **审稿**：硬问题阻塞确认；提醒（如绝对化表达、缺来源卡）只提醒，由你判断。点「重新审稿」可重算。
7. **确认**：填写可选备注并确认；确认绑定当前版本。需要回炉时点「退回修改」。
8. **导出**：已确认后点「导出 JSON 内容包」；成功后详情页提供下载链接。没有「一键发布到平台」。
9. **流程**：在「创作流」选择流程，编辑名称 / 步骤标题 / 岗位 / 指令与前四步顺序，保存即递增版本；后续生成会使用新快照。
10. **岗位 / Skill**：分别管理；Skill 顶部的 draft 与 stable 不要混淆。发布 stable 后，DSH 模型生成时会读取该 Skill stable 文本；本地模板不读取。预览只是离线字符 / 列表项统计。
11. **刷新**：顶栏刷新图标重新读取 Host 的当前快照；操作失败会以 toast 显示原因。

### 三个内置渠道的默认规则

| 渠道 | 标题上限 | 正文范围 | 最少标签 |
| --- | ---: | ---: | ---: |
| 小红书图文（`xiaohongshu`） | 20 字 | 60–1000 字 | 3 个 |
| X thread（`x`） | 80 字 | 60–280 字 | 1 个 |
| B 站视频策划（`bilibili`） | 60 字 | 120–5000 字 | 0 个 |

## 设计与页面验收

- [DESIGN.md](DESIGN.md) 是根目录的**唯一设计规范**（格式参考 [awesome-design-md](https://github.com/VoltAgent/awesome-design-md)）：当前 v2 方向为 **Retool · 暖炭与骨白**——固定浅色主题、228px 炭黑侧栏、骨白网格画布、1px 发丝边、2px 方角、无卡片阴影、发丝线列表与深色 inspector。颜色 / 排版 / 圆角 / 间距只在 `styles.ts` 的 `.cs-shell` 中定义一次。全局改样式前先改 `DESIGN.md` 与共享 token / 类，再重截所有受影响页面。
- **页面完成门禁**：每个页面 / 重要状态做完后，必须在真实 DSH 窗口截图（裁掉 DSH 外部侧栏），对照 DESIGN.md 逐项评估，并把「通过 / 有条件通过 / 不通过」、问题、未验证范围写进 [docs/UI-ACCEPTANCE.md](docs/UI-ACCEPTANCE.md)。只跑过 vitest 或 jsdom、只看过代码、只有旧截图都不算完成。当前 11 张验收截图位于 [docs/screenshots/](docs/screenshots/)。
- 快速校验：`pnpm design:check`（检查 DESIGN.md 结构、token 与 CSS 一致性、门禁引用与已提交截图证据）；`pnpm verify` 也会运行它。完整流程见 DESIGN.md 第 10 节与 [AGENTS.md](AGENTS.md)。
- 当前实际截图验收范围：DSH Desktop `0.3.0-rc.2`、1512×874、浅色、简体中文、桌面宽度；未覆盖的窄屏 / 英文 UI / 读屏与键盘手测已在验收记录里列明，不声称已通过。主题为**固定浅色**，没有深色模式。

## 架构

```
DSH Web 页面
  └─ Client bundle (dist/client.js)：sidebar.panellist + main slot
        └─ React App：总览 / 内容 / 创作流 / 岗位 / Skill / 模型与渠道
              └─ 同源 fetch → /creator-studio/api/{snapshot,action,export/:id}
                    └─ Host entry (dist/index.js)：studioRoot + apiPath
                          ├─ 可选 DSH services：ctx.get('llm') / ctx.get('modelController')
                          └─ StudioEngine：串行 dispatch、生命周期校验、JSON 持久化
                                ├─ generator.ts：本地模板生成 / 单渠道重生成 + 规则审稿
                                ├─ workflow.ts：默认流程与六步运行派生
                                ├─ llm.ts：DSH 目录 / 一次性 llm.stream 桥
                                ├─ model-generation.ts：prompt + 严格 JSON 解析
                                └─ studio.json + exports/*.json（本地 profile 数据）
```

- Host 与 Client 只共享 `src/shared/` 中的纯类型与常量；浏览器 import 的 React 由 DSH 的模块表提供，不重复打包 React。
- 没有外部运行时依赖（`dependencies` 为空）；模型调用能力来自 DSH 注入的可选服务，不引入第三方 SDK。
- 更细的动作表、数据结构、审稿错误码、模型路径与迁移见 [实现说明](docs/IMPLEMENTATION.md)。
- 测试策略与实测数据见 [测试说明](docs/TESTING.md)。
- 目录与开发约定见 [AGENTS.md](AGENTS.md)。

### HTTP API 摘要

| 请求 | 作用 |
| --- | --- |
| `GET /creator-studio/api/snapshot` | 返回当前 `StudioData` 快照（无缓存） |
| `POST /creator-studio/api/action` | 请求体 `{ "type": "...", "payload": { ... } }`，返回 `{ snapshot, result }` |
| `GET /creator-studio/api/export/:id` | 下载导出 JSON 内容包（`Content-Disposition: attachment`） |

- 请求体上限 1 MiB；错误统一为 `{ "error": { "code": "...", "message": "..." } }`。
- 常见错误码：`VALIDATION_ERROR`（400）、`NOT_FOUND`（404）、`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED`（409）、`PAYLOAD_TOO_LARGE`（413）、`CORRUPT_STATE` / `IO_ERROR`（500）、`INTERNAL_ERROR`（500）；模型相关：`MODEL_NOT_CONFIGURED`、`MODEL_UNAVAILABLE`、`MODEL_OUTPUT_INVALID`、`MODEL_ERROR`、`EMPTY_RESPONSE`、`ABORTED` 等（见实现说明）。
- 19 个动作：`project.create`、`project.generate`、`project.regenerateVariant`、`project.review`、`project.updateMaster`、`project.updateVariant`、`project.requestChanges`、`project.approve`、`project.export`、`skill.saveDraft`、`skill.publish`、`skill.rollback`、`skill.debug`、`role.save`、`workflow.save`、`model.catalog`、`model.text.save`、`model.save`、`settings.save`。
- 插件配置（在 Cordis patch row 的 `config` 中）支持 `studioRoot`（默认见上）与 `apiPath`（默认 `/creator-studio/api`，必须以 `/` 开头）。

## 测试与实测结果

以下数字来自本仓库当前工作区的一次验证（2026-12-17，Node v25.7.0，darwin/arm64；性能数字随机器与运行时波动）：

| 指标 | 结果 | 门槛 |
| --- | ---: | ---: |
| 测试文件 / 用例 | 14 / 134，全部通过 | — |
| 行覆盖率 | **98.17%** | ≥ 98% |
| 语句覆盖率 | 96.56% | ≥ 95% |
| 函数覆盖率 | 98.23% | ≥ 95% |
| 分支覆盖率 | 90.15% | ≥ 90% |

覆盖范围包括：引擎 seed / 持久化 / 并发队列 / 生命周期 / 校验 / 导出安全 / v1 → v2 迁移；本地模板与审稿规则（含 stale）；DSH 目录与流式调用的 fake bridge、模型 prompt、严格 JSON 解析与失败处理；创作流编辑、岗位 / Skill / 模型 / 设置动作；真实 Node HTTP server 的请求、错误映射与下载；Client API adapter；bootstrap / slot 注册；核心组件、Modal 可访问性；六个页面及弹窗；jsdom 下用真实引擎驱动 App 的「新建 → 生成 → 确认 → 导出 → 下载」闭环；以及 DESIGN.md 与 runtime token、门禁引用、已提交截图证据一致性的设计契约测试。

`pnpm bench` 在临时目录中填充到 63 个项目、30 个导出（`studio.json` 约 463.7 KiB）后测量（一次实测，均值 / p95 / p95 预算，单位 ms）：

| 操作 | 次数 | 均值 | p95 | p95 预算 |
| --- | ---: | ---: | ---: | ---: |
| `snapshot.read` | 60 | 0.09 | 0.13 | 100 |
| `project.create` | 60 | 2.17 | 3.80 | 150 |
| `project.generate` | 60 | 3.60 | 5.32 | 150 |
| `project.approve` | 30 | 4.63 | 5.95 | 100 |
| `project.export` | 30 | 5.05 | 6.34 | 250 |
| `export.read` | 30 | 0.18 | 0.37 | 100 |
| `snapshot.read.large` | 30 | 1.13 | 1.42 | 200 |
| `skill.debug` | 60 | 4.48 | 5.08 | 100 |

全部预算通过。这些是本机 JSON 文件持久化与本地模板路径的测量，不是跨机器 SLA，也不包含真实模型推理延迟。复现：`pnpm bench`。完整说明见 [测试说明](docs/TESTING.md)。

## 已知限制与未实现范围

**能力边界**

- **模型调用范围有限**：只支持 DSH 已配置文本模型的一次性 `llm.stream` 文本生成；不建立 DSH Agent Session、不调用工具、不写 DSH 会话轨迹，不提供任意供应商 / 自定义 API Key 配置。工作流没有循环、条件分支、等待、重试或后台调度；自动阶段是提示词上下文与运行记录的派生。模型输出质量与可用性取决于 DSH 当前配置，规则审稿不能验证事实真伪。
- **没有图片 / 视频 / 音频生成**：媒体模型仅保存档案（名称 / 服务 / 模型 ID / 端点 / 类型 / 备注）；没有上传、生成、预览或导出媒体文件，也没有媒体模型调用。
- **没有社交平台发布**：只生成 JSON 内容包；没有 OAuth、定时发布、平台数据回流或互动管理。
- **没有多用户 / 多人审批 / 账号系统**：确认人来自请求或默认「本地创作者」；没有登录、角色权限、审计日志、会签审批流。
- **没有内容历史版本 / 撤销**：母稿与渠道稿只保留当前版本；Skill 有版本历史与回滚；导出记录不可变但不支持删除 / 批量合并 / 重导。
- **没有并发多进程写协调**：单进程内 `dispatch` 串行；不要在同一 `studioRoot` 上同时运行多个写入者。没有文件锁。
- **运行记录是派生的**：`runs` 中的步骤状态随项目状态刷新，不是持久任务引擎 / 调度器 / 重试队列。
- **没有成本账本、模型路由、定时任务、消息通知、素材库、导入 Markdown / DOCX、模板市场、批量生成或外部采集**；模型 usage 只作为成功生成快照展示，不估算价格或余额。
- **创作流只能改不能增删**：六阶段固定，不能新增 / 删除 / 重排后两个人工阶段；界面无变量、循环、条件分支、输出 schema 编辑器。渠道规则只读；不能导入 / 导出渠道包。
- **岗位可建可改不可删**；Skill 不可新建 / 删除 / 导入 / 导出；Skill 本地预览只统计字符与列表项，不是真实 Skill 执行或调试，不写 DSH 会话。
- **固定浅色 UI、简体中文**；插件元数据提供英 / 中两套，没有客户端 locale 切换或用户自定义主题色。没有深色模式。
- **DSH 版本**：只对 `0.3.0-rc.2` 的 `llm` / `modelController` 可选服务做过调研与接入；模型目录 / 调用接口在其他 DSH 版本上的兼容性未验证。

**设计文档说明**：`docs/design/` 是产品设计阶段的调研与高保真方案（包括 M1/M2 范围、真实模型与 Agent 编排、成本与评测等未来规划）。它们保留作上下文与决策记录，**不是已实现清单**；以本 README、代码与测试为准。

## 常见问题

**页面显示「无法连接本地工作台」？**

确认插件已在 Plugins 中启用并应用；顶栏刷新重试。Host 路由需 `webServer` 服务正常运行。

**为什么生成的稿子像一个模板？**

当前引擎是 `本地模板`，它是确定性的离线兜底，不调用模型。打开「模型与渠道」→「选择模型」，从 DSH 的 provider / model 目录选一个文本模型并保存，引擎会切到 `DSH 模型`；之后新建或重新生成才会走模型。若 DSH 模型目录为空或不可用，会明确显示，不会假装已配置。

**模型调用失败会退回本地模板吗？**

不会静默回退。未选择模型 / 无可用 bridge / 输出不是合法 JSON / 缺少母稿或某个渠道稿时会显示错误，项目保持原状态（新建时选题保留，可稍后打开再生成）。需要离线可复现时请手动切回「本地模板」。

**为什么修改母稿后确认按钮不可用了？**

母稿修改会让全部渠道稿标记为过期，规则审稿产生 `stale_variant` 硬问题并清除旧确认。请在详情页对每个过期渠道点「重新生成」，等全部过期标记清除、审稿通过后再确认；只点「重新审稿」或手改过期渠道稿不会清除过期标记。

**能直接发布到小红书 / X / B 站吗？**

不能。当前只导出 JSON 内容包，发布动作不在本版本范围。

**模型密钥配置在哪里？**

在 DSH 自己的模型设置中。Creator Studio 不读取、不保存、不返回密钥，只保存 `provider / model / label` 选择与生成快照。

**如何重算或重置示例数据？**

在内容详情点「重新审稿」重算；重置需要先停用插件，备份并删除 `studio.json` 后重新启用（会重新 seed）。不要在 DSH 正在写入时删除状态文件。

**导出包安全吗？**

导出 ID 由服务端生成，导出文件名经过 `basename` / `..` 检查；本地数据文件损坏会返回 `CORRUPT_STATE` 而不是静默覆盖。它不加密；请像保护其他本地草稿一样保护该目录。

## 许可与致谢

- 代码与原创图标 / 详情图：MIT，见 [LICENSE](LICENSE)。
- 设计调研与图示：见 [设计文档索引](docs/design/README.md)。
- 本项目不是 DeepSeek 官方产品；DSH 是 DeepSeek Harness 的名称，相关权利归其权利人。

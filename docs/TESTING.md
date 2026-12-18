# 测试与验证（v0.6.1）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 逐页判定 / 未验证范围见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [截图 manifest](screenshots/v06-manifest.json)。**自动化或 jsdom 通过不等于页面完成**；v0.6.1 也明确区分「候选包真实窗口验收」与「main tag 安装冒烟」。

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

单独使用：`pnpm test`（不强制 coverage）、`pnpm design:check`（只跑设计契约）、`pnpm test:coverage`。不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿。

## 2. 本次实测（2026-12-18 09:06 Asia/Shanghai，Node v25.7.0 / darwin-arm64，v0.6.1 组件固化）

- **`pnpm verify`：全绿，exit 0。** 先完成 `ui-kit.tsx` / `core.tsx` 抽取与页面迁移、补组件与静态契约测试；`pnpm build`（esbuild）→ `pnpm test:coverage` → `pnpm bench` 全部通过后，按这份最终构建打包 `v061-final` 并从真实窗口重拍全部 17 张证据。没有降低 `vitest.config.ts` 的阈值。
- **测试文件**：25 passed / 25；**测试**：194 passed / 194（含 `test/design-contract.test.ts` 5 项、新 `test/client-ui-kit.test.tsx` 8 项、新 `test/ui-kit-contract.test.ts` 3 项）。相对 v0.6.0 的 23 文件 / 183 项，新增 2 个文件、11 项组件 / 契约测试；原 183 项全部通过。
- **组件 / 静态契约**：`client-ui-kit.test.tsx` 覆盖 Button 四个 variant / 两种 size / loading + loadingLabel / 图标槽、IconButton 必填 label 与 danger、Card 语义、Chip、Notice / InlineError / InlineLoading / EmptyState / SectionHeader、Field / FieldGroup / TextInput / TextArea / Select / FileInput、SegmentedControl 三种变体与 ConfirmDialog 回调；`ui-kit-contract.test.ts` 要求 `ui-kit.tsx` 是唯一组件源、`core.tsx` 通过 `createUiKit(React)` 展开、两个页面不含 `cs-btn` / `cs-input` / `cs-textarea` / `cs-select` / `cs-field` / `cs-iconButton` / `cs-inlineNotice` / `cs-empty` / `cs-createMode*` / `cs-recordFilter*` / `cs-briefTab*` / `cs-formGrid` 等原子类且无裸 `textarea` / `select`（仅允许 Skill 多选卡原生 checkbox）、文档互相链接；组件清单与扩展检查清单在 [docs/COMPONENTS.md](COMPONENTS.md)。

- **覆盖率**（v8，全部文件）：

| 指标 | 实测 | 门槛 |
| --- | ---: | ---: |
| Statements | 99.19% | ≥ 95% |
| Branches | 92.43% | ≥ 90% |
| Functions | 99.43% | ≥ 95% |
| Lines | 99.59% | ≥ 98% |

  新增 `src/client/ui-kit.tsx`：Statements 97.67% / Branches 94.52% / Functions 100% / Lines 97.5%；分支缺口主要是 Modal 无可聚焦元素等防御路径。`core.tsx` 迁出组件后只保留数据辅助，分支 58.33%（防御 / 排序比较）；`pages-create.tsx` 分支 83.2%、`factory.tsx` 84.07%、`pages-studio.tsx` 91.06%；Host 端覆盖较完整（`studio.ts` 95.4%、`agent-session.ts` 96%、`attachments.ts` 100%、`skill-folder.ts` 99.43%）。

- **性能基准（本地、确定性桥，不是跨机器 SLA）**：dataset = 44 roles · 46 Skills · 43 channels · 40 creations · `studio.json` 141.8 KiB；9 项操作全部 PASS。

| 操作 | n | mean | p95 | budget |
| --- | ---: | ---: | ---: | ---: |
| snapshot.read | 60 | 0.03 ms | 0.04 ms | 100 ms |
| role.save | 40 | 0.58 ms | 0.71 ms | 150 ms |
| channel.save | 40 | 0.69 ms | 0.81 ms | 150 ms |
| skill.agentSave | 40 | 1.20 ms | 1.34 ms | 150 ms |
| creation.start | 40 | 1.37 ms | 1.62 ms | 200 ms |
| brief.submit | 40 | 1.47 ms | 1.68 ms | 150 ms |
| creation.execute | 30 | 1.53 ms | 1.71 ms | 250 ms |
| skill.compare | 30 | 1.55 ms | 1.90 ms | 250 ms |
| snapshot.read.large | 30 | 0.35 ms | 0.38 ms | 200 ms |

- **构建产物**：`dist/index.js` 137.2 kb（140,493 B，本轮未改 Host）；`dist/client.js` 397.7 kb（407,279 B；组件抽离后较 v0.6.0 的 409,953 B 减少）。`dist/` 由最终 `pnpm verify` 重新生成并保持最新，源码、构建与文档在提交前经过同一最终版本。
- **设计契约（v0.6.1）**：`DESIGN.md` frontmatter / 标题 `version: 0.6.1`、`package.json` 版本 0.6.1；v0.6 色板（含 clay `#b36249`）、字体 token、布局宽度（220 / 1180 / 1000 / 1120 / 720）、衬线题字 `clamp(30px, 3vw, 38px)` / `fontWeight: 400`、断点 1120 / 860 / 620 与 `styles.ts` 保持一致。required runtime classes 与 `.cs-skillPicker` / `.cs-uploadChoices` / `.cs-attachmentChip` / `.cs-briefFiles` / `.cs-uploadError` / `.cs-createModes` / `.cs-composerLabel` / `.cs-briefHint` / `.cs-configSection` / `.cs-engineHint` 都在 DESIGN 与运行时存在；v0.6.1 kit 适配只新增 `.cs-surface` 基元、危险 icon hover、附件移除去边与 quiet 字重。`test/design-contract.test.ts` 读取 `docs/screenshots/v06-manifest.json`：版本 0.6.1、17 个文件名顺序严格对应页面列表、逐项 `reviewed: true`、宽高 2207×1557、人工 `contentReview` 非空、重算 SHA-256 与清单一致；`docs/screenshots` 内 `.png` 集合必须恰好这 17 张，旧 `v05-*` 不在此目录。
- **依赖**：没有新增运行时依赖；仍为 `fflate`（浏览器端 ZIP 解压）。v0.6.1 不改数据结构，`StudioData.version = 7` 不变。
- **组件层新增文档**：`docs/COMPONENTS.md`（组件目录、variant / props、无障碍约定、上下文修饰类、领域组合边界、扩展检查清单）；DESIGN 04.5、AGENTS 当前产品与强制门禁、README、IMPLEMENTATION、DEVELOPMENT、USAGE 已同步链接。

## 3. 测试分层

| 文件 | 覆盖重点 |
| --- | --- |
| `test/lifecycle.test.ts` | 草稿保存 / 清空 / 保留选择；附件 `add` / `remove`、数量与大小上限、读取 / 服务异常、真实 DSH refs 形状；`creation.start` 选择附件并清 draft；`creation.execute` 携带同一组附件；`complete` / `reopen` / `archive` / `restore` / `delete` / `reuse` 状态与错误；`skill.upload` 新 slug / 同名追加 stable / 幂等 / 顶层目录 / 根 frontmatter name / 校验失败不改状态 / corrupt stable 指针 |
| `test/attachments.test.ts` | `createDshAttachmentBridge` 三个方法存在性检查、`isImageMediaType` 白名单、`saveImage` / `saveFile` / `admitPromptContent` 委托与错误传播 |
| `test/skill-upload.test.ts` | 浏览器文件夹 / ZIP 读取、ZIP 体积 / 条目 / 单条 / 总解压限制、UTF-8 校验、系统垃圾过滤、根级 / 单顶层文件夹解析与错误 |
| `test/studio.test.ts` | v7 seed、损坏 / 旧 v6 状态拒载、Bot / 平台 / 模型 / Skill 生命周期、`skill.agentSave`、`skill.upload`、两段式 creation、`brief.submit`、重新读取当前 Bot / 平台 / Skills、错误与持久化 |
| `test/agent-session.test.ts` | 原生 bridge：preset resolve / mount / systemPrompt.section / followup / whenIdle；launchBrief / launchExecution / launchSkillAuthoring 长驻会话；`run` A/B + judge；附件准入成功 / 拒绝 / 服务缺失；错误映射、事件解析、usage |
| `test/session-prompt.test.ts` | 任务书 / 执行 / Skill 作者化首条 user message：`## 本次附件（n）`、平台术语、Bot 设定、stable 而非 draft、已确认任务书、工作方式与工具名；不泄露旧内容闭环 |
| `test/agent-tools.test.ts` | 两个全局工具的 schema / execute / 错误：`creator_studio_brief_save` 从 exec 会话 id 派生并调 `brief.submit`；`creator_studio_skill_save` 调 `skill.agentSave`；坏参数 / 非雕龙阁会话 / 工具输出 schema / render |
| `test/skill-compare.test.ts` | A/B 版本解析、默认 stable / draft、同版本拒绝、无 judge、judge winner / 分数 / 理由 / usage、非法 judge 输出、空结果 / 中断 / 失败 |
| `test/skill-folder.test.ts` | Agent Skills 文件夹校验：slug / 路径 / 文件数 / 字符上限、YAML frontmatter 白名单与字段约束、name=slug、metadata / allowed-tools、CRLF 与排序比较、`prepareUploadedSkillFolder` 上传规范化与错误、围栏渲染；6 个 seed 全部合规 |
| `test/server.test.ts` / `host-plugin.test.ts` | GET snapshot、POST action、405 / 400 / 413 / 404 / 错误码映射、默认与注入 `maxBodyBytes`（30 MiB / 测试 4096 超限）、无旧路由；Host 注册、两个工具注册、attachments 桥注入、`inject`、API path 配置、路由 |
| `test/llm.test.ts` / `execution.test.ts` / `api-client.test.ts` | DSH 模型目录适配、provider / model 规范化、failures / default；Agent preset 目录 / broken / 不可用；Bot execution 默认值；真实 API 客户端 |
| `test/client-*.test.tsx` / `client-bootstrap.test.ts` / `format.test.ts` | 五个入口渲染 / 状态 / 操作 / 弹窗 / 错误 toast；创作页的待确认 vs 新创作互斥切换（默认审阅、无 composer、切回保留输入、可见标签）与草稿 / 附件 / 生命周期 / 复用 / 删除确认；Skill 上传弹窗（ZIP、文件夹、拒绝、错误、空 / 非空库）；Bot Skill picker 信息；平台 / 配置拆分（含配置 hint）；A/B 迟到响应；可访问名称 / aria-pressed / Esc / focus；时间格式化；模块加载与注册 |
| `test/client-ui-kit.test.tsx`（v0.6.1 新增） | UI kit 的 Button 变体 / 尺寸 / loading / 图标槽、IconButton 无障碍名与 danger、Card 语义与 Chip、Notice / InlineError / InlineLoading / EmptyState / SectionHeader、Field / FieldGroup / TextInput / TextArea / Select / FileInput、SegmentedControl 三种变体与 ConfirmDialog 回调 |
| `test/ui-kit-contract.test.ts`（v0.6.1 新增） | 唯一 `createUiKit` 源与 `core` 展开；创作 / 管理页不出现手拼原子类与裸 `textarea` / `select`（仅允许 Skill 多选 checkbox），factory 不使用 `cs-btn` / `cs-spinner`；COMPONENTS / DESIGN / AGENTS / README 链接与检查清单存在 |
| `test/design-contract.test.ts` | DESIGN 章节 / token 与 `styles.ts` 一致（含 220 / 1180 / 1000 / 1120 / 720、衬线题字、v0.6 token、clay、断点与 required classes）；AGENTS / README / DESIGN 页面完成门禁与术语；`v06-manifest.json` 版本 0.6.1 / 顺序 / reviewed / 人工概要 / 宽高 / SHA-256；17 张真实 v0.6.1 重拍截图存在、PNG、>100 KB、被 UI-ACCEPTANCE 逐张引用；旧截图不再存在 / 引用 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`（含 attachments），返回确定性 sessionId；`deterministicAttachments()` 记录 `images / files / admitted`；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要（v0.6.1，最终候选包）

完整逐页判定、fixture 说明、限制与尚未验证项在 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；逐张内容复核与哈希在 [docs/screenshots/v06-manifest.json](screenshots/v06-manifest.json)。

- **安装 / 数据**：最终候选包 `.releases/_tmp/v061-final/wujiaming88-dsh-creator-studio-0.6.1.tgz`，SHA-256 `8843fc48e51063ad75f6460789182310b2ddf71023736c58dab0be9ffb209288`；`plugin_manager install_bundle` 返回 `version: 0.6.1`、`application: applied`。验收前已把当时数据备份为 `~/.dsh/creator-studio/studio.backup-v0.6.1-pre-final-20261218-084518.json`（旧备份保留、不覆盖不删除）。clean seed：4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型 `ark / deepseek-v4-1-flash-261214`。切换 fixture 与 clean seed 均经 `plugin_manager remove_bundle` → 写 `studio.json` → `install_bundle`。
- **拍摄**：17 张全部在真实 DSH Desktop 0.3.0-rc.2 窗口（1512×874，浅色，简体中文）重新拍摄，原始 CUA webp 2693×1557 按 (486,0,2693,1557) 裁成 2207×1557 PNG（最小 v06-model-modal 156,286 B，最大 v06-platforms 697,483 B，全部 >100 KB）。原始 webp 保存在 `/tmp/cs-v061-capture/`；生成 PNG 后逐张 `read_image` 确认页面归属、对象、状态与文案，才写入 manifest 的 `reviewed` / `contentReview` 与 SHA-256。没有复用 v0.6.0 的图片或哈希。
- **组件层真实窗口核对**：五入口（创作 / Bot / Skill / 平台 / 配置）与所有弹窗从 `Button` / `IconButton` / `Field` / `TextInput` / `TextArea` / `Select` / `FileInput` / `SegmentedControl` / `Card` / `Notice` / `EmptyState` / `InlineError` / `InlineLoading` / `ConfirmDialog` / `Modal` 迁移后重新截图。分段切换在待确认 / 新创作、已归档筛选与任务书 tabs 中保持 `aria-pressed` 与相同视觉；主次 / danger / quiet 按钮、卡片圆角 / 阴影、弹窗 body 滚动与 fixed footer、Skill 文件树与只读预览未见布局或交互回退。`factory.tsx` 重试按钮与加载 spinner 改用 kit；错误重试由既有 `client-app.test.tsx` 的 jsdom 测试覆盖，本轮真实窗口未触发加载错误态，不把它写成真实窗口通过。
- **真实上传（在最终候选包重做）**：clean seed 下打开「上传 Skill」→「选择 ZIP」→ 系统原生文件选择器 Cmd+Shift+G 到 `/tmp/cs-v05-upload-method.zip`（817 B，2 文件）→ Return、Return；真实窗口出现 Toast「Skill 已上传，校验通过并已可直接使用。」，左侧出现并选中 `upload-method` / `v1 stable`，右侧只读树显示 `SKILL.md` 与 `references/checklist.md`。回读 `studio.json`：7 个 Skill，`upload-method` stableVersion 1、1 个版本；验收后从 `/tmp/cs-v06-base.json` 恢复 6 个 seed Skill、0 个 creation。
- **真实窗口只读 / 界面操作**：切换五入口；在新建 Bot 弹窗查看两列字段、Skill 选择器与 footer 后 Esc；切换 Skill 文件 `references/source-card-template.md`；打开 A/B 弹窗后 Esc；打开并 Esc / 取消编辑平台与选择模型弹窗；切到创作记录「已归档」筛选。草稿附件 / 待确认 / 执行已开始 / 记录来自下面 fixture，不是真实模型生成结果。自动化中的 form / field / modal 交互覆盖另见 `client-ui-kit.test.tsx` 与既有 client 测试。
- **展示态 fixture（不是本轮模型结果）**：`v06-create-attachments` 用 `/tmp/cs-v05-state-real-draft.json`（手写想法 + 早前真实上传的附件引用）；`v06-create-records` / `v06-archived-records` 用 `/tmp/cs-v05-showcase.json`（2 当前 + 1 归档共 3 条记录，含手写任务书 / 占位 session id）；`v06-brief-review` 用 `/tmp/cs-v05-brief.json`（1 条待确认手写任务书）；`v06-execution-started` 用 `/tmp/cs-v05-execution.json`。均为 `StudioData.version = 7`。
- **真实模型调用**：v0.6.1 本轮 **0 次**，无模型费用。任务书 / 执行 / 真实工具回写 / 真实 A/B / 发布 / 回滚未在 v0.6.1 重跑；自动化 / 确定性桥覆盖不代表真实模型结果。未把历史生成结果写成 v0.6.1 结果。
- **证据与边界**：v0.6.0 的 17 张图与哈希已全部被本轮重拍替换（文件名继续用 `v06-*`，manifest `version: 0.6.1`）；旧 tag 的图片不在当前目录。v0.5.0 的 `v05-create.png` 误拍教训仍保留在 UX-REVIEW / UI-ACCEPTANCE；本轮先看图复核、再写 manifest 哈希的步骤没有省略。组件重构的边界（Skill 列表 / 文件树、上传选择卡、A/B 结果卡、shell 导航等仍为领域组合）见 [COMPONENTS.md](COMPONENTS.md)。
- **最终安装 / 数据恢复**：候选包验收后已恢复 `/tmp/cs-v06-base.json`；合并 main tag 后必须从 main tag tarball 安装并做窗口冒烟，结果补记在下方与 PR 证据评论。

## 5. 本地障碍与排查

- Node / pnpm 版本不满足先切到 Node 22+、pnpm 10+。
- jsdom 测试里焦点 / Modal / CSS 不会重现 DSH 实际样式；视觉与原生会话问题必须在真实窗口复验。
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 先去「配置」选择模型，`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`ATTACHMENTS_UNAVAILABLE` 检查 DSH attachments 服务，`CORRUPT_STATE` 是旧 / 损坏的 v7 状态，不在原文件上修复而是备份后重置。
- 真实系统文件选择器可用 Cmd+Shift+G 前往绝对路径，再 Return 选中、Return 打开；上传完成后回读 `~/.dsh/creator-studio/studio.json` 验证落盘。v0.6.1 的 ZIP 上传截图保留了成功 toast；若重新拍摄，务必在 toast 消失前复制原始截图。
- 直接 `cp` fixture 到 `~/.dsh/creator-studio/studio.json` 后点 UI 刷新不会重读：Host `StudioEngine` 在插件启用时载入内存；需 `remove_bundle` → 写数据 → `install_bundle` 重新启用。
- `docs/screenshots/v06-manifest.json` 的哈希只用于防替换；截图内容归属必须逐张 `read_image` 核对并写 `contentReview`。只查尺寸、字节数、PNG 头或哈希会重演 v0.5.0 的误拍漏检。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

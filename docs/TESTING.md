# 测试与验证（v0.6.0）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 逐页判定 / 未验证范围见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [截图 manifest](screenshots/v06-manifest.json)。**自动化或 jsdom 通过不等于页面完成**；v0.6.0 也明确区分「候选包真实窗口验收」与「main tag 安装冒烟」。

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

## 2. 本次实测（2026-12-18 02:21 Asia/Shanghai，Node v25.7.0 / darwin-arm64，v0.6.0 UX/UI 全局改版）

- **`pnpm verify`：全绿，exit 0。** 先执行 `pnpm design:check` 曾发现 `.cs-configSection`（JSX 已使用）缺少运行时样式；在 v0.6 层补上无视觉变化的 `.cs-configSection { display: block; min-width: 0; }` 并重建后，`pnpm verify` 全绿；随后按这份最终构建重新打包并从真实窗口重拍全部 17 张证据。
- **测试文件**：23 passed / 23；**测试**：183 passed / 183（含 `test/design-contract.test.ts` 5 项）。相对 v0.5.0 的 182 项，`test/client-create.test.tsx` 新增 1 项「待确认审阅 vs 新创作互斥视图」回归：有待确认时默认审阅且无 composer；切到「新创作」显示 composer 与可见 `Bot` / `平台` 标签；切回再切回来草稿输入保留。
- **覆盖率**（v8，全部文件）：

| 指标 | 实测 | 门槛 |
| --- | ---: | ---: |
| Statements | 99.18% | ≥ 95% |
| Branches | 92.49% | ≥ 90% |
| Functions | 99.41% | ≥ 95% |
| Lines | 99.58% | ≥ 98% |

  未覆盖的主要是防御分支：`src/client/pages-create.tsx` 分支 84.75%、`factory.tsx` 84.07%、`core.tsx` 87.01%、`pages-studio.tsx` 91.66%；Host 端覆盖较完整（`studio.ts` 分支 95.40%、`agent-session.ts` 96%、`attachments.ts` 100%、`skill-folder.ts` 99.43%）。没有降低 `vitest.config.ts` 门槛。

- **性能基准（本地、确定性桥，不是跨机器 SLA）**：dataset = 44 roles · 46 Skills · 43 channels · 40 creations · `studio.json` 141.8 KiB；9 项操作全部 PASS。

| 操作 | n | mean | p95 | budget |
| --- | ---: | ---: | ---: | ---: |
| snapshot.read | 60 | 0.04 ms | 0.05 ms | 100 ms |
| role.save | 40 | 3.02 ms | 8.96 ms | 150 ms |
| channel.save | 40 | 0.77 ms | 1.03 ms | 150 ms |
| skill.agentSave | 40 | 1.54 ms | 2.32 ms | 150 ms |
| creation.start | 40 | 2.05 ms | 2.73 ms | 200 ms |
| brief.submit | 40 | 2.06 ms | 2.61 ms | 150 ms |
| creation.execute | 30 | 1.88 ms | 2.42 ms | 250 ms |
| skill.compare | 30 | 1.97 ms | 2.51 ms | 250 ms |
| snapshot.read.large | 30 | 0.39 ms | 0.50 ms | 200 ms |

- **构建产物**：`dist/index.js` 137.2 kb（140,493 B）、`dist/client.js` 400.3 kb（409,953 B；v0.6 样式 / JSX 与共享组件增量所在）。`dist/` 已由本次 `pnpm verify` 重新生成并保持最新，`src` / `dist` 与 docs 在提交前经过同一最终版本。
- **设计契约（v0.6.0）**：`DESIGN.md` frontmatter `version: 0.6.0`、`package.json` / `pnpm-lock` 包版本 0.6.0；新色板（含 clay `#b36249`）、字体 token、布局宽度（220 / 1180 / 1000 / 1120 / 720）、衬线题字 `clamp(30px, 3vw, 38px)` / `fontWeight: 400`、断点 1120 / 860 / 620 与 `styles.ts` 一致。required runtime classes 与 `.cs-skillPicker` / `.cs-uploadChoices` / `.cs-attachmentChip` / `.cs-briefFiles` / `.cs-uploadError` 以及新 `.cs-createModes` / `.cs-composerLabel` / `.cs-briefHint` / `.cs-configSection` / `.cs-engineHint` 都在 DESIGN 与运行时存在。`test/design-contract.test.ts` 现在读取 `docs/screenshots/v06-manifest.json`：17 个文件名顺序严格对应页面列表、逐项 `reviewed: true`、宽高 2207×1557、人工 `contentReview` 非空、重算 SHA-256 与清单一致；`docs/screenshots` 内 `.png` 集合必须恰好是这 17 张，旧 `v05-*` 已清理。
- **依赖**：没有新增运行时依赖；仍为 `fflate`（浏览器端 ZIP 解压）。v0.6.0 不改数据结构，`StudioData.version = 7` 不变。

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
| `test/design-contract.test.ts` | DESIGN 章节 / token 与 `styles.ts` 一致（含 220 / 1180 / 1000 / 1120 / 720、衬线题字、v0.6 token、clay、断点与 required classes）；AGENTS / README / DESIGN 页面完成门禁与术语；`v06-manifest.json` 的顺序 / reviewed / 人工概要 / 宽高 / SHA-256；17 张真实 v0.6 截图存在、PNG、>100 KB、被 UI-ACCEPTANCE 逐张引用；旧截图不再存在 / 引用 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`（含 attachments），返回确定性 sessionId；`deterministicAttachments()` 记录 `images / files / admitted`；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要（v0.6.0，最终候选包）

完整逐页判定、fixture 说明、限制与尚未验证项在 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；逐张内容复核与哈希在 [docs/screenshots/v06-manifest.json](screenshots/v06-manifest.json)。

- **安装 / 数据**：最终候选包 `.releases/_tmp/v06-final/wujiaming88-dsh-creator-studio-0.6.0.tgz`，SHA-256 `3f5296201993ecd831c4723f0b4e9260e451d619240178e7918a39b127519aab`；`plugin_manager install_bundle` 返回 `version: 0.6.0`、`application: applied`。真实数据目录已先备份（保留 `~/.dsh/creator-studio/studio.backup-*`，不覆盖不删除）。clean seed：4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型 `ark / deepseek-v4-1-flash-261214`。
- **拍摄**：17 张全部在真实 DSH Desktop 0.3.0-rc.2 窗口（1512×874，浅色，简体中文）拍摄；原始 CUA webp 2693×1557 按 (486,0,2693,1557) 裁成 2207×1557 PNG（最小 v06-model-modal 150,144 B，最大 v06-platforms 696,192 B，全部 >100 KB）。逐张 `read_image` 确认页面内容归属，才写入 manifest 的 `reviewed` / `contentReview` 与哈希。裁剪左边界只保留 14px 无文字的 DSH 侧栏背景过渡，不含外部会话列表 / 账号。
- **真实上传（在最终候选包重做）**：clean seed 下打开「上传 Skill」→「选择 ZIP」→ 系统原生文件选择器 Cmd+Shift+G 到 `/tmp/cs-v05-upload-method.zip`（817 B，2 文件）→ Return、Return；真实窗口出现 Toast「Skill 已上传，校验通过并已可直接使用。」，左侧出现并选中 `upload-method` / `v1 stable`，右侧只读树显示 `SKILL.md` 与 `references/checklist.md`。`v06-skill-uploaded.png` 在 toast 仍可见时重拍，manifest 记录。上传后 7 个 Skill；验收结束从 `/tmp/cs-v06-base.json` 恢复 6 个 seed Skill。
- **真实窗口只读 / 界面操作**：切换五入口；在新建 Bot 弹窗查看 Skill 选择器与滚动后 Esc；切换 Skill 文件 `references/source-card-template.md`；打开 A/B 弹窗后 Esc；打开 / 取消编辑平台与选择模型弹窗；切到创作记录「已归档」筛选。草稿附件 / 待确认 / 执行已开始 / 记录来自下面 fixture，不是真实模型生成结果。
- **展示态 fixture（不是本轮模型结果）**：`v06-create-attachments` 用 `/tmp/cs-v05-state-real-draft.json`（手写想法 + 早前真实上传的附件引用）；`v06-create-records` / `v06-archived-records` 用 `/tmp/cs-v05-showcase.json`（2 当前 + 1 归档共 3 条记录，含手写任务书 / 占位 session id）；`v06-brief-review` 用 `/tmp/cs-v05-brief.json`（1 条待确认手写任务书）；`v06-execution-started` 用 `/tmp/cs-v05-execution.json`。均以 remove_bundle → 写 `studio.json` → install_bundle 重载，因为 Host 启用时把状态读进内存，直接改文件后点 UI 刷新不会重读。
- **真实模型调用**：v0.6.0 本轮 **0 次**，无模型费用。任务书 / 执行 / 真实工具回写 / 真实 A/B / 发布 / 回滚未在 v0.6.0 重跑；自动化 / 确定性桥覆盖不代表真实模型结果。未把历史生成结果写成 v0.6.0 结果。
- **证据闸门失败与修复**：`pnpm design:check` 首轮失败，暴露 `.cs-configSection` 只有 JSX class 没有对应样式；补规则后通过。更重要的是记录在 UX-REVIEW / UI-ACCEPTANCE 的 v0.5.0 证据缺陷：旧 `v05-create.png` 是误拍的 DSH 对话截图且含私人文字。v0.6 清理全部旧 `v05-*`，17 张真窗口重拍 + 人工读图 + manifest 哈希，并将该人工步骤写进门禁；不得把旧 tag 的该图当证据。
- **最终安装 / 数据恢复**：候选包验收后已恢复 seed 并改从合并后的 main tag tarball 安装；最终安装冒烟结果与安装来源记录在 PR 证据评论（`gh pr view` 可查），本文件不预写尚未发生的结果。

## 5. 本地障碍与排查

- Node / pnpm 版本不满足先切到 Node 22+、pnpm 10+。
- jsdom 测试里焦点 / Modal / CSS 不会重现 DSH 实际样式；视觉与原生会话问题必须在真实窗口复验。
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 先去「配置」选择模型，`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`ATTACHMENTS_UNAVAILABLE` 检查 DSH attachments 服务，`CORRUPT_STATE` 是旧 / 损坏的 v7 状态，不在原文件上修复而是备份后重置。
- 真实系统文件选择器可用 Cmd+Shift+G 前往绝对路径，再 Return 选中、Return 打开；上传完成后回读 `~/.dsh/creator-studio/studio.json` 验证落盘。v0.6 的 ZIP 上传截图保留了成功 toast；若重新拍摄，务必在 toast 消失前复制原始截图。
- 直接 `cp` fixture 到 `~/.dsh/creator-studio/studio.json` 后点 UI 刷新不会重读：Host `StudioEngine` 在插件启用时载入内存；需 `remove_bundle` → 写数据 → `install_bundle` 重新启用。
- `docs/screenshots/v06-manifest.json` 的哈希只用于防替换；截图内容归属必须逐张 `read_image` 核对并写 `contentReview`。只查尺寸、字节数、PNG 头或哈希会重演 v0.5.0 的误拍漏检。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

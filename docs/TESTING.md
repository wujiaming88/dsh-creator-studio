# 测试与验证（v0.5.0）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 逐页判定 / 未验证范围见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。**自动化或 jsdom 通过不等于页面完成**。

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

## 2. 本次实测（2026-12-18 01:41 Asia/Shanghai，Node v25.7.0 / darwin-arm64，v0.5.0 创作全生命周期）

- **`pnpm verify`：全绿，exit 0。**
- **测试文件**：23 passed / 23；**测试**：182 passed / 182（含 `test/design-contract.test.ts` 5 项）。新增 `test/lifecycle.test.ts`、`test/attachments.test.ts`、`test/skill-upload.test.ts`；并扩充 `studio`、`agent-session`、`session-prompt`、`server`、`host-plugin`、客户端各页测试。
- **覆盖率**（v8，全部文件）：

| 指标 | 实测 | 门槛 |
| --- | ---: | ---: |
| Statements | 99.17% | ≥ 95% |
| Branches | 92.42% | ≥ 90% |
| Functions | 99.41% | ≥ 95% |
| Lines | 99.58% | ≥ 98% |

  未覆盖的主要是防御分支：`src/client/pages-create.tsx` 分支 83.83%、`factory.tsx` 84.07%、`core.tsx` 86.66%、`pages-studio.tsx` 91.66%；Host 端覆盖较完整（`studio.ts` 分支 95.40%、`agent-session.ts` 96%、`attachments.ts` 100%、`skill-folder.ts` 99.43%）。没有降低 `vitest.config.ts` 门槛。

- **性能基准（本地、确定性桥，不是跨机器 SLA）**：dataset = 44 roles · 46 Skills · 43 channels · 40 creations · `studio.json` 141.8 KiB；9 项操作全部 PASS。

| 操作 | n | mean | p95 | budget |
| --- | ---: | ---: | ---: | ---: |
| snapshot.read | 60 | 0.03 ms | 0.04 ms | 100 ms |
| role.save | 40 | 0.82 ms | 1.87 ms | 150 ms |
| channel.save | 40 | 0.68 ms | 0.78 ms | 150 ms |
| skill.agentSave | 40 | 1.25 ms | 1.58 ms | 150 ms |
| creation.start | 40 | 1.41 ms | 1.65 ms | 200 ms |
| brief.submit | 40 | 1.51 ms | 1.69 ms | 150 ms |
| creation.execute | 30 | 1.56 ms | 1.84 ms | 250 ms |
| skill.compare | 30 | 1.64 ms | 2.04 ms | 250 ms |
| snapshot.read.large | 30 | 0.35 ms | 0.40 ms | 200 ms |

- **构建产物**：`dist/index.js` 137.2 kb（140,493 B；新增 attachments 桥与生命周期动作，`yaml` 保持 external）、`dist/client.js` 348.0 kb（356,315 B；新增附件 / 上传 / 生命周期 UI 与 fflate ZIP 解析）。`dist/` 已由本次 `pnpm verify` 重新生成，提交前须保持最新。
- **设计契约**：`DESIGN.md` frontmatter `version: 0.5.0`、`package.json` 0.5.0；token / 断点 / 大标题字号与样式表一致；required runtime classes 与新增的 `.cs-skillPicker` / `.cs-uploadChoices` / `.cs-attachmentChip` / `.cs-briefFiles` / `.cs-uploadError` 都在 DESIGN 与运行时存在；17 张 `v05-*` 截图均为 2207×1557 PNG、>100 KB、被 UI-ACCEPTANCE 引用，旧 `v03-*` 已移除；Bot / 平台术语与页面完成门禁由测试约束。
- **依赖**：唯一新增运行时依赖是 `fflate`（浏览器端 ZIP 解压，用于上传 Skill）；`pnpm-lock.yaml` 已同步。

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
| `test/client-*.test.tsx` / `client-bootstrap.test.ts` / `format.test.ts` | 五个入口渲染 / 状态 / 操作 / 弹窗 / 错误 toast；创作页草稿 / 附件 / 生命周期 / 复用 / 删除确认；Skill 上传弹窗（ZIP、文件夹、拒绝、错误、空 / 非空库）；Bot Skill picker 信息；平台 / 配置拆分；A/B 迟到响应；可访问名称 / aria-pressed / Esc / focus；时间格式化；模块加载与注册 |
| `test/design-contract.test.ts` | DESIGN 章节 / token 与 `styles.ts` 一致；三条断点；AGENTS / README / DESIGN 页面完成门禁与术语；17 张真实 v0.5 截图存在、PNG、>100 KB、被 UI-ACCEPTANCE 引用；旧截图不再引用 / 存在 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`（含 attachments），返回确定性 sessionId；`deterministicAttachments()` 记录 `images / files / admitted`；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要（v0.5.0，临时构建）

完整逐页判定、fixture 说明、限制与尚未验证项在 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。

- **安装 / 数据**：工作树临时包 `.releases/_tmp/v05-lifecycle/wujiaming88-dsh-creator-studio-0.5.0.tgz`，`install_bundle` 返回 `application: applied`、version `0.5.0`。验收前 v6 备份为 `~/.dsh/creator-studio/studio.backup-v0.6-pre-v0.5.0-20261218-011947.json`；v7 seed 基础状态 4 Bot / 6 seed Skill / 3 平台 / 0 creation / 0 draft，模型 `ark / deepseek-v4-1-flash-261214`。
- **拍摄**：17 张全部在真实 DSH Desktop 0.3.0-rc.2 窗口拍摄（原始 2693×1557 webp 按 x=486 裁成 2207×1557 PNG，最小 123,844 B / 最大 637,778 B）。
- **真实上传**：通过 DSH 原生文件选择器上传 `cs-v05-upload-method.zip`（817 B，2 个文件）→ 新 `upload-method v1 stable`、Toast「Skill 已上传，校验通过并已可直接使用。」；之后从干净 seed 的 v7 数据实际上传 `cs-v05-attachment-cover.png`（900×560，12,050 B）与 `cs-v05-attachment-notes.md`（223 B），填想法、选平台并点「保存草稿」；回读 `studio.json` 有 DSH image / file refs（sha256:0f53… / sha256:b473…），DSH store 实际对象存在。
- **真实窗口只读 / 界面操作**：切换五入口；打开 Bot 编辑弹窗看 Skill picker 后取消；切换 Skill 文件；打开 A/B 弹窗填入任务使按钮启用后关闭；打开平台 / 模型弹窗后取消。未保存 Bot / 平台 / 模型，未运行 A/B。
- **展示态 fixture（不是本轮模型结果）**：`v05-create-records` 与 `v05-archived-records` 用 `/tmp/cs-v05-showcase.json`（3 条记录，含真实附件引用 / 手写任务书 / 占位 session id）；`v05-brief-review` 用 `/tmp/cs-v05-brief.json`；`v05-execution-started` 用 `/tmp/cs-v05-execution.json`。均从已备份并重写的临时 v7 状态恢复后拍摄。
- **真实模型调用**：本轮 **0 次**，无模型费用。任务书 / 执行会话首条消息的真实附件块与 `admitPromptContent`、真实工具保存、真实 A/B、发布 / 回滚都只在自动化 / 确定性桥中覆盖，未真实执行；不把历史生成结果写成 v0.5.0 结果。
- **桌面锁定**：验收中两次被 macOS 锁屏打断，经用户解锁后重新打开雕龙阁、重取停止的步骤并继续；最终 17 张无锁屏 / 系统弹窗 / 遮挡。平台锁定恢复记录在 UI-ACCEPTANCE。

**未在真实窗口验证**：付费主流程（生成任务书 / 开始创作 / 真正执行）、真实工具回写、真实会话附件接收、真实 A/B、错误 / 禁用态全覆盖（附件超限 / 损坏、Skill 校验失败、无模型 / 无 attachments 等）、Skill 文件夹选择、Bot / 平台 / 模型 / Skill 写操作保存与删除、生命周期按钮点击（标记完成 / 重新打开 / 归档 / 恢复 / 复用 / 删除确认）、窄屏 / 深色 / 英文、完整键盘 / 读屏、并发与跨 DSH 版本。最终 main tag 的安装、干净 seed 冒烟与证据见 UI-ACCEPTANCE「复验记录」。

## 5. 本地障碍与排查

- Node / pnpm 版本不满足先切到 Node 22+、pnpm 10+。
- jsdom 测试里焦点 / Modal / CSS 不会重现 DSH 实际样式；视觉与原生会话问题必须在真实窗口复验。
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 先去「配置」选择模型，`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`ATTACHMENTS_UNAVAILABLE` 检查 DSH attachments 服务，`CORRUPT_STATE` 是旧 / 损坏的 v7 状态，不在原文件上修复而是备份后重置。
- 真实系统文件选择器可用 Cmd+Shift+G 前往绝对路径，再 Return 选中、Return 打开；上传完成后回读 `~/.dsh/creator-studio/studio.json` 验证落盘。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

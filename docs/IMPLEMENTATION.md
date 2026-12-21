# 实现说明（v0.12.1 空态修复 / v0.12.0 唯一主 Bot 对话 composer / v0.11.0 合并创作入口 / v0.10.0 架构终态）

> 本文记录 v0.10.0 架构终态、v0.10.1 交互可靠性补丁、v0.11.0 composer-centric 统一创作页与 v0.12.0 唯一主 Bot 对话 composer 的实际实现；v0.12.1 只调整空态与历史态布局。旧版本的 `studio.json` v9 / v8→v9 迁移与自研记忆引擎已在架构迁移中删除；历史说明不再作为当前行为依据。

## 1. 技术栈与边界

| 层 | 当前实现 |
|---|---|
| 业务持久化 | SQLite（`better-sqlite3@13.0.3`）+ Drizzle ORM（`drizzle-orm@0.45.4`），`StudioDatabase` 单事务整库写；新库直接 seed；**不读取旧 JSON、不迁移** |
| 领域 / 边界校验 | Zod `4.6.7`：`src/shared/schemas.ts`（22 个 schema + `studioDataSchema`）、`src/shared/action-schemas.ts`（每个 Studio action 的 payload 形状）、`server.ts` 的 `actionRequestSchema`；领域状态规则仍在 `StudioEngine` |
| UI 交互原语 | `radix-ui@1.9.1`：Modal→Dialog、ConfirmDialog→AlertDialog、Switch→Switch；Select 暂保留原生 `<select>`（既有 `<option>` children API） |
| 长期记忆 | 官方 MemOS DSH 本地插件 `@memtensor/memos-local-plugin@2.0.22`；雕龙阁无自研记忆 store / action / tool / UI |
| 离线评测 | `promptfoo@0.120.0` 程序化 `evaluate()`；15 golden cases / 61 assertions；不依赖 CLI dashboard，不调用模型 API |
| 其他 | TypeScript、React、esbuild（`dist/index.js` / `dist/client.js` 提交）、fflate、yaml、Vitest v5 |

`src/shared/types.ts` 保留领域 TypeScript 接口；`src/shared/schemas.ts` 的 Zod 推断类型与接口有一致性测试。`StudioData` 无 `version` 与 `memories` 字段。旧 `MemoryEntry` / 记忆作用域等类型已删除。

### 客户端 bundle 与交互边界（v0.10.1）

- **宿主 React 唯一性：** `scripts/build.mjs` 的客户端 esbuild 将 `react`、`react-dom`、`react/jsx-runtime` 设为 external；输出包进 `__ModuleLoader__.load({ id, factory(require) { ... } })`，由宿主 `require('react')` 得到的 React 调用 `createPlugin(React)`。`dist/client.js` 中不包含第二份 React；否则 Radix Dialog / AlertDialog / Switch 首次渲染会抛 hooks 错误并白屏。
- **API 超时与中止：** `src/client/api.ts` 的 `createApi` 用 `AbortController` + 超时 Promise 包住请求与 JSON 响应体读取；`snapshot` 默认 10 秒、普通 action 120 秒、`skill.compare` 600 秒；超时映射为 `StudioApiError(code='TIMEOUT')`，普通 fetch 失败仍是 `NETWORK_ERROR`。
- **渲染与加载恢复：** `factory.tsx` 的 `App` 外层与页面区各有 `ErrorBoundary`（页面失败可切换到其他页或重试 / 重新加载；壳层失败有完整样式化 fallback）；`assertStudioSnapshot` 在进入页面状态前校验顶层数组与 `mainBot` / `creationDraft` 形状；加载使用序号防止迟到响应覆盖，会话刷新有 400ms 超时。
- **动作与交互状态：** `runAction` / `refresh` 经 `enqueueTask` 串行排队，busy 在所有任务完成后才复位；页面收到 `busy` 并禁用重复入口；Modal / ConfirmDialog 接受 `busy` 并阻断关闭，表单字段在请求期间 disabled；`openSession` 防止重入并给即时 toast。失败不会关闭确认框或清空旧 snapshot。

## 2. SQLite + Drizzle

- 实现：`src/host/db/schema.ts`（8 张表）、`src/host/db/studio-db.ts`（`StudioDatabase`）。
- 路径：`<studioRoot>/studio.db`。`studioRoot` 默认 profile 模式 `$DSH_PROFILE_DIR/data/creator-studio`（当前桌面 profile 即 `~/.dsh/creator-studio`），否则 `~/.dsh/creator-studio`。
- 表：`bots`、`skills`、`channels`、`creations`、`creation_drafts`、`main_bot`、`main_jobs`、`main_approvals`。每条集合用 `ordinal` 保持数组顺序；`creation_drafts` / `main_bot` 是 0 或 1 行；JSON 字段由 Drizzle 的 `text({ mode: 'json' })` 管理。
- SQLite 设置：WAL、`foreign_keys=ON`、`busy_timeout`；只在新库写 `PRAGMA user_version=1`。读到其他版本、缺表、坏表或 Zod 不接受的字段，统一报 `StudioError('…','CORRUPT_STATE')`，不覆盖旧数据。
- `read()` 逐表读出并按 ordinal 组装 `StudioData`，缺失的可选字段不写入对象（`undefined` 而非 `null`），`brief` / `model` / `mainBot` / `creationDraft` 的 null 语义保持；随后 `studioDataSchema.parse()`。
- `write(data)` 在一个 `db.transaction` 内先清空全部表再按 ordinal 插入当前集合；成功才提交。`StudioEngine.dispatch` 只在事务成功后替换内存快照，失败保持旧状态。
- `load()` 变成：打开 DB → 读/校验 → 幂等补齐内置生成 Skill → 标记恢复态；**没有 JSON 读取、备份升级、v8/v9 校验或任何迁移分支**。
- 旧 `studio.json` 与 `memory.json` 即使留在数据目录也不会被读取；旧备份、旧 sessions / briefs 在本次验收时按用户授权归档到 `/tmp` 后清理，不进入运行时数据。

## 3. Zod 边界

1. **HTTP envelope** `server.ts`：`actionRequestSchema` 校验 `{ type: string, payload?: looseObject }`；非法 body / payload 数组 / 字符串 / 缺 type → HTTP 400 `INVALID_ACTION`。缺少 payload 视作 `{}`。
2. **动作 payload** `studio.ts dispatch`：每个 `case` 在 `actionPayloadSchemas` 有一个 looseObject schema；`safeParse` 失败在 `applyAction` 前抛 `StudioError('操作参数格式不正确：…', 'VALIDATION_ERROR')`，不修改状态。loose 保留未知字段给领域层；必填文本、id 存在性、状态机、不可重复执行等仍由 `applyAction` 的业务规则抛原错误码。
3. **持久化结构**：`StudioDatabase.read()` 用 `studioDataSchema.parse`；`schemas.ts` 另导出各子 schema、`parseStudioData`、`safeParseStudioData`。`studioDataSchema` 默认 strip 未知字段，不保留旧 `version` / `memories`。
4. **工具参数**：Host 工具由标准 JSON Schema 声明形状，调用后经 `engine.dispatch` 再经过同一套 Zod + 领域校验；schema 文件不负责业务状态。`test/action-schemas.test.ts` 枚举 `StudioEngine.applyAction` 的全部 case，确保每个 action 都有 schema，并用类型错误样例确认不写状态。

## 4. StudioEngine 动作表

所有状态变更只经 `StudioEngine.dispatch`；`snapshot` 返回独立副本，dispatch 串行。`model.catalog` 只读。动作按当前 case 列出（共 40 个）：

| 组 | 动作 |
|---|---|
| 创作 | `creation.start`、`creation.execute`、`creation.draft.save`、`creation.draft.clear`、`creation.attachment.add`、`creation.attachment.remove`、`creation.complete`、`creation.reopen`、`creation.archive`、`creation.restore`、`creation.reuse`、`creation.delete`、`brief.submit`、`execution.complete` |
| Bot / 平台 / Skill | `role.save`、`role.delete`、`channel.save`、`channel.delete`、`skill.agentSave`、`skill.upload`、`skill.publish`、`skill.rollback`、`skill.delete`、`skill.authoring.start`、`skill.compare` |
| 主 Bot 会话与任务 | `main.chat`、`main.start`、`main.model.save`、`main.task.start`、`main.task.revise`、`main.job.status`、`main.job.worker_event`、`main.skill.start`、`main.skill.followup`、`main.skill.compare`、`main.skill.compare_done`、`main.skill.compare_failed`、`main.request.publish`、`main.approval.decide` |
| 目录 | `model.catalog`（只读） |

**唯一对话入口**：`main.chat { text, attachmentIds? }` 先校验文本（8000 字符内）和附件 id；没有主会话时用本次文本作为首条 greeting 启动持久主会话（`source.kind = user`），已有会话走 `followup`（`source.kind = creator-studio`）；`resumed` 时的转发失败或没有 followup 桥映射为 `MODEL_UNAVAILABLE`，dispatch 回滚 clone。成功后清空 draft 的 idea / roleId / channelIds，保留 attachments 作为待用附件；`main.task.start` 省略 `attachmentIds` 即继承全部待用附件，`[]` 为不用，成功后 draft 整体清空。

**两段式授权**：`creation.start` 建创作记录并启动任务书会话；`brief.submit`（工具专用）保存草稿并写 `briefs/<id>.md`，可重复覆盖；用户点「开始创作」才触发 `creation.execute`，读取当前 Bot / 平台 / 模型与绑定 Skill，写 `executionSessionId` / `executionAgentPreset` / `executedAt` 并启动执行。此后 `brief.submit` 与同一 creation 的第二次 execute 被拒绝。执行 Agent 可经 `creator_studio_execution_complete` → `execution.complete` 幂等写 `completedAt`。

主 Bot 的确认卡只能由 `main.approval.decide` 改变；批准执行会重新检查卡状态、`contentDigest` 与是否已有执行会话，再调用 `startExecution` 并创建 execution job；旧卡或重复点击不二次启动。Skill 发布卡同样绑定草稿摘要，Skill 任意变化使其 pending 发布卡 superseded。

草稿 / 附件规则、归档 / 恢复 / 复用 / 删除保护、Skill 草稿与稳定版本不变量的完整逻辑仍在 `src/host/studio.ts`；`test/studio.test.ts`、`test/main-bot.test.ts`、`test/lifecycle.test.ts`、`test/generation-skills.test.ts` 覆盖。

## 5. 会话、Prompt 与工具

- `src/host/agent-session.ts`：真实 DSH `agents.create`、`agentPresets.resolve/mount`、`systemPrompt.section`、`followup`、`whenIdle`；任务书 / 执行 / Skill 作者化是持久可聊会话；A/B 使用 `compareSkill` 的一次性会话。
- Prompt：`src/host/session-prompt.ts`。主 Bot prompt 包含 8 个工具的职责、确认卡闸门、来源标注规则、MemOS 自动召回与 `<memos_context>` 可能过时的说明；`creator_studio_main_snapshot` 不含 memories。任务书 / 执行 / Skill / 媒体 Prompt 仍由该文件生成，Promptfoo 断言其关键契约。
- `src/host/main-tools.ts`：8 个主控工具只在 caller 为 `mainBot.sessionId` 时可用；工具面不含批准 / 执行 / 发布 / 记忆写入。工具清单与插件工具总数（3 写回 + 8 主控 + 4 媒体 = 15）由 `test/main-tools.test.ts`、`test/host-plugin.test.ts` 断言。
- 写回工具：`src/host/brief-tool.ts`、`skill-tool.ts`、`execution-tool.ts`；媒体工具：`src/host/media-tools.ts`（模型与 key 从 DSH 模型目录 / DSH credentials 解析，产物写会话 cwd `outputs/`）。
- 原生 Skill 挂载：`src/host/skill-mount.ts` 把 stable 文件夹写入会话 cwd 的 `.dsh/skills/<slug>/`；preset 支持原生 Skill 时走 `skill` 工具，挂载失败才回退全文注入。`generation-skill-files.generated.ts` 由 `pnpm sync:builtin-skills` 生成，不要手改。

## 6. 统一创作工作台、Radix 与长期记忆 UI

- `src/client/factory.tsx`：全局导航只保留创作 / Bot / Skill / 平台四项并默认创作（`__view='main'` 仅作为兼容别名落到创作）；没有主 Bot 页面分支。`创作` 的全局徽标统一聚合 `pending approvals + pending briefs`。品牌按钮回创作对话。`mainChatAccess.retainSession` 由 factory 注入：先 `waitForNativeSession`（刷新并等待会话进入 DSH 列表），再 `sessions.retain(sessionId, { source:'gateway', facets:{ conversation:true } })`；不可用时报明确错误。
- `src/client/pages-create.tsx` 是唯一创作工作台：页头下 `.cs-createWorkspace` 为 `minmax(0,1fr) + 292px` 双栏（`grid-template-areas: "main rail"`；<=1040px 切单列，rail 先变横向入口条）。
  - **主区**：默认显示主 Bot 对话（`useMainConversation(mainChat, mainBot?.sessionId)` 读取 retained session 的 `eventSource` / `session`，发布 messages / hasMore / running / sessionError，提供 retry 与 loadOlder）；`showChatLog` 仅在存在消息、`hasMore`、running 或 loading / error / unavailable / sessionError 时渲染 `.cs-mainChatLog`；无消息且非状态时为 `false`，改渲染一行紧凑 `.cs-mainChatWelcome` 并把 `.cs-chatComposer--start` 加在 composer 上。log 内渲染过滤后的 user / assistant 气泡并自动滚到底部。`createView` 可取 `chat / review`；`showingReview` 时显示 `BriefReview`（顶部「返回对话」），否则显示唯一 composer。`workspaceView` 可取 `chat / approvals / tasks / records`。有 pending 时对话上方只加 `Notice`；新任务书保存并从未待确认变待确认时自动切 `review`。`approvals` 先复用 `MainApprovalList`，再列 `.cs-briefQueue` 的待确认任务书。`tasks` 复用 `MainJobList`；`records` 复用原记录筛选与生命周期动作。无数据时分别用 `EmptyState`。发送 `main.chat` 成功清空输入 / Bot / 平台选择并保留待用附件；失败保留；不再调用 `creation.start` / `creation.draft.save` / `main.start`。
  - **唯一 composer**：`TextArea` aria-label「给主 Bot 发消息」，可选 `Select`「指定 Bot（可选）」（默认「由主 Bot 选择」，初始 `roleId` 只取 savedDraft 中有效的 roleId，无 fallback）与平台 chips「指定平台（可选）」（默认全不选），附件上传到 `creationDraft.attachments`；`buildMainComposerMessage` 只给主动选择的字段加 `【本次指定】` 前缀。按钮是「清空输入」与「发送」/「发送中…」；`Cmd/Ctrl+Enter` 发送；忙碌 / 上传 / 空文本禁用。没有「开始 / 继续对话」总控卡、保存草稿或生成任务书按钮。
  - **右侧 `cs-createRail`（`aside aria-label="创作侧栏"`，内部 nav `aria-label="创作工作台"`）**：`.cs-railHeading` → `.cs-railNav` 的「对话 / 待确认 / 任务 / 创作记录」（`button`、`aria-current=page`、数字徽标）→ `.cs-railMemory` 的 MemOS 说明与 `MEMOS_VIEWER_URL` 外链。模型按钮在对话标题旁（`MainModelModal`），`在 DSH 中打开` 调 `uiWorkspace.openSession(mainBot.sessionId)`。`main.approval.decide` 仍由 `decide` 处理，`decisionNote` 只在待确认视图显示；busy / deciding 锁保持。
  - **状态与滚动**：`workspaceView` 变化时滚回 `#cs-create-workspace-top`；进入 `BriefReview` 滚到 `#cs-brief-review`；复用草稿成功后回对话输入并聚焦 `#cs-creation-idea`。
- `src/client/main-chat.ts`：纯函数投影 `mainChatMessages(entries)`（只处理 event；user/message 仅接受 source.kind `user` / `creator-studio`，硬跳过 `[雕龙阁主 Bot 启动]` / `[雕龙阁任务事件]` 前缀；assistant 只取 text block；附件只显示 image / file block 的 name）与 `buildMainComposerMessage(raw, { roleName?, channelNames? })`。
- `src/client/pages-main.tsx`：不再作为一级页面；保留并导出 `MainModelModal`、`MainApprovalList`、`MainJobList` 给创作页复用，`MainPage` 只保留为历史组件与 `test/client-main.test.tsx` 的组件级测试对象（它不在导航中渲染）。`createMainPages` 在 `factory.tsx` 中先于 `createCreatePages` 创建并传入。
- `src/client/styles.ts`：v0.11 在 `.cs-shell` 下追加创作工作台类（`.cs-createWorkspace` / `.cs-createRail` / `.cs-railNavItem` / `.cs-briefQueue` 等）；v0.12 删除 `.cs-railMain*` 总控卡样式，新增 `.cs-mainChat*`、`.cs-chatMsg` / `.cs-chatBubble` / `.cs-chatFiles` / `.cs-chatComposer` 等对话气泡与唯一 composer 样式；沿用既有暖纸与墨绿色 token；1040px / 760px 响应式规则藏在同一层；没有新的全局 token，`.cs-page.cs-createPage` 放宽到 1180px 以容纳主区 + 侧栏。`.cs-mainChatLog` 高度随内容自适应，最大 `min(34vh, 340px)`（v0.12.1 移除固定最小 220px；无消息状态用 `.cs-mainChatLog--status` 透明无边框）；`.cs-mainChatWelcome` 为一行左对齐紧凑提示，`.cs-chatComposer--start` 的 textarea rows=5 / min-height 132px 使起始 composer 成为首屏主体；1512×948 窗口下空态 / 历史态 / pending 态的唯一 composer 均完整可见。
- `src/client/ui-kit.tsx`：
  - Modal 由 Radix Dialog 提供，ConfirmDialog 由 Radix AlertDialog 提供，Switch 由 Radix Switch 提供；通过 `.cs-modalHost` portal 留在 `.cs-shell` 内，暖纸 token 与 CSS 类保持。
  - `title` / `subtitle` / `children` / `footer` / `onSubmit` / `onClose` 等 kit API 保持；焦点圈定、Esc、焦点归还、ARIA 交给 Radix；`ModalHost` 用于 portal。
  - `Select` 暂保留原生 `<select>`：页面与测试直接传 `<option>` children，并用 `onChange(event)` / `fireEvent.change` 读取值；本版未迁移到 Radix Select，文档与契约测试明确记录。
- 长期记忆区（创作工作台底部）只展示 MemOS 说明、Viewer 链接；旧记忆卡片、候选审核、启停、编辑、导入 / 导出等 UI 与 CSS 已删除。`test/client-main.test.tsx` 仍断言 MainPage 旧记忆按钮不存在、Viewer 链接 `href/target/rel` 正确；`test/client-create-workspace.test.tsx` 断言新工作台 rail 的入口 / 计数 / 主 Bot 对话行为；`test/client-main-chat.test.tsx` 断言 retained session 投影、错误 / 重试 / loadOlder / 卸载释放与附件气泡。
- 页面通过 snapshot / action HTTP 读取 / 写入；主 Bot 消息复用 DSH retained session 的 `eventSource` / `session`（`mainChatAccess.retainSession`）；打开工作会话与「在 DSH 中打开」用 `uiWorkspace.openSession`；`src/client/factory.tsx` 提供 App shell / runAction / 恢复入口。

## 7. Promptfoo 离线 golden 与 CI

- `evals/promptfoo/golden.json`：15 个 case（主 Bot 工具面、8 类 golden 路由、聊天确认≠点击确认卡、MemOS 不写记忆、确认卡摘要失效、任务书 / Skill / 执行 Prompt 契约）。
- `evals/promptfoo/oracle.ts`：确定性 oracle，直接调用真实 `createMainTools`、真实 prompt builder、真实 `StudioEngine` / fixture 验证摘要失效；不调用模型、不联网。
- `scripts/eval-promptfoo.ts`：读取 golden，调用 Promptfoo `evaluate()`，用函数型 provider 与 javascript assertions；打印 `Promptfoo offline golden: 15/15 passed`（61 assertions）；失败设置 exitCode。
- 命令：`pnpm eval:promptfoo`；`pnpm verify` 顺序为 `typecheck → build → test:coverage → eval:promptfoo → bench`。
- `.github/workflows/ci.yml`：Node 24 + pnpm 10.32.1，`pnpm install --frozen-lockfile` 后 `pnpm verify`。不把付费模型评测放进普通 CI。
- Promptfoo CLI 的本地 SQLite dashboard 依赖嵌套 `better-sqlite3@12.11.1` 原生绑定；当前用程序化 API 避开该 CLI 依赖，不要求额外批准构建脚本。相关背景见 `docs/TESTING.md`。

## 8. 数据目录与运行时

- `<studioRoot>/studio.db`（+ WAL/SHM）：Studio 业务状态。
- `<studioRoot>/briefs/<creationId>.md`：确认后的任务书 Markdown（文件仍由 Host 原子写）。
- `<studioRoot>/sessions/<session-id>/`：原生会话 cwd；Skill 挂载在 `.dsh/skills/`，媒体产物在 `outputs/{image,video,audio,3d}/`。
- `~/.dsh/memos-plugin/data/memos.db`、`~/.dsh/memos-plugin/`：MemOS 官方插件自有数据；Viewer `http://127.0.0.1:18801`。雕龙阁不读写它的表，也不在 Studio schema 中建 memories。
- 旧 `studio.json`、`memory.json`、旧 `briefs/`、旧 `sessions/` 与旧备份在本次验收时已归档出数据目录，不参与运行时；没有任何旧 JSON 恢复 / 迁移路径。

## 9. 测试与命令

```bash
pnpm verify              # typecheck + build + coverage + promptfoo + bench
pnpm test                # vitest
pnpm test:coverage       # 门槛 lines≥98 / functions≥95 / statements≥95 / branches≥90
pnpm design:check        # 设计契约 + 截图证据
pnpm eval:promptfoo      # 15 离线 golden / 61 assertions
pnpm bench               # 本地性能预算
pnpm build               # dist/index.js + dist/client.js
```

当前实测见 [docs/TESTING.md](TESTING.md)：36 test files / 383 tests，statements 97.5% / branches 90.0% / functions 97.56% / lines 98.95%，Promptfoo 15/15。**不降低 `vitest.config.ts` 阈值。**

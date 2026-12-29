# 多执行运行时：ACP 2.0 实现与验证（DSH / Codex / Claude Code）

> 状态：**已实施（v0.28.0）**。第 1–9 节保留调研与设计背景；最终实现采用 **ACP 2.0（Preview）**、会话级运行时、远端私有配置隔离与真实 CLI 会话，用户要求不依赖 `dsh-remote-ssh`（只参考/拷贝思路），并只在雕龙阁可见。
>
> 实现边界：仅在 `devbox_sg` 隔离目录验证 Codex `0.180.0` / Claude Code `2.1.358`；未升级/重启用户真实 `remote-primary`（0.27.4，PID 117841）或 `devbox2`（0.27.6，PID 343533）；实验凭据副本已清理。

## 0. 实施结果（v0.28.0）

- **协议与版本**：`@agentclientprotocol/sdk@2.16.1`（`experimental/v2/unstable`）；`@agentclientprotocol/codex-acp@2.18.0`、`@agentclientprotocol/claude-agent-acp@0.120.1` 固定版本。初始化协商 `protocolVersion: 2`，使用 `session/new`、`session/resume`、`session/prompt`、`session/cancel`、`_session/steering`、`session/set_config_option`、`session/close`；`session/resume` 不重放历史。
- **会话级运行时**：`conversation.runtime`（`dsh` / `codex` / `claude-code`）与 `conversation.runtimeConfig`（`model` / `reasoningEffort` / `mode`）持久化到 SQLite v6；`conversation.runtime.set` 仅未开始草稿可改，首条消息后锁定。ACP 对话禁止 DSH 的 `conversation.model.set` / `conversation.preset.set`。
- **远端隔离**：`AcpRuntimeProfiles` 检测远端 CLI、将适配器安装到 `~/.local/share/dsh-creator-studio/acp/v2`（`CS_ACP_RUNTIME_DIR` 可覆盖），把 `~/.codex` / `~/.claude` 最小配置导入 `<studioRoot>/runtime-profiles/<runtime>`，并以私有 `HOME` / `CODEX_HOME` / `CLAUDE_CONFIG_DIR` 启动；Codex 过滤 hooks/features/MCP 等配置、保留 `model_providers` 与 `env_key`，Claude 只保留 `env` / `permissions` / `effortLevel` / `autoCompactWindow` / `model` / `modelPicker`，并复制 `.credentials.json`。不改系统 CLI、全局配置或密钥。
- **Skill / Prompt / MCP**：Bot 绑定 stable Skill 挂载到 `.codex/skills` / `.claude/skills`；系统 Prompt 按运行时生成；通过每会话 token 的 loopback MCP 工具服务注入 `creator_studio_brief_save` / `creator_studio_execution_complete`，复用 StudioEngine 的 `brief.submit` / `execution.complete` 语义。
- **会话管理**：`AcpRuntimeManager` 处理会话启动/恢复、模型/推理/权限模式设置、队列与 `_session/steering`、取消、权限交互与重复回答幂等、适配器退出、事件日志 `.creator-studio/runtime-events.ndjson`、`session/state|events|follow|queue`、`/interactions` 与 `/interaction/answer`；`capabilities().activeWork` 纳入 ACP 活跃会话与待确认权限。
- **安全默认与用户控制**：Codex 默认 `workspace-write`，Claude Code 默认 `acceptEdits`；权限请求在 UI 中显式回答（`allowed-once` / `rejected`），未回答前会话保持等待；适配器与 CLI 升级需重新准备并显式确认。
- **UI**：远端配置页新增「执行运行时」tab（DSH / Codex / Claude Code 状态、CLI / 适配器版本、模型数、准备确认弹窗）；远端创作页上下文条新增会话级运行时选择（开始后锁定）与 ACP 模型 / 推理选择器（`createRuntimeModelPicker`）；ACP 对话隐藏 DSH Preset。
- **验证**：自动化覆盖配置隔离、探测、ACP 会话、管理器、MCP 脚本、远端路由 / 客户端 / 控制层、StudioEngine 运行时动作、Skill 多目录、Prompt 与 UI；真实 `devbox_sg` 隔离 DSH 服务上 Codex / Claude Code 均跑通「运行时选择 → Bot 设定 → Skill → 任务书保存 → 开始创作 → 完成」闭环，详见 `docs/REMOTE-ACCEPTANCE.md` 与 `docs/TESTING.md`。
- **已知边界**：ACP 2.0 仍为 Preview；仅支持远端会话级 Codex / Claude Code，不支持本地执行环境派发；真实窗口截图验收与最终发布事实见 `docs/UI-ACCEPTANCE.md` / `docs/CHANGELOG.md`。

## 1. 结论摘要

1. **协议选 ACP，不用 A2A 做执行通道。** ACP 是「客户端 ↔ 编码 Agent」的会话协议，原生覆盖流式更新、工具调用、权限请求、取消、会话恢复、配置项与 MCP；Codex 与 Claude Code 都有官方 ACP 适配器。A2A 是「Agent ↔ Agent」的任务协议（HTTP/JSON-RPC、AgentCard、Task/Artifact），两者 CLI 都不原生支持，需要自己包一层服务，且缺少 ACP 式的逐轮权限审批与编辑器会话语义。A2A 可以留作未来把雕龙阁/外部 Agent 互通的网关，不作为本次执行层。
2. **本机 Host 产品与 UI 不需要重写。** 在远端雕龙阁运行时内增加「运行时路由」：`dsh` 继续走现有 DSH 原生 Agent；`codex`、`claude-code` 走 ACP 适配器。对上层仍暴露同一套 Studio 动作、会话事件和权限交互；本机 Host 只增加按对话运行时选择观察通道（DSH 网关或远端 Studio 会话接口）的分发。
3. **Bot 设定用 ACP `systemPrompt`（append）传入，实验已确认两个适配器都生效；** 起任务时在首条 prompt 里写 Bot 设定也可行，但 systemPrompt 更干净，不会把 Bot 设定伪装成用户消息。
4. **绑定 Skill 通过工作区目录挂载，实验已确认两个 Agent 都会真正读取并执行：** Codex 用 `<cwd>/.codex/skills/<slug>/SKILL.md`，Claude Code 用 `<cwd>/.claude/skills/<slug>/SKILL.md`。但**必须隔离 CLI 的用户级配置目录**，否则用户全局 skills/plugins 会全部进入会话（实测 Codex 暴露 103 个命令、Claude 暴露 160 个命令）；隔离后只保留绑定 Skill 与 CLI 内置命令。
5. **任务书 / 执行完成工具通过 ACP 会话注入 Studio MCP Server 实现，实验已确认两个 Agent 都会调用 `creator_studio_execution_complete`。** 因此 `creator_studio_brief_save`、`creator_studio_execution_complete` 和交付清单可以复用现有 `StudioEngine` 语义，不需要让 Codex/Claude 通过 prompt 猜完成时机。
6. **权限审批、取消、跨进程恢复都已实测可行：** 两个适配器都会发 `session/request_permission`，都有 `allow_once` / `reject_once` 类选项；`session/cancel` 返回 `stopReason: cancelled`；在隔离配置目录并优雅 `session/close` 后，调研阶段用 `session/load`、最终实现用 ACP 2.0 `session/resume` 跨适配器进程恢复上下文（不重放历史）。Codex 在未优雅关闭时出现过 `session in use by another Codex client`，这是必须处理的恢复边界。
7. **仓库/环境里已有可复用资产：** 桌面 profile 已安装 `@wujiaming88/dsh-remote-ssh`（炼丹炉）3.0.0-rc.219，它已经实现了远端 Codex/Claude Code ACP 会话（持久 worker、权限 broker、steering、fork、侧边对话、统计等），并固定了本次实测同版本的适配器。建议把它的 ACP 核心抽成共享库复用，而不是在雕龙阁里再写一套长期 ACP 栈；`dsh-subagent-codex` / `dsh-subagent-claude-code` 是一次性 subagent，不适合作为 Studio 主会话。
8. **可行性结论：可行，建议先做远端 MVP。** 主要风险集中在会话持久化/未知结果、技能与凭据隔离、模型配置差异、权限与升级期间的活跃任务保护；这些都有明确的设计对策，详见第 6、7 节。

## 2. 现状：远端 Studio 的任务现在怎么跑

- 本机侧：`CreateWorkspace`（本地/远端复用）、`RemoteCreatePage` 适配器、`LocalRemoteController`、`RemoteDshClient`。本机 Host 通过 SSH 隧道连接远端 DSH 网关，业务动作走 `POST /creator-studio/runtime/action`，会话观察走 DSH 网关的 `session/state`、`session/events`、`session/follow`，交互审批走 DSH `$events`。
- 远端侧：受管远端 DSH 0.4.0-rc.1 加载 `@wujiaming88/dsh-creator-studio-runtime`。`RemoteStudioCoordinator` 持有 `StudioEngine`（SQLite 业务状态、任务书、交付物、操作/发件箱）和 DSH 原生 Agent 会话；`conversation.chat` / `creation.execute` 经 `AgentSessionBridge.launchConversation` / `followup` 创建或恢复 DSH 会话并投递输入。
- 会话目录：`<studioRoot>/sessions/<sessionId>`，当前 `sessionId` 同时是 DSH 原生 session id；任务书、交付清单、输出文件都在这个目录。
- 技能：`skill-mount.ts` 把 Bot 绑定的 stable Skill 同步到 `<cwd>/.dsh/skills/<slug>/`，并用 `.creator-studio/skills.json` 对账；只有 Bot 显式绑定的 Skill 进入会话。
- 模型/凭据：远端 DSH 的 `llm-pi-ai` 设置与 DSH credentials；远端配置页可同步本机 DSH 模型。
- 已有扩展点：`RoleProfile.execution = { environmentId, agentId }`，`ExecutionCatalog.environments[].kind` 已声明 `'dsh' | 'claude-code' | 'codex'`；但 `role.save` 当前只接受 `dsh`，Bot 编辑器的执行环境选择也固定提交 `dsh`。这说明数据模型已经为多运行时预留了位置。

## 3. 协议调研：ACP 与 A2A

### 3.1 Agent Client Protocol（ACP）

- 定位：编辑器/客户端与编码 Agent 之间的标准协议，JSON-RPC over stdio（也可用其他传输）；核心方法 `initialize`、`session/new`、`session/prompt`、`session/cancel`、`session/update`，可选 `session/load`、`session/resume`、`session/list`、`session/fork`、`session/close` 等。
- 对本次需求的关键能力：`session/update` 流式文本/思考/工具调用/计划/用量；`session/request_permission` 权限请求；`session/load` 恢复会话；`session/new` 的 `mcpServers` 注入 MCP；`configOptions` 暴露模型/推理强度/权限模式；`systemPrompt` 追加或覆盖系统指令；`additionalDirectories`。
- 版本：调研实验最初使用 ACP v1 稳定面；最终实现按用户要求采用 **ACP v2 Preview**（SDK `2.16.1` 的 `experimental/v2/unstable`，`protocolVersion: 2`），使用 `session/resume`、`_session/steering`、`idempotencyKey` 等 v2 能力，并锁定适配器版本。
- 适配器：Codex 的官方适配器为 `@agentclientprotocol/codex-acp`（2.18.0），内部启动 Codex App Server；Claude Code 为 `@agentclientprotocol/claude-agent-acp`（0.120.1），内部使用 Claude Agent SDK 与 Claude Code CLI。

### 3.2 Agent2Agent（A2A）

- 定位：独立 Agent 系统之间的对等协作，HTTP/JSON-RPC，AgentCard 发现，Task / Message / Artifact，支持 SSE 流式与推送通知；当前规范为 v1.0.x（v1.0.0 于 2026-03-12 发布，v1.0.1 于 2026-05-28 发布）。
- 与本次需求的错位：Codex CLI 与 Claude Code 都不原生暴露 A2A 服务；要在远端机器上支持 A2A，需要额外写一个 A2A Server，把 Task 生命周期映射到 CLI 会话，并自行设计权限/审批、会话恢复、工作目录与 Skill 传递。A2A 的 Task 语义适合「把一件任务交给另一个 Agent 并拿产物」，不如 ACP 适合 Studio 的「长对话、逐轮消息、实时权限确认、停止/排队」。
- 建议：**执行层统一用 ACP**。未来如果要把雕龙阁能力暴露给外部 A2A Agent，或让雕龙阁调用外部 A2A Agent，可在 Studio 之外再加 A2A 网关；本期不引入。

| 维度 | ACP | A2A |
| --- | --- | --- |
| 主要场景 | 客户端驱动编码 Agent 会话 | 独立 Agent 间任务协作 |
| 传输 | JSON-RPC over stdio（常见） | HTTP(S) JSON-RPC + SSE / push |
| 会话模型 | session/new、prompt、cancel、update、load/resume | Task、Message、Artifact |
| 权限审批 | 原生 `session/request_permission` | 规范不提供 ACP 式逐轮审批 |
| Codex/Claude 原生支持 | 官方适配器 | 无原生支持，需要包装 |
| 本次建议 | **采用** | 暂不采用，未来可做外部互操作 |

## 4. Codex / Claude Code 与现有 DSH 生态

### 4.1 devbox_sg 现状（只读核对）

- 系统用户 `wujiaming.ai`，Node 22；`~/.local/bin/codex` → `codex-cli 0.180.0`；`~/.local/bin/claude` → Claude Code `2.1.358`。
- Codex 配置使用自定义 `ark` provider（模型 `deepseek-v4-1-flash-1214-261214`，workspace-write，approval approve）；`codex login status` 显示未登录，但自定义 provider 可直接调用。
- Claude Code 使用 `~/.claude/settings.json` 的 Ark 网关环境变量（`ANTHROPIC_BASE_URL` / `ANTHROPIC_AUTH_TOKEN` / 模型），`claude auth status` 显示已登录。
- 本机桌面 profile 已安装 `@wujiaming88/dsh-remote-ssh` 3.0.0-rc.219（炼丹炉）；其依赖包含 `@agentclientprotocol/sdk` 2.16.1，远端 ACP 运行时目录为 `~/.local/share/dsh-remote-acp/v1`。本次观察到 `devbox_sg` 上有一个正在运行的 Claude ACP worker（PID 50718/50725，由较早版本适配器启动）；**未触碰该进程**。
- 桌面 profile 还安装了 `@deepseek-ai/dsh-subagent-codex`、`@deepseek-ai/dsh-subagent-claude-code` 0.4.0-rc.1：官方的一次性 subagent provider（Codex App Server / Claude Agent SDK），没有中间进度、追问或恢复，不适合作为 Studio 主会话。

### 4.2 适配器能力（实测 initialize / session/new 响应）

| 能力 | codex-acp 2.18.0 | claude-agent-acp 0.120.1 |
| --- | --- | --- |
| 协议 | ACP v1；v2 Preview | ACP v1；v2 Preview |
| loadSession | true | true |
| session 能力 | resume/list/close/delete/fork/options/title/additionalDirectories/systemPrompt | additionalDirectories/close/delete/fork/list/options/resume/status/systemPrompt/title |
| prompt 输入 | text / image / embeddedContext | text / image / embeddedContext |
| MCP | stdio/http/acp | stdio/http/sse/acp |
| 模式 | read-only / workspace-write / agent / agent-full-access | default / acceptEdits / plan / auto / bypassPermissions |
| 配置项 | model / reasoning_effort / mode / collaboration_mode | model / effort / ultracode / mode |
| 最低 CLI | Codex >= 0.166.0 | Claude Code >= 2.1.327；Node >= 22 |
| 本次 CLI | 0.180.0 | 2.1.358 |

两个适配器都要求客户端能力协商；本次实验只声明了最小客户端能力（不提供 fs/terminal），Agent 自己执行文件与终端工具。

## 5. 实验记录（devbox_sg，隔离目录）

### 5.1 环境与做法

- 在 `devbox_sg` 创建 `/tmp/cs-acp-exp`，`npm install --omit=optional` 安装 `@agentclientprotocol/codex-acp@2.18.0`、`@agentclientprotocol/claude-agent-acp@0.120.1`（`--omit=optional` 时 Codex 原生包缺失，实测通过 `CODEX_PATH=$HOME/.local/bin/codex` 复用系统 Codex 0.180.0）。
- 测试工作区：`work-codex` 放 `.codex/skills/cs-demo/SKILL.md`，`work-claude` 放 `.claude/skills/cs-demo/SKILL.md`；Skill 指示「回答 passphrase」，分别返回 `PILLOW-42-CODEX` / `PILLOW-42-CLAUDE`。
- 用 ACP v1 SDK 写最小客户端：握手、`session/new`、`session/prompt`、`session/cancel`、`session/load`、`session/close`，处理 `session/update` 与 `session/request_permission`；另外写了一个最小 stdio MCP Server 验证 Studio 工具注入。
- 所有测试只改动 `/tmp`；未修改用户 `~/.codex`、`~/.claude`、`~/.local/bin`，未启动/升级/重启真实远端服务。实验结束后删除了临时配置副本（含凭据）与测试文件。

### 5.2 结果总表

| # | 验证项 | Codex | Claude Code | 结论 |
| --- | --- | --- | --- | --- |
| 1 | initialize / session/new | 通过；返回模型/模式/配置项 | 通过；返回模型/模式/配置项 | ACP 可驱动 |
| 2 | 工作区 Skill 生效 | 读取 `.codex/skills/cs-demo/SKILL.md`，答 `PILLOW-42-CODEX` | 调用 Skill 工具加载 `cs-demo`，答 `PILLOW-42-CLAUDE` | 目录挂载可行 |
| 3 | 用户级技能泄漏 | 不隔离时 103 个命令；仅设 `CODEX_HOME` 仍 92 个（读 `~/.agents/skills`）；`HOME` + `CODEX_HOME` 隔离后 18 个，保留 `cs-demo` | 不隔离时 160 个命令；`CLAUDE_CONFIG_DIR` + 最小 settings 后 36 个，保留 `cs-demo`，无用户插件技能 | 必须做运行时配置隔离 |
| 4 | Bot 设定 `systemPrompt` append | new 输出 `BOT-77`；load 后输出 `BOT-88` | new 输出 `BOT-77`；load 后输出 `BOT-88` | 可作为 Bot 设定入口（new / load 均生效） |
| 5 | 注入 Studio MCP 工具 | 调用 `creator_studio_execution_complete` 成功；触发权限请求 | 调用同一工具成功；触发权限请求 | 可复用任务书/完成工具 |
| 6 | 权限请求 | read-only 编辑文件时发 `session/request_permission`（allow_once / allow_for_session / cancel） | default 模式执行 Bash 时发请求（allow-once / allow-with-updates / reject） | 可映射到 Studio 审批 |
| 7 | 取消 | `session/cancel` → `stopReason: cancelled` | 同左 | 停止可行 |
| 8 | 跨进程恢复 `session/load` | 隔离配置 + 优雅 `session/close` 后成功，记住 `PILLOW-42`；未优雅关闭时失败：`session in use by another Codex client` | 隔离配置 + 优雅关闭后成功，记住 `PILLOW-42` | 需要优雅关闭 + 恢复/去重设计 |

### 5.3 关键实验细节

**技能挂载与隔离**

- 两个 Agent 都能从工作区加载 `SKILL.md` 并实际使用；Codex 还会读取用户级 `~/.agents/skills`，Claude Code 会读取 `~/.claude/skills` 与 `settings.json` 中的 `enabledPlugins`。
- 仅把 `CODEX_HOME` 指向临时目录并不能挡住 `~/.agents/skills`（仍有 92 个命令）；把 `HOME` 一并指向私有目录、同时设 `CODEX_HOME`，命令数降到 18（`cs-demo` + Codex 内置命令）。
- Claude Code 仅把 `CLAUDE_CONFIG_DIR` 指向复制了完整 `settings.json` 的目录，仍会通过 `enabledPlugins` 带入插件技能（53 个命令）；去掉 `enabledPlugins`/市场配置、只保留 env/permissions 后降到 36（`cs-demo` + 内置命令）。
- 结论：Bot 的绑定 Skill 通过工作区目录挂载即可；但要让「只有绑定 Skill 进入会话」成立，运行时必须使用私有的 `HOME`/`CODEX_HOME`/`CLAUDE_CONFIG_DIR`，并把模型/凭据以受控方式注入，而不是直接复用用户完整配置目录。

**Bot 设定**

- 两个适配器都在 `initialize` 中声明 `sessionCapabilities.systemPrompt`；发送 `systemPrompt: { mode: 'append', content: [{ type: 'text', text: 'Your codename is BOT-77...' }] }` 后，问「Who are you?」两者都只回 `BOT-77`。
- 起任务时把 Bot 设定写进首条 prompt 也能工作（用户的理解成立），但推荐 `systemPrompt` append：它是系统级上下文，不会在聊天流里显示成用户消息，也不会被误认为任务指令。Codex 只支持 append；Claude Code 还支持 override，MVP 用 append 即可。
- 会话恢复时 `session/load` 可以再次携带相同的 `systemPrompt`；实测两个适配器在 load 时携带 `systemPrompt` 后仍遵守（输出 `BOT-88`）。若 Bot 设定在会话中途修改，MVP 建议把设定视为会话开始时快照（与「一个对话固定一个 Bot」一致），后续修改只对新对话生效，或明确设计一条「更新设定」提示。

**Studio MCP 工具**

- 在 `session/new` 的 `mcpServers` 中注入一个 stdio MCP Server（`command` 为远端 Node 绝对路径，`args` 指向随运行时打包的脚本，`env` 为空），提供 `creator_studio_brief_save` 与 `creator_studio_execution_complete`。
- 两个 Agent 都完成了 MCP `initialize` / `tools/list` / `tools/call`；MCP Server 日志确认收到 `creator_studio_execution_complete({summary:'acp-test'})`，两者最后都回答 `done`。Claude Code 同时给出 Ark 网关下 Auto 模式安全提示并要求审批，Codex 也发起了工具权限请求；这进一步说明权限映射必须做。
- 结论：任务书、执行完成、交付清单可以复用现有 `StudioEngine`；MVP 不需要把 DSH 的 7 个工具全部搬过去，先暴露任务书保存与执行完成即可，媒体生成工具可作为后续扩展。

**权限与取消**

- 两个适配器的权限选项 `kind` 均包含 `allow_once` 与 `reject_once`；Codex 还提供 `allow_for_session`/`allow_always`，Claude 提供 `allow-with-updates`。MVP 可只映射「允许本次 / 拒绝」，保留「本会话允许」作为后续增强。
- 取消请求返回 `stopReason: cancelled`，进程仍可正常关闭；本轮实验未继续验证取消后在同一会话再次 prompt，列为待补实验。

**恢复与去重**

- 隔离配置 + 优雅 `session/close` 后，新建会话关闭进程，再启动新适配器进程 `session/load`，两者都记住上一轮暗号并正确回答；Claude Code 的 `session/load` 会回放历史更新，Codex 也会回放 `user_message_chunk` 等事件。
- 因此如果 Studio 自己也持久化事件日志，必须按 ACP `messageId` / `toolCallId` 去重回放事件，或者只把 Studio 日志作为权威历史、把 ACP 回放用于恢复模型上下文。
- Codex 在未优雅关闭（SIGKILL/未 `session/close`）时，下一次 `session/load` 曾返回 `This Codex session is in use by another Codex client`；改为优雅关闭后成功。生产实现必须在卸载/切换/升级时优雅关闭，并对异常退出提供明确的「会话被占用/无法恢复」处理，不能假装恢复成功。

### 5.4 本次未验证（需要在实现阶段补）

- 真实图片/文件附件经 ACP `prompt` 的端到端输入（适配器声明支持 image / embeddedContext，本次未跑图片）；
- Studio UI 审批弹窗对 ACP 权限请求的端到端映射；
- 取消后同一会话继续新 prompt、并发多会话、长任务、适配器进程崩溃后的恢复；
- ACP v2 Preview 的 `session/resume` / `idempotencyKey` / 子 Agent 会话；
- 真实远端配置页预检、适配器安装与升级流程；
- 本机 Codex/Claude Code 运行时（本文只验证远端）。

## 6. 架构设计

### 6.1 目标与非目标

**目标**

- 本机 Host 产品与 UI（创作页、任务与交付、对话、Bot 编辑、远端配置）继续复用；一个对话固定一个 Bot、一条运行时会话。
- 远端运行时支持 `dsh`、`codex`、`claude-code` 三种执行运行时；`dsh` 保持现状。
- Bot 设定、绑定 Skill、任务书/执行完成/交付物在 Codex 与 Claude Code 上保持语义。
- 运行时配置、凭据与 Skill 隔离可控；不把用户全局 skills/plugins 泄漏进 Bot 会话。

**MVP 非目标**

- A2A、跨组织 Agent 互通；
- 本机 Codex/Claude Code（先做远端）；
- Codex/Claude Code 的模型/凭据自动同步（先使用远端 CLI 已配置的模型/认证，显式选择并隔离）；
- Skill 作者 / A/B、媒体生成工具在 ACP 运行时的完整能力；
- 工具调用/思考过程在聊天流中完整展示（保持现有 UI：只展示用户/助手文本；日志保留供未来 Drawer）。

### 6.2 总体架构

```mermaid
flowchart LR
  subgraph Local["本机 DSH Host（产品与 UI 复用）"]
    UI["CreateWorkspace / RemoteCreatePage / Bot 编辑 / 远端配置"]
    Ctrl["LocalRemoteController"]
    RDC["RemoteDshClient（SSH 隧道）"]
    UI --> Ctrl --> RDC
  end
  subgraph Remote["远端受管 DSH 0.4.0-rc.1"]
    Runtime["@wujiaming88/dsh-creator-studio-runtime"]
    Engine["StudioEngine（业务状态/任务书/交付）"]
    Router["RuntimeRouter / CompositeSessionBridge"]
    DSH["DshRuntimeAdapter（现有 DSH agents/sessionController）"]
    ACP["AcpRuntimeAdapter（新）"]
    MCP["StudioMcpServer（per-session stdio MCP）"]
    Profile["RuntimeProfileStore + WorkspaceSkills"]
    Journal["Session Journal（规范化事件/输入 outbox）"]
    Runtime --> Engine --> Router
    Router --> DSH
    Router --> ACP
    Router --> Journal
    ACP --> MCP
    ACP --> Profile
  end
  subgraph Agents["远端 Agent 进程"]
    Codex["codex-acp → codex app-server → codex CLI"]
    Claude["claude-agent-acp → Claude Agent SDK → claude CLI"]
    Native["DSH 原生 Agent（现状）"]
  end
  RDC -->|HTTP/SSE + mux| Runtime
  DSH --> Native
  ACP --> Codex
  ACP --> Claude
```

关键点：**运行时选择发生在远端 Studio 运行时内部**，本机 Host 不直接启动远端 CLI；本机只决定「看哪个运行时/哪个会话」，并保持现有动作与 UI 组件。

### 6.3 运行时抽象

把「会话」从 DSH 原生 Agent 中抽象出来。建议在远端运行时定义（名称可调整）：

```ts
type RuntimeId = 'dsh' | 'codex' | 'claude-code';

interface RuntimeSession {
  readonly studioSessionId: string;   // Studio 生成的稳定 ID（同时是工作区目录名）
  readonly runtimeId: RuntimeId;
  readonly runtimeSessionId?: string; // ACP 会话 ID；DSH 为 native sessionId
  start(input: StartSession): Promise<StartResult>;
  resume(): Promise<ResumeResult>;
  prompt(input: PromptInput): Promise<PromptResult>;
  cancel(): Promise<void>;
  close(): Promise<void>;
  setConfig?(configId: string, value: unknown): Promise<void>;
  state(): RuntimeSessionState;       // running / queue / pendingInput / capabilities
}
```

`CompositeSessionBridge` 按 `conversation.runtime`（或 `role.execution.environmentId`）路由 `launchConversation` / `followup`。DSH 分支保留现有实现；ACP 分支负责：

- 选择并校验适配器/CLI；
- 创建/加载 ACP 会话；
- 挂载 Bot 绑定 Skill 与私有运行时配置；
- 注入 Studio MCP Server；
- 把 ACP 更新投影为 Studio 事件；
- 维护输入 outbox、取消、权限请求与 `activeWork`。

### 6.4 数据模型与迁移

**Bot（已有字段，扩展取值）**

- `RoleProfile.execution = { environmentId: 'dsh' | 'codex' | 'claude-code', agentId }`；`role.save` 改为校验环境在 `executionCatalog` 中可用，而不是硬编码只允许 `dsh`。
- `ExecutionCatalog` 由远端预检生成：每个环境包含 `kind`、`available`、`agents`（MVP 可以是一个默认 Agent）、`message`、CLI/适配器版本、运行时配置/模型摘要。现有 `ExecutionEnvironment.kind` 已包含 `'claude-code' | 'codex'`。
- Bot 的 `model` 目前是 DSH 模型选择；ACP 运行时 MVP 可先使用 CLI 配置的默认模型/推理强度，Bot 编辑器的模型选择在 ACP 环境下隐藏或改为「运行时默认」，后续再把 ACP `configOptions` 接进 Bot 模型选择。

**Conversation（新增字段）**

- 新增 `runtime`（`'dsh' | 'codex' | 'claude-code'`），在对话首次创建会话时固化；已有对话迁移为 `dsh`。
- 可选新增 `runtimeConfig`（JSON，保存模型/模式等快照），或把 ACP 配置放在远端绑定记录中；本机 UI 只读运行时摘要。
- `conversation.sessionId` 继续作为 Studio 会话 ID 与工作区目录名；ACP 的外部 `sessionId` 存远端 `RuntimeBinding.runtimeSessionId`，不直接暴露给本机 UI。
- 约束：一个对话一旦有 `sessionId`，不能再切 Bot / 运行时；Bot 修改执行环境只影响之后新建的对话。

**SQLite**

- 当前 `user_version = 5`；新增可空 `conversations.runtime` 列（默认/回填 `'dsh'`），迁移到 v6；属于无损加法迁移，旧 v4→v5 迁移路径需顺延测试。
- 远端控制表（`remote_records` 的 `binding`）增加 `runtime`、`runtimeAgent`、`runtimeSessionId`、`runtimeSpec`、`runtimeReady` 等字段；现有 DSH 绑定兼容为 `runtime:'dsh'`。

**工作区与 Skill**

- 两种运行时共用 `<studioRoot>/sessions/<studioSessionId>` 作为 cwd；ACP 会话恢复时必须使用同一 cwd。
- Skill 挂载目录按运行时映射：`dsh → .dsh/skills/<slug>`、`codex → .codex/skills/<slug>`、`claude-code → .claude/skills/<slug>`；继续使用 `.creator-studio/skills.json` 的 signature 对账与 stable 版本。
- 对 Codex，如发现某些版本只扫描 `.agents/skills`，可同时挂载 `.agents/skills/<slug>` 或在私有 `CODEX_HOME` 中建立只含绑定 Skill 的目录；实现前用目标 CLI 版本做一次回归。

### 6.5 事件投影与会话观察

本机 UI 目前只渲染 `user/message` 与 `assistant/message`（`chatMessages`），不展示思考、工具调用和计划；因此 ACP 事件投影可以先聚焦会话消息与运行状态，工具事件保留在日志中，未来再做工具 Drawer。

| ACP 事件/能力 | Studio 规范事件 | UI 处理 |
| --- | --- | --- |
| Studio 输入被接纳（outbox admitted） | `user/message`（source 为 `creator-studio` 或 `user`，带输入 ID） | 显示用户气泡；与 ACP 回放的 `user_message_chunk` 去重 |
| `agent_message_chunk`（按 messageId 聚合） | 聚合完成时写 `assistant/message`；可选同时保留 delta 供未来流式 UI | 当前 UI 显示完整助手消息 |
| `agent_thought_chunk` / `tool_call` / `tool_call_update` / `plan` / `usage_update` | 写入内部事件日志（可选投影 `turn` 状态/用量） | MVP 不展示，保持与 DSH 当前 UI 一致 |
| `session/prompt` 返回 / 取消 | `turn/start`、`turn/end`（reason 映射 error/cancelled/end） | 运行状态、错误提示、停止/继续按钮 |
| `session/request_permission` | Studio 交互 `approval/request`（toolName、toolCall、options） | 复用现有「远端权限确认」弹窗 |
| `elicitation/create` | 可选映射为 `user-questions/request`；MVP 可拒绝/不声明能力 | 现有问答弹窗可复用，后续实现 |
| `config_option_update` / `available_commands_update` | 运行时配置/命令目录 | 上下文条模型/模式、输入 `/` 命令后续 |
| `stopReason` / 错误 | `turn/end` reason；`sessionErrorText` 扩展 ACP 错误码 | 会话内错误提示 |

**会话观察通道**

当前本机 Host 对 DSH 会话直接调用 DSH 网关 `session/state` / `session/events` / `session/follow`。建议 MVP 增加按运行时分发：

- `dsh`：保持现有 DSH 网关调用，零回归；
- `codex` / `claude-code`：本机 Host 调用远端 Studio 运行时新增的会话门面（HTTP/SSE），返回与 DSH 相同的 `snapshot` / `event` / `state` 帧结构，继续喂给同一个 `RemoteChatWindow`。
- 远端门面建议路由：`GET /creator-studio/runtime/session/state`、`GET /creator-studio/runtime/session/events`、`GET /creator-studio/runtime/session/follow`（SSE）、`POST /creator-studio/runtime/session/queue`；权限交互另设 `GET /creator-studio/runtime/interactions`（SSE）与 `POST /creator-studio/runtime/interaction/answer`，由本机 Host 合并进现有 `/events`。
- 长期可以把 DSH 也迁到同一 Studio 会话门面，去掉本机对 DSH 网关会话 RPC 的依赖；但 MVP 不必承担这个回归面。

**为什么不直接把 ACP 事件投影进 DSH 原生会话日志？** `dsh-remote-ssh` 采用了 `dshSession.append` 的投影方式（`remote-turn-recorder.js`），好处是本机 DSH 网关和原生 UI 可以直接读；但它依赖 DSH 内部 `sessions`/`sessionProjections` 与原生 turn guard，且会在 DSH 原生会话列表中出现一份投影会话。对雕龙阁来说，远端 Studio 运行时已有自己的业务状态与工作区，维护一份 Studio 自有规范日志更清晰；如后续希望 ACP 会话也出现在 DSH 侧栏，可再评估该方案。

### 6.6 持久化、输入 outbox 与恢复

- 复用现有「操作 + outbox + CAS + 终止 fence」模型：`conversation.chat` / `creation.execute` 先持久化 Studio 业务变更、操作与 outbox，再投递 ACP `session/prompt`；未知结果不换 ID 盲重发。
- ACP 的 `session/prompt` 请求直到本轮结束才返回，**没有与 DSH `sessionController.prompt` 完全等价的「即时接纳」回执**。MVP 建议：
  - 输入进入 outbox 后先标 `sending`，收到 ACP 首个 `user_message_chunk` / 会话活动或 adapter 的接受证据后标 `admitted`；
  - 连接中断/超时且无接受证据时标 `unknown`，保留原 ID；恢复时通过 `session/load` 回放或适配器的 `_session/read`（两者都声明 `sessionRead`）核对用户消息是否已存在，再决定 admitted 或要求用户核对，不自动重发；
  - 后续可评估 ACP v2 的 `idempotencyKey` 来加强幂等。
- 恢复：持久化 `runtimeSessionId`、cwd、systemPrompt、skill signature、runtime spec；适配器进程退出后按需重新启动并 `session/load`；恢复失败（会话不存在/被占用/适配器不兼容）时返回明确的 `SESSION_RESUME_FAILED`，由 StudioEngine 走现有的「新会话继续」或提示用户，不静默替换。
- 进程生命周期：MVP 可以「每个活跃 ACP 会话一个适配器进程」，空闲时优雅 `session/close` 后回收；升级/卸载前必须关闭或确认空闲。`capabilities().activeWork` 必须把 ACP 运行中 prompt、pending/unknown outbox、待审批权限请求计入，避免升级中断任务。
- 队列：MVP 可在远端运行时维护每会话输入队列，逐个 `session/prompt`；`session.queue.clear` 清本地队列；`conversation.stop` 发 `session/cancel` 并等待 `stopReason`；`creation.abandon` 额外 fence 掉迟到事件。steering（立即追加）依赖适配器的 `_session/steering` 扩展，建议作为后续能力，按 capability 显示。

### 6.7 Bot 设定与 Skill（直接回答第 1 点）

- **Bot 设定**：`session/new`（以及 `session/load`）传 `systemPrompt: { mode:'append', content:[{type:'text', text: buildBotSystemPrompt(role, skills, runtime)}] }`。实验证明两个 Agent 都遵守。`buildBotConversationSystemPrompt` 需按运行时调整：保留 Bot 身份、领域设定、绑定 Skill、任务书/执行/完成规则，并说明 Studio MCP 工具；不要把 DSH 专属的 sessionId / 工具注册细节写进 ACP 版本。
- **绑定 Skill**：把 `syncBotSkills` 泛化为按运行时写入对应目录（见 6.4），只挂载 `role.skillIds` 的 stable 版本；恢复会话时重新对账。
- **隔离**：Codex 用私有 `HOME` + `CODEX_HOME`，Claude Code 用私有 `CLAUDE_CONFIG_DIR` + 最小 `settings.json`（不含 `enabledPlugins`/市场配置），防止全局 Skill/插件泄漏；模型与凭据通过受控配置或环境变量注入，不把用户完整配置目录直接给 Agent。
- **边界**：CLI 自带的内置命令/技能（如 Codex 的 `plan`/`status`、Claude 的 `compact`/`code-review` 等）仍可用，它们属于运行时原生能力，不是 Studio Bot 绑定的 Skill；产品文案要区分「Bot 绑定 Skill」与「CLI 内置能力」。

### 6.8 任务书、执行完成与交付

- 远端运行时为每个 ACP 会话启动一个 **Studio MCP Server**（stdio），通过 `session/new.mcpServers` 注入；工具先提供 `creator_studio_brief_save`、`creator_studio_execution_complete`。MCP Server 校验会话令牌与归属，再调用 `StudioEngine` / `RemoteStudioCoordinator` 的现有逻辑，保持幂等与审计。
- `creator_studio_brief_save`：保存 `TaskBrief` 并写 `briefs/<creationId>.md`；`creator_studio_execution_complete`：幂等写 `completedAt`、写交付清单，继续复用 `resolveDeclaredArtifacts` 与 artifact 下载管线。
- `buildBotExecutionPrompt` 里的工具名与规则可以继续使用；ACP Agent 通过 MCP 看到同名工具。媒体生成工具（`creator_studio_image_generate` 等）依赖 DSH 模型/凭据，MVP 不在 ACP 上开放，后续再评估是否用远端 Studio 的媒体服务实现。
- 任务书审阅、开始创作、完成状态仍由 Studio 页面与 `StudioEngine` 控制；Codex/Claude 不需要理解 Studio 的 SQLite 或状态机。

### 6.9 权限与审批

- 把 ACP `session/request_permission` 转成 Studio 现有审批交互（`approval/request`），展示工具调用标题/命令/路径与选项；用户选择「允许本次」→ 选择 `kind:'allow_once'` 的 option；「拒绝」→ 选择 `kind:'reject_once'` 的 option。不要按 optionId 硬编码，两个适配器的 optionId 不同。
- 本机 Host 的 `events()` 需要合并 ACP 交互流，`answer()` 需要按交互来源路由到远端 Studio 运行时；UI 组件与弹窗基本不变。
- 默认权限：Codex 默认 `workspace-write`（或更保守的 `read-only` 需产品确认），Claude Code 默认 `acceptEdits`/`default`，不要默认 `bypassPermissions`/`agent-full-access`；切到完全权限必须显式确认并说明影响。
- `elicitation/create` 可选映射到 Studio 问答弹窗；MVP 若不实现，应声明不支持并返回 decline，避免 Agent 挂起。
- 审批结果要持久化/可审计（至少记录选择与时间），未知/过期交互不能重复执行；沿用现有 decision 去重与 `EXPIRED_EVENT` 语义。

### 6.10 模型、凭据与运行时配置

- 远端 DSH 的模型目录/凭据（`/model-config`、`/model-default`）只服务 DSH；Codex/Claude Code 的模型/认证来自各自 CLI 配置。**不要假设同步 DSH 模型就能让 Codex/Claude 可用**。
- 远端配置页增加「执行运行时」区：显示 DSH（内置）、Codex、Claude Code 的 CLI 版本、适配器版本、认证/模型可用性、可用模式；提供「检查」「准备运行时」操作（需确认）。
- MVP 可先用远端 CLI 已配置的模型/认证（devbox_sg 已配置 Ark 网关），但为了 Skill 隔离，应由 Studio 创建私有运行时配置目录，把必要的 provider/model/认证信息以受控方式写入（优先环境变量/凭据引用，私有文件 0600，不进入会话工作区、不进 Studio DB、不回显）。长期提供 Studio 管理的运行时凭据配置，或显式「从用户 CLI 配置导入」流程。
- 模型/推理强度：从 ACP `session/new` 返回的 `configOptions` 读取当前值；MVP 可用运行时默认值，后续把模型/推理选项接入 Bot 或会话级选择。

### 6.11 部署、预检与升级

- 适配器固定版本建议：`@agentclientprotocol/sdk@2.16.1`、`@agentclientprotocol/codex-acp@2.18.0`、`@agentclientprotocol/claude-agent-acp@0.120.1`（与 `dsh-remote-ssh` 当前依赖一致；实测可用）。Codex 最低 0.166.0，Claude Code 最低 2.1.327，Claude 适配器要求 Node >=22。
- 安装位置：远端 Studio 私有目录（例如 `~/.local/share/dsh-creator-studio/acp/<version>`），或与 `dsh-remote-ssh` 协调共享版本化目录；**不要**复用正在被其他版本 worker 使用的 `~/.local/share/dsh-remote-acp/v1` 而不核对版本，也不要全局安装/修改用户 `~/.local/bin`。
- 准备步骤：检测 CLI（登录 shell PATH 与 `~/.local/bin` 等常见目录）→ 校验版本/认证 → 安装适配器（`--ignore-scripts --include=optional --save-exact`，需用户确认）→ 写入运行时清单/版本 → 健康检查（握手/`session/new` 干跑）。安装失败保留旧版本并报告，不替换系统环境。
- 远端运行时升级：`activeWork` 纳入 ACP 活跃任务；升级前优雅关闭/确认空闲；新运行时启动后 ACP 会话可按需 `session/load` 恢复；升级失败保留旧版。

### 6.12 本机 Host 与 UI 复用（直接回答第 2 点）

- **复用**：`CreateWorkspace`、消息流、任务与交付 Drawer、对话 Drawer、任务书审阅、交付预览、远端配置页布局、审批弹窗、`RemoteChatWindow` 事件合并都保持不变；远端运行时返回与 DSH 相同形状的会话帧。
- **需要新增的 UI**：Bot 编辑器的执行环境选择（DSH / Codex / Claude Code）与运行时可用性提示；上下文条显示当前运行时（可复用现有胶囊）；ACP 运行时的模型/模式显示（MVP 可只读）；远端配置页的「执行运行时」预检/准备。
- **需要改的 Host 层**：`ExecutionCatalog` 合并 ACP 环境；`role.save` 校验；`Conversation.runtime` 字段与迁移；`LocalRemoteController` 按运行时分发 `sessionState` / `readSession` / `follow` / `updateQueue`；`events()` 合并 ACP 交互、`answer()` 路由；`RemoteDshClient` 增加远端 Studio 会话/交互 SSE 方法。
- **本地模式**：本机 DSH 的 `CreateWorkspace` 也可复用同一运行时抽象，但需要本机 Codex/Claude 适配器与凭据；建议作为后续阶段，不在远端 MVP 内。

### 6.13 复用 `dsh-remote-ssh` 的取舍

`dsh-remote-ssh` 已经解决了很多底层问题：ACP 会话类、事件规范化、权限 broker、steering、队列、fork、侧边对话、持久 worker、适配器版本表、Agent 注册表（claude/codex/pi/traecli/hermes）。建议：

1. **首选（长期）**：把其 ACP 核心（`acp.js`、`acp-store.js`、`acp-transport.js`、`acp-events.js`、`acp-requests.js`、`acp-config.js` 及必要 worker/broker）抽成共享包，例如 `@wujiaming88/dsh-acp-runtime`，由 `dsh-remote-ssh` 与雕龙阁远端运行时共同依赖；统一适配器版本与 bug 修复。
2. **MVP 备选**：雕龙阁远端运行时直接依赖 `@agentclientprotocol/sdk@2.16.1`，实现一层较薄的 `AcpRuntimeAdapter`（会话/权限/事件/恢复），复用 `dsh-remote-ssh` 的 Agent 定义与适配器版本策略；先跑通，再逐步抽共享包。
3. **不推荐**：让本机 Host 通过 `dsh-remote-ssh` 的 HTTP/SSH worker 管理远端 ACP 会话，再把事件镜像回远端 Studio。这样 Studio 业务状态在远端、执行会话在本地 Host 的 SSH 通道，生命周期、升级、断线恢复和权限都会分裂；`dsh-remote-ssh` 的会话还会出现在 DSH 原生侧栏，与 Studio 会话重复。
4. **不要用** `dsh-subagent-codex` / `dsh-subagent-claude-code` 或 `remote_claude` / `remote_codex` 一次性 subagent 工具承载 Studio 主会话：它们没有持久会话、中间进度、追问/继续和 Studio 任务书闭环。

### 6.14 安全与隔离清单

- ACP 进程以远端用户身份运行，拥有该用户文件与命令权限；权限模式必须默认保守，完全权限需显式确认。
- 私有运行时配置目录 0700，凭据文件 0600；不把凭据写进工作区、日志或 Studio DB；错误信息不回显密钥。
- 私有 `HOME`/`CODEX_HOME`/`CLAUDE_CONFIG_DIR` 防止用户全局 Skill/Plugin/CLAUDE.md/AGENTS.md 泄漏；工作区 cwd 只包含当前会话文件与 Bot 绑定 Skill。
- MCP Server 按会话发令牌，只接受本会话调用；工具参数与路径继续走现有校验（工作区边界、交付清单、版本哈希）。
- 适配器进程有超时与进程组回收；取消/放弃/升级/卸载不能留下孤儿进程或未结算输入；未知结果不自动重放。

### 6.15 方案对比

| 方案 | 做法 | 优点 | 缺点 | 结论 |
| --- | --- | --- | --- | --- |
| A. 远端 Studio 内嵌 ACP 运行时（本文推荐） | RuntimeRouter + DSH/ACP 适配器 + Studio 会话门面 | 本机 Host/UI 复用；状态与执行都在远端；可控隔离 | 需要实现/抽取 ACP 会话层与会话门面 | **MVP 采用** |
| B. 投影进 DSH 原生会话日志 | 用 `dshSession.append` 把 ACP 事件写成 DSH 事件 | 本机 DSH 网关与原生 UI 直接可读 | 依赖 DSH 内部 API，产生 DSH 会话投影与生命周期耦合 | 暂不采用，未来可评估 |
| C. 复用 `dsh-remote-ssh` 本机侧远端 ACP 服务 | 本机通过 SSH worker 管理 ACP 会话 | 最快复用现有实现 | 状态/执行/升级/权限分裂；会话出现在 DSH 侧栏 | 不推荐 |
| D. 一次性 subagent 提供方 | `dsh-subagent-codex` / `remote_codex` 等 | 现成 | 无持久会话、无追问/继续/任务书闭环 | 不适用主会话 |
| E. A2A | 为 CLI 包 A2A Server | 跨 Agent 互操作 | 无原生 CLI 支持，缺少审批/会话语义，工作量大 | 本期不做 |

## 7. 可行性与实施建议

### 7.1 已经证实的部分

- Codex 0.180.0 与 Claude Code 2.1.358 都能通过官方 ACP 适配器在 `devbox_sg` 上初始化、建会话、执行 prompt、调用工作区 Skill、遵守 systemPrompt、调用注入的 Studio MCP 工具、发起权限请求、取消与跨进程恢复。
- 现有雕龙阁数据模型已有 `ExecutionEnvironment.kind` 的 codex/claude-code 预留；Bot 编辑器和 `executionCatalog` 已有环境选择的基础，只是 `role.save` 与提交逻辑尚未开放。
- `dsh-remote-ssh` 的 ACP 实现证明同一套适配器版本在真实远端机器上可长期运行，并提供可复用参考。

### 7.2 主要风险与缓解

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| 适配器/CLI 版本快速变化 | API/行为漂移 | 固定版本、预检、健康检查、版本化运行时目录、CI 真机冒烟 |
| 用户全局 Skill/Plugin 泄漏 | 违反「只绑定 Skill 进入会话」 | 私有 HOME/CODEX_HOME/CLAUDE_CONFIG_DIR + 最小配置；实测可隔离 |
| 输入结果未知 / 恢复回放重复 | 重复执行或历史错乱 | outbox + unknown；`session/load` 回放按 messageId/toolCallId 去重；不盲重发 |
| Codex 会话被占用（未优雅关闭） | 恢复失败 | 优雅 `session/close`；异常退出给出明确失败与重新开始入口；隔离 CODEX_HOME |
| 权限审批未接好 | Agent 挂起或误放行 | 明确映射 allow_once/reject_once；未映射时不自动放行；默认保守模式 |
| 模型/凭据配置割裂 | Codex/Claude 不可用或误用 DSH 配置 | 独立运行时预检/配置；不假设 DSH 模型同步可用；显式导入/配置 |
| 升级中断 ACP 任务 | 任务丢失/重复 | `activeWork` 纳入 ACP；升级前优雅关闭/等待空闲；恢复失败可见 |
| 本机 Host/UI 回归 | 现有 DSH 会话受影响 | DSH 路径保持原样；ACP 走新门面；按运行时分发并有契约测试 |

### 7.3 分阶段计划（粗估）

**Phase 0（本次，已完成）**：调研、协议对比、隔离实验、风险识别、架构设计。

**Phase 1（远端 MVP，建议范围）**

1. 远端运行时：`AcpRuntimeAdapter`（启动/恢复/取消/关闭、事件聚合、权限请求、outbox、activeWork），优先复用或抽取 `dsh-remote-ssh` ACP 核心；
2. 运行时预检/安装：远端配置页「执行运行时」区，固定适配器版本，检测 CLI 与认证；
3. Bot：`executionCatalog` 增加 codex/claude-code，Bot 编辑器选择环境，`role.save` 校验；
4. 会话：`Conversation.runtime`（v5→v6 迁移）、首次会话固化、ACP 会话绑定与恢复；
5. Bot 设定/Skill：systemPrompt append、`syncBotSkills` 按运行时挂载、私有运行时配置隔离；
6. Studio MCP Server：任务书保存与执行完成工具，按会话注入；
7. 会话门面 + 本机 Host 分发：ACP 会话的 state/events/follow/queue，权限交互合并与回答路由；
8. 权限审批映射、停止/队列、升级活跃保护；
9. 自动化测试（ACP 事件映射、恢复去重、权限、迁移、运行时路由）与真实 `devbox_sg` 验收。

**Phase 2**：模型/推理配置 UI、steering、完整权限选项、工具/思考/用量 Drawer、媒体工具、ACP v2（idempotencyKey/resume/fork）、共享 ACP 包收敛、本机运行时。

**Phase 3（按需）**：A2A 网关/外部 Agent 互操作。

粗估：若复用/抽取 `dsh-remote-ssh` ACP 核心，Phase 1 约 2–3 周（1 名熟悉代码的工程师，含测试与真机验收）；若在雕龙阁内从零实现 ACP 会话层，约 4–6 周。估算不含媒体工具、ACP v2、本机运行时与 A2A。

### 7.4 验收标准（Phase 1）

- 在 `devbox_sg` 上，Bot 选择 Codex / Claude Code 后，从创作页新建对话、聊天、提交任务书、开始创作、完成交付、继续修改的完整闭环可用；本机 UI 复用现有组件；
- 绑定 Skill 在 ACP 会话中生效，且用户全局 Skill/Plugin 不出现在会话可见列表；
- ACP 权限请求进入现有审批弹窗，允许/拒绝语义正确；
- 停止/取消、队列清空、远端升级活跃保护、适配器进程重启后的 `session/load` 恢复（含去重）通过测试；
- `pnpm verify` 通过，设计契约/数据迁移/文档同步；真实 DSH 窗口与真实 `devbox_sg` 验收记录写入对应文档。

### 7.5 需要产品确认的问题

1. 执行运行时是绑定在 **Bot** 上（一个 Bot 固定 DSH/Codex/Claude Code），还是允许同一 Bot 按对话选择？本文建议 Bot 级选择 + 对话首次会话固化。
2. Codex/Claude Code 是直接使用远端机器已登录的 CLI 配置，还是由雕龙阁管理独立运行时凭据？前者方便但需要明确的隔离/导入策略，后者更可控但需要配置 UI。
3. MVP 是否需要 ACP 运行时的模型/推理强度选择，还是先使用 CLI 默认值？
4. 是否接受把 `dsh-remote-ssh` 的 ACP 核心抽成共享包（跨仓库改动），还是先在雕龙阁内实现薄适配层？
5. ACP 会话是否需要同时出现在 DSH 原生侧栏（炼丹炉式），还是只在雕龙阁内可见？
6. 默认权限模式（Codex `workspace-write` / Claude Code `acceptEdits` 或更保守）与完全权限的确认文案。
7. 首期是否只做远端；本机 Codex/Claude Code 是否也需要排期？
8. 是否存在必须互通的外部 A2A Agent？若没有，A2A 继续延期。

## 8. 参考

- Agent Client Protocol：https://agentclientprotocol.com/ （协议与会话能力以 `@agentclientprotocol/sdk` schema 与适配器 `initialize` 响应为准）
- Claude Agent ACP 适配器：https://github.com/agentclientprotocol/claude-agent-acp （本次 npm `@agentclientprotocol/claude-agent-acp@0.120.1`）
- Codex ACP 适配器：https://github.com/agentclientprotocol/codex-acp （本次 npm `@agentclientprotocol/codex-acp@2.18.0`；旧仓库 `zed-industries/codex-acp` 已迁移）
- Codex App Server 协议：https://github.com/openai/codex/tree/main/codex-rs/app-server
- Codex Skills 文档（`.codex/skills` / `~/.codex/skills` 与 `AGENTS.md`）：OpenAI Codex 文档；本机实测见第 5 节。
- Claude Code Agent Skills：https://code.claude.com/docs/en/skills （`.claude/skills` / `~/.claude/skills`；Agent SDK 也读取这些目录）
- A2A Protocol：https://a2a-protocol.org/latest/specification/ （v1.0.0 / v1.0.1，2026）
- 现有实现参考（本机桌面 profile）：`@wujiaming88/dsh-remote-ssh` 3.0.0-rc.219 的 `lib/acp.js`、`lib/acp-store.js`、`lib/acp-transport.js`、`lib/acp-events.js`、`lib/remote-turn-recorder.js`；`GUIDE.md` / `docs/REMOTE_SUBAGENT.md`。
- 仓库现状：`src/host/remote/runtime.ts`、`src/host/remote/control.ts`、`src/host/agent-session.ts`、`src/host/execution.ts`、`src/host/skill-mount.ts`、`src/client/remote/session-store.ts`、`src/shared/types.ts`。

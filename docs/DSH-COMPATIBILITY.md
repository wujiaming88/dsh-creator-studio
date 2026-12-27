# DSH 0.4 兼容性记录（v0.24.1）

## 环境与修复范围

- 目标来自正在运行的 Desktop 安装：`@deepseek-ai/dsh` **0.4.0-rc.1**；历史真窗记录为 **0.3.0-rc.4**，不是从 manifest 范围推测的起点。
- 旧插件 v0.24.0 的 `engines.dsh = ^0.3.0-rc.2` 不接受 0.4.0-rc.1。当前 desktop profile 的官方管理查询没有雕龙阁安装记录，因此不存在可直接恢复的已安装行。
- v0.24.1 改为 `^0.3.0-rc.2 || ^0.4.0-rc.1`，保留旧系列，显式接受当前 prerelease；0.5 系列仍拒绝。无需版本豁免，不修改 DSH 安装或 profile 内依赖副本。
- 修复默认数据根目录：仅当 Desktop profile 没有 `studio.db`、主目录旧库存在时沿用旧目录（其他命名 profile 保持隔离），避免升级后显示为空库；profile 已有库时仍优先 profile，不搬移、不合并数据库，不重写会话与任务书路径。显式 `studioRoot` 配置仍优先。
- 不改页面、SQLite v5、25 个动作、7 个会话工具、Prompt 或模型选择。SemVer 准入测试守护旧系列、当前 prerelease、0.4 正式版和不支持的边界；根目录测试覆盖旧库沿用、空 profile 目录和两库同时存在。

## 官方指南核对

使用目标安装内的 `docs/upgrade-guide/README.md`；按历史实际版本检查 v0.3.0-rc.4 到 v0.4.0-alpha.3 的目录，目录标示离开的版本而不是目标版本。

| 指南 | 插件检查结果 |
| --- | --- |
| v0.3.0-rc.4 / agent-factory-start | 只调用 `agents.create({sessionId,meta,agentOptions,setup})` 和 `resume({resumeSessionId,...})`，无自定义工厂、seed 或旧 mode，已符合。 |
| v0.4.0-alpha.2 / agent-loop-create | 已用 `agents.create` 和返回的 AgentHandle，不使用 `agentLoop.create`。 |
| v0.4.0-alpha.1 / cordis-associate-colon | 没有 dotted 关联服务键；`ctx.uiSession.pendingInteractions` 是属性访问，不应改成字符串键。 |
| v0.3.0-rc.3 / session-history-events（补充检查） | 通过 Client `sessions.retain` 接入历史，不调用旧 `session/page`。 |
| v0.3.0-rc.4 / session-directory-readers | 未导入被移除的 `/client/directories` 入口。 |
| v0.4.0-alpha.1 / pi-ai-1-11-model-catalog | Studio 读取实时 DSH 目录，不内置该目录；默认 Harness Bot 的 Ark 模型不在移除清单。用户自己保存的旧模型仍须按实时目录检查，升级不自动替换。 |

其余指南不触达本插件：不实现持久化后端、自定义 Agent 工厂、工作区 / 执行主机 / Forge / schedule / subagent / CUA / PTC 提供方、LLM 类型映射声明、辅助模型或 compaction 策略；不使用 timer、布尔 listener 参数、ChatSnapshot.legacy、Conversation 滚动标记或 transcript 宽度变量、搜索 Remote、input-trigger / client-commands 组合。因此不做对应迁移，不把无关 DSH 配置变更带入本补丁。

## 接口证据与验收边界

- Host：目标安装的 `dsh-agent/src/index.ts` 仍提供 `CreateAgentOptions`、`ResumeAgentOptions` 和 AgentHandle；`dsh-agent-default-model/src/index.ts` 保留 `currentSelection()`。preset 的 resolve / mount / inspectCompositions、会话级 tools.register 和生命周期事件均与现有桥接一致。
- Client：目标安装保留 main keyed 槽位、sidebar.panellist、uiWorkspace.openSession、sessions.list / refresh / retain（gateway conversation facet）、SessionReference.ready / release / session / eventSource、pendingInteractions 和 lazy ModuleLoader；客户端继续 external 宿主 React。独立审查员只读复核并建议不改 Client 产品代码。
- 自动化和实际安装 / 真窗结果记录于 [TESTING.md](TESTING.md) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。源码核对不是付费模型或真实窗口验收；不得把未验证的模型路由、附件 / 媒体、MemOS、待回答、归档 / 删除等说成已手测。

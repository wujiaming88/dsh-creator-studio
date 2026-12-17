# 雕龙阁（Creator Studio）产品定位

> 面向一人内容工作室的 **DSH 原生会话创作入口**。
>
> 不是 AI 写手，也不是自动发布器；不保存稿件，不做内容库。

## 1. 为谁解决什么问题

独立创作者、小团队的内容负责人常常在两处之间来回：先在 Studio 里整理“这次到底要写什么、让谁写、写成什么样”，再切到 DSH 会话里实际写。切来切去会丢掉上下文、Bot 设定和渠道要求，而且很难把一次创作的角色、方法、任务书和后续修改留在同一条可继续的会话里。

雕龙阁只做三段收口：

1. **把创作意图收成任务书**：用户写想法并给背景、诉求、方向，选 Bot 与渠道；DSH 原生任务书会话产出结构化任务书，用户可以在 Studio 直接改。
2. **把任务书交给真正的执行会话**：只有用户确认后才启动第二条原生会话。Bot 设定、绑定 Skill 的 stable 正文、渠道上下文与完整任务书一起进入执行会话；之后所有创作、自审、修订、定稿确认都在这个会话里继续。
3. **把可复用的方法管理好**：Bot 是协同创作的领域助手；Skill 的创建与调优由 Agent 在原生会话里完成，Studio 只读展示并提供发布、回滚、删除与 A/B 调试。

## 2. 核心对象与关系

```text
DSH 模型 ──被选择──▶ settings.textModel

Bot RoleProfile ──绑定──▶ Skill 文件夹（stable：SKILL.md + 文本资源进入上下文）
   │  Agent preset / 领域设定 / 领域简介
   ▼
创作 CreationRecord
   ├─ briefSessionId ──▶ 任务书会话（Agent 产出 TaskBrief）
   ├─ brief ──用户审阅 / 修改──▶ 开始创作
   └─ executionSessionId ─▶ 执行会话（携带全部上下文，持续聊天）

Skill 文件夹 ──draftFiles / stable files / stableHistory / versions──▶ A/B 调优会话
渠道 ChannelPack ──自然语言 context──▶ 任务书会话 + 执行会话
```

| 对象 | 用户视角 | 作用 |
| --- | --- | --- |
| 创作（CreationRecord） | 一次创作会话链路 | 保存原始想法、Bot / 渠道快照、任务书、任务书会话与执行会话 ID；不保存最终稿件 |
| 任务书（TaskBrief） | 这次要做什么的确认稿 | 标题 + Markdown 正文；由任务书 Agent 通过工具写入，用户可改，确认后才触发执行 |
| Bot（内部 `RoleProfile`） | 协同创作的领域助手 | 领域简介、领域设定、绑定 Skill、DSH Agent preset；每次创作选一个 Bot，在一条会话里协作 |
| Skill | 可复用的方法 / 判断标准，符合 [Agent Skills 标准](https://agentskills.io/specification) 的文件夹 | 根 `SKILL.md`（合规 YAML frontmatter + Markdown 正文）+ 可选 `references/`、`scripts/`、`assets/` 等 UTF-8 文本资源；draftFiles 与 stable 分离；按需发布、回滚、删除；A/B 使用整个文件夹、不写回 Skill。只支持文本资源，不执行脚本、不保存二进制 |
| 渠道（ChannelPack） | 小红书图文 / X thread / B 站视频策划等 | 用自然语言写清读者、表达与交付形态，进入两段会话上下文；可增删改 |
| 模型与 Agent | 由 DSH 提供 | 文本模型来自 DSH 模型目录；Agent preset 来自 DSH Agent 目录；凭据由 DSH 管理 |

## 3. 用户动线（必须保持）

### Bot 增删改

在「Bot」页编辑设定、选 Agent preset、勾选要绑定的 Skill；至少保留一位 Bot。Bot 不保存稿件，不承载内容生产流程。

### Skill 增删改

- **新建 Skill**：点「新建 Skill」→ 直接打开原生 DSH 会话，和 Agent 对话；Agent 调用 `creator_studio_skill_save` 保存草稿。没有名称 / 正文表单。
- **迭代 Skill**：在 Skill 详情点「和 Agent 迭代」→ 打开该 Skill 的原生会话；Agent 保存回草稿。已绑定的 Bot 仍使用 stable，只有用户点「发布」才切换。
- **删除 / 回滚 / A/B**：都在 Studio 中操作；仍被 Bot 绑定的 Skill 不可删除；A/B 可指定历史版本 / 草稿，并可选 DSH 评审。

### 进行创作（两段式，不得合并）

1. 用户写入想法（含背景、诉求、方向），选 Bot，选至少一个渠道 →「生成任务书」→ 启动**任务书会话**。
2. 任务书会话中 Agent 先给判断，再调用 `creator_studio_brief_save` 保存标题 + Markdown。**Agent 不得自行启动执行会话**。
3. 用户回到雕龙阁，在待确认任务书卡审阅；可直接改标题与正文，或点「让 Agent 修改」回到原任务书会话。有待确认项时最近会话行提供「审阅任务书」入口。
4. 只有用户点「开始创作」才调用 `creation.execute`，重新解析当前 Bot、当前渠道、当前 stable Skills 与文本模型，启动**执行会话**。
5. 执行会话首条消息带入：已确认任务书（优先）、原始想法、Bot 设定、stable Skills、渠道上下文与工作方式。执行、自审、修订都在此会话内完成；用户后续在该会话继续聊天。Studio 不保存稿件。
6. 执行会话启动后，这次创作不再允许改任务书或再次启动执行。

## 4. 明确不做 / 已移除

- 内容库、总览看板、内容项目、母稿 / 渠道稿、规则审稿、状态机、人工确认成稿与导出 ZIP。
- 创作流、流程步骤、运行记录、活动记录。
- 素材库、渠道素材绑定、火山方舟媒体生成与模型档案。
- 多渠道成稿的保存 / 重生成；执行会话里交付，不在 Studio 汇总。
- 社交平台自动发布、跨执行环境（Claude Code / Codex）、任意工具白名单、定时任务、模板市场、多用户 / 权限、成本账本、审计导出。
- 旧 v5 数据迁移：当前版本只接受 v6，首次启动重新 seed。升级前需备份旧数据并重置数据目录。

## 5. 成功标准

- 用户能在一条清晰动线里完成：写想法 → 拿到任务书 → 修改 / 确认 → 进入带完整上下文的执行会话；并在该会话里继续聊。
- Agent 保存的任务书与符合标准的 Skill 文件夹草稿真实出现在 Studio；UI 只读展示整个文件夹，不提供绕过 Agent 的正文或文件编辑。
- Agent 每次提交的 Skill 文件夹都通过统一 Host 标准校验（必填 `SKILL.md`、frontmatter 白名单与必填字段、slug 与 name 一致、路径安全、UTF-8 文本上限）；未通过时返回具体中文错误，不落盘。
- Bot 设定、绑定 Skill 的 stable 文件夹（`SKILL.md` 与全部文本资源）、渠道上下文可核对地进入任务书 / 执行会话首条上下文；draft 不进入上下文。
- 无模型、无 session bridge、无 Agent preset、非法 Tool 调用、绑定约束、旧数据都给出清楚错误，不假装成功。
- v0.4 的界面减法：每页只留一个主线动作；说明文只出现在占位符、tooltip、错误提示与编辑弹窗里。状态用少量 Badge 或条件渲染的按钮表达，不靠一整段说明重复同一状态。

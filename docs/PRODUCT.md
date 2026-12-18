# 雕龙阁（Creator Studio）产品定位

> 面向一人内容工作室的 **DSH 原生会话创作入口**。
>
> 不是 AI 写手，也不是自动发布器；不保存稿件，不做内容库。

## 1. 为谁解决什么问题

独立创作者、小团队的内容负责人常常在两处之间来回：先在 Studio 里整理“这次到底要写什么、让谁写、写成什么样”，再切到 DSH 会话里实际写。切来切去会丢掉上下文、Bot 设定和平台要求，而且很难把一次创作的角色、方法、资料、任务书和后续修改留在同一条可继续的会话里。

雕龙阁把一次创作从想法到收尾的**入口与状态**收口：

1. **把意图和资料收成任务书**：用户写想法并给背景、诉求、方向，选 Bot 与平台，可上传图片 / 文件；DSH 原生任务书会话产出结构化任务书，用户可以在 Studio 直接改。草稿可显式保存并稍后继续。
2. **把任务书和同一组附件交给真正的执行会话**：只有用户确认后才启动第二条原生会话。Bot 设定、绑定的 stable Skill（挂载为 DSH 原生 Skill，由 `skill` 工具按需加载）、平台上下文、完整任务书与附件引用一起进入执行会话；之后的创作、自审、修订、定稿确认都在这个会话里继续。
3. **把可复用的方法管理好**：Bot 是协同创作的领域助手；Skill 可由 Agent 在原生会话里创建 / 迭代，也可直接上传符合标准的 ZIP / 文件夹，校验通过即 stable 可用。选择器展示足够信息供绑定决策。
4. **把创作生命周期记清楚**：任务书待确认、执行进行中、已完成 / 重新打开、归档 / 恢复、复用为新创作、归档后删除本地入口；这些只是入口与状态，不是稿件库。

## 2. 核心对象与关系

```text
DSH 模型 ──被选择──▶ settings.textModel（配置 tab）
DSH attachments 服务 ──保存引用──▶ CreationAttachment[]（元数据在 studio.json）

Bot RoleProfile ──绑定──▶ Skill 文件夹（stable：SKILL.md + 文本资源在任务书 / 执行会话中挂载为 DSH 原生 Skill）
   │  Agent preset / 领域设定 / 领域简介
   ▼
CreationDraft（可保存 / 清空）──生成任务书──▶ CreationRecord
   ├─ attachments[] ──同一组 DSH 引用──▶ 任务书会话 + 执行会话首条消息
   ├─ briefSessionId ──▶ 任务书会话（Agent 产出 TaskBrief）
   ├─ brief ──用户审阅 / 修改──▶ 开始创作
   ├─ executionSessionId ─▶ 执行会话（持续聊天）
   └─ completedAt? / archivedAt? ──▶ 完成、归档、复用、恢复、删除入口

Skill 文件夹 ──draft / stable / versions──▶ 发布、回滚、A/B 调优；上传新 slug 即 stable v1
平台 ChannelPack ──自然语言 context──▶ 任务书会话 + 执行会话 + 平台规则上下文
```

| 对象 | 用户视角 | 作用 |
| --- | --- | --- |
| 创作草稿（CreationDraft） | 还没提交的一次创作准备 | 想法、Bot / 平台选择、附件引用；显式保存，刷新仍在；生成任务书后被消费 |
| 创作（CreationRecord） | 一次创作会话链路 + 生命周期状态 | 原始想法、Bot / 平台快照、附件引用、任务书、会话 ID、完成 / 归档时间；不保存最终稿件 |
| 附件（CreationAttachment） | 本次创作的参考图片 / 文件 | 元数据 + DSH 引用；图片走 image 块，其他文件走只读路径文件块；二进制不写入 studio.json |
| 任务书（TaskBrief） | 这次要做什么的确认稿 | 标题 + Markdown 正文；由任务书 Agent 通过工具写入，用户可改，确认后才触发执行 |
| Bot（内部 `RoleProfile`） | 协同创作的领域助手 | 领域简介、领域设定、绑定 Skill、DSH Agent preset；每次创作选一个 Bot，在一条会话里协作 |
| Skill | 可复用的方法 / 判断标准，符合 [Agent Skills 标准](https://agentskills.io/specification) 的文件夹 | 根 `SKILL.md` + 可选 UTF-8 文本资源；Agent 新建 / 迭代或手动上传；draft 与 stable 分离；发布、回滚、删除、A/B；不执行脚本 |
| 平台（内部 `ChannelPack`） | 小红书图文 / X thread / B 站视频策划等 | 用自然语言写清读者、表达与交付形态，进入两段会话上下文；可增删改 |
| 模型与 Agent | 由 DSH 提供 | 配置 tab 只选择文本模型；Agent preset 来自 DSH Agent 目录；凭据由 DSH 管理 |

## 3. 用户动线（必须保持）

### Bot 增删改

在「Bot」页编辑设定、选 Agent preset、勾选要绑定的 Skill；Skill 选择器显示说明、分类、stable 版本、文件数与草稿状态。至少保留一位 Bot。Bot 不保存稿件，不承载内容生产流程。

### Skill 创作 / 上传 / 删除 / 回滚 / A/B

- **新建 Skill**：点「新建 Skill」→ 直接打开原生 DSH 会话，和 Agent 对话；Agent 调用 `creator_studio_skill_save` 保存草稿。没有名称 / 正文表单。
- **上传 Skill**：点「上传 Skill」→ 选 ZIP 或文件夹（根 SKILL.md 或单一顶层文件夹）。Host 做 Agent Skills 统一校验；新 slug 立即 stable v1 可用，同名 slug 直接追加 stable 版本；校验失败不改状态。上传不需要文本模型。
- **迭代 Skill**：在 Skill 详情点「和 Agent 迭代」→ 打开该 Skill 的原生会话；Agent 保存回草稿。已绑定的 Bot 仍使用 stable，只有发布或上传更新才切换。
- **删除 / 回滚 / A/B**：都在 Studio 中操作；仍被 Bot 绑定的 Skill 不可删除；A/B 可指定历史版本 / 草稿，并可选 DSH 评审。

### 创作全生命周期

1. 用户写入想法、选 Bot、选平台，按需添加图片 / 文件附件（最多 8 个、单个 ≤20 MB）；可先保存草稿。
2. 点「生成任务书」启动**任务书会话**。Agent 调用 `creator_studio_brief_save` 保存标题 + Markdown；**Agent 不得自行启动执行会话**。
3. 用户回到雕龙阁，在待确认任务书卡审阅（可直接改标题与正文，或让 Agent 修改）；有附件时卡上只读列出名称。
4. 只有用户点「开始创作」才调用 `creation.execute`，重新解析当前 Bot、当前平台、当前 stable Skills 与文本模型，并把 stable Skills 挂载为执行会话的 DSH 原生 Skill、同一组附件引用放进执行会话首条消息。
5. 执行会话启动时带入：已确认任务书（优先）、原始想法、本次附件（图片 / 文件块与名称说明）、Bot 设定、平台上下文与工作方式；稳定 Skill 文件夹写到会话 cwd 的 `.dsh/skills/<slug>/`，由 DSH 原生 catalog 与 `skill` 工具按需加载，首条消息列绑定名称并要求模型先加载。所选 Agent preset 不带原生 Skill 插件或挂载失败时，回退为把 stable 全文放进首条消息。执行、自审、修订都在此会话内完成；Studio 不保存稿件。
6. 执行会话启动后进入「进行中」，用户可标记「已完成」、重新打开、归档 / 恢复、复用为新创作；归档后可删除本地记录。删除记录、清空草稿都不删除 DSH 会话或附件存储。
7. 两个原生会话都只使用任务书 / 执行当时绑定的上下文；已生成的会话不会因 Studio 之后改 Bot / Skill / 平台而回溯变化。

## 4. 明确不做 / 已移除

- 内容库、总览看板、内容项目、母稿 / 平台成稿、规则审稿、人工确认成稿与导出 ZIP。
- 创作流、流程步骤、运行记录、活动记录；生命周期不是稿件状态机。
- 素材库、平台素材绑定、媒体生成与模型档案；附件只作为本次会话的 DSH 引用，不是素材库。
- 多渠道成稿的保存 / 重生成；执行会话里交付，不在 Studio 汇总。
- 社交平台自动发布、跨执行环境（Claude Code / Codex）、任意工具白名单、定时任务、模板市场、多用户 / 权限、成本账本、审计导出。
- 旧数据迁移：当前版本只接受 v7，首次启动重新 seed。升级前需备份旧数据并重置数据目录。

## 5. 成功标准

- 用户能在一条清晰动线里完成：写想法 / 加附件 / 存草稿 → 拿到任务书 → 修改 / 确认 → 进入带完整上下文的执行会话 → 在会话里继续聊，并在创作记录里管理入口状态。
- 附件在真实 DSH 会话里可验证地被引用：图片以 image block、其他文件以 file block / 只读路径进入首条 user message；服务不可用时显式失败。
- 上传的 Skill 通过统一 Host 标准校验后立即可绑定、可启动会话；未通过时给出具体中文错误且不落盘；同名上传的版本 / stableHistory 可核对。
- Agent 每次提交的 Skill 文件夹都通过统一校验（必填 `SKILL.md`、frontmatter 白名单与必填字段、slug 与 name 一致、路径安全、UTF-8 文本上限）。
- Bot 设定、绑定 Skill 的 stable 文件夹、平台上下文与附件可核对地进入任务书 / 执行会话：原生挂载可用时 Skill 正文由 DSH `skill` 工具按需加载，回退时进入首条消息全文；draft 不进入上下文，不使用回执或硬门禁。
- 无模型、无 session bridge、无 attachments 服务、无 Agent preset、非法 Tool 调用、绑定约束、旧数据、未归档删除、复用覆盖草稿等都给出清楚错误，不假装成功。
- 界面继续保持 v0.4 的减法原则（对象名、必要状态、真实内容、下一步动作）；新增的附件、草稿与生命周期控件仍用具体状态 / 操作表达。

# 雕龙阁 v0.21.0 使用指南 · Bot 直聊 + 会话级模型

雕龙阁是 DeepSeek Harness（DSH）里的本地创作入口。v0.19.0 起采用 **Bot 直聊**：**一个对话固定一个 Bot**；在创作页的 composer 里选择 Bot、直接和它说话，任务书、确认后的执行和继续修改都在**同一条 DSH 原生会话**里完成。v0.19.1 把审稿 Skill「小红书发布合规与限流应对」纳入内置 Skill 种子，并自动补齐现有 v4 库。v0.20.0 在 composer 中展示选中 Bot 的有效模型 / 推理等级与绑定 Skill，并允许在首条消息前按会话修改模型 / 推理等级。v0.21.0 精简内置 Skill：新库 8 个内置 Skill / 5 个内置 Bot；4 个领域 Bot 只绑定「审稿红线」，内置 Agent Harness研究员绑定「小红书发布合规与限流应对」「链接深读 · 小红书图文」「图像生成」；已有库里的旧副本不自动删除。

全局导航只有 **创作 / Bot / Skill** 三个入口，默认打开创作。创作页全宽全高，沿用暖纸与墨绿视觉系统、共享 UI kit 与 Radix 弹窗。**没有**旧版的主 Bot / 子 Bot、主 Bot 总控、工作台 Drawer、主 Bot 模型位、审批卡或平台页。

> **验收状态**：v0.21.0 的内置 Skill / Bot 精简与补入、live 清理和官方包真实窗口只读验收已完成；5 张截图、哈希与 live 清理证据见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [v0210-manifest.json](screenshots/v0210-manifest.json)。v0.20.0 的 composer 会话模型 / Skill 上下文条、模型与推理等级菜单、Bot 切换与模型覆盖持久化（[v0200-manifest.json](screenshots/v0200-manifest.json)），以及 v0.19.1 的 Skill / Bot 影响页与 v0.19.0 的全链路验收（[v0191-manifest.json](screenshots/v0191-manifest.json) / [v0190-manifest.json](screenshots/v0190-manifest.json)）保留为历史。未在真实窗口手测的边界照 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 的「未验证 / 边界」为准。

## 0. 入口与当前界面

- 打开侧栏 **雕龙阁**，默认落在「创作」。左侧全局导航是 **创作 / Bot / Skill**，创作徽标显示待确认任务书数量，Skill 徽标显示有草稿待发布的 Skill 数量。
- 创作页顶栏是「创作 · Bot」：左侧是衬线的「创作」、当前 Bot 名（还没选 Bot 时显示「选择 Bot」）与当前对话标题；右侧是「新对话」「对话」，以及当前对话已经有真实 DSH 会话时出现的图标按钮「在 DSH 中打开」。
- 创作主区是当前对话的 DSH 原生消息流；底部只有一个 composer。空对话时 composer 在剩余高度中居中（输入区域更高），没有欢迎语、说明段落或提示卡。
- 对话管理在右侧「对话」Drawer 里；任务卡与任务书审阅都在对话流内以卡片 / `Modal` 出现。不再有「工作台」按钮或第二套侧栏。
- 任务卡阶段：「待确认」= 已有任务书、尚未开始执行；「执行中」= 已点「开始创作」且 Bot 还没完成；「已完成」= Bot 已调用完成工具。**数据上没有单独的 Conversation.status 字段**，这些阶段由 `brief / executedAt / completedAt` 推导；「正在回复」来自 DSH 运行态。

## 1. 选择 Bot、新建对话与续聊

### 1.1 选择 Bot（必选）

- composer 工具栏左侧有 **Bot** 选择器：原生下拉，`aria-label="选择 Bot"`，首项「选择 Bot」，后面列出当前所有 Bot 的真实名称。
- **没选 Bot 不能发送**：在未选择 Bot 时点「发送」，页面会提示「请先选择 Bot 再发送消息。」并聚焦到选择器；Host 也会以 `VALIDATION_ERROR` 拒绝。输入框占位符会提示「请先选择 Bot，再描述你想创作的内容…」。
- 选择器在首条消息前可以改。**首条消息成功发出后 DSH 会话即刻建立，Bot 被锁定**：选择器禁用，悬停提示「对话已开始，Bot 已锁定；如需更换 Bot，请新建对话」。之后想换 Bot 只能「新对话」。
- 每次「新对话」都要重新选择 Bot（新对话是空白草稿，不继承上一段的 Bot）。Bot 的选择会决定这条对话的 Agent preset、模型与绑定 Skill。

### 1.1.1 查看和修改本次会话的模型与 Skill（v0.20.0）

- **看到什么**：选中 Bot 后，composer 输入区下方出现上下文条：`模型` + 模型触发器（显示当前有效模型，以及若有则显示推理等级，如 `deepseek-v4-1-flash-261214 · Max`）；`Skill` + 当前 Bot 绑定的 Skill 名称 chip。未绑定时显示「未绑定 Skill」。未选 Bot 时整条不显示。这里的 Skill 是 `role.skillIds` 的显示，不可在 composer 更改；去 Bot 编辑里改绑定。
- **模型菜单**：点模型触发器打开根菜单，显示 `模型`、`推理等级`（当前模型支持 effort 时）、`Bot 默认：…`，以及覆盖时出现的「使用 Bot 默认」。点 `模型` 进入 provider 分组的模型目录，首项「跟随 DSH 默认模型」；点 `推理等级` 进入该模型的等级列表（`模型默认推理等级`、低 / 中 / 高 / 更高 / Max，在真实 DSH 目录中为 Low / Medium / High / Xhigh / Max）。选中某项立即保存到本次对话并关闭菜单。
- **三种状态**：
  1. **缺省（跟随 Bot 默认）**：未设置 `modelOverride`。显示 Bot 当前保存的默认模型 / 推理等级；Bot 默认是 `model: null` 时显示「跟随 DSH 默认模型」。这是「跟随」不是固定快照，之后修改 Bot 默认会影响这段未开始对话。
  2. **显式跟随 DSH 默认**：选「跟随 DSH 默认模型」后保存 `{ mode: 'default' }`；即使 Bot 默认指向别的模型，本会话也走 DSH 默认。提示「使用 Bot 默认」可清掉这个覆盖。
  3. **自定义**：选择具体 provider / model / 推理等级后保存 `{ mode: 'custom', model }`；切换到其他模型会把该模型推理等级重置为模型默认。
- **只影响当前对话**：修改会话模型不会修改 Bot 编辑里的默认模型，也不影响其他对话。切换未开始对话的 Bot 会清空本会话覆盖并展示新 Bot 默认；重选同一个 Bot 保持原覆盖。
- **什么时候锁定**：首条消息发送成功（`sessionId` 非空）后触发器禁用，title 说明「对话已开始，模型已锁定；如需更换模型，请新建对话」。已开始的对话不能再改；对话已有历史消息时想换模型，请新建对话。
- **目录异常**：模型目录加载中显示「正在读取模型目录…」；读取失败显示错误和「重试」；空目录时仍保留「跟随 DSH 默认模型」与「使用 Bot 默认」选项。若当前配置不在目录中，菜单会保留并标记当前配置，不会静默替换。

### 1.2 新对话

- 点顶栏「新对话」（或对话 Drawer 里的「新对话」）。如果当前对话还是**未发送过消息、没有任务、没有待用附件**的空草稿，会直接复用它（清空 Bot 选择、标题归一为「新对话」）；否则新建一条空对话并设为当前。
- 新对话首次发送时才真正创建 DSH 会话；在那之前只是本地对话记录。
- 对话标题：首条消息成功后，若你没有手动命名，会取消息前 32 个字；之后自动标题不再随消息变化。

### 1.3 切换与续聊

- 点「对话」打开 Drawer →「进行中」，点对话行主体切换。切到已有 `sessionId` 的对话会恢复原 DSH 原生会话并继续发消息（Host 会重新装配当前 Bot 的 preset、该会话有效模型 route 与绑定 Skill）；不会重新生成一份会话或丢失上下文。
- 仅当原 DSH 会话恢复失败时，Host 才以同一个 Bot 新建一条会话继续，并保留这条对话原有的 creation、标题与附件记录；界面会继续在同一个对话卡片上展示。「在 DSH 中打开」打开的是 `conversation.sessionId` 当前指向的原生会话。
- 已归档的对话不能直接打开（Host 拒绝）；先到「已归档」点点恢复，再切回「进行中」切换。
- 在 composer 里按 `Enter` 发送、`Shift+Enter` 换行；输入法组合态下 Enter 不会误发送。

### 1.4 重命名

- 在 Drawer 里点对话行的铅笔按钮，原地变成输入框；写标题后点「保存」或「取消」。标题去掉多余空白并最多 60 字；空标题不能保存；手动命名后（`titleEdited`）消息不再覆盖标题。

### 1.5 归档、恢复、删除

- **归档**：在「进行中」分段点对话行右侧的归档图标。以下情况禁止归档：
  - 这段对话有**待确认的任务书或执行中的任务**（存在 creation，`brief` 或 `executedAt` 已写，但还没有 `completedAt`）。按钮会禁用并在 `title` 说明「这段对话还有待确认的任务书或进行中的创作，处理后再归档。」；Host 也返回 `INVALID_STATE`。
  - 当前对话**仍在回复**（`chat.running`）。按钮禁用并说明「当前对话仍在回复，请稍后归档。」（Host 只对任务状态做最终校验，运行中的回复由当前窗口 UI 拦截。）
- 归档当前对话后，会自动切到最近活跃的另一条未归档对话；没有则回到空 composer。归档只是给对话加 `archivedAt`，不会删除消息、creation 或附件引用。
- **恢复**：到「已归档」分段点恢复图标。恢复只清除 `archivedAt`，**不会自动把这条设为当前**；之后到「进行中」切换它。
- **删除**：删除按钮**只在「已归档」分段出现**。点垃圾桶后打开确认框「删除这段对话？」，正文明确「会删除…的雕龙阁对话记录及其任务记录；DSH 原生会话和附件不会被删除。」确认按钮是「删除对话」。Host 还会拒绝删除「已开始但尚未归档」的对话（先归档）。
  - 删除只清理 Studio 的这条 **conversation** 记录、属于它的 **creation** 记录（含 creation 里保存的附件元数据）和属于它的 **pending_attachments** 待用附件。
  - **不删除** DSH 原生会话、DSH 附件存储、`briefs/<creationId>.md`、`sessions/<sessionId>/` 里的文件或 `outputs/` 产物。
  - 一旦删除，这条对话不可恢复；原 DSH 会话仍可能存在，但 Studio 不再有入口指向它。

## 2. 发消息与附件

- 在 composer 写下你想创作什么、背景、诉求、方向、目标读者、不要做什么，再点「发送」。消息会进入当前对话固定 Bot 的 DSH 原生会话；回复用安全 Markdown 渲染（标题、列表、表格、代码块、引用、链接等），每条消息有角色头（Bot 名 / 你），Bot 回复是浅纸消息卡。
- 回复里的链接只允许显式 `http(s):` / `mailto:`；原始 HTML 不执行；Markdown 图片语法只显示为链接，不会自动加载远程图片。
- **附件**：点回形针按钮（`aria-label="添加附件"`）选择图片 / 文件，或直接在 composer 粘贴剪贴板里的截图 / 文件（无文件的纯文本粘贴不拦截）。
  - 每个对话的待用附件最多 **8 个**，单个文件不超过 **20 MB**；超限会在附件区给出中文错误。回形针达到上限会禁用并提示。
  - PNG / JPEG / WebP / GIF 走 DSH 原生**图片附件**（image block）；其他文件走 DSH 原生**文件附件**，模型按只读路径按需读取。
  - 附件 chip 显示文件名、大小，图片还显示尺寸；点 × 移除。待用附件**按对话隔离**：切换对话只显示该对话的待用附件，清空也只会清当前对话的。
  - 发送成功时，实际随消息发送的附件从未发送列表移除，并进入该对话的同一 DSH 会话；发送失败保留你的输入。
  - Studio 只存附件元数据与 DSH 引用；二进制由 DSH `attachments` 存储管理。移除附件、清空输入、删除对话都不会删除 DSH 附件。
  - DSH 未提供 `attachments` 服务时上传报 `ATTACHMENTS_UNAVAILABLE`，不会退回本地存储。
- 「清空输入」（橡皮图标）会清掉当前文本、当前对话的待用附件与错误提示；不保存文字草稿。文本框在忙碌 / 上传时禁用发送。

## 3. Bot 直聊：任务书与确认

- 普通提问、讨论、闲聊：直接回答，不会自动生成任务书。需要正式产出（文章、脚本、方案、图片 / 视频策划等）时，Bot 会在**当前会话**里整理任务书并用 `creator_studio_brief_save` 工具保存（标题 + Markdown 正文）。它不会在保存时自动开始执行。
- 保存成功后，对话流末尾的「任务与交付」任务卡出现，阶段为 **待确认**：
  - 书图标「预览任务书」：只读查看完整 Markdown；待确认任务在弹窗底部有「去确认任务书」。
  - 主按钮「审阅并开始」：打开 `Modal title="审阅任务书"`，副标题是「{Bot 名} · 确认后会在当前对话开始执行」。
- 在「审阅任务书」里：
  - 可直接修改任务书标题（最多 120 字）与正文；两者都不能为空。
  - 可展开「原始想法」核对；本次创作随首条消息带入的附件会只读列出。
  - 底部提示：「只有点击「开始创作」才会在当前对话开始执行；想改内容也可以先关掉，直接继续和 Bot 说。」
  - 点「取消」或关掉弹窗：不会执行，任务书保留在待确认状态，可以继续和 Bot 讨论后让它再次保存（`creator_studio_brief_save` 可多次覆盖，直到开始执行）。
- 点「开始创作」：页面调用 `creation.execute { creationId, title, content }`。Host 会：
  1. 重写 `<数据目录>/briefs/<creationId>.md`（`# 标题` + 正文）；
  2. 恢复同一条 DSH 会话（`conversation.sessionId`），在这条会话里发送以「[用户已确认任务书，开始执行]」开头的执行消息，给出任务书文件绝对路径与完成要求；
  3. 写入 `executedAt`。任务卡阶段变为「执行中」。
- 执行一旦开始：
  - 不能再次打开任务书审阅并改任务书；`brief.submit` 被拒绝（提示任务书已确认并开始执行，请在同一个对话里继续提出补充要求）。
  - 同一个 creation 不能再次 `creation.execute`。不需要重新确认，也不会多出第二张确认卡。
- 任务书与执行都在**同一条 Bot 会话**：没有「任务书工作会话」和「执行会话」两条独立会话，也没有独立任务列表 / 审批队列。Bot 绑定的 stable Skill 已在会话里装配／同步（见第 9 节）。

### 3.1 待回答问题

- 如果 Bot 在当前 DSH 会话里使用 DSH 原生 `ask_user_question` 向你提问，页面会用 `Modal` 呈现，标题为「{当前 Bot 名} 想确认一下」，副标题提示选好后交给 Bot 继续。
- 弹窗内有单选 / 可多选的问题、选项说明与「其他回答」；选好后点「提交选择」；不想决定也可以「跳过」。关闭 X / Esc / 遮罩也会以空答案提交，避免原生工具调用挂起。连接中禁用；提交失败会显示错误并允许重试。
- 答案会回传到当前会话，Bot 继续处理。没有待回答问题时不会出现弹窗；它不是每条消息都会触发的固定步骤。

## 4. 执行、完成与继续修改

- 执行阶段 Bot 在你的同一条会话里先完整阅读任务书文件，再按任务书完成交付物、自审；全部完成并核对后，调用 `creator_studio_execution_complete` 标记完成，并可在可选的 `deliverables` 参数里登记真正的交付文件（相对当前会话工作目录的路径数组）。
- Host 收到完成工具后幂等写入 `completedAt`：任务卡从「执行中」变为「已完成」。再次调用只会返回同一个完成时间。
- 交付文件登记要求：最多 80 项、每项 ≤500 字符，且必须是当前会话工作目录内实际存在的常规文件；不要登记 `.work`、`.dsh`、`node_modules`、过程脚本、临时文件、日志等。Host 把清单元数据写到 `<会话目录>/.creator-studio/deliverables.json`（不是 Studio DB）。没有清单时，Studio 只为已完成的旧任务从 `images/` / `outputs/` / `exports/` / `deliverables/` 限深整理并标注来源。
- **继续修改**：`executedAt` 之后，在同一个对话里继续发消息即可；Host 通过同一会话的 `followup` 送达，不重写任务书、不新建 creation、不新建确认卡。执行中 Bot 仍在处理时发出的消息由 DSH 排队，在下一步边界继续。完成后同样可以继续提修改：Bot 会基于已有上下文处理，必要时重新调用完成工具登记更新后的交付物。
- **完成后状态不会回到待确认或执行中**：`completedAt` 不会被清除，任务卡保持「已完成」；后续修改的进行中由消息流的「正在处理」体现。没有「重新打开」「重新执行」「标记完成」的独立按钮或动作。
- 没有完成工具成功调用时，任务卡不会自动变成「已完成」；只完成一部分、尚未自检时 Bot 不应调用。界面不会替用户伪造完成状态。

## 5. 任务卡与交付文件

- 任务卡「任务与交付」出现在对话流末尾（`brief` 或 `executedAt` 出现后），每个对话最多一张。卡片头部显示 Bot 头像 / 名称、任务书标题（未保存任务书时用想法摘录）与相对时间，右侧 `Badge` 显示阶段。
- **任务书**：已有 `brief` 就有预览按钮；待确认时还有「审阅并开始」。预览是只读 `Modal`（wide），用安全 Markdown 渲染；待确认可从预览 footer「去确认任务书」进入审阅。
- **交付文件**：只有「已完成且未归档」的任务才在卡片里显示 `artifacts`（图片缩略图 / 文档行）。图片可点开大预览，Markdown / 文本可预览，其他类型只提供下载；下载通过同源 `/creator-studio/api/artifact`，图片 / 文档下载按钮都有 `aria-label`。归档后不再显示交付文件，但文件本身仍留在会话目录。
  - 没有可展示交付文件时会显示「这次任务没有登记可预览或下载的交付文件。」；已完成但清单暂时不可用时提示可在 DSH 中打开原始会话查看。
  - 自动整理出的文件只用一个 info 图标提示来源（`role="img"` + `aria-label` + `title`），不铺整句说明。
  - 预览弹窗 footer：「下载文件」（带文字次级按钮）与「关闭」（主按钮）；窄窗口整颗按钮换行。
- 未完成任务不显示半成品。Studio 不保存最终稿件；稿件 / 成稿文件都在原生会话工作目录里。

## 6. 待回答弹窗、空态与错误

- 空对话只显示居中的 composer，没有欢迎文案或提示卡。没有消息也没有任务卡时不渲染消息日志。
- 消息读取中显示「正在读取对话…」；服务不可用时显示「暂时无法读取对话；发送仍会进入同一个 Bot 会话。」并可继续发送；读取失败显示原因与「重新读取」按钮（`Notice` / `Button`）。
- 「加载更早消息」按需加载历史；新消息自动滚动到底部。
- 发送 / 建档 / 上传 / 归档 / 删除等动作失败都会用 toast 或就地错误显示中文原因；失败不会静默清空输入或伪造成功。动画遵循 `prefers-reduced-motion`。

## 7. Bot 管理

- 「Bot」页列出所有 Bot：头像、名称、两行简介、模型摘要与编辑按钮。默认 seed 5 个 Bot：**大模型研究、云原生技术、AI 产品与创业、软件工程与架构、Agent Harness研究员**。前 4 个领域 Bot 跟随 DSH 默认模型、Agent preset 用默认；Agent Harness研究员沿用 `standard` preset、`ark / deepseek-v4-1-flash-261214 / Max`，默认绑定「小红书发布合规与限流应对」「链接深读 · 小红书图文」「图像生成」。
- 「新建 Bot」/ 编辑打开 840px 浅纸弹窗，字段：**名称、简介、设定**（长期身份与工作方式，最多 4000 字）、**Agent**、**模型服务**、**模型**、**推理等级**、**Skill**（多选 checkbox）。保存后生效。
- Agent 使用 DSH 的中文内置名称（标准模式 / 聊天模式 / PTC 模式 / 极简模式 / 创造模式）；自定义或已重命名的 preset 保留原名。当前只支持 DSH 执行环境。
- **默认模型**：模型服务、模型与推理等级都来自 DSH `model.catalog`。首项「跟随 DSH 默认模型」（`model: null`）表示不覆盖；选了模型服务与模型后还可选模型默认推理等级或具体 effort。目录不可用时保留已保存配置为「当前配置」，可清回默认；切换模型会把推理等级重置为模型默认。凭据与模型目录在 DSH 管理，雕龙阁不保存密钥。这里是 Bot 的**默认**模型；单个对话可在 composer 首条消息前覆盖（见 1.1.1）。
- 默认模型与推理等级用于该 Bot 的对话（聊天、任务书、执行）；没有会话覆盖的对话跟随 Bot 当前默认，显式覆盖的对话固定自己的 route。执行中追加继续沿用原 route。修改 Bot 默认对新建或恢复时仍缺省跟随的会话生效；显式自定义 / 显式 DSH 默认的覆盖不会被 Bot 默认修改覆盖。Skill 创作 / 迭代 / A/B 使用 DSH 默认模型，不用 Bot 模型。
- **Skill 绑定**：Bot 只使用 `role.skillIds` 里实际勾选的 stable Skill。4 个领域 Bot 默认各绑 1 个「审稿红线」；内置 Agent Harness研究员默认绑 3 个（见上）。B 站视频策划与另外 3 个生成 Skill 需要你在 Bot 编辑里显式勾选才会生效（未绑定不挂载、不进 prompt）。
- **删除 Bot**：同时满足「至少保留另一个 Bot」且「没有任何对话（含已归档）的 `botId` 引用它」才允许。仍被引用时 Host 拒绝并提示先在对话列表归档并删除这些对话。不要手工改数据库绕过。
- 修改 Bot 的设定 / Skill / 模型不会回写旧会话的消息；新建或恢复会话时才按当前 Bot 配置与该会话有效模型 route 重新装配。已开始对话不能修改模型覆盖。

## 8. Skill 管理

每个 Skill 是 [Agent Skills 标准](https://agentskills.io/specification) 文件夹：根 `SKILL.md`（YAML frontmatter 的 `name` + `description`，后接 Markdown 正文），可带 `references/`、`scripts/`、`assets/` 等 UTF-8 文本文件。只保存文本：最多 32 个文件、单文件 ≤64,000 字符、全目录 ≤256,000 字符；不保存二进制、不执行 `scripts/`。

- **通过 Agent 新建 / 迭代**：Skill 页点「新建 Skill」或「和 Agent 迭代」，打开 DSH 默认模型的原生作者会话；Agent 调用 `creator_studio_skill_save` 保存完整草稿（`slug`、显示名称、分类、完整 `files`）。Studio 不提供名称 / 正文编辑表单。迭代时 Agent 提交完整文件夹覆盖草稿；`slug` 不可改；草稿待发布，Bot 仍用 stable。
- **上传 ZIP / 文件夹**：点「上传 Skill」→ 选择 ZIP 或文件夹；客户端做 ZIP 限制（≤3 MB、≤40 条目、单条解压 ≤512 KB、总解压 ≤2 MB），Host 做同一套 Agent Skills 校验。新 slug 直接成为 stable v1；已有 slug 追加新的 stable 版本；校验失败不改现有数据。
- **查看 / 发布 / 回滚 / 删除**：Skill 库支持按名称 / 说明 / 分类 / slug 搜索与分类筛选；详情只读展示文件树与全文。草稿与 stable 有差异时出现「发布」；有上一稳定版时出现「回滚」；仍被 Bot 绑定的 Skill 不能删除。
- **不再内置的旧 Skill**：v0.21.0 的种子不再包含来源核查、母稿结构、小红书语感、小红书图文格式、X thread 格式、封面简报、视频分镜。升级不会自动删掉已有库里的这些副本；需要清理时，先在 Bot 编辑里取消绑定，再到 Skill 库删除。它们不再从新库 seed 中出现。
- **A/B 调试**：`A/B` 弹窗默认「文件差异」（A 基准 → B 候选：文件新增 / 删除 / 修改 / 相同、行级增删、折叠未变行），可切「运行对比」用真实 DSH 会话跑双候选并按需用 DSH 评审；A/B 与评审使用 DSH 默认模型与默认推理等级，不写回 Skill。
- **格式 Skill**：v0.21.0 新库内置的「格式」分类只剩 B 站视频策划，默认不绑定；「小红书图文格式」「X thread 格式」不再内置，旧库里若有副本仍可按原样查看。要与某个 Bot 配合时，在 Bot 编辑里勾选；未绑定不进入该 Bot 的会话。
- **内置审稿 Skill**：`小红书发布合规与限流应对`（slug `xhs-publish-guard`，分类「审稿」，4 个文件）在 v0.19.1 随包内置。新库直接 seed；从 v0.19.0 的 v4 库升级时，加载会幂等补齐它；已有同 ID 或同 slug 的 Skill 时保留你的版本、不覆盖。它默认不绑定 4 个领域 Bot，但内置 Agent Harness研究员默认绑定它；其他 Bot 可在编辑里按需勾选。
- **内置写作 Skill**：`链接深读 · 小红书图文`（slug `xhs-deep-read`，分类「写作」，4 个文件 / 26077 字符）是 v0.21.0 从现有库收录的内置 Skill。新库直接 seed；旧 v5 库缺少它时，加载会幂等补齐，已有同 ID 或同 slug 的版本优先、不覆盖。内置 Agent Harness研究员默认绑定它；写笔记时可配合图像生成。
- **四个内置生成 Skill**：图像 / 视频 / 音频（语音）/ 3D 生成 Skill 随种子提供，能力与媒体工具对应（`creator_studio_image_generate` / `creator_studio_video_generate` / `creator_studio_audio_generate` / `creator_studio_3d_generate`）；只有 Bot 实际绑定才可用。媒体工具从 DSH 模型目录匹配模型、从 DSH 凭据服务取 `ARK_API_KEY`；生成产物保存在会话工作目录 `outputs/`，不进入 Studio DB。
- **Skill 同步（v0.19）**：新建或恢复持久 Bot 会话时，`syncBotSkills` 按 `.creator-studio/skills.json` 的 manifest signature 对 Bot 的 stable Skill 对账。没有变化不会重复写目录；绑定变化会清理旧目录并按新绑定重建到 `<cwd>/.dsh/skills/<slug>/`；取消所有绑定会清掉旧目录。若 Agent preset 不支持 DSH 原生 Skill，则以 stable 全文进入会话提示；无论哪种方式，都只读 `role.skillIds` 的 stable 版本。

## 9. 模型与执行环境

- 模型目录、推理等级、Agent preset、凭据都由 DSH 提供；雕龙阁不存密钥、没有全局「配置」页。Bot 默认模型在 Bot 编辑弹窗里（v0.13.2–v0.18 的主 Bot 模型位已删除）；会话级模型在 composer 上下文条里（v0.20.0，首条消息前可改）。
- Bot 未选模型服务 → 每次启动 / 恢复会话时跟随 DSH 当前默认模型与默认推理等级；选了模型服务与模型但没选 effort → 由 DSH 按模型默认；显式选了 effort 才传该 effort。若 DSH 没有可用默认模型，启动会报 `MODEL_UNAVAILABLE`。
- 只支持 DSH 执行环境；`Claude Code` / `Codex` 等跨执行环境派发未实现，`role.save` 传其他 environment 会拒绝。
- 会话有效模型按「`Conversation.modelOverride` 显式覆盖 → 否则 Bot 的 `role.model` → 否则 DSH 默认」解析；客户端展示、`conversation.chat` 新建 / 恢复 / 恢复失败重建与 `creation.execute` 都用同一规则。恢复或切换会话时按该有效 route、当前 Bot preset 与 stable Skills 重新装配后续轮次（不会改写已经发生的消息）。模型目录项带 provider / model / reasoningEffort；具体 effort 在模型菜单选。`conversation.model.set` 仅未开始草稿可写，已开始返回 `INVALID_STATE`。
- Skill 创作 / 迭代 / A/B 统一用 DSH 默认模型与默认推理等级。

## 10. 数据、备份与重置

- 业务数据默认在 `<studioRoot>/studio.db`：profile 模式下 `$DSH_PROFILE_DIR/data/creator-studio`，否则 `~/.dsh/creator-studio`。SQLite + Drizzle，WAL；`PRAGMA user_version = 5`；5 张表 `bots / skills / conversations / creations / pending_attachments`，`conversations` 增加可空 JSON 列 `model_override`。
- **v4→v5 无损迁移**：v0.20.0 打开 v0.19.1 的 `user_version = 4` 库时，在事务中执行 `ALTER TABLE conversations ADD COLUMN model_override text` 并升级为 v5；5 张表与全部 Bot / Skill / 对话 / 创作 / 待用附件保留，旧对话缺省跟随 Bot 默认。升级前仍建议备份 `studio.db*`（建议连同 `briefs/`、`sessions/` 一起整体备份）。v0.21.0 首次打开新库会 seed：5 Bot / 8 Skill / 0 conversation / 0 creation；旧库升级不会自动删除历史 Skill 副本，并会补齐缺失的 xhs-deep-read 与 Agent Harness研究员 Bot（同 ID / slug / 名称的用户版本优先）。
- 旧 `user_version = 3`（v0.18.x 的 7 表库）及更早库、旧 `studio.json` / `memory.json` 都**不读取、不迁移**；仅 v4 与 v5 是受支持版本。旧库请先备份；若从 v3 及更早升级需要先用 v0.19.0 / v0.19.1 fresh 重建，再升级到 v0.20.0。
- `StudioData` 由 `StudioDatabase` 读写并用 Zod 校验，snapshot 是独立副本；`user_version` 不在 4 / 5 会报「不支持的本地数据库版本」；不能在其他进程写入时手改 SQLite 二进制。
- 任务书 Markdown：`<studioRoot>/briefs/<creationId>.md`（`# 标题` + 正文；`brief.submit` 与「开始创作」会写 / 重写）。
- 原生会话工作目录：`<studioRoot>/sessions/<sessionId>/`；Skill 挂载目录 `.dsh/skills/`、Skill manifest `.creator-studio/skills.json`、交付清单 `.creator-studio/deliverables.json`、媒体产物在 `outputs/`。这些都不在 SQLite 里。
- 附件二进制由 DSH 的 `attachments` 存储管理；Studio 只存名称 / 大小 / 引用。删除对话、清空待用附件、移除附件都不会删除 DSH 附件存储。
- 长期记忆由官方 MemOS 本地插件自己管理（默认 Viewer `http://127.0.0.1:18801`）。Studio 不读 / 写 MemOS 数据库，也没有自研记忆 store 或审核 UI；对话 Drawer footer 只保留「MemOS Viewer」外链。雕龙阁内部消息以 `source.kind = 'creator-studio'` 进入原生会话，不会被当作原生直接用户输入自动采集 / 召回。
- 要重新 seed：停掉写入后备份 / 移走 `studio.db`、`studio.db-wal`、`studio.db-shm`（以及需要保留或清理的 `briefs/` / `sessions/`），再重新打开雕龙阁；不要试图把旧库或旧 JSON 放回来。
- 真实对话 / 任务书 / 执行 / Skill 调用都可能产生模型费用与等待；本插件没有成本账本或后台调度。媒体生成会产生 Ark 模型费用（图片 / 音频同步，视频 / 3D 异步），失败或等待超时不自动重试付费任务。

## 11. 常见问题

**为什么发不了消息？** 先看 composer 里的 Bot 选择器：未选 Bot 时发送会提示「请先选择 Bot 再发送消息。」。选了 Bot 后如果提示「这段对话已经开始，不能再切换 Bot」说明首条消息已发出，Bot 已锁定；要换 Bot 请新建对话。

**我选了 Bot 还能改吗？** 首条消息之前可以；首条成功消息后 `sessionId` 非空即锁定。`conversation.bot.set` 和带不同 botId 的 `conversation.chat` 都会被 Host 拒绝。

**消息为什么没有另开执行会话？** v0.19.0 的 Bot 直聊就是同一条 DSH 会话：普通聊天、任务书、执行、完成与继续修改全部在这条会话里。任务书保存后不会自动执行，只有你点「开始创作」才执行；执行后继续发消息也只是同一会话的后续轮次。想查看原生界面就点「在 DSH 中打开」。

**为什么任务书或完成状态在界面上没更新？** 快照不会随 DSH 事件立即推送：页面在对话 ready 且不在运行时，会在消息变化后短暂防抖静默刷新；也可以点右上角刷新工作区。若 Bot 没有调用 `creator_studio_brief_save` / `creator_studio_execution_complete`，状态不会变；回到对话提醒它保存 / 登记。不要自己写 DB。

**完成后还能改吗？要重新确认吗？** 可以，在同一个对话里继续说。不会再走确认，也不会新建任务；`completedAt` 保持，任务卡仍是「已完成」，Bot 在同一会话里继续修改并重新登记交付物。没有「重新执行」按钮。

**归档为什么是灰的？** 说明这段对话还有待确认任务书或执行中任务（先让它完成，或等它完成后再归档），或者当前对话仍在回复（稍后再试）。归档后可在「已归档」恢复；删除需要先归档。

**删除会不会删 DSH 会话？** 不会。删除只移除 Studio 的 conversation / creation 记录与这个对话的待用附件。DSH 原生会话、附件、`briefs/` 任务书文件和 `sessions/` 里的产物都保留，但 Studio 不再有入口。要彻底清理 DSH 原生数据请按 DSH 自己的方式操作。

**为什么删不掉 Bot / Skill？** Bot 仍被任一对话（含已归档）引用，或它是最后一个 Bot；Skill 仍被某个 Bot 绑定。先处理引用再删。

**上传的图片 / 文件存在哪里？** 元数据（名称、大小、DSH 引用、尺寸）在 Studio 状态里；二进制在 DSH `attachments` 存储。Studio 不复制到 `studio.db`，清空 / 删除都不会清 DSH 附件。其他文件是只读路径的文件块，模型需不需要读、能不能读懂取决于模型能力与 DSH 工具调用。

**为什么 Skill 没有编辑器？** 产品约束：Skill 来源只有原生作者会话（Agent 通过 `creator_studio_skill_save` 保存完整文件夹）或上传 ZIP / 文件夹。Skill 页只读展示文件树和全文，发布 / 回滚由你点击。

**升级后数据还在吗？** 从 v0.19.1（v4）升级到 v0.20.0+ 时会自动无损迁移到 v5，数据全部保留；旧对话没有 `modelOverride`，继续跟随各自 Bot 当前默认。v0.21.0 不改表结构，只改新库 seed 与旧库幂等补齐；升级后旧的 7 个已退役 Skill 副本不会自动删除，缺失的 xhs-deep-read 与 Agent Harness研究员 Bot 会补入（已有同 ID / slug / 名称的用户版本保留）。若从 v3 及更早升级，旧库仍不读取、不迁移，需要先备份旧 `studio.db*`，以 fresh 的 v0.19.0 / v0.19.1 重建（当时 4 Bot / 14 Skill / 0 对话 / 0 创建）再升级；旧 `briefs/` / `sessions/` / DSH 会话仍在磁盘上但新库不引用。

**为什么修改 Bot 默认模型没有影响我这段对话？** 如果在本对话首条消息前明确选择了模型（自定义或「跟随 DSH 默认模型」），该选择会保存在本对话并优先于 Bot 默认。打开模型菜单点「使用 Bot 默认」，或新建对话，即可恢复跟随 Bot 默认。对话开始后模型已锁定。

**为什么模型 / Skill 没显示？** 先选择 Bot。模型触发器会在首条消息后禁用；Skill 显示的是 Bot 当前绑定，改了 Bot 绑定后回到创作页或刷新即可看到。模型目录失败时菜单仍可打开并重试。

**为什么生成的图片没出现在任务卡？** 交付文件只有在已执行且已完成、且任务未归档时才索引；并且需要在 `creator_studio_execution_complete` 的 `deliverables` 里登记（或让旧任务目录被自动整理）。未完成不显示半成品；归档后不展示。文件本身仍在会话 `outputs/` 等目录。

**媒体生成需要自己配密钥吗？** 不需要也不应把密钥发进对话。先在 DSH 模型设置 / Ark 提供商中配置对应生成模型与 `ARK_API_KEY` 凭据；四个工具通过 DSH 模型目录和凭据服务解析。报模型或凭据不可用时按错误信息补齐后重试。

## 12. 相关文档

- [产品定位与边界](PRODUCT.md) — v0.21.0 Bot 直聊、会话模型与内置 Skill / Bot 的数据对象、流程与边界
- [实现说明](IMPLEMENTATION.md) — SQLite v5 / v4→v5 迁移、25 个动作、7 个工具、同会话会话桥与 Skill 同步
- [测试说明](TESTING.md) — 当前自动化结果、v0.21.0 测试范围、覆盖率与历史验证记录
- [开发、验证与发布流程](DEVELOPMENT.md)
- [设计规范](../DESIGN.md)、[组件与控件复用规范](COMPONENTS.md) 与 [页面验收记录](UI-ACCEPTANCE.md)（v0.21.0 内置 Skill / Bot 验收页；v0.20.0 及更早证据为历史）

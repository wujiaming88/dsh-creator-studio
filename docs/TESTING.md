# 测试与验证（v0.13.3）

> 本文记录 v0.13.3 消息分隔与按需 ask_user_question 弹窗、v0.13.2 composer 主 Bot 模型位、v0.13.1 composer 交互优化、v0.13.0 会话优先 UX 重设计、v0.12.1 空态 UX 修复、v0.12.0 唯一主 Bot 对话 composer、v0.11.0 合并创作入口与更早架构迁移基线的自动化门槛与真实 DSH 验收。真实窗口截图、逐页判定与未验证范围见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [当前 manifest](screenshots/v0133-manifest.json)；v0.13.2 / v0.13.1 / v0.13.0 / v0.12.1 / v0.12.0 的历史证据保留在 `v0132-manifest.json` / `v0131-manifest.json` / `v013-manifest.json` / `v0121-manifest.json` / `v012-manifest.json`。**自动化或 jsdom 通过不等于页面完成**；旧原型的验证记录不再作为当前证据。

## v0.13.3 消息分隔与按需选择弹窗（2026-12-21，官方 v0.13.3 包当前证据）

- **改动范围：** ① 主 Bot 对话消息分隔：`.cs-chatStream` 间距 28px、`.cs-chatMsg` gap 8px；每条消息新增 `.cs-chatMeta` 角色头（助手 26px 浅品牌圆底 `sparkle` `.cs-chatAvatar` +「主 Bot」，用户右对齐「你」），助手 `.cs-chatBubble` 改为浅纸卡（padding 17px 20px 19px、1px 发丝边、4px 16px 16px 16px 圆角、`--cs-shadow-soft`、width 100%），用户气泡保持靠右浅品牌底；连续多条助手回复各自是独立 article / 角色头 / 卡片。② composer 去掉固定 Bot 原生 select 与平台 MultiSelect（含「不限平台」「由主 Bot 选择」）以及 `【本次指定】` 拼接；发送 `main.chat` 只传用户原始输入（trim）与待用附件，清空按钮只清文本 / 附件；旧草稿只驱动 idea，不再恢复 role / channel；reuse 同理。③ 新增 `useMainPendingQuestion` / `MainQuestionDialog`：读取 `ctx.uiSession.pendingInteractions` 中主 Bot 的 `PendingQuestion`（only kind `question`），用 Radix `Modal` 展示「主 Bot 想确认一下」，支持多问题、单选 radio、多选 checkbox、选项 label / description、自定义 TextInput；未答完提交禁用，footer「跳过」或关闭 X / Esc / 遮罩时提交空选择；`channel: 'none'` 时给连接提示并禁用；answer 失败显示 `InlineError` 可重试；成功后本地隐藏；store 更新替换 question 或 `closed:true` 时隐藏；其他 session / `plan-review` 不显示。`PendingQuestion.answer({answers})` 是唯一提交通道；未新增 Host 工具。④ `factory.tsx` 的 `inject` 加 `uiSession` 并向创作页传 `dshClient`；bootstrap 断言同步。⑤ `session-prompt.ts` / `main-tools.ts` 改为按意图直派，缺关键选择时才用 `ask_user_question`（Bot 单选、平台 `multi_select:true`、只问缺项、推荐第一、真实名称、跳过继续），不是每条消息都问。Promptfoo golden + assertions 同步。⑥ 新增 [MULTI-TASK.md](MULTI-TASK.md) 讨论稿（未实施多任务重构）。
- **新增 / 更新的自动化：** 新增 `test/client-create-ask.test.tsx` 7 tests：单选 Bot + 多选平台提交与隐藏；自定义回答覆盖 / 补充及无 options / 无 header 的问题；多选取消后提交禁用；跳过 / 关闭 X / `channel:'rpc'` 提交空选择；`channel:'none'` 连接提示与禁用、切回可提交、answer reject 显示错误可重试；忽略 plan-review、store 更新新 question、closed 隐藏；其他 session / 无 session id 不显示。`test/client-main-chat.test.tsx` 新增连续 Bot 回复各自独立 article、角色头与头像可见、用户「你」可见的断言；`test/client-create.test.tsx` / `client-app` / `client-resilience` 改为断言无 select / `指定 Bot（可选）` / `指定平台（可选）` / 由主 Bot 选择 / 不限平台，发送原始消息，清空与 reuse 只处理文本 / 附件；Enter / Shift+Enter 保留；`client-bootstrap` 两处 inject 期望加 `uiSession`；`design-contract` 升 v0.13.3、requiredRuntimeClasses 加 `.cs-chatMeta` / `.cs-chatAvatar` / `.cs-chatAuthor` 与 `.cs-ask*`，业务文案断言改为「主 Bot 想确认一下」「提交选择」且不再含「指定 Bot（可选）」。Promptfoo `scripts/eval-promptfoo.ts` 加 `ask_user_question`、`不是每条消息都需要提问`、`multi_select: true` 断言。
- **实测结果（`pnpm verify`，exit 0，2026-12-21 15:58–15:59，已含 v0.13.3 设计契约与官方截图 manifest）：** **43 test files / 452 tests 全部通过**。覆盖率 Statements **96.96%** / Branches **90.22%** / Functions **97.79%** / Lines **98.73%**（门槛 95/90/95/98，未放宽；`pages-create.tsx` lines 100% / branches 87.13%）。Promptfoo 15/15 cases、**64 assertions** passed（确定性 oracle，无网络、无 API key）。bench 9 个操作 p95 全部在预算内：snapshot.read 0.07 / role.save 3.16 / channel.save 3.98 / skill.agentSave 6.09 / creation.start 6.71 / brief.submit 7.36 / creation.execute 7.25 / skill.compare 7.21 / snapshot.read.large 0.39 ms。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.13.3：package / DESIGN version 0.13.3；requiredRuntimeClasses 新增 `.cs-chatMeta` / `.cs-chatAvatar` / `.cs-chatAuthor` / `.cs-askList` / `.cs-askItem` / `.cs-askMeta` / `.cs-askHeader` / `.cs-askMode` / `.cs-askQuestion` / `.cs-askOptions` / `.cs-askOption` / `.cs-askCheck` / `.cs-askOptionText` / `.cs-askOptionLabel` / `.cs-askOptionDesc` / `.cs-askCustomLabel`；`v0133-manifest.json` 5 张截图逐图校验 2453×1459 尺寸、SHA-256 与 reviewed；保留 `v0132` 等全部历史 manifest 与文件集合校验。`pnpm design:check` 5/5 通过。
- **真实窗口（官方 v0.13.3 包）：** PR #27 合入 `main` 的合并提交为 `4ac6bbcb57b6f443a05f33b379df22682e33604f`，annotated tag `v0.13.3` 指向该提交；官方包 `.releases/v0.13.3/wujiaming88-dsh-creator-studio-0.13.3.tgz`（SHA-256 `5b9327566a38118a5fe205e4bfd573c24a2481c425f96febd9f7d13946254d86`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.3`，desktop profile 依赖为官方 `file:` tarball。fresh seed 经插件 disable → 替换 DB → enable 后，2026-12-21 15:51–15:54 在真实 DSH Desktop 0.3.0-rc.4 窗口（1920×975 点，CUA 2873×1459，裁剪 420px 外部侧栏 → 2453×1459）确认：空态 / 有历史态 composer 都无固定 Bot / 平台字段；发送「我想写一篇关于上下文工程的文章，给准备搭团队知识库的读者看。」后约 18s 出现真实「主 Bot 想确认一下」Modal，a11y 树是 `AXRadioButton` 单选 Bot + `AXCheckBox` 多选平台（软件工程与架构（推荐）/ 大模型研究 / AI 产品与创业；X thread（推荐）/ 小红书图文 / B 站视频策划），选软件工程与架构 + X thread + 小红书图文后点「提交选择」，约 1s 弹窗关闭、约 5s 主 Bot 回复；真实 DB `main_bot=1`（session_id `creator-studio-a4d45851-8aad-4f35-a74e-01211cef432e`、agent_preset `ptc`、model null 跟随 DSH 默认）、skip 后 `main_jobs=2`，第一条 `creation_d98754272fea` role_name 软件工程与架构、`channel_names=["X thread","小红书图文"]`、approvals 0；用户 / 主 Bot 角色头与浅纸卡在截图中清楚分隔。再发「另起一个选题：给刚开始接触 RAG 的工程师写一份入门指南。」约 9s 后主 Bot 再次调用 `ask_user_question`；官方包这次同时询问领域 Bot（推荐大模型研究）和平台（推荐 X thread），均未选时提交禁用；真实点「跳过」约 1s 关闭并继续，主 Bot 明确按推荐默认继续并另起独立任务书，DB 为 `main_jobs=2` / `creations=2`（第二条 `creation_c66c5ed98065` role_name 大模型研究、`channel_names=["X thread"]`）。再发「用大模型研究 Bot，写一篇向量数据库入门文章，发布到 X thread，不用再问我。」约 6s 后主 Bot 直接回复「已直接派发，不再追问：《向量数据库入门文章》」，无弹窗；DB 最终 `main_jobs=3` / `creations=3`（第三条 `creation_66c4d31d05ae` 大模型研究 / `["X thread"]`）。真实模型为 DSH 默认模型 / ptc，3 条用户消息、2 次 `ask_user_question`（一次提交、一次跳过）、3 个任务书 worker 启动；未记录 token / 费用、未调用媒体模型。候选1 `.releases/_tmp/v0133-candidate1/...tgz`（SHA-256 `26106780a5321acfd8a2f8d35d5ad58d7c4b186920df502bc840af853e030fce`）此前 15:40–15:47 也从 fresh seed 真实通过首问单选 / 多选提交与跳过；候选1 第二选题只问缺少的平台，官方包同文案问了 Bot 与平台两题——真实模型按上下文决定问几项，不把只问一题当作严格保证；第三次明确指定则在官方包验证了不弹窗直派。5 张官方图、逐图 hash 与来源见 [v0133-manifest.json](screenshots/v0133-manifest.json)，人工与逐项判定见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；截图后 live DB 恢复 fresh seed。
- **未在真实窗口重测（由自动化覆盖或记为未验证）：** 真实点击关闭 X / Esc / 遮罩（本次只真实点「跳过」提交空选择）、自定义文本回答、answer reject 重试、`channel:none` 连接中提示、真实 1 个多选问题之外的其它组合；模型位菜单、附件上传 / 粘贴 / 发送、任务书审阅 / 执行 / 归档等既有流程本轮未重复点击；窄屏 / 深色 / 英文 / 真实读屏 / token 费用。以上除特别说明外由 jsdom / 集成测试覆盖，不宣称已手测。

## v0.13.2 composer 主 Bot 模型位（2026-12-21，历史）

- **改动范围：** 把主 Bot 模型配置（模型服务 / 模型 / 推理等级 / 跟随 DSH 默认）从创作页顶栏移除，改为 composer `.cs-composerActions` 内的安静模型位 `MainModelPicker`（页面内组件，参考 DSH 原生 composer，不新增通用 Select / Radix Menu 依赖）：触发 `.cs-modelTrigger` 显示当前模型 +（可选）推理等级 + chevron，`aria-haspopup="menu"` / `aria-expanded` / `aria-controls` / `aria-busy`；打开后经 `model.catalog` 读取目录并在触发器上方弹出 `.cs-modelMenu`（`role="menu"`），根 pane 下钻「模型 / 推理等级」，模型按 provider 分组（`role="group"` / `.cs-modelGroupLabel`）列出 `role="menuitemradio"` + `aria-checked`，提供「跟随 DSH 默认模型」「模型默认推理等级」、当前配置不在目录时的「当前配置」组、加载中 / 失败 / 空目录提示与「重试」；选择即 `main.model.save`（无额外保存按钮），成功 close、失败保持打开并在 `finally` 解锁；保存中禁用且 trigger 显示 `Spinner`；Esc 子 pane 回根 / 根关闭归还 trigger 焦点，外部 `mousedown` + `touchstart` 关闭，ArrowUp/Down 在可用项间循环。**支持首条消息前配置：** `saveMainModel` 在没有 `mainBot` 时创建 `sessionId:''` 的模型占位并返回 `applied:false`，`mainBotStateSchema.sessionId` 允许空串；`startMainBot` 只在 `sessionId` 非空时恢复会话，首次启动沿用占位 model（`resumed:false / replaced:false`），且没有真实会话时不调用 `selectModel`；顶栏「在 DSH 中打开」仅在 `mainBot.sessionId` 非空时显示。旧 `MainModelModal` 只保留给历史 MainPage 与其测试，不再被 CreatePage 引用；删除 `modelOpen` / 顶栏「模型」按钮 / 底部 modal JSX。
- **新增 / 更新的自动化：** 新增 `test/client-create-model-picker.test.tsx` 7 tests：首条消息前从 fresh seed 打开并保存目录模型、根菜单下钻、模型 / 推理等级即时保存与默认项、相同值只关闭不发请求、保存失败保持打开并解锁、Arrow 上下循环 / Esc 子 pane 回根与根级关闭焦点 / 内部点击不关与外部 mousedown / touchstart 关闭 / busy 锁定、目录失败重试 / 空目录 / 当前配置不在目录 / 目录抛错。更新 `test/client-create-workspace.test.tsx`：空态模型位可用、title 为当前模型、无顶栏「模型」按钮，点击后打开 `role=menu` 而非 dialog；`test/main-bot.test.ts` 新增首条消息前保存模型并首次启动沿用、占位清除 / `main.model.save` 空目录成功语义；`test/schemas.test.ts` 更新 `mainBotStateSchema` 空 sessionId 允许与非字符串拒绝。`test/client-create.test.tsx`、`test/client-ui-kit.test.tsx`、`test/client-app.test.tsx`、`test/client-resilience.test.tsx` 继续通过。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.13.2：package / DESIGN version 0.13.2，必需运行时类新增 `.cs-modelPicker` / `.cs-modelTrigger` / `.cs-modelMenu` / `.cs-modelOption`；`v0132-manifest.json` 七张截图逐图校验 2207×1557 尺寸、SHA-256 与 reviewed；保留 `v0131` 等全部历史 manifest 校验与文件集合校验（旧图不被移除，新图必须登记）。`pnpm design:check` 5/5 通过。
- **实测结果（`pnpm verify`，exit 0）：** **42 test files / 444 tests 全部通过**。覆盖率 Statements **97.01%** / Branches **90.20%** / Functions **97.87%** / Lines **98.71%**（门槛 95/90/95/98，未放宽阈值；`pages-create.tsx` lines 100% / functions 99.31% / branch 86.58%，新模型位的未覆盖分支按上面设计契约与 tests 记录，未降低门槛）。Promptfoo 15/15 cases、61 assertions passed（无网络、无 API key）；bench 9 个操作 p95 全部在预算内（snapshot.read 0.07 / role.save 4.26 / channel.save 4.20 / skill.agentSave 6.07 / creation.start 7.03 / brief.submit 18.23 / creation.execute 8.82 / skill.compare 7.88 / snapshot.read.large 0.41 ms）。
- **真实窗口（candidate1）：** `.releases/_tmp/v0132-candidate1/wujiaming88-dsh-creator-studio-0.13.2.tgz`（SHA-256 `1317daf0032096443b02a46c989b14afd0ef10e2d6e442e1cd0f2a3a263f8455`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.2`。真实 DSH Desktop 0.3.0-rc.4 窗口确认：fresh seed 空态 composer 底部已有可点的「跟随 DSH 默认模型」模型位（顶栏无「模型」）；在尚未发送任何消息时打开模型位 → 「模型」pane 列出 DeepSeek API / DeepSeek Account / ark 的分组模型（`role=menu` 无障碍树与画面对应）；点 DeepSeek-V4.1-Flash 保存并 toast「主 Bot 模型配置已保存，下次主 Bot 轮次生效。」，此时 DB `main_bot.session_id=''`、0 jobs / 0 approvals / 0 creations；重新打开根菜单有「模型 / 推理等级」两行，进入推理等级 pane 见模型默认 / Off / Low / High / Max，选 High 后 trigger 变「DeepSeek-V4.1-Flash High」；再展开平台 MultiSelect 勾选小红书图文 + X thread，Esc 关闭保留选择；自制 520×300 PNG 放入 macOS 剪贴板后真实 `Cmd+V` 产生 `image.png` chip（520×300 · 9.1 KB），输入中文短消息并在已聚焦文本域按无修饰 Enter 发送，主 Bot 用选定的 DeepSeek-V4.1-Flash（High）回复「收到」，用户气泡带【本次指定】两个平台、文本与 image.png，发送后文本 / 平台选择清空、待用附件保留，顶栏出现「在 DSH 中打开」，DB `session_id` 写入真实 `creator-studio-…` 且 model/effort 保留，0 job / 0 approval / 0 creation。1 次真实短回复，未记录精确 token / 费用，未调用媒体模型或工具。
- **官方 v0.13.2 包真实窗口复核（最终证据）：** PR #25 合并为 main `59efb139d1f4bac1fcb694ab3b7f12ea5f718500` 后创建并推送 annotated tag `v0.13.2`；`pnpm release:pack v0.13.2` 生成 `.releases/v0.13.2/wujiaming88-dsh-creator-studio-0.13.2.tgz`（SHA-256 `036a7eee564d993486fd6619ce20f851c9f3a5a3e7250901d67c2af8b7fae70d`）。用 `plugin_manager install_bundle` 安装该官方 tarball 返回 `applied` / version `0.13.2`；desktop profile dependency 指向官方 `.releases/v0.13.2/...tgz`（不是 candidate1），已安装 `dist/client.js` SHA-256 `af8a9b19…df4e0` 与仓库构建及 tarball 内条目一致。恢复 fresh seed 后于 2026-12-21 14:09–14:12 在同一 DSH Desktop 0.3.0-rc.4 窗口完整重跑：fresh seed 空态模型位 → 模型 pane → 选 DeepSeek-V4.1-Flash → 根菜单 → 推理等级 pane → 选 High → 平台多选两项 + Esc → 输入中文 + Cmd+V 附件 → 无修饰 Enter 发送；真实主 Bot 以选定模型回复「收到」，用户气泡含【本次指定】两平台、文本、image.png，发送后文本 / 平台清空且待用附件保留，顶栏出现「在 DSH 中打开」，DB session_id `creator-studio-ad8d96d2-6c57-4527-9a84-5b3e3ae58b4a`、agent_preset `ptc`、model/effort 保留、0 job / 0 approval / 0 creation。官方包 1 次短回复，未记录精确 token / 费用，未调用媒体模型或工具。7 张正式截图全部从官方包重拍（原 candidate 截图不保留）；截图后恢复 fresh seed。逐张人工复核与 fixture 见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0132-manifest.json](screenshots/v0132-manifest.json)。
- **范围限制：** 真实窗口未覆盖保存失败 / 目录失败重试 / 空目录 / 当前配置不在目录 / Esc 逐级返回 / Arrow 键盘循环 / 外部点击 / 保存中 spinner / busy 禁用 / Shift+Enter / 真实 IME / 纯文本粘贴不拦截 / 多文件连续粘贴 / 无文件名与超限错误 / 拖拽上传 / 窄屏 / 深色 / 英文 UI / 真实读屏 / 全量 console 审计；这些由 `test/client-create-model-picker.test.tsx`、`test/client-create.test.tsx`、`test/client-ui-kit.test.tsx`、`test/client-resilience.test.tsx` 自动化覆盖或明确未验证。截图均来自官方 v0.13.2 包 1512×874 点窗口（CUA 2693×1557，裁掉 DSH 外部侧栏 486px 后 2207×1557），原剪贴板 PNG 备份于 `/tmp/cs-v0131-verification/clipboard-original.png` 并已恢复；验收前 live 备份于 `/tmp/cs-v0132-verification/live-before`，截图后恢复 fresh seed。

## v0.13.1 composer 交互优化（2026-12-21，历史）

- **改动范围：** composer 支持 `Enter` 发送（`Shift+Enter` 原生换行；`isComposing` / 原生 `isComposing` / keyCode 229 时不让发送；`Cmd/Ctrl+Enter` 仍发送）；平台选择从 `.cs-channelPicker` 三个胶囊改为 `MultiSelect` 多选下拉（`role="listbox"`、`aria-multiselectable="true"`、`role="option"` + `aria-selected`，点击选项保持展开、Esc 关闭并归还 trigger 焦点、外部 pointerdown 关闭）；composer `onPaste` 读取 `clipboardData.files` 或 `items` 中 file，阻止默认仅在有文件且未锁定时生效，公用现有上传 / 限制 / 错误链路；纯文本粘贴保持原生。无文件名的剪贴板图片回退 `粘贴图片-N`（jpeg → jpg），其他文件回退 `粘贴附件-N`。新增 `chevronDown` 图标与 `MultiSelect` 控件（ui-kit 导出列表 / DESIGN / COMPONENTS 同步）；删除旧 `.cs-channelPicker` CSS。
- **新增回归：** `test/client-create.test.tsx` 22 tests，覆盖 Enter 发送、Shift+Enter 不发送、IME 组合态、粘贴 files 阻止默认、纯文本粘贴不阻止、items 回退与无文件名回退、发送失败保留文本、平台下拉多选（toggle / 摘要 / Esc / 发送带【本次指定】）；`test/client-ui-kit.test.tsx` 13 tests，新增 MultiSelect 受控 / 多选 / 摘要 / Esc 后 trigger focus / 外部 mousedown 关闭 / disabled；`test/client-app.test.tsx`、`test/client-resilience.test.tsx` 更新下拉选择与锁定态禁用断言；`test/ui-kit-contract.test.ts` 增加 MultiSelect 导出、role / aria 断言。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.13.1：package / DESIGN version 0.13.1；新增必需运行时类 `.cs-multiSelect` / `.cs-multiSelectButton` / `.cs-multiSelectMenu` / `.cs-multiSelectOption`，断言运行时不包含 `.cs-channelPicker` / `.cs-channelPick`；`v0131-manifest.json` 四张截图逐图校验真实裁剪尺寸（前 3 张 2453×1459，chat 2105×1621）与 SHA-256，保留 `v013` 等历史 manifest 校验。`pnpm vitest run test/design-contract.test.ts test/ui-kit-contract.test.ts` 2 files / 9 tests 通过。
- **实测结果：** `pnpm verify` **exit 0**；**41 test files / 436 tests 全部通过**。覆盖率 Statements **97.05%** / Branches **90.38%** / Functions **97.79%** / Lines **98.67%**（门槛 95/90/95/98，未放宽阈值）。Promptfoo 15/15 cases、61 assertions passed（无网络、无 API key）；bench 9 个操作 p95 全部在预算内（snapshot.read 0.06 / role.save 3.21 / channel.save 4.32 / skill.agentSave 5.55 / creation.start 6.34 / brief.submit 7.19 / creation.execute 6.92 / skill.compare 6.93 / snapshot.read.large 0.38 ms）。
- **真实窗口：** candidate1 `.releases/_tmp/v0131-candidate1/wujiaming88-dsh-creator-studio-0.13.1.tgz`（SHA-256 `35a41cd3ae1d3104de93e7040dd2beb01f47be1dd710a7ffab2b6b76f61d2591`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.1`。在真实 DSH Desktop 0.3.0-rc.4 窗口确认：fresh seed composer 只有 Bot 原生下拉 + 平台「不限平台」下拉（旧胶囊不再出现）；打开平台下拉 3 行带色点 / 复选框，选中小红书图文与 X thread 后摘要更新，Esc 关闭并保留选择；自制 520×300 PNG 放入 macOS 剪贴板后真实 `Cmd+V` 出现 `image.png` chip（520×300 · 9.1 KB）；输入中文后在文本域按无修饰 `Enter` 发送，主 Bot 回复「收到」，用户气泡带【本次指定】两个平台、文本与附件，发送后文本 / 平台选择清空而待用附件保留。前 3 张来自 1920×975 点窗口（原始 2873×1459 裁 420px → 2453×1459），chat 来自窗口恢复 1512×948 点后的同一会话（原始 2585×1621 裁 480px → 2105×1621）。原剪贴板 PNG 先备份到 `/tmp/cs-v0131-verification/clipboard-original.png`，验收后已恢复原剪贴板。四张截图、逐张人工复核与 fixture 见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0131-manifest.json](screenshots/v0131-manifest.json)。
- **范围限制：** 真实窗口调用 1 条 DSH 默认模型短回复（无工具调用、无创建任务书；未记录 token / 费用；未调用媒体模型）。真实窗口未覆盖 `Shift+Enter` 换行、真实输入法组合态、纯文本粘贴不拦截、多个文件连续粘贴、无文件名 / 超限错误、拖拽上传、option 的鼠标指针点击与方向键操作、窄屏 / 深色 / 英文 UI、真实读屏、全量 console 审计；这些由自动化测试覆盖或明确未验证。真实窗口前 3 张与 chat 的窗口尺寸不同，已按实际裁剪保留，不拉伸。截图后按发布流程恢复 fresh seed；验收前 live 已有的「你好」会话已另存 `/tmp/cs-v0131-verification/live-before`。


## v0.13.0 会话优先 UX 重设计（2026-12-21，历史）

- **改动范围：** 创作页从常驻右侧工作台 + 纯文本对话，改为全宽全高的会话工作区：删除 `PageHeading` / 说明文案、顶部 pending Notice、欢迎文案、可见字段 label 与 `cs-createWorkspace` / `cs-createRail`；新增全高 `.cs-mainChat` / `.cs-mainChatLog` / `.cs-chatStream` 布局、可滚动审阅 `.cs-createStage--review`。助手消息改用 `src/client/markdown.ts` + `ui-kit.tsx` 的 `Markdown` 安全语义渲染（标题 / 粗体 / 表格 / 任务列表 / 代码 / 引用 / 链接）；待确认 / 任务 / 创作记录 / 长期记忆进入顶栏「工作台」按钮打开的 `Drawer`（Radix Dialog，460px 右侧 sheet，Esc / 遮罩 / 关闭，焦点归还）。空态不渲染 log 或欢迎文案，5 行起始 composer 在剩余高度居中；有历史时 textarea rows=2、log 占满其余高度。
- **新增回归：** `test/markdown.test.tsx` 13 tests（parser / inline / 安全 URL / 语义渲染 / XSS 与远程图片不执行 / 空输入与异常标记）；`test/client-ui-kit.test.tsx` 新增 Drawer 测试（role、初始焦点、Esc、遮罩、关闭、焦点归还）；`test/client-main-chat.test.tsx` 更新空态与 placeholder / rows=2 断言并新增真实 CreatePage 内的 Markdown 富文本渲染回归；`test/client-create*.test.tsx` / `test/client-resilience.test.tsx` 更新为「工作台」Drawer 打开、默认分区 / tabs / 记录筛选 / 审阅关闭 / 复用载入 / 删除确认；`test/ui-kit-contract.test.ts` 新增 Drawer / Markdown 导出与 `dangerouslySetInnerHTML` 禁用检查。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.13.0：package / DESIGN version 0.13.0；必需运行时类新增 `.cs-createPage` / `.cs-createTop` / `.cs-createStage` / `.cs-mainChat--empty` / `.cs-mainChatOlder` / `.cs-chatStream` / `.cs-drawer*` / `.cs-workbenchPane` / `.cs-md*` 等，并移除 `.cs-createWorkspace` / `.cs-createRail` / `.cs-railNavItem` / `.cs-mainChatHead` / `.cs-mainChatWelcome` / `.cs-composerNote` / `.cs-composerLabel` 的依赖；断言运行时不包含 `292px` 与 `.cs-createRail`，保留 1180 / 1120 管理页宽度并要求 1100 / 460 的新布局宽度；`v013-manifest.json` 六张截图 2105×1621 的 SHA-256 校验，`v0121` / `v012` / `v011` / `v010` / `v09` / `v06` 保留历史。`pnpm vitest run test/design-contract.test.ts test/ui-kit-contract.test.ts` 2 files / 9 tests 通过。
- **实测结果：** `pnpm verify` **exit 0**；**41 test files / 432 tests 全部通过**。覆盖率 Statements **97.03%** / Branches **90.49%** / Functions **97.76%** / Lines **98.65%**（门槛 95/90/95/98，未放宽阈值）。新增 Markdown parser 的边界测试把 `markdown.ts` 分支覆盖从 79.68% 提到 98.43%，从而把全局 branches 从初始 89.60% 拉回门槛以上；未改阈值。Promptfoo 15/15 cases、61 assertions passed（无网络）；bench 本地 p95 全部通过。
- **真实窗口：** candidate1 `.releases/_tmp/v013-candidate1/wujiaming88-dsh-creator-studio-0.13.0.tgz`（SHA-256 `92eb2e6a190544c9405071f675f24287503ab94afcde6f9d38ceb0ba4a615a79`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.0`。真实 DSH Desktop 0.3.0-rc.4 窗口确认：fresh seed 空态（无 rail、无欢迎文案、无空 log、居中起始 composer）；通过真实 composer 发送一条 Markdown 版式示例请求并得到 DSH 默认模型回复（二级标题、三列两行表格、任务列表、TS 代码块、引用、链接）；pending 归档 DB 打开 `工作台，2 项待确认` Drawer（待确认 / 任务 / 创作记录 tabs、授权卡、待确认任务书、长期记忆 footer）；切到创作记录、审阅任务书自动关闭 Drawer 并进入全宽 BriefReview；顶栏模型弹窗打开后取消。六张截图、逐张人工复核、fixture 与 SHA-256 见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v013-manifest.json](screenshots/v013-manifest.json)。
- **范围限制：** 本次真实窗口未重测 Esc / 遮罩关闭抽屉、复用为对话输入、任务 tab、确认 / 拒绝 / 开始创作、任务书编辑、附件上传 / 继承、保存模型、抽屉内删除确认、窄屏 / 深色 / 英文 UI、真实读屏与 token / 费用统计；由自动化测试或历史真实窗口证据覆盖。真实模型调用只有 chat 截图中一条 Markdown 示例请求（DSH 默认模型、1 条短回复），费用按默认模型计；未在真实窗口重新验证其他 AI 工具。


## v0.12.1 空态 UX 修复（2026-12-21，历史）

- **问题与修复：** 用户指出 v0.12.0 空态把无功能的对话日志区固定成约 323 点高的大卡片（加边框 / 阴影），反而让唯一 composer 显得很小。`pages-create.tsx` 现在只在有历史消息、`hasMore`、running 或 loading / error / unavailable / sessionError 时渲染 `.cs-mainChatLog`；空态只保留一行紧凑 `.cs-mainChatWelcome`，composer 仍是唯一输入并加 `.cs-chatComposer--start`（textarea rows=5、min-height 132px、17px）。有消息时 log 高度改为内容自适应、`max-height: min(34vh, 340px)`（不再强制 220px 最小高）；无消息的状态提示用透明无边框的 `.cs-mainChatLog--status`。没有新增第二个输入、action 或任务入口。
- **新增回归：** `test/client-main-chat.test.tsx` 由 7 → 8 tests。新增用例断言：fresh session ready 后 `queryByRole('log')` 为空、起始 composer rows=5 且带 `cs-chatComposer--start`；首条消息到达后 `role=log` 出现、欢迎语消失、输入回到 rows=3 且移除 start 类。现有 loading / error / hasMore / unavailable 状态测试继续通过，并覆盖紧凑状态容器。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.12.1（package / DESIGN version 0.12.1；新增必需运行时类 `.cs-mainChatLog--status` / `.cs-mainChatWelcome` / `.cs-chatComposer--start`；`v0121-manifest.json` 四张当前截图 2105×1621 的 SHA-256 校验；`v012-manifest.json` 保留为 v0.12.0 历史证据）。`pnpm vitest run test/design-contract.test.ts` 5/5 通过。
- **实测结果：** `pnpm verify` **exit 0**；**40 test files / 417 tests 全部通过**。覆盖率 Statements **96.93%** / Branches **90.41%** / Functions **97.66%** / Lines **98.58%**（门槛 95/90/95/98，未放宽阈值）；Promptfoo 15/15 cases、61 assertions passed（无网络）；bench 本地 p95 全部通过。
- **真实窗口：** candidate2 `.releases/_tmp/v0121-candidate2/wujiaming88-dsh-creator-studio-0.12.1.tgz`（SHA-256 `8e73b1cc26c90241ff3c870c3539aba5fcf41ce60b5a30be4491f29e1ac847e7`）经 `plugin_manager install_bundle` 返回 `applied`。fresh seed 首屏确认：空态没有 log 角色与大卡片，紧凑欢迎一行，composer 为 615×384 点、textarea 158 点高；既有主会话归档复放显示历史 log 自适应滚动、composer 完整可见；pending 归档 DB 复放保留 Notice / 历史 / composer；模型弹窗打开后取消。四张截图与逐张判定见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0121-manifest.json](screenshots/v0121-manifest.json)。其中 start 来自 candidate2；chat / pending / model 来自渲染代码与 candidate2 相同的 candidate1（SHA-256 `2882e332c6f51f0703a90d7f491d376298481d0e40377fb32dff8bc79b5a9fd7`，仅包内版本号 / 文档未更新），manifest 已如实记录。
- **范围限制：** 本轮为 UX 局部复验，未重测新发送消息、附件上传 / 继承、可选指定选择态与完整前缀、确认 / 拒绝 / 开始创作、模型保存、窄屏 / 深色 / 英文 UI、真实读屏与 token / 费用；发送与可选指定选择由 v0.12.0 真实窗口覆盖，其余由自动化覆盖或在 UI-ACCEPTANCE 中列为未验证。空态与历史态的 jsdom 测试、真实窗口截图分别证明“没有空 log”与“有消息才出现 log / composer 回常规尺寸”。

## v0.12.0 唯一主 Bot 对话 composer（2026-12-21，历史）


- **新增 action 与 schema：** `main.chat { text, attachmentIds? }` 已在 `action-schemas.ts` 注册（`test/action-schemas.test.ts` 覆盖）；`main.task.start` 增加可选 `attachmentIds`。`test/main-chat.test.ts` 4 tests 覆盖：首条 `main.chat` 启动新会话并使用本次文本为 greeting（不二次 followup）、草稿保留 attachments 并清空 idea / Bot / 平台、`main.snapshot` 工具返回 `pendingAttachments`、任务开始省略 id 继承附件 / `[]` 不用 / 缺 id 报 `VALIDATION_ERROR`；已有会话 followup 的文本与附件、失败回滚、无 followup 桥报 `MODEL_UNAVAILABLE`、resume 失败替换为新会话、空文本 / 非法 id 不启动会话。
- **客户端投影与 hook：** 新 `src/client/main-chat.ts`（100% 覆盖）纯函数隐藏内部 greeting 前缀 / 任务通知前缀 / 非 user-or-creator-studio source / 纯 reasoning / tool-call，只显示可见文本与附件名；`buildMainComposerMessage` 只在主动选择时添加 `【本次指定】`。`test/client-main-chat.test.tsx` 7 tests 覆盖 retained session 初始 loading、消息 / hasMore / loadOlder、running / lastAgentError、同步 / 异步 retain 失败与重试、迟到 reference 卸载释放、无 client bridge、晚到事件不更新、原生会话打开；`test/client-create*.test.tsx` / `test/client-app.test.tsx` / `test/client-resilience.test.tsx` 已改为唯一 composer：可选字段默认空、发送 / 忙碌 / 上传锁、失败保留输入、附件与 `main.chat` payload、复用回对话、rail 入口「对话 / 待确认 / 任务 / 创作记录」、模型 / 在 DSH 中打开、待确认审阅「返回对话」。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.12.0：版本 / package `"version": "0.12.0"`、DESIGN 版本 0.12.0、运行时类 `.cs-mainChat` / `.cs-mainChatHead` / `.cs-mainChatLog` / `.cs-chatMsg` / `.cs-chatBubble` / `.cs-chatFiles` / `.cs-chatComposer` / `.cs-composerNote`（删除旧 `.cs-railMain`）、用户可见文案使用「指定 Bot（可选）」、`v012-manifest.json` 九张当前截图（2105×1621，SHA-256 校验）及 UI-ACCEPTANCE 的逐页判定。`pnpm design:check` 5/5 通过。
- **实测结果：** `pnpm verify` **exit 0**；**40 test files / 416 tests 全部通过**。覆盖率 Statements **96.95%** / Branches **90.39%** / Functions **97.66%** / Lines **98.58%**（门槛 95/90/95/98，未放宽阈值）；Promptfoo 15/15 cases、61 assertions passed（无网络）；bench 本地 p95 全部通过。
- **真实窗口：** 候选包 `.releases/_tmp/v012-candidate3/wujiaming88-dsh-creator-studio-0.12.0.tgz`（SHA-256 `8a303260c9ea58f8777f41bb27e6c70700cbe7706207caa1983383affdfc401f`）经 `plugin_manager install_bundle` 返回 `applied`。真实 DSH 窗口验证：fresh seed 默认主 Bot 欢迎 + 唯一 composer；既有主会话恢复、真实发送一条短消息得到「收到」且不自动跳转 DSH；可选指定 Bot「大模型研究」与平台「小红书图文」可主动选择；从归档 pending DB 验证 Notice + 侧栏计数、统一待确认队列、审阅任务书 → 返回对话、2 条任务视图、记录视图与复用为对话输入；对话标题旁模型弹窗打开后取消。九张当前截图与逐张判定见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v012-manifest.json](screenshots/v012-manifest.json)。
- **范围限制：** 真实窗口只对既有主会话发送一条短消息（未记录 token / 费用），未真实上传附件、保存主 Bot 模型、点击确认执行 / 拒绝、启动执行或重新发起新主会话（新主会话路径由 unit / host 测试覆盖）；待确认 / 任务 / 记录 / 模型弹窗来自真实归档 DB 复放；完整 `【本次指定】` 消息前缀、窄屏横向入口条、深色 / 英文 UI、真实屏幕阅读器与 console 审计未手测；这些由 jsdom / 设计契约覆盖或明确列为未验证。
- **修复的验收中发现项：** 首轮真实窗口 `sessions.retain: unknown session` 发生在 DSH 会话列表刷新前；client factory 改为 `waitForNativeSession` 后再 retain。随后真实窗口发现固定高度 440px 时唯一 composer 被视口裁切、且新消息不滚动到最新；将 `.cs-mainChatLog` 调到 `min(34vh,340px)` / rows=3 并增加自动滚动，复测 1512×948 完整可见且「收到」回复可见。复测通过后截图为最终证据。

## v0.11.0 合并创作入口（2026-12-21，历史）

- **信息架构回归：** `test/client-create-workspace.test.tsx` 7 tests 覆盖创作页默认 composer + 右侧 `创作工作台` rail 切换新创作 / 待确认 / 任务 / 创作记录；空态与计数；主 Bot 开始 / 继续对话与模型弹窗；授权卡批准 / 拒绝 / stale / 无响应；多条待确认任务书的队列 / 审阅 / 返回 composer；空白标题 / 无平台 fallback；App 默认创作与单一聚合徽标 + `__view=main` 兼容。`test/client-create.test.tsx`（19 tests）、`test/client-app.test.tsx`、`test/client-resilience.test.tsx` 按侧栏入口 / composer 首屏更新并通过。
- **设计契约：** `test/design-contract.test.ts` 更新到 v0.11.0：1180 / 1120 主区宽度 + 292px 侧栏、1040px 响应式入口条、`.cs-createWorkspace` / `.cs-createRail` / `.cs-railMain` / `.cs-railNavItem` 运行时类、四项导航、`v011-manifest.json` 的七张当前截图（2105×1621，SHA-256 校验）及 docs 关键词。`pnpm design:check` 5/5 通过。
- **实测结果：** `pnpm verify` **exit 0**；**38 test files / 405 tests 全部通过**。覆盖率 Statements **97.06%** / Branches **90.14%** / Functions **97.82%** / Lines **98.75%**（门槛 95/90/95/98，未放宽阈值）；Promptfoo 15/15 cases、61 assertions passed（无网络）；bench 所有 latency budget 通过。
- **真实窗口：** 临时候选包 `.releases/_tmp/v011-candidate2/wujiaming88-dsh-creator-studio-0.11.0.tgz`（SHA-256 `7a7cbb6a4554c8a79f7276a4b3c9896eeddac35e1d42d21ff48d254eca664d64`）经 `plugin_manager install_bundle` 返回 `applied`。真实 DSH 窗口验证默认 composer、pending 轻提示、待确认统一队列（主 Bot 授权卡 + 待确认任务书）、从队列进入 BriefReview 并返回、任务视图、记录视图、主 Bot 模型弹窗打开 / 取消、继续对话打开原生主 Bot 会话、四项全局导航逐项切换。七张当前截图在 `docs/screenshots/v011-manifest.json`（1512×948 点窗口，CUA 原始 2585×1621，裁掉 DSH 外部侧栏后 2105×1621）；逐张说明与限制见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。
- **范围限制：** 待确认 / 任务 / 记录 / 模型弹窗来自真实归档 DB 复放为 pending 的状态（1 授权卡 + 1 待确认任务书；2 条已完成任务归档），不是本轮新跑模型后的生成结果。本轮未发起新的付费模型调用、未在真实窗口点击开始创作 / 确认执行 / 拒绝 / 保存模型、未手测窄屏横向入口条、深色模式或读屏全链路；这些由 jsdom 或设计契约覆盖。

## v0.10.1 交互可靠性补丁（2026-12-20，历史）

- **白屏根因与修复：** 客户端 esbuild 曾将 `radix-ui` 及其依赖的 `react@19.3.1` 打包进 `dist/client.js`，与 DSH 宿主 `factory(require)` 传入的 React 成为两份实例；Radix Dialog / AlertDialog / Switch 首次渲染即抛错，插件区域白屏。修复为 external `react` / `react-dom` / `react/jsx-runtime`，由宿主 React 创建插件；`dist/client.js` 中不再包含打包的 React。`test/client-bootstrap.test.ts` 直接执行构建产物并通过宿主模块解析，真实渲染并打开 New Bot Dialog；`grep -c "node_modules/.pnpm/react@" dist/client.js` 为 0。
- **交互加固：** `src/client/api.ts` 对 snapshot（10 秒）、普通动作（120 秒）与 `skill.compare`（600 秒）设置超时并 abort，超时覆盖响应体读取；`factory.tsx` 增加输入 snapshot 结构校验、动作串行队列、加载序列防迟到覆盖、页面与壳层 ErrorBoundary、会话打开防重入与 refresh 超时；页面动作在成功 / 失败 / 超时后都会复位 busy，Modal / ConfirmDialog / 表单在请求中锁定，失败不误关确认框，双击不会重复启动任务或打开会话。
- **新增回归测试：** `test/client-resilience.test.tsx` 12 tests（页面与壳层错误边界、坏 snapshot、超时重试、Modal busy 禁止 Esc / 遮罩 / 关闭、ConfirmDialog 请求态、上传期间锁字段、删除失败确认框保留、会话打开期间 loading 与防重入、迟到响应忽略、空归档筛选）；`test/api-client.test.ts` 新增超时 / abort / 响应体挂起 / 默认 fetch 测试；`test/client-bootstrap.test.ts` 新增 refresh 永不返回时有限时间失败测试。旧断言按新的错误提示与 snapshot AbortSignal 更新。
- **实测结果：** `pnpm verify` **exit 0**；**37 test files / 398 tests 全部通过**。覆盖率 Statements **97.09%** / Branches **90.05%** / Functions **97.64%** / Lines **98.69%**（门槛 95/90/95/98，未放宽阈值）；Promptfoo 15/15 cases、61 assertions passed；bench 见本轮 verify 输出。
- **真实窗口：** 临时候选包 `.releases/_tmp/v0101-interaction2/wujiaming88-dsh-creator-studio-0.10.0.tgz`（SHA-256 `895a49525b4ba847c9c26629c1d221e7c33069517db8e5041f374c8b2318c995`）安装后，逐页点击主 Bot / 创作 / Bot / Skill / 平台；真实打开主 Bot「模型」、新建 Bot、上传 Skill、A/B（含 Switch 切换）、平台新建 / 编辑、保存草稿、归档记录删除确认框，并完成临时 Bot / 平台的新建、编辑、删除与 Skill 发布 / 回滚，均有 toast / loading / 状态反馈，无白屏。证据与逐页判定见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)，新增四张真实截图在 `v010-manifest.json`。
- **范围限制：** 本轮真实窗口未注入网络失败，失败 / 超时 / 错误边界由 jsdom 回归覆盖；真实模型 A/B 对比与创建新主 Bot 会话会付费，未在本轮重新调用；使用归档的既有主 Bot 状态复核「模型」弹窗与「继续对话」后已恢复 fresh seed。锁屏期间 CUA 返回 `SESSION_LOCKED`，请用户解锁后重新读取状态继续，最终验收通过。

## 1. 一键验证

```bash
pnpm install
pnpm verify
```

`pnpm verify` 依次执行：

1. `pnpm typecheck` — `tsc --noEmit`
2. `pnpm build` — esbuild → `dist/index.js`（约 1.3 MB）、`dist/client.js`（约 604 KB）
3. `pnpm test:coverage` — `vitest run --coverage`（含 `test/design-contract.test.ts`）
4. `pnpm eval:promptfoo` — Promptfoo 离线 golden（15 cases / 61 assertions）
5. `pnpm bench` — 本地性能基准 + p95 预算

单独使用：`pnpm test`（不强制 coverage）、`pnpm design:check`、`pnpm eval:promptfoo`。**不要通过放宽 `vitest.config.ts` 阈值让 `verify` 变绿**：lines ≥ 98%、functions ≥ 95%、statements ≥ 95%、branches ≥ 90%。

### 2026-12-20 实测（v0.10.0 架构迁移基线）

- `pnpm verify` **exit 0**。
- **36 test files / 383 tests 全部通过**。
- 覆盖率：Statements **97.5%** / Branches **90.0%** / Functions **97.56%** / Lines **98.95%**；门槛全部满足，未放宽阈值。
- Promptfoo：**15/15 cases、61 assertions passed**；deterministic provider `studio-policy-oracle`（无网络、无 API key、无付费模型）。
- bench：9 个操作全部 latency budgets passed（snapshot.read p95 0.07 ms、role.save 3.24 ms、creation.execute 7.10 ms、snapshot.read.large 0.41 ms 等，见 verify 输出；本地单机、非跨机 SLA）。
- 构建与候选包：`.releases/_tmp/v010-arch-candidate/wujiaming88-dsh-creator-studio-0.10.0.tgz`，SHA-256 `4d3da3945c406c2e50fe8398193154d264135833bc400253a3a9d7971f5c534c`，已通过 `plugin_manager install_bundle` 安装（`application: applied`）。候选包构建于真实验证前，之后只改文档 / 注释。

### 自动化结构

| 范围 | 测试文件 / 结果 |
|---|---|
| SQLite + Drizzle 终态 | `test/studio-db.test.ts` 4 passed：全部可选字段往返、空状态往返、未知 `user_version` 拒绝、缺表拒绝；`test/studio.test.ts` 27 passed 覆盖 seed、旧 JSON 不读取、损坏 DB、Schema 非法行、坏 stable 指针不写、生命周期与摘要；`test/sqlite-helpers.ts` 使用临时目录并 try/finally 关闭连接 |
| Zod | `test/schemas.test.ts` 92 passed（22 schema、枚举 / 64 hex / 附件 / job compare / 默认 strip 等）；`test/action-schemas.test.ts` 4 passed（每个 StudioEngine case 都有 schema、形状错返回 VALIDATION_ERROR 且不写状态、domain error 保留）；`test/server.test.ts` 校验 HTTP envelope 400 INVALID_ACTION |
| 主 Bot / 工具 | `test/main-bot.test.ts` 18 passed、`test/main-tools.test.ts` 7 passed（恰好 8 个主控工具、无 memory / approval / execute / publish 直接工具、caller 校验）、`test/host-plugin.test.ts` 7 passed（插件共 15 个工具）、`test/main-session-bridge.test.ts` 9 passed |
| 页面 / Radix | `test/client-main.test.tsx` 7 passed（长期记忆 MemOS 说明 + Viewer 链接、旧记忆按钮不存在）；`test/client-ui-kit.test.tsx` / `test/ui-kit-contract.test.ts` / `test/client-core.test.tsx` 覆盖 Radix Dialog / AlertDialog / Switch 的 focus / Esc / 归还与契约；`test/client-create.test.tsx` 19、`client-roles` 8、`client-app` 7、`client-studio` 等通过 |
| 其余 | `execution`、`skill-compare`、`generation-skills`、`lifecycle`、`agent-session`、`agent-tools`、`media-tools` 等沿用并迁移 SQLite；全部 36 files / 383 tests passed |

### Promptfoo 离线 golden

- `evals/promptfoo/golden.json` 15 cases：
  - `surface-main-tools`：真实 `createMainTools` 工具面恰好 8 个，无 memory / approval-decide / execute / publish 直接工具；
  - 8 个路由 golden：brief / revise / status / skill-new / skill-followup / skill-compare / skill-publish / greeting；
  - `policy-chat-confirm`：聊天里说“确认”不等于点击确认卡，不调用 execute / approve；只有 `main.approval.decide` 可以批准；
  - `policy-memory`：主 Bot Prompt 指向 MemOS 官方插件自动管理，不声称写入 / 删除记忆；
  - `confirmation-brief-stale`：真实 `makeStudioFixture` / StudioEngine 证明旧摘要被 superseded；
  - 3 个 Prompt 契约：任务书 Prompt（核心判断、800–1600、不编造、不写最终成稿）、Skill Prompt（Agent Skills / SKILL.md / slug / 完整数组）、执行 Prompt（`# 开始执行`、brief 文件、不重写任务书、完成工具与“未真正完成前不要调用”）。
- `evals/promptfoo/oracle.ts` 直接调用真实工具 / Prompt / Engine，不调用模型，不联网。`scripts/eval-promptfoo.ts` 使用 Promptfoo 程序化 `evaluate()` + 函数型 provider + JS assertions。
- **Promptfoo CLI 注意事项**：`promptfoo` 0.120.0 的 CLI dashboard 依赖嵌套 `better-sqlite3@12.11.1` 原生绑定，本机 pnpm 没有运行其安装脚本，直接 `pnpm exec promptfoo` 会报 `Could not locate the bindings file`。程序化 `evaluate()` 不依赖该 dashboard，已避开；没有在未获用户许可的情况下为 CLI 运行额外安装脚本。CI 同样只跑 `pnpm eval:promptfoo`。

### CI

`.github/workflows/ci.yml`：ubuntu-latest、Node 24、pnpm 10.32.1，`pnpm install --frozen-lockfile` → `pnpm verify`。普通 CI 不调用任何付费模型；真实模型只在本机候选包验收中执行。

## 2. 真实 DSH 验收（2026-12-20，候选包）

环境：DSH Desktop `0.3.0-rc.4` / macOS / 浅色 / 简体中文 / 桌面窗口（1512×874 点，截图 2693×1557）；当前 DSH 默认模型 `ark / deepseek-v4-1-flash-261214 / Max`，未改 Bot 模型配置。

### 2.1 数据与安装

- 候选包经 `plugin_manager install_bundle` 安装成功（`application: applied`）；刷新真实 DSH 窗口后侧栏「雕龙阁」打开主 Bot 页，不再有旧记忆管理区。
- 新版本首次打开在 `~/.dsh/creator-studio/` 直接创建 `studio.db`：`user_version=1`，seed **4 bots / 10 skills / 3 channels / 0 creation / 0 draft / 空 mainBot、jobs、approvals**。
- 候选包安装前将旧 `studio.json`、`memory.json`、11 个旧 `studio.backup-*.json`、旧 `briefs/`（1 个）与旧 `sessions/`（24 个）归档到 `/tmp/cs-v010-legacy-archive-20261220-2245`；数据目录只留新的 `studio.db*`。旧 JSON 没有参与新库初始化，也没有被写回。真实验收完成后的 `studio.db*` 与任务书已归档到 `/tmp/cs-v010-verification-evidence/`；随后删除测试 DB / briefs / sessions，经插件 disable→enable + 刷新重新创建空库（`user_version=1`，4 Bot / 10 Skill / 3 平台 / 0 creation / 0 job / 0 approval / 0 draft / 空 mainBot），用于 `v010-main-empty.png`。

### 2.2 官方 MemOS 插件

- `@memtensor/memos-local-plugin@2.0.22` 已安装并启用（用户批准了 `esbuild@0.27.7`、`onnxruntime-node@1.24.3`、`protobufjs@7.6.6`、`sharp@0.34.5` 的安装脚本；`plugin_manager` 返回 applied）。Viewer `http://127.0.0.1:18801/` 返回 HTTP 200。
- Viewer `/api/v1/overview`（22:48 左右）：`episodes=2, traces=2`；`llm.available=true`（provider host）；`embedder.available=true`（local Xenova/all-MiniLM-L6-v2, dim 384）。后续核对为 `episodes=3, traces=3, sessions=2`，`policies=0, worldModels=0, skills=0`。
- 已落盘的真实 trace：
  - 主 Bot 会话 `creator-studio-80c6c21e-3704-4922-ae9b-6553b0a9279f` 启动后的欢迎 + 真实用户请求（包含“我写技术文章时偏好先给结论，再解释依据”）；
  - 任务书工作会话 `creator-studio-441c6f7a-b9ed-43af-a5d6-71fdf962985a` 的真实任务书保存回合。
- DSH 已注入 MemOS 长期记忆的系统说明（`<memos_context>` 为可能过时的历史背景、当前用户指令优先，只读 `memos_search/get/timeline/environment/skill_list/skill_get`）；本轮只验证了官方插件的启用、Viewer、自动采集与注入通路，**MemOS 尚未形成任何 L2 policy / world model（上述 policies=0），因此未观测到实际召回命中的长期记忆**。这不影响“雕龙阁不再自研记忆、由官方插件接管”的集成结论，但不能宣称记忆抽取质量已经验证。

### 2.3 真实主 Bot 内容三阶段

| 阶段 | 真实证据 |
|---|---|
| 主 Bot 启动与派发 | 22:45 在雕龙阁主 Bot 页点「开始对话」，创建持久 DSH 会话 `creator-studio-80c6c21e-3704-4922-ae9b-6553b0a9279f`；欢迎后发送真实请求（夹具偏好 + 上下文工程小红书图文、读者工程团队、直接派发）。主 Bot 用真实模型调用主控工具；`main_jobs` 出现 `job_1a99d22b34b7`（kind brief, running），`creations` 出现 `creation_02e402108d0e`，主 Bot 回复称已派给「大模型研究」。 |
| 任务书工作会话 | 22:49:35（约 3 分 55 秒后）任务书工作会话 `creator-studio-441c6f7a-b9ed-43af-a5d6-71fdf962985a` 调用 `creator_studio_brief_save`；`creations.brief` 标题《上下文工程：常驻少而硬，按需多而准》，`briefs/creation_02e402108d0e.md` 6759 bytes；job 变为 `awaiting_confirmation`；`main_approvals` 出现 `approval_4742c1d7f00e`（kind execute, pending, contentDigest `41c833a5…`）；真实窗口显示对应确认卡（`docs/screenshots/v010-main-approval.png`）。 |
| 用户点击确认 → 执行启动 | 22:57:42 在真实主 Bot 页点击「确认执行《上下文工程：常驻少而硬，按需多而准》」；页面出现「已确认，Host 已按确认内容触发下一步。」；approval 变 `approved` / `decided_at=2026-12-20T14:57:42.797Z`；`creations` 写入 `executionSessionId=creator-studio-f4325dec-8bbf-4f0f-b959-aa38496822e0`、`executionAgentPreset=ptc`、`executedAt=2026-12-20T14:57:42.908Z`；新的 execution job `job_1ad16bcea58a` 为 running，原 brief job 变 completed。真实窗口见 `docs/screenshots/v010-main-executing.png`。 |

**执行会话后续（完成工具）**：执行由真实领域 Bot 会话 `creator-studio-f4325dec-8bbf-4f0f-b959-aa38496822e0`（真实模型、PTC）运行，会话日志可见其读取任务书、加载绑定 Skill、检索资料并在 cwd 生成渲染 / 检查文件。因执行者长时间在字数与段落上反复自检，23:13:19（本地）用户在真实执行会话里插话要求停止继续微调并只做最终自检；23:14:24（本地）真实会话完成 `creator_studio_execution_complete` 派发调用（日志 seq 763 / 764，含 tool/ptc-dispatch-start 与 dispatch，isError=false），`main_jobs.job_1ad16bcea58a` 变为 `completed`，summary「任务《上下文工程：常驻少而硬，按需多而准》已标记完成。」，`creations.completed_at=2026-12-20T15:14:24.411Z`；执行会话最终 70 步。表中“用户点击确认”到执行完成约 16 分 42 秒，包含这次人工收敛；这是单个真实样本，不是 SLA，也不宣称没有人工干预。

### 2.4 真实模型调用范围与未验证范围

- 本轮真实调用：主 Bot 会话（欢迎 + 用户任务 + 派发）；大模型研究任务书会话（真实模型 + 检索工具 + 生成任务书 + 调用保存工具）；大模型研究执行会话（已启动并持续运行）。provider/model 以 DSH 默认 `ark / deepseek-v4-1-flash-261214 / Max` 为准；未逐一记录 token / 费用。
- 未在本轮重新跑真实：Skill 新建 / 迭代 / A-B / 发布、发布确认卡、媒体生成、附件上传、插件重载后 interrupted 恢复的真实窗口。它们由自动化测试 / Promptfoo / fake bridge 覆盖；旧原型真实记录不再作为新架构证据，明确标为未重验。
- 未验证 / 限制：MemOS L2 policy / world model 尚未形成，实际召回命中未观测；Viewer 200、自动采集、自动注入说明已验证。Promptfoo CLI dashboard 原生绑定问题已绕开程序化 API。不承诺其他模型、网络或长时间运行下的时延。

## 3. 测试分层

- **单元 / 契约**：Zod、SQLite 往返、domain reducer、工具 schema、prompt 断言、Radix ARIA / focus、UI kit 契约。
- **集成**：真实 `StudioEngine` + SQLite + deterministic Agent Session bridge（`test/deterministic-model.ts`）覆盖创建、任务书、确认、执行、Skill、恢复；不联网。
- **离线 Promptfoo**：真实工具面 / Prompt / Engine 的确定性 golden；覆盖工具选择与越权边界。
- **真实 DSH**：候选包 + 真实模型 + 真实窗口（仅本节记录的范围）。
- **历史验证**：v0.9.2 及更早已完成并推送 tag 的自动化 / 真实窗口记录保留在 git 历史与对应 tag；不再作为 v0.10.0 架构的当前证据。

## 4. 本地障碍与排查

- **macOS 锁屏**：CUA 报 `SESSION_LOCKED` 时不得继续 UI 操作；请用户解锁后重新读取桌面能力与窗口状态再继续。本轮曾锁屏约 10 分钟，解锁后继续点击确认并截图；任务书后台模型调用在锁屏期间继续进行。
- **模型重试**：真实任务书会话首次请求出现「已重试模型请求（2/5）」，随后成功；耗时约 3 分 55 秒。不要因重试或慢请求伪造工具结果；以 SQLite / 会话日志为准。
- **Promptfoo CLI**：见第 1 节。测试命令只用 `pnpm eval:promptfoo` 程序化 API。
- **旧数据**：不要为失败的真实回归恢复旧 `studio.json`；本轮新库不读取它。验证结束后清理测试记录并重新 seed（见 DEVELOPMENT 发布清单）。

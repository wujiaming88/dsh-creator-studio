# 测试与验证（v0.9.0）

> 本文件记录自动化门槛与真实窗口验收的分工。真实 DSH 窗口截图 / 逐页判定 / 未验证范围见 [docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)、当前 [v0.9.0 manifest](screenshots/v09-manifest.json) 与历史 [v0.6.1 视觉基线](screenshots/v06-manifest.json) / [v0.8.0 增补截图](screenshots/v08-manifest.json)。**自动化或 jsdom 通过不等于页面完成**；仍区分「候选包真实窗口验收」与「main tag 安装冒烟」。v0.9.0 改动客户端与 Host：移除全局配置页、Bot 模型 / 推理等级、数据 v8 与 v7→v8 迁移；6 张 `v09-*` 是当前受影响页面 / 状态的真实窗口证据，v06 / v08 只保留为历史视觉基线（旧图中五入口导航不代表当前界面）。v0.8.0–v0.6.1 的验证记录保留在下方。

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

## 2. 本次实测（v0.9.0 每 Bot 模型 / 推理等级验证 + v0.8.0–v0.6.1 历史）

### v0.9.0 自动化与真实窗口 / 真实模型验证（2026-12-20 13:23–13:43 Asia/Shanghai，候选包）

- **自动化**：`pnpm verify` exit 0；28 test files / **237 tests** 全过；覆盖率 Statements **98.30%** / Branches **91.08%** / Functions **98.74%** / Lines **99.40%**（未降阈值）；bench 9 项全部 PASS。构建 `dist/index.js` 314,487 B（SHA-256 `1566c54aa81f12fb04c917a09e918a101e26d9f2de4d3d75736824f718eae198`）、`dist/client.js` 408,133 B（SHA-256 `226ef445f17a91ee03001e993a473bc747467467226cf709dd170ea7f0e83d58`），与真实验证候选包 `.releases/_tmp/wujiaming88-dsh-creator-studio-0.9.0.tgz`（SHA-256 `e95c65b24ea99a1de3b53fa420bdfc9504a6e30e9ebaf415adec20cdcd49e1d0`）内 `package/dist/` 逐字节一致。候选包经 `plugin_manager install_bundle` 安装，profile 版本为 `0.9.0`、`application: applied`；真实 DSH 窗口立即只显示创作 / Bot / Skill / 平台四项。
- **测试更新 / 新增范围**：v8 seed / 损坏结构、`role.save` 模型保存 / 清理 / 非法 reasoning、`model.catalog` 的 efforts / defaultEffort、v7→v8（有 / 无旧全局模型、损坏旧结构拒绝）、任务书与执行按当前 Bot route 且更新后重新读取、不同 Bot 模型互不影响、Bot `model:null` 时 `agentOptions` 省略、Skill 作者化 / A/B 不传模型 route、`MODEL_UNAVAILABLE` 仍保留；Bot 编辑弹窗的新建跟随默认 / 编辑模型与推理等级 / 切换模型重置 / 目录不可用保留当前配置 / 清空跟随默认；创作页移除全局模型门禁后仍可生成 / 执行；Skill 与 A/B 改为 DSH 默认文案；设计契约更新到 v0.9.0 并校验 `v09-manifest.json`。
- **候选安装 / 真实迁移 / 数据保护**：验收前用户 v7 数据备份为 `/tmp/cs-v090-user-backup-1220-131521.json`（4 Bot / 11 Skill（6 写作核实 + 1 用户自定义 + 4 内置生成）/ 3 平台 / 0 creation / 0 draft；旧 `settings.textModel = ark/deepseek-v4-1-flash-261214`；SHA-256 `d9dd9ccd78d8d42aab7f2afdf96c6e6f0a0f37c3164e67f09b7d033f260944a5`）。候选包加载后把真实数据自动写回 v8：`version:8`、无 `settings`，4 个 Bot 的 `model` 均继承原全局模型 `{provider:'ark', model:'deepseek-v4-1-flash-261214', label:'deepseek-v4-1-flash-261214'}`（无显式 reasoning，跟随模型默认）；原 Bot 设定 / Skill 绑定 / 11 Skill / 3 平台 / 0 creation / 0 draft 保持不变。迁移后备份 `/tmp/cs-v090-migrated-user-backup-1220-132315.json`（SHA-256 `fadf483ec43a79f2fa76971a1b6acc2c3e2f4ea55f5c1e5730b0c03ad363eae5`）。
- **真实窗口编辑 Bot 模型 / 推理等级**：在「编辑 Bot · 大模型研究」弹窗把模型服务=`ark`、模型=`deepseek-v4-1-flash-261017`、推理等级=`Low` 保存。`studio.json` 中仅该 Bot 的 `model` 变为 `{provider:'ark', model:'deepseek-v4-1-flash-261017', label:'deepseek-v4-1-flash-261017', reasoningEffort:'low', reasoningLabel:'Low'}`，另 3 个 Bot 仍为 261214 / ark；真实 Bot 卡片显示 `deepseek-v4-1-flash-261017 · ark · Low`。实测模型切到 261017 后推理等级重置为「模型默认 · Off」，DSH 真实目录给出的 efforts 顺序为模型默认 / Off（默认）/ Low / Medium / High / Xhigh / Max；另一模型 261214 的目录不显示 Off、显示模型默认 / Low / Medium / High / Xhigh / Max（真实 `defaultEffort` 正常呈现）。
- **真实任务书会话**：在真实创作页用该 Bot 发起极简任务书想法（确认不做平台稿、不调用生成 Skill）。创建 `creator-studio-66d777e9-1532-4dcc-8a95-ddf421dd10e8`；真实窗口 composer 显示「选择模型，当前 deepseek-v4-1-flash-261017，推理等级 Low」。解压 DSH 原生 session log（`/tmp/cs-v090-brief-session.jsonl`）读到首条 `request/header.data.header.config = {provider:'ark', model:'deepseek-v4-1-flash-261017', reasoningEffort:'low', maxTokens:128000}`，`request/context` 为 `ark / deepseek-v4-1-flash-261017`；Agent 成功调用 `creator_studio_brief_save` 保存《模型配置验证：仅输出一句成功确认》（`briefs/creation_5b839447f3bf.md`，1,391 B，正文 588 字符），`studio.json` 的 `briefSessionId` 与保存时间回写，停在待确认、无 `executionSessionId`。
- **真实执行会话**：真实窗口点「开始创作」后创建 `creator-studio-4202bee5-6830-44a8-9e47-e5376936bd8a`，composer 同样显示 `deepseek-v4-1-flash-261017 / Low`。执行 session log（`/tmp/cs-v090-exec-session.jsonl`）首条 `request/header.config` 同为 `{provider:'ark', model:'deepseek-v4-1-flash-261017', reasoningEffort:'low', maxTokens:128000}`；执行 Agent 真实读取任务书后唯一回复「模型配置验证成功」并调用 `creator_studio_execution_complete`，`studio.json` 写入 `executedAt=2026-12-20T05:31:47.704Z`、`completedAt=2026-12-20T05:31:53.470Z`（执行会话 8 秒），回雕龙阁显示「已完成」。这同时验证了执行完成工具在 v0.9.0 真实会话仍可用。
- **真实窗口 / 证据截图**：[v09-manifest.json](screenshots/v09-manifest.json) 登记 6 张 `v09-*`（创作 / Bot 列表 / Bot 编辑弹窗 / 平台 / Skill 列表 / Skill A/B 弹窗），均由真实 DSH Desktop 窗口原始 2693×1557 截图按 `(486,0,2693,1557)` 裁成 2207×1557 PNG，并逐张 `read_image` 人工核对后登记内容复核与 SHA-256；详见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) v0.9.0 节。截图拍摄数据为迁移后真实用户数据，非本轮模型生成的任务书展示。真实模型验证临时改动的 Bot 模型、测试创作与测试 brief / session 目录在拍摄前已恢复 / 清理，因此截图展示的是迁移后的原模型 261214 与空创作记录。
- **清理 / 最终数据**：真实测试创作经真实窗口归档后删除记录；`briefs/creation_5b839447f3bf.md`、测试 session 工作目录 `creator-studio-66d777e9…` / `creator-studio-4202bee5…` 已清理；`studio.json` 从迁移后备份原样恢复，SHA-256 仍为 `fadf483ec43a79f2fa76971a1b6acc2c3e2f4ea55f5c1e5730b0c03ad363eae5`（4 Bot / 11 Skill / 3 平台 / 0 creation / 0 draft、无 `settings`、全部 Bot 为 ark / 261214 且无显式 reasoning）；原始 v7 备份保留未改。DSH 原会话日志按产品语义保留在会话历史中（不是 Studio 创作记录）。
- **未验证范围**：其他 provider / model / reasoning effort 的真实调用未逐一验证；Bot 未配置模型（`model:null`）时真实请求完全跟随当前 DSH 默认（含默认 reasoning）只有 unit/bridge 断言「不传 agentOptions」，本轮真实样本是显式配置 261017+Low；真实 Skill 创作 / 迭代 / A/B 未重跑，仅有「不传 provider/model/reasoning」的单元与桥接测试；v7 异常结构迁移只有单测，未对真实损坏备份做演练；main tag 安装后的最终官方包 / 窗口冒烟在本文件定稿后由 PR 记录；窄屏、深色、英文未复验。

### v0.8.0 自动化与真实窗口 / 真实模型验证（2026-12-18 23:23–23:49 Asia/Shanghai，候选包）

- **自动化**：`pnpm verify` exit 0；28 test files / 234 tests 全过；覆盖率 Statements 98.65% / Branches 91.58% / Functions 99.04% / Lines 99.65%；bench 9 项全部 PASS。新增 `test/generation-skills.test.ts`（四个生成 Skill 标准 / API 引用 / 无脚本与旧密钥名、seed 与已有 v7 数据补齐幂等、slug 冲突保留用户 Skill）与 `test/media-tools.test.ts`（四个工具注册 / schema / 参数校验、图像 / 音频 / 视频 / 3D 的 mock 传输、模型目录 / credentials / cwd 缺失、下载与失败边界、密钥脱敏）；原工具、prompt、会话、种子测试已同步到 7 个全局工具与内置生成 Skill。
- **候选安装 / 数据保护**：验收前备份 `~/.dsh/creator-studio/studio.json` 为 `/tmp/cs-v080-user-backup-1218-232418.json`（用户原有 4 Bot / 7 Skill（6 seed + 1 自定义）/ 3 平台 / 0 creation / 0 draft，SHA-256 前缀 `de0c2ddab8dd`）；通过 `plugin_manager install_bundle` 安装候选 tarball `.releases/_tmp/wujiaming88-dsh-creator-studio-0.8.0.tgz`（SHA-256 `18549bf2a0cec26de4b969298b57e08dc9794ee8db235f3058ad30e813226d11`），`application: applied`、版本 `0.8.0`，profile 中为真实目录且无 `src/`。加载后只在 v7 数据中幂等补齐四个内置生成 Skill；原有 4 Bot（每个仍绑定原 6 个 Skill）、7 个原 Skill、3 平台与文本模型 `ark/deepseek-v4-1-flash-261214` 均原样保留。
- **真实任务书会话**（`creator-studio-76eca333-192d-435d-aa93-b7b03e99e4b1`，ptc）：从真实窗口填写一个立春图文＋透明 PNG 的想法并选「小红书图文」，点「生成任务书」。首条 user message 3,866 字符；四个内置生成 Skill 与 Bot 的 6 个绑定 Skill 均挂载并出现在原生 catalog；模型调用 `creator_studio_brief_save` 成功（23:30:04），保存《立春：先醒的芽，先到的燕》（正文 1,748 字符）。回雕龙阁待确认卡可见，`<root>/briefs/creation_dcdb982909c4.md` 为 `# 标题\n\n正文\n`（4,951 B），逐字节等于 `studio.json` 中的任务书。任务书只写了「使用 `image-generation` Skill」及用途 / 规格 / 验收，不含模型 ID、API 字段或调用步骤。
- **真实执行会话**（`creator-studio-d43cfcfd-0187-4caf-888f-55516f644d35`，ptc）：点「开始创作」后首条 durable user message 仅 **252 字符**，只给完整任务书绝对路径、完整阅读后直接执行、点名 Skill 加载、全部交付并自检后调用 `creator_studio_execution_complete`。真实执行者先 `read` 任务书文件，再调用 `skill` 加载 `image-generation` 并读取 references；没有被要求复述或重建任务书。执行 cwd 的 `.dsh/skills/` 有 10 个 stable Skill（6 绑定 + 4 内置）。
- **真实媒体工具**（`creator_studio_image_generate`，模型由 DSH 模型目录解析为 `doubao-seedream-5-5-261028`）：真实调用 4 次，其中 3 次成功、1 次付费生成后下载 `fetch failed`（返回 `MEDIA_DOWNLOAD_FAILED` 文案，未重复提交同一付费请求；模型随后自行重试了新请求）。3 个成功产物均为 1024×1024 RGBA PNG（640,790 / 693,450 / 672,224 B），保存在执行 cwd 的 `outputs/image/<时间>-<随机>/image-01.png` 并带 `manifest.json`；首张透明像素 939,532 / 1,048,576。真实执行者又用 Python 检查 alpha / 边缘并做了多轮自检。最终交付使用 `20261218154124-9ecf6796` 的图片。
- **真实完成工具**：23:44:11 执行会话通过 PTC 派发调用 `creator_studio_execution_complete`（`isError: false`，无参数），返回「已将创作《立春：先醒的芽，先到的燕》标记为完成…」；`studio.json` 中该记录的 `completedAt` 从空变为 `2026-12-18T15:44:11.136Z`。回雕龙阁后记录显示「已完成」，可在真实窗口打开执行会话。整轮执行时长 12 分 11 秒 / 32 步，turn 以 `completed` 结束；这是单个真实样本，不代表其他模型或网络条件下的时延。
- **真实窗口 / 截图**：Skill 页真实显示新增的「图像生成 / 视频生成 / 音频生成 / 3D 生成」并选中「图像生成」展示 `SKILL.md`、`references/api.md`、`references/prompt-guide.md`；截图已裁剪保存为 [v08-skills.png](screenshots/v08-skills.png) 并逐张 `read_image` 核对，登记于 [v08-manifest.json](screenshots/v08-manifest.json)。其他页面视觉不变，沿用 v0.6.1 基线，未伪称重拍。
- **清理 / 最终数据**：真实测试记录经界面归档后删除；测试产生的 brief 文件与两个测试 session 工作目录已清理。最终 `studio.json` 为原用户数据 + 四个内置生成 Skill（11 Skill / 4 Bot / 3 平台 / 0 creation / 0 draft，任务书与绑定保留），全部测试创作清理完毕；DSH 原会话记录按产品语义保留在会话历史中（不是 Studio 创作记录）。证据摘要 `/tmp/cs-v080-evidence.json`、解压日志 `/tmp/cs-v080-brief-session.jsonl` / `/tmp/cs-v080-exec-session.jsonl`。
- **未验证范围**：视频、音频、3D 的真实 Ark 调用本轮未执行（仅 mock 传输层与静态能力 / 约束测试）；4 个媒体工具的下载失败重试未实现；长期 DSH 进程重启后的媒体产物持久性、minimal preset 执行回退与多个真实样本未重跑；图片生成的真实计费金额未核对。真实图生成暴露的下载瞬时失败已如实记为边界，不写成完整通过。

### v0.7.1 真实执行 / 进程重启 / 真实回退补验（2026-12-18 22:07–22:27 Asia/Shanghai，official v0.7.0 包）

- **性质**：在已安装的 official v0.7.0 包上补做真实模型验证；不改运行时代码，v0.7.1 只同步本记录、版本号与设计契约。`pnpm verify`：exit 0；26 test files / 205 tests 全过；覆盖率 Statements 99.16% / Branches 92.43% / Functions 99.45% / Lines 99.54%；bench 9 项全 PASS（未降阈值；dist 与 v0.7.0 相同）。
- **真实执行到最终稿（原生 ptc）**：DSH 应用进程在当前轮已于 20:50:32 重新启动（`ps -p 51508 -o lstart`；早于 18:51 创建的执行会话、晚于前轮 19:00 的发布安装）。通过雕龙阁「打开执行会话」重开旧会话 `creator-studio-5146…`（显示「已停止 / PTC 模式」），22:07:31 发「从刚才中断处继续…」，22:16:09 `turn/end: completed`：续跑 **8 分 38 秒 / 31 步 / 30 次 `run_code`**（模型反复起草、数长度、压缩与自改，不是省 token 样本；本续跑步级 usage 合计 input 47,546 / output 85,849 tokens，最大上下文 163,410 tokens，累计 cacheRead 3,789,696，仅供量级参考，不是账单）。`.dsh/skills` 的 6 个 stable 目录仍在；重启后 DSH 重新发出 20,861 字符的 `available_skills` catalog，6 个绑定 slug 全在；续跑本身没有再调 `skill`（上次已加载的正文留在上下文摘要中），随后发只读探针，22:27:26–22:27:31 成功 `skill({name:"source-check"})`，回复 `1. 区分事实、观点和推论。`，证明真实 DSH 进程重启后原生 Skill 工具仍可达。
- **最终稿**：真实执行会话写出并展示 `~/.dsh/creator-studio/sessions/creator-studio-5146…/小红书图文_可验收任务包.md`（11,469 B / 4,417 字符，SHA-256 `7f144001b20dac862a39dd9acdb03b52da66fea2812178ac1cdac063bc389093`）：1 个发布标题 `AI写得快，交付慢？把工单改成验收任务包`、9 张图卡（1 封面 + 8 内页）、20 段正文（不含空白 798 字符，其中汉字 672，含标点）、4 个话题标签。逐项核对：标题实际 20 字符；`### 01`–`09` 齐全；正文在任务书约 500–800 字目标内（按不含空白、含标点）；结尾问题、行动、合成示意标注、无外部引用 / 统计数字 / 提效承诺均符合已确认任务书；模型自审也承认第 07 页信息密集、排版会偏挤。未点「标记完成」，只记录为模型交付了最终稿，不声称用户已验收。
- **真实不支持 preset 回退（`minimal`）**：从真实 Bot 编辑弹窗把测试副本里 `大模型研究` 的 Agent 改为 `minimal`（弹窗可见 `minimal`；原数据已备份），新想法用 `X thread`：
  - 任务书会话 `creator-studio-0853…`（UI「极简模式」）：cwd 无 `.dsh/skills`；首条 user message 3,984 字符，是 `## 已绑定的 Skill（stable）` 全文（含 `来源核查` / `母稿结构` / `小红书语感` / `审稿红线` / `封面简报` / `视频分镜` 六个 stable 文件夹），无原生标题、无 `available_skills`；一轮 54.4 秒，调用 1 次 `creator_studio_brief_save`，保存《给 AI 派活，先写「反向完成定义」》（1,737 字符 / 6 个 H2）。
  - 点「开始创作」后 `creation.execute` 记录 `executionAgentPreset: "minimal"`，执行会话 `creator-studio-3b46…`（UI「极简模式」）：无 `.dsh/skills` 目录；首条 user message 4,890 字符，无原生标题、无 catalog，含六个 stable Skill 全文；32 步 / 29 次 bash 后 `turn/end: completed`（203.9 秒），在会话中交付 4 条 X thread（最终回复 851 字符）；cwd 无产物文件（最终稿在对话里）。这真实走通了非原生 preset 的任务书与执行两条回退路径；只验证了 `minimal`，未验证 `chat` / `cordis`。
- **模型加载 / 遵循结论（仅本轮样本）**：两次新启的原生会话（任务书 + 执行首次）都在第一步调用 `skill` 加载全部 6 个绑定（任务书 8 次含 2 次复查 + 2 次 `read` references；执行首次 6 次 + 2 次 `read` references）；重启续跑没有重复调用，而是沿用上下文中的已加载内容，探针确认工具仍可用。最终稿满足可核对的格式 / 事实边界 / 平台约束；这是单个真实样本，且任务书和平台本身已写明许多约束，不能把遵循完全归因于 Skill，也不能外推为每次都会加载或遵守。
- **证据**：`/tmp/cs-v070-followup-evidence.json`、`/tmp/cs-v070-real-exec-final-deliverable.md`、`/tmp/cs-v070-fallback-final-assistant.txt`、`/tmp/cs-v070-post-restart-skill-probe.txt`、`/tmp/cs-v070-dsh-process-evidence.txt`；原始 DSH 日志仍在 `~/.dsh/sessions/…-5146…` 等目录。测试前备份 `/tmp/cs-v070-followup-pre-215515.json`，结束后已恢复原用户数据（SHA-256 前缀 `de0c2ddab8ddd14b`，4 Bot / 7 Skill / 3 平台 / 0 creation / 0 draft），重新安装 official v0.7.0 包并确认空创作页、无测试记录；备份未删。尝试过程留下的孤立测试会话目录 / 文件不删（DSH 会话仍可打开）。

### v0.7.0 原生 Skill 挂载（2026-12-18 18:55 Asia/Shanghai，Node v25.7.0 / darwin-arm64）

- **改动范围**：不改界面、数据模型（仍 v7）、动作或工具 schema；新增 `src/host/skill-mount.ts`，并在 `agent-session.ts` / `session-prompt.ts` 加入任务书与执行会话的原生 Skill 挂载 / 回退。`pnpm verify`：exit 0；**26 test files / 205 tests** 全过（+5 `skill-mount.test.ts`、+1 session-prompt native 测试、+4 agent-session native / 回退测试）；覆盖率 Statements 99.16% / Branches 92.43% / Functions 99.45% / Lines 99.54%，未降阈值；bench 9 项 PASS。`dist/index.js` 149,298 B，SHA-256 `b2006c7fce3ce98726ab327dd29ff9ac26a08de818fc93478fe9a46cf8b99c37`；`dist/client.js` 407,279 B / `6df70d6f5c83f30bb8fa4e22368e688fd7ea498a2f7e6aeefcc08589d790c37c` 与 v0.6.1 字节一致。
- **实现要点**：`launchNative` 在 `resolvePreset` → `makeWorkingDirectory` 后，若 `call.skills` 非空、`agentPresets.inspectCompositions()` 证明 preset 的活动模块同时有 `@deepseek-ai/dsh-skill-filesystem` 与 `@deepseek-ai/dsh-tool-skill`，且 `mountBotSkills(cwd, skills)` 成功，就把首条 prompt 换成「已绑定的 Skill（DSH 原生）」绑定列表 + 「先调用 DSH 的 `skill` 工具加载本次绑定的全部 Skill」要求；同时把 stable 文件夹（`SKILL.md` + references 等全部文本）写到 `<cwd>/.dsh/skills/<slug>/`。任一条件不满足、或存在缺失 stable / 路径越界 / 写入失败时，不创建 / 清理半套挂载并保留原来的 `## 已绑定的 Skill（stable）` 全文 prompt。只写 stable，不写 draft；不改全局 DSH skills；不做使用回执 / 硬门禁 / 新 UI。
- **真实模型验证（会产生费用）**：macOS / DSH Desktop 0.3.0-rc.2，provider `ark` / model `deepseek-v4-1-flash-261214`；使用用户数据备份 `/tmp/cs-v070-user-backup.json`（4 Bot / 7 Skill / 3 平台 / 0 creation，角色「大模型研究」绑定 6 个 Skill）制作清空 creation 的测试副本；点「生成任务书」使用同一想法（AI 编程未让工程团队交付变快），平台「小红书图文」。
  - **任务书会话**：约 112 秒后一次保存成功，标题 `AI 编程不提速：把工单改成可验收任务包`，正文 2,121 字符 / 1,625 中文字 / 5 个 H2 / 无 H1；UI 显示 1 轮 4 步、175K tok。DSH 会话日志（56 行）：首条 user message 2,717 字符，含 `## 已绑定的 Skill（DSH 原生）`、无旧的 `（stable）` 标题、无 Skill 正文；同一日志有 DSH `available_skills` catalog，6 个绑定 slug 都在；`tool/ptc-dispatch-start` 有 8 次 `skill`（第一步加载全部 `source-check` / `editorial-structure` / `xiaohongshu-voice` / `review-redlines` / `cover-brief` / `video-storyboard`，第二步再加载 `source-check` / `review-redlines` 查 references）+ 2 次 `read` + 1 次 `creator_studio_brief_save`。任务书确实采用了来源核查、审稿红线等 Skill 输出（人工阅读；未做统计式合规评分）。
  - **执行会话**：点「开始创作」后 1.2 秒 `studio.json` 写入 `executionSessionId`；`<cwd>/.dsh/skills` 有 6 个 slug 的完整 stable 文件夹（`source-check`、`review-redlines` 含 `references/`）。执行会话日志（截至手动停止 54 行）：首条 user prompt 4,009 字符、同样是原生绑定列表、无内联 stable 正文、无完整正文；存在 catalog；`skill` dispatch 6 次（6 个绑定全部），随后 1 次 `bash` 列 references、2 次 `read`；UI 当时显示 1 轮 3 步、用量约 111K tok。**为避免持续费用并保持用户数据干净，在确认原生加载后通过真实窗口「停止生成」中止；初次验证没有等到最终稿件，也未点完成 / 归档（v0.7.1 已在真实进程重启后续跑至最终稿，见上）。**
  - **插件重载 / 冷恢复**：用 `plugin_manager remove_bundle` → 同一候选包 `install_bundle` 后，真实窗口的旧会话一度显示「会话不可用」；从雕龙阁的「任务书会话」按钮重新打开（DSH 日志追加 `session/end-seed`，进入 turn 2），发一条只读追问「调用 skill 工具加载 source-check，只回复检查顺序第 1 条原文，不要修改或保存任务书」；日志新增 1 次 `skill({name:"source-check"})` dispatch，助手回复 `1. 区分事实、观点和推论。`，studio 中任务书未被改写。这是 **Host bundle reload + 从磁盘恢复旧会话**；整 DSH 进程退出 / 重启后的恢复在 v0.7.1 补验（见上）。
  - **与 v0.6.2 对照（同一想法、同一 Bot / 平台）**：v0.6.2 首条 prompt 4,052 字符且含 stable 全文、1 次 PTC dispatch；v0.7.0 首条 2,717 字符且只列绑定、原生 catalog 因加入 6 个 Skill 从 42,190 增至 43,118 字符，本样本模型因此多做了 skill 加载步骤（2 步 / 108K → 4 步 / 175K）。**原生挂载的收益是标准可发现 / 可用 `skill` 工具加载 / 可追踪，不宣称省总 token。** 注：v0.6.2 对照是 seed 6 Skill，本轮是备份副本 7 Skill（Bot 仍绑定同一组 6 个），并非严格 A/B。
  - **证据与恢复**：候选 tarball `.releases/_tmp/native-skills-spike/wujiaming88-dsh-creator-studio-0.7.0.tgz`（dist 哈希与上列一致）；备份 `~/.dsh/creator-studio/studio.backup-v0.7.0-pre-native-20261218-184151.json` 与 `/tmp/cs-v070-user-backup.json`；结果 `/tmp/cs-v070-real-brief-1.json`、`/tmp/cs-v070-real-exec-aborted.json`、`/tmp/cs-v070-native-session-evidence.json`。验证完成后恢复原用户数据（4 Bot / 7 Skill / 3 平台 / 0 creation / 0 draft，SHA-256 `de0c2ddab8ddd14b...`）。
  - **v0.7.1 补验已覆盖**：真实执行最终稿、真实 DSH 进程重启恢复（含强制 skill 探针）、真实 `minimal` preset 下任务书与执行回退（见上）。**仍未验证 / 残留**：真实 A/B、Skill 作者化 / 发布 / 回滚；真实 `chat` / `cordis` 回退；多平台 / 附件 / 无 Skill / 大文件夹边界；DSH catalog 仍列出用户全局已安装的 skills（并非只列 Bot 绑定），我们靠首条提示显式点名 6 个绑定并要求先加载；模型是否每次都加载 / 遵循不由代码保证，本轮样本的 6/6 加载不能外推。只做原生挂载，不做使用回执 / 硬门禁；没有截图或 UI 变更。

### v0.6.2 任务书 prompt 补丁（2026-12-18 13:04 Asia/Shanghai，Node v25.7.0 / darwin-arm64）

- **改动范围**：只改 `src/host/session-prompt.ts` 的 `buildBriefPrompt` / `buildBriefSystemPrompt`，同步 prompt 单测、版本与文档；客户端、样式、数据结构、动作与工具 schema 未改。`dist/client.js` 407,279 B 与 v0.6.1 字节一致（SHA-256 `6df70d6f5c83f30bb8fa4e22368e688fd7ea498a2f7e6aeefcc08589d790c37c`）；`dist/index.js` 144,907 B（只增量 prompt 文本）。`pnpm verify`：exit 0。25 test files / **195 tests** 全过（`session-prompt.test.ts` 由 3→4 项）；覆盖率 Statements 99.19% / Branches 92.43% / Functions 99.43% / Lines 99.59%，未降阈值。Bench 9 项 PASS（两次实测 p95 最高 2.23 / 3.74 ms，均远低于预算；本地确定性桥，不是跨机器 SLA）。
- **prompt 目标（写入 `buildBriefPrompt` / `buildBriefSystemPrompt`）**：从「任务书至少写清楚」9 项固定目录改为「先立主心骨」；按任务本身写透读者与落点、角度与骨架、每个所选平台的交付、核查点与边界、风格与完成标准；不再要求九段，正文一般约 800–1600 个中文字（字数非硬指标、不要用工具逐字统计）；正文直接从核心判断起、不重复 title 写成 H1、不抄 Skill 全文、不写“以下是任务书”；修订只改相关部分并重新保存；核心判断与结构成形后立刻保存，工具失败修正重试、不伪称已保存。
- **真实模型验证（会产生费用，仅验证任务书生成，不做执行）**：macOS / DSH Desktop 0.3.0-rc.2，provider `ark`，model `deepseek-v4-1-flash-261214`；Bot `大模型研究`、平台 `小红书图文`、clean seed（4 Bot / 6 seed Skill / 3 平台 / 0 creation）。想法约 150 字：工程团队接入 AI 编程但交付没有明显变快，判断瓶颈在需求拆解、验收标准、上下文传递，希望给明天能试的做法，不要工具评测或趋势盘点。真实窗口点「生成任务书」两次、两个新任务书会话；验证前备份原数据库到 `~/.dsh/creator-studio/studio.backup-v0.6.2-pre-prompt-20261218-115516.json`，验证后恢复原数据（7 Skill / 0 creation，SHA-256 `de0c2ddab8ddd14b...`）并暂装回 official v0.6.1。
  - **第 1 次（严格 700–1400 中文字版本）**：模型写出完整草稿（约 1,964 字符 / 1,461 中文字），又用 `run_code` 统计字数、试图压到 1,400 内；随后一轮只产生思考，turn 以 `completed` 结束，**没有调用保存工具，也没有回复**，6 分钟后 `studio.json` 仍是 `brief: null`。在真实窗口补发一条「请现在用 creator_studio_brief_save 保存当前版本」后 **12 秒**内保存成功：标题 `AI 写得更快，交付为何没快`，1,912 字符 / 1,404 中文字 / 4 个 H2 / 无 H1 / 无“以下是任务书”套话；停在待确认，`executionSessionId` 为空。**据此调整**：把字数改为软目标并明确「不要用工具逐字统计、不要为凑 / 压字数反复润色」，同时要求核心判断与结构成形后立刻保存，不把时间耗在反复统计上。
  - **第 2 次（调整后的最终 prompt）**：同一想法、新建会话；约 **2 分 23 秒**后一次保存成功（真实 CUA 轮询在 143.6 s 读到 brief；UI 显示 1 轮 2 步、用量 108K tok）。回到雕龙阁真实窗口读到「待确认 1」与任务书标题 `AI 写快了，交付为何没快`，`executionSessionId` 为空。正文 2,206 字符 / 1,750 中文字 / 7 个 H2 / 无 H1。未点「开始创作」。
  - **人工对照**：2026-12-17 22:50 的旧 prompt 真实样本为 7,295 字符 / 5,511 中文字 / 1 个 H1 + 9 个 H2（共 15 个标题、10 节），结构逐条对应九项清单；最终版第 2 次正文 2,206 字符，篇幅约少 70%，标题更像可发布的选题，开头直接给核心判断和“时间账 / 三处卡点”框架，并把「一页开工单」、小红书固定交付物、事实边界、最小验证与完成标准写到执行者可照做的程度，未编造统计或案例，将示意案例明确标注。第 1 次保存的版本更短（1,912 字符 / 4 H2）。
  - **残留与未验证**：第 2 次 1,750 中文字略超建议的 800–1600、7 个 H2 仍偏多；属于 soft target，未继续硬卡。第 1 次未保存的失败真实发生并已通过放宽字数与“立刻保存”修正，第 2 次一次保存成功不代表所有模型 / 输入必然一次成功。只验证了「任务书生成 → 保存 → 待确认卡」；未执行「开始创作」、真实执行 / A/B / 真实 Skill 作者化，也未验证长附件、多平台或空想法分支。没有精确费用账单，模型调用会产生费用。
- **证据**：`/tmp/cs-v062-real-brief-1.json`（第 1 次保存结果）、`/tmp/cs-v062-real-brief-2.json`（第 2 次保存结果）、`/tmp/cs-v062-pending-brief.webp`（真实窗口待确认卡）。不把这些加入 `docs/screenshots`：UI 未改，17 张 v0.6.1 视觉基线与 `v06-manifest.json` 原样保留；`test/design-contract.test.ts` 已显式区分 package / DESIGN 0.6.2 与视觉 manifest 0.6.1。
- **最终安装**：PR 合并后打 tag、打包并从 official tag 安装，真实窗口冒烟结果记入 PR 证据评论；不在本文件预写。

### v0.6.1 组件固化（2026-12-18 09:06 实测，历史）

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
| `test/studio.test.ts` | v8 seed、损坏结构 / 旧 v6 状态拒载、v7→v8 迁移（旧全局模型复制到每个 Bot / 旧无模型为 null / 损坏旧格式拒绝）、`role.save` 的模型与推理等级校验 / 清理 / 保存、`model.catalog` reasoning、任务书 / 执行按当前 Bot route、不同 Bot 模型互不影响、Bot `model:null` 不传 route、Skill 作者化 / A/B 不传模型；原 Bot / 平台 / Skill 生命周期、两段式 creation、`brief.submit` 与持久化 |
| `test/agent-session.test.ts` | 原生 bridge：preset resolve / mount / systemPrompt.section / followup / whenIdle；launchBrief / launchExecution / launchSkillAuthoring 长驻会话；`reasoningEffort`、缺省 route 省略 `agentOptions`、maxTokens 单独传、任务书 reasoning、Skill 作者化不传 route；`run` A/B + judge；附件准入成功 / 拒绝 / 服务缺失；错误映射、事件解析、usage；v0.7.0 原生挂载 prompt / cwd 文件（不写 draft）/ inspect 缺失或模块不全 / 挂载失败回退 |
| `test/session-prompt.test.ts` | v0.8.0：任务书 prompt 的自包含 Markdown 说明 / 四个生成 Skill 只点名规则；执行短 prompt 只给 `briefFile`、完整阅读直接执行、Skill 加载提示与完成工具；挂载失败回退 `buildExecutionFallbackPrompt` 保留完整上下文。历史：附件、平台术语、Bot、stable、精炼任务书与原生 Skill 绑定断言 |
| `test/skill-mount.test.ts`（v0.7.0 新增） | stable 全目录写入 `cwd/.dsh/skills/<slug>/` 且不写 draft；缺失 stable / 空列表 / 非法越界路径 / 目标不可创建时返回 null 并清理部分挂载；`.git` 祖先改变 project root 时不挂载；`projectRootIsSessionCwd` 的 cwd 自身无 git / 有 git / 祖先后三种判定 |
| `test/agent-tools.test.ts` | v0.8.0：`creator_studio_execution_complete` 幂等标记完成 / 错误参数 / 非执行会话 / 归档拒绝；任务书 Markdown 保存与执行前重写；brief / execution 启动 Skills 含四个内置。历史：brief / skill 工具 schema、execute、错误与 render |
| `test/generation-skills.test.ts`（v0.8.0 新增） | 四个内置生成 Skill 的 frontmatter / slug / API 引用 / DSH 工具名 / 模型前缀 / 无独立脚本与旧密钥名；seed 10 个 Skill；已有 v7 数据加载补齐并持久化、幂等；slug 冲突保留用户 Skill |
| `test/media-tools.test.ts`（v0.8.0 新增） | 四个 DSH 原生媒体工具注册 / schema / render / 参数校验；图像、音频、视频、3D 的 mock 传输、模型目录、credentials、cwd、产物路径与 manifest、超时 / 失败 / 畸形响应 / 密钥脱敏；默认 sleeper、wait abort 等边界 |
| `test/skill-compare.test.ts` | A/B 不传 provider / model / reasoning 走 DSH 默认；版本解析、默认 stable / draft、同版本拒绝、无 judge、judge winner / 分数 / 理由 / usage、非法 judge 输出、空结果 / 中断 / 失败 |
| `test/skill-folder.test.ts` | Agent Skills 文件夹校验：slug / 路径 / 文件数 / 字符上限、YAML frontmatter 白名单与字段约束、name=slug、metadata / allowed-tools、CRLF 与排序比较、`prepareUploadedSkillFolder` 上传规范化与错误、围栏渲染；6 个 seed 全部合规 |
| `test/server.test.ts` / `host-plugin.test.ts` | GET snapshot、POST action、405 / 400 / 413 / 404 / 错误码映射、默认与注入 `maxBodyBytes`（30 MiB / 测试 4096 超限）、无旧路由；Host 注册、7 个全局工具注册、attachments 桥注入、`inject`、API path 配置、路由 |
| `test/llm.test.ts` / `execution.test.ts` / `api-client.test.ts` | DSH 模型目录适配、provider / model 规范化、reasoning efforts / defaultEffort / description、failures / default；Agent preset 目录 / broken / 不可用；Bot execution 默认值；真实 API 客户端 |
| `test/client-*.test.tsx` / `client-bootstrap.test.ts` / `format.test.ts` | 四个入口渲染 / 状态 / 操作 / 弹窗 / 错误 toast；创作页的待确认 vs 新创作互斥切换（默认审阅、无 composer、切回保留输入、可见标签）与草稿 / 附件 / 生命周期 / 复用 / 删除确认、Bot 跟随默认仍可生成 / 执行；Skill 上传弹窗（ZIP、文件夹、拒绝、错误、空 / 非空库）与 DSH 默认模型文案；Bot 模型摘要、新建 / 编辑模型与推理等级、切换重置、目录不可用保留当前配置、清空跟随默认、Skill picker；平台页（配置页已移除）；A/B 迟到响应；可访问名称 / aria-pressed / Esc / focus；时间格式化；模块加载与注册 |
| `test/client-ui-kit.test.tsx`（v0.6.1 新增） | UI kit 的 Button 变体 / 尺寸 / loading / 图标槽、IconButton 无障碍名与 danger、Card 语义与 Chip、Notice / InlineError / InlineLoading / EmptyState / SectionHeader、Field / FieldGroup / TextInput / TextArea / Select / FileInput、SegmentedControl 三种变体与 ConfirmDialog 回调 |
| `test/ui-kit-contract.test.ts`（v0.6.1 新增） | 唯一 `createUiKit` 源与 `core` 展开；创作 / 管理页不出现手拼原子类与裸 `textarea` / `select`（仅允许 Skill 多选 checkbox），factory 不使用 `cs-btn` / `cs-spinner`；COMPONENTS / DESIGN / AGENTS / README 链接与检查清单存在 |
| `test/design-contract.test.ts` | DESIGN 章节 / token / `.cs-roleModel` 等运行时类与 `styles.ts` 一致；AGENTS / README / DESIGN 页面完成门禁、v0.9.0 版本与每 Bot 模型文案；`v06-manifest.json` 的 17 张 v0.6.1 视觉基线与 `v08-manifest.json` 的 1 张历史增补完整性与哈希；`v09-manifest.json` 的 6 张 v0.9.0 当前截图顺序、简单 PNG、人工复核与哈希校验；`docs/screenshots/` 的 PNG 集合等于三者并集、不残留未登记文件 |

`test/deterministic-model.ts` 的 `DeterministicAgentSessions` 实现同一 `AgentSessionBridge`：记录 `runCalls / briefLaunches / executionLaunches / authoringLaunches`（含可选 `provider / model / reasoningEffort` 与 attachments；缺省 route 不出现模型字段），返回确定性 sessionId；模型目录含 `TEST_REASONING_MODEL` 的 efforts / defaultEffort；`deterministicAttachments()` 记录 `images / files / admitted`；**不启动真实进程或网络**。`scripts/benchmark.ts` 只用这一确定性桥与临时目录。

## 4. 真实窗口验收摘要（v0.6.1 视觉基线，历史）

> v0.6.2 / v0.7.0 / v0.7.1 / v0.8.0 的真实模型与原生 Skill 验证已在第 2 节记录；本节保留 v0.6.1 的 17 张真实窗口截图与安装证据，仅作历史视觉基线。当前 v0.9.0 改了客户端并重拍 6 张 `v09-*`（见第 2 节与 `v09-manifest.json`）；下方 v0.6.1 记录中的五入口、数据 v7、配置 / TextModelModal 等均为当时状态，不是当前界面或当前数据模型。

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
- 真实调用失败先看 toast 的错误码与 DSH 会话日志；`MODEL_NOT_CONFIGURED` 已随 v0.9.0 全局模型设置一起移除。先检查 Bot 编辑弹窗里的模型服务 / 模型 / 推理等级是否仍有效（目录不可用时可清回「跟随 DSH 默认模型」）；`MODEL_UNAVAILABLE` 检查 Host 是否取得 DSH agents 服务，`ATTACHMENTS_UNAVAILABLE` 检查 DSH attachments 服务，`CORRUPT_STATE` 是 v6 及更早或损坏的 v8 状态，不在原文件上修复而是备份后重置。
- v0.9.0：任务书 / 执行会话使用的模型可在 DSH composer 的模型 pill 看到（如「当前 deepseek-v4-1-flash-261017，推理等级 Low」）；核对真实请求可解压会话日志 `session.v4.jsonl.zstd`，查看 `request/header.config` 的 `provider / model / reasoningEffort`。Bot 未配置模型时 Host 不传 `agentOptions`，实际默认由 DSH `agent-default-model` 决定，不在雕龙阁另存。修改 Bot 配置后启动新会话验证；旧会话不会回溯。若 Bot 卡片摘要和会话不一致，先确认是否选错 Bot 或用了改动前创建的会话。
- v0.9.0：真实安装 / 验收前先备份 v7 或 v8 `studio.json`；加载后应看到 `version:8`、无 `settings`、每个 Bot 有 `model`（旧全局有模型时继承同值；旧全局模型为空时 `null`）。不要直接覆盖原始备份；恢复时若写回备份文件，Host 内存不会重读，需重新启用插件或安装包后再看。v0.9.0 候选用 `remove_bundle` / `install_bundle` 或恢复备份后重新加载的真实步骤记录在 PR；不要把 `src/` 工作区当已安装插件版本。
- 真实系统文件选择器可用 Cmd+Shift+G 前往绝对路径，再 Return 选中、Return 打开；上传完成后回读 `~/.dsh/creator-studio/studio.json` 验证落盘。v0.6.1 的 ZIP 上传截图保留了成功 toast；若重新拍摄，务必在 toast 消失前复制原始截图。
- 真实任务书会话若只停在思考 / 草稿而没有调用 `creator_studio_brief_save`，`studio.json` 的 `creation.brief` 仍是 `null`；到同一条原生会话补一句“请现在用工具保存当前版本”即可继续，不要误以为插件没监听。v0.6.2 已放宽字数并加入“立刻保存”降低这种风险。
- v0.8.0：任务书保存后检查 `<root>/briefs/<creationId>.md` 与 `studio.json` 中 `brief.title/content`；执行会话若没有读取任务书路径，先确认 DSH `read` 工具能访问 studioRoot 绝对路径。媒体工具返回 `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING` 时在 DSH 的模型设置中配置对应 Ark 模型与凭据，不要向模型发密钥。真实图像生成已经在 2026-12-18 验证一次；视频 / 音频 / 3D 的真实 Ark 调用仍未执行。若图片下载瞬时失败，工具会返回 `MEDIA_DOWNLOAD_FAILED`，不要自动重复提交同一付费请求。
- DSH 原生会话 composer 对 CUA `setValue` 不总是生效：先点输入框再用 `app.paste(...)`，读 `value` 确认后再点「发送消息」。`studio.json` 由 Host 在工具调用成功后写盘，可独立用它确认 brief 是否真保存。
- v0.7.0 原生 Skill：确认 `<profile>/creator-studio/sessions/<sessionId>/.dsh/skills/<slug>/SKILL.md` 有 stable 文件且在 DSH session log 看到 `available_skills`；用 `agentPresets.inspectCompositions()` 的 `modules[].moduleName` 判断 preset 是否同时有 `@deepseek-ai/dsh-skill-filesystem` 与 `@deepseek-ai/dsh-tool-skill`。如果没有原生 heading 但仍有 stable 全文，就是走了兼容回退；不要把它误判为挂载成功。
- v0.7.0 没有使用回执：真实会话的 `tool/ptc-dispatch-start` 里 `skill` 调用是查证据的入口；不要要求模型额外输出「已使用 Skill」回执或加阻断门禁。
- 直接 `cp` fixture 到 `~/.dsh/creator-studio/studio.json` 后点 UI 刷新不会重读：Host `StudioEngine` 在插件启用时载入内存；需 `remove_bundle` → 写数据 → `install_bundle` 重新启用。
- `docs/screenshots/v06-manifest.json` 的哈希只用于防替换；截图内容归属必须逐张 `read_image` 核对并写 `contentReview`。只查尺寸、字节数、PNG 头或哈希会重演 v0.5.0 的误拍漏检。
- 不把 `coverage/`、`.releases/`、真实数据目录或密钥提交进仓库；`pnpm verify` 只生成 `coverage/`（ignored）。

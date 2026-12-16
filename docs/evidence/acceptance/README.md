# Creator Studio 整站真实验收（2026-12-17）

这不是接口探针、jsdom 或 static mock。以下旅程在**真实 DSH Desktop 窗口**中，从「自媒体工作台」入口用真实鼠标/键盘等价的窗口定向操作完成；每个状态变化同时核对真实 profile 的 `~/.dsh/creator-studio/studio.json`（本机路径，**不提交**）和下载后的磁盘文件。原始窗口截图含 DSH 侧栏私人会话名，因此只提交裁掉侧栏后的 2223×1557 PNG。

> **后续更新（2026-12-17 02:29 CST）**：本目录保留的是上一轮 **JSON-only 导出** 的真实旅程与 `acceptance-exported.png` 历史证据。由于 JSON 数据包不是可直接复制发布的稿件，当前产品已改为「渠道 TXT 发布稿 + 发布清单」为主、JSON 为折叠的版本校验记录；真实 v2 导出与逐字节下载核对见 [发布稿导出证据](../publish-export/README.md) 与 [当前 UI 验收](../../UI-ACCEPTANCE.md)。本目录的 `export_0033e7315bd0.json`（v1，无 `publishFiles`）仍在真实 profile 中作为旧记录保留，并被新 UI 明确标为旧版 JSON 导出。

- 环境：DSH Desktop `0.3.0-rc.2`，macOS arm64，1512×874 points，固定浅色，简体中文。
- 插件：`include:creator-studio` 经 `plugin_manager` 应用；修复两处缺陷后重新 `pnpm build` 并再次 `application: applied`，随后在真实窗口重载复验。
- 验收时间：2026-12-17 01:42–02:01 CST（UTC 2026-12-16 17:42–18:01）；本地模板与规则负向验证延续到约 02:00 CST。
- 真实 profile 在验收前备份至 `/tmp/cs-acceptance-backup-20261217-014149`（不提交）；验收写入保留在真实 profile，便于打开工作台复核：新增 `把复杂工作做简单`、`本地模板验收：内容闭环清单`，并保留 Skill v2 / 工作流 v3 / 岗位 v5 / Seedream r3 的版本历史（内容已恢复为原值）。

## 1. 真实 DSH 文本模型 → 双渠道内容闭环

1. 读取真实状态：`settings.generationEngine = "dsh"`，`settings.textModel = { provider: "ark", model: "deepseek-v4-1-flash-261214", label: "deepseek-v4-1-flash-261214" }`。活动记录 `选择 DSH 文本模型「deepseek-v4-1-flash-261214」` 的时间为 2026-12-16T17:30:45.211Z，由真实 UI 保存；本段旅程直接使用该配置。
2. 在「总览 → 新建选题」填写：标题「把复杂工作做简单」，内容简报「团队同时推进多个项目时，真正拖慢进度的往往不是工作量，而是不断切换上下文。每次切换都要重新进入状态，留下注意力残留。」，核心角度「减少同时打开的任务数量，用固定时段完成最重要的一件事，比堆更多工具更能提升产出。」选择小红书与 X，创建并生成。**CUA 观察约 15 秒**进入详情页，规则审稿 100/100（全部检查通过，0 issues），两篇渠道稿均非 stale。Host 记录 `generation.engine: dsh`、`provider: ark`、`model: deepseek-v4-1-flash-261214`，首次 usage 为 `1183 / 1832 / 3015`（input / output / total tokens）。活动记录为「已由『deepseek-v4-1-flash-261214』生成 2 篇渠道稿」，不是本地模板文本。
3. **编辑母稿**：追加「验收补充：先写下最重要的判断，再开始一天的工作。」并保存。持久化核对：`status = needs_changes`、`masterRevision = 2`、两篇 `stale = true`、评分 50（2 个硬问题）。截图 `acceptance-stale-master.png` 的「待修改」、两个渠道 tab 的「需更新」与定位过期渠道与文件一致。此时界面没有可用的「确认通过」，说明过期硬问题确实阻塞人工闸门。
4. **只重新生成当前渠道**：点小红书 tab 的「重新生成」，CUA 观察约 12 秒；仅小红书 `stale` 变为 false，X 仍为 true，状态仍 `needs_changes`、评分 75（1 个硬问题）。usage `1610 / 2241 / 3851`。截图 `acceptance-one-channel-regenerated.png`。
5. 切到 X tab（显示「需更新」）再点「重新生成」，CUA 观察约 13 秒；X `stale` 变为 false，状态回到 `in_review`，0 issues，100/100。usage `1600 / 2373 / 3973`。截图 `acceptance-review-restored.png`，最终导出包里的 `generation.usage` 是这一笔。
6. **人工确认**：点「确认通过」，填写备注「整站真实验收：核对母稿与小红书、X 两篇渠道稿后确认。」并确认。approval 记录 `{ by: "本地创作者", at: "2026-12-16T17:45:07.152Z", note: ... }`。截图 `acceptance-approved.png`。
7. **导出 → 真实下载 → 磁盘校验**：点「导出 JSON 内容包」，状态变为 `exported`，记录 `exportId = export_0033e7315bd0`。点击真实 `AXLink "下载 JSON 内容包"`，macOS 保存面板保存到 `~/Downloads/export_0033e7315bd0.json`，再逐字节复制为 [export_0033e7315bd0.json](export_0033e7315bd0.json)。
   - 13,322 bytes，文件 SHA-256 `1672594fb565e624d9d28b00603e35fcd349eb65502e02d9c2493e067f989fec`，与 UI 所示前缀 / Host `exports` 记录一致。
   - `format = dsh-creator-studio.export`，`formatVersion = 1`，`generator = dsh-llm`；顶层包含 `project / channels / approval / review / workflow / generation / contentHash`。
   - 从下载 JSON 中删掉 `contentHash` 与 `generator` 后，对剩余对象做 `sha256(JSON.stringify(...))` 得到 `f97ccf8a5c96a445251243942afec9996ed0afa7825921f2753f83eade8a9357`，与导出内 `contentHash` 完全一致。
   - 导出包最终渠道稿：小红书标题「多项目并行时，先关掉多余的窗口」正文 464 字、4 个标签、非 stale；X 标题「拖慢团队进度的往往不是工作量，而是上下文切换」正文 266 字、2 个标签、非 stale；母稿版本 2、正文 750 字、1 个来源卡。这些值可由包内 JSON 重新计算复核。

使用的真实窗口截图：`acceptance-dsh-generated.png`、`acceptance-stale-master.png`、`acceptance-one-channel-regenerated.png`、`acceptance-review-restored.png`、`acceptance-approved.png`、`acceptance-exported.png`（均在 [docs/screenshots/](../../screenshots/)）。

### 关键校验命令（已执行）

```bash
shasum -a 256 docs/evidence/acceptance/export_0033e7315bd0.json
node -e 'const fs=require("fs"),c=require("crypto"),e=JSON.parse(fs.readFileSync("docs/evidence/acceptance/export_0033e7315bd0.json","utf8"));const {contentHash,generator,...rest}=e;console.log(c.createHash("sha256").update(JSON.stringify(rest)).digest("hex")===contentHash)'
```

两项结果分别是 `1672594f…f989fec` 与 `true`。耗时是单次本机观察样本，不是均值、SLA 或成本估算；usage 是 DSH / 方舟返回的 token 快照，不代表账单金额。

## 2. 本地模板与确定性规则负向路径

- 在「模型与渠道」点「使用本地模板」，确认 `settings.generationEngine = "local"`；截图 `acceptance-local-engine.png`。新建「本地模板验收：内容闭环清单」（小红书单渠道），约 0.1 秒生成（活动时间 17:57:40.179Z → .211Z）；状态 `in_review`、评分 100、0 issues、`generation.engine = local`，截图 `acceptance-local-project.png`。
- 点「退回修改」→ 状态 `needs_changes`、0 issues、approval 为 null；再点「重新审稿」→ `in_review`、100 分。真实 UI 确认了人工退回与重新审稿可用。
- 点渠道稿「编辑」，把标题改为 21 个字符（小红书规则上限 20 字）并保存 → 状态 `needs_changes`、评分 75、硬问题 `title_too_long`，界面显示「待修改 / 1 个硬问题 / 标题超过 20 字」。重新编辑恢复原标题 → 自动回到 `in_review`、100 分、0 issues。
- 最后在「模型与渠道」点「使用此模型」切回 DSH，确认 `settings.generationEngine = "dsh"` 且 `settings.textModel` 仍为 `ark / deepseek-v4-1-flash-261214`（当前 `capabilities.png` 顶栏显示 DSH 模型，引擎卡显示 `deepseek-v4-1-flash-261214 · ark` 为当前）。

## 3. 管理能力：Skill、创作流、岗位、媒体模型

| 对象 | 真实 UI 操作 | 核对的持久化结果 | 截图 |
| --- | --- | --- | --- |
| Skill「母稿结构」`skill-editorial-angle` | 在草稿正文追加「验收补充：发布前确认改动只进入草稿，不覆盖 stable。」→ 保存草稿 → 发布 stable → 回滚上一版 | 保存草稿后 `stableVersion 1 / stableHistory [1] / versions [1]`，草稿已变；发布后 `stableVersion 2 / stableHistory [1,2] / versions [1,2]`；回滚后 `stableVersion 1 / stableHistory [1] / versions [1,2]` 且草稿恢复为 v1 原文，界面「当前 stable」回到 v1 | `acceptance-skill-draft.png` / `acceptance-skill-published.png` / `acceptance-skill-rolledback.png` |
| 创作流「一篇母稿 · 多渠道」`flow-multichannel` | 改流程名称为「一篇母稿 · 多渠道（验收）」→ 保存流程 → 改回原名 → 保存流程 | revision 1 → 2 → 3；最终 name 为原名；六阶段与顺序未动 | `acceptance-workflow-saved.png`（保存后 v2） |
| 岗位「调研编辑」`role-researcher` | 打开第一张编辑弹窗，给「岗位工具」追加「验收工具」→ 保存岗位 → 重新打开，恢复原工具列表 → 保存岗位 | revision 3 → 4 → 5；最终 tools `[项目简报, 来源卡, 待核实清单]` | `acceptance-role-saved.png` |
| 媒体模型档案「Seedream 5.5」`model-image-seedream` | 点卡片「编辑」，模型名称改为「Seedream 5.5（验收）」→ 保存 → 再次编辑恢复「Seedream 5.5」→ 保存 | revision 1 → 2 → 3；最终名称恢复，模型标识 / 服务 / 端点 / 凭据引用未改（只改名称，避免动到真实调用配置） | `acceptance-local-engine.png` 可见 Seedream r3 |
| 生成引擎 | DSH → 使用本地模板 → 生成上面的本地项目 → 使用此模型 | 最终 `generationEngine: dsh`，`textModel` 未变 | `acceptance-local-engine.png` / `acceptance-local-project.png` |

说明：回滚后 `versions` 仍保留 v2 是产品设计（历史不删除）；回滚只改变 stable 指针与草稿。管理操作最终恢复了对象的内容/名称，但 revision 历史与活动记录保留，这是真实 profile 验收后的预期状态。

## 4. 本轮真实发现并修复的两个缺陷

### 4.1 导出后的下载按钮黑底黑字

- **现象**：导出成功后，`AXLink "下载 JSON 内容包"` 在真实窗口渲染为纯黑胶囊，文字与背景同色完全不可见；功能仍可点击、下载成功。
- **根因**：`.cs-shell a { color: inherit }` 的特异性 (0,1,1) 高于 `.cs-btn--primary { color: var(--cs-ink-bone) }`，`a.cs-btn.cs-btn--primary` 继承了深色文字。
- **修复**：`src/client/styles.ts` 将规则改为 `.cs-shell a:not(.cs-btn)`；新增设计契约回归用例 `keeps anchor buttons outside the shell’s inherited link color rule`。`pnpm typecheck`、相关测试、`pnpm build` 通过，重新加载插件后导出的详情页截图 `acceptance-exported.png` 中下载文字清晰可见。
- **证据**：修复前截图仅留在本机临时区（`accept-exported.webp`），不提交；修复后的真实截图即 `acceptance-exported.png`。

### 4.2 切换页面后保留旧滚动位置

- **现象**：在长内容详情向下滚动后点侧栏「模型与渠道」/「总览」，新页面仍停在旧 scrollTop，页头与首屏控件被截在上方。这是本轮复验中实际遇到的导航缺陷。
- **根因**：主区 `.cs-scroll` 跨视图复用，没有在 `view` / `projectId` 变化时复位内部滚动位置。
- **修复**：`src/client/factory.tsx` 为 `.cs-scroll` 加 ref，并在 `[view, projectId]` 变化时把 `scrollTop = 0`；新增 `test/client-app.test.tsx` 用例 `resets workspace scroll when navigating to another screen or project`（总览 → 内容库 → 项目详情 → 返回内容库）。真实窗口复验：把导出详情滚到正文后点「模型与渠道」，页头、DSH 当前引擎卡和 Seedream / Seedance / Seed Audio / Seed3D 从顶部可见，即当前 `capabilities.png`（覆盖旧图）。

两处修复均在最后一次 `pnpm verify` 之前重新构建并加载。

## 5. 范围与未覆盖

**已验证**：桌面浅色 DSH 窗口下的真实 DSH 文本模型首次生成 / 母稿编辑 / 逐渠道重生成 / 规则审稿阻塞 / 人工确认 / 导出 / 真实下载 / 内容哈希核对；本地模板创建与退回修改、重审稿；渠道标题硬规则；Skill 草稿、发布与回滚；创作流、岗位、媒体模型的真实编辑与 revision；DSH ↔ 本地引擎切换；真实窗口中的两处缺陷修复复验。上一轮另有四类真实媒体生成证据，见 [media/README.md](../media/README.md)；本轮未重新发起付费媒体调用。

**未覆盖 / 不能据此声称**：DSH 模型调用的失败 / 超时 / 空输出 / 非法 JSON / 不同模型或供应商；任意模型参数、温度或成本账单；并发生成或跨机器性能 SLA；新建 / 删除 Skill、岗位、流程、模型；真实窗口里的 Skill 本地预览运行结果、所有错误 toast；窄屏 / 移动端、深色（本版固定浅色）、英文 UI、VoiceOver 与纯键盘人工遍历；DSH 0.3.0-rc.2 之外版本。规则审稿只做确定性约束，不代表事实核验或模型质量评分。

## 6. 可复现证据清单

- 完整脱敏摘要：[manifest.json](manifest.json)；真实下载内容包：[export_0033e7315bd0.json](export_0033e7315bd0.json)。
- 真实窗口截图（2223×1557，已裁掉 DSH 侧栏）：[docs/screenshots/](../../screenshots/) 下的 `acceptance-*.png`（13 张）及本轮重截的 `overview.png`、`content.png`、`capabilities.png`。
- 逐图说明与判定：[docs/UI-ACCEPTANCE.md](../../UI-ACCEPTANCE.md)。

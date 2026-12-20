# 雕龙阁 · 页面验收记录（v0.10.0）

环境：DSH Desktop `0.3.0-rc.4` / macOS / 浅色 / 简体中文 / 1512×874 点窗口；原始 CUA 截图 2693×1557，裁掉左侧 DSH 外部侧栏 `(486,0,2693,1557)` 后保存为 2207×1557 PNG；真实 DSH 窗口候选包安装于 2026-12-20 22:43（tarball SHA-256 `4d3da3945c406c2e50fe8398193154d264135833bc400253a3a9d7971f5c534c`）。页面验收入口、截图契约与设计规范见 [DESIGN.md](../DESIGN.md)；自动化与真实会话细节见 [TESTING.md](TESTING.md)。

## 总体结论

**主 Bot 页 v0.10.0 架构迁移：通过（有条件）。** 候选包真实窗口的三种主 Bot 页面状态（空态、待确认卡、确认后执行中）均已重新拍摄并人工核对；长期记忆区只显示 MemOS 官方插件说明与 Viewer 外链，旧的候选 / 置顶 / 暂停 / 编辑 / 导入导出 UI 已消失。真实任务书→确认卡→执行启动链路通过；执行启动后真实会话继续运行，完成工具结果与真实会话记录见「复验记录」及 [TESTING.md](TESTING.md) 2.3。

**其他页面：有条件通过（沿用 v0.9 视觉基线，未在本轮重新逐页截图）。** 创作 / Bot / Skill / 平台页面本轮只做了自动化与真实主 Bot 页面回归；候选包未改变其布局 / tokens。它们的 v0.9.0 真实窗口截图保留为历史基线，不能冒充 v0.10.0 重拍证据。当前主题、颜色、控件几何与 v0.9 一致；Radix Dialog / AlertDialog / Switch 的变更由 jsdom 契约与构建验证覆盖，**真实窗口逐个打开弹窗 / Switch 尚未重验**。

## 当前 v0.10.0 截图证据

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v010-main-empty.png](screenshots/v010-main-empty.png) | 主 Bot · 空态（全新 seed，无会话 / 卡片 / 任务） | 真实候选包首次打开 / seed 后的主 Bot 页；顶部主 Bot 会话卡、空待确认、空任务、长期记忆说明与打开 MemOS Viewer 链接。确认旧记忆管理按钮不存在；暖纸、墨绿主按钮、衬线标题与 v0.9 基线一致。 |
| [screenshots/v010-main-approval.png](screenshots/v010-main-approval.png) | 主 Bot · 真实任务书已保存后的待确认卡 | 真实模型任务书《上下文工程：常驻少而硬，按需多而准》（大模型研究 / 小红书图文）生成的待确认卡，含拒绝与墨绿「确认执行」；任务区显示待确认任务与打开工作会话；长期记忆区只有 MemOS 说明、Viewer 地址与链接，旧管理卡片不存在。 |
| [screenshots/v010-main-executing.png](screenshots/v010-main-executing.png) | 主 Bot · 用户点击确认后、执行进行中 | 顶部提示「已确认，Host 已按确认内容触发下一步。」；旧待确认卡消失，待确认区为空态；任务区新增执行任务（进行中）与原任务书任务，显示「执行会话已启动。」；0 项待确认 / 1 项进行中。 |

三张图均来自真实 DSH Desktop 窗口与本次候选包（非 jsdom / 非旧版截图），窗口左侧 DSH 外部侧栏已裁掉；manifest 记录页面 / 状态 / 复核说明 / SHA-256。**主 Bot 页完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录**，三张当前证据与下面的判定共同满足；旧 `v010-main-memory.png` / `v010-main-skill-complete.png` 已随自研记忆管理 UI 一起删除，不再引用。

### 逐页判定（当前架构）

- **主 Bot**：**通过（有条件）**。空态、真实待确认、确认后执行启动三态在真实窗口正确；hover / 禁用 / 错误态在 jsdom 测试中，未用真实窗口逐一打开。模型弹窗 / 继续对话入口在截图中可见；本轮没有在真实窗口改主 Bot 模型。
- **创作**：**有条件通过（沿用历史基线）**。数据窗口与页面代码只随 SQLite / Zod 迁移做无视觉变化改造；本轮未重拍。参见 `screenshots/v09-create.png`。
- **Bot**：**有条件通过（沿用历史基线）**。模型 / 推理等级与 Bot 卡片视觉未变；本轮未重开真实 Bot 编辑弹窗，参见 `screenshots/v09-roles.png`、`screenshots/v09-role-editor.png`。
- **Skill**：**有条件通过（沿用历史基线）**。Skill A/B 弹窗中的 Switch 已换 Radix 但真实窗口未重新打开；jsdom 契约覆盖 focus / role / aria-checked。参见 `screenshots/v09-skills.png`、`screenshots/v09-skill-compare.png`。
- **平台**：**有条件通过（沿用历史基线）**。参见 `screenshots/v09-platforms.png`。
- **设计系统**：暖纸 `#edece4` 画布、墨绿 `#294a39`、衬线标题、220px 暖炭侧栏、10px 控件圆角与浅纸卡片保持一致；未新增全局 token；Radix portal 留在 `.cs-shell` 内，截图中弹窗 / 主页面板未出现样式逃逸（空态、待确认、执行中三张）。

## 证据归档 / 数据来源声明

- 真实候选包：`.releases/_tmp/v010-arch-candidate/wujiaming88-dsh-creator-studio-0.10.0.tgz`（SHA-256 `4d3da394…`），在真实 DSH 窗口中安装并重载；`studio.db` 首次打开创建，seed 4 Bot / 10 Skill / 3 平台，旧 `studio.json` / `memory.json` 未参与。
- 截图前已归档旧 JSON、旧备份、旧 `briefs/`、旧 `sessions/` 到 `/tmp/cs-v010-legacy-archive-20261220-2245`；当前截图中的主 Bot 会话与任务来自 2026-12-20 22:45–22:57 的真实模型运行，未修改 Bot 模型配置（DSH 默认 `ark / deepseek-v4-1-flash-261214 / Max`）。
- 当前 manifest：`docs/screenshots/v010-manifest.json`；历史视觉基线保留：v0.6.1 17 张、v0.8 1 张、v0.9 6 张，分别由 `v06-manifest.json` / `v08-manifest.json` / `v09-manifest.json` 记录。旧截图中的「配置」页、旧导航或自研记忆管理不代表当前界面。
- 本轮真实模型调用与 MemOS 记录见 [TESTING.md](TESTING.md)。DSH 会话 / 附件 / 媒体产物不在本仓库或 Studio DB 中。

## 历史视觉基线（仅用于未改动页面参考，不代表 v0.10 当前截图）

- v0.6.1：`screenshots/v06-create.png`、`screenshots/v06-create-attachments.png`、`screenshots/v06-create-records.png`、`screenshots/v06-archived-records.png`、`screenshots/v06-brief-review.png`、`screenshots/v06-execution-started.png`、`screenshots/v06-roles.png`、`screenshots/v06-role-editor.png`、`screenshots/v06-skills.png`、`screenshots/v06-skill-reference.png`、`screenshots/v06-skill-upload.png`、`screenshots/v06-skill-uploaded.png`、`screenshots/v06-skill-compare.png`、`screenshots/v06-platforms.png`、`screenshots/v06-config.png`、`screenshots/v06-model-modal.png`、`screenshots/v06-platform-editor.png`
- v0.8：`screenshots/v08-skills.png`
- v0.9：`screenshots/v09-create.png`、`screenshots/v09-roles.png`、`screenshots/v09-role-editor.png`、`screenshots/v09-platforms.png`、`screenshots/v09-skills.png`、`screenshots/v09-skill-compare.png`

## 待改进

- 真实窗口尚未重拍 v0.9 的四个管理页面与各类 Radix 弹窗 / Switch 状态；下一轮全页面验收需补拍并更新 manifest（当前只在自动化 / jsdom 覆盖）。这是证据范围限制，不是已知功能缺陷。
- 长期记忆区目前只验证了 MemOS Viewer 200 与自动采集；Viewer 页面本身的视觉不属于雕龙阁页面（未截图），且 MemOS 尚未形成 L2 policy / world model，实际召回命中未观测。
- 主 Bot 在执行启动后页面显示「进行中」是真实状态；长任务可能持续数分钟。没有证据表明存在页面错误或 console 错误，但未用 DevTools 做 console 审计。

## 尚未验证

- 新架构下真实窗口：Skill 新建 / 迭代 / A/B / 发布与发布确认卡、Skill 回滚、附件上传、模型弹窗、真实 Rollback / 拒绝路径、插件重载后的 interrupted 恢复。这些由自动化 / deterministic bridge 覆盖，旧原型真实证据不作数。
- MemOS 长期记忆的形成（policies / world models）与真实召回命中；Viewer 之外的管理操作不在雕龙阁范围。
- 四媒体工具本轮未真实付费调用；媒体生成质量 / 真实延迟未重新验证。
- 深色模式、窄屏 / 手机、英文 UI、其他模型 / 提供商、aria 实际屏幕阅读器测试；固定浅色与简体中文是当前范围。
- CI workflow 仅在本地按同样命令验证，尚未观察到远端 GitHub Actions 实际运行（推送 feature 分支后以运行结果为准）。

## 复验记录

- 2026-12-20 22:43：构建并打包 **v0.10.0 架构候选包** `4d3da394…`，`plugin_manager install_bundle` 返回 applied；刷新真实 DSH 窗口后主 Bot 页首次打开，`studio.db` 新建并 seed（4 Bot / 10 Skill / 3 平台）。
- 22:45–22:57：真实主 Bot 会话启动（会话 `creator-studio-80c6…`）、用户请求派发上下文工程小红书图文 → 主 Bot 调用主控工具 → 工作会话保存任务书 → `approval_4742c1d7f00e` 待确认 → 用户点击确认 → 新执行 job / 会话启动。真实窗口截图 `v010-main-approval.png`（22:49 后）、`v010-main-executing.png`（22:57 后）。
- 23:13:19：因真实执行者长时间在字数 / 段落自检上微调，用户在真实执行会话里插话要求停止继续微调并只做最终自检；23:14:24 执行会话调用 `creator_studio_execution_complete`，`job_1ad16bcea58a` 变 completed、`creations.completed_at=2026-12-20T15:14:24.411Z`（完整证据见 [TESTING.md](TESTING.md) 2.3）。
- 23:14–23:15：真实验收 `studio.db*` 与任务书归档到 `/tmp/cs-v010-verification-evidence/`；删除测试 DB / briefs / sessions，经插件 disable→enable + 刷新重载后新库 seed 为 4 Bot / 10 Skill / 3 平台 / 0 creation / 0 job / 0 approval / 空 mainBot；打开主 Bot 页补拍 `v010-main-empty.png` 并核对 MemOS Viewer 标题 / 链接与旧 UI 不存在。**交付前 Studio DB 保持全新 seed 状态，不恢复旧 JSON。**

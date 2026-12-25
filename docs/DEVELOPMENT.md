# 开发、验证与发布流程

> 自 2026-12-17 起生效，适用于雕龙阁（英文名 Creator Studio）的所有后续改动。与 [AGENTS.md](../AGENTS.md)、[DESIGN.md](../DESIGN.md) 和 [docs/COMPONENTS.md](COMPONENTS.md) 的页面 / 组件完成门禁一起执行。

## 1. Feature 分支与 PR

- **不能直接推送远端 `main`。** `main` 只通过 PR 合入；不要本地 commit 后 `git push origin main`，不要强推 `main`。
- 从最新 `origin/main` 建短命分支，名称用 `feat/`、`fix/`、`docs/`、`chore/` 前缀：

```bash
git fetch origin --tags --prune
git switch main
git pull --ff-only
git switch -c feat/<topic> origin/main
git branch --unset-upstream
```

- 在 feature 分支提交、推送**该分支**，然后开 PR 到 `main`。PR 正文必须写清：
  - 改动范围与不包含的范围；
  - 跑过的自动化命令与结果（例如 `pnpm verify` 数字）；
  - 按第 3 节执行的真实窗口回归 / 冒烟结果；未执行或未覆盖的项要如实写；
  - 本次版本号与合并后应打的 tag。
- 合入只能通过 PR。合入后在本地同步 `main`，再按第 2 节打 tag；不把本地 `main` 直接推上去。
- 合并后若真实冒烟失败：不在 `main` 上直接改，不移动已发布 tag。从最新 `main` 开 `fix/<topic>` 分支、走 PR、提升版本并打新 tag。

## 2. 版本与 tag

- `package.json` 的 `version` 是版本唯一来源。每个要合入的 feature 分支在合并前更新版本：文档 / 维护 / 修复默认 patch；向后兼容的新功能升 minor；破坏性变更升 major。
- 每次 PR 合入 `main` 后，在该次 `main` 的合并提交上创建并推送 **annotated tag** `v<package.json version>`。tag 必须指向 `origin/main` 的当前 HEAD，且 `package.json` 版本与 tag 一致。

```bash
git fetch origin --tags --prune
git switch main && git pull --ff-only
test "$(git rev-list -n 1 vX.Y.Z^{commit})" = "$(git rev-parse origin/main)"
git tag -a vX.Y.Z -m "雕龙阁 vX.Y.Z"
git push origin vX.Y.Z
```

- 已推送的 tag 视为不可变，不移动、不删除、不重打。坏版本通过新版本号和新 tag 修复。
- 历史基线：`v0.1.0` 指向 `90f24d3`（补建基线 tag）；`v0.1.1` 是流程首次落地版本号；`v0.4.0` 是 v6 数据 / 界面减法基线；`v0.5.0` 是创作全生命周期与 v7 数据基线；`v0.6.0` 是暖纸与墨绿 UX/UI 改版基线；`v0.6.1` 把控件固化为共享 UI kit（视觉与功能不变）；`v0.6.2` 优化任务书生成 prompt；`v0.7.0` 接入 DSH 原生 Skill 挂载与会话 prompt 切换；`v0.7.1` 补全真实执行 / 回退验证记录；`v0.8.0` 任务书 Markdown 落盘 / 短执行 prompt / 执行完成工具 / 四个内置生成 Skill 与 DSH 原生媒体工具（仍使用 **v7** 数据）；`v0.9.0` 每 Bot 模型 / 推理等级、移除全局配置（**v8** 数据，含 v7→v8 一次性升级）；`v0.9.1` 修复真实会话的默认模型解析（Bot `model:null` 与 Skill 创作 / 迭代 / A/B 启动时显式传 DSH `agentDefaultModel` 当前选择），界面、数据与 v0.9.0 截图不变；`v0.9.2` 修复插件详情元数据（`locale/*.json` 的 `meta.detail` 声明补齐 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 与 `docs/preview.svg`，新增 `test/plugin-detail.test.ts`），界面、数据与功能不变；`v0.10.0` 新增主 Bot 总控、SQLite + Drizzle 终态数据（不再使用旧 JSON）、Zod、Radix（Dialog / AlertDialog / Switch）、官方 MemOS 长期记忆入口与 Promptfoo 离线 golden；`v0.10.1` 是交互可靠性补丁：修复客户端误打包 React 导致 Radix 弹窗白屏，补充 API 超时 / 中止、串行动作队列、错误边界、弹窗忙碌锁、失败误关防护与会话打开防重入，界面视觉与数据不变；`v0.11.0` 把主 Bot 总控并入唯一「创作」入口（composer 主区 + 右侧创作工作台侧栏，全局四项导航，默认创作；待确认统一队列），无新增后端动作或数据结构，截图证据为 `docs/screenshots/v011-manifest.json`（1512×948 点窗口，裁剪 2105×1621）。 `v0.12.0` 把创作页收成唯一主 Bot 对话 composer：主区复用 DSH 原生会话订阅显示真实对话，底部唯一 composer 发送新的 `main.chat`；可选指定 Bot / 平台默认不选，附件随消息进入主 Bot 并由下一份任务书默认继承；移除主 Bot 总控卡与直接生成任务书第二入口。截图证据为 `docs/screenshots/v012-manifest.json`（1512×948 点窗口，裁剪 2105×1621）。`v0.12.1` 修复空态 UX：没有消息时不渲染大面积无功能 `.cs-mainChatLog`，只留一行紧凑欢迎提示；唯一 composer 加 `.cs-chatComposer--start`（rows=5 / min-height 132px）成为首屏主体，有历史后 log 才按内容自适应出现（max-height min(34vh,340px)）；新证据为 `docs/screenshots/v0121-manifest.json`。`v0.13.0` 按用户「会话 UX 大幅优化、充分利用页面、简洁实用」反馈改为全宽全高的会话工作区：删除常驻 292px 右侧 rail、PageHeading 说明句、顶部 Notice、欢迎文案与可见字段标签；主 Bot 回复用新的安全 `Markdown` 组件语义渲染，待确认 / 任务 / 创作记录 / 长期记忆收进顶栏「工作台」打开的右侧 Radix `Drawer`（460px，Esc / 遮罩 / 焦点归还），空态只把唯一 composer 在剩余高度居中；新证据为 `docs/screenshots/v013-manifest.json`，真实候选 `.releases/_tmp/v013-candidate1/wujiaming88-dsh-creator-studio-0.13.0.tgz`。`v0.13.1` 进一步打磨 composer：Enter 发送（Shift+Enter 换行、输入法组合态保护）、平台由多选下拉列表选择（保留多选、移除平台胶囊）、粘贴剪贴板图片 / 文件复用同一上传链路；新证据为 `docs/screenshots/v0131-manifest.json`。`v0.13.2` 把主 Bot 模型配置移入 composer 底部模型位（参考 DSH 原生：当前模型 / 推理等级 + chevron 向上就地菜单、模型服务分组 / 模型 / 推理等级下钻、即时保存、Esc / 外点 / 键盘导航、失败重试与保存锁），支持首条消息前预选模型（`mainBot.sessionId: ''` 占位，首次启动沿用），顶栏「模型」按钮与创作页 `MainModelModal` 入口移除；新证据为 `docs/screenshots/v0132-manifest.json`。`v0.13.3` 给每条主对话消息加可见角色头（主 Bot sparkle 头像 / 你），助手回复改为独立浅纸卡；composer 移除固定 Bot / 平台选择器，由主 Bot 缺关键选择时调用 DSH 原生 `ask_user_question`，雕龙阁主 slot 读取 `uiSession.pendingInteractions` 展示「主 Bot 想确认一下」Modal 并回传结构化答案，关闭 / 跳过提交空选择；新证据为 `docs/screenshots/v0133-manifest.json`，多任务方案见 `docs/MULTI-TASK.md`（讨论稿未实施）。`v0.13.4` 在主 Bot 对话末尾加入「任务与交付」卡片：任务书可只读预览（待确认可从预览进入确认），已完成任务的交付文件可直接预览图片 / Markdown / 文本并下载；执行完成工具新增可选 `deliverables` 相对路径清单（写在执行会话目录的 `.creator-studio/deliverables.json`，不写 Studio DB），无清单的历史任务从会话目录整理并标 `discovered`；同源 `/artifact` 仅服务已索引文件。新证据为 `docs/screenshots/v0134-manifest.json`，测试统计与未验证范围见 `docs/TESTING.md` / `docs/UI-ACCEPTANCE.md`。`v0.13.5` 修复内部会话污染原生 DSH 的问题：15 个 Host 工具仅在雕龙阁 own Agent scope 注册；全部内部首轮 / followup 以 `source.kind = creator-studio` 发送，MemOS 不再把内部提示当 direct-user 自动召回或采集；主 Bot prompt 改为按需检索官方只读 `memos_*`。无界面改动，沿用 v0.13.4 页面截图证据。命令中的 `X.Y.Z` 换成当次已发布版本号。
- **客户端 bundle 边界（v0.10.1）：** `scripts/build.mjs` 的客户端 esbuild 必须把 `react` / `react-dom` / `react/jsx-runtime` 设为 external；构建产物必须包进 `__ModuleLoader__.load({ id, factory(require) { ... } })` 并由宿主传来的 React 调用 `createPlugin(React)`。**不得把第二份 React 打包进 `dist/client.js`**（`grep -c "node_modules/.pnpm/react@" dist/client.js` 必须为 0）；否则 Radix Dialog / AlertDialog / Switch 首次渲染白屏。`test/client-bootstrap.test.ts` 直接执行 `dist/client.js`、用宿主模块表解析并打开 New Bot Dialog，是这一约束的硬门禁。扩展交互时同步 `test/client-resilience.test.tsx` 风格的成功 / 失败 / 超时 / 迟到 / 双击回归；每个动作必须有即时反馈并在完成或失败后复位 busy，弹窗在请求中不能通过 Esc / 遮罩 / 关闭按钮误关，失败不得误关确认框。
- **数据架构终态（v0.10.0）：不保留旧 JSON 兼容分支。** 业务状态使用 SQLite + Drizzle 的 `studio.db`（v0.18.0 为 7 表、`PRAGMA user_version=3`），仅新库 + seed；旧 `studio.json`（v8/v9 等）与 `memory.json` 不再读取、不迁移，旧校验 / 迁移代码已删除。验收或安装前可按需把旧文件归档到数据目录外（本次已归档到 `/tmp/cs-v010-legacy-archive-20261220-2245`）。长期记忆由官方 MemOS 本地插件自有 `~/.dsh/memos-plugin` 管理，不进 Studio DB。最终交付前清理真实验收产生的创作 / 任务 / 确认卡 / 任务书 / 会话与测试 `studio.db`，重新 seed 4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 空 mainBot / jobs / approvals；不得试图恢复旧 JSON。

## 3. 按改动范围做真实回归与冒烟

`pnpm verify`（typecheck → build → coverage + design contract → Promptfoo 离线 golden → bench）是代码改动的最低自动化要求，**不能代替真实窗口验证**。按范围追加：

| 改动范围 | feature 分支先做 | 合并 / 安装 main tag 后做 |
| --- | --- | --- |
| 纯文档 / 流程 | 相关文档链接与事实核对；涉及 DESIGN / 截图约定时 `pnpm design:check`；不改产品代码时注明「无产品行为变更」 | 真实 DSH 窗口打开雕龙阁确认插件加载、对应入口可打开；不发起付费模型调用 |
| Host / 领域 / API / 数据结构 | `pnpm verify`；针对改动的动作、校验、持久化补测试；可先在 feature 分支临时安装做窗口回归 | 在安装的 main tag 上走受影响动作 / 流程，刷新或重开确认结果与 SQLite `studio.db` 持久化；检查旧数据结构行为按约定 |
| Client / UI / 样式 / 文案 | `pnpm verify`；用临时 / 分支构建在真实窗口看受影响页面与状态；可见变化更新截图与 `docs/UI-ACCEPTANCE.md` | 在 main tag 上复核受影响页面、按钮 / 空态 / 错误态真实可用，检查没有新 console / 页面错误 |
| UI kit / 共享控件 | `pnpm verify`；补 `client-ui-kit.test.tsx` 变体 / 状态 / 可访问性；`ui-kit-contract.test.ts` 必须通过（页面不绕过 kit）；同步 `docs/COMPONENTS.md`、DESIGN 04.5、IMPLEMENTATION；真实窗口重看所有受影响页面并重拍截图 | 在 main tag 上复核受影响页面与共享控件，确认无样式回退或 console / 页面错误，更新 UI-ACCEPTANCE 与 manifest |
| 文本模型 / prompt / 原生会话 | `pnpm verify`（含 Promptfoo 离线 golden）+ deterministic bridge 覆盖失败与成功路径；确需真实调用时先确认费用与范围 | 真实调用仅在改动需要且用户授权费用时执行；记录 provider / model / 会话类型 / 结果 / usage，未执行就明确未验证 |
| Agent 工具 / Skill 作者化 | `pnpm verify` + 工具与引擎测试；可先用临时包在真实会话观察一次工具回写 | 确需真实调用时授权后执行；记录工具名、会话、保存结果与 usage，未执行就明确未验证 |
| 旧内容库 / 导出 / 旧媒体库 / 全局配置 | 不属于当前产品；改动中若出现旧 project / workflow / 素材库模型、配置 tab 或 UI 应删除 / 拒绝，不补兼容；v0.8.0 的生成能力走 DSH 原生媒体工具，产物在会话 `outputs/` | 真实窗口确认四个入口没有旧功能或全局模型设置暗示；不要恢复已移除的主线 |

- **真实窗口回归**指在真实 DSH Desktop 窗口操作真实安装的插件：进入「雕龙阁」，打开受影响页面，执行受影响操作；有持久化时刷新 / 重开确认；有 UI 变化时保留新截图与逐页判定（[docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)）。jsdom、单测、只看代码或旧截图都不算完成。
- **允许临时验证安装。** feature 开发 / 验证期间，可以把临时或分支构建（打包 tarball，不能是工作区 `link:`）安装到本机 DSH 做真实回归；它只用于验证，不是发布版本。PR 里要写明是分支 / 临时构建的验证结果。
- **最终安装必须恢复为 main tag。** 完成 feature 验证或合并后，按第 4 节安装最新 main tag；交付前核对本机安装来源 / 版本不是 feature 分支、临时 tarball 或工作区源码。未恢复就不算完成。
- 没有执行的付费调用、设备 / 屏幕 / 状态不能写成已通过；在 PR 与验收记录中列出「尚未验证」。

## 4. 本机从 main tag 打包安装

**日常与最终交付时，本机 DSH 安装的雕龙阁（Creator Studio）必须来自已发布的 `main` tag 的打包 tarball，不是工作区源码。** 不要保留 `link:/Users/.../dsh-creator-studio` 这种指向开发目录的安装；也不要在 feature 分支工作区修改后期待已安装插件跟着变。

1. 先合并 PR、推送 tag 并 `git fetch origin --tags --prune`，确认 `origin/main` 与目标 tag 指向同一提交。
2. 用脚本从 tag 的**干净临时 worktree**打包（不读取当前分支工作区）：

```bash
pnpm release:pack vX.Y.Z
# 输出例如：
# /Users/.../dsh-creator-studio/.releases/vX.Y.Z/wujiaming88-dsh-creator-studio-X.Y.Z.tgz
```

   `release:pack` 会校验：tag 是 annotated、指向 `refs/remotes/origin/main` 当前 HEAD、`package.json` 版本与 tag 一致、包内 `dist/` 存在。`.releases/` 被 git 忽略，不提交 tarball。

3. 通过 `plugin_manager` 的 `install_bundle` 安装该 tarball（不手改 profile 的 `package.json` / `cordis.patch.yml`）：

```text
plugin_manager action="install_bundle" target="file:/绝对路径/.releases/vX.Y.Z/wujiaming88-dsh-creator-studio-X.Y.Z.tgz"
```

   **从旧的 `link:` 安装迁移时**：实测直接 `install_bundle` 可能只改 package.json / lockfile，而 `node_modules` 仍残留指向开发仓库的 symlink。此时先执行 `plugin_manager action="remove_bundle" target="@wujiaming88/dsh-creator-studio"`（会短暂卸载插件，不删除 `~/.dsh/creator-studio` 中的本地数据），再执行上面的 `install_bundle`；不要用 shell 手动删 `node_modules` 或改 profile 文件。如这次迁移导致仓库工作区的 `node_modules` 被旧 link 清理，只需在仓库根执行 `pnpm install --frozen-lockfile` 恢复开发依赖。

4. 核对安装结果（`list_bundles` 的 source 只是声明，必须再看实际目录）：`plugin_manager list_bundles` 中 `@wujiaming88/dsh-creator-studio` 的 `source` 必须是 `file:/.../.releases/vX.Y.Z/...tgz`（不是 `link:`），`version` 为 `X.Y.Z`；profile 的 `node_modules/@wujiaming88/dsh-creator-studio` 必须是**真实目录**而不是指向开发仓库的 symlink，且目录内不含 `src/`（发布 tarball 只带 `dist/` 与文档等 files 白名单）。应用状态以 `application: applied` 与随后真实窗口验证为准。
5. 重新进入真实 DSH 窗口做第 3 节的 main tag 冒烟 / 回归，并把结果记录在 PR、交付回复或验收证据中。

### Feature 验证期临时安装

- 允许把 feature 分支构建打成 tarball 后用同样的 `install_bundle target="file:/...tgz"` 临时安装做真实窗口回归（不需要给分支打发布 tag；用 `.releases/_tmp/` 并在说明中标注提交 SHA / 分支）。
- 临时安装也必须来自打包 tarball，不把开发目录 `link:` 当临时安装。验证完成后，无论分支是否保留，都按上面步骤重新安装最新 main tag 并确认真实窗口正常；最终交付状态只能是 main tag。

## 5. 发布清单

- [ ] 从最新 `origin/main` 建 feature 分支，未直接推 `main`。
- [ ] `package.json` 版本已提升；PR 已写范围、验证证据、未覆盖项与目标 tag。
- [ ] `pnpm verify` 通过；按第 3 节完成自动化与真实窗口回归 / 冒烟。
- [ ] PR 已合入；本地 `main` 已同步，`v<version>` annotated tag 指向 `origin/main` HEAD 并已推送。
- [ ] 用 `pnpm release:pack <tag>` 从 tag 打包并通过 `plugin_manager` 安装；本机安装 `source` 为 `file:` tarball、版本等于 tag，不是源码 link。
- [ ] 在安装的 main tag 上完成真实窗口冒烟；最终交付的安装状态为最新 main tag。

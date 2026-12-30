# 雕龙阁 · 页面验收记录（v0.29.7）

> **v0.29.7（有条件通过 · 真实窗口截图待补）**：远端配置页去掉页头「刷新状态」「添加主机」两个文字按钮。刷新统一使用壳层顶栏刷新图标，成功刷新 Host 状态后递增 `remoteRefreshToken`，配置页静默重载 Bot 快照 / 模型配置 / 执行运行时目录并补齐模型数据刷新。手动添加入口在有已保存主机时位于左侧「主机」标题右侧的 `+` IconButton（`aria-label='添加主机'`、`title='手动添加主机'`，与计数 Badge 组成 `.cs-remotePaneHeadActions`）；无已保存主机时不渲染该按钮，仅保留右侧空卡 `EmptyState` 的「手动添加主机」主按钮，SSH 发现行保留逐条 `+`，避免重复入口。自动化由 `client-remote-config.test.tsx`、`client-shell-coverage.test.tsx`、`client-feature-isolation.test.tsx`、`client-work-location.test.tsx` 覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前仍在用户活跃使用，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍远端配置页页头、左侧主机栏 + 按钮与无主机空态，并补 v0.29.6 折叠导航提示与 v0.29.5 运行中任务 InfoTip。发布：v0.29.7 已通过 PR [#170](https://github.com/wujiaming88/dsh-creator-studio/pull/170) 合入 main（merge `9128d7920af196aa968b0c52804d5b98354e44b5`），annotated tag `v0.29.7`；官方 tarball SHA-256 `bbd01da7545ccdd6371e65c7871450bc3998a897c89a11aac82ac53431809a5e`，解包 plugin version `0.29.7`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.7`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `adda2fa5…` / `e5b54a24…` / `e3042c2e…` / `f9c3f51a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `adda2fa5…`、archiveHash `e3042c2e…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

> **v0.29.6（有条件通过 · 真实窗口截图待补）**：左侧主导航收起为 68px 图标轨道后，每个导航按钮在悬停 / 聚焦时通过共享 `Tooltip`（`side='right'`、`align='center'`、250ms）显示入口名；有待处理数量时显示「{label} · {count} 项{unit}」（如「Skill · 2 项待发布」/「创作 · 1 项待确认」）。`aria-label`（含数量）保留，移除导航按钮的原生 `title`，避免双提示；展开态不显示提示，按钮点击 / 路由不变。浮层沿用 `.cs-tooltipHost` 壳内深墨主题，清晰可读。自动化由 `client-app.test.tsx`、`client-ui-kit.test.tsx` 覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前仍在用户活跃使用，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍折叠导航图标悬停 / 聚焦提示（含带待办数量示例），以及 v0.29.5 的「运行中任务」InfoTip 展开态与 v0.29.4 的后台刷新 quiet 状态。发布：v0.29.6 已通过 PR [#168](https://github.com/wujiaming88/dsh-creator-studio/pull/168) 合入 main（merge `21cef1281378974e7c1d360fc3be8c3dd5602758`），annotated tag `v0.29.6`；官方 tarball SHA-256 `588f63297c3d78e7b5d99c57ea384ba61841d7d918797dbe735d0048da16e7b3`，解包 plugin version `0.29.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `19cf4635…` / `0480cc8b…` / `28877501…` / `ab637f6b…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `19cf4635…`、archiveHash `28877501…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

> **v0.29.5（有条件通过 · 真实窗口截图待补）**：修复 `Tooltip` / `InfoTip` 浮层背景透明问题。根因是 Radix Portal 直接挂到 `document.body`，脱离 `.cs-shell` 的 CSS 变量作用域；现改为挂入组件渲染的 `.cs-tooltipHost` 固定图层（`.cs-shell` 后代），浮层继承深墨底 `var(--cs-ink)`、浅纸色文字 `var(--cs-ink-bone)`、边框、阴影与同色箭头，不再与下层标题 / 按钮 / 正文叠加。自动化由 `client-ui-kit.test.tsx`、`ui-kit-contract.test.ts`、`design-contract.test.ts` 与配置页回归覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前仍在用户活跃使用，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍远端配置页「运行中任务」InfoTip 展开态，确认不透明背景与文字清晰、不遮挡下层组件；并补 v0.29.4 标题旁后台刷新状态、v0.29.3 侧栏收起与 v0.29.2 运行中任务提示。发布：v0.29.5 已通过 PR [#166](https://github.com/wujiaming88/dsh-creator-studio/pull/166) 合入 main（merge `6256e1e5d711b35600114d5e6bf6ddb40aa864c6`），annotated tag `v0.29.5`；官方 tarball SHA-256 `fc188cc9ee1158b7510dd00d119cfdcfbdd699dc0e38a58673659d7832ed49dc`，解包 plugin version `0.29.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `49aefe72…` / `15f9ba43…` / `36761ff0…` / `f76b685e…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `49aefe72…`、archiveHash `36761ff0…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

> **v0.29.4（有条件通过 · 真实窗口截图待补）**：建立统一提示体系：`Notice` 按类型（neutral / info / success / warning / error）与重要性（quiet / inline / strong）提供可复用样式与读屏语义；`Toast` 抽为可复用组件；后台刷新从 composer 上方横幅降为页头标题旁 quiet 状态「正在后台刷新…」（`title` 保留完整说明，不自动朗读），输入区不再显示该提示。连接 / 需行动 / 错误仍按上下文使用 inline / strong 提示，配置页成功通知使用 success、部署待确认使用 warning。自动化由 `client-ui-kit.test.tsx`、`client-remote-create-edge.test.tsx`、`client-remote-config.test.tsx`、`ui-kit-contract.test.ts` 覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前仍在用户活跃使用，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍标题旁后台刷新状态（确认 composer 无横幅）、Notice quiet / inline / strong 与类型对照、成功 / 错误 Toast，并补 v0.29.3 侧栏收起与 v0.29.2 运行中任务提示。发布：v0.29.4 已通过 PR [#164](https://github.com/wujiaming88/dsh-creator-studio/pull/164) 合入 main（merge `b95658786db23cd7857efa0ee34d19f425f38422`），annotated tag `v0.29.4`；官方 tarball SHA-256 `63cf94b4f53ece706d787160034c5741ecd2a1ba7f8bb3c25d67f19aeccf3b74`，解包 plugin version `0.29.4`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.4`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `17c1c33b…` / `e28c028e…` / `0ba8db11…` / `47c5e9a3…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `17c1c33b…`、archiveHash `0ba8db11…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

> **v0.29.3（有条件通过 · 真实窗口截图待补）**：桌面端左侧主导航支持收起为 68px 图标轨道：品牌行右侧提供「收起」切换按钮，展开态 220px；收起后仅保留品牌标、创作 / Bot / Skill / 远端图标与右上角计数徽标，导航按钮保留 `aria-label`（含数量）与 `title`，切换按钮保留「收起侧栏」/「展开侧栏」名称与 `aria-expanded`。收起偏好存入浏览器并在重新挂载后恢复，存储不可用时仍可切换；≤860px 保持顶部横向导航并隐藏切换按钮；宽度过渡在 `prefers-reduced-motion` 下关闭。自动化由 `client-app.test.tsx`、`client-core.test.tsx`、`ui-kit-contract.test.ts` 覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前有用户活跃会话与运行中任务，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍主导航展开态（含收起按钮）与收起态（68px 图标轨道、当前项与计数徽标），并补 v0.29.2 的运行中任务提示与 v0.29.1 的远端工作区缓存 / 骨架。发布：v0.29.3 已通过 PR [#162](https://github.com/wujiaming88/dsh-creator-studio/pull/162) 合入 main（merge `e3b52e9c51d6889a0edf3ad938c4b4ede84851f8`），annotated tag `v0.29.3`；官方 tarball SHA-256 `84b48da78ff32f4114736d80a5bc140969bf950ca1a2497350a0080e3efb0b69`，解包 plugin version `0.29.3`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.3`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `c0b46fd5…` / `a4dade77…` / `560c92a9…` / `f33fb4d2…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `c0b46fd5…`、archiveHash `560c92a9…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。

> **v0.29.2（有条件通过 · 真实窗口截图待补）**：远端配置页「运行中任务」不再把整块状态胶囊包成悬浮触发器；改为紧邻的 20px InfoTip 按钮，`side='right'`、`align='start'`，提示分为标题「运行中任务」与正文「包含正在运行的会话、待处理队列与尚未结算的操作。」，只有有意悬停、聚焦或点击图标才展开，位于状态行右侧并向下展开，不遮挡主机名、接入方式与阶段徽标。`Tooltip` / `InfoTip` 默认延迟 250ms，支持 `heading` / `align` / `delayDuration`。自动化由 `client-ui-kit.test.tsx`、`client-remote-config.test.tsx`、`ui-kit-contract.test.ts` 覆盖；真实 DSH 窗口重载与截图未执行：DSH 窗口当前有用户活跃会话与运行中任务，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍运行中任务 InfoTip 收起 / 展开态（确认不遮挡标题、徽标与操作按钮），以及 v0.29.1 的缓存即时展示、后台刷新提示与冷启动骨架。发布：v0.29.2 已通过 PR [#160](https://github.com/wujiaming88/dsh-creator-studio/pull/160) 合入 main（merge `d91a9832709df376b68b203c888a4d3d49c4ec6b`），annotated tag `v0.29.2`；官方 tarball SHA-256 `e16e360c93f07df46e9d764116ddc73f35b4a0b6893d0192c5104914a62dc1f0`，解包 plugin version `0.29.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `a3395bfe…` / `271007a7…` / `ac0bdbdc…` / `1ee89e5d…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `a3395bfe…`、archiveHash `ac0bdbdc…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。
>
> **v0.29.1（有条件通过 · 真实窗口截图待补）**：远端创作页优先用 Host / 浏览器按 hostId + deploymentId 缓存的上次确认快照立即显示工作区与最近对话，后台刷新并在 composer 上方提示；完全无缓存时先显示 `.cs-remoteSkeleton` 工作区骨架（主机名、「正在读取远端工作区」、后台加载标签、上下文胶囊 / 消息 / composer 占位），不再整屏旋转器；骨架在 `prefers-reduced-motion` 下关闭脉冲动画。自动化由 `client-remote-create-edge.test.tsx`、`client-remote-create.test.tsx`、`client-shell-coverage.test.tsx` 覆盖；真实 DSH 窗口重载与截图未执行：验收时桌面已解锁，但 DSH 窗口有用户活跃会话与运行中任务，为避免打断未操作窗口；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（不代表本版已完成真窗验收）。待 DSH 空闲后补拍：Host / 浏览器缓存即时展示、后台刷新提示与冷启动骨架。发布：v0.29.1 已通过 PR [#158](https://github.com/wujiaming88/dsh-creator-studio/pull/158) 合入 main（merge `a7d3925207adc1e520f0c64d49ff03a67d3425f1`），annotated tag `v0.29.1`；官方 tarball SHA-256 `b2069bdc3025d3e62b6f8b81a9765fe95fb09aec228c8607c4a1779ff80aeeb0`，解包 plugin version `0.29.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `fc5ce4c8…` / `601acadc…` / `2da1fa71…` / `fa51627a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `fc5ce4c8…`、archiveHash `2da1fa71…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
> **v0.29.0（有条件通过 · 真实窗口截图待补）**：远端配置页（Radix `Tabs` / `Stat` / 图标 `Chip` / `Badge` / `InfoTip`）、Bot 与 Skill 卡片（模型图标胶囊、Skill 库计数与版本图标）、创作页提示和工作位置说明（`InfoTip`）改为控件优先与图标化表达，并引入 Lucide 图标库。自动化与 DOM 行为由 `client-ui-kit.test.tsx`、`client-remote-config.test.tsx`、`client-roles.test.tsx`、`client-skills.test.tsx`、`client-work-location.test.tsx`、`ui-kit-contract.test.ts` 覆盖；抓取时 macOS 会话锁定（`sessionLocked: true`），未在真实 DSH 窗口重载 / 截图，当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)（历史基线，不代表本版已完成真窗验收）。待会话解锁后需重载插件、截取远端配置页三个 tab / Bot 页 / Skill 页 / 创作页提示与工作位置弹层，并更新 manifest 与本节状态。发布：v0.29.0 已通过 PR [#156](https://github.com/wujiaming88/dsh-creator-studio/pull/156) 合入 main（merge `8e741c6e3472b87d5bbdb2d700a75434ff707634`），annotated tag `v0.29.0`；官方 tarball SHA-256 `c82ae1b992e4f86bbb4e92e8d49b60a83f1de059b0e930741236e495758a7095`，解包 plugin version `0.29.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `e1954900…` / `faa0b212…` / `a491e584…` / `3a322f01…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `e1954900…`、archiveHash `a491e584…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
>
> **v0.28.6（无可见 UI 改动）**：优化托管远端连接：服务元数据读取合并为一次 SSH，首次登录复用刚读取的令牌；无样式 / 组件 / 页面结构变更，当前视觉证据沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。真实 DSH 窗口未重载 / 截图。发布：v0.28.6 已通过 PR [#154](https://github.com/wujiaming88/dsh-creator-studio/pull/154) 合入 main（merge `e4b06fefbd7a558e208cfdd89cbdd3c8ee0b181a`），annotated tag `v0.28.6`；官方 tarball SHA-256 `b55083ec95d80d0fa47663ae6e59dd02c6d0d8d7a008f0c36a74ae906f2e3db0`，解包 plugin version `0.28.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `197c2a7e…` / `a403987f…` / `11824581…` / `48929270…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `197c2a7e…`、archiveHash `11824581…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
>
> **v0.28.5（无可见 UI 改动）**：ACP 会话的 Studio MCP Server 补齐图像 / 视频 / 音频 / 3D 四个媒体生成工具，并在远端协调器复用媒体回执与终止隔离语义；无样式 / 组件 / 页面结构变更，当前视觉证据沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。真实 DSH 窗口未重载 / 截图。发布：v0.28.5 已通过 PR [#152](https://github.com/wujiaming88/dsh-creator-studio/pull/152) 合入 main（merge `17d2121a7b305b1519b769f0e3bdd18e0d20db66`），annotated tag `v0.28.5`；官方 tarball SHA-256 `d22094f2f9b829e9d584e0a891720ee722f782cdcce068b7ba94f7747d5ae21b`，解包 plugin version `0.28.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `bdf49a0d…` / `a403987f…` / `86271891…` / `62cbb771…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `bdf49a0d…`、archiveHash `86271891…`）。用户真实 `devbox2` 仍为 `0.28.2`（上次只读核对 PID 415791），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`，未升级未重启。
>
> **v0.28.4（有条件通过 · 真实窗口截图待补）**：远端配置页执行运行时卡片新增默认配置摘要（默认模型 / 默认推理 / 默认权限），最大权限显示 `agent-full-access` / `bypassPermissions`；复用既有卡片、字体与 token，新增 `.cs-remoteRuntimeConfig` 局部布局类。未在真实 DSH 窗口重载 / 截图；当前视觉证据沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。渲染与配置文本由 `client-remote-config.test.tsx` 覆盖。发布：v0.28.4 已通过 PR [#150](https://github.com/wujiaming88/dsh-creator-studio/pull/150) 合入 main（merge `dad7a11684de59c24b9f1991162f8fed16b35208`），annotated tag `v0.28.4`；官方 tarball SHA-256 `255bbcac8d29b3fc5169749ac2e4521c48be75fabe217dfdc364dc98c8478bee`，解包 plugin version `0.28.4`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.4`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `b56b39ba…` / `a403987f…` / `f2c4c603…` / `391991cb…` 与 tag 一致；内置远端运行时 manifest `0.28.2`（hostHash `b56b39ba…`、archiveHash `f2c4c603…`）。用户真实 `devbox2` 仍为 `0.28.2`，`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`，未升级未重启。
>
> **v0.28.3（无可见 UI 改动）**：停止等待权限确认的 ACP 会话时自动清理待确认权限，避免停止后仍显示「运行中任务：有」；无样式 / 组件 / 页面结构变更，当前视觉证据沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。
>
> **v0.28.2（无可见 UI 改动 · 默认权限策略变更）**：新建对话的 Codex 默认 `agent-full-access`、Claude Code 默认 `bypassPermissions`（目录不提供时回退原安全默认）；旧 profile 自动采用新默认，旧对话保留原配置。无样式 / 组件 / 页面结构变更，当前视觉证据继续沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)；真实窗口未重载。权限交互减少的效果在隔离远端验证（0 次交互），见 [TESTING.md](TESTING.md) 的 v0.28.2 段。发布：v0.28.2 已通过 PR [#146](https://github.com/wujiaming88/dsh-creator-studio/pull/146) 合入 main（merge `fab0b73071f3052224c23fc72655ac94818a333a`），annotated tag `v0.28.2`；`pnpm release:pack v0.28.2` 生成官方 tarball（SHA-256 `e02f3fc84dfd448494e144b62a6aaa0ed89b66287f4540d29566a126ce415d58`），解包 plugin version `0.28.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `64767acb…` / `1e3875cf…` / `1ab30b7e…` / `16b6fc46…` 与 tag 一致；内置远端运行时 manifest `0.28.1`（hostHash `64767acb…`、archiveHash `1ab30b7e…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
>
> **v0.28.1（有条件通过 · 真实窗口截图待补）**：远端配置页「执行运行时」准备改为后台流程。点击「准备运行时」并确认后弹窗立即关闭；tab 内以非模态 `Notice` 显示「正在准备，通常需要几十秒；可以切换到其他页面，完成后会自动刷新」，准备中禁用冲突操作；完成后显示「已准备，可以在新对话中使用」或不可用原因，失败显示「准备运行时失败：…」并可重试；切换到其他侧栏页面再返回，状态由共享 store 保留。复用既有 `Notice` / `Button` / `Badge` / `Modal` 与 `.cs-remote*` 样式，无新 token 或组件 API。未在真实 DSH 窗口重载 / 截图；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。交互与状态由 `client-remote-config.test.tsx` 覆盖，见 [TESTING.md](TESTING.md) 的 v0.28.1 段。发布：v0.28.1 已通过 PR [#144](https://github.com/wujiaming88/dsh-creator-studio/pull/144) 合入 main（merge `8a2f73d642aa7fa0206ddd260094d435f80675e8`），annotated tag `v0.28.1`；`pnpm release:pack v0.28.1` 生成官方 tarball（SHA-256 `797b47a9b1146459e7108151d7b8b1b60f9db35db8c132a7f4082e9c7f751a73`），解包 plugin version `0.28.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `1e3875cf…` / `77462cfc…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest 仍为 `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `77462cfc…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
>
> **v0.28.0（有条件通过 · 真实窗口截图待补）**：远端创作页上下文条新增会话级「运行时」胶囊（DSH / Codex / Claude Code，未准备选项禁用，开始后锁定）与 ACP 模型 / 推理选择器（模型 / 推理等级菜单、保存 `conversation.runtime.set`；DSH 仍用原模型选择器与 Preset）。远端配置页新增「执行运行时」tab：展示 DSH / Codex / Claude Code 状态徽标、CLI / ACP 适配器版本、模型数、不可用原因与「准备运行时 / 重新准备 / 导入配置」按钮；点击后打开确认弹窗说明只在远端私有目录安装适配器与导入最小配置，确认后调用 `/runtime/prepare` 并刷新列表。复用既有 Select / Button / Badge / Notice / Modal 与暖纸墨绿 token，新增 `.cs-remoteRuntimeList` / `Card` / `Head` / `Name` / `Select` 局部布局类，无新 token。真实 DSH 窗口正在被用户使用，本轮未重载 / 截图；当前视觉证据仍沿用 [v0273-manifest.json](screenshots/v0273-manifest.json)。渲染、禁用态、确认准备、刷新与错误重试由 `client-remote-create.test.tsx` / `client-remote-config.test.tsx` 覆盖，见 [TESTING.md](TESTING.md) 的 v0.28.0 段。发布：v0.28.0 已通过 PR [#142](https://github.com/wujiaming88/dsh-creator-studio/pull/142) 合入 main（merge `c9fe526605a1bb778783aae5e37baea743473704`），annotated tag `v0.28.0`；`pnpm release:pack v0.28.0` 生成官方 tarball（SHA-256 `57da119c5b2f15071a8ae11a10563e219a7a53650acaa2968dbcecd3fc2489a4`），解包 plugin version `0.28.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `3faa5845…` / `593abfb5…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `593abfb5…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
>
> **v0.27.29（有条件通过 · 真实窗口截图待补）**：上下文胶囊独占标题下方整行。`.cs-createHeading` 改为 `display: contents`，标题行与顶部操作同排（`order:1` / `order:2`），胶囊条 `order:3; flex:1 0 100%` 独占下一行；移除 `>=1800px` 强制单行，五个胶囊按内容宽度完整显示、不压缩截断，空间足够时自然单行、较窄窗口自然换行。无头 Chrome 模拟：1432px 宽主区下五个胶囊单行且宽度完整（共约 1124px / 可用 1368px），970px 宽下自然换行；用户截图中的 Bot / 模型文字截断应消失。复用既有胶囊样式与 token，无新 token / 组件 / 样式。未在真实 DSH 窗口重新加载 / 截图，修复后的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。布局规则由设计契约测试锁定，见 [TESTING.md](TESTING.md) 的 v0.27.29 段。
>
> **v0.27.28（有条件通过 · 真实窗口截图待补）**：远端更新改为后台进度。确认「更新并连接」后弹窗立即关闭，复用初始化进度面板展示「正在更新远端运行时 / 远端运行时更新完成 / 远端运行时更新失败」、6 步进度、后台提示、失败重试与关闭；进度面板显示期间不叠加独立 `view.message`。复用既有 Button / Notice / Badge / Spinner 与暖纸墨绿 token，无新 token / 字体 / 颜色。用户截图显示更新弹窗停留在「处理中…」；本版未在真实 DSH 窗口重新加载 / 截图，修复后的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。交互与文案由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.28 段。
>
> **v0.27.27（有条件通过 · 修复后的真实窗口截图待补）**：远端配置页更新延期时只保留一条状态说明，不再同时显示顶部 actionNotice 与卡片内提示；状态未知时提供次级「忽略未知状态更新」按钮和强确认弹窗，明确说明可能中断仍在进行的任务且不会自动重放；明确存在运行中任务时仍只显示延期说明。复用既有 Button / Notice / ConfirmDialog 与暖纸墨绿 token，无新 token / 字体 / 颜色。用户提供的真实窗口截图显示重复提示与「待更新但无法更新」；本版未在真实 DSH 窗口重新加载 / 截图，修复后的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。交互与文案由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.27 段。
>
> **v0.27.26（有条件通过 · 修复后的真实窗口截图待补）**：用户提供的真实窗口截图显示，宽屏下远端 Preset 胶囊换到了第二行。上下文条收紧胶囊 gap 至 6px、子项左右内边距至 9px，并在 `>=1800px` 视口强制 `.cs-createContext` 单行；较窄窗口仍自然换行，长值沿用既有省略 / 原生裁剪。复用既有胶囊样式与 token，无新增组件 / 字体 / 颜色；未在真实 DSH 窗口重新加载并截图，修复后的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。布局规则由设计契约测试锁定，见 [TESTING.md](TESTING.md) 的 v0.27.26 段。
>
> **v0.27.25（无可见 UI 改动 · 真实窗口验收沿用）**：附件上限提高到 200 MB 并改为流式上传，交付文件下载上限提高到 2 GB 并改为真正流式；复用既有附件 chip、错误提示与交付下载按钮，无新增 token / 组件 / 样式。本版未在真实 DSH 窗口重载 / 截图；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。上传 / 下载与错误路径由 jsdom / Host / 远端协议测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.25 段。
>
> **v0.27.24（有条件通过 · 真实窗口截图待补）**：会话顶部改为轻量胶囊条（方案 A）。移除上下文条外框、底色、内边距与竖线；工作位置、Bot、模型 / 推理等级、Skill、Preset 改为 32px 高、999px 圆角浅底胶囊（桌面 gap 8px / 窄屏 6px，窄屏自然换行），每项由图标 + 10.5px muted 小标签 + 13px / 600 值组成；模型推理等级保留品牌浅底小胶囊。复用既有暖纸墨绿 token 与控件，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新胶囊条的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。布局、图标、标签与既有交互由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.24 段。
>
> **v0.27.23（有条件通过 · 真实窗口截图待补）**：远端待发送队列图标化与紧凑布局。整队清空、立即追加、单条移除改为 28px 图标按钮（垃圾桶 / 箭头 / 关闭），悬停 `title` 与 `aria-label` 提供辅助提示；IconButton 支持 loading（Spinner + 禁用 + `aria-busy`）；队列 Dock 内边距 8px 10px、标题 12px / 计数 10.5px、头部与列表细线分隔、条目去掉嵌套卡片边框、窄屏操作组保持右侧。复用既有暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新队列布局的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。图标按钮、loading、队列操作与设计契约由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.23 段。
>
> **v0.27.22（有条件通过 · 真实窗口截图待补）**：消息 Markdown 渲染优化。消息正文支持显式 http(s) 图片（独立图片带 caption、内联图片自适应；懒加载、`no-referrer`、点击打开原图）、裸 URL / 尖括号自动链接与助手图片附件预览（`.cs-chatImage`，仅安全 URL）；正文 15px / 1.8 行高、段落 12px 间距，h2 24px + 细分隔线、h3 20px、h4 17px；优化列表、引用、表格、代码块、链接与图片样式；原始 HTML 与 `javascript:` / `data:` / 相对图片地址不执行。复用既有暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新消息排版与图片的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。解析、安全降级、图片附件与渲染由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.22 段。
>
> **v0.27.21（有条件通过 · 真实窗口截图待补）**：任务与交付抽屉交付区填充。展开交付文件后，Drawer 内任务面板 / 列表 / 卡片 / 交付区以 flex 填满剩余高度，`.cs-deliverablesBody` 取消固定 300px / 34vh 限高并内部滚动，交付网格展示更多图片 / 文档，消除抽屉下方大段空白；折叠时保持收起。复用既有布局与暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新交付区填充的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。展开状态类、CSS 填充规则与既有交付文件交互由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.21 段。
>
> **v0.27.20（有条件通过 · 真实窗口截图待补）**：远端配置页「技术信息」改为图标悬浮卡片。移除折叠块；主机名右侧 info 图标在悬浮、聚焦或点击时显示浅纸浮层卡片，卡片头部「技术信息」+ 关闭按钮，双列展示运行时版本、协议、Node、DSH、部署身份、主机摘要、启动标识、主机 ID、接入方式、SSH 别名 / 地址 / 身份文件、远端目录与绑定部署；移动端单列；Esc、失焦与点击外部关闭。复用既有 IconButton / Icon 与暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），信息卡片真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。图标位置、悬浮 / 聚焦 / 点击 / Esc / 外部点击与字段完整性由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.20 段。
>
> **v0.27.19（有条件通过 · 真实窗口截图待补）**：会话顶部层级重构。标题使用 24px 展示字体（移动端 20px），「创作」眉题改为品牌浅底胶囊；上下文条改为浅底边框容器，工作位置 / Bot / 模型 / Skill / Preset 以竖线分隔，标签 11px muted、值 13.5px 半粗；模型推理等级为品牌浅底胶囊，Skill 摘要去外框，工作位置触发器统一 26px；任务状态改为按阶段 tone 着色的胶囊，顶部操作与标题行对齐。复用既有 Button / Select / 图标 / 暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新顶部视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。结构、字号与分隔线由设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.19 段。
>
> **v0.27.18（有条件通过 · 真实窗口截图待补）**：助手输出消息独立展示。移除连续助手回复的 `.cs-chatMsg--continued` 合并与负 margin；每条助手消息独立成块，各自显示 sparkle 头像与 Bot 名，保持 `.cs-chatStream` 的 24px 间距。复用既有消息样式与暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），逐条助手消息间距的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。DOM 与样式由 jsdom / 设计契约测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.18 段。
>
> **v0.27.17（有条件通过 · 真实窗口截图待补）**：「任务与交付」抽屉重构。任务卡在抽屉内去外框，头部为「当前任务」+ 阶段徽标 + 任务书 / 审阅操作，任务标题在下一行以展示字体显示；交付区保持折叠 / 展开。远端终止 / 外部任务提示与「放弃本次创作」通过 Drawer footer 固定在底部，无提示且无需放弃时不渲染空 footer。复用既有 Drawer / Badge / Button / Icon / Notice 与暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新任务抽屉的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。结构、底部操作与空 footer 由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.17 段。
>
> **v0.27.16（有条件通过 · 真实窗口截图待补）**：远端配置页重构为双栏布局：左侧主机栏合并「已保存主机」与「从本机 SSH 配置发现」，右侧当前主机工作区展示主机名 / 模式与阶段徽标 / 状态摘要 / 按阶段主操作 / 后台准备进度 / 折叠技术信息；就绪后以「模型 / Bot 副本」标签切换，不再纵向堆叠。移除页面说明与重复提示、合并当前主机与已保存主机、收敛模型同步与更新入口；复用既有 `Button` / `IconButton` / `Badge` / `Icon` / `Spinner` / `Notice` / `InlineError` / `EmptyState` 与暖纸墨绿 token，新增 `.cs-remoteWorkspace` / `.cs-remoteHostsPane` / `.cs-remoteHost*` / `.cs-remoteMain*` / `.cs-remoteTabs` / `.cs-remoteTab*` 布局类，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新双栏与标签工作区的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。功能、主机列表、标签切换与边界由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.16 段。
>
> **v0.27.15（有条件通过 · 真实窗口截图待补）**：远端配置页的「准备环境并连接」确认后立即关闭弹窗，改为非模态环境准备进度面板：标题 / 状态徽标、进度条与完成计数、6 个关键步骤（检查运行包与远端环境、准备 Node 运行时、上传雕龙阁运行时、安装 DSH 与雕龙阁插件、启动远端服务、连接并预检），每步显示进行中 / 已完成 / 已跳过 / 失败与详情；支持重试与关闭，准备中可切换侧栏页面。复用既有 `Button` / `Badge` / `Icon` / `Spinner` / `Notice` / `InlineError` 与暖纸墨绿 token，新增 `.cs-remotePrepare*` 布局样式，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新进度面板的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。功能、禁用态、错误定位与跨页面行为由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.15 段。
>
> **v0.27.14（待补真实窗口截图）**：修复立即追加后消息暂时消失。`placement:'steering'` 的待领取消息现在作为待确认用户气泡显示在聊天流末尾，复用既有用户气泡样式与附件展示，无新样式；durable `user/message` 到达后按 id 去重。未在真实 DSH 窗口重载 / 截图；v0.27.13 新队列 Dock 与本次待确认气泡的真实窗口视觉验收仍待补，当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。行为由 jsdom 测试覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.14 段。
>
> **v0.27.13（有条件通过 · 真实窗口截图待补）**：远端待发送队列改为 composer 上方的可见 Dock，逐条显示消息文本与附件摘要，提供「立即追加」（steer，仅运行中可用）、单条「移除」与整队「清空队列」。复用既有 `Button` / `IconButton` / `Icon` 与暖纸墨绿 token，新增 `.cs-remoteQueueDock*` 布局样式，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口），新队列 Dock 的真实窗口视觉验收待补；当前截图契约仍沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。功能、禁用态、错误提示与协议由 jsdom 测试覆盖，真实远端只读核对了队列内容投影与 `session/updateQueue` 协议，见 [TESTING.md](TESTING.md) 的 v0.27.13 段。
>
> **v0.27.12**：优化远端会话首屏加载。Host 只读会话校验复用最近确认的 Studio 快照，去掉每次 `sessionState` / `readSession` / `follow` 的额外远端 `/snapshot` 往返；首屏只读取最近 5 条消息，follow 在后台合并最近窗口，更早历史按页加载，缓存命中后重挂载不再读取历史。没有新增组件、token 或样式；「正在读取对话…」加载态本身沿用既有样式，本版未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。行为与耗时由 jsdom 测试及真实远端只读测量覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.12 段。
>
> **v0.27.11**：修复远端切换侧栏页面时误弹「这段对话还没有可显示的消息」空会话提示。`RemoteSessionStore` 按 `conversationId:sessionId` 缓存 `RemoteChatWindow`，切换创作 / Bot / Skill / 远端后保留已加载消息；初始历史未返回前 chat phase 保持 `loading`，显示「正在读取对话…」，确认历史为空后才显示空会话提示。没有新增组件、token 或样式；未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。行为由 jsdom 测试与真实远端只读历史读取核对覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.11 段。
>
> **v0.27.10**：远端连接暂时中断并自动重连（`connecting` / `disconnected`）时，如果已有 Host 缓存快照，不再显示全屏「连接中」门禁，而是继续渲染上次确认的工作区与已加载消息；在 composer 上方用既有 `Notice` 内联提示「正在连接远端… 已显示上次确认的内容。」，断开时提供「重新连接」入口，期间发送 / 停止等写操作保持禁用。需要用户处理的状态（鉴权、版本不兼容、需要更新、错误）仍走全屏门禁并引导远端配置。没有新增组件、token 或样式；未在真实 DSH 窗口重载 / 截图，当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。重连保留缓存、消息保持与门禁边界由 jsdom 测试覆盖，真实远端只读核对断开 / 重连期间 Host 保留 runtime，见 [TESTING.md](TESTING.md) 的 v0.27.10 段。
>
> **v0.27.9**：重新进入远端工作区不再每次显示全屏「正在读取远端工作区」。Host status 携带上次确认的 `runtime` 快照，factory 用它预填新的 `RemoteSessionStore`，远端创作页首帧直接渲染工作区与当前 / 最近会话，后台继续请求最新快照。没有新增组件、token 或样式；仅无任何缓存（首次进入且 Host 重启）时保留一次全屏加载。本版未在真实 DSH 窗口重载，未截新图；当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。重入行为由 jsdom 测试与真实远端只读 Host 缓存核对覆盖，见 [TESTING.md](TESTING.md) 的 v0.27.9 段。
>
> **v0.27.8**：远端 composer 感知会话状态并改用 DSH 原生风格入口。空闲且无队列时只显示发送；轮次运行且草稿为空时主按钮变为 40px 圆形实心停止（方形图标，替换发送）；运行且有草稿时停止为发送旁的紧凑圆形图标；权威队列非空时显示带数量徽标的队列圆形图标，点击仍弹出确认。无创建记录时的放弃恢复入口改为紧凑 danger 图标。复用既有 IconButton（新增可选 `badge`）/ Button / ConfirmDialog 与暖纸墨绿 token，无新 token / 字体 / 阴影体系。本版未在真实 DSH 窗口重载，未截新图；当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。各状态切换由 jsdom 测试覆盖；真实远端只读核对当前会话 `running:false, active:true, queue:0`，见 [TESTING.md](TESTING.md) 的 v0.27.8 段。
>
> **v0.27.7**：远端自动连接与不断连观察。远端创作门禁在自动连接中显示既有 Spinner 与进度（「正在连接远端…」/「网络暂时不可用，正在自动重试（n/3）…」），不再同时给重复的「连接并预检」；3 次失败后显示「网络暂时不可用，自动连接已暂停；网络恢复后会自动继续。」并恢复「连接并预检」；auth-required / incompatible / needs-update 优先显示主按钮「前往远端配置」。复用既有 Spinner / Button，无新增 token / 样式。创作 / Bot / Skill / 远端之间切换不触发连接；后台 Host 重连期间已就绪的工作区保持可见。本版未在真实 DSH 窗口重载，未截新图；当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。新增门禁状态与文案由 jsdom 测试覆盖；真实远端观察流跨重连与无观察者后台重连证据见 [TESTING.md](TESTING.md) 的 v0.27.7 段。
>
> **v0.27.6**：根治超大 follow 快照断开远端观察；新增远端观察重连提示态（info「远端观察暂时中断，正在自动重新连接…」、断开后 warning +「重新连接」按钮，重连期间 composer / 停止 / 队列操作禁用），复用既有 Notice / Button，无新增 token / 样式。本版未在真实 DSH 窗口重载，未截新图；当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。重连提示态由 jsdom 测试覆盖；真实远端 follow 稳定性证据见 [TESTING.md](TESTING.md) 的 v0.27.6 段。
>
> **v0.27.5**：修复远端实时观察自动重连与断流恢复（`/events`、`/session/follow` 3 秒宽限期、恢复清除错误、「重新读取」触发重连）；无可见布局 / 文案变化，当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。本版未在真实 DSH 窗口重载，未截新图；真实远端自动重连证据见 [TESTING.md](TESTING.md) 的 v0.27.5 段。
>
> **v0.27.4**：修复冷历史会话阻塞远端升级（运行时能力判定与本地升级预检 / 停服前复查），无可见 UI 改动；当前视觉证据沿用 v0.27.3 的 [v0273-manifest.json](screenshots/v0273-manifest.json)。

## v0.27.3 远端模型配置完善（2026-12-28）

**结论：通过（候选 0.27.3，官方 DSH Web 0.4.0-rc.1；隔离 DSH_HOME / profile、合成本机模型服务与合成凭据、`devbox_sg` 隔离远端根 `verify-v0273`；Chrome 159 无头窗口）。** 5 张裁切截图均为 2464×2000（1512×1000 CSS 视口 2x，CDP 仅截取雕龙阁 `.cs-shell` 区域），逐图 SHA-256 见 [v0273-manifest.json](screenshots/v0273-manifest.json)。本轮只改远端配置页的「远端模型」区域与相关模型校验 / 同步 / 默认模型接口；其他页面与已选 Bot 视觉沿用 [v0271-manifest.json](screenshots/v0271-manifest.json)。

- **环境**：官方 CLI 启动隔离 `DSH_HOME` / profile 的真实 DSH Web；通过官方 `plugin` 安装候选 tarball（SHA-256 `dde923b288766975a7b091b1cf8cabcad865269bb8d888238428237d0dcb429e`）；本机 DSH 设置中写入两个合成模型服务（`ark` 4 个模型、`Ark Agent Plan` 2 个模型）和合成凭据（不是真实密钥）；远端为 `devbox_sg` 的隔离根 `~/.local/share/dsh-creator-studio/verify-v0273`，由配置页显式准备 / 启动 / 连接，运行候选运行时 `0.27.3`（hostHash `e940b16d…`）。用户本地库、用户真实远端根 `remote-primary` 与真实凭据未参与验收。
- **已真窗验证**：
  1. **卡片展示**：两个模型服务以卡片呈现，顶部概览为「模型服务 2 / 模型 6 / 凭据就绪 1/2」；`ark` 显示 4 个模型标签、`openai-responses` 与接口地址；`Ark Agent Plan` 显示凭据未配置；DSH 默认模型 `deepseek-official / deepseek-flash` 标为「不可用」，并说明「默认模型服务尚未配置」及新对话影响。
  2. **同步弹窗**：宽弹窗中本机服务以可选卡片（`aria-pressed`）呈现，选中 `ark` 时预览 4 个模型、接口地址、API 类型与远端已有同名服务的更新提示；凭据开关默认开启，主按钮为「同步配置与凭据」。实际点击后远端新增 `ark` 与 4 个模型、合成凭据可读，卡片更新为「凭据已配置」。
  3. **仅同步模型配置**：选择 `Ark Agent Plan` 并关闭「同时同步本机凭据」后，预览显示「本次不会发送凭据」、主按钮变为「仅同步模型配置」；实际点击后远端新增 `ark-plan` 与 2 个模型且凭据未配置，卡片显示「凭据未配置」，默认模型选择器中该服务的模型被禁用并标注「凭据未配置」。
  4. **默认模型设置**：默认模型不可用时，下拉仅列出可用模型；选择 `ark / deepseek-v4-1-flash-261214` 后弹出显式确认（主按钮「设为默认」），确认后卡片显示「可用」、默认模型服务徽标与模型标签「· 默认」；通过远端 DSH 官方 RPC 核对 `agent-default-model` 与 `models/catalog.default` 均为 `ark / deepseek-v4-1-flash-261214`。
  5. **目录与发送前校验**：远端 DSH `models/catalog` 实际返回 `groups` 与 `routableProviders`；卡片和默认模型状态与之对应。自动化验证：当目录只有 `ark`、默认模型仍指向未配置的 `deepseek-official` 时，发送前以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝，不创建 session / 输入。
- **设计评估**：复用 `Card` / `Badge` / `Chip` / `Button` / `FieldGroup` / `Select` / `Switch` / `Modal` / `Notice` / `EmptyState`；暖纸与墨绿 token、衬线标题、发丝边与 10px 控件圆角一致。卡片层级为「概览 → 服务与模型 → 默认模型与设置 → 同步入口」，一屏可完成查看与下一步；同步弹窗用卡片替代原生下拉，配置预览与凭据开关可见，无遮挡或溢出；不可用 / 禁用 / 加载 / 错误态均有文字说明。
- **正式发布与安装（2026-12-28）**：PR [#86](https://github.com/wujiaming88/dsh-creator-studio/pull/86) 合入 main（merge `7762a5b1e636e8a3a800a032b9b4a9956ae09f8d`），annotated tag `v0.27.3`；官方 tarball SHA-256 `1e6fc4787f972025885a227c8f67d2236c5e5dcae6668b3c4b260933eaa7d551`，desktop profile 已从该 tag tarball 正式安装（version `0.27.3`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希与 tag 一致：`e940b16d…` / `a9822ec4…` / `d702d682…`）。官方 tarball 另安装到隔离 Web profile 并在官方 DSH Web 复核：连接隔离远端「已就绪」，卡片 / 默认模型 / 同步弹窗与候选一致；官方包与截图候选共享 client bundle `a9822ec4…`。
- **未手测边界**：窄屏（<=760 / <=560）布局、深色模式（当前固定浅色）、读屏完整流程、真实模型发送（本轮未发送付费模型消息）。用户真实远端 `remote-primary` 未升级到 `0.27.3`；本轮只在隔离远端根验证候选 / 官方运行时。用户正在使用的 DSH Desktop 窗口未被接管，正式桌面窗口中的远端升级与同步留待用户操作。
- **清理**：验收后停止隔离 DSH Web、关闭本次无头 Chrome，并清理隔离远端根 `verify-v0273`；临时 profile / 脚本 / 截图工作副本不提交。

以下 v0.27.2 及更早截图只作历史，不是 v0.27.3 的视觉证据。

## v0.27.2 远端会话反馈与恢复（2026-12-28）

**结论：功能修复通过（自动化与远端 RPC 机制验证）；真实桌面窗口复验待解锁后完成，正式发布见下。** 本轮主要修复远端会话消息 / 状态展示、重进恢复与远端模型配置，已选 Bot 的视觉仍沿用 [v0271-manifest.json](screenshots/v0271-manifest.json)。

- **修复内容**：① 远端会话即使 follow 静默，也通过 `readSession` 回填用户消息与原生事件；② `turn/end` 的模型错误（`NO_ADAPTER` 等）在消息流末尾显示为 warning `Notice`；③ 已有 session 但没有可显示消息时显示可重试的 info `Notice`，不再空白；④ 上次工作位置保存到本机，重新进入时自动连接远端并打开最新对话，主机不存在时回退本地；⑤ 远端模型目录缺少提供方时，发送前以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝，不创建 session / creation、不投递输入；⑥ 远端配置页新增「远端模型」区，显示远端提供方与凭据状态；「同步本机模型…」弹窗可把本机 DSH 的所选模型服务配置与凭据显式同步到远端，无需登录远端，凭据不回显。
- **诊断与边界**：用户真实远端会话因远端 DSH 未配置 `ark` 模型提供方而失败（`NO_ADAPTER`），并非消息未送达。修复后用户消息与错误说明可见，新的发送会在远端模型目录校验阶段被拒绝；可在「远端模型」区显式同步本机模型服务配置与凭据，或在新对话发送前选择远端可用的模型。远端模型与凭据仍不自动复制；同步只针对所选服务，不复制其他服务或远端会话，密钥不显示 / 不回显。
- **正式发布与安装（2026-12-28）**：PR [#84](https://github.com/wujiaming88/dsh-creator-studio/pull/84) 合入 main（merge `dcfc77d2da6f3ba106e8559d6c05bf1dade030e5`），annotated tag `v0.27.2`；官方 tarball SHA-256 `b17a736017f50098790dab32e10abc5c20b4a1e57478064b96a7244a107b897f`，desktop profile 已从该 tag tarball 正式安装（version `0.27.2`、无 `src/`，dist 哈希与 tag 一致）。
- **远端机制验证**：在 `devbox_sg` 远端 v0.27.1 上用 DSH 官方 RPC 验证 `settings/update` 写入临时 provider 后 `models/catalog` 立即刷新、`settings/mutate` unset 后立即消失；临时 provider 已清理，未写入真实模型凭据。
- **真实桌面窗口复验（待解锁）**：发布时 macOS 桌面锁定，未能在真实 DSH Desktop 窗口执行 `devbox_sg` 升级到 `0.27.2` 与「同步本机模型…」。解锁后应验证：远端「更新并连接」→「已就绪」、远端模型区显示凭据状态、显式同步本机模型后远端目录出现所选 provider、真实远端会话显示用户消息与模型错误提示、重进自动回到远端。未完成前不得把本轮自动化或 RPC 验证说成真实窗口模型同步已通过。

以下 v0.27.1 及更早截图只作历史，不是 v0.27.2 的视觉证据。

## v0.27.1 已选 Bot 空态整理（2026-12-28）

**结论：通过（候选 0.27.1，官方 DSH Web 0.4.0-rc.1；隔离 DSH_HOME / profile、种子合成数据、Chrome 159 无头窗口）。** 2 张裁切截图（原 1976×876，裁去 DSH 外部侧栏后 1696×876；保留雕龙阁侧栏与主区），逐图 SHA-256 见 [v0271-manifest.json](screenshots/v0271-manifest.json)。

- **环境**：官方 CLI 启动隔离 `DSH_HOME` / profile 的真实 DSH Web，使用官方 `plugin` 安装候选 tarball（SHA-256 记录在 manifest）；Chrome 无头窗口、无扩展、无用户数据。
- **已验证**：① 已选 Agent Harness研究员 后 Hero 只保留头像、衬线「和 Agent Harness研究员 一起创作」、Bot 简介与 `book` 图标任务书说明；不再显示「开始创作」眉题与独立居中提示。②「更换 Bot」是标题右侧的 quiet 操作（`refresh` 图标），与标题同在 `.cs-startHeroHead` 内，不再孤立在整行最右。③ 点击「更换 Bot」回到 5 张 Bot 卡片，再点击卡片恢复已选态；上下文条与 composer 占位符不变。④ 整块与 composer 左边缘对齐，宽度同为 960px；任务书说明左对齐并带图标，不再漂浮在中间。
- **设计评估**：暖纸墨绿 token、`RoleAvatar`、`Button`、`Icon` 复用一致；标题与操作同一行、简介与说明统一左对齐，信息层级为「和谁一起创作 → Bot 是什么 → 如何开始」；未发现溢出、遮挡或对比度问题。
- **未在真窗逐项手测的边界**：窄屏（<=760 / <=560）布局、深色（当前固定浅色）、读屏全流程与真实模型发送；这些由响应式 CSS / 自动化覆盖，未发送付费模型消息。正式桌面安装后的已选态复验见下一条。
- **正式发布、安装与真实桌面窗口复验（2026-12-28）**：PR [#82](https://github.com/wujiaming88/dsh-creator-studio/pull/82) 合入 main（merge `ae129678a6797d7f67b904bd4d170d8d086a285a`），annotated tag `v0.27.1`；官方 tarball SHA-256 `0a931be5f98266045f2f173411026aec02e8e15f2123122de9ff2bed1b6810ca`，desktop profile 已从该 tag tarball 正式安装（version `0.27.1`、无 `src/`，dist 哈希与 tag 一致，客户端 bundle `0309286a…` 与候选一致）。真实 DSH Desktop 窗口打开雕龙阁，在远端配置页对 `我的远端`（devbox_sg）执行「更新并连接」：远端运行时升级到 `0.27.1`（stage `v0.27.1-a8f4190b3b0bfe36`、archiveHash `a8f4190b…`、hostHash `e4690a12…`、deploymentId 保持 `02dbcd08-67fc-40b9-a131-51c514981bb6`），页面显示「已就绪」。切到 `SSH · 我的远端` 的现有草稿（Agent Harness研究员）后，真实窗口显示新的已选 Bot 布局：无眉题 / 无独立居中提示，标题与 quiet「更换 Bot」相邻，`book` 图标任务书说明与简介左对齐，整块与 composer 对齐；未发送模型消息。本地库（5 Bot / 6 Skill / 4 对话 / 3 创作 / pending 0）与远端库（5 Bot / 6 Skill / 1 个既有草稿 / 0 创作 / pending 0）只读核对未变。

以下 v0.27.0 及更早截图只作历史，不是 v0.27.1 的证据。

## v0.27.0 创作页空态优化（2026-12-28）

**结论：通过（候选 0.27.0，官方 DSH Web 0.4.0-rc.1 真实窗口；隔离 DSH_HOME / profile、合成数据、Chrome 无痕窗口）。** 2 张裁切截图（原 2000×1016，裁去 Chrome 工具栏与 DSH 外部侧栏后 1700×876；保留雕龙阁侧栏与主区），逐图 SHA-256 见 [v0270-manifest.json](screenshots/v0270-manifest.json)。

- **环境**：官方 CLI 启动隔离 `DSH_HOME` / profile 的真实 DSH Web，使用官方 `plugin` 安装候选 tarball（SHA-256 `988b012626a0c1c663c598fa9d318c988751ae48eb5e719eeba8560e7ab9cbfe`），Chrome 无痕窗口、无扩展、无用户数据。
- **已验证**：① 未选 Bot 的空态显示「开始创作」眉题、H2「选择一位 Bot，开始这次创作」、说明与 5 张 Bot 卡片（头像 / 名称 / 简介 / chevron）；② 点击「选择 大模型研究」后进入已选状态，显示「和 大模型研究 一起创作」、Bot 简介、quiet「更换 Bot」与任务书确认提示，卡片收起；③ 上下文条同步显示 Bot / 模型 / Skill 摘要，composer 占位符更新为「给 大模型研究 发消息…」，空态不再同时显示占位符与静态提示；④ 「更换 Bot」可回到 Bot 卡片选择。
- **设计评估**：暖纸墨绿 token、`RoleAvatar`、`Button`、`EmptyState` 复用一致；桌面三列等宽卡片、5 张时第二行居中；H2 衬线层级、眉题品牌色与 composer 轨道对齐；未发现溢出、遮挡或对比度问题。
- **未在真窗逐项手测的边界**：窄屏（<=760 / <=560）布局、深色（当前固定浅色）、读屏全流程与真实模型发送；这些由响应式 CSS / 自动化覆盖，未发送付费模型消息。远端更新后的远端创作页已在正式桌面窗口复验，见下一条。
- **清理**：验收后关闭 Chrome 窗口与隔离 DSH Web、删除隔离 profile 与临时目录；用户数据与正式安装未参与候选验收。
- **正式发布与安装（2026-12-28）**：PR [#79](https://github.com/wujiaming88/dsh-creator-studio/pull/79) 已合并（main merge `f8b58b0b4b206b6bac5cfbefb4af765587af6878`，两份 CI `verify` 通过），annotated tag `v0.27.0`；官方 tarball SHA-256 `2d70db60d32092a42509d06a482870807973661d1b07b76c52eabc2eb1cf1507`，desktop profile 已恢复正式安装（version `0.27.0`、无 `src/`，installed dist 哈希与 tag 一致）。官方包与候选包的客户端 bundle 哈希一致（`18d24262…`），官方包已在隔离 DSH Web 验证加载；本页截图仍来自候选 0.27.0，视觉与官方包一致。

- **正式桌面窗口与远端同步（2026-12-28）**：重启后正式安装 `0.27.0` 在真实 DSH Desktop 窗口加载；本地「创作」显示 Bot 选择空态（开始创作 Hero、H2、5 张卡片与占位符）。在「远端」配置页对 `我的远端`（devbox_sg）点击「更新并连接」并确认，页面显示「已就绪」「远端运行时已更新并重新连接」；远端 `service.json` 为 `0.27.0`、stage `v0.27.0-e6eefb1517ae1d50`、archiveHash `e6eefb15…`、deploymentId 保持 `02dbcd08-67fc-40b9-a131-51c514981bb6`，运行时 manifest `hostHash=6338a45e…`，本地 identity 已固定到该 hostHash。切回「创作」且工作位置为 `SSH · 我的远端` 时，显示相同的开始创作 Hero 与 5 张 Bot 卡片。仅查看与升级，未点击 Bot 卡或发送模型消息；本地库与远端库计数 / schema / integrity 均核对未变（详见 [TESTING.md](TESTING.md)）。

以下 v0.26.1 及更早截图只作历史，不是 v0.27.0 的证据。

## v0.26.1 远端升级兼容修复（2026-12-28）

**结论：页面结构与视觉沿用 v0.26.0，无新增视觉基线。** 本补丁只修复远端身份固定项的升级兼容、部署身份校验与错误文案，不修改布局、组件、样式或截图。当前视觉证据仍是 [v0260-manifest.json](screenshots/v0260-manifest.json) 的六张真窗截图。

- **正式安装与真实连接验证（2026-12-28）**：PR [#77](https://github.com/wujiaming88/dsh-creator-studio/pull/77) 合入（main merge `c559db9e0d134b8eab1914ca834f76d24d776ac2`），annotated tag `v0.26.1`；官方 tarball SHA-256 `29a90d7f396ce13f977865f1b5a412ae7831a3992fc37da1383756150ca0af70`，本机已从该 `file:` tarball 恢复正式安装（`application: applied`、version `0.26.1`、无 `src/`，installed dist 哈希与 tag 一致）。
- **真实窗口操作**：在真实 DSH Desktop 窗口对已有主机 `我的远端`（devbox_sg）点击「准备环境并连接」并确认；页面由「未连接」变为「已就绪」「远端运行时已连接」，显示运行中任务无、远端 5 Bot / 0 对话 / 0 创作；远端服务运行 v0.26.1（Node v24.22.3 / DSH 0.4.0-rc.1 / 部署身份 `02dbcd08-67fc-40b9-a131-51c514981bb6` / hostHash `8d218094…`）。连接后本地旧 v0.25 hostHash 固定项已替换为新部署身份与主机摘要，host 配置保存新 deploymentId。
- **边界**：本次只验证配置页准备并连接到「已就绪」及远端快照读取，未点击「用此主机创作」发送消息或创建任务，未发起付费模型调用；页面视觉仍以 v0.26.0 六张截图为准。用户本地库未改动（schema 5 / integrity ok / 5 Bot / 6 Skill / 4 对话 / 3 创作 / pending 0）。

## v0.26.0 统一工作位置 / 远端配置验收 · 隔离真实 DSH Web（2026-12-28）

**结论：通过（候选 0.26.0，官方 DSH Web 0.4.0-rc.1 真实窗口；合成数据与隔离 DSH_HOME / profile）。** 6 张截图均为干净 Chrome 无痕窗口捕获（原 2000×1156，裁去浏览器工具栏与 DSH 外部侧栏后 1629×996；保留雕龙阁侧栏），逐图 SHA-256 见 [v0260-manifest.json](screenshots/v0260-manifest.json)。候选 tarball SHA-256 `22b6241c4eebaaf12ffc41601653f541c16021f9d6fef74d99249798e68e0565`，运行时 `hostHash=f1813eb1b8221eea6412ab943a2070e2d623aaa7d8dcf09e6a8eb99f1767cbc8`、`archiveHash=3d1b6ed551ecb0b4167a79b002370cfa126dd787e6a556c840f9d394b7484bdb`、部署身份 `b05245c4-1569-4316-85ca-655127a1b2b6`。

- **环境与原因**：与 v0.25.0 相同，DSH Desktop 0.4.0-rc.1 不挂载浏览器版“远程连接 / 配对批准”设置，因此用官方 CLI 启动隔离 `DSH_HOME` / `DSH_PROFILE_DIR` 的真实 DSH Web，在隔离 profile 通过官方 `plugin` 安装候选 tarball；本地库为新 seed 的合成 profile。远端主机是项目既有的 `devbox_sg` 隔离测试根（仅合成验收 Bot / Session，不含用户数据），通过配置页显式准备并启动了精确 `v0.26.0` 运行时；该测试根此前保留过 v0.25.0 运行时身份缓存，验收时只清除了隔离测试状态目录中的旧 hostHash 固定项，以允许新的运行时身份被重新固定。
- **真实交互已验证**：① 统一外壳侧栏只有 **创作 / Bot / Skill / 远端**，顶部「本地创作 / 远端创作」横条与独立远端页面均不存在；② 创作页上下文条最左为「工作位置」紧凑弹层，展开可见「此计算机 / SSH 2 台已保存主机（devbox_sg 已就绪、GPU 实验机 未连接）/ 管理远端…」；③ 本地 textarea 输入未发送草稿后切到远端 GPU 未连接引导页，再切回「此计算机」，草稿仍在；④ 侧栏「远端」配置页显示当前主机、连接 / 准备环境并连接 / 用此主机创作 / 更新 / 断开引导、已保存主机、SSH 自动发现、默认折叠的技术信息；通过配置页显式准备并连接后状态为「已就绪」；⑤ 点击「用此主机创作」进入与本地相同的创作页：同一标题 / 上下文条 / 消息流 / composer / 任务入口；远端会话显示工作位置 SSH · devbox_sg、Bot、模型、Skill 与 Preset；⑥ 打开共享「任务与交付」Drawer，展开 `outputs/proof.txt` 并实际预览到继续修改后的 `v2` 正文（278 B）。
- **发现并修复的 UX 问题**：真窗首次点击「准备环境并连接」时，远端准备在后台继续进行但本地客户端 30 秒请求超时先返回了笼统的“无法读取远端响应”；已将 `prepare` / `start` / `upgrade` / `deploy` / `connect` 的客户端超时分别延长（prepare 15 分钟、upgrade 10 分钟、start/deploy 3 分钟、connect 60 秒），并保留原有超时错误与结果未知语义。该修复后定向 API 测试与最终完整 verify 通过；截图与上述真窗操作在延长超时前捕获，该改动只影响请求超时，不改变页面结构或视觉；未在真窗重跑一次超过 30 秒的完整慢速初始化，因此长耗时分支由代码与自动化覆盖。
- **未在最终真窗逐项手测的边界**：手动新增主机 / 已有受信服务表单提交、SSH 自动发现列表中的“添加此主机”、远端 Bot 从本机模板部署、停止 / 清空队列 / 放弃的确认、新建对话 / 模型 / Preset 修改、下载文件（避免写入用户 Downloads）、窄屏 / 深色 / 读屏全流程；这些由新增与既有自动化（含真实 HTTP / 状态机测试）覆盖，旧 v0.25.0 真窗仅对旧 UI 的远端 Bot / 交付做过部分验证，不能直接当作 v0.26.0 已手测。
- **清理**：验收后关闭本次 Chrome 窗口、停止隔离 DSH Web 与 devbox 测试服务，并删除本机隔离 `DSH_HOME` / profile / 登录日志与候选临时目录；devbox 测试根保留（含 v0.26.0 测试运行时与合成数据，不含凭据），用户本地库与正式安装未参与验收。
- **正式发布与安装（2026-12-28）**：PR [#75](https://github.com/wujiaming88/dsh-creator-studio/pull/75) 已合并（main merge `6b16fc5d54d7b83579f9f97fa59d3eaa4710c4f7`，两份 CI `verify` 通过），annotated tag `v0.26.0`；`pnpm release:pack v0.26.0` 生成官方 tarball SHA-256 `d86d74f26419438100bbea459d9e970ac87c9786ba838b080d9966d880f6da43`，本机 desktop profile 已从该 `file:` tarball 恢复正式安装（`application: applied`、version `0.26.0`、无 `src/`，installed dist 哈希与 tag 一致）。最终真窗截图与操作来自超时修复前候选 0.26.0；最终官方包只额外包含 `prepare` / `start` / `upgrade` / `deploy` / `connect` 的客户端超时延长与测试竞态修复，不改变页面结构或视觉，未在正式安装后重跑真窗。

以下 v0.25.0 及更早截图只作历史，不是 v0.26.0 的证据。

## v0.25.0 独立功能验收 · 隔离真实 DSH Web（2026-12-28）

**结论：通过（候选 0.25.0，官方 DSH Web 0.4.0-rc.1 真实窗口；合成数据与隔离 DSH_HOME）。** 本次没有用户私人数据或媒体调用。证据为独立 Chrome 无痕窗口截图（原 2000×1156，裁去浏览器工具栏与 DSH 外部侧栏后 1629×996；保留雕龙阁插件侧栏），逐图 SHA-256 见 [v0250-manifest.json](screenshots/v0250-manifest.json)。

- **环境与原因**：DSH Desktop 0.4.0-rc.1 的客户端在 `dshDesktop` 中跳过浏览器版的“远程连接 / 配对批准”设置（源码 `client-remote-connection/src/client/index.ts`），因此不能像浏览器 Host 一样从 Desktop 设置登录独立 Chrome。使用本机官方 DSH CLI 以隔离 `DSH_HOME` 启动真实 `web`（`--no-open --host 127.0.0.1 --port 0`），在隔离 profile 用官方 `plugin` 安装候选 tarball；合成本地库仅含种子数据，远端测试根仅含项目自有的验收 Bot / Session。未加载或修改日常用户库。
- **真实交互已验证**：① 「本地创作 / 远端创作」两个独立入口切换，本地 textarea 输入未发送草稿后切到远端再切回，草稿仍在；② 远端受管主机（系统 SSH 别名 `devbox_sg`，已有测试根）通过页面“连接并预检”，状态显示“已就绪”；③ “远端 Bot”页显示远端种子 Bot 与显式部署的「文本闭环验收 Bot」及来源版本 / 哈希；④ “创作”页打开已完成真实远端会话，显示首条用户请求、任务书保存回复、完成回复与“任务与交付 · 已完成 · 1”，Bot / 模型选择器已锁定；⑤ 打开远端任务与交付 Drawer，显示任务书、清单与 278 字节 `proof.txt`（预览 / 下载链接）；⑥ 实际打开预览 Modal，显示继续修改后的 `v2` 正文。
- **未逐项实机点击的边界**：真实窗口未发送新的模型消息，未逐一点击停止 / 清空队列 / 放弃 / 审批 / 继续修改或下载文件（避免向用户 Downloads 写入）；这些由 938 项自动化、确定性真实 HTTP 链路与 Ark CLI 核心闭环覆盖。未在真实窗口验收窄屏 / 深色 / 读屏全流程；仅观察浅色 1629×996 裁剪画面。
- **清理**：验收会话关闭后将停止隔离远端测试服务、关闭本次验收 Chrome 窗口、终止隔离 DSH Web 并移除本机临时 DSH_HOME / 登录日志（其中仅合成数据与临时本地令牌）；devbox 测试根留作复验，不含测试凭据。

以下 v0.24.1 与更早截图只作历史，不是新增远端功能的证据。

## v0.24.1 DSH 0.4 适配验收

**候选结论：有条件通过（当前 DSH 0.4.0-rc.1 真实窗口 + 全量自动化）。** 本次不修改页面实现与视觉；按 [DESIGN.md](../DESIGN.md) 的暖纸墨绿 / 原生 Select / 唯一 composer / 三项导航规范复核加载与既有界面。旧库被正确沿用，创作页读取原有会话和已完成任务（19 个交付文件），Bot / Skill 三页均加载；Bot 列表保留 5 个，Skill 库保留 6 个及用户 stable v3 的链接深读。Bot 编辑显示领域 Bot 已选 0/6、Harness 已选 3/6；实时模型服务菜单列出 DeepSeek API / DeepSeek Account / ark / Ark Agent Plan，preset 菜单列出宿主目录。取消编辑未保存，未发送模型消息；5 张业务表逐行与验收前备份一致，integrity ok。

**宿主边界**：当前 DSH 把标准模式和创造模式标为「不可用」，PTC / 聊天 / 极简可选；插件如实禁用，未自动切换既有 Harness 的 standard 配置，未运行付费会话验证。此项是宿主 preset 目录的 broken 状态，不应以更改 Bot 或版本豁免掩盖；官方安装后须再次复核。历史 v0.24.0 图仅是布局参考，不是本次 DSH 0.4 的真窗证据。

验收范围为插件入口、创作 / Bot / Skill 页、Bot 编辑与实时模型目录、已有数据 / 会话读取；不发送模型消息、不修改 Bot / Skill，不将付费执行、媒体、附件、MemOS、待回答或归档 / 删除说成已手测。

以下为 v0.24.0 及更早的历史记录。

> **当前（v0.24.0 · 彻底移除两个旧内置 Skill）：官方 v0.24.0 包真实窗口验收已通过（2026-12-27）。** 当前四张 2193×1557 截图与逐图哈希见 [v0240-manifest.json](screenshots/v0240-manifest.json)；自动化 / 静态见 [TESTING.md](TESTING.md) 的 v0.24.0 段。v0.24.0 不改界面布局，只移除「B 站视频策划」「审稿红线」并清理旧 v5 库绑定；官方包验证了 Skill 库 6/6、领域 Bot 编辑 0/6、Agent Harness研究员编辑 3/6 与合成对话 Skill 未绑定。v0.23.0 及更早（含 [v0230-manifest.json](screenshots/v0230-manifest.json)、[v0221-manifest.json](screenshots/v0221-manifest.json)、[v0210-manifest.json](screenshots/v0210-manifest.json)、[v0200-manifest.json](screenshots/v0200-manifest.json)）是 **历史记录**，不能当作 v0.24.0 的当前证据。

## v0.24.0 彻底移除两个旧内置 Skill · 官方包真窗验收（2026-12-27）

**当前结论：通过（官方 v0.24.0 包 + 真实窗口 + 自动化）；窗口只读，未发送模型消息。** 官方 v0.24.0 包安装后在真实 DSH Desktop 窗口验证：旧 v5 live 库自动从 8 Skill 迁移为 6 Skill 并清空四个领域 Bot 的旧绑定；Skill 库计数 6/6 且不再出现「B 站视频策划」「审稿红线」；领域 Bot 编辑显示已选 0/6，Agent Harness研究员编辑显示已选 3/6；合成对话上下文条显示 Skill 未绑定。自动化 / 静态：`pnpm verify` exit 0（2026-12-27；42 files / 383 tests；statements 96.94% / branches 90.35% / functions 98.34% / lines 98.74%；design contract 7/7；Promptfoo 6/6 / 44 assertions；bench 8 个操作全部通过）；PR [#71](https://github.com/wujiaming88/dsh-creator-studio/pull/71) 的 CI `verify` 通过。完整分项见 [TESTING.md](TESTING.md) 的 v0.24.0 段。

- **官方包与安装**：PR #71 合入 `main` 的合并提交为 `7a5ea9223b1198f8ad83598da084eec637c2f40c`，annotated tag `v0.24.0`；`pnpm release:pack v0.24.0` 生成官方 tarball `.releases/v0.24.0/wujiaming88-dsh-creator-studio-0.24.0.tgz`，SHA-256 `bb6cf7a18e11419ffb653073a62beebb000df0ffb93f8c0a7a954564963a5fbf`。通过 `plugin_manager install_bundle` 从 v0.23.0 升级官方 tarball，返回 `application: applied` / version `0.24.0`；desktop profile 依赖指向该官方 `file:` tarball，安装目录为真实目录、版本 `0.24.0`、无 `src/`；installed `dist/index.js` / `dist/client.js` 与仓库构建 SHA-256 一致（`d5a6edd2a670f244abe2f15e4e19f85d1876a9169fbfc3c17cd2c378fd1e88b3` / `2b49a833b1eac6a2d715a81999bce5a80e23f57862755b88f906df61087ab29d`）。
- **真实窗口通过项（浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557；裁掉 DSH 外部侧栏后 2193×1557）**：
  1. **Skill 库 6/6**：官方 v0.24.0 包打开后，Skill 页列表为「AI 技术深读 · 小红书图文」「小红书发布合规与限流应对」「图像生成」「视频生成」「音频生成」「3D 生成」；「B 站视频策划」「审稿红线」不再出现；当前选中的 AI 技术深读为 v3 stable（用户改名版本保留），删除按钮因仍被 Agent Harness研究员使用而禁用。
  2. **领域 Bot 编辑 0/6**：打开「大模型研究」编辑，Skill 计数显示 **已选 0 / 6**，6 个现有 Skill 均未勾选，无两个旧 Skill；取消，未保存。live 中另外三个领域 Bot 同样为空，见 live 数据。
  3. **Agent Harness研究员编辑 3/6**：编辑弹窗显示 **已选 3 / 6**，勾选 AI 技术深读、小红书发布合规与图像生成；视频生成等未勾选，无两个旧 Skill；取消，未保存。
  4. **合成对话上下文**：恢复并切到合成对话「上下文工程 · 真实窗口验收」（`conversation_54a6aef7facc`），上下文条显示 Bot 大模型研究 / Skill **未绑定**；消息与 composer 保持可见，未发送消息。
- **live 数据**：验收前备份 `.releases/_tmp/v0240-acceptance/live-before-v0240.db`（SHA-256 `d811f52bcf63e6e854e573ec928fa1b09a342546288f2c84273384acbabc2d6f`，5 Bots / 8 Skills / 2 conversations / 2 creations / 0 pendingAttachments，`user_version = 5`，integrity ok）。官方包首次打开雕龙阁时 `StudioEngine.load` 自动删除 `skill-bilibili-plan` / `skill-review-gate` 两个 Skill 并清空 4 个领域 Bot 的 `skill-review-gate` 引用，受影响 Bot revision 2→3；Harness 3 个绑定不变且 revision 不变。验收开始时合成对话已归档；通过对话 Drawer 恢复并切到该对话，验收后切回用户原对话 `conversation_9691ae8eee03` 并再次归档合成对话。最终 live 为 **5 Bots / 6 Skills / 2 conversations / 2 creations / 0 pendingAttachments**，`user_version = 5`、`integrity_check = ok`，active 为用户原对话，合成 `archived_at` = `2026-12-27T05:38:23.734Z`；最终一致快照 SHA-256 `1e4432f0988383e178f1366ce6ee1f76df327f3e818ddd0d505742ea1fee99ac`。仅 `conversations.active` / `last_active_at` / `archived_at` 发生 UI 切换更新；两个 creation 与用户原对话标题保留，没有发送模型消息或改写任务书 / 交付字段。
- **归档会话的旧 Skill 挂载缓存**：归档合成会话曾留有 v0.21.0 之前的 `.dsh/skills/review-redlines` 目录与 manifest 中的 `review-redlines` slug（`bilibili-video-plan` 没有 live 会话挂载副本）。这些是由 `syncBotSkills` 生成的文件系统缓存，不在 Studio DB；本次备份 `.releases/_tmp/v0240-acceptance/session-mount-before.tar.gz`（SHA-256 `5b8570555214f59f44132c04d126c458475448d388fc2f033e8fe99feb1d2c03`）后，只移除该目标目录并从 manifest.slugs 移除该 slug，其他历史方法目录保持不动。清理后 live 会话中的两个目标挂载残留为 0；后续恢复仍按既有 signature 对账。
- **截图与复核（4 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0240-create-context.png`、`v0240-skill-library.png`、`v0240-domain-bot-editor.png`、`v0240-harness-bot-editor.png`；逐图状态、fixture、SHA-256 与复核标记见 [v0240-manifest.json](screenshots/v0240-manifest.json)，均为 `official-v0.24.0` 阶段。截图使用合成对话，不含用户真实对话内容；裁剪只去掉 DSH 外部侧栏 `x < 500`。
- **未验证 / 边界**：官方窗口未发送付费模型消息，未在真实窗口手测新建库首次 seed、Skill 上传 / 发布 / 回滚 / 删除、Bot 保存、待确认 / 执行中任务、模型菜单可编辑态、待回答弹窗、归档 / 删除 / 附件 / 媒体 / MemOS 联动及窄屏 / 深色 / 英文 / 键盘与读屏全流程；这些由 jsdom / 引擎测试与静态契约覆盖，不能称为真实窗口手测。只验收桌面宽度（1512×874 点）。**v0.23.0 及更早的自动化 / 官方证据保留为历史，不能当作 v0.24.0 的当前证据。**

## v0.23.0 任务与交付入口迁移 · 官方包真窗验收（2026-12-27，历史记录）

**历史结论：通过（当时官方 v0.23.0 包 + 真实窗口 + 自动化）；窗口只读，未发送模型消息。** 官方 v0.23.0 包安装后在真实 DSH Desktop 窗口验证：主对话不再常驻任务条；顶栏「任务 已完成 1」入口打开右侧「任务与交付」Drawer；任务书预览 Modal 叠在 Drawer 上并在关闭后返回；交付文件默认收起，展开后显示预览 / 下载图标。自动化 / 静态：`pnpm verify` exit 0（2026-12-27；41 files / 380 tests；statements 96.92% / branches 90.31% / functions 98.33% / lines 98.74%；design contract 7/7；Promptfoo 6/6 / 44 assertions；bench 8 个操作全部通过）；PR [#69](https://github.com/wujiaming88/dsh-creator-studio/pull/69) 的 CI `verify` 通过（一次 `brief.submit` p95 波动后重跑通过）。完整分项见 [TESTING.md](TESTING.md) 的 v0.23.0 段。

- **官方包与安装**：PR #69 合入 `main` 的合并提交为 `37a7459a9486259058043981f92c71b1b2357571`，annotated tag `v0.23.0`；`pnpm release:pack v0.23.0` 生成官方 tarball `.releases/v0.23.0/wujiaming88-dsh-creator-studio-0.23.0.tgz`，SHA-256 `0636c3231fb200a173be8e018067ad5537058f507e3f51d3e4843dc4c6dce4fa`。卸下同名候选包后通过 `plugin_manager install_bundle` 安装官方 tarball，返回 `application: applied` / version `0.23.0`；desktop profile 依赖指向该官方 `file:` tarball，安装目录为真实目录、版本 `0.23.0`、无 `src/`；installed `dist/client.js` 与仓库 / 安装包 SHA-256 一致（`2b49a833b1eac6a2d715a81999bce5a80e23f57862755b88f906df61087ab29d`）。
- **真实窗口通过项（浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557；裁掉 DSH 外部侧栏后 2193×1557）**：
  1. **主对话释放空间**：官方 v0.23.0 打开合成验收对话「上下文工程 · 真实窗口验收」（`conversation_54a6aef7facc`）底部，H1 与上下文条不变；主对话不再有常驻任务条，只有消息流与唯一 composer，composer 完整可见。
  2. **顶栏任务入口**：动作区显示「新对话 / 任务 已完成 1 / 对话 / 在 DSH 中打开」；「任务」入口（`book` + 状态 + 交付数）只在有任务时出现，点击打开右侧「任务与交付」Drawer。
  3. **Drawer 内容**：Drawer 显示「任务与交付」标题、任务卡标题「上下文工程简介（已确认）」、「已完成」Badge、「任务书」与默认收起的「交付文件 1」；Drawer 内任务卡不再重复 Bot 头像 / 名称 / 相对时间。
  4. **任务书预览叠层**：点击「任务书」打开只读 Modal（标题「上下文工程简介（已确认）」、副题「任务书 · 大模型研究」、保存时间 / 244 字、安全 Markdown 正文）；Modal 叠在 Drawer 上方，关闭后 Drawer 仍在。
  5. **交付文件**：关闭预览后在 Drawer 内展开「交付文件 1」，显示 `上下文工程简介.md`（4.7 KB）及预览 / 下载图标；Drawer 外的主对话与 composer 保持可见。
  6. **标题换行**：`.cs-drawerBody .cs-taskTitle` 允许任务标题完整换行；官方合成对话标题较短，较长真实标题的换行在候选包窗口复核，未将用户真实对话截图留证。
- **live 数据**：验收前备份 `.releases/_tmp/v0230-acceptance/live-before-v0230.db`（SHA-256 `d1a53743d957edbada50fb9e28019ce7ba0a20116ba1f97b69d2af32ba92cd46`，5 Bots / 8 Skills / 2 conversations / 2 creations / 0 pendingAttachments，`user_version = 5`，integrity ok）。验收开始时合成对话已归档；通过对话 Drawer 恢复并切到该对话，只读验收后切回用户原对话 `conversation_9691ae8eee03` 并在进行中列表再次归档合成对话。最终 live 仍为 5 Bots / 8 Skills / 2 conversations / 2 creations / 0 pendingAttachments，`user_version = 5`、`integrity_check = ok`，active 为用户原对话，合成对话 archived。仅 `conversations.active` / `last_active_at` / `archived_at` 发生 UI 切换更新（合成 `archived_at` 变为 `2026-12-27T05:05:23.653Z`），没有新增 / 删除 / 重命名对话或创作，没有发送模型消息或改写任务书 / 交付字段；最终一致快照 SHA-256 `e6ddf4f480ebfdbff5b21ef8fc623d3f2e15f951fd1e74b31f1104b40ca31fd8`。
- **截图与复核（4 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0230-conversation.png`、`v0230-task-drawer.png`、`v0230-task-brief.png`、`v0230-deliverables.png`；逐图状态、fixture、SHA-256 与复核标记见 [v0230-manifest.json](screenshots/v0230-manifest.json)，均为 `official-v0.23.0` 阶段。截图使用合成对话，不含用户真实对话内容；裁剪只去掉 DSH 外部侧栏 `x < 500`，保留雕龙阁侧栏与主区。
- **未验证 / 边界**：官方窗口未发送付费模型消息，未实际走待确认 / 执行中任务、审阅并开始 / 执行 / 归档 / 删除 / 继续修改；未手测空对话可选态、待确认 / 执行中任务入口、模型菜单可编辑态、窄屏 / 深色 / 英文 / 键盘与读屏全流程、错误态；这些由 jsdom / 引擎测试与静态契约覆盖，不能称为真实窗口手测。只验收桌面宽度（1512×874 点）。

## v0.22.1 创作页 UX/UI 优化 · 官方包真实窗口验收（2026-12-27）

**当时结论：通过（官方 v0.22.1 包 + 真实窗口 + 自动化）；窗口只读，未发送模型消息。** 自动化 / 静态：`pnpm verify` exit 0（2026-12-27；41 files / 378 tests；statements 96.94% / branches 90.27% / functions 98.33% / lines 98.73%；design contract 7/7；Promptfoo 6/6 / 44 assertions；bench 8 个操作全部通过）；PR [#67](https://github.com/wujiaming88/dsh-creator-studio/pull/67) 的 CI `verify` 通过。完整分项见 [TESTING.md](TESTING.md) 的 v0.22.1 / v0.22.0 段。

- **官方包与安装**：PR #67 合入 `main` 的合并提交为 `3d52434ed7dcc450af9f4bec2b8b5d14c0f751db`，annotated tag `v0.22.1`；`pnpm release:pack v0.22.1` 生成官方 tarball `.releases/v0.22.1/wujiaming88-dsh-creator-studio-0.22.1.tgz`，SHA-256 `ef9b47fdfd7d3910b5312326ccc4256b960a7b90636546020c45a0da90e09e2f`。`plugin_manager install_bundle` 返回 `application: applied` / version `0.22.1`；desktop profile 依赖指向该官方 `file:` tarball，安装目录为真实目录、版本 `0.22.1`、无 `src/`；installed `dist/client.js` 与仓库 / 安装包 SHA-256 一致（`50878a708f7a50714efaa561513363c9e2ba39fd8aec93ea027b429713d67240`）。
- **v0.22.1 的改动与 v0.22.0 tag**：v0.22.1 在 `.cs-mainChatLog` 上增加 `overflow-x: hidden`，并加 design-contract 回归断言；不改数据库、动作、工具、Prompt 或模型路由。v0.22.0 的官方 tag / tarball 保留且不移动；v0.22.0 功能已包含在 v0.22.1 中，v0.22.1 为当时证据。
- **真实窗口通过项（浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557；裁掉 DSH 外部侧栏后 2193×1557）**：
  1. **创作页标题与上下文条**：官方 v0.22.1 打开合成验收对话「上下文工程 · 真实窗口验收」（`conversation_54a6aef7facc`），H1 显示手动对话标题，上下文条显示 Bot 大模型研究 / 模型 跟随 DSH 默认模型 / Skill 1 个；「新对话 / 对话 / 在 DSH 中打开」保留。
  2. **Skill 摘要**：点击「查看已绑定 Skill：1 个」展开浮层，列出「审稿红线」与简短说明；折叠后关闭。
  3. **任务条与交付**：「当前任务」条常驻 composer 上方，显示「上下文工程简介（已确认）」「已完成」「任务书」「交付文件 1」；交付文件默认收起；展开后显示 `上下文工程简介.md`（4.7 KB）及预览 / 下载图标，composer 仍完整可见。
  4. **消息与 composer**：助手正文直接排在纸面、无白色边框卡；连续助手身份只显示一次，用户气泡无「你」；composer 只保留 textarea、附件、按需清空与发送。
  5. **标题下的灰色细边（非缺陷）**：长对话自动滚到底部时，上一条用户消息气泡的上半部滚出视口，只露出底部数像素的圆角边缘，外观像一条横条。DOM 实测 `.cs-mainChatLog` 为 `overflow-x: hidden`、`overflow-y: auto`、`scrollWidth = clientWidth = 1012`、`scrollLeft = 0`，未发现可水平滚动的插件元素；滚动到非底部位置灰色细边消失。因此这是消息气泡的正常裁切，不是横向滚动条；v0.22.1 的 `overflow-x: hidden` 保留为防溢出加固。
- **live 数据**：验收前备份 `.releases/_tmp/v0220-official/live-before-official.db`（SHA-256 `2f319212c3fd0b397811038c981f46fc41a79665139f07d958b4540a66c743f5`，5 Bots / 8 Skills / 2 conversations / 2 creations / 0 pendingAttachments，`user_version = 5`，integrity ok）。截图通过 UI 切到合成对话，验收后经 Drawer 切回用户原对话 `conversation_9691ae8eee03`；最终 live 仍为 5 Bots / 8 Skills / 2 conversations / 2 creations / 0 pendingAttachments，`user_version = 5`、`integrity_check = ok`。只发生 `conversations.active` / `last_active_at` 的切换更新，没有新增 / 删除 / 重命名对话或创作，没有发送模型消息或改写任务书 / 交付。
- **截图与复核（3 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0221-conversation.png`、`v0221-skill-summary.png`、`v0221-deliverables.png`；逐图状态、fixture、SHA-256 与复核标记见 [v0221-manifest.json](screenshots/v0221-manifest.json)，均为 `official-v0.22.1` 阶段。截图使用合成对话，不含用户真实对话内容；裁剪只去掉 DSH 外部侧栏 `x < 500`，保留雕龙阁侧栏与主区。
- **未验证 / 边界**：官方窗口未发送付费模型消息，未实际走任务书确认 / 执行 / 归档 / 删除 / 继续修改；未手测空对话可选态、待确认 / 执行中任务条、模型菜单可编辑态、窄屏 / 深色 / 英文 / 键盘与读屏全流程、错误态；这些由 jsdom / 引擎测试与静态契约覆盖，不能称为真实窗口手测。

## v0.22.0 创作页 UX/UI 优化（2026-12-27，v0.22.1 的前序版本）

**v0.22.0 功能已并入 v0.22.1 官方包验收；该 tag 不再作为当前证据。** v0.22.0 重排创作页标题层级、上下文条、去卡片化消息、常驻任务条、限高交付列表与精简 composer；其官方 tag / tarball 保留（PR #66，合并 `48a4f568353a2a94529bda29696384d53474ac90`，tarball SHA-256 `5cae1e36e05ea26161e3ad10d0a6ca54c101b6b009ec9aef20afbc27196b3f98`）。官方 v0.22.0 包验收中发现标题下灰色边缘的假阳性滚动条疑点，后续在 v0.22.1 中复核为上一用户气泡底部裁切并加 `overflow-x: hidden` 加固；自动化 / 静态与真窗最终记录以 v0.22.1 段为准。

## v0.21.0 内置 Skill / Bot 精简与补入 · 官方包真实窗口验收（2026-12-26，历史记录）

**当时结论：通过（官方 v0.21.0 包 + 真实窗口 + 自动化）；窗口操作只读，未发送模型消息。** 自动化 / 静态：`pnpm verify` exit 0（2026-12-26；41 files / 375 tests；statements 96.93% / branches 90.26% / functions 98.32% / lines 98.73%；Promptfoo 6/6 / 44 assertions；bench 8 个操作全部通过）；PR CI `verify` 通过。完整记录见 [TESTING.md](TESTING.md) 的 v0.21.0 段。

- **官方包与安装**：PR [#64](https://github.com/wujiaming88/dsh-creator-studio/pull/64) 合入 `main` 的合并提交为 `c760bbd731da31606c41b25f1e19765235e783d7`，annotated tag `v0.21.0`；`pnpm release:pack v0.21.0` 生成官方 tarball `.releases/v0.21.0/wujiaming88-dsh-creator-studio-0.21.0.tgz`（SHA-256 `7225f88ac0afa5992bd1840c9eff1f758bf063e80319565f7d3ba5895dd3ab07`）。`plugin_manager install_bundle` 返回 `application: applied` / version `0.21.0`；desktop profile 依赖指向该官方 `file:` tarball，安装目录为真实目录、版本 `0.21.0`、无 `src/`。安装后重新启用插件，侧栏出现「雕龙阁」入口。
- **候选阶段（仅背景，不是最终证据）**：正式发布前用 `5ccff4a` 的候选 tarball（SHA-256 同为 `7225f88a…3ab07`）验证 fresh seed 为 5 Bots / 8 Skills，真实窗口显示 Skill 8 / 8、选中「链接深读 · 小红书图文」为 v1 stable / 4 个文件，Agent Harness研究员编辑为 已选 3 / 8。候选截图只留在 `/tmp/cs-v0210-verification/candidate2/`，**未纳入仓库，也不是 v0.21.0 官方证据**；之后从清理前备份恢复 live，再执行正式清理与官方验收。
- **live 清理（用户授权）**：插件停用且确认无 DB 句柄后，先 SQLite `.backup` 备份到 `/tmp/cs-v0210-verification/live-before-cleanup/studio.db`（SHA-256 `6f4b666cf978093813977514bb0f356981b633d877a27aca6c301c2ddaf59521`，integrity ok，`user_version = 5`，5 Bots / 15 Skills / 2 conversations / 1 creation / 0 pendingAttachments）。随后用当前 `main` 源码的 `StudioEngine.dispatch` 依次执行 `role.save`（只改 `skillIds`）和 `skill.delete`，没有直接改写业务行：移除 `source-check`、`editorial-structure`、`xiaohongshu-voice`、`xiaohongshu-note-format`、`x-thread-format`、`cover-brief`、`video-storyboard` 7 个 Skill；4 个领域 Bot 只保留 `review-redlines`，Agent Harness研究员保留 `xhs-publish-guard`、`xhs-deep-read`、`image-generation`。清理后 **5 Bots / 8 Skills / 2 conversations / 1 creation / 0 pendingAttachments、`user_version = 5`、`integrity_check = ok`**，0 个悬空 Skill 引用、0 个退役 Skill 残留；DB SHA-256 `5ca91fd99bb17c485d745a5aa23d2f309f1693d52549c054abfbd3c0828cd3d2`。两条对话（`conversation_9691ae8eee03`、`conversation_54a6aef7facc`）、一条创作（`creation_d79950f24a98`）与任务书均保留，`model_override` 全为空；活动对话仍为 `conversation_9691ae8eee03` / `role-cloud-native`。
- **真实窗口通过项（浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557；裁剪掉 DSH 外部侧栏后 2193×1557）**：
  1. **Skill 库（8 / 8）**：官方包打开清理后的 live，Skill 页显示 **8 / 8**，列表只有「链接深读 · 小红书图文」「小红书发布合规与限流应对」「B 站视频策划」「审稿红线」「图像生成」「视频生成」「音频生成」「3D 生成」8 项，7 个退役 Skill 不再出现。选中「链接深读 · 小红书图文」显示 **v1 stable**、分类「写作」和 **4 个文件**：`SKILL.md`、`references/deep-reading-workbench.md`、`references/image-and-copy-spec.md`、`scripts/check_package.py`。
  2. **Bot 列表（5 个）**：Bot 页显示 4 个领域 Bot 与 Agent Harness研究员；Agent Harness 卡片显示 `deepseek-v4-1-flash-261214 · ark · Max`。
  3. **默认绑定清理**：打开「大模型研究」编辑显示 **已选 1 / 8**；AX 树确认审稿红线 `=1`，链接深读、小红书发布合规与限流应对、B 站视频策划均 `=0`。取消，未保存。
  4. **Agent Harness 默认绑定**：打开「Agent Harness研究员」编辑显示 **已选 3 / 8**；AX 树确认「链接深读 · 小红书图文」`=1`、「小红书发布合规与限流应对」`=1`、「图像生成」`=1`，审稿红线与 B 站视频策划 `=0`。截图可见前两枚勾选与 3 / 8 计数；第三枚图像生成由同一窗口 AX 树确认，截图视区未显示。其后滚动查看 Skill 区并取消，未保存。
  5. **未写入**：官方窗口验收后 live 仍为 5 Bots / 8 Skills / 2 conversations / 1 creation / 0 pendingAttachments，`integrity_check = ok`，DB SHA-256 仍为 `5ca91f…cd3d2`；`model_override` 全为空，未删除对话 / 创作，未发送模型消息、未调用媒体。
- **截图与复核（5 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0210-skill-library.png`、`v0210-bots.png`、`v0210-domain-bot-editor.png`、`v0210-agent-harness-editor.png`、`v0210-agent-harness-editor-skills.png`。逐图状态、fixture、SHA-256 与复核标记见 [v0210-manifest.json](screenshots/v0210-manifest.json)，均为官方 v0.21.0 包 `official-v0.21.0` 阶段；裁剪统一为 CUA 原始 2693×1557 裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` → 2193×1557，不拉伸。截图只含雕龙阁区域、Bot / Skill 名称、说明与文件树，不含 DSH 私人会话列表、账号、手机号、凭据或聊天消息。
- **未验证 / 边界**：未发送付费模型消息，未实际运行任务书 / 执行 / 媒体 / 附件 / MemOS / Skill A-B / Skill 同步；未手测窄屏 / 深色 / 英文 / 键盘与读屏全流程、错误态、归档 / 删除 / 恢复 / 下载保存。live 原本已有 `xhs-deep-read` 与 Agent Harness研究员，官方窗口没有另行构造缺少它们的库；`ensureXhsDeepReadSkill` / `ensureAgentHarnessRole` 的旧库补齐与同 ID / slug / 名称保留用户版本由自动化测试覆盖。

## v0.20.0 composer 会话模型 / Skill · 官方包真实窗口验收（2026-12-26，历史记录）

**历史结论：通过（官方 v0.20.0 包 + 真实窗口 + 自动化）；未发送模型消息。** 自动化 / 静态：`pnpm verify` exit 0（2026-12-26；40 files / 371 tests；statements 96.93% / branches 90.26% / functions 98.30% / lines 98.72%；Promptfoo 6/6 / 44 assertions；bench 8 个操作；design contract 6/6）。完整记录见 [TESTING.md](TESTING.md) 的 v0.20.0 段。

- **官方包与安装**：PR [#62](https://github.com/wujiaming88/dsh-creator-studio/pull/62) 合入 `main` 的合并提交为 `85467e63ced3896cc1f1aaa27577d0bcc46e6567`，annotated tag `v0.20.0`；官方 tarball `.releases/v0.20.0/wujiaming88-dsh-creator-studio-0.20.0.tgz`（SHA-256 `954f5978416a0451ffdf67cde0b9cd26a39242a68663625c188a49cd2e191d01`）。`plugin_manager install_bundle` 返回 `application: applied` / version `0.20.0`；desktop profile 依赖指向该官方 `file:` tarball，安装目录为真实目录、版本 `0.20.0`、无 `src/`。官方包在真实 DSH Desktop 0.3.0-rc.4 窗口打开：插件详情显示 `v0.20.0`，组件启用后侧栏出现「雕龙阁」入口。
- **候选阶段（仅作背景，不是最终证据）**：正式发布前曾在临时候选包 `.releases/_tmp/v0200-candidate1/wujiaming88-dsh-creator-studio-0.20.0.tgz`（SHA-256 `9d2df6d945ec71330aedfc311a14ece71af1168dd05af24e05e84423d805d588`）上验证 live v4 自动迁移 v5 与模型 / Skill 交互；验证后停用插件并从迁移前备份恢复 live v4，因此官方包首次打开时 live 库仍是 v4。候选阶段的原始截图只留在 `/tmp/cs-v0200-verification/candidate/`，**未纳入仓库，也不是 v0.20.0 官方证据**。
- **官方包迁移（真实 live 库）**：打开官方包前 live 备份 `/tmp/cs-v0200-verification/live-before/studio.db`（SHA-256 `d1f2a073c659538fa89574566104bf9b33b35f2e897d02bfc48942d5f3a55977`，`user_version = 4`）。打开官方包后自动迁移为 `user_version = 5`、`integrity_check = ok`，保持 **5 Bots / 14 Skills / 2 conversations / 1 creation / 0 pendingAttachments**；迁移后一致性备份 `/tmp/cs-v0200-verification/live-after-official/studio.db`（SHA-256 `74a39aaf5023594fab7d06691480228b9d63bd5e87d74db7ff843c5bc47ec541`）。未直接改写 live DB 业务数据。
- **真实窗口通过项（浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557；裁剪掉 DSH 外部侧栏后 2193×1557）**：
  1. **上下文条**：空 draft 选择「云原生技术」后，composer 显示模型「跟随 DSH 默认模型」与 6 个 Skill chips（来源核查 / 母稿结构 / 小红书语感 / 审稿红线 / 封面简报 / 视频分镜）；切换到「Agent Harness研究员」后显示其默认 `deepseek-v4-1-flash-261214 · Max` 与 3 个 Skill（小红书发布合规与限流应对 / 小红书语感 / 图像生成），证明默认模型 / 推理等级与绑定 Skill 来自 Bot 配置；未选 Bot 时隐藏上下文条由组件回归覆盖。
  2. **模型菜单**：根面板显示当前 `模型` / `推理等级` 与 `Bot 默认：deepseek-v4-1-flash-261214 · Max`；模型子面板首项为「跟随 DSH 默认模型」，并按真实 DSH 目录的 provider 分组（DeepSeek API / DeepSeek Account / ark 等）；推理等级子面板显示「模型默认推理等级」及 Low / Medium / High / Xhigh / Max，当前勾选 Max。面板的返回入口在真实窗口可见；Escape / 方向键 / 焦点管理 / 重试 / 空目录态由 `test/client-composer-model.test.tsx` 的 JS 回归覆盖，不算真实窗口手测。
  3. **会话级修改与持久化**：选择 High 后触发按钮变为 `deepseek-v4-1-flash-261214 · High`，toast「本次会话模型已更新。」；SQLite `conversations.model_override` 存为 `{"mode":"custom","model":{"provider":"ark","model":"deepseek-v4-1-flash-261214","label":"deepseek-v4-1-flash-261214","reasoningEffort":"high","reasoningLabel":"High"}}`。点顶部「刷新工作区」后仍显示 High，toast「已刷新本地工作区。」。Bot 默认未被改写（菜单仍显示 Bot 默认 Max）。
  4. **恢复 Bot 默认与清理**：覆盖状态下根菜单显示「使用 Bot 默认」；点击后触发按钮回到 `deepseek-v4-1-flash-261214 · Max`，SQLite `model_override` 变为 NULL。随后把 Bot 选择切回原来的「云原生技术」，显示「跟随 DSH 默认模型」。最终 live：`user_version = 5`、`integrity_check = ok`、5 Bots / 14 Skills / 2 conversations / 1 creation / 0 pendingAttachments、`model_override` 全为空，活动对话 `conversation_9691ae8eee03` 的 `bot_id = role-cloud-native`。
- **截图与复核（8 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0200-composer-context.png`、`v0200-configured-bot.png`、`v0200-model-menu.png`、`v0200-model-options.png`、`v0200-reasoning-options.png`、`v0200-model-override.png`、`v0200-model-override-refreshed.png`、`v0200-model-reset.png`。逐图状态、数据来源、SHA-256 与复核标记见 [v0200-manifest.json](screenshots/v0200-manifest.json)，均为官方 v0.20.0 包 `official-v0.20.0` 阶段；裁剪统一为 CUA 原始 2693×1557 裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` → 2193×1557，不拉伸。截图只含雕龙阁区域、空的新对话草稿、Bot / Skill 名称与模型目录，不含 DSH 私人会话列表、账号、手机号或凭据；使用 live 数据，包含用户已有 Bot 名「Agent Harness研究员」及其 3 个 Skill 名称。
- **未验证 / 边界**：官方包窗口未发送任何付费模型消息，未实际验证 High / 自定义 / 显式 DSH 默认 route 的模型输出、恢复会话 / 恢复失败重建 / `creation.execute` 的真实模型调用；这些路径由引擎 / 桥的自动化回归覆盖。未手测模型目录加载中 / 失败 / 重试 / 空目录 / 当前配置不在目录的真实窗口、首条消息后禁用态、键盘 / 读屏 / 窄屏 / 深色 / 英文、归档 / 删除 / 附件 / 媒体 / MemOS / Skill A-B 联动。自动化通过不代表上述真实窗口 / 付费路径已手测。

## v0.19.1 内置审稿 Skill · 真实窗口验收（2026-12-26）

**结论：通过（官方 v0.19.1 包 + 自动化）。** 影响面只有内置 Skill 种子 / 现有 v4 库补齐与随之出现的 Skill / Bot 页面数据；UI 代码、样式、动作未改。下面记录官方包真实窗口的只读核对；未发送模型消息或改动用户数据。

- **自动化 / 静态**：`pnpm verify` exit 0（2026-12-26 20:42；39 files / 351 tests；statements 96.89% / branches 90.06% / functions 98.21% / lines 98.69%；Promptfoo 6/6（44 assertions）；bench 8 个操作；`test/design-contract.test.ts` 6/6）；CI `verify` 两个 job 通过。完整记录见 [TESTING.md](TESTING.md) 的 v0.19.1 段。
- **官方包与安装**：PR #60 合入 main 的合并提交 `ff6db239dc951d4a671cb13e1f0a60822c8d6c19`，annotated tag `v0.19.1`；官方 tarball `.releases/v0.19.1/wujiaming88-dsh-creator-studio-0.19.1.tgz`（SHA-256 `1554ff0cbb33df3accd0401f6c447191698a1fda35bd4ecf0c82fb97193893f7`）；`plugin_manager install_bundle` 返回 `application: applied` / version `0.19.1`；profile 依赖为官方 `file:` tarball，安装目录为真实目录、无 `src/`。
- **fresh seed 真实窗口（官方包）**：用官方包打开临时 fresh v4 seed（4 Bots / 14 Skills / 0 conversation / 0 creation）：
  - Skill 页显示 **14 / 14**，列表包含新内置审稿 Skill「小红书发布合规与限流应对」；选中后显示 **v1 stable**、描述、4 个文件（`SKILL.md`、`references/banned-entities.md`、`references/review-checklist.md`、`references/rewrite-examples.md`）。
  - Bot 页显示 4 个内置领域 Bot；「大模型研究」编辑显示 **已选 6 / 14**，新内置审稿 Skill 的 checkbox 为未选（无障碍树 value `0`），证明它随种子提供但默认不绑定。
  - 截图：[v0191-skill-library.png](screenshots/v0191-skill-library.png)（2193×1557，SHA-256 `2d04a6abf9e0f3af316b335d55d3768ef82a5cf1f1ecb7f652a68e163359e2b1`）；逐图 fixture / 哈希 / 官方包字段见 [v0191-manifest.json](screenshots/v0191-manifest.json)。
- **live existing v4 真实窗口**：在 fresh 切换前，官方包在 live 库确认 Skill 页 14 / 14，新内置审稿 Skill 可选中并展示 4 个文件；Bot 页列出恢复的自定义「Agent Harness研究员」，其编辑显示 **已选 3 / 14**，三个勾选为「小红书发布合规与限流应对」「小红书语感」「图像生成」，模型 `deepseek-v4-1-flash-261214 · ark · Max`。操作为只读查看、取消编辑，未保存、未发送模型消息。
- **数据保护**：临时 fresh seed 前用 SQLite `.backup` 保存 live 到 `/tmp/cs-v0191-verification/live-before-fresh-ui/studio.db`（SHA-256 `f7b43b2fdbb518217a1942d252fc28a785a3dede91c299665981035a41c8670d`，integrity ok，5 Bots / 14 Skills / 2 conversations / 1 creation）。截图后停用插件、移走临时 fresh 库、从该备份恢复并重新启用；最终 DB **5 Bots / 14 Skills / 2 conversations / 1 creation / 0 pendingAttachments、integrity ok、user_version 4**，恢复的 Bot 及原 3 个 Skill 绑定均保留。v0.19.1 仓库截图只使用 fresh seed 的 Skill 页，不包含自定义 Bot 或会话。
- **未验证 / 边界**：v0.19.1 真实窗口只读覆盖 Skill 库和 Bot 列表 / 编辑；未发送模型消息、未执行任务书 / 创作 / 媒体 / 附件 / MemOS / Skill 同步 / A-B。未手测窄屏 / 深色 / 英文 / 键盘与读屏全流程、错误态、`BotQuestionDialog`、归档保护与下载保存；这些沿用 v0.19.0 的未验证边界。自动化和 CI 在 PR 合并前通过；真实窗口影响页复核在合并后以官方包完成（未另建候选包）。

## v0.19.0 Bot 直聊 · 真实窗口验收（2026-12-26，历史全链路）

**结论：通过（真实 DSH 窗口 + 自动化）。** 完整真实模型链路先在由 commit `7d0def258fca18cd05b1c63ac858e58a3fec8a5c` 构建的候选 tarball 上验收（真实模型保存任务书 → 预览 / 审阅编辑 → 确认后同会话执行 → 完成并登记交付 → 预览 → 同会话继续修改）；PR #57 合入后，官方 v0.19.0 tarball 经 `plugin_manager install_bundle` 安装返回 `application: applied`，在官方包重开同一真实会话并继续真实模型 follow-up，完成态、交付文件与修改后的重新登记均正常；另在官方包复核空态未选 Bot、Drawer 与已归档空白对话删除。

- **已通过（自动化 / 静态，详见 [TESTING.md](TESTING.md) 的 v0.19.0 段）**：`pnpm verify` **exit 0**（2026-12-26 19:11）——**38 test files / 346 tests 全部通过**（含 `test/design-contract.test.ts` 6/6），coverage 为 **statements 96.88% / branches 90.05% / functions 98.20% / lines 98.69%**；`pnpm typecheck`、`pnpm build`；Promptfoo 6/6（44 assertions）；bench 8 个操作通过；`test/design-contract.test.ts` 6 个 v0.19 静态契约用例（version 0.19.0、DESIGN frontmatter、README / DESIGN / AGENTS / USAGE 的「Bot 直聊」、fresh-only v4 五表、7 工具 / 24 动作、composer 必选 Bot 与锁定、任务书审阅 / 归档 / 删除确认 / 对话 Drawer / UI 约束、`docs/MAIN-BOT.md` 与 `docs/MULTI-TASK.md` 不存在）。
- **真实窗口通过项**（环境：DSH Desktop 0.3.0-rc.4 / macOS / 浅色 / 简体中文 / 1512×874 点窗口，CUA 原始 2693×1557）：
  1. **必选 Bot 与锁定**：空态 composer 只有一处输入；未选 Bot 时「发送」禁用，提示「请先在下方选择 Bot，再开始对话。」；选择「大模型研究」发送合成请求后建立真实 DSH 原生会话，Bot 选择器禁用并解释锁定；之后所有消息、任务书、执行、完成与继续修改都在同一会话（`conversation_54a6aef7facc` / session `creator-studio-7e457b95-43ea-490c-a04d-630684cf4e59` / `creation_d79950f24a98`）。
  2. **任务书与同会话执行**：真实模型保存《上下文工程简介》→ 任务卡「任务与交付 / 待确认」，有「预览任务书」「审阅并开始」；打开任务书预览 Modal 与「审阅任务书」Modal；编辑标题为「上下文工程简介（已确认）」后点击「开始创作」，同会话进入「执行中」；真实模型完成并登记 `上下文工程简介.md`，任务卡「已完成」，显示 1 个交付文件（4.5 KB）。
  3. **交付预览与继续修改**：打开 `上下文工程简介.md` 预览 Modal，Markdown 标题与正文正常渲染，有「下载文件」「关闭」；同会话发送继续修改，Bot 在原文件末尾追加 3 条「一分钟上手清单」（4.7 KB）并重新登记同一文件，任务卡保持已完成、同一 creation。
  4. **对话生命周期**：在 Drawer 中对验收对话 inline 重命名为「上下文工程 · 真实窗口验收」并看到「对话已重命名。」；归档后当前会话回到空态、「进行中 0 / 已归档 1」；「已归档」分段有恢复 / 删除按钮；恢复后不自动选中，切回进行中并选择后原完成状态、文件与交付仍在；新建空白 placeholder 显示「尚未选择 Bot」且发送禁用；归档并删除该空白对话时 ConfirmDialog 文案为「将删除「新对话」的雕龙阁对话记录及其任务记录；DSH 原生会话和附件不会被删除。」，确认后提示「对话已删除。」，正式验收对话未被删除。候选阶段还验证了预览 / 审阅编辑前状态与执行中状态（见 manifest 的 `packageStage`）。
  5. **官方包复核**：安装官方 tarball 后重开同一会话，已完成卡片 / 4.7 KB 交付文件仍在；官方包上发送真实模型 follow-up（只把清单第 3 条「标清来源和日期」改为「标清来源」，其余不变、重新登记同一文件），Bot 回复「已按要求只改一处…现已更新并重新登记同一文件」，任务卡仍「已完成」且同一文件为 4.7 KB；官方包中再次打开交付预览与对话 Drawer，并验证空态未选 Bot、空白对话归档 / 删除。
- **官方包与安装**：PR [#57](https://github.com/wujiaming88/dsh-creator-studio/pull/57) 合入 `main` 的合并提交为 `667b2bc3bf6df0c8722470195fefd49cc9c3d76f`，annotated tag `v0.19.0` 指向该提交；`pnpm release:pack v0.19.0` 生成 `.releases/v0.19.0/wujiaming88-dsh-creator-studio-0.19.0.tgz`，SHA-256 `2361387401b9384b3c842855653a836acab6126c3c9a9afe0c6166fd53ceb487`。`plugin_manager install_bundle` 返回 `application: applied` / version `0.19.0`；desktop profile 依赖为官方 `file:` tarball，安装目录是真实目录、版本 `0.19.0`、无 `src/`；`dist/index.js` SHA-256 `bd68824a3d679357a466e05bb41df275e75591a3c4bda066b7944318d2c9da7c` 与 `dist/client.js` SHA-256 `400ce08b0caafd302ac029f016042fd8d7399b9ddc3c0e596021311193aa7cff` 均与工作树构建一致。
- **数据与备份**：按用户授权清理旧数据并 fresh-only。升级前用 SQLite `.backup` 备份旧 v3 live 库到 `/tmp/cs-v0190-verification/live-before/studio.db`（SHA-256 `66d9b99fe25d10db19e1fd2888a46801521239ed9cd0abe42cadce50911724aa`，integrity ok，`user_version = 3`，4 Bots / 13 Skills / 0 conversations / 0 creations），原活动库移入 `/tmp/cs-v0190-verification/live-v3-active`；新版首次打开自动创建 fresh v4 seed（5 张表，4 Bots / 13 Skills / 0 初始对话）。验收后在 live 保留 1 条真实模型验收会话及其 1 个 creation / 1 个交付文件（公开合成内容）；没有在旧 v3 库上执行迁移，也不声称 v3 备份可被 v0.19 读取。
- **截图与复核（9 张，最终 2193×1557 PNG，SHA-256 见 manifest）**：`v0190-create-empty.png`（官方）、`v0190-brief-pending.png`（候选）、`v0190-brief-review.png`（候选）、`v0190-executing.png`（候选）、`v0190-completed.png`（官方）、`v0190-artifact-preview.png`（官方）、`v0190-conversation-drawer.png`（官方）、`v0190-archived-drawer.png`（候选）、`v0190-delete-confirm.png`（候选）；逐图状态 / 数据来源 / hash / reviewed 见 [v0190-manifest.json](screenshots/v0190-manifest.json)。裁剪统一为 CUA 原始 2693×1557 裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` → 2193×1557，不拉伸；只含雕龙阁区域与公开合成验收内容，不含 DSH 外部侧栏私人会话、账号或手机号。
- **未验证 / 边界（不能算通过）**：真实窗口未触发 `BotQuestionDialog`（当前 Bot 名、单选 / 多选 / 自定义 / 跳过，由 `test/client-create-chat.test.tsx` 覆盖）；未实测「待确认 / 执行中」的归档保护与「正在回复中」按钮禁用（由 `test/conversations.test.ts` / `test/client-create-chat.test.tsx` 覆盖）；未点击下载保存文件（仅确认预览 Modal 有正确的同源下载链接，保存行为由既有自动化覆盖）；未实测图片 / 文本预览、归档后 artifact 隐藏、附件 / 媒体 / Skill 同步、多模型 / 推理等级路由、MemOS 联动、错误态重试、窄屏 / 深色 / 英文 / 键盘与读屏全流程；未记录精确 token / 费用。完整链路仅在候选包上走完，官方包重开同一会话做 follow-up 与界面复核；两者构建自同一 commit / 相同 dist 哈希。
- 本轮数据为 fresh-only `user_version = 4`（5 表）；没有在旧 v3 live 库上执行迁移。

## 历史验收记录（≤v0.18，仅存档，不代表当前版本）

> 以下 v0.18.1 及更早章节、截图与 manifest 保留当时的事实；其中主 Bot / 平台 / 工作台、旧版本号与旧哈希都不代表 v0.19.0。旧 manifest 与哈希事实不改写。v0.19.0 的验收记录见本文件顶部。



环境：DSH Desktop `0.3.0-rc.4` / macOS / 浅色 / 简体中文。v0.17.3 只修复文件预览弹窗底部「下载文件」与「关闭」的动作布局，主页面视觉基线仍沿用 v0.16.0 的 3 张主窗口 PNG；新增 [v0173-manifest.json](screenshots/v0173-manifest.json)（1 张 2453×1459 真实窗口图）记录修复后的图片预览弹窗。v0.17.2 是任务书 / 执行 prompt 的绑定-only Skill 修复，没有页面、组件、样式或静态界面文案变化；v0.17.0 没有新增页面、组件、样式或静态界面文案，当前界面视觉基线仍沿用 v0.16.0 官方包的 3 张主窗口 PNG；另以 [v017-manifest.json](screenshots/v017-manifest.json) 记录 2 张 v0.17.0 真实窗口行为证据（执行中追加 / 完成态，2453×850 / 2453×950）。v0.16.0 的 3 张主窗口 PNG 来自 1920×975 点窗口（官方 v0.16.0 包，原始 CUA 2873×1459；三张主窗口截图裁掉左侧 DSH 外部侧栏 `(420,0,2873,1459)` 后为 **2453×1459**）；v0.15.0 的 3 张主窗口 PNG + 1 张原生菜单 WebP 辅助图来自 1920×975 点窗口（官方 v0.15.0 包，原始 CUA 2873×1459；三张主窗口截图裁后为 **2453×1459**，原生菜单裁后为 **790×332**）；v0.14.0 的 3 张来自 1512×874 点真实窗口（原始 CUA 截图 2693×1557，裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` 后为 **2193×1557**）；v0.13.8 的 2 张来自 1920×975 点真实窗口（原始 CUA 截图 2873×1459，裁掉左侧 DSH 外部侧栏 `(420,0,2873,1459)` 后为 **2453×1459**）；v0.13.7 的 4 张中，2 张来自 1512×874 点真实窗口的候选包 2（原始 CUA 截图 2693×1557，裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` 后为 **2193×1557**），2 张来自 1920×975 点真实窗口的官方包（原始 CUA 截图 2873×1459，裁掉左侧 DSH 外部侧栏 `(420,0,2873,1459)` 后为 **2453×1459**）；v0.13.6 与 v0.13.4 的共 8 张来自 1920×975 点真实窗口（原始 CUA 截图 2873×1459，裁掉左侧 DSH 外部侧栏 `(420,0,2873,1459)` 后为 **2453×1459**）；历史 v0.13.3 的 5 张也来自 1920×975 点真实窗口（原始 CUA 截图 2873×1459，裁掉左侧 DSH 外部侧栏 `(420,0,2873,1459)` 后为 **2453×1459**）。历史 v0.13.2 的 7 张来自 1512×874 点真实窗口（原始 2693×1557，裁掉 `(486,0,2693,1557)` 后为 2207×1557）；v0.13.1 前 3 张为 2453×1459、chat 为 2105×1621；v0.13.0 使用 2105×1621。不同窗口尺寸均保留真实裁剪，不拉伸。页面验收入口、截图契约与设计规范见 [DESIGN.md](../DESIGN.md)；自动化与真实会话细节见 [TESTING.md](TESTING.md)。v0.16.0 是当前官方真实窗口证据（v0.17.0 无视觉变更沿用）；v0.15.0 是上一组官方真实窗口证据；v0.14.0 是上一组官方真实窗口证据；v0.13.8 是上一组官方真实窗口证据；v0.13.7 的 4 张是窄窗口候选 + 宽窗口官方历史证据；v0.13.6 的 2 张是 1920×975 宽窗口历史证据；v0.13.4 是上一组官方包历史视觉证据；v0.13.3 / v0.13.2 / v0.13.1 / v0.13.0 / v0.12.1 / v0.12.0 / v0.11.0 / v0.10.x 章节保留为历史验收记录。
> **历史（v0.18.1，不代表 v0.19.0）：** v0.18.0 移除「平台」一等概念（导航只剩 创作 / Bot / Skill，平台规范改由可选格式 Skill 承载）；v0.18.1 只清理插件元数据里残留的平台措辞。当前视觉基线为 [v0181-manifest.json](screenshots/v0181-manifest.json) 的 4 张 2193×1557 真实窗口图（创作空态 / Skill 格式列表 / Bot 列表 / Bot 编辑 Skill 多选）；v0.17.3 及更早证据保留为历史基线。

## v0.18.1 移除平台概念后的真实窗口验收（官方 v0.18.1 包）

**结论：通过（官方 v0.18.1 包真实窗口 + 自动化）。** v0.18.0 彻底移除 Platform 对象、页面、导航、选择器、数据字段、动作、快照与 prompt 上下文，原三套预设变为 Skill 库「格式」分类下默认不绑定的可选 Skill；v0.18.1 仅清理插件详情 / locale / DETAIL alt 中残留的「平台 / platform」措辞，功能与数据同 v0.18.0。真实窗口确认：侧栏导航只有「创作 / Bot / Skill」，无「平台」入口；Skill 库 13 / 13 并列出 3 个格式 Skill；「大模型研究」Bot 编辑显示已选 6 / 13，3 个格式 Skill 复选框全未选；创作页为重建后的空态 composer。

- **官方包与安装：** PR #54 合入 `main` 的合并提交为 `7aa7337e0494d4c50fd5ee6ca355ce7d5549bd05`（annotated tag `v0.18.0`，tarball SHA-256 `77802ffe8cc98917d8ba702eeaf5a3ae3231e135c4d11df7beb753b4d5e3388d`）。发布后复查 tarball 发现 `package.json` / `locale` / `docs/DETAIL*.md` 残留 Platform 措辞；按仓库规则不移动已推送 tag，PR #55 合入 `main` 的合并提交为 `83a5f354de55438ba2ff996a06c0dc3a4b6ca571`，annotated tag `v0.18.1` 指向该提交；`.releases/v0.18.1/wujiaming88-dsh-creator-studio-0.18.1.tgz` 的 SHA-256 为 `6a6c26519b9440cee12d72a3f22746f7f8232412e357ceb84111ba38435c9955`。v0.18.1 安装先遇到 desktop profile 的 node_modules 来自 pnpm store v10、DSH 自带 pnpm 11.28.5 要求 v11 的 `ERR_PNPM_UNEXPECTED_STORE`；在 `~/.dsh/profiles/desktop` 用 DSH 自带 pnpm 执行 `install --force` 重新链接依赖后，再次 `plugin_manager install_bundle` 返回 `stage: enable / changed: true / application: applied / version: 0.18.1`（无需重启）。profile 依赖指向该 `file:` tarball，`node_modules/@wujiaming88/dsh-creator-studio` 为真实目录、版本 0.18.1、不含 `src/`，描述与 locale 不含平台措辞；`dsh.profile.bundles` 包含该 bundle。
- **数据备份与重建（用户已同意彻底移除并重建数据）：** 升级前用 SQLite `.backup` 生成一致性副本，保存到 `/Users/bytedance/Workspace/dsh-creator-studio-v0180-db-backup-20261225-232220/studio.db`（另有 live 文件 raw 副本与 WAL / SHM raw 副本）；备份核对 integrity ok、`user_version = 2`，5 bots / 11 skills / 3 channels / 2 creations / 2 main_conversations / 4 jobs / 2 approvals，备份 SHA-256 `070286d588e1b93a0bec407eb78aa15ee0e844a36d5ed76f61e7b8a0ea6e740c`。随后将旧 live DB 三个文件移入同一备份目录的 `retired-studio.db*`，在安装 v0.18.1 后打开真实窗口；新插件自动创建新库：`user_version = 3`、`journal_mode = wal`、integrity ok，7 张表（bots / skills / creations / creation_drafts / main_conversations / main_jobs / main_approvals），**4 bots / 13 skills / 0 creations / 0 drafts / 0 main_conversations / 0 jobs / 0 approvals**。`lsof` 仅 1 个当前 `studio.db` 文件描述符；`~/.dsh/creator-studio/sessions/` 与 `briefs/` 下的旧文件未被删除（新库不再引用它们；DSH 原生会话未删除）。
- **真实窗口与截图（2026-12-25 23:37–23:40，DSH Desktop 0.3.0-rc.4 / macOS / 浅色 / 简体中文 / 1512×874 点窗口）：** 点击侧栏「雕龙阁」打开 v0.18.1；无障碍树的 Studio 导航按钮为「创作 / Bot / Skill 2」，不存在「平台」按钮或页面。创作页显示空态主 Bot composer；Skill 页 13 / 13，列表含「小红书图文格式」「X thread 格式」「B 站视频策划」，分类为「格式」；Bot 页显示 4 个 seed Bot，编辑「大模型研究」后 Skill 区显示「已选 6 / 13」，无障碍树确认三个格式 Skill 复选框 value 均为 0（未绑定），随后取消关闭、未保存。四张截图均为 CUA 原始 2693×1557 裁掉左侧 DSH 外部侧栏 `(500,0,2693,1557)` → 2193×1557；只读操作，未创建模型任务或修改业务数据。
  - [v0181-create.png](screenshots/v0181-create.png) — 创作空态 + 三项导航（SHA-256 `1dae76fdc9e025ccfc75c62e7e33aa97f13104dfddbdf791c6a995e6a571cb96`）
  - [v0181-skill-formats.png](screenshots/v0181-skill-formats.png) — Skill 库 13 / 13 与三个格式 Skill（SHA-256 `ea9400416566a563ae0647d37710ca15b035e4c316381694a1758c400ba9db70`）
  - [v0181-bots.png](screenshots/v0181-bots.png) — 4 个 seed Bot 与三项导航（SHA-256 `f5a0420302c97b88e667164eedcb74adea0bc1107c6a83857efd50fb88216cdd`）
  - [v0181-bot-format-skill.png](screenshots/v0181-bot-format-skill.png) — Bot 编辑「已选 6 / 13」，格式 Skill 未勾选（SHA-256 `a5bdc9abbdced53843b26d0af64506e62c072a8b35c97474e178eafe5c7ea625`）
  - 详细 manifest / 内容复核见 [v0181-manifest.json](screenshots/v0181-manifest.json)。
- **自动化结果（`pnpm verify`，2026-12-25 23:41，含 v0181 截图 manifest / 证据契约）：** 47 files / 518 tests 全部通过；statements 96.86% / branches 90.30% / functions 97.52% / lines 98.65%；Promptfoo 17/17（80 assertions）；bench 8 个操作全部预算通过。v0.18.0 至 v0.18.1 的完整自动化记录见 [TESTING.md](TESTING.md) 的 v0.18.1 / v0.18.0 节；`test/design-contract.test.ts` 锁定无旧 Platform 标识、三项导航、三个格式 Skill 与元数据措辞清理。
- **待改进 / 尚未验证：** 本轮真实窗口只验证页面加载、导航、Skill 库与 Bot 编辑时的可选绑定状态，未在 v0.18.1 上跑新的真实模型任务书 / 执行（绑定格式 Skill 后进入 brief / execution 的链路由 `test/studio.test.ts` 与 prompt 测试覆盖，未调用付费模型）；未重拍窄屏、深色、英文界面；旧的用户 bots / skills / 创作记录已被重建（备份保留在外部目录），仅保留 DSH 原生会话与 briefs 文件。
- **官方发布包：** v0.18.1 tarball 来源为 `main` tag 的干净 worktree 打包（`pnpm release:pack v0.18.1`），本机最终安装来源 / 版本为上述官方 `file:` tarball，不是源码链接或分支临时包。


## v0.17.3 文件预览弹窗底部动作对齐（真实窗口）

**结论：通过（官方 v0.17.3 包真实窗口截图 + 自动化）。** v0.17.3 修复文件预览弹窗底部「下载文件」文字溢出 / 压住右侧「关闭」主按钮的问题。预览弹窗的下载链接不再复用交付列表的 30px 图标下载类 `cs-artifactDownload`，改用共享 `ButtonLink`（`.cs-btn` + `.cs-artifactPreviewDownload`，`flex: 0 0 auto`，图标 15px）；「下载文件」现在是标准带文字的次级按钮，与主按钮「关闭」同高 40px、同圆角 10px、8px 间距并排右对齐，窄窗由 footer 的 `flex-wrap` 整颗换行。`.cs-artifactDownload` 仍只服务清单内图标下载；无 Host / API / 数据变化。

- **真实窗口与截图（2026-12-25 17:10）：** 官方 v0.17.3 包通过 `plugin_manager install_bundle` 安装（`application: applied` / version 0.17.3，无需重启）。在 1920×975 真实 DSH 窗口点击侧栏「雕龙阁」→ 原 Bunny 任务（Agent Harness研究员 / 小红书图文）→ 点击 `01-cover.png` 缩略图打开预览。标题 / 副标题 / 7 页封面图正常；footer「下载文件」图标与文字完整、未与「关闭」重叠或裁切，两按钮同高、8px 间距、右边缘对齐。截图：[v0173-artifact-preview-actions.png](screenshots/v0173-artifact-preview-actions.png)（2453×1459，SHA-256 `7ad5b4087ec4f790a9bc61695fe08dfd6f0c3796cf13410812a85bdfea331594`，manifest [v0173-manifest.json](screenshots/v0173-manifest.json)）；CUA 原始 2873×1459 只裁掉 DSH 外部侧栏 `(420,0,2873,1459)`，图内仅雕龙阁区域。
- **数据 / 连接：** 只读打开既有预览，live Studio 数据保持 5 bots / 11 skills / 3 channels / 1 main_conversation / 4 completed jobs / 2 approvals / 2 creations，integrity ok、journal_mode wal；`lsof` 当前 studio.db 1 个 fd（78u），旧 v0.17.0 遗留的 4 个 unlinked fd 等下次 DSH 重启回收；未新建真实模型任务、未写 live 数据。
- **自动化结果（`pnpm verify`，2026-12-25 17:07）：** 48 files / 523 tests 全部通过；statements 96.91% / branches 90.32% / functions 97.60% / lines 98.68%；Promptfoo 17/17（76 assertions）；bench 全部预算通过。回退源码的最终用例 5 failed / 24 passed；修复后通过。`docs/COMPONENTS.md` 补充 `ButtonLink` 组件契约，`test/ui-kit-contract.test.ts` / `test/design-contract.test.ts` 锁定。详见 [TESTING.md](TESTING.md) 的 v0.17.3 节。
- **官方发布包：** PR #52 合入 `main` 的合并提交为 `3e1752b41acc27ff8ec19c576a6c3f3d86753f2c`，annotated tag `v0.17.3` 指向该提交；`.releases/v0.17.3/wujiaming88-dsh-creator-studio-0.17.3.tgz` 的 SHA-256 为 `a947167b825263053a4a2478c32c6874578eadf2e8b61a54629594259cdebb0f`；profile 依赖指向该 `file:` tarball，`node_modules` 版本 0.17.3 且不含 `src/`。
- **未验证 / 边界：** 未在窄屏真机 / 移动端重拍弹窗（CSS `flex-wrap` 负责整颗换行；主截图是 1920×975）；只改变 footer 两个动作的呈现，未在真实窗口点击下载（链接 `href` / `download` 由既有单测校验），未触及 Host / 数据结构。

## v0.17.2 任务书 / 执行会话只使用 Bot 实际绑定的 Skill（无新增视觉层）

**结论：通过（官方 v0.17.2 包安装 + 真实窗口打开 + 自动化；无界面变化）。** v0.17.2 修复任务书 / 执行 prompt 的 Skill 装配：只使用 Bot 实际绑定的 stable Skill，未绑定的四个内置生成 Skill 不再注入、不挂载、不提示。没有页面、样式、静态文案或数据结构变化；当前视觉基线仍为 [v016-manifest.json](screenshots/v016-manifest.json)，[v017-manifest.json](screenshots/v017-manifest.json) 的 v0.17.0 行为证据继续有效；未新增或重拍截图。

- **自动化结果（`pnpm verify`，2026-12-25 16:52）：** 48 files / 522 tests 全部通过；statements 96.91% / branches 90.37% / functions 97.60% / lines 98.68%；Promptfoo 17/17（76 assertions）；bench 全部预算通过。修复前以回退源码运行最终新增 / 更新用例：5 failed / 68 passed。详见 [TESTING.md](TESTING.md) 的 v0.17.2 节。
- **官方发布包：** PR #50 合入 `main` 的合并提交为 `6c735365c5184543b6bc523bed9dad8f2186ea67`，annotated tag `v0.17.2` 指向该提交；`.releases/v0.17.2/wujiaming88-dsh-creator-studio-0.17.2.tgz` 的 SHA-256 为 `586711fcb48575e739ccb7fd14e12203382780c38d4a6b81cb391cfb13d116f6`；profile 依赖指向该 `file:` tarball，`node_modules` 版本 0.17.2 且不含 `src/`；`install_bundle` 返回 `application: applied` / version 0.17.2（无需重启）。
- **真实窗口（2026-12-25 16:56）：** 安装后点击真实 DSH 窗口侧栏「雕龙阁」，创作页正常打开并显示原有 Bunny 任务与 9 个交付文件，无报错 / 锁定提示。live Studio 数据保持 5 bots / 11 skills / 3 channels / 1 main_conversation / 4 completed jobs / 2 approvals / 2 creations，integrity ok、journal_mode wal；`lsof` 确认加载后的插件已打开当前 Studio DB（1 个 fd，78u）。旧 v0.17.0 遗留的 4 个 unlinked fd 仍保留至下次 DSH 重启。本轮无界面变化，不新增截图。
- **未验证 / 边界：** 没有在 live 数据上新建真实模型任务来额外生成一条新 prompt（避免新增模型费用与创作记录），因此没有新真实会话的逐行 prompt 截图；修复前来自真实任务书会话日志，修复后由 prompt builder / StudioEngine / AgentSessionBridge 三层回归与安装后的页面加载共同验证。真实模型是否按新 prompt 执行仍以模型实际执行为准。

## v0.17.1 插件卸载关闭数据库（无新增视觉层）

**结论：通过（官方 v0.17.1 包真实窗口 + 自动化；无界面变化）。** v0.17.1 修复插件停用 / 热重载时未关闭 Studio SQLite 连接的生命周期泄漏：`StudioEngine.close()`、`apply` 的 `ctx.effect` 清理、`StudioDatabase` 构造失败与 `StudioEngine.load` 失败关闭连接；没有页面、样式、静态文案或数据结构变化。当前界面视觉基线仍为 [v016-manifest.json](screenshots/v016-manifest.json)，[v017-manifest.json](screenshots/v017-manifest.json) 的 v0.17.0 行为证据继续有效；未新增或重拍截图。

- **真实窗口 / 重载（2026-12-25 16:34–16:38）：** 官方 v0.17.1 包通过 `plugin_manager install_bundle` 安装并返回 `application: applied` / version 0.17.1；真实 DSH 窗口点击「雕龙阁」后创作页正常打开，显示原有 Bunny 任务与交付文件，无 `database is locked`；live Studio 数据保持 5 bots / 11 skills / 3 channels / 1 main_conversation / 4 completed jobs / 2 approvals / 2 creations，integrity ok、journal_mode wal。打开页面后停用前 `lsof` 看到 1 个指向当前 studio.db inode 的 fd；`set_bundle enabled=false`（applied）后当前路径 fd 消失；重新 `set_bundle enabled=true` 返回 applied，最终保持启用。旧 v0.17.0 遗留的 unlinked fd 将在下次 DSH 重启回收；v0.17.1 不再新增泄漏。
- **自动化结果（`pnpm verify`，2026-12-25 16:31）：** 48 files / 520 tests 全部通过；statements 96.86% / branches 90.29% / functions 97.52% / lines 98.68%；Promptfoo 17/17（76 assertions）；bench 全部预算通过。新增 3 个生命周期回归在修复前按原 bug 失败（`engine.close is not a function` / `database is locked`），修复后通过。详见 [TESTING.md](TESTING.md) 的 v0.17.1 节。
- **官方发布包：** PR #48 合入 `main` 的合并提交为 `4d6f3363f05c33cd9fb3a382c4a4f485a59c611c`，annotated tag `v0.17.1` 指向该提交；`.releases/v0.17.1/wujiaming88-dsh-creator-studio-0.17.1.tgz` 的 SHA-256 为 `5a35bae66b6b81e299b530ee2eaacbce872b2d65feb73c6aac7a25e1bcbdf2dc`；profile 依赖指向该 `file:` tarball，`node_modules` 版本 0.17.1 且不含 `src/`。
- **未验证 / 边界：** 真实窗口未将 live 数据库切到 DELETE journal mode 反复重载（由引擎与插件级的 DELETE-mode 回归覆盖）；尚未做一次完整 DSH 重启后的冷启动验证（当前 `application: applied` 且已在同一进程完成 disable → enable）。旧 fd 需下次 DSH 重启回收。

## v0.17.0 执行中补充要求（官方 v0.17.0 包真实窗口 + 自动化）

**结论：通过（官方 v0.17.0 包真实窗口 + 自动化）。** v0.17.0 不新增页面、组件、样式或静态页面文案；`DESIGN.md` 的「执行中补充要求（v0.17.0，无新增视觉层）」约束主 Bot 仍在原对话中回复，补充要求通过现有 `creator_studio_main_task_revise` 工具路由到同一执行会话，不出现新确认卡或新任务。界面视觉基线沿用 [v016-manifest.json](screenshots/v016-manifest.json)（v0.16.0 官方包）；本轮追加的真实窗口行为证据见 [v017-manifest.json](screenshots/v017-manifest.json)（2 张对话区域截图）。

- **受影响的可见行为：** 主 Bot 对话里对补充要求的回复说明“已把补充要求直接追加给正在执行的 Bot…没有重写任务书，也没有新建任务或确认卡，无需重新确认”，任务卡仍跟随同一 creation 并保持“进行中”；完成后主 Bot 通知唯一交付物，任务卡变“已完成”并展示交付文件。Host 的 `main.task.revise` 状态分流与工具回执由自动化覆盖。
- **真实窗口复核（2026-12-25 16:07–16:12，官方 v0.17.0 包，1920×975 点）：** 用户重启 DSH 后加载 v0.17.0，真实新建主对话，用 Bot「Agent Harness研究员」/ 平台「小红书」创建独立验收任务《v0.17.0 执行中追加验收》；任务书要求先本地 shell 实际 `sleep 120`，再写约 300 字 `report.md` 并登记。16:09:13 点击「开始创作」进入执行；16:09:38 在主对话发送补充要求：“在 report.md 末尾另起一行原样加「执行中补充已收到」…不要重写任务书，也不要新建任务或确认卡。” 主 Bot 在同一对话回复已直接追加给正在执行的「Agent Harness研究员」，未重写任务书、未新建任务或确认卡、无需重新确认；任务卡仍为进行中（见 [v017-execution-supplement.png](screenshots/v017-execution-supplement.png)）。execution job 当时仍为 `running`；brief 哈希未变、未新建 approval / job（approval 数仍 3；确认卡 `approval_c74a3b2eb2e0` 在 16:09:13 点击「开始创作」走既有 `creation.execute` 路径启动时已由 `syncExecutionStarted` 置 superseded；补充没有改动它）。执行会话 transcript 的 `agent/inbox/spliced`（target `next-step`，source `creator-studio`）在 16:09:38 收到补充全文。16:11:23 `sleep 120` 结束（120.080 秒，退出码 0）；16:11:42 execution 完成并登记 `report.md`（794 字节，SHA-256 `808e176d33fa612196e31db1dc8f3a91422485fa9e8861e9056fae0cc6d13f6c`）为唯一交付，末行实际写入“执行中补充已收到”；主 Bot 随后报告完成且任务卡显示已完成与唯一交付 `report.md`（见 [v017-execution-completed.png](screenshots/v017-execution-completed.png)）。真实模型为 `ark / deepseek-v4-1-flash-261214 / max`（主 Bot / brief / execution 的 request/header），有真实模型费用。两张 PNG 为 2453×850 / 2453×950 裁剪图（去掉 DSH 外部侧栏、顶栏与浮层），均经 `read_image` 复核；manifest 记录 SHA-256 与状态。
- **验收后恢复：** 测试中新建的 1 个 main_conversation / creation / brief job / execution job、1 个 brief 文件与 3 个 Studio 会话目录已移除，恢复验收前一致性备份 `/tmp/cs-v0170-verification/live-before`；停用插件后因旧 SQLite 连接占用已恢复文件造成锁，改用 WAL 模式的新 inode 副本并重新启用插件（`applied`）。live DB 核对为 5 bots / 11 skills / 3 channels / 1 main_conversation / 4 completed jobs / 2 approvals / 2 creations，integrity ok、user_version 2、journal_mode wal；真实窗口回到原有的 Bunny 任务，验收对话已不在主对话列表。DSH 原生测试会话日志保留在 `~/.dsh/sessions`（未删除原生会话，`~/.dsh/creator-studio/sessions` 下测试新建的 Studio 目录已删除）；测试证据保存在 `/tmp/cs-v0170-verification/`（不提交）。
- **自动化结果（`pnpm verify`，2026-12-25 16:19 最终复跑）：** 48 files / 517 tests 全部通过；statements 96.84% / branches 90.29% / functions 97.51% / lines 98.67%；Promptfoo 17/17（76 assertions）；bench 全部预算通过。详见 [TESTING.md](TESTING.md) 的 v0.17.0 节。
- **官方发布包：** PR #45 合入 `main` 的合并提交为 `04e3c7142d9226bc5bd6e79830d27c0edb2e0c5d`，annotated tag `v0.17.0` 指向该提交；`.releases/v0.17.0/wujiaming88-dsh-creator-studio-0.17.0.tgz` 的 SHA-256 为 `289f18a5a3c3b6d568159239049f44ddede6a28db03baa91396086d325daa990`。tarball 含 `dist/` 且不含 `src/`。
- **安装与加载：** 官方 v0.17.0 通过 `plugin_manager install_bundle` 装入 desktop profile：依赖为 `file:` tarball，`node_modules/@wujiaming88/dsh-creator-studio` 是真实目录、版本 0.17.0、不含 `src/`，`dsh.profile.bundles` 包含该 bundle。安装时先遇到 profile pnpm store（v10）与 DSH 自带 pnpm 11.28.5 不匹配，用 DSH 自带 pnpm 重新链接 desktop profile 依赖后安装成功。首次安装返回 `restart-required` / `package-moved`；16:05:54 用户重启 DSH 后加载 v0.17.0（随后真实窗口复核通过）。证据 PR #46（合入 `main` 的 `7fd4ed4`）记录该重启前状态。
- **未验证 / 边界：** 真实窗口只验证 running 路径与一种自然语言补充；waiting → `steer`、completed / failed / interrupted 拒绝、`steer` 不可用 / 返回 false / 抛错、跨主对话归属与重复追加由 deterministic / 集成测试覆盖，未在真实窗口逐个重放；未手测深色 / 英文 / 窄屏 / 读屏（无界面 / 样式变更，视觉基线仍为 v016）；验收没有改动任何原有用户任务或数据。


## v0.16.0 Skill A/B 文件差异（官方 v0.16.0 包真实窗口 + 自动化）

**结论：通过（官方 v0.16.0 包真实窗口 + 自动化）。** PR #43 合入 `main` 的合并提交为 `c59f1fb81976fe4e99a8b3a60aa036b66f956f1e`，annotated tag `v0.16.0` 指向该提交；官方包 `.releases/v0.16.0/wujiaming88-dsh-creator-studio-0.16.0.tgz`（SHA-256 `9fc9064d96df45fce25dc4fdae89ad31b4358e13607988b97dce955dbe2a1ae2`）经 `plugin_manager remove_bundle` + `install_bundle` 返回 `applied` / version `0.16.0`，desktop profile 依赖指向官方 `file:` tarball。候选包 1 `.releases/_tmp/v0160-candidate1/wujiaming88-dsh-creator-studio-0.16.0.tgz`（SHA-256 `ff182da25c177abf19c861e0657577d785ef70ab9076e82a03de7b782d8db420`）此前先行通过；官方包在同一个真实 DSH Desktop 0.3.0-rc.4 / 浅色 / 简体中文 / 1920×975 点窗口重新复核文件差异 / 新增文件 / 运行对比并重拍三张主窗口正式截图；截图与哈希见 [v016-manifest.json](screenshots/v016-manifest.json)。

- **文件差异视图（默认）：** 官方包真实点「Skill → 来源核查 → A/B 调试」打开 840px Modal；A 为 v2 stable、B 为草稿，默认「文件差异」tab（`aria-pressed` 为真）；摘要显示「4 个文件有变化 +15 −6」，文件列表依次显示 SKILL.md（修改）、references/checklist.md（新增）、references/deprecated-checklist.md（删除）、references/source-card-template.md（修改）、references/unchanged-guide.md（相同）。默认选中 SKILL.md，右侧表格列 A 行 / B 行 / 变化 / 内容：显示修改后的描述行、删除的旧描述、新增的新描述、检查顺序第 1 条的 del / add 行、1 个「隐藏 1 行未变更内容」折叠段；`aria-label="查看差异 <path>（<状态>）"` 与 `aria-label="<path> 文件差异"` 均满足；没有横向页面溢出，长行在 diff 区横向滚动。详见 [v016-skill-ab-files.png](screenshots/v016-skill-ab-files.png)。
- **选择新增文件：** 点击文件列表中 `查看差异 references/checklist.md（新增）` 后，右侧徽标 / 计数切为「新增 +6 −0」，表格显示 6 条 + 行，A 行留空、B 行号 1–6；顶部汇总保持 4 个文件 / +15 −6，选中态 `aria-pressed` 与视觉高亮同步；未触发任何动作或模型调用。详见 [v016-skill-ab-added-file.png](screenshots/v016-skill-ab-added-file.png)。
- **运行对比回归：** 点击「运行对比」tab 后显示原任务 textarea（`aria-label="A/B 测试任务"`）、DSH 评审 Switch（开）、评审标准输入、「开始对比」按钮（任务为空故禁用）和原 DSH 默认模型提示；不渲染 diff 表格。未填任务、未开始 A/B / 评审，未产生真实模型费用。详见 [v016-skill-ab-run.png](screenshots/v016-skill-ab-run.png)。自动化覆盖：默认打开文件差异、文件状态与汇总、点击切换新增文件、同一候选禁用、A/B 方向反转、文件 / 运行视图切换保留任务文本、运行结果与 switch / 评审标准 / 重新对比原流程、空文件文件夹与空文件内容；纯函数覆盖 CRLF、末尾换行、上下文折叠、大文件 LCS 回退与空输入。
- **公开合成 fixture：** fresh v2 seed（4 Bot / 10 个内置 Skill / 3 平台，0 conversations）后，在插件停用期间用 SQLite 扩展「来源核查」：stable v2 增加 references/deprecated-checklist.md 与 references/unchanged-guide.md；草稿修改 SKILL.md 描述与检查顺序第 1 条、末尾追加「输出约定」、修改 references/source-card-template.md 增加访问日期与置信度、新增 references/checklist.md、删除 references/deprecated-checklist.md。未使用真实用户 Skill。验收前 live 用户数据（4 Bot / 11 Skill，0 conversations / 0 jobs / 0 approvals / 0 creations，`user_version=2`，integrity ok）完整备份在 `/tmp/cs-v0160-live-preserve-20261222-131903`（不提交）；官方验证后停用插件，用备份恢复 `studio.db` / `studio.db-shm` / `studio.db-wal`（sessions 与备份一致，未替换）并重新启用，核对 `~/.dsh/creator-studio/studio.db` 为 4 Bot / 11 Skill / 0 main_conversations / 0 main_jobs / 0 main_approvals / 0 creations、`user_version=2`、integrity ok；Bot 页显示 4 个内置 Bot，Skill 页显示 11 / 11 且恢复用户自建 Skill「小红书发布合规与限流应对」与其余 10 条；临时合成 fixture 保存在 `/tmp/cs-v0160-synthetic-fixture-20261222.json` 与恢复前 DB 副本 `/tmp/cs-v0160-synthetic-before-restore.db`（不提交）。
- **自动化结果（`pnpm verify`，2026-12-22）：** 48 files / 512 tests 全部通过；statements 96.84% / branches 90.32% / functions 97.51% / lines 98.66%；Promptfoo 15/15；bench 全部预算通过。详见 [TESTING.md](TESTING.md)。
- **未验证 / 边界：** 真实窗口未点「开始对比」所以没有跑真实 DSH Agent A/B / 评审（模型调用会产生费用；原有 Host 逻辑未改，由 `test/skill-compare.test.ts` 与 deterministic Agent Session 覆盖）；未手测深色 / 英文 UI、键盘逐项遍历与屏幕阅读器全流程；窄屏布局由 CSS 媒体查询与 jsdom 回归覆盖，未在真实窄窗口逐宽度截图。

## v0.15.0 Bot 表单与 Skill 库布局（官方 v0.15.0 包真实窗口 + 自动化）

**结论：通过（官方 v0.15.0 包真实窗口 + 自动化）。** PR #41 合入 `main` 的合并提交为 `77190eeca026f7232ce5d265464c47e3764f047c`，annotated tag `v0.15.0` 指向该提交；官方包 `.releases/v0.15.0/wujiaming88-dsh-creator-studio-0.15.0.tgz`（SHA-256 `c23da110a780fbd5954bd3ca431ea088822df79aa6c7c9374dc5290d55624c80`）经 `plugin_manager remove_bundle` + `install_bundle` 返回 `applied` / version `0.15.0`，desktop profile 依赖指向官方 `file:` tarball。候选包 1 `.releases/_tmp/v0150-candidate1/wujiaming88-dsh-creator-studio-0.15.0.tgz`（SHA-256 `0a098c11a0676dab3e886106ddb6afaec249a49d13cc48ee9335ca8e339cde38`；提交 `f0fcd402caf2ee0541647e7ed3ce08b571f6b9fd`）此前先行通过；官方包在同一个真实 DSH Desktop 0.3.0-rc.4 / 浅色 / 简体中文 / 1920×975 点窗口重新复核 Bot 表单 / Agent 原生下拉 / Skill 库 / 搜索，并重拍三张主窗口正式截图（原生 Agent 菜单辅助图重拍同哈希）；截图与哈希见 [v015-manifest.json](screenshots/v015-manifest.json)。

- **Bot 表单 / Agent 中文表达：** 官方包真实点「新建 Bot」打开 840px Modal；默认 Agent 显示「默认 Agent · PTC 模式」，下方直接展示 PTC 中文说明；「设定」为 100px 紧凑 textarea，两行双列执行设置与聚合模型提示完整可见；Skill 多选区限高独立滚动，标题行显示「已选 0 / 24」，底部「取消 / 保存」完整可见。点开 Agent 下拉，AX 树列出「默认 Agent · PTC 模式」与标准模式 / 聊天模式 / PTC 模式 / 极简模式 / 创造模式，无裸 `ptc` / `chat`；候选阶段用键盘选、官方包复核用点击原生菜单行，主窗口值均切为「标准模式」，说明同步为「处理代码、文件和资料，适合大多数任务。Agent 会按需使用检索、编辑和终端等工具。」；随后取消，未保存新 Bot。Host 5 个内置 preset 中文映射与「自定义 / 已改名保留原文」仍由 `test/execution.test.ts` 覆盖；UI 回归覆盖中文选项、默认 / 选中说明切换、双列表单结构、已选计数与 `agentId: 'chat'` 仍写入 `role.save` payload。
- **Skill 库：** 官方包在合成 24 条 Skill 的库默认显示计数「24 / 24」，搜索框、分类筛选和库内滚动条可见，首屏只滚动库列表而不把右侧「来源核查」详情推走；在搜索框输入「生成」后计数「4 / 24」，只剩图像生成 / 视频生成 / 音频生成 / 3D 生成，当前选中从被筛掉的「来源核查」自动切到首个匹配「图像生成」，右侧标题、文件树与预览同步，并出现「清空 Skill 搜索」按钮。另在现有库以无匹配词「zzzz-no-skill」验证列表 / 详情双空态、0 / 11 计数与「清除筛选」可恢复（该次未留截图）。自动化覆盖 name / slug / description / category 搜索、清空搜索、分类筛选、匹配计数、选中保持、无结果空态、清除筛选与分类消失自动回全部；设计契约锁定 `.cs-skillSidebar`、sticky / 独立滚动 max-height、搜索 / 分类 / 计数 / 空态类与响应式单列 / 横向滚动约束。
- **公开合成 fixture：** fresh v2 seed（4 Bot / 10 个内置 Skill / 3 平台，0 对话）后，插件停用期间用 SQLite 插入 14 条合成 Skill（`skill_v015_synthetic_01…14`，分类「合成」，描述明确为 v0.15.0 验收文案）得到 24 条；未使用真实用户 Skill。验收前 live 用户数据（4 Bot / 11 Skill，0 main_conversations / 0 main_jobs / 0 main_approvals / 0 creations，`user_version=2`，integrity ok）完整备份在 `/tmp/cs-v0150-live-preserve-20261222-111026`（不提交）。官方验证后停用插件恢复备份的 `studio.db` 与 sessions 并启用官方包，核对 `~/.dsh/creator-studio/studio.db` 为 4 Bot / 11 Skill / 0 main_conversations / 0 main_jobs / 0 main_approvals / 0 creations、`user_version=2`、integrity ok；Bot 页显示 4 个内置 Bot，Skill 页恢复用户自建「小红书发布合规与限流应对」与其余 10 条；临时 24 条合成 fixture 保留在 `/tmp/cs-v0150-synthetic-fixture-20261222-1122`（不提交）。
- **自动化结果（`pnpm verify`，2026-12-22）：** 47 files / 504 tests 全部通过；statements 96.77% / branches 90.14% / functions 97.44% / lines 98.62%；Promptfoo 15/15；bench 全部预算通过。详见 [TESTING.md](TESTING.md)。
- **未验证 / 未覆盖：** 深色 / 英文 / 键盘与读屏全流程、其他系统未手测；未执行真实模型调用（本版为 UI 与 Host 数据展示改动，未改模型调用链）。

**正式截图与逐张判定（均来自官方 v0.15.0 包的真实 DSH 窗口，公开合成数据；逐张已 read_image 复核）：**

| 截图 | 状态 | 人工复核 |
| --- | --- | --- |
| ![v0.15.0 新建 Bot 表单：默认 Agent 中文值、PTC 中文说明、紧凑双列与限高 Skill 多选](screenshots/v015-bot-form.png) | 新建 Bot Modal（默认 PTC，24 条 Skill 库） | 表单完整落在窗口内，无横向溢出；Agent 值与说明无裸 id；Skill 多选限高并见滚动条和已选 0 / 24；取消 / 保存同屏可达。 |
| ![v0.15.0 Agent 原生下拉：默认 Agent · PTC 模式与五个中文模式](screenshots/v015-bot-agent-options.webp) | macOS 原生 Agent Select 弹窗（独立窗口捕获） | 6 个选项全为中文表达，无裸 ptc / chat 等 id；与主窗口表单同次打开，单列呈现因原生菜单独立于主窗口截图。 |
| ![v0.15.0 Skill 库：24 / 24 计数、搜索与分类控件、库内滚动和右侧详情](screenshots/v015-skill-library.png) | Skill 页 · 24 条合成库，选中「来源核查」 | 独立 Skill 库卡片内出现滚动条；计数 24 / 24、搜索 / 分类工具栏清晰；右侧详情与选中一致，未被列表推走。 |
| ![v0.15.0 Skill 搜索：输入生成后 4 / 24，当前项自动切到图像生成](screenshots/v015-skill-search.png) | Skill 页 · 搜索「生成」 | 计数 4 / 24，四个匹配项可见；选中从被筛掉的来源核查切到图像生成，详情 / 文件树同步且出现清空搜索按钮。 |

## v0.14.0 主 Bot 多对话与生命周期（官方 v0.14.0 包真实窗口 + 自动化）

**结论：通过（官方 v0.14.0 包 + 自动化）。** PR #39 合入 `main` 的合并提交为 `e3db81c9967253532944859b48c62160ed332fb1`，annotated tag `v0.14.0` 指向该提交；官方包 `.releases/v0.14.0/wujiaming88-dsh-creator-studio-0.14.0.tgz`（SHA-256 `2bbdb87914f4cb039a236decb952f7ec52e555555b5367cec2e9116f9afc0a6f`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.14.0`，desktop profile 依赖指向官方 `file:` tarball。候选包 1 `.releases/_tmp/v0140-candidate1/wujiaming88-dsh-creator-studio-0.14.0.tgz`（SHA-256 `63afa2c1b433bc4acd682f25c816082cbc842b8104a7d197809df577f0f0bf60`）此前先行通过；官方包在同一个真实 DSH Desktop 0.3.0-rc.4 / 1512×874 点窗口重新操作下列流程并重拍三张正式截图（2193×1557），具体证据见下及 [v014-manifest.json](screenshots/v014-manifest.json)。

- **真实窗口已操作（官方 v0.14.0 包）：** 官方包首次访问自动创建全新 v2 seed 库（8 张表、4 Bot / 10 Skill / 3 平台、0 条创作 / 任务 / 确认 / 主对话，`user_version=2`，integrity ok，`main_approvals.main_session_id NOT NULL=1`）。从 0 条主对话点击顶栏「新对话」创建第一条，真实发送第一段合成消息并收到回复；再次「新对话」创建第二条并真实发送第二段合成消息；第三条为未发送空草稿。三条都在 Drawer inline 改名：「合成验收 · 选题会」「合成验收 · 脚本改写」「合成验收 · 新选题草稿」。进行中列表显示「进行中 3」、当前行浅品牌底 +「当前对话」，每条保留重命名 / 归档图标按钮。
- **切换与上下文隔离：** 在 Drawer 点选「合成验收 · 脚本改写」后 Drawer 关闭，顶栏显示「合成验收 · 脚本改写」，主区只显示第二段合成消息与回复「收到。」；随后切到「合成验收 · 选题会」时只显示第一段的独立上下文与回复。两条真实 DSH 主会话由官方 v0.14.0 包的 `launchMain` 分别创建，不共享消息流；恢复第一条并点选后只显示其第一段上下文，再从 Drawer 点选第二条后只显示第二段，Drawer 自动关闭。
- **归档 / 恢复 / 删除保护：** 在真实 Drawer 点归档把空草稿与第一条对话收入「已归档 2」；空草稿的 danger 删除图标可用，「合成验收 · 选题会」因一条临时 completed 合成 job 而显示禁用删除按钮及 `title="这段对话已有任务记录，只能归档，不能删除。"`。点恢复后该对话回到「进行中 2」Tab，不自动选中；点选后再次看到第一段独立上下文。点空草稿删除打开 Radix `ConfirmDialog`，正文明确「DSH 原生会话不会被删除」，确认后回到「没有已归档的对话」空态。归档、删除不改变 DSH 原生会话 / 附件。
- **自动化（已补）：** `test/main-conversations.test.ts`（12 个用例：空草稿复用、独立 session / model / followup、手动标题、caller 工具作用域、通知与确认卡归属、归档保护与 fallback、删除保护、session 替换重映射、附件隔离、reasoning 路由、草稿 tray 清理、归档 / 恢复幂等）；`test/client-main-conversations.test.tsx`（7 个用例：空态、新对话清空输入、Drawer 切换并重绑主会话、inline 重命名空标题禁用、活跃任务归档禁用、归档 / 恢复 / 删除确认、失败响应与当前行 / 空标题防护）；`test/schemas.test.ts` 补重复 id / sessionId / 缺失 active 校验；`test/studio-db.test.ts` 拒绝 `user_version=1` 旧库与未知版本且不迁移；`test/design-contract.test.ts` 锁定 v0.14.0 版本、DESIGN 选择器、文案、控件可访问名称、manifest / 截图哈希。`pnpm verify` 47 files / 499 tests 全通过，statements 96.75 / branches 90.05 / functions 97.42 / lines 98.61。
- **数据安全与旧数据：** 按用户「无需考虑历史数据兼容，可以清理历史数据，不写迁移 / 兼容代码，按终态实现」的要求，已删除旧 `main_bot` 单例与 v1→v2 迁移分支；安装前将旧 `~/.dsh/creator-studio` 与一致的 v1 备份保存至 `/tmp/cs-v0140-verification/live-before` / `live-before.db`，然后清空旧 Studio 数据目录。候选包首次访问后自动创建 `user_version=2` 的全新 seed 库（8 张表、4 Bot / 10 Skill / 3 平台、0 条旧创作 / 任务 / 确认 / 主对话，integrity ok）。官方包首次访问前和验证完成后都清空 `~/.dsh/creator-studio` 并重建 fresh v2 seed（最终 0 条对话 / jobs / approvals / creations，`user_version=2`，integrity ok；旧 v1 备份只留 /tmp，不提交）。真实窗口只发送两条合成短消息（真实 DSH 默认模型，收到两条「收到。」），未发送真实用户任务、不写 MemOS；最终本机保留官方 v0.14.0 包的 `file:` 安装。
- **未验证 / 边界：** 真实窗口中归档按钮的 Host 保护（running 任务 / pending approval）由引擎与组件测试覆盖；真实窗口只展示了 completed 历史的删除禁用与空闲对话归档。键盘 / 屏幕阅读器全流程、深色 / 英文 UI 未手测；跨浏览器 / 其他系统未验证。官方包安装后的正式真实窗口复核已完成（见上），候选与官方两次均使用同一合成流程；尚未手动验证 running / pending 保护与跨对话 Host 工具拒绝路径。

**v0.14.0 官方真实窗口截图（3 张，全部 2193×1557）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v014-create-conversations.png](screenshots/v014-create-conversations.png) | 创作 · 主 Bot 对话 Drawer（进行中 3） | 当前空草稿与两条已开始对话；当前行浅品牌底与「当前对话」文字，重命名 / 归档图标按钮与标题、当前标题均清楚。 |
| [screenshots/v014-create-conversation-archive.png](screenshots/v014-create-conversation-archive.png) | 创作 · 主 Bot 对话 Drawer（已归档 2） | 空草稿与有合成 job 历史的对话；前者恢复 / 删除可用，后者删除禁用，仅可恢复；背景为另一条当前对话的独立上下文。 |
| [screenshots/v014-create-conversation-switch.png](screenshots/v014-create-conversation-switch.png) | 创作 · 切换后的独立上下文 | 切换后顶栏标题与消息均为「合成验收 · 脚本改写」的第二段合成上下文，而非第一条的第一段消息；唯一 composer 为空。 |

三张均来自官方 v0.14.0 包在真实 DSH Desktop 0.3.0-rc.4 / 1512×874 点窗口的合成验收库，已用 `read_image` 复核裁剪图；逐图 fixture、SHA-256、尺寸见 [v014-manifest.json](screenshots/v014-manifest.json)。**数据来源：** 全新 v2 库中由真实窗口发送两条合成短消息（各独立 DSH session）+ 一条空草稿；归档后临时由 SQLite DML 插入一条 completed 合成 job 仅用于显示「已有任务记录只能归档不能删除」的禁用态。不使用真实用户内容。

## v0.13.8 图标减法（官方 v0.13.8 包真实窗口 + 自动化）

**结论：通过（官方 v0.13.8 包 + 自动化）。** PR #37 合入 main 的合并提交为 `3c8ece2b14aadd6b33c9002694650b839ec39ac0`，annotated tag `v0.13.8` 指向该提交；官方包 `.releases/v0.13.8/wujiaming88-dsh-creator-studio-0.13.8.tgz`（SHA-256 `7878dd1f8aeb68e89e7a11d503dfd146253d8f3d14b345925d48b5b6d8ea7582`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.8`，desktop profile 依赖指向官方 `file:` tarball。用户反馈：「习惯用文字按钮或者控件，有些功能的入口或者说明，用图标或者插图即可」。本轮只处理通用、可预测的次级动作与冗余说明，不改主操作、确认动作、权限或数据逻辑。

- **图标化（已落地）：** `在 DSH 中打开` 改为 `external` 图标按钮；任务卡 `预览任务书` 改为 `book` 图标按钮（`.cs-taskPreviewAction`，`aria-label="预览任务书：{title}"`、`title="预览任务书"`）；文档预览改为 `eye` 图标按钮（`.cs-artifactAction`）；文档 / 图片下载改为 `download` 图标链接（`.cs-artifactDownload`）；composer 附件改为回形针图标按钮（`.cs-attachBtn.cs-iconAction`），清空草稿改为 `eraser` 图标按钮（`.cs-draftSave.cs-iconAction`）；均保留原 `aria-label` 与 tooltip。发送、工作台入口、状态词、文件名、模型位、返回对话与查看会话仍显示文字。
- **说明减法：** 删除「任务与交付」之后「在本对话中直接查看」整句及 `.cs-taskPanelHint`；`discovered`（从执行会话目录整理）不再显示整句，改为 `.cs-artifactSource` 的 info 图标，带 `role="img"`、`aria-label` 与 `title`（hover 可见）；空清单的必要状态说明保留文字。
- **自动化（已补）：** `src/client/icons.ts` 新增 `eye` / `external` / `eraser` 路径；`test/client-conversation-artifacts.test.tsx` 断言任务书 / 预览按钮与下载链接为图标且 `textContent === ''`、可访问名称与 tooltip 不变，并锁定任务副标题已删除及 info 图标的可访问名称；`test/client-create-workspace.test.tsx` / `client-create.test.tsx` 锁定 `在 DSH 中打开`、清空与附件按钮为空文字节点；`test/design-contract.test.ts` 锁定 v0.13.8 四原则、图标路径、选择器、禁止恢复 `.cs-taskPanelHint` 与 v0.13.8 manifest。
- **候选回归（2026-12-21 19:29）：** `.releases/_tmp/v0138-candidate1/wujiaming88-dsh-creator-studio-0.13.8.tgz`（SHA-256 `029ffc155fbeb38a1cbdd2b28c6da87ac4aff6625085c23dde0f63a8c2514ebf`）经 `plugin_manager install_bundle` 返回 `applied` / `0.13.8`；在真实 DSH Desktop 0.3.0-rc.4 / 1920×975 点窗口，用公开合成验收库（3 个合成 creation：1 个已完成 + 4 个合成交付文件，2 个待确认）复核任务与交付 / composer 图标入口、文字保留与对齐；另在恢复后的用户真实 16 个历史交付文件（discovered 状态）确认 info 图标与 tooltip 可见，界面不再显示整句来源说明。
- **官方包最终验证（2026-12-21 19:38）：通过。** 官方 v0.13.8 包安装后，在同一 1920×975 点真实窗口与合成验收库重拍两张正式截图（原始 CUA 2873×1459，裁剪后 2453×1459）；确认图标入口、`aria-label` / tooltip、文字保留与 960px 对齐均通过。恢复用户原始 DB（逻辑 dump `2544aa1a…039f`，integrity ok）并重载插件后，在官方包 + 用户真实 16 个历史交付文件上复核 info 图标与交付列表 / composer 正常；用户真实内容截图只留 `/tmp`，不提交。
- **数据安全：** 临时切换 live Studio DB 到公开合成验收库并复制 synthetic 执行会话目录；截图与检查后恢复用户原始 DB（逻辑 dump SHA-256 `2544aa1a…039f`，1 creation / 2 jobs / 1 approval，integrity ok）并删除临时会话目录；未发送模型消息、未写 MemOS。
- **未验证 / 边界：** 本轮未新增插图 / 插画资源，只用既有线性图标与 info 图标；深色、英文 UI、其他平台滚动条宽度未手测。pointer hover tooltip、键盘 / 屏幕阅读器可访问名称由 `aria-label` / `title` 与组件测试保证，未做真实屏幕阅读器实测。

**v0.13.8 官方真实窗口截图（2 张，全部 2453×1459）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0138-create-task-icons.png](screenshots/v0138-create-task-icons.png) | 创作 · 任务与交付 / composer 图标化次级操作（上段） | 「任务与交付」旁说明已删除；预览任务书为 book 图标；文档预览 / 下载为 eye / download 图标；附件回形针、清空橡皮；发送 / 工作台 / 状态词仍为文字。 |
| [screenshots/v0138-create-composer-icons.png](screenshots/v0138-create-composer-icons.png) | 创作 · 任务卡底部 / composer 图标化次级操作（下段） | 底部任务卡与 composer 对齐未回归；预览 / 下载 / 附件 / 清空为图标入口，模型位与发送保留文字。 |

两张均来自官方 v0.13.8 包在真实 DSH Desktop 0.3.0-rc.4 窗口的合成验收库，已用 `read_image` 复核裁剪图；逐图 fixture、SHA-256、尺寸见 [v0138-manifest.json](screenshots/v0138-manifest.json)。**数据来源：** 临时将 live Studio 数据库 DML 切换为公开合成验收状态（3 个合成 creation：1 个已完成 + 4 个合成交付文件，2 个待确认），并临时复制 synthetic 执行会话目录；不使用用户真实 Pi Agent 内容。验收后已恢复用户原始 Studio DB（1 creation / 2 jobs / 1 approval，逻辑 dump SHA-256 `2544aa1a…039f`）并删除临时 synthetic 会话目录。

## v0.13.7 窄窗口任务面板与 composer 对齐（官方 v0.13.7 宽窗口包 + 候选包 2 窄窗口证据）

**结论：通过（官方 v0.13.7 包 + 自动化）。** PR #35 合入 main 的合并提交为 `cbbd8296cd6c7260e771d1d79672118c58bc1d64`，annotated tag `v0.13.7` 指向该提交；官方包 `.releases/v0.13.7/wujiaming88-dsh-creator-studio-0.13.7.tgz`（SHA-256 `5be664a0334671be7de9bab3f6cea161574bdce72dd7fce6c9c5228bbecd3776`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.7`，desktop profile 依赖指向官方 `file:` tarball。v0.13.6 在 1920×975 点窗口解决了 1100/960px 宽度差，但把窗口收窄到 1512×874 点后，会话流不再触及 960px 上限，`.cs-mainChatLog` 的 `scrollbar-gutter: stable both-edges` 仍让任务卡比 composer 每侧窄约 15px。v0.13.7 在保持 960px 统一轨道的同时补偿对称滚动槽宽度。

- **根因（已复现）：** 在 1512×874 点窗口、公开合成验收库下，任务卡白色区域宽 1630 px（原始 CUA 2693×1557），composer 白色区域宽 1677 px；任务卡左右各短约 15px。原因是 `.cs-mainChatLog` 的左右对称滚动槽各占 15px，而 `.cs-chatComposer` 只减左右留白、未减滚动槽。
- **修复（已落地）：** `.cs-shell` 新增 `--cs-chat-scrollbar: 15px`；`.cs-chatComposer` / `.cs-waitingStrip` 在基础与 `<=1040px` / `<=760px` 断点的宽度分别改为 `calc(100% - 64px / 48px / 32px - 2 * var(--cs-chat-scrollbar))`，与 `.cs-mainChatLog` 减去 padding + 两侧滚动槽后的实际内容区同宽；`.cs-mainChatLog--status` 的左右 padding 同步加 15px 补偿。`.cs-chatStream` / `.cs-taskPanel` / `.cs-chatMsg--assistant` 仍共用 `--cs-chat-rail: 960px`，不改 React、任务或交互逻辑。
- **自动化（已补）：** `test/design-contract.test.ts` 的统一轨道测试新增断言：`--cs-chat-scrollbar: 15px`、`createScrollbarWidth: 15px`、三个断点的 `calc(... - 2 * var(--cs-chat-scrollbar))` 宽度公式；并新增 v0.13.7 四张截图 / manifest 的尺寸、哈希与人工复核校验（含官方 tag / commit / tarball SHA-256 / profile 依赖字段）。完整 `pnpm verify` 结果见 [TESTING.md](TESTING.md) v0.13.7 节。
- **候选 1 → 候选 2：** 候选 1 `.releases/_tmp/v0137-candidate1/wujiaming88-dsh-creator-studio-0.13.7.tgz`（SHA-256 `140cab295dbc144f23fc420b0cdb07f96295beabeb2897b1e5d1dc63d8120270`）按 12px 补偿时仍有 11px 原始像素残留（任务卡 1630px vs composer 1641px），未通过视觉门禁；候选 2 `.releases/_tmp/v0137-candidate2/wujiaming88-dsh-creator-studio-0.13.7.tgz`（SHA-256 `1e62adb9bbb8e01247bf1cd6b199bfa692737f6b160faa78da18bad481fbdb4a`）改为 15px 后，在真实 DSH Desktop 0.3.0-rc.4 / 1512×874 点窗口，用户真实 16 个历史交付任务与合成验收库任务卡、composer 的白色区域均为 x=977..2606（原始 CUA 2693×1557），左右边缘完全对齐；两张合成状态正式截图见下。
- **官方包最终验证（2026-12-21 17:55）：通过。** 官方 v0.13.7 包安装后桌面屏幕解锁，窗口恢复为 1920×975 点；在同一公开合成验收库上补拍两张官方包宽窗口截图（原始 CUA 2873×1459，裁剪后 2453×1459）。随后恢复用户原始 DB（逻辑 dump `2544aa1a…039f`，integrity ok）并重载插件；在官方包 + 用户真实 16 个历史交付任务的窗口复核：任务卡与 composer 左右边缘对齐，底部保留全部用户交付文件（用户内容截图只留 `/tmp`，不提交）。系统解锁把窗口恢复为 1920×975，因此窄窗口的 2 张证据仍来自候选包 2；候选 2 与官方包来自同一修复提交的构建，官方包在宽窗口和用户真实窗口均通过。
- **未验证 / 边界：** 官方包未在 1512×874 点窗口重新截图（使用候选包 2 窄窗口证据）；仅在本机 macOS Chromium/DSH 的 15px 滚动槽实测，经典滚动条宽度不同的其他平台 / 窄至 620px 以下的窗口、深色、英文 UI 未手测。滚动到长篇任务列表底部时列表会在日志视口上缘被正常裁切，不属于横向错位。

**v0.13.7 真实窗口截图（4 张：2 张候选包 2 窄窗口 2193×1557 + 2 张官方包宽窗口 2453×1459）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0137-create-task-rail.png](screenshots/v0137-create-task-rail.png) | 创作 · 1512×874 点窗口任务面板与 composer 对齐（上段） | 窄窗口中「任务与交付」标题、任务卡与 composer 左右边缘对齐；4 个合成交付文件、待确认任务卡可见。 |
| [screenshots/v0137-create-task-composer.png](screenshots/v0137-create-task-composer.png) | 创作 · 1512×874 点窗口任务卡底部与 composer 对齐（下段） | 滚动到任务列表底部：已完成 / 待确认任务卡与 composer 两侧边缘仍对齐，v0.13.6 的每侧 15px 滚动槽差值消失。 |
| [screenshots/v0137-create-task-rail-wide.png](screenshots/v0137-create-task-rail-wide.png) | 创作 · 1920×975 点宽窗口任务面板与 composer 对齐（上段，官方 v0.13.7 包） | 官方包宽窗口：任务与交付标题、任务卡、缩略图与 composer 左右边缘对齐；未回归 v0.13.6 的 960px 轨道。 |
| [screenshots/v0137-create-task-composer-wide.png](screenshots/v0137-create-task-composer-wide.png) | 创作 · 1920×975 点宽窗口任务卡底部与 composer 对齐（下段，官方 v0.13.7 包） | 官方包宽窗口底部：已完成 / 待确认任务卡与 composer 保持左右对齐。 |

前两张来自 v0.13.7 候选包 2 在 1512×874 点真实 DSH Desktop 0.3.0-rc.4 窗口，后两张来自官方 v0.13.7 包在 1920×975 点同一真实窗口；均为公开合成验收库并已用 `read_image` 复核裁剪图，逐图 fixture、SHA-256、尺寸见 [v0137-manifest.json](screenshots/v0137-manifest.json)。**数据来源：** 临时将 live Studio 数据库 DML 切换为公开合成验收状态（3 个合成 creation：1 个已完成 + 4 个合成交付文件，2 个待确认），并临时复制 synthetic 执行会话目录；不使用用户真实 Pi Agent 内容。验收后已恢复用户原始 Studio DB（1 creation / 2 jobs / 1 approval / 1 main_bot，逻辑 dump SHA-256 `2544aa1a…039f`）并删除临时 synthetic 会话目录。

## v0.13.6 主对话任务面板与 composer 对齐（官方 v0.13.6 包历史证据：1920×975 宽窗口）

> 后续复验：在 1512×874 点窗口中，本版任务卡仍比 composer 每侧窄约 15px；v0.13.7 用 `--cs-chat-scrollbar: 15px` 补偿滚动槽宽度解决。此处保留 v0.13.6 的原始官方证据。

**结论：通过（官方 v0.13.6 包真实窗口 + 自动化）。** PR #33 合入 main 的合并提交为 `59a324b2da05e86b02c76556d9f6f452a0f48a93`，annotated tag `v0.13.6` 指向该提交；官方包 `.releases/v0.13.6/wujiaming88-dsh-creator-studio-0.13.6.tgz`（SHA-256 `4ad1efbaf245b926d722e8fdc31ab4a65cdc27b160f349b73292a6de29bcfe48`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.6`，desktop profile 依赖指向官方 `file:` tarball。用户截图指出创作页主 Bot 对话底部「任务与交付」面板与 composer 未对齐；v0.13.6 只修正主对话内容轨道的 CSS 与设计契约，不改文案、任务书 / 交付物逻辑或 composer 交互。

- **根因（已定位）：** `.cs-chatStream` 最大 1100px 居中，`.cs-taskPanel` / `.cs-chatMsg--assistant` 最大 960px 左对齐，`.cs-chatComposer` 最大 1100px 居中；任务卡右缘因此比 composer 短 140px。同时 `.cs-mainChatLog` 的 `scrollbar-gutter: stable` 只在右侧预留滚动槽，居中内容区相对 composer 又左偏约 7.5px；用户截图中的左、右边缘同时错位。
- **修复（已落地）：** 在 `.cs-shell` token 区新增 `--cs-chat-rail: 960px`，`.cs-chatStream`、`.cs-chatMsg--assistant`、`.cs-taskPanel`、`.cs-waitingStrip`、`.cs-chatComposer` 共用该单列轨道；`.cs-mainChatLog` 改为 `scrollbar-gutter: stable both-edges`。任务面板、助手消息与 composer 的左右边缘在同一条 960px 居中轨道上对齐；`.cs-briefArea--full` 审阅区仍是独立的 1100px 上限，未被改动。
- **自动化（已补）：** `test/design-contract.test.ts` 新增「keeps the conversation stream, task panel and composer on one centered rail」：断言 `--cs-chat-rail: 960px`、五个同类共用该 max-width、滚动槽为 `stable both-edges`，并断言 DESIGN.md 的 `createStreamMaxWidth: 960px` 与统一轨道文案；另锁定 v0.13.6 两张截图 / manifest 的尺寸、哈希与人工复核。完整 `pnpm verify` 结果回填在 [TESTING.md](TESTING.md) v0.13.6 节。
- **候选真实窗口（2026-12-21 17:31–17:32）：** `.releases/_tmp/v0136-candidate1/wujiaming88-dsh-creator-studio-0.13.6.tgz`（SHA-256 `21d574bc0fe24a0f5cd304864d620ff38d4640730dd692c9b2c4f1a973c350fc`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.6`；在真实 DSH Desktop 0.3.0-rc.4 窗口，用公开合成验收库（3 个合成 creation；已完成任务 4 个合成交付文件；2 个待确认）滚动到任务与交付上段与底部查看：任务与交付标题、任务卡、composer 的左右边缘均已对齐；composer 不再比任务面板宽 140px。候选阶段证据通过后进入 PR #33。
- **官方包最终验证（2026-12-21 17:38–17:39）：通过。** PR #33 合并提交 `59a324b2da05e86b02c76556d9f6f452a0f48a93`，annotated tag `v0.13.6`；官方包 SHA-256 `4ad1efba…fe48`，安装返回 `applied` / 0.13.6，desktop profile 依赖为官方 `file:` tarball。官方包在真实 DSH Desktop 0.3.0-rc.4 窗口用同一合成验收库重拍两张正式截图：任务与交付标题、任务卡与 composer 左右边缘对齐；**下方两张截图全部来自官方 v0.13.6 包**。恢复用户原始 Studio DB 后，同窗口在用户真实 16 个历史交付任务的列表底部复核：任务卡与 composer 左右边缘已对齐（用户内容截图只留 `/tmp/cs-v0136-verification`，不提交）；未发送模型消息、未触发 MemOS 召回 / 采集；恢复后的 live Studio DB 逻辑 dump 与调用前备份一致（SHA-256 `2544aa1a…039f`，`integrity_check` ok），临时合成会话目录已移除。
- **未验证 / 边界：** 窄屏（含经典滚动条宽度变化的跨平台环境）、深色、英文 UI 未手测。滚动到长篇任务列表底部时，列表内容会在日志视口的 composer 上缘被正常滚动裁切，这是独立滚动视口行为，不是任务卡与 composer 的横向错位。

**v0.13.6 官方真实窗口截图（2 张，全部 2453×1459）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0136-create-task-rail.png](screenshots/v0136-create-task-rail.png) | 创作 · 主对话任务面板与 composer 对齐（上段） | 「任务与交付」标题、助手消息、已完成 / 待确认任务卡与 composer 左右边缘同轨；4 个合成交付文件可见。 |
| [screenshots/v0136-create-task-composer.png](screenshots/v0136-create-task-composer.png) | 创作 · 任务卡底部与 composer 对齐（下段） | 滚动到任务列表底部：第一张任务卡底边、两张待确认任务卡与 composer 两侧边缘仍对齐，原 140px 宽度差与滚动槽左偏均已消失。 |

两张均来自官方 v0.13.6 包在真实 DSH Desktop 0.3.0-rc.4 窗口的合成验收库，已用 `read_image` 复核裁剪图；逐图 fixture、SHA-256、尺寸见 [v0136-manifest.json](screenshots/v0136-manifest.json)。**数据来源：** 临时将 live Studio 数据库 DML 切换为公开合成验收状态（`/tmp/cs-v0134-verification/synthetic-live.db` → `/tmp/cs-v0136-verification/synthetic.db`；1 个已完成合成任务 + 4 个合成交付文件 + 2 个待确认任务），并临时复制 synthetic 执行会话目录；不使用用户真实 Pi Agent 内容。验收后已恢复用户原始 Studio DB（1 creation / 2 jobs / 1 approval / 1 main_bot）并删除临时 synthetic 会话目录。

## v0.13.5 原生 DSH 会话隔离（无界面变更，官方 v0.13.5 包历史证据）

**结论：通过（非视觉修复；候选 2 + 自动化）。** v0.13.5 不改样式、文案布局或交互，只改 Host 工具注册 scope、内部消息 `source.kind` 与主 Bot 记忆 prompt；当时页面视觉证据沿用下方 v0.13.4 的 6 张官方截图 / `v0134-manifest.json`，不重复造图，也不改动历史 manifest。真实窗口回归在 DSH Desktop 0.3.0-rc.4 / `Workspace` / `deepseek-v4-1-flash-261214` 完成：

- **原生新会话不再像主 Bot（候选 1，17:09–17:13）：通过。** 从 DSH 侧栏「新会话」进入空白原生会话，发送「你好」「你有什么技能」。原生会话 `session-05f858b3-03df-4e42-a57b-c564b4f1c579` 的 system prompt 103,757 字符中 `creator_studio` / `creator-studio` / 「主 Bot」各 0 次；助手回复为普通 DSH 能力介绍，没有自称雕龙阁主 Bot，也没有尝试 `creator_studio_*` 工具。第二轮的 `<memos_context>` 1,727 字符中也没有主 Bot 身份。
- **主 Bot 会话级工具在插件重载后可恢复（候选 2，17:13）：通过。** 同一主 Bot 会话 `creator-studio-8fead3a6-3b3d-4914-9f03-e27e7f015799` 在重装候选包后复用仍存活的旧 Agent；经 `run_code` 调用 `tools.creator_studio_main_snapshot({})`，工具结果 `isError: false` 并返回完整 snapshot，助手回复「snapshot 正常」。候选 1 首次尝试曾因缺少补注册报 `TypeError`，这正是候选 2 加入 `onAgent` 幂等补注册的回归证据。
- **旧记忆隔离：通过（本机数据修复）。** 旧 MemOS 中 18 个 `creator-studio-*` 内部会话与被污染事故会话的 traces 已先备份、再置为 `creator-studio-isolated`；新原生会话第二轮召回不再含主 Bot 身份。该步骤不是视觉验证，也不随升级自动执行；详细计数与备份哈希见 [TESTING.md](TESTING.md) 的 v0.13.5 节。
- **官方 v0.13.5 包最终回归（2026-12-21 17:20–17:22）：通过。** PR #31 合并提交 `778d09b8ed96bc81706d1e7567ced70066b43953`；annotated tag `v0.13.5`；官方包 `.releases/v0.13.5/wujiaming88-dsh-creator-studio-0.13.5.tgz`（SHA-256 `441be5ea2bb67c300b54554d37f85ec22e9f4444fff10d347381fbb3401ed55f`）安装 `applied` / 0.13.5。真实窗口新建原生会话 `session-73f7f2f6-c2b9-4d72-a3b7-76e52de18f2f`：system prompt 103,757 字符中 `creator_studio` / `creator-studio` / 「主 Bot」各 0 次；助手回复「你好！有什么我可以帮你的吗？」；首轮 `<memos_context>` 1,701 字符中不含「雕龙阁主 Bot」「主 Bot」「雕龙阁」。雕龙阁创作页正常加载用户原有数据（无 `deliverables` 的历史完成任务的 16 个交付文件仍可显示）；主 Bot turn 8 调 `creator_studio_main_snapshot` 返回 `isError: false` 并回复「snapshot 正常」。最终本机安装为官方 tag 包。
- **未重拍 / 未手测：** 无视觉改动，未新增页面截图；真实窗口未重新走完整创作任务（任务书 → 确认 → 执行 → 交付），该回归范围由原有 45 files / 476 tests 与主 Bot 真实 snapshot 调用共同覆盖。

## 总体结论（v0.13.4 主对话任务与交付，官方包历史视觉证据）

**结论：通过（官方 v0.13.4 包真实窗口 + 自动化；候选包同一流程也通过）。** PR #29 合入 main 的合并提交为 `7c3c05e8940e351b9344ba584c0f11685e027c14`，annotated tag `v0.13.4` 指向该提交；官方包 `.releases/v0.13.4/wujiaming88-dsh-creator-studio-0.13.4.tgz`（SHA-256 `0423ed7226a25e0ede58b8e46d20af31713a9edf954da3aa6a907f651cf0d594`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.4`，desktop profile 依赖指向官方 `file:` tarball（安装目录无 `src`，`dist/client.js` SHA-256 与仓库构建一致）。**2026-12-21 16:44–16:47 在真实 DSH Desktop 0.3.0-rc.4 窗口用官方包重跑并通过；下方 6 张正式截图全部重拍自官方 v0.13.4 包。** 候选包 `.releases/_tmp/v0134-candidate1/wujiaming88-dsh-creator-studio-0.13.4.tgz`（SHA-256 `3f56614951653629434fda7fedee0f4de112e048c7737bd536644280563684a0`）此前 16:35–16:37 也按同一流程通过。数据为**临时合成验收库**：由 v0.13.3 公开合成任务状态扩展，目标 `creation_d98754272fea` 经真实 `creation.execute` / `execution.complete({ deliverables })` 写入 4 个相对路径（`交付说明.md`、`验收记录.txt`、`images/封面.png`、`images/结构图.png`），另有两个待确认合成任务；不使用用户真实 Pi Agent 内容。通过插件 disable → 替换 `studio.db` → enable 后打开；截图后已恢复用户原始 Pi Agent 数据库（1 creation / 2 jobs / 1 approval / 1 main_bot，SHA-256 `ed313ff0…82ef7`），合成会话目录从 live 删除，合成状态只备份在 `/tmp/cs-v0134-verification`（不进仓库）。

**真实窗口逐项结果：**

- **主对话内任务与交付卡**：**通过。** 已完成的合成任务卡出现在主 Bot 对话流末尾「任务与交付」面板中，与助手消息同宽；卡内可见 Bot 头像 / 名称、平台、相对时间和「已完成」Badge；「预览任务书」按钮可用；「交付文件 4」显示两张图片缩略图（各有「下载」链接）与 `交付说明.md`（304 B）、`验收记录.txt`（189 B）两行（各有预览 / 下载）。下方两张待确认合成任务卡同时可见，状态 Badge 为「待确认」，没有交付文件区域——未完成任务不展示半成品。AX 树实测按钮名为「预览任务书：<任务标题>」「预览图片 封面.png」「预览 交付说明.md」「下载 交付说明.md」等。
- **任务书预览（已完成 / 待确认）**：**通过（真实窗口）。** 点已完成任务的「预览任务书」打开宽 Modal，浅纸、标题、Bot / 平台副标题、保存时间与字数、`Markdown` 正文与唯一滚动 body 正常；footer 仅「关闭」。另点待确认任务的「预览任务书」，完整正文可读，footer 为「关闭」+「去确认任务书」，说明可从预览进入既有确认闸门；本次未点击「去确认任务书」以免改动合成确认状态，确认动作与 `reviewBrief` 接线由 `test/client-conversation-artifacts.test.tsx` 覆盖。
- **交付文档预览**：**通过（真实窗口）。** 点「预览 交付说明.md」后 Modal 标题 / 副标题（任务名 · `交付说明.md` · 304 B）与正文正确，Markdown 标题/列表排版正常，footer 有「下载文件」「关闭」；AX 树没有额外错误。`验收记录.txt`（纯文本）同路径只读预览由自动化测试覆盖，本轮正式图未单独重拍。
- **图片预览**：**通过（真实窗口）。** 点「预览图片 封面.png」后打开大图 Modal，`images/封面.png` 的 1080×1440 合成封面在 840px 宽弹窗中清晰等比显示，副标题显示任务名、路径与大小，footer 有「下载文件」「关闭」；未出现破图或溢出。
- **真实下载**：**通过（真实窗口）。** 在图片预览 Modal 真实点「下载文件」，DSH 打开 macOS 原生保存 sheet，默认文件名 `封面.png`、位置 Downloads；点「保存」后 `~/Downloads/封面.png` 实际落盘（93628 bytes，SHA-256 `4b67e3e3…fce5`），与执行会话目录的原文件 `cmp` 逐字节一致；随后删除测试下载。文本文件下载 header 与 `download=1` attachment 由 `test/server.test.ts` 断言，本轮未在真实窗口点文档下载。
- **无 DSH 侧栏泄露**：**通过。** 六张裁剪图均为 2453×1459，只含雕龙阁区域；真实 DSH 外层侧栏的私人会话名与账号被裁掉。截图为合成数据，不含用户真实 Pi Agent 内容。逐张已用 `read_image` 复核。
- **历史任务自动整理（候选 / 官方包实测，非正式截图）**：**通过。** 在恢复的用户原始 Pi Agent 数据上（无 `deliverables` 清单的历史已完成任务），候选包与官方包最终恢复后的真实窗口均显示 16 个交付文件、图片缩略图 / 文档行与「从执行会话目录整理的交付文件」来源说明（官方包最终 live 画面状态）；这些截图仅留在 `/tmp/cs-v0134-verification`，因包含用户内容不进入仓库。
- **静默刷新 / 边界**：**自动化覆盖。** 对话 ready 且不 running 后 350ms 静默调用 `refreshSnapshot`，消息数变化触发且 snapshot 重渲染不循环；`running` 时不刷新，停下后刷新一次。超过 3 张任务卡折叠与原位展开、无清单空态、artifact 不可用提示、加载 / 错误 / 超时 / 重试、非图片的文本预览、未知类型只下载等由 `test/client-conversation-artifacts.test.tsx` 与 `test/server.test.ts` / `test/artifacts.test.ts` 覆盖。本轮真实窗口只有 3 张任务卡，未手测折叠按钮；未做窄屏 / 深色 / 英文 / 真实读屏全流程。

**v0.13.4 官方包真实窗口截图（6 张，全部 2453×1459）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0134-create-task-deliverables.png](screenshots/v0134-create-task-deliverables.png) | 创作 · 主对话「任务与交付」 | 已完成任务卡（4 个交付文件：2 缩略图 + 2 文档行）与两张待确认任务卡；「预览任务书」、预览 / 下载入口可见，未完成不显示交付物。 |
| [screenshots/v0134-create-task-files.png](screenshots/v0134-create-task-files.png) | 创作 · 交付文件列表（下段） | 同一任务卡下段：两张图片缩略图、两个文档行（文件名、路径 / 大小、预览 / 下载）与待确认任务卡；无工作台侧栏。 |
| [screenshots/v0134-create-brief-preview.png](screenshots/v0134-create-brief-preview.png) | 创作 · 已完成任务书预览 | 只读任务书 Modal：标题、Bot / 平台、保存时间 / 字数、Markdown 正文、关闭；不出现去确认按钮。 |
| [screenshots/v0134-create-pending-brief.png](screenshots/v0134-create-pending-brief.png) | 创作 · 待确认任务书预览 | 待确认任务书完整可读，footer「关闭」+「去确认任务书」，未在此直接批准或执行。 |
| [screenshots/v0134-create-markdown-preview.png](screenshots/v0134-create-markdown-preview.png) | 创作 · Markdown 交付说明预览 | `交付说明.md` 预览 Modal：标题、任务 / 路径 / 大小、正文与下载文件 / 关闭，Markdown 排版正常。 |
| [screenshots/v0134-create-image-preview.png](screenshots/v0134-create-image-preview.png) | 创作 · 图片交付封面预览 | `封面.png` 大图 Modal：合成封面清晰等比显示，副标题含路径 / 大小、footer 下载文件 / 关闭。 |

六张均来自官方 v0.13.4 包真实 DSH Desktop 窗口（候选包也通过同一流程，但正式截图全部重拍自官方包），已用 `read_image` 逐张复核裁剪图（只含雕龙阁区域，不含 DSH 外部侧栏私人会话名或账号）；逐图 fixture、SHA-256、尺寸与人工复核见 [v0134-manifest.json](screenshots/v0134-manifest.json)。**数据来源：** 临时合成验收库（v0.13.3 公开合成任务状态扩展，目标已完成合成任务有 4 个经真实 `execution.complete({deliverables})` 登记的文件——`交付说明.md` / `验收记录.txt` / `images/封面.png` / `images/结构图.png`——另两条待确认合成任务；不使用用户真实 Pi Agent 内容），经插件 disable → 替换 `studio.db` → enable 后用官方包打开重跑。截图前 live DB 为合成状态；截图后恢复用户原始 Pi Agent 数据（1 creation / 2 jobs / 1 approval / 1 main_bot，SHA-256 `ed313ff0…82ef7`），合成会话目录从 live 删除。官方包最终真实窗口确认用户历史任务仍显示 16 个交付文件与自动整理来源说明；不将 synthetic / 用户数据提交仓库。

## 总体结论（v0.13.3 消息分隔与按需选择，历史）

**结论：通过（官方包真实窗口 + 自动化）。** PR #27 合入 main 合并提交 `4ac6bbcb57b6f443a05f33b379df22682e33604f` 后，annotated tag `v0.13.3` 指向该提交；官方包 `.releases/v0.13.3/wujiaming88-dsh-creator-studio-0.13.3.tgz`（SHA-256 `5b9327566a38118a5fe205e4bfd573c24a2481c425f96febd9f7d13946254d86`）经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.3`，desktop profile 依赖指向官方 file: tarball。**2026-12-21 15:51–15:54 恢复 fresh seed 后在真实 DSH Desktop 0.3.0-rc.4 窗口完整重跑并通过；下方 5 张正式截图全部重拍自官方 v0.13.3 包。** 同一流程此前在候选包 `.releases/_tmp/v0133-candidate1/wujiaming88-dsh-creator-studio-0.13.3.tgz`（SHA-256 `26106780a5321acfd8a2f8d35d5ad58d7c4b186920df502bc840af853e030fce`）也通过；本轮三个诉求是主 Bot 对话消息明显分隔、composer 去掉固定 Bot / 平台选择器并改为按需 `ask_user_question` 弹窗、多任务能力与方案讨论稿 当时的 `MULTI-TASK.md` 讨论稿（已随 v0.19.0 删除，未实施多任务重构）。

**真实窗口逐项结果：**

- **消息分隔与角色层级**：**通过。** 真实 `main.chat` 发送后，用户消息顶部显示右对齐「你」并靠右浅品牌气泡；主 Bot 回复顶部是 26px 浅品牌圆底 sparkle +「主 Bot」角色头，正文落在独立浅纸卡（发丝边、不对称圆角、柔阴影、宽度 100%）、Markdown 列表正常排版。第二轮追问后两条用户消息、两条主 Bot 回复各有自己的角色头和边界；截图中连续回复不再合并成一整块文本，`article aria-label="你的消息 / 主 Bot 的回复"` 仍由自动化断言。顶栏仅「工作台」与进入主会话后的「在 DSH 中打开」。
- **去固定选择器**：**通过。** fresh seed 空态与有历史态的 composer 工具栏都只有「附件」回形针、模型位「跟随 DSH 默认模型」、置淡 / 可用的「清空」与「发送」。DOM / 截图都不存在「指定 Bot（可选）」「指定平台（可选）」「由主 Bot 选择」「不限平台」或旧平台 MultiSelect；发送不再拼 `【本次指定】`。真实主对话的用户气泡只含原始中文输入。
- **按需 ask_user_question 弹窗**：**通过。** 发送「我想写一篇关于上下文工程的文章，给准备搭团队知识库的读者看。」约 18s 后，真实主 Bot 先调用 snapshot，再调用 DSH 原生 `ask_user_question`；雕龙阁在创作页读出 pending question，显示浅纸 Modal「主 Bot 想确认一下」。a11y 树显示两个 `AXRadioButton` 选项的领域 Bot 单选组（软件工程与架构（推荐）/ 大模型研究 / AI 产品与创业）与三个 `AXCheckBox` 选项的平台多选组（X thread（推荐）/ 小红书图文 / B 站视频策划）、各自「其他回答（可选）」`AXTextField`、页脚「跳过」/「提交选择」与右上「关闭」。截图时已选「软件工程与架构（推荐）」「X thread（推荐）」「小红书图文」，单选互斥、多选两项选中、B 站视频策划未选；未答完时「提交选择」禁用。
- **结构化提交真实生效**：**通过。** 真实点「提交选择」后约 1s 弹窗关闭，约 5s 后主 Bot 回复「任务书工作会话已经派给 软件工程与架构 Bot，发布平台选了 X thread 和 小红书图文。……」；`PendingQuestion.answer` 回传的 `selected` 被主 Bot 用于 `creator_studio_main_task_start`。live DB：`main_bot=1`（`session_id=creator-studio-a4d45851-8aad-4f35-a74e-01211cef432e`、`agent_preset=ptc`、`model=null` 跟随 DSH 默认）；skip 后 `main_jobs=2`，第一条 `creation_d98754272fea` `role_name=软件工程与架构`、`channel_names=["X thread","小红书图文"]`；不是只有前端短暂选中，也不是只发普通文字给模型。
- **按需再问与明确意图直派**：**通过。** 同一主会话再发「另起一个选题：给刚开始接触 RAG 的工程师写一份入门指南。」约 9s 后主 Bot 再次调用 `ask_user_question`，官方包这次同时询问领域 Bot（推荐大模型研究）与发布平台（推荐 X thread），均未选时提交禁用、跳过可用。随后再发「用大模型研究 Bot，写一篇向量数据库入门文章，发布到 X thread，不用再问我。」约 6s 后主 Bot 直接回复「已直接派发，不再追问：《向量数据库入门文章》」并启动第三个任务，没有弹窗。候选1 同第二选题只问了缺少的平台；真实模型按上下文决定问几项，两次任务请求都弹窗、明确指定那次不弹窗，证明不是固定 composer 或每条消息都问同一组；jsdom 用例覆盖单问、多问与自定义文本。
- **跳过不悬挂**：**通过。** 约 1s 关闭后提交空 `selected` / 无 `custom` 的 answers；约 6s 后主 Bot 续接：「已另起一个选题并派发任务书：……刚才的选择题你没有作答，我按推荐默认继续：领域 Bot 选 大模型研究，平台选 X thread。……两个选题目前都在生成任务书初稿……」。live DB 此时 `main_jobs=2`、`creations=2`（第二条 `creation_c66c5ed98065` `role_name=大模型研究`、`channel_names=["X thread"]`）、`main_bot=1`、`approvals=0`（仍在等 worker 保存初稿）；截图底部出现「软件工程与架构」正在生成任务书等待条与「查看会话」。
- **布局与可访问性**：**通过（真实窗口 + 自动化）。** 1920×975 点窗口中五张裁剪图均为 2453×1459、无横向溢出；弹窗 body 可滚动、footer「跳过 / 提交选择」固定且不遮挡；选中项有墨绿勾与发丝边。AX 树给出 radio / checkbox 语义，真实窗口有可见焦点轮廓；Esc / 遮罩 / 关闭按钮、焦点圈定与归还由 Radix Modal 与自动化覆盖。未做窄屏 / 深色 / 英文 UI / 真实读屏全流程 / 全量 console 审计。
- **自动化与契约**：**通过。** `test/client-create-ask.test.tsx` 7 tests 覆盖单选 / 多选 / 自定义 / 跳过 / 关闭 / `channel:none` 连接中与重试 / 迟到 store 更新 / 其他 session 忽略；`test/client-main-chat.test.tsx` 断言连续助手回复各有角色头、头像、独立 article 与可见「主 Bot / 你」；`test/client-create.test.tsx` / `client-app` / `client-resilience` 更新为无固定选择器且发送原始输入；`client-bootstrap` 断言 inject 含 `uiSession`；完整 `pnpm verify` 结果见 [TESTING.md](TESTING.md)。

**v0.13.3 官方包真实窗口截图（5 张，全部 2453×1459）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0133-create-start.png](screenshots/v0133-create-start.png) | 创作 · fresh seed 空态 | 全宽全高空态；唯一 composer 居中；工具栏仅「附件」、模型位「跟随 DSH 默认模型」、清空与发送；无 Bot / 平台下拉或旧胶囊。 |
| [screenshots/v0133-create-ask.png](screenshots/v0133-create-ask.png) | 创作 · 主 Bot 按需选择弹窗 | 单选领域 Bot（推荐软件工程与架构）+ 多选平台（已选 X thread / 小红书图文）及选项说明、其他回答、跳过 / 提交选择；Modal 浅纸、body 可滚、footer 固定。 |
| [screenshots/v0133-create-chat.png](screenshots/v0133-create-chat.png) | 创作 · 提交后真实对话 | 用户右气泡 +「你」；主 Bot 浅品牌 sparkle 头像 +「主 Bot」与独立浅纸卡；回复列出所选 Bot / 两个平台；composer 已清空、无选择器。 |
| [screenshots/v0133-create-ask-followup.png](screenshots/v0133-create-ask-followup.png) | 创作 · 第二选题的追问弹窗 | 单选领域 Bot（推荐大模型研究）+ 多选平台（推荐 X thread）两组均未选；提交禁用、跳过可用。 |
| [screenshots/v0133-create-after-skip.png](screenshots/v0133-create-after-skip.png) | 创作 · 跳过后主 Bot 续接 | 两轮用户 / 主 Bot 消息各有角色头与独立卡片；第二条回复说明按推荐默认继续并另起任务；底部任务书等待条与唯一 composer。 |

五张均来自官方 v0.13.3 包真实 DSH Desktop 窗口（候选1 也按同一流程验证，但正式截图全部重拍自官方包），已用 `read_image` 逐张复核裁剪图（只含雕龙阁区域，不含 DSH 外部侧栏的私人会话名或账号）；manifest / 尺寸 / SHA-256 / 逐图 fixture 与来源见 [v0133-manifest.json](screenshots/v0133-manifest.json)。**数据来源：** 从 `/tmp/cs-v0121-verification/live-fresh-after-start/studio.db` 的 fresh seed（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot；SHA-256 `24522190…a08d`）经插件 disable → 替换 DB → enable 开始；用自制测试文本发生 3 条用户消息、2 次 ask_user_question（一次提交、一次跳过）与 3 个任务书 worker 启动，使用 DSH 默认模型（main_bot.model null、agent_preset=ptc）；未记录 token / 费用、未调用媒体模型、未点击批准 / 执行 / 发布。截图后恢复 fresh seed；测试前 live DB 备份于 `/tmp/cs-v0133-verification/live-before`，候选 / 官方体验状态备份于 `/tmp/cs-v0133-verification`（临时目录，不进仓库）。

**未在本次真实窗口重测：** 真实点击「关闭」X / Esc / 遮罩关闭、自定义文本回答、answer 失败重试、`channel:none` 连接中提示、真实移动端 / 窄屏 / 深色 / 英文 UI / 真实读屏全流程；以上除第二问未选状态由官方 `v0133-create-ask-followup.png` 记录外，其余由 `test/client-create-ask.test.tsx` 覆盖。既有模型位菜单 / 附件上传 / 粘贴 / 任务书审阅 / 执行 / 归档等流程未在本轮真实窗口逐项重测，由本版未改动的实现和自动化回归覆盖（`pnpm verify` 全绿）。

## 总体结论（v0.13.2 composer 主 Bot 模型位，历史）

**结论：通过（真实窗口 + 自动化；范围见下）。** 2026-12-21 14:00–14:04 使用候选包 `.releases/_tmp/v0132-candidate1/wujiaming88-dsh-creator-studio-0.13.2.tgz`（SHA-256 `1317daf0032096443b02a46c989b14afd0ef10e2d6e442e1cd0f2a3a263f8455`，经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.2`）在真实 DSH Desktop 窗口逐项复核；PR #25 合并到 main `59efb13` 后，annotated tag `v0.13.2` 的官方包 `.releases/v0.13.2/wujiaming88-dsh-creator-studio-0.13.2.tgz`（SHA-256 `036a7eee564d993486fd6619ce20f851c9f3a5a3e7250901d67c2af8b7fae70d`）再经 `plugin_manager install_bundle` 返回 `applied` / version `0.13.2`，desktop profile 依赖已改为该官方路径；**2026-12-21 14:09–14:12 恢复 fresh seed 后在同一真实 DSH Desktop 窗口完整重跑同一流程并通过，下方 7 张正式截图全部重拍自官方 v0.13.2 包**。本轮按用户要求把主 Bot 模型配置（模型服务 / 模型 / 推理等级 / 跟随 DSH 默认）从顶栏移入 composer 底部模型位，参考 DSH 原生 composer 的当前模型 + 推理等级 + 就地菜单；同时回归 Enter 发送、平台多选与粘贴附件。

**真实窗口逐项结果：**

- **模型位位置与触发器**：**通过。** fresh seed 没有任何主 Bot 会话时，composer 底部右侧（清空 / 发送左侧）已经有一个可点的安静触发器：sparkle 图标 + 「跟随 DSH 默认模型」+ chevron，不是大号 Button、不是顶栏按钮；顶栏右侧只剩「工作台」，没有「模型」，也没有「在 DSH 中打开」。选定的模型会实时显示为触发器主文案，推理等级显示为同行的次级文案，保存中显示 spinner（自动化覆盖）。
- **根菜单与下钻**：**通过。** 点击触发器后在**触发器上方**弹出浅纸菜单（右边缘对齐、8px 间距、发丝边、圆角、柔阴影；没有遮罩或大 Modal）。选好模型后重新打开，根菜单出现「模型 → DeepSeek-V4.1-Flash」「推理等级 → 模型默认」两行并可分别下钻；模型 pane 按 DeepSeek API / DeepSeek Account / ark 分组列出服务与模型，当前项带墨绿勾，首行保留「跟随 DSH 默认模型」，右侧滚动条与底部边界正常；推理等级 pane 显示「模型默认推理等级」（勾选）与 Off / Low / High / Max。菜单不裁剪、不溢出视口、不遮挡触发器。
- **即时保存与首条消息前配置**：**通过。** 模型 pane 点选 DeepSeek-V4.1-Flash 后菜单关闭并出现 toast「主 Bot 模型配置已保存，下次主 Bot 轮次生效。」，触发器立即变为 DeepSeek-V4.1-Flash；此时 live SQLite 的 `main_bot` 只有模型占位（`session_id=''`、`agent_preset=null`），`main_jobs=0 / main_approvals=0 / creations=0`，说明没有为预选创建 DSH 会话。推理等级 pane 选 High 后任务同样即时保存，触发器变为「DeepSeek-V4.1-Flash · High」（模型与 effort 一并写入 main_bot.model）。首次发送后才生成真实 `creator-studio-…` session_id 并沿用所选 DeepSeek-V4.1-Flash / High；无需等首条消息才能配置。
- **发送 / 平台 / 粘贴回归**：**通过。** High 保存后平台 MultiSelect 仍可展开并同时勾选小红书图文与 X thread，按 Esc 关闭保留选择；把自制 520×300 PNG 放入 macOS 剪贴板后按真实 Cmd+V 出现 image.png chip（520×300 · 9.1 KB，带移除 ×）；输入中文短消息后在已聚焦文本域按一次无修饰 Enter，真实主 Bot 以选定模型回复「收到」，用户气泡含【本次指定】平台、文本与 image.png。发送后文本与平台选择清空、待用附件保留，顶栏出现「在 DSH 中打开」，模型触发器仍为 DeepSeek-V4.1-Flash High。无工具调用、无创建任务书。
- **返回 / 失败 / 键盘 / 可访问性**：**自动化覆盖。** 保存失败保持菜单打开并解锁可重试、无当前模型时选默认只关闭不发请求、与当前模型 / effort 相同只关闭、目录加载中 / 加载失败 / 重试 / 空目录 / 当前模型不在目录、Esc 子 pane 回根与根级关闭归还 trigger 焦点、外部 mousedown / touchstart 关闭、Arrow 上下循环、busy / saving 禁用与 Spinner 均有 jsdom 断言；本次真实窗口未重测这些边界或真实读屏。trigger 有 `aria-label="主 Bot 模型：…"`、`aria-haspopup="menu"`、`aria-expanded`、`aria-controls`、`aria-busy`，菜单 `role="menu"`、选项 `role="menuitemradio"` + `aria-checked`。
- **自动化回归**：**通过。** 新增 `test/client-create-model-picker.test.tsx` 覆盖模型位全部交互与目录错误 / 失败路径；`test/client-create-workspace.test.tsx` 更新为空态模型位可用、顶栏无「模型」；`test/main-bot.test.ts` 与 `test/schemas.test.ts` 覆盖首条消息前保存模型并沿用、空 sessionId 占位；完整 `pnpm verify` 结果见 [TESTING.md](TESTING.md)。

**v0.13.2 官方包真实窗口截图（7 张，全部 2207×1557）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0132-create-start.png](screenshots/v0132-create-start.png) | 创作 · fresh seed 空态 | 全宽全高会话空态，无 rail / 欢迎文案 / 空 log；顶栏只有「工作台」，无「模型」；唯一 composer 居中，左侧 Bot 下拉 / 平台「不限平台」/ 附件，右侧带 sparkle 的「跟随 DSH 默认模型」+ chevron / 清空 / 禁用发送。 |
| [screenshots/v0132-create-model-pane.png](screenshots/v0132-create-model-pane.png) | 创作 · 模型 pane（首条消息前） | 模型位上方展开就地菜单；标题「模型」带返回箭头，首项「跟随 DSH 默认模型」勾选，按 DeepSeek API / DeepSeek Account / ark 分组列出模型，可滚动、不溢出；触发器仍显示跟随默认。 |
| [screenshots/v0132-create-model-root.png](screenshots/v0132-create-model-root.png) | 创作 · 模型位根菜单 | 首条消息前选好 DeepSeek-V4.1-Flash 后，根菜单两行「模型 → DeepSeek-V4.1-Flash」「推理等级 → 模型默认」与右侧 chevron 完整显示；无顶栏「模型」/「在 DSH 中打开」/旧弹窗；底部可见保存成功 toast。 |
| [screenshots/v0132-create-model-effort.png](screenshots/v0132-create-model-effort.png) | 创作 · 推理等级 pane | 上方为返回箭头 +「推理等级」；「模型默认推理等级」勾选，Off / Low / High / Max 四行齐全；触发器在下不变，不遮挡、不裁剪。随后真实点 High 保存。 |
| [screenshots/v0132-create-platforms.png](screenshots/v0132-create-platforms.png) | 创作 · 模型 + 平台多选 | 平台下拉展开，小红书图文与 X thread 已勾选、B 站视频策划未选；摘要为「小红书图文、X thread」；右侧模型位仍为 DeepSeek-V4.1-Flash High + chevron；文本为空时发送禁用。 |
| [screenshots/v0132-create-pasted.png](screenshots/v0132-create-pasted.png) | 创作 · 粘贴附件后 | composer 中有中文请求，附件 chip `image.png`（520×300 · 9.1 KB，带 ×）；平台摘要保留、模型位 High 保留，发送按钮已启用。 |
| [screenshots/v0132-create-chat.png](screenshots/v0132-create-chat.png) | 创作 · Enter 发送后的真实主 Bot 对话 | 用户气泡含【本次指定】平台：小红书图文、X thread、中文文本与 image.png；主 Bot 回复「收到」；顶栏出现「工作台」「在 DSH 中打开」；输入与平台选择清空、待用附件保留，模型位仍为 DeepSeek-V4.1-Flash High。 |

七张图均来自官方 v0.13.2 包的真实 DSH Desktop 窗口重拍（candidate1 也按同一流程真实窗口验证，但候选截图不保留为正式证据），已用 `read_image` 逐张复核裁剪图（只含雕龙阁区域，不含 DSH 外部侧栏私人会话名或账号）。manifest / 尺寸 / SHA-256 / 逐图 fixture 与来源见 [v0132-manifest.json](screenshots/v0132-manifest.json)。**数据来源：** 七张均从 `/tmp/cs-v0121-verification/live-fresh-after-start/studio.db` 的 fresh seed 开始（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot）；前五张只配置模型 / 平台与输入，尚未发送；chat 为同一 fresh seed 经一次真实 Enter 发送与 1 条 DeepSeek-V4.1-Flash（High）短回复后的主 Bot 会话（真实模型调用按其计费）。官方包重跑后 live DB 的 `main_bot.session_id` 为 `creator-studio-ad8d96d2-6c57-4527-9a84-5b3e3ae58b4a`、`agent_preset=ptc`、model 保持 provider `deepseek-official` / model `deepseek-flash` / label `DeepSeek-V4.1-Flash` / reasoningEffort `high` / reasoningLabel `High`，0 job / 0 approval / 0 creation。截图后恢复 fresh seed；验收前 live 已备份到 `/tmp/cs-v0132-verification/live-before`（仅在临时目录，不进仓库）。自制剪贴板 PNG 在测试前已把原剪贴板备份于 `/tmp/cs-v0131-verification/clipboard-original.png`，测试后恢复。

**未在本次真实窗口重测：** 保存失败 / 目录读取失败 / 重试按钮 / 空目录 / 当前配置不在目录 / Esc 逐级返回 / Arrow 键盘循环 / 外部点击关闭 / 保存中 spinner / busy 禁用 / Shift+Enter / 真实输入法组合态 / 纯文本粘贴不拦截 / 多文件连续粘贴 / 无文件名与超限错误 / 拖拽上传 / 窄屏 / 深色 / 英文 UI / 真实读屏 / token 或费用统计。以上除特别说明外由 `test/client-create-model-picker.test.tsx`、`test/client-create.test.tsx`、`test/client-ui-kit.test.tsx`、`test/client-resilience.test.tsx` 自动化覆盖；本次不冒充全量手测。

## 总体结论（v0.13.1 composer 交互优化，历史）

**结论：通过（真实窗口 + 自动化；范围见下）。** 2026-12-21 13:00–13:03 使用临时构建候选包 `.releases/_tmp/v0131-candidate1/wujiaming88-dsh-creator-studio-0.13.1.tgz`（SHA-256 `35a41cd3ae1d3104de93e7040dd2beb01f47be1dd710a7ffab2b6b76f61d2591`，`plugin_manager install_bundle` 返回 `applied` / version `0.13.1`）在真实 DSH Desktop 窗口复核。本轮按用户三项要求：composer 回车发送；平台选择从一排胶囊改为多选下拉列表；composer 支持直接粘贴附件。

**真实窗口逐项结果：**

- **回车发送**：**通过。** fresh seed 的 composer 中粘贴一张自制 520×300 PNG、输入中文短消息并选择两个平台后，按真实键盘无修饰 `Enter`（未点击「发送」）即把消息送入主 Bot 会话：用户气泡显示 `【本次指定】平台：小红书图文、X thread`、请求文本和 `image.png` 附件名，DSH 默认模型随后回复「收到」。发送后文本域清空、平台摘要回到「不限平台」，待用附件 `image.png` 仍保留。`Shift+Enter` 换行、IME 组合态与发送失败路径由 jsdom 测试覆盖，未在真实输入法重测。
- **平台多选下拉**：**通过。** fresh seed 首屏工具栏只剩 Bot 原生 select「由主 Bot 选择」与平台 MultiSelect「不限平台」（带 chevron），旧的三枚 `.cs-channelPicker` 胶囊不再渲染。真实打开下拉后，listbox 在 composer 上方显示三行（小红书图文 / X thread / B 站视频策划），各有色点和 16px 复选框；依次选中前两项后下拉保持展开、触发按钮摘要变为「小红书图文、X thread」，第三项未选；按 `Esc` 关闭并保留选择，后续发送气泡中真实出现两个平台的【本次指定】。
- **直接粘贴**：**通过。** 把自制 520×300 测试 PNG 放入 macOS 剪贴板，真实聚焦 composer 后按 `Cmd+V`，出现 `image.png` 附件 chip（520×300 · 9.1 KB，带移除 ×）；中文文本可正常输入、平台摘要保留，随后该附件随 Enter 发送成功并在主会话附件名中可见。粘贴的是图片文件而非插入文件名文本。未使用用户内容；原剪贴板 PNG 已先备份到 `/tmp/cs-v0131-verification/clipboard-original.png`，验收后已恢复。纯文本粘贴不拦截的真实 OS 交互未重测，由单测覆盖。
- **布局与可访问性**：**通过（真实窗口 + 自动化）。** 1920×975 点宽屏窗口中前 3 张裁剪 2453×1459 无横向溢出，下拉 175px 宽三行完整显示、不被 composer 裁剪；窗口恢复 1512×948 后 chat 裁剪 2105×1621 同样完整。trigger 有 `aria-haspopup`/`aria-expanded` 与可读 `aria-label`，listbox 有 `aria-multiselectable="true"`，option 有 `aria-selected`；Esc 归还 trigger 焦点、外部 pointerdown 关闭与禁用态由 ui-kit 单测覆盖。未做窄屏 / 深色 / 英文 UI / 真实读屏 / 全量 console 审计。
- **自动化回归**：新增 `MultiSelect` 受控 / 多选 / Esc / 外部点击 / disabled 测试，composer 覆盖 Enter / Shift+Enter / IME / 粘贴 files / items 回退 / 无文件名回退 / 纯文本不拦截 / 发送失败保留文本；完整 `pnpm verify` 结果见 [TESTING.md](TESTING.md)。

**v0.13.1 当前真实窗口截图（4 张，前 3 张 2453×1459 / 第 4 张 2105×1621）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0131-create-start.png](screenshots/v0131-create-start.png) | 创作 · fresh seed 空态 | 全宽全高会话空态，无欢迎文案 / 空 log / rail；顶栏「创作 · 主 Bot」；唯一 composer 居中；工具栏为 Bot 原生 select「由主 Bot 选择」+ 平台下拉「不限平台」+ 附件 / 清空 / 禁用发送，没有旧平台胶囊。 |
| [screenshots/v0131-create-platforms.png](screenshots/v0131-create-platforms.png) | 创作 · 展开平台多选下拉 | 下拉在 composer 上方展开，3 项带色点与复选框；已勾选小红书图文与 X thread，B 站视频策划未选；触发按钮摘要「小红书图文、X thread」；不裁剪、不溢出。 |
| [screenshots/v0131-create-pasted.png](screenshots/v0131-create-pasted.png) | 创作 · 直接粘贴剪贴板图片 | composer 中有中文文本「请看附件。只回复「收到」，不要调用工具，不要创建任务书。」、附件 chip `image.png`（520×300 · 9.1 KB，带 ×）与平台摘要；发送按钮已启用，无错误。 |
| [screenshots/v0131-create-chat.png](screenshots/v0131-create-chat.png) | 创作 · Enter 发送后的真实主 Bot 对话 | 用户气泡含【本次指定】平台：小红书图文、X thread、文本与 `image.png`；助手回复「收到」；发送后文本域清空、平台摘要回到「不限平台」，待用附件仍保留。 |

四张图均来自真实 DSH Desktop 窗口，已用 `read_image` 逐张复核裁剪图（只含雕龙阁区域，不含 DSH 外部侧栏的私人会话名或账号）。manifest / 尺寸 / SHA-256 / 逐图 fixture 与来源见 [v0131-manifest.json](screenshots/v0131-manifest.json)。**数据来源：** 四张均从 `/tmp/cs-v0121-verification/live-fresh-after-start/studio.db` 的 fresh seed 开始（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot）；chat 为同一 fresh seed 经一次真实 Enter 发送与 1 条 DSH 默认模型短回复后的主 Bot 会话（真实模型调用按其计费）。前 3 张 1920×975 点窗口的原始 2873×1459 截图裁 `(420,0,2873,1459)` 为 2453×1459；chat 在窗口恢复 1512×948 点后截图，裁 `(480,0,2585,1621)` 为 2105×1621；不拉伸。截图后按发布流程恢复 fresh seed；验收前 live 已有的「你好」会话已另存 `/tmp/cs-v0131-verification/live-before`（仅在临时目录，不进仓库）。

**未在本次真实窗口重测：** `Shift+Enter` 换行 / 输入法组合态（IME）/ 纯文本粘贴不拦截 / 多文件连续粘贴 / 无文件名与超限错误 / 拖拽上传 / option 的鼠标指针点击与键盘方向键 / 窄屏 / 深色 / 英文 UI / 真实读屏 / token 或费用统计。以上除特别说明外由 `test/client-create.test.tsx`、`test/client-ui-kit.test.tsx`、`test/client-resilience.test.tsx` 的自动化覆盖；本次不冒充全量手测。

## 总体结论（v0.13.0 会话优先 UX，历史）

**结论：通过（真实窗口 + 自动化；范围见下）。** 2026-12-21 12:32–12:36 使用临时构建候选包 `.releases/_tmp/v013-candidate1/wujiaming88-dsh-creator-studio-0.13.0.tgz`（SHA-256 `92eb2e6a190544c9405071f675f24287503ab94afcde6f9d38ceb0ba4a615a79`，`plugin_manager install_bundle` 返回 `applied` / version `0.13.0`）在真实 DSH Desktop 窗口复核。用户要求会话 UX 大幅优化、充分利用页面、简洁实用：v0.13.0 删除常驻右侧 292px「创作工作台」、说明性 PageHeading、顶部待确认 Notice、欢迎文案与可见字段标签；主区变成全宽全高、独立滚动的会话，助手回复用安全语义 Markdown 渲染，待确认 / 任务 / 创作记录 / 长期记忆收进顶栏「工作台」按需打开的右侧 Drawer。

**真实窗口逐项结果：**

- **全高会话与空态**：**通过。** fresh seed 首屏内没有欢迎句、没有空 log、没有右侧常驻 rail；「创作 · 主 Bot」在左，顶栏右侧是「工作台」「模型」（无主 Bot 时禁用）；5 行起始 composer 在剩余高度中居中，占位符只有「给主 Bot 发消息…」，无可见「指定 Bot / 指定平台」label 或附件说明。点击发送后主区出现真实对话，用户消息靠右成轻气泡。
- **安全 Markdown**：**通过（真实模型回复 + 自动化）。** 通过真实 composer 请求一条版式示例，DSH 默认模型返回后可见衬线二级标题、正文、三列表格（2 行数据）、带已勾选任务项的列表、带「TS」语言标签的代码块、引用与下划线链接；内容直接排在页面上，无气泡 / 卡片包裹，纵向可滚动且底部 composer 完整。该次提示仅请求 Markdown 示例，未观察到工具调用或文件写入。对原始 HTML、SVG、图片语法、危险协议与未闭合标记的安全断言由 `test/markdown.test.tsx` / `test/client-main-chat.test.tsx` 覆盖。
- **按需工作台**：**通过。** pending 归档 DB 下顶栏显示「工作台，2 项待确认」；点击后右侧 460px 全高 Drawer 打开，tabs「待确认 2 / 任务 2 / 创作记录 1」，待确认分区含主 Bot 授权卡与待确认任务书卡，底部只保留「长期记忆」+「MemOS Viewer →」；背景为 dim 的会话，无第二 composer。切到「创作记录 1」后筛选「当前 1 / 已归档 0 / 全部 1」、记录行和操作在 460px 内正常换行。
- **审阅与抽屉关闭**：**通过（自动关闭路径）。** 从 Drawer 点「审阅任务书」进入全宽浅纸 BriefReview，Drawer 自动关闭且主区不再为右栏让位；顶部「返回对话」、任务书标题 / 编辑区 / 原始想法折叠 / 让 Agent 修改 / 开始创作完整。未点击确认、拒绝、开始创作或编辑任务书。
- **模型弹窗**：**通过（打开与取消）。** 审阅视图顶栏「模型」打开居中浅纸 MainModelModal，背景 dim；点击取消后回到审阅视图，未修改或保存模型。
- **布局与可访问性**：**通过（真实窗口 + 自动化）。** 1512×948 桌面窗口下无横向溢出；顶栏按钮有可读 a11y 名称 / help，抽屉为 `role=dialog` / `aria-modal`；自动化覆盖 Radix focus trap、Esc、遮罩关闭与焦点归还。未做窄屏 / 深色 / 真实读屏 / 全量 console 审计。
- **自动化回归**：`test/markdown.test.tsx`（parser / 安全 URL / 语义渲染 7 项）、`test/client-ui-kit.test.tsx`（Drawer focus / backdrop / Esc / 焦点归还）、更新后的 `client-create*` / `client-main-chat` / `client-resilience` / design & UI-kit contracts 覆盖新结构。完整 `pnpm verify` 数字见 [TESTING.md](TESTING.md)。

**v0.13.0 历史真实窗口截图（6 张，2105×1621）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v013-create-start.png](screenshots/v013-create-start.png) | 创作 · fresh seed 空态 | 全宽全高，无 rail / 无欢迎文案 / 无空 log；仅居中起始 composer；顶栏「工作台」「模型」；无可见字段标签。 |
| [screenshots/v013-create-chat.png](screenshots/v013-create-chat.png) | 创作 · 真实主 Bot Markdown 回复 | 用户请求右侧气泡；助手直接排版：二级标题、三列表格（2 行）、已勾选任务项、TS 代码块、引用、链接；无 rail，底部 composer 为 2 行。 |
| [screenshots/v013-create-workbench.png](screenshots/v013-create-workbench.png) | 创作 · 按需工作台 Drawer | 顶栏「工作台，2 项待确认」打开右侧 460px Drawer；tabs 计数、授权卡 + 待确认任务书、footer 仅长期记忆 + MemOS Viewer；背景会话被 dim。 |
| [screenshots/v013-create-records.png](screenshots/v013-create-records.png) | 工作台 · 创作记录分区 | tabs 切到创作记录；当前 1 / 已归档 0 / 全部 1；记录行在 460px 内换行，动作可达，无重复 SectionHeader。 |
| [screenshots/v013-create-review.png](screenshots/v013-create-review.png) | 创作 · 全宽任务书审阅 | 点审阅任务书后 Drawer 关闭；主区最大 1100px 审阅卡，顶部返回对话，标题 / 正文 / 原始想法 / 两个底部动作可见；未确认或开始创作。 |
| [screenshots/v013-create-model.png](screenshots/v013-create-model.png) | 创作 · 主 Bot 模型弹窗 | 在审阅视图打开「主 Bot 模型」并取消，背景 dim；未保存模型。 |

六张图均来自真实 DSH Desktop 窗口，已用 `read_image` 逐张复核裁剪图（只含雕龙阁区域，2105×1621）。manifest / 尺寸 / SHA-256 / 逐图 fixture 与来源见 [v013-manifest.json](screenshots/v013-manifest.json)。**数据来源：** start 为 fresh seed（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot）；chat 为同一 fresh seed 经真实 composer 发送 1 条 Markdown 版式示例请求后的主 Bot 会话（DSH 默认模型、1 条短回复；真实模型调用会按其计费）；workbench / records / review / model 来自 `/tmp/cs-v0121-verification/pending-after-screens/studio.db` 归档 DB（1 pending 授权卡 + 1 待确认任务书 + 2 已完成任务 + 1 当前创作记录），仅浏览 / 切 tab / 打开与取消。截图后已恢复 fresh seed。

**未在本次真实窗口重测：** 抽屉 Esc / 遮罩关闭与焦点归还、复用为对话输入、任务 tab、确认 / 拒绝 / 开始创作、任务书编辑、附件上传 / 继承、保存模型、抽屉内删除确认、窄屏 / 深色 / 英文 UI / 真实读屏 / 费用统计。这些由 `test/client-ui-kit.test.tsx`、`test/client-create*.test.tsx`、`test/client-resilience.test.tsx`、`test/markdown.test.tsx` 的自动化回归或历史真实窗口证据覆盖；本次不冒充全量重验。

## 总体结论（v0.12.1 空态 UX 修复，历史）

**结论：通过（局部复验）。** 用户指出 v0.12.0 空态中，主区先放了一张没有可读消息、不能输入的大卡片，反而让唯一 composer 显得很小。v0.12.1 按此修正：**空态不渲染 `.cs-mainChatLog`，只保留一行左对齐的紧凑欢迎提示**；唯一 composer 立即出现在 header 下方，成为主区最大卡片，textarea 由 rows=3（76px 最小高）提高为 rows=5（132px 最小高、17px 字号）。有历史消息时才渲染自适应高度的对话 log（`max-height: min(34vh, 340px)`，不再固定最小高 220px）；loading / error / 无桥接且无消息时用透明无边框的 `.cs-mainChatLog--status`，不再出现装饰性大空白。

**真实窗口逐项结果：**

- **空态首屏**：**通过。** 安装 0.12.1 候选包并按 fresh seed 打开后，主区「主 Bot」下只有一行「说说你想创作什么」+ 说明，没有 log / 大卡片 / 图标徽章 / 居中留白；composer 紧接其下。AX bounds 显示 composer 为 615×384 点、textarea 158 点高；右侧仍只有创作工作台四项与 MemOS 外链，无旧总控卡或第二输入框；可选 Bot「由主 Bot 选择」、三个平台未选、发送禁用。
- **历史态**：**通过（归档 DB 复放）。** 从 v0.12 验证归档的真实既有主会话 DB 恢复后，只有存在历史气泡时才出现 `role="log"`，显示 greeting、用户气泡与主 Bot「收到」；log 在 34vh 上限内可滚动并位于最新消息，composer 恢复 rows=3（95px）但仍完整可见。本次只查看历史，未发送新消息；可选字段保持默认不选，模型 / 在 DSH 中打开可用。
- **待确认状态**：**通过（归档 DB 复放）。** 归档 pending DB 打开创作对话，Notice「有 2 项等待你确认。」与查看待确认在对话上方；历史 log 自适应，composer 完整在首屏底部；侧栏「对话」active、待确认 2 / 任务 2 / 创作记录 1。未点击确认 / 拒绝 / 开始创作。
- **模型弹窗**：**通过。** 在历史态点击「模型」打开原 Radix 主 Bot 模型弹窗，背景为 v0.12.1 对话布局，弹窗含取消 / 保存模型；打开后点击取消，未修改模型。真实窗口未测试保存模型。
- **布局与可访问性**：**通过（真实窗口 + 自动化）。** 1512×948 桌面窗口下空态、历史态与待确认态无横向溢出；空态没有空 log 角色，历史态保留 `role=log`；输入有明确 aria-label；未做窄屏 / 深色 / 真实读屏 / console 审计。
- **自动化回归**：空态不出现 log、起始 composer rows=5 / `cs-chatComposer--start`、首条消息到达后 log 出现且 composer 回到 rows=3 有新增回归测试；完整 `pnpm verify` 结果见 [TESTING.md](TESTING.md)。

**v0.12.1 当前真实窗口截图（4 张）：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0121-create-start.png](screenshots/v0121-create-start.png) | 创作 · fresh seed 空态 | 无大面积空对话卡；欢迎文案是一行紧凑左对齐；唯一 composer 是首屏最大卡片，文本域 5 行，Bot 默认不选、平台全未选、发送禁用。 |
| [screenshots/v0121-create-chat.png](screenshots/v0121-create-chat.png) | 创作 · 既有主会话历史态 | 有消息后才出现自适应 log；greeting、用户气泡与「收到」可见并滚动到最新；composer 为常规 3 行高度且完整可见，无总控卡。 |
| [screenshots/v0121-create-pending.png](screenshots/v0121-create-pending.png) | 创作 · 有待确认时的对话视图 | Notice「有 2 项等待你确认。」+ 查看待确认，历史 log 与唯一 composer 并存；侧栏待确认 2 / 任务 2 / 创作记录 1，对话 active。 |
| [screenshots/v0121-create-model.png](screenshots/v0121-create-model.png) | 创作 · 主 Bot 模型弹窗 | 背景为 v0.12.1 历史态；原模型弹窗打开后取消，未保存设置。 |

四张当前图均来自真实 DSH Desktop 窗口并已用 `read_image` 逐张复核裁剪图（仅雕龙阁区域，2105×1621）。manifest / 尺寸 / SHA-256 / 来源见 [v0121-manifest.json](screenshots/v0121-manifest.json)。**候选来源说明：** `v0121-create-start.png` 来自 `.releases/_tmp/v0121-candidate2/wujiaming88-dsh-creator-studio-0.12.1.tgz`（SHA-256 `8e73b1cc26c90241ff3c870c3539aba5fcf41ce60b5a30be4491f29e1ac847e7`）；其余三张来自同源 `candidate1`（包内版本号仍为 0.12.0，SHA-256 `2882e332c6f51f0703a90d7f491d376298481d0e40377fb32dff8bc79b5a9fd7`），它的渲染代码与 candidate2 完全相同，candidate2 仅额外改动版本号与文档。数据来源：start 为 fresh seed（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot）；chat / model 为既有主会话归档 DB；pending 为 `/tmp/cs-v011-verification/pending` 归档 DB 复放。截图后已恢复 fresh seed。

**未在本次真实窗口重测：** 新发送消息、附件上传 / 继承、可选指定 Bot / 平台的选择态与完整 `【本次指定】` 前缀、确认 / 拒绝 / 开始创作、模型保存、窄屏 / 深色 / 英文 UI、真实读屏与 token / 费用统计。发送与可选指定选择态由 v0.12.0 真实窗口覆盖；附件继承、确认 / 拒绝 / 开始创作与模型保存等由自动化覆盖；本次只证明空态与自适应历史布局的 UX 修复，不冒充全量重验。

> 以下 v0.12.0 / v0.11.0 / v0.10.x 章节为历史验收记录，保留以便追溯。v0.12.0 的「空主 Bot 对话 + 唯一 composer」入口结论仍成立；其空态截图中的大空白对话卡已被 v0.12.1 的紧凑欢迎 + 起始 composer 取代。

## 总体结论（v0.12.0 唯一主 Bot 对话 composer，历史）


**结论：通过。** 2026-12-21 11:12–11:15 在真实 DSH Desktop 窗口用临时构建候选包 `.releases/_tmp/v012-candidate3/wujiaming88-dsh-creator-studio-0.12.0.tgz`（SHA-256 `8a303260c9ea58f8777f41bb27e6c70700cbe7706207caa1983383affdfc401f`）复核。本轮按用户确认，把创作页主区直接收成主 Bot 的真实对话与底部唯一 composer：发送即 `main.chat`；可选「指定 Bot（可选）」「指定平台（可选）」默认不选、只在主动选择时加「本次指定」约束；旧的主 Bot 总控卡、开始 / 继续对话按钮和直接「生成任务书」第二提交路径已移除。右侧「创作工作台」只保留「对话 / 待确认 / 任务 / 创作记录」与 MemOS 外链；模型按钮在对话标题旁，「在 DSH 中打开」显式打开同一条原生会话。

**真实窗口逐项结果：**

- **默认首屏**：**通过。** fresh seed 打开即创作主区的主 Bot 欢迎态「说说你想创作什么」+ 唯一 composer；没有总控卡、没有第二个文本输入 / 生成任务书按钮；可选 Bot 显示「由主 Bot 选择」，三个平台胶囊全部未选；没有主会话时模型按钮禁用、不显示「在 DSH 中打开」。
- **主 Bot 历史与发送续接**：**通过。** 既有主会话恢复后显示 greeting、用户气泡与主 Bot 回复；真实窗口从唯一 composer 发送一条短消息（未指定 Bot / 平台），`main.chat` 成功续接同一会话，气泡显示用户文本与主 Bot「收到」，日志自动滚到底部，输入清空，未自动跳转 DSH。验证期间没有新增第二个会话，也没有 Ctrl/Cmd 外的隐藏提交路径。
- **可选指定**：**通过。** 真实窗口在 composer 内选择指定 Bot「大模型研究」与平台「小红书图文」成功（点击后状态反映在受控控件与截图上），默认不选时不阻断发送；`【本次指定】…` 前缀组合由 unit 测试覆盖，本轮未为验证前缀再发第二条真实模型消息。
- **待确认提示与统一队列**：**通过（归档 DB 复放）。** 从 `/tmp/cs-v011-verification/pending` 的真实归档 DB 复放（1 pending 主 Bot 授权卡 + 1 待确认任务书 / 2 条已完成后台任务 / 1 条创作记录）：主 Bot 对话上方出现「有 2 项等待你确认。」+ 查看待确认，唯一 composer 仍完整可用；侧栏与全局创作徽标均计数 2，任务 2 / 记录 1。侧栏「待确认」进入同一队列，含授权卡拒绝 / 确认执行与待确认任务书审阅任务书。
- **BriefReview 与返回**：**通过。** 从待确认队列点「审阅任务书」进入 BriefReview；顶部是「返回对话」（不是「返回新创作」），底部为「开始创作 / 让 Agent 修改」确认动作，没有第二个 composer；点击「返回对话」后恢复主 Bot 对话与输入。真实窗口未点击「开始创作」，未启动新的执行会话。
- **任务与创作记录**：**通过（归档 DB 复放）。** 侧栏「任务」切到包含 2 条已完成任务的聚焦视图，复用 MainJob 卡并显示打开工作会话；侧栏「创作记录」切到当前 1 / 已归档 0 / 全部 1 的聚焦视图，记录行含待确认 Badge、审阅任务书、复用为对话输入与归档 icon。真实点击「复用为对话输入」成功把旧记录的想法与 Bot / 平台载入唯一 composer、聚焦输入并显示 toast「已载入到对话输入框。」。
- **模型弹窗**：**通过。** 对话标题旁「模型」在真实窗口打开原 Radix「主 Bot 模型」弹窗，显示「跟随 DSH 默认模型」与取消 / 保存模型；只打开后取消，未在真实窗口保存模型配置。背景无白屏或样式逃逸。
- **布局与可访问性**：**通过（真实窗口 + DOM）。** 1512×948 窗口里主 Bot 对话、唯一 composer、可选字段与侧栏完整可见，无第二个输入框；对话 log 为 `role=log` / 键盘可聚焦控件 / 文本输入有明确 aria-label；无 console 审计或屏幕阅读器实测。
- **自动化回归**：`pnpm verify` 覆盖主 Bot 聊天动作、附件继承、会话 retain 等待 / 失败 / 重试 / 晚到 / 卸载释放、消息投影与气泡、可选指定前缀、待确认 / 审阅返回、任务 / 记录视图、复用输入、忙碌 / 上传锁与原有主 Bot 授权流程；详见 [TESTING.md](TESTING.md)。

**v0.12.0 新真实窗口截图：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v012-create-start.png](screenshots/v012-create-start.png) | 创作 · fresh seed 默认首屏 | 主区是主 Bot 欢迎态与唯一 composer；可选 Bot「由主 Bot 选择」、平台胶囊全部未选；没有总控卡 / 第二个输入；右侧四入口与 MemOS 外链；模型按钮禁用且无「在 DSH 中打开」。 |
| [screenshots/v012-create-chat.png](screenshots/v012-create-chat.png) | 创作 · 既有主会话发送一条短消息并收到回复 | 真实历史气泡、用户消息、主 Bot「收到」；自动滚动到底部；唯一 composer 已清空并禁用发送，可选字段仍默认不选；没有任何总控卡或第二输入框。 |
| [screenshots/v012-create-choice.png](screenshots/v012-create-choice.png) | 创作 · composer 内可选指定 | 指定 Bot 显示「大模型研究」；小红书图文胶囊墨绿选中，其余未选；输入为空时发送禁用。只作可选快捷指定。 |
| [screenshots/v012-create-pending.png](screenshots/v012-create-pending.png) | 创作 · 有待确认时主对话仍是默认首屏 | Notice「有 2 项等待你确认。」+ 查看待确认；对话气泡、唯一 composer 与可选字段完整可用；侧栏待确认 2 / 任务 2 / 创作记录 1，对话 active。 |
| [screenshots/v012-create-approvals.png](screenshots/v012-create-approvals.png) | 创作 · 待确认统一队列 | 主 Bot 授权卡（拒绝 / 确认执行）+ 待确认任务书（审阅任务书）同页；侧栏待确认 active；没有总控卡或 composer。 |
| [screenshots/v012-create-brief-review.png](screenshots/v012-create-brief-review.png) | 创作 · 审阅任务书 | 顶部「← 返回对话」；可编辑标题 / 正文、原始想法、开始创作 / 让 Agent 修改；无第二个 composer；侧栏对话 active。 |
| [screenshots/v012-create-tasks.png](screenshots/v012-create-tasks.png) | 创作 · 任务聚焦视图 | 2 条已完成任务（执行 / 任务书）、摘要、打开工作会话；侧栏任务 active，入口计数保留。 |
| [screenshots/v012-create-records.png](screenshots/v012-create-records.png) | 创作 · 创作记录聚焦视图 | 当前 1 / 已归档 0 / 全部 1；待确认 Badge、审阅任务书、复用为对话输入与归档 icon；侧栏创作记录 active。 |
| [screenshots/v012-create-model.png](screenshots/v012-create-model.png) | 创作 · 对话标题旁打开主 Bot 模型弹窗 | 遮罩留在 .cs-shell 内；主 Bot 模型弹窗显示跟随 DSH 默认模型、说明、取消 / 保存模型与关闭图标；打开后取消。 |

九张当前图均来自真实 DSH Desktop 窗口与 v0.12.0 候选包，已用 `read_image` 逐张核对已保存的裁剪图（只保留雕龙阁区域、不含 DSH 外部侧栏）；manifest / 尺寸 / SHA-256 见 [v012-manifest.json](screenshots/v012-manifest.json)。截图数据来源：`v012-create-start.png` 为 fresh seed（4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot）；`chat / choice / model` 为既有主会话的真实 studio.db（真实发送一条短消息得到「收到」）；`pending / approvals / brief-review / tasks / records` 为 `/tmp/cs-v011-verification/pending` 的归档 pending DB 复放。**未在真实窗口验证：** 附件上传 / 随消息与任务书继承、真实模型发起新主会话（新建会话这条路径只由 host / jsdom 测试覆盖，已发送的是既有会话 followup）、完整 `【本次指定】` 消息前缀、确认执行 / 拒绝的实际写操作、模型保存、窄屏 / 深色 / 英文 UI、真实读屏与 token / 费用统计；这些由自动化 / jsdom 覆盖或留待后续，不冒充真实窗口新证据。

> 以下 v0.11.0 / v0.10.x 章节为历史验收记录，保留以便追溯；其中 v0.11.0 的主 Bot 总控卡、五项创作工作台入口与「继续对话」已被 v0.12.0 的主 Bot 对话 composer 取代。

## 总体结论（v0.11.0 合并创作入口，历史）

**结论：通过。** 2026-12-21 10:12–10:18 在真实 DSH Desktop 窗口用临时构建候选包 `.releases/_tmp/v011-candidate2/wujiaming88-dsh-creator-studio-0.11.0.tgz`（SHA-256 `7a7cbb6a4554c8a79f7276a4b3c9896eeddac35e1d42d21ff48d254eca664d64`）复核。本轮按用户确认的方案，把主 Bot 总控与「创作」合并为唯一「创作」入口：全局导航只保留 **创作 / Bot / Skill / 平台** 四项，默认进入创作；创作页默认是 composer 主区，右侧是 292px「创作工作台」侧栏，包含主 Bot 总控卡（开始 / 继续对话、模型）、新创作、待确认（主 Bot 授权卡 + 待确认任务书统一队列）、任务、创作记录与 MemOS 长期记忆外链。

**真实窗口逐项结果：**

- **创作（默认 composer）**：**通过。** 新 seed 空库打开即为创作页 composer；左侧四项导航、创作 active；右侧主 Bot 总控卡在空态显示「还没有会话 / 开始对话」并禁用模型按钮。输入区、Bot / 平台 / 附件 / 保存草稿 / 生成任务书入口齐全；没有把主 Bot hero、待确认、任务或创作记录继续堆在 composer 上。
- **待确认统一队列**：**通过（归档 DB 复放）。** 从真实归档 DB 复放的 pending 状态（1 主 Bot 授权卡 + 1 待确认任务书）打开后，composer 上方给一条「有 2 项等待你确认。」轻提示，composer 仍是首屏；点查看待确认 / 侧栏「待确认 2」进入聚焦视图，同一页呈现授权卡（拒绝 / 确认执行）与「待确认任务书」卡（审阅任务书），没有两个分离的待确认入口。
- **BriefReview 与返回**：**通过（归档 DB 复放）。** 待确认队列点审阅任务书 → 真实进入 BriefReview；顶部有「返回新创作」，侧栏保留且新创作 active；返回后 composer 恢复。真实窗口未点击「开始创作」，没有启动新的执行会话。
- **任务与创作记录**：**通过（归档 DB 复放）。** 侧栏「任务 2」切到聚焦任务视图，复用现有 MainJob 卡，显示类型 / Bot / 时间 / 已完成 Badge / 摘要 / 打开工作会话；侧栏「创作记录 1」切到聚焦记录视图，当前 / 已归档 / 全部筛选与审阅任务书 / 复用 / 归档 icon 均显示。记录列表不再常驻 composer 下方。
- **主 Bot 控制**：**通过。** 侧栏主 Bot 总控卡「模型」在真实窗口打开原 Radix「主 Bot 模型」弹窗，可取消并关闭；空态模型按钮禁用有 title。「继续对话」打开既有主 Bot DSH 原生会话，再点侧栏「雕龙阁」返回插件仍正常。模型弹窗只打开后取消，未在真实窗口保存模型。
- **全局导航**：**通过。** 真实窗口逐项点击 Bot / Skill / 平台 / 创作并回到创作 composer；四个标题均正常、无白屏，无独立「主 Bot」按钮。Bot / Skill / 平台页面布局本轮未改、未重拍；导航改动由真实切换与自动化覆盖。
- **自动化回归**：`pnpm verify` 的 jsdom 覆盖组合输入 / 校验、主 Bot 开始 / 继续 / 模型、审批拒绝 / 确认 / 旧卡 / 失败、待确认任务书选择、任务与记录视图切换、复用回 composer、错误 / 繁忙 / 重入约束和移动布局相关分支；详见 [TESTING.md](TESTING.md)。

**v0.11.0 新真实窗口截图：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v011-create-composer.png](screenshots/v011-create-composer.png) | 创作 · fresh seed 默认 composer | 左侧四项导航、创作 active；大 composer 与右侧「创作工作台」；主 Bot 总控卡空态显示开始对话 / 模型禁用 / 0 项待确认 · 0 项进行中；待确认 / 任务 / 创作记录无徽标，底部 MemOS 外链。 |
| [screenshots/v011-create-pending.png](screenshots/v011-create-pending.png) | 创作 · 有待确认时 composer 仍优先 | 顶部 Notice「有 2 项等待你确认。」+ 查看待确认；composer 完整可用；全局创作 2 与侧栏待确认 2 / 任务 2 / 创作记录 1 徽标；主 Bot 卡显示继续对话、模型、1 项待确认 · 0 项进行中。 |
| [screenshots/v011-create-approvals.png](screenshots/v011-create-approvals.png) | 创作 · 待确认统一队列聚焦视图 | 左侧创作 nav active；主区「待确认」与 2 项 Badge；主 Bot 授权卡含开始创作 Badge / Bot / 平台 / 时间 / 拒绝 / 确认执行；下方待确认任务书 1 项含审阅任务书；右侧主 Bot 总控卡保留。 |
| [screenshots/v011-create-brief-review.png](screenshots/v011-create-brief-review.png) | 创作 · 从队列进入任务书审阅 | 返回新创作；BriefReview 显示待确认 / 大模型研究 / 小红书图文 / 可编辑标题与正文 / 原始想法 / 开始创作与让 Agent 修改；右侧侧栏保持，新创作 active。 |
| [screenshots/v011-create-tasks.png](screenshots/v011-create-tasks.png) | 创作 · 任务聚焦视图 | 主区标题任务 + 2 项；两张 MainJob 卡显示已完成 Badge、摘要与打开工作会话；侧栏任务 active、计数保留。 |
| [screenshots/v011-create-records.png](screenshots/v011-create-records.png) | 创作 · 创作记录聚焦视图 | 主区标题创作记录，当前 1 / 已归档 0 / 全部 1；记录行含任务书标题、待确认 Badge、Bot / 平台 / 11 小时前、审阅任务书、复用与新创作 icon、归档 icon；侧栏创作记录 active。 |
| [screenshots/v011-create-model.png](screenshots/v011-create-model.png) | 创作 · 从侧栏主 Bot 卡打开模型弹窗 | 遮罩留在 .cs-shell 内；浅纸主 Bot 模型弹窗显示模型服务（跟随 DSH 默认模型）、跟随默认说明、取消 / 保存模型与关闭图标；背景为创作工作台，无白屏或样式逃逸。 |

七张当前图均来自真实 DSH Desktop 窗口与 v0.11.0 候选包，已用 `read_image` 逐张核对已保存的裁剪图（只保留雕龙阁区域、不含 DSH 外部侧栏）；manifest / 当前窗口尺寸 / SHA-256 见 [v011-manifest.json](screenshots/v011-manifest.json)。截图数据来源与复放说明见该 manifest 的 `evidenceNote`：fresh seed 为空态；其余状态来自 `/tmp/cs-v010-verification-evidence` 的真实归档 DB 复放为 pending（1 授权卡 + 1 待确认任务书），模型弹窗只打开取消。**未在真实窗口验证：** 新付费模型生成、确认执行 / 拒绝的实际写操作、模型保存、附件上传、真实网络失败注入与 ErrorBoundary 屏幕、窄屏横向入口条手测；这些由自动化 / jsdom 覆盖或留待后续，不冒充真实窗口新证据。

> 以下 v0.10.1 / v0.10.0 章节为历史验收记录，保留以便追溯；其中 v0.10.x 的五项导航与独立主 Bot 页已经被 v0.11.0 的四项导航 + 合并创作页取代。

## 总体结论（v0.10.1 交互闭环修复，历史）

**结论：通过。** 2026-12-20 23:40–23:50 在真实 DSH Desktop 窗口用临时构建候选包 `.releases/_tmp/v0101-interaction2/wujiaming88-dsh-creator-studio-0.10.0.tgz`（SHA-256 `895a49525b4ba847c9c26629c1d221e7c33069517db8e5041f374c8b2318c995`）复核；逐页点击、打开弹窗、切换控件、保存 / 编辑 / 删除、成功反馈与确认框均在真实窗口看到响应。

**已定位并修复的白屏根因：** `scripts/build.mjs` 的客户端 esbuild 把 `radix-ui` 与它依赖的 `react@19.3.1` / `react-dom` 打包进 `dist/client.js`，但 DSH 宿主通过 `__ModuleLoader__.load` 的 `factory(require)` 传入的是另一份 React。两份 React 导致 Radix Dialog / AlertDialog / Switch 首次调用 hooks 即抛错，整个插件区域白屏。主 Bot 的「模型」按钮（`MainModelModal`）只是最先被用户点到的 Radix 组件；新建 Bot、编辑 Bot、平台编辑、Skill 上传 / 对比也会触发同一根因。**修复：** 客户端构建 external `react` / `react-dom` / `react/jsx-runtime`，把 CJS 产物包进 `__ModuleLoader__.load` 的 `factory(require)`，由宿主 React 创建插件；`test/client-bootstrap.test.ts` 直接执行 `dist/client.js` 并用宿主模块解析，实际打开 New Bot Dialog 断言渲染成功。`grep -c "node_modules/.pnpm/react@" dist/client.js` 为 0。

**本轮真实窗口逐页结果：**

- **主 Bot**：**通过。** 真实窗口 5 项导航逐页切换无白屏；在含主 Bot 的归档验收状态复放中点击「模型」，`MainModelModal` 正常打开，含模型服务下拉、取消、保存模型与关闭图标，关闭后主页面仍在；点击「继续对话」进入既有主 Bot 会话，再点固定侧栏「雕龙阁」返回插件仍正常。空态下「模型」按钮正确禁用并有 title 提示。
- **创作**：**通过。** 输入想法、选平台、保存草稿后按钮立即反馈、底部出现「草稿已保存。」toast、顶部显示草稿标记；清空草稿后输入框清空、清空入口消失；成功/失败均由 jsdom 失败夹具覆盖。附件上传 / 记录归档 / 删除在自动化中覆盖；真实窗口归档记录后删除确认框可打开、可取消、确认后 toast 并消失。
- **Bot**：**通过。** 新建临时 Bot（字段必填校验、保存）、编辑简介并保存、删除 Bot 均成功并有 toast；新建/编辑 Radix Dialog 能开能关，`新建 Bot` 弹窗截图见下。
- **Skill**：**通过。** 上传 Skill 弹窗打开并关闭、A/B 弹窗打开、DSH 评审 Radix Switch 可切换（`aria-checked` 1→0）、关闭恢复页面；发布 stable 后按钮消失并出现「回滚上一版」；回滚成功并反馈；发布/回滚状态刷新后无 busy 残留。真实模型 A/B 未在本轮再次付费调用（自动化与确定性契约覆盖），这是能力范围限制。
- **平台**：**通过。** 新建临时平台（创建按钮）、编辑保存、删除均有 toast 与列表刷新；Radix Dialog 打开/关闭正常。
- **错误 / 繁忙 / 重复点击**：由 `test/client-resilience.test.tsx`（8 tests）+ API / bootstrap 新测试覆盖——请求超时与 abort、坏 snapshot 可重试、单页与壳层 ErrorBoundary、Modal busy 时 Esc/遮罩/X 均不能关、ConfirmDialog 请求态、上传运行中字段锁定、删除失败确认框不关闭、开始对话在打开原生会话完成前保持 loading 且防重入。真实窗口的失败注入不在此轮范围。

**v0.10.1 新真实窗口截图：**

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v0101-main-model.png](screenshots/v0101-main-model.png) | 主 Bot · 点击「模型」后正常打开 | 居中「主 Bot 模型」纸底弹窗；「模型服务」下拉「跟随 DSH 默认模型」、说明、取消 / 保存模型 / 关闭图标均存在；背景主 Bot 页未白屏。 |
| [screenshots/v0101-bot-editor.png](screenshots/v0101-bot-editor.png) | Bot · 新建 Bot | 名称、简介、设定、Agent、模型服务 / 模型 / 推理等级字段完整；初始保存按钮禁用；Radix Dialog 正常显示。 |
| [screenshots/v0101-skill-compare.png](screenshots/v0101-skill-compare.png) | Skill · A/B 调试弹窗 | A v1 stable / B 草稿；任务为空时开始对比禁用；DSH 评审 Switch 与评审标准可见；共享 React 修复后的 Radix Switch 正常显示。 |
| [screenshots/v0101-create-saved.png](screenshots/v0101-create-saved.png) | 创作 · 保存草稿反馈 | 草稿标记、写好的想法、Bot 与平台已选、底部「草稿已保存。」toast；页面无卡死。 |

以上新图均裁掉 DSH 外部侧栏，已用 `read_image` 人工核对；manifest / SHA-256 见 [v010-manifest.json](screenshots/v010-manifest.json)。**未在真实窗口验证：** 失败注入 / 超时重试 / ErrorBoundary 的实际屏幕、真实模型 A/B 再次付费运行、系统级锁屏恢复场景（锁屏期间会话暂停，解锁后重新验收通过）。这些由自动化或前轮记录覆盖，不冒充真实窗口新证据。

> 以下为 v0.10.0 架构迁移时的历史验收记录，其中「弹窗 / Switch 尚未真实重验」的限制已由上面的 v0.10.1 章节关闭；原记录保留以便追溯。

## v0.10.0 架构迁移结论（历史）

**主 Bot 页 v0.10.0 架构迁移：通过（有条件）。** 候选包真实窗口的三种主 Bot 页面状态（空态、待确认卡、确认后执行中）均已重新拍摄并人工核对；长期记忆区只显示 MemOS 官方插件说明与 Viewer 外链，旧的候选 / 置顶 / 暂停 / 编辑 / 导入导出 UI 已消失。真实任务书→确认卡→执行启动链路通过；执行启动后真实会话继续运行，完成工具结果与真实会话记录见「复验记录」及 [TESTING.md](TESTING.md) 2.3。

**其他页面：有条件通过（沿用 v0.9 视觉基线，未在本轮重新逐页截图）。** 创作 / Bot / Skill / 平台页面本轮只做了自动化与真实主 Bot 页面回归；候选包未改变其布局 / tokens。它们的 v0.9.0 真实窗口截图保留为历史基线，不能冒充 v0.10.0 重拍证据。当前主题、颜色、控件几何与 v0.9 一致；Radix Dialog / AlertDialog / Switch 的变更由 jsdom 契约与构建验证覆盖，**真实窗口逐个打开弹窗 / Switch 尚未重验**。

## v0.10.0 截图证据（历史）

| 文件 | 页面 / 状态 | 人工复核 |
|---|---|---|
| [screenshots/v010-main-empty.png](screenshots/v010-main-empty.png) | 主 Bot · 空态（全新 seed，无会话 / 卡片 / 任务） | 真实候选包首次打开 / seed 后的主 Bot 页；顶部主 Bot 会话卡、空待确认、空任务、长期记忆说明与打开 MemOS Viewer 链接。确认旧记忆管理按钮不存在；暖纸、墨绿主按钮、衬线标题与 v0.9 基线一致。 |
| [screenshots/v010-main-approval.png](screenshots/v010-main-approval.png) | 主 Bot · 真实任务书已保存后的待确认卡 | 真实模型任务书《上下文工程：常驻少而硬，按需多而准》（大模型研究 / 小红书图文）生成的待确认卡，含拒绝与墨绿「确认执行」；任务区显示待确认任务与打开工作会话；长期记忆区只有 MemOS 说明、Viewer 地址与链接，旧管理卡片不存在。 |
| [screenshots/v010-main-executing.png](screenshots/v010-main-executing.png) | 主 Bot · 用户点击确认后、执行进行中 | 顶部提示「已确认，Host 已按确认内容触发下一步。」；旧待确认卡消失，待确认区为空态；任务区新增执行任务（进行中）与原任务书任务，显示「执行会话已启动。」；0 项待确认 / 1 项进行中。 |

三张图均来自真实 DSH Desktop 窗口与本次候选包（非 jsdom / 非旧版截图），窗口左侧 DSH 外部侧栏已裁掉；manifest 记录页面 / 状态 / 复核说明 / SHA-256。**主 Bot 页完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录**，三张当前证据与下面的判定共同满足；旧 `v010-main-memory.png` / `v010-main-skill-complete.png` 已随自研记忆管理 UI 一起删除，不再引用。

### 逐页判定（v0.10.0 历史）

- **主 Bot**：**通过（有条件）**。空态、真实待确认、确认后执行启动三态在真实窗口正确；hover / 禁用 / 错误态在 jsdom 测试中，未用真实窗口逐一打开。模型弹窗 / 继续对话入口在截图中可见；本轮没有在真实窗口改主 Bot 模型。
- **创作**：**有条件通过（沿用历史基线）**。数据窗口与页面代码只随 SQLite / Zod 迁移做无视觉变化改造；本轮未重拍。参见 `screenshots/v09-create.png`。
- **Bot**：**有条件通过（沿用历史基线）**。模型 / 推理等级与 Bot 卡片视觉未变；本轮未重开真实 Bot 编辑弹窗，参见 `screenshots/v09-roles.png`、`screenshots/v09-role-editor.png`。
- **Skill**：**有条件通过（沿用历史基线）**。Skill A/B 弹窗中的 Switch 已换 Radix 但真实窗口未重新打开；jsdom 契约覆盖 focus / role / aria-checked。参见 `screenshots/v09-skills.png`、`screenshots/v09-skill-compare.png`。
- **平台**：**有条件通过（沿用历史基线）**。参见 `screenshots/v09-platforms.png`。
- **设计系统**：暖纸 `#edece4` 画布、墨绿 `#294a39`、衬线标题、220px 暖炭侧栏、10px 控件圆角与浅纸卡片保持一致；未新增全局 token；Radix portal 留在 `.cs-shell` 内，截图中弹窗 / 主页面板未出现样式逃逸（空态、待确认、执行中三张）。

## 证据归档 / 数据来源声明（v0.10.0 历史）

- 真实候选包：`.releases/_tmp/v010-arch-candidate/wujiaming88-dsh-creator-studio-0.10.0.tgz`（SHA-256 `4d3da394…`），在真实 DSH 窗口中安装并重载；`studio.db` 首次打开创建，seed 4 Bot / 10 Skill / 3 平台，旧 `studio.json` / `memory.json` 未参与。
- 截图前已归档旧 JSON、旧备份、旧 `briefs/`、旧 `sessions/` 到 `/tmp/cs-v010-legacy-archive-20261220-2245`；当前截图中的主 Bot 会话与任务来自 2026-12-20 22:45–22:57 的真实模型运行，未修改 Bot 模型配置（DSH 默认 `ark / deepseek-v4-1-flash-261214 / Max`）。
- v0.10.0 当时的 manifest：`docs/screenshots/v010-manifest.json`（v0.11.0 当前截图证据见本页顶部 `v011-manifest.json`）；历史视觉基线保留：v0.6.1 17 张、v0.8 1 张、v0.9 6 张，分别由 `v06-manifest.json` / `v08-manifest.json` / `v09-manifest.json` 记录。旧截图中的「配置」页、旧导航或自研记忆管理不代表当前界面。
- 本轮真实模型调用与 MemOS 记录见 [TESTING.md](TESTING.md)。DSH 会话 / 附件 / 媒体产物不在本仓库或 Studio DB 中。

## 历史视觉基线（仅用于未改动页面参考，不代表 v0.12 当前截图）

- v0.6.1：`screenshots/v06-create.png`、`screenshots/v06-create-attachments.png`、`screenshots/v06-create-records.png`、`screenshots/v06-archived-records.png`、`screenshots/v06-brief-review.png`、`screenshots/v06-execution-started.png`、`screenshots/v06-roles.png`、`screenshots/v06-role-editor.png`、`screenshots/v06-skills.png`、`screenshots/v06-skill-reference.png`、`screenshots/v06-skill-upload.png`、`screenshots/v06-skill-uploaded.png`、`screenshots/v06-skill-compare.png`、`screenshots/v06-platforms.png`、`screenshots/v06-config.png`、`screenshots/v06-model-modal.png`、`screenshots/v06-platform-editor.png`
- v0.8：`screenshots/v08-skills.png`
- v0.9：`screenshots/v09-create.png`、`screenshots/v09-roles.png`、`screenshots/v09-role-editor.png`、`screenshots/v09-platforms.png`、`screenshots/v09-skills.png`、`screenshots/v09-skill-compare.png`

## 待改进

- **v0.12.0**：真实窗口的待确认 / 任务 / 记录 / 模型弹窗四态仍使用归档 DB 复放（沿用 v0.11 的 pending 复放：1 授权卡 + 1 待确认任务书）；它们验证的是当前 UI 读取与渲染，不是本轮重新跑出的新任务。`v012-create-pending.png` 中主 Bot 对话显示的是归档主会话的历史消息，因此从中间开始滚动，属真实恢复行为。
- **v0.12.0**：本次只对既有主会话发了一条短消息（真实模型返回「收到」），未在真实窗口验证新主会话建档（首条消息即 greeting）、附件上传、完整指定消息或批准 / 拒绝写操作；这些由 `test/main-chat.test.ts` / `test/client-create*.test.tsx` / `test/client-main-chat.test.tsx` 覆盖。
- **v0.11.0**：待确认 / 任务 / 记录 / 模型弹窗四态使用真实归档 DB 复放（为展示统一队列把已批准授权恢复为 pending，并清除创作执行字段使其回到任务书待确认）；任务仍为归档已完成记录。这些是真实窗口渲染证据，不是本轮重新跑模型后的新生成状态。`v011-create-pending.png` 的待确认总数 2 = 1 主 Bot 授权 + 1 任务书，主 Bot 卡统计只算授权卡所以显示 1 项待确认；语义一致但可在后续考虑在总控卡区分两类。
- **v0.11.0**：窄屏（<=1040px）时右侧工作台收成页头下横向入口条，仅由 CSS 规则与 jsdom 主题测试覆盖，未在真实窄窗口截图手测。
- 真实窗口尚未重拍 v0.9 的四个管理页面与各类 Radix 弹窗 / Switch 状态；下一轮全页面验收需补拍并更新 manifest（当前只在自动化 / jsdom 覆盖）。这是证据范围限制，不是已知功能缺陷。
- 长期记忆区目前只验证了 MemOS Viewer 200 与自动采集；Viewer 页面本身的视觉不属于雕龙阁页面（未截图），且 MemOS 尚未形成 L2 policy / world model，实际召回命中未观测。
- 主 Bot 在执行启动后页面显示「进行中」是真实状态；长任务可能持续数分钟。没有证据表明存在页面错误或 console 错误，但未用 DevTools 做 console 审计。

## 尚未验证

- **v0.12.0**：未在真实窗口上传附件并观察消息附件 chip / 待用附件 / 任务书继承；未在真实窗口保存主 Bot 模型、批准 / 拒绝或执行；未验证新主会话首次 greeting 与完整 `【本次指定】` 前缀（仅自动化）。窄屏入口条、深色 / 英文 UI、真实屏幕阅读器与 console 审计未手测。
- **v0.11.0**：本轮没有发起新的付费模型调用、没有在真实窗口写模型配置或点击开始创作 / 确认执行 / 拒绝；这些路径由归档 DB 复放与 jsdom 覆盖。`继续对话` 只验证打开既有主 Bot 会话并返回，未发送新消息。
- **v0.11.0**：创作页窄屏横向入口条、深色模式、英文 UI、真实读屏与键盘全链路未手测；可见文本、按钮 focus-visible 与 aria 结构由 DOM 测试与代码契约覆盖。
- 新架构下真实窗口：Skill 新建 / 迭代 / A/B / 发布与发布确认卡、Skill 回滚、附件上传、模型弹窗、真实 Rollback / 拒绝路径、插件重载后的 interrupted 恢复。这些由自动化 / deterministic bridge 覆盖，旧原型真实证据不作数。
- MemOS 长期记忆的形成（policies / world models）与真实召回命中；Viewer 之外的管理操作不在雕龙阁范围。
- 四媒体工具本轮未真实付费调用；媒体生成质量 / 真实延迟未重新验证。
- 深色模式、窄屏 / 手机、英文 UI、其他模型 / 提供商、aria 实际屏幕阅读器测试；固定浅色与简体中文是当前范围。
- CI workflow 仅在本地按同样命令验证，尚未观察到远端 GitHub Actions 实际运行（推送 feature 分支后以运行结果为准）。

## 复验记录

- 2026-12-21 11:03–11:11：在 `feat/v012-main-chat-composer` 分支构建 v0.12.0 候选包并两次安装自测：先发现既有主会话 `sessions.retain` 在 DSH 会话列表刷新前报 unknown session，改为 `waitForNativeSession` 后重试恢复；再修正对话 log 高度与自动滚到底部，使 1512×948 窗口的唯一 composer 完整可见。最终证据来自 `.releases/_tmp/v012-candidate3/…`（SHA-256 `8a303260…`），`plugin_manager install_bundle` 返回 applied。
- 2026-12-21 11:12–11:14：既有主会话 DB 真实发送「你好，请只回复“收到”，不要调用任何工具。」收到「收到」；真实选择「大模型研究」和「小红书图文」；打开模型弹窗后取消；分别拍 `v012-create-chat.png` / `v012-create-choice.png` / `v012-create-model.png`。
- 2026-12-21 11:14–11:15：换上 `/tmp/cs-v011-verification/pending` 的归档 pending DB（插件 disable→enable），真实窗口验证 Notice、统一待确认队列、审阅任务书 →「返回对话」、任务视图、创作记录与「复用为对话输入」成功；拍 `pending / approvals / brief-review / tasks / records` 五张。
- 2026-12-21 11:15 之后：移走 fixture、删除测试 DB 并经插件 disable→enable 重建 fresh seed，拍 `v012-create-start.png`；核对 4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot。验收证据在 `/tmp/cs-v012-verification/`，截图与 manifest 在仓库；待正式 tag 后重新安装正式 tarball 并保持 fresh seed。
- 2026-12-21 10:07–10:11：在 `feat/v011-create-workspace` 分支构建 v0.11.0 候选包；`plugin_manager install_bundle` 安装 `.releases/_tmp/v011-candidate2/wujiaming88-dsh-creator-studio-0.11.0.tgz`（SHA-256 `7a7cbb6a…`）返回 applied，在真实 DSH 窗口重新打开雕龙阁，看到 composer 主区 + 右侧创作工作台侧栏，五项旧导航中已无独立主 Bot。
- 2026-12-21 10:12–10:18：先以 fresh seed 拍 `v011-create-composer.png`；再以 `/tmp/cs-v010-verification-evidence` 归档 DB 的 pending 复放状态拍 pending / approvals / brief-review / tasks / records / model 六张。真实窗口点击验证：查看待确认 → 审阅任务书 → 返回新创作；模型弹窗打开后取消；继续对话进入既有主 Bot 原生会话再返回；全局导航 Bot / Skill / 平台 / 创作逐项切换并回到 composer。
- 2026-12-21 10:17–10:18：验收后再次删除测试 DB 并经 disable→enable 重建 fresh seed；核对 4 Bot / 10 Skill / 3 平台 / 0 creation / 0 draft / 0 job / 0 approval / 空 main_bot。候选包与验证证据保存在 /tmp，截图与 manifest 保存在仓库；待发布正式 tag 后重新安装正式 tarball 并保持 fresh seed。
- 2026-12-20 22:43：构建并打包 **v0.10.0 架构候选包** `4d3da394…`，`plugin_manager install_bundle` 返回 applied；刷新真实 DSH 窗口后主 Bot 页首次打开，`studio.db` 新建并 seed（4 Bot / 10 Skill / 3 平台）。
- 22:45–22:57：真实主 Bot 会话启动（会话 `creator-studio-80c6…`）、用户请求派发上下文工程小红书图文 → 主 Bot 调用主控工具 → 工作会话保存任务书 → `approval_4742c1d7f00e` 待确认 → 用户点击确认 → 新执行 job / 会话启动。真实窗口截图 `v010-main-approval.png`（22:49 后）、`v010-main-executing.png`（22:57 后）。
- 23:13:19：因真实执行者长时间在字数 / 段落自检上微调，用户在真实执行会话里插话要求停止继续微调并只做最终自检；23:14:24 执行会话调用 `creator_studio_execution_complete`，`job_1ad16bcea58a` 变 completed、`creations.completed_at=2026-12-20T15:14:24.411Z`（完整证据见 [TESTING.md](TESTING.md) 2.3）。
- 23:14–23:15：真实验收 `studio.db*` 与任务书归档到 `/tmp/cs-v010-verification-evidence/`；删除测试 DB / briefs / sessions，经插件 disable→enable + 刷新重载后新库 seed 为 4 Bot / 10 Skill / 3 平台 / 0 creation / 0 job / 0 approval / 空 mainBot；打开主 Bot 页补拍 `v010-main-empty.png` 并核对 MemOS Viewer 标题 / 链接与旧 UI 不存在。**交付前 Studio DB 保持全新 seed 状态，不恢复旧 JSON。**

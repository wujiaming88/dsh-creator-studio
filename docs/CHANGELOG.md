# 雕龙阁 · 发布记录

> 按时间倒序记录各版本的产品变化、发布与验收事实。当前产品说明见 [README](../README.md)；自动化与真实验证见 [TESTING.md](TESTING.md)、[UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)、[REMOTE-ACCEPTANCE.md](REMOTE-ACCEPTANCE.md)。旧版本中的界面、数据与行为只代表当时版本，不代表当前实现。

## v0.29.7：远端配置页页头操作去重

- **问题**：远端配置页顶部同时有「刷新状态」「添加主机」两个文字按钮：刷新与壳层右上角刷新图标重复；添加主机还与空态「手动添加主机」、SSH 发现行 `+` 形成多处入口；页头操作占用标题区空间且与 220px 侧栏 + 双栏工作区的层级不匹配。
- **修复**：移除页头两个文字按钮。全局刷新统一由顶栏刷新图标承担：`refreshTopbar` 刷新 Host store 后始终递增 `remoteRefreshToken` 并传给 `RemoteConfigPage`；配置页收到 `refreshToken` 变化时静默重载 Bot 快照、模型配置与运行时目录（模型数据此前也未随刷新重载，本次一并补齐）。手动添加入口移到左侧「主机」标题右侧的 `+` IconButton（`label='添加主机'`、`title='手动添加主机'`，与计数 Badge 放在 `.cs-remotePaneHeadActions`）；没有已保存主机时不渲染该按钮，只保留右侧空卡 `EmptyState` 的「手动添加主机」主按钮以及 SSH 发现行的逐条 `+`，避免重复入口。
- **版本**：插件 `0.29.7`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.7 已通过 PR [#170](https://github.com/wujiaming88/dsh-creator-studio/pull/170) 合入 main（merge `9128d7920af196aa968b0c52804d5b98354e44b5`），annotated tag `v0.29.7`；官方 tarball SHA-256 `bbd01da7545ccdd6371e65c7871450bc3998a897c89a11aac82ac53431809a5e`，解包 plugin version `0.29.7`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.7`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `adda2fa5…` / `e5b54a24…` / `e3042c2e…` / `f9c3f51a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `adda2fa5…`、archiveHash `e3042c2e…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

## v0.29.6：折叠导航图标提供提示

- **问题**：侧栏收起为图标轨道后，四个导航按钮只靠原生 `title`，悬停不显示或延迟不一致，用户无法判断图标对应的页面，也看不到待处理数量。
- **修复**：`factory.tsx` 在 `sidebarCollapsed` 时用共享 `Tooltip`（`side='right'`、`align='center'`、250ms）包裹每个导航按钮；悬停 / 聚焦图标显示入口名，有待处理数量时显示「{label} · {count} 项{unit}」（如「Skill · 2 项待发布」/「创作 · 1 项待确认」）。`aria-label`（含数量）保留；移除导航按钮原生 `title`，避免双提示与浏览器延迟差异。浮层沿用 v0.29.5 的壳内 `.cs-tooltipHost` 深墨主题；展开态不显示提示，按钮点击 / 路由不变。
- **规范**：AGENTS.md / DESIGN.md / docs/COMPONENTS.md / README.md 同步折叠导航的提示规则与组件选型。
- **版本**：插件 `0.29.6`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.6 已通过 PR [#168](https://github.com/wujiaming88/dsh-creator-studio/pull/168) 合入 main（merge `21cef1281378974e7c1d360fc3be8c3dd5602758`），annotated tag `v0.29.6`；官方 tarball SHA-256 `588f63297c3d78e7b5d99c57ea384ba61841d7d918797dbe735d0048da16e7b3`，解包 plugin version `0.29.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `19cf4635…` / `0480cc8b…` / `28877501…` / `ab637f6b…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `19cf4635…`、archiveHash `28877501…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

## v0.29.5：提示浮层继承壳内主题

- **问题**：`Tooltip` / `InfoTip` 使用 Radix Portal 直接挂到 `document.body`，脱离了 `.cs-shell` 的 CSS 变量作用域；`--cs-ink` / `--cs-ink-bone` 等变量在浮层上未定义，导致 `.cs-tooltip` 背景透明、文字沿用下层深色，在浅色页面上与标题 / 按钮叠加不可读。
- **修复**：两者改为在组件内渲染 `.cs-tooltipHost`（`position: fixed; inset: 0; z-index: 130; overflow: visible; pointer-events: none`）并把 Portal 挂入该宿主；宿主是 `.cs-shell` 的 DOM 后代，继承暖纸墨绿 token，浮层恢复深墨底 + 浅纸色文字、边框、阴影与同色箭头。`Tooltip` 的内容通过 `useLayoutEffect([Boolean(content)])` 绑定，内容由空变为非空时也能挂到壳内宿主；`InfoTip` 同样处理。
- **规范**：DESIGN.md / AGENTS.md / docs/COMPONENTS.md 写明 Portal 必须留在壳内主题作用域，不得直接挂到 `document.body`；新增 `cs-tooltipHost` 样式。
- **版本**：插件 `0.29.5`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.5 已通过 PR [#166](https://github.com/wujiaming88/dsh-creator-studio/pull/166) 合入 main（merge `6256e1e5d711b35600114d5e6bf6ddb40aa864c6`），annotated tag `v0.29.5`；官方 tarball SHA-256 `fc188cc9ee1158b7510dd00d119cfdcfbdd699dc0e38a58673659d7832ed49dc`，解包 plugin version `0.29.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `49aefe72…` / `15f9ba43…` / `36761ff0…` / `f76b685e…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `49aefe72…`、archiveHash `36761ff0…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

## v0.29.4：提示体系与后台刷新降噪

- **问题**：远端工作区后台刷新只是低优先级活动，却以完整横幅显示在 composer 上方，视觉上抢占主操作区；项目内提示的 tone 只有 warn / info 两种，`tone="warning"` 实际会被当成 info，缺少统一的重要性分层与可复用的一次性反馈组件，容易在不同页面继续出现醒目但不重要的提示。
- **规范**：在 DESIGN.md 建立「提示与反馈体系」，按重要性规定 quiet（低语状态：后台刷新 / 同步，无边框 / 无底色、附标题或所属区块、不自动朗读，不占 composer / 主操作）、inline（上下文提示）、strong（需行动，带 action）、字段错误（InlineError）、全局一次性反馈（Toast）、解释（Tooltip / InfoTip）、阻断决策（Modal / ConfirmDialog）；类型统一为 neutral / info / success / warning / error，并规定载体选择、位置、去重、读屏语气与复用门禁。
- **组件**：`Notice` 支持 `tone` + `prominence`（quiet / inline / strong）与 `live`，兼容 `warn` → `warning`、`danger` → `error`；quiet 使用 `aria-live="off"`，error 或 strong warning 为 alert。新增 `Toast` 组件，壳层不再手写 toast 结构；全局 Toast 的类型与图标、标题 / 正文样式可复用。
- **落地**：`CreateWorkspace` 新增 `titleStatus` 插槽；远端创作页的后台刷新从 composer 上方移到页头标题旁，显示 quiet 状态「正在后台刷新…」，`title` 保留完整说明「正在后台刷新远端工作区… 当前显示上次确认的内容。」，不自动朗读；远端配置页的保存 / 部署 / 运行时成功通知改为 success，待更新 / 提示失败使用 warning。
- **版本**：插件 `0.29.4`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.4 已通过 PR [#164](https://github.com/wujiaming88/dsh-creator-studio/pull/164) 合入 main（merge `b95658786db23cd7857efa0ee34d19f425f38422`），annotated tag `v0.29.4`；官方 tarball SHA-256 `63cf94b4f53ece706d787160034c5741ecd2a1ba7f8bb3c25d67f19aeccf3b74`，解包 plugin version `0.29.4`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.4`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `17c1c33b…` / `e28c028e…` / `0ba8db11…` / `47c5e9a3…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `17c1c33b…`、archiveHash `0ba8db11…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。

## v0.29.3：主导航可收起为图标轨道

- **交互**：桌面端侧栏品牌行右侧新增「收起」按钮；点击后 220px 侧栏收起为 68px 图标轨道，只保留品牌标、创作 / Bot / Skill / 远端图标与右上角计数徽标；再点展开图标恢复展开态。偏好保存在浏览器 `creator-studio.sidebar.collapsed`（`'1'` / `'0'`），存储不可用时不影响当前会话切换。
- **可访问性**：导航按钮始终带 `aria-label`（含数量），收起态补 `title`；切换按钮有「收起侧栏」/「展开侧栏」`aria-label` / `title` 与 `aria-expanded`；宽度过渡遵守 `prefers-reduced-motion`。
- **响应式**：≤860px 保持顶部横向导航并隐藏切换按钮；收起态仅在 ≥861px 生效。
- **图标**：本地图标注册表新增 `sidebarCollapse`（`PanelLeftClose`）/ `sidebarExpand`（`PanelLeftOpen`），仍只从 Lucide 经 `src/client/icons.ts` 暴露。
- **版本**：插件 `0.29.3`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.3 已通过 PR [#162](https://github.com/wujiaming88/dsh-creator-studio/pull/162) 合入 main（merge `e3b52e9c51d6889a0edf3ad938c4b4ede84851f8`），annotated tag `v0.29.3`；官方 tarball SHA-256 `84b48da78ff32f4114736d80a5bc140969bf950ca1a2497350a0080e3efb0b69`，解包 plugin version `0.29.3`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.3`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `c0b46fd5…` / `a4dade77…` / `560c92a9…` / `f33fb4d2…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `c0b46fd5…`、archiveHash `560c92a9…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。

## v0.29.2：悬停提示不遮挡主机信息

- **问题**：「运行中任务」状态胶囊整体被包进 Tooltip，鼠标扫过即弹出；提示从胶囊正上方展开，直接盖住主机名、接入方式和阶段徽标，且悬停触发器没有键盘入口，说明文字只是一整块无标题长句。
- **修复**：`ui-kit.tsx` 的 `Tooltip` / `InfoTip` 支持 `heading`、`align`、`delayDuration`（默认 250ms），内容拆成提示标题与正文；`remote/config-page.tsx` 移除胶囊外层的 Tooltip，改为紧邻的 20px InfoTip 按钮（`label='运行中任务说明'`），提示 `side='right'`、`align='start'`、`heading='运行中任务'`，只有有意悬停、聚焦或点击图标才展开，位于状态行右侧并向下展开，不遮挡主机标题 / 徽标。
- **规范**：AGENTS.md / DESIGN.md / docs/COMPONENTS.md 写明状态胶囊不是提示触发器，说明入口用紧邻 InfoTip，并通过 `side` / `align` 避开标题与操作区。
- **版本**：插件 `0.29.2`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.2 已通过 PR [#160](https://github.com/wujiaming88/dsh-creator-studio/pull/160) 合入 main（merge `d91a9832709df376b68b203c888a4d3d49c4ec6b`），annotated tag `v0.29.2`；官方 tarball SHA-256 `e16e360c93f07df46e9d764116ddc73f35b4a0b6893d0192c5104914a62dc1f0`，解包 plugin version `0.29.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `a3395bfe…` / `271007a7…` / `ac0bdbdc…` / `1ee89e5d…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `a3395bfe…`、archiveHash `ac0bdbdc…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。

## v0.29.1：远端创作页先展示、后台刷新

- **问题**：Host 的 `runtime` 快照只保存在 Host 进程内存。DSH 重载或 Host 重启后，`RemoteSessionStore` 可能在 Host 快照到达之前创建；原逻辑只在首次创建 store 时预填，导致 Host 已就绪但 store 为空，打开创作页仍整屏显示「正在读取远端工作区」旋转器。首次冷启动也没有任何工作区线索。
- **修复**：`RemoteSessionStore` 按 hostId + deploymentId 在 `localStorage` 缓存最后一次确认的远端快照（拒绝不匹配 / 损坏 / 超限数据，不保存草稿或密钥）；factory 创建 store 时优先用 `RemoteView.runtime`，否则读取缓存；`RemoteCreatePage` 将 `RemoteView.runtime` 作为只读 fallback 立即渲染并同步进 store，随后在后台请求最新快照。已有快照时在 composer 上方显示「正在后台刷新远端工作区… 当前显示上次确认的内容。」。
- **冷启动骨架**：完全没有缓存时不再显示整屏旋转器，而是渲染保留主机名与「正在读取远端工作区」状态的工作区骨架（上下文胶囊、消息、composer 占位），后台读取完成后直接替换为真实内容。
- **并发去重**：fallback 数据触发当前会话回退时，初始加载期间不额外调用 `refreshFor`，避免同一目标重复请求；`getRemoteSessionStore` / 部署身份重置后的 store 继续绑定缓存键。
- **版本**：插件 `0.29.1`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与远端协议不变。

v0.29.1 已通过 PR [#158](https://github.com/wujiaming88/dsh-creator-studio/pull/158) 合入 main（merge `a7d3925207adc1e520f0c64d49ff03a67d3425f1`），annotated tag `v0.29.1`；官方 tarball SHA-256 `b2069bdc3025d3e62b6f8b81a9765fe95fb09aec228c8607c4a1779ff80aeeb0`，解包 plugin version `0.29.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `fc5ce4c8…` / `601acadc…` / `2da1fa71…` / `fa51627a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `fc5ce4c8…`、archiveHash `2da1fa71…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（验收时桌面已解锁，但 DSH 窗口有用户活跃会话与运行中任务，为避免打断未重载）。

## v0.29.0：控件优先与图标系统

- **规范固化**：配置、状态与元数据不再以纯文本标签或整段平铺文本承载；可选项 / 开关 / 页内切换使用 `Select` / `Switch` / `SegmentedControl` / `Tabs` 等控件；简单说明改用 `InfoTip` / `Tooltip`，概览数字用 `Stat`，状态与元数据用带 `icon` 的 `Badge` / `Chip`。规则写入 [AGENTS.md](../AGENTS.md)、[DESIGN.md](../DESIGN.md)、[docs/COMPONENTS.md](COMPONENTS.md) 与设计 / 组件契约测试。
- **图标库**：引入 Lucide（`lucide-react`，ISC / Feather MIT）并在 `src/client/icons.ts` 维护语义注册表与旧名称别名；`Icon` 统一渲染，页面禁止手写 SVG path 或直接依赖第三方图标包。新增图标库许可见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
- **组件库**：`ui-kit.tsx` 新增 Radix `Tabs` / `TabPanel` / `Tooltip`、`InfoTip`、`Stat`，`Badge` / `Chip` 支持 `icon`；`Tooltip` / `Tabs` 继承 Radix 的无障碍语义与焦点管理，图标库与控件保持仓库内可扩展。
- **远端配置页**：手写 `role="tab"` 文本按钮改为 Radix `Tabs`（图标 + 文字）；模型概览改为 `Stat`，主机 / 模型 / Bot / 运行时元数据改为图标 `Chip` / `Badge`；Bot 简介、DSH 说明、后台继续等解释性文字改为 `InfoTip`；Bot 卡片加入 `RoleAvatar`、来源版本 / hash / Skill 胶囊。
- **其他页面**：Bot 卡片模型改为 `cpu` 图标 `Chip`；Skill 库标题与计数、stable / 草稿徽标补充图标；本地创作页任务书 / 对话规则提示与工作位置说明改为 `InfoTip`。
- **版本**：插件 `0.29.0`；远端运行时保持 `0.28.3`（本次为客户端 UI 与依赖调整）；数据模型、26 个动作、7 个工具、SQLite schema 与动作 API 不变。

v0.29.0 已通过 PR [#156](https://github.com/wujiaming88/dsh-creator-studio/pull/156) 合入 main（merge `8e741c6e3472b87d5bbdb2d700a75434ff707634`），annotated tag `v0.29.0`；官方 tarball SHA-256 `c82ae1b992e4f86bbb4e92e8d49b60a83f1de059b0e930741236e495758a7095`，解包 plugin version `0.29.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `e1954900…` / `faa0b212…` / `a491e584…` / `3a322f01…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `e1954900…`、archiveHash `a491e584…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
## v0.28.6：缩短托管远端建连耗时

- **诊断**：托管远端每次建连原来要串行发起 6 次独立 SSH（首次 serviceInfo 的 root 校验、环境 probe、service.json 读取，回环隧道，以及 client 首次取 token 时再次 probe + 读取 service.json）；实测 `devbox2` 完整 `connect()` 约 5.0–5.5 秒，其中 SSH 往返约 3.4–3.9 秒。网络本身正常：单次 SSH 约 0.62–0.72 秒，远端本机 `/capabilities` 24–28ms、`/snapshot` 约 0.5 秒。
- **优化**：`RemoteServiceManager.serviceInfo()` 合并为一次 SSH（解析并校验 root 后直接读取 `service.json`，Node 不存在返回 null）；`LocalRemoteController.connect()` 在首次登录时复用刚刚读取的 `info.token`，之后读取 token 仍重新核验服务状态。快速 mux 重连与失败回退路径不变。
- **实测**：同一 `devbox2`、同一运行时下，`LocalRemoteController.connect()` 从 5.0–5.5 秒降到 **2.3 秒左右**（多轮 2.28–3.12 秒，约 -41%～-55%）；剩余约 0.69 秒服务信息 + 0.57 秒隧道 + 0.40 秒客户端握手 + 0.77 秒快照。
- **版本**：插件 `0.28.6`；远端运行时保持 `0.28.3`；数据模型、26 个动作、7 个工具、SQLite schema 与界面不变。

v0.28.6 已通过 PR [#154](https://github.com/wujiaming88/dsh-creator-studio/pull/154) 合入 main（merge `e4b06fefbd7a558e208cfdd89cbdd3c8ee0b181a`），annotated tag `v0.28.6`；官方 tarball SHA-256 `b55083ec95d80d0fa47663ae6e59dd02c6d0d8d7a008f0c36a74ae906f2e3db0`，解包 plugin version `0.28.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `197c2a7e…` / `a403987f…` / `11824581…` / `48929270…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `197c2a7e…`、archiveHash `11824581…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
## v0.28.5：ACP 会话支持媒体生成工具

- **问题**：远端 Codex / Claude Code 会话的 Studio MCP Server 只注册任务书保存与完成工具，工具清单缺少 4 个媒体生成工具，ACP 会话无法生成配图 / 视频 / 音频 / 3D 产物。
- **修复**：`src/host/remote/mcp-server.ts` 的 stdio MCP 工具清单加入 `creator_studio_image_generate` / `creator_studio_video_generate` / `creator_studio_audio_generate` / `creator_studio_3d_generate`（schema 来自 `createMediaTools`）；`RemoteStudioCoordinator.runMcpTool` 将媒体工具调用交给 `runAcpMediaTool`，复用远端 DSH 的生成模型目录与 `ARK_API_KEY` 凭据，产物写入会话 `outputs/`。
- **幂等与隔离**：ACP 媒体调用与 DSH 原生工具共用 `mediaReceipt` 持久回执（同调用身份同参数返回已提交结果、参数冲突拒绝、`unknown` 不重发付费请求）、`businessRevision` 递增与终止 epoch 隔离；迟到结果不会发布为成功。
- **范围**：ACP Studio MCP Server 暴露 6 个工具（任务书保存 / 完成 + 4 个媒体工具，不含 `creator_studio_skill_save`）；Host 工具面仍为 7 个，26 个动作、SQLite schema 与 UI 不变。
- **版本**：插件 `0.28.5`；远端运行时 `0.28.3`；数据模型、26 个动作、SQLite schema 与组件 API 不变。

v0.28.5 已通过 PR [#152](https://github.com/wujiaming88/dsh-creator-studio/pull/152) 合入 main（merge `17d2121a7b305b1519b769f0e3bdd18e0d20db66`），annotated tag `v0.28.5`；官方 tarball SHA-256 `d22094f2f9b829e9d584e0a891720ee722f782cdcce068b7ba94f7747d5ae21b`，解包 plugin version `0.28.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `bdf49a0d…` / `a403987f…` / `86271891…` / `62cbb771…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `bdf49a0d…`、archiveHash `86271891…`）。用户真实 `devbox2` 仍为 `0.28.2`（上次只读核对 PID 415791），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`，未升级未重启。
## v0.28.4：执行运行时卡片展示默认配置

- **配置摘要**：远端配置页「执行运行时」tab 的 Codex / Claude Code 卡片新增默认配置：默认模型、默认推理强度、默认权限模式（最大权限直接显示 `agent-full-access` / `bypassPermissions`）；准备完成后可直接看到新对话将使用的默认配置，避免误以为旧对话配置已更新。
- **版本**：插件 `0.28.4`；远端运行时保持 `0.28.2`；数据模型、26 个动作、7 个工具、SQLite schema 不变。

v0.28.4 已通过 PR [#150](https://github.com/wujiaming88/dsh-creator-studio/pull/150) 合入 main（merge `dad7a11684de59c24b9f1991162f8fed16b35208`），annotated tag `v0.28.4`；官方 tarball SHA-256 `255bbcac8d29b3fc5169749ac2e4521c48be75fabe217dfdc364dc98c8478bee`，解包 plugin version `0.28.4`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.4`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `b56b39ba…` / `a403987f…` / `f2c4c603…` / `391991cb…` 与 tag 一致；内置远端运行时 manifest `0.28.2`（hostHash `b56b39ba…`、archiveHash `f2c4c603…`）。用户真实 `devbox2` 仍为 `0.28.2`，`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`，未升级未重启。
## v0.28.3：停止 ACP 会话时清理待确认权限

- **问题**：ACP 会话在等待权限确认时执行「停止当前轮次」，会话已停止但权限请求仍留在管理器；`capabilities().activeWork` 继续为 `true`，导致远端更新仍被判定为存在运行中任务。
- **修复**：`AcpRuntimeManager.cancel()` 与适配器退出时统一清理该会话的待确认权限（以 `cancelled` 结算并广播取消交互）；停止后 `activeWork` 可回到 `false`，无需再手动拒绝权限。
- **版本**：插件 `0.28.3`；远端运行时 `0.28.2`；数据模型、26 个动作、7 个工具、SQLite schema 与组件 API 不变。

v0.28.3 已通过 PR [#148](https://github.com/wujiaming88/dsh-creator-studio/pull/148) 合入 main（merge `0f14c243a52102e1447529941bf4d1f3719b2281`），annotated tag `v0.28.3`；官方 tarball SHA-256 `6d5c1326e9f6514fa6888d163e579d21e7661039cd89a7ae494ed82971ae7ae1`，解包 plugin version `0.28.3`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.3`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `b56b39ba…` / `1e3875cf…` / `290ef1b4…` / `391991cb…` 与 tag 一致；内置远端运行时 manifest `0.28.2`（hostHash `b56b39ba…`、archiveHash `290ef1b4…`）。用户真实 `devbox2` 仍为 `0.28.0`（PID 384470），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
## v0.28.2：Codex / Claude Code 默认按最大权限运行

- **默认权限模式**：远端 Codex 默认优先 `agent-full-access`（不可用时回退 `workspace-write`），Claude Code 默认优先 `bypassPermissions`（不可用时回退 `acceptEdits`）；新建对话的运行时配置默认使用最大权限，减少逐次工具 / MCP 权限确认。
- **旧配置兼容**：已准备的运行时 profile 在 `status` / `sessionConfig` 读取时自动采用新的最大权限默认值，无需重新准备；已开始的历史对话保留原 `runtimeConfig`，如需最大权限请新建对话。
- **版本**：插件 `0.28.2`；远端运行时 `0.28.1`；数据模型、26 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。

v0.28.2 已通过 PR [#146](https://github.com/wujiaming88/dsh-creator-studio/pull/146) 合入 main（merge `fab0b73071f3052224c23fc72655ac94818a333a`），annotated tag `v0.28.2`；`pnpm release:pack v0.28.2` 生成官方 tarball（SHA-256 `e02f3fc84dfd448494e144b62a6aaa0ed89b66287f4540d29566a126ce415d58`），解包 plugin version `0.28.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `64767acb…` / `1e3875cf…` / `1ab30b7e…` / `16b6fc46…` 与 tag 一致；内置远端运行时 manifest `0.28.1`（hostHash `64767acb…`、archiveHash `1ab30b7e…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
## v0.28.1：远端执行运行时准备改为后台流程

- **问题**：在远端配置页确认「准备运行时」后，确认弹窗一直停留在「处理中…」，直到远端完成适配器安装、配置导入与探测；期间弹窗阻断页面，无法切换页面或查看其他信息。
- **后台准备**：`RemoteControlStore.startPrepareRuntime()` 在共享 store 中后台执行 `/runtime/prepare`，确认弹窗立即关闭；执行运行时 tab 以非模态提示显示「正在准备…」，可切换到其他页面，返回后继续显示状态；完成后自动刷新运行时目录并显示结果，失败显示明确错误并可直接重试。同一主机的并发准备请求会复用同一后台任务；切换主机或销毁 store 会清理本地状态。
- **测试**：新增确认弹窗立即关闭、跨重挂载保留准备状态、后台失败与重试、store 去重 / 失败 / 不支持 API 的测试；其余自动化与覆盖门槛保持不变。
- **版本**：插件 `0.28.1`；远端运行时保持 `0.28.0`；数据模型、26 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。

v0.28.1 已通过 PR [#144](https://github.com/wujiaming88/dsh-creator-studio/pull/144) 合入 main（merge `8a2f73d642aa7fa0206ddd260094d435f80675e8`），annotated tag `v0.28.1`；`pnpm release:pack v0.28.1` 生成官方 tarball（SHA-256 `797b47a9b1146459e7108151d7b8b1b60f9db35db8c132a7f4082e9c7f751a73`），解包 plugin version `0.28.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `1e3875cf…` / `77462cfc…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest 仍为 `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `77462cfc…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
## v0.28.0：远端 ACP 2.0 执行运行时（Codex / Claude Code）

- **会话级运行时**：新对话可在远端创作页上下文条选择 DSH / Codex / Claude Code，开始后锁定；新增 `conversation.runtime.set` 动作（共 26 个动作），`Conversation.runtime` / `runtimeConfig` 持久化模型、推理强度与权限模式。
- **ACP 2.0 实现**：新增 `src/host/remote/acp/`（profiles / probe / session / manager）与独立 stdio Studio MCP Server；锁定 `@agentclientprotocol/sdk@2.16.1`、Codex 适配器 `2.18.0`、Claude Code 适配器 `0.120.1`。远端私有目录安装适配器与导入最小配置（`HOME` / `CODEX_HOME` / `CLAUDE_CONFIG_DIR` 隔离），不修改系统 CLI / 全局配置，不依赖 `dsh-remote-ssh`。
- **会话能力**：Bot 设定（systemPrompt append）、绑定 Skill 挂载到 `.codex/skills` / `.claude/skills`、Studio 任务书保存与完成 MCP 工具、权限交互（允许一次 / 拒绝，重复回答幂等）、`session/resume` 恢复、模型 / 推理 / 权限模式切换、待发送队列 / `_session/steering`、取消 / 放弃；Codex 默认 `workspace-write`、Claude Code 默认 `acceptEdits`。
- **远端路由与 UI**：新增 `/runtimes`、`/runtime/prepare`、`/session/state|events|follow|queue`、`/interactions`、`/interaction/answer`；Host / `RemoteDshClient` / `LocalRemoteController` 按运行时分发，`capabilities().activeWork` 纳入 ACP。远端配置页新增「执行运行时」tab 与显式确认准备；远端创作页新增运行时选择器与 ACP 模型 / 推理选择器，ACP 隐藏 DSH Preset。
- **数据迁移**：SQLite 升级到 `user_version = 6`，`conversations` 新增 `runtime` / `runtime_config` 可空列；v4 / v5 库通过 `migrateLegacy` 事务内无损加列，业务数据保留。
- **验证**：自动化覆盖 ACP 配置隔离、探测、真实协议会话、管理器、MCP 脚本、远端路由 / 客户端 / 控制层、StudioEngine 运行时动作、Skill 多目录、Prompt 与 UI；在 `devbox_sg` 隔离 DSH 服务中 Codex / Claude Code 均跑通「运行时选择 → Bot 设定 → Skill → 任务书保存 → 开始创作 → 完成」闭环；未升级 / 重启用户真实 `remote-primary`（0.27.4，PID 117841）与 `devbox2`（0.27.6，PID 343533）。
- **版本**：插件 `0.28.0`；远端运行时 `0.28.0`；本地 SQLite schema v6；26 个动作、7 个 Host 工具；ACP 2.0 仍为 Preview，仅支持远端执行运行时。

v0.28.0 已通过 PR [#142](https://github.com/wujiaming88/dsh-creator-studio/pull/142) 合入 main（merge `c9fe526605a1bb778783aae5e37baea743473704`），annotated tag `v0.28.0`；`pnpm release:pack v0.28.0` 生成官方 tarball（SHA-256 `57da119c5b2f15071a8ae11a10563e219a7a53650acaa2968dbcecd3fc2489a4`），解包 plugin version `0.28.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `3faa5845…` / `593abfb5…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `593abfb5…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
## v0.27.29：上下文胶囊独占整行，完整显示文字

- **问题**：上下文胶囊与右侧顶部操作共用一行时，可用宽度被压缩；虽然五个胶囊排成一行，但 Bot、模型等长值被截断（出现省略号或文字被遮挡）。
- **整行布局**：`.cs-createHeading` 改为 `display: contents`，标题行与顶部操作排在第一行（标题 `order:1; flex:1 1 auto`、操作 `order:2`），上下文胶囊条放到第二行并独占整行（`order:3; flex:1 0 100%`）。上下文条不再受右侧操作宽度限制，五个胶囊按内容宽度完整显示。
- **不再强制截断**：移除 `@media (min-width: 1800px)` 的强制单行规则；空间足够时五个胶囊自然排成一行，较窄窗口自然换行，不再通过压缩 / 省略来硬塞。
- **版本**：插件 `0.27.29`；远端运行时保持 `0.27.6`；数据模型、25 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。
- **边界**：未在真实 DSH 窗口重新加载 / 截图；布局以无头 Chrome 模拟 + 设计契约测试验证，真实窗口视觉验收待补。

v0.27.29 已通过 PR [#139](https://github.com/wujiaming88/dsh-creator-studio/pull/139) 合入 main（merge `460c2a0b1103262a7ff04dbd32ba0984016489dc`），annotated tag `v0.27.29`；官方 tarball SHA-256 `ed47e4346cf2654f5fd16330e054c25c2f12504d812c83ef4f1b0db866261113`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.29`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `5b86d68c…` / `d097c392…` / `4bba906b…` 与 tag 一致；内置远端运行时 `0.27.6`）。用户当前 `devbox2` 仍为 `0.27.6`（PID 343533、stage `v0.27.6-fbf3f3b86410357f` 未变），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841 未变）；本轮未操作真实远端。

## v0.27.28：远端更新改为后台进度流程

- **问题**：点击「更新并连接」后确认弹窗一直停留在「处理中…」，直到远端更新完成；与初始化「准备环境并连接」确认后立即关闭弹窗、后台进度面板可切换页面的体验不一致。
- **后台更新**：确认后立即关闭弹窗，`RemoteControlStore.startUpgrade(ignoreUnknown, connectAfter)` 在后台执行 `upgrade`（以及可选 `connect`），复用初始化进度面板（`mode:'upgrade'`、6 步 verify/node/upload/install/start/connect），显示「正在更新远端运行时」/「远端运行时更新完成」/「远端运行时更新失败」，可切换页面。
- **进度与重试**：Host 在升级期间维护 `/prepare/progress` 状态并把 `prepareInternal` 的 verify/node/upload/install 事件透传；store 轮询进度并补 start/connect 步骤。失败时面板显示错误与「重试更新」/「重试更新并连接」；升级成功且需要连接时自动重新连接；仅检查更新时提示手动连接。
- **提示去重**：进度面板显示期间不再同时显示独立的 `view.message`；面板错误只出现一次（失败步骤详情不再重复完整错误）。
- **版本**：插件 `0.27.28`；远端运行时保持 `0.27.6`；数据模型、25 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。
- **边界**：未在真实 DSH 窗口重新加载 / 截图；未对真实远端执行升级 / 重启。

v0.27.28 已通过 PR [#137](https://github.com/wujiaming88/dsh-creator-studio/pull/137) 合入 main（merge `f9ddd7e86cfc38782fa7e28dd8a5ca78cecc18b5`），annotated tag `v0.27.28`；官方 tarball SHA-256 `604daa14e9a11ce5bdd4e1b73ac89a01500ed48bb71d339036b48249d2f378b8`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.28`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `5b86d68c…` / `cae59f72…` / `9b23629b…` 与 tag 一致；内置远端运行时 `0.27.6`）。用户已通过 v0.27.27 的更新修复将当前 `devbox2` 升级到 `0.27.6`（PID 343533、stage `v0.27.6-fbf3f3b86410357f`、archiveHash `fbf3f3b8…`），本轮未再改动该远端；`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841 未变）。

## v0.27.27：修复远端更新被未知状态阻塞与重复提示

- **问题**：远端配置页在更新延期时同时显示顶部 actionNotice 与卡片内 `view.message`，提示重复；同时一个终态失败的同步图片 / 音频媒体回执（`status:'unknown'`、`error.code:'MEDIA_API_ERROR'`）会永久被视为「运行中任务未知」，导致用户看到待更新却无法更新。
- **活跃工作判定**：同步图片 / 音频调用以终态错误（`VALIDATION_ERROR` / `MEDIA_CWD_UNAVAILABLE` / `MEDIA_AUTH_MISSING` / `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_UNAVAILABLE` / `MEDIA_API_ERROR` / `MEDIA_DOWNLOAD_FAILED` / `MEDIA_ABORTED`）结束时不再视为未知工作；`sending` 或真正未知的异步媒体 / 网络失败仍保持保护。旧运行时的只读探测不再把 DSH `session/state` 的 `active:true`（当前会话标记）误判为运行中，只看 `running` / `queue` / `pendingInput`。
- **显式忽略未知状态**：`upgrade(confirmed, ignoreUnknown)` 支持在活跃工作为 `null` 且用户显式确认「忽略未知状态更新」时继续；明确活跃（`true` / `BUSY`）始终延期。确认弹窗说明可能中断仍在进行的任务且不会自动重放。
- **提示去重**：更新延期后不再写顶部 actionNotice，只保留 Host 状态中的一条说明，并区分「运行中任务」与「状态未知」文案。
- **版本**：插件 `0.27.27`；远端运行时 `0.27.6`（同步媒体终态分类）；数据模型、25 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。
- **边界**：未在真实 DSH 窗口重新加载 / 截图；未对用户真实远端执行升级、重启或写入（只读核对 devbox2：1 条 `creator_studio_image_generate` / `MEDIA_API_ERROR` 未知回执按新逻辑为终态，会话 `running:false, queue:[], pendingInput:[]`，计算 `activeWork=false`）。

v0.27.27 已通过 PR [#135](https://github.com/wujiaming88/dsh-creator-studio/pull/135) 合入 main（merge `c55d335353b2231444ea7e1b2a6754b72ae18b52`），annotated tag `v0.27.27`；官方 tarball SHA-256 `55190a4a102cad6dd24f16407f6d0cc36eb01ef2e00ca4b301c72649b0ed68be`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.27`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ceade0f0…` / `4f9aba52…` / `fbf3f3b8…` 与 tag 一致；内置远端运行时 `0.27.6`）。用户当前使用的 `devbox2` 远端仍为 `0.27.4`（PID 304871 未变），`devbox_sg` 的 `remote-primary` 也仍为 `0.27.4`（PID 117841 未变），均未升级、未重启。

## v0.27.26：宽屏上下文胶囊保持单行

- **问题**：远端创作页在宽屏下仍有 5 个上下文胶囊（工作位置 / Bot / 模型 / Skill / Preset），Preset 被挤到第二行，顶部出现一行 + 单个胶囊的失衡布局。
- **单行布局**：`.cs-createContext` gap 从 8px 收紧到 6px，直接子项左右内边距从 11px 收紧到 9px；新增 `@media (min-width: 1800px)` 强制 `flex-wrap: nowrap`，空间不足时由 flex 收缩并按既有规则省略长值；较窄窗口仍保留自然换行。
- **版本**：插件版本提升到 `0.27.26`；远端运行时保持 `0.27.5`。数据模型、25 个动作、7 个工具、本地 SQLite schema 与组件 API 不变。
- **边界**：未在真实 DSH 窗口重新加载 / 截图，修复后的真实窗口视觉验收待补；设计契约锁定 `gap: 6px`、子项 `padding: 0 9px` 与 `>=1800px` 单行规则。

v0.27.26 已通过 PR [#133](https://github.com/wujiaming88/dsh-creator-studio/pull/133) 合入 main（merge `a3e9d10dd3542fadda7ddd8eae5e04e7ed7d005c`），annotated tag `v0.27.26`；官方 tarball SHA-256 `d573018ad933c5cf97ad83582fed35cb9cc4b1ed41037fb4b5f10f86f40ba4b3`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.26`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `907d13d7…` / `05ee3e04…` / `eebf4beb…` 与 tag 一致；远端运行时 `0.27.5`）。用户真实 `remote-primary` 仍为 `0.27.4`，未升级、未重启（PID 117841 未变）。

## v0.27.25：流式附件上传与交付文件流式下载

- **问题**：附件上传仍把整文件 base64 编码进 JSON action（单文件 20 MB、本地 JSON body 30 MB 上限）；远端交付文件下载在客户端与控制层两层整包缓冲；上传 / 下载上限偏小。
- **流式上传**：新增 `POST /creator-studio/api/attachment/upload`（本地）与 owner-only `POST /creator-studio/runtime/attachment/upload`（远端），原始请求体流式写入 `<studioRoot>/uploads/` 临时文件（`.part` 原子改名、0600、24h 过期清理）；`attachment.add` 支持 `uploadId` 消费，旧 base64 JSON 兼容路径保持 20 MB；附件单文件上限提升到 **200 MB**。本地与远端客户端直接发送文件字节，不再 base64。
- **流式下载**：`RemoteDshClient.artifact()` 不再 `readBytes` 整包缓冲，返回流式 Response；Host 控制层把远端响应流 pipe 到浏览器；本地 / 远端运行时在开始前校验单文件上限 **2 GB**，超限返回 413 `PAYLOAD_TOO_LARGE`。
- **版本**：插件版本提升到 `0.27.25`；远端运行时提升到 `0.27.5`（新增上传路由与下载上限；旧 `0.27.4` 远端需显式「更新并连接」后才能流式上传附件）。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变（`attachment.add` payload 仅新增可选 `uploadId`）。
- **边界**：未在真实 DSH 窗口重载 / 截图；用户真实 `remote-primary` 仍为 `0.27.4`，未升级 / 未重启；真实远端升级与 200 MB / 2 GB 大文件真机传输待补，当前由自动化覆盖。

v0.27.25 已通过 PR [#131](https://github.com/wujiaming88/dsh-creator-studio/pull/131) 合入 main（merge `e23b0de6983ba4db21a601750e530dc12ca3158e`），annotated tag `v0.27.25`；官方 tarball SHA-256 `bc9d5679851d231aa4c618164fabeef87ad35b6b423aa889aeb42befe146de1b`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.25`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `907d13d7…` / `a532b84a…` / `1939db9f…` 与 tag 一致；内置远端运行时 `0.27.5`）。用户真实 `remote-primary` 仍为 `0.27.4`，未升级、未重启（PID 117841 未变）；远端流式上传需先在远端配置页显式「更新并连接」到 `0.27.5`。

## v0.27.24：会话顶部改为轻量胶囊条（方案 A）

- **问题**：标题下的上下文条使用大边框容器 + 竖线分隔，工作位置 / Bot / 模型 / Skill / Preset 平铺且 Preset 换到第二行，形成「框里只放一半内容」的失衡感。
- **轻量胶囊条**：移除 `.cs-createContext` 外框、底色、内边距与子项竖线；5 个上下文项改为 32px 高、999px 圆角的浅底胶囊，桌面 gap 8px / 窄屏 6px，窄屏自然换行。
- **图标 + 小标签 + 值**：工作位置触发器内显示「工作位置」小标签；Bot / 模型 / Skill / Preset 在标签前补图标；标签统一 10.5px muted、值 13px / 600；模型推理等级保留品牌浅底小胶囊。所有既有选择 / 菜单 / 禁用行为不变。
- **版本**：插件版本提升到 `0.27.24`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新胶囊条的真实窗口视觉验收待补；布局、图标、标签与既有交互由 jsdom / 设计契约测试覆盖。

v0.27.24 已通过 PR [#129](https://github.com/wujiaming88/dsh-creator-studio/pull/129) 合入 main（merge `6e56262ef8bdb13e32fc30e5ff35c53d42478c85`），annotated tag `v0.27.24`；官方 tarball SHA-256 `6c08195d7736499e29232e7265e5fee3ecdcbd388c815e106087c275c32d71b0`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.24`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `704eb27c…` / `8dd60b7f…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.23：远端待发送队列图标化与紧凑布局

- **问题**：待发送队列的「清空待发送队列」「立即追加」「移除」都是文字按钮，占宽且层级杂乱；队列 Dock 内再套一层卡片，头部与条目间距偏大，比例失衡。
- **图标 + 提示**：整队清空、立即追加、单条移除全部改为 28px `IconButton`，用 `title` / `aria-label` 提供悬停与读屏提示；`IconButton` 新增 `loading` 状态（Spinner 替换图标、禁用、`aria-busy`），队列异步操作不再抖动。
- **紧凑布局**：Dock 内边距缩为 8px 10px，标题 12px、计数胶囊 10.5px；头部与列表用发丝线分隔，列表项去掉嵌套卡片边框，改为 6px 纵向内边距与细线分隔；窄屏操作组保持右侧，不再换行占满整行。
- **版本**：插件版本提升到 `0.27.23`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新队列布局的真实窗口视觉验收待补；图标按钮、loading 状态、队列操作与设计契约由 jsdom / 设计契约测试覆盖。

v0.27.23 已通过 PR [#127](https://github.com/wujiaming88/dsh-creator-studio/pull/127) 合入 main（merge `2a6eb9542a2d8c2b9e6774935b8441a33aadf218`），annotated tag `v0.27.23`；官方 tarball SHA-256 `2b8e94a2845b4e7b2916e88297846161223cae7603d45f05d85a1d1cd0d0449c`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.23`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `cf3d740a…` / `3d9d1a06…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.22：优化会话消息的 Markdown 渲染与排版

- **更多内容类型**：Markdown 显式 http(s) 图片渲染为图片（独立图片带 caption，内联图片自适应宽度；懒加载、`no-referrer`、可点击打开原图）；支持裸 URL 与 `<https://…>` 自动链接；助手图片附件保留并显示为 `.cs-chatImage` 预览（仅安全 URL，无 URL 时仍显示附件名）。
- **安全边界**：原始 HTML 仍只显示为文本；`javascript:` / `data:` / 相对图片地址不加载，图片语法降级为文字或安全链接。
- **排版优化**：正文 15px / 1.8 行高，段落间距 12px；h2 24px + 细分隔线、h3 20px、h4 17px；优化列表 / 任务列表、引用（浅品牌底 + 圆角）、表格（斑马纹与更大内边距）、代码块、链接（更清晰的悬停与下划线）和图片圆角 / 最大高度。
- **版本**：插件版本提升到 `0.27.22`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，消息排版与图片的真实窗口视觉验收待补；解析、安全降级、图片附件与渲染交互由 jsdom / 设计契约测试覆盖。

v0.27.22 已通过 PR [#125](https://github.com/wujiaming88/dsh-creator-studio/pull/125) 合入 main（merge `f546df5da6cb25f8f8cfa6c9eb1a3fa3a40e9368`），annotated tag `v0.27.22`；官方 tarball SHA-256 `aa5187e24b4a90214a9203d22370744327209aed854f9a4d3658e00a69613e8f`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.22`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `c0a6aca5…` / `2d7220ce…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.21：任务与交付抽屉交付区填满剩余高度

- **问题**：任务与交付 Drawer 展开交付文件时，`.cs-deliverablesBody` 固定 `max-height: min(300px, 34vh)`，即使有 25 个交付文件也只显示约两行图片，抽屉下方留下大段空白。
- **交付区填充**：交付展开时 `.cs-taskCard--deliverablesOpen` 让 Drawer 内任务面板 / 列表 / 卡片 / 交付区以 flex 填满剩余高度；`.cs-deliverablesBody` 取消固定 `max-height` 并内部滚动，交付网格随抽屉高度展示更多图片 / 文档。交付折叠时仍默认收起。
- **版本**：插件版本提升到 `0.27.21`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新交付区填充的真实窗口视觉验收待补；展开态状态类、CSS 契约与既有交付文件交互由 jsdom / 设计契约测试覆盖。

v0.27.21 已通过 PR [#123](https://github.com/wujiaming88/dsh-creator-studio/pull/123) 合入 main（merge `49f11f4ed3610240fd55b56d21f3d9a2b8fff010`），annotated tag `v0.27.21`；官方 tarball SHA-256 `af54190c1548e96af99fc895cf45804d0e01626c1e0d495bdfc9db3a83ebfa63`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.21`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `d0279ae2…` / `7dd17d5a…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.20：远端技术信息改为图标悬浮卡片

- **问题**：远端配置页的「技术信息」占用一整行折叠区，信息密度低；展开后还会把下方模型 / Bot 内容推远。
- **图标 + 悬浮卡片**：移除折叠块；主机名右侧新增 24px info 图标按钮，悬浮、聚焦或点击显示信息卡片；卡片头部为「技术信息」与关闭按钮，双列展示全部技术字段，移动端单列；支持 Esc、失焦与点击外部关闭。
- **样式**：`.cs-remoteTechInfo*` 复用既有 `IconButton` / `Icon` 与暖纸墨绿 token（`--cs-overlay`、`--cs-border`、`--cs-shadow-soft`），不新增 token 或 kit 通用 API。
- **版本**：插件版本提升到 `0.27.20`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，信息卡片的真实窗口视觉验收待补；悬浮 / 聚焦 / 点击 / Esc / 外部点击与字段完整性由 jsdom / 设计契约测试覆盖。

v0.27.20 已通过 PR [#121](https://github.com/wujiaming88/dsh-creator-studio/pull/121) 合入 main（merge `452ffa65677d2da587bf7c9da7f93961e0a1ae86`），annotated tag `v0.27.20`；官方 tarball SHA-256 `76c87ea54455b094ee4358f966dcbfce32afbd117b22804e35fa786c4cecd998`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.20`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `a315ab3c…` / `6b07ed9b…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.19：优化会话顶部区域的层级与字体布局

- **问题**：会话标题与上下文标签字号 / 字重接近，工作位置、Bot、模型、Skill、Preset 平铺在同一行且无分隔；任务状态使用小字，顶部信息缺少主次。
- **标题与操作**：`.cs-createTitle` 提升为 24px 展示字体（移动端 20px），「创作」眉题改为品牌浅底胶囊；顶部操作与标题行对齐，任务入口的阶段文字改为按 tone 着色的状态胶囊；顶部区域增加细分隔线。
- **上下文条**：`.cs-createContext` 改为浅底边框容器，直接子项用竖线分隔；标签统一为 11px muted，值 13.5px 半粗；模型推理等级改为品牌浅底胶囊；Skill 摘要去外框；工作位置触发器统一为 26px 高。
- **版本**：插件版本提升到 `0.27.19`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新顶部层级与字体的真实窗口视觉验收待补；设计契约锁定标题字号、上下文条容器 / 分隔线与任务状态胶囊，既有顶部交互测试继续通过。

v0.27.19 已通过 PR [#119](https://github.com/wujiaming88/dsh-creator-studio/pull/119) 合入 main（merge `9caf5dbb56571d82244820e41412667af47545ab`），annotated tag `v0.27.19`；官方 tarball SHA-256 `8bf906f19232b938ba9924e09eae37b102ccc03d3e2a629b0be1bb600b951df8`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.19`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `aa26d6f6…` / `88b7c729…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.18：助手输出消息独立展示，不再合并连续回复

- **问题**：连续助手回复被加上 `.cs-chatMsg--continued` 并隐藏 `.cs-chatMeta`，同时使用负 margin 缩小间距，多段 Agent 输出看起来挤压成一整块。
- **独立展示**：移除 `continued` 合并逻辑与负 margin；每条 `assistant/message` 独立渲染为 `article.cs-chatMsg--assistant`，各自显示 sparkle 头像与 Bot 名，并保持 `.cs-chatStream` 的正常 24px 消息间距。用户消息仍靠右浅品牌气泡，不显示角色名。
- **版本**：插件版本提升到 `0.27.18`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新消息间距与逐条身份的真实窗口视觉验收待补；连续助手消息独立身份与无 `continued` 类由 jsdom / 设计契约测试覆盖。

v0.27.18 已通过 PR [#117](https://github.com/wujiaming88/dsh-creator-studio/pull/117) 合入 main（merge `4b97e4f81fee5fa2429d2ed7c8e41bbe27896cef`），annotated tag `v0.27.18`；官方 tarball SHA-256 `c5586cbda70f6307a7ab9c3f5873c8afa895668aca780d23d4ad96979e1327e0`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.18`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `2679d8a4…` / `8de2dfa4…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.17：优化「任务与交付」抽屉布局

- **问题**：任务与交付抽屉把任务卡作为带边框 / 阴影的独立卡片放在 460px 抽屉里，标题与状态 / 操作挤在同一行并换行；「放弃本次创作」单独浮在卡片下方，大片空白与分离的危险操作让抽屉层级失衡。
- **任务头部重构**：任务卡在抽屉内去外框，头部显示「当前任务」、阶段徽标与任务书 / 审阅操作；任务标题移到下一行，使用展示字体与更大字号，避免与状态 / 操作争抢宽度。
- **交付区与底部操作**：交付文件仍在任务标题下方折叠 / 展开；远端终止 / 外部任务提示与「放弃本次创作」改由 `Drawer` footer 固定在底部，不再占用任务内容区；无提示且无需放弃时不渲染空 footer。
- **版本**：插件版本提升到 `0.27.17`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新任务抽屉的真实窗口视觉验收待补；任务层级、底部放弃入口、空 footer 与交付区由 jsdom 测试覆盖。

v0.27.17 已通过 PR [#115](https://github.com/wujiaming88/dsh-creator-studio/pull/115) 合入 main（merge `9292aa855cf12e401c63ec6945684d7e6c9b1c6e`），annotated tag `v0.27.17`；官方 tarball SHA-256 `ccf173dfb0f5ec87c017a52d81cffd02294bdd5423791b40c92e0b1f40350068`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.17`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `71530ef1…` / `c6747ab9…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.16：重构远端配置页 UX：双栏主机管理与标签工作区

- **问题**：配置页将当前主机、远端模型、已保存主机、SSH 配置发现、远端 Bot 运行副本纵向堆叠，夹杂多段说明文字与重复入口；用户在主机操作、模型和 Bot 副本之间需要频繁上下滚动，页面信息噪音大。
- **双栏布局**：左侧主机栏合并「已保存主机」与「从本机 SSH 配置发现」：当前主机高亮并可切换 / 移除，发现的 SSH 主机可直接添加或重新读取；右侧为当前主机工作区，显示主机名、模式 / 阶段徽标、状态摘要、按阶段的主操作与折叠技术信息。窄屏（≤900px）自动堆叠为单列。
- **标签工作区**：就绪后以「模型 / Bot 副本」标签切换，不再纵向堆叠；模型区保留概览、刷新、同步本机模型、provider 行与默认模型设置，Bot 区保留数量、刷新、从本机模板部署与运行副本；切换主机时回到模型标签。
- **文案与功能收敛**：移除页面说明、主机 / 模型 / 发现 / Bot 副本大段提示、重复的同步本机模型按钮；合并当前主机与已保存主机卡片；移除 needs-update 重复的「检查并更新」与不兼容阶段的无效「重试连接」；确认弹窗与添加 / 同步弹窗文案压缩，技术信息折叠保留 SSH 地址与身份文件。后台准备进度面板与完成 / 失败 toast 保留。
- **版本**：插件版本提升到 `0.27.16`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新双栏与标签工作区的真实窗口视觉验收待补；页面交互、主机切换 / 发现、模型与 Bot 标签、准备进度与失败路径由 jsdom 与外壳测试覆盖。

v0.27.16 已通过 PR [#113](https://github.com/wujiaming88/dsh-creator-studio/pull/113) 合入 main（merge `0937fa6a3d71b8640e54fdb5ff9d04b2c30b917f`），annotated tag `v0.27.16`；官方 tarball SHA-256 `0c8ae5f6b6008981a780e6b714204b557dfac7152c72a09d299e6f53536d203d`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.16`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `190ed274…` / `cbdc1a53…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.15：环境准备改为后台任务并展示步骤进度

- **问题**：点击「准备环境并连接」后，确认弹窗在 `prepare → start → connect` 全程保持打开且只显示「处理中…」，用户既无法切换到其他页面，也看不到正在准备哪些环境、进行到哪一步。
- **确认后立即关闭**：确认后关闭弹窗，`RemoteControlStore.startPrepareConnect()` 在共享 store 中后台执行 `prepare → start → connect`；切换侧栏页面 / 配置页卸载后任务与结果仍保留，返回远端页可查看，完成或失败时由 shell toast 提示。
- **6 步进度**：远端配置页以非模态 `.cs-remotePreparePanel` 展示「检查运行包与远端环境 → 准备 Node 运行时 → 上传雕龙阁运行时 → 安装 DSH 与雕龙阁插件 → 启动远端服务 → 连接并预检」；每步显示待处理 / 进行中 / 已完成 / 已跳过 / 失败及详情，顶部显示进度条与完成项计数。Host 新增 `GET /prepare/progress`，`RemoteServiceManager.prepare()` 发出 verify / node / upload / install 阶段事件；已有可复用环境标记为已跳过，失败时定位到具体步骤并保留错误信息，支持重试与关闭面板。
- **导航与并发约束**：准备中禁用冲突的主机操作与工作位置切换，但允许切换侧栏页面；准备期间从远端创作页手动连接会提示等待后台完成，不再排队阻塞；准备完成后自动连接并进入已就绪状态。
- **版本**：插件版本提升到 `0.27.15`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图，新进度面板的真实窗口视觉验收待补；未对真实远端执行「准备环境并连接」（会修改远端专用目录 / 启动服务），进度与错误路径由服务管理器、控制器、store、jsdom 与外壳测试覆盖。

v0.27.15 已通过 PR [#111](https://github.com/wujiaming88/dsh-creator-studio/pull/111) 合入 main（merge `adbc5529f4dfb89cc048f6cc6ced6e8d3d6d11aa`），annotated tag `v0.27.15`；官方 tarball SHA-256 `2d2c756625359e8ebc09ba2837e88ccb335e7a3e9379eda547563ad982b00b40`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.15`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `4518b918…` / `d5bcd7e3…` / `6341b1d7…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.14：修复立即追加后消息暂时消失

- **问题**：点击「立即追加」后，DSH 会把消息从 `next-turn` 队列移入 `next-step` inbox（`sessionState.queue` 中 `placement:'steering'`），等待当前 step 领取；旧投影只把 `queued` 条目放进队列 Dock，而聊天流只渲染 durable `user/message` 事件，因此从点击到当前 step 领取之间，消息既不在 Dock 也不在聊天流，看起来消失了。
- **保留待确认用户气泡**：`RemoteChatWindow` 将 `queue` 与 `steering` 分开投影；`chatMessages` 保留 `user/message.data.id`；`RemoteCreatePage` 把尚未持久化的 `steering` 条目作为待确认用户气泡追加到聊天流末尾。
- **按消息 ID 去重**：当同 id 的 durable `user/message` 到达后，待确认气泡自动移除，聊天流只保留一条正式消息；`placement:'steering'` 不计入待发送队列 Dock 数量，清空队列时同时清理待确认 steering 气泡。
- **版本**：插件版本提升到 `0.27.14`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图；真实远端未执行立即追加（会修改用户会话），steering 投影依据 DSH `agent.steer` / `session/state` 源码语义与 jsdom 测试覆盖；新队列 Dock 的真实窗口视觉验收仍待补。

v0.27.14 已通过 PR [#109](https://github.com/wujiaming88/dsh-creator-studio/pull/109) 合入 main（merge `1bc94cd2c49fd51088448ff5598b8ec36de9b2a1`），annotated tag `v0.27.14`；官方 tarball SHA-256 `286c8d44f0e8a323746683b32fa0cdff6738611f2926a07840609fb3d71504f4`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.14`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `607da1da…` / `f4183195…` / `869565b4…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.13：远端待发送队列改为可见 Dock，支持立即追加与单条移除

- **问题**：远端 composer 只在发送按钮旁显示一个带数量徽标的队列图标，用户看不出它是队列，也看不到每条待发送消息的内容；点击后只有整队清空 / 取消，没有 DSH 原生的「立即追加」（steer）或单条处置入口。
- **可见队列 Dock**：`RemoteChatWindow` 从 `sessionState` 与 follow 状态帧投影 `queue` 条目（id、placement、文本、附件摘要），只展示 `queued` 的待发送消息；composer 上方渲染 `.cs-remoteQueueDock`，逐条显示消息文本与附件摘要，不再使用不清晰的队列图标徽标。
- **逐条操作**：每条队列消息提供「立即追加」（steer，仅当前轮次运行中可用）与「移除」；Dock 顶部保留整队「清空队列」并继续使用确认弹窗。立即追加成功提示「已立即追加到当前轮次。」；`STEER_UNAVAILABLE` 提示当前轮次已结束、消息仍在队列；`QUEUE_ITEM_NOT_FOUND` 提示消息已被处理或移除；操作后刷新权威 `sessionState`。
- **协议实现**：本地 Host 新增 `POST /session/queue` → `LocalRemoteController.updateQueue()`：先用 fresh snapshot 校验会话归属 / 终止 / 归档，再通过 `RemoteDshClient.updateQueue()` 调用 DSH `session/updateQueue`；映射 `session/queue-item-not-found` / `session/steer-unavailable` 错误。不新增 Studio 动作 / 数据表，远端运行时保持 `0.27.4`。
- **真实远端只读核对**：`devbox_sg` / `remote-primary`（v0.27.4）上读取 `sessionState`：运行中的会话 `rawQueue:1` 投影为 `queued:1`（文本内容可用，无附件）；用不存在的随机 itemId 调用 `updateQueue` 返回 `QUEUE_ITEM_NOT_FOUND`（未修改真实队列）；未发送业务动作、未重启 / 升级远端（PID 117841 未变）。
- **版本**：插件版本提升到 `0.27.13`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口）；新队列 Dock 的视觉验收待补真实窗口截图；真实远端只读验证了队列内容投影与 `session/updateQueue` 协议存在性，未对真实队列执行立即追加或移除（会修改用户会话）。

v0.27.13 已通过 PR [#107](https://github.com/wujiaming88/dsh-creator-studio/pull/107) 合入 main（merge `751e218930e944d2dd046715a7adc6ce0df0ae4d`），annotated tag `v0.27.13`；官方 tarball SHA-256 `7259b58ba455fa1420a49f5edc9645f5ed1986cdab6a5c47eac5182ba2256835`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.13`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `607da1da…` / `756e4386…` / `52516155…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.12：远端会话首屏加载大幅优化

- **问题**：打开 / 重新进入远端会话时，首屏要等「正在读取对话…」。真实远端只读测量发现两处结构性浪费：每次只读 `sessionState` / `readSession` / `follow` 都会先额外请求一次远端 `/snapshot` 校验会话归属（约 0.3–0.5s / 次）；首屏 `readSession` 默认读取 100 条消息，实际返回 463 条记录 / 7.7MB，并与 follow 首帧（123 条 / 0.77MB）重复竞争；切换页面 / 重挂载还会重复读取整段历史。
- **Host 只读校验复用已确认快照**：`LocalRemoteController.owned()` 对只读 `sessionState` / `readSession` / `follow` 使用最近确认的 `view.runtime` 校验会话归属与终止状态；未知会话回退到远端 `/snapshot`，写操作始终刷新；显式 snapshot / action 更新缓存。消除每次只读请求的额外远端往返。
- **首屏只取最近 5 条**：`RemoteCreatePage` 首屏调用 `readSession(sessionId, undefined, 5)`，只取最近 5 条消息（真实远端 39 条记录 / 205KB）；follow 的有界快照在后台合并补充最近窗口；更早历史按页 `readSession(sid, before, 15)` 按需加载。缓存窗口 `historyLoaded` 时重挂载不再调用 `readSession`；窗口快照按 seq 合并，不覆盖已加载的更早消息。
- **真实远端只读对比**：优化前 `follow` 首帧约 0.9s，并发全量 `readSession` 约 1.0s / 7.7MB；优化后首屏读取 5 条消息约 **0.25s**（39 条记录 / 205KB），follow 首帧约 **0.18–0.37s**，`sessionState` 约 0.25s；缓存命中后不再读取历史，follow 窗口合并保留完整 463 条历史与 `hasMore:false`。未发送业务动作、未重启 / 升级远端（PID 117841 未变）。
- **版本**：插件版本提升到 `0.27.12`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图；真实远端只读测量的是会话历史读取与 Host 校验路径，未在真实桌面窗口测帧耗时；只读校验信任 Host 最近确认的 Studio 快照（远端会话删除 / 终止在下一次 snapshot / action 刷新后生效）；聊天窗口缓存仍在内存，整页刷新或 Host 重启后需重新读取首屏 5 条消息（仍不误报空会话）。

v0.27.12 已通过 PR [#105](https://github.com/wujiaming88/dsh-creator-studio/pull/105) 合入 main（merge `92671842b6234d2a0afcf0bef7b7d668b9a38ec4`），annotated tag `v0.27.12`；官方 tarball SHA-256 `2a80ff434a1a030274b4583f507d9a06e8ca1153627f9e61e01fad71578caf17`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.12`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `1fc7793d…` / `5ac022de…` / `bd686ab8…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.11：远端切换页面不再误报空会话

- **问题**：远端创作页的聊天窗口原本保存在页面本地状态；切换侧栏页面会卸载再挂载页面，窗口被重置。初始历史（follow / `readSession`）尚未返回时，`sessionState` 先返回 `running:false`，页面就误判为空会话，弹出「这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。」。
- **历史未加载前不判空**：`RemoteChatWindow` 新增 `historyLoaded`，只有 follow snapshot 或 `readSession` 返回后才置 true；初始历史未返回前 chat phase 保持 `loading`（显示「正在读取对话…」），确认历史为空后才显示空会话提示。
- **跨页面缓存聊天窗口**：`RemoteSessionStore` 按 `conversationId:sessionId` 缓存 `RemoteChatWindow`；`RemoteCreatePage` 在初始化和切换对话时复用对应窗口。切换创作 / Bot / Skill / 远端或重新挂载后，已加载消息直接保留，不再重新加载或闪出空会话提示。
- **真实远端只读核对**：使用临时状态副本连接 `devbox_sg` / `remote-primary`（v0.27.4），某条有历史的会话返回 463 条记录；并发读取时 `sessionState` 472.7ms、`readSession` 982.8ms，历史晚约 0.5s 返回；窗口初始 `historyLoaded=false` / 0 条记录，合并历史后为 463 条，store 再次取到同一窗口。未发送业务动作、未重启 / 升级远端（PID 117841 未变）。
- **版本**：插件版本提升到 `0.27.11`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：聊天窗口只在当前插件会话内存中缓存，不写入 SQLite / localStorage；整页刷新或 DSH Host 重启后仍需重新读取历史，但读取期间显示加载状态，不误报空会话。

v0.27.11 已通过 PR [#103](https://github.com/wujiaming88/dsh-creator-studio/pull/103) 合入 main（merge `33ad6c8a3dbdf004e4acf023de7f9914c25a40c0`），annotated tag `v0.27.11`；官方 tarball SHA-256 `514098778bb4d53d857edf05e7109b862ad75b63dba5191281eee973152db401`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.11`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ca2167c0…` / `6aec2b18…` / `12e340d8…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启（PID 117841 未变）；刷新 DSH 或重新打开雕龙阁后即可使用。

## v0.27.10：远端自动重连时保留上次确认的工作区

- **问题**：远端连接暂时中断并自动重连时，`RemoteCreatePage` 仍以 `view.phase !== 'ready'` 渲染全屏「连接中」门禁，即使 Host 已经缓存了上次确认的运行时快照和当前会话；重连完成后还要重新加载，体感像被踢出再重进。
- **保留缓存工作区**：`connecting` / `disconnected` 且已有缓存快照时，继续渲染共享创作工作区与当前会话，不再显示全屏门禁；只在 composer 上方显示内联提示「正在连接远端… 已显示上次确认的内容。」或断开提示与「重新连接」入口。连接未恢复期间发送 / 停止等写操作仍禁用，避免把旧快照当作可写状态。
- **重连不丢已加载消息**：把聊天窗口的创建与观察流拆分：只有会话 / 对话变化才重建 `RemoteChatWindow`，`ready → connecting → ready` 之间保留已加载的消息；观察流重连后继续合并新帧。重试观察错误时清除过期错误并重新订阅。
- **需要处理的状态仍走门禁**：`auth-required` / `incompatible` / `needs-update` / `error` 即使有缓存也显示全屏门禁并优先引导远端配置；没有任何缓存时仍显示一次加载。
- **真实远端只读验证**：使用临时状态副本连接 `devbox_sg` / `remote-primary`（v0.27.4），一次真实 connect 耗时约 **13.1s**、重连约 **12.6s**；断开后 Host status 仍保留 runtime（2 个会话），可用它直接预填 `RemoteSessionStore`，重连前后 runtime 稳定。未发送业务动作、未重启 / 升级远端（PID 117841 未变）。
- **版本**：插件版本提升到 `0.27.10`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口）；重连期间缓存工作区只读，需等连接恢复；首次进入且 Host 无缓存、或 Host 重启后仍加载一次。

v0.27.10 已通过 PR [#100](https://github.com/wujiaming88/dsh-creator-studio/pull/100) 合入 main（merge `68f166a7ec1b36aa197f831ca2f7747c67978873`），annotated tag `v0.27.10`；官方 tarball SHA-256 `487fa45c519573dc0cc62469d921cb33b70c61c1d7d6c68640fd89f8d8406be9`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.10`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ca2167c0…` / `6709e04a…` / `1527b4c1…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用重连保留缓存工作区。

## v0.27.9：重新进入远端会话不再全屏等待

- **问题**：每次重新进入远端工作区，`RemoteCreatePage` 都会新建一个空的 `RemoteSessionStore`，先显示全屏「正在读取远端工作区」，等 `api.snapshot()` 返回后才渲染。即使 Host 已经持有上次确认的运行时快照，这段等待仍然重复发生。
- **复用 Host 缓存快照**：`RemoteControlStore` 拿到的 Host status 已包含上次确认的 `runtime`。factory 为新主机创建 `RemoteSessionStore` 时，用当前 `RemoteView.runtime` 预填；`RemoteCreatePage` 直接从 store 快照初始化 loading 与当前会话，首帧就渲染工作区和最近 / 当前对话。
- **后台刷新不阻塞**：`loadInitial()` 仍会请求最新 `api.snapshot()` 并在返回后替换；失败时保留已渲染的 Host 快照并显示内联错误，不会退回全屏加载。
- **真实远端只读验证**：连接 `devbox_sg` / `remote-primary`（v0.27.4）后连续读取 Host status：`hasRuntime:true`，两次 status 的 runtime 稳定；用该 runtime 直接预填 `RemoteSessionStore` 无需网络、耗时 **0.5ms**，store 立即有快照（2 个会话；`activeConversationId` 为空时回退最近会话）。
- **版本**：插件版本提升到 `0.27.9`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口）；真实远端只读验证了 Host status 的 runtime 缓存与 store 预填。首次进入且 Host 尚无任何缓存快照时，仍会显示一次加载；DSH Host 重启后首次进入同理。

v0.27.9 已通过 PR [#98](https://github.com/wujiaming88/dsh-creator-studio/pull/98) 合入 main（merge `b8ef217111da581c98ab837d15c890758c8af7f8`），annotated tag `v0.27.9`；官方 tarball SHA-256 `bcf9d67cd5a26749aae9a1f5a1b6b0abd9e2f0d4c1218e6dc7de27e9d0da6f3c`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.9`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ca2167c0…` / `48081ff5…` / `2dd8df63…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用重入缓存优化。

## v0.27.8：远端 composer 感知会话状态，操作入口对齐 DSH 原生

- **问题**：会话已经空闲时，composer 右侧仍常驻「停止当前轮次」「清空待发送队列」两个长文字按钮；它们既没有反映当前轮次 / 队列状态，也让输入区显得拥挤。
- **感知会话状态**：远端创作页从 `sessionState` 与 follow 的 `snapshot` / `state` 帧读取 `running` 与 `queue`。停止只在远端轮次运行中，或存在待核对的 chat 提交时出现；清空队列只在权威队列非空，或存在待核对的 chat 提交时出现；空闲且无队列时 composer 只保留发送按钮。
- **对齐 DSH 原生 composer**：运行中且草稿为空时，主操作变为 40px 圆形实心停止按钮（方形图标，替换发送）；运行中且已有草稿时，停止作为紧凑圆形图标留在发送旁；队列非空时显示带数量徽标的队列圆形图标，点击仍弹出确认；无创建记录时的「放弃本次创作」恢复入口也改为紧凑 danger 图标。不再显示长文字按钮。
- **状态实时更新**：初始 `sessionState`、2 秒轮询与 follow 状态帧都会更新 running / queue；清空队列成功后徽标立即消失，停止后等待远端权威状态收起。
- **真实远端只读验证**：`devbox_sg` / `remote-primary`（v0.27.4）当前会话状态为 `running:false, active:true, queue:0, pendingInput:0`，正是截图中的空闲场景；新逻辑会在该状态下隐藏停止与清空队列。未发送业务动作、未重启 / 升级远端。
- **版本**：插件版本提升到 `0.27.8`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具与本地 SQLite schema 不变；本次只调整远端 composer 的状态判断与操作入口。
- **边界**：未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口）；运行中 / 有队列时的按钮切换由 jsdom 测试覆盖，真实远端仅只读核对了空闲状态字段。

v0.27.8 已通过 PR [#96](https://github.com/wujiaming88/dsh-creator-studio/pull/96) 合入 main（merge `18af3228807ca0c2300002391f8e26a1f9174c25`），annotated tag `v0.27.8`；官方 tarball SHA-256 `fac6cb9c7538f3d37ad22a6955648bca9db9ba10752775444ec4874469bd9035`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.8`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ca2167c0…` / `15db504a…` / `4d7ae7f6…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用状态化 composer 入口。

## v0.27.7：远端自动连接与不断连的观察体验

- **不再每次手动连接**：应用启动并恢复上次远端位置、在「工作位置」选择主机、从远端配置进入创作，都会走自动连接；每轮最多 3 次（首次立即，失败后 1.5s / 4s 退避）。3 次仍失败则暂停并保留低频恢复监督，不会无限重试、也不会弹错误打断。
- **网络恢复无需用户操作**：暂停后监听浏览器 `online`、窗口 `focus`、页面重新可见，并每 30s 做一次只读探测；恢复后自动重新连接并刷新工作区。显式点「断开观察」后尊重用户意图，不再自动连；用户此时点「连接并预检」会立即打断退避重试。
- **切换页面不再触发连接 / 重连**：连接状态由应用级 `RemoteControlStore` 持有，创作 / Bot / Skill / 远端之间切换只渲染视图，不调用 connect；已就绪的远端页面切走再回来仍直接显示工作区。Host 后台重连独立于页面 SSE 观察者，即使当前没有观察者也会自动重建 mux。
- **观察流跨重连保持**：Host 自动重连时保留 `/events` 与 `/session/follow` SSE 及等待者；快速 mux 重连与隧道 / 凭据失效后的全量重连回退都不再主动关闭观察流。恢复后同一个流继续收到 `ready` / 新 follow 快照；并防止重连进行中再次排队重连造成抖动。
- **客观原因提示清楚**：网络 / 超时显示「网络暂时不可用，正在自动重试（n/3）…」，暂停后显示「网络暂时不可用，自动连接已暂停；网络恢复后会自动继续。」；鉴权、版本不兼容、主机身份、配置、未准备分别给出对应处理文案，并优先引导「前往远端配置」。Host 在后台重连期间不会把已经就绪的工作区切成连接门禁。
- **门禁状态**：自动连接中显示 spinner 与当前进度，不再同时给一个重复的「连接并预检」；需要用户配置时主按钮为「前往远端配置」；断网暂停或连接错误时保留「连接并预检」与「前往远端配置」，恢复后自动消失。
- **真实远端只读验证**：在 `devbox_sg` / `remote-primary`（v0.27.4）上用临时状态副本连接真实服务，不发送业务动作。存在 events / follow 观察者时主动断开当前 mux：events 在 1.388 秒内依次收到 `reconnecting`、`ready`，follow 继续收到 766,708B 的 snapshot；无观察者时后台重连 2.011 秒恢复。两次验证中远端会话均为 `running:false, active:true`，未被取消、重发或重启。
- **版本**：插件版本提升到 `0.27.7`；远端运行时保持 `0.27.4`。数据模型、25 个动作、7 个工具、UI 布局与本地 SQLite schema 不变。
- **边界**：未在真实 DSH 窗口重载 / 截图（用户正在使用桌面窗口；新增连接中门禁与文案由 jsdom 测试覆盖）。真实远端验证是只读连接与主动断开本地 mux，不是物理断网或 SSH 隧道中断演练。

v0.27.7 已通过 PR [#94](https://github.com/wujiaming88/dsh-creator-studio/pull/94) 合入 main（merge `90d9c782ad9b01009d7113bfcb178345a7511d80`），annotated tag `v0.27.7`；官方 tarball SHA-256 `56891f221999de068ecd692df20c4e25e823a3a693da91026006ef9913767638`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.7`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `ca2167c0…` / `88a95ea2…` / `5e5cd921…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用自动连接与观察流保持修复。

## v0.27.6：根治远端观察因超大 follow 快照断开

- **真正的根因**：不是网络，也不是本次 Host 卡顿。真实探针在连接后立即捕获到本地 `ws` 错误 `WS_ERR_UNSUPPORTED_MESSAGE_LENGTH Max payload size exceeded`：`session/follow` 未带 `maxMessages`，会返回整段会话历史；真实会话 JSONL 解压 7.29MB，follow 快照约 7.3MB，超过本地 `ws` maxPayload 4MB，于是整个 mux 被关闭。旧版把 ws error 一律映射成「远端连接已断开」，自动重连又再次请求同一超大快照，形成断流循环。
- **协议级窗口**：follow 请求现在带 `maxMessages: 15` 与 `turnWindow: { minMessages: 5, minTurns: 1 }`，只取最近窗口；更早历史仍由 `readSession` 分页加载。同一真实会话下 follow 快照从约 7.3MB 降到约 1MB 量级（实测 0.97–1.23MB）。
- **传输与流级隔离**：mux 单消息上限提升到 16MB，逻辑流队列保持 8MB；单个 follow 流超出队列只会结束该流，不再杀死整个 mux；ws 超大帧错误映射为 `LIMIT`（「远端传输超过限额」），不再伪装成普通断线。
- **连接状态**：Host 自动重连时向浏览器发送 `reconnecting` 帧而不是 `disconnected`；浏览器单独维护 connection / connectionError，2 秒轮询与后台状态读取的瞬时传输错误不再写入持久页面错误；重连期间显示「远端观察暂时中断，正在自动重新连接…」并禁用发送 / 停止，恢复后自动清除并刷新快照。
- **真实远端验证**：在 `devbox_sg` / `remote-primary`（v0.27.4）上使用同一 7.29MB 会话：follow 快照约 974KB，持续 60 秒事件流 / follow 稳定，无 ws 超限、无重连。远端运行时保持 0.27.4，无需升级。
- **版本**：插件版本提升到 `0.27.6`；远端运行时保持 `0.27.4`。
- **边界**：未在真实 DSH 窗口重载 / 截图（新增重连提示态由 jsdom 测试覆盖；用户正在使用桌面窗口）；远端运行时版本保持 `0.27.4`。

v0.27.6 已通过 PR [#92](https://github.com/wujiaming88/dsh-creator-studio/pull/92) 合入 main（merge `ef1edc05ed1fa76286f8a0e50f56df0c225c8207`），annotated tag `v0.27.6`；官方 tarball SHA-256 `1e1e9aaf13397e07729fcfaecb333dde397837b3dae9d0969b108196dec8525e`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.6`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `3cba19ff…` / `b8ef929f…` / `480287b9…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用 follow 窗口修复。

## v0.27.5：远端实时观察自动重连

- **为什么经常提示**：远端 DSH 网关的 mux 心跳每 2 秒一次，连续 2 次未收到 pong 就会断开；本地 DSH Host 在重负载 / 大上下文下可能卡顿数秒（DSH Inspector 在 15:15:21–26 记录到约 5.1 秒的 Host stall 捕获），插件来不及回 pong，远端便断开 mux。远端任务本身不因此停止，但旧版观察流不会自动恢复，所以提示会一直留着。
- **Host 自动重连**：观察流断开后自动按 500ms 起、最长 10s 的退避重连，最多 8 次；托管远端优先复用现有 SSH 隧道与刚读取的凭据，只重建 mux 并刷新快照，隧道或凭据失效时回退完整重连。手动断开、切换主机、升级或关闭时不会自动重连。
- **客户端恢复**：实时观察（`/events` 与 `/session/follow`）使用 1 秒 SSE 重试；断流后 3 秒内恢复不显示错误，重连成功后自动清除观察错误；「重新读取」现在会真正触发重连，而不是只重订阅已失效的流。
- **真实远端验证**：在 `devbox_sg` 的 `remote-primary`（v0.27.4）上用 7 秒事件循环阻塞复现：远端断开后约 1.4 秒完成快速重连并恢复事件流；重连后远端会话仍为 `running: true`，任务未被取消或重发。
- **版本**：插件版本提升到 `0.27.5`，远端运行时保持 `0.27.4`；已有 v0.27.4 远端无需再次升级即可使用本修复。
- **边界**：不重启 / 不取消远端任务，不重发输入；无可见布局 / 文案变化，视觉证据沿用 v0.27.3。

v0.27.5 已通过 PR [#90](https://github.com/wujiaming88/dsh-creator-studio/pull/90) 合入 main（merge `b79234432da56263f31f3b9c875c1223176c96de`），annotated tag `v0.27.5`；官方 tarball SHA-256 `2f0d638480eef2cfea5a1c74ba73ac7d3aa6b0600804e07ffa6b88322a90105a`，desktop profile 已从该 tag tarball 正式安装（plugin version `0.27.5`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `a8456d8a…` / `21ba4a36…` / `0d2c868e…` 与 tag 一致）。远端运行时仍为 `0.27.4`，用户真实 `remote-primary` 未升级、未重启；刷新 DSH 或重新打开雕龙阁后即可使用本地观察自动重连。

## v0.27.4：修复冷历史会话阻塞远端升级

- **运行时判定修复**：远端 `activeWork` 不再把没有 Native Agent 的冷历史会话绑定当作「状态未知」；运行中会话、待处理 / 未知发件箱、终止请求与未知媒体任务仍按原规则延期。
- **旧运行时升级预检**：当远端运行时仍返回 `activeWork: null` 时，本地插件通过只读 SSH 检查远端控制表（绑定、发件箱、媒体回执、终止请求），并查询 DSH `session/state`（`running / active / queue / pendingInput`）；只有确认所有会话空闲、无待处理 / 未知工作后才允许更新。停服前复查使用同一套判定。
- **真实远端只读验证**：`devbox_sg` 的 `remote-primary`（v0.27.2）返回 `activeWork: null`，但 DSH 会话实际 `running: false`、无队列 / 待输入，发件箱为 `admitted`，无终止请求与媒体回执；新预检返回空闲，因此升级不再被这条历史草稿阻塞，也无需删除对话。
- **边界**：未替用户实际升级 `remote-primary`；用户点击「更新并连接」后即可完成升级。

v0.27.4 已通过 PR [#88](https://github.com/wujiaming88/dsh-creator-studio/pull/88) 合入 main（merge `b922425bf974e698304fc56849ab4b2c72645d83`），annotated tag `v0.27.4`；官方 tarball SHA-256 `141a4760996ad06e3e6cc1a3cd16e04ace3a370209985d7b11e3948d7cd06487`，desktop profile 已从该 tag tarball 正式安装（version `0.27.4`、无 `src/`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` 哈希 `23754a8e…` / `a9822ec4…` / `7a162a90…` 与 tag 一致）。用户真实远端 `remote-primary` 仍为 v0.27.2，刷新 DSH 后点击「更新并连接」即可使用新预检完成升级。

## v0.27.3：远端模型配置更完整、更易用

- **远端模型一览**：远端配置页的「远端模型」卡片显示模型服务 / 模型 / 凭据概览、每个服务的模型标签、接口地址与 API 类型；没有服务时给出明确的空态与同步入口。
- **默认模型不再含糊**：显示远端 DSH 默认模型及其可用性；不可用时说明具体原因（未配置、凭据未配置、不在模型列表或不可路由）。可从远端已配置的模型中显式设为默认，写入远端 `agent-default-model` 并即时刷新。
- **同步弹窗重做**：用本机模型服务选择卡片替代原生下拉，展示将同步的模型、接口地址、API 类型与远端覆盖 / 新增提示；可用开关选择是否同时发送本机凭据，关闭时仅同步模型配置；主按钮随选择显示「同步配置与凭据」或「仅同步模型配置」。
- **目录解析修复**：支持 DSH `models/catalog` 的 `groups` 结构与 `routableProviders`，远端模型状态和默认模型校验与真实目录一致；发送前不再无条件放行不可用的 DSH 默认模型。
- **边界不变**：远端模型与凭据仍不自动复制；密钥不显示、不回显；只同步所选服务，不复制其他模型服务或远端会话。

自动化与真窗记录见 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md)。

v0.27.3 已通过 PR [#86](https://github.com/wujiaming88/dsh-creator-studio/pull/86) 合入 main（merge `7762a5b1e636e8a3a800a032b9b4a9956ae09f8d`），annotated tag `v0.27.3`；官方 tarball SHA-256 `1e6fc4787f972025885a227c8f67d2236c5e5dcae6668b3c4b260933eaa7d551`，desktop profile 已从该 tag tarball 正式安装（version `0.27.3`、无 `src/`，dist 哈希一致）。候选与官方包（同一 client bundle `a9822ec4…`）已在隔离官方 DSH Web + 合成模型 / 凭据 + `devbox_sg` 隔离根验证；用户真实远端 `remote-primary` 未升级，可在「远端」页「更新并连接」后使用新的远端模型配置与默认模型设置。

## v0.27.2：远端会话反馈与恢复

- **远端消息与错误不再消失**：远端创作页在 follow 之外主动读取 `readSession` 历史，把用户消息与原生事件合并；`turn/end` 的错误会投影成会话提示，不再出现「有 session 但整页空白」。
- **模型不可用有明确提示**：把 `NO_ADAPTER` 映射为中文说明——远端 DSH 没有配置模型服务，需先在远端配置模型与凭据，或新建对话并选择远端可用的模型。已有失败会话仍保留原消息与错误提示。
- **重进仍回到远端会话**：记住上次工作位置；重新进入时若上次是远端，自动连接并打开最新对话。主机已不存在时回退本地。
- **发送前校验远端模型**：`conversation.chat` 与 `creation.execute` 先核对远端模型目录；提供方不可用时以 `MODEL_PROVIDER_UNAVAILABLE` 拒绝，不创建 session / creation，也不投递输入，避免把用户消息送进注定失败的会话。
- **无需登录远端即可配置模型**：远端配置页新增「远端模型」区，显示远端模型服务与凭据状态；「同步本机模型…」可把本机 DSH 模型设置中的所选模型服务（模型列表、Base URL、API 类型等）及本机凭据显式同步到远端 DSH。同步前弹窗明确说明将发送凭据，密钥不会显示或回显；不自动复制，也不复制其他模型服务或远端会话。
- **边界**：远端模型与凭据仍属于远端 DSH，不自动复制本机密钥；工作位置只保存 local / remote 偏好，不保存草稿或对话内容。

自动化与真窗记录见 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md)。

v0.27.2 已通过 PR [#84](https://github.com/wujiaming88/dsh-creator-studio/pull/84) 合入 main（merge `dcfc77d2da6f3ba106e8559d6c05bf1dade030e5`），annotated tag `v0.27.2`；官方 tarball SHA-256 `b17a736017f50098790dab32e10abc5c20b4a1e57478064b96a7244a107b897f`，本机已从该 tag tarball 恢复正式安装。发布时本机桌面处于锁定状态，尚未在真实桌面窗口执行远端更新与模型同步；已通过远端 DSH 官方 RPC 验证 `settings/update` 会即时刷新 `models/catalog`（临时测试 provider 已清理）。解锁后请按 [使用指南](USAGE.md) 在「远端」页执行「更新并连接」与「同步本机模型…」。

## v0.27.1：已选 Bot 空态整理

- **去掉漂浮信息**：已选 Bot 后不再显示重复的「开始创作」眉题与独立居中的任务书提示；头像、`和 {Bot} 一起创作`、Bot 简介和任务书说明统一左对齐，与 composer 共用同一条 960px 轨。
- **更换 Bot 更明确**：quiet「更换 Bot」带 refresh 图标，紧邻标题右侧，不再孤立在整行最右；窄屏时自动换行。清空 Bot 后仍回到 Bot 卡片选择。
- **任务书说明收成一行**：简介下方用 `book` 图标 +「Bot 会先和你确认任务书，再开始执行。」，不再有独立的 `.cs-startHeroHint`。
- **边界不变**：未选 Bot 的卡片选择、对话开始后 Bot 锁定、数据模型、动作、工具与远端协议不变；本地与远端创作页自动共享。

自动化与真窗记录见 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md)。

v0.27.1 已通过 PR [#82](https://github.com/wujiaming88/dsh-creator-studio/pull/82) 合入 main（merge `ae129678a6797d7f67b904bd4d170d8d086a285a`），annotated tag `v0.27.1`；官方 tarball SHA-256 `0a931be5f98266045f2f173411026aec02e8e15f2123122de9ff2bed1b6810ca`，本机已从该 tag tarball 恢复正式安装（官方包与候选的客户端 bundle 哈希一致 `0309286a…`）。发布后在真实 DSH Desktop 窗口对现有远端草稿复验了新的已选 Bot 布局；`devbox_sg` 远端运行时通过「更新并连接」由 `0.27.0` 升级到 `0.27.1`（deploymentId 保留），配置页显示「已就绪」。截图与逐图哈希见 [v0271-manifest.json](screenshots/v0271-manifest.json)。

## v0.27.0：创作页空态优化

- **空态先选 Bot**：没有消息且对话尚未开始时，创作页显示「开始创作」Hero 与所有可用 Bot 卡片（头像、名称、最多三行简介）；点击卡片即选择 Bot。已选 Bot 后显示「和 {Bot} 一起创作」、简介与「更换 Bot」，输入区就绪。
- **减少重复提示**：初始空态不再同时显示占位符和静态提示；未选 Bot 且已输入内容或发送被拒时才显示提示，占位符改为「选择 Bot 后，描述你想创作的内容…」。
- **视觉与响应式**：桌面三列等宽卡片，5 张时第二行居中；`<=760px` 两列，`<=560px` 单列；沿用暖纸墨绿 token、`RoleAvatar`、`Button` 与 `EmptyState`；本地与远端创作页自动共享。
- **边界不变**：只在未开始 session 的空态显示 Hero，不覆盖加载 / 错误 / 已有会话；对话开始后 Bot 仍锁定，数据模型、动作、工具与远端协议不变。

自动化与真窗记录见 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md)。

v0.27.0 已通过 PR [#79](https://github.com/wujiaming88/dsh-creator-studio/pull/79) 合入 main（merge `f8b58b0b4b206b6bac5cfbefb4af765587af6878`），annotated tag `v0.27.0`；官方 tarball SHA-256 `2d70db60d32092a42509d06a482870807973661d1b07b76c52eabc2eb1cf1507`，本机已从该 tag tarball 恢复正式安装。官方包与候选包的客户端 bundle 哈希一致（`18d24262…`），官方包已在隔离 DSH Web 验证加载；发布后重启正式桌面窗口复验了本地与远端新空态，并把 `devbox_sg` 远端运行时通过「更新并连接」从 `0.26.1` 升级到 `0.27.0`（部署身份保留）。截图与逐图哈希见 [v0270-manifest.json](screenshots/v0270-manifest.json)。

## v0.26.1：远端升级兼容修复

修复从 v0.25.0 升级后，已有远端主机的旧 `hostHash` 固定项被新运行时拒绝连接的问题。

- **新用户首次使用**：保存主机后直接「准备环境并连接」，首次连接成功后保存部署身份与主机摘要；无需预先存在身份记录。
- **全新远端环境**：显式准备成功且远端尚无托管环境时，清理该主机已失效的旧身份固定项与旧 host deploymentId；仅在无未结算原操作时执行。
- **既有远端环境**：显式启动并核验运行时版本、归档哈希与部署身份后，只释放旧 `hostHash` 固定项，保留部署身份、操作与部署引用命名空间。
- **安全与错误提示**：连接继续固定缓存的部署身份与主机摘要；身份不一致、健康核验失败、存在未结算操作或持久化失败时保留旧固定项并拒绝连接。`NOT_PREPARED` 提示先「准备环境并连接」，`HOST_IDENTITY` 提示主机身份不一致；页面结构与视觉不变。

自动化与真窗记录见 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md)。

v0.26.1 已通过 PR [#77](https://github.com/wujiaming88/dsh-creator-studio/pull/77) 合入 main（merge `c559db9e0d134b8eab1914ca834f76d24d776ac2`），annotated tag `v0.26.1`；官方 tarball SHA-256 `29a90d7f396ce13f977865f1b5a412ae7831a3992fc37da1383756150ca0af70`，本机已从该 tag tarball 恢复正式安装。随后在真实 DSH Desktop 窗口对已有主机 `我的远端`（devbox_sg）执行「准备环境并连接」，状态达到「已就绪」：远端运行时 v0.26.1、hostHash `8d218094…`、部署身份 `02dbcd08-67fc-40b9-a131-51c514981bb6`，远端 5 Bot / 0 对话 / 0 创作；用户本地库保持 5 Bot / 6 Skill / 4 对话 / 3 创作。

## v0.26.0：统一工作位置与远端配置

雕龙阁只有一个统一外壳：侧栏固定为 **创作 / Bot / Skill / 远端**。顶部「本地创作 / 远端创作」切换条已移除；远端不再是另一套产品页面。

- **工作位置**：创作页上下文条最左是紧凑的 DSH 风格弹层——「此计算机 / SSH / 管理远端…」。可以保存和发现多台主机，但同一时间只有一个活跃远端；切换主机只断开旧主机的本地观察，不取消旧主机任务、不迁移对话或数据，旧主机对话保留在原主机，切回并重新连接后可继续查看。
- **远端配置页**：侧栏「远端」是正常的暖纸墨绿配置页。自动读取本机标准 OpenSSH 配置（`~/.ssh/config` 及 Include）中的主机别名，或手动新增主机（显示名称、主机地址、用户名、端口、可选身份文件）；不保存密码 / 私钥内容、不改写 `~/.ssh/config`，继续使用系统 SSH 与严格 host key 校验。复杂 ProxyJump 等通过标准 SSH config 自动发现。保留「已有受信服务」接入方式。
- **引导式连接**：当前主机按状态提供「连接并预检」「准备环境并连接」「更新并连接」「用此主机创作」「断开观察」等下一步；准备 / 启动 / 更新 / 移除等有影响的操作需确认。部署 ID、哈希、Node / DSH / runtime 版本等默认折叠；远端 Bot 运行副本与从本机模板部署移到配置页。
- **远端创作复用本地界面**：消息流、上下文条、composer、任务书审阅、任务与交付 Drawer、对话 Drawer、交付预览全部使用同一个 `CreateWorkspace` 与同一套组件 / 样式；远端只通过适配器接入自己的 API、草稿、busy、错误边界和 CAS / operation / fence 协议。停止当前轮次、清空队列、放弃创作等远端操作嵌入同一 composer / 任务区域。
- **独立边界不变**：本地与远端仍有独立 API、store、列表、草稿、busy 与错误边界；本地库出错时侧栏、工作位置选择器与远端配置仍可用；远端故障不影响本地。本地保持 SQLite v5 / 五业务表 / 25 个动作 / 7 个工具；远端额外控制表不迁移本地业务库。

远端安全与协议细节见 [远端使用说明](REMOTE.md)，自动化与真窗验收以 [测试记录](TESTING.md) / [真实窗口记录](UI-ACCEPTANCE.md) 为准。

v0.26.0 已通过 PR [#75](https://github.com/wujiaming88/dsh-creator-studio/pull/75) 合入 main（merge `6b16fc5d54d7b83579f9f97fa59d3eaa4710c4f7`），annotated tag `v0.26.0`；官方 tarball SHA-256 `d86d74f26419438100bbea459d9e970ac87c9786ba838b080d9966d880f6da43`，本机已从该 tag tarball 恢复正式安装。

## v0.25.0：独立本地创作与远端创作（历史）

上一版首次提供独立的本地 / 远端创作入口和完整远端运行环境：零依赖 `dsh-remote-ssh`、系统 SSH 回环隧道、Cookie / mux 鉴权重连、专用 Node / DSH / runtime、远端 Bot 显式部署与同会话任务书 / 交付闭环。该版本的独立远端页面和顶部切换条已在 v0.26.0 被统一外壳与远端配置页取代，历史验收保留在文档与截图中。

- 零依赖 `dsh-remote-ssh`：系统 SSH、自有回环隧道、Cookie / mux、订阅恢复、文件代理和版本管理。
- 显式配置、准备、启动和安全更新；专用用户目录内固定 Node / DSH / runtime，校验官方依赖与精确运行包哈希，不替换系统环境。
- 独立运行副本显式部署；资源 ID / CAS、持久 operation / outbox、工具归属、未知结果核对、真实放弃终态与交付版本关口。
- 本地保持 SQLite v5 / 五业务表 / 25 本地动作；远端额外控制表不迁移本地业务库。远端功能要求 DSH 0.4.0-rc.1 公开接口，本地保留既有 0.3 系列兼容声明。

配置、停止 / 放弃、更新与未实现范围见 [远端使用说明](REMOTE.md)。最终自动化及实机验收以 [测试记录](TESTING.md) 和 [真实窗口记录](UI-ACCEPTANCE.md) 为准。

## v0.24.1：适配 DSH 0.4.0-rc.1

- 修正旧兼容声明拒绝 DSH 0.4 系列的问题，同时保留 0.3 系列准入；不使用版本豁免。
- 对照运行安装的官方升级指南检查 Agent 创建 / 恢复、模型、preset、会话工具隔离与 Client 集成，现有 API 无需迁移。
- Desktop profile 尚无数据库时沿用主目录已有库（其他命名 profile 保持隔离），避免升级后出现空库；profile 已有库或显式配置时保留其优先级，不搬移或合并数据。
- 不改页面、数据库结构、25 个动作、7 个工具或 Prompt；已有 Bot / Skill / 对话 / 任务保持原有行为。验证范围与仍未手测项见 [DSH 兼容性记录](DSH-COMPATIBILITY.md) 与 [测试记录](TESTING.md)。

> **v0.24.0 的「彻底移除两个旧内置 Skill」功能在 v0.24.1 保留。** 新库不再 seed「B 站视频策划」（`bilibili-video-plan`）与「审稿红线」（`review-redlines`）；新库为 5 Bot / 6 Skill：小红书发布合规与限流应对、链接深读 · 小红书图文，以及图像 / 视频 / 音频 / 3D 四个生成 Skill。4 个领域 Bot 初始不再绑定任何 Skill；内置 Agent Harness研究员仍绑定「小红书发布合规与限流应对」「链接深读 · 小红书图文」「图像生成」。旧 v5 库加载时按 ID 或 slug 删除这两个 Skill（含被改过 slug 或 ID 的副本），并清除所有 Bot 的对应 `skillIds`、递增受影响 Bot 的 `revision`；操作幂等，其他 Skill / Bot / 对话不受影响。SQLite 仍 v5 / 5 表，25 个动作、7 个 Host 工具、Prompt 与模型注入不变。v0.23.0 的入口迁移与官方验收保留为历史证据（[UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0230-manifest.json](screenshots/v0230-manifest.json)）；v0.24.0 的官方验收见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)。

## v0.24.0：彻底移除 B 站视频策划与审稿红线

- 新库不再 seed「B 站视频策划」（ID `skill-bilibili-plan`、slug `bilibili-video-plan`）与「审稿红线」（ID `skill-review-gate`、slug `review-redlines`）；内置 Skill 从 8 个降为 6 个。4 个领域 Bot 的初始 `skillIds` 从只剩审稿红线改为空数组；Agent Harness研究员绑定不变。
- 已有 v5 库加载时由 `StudioEngine.load()` 的 `removeRetiredSkills` 清理：按 ID 或 slug 命中这两个 Skill 即删除（即使 slug 或 ID 被改过），随后从每个 Bot 的 `skillIds` 移除对应引用；受影响的 Bot 递增 `revision` 并更新 `updatedAt`。没有命中时不写库，重复加载保持幂等。
- 其他 User Skill、生成 Skill、其余 Bot / 对话 / 任务 / 附件不删除；此前 7 个旧方法 Skill 的历史副本仍按原规则保留，不自动清理。持久会话下次恢复时由既有 `syncBotSkills` 对账清理不再绑定的旧 Skill 挂载目录。
- 只改 seed、旧库加载清理与 fixtures；SQLite 结构、25 个动作、7 个 Host 工具、Prompt 与模型注入不变。自动化与官方包真窗验收以 [TESTING.md](TESTING.md) / [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 为准。

## v0.23.0：任务与交付移到顶栏入口（历史）

- 主对话不再常驻「当前任务」条；顶栏右侧新增紧凑「任务」入口：仅在当前对话已有任务书 / 已执行任务时出现，显示阶段（待确认 / 执行中 / 已完成）与交付文件数量。
- 点击入口打开右侧 `Drawer title="任务与交付"`，保留任务书预览 / 审阅并开始、状态 Badge、交付文件展开 / 预览 / 下载；任务标题在 Drawer 内完整换行显示。任务书 / 交付预览 Modal 可叠在 Drawer 上，关闭后回到 Drawer；切换对话时自动关闭。
- 主对话只保留消息流与 composer；未选 Bot、任务书确认、同会话执行和继续修改的数据 / 动作 / 工具 / 模型注入都不变。只有任务、没有消息时按空对话处理。
- v0.23.0 只改前端入口与样式，新增 2 个 UI 回归测试（任务入口从主对话移出、无任务时不显示入口）；自动化与官方包验收记录见 `TESTING.md` / `UI-ACCEPTANCE.md`。v0.22.1 的 `.cs-mainChatLog { overflow-x: hidden }` 与 v0.22.0 的视觉调整保留。

## v0.22.1：官方验收与消息日志防溢出加固

- v0.22.0 的创作页重排已由官方 v0.22.1 包完成真实窗口验收；三张 2193×1557 合成对话截图与逐图 SHA-256 见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 与 [v0221-manifest.json](screenshots/v0221-manifest.json)。
- v0.22.1 仅给 `.cs-mainChatLog` 加 `overflow-x: hidden` 并增加 design contract 回归断言；不改数据库、动作、工具、Prompt 或模型路由。v0.22.0 tag 保留不动。
- 验收时标题下灰色细边已复核为上一用户气泡底部裁切（非横向滚动条、非缺陷）；`overflow-x` 约束作为防溢出加固保留。

## v0.22.0：创作页 UX/UI 优化（安静的 Bot 直聊，v0.22.1 的功能版本）

- **标题层级**：现有对话时，顶部保留小号「创作」眉题，把当前任务书标题或对话标题升为衬线 H1；有任务书时优先显示任务书标题，手动重命名后的对话标题优先。未编辑的首条 URL 标题退化为「链接 · 域名」，不再把一整条网址当主标题。顶栏右侧仍是「新对话」「对话」「在 DSH 中打开」，保持主次。
- **上下文条上提**：必选 Bot 选择器、会话模型 / 推理等级与 Skill 摘要移到标题下的 `.cs-createContext`。选中 Bot 后显示 `Skill N 个` 摘要，展开只列名称 + 简短说明；未绑定显示「未绑定 Skill」。首条消息后 Bot 与模型呈只读样式并保持锁定。模型选择仍在首条消息前可用、提示与 `conversation.model.set` 行为不变。
- **消息视觉**：助手回复不再每条都是全宽描边白卡，正文直接排在暖纸面上；连续助手回复只显示一次头像 / Bot 名，用户消息保留右侧淡墨绿气泡且不再重复「你」。角色与对话宽度仍由现有 960px 轨道约束。
- **常驻任务条**：任务从消息流移到 composer 上方，叫「当前任务」，不再重复 Bot 头像 / 名称 / 时间；展示阶段、带文字的「任务书」按钮与「审阅并开始」。完成后「交付文件 N」默认收起、可展开，展开区限高滚动，不会把 composer 挤走。
- **精简 composer**：只保留 textarea、附件、清空（有内容时）与发送；移除模型 / Skill / Bot 选择器与浏览器原生 resize 手柄。仍是一段对话一个 Bot、一条 DSH 原生会话、一个 creation；没有改后端、数据库结构、动作、工具或模型注入。
- **版本与兼容**：v0.22.0 的改动只在 `src/client`、样式、测试、文档与 dist；SQLite 仍 v5 / 5 张表，25 个动作与 7 个 Host 工具不变，已有对话 / 任务 / 附件 / Skill 不受影响。

## v0.21.0：精简内置 Skill，补入链接深读与 Agent Harness研究员 Bot

- **新库内置 Skill 从 14 个收为 8 个**：保留 B 站视频策划（`bilibili-video-plan`）、审稿红线（`review-redlines`）、小红书发布合规与限流应对（`xhs-publish-guard`）与 4 个生成 Skill（`image-generation` / `video-generation` / `audio-generation` / `3d-generation`）；把用户刚写的「链接深读 · 小红书图文」（`xhs-deep-read`，4 个文件）收录为内置。
- **7 个旧 Skill 不再内置**：来源核查（`source-check`）、母稿结构（`editorial-structure`）、小红书语感（`xiaohongshu-voice`）、小红书图文格式（`xiaohongshu-note-format`）、X thread 格式（`x-thread-format`）、封面简报（`cover-brief`）、视频分镜（`video-storyboard`）。
- **默认绑定重整**：4 个新库领域 Bot 的初始 `skillIds` 只剩 `review-redlines`；新增第 5 个内置 Bot「Agent Harness研究员」（`role_116735304fb1`），沿用用户现有设定、`standard` preset 与 `ark / deepseek-v4-1-flash-261214 / Max`，默认绑定「小红书发布合规与限流应对」「链接深读 · 小红书图文」「图像生成」。
- **只改 seed 与旧库补齐，不动数据结构**：SQLite 仍为 v5 / 5 张表，25 个动作与 7 个 Host 工具不变。旧 v5 库加载时幂等补齐缺失的内置生成 / 审稿 / xhs-deep-read Skill 与 Agent Harness研究员 Bot；同 ID / slug / 名称的用户版本不被覆盖。已有库里的 7 个退役 Skill 副本不会自动删除，避免升级时直接销毁用户可能已经修改过的 Skill；如需清理，可在 Skill 库不绑定后手动删除。
- **不无条件注入**：`ensureGenerationSkills` / `ensureXhsPublishGuardSkill` / `ensureXhsDeepReadSkill` / `ensureAgentHarnessRole` 仅补齐库数据；任何 Skill 仍只有被 Bot 实际绑定时才进入会话。

## v0.20.0：composer 的会话模型与 Skill 展示（历史）

- **选中 Bot 就能看到它的运行配置。** 标题下的上下文条显示模型 / 推理等级触发器和 `Skill N 个` 摘要；展开摘要可看到 Skill 名称与说明，Bot 未绑定 Skill 时显示「未绑定 Skill」。模型旁显示的是本次会话的有效 route：没有覆盖时跟随 Bot 保存的模型（`role.model = null` 时显示「跟随 DSH 默认模型」）。
- **首条消息前可修改模型和思考级别。** 点开模型菜单可看到 `模型` / `推理等级` 两级面板：模型按 DSH provider 分组，推理等级来自该模型的目录；也提供「跟随 DSH 默认模型」与「使用 Bot 默认」恢复项。选择后立即保存到会话并显示更新后的模型 / 推理等级。首条消息发送后（`sessionId` 非空）模型与 Bot 一样锁定；切换未开始对话的 Bot 会清空覆盖并回到新 Bot 默认。
- **覆盖是会话级的，不是 Bot 级。** `conversation.model.set` 只改当前对话的 `modelOverride`（`default` = 显式跟随 DSH 默认；`custom` = 固定一个 `provider / model / reasoningEffort`；缺省 = 跟随 Bot 默认）。Bot 的 `role.model` 不被修改；其他对话不受影响。模型选择会同时用于聊天启动、恢复会话与任务执行，`conversation.chat` 与 `creation.execute` 都用同一个有效 route。
- **数据无损升级到 v5。** `conversations` 增加可空 JSON `model_override` 列；打开 v0.19.1 的 `user_version = 4` 数据库时在事务中加列并升级为 v5，5 Bots / Skills / 对话 / 创作 / 待用附件全部保留。旧 v1–v3 数据库、旧 `studio.json` / `memory.json` 仍拒绝读取。

## v0.19.0 Bot 直聊：核心变化（数据与流程仍为当前；v0.22 已重排创作页 UI）

- **一个对话 = 一个 Bot = 一条 DSH 原生会话。** 创作页只有唯一输入区；标题下上下文条的 **Bot 选择器是必选项**（为了兼容既有 `Select` 约束，仍是原生 `<select>`）。未选 Bot 不能发送：点击「发送」会提示「请先选择 Bot 再发送消息。」并要求先选 Bot；Host 也会以 `VALIDATION_ERROR` 拒绝。首条消息发出后 `sessionId` 生效，Bot **锁定**，选择器禁用；要换 Bot 必须新建对话。旧的主 Bot / 子 Bot、主 Bot 模型位、总控派发与审批卡全部删除。
- **同一条会话走完闭环。** 普通聊天 → Bot 用 `creator_studio_brief_save` 保存任务书 → 顶栏「任务」入口与 Drawer 内任务卡显示「待确认」→ 打开审阅并修改标题 / 正文 → 点击「开始创作」（`creation.execute`）→ Host 把 `[用户已确认任务书，开始执行]` 与任务书文件路径发进**同一会话** → Bot 完成后调用 `creator_studio_execution_complete`（可带 `deliverables`）→ 任务入口 / Drawer 内任务卡「已完成」→ 用户继续在这个对话里提修改。执行中或完成后的补充都走同一会话，不重写任务书、不新建 creation、不新建确认卡。
- **完整对话生命周期。** 顶栏有「新对话」「对话」与（已有会话时）「在 DSH 中打开」；对话 Drawer 用分段「进行中 / 已归档」管理对话，支持切换、inline 重命名、归档 / 恢复、删除确认。归档会拒绝「仍有待确认任务书 / 执行中任务」的对话；当前对话仍在回复时归档按钮也禁用。**删除必须先归档**（界面只在已归档列表提供删除）；删除只删 Studio 的 conversation / creation 记录与该对话的 `pending_attachments`，**不删 DSH 原生会话、不删附件**。仍被任一对话引用的 Bot 禁止删除；**一个对话最多一个 creation**（SQLite `creations.conversation_id` 唯一，Zod 也校验）。对话标题在首条消息后自动取前 32 字，手动重命名最多 60 字且之后不被消息覆盖。
- **数据是 SQLite v5，支持 v4→v5 无损加法迁移。** 5 张表仍是 `bots`、`skills`、`conversations`、`creations`、`pending_attachments`（待用附件按 conversationId 归属，快照只暴露当前对话的待用附件），`conversations` 多一列可空 JSON `model_override`。没有 `main_conversations` / `main_jobs` / `main_approvals` / `creation_drafts` / `channels`；旧 v1–v3 及未知版本直接报错、不读取、不迁移，旧 `studio.json` / `memory.json` 同样不读。新库首次打开 seed 5 个 Bot / 8 个 Skill（B 站视频策划、审稿红线、小红书发布合规与限流应对、链接深读 · 小红书图文与 4 个生成 Skill），0 conversation / 0 creation。v4→v5 迁移和旧 v5 库加载会幂等补齐缺失的生成 Skill、内置审稿 Skill、xhs-deep-read 及内置 Agent Harness研究员 Bot；相同 ID / slug 的 Skill 或相同 ID / 名称的 Bot 保留用户版本、不覆盖。
- **快照与动作收敛。** `StudioData` 为 `roles, skills, creations, conversations, pendingAttachments, activeConversationId`，另加仅随 snapshot 返回的运行时的 `executionCatalog` 与 `artifacts`；没有 `mainBot`、`creationDraft`、jobs / approvals、channels。动作共 25 个：在原有 24 个基础上新增 `conversation.model.set`。`Conversation` 新增可选 `modelOverride`（`{mode:'default'}` 或 `{mode:'custom', model}`；缺省跟随 Bot 默认）。`attachment.add / remove / clear` 是当前附件动作名（不是旧 attachment alias）。
- **Host 工具只注册 7 个，且只在雕龙阁自己的会话 scope 可见。** `creator_studio_brief_save`、`creator_studio_execution_complete`、`creator_studio_skill_save`，加上 `creator_studio_image_generate`、`creator_studio_video_generate`、`creator_studio_audio_generate`、`creator_studio_3d_generate`。没有 `creator_studio_main_*`、`main.*` / `creator_studio_main_snapshot` 等旧工具，也不注册到普通 DSH 会话。
- **Skill 同步。** 新建或恢复持久 Bot 会话时调用 `syncBotSkills`：用 `.creator-studio/skills.json` 的 manifest signature 对比 Bot 绑定的 stable Skill 文件夹，相同则 no-op；绑定变化时清理旧目录并重建，再写 manifest（`src/host/skill-mount.ts`）。未绑定的生成 Skill 不挂载、不进 prompt。
- **界面。** 创作页全宽全高：顶部左侧小号「创作」眉题 + 当前对话 / 任务书标题 H1，右侧「新对话」、有任务时出现的「任务」入口（阶段 + 交付数）、「对话」、「在 DSH 中打开」；标题下上下文条包含必选 Bot 选择器、模型菜单与 Skill 摘要； composer 是唯一输入，只含 textarea、附件、有内容时的清空与发送。**没有**旧「工作台」Drawer、主 Bot 模型位、审批卡或 `MainModelPicker` / `MainQuestionDialog`。主对话不再显示常驻任务条；顶栏「任务」入口打开「任务与交付」Drawer，显示任务标题 + 阶段 + 任务书 /「审阅并开始」，展开交付文件可看图片缩略图、Markdown / 文本预览与下载；对话 Drawer 底部保留 MemOS Viewer 外链。若 Bot 在 DSH 里发起原生 `ask_user_question`，页面用当前 Bot 名的弹窗（`BotQuestionDialog`）呈现并回传同一会话。


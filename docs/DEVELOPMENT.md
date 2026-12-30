# 开发、验证与发布流程

> 适用于雕龙阁（英文名 Creator Studio）的所有后续改动。与 [AGENTS.md](../AGENTS.md)、[DESIGN.md](../DESIGN.md) 和 [docs/COMPONENTS.md](COMPONENTS.md) 的页面 / 组件完成门禁一起执行。当前数据结构为 SQLite `user_version = 6`（5 张表 + `conversations.model_override` / `runtime` / `runtime_config`），Host 工具 7 个，动作 26 个，v4 / v5→v6 自动无损迁移；当前版本以 `package.json` 与 git tag 为准，逐版本变化与发布事实见 [CHANGELOG.md](CHANGELOG.md)。

> 最近一次发布：v0.29.7（2026-12-30）。v0.29.7 已通过 PR [#170](https://github.com/wujiaming88/dsh-creator-studio/pull/170) 合入 main（merge `9128d7920af196aa968b0c52804d5b98354e44b5`），annotated tag `v0.29.7`；官方 tarball SHA-256 `bbd01da7545ccdd6371e65c7871450bc3998a897c89a11aac82ac53431809a5e`，解包 plugin version `0.29.7`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.7`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `adda2fa5…` / `e5b54a24…` / `e3042c2e…` / `f9c3f51a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `adda2fa5…`、archiveHash `e3042c2e…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。
>
> v0.29.6（2026-12-30）。v0.29.6 已通过 PR [#168](https://github.com/wujiaming88/dsh-creator-studio/pull/168) 合入 main（merge `21cef1281378974e7c1d360fc3be8c3dd5602758`），annotated tag `v0.29.6`；官方 tarball SHA-256 `588f63297c3d78e7b5d99c57ea384ba61841d7d918797dbe735d0048da16e7b3`，解包 plugin version `0.29.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `19cf4635…` / `0480cc8b…` / `28877501…` / `ab637f6b…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `19cf4635…`、archiveHash `28877501…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。
>
> v0.29.5（2026-12-30）。v0.29.5 已通过 PR [#166](https://github.com/wujiaming88/dsh-creator-studio/pull/166) 合入 main（merge `6256e1e5d711b35600114d5e6bf6ddb40aa864c6`），annotated tag `v0.29.5`；官方 tarball SHA-256 `fc188cc9ee1158b7510dd00d119cfdcfbdd699dc0e38a58673659d7832ed49dc`，解包 plugin version `0.29.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `49aefe72…` / `15f9ba43…` / `36761ff0…` / `f76b685e…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `49aefe72…`、archiveHash `36761ff0…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。
>
> v0.29.4（2026-12-30）。v0.29.4 已通过 PR [#164](https://github.com/wujiaming88/dsh-creator-studio/pull/164) 合入 main（merge `b95658786db23cd7857efa0ee34d19f425f38422`），annotated tag `v0.29.4`；官方 tarball SHA-256 `63cf94b4f53ece706d787160034c5741ecd2a1ba7f8bb3c25d67f19aeccf3b74`，解包 plugin version `0.29.4`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.4`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `17c1c33b…` / `e28c028e…` / `0ba8db11…` / `47c5e9a3…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `17c1c33b…`、archiveHash `0ba8db11…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口当前仍在用户活跃使用，未重载）。
>
> v0.29.3（2026-12-30）。v0.29.3 已通过 PR [#162](https://github.com/wujiaming88/dsh-creator-studio/pull/162) 合入 main（merge `e3b52e9c51d6889a0edf3ad938c4b4ede84851f8`），annotated tag `v0.29.3`；官方 tarball SHA-256 `84b48da78ff32f4114736d80a5bc140969bf950ca1a2497350a0080e3efb0b69`，解包 plugin version `0.29.3`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.3`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `c0b46fd5…` / `a4dade77…` / `560c92a9…` / `f33fb4d2…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `c0b46fd5…`、archiveHash `560c92a9…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。
>
> v0.29.2（2026-12-30）。v0.29.2 已通过 PR [#160](https://github.com/wujiaming88/dsh-creator-studio/pull/160) 合入 main（merge `d91a9832709df376b68b203c888a4d3d49c4ec6b`），annotated tag `v0.29.2`；官方 tarball SHA-256 `e16e360c93f07df46e9d764116ddc73f35b4a0b6893d0192c5104914a62dc1f0`，解包 plugin version `0.29.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `a3395bfe…` / `271007a7…` / `ac0bdbdc…` / `1ee89e5d…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `a3395bfe…`、archiveHash `ac0bdbdc…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。真实窗口截图待补（DSH 窗口有用户活跃会话与运行中任务，未重载）。
>
> v0.29.1（2026-12-30）。v0.29.1 已通过 PR [#158](https://github.com/wujiaming88/dsh-creator-studio/pull/158) 合入 main（merge `a7d3925207adc1e520f0c64d49ff03a67d3425f1`），annotated tag `v0.29.1`；官方 tarball SHA-256 `b2069bdc3025d3e62b6f8b81a9765fe95fb09aec228c8607c4a1779ff80aeeb0`，解包 plugin version `0.29.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `fc5ce4c8…` / `601acadc…` / `2da1fa71…` / `fa51627a…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `fc5ce4c8…`、archiveHash `2da1fa71…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
>
> v0.29.0（2026-12-30）。v0.29.0 已通过 PR [#156](https://github.com/wujiaming88/dsh-creator-studio/pull/156) 合入 main（merge `8e741c6e3472b87d5bbdb2d700a75434ff707634`），annotated tag `v0.29.0`；官方 tarball SHA-256 `c82ae1b992e4f86bbb4e92e8d49b60a83f1de059b0e930741236e495758a7095`，解包 plugin version `0.29.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.29.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `e1954900…` / `faa0b212…` / `a491e584…` / `3a322f01…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `e1954900…`、archiveHash `a491e584…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
>
> v0.28.6（2026-12-30）。v0.28.6 已通过 PR [#154](https://github.com/wujiaming88/dsh-creator-studio/pull/154) 合入 main（merge `e4b06fefbd7a558e208cfdd89cbdd3c8ee0b181a`），annotated tag `v0.28.6`；官方 tarball SHA-256 `b55083ec95d80d0fa47663ae6e59dd02c6d0d8d7a008f0c36a74ae906f2e3db0`，解包 plugin version `0.28.6`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.6`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `197c2a7e…` / `a403987f…` / `11824581…` / `48929270…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `197c2a7e…`、archiveHash `11824581…`）。用户真实 `devbox2` 仍为 `0.28.3`（PID 424055，旧构建；未升级未重启），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`。
>
> v0.28.5（2026-12-29）。v0.28.5 已通过 PR [#152](https://github.com/wujiaming88/dsh-creator-studio/pull/152) 合入 main（merge `17d2121a7b305b1519b769f0e3bdd18e0d20db66`），annotated tag `v0.28.5`；官方 tarball SHA-256 `d22094f2f9b829e9d584e0a891720ee722f782cdcce068b7ba94f7747d5ae21b`，解包 plugin version `0.28.5`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.5`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `bdf49a0d…` / `a403987f…` / `86271891…` / `62cbb771…` 与 tag 一致；内置远端运行时 manifest `0.28.3`（hostHash `bdf49a0d…`、archiveHash `86271891…`）。用户真实 `devbox2` 仍为 `0.28.2`（上次只读核对 PID 415791），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`，未升级未重启。
>
> v0.28.2（2026-12-29）。v0.28.2 已通过 PR [#146](https://github.com/wujiaming88/dsh-creator-studio/pull/146) 合入 main（merge `fab0b73071f3052224c23fc72655ac94818a333a`），annotated tag `v0.28.2`；`pnpm release:pack v0.28.2` 生成官方 tarball（SHA-256 `e02f3fc84dfd448494e144b62a6aaa0ed89b66287f4540d29566a126ce415d58`），解包 plugin version `0.28.2`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.2`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `64767acb…` / `1e3875cf…` / `1ab30b7e…` / `16b6fc46…` 与 tag 一致；内置远端运行时 manifest `0.28.1`（hostHash `64767acb…`、archiveHash `1ab30b7e…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
>
> v0.28.1（2026-12-29）。v0.28.1 已通过 PR [#144](https://github.com/wujiaming88/dsh-creator-studio/pull/144) 合入 main（merge `8a2f73d642aa7fa0206ddd260094d435f80675e8`），annotated tag `v0.28.1`；`pnpm release:pack v0.28.1` 生成官方 tarball（SHA-256 `797b47a9b1146459e7108151d7b8b1b60f9db35db8c132a7f4082e9c7f751a73`），解包 plugin version `0.28.1`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.1`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `1e3875cf…` / `77462cfc…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest 仍为 `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `77462cfc…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。
>
> v0.28.0（2026-12-29）。v0.28.0 已通过 PR [#142](https://github.com/wujiaming88/dsh-creator-studio/pull/142) 合入 main（merge `c9fe526605a1bb778783aae5e37baea743473704`），annotated tag `v0.28.0`；`pnpm release:pack v0.28.0` 生成官方 tarball（SHA-256 `57da119c5b2f15071a8ae11a10563e219a7a53650acaa2968dbcecd3fc2489a4`），解包 plugin version `0.28.0`、无 `src/`；`plugin_manager install_bundle` 安装成功，desktop profile 的 plugin `0.28.0`，installed `dist/index.js` / `client.js` / `remote-runtime.tgz` / `remote-mcp-server.js` 哈希 `9c7a2cd6…` / `3faa5845…` / `593abfb5…` / `d8abb4fd…` 与 tag 一致；内置远端运行时 manifest `0.28.0`（hostHash `9c7a2cd6…`、archiveHash `593abfb5…`）。用户真实 `devbox2` 仍为 `0.27.6`（PID 343533），`devbox_sg` 的 `remote-primary` 仍为 `0.27.4`（PID 117841），未升级未重启。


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
- **远端运行时版本独立**：`REMOTE_RUNTIME_VERSION`（`src/shared/remote.ts`）与 `MANAGED_RUNTIME_VERSION`（`host/remote/service-manager.ts`）决定远端兼容、stage 与健康核验；`scripts/build.mjs` 从前者生成 `dist/remote-runtime.tgz` 的 manifest / package 版本。仅本地观察或客户端修复可以只提升插件版本，不强制已有远端升级；改变远端运行时行为时必须同时提升两者。

```bash
git fetch origin --tags --prune
git switch main && git pull --ff-only
test "$(git rev-list -n 1 vX.Y.Z^{commit})" = "$(git rev-parse origin/main)"
git tag -a vX.Y.Z -m "雕龙阁 vX.Y.Z"
git push origin vX.Y.Z
```

- 已推送的 tag 视为不可变，不移动、不删除、不重打。坏版本通过新版本号和新 tag 修复。
- **版本记录**：逐版本变化与发布事实写入 [CHANGELOG.md](CHANGELOG.md)；自动化与真实验证写入 [TESTING.md](TESTING.md) 与 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)；README.md / AGENTS.md 只维护当前产品与稳定规则，不追加版本历史。历史版本条目只代表当时实现，不要据此推断当前接口。

## 2.1 数据结构（v5，v4→v5 迁移）

- 业务状态使用 SQLite + Drizzle 的 `<studioRoot>/studio.db`，`PRAGMA user_version = 6`，5 张表 `bots / skills / conversations / creations / pending_attachments`；`conversations` 有可空 JSON `model_override`、`runtime` 与 `runtime_config`（`Conversation.modelOverride?`、`runtime?`、`runtimeConfig?`）。`creations.conversation_id` 唯一；`pending_attachments` 按 `conversationId` 归属。
- **迁移策略**：v0.19.1 的 v4 库允许由 `migrateV4ToV5` 在事务中无损加列 / 升级（不丢任何业务数据）；新库直接 seed。旧 `studio.json`、`memory.json`、v0.18.x 的 v3（7 表）库及更早库仍一律不读取、不迁移，一律报错。不要添加 v1–v3 迁移或降级分支；升级前仍应备份旧数据库。
- 长期记忆由官方 MemOS 本地插件自有的 `~/.dsh/memos-plugin` 管理，不进 Studio DB。最终交付前清理真实验收产生的聊天 / 任务 / 任务书 / 会话与测试 `studio.db`，并恢复用户数据备份（或全新 seed 5 Bot / 6 Skill / 0 creation / 0 conversation）；不得试图恢复旧 JSON 或 v3 及更早旧库。`removeRetiredSkills` 在旧 v5 库加载时按 ID 或 slug 删除旧内置 B 站视频策划 / 审稿红线并清理所有 Bot 绑定；`ensureGenerationSkills` / `ensureXhsPublishGuardSkill` / `ensureXhsDeepReadSkill` / `ensureAgentHarnessRole` 只在现有库缺少对应内置时补入，同 ID / slug / 名称用户版本优先，不覆盖。
- 测试 / benchmark 用 `mkdtemp`，不碰真实用户数据目录。

## 2.2 客户端 bundle 与交互边界（v0.10.1 起，不可回退）

- **客户端 bundle 边界：** `scripts/build.mjs` 的客户端 esbuild 必须把 `react` / `react-dom` / `react/jsx-runtime` 设为 external；构建产物必须包进 `__ModuleLoader__.load({ id, factory(require) { ... } })` 并由宿主传来的 React 调用 `createPlugin(React)`。**不得把第二份 React 打包进 `dist/client.js`**（`grep -c "node_modules/.pnpm/react@" dist/client.js` 必须为 0）；否则 Radix Dialog / AlertDialog / Drawer / Switch 首次渲染白屏。`test/client-bootstrap.test.ts` 直接执行 `dist/client.js`、用宿主模块表解析并打开 New Bot Dialog，是硬门禁。
- 扩展交互时同步 `test/client-resilience.test.tsx` 风格的成功 / 失败 / 超时 / 迟到 / 双击回归；每个动作必须有即时反馈并在完成或失败后复位 busy，弹窗 / 确认框在请求中不能通过 Esc / 遮罩 / 关闭按钮误关，失败不得误关确认框或清空旧 snapshot。
- **宿主无关的原生会话边界（v0.13.5 起，以 7 工具形式延续）**：工具只注册到雕龙阁自己的 Agent scope（`creator-studio-` 前缀且 cwd 为 `<studioRoot>/sessions/<sessionId>`），插件 root 不注册；普通 DSH 会话不可见。所有内部消息 `source.kind='creator-studio'`；普通用户输入保持 `'user'`。不要用全局 prompt 或 root 工具过滤伪装隔离。

## 3. 按改动范围做真实回归与冒烟

`pnpm verify`（typecheck → build → coverage + design contract → Promptfoo 离线 golden → bench）是代码改动的最低自动化要求，**不能代替真实窗口验证**。按范围追加：

| 改动范围 | feature 分支先做 | 合并 / 安装 main tag 后做 |
| --- | --- | --- |
| 纯文档 / 流程 | 相关文档链接与事实核对；涉及 DESIGN / 截图约定时 `pnpm design:check`；不改产品代码时注明「无产品行为变更」 | 真实 DSH 窗口打开雕龙阁确认插件加载、对应入口可打开；不发起付费模型调用 |
| Host / 领域 / API / 数据结构 | `pnpm verify`；针对改动的动作、校验、持久化补测试（对话 / 模型覆盖 / Brief / 完成 / 归档删除 / 附件 / Bot 保护等）；可先在 feature 分支临时安装做窗口回归 | 在安装的 main tag 上走受影响动作 / 流程，刷新或重开确认结果与 SQLite `studio.db` 持久化；检查 v4→v5 无损迁移与旧 v1–v3 被拒绝 |
| Client / UI / 样式 / 文案 | `pnpm verify`；用临时 / 分支构建在真实窗口看受影响页面与状态；可见变化更新截图与 `docs/UI-ACCEPTANCE.md` | 在 main tag 上复核受影响页面、按钮 / 空态 / 错误态真实可用，检查没有新 console / 页面错误 |
| UI kit / 共享控件 | `pnpm verify`；补 `client-ui-kit.test.tsx` 变体 / 状态 / 可访问性；`ui-kit-contract.test.ts` 必须通过（页面不绕过 kit）；同步 `docs/COMPONENTS.md`、DESIGN 04.5、IMPLEMENTATION；真实窗口重看所有受影响页面并重拍截图 | 在 main tag 上复核受影响页面与共享控件，确认无样式回退或 console / 页面错误，更新 UI-ACCEPTANCE 与 manifest |
| 文本模型 / prompt / 原生会话 | `pnpm verify`（含 Promptfoo 离线 golden）+ deterministic bridge 覆盖失败与成功路径；确需真实调用时先确认费用与范围 | 真实调用仅在改动需要且用户授权费用时执行；记录 provider / model / 会话类型 / 结果 / usage，未执行就明确未验证 |
| Agent 工具 / Skill 作者化 | `pnpm verify` + 工具与引擎测试；可先用临时包在真实会话观察一次工具回写 | 确需真实调用时授权后执行；记录工具名、会话、保存结果与 usage，未执行就明确未验证 |
| 旧内容库 / 导出 / 旧媒体库 / 全局配置 | 不属于当前产品；改动中若出现旧 project / workflow / 素材库模型、配置 tab 或 UI 应删除 / 拒绝，不补兼容；生成能力走 DSH 原生媒体工具，产物在会话 `outputs/` | 真实窗口确认四个入口没有旧功能或全局模型设置暗示；不要恢复已移除的主线 |

- **真实窗口回归**指在真实 DSH Desktop 窗口操作真实安装的插件：进入「雕龙阁」，打开受影响页面，执行受影响操作；有持久化时刷新 / 重开确认；有 UI 变化时保留新截图与逐页判定（[docs/UI-ACCEPTANCE.md](UI-ACCEPTANCE.md)）。jsdom、单测、只看代码或旧截图都不算完成。
- **v0.24.0 的当前验证状态**：自动化 / 静态与分项日志见 [TESTING.md](TESTING.md) v0.24.0 段；真实窗口验收见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) 的 v0.24.0 段。v0.23.0 / v0.22.1 及更早的验证保留为历史；后续改动仍须按改动范围重跑验证并重拍受影响页面；未手测的边界不得回溯称为已通过。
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

   **从旧的 `link:` 安装迁移时**：直接 `install_bundle` 可能只改 package.json / lockfile，而 `node_modules` 仍残留指向开发仓库的 symlink。此时先执行 `plugin_manager action="remove_bundle" target="@wujiaming88/dsh-creator-studio"`（会短暂卸载插件，不删除 `~/.dsh/creator-studio` 中的本地数据），再执行上面的 `install_bundle`；不要用 shell 手动删 `node_modules` 或改 profile 文件。如这次迁移导致仓库工作区的 `node_modules` 被旧 link 清理，只需在仓库根执行 `pnpm install --frozen-lockfile` 恢复开发依赖。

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
- [ ] `docs/CHANGELOG.md` 顶部已加入本版本记录；`docs/TESTING.md`、`docs/UI-ACCEPTANCE.md`、`docs/REMOTE-ACCEPTANCE.md` 已记录自动化 / 真实验收事实；README.md 与 AGENTS.md 未追加版本日志或迭代记录（只更新当前状态描述）。

> **v0.24.0 发布状态（2026-12-27）**：PR [#71](https://github.com/wujiaming88/dsh-creator-studio/pull/71) 已合入，main merge commit `7a5ea9223b1198f8ad83598da084eec637c2f40c`，annotated tag `v0.24.0`；官方 tarball `.releases/v0.24.0/wujiaming88-dsh-creator-studio-0.24.0.tgz`，SHA-256 `bb6cf7a18e11419ffb653073a62beebb000df0ffb93f8c0a7a954564963a5fbf`。通过 `plugin_manager install_bundle` 从 v0.23.0 升级（`application: applied` / version `0.24.0`），desktop profile 依赖为官方 `file:` tarball、真实目录、无 `src/`；installed `dist/index.js` SHA-256 `d5a6edd2a670f244abe2f15e4e19f85d1876a9169fbfc3c17cd2c378fd1e88b3`、`dist/client.js` SHA-256 `2b49a833b1eac6a2d715a81999bce5a80e23f57862755b88f906df61087ab29d` 均与仓库一致。官方包真实窗口验收（Skill 库 6/6、领域 Bot 编辑 0/6、Agent Harness研究员编辑 3/6、合成对话 Skill 未绑定、live 迁移为 5 Bots / 6 Skills）、4 张官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0240-manifest.json](screenshots/v0240-manifest.json) / [TESTING.md](TESTING.md) 的 v0.24.0 段。v0.23.0 及更早的官方 tag / tarball 与截图保留为历史；后续文档证据 PR 只更新文档 / 截图，不改 tag、不重打官方包。
>
> **v0.23.0 发布状态（2026-12-27，历史）**：PR [#69](https://github.com/wujiaming88/dsh-creator-studio/pull/69) 已合入，main merge commit `37a7459a9486259058043981f92c71b1b2357571`，annotated tag `v0.23.0`；官方 tarball `.releases/v0.23.0/wujiaming88-dsh-creator-studio-0.23.0.tgz`，SHA-256 `0636c3231fb200a173be8e018067ad5537058f507e3f51d3e4843dc4c6dce4fa`。已卸下候选包并通过 `plugin_manager install_bundle` 安装官方包（`application: applied` / version `0.23.0`），desktop profile 依赖为官方 `file:` tarball、真实目录、无 `src/`，installed `dist/client.js` SHA-256 与仓库一致（`2b49a833b1eac6a2d715a81999bce5a80e23f57862755b88f906df61087ab29d`）。官方包真实窗口验收、官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0230-manifest.json](screenshots/v0230-manifest.json) / [TESTING.md](TESTING.md) 的 v0.23.0 段。v0.22.1 及更早的官方 tag / tarball 与截图保留为历史；后续文档证据 PR 只更新文档 / 截图，不改 tag、不重打官方包。
>
> **v0.22.1 发布状态（2026-12-27）**：PR [#67](https://github.com/wujiaming88/dsh-creator-studio/pull/67) 已合入，main merge commit `3d52434ed7dcc450af9f4bec2b8b5d14c0f751db`，annotated tag `v0.22.1`；官方 tarball `.releases/v0.22.1/wujiaming88-dsh-creator-studio-0.22.1.tgz`，SHA-256 `ef9b47fdfd7d3910b5312326ccc4256b960a7b90636546020c45a0da90e09e2f`。已通过 `plugin_manager install_bundle` 安装（`application: applied` / version `0.22.1`），desktop profile 依赖为官方 `file:` tarball、真实目录、无 `src/`。真实窗口验收、3 张官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0221-manifest.json](screenshots/v0221-manifest.json) / [TESTING.md](TESTING.md) 的 v0.22.1 段。v0.22.1 仅加固 `.cs-mainChatLog` 的 `overflow-x`；v0.22.0 的官方 tag / tarball 与 PR #66 保留，但不再作为当前证据。后续文档证据 PR 只更新文档 / 截图，不改 tag、不重打官方包。
>
> **v0.21.0 发布状态（2026-12-26）**：PR [#64](https://github.com/wujiaming88/dsh-creator-studio/pull/64) 已合入，main merge commit `c760bbd731da31606c41b25f1e19765235e783d7`，annotated tag `v0.21.0`；官方 tarball `.releases/v0.21.0/wujiaming88-dsh-creator-studio-0.21.0.tgz`，SHA-256 `7225f88ac0afa5992bd1840c9eff1f758bf063e80319565f7d3ba5895dd3ab07`。已通过 `plugin_manager install_bundle` 安装（`application: applied` / version `0.21.0`），desktop profile 的依赖为官方 `file:` tarball、真实目录、无 `src/`。真实窗口只读验收、live 清理证据、5 张官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0210-manifest.json](screenshots/v0210-manifest.json) / [TESTING.md](TESTING.md) 的 v0.21.0 段。后续文档证据 PR 只更新文档 / 截图，不改 tag、不重打官方包。
>
> **v0.19.1 发布状态（2026-12-26，历史）**：PR #60 已合入，main merge commit `ff6db239dc951d4a671cb13e1f0a60822c8d6c19`，annotated tag `v0.19.1`，官方 tarball SHA-256 `1554ff0cbb33df3accd0401f6c447191698a1fda35bd4ecf0c82fb97193893f7`；真实窗口影响页复验与截图见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0191-manifest.json](screenshots/v0191-manifest.json)。
>
> **v0.19.0 发布状态（2026-12-26，历史）**：PR #57 已合入，main merge commit `667b2bc3bf6df0c8722470195fefd49cc9c3d76f`，annotated tag `v0.19.0`，官方 tarball SHA-256 `2361387401b9384b3c842855653a836acab6126c3c9a9afe0c6166fd53ceb487`；真实窗口验收与 9 张截图见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0190-manifest.json](screenshots/v0190-manifest.json)。后续发布必须使用新的版本号与新 tag；不要移动已推送 tag，也不要编造未实测的哈希或覆盖项。

> **v0.20.0 发布状态（2026-12-26，历史）**：PR [#62](https://github.com/wujiaming88/dsh-creator-studio/pull/62) 已合入，main merge commit `85467e63ced3896cc1f1aaa27577d0bcc46e6567`，annotated tag `v0.20.0`；官方 tarball `.releases/v0.20.0/wujiaming88-dsh-creator-studio-0.20.0.tgz`，SHA-256 `954f5978416a0451ffdf67cde0b9cd26a39242a68663625c188a49cd2e191d01`。已通过 `plugin_manager install_bundle` 安装（`application: applied` / version `0.20.0`）；真实窗口影响页复验、8 张官方截图与逐图哈希见 [UI-ACCEPTANCE.md](UI-ACCEPTANCE.md) / [v0200-manifest.json](screenshots/v0200-manifest.json)。后续文档证据 PR 只更新文档 / 截图，不改 tag、不重打官方包。后续发布必须使用新的版本号与新 tag；不要移动已推送 tag，也不要编造未实测的哈希或覆盖项。

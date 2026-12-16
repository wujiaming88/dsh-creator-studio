# 实现说明（v0.1.0）

本文档描述**已经实现并经过测试**的行为。产品调研与远期方案在 [design/](design/README.md)，不要把它们当作当前能力。

## 1. 进程与入口

- **Host**：`src/index.ts` 导出 `name = 'creator-studio'`、`inject = ['webServer']`、`apply(ctx, config)`。
  - `config.studioRoot`：数据根目录；未提供时若设置了 `DSH_PROFILE_DIR` 则为 `<profile>/data/creator-studio`，否则为 `~/.dsh/creator-studio`。
  - `config.apiPath`：默认 `/creator-studio/api`；必须以 `/` 开头，尾斜杠会被去掉；空或仅 `/` 时回退默认值。
  - `apply` 创建 `StudioEngine` 与 `createStudioRoute`，通过 `ctx.effect(() => ctx.webServer.register(route))` 注册；返回的清理函数会注销路由。
  - 没有导入 DSH 运行时内部模块；构建产物是独立 ESM。
- **Client**：`src/client/factory.tsx` 创建 `App`、`Icon` 与测试可注入的 `__components`；`src/client/bootstrap.ts` 以包名调用 `window.__ModuleLoader__.load({ id, factory })`，`factory` 从 `react` 取 React。
  - `apply(ctx)`：`slots.inject('main', () => slots.register({ name: 'main', key: 'creator-studio' }, App))`；`slots.inject('sidebar.panellist', () => slots.register({ name: 'sidebar.panellist', id: 'creator-studio', order: 12, label: '自媒体工作台' }, StudioIcon))`。
  - 页面用 `fetch` 调同源 `/creator-studio/api`。`createApi(fetcher, base)` 可在测试中注入。
  - 所有样式在 `STUDIO_CSS` 中，以组件内 `<style>` 注入、随卸载移除；颜色使用 DSH `--dsw-alias-*` 变量并提供本地回退值。
- **构建**：`scripts/build.mjs` 用 esbuild 分别产出 `dist/index.js`（ESM、platform node）与 `dist/client.js`（IIFE、platform browser、JSX classic runtime）。`dist/` 已提交，便于把仓库目录直接安装为插件。

## 2. 数据模型

类型定义在 `src/shared/types.ts`。

`StudioData`（`studio.json`，`version: 1`）包含：

| 字段 | 内容 |
| --- | --- |
| `channels` | `ChannelPack[]`：id / 名称 / 平台 / 描述 / 颜色 / 标题上限 / 正文最小与最大长度 / 最少话题标签 / 规则文案 |
| `models` | `ModelProfile[]`：能力 `text \| image \| video \| audio`，状态 `ready \| preview \| not_configured` |
| `skills` | `Skill[]`：`draft`、稳定版本 `stableVersion`、`stableHistory`、`versions[]`（内容 + note + 时间） |
| `roles` | `RoleProfile[]`：名称、标签、说明、工作指令、绑定的 Skill / 工具、颜色、首字母、revision |
| `projects` | 选题：状态、母稿、渠道稿、review、approval、runId、exportId |
| `runs` | 每次生成创建的六步运行记录；`refreshRun` 从项目状态派生步骤状态与提示 |
| `activities` | 最近 60 条动态（新在前） |
| `exports` | 导出记录：projectId、版本号（同一项目已导出次数 + 1）、文件哈希、文件名、字节数 |

`Project.status`：`idea`（待生成）→ `in_review`（待确认）或 `needs_changes`（待修改）→ `approved`（已确认）→ `exported`（已导出）。

初始数据由 `src/host/seed.ts` 的 `createSeedData(now, makeId)` 提供：3 个示例选题（in_review / approved / idea）、6 个岗位、6 个 Skill（其中 3 个草稿与 stable 不同）、3 个内置渠道、3 个模型槽、若干 run 与 activity；`exports` 初始为空。

### 持久化与并发

- 状态文件：`<studioRoot>/studio.json`；导出目录：`<studioRoot>/exports/`。
- `StudioEngine.init()` 单飞（single-flight）；读取时：
  - JSON 坏或结构不符合 `StudioData`（`version === 1` 且各集合为数组）→ `StudioError(..., 'CORRUPT_STATE')`。
  - 文件不存在（`ENOENT`）→ 创建 seed 并写盘。
  - 其他读失败 → `IO_ERROR`。
- `dispatch` 通过内存 Promise 队列串行。每次：`clone(data)` → `applyAction` → 写临时文件（`studio.json.<pid>.tmp`）→ `rename` 覆盖 → 才替换内存状态并返回 `{ snapshot, result }`。动作抛错或写盘失败不会提交新状态。成功结果若为 `undefined`，对外规范为 `null`（当前 13 个动作都返回对象）。
- `snapshot()` 等待初始化与队列中的待处理写入后返回 `structuredClone`。
- 这是**单进程**写协调；没有文件锁或多实例协调。

### 导出

`project.export` 仅允许 `approved`：

1. 生成 `exportId`（默认 `export_<12位随机十六进制>`），先 clone 当前 project 作为 `baseBundle.project`（所以包内状态为 `approved`）。
2. `baseBundle` 含 `format: 'dsh-creator-studio.export'`、`formatVersion: 1`、`exportedAt`、`project`、选中 `channels`、`approval`、`review`。
3. `contentHash = sha256(JSON.stringify(baseBundle))`；再加 `generator: 'studio-local-preview-engine'`，连同末尾换行写入 `exports/<exportId>.json`。
4. `ExportRecord` 记录文件字节数与文件 SHA-256；同一项目再次从 approved 状态导出则 version 递增（正常情况下导出后状态变为 exported，需重新修改/确认后才能再次导出）。
5. 项目置 `exported`、写入 `exportId`、刷新 run、记 activity。

`readExport(exportId)` 找不到记录抛 `NOT_FOUND`；文件名经 `safeFilePart`（`basename` 一致且不含 `..`）检查，否则抛「导出文件名不安全。」。HTTP 下载响应使用记录里的文件名。

## 3. 生成与审稿

### 确定性生成

`buildContent({ title, brief, angle, channelIds, channels, now, makeId })`：

- 同一输入、同一时钟与 ID 工厂得到相同文本（ID 与时间戳会变）。
- 标题 trim 后为空回退「未命名选题」；brief 为空回退围绕选题的固定句；thesis 取 angle 的首句，空则取 brief 首句，再空则固定句。
- 母稿：背景开场（取简报首句，避免与 thesis 重复）+ 三个拆解问题 + 一次收束判断 + 行动结尾，不再附写作指导；来源卡最多包含简报中的 3 个 URL，并始终追加一张「项目简报」卡。
- 渠道分支：
  - 小红书：限长标题（默认 20）、图文结构、标签 `#内容创作 #AI工作流 #效率工具`；
  - X：限长标题（默认 80）、正文 clamp（默认 280）、标签 `#CreatorEconomy #Workflow`；
  - B 站：标题前缀 `【深度拆解】`（默认 80）、长正文、无标签；
  - 其它渠道 id：通用简报式结构。
- 若传入渠道定义，则按 `minBody` 循环补「补充说明：<brief>」（最多 20 次）直至达到最小长度或次数上限，再按 `maxBody` 裁剪；标签按 `minHashtags` 补 `#话题N`。如果 `maxTitle` 为 0 等极端规则导致无法满足审稿，会由审稿产生硬问题并进入 `needs_changes`。
- `channels` 中找不到时使用各渠道的默认限制（xhs 20/60/1000/3、x 80/60/280/1、bili 60/120/5000/0）。

### 自动审稿（`evaluateProject`）

审稿只读项目，不修改内容；输出 `{ issues, reviewedAt, summary, score }`。

硬问题（`level: 'error'`）的 code：

| code | 触发 |
| --- | --- |
| `missing_channels` | `project.channelIds` 为空 |
| `missing_thesis` | 母稿 thesis trim 后为空 |
| `empty_master` | 母稿 body trim 后为空 |
| `unknown_channel` | 所选渠道 id 不在 `channels` |
| `missing_variant` | 没有该渠道的 variant |
| `missing_title` | variant 标题 trim 后为空 |
| `empty_variant` | variant 正文 trim 后为空 |
| `title_too_long` | 标题字数 > `channel.maxTitle` |
| `body_too_short` | 正文非空且字数 < `channel.minBody` |
| `body_too_long` | 正文 > `channel.maxBody` |
| `hashtag_too_few` | 话题标签数 < `channel.minHashtags` |

提醒（`level: 'warning'`）：

- `absolute_claim`：标题或正文命中 `/全网第一|绝对有效|100%|保证有效|最有效/`；
- `no_sources`：母稿 `sources` 为空。

字数使用 `Array.from(text).length`（按 Unicode code point），所以 emoji 等按一个字符计。

`score = max(0, 100 - 25 * errors - 5 * warnings)`；`summary` 按「有硬问题（可带提醒）/ 无硬问题有提醒 / 全部通过」生成。

只有 `errors === 0` 才允许确认。

### 生命周期与失效

- `project.generate`：覆盖母稿 / 渠道稿 / review，清 `approval`、删 `exportId`，创建新 run 并设为 `project.runId`。通常有效草稿会进入 `in_review`；审稿有硬问题时为 `needs_changes`。每次生成都会新建 run（不是只更新旧的）。
- `project.updateMaster` / `project.updateVariant`：非 `idea` 项目会 `revalidate` —— 重新审稿、按错误置 `in_review` / `needs_changes`、清空 approval、删除 exportId、更新时间并刷新 run。`idea` 项目的母稿编辑只记录字段与 activity，不生成内容。
- `project.review`：禁止直接审稿 `idea`；重新评估；有硬问题 → `needs_changes` 并清除 approval/exportId；之前为 `needs_changes` 且已修复 → `in_review` 并清 approval；`approved` / `exported` 且无错误时保持原状态（仅更新 review 与时间）。已有审批若仍处于 approved/exported 状态且通过 review，不会被清除。
- `project.requestChanges`：只允许 `in_review` → `needs_changes`，清 approval/exportId，改时间、刷新 run。
- `project.approve`：只允许 `in_review`；随后 `countErrors(review) > 0` → `REVIEW_BLOCKED`；`!review` → `REVIEW_REQUIRED`；写 `{ by, at, note }`（by 空则「本地创作者」），置 `approved`，刷新 run。没有多人审批 / 会签。
- `project.export`：只允许 `approved`。

### 随机 ID 与时钟

生产环境使用 `crypto.randomUUID` 与 `Date.now`；测试可注入 `makeId` / `now`，以便断言。所有时间戳是 ISO 字符串。

## 4. 动作表（`POST /action`）

所有动作返回 `{ snapshot, result }`；下表仅列 `result` 与关键约束。`payload` 不是对象时按 `{}` 处理；字符串字段非字符串按空处理（`title` / `projectId` / `variantId` / `skillId` 等必填项会因此报 `VALIDATION_ERROR`）。

| type | payload | 约束与 result |
| --- | --- | --- |
| `project.create` | `title`（必填）, `brief?`, `angle?`, `channelIds`（必填，非空、已配置、去重） | 新建 idea，置顶项目列表；`{ projectId }` |
| `project.generate` | `projectId`, `channelIds?` | 覆盖生成；写入新 run；`{ projectId, runId }` |
| `project.review` | `projectId` | 不得为 idea；更新 review 与状态；`{ projectId }` |
| `project.updateMaster` | `projectId`, `title?`, `brief?`, `angle?`, `thesis?`, `body?` | `title` 出现时不能为空（截断 120）；非 idea 触发 revalidate；`{ projectId }` |
| `project.updateVariant` | `projectId`, `variantId`, `title?`, `body?`, `hashtags?` | 标签去空并补 `#`；触发 revalidate；`{ projectId, variantId }` |
| `project.requestChanges` | `projectId` | 仅 in_review；`{ projectId }` |
| `project.approve` | `projectId`, `by?`, `note?` | 仅 in_review 且 0 硬问题；`{ projectId }` |
| `project.export` | `projectId` | 仅 approved；`{ projectId, exportId }` |
| `skill.saveDraft` | `skillId`, `content`（必填非空） | 只改 draft 与更新时间；`{ skillId }` |
| `skill.publish` | `skillId`, `note?` | draft 非空且与 stable 不同；新版本号 = 当前最大版本 + 1；更新 stableVersion / stableHistory / draft；note 默认「发布新版本」；`{ skillId, version }` |
| `skill.rollback` | `skillId` | 要求 stableHistory 至少 2 项；弹出最后一项并回到新的末项；版本记录缺失 → `CORRUPT_STATE`；`{ skillId, version }` |
| `skill.debug` | `skillId`, `sample?`, `content?` | 只读；默认 sample「在这里粘贴一段样例输入。」；`content` 为非空字符串时按其统计当前编辑内容（无需先保存），否则读取已保存 `draft`。返回 `{ skillId, mode: 'local_preview', stableVersion, draftChanged, sampleCharacters, previewCharacters, trace[4], output }`；trace 的「内容统计」只给出字符数与以「-」开头的列表项数量，不判断可读性或质量；不写状态、不建项目、不导出 |
| `role.save` | `id?`, `name?`, `tagline?`, `description?`, `instructions?`, `skillIds?`, `tools?`, `color?`, `initials?` | 有 id 必须存在；无 id 新建；skillIds 必须已存在且去重；tools 去重去空；颜色空时保留旧值 / 新岗位用调色板；首字母优先 payload，其次名称首字；revision + 1；`{ roleId }` |

校验失败都为 `StudioError` 或 `HttpError`，不会改变状态。未知动作返回 `UNKNOWN_ACTION`（400）。

## 5. HTTP 层

`src/host/server.ts` 的 `createStudioHandler(engine)`：

| 路径 | 方法 | 行为 |
| --- | --- | --- |
| `/creator-studio/api/snapshot` | GET | `sendJson(200, snapshot)`；`Cache-Control: no-store` |
| `/creator-studio/api/action` | POST | 读取 JSON（最多 1 MiB，按字节累计）、要求对象、`type` 为非空字符串；`payload` 为非数组对象，否则 `{}`；调 `engine.dispatch` |
| `/creator-studio/api/export/:id` | GET | `decodeURIComponent(id)` → `readExport` → 附件下载，`Content-Type: application/json; charset=utf-8`，文件名用记录的 `<exportId>.json` |
| 其他 | 任意 | 404 `NOT_FOUND` |

- 同时接受带前缀的完整路径与仅后缀（`/snapshot` 等），兼容路由实现传入不同形态的 `req.url`；实际注册的是带前缀的前缀路由。
- 错误映射：`HttpError` / `StudioError` 的 code → `NOT_FOUND` 404；`INVALID_STATE` / `REVIEW_BLOCKED` / `REVIEW_REQUIRED` 409；`CORRUPT_STATE` / `IO_ERROR` 500；`PAYLOAD_TOO_LARGE` 413；其余 `StudioError` 400。`StudioError` 的 500 仍返回其具体消息；非 `StudioError` 的 500 对外只返回「工作台内部错误，请稍后重试。」并 `console.error` 原始错误。未知异常 → 500 `INTERNAL_ERROR`。
- 方法不允许时 405，并带 `Allow` 头（GET/POST 按路径）。
- `decodeURIComponent` 对非法转义会抛 `URIError`，被外层 catch 归为 500；正常导出 ID 由引擎生成，不依赖用户输入转义。
- 响应带 `X-Content-Type-Options: nosniff`；JSON 写入 `Content-Length`。没有 CORS 头：客户端与 DSH 页面同源。
- `createStudioRoute(engine, path = '/creator-studio/api')` 返回 `{ kind: 'prefix', path, auth: 'required', handler }`。`auth` 由 DSH 的 webServer 处理。

## 6. 客户端结构

- `factory.tsx`：`NAV_ITEMS`（总览、内容、创作流、岗位、Skill、模型与渠道）；`App` 状态包括 snapshot / loading / loadError / busy / toast / view / projectId / newProjectOpen；`runAction(type,payload?,success?)` 是唯一写入口，带 `busyRef` 防重入，成功后替换 snapshot 并按需 toast，失败捕获并显示错误 toast、返回 null；`refresh` 类似，成功后显示「已刷新本地工作区。」；`notify` 与 3.6 秒自动消失的 toast。
- `pages-content.tsx`：总览、内容库、`ProjectDetailPage`，以及新建 / 编辑母稿 / 编辑渠道稿 / 确认四个弹窗。详情页把 `master`、各渠道 `variants`、`review`、`approval`、导出记录映射为卡片；`activeChannelId` 在项目渠道列表变化时自动校正；技术/错误状态在前端复用文案。
- `pages-studio.tsx`：`FlowsPage`、`RolesPage` + `RoleEditorModal`、`SkillsPage` + `SkillDebugModal`、`CapabilitiesPage`。`SkillsPage` 选中项、草稿文本与 debug 打开状态为组件本地 state；保存 / 发布 / 回滚基于 `runAction` 返回的 snapshot 刷新。`diffSummary` 是 LCS 的简化实现，超过 200,000 组合时退化为行数差近似（只用于显示差异计数，不参与保存）。
- `core.tsx`：`Icon`（本地 SVG path 表，无外部图标包）、`Badge` / `StatusBadge` / `RoleAvatar` / `ChannelChip` / `ScoreRing` / `PageHeading` / `Field` / `Modal` / `ProjectMiniRow` / `ProjectRowBig` / `channelFor` / `stableContentOf` / `isSkillDraftChanged`。
- `format.ts`：状态文案、`relativeTime`、`issueBadge`、`stageIndex` 等纯函数。
- 所有 UI 可见文本为简体中文；没有接入 Client locale 动态切换（插件元数据有中英双语）。这属于已知限制。
- 设计系统：根目录 `DESIGN.md` 是唯一视觉 / 交互规范，`docs/UI-ACCEPTANCE.md` 是真实窗口截图与逐页判定证据；`test/design-contract.test.ts` 核对 DESIGN.md token 与 `styles.ts` 的一致性、截图门禁引用和已提交截图的有效性。颜色 / 阴影 token 集中定义在 `styles.ts` 的 `.cs-shell` 顶部，页面与组件只消费 `var(--cs-*)` 和共享 `.cs-*` 类；全局 token 修改必须重截所有受影响页面，流程见 DESIGN.md 第 10 节。

### 可访问性与交互

- `Modal`：`role="dialog"`、`aria-modal="true"`、`aria-labelledby` 指向标题；打开后聚焦 dialog，Tab / Shift+Tab 在可聚焦元素间循环，Escape 关闭，点击遮罩关闭（点击内容不关闭），卸载时把焦点还给打开前的元素。没有单独的背景滚动锁。
- `aria-label` 覆盖侧栏、刷新、返回、表单字段、渠道选择、确认备注、搜索、预览样例等；自定义 tab 有 `role="tablist"` / `role="tab"` / `aria-selected`。
- 响应式断点：1120px / 860px / 620px；尊重 `prefers-reduced-motion`（关闭动画与过渡）。
- 设计 token：`--dsw-alias-bg-base|bg-layer-1|bg-layer-2|bg-overlay|border-l1|border-l2|brand-primary|label-primary|label-secondary|state-error-primary|state-idle-primary|state-success-primary|state-warn-primary|specific-sidebar-fill` 等，带 fallback 色。

## 7. 明确不在本实现中的内容

- 真实 LLM 生成、DSH 会话 / 工具 / Agent Preset 编译、真实 Skill 调试或评分。
- 图片 / 视频模型调用、上传与媒体存储；模型槽的连接状态只是 seed 数据。
- 社交平台发布、OAuth、定时任务、平台指标回流。
- 多用户、权限、并发文件锁、审计日志、审批工作流、成本账本。
- 内容版本历史 / 撤销、导出包删除 / 批量操作、渠道规则 UI 编辑、Skill 新建 / 删除 / 导入、岗位删除、主题 / 语言切换。
- 外部数据库或迁移；只有本地 JSON 文件。

这些限制同时写在 README 与插件元数据 `meta.description` 中；如果后续增加能力，必须同步更新这里和测试。

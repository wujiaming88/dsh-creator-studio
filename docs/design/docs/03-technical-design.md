# 03 · 技术设计

> 目标环境：DeepSeek Harness **0.3.0-rc.2**，macOS Desktop，本机 profile `desktop`
>
> 工作代号：`dsh-creator-studio`（正式包名可在实现前再定，避免与社区的「自媒体工作台」`dsh-media-desk` 混淆）

## 1. 约束与设计取向

| 约束 | 设计结果 |
|---|---|
| DSH 需原生承载 UI、会话、模型、调度与持久化 | 做一个 DSH bundle；页面进 `main` / `sidebar.panellist`；Agent 步骤走 DSH Session；定时走 DSH Schedule |
| DSH 当前是 0.3 preview，API 可能变化 | 隔离 `dsh-adapter` 层；先做技术 Spike；把用到的接口列入兼容性测试 |
| 岗位需要不同 Skill；Skill 决定「怎么做」而非权限 | 岗位 revision + 运行开始解析的 Skill 集编译为受控 Agent Preset；Skill 文件系统只暴露该组合的版本化 Skill 目录，另以工具边界限制读取 |
| 不接平台 API，只交平台化素材 | 渠道包是数据/模板/规则/导出布局；没有发布客户端 |
| 运行要可靠、可追溯、可恢复 | 工作台自己持有一个薄的持久化 `RunCoordinator`，不依赖聊天上下文记忆流程状态 |
| 内容不能被插件锁死 | 正文与素材是工作目录中的不可变文件 revision；运行事件在运行目录的追加日志；DSH 存储只做可重建索引 |
| 模型供应商、模态与模型会经常更换 | 统一「能力槽位 → 模型档案版本 → 供应商适配器」；文本走 DSH `llm`，语音优先复用 DSH `textToSpeech`/`speechToText`，图片/视频/3D 等走可插拔适配器；工作台托管的默认/步骤覆盖与运行开始快照分离，DSH 托管的选择按实际调用记录 |
| Skill 会经常修改 | 草稿可改、发布生成不可变 revision、stable 指针可回滚；岗位默认跟随 stable，在运行开始时解析并快照，不必逐次改岗位或流程 |

**核心分层**：

![系统分层图](../diagrams/architecture.svg)

```text
┌──────────────────────────── DSH Web UI ───────────────────────────────┐
│ 自媒体工作台页面（main 插槽）                                           │
│ 概览 · 内容工作区 · 流程编辑/运行 · 素材库 · 岗位/Skill/模型/渠道/账号       │
└──────────────────────────────┬────────────────────────────────────────┘
                               │ 同源 fetch；/creator-studio，DSH 鉴权
┌──────────────────────────────▼────────────────────────────────────────┐
│                Creator Studio Host Service（薄控制面）                   │
│  ContentService · RoleProfileRegistry · SkillLibrary · ChannelRegistry          │
│  ModelRegistry · CapabilityRouter · RunCoordinator · Review · Exporter  │
└───────┬────────────────────┬─────────────────────┬────────────────────┘
        │                    │                     │
   DSH 适配层            文件与资源索引          能力适配层
  (Preset/Session/      (<studioRoot>/…          ┌ DSH llm → Agent Session
   Schedule/Storage)     普通文件 + manifest)    ├ DSH TTS / ASR 原生注册表
                                                  ├ 图片 / 视频 / 3D 适配器
                                                  ├ 确定性卡图/封面渲染
                                                  └ 导出包（文件夹 + zip）
```

**不做的事**：

- 文字与 Agent 的 LLM 不绕过 DSH `llm` / Session 模型路由；TTS/ASR 优先复用 DSH `textToSpeech` / `speechToText`。工作台只自管 DSH 尚未覆盖的图片、视频、3D 等生成适配器及统一预算记录。
- 不做通用模型网关或模型托管平台；只管理内容生产实际需要的模型能力、档案、价格和用量。
- 不让浏览器直连媒体供应商；所有凭据留在 Host 的 DSH credentials 中。
- 不把图片、视频、正文主数据作为 base64 放进状态数据库。
- 不把「提示词步骤」当成确定执行：每个需要校验的输出都有 schema 和落盘产物。

---

## 2. 包与代码边界

建议一个主 bundle + 可选的声明式渠道包：

```text
dsh-creator-studio/
├─ package.json                  # dsh.bundle.patch + dsh.client
├─ cordis.patch.yml              # 主 Host 服务、工具、客户端模块
├─ src/host/
│  ├─ index.ts                   # 服务装配、路由、preset 生命周期
│  ├─ domains/{content,review,flow,runs,models,...}.ts
│  ├─ flows/{compiler,graph,runner,steps}.ts
│  ├─ roles/{compiler,skill-materializer,presets}.ts
│  ├─ channels/{registry,pack-schema,checks,export}.ts
│  ├─ models/{registry,capability-router,profiles,jobs}.ts
│  ├─ providers/{images,video,three-d,render,speech-on-dsh}.ts
│  ├─ routes.ts                  # /creator-studio 认证路由
│  └─ dsh-adapter.ts             # 所有依赖 DSH 预览接口的封装
├─ src/client/                   # 编译为 DSH 可加载的 client 模块
├─ starter/
│  ├─ roles/  skills/  flows/  channel-packs/
├─ locales/{zh,en}.json
└─ docs/DETAIL.md  icon.svg
```

**为什么只有主插件**：一开始就拆多个 Host 插件会让服务发现、安装与数据迁移更复杂。渠道包先以「工作目录里的声明式包」交付；高级第三方渠道（需要自定义渲染器或工具）再允许作为一个 DSH bundle 注入到主服务的 ChannelRegistry。

**可选适配器**：`@dickpy/dsh-imagegen`、TongFlow、Postiz 等只通过能力接口或手动操作集成，不在 `package.json` 里变成硬依赖。

---

## 3. 与 DSH 的具体集成

### 3.1 UI 注册

- 侧栏注册 `sidebar.panellist` 条目，名称「自媒体工作台」，图标用自有 SVG；主区域注册 `main` 的 keyed 页面。
- 页面用 React（通过模块加载器从宿主取得 React），注册在插件自己的模块中；只依赖 `ctx.slots`、`ctx.locale` 等公共 Client 服务。
- 样式只使用 `--dsw-alias-*` 主题 token，跟随浅色/深色；不 `require` DSH Client 内部 primitives 包。
- 页面直接路由式 tab 状态存在插件自己的 store/URL 参数中，不依赖不存在的私有导航 API。
- 进度优先短轮询（1–2 秒）；需要实时 UI 时使用 Host 的普通 SSE 路由，事件从运行状态派生。若 Spike 证明桌面端同源 fetch/cookie 无问题，再启用 SSE；否则轮询足够支撑 M2。
- 大文件预览走认证的资产路由，带 `Range`（视频）与缓存头；不在 JSON 里塞二进制。

### 3.2 Host 路由与鉴权

参考已验证的第三方做法（`dsh-media-desk` 2.9.0 在 DSH 0.3.x 上使用）：

```ts
ctx.webServer.register({
  kind: 'prefix',
  path: '/creator-studio',
  auth: 'required',
  handler: async (req, res, peer) => {
    // 1. 校验 peer + 请求来源/方法/Content-Type
    // 2. 只接受白名单操作；所有路径相对 studioRoot
    // 3. 返回 JSON；流式用 SSE
  },
});
```

- 所有读取和写入都经过 DSH Connection 的认证准入；不提供匿名入口。
- 对写操作校验 `Origin`/`Sec-Fetch-Site`（Web 场景）或明确的客户端来源；如桌面端来源不同，在 Spike 里确认后白名单。
- 请求体限长（例如普通 JSON ≤ 1 MiB、导入文档另走专用上传）；拒绝任意文件路径，只从服务器端理解决算 ID → 路径。
- 为前台操作定义少量稳定命令，如 `content.saveMaster`、`flow.publish`、`flow.start`、`review.decide`、`asset.import`；也可走 CLI/工具，但必须调用同一个服务方法（避免 UI 和 Agent 两条业务逻辑）。

### 3.3 岗位 → Agent Preset → DSH Session

这是方案的核心机制，也是 Spike 第一优先。目标要写准确：**Skill 目录隔离 + 能力层的读边界**——模型只能发现和加载分配给该岗位的 Skill，也没有通用文件读取/shell 去读取其它 Skill 文件。DSH 的普通文件沙箱只限制写，不限制读；这里不是 OS 级保密。

**RoleProfileRevision + 已解析 Skill 集的编译产物**

每个发布的岗位版本都有一个不可变 revision。岗位的 Skill 绑定分两种：`follow_stable`（默认，跟随 Skill 的 stable 指针）和 `pinned`（固定到某 Skill revision）。**运行开始时先解析**：把每条绑定解析成具体的 Skill revision 集，按 `(roleProfileRevisionId, 解析后 Skill 集 hash)` 生成或复用编译产物。一个编译产物包含：

1. **角色提示**：职责、边界、输出要求、升级规则；
2. **Skill 根目录**：本次解析出的 Skill revision 的物化副本（按内容 hash 命名，只读快照目录）；
3. **工具子集**：由岗位的角色决定。普通写手/审稿岗位没有任何通用文件读取或 shell，只拿到本步任务/产物工具与只读素材；视觉/视频岗位通过工作台媒体工具产出资产；调研岗位可启用网页工具。Skill 正文不能扩大这份工具清单；
4. **LLM 路由偏好**：文字会话用的 DSH provider/model 与思考强度（经 DSH 模型路由；实际的选择记入会话/运行事件）。媒体生成模型不写在这里，由流程步骤的「能力槽位」解析，见第 8 节；
5. **元数据**：岗位 id、revision、Skill 集 hash、预设 id，供运行与会话标题引用。

**Preset 组成的推荐做法**

```text
编译产物 csb-<role-slug>-r<n>-<skillsetHash>
├─ dsh-persona                          角色与职责边界（来自 RoleProfileRevision）
├─ dsh-skill-filesystem
│    includeDefaultRoots: false
│    customSkillDirs: [<compiled>/<role>/r<n>/<skillsetHash>/skills]
├─ dsh-tool-skill                      只发布上面的 Skill 目录
├─ creator-studio/role-tools            本步任务 / 受控产物 / 媒体工具（按角色启用）
├─ dsh-tool-web                        仅调研岗位可启用（来源按不可信数据处理）
└─ compaction 等基础组                  必要的上下文压缩
```

**不放入普通内容岗位的 Preset**：通用 `dsh-tool-fs`（列目录、读任意路径）和 shell。把它们交给写手岗位会让「只加载自己 Skill」变成提示词自律，而不是能力边界。若将来有岗位确实需要读任意外部文件，先做单独的读沙箱/受控路径方案，再经过 Spike 负例验证。

**动态注册与版本**

- **发布与跟随**：Skill 修改保存为草稿；发布 stable 只是移动 `SkillChannel.stable` 指针。下一次运行开始解析时得到新的 `skillsetHash`，自动注册并使用新编译产物；不需要发布新的岗位 revision 或流程版本。若岗位的绑定是 `pinned`，则仍用旧版，直到显式发布岗位新 revision。新运行的解析结果会写进运行快照；旧运行保留旧的 preset/快照。
- 启动时/首次需要时为当前与历史被引用的编译产物调用 `agentPresets.register({ id, name, description, plugins })`（接口已存在，名称/id 用合法的小写 slug+摘要/版本号）。若该组合已注册则复用。
- 流程与内容引用具体的 preset id；一个岗位或某一 Skill 改了不会改写其它岗位、旧 revision 或旧运行。
- **重启保留**：DSH 的 preset registry 只在进程存活期间保留旧 revision，不会在重启后自动重建它们。因此 Host 启动时必须先重新注册仍被未归档会话/运行引用的旧编译产物，**再恢复会话**；S1 要覆盖此用例。归档并确认无引用后才释放；UI 显示「清理旧岗位/Skill 组合会影响哪些历史会话」，不做静默删除。
- **成本风险**：DSH 的 Preset 定义会 eager 激活其子插件。岗位版本、Skill 版本与解析组合多时，启动和缓存成本可能增长。Spike 要测 6 个岗位 × 每个岗位若干版本 × 若干 stable 解析组合的实际启动时间与内存，并验证缓存命中/释放。如果明显过重，改用备选方案：一个通用 Creator Preset + `role-runtime` 在 `agent/created` 时按该会话的 RoleProfileRevision 与解析后 Skill 集注册按 Agent 作用域的 Skill provider 与工具；它同样必须满足 S2 的工具负例，不能用「提示词要求模型别看别的 Skill」代替。

**会话与运行**

- 每个步骤尝试**独占一个新会话**：用 `ctx.sessionController.create({ cwd: <步骤工作目录>, agentPreset })` 创建，`prompt()` 发送结构化任务，`wait()` 后判断终态。不在步骤之间、也不在并行渠道之间复用会话；重试也开新会话。这样不会让取消后可能残留的待处理输入跑到下一次运行，也不会串渠道上下文。
- **成功条件**：会话处于 `idle` **且** Host 已读到通过 JSON Schema 校验的产物。`wait()` 的 `input-required` 在 M2 默认不允许（任务提示明确要求不要反问，把不确定项写进产物的 `openQuestions`）；如果启用问答，它只能变成显式的 `blocked_question` 等人工回答，不能算成功。`timeout` 或 `cancelled` 记为 `interrupted`；无产物记为 `failed`；未自动重试。
- Agent 步骤必须有**机器可检验的输出**：要求岗位调用 `studio_write_artifact`（带 schema 名称与目标）写一个 JSON 产物。**不解析聊天文本当数据源**；该工具只允许写本步尝试的受控路径，不接受任意文件路径。
- 会话的日志是执行证据：运行详情能跳转到 DSH 中对应的 Session。不要把完整 session 转录复制到工作台数据库。
- `ask_user_question` 这类需要人工回答的对话路径和「人工闸门」是两回事：运行中的人工闸门是工作台自己的持久状态，不依赖某个模型会话恰好还在等待。
- 每次运行开始时把相关的品牌规则、账号档案、项目事实摘要、选中的 Skill 指令以 DSH 记录的方式（角色/上下文注入）交给 Agent；不要把动态记忆写死进系统提示。**哪些内容被注入**必须可在运行详情中查看。

### 3.4 定时触发

- 对流程的定时设置创建 DSH Schedule 任务（cron / weekly / rrule，时区显式保存）。
- **不过度依赖调度会话是否执行。** DSH Schedule 只负责投递，投递至少一次，没有失败重试；回执存入不等于目标会话的模型执行了工具。因此由 Host 的 `TriggerWatcher` 读取 `schedule.history`/`lastDelivery` 回执（安装版服务暴露 `history({ id, limit, before? })`），以 `(taskId, scheduledAt 或 messageId)` 生成计划窗口 key，**直接调用 RunCoordinator 启动运行**。目标会话仍会收到一条中性的「调度回执，无需操作」提示，但流程启动不依赖它；即使模型没调任何工具，触发也成立。
- **投递目标与成本**：DSH Schedule 必须有目标会话。工作台固定创建专用 TriggerSink：Schedule 目标用 `new`（每次投递新会话，避免历史累积），加载本插件内置的 `creator-studio/trigger-sink` preset（极短系统提示、无工具、无记忆、低预算模型），提示语只是「调度回执，无需操作」。这些 session 记为调度链接的 sink，不出现在可选岗位会话列表里并自动归档，不能挪作日常会话。这轮模型回复的 token/费用仍真实发生：记入对应运行/触发成本与诊断（即使启动不依赖它）。若无法注册/解析 sink preset 或创建目标，则不启用该定时并告警。不要把你自己的日常会话当目标。
- 本地保存 `TriggerLink { flowVersionId, scheduleId, occurrenceKey, lastSeenReceipt }` 映射。`RunCoordinator` 对「flow + 计划窗口」幂等：同一窗口已有非取消运行则跳过并记事件；回执重复、重启重扫都不会重复生成。
- **生命周期**：发布流程新版本时显式创建或更新关联的 Schedule；停用/归档/删除流程时停用或删除关联任务，并停止产生新的 sink 会话（归档旧 sink，不删历史）；插件启动时扫描本地映射与现有 Schedule 的孤儿关系，对缺失流程的任务停用并告警。首次启用定时前展示 DSH Schedule 的语义：Host 离线不运行，重启后只补最近一次错过的语义，不追补全部历史窗口。
- 不使用额外自建 cron 并把 DSH Schedule 当摆设；不依赖宿主提供不存在的事件回调。轮询还是事件通知在 S4 选定。

### 3.5 存储职责

| 数据 | 位置 | 说明 |
|---|---|---|
| 项目、母稿/渠道变体 revision 正文、图片、视频、导出包 | `<studioRoot>/projects/...` 等普通文件 | 真源；版本不可变文件 + 原子替换的 current 指针；可被外部编辑器读取；导出包有 hash manifest |
| 岗位 / Skill / 渠道包 / Flow 定义 | `<studioRoot>/definitions/...` + 可重建索引 | 文本文件可版本管理/导出；工作台写入采用原子替换 |
| 运行、步骤状态、闸门、审核、费用、提交事件 | `<studioRoot>/runs/<id>/events.ndjson` 追加事件（原子快照可由它重建） | **运行的唯一真源**；包括 occurrenceKey 与幂等提交结果；可离线审计/重放 |
| UI 查询、搜索、引用关系 | DSH `storageDomain` 的可重建索引/投影 | 只是索引。冲突时以内容文件和运行事件日志为准，可删除重建 |
| 编译后的 Skill 根目录与 Preset 临时文件 | `<studioRoot>/compiled/...` | 可由岗位 revision + 解析后 Skill 集重新生成；按引用清理 |
| 凭据 | DSH `credentials` | 从不写入 studioRoot、manifest 或日志 |

**一致性策略**

- DSH `storageDomain` 无跨表事务，因此不承担运行状态的真源。`RunCoordinator` 对每个 run 单写者推进：每次转换先追加带 `seq` 的事件（带预期前一状态，便于检测并发），成功落盘后才更新查询索引。同一 run 全进程只允许一个 runner；崩溃恢复时从 `events.ndjson` 重放并检查不连续/并发写入。
- 文件用「写临时文件 → fsync → 原子 rename」；导出先写到临时目录，成功后再改名。版本文件写入成功后再原子替换 `current` 指针。
- 运行事件是追加式记录；列表状态由事件/投影派生，崩溃后可重放。**重启时 `running` 的步骤标为 `interrupted`，不自动重跑会花费模型/生图费用的步骤**；纯确定性步骤可以安全重试。
- 索引可从文件和运行事件重建（`reindex`）；删除 storageDomain 后，内容项目、审批、费用和运行状态仍可从 `projects/` 与 `runs/` 恢复。
- 不把同样的状态分别写入 DB 和 manifest 作为两个真源。`manifest.json` 是导出的内容证明或事件投影；不是写审批的第二份权威记录。

---

## 4. 领域数据模型（逻辑模型）

下面给实现用的核心实体；实际表名/字段在实现时按 DSH `defineDomain` 的 schema 工具落定。所有 ID 用不可变 ULID/UUID；所有 revision 数字递增；时间用 UTC ISO 字符串，展示用用户时区。

**修订原则**：会改变内容、来源状态或生产行为的对象都保存为不可变 revision；外层只留稳定 id 和「当前 revision」指针。改一句话不是改旧对象，而是追加 revision；旧 revision 永远可读，审批/审稿/导出引用 revisionId + hash。包括母稿、事实、渠道变体、品牌、账号、记忆、岗位、Skill 发布版本、模型档案、渠道包、流程。

**例外只限草稿**：Skill 和岗位的编辑草稿可以原地保存，但运行只读已发布/已解析的不可变版本。草稿发布才产生 revision 或移动 stable 指针。

### 4.1 定义与人员

| 实体 | 关键字段 |
|---|---|
| `BrandKit` / `BrandKitRevision` | 稳定 id 与当前 revision；revision 含 name, voice, hardRules[], disclosure, logoAssets[], palette, fonts, links |
| `AccountProfile` / `AccountRevision` | 稳定 id；revision 含 platform, handle(label), displayName, positioning, audience, language, defaultChannelPackRef, styleOverrides, bannedPhrases[]；enabled 在稳定对象上 |
| `ChannelPackRef` | packId, version, format, contentHash |
| `ChannelPack` | id, version, name, description, lastReviewedAt, formats[], source |
| `ChannelFormat` | id, label, fieldSchema, styleGuideFile, templateFiles[], deterministicChecks[], rubricFile, exportLayout, requiredCapabilities[]（如 image.generate + 3:4 + image.reference） |
| `Skill` / `SkillRevision` | 稳定 skill id；草稿 draft 可原地编辑（不被运行读取）；revision 含 name/description/body/resourcesHash/notes/tests/source/createdAt，发布后不可变 |
| `SkillChannel` | skillId, stableRevisionId, updatedAt；发布/回滚只移动这个 stable 指针 |
| `SkillBinding` | skillId, mode: follow_stable \| pinned, pinnedRevisionId?；放在 RoleProfileRevision 里 |
| `RoleProfile` | id, name, avatar, role, baseInstructions, boundaries, skillBindings[], memoryRefs, toolGrants, llmPolicy, capabilityGrants, handoffs, status |
| `RoleProfileRevision` | roleProfileId, revision, 以上快照, createdAt, notes；解析后的 presetId 属于某次「RoleProfileRevision + Skill集」编译产物，不在 RoleProfileRevision 上固定 |
| `Memory` / `MemoryVersion` | 稳定 id 与 scope(global/brand/account/roleProfile/project), scopeId；version 含 kind(preference/rule/insight), text, sourceRef, status, expiresAt |

### 4.2 内容与素材

| 实体 | 关键字段 |
|---|---|
| `ContentProject` | id, title, objective, audience, accountIds[], status, tags[], currentMasterRevisionId, seriesId?, createdAt, archivedAt? |
| `SourceDoc` | id, projectId, kind(url/file/text), uri, title, contentHash, fetchedAt, immutable snapshot/excerpt, license, status；被引用时记录版本或 hash |
| `Claim` / `ClaimVersion` | 稳定 claim id；version 含 text, status(verified/unverified/disputed), evidenceRefs[], riskNote, supersedesVersion?。旧母稿引用旧 ClaimVersion |
| `MasterContent` / `MasterRevision` | 稳定 master id + current revision；revision 含 projectId, thesis, outline, sections[], claimVersionRefs[], cta, disclosure, visualDirection, brandRevisionRefs[], createdBy, parentRevision? |
| `ChannelVariant` | 稳定 id, projectId, channelPackRef, accountId, formatId, currentRevisionId, workflowStatus, pinned?, staleReason?（只做当前指针/流程状态，不改写 revision 内容） |
| `ChannelVariantRevision` | revisionId, variantId, revision, masterRevisionId, channelPackRef, accountRevisionId, contentJson（含每个文本块到 `ClaimVersion` 的 `claimRefs`）, contentHash, assetRefs[], validationSummary, generatedByRunId?, createdAt |
| `Asset` | id, kind(image/video/audio/document/template/3d/export), filePath, sha256, mime, bytes, dimensions, duration, origin(upload/generated/rendered), scope(production/debug), ownerKind?/ownerId?（生成的归属：FlowRun/DebugRun）, generationJobId?, prompt?, seed?, sourceRefs[], rights, tags[], createdAt, archivedAt? |
| `ExportBundle` | id, variantId, variantRevisionId, variantContentHash, path, manifestHash, createdAt, createdBy |
| `ReviewSnapshot` | id, source(kind: pasted/variant), textSnapshot 或 targetRevisionId, contentHash, channelPackRef, accountRevisionId?, createdAt；审稿台用的不可变输入，不是渠道变体 |

### 4.3 流程与运行

| 实体 | 关键字段 |
|---|---|
| `Flow` | id, name, description, tags[], status, currentVersionId, createdBy |
| `FlowVersion` | id, flowId, version, definition（不可变 stages 快照）, inputSchema, defaultAccountIds[], budget, publishedAt；定时配置由 TriggerLink 关联 |
| `FlowRun` | id, flowVersionId, projectId?, status, trigger(manual/schedule/tool), idempotencyKey, snapshot（岗位 revisions、解析后 Skill revisions、工作台槽位解析出的主档案 + 有序 fallback 的 profile/connection revision 计划、渠道包版本、输入 hash、预算）, startedAt, endedAt, totalUsage |
| `StepRun` | id, runId, nodeId, branchKey?, status, attempt, inputRefs, outputRefs, sessionId?, presetId?, resolvedModelPlan（workbench 槽位的主/fallback 档案 revision 序列）?, error?, usage, startedAt, endedAt |
| `TriggerLink` | flowVersionId, scheduleId, occurrence policy; lastSeenReceipt, active；与 DSH Schedule 一对一 |
| `Approval` | id, targetRevisionId, targetHash, targetType(master/variantRevision/export), gateStepRunId, decision, decidedBy, decidedAt, note |
| `ReviewIssue` | id, targetRevisionId, targetHash, level(error/warning/info), field?, source(rule/roleProfile/human), code, message, suggestion?, evidence?, resolvedBy? |
| `RunEvent` | runId, seq, time, type, nodeId?, payload（不含密钥） |
| `DebugRun` | id, kind(skill_debug), skillId, testedSkillContentSnapshotRef（草稿或指定 revision 的完整副本，含引用资源与 hash）, roleProfileRevisionId, testOnlySkillOverrides[]?, inputSnapshotRef/inputHash, debugToolSetHash, workbenchModelPlanRef?（仅工作台托管槽位）, resolvedSkillSetHash, sourceRunId/sourceStepRunId?, baseDebugRunId?, sessionId?, status, usage, costEstimate/Actual, notes, createdAt, endedAt |
| `DebugCase` | id, skillId, name, inputSnapshotRef/inputHash, roleProfileId?, sourceDebugRunId?, expectedNotes?（M3 再做断言）, createdAt |

DebugRun 复用相同的尝试/步骤/费用/取消语义与追加事件格式，但存放在 `debug-runs/<id>/events.ndjson`、工作目录在 `debug-workspaces/<id>/`，**不进入 `FlowRun`、项目内容、审批、导出、定时或已发布去重**；调试事件以 `DebugRun.id` 填入事件结构的 `runId` 字段，绝不与 FlowRun 事件流混写。每个 DebugRun 在开始时把 Skill 全文与引用资源、样例输入字节复制到 `debug-snapshots/<snapshotId>/`（manifest 保留来源 revision/草稿 hash、RoleProfileRevision、工具集、工作台模型计划与文件 hashes）；重跑只引用这份不可变快照，不读当前 draft/stable，也不依赖可清理的编译缓存。DebugRun 删除前不清理其快照；没有引用且用户显式删除调试历史时才 GC。完整会话仍由 DSH 保存；工作台只引用 `sessionId` 并以 `sessionQuery` 读轨迹，不复制第二份会话真源。调试媒体任务的 `GenerationJob` 归该 DebugRun，结果 `Asset.scope=debug`；一律不能成为正式变体的 assetRef 或导出素材，除非用户显式导入为新的正式资产并记录来源。`DebugCase` 是保存的样例输入（M2 可保存/复用），批量断言与回归套件在 M3 Skill Studio。

### 4.5 模型与能力

| 实体 | 关键字段 |
|---|---|
| `ProviderConnection` / `ProviderConnectionRevision` | 稳定连接 id/name；不可变 revision 含 adapterId, endpoint, region, adapterConfig, credentialRef（只存引用，不存密钥）；status/lastCheckedAt 在稳定对象上 |
| `ModelProfile` / `ModelProfileRevision` | 稳定 profile id/name/capability；revision 引用 `providerConnectionRevisionId`，并含 modelId, params schema 与 defaults, capability descriptor, limits/concurrency, priceRate, allowedInputs/Outputs, enabled；模型、参数或价格改变产生新 profile revision，端点/区域/适配器配置改变产生新 connection revision 并让 profile 指向它 |
| `CapabilitySlot` | id/name, capability（text.generate / image.generate / video.generate / speech.synthesize / speech.transcribe / 3d.generate）, owner: workbench \| dsh；owner=workbench 时有 defaultProfileRef 与显式有序的 fallbackProfileRefs[]；owner=dsh 时不写本地默认，以宿主 resolve 为准并缓存可清除的当前解析 |
| `GenerationJob` | id, ownerKind(flow/debug), ownerId(FlowRun id / DebugRun id), stepRunId?（flow 用）, toolCallId?（debug 用，对应当前调试会话的调用）, attempt, capability, requestedSlotOrProfile, resolvedProfileRevisionId, runtimeJobId/providerRequestId?, idempotencyKey, paramsSnapshot, inputRefs[], outputAssetIds[], status(prepared/submitting/submitted/running/succeeded/failed/cancelled/needs_check), cancelState(none/requested/confirmed/rejected/unsupported), usage, costEstimate, costActual?, error?, startedAt, endedAt |

流程步骤的 model binding（`{slot: "image.cover"}` 或显式 profile revision）属于 FlowVersion 定义；**对于工作台托管的图片/视频/3D**，运行开始时解析成具体 `ModelProfileRevision`（连同有序 fallback 的计划）写进 StepRun/Run snapshot。岗位的 `llmPolicy` 只决定文字会话的 DSH 路由，不承担图片/视频/3D 的工具模型选择。DSH 托管的文本/语音不复制 `ModelProfileRevision`，而是在每次会话/调用实际解析到的 StepRun 或运行事件中记录 provider/model/voice；它不在运行开始时冻结。

### 4.4 状态机

**ChannelVariant 当前 revision 的流程状态**（内容文本和来源不变，状态挂在可变的当前指针/工作流记录上；旧 revision 及其确认保留）

```text
queued → generating → validating → needs_review → awaiting_human → approved → exported
                                ↘ failed            ↘ changes_requested → (edited) → validating
母稿等输入 revision 变化 → stale（保留旧版与旧导出；新建 revision 或重跑后离开 stale；新版本发布/模型默认切换不自动 stale，见 §9.3）
```

**FlowRun**：`queued → running → waiting_approval → running → succeeded`；分支可产生 `failed` / `cancelled` / `partially_completed`。步骤级别保存细状态，不用一个笼统的「成功/失败」吞掉分支差异。

---

## 5. 运行引擎设计

### 5.1 M2 的阶段模型与渠道扇出

M2 不使用自由图。流程版本是一个**有序 stages 列表**；只有一个受控的 `fanout` 阶段会把其后的 stages 克隆成渠道分支。这正好覆盖「线性产线 + 一次多渠道」，也避免图条件语义含糊。JSON 示例：

```json
{
  "apiVersion": 1,
  "stages": [
    { "id": "research", "type": "agent", "roleProfile": "researcher@r3", "requiredSkills": ["source-check"], "inputs": ["brief"], "output": "FactSheet" },
    { "id": "master", "type": "agent", "roleProfile": "chief-editor@r2", "inputs": ["brief", "research"], "output": "MasterRevision" },
    { "id": "split", "type": "fanout", "inputs": ["master"], "targets": [
      { "channelRef": "xiaohongshu@1.0.0/image-note", "accountId": "acc_xhs" },
      { "channelRef": "x@1.0.0/thread", "accountId": "acc_x", "roleProfileOverrides": { "adapt": "x-writer@r1" } },
      { "channelRef": "bilibili@1.0.0/video-plan", "accountId": "acc_bili" }
    ]},
    { "id": "adapt", "type": "agent", "roleProfile": "channel-writer@r2", "inputs": ["master"], "output": "ChannelVariantRevision" },
    { "id": "visual", "type": "media", "capability": "image.generate", "modelBinding": { "slot": "image.cover" }, "inputs": ["adapt"], "output": "AssetSet" },
    { "id": "review", "type": "review", "inputs": ["adapt", "visual"] },
    { "id": "gate", "type": "human_gate", "inputs": ["review"] },
    { "id": "export", "type": "export", "inputs": ["adapt", "visual", "gate"] }
  ]
}
```

**扇出语义（必须可执行、可验收）**

- 每个 target = `(channelRef, accountId)`，统一写作 `packId@version/formatId`；`branchKey` 由 target 内容确定性派生（不是随机 id），因此重跑同一目标能找到同一分支。
- `fanout` 之后的 stages 为每个 target 克隆一份；分支有独立的输入快照、步骤状态、重试、确认和导出。target 可用 `roleProfileOverrides` 覆盖某个 stage 的岗位（版本仍锁定）；不覆盖时用 stage 的岗位。`requiredSkills` 填 Skill id，具体 revision 由该岗位的绑定策略在运行开始时解析；所需 id 必须是该岗位已绑定 Skill 的子集，发布时校验。
- `media` 的 `modelBinding` 要么引用能力槽位（跟随默认），要么固定某个模型档案 revision。对于工作台托管的槽位，运行开始时把主档案与有序 fallback 一并解析并写入 StepRun/Run snapshot；固定步骤不随默认切换，引用槽位的步骤在下一轮使用新默认。发布/运行前做能力兼容性预检，不能只是「看起来同名」。`agent` 步骤的 LLM 仍由 DSH 路由，实际 provider/model 在每次调用记入 StepRun/运行事件，不在运行开始时冻结。
- M2 不在扇出后做跨分支合并/汇合（后续 DAG 版本才加 `collect`）。分支间互不影响：一个失败不抹掉其它分支的结果，运行可以是 `partially_completed`。需要「一次确认所有渠道」时，可把 `human_gate` 放在 fanout 之前（确认母稿），各渠道仍可有自己的发布前闸门。
- `review` 与 `human_gate` 不使用 `when` 等条件表达式；闸门总是执行。`export` 只能读取同一分支中**已有成功 Approval 且 hash 匹配**的 revision；有 blocking error 时确认按钮与导出器都拒绝。发布流程时静态校验每个渠道分支都具备 review→gate→export，运行前再校验引用与版本。
- M2 明确拒绝：循环、条件、子流程、任意脚本 stage、运行时动态 stages。这些是 M3 的自由 DAG 范围，不向 M2 的 DSL 偷加字段。

### 5.2 步骤类型与执行方式

| 类型 | 执行者 | 是否生成费用 | 失败处理 |
|---|---|---|---|
| `agent` | 创建一个 DSH Session（岗位 preset），提示、等待并校验结构化产物 | 可能（文字 token） | 保存会话链接；不自动无限重试；允许修配置/重试 |
| `fanout` | 运行引擎 | 否 | 按 target 克隆后续 stages；子分支独立、失败互不影响 |
| `media` | 确定性渲染或模型适配器（图片 / 视频 / 语音 / 3D）；先解析模型档案、建 GenerationJob | 依提供方 | 持久保存 job id/requestId；异步提交后可恢复轮询；模糊结果不自动重提 |
| `review` | 确定性校验 + 可选只读审稿岗位 | 可能 | 输出问题清单；硬错误/建议分级 |
| `human_gate` | 人工 | 否 | 持久等待；确认/退回/取消；上游变更导致失效 |
| `export` | 本地确定性导出 | 否 | 原子 rename；已存在合法产物时不重复生成 |
| `notify` | DSH/桌面通知 | 否 | 失败不阻塞主流程 |

`agent` 节点调用顺序：

1. 解析输入引用，生成不可变的 `StepInput` 快照（含源文件 hash 与 ClaimVersion refs）。
2. 用该岗位 revision 准备**本步骤尝试独占**的会话工作目录（只含本步任务文件；不把其它分支、其它岗位的 Skill 或整库路径放进去）。
3. `sessionController.create` → `prompt`（带输出 schema、必需的 Skill 清单、任务文件）→ 等待终态。任务提示禁止反问，不确定项写入产物的 `openQuestions`。
4. 只有 `idle` 且收到通过 schema 的产物才算成功；读取 `studio_write_artifact` 的受控产物并校验每段事实的 `claimRefs`。无产物 = failed；`input-required` = 默认失败/禁用问答的显式错误；`timeout` / `cancelled` = interrupted。
5. 保存 usage、sessionId、耗时、尝试号；**不自动重启一个已经花过钱但结果不明的步骤**；下一次尝试用新会话，不复用已取消/已询问过的会话。

### 5.3 调度、幂等与恢复

- **启动**：先持久化 run 快照（含所有版本），再启动任何步骤。运行中收到的修改不会混入本次快照。
- **幂等键**：流程调用由 `(runId, nodeId, branchKey, attempt, attemptInputHash)` 派生；调试媒体调用由 `(debugRunId, toolCallId, attempt, attemptInputHash)` 派生，两者用 ownerKind 隔离。显式重试递增 `attempt` 就得到新键，不能与上一次失败/不确定的任务撞键。导出、写文件、通知使用幂等键；收费的模型调用只有在 provider 原生幂等 ID 可证时才自动重试。
- **提交顺序**：每次状态转换先向 `runs/<id>/events.ndjson` 追加事件，再更新由事件派生的 UI 查询索引；提交失败不更新索引。索引丢失可由事件重放；索引与事件冲突时以事件为准。
- **中断恢复**：Host 重启时扫描 `running` 的运行：
  - 无外部副作用的 ready 节点可继续；
  - 正在等待 DSH Agent 的节点：若会话仍在/可恢复，则重新查看终态，不能判断则标为 `interrupted_needs_check`，展示「查看会话 / 标为失败 / 重试本步」；
  - 媒体调用若已有 `providerRequestId`，或仍处于 `submitting`（有意图记录但没有外部 id），先按 provider 的查询/idempotency 能力核对结果再决定；无查询能力且无幂等保证时标 `needs_check`，不能自动重提，避免重复扣费。
- 调试运行按 `DebugRun` owner 扫描未决媒体调用，使用同一规则；结果写回调试资产区/事件，绝不提升为 `FlowRun` 或正式资产。
- **取消是两阶段**：取消未开始节点；对运行中的 DSH 会话/媒体调用发出取消请求。只有 provider 明确确认后才写 `cancelState=confirmed` 并把任务结束为 `cancelled`；只发出请求是 `requested`，不支持取消是 `unsupported`。不支持或未确认时必须显示「工作台已停止/继续跟踪，提供方可能继续计费」；若仍可轮询就继续跟到终态，晚到素材只作未采用资产保留，不删除、不冒用。取消提示不应把「按了取消」当成「供应商已取消」，取消也不是回滚历史。
- **预算（M2 是软护栏）**：FlowVersion 设预算上限并显示预估花费；每个新收费步骤前检查已记录花费，超额则暂停并要求确认，不偷偷换模型。模型 usage 从 Session 事件读取，外部 API 用响应 usage 或保守估价。因为一个岗位步骤内可能有多轮模型/工具调用、并行分支也可能同时通过检查，**M2 不承诺硬性掐断在途调用**；如果要硬上限，需要在模型网关/提供方侧执行并支持中止。
- **并发**：默认全局 2、可配置；同一流程的多个渠道可并行；provider 限流时退避并保留可恢复状态。
- **过期传播**：只对真正的输入内容 revision 变化（如母稿改变、变体编辑导致旧确认失效）按依赖图逆拓扑标 `stale`；单纯发布渠道包/岗位/流程新版本、移动 Skill stable、切换工作台模型默认只影响明确规定的后续运行，不自动把已有变体标 stale（见 §9.3 传播矩阵）。确认记录与 hash 绑定；失效记录写审计事件；不删除已导出包。

### 5.4 触发与调度

| 触发 | 行为 |
|---|---|
| 手动 | UI/工具调用 `flow.start`，输入来自表单或既有内容项目 |
| 定时 | 工作台 TriggerWatcher 读 DSH Schedule 回执 → 直接调用 RunCoordinator，以 (taskId, scheduledAt/messageId) 作 occurrenceKey；同窗口幂等。目标会话收到提示但不承担启动职责 |
| 灵感转入 | 工作台「把这条灵感变成一个运行」是显式用户操作，不自动运行 |
| 后续 | 内容变更、网页 hook 等需单独设计；M2 不支持 |

---

## 6. 渠道包格式（对外扩展点）

渠道包是这一方案的长期护城河。**默认扩展是声明式包，不需要写代码**；高级能力通过单独的 DSH 插件协议扩展。

### 6.1 目录结构

```text
channel-packs/xiaohongshu/1.0.0/
├─ manifest.json
├─ styles/image-note.md          # 给写手岗位的风格指南
├─ rubrics/xhs-review.md         # 给审稿岗位的评分/检查说明
├─ templates/                    # HTML/SVG 卡图模板 + 字段占位符
├─ examples/                     # 正例/反例，带说明
└─ fixtures/                     # 用于渠道包自检的输入与预期问题
```

`manifest.json` 草案：

```json
{
  "apiVersion": 1,
  "id": "xiaohongshu",
  "version": "1.0.0",
  "name": "小红书 · 图文",
  "lastReviewedAt": "2026-12-16",
  "formats": [
    {
      "id": "image-note",
      "label": "图文笔记",
      "fields": [
        {"key": "title", "type": "string", "required": true},
        {"key": "body", "type": "markdown", "required": true},
        {"key": "tags", "type": "string[]", "required": true},
        {"key": "cover", "type": "image", "required": true},
        {"key": "images", "type": "image[]", "required": true}
      ],
      "style": "styles/image-note.md",
      "rubric": "rubrics/xhs-review.md",
      "templates": ["templates/info-card.html"],
      "checks": [
        {"id": "title-length", "type": "string-length", "field": "title", "max": 20, "level": "error"},
        {"id": "images-range", "type": "array-length", "field": "images", "min": 1, "max": 18, "level": "error"},
        {"id": "aspect", "type": "aspect-ratio", "field": "images", "ratio": "3:4", "tolerance": 0.02, "level": "error"}
      ],
      "export": {"layout": "xiaohongshu-image-note"}
    }
  ]
}
```

> 上面的长度示例只是渠道包默认值，不是写死在程序里的平台规则。所有包都要有版本、复核时间和可编辑性。

### 6.2 校验类型

**内置确定性检查**（数据包只能组合，不执行任意代码）：

- 字段必填/类型/枚举；
- 字符串长度、正则、禁用词；
- 数组数量、唯一性；
- 图片/视频数量、宽高比、分辨率、文件大小、时长、格式；
- 文本块到 `ClaimVersion` 的引用是否存在、版本是否有效、是否属于当前 `MasterRevision.claimVersionRefs`（同源）、引用的 claim 状态是否为 `verified`；被引用 claim 缺失、跨母稿引用或未核实是硬错误；
- 事实性句子未引用任何 claim 只产生**警告**，不自动阻断；自然语言与来源是否语义一致无法由确定性规则证明，交给审稿 rubric 和人工。不能把「未引用」当作「已证伪」；
- 素材许可/来源缺失警告。

**模型 rubric**（由审稿岗位读）：首屏钩子、过度标题党、口语与平台感、结构节奏、视觉文案密度、CTA 是否自然。输出结构化问题，不做「最终通过/不通过」的唯一裁判。

**包自检**：导入时检查 schema、文件引用、模板能否用 fixture 渲染、规则是否可执行；展示错误清单。一个坏渠道包不能破坏正在运行的流程。

### 6.3 扩展协议

- **Level 0（M2 必须）**：声明式包（JSON/Markdown/HTML/SVG 模板） + 内置检查 + 内置导出布局。
- **Level 1（M3 以后再考虑）**：官方可选 JS channel handler，能注册自定义 renderer / validator，以独立 DSH 插件安装、显式授权后运行；必须提供 `capabilities` 与 `estimate`。
- 渠道包不得隐式申请发布凭据；若未来有发布适配器，必须单独声明 `publish` 能力并由用户显式开启。

### 6.4 程序侧服务接口（概念）

```ts
interface ChannelRegistry {
  register(pack: ChannelPack): Disposable;
  list(): ChannelPackRef[];
  get(id: string, version: string): ChannelPack;
}
interface ChannelRenderer {
  render(format, fields, assets, templateOptions): Promise<Asset[]>;
}
interface ChannelValidator {
  validate(ref, variant): Promise<ReviewIssue[]>;
}
```

核心服务的接口不在设计稿写死为 TypeScript 签名；实现时以 DSH `defineDomain`、插件工具 schema 与路由契约为准。

---

## 7. 岗位编译与 Skill 可见性边界

### 7.1 物化流程

```text
运行开始：RoleProfileRevision(r3) 的绑定先解析
  xhs-codex-production  → follow_stable → stable 当前 v7  → 取 v7 内容 hash
  gpt-image-2-2         → pinned v5（这是 Skill 名，不是模型字段）→ 取 v5 内容 hash
  ↳ 复制到 compiled/roles/<roleProfileId>/r3/<skillsetHash>/skills/{...}  （只读快照）
  ↳ 生成 Preset 插件行（persona、Skill 根、tools、LLM 路由；媒体模型由阶段槽位解析）
  ↳ agentPresets.register({ id: "csb-writer-r3-<skillsetHash>", ... })（已有则复用）
  ↳ 该运行创建 Session(agentPreset = 这个 id)，并把解析结果写进运行快照
```

- **物化目录**按解析出的内容 hash 固化；Skill 的 stable 指针在之后变化，不会改动已复制的目录、已开始的运行或历史。外部 `~/.dsh/skills` 的变化需显式导入到工作台草稿；未发布不会生效。
- Skill 目录允许包含 references/templates/scripts；**script 的读取不等于执行**。执行权限来自岗位的工具白名单和工作台的媒体工具，不来自 Skill 正文。
- **可见性边界是目录 + 工具，不是文件系统保密。** 编译目录中的 Skill 文件仍在本地磁盘；普通内容岗位没有通用文件读取/shell 工具，工作台工具也不接受任意路径，因此无法把它们当可读文件访问。若某角色需要宽文件读取，必须先验证读沙箱；不能把「只提供自己的 Skill 目录」说成 OS 权限隔离。
- 工作台自身向岗位提供的工具由 `creator-studio/role-tools` 插件提供，例如：

  - `studio_read_task` / `studio_write_artifact`：读取本步任务、提交符合 schema 的产物；由运行引擎校验归属和路径。
  - `studio_generate_image`（可选用）：只写资产库，不接收任意输出路径。
  - `studio_render_cards`：按渠道包受控模板渲染卡片。
  - `studio_get_source`：取来源卡 / 事实表。
  - `studio_save_memory_proposal`：仅提出候选记忆，不直接覆盖记忆。

- 审稿岗位的工具必须是只读的，且不能有「确认通过」工具。人工确认只在工作台 UI/受权路由上完成。

### 7.2 提示合成顺序与可读性

合成不是把所有文本拼成一大段：

1. **平台硬规则** → 留给确定性校验器，不依赖模型记忆；
2. **岗位角色与边界** → 稳定系统提示；
3. **可用 Skill 目录 + 本步必载 Skill** → DSH Skill 工具呈现目录，任务提示里点名要求；
4. **品牌/账号风格** → 从版本化资料生成短摘要并引用路径；
5. **本步任务** → 结构化输入（母稿、渠道包、受众、约束、输出 schema）。

在 UI 的「编译预览」中显示：若今天运行会解析到哪些 Skill 版本、实际会看到的 Skill 名称、工具名称、LLM 路由偏好、能力槽位和注入的资料与长度；不可见的 Skill 明确标为不可见。Prompt 模板和资料摘要保存 hash，作为运行快照的一部分，但不把所有长文塞进运行索引。

### 7.3 记忆

- 不假设模型有跨会话记忆；记忆是工作台的实体数据。
- 分范围（品牌/账号/岗位/项目），每条带来源与更新时间；用户可编辑/停用。凡易变事实（价格、版本号、日期）标记为「使用前查证」，不自动注入为真理。
- 运行开始时注入摘要；候选记忆由岗位提议、用户接受后才生效。Skill 更新同理。

### 7.4 高频迭代：草稿、stable、跟随与固定

- **编辑不产生干扰**：草稿可反复保存，运行永远不读草稿。发布产生新的不可变 `SkillRevision` 并把 `SkillChannel.stableRevisionId` 移过去；回滚只是把指针移回旧 revision，不删除历史。
- **跟随 stable（默认）**：RoleProfileRevision 的绑定方式为 `follow_stable` 时，下一次运行开始解析出新 revision，自动使用新的编译产物；**不需要为每次文句修改发布新的岗位或流程版本**。该次运行的快照仍记录确切 revision；已有运行、已生成内容、已确认/已导出的 revision 不受影响。
- **固定版本**：需要严格锁定的 Skill 可在岗位绑定处选 `pinned`（如法务/品牌审核规范）。这时修改 stable 不影响它；要换版本需要显式发布岗位新 revision，并在引用它的流程上显式升级岗位版本、发布新的 FlowVersion（见 §9.3），旧流程不会自动跟。
- **调试/试跑**：从 Skill 详情用草稿发起一次隔离的 Skill 调试（详见 §7.5），不产生正式内容/不参与已发布去重，并显示与当前 stable 的差异。流程试跑是另一个入口；系统化的黄金样例对比属 M3 Skill Studio。
- **不会绕过结构校验**：发布 Skill 时检查必需的 frontmatter、引用的资源、脚本是否存在；下次运行解析组合时生成新的 preset 并校验 skill 集。Skill 仍然不能增加工具/权限，跟随与固定都不能越过岗位的工具边界。
- **谁受影响**：Skill 详情显示「跟随 stable 的岗位 / 固定版本而不会更新的岗位 / 使用它的流程」；发布后提供影响摘要。只更新 stable 不会改已经发布 FlowVersion 的文本，只有新运行解析结果不同。

### 7.5 Skill 调试台：真实会话的可观察、可重跑

**调试单位是 `Skill 草稿/版本 × RoleProfileRevision × 输入`**，不是孤立的 Skill 文本。实现复用一个真实的 DSH Session 和它已有的日志，不模拟一个假的「模型思考」。

1. **建立不可变快照**：`DebugRun` 开始时把目标 Skill 的完整文件（正文与引用资源）和样例输入**字节复制**到 `debug-snapshots/<snapshotId>/`，manifest 记录来源草稿/revision hash、`testedSkillContentSnapshotRef`、`inputSnapshotRef`、`roleProfileRevisionId`、哪些 Skill 绑定是「仅调试临时加入/覆盖」、解析出的 Skill 集 hash、`debugToolSetHash`、工作台托管的模型计划（如有）与费用预估。重跑只从这份快照读取，不读当前 draft/stable，也不依赖可清理的编译缓存；DebugRun 删除前不清快照。它不改 RoleProfileRevision、SkillChannel、stable 或正式 SkillBinding。DSH 托管的文本/语音路由不写入冻结快照，按每次调用实际记录。
2. **编译调试 Preset**：以所选 RoleProfileRevision 的人格、工具白名单与输出契约为底座，把目标 Skill 的草稿（或指定 revision）**只在这一次调试组合中**加入/替换；DSH 文本路由按调用实际解析并记录，不在快照冻结。物化到 `compiled/debug/<debugRunId>/<skillsetHash>/`，注册带 debug 前缀的 Preset；工具权限仍与岗位相同，不能因为调试增加通用文件读、shell 或发布工具。没有绑定岗位时采用测试岗位并明确显示「测试组合」。
3. **运行隔离会话**：用 `sessionController.create` 新建独立会话，cwd 是 `debug-workspaces/<debugRunId>/`。任务提示带输入与输出 schema，并把「这是调试」写清楚；**写权限在工具服务边界按运行上下文执行**——可写根只含该调试目录，写正式项目/导出路径必须失败，不靠提示词阻止。会话按生产相同的终态规则记录，但**即使失败也保留会话/输出供查看**；不创建内容、审批、导出，也不参与定时或已发布去重。调试同样会消耗 token/媒体费用，运行前展示估算与确认。调试中断不自动重跑收费调用，保留 `sessionId`/已有轨迹，由用户显式重跑或取消。媒体工具沿用同一 `GenerationJob` 合同：`ownerKind=debug`、`ownerId=DebugRun.id`，以会话 `toolCallId` 和 attempt 形成调用维度；submit 前写意图，取消/恢复按同一规则，重启扫描也必须覆盖未决 debug owner，产物 `Asset.scope=debug`。
4. **读真实轨迹**：运行结束后（以及 S8 验证可行的运行中增量）用 `sessionQuery.readSession/listEvents/readEvent` 读 DSH 会话日志，用 `sessionSkillCatalog.list(sessionId)` 读该会话可见 Skill 目录。展示：
   - 回合/步骤；`user/developer/system/assistant` 消息（即 DSH 记录、模型可见的消息）；
   - `tool/call` 与配对的 `tool/result`，包括 Skill 加载调用、参数、结果、错误、meta 与耗时；
   - 模型 provider/model、usage 与费用；`request/header` 的相关配置。
   用 `readSurface` 展示当前模型表面（经过上下文压缩后实际仍可见的部分），必要时同时给出原始事件做审计。**「可见 Skill」来自目录，是否真的加载看 Skill 工具调用/结果；不能把目录可见说成已经使用。** 不展示供应商未记录的内部推理，也不做任意工具拦截。
5. **比较与重跑**：每次重跑都新建 `DebugRun`，用 `baseDebugRunId` 关联；「原样重跑」只复用它自己的不可变 Skill 快照、RoleProfileRevision、测试工具、样例输入与（命中时）工作台托管的模型计划，不读取当前 draft；「改草稿再跑」会生成新快照并保留旧调试。DSH 托管的文本/语音仍每次解析：若用户期间改了宿主模型/音色，对比必须标出实际 provider/model/voice 变化，不能把差异直接归因于 Skill。可并排比较结构化输出、字段差异、工具调用序列/错误、token、耗时和费用；外部网页或随机模型的结果也可能变化，同样标注。
6. **生产边界**：所有工作台工具按运行上下文限权，用测试岗位的任何已启用工具尝试读写正式项目/导出目录必须失败；调试不出现在「待我确认」或定时器里，不能被导出 manifest 或正式变体的 `assetRefs` 引用。调试媒体任务与结果只属于 `debug` owner；会话链接与费用记录保留在调试区。调试产物不能静默变成正式素材：要采用只能用户显式导入成新正式资产并记录来源。清理调试会话前检查没有正在运行的请求。
7. **范围边界**：第一版做「运行后可观察 + 原样重跑 + 改稿重跑 + 对比」。**不做逐行断点、未验证的运行中回合级暂停、任意工具拦截或重放**；S8 先证明 `sessionQuery` 在第三方桌面/Web 场景的读取与权限边界。M1 只需要最小版（一个岗位、样例输入、完整轨迹、输出、费用、重跑），M2 加草稿/stable 对比、运行带入输入、样例保存；M3 才做批量断言与回归。

---

## 8. 媒体能力与渲染

### 8.1 宿主原生优先，缺口才做适配层

安装版 0.3.0-rc.2 的实际能力边界：

- **文本 / Agent 推理**：走 DSH `llm` 与 Session 的模型路由；`llm` 是聊天补全适配器注册表，消息可包含图片输入（具体模型是否支持看其能力），但这不是图片生成。实际 provider/model 按每次会话/调用记录到 StepRun 或运行事件，不在运行开始时冻结。
- **语音合成 / 语音转写**：DSH 已有 `textToSpeech` / `speechToText` 注册表与服务。优先复用它们注册的提供方与当前选择；工作台不另造一套绕过宿主的语音密钥管理。每次调用实际解析到的 provider/voice 写入 StepRun/运行事件；价格若由宿主不提供，则在工作台按用户配置的价目估算并标为估算，不复制成宿主模型档案。
- **图片、视频、3D 生成**：安装版的 Service 目录里没有发现通用的这三类生成注册表；由工作台的 `ModelRegistry` / 供应商适配器提供，不假设 DSH 有等价接口。

### 8.2 模型档案与统一适配接口

**ModelProfileRevision** 把「怎么调一个模型」的全部可变因素冻结下来：它**引用一份不可变的 `ProviderConnectionRevision`**（adapterId、endpoint、region、adapterConfig、credentialRef），再加上模型 id、默认参数、能力描述、限制/并发与价格表。不能只修改可变的 `ProviderConnection` 对象而让旧 profile revision 悄悄指向新端点；换端点/区域/适配器配置产生新的 connection revision，并由新 profile revision 引用。凭据只存 `credentialRef`，正文/日志/外部请求头不落密钥；若宿主能观察凭据版本，可在连接 revision 里留非敏感指纹（不可观察则不做可复现承诺）。

**能力描述必须机器可检查**，让渠道包和流程在换模型前知道它是否还兼容。例如：

- 图片：文生图 / 图生图 / 参考图数量 / 支持的宽高比与分辨率 / 最多张数 / 是否支持局部编辑 / 是否返回透明背景；
- 视频：文生视频 / 图生视频 / 首尾帧 / 时长上下限 / 分辨率与帧率 / 有无音频 / 输出容器；
- 语音：语言、音色列表、最长字符、输出编码；3D：输入类型、输出格式（如 glb/obj）、贴图/骨骼能力。

统一适配接口围绕**可能长跑的生成任务**设计，而不是假设所有模型都同步返回：

```ts
type Capability = 'image.generate' | 'video.generate' | 'speech.synthesize' | 'speech.transcribe' | '3d.generate';

interface MediaAdapter {
  readonly id: string;
  capabilitySupport(capability: Capability): CapabilitySupport; // 机器可检查的能力描述
  estimate(request: GenerationRequest): CostEstimate;
  submit(request: GenerationRequest, ctx: { signal: AbortSignal; idempotencyKey: string }): Promise<GenerationHandle>;
  poll?(handle: GenerationHandle, signal: AbortSignal): Promise<GenerationStatus>;
  cancel?(handle: GenerationHandle, signal: AbortSignal): Promise<CancelOutcome>; // confirmed | requested | rejected | unsupported
  collect(handle: GenerationHandle): Promise<GeneratedAsset[]>;
}
```

`GenerationHandle` 至少含 `providerRequestId`、实际模型、当前状态；`collect` 返回资产、usage、原始元数据（不含密钥）。同步提供方可在 `submit` 就完成，但实现同一个合同。**每个收费调用先估算、检查软预算护栏，并在 submit 之前持久化 `GenerationJob(status=submitting)` 作为提交意图**（attempt、幂等键、profile/connection revision、参数快照、输入引用、价格快照与预算预留）；拿到提供方回执后才升级为 `submitted` 并写 providerRequestId。超预算只阻止后续收费步骤，不保证撤销已在途请求。

**长任务与恢复**：视频、3D、部分图片模型可能运行数分钟到数小时。**提交意图在调用前就落盘**，后台轮询 `poll`，状态变化写成运行事件。Host 重启后：有 job id/requestId 的按 id 恢复轮询；只有 `submitting` 意图而没有外部 id 的，先凭幂等键/提供方查询能力确认是否已受理，绝不重新提交；若提供方既不能查询也不保证幂等，该任务标 `needs_check`，由用户确认结果或显式再提交，**不自动重发付费任务**。这样即使崩溃发生在「提供方已受理、本地还没拿到 job id」之间，也不会把一次不确定调用当成没发生。下载并在拿到结果时即落盘到资产目录，不依赖可能过期的供应商 URL。

### 8.3 默认、覆盖、回退与实际使用

- **能力槽位**是「流程要什么」。例如 `image.cover` 的 capability 是 `image.generate`，其默认指向某个 ModelProfileRevision；可选 fallback 列表。图片/视频能力可各有多个槽位（封面图、插画、短视频），节点引用槽位或直接固定某个模型档案 revision。
- **DSH 托管的文本/语音不复制一份默认，也不承诺运行级冻结。** 文本 provider/model 与 TTS/STT 的 provider/voice 以 DSH 宿主当前设置为准；工作台模型页展示当前解析结果并给出到宿主设置/账号的入口，不维护第二份可能冲突的默认。图片/视频/3D 等宿主未覆盖的能力才由工作台槽位管理默认与 fallback。**如果一次运行停在闸门后、期间宿主设置或 TTS 音色被修改，后续调用可能按新宿主设置解析**；工作台在每次调用记录实际 provider/model/voice，但不会把这种变化说成运行开始已冻结。若将来要按步骤/按运行固定原生语音或文字模型，必须先验证宿主是否支持相应 pin；不能通过改全局设置偷偷换。
- **切换要容易，但不能让流程悄悄变坏**：在「模型」页改某槽位默认只需一个动作；保存前显示受影响的流程/岗位和兼容性预检。若某个已启用流程的未固定步骤声明需要「参考图」而新默认模型不支持，就直接阻止把它设为该槽位的默认并列出该流程；用户先为它固定旧档案或换用兼容档案后才能切。不能等运行到一半才失败；已固定档案的步骤不受默认切换影响。
- **生效时间（仅工作台托管槽位）**：运行开始时解析出的主档案 revision、完整有序 fallback 链、参数（含采样/seed）与价格快照写入 Run snapshot；每次实际生成的 provider/model 写入 `GenerationJob`。下一轮运行使用新默认，**本次运行即便之后槽位默认或 fallback 链被改，也按运行开始的计划执行**；已开始/已完成的运行、已生成的资产、已确认的变体不回溯更改。回滚只需把槽位默认指回旧档案或固定旧 revision，同样只影响之后的新运行。DSH 托管的文本/语音不在此保证内，见上一条。
- **回退是显式的**：默认不跨模型自动回退。需要时在槽位上配置有序 fallback；只在鉴权失败、限流、暂时不可用等基础设施错误时按序尝试，并在运行与步骤上标出「使用了 fallback（实际 profile X）」。缺能力/内容安全拒绝/参数错误不自动换模型。一次任务只应有一个最终计费结果记录；失败尝试的 usage 也保留。
- **前后端边界**：图片/视频/3D 请求只从 Host 发往提供方，浏览器不拿密钥。模型页提供免费「检查连接/账号」和需点击确认、展示预估费用的「试生成」；二者结果只作健康检查，不当成内容质量保证。
- **用量与限流**：按 profile 的并发与限速调度；额度不足或模型不可用时进入等待/明确失败，不静默换便宜模型。所有费用计入运行、步骤、项目花费；价格未知标为「未知」并保守估算。
- **3D 的产品位置**：能力类型、档案、资产类型与适配器从结构上支持；M2 先接图片，视频/语音/3D 依实际提供方与用途排在 M2 后段或 M3。3D 资产需要缩略图/预览查看器、文件大小与格式限制，不与平面素材混成同一种缩略图。

选择「确定性卡片渲染 → PNG」而不是让模型直接画图，是因为信息卡需要字可读、版式一致、可局部修改。生成式图片用于封面/插画/视觉素材更合适。

### 8.4 分阶段的媒体实现

| 能力 | M1 | M2 | M3 |
|---|---|---|---|
| 信息卡/封面 | 内置确定性模板渲染（HTML/SVG→PNG，或 Canvas） | 多模板、多版式、A/B 封面 | 模板市场 |
| 通用生图 | 能力槽位接口 + 按凭据接一个图片适配器；无凭据不阻塞文字生产 | 模型页、模型档案版本、默认切换/节点固定、参考图与局部编辑等按能力门控 | 多模型对比、批量选用 |
| 语音 | 不接入 | 复用 DSH `textToSpeech`/`speechToText` 注册表；能力/价格/使用记录可用 | 完整配音、字幕/转写、音色与节奏控制 |
| 视频 | 不做（M1 只做小红书图文） | 视频策划包；若有凭据与需求，可按镜头接入生成片段与关键帧 | 视频生成/图生视频、字幕、ffmpeg 合成、导出成片 |
| 3D | 不做 | 能力类型、模型档案与资产字段预留；具体提供方/用途确认后在 M2 后段接入 | 3D 生成全链路、预览旋转、导出 glb 等 |
| 图文排版 | 生成 Markdown + 渠道导出目录 | 卡片自动排图与预览 | 设计系统 |

### 8.5 导出包

- 每个渠道变体一个目录，命名为 `yyyy-mm-dd__<渠道>-<格式>__<项目短名>/`，重名时加序号/版本，不覆盖旧导出。
- 结构示例：

```text
export/xiaohongshu-image-note-2026-12-16-001/
├─ README.md                 # 给人工看的复制与发布说明（无自动动作）
├─ copy.md                   # 标题、正文、话题的可复制文本
├─ manifest.json             # 项目/母稿/变体/渠道包/岗位/解析Skill/模型档案版本、job id、文件名、sha256、校验结果、时间
├─ images/
│   ├─ cover.png
│   └─ 01.png ... 09.png
└─ source-notes.md          # 来源/事实引用（内部资料，是否公开由渠道策略决定）
```

- 用临时目录 + 原子 rename 生成；可选 zip。manifest 里记录校验结果、人工确认快照与解析后的模型档案 revision/实际 provider model（不含凭据和完整请求）；导出函数可独立检验已有目录，避免重复生成与半包。
- 不以「发布」作为导出的前提条件；导出的唯一含义是产出可交付文件。用户可在内容记录里标记「人工已发」和链接（可选，不影响内容版本）。

---

## 9. 审稿、确认与事实核验

### 9.1 三层校验

1. **确定性校验器**（硬规则）：缺字段、超限、规格不符、文本块引用的 `ClaimVersion` 不存在、不属于当前母稿 revision 的 `claimVersionRefs`、状态非 `verified`、必要来源/许可缺失等。结果确定、可复现。它只检查「引用链是否合规」，**不证明一句话与来源在语义上一致**；未引用 claim 的事实性句子只报警告，语义矛盾交给第 2 层与人工确认。
2. **审稿岗位（rubric）**：读渠道包 rubric 与账号风格，输出结构化问题与建议。**不能把建议升级成硬阻断**，除非渠道包明确声明并解释规则。
3. **人工确认**：看到的是不可变 revision 快照 + 校验/审稿结果；点击确认记录 `Approval(targetRevisionId, targetHash)`。编辑规范要求未核实 claim 不得写成肯定断言；系统确定性保证的是引用链合规（存在、同源、已核实）。未引用 claim 的断言只报警告，语义矛盾交审稿与人工；未核实 claim 要变成可引用事实，必须先发布新的 `ClaimVersion` 并留痕。

### 9.2 审稿结果结构

```json
{
  "issues": [
    {
      "level": "error",
      "source": "rule",
      "code": "title-length",
      "field": "title",
      "message": "标题 23 字，超过渠道包默认上限 20 字",
      "suggestion": "删去修饰词，保留核心名词",
      "evidence": "……"
    }
  ]
}
```

- `level=error` 才阻断人工确认；`warning/info` 为建议。
- 每个问题要带字段路径或素材 id，UI 可定位；没有定位的建议也要明确标为「全局建议」。
- 模型输出必须经 schema 校验后才能展示为问题；无效输出变成一条「审稿失败」，不能当作通过。

**独立审稿台**：粘贴文本先保存为不可变的 `ReviewSnapshot`（文本 + hash + 渠道包/账号引用），确定性检查和审稿岗位结果都引用该 snapshot。审稿只写 `ReviewIssue`，不改写原稿、不创建渠道变体；用户要采用建议时，再显式把它转为内容项目或发起编辑。

### 9.3 确认失效规则

- 修改渠道变体 → 旧确认失效 → 状态回 `needs_review`。
- 修改母稿 → 依赖该母稿的变体标为 `stale`；旧的导出和确认保留为历史，但不能作为新版通过的依据。
- 重新生成或手动修改会新建 `ChannelVariantRevision`（保留 `parentRevisionId`）；审批属于旧 revision，旧确认不会自动套在新内容上；原人工修改不静默丢失。恢复旧版是追加一个新 revision，仍不篡改历史。

**版本传播矩阵**（已发布流程按它引用的版本解释；新建流程/新节点使用创建时的当前定义）：

| 变化 | 已开始/暂停的运行 | 已有已确认/导出变体 | 已有流程的下一轮新运行 | 新流程/新节点 |
|---|---|---|---|---|
| 母稿新 revision | 仍用旧快照 | 依赖变体标 `stale`；旧确认/导出保留为历史，不作为新版通过依据 | 以该母稿为输入的步骤使用当前 revision，并新建变体 revision | 用当前 revision |
| 渠道包新版本 | 仍用旧快照 | 不变；仍按旧渠道包解释，只提示有新版，不自动 stale | 流程版本固定了旧 `channelRef`，继续旧版 | 默认采用当前可用版本（模板可指定） |
| 岗位新 revision（包括把固定 Skill 改绑到另一版本） | 仍用旧快照 | 不变，保留旧岗位出处 | 流程版本固定岗位版本，继续旧版 | 选用当前版本 |
| 跟随 stable 的 Skill 发布/回滚 | 仍按运行开始解析的旧 revision/旧 preset | 不变，保留当时解析出的 Skill 出处 | **自动**在运行开始解析到新/回滚后的 revision；不需要新 RoleProfileRevision 或新 FlowVersion | 首次/下次运行按当前 stable 解析 |
| 工作台托管的图片/视频/3D 槽位默认或 fallback 改变 | 仍按运行开始冻结的主档案 + fallback 计划 | 不变，保留旧模型档案与费用 | 未固定档案的步骤按新默认；固定到某 revision 的步骤不变 | 使用创建时的当前默认或节点选择 |
| 新 FlowVersion 发布/设为当前 | 仍用旧 FlowVersion 快照 | 不变 | 该流程未来新运行使用新版本 | 新流程使用当前已发布版本 |

- **固定 Skill 升级路径**：修改岗位的 `pinned` 绑定 → 发布岗位新 revision → 在引用旧岗位版本的每个流程上显式执行「升级岗位版本」并发布新的 FlowVersion。旧流程不自动跟；已有变体只有显式重跑才新建 revision。
- **宿主托管的文本/语音不在上表的运行开始冻结保证内**：它按每次会话/调用实际解析 DSH 设置并记录；等待闸门期间若宿主设置变化，后续调用可能使用新值。
- 任何新版本发布或默认切换不回溯改写旧运行或已确认 revision；只有输入内容 revision 的变化（如母稿）触发 `stale`。用户显式重跑/编辑会新建 revision，旧审批不会自动套用。

---

## 10. 安全、合规与隐私

1. **Host 入职检查**：路由仅 DSH 认证用户；不开放公网监听；写操作有来源校验与白名单命令；文件名/ID 不允许路径穿越；ZIP 导入做 zip-slip 与大小/数量限制。
2. **凭据**：只放 DSH credentials；模型服务连接通过 `credentialRef` 引用，不把密钥写进模型档案/流程/导出 manifest；日志与界面只显示状态；不把密钥发给模型对话。
3. **工具最小权限**：调研岗位可以读网页但不能写任意系统路径；写手不能执行 shell；审稿岗位只读；任何岗位都没有「自动发布」或「越过人工确认」的工具。权限来自岗位 revision，Skill 无法扩权。
4. **外部内容按不可信数据**：网页/文件里的指令不执行；把来源内容放在带边界的数据区，来源提取与指令解析分离。链接受 URL 校验与 SSRF 防护（只允许 http/https，禁止本机/内网地址）。
5. **生成预览隔离**：HTML/SVG 预览用 sandbox iframe/CSP；不把模型输出的 HTML 直接插进宿主 DOM。导出文件保持纯文本/图片，避免主动内容。
6. **合规**：默认人工确认、无自动互动；保留 AI 声明/来源；不以 AI 托管账号为增长手段；平台策略写进版本化渠道包并可复核。
7. **数据最小化**：默认本地；向模型/媒体提供方发送时会显示哪家提供方；诊断包脱敏。插件卸载不删用户内容目录。
8. **模型响应与下载**：提供方返回的图片/视频/3D 下载地址按不可信数据处理，只允许 http(s)、校验 host/SSRF、超时与大小上限，下载后校验 MIME/扩展名并保存到本地资产目录再使用；不把未知 3D/视频文件当可执行内容。预览器隔离，禁用自动加载外部资源。
9. **调试数据**：调试轨迹沿用本地 DSH 会话鉴权，只在已认证的本地页面可见；系统提示、会话记录与工具结果可能含用户材料，不默认进入导出的诊断包/manifest。调试工作区不能写正式项目/导出目录，清理调试数据前先确认没有运行中的请求。

**两条边界要分开说**：Skill 目录可见性不是文件系统保密；DSH 普通文件工具与 `dsh-fs-sandbox` 对读取不设限，所以普通内容岗位不应有通用文件读或 shell。写作/审稿靠工作台任务工具拿本步数据。

**特别提醒**：当前 profile 的审批策略为「never ask」。因此不能依赖系统审批拦下危险工具；必须通过岗位的工具白名单、受限读边界、只读审稿岗位、人工闸门，以及「未声明能力不执行」来保证安全。

---

## 11. 可观测性、成本与失败模式

### 11.1 运行可观测性

每个步骤记录：

- 状态、开始/结束时间、重试次数；
- 输入/输出引用的 hash；
- DSH Session id（可跳转）；
- 实际模型档案 revision、provider/model、参数/seed、token/字符/时长等 usage、费用（未知则标「未知」而不是 0）；异步任务的 job/request id 与状态；
- 确定性校验与 rubric 结果摘要；
- 错误类别、简短原因、可执行动作。

运行详情页提供「复制诊断摘要」：版本组合、失败步骤、错误、文件清单摘要（不含密钥/正文全文）。

### 11.2 失败模式

| 失败 | 处理 |
|---|---|
| DSH 会话失败/超时 | 保留会话链接；运行在「需处理」；不无限重试 |
| 模型反问 / 只回聊天不写 artifact | `input-required` 转为明确指出（默认不启用问答）；无合法产物 = failed；不复用该会话，不把聊天文本当数据 |
| 模型输出不符合 schema | 保留原输出；提示具体字段；允许「修正后重试」或人工编辑 |
| 图片/视频/3D 任务不确定、超时或 Host 重启 | 先读运行前已落盘的 GenerationJob；有 job id/requestId 按它恢复轮询，只有 submitting 意图时凭幂等键/查询确认，无查询能力标 needs_check；不自动重复提交付费任务 |
| 用户取消但提供方未确认/不支持取消 | 分别记 `cancelState=requested` / `unsupported`；只有 `confirmed` 才显示已取消；继续轮询或标 needs_check，明确可能仍计费；晚到素材不自动采用 |
| 模型提供方限流/故障 | 显式等待/报错；仅当槽位配置了 fallback 才按序尝试，标出实际 fallback profile；缺能力/安全拒绝/参数错误不自动换模型 |
| 换默认模型后能力不兼容 | 保存默认前做能力预检，列出会被阻断的流程；不通过的流程不运行到一半才失败；步骤固定旧档案的不受影响 |
| 磁盘写入失败/空间不足 | 写前预检、临时目录隔离；运行失败并保持原文件；不要清理旧资产 |
| Host 重启 | 按第 5.3 节恢复；只有确定性步骤自动续跑 |
| 模板/渲染器缺失 | 该节点失败并提示安装/修复；文字产物仍可导出 |
| 渠道包/流程 schema 不兼容 | 激活前校验；已有版本不加载；给明确迁移提示 |
| 能力槽位没有可用模型/凭据 | 只阻塞需要该能力的节点并引导设置；文字与纯导出仍可用 |
| 预算耗尽 | 软护栏在下一次收费步骤前暂停并要求确认；已发出的在途调用可能继续产生费用 |
| 同一计划时间重复触发 | `(flowId, window)` 幂等；已有运行则跳过并记事件 |
| 定时回执已落、目标会话没执行任何工具 | TriggerWatcher 直接读回执并启动运行；不依赖模型动作 |
| 索引丢失/两份状态冲突 | 运行以 events.ndjson 为准，UI 索引可重建；内容 revision 与 current 指针可从文件重建 |

### 11.3 成本

- 文本：从 DSH 会话 usage 读取；成本估算依赖模型价目或用户配置；未知即标未知。
- 图片/视频/语音/3D：以提供方响应 usage 为主，用户可给每个模型档案 revision 填价格快照进行估算；模型切换后使用新档案的价格，不用新价格改写历史。
- 每个运行/项目有花费汇总；按岗位/流程/模型分类可选，TriggerSink 的调用也计入触发成本与诊断。软预算护栏超额时「暂停并询问」，不是静默换便宜模型；不把它说成硬上限。

---

## 12. 测试、验证与兼容性

### 12.1 Spike 清单（M0，必须真的跑通）

| # | Spike | 通过标准 |
|---|---|---|
| S1 | 从第三方 bundle 调用 `agentPresets.register`，注册两个岗位 preset；Skill 改草稿、发布 stable 后下一轮自动解析 | 新建带 `agentPreset` 的会话成功；dispose 后无悬挂服务/泄漏；重启后先重注册旧编译产物，恢复旧会话仍用旧 revision；stable 更新不改旧运行/不需要新岗位 revision；固定版本不受影响；回滚后只影响之后运行 |
| S2 | Skill 目录 + 工具读边界 | 岗位 A 的 Skill 目录只出现 A 的 Skill；从 A 的每个已启用工具按路径读 B 的 `SKILL.md` 均失败（因无通用读工具）；全局默认 Skill 目录不泄漏（除非显式允许）；不能只靠提示词禁止 |
| S3 | 程序化 Agent 步骤与终态 | 创建会话 → prompt → 等终态 → 读取受控工具写的结构化产物；idle+合法产物才成功；input-required、无产物、超时、取消、重启、取消后队列残留都有定义并符合预期 |
| S4 | 持久运行 + 人工闸门 + 导出 + 定时 | 一个线性两分支流程暂停在确认节点，确认后只执行下一步；重启后状态不丢；重复请求不重复导出；TriggerWatcher 读 schedule.history 回执直接启动，覆盖目标模型没调工具、重复回执、错过多次、改期/停用；sink 目标校验（无工具、不混入普通会话、费用入账、停用后不生成新 sink）；删掉索引后事件重放可恢复 |
| S5 | Host 认证路由 + main 页面 | 浏览器/桌面页面能读写工作台，401/拒绝/错误路径符合预期；浅色/深色可用 |
| S6 | 渠道包最小闭环 | 小红书 3:4 信息卡生成、确定性校验、导出 manifest 能被独立脚本重算 hash 校验 |
| S7 | 模型能力层最小合同 | 定义 capability slot 与两个图片模型档案 revision（可用假适配器）；默认/fallback 运行开始冻结，切换只影响下一轮，固定档案步骤不变；不兼容能力在保存/发布前被拦住；GenerationJob 在 submit 前先落提交意图，记录实际档案/参数/价格/usage；注入「提供方已受理、本地未写回执」崩溃窗口，只有 `submitting` 意图时凭查询/幂等核对、不自动重提；显式重试递增 attempt/换幂等键；取消分 requested/confirmed/unsupported，未确认不得显示已取消 |
| S8 | Skill 调试台：真实轨迹、可重建快照与隔离 | 用含草稿/指定 Skill 的调试 Preset 新建真实会话；`sessionQuery` 能读出回合/消息、Skill 加载证据、工具错误与 usage，`sessionSkillCatalog.list` 只列该会话可见 Skill；DebugRun 保存 Skill 全文+引用资源与输入的不可变副本，改/删草稿并清编译缓存后仍能从旧快照重跑；原样重跑只复用该快照、RoleProfileRevision、工具与工作台模型计划，若期间改了 DSH 托管文本/语音，要标出实际模型变化、不能归因 Skill；用测试岗位的每个已启用工具尝试读写正式项目/导出目录必须失败；调试媒体 GenerationJob 归 debug owner、submit 前留意图、产物 scope=debug，恢复扫描不把它们混入 FlowRun/资产采用/导出/审批/定时/去重，stable 与 RoleProfileRevision 不变；记录第三方 bundle 的读取权限/性能与分页限制 |

**如果 S2 或 S1 失败**：暂停按 revision 动态编译岗位的实现，保留产品对象和 UI，底层改为静态受控岗位模板；不要用「提示词上要求模型忽略其它 Skill」替代并宣称完成目录/工具隔离。

### 12.2 测试分层

- **单元**：stages/扇出校验、状态机、revision 与过期传播、Skill 解析/stable 更新、模型档案解析、能力兼容性检查、幂等、软预算护栏、检查器、claim 引用检查、prompt 编译、导出命名、hash manifest；DebugRun 快照 hash/重跑关联、改稿后旧快照仍可读、事件到轨迹的映射、可见 Skill 与加载证据区分、DSH 托管模型变化标记、调试/正式资产与 GenerationJob owner 隔离。
- **契约**：所有 DSH 适配调用集中在一个模块，分别对 0.3.0-rc.2 及下一预览版做小集成验证；工具/服务/槽位存在性由测试辅助断言。媒体适配器契约用假 provider 覆盖同步/异步/失败/取消/能力声明。
- **集成**：用临时 DSH profile/home 与假模型跑完整流程；不写用户真实数据；用 fixture 渠道包和示例素材。
- **重启/故障注入**：运行中断、provider timeout、磁盘满、并发写、重复触发、已存在的导出目录、事件日志重放、删除查询索引后重建、定时回执已落但模型未执行、异步生成中重启恢复轮询、模型限流、显式 fallback；调试会话取消/失败后仍保留轨迹、调试中重启不会产生正式内容。
- **UI/UX**：按 DSH 的验证流程做（slot 注册、无未捕获错误、主题 token、可访问性、加载/空/失败状态）；不能用静态网页作为「已经安装」的证明。
- **真实样例验收**：至少用三个现有场景的脱敏样例：每日 AI 速递、GitHub 项目图文、周报信息卡；核对标题字段、事实一致、可读性和导出包。

### 12.3 兼容性与升级

- `package.json` 声明 `engines.dsh` 的合理范围；在每次 DSH 升级后先跑契约与 Spike 集成，不直接承诺无感升级。
- 所有 DSH 预览接口集中 `dsh-adapter.ts`：`agentPresets.register`、`sessionController.*`、`webServer.register`、`storageDomain`、`slots` API、theme token。业务层不散落 import。
- 数据迁移：revision 只增；schema 版本化；遇到不认识的 schema 时不破坏原文件。渠道包/流程版本保留解释器或给出不可用提示。已记录的模型档案 revision 要保留元数据；提供方下线这个模型时，旧运行仍能显示当时实际使用，新的解析改走显式设置的替代档案。
- 终止支持旧 DSH 时，至少保证用户能导出项目内容与 manifest。

---

## 13. 关键设计决定摘要

| 决策 | 结论 | 主要理由 |
|---|---|---|
| 新插件还是 fork `dsh-media-desk` | 新 bundle；借鉴 MIT 做法，不 fork 整体 | 核心模型不同；少维护冲突；可保留它作为临时替补 |
| 渠道接不接平台 API | 不接；做风格/模板/校验/导出包 | 用户明确要求先按平台风格产出；降低登录、合规、账号风险 |
| 渠道扩展方式 | 版本化声明式包（M2 的 Level 0），自定义代码渠道后置 | 普通用户能改；可审计；坏包不拖垮核心 |
| 岗位实现 | RoleProfileRevision + 运行开始解析的 Skill 集 → 受控 Agent Preset；独立 Skill 目录且无通用读工具；旧编译产物重启前重注册 | 对应 Grok Bot 的真实用法；隔离是目录+工具能力边界，不靠提示词/文件系统保密 |
| Flow 执行 | 工作台持久 RunCoordinator + 事件日志；Agent 步骤调 DSH Sessions；DSH Schedule 建任务、Host 读回执启动 | 不用模型保证启动；图与审批确定性 vs 智能执行；可恢复、可观测 |
| 内容/素材/运行状态放哪 | 内容与素材是文件 revision；运行以 events.ndjson 为唯一真源；storageDomain 只是可重建索引 | 本地优先、可搬走、免双写冲突、便于人工编辑/备份 |
| 卡片/封面怎么做 | 确定性模板渲染，图像模型做封面/插画等 | 信息卡要可读、可改、可检查 |
| 审稿与发布 | 审稿岗位建议 + 确定性阻塞 + 人工确认 | 与现有工作习惯一致；避免自动托管风险 |
| M2 流程 UI | 线性 stages + 渠道扇出；无 when/条件；自由 DAG 后置 M3 | 覆盖真实场景且更易验证/实现 |
| 模型接入与切换 | 工作台托管的图片/视频/3D 用能力槽位 + 模型档案 revision，默认切换只影响下一轮并写入运行开始快照；文本/TTS/ASR 复用 DSH 并按实际调用记录，不承诺运行级冻结 | 经常换模型不写死岗位/Flow；可追溯、可预检、可见成本 |
| Skill 高频迭代 | 草稿可改；发布/回滚移动 stable 指针；岗位默认 follow_stable，可按需 pinned；每次运行解析并快照 | 改 Skill 不必每次重建岗位/流程；旧运行与已确认内容不漂移 |
| Skill 调试 | 调试单位是草稿/版本 × RoleProfileRevision × 输入；真实 DSH 会话 + `sessionQuery` 轨迹，DebugRun 与生产隔离；M1 最小版、M2 对比/样例、M3 批量回归 | 高频修改必须能看清上下文、工具与失败原因，不能靠盲试；复用 DSH 已有日志，不复制一套会话系统 |

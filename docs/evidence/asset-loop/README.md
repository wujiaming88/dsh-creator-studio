# 资产闭环真实验收证据（2026-12-17）

> 环境：DSH Desktop `0.3.0-rc.2` · macOS · 真实本地 profile `~/.dsh/creator-studio/` · 简体中文 / 固定浅色 · 窗口 1512×874 pt。
> 方式：`pnpm build` 后通过 `plugin_manager` 将 `include:creator-studio` 禁用再启用（`application: applied`，`warnings: []`），在真实 DSH 窗口点击操作并截图；**不是接口探针**。全程未发起新的付费媒体生成，只复用 profile 中 4 个既有 succeeded 素材。

## 1. 真实操作路径

1. 侧栏进入「自媒体工作台」。操作前总览显示四格指标（待处理 1 / 待导出 2 / 已导出 1 / 素材 4）、五列生产看板（待生成 1 / 待修改 0 / 待确认 1 / 已确认 2 / 已导出 1）、最近导出与动态；v2 导出行有 ZIP 按钮，v1 旧导出行显示「旧版 JSON」且无 ZIP。完成本轮导出后重新进入总览并复截 `docs/screenshots/acceptance-workbench.png`（2207×1557）：最终指标为 待处理 1 / 待导出 1 / 已导出 2 / 素材 4，看板为 待生成 1 / 待修改 0 / 待确认 1 / 已确认 1 / 已导出 2；最近导出 3 条——本轮「本地模板验收：内容闭环清单」v1 · 1 个渠道 · 3 个素材（有 ZIP）、上一轮 v2（有 ZIP）、旧 v1「旧版 JSON」（无 ZIP）。
2. 侧栏进入「素材库」：显示全部 4 个真实素材，分段筛选计数为 全部 4 / 图像 1 / 视频 1 / 音频 1 / 3D 1；3D、音频、视频、图像分别以 3D 图示、真实 `<audio controls>`、真实 `<video controls>`、真实 `<img>` 预览；未使用时显示「未挂载到项目」。截图 `docs/screenshots/acceptance-assets.png`。
3. 在素材库对三份素材依次点「用于项目」→ 目标默认为已确认项目「本地模板验收：内容闭环清单」（`prj_ea1b0723dc1d`）→ 渠道「小红书图文」→「挂到发布包」。第一份素材挂载后弹窗出现「保存后需重新确认当前版本」；三份都成功（toast「素材已挂载到渠道。」）。素材库立即显示三张素材的使用位置 `小红书图文 · 本地模板验收：内容闭环清单`；侧栏内容待处理数从 1 变 2。截图 `docs/screenshots/acceptance-assets-bound.png`。
4. 从素材使用位置 chip 打开项目：状态变为「待确认」，旧确认已失效。渠道稿下方「渠道素材 3」显示图像首图（`首图 · 图像`）、音频、视频三行，可逐个移除或再点「添加素材」。截图 `docs/screenshots/acceptance-channel-assets.png`。
5. 点「确认通过」，在真实确认弹窗填写备注 `资产闭环复验：确认渠道稿与三份绑定素材（图像 / 音频 / 视频）。`，点「确认通过并锁定版本」；toast「已确认当前版本，可以导出。」。随后点「导出发布包」；toast「发布包已生成，可以下载。」。
6. 详情右栏「确认与导出」显示确认人 / 时间 / 备注、「发布包 v1 · 1 个渠道 · 3 个素材 · 刚刚」、「下载完整发布包」主按钮；列表为小红书图文 TXT 884 B + 图像 4,762,637 B + 音频 1,909,070 B + 视频 6,300,868 B + 发布清单 1,497 B。截图 `docs/screenshots/acceptance-asset-export.png`。
7. 点「下载完整发布包」，在真实 macOS 保存面板确认文件名 `export_a223a37e4a67-publish-pack.zip` 并保存到本机 `~/Downloads/`（未提交该 zip）。`unzip -t` 输出 `No errors detected in compressed data`。

## 2. 真实数据结果

项目 `prj_ea1b0723dc1d`《本地模板验收：内容闭环清单》为单渠道（`xiaohongshu`）。真实 profile 写入：

- `project.attachments` 三条（按添加顺序）：
  - `media_480a755f1231`（image，`media_480a755f1231.png`，4,762,637 B，添加于 02:00:42.003Z）
  - `media_eef8a52d1a20`（audio，`media_eef8a52d1a20.wav`，1,909,070 B，添加于 02:00:49.596Z）
  - `media_ecb3485a1e36`（video，`media_ecb3485a1e36.mp4`，6,300,868 B，添加于 02:00:56.979Z）
- 新确认：`by: 本地创作者`、`at: 2026-12-17T02:01:52.536Z`、`note: 资产闭环复验：确认渠道稿与三份绑定素材（图像 / 音频 / 视频）。`
- 新导出：`export_a223a37e4a67`（project 版本 1），`createdAt: 2026-12-17T02:02:02.683Z`；`publishFiles` 2 项、`mediaFiles` 3 项（`key` 为 `xiaohongshu:media_...`）。旧导出 `export_3c57eba84cbf`（v2）与 `export_0033e7315bd0`（v1，无 `publishFiles`）保留，没有被覆盖。
- 真实 profile 中 `prj_2abcc32eaa9e`《把复杂工作做简单》仍是上一轮的 exported v2，未改动；本轮只对 `prj_ea1b0723dc1d` 做了绑定 / 确认 / 导出。

### 下载 ZIP 清单与 SHA-256

下载文件：`export_a223a37e4a67-publish-pack.zip`，**12,984,603 B**，SHA-256 `d97509b970c17fa7983240932a6e5901d46c2394df74df35157a0abe5e0d58a8`。

| ZIP 条目 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `export_a223a37e4a67-manifest.txt` | 1,497 | `262612dd7830aa10afc2b51e9faced5f6b4fbdf7a93f3614de1ba7f62455f40c` |
| `export_a223a37e4a67-xiaohongshu.txt` | 884 | `494e8afbeafc998c9bc797bf466e3cf545a9959926a0aba77cd60d88398be8df` |
| `export_a223a37e4a67-xiaohongshu-01-media_480a755f1231.png` | 4,762,637 | `9e10d257e67eb6c8e275db7a992ec8e73800dc35346c390cf9945c8414312e16` |
| `export_a223a37e4a67-xiaohongshu-02-media_eef8a52d1a20.wav` | 1,909,070 | `c8e6e5e0dac1d76577105be93303f0bbe7b7b12e1b3bea051536f9e16eb66af1` |
| `export_a223a37e4a67-xiaohongshu-03-media_ecb3485a1e36.mp4` | 6,300,868 | `34a7818607232b0efa30ed5bf6d9f10ce78887783729c50ee8fb7097c0238a95` |
| `export_a223a37e4a67.json` | 8,645 | `853429490a8592fa19d1de89bdc87fc2020eca643ac607976536e1a312f0e860` |

- 解压后的三份媒体与真实 profile `media/` 源文件的 SHA-256 逐项一致（上表三份媒体哈希即源文件哈希）；发布包是导出时快照副本。
- JSON `contentHash` 重算一致：`6938e1c5661c424f9d564cdd21d22f7b6b316cd3a791435bf90a57d23c7227c0`（`JSON.stringify(bundle 去掉 contentHash / generator)` 求 SHA-256）；`generator: studio-local-template-engine`。
- manifest 列出三条素材及其类型（图像 / 音频 / 视频），确认时间按北京时间写作 `2026-12-17 10:01`；TXT 含 `【标题】`、`【正文（含话题标签）】` 与确认备注。
- 本目录提交了小型文本证据（manifest / 渠道 TXT / JSON），完整 12.4 MiB ZIP 与 12.8 MiB 媒体原件留在真实 profile 与本机 Downloads，不提交仓库。可复算上表哈希。

## 3. 逐项判定与边界

- **对（正确性）**：素材库 → 挂载 → 旧确认失效 → 新确认 → 导出 → ZIP 下载的每一步都在真实窗口发生，并有真实 profile 与新导出记录作证。三份媒体原件哈希与 ZIP 条目逐字节一致；ZIP 六项完整（清单、TXT、三份素材、JSON），无多余未绑定素材。
- **好（体验）**：总览从「读状态的文字面板」变成可点的指标 / 五列看板 / 最近导出 ZIP；素材库能直接看到三份真实媒体的预览与使用位置；详情把素材托盘放在渠道稿下，首图与能力标签一目了然；右栏导出前只留确认信息与主按钮，没有长段解释。
- **待改进 / 已知限制**：素材角色只有「首个图像显示为首图」的视觉标识，不可手动调整封面 / 内文排序；3D 素材在素材库可预览但本次发布包未挂载 3D（避免验证包过大）；没有上传本地素材、裁切 / 转码、批量绑定、自动发布或平台排版校验。ZIP 为 stored 不压缩，导出大视频会增加磁盘占用；这是有意的无外部依赖实现。
- **尚未验证**：社交平台真实粘贴 / 发布效果、自动发布；窄屏 / 深色 / 键盘与读屏完整手测；非本机 DSH 版本；本轮未调用任何媒体生成模型，因此大额视频 / 3D 异步任务与素材绑定组合的等待态仍由自动化测试覆盖而非本轮截图覆盖。

## 4. 相关截图与自动化

- `docs/screenshots/acceptance-workbench.png` — 生产总览（含 ZIP 入口、旧版导出）
- `docs/screenshots/acceptance-assets.png` — 素材库四类预览与类型计数
- `docs/screenshots/acceptance-assets-bound.png` — 三份素材挂载后的使用位置
- `docs/screenshots/acceptance-channel-assets.png` — 详情渠道稿下方的渠道素材托盘
- `docs/screenshots/acceptance-asset-export.png` — 导出后的 ZIP / TXT / 三份素材下载与确认信息
- 自动化：`test/asset-loop.test.ts`（Host 校验、确认失效、复制、归档、缺失 / 失败）、`test/publish-archive.test.ts`（ZIP 结构 / CRC / 安全）、`test/client-content.test.tsx` / `test/client-media.test.tsx`（素材库、素材托盘、下载链接）、`test/server.test.ts`（HTTP 素材与 ZIP 路由）。

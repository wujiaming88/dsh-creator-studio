# 真实媒体调用证据（2026-12-17）

这组文件不是接口探索或手工假数据，而是 **Creator Studio 真实 DSH 窗口**中从初始媒体 Skill 点击「生成媒体」后，成功落盘并由系统工具校验的四类产物。模型调用由插件的 Host 媒体桥按火山方舟官方 REST 文档发起，凭据引用 `ARK_API_KEY` 由 DSH `credentials` 服务解析；没有密钥值进入仓库或这些记录。

## 一次真实运行

- 环境：DSH Desktop `0.3.0-rc.2`（macOS arm64，1512×874 points，简体中文），插件 `include:creator-studio` 由 `plugin_manager` 启用并应用。
- 入口：DSH 真实窗口 → 侧栏「自媒体工作台」→「Skill」→ 对应初始媒体 Skill →「生成媒体」→ 点击生成按钮；图像 / 音频等待同步返回，视频 / 3D 由弹窗的 `media.refresh` 自动轮询（真实界面出现过「正在生成…」再「生成完成」）。
- 时间：2026-12-17 01:19–01:26（Asia/Shanghai）。四类能力各一次，均写入真实 profile 的 `studio.json.media` 与 `media/`；没有调用未列出的模型，也没有把探针结果当作 UI 结果。
- 证据：下表产物文件都在本目录；`manifest.json` 是从真实 `StudioData` 记录生成的脱敏摘要（不含 endpoint / credentialRef 之外的凭据信息，不含源 URL 的签名参数）。真实窗口截图见 [`../../screenshots/`](../../screenshots/)：`skills-media.png`、`skill-media-image.png`、`skill-media-video.png`、`skill-media-audio.png`、`skill-media-3d.png`。

## 结果与校验

| 能力 | Skill / 模型 | 真实任务 / 记录 | 观察耗时* | 结果产物 | 字节 | SHA-256 |
| --- | --- | --- | ---: | --- | ---: | --- |
| 图像 | 图像生成 · Seedream 5.5 / `doubao-seedream-5-5-261028` | `media_480a755f1231` | 14.7 s | [seedream-cover.png](seedream-cover.png)，2496×1664 PNG | 4,762,637 | `9e10d257e67eb6c8e275db7a992ec8e73800dc35346c390cf9945c8414312e16` |
| 视频 | 视频生成 · Seedance 2.5 Flash / `doubao-seedance-2-5-flash-261115` | `cgt-20261217011942-7cwx9` → `media_ecb3485a1e36` | 49 s | [seedance-workspace.mp4](seedance-workspace.mp4)，H.264 1280×720 + AAC，5.056 s | 6,300,868 | `34a7818607232b0efa30ed5bf6d9f10ce78887783729c50ee8fb7097c0238a95` |
| 音频 | 音频生成 · Seed Audio 1.5 / `doubao-seed-audio-1-5-261128` | `media_eef8a52d1a20` | 32 s | [seed-audio-welcome.wav](seed-audio-welcome.wav)，2ch 44.1kHz Int16 PCM，10.701 s | 1,909,070 | `c8e6e5e0dac1d76577105be93303f0bbe7b7b12e1b3bea051536f9e16eb66af1` |
| 3D | 3D 生成 · Seed3D 2.0 / `doubao-seed3d-2-0-260328` | `cgt-20261217012156-7k4mj` → `media_5fcad41a9d78` | 268 s | [seed3d-workspace.zip](seed3d-workspace.zip)，ZIP 解压含 OBJ 56,874,328 B + MTL 680 B + `Material_0_diffuse.png` 5,676,439 B | 19,987,599 | `dc4b4f904efee5663cfd6273b0f17661d6cff7219f657b8ac96af5a1cd5473ff` |

\* 耗时是 CUA 从点击到真实窗口出现「生成完成」的观察秒数（约 1 s 轮询粒度，含 UI 轮询 / 抓取开销），只有单次样本，不是 SLA。`manifest.json` 中的 `recordCreatedAt` / `recordCompletedAt` 是 Host 写记录 / 完成记录的 ISO 时间，二者不包含提交请求本身的等待；例如 3D 从创建任务 01:21:56 到完成记录 01:26:23 是约 268 秒的服务端任务 + 下载时间。

### 提示词

- 图像：「极简编辑工作台，骨白色纸张与暖炭色桌面，侧上方自然光，克制的杂志静物摄影，无文字」
- 视频：「暖炭色编辑工作台特写，镜头缓慢横移，骨白纸页轻轻翻动，侧光掠过桌面，克制的电影质感」
- 音频：「用沉稳克制的中文女声朗读：好的内容，从一个清晰的判断开始。先写母稿，再按渠道重写，最后由你确认并导出。」
- 3D：参考图 URL（先前由 Seedream 5.5 真实生成的桌面静物图，公网签名地址不落仓库）；text content 固定为 `--subdivisionlevel medium --fileformat obj`，记录中显示默认说明「从参考图生成 3D 模型」。

### 复核命令与结果

- 图像：`sips -g pixelWidth -g pixelHeight -g format seedream-cover.png` → `2496 × 1664`，`png`。
- 视频：`ffprobe -v error -show_entries format=duration,size:stream=index,codec_name,codec_type,width,height -of default=nw=1 seedance-workspace.mp4` → H.264 + AAC，1280×720，`duration=5.056000`，`size=6300868`。
- 音频：`afinfo seed-audio-welcome.wav` → `2 ch, 44100 Hz, Int16`，`estimated duration: 10.701020 sec`；记录 usage `duration_ms: 10760`，UI 取整为 `10.8 秒`。
- 3D：`unzip -l seed3d-workspace.zip` → `pbr/mesh_textured_pbr.obj` 56,874,328 B、`pbr/mesh_textured_pbr.mtl` 680 B、`pbr/textures/Material_0_diffuse.png` 5,676,439 B，共三个文件，未压缩共 62,551,447 B；未在 3D 软件里做渲染质量评估。
- 四份文件 `shasum -a 256` 与上表一致；`manifest.json` 保存了记录级 `usage`、尺寸 / 时长、任务 ID、记录时间与观察耗时。

## 可复现的真实调用

1. 在 DSH 凭据中提供 `ARK_API_KEY` 的真实值（不要在聊天、仓库或命令日志里粘贴）；DSH Desktop 开发 / 验收 profile 已能解析该引用，实际调用成功。
2. 构建并启用本插件，打开 Creator Studio → Skill，选择四个带「初始媒体」标记的 Skill 之一。
3. 点「生成媒体」；图像 / 音频同步生成并下载，视频 / 3D 可观察 pending → 完成。真实调用会消耗火山方舟额度并产生费用；3D 需要公网可访问的参考图 URL。
4. 产物位置：`studio.json` 的同级 `media/`；`GET /creator-studio/api/media/:id` 返回原始字节。录制新证据时先确认 profile 与凭据引用，不要把 DSH 侧栏或签名 URL 写进截图 / 文档。

## 边界

这些是四个初始 Skills 固定接口与固定参数的真实成功样本；不代表任意模型、任意参数、图生视频、参考图编辑、批量生成或任何供应商都可用。视频 / 3D 的失败、取消、重试、跨机器延迟与费用账单没有在此证据集中；相应错误路径由自动化测试覆盖。此目录没有、也不应添加任何 API 密钥、账号信息或带签名的完整媒体 URL。

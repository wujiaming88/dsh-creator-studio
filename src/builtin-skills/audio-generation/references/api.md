# Seed-Audio 1.5 请求与约束（creator_studio_audio_generate）

核对日期：2026-12-18。官方文档：[音频生成 API](https://docs.volcengine.com/docs/82379/2862272)、[Seed-Audio-1.5 教程](https://docs.volcengine.com/docs/82379/2862262)。

## 宿主替你处理的部分

- **模型**：从 DSH 已配置的 Ark 模型目录选择 `doubao-seed-audio-1-5-*`（当前为 `doubao-seed-audio-1-5-261128`）；`request` 不允许 `model`。
- **凭据与端点**：经 DSH 凭据服务取 `ARK_API_KEY`，调用 `POST https://ark.cn-beijing.volces.com/api/v3/contents/generations`（同步）。不要自己接触密钥或 HTTP。
- **本地素材**：`content[].audio_url.url` 的本地的 wav / mp3 与 `content[].image_url.url` 的本地的图片会被工具读取并转为 Data URI；`video_url` 不支持本地直传（需 HTTP(S) URL / TOS URI）；`speaker://`、`file://` 保持原样。
- **产出**：写入当前会话 `outputs/audio/<时间>-<随机>/`；工具下载 `content.audios[]`、可选字幕与视频，保存 `response.json` / `manifest.json` 并返回 `files`、`outDir`。

## content 四类任务（互斥，不能混用）

1. **文生音频**：只放 1 条 `{ "type": "text", "text": "..." }`。
2. **多模态参考生音频**：必须有 1 条 `text`；素材可为 0–6 段 `audio_url`（`role: "reference_audio"`）、或 1 张 `image_url`（`role: "reference_image"`）、或 1 段 `video_url`（`role: "reference_video"`）、或音频 + 视频。**图片不能与音频或视频同时传入**。
3. **音频分轨**：必须有 1 条 `text` 与恰好 1 段 `audio_url`（`role: "separate_audio"`）；不可带音色 ID、图片或视频。提示词描述如何拆分 / 合并，最多 6 条音轨。
4. **视频翻配**：`content` 只能有 1 段 `video_url`（`role: "dubbing_video"`），**不能传 text、图片或音频**；`dubbing_config.target_language` 必填；自动翻译配音或按 `custom_subtitle` 的字幕配音。

### 输入限制（官方）

- 文本：1 条，最长 10,000 字符；超过部分自动截断。文生 / 参考 / 分轨必填；视频翻配不支持。
- 参考音频：单个 2–30 秒，最多 6 段（含音色 ID），总时长 ≤180 秒，单个文件 ≤15 MB；格式 wav / mp3。
- 音频分轨：待分轨 2–360 秒，单个 ≤90 MB；只支持 1 段。
- 参考图片：1 张，比例 `[0.4, 2.5]`、宽高 300–6000 px、单个 ≤10 MB；支持 jpeg / png / webp / bmp / tiff / gif / heic / heif。
- 参考视频 / 待翻配视频：1 段，mp4 / mov，360p–1080p，4–360 秒，宽高比 `[0.4, 2.5]`，总像素 480×360 至 2206×946，帧率 12–60；公网 URL ≤200 MB（TOS ≤1 GB）。
- 请求体整体上限 128 MB；大素材优先用 URL，避免 Base64 撑爆请求。

## 其他 request 字段

- `audio_config`：`loudness_rate`（-50–100，默认 0）、`pitch_rate`（-12–12，默认 0）、`speech_rate`（-50–100，默认 0）、`sample_rate`（wav/mp3/pcm 默认 44100，可选 8000 / 16000 / 24000 / 32000 / 44100 / 48000；ogg_opus 只能 48000 且为默认）。**视频翻配与音频分轨不支持前三个 rate 参数**，传入会报错。
- `dubbing_config`（仅视频翻配）：`target_language` 必填，支持 30 种语言（zh、en、ja、ko、de、fr、es-ES、es-MX、pt-BR、pt-PT、th、id、vi、ms、fil、it、ru、nl、pl、tr、sv、ar、fi、da、no、cs、hu、el、ro、hi）。`custom_subtitle: { format: "srt", url }` 可传公网 / TOS 的 SRT，此时跳过翻译，模型不改写字幕或时间轴；与 `glossaries` 互斥。`glossaries` 最多 20 个词对（术语词 source ≠ target；热词 source = target）。`dialogue_enhancement` 为 off / low / medium / high。
- `include`：可选 `video_url`、`subtitles.srt`、`subtitles.jsonl`、`subtitles_source.srt`、`subtitles_source.jsonl`。支持范围：`video_url` 仅参考视频生音频与视频翻配；`subtitles.*` 文生、参考生音频、视频翻配支持；`subtitles_source.*` 仅视频翻配支持。使用外部字幕的翻配任务不会返回字幕。
- `output_format`：wav（默认）/ mp3 / pcm / ogg_opus。`watermark`：默认 false；true 会在音频末尾加节奏标识。

## 输出与失败处理

- 同步响应主要看 `content.audios[]`（每项 `url`、`description`、`type`: speaker / sfx / bgm / composite）、`content.subtitles[]`、`content.subtitles_source[]`、`content.video_url`、`output_format`、`usage.duration_ms` / `final_duration_ms`、`id`。工具会下载全部实际存在的产物，不能只取第一条音频。
- 文件名：`audio-01.<ext>` 等、`subtitle-01.srt` / `.jsonl`、`source-subtitle-*`、`video.mp4`。完整响应保存在 `response.json`，`manifest.json` 记录本地映射。
- 生成 URL 约 24 小时有效、最多下载 100 次；工具会立即下载。`error.code` / `message` 表示业务错误；常见错误包括任务互斥、输入时长 / 大小、音频格式或参数不支持。
- 生成失败时先读错误信息修改请求；网络中断不要自动重试付费 POST（结果可能已产生）。`MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`：提示用户在 DSH 模型设置中配置 `doubao-seed-audio-1-5-*` 与 Ark Key，不改用其他密钥或自行 curl。

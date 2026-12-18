---
name: audio-generation
description: 使用 DSH 中配置的 Seed-Audio 1.5（doubao-seed-audio-1-5）生成完整音频、参考音频 / 图片 / 视频生音频、音频分轨与视频翻配。创作中需要生成语音、对白、环境声、音效、配乐或配音时使用；通过 creator_studio_audio_generate 同步调用。
---

# 音频生成（Seed-Audio 1.5）

本 Skill 负责「把声音意图变成一次正确的音频生成」。调用入口是 DSH 工具 `creator_studio_audio_generate`；工具使用 **DSH 模型目录里已配置的 `doubao-seed-audio-1-5-*` 模型**，并通过 **DSH 凭据服务**读取 Ark API Key。不要自己 curl、不要写脚本读密钥、不要在 request 里传 `model`。

## 何时使用与模型能力

当你需要生成一段可控的**人声对白、旁白、环境声、音效、背景音乐**或它们的组合时使用本 Skill；音频生视频、纯音乐大模型等不是本 Skill 的范围。Seed-Audio 1.5 是同步接口，一次调用直接返回音频（和可选字幕 / 视频）。它支持四类互斥任务：

| 意图 | content 组合 | 关键点 |
| --- | --- | --- |
| 文生音频 | 1 条 `text` | 用自然语言写声音；写清说话人、语气、内容、环境声、音乐与时间顺序 |
| 参考生音频 | `text` + 0–6 段 `audio_url`（`role: "reference_audio"`），或 + 1 张 `image_url`（`role: "reference_image"`），或 + 1 段 `video_url`（`role: "reference_video"`），或音频 + 视频 | 图片不能与音频 / 视频同时出现；`text` 必填 |
| 音频分轨 | `text` + 恰好 1 段 `audio_url`（`role: "separate_audio"`） | 用提示词说明拆出哪些轨、合并哪些轨、各自保留什么；最多 6 条音轨 |
| 视频翻配 | 恰好 1 段 `video_url`（`role: "dubbing_video"`），**不要 text**，配 `dubbing_config` | 自动翻译并配音（`target_language`），或传 `custom_subtitle` 按指定字幕配音；可选返回字幕 / 视频 |

- `audio_url.url` 可为 HTTP(S) URL、Data URI 或本地 wav / mp3 路径（工具转为 Data URI）；也可用平台预置音色 `speaker://…` 或自有 `file://…`（需用户已知并授权）。
- 分段参考：音频单个 2–30 秒、最多 6 段（含音色 ID）、总时长不超过 180 秒；音频分轨 2–360 秒。本地音频 ≤ 15 MB（分轨 ≤ 90 MB）；大文件请用 URL。
- 参考视频只接受 HTTP(S) URL 或 TOS URI，本地视频请先上传；图片 / 音频本地路径可直接写。

## request 字段

| 字段 | 说明 |
| --- | --- |
| `content` | 必填的非空数组；元素为 `text`、`audio_url`、`image_url`、`video_url`，媒体元素带 `role`。 |
| `audio_config` | 可选：`loudness_rate`（-50–100，默认 0）、`pitch_rate`（-12–12）、`speech_rate`（-50–100）、`sample_rate`（wav/mp3/pcm 默认 44100，可选 8000 / 16000 / 24000 / 32000 / 44100 / 48000；ogg_opus 仅 48000）。视频翻配 / 音频分轨不支持前三项。 |
| `dubbing_config` | 仅视频翻配：`target_language` 必填（如 `zh`、`en`、`ja`、`ko` 等 30 种）；可选 `custom_subtitle: { format: "srt", url }`（与 `glossaries` 互斥）、`glossaries`、`dialogue_enhancement`（`off` / `low` / `medium` / `high`）。不能传 `text`。 |
| `include` | 可选附加产物：`video_url`、`subtitles.srt`、`subtitles.jsonl`、`subtitles_source.srt`、`subtitles_source.jsonl`；不是所有任务类型都支持。 |
| `output_format` | `wav`（默认）、`mp3`、`pcm`、`ogg_opus`。 |
| `watermark` | 布尔，默认 `false`。 |

`request` 只能包含以上字段，不能包含 `model`。默认值由官方接口生效；一般口播 / 配音建议明确 `output_format: "mp3"` 便于分发，需要无损后期时用 `wav`。

## 调用示例

生成一段口播配音：

```json
{
  "request": {
    "content": [
      { "type": "text", "text": "女声，清晰自然、语速稍慢地说：给 AI 派活，先写清不做什么，再写要做什么。背景是轻微的低频环境声，不加音乐。" }
    ],
    "output_format": "mp3"
  }
}
```

带参考音色并返回字幕：

```json
{
  "request": {
    "content": [
      { "type": "text", "text": "男声，语气克制地说：这件事最重要的，不是更快出稿，而是少一次返工。" },
      { "type": "audio_url", "audio_url": { "url": "/absolute/path/voice-ref.wav" }, "role": "reference_audio" }
    ],
    "include": ["subtitles.srt"],
    "output_format": "mp3"
  }
}
```

视频翻配（自动翻译成英文并加字幕）：

```json
{
  "request": {
    "content": [
      { "type": "video_url", "video_url": { "url": "https://example.com/input.mp4" }, "role": "dubbing_video" }
    ],
    "dubbing_config": { "target_language": "en" },
    "include": ["subtitles.srt", "video_url"],
    "output_format": "wav"
  }
}
```

## 写提示词与交付

- 把声音当作一幕来写：谁在说话、声音年龄 / 性别 / 气质、情绪与语速、逐句台词（用引号）、环境声、动作音效、音乐何时进入与退出、时间点。有明确时间要求时写时间轴；不要只写「高级感」「电影感」。
- 多说话人时给每个说话人明确名称与声音特征，并保持称谓一致。用户已有台词时原样保留，不擅自改词；长台词注意时长与字数的可行性。
- 详细写法、分轨与翻配的取舍见 [声音提示词指南](references/prompt-guide.md)；完整字段和时长 / 格式限制见 [API 与约束](references/api.md)。
- 成功时工具保存 `outputs/audio/<时间>-<随机>/` 下的 `audio-01.<ext>`（分轨可能多条）、可选 `subtitle-*.srt/jsonl`、`source-subtitle-*`、`video.mp4`；并保存 `manifest.json` 与 `response.json`。返回的 `files` 是绝对路径，交付时使用它。
- 生成后尽量试听（有播放能力时）并核对：音量、语速与情绪、读音、是否漏词 / 重复、声道与时长、字幕与音频是否对齐。没有试听能力就如实说明只检查了文件。
- 工具报 `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING` 时告诉用户在 DSH 模型设置中配置 `doubao-seed-audio-1-5-*` 与 Ark Key；报 `MEDIA_API_ERROR` 时读错误信息修正请求，不编造成功。已经提交的请求如果网络中断，结果未知；不要自动再次付费提交，先检查 `outDir` 和保存的 `response.json`。

官方依据（已核对 2026-12-18）：[音频生成 API](https://docs.volcengine.com/docs/82379/2862272)、[Seed-Audio-1.5 教程](https://docs.volcengine.com/docs/82379/2862262)、[提示词指南](https://docs.volcengine.com/docs/82379/2862263)。

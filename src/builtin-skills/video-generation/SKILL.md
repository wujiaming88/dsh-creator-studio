---
name: video-generation
description: 使用 DSH 中配置的 Seedance 2.5 flash（doubao-seedance-2-5-flash）生成、编辑或延长视频，支持文生视频、首帧 / 首尾帧、图片视频音频参考与音画同步。创作中需要生成视频时使用；通过 creator_studio_video_generate 创建并轮询任务。
---

# 视频生成（Seedance 2.5 flash）

本 Skill 负责把视频意图变成一次正确的异步生成任务。调用入口是 DSH 工具 `creator_studio_video_generate`；工具使用 **DSH 模型目录里已配置的 `doubao-seedance-2-5-flash-*` 模型**，并通过 **DSH 凭据服务**读取 Ark API Key。不要自己 curl、不要把模型密钥写进 prompt 或脚本，也不要传 `model`。

## 调用方式（异步）

视频生成需要时间。工具分两步：

1. **创建**：`creator_studio_video_generate`，`action: "create"`，传 `request`（Seedance 2.5 flash 官方请求体去掉 `model`）。工具立即返回 `taskId`、`status`、`outDir`；这时还没有视频。
2. **等待 / 查询**：用同一 `taskId` 调 `action: "wait"`（可带 `waitSeconds`，默认 20、最多 25 秒）或 `action: "get"`。每次 `wait` 最多等一小会儿；状态仍是 `queued` / `running` 就继续用同一 `taskId` 再调用。任务成功时工具会自动下载 `video.<扩展名>` 与可选的 `last-frame.jpg`，并写入 `manifest.json`。

- **不要为同一个创意重复调用 `create`**：创建超时或响应没有 `taskId` 时结果未知，先让用户查看方舟控制台或等待核对，不要盲目再提交付费任务。
- 本地等待超时不会取消远端任务；下次用同一个 `taskId` 继续查询即可。任务一般保留 7 天，产物 URL 24 小时内有效；工具成功时会立即下载。
- 当返回 `status: "succeeded"`、有本地文件且文件非空，才算技术交付成功。继续检查时长、画面、声音与台词；仅 `succeeded` 不代表内容符合需求。

## 模型能力与参数

当前 DSH 配置的是 **Seedance 2.5 flash**（比 Seedance 2.5 更轻量），请勿按 2.5 的标准版上限写请求：

- 参考图片 **0–10 张**，参考视频 **0–5 个**，参考音频 **0–5 段**。
- `resolution`：`480p` 或 `720p`（默认 `720p`；**不支持 1080p / 4K**）。
- 时长：`duration` 为 `-1`（由模型选择）或 `4–30` 秒的整数；为避免不可控的时长 / 费用，用户未指定时有声视频默认建议写 `duration: 5`。**编辑任务必须 `-1`**。
- `ratio`：`16:9`、`4:3`、`1:1`、`3:4`、`9:16`、`21:9` 或 `adaptive`。竖屏社媒常用 `9:16`，横屏常用 `16:9`。
- `generate_audio` 默认 `true`（同步人声 / 音效 / 背景音）；`watermark` 默认 `false`；`output_format` 为 `mp4`（默认，兼容性最好）或 `mov`（调色 / 编辑用）；`return_last_frame` 默认 `false`。
- 普通新建视频推荐默认：`resolution: "720p"`、`duration: 5`、`generate_audio: true`、`output_format: "mp4"`，按平台选画幅。

## content 与任务类型

`content` 是官方数组，按输入顺序给素材编号（`@图片1`、`@视频1`、`@音频1`）。本地图片、音频路径可以直接写进 `image_url.url` / `audio_url.url`，工具会转成 Data URI；**本地视频不能直接传**，请用公网 URL 或已授权的 `asset://` 素材。

| 意图 | content 写法 | 关键约束 |
| --- | --- | --- |
| 文生视频 | 一条 `{ "type": "text", "text": "..." }` | 写清主体、动作、镜头、环境与声音（对白放引号里） |
| 让一张图动起来 / 从首帧开始 | `text` + `{ "type": "image_url", "image_url": { "url": "..." }, "role": "first_frame" }` | `ratio: "adaptive"` |
| 图 A 过渡到图 B | 再加 `role: "last_frame"` 的第二张图 | 首帧必填；不能和 `reference_*` 混用；`ratio: "adaptive"` |
| 参考人物 / 产品 / 风格 / 动作 / 声音，或改已有视频 | `reference_image` / `reference_video` / `reference_audio`，并设 `omni_reference_task_type: "reference" \| "edit" \| "extend"` | 参考类可指定画幅；严格首尾帧模式不能混用参考素材 |
| 编辑已有视频画面或声音 | 至少一个 `reference_video`，`omni_reference_task_type: "edit"` | `ratio: "adaptive"`、`duration: -1`；在提示词里写清改什么、保留什么 |
| 向前或向后延长视频 | `reference_video`，`omni_reference_task_type: "extend"` | `ratio: "adaptive"`；说明方向、目标与时长含义 |

多张参考图时，在提示词中说明每张图提供什么（`@图片1 是产品，@图片2 是风格`）；不要把多张参考图误当首尾帧。官方不支持直接输入普通真人人脸参考图 / 视频；涉及时只用官方允许的授权素材或本账号原有生成产物，不要试图规避。

## 调用示例

文生视频（竖屏 5 秒）：

```json
{
  "action": "create",
  "request": {
    "content": [
      { "type": "text", "text": "清晨的厨房，一只手把刚烤好的吐司放到木盘上，镜头缓慢推近，阳光从窗边照进来，轻柔环境声，无对白" }
    ],
    "resolution": "720p",
    "ratio": "9:16",
    "duration": 5,
    "generate_audio": true,
    "output_format": "mp4"
  }
}
```

首帧生成：

```json
{
  "action": "create",
  "request": {
    "content": [
      { "type": "text", "text": "让画面里的纸船沿溪水向前漂，镜头跟随，水流声渐强" },
      { "type": "image_url", "image_url": { "url": "/absolute/path/boat.png" }, "role": "first_frame" }
    ],
    "resolution": "720p",
    "ratio": "adaptive",
    "duration": 5,
    "generate_audio": true
  }
}
```

创建后，再用返回的 `taskId` 调用：

```json
{ "action": "wait", "taskId": "<创建时返回的 taskId>", "waitSeconds": 20 }
```

## 写提示词与验收

- 提示词是给视频导演的简报：**谁 / 什么 + 动作 + 镜头语言 + 环境 / 光线 + 声音**。有对白时逐句放在引号中，不要只写「人物开心地聊天」。
- 用户给了具体台词、镜头顺序或风格时照着写，不添加未暗示的品牌、人物、数据或承诺。分镜复杂时先读 [视频提示词指南](references/prompt-guide.md)；完整字段、各模式约束与失败处理见 [API 与约束](references/api.md)。
- 交付前检查本地文件：若环境有 `ffprobe`，查看时长、尺寸、帧率与音轨；无法播放时不要用签名或文件存在冒充内容已经可看。播放抽查开头 / 中间 / 结尾的画面连贯性、音画同步与对白。
- 任务失败、模型审核拒绝或超时：如实告诉用户状态与 `error.code` / `message`；不要自动重复付费提交，先修订请求或向用户确认。

官方依据（已核对 2026-12-18）：[创建视频生成任务](https://docs.volcengine.com/docs/82379/1520757)、[Doubao-Seedance-2.5 系列教程](https://docs.volcengine.com/docs/82379/2607688)。

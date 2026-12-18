# Seedance 2.5 flash 请求与约束（creator_studio_video_generate）

核对日期：2026-12-18。官方文档：[创建视频生成任务](https://docs.volcengine.com/docs/82379/1520757)、[Doubao-Seedance-2.5 系列教程](https://docs.volcengine.com/docs/82379/2607688)。

## 宿主替你处理的部分

- **模型**：工具从 DSH 已配置的 Ark 模型目录中选择 `doubao-seedance-2-5-flash-*`（当前为 `doubao-seedance-2-5-flash-261115`）；`request` 中不允许 `model`。如果 DSH 只配置了标准版 `doubao-seedance-2-5-*` 而没有 flash，工具会提示模型不可用；不要自行降级成别的模型。
- **凭据与端点**：通过 DSH 凭据服务取 `ARK_API_KEY`，调用 Ark 的 `POST /api/v3/contents/generations/tasks` 与 `GET /api/v3/contents/generations/tasks/{id}`。智能体不直接请求、不接触密钥。
- **素材**：`content[].image_url.url` 与 `content[].audio_url.url` 可为本地路径（工具转成 Data URI）、HTTP(S) URL 或官方支持的 Data URI；**本地视频**不自动编码，必须给公网 URL 或官方支持的 `asset://`。本地图片 ≤ 30 MB、音频 ≤ 15 MB 由工具做基础检查，服务端做最终校验。
- **任务保存**：创建成功后，原始请求与响应保存在 `<cwd>/outputs/video/<taskId>/task.json`；成功并下载后保存 `manifest.json`、`video.<ext>`，有尾帧时另有 `last-frame.jpg`。`outDir` 从任务 id 推导，不随每次调用改变。

## 动作与非阻塞等待

| action | 必填 | 行为 |
| --- | --- | --- |
| `create` | `request` | 创建任务并立即返回 `taskId`，不等待生成。 |
| `wait` | `taskId`、可选 `waitSeconds`（1–25，默认 20） | 轮询到成功 / 终态或本地超时；成功时自动下载。超时只返回当前状态，**不取消远端任务**。 |
| `get` | `taskId` | 查询一次；成功也会自动下载。 |

创建响应缺 `id` 或网络中断时，结果未知：不要自动重新 `create`。先用已知任务 id 查询（或让用户在方舟控制台核对）。失败 / 取消 / 过期任务会返回 `status` 与 `error`。

## request 字段（官方请求体去掉 model）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `content` | object[] | 必填、非空。元素为 `text`（`text` 非空）、`image_url`、`video_url`、`audio_url`；媒体元素必须有 `role`。 |
| `omni_reference_task_type` | string | `auto`（默认）/ `reference` / `edit` / `extend`。 |
| `resolution` | string | flash 仅支持 `480p`、`720p`，默认 `720p`。 |
| `ratio` | string | `16:9` / `4:3` / `1:1` / `3:4` / `9:16` / `21:9` / `adaptive`。首尾帧、edit、extend 必须 `adaptive`。 |
| `duration` | integer | `-1`（模型自动选）或 `4–30`；默认 `-1`。edit 必须 `-1`。 |
| `generate_audio` | boolean | 默认 `true`；是否生成同步音频。 |
| `watermark` | boolean | 默认 `false`；是否添加 AI 生成水印。 |
| `output_format` | string | `mp4`（默认）或 `mov`。 |
| `return_last_frame` | boolean | 默认 `false`；返回尾帧，供下一段续接。 |
| `tools` | array | 仅支持 `[{"type":"web_search"}]`，且只适用于纯文本输入。实际是否搜索看用量 `usage.tool_usage.web_search`；不保证执行搜索。 |
| `callback_url` | string | 可选 HTTP(S) 回调地址；工具不自动部署接收服务。 |
| `execution_expires_after` | integer | 3600–259200 秒。 |
| `priority` | integer | 0–9。 |
| `safety_identifier` | string | 不超过 64 字符的可打印 ASCII 标识。 |
| `service_tier` | string | 本 Skill 只使用 `default`。 |

## content 素材角色

- **text**：`{ "type": "text", "text": "..." }`。文本提示词与素材可按任意顺序放；最多 1 条文本？以官方为准（通常 1 条）。
- **image_url**：`role` 为 `first_frame`、`last_frame` 或 `reference_image`。首尾帧各最多 1 张，`last_frame` 必须搭配 `first_frame`；首帧 / 首尾帧模式不能和 `reference_*` 混用。参考图上限：flash 为 **10** 张。
- **video_url**：`role` 只能是 `reference_video`，最多 **5** 个。不能传本地文件，需公网 URL / `asset://`。
- **audio_url**：`role` 只能是 `reference_audio`，最多 **5** 段（可仅以音频 + 文字生成）；本地支持 wav / mp3。
- 不给 `role` 时工具把 `image_url` 视为 `first_frame`、`video_url` 视为 `reference_video`、`audio_url` 视为 `reference_audio`；建议总是显式写出。

## 模式互斥（官方硬约束）

- 首帧 / 首尾帧模式：`ratio: "adaptive"`。如果用户既要严格首尾帧又要其他参考，先说明冲突并确认优先目标。
- `edit`：至少 1 个 `reference_video`；`ratio: "adaptive"`、`duration: -1`。待编辑视频时长官方要求 4–30 秒，由服务端判定。
- `extend`：至少 1 个 `reference_video`；`ratio: "adaptive"`。
- `reference`：可自由选宽高比 / 时长。
- `auto`：由模型判定；混合意图容易触发 `TaskTypeMismatch`。复杂场景请读 `references/prompt-guide.md`，必要时先向用户确认优先目标。

## 输出与失败处理

- 成功任务响应包含 `id`、`model`、`status`、`content.video_url`、可能的 `content.last_frame_url`、`usage` 等；工具保存完整任务 JSON 到 `response.json`（含签名 URL）与 `manifest.json`。URL 有效期约 24 小时、任务约保留 7 天，及时下载。
- 成功不等于质量通过：用可用播放器 / `ffprobe` 检查文件；无播放器时至少确认非空并如实说明未做画面检查。
- API 错误见 `error.code` / `message`；`InvalidParameter.TaskTypeMismatch` / `TaskTypeConstraint` 表示模式与参数或提示词不一致，修改后确认；不要自动循环提交。认证 / 余额 / 限流 / 内容审核等错误不能靠重试解决。
- `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`：向用户说明需在 DSH 模型设置中配置 `doubao-seedance-2-5-flash-*` 和 Ark Key；不要改用其他密钥名或自己发请求。
- 以上基于当前 DSH 的 flash 模型；不要套用标准版 2.5 的 1080p / 4K 或 30 张参考图等上限。

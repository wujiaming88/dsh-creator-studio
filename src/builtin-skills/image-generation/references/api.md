# Seedream 5.5 请求与约束（creator_studio_image_generate）

核对日期：2026-12-18。官方文档：[图片生成 API](https://docs.volcengine.com/docs/82379/1541523)、[Seedream 5.5 教程](https://docs.volcengine.com/docs/82379/2833740)。

## 宿主替你处理的部分

- **模型**：工具从 DSH 已配置的 Ark 模型目录中选择 `doubao-seedream-5-5-*`（当前为 `doubao-seedream-5-5-261028`）；`request` 里不能出现 `model`。
- **凭据与端点**：工具通过 DSH 的凭据服务取 `ARK_API_KEY`，调用 `POST https://ark.cn-beijing.volces.com/api/v3/images/generations`；你不要自己发请求或接触密钥。
- **默认值**：文生图 / 编辑默认 `size: "2K"`、`output_format: "png"`、`background: "auto"`、`response_format: "url"`、`watermark: false`；并向官方请求附加 `optimize_prompt_options: { "mode": "standard" }`。图层拆分默认 `size: "auto"`，不带 `background`。显式传入的值优先。
- **本地素材**：`image` 中本地路径会由工具读取并转成 Data URI；也支持 HTTP(S) URL 与 Data URI。本地输入单张不超过 30 MB。

## request 字段

| 字段 | 类型 | 规则 |
| --- | --- | --- |
| `prompt` | string | 文生图 / 编辑必填且非空；图层拆分可省略。 |
| `image` | string \| string[] | 文生图不传；编辑 1–10 张；图层拆分恰好 1 张 PNG / JPEG。按顺序作为图 1、图 2…。 |
| `size` | string | 文生图 / 编辑：`1K`、`1.5K`、`2K` 或 `WIDTHxHEIGHT`（宽高均 1–6 位正整数；输出像素总数 921,600–4,624,220，宽高比 1/16–16）。图层拆分：`auto`、`1K`、`1.5K`、`2K`。 |
| `layer_decomposition` | boolean | 默认 `false`；设为 `true` 进入图层拆分。 |
| `layer_decomposition_options.max_images` | integer | 仅在图层拆分时；2–100（**含底图**，不是图层数），默认 30。 |
| `layer_decomposition_options.text_recognition` | boolean | 仅在图层拆分时；默认 `false`；为 `true` 时返回规整文字的 OCR 信息。 |
| `output_format` | string | `jpeg` 或 `png`；默认 `png`。透明背景必须用 `png`。JPEG 适合照片，PNG 适合透明素材、图层与无损设计稿。 |
| `background` | string | `auto` / `opaque` / `transparent`；默认 `auto`；图层拆分不接受此字段。明确要透明素材时用 `transparent` + PNG；要实底时用 `opaque`。 |
| `response_format` | string | `url`（默认）或 `b64_json`；一般不用改。 |
| `watermark` | boolean | 默认 `false`；只有用户明确要求水印时传 `true`。 |
| `optimize_prompt_options` | object | 只支持 `{ "mode": "standard" }`；不传时工具使用默认值。 |

不允许的额外字段会被工具拒绝；不要添加 `sequential_image_generation`、`seed` 等不适用于 Seedream 5.5 的字段。

## 输入与结果

- 输入图片官方格式：JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC、HEIF（图层拆分仅 JPEG / PNG）。官方约束：宽高均需大于 14 px；像素总数至少 196，最大 3600 万（图层拆分至少 262,144）；宽高比 `[1/16, 16]`。工具只做基本路径 / 大小检查，服务端会做最终校验。
- 响应 `data[]` 中可能有 `url` 或 `b64_json`；工具会把每一项分别保存成 `image-01.<ext>` 等文件，写入 `manifest.json`，并返回 `files`、`outDir`、`kind: "image"`、`model`。图层拆分有多张输出，不能只拿第一张。
- 官方返回的图片 URL 仅 24 小时有效；工具已即时下载。部分下载失败时，工具会报错并保留已下载文件；不要因此重新提交付费生成，先检查 `outDir`。
- 真实图片文件需可解码才可交付。确认你实际看到了图片（主体、文字、构图、透明背景、图层还原）。工具成功不等于画面符合需求。

## 失败与边界

- `MEDIA_MODEL_UNAVAILABLE`：DSH 模型目录没有 `doubao-seedream-5-5-*`；告诉用户先在 DSH 模型设置中配置，不要擅自换模型或自己 curl。
- `MEDIA_AUTH_MISSING`：DSH 没有可用的 Ark API Key；告诉用户在 DSH 模型设置中配置，不要把密钥发到对话里。
- `MEDIA_API_ERROR`：火山方舟返回错误；读 `code` / `message` 后修正请求。认证、限流、余额、内容审核等错误不要用重复提交来赌成功。
- 网络中断或超时代表上游结果未知：不要自动重发同一个付费 POST。检查工具返回的 `outDir`；如网络已恢复但确实没有产物，再告诉用户当前状态并请其决定是否重试。
- 官方文档已说明的能力边界：Seedream 5.5 生成单图，不支持 `sequential_image_generation` 组图输出；不要承诺组图或逐像素一致的图层还原。图层拆分遇到任意图层失败会整单报错。
- 涉及真实人物、品牌、作品、图内文字时，只用用户提供或有权使用的素材；不编造事实与出处。

# Seed3D 2.0 请求与约束（creator_studio_3d_generate）

核对日期：2026-12-18。官方文档：[创建 3D 生成任务 API](https://docs.volcengine.com/docs/82379/1856293)、[查询 3D 生成任务 API](https://docs.volcengine.com/docs/82379/1860231)。

## 宿主替你处理的部分

- **模型**：从 DSH 已配置的 Ark 模型目录选择 `doubao-seed3d-2-0-*`（当前为 `doubao-seed3d-2-0-260328`）；`request` 中不能出现 `model`。
- **凭据与端点**：经 DSH 凭据服务取 `ARK_API_KEY`，调用 `POST https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks` 与 `GET …/tasks/{id}`；不要自己发请求或读密钥。
- **本地图片**：`content[].image_url.url` 的本地路径由工具读取并转成 `data:image/<ext>;base64,...`；也支持公网 URL / 官方 Data URI。单张不超过 30 MB；官方格式 / 尺寸 / 比例校验由服务端完成。
- **文件**：输出保存在 `<cwd>/outputs/3d/<taskId>/`；创建后先存 `task.json`，成功时下载 `model.zip` 并保存 `manifest.json`、`response.json`。返回的 `files` 是绝对路径。

## 动作

| action | 必填 | 行为 |
| --- | --- | --- |
| `create` | `request` | 创建任务，立即返回 `taskId` 与 `status`；不等待生成。 |
| `wait` | `taskId`、可选 `waitSeconds`（1–25，默认 20） | 轮询至终态或本地超时；成功自动下载 `model.zip`。本地超时不会取消远端任务。 |
| `get` | `taskId` | 查询一次；成功也会下载。 |

任务 id 只保留约 7 天；`content.file_url` 的下载链接约 24 小时有效、之后会被清理，请及时下载。创建结果未知（网络中断 / 无 id）时不要盲目再次提交。

## request 字段

| 字段 | 类型 | 规则 |
| --- | --- | --- |
| `content` | object[] | 必填。**恰好 1 个 `image_url` 元素**；可附带 1 个 `text` 元素。只有文字不能生成 3D。 |
| `content[].type=image_url` | object | `image_url: { url }`；本地路径（工具转 Data URI）、公网 URL 或 Data URI。 |
| `content[].type=text` | object | 只支持写参数 `--subdivisionlevel <...> --fileformat <...>`；本工具更推荐用顶层字段，避免弱校验错误被静默忽略。 |
| `file_format` | string | `glb`（默认）/ `obj` / `usd` / `usdz`。 |
| `subdivision_level` | string | `high`（1,000,000 面）/ `medium`（默认，500,000 面）/ `low`（100,000 面）。 |

**不要用** `prompt`、`seed`、`generate_audio`、`resolution` 等图像 / 视频字段；这个模型不是文生 3D，也不接受自由提示词。`request` 只允许 `content`、`file_format`、`subdivision_level`。

## 输入图片官方要求

- 格式：`jpeg`、`png`、`webp`、`bmp`、`tiff`、`gif`。
- 宽高比（宽 / 高）：`[0.4, 2.5]`。
- 宽高长度：`[300, 6000]` px。
- 数量：1 张。
- 大小：单张 < 30 MB；请求体 ≤64 MB；大图尽量用 URL，不要塞 Base64。

## 响应与状态

- 创建响应：`{ "id": "<taskId>" }`（`id` 保存约 7 天）。
- 查询响应：`id`、`model`、`status`、`content.file_url`（成功时）、`created_at`、`updated_at`、`error: { code, message }`、`fileformat`、`subdivisionlevel`、`usage.completion_tokens` / `total_tokens`。
- `status`：`queued`（排队）、`running`（运行）、`succeeded`（成功）、`failed`（失败）、`cancelled`（取消）。只有 `succeeded` 才算完成；失败 / 取消 / 过期状态把错误原样告知用户。
- `content.file_url` 指向的是 **zip**；zip 内模型文件格式与请求的 `file_format` 一致（官方文档说明）。工具保存为 `model.zip`，不会自动解压；用 `unzip -l` / `unzip` 或用户现有工具处理。

## 失败与边界

- `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`：需在 DSH 模型设置中配置 `doubao-seed3d-2-0-*` 与 Ark Key；不要换用其他模型或自行发请求。
- 单图、清晰主体、完整轮廓是质量基础。不能因为请求成功就承诺细节完全还原或适合所有下游软件；交付前检查 zip 内容与文件格式，必要时请用户验证实际打开效果。
- 生成失败或审核拒绝时先读错误；不要用重复提交碰运气。若已在 `outDir` 收到 `model.zip`，先从本地检查，不要重新生成。

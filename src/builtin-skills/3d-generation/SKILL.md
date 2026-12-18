---
name: 3d-generation
description: 使用 DSH 中配置的 Seed3D 2.0（doubao-seed3d-2-0）由单张图片生成带纹理与 PBR 材质的 3D 模型（glb / obj / usd / usdz）。创作中需要图片转 3D、模型素材或 3D 展示资产时使用；通过 creator_studio_3d_generate 创建并轮询任务。
---

# 3D 生成（Seed3D 2.0）

本 Skill 负责把一张图变成可下载的 3D 模型。调用入口是 DSH 工具 `creator_studio_3d_generate`；工具使用 **DSH 模型目录里已配置的 `doubao-seed3d-2-0-*` 模型**，并通过 **DSH 凭据服务**读取 Ark API Key。不要自己 curl、不要把密钥写进 prompt 或脚本，也不要传 `model`。

## 能力边界

- Seed3D 2.0 当前是**图生 3D**：必须有且只有 **1 张图片**；不能只凭文字生成 3D。文本 `content` 只用于弱校验地传参（本工具推荐直接用顶层 `file_format` / `subdivision_level`，更不易写错）。
- 输出是**带纹理和 PBR 材质的 3D 模型文件**；模型会把所选格式的模型打包成 `.zip` 供下载。需要 glTF 网页预览可选 `glb`；传统 DCC / 建模软件可用 `obj`；USD 管线用 `usd` 或 `usdz`。
- 图片要求（官方）：JPEG / PNG / WebP / BMP / TIFF / GIF；宽高比 `0.4–2.5`，宽高各 300–6000 px，小于 30 MB。本地图片路径可直接传入 `image_url.url`，工具会转 Data URI；也支持公网 URL。
- 3D 任务只保存约 7 天、产物 URL 约 24 小时内有效；工具成功时会立刻下载到本地。

## 调用方式（异步）

与视频相同，分两步并用同一 `taskId`：

1. **创建**：`creator_studio_3d_generate`，`action: "create"`，传 `request`（不含 `model`）。工具返回 `taskId`、`outDir` 与 `status`，此时还没有 3D 文件。
2. **等待 / 查询**：`action: "wait"`（可选 `waitSeconds`，默认 20、最多 25 秒）或 `action: "get"`，传同一 `taskId`。状态为 `queued` / `running` 就继续查询；`succeeded` 时工具自动下载 `model.zip`，并保存 `manifest.json`、`response.json`。
3. **交付**：用可用工具（如 `unzip -l` / `unzip`）检查压缩包内文件与格式；把 `model.zip` 或解压后的模型路径交给用户。若用户需要预览，可在有相应能力时生成预览；没有验证过就不要声称模型可打开或拓扑完美。

**不要重复创建付费任务**：create 超时 / 无 `taskId` 时结果未知，先核对任务列表或请用户查看控制台。等待本地超时不会取消远端任务。

## request 字段

| 字段 | 说明 |
| --- | --- |
| `content` | 必填：1 个 `image_url` 元素 +（可选）1 个 `text` 元素。`image_url: { url }` 可为本地图片路径 / HTTP(S) URL / Data URI。 |
| `file_format` | `glb`（默认）、`obj`、`usd`、`usdz`。 |
| `subdivision_level` | `high`（1,000,000 面）、`medium`（默认，500,000 面）、`low`（100,000 面）。按用户后续用途选：轻量网页展示选低 / 中，精修再高。 |

`request` 只允许上述字段，不能含 `model`。工具会自动转换本地图片；服务端仍会核对图片比例、尺寸、格式与内容审核。

## 调用示例

```json
{
  "action": "create",
  "request": {
    "content": [
      { "type": "image_url", "image_url": { "url": "/absolute/path/teapot.png" } }
    ],
    "file_format": "glb",
    "subdivision_level": "medium"
  }
}
```

创建后，用返回的 `taskId`：

```json
{ "action": "wait", "taskId": "<创建时返回的 taskId>", "waitSeconds": 20 }
```

## 验收与失败处理

- 成功后工具返回 `files: [".../outputs/3d/<taskId>/model.zip"]`。检查 zip 非空、能列出模型文件且扩展名与 `file_format` 相符；如环境有相应工具，打开检查纹理 / 材质是否随文件附带。只成功下载 zip 不等于 3D 质量已经符合需求。
- 输入图片主体应清晰、轮廓完整、背景尽量简洁；如果图里是多个物体、远景杂乱或主体被遮挡，先说明可能只重建主要主体，或请用户换图；不要承诺重建像素级细节或任意物体。
- 任务 `failed` / `cancelled` / `expired` 时如实报告；检查图片格式、比例、是否只有 1 张、是否传了不支持的字段后，再决定是否重试；不要自动循环提交付费任务。
- 工具报 `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`：告诉用户在 DSH 模型设置中配置 `doubao-seed3d-2-0-*` 与 Ark Key，不改用其他密钥、不自行 curl。
- 详细字段与官方限制见 [API 与约束](references/api.md)。

官方依据（已核对 2026-12-18）：[创建 3D 生成任务 API](https://docs.volcengine.com/docs/82379/1856293)、[查询 3D 生成任务 API](https://docs.volcengine.com/docs/82379/1860231)。

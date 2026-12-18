---
name: image-generation
description: 使用 DSH 中配置的 Seedream 5.5（doubao-seedream-5-5）做文生图、参考图编辑、透明素材与图层拆分。创作中需要生成或编辑图片时使用；通过 creator_studio_image_generate 调用，不自行请求 API、不接触 API Key。
---

# 图像生成（Seedream 5.5）

本 Skill 负责「把图像意图变成一次正确的生成调用」。在 DSH 里，Skill 只提供方法；真正的模型调用由插件工具 `creator_studio_image_generate` 完成。该工具使用 **DSH 模型目录里已配置的 `doubao-seedream-5-5-*` 模型**，并通过 **DSH 的凭据服务**读取 Ark API Key。你不需要、也不要索要、读取或打印 `ARK_API_KEY`。

## 调用规则

- 唯一入口是 `creator_studio_image_generate`；不要用 bash 直接 curl 火山方舟，也不要自己写脚本或从 `~/.dsh/.credentials.yaml` 取密钥。
- 工具参数只有一个 `request` 对象，字段就是 Seedream 5.5 官方请求体去掉 `model` 后的部分；**不要传 `model`**，宿主会从 DSH 模型目录解析。
- 成功时工具会把图片保存到当前会话的 `outputs/image/<时间>-<随机>/`，返回 `files`、`outDir` 与 `manifest.json`。对外交付时使用工具返回的绝对路径。
- 如果工具报 `MEDIA_MODEL_UNAVAILABLE` 或 `MEDIA_AUTH_MISSING`，如实告诉用户需要先在 DSH 的模型设置中配置对应 Ark 模型 / API Key；不要换模型、不要绕过凭据服务。

## 何时使用与怎么选

| 意图 | request 要点 |
| --- | --- |
| 从文字生成图片、海报、插画 | 不传 `image`，给 `prompt`；默认 `size: "2K"`、`output_format: "png"`、`background: "auto"` |
| 编辑 / 融合已有图片 | 传 `image`（1–10 张，按图号顺序；本地路径用绝对路径或用会话内相对路径），给 `prompt` 说清每张图提供什么、改什么、保留什么 |
| 透明素材 / 抠图 / 保持透明背景 | `background: "transparent"`，`output_format: "png"`；可无 `image`，也可带参考图 |
| 把设计稿拆成底图 + 图层 | `layer_decomposition: true`、`image` 恰好 1 张（PNG / JPEG）；`prompt` 可省略；默认 `size: "auto"`，不传 `background`；可用 `layer_decomposition_options: { max_images: 30, text_recognition: true }` |

补充：

- 生成多方向对比时不要重复提交完全相同请求；2–4 张有明显差异的方向比盲试 10 张更有效。用户未指定数量时，先出 1–2 张验证方向。
- 保持角色 / 产品 / 视觉风格的多轮编辑时，优先传明确的参考图，不要只凭记忆重写描述。
- 用户已明确要求生成时，直接执行；只有素材指代不明、或缺少 2 项以上会改变执行路径的关键信息时才先问 1–2 个选择题。

## 调用示例

文生图：

```json
{
  "request": {
    "prompt": "一张横向 16:9 的产品摄影：白色陶瓷杯，柔和侧光，浅灰背景，留出右侧文字位",
    "size": "2K",
    "output_format": "png"
  }
}
```

参考图编辑：

```json
{
  "request": {
    "prompt": "保留图 1 的杯子形状与材质，只把背景换成浅木桌面；不添加文字或品牌标识",
    "image": ["/absolute/path/reference.png"],
    "size": "2K",
    "output_format": "jpeg",
    "background": "opaque"
  }
}
```

图层拆分：

```json
{
  "request": {
    "layer_decomposition": true,
    "image": "/absolute/path/design.png",
    "layer_decomposition_options": { "max_images": 30, "text_recognition": true }
  }
}
```

工具调用最终由 DSH 执行：把上面的参数对象传给 `creator_studio_image_generate` 即可。不要将参数包在 `{ "request": ... }` 之外的其他字段里。

## 写 prompt 与验收

- 先写清用途、主体、动作或场景、构图 / 比例、风格与必须准确的文字；不添加用户没有暗示的品牌、人物、标语或情节。
- 图片里要出现的文字用引号逐字写出；数据、权威引用、真实人物与品牌身份必须来自用户材料，不编造。
- 需要排版参考时可读 [构图与美学提示](references/prompt-guide.md)；精确字段、取值范围与错误处理见 [API 与约束](references/api.md)。只加载当前需要的那份。
- 工具返回成功只代表文件已保存：继续看实际图片（主体、文字、构图、透明与各图层），不要只凭 `data` 是否返回判断质量。拆图交付底图、全部图层 PNG 与元数据；不要把原始响应里的 Base64 当成图片文件。
- 生成超时或连接中断时，未知是否已计费；若工具报网络错误或没有返回文件，不要自动重复提交同一付费请求。先检查 `outDir` 与工具返回的 `manifest.json`，再决定下一步。

官方依据（已核对 2026-12-18）：[图片生成 API](https://docs.volcengine.com/docs/82379/1541523)、[Doubao-Seedream-5.5 教程](https://docs.volcengine.com/docs/82379/2833740)、[图片生成教程](https://docs.volcengine.com/docs/82379/2742760)。

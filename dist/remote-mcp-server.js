// src/host/remote/mcp-server.ts
import { randomUUID as randomUUID2 } from "node:crypto";

// src/host/media-tools.ts
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// src/shared/constants.ts
var IMAGE_GENERATE_TOOL_NAME = "creator_studio_image_generate";
var VIDEO_GENERATE_TOOL_NAME = "creator_studio_video_generate";
var AUDIO_GENERATE_TOOL_NAME = "creator_studio_audio_generate";
var THREE_D_GENERATE_TOOL_NAME = "creator_studio_3d_generate";
var MAX_ATTACHMENT_BYTES = 200 * 1024 * 1024;
var MAX_JSON_ATTACHMENT_BYTES = 20 * 1024 * 1024;
var MAX_ARTIFACT_DOWNLOAD_BYTES = 2 * 1024 * 1024 * 1024;
var ATTACHMENT_UPLOAD_TIMEOUT_MS = 30 * 60 * 1e3;

// src/host/media-tools.ts
var MediaToolError = class extends Error {
  code;
  constructor(message, code = "MEDIA_ERROR") {
    super(message);
    this.name = "MediaToolError";
    this.code = code;
  }
};
var ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";
var TERMINAL = /* @__PURE__ */ new Set(["succeeded", "failed", "cancelled", "expired"]);
var MODEL_PATTERNS = {
  image: /^doubao-seedream-5-5-\d+$/,
  video: /^doubao-seedance-2-5-flash-\d+$/,
  audio: /^doubao-seed-audio-1-5-\d+$/,
  "3d": /^doubao-seed3d-2-0-\d+$/
};
var MODEL_LABELS = {
  image: "Seedream 5.5 \u56FE\u50CF\u751F\u6210\u6A21\u578B\uFF08doubao-seedream-5-5-*\uFF09",
  video: "Seedance 2.5 flash \u89C6\u9891\u751F\u6210\u6A21\u578B\uFF08doubao-seedance-2-5-flash-*\uFF09",
  audio: "Seed-Audio 1.5 \u97F3\u9891\u751F\u6210\u6A21\u578B\uFF08doubao-seed-audio-1-5-*\uFF09",
  "3d": "Seed3D 2.0 3D \u751F\u6210\u6A21\u578B\uFF08doubao-seed3d-2-0-*\uFF09"
};
var IMAGE_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif"
};
var AUDIO_MIME = { wav: "audio/wav", mp3: "audio/mpeg" };
function text(value) {
  return typeof value === "string" ? value : "";
}
function record(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new MediaToolError(`${label} \u5FC5\u987B\u662F\u4E00\u4E2A\u5BF9\u8C61\u3002`, "VALIDATION_ERROR");
  }
  return value;
}
function requireText(value, label) {
  const result = text(value).trim();
  if (!result) throw new MediaToolError(`${label} \u4E0D\u80FD\u4E3A\u7A7A\u3002`, "VALIDATION_ERROR");
  return result;
}
function ensureModelOmitted(request) {
  if ("model" in request) {
    throw new MediaToolError("\u4E0D\u8981\u5728 request \u91CC\u4F20 model\uFF1BCreator Studio \u4F1A\u4ECE DSH \u6A21\u578B\u76EE\u5F55\u4E3A\u4F60\u9009\u62E9\u5DF2\u914D\u7F6E\u7684\u751F\u6210\u6A21\u578B\u3002", "VALIDATION_ERROR");
  }
}
function requireEnum(value, allowed, label) {
  if (value === void 0) return;
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw new MediaToolError(`${label} \u4EC5\u652F\u6301 ${allowed.join(" / ")}\u3002`, "VALIDATION_ERROR");
  }
}
function isNetworkUrl(value) {
  return /^(https?:\/\/|data:|tos:\/\/|asset:\/\/|speaker:\/\/|file:\/\/)/i.test(value);
}
function taskSegment(taskId) {
  const cleaned = taskId.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 80);
  return cleaned || createHash("sha256").update(taskId).digest("hex").slice(0, 16);
}
function timestamp(now) {
  return new Date(now).toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
}
async function resolveCwd(runtime, exec) {
  if (runtime.workingDirectory && typeof runtime.workingDirectory.ensure === "function" && exec?.agent) {
    try {
      const cwd = await runtime.workingDirectory.ensure(exec.agent, exec.signal);
      if (typeof cwd === "string" && cwd.trim()) return cwd;
    } catch {
    }
  }
  const candidate = exec?.agent?.session?.header?.cwd ?? exec?.agent?.session?.cwd ?? exec?.cwd;
  if (typeof candidate === "string" && candidate.trim()) return candidate;
  throw new MediaToolError("\u65E0\u6CD5\u786E\u5B9A\u5F53\u524D\u4F1A\u8BDD\u7684\u5DE5\u4F5C\u76EE\u5F55\uFF0C\u4E0D\u80FD\u4FDD\u5B58\u751F\u6210\u4EA7\u7269\u3002", "MEDIA_CWD_UNAVAILABLE");
}
async function resolveKey(runtime) {
  let value = "";
  if (runtime.credentials && typeof runtime.credentials.resolve === "function") {
    const hit = await runtime.credentials.resolve("ARK_API_KEY");
    value = (typeof hit === "string" ? hit : hit?.value) ?? "";
  } else {
    value = process.env.ARK_API_KEY ?? "";
  }
  const key = value.trim();
  if (!key) {
    throw new MediaToolError("DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u7684 ARK_API_KEY\u3002\u8BF7\u5148\u5728 DSH \u7684\u300C\u6A21\u578B\u300D\u8BBE\u7F6E\u4E2D\u914D\u7F6E Ark \u63D0\u4F9B\u5546\u7684 API Key\uFF1B\u4E0D\u8981\u628A\u5BC6\u94A5\u53D1\u5230\u5BF9\u8BDD\u91CC\u3002", "MEDIA_AUTH_MISSING");
  }
  return key;
}
async function resolveModel(runtime, kind) {
  if (!runtime.llm || typeof runtime.llm.catalog !== "function") {
    throw new MediaToolError("DSH \u6A21\u578B\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u89E3\u6790\u751F\u6210\u6A21\u578B\u3002\u8BF7\u786E\u8BA4 DSH \u5DF2\u914D\u7F6E Ark \u6A21\u578B\u3002", "MEDIA_MODEL_UNAVAILABLE");
  }
  let catalog;
  try {
    catalog = await runtime.llm.catalog();
  } catch (error) {
    throw new MediaToolError(`\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_MODEL_UNAVAILABLE");
  }
  const choices = [];
  for (const provider of catalog.providers ?? []) {
    for (const model of provider.models ?? []) {
      if (MODEL_PATTERNS[kind].test(model.id)) choices.push({ provider: provider.id, model: model.id });
    }
  }
  choices.sort((a, b) => Number(b.provider === "ark") - Number(a.provider === "ark"));
  if (!choices.length) {
    throw new MediaToolError(`DSH \u6A21\u578B\u76EE\u5F55\u4E2D\u6CA1\u6709\u627E\u5230${MODEL_LABELS[kind]}\u3002\u8BF7\u5148\u5728 DSH \u7684\u300C\u6A21\u578B\u300D\u8BBE\u7F6E\u91CC\u4E3A Ark \u914D\u7F6E\u5BF9\u5E94\u6A21\u578B\u3002`, "MEDIA_MODEL_UNAVAILABLE");
  }
  return choices[0];
}
function authHeaders(key) {
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}
function redact(message, key) {
  return key ? message.split(key).join("[REDACTED]") : message;
}
function errorDetail(error) {
  if (!error) return "\u672A\u77E5\u9519\u8BEF";
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const code = typeof error.code === "string" ? error.code : "";
    const message = typeof error.message === "string" ? error.message : JSON.stringify(error);
    return code ? `${code}: ${message}` : message;
  }
  return String(error);
}
async function apiRequest(runtime, key, method, suffix, body, signal) {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  if (typeof fetchFn !== "function") throw new MediaToolError("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u4E0D\u652F\u6301\u7F51\u7EDC\u8BF7\u6C42\u3002", "MEDIA_UNAVAILABLE");
  const base = (runtime.baseUrl ?? ARK_BASE_URL).replace(/\/+$/, "");
  let response;
  try {
    response = await fetchFn(`${base}${suffix}`, {
      method,
      headers: authHeaders(key),
      ...body === void 0 ? {} : { body: JSON.stringify(body) },
      ...signal ? { signal } : {}
    });
  } catch (error) {
    if (error?.name === "AbortError") throw new MediaToolError("\u751F\u6210\u8BF7\u6C42\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    throw new MediaToolError(`\u65E0\u6CD5\u8FDE\u63A5\u706B\u5C71\u65B9\u821F API\uFF1A${redact(error instanceof Error ? error.message : String(error), key)}`, "MEDIA_NETWORK_ERROR");
  }
  const raw = await response.text();
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : {};
  } catch {
  }
  if (!response.ok) {
    const detail = parsed?.error ? errorDetail(parsed.error) : raw.slice(0, 800);
    throw new MediaToolError(`\u706B\u5C71\u65B9\u821F API \u8FD4\u56DE HTTP ${response.status}${detail ? `\uFF1A${redact(detail, key)}` : ""}`, "MEDIA_API_ERROR");
  }
  if (parsed === null) throw new MediaToolError("\u706B\u5C71\u65B9\u821F API \u8FD4\u56DE\u4E86\u975E JSON \u5185\u5BB9\u3002", "MEDIA_API_ERROR");
  if (parsed?.error && !parsed?.status) {
    throw new MediaToolError(`\u706B\u5C71\u65B9\u821F API \u9519\u8BEF\uFF1A${redact(errorDetail(parsed.error), key)}`, "MEDIA_API_ERROR");
  }
  return parsed;
}
async function download(runtime, url2, destination, signal) {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  let response;
  try {
    response = await fetchFn(url2, { ...signal ? { signal } : {} });
  } catch (error) {
    if (error?.name === "AbortError") throw new MediaToolError("\u4E0B\u8F7D\u4EA7\u7269\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_DOWNLOAD_FAILED");
  }
  if (!response.ok) throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1AHTTP ${response.status}`, "MEDIA_DOWNLOAD_FAILED");
  const buffer2 = Buffer.from(await response.arrayBuffer());
  if (!buffer2.length) throw new MediaToolError("\u751F\u6210\u4EA7\u7269\u7684\u4E0B\u8F7D\u5185\u5BB9\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
  await writeFile(destination, buffer2);
  return { bytes: buffer2.length };
}
async function localMediaUrl(filePath, cwd, kind) {
  const resolved = path.resolve(cwd, filePath);
  let info;
  try {
    info = await stat(resolved);
  } catch {
    throw new MediaToolError(`\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u4E0D\u5B58\u5728\uFF1A${filePath}`, "VALIDATION_ERROR");
  }
  if (!info.isFile()) throw new MediaToolError(`\u672C\u5730\u7D20\u6750\u4E0D\u662F\u6587\u4EF6\uFF1A${filePath}`, "VALIDATION_ERROR");
  const ext = path.extname(resolved).slice(1).toLowerCase();
  const mimes = kind === "image" ? IMAGE_MIME : AUDIO_MIME;
  const mime = mimes[ext];
  if (!mime) throw new MediaToolError(`\u4E0D\u652F\u6301\u7684\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u683C\u5F0F\uFF1A${ext || "\uFF08\u65E0\u6269\u5C55\u540D\uFF09"}`, "VALIDATION_ERROR");
  const limit = kind === "image" ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
  if (info.size > limit) throw new MediaToolError(`\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u8D85\u8FC7 ${limit / 1024 / 1024} MB \u4E0A\u9650\u3002`, "VALIDATION_ERROR");
  const bytes = await readFile(resolved);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
async function normaliseMediaUrl(value, cwd, kind) {
  const url2 = requireText(value, `${kind} \u7D20\u6750\u7684 url`);
  if (isNetworkUrl(url2)) return url2;
  if (kind === "video") {
    throw new MediaToolError("\u89C6\u9891\u7D20\u6750\u4E0D\u652F\u6301\u672C\u5730\u6587\u4EF6\u76F4\u4F20\uFF1B\u8BF7\u5148\u4E0A\u4F20\u5E76\u7528\u516C\u7F51 URL\uFF08\u6216\u5B98\u65B9\u652F\u6301\u7684 asset://\uFF09\u3002", "VALIDATION_ERROR");
  }
  return localMediaUrl(url2, cwd, kind);
}
function imageExtension(item, contentType) {
  const declared = text(item?.output_format).toLowerCase();
  if (declared === "jpeg" || declared === "jpg") return "jpg";
  if (declared === "png" || declared === "webp" || declared === "gif") return declared;
  const fromType = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (fromType === "image/jpeg") return "jpg";
  if (fromType === "image/png") return "png";
  if (fromType === "image/webp") return "webp";
  if (fromType === "image/gif") return "gif";
  return "png";
}
async function saveImageResponse(runtime, response, outDir, signal) {
  const data = Array.isArray(response?.data) ? response.data : [];
  if (!data.length) throw new MediaToolError("\u56FE\u50CF\u751F\u6210 API \u672A\u8FD4\u56DE data[]\u3002", "MEDIA_API_ERROR");
  const files = [];
  const items = [];
  for (let index = 0; index < data.length; index += 1) {
    const item = data[index];
    if (item?.error) throw new MediaToolError(`\u56FE\u50CF\u751F\u6210\u5931\u8D25\uFF1A${errorDetail(item.error)}`, "MEDIA_API_ERROR");
    let bytes;
    let contentType = null;
    if (typeof item?.b64_json === "string") {
      bytes = Buffer.from(item.b64_json, "base64");
    } else if (typeof item?.url === "string") {
      const fetchFn = runtime.fetch ?? globalThis.fetch;
      let responseDownload;
      try {
        responseDownload = await fetchFn(item.url, { ...signal ? { signal } : {} });
      } catch (error) {
        if (error?.name === "AbortError") throw new MediaToolError("\u4E0B\u8F7D\u4EA7\u7269\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
        throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_DOWNLOAD_FAILED");
      }
      if (!responseDownload.ok) throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1AHTTP ${responseDownload.status}`, "MEDIA_DOWNLOAD_FAILED");
      contentType = responseDownload.headers?.get?.("content-type") ?? null;
      bytes = Buffer.from(await responseDownload.arrayBuffer());
    } else {
      throw new MediaToolError("\u56FE\u50CF\u751F\u6210\u54CD\u5E94\u7F3A\u5C11 url / b64_json\u3002", "MEDIA_API_ERROR");
    }
    if (!bytes.length) throw new MediaToolError("\u751F\u6210\u56FE\u7247\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
    const ext = imageExtension(item, contentType);
    const file = path.join(outDir, `image-${String(index + 1).padStart(2, "0")}.${ext}`);
    await writeFile(file, bytes);
    files.push(file);
    const { b64_json: _b64, ...metadata } = item;
    items.push({ index: index + 1, file, bytes: bytes.length, ...metadata });
  }
  return { files, items };
}
function baseFromCwd(cwd, ...parts) {
  return path.join(cwd, "outputs", ...parts);
}
async function runImage(runtime, args, exec) {
  const cwd = await resolveCwd(runtime, exec);
  const request = record(args.request, "request");
  ensureModelOmitted(request);
  const allowed = /* @__PURE__ */ new Set(["prompt", "image", "size", "output_format", "background", "optimize_prompt_options", "response_format", "watermark", "layer_decomposition", "layer_decomposition_options"]);
  const unknown = Object.keys(request).filter((key2) => !allowed.has(key2));
  if (unknown.length) throw new MediaToolError(`Seedream 5.5 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002\u8BF7\u6309 image-generation Skill \u7684\u8BF4\u660E\u6784\u9020 request\u3002`, "VALIDATION_ERROR");
  const layers = request.layer_decomposition === true;
  if (request.layer_decomposition !== void 0 && typeof request.layer_decomposition !== "boolean") {
    throw new MediaToolError("layer_decomposition \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  }
  requireEnum(request.output_format, ["jpeg", "png"], "output_format");
  requireEnum(request.response_format, ["url", "b64_json"], "response_format");
  if (!layers) requireEnum(request.background, ["auto", "opaque", "transparent"], "background");
  if (request.watermark !== void 0 && typeof request.watermark !== "boolean") throw new MediaToolError("watermark \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  if (!layers) requireText(request.prompt, "prompt");
  else if (request.prompt !== void 0) requireText(request.prompt, "prompt");
  const rawImages = request.image === void 0 ? [] : Array.isArray(request.image) ? request.image : [request.image];
  if (layers) {
    if (rawImages.length !== 1) throw new MediaToolError("layer_decomposition \u6A21\u5F0F\u9700\u8981\u4E14\u53EA\u9700\u8981 1 \u5F20\u8F93\u5165\u56FE\u7247\u3002", "VALIDATION_ERROR");
  } else if (rawImages.length && (rawImages.length < 1 || rawImages.length > 10)) throw new MediaToolError("Seedream 5.5 \u652F\u6301 1\u201310 \u5F20\u8F93\u5165\u56FE\u7247\u3002", "VALIDATION_ERROR");
  if (request.output_format === "jpeg" || request.background === "transparent" && request.output_format !== void 0 && request.output_format !== "png") {
    if (request.output_format === "jpeg" && request.background === "transparent") throw new MediaToolError("\u900F\u660E\u80CC\u666F\u8F93\u51FA\u5FC5\u987B\u4F7F\u7528 PNG\u3002", "VALIDATION_ERROR");
  }
  if (request.background === "transparent" && request.output_format === void 0) request.output_format = "png";
  const images = [];
  for (const value of rawImages) images.push(await normaliseMediaUrl(value, cwd, "image"));
  const body = {
    model: (await resolveModel(runtime, "image")).model,
    ...request,
    size: request.size ?? (layers ? "auto" : "2K"),
    output_format: request.output_format ?? "png",
    response_format: request.response_format ?? "url",
    watermark: request.watermark ?? false
  };
  if (!layers) body.background = request.background ?? "auto";
  else delete body.background;
  if (request.optimize_prompt_options === void 0) body.optimize_prompt_options = { mode: "standard" };
  if (images.length) body.image = images.length === 1 ? images[0] : images;
  else delete body.image;
  const key = await resolveKey(runtime);
  const response = await apiRequest(runtime, key, "POST", "/images/generations", body, exec?.signal);
  const outDir = baseFromCwd(cwd, "image", `${timestamp((runtime.now ?? Date.now)())}-${randomUUID().slice(0, 8)}`);
  await mkdir(outDir, { recursive: true });
  const { files, items } = await saveImageResponse(runtime, response, outDir, exec?.signal);
  const manifest = {
    kind: "image",
    model: body.model,
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    items,
    request: { ...request, ...images.length ? { image: images.map((item) => item.startsWith("data:") ? item.split(",", 1)[0] + ",[BASE64 OMITTED]" : item) } : {} }
  };
  await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return {
    kind: "image",
    model: body.model,
    outDir,
    files,
    message: `\u5DF2\u751F\u6210 ${files.length} \u5F20\u56FE\u7247\u5E76\u4FDD\u5B58\u5230\u672C\u5730\u3002\u8BF7\u67E5\u770B\u5B9E\u9645\u56FE\u7247\u518D\u7528\u7EDD\u5BF9\u8DEF\u5F84\u4EA4\u4ED8\uFF1B\u751F\u6210\u6210\u529F\u4E0D\u7B49\u4E8E\u753B\u9762\u7B26\u5408\u9700\u6C42\u3002`
  };
}
async function normaliseAudioContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const result = [];
  for (const rawItem of content) {
    const item = record(rawItem, "content \u5143\u7D20");
    const type = item.type;
    if (type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    if (!["audio_url", "image_url", "video_url"].includes(type)) {
      throw new MediaToolError(`\u97F3\u9891\u751F\u6210 content.type \u4E0D\u652F\u6301\uFF1A${String(type)}\u3002`, "VALIDATION_ERROR");
    }
    const holder = record(item[type], `${type} \u7D20\u6750`);
    const url2 = requireText(holder.url, `${type}.url`);
    if (type === "audio_url" && (url2.startsWith("speaker://") || url2.startsWith("file://"))) {
      result.push({ ...item, [type]: { ...holder, url: url2 } });
      continue;
    }
    const kind = type === "image_url" ? "image" : type === "video_url" ? "video" : "audio";
    const normalised = await normaliseMediaUrl(url2, cwd, kind);
    result.push({ ...item, [type]: { ...holder, url: normalised } });
  }
  return result;
}
async function runAudio(runtime, args, exec) {
  const cwd = await resolveCwd(runtime, exec);
  const request = record(args.request, "request");
  ensureModelOmitted(request);
  const allowed = /* @__PURE__ */ new Set(["content", "audio_config", "dubbing_config", "include", "output_format", "watermark"]);
  const unknown = Object.keys(request).filter((key2) => !allowed.has(key2));
  if (unknown.length) throw new MediaToolError(`Seed-Audio 1.5 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002\u8BF7\u6309 audio-generation Skill \u7684\u8BF4\u660E\u6784\u9020 request\u3002`, "VALIDATION_ERROR");
  requireEnum(request.output_format, ["wav", "mp3", "pcm", "ogg_opus"], "output_format");
  if (request.watermark !== void 0 && typeof request.watermark !== "boolean") throw new MediaToolError("watermark \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  const content = await normaliseAudioContent(request.content, cwd);
  const model = (await resolveModel(runtime, "audio")).model;
  const key = await resolveKey(runtime);
  const body = { model, ...request, content };
  const response = await apiRequest(runtime, key, "POST", "/contents/generations", body, exec?.signal);
  const outDir = baseFromCwd(cwd, "audio", `${timestamp((runtime.now ?? Date.now)())}-${randomUUID().slice(0, 8)}`);
  await mkdir(outDir, { recursive: true });
  const payload = response?.content ?? {};
  const files = [];
  const outputs = [];
  const audioFormat = text(response?.output_format) || text(request.output_format) || "wav";
  const audioExt = audioFormat === "ogg_opus" ? "ogg" : audioFormat;
  for (let index = 0; index < (Array.isArray(payload.audios) ? payload.audios.length : 0); index += 1) {
    const item = payload.audios[index];
    if (!item?.url) continue;
    const file = path.join(outDir, `audio-${String(index + 1).padStart(2, "0")}.${audioExt}`);
    const { bytes } = await download(runtime, item.url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "audio", index: index + 1, file, bytes, ...item.type ? { type: item.type } : {}, ...item.description ? { description: item.description } : {} });
  }
  for (const [group, prefix] of [["subtitles", "subtitle"], ["subtitles_source", "source-subtitle"]]) {
    const items = Array.isArray(payload[group]) ? payload[group] : [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item?.url) continue;
      const format = text(item.format) === "jsonl" ? "jsonl" : "srt";
      const file = path.join(outDir, `${prefix}-${String(index + 1).padStart(2, "0")}.${format}`);
      const { bytes } = await download(runtime, item.url, file, exec?.signal);
      files.push(file);
      outputs.push({ kind: "subtitle", index: index + 1, file, bytes, format });
    }
  }
  if (typeof payload.video_url === "string" && payload.video_url) {
    const file = path.join(outDir, "video.mp4");
    const { bytes } = await download(runtime, payload.video_url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "video", file, bytes });
  }
  if (!files.length) throw new MediaToolError("\u97F3\u9891\u751F\u6210 API \u672A\u8FD4\u56DE\u53EF\u4E0B\u8F7D\u4EA7\u7269\u3002", "MEDIA_API_ERROR");
  const manifest = {
    kind: "audio",
    model,
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs,
    outputFormat: audioFormat,
    meta: { id: response?.id, usage: response?.usage, request: { ...request, content: request.content } }
  };
  await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile(path.join(outDir, "response.json"), JSON.stringify(response, null, 2) + "\n", "utf8");
  return {
    kind: "audio",
    model,
    outDir,
    files,
    message: `\u5DF2\u751F\u6210\u97F3\u9891\u5E76\u4FDD\u5B58 ${files.length} \u4E2A\u672C\u5730\u4EA7\u7269\u3002\u8BF7\u68C0\u67E5\u97F3\u9891\u5B9E\u9645\u65F6\u957F\u4E0E\u5185\u5BB9\u540E\u518D\u4EA4\u4ED8\u3002`
  };
}
async function normaliseVideoContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("\u89C6\u9891\u751F\u6210 content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const roles = {};
  const result = [];
  for (const rawItem of content) {
    const item = record(rawItem, "content \u5143\u7D20");
    const type = item.type;
    if (type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    const typeMap = {
      image_url: { kind: "image", roles: ["first_frame", "last_frame", "reference_image"] },
      video_url: { kind: "video", roles: ["reference_video"] },
      audio_url: { kind: "audio", roles: ["reference_audio"] }
    };
    const entry = typeMap[type];
    if (!entry) throw new MediaToolError(`Seedance 2.5 flash content.type \u4E0D\u652F\u6301\uFF1A${String(type)}\u3002`, "VALIDATION_ERROR");
    const holder = record(item[type], `${type} \u7D20\u6750`);
    const url2 = requireText(holder.url, `${type}.url`);
    const rawRole = item.role ?? (type === "image_url" ? "first_frame" : type === "video_url" ? "reference_video" : "reference_audio");
    if (typeof rawRole !== "string" || !entry.roles.includes(rawRole)) {
      throw new MediaToolError(`${type}.role \u4EC5\u652F\u6301 ${entry.roles.join(" / ")}\u3002`, "VALIDATION_ERROR");
    }
    const normalised = await normaliseMediaUrl(url2, cwd, entry.kind);
    roles[rawRole] = (roles[rawRole] ?? 0) + 1;
    result.push({ ...item, role: rawRole, [type]: { ...holder, url: normalised } });
  }
  const first = roles.first_frame ?? 0;
  const last = roles.last_frame ?? 0;
  if (first > 1 || last > 1) throw new MediaToolError("\u9996\u5E27\u548C\u5C3E\u5E27\u5404\u6700\u591A 1 \u5F20\u3002", "VALIDATION_ERROR");
  if (last && !first) throw new MediaToolError("\u4F7F\u7528 last_frame \u65F6\u5FC5\u987B\u540C\u65F6\u63D0\u4F9B first_frame\u3002", "VALIDATION_ERROR");
  if ((first || last) && Object.keys(roles).some((role) => role.startsWith("reference_"))) {
    throw new MediaToolError("\u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\u4E0D\u80FD\u548C reference_* \u7D20\u6750\u6DF7\u7528\u3002", "VALIDATION_ERROR");
  }
  if ((roles.reference_image ?? 0) > 10) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 10 \u5F20\u53C2\u8003\u56FE\u7247\u3002", "VALIDATION_ERROR");
  if ((roles.reference_video ?? 0) > 5) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 5 \u4E2A\u53C2\u8003\u89C6\u9891\u3002", "VALIDATION_ERROR");
  if ((roles.reference_audio ?? 0) > 5) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 5 \u6BB5\u53C2\u8003\u97F3\u9891\u3002", "VALIDATION_ERROR");
  return result;
}
function validateVideoOptions(request, roles) {
  const allowed = /* @__PURE__ */ new Set(["content", "omni_reference_task_type", "resolution", "ratio", "duration", "generate_audio", "watermark", "output_format", "return_last_frame", "callback_url", "execution_expires_after", "priority", "safety_identifier", "tools", "service_tier"]);
  const unknown = Object.keys(request).filter((key) => !allowed.has(key));
  if (unknown.length) throw new MediaToolError(`Seedance 2.5 flash \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002`, "VALIDATION_ERROR");
  requireEnum(request.omni_reference_task_type, ["auto", "reference", "edit", "extend"], "omni_reference_task_type");
  requireEnum(request.resolution, ["480p", "720p"], "resolution");
  requireEnum(request.ratio, ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9", "adaptive"], "ratio");
  requireEnum(request.output_format, ["mp4", "mov"], "output_format");
  requireEnum(request.service_tier, ["default"], "service_tier");
  for (const key of ["generate_audio", "watermark", "return_last_frame"]) {
    if (request[key] !== void 0 && typeof request[key] !== "boolean") throw new MediaToolError(`${key} \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002`, "VALIDATION_ERROR");
  }
  if (request.duration !== void 0 && !(request.duration === -1 || Number.isInteger(request.duration) && request.duration >= 4 && request.duration <= 30)) {
    throw new MediaToolError("duration \u5FC5\u987B\u662F -1 \u6216 4\u201330 \u7684\u6574\u6570\u3002", "VALIDATION_ERROR");
  }
  if (request.priority !== void 0 && (!Number.isInteger(request.priority) || request.priority < 0 || request.priority > 9)) {
    throw new MediaToolError("priority \u5FC5\u987B\u662F 0\u20139 \u7684\u6574\u6570\u3002", "VALIDATION_ERROR");
  }
  if (request.execution_expires_after !== void 0 && (!Number.isInteger(request.execution_expires_after) || request.execution_expires_after < 3600 || request.execution_expires_after > 259200)) {
    throw new MediaToolError("execution_expires_after \u5FC5\u987B\u5728 3600\u2013259200 \u79D2\u4E4B\u95F4\u3002", "VALIDATION_ERROR");
  }
  if (request.tools !== void 0 && !(Array.isArray(request.tools) && request.tools.every((tool) => tool && tool.type === "web_search" && Object.keys(tool).length === 1))) {
    throw new MediaToolError('tools \u4EC5\u652F\u6301 [{"type":"web_search"}]\u3002', "VALIDATION_ERROR");
  }
  if (request.callback_url !== void 0 && (typeof request.callback_url !== "string" || !/^https?:\/\//i.test(request.callback_url))) {
    throw new MediaToolError("callback_url \u5FC5\u987B\u662F HTTP(S) \u5730\u5740\u3002", "VALIDATION_ERROR");
  }
  if (request.safety_identifier !== void 0 && (typeof request.safety_identifier !== "string" || request.safety_identifier.length > 64 || !/^[\x20-\x7e]+$/.test(request.safety_identifier))) {
    throw new MediaToolError("safety_identifier \u5FC5\u987B\u662F\u4E0D\u8D85\u8FC7 64 \u5B57\u7B26\u7684\u53EF\u6253\u5370 ASCII \u5B57\u7B26\u4E32\u3002", "VALIDATION_ERROR");
  }
  const mode = request.omni_reference_task_type;
  if ((mode === "edit" || mode === "extend") && !(roles.reference_video > 0)) {
    throw new MediaToolError(`${mode} \u6A21\u5F0F\u81F3\u5C11\u9700\u8981\u4E00\u4E2A reference_video\u3002`, "VALIDATION_ERROR");
  }
  if (mode === "edit") {
    if (request.duration !== -1) throw new MediaToolError("edit \u6A21\u5F0F\u7684 duration \u5FC5\u987B\u4E3A -1\u3002", "VALIDATION_ERROR");
    if (request.ratio !== "adaptive") throw new MediaToolError("edit \u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  }
  if (mode === "extend" && request.ratio !== "adaptive") throw new MediaToolError("extend \u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  if ((roles.first_frame || roles.last_frame) && request.ratio !== "adaptive") {
    throw new MediaToolError("\u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  }
}
async function defaultSleep(ms, signal) {
  if (ms <= 0) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new MediaToolError("\u7B49\u5F85\u4EFB\u52A1\u65F6\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED"));
    };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener("abort", onAbort, { once: true });
  });
}
async function waitForTask(runtime, key, suffix, exec, waitSeconds) {
  const clock = runtime.now ?? Date.now;
  const sleep = runtime.sleep ?? defaultSleep;
  const deadline = clock() + Math.max(0, waitSeconds) * 1e3;
  const interval = 2e3;
  let last = null;
  while (true) {
    if (exec?.signal?.aborted) throw new MediaToolError("\u7B49\u5F85\u4EFB\u52A1\u65F6\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    last = await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
    const status = text(last?.status);
    if (TERMINAL.has(status) || status === "queued" || status === "running") {
      if (TERMINAL.has(status)) return last;
    } else if (status && status !== "pending") {
      throw new MediaToolError(`\u4EFB\u52A1 ${last?.id ?? ""} \u8FD4\u56DE\u672A\u77E5\u72B6\u6001\uFF1A${status}\u3002`, "MEDIA_API_ERROR");
    }
    const remaining = deadline - clock();
    if (remaining <= 0) return last;
    await sleep(Math.min(interval, remaining), exec?.signal);
  }
}
async function loadTaskReceipt(outDir) {
  try {
    return JSON.parse(await readFile(path.join(outDir, "task.json"), "utf8"));
  } catch {
    return null;
  }
}
async function runVideoTask(runtime, args, exec) {
  const action = text(args.action) || "create";
  if (!["create", "wait", "get"].includes(action)) throw new MediaToolError("action \u4EC5\u652F\u6301 create / wait / get\u3002", "VALIDATION_ERROR");
  const cwd = await resolveCwd(runtime, exec);
  if (action === "create") {
    const request = record(args.request, "request");
    ensureModelOmitted(request);
    const content = await normaliseVideoContent(request.content, cwd);
    const roles = {};
    for (const item of content) {
      if (typeof item?.role === "string") roles[item.role] = (roles[item.role] ?? 0) + 1;
    }
    if (roles.first_frame || roles.last_frame) request.ratio = request.ratio ?? "adaptive";
    if (request.omni_reference_task_type === "edit") {
      request.ratio = request.ratio ?? "adaptive";
      request.duration = request.duration ?? -1;
    }
    if (request.omni_reference_task_type === "extend") request.ratio = request.ratio ?? "adaptive";
    validateVideoOptions(request, roles);
    const { model: model2 } = await resolveModel(runtime, "video");
    const key2 = await resolveKey(runtime);
    const body = { model: model2, ...request, content };
    const response = await apiRequest(runtime, key2, "POST", "/contents/generations/tasks", body, exec?.signal);
    const taskId2 = text(response?.id).trim();
    if (!taskId2) throw new MediaToolError("\u89C6\u9891\u521B\u5EFA\u54CD\u5E94\u7F3A\u5C11\u4EFB\u52A1 id\u3002\u521B\u5EFA\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u52FF\u81EA\u52A8\u91CD\u590D\u63D0\u4EA4\uFF1B\u53EF\u67E5\u8BE2\u4EFB\u52A1\u5217\u8868\u3002", "MEDIA_API_ERROR");
    const outDir2 = baseFromCwd(cwd, "video", taskSegment(taskId2));
    await mkdir(outDir2, { recursive: true });
    const outputFormat2 = request.output_format === "mov" ? "mov" : "mp4";
    await writeFile(path.join(outDir2, "task.json"), JSON.stringify({
      kind: "video",
      taskId: taskId2,
      model: model2,
      outDir: outDir2,
      outputFormat: outputFormat2,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content },
      response
    }, null, 2) + "\n", "utf8");
    return {
      kind: "video",
      model: model2,
      taskId: taskId2,
      status: text(response?.status) || "queued",
      outDir: outDir2,
      files: [],
      message: `\u89C6\u9891\u751F\u6210\u4EFB\u52A1\u5DF2\u521B\u5EFA\uFF08taskId ${taskId2}\uFF09\u3002\u4E0D\u8981\u91CD\u590D\u521B\u5EFA\uFF1B\u7528 action:"wait"\uFF08\u53EF\u5E26 waitSeconds\uFF0C\u6700\u591A 25 \u79D2\uFF09\u6216 action:"get" \u67E5\u8BE2\u540C\u4E00 taskId\uFF0C\u6210\u529F\u540E\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u3002`
    };
  }
  const taskId = requireText(args.taskId, "taskId");
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === "wait" ? await waitForTask(runtime, key, suffix, exec, waitSeconds) : await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
  const status = text(task?.status);
  if (!["queued", "running", ...TERMINAL].includes(status)) throw new MediaToolError(`\u89C6\u9891\u4EFB\u52A1\u72B6\u6001\u672A\u77E5\uFF1A${status || "\uFF08\u7A7A\uFF09"}\u3002`, "MEDIA_API_ERROR");
  const outDir = baseFromCwd(cwd, "video", taskSegment(taskId));
  await mkdir(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const outputFormat = previous?.outputFormat === "mov" ? "mov" : "mp4";
  const model = text(task?.model) || text(previous?.model);
  if (status !== "succeeded") {
    return {
      kind: "video",
      ...model ? { model } : {},
      taskId,
      status,
      outDir,
      files: [],
      message: status === "failed" || status === "cancelled" || status === "expired" ? `\u89C6\u9891\u4EFB\u52A1\u672A\u6210\u529F\uFF08${status}\uFF09\uFF1A${errorDetail(task?.error)}\u3002` : `\u89C6\u9891\u4EFB\u52A1\u4ECD\u5728 ${status}\uFF1B\u8BF7\u7528\u540C\u4E00 taskId \u518D\u6B21\u8C03\u7528 action:"wait" \u6216 "get"\u3002\u672C\u5730\u7B49\u5F85\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002`
    };
  }
  const files = [];
  const videoUrl = text(task?.content?.video_url);
  if (!videoUrl) throw new MediaToolError("\u89C6\u9891\u4EFB\u52A1\u6210\u529F\u4F46\u54CD\u5E94\u7F3A\u5C11 content.video_url\u3002", "MEDIA_API_ERROR");
  const videoFile = path.join(outDir, `video.${outputFormat}`);
  const videoInfo = await download(runtime, videoUrl, videoFile, exec?.signal);
  files.push(videoFile);
  const outputs = [{ kind: "video", file: videoFile, bytes: videoInfo.bytes, format: outputFormat }];
  const lastFrameUrl = text(task?.content?.last_frame_url);
  if (lastFrameUrl) {
    const file = path.join(outDir, "last-frame.jpg");
    const info = await download(runtime, lastFrameUrl, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "last_frame", file, bytes: info.bytes });
  }
  const manifest = {
    kind: "video",
    taskId,
    ...model ? { model } : {},
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs,
    meta: { status, usage: task?.usage, resolution: task?.resolution, ratio: task?.ratio, duration: task?.duration, generateAudio: task?.generate_audio }
  };
  await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile(path.join(outDir, "response.json"), JSON.stringify(task, null, 2) + "\n", "utf8");
  return {
    kind: "video",
    ...model ? { model } : {},
    taskId,
    status,
    outDir,
    files,
    message: `\u89C6\u9891\u4EFB\u52A1\u5DF2\u6210\u529F\u5E76\u4E0B\u8F7D\u5230\u672C\u5730\u3002\u8BF7\u68C0\u67E5\u5B9E\u9645\u6587\u4EF6\uFF08\u65F6\u957F\u3001\u753B\u9762\u3001\u58F0\u97F3\uFF09\u540E\u518D\u4EA4\u4ED8\uFF0C\u4E0D\u8981\u53EA\u4F9D\u636E succeeded \u72B6\u6001\u3002`
  };
}
async function normaliseThreeDContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("3D \u751F\u6210 content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const result = [];
  let images = 0;
  for (const rawItem of content) {
    const item = record(rawItem, "content \u5143\u7D20");
    if (item.type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    if (item.type !== "image_url") throw new MediaToolError("Seed3D 2.0 content \u4EC5\u652F\u6301 text \u4E0E image_url\u3002", "VALIDATION_ERROR");
    const holder = record(item.image_url, "image_url \u7D20\u6750");
    const url2 = await normaliseMediaUrl(requireText(holder.url, "image_url.url"), cwd, "image");
    images += 1;
    result.push({ ...item, image_url: { ...holder, url: url2 } });
  }
  if (images !== 1) throw new MediaToolError("Seed3D 2.0 \u4EC5\u652F\u6301\u4F20\u5165 1 \u5F20\u56FE\u7247\uFF0C\u4E0D\u80FD\u4EC5\u7528\u6587\u5B57\u751F\u6210 3D\u3002", "VALIDATION_ERROR");
  return result;
}
async function runThreeDTask(runtime, args, exec) {
  const action = text(args.action) || "create";
  if (!["create", "wait", "get"].includes(action)) throw new MediaToolError("action \u4EC5\u652F\u6301 create / wait / get\u3002", "VALIDATION_ERROR");
  const cwd = await resolveCwd(runtime, exec);
  if (action === "create") {
    const request = record(args.request, "request");
    ensureModelOmitted(request);
    const allowed = /* @__PURE__ */ new Set(["content", "file_format", "subdivision_level"]);
    const unknown = Object.keys(request).filter((key3) => !allowed.has(key3));
    if (unknown.length) throw new MediaToolError(`Seed3D 2.0 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002`, "VALIDATION_ERROR");
    requireEnum(request.file_format, ["glb", "obj", "usd", "usdz"], "file_format");
    requireEnum(request.subdivision_level, ["high", "medium", "low"], "subdivision_level");
    const content = await normaliseThreeDContent(request.content, cwd);
    const { model: model2 } = await resolveModel(runtime, "3d");
    const key2 = await resolveKey(runtime);
    const body = { model: model2, ...request, content };
    const response = await apiRequest(runtime, key2, "POST", "/contents/generations/tasks", body, exec?.signal);
    const taskId2 = text(response?.id).trim();
    if (!taskId2) throw new MediaToolError("3D \u521B\u5EFA\u54CD\u5E94\u7F3A\u5C11\u4EFB\u52A1 id\u3002\u521B\u5EFA\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u52FF\u81EA\u52A8\u91CD\u590D\u63D0\u4EA4\u3002", "MEDIA_API_ERROR");
    const outDir2 = baseFromCwd(cwd, "3d", taskSegment(taskId2));
    await mkdir(outDir2, { recursive: true });
    await writeFile(path.join(outDir2, "task.json"), JSON.stringify({
      kind: "3d",
      taskId: taskId2,
      model: model2,
      outDir: outDir2,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content },
      response
    }, null, 2) + "\n", "utf8");
    return {
      kind: "3d",
      model: model2,
      taskId: taskId2,
      status: text(response?.status) || "queued",
      outDir: outDir2,
      files: [],
      message: `3D \u751F\u6210\u4EFB\u52A1\u5DF2\u521B\u5EFA\uFF08taskId ${taskId2}\uFF09\u3002\u4E0D\u8981\u91CD\u590D\u521B\u5EFA\uFF1B\u7528 action:"wait"\uFF08\u53EF\u5E26 waitSeconds\uFF0C\u6700\u591A 25 \u79D2\uFF09\u6216 action:"get" \u67E5\u8BE2\u540C\u4E00 taskId\uFF0C\u6210\u529F\u540E\u4F1A\u81EA\u52A8\u4E0B\u8F7D zip\u3002`
    };
  }
  const taskId = requireText(args.taskId, "taskId");
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === "wait" ? await waitForTask(runtime, key, suffix, exec, waitSeconds) : await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
  const status = text(task?.status);
  if (!["queued", "running", ...TERMINAL].includes(status)) throw new MediaToolError(`3D \u4EFB\u52A1\u72B6\u6001\u672A\u77E5\uFF1A${status || "\uFF08\u7A7A\uFF09"}\u3002`, "MEDIA_API_ERROR");
  const outDir = baseFromCwd(cwd, "3d", taskSegment(taskId));
  await mkdir(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const model = text(task?.model) || text(previous?.model);
  if (status !== "succeeded") {
    return {
      kind: "3d",
      ...model ? { model } : {},
      taskId,
      status,
      outDir,
      files: [],
      message: status === "failed" || status === "cancelled" || status === "expired" ? `3D \u4EFB\u52A1\u672A\u6210\u529F\uFF08${status}\uFF09\uFF1A${errorDetail(task?.error)}\u3002` : `3D \u4EFB\u52A1\u4ECD\u5728 ${status}\uFF1B\u8BF7\u7528\u540C\u4E00 taskId \u518D\u6B21\u8C03\u7528 action:"wait" \u6216 "get"\u3002\u672C\u5730\u7B49\u5F85\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002`
    };
  }
  const fileUrl = text(task?.content?.file_url);
  if (!fileUrl) throw new MediaToolError("3D \u4EFB\u52A1\u6210\u529F\u4F46\u54CD\u5E94\u7F3A\u5C11 content.file_url\u3002", "MEDIA_API_ERROR");
  const file = path.join(outDir, "model.zip");
  const info = await download(runtime, fileUrl, file, exec?.signal);
  const files = [file];
  const manifest = {
    kind: "3d",
    taskId,
    ...model ? { model } : {},
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs: [{ kind: "model_archive", file, bytes: info.bytes, fileFormat: task?.fileformat ?? previous?.request?.file_format ?? "glb", subdivisionLevel: task?.subdivisionlevel ?? previous?.request?.subdivision_level ?? "medium" }],
    meta: { status, usage: task?.usage, fileformat: task?.fileformat, subdivisionlevel: task?.subdivisionlevel }
  };
  await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile(path.join(outDir, "response.json"), JSON.stringify(task, null, 2) + "\n", "utf8");
  return {
    kind: "3d",
    ...model ? { model } : {},
    taskId,
    status,
    outDir,
    files,
    message: "3D \u4EFB\u52A1\u5DF2\u6210\u529F\u5E76\u4E0B\u8F7D\u4E3A model.zip\uFF08\u91CC\u9762\u662F\u6240\u9009\u683C\u5F0F\u7684\u6A21\u578B\u6587\u4EF6\uFF09\u3002\u8BF7\u68C0\u67E5 zip \u5185\u5BB9\u4E0E\u9762\u6570\u540E\u518D\u4EA4\u4ED8\u3002"
  };
}
function makeTool(input) {
  return {
    name: input.name,
    description: input.description,
    parameters: input.parameters,
    output: {
      schema: {
        type: "object",
        properties: {
          kind: { type: "string" },
          message: { type: "string" },
          model: { type: "string" },
          taskId: { type: "string" },
          status: { type: "string" },
          outDir: { type: "string" },
          files: { type: "array", items: { type: "string" } }
        },
        required: ["kind", "message"],
        additionalProperties: true
      },
      render: (_args, value) => {
        const lines = [String(value?.message ?? "")];
        if (value?.taskId) lines.push(`taskId: ${value.taskId}`);
        if (value?.status) lines.push(`status: ${value.status}`);
        if (value?.outDir) lines.push(`outDir: ${value.outDir}`);
        if (Array.isArray(value?.files) && value.files.length) lines.push(`files:
${value.files.map((file) => `- ${file}`).join("\n")}`);
        return [{ type: "text", text: lines.filter(Boolean).join("\n") }];
      }
    },
    host: "independent",
    timeoutMs: input.timeoutMs,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      const payload = record(args, "\u5DE5\u5177\u53C2\u6570");
      try {
        return await input.run(payload, exec);
      } catch (error) {
        if (error instanceof MediaToolError) throw error;
        throw new MediaToolError(error instanceof Error ? error.message : String(error), "MEDIA_ERROR");
      }
    }
  };
}
function createMediaTools(options) {
  const { runtime } = options;
  return [
    makeTool({
      name: IMAGE_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedream 5.5 \u56FE\u50CF\u751F\u6210\u6A21\u578B\uFF08doubao-seedream-5-5\uFF09\u751F\u6210\u6216\u7F16\u8F91\u56FE\u7247\uFF0C\u5E76\u4FDD\u5B58\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u6309\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\uFF08\u82E5\u5DF2\u7ED1\u5B9A\uFF09\u6784\u9020 request\uFF1Bmodel \u7531\u5BBF\u4E3B\u4ECE DSH \u6A21\u578B\u76EE\u5F55\u89E3\u6790\uFF0C\u4E0D\u8981\u4F20\u3002",
      timeoutMs: 6e5,
      parameters: {
        type: "object",
        properties: {
          request: { type: "object", description: "Seedream 5.5 \u8BF7\u6C42\u5BF9\u8C61\uFF08\u4E0D\u542B model\uFF09\uFF1B\u5B57\u6BB5\u4E0E\u7EA6\u675F\u89C1\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill \u7684 references/api.md\u3002", additionalProperties: true }
        },
        required: ["request"],
        additionalProperties: false
      },
      run: (args, exec) => runImage(runtime, args, exec)
    }),
    makeTool({
      name: AUDIO_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed-Audio 1.5 \u6A21\u578B\uFF08doubao-seed-audio-1-5\uFF09\u751F\u6210\u97F3\u9891\u3001\u97F3\u9891\u5206\u8F68\u6216\u89C6\u9891\u7FFB\u914D\uFF0C\u5E76\u4FDD\u5B58\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u6309\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\uFF08\u82E5\u5DF2\u7ED1\u5B9A\uFF09\u6784\u9020 request\uFF1Bmodel \u7531\u5BBF\u4E3B\u89E3\u6790\uFF0C\u4E0D\u8981\u4F20\u3002",
      timeoutMs: 18e5,
      parameters: {
        type: "object",
        properties: {
          request: { type: "object", description: "Seed-Audio 1.5 \u8BF7\u6C42\u5BF9\u8C61\uFF08\u4E0D\u542B model\uFF09\uFF1B\u5B57\u6BB5\u4E0E\u7EA6\u675F\u89C1\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill \u7684 references/api.md\u3002", additionalProperties: true }
        },
        required: ["request"],
        additionalProperties: false
      },
      run: (args, exec) => runAudio(runtime, args, exec)
    }),
    makeTool({
      name: VIDEO_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedance 2.5 flash \u6A21\u578B\uFF08doubao-seedance-2-5-flash\uFF09\u521B\u5EFA\u6216\u67E5\u8BE2\u89C6\u9891\u751F\u6210\u4EFB\u52A1\uFF0C\u5E76\u4E0B\u8F7D\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u6309\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\uFF08\u82E5\u5DF2\u7ED1\u5B9A\uFF09\u7684\u8BF4\u660E\u64CD\u4F5C\uFF1Baction \u4E3A create \u65F6\u4F20 request\uFF08\u4E0D\u542B model\uFF09\uFF0C\u67E5\u8BE2\u65F6\u4F20\u540C\u4E00 taskId\u3002",
      timeoutMs: 12e4,
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["create", "wait", "get"], description: "create \u521B\u5EFA\u4EFB\u52A1\uFF1Bwait \u7B49\u5F85\u6700\u591A waitSeconds \u79D2\u5E76\u5728\u6210\u529F\u65F6\u4E0B\u8F7D\uFF1Bget \u67E5\u8BE2\u4E00\u6B21\u72B6\u6001\uFF0C\u6210\u529F\u65F6\u4E0B\u8F7D\u3002" },
          request: { type: "object", description: "create \u5FC5\u586B\uFF1ASeedance 2.5 flash \u8BF7\u6C42\u4F53\uFF08\u4E0D\u542B model\uFF09\uFF0Ccontent \u4E0E\u53C2\u6570\u89C1\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\u3002", additionalProperties: true },
          taskId: { type: "string", description: "wait / get \u5FC5\u586B\uFF1A\u521B\u5EFA\u4EFB\u52A1\u8FD4\u56DE\u7684 taskId\u3002" },
          waitSeconds: { type: "integer", minimum: 1, maximum: 25, description: "wait \u7684\u672C\u5730\u7B49\u5F85\u4E0A\u9650\uFF0C\u9ED8\u8BA4 20 \u79D2\uFF1B\u8D85\u65F6\u4E0D\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002" }
        },
        required: ["action"],
        additionalProperties: false
      },
      run: (args, exec) => runVideoTask(runtime, args, exec)
    }),
    makeTool({
      name: THREE_D_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed3D 2.0 \u6A21\u578B\uFF08doubao-seed3d-2-0\uFF09\u7531\u4E00\u5F20\u56FE\u7247\u751F\u6210 3D \u6A21\u578B zip\uFF0C\u5E76\u4E0B\u8F7D\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u6309\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\uFF08\u82E5\u5DF2\u7ED1\u5B9A\uFF09\u7684\u8BF4\u660E\u64CD\u4F5C\uFF1Baction \u4E3A create \u65F6\u4F20 request\uFF08\u4E0D\u542B model\uFF09\uFF0C\u67E5\u8BE2\u65F6\u4F20\u540C\u4E00 taskId\u3002",
      timeoutMs: 12e4,
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["create", "wait", "get"], description: "create \u521B\u5EFA\u4EFB\u52A1\uFF1Bwait \u7B49\u5F85\u6700\u591A waitSeconds \u79D2\u5E76\u5728\u6210\u529F\u65F6\u4E0B\u8F7D\uFF1Bget \u67E5\u8BE2\u4E00\u6B21\u72B6\u6001\uFF0C\u6210\u529F\u65F6\u4E0B\u8F7D\u3002" },
          request: { type: "object", description: "create \u5FC5\u586B\uFF1ASeed3D 2.0 \u8BF7\u6C42\u4F53\uFF08\u4E0D\u542B model\uFF09\uFF0Ccontent \u4E2D\u987B\u6709 1 \u5F20 image_url\uFF1B\u5B57\u6BB5\u89C1\u672C\u6B21\u5B9E\u9645\u7ED1\u5B9A\u7684\u5BF9\u5E94\u751F\u6210 Skill\u3002", additionalProperties: true },
          taskId: { type: "string", description: "wait / get \u5FC5\u586B\uFF1A\u521B\u5EFA\u4EFB\u52A1\u8FD4\u56DE\u7684 taskId\u3002" },
          waitSeconds: { type: "integer", minimum: 1, maximum: 25, description: "wait \u7684\u672C\u5730\u7B49\u5F85\u4E0A\u9650\uFF0C\u9ED8\u8BA4 20 \u79D2\uFF1B\u8D85\u65F6\u4E0D\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002" }
        },
        required: ["action"],
        additionalProperties: false
      },
      run: (args, exec) => runThreeDTask(runtime, args, exec)
    })
  ];
}

// src/host/remote/mcp-server.ts
var STUDIO_TOOLS = [
  {
    name: "creator_studio_brief_save",
    description: "\u628A\u5F53\u524D\u96D5\u9F99\u9601 Bot \u5BF9\u8BDD\u91CC\u7684\u4EFB\u52A1\u4E66\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\uFF0C\u7B49\u5F85\u7528\u6237\u786E\u8BA4\u6216\u4FEE\u6539\u3002\u53EA\u6709\u5F53\u524D\u4F1A\u8BDD\u662F\u96D5\u9F99\u9601\u542F\u52A8\u7684 Bot \u5BF9\u8BDD\u4E14\u5DF2\u7ECF\u5199\u51FA\u5B8C\u6574\u4EFB\u52A1\u4E66\u65F6\u624D\u8C03\u7528\u3002title \u662F\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF1Bcontent \u662F\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\u6B63\u6587\u3002\u4FDD\u5B58\u4E0D\u4F1A\u542F\u52A8\u6267\u884C\u3002",
    inputSchema: {
      type: "object",
      properties: { title: { type: "string", description: "\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF0C\u5EFA\u8BAE 20 \u5B57\u4EE5\u5185\u3002" }, content: { type: "string", description: "\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\u6B63\u6587\u3002" } },
      required: ["title", "content"],
      additionalProperties: false
    }
  },
  {
    name: "creator_studio_execution_complete",
    description: '\u628A\u5F53\u524D\u96D5\u9F99\u9601 Bot \u5BF9\u8BDD\u91CC\u7684\u521B\u4F5C\u4EFB\u52A1\u6807\u8BB0\u4E3A\u300C\u5DF2\u5B8C\u6210\u300D\u3002\u53EA\u6709\u7528\u6237\u5DF2\u786E\u8BA4\u4EFB\u52A1\u4E66\u5E76\u8FDB\u5165\u6267\u884C\u3001\u5168\u90E8\u4EA4\u4ED8\u7269\u5B8C\u6210\u4E14\u81EA\u68C0\u901A\u8FC7\u65F6\u624D\u8C03\u7528\u3002\u7528 deliverables \u767B\u8BB0\u7528\u6237\u771F\u6B63\u9700\u8981\u4E0B\u8F7D\u7684\u4EA4\u4ED8\u6587\u4EF6\u76F8\u5BF9\u8DEF\u5F84\u6570\u7EC4\uFF08\u5982 ["\u7B14\u8BB0\u5B9A\u7A3F.md", "images/01-cover.png"]\uFF09\uFF1B\u4E0D\u8981\u5305\u542B\u4F9D\u8D56\u3001\u811A\u672C\u3001\u4E34\u65F6\u6587\u4EF6\u6216\u8FC7\u7A0B\u65E5\u5FD7\u3002\u91CD\u590D\u8C03\u7528\u662F\u5E42\u7B49\u7684\u3002',
    inputSchema: {
      type: "object",
      properties: { deliverables: { type: "array", items: { type: "string" }, maxItems: 80, description: "\u7528\u6237\u9700\u8981\u4E0B\u8F7D\u7684\u4EA4\u4ED8\u6587\u4EF6\u76F8\u5BF9\u8DEF\u5F84\u3002" } },
      additionalProperties: false
    }
  }
];
var TOOLS = [
  ...STUDIO_TOOLS,
  ...createMediaTools({ runtime: {} }).map((tool) => ({ name: tool.name, description: tool.description, inputSchema: tool.parameters }))
];
var buffer = "";
var url = process.env.CS_MCP_URL || "";
var token = process.env.CS_MCP_TOKEN || "";
var sessionId = process.env.CS_MCP_SESSION || "";
function send(value) {
  process.stdout.write(JSON.stringify(value) + "\n");
}
async function callTool(name, args, callId) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sessionId, name, args: args ?? {}, callId })
  });
  let body = null;
  try {
    body = await response.json();
  } catch {
  }
  if (!response.ok || !body?.ok) throw new Error(body?.error?.message || `\u96D5\u9F99\u9601\u5DE5\u5177\u8C03\u7528\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  return body.result;
}
async function handle(message) {
  const method = typeof message?.method === "string" ? message.method : "";
  if (method === "initialize") {
    send({ jsonrpc: "2.0", id: message.id, result: { protocolVersion: message.params?.protocolVersion || "2025-11-25", capabilities: { tools: {} }, serverInfo: { name: "creator-studio", version: "0.28.6" } } });
    return;
  }
  if (method === "notifications/initialized") return;
  if (method === "ping") {
    if (message.id !== void 0) send({ jsonrpc: "2.0", id: message.id, result: {} });
    return;
  }
  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id: message.id, result: { tools: TOOLS } });
    return;
  }
  if (method === "tools/call") {
    const name = String(message.params?.name || "");
    const args = message.params?.arguments ?? {};
    const meta = message.params?._meta ?? {};
    const callId = String(meta.callId || meta["claudecode/toolUseId"] || meta.progressToken || randomUUID2());
    try {
      const result = await callTool(name, args, callId);
      const text2 = name === "creator_studio_brief_save" ? `\u4EFB\u52A1\u4E66\u300A${result?.title || ""}\u300B\u5DF2\u4FDD\u5B58\u3002\u8BF7\u544A\u8BC9\u7528\u6237\uFF1A\u5728\u5F53\u524D\u5BF9\u8BDD\u7684\u4EFB\u52A1\u5361\u91CC\u786E\u8BA4\u6216\u4FEE\u6539\u4EFB\u52A1\u4E66\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5728\u540C\u4E00\u5BF9\u8BDD\u5F00\u59CB\u6267\u884C\u3002` : name === "creator_studio_execution_complete" ? `\u5DF2\u5C06\u521B\u4F5C\u300A${result?.title || ""}\u300B\u6807\u8BB0\u4E3A\u5B8C\u6210\uFF0C\u5E76\u767B\u8BB0 ${result?.deliverableCount ?? 0} \u4E2A\u4EA4\u4ED8\u6587\u4EF6\u3002\u8BF7\u5411\u7528\u6237\u7B80\u8981\u6C47\u62A5\u5B9E\u9645\u4EA4\u4ED8\u7269\u4E0E\u4ECD\u672A\u89E3\u51B3\u7684\u95EE\u9898\u3002` : JSON.stringify(result ?? null);
      send({ jsonrpc: "2.0", id: message.id, result: { content: [{ type: "text", text: text2 }], isError: false } });
    } catch (error) {
      send({ jsonrpc: "2.0", id: message.id, result: { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true } });
    }
    return;
  }
  if (message.id !== void 0) send({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: `Method not found: ${method}` } });
}
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index);
    buffer = buffer.slice(index + 1);
    if (!line.trim()) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }
    void handle(message);
  }
});

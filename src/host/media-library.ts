import type { MediaCapability, ModelProfile, Skill, StudioData } from '../shared/types';

/**
 * Built-in multimodal Skills and their matching model profiles.
 *
 * They are the shipped, editable "initial Skills" in the library. The API
 * binding lives in code (src/host/media.ts) and the model profile; the Skill
 * text is the usage note shown to creators, not a secret or an editable route.
 */

export const ARK_MEDIA_ENDPOINT = 'https://ark.cn-beijing.volces.com/api/v3';
export const ARK_MEDIA_CREDENTIAL_REF = 'ARK_API_KEY';

const DOCS = {
  image: 'https://docs.volcengine.com/docs/ark/image-generation-api?lang=zh',
  video: 'https://docs.volcengine.com/docs/ark/create-video-generation-task-api?lang=zh',
  audio: 'https://docs.volcengine.com/docs/ark/generate-audio-api?lang=zh',
  '3d': 'https://docs.volcengine.com/docs/ark/create-3d-generation-task-api?lang=zh',
} as const;

function mediaSkill(
  id: string,
  name: string,
  description: string,
  icon: string,
  color: string,
  capability: MediaCapability,
  defaultPrompt: string,
  content: string,
  now: string,
): Skill {
  return {
    id,
    name,
    description,
    category: '媒体',
    icon,
    color,
    draft: content,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, content, note: '初始版本 · 官方 API 契约', createdAt: now }],
    updatedAt: now,
    media: { capability, defaultPrompt, docsUrl: DOCS[capability] },
    builtin: true,
  };
}

export function builtinMediaSkills(now: string): Skill[] {
  return [
    mediaSkill(
      'skill-media-seedream',
      '图像生成 · Seedream 5.5',
      '用一段文字生成封面或正文配图，保存为本地 PNG。',
      'image',
      '#C4485B',
      'image',
      '极简编辑工作台，骨白色纸张与暖炭色桌面，侧上方自然光，克制的杂志静物摄影，无文字',
      [
        '# 图像生成 · Seedream 5.5',
        '',
        '用途：根据文字描述生成封面或正文配图。',
        '',
        '## 调用方式',
        '- 模型：doubao-seedream-5-5-261028',
        '- 接口：POST /images/generations',
        '- 固定参数：2K、PNG、无水印',
        '',
        '## 运行提示',
        '- 提示词写清主体、场景、构图、风格与光线。',
        '- 不要在画面里要求模型生成大段文字。',
        '- 生成结果保存在本地媒体库，可直接预览或下载。',
      ].join('\n'),
      now,
    ),
    mediaSkill(
      'skill-media-seedance',
      '视频生成 · Seedance 2.5 Flash',
      '输入画面描述，提交 Seedance 任务并保存本地 MP4。',
      'video',
      '#6C5CE7',
      'video',
      '暖炭色编辑工作台特写，镜头缓慢横移，骨白纸页轻轻翻动，侧光掠过桌面，克制的电影质感',
      [
        '# 视频生成 · Seedance 2.5 Flash',
        '',
        '用途：把一句画面描述变成 5 秒短视频。',
        '',
        '## 调用方式',
        '- 模型：doubao-seedance-2-5-flash-261115',
        '- 创建：POST /contents/generations/tasks',
        '- 查询：GET /contents/generations/tasks/{id}',
        '- 默认：720p、16:9、5 秒；返回 MP4',
        '',
        '## 运行提示',
        '- 描述主体动作、镜头运动、场景与光线。',
        '- 任务在后台生成；可以关闭窗口，稍后回到媒体库刷新状态。',
      ].join('\n'),
      now,
    ),
    mediaSkill(
      'skill-media-seed-audio',
      '音频生成 · Seed Audio 1.5',
      '输入口播或旁白文本，生成可下载的 WAV 音频。',
      'audio',
      '#2F8F83',
      'audio',
      '用沉稳克制的中文女声朗读：好的内容，从一个清晰的判断开始。先写母稿，再按渠道重写，最后由你确认并导出。',
      [
        '# 音频生成 · Seed Audio 1.5',
        '',
        '用途：把文字转成可下载的旁白或口播音频。',
        '',
        '## 调用方式',
        '- 模型：doubao-seed-audio-1-5-261128',
        '- 接口：POST /contents/generations',
        '- 输出：WAV；返回音频时长',
        '',
        '## 运行提示',
        '- 在文本中写清音色、语气与朗读要求。',
        '- 例：「用沉稳克制的中文女声朗读：欢迎来到 Creator Studio。」',
      ].join('\n'),
      now,
    ),
    mediaSkill(
      'skill-media-seed3d',
      '3D 生成 · Seed3D 2.0',
      '输入一张公网图片 URL，生成带纹理的 3D 压缩包。',
      'cube',
      '#4A78A8',
      '3d',
      '',
      [
        '# 3D 生成 · Seed3D 2.0',
        '',
        '用途：从一张参考图片生成带纹理的 3D 文件。',
        '',
        '## 调用方式',
        '- 模型：doubao-seed3d-2-0-260328',
        '- 创建：POST /contents/generations/tasks',
        '- 查询：GET /contents/generations/tasks/{id}',
        '- 固定参数：medium 细分、OBJ 格式；输出 ZIP 压缩包',
        '',
        '## 运行提示',
        '- 需要一张公网可访问的图片 URL；清晰主体、真实物体更合适。',
        '- 压缩包内含 OBJ、MTL 与贴图，可下载后用 3D 软件打开。',
      ].join('\n'),
      now,
    ),
  ];
}

export function builtinMediaModels(now = ''): ModelProfile[] {
  const model = (
    id: string,
    name: string,
    capability: MediaCapability,
    modelId: string,
    description: string,
  ): ModelProfile => ({
    id,
    name,
    provider: 'ark',
    capability,
    model: modelId,
    endpoint: ARK_MEDIA_ENDPOINT,
    credentialRef: ARK_MEDIA_CREDENTIAL_REF,
    status: 'preview',
    description,
    note: '由初始媒体 Skill 调用；模型调用需要可用的 DSH 凭据。',
    revision: 1,
    updatedAt: now,
  });
  return [
    model('model-image-seedream', 'Seedream 5.5', 'image', 'doubao-seedream-5-5-261028', '火山方舟图像生成模型'),
    model('model-video-seedance', 'Seedance 2.5 Flash', 'video', 'doubao-seedance-2-5-flash-261115', '火山方舟视频生成模型'),
    model('model-audio-seed', 'Seed Audio 1.5', 'audio', 'doubao-seed-audio-1-5-261128', '火山方舟音频生成模型'),
    model('model-3d-seed3d', 'Seed3D 2.0', '3d', 'doubao-seed3d-2-0-260328', '火山方舟 3D 生成模型'),
  ];
}

/** Only rewrites untouched built-in role copy from v2; custom edits are kept. */
function refreshLegacyRoleCopy(data: StudioData, now: string): void {
  const visual = data.roles.find(role => role.id === 'role-visual');
  if (visual) {
    let changed = false;
    if (visual.description === '负责封面简报、配图规划与素材槽位，不接管文字判断。') {
      visual.description = '负责封面简报、配图规划与图像生成，不接管文字判断。';
      changed = true;
    }
    const oldInstruction = '生成图片前先确认图片模型槽位是否已连接。';
    if (visual.instructions.includes(oldInstruction)) {
      visual.instructions = visual.instructions.replace(oldInstruction, '需要配图时调用「图像生成 · Seedream 5.5」，先检查生成结果再采用。');
      changed = true;
    }
    if (visual.tools.includes('图片能力槽（未连接）')) {
      visual.tools = visual.tools.map(tool => tool === '图片能力槽（未连接）' ? '图像生成 · Seedream 5.5' : tool);
      changed = true;
    }
    if (changed) {
      visual.revision += 1;
      visual.updatedAt = now;
    }
  }
  const video = data.roles.find(role => role.id === 'role-video');
  if (video) {
    let changed = false;
    if (video.description === '把适合视频的母稿拆成开场、章节、字幕点与结尾行动，为后续视频能力预留结构。') {
      video.description = '把适合视频的母稿拆成开场、章节、字幕点与结尾行动，并用视频生成完成镜头。';
      changed = true;
    }
    if (video.tools.includes('视频能力槽（未连接）')) {
      video.tools = video.tools.map(tool => tool === '视频能力槽（未连接）' ? '视频生成 · Seedance 2.5 Flash' : tool);
      changed = true;
    }
    if (changed) {
      video.revision += 1;
      video.updatedAt = now;
    }
  }
}

/**
 * Idempotently adds the initial multimodal Skills and their real model
 * profiles to fresh or existing v2 data. Untouched old placeholder slots are
 * removed; user-authored skills and configured models are never replaced.
 */
export function ensureMediaLibrary(data: StudioData, now: string): void {
  if (!Array.isArray(data.media)) data.media = [];
  const legacyPlaceholders = new Set(['model-cover-slot', 'model-video-slot']);
  data.models = data.models.filter(model => !(
    legacyPlaceholders.has(model.id) && !model.model && model.provider === '未连接'
  ));
  for (const profile of builtinMediaModels(now)) {
    const alreadyThere = data.models.some(model => model.id === profile.id || (
      model.provider === profile.provider && model.model === profile.model && model.capability === profile.capability
    ));
    if (!alreadyThere) data.models.push(profile);
  }
  const skillIds = new Set(data.skills.map(skill => skill.id));
  for (const skill of builtinMediaSkills(now)) {
    if (!skillIds.has(skill.id)) data.skills.push(skill);
  }
  refreshLegacyRoleCopy(data, now);
}

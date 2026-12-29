export const PLUGIN_ID = '@wujiaming88/dsh-creator-studio';
export const STUDIO_API_PREFIX = '/creator-studio/api';

/** Official MemOS local Viewer default loopback address. */
export const MEMOS_VIEWER_URL = 'http://127.0.0.1:18801';
export const PRODUCT_NAME = '雕龙阁';
export const PRODUCT_NAME_EN = 'Creator Studio';
export const DSH_ENVIRONMENT_ID = 'dsh';
export const CODEX_RUNTIME_ID = 'codex';
export const CLAUDE_CODE_RUNTIME_ID = 'claude-code';
export const EXECUTION_RUNTIME_IDS = ['dsh', 'codex', 'claude-code'] as const;
export const BRIEF_SAVE_TOOL_NAME = 'creator_studio_brief_save';
export const SKILL_SAVE_TOOL_NAME = 'creator_studio_skill_save';
export const EXECUTION_COMPLETE_TOOL_NAME = 'creator_studio_execution_complete';
export const IMAGE_GENERATE_TOOL_NAME = 'creator_studio_image_generate';
export const VIDEO_GENERATE_TOOL_NAME = 'creator_studio_video_generate';
export const AUDIO_GENERATE_TOOL_NAME = 'creator_studio_audio_generate';
export const THREE_D_GENERATE_TOOL_NAME = 'creator_studio_3d_generate';
export const MAX_CREATION_ATTACHMENTS = 8;
/** Streaming attachment upload limit (browser → Host / remote runtime → DSH). */
export const MAX_ATTACHMENT_BYTES = 200 * 1024 * 1024;
/** Legacy base64 JSON action limit; the streaming endpoint is the supported path for larger files. */
export const MAX_JSON_ATTACHMENT_BYTES = 20 * 1024 * 1024;
/** Streaming deliverable download limit. */
export const MAX_ARTIFACT_DOWNLOAD_BYTES = 2 * 1024 * 1024 * 1024;
/** Long-running upload timeout shared by local and remote clients. */
export const ATTACHMENT_UPLOAD_TIMEOUT_MS = 30 * 60 * 1000;

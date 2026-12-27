import type { StudioEngine } from './studio';
import { SKILL_SAVE_TOOL_NAME } from '../shared/constants';
import { toolOperationMetadata } from './brief-tool';

/**
 * The single Agent-facing write path for Skill authoring. It shares
 * `StudioEngine.dispatch` with every UI action, so Agent Skills folder
 * validation and persistence are identical. The tool is registered on Creator
 * Studio agent scopes, including resumed native DSH sessions; its description
 * tells the Agent to use it only inside a 雕龙阁 Skill conversation.
 */
export function createSkillSaveTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: SKILL_SAVE_TOOL_NAME,
    description: [
      '把用户正在雕龙阁里与你共创的 Skill 保存回雕龙阁 Skill 库。',
      '只有当你正在参与雕龙阁的 Skill 创作会话、并且已经有一份可保存的 Skill 文件夹时才调用；普通内容创作或其他编程会话不要调用。',
      '每个 Skill 是符合 Agent Skills 开放标准（https://agentskills.io/specification）的文件夹：files 必须是完整数组 [{path,content}]；根目录必须有 SKILL.md，SKILL.md 以 YAML frontmatter 开头，必填 name 与 description，name 必须等于文件夹名 slug（1-64 个小写字母/数字/连字符，无首尾或连续连字符），description 1-1024 字符且说明做什么与何时使用；可选 license、compatibility（≤500 字符）、metadata（字符串映射）、allowed-tools（字符串）；frontmatter 不允许其他字段。SKILL.md 后必须有非空 Markdown 正文。',
      '可选文件放在 references/、scripts/、assets/ 等相对路径；只支持 UTF-8 文本，最多 32 个文件、单文件 ≤64,000 字符、全文件夹 ≤256,000 字符，不支持二进制或执行脚本。每次保存都必须提交完整文件夹（不是局部补丁）；新建不要传 skillId，必须传 slug、显示名称 name、files，可传 category；迭代已有 Skill 传 skillId + files，可选 name/category，slug 创建后不可改。',
      '不要把 frontmatter description 另传到顶层 description 字段；不要传旧版 content 字符串。调用成功后才算已保存；此后每次修改都要再次调用。',
    ].join(''),
    parameters: {
      type: 'object',
      properties: {
        skillId: { type: 'string', description: '正在迭代的已有 Skill id；新建时不要传。' },
        slug: { type: 'string', description: '新建必填：Skill 文件夹名，也是 SKILL.md frontmatter 的 name。仅小写 a-z、0-9 与单个连字符，1-64 字符；创建后不可修改。' },
        name: { type: 'string', description: '新建必填：Studio 里显示的人类可读名称（简短、可用中文）；它不是标准 frontmatter 的 name。迭代时可选。' },
        category: { type: 'string', description: '分类，例如：核实、写作、格式、审稿、自定义。新建缺省为自定义。' },
        files: {
          type: 'array',
          description: '完整 Skill 文件夹的 UTF-8 文本快照。必须包含根 SKILL.md（YAML frontmatter + Markdown 正文）以及所有要保留的可选文件；每次保存都要传完整数组。',
          items: {
            type: 'object',
            properties: {
              path: { type: 'string', description: '相对 Skill 根目录的 POSIX 路径，例如 SKILL.md、references/checklist.md、scripts/check.py。' },
              content: { type: 'string', description: '该文件的完整 UTF-8 文本内容。' },
            },
            required: ['path', 'content'],
            additionalProperties: false,
          },
        },
      },
      required: ['files'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          skillId: { type: 'string' },
          created: { type: 'boolean' },
          slug: { type: 'string' },
        },
        required: ['skillId', 'created', 'slug'],
        additionalProperties: false,
      },
      render: (_args: unknown, value: any) => [{
        type: 'text',
        text: value.created
          ? `已创建并保存符合 Agent Skills 标准的 Skill 文件夹 ${value.slug}/（id: ${value.skillId}）。之后每次修改都要再次调用 creator_studio_skill_save 保存完整文件夹，并告诉用户已保存。`
          : `已保存 Skill 文件夹 ${value.slug}/ 的草稿（id: ${value.skillId}）。请在回复中告诉用户已保存，并邀请用户继续提出修改。`,
      }],
    },
    host: 'independent',
    timeoutMs: 30000,
    isConcurrencySafe: () => false,
    async execute(args: unknown, exec?: any): Promise<unknown> {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('creator_studio_skill_save 需要一个对象参数。');
      }
      const sessionId = String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
      const { _tool: _untrustedMetadata, ...extra } = args as Record<string, unknown>;
      const payload = { ...extra, ...(sessionId ? { sessionId } : {}), ...toolOperationMetadata(exec, sessionId, SKILL_SAVE_TOOL_NAME) };
      const response = await engine.dispatch({ type: 'skill.agentSave', payload });
      return response.result;
    },
  };
}

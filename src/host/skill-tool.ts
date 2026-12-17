import type { StudioEngine } from './studio';
import { SKILL_SAVE_TOOL_NAME } from '../shared/constants';

/**
 * The single Agent-facing write path for Skill authoring. It shares
 * `StudioEngine.dispatch` with every UI action, so validation and persistence
 * are identical. The tool is registered globally because a resumed native DSH
 * session no longer runs the original `agents.create` setup scope; its
 * description tells the Agent to use it only inside a 雕龙阁 Skill conversation.
 */
export function createSkillSaveTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: SKILL_SAVE_TOOL_NAME,
    description: [
      '把用户正在雕龙阁里与你共创的 Skill 保存回雕龙阁 Skill 库。',
      '只有当你正在参与雕龙阁的 Skill 创作会话、并且已经有一份可保存的 Skill 草稿时才调用；普通内容创作或其他编程会话不要调用。',
      '新建时不要传 skillId（需要 name、description、category 和 content）；迭代已有 Skill 时传 skillId（可只更新 content，或一并修改名称、说明、分类）。',
      'content 必须是完整的 Markdown 正文，不是摘要或占位符。调用成功后才算已保存；此后每次修改都要再次调用。',
    ].join(''),
    parameters: {
      type: 'object',
      properties: {
        skillId: { type: 'string', description: '正在迭代的已有 Skill id；新建时不要传。' },
        name: { type: 'string', description: 'Skill 名称，简短、具体；新建时必填。' },
        description: { type: 'string', description: '一句说明这个 Skill 解决什么问题、怎么用。' },
        category: { type: 'string', description: '分类，例如：核实、写作、渠道、审稿、自定义。' },
        content: { type: 'string', description: '完整的 Skill 正文（Markdown）。每次保存都传完整的当前版本。' },
      },
      required: ['content'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          skillId: { type: 'string' },
          created: { type: 'boolean' },
        },
        required: ['skillId', 'created'],
        additionalProperties: false,
      },
      render: (_args: unknown, value: any) => [{
        type: 'text',
        text: value.created
          ? `已创建并保存 Skill（id: ${value.skillId}）。之后每次修改都要再次调用 creator_studio_skill_save 保存，并告诉用户已保存。`
          : `已保存 Skill 草稿（id: ${value.skillId}）。请在回复中告诉用户已保存，并邀请用户继续提出修改。`,
      }],
    },
    host: 'independent',
    timeoutMs: 30000,
    isConcurrencySafe: () => false,
    async execute(args: unknown): Promise<unknown> {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('creator_studio_skill_save 需要一个对象参数。');
      }
      const payload = args as Record<string, unknown>;
      const response = await engine.dispatch({ type: 'skill.agentSave', payload });
      return response.result;
    },
  };
}

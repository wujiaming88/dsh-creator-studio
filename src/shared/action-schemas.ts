import { z } from 'zod';
import { skillFileSchema } from './schemas';

/**
 * Request-boundary schemas for every supported Studio action.
 *
 * These validate *shape* only. Domain rules (required values, state transitions,
 * digest checks, topic validation, etc.) stay in StudioEngine with their
 * existing Chinese messages and codes. Every object is loose so adding a
 * payload field is a deliberate, reviewable change to its action schema rather
 * than accidental stripping.
 */
const text = z.string().optional();
const textList = z.array(z.string()).optional();
const modelInput = z.looseObject({
  provider: z.string(),
  model: z.string(),
  label: z.string(),
  reasoningEffort: z.string().optional(),
  reasoningLabel: z.string().optional(),
});
const executionInput = z.looseObject({
  environmentId: z.string().optional(),
  agentId: z.string().nullable().optional(),
}).optional();

export const actionPayloadSchemas: Record<string, z.ZodType<Record<string, unknown>>> = {
  'role.save': z.looseObject({
    roleId: text, id: text, name: text, description: text, instructions: text, skillIds: textList,
    execution: executionInput, model: z.union([modelInput, z.null()]).optional(),
  }),
  'role.delete': z.looseObject({ roleId: text, id: text }),
  'skill.publish': z.looseObject({ skillId: text, id: text, note: text }),
  'skill.rollback': z.looseObject({ skillId: text, id: text }),
  'skill.delete': z.looseObject({ skillId: text, id: text }),
  'skill.agentSave': z.looseObject({ skillId: text, id: text, name: text, category: text, slug: text, files: z.array(skillFileSchema).optional() }),
  'skill.upload': z.looseObject({ files: z.array(skillFileSchema).optional() }),
  'skill.compare': z.looseObject({ skillId: text, input: text, a: z.unknown().optional(), b: z.unknown().optional(), criteria: z.string().optional() }),
  'skill.authoring.start': z.looseObject({ skillId: text, id: text, request: text }),
  'brief.submit': z.looseObject({ sessionId: text, title: text, content: text }),
  'creation.execute': z.looseObject({ creationId: text, title: text, content: text }),
  'execution.complete': z.looseObject({
    sessionId: text,
    deliverables: z.array(z.string().max(500)).max(80).optional(),
  }),
  'attachment.add': z.looseObject({ data: text, mediaType: text, name: text, uploadId: text }),
  'attachment.remove': z.looseObject({ attachmentId: text }),
  'attachment.clear': z.looseObject({}),
  'model.catalog': z.looseObject({}),
  'conversation.create': z.looseObject({}),
  'conversation.select': z.looseObject({ conversationId: text }),
  'conversation.bot.set': z.looseObject({ botId: z.string().nullable().optional(), conversationId: text }),
  'conversation.model.set': z.looseObject({ conversationId: text, model: z.union([modelInput, z.null()]).optional() }),
  'conversation.runtime.set': z.looseObject({
    conversationId: text, runtime: z.enum(['dsh', 'codex', 'claude-code']),
    model: text, reasoningEffort: text, mode: text,
  }),
  'conversation.chat': z.looseObject({ text: z.string(), attachmentIds: textList, botId: text }),
  'conversation.rename': z.looseObject({ conversationId: text, title: text }),
  'conversation.archive': z.looseObject({ conversationId: text }),
  'conversation.restore': z.looseObject({ conversationId: text }),
  'conversation.delete': z.looseObject({ conversationId: text }),
};

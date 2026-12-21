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
const nullableText = z.string().nullable().optional();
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
  'channel.save': z.looseObject({ channelId: text, id: text, name: text, platform: text, format: text, color: text, context: text }),
  'channel.delete': z.looseObject({ channelId: text, id: text }),
  'skill.publish': z.looseObject({ skillId: text, id: text, note: text }),
  'skill.rollback': z.looseObject({ skillId: text, id: text }),
  'skill.delete': z.looseObject({ skillId: text, id: text }),
  'skill.agentSave': z.looseObject({ skillId: text, id: text, name: text, category: text, slug: text, files: z.array(skillFileSchema).optional() }),
  'skill.upload': z.looseObject({ files: z.array(skillFileSchema).optional() }),
  'skill.compare': z.looseObject({ skillId: text, input: text, a: z.unknown().optional(), b: z.unknown().optional(), criteria: z.string().optional() }),
  'skill.authoring.start': z.looseObject({ skillId: text, id: text, request: text }),
  'creation.start': z.looseObject({ idea: text, roleId: text, channelIds: textList, attachmentIds: textList }),
  'brief.submit': z.looseObject({ sessionId: text, title: text, content: text }),
  'creation.execute': z.looseObject({ creationId: text, title: text, content: text }),
  'creation.draft.save': z.looseObject({ idea: text, roleId: nullableText, channelIds: textList }),
  'creation.draft.clear': z.looseObject({}),
  'creation.attachment.add': z.looseObject({ data: text, mediaType: text, name: text }),
  'creation.attachment.remove': z.looseObject({ attachmentId: text }),
  'creation.complete': z.looseObject({ creationId: text }),
  'execution.complete': z.looseObject({
    sessionId: text,
    deliverables: z.array(z.string().max(500)).max(80).optional(),
  }),
  'creation.reopen': z.looseObject({ creationId: text }),
  'creation.archive': z.looseObject({ creationId: text }),
  'creation.restore': z.looseObject({ creationId: text }),
  'creation.delete': z.looseObject({ creationId: text }),
  'creation.reuse': z.looseObject({ creationId: text }),
  'model.catalog': z.looseObject({}),
  'main.conversation.create': z.looseObject({}),
  'main.conversation.select': z.looseObject({ conversationId: text }),
  'main.conversation.rename': z.looseObject({ conversationId: text, title: text }),
  'main.conversation.archive': z.looseObject({ conversationId: text }),
  'main.conversation.restore': z.looseObject({ conversationId: text }),
  'main.conversation.delete': z.looseObject({ conversationId: text }),
  'main.start': z.looseObject({}),
  'main.chat': z.looseObject({ text: z.string(), attachmentIds: textList }),
  'main.model.save': z.looseObject({ model: z.unknown().optional() }),
  'main.task.start': z.looseObject({ mainSessionId: text, idea: text, roleId: text, channelIds: textList, attachmentIds: textList }),
  'main.task.revise': z.looseObject({ mainSessionId: text, creationId: text, message: text }),
  'main.job.status': z.looseObject({ mainSessionId: text, jobId: text }),
  'main.job.worker_event': z.looseObject({ jobId: text, event: z.unknown().optional(), generation: z.unknown().optional() }),
  'main.skill.start': z.looseObject({ mainSessionId: text, skillId: text, request: text, mode: text }),
  'main.skill.followup': z.looseObject({ mainSessionId: text, jobId: text, skillId: text, message: text }),
  'main.skill.compare': z.looseObject({ mainSessionId: text, skillId: text, input: text, a: z.unknown().optional(), b: z.unknown().optional(), criteria: text, judge: z.unknown().optional() }),
  'main.skill.compare_done': z.looseObject({ jobId: text, result: z.unknown().optional() }),
  'main.skill.compare_failed': z.looseObject({ jobId: text, error: text }),
  'main.request.publish': z.looseObject({ mainSessionId: text, skillId: text, jobId: text }),
  'main.approval.decide': z.looseObject({ approvalId: text, approved: z.boolean().optional() }),
};

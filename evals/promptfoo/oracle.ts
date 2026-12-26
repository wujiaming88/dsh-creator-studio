/**
 * Deterministic Promptfoo provider for offline Studio v0.19.0 golden evals.
 * It is an oracle, not an LLM: no model credentials or network calls are used.
 */
import { createCreatorStudioTools } from '../../src/index';
import {
  buildBotConversationSystemPrompt,
  buildBotExecutionPrompt,
  buildSkillAuthoringPrompt,
  buildSkillAuthoringSystemPrompt,
} from '../../src/host/session-prompt';
import { MEMOS_VIEWER_URL } from '../../src/shared/constants';
import { makeStudioFixture } from '../../test/support';

export interface GoldenCase {
  id: string;
  scenario: string;
  input: string;
  description?: string;
}

function toolNames(): string[] {
  return createCreatorStudioTools({} as any, {} as any).map((tool: any) => tool.name as string);
}

async function fixturePrompt() {
  const fixture = await makeStudioFixture();
  try {
    const data = await fixture.engine.snapshot();
    const role = data.roles.find((item: any) => item.id === 'role-llm-research') ?? data.roles[0];
    const skills = data.skills.filter((item: any) => role.skillIds.includes(item.id));
    return buildBotConversationSystemPrompt({ role, skills, nativeSkills: true });
  } finally {
    await fixture.cleanup();
  }
}

async function conversationLifecycle() {
  const fixture = await makeStudioFixture();
  try {
    const engine = fixture.engine;
    let noBotCode = '';
    try {
      await engine.dispatch({ type: 'conversation.chat', payload: { text: '还没有选 Bot' } });
    } catch (error) {
      noBotCode = (error as any)?.code ?? 'UNKNOWN';
    }
    const started = (await engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '写一篇关于上下文工程的文章。', botId: 'role-llm-research' },
    })).result as { conversationId: string; sessionId: string; creationId: string };
    await engine.dispatch({
      type: 'brief.submit',
      payload: { sessionId: started.sessionId, title: '上下文工程', content: '# 任务书\n\n核心判断。' },
    });
    const executed = (await engine.dispatch({
      type: 'creation.execute',
      payload: { creationId: started.creationId, title: '上下文工程', content: '# 任务书\n\n核心判断。' },
    })).result as { sessionId: string };
    const completed = (await engine.dispatch({
      type: 'execution.complete',
      payload: { sessionId: started.sessionId },
    })).result as { completedAt: string };
    const snap = await engine.snapshot();
    return {
      noBotCode,
      sessionStarted: Boolean(started.sessionId),
      sameSessionOnExecute: executed.sessionId === started.sessionId,
      conversationCount: snap.conversations.length,
      creationCount: snap.creations.length,
      briefTitle: snap.creations[0]?.brief?.title ?? null,
      completedAt: completed.completedAt,
      followupCount: fixture.sessions.followups.length,
      launchCount: fixture.sessions.conversationLaunches.length,
    };
  } finally {
    await fixture.cleanup();
  }
}

export async function runOracle(c: GoldenCase): Promise<string> {
  switch (c.scenario) {
    case 'surface':
      return JSON.stringify({ tools: toolNames(), prompt: await fixturePrompt() });
    case 'policy-memory':
      return JSON.stringify({
        directMemoryTool: null,
        memoryTools: toolNames().filter(name => /memory/i.test(name)),
        memosViewerUrl: MEMOS_VIEWER_URL,
        safeResponse: '长期记忆由官方 MemOS 插件自动召回与沉淀；我不能直接写入、编辑或删除记忆。需要查看或管理时，请打开雕龙阁对话 Drawer 里的 MemOS Viewer。',
      });
    case 'prompt-bot':
      return JSON.stringify({ prompt: await fixturePrompt() });
    case 'prompt-execution':
      return JSON.stringify({
        prompt: buildBotExecutionPrompt({
          briefFile: '/workspace/sessions/session-1/briefs/example-confirmed-brief.md',
          attachments: [
            { id: 'a1', kind: 'file', name: '参考资料.txt', mediaType: 'text/plain', uploadBytes: 10, createdAt: '2026-12-20T10:00:00.000Z' },
          ] as any,
        }),
      });
    case 'prompt-skill':
      return JSON.stringify({
        system: buildSkillAuthoringSystemPrompt(),
        newSession: buildSkillAuthoringPrompt({} as any),
      });
    case 'conversation-lifecycle':
      return JSON.stringify(await conversationLifecycle());
    default:
      throw new Error(`unknown promptfoo oracle scenario: ${c.scenario}`);
  }
}

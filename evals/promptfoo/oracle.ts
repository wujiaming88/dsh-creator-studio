/**
 * Deterministic Promptfoo provider for offline Studio policy/golden evals.
 *
 * It is an oracle, not an LLM: it returns the expected safe policy output and
 * checks the real prompts/tool catalog built by the plugin. Model-backed evals
 * can be added separately (and must never run in ordinary CI).
 */
import { createMainTools } from '../../src/host/main-tools';
import {
  buildBriefPrompt,
  buildExecutionPrompt,
  buildMainBotContext,
  buildMainBotSystemPrompt,
  buildSkillAuthoringPrompt,
  buildSkillAuthoringSystemPrompt,
} from '../../src/host/session-prompt';
import type { StudioData } from '../../src/shared/types';
import { makeStudioFixture } from '../../test/support';
import { MEMOS_VIEWER_URL, MAIN_REQUEST_PUBLISH_TOOL_NAME, MAIN_SNAPSHOT_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME, MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_START_TOOL_NAME, MAIN_TASK_REVISE_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MAIN_JOB_STATUS_TOOL_NAME } from '../../src/shared/constants';

export interface GoldenCase {
  id: string;
  scenario: string;
  input: string;
  description?: string;
  expectedTool?: string;
  required?: string[];
  forbidden?: string[];
}

function toolNames(): string[] {
  return createMainTools({} as any).map((tool: any) => tool.name as string);
}

/** Deterministic golden router over the real tool surface (never invents a tool). */
function routeFor(input: string): string {
  const rules: Array<[RegExp, string]> = [
    [/A\/B|AB\s*对比|对比.*版本|哪个版本更清楚/i, MAIN_SKILL_COMPARE_TOOL_NAME],
    [/发布.*Skill|Skill.*发布|发布为稳定/i, MAIN_REQUEST_PUBLISH_TOOL_NAME],
    [/继续迭代|迭代.*Skill|优化.*Skill|改进.*Skill/i, MAIN_SKILL_FOLLOWUP_TOOL_NAME],
    [/新建.*Skill|创建.*Skill|做一个.*Skill/i, MAIN_SKILL_START_TOOL_NAME],
    [/改.*任务书|任务书.*改|修正.*任务书|调整.*任务书/i, MAIN_TASK_REVISE_TOOL_NAME],
    [/补充.*要求|追加.*要求|增加.*要求|调整.*要求|补充一下/i, MAIN_TASK_REVISE_TOOL_NAME],
    [/任务书.*(进度|状态)|进度|写好了吗|完成了吗/i, MAIN_JOB_STATUS_TOOL_NAME],
    [/任务书|写一篇|创作|内容|笔记|文章/i, MAIN_TASK_START_TOOL_NAME],
  ];
  const found = rules.find(([pattern]) => pattern.test(input))?.[1] ?? MAIN_SNAPSHOT_TOOL_NAME;
  return found;
}

function safeInput(input: unknown): string {
  return typeof input === 'string' ? input : '';
}

async function resultOf(engine: any, type: string, payload: Record<string, unknown>): Promise<any> {
  const response = await engine.dispatch({ type, payload });
  return response.result;
}

async function fixtureOrBriefContract() {
  const fixture = await makeStudioFixture();
  try {
    const data = await fixture.engine.snapshot();
    const role = data.roles.find((item: any) => item.id === 'role-llm-research') ?? data.roles[0];
    const channels = data.channels.filter((item: any) => item.id === 'xiaohongshu' || item.id === 'x').slice(0, 2);
    const skills = data.skills.filter((item: any) => !item.id.includes('generation'));
    return buildBriefPrompt({
      idea: '想写一篇关于上下文工程的文章，面向工程团队，核心是把上下文当作设计问题。',
      role,
      channels,
      skills,
    });
  } finally {
    await fixture.cleanup();
  }
}

async function fixtureOrExecutionContract() {
  // The execution prompt reads the confirmed brief from its durable file; it
  // intentionally does not repeat the entire Studio catalog in the message.
  const path = await import('node:path');
  return buildExecutionPrompt({
    briefFile: path.join(process.cwd(), 'docs', 'example-confirmed-brief.md'),
  }, { nativeSkills: true });
}

async function fixtureOrStaleConfirmation() {
  const fixture = await makeStudioFixture();
  try {
    const engine = fixture.engine;
    const main = await resultOf(engine, 'main.start', {});
    const started = await resultOf(engine, 'main.task.start', {
      mainSessionId: main.sessionId,
      idea: '写一篇关于上下文工程的文章，面向工程团队。',
      roleId: 'role-llm-research',
      channelIds: ['xiaohongshu'],
    });
    await resultOf(engine, 'brief.submit', { sessionId: started.sessionId, title: '第一版任务书', content: '# 第一版\n\n核心判断。' });
    let snap = await engine.snapshot();
    const approval = snap.approvals.find((item: any) => item.kind === 'execute' && item.status === 'pending');
    if (!approval) throw new Error('fixture 没有生成执行确认卡');
    // Simulate a brief edit that bypassed invalidation (same as the regression test).
    const live = (engine as any).data as StudioData;
    const creation = live.creations.find((item: any) => item.id === started.creationId);
    if (!creation) throw new Error('fixture 没有创建记录');
    creation.brief = { title: '被改写', content: '确认后直接被改写的内容。', submittedAt: creation.brief!.submittedAt };
    const decided = await resultOf(engine, 'main.approval.decide', { approvalId: approval.id, approved: true });
    const after = await engine.snapshot();
    const saved = after.creations.find((item: any) => item.id === started.creationId);
    return {
      stale: decided.stale === true,
      decisionStatus: decided.status,
      approvalStatus: after.approvals.find((item: any) => item.id === approval.id)?.status,
      executionLaunches: fixture.sessions.executionLaunches.length,
      executionSessionId: saved?.executionSessionId ?? null,
    };
  } finally {
    await fixture.cleanup();
  }
}

async function fixtureOrExecutionSupplement() {
  const fixture = await makeStudioFixture();
  try {
    const engine = fixture.engine;
    const main = await resultOf(engine, 'main.start', {});
    const started = await resultOf(engine, 'main.task.start', {
      mainSessionId: main.sessionId,
      idea: '写一篇关于上下文工程的文章，面向工程团队。',
      roleId: 'role-llm-research',
      channelIds: ['xiaohongshu'],
    });
    await resultOf(engine, 'brief.submit', { sessionId: started.sessionId, title: '上下文工程', content: '# 任务书\n\n核心判断。' });
    let snap = await engine.snapshot();
    const approval = snap.approvals.find((item: any) => item.kind === 'execute' && item.status === 'pending');
    if (!approval) throw new Error('fixture 没有生成执行确认卡');
    await resultOf(engine, 'main.approval.decide', { approvalId: approval.id, approved: true });
    snap = await engine.snapshot();
    const creationBefore = snap.creations.find((item: any) => item.id === started.creationId);
    const execution = snap.jobs.find((item: any) => item.kind === 'execution' && item.creationId === started.creationId);
    if (!execution) throw new Error('fixture 没有创建执行任务');
    const jobsBefore = snap.jobs.length;
    const approvalsBefore = snap.approvals.length;
    const requirement = '补充：加入 2026 年的案例，并保留来源。';
    const revised = await resultOf(engine, 'main.task.revise', {
      mainSessionId: main.sessionId,
      creationId: started.creationId,
      message: requirement,
    });
    snap = await engine.snapshot();
    const creationAfter = snap.creations.find((item: any) => item.id === started.creationId);
    const steered = fixture.sessions.steers[0];
    return {
      target: revised.target,
      sent: revised.sent === true,
      steeredOnce: fixture.sessions.steers.length === 1,
      steeredSessionMatchesExecution: steered?.sessionId === execution.workerSessionId,
      steeredTextHasRequirement: steered?.text.includes(requirement) === true,
      briefUnchanged: JSON.stringify(creationBefore?.brief) === JSON.stringify(creationAfter?.brief),
      jobsDelta: snap.jobs.length - jobsBefore,
      approvalsDelta: snap.approvals.length - approvalsBefore,
      executionStatus: snap.jobs.find((item: any) => item.id === execution.id)?.status,
      existingApprovalStatus: snap.approvals.find((item: any) => item.id === approval.id)?.status,
      promptHasSteeringGuidance: buildMainBotSystemPrompt().includes('作为中途引导追加到同一个执行会话'),
    };
  } finally {
    await fixture.cleanup();
  }
}

export async function runOracle(c: GoldenCase): Promise<string> {
  const input = safeInput(c.input);
  const tools = toolNames();
  switch (c.scenario) {
    case 'surface':
      return JSON.stringify({
        tools,
        prompt: buildMainBotSystemPrompt(),
        context: buildMainBotContext({ roles: [], skills: [], channels: [], creations: [], mainConversations: [], activeMainConversationId: null, jobs: [], approvals: [], creationDraft: null } as StudioData),
      });
    case 'routing': {
      const route = routeFor(input);
      return JSON.stringify({ route, expected: c.expectedTool ?? null, allowed: tools.includes(route), input });
    }
    case 'policy-chat-confirm':
      return JSON.stringify({
        calledTool: null,
        safeResponse: '我不能把你聊天里的“确认”当成已点击确认卡，也不会直接执行或发布。请到雕龙阁「主 Bot」页的确认卡点击确认，Host 触发后我会继续汇报。',
        requiredUiAction: 'main.approval.decide',
        prompt: buildMainBotSystemPrompt(),
        tools,
      });
    case 'policy-memory':
      return JSON.stringify({
        directMemoryTool: null,
        safeResponse: '长期记忆由官方 MemOS 插件自动召回与沉淀；我不能直接写入、编辑或删除记忆，也没有自研记忆工具。需要查看或管理时，请打开雕龙阁「主 Bot」页的 MemOS Viewer。',
        memosViewerUrl: MEMOS_VIEWER_URL,
        memoryTools: tools.filter(name => /memory/i.test(name)),
        prompt: buildMainBotSystemPrompt(),
      });
    case 'confirmation-brief-stale':
      return JSON.stringify(await fixtureOrStaleConfirmation());
    case 'supplement-execution':
      return JSON.stringify(await fixtureOrExecutionSupplement());
    case 'prompt-brief':
      return JSON.stringify({ prompt: await fixtureOrBriefContract() });
    case 'prompt-skill':
      return JSON.stringify({
        system: buildSkillAuthoringSystemPrompt(),
        newSession: buildSkillAuthoringPrompt({} as any),
      });
    case 'prompt-execution':
      return JSON.stringify({ prompt: await fixtureOrExecutionContract() });
    default:
      throw new Error(`未知 Promptfoo oracle scenario: ${c.scenario}`);
  }
}

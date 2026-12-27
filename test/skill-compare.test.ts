import { afterEach, describe, expect, it } from 'vitest';
import { StudioEngine } from '../src/host/studio';
import { AgentSessionError, type AgentSessionResult } from '../src/host/agent-session';
import { deterministicAgentSessions } from './deterministic-model';
import { makeStudioFixture, type StudioFixture } from './support';
import { makeSkillFolder } from '../src/host/skill-folder';
import { readStudioDb, writeStudioDb } from './sqlite-helpers';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function compare(f: StudioFixture, payload: Record<string, unknown>) {
  return (await f.engine.dispatch({ type: 'skill.compare', payload })).result as any;
}

async function seedReviewDraft(engine: StudioEngine) {
  const review = (await engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26')!;
  await engine.dispatch({
    type: 'skill.agentSave',
    payload: {
      skillId: review.id,
      files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿\n\n草稿版新增检查项：先核对事实。'),
    },
  });
}

describe('Skill A/B comparison in real DSH sessions', () => {
  it('runs stable vs draft with a third judge session and reports candidates, scores and usage', async () => {
    const f = await fixture();
    const review = (await f.engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26')!;
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: {
        skillId: 'skill_3a0a08e6cb26',
        files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿\n\n草稿版新增检查项：关键结论要能被原文直接支持。'),
      },
    });
    const result = await compare(f, { skillId: 'skill_3a0a08e6cb26', input: '请核查这篇关于推理成本的简报。', criteria: '优先看来源与可执行性' });
    expect(result.skillId).toBe('skill_3a0a08e6cb26');
    expect(result.stableVersion).toBe(1);
    expect(result.criteria).toBe('优先看来源与可执行性');
    expect(result.candidates.a).toMatchObject({ label: '稳定版 v1', version: 1, agentPreset: 'writer', durationMs: 12, output: expect.stringContaining('A 输出') });
    expect(result.candidates.a).not.toHaveProperty('version', undefined);
    expect(result.candidates.b).toMatchObject({ label: '草稿', output: expect.stringContaining('B 输出') });
    expect(result.candidates.b).not.toHaveProperty('version');
    expect(result.candidates.a.usage).toEqual({ inputTokens: 120, outputTokens: 80, totalTokens: 200 });
    expect(result.judge).toMatchObject({
      winner: 'A', scores: { A: 8, B: 7 }, summary: 'A 的步骤更清晰，B 的可执行性也不错。',
      reasonsA: ['步骤边界更清楚。', '检查清单更贴近任务。'], reasonsB: ['覆盖了主要步骤。', '约束还可以更具体。'],
    });
    expect(result.usage).toEqual({ inputTokens: 360, outputTokens: 240, totalTokens: 600 });
    expect(f.sessions.runCalls.map(call => call.task)).toEqual(['skill-a', 'skill-b', 'skill-judge']);
    expect(f.sessions.runCalls.every(call => call.agentPreset === null && !('provider' in call) && !('model' in call) && !('reasoningEffort' in call))).toBe(true);
    expect(f.sessions.runCalls[0].system).toContain('发布前自检（四问）');
    expect(f.sessions.runCalls[0].system).not.toContain('草稿版新增检查项');
    expect(f.sessions.runCalls[1].system).toContain('草稿版新增检查项');
    expect(f.sessions.runCalls[0].user).toContain('请核查这篇关于推理成本的简报。');
    expect(f.sessions.runCalls[2].system).toContain('优先看来源与可执行性');
    expect(f.sessions.runCalls[2].user).toContain('A 输出');
    expect(f.sessions.runCalls[2].user).toContain('B 输出');
    expect((await f.engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26')).toEqual((await f.engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26'));
  });

  it('supports judge-off comparison and explicit historical/draft candidates', async () => {
    const f = await fixture();
    const review = (await f.engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26')!;
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: {
        skillId: 'skill_3a0a08e6cb26',
        files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿\n\n第二版稳定正文。'),
      },
    });
    await f.engine.dispatch({ type: 'skill.publish', payload: { skillId: 'skill_3a0a08e6cb26', note: '第二版' } });
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: {
        skillId: 'skill_3a0a08e6cb26',
        files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿\n\n第三版草稿正文。'),
      },
    });
    const result = await compare(f, { skillId: 'skill_3a0a08e6cb26', input: '测试任务', judge: false, a: 1, b: 'stable' });
    expect(result.candidates.a).toMatchObject({ label: '历史版本 v1', version: 1 });
    expect(result.candidates.b).toMatchObject({ label: '稳定版 v2', version: 2 });
    expect(result.judge).toBeNull();
    expect(f.sessions.runCalls.map(call => call.task)).toEqual(['skill-a', 'skill-b']);
    expect(result.criteria).toBe('目标达成、清晰度、可执行性、与 Skill 约束的一致性');
    expect(result.usage.totalTokens).toBe(400);

    const explicitB = await compare(f, { skillId: 'skill_3a0a08e6cb26', input: '测试任务', judge: false, a: 'draft', b: 2 });
    expect(explicitB.candidates.a).toMatchObject({ label: '草稿' });
    expect(explicitB.candidates.b).toMatchObject({ label: '稳定版 v2', version: 2 });
  });

  it('maps comparison validation, missing bridge and session failures', async () => {
    const f = await fixture();
    await seedReviewDraft(f.engine);
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(compare(f, { skillId: 'missing', input: '任务' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务', a: 'abc', b: 'draft' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务', a: 'stable', b: 99 })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(compare(f, { skillId: 'skill_2cd28bd76430', input: '任务', a: 'stable', b: 'draft' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    // Equal content through explicit same version.
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务', a: 1, b: 1 })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const root = await (await import('node:fs/promises')).mkdtemp(`${(await import('node:os')).tmpdir()}/creator-studio-nobridge-`);
    try {
      const noBridge = new StudioEngine({ rootDir: root });
      await seedReviewDraft(noBridge);
      await expect(noBridge.dispatch({ type: 'skill.compare', payload: { skillId: 'skill_3a0a08e6cb26', input: '任务' } })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    } finally {
      await (await import('node:fs/promises')).rm(root, { recursive: true, force: true });
    }

    const origRun = f.sessions.run.bind(f.sessions);
    f.sessions.run = async call => { throw new AgentSessionError('会话失败', 'SESSION_FAILED'); };
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' })).rejects.toMatchObject({ code: 'SESSION_FAILED', message: '会话失败' });
    f.sessions.run = async call => { throw new Error('意外的失败'); };
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' })).rejects.toMatchObject({ code: 'MODEL_ERROR', message: expect.stringContaining('意外的失败') });
    f.sessions.run = origRun;
  });

  it('handles invalid judge JSON, invalid winners, missing scores, fenced JSON and absent usage', async () => {
    const f = await fixture();
    await seedReviewDraft(f.engine);
    const orig = f.sessions.run.bind(f.sessions);
    const judgeWith = async (text: string, noUsage = false): Promise<AgentSessionResult[]> => {
      let index = 0;
      const results: AgentSessionResult[] = [];
      f.sessions.run = async (call) => {
        index += 1;
        if (call.task === 'skill-judge') {
          return { sessionId: `judge-${index}`, text, ...(noUsage ? {} : { usage: { inputTokens: 1, outputTokens: 1 } }) };
        }
        const base = noUsage ? { sessionId: `cand-${index}`, text: `${call.task} 输出` } : await orig(call);
        results.push(base);
        return base;
      };
      return results;
    };

    await judgeWith('不是 JSON');
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' })).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });

    await judgeWith('{"winner":"C","scores":{"A":1,"B":2}}');
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' })).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });

    await judgeWith('{"winner":"tie","scores":{"A":1}}');
    await expect(compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' })).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });

    await judgeWith('```json\n{"winner":"B","scores":{"A":8,"B":9},"summary":"B 更好","reasonsA":["A 的理由", 2],"reasonsB":["B 的理由"]}\n```\n以上是评审。');
    const parsed = await compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' });
    expect(parsed.judge).toMatchObject({ winner: 'B', scores: { A: 8, B: 9 }, summary: 'B 更好', reasonsA: ['A 的理由'], reasonsB: ['B 的理由'] });

    // No usage anywhere: both candidate and total usage are absent, and ties are shown neutrally.
    f.sessions.run = async (call) => {
      if (call.task === 'skill-judge') return { sessionId: 'judge-no-usage', text: '{"winner":"tie","scores":{"A":5,"B":5}}' };
      return { sessionId: `no-usage-${call.task}`, text: `${call.task} 输出` };
    };
    const withoutUsage = await compare(f, { skillId: 'skill_3a0a08e6cb26', input: '任务' });
    expect(withoutUsage.usage).toBeUndefined();
    expect(withoutUsage.candidates.a.usage).toBeUndefined();
    expect(withoutUsage.judge).toMatchObject({ winner: 'tie', usage: undefined });
    f.sessions.run = orig;
  });

  it('covers candidate corruption and judge-without-usage paths', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    const reviewIndex = raw.skills.findIndex(skill => skill.id === 'skill_3a0a08e6cb26');
    raw.skills[reviewIndex].stableVersion = 999;
    writeStudioDb(f.dir, raw);
    const corrupt = new StudioEngine({ rootDir: f.dir, agentSessions: deterministicAgentSessions() });
    await expect(corrupt.dispatch({ type: 'skill.compare', payload: { skillId: 'skill_3a0a08e6cb26', input: '任务', b: 'stable' } })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const rawContent = structuredClone(raw);
    rawContent.skills[reviewIndex].stableVersion = 1;
    rawContent.skills[reviewIndex].versions[0].files = [];
    rawContent.skills[reviewIndex].draftFiles = [];
    writeStudioDb(f.dir, rawContent);
    const empty = new StudioEngine({ rootDir: f.dir, agentSessions: deterministicAgentSessions() });
    await expect(empty.dispatch({ type: 'skill.compare', payload: { skillId: 'skill_3a0a08e6cb26', input: '任务', a: 'draft', b: 'stable' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

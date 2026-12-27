import { performance } from 'node:perf_hooks';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { makeSkillFolder } from '../src/host/skill-folder';
import { configureTestModel, deterministicAgentSessions, deterministicExecutionBridge, deterministicLlm } from '../test/deterministic-model';

interface Row {
  name: string;
  iterations: number;
  mean: number;
  p95: number;
  max: number;
  budget: number;
}

const rows: Row[] = [];
let baseTick = 0;

async function measure(name: string, iterations: number, budget: number, run: (index: number) => Promise<unknown>): Promise<void> {
  const samples: number[] = [];
  for (let index = 0; index < iterations; index += 1) {
    const started = performance.now();
    await run(index);
    samples.push(performance.now() - started);
  }
  samples.sort((a, b) => a - b);
  const sum = samples.reduce((total, value) => total + value, 0);
  rows.push({
    name,
    iterations,
    mean: sum / samples.length,
    p95: samples[Math.max(0, Math.ceil(samples.length * 0.95) - 1)],
    max: samples[samples.length - 1],
    budget,
  });
}

function format(value: number): string {
  return value.toFixed(2).padStart(7, ' ');
}

async function main(): Promise<void> {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-bench-'));
  try {
    const engine = new StudioEngine({
      rootDir,
      llm: deterministicLlm(),
      agentSessions: deterministicAgentSessions(),
      execution: deterministicExecutionBridge(),
      now: () => Date.parse('2026-06-01T08:00:00.000Z') + baseTick++ * 1000,
    });

    // Warm the store once so the measured reads and writes exercise a populated workspace.
    await engine.snapshot();
    // Session launches and Skill A/B only run through the DSH paths; the deterministic
    // bridges keep this local benchmark network-free.
    await configureTestModel(engine);

    await measure('snapshot.read', 60, 100, () => engine.snapshot());

    await measure('role.save', 40, 150, index => engine.dispatch({
      type: 'role.save',
      payload: {
        name: `性能 Bot ${index + 1}`,
        description: '用于本地性能基准的领域 Bot。',
        instructions: '你是这个领域的协作 Bot。先澄清问题，再给出可以验证的判断。',
        skillIds: ['skill_3a0a08e6cb26'],
        execution: { environmentId: 'dsh', agentId: null },
      },
    }));

    await measure('skill.agentSave', 40, 150, index => engine.dispatch({
      type: 'skill.agentSave',
      payload: {
        slug: `perf-method-${index + 1}`,
        name: `性能方法 ${index + 1}`,
        category: '基准',
        files: makeSkillFolder(
          `perf-method-${index + 1}`,
          '用于本地性能基准的 Skill 文件夹；在基准测试时使用。',
          `# 性能方法 ${index + 1}\n\n- 先写明目标。\n- 再给出可验证的步骤。`,
          [{ path: 'references/checklist.md', content: '# 检查清单\n\n- 目标是否可验证？' }],
        ),
      },
    }));

    const conversationIds: string[] = [];
    const sessionIds: string[] = [];
    const creationIds: string[] = [];
    await measure('conversation.chat.start', 40, 250, async index => {
      const created = await engine.dispatch({ type: 'conversation.create', payload: {} });
      conversationIds.push((created.result as { conversationId: string }).conversationId);
      const response = await engine.dispatch({
        type: 'conversation.chat',
        payload: {
          text: `性能基准想法 ${index + 1}：从真实工程约束出发，写清楚一次技术取舍。`,
          botId: 'role-llm-research',
        },
      });
      const result = response.result as { creationId: string; sessionId: string };
      creationIds.push(result.creationId);
      sessionIds.push(result.sessionId);
    });

    await measure('brief.submit', 40, 150, async index => {
      await engine.dispatch({
        type: 'conversation.select',
        payload: { conversationId: conversationIds[index] },
      });
      return engine.dispatch({
        type: 'brief.submit',
        payload: {
          sessionId: sessionIds[index],
          title: `性能基准任务书 ${index + 1}`,
          content: '## 目标\n给出一个可以验证的工程判断。\n\n## 约束\n区分事实、观点和推测。',
        },
      });
    });

    await measure('creation.execute', 30, 250, index => engine.dispatch({
      type: 'creation.execute',
      payload: {
        creationId: creationIds[index],
        title: `已确认任务书 ${index + 1}`,
        content: '## 目标\n按绑定 Skill 的交付规范产出一份可用成稿，并完成自审。',
      },
    }));

    const review = (await engine.snapshot()).skills.find(skill => skill.id === 'skill_3a0a08e6cb26')!;
    await engine.dispatch({
      type: 'skill.agentSave',
      payload: {
        skillId: review.id,
        files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿流程\n\n- 先核对事实，再判断是否交付。'),
      },
    });
    await measure('skill.compare', 30, 250, index => engine.dispatch({
      type: 'skill.compare',
      payload: { skillId: 'skill_3a0a08e6cb26', input: `样例输入 ${index + 1}`, judge: false },
    }));

    await measure('snapshot.read.large', 30, 200, () => engine.snapshot());

    const stateSize = (await stat(path.join(rootDir, 'studio.db'))).size;
    const snapshot = await engine.snapshot();

    console.log('creator-studio local benchmark');
    console.log(`Node ${process.version} · ${process.platform}/${process.arch}`);
    console.log(`dataset: ${snapshot.roles.length} roles · ${snapshot.skills.length} Skills · ${snapshot.creations.length} creations · studio.db ${(stateSize / 1024).toFixed(1)} KiB`);
    console.log('operation              n     mean(ms)   p95(ms)   max(ms)  budget(ms)');
    for (const row of rows) {
      const pass = row.p95 <= row.budget;
      console.log(
        `${row.name.padEnd(22)} ${String(row.iterations).padStart(2)} ${format(row.mean)} ${format(row.p95)} ${format(row.max)} ${String(row.budget).padStart(8)}  ${pass ? 'PASS' : 'FAIL'}`,
      );
    }

    const failures = rows.filter(row => row.p95 > row.budget);
    if (failures.length) {
      console.error(`\n${failures.length} budget check(s) failed: ${failures.map(row => row.name).join(', ')}`);
      process.exitCode = 1;
    } else {
      console.log('\nAll latency budgets passed. Measurements are local and not a cross-machine SLA.');
    }
  } finally {
    await rm(rootDir, { recursive: true, force: true });
  }
}

await main();

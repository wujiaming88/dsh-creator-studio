import { performance } from 'node:perf_hooks';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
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
    // Text generation only runs through the DSH model path; the deterministic
    // bridge keeps this local benchmark network-free.
    await configureTestModel(engine);

    await measure('snapshot.read', 60, 100, () => engine.snapshot());

    const projectIds: string[] = [];
    await measure('project.create', 60, 150, async index => {
      const response = await engine.dispatch({
        type: 'project.create',
        payload: {
          title: `性能基准选题 ${index + 1}`,
          brief: '从真实问题出发，用一次小规模试跑验证方法是否真的节省时间。',
          angle: '先写清楚约束，再讨论工具。',
          channelIds: ['xiaohongshu', 'x'],
        },
      });
      projectIds.push((response.result as { projectId: string }).projectId);
    });

    await measure('project.generate', 60, 150, index => engine.dispatch({
      type: 'project.generate',
      payload: { projectId: projectIds[index] },
    }));

    await measure('project.approve', 30, 100, index => engine.dispatch({
      type: 'project.approve',
      payload: { projectId: projectIds[index], note: '性能基准确认' },
    }));

    const exportIds: string[] = [];
    await measure('project.export', 30, 250, async index => {
      const response = await engine.dispatch({
        type: 'project.export',
        payload: { projectId: projectIds[index] },
      });
      exportIds.push((response.result as { exportId: string }).exportId);
    });

    await measure('export.read', 30, 100, index => engine.readExport(exportIds[index]));
    await measure('snapshot.read.large', 30, 200, () => engine.snapshot());
    await measure('skill.compare', 60, 250, index => engine.dispatch({
      type: 'skill.compare',
      payload: { skillId: 'skill-xhs-voice', input: `样例输入 ${index + 1}`, judge: false },
    }));
    await measure('skill.meta.update', 30, 100, index => engine.dispatch({
      type: 'skill.update',
      payload: { skillId: 'skill-xhs-voice', description: `性能基准说明 ${index + 1}` },
    }));

    const stateSize = (await stat(path.join(rootDir, 'studio.json'))).size;
    const snapshot = await engine.snapshot();

    console.log('creator-studio local benchmark');
    console.log(`Node ${process.version} · ${process.platform}/${process.arch}`);
    console.log(`dataset: ${snapshot.projects.length} projects · ${snapshot.exports.length} exports · studio.json ${(stateSize / 1024).toFixed(1)} KiB`);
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

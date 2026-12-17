import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { configureTestModel, deterministicAgentSessions, deterministicExecutionBridge, deterministicLlm } from './deterministic-model';
import type { StudioData } from '../src/shared/types';

export interface StudioFixture {
  engine: StudioEngine;
  dir: string;
  base: StudioData;
  rich: StudioData;
  skillPublished: StudioData;
  needsProjectId: string;
  exportedProjectId: string;
  cleanup: () => Promise<void>;
}

export async function makeStudioFixture(): Promise<StudioFixture> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-ui-'));
  let tick = 0;
  const engine = new StudioEngine({ rootDir: dir, llm: deterministicLlm(), agentSessions: deterministicAgentSessions(), execution: deterministicExecutionBridge(), now: () => Date.parse('2026-02-02T08:00:00.000Z') + tick++ * 1000 });
  const base = await engine.snapshot();
  await configureTestModel(engine);

  let response = await engine.dispatch({
    type: 'project.create',
    payload: { title: '需要修复的选题', brief: '这是一篇用来测试审稿修复的简报。', channelIds: ['xiaohongshu', 'bilibili'] },
  });
  const needsProjectId = (response.result as any).projectId as string;
  await engine.dispatch({ type: 'project.generate', payload: { projectId: needsProjectId } });
  response = await engine.dispatch({
    type: 'project.review',
    payload: { projectId: needsProjectId },
  });
  const generated = response.snapshot.projects.find(project => project.id === needsProjectId)!;
  const variant = generated.variants.find(item => item.channelId === 'xiaohongshu')!;
  await engine.dispatch({
    type: 'project.updateVariant',
    payload: { projectId: needsProjectId, variantId: variant.id, title: '' },
  });

  response = await engine.dispatch({
    type: 'project.create',
    payload: { title: '已经导出的选题', brief: '已经完成人工确认并导出，可以检查下载入口。', channelIds: ['xiaohongshu'] },
  });
  const exportedProjectId = (response.result as any).projectId as string;
  await engine.dispatch({ type: 'project.generate', payload: { projectId: exportedProjectId } });
  await engine.dispatch({ type: 'project.approve', payload: { projectId: exportedProjectId, note: '可以导出' } });
  await engine.dispatch({ type: 'project.export', payload: { projectId: exportedProjectId } });

  const rich = await engine.snapshot();
  response = await engine.dispatch({ type: 'skill.publish', payload: { skillId: 'skill-xhs-voice', note: '增加一个版本' } });
  const skillPublished = response.snapshot;

  return {
    engine,
    dir,
    base,
    rich,
    skillPublished,
    needsProjectId,
    exportedProjectId,
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

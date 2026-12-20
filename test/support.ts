import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import {
  configureTestModel,
  deterministicAgentSessions,
  deterministicAttachments,
  deterministicExecutionBridge,
  deterministicLlm,
  type DeterministicAgentSessions,
} from './deterministic-model';
import type { StudioData } from '../src/shared/types';

export interface StudioFixture {
  engine: StudioEngine;
  dir: string;
  sessions: DeterministicAgentSessions;
  attachments: ReturnType<typeof deterministicAttachments>;
  base: StudioData;
  cleanup: () => Promise<void>;
}

export async function makeStudioFixture(): Promise<StudioFixture> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-v03-'));
  let tick = 0;
  const sessions = deterministicAgentSessions();
  const attachments = deterministicAttachments();
  const engine = new StudioEngine({
    rootDir: dir,
    llm: deterministicLlm(),
    agentSessions: sessions,
    execution: deterministicExecutionBridge(),
    attachments,
    now: () => Date.parse('2026-03-03T08:00:00.000Z') + tick++ * 1000,
  });
  let base = await engine.snapshot();
  for (const role of base.roles) await configureTestModel(engine, role.id);
  base = await engine.snapshot();
  return {
    engine,
    dir,
    sessions,
    attachments,
    base,
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

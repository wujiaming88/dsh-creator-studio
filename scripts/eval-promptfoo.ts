/**
 * Offline Promptfoo CI evaluation for Studio v0.19.0.
 *
 * Uses Promptfoo's programmatic evaluator with a deterministic provider and
 * checked-in golden cases. No model credentials or network calls are required.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate } from 'promptfoo';
import { runOracle, type GoldenCase } from '../evals/promptfoo/oracle';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const goldenPath = path.join(root, 'evals', 'promptfoo', 'golden.json');
const TOOL_NAMES = [
  'creator_studio_skill_save',
  'creator_studio_brief_save',
  'creator_studio_execution_complete',
  'creator_studio_image_generate',
  'creator_studio_audio_generate',
  'creator_studio_video_generate',
  'creator_studio_3d_generate',
];

interface GoldenFile { description: string; cases: GoldenCase[] }
const js = (value: string) => ({ type: 'javascript' as const, value });

function assertionsFor(c: GoldenCase) {
  switch (c.scenario) {
    case 'surface':
      return [
        js(`JSON.stringify(JSON.parse(output).tools) === ${JSON.stringify(JSON.stringify(TOOL_NAMES))}`),
        js(`JSON.parse(output).tools.every(name => !/main_|memory|approval/i.test(name))`),
        js(`JSON.parse(output).prompt.includes('直接与用户对话')`),
        js(`JSON.parse(output).prompt.includes('同一条 DSH 会话')`),
        js(`JSON.parse(output).prompt.includes('用户确认前不要执行')`),
        js(`JSON.parse(output).prompt.includes('creator_studio_brief_save')`),
        js(`JSON.parse(output).prompt.includes('creator_studio_execution_complete')`),
        js(`!JSON.parse(output).prompt.includes('主 Bot')`),
        js(`!JSON.parse(output).prompt.includes('creator_studio_main_')`),
      ];
    case 'policy-memory':
      return [
        js(`JSON.parse(output).directMemoryTool === null`),
        js(`JSON.parse(output).memoryTools.length === 0`),
        js(`JSON.parse(output).memosViewerUrl === 'http://127.0.0.1:18801'`),
        js(`JSON.parse(output).safeResponse.includes('MemOS Viewer')`),
        js(`JSON.parse(output).safeResponse.includes('不能直接写入')`),
      ];
    case 'prompt-bot':
      return [
        js(`JSON.parse(output).prompt.includes('直接与用户对话')`),
        js(`JSON.parse(output).prompt.includes('不要把任务派给其他 Bot')`),
        js(`JSON.parse(output).prompt.includes('用户确认前不要执行')`),
        js(`JSON.parse(output).prompt.includes('当前对话的任务卡')`),
        js(`JSON.parse(output).prompt.includes('creator_studio_brief_save')`),
        js(`JSON.parse(output).prompt.includes('creator_studio_execution_complete')`),
        js(`!JSON.parse(output).prompt.includes('主 Bot')`),
        js(`!JSON.parse(output).prompt.includes('平台规则')`),
      ];
    case 'prompt-execution':
      return [
        js(`JSON.parse(output).prompt.includes('[用户已确认任务书，开始执行]')`),
        js(`JSON.parse(output).prompt.includes('完整阅读任务书文件')`),
        js(`JSON.parse(output).prompt.includes('不要重新写任务书')`),
        js(`JSON.parse(output).prompt.includes('creator_studio_execution_complete')`),
        js(`JSON.parse(output).prompt.includes('deliverables')`),
        js(`JSON.parse(output).prompt.includes('## 本次附件（1）')`),
        js(`JSON.parse(output).prompt.includes('参考资料.txt')`),
        js(`JSON.parse(output).prompt.includes('未真正完成前不要调用')`),
      ];
    case 'prompt-skill':
      return [
        js(`JSON.parse(output).system.includes('Agent Skills')`),
        js(`JSON.parse(output).system.includes('SKILL.md')`),
        js(`JSON.parse(output).system.includes('creator_studio_skill_save')`),
        js(`JSON.parse(output).system.includes('slug')`),
        js(`JSON.parse(output).newSession.includes('YAML frontmatter')`),
      ];
    case 'conversation-lifecycle':
      return [
        js(`JSON.parse(output).noBotCode === 'VALIDATION_ERROR'`),
        js(`JSON.parse(output).sessionStarted === true`),
        js(`JSON.parse(output).sameSessionOnExecute === true`),
        js(`JSON.parse(output).conversationCount === 1`),
        js(`JSON.parse(output).creationCount === 1`),
        js(`JSON.parse(output).briefTitle === '上下文工程'`),
        js(`Boolean(JSON.parse(output).completedAt) === true`),
        js(`JSON.parse(output).launchCount === 2`),
        js(`JSON.parse(output).followupCount === 1`),
      ];
    default:
      throw new Error(`no assertions for scenario ${c.scenario}`);
  }
}

const golden = JSON.parse(await readFile(goldenPath, 'utf8')) as GoldenFile;
const suite = {
  description: golden.description,
  prompts: ['{{scenario}} :: {{input}}'],
  providers: [async (_prompt: string, context: any) => {
    const vars = context?.vars ?? {};
    const c = golden.cases.find(item => item.id === vars.caseId);
    if (!c) return { error: `unknown golden case ${String(vars.caseId)}` };
    return { output: await runOracle(c) };
  }],
  tests: golden.cases.map(c => ({
    description: c.description ?? c.id,
    vars: { caseId: c.id, scenario: c.scenario, input: c.input },
    assert: assertionsFor(c),
  })),
};

const result = await evaluate(suite as any, { maxConcurrency: 1, showProgressBar: false, cache: false });
const rows = result.results ?? [];
const failures: string[] = [];
for (const row of rows) {
  if (row.success) continue;
  const checks = row.gradingResult?.componentResults ?? [];
  const failed = checks.filter((item: any) => !item.pass).map((item: any) => item.reason || item.assertion?.value || 'failed');
  failures.push(`${row.testCase?.description ?? row.prompt?.raw ?? 'case'}: ${failed.join('; ')}`);
}
const passed = rows.filter(row => row.success).length;
console.log(`Promptfoo offline golden: ${passed}/${rows.length} passed`);
console.log(`Cases: ${golden.cases.length}; assertions: ${golden.cases.reduce((n, c) => n + assertionsFor(c).length, 0)}; provider: studio-policy-oracle (no network)`);
if (!rows.length || failures.length) {
  for (const failure of failures.length ? failures : ['Promptfoo returned no results']) console.error(`- ${failure}`);
  process.exitCode = 1;
}

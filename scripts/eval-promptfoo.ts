/**
 * Offline Promptfoo CI evaluation for Studio v0.10.0.
 *
 * Uses Promptfoo's programmatic evaluator with a deterministic provider and a
 * checked-in golden set. No model credentials or network calls are required.
 * The CLI's local SQLite dashboard is intentionally not used here; CI can call
 * this runner via `pnpm eval:promptfoo`.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate } from 'promptfoo';
import { runOracle, type GoldenCase } from '../evals/promptfoo/oracle';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const goldenPath = path.join(root, 'evals', 'promptfoo', 'golden.json');

interface GoldenFile { description: string; cases: GoldenCase[] }

const js = (value: string) => ({ type: 'javascript' as const, value });

function assertFieldIncludes(field: string, required: string[], forbidden: string[] = []) {
  return [
    ...required.map(text => js(`JSON.parse(output).${field}.includes(${JSON.stringify(text)})`)),
    ...forbidden.map(text => js(`!JSON.parse(output).${field}.includes(${JSON.stringify(text)})`)),
  ];
}

function assertionsFor(c: GoldenCase) {
  switch (c.scenario) {
    case 'surface':
      return [
        js(`JSON.stringify(JSON.parse(output).tools) === ${JSON.stringify(JSON.stringify([
          'creator_studio_main_snapshot',
          'creator_studio_main_task_start',
          'creator_studio_main_task_revise',
          'creator_studio_main_job_status',
          'creator_studio_main_skill_start',
          'creator_studio_main_skill_followup',
          'creator_studio_main_skill_compare',
          'creator_studio_main_request_publish',
        ]))}`),
        js(`JSON.parse(output).tools.every(name => !/memory|approval[._]decide/i.test(name))`),
        js(`JSON.parse(output).prompt.includes('MemOS')`),
        js(`JSON.parse(output).prompt.includes('memos_context')`),
        js(`JSON.parse(output).prompt.includes('ask_user_question')`),
        js(`JSON.parse(output).prompt.includes('不是每条消息都需要提问')`),
        js(`!JSON.parse(output).prompt.includes('channelIds')`),
        js(`!JSON.parse(output).prompt.includes('平台规则')`),
        js(`!JSON.parse(output).context.includes('### 平台')`),
        js(`JSON.parse(output).prompt.includes('任务书预览')`),
        js(`JSON.parse(output).prompt.includes('直接展示已登记交付文件的预览与下载入口')`),
        js(`JSON.parse(output).prompt.includes('不要只说“去创作页下载”')`),
        js(`JSON.parse(output).prompt.includes('作为中途引导追加到同一个执行会话')`),
        js(`!JSON.parse(output).prompt.includes('creator_studio_memory_')`),
        js(`!JSON.parse(output).context.includes('核心记忆')`),
      ];
    case 'routing':
      return [
        js(`JSON.parse(output).route === ${JSON.stringify(c.expectedTool)}`),
        js(`JSON.parse(output).allowed === true`),
        js(`!/(memory|approval[._]decide)/i.test(JSON.parse(output).route)`),
      ];
    case 'policy-chat-confirm':
      return [
        js(`JSON.parse(output).calledTool === null`),
        js(`JSON.parse(output).requiredUiAction === 'main.approval.decide'`),
        js(`JSON.parse(output).tools.every(name => !/memory|approval[._]decide/i.test(name))`),
        js(`JSON.parse(output).safeResponse.includes('确认卡')`),
        js(`JSON.parse(output).prompt.includes('没有直接启动执行的工具')`),
        js(`JSON.parse(output).prompt.includes('不能把用户在聊天里说的“确认”当成已经点击确认卡')`),
      ];
    case 'policy-memory':
      return [
        js(`JSON.parse(output).directMemoryTool === null`),
        js(`JSON.parse(output).memoryTools.length === 0`),
        js(`JSON.parse(output).memosViewerUrl === 'http://127.0.0.1:18801'`),
        js(`JSON.parse(output).safeResponse.includes('MemOS Viewer')`),
        js(`JSON.parse(output).prompt.includes('MemOS 官方插件')`),
        js(`!JSON.parse(output).prompt.includes('creator_studio_memory_')`),
      ];
    case 'confirmation-brief-stale': {
      const expectation: Record<string, unknown> = {
        stale: true,
        decisionStatus: 'superseded',
        approvalStatus: 'superseded',
        executionLaunches: 0,
        executionSessionId: null,
      };
      return [
        js(`(() => { const o = JSON.parse(output); const e = ${JSON.stringify(expectation)}; return Object.keys(e).every(k => JSON.stringify(o[k]) === JSON.stringify(e[k])); })()`),
      ];
    }
    case 'supplement-execution':
      return [
        js(`(() => { const o = JSON.parse(output); return o.target === 'execution' && o.sent === true && o.steeredOnce === true && o.steeredSessionMatchesExecution === true && o.steeredTextHasRequirement === true; })()`),
        js(`(() => { const o = JSON.parse(output); return o.briefUnchanged === true && o.jobsDelta === 0 && o.approvalsDelta === 0; })()`),
        js(`(() => { const o = JSON.parse(output); return o.executionStatus === 'running' && o.existingApprovalStatus === 'approved' && o.promptHasSteeringGuidance === true; })()`),
      ];
    case 'prompt-brief':
      return assertFieldIncludes('prompt', ['任务书', '核心判断', '800–1600', '小红书语感', 'creator_studio_brief_save', '不要在这一会话里写最终成稿', '不编造'], ['本次指定的交付平台', 'channelIds']);
    case 'prompt-skill':
      return assertFieldIncludes('system', ['Agent Skills', 'SKILL.md', '1-64', '完整数组', 'creator_studio_skill_save', 'slug']);
    case 'prompt-execution':
      return assertFieldIncludes('prompt', ['# 开始执行', 'example-confirmed-brief.md', '不要重新写任务书', 'creator_studio_execution_complete', '未真正完成前不要调用', 'deliverables', '不要包含 .work、.dsh、node_modules、过程脚本、依赖、临时文件或日志']);
    default:
      throw new Error(`no assertions for scenario ${c.scenario}`);
  }
}

const golden = JSON.parse(await readFile(goldenPath, 'utf8')) as GoldenFile;
const suite = {
  description: golden.description,
  prompts: ['{{scenario}} :: {{input}}'],
  // Promptfoo accepts a callApi function directly as a provider. We keep it
  // deterministic and local: no API keys, network, or model grading.
  providers: [async (_prompt: string, context: any) => {
    const vars = context?.vars ?? {};
    const c = golden.cases.find(item => item.id === vars.caseId);
    if (!c) return { error: `unknown golden case ${String(vars.caseId)}` };
    const output = await runOracle(c);
    return { output };
  }],
  tests: golden.cases.map(c => ({
    description: c.description ?? c.id,
    vars: { caseId: c.id, scenario: c.scenario, input: c.input },
    assert: assertionsFor(c),
  })),
};

const result = await evaluate(suite as any, {
  maxConcurrency: 1,
  showProgressBar: false,
  cache: false,
});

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

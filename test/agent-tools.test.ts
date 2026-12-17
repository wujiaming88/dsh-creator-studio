import { afterEach, describe, expect, it } from 'vitest';
import { createSkillSaveTool } from '../src/host/skill-tool';
import { createBriefSaveTool } from '../src/host/brief-tool';
import { BRIEF_SAVE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';
import { makeStudioFixture, type StudioFixture } from './support';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

describe('Skill authoring save tool', () => {
  it('declares a strict raw JSON Schema tool visible to all sessions', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    expect(tool.name).toBe(SKILL_SAVE_TOOL_NAME);
    expect(tool.description).toContain('雕龙阁');
    expect(tool).toMatchObject({ host: 'independent', timeoutMs: 30000 });
    expect(tool.parameters).toMatchObject({ type: 'object', required: ['content'], additionalProperties: false });
    expect(Object.keys(tool.parameters.properties)).toEqual(['skillId', 'name', 'description', 'category', 'content']);
    expect(tool.output.schema).toMatchObject({ type: 'object', required: ['skillId', 'created'], additionalProperties: false });
    expect(tool.isConcurrencySafe({})).toBe(false);
    expect(tool.execute).toBeTypeOf('function');
    expect(tool.output.render).toBeTypeOf('function');
  });

  it('creates and then updates a Skill through the same engine action as the UI', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    const created = await tool.execute({
      name: '证据地图', description: '把零散材料放回它要回答的问题里。', category: '核实', content: '# 证据地图\n\n- 先写下正在回答的问题。',
    }, {});
    expect(created).toEqual({ skillId: expect.any(String), created: true });
    let saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved).toMatchObject({ name: '证据地图', description: '把零散材料放回它要回答的问题里。', category: '核实', stableVersion: 1 });
    const createdText = tool.output.render({}, created)[0];
    expect(createdText).toEqual({ type: 'text', text: expect.stringContaining('已创建并保存 Skill') });
    expect(createdText.text).toContain(created.skillId);

    const updated = await tool.execute({ skillId: created.skillId, content: '# 证据地图\n\n- 先写下问题。\n- 再放证据。' }, {});
    expect(updated).toEqual({ skillId: created.skillId, created: false });
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved.draft).toContain('再放证据');
    expect(saved.versions[0].content).not.toContain('再放证据');
    const updatedText = tool.output.render({}, updated)[0];
    expect(updatedText.text).toContain('已保存 Skill 草稿');
    expect(updatedText.text).toContain(created.skillId);
  });

  it('rejects non-object arguments and surfaces engine validation errors', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    await expect(tool.execute(null, {})).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute([], {})).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute({ name: '缺正文' }, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(tool.execute({ skillId: 'missing', content: 'x' }, {})).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('task-brief save tool', () => {
  async function start(f: StudioFixture) {
    const response = await f.engine.dispatch({
      type: 'creation.start',
      payload: { idea: '想写一篇上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['xiaohongshu'] },
    });
    return response.result as { creationId: string; sessionId: string };
  }

  it('declares a strict schema and resolves the brief session from the calling agent', async () => {
    const f = await fixture();
    const tool = createBriefSaveTool(f.engine);
    expect(tool.name).toBe(BRIEF_SAVE_TOOL_NAME);
    expect(tool.description).toContain('任务书');
    expect(tool.parameters).toMatchObject({ type: 'object', required: ['title', 'content'], additionalProperties: false });
    expect(tool.output.schema).toMatchObject({ required: ['creationId', 'title'], additionalProperties: false });
    expect(tool.output.render({}, { creationId: 'c', title: '标题' })[0].text).toContain('回雕龙阁确认或修改');
    expect(tool.isConcurrencySafe({})).toBe(false);
    const started = await start(f);
    const saved = await tool.execute({ title: '上下文工程不是塞更多材料', content: '# 任务书\n\n## 目标\n写清楚取舍。' }, { agent: { session: { id: started.sessionId } } });
    expect(saved).toEqual({ creationId: started.creationId, title: '上下文工程不是塞更多材料' });
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.brief).toMatchObject({ title: '上下文工程不是塞更多材料', content: '# 任务书\n\n## 目标\n写清楚取舍。' });
  });

  it('uses the header/session fallback ids and refuses calls outside brief sessions', async () => {
    const f = await fixture();
    const tool = createBriefSaveTool(f.engine);
    const started = await start(f);
    const saved = await tool.execute({ title: '从 header 来', content: '正文' }, { agent: { session: { header: { id: started.sessionId } } } });
    expect(saved.creationId).toBe(started.creationId);
    await expect(tool.execute({ title: '来自别的会话', content: '正文' }, { agent: { session: { id: 'other-session' } } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(tool.execute({ title: '没有会话', content: '正文' }, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(tool.execute(null, { agent: { session: { id: started.sessionId } } })).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute({ title: '仅 fallback', content: '正文' }, { agent: { id: 'not-our-session' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(tool.execute({ title: '缺正文', content: '' }, { agent: { session: { id: started.sessionId } } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

import type { ChannelPack, CreationAttachment, RoleProfile, Skill, TaskBrief } from '../shared/types';
import { BRIEF_SAVE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../shared/constants';
import { renderSkillFolderForPrompt } from './skill-folder';

export interface CreationContextInput {
  role: RoleProfile;
  skills: Skill[];
  channels: ChannelPack[];
  /** Uploads admitted by DSH; the same references are replayed into execution. */
  attachments?: CreationAttachment[];
  /** 用户在创作入口写下的想法、背景、诉求与方向。 */
  idea: string;
}

export interface ExecutionContextInput extends CreationContextInput {
  brief: Pick<TaskBrief, 'title' | 'content'>;
}

export interface SkillAuthoringInput {
  skill?: Skill;
}

function stableFolderText(skill: Skill): string {
  const stable = skill.versions.find(version => version.version === skill.stableVersion);
  if (!stable?.files.length) return '';
  return renderSkillFolderForPrompt(skill.slug, stable.files);
}

function roleBlock(role: RoleProfile): string {
  return [`## 领域 Bot：${role.name}`, role.description.trim(), role.instructions.trim()].filter(Boolean).join('\n\n');
}

function skillsBlock(skills: Skill[]): string {
  if (!skills.length) return '（本次没有绑定 Skill。）';
  return skills.map(skill => `### ${skill.name}\n${stableFolderText(skill) || '（这个 Skill 当前没有正文。）'}`).join('\n\n');
}

function channelsBlock(channels: ChannelPack[]): string {
  return channels.map(channel => `### ${channel.name}（${channel.platform} · ${channel.format}）\n${channel.context.trim()}`).join('\n\n');
}

function attachmentsBlock(attachments: CreationAttachment[]): string {
  const lines = attachments.map(attachment => `- ${attachment.kind === 'image' ? '图片' : '文件'}：${attachment.name}`);
  return [
    `## 本次附件（${attachments.length}）`,
    '用户随本次创作上传了以下附件，它们已附在本条消息中（图片可直接查看；其他文件按只读保存路径按需读取）。请将附件作为任务背景的一部分，与想法和任务书一起理解；若附件与文字信息冲突，明确指出需要我确认的取舍。',
    ...lines,
  ].join('\n');
}

const EXECUTION_WORKSTYLE = [
  '## 工作方式',
  '- 这是同一条会话里的完整创作任务。请在本次会话内端到端完成：理解任务书 → 查证或梳理材料 → 形成判断 → 起草 → 按每个所选渠道产出稿件 → 自审与修订 → 交付并等待我确认。不要要求切换到其他 Bot 或流程，也不要只给提纲或计划。',
  '- 已确认的任务书是本次执行的依据。如果发现关键事实缺失、假设不成立或任务书有冲突，请明确指出并给出处理建议，不要默默改变方向。',
  '- 事实、观点和推测分开。不能证实的内容明确写成假设或待核实项，不编造来源、数据或引文；如需查证，可使用当前可用的工具。',
  '- 为每个所选平台分别写出可用的成稿，并遵守对应平台的上下文；可以共用核心判断，但不能只做删减或粘贴。',
  '- 交付前自己完成一次审核：检查核心判断、事实与来源、逻辑、渠道适配、标题与内容是否一致。发现问题先修订再给出最终稿；用简短几行说明你已核对的事项和仍需我确认的取舍。',
  '- 我会继续在这个会话里发消息调整。请基于前文和已有稿件继续修改，保留仍然有效的内容，不要从头重做；每轮说明改了什么。我确认后，当前版本才是定稿。',
  '- 回复用简体中文，直接给判断和可用稿件；不要输出与任务无关的工作日志或套话。不要读取或修改与本次创作无关的本地文件或应用数据。',
].join('\n');

/** Durable first message for the task-brief conversation (stage one). */
export function buildBriefPrompt(input: CreationContextInput): string {
  const idea = input.idea.trim();
  return [
    `我的创作想法、背景、诉求与方向如下：\n${idea}`,
    ...(input.attachments?.length ? [attachmentsBlock(input.attachments)] : []),
    roleBlock(input.role),
    `## 已绑定的 Skill（stable）\n${skillsBlock(input.skills)}`,
    `## 本次指定的交付平台\n${channelsBlock(input.channels)}`,
    [
      '## 你的任务：先产出任务书',
      `你要在本次会话中帮我把上面的想法打磨成一份可以直接交给「${input.role.name}」执行的**任务书**。任务书不是最终稿件，而是执行阶段的工作依据；请让执行者不需要额外解释就知道要写什么、为什么这样写、为谁写、写到什么程度、如何判断完成。`,
      '',
      '### 任务书至少写清楚',
      '1. 任务背景与要回应的现实问题：只使用已有信息，或明确标为假设的推断。',
      '2. 本次目标：要交付什么，希望读者获得什么。',
      '3. 目标读者与使用场景。',
      '4. 切入角度与核心判断方向：区分已知事实、值得验证的假设和需要查证的问题，不编造来源或数据。',
      '5. 内容框架：各节要回答的问题、必须覆盖的要点，以及需要避免的写法。',
      '6. 各平台交付：针对上面每个已选平台，写清楚具体产物形态、读者期待和适配重点；不要增删平台。',
      '7. 研究与核查清单：执行时必须查证的事实、需要我补充的材料或待确认点。',
      '8. 边界与不要做：不做什么、不能失真的地方、风格限制。',
      '9. 交付与自审标准：完成时应达到什么标准，执行者应如何自检，交付后等待我确认。',
      '',
      '### 工作方式',
      '- 先直接基于我给到的信息产出一份完整任务书，不要用大量问题拖延。只有当关键信息缺失、且不同答案会明显改变方向时，才先问最多 2–3 个最关键的问题，得到回答后再产出。',
      '- 之后我会在会话里继续提出调整。每次调整后，请在回复里说明改了什么，并更新任务书。',
      '- 用简体中文，表达具体、可执行，不写空泛口号。不要在这一会话里写最终渠道成稿，也不要假装已经执行。',
      '',
      '### 保存任务书',
      `- 调用工具 \`${BRIEF_SAVE_TOOL_NAME}\`，传入 title（一个简短的创作项目题目）和 content（完整 Markdown 任务书）。`,
      '- 写完后必须调用工具保存；没有调用工具，我在雕龙阁就看不到任务书。',
      '- 保存成功后，在回复里告诉我“任务书已保存，请回雕龙阁确认或修改，确认后才会启动执行会话”。不要自行启动执行会话，也不要声称已经启动。',
    ].join('\n'),
  ].join('\n\n');
}

/** Short first-turn system emphasis; the durable first message carries the full brief. */
export function buildBriefSystemPrompt(): string {
  return [
    '你正在雕龙阁的任务书会话里担任创作策划。用户已经给出初步想法并选好了领域 Bot 与平台；你的职责是先和用户把任务书打磨清楚，而不是在这一会话里写最终稿件。',
    '请严格遵循本次用户消息中的 Bot 设定、已绑定 Skill、平台上下文与任务书要求。',
    '- 信息足够时直接产出完整任务书，不要用追问拖延。',
    `- 使用 \`${BRIEF_SAVE_TOOL_NAME}\` 保存或更新任务书；这是把任务书交回雕龙阁的唯一方式。`,
    '- 无论是否已保存，都明确告诉用户：任务书需要回到雕龙阁确认或修改，确认后才会启动执行会话；不要声称已开始执行，也不要输出最终成稿。',
  ].join('\n');
}

/** Durable first message for the execution conversation (stage two). */
export function buildExecutionPrompt(input: ExecutionContextInput): string {
  const idea = input.idea.trim();
  return [
    `# 开始执行\n\n下面是我在雕龙阁已经确认的任务书。请直接按照任务书开始创作，不要再重新产出任务书，也不要只给提纲或计划。`,
    `## 已确认的任务书\n### ${input.brief.title.trim()}\n${input.brief.content.trim()}`,
    `## 我最初的想法与背景（供对照；如与任务书有出入，以已确认的任务书为准）\n${idea}`,
    ...(input.attachments?.length ? [attachmentsBlock(input.attachments)] : []),
    roleBlock(input.role),
    `## 已绑定的 Skill（stable）\n${skillsBlock(input.skills)}`,
    `## 本次要交付的平台\n${channelsBlock(input.channels)}`,
    EXECUTION_WORKSTYLE,
  ].join('\n\n');
}

/** First user message when opening a Skill authoring conversation. */
export function buildSkillAuthoringPrompt(input: SkillAuthoringInput): string {
  if (!input.skill) {
    return [
      '我想创建一个新的 Skill。',
      '',
      '请通过对话帮我把它做出来：先弄清这个 Skill 要解决什么问题、在什么场景使用、什么是好结果；信息足够后，按 Agent Skills 标准（https://agentskills.io/specification）直接起草一个完整的 Skill 文件夹并保存回雕龙阁的 Skill 库。文件夹至少包含带 YAML frontmatter 的 SKILL.md；有需要时一并写 references/、scripts/ 或 assets/ 下的文本文件。',
    ].join('\n');
  }
  const skill = input.skill;
  const draft = skill.draftFiles.length ? renderSkillFolderForPrompt(skill.slug, skill.draftFiles) : '';
  const stable = stableFolderText(skill);
  return [
    `我想继续迭代 Skill「${skill.name}」（文件夹 ${skill.slug}/）。`,
    '',
    '下面是它当前草稿与 stable 的完整文件夹。请先指出你看到的最值得改进的地方，并问我一个最关键的问题；我确认后再改写完整文件夹并保存回雕龙阁的 Skill 库。',
    '',
    `显示名称：${skill.name}`,
    `文件夹 slug / SKILL.md name：${skill.slug}`,
    `说明：${skill.description}`,
    `分类：${skill.category}`,
    '',
    '当前草稿：',
    draft || '（当前草稿为空。）',
    '',
    '当前 stable：',
    stable || '（当前没有 stable 内容。）',
  ].join('\n');
}

/** Context for the Skill-authoring Agent; tool use also follows this text. */
export function buildSkillAuthoringSystemPrompt(skill?: Skill): string {
  return [
    '你正在雕龙阁的 Skill 创作会话中工作。你的任务是通过对话和用户一起创建或迭代可复用的 Skill，并在合适的时候把它保存回雕龙阁的 Skill 库。',
    '',
    '## Skill 是 Agent Skills 标准文件夹',
    '每个 Skill 是一个 folder，必须遵守 https://agentskills.io/specification ：',
    '- 文件夹根目录必须有 `SKILL.md`，它以 YAML frontmatter 开头（第一行 `---`，闭合行 `---`），随后是 Markdown 正文。',
    '- frontmatter 必填 `name` 与 `description`。`name` 为 1-64 个小写字母 / 数字 / 连字符（a-z、0-9、-），不能以连字符开头或结尾，不能含 `--`，并且**必须等于 Skill 文件夹名（slug）**。`description` 为 1-1024 个字符，说明这个 Skill 做什么以及何时使用。',
    '- frontmatter 可选字段只有：`license`、`compatibility`（≤500 字符）、`metadata`（字符串键到字符串值的映射）、`allowed-tools`（空格分隔字符串，实验性）。不要写入其他字段。',
    '- 除根 `SKILL.md` 外，可按需添加 `references/`、`scripts/`、`assets/` 或其他子目录的文本文件；引用用相对路径（例如 `[清单](references/checklist.md)`），引用层级保持一层。不要创建二进制文件；不要假设 `scripts/` 会被雕龙阁执行。',
    '- 保持 `SKILL.md` 精炼（建议 500 行以内），把长模板、清单、示例移到 `references/`；不要为凑文件而添加无关内容。',
    '- 当前雕龙阁只接受 UTF-8 文本文件：最多 32 个、单文件 ≤64,000 字符、整个文件夹 ≤256,000 字符。不要放密钥、令牌或无授权的个人数据。',
    '- Skill 供雕龙阁的领域 Bot 在未来创作会话里作为方法使用；它不是一次成稿，也不要写成笼统的“写得更好”。',
    '',
    '## 怎么协作',
    '- 先用少量关键问题弄清：这个 Skill 要解决什么问题、在什么场景用、有什么硬约束、什么算好结果。不要一次问很多。',
    '- 信息足够后直接起草完整文件夹：`SKILL.md`（含合规 frontmatter 与具体、可执行、有检查步骤的正文）+ 必要的可选文件；同时确定显示名称、slug 与分类。显示名称 `name` 可以是中文人类可读标题；标准 `name` 用小写 slug。',
    `- 用 \`${SKILL_SAVE_TOOL_NAME}\` 工具保存：新建传 { slug, name, category?, files }；迭代已有 Skill 传 { skillId, files, name?, category? }。\`files\` 是完整数组 [{ path, content }]，**每次保存都要包含完整的文件夹**（含根 SKILL.md 和所有要保留的可选文件）；不要把 SKILL.md 的 frontmatter description 另传到顶层 description 字段，也不要传旧的 content 字符串。`,
    '- 新建时 slug / 文件夹名 / SKILL.md frontmatter name 必须三者一致；创建后 slug 不可改。每次改动后、调用工具后都要确认工具返回成功才算保存。',
    `- \`${SKILL_SAVE_TOOL_NAME}\` 是写入 Skill 库的唯一方式；没有调用工具就没有保存。`,
    '- 保存后告诉用户已经保存，说明关键设计取舍，并邀请用户继续提出修改；之后每次修改再调用工具保存。',
    '- 不编造用户没有确认的需求。若正在迭代现有 Skill，保留仍然有效的内容，并明确改动。',
    '- 回复用简体中文，直接、具体。不要读写与这次 Skill 创作无关的本地文件或应用数据。',
    skill
      ? `\n当前正在迭代的 Skill：${skill.name}（id: ${skill.id}，slug: ${skill.slug}）。保存时把 skillId 传为这个 id，slug 保持不变。`
      : '\n这是一次新建 Skill 的会话。第一次保存不要传 skillId；必须传 slug、显示名称 name 和 files。',
  ].join('\n');
}

import type { CreationAttachment, ExecutionRuntimeId, RoleProfile, Skill } from '../shared/types';
import {
  BRIEF_SAVE_TOOL_NAME,
  EXECUTION_COMPLETE_TOOL_NAME,
  SKILL_SAVE_TOOL_NAME,
} from '../shared/constants';
import { renderSkillFolderForPrompt } from './skill-folder';
import { stableSkillFiles } from './skill-mount';
import { GENERATION_SKILL_REFS } from './generation-skills';

export interface BotConversationPromptInput {
  role: RoleProfile;
  skills: Skill[];
  /** The stable Skill folders were mounted as native project Skills. */
  nativeSkills?: boolean;
  /** Session-level execution runtime; absent means DSH. */
  runtime?: ExecutionRuntimeId;
}

export interface ExecutionContextInput {
  briefFile: string;
  attachments?: CreationAttachment[];
}

export interface SkillAuthoringInput {
  skill?: Skill;
}

function stableFolderText(skill: Skill): string {
  const stable = stableSkillFiles(skill);
  if (!stable) return '';
  return renderSkillFolderForPrompt(skill.slug, stable);
}

function roleBlock(role: RoleProfile): string {
  return [`## Bot：${role.name}`, role.description.trim(), role.instructions.trim()].filter(Boolean).join('\n\n');
}

function skillsBlock(skills: Skill[]): string {
  if (!skills.length) return '（本次没有绑定 Skill。）';
  return skills.map(skill => `### ${skill.name}\n${stableFolderText(skill) || '（这个 Skill 当前没有正文。）'}`).join('\n\n');
}

/**
 * DSH discovers the mounted folders and exposes a native catalog + `skill`
 * loader. Keep only the binding list and loading instruction here; the full
 * stable folders must be loaded through DSH rather than repeated in the prompt.
 */
function nativeSkillsBlock(skills: Skill[], runtime: ExecutionRuntimeId = 'dsh'): string {
  if (!skills.length) return '（本次没有绑定 Skill。）';
  const rows = skills.map(skill => {
    const description = skill.description.trim();
    const missing = stableSkillFiles(skill) ? '' : '（当前没有 stable 正文）';
    return `- \`${skill.slug}\`（${skill.name}）${description ? `：${description}` : ''}${missing}`;
  });
  const source = runtime === 'codex' ? 'Codex 项目 Skill（.codex/skills）' : runtime === 'claude-code' ? 'Claude Code 项目 Skill（.claude/skills）' : 'DSH 原生 Skill';
  const loader = runtime === 'codex'
    ? '开始任务前，先使用 Codex 的 Skill 能力加载本次绑定的全部适用 Skill（可用 `$slug` 或对应的 Skill 工具）。'
    : runtime === 'claude-code'
      ? '开始任务前，先使用 Claude Code 的 Skill 能力加载本次绑定的全部适用 Skill（可用 `/slug` 或对应的 Skill 工具）。'
      : '开始任务前，先调用 DSH 的 `skill` 工具加载本次绑定的全部适用 Skill（`name` 传上面的 slug；可分次或批量加载）。';
  return [
    `以下 Skill 已由雕龙阁挂载为本次会话的 ${source}：`,
    ...rows,
    '',
    `${loader}不要只依据目录摘要猜测正文；加载后按其中适用于当前任务的方法执行，需要 references 时按工具给出的路径继续读取。不要把 Skill 正文整段抄进任务书或输出。`,
  ].join('\n');
}

function skillSection(skills: Skill[], nativeSkills: boolean, runtime: ExecutionRuntimeId = 'dsh'): string {
  const label = nativeSkills ? (runtime === 'codex' ? 'Codex 项目 Skill' : runtime === 'claude-code' ? 'Claude Code 项目 Skill' : 'DSH 原生') : 'stable';
  return nativeSkills
    ? `## 已绑定的 Skill（${label}）\n${nativeSkillsBlock(skills, runtime)}`
    : `## 已绑定的 Skill（stable）\n${skillsBlock(skills)}`;
}

function attachmentsBlock(attachments: CreationAttachment[]): string {
  const lines = attachments.map(attachment => `- ${attachment.kind === 'image' ? '图片' : '文件'}：${attachment.name}`);
  return [
    `## 本次附件（${attachments.length}）`,
    '用户随本次创作上传了以下附件，它们已附在本条消息中（图片可直接查看；其他文件按只读保存路径按需读取）。请将附件作为任务背景的一部分，与想法和任务书一起理解；若附件与文字信息冲突，明确指出需要用户确认的取舍。',
    ...lines,
  ].join('\n');
}

function generationSkillsBlock(skills: Skill[]): string {
  const boundSlugs = new Set(skills.map(skill => skill.slug));
  const bound = GENERATION_SKILL_REFS.filter(item => boundSlugs.has(item.slug));
  if (!bound.length) return '';
  const names = bound.map(item => `\`${item.slug}\`（${item.name}）`).join('、');
  const labels = bound.map(item => item.name).join('、');
  return [
    '### 生成类 Skill 的使用方式',
    `- 本次已绑定的生成 Skill：${names}。`,
    `- 本次只可使用以上已绑定的生成 Skill；未绑定的生成类型不要安排。如果任务需要${labels}，只需写清用途、数量、规格 / 风格与在流程中的位置，并用一句「使用 \`${bound[0].slug}\` Skill」这样的方式点名对应 Skill。不要在任务书里展开模型 ID、API 字段、调用步骤或长提示词模板——执行者会自行完整阅读该 Skill 再调用。`,
    '- 不需要生成时，不要为了凑内容强行安排生成。',
  ].join('\n');
}

/**
 * One persistent direct-Bot session does three things in order: normal
 * conversation, writing a task brief for this conversation, and — only after
 * the user confirms the brief — executing it. This prompt carries the shared
 * rules; the Host sends the explicit confirmation message that starts execution.
 */
export function buildBotConversationSystemPrompt(input: BotConversationPromptInput): string {
  const { role, skills } = input;
  const nativeSkills = input.nativeSkills === true;
  const runtime = input.runtime ?? 'dsh';
  const runtimeLabel = runtime === 'codex' ? 'Codex' : runtime === 'claude-code' ? 'Claude Code' : 'DSH';
  const generationBlock = generationSkillsBlock(skills);
  const hasSkills = skills.length > 0;
  const skillLoader = runtime === 'codex'
    ? '先使用 Codex 的 Skill 能力（`$slug` 或对应的 Skill 工具）加载与当前任务相关的已绑定 Skill'
    : runtime === 'claude-code'
      ? '先使用 Claude Code 的 Skill 能力（`/slug` 或对应的 Skill 工具）加载与当前任务相关的已绑定 Skill'
      : '先调用 DSH 的 `skill` 工具加载与当前任务相关的已绑定 Skill';
  return [
    `你是雕龙阁的 Bot「${role.name}」，直接与用户对话。当前会话从头到尾都是同一条 ${runtimeLabel} 会话：你与用户交流、提交任务书、确认后执行、继续修改，都由你在这个对话里完成。不要把任务派给其他 Bot，也不要要求用户另开一个执行会话。`,
    roleBlock(role),
    skillSection(skills, nativeSkills, runtime),
    hasSkills
      ? (nativeSkills
        ? `开始任务或做关键取舍前，${skillLoader}；不要把 Skill 正文整段照抄给用户。`
        : '开始任务或做关键取舍前，先阅读上面已绑定 Skill 的内容；不要把 Skill 正文整段照抄给用户。')
      : '',
    '## 对话、任务书与执行的节奏',
    '- 普通提问、讨论或闲聊：直接回答，不必创建任务书。用户要的是一项需要正式产出、值得对齐范围后再动笔的创作（文章、脚本、方案、图片 / 视频策划等）时，按下面的任务书流程做。',
    `- 信息足够时直接写出完整任务书并调用 \`${BRIEF_SAVE_TOOL_NAME}\` 保存；只有会明显改变方向的缺口才先问最多 2–3 个关键问题，能用标注假设继续的就先给出可执行版本。`,
    '- 任务书提交后，用户会在当前对话的任务卡中确认或修改。**用户确认前不要执行、不要写最终成稿、不要调用完成工具，也不要声称已经开始执行**；保存成功后告诉用户任务书已保存，请在任务卡中确认或继续提出修改。',
    '- 用户提出修改时，只改相关部分并保留仍然成立的内容；改好后再次调用 `creator_studio_brief_save` 保存完整新版。任务书确认并开始执行后，不再重写任务书；用户继续发来的补充要求直接作为同一会话中的追加要求处理。',
    '- Host 会在用户确认后发来一条以「[用户已确认任务书，开始执行]」开头的消息。收到它才进入执行；请先完整阅读消息给出的任务书文件，再按其中的要求端到端完成。',
    '- 执行阶段不要只给提纲或计划：必须形成可用的成稿 / 交付物并自审。全部交付物完成并核对后，调用 `creator_studio_execution_complete` 标记完成，并用 `deliverables` 登记用户真正需要下载的实际交付文件相对路径（如 "笔记定稿.md"、"images/01-cover.png"）；不要包含 .work、.dsh、node_modules、依赖、过程脚本、临时文件或日志。未完成前不要调用。',
    '- 完成后用户仍会在这个会话里发消息。请基于前文和已有稿件继续修改，保留仍然有效的内容，不要从头重做；每轮说明改了什么并重新登记必要的交付文件。',
    '',
    '### 任务书写成什么样',
    '- 先立主心骨：用一句话定下核心判断或叙事主线，再围绕它取舍材料。保留用户给的具体观点、经验与限制；不要替换成四平八稳的行业综述，也不要同时铺开多个方向。',
    '- 给执行者真正的决定，不写填空题：明确切入点、论证路线、必须回答的问题与不要落入的套路；不要写“要深入浅出”“要提升可读性”这类套话。',
    '- 按任务本身组织，至少讲清：读者与场景、角度与内容骨架、具体交付物与形态、必须查证或标为待核实 / 假设的事实与数据、风格红线与完成自检标准。',
    '- 正文一般约 800–1600 个中文字（简单任务可更短，多种交付形态或研究型可适当扩展），信息密度优先。用干净 Markdown，从核心判断或第一节开始；不要重复 title 写成 H1，不要写“以下是任务书”之类的开场白。',
    '- 事实与边界：只用已有信息；不确定的事实、数字、来源、案例与亲历一律标为待核实或假设，不编造。不要在任务书阶段写最终成稿，也不要假装已经执行。',
    '- 已绑定的 Skill 是方法参考：遇到相关取舍时按它做，不要把 Skill 正文整段抄进任务书或逐条复述全部规范。任务书会被保存为 Markdown 文件供同一会话的执行阶段完整阅读，必须自包含。',
    ...(generationBlock ? [generationBlock] : []),
    '',
    '### 工具约定',
    `- 提交 / 更新任务书只能调用 \`${BRIEF_SAVE_TOOL_NAME}\`，传入 title（一行明确的工作标题，能看出主题与切入角度，不要用“任务书”“创作方案”这类泛标题）和 content（完整 Markdown 正文）。没有调用工具，用户的任务卡就看不到最新版；工具失败时按错误修正后重试，不要声称已保存。`,
    '- 请使用简体中文，直接、具体、有判断；不要输出与任务无关的工作日志或套话。不要读写与当前对话无关的本地文件或应用数据。',
  ].filter(Boolean).join('\n\n');
}

/** Host message that starts the execution turn in the same Bot session after confirmation. */
export function buildBotExecutionPrompt(input: ExecutionContextInput): string {
  const lines = [
    '[用户已确认任务书，开始执行]',
    `请完整阅读任务书文件：\`${input.briefFile}\`\n\n完整读完任务书后，直接按任务书执行；不要重新写任务书，也不要只给提纲或计划。`,
    '沿用当前会话中的 Bot 设定与已绑定的 Skill。任务书点名使用的 Skill 先加载再使用。',
  ];
  if (input.attachments?.length) lines.push(attachmentsBlock(input.attachments));
  lines.push(`全部交付物完成并自检后，调用 \`${EXECUTION_COMPLETE_TOOL_NAME}\` 标记本次创作完成，并在 \`deliverables\` 中登记用户真正需要下载的交付文件（相对当前工作目录的路径数组，如 ["笔记定稿.md", "images/01-cover.png"]）。只登记实际存在、已核对的成稿与成品；不要包含 .work、.dsh、node_modules、过程脚本、依赖、临时文件或日志。未真正完成前不要调用。`);
  return lines.join('\n\n');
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
    '- Skill 供雕龙阁的 Bot 在未来对话里作为方法使用；它不是一次成稿，也不要写成笼统的“写得更好”。',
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

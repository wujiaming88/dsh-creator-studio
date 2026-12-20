// src/index.ts
import os from "node:os";
import path6 from "node:path";

// src/shared/constants.ts
var STUDIO_API_PREFIX = "/creator-studio/api";
var DSH_ENVIRONMENT_ID = "dsh";
var BRIEF_SAVE_TOOL_NAME = "creator_studio_brief_save";
var SKILL_SAVE_TOOL_NAME = "creator_studio_skill_save";
var EXECUTION_COMPLETE_TOOL_NAME = "creator_studio_execution_complete";
var IMAGE_GENERATE_TOOL_NAME = "creator_studio_image_generate";
var VIDEO_GENERATE_TOOL_NAME = "creator_studio_video_generate";
var AUDIO_GENERATE_TOOL_NAME = "creator_studio_audio_generate";
var THREE_D_GENERATE_TOOL_NAME = "creator_studio_3d_generate";
var MAIN_SNAPSHOT_TOOL_NAME = "creator_studio_main_snapshot";
var MAIN_TASK_START_TOOL_NAME = "creator_studio_main_task_start";
var MAIN_TASK_REVISE_TOOL_NAME = "creator_studio_main_task_revise";
var MAIN_JOB_STATUS_TOOL_NAME = "creator_studio_main_job_status";
var MAIN_SKILL_START_TOOL_NAME = "creator_studio_main_skill_start";
var MAIN_SKILL_FOLLOWUP_TOOL_NAME = "creator_studio_main_skill_followup";
var MAIN_SKILL_COMPARE_TOOL_NAME = "creator_studio_main_skill_compare";
var MAIN_REQUEST_PUBLISH_TOOL_NAME = "creator_studio_main_request_publish";
var MEMORY_SAVE_TOOL_NAME = "creator_studio_memory_save";
var MEMORY_SEARCH_TOOL_NAME = "creator_studio_memory_search";
var MEMORY_SUGGEST_TOOL_NAME = "creator_studio_memory_suggest";
var MEMORY_FORGET_TOOL_NAME = "creator_studio_memory_forget";
var MAX_CREATION_ATTACHMENTS = 8;
var MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

// src/host/studio.ts
import { createHash, randomUUID as randomUUID3 } from "node:crypto";
import { mkdir as mkdir4, readFile as readFile2, rename as rename2, writeFile as writeFile3 } from "node:fs/promises";
import path4 from "node:path";

// src/host/agent-session.ts
import { randomUUID } from "node:crypto";
import { mkdir as mkdir2 } from "node:fs/promises";
import path2 from "node:path";

// src/host/skill-folder.ts
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
var SKILL_MD_PATH = "SKILL.md";
var SKILL_MAX_FILES = 32;
var SKILL_MAX_PATH = 200;
var SKILL_MAX_FILE_CHARS = 64e3;
var SKILL_MAX_TOTAL_CHARS = 256e3;
var SKILL_MAX_NAME = 64;
var SKILL_MAX_DESCRIPTION = 1024;
var SKILL_MAX_COMPATIBILITY = 500;
var ALLOWED_FIELDS = /* @__PURE__ */ new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
var NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var SkillFolderError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "SkillFolderError";
  }
};
function fail(message) {
  throw new SkillFolderError(message);
}
function validateSkillSlug(value) {
  if (typeof value !== "string" || !value.trim()) fail("Skill \u6587\u4EF6\u5939\u540D\uFF08slug\uFF09\u4E0D\u80FD\u4E3A\u7A7A\u3002");
  const slug = value.trim();
  if (slug.length > SKILL_MAX_NAME) fail(`Skill \u6587\u4EF6\u5939\u540D\u4E0D\u80FD\u8D85\u8FC7 ${SKILL_MAX_NAME} \u4E2A\u5B57\u7B26\u3002`);
  if (slug !== slug.toLowerCase()) fail("Skill \u6587\u4EF6\u5939\u540D\u53EA\u80FD\u4F7F\u7528\u5C0F\u5199\u5B57\u6BCD\u3001\u6570\u5B57\u548C\u8FDE\u5B57\u7B26\uFF08a-z\u30010-9\u3001-\uFF09\u3002");
  if (slug.startsWith("-") || slug.endsWith("-")) fail("Skill \u6587\u4EF6\u5939\u540D\u4E0D\u80FD\u4EE5\u8FDE\u5B57\u7B26\u5F00\u5934\u6216\u7ED3\u5C3E\u3002");
  if (slug.includes("--")) fail("Skill \u6587\u4EF6\u5939\u540D\u4E0D\u80FD\u5305\u542B\u8FDE\u7EED\u7684\u8FDE\u5B57\u7B26\uFF08--\uFF09\u3002");
  if (!NAME_PATTERN.test(slug)) fail("Skill \u6587\u4EF6\u5939\u540D\u53EA\u80FD\u4F7F\u7528\u5C0F\u5199\u5B57\u6BCD\u3001\u6570\u5B57\u548C\u8FDE\u5B57\u7B26\uFF08a-z\u30010-9\u3001-\uFF09\u3002");
  return slug;
}
function validateSkillFilePath(value) {
  if (typeof value !== "string" || !value.trim()) fail("Skill \u6587\u4EF6\u9700\u8981\u975E\u7A7A\u7684\u76F8\u5BF9\u8DEF\u5F84\u3002");
  if (value !== value.trim()) fail("Skill \u6587\u4EF6\u8DEF\u5F84\u524D\u540E\u4E0D\u80FD\u6709\u7A7A\u767D\u3002");
  if (value.length > SKILL_MAX_PATH) fail(`Skill \u6587\u4EF6\u8DEF\u5F84\u4E0D\u80FD\u8D85\u8FC7 ${SKILL_MAX_PATH} \u4E2A\u5B57\u7B26\uFF08${value}\uFF09\u3002`);
  if (value.includes("\\") || value.includes("\0") || value.startsWith("/") || value.endsWith("/")) {
    fail(`Skill \u6587\u4EF6\u8DEF\u5F84\u5FC5\u987B\u662F\u4E0D\u4EE5\u659C\u6760\u5F00\u5934 / \u7ED3\u5C3E\u7684 POSIX \u76F8\u5BF9\u8DEF\u5F84\uFF08${value}\uFF09\u3002`);
  }
  const segments = value.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) {
    fail(`Skill \u6587\u4EF6\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B\u7A7A\u6BB5\u3001. \u6216 ..\uFF08${value}\uFF09\u3002`);
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) fail(`Skill \u6587\u4EF6\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B\u63A7\u5236\u5B57\u7B26\uFF08${value}\uFF09\u3002`);
  return value;
}
function sortFiles(files) {
  return [...files].sort((a, b) => {
    if (a.path === SKILL_MD_PATH) return -1;
    if (b.path === SKILL_MD_PATH) return 1;
    return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
  });
}
function normalizeSkillFiles(value) {
  if (!Array.isArray(value)) fail("Skill \u6587\u4EF6\u5939\u9700\u8981 files \u6570\u7EC4\uFF08\u6BCF\u4E2A\u6587\u4EF6\u5305\u542B path \u548C content\uFF09\u3002");
  if (!value.length) fail("Skill \u6587\u4EF6\u5939\u81F3\u5C11\u9700\u8981 SKILL.md\u3002");
  if (value.length > SKILL_MAX_FILES) fail(`Skill \u6587\u4EF6\u5939\u6700\u591A\u652F\u6301 ${SKILL_MAX_FILES} \u4E2A\u6587\u672C\u6587\u4EF6\u3002`);
  const seen = /* @__PURE__ */ new Set();
  let total = 0;
  const files = [];
  for (const [index, raw] of value.entries()) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail(`Skill \u6587\u4EF6\u7B2C ${index + 1} \u9879\u9700\u8981\u5305\u542B path \u548C content\u3002`);
    const item = raw;
    if (typeof item.content !== "string") fail(`Skill \u6587\u4EF6\u7B2C ${index + 1} \u9879\u7684 content \u5FC5\u987B\u662F UTF-8 \u6587\u672C\u5B57\u7B26\u4E32\uFF08\u6682\u4E0D\u652F\u6301\u4E8C\u8FDB\u5236\u6587\u4EF6\uFF09\u3002`);
    const filePath = validateSkillFilePath(item.path);
    if (seen.has(filePath)) fail(`Skill \u6587\u4EF6\u5939\u5185\u5B58\u5728\u91CD\u590D\u6587\u4EF6\uFF1A${filePath}\u3002`);
    seen.add(filePath);
    const content = item.content.replace(/\r\n?/g, "\n");
    if (content.length > SKILL_MAX_FILE_CHARS) fail(`Skill \u6587\u4EF6 ${filePath} \u8D85\u8FC7\u5355\u6587\u4EF6 ${SKILL_MAX_FILE_CHARS} \u5B57\u7B26\u4E0A\u9650\u3002`);
    total += content.length;
    if (total > SKILL_MAX_TOTAL_CHARS) fail(`Skill \u6587\u4EF6\u5939\u8D85\u8FC7 ${SKILL_MAX_TOTAL_CHARS} \u5B57\u7B26\u4E0A\u9650\u3002`);
    files.push({ path: filePath, content });
  }
  if (!seen.has(SKILL_MD_PATH)) fail("Skill \u6587\u4EF6\u5939\u6839\u76EE\u5F55\u5FC5\u987B\u5305\u542B SKILL.md\uFF08\u5927\u5199\uFF09\u3002");
  return sortFiles(files);
}
function formatSkillMarkdown(frontmatter, body) {
  const cleaned = { name: frontmatter.name, description: frontmatter.description };
  if (frontmatter.license !== void 0) cleaned.license = frontmatter.license;
  if (frontmatter.compatibility !== void 0) cleaned.compatibility = frontmatter.compatibility;
  if (frontmatter.metadata !== void 0) cleaned.metadata = frontmatter.metadata;
  if (frontmatter["allowed-tools"] !== void 0) cleaned["allowed-tools"] = frontmatter["allowed-tools"];
  const yaml = stringifyYaml(cleaned, { lineWidth: 0 }).trimEnd();
  return `---
${yaml}
---

${body.trim()}
`;
}
function makeSkillFolder(slug, description, body, extras = [], optional = {}) {
  return normalizeSkillFiles([
    { path: SKILL_MD_PATH, content: formatSkillMarkdown({ name: slug, description, ...optional }, body) },
    ...extras
  ]);
}
function prepareSkillFolder(value, expectedSlug) {
  if (!expectedSlug) fail("Skill \u9700\u8981\u6587\u4EF6\u5939\u540D\uFF08slug\uFF09\u3002");
  const slug = validateSkillSlug(expectedSlug);
  const files = normalizeSkillFiles(value);
  const skillMd = files.find((file) => file.path === SKILL_MD_PATH);
  const text2 = skillMd.content.replace(/\r\n?/g, "\n");
  const lines = text2.split("\n");
  if (lines[0]?.trim() !== "---") fail("SKILL.md \u5FC5\u987B\u4EE5 YAML frontmatter\uFF08---\uFF09\u5F00\u5934\u3002");
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end < 0) fail("SKILL.md \u7684 YAML frontmatter \u6CA1\u6709\u4EE5 --- \u6B63\u786E\u95ED\u5408\u3002");
  let parsed;
  try {
    parsed = parseYaml(lines.slice(1, end).join("\n"));
  } catch (error) {
    fail(`SKILL.md \u7684 YAML frontmatter \u65E0\u6548\uFF1A${error.message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) fail("SKILL.md frontmatter \u5FC5\u987B\u662F YAML \u6620\u5C04\u3002");
  const raw = parsed;
  const extraFields = Object.keys(raw).filter((key) => !ALLOWED_FIELDS.has(key));
  if (extraFields.length) fail(`SKILL.md frontmatter \u5305\u542B Agent Skills \u6807\u51C6\u4E4B\u5916\u7684\u5B57\u6BB5\uFF1A${extraFields.join("\u3001")}\u3002`);
  if (typeof raw.name !== "string") fail("SKILL.md frontmatter \u7F3A\u5C11\u5FC5\u586B\u5B57\u6BB5 name\uFF08\u5B57\u7B26\u4E32\uFF09\u3002");
  const name2 = raw.name.trim();
  if (!name2) fail("SKILL.md frontmatter \u7684 name \u4E0D\u80FD\u4E3A\u7A7A\u3002");
  if (name2.length > SKILL_MAX_NAME) fail(`SKILL.md frontmatter \u7684 name \u4E0D\u80FD\u8D85\u8FC7 ${SKILL_MAX_NAME} \u4E2A\u5B57\u7B26\u3002`);
  if (name2 !== slug) fail(`SKILL.md frontmatter \u7684 name\uFF08${name2}\uFF09\u5FC5\u987B\u4E0E Skill \u6587\u4EF6\u5939\u540D\uFF08${slug}\uFF09\u4E00\u81F4\u3002`);
  validateSkillSlug(name2);
  if (typeof raw.description !== "string" || !raw.description.trim()) fail("SKILL.md frontmatter \u7F3A\u5C11\u975E\u7A7A\u7684 description \u5B57\u7B26\u4E32\u3002");
  const description = raw.description.trim();
  if (description.length > SKILL_MAX_DESCRIPTION) fail(`SKILL.md frontmatter \u7684 description \u4E0D\u80FD\u8D85\u8FC7 ${SKILL_MAX_DESCRIPTION} \u4E2A\u5B57\u7B26\u3002`);
  const frontmatter = { name: name2, description };
  if (raw.license !== void 0) {
    if (typeof raw.license !== "string" || !raw.license.trim()) fail("frontmatter \u7684 license \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002");
    frontmatter.license = raw.license.trim();
  }
  if (raw.compatibility !== void 0) {
    if (typeof raw.compatibility !== "string") fail("frontmatter \u7684 compatibility \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002");
    if (raw.compatibility.length > SKILL_MAX_COMPATIBILITY) fail(`frontmatter \u7684 compatibility \u4E0D\u80FD\u8D85\u8FC7 ${SKILL_MAX_COMPATIBILITY} \u4E2A\u5B57\u7B26\u3002`);
    frontmatter.compatibility = raw.compatibility;
  }
  if (raw.metadata !== void 0) {
    if (!raw.metadata || typeof raw.metadata !== "object" || Array.isArray(raw.metadata)) fail("frontmatter \u7684 metadata \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u952E\u503C\u6620\u5C04\u3002");
    const metadata = {};
    for (const [key, item] of Object.entries(raw.metadata)) {
      if (typeof item !== "string") fail(`frontmatter \u7684 metadata.${key} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002`);
      metadata[key] = item;
    }
    frontmatter.metadata = metadata;
  }
  if (raw["allowed-tools"] !== void 0) {
    if (typeof raw["allowed-tools"] !== "string") fail("frontmatter \u7684 allowed-tools \u5FC5\u987B\u662F\u7A7A\u683C\u5206\u9694\u7684\u5B57\u7B26\u4E32\u3002");
    frontmatter["allowed-tools"] = raw["allowed-tools"];
  }
  const body = lines.slice(end + 1).join("\n").trim();
  if (!body) fail("SKILL.md \u5728 frontmatter \u4E4B\u540E\u9700\u8981\u975E\u7A7A\u7684 Markdown \u6B63\u6587\uFF08\u5177\u4F53\u6B65\u9AA4\u3001\u8FB9\u754C\u6216\u68C0\u67E5\u65B9\u5F0F\uFF09\u3002");
  files[0] = { path: SKILL_MD_PATH, content: text2 };
  return { slug, description, frontmatter, files };
}
function uploadedRootSlug(files) {
  const skillMd = files.find((file) => file.path === SKILL_MD_PATH);
  const lines = skillMd.content.replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") fail("SKILL.md \u5FC5\u987B\u4EE5 YAML frontmatter\uFF08---\uFF09\u5F00\u5934\u3002");
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end < 0) fail("SKILL.md \u7684 YAML frontmatter \u6CA1\u6709\u4EE5 --- \u6B63\u786E\u95ED\u5408\u3002");
  let parsed;
  try {
    parsed = parseYaml(lines.slice(1, end).join("\n"));
  } catch (error) {
    fail(`SKILL.md \u7684 YAML frontmatter \u65E0\u6548\uFF1A${error.message}`);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) fail("SKILL.md frontmatter \u5FC5\u987B\u662F YAML \u6620\u5C04\u3002");
  const raw = parsed.name;
  if (typeof raw !== "string") fail("SKILL.md frontmatter \u7F3A\u5C11\u5FC5\u586B\u5B57\u6BB5 name\uFF08\u5B57\u7B26\u4E32\uFF09\u3002");
  const name2 = raw.trim();
  if (!name2) fail("SKILL.md frontmatter \u7684 name \u4E0D\u80FD\u4E3A\u7A7A\u3002");
  return validateSkillSlug(name2);
}
function prepareUploadedSkillFolder(value) {
  if (!Array.isArray(value) || !value.length) fail("Skill \u6587\u4EF6\u5939\u81F3\u5C11\u9700\u8981 SKILL.md\u3002");
  const rawFiles = value.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) fail(`Skill \u6587\u4EF6\u7B2C ${index + 1} \u9879\u9700\u8981\u5305\u542B path \u548C content\u3002`);
    const item = raw;
    if (typeof item.path !== "string" || typeof item.content !== "string") {
      fail(`Skill \u6587\u4EF6\u7B2C ${index + 1} \u9879\u7684 path \u548C content \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u3002`);
    }
    return { path: item.path, content: item.content };
  });
  const paths = rawFiles.map((file) => file.path);
  let prefix = "";
  if (!paths.includes(SKILL_MD_PATH)) {
    const first = paths[0].split("/")[0];
    if (first && paths.every((filePath) => filePath.startsWith(`${first}/`))) prefix = `${first}/`;
  }
  const files = prefix ? rawFiles.map((file) => ({ ...file, path: file.path.slice(prefix.length) })) : rawFiles;
  if (!files.some((file) => file.path === SKILL_MD_PATH)) fail("Skill \u6587\u4EF6\u5939\u6839\u76EE\u5F55\u5FC5\u987B\u5305\u542B SKILL.md\uFF08\u5927\u5199\uFF09\u3002");
  const expectedSlug = prefix ? prefix.slice(0, -1) : uploadedRootSlug(files);
  return prepareSkillFolder(files, expectedSlug);
}
function skillFilesKey(files) {
  return JSON.stringify(sortFiles(files.map((file) => ({ path: file.path, content: file.content.replace(/\r\n?/g, "\n") }))));
}
function skillFilesEqual(a, b) {
  return skillFilesKey(a) === skillFilesKey(b);
}
function codeFenceFor(content) {
  const runs = content.match(/`+/g) ?? [];
  return "`".repeat(Math.max(3, ...runs.map((run) => run.length + 1)));
}
function renderSkillFolderForPrompt(slug, files) {
  const sorted = sortFiles(files);
  const label = `Skill \u6587\u4EF6\u5939 ${slug}/\uFF08Agent Skills \u6807\u51C6\uFF1B\u4EE5\u4E0B\u7ED9\u51FA\u5168\u90E8\u6587\u672C\u6587\u4EF6\uFF09`;
  const blocks = sorted.map((file) => {
    const fence = codeFenceFor(file.content);
    return `#### ${file.path}
${fence}
${file.content.replace(/\s+$/, "")}
${fence}`;
  });
  return [label, ...blocks].join("\n\n");
}

// src/host/skill-mount.ts
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
var DSH_PROJECT_SKILLS_DIR = path.join(".dsh", "skills");
function stableSkillFiles(skill) {
  const stable = skill.versions.find((version) => version.version === skill.stableVersion);
  return stable?.files.length ? stable.files : null;
}
function projectRootIsSessionCwd(cwd) {
  let current = path.resolve(cwd);
  for (; ; ) {
    if (existsSync(path.join(current, ".git"))) return current === path.resolve(cwd);
    const parent = path.dirname(current);
    if (parent === current) return true;
    current = parent;
  }
}
async function mountBotSkills(cwd, skills) {
  if (!skills.length || !projectRootIsSessionCwd(cwd)) return null;
  const directory = path.join(cwd, DSH_PROJECT_SKILLS_DIR);
  try {
    for (const skill of skills) {
      const slug = validateSkillSlug(skill.slug);
      const files = stableSkillFiles(skill);
      if (!files) throw new Error(`Skill ${slug} has no stable folder`);
      const skillDir = path.join(directory, slug);
      for (const file of files) {
        const relative = validateSkillFilePath(file.path);
        const target = path.resolve(skillDir, relative);
        if (!target.startsWith(`${path.resolve(skillDir)}${path.sep}`)) {
          throw new Error(`Skill ${slug} has a path outside its folder`);
        }
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, file.content, "utf8");
      }
    }
    return { directory, slugs: skills.map((skill) => skill.slug) };
  } catch {
    try {
      await rm(directory, { recursive: true, force: true });
    } catch {
    }
    return null;
  }
}

// src/host/generation-skill-files.generated.ts
var BUILTIN_GENERATION_SKILLS = [
  {
    "id": "skill-image-generation",
    "slug": "image-generation",
    "name": "\u56FE\u50CF\u751F\u6210",
    "category": "\u751F\u6210",
    "icon": "image",
    "color": "#D97706",
    "description": "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedream 5.5\uFF08doubao-seedream-5-5\uFF09\u505A\u6587\u751F\u56FE\u3001\u53C2\u8003\u56FE\u7F16\u8F91\u3001\u900F\u660E\u7D20\u6750\u4E0E\u56FE\u5C42\u62C6\u5206\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u6216\u7F16\u8F91\u56FE\u7247\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_image_generate \u8C03\u7528\uFF0C\u4E0D\u81EA\u884C\u8BF7\u6C42 API\u3001\u4E0D\u63A5\u89E6 API Key\u3002",
    "files": [
      {
        "path": "SKILL.md",
        "content": '---\nname: image-generation\ndescription: \u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedream 5.5\uFF08doubao-seedream-5-5\uFF09\u505A\u6587\u751F\u56FE\u3001\u53C2\u8003\u56FE\u7F16\u8F91\u3001\u900F\u660E\u7D20\u6750\u4E0E\u56FE\u5C42\u62C6\u5206\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u6216\u7F16\u8F91\u56FE\u7247\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_image_generate \u8C03\u7528\uFF0C\u4E0D\u81EA\u884C\u8BF7\u6C42 API\u3001\u4E0D\u63A5\u89E6 API Key\u3002\n---\n\n# \u56FE\u50CF\u751F\u6210\uFF08Seedream 5.5\uFF09\n\n\u672C Skill \u8D1F\u8D23\u300C\u628A\u56FE\u50CF\u610F\u56FE\u53D8\u6210\u4E00\u6B21\u6B63\u786E\u7684\u751F\u6210\u8C03\u7528\u300D\u3002\u5728 DSH \u91CC\uFF0CSkill \u53EA\u63D0\u4F9B\u65B9\u6CD5\uFF1B\u771F\u6B63\u7684\u6A21\u578B\u8C03\u7528\u7531\u63D2\u4EF6\u5DE5\u5177 `creator_studio_image_generate` \u5B8C\u6210\u3002\u8BE5\u5DE5\u5177\u4F7F\u7528 **DSH \u6A21\u578B\u76EE\u5F55\u91CC\u5DF2\u914D\u7F6E\u7684 `doubao-seedream-5-5-*` \u6A21\u578B**\uFF0C\u5E76\u901A\u8FC7 **DSH \u7684\u51ED\u636E\u670D\u52A1**\u8BFB\u53D6 Ark API Key\u3002\u4F60\u4E0D\u9700\u8981\u3001\u4E5F\u4E0D\u8981\u7D22\u8981\u3001\u8BFB\u53D6\u6216\u6253\u5370 `ARK_API_KEY`\u3002\n\n## \u8C03\u7528\u89C4\u5219\n\n- \u552F\u4E00\u5165\u53E3\u662F `creator_studio_image_generate`\uFF1B\u4E0D\u8981\u7528 bash \u76F4\u63A5 curl \u706B\u5C71\u65B9\u821F\uFF0C\u4E5F\u4E0D\u8981\u81EA\u5DF1\u5199\u811A\u672C\u6216\u4ECE `~/.dsh/.credentials.yaml` \u53D6\u5BC6\u94A5\u3002\n- \u5DE5\u5177\u53C2\u6570\u53EA\u6709\u4E00\u4E2A `request` \u5BF9\u8C61\uFF0C\u5B57\u6BB5\u5C31\u662F Seedream 5.5 \u5B98\u65B9\u8BF7\u6C42\u4F53\u53BB\u6389 `model` \u540E\u7684\u90E8\u5206\uFF1B**\u4E0D\u8981\u4F20 `model`**\uFF0C\u5BBF\u4E3B\u4F1A\u4ECE DSH \u6A21\u578B\u76EE\u5F55\u89E3\u6790\u3002\n- \u6210\u529F\u65F6\u5DE5\u5177\u4F1A\u628A\u56FE\u7247\u4FDD\u5B58\u5230\u5F53\u524D\u4F1A\u8BDD\u7684 `outputs/image/<\u65F6\u95F4>-<\u968F\u673A>/`\uFF0C\u8FD4\u56DE `files`\u3001`outDir` \u4E0E `manifest.json`\u3002\u5BF9\u5916\u4EA4\u4ED8\u65F6\u4F7F\u7528\u5DE5\u5177\u8FD4\u56DE\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002\n- \u5982\u679C\u5DE5\u5177\u62A5 `MEDIA_MODEL_UNAVAILABLE` \u6216 `MEDIA_AUTH_MISSING`\uFF0C\u5982\u5B9E\u544A\u8BC9\u7528\u6237\u9700\u8981\u5148\u5728 DSH \u7684\u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\u5BF9\u5E94 Ark \u6A21\u578B / API Key\uFF1B\u4E0D\u8981\u6362\u6A21\u578B\u3001\u4E0D\u8981\u7ED5\u8FC7\u51ED\u636E\u670D\u52A1\u3002\n\n## \u4F55\u65F6\u4F7F\u7528\u4E0E\u600E\u4E48\u9009\n\n| \u610F\u56FE | request \u8981\u70B9 |\n| --- | --- |\n| \u4ECE\u6587\u5B57\u751F\u6210\u56FE\u7247\u3001\u6D77\u62A5\u3001\u63D2\u753B | \u4E0D\u4F20 `image`\uFF0C\u7ED9 `prompt`\uFF1B\u9ED8\u8BA4 `size: "2K"`\u3001`output_format: "png"`\u3001`background: "auto"` |\n| \u7F16\u8F91 / \u878D\u5408\u5DF2\u6709\u56FE\u7247 | \u4F20 `image`\uFF081\u201310 \u5F20\uFF0C\u6309\u56FE\u53F7\u987A\u5E8F\uFF1B\u672C\u5730\u8DEF\u5F84\u7528\u7EDD\u5BF9\u8DEF\u5F84\u6216\u7528\u4F1A\u8BDD\u5185\u76F8\u5BF9\u8DEF\u5F84\uFF09\uFF0C\u7ED9 `prompt` \u8BF4\u6E05\u6BCF\u5F20\u56FE\u63D0\u4F9B\u4EC0\u4E48\u3001\u6539\u4EC0\u4E48\u3001\u4FDD\u7559\u4EC0\u4E48 |\n| \u900F\u660E\u7D20\u6750 / \u62A0\u56FE / \u4FDD\u6301\u900F\u660E\u80CC\u666F | `background: "transparent"`\uFF0C`output_format: "png"`\uFF1B\u53EF\u65E0 `image`\uFF0C\u4E5F\u53EF\u5E26\u53C2\u8003\u56FE |\n| \u628A\u8BBE\u8BA1\u7A3F\u62C6\u6210\u5E95\u56FE + \u56FE\u5C42 | `layer_decomposition: true`\u3001`image` \u6070\u597D 1 \u5F20\uFF08PNG / JPEG\uFF09\uFF1B`prompt` \u53EF\u7701\u7565\uFF1B\u9ED8\u8BA4 `size: "auto"`\uFF0C\u4E0D\u4F20 `background`\uFF1B\u53EF\u7528 `layer_decomposition_options: { max_images: 30, text_recognition: true }` |\n\n\u8865\u5145\uFF1A\n\n- \u751F\u6210\u591A\u65B9\u5411\u5BF9\u6BD4\u65F6\u4E0D\u8981\u91CD\u590D\u63D0\u4EA4\u5B8C\u5168\u76F8\u540C\u8BF7\u6C42\uFF1B2\u20134 \u5F20\u6709\u660E\u663E\u5DEE\u5F02\u7684\u65B9\u5411\u6BD4\u76F2\u8BD5 10 \u5F20\u66F4\u6709\u6548\u3002\u7528\u6237\u672A\u6307\u5B9A\u6570\u91CF\u65F6\uFF0C\u5148\u51FA 1\u20132 \u5F20\u9A8C\u8BC1\u65B9\u5411\u3002\n- \u4FDD\u6301\u89D2\u8272 / \u4EA7\u54C1 / \u89C6\u89C9\u98CE\u683C\u7684\u591A\u8F6E\u7F16\u8F91\u65F6\uFF0C\u4F18\u5148\u4F20\u660E\u786E\u7684\u53C2\u8003\u56FE\uFF0C\u4E0D\u8981\u53EA\u51ED\u8BB0\u5FC6\u91CD\u5199\u63CF\u8FF0\u3002\n- \u7528\u6237\u5DF2\u660E\u786E\u8981\u6C42\u751F\u6210\u65F6\uFF0C\u76F4\u63A5\u6267\u884C\uFF1B\u53EA\u6709\u7D20\u6750\u6307\u4EE3\u4E0D\u660E\u3001\u6216\u7F3A\u5C11 2 \u9879\u4EE5\u4E0A\u4F1A\u6539\u53D8\u6267\u884C\u8DEF\u5F84\u7684\u5173\u952E\u4FE1\u606F\u65F6\u624D\u5148\u95EE 1\u20132 \u4E2A\u9009\u62E9\u9898\u3002\n\n## \u8C03\u7528\u793A\u4F8B\n\n\u6587\u751F\u56FE\uFF1A\n\n```json\n{\n  "request": {\n    "prompt": "\u4E00\u5F20\u6A2A\u5411 16:9 \u7684\u4EA7\u54C1\u6444\u5F71\uFF1A\u767D\u8272\u9676\u74F7\u676F\uFF0C\u67D4\u548C\u4FA7\u5149\uFF0C\u6D45\u7070\u80CC\u666F\uFF0C\u7559\u51FA\u53F3\u4FA7\u6587\u5B57\u4F4D",\n    "size": "2K",\n    "output_format": "png"\n  }\n}\n```\n\n\u53C2\u8003\u56FE\u7F16\u8F91\uFF1A\n\n```json\n{\n  "request": {\n    "prompt": "\u4FDD\u7559\u56FE 1 \u7684\u676F\u5B50\u5F62\u72B6\u4E0E\u6750\u8D28\uFF0C\u53EA\u628A\u80CC\u666F\u6362\u6210\u6D45\u6728\u684C\u9762\uFF1B\u4E0D\u6DFB\u52A0\u6587\u5B57\u6216\u54C1\u724C\u6807\u8BC6",\n    "image": ["/absolute/path/reference.png"],\n    "size": "2K",\n    "output_format": "jpeg",\n    "background": "opaque"\n  }\n}\n```\n\n\u56FE\u5C42\u62C6\u5206\uFF1A\n\n```json\n{\n  "request": {\n    "layer_decomposition": true,\n    "image": "/absolute/path/design.png",\n    "layer_decomposition_options": { "max_images": 30, "text_recognition": true }\n  }\n}\n```\n\n\u5DE5\u5177\u8C03\u7528\u6700\u7EC8\u7531 DSH \u6267\u884C\uFF1A\u628A\u4E0A\u9762\u7684\u53C2\u6570\u5BF9\u8C61\u4F20\u7ED9 `creator_studio_image_generate` \u5373\u53EF\u3002\u4E0D\u8981\u5C06\u53C2\u6570\u5305\u5728 `{ "request": ... }` \u4E4B\u5916\u7684\u5176\u4ED6\u5B57\u6BB5\u91CC\u3002\n\n## \u5199 prompt \u4E0E\u9A8C\u6536\n\n- \u5148\u5199\u6E05\u7528\u9014\u3001\u4E3B\u4F53\u3001\u52A8\u4F5C\u6216\u573A\u666F\u3001\u6784\u56FE / \u6BD4\u4F8B\u3001\u98CE\u683C\u4E0E\u5FC5\u987B\u51C6\u786E\u7684\u6587\u5B57\uFF1B\u4E0D\u6DFB\u52A0\u7528\u6237\u6CA1\u6709\u6697\u793A\u7684\u54C1\u724C\u3001\u4EBA\u7269\u3001\u6807\u8BED\u6216\u60C5\u8282\u3002\n- \u56FE\u7247\u91CC\u8981\u51FA\u73B0\u7684\u6587\u5B57\u7528\u5F15\u53F7\u9010\u5B57\u5199\u51FA\uFF1B\u6570\u636E\u3001\u6743\u5A01\u5F15\u7528\u3001\u771F\u5B9E\u4EBA\u7269\u4E0E\u54C1\u724C\u8EAB\u4EFD\u5FC5\u987B\u6765\u81EA\u7528\u6237\u6750\u6599\uFF0C\u4E0D\u7F16\u9020\u3002\n- \u9700\u8981\u6392\u7248\u53C2\u8003\u65F6\u53EF\u8BFB [\u6784\u56FE\u4E0E\u7F8E\u5B66\u63D0\u793A](references/prompt-guide.md)\uFF1B\u7CBE\u786E\u5B57\u6BB5\u3001\u53D6\u503C\u8303\u56F4\u4E0E\u9519\u8BEF\u5904\u7406\u89C1 [API \u4E0E\u7EA6\u675F](references/api.md)\u3002\u53EA\u52A0\u8F7D\u5F53\u524D\u9700\u8981\u7684\u90A3\u4EFD\u3002\n- \u5DE5\u5177\u8FD4\u56DE\u6210\u529F\u53EA\u4EE3\u8868\u6587\u4EF6\u5DF2\u4FDD\u5B58\uFF1A\u7EE7\u7EED\u770B\u5B9E\u9645\u56FE\u7247\uFF08\u4E3B\u4F53\u3001\u6587\u5B57\u3001\u6784\u56FE\u3001\u900F\u660E\u4E0E\u5404\u56FE\u5C42\uFF09\uFF0C\u4E0D\u8981\u53EA\u51ED `data` \u662F\u5426\u8FD4\u56DE\u5224\u65AD\u8D28\u91CF\u3002\u62C6\u56FE\u4EA4\u4ED8\u5E95\u56FE\u3001\u5168\u90E8\u56FE\u5C42 PNG \u4E0E\u5143\u6570\u636E\uFF1B\u4E0D\u8981\u628A\u539F\u59CB\u54CD\u5E94\u91CC\u7684 Base64 \u5F53\u6210\u56FE\u7247\u6587\u4EF6\u3002\n- \u751F\u6210\u8D85\u65F6\u6216\u8FDE\u63A5\u4E2D\u65AD\u65F6\uFF0C\u672A\u77E5\u662F\u5426\u5DF2\u8BA1\u8D39\uFF1B\u82E5\u5DE5\u5177\u62A5\u7F51\u7EDC\u9519\u8BEF\u6216\u6CA1\u6709\u8FD4\u56DE\u6587\u4EF6\uFF0C\u4E0D\u8981\u81EA\u52A8\u91CD\u590D\u63D0\u4EA4\u540C\u4E00\u4ED8\u8D39\u8BF7\u6C42\u3002\u5148\u68C0\u67E5 `outDir` \u4E0E\u5DE5\u5177\u8FD4\u56DE\u7684 `manifest.json`\uFF0C\u518D\u51B3\u5B9A\u4E0B\u4E00\u6B65\u3002\n\n\u5B98\u65B9\u4F9D\u636E\uFF08\u5DF2\u6838\u5BF9 2026-12-18\uFF09\uFF1A[\u56FE\u7247\u751F\u6210 API](https://docs.volcengine.com/docs/82379/1541523)\u3001[Doubao-Seedream-5.5 \u6559\u7A0B](https://docs.volcengine.com/docs/82379/2833740)\u3001[\u56FE\u7247\u751F\u6210\u6559\u7A0B](https://docs.volcengine.com/docs/82379/2742760)\u3002\n'
      },
      {
        "path": "references/api.md",
        "content": '# Seedream 5.5 \u8BF7\u6C42\u4E0E\u7EA6\u675F\uFF08creator_studio_image_generate\uFF09\n\n\u6838\u5BF9\u65E5\u671F\uFF1A2026-12-18\u3002\u5B98\u65B9\u6587\u6863\uFF1A[\u56FE\u7247\u751F\u6210 API](https://docs.volcengine.com/docs/82379/1541523)\u3001[Seedream 5.5 \u6559\u7A0B](https://docs.volcengine.com/docs/82379/2833740)\u3002\n\n## \u5BBF\u4E3B\u66FF\u4F60\u5904\u7406\u7684\u90E8\u5206\n\n- **\u6A21\u578B**\uFF1A\u5DE5\u5177\u4ECE DSH \u5DF2\u914D\u7F6E\u7684 Ark \u6A21\u578B\u76EE\u5F55\u4E2D\u9009\u62E9 `doubao-seedream-5-5-*`\uFF08\u5F53\u524D\u4E3A `doubao-seedream-5-5-261028`\uFF09\uFF1B`request` \u91CC\u4E0D\u80FD\u51FA\u73B0 `model`\u3002\n- **\u51ED\u636E\u4E0E\u7AEF\u70B9**\uFF1A\u5DE5\u5177\u901A\u8FC7 DSH \u7684\u51ED\u636E\u670D\u52A1\u53D6 `ARK_API_KEY`\uFF0C\u8C03\u7528 `POST https://ark.cn-beijing.volces.com/api/v3/images/generations`\uFF1B\u4F60\u4E0D\u8981\u81EA\u5DF1\u53D1\u8BF7\u6C42\u6216\u63A5\u89E6\u5BC6\u94A5\u3002\n- **\u9ED8\u8BA4\u503C**\uFF1A\u6587\u751F\u56FE / \u7F16\u8F91\u9ED8\u8BA4 `size: "2K"`\u3001`output_format: "png"`\u3001`background: "auto"`\u3001`response_format: "url"`\u3001`watermark: false`\uFF1B\u5E76\u5411\u5B98\u65B9\u8BF7\u6C42\u9644\u52A0 `optimize_prompt_options: { "mode": "standard" }`\u3002\u56FE\u5C42\u62C6\u5206\u9ED8\u8BA4 `size: "auto"`\uFF0C\u4E0D\u5E26 `background`\u3002\u663E\u5F0F\u4F20\u5165\u7684\u503C\u4F18\u5148\u3002\n- **\u672C\u5730\u7D20\u6750**\uFF1A`image` \u4E2D\u672C\u5730\u8DEF\u5F84\u4F1A\u7531\u5DE5\u5177\u8BFB\u53D6\u5E76\u8F6C\u6210 Data URI\uFF1B\u4E5F\u652F\u6301 HTTP(S) URL \u4E0E Data URI\u3002\u672C\u5730\u8F93\u5165\u5355\u5F20\u4E0D\u8D85\u8FC7 30 MB\u3002\n\n## request \u5B57\u6BB5\n\n| \u5B57\u6BB5 | \u7C7B\u578B | \u89C4\u5219 |\n| --- | --- | --- |\n| `prompt` | string | \u6587\u751F\u56FE / \u7F16\u8F91\u5FC5\u586B\u4E14\u975E\u7A7A\uFF1B\u56FE\u5C42\u62C6\u5206\u53EF\u7701\u7565\u3002 |\n| `image` | string \\| string[] | \u6587\u751F\u56FE\u4E0D\u4F20\uFF1B\u7F16\u8F91 1\u201310 \u5F20\uFF1B\u56FE\u5C42\u62C6\u5206\u6070\u597D 1 \u5F20 PNG / JPEG\u3002\u6309\u987A\u5E8F\u4F5C\u4E3A\u56FE 1\u3001\u56FE 2\u2026\u3002 |\n| `size` | string | \u6587\u751F\u56FE / \u7F16\u8F91\uFF1A`1K`\u3001`1.5K`\u3001`2K` \u6216 `WIDTHxHEIGHT`\uFF08\u5BBD\u9AD8\u5747 1\u20136 \u4F4D\u6B63\u6574\u6570\uFF1B\u8F93\u51FA\u50CF\u7D20\u603B\u6570 921,600\u20134,624,220\uFF0C\u5BBD\u9AD8\u6BD4 1/16\u201316\uFF09\u3002\u56FE\u5C42\u62C6\u5206\uFF1A`auto`\u3001`1K`\u3001`1.5K`\u3001`2K`\u3002 |\n| `layer_decomposition` | boolean | \u9ED8\u8BA4 `false`\uFF1B\u8BBE\u4E3A `true` \u8FDB\u5165\u56FE\u5C42\u62C6\u5206\u3002 |\n| `layer_decomposition_options.max_images` | integer | \u4EC5\u5728\u56FE\u5C42\u62C6\u5206\u65F6\uFF1B2\u2013100\uFF08**\u542B\u5E95\u56FE**\uFF0C\u4E0D\u662F\u56FE\u5C42\u6570\uFF09\uFF0C\u9ED8\u8BA4 30\u3002 |\n| `layer_decomposition_options.text_recognition` | boolean | \u4EC5\u5728\u56FE\u5C42\u62C6\u5206\u65F6\uFF1B\u9ED8\u8BA4 `false`\uFF1B\u4E3A `true` \u65F6\u8FD4\u56DE\u89C4\u6574\u6587\u5B57\u7684 OCR \u4FE1\u606F\u3002 |\n| `output_format` | string | `jpeg` \u6216 `png`\uFF1B\u9ED8\u8BA4 `png`\u3002\u900F\u660E\u80CC\u666F\u5FC5\u987B\u7528 `png`\u3002JPEG \u9002\u5408\u7167\u7247\uFF0CPNG \u9002\u5408\u900F\u660E\u7D20\u6750\u3001\u56FE\u5C42\u4E0E\u65E0\u635F\u8BBE\u8BA1\u7A3F\u3002 |\n| `background` | string | `auto` / `opaque` / `transparent`\uFF1B\u9ED8\u8BA4 `auto`\uFF1B\u56FE\u5C42\u62C6\u5206\u4E0D\u63A5\u53D7\u6B64\u5B57\u6BB5\u3002\u660E\u786E\u8981\u900F\u660E\u7D20\u6750\u65F6\u7528 `transparent` + PNG\uFF1B\u8981\u5B9E\u5E95\u65F6\u7528 `opaque`\u3002 |\n| `response_format` | string | `url`\uFF08\u9ED8\u8BA4\uFF09\u6216 `b64_json`\uFF1B\u4E00\u822C\u4E0D\u7528\u6539\u3002 |\n| `watermark` | boolean | \u9ED8\u8BA4 `false`\uFF1B\u53EA\u6709\u7528\u6237\u660E\u786E\u8981\u6C42\u6C34\u5370\u65F6\u4F20 `true`\u3002 |\n| `optimize_prompt_options` | object | \u53EA\u652F\u6301 `{ "mode": "standard" }`\uFF1B\u4E0D\u4F20\u65F6\u5DE5\u5177\u4F7F\u7528\u9ED8\u8BA4\u503C\u3002 |\n\n\u4E0D\u5141\u8BB8\u7684\u989D\u5916\u5B57\u6BB5\u4F1A\u88AB\u5DE5\u5177\u62D2\u7EDD\uFF1B\u4E0D\u8981\u6DFB\u52A0 `sequential_image_generation`\u3001`seed` \u7B49\u4E0D\u9002\u7528\u4E8E Seedream 5.5 \u7684\u5B57\u6BB5\u3002\n\n## \u8F93\u5165\u4E0E\u7ED3\u679C\n\n- \u8F93\u5165\u56FE\u7247\u5B98\u65B9\u683C\u5F0F\uFF1AJPEG\u3001PNG\u3001WebP\u3001BMP\u3001TIFF\u3001GIF\u3001HEIC\u3001HEIF\uFF08\u56FE\u5C42\u62C6\u5206\u4EC5 JPEG / PNG\uFF09\u3002\u5B98\u65B9\u7EA6\u675F\uFF1A\u5BBD\u9AD8\u5747\u9700\u5927\u4E8E 14 px\uFF1B\u50CF\u7D20\u603B\u6570\u81F3\u5C11 196\uFF0C\u6700\u5927 3600 \u4E07\uFF08\u56FE\u5C42\u62C6\u5206\u81F3\u5C11 262,144\uFF09\uFF1B\u5BBD\u9AD8\u6BD4 `[1/16, 16]`\u3002\u5DE5\u5177\u53EA\u505A\u57FA\u672C\u8DEF\u5F84 / \u5927\u5C0F\u68C0\u67E5\uFF0C\u670D\u52A1\u7AEF\u4F1A\u505A\u6700\u7EC8\u6821\u9A8C\u3002\n- \u54CD\u5E94 `data[]` \u4E2D\u53EF\u80FD\u6709 `url` \u6216 `b64_json`\uFF1B\u5DE5\u5177\u4F1A\u628A\u6BCF\u4E00\u9879\u5206\u522B\u4FDD\u5B58\u6210 `image-01.<ext>` \u7B49\u6587\u4EF6\uFF0C\u5199\u5165 `manifest.json`\uFF0C\u5E76\u8FD4\u56DE `files`\u3001`outDir`\u3001`kind: "image"`\u3001`model`\u3002\u56FE\u5C42\u62C6\u5206\u6709\u591A\u5F20\u8F93\u51FA\uFF0C\u4E0D\u80FD\u53EA\u62FF\u7B2C\u4E00\u5F20\u3002\n- \u5B98\u65B9\u8FD4\u56DE\u7684\u56FE\u7247 URL \u4EC5 24 \u5C0F\u65F6\u6709\u6548\uFF1B\u5DE5\u5177\u5DF2\u5373\u65F6\u4E0B\u8F7D\u3002\u90E8\u5206\u4E0B\u8F7D\u5931\u8D25\u65F6\uFF0C\u5DE5\u5177\u4F1A\u62A5\u9519\u5E76\u4FDD\u7559\u5DF2\u4E0B\u8F7D\u6587\u4EF6\uFF1B\u4E0D\u8981\u56E0\u6B64\u91CD\u65B0\u63D0\u4EA4\u4ED8\u8D39\u751F\u6210\uFF0C\u5148\u68C0\u67E5 `outDir`\u3002\n- \u771F\u5B9E\u56FE\u7247\u6587\u4EF6\u9700\u53EF\u89E3\u7801\u624D\u53EF\u4EA4\u4ED8\u3002\u786E\u8BA4\u4F60\u5B9E\u9645\u770B\u5230\u4E86\u56FE\u7247\uFF08\u4E3B\u4F53\u3001\u6587\u5B57\u3001\u6784\u56FE\u3001\u900F\u660E\u80CC\u666F\u3001\u56FE\u5C42\u8FD8\u539F\uFF09\u3002\u5DE5\u5177\u6210\u529F\u4E0D\u7B49\u4E8E\u753B\u9762\u7B26\u5408\u9700\u6C42\u3002\n\n## \u5931\u8D25\u4E0E\u8FB9\u754C\n\n- `MEDIA_MODEL_UNAVAILABLE`\uFF1ADSH \u6A21\u578B\u76EE\u5F55\u6CA1\u6709 `doubao-seedream-5-5-*`\uFF1B\u544A\u8BC9\u7528\u6237\u5148\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\uFF0C\u4E0D\u8981\u64C5\u81EA\u6362\u6A21\u578B\u6216\u81EA\u5DF1 curl\u3002\n- `MEDIA_AUTH_MISSING`\uFF1ADSH \u6CA1\u6709\u53EF\u7528\u7684 Ark API Key\uFF1B\u544A\u8BC9\u7528\u6237\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\uFF0C\u4E0D\u8981\u628A\u5BC6\u94A5\u53D1\u5230\u5BF9\u8BDD\u91CC\u3002\n- `MEDIA_API_ERROR`\uFF1A\u706B\u5C71\u65B9\u821F\u8FD4\u56DE\u9519\u8BEF\uFF1B\u8BFB `code` / `message` \u540E\u4FEE\u6B63\u8BF7\u6C42\u3002\u8BA4\u8BC1\u3001\u9650\u6D41\u3001\u4F59\u989D\u3001\u5185\u5BB9\u5BA1\u6838\u7B49\u9519\u8BEF\u4E0D\u8981\u7528\u91CD\u590D\u63D0\u4EA4\u6765\u8D4C\u6210\u529F\u3002\n- \u7F51\u7EDC\u4E2D\u65AD\u6216\u8D85\u65F6\u4EE3\u8868\u4E0A\u6E38\u7ED3\u679C\u672A\u77E5\uFF1A\u4E0D\u8981\u81EA\u52A8\u91CD\u53D1\u540C\u4E00\u4E2A\u4ED8\u8D39 POST\u3002\u68C0\u67E5\u5DE5\u5177\u8FD4\u56DE\u7684 `outDir`\uFF1B\u5982\u7F51\u7EDC\u5DF2\u6062\u590D\u4F46\u786E\u5B9E\u6CA1\u6709\u4EA7\u7269\uFF0C\u518D\u544A\u8BC9\u7528\u6237\u5F53\u524D\u72B6\u6001\u5E76\u8BF7\u5176\u51B3\u5B9A\u662F\u5426\u91CD\u8BD5\u3002\n- \u5B98\u65B9\u6587\u6863\u5DF2\u8BF4\u660E\u7684\u80FD\u529B\u8FB9\u754C\uFF1ASeedream 5.5 \u751F\u6210\u5355\u56FE\uFF0C\u4E0D\u652F\u6301 `sequential_image_generation` \u7EC4\u56FE\u8F93\u51FA\uFF1B\u4E0D\u8981\u627F\u8BFA\u7EC4\u56FE\u6216\u9010\u50CF\u7D20\u4E00\u81F4\u7684\u56FE\u5C42\u8FD8\u539F\u3002\u56FE\u5C42\u62C6\u5206\u9047\u5230\u4EFB\u610F\u56FE\u5C42\u5931\u8D25\u4F1A\u6574\u5355\u62A5\u9519\u3002\n- \u6D89\u53CA\u771F\u5B9E\u4EBA\u7269\u3001\u54C1\u724C\u3001\u4F5C\u54C1\u3001\u56FE\u5185\u6587\u5B57\u65F6\uFF0C\u53EA\u7528\u7528\u6237\u63D0\u4F9B\u6216\u6709\u6743\u4F7F\u7528\u7684\u7D20\u6750\uFF1B\u4E0D\u7F16\u9020\u4E8B\u5B9E\u4E0E\u51FA\u5904\u3002\n'
      },
      {
        "path": "references/prompt-guide.md",
        "content": '# \u56FE\u50CF\u610F\u56FE\u3001\u63D0\u793A\u8BCD\u4E0E\u9A8C\u6536\n\n\u8FD9\u4EFD\u53C2\u8003\u5E2E\u52A9\u4F60\u628A\u9700\u6C42\u53D8\u6210\u53EF\u6267\u884C\u7684 Seedream 5.5 \u8BF7\u6C42\uFF0C\u4E0D\u89C4\u5B9A\u56FA\u5B9A\u6A21\u677F\u3002\n\n## \u5148\u5224\u65AD\u7528\u6237\u8981\u54EA\u4E00\u79CD\u7ED3\u679C\n\n1. **\u65B0\u753B\u9762\uFF08\u6587\u751F\u56FE\uFF09**\uFF1A\u6CA1\u6709\u53C2\u8003\u56FE\uFF0C\u6216\u53C2\u8003\u56FE\u53EA\u63D0\u4F9B\u6C1B\u56F4\u3001\u914D\u8272\u3001\u6784\u56FE\u3001\u4E3B\u4F53\u5916\u89C2\u3002\u53EA\u4F20 `prompt`\u3002\n2. **\u6709\u4FDD\u7559\u7684\u4FEE\u6539\uFF08\u56FE\u751F\u56FE / \u7F16\u8F91\uFF09**\uFF1A\u7528\u6237\u8BF4\u300C\u628A\u56FE 1 \u7684\u676F\u5B50\u6362\u6210\u84DD\u8272\u300D\u300C\u4FDD\u7559\u4EBA\u7269\uFF0C\u6539\u80CC\u666F\u300D\u3002\u4F20 `image`\uFF0C\u5728 `prompt` \u4E2D\u5199\u6E05\u8F93\u5165\u7F16\u53F7\u5404\u81EA\u63D0\u4F9B\u4EC0\u4E48\uFF0C\u4EE5\u53CA\u5FC5\u987B\u4FDD\u6301\u4E0E\u5FC5\u987B\u6539\u53D8\u7684\u90E8\u5206\u3002\n3. **\u900F\u660E\u7D20\u6750**\uFF1A\u8981\u8D34\u7EB8\u3001\u56FE\u6807\u3001\u62A0\u56FE\u6216\u4FDD\u7559\u900F\u660E\u901A\u9053\u65F6\uFF0C\u7528 `background: "transparent"` \u4E14 `output_format: "png"`\u3002\u5982\u679C\u53EA\u662F\u8981\u4E00\u4E2A\u65B0\u753B\u9762\uFF0C\u4E0D\u8981\u786C\u52A0\u900F\u660E\u3002\n4. **\u56FE\u5C42\u62C6\u5206**\uFF1A\u7528\u6237\u8981\u628A\u8BBE\u8BA1\u7A3F\u53D8\u6210\u53EF\u7F16\u8F91\u7684\u5E95\u56FE\u548C\u5143\u7D20\u65F6\uFF0C\u7528 `layer_decomposition: true`\u3002\u4E0D\u8981\u628A\u5B83\u548C\u666E\u901A\u7F16\u8F91\u6DF7\u4E3A\u4E00\u8C08\u3002\n5. **\u63A5\u7EED\u521B\u4F5C**\uFF1A\u7528\u6237\u8BF4\u300C\u57FA\u4E8E\u521A\u624D\u90A3\u5F20\u300D\u300C\u7EE7\u7EED\u6539\u4E0A\u4E00\u7248\u300D\u65F6\uFF0C\u5148\u786E\u8BA4\u6307\u5411\u54EA\u4E00\u5F20\u56FE\uFF1B\u53EA\u628A\u660E\u786E\u6307\u5411\u7684\u539F\u56FE\u653E\u8FDB `image`\uFF0C\u4E0D\u8981\u628A\u524D\u9762\u6240\u6709\u56FE\u90FD\u4F20\u5165\u3002\n\n\u7F3A\u7D20\u6750\u3001\u4E3B\u4F53\u6216\u6388\u6743\u8303\u56F4\u7B49\u5173\u952E\u4FE1\u606F\u65F6\u624D\u95EE 1\u20132 \u4E2A\u9009\u62E9\u9898\uFF0C\u6700\u591A\u6F84\u6E05 1 \u8F6E\uFF1B\u7528\u6237\u8BF4\u300C\u4F60\u6765\u5B9A\u300D\u300C\u76F4\u63A5\u751F\u6210\u300D\u65F6\u6309\u5408\u7406\u9ED8\u8BA4\u76F4\u63A5\u505A\uFF0C\u5E76\u5728\u4EA4\u4ED8\u65F6\u8BF4\u660E\u9ED8\u8BA4\u503C\u3002\n\n## \u63D0\u793A\u8BCD\u91CC\u6700\u8BE5\u5199\u7684\u516D\u4EF6\u4E8B\n\n- **\u7528\u9014\u4E0E\u89C2\u4F17**\uFF1A\u793E\u5A92\u5C01\u9762\u3001\u4EA7\u54C1\u56FE\u3001\u6587\u7AE0\u63D2\u56FE\u3001\u6D77\u62A5\u3001\u8D34\u7EB8\u2026\u2026\u7528\u9014\u51B3\u5B9A\u4FE1\u606F\u5BC6\u5EA6\u4E0E\u88C1\u5207\u5B89\u5168\u533A\u3002\n- **\u4E3B\u4F53\u4E0E\u52A8\u4F5C**\uFF1A\u8C01 / \u4EC0\u4E48\u3001\u5728\u505A\u4EC0\u4E48\uFF1B\u4F18\u5148\u5177\u4F53\u540D\u8BCD\u548C\u52A8\u8BCD\uFF0C\u4E0D\u7528\u7A7A\u6CDB\u5F62\u5BB9\u8BCD\u5806\u53E0\u3002\n- **\u6784\u56FE\u4E0E\u753B\u5E45**\uFF1A\u4E3B\u4F53\u4F4D\u7F6E\u3001\u89C6\u89D2\u3001\u666F\u522B\u3001\u6A2A\u7AD6\u6BD4\u4F8B\u3001\u7559\u767D\u6216\u6587\u5B57\u4F4D\u3002\u9700\u8981\u7279\u5B9A\u5E73\u53F0\u5C3A\u5BF8\u65F6\u76F4\u63A5\u5199\u7528\u9014\u4E0E\u6BD4\u4F8B\u3002\n- **\u98CE\u683C\u4E0E\u5149\u7EBF**\uFF1A\u6444\u5F71 / \u63D2\u753B / 3D \u7B49\u5A92\u4ECB\u3001\u955C\u5934\u6216\u6750\u8D28\u3001\u5149\u6E90\u65B9\u5411\u3001\u8272\u8C03\u4E0E\u5B8C\u6210\u5EA6\uFF1B\u5F15\u7528\u753B\u5E08\u6216\u54C1\u724C\u98CE\u683C\u65F6\u53EA\u4F7F\u7528\u7528\u6237\u63D0\u4F9B\u7684\u6307\u5411\u3002\n- **\u5FC5\u987B\u51C6\u786E\u7684\u6587\u5B57**\uFF1A\u56FE\u7247\u91CC\u8981\u51FA\u73B0\u6587\u5B57\u65F6\uFF0C\u9010\u5B57\u653E\u8FDB\u5F15\u53F7\u5E76\u8BF4\u660E\u4F4D\u7F6E\u3001\u5C42\u7EA7\u4E0E\u8BED\u8A00\uFF1B\u4E0D\u786E\u5B9A\u7684\u5B57\u4E0D\u8981\u4EA4\u7ED9\u6A21\u578B\u731C\u3002\u4E2D\u6587\u957F\u6587\u3001\u590D\u6742\u6392\u7248\u4E0E\u591A\u884C\u5C0F\u5B57\u5BB9\u6613\u51FA\u9519\uFF0C\u751F\u6210\u540E\u5FC5\u987B\u9010\u5B57\u6838\u5BF9\u3002\n- **\u8FB9\u754C**\uFF1A\u4E0D\u8981\u6DFB\u52A0\u4EC0\u4E48\u3001\u54EA\u4E9B\u5143\u7D20\u5FC5\u987B\u4FDD\u7559\u3001\u54EA\u4E9B\u8EAB\u4EFD\u6216\u54C1\u724C\u4E0D\u80FD\u4F7F\u7528\u3002\n\n\u53EA\u628A\u7528\u6237\u9700\u6C42\u7ED3\u6784\u5316\u3001\u8865\u8DB3\u6267\u884C\u6240\u9700\u7EC6\u8282\uFF1B\u4E0D\u8981\u81EA\u884C\u6DFB\u52A0\u4EBA\u7269\u3001\u54C1\u724C\u3001\u6807\u8BED\u3001\u6570\u5B57\u6216\u60C5\u8282\u3002\u7528\u6237\u7ED9\u7684\u539F\u59CB\u63AA\u8F9E\u3001\u53F0\u8BCD\u4E0E\u5173\u952E\u5356\u70B9\u5C3D\u91CF\u539F\u6837\u4FDD\u7559\u3002\n\n## \u753B\u9762\u9AA8\u67B6\u4E0E\u9605\u8BFB\u987A\u5E8F\n\n1. \u5148\u5B9A\u4E00\u4E2A\u89C6\u89C9\u7126\u70B9\uFF08\u4E3B\u4F53\u6216\u4E3B\u6807\u9898\uFF09\uFF0C\u4E0D\u8981\u8BA9\u6240\u6709\u5143\u7D20\u4E00\u6837\u5927\u3001\u4E00\u6837\u4EAE\u3002\n2. \u5C01\u9762 / \u6D77\u62A5\u6309\u300C\u4E3B\u6807\u9898 \u2192 \u4E3B\u4F53 \u2192 \u652F\u6491\u4FE1\u606F\u300D\u5B89\u6392\u9605\u8BFB\u987A\u5E8F\uFF1B\u56DB\u5468\u7ED9\u88C1\u5207\u4E0E\u754C\u9762\u906E\u6321\u7559\u5B89\u5168\u8FB9\u8DDD\u3002\n3. \u7CFB\u5217\u56FE\u4FDD\u6301\u540C\u4E00\u4E3B\u8272\u3001\u5149\u7EBF\u3001\u6750\u8D28\u4E0E\u6784\u56FE\u8BED\u6CD5\uFF0C\u53D8\u5316\u53EA\u653E\u5728\u6BCF\u5F20\u7684\u6C9F\u901A\u4EFB\u52A1\u4E0A\u3002\n4. \u53C2\u8003\u56FE\u8F83\u591A\u65F6\uFF0C\u9010\u5F20\u8BF4\u660E\u89D2\u8272\uFF1A\u56FE 1 \u662F\u4EA7\u54C1\u3001\u56FE 2 \u662F\u98CE\u683C\u3001\u56FE 3 \u662F\u7248\u5F0F\uFF1B\u7528\u300C\u53EA\u53C2\u8003\u56FE 2 \u7684\u914D\u8272\u300D\u8FD9\u7C7B\u53E5\u5F0F\u9650\u5B9A\u5F71\u54CD\u8303\u56F4\uFF0C\u907F\u514D\u6A21\u578B\u628A\u6240\u6709\u56FE\u7CCA\u5728\u4E00\u8D77\u3002\n\n## \u6309\u9700\u9009\u62E9\u7684\u7F8E\u5B66\u4E0E\u5B8C\u6210\u5EA6\n\n- \u6444\u5F71\uFF1A\u5199\u6E05\u5149\u6E90\u4E0E\u65B9\u5411\u3001\u666F\u6DF1\u3001\u955C\u5934\u8D28\u611F\u3001\u73AF\u5883\u7EBF\u7D22\uFF1B\u4E0D\u8981\u540C\u65F6\u8981\u6C42\u4E92\u76F8\u51B2\u7A81\u7684\u67D4\u5149\u4E0E\u786C\u9634\u5F71\u3002\n- \u6D77\u62A5 / \u6392\u7248\uFF1A\u5148\u786E\u4FDD\u4E3B\u6807\u9898\u53EF\u8BFB\uFF0C\u518D\u8003\u8651\u88C5\u9970\uFF1B\u4FE1\u606F\u5C42\u7EA7\u7528\u5927\u5C0F\u3001\u7559\u767D\u3001\u5BF9\u6BD4\u5EFA\u7ACB\uFF0C\u4E0D\u9760\u5806\u6EE1\u5143\u7D20\u3002\n- \u63D2\u753B / \u6F2B\u753B\uFF1A\u660E\u786E\u7EBF\u6761\u3001\u8272\u5757\u3001\u8D28\u611F\u4E0E\u89D2\u8272\u4E00\u81F4\u6027\uFF1B\u7CFB\u5217\u89D2\u8272\u8981\u590D\u7528\u540C\u4E00\u53C2\u8003\u56FE\u4E0E\u63CF\u8FF0\u3002\n- \u900F\u660E\u7D20\u6750\uFF1A\u63CF\u8FF0\u8F6E\u5ED3\u7B80\u6D01\u3001\u8FB9\u7F18\u5E72\u51C0\u3001\u4E0D\u8981\u6295\u5F71\u5230\u80CC\u666F\u4E0A\uFF1B\u751F\u6210\u540E\u68C0\u67E5 alpha \u901A\u9053\u3002\n- \u4E0D\u8981\u7528\u300C8K\u3001\u5927\u5E08\u7EA7\u3001\u6781\u81F4\u7EC6\u8282\u3001best quality\u300D\u8FD9\u7C7B\u7A7A\u8BCD\u66FF\u4EE3\u771F\u5B9E\u9700\u6C42\uFF1B\u5173\u952E\u5728\u5177\u4F53\u7EA6\u675F\u4E0E\u53D6\u820D\u3002\n\n## \u4EA4\u4ED8\u524D\u68C0\u67E5\n\n- \u6570\u91CF\u4E0E\u6587\u4EF6\u540D\uFF1A\u9700\u8981\u591A\u5F20\u65B9\u5411\u65F6\uFF0C\u4E00\u6B21\u53EA\u751F\u6210\u4E00\u4E2A\u65B9\u5411\u7684\u4EE3\u8868\u56FE\uFF0C\u8FD8\u662F\u7CFB\u5217\u5957\u56FE\uFF1F\u8FD4\u56DE\u7684\u5F20\u6570\u4E0E\u5B9E\u9645\u6587\u4EF6\u90FD\u6838\u5BF9\u3002\n- \u4E3B\u4F53\u3001\u59FF\u6001\u3001\u624B\u90E8\u3001\u6587\u5B57\u3001\u6570\u5B57\u4E0E\u6807\u8BC6\u662F\u5426\u6B63\u786E\uFF1B\u6587\u5B57\u9010\u5B57\u8BFB\u4E00\u904D\u3002\n- \u6784\u56FE\u662F\u5426\u7559\u6709\u5E73\u53F0\u9700\u8981\u7684\u5B89\u5168\u533A\uFF1B\u900F\u660E\u80CC\u666F\u662F\u5426\u771F\u7684\u900F\u660E\uFF1B\u56FE\u5C42\u62C6\u5206\u662F\u5426\u6BCF\u5C42\u9F50\u5168\u4E14\u53EF\u8FD8\u539F\u3002\n- \u662F\u5426\u5F15\u5165\u7528\u6237\u672A\u63D0\u4F9B\u7684\u771F\u5B9E\u4EBA\u7269\u3001\u54C1\u724C\u3001\u5F15\u8BED\u3001\u6570\u636E\u6216\u7248\u6743\u7D20\u6750\u3002\u53D1\u73B0\u9519\u8BEF\u5148\u5177\u4F53\u4FEE\u8BA2\u518D\u91CD\u65B0\u751F\u6210\uFF1B\u4E0D\u8981\u4EE5\u300C\u5DF2\u7ECF\u8C03\u7528 API\u300D\u5F53\u6210\u5DF2\u7ECF\u5B8C\u6210\u8D28\u91CF\u9A8C\u6536\u3002\n'
      }
    ]
  },
  {
    "id": "skill-video-generation",
    "slug": "video-generation",
    "name": "\u89C6\u9891\u751F\u6210",
    "category": "\u751F\u6210",
    "icon": "video",
    "color": "#7C5CFF",
    "description": "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedance 2.5 flash\uFF08doubao-seedance-2-5-flash\uFF09\u751F\u6210\u3001\u7F16\u8F91\u6216\u5EF6\u957F\u89C6\u9891\uFF0C\u652F\u6301\u6587\u751F\u89C6\u9891\u3001\u9996\u5E27 / \u9996\u5C3E\u5E27\u3001\u56FE\u7247\u89C6\u9891\u97F3\u9891\u53C2\u8003\u4E0E\u97F3\u753B\u540C\u6B65\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u89C6\u9891\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_video_generate \u521B\u5EFA\u5E76\u8F6E\u8BE2\u4EFB\u52A1\u3002",
    "files": [
      {
        "path": "SKILL.md",
        "content": '---\nname: video-generation\ndescription: \u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedance 2.5 flash\uFF08doubao-seedance-2-5-flash\uFF09\u751F\u6210\u3001\u7F16\u8F91\u6216\u5EF6\u957F\u89C6\u9891\uFF0C\u652F\u6301\u6587\u751F\u89C6\u9891\u3001\u9996\u5E27 / \u9996\u5C3E\u5E27\u3001\u56FE\u7247\u89C6\u9891\u97F3\u9891\u53C2\u8003\u4E0E\u97F3\u753B\u540C\u6B65\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u89C6\u9891\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_video_generate \u521B\u5EFA\u5E76\u8F6E\u8BE2\u4EFB\u52A1\u3002\n---\n\n# \u89C6\u9891\u751F\u6210\uFF08Seedance 2.5 flash\uFF09\n\n\u672C Skill \u8D1F\u8D23\u628A\u89C6\u9891\u610F\u56FE\u53D8\u6210\u4E00\u6B21\u6B63\u786E\u7684\u5F02\u6B65\u751F\u6210\u4EFB\u52A1\u3002\u8C03\u7528\u5165\u53E3\u662F DSH \u5DE5\u5177 `creator_studio_video_generate`\uFF1B\u5DE5\u5177\u4F7F\u7528 **DSH \u6A21\u578B\u76EE\u5F55\u91CC\u5DF2\u914D\u7F6E\u7684 `doubao-seedance-2-5-flash-*` \u6A21\u578B**\uFF0C\u5E76\u901A\u8FC7 **DSH \u51ED\u636E\u670D\u52A1**\u8BFB\u53D6 Ark API Key\u3002\u4E0D\u8981\u81EA\u5DF1 curl\u3001\u4E0D\u8981\u628A\u6A21\u578B\u5BC6\u94A5\u5199\u8FDB prompt \u6216\u811A\u672C\uFF0C\u4E5F\u4E0D\u8981\u4F20 `model`\u3002\n\n## \u8C03\u7528\u65B9\u5F0F\uFF08\u5F02\u6B65\uFF09\n\n\u89C6\u9891\u751F\u6210\u9700\u8981\u65F6\u95F4\u3002\u5DE5\u5177\u5206\u4E24\u6B65\uFF1A\n\n1. **\u521B\u5EFA**\uFF1A`creator_studio_video_generate`\uFF0C`action: "create"`\uFF0C\u4F20 `request`\uFF08Seedance 2.5 flash \u5B98\u65B9\u8BF7\u6C42\u4F53\u53BB\u6389 `model`\uFF09\u3002\u5DE5\u5177\u7ACB\u5373\u8FD4\u56DE `taskId`\u3001`status`\u3001`outDir`\uFF1B\u8FD9\u65F6\u8FD8\u6CA1\u6709\u89C6\u9891\u3002\n2. **\u7B49\u5F85 / \u67E5\u8BE2**\uFF1A\u7528\u540C\u4E00 `taskId` \u8C03 `action: "wait"`\uFF08\u53EF\u5E26 `waitSeconds`\uFF0C\u9ED8\u8BA4 20\u3001\u6700\u591A 25 \u79D2\uFF09\u6216 `action: "get"`\u3002\u6BCF\u6B21 `wait` \u6700\u591A\u7B49\u4E00\u5C0F\u4F1A\u513F\uFF1B\u72B6\u6001\u4ECD\u662F `queued` / `running` \u5C31\u7EE7\u7EED\u7528\u540C\u4E00 `taskId` \u518D\u8C03\u7528\u3002\u4EFB\u52A1\u6210\u529F\u65F6\u5DE5\u5177\u4F1A\u81EA\u52A8\u4E0B\u8F7D `video.<\u6269\u5C55\u540D>` \u4E0E\u53EF\u9009\u7684 `last-frame.jpg`\uFF0C\u5E76\u5199\u5165 `manifest.json`\u3002\n\n- **\u4E0D\u8981\u4E3A\u540C\u4E00\u4E2A\u521B\u610F\u91CD\u590D\u8C03\u7528 `create`**\uFF1A\u521B\u5EFA\u8D85\u65F6\u6216\u54CD\u5E94\u6CA1\u6709 `taskId` \u65F6\u7ED3\u679C\u672A\u77E5\uFF0C\u5148\u8BA9\u7528\u6237\u67E5\u770B\u65B9\u821F\u63A7\u5236\u53F0\u6216\u7B49\u5F85\u6838\u5BF9\uFF0C\u4E0D\u8981\u76F2\u76EE\u518D\u63D0\u4EA4\u4ED8\u8D39\u4EFB\u52A1\u3002\n- \u672C\u5730\u7B49\u5F85\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\uFF1B\u4E0B\u6B21\u7528\u540C\u4E00\u4E2A `taskId` \u7EE7\u7EED\u67E5\u8BE2\u5373\u53EF\u3002\u4EFB\u52A1\u4E00\u822C\u4FDD\u7559 7 \u5929\uFF0C\u4EA7\u7269 URL 24 \u5C0F\u65F6\u5185\u6709\u6548\uFF1B\u5DE5\u5177\u6210\u529F\u65F6\u4F1A\u7ACB\u5373\u4E0B\u8F7D\u3002\n- \u5F53\u8FD4\u56DE `status: "succeeded"`\u3001\u6709\u672C\u5730\u6587\u4EF6\u4E14\u6587\u4EF6\u975E\u7A7A\uFF0C\u624D\u7B97\u6280\u672F\u4EA4\u4ED8\u6210\u529F\u3002\u7EE7\u7EED\u68C0\u67E5\u65F6\u957F\u3001\u753B\u9762\u3001\u58F0\u97F3\u4E0E\u53F0\u8BCD\uFF1B\u4EC5 `succeeded` \u4E0D\u4EE3\u8868\u5185\u5BB9\u7B26\u5408\u9700\u6C42\u3002\n\n## \u6A21\u578B\u80FD\u529B\u4E0E\u53C2\u6570\n\n\u5F53\u524D DSH \u914D\u7F6E\u7684\u662F **Seedance 2.5 flash**\uFF08\u6BD4 Seedance 2.5 \u66F4\u8F7B\u91CF\uFF09\uFF0C\u8BF7\u52FF\u6309 2.5 \u7684\u6807\u51C6\u7248\u4E0A\u9650\u5199\u8BF7\u6C42\uFF1A\n\n- \u53C2\u8003\u56FE\u7247 **0\u201310 \u5F20**\uFF0C\u53C2\u8003\u89C6\u9891 **0\u20135 \u4E2A**\uFF0C\u53C2\u8003\u97F3\u9891 **0\u20135 \u6BB5**\u3002\n- `resolution`\uFF1A`480p` \u6216 `720p`\uFF08\u9ED8\u8BA4 `720p`\uFF1B**\u4E0D\u652F\u6301 1080p / 4K**\uFF09\u3002\n- \u65F6\u957F\uFF1A`duration` \u4E3A `-1`\uFF08\u7531\u6A21\u578B\u9009\u62E9\uFF09\u6216 `4\u201330` \u79D2\u7684\u6574\u6570\uFF1B\u4E3A\u907F\u514D\u4E0D\u53EF\u63A7\u7684\u65F6\u957F / \u8D39\u7528\uFF0C\u7528\u6237\u672A\u6307\u5B9A\u65F6\u6709\u58F0\u89C6\u9891\u9ED8\u8BA4\u5EFA\u8BAE\u5199 `duration: 5`\u3002**\u7F16\u8F91\u4EFB\u52A1\u5FC5\u987B `-1`**\u3002\n- `ratio`\uFF1A`16:9`\u3001`4:3`\u3001`1:1`\u3001`3:4`\u3001`9:16`\u3001`21:9` \u6216 `adaptive`\u3002\u7AD6\u5C4F\u793E\u5A92\u5E38\u7528 `9:16`\uFF0C\u6A2A\u5C4F\u5E38\u7528 `16:9`\u3002\n- `generate_audio` \u9ED8\u8BA4 `true`\uFF08\u540C\u6B65\u4EBA\u58F0 / \u97F3\u6548 / \u80CC\u666F\u97F3\uFF09\uFF1B`watermark` \u9ED8\u8BA4 `false`\uFF1B`output_format` \u4E3A `mp4`\uFF08\u9ED8\u8BA4\uFF0C\u517C\u5BB9\u6027\u6700\u597D\uFF09\u6216 `mov`\uFF08\u8C03\u8272 / \u7F16\u8F91\u7528\uFF09\uFF1B`return_last_frame` \u9ED8\u8BA4 `false`\u3002\n- \u666E\u901A\u65B0\u5EFA\u89C6\u9891\u63A8\u8350\u9ED8\u8BA4\uFF1A`resolution: "720p"`\u3001`duration: 5`\u3001`generate_audio: true`\u3001`output_format: "mp4"`\uFF0C\u6309\u5E73\u53F0\u9009\u753B\u5E45\u3002\n\n## content \u4E0E\u4EFB\u52A1\u7C7B\u578B\n\n`content` \u662F\u5B98\u65B9\u6570\u7EC4\uFF0C\u6309\u8F93\u5165\u987A\u5E8F\u7ED9\u7D20\u6750\u7F16\u53F7\uFF08`@\u56FE\u72471`\u3001`@\u89C6\u98911`\u3001`@\u97F3\u98911`\uFF09\u3002\u672C\u5730\u56FE\u7247\u3001\u97F3\u9891\u8DEF\u5F84\u53EF\u4EE5\u76F4\u63A5\u5199\u8FDB `image_url.url` / `audio_url.url`\uFF0C\u5DE5\u5177\u4F1A\u8F6C\u6210 Data URI\uFF1B**\u672C\u5730\u89C6\u9891\u4E0D\u80FD\u76F4\u63A5\u4F20**\uFF0C\u8BF7\u7528\u516C\u7F51 URL \u6216\u5DF2\u6388\u6743\u7684 `asset://` \u7D20\u6750\u3002\n\n| \u610F\u56FE | content \u5199\u6CD5 | \u5173\u952E\u7EA6\u675F |\n| --- | --- | --- |\n| \u6587\u751F\u89C6\u9891 | \u4E00\u6761 `{ "type": "text", "text": "..." }` | \u5199\u6E05\u4E3B\u4F53\u3001\u52A8\u4F5C\u3001\u955C\u5934\u3001\u73AF\u5883\u4E0E\u58F0\u97F3\uFF08\u5BF9\u767D\u653E\u5F15\u53F7\u91CC\uFF09 |\n| \u8BA9\u4E00\u5F20\u56FE\u52A8\u8D77\u6765 / \u4ECE\u9996\u5E27\u5F00\u59CB | `text` + `{ "type": "image_url", "image_url": { "url": "..." }, "role": "first_frame" }` | `ratio: "adaptive"` |\n| \u56FE A \u8FC7\u6E21\u5230\u56FE B | \u518D\u52A0 `role: "last_frame"` \u7684\u7B2C\u4E8C\u5F20\u56FE | \u9996\u5E27\u5FC5\u586B\uFF1B\u4E0D\u80FD\u548C `reference_*` \u6DF7\u7528\uFF1B`ratio: "adaptive"` |\n| \u53C2\u8003\u4EBA\u7269 / \u4EA7\u54C1 / \u98CE\u683C / \u52A8\u4F5C / \u58F0\u97F3\uFF0C\u6216\u6539\u5DF2\u6709\u89C6\u9891 | `reference_image` / `reference_video` / `reference_audio`\uFF0C\u5E76\u8BBE `omni_reference_task_type: "reference" \\| "edit" \\| "extend"` | \u53C2\u8003\u7C7B\u53EF\u6307\u5B9A\u753B\u5E45\uFF1B\u4E25\u683C\u9996\u5C3E\u5E27\u6A21\u5F0F\u4E0D\u80FD\u6DF7\u7528\u53C2\u8003\u7D20\u6750 |\n| \u7F16\u8F91\u5DF2\u6709\u89C6\u9891\u753B\u9762\u6216\u58F0\u97F3 | \u81F3\u5C11\u4E00\u4E2A `reference_video`\uFF0C`omni_reference_task_type: "edit"` | `ratio: "adaptive"`\u3001`duration: -1`\uFF1B\u5728\u63D0\u793A\u8BCD\u91CC\u5199\u6E05\u6539\u4EC0\u4E48\u3001\u4FDD\u7559\u4EC0\u4E48 |\n| \u5411\u524D\u6216\u5411\u540E\u5EF6\u957F\u89C6\u9891 | `reference_video`\uFF0C`omni_reference_task_type: "extend"` | `ratio: "adaptive"`\uFF1B\u8BF4\u660E\u65B9\u5411\u3001\u76EE\u6807\u4E0E\u65F6\u957F\u542B\u4E49 |\n\n\u591A\u5F20\u53C2\u8003\u56FE\u65F6\uFF0C\u5728\u63D0\u793A\u8BCD\u4E2D\u8BF4\u660E\u6BCF\u5F20\u56FE\u63D0\u4F9B\u4EC0\u4E48\uFF08`@\u56FE\u72471 \u662F\u4EA7\u54C1\uFF0C@\u56FE\u72472 \u662F\u98CE\u683C`\uFF09\uFF1B\u4E0D\u8981\u628A\u591A\u5F20\u53C2\u8003\u56FE\u8BEF\u5F53\u9996\u5C3E\u5E27\u3002\u5B98\u65B9\u4E0D\u652F\u6301\u76F4\u63A5\u8F93\u5165\u666E\u901A\u771F\u4EBA\u4EBA\u8138\u53C2\u8003\u56FE / \u89C6\u9891\uFF1B\u6D89\u53CA\u65F6\u53EA\u7528\u5B98\u65B9\u5141\u8BB8\u7684\u6388\u6743\u7D20\u6750\u6216\u672C\u8D26\u53F7\u539F\u6709\u751F\u6210\u4EA7\u7269\uFF0C\u4E0D\u8981\u8BD5\u56FE\u89C4\u907F\u3002\n\n## \u8C03\u7528\u793A\u4F8B\n\n\u6587\u751F\u89C6\u9891\uFF08\u7AD6\u5C4F 5 \u79D2\uFF09\uFF1A\n\n```json\n{\n  "action": "create",\n  "request": {\n    "content": [\n      { "type": "text", "text": "\u6E05\u6668\u7684\u53A8\u623F\uFF0C\u4E00\u53EA\u624B\u628A\u521A\u70E4\u597D\u7684\u5410\u53F8\u653E\u5230\u6728\u76D8\u4E0A\uFF0C\u955C\u5934\u7F13\u6162\u63A8\u8FD1\uFF0C\u9633\u5149\u4ECE\u7A97\u8FB9\u7167\u8FDB\u6765\uFF0C\u8F7B\u67D4\u73AF\u5883\u58F0\uFF0C\u65E0\u5BF9\u767D" }\n    ],\n    "resolution": "720p",\n    "ratio": "9:16",\n    "duration": 5,\n    "generate_audio": true,\n    "output_format": "mp4"\n  }\n}\n```\n\n\u9996\u5E27\u751F\u6210\uFF1A\n\n```json\n{\n  "action": "create",\n  "request": {\n    "content": [\n      { "type": "text", "text": "\u8BA9\u753B\u9762\u91CC\u7684\u7EB8\u8239\u6CBF\u6EAA\u6C34\u5411\u524D\u6F02\uFF0C\u955C\u5934\u8DDF\u968F\uFF0C\u6C34\u6D41\u58F0\u6E10\u5F3A" },\n      { "type": "image_url", "image_url": { "url": "/absolute/path/boat.png" }, "role": "first_frame" }\n    ],\n    "resolution": "720p",\n    "ratio": "adaptive",\n    "duration": 5,\n    "generate_audio": true\n  }\n}\n```\n\n\u521B\u5EFA\u540E\uFF0C\u518D\u7528\u8FD4\u56DE\u7684 `taskId` \u8C03\u7528\uFF1A\n\n```json\n{ "action": "wait", "taskId": "<\u521B\u5EFA\u65F6\u8FD4\u56DE\u7684 taskId>", "waitSeconds": 20 }\n```\n\n## \u5199\u63D0\u793A\u8BCD\u4E0E\u9A8C\u6536\n\n- \u63D0\u793A\u8BCD\u662F\u7ED9\u89C6\u9891\u5BFC\u6F14\u7684\u7B80\u62A5\uFF1A**\u8C01 / \u4EC0\u4E48 + \u52A8\u4F5C + \u955C\u5934\u8BED\u8A00 + \u73AF\u5883 / \u5149\u7EBF + \u58F0\u97F3**\u3002\u6709\u5BF9\u767D\u65F6\u9010\u53E5\u653E\u5728\u5F15\u53F7\u4E2D\uFF0C\u4E0D\u8981\u53EA\u5199\u300C\u4EBA\u7269\u5F00\u5FC3\u5730\u804A\u5929\u300D\u3002\n- \u7528\u6237\u7ED9\u4E86\u5177\u4F53\u53F0\u8BCD\u3001\u955C\u5934\u987A\u5E8F\u6216\u98CE\u683C\u65F6\u7167\u7740\u5199\uFF0C\u4E0D\u6DFB\u52A0\u672A\u6697\u793A\u7684\u54C1\u724C\u3001\u4EBA\u7269\u3001\u6570\u636E\u6216\u627F\u8BFA\u3002\u5206\u955C\u590D\u6742\u65F6\u5148\u8BFB [\u89C6\u9891\u63D0\u793A\u8BCD\u6307\u5357](references/prompt-guide.md)\uFF1B\u5B8C\u6574\u5B57\u6BB5\u3001\u5404\u6A21\u5F0F\u7EA6\u675F\u4E0E\u5931\u8D25\u5904\u7406\u89C1 [API \u4E0E\u7EA6\u675F](references/api.md)\u3002\n- \u4EA4\u4ED8\u524D\u68C0\u67E5\u672C\u5730\u6587\u4EF6\uFF1A\u82E5\u73AF\u5883\u6709 `ffprobe`\uFF0C\u67E5\u770B\u65F6\u957F\u3001\u5C3A\u5BF8\u3001\u5E27\u7387\u4E0E\u97F3\u8F68\uFF1B\u65E0\u6CD5\u64AD\u653E\u65F6\u4E0D\u8981\u7528\u7B7E\u540D\u6216\u6587\u4EF6\u5B58\u5728\u5192\u5145\u5185\u5BB9\u5DF2\u7ECF\u53EF\u770B\u3002\u64AD\u653E\u62BD\u67E5\u5F00\u5934 / \u4E2D\u95F4 / \u7ED3\u5C3E\u7684\u753B\u9762\u8FDE\u8D2F\u6027\u3001\u97F3\u753B\u540C\u6B65\u4E0E\u5BF9\u767D\u3002\n- \u4EFB\u52A1\u5931\u8D25\u3001\u6A21\u578B\u5BA1\u6838\u62D2\u7EDD\u6216\u8D85\u65F6\uFF1A\u5982\u5B9E\u544A\u8BC9\u7528\u6237\u72B6\u6001\u4E0E `error.code` / `message`\uFF1B\u4E0D\u8981\u81EA\u52A8\u91CD\u590D\u4ED8\u8D39\u63D0\u4EA4\uFF0C\u5148\u4FEE\u8BA2\u8BF7\u6C42\u6216\u5411\u7528\u6237\u786E\u8BA4\u3002\n\n\u5B98\u65B9\u4F9D\u636E\uFF08\u5DF2\u6838\u5BF9 2026-12-18\uFF09\uFF1A[\u521B\u5EFA\u89C6\u9891\u751F\u6210\u4EFB\u52A1](https://docs.volcengine.com/docs/82379/1520757)\u3001[Doubao-Seedance-2.5 \u7CFB\u5217\u6559\u7A0B](https://docs.volcengine.com/docs/82379/2607688)\u3002\n'
      },
      {
        "path": "references/api.md",
        "content": '# Seedance 2.5 flash \u8BF7\u6C42\u4E0E\u7EA6\u675F\uFF08creator_studio_video_generate\uFF09\n\n\u6838\u5BF9\u65E5\u671F\uFF1A2026-12-18\u3002\u5B98\u65B9\u6587\u6863\uFF1A[\u521B\u5EFA\u89C6\u9891\u751F\u6210\u4EFB\u52A1](https://docs.volcengine.com/docs/82379/1520757)\u3001[Doubao-Seedance-2.5 \u7CFB\u5217\u6559\u7A0B](https://docs.volcengine.com/docs/82379/2607688)\u3002\n\n## \u5BBF\u4E3B\u66FF\u4F60\u5904\u7406\u7684\u90E8\u5206\n\n- **\u6A21\u578B**\uFF1A\u5DE5\u5177\u4ECE DSH \u5DF2\u914D\u7F6E\u7684 Ark \u6A21\u578B\u76EE\u5F55\u4E2D\u9009\u62E9 `doubao-seedance-2-5-flash-*`\uFF08\u5F53\u524D\u4E3A `doubao-seedance-2-5-flash-261115`\uFF09\uFF1B`request` \u4E2D\u4E0D\u5141\u8BB8 `model`\u3002\u5982\u679C DSH \u53EA\u914D\u7F6E\u4E86\u6807\u51C6\u7248 `doubao-seedance-2-5-*` \u800C\u6CA1\u6709 flash\uFF0C\u5DE5\u5177\u4F1A\u63D0\u793A\u6A21\u578B\u4E0D\u53EF\u7528\uFF1B\u4E0D\u8981\u81EA\u884C\u964D\u7EA7\u6210\u522B\u7684\u6A21\u578B\u3002\n- **\u51ED\u636E\u4E0E\u7AEF\u70B9**\uFF1A\u901A\u8FC7 DSH \u51ED\u636E\u670D\u52A1\u53D6 `ARK_API_KEY`\uFF0C\u8C03\u7528 Ark \u7684 `POST /api/v3/contents/generations/tasks` \u4E0E `GET /api/v3/contents/generations/tasks/{id}`\u3002\u667A\u80FD\u4F53\u4E0D\u76F4\u63A5\u8BF7\u6C42\u3001\u4E0D\u63A5\u89E6\u5BC6\u94A5\u3002\n- **\u7D20\u6750**\uFF1A`content[].image_url.url` \u4E0E `content[].audio_url.url` \u53EF\u4E3A\u672C\u5730\u8DEF\u5F84\uFF08\u5DE5\u5177\u8F6C\u6210 Data URI\uFF09\u3001HTTP(S) URL \u6216\u5B98\u65B9\u652F\u6301\u7684 Data URI\uFF1B**\u672C\u5730\u89C6\u9891**\u4E0D\u81EA\u52A8\u7F16\u7801\uFF0C\u5FC5\u987B\u7ED9\u516C\u7F51 URL \u6216\u5B98\u65B9\u652F\u6301\u7684 `asset://`\u3002\u672C\u5730\u56FE\u7247 \u2264 30 MB\u3001\u97F3\u9891 \u2264 15 MB \u7531\u5DE5\u5177\u505A\u57FA\u7840\u68C0\u67E5\uFF0C\u670D\u52A1\u7AEF\u505A\u6700\u7EC8\u6821\u9A8C\u3002\n- **\u4EFB\u52A1\u4FDD\u5B58**\uFF1A\u521B\u5EFA\u6210\u529F\u540E\uFF0C\u539F\u59CB\u8BF7\u6C42\u4E0E\u54CD\u5E94\u4FDD\u5B58\u5728 `<cwd>/outputs/video/<taskId>/task.json`\uFF1B\u6210\u529F\u5E76\u4E0B\u8F7D\u540E\u4FDD\u5B58 `manifest.json`\u3001`video.<ext>`\uFF0C\u6709\u5C3E\u5E27\u65F6\u53E6\u6709 `last-frame.jpg`\u3002`outDir` \u4ECE\u4EFB\u52A1 id \u63A8\u5BFC\uFF0C\u4E0D\u968F\u6BCF\u6B21\u8C03\u7528\u6539\u53D8\u3002\n\n## \u52A8\u4F5C\u4E0E\u975E\u963B\u585E\u7B49\u5F85\n\n| action | \u5FC5\u586B | \u884C\u4E3A |\n| --- | --- | --- |\n| `create` | `request` | \u521B\u5EFA\u4EFB\u52A1\u5E76\u7ACB\u5373\u8FD4\u56DE `taskId`\uFF0C\u4E0D\u7B49\u5F85\u751F\u6210\u3002 |\n| `wait` | `taskId`\u3001\u53EF\u9009 `waitSeconds`\uFF081\u201325\uFF0C\u9ED8\u8BA4 20\uFF09 | \u8F6E\u8BE2\u5230\u6210\u529F / \u7EC8\u6001\u6216\u672C\u5730\u8D85\u65F6\uFF1B\u6210\u529F\u65F6\u81EA\u52A8\u4E0B\u8F7D\u3002\u8D85\u65F6\u53EA\u8FD4\u56DE\u5F53\u524D\u72B6\u6001\uFF0C**\u4E0D\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1**\u3002 |\n| `get` | `taskId` | \u67E5\u8BE2\u4E00\u6B21\uFF1B\u6210\u529F\u4E5F\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u3002 |\n\n\u521B\u5EFA\u54CD\u5E94\u7F3A `id` \u6216\u7F51\u7EDC\u4E2D\u65AD\u65F6\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1A\u4E0D\u8981\u81EA\u52A8\u91CD\u65B0 `create`\u3002\u5148\u7528\u5DF2\u77E5\u4EFB\u52A1 id \u67E5\u8BE2\uFF08\u6216\u8BA9\u7528\u6237\u5728\u65B9\u821F\u63A7\u5236\u53F0\u6838\u5BF9\uFF09\u3002\u5931\u8D25 / \u53D6\u6D88 / \u8FC7\u671F\u4EFB\u52A1\u4F1A\u8FD4\u56DE `status` \u4E0E `error`\u3002\n\n## request \u5B57\u6BB5\uFF08\u5B98\u65B9\u8BF7\u6C42\u4F53\u53BB\u6389 model\uFF09\n\n| \u5B57\u6BB5 | \u7C7B\u578B | \u8BF4\u660E |\n| --- | --- | --- |\n| `content` | object[] | \u5FC5\u586B\u3001\u975E\u7A7A\u3002\u5143\u7D20\u4E3A `text`\uFF08`text` \u975E\u7A7A\uFF09\u3001`image_url`\u3001`video_url`\u3001`audio_url`\uFF1B\u5A92\u4F53\u5143\u7D20\u5FC5\u987B\u6709 `role`\u3002 |\n| `omni_reference_task_type` | string | `auto`\uFF08\u9ED8\u8BA4\uFF09/ `reference` / `edit` / `extend`\u3002 |\n| `resolution` | string | flash \u4EC5\u652F\u6301 `480p`\u3001`720p`\uFF0C\u9ED8\u8BA4 `720p`\u3002 |\n| `ratio` | string | `16:9` / `4:3` / `1:1` / `3:4` / `9:16` / `21:9` / `adaptive`\u3002\u9996\u5C3E\u5E27\u3001edit\u3001extend \u5FC5\u987B `adaptive`\u3002 |\n| `duration` | integer | `-1`\uFF08\u6A21\u578B\u81EA\u52A8\u9009\uFF09\u6216 `4\u201330`\uFF1B\u9ED8\u8BA4 `-1`\u3002edit \u5FC5\u987B `-1`\u3002 |\n| `generate_audio` | boolean | \u9ED8\u8BA4 `true`\uFF1B\u662F\u5426\u751F\u6210\u540C\u6B65\u97F3\u9891\u3002 |\n| `watermark` | boolean | \u9ED8\u8BA4 `false`\uFF1B\u662F\u5426\u6DFB\u52A0 AI \u751F\u6210\u6C34\u5370\u3002 |\n| `output_format` | string | `mp4`\uFF08\u9ED8\u8BA4\uFF09\u6216 `mov`\u3002 |\n| `return_last_frame` | boolean | \u9ED8\u8BA4 `false`\uFF1B\u8FD4\u56DE\u5C3E\u5E27\uFF0C\u4F9B\u4E0B\u4E00\u6BB5\u7EED\u63A5\u3002 |\n| `tools` | array | \u4EC5\u652F\u6301 `[{"type":"web_search"}]`\uFF0C\u4E14\u53EA\u9002\u7528\u4E8E\u7EAF\u6587\u672C\u8F93\u5165\u3002\u5B9E\u9645\u662F\u5426\u641C\u7D22\u770B\u7528\u91CF `usage.tool_usage.web_search`\uFF1B\u4E0D\u4FDD\u8BC1\u6267\u884C\u641C\u7D22\u3002 |\n| `callback_url` | string | \u53EF\u9009 HTTP(S) \u56DE\u8C03\u5730\u5740\uFF1B\u5DE5\u5177\u4E0D\u81EA\u52A8\u90E8\u7F72\u63A5\u6536\u670D\u52A1\u3002 |\n| `execution_expires_after` | integer | 3600\u2013259200 \u79D2\u3002 |\n| `priority` | integer | 0\u20139\u3002 |\n| `safety_identifier` | string | \u4E0D\u8D85\u8FC7 64 \u5B57\u7B26\u7684\u53EF\u6253\u5370 ASCII \u6807\u8BC6\u3002 |\n| `service_tier` | string | \u672C Skill \u53EA\u4F7F\u7528 `default`\u3002 |\n\n## content \u7D20\u6750\u89D2\u8272\n\n- **text**\uFF1A`{ "type": "text", "text": "..." }`\u3002\u6587\u672C\u63D0\u793A\u8BCD\u4E0E\u7D20\u6750\u53EF\u6309\u4EFB\u610F\u987A\u5E8F\u653E\uFF1B\u6700\u591A 1 \u6761\u6587\u672C\uFF1F\u4EE5\u5B98\u65B9\u4E3A\u51C6\uFF08\u901A\u5E38 1 \u6761\uFF09\u3002\n- **image_url**\uFF1A`role` \u4E3A `first_frame`\u3001`last_frame` \u6216 `reference_image`\u3002\u9996\u5C3E\u5E27\u5404\u6700\u591A 1 \u5F20\uFF0C`last_frame` \u5FC5\u987B\u642D\u914D `first_frame`\uFF1B\u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\u4E0D\u80FD\u548C `reference_*` \u6DF7\u7528\u3002\u53C2\u8003\u56FE\u4E0A\u9650\uFF1Aflash \u4E3A **10** \u5F20\u3002\n- **video_url**\uFF1A`role` \u53EA\u80FD\u662F `reference_video`\uFF0C\u6700\u591A **5** \u4E2A\u3002\u4E0D\u80FD\u4F20\u672C\u5730\u6587\u4EF6\uFF0C\u9700\u516C\u7F51 URL / `asset://`\u3002\n- **audio_url**\uFF1A`role` \u53EA\u80FD\u662F `reference_audio`\uFF0C\u6700\u591A **5** \u6BB5\uFF08\u53EF\u4EC5\u4EE5\u97F3\u9891 + \u6587\u5B57\u751F\u6210\uFF09\uFF1B\u672C\u5730\u652F\u6301 wav / mp3\u3002\n- \u4E0D\u7ED9 `role` \u65F6\u5DE5\u5177\u628A `image_url` \u89C6\u4E3A `first_frame`\u3001`video_url` \u89C6\u4E3A `reference_video`\u3001`audio_url` \u89C6\u4E3A `reference_audio`\uFF1B\u5EFA\u8BAE\u603B\u662F\u663E\u5F0F\u5199\u51FA\u3002\n\n## \u6A21\u5F0F\u4E92\u65A5\uFF08\u5B98\u65B9\u786C\u7EA6\u675F\uFF09\n\n- \u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\uFF1A`ratio: "adaptive"`\u3002\u5982\u679C\u7528\u6237\u65E2\u8981\u4E25\u683C\u9996\u5C3E\u5E27\u53C8\u8981\u5176\u4ED6\u53C2\u8003\uFF0C\u5148\u8BF4\u660E\u51B2\u7A81\u5E76\u786E\u8BA4\u4F18\u5148\u76EE\u6807\u3002\n- `edit`\uFF1A\u81F3\u5C11 1 \u4E2A `reference_video`\uFF1B`ratio: "adaptive"`\u3001`duration: -1`\u3002\u5F85\u7F16\u8F91\u89C6\u9891\u65F6\u957F\u5B98\u65B9\u8981\u6C42 4\u201330 \u79D2\uFF0C\u7531\u670D\u52A1\u7AEF\u5224\u5B9A\u3002\n- `extend`\uFF1A\u81F3\u5C11 1 \u4E2A `reference_video`\uFF1B`ratio: "adaptive"`\u3002\n- `reference`\uFF1A\u53EF\u81EA\u7531\u9009\u5BBD\u9AD8\u6BD4 / \u65F6\u957F\u3002\n- `auto`\uFF1A\u7531\u6A21\u578B\u5224\u5B9A\uFF1B\u6DF7\u5408\u610F\u56FE\u5BB9\u6613\u89E6\u53D1 `TaskTypeMismatch`\u3002\u590D\u6742\u573A\u666F\u8BF7\u8BFB `references/prompt-guide.md`\uFF0C\u5FC5\u8981\u65F6\u5148\u5411\u7528\u6237\u786E\u8BA4\u4F18\u5148\u76EE\u6807\u3002\n\n## \u8F93\u51FA\u4E0E\u5931\u8D25\u5904\u7406\n\n- \u6210\u529F\u4EFB\u52A1\u54CD\u5E94\u5305\u542B `id`\u3001`model`\u3001`status`\u3001`content.video_url`\u3001\u53EF\u80FD\u7684 `content.last_frame_url`\u3001`usage` \u7B49\uFF1B\u5DE5\u5177\u4FDD\u5B58\u5B8C\u6574\u4EFB\u52A1 JSON \u5230 `response.json`\uFF08\u542B\u7B7E\u540D URL\uFF09\u4E0E `manifest.json`\u3002URL \u6709\u6548\u671F\u7EA6 24 \u5C0F\u65F6\u3001\u4EFB\u52A1\u7EA6\u4FDD\u7559 7 \u5929\uFF0C\u53CA\u65F6\u4E0B\u8F7D\u3002\n- \u6210\u529F\u4E0D\u7B49\u4E8E\u8D28\u91CF\u901A\u8FC7\uFF1A\u7528\u53EF\u7528\u64AD\u653E\u5668 / `ffprobe` \u68C0\u67E5\u6587\u4EF6\uFF1B\u65E0\u64AD\u653E\u5668\u65F6\u81F3\u5C11\u786E\u8BA4\u975E\u7A7A\u5E76\u5982\u5B9E\u8BF4\u660E\u672A\u505A\u753B\u9762\u68C0\u67E5\u3002\n- API \u9519\u8BEF\u89C1 `error.code` / `message`\uFF1B`InvalidParameter.TaskTypeMismatch` / `TaskTypeConstraint` \u8868\u793A\u6A21\u5F0F\u4E0E\u53C2\u6570\u6216\u63D0\u793A\u8BCD\u4E0D\u4E00\u81F4\uFF0C\u4FEE\u6539\u540E\u786E\u8BA4\uFF1B\u4E0D\u8981\u81EA\u52A8\u5FAA\u73AF\u63D0\u4EA4\u3002\u8BA4\u8BC1 / \u4F59\u989D / \u9650\u6D41 / \u5185\u5BB9\u5BA1\u6838\u7B49\u9519\u8BEF\u4E0D\u80FD\u9760\u91CD\u8BD5\u89E3\u51B3\u3002\n- `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`\uFF1A\u5411\u7528\u6237\u8BF4\u660E\u9700\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E `doubao-seedance-2-5-flash-*` \u548C Ark Key\uFF1B\u4E0D\u8981\u6539\u7528\u5176\u4ED6\u5BC6\u94A5\u540D\u6216\u81EA\u5DF1\u53D1\u8BF7\u6C42\u3002\n- \u4EE5\u4E0A\u57FA\u4E8E\u5F53\u524D DSH \u7684 flash \u6A21\u578B\uFF1B\u4E0D\u8981\u5957\u7528\u6807\u51C6\u7248 2.5 \u7684 1080p / 4K \u6216 30 \u5F20\u53C2\u8003\u56FE\u7B49\u4E0A\u9650\u3002\n'
      },
      {
        "path": "references/prompt-guide.md",
        "content": '# \u89C6\u9891\u610F\u56FE\u3001\u63D0\u793A\u8BCD\u4E0E\u9A8C\u6536\n\n## \u5148\u5B9A\u4EFB\u52A1\u7C7B\u578B\n\n\u5148\u95EE\u300C\u8981\u4E00\u6761\u65B0\u89C6\u9891\u3001\u8BA9\u9759\u6001\u56FE\u52A8\u8D77\u6765\uFF0C\u8FD8\u662F\u6539 / \u5EF6\u957F\u5DF2\u6709\u89C6\u9891\uFF1F\u300D\uFF1A\n\n- **\u4ECE\u65E0\u5230\u6709**\uFF1A\u7ED9 `content: [{ type: "text", ... }]`\uFF0C\u5EFA\u8BAE\u540C\u65F6\u5199\u6E05\u753B\u5E45\u3001\u65F6\u957F\u3001\u6709\u58F0\u4E0E\u5426\uFF1B\u672A\u6307\u5B9A\u65F6\u4E00\u822C 720p\u30015 \u79D2\u3001\u6709\u58F0\u3001mp4\uFF1B\u7AD6\u5C4F `9:16`\uFF0C\u6A2A\u5C4F `16:9`\u3002\n- **\u9996\u5E27**\uFF1A\u56FE + `role: "first_frame"`\uFF0C`ratio: "adaptive"`\uFF1B\u63D0\u793A\u8BCD\u5199\u753B\u9762\u63A5\u4E0B\u6765\u5982\u4F55\u8FD0\u52A8\uFF0C\u800C\u4E0D\u662F\u91CD\u65B0\u63CF\u8FF0\u6574\u5F20\u9759\u6001\u56FE\u3002\n- **\u9996\u5C3E\u5E27**\uFF1A\u9996\u5E27 + \u5C3E\u5E27 + `role`\uFF1B\u5199\u6E05\u4E24\u5E27\u4E4B\u95F4\u600E\u4E48\u8FC7\u6E21\uFF1B\u8FD9\u662F\u4E25\u683C\u8D77\u6B62\u5E27\uFF0C\u4E0D\u80FD\u6DF7\u7528 `reference_*`\u3002\u82E5\u7528\u6237\u8FD8\u8981\u6C42\u5176\u4ED6\u53C2\u8003\u7D20\u6750\uFF0C\u5148\u8BF4\u660E\u53EA\u80FD\u9009\u4E00\u79CD\u8DEF\u5F84\u6216\u786E\u8BA4\u4F18\u5148\u76EE\u6807\u3002\n- **\u53C2\u8003\u521B\u4F5C**\uFF1A`reference_image` / `reference_video` / `reference_audio` + `omni_reference_task_type: "reference"`\u3002\u8BF4\u660E\u6BCF\u4EFD\u7D20\u6750\u63D0\u4F9B\u4EC0\u4E48\uFF0C\u907F\u514D\u628A\u591A\u5F20\u53C2\u8003\u56FE\u8BEF\u5F53\u9996\u5C3E\u5E27\u3002\n- **\u7F16\u8F91**\uFF1A`reference_video` + `omni_reference_task_type: "edit"` + `ratio: "adaptive"` + `duration: -1`\uFF1B\u5728\u63D0\u793A\u8BCD\u91CC\u9010\u9879\u5199\u300C\u8981\u6539\u4EC0\u4E48 / \u5FC5\u987B\u4FDD\u7559\u4EC0\u4E48 / \u54EA\u4E9B\u5185\u5BB9\u4E0D\u51C6\u53D8\u5316\u300D\u3002\n- **\u5EF6\u957F**\uFF1A`reference_video` + `omni_reference_task_type: "extend"` + `ratio: "adaptive"`\uFF1B\u5199\u6E05\u5411\u524D\u8FD8\u662F\u5411\u540E\u3001\u5EF6\u957F\u540E\u53D1\u751F\u4EC0\u4E48\u3001\u65F6\u957F\u542B\u4E49\u3002\u4E0D\u8981\u8BEF\u628A\u7F16\u8F91\u5F53\u5EF6\u957F\u3002\n\n\u7D20\u6750\u6309\u8F93\u5165\u987A\u5E8F\u7F16\u53F7\uFF1A`@\u56FE\u72471`\u3001`@\u56FE\u72472`\u3001`@\u89C6\u98911`\u3001`@\u97F3\u98911`\uFF08\u6216\u7EDF\u4E00\u4F7F\u7528 `@image1`\u3001`@video1`\u3001`@audio1`\uFF09\uFF1B\u4E00\u6B21\u8BF7\u6C42\u5185\u5199\u6CD5\u4FDD\u6301\u4E00\u81F4\u3002\u5BF9\u8BDD\u53EA\u6709\u58F0\u97F3\u65F6\u53EF\u4EE5\u76F4\u63A5\u5199\u53F0\u8BCD / \u58F0\u97F3\u8BBE\u8BA1\uFF1B\u6709\u53C2\u8003\u97F3\u9891\u65F6\u6307\u660E\u5B83\u662F\u97F3\u8272\u3001\u73AF\u5883\u58F0\u8FD8\u662F\u8282\u594F\u53C2\u8003\u3002\n\n## \u4E94\u6BB5\u5F0F\u89C6\u9891\u7B80\u62A5\uFF08\u6309\u9700\uFF0C\u4E0D\u662F\u586B\u7A7A\u6A21\u677F\uFF09\n\n1. **\u4E3B\u4F53\u4E0E\u76EE\u6807**\uFF1A\u8C01 / \u4EC0\u4E48\u3001\u5728\u4EC0\u4E48\u573A\u666F\u3001\u6700\u7EC8\u8981\u770B\u5230\u4EC0\u4E48\u7ED3\u679C\u3002\n2. **\u52A8\u4F5C\u4E0E\u65F6\u95F4\u987A\u5E8F**\uFF1A\u5F00\u5934\u53D1\u751F\u4EC0\u4E48\uFF0C\u63A5\u7740\u600E\u6837\u53D8\u5316\uFF0C\u7ED3\u5C3E\u505C\u5728\u54EA\u91CC\u3002\u9700\u8981\u7CBE\u786E\u65F6\u95F4\u65F6\u7528\u300C0\u20132 \u79D2\u2026\uFF0C2\u20135 \u79D2\u2026\u300D\u3002\n3. **\u955C\u5934**\uFF1A\u666F\u522B\uFF08\u7279\u5199 / \u4E2D\u666F / \u5168\u666F\uFF09\u3001\u673A\u4F4D\u4E0E\u8FD0\u52A8\uFF08\u63A8 / \u62C9 / \u8DDF\u62CD / \u56FA\u5B9A\uFF09\u3001\u7126\u70B9\u4E0E\u8F6C\u573A\u8282\u594F\u3002\u4E0D\u8981\u540C\u65F6\u8981\u6C42\u4E92\u76F8\u51B2\u7A81\u7684\u8FD0\u955C\u3002\n4. **\u73AF\u5883\u4E0E\u5149\u7EBF**\uFF1A\u65F6\u95F4\u3001\u5929\u6C14\u3001\u573A\u6240\u3001\u5149\u6E90\u65B9\u5411\u3001\u8272\u8C03\u3001\u6750\u8D28\uFF1B\u9700\u8981\u4E00\u81F4\u6027\u7684\u89D2\u8272 / \u4EA7\u54C1\u7528\u53C2\u8003\u56FE\u800C\u4E0D\u662F\u53EA\u9760\u5F62\u5BB9\u8BCD\u3002\n5. **\u58F0\u97F3**\uFF1A\u5BF9\u767D\u9010\u53E5\u653E\u8FDB\u5F15\u53F7\uFF0C\u6CE8\u660E\u8BF4\u8BDD\u4EBA\u4E0E\u8BED\u6C14\uFF1B\u5199\u6E05\u73AF\u5883\u58F0\u3001\u52A8\u4F5C\u97F3\u6548\u3001\u97F3\u4E50\u60C5\u7EEA\u4E0E\u4F55\u65F6\u5B89\u9759\u3002\u5BF9\u767D\u8F83\u957F\u65F6\u5148\u786E\u8BA4\u65F6\u957F\u662F\u5426\u8DB3\u591F\uFF08`duration` \u6700\u957F 30 \u79D2\uFF0C\u4E2D\u6587\u8BED\u901F\u6709\u9650\uFF09\u3002\n\n\u7528\u6237\u7ED9\u51FA\u7684\u539F\u59CB\u53F0\u8BCD\u3001\u5177\u4F53\u52A8\u4F5C\u3001\u54C1\u724C / \u4EA7\u54C1\u7EA6\u675F\u5FC5\u987B\u4FDD\u7559\uFF1B\u4E0D\u8981\u6DFB\u52A0\u672A\u6697\u793A\u7684\u4EBA\u7269\u8EAB\u4EFD\u3001\u771F\u5B9E\u54C1\u724C\u3001\u6570\u636E\u6216\u627F\u8BFA\u3002\u793E\u4EA4\u5A92\u4F53\u77ED\u89C6\u9891\u901A\u5E38\u8981\u4E00\u4E2A\u660E\u786E\u7684\u89C6\u89C9\u94A9\u5B50\uFF1B\u6559\u80B2 / \u89E3\u8BF4\u7C7B\u53EF\u5148\u4EA4\u4EE3\u53CD\u5E38\u8BC6\u7ED3\u8BBA\uFF0C\u518D\u5C55\u5F00\u4F8B\u5B50\u3002\n\n## \u591A\u7D20\u6750\u4E0E\u590D\u6742\u610F\u56FE\n\n- \u53C2\u8003\u56FE\u6570\u91CF\u4E0A\u9650\u662F flash \u7684 10 \u5F20\uFF0C\u89C6\u9891 5 \u4E2A\uFF0C\u97F3\u9891 5 \u6BB5\uFF1B\u591A\u7528\u7D20\u6750\u65F6\u5728\u63D0\u793A\u8BCD\u4E2D\u9010\u4E00\u5206\u914D\u804C\u8D23\uFF1A`@\u56FE\u72471 \u662F\u4EA7\u54C1\u5916\u89C2\uFF0C@\u56FE\u72472 \u53EA\u53C2\u8003\u914D\u8272\uFF0C@\u89C6\u98911 \u53EA\u53C2\u8003\u8FD0\u955C`\u3002\n- \u53C2\u8003\u89C6\u9891 / \u97F3\u9891\u65F6\u5148\u786E\u8BA4\u7F16\u8F91\u5BF9\u8C61\u662F\u54EA\u4E00\u4E2A\uFF1B\u4E0D\u8981\u628A\u300C\u57FA\u4E8E\u521A\u624D\u90A3\u4E2A\u300D\u7406\u89E3\u6210\u628A\u4E4B\u524D\u6240\u6709\u7D20\u6750\u90FD\u585E\u8FDB\u53BB\u3002\n- \u540C\u65F6\u8981\u6C42\u53C2\u8003\u3001\u7F16\u8F91\u3001\u5EF6\u957F\u4F46\u65E0\u6CD5\u5206\u6E05\u4F18\u5148\u76EE\u6807\u65F6\uFF0C\u5148\u7528 1\u20132 \u4E2A\u9009\u62E9\u9898\u786E\u8BA4\uFF1B\u4E0D\u8981\u628A\u6DF7\u5408\u610F\u56FE\u4EA4\u7ED9 `auto` \u540E\u53CD\u590D\u731C\u3002\n- \u6709\u8054\u7F51\u641C\u7D22\u9700\u6C42\u65F6\uFF0C\u4EC5\u7EAF\u6587\u672C\u8F93\u5165\u53EF\u52A0 `tools: [{ type: "web_search" }]`\uFF1B\u641C\u7D22\u6B21\u6570\u662F\u5426\u5927\u4E8E 0 \u4EE5\u67E5\u8BE2\u54CD\u5E94\u7684 `usage.tool_usage.web_search` \u4E3A\u51C6\uFF0C\u6CA1\u641C\u7D22\u5C31\u4E0D\u80FD\u58F0\u79F0\u5DF2\u8054\u7F51\u6838\u5B9E\u3002\n- \u76EE\u524D\u6A21\u578B\u4E0D\u652F\u6301\u666E\u901A\u771F\u4EBA\u4EBA\u8138\u53C2\u8003\u56FE / \u89C6\u9891\u4F5C\u4E3A\u8F93\u5165\uFF1B\u6D89\u53CA\u8096\u50CF\u65F6\u4F7F\u7528\u5B98\u65B9\u5141\u8BB8\u7684\u6388\u6743\u7D20\u6750\u6216\u672C\u8D26\u53F7\u8FD1 30 \u5929\u7684\u539F\u59CB\u751F\u6210\u4EA7\u7269\uFF0C\u6216\u6539\u4E3A\u4E0D\u542B\u53EF\u8BC6\u522B\u4EBA\u8138\u7684\u65B9\u6848\u3002\n\n## \u9A8C\u6536\u4E0E\u8FD4\u5DE5\n\n- \u751F\u6210\u540E\u8BFB\u53D6\u5DE5\u5177\u8FD4\u56DE\u7684\u672C\u5730\u6587\u4EF6\u8DEF\u5F84\uFF1B\u6709 `ffprobe` \u65F6\u770B\u771F\u5B9E\u65F6\u957F\u3001\u5C3A\u5BF8\u3001\u5E27\u7387\u3001\u97F3\u8F68\uFF1B\u53EF\u7528\u65F6\u64AD\u653E\u5F00\u5934 / \u4E2D\u95F4 / \u7ED3\u5C3E\u3002\n- \u9010\u9879\u6838\u5BF9\uFF1A\u4E3B\u4F53\u662F\u5426\u4E00\u81F4\u3001\u52A8\u4F5C\u662F\u5426\u6309\u987A\u5E8F\u5B8C\u6210\u3001\u6709\u6CA1\u6709\u591A\u4F59\u624B\u6307 / \u53D8\u5F62 / \u95EA\u70C1\u3001\u955C\u5934\u662F\u5426\u5931\u63A7\u3001\u6587\u5B57\u4E0E\u54C1\u724C\u662F\u5426\u9519\u3001\u5BF9\u767D\u662F\u5426\u6E05\u695A\u5E76\u4E0E\u53E3\u578B / \u753B\u9762\u534F\u8C03\u3001\u97F3\u6548\u4E0E\u97F3\u4E50\u662F\u5426\u5408\u7406\u3002\n- \u82E5\u53EA\u662F\u5C40\u90E8\u95EE\u9898\uFF08\u6BD4\u5982\u5C3E\u5E27\u5BF9\u4E0D\u4E0A\u3001\u67D0\u4E2A\u52A8\u4F5C\u592A\u5FEB\uFF09\uFF0C\u660E\u786E\u5199\u300C\u4FDD\u7559\u54EA\u4E9B\u3001\u6539\u54EA\u4E9B\u3001\u53EA\u91CD\u505A\u54EA\u4E00\u6BB5\u300D\u518D\u751F\u6210\uFF1B\u4E0D\u8981\u628A\u5931\u8D25\u4EFB\u52A1\u539F\u6837\u91CD\u8BD5\u3002\u7F16\u8F91\u7C7B\u5931\u8D25\u65F6\u68C0\u67E5\u5F85\u7F16\u8F91\u89C6\u9891\u662F\u5426\u5728 4\u201330 \u79D2\u3001\u662F\u5426\u4F7F\u7528\u4E86 `ratio: adaptive` \u4E0E `duration: -1`\u3002\n- \u5931\u8D25 / \u5BA1\u6838\u62D2\u7EDD\u8981\u5982\u5B9E\u62A5\u544A `status` \u548C\u9519\u8BEF\u4FE1\u606F\uFF1B\u4E0D\u5F97\u628A `queued` / `running` \u8BF4\u6210\u5DF2\u5B8C\u6210\uFF0C\u4E5F\u4E0D\u5F97\u628A\u7B7E\u540D\u5B57\u8282\u6821\u9A8C\u8BF4\u6210\u753B\u9762\u8D28\u91CF\u5DF2\u7ECF\u901A\u8FC7\u3002\n'
      }
    ]
  },
  {
    "id": "skill-audio-generation",
    "slug": "audio-generation",
    "name": "\u97F3\u9891\u751F\u6210",
    "category": "\u751F\u6210",
    "icon": "audio",
    "color": "#0EA5A4",
    "description": "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed-Audio 1.5\uFF08doubao-seed-audio-1-5\uFF09\u751F\u6210\u5B8C\u6574\u97F3\u9891\u3001\u53C2\u8003\u97F3\u9891 / \u56FE\u7247 / \u89C6\u9891\u751F\u97F3\u9891\u3001\u97F3\u9891\u5206\u8F68\u4E0E\u89C6\u9891\u7FFB\u914D\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u8BED\u97F3\u3001\u5BF9\u767D\u3001\u73AF\u5883\u58F0\u3001\u97F3\u6548\u3001\u914D\u4E50\u6216\u914D\u97F3\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_audio_generate \u540C\u6B65\u8C03\u7528\u3002",
    "files": [
      {
        "path": "SKILL.md",
        "content": '---\nname: audio-generation\ndescription: \u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed-Audio 1.5\uFF08doubao-seed-audio-1-5\uFF09\u751F\u6210\u5B8C\u6574\u97F3\u9891\u3001\u53C2\u8003\u97F3\u9891 / \u56FE\u7247 / \u89C6\u9891\u751F\u97F3\u9891\u3001\u97F3\u9891\u5206\u8F68\u4E0E\u89C6\u9891\u7FFB\u914D\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u751F\u6210\u8BED\u97F3\u3001\u5BF9\u767D\u3001\u73AF\u5883\u58F0\u3001\u97F3\u6548\u3001\u914D\u4E50\u6216\u914D\u97F3\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_audio_generate \u540C\u6B65\u8C03\u7528\u3002\n---\n\n# \u97F3\u9891\u751F\u6210\uFF08Seed-Audio 1.5\uFF09\n\n\u672C Skill \u8D1F\u8D23\u300C\u628A\u58F0\u97F3\u610F\u56FE\u53D8\u6210\u4E00\u6B21\u6B63\u786E\u7684\u97F3\u9891\u751F\u6210\u300D\u3002\u8C03\u7528\u5165\u53E3\u662F DSH \u5DE5\u5177 `creator_studio_audio_generate`\uFF1B\u5DE5\u5177\u4F7F\u7528 **DSH \u6A21\u578B\u76EE\u5F55\u91CC\u5DF2\u914D\u7F6E\u7684 `doubao-seed-audio-1-5-*` \u6A21\u578B**\uFF0C\u5E76\u901A\u8FC7 **DSH \u51ED\u636E\u670D\u52A1**\u8BFB\u53D6 Ark API Key\u3002\u4E0D\u8981\u81EA\u5DF1 curl\u3001\u4E0D\u8981\u5199\u811A\u672C\u8BFB\u5BC6\u94A5\u3001\u4E0D\u8981\u5728 request \u91CC\u4F20 `model`\u3002\n\n## \u4F55\u65F6\u4F7F\u7528\u4E0E\u6A21\u578B\u80FD\u529B\n\n\u5F53\u4F60\u9700\u8981\u751F\u6210\u4E00\u6BB5\u53EF\u63A7\u7684**\u4EBA\u58F0\u5BF9\u767D\u3001\u65C1\u767D\u3001\u73AF\u5883\u58F0\u3001\u97F3\u6548\u3001\u80CC\u666F\u97F3\u4E50**\u6216\u5B83\u4EEC\u7684\u7EC4\u5408\u65F6\u4F7F\u7528\u672C Skill\uFF1B\u97F3\u9891\u751F\u89C6\u9891\u3001\u7EAF\u97F3\u4E50\u5927\u6A21\u578B\u7B49\u4E0D\u662F\u672C Skill \u7684\u8303\u56F4\u3002Seed-Audio 1.5 \u662F\u540C\u6B65\u63A5\u53E3\uFF0C\u4E00\u6B21\u8C03\u7528\u76F4\u63A5\u8FD4\u56DE\u97F3\u9891\uFF08\u548C\u53EF\u9009\u5B57\u5E55 / \u89C6\u9891\uFF09\u3002\u5B83\u652F\u6301\u56DB\u7C7B\u4E92\u65A5\u4EFB\u52A1\uFF1A\n\n| \u610F\u56FE | content \u7EC4\u5408 | \u5173\u952E\u70B9 |\n| --- | --- | --- |\n| \u6587\u751F\u97F3\u9891 | 1 \u6761 `text` | \u7528\u81EA\u7136\u8BED\u8A00\u5199\u58F0\u97F3\uFF1B\u5199\u6E05\u8BF4\u8BDD\u4EBA\u3001\u8BED\u6C14\u3001\u5185\u5BB9\u3001\u73AF\u5883\u58F0\u3001\u97F3\u4E50\u4E0E\u65F6\u95F4\u987A\u5E8F |\n| \u53C2\u8003\u751F\u97F3\u9891 | `text` + 0\u20136 \u6BB5 `audio_url`\uFF08`role: "reference_audio"`\uFF09\uFF0C\u6216 + 1 \u5F20 `image_url`\uFF08`role: "reference_image"`\uFF09\uFF0C\u6216 + 1 \u6BB5 `video_url`\uFF08`role: "reference_video"`\uFF09\uFF0C\u6216\u97F3\u9891 + \u89C6\u9891 | \u56FE\u7247\u4E0D\u80FD\u4E0E\u97F3\u9891 / \u89C6\u9891\u540C\u65F6\u51FA\u73B0\uFF1B`text` \u5FC5\u586B |\n| \u97F3\u9891\u5206\u8F68 | `text` + \u6070\u597D 1 \u6BB5 `audio_url`\uFF08`role: "separate_audio"`\uFF09 | \u7528\u63D0\u793A\u8BCD\u8BF4\u660E\u62C6\u51FA\u54EA\u4E9B\u8F68\u3001\u5408\u5E76\u54EA\u4E9B\u8F68\u3001\u5404\u81EA\u4FDD\u7559\u4EC0\u4E48\uFF1B\u6700\u591A 6 \u6761\u97F3\u8F68 |\n| \u89C6\u9891\u7FFB\u914D | \u6070\u597D 1 \u6BB5 `video_url`\uFF08`role: "dubbing_video"`\uFF09\uFF0C**\u4E0D\u8981 text**\uFF0C\u914D `dubbing_config` | \u81EA\u52A8\u7FFB\u8BD1\u5E76\u914D\u97F3\uFF08`target_language`\uFF09\uFF0C\u6216\u4F20 `custom_subtitle` \u6309\u6307\u5B9A\u5B57\u5E55\u914D\u97F3\uFF1B\u53EF\u9009\u8FD4\u56DE\u5B57\u5E55 / \u89C6\u9891 |\n\n- `audio_url.url` \u53EF\u4E3A HTTP(S) URL\u3001Data URI \u6216\u672C\u5730 wav / mp3 \u8DEF\u5F84\uFF08\u5DE5\u5177\u8F6C\u4E3A Data URI\uFF09\uFF1B\u4E5F\u53EF\u7528\u5E73\u53F0\u9884\u7F6E\u97F3\u8272 `speaker://\u2026` \u6216\u81EA\u6709 `file://\u2026`\uFF08\u9700\u7528\u6237\u5DF2\u77E5\u5E76\u6388\u6743\uFF09\u3002\n- \u5206\u6BB5\u53C2\u8003\uFF1A\u97F3\u9891\u5355\u4E2A 2\u201330 \u79D2\u3001\u6700\u591A 6 \u6BB5\uFF08\u542B\u97F3\u8272 ID\uFF09\u3001\u603B\u65F6\u957F\u4E0D\u8D85\u8FC7 180 \u79D2\uFF1B\u97F3\u9891\u5206\u8F68 2\u2013360 \u79D2\u3002\u672C\u5730\u97F3\u9891 \u2264 15 MB\uFF08\u5206\u8F68 \u2264 90 MB\uFF09\uFF1B\u5927\u6587\u4EF6\u8BF7\u7528 URL\u3002\n- \u53C2\u8003\u89C6\u9891\u53EA\u63A5\u53D7 HTTP(S) URL \u6216 TOS URI\uFF0C\u672C\u5730\u89C6\u9891\u8BF7\u5148\u4E0A\u4F20\uFF1B\u56FE\u7247 / \u97F3\u9891\u672C\u5730\u8DEF\u5F84\u53EF\u76F4\u63A5\u5199\u3002\n\n## request \u5B57\u6BB5\n\n| \u5B57\u6BB5 | \u8BF4\u660E |\n| --- | --- |\n| `content` | \u5FC5\u586B\u7684\u975E\u7A7A\u6570\u7EC4\uFF1B\u5143\u7D20\u4E3A `text`\u3001`audio_url`\u3001`image_url`\u3001`video_url`\uFF0C\u5A92\u4F53\u5143\u7D20\u5E26 `role`\u3002 |\n| `audio_config` | \u53EF\u9009\uFF1A`loudness_rate`\uFF08-50\u2013100\uFF0C\u9ED8\u8BA4 0\uFF09\u3001`pitch_rate`\uFF08-12\u201312\uFF09\u3001`speech_rate`\uFF08-50\u2013100\uFF09\u3001`sample_rate`\uFF08wav/mp3/pcm \u9ED8\u8BA4 44100\uFF0C\u53EF\u9009 8000 / 16000 / 24000 / 32000 / 44100 / 48000\uFF1Bogg_opus \u4EC5 48000\uFF09\u3002\u89C6\u9891\u7FFB\u914D / \u97F3\u9891\u5206\u8F68\u4E0D\u652F\u6301\u524D\u4E09\u9879\u3002 |\n| `dubbing_config` | \u4EC5\u89C6\u9891\u7FFB\u914D\uFF1A`target_language` \u5FC5\u586B\uFF08\u5982 `zh`\u3001`en`\u3001`ja`\u3001`ko` \u7B49 30 \u79CD\uFF09\uFF1B\u53EF\u9009 `custom_subtitle: { format: "srt", url }`\uFF08\u4E0E `glossaries` \u4E92\u65A5\uFF09\u3001`glossaries`\u3001`dialogue_enhancement`\uFF08`off` / `low` / `medium` / `high`\uFF09\u3002\u4E0D\u80FD\u4F20 `text`\u3002 |\n| `include` | \u53EF\u9009\u9644\u52A0\u4EA7\u7269\uFF1A`video_url`\u3001`subtitles.srt`\u3001`subtitles.jsonl`\u3001`subtitles_source.srt`\u3001`subtitles_source.jsonl`\uFF1B\u4E0D\u662F\u6240\u6709\u4EFB\u52A1\u7C7B\u578B\u90FD\u652F\u6301\u3002 |\n| `output_format` | `wav`\uFF08\u9ED8\u8BA4\uFF09\u3001`mp3`\u3001`pcm`\u3001`ogg_opus`\u3002 |\n| `watermark` | \u5E03\u5C14\uFF0C\u9ED8\u8BA4 `false`\u3002 |\n\n`request` \u53EA\u80FD\u5305\u542B\u4EE5\u4E0A\u5B57\u6BB5\uFF0C\u4E0D\u80FD\u5305\u542B `model`\u3002\u9ED8\u8BA4\u503C\u7531\u5B98\u65B9\u63A5\u53E3\u751F\u6548\uFF1B\u4E00\u822C\u53E3\u64AD / \u914D\u97F3\u5EFA\u8BAE\u660E\u786E `output_format: "mp3"` \u4FBF\u4E8E\u5206\u53D1\uFF0C\u9700\u8981\u65E0\u635F\u540E\u671F\u65F6\u7528 `wav`\u3002\n\n## \u8C03\u7528\u793A\u4F8B\n\n\u751F\u6210\u4E00\u6BB5\u53E3\u64AD\u914D\u97F3\uFF1A\n\n```json\n{\n  "request": {\n    "content": [\n      { "type": "text", "text": "\u5973\u58F0\uFF0C\u6E05\u6670\u81EA\u7136\u3001\u8BED\u901F\u7A0D\u6162\u5730\u8BF4\uFF1A\u7ED9 AI \u6D3E\u6D3B\uFF0C\u5148\u5199\u6E05\u4E0D\u505A\u4EC0\u4E48\uFF0C\u518D\u5199\u8981\u505A\u4EC0\u4E48\u3002\u80CC\u666F\u662F\u8F7B\u5FAE\u7684\u4F4E\u9891\u73AF\u5883\u58F0\uFF0C\u4E0D\u52A0\u97F3\u4E50\u3002" }\n    ],\n    "output_format": "mp3"\n  }\n}\n```\n\n\u5E26\u53C2\u8003\u97F3\u8272\u5E76\u8FD4\u56DE\u5B57\u5E55\uFF1A\n\n```json\n{\n  "request": {\n    "content": [\n      { "type": "text", "text": "\u7537\u58F0\uFF0C\u8BED\u6C14\u514B\u5236\u5730\u8BF4\uFF1A\u8FD9\u4EF6\u4E8B\u6700\u91CD\u8981\u7684\uFF0C\u4E0D\u662F\u66F4\u5FEB\u51FA\u7A3F\uFF0C\u800C\u662F\u5C11\u4E00\u6B21\u8FD4\u5DE5\u3002" },\n      { "type": "audio_url", "audio_url": { "url": "/absolute/path/voice-ref.wav" }, "role": "reference_audio" }\n    ],\n    "include": ["subtitles.srt"],\n    "output_format": "mp3"\n  }\n}\n```\n\n\u89C6\u9891\u7FFB\u914D\uFF08\u81EA\u52A8\u7FFB\u8BD1\u6210\u82F1\u6587\u5E76\u52A0\u5B57\u5E55\uFF09\uFF1A\n\n```json\n{\n  "request": {\n    "content": [\n      { "type": "video_url", "video_url": { "url": "https://example.com/input.mp4" }, "role": "dubbing_video" }\n    ],\n    "dubbing_config": { "target_language": "en" },\n    "include": ["subtitles.srt", "video_url"],\n    "output_format": "wav"\n  }\n}\n```\n\n## \u5199\u63D0\u793A\u8BCD\u4E0E\u4EA4\u4ED8\n\n- \u628A\u58F0\u97F3\u5F53\u4F5C\u4E00\u5E55\u6765\u5199\uFF1A\u8C01\u5728\u8BF4\u8BDD\u3001\u58F0\u97F3\u5E74\u9F84 / \u6027\u522B / \u6C14\u8D28\u3001\u60C5\u7EEA\u4E0E\u8BED\u901F\u3001\u9010\u53E5\u53F0\u8BCD\uFF08\u7528\u5F15\u53F7\uFF09\u3001\u73AF\u5883\u58F0\u3001\u52A8\u4F5C\u97F3\u6548\u3001\u97F3\u4E50\u4F55\u65F6\u8FDB\u5165\u4E0E\u9000\u51FA\u3001\u65F6\u95F4\u70B9\u3002\u6709\u660E\u786E\u65F6\u95F4\u8981\u6C42\u65F6\u5199\u65F6\u95F4\u8F74\uFF1B\u4E0D\u8981\u53EA\u5199\u300C\u9AD8\u7EA7\u611F\u300D\u300C\u7535\u5F71\u611F\u300D\u3002\n- \u591A\u8BF4\u8BDD\u4EBA\u65F6\u7ED9\u6BCF\u4E2A\u8BF4\u8BDD\u4EBA\u660E\u786E\u540D\u79F0\u4E0E\u58F0\u97F3\u7279\u5F81\uFF0C\u5E76\u4FDD\u6301\u79F0\u8C13\u4E00\u81F4\u3002\u7528\u6237\u5DF2\u6709\u53F0\u8BCD\u65F6\u539F\u6837\u4FDD\u7559\uFF0C\u4E0D\u64C5\u81EA\u6539\u8BCD\uFF1B\u957F\u53F0\u8BCD\u6CE8\u610F\u65F6\u957F\u4E0E\u5B57\u6570\u7684\u53EF\u884C\u6027\u3002\n- \u8BE6\u7EC6\u5199\u6CD5\u3001\u5206\u8F68\u4E0E\u7FFB\u914D\u7684\u53D6\u820D\u89C1 [\u58F0\u97F3\u63D0\u793A\u8BCD\u6307\u5357](references/prompt-guide.md)\uFF1B\u5B8C\u6574\u5B57\u6BB5\u548C\u65F6\u957F / \u683C\u5F0F\u9650\u5236\u89C1 [API \u4E0E\u7EA6\u675F](references/api.md)\u3002\n- \u6210\u529F\u65F6\u5DE5\u5177\u4FDD\u5B58 `outputs/audio/<\u65F6\u95F4>-<\u968F\u673A>/` \u4E0B\u7684 `audio-01.<ext>`\uFF08\u5206\u8F68\u53EF\u80FD\u591A\u6761\uFF09\u3001\u53EF\u9009 `subtitle-*.srt/jsonl`\u3001`source-subtitle-*`\u3001`video.mp4`\uFF1B\u5E76\u4FDD\u5B58 `manifest.json` \u4E0E `response.json`\u3002\u8FD4\u56DE\u7684 `files` \u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF0C\u4EA4\u4ED8\u65F6\u4F7F\u7528\u5B83\u3002\n- \u751F\u6210\u540E\u5C3D\u91CF\u8BD5\u542C\uFF08\u6709\u64AD\u653E\u80FD\u529B\u65F6\uFF09\u5E76\u6838\u5BF9\uFF1A\u97F3\u91CF\u3001\u8BED\u901F\u4E0E\u60C5\u7EEA\u3001\u8BFB\u97F3\u3001\u662F\u5426\u6F0F\u8BCD / \u91CD\u590D\u3001\u58F0\u9053\u4E0E\u65F6\u957F\u3001\u5B57\u5E55\u4E0E\u97F3\u9891\u662F\u5426\u5BF9\u9F50\u3002\u6CA1\u6709\u8BD5\u542C\u80FD\u529B\u5C31\u5982\u5B9E\u8BF4\u660E\u53EA\u68C0\u67E5\u4E86\u6587\u4EF6\u3002\n- \u5DE5\u5177\u62A5 `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING` \u65F6\u544A\u8BC9\u7528\u6237\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E `doubao-seed-audio-1-5-*` \u4E0E Ark Key\uFF1B\u62A5 `MEDIA_API_ERROR` \u65F6\u8BFB\u9519\u8BEF\u4FE1\u606F\u4FEE\u6B63\u8BF7\u6C42\uFF0C\u4E0D\u7F16\u9020\u6210\u529F\u3002\u5DF2\u7ECF\u63D0\u4EA4\u7684\u8BF7\u6C42\u5982\u679C\u7F51\u7EDC\u4E2D\u65AD\uFF0C\u7ED3\u679C\u672A\u77E5\uFF1B\u4E0D\u8981\u81EA\u52A8\u518D\u6B21\u4ED8\u8D39\u63D0\u4EA4\uFF0C\u5148\u68C0\u67E5 `outDir` \u548C\u4FDD\u5B58\u7684 `response.json`\u3002\n\n\u5B98\u65B9\u4F9D\u636E\uFF08\u5DF2\u6838\u5BF9 2026-12-18\uFF09\uFF1A[\u97F3\u9891\u751F\u6210 API](https://docs.volcengine.com/docs/82379/2862272)\u3001[Seed-Audio-1.5 \u6559\u7A0B](https://docs.volcengine.com/docs/82379/2862262)\u3001[\u63D0\u793A\u8BCD\u6307\u5357](https://docs.volcengine.com/docs/82379/2862263)\u3002\n'
      },
      {
        "path": "references/api.md",
        "content": '# Seed-Audio 1.5 \u8BF7\u6C42\u4E0E\u7EA6\u675F\uFF08creator_studio_audio_generate\uFF09\n\n\u6838\u5BF9\u65E5\u671F\uFF1A2026-12-18\u3002\u5B98\u65B9\u6587\u6863\uFF1A[\u97F3\u9891\u751F\u6210 API](https://docs.volcengine.com/docs/82379/2862272)\u3001[Seed-Audio-1.5 \u6559\u7A0B](https://docs.volcengine.com/docs/82379/2862262)\u3002\n\n## \u5BBF\u4E3B\u66FF\u4F60\u5904\u7406\u7684\u90E8\u5206\n\n- **\u6A21\u578B**\uFF1A\u4ECE DSH \u5DF2\u914D\u7F6E\u7684 Ark \u6A21\u578B\u76EE\u5F55\u9009\u62E9 `doubao-seed-audio-1-5-*`\uFF08\u5F53\u524D\u4E3A `doubao-seed-audio-1-5-261128`\uFF09\uFF1B`request` \u4E0D\u5141\u8BB8 `model`\u3002\n- **\u51ED\u636E\u4E0E\u7AEF\u70B9**\uFF1A\u7ECF DSH \u51ED\u636E\u670D\u52A1\u53D6 `ARK_API_KEY`\uFF0C\u8C03\u7528 `POST https://ark.cn-beijing.volces.com/api/v3/contents/generations`\uFF08\u540C\u6B65\uFF09\u3002\u4E0D\u8981\u81EA\u5DF1\u63A5\u89E6\u5BC6\u94A5\u6216 HTTP\u3002\n- **\u672C\u5730\u7D20\u6750**\uFF1A`content[].audio_url.url` \u7684\u672C\u5730\u7684 wav / mp3 \u4E0E `content[].image_url.url` \u7684\u672C\u5730\u7684\u56FE\u7247\u4F1A\u88AB\u5DE5\u5177\u8BFB\u53D6\u5E76\u8F6C\u4E3A Data URI\uFF1B`video_url` \u4E0D\u652F\u6301\u672C\u5730\u76F4\u4F20\uFF08\u9700 HTTP(S) URL / TOS URI\uFF09\uFF1B`speaker://`\u3001`file://` \u4FDD\u6301\u539F\u6837\u3002\n- **\u4EA7\u51FA**\uFF1A\u5199\u5165\u5F53\u524D\u4F1A\u8BDD `outputs/audio/<\u65F6\u95F4>-<\u968F\u673A>/`\uFF1B\u5DE5\u5177\u4E0B\u8F7D `content.audios[]`\u3001\u53EF\u9009\u5B57\u5E55\u4E0E\u89C6\u9891\uFF0C\u4FDD\u5B58 `response.json` / `manifest.json` \u5E76\u8FD4\u56DE `files`\u3001`outDir`\u3002\n\n## content \u56DB\u7C7B\u4EFB\u52A1\uFF08\u4E92\u65A5\uFF0C\u4E0D\u80FD\u6DF7\u7528\uFF09\n\n1. **\u6587\u751F\u97F3\u9891**\uFF1A\u53EA\u653E 1 \u6761 `{ "type": "text", "text": "..." }`\u3002\n2. **\u591A\u6A21\u6001\u53C2\u8003\u751F\u97F3\u9891**\uFF1A\u5FC5\u987B\u6709 1 \u6761 `text`\uFF1B\u7D20\u6750\u53EF\u4E3A 0\u20136 \u6BB5 `audio_url`\uFF08`role: "reference_audio"`\uFF09\u3001\u6216 1 \u5F20 `image_url`\uFF08`role: "reference_image"`\uFF09\u3001\u6216 1 \u6BB5 `video_url`\uFF08`role: "reference_video"`\uFF09\u3001\u6216\u97F3\u9891 + \u89C6\u9891\u3002**\u56FE\u7247\u4E0D\u80FD\u4E0E\u97F3\u9891\u6216\u89C6\u9891\u540C\u65F6\u4F20\u5165**\u3002\n3. **\u97F3\u9891\u5206\u8F68**\uFF1A\u5FC5\u987B\u6709 1 \u6761 `text` \u4E0E\u6070\u597D 1 \u6BB5 `audio_url`\uFF08`role: "separate_audio"`\uFF09\uFF1B\u4E0D\u53EF\u5E26\u97F3\u8272 ID\u3001\u56FE\u7247\u6216\u89C6\u9891\u3002\u63D0\u793A\u8BCD\u63CF\u8FF0\u5982\u4F55\u62C6\u5206 / \u5408\u5E76\uFF0C\u6700\u591A 6 \u6761\u97F3\u8F68\u3002\n4. **\u89C6\u9891\u7FFB\u914D**\uFF1A`content` \u53EA\u80FD\u6709 1 \u6BB5 `video_url`\uFF08`role: "dubbing_video"`\uFF09\uFF0C**\u4E0D\u80FD\u4F20 text\u3001\u56FE\u7247\u6216\u97F3\u9891**\uFF1B`dubbing_config.target_language` \u5FC5\u586B\uFF1B\u81EA\u52A8\u7FFB\u8BD1\u914D\u97F3\u6216\u6309 `custom_subtitle` \u7684\u5B57\u5E55\u914D\u97F3\u3002\n\n### \u8F93\u5165\u9650\u5236\uFF08\u5B98\u65B9\uFF09\n\n- \u6587\u672C\uFF1A1 \u6761\uFF0C\u6700\u957F 10,000 \u5B57\u7B26\uFF1B\u8D85\u8FC7\u90E8\u5206\u81EA\u52A8\u622A\u65AD\u3002\u6587\u751F / \u53C2\u8003 / \u5206\u8F68\u5FC5\u586B\uFF1B\u89C6\u9891\u7FFB\u914D\u4E0D\u652F\u6301\u3002\n- \u53C2\u8003\u97F3\u9891\uFF1A\u5355\u4E2A 2\u201330 \u79D2\uFF0C\u6700\u591A 6 \u6BB5\uFF08\u542B\u97F3\u8272 ID\uFF09\uFF0C\u603B\u65F6\u957F \u2264180 \u79D2\uFF0C\u5355\u4E2A\u6587\u4EF6 \u226415 MB\uFF1B\u683C\u5F0F wav / mp3\u3002\n- \u97F3\u9891\u5206\u8F68\uFF1A\u5F85\u5206\u8F68 2\u2013360 \u79D2\uFF0C\u5355\u4E2A \u226490 MB\uFF1B\u53EA\u652F\u6301 1 \u6BB5\u3002\n- \u53C2\u8003\u56FE\u7247\uFF1A1 \u5F20\uFF0C\u6BD4\u4F8B `[0.4, 2.5]`\u3001\u5BBD\u9AD8 300\u20136000 px\u3001\u5355\u4E2A \u226410 MB\uFF1B\u652F\u6301 jpeg / png / webp / bmp / tiff / gif / heic / heif\u3002\n- \u53C2\u8003\u89C6\u9891 / \u5F85\u7FFB\u914D\u89C6\u9891\uFF1A1 \u6BB5\uFF0Cmp4 / mov\uFF0C360p\u20131080p\uFF0C4\u2013360 \u79D2\uFF0C\u5BBD\u9AD8\u6BD4 `[0.4, 2.5]`\uFF0C\u603B\u50CF\u7D20 480\xD7360 \u81F3 2206\xD7946\uFF0C\u5E27\u7387 12\u201360\uFF1B\u516C\u7F51 URL \u2264200 MB\uFF08TOS \u22641 GB\uFF09\u3002\n- \u8BF7\u6C42\u4F53\u6574\u4F53\u4E0A\u9650 128 MB\uFF1B\u5927\u7D20\u6750\u4F18\u5148\u7528 URL\uFF0C\u907F\u514D Base64 \u6491\u7206\u8BF7\u6C42\u3002\n\n## \u5176\u4ED6 request \u5B57\u6BB5\n\n- `audio_config`\uFF1A`loudness_rate`\uFF08-50\u2013100\uFF0C\u9ED8\u8BA4 0\uFF09\u3001`pitch_rate`\uFF08-12\u201312\uFF0C\u9ED8\u8BA4 0\uFF09\u3001`speech_rate`\uFF08-50\u2013100\uFF0C\u9ED8\u8BA4 0\uFF09\u3001`sample_rate`\uFF08wav/mp3/pcm \u9ED8\u8BA4 44100\uFF0C\u53EF\u9009 8000 / 16000 / 24000 / 32000 / 44100 / 48000\uFF1Bogg_opus \u53EA\u80FD 48000 \u4E14\u4E3A\u9ED8\u8BA4\uFF09\u3002**\u89C6\u9891\u7FFB\u914D\u4E0E\u97F3\u9891\u5206\u8F68\u4E0D\u652F\u6301\u524D\u4E09\u4E2A rate \u53C2\u6570**\uFF0C\u4F20\u5165\u4F1A\u62A5\u9519\u3002\n- `dubbing_config`\uFF08\u4EC5\u89C6\u9891\u7FFB\u914D\uFF09\uFF1A`target_language` \u5FC5\u586B\uFF0C\u652F\u6301 30 \u79CD\u8BED\u8A00\uFF08zh\u3001en\u3001ja\u3001ko\u3001de\u3001fr\u3001es-ES\u3001es-MX\u3001pt-BR\u3001pt-PT\u3001th\u3001id\u3001vi\u3001ms\u3001fil\u3001it\u3001ru\u3001nl\u3001pl\u3001tr\u3001sv\u3001ar\u3001fi\u3001da\u3001no\u3001cs\u3001hu\u3001el\u3001ro\u3001hi\uFF09\u3002`custom_subtitle: { format: "srt", url }` \u53EF\u4F20\u516C\u7F51 / TOS \u7684 SRT\uFF0C\u6B64\u65F6\u8DF3\u8FC7\u7FFB\u8BD1\uFF0C\u6A21\u578B\u4E0D\u6539\u5199\u5B57\u5E55\u6216\u65F6\u95F4\u8F74\uFF1B\u4E0E `glossaries` \u4E92\u65A5\u3002`glossaries` \u6700\u591A 20 \u4E2A\u8BCD\u5BF9\uFF08\u672F\u8BED\u8BCD source \u2260 target\uFF1B\u70ED\u8BCD source = target\uFF09\u3002`dialogue_enhancement` \u4E3A off / low / medium / high\u3002\n- `include`\uFF1A\u53EF\u9009 `video_url`\u3001`subtitles.srt`\u3001`subtitles.jsonl`\u3001`subtitles_source.srt`\u3001`subtitles_source.jsonl`\u3002\u652F\u6301\u8303\u56F4\uFF1A`video_url` \u4EC5\u53C2\u8003\u89C6\u9891\u751F\u97F3\u9891\u4E0E\u89C6\u9891\u7FFB\u914D\uFF1B`subtitles.*` \u6587\u751F\u3001\u53C2\u8003\u751F\u97F3\u9891\u3001\u89C6\u9891\u7FFB\u914D\u652F\u6301\uFF1B`subtitles_source.*` \u4EC5\u89C6\u9891\u7FFB\u914D\u652F\u6301\u3002\u4F7F\u7528\u5916\u90E8\u5B57\u5E55\u7684\u7FFB\u914D\u4EFB\u52A1\u4E0D\u4F1A\u8FD4\u56DE\u5B57\u5E55\u3002\n- `output_format`\uFF1Awav\uFF08\u9ED8\u8BA4\uFF09/ mp3 / pcm / ogg_opus\u3002`watermark`\uFF1A\u9ED8\u8BA4 false\uFF1Btrue \u4F1A\u5728\u97F3\u9891\u672B\u5C3E\u52A0\u8282\u594F\u6807\u8BC6\u3002\n\n## \u8F93\u51FA\u4E0E\u5931\u8D25\u5904\u7406\n\n- \u540C\u6B65\u54CD\u5E94\u4E3B\u8981\u770B `content.audios[]`\uFF08\u6BCF\u9879 `url`\u3001`description`\u3001`type`: speaker / sfx / bgm / composite\uFF09\u3001`content.subtitles[]`\u3001`content.subtitles_source[]`\u3001`content.video_url`\u3001`output_format`\u3001`usage.duration_ms` / `final_duration_ms`\u3001`id`\u3002\u5DE5\u5177\u4F1A\u4E0B\u8F7D\u5168\u90E8\u5B9E\u9645\u5B58\u5728\u7684\u4EA7\u7269\uFF0C\u4E0D\u80FD\u53EA\u53D6\u7B2C\u4E00\u6761\u97F3\u9891\u3002\n- \u6587\u4EF6\u540D\uFF1A`audio-01.<ext>` \u7B49\u3001`subtitle-01.srt` / `.jsonl`\u3001`source-subtitle-*`\u3001`video.mp4`\u3002\u5B8C\u6574\u54CD\u5E94\u4FDD\u5B58\u5728 `response.json`\uFF0C`manifest.json` \u8BB0\u5F55\u672C\u5730\u6620\u5C04\u3002\n- \u751F\u6210 URL \u7EA6 24 \u5C0F\u65F6\u6709\u6548\u3001\u6700\u591A\u4E0B\u8F7D 100 \u6B21\uFF1B\u5DE5\u5177\u4F1A\u7ACB\u5373\u4E0B\u8F7D\u3002`error.code` / `message` \u8868\u793A\u4E1A\u52A1\u9519\u8BEF\uFF1B\u5E38\u89C1\u9519\u8BEF\u5305\u62EC\u4EFB\u52A1\u4E92\u65A5\u3001\u8F93\u5165\u65F6\u957F / \u5927\u5C0F\u3001\u97F3\u9891\u683C\u5F0F\u6216\u53C2\u6570\u4E0D\u652F\u6301\u3002\n- \u751F\u6210\u5931\u8D25\u65F6\u5148\u8BFB\u9519\u8BEF\u4FE1\u606F\u4FEE\u6539\u8BF7\u6C42\uFF1B\u7F51\u7EDC\u4E2D\u65AD\u4E0D\u8981\u81EA\u52A8\u91CD\u8BD5\u4ED8\u8D39 POST\uFF08\u7ED3\u679C\u53EF\u80FD\u5DF2\u4EA7\u751F\uFF09\u3002`MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`\uFF1A\u63D0\u793A\u7528\u6237\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E `doubao-seed-audio-1-5-*` \u4E0E Ark Key\uFF0C\u4E0D\u6539\u7528\u5176\u4ED6\u5BC6\u94A5\u6216\u81EA\u884C curl\u3002\n'
      },
      {
        "path": "references/prompt-guide.md",
        "content": '# \u58F0\u97F3\u63D0\u793A\u8BCD\u3001\u5206\u8F68\u4E0E\u7FFB\u914D\n\n## \u5148\u5224\u65AD\u662F\u56DB\u79CD\u4EFB\u52A1\u91CC\u7684\u54EA\u4E00\u79CD\n\n- \u7528\u6237\u8981\u5728\u6CA1\u6709\u73B0\u6210\u97F3\u9891\u7684\u60C5\u51B5\u4E0B\u751F\u6210\u4E00\u6BB5\u58F0\u97F3\u5185\u5BB9\uFF08\u53E3\u64AD\u3001\u5BF9\u767D\u3001\u64AD\u5BA2\u7247\u6BB5\u3001\u5E7F\u544A\u3001\u73AF\u5883\u58F0\u3001\u97F3\u6548\u3001\u97F3\u4E50\u7EC4\u5408\uFF09\u2192 **\u6587\u751F\u97F3\u9891**\uFF1A\u53EA\u4F20\u4E00\u6761 `text`\u3002\n- \u7528\u6237\u7ED9\u4E86\u53C2\u8003\u97F3\u9891\uFF08\u97F3\u8272\u3001\u60C5\u7EEA\u3001\u8282\u594F\uFF09\u3001\u53C2\u8003\u56FE\u7247\uFF08\u6C1B\u56F4 / \u89D2\u8272 / \u573A\u666F\uFF09\u6216\u53C2\u8003\u89C6\u9891 \u2192 **\u53C2\u8003\u751F\u97F3\u9891**\uFF1A`text` \u5FC5\u586B\uFF1B\u6CE8\u610F\u56FE\u7247\u4E0D\u80FD\u4E0E\u97F3\u9891 / \u89C6\u9891\u540C\u65F6\u4F20\u5165\uFF0C\u4E14\u5E26\u53C2\u8003\u97F3\u9891\u6700\u591A 6 \u6BB5\u3002\n- \u7528\u6237\u8981\u628A\u4E00\u6BB5\u5DF2\u6709\u97F3\u9891\u62C6\u6210\u4E0D\u540C\u97F3\u8F68 \u2192 **\u97F3\u9891\u5206\u8F68**\uFF1A\u552F\u4E00\u97F3\u9891\u7528 `role: "separate_audio"`\uFF1B\u63D0\u793A\u8BCD\u5199\u6E05\u62C6\u6210\u51E0\u6761\u3001\u6BCF\u6761\u4FDD\u7559\u4EC0\u4E48\u3001\u54EA\u4E9B\u53EF\u4EE5\u5408\u5E76\u3001\u65F6\u95F4\u5982\u4F55\u5BF9\u9F50\uFF1B\u4E0D\u80FD\u6DF7\u5165\u5176\u4ED6\u7D20\u6750\u3002\n- \u7528\u6237\u8981\u628A\u4E00\u6BB5\u89C6\u9891\u7FFB\u914D\u6210\u53E6\u4E00\u79CD\u8BED\u8A00\uFF0C\u6216\u7528\u6307\u5B9A\u5B57\u5E55\u91CD\u65B0\u914D\u97F3 \u2192 **\u89C6\u9891\u7FFB\u914D**\uFF1A\u53EA\u4F20\u4E00\u6761 `role: "dubbing_video"` \u7684\u89C6\u9891 + `dubbing_config`\uFF1B\u4E0D\u8981 text\u3002\u81EA\u52A8\u7FFB\u8BD1\u9700\u8981 `target_language`\uFF1B\u5DF2\u6709\u7CBE\u786E\u5B57\u5E55\u65F6\u4F20 `custom_subtitle`\uFF08SRT \u516C\u7F51 / TOS URL\uFF09\uFF0C\u6A21\u578B\u4E0D\u6539\u5199\u5B57\u5E55\u6587\u672C\u4E0E\u65F6\u95F4\u8F74\u3002\n\n## \u6587\u751F / \u53C2\u8003\u751F\u97F3\u9891\u7684\u63D0\u793A\u8BCD\n\n\u628A\u63D0\u793A\u8BCD\u5F53\u4F5C\u7ED9\u914D\u97F3\u5BFC\u6F14\u548C\u58F0\u97F3\u8BBE\u8BA1\u5E08\u7684\u7B80\u62A5\uFF0C\u800C\u4E0D\u662F\u4E00\u4E32\u5F62\u5BB9\u8BCD\uFF1A\n\n1. **\u8BF4\u8BDD\u4EBA\u4E0E\u8868\u6F14**\uFF1A\u6027\u522B / \u5E74\u9F84\u611F / \u58F0\u7EBF\u3001\u8BED\u8A00\u6216\u53E3\u97F3\u3001\u60C5\u7EEA\u3001\u8BED\u901F\u3001\u505C\u987F\u4E0E\u91CD\u97F3\u3002\u591A\u4E2A\u8BF4\u8BDD\u4EBA\u65F6\u9010\u53E5\u6807\u660E\u300C\u5973\u58F0 A\uFF1A\u2026\u300D\u300C\u7537\u58F0 B\uFF1A\u2026\u300D\u3002\u6709\u53F0\u8BCD\u65F6\u7528\u5F15\u53F7\u539F\u6837\u5199\u51FA\uFF0C\u4E0D\u8981\u7528\u300C\u6709\u4E00\u4E9B\u5BF9\u767D\u300D\u4EE3\u66FF\u3002\n2. **\u5185\u5BB9\u7ED3\u6784**\uFF1A\u5148\u53D1\u751F\u4EC0\u4E48\uFF0C\u518D\u53D1\u751F\u4EC0\u4E48\uFF1B\u53E3\u64AD\u8981\u4EA4\u4EE3\u4E3B\u5F20\u3001\u4F8B\u5B50\u3001\u6536\u675F\uFF1B\u53D9\u4E8B\u97F3\u9891\u53EF\u5728\u65F6\u95F4\u70B9\u4E4B\u95F4\u7559\u505C\u987F\u3002\n3. **\u73AF\u5883\u4E0E\u97F3\u6548**\uFF1A\u573A\u6240\u58F0\u5E95\u3001\u52A8\u4F5C\u97F3\u6548\u3001\u8FDC\u8FD1\u4E0E\u7A7A\u95F4\u611F\uFF1B\u5B83\u4EEC\u4F55\u65F6\u8FDB\u5165 / \u9000\u51FA\u3002\n4. **\u97F3\u4E50**\uFF1A\u8981\u4E0D\u8981\u3001\u4EC0\u4E48\u60C5\u7EEA\u4E0E\u4E50\u5668\u3001\u5728\u591A\u957F\u65F6\u95F4\u70B9\u6DE1\u5165\u6DE1\u51FA\uFF1B\u4E0D\u8981\u5806\u53E0\u300C\u5927\u6C14\u3001\u53F2\u8BD7\u3001\u6E29\u67D4\u300D\u7B49\u4E92\u76F8\u51B2\u7A81\u7684\u98CE\u683C\u3002\u6CA1\u6709\u4EBA\u58F0\u9700\u6C42\u65F6\u660E\u786E\u300C\u65E0\u4EBA\u58F0\u300D\u3002\n5. **\u65F6\u95F4**\uFF1A\u6709\u660E\u786E\u65F6\u957F\u8981\u6C42\u65F6\u5199\u300C0\u20133 \u79D2\u2026\uFF0C3\u201312 \u79D2\u2026\u300D\uFF1B\u5185\u5BB9\u548C\u65F6\u957F\u4E0D\u5339\u914D\u65F6\u505A\u53D6\u820D\uFF0C\u4E0D\u8981\u6C42\u628A 500 \u5B57\u585E\u8FDB 10 \u79D2\u3002\n\n\u7528\u6237\u5DF2\u7ED9\u53F0\u8BCD\u65F6\u4FDD\u7559\u539F\u59CB\u63AA\u8F9E\u3001\u6570\u5B57\u4E0E\u54C1\u724C\u540D\uFF1B\u4E0D\u7F16\u9020\u4E8B\u5B9E\u3001\u6570\u636E\u6216\u6743\u5A01\u5F15\u7528\u3002\u7528\u6237\u672A\u7ED9\u7D20\u6750\u65F6\uFF0C\u4E0D\u8981\u51ED\u7A7A\u52A0\u5165\u5177\u4F53\u771F\u4EBA\u3001\u771F\u5B9E\u54C1\u724C\u6216\u672A\u6388\u6743\u7684\u97F3\u8272\u3002\u82E5\u7528\u6237\u53EA\u8981\u300C\u4E00\u6761\u901A\u7528\u7684 AI \u914D\u97F3\u300D\uFF0C\u53EF\u4EE5\u7ED9\u6E05\u695A\u7684\u60C5\u7EEA\u4E0E\u8BED\u901F\u9ED8\u8BA4\u503C\u5E76\u5728\u4EA4\u4ED8\u65F6\u8BF4\u660E\u3002\n\n## \u97F3\u8F68\u62C6\u5206\u4E0E\u89C6\u9891\u7FFB\u914D\n\n- \u5206\u8F68\u65F6\u5148\u6570\u6E05\u7C7B\u522B\uFF1A\u4EBA\u58F0\u3001\u97F3\u6548\u3001\u80CC\u666F\u97F3\u4E50\uFF0C\u4EE5\u53CA\u662F\u5426\u9700\u8981\u628A\u67D0\u51E0\u7C7B\u5408\u5E76\u4E3A\u4E00\u6761\u590D\u5408\u8F68\u3002\u63D0\u793A\u8BCD\u5199\u6210\u300C\u62C6\u6210 2 \u6761\u8F68\uFF1A1) \u4EBA\u58F0\uFF1B2) \u73AF\u5883\u58F0 + \u97F3\u4E50\u300D\u6BD4\u53EA\u5199\u300C\u5206\u8F68\u300D\u66F4\u53EF\u63A7\u3002\u5DE5\u5177\u6700\u591A\u6536\u5230 6 \u6761\u8F93\u51FA\uFF0C\u5E76\u4EE5 `type=speaker/sfx/bgm/composite` \u6807\u6CE8\u3002\n- \u7FFB\u914D\u81EA\u52A8\u7FFB\u8BD1\u65F6\uFF0C\u6307\u5B9A\u76EE\u6807\u8BED\u8A00\u5373\u53EF\uFF1B\u5982\u679C\u7528\u6237\u8981\u6C42\u672F\u8BED\u56FA\u5B9A\uFF0C\u5199 `glossaries`\uFF08source / target\uFF09\uFF0C\u672F\u8BED\u4E0D\u5F97\u8D85\u8FC7 20 \u4E2A\u3002\n- \u7528\u6237\u5DF2\u6709\u76EE\u6807\u8BED\u8A00\u5B57\u5E55\u65F6\u7528 `custom_subtitle`\uFF08\u5148\u786E\u4FDD SRT \u65F6\u95F4\u8F74\u5408\u6CD5\u3001\u82F1 / \u4E2D\u6587\u4E0E target_language \u4E00\u81F4\uFF09\uFF1B\u4E0D\u8981\u540C\u65F6\u4F20 `glossaries`\u3002\n- \u9700\u8981\u66F4\u6E05\u6670\u4EBA\u58F0\u65F6\u53EF\u8BBE `dialogue_enhancement`\uFF1A`low` \u8F7B\u5EA6\u538B\u4F4E\u80CC\u666F\u3001`medium` \u4EBA\u58F0\u51FA\u73B0\u65F6\u81EA\u52A8\u538B\u4F4E\u3001`high` \u5F3A\u538B\u4F4E\u3002\u539F\u59CB\u6DF7\u97F3\u5DF2\u7ECF\u5F88\u5E72\u51C0\u65F6\u4E0D\u5FC5\u4E71\u8C03\u3002\n- \u8F93\u51FA\u683C\u5F0F\uFF1A\u9700\u8981\u4EA4\u7ED9\u526A\u8F91 / \u65E0\u635F\u540E\u671F\u7528 wav\uFF1B\u9700\u8981\u5206\u53D1\u6216\u4F53\u79EF\u654F\u611F\u7528 mp3\uFF1B`pcm` / `ogg_opus` \u53EA\u5728\u7528\u6237\u660E\u786E\u8981\u6C42\u6216\u4E0B\u6E38\u6D41\u7A0B\u8981\u6C42\u65F6\u4F7F\u7528\u3002\u7FFB\u914D\u89C6\u9891\u53EF\u80FD\u9700\u8981 `include: ["video_url"]` \u4E0E\u5B57\u5E55 `include` \u624D\u4F1A\u8FD4\u56DE\u3002\n\n## \u9A8C\u6536\n\n- \u6709\u64AD\u653E\u5668 / \u97F3\u9891\u5DE5\u5177\u65F6\u8BD5\u542C\u5E76\u6838\u5BF9\uFF1A\u97F3\u8D28\u4E0E\u97F3\u91CF\u3001\u8BED\u901F\u4E0E\u505C\u987F\u3001\u662F\u5426\u6F0F\u8BCD\u6216\u91CD\u590D\u3001\u4EBA\u540D\u4E0E\u82F1\u6587\u7F29\u5199\u8BFB\u97F3\u3001\u591A\u4EBA\u58F0\u97F3\u662F\u5426\u533A\u5206\u3001\u5BF9\u767D\u4E0E\u5B57\u5E55\u662F\u5426\u5BF9\u9F50\u3002\n- \u68C0\u67E5 `manifest.json` \u4E2D\u7684\u6587\u4EF6\u6570\u91CF\u4E0E\u65F6\u957F\uFF08`usage.duration_ms` / `final_duration_ms`\uFF09\uFF1B\u5206\u8F68\u8981\u9010\u8F68\u6838\u5BF9\uFF0C\u800C\u4E0D\u662F\u53EA\u68C0\u67E5\u7B2C\u4E00\u8F68\u3002\n- \u4E0D\u628A\u300C\u63A5\u53E3\u8FD4\u56DE\u97F3\u9891\u300D\u5F53\u6210\u300C\u53F0\u8BCD\u4E0E\u8868\u6F14\u5B8C\u5168\u6B63\u786E\u300D\u3002\u6709\u9519\u8BEF\u65F6\u4FDD\u7559\u6709\u6548\u7684\u58F0\u97F3\u8BBE\u8BA1\uFF0C\u660E\u786E\u4FEE\u6539\u63AA\u8F9E\u6216\u60C5\u7EEA\u540E\u91CD\u65B0\u751F\u6210\uFF0C\u4E0D\u8981\u539F\u6837\u91CD\u590D\u63D0\u4EA4\u3002\n'
      }
    ]
  },
  {
    "id": "skill-3d-generation",
    "slug": "3d-generation",
    "name": "3D \u751F\u6210",
    "category": "\u751F\u6210",
    "icon": "cube",
    "color": "#3B82F6",
    "description": "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed3D 2.0\uFF08doubao-seed3d-2-0\uFF09\u7531\u5355\u5F20\u56FE\u7247\u751F\u6210\u5E26\u7EB9\u7406\u4E0E PBR \u6750\u8D28\u7684 3D \u6A21\u578B\uFF08glb / obj / usd / usdz\uFF09\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u56FE\u7247\u8F6C 3D\u3001\u6A21\u578B\u7D20\u6750\u6216 3D \u5C55\u793A\u8D44\u4EA7\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_3d_generate \u521B\u5EFA\u5E76\u8F6E\u8BE2\u4EFB\u52A1\u3002",
    "files": [
      {
        "path": "SKILL.md",
        "content": '---\nname: 3d-generation\ndescription: \u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed3D 2.0\uFF08doubao-seed3d-2-0\uFF09\u7531\u5355\u5F20\u56FE\u7247\u751F\u6210\u5E26\u7EB9\u7406\u4E0E PBR \u6750\u8D28\u7684 3D \u6A21\u578B\uFF08glb / obj / usd / usdz\uFF09\u3002\u521B\u4F5C\u4E2D\u9700\u8981\u56FE\u7247\u8F6C 3D\u3001\u6A21\u578B\u7D20\u6750\u6216 3D \u5C55\u793A\u8D44\u4EA7\u65F6\u4F7F\u7528\uFF1B\u901A\u8FC7 creator_studio_3d_generate \u521B\u5EFA\u5E76\u8F6E\u8BE2\u4EFB\u52A1\u3002\n---\n\n# 3D \u751F\u6210\uFF08Seed3D 2.0\uFF09\n\n\u672C Skill \u8D1F\u8D23\u628A\u4E00\u5F20\u56FE\u53D8\u6210\u53EF\u4E0B\u8F7D\u7684 3D \u6A21\u578B\u3002\u8C03\u7528\u5165\u53E3\u662F DSH \u5DE5\u5177 `creator_studio_3d_generate`\uFF1B\u5DE5\u5177\u4F7F\u7528 **DSH \u6A21\u578B\u76EE\u5F55\u91CC\u5DF2\u914D\u7F6E\u7684 `doubao-seed3d-2-0-*` \u6A21\u578B**\uFF0C\u5E76\u901A\u8FC7 **DSH \u51ED\u636E\u670D\u52A1**\u8BFB\u53D6 Ark API Key\u3002\u4E0D\u8981\u81EA\u5DF1 curl\u3001\u4E0D\u8981\u628A\u5BC6\u94A5\u5199\u8FDB prompt \u6216\u811A\u672C\uFF0C\u4E5F\u4E0D\u8981\u4F20 `model`\u3002\n\n## \u80FD\u529B\u8FB9\u754C\n\n- Seed3D 2.0 \u5F53\u524D\u662F**\u56FE\u751F 3D**\uFF1A\u5FC5\u987B\u6709\u4E14\u53EA\u6709 **1 \u5F20\u56FE\u7247**\uFF1B\u4E0D\u80FD\u53EA\u51ED\u6587\u5B57\u751F\u6210 3D\u3002\u6587\u672C `content` \u53EA\u7528\u4E8E\u5F31\u6821\u9A8C\u5730\u4F20\u53C2\uFF08\u672C\u5DE5\u5177\u63A8\u8350\u76F4\u63A5\u7528\u9876\u5C42 `file_format` / `subdivision_level`\uFF0C\u66F4\u4E0D\u6613\u5199\u9519\uFF09\u3002\n- \u8F93\u51FA\u662F**\u5E26\u7EB9\u7406\u548C PBR \u6750\u8D28\u7684 3D \u6A21\u578B\u6587\u4EF6**\uFF1B\u6A21\u578B\u4F1A\u628A\u6240\u9009\u683C\u5F0F\u7684\u6A21\u578B\u6253\u5305\u6210 `.zip` \u4F9B\u4E0B\u8F7D\u3002\u9700\u8981 glTF \u7F51\u9875\u9884\u89C8\u53EF\u9009 `glb`\uFF1B\u4F20\u7EDF DCC / \u5EFA\u6A21\u8F6F\u4EF6\u53EF\u7528 `obj`\uFF1BUSD \u7BA1\u7EBF\u7528 `usd` \u6216 `usdz`\u3002\n- \u56FE\u7247\u8981\u6C42\uFF08\u5B98\u65B9\uFF09\uFF1AJPEG / PNG / WebP / BMP / TIFF / GIF\uFF1B\u5BBD\u9AD8\u6BD4 `0.4\u20132.5`\uFF0C\u5BBD\u9AD8\u5404 300\u20136000 px\uFF0C\u5C0F\u4E8E 30 MB\u3002\u672C\u5730\u56FE\u7247\u8DEF\u5F84\u53EF\u76F4\u63A5\u4F20\u5165 `image_url.url`\uFF0C\u5DE5\u5177\u4F1A\u8F6C Data URI\uFF1B\u4E5F\u652F\u6301\u516C\u7F51 URL\u3002\n- 3D \u4EFB\u52A1\u53EA\u4FDD\u5B58\u7EA6 7 \u5929\u3001\u4EA7\u7269 URL \u7EA6 24 \u5C0F\u65F6\u5185\u6709\u6548\uFF1B\u5DE5\u5177\u6210\u529F\u65F6\u4F1A\u7ACB\u523B\u4E0B\u8F7D\u5230\u672C\u5730\u3002\n\n## \u8C03\u7528\u65B9\u5F0F\uFF08\u5F02\u6B65\uFF09\n\n\u4E0E\u89C6\u9891\u76F8\u540C\uFF0C\u5206\u4E24\u6B65\u5E76\u7528\u540C\u4E00 `taskId`\uFF1A\n\n1. **\u521B\u5EFA**\uFF1A`creator_studio_3d_generate`\uFF0C`action: "create"`\uFF0C\u4F20 `request`\uFF08\u4E0D\u542B `model`\uFF09\u3002\u5DE5\u5177\u8FD4\u56DE `taskId`\u3001`outDir` \u4E0E `status`\uFF0C\u6B64\u65F6\u8FD8\u6CA1\u6709 3D \u6587\u4EF6\u3002\n2. **\u7B49\u5F85 / \u67E5\u8BE2**\uFF1A`action: "wait"`\uFF08\u53EF\u9009 `waitSeconds`\uFF0C\u9ED8\u8BA4 20\u3001\u6700\u591A 25 \u79D2\uFF09\u6216 `action: "get"`\uFF0C\u4F20\u540C\u4E00 `taskId`\u3002\u72B6\u6001\u4E3A `queued` / `running` \u5C31\u7EE7\u7EED\u67E5\u8BE2\uFF1B`succeeded` \u65F6\u5DE5\u5177\u81EA\u52A8\u4E0B\u8F7D `model.zip`\uFF0C\u5E76\u4FDD\u5B58 `manifest.json`\u3001`response.json`\u3002\n3. **\u4EA4\u4ED8**\uFF1A\u7528\u53EF\u7528\u5DE5\u5177\uFF08\u5982 `unzip -l` / `unzip`\uFF09\u68C0\u67E5\u538B\u7F29\u5305\u5185\u6587\u4EF6\u4E0E\u683C\u5F0F\uFF1B\u628A `model.zip` \u6216\u89E3\u538B\u540E\u7684\u6A21\u578B\u8DEF\u5F84\u4EA4\u7ED9\u7528\u6237\u3002\u82E5\u7528\u6237\u9700\u8981\u9884\u89C8\uFF0C\u53EF\u5728\u6709\u76F8\u5E94\u80FD\u529B\u65F6\u751F\u6210\u9884\u89C8\uFF1B\u6CA1\u6709\u9A8C\u8BC1\u8FC7\u5C31\u4E0D\u8981\u58F0\u79F0\u6A21\u578B\u53EF\u6253\u5F00\u6216\u62D3\u6251\u5B8C\u7F8E\u3002\n\n**\u4E0D\u8981\u91CD\u590D\u521B\u5EFA\u4ED8\u8D39\u4EFB\u52A1**\uFF1Acreate \u8D85\u65F6 / \u65E0 `taskId` \u65F6\u7ED3\u679C\u672A\u77E5\uFF0C\u5148\u6838\u5BF9\u4EFB\u52A1\u5217\u8868\u6216\u8BF7\u7528\u6237\u67E5\u770B\u63A7\u5236\u53F0\u3002\u7B49\u5F85\u672C\u5730\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002\n\n## request \u5B57\u6BB5\n\n| \u5B57\u6BB5 | \u8BF4\u660E |\n| --- | --- |\n| `content` | \u5FC5\u586B\uFF1A1 \u4E2A `image_url` \u5143\u7D20 +\uFF08\u53EF\u9009\uFF091 \u4E2A `text` \u5143\u7D20\u3002`image_url: { url }` \u53EF\u4E3A\u672C\u5730\u56FE\u7247\u8DEF\u5F84 / HTTP(S) URL / Data URI\u3002 |\n| `file_format` | `glb`\uFF08\u9ED8\u8BA4\uFF09\u3001`obj`\u3001`usd`\u3001`usdz`\u3002 |\n| `subdivision_level` | `high`\uFF081,000,000 \u9762\uFF09\u3001`medium`\uFF08\u9ED8\u8BA4\uFF0C500,000 \u9762\uFF09\u3001`low`\uFF08100,000 \u9762\uFF09\u3002\u6309\u7528\u6237\u540E\u7EED\u7528\u9014\u9009\uFF1A\u8F7B\u91CF\u7F51\u9875\u5C55\u793A\u9009\u4F4E / \u4E2D\uFF0C\u7CBE\u4FEE\u518D\u9AD8\u3002 |\n\n`request` \u53EA\u5141\u8BB8\u4E0A\u8FF0\u5B57\u6BB5\uFF0C\u4E0D\u80FD\u542B `model`\u3002\u5DE5\u5177\u4F1A\u81EA\u52A8\u8F6C\u6362\u672C\u5730\u56FE\u7247\uFF1B\u670D\u52A1\u7AEF\u4ECD\u4F1A\u6838\u5BF9\u56FE\u7247\u6BD4\u4F8B\u3001\u5C3A\u5BF8\u3001\u683C\u5F0F\u4E0E\u5185\u5BB9\u5BA1\u6838\u3002\n\n## \u8C03\u7528\u793A\u4F8B\n\n```json\n{\n  "action": "create",\n  "request": {\n    "content": [\n      { "type": "image_url", "image_url": { "url": "/absolute/path/teapot.png" } }\n    ],\n    "file_format": "glb",\n    "subdivision_level": "medium"\n  }\n}\n```\n\n\u521B\u5EFA\u540E\uFF0C\u7528\u8FD4\u56DE\u7684 `taskId`\uFF1A\n\n```json\n{ "action": "wait", "taskId": "<\u521B\u5EFA\u65F6\u8FD4\u56DE\u7684 taskId>", "waitSeconds": 20 }\n```\n\n## \u9A8C\u6536\u4E0E\u5931\u8D25\u5904\u7406\n\n- \u6210\u529F\u540E\u5DE5\u5177\u8FD4\u56DE `files: [".../outputs/3d/<taskId>/model.zip"]`\u3002\u68C0\u67E5 zip \u975E\u7A7A\u3001\u80FD\u5217\u51FA\u6A21\u578B\u6587\u4EF6\u4E14\u6269\u5C55\u540D\u4E0E `file_format` \u76F8\u7B26\uFF1B\u5982\u73AF\u5883\u6709\u76F8\u5E94\u5DE5\u5177\uFF0C\u6253\u5F00\u68C0\u67E5\u7EB9\u7406 / \u6750\u8D28\u662F\u5426\u968F\u6587\u4EF6\u9644\u5E26\u3002\u53EA\u6210\u529F\u4E0B\u8F7D zip \u4E0D\u7B49\u4E8E 3D \u8D28\u91CF\u5DF2\u7ECF\u7B26\u5408\u9700\u6C42\u3002\n- \u8F93\u5165\u56FE\u7247\u4E3B\u4F53\u5E94\u6E05\u6670\u3001\u8F6E\u5ED3\u5B8C\u6574\u3001\u80CC\u666F\u5C3D\u91CF\u7B80\u6D01\uFF1B\u5982\u679C\u56FE\u91CC\u662F\u591A\u4E2A\u7269\u4F53\u3001\u8FDC\u666F\u6742\u4E71\u6216\u4E3B\u4F53\u88AB\u906E\u6321\uFF0C\u5148\u8BF4\u660E\u53EF\u80FD\u53EA\u91CD\u5EFA\u4E3B\u8981\u4E3B\u4F53\uFF0C\u6216\u8BF7\u7528\u6237\u6362\u56FE\uFF1B\u4E0D\u8981\u627F\u8BFA\u91CD\u5EFA\u50CF\u7D20\u7EA7\u7EC6\u8282\u6216\u4EFB\u610F\u7269\u4F53\u3002\n- \u4EFB\u52A1 `failed` / `cancelled` / `expired` \u65F6\u5982\u5B9E\u62A5\u544A\uFF1B\u68C0\u67E5\u56FE\u7247\u683C\u5F0F\u3001\u6BD4\u4F8B\u3001\u662F\u5426\u53EA\u6709 1 \u5F20\u3001\u662F\u5426\u4F20\u4E86\u4E0D\u652F\u6301\u7684\u5B57\u6BB5\u540E\uFF0C\u518D\u51B3\u5B9A\u662F\u5426\u91CD\u8BD5\uFF1B\u4E0D\u8981\u81EA\u52A8\u5FAA\u73AF\u63D0\u4EA4\u4ED8\u8D39\u4EFB\u52A1\u3002\n- \u5DE5\u5177\u62A5 `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`\uFF1A\u544A\u8BC9\u7528\u6237\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E `doubao-seed3d-2-0-*` \u4E0E Ark Key\uFF0C\u4E0D\u6539\u7528\u5176\u4ED6\u5BC6\u94A5\u3001\u4E0D\u81EA\u884C curl\u3002\n- \u8BE6\u7EC6\u5B57\u6BB5\u4E0E\u5B98\u65B9\u9650\u5236\u89C1 [API \u4E0E\u7EA6\u675F](references/api.md)\u3002\n\n\u5B98\u65B9\u4F9D\u636E\uFF08\u5DF2\u6838\u5BF9 2026-12-18\uFF09\uFF1A[\u521B\u5EFA 3D \u751F\u6210\u4EFB\u52A1 API](https://docs.volcengine.com/docs/82379/1856293)\u3001[\u67E5\u8BE2 3D \u751F\u6210\u4EFB\u52A1 API](https://docs.volcengine.com/docs/82379/1860231)\u3002\n'
      },
      {
        "path": "references/api.md",
        "content": '# Seed3D 2.0 \u8BF7\u6C42\u4E0E\u7EA6\u675F\uFF08creator_studio_3d_generate\uFF09\n\n\u6838\u5BF9\u65E5\u671F\uFF1A2026-12-18\u3002\u5B98\u65B9\u6587\u6863\uFF1A[\u521B\u5EFA 3D \u751F\u6210\u4EFB\u52A1 API](https://docs.volcengine.com/docs/82379/1856293)\u3001[\u67E5\u8BE2 3D \u751F\u6210\u4EFB\u52A1 API](https://docs.volcengine.com/docs/82379/1860231)\u3002\n\n## \u5BBF\u4E3B\u66FF\u4F60\u5904\u7406\u7684\u90E8\u5206\n\n- **\u6A21\u578B**\uFF1A\u4ECE DSH \u5DF2\u914D\u7F6E\u7684 Ark \u6A21\u578B\u76EE\u5F55\u9009\u62E9 `doubao-seed3d-2-0-*`\uFF08\u5F53\u524D\u4E3A `doubao-seed3d-2-0-260328`\uFF09\uFF1B`request` \u4E2D\u4E0D\u80FD\u51FA\u73B0 `model`\u3002\n- **\u51ED\u636E\u4E0E\u7AEF\u70B9**\uFF1A\u7ECF DSH \u51ED\u636E\u670D\u52A1\u53D6 `ARK_API_KEY`\uFF0C\u8C03\u7528 `POST https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks` \u4E0E `GET \u2026/tasks/{id}`\uFF1B\u4E0D\u8981\u81EA\u5DF1\u53D1\u8BF7\u6C42\u6216\u8BFB\u5BC6\u94A5\u3002\n- **\u672C\u5730\u56FE\u7247**\uFF1A`content[].image_url.url` \u7684\u672C\u5730\u8DEF\u5F84\u7531\u5DE5\u5177\u8BFB\u53D6\u5E76\u8F6C\u6210 `data:image/<ext>;base64,...`\uFF1B\u4E5F\u652F\u6301\u516C\u7F51 URL / \u5B98\u65B9 Data URI\u3002\u5355\u5F20\u4E0D\u8D85\u8FC7 30 MB\uFF1B\u5B98\u65B9\u683C\u5F0F / \u5C3A\u5BF8 / \u6BD4\u4F8B\u6821\u9A8C\u7531\u670D\u52A1\u7AEF\u5B8C\u6210\u3002\n- **\u6587\u4EF6**\uFF1A\u8F93\u51FA\u4FDD\u5B58\u5728 `<cwd>/outputs/3d/<taskId>/`\uFF1B\u521B\u5EFA\u540E\u5148\u5B58 `task.json`\uFF0C\u6210\u529F\u65F6\u4E0B\u8F7D `model.zip` \u5E76\u4FDD\u5B58 `manifest.json`\u3001`response.json`\u3002\u8FD4\u56DE\u7684 `files` \u662F\u7EDD\u5BF9\u8DEF\u5F84\u3002\n\n## \u52A8\u4F5C\n\n| action | \u5FC5\u586B | \u884C\u4E3A |\n| --- | --- | --- |\n| `create` | `request` | \u521B\u5EFA\u4EFB\u52A1\uFF0C\u7ACB\u5373\u8FD4\u56DE `taskId` \u4E0E `status`\uFF1B\u4E0D\u7B49\u5F85\u751F\u6210\u3002 |\n| `wait` | `taskId`\u3001\u53EF\u9009 `waitSeconds`\uFF081\u201325\uFF0C\u9ED8\u8BA4 20\uFF09 | \u8F6E\u8BE2\u81F3\u7EC8\u6001\u6216\u672C\u5730\u8D85\u65F6\uFF1B\u6210\u529F\u81EA\u52A8\u4E0B\u8F7D `model.zip`\u3002\u672C\u5730\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002 |\n| `get` | `taskId` | \u67E5\u8BE2\u4E00\u6B21\uFF1B\u6210\u529F\u4E5F\u4F1A\u4E0B\u8F7D\u3002 |\n\n\u4EFB\u52A1 id \u53EA\u4FDD\u7559\u7EA6 7 \u5929\uFF1B`content.file_url` \u7684\u4E0B\u8F7D\u94FE\u63A5\u7EA6 24 \u5C0F\u65F6\u6709\u6548\u3001\u4E4B\u540E\u4F1A\u88AB\u6E05\u7406\uFF0C\u8BF7\u53CA\u65F6\u4E0B\u8F7D\u3002\u521B\u5EFA\u7ED3\u679C\u672A\u77E5\uFF08\u7F51\u7EDC\u4E2D\u65AD / \u65E0 id\uFF09\u65F6\u4E0D\u8981\u76F2\u76EE\u518D\u6B21\u63D0\u4EA4\u3002\n\n## request \u5B57\u6BB5\n\n| \u5B57\u6BB5 | \u7C7B\u578B | \u89C4\u5219 |\n| --- | --- | --- |\n| `content` | object[] | \u5FC5\u586B\u3002**\u6070\u597D 1 \u4E2A `image_url` \u5143\u7D20**\uFF1B\u53EF\u9644\u5E26 1 \u4E2A `text` \u5143\u7D20\u3002\u53EA\u6709\u6587\u5B57\u4E0D\u80FD\u751F\u6210 3D\u3002 |\n| `content[].type=image_url` | object | `image_url: { url }`\uFF1B\u672C\u5730\u8DEF\u5F84\uFF08\u5DE5\u5177\u8F6C Data URI\uFF09\u3001\u516C\u7F51 URL \u6216 Data URI\u3002 |\n| `content[].type=text` | object | \u53EA\u652F\u6301\u5199\u53C2\u6570 `--subdivisionlevel <...> --fileformat <...>`\uFF1B\u672C\u5DE5\u5177\u66F4\u63A8\u8350\u7528\u9876\u5C42\u5B57\u6BB5\uFF0C\u907F\u514D\u5F31\u6821\u9A8C\u9519\u8BEF\u88AB\u9759\u9ED8\u5FFD\u7565\u3002 |\n| `file_format` | string | `glb`\uFF08\u9ED8\u8BA4\uFF09/ `obj` / `usd` / `usdz`\u3002 |\n| `subdivision_level` | string | `high`\uFF081,000,000 \u9762\uFF09/ `medium`\uFF08\u9ED8\u8BA4\uFF0C500,000 \u9762\uFF09/ `low`\uFF08100,000 \u9762\uFF09\u3002 |\n\n**\u4E0D\u8981\u7528** `prompt`\u3001`seed`\u3001`generate_audio`\u3001`resolution` \u7B49\u56FE\u50CF / \u89C6\u9891\u5B57\u6BB5\uFF1B\u8FD9\u4E2A\u6A21\u578B\u4E0D\u662F\u6587\u751F 3D\uFF0C\u4E5F\u4E0D\u63A5\u53D7\u81EA\u7531\u63D0\u793A\u8BCD\u3002`request` \u53EA\u5141\u8BB8 `content`\u3001`file_format`\u3001`subdivision_level`\u3002\n\n## \u8F93\u5165\u56FE\u7247\u5B98\u65B9\u8981\u6C42\n\n- \u683C\u5F0F\uFF1A`jpeg`\u3001`png`\u3001`webp`\u3001`bmp`\u3001`tiff`\u3001`gif`\u3002\n- \u5BBD\u9AD8\u6BD4\uFF08\u5BBD / \u9AD8\uFF09\uFF1A`[0.4, 2.5]`\u3002\n- \u5BBD\u9AD8\u957F\u5EA6\uFF1A`[300, 6000]` px\u3002\n- \u6570\u91CF\uFF1A1 \u5F20\u3002\n- \u5927\u5C0F\uFF1A\u5355\u5F20 < 30 MB\uFF1B\u8BF7\u6C42\u4F53 \u226464 MB\uFF1B\u5927\u56FE\u5C3D\u91CF\u7528 URL\uFF0C\u4E0D\u8981\u585E Base64\u3002\n\n## \u54CD\u5E94\u4E0E\u72B6\u6001\n\n- \u521B\u5EFA\u54CD\u5E94\uFF1A`{ "id": "<taskId>" }`\uFF08`id` \u4FDD\u5B58\u7EA6 7 \u5929\uFF09\u3002\n- \u67E5\u8BE2\u54CD\u5E94\uFF1A`id`\u3001`model`\u3001`status`\u3001`content.file_url`\uFF08\u6210\u529F\u65F6\uFF09\u3001`created_at`\u3001`updated_at`\u3001`error: { code, message }`\u3001`fileformat`\u3001`subdivisionlevel`\u3001`usage.completion_tokens` / `total_tokens`\u3002\n- `status`\uFF1A`queued`\uFF08\u6392\u961F\uFF09\u3001`running`\uFF08\u8FD0\u884C\uFF09\u3001`succeeded`\uFF08\u6210\u529F\uFF09\u3001`failed`\uFF08\u5931\u8D25\uFF09\u3001`cancelled`\uFF08\u53D6\u6D88\uFF09\u3002\u53EA\u6709 `succeeded` \u624D\u7B97\u5B8C\u6210\uFF1B\u5931\u8D25 / \u53D6\u6D88 / \u8FC7\u671F\u72B6\u6001\u628A\u9519\u8BEF\u539F\u6837\u544A\u77E5\u7528\u6237\u3002\n- `content.file_url` \u6307\u5411\u7684\u662F **zip**\uFF1Bzip \u5185\u6A21\u578B\u6587\u4EF6\u683C\u5F0F\u4E0E\u8BF7\u6C42\u7684 `file_format` \u4E00\u81F4\uFF08\u5B98\u65B9\u6587\u6863\u8BF4\u660E\uFF09\u3002\u5DE5\u5177\u4FDD\u5B58\u4E3A `model.zip`\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u89E3\u538B\uFF1B\u7528 `unzip -l` / `unzip` \u6216\u7528\u6237\u73B0\u6709\u5DE5\u5177\u5904\u7406\u3002\n\n## \u5931\u8D25\u4E0E\u8FB9\u754C\n\n- `MEDIA_MODEL_UNAVAILABLE` / `MEDIA_AUTH_MISSING`\uFF1A\u9700\u5728 DSH \u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E `doubao-seed3d-2-0-*` \u4E0E Ark Key\uFF1B\u4E0D\u8981\u6362\u7528\u5176\u4ED6\u6A21\u578B\u6216\u81EA\u884C\u53D1\u8BF7\u6C42\u3002\n- \u5355\u56FE\u3001\u6E05\u6670\u4E3B\u4F53\u3001\u5B8C\u6574\u8F6E\u5ED3\u662F\u8D28\u91CF\u57FA\u7840\u3002\u4E0D\u80FD\u56E0\u4E3A\u8BF7\u6C42\u6210\u529F\u5C31\u627F\u8BFA\u7EC6\u8282\u5B8C\u5168\u8FD8\u539F\u6216\u9002\u5408\u6240\u6709\u4E0B\u6E38\u8F6F\u4EF6\uFF1B\u4EA4\u4ED8\u524D\u68C0\u67E5 zip \u5185\u5BB9\u4E0E\u6587\u4EF6\u683C\u5F0F\uFF0C\u5FC5\u8981\u65F6\u8BF7\u7528\u6237\u9A8C\u8BC1\u5B9E\u9645\u6253\u5F00\u6548\u679C\u3002\n- \u751F\u6210\u5931\u8D25\u6216\u5BA1\u6838\u62D2\u7EDD\u65F6\u5148\u8BFB\u9519\u8BEF\uFF1B\u4E0D\u8981\u7528\u91CD\u590D\u63D0\u4EA4\u78B0\u8FD0\u6C14\u3002\u82E5\u5DF2\u5728 `outDir` \u6536\u5230 `model.zip`\uFF0C\u5148\u4ECE\u672C\u5730\u68C0\u67E5\uFF0C\u4E0D\u8981\u91CD\u65B0\u751F\u6210\u3002\n'
      }
    ]
  }
];

// src/host/generation-skills.ts
var GENERATION_SKILL_REFS = BUILTIN_GENERATION_SKILLS.map((skill) => ({
  slug: skill.slug,
  name: skill.name
}));
var GENERATION_SKILL_IDS = BUILTIN_GENERATION_SKILLS.map((skill) => skill.id);
function builtinGenerationSkills(now) {
  return BUILTIN_GENERATION_SKILLS.map((definition) => {
    const files = definition.files.map((file) => ({ path: file.path, content: file.content }));
    return {
      id: definition.id,
      slug: definition.slug,
      name: definition.name,
      description: definition.description,
      category: definition.category,
      icon: definition.icon,
      color: definition.color,
      draftFiles: files.map((file) => ({ ...file })),
      stableVersion: 1,
      stableHistory: [1],
      versions: [{
        version: 1,
        files: files.map((file) => ({ ...file })),
        note: "\u5185\u7F6E\u751F\u6210 Skill",
        createdAt: now
      }],
      updatedAt: now
    };
  });
}

// src/host/session-prompt.ts
function stableFolderText(skill) {
  const stable = stableSkillFiles(skill);
  if (!stable) return "";
  return renderSkillFolderForPrompt(skill.slug, stable);
}
function roleBlock(role) {
  return [`## \u9886\u57DF Bot\uFF1A${role.name}`, role.description.trim(), role.instructions.trim()].filter(Boolean).join("\n\n");
}
function skillsBlock(skills) {
  if (!skills.length) return "\uFF08\u672C\u6B21\u6CA1\u6709\u7ED1\u5B9A Skill\u3002\uFF09";
  return skills.map((skill) => `### ${skill.name}
${stableFolderText(skill) || "\uFF08\u8FD9\u4E2A Skill \u5F53\u524D\u6CA1\u6709\u6B63\u6587\u3002\uFF09"}`).join("\n\n");
}
function nativeSkillsBlock(skills) {
  if (!skills.length) return "\uFF08\u672C\u6B21\u6CA1\u6709\u7ED1\u5B9A Skill\u3002\uFF09";
  const rows = skills.map((skill) => {
    const description = skill.description.trim();
    const missing = stableSkillFiles(skill) ? "" : "\uFF08\u5F53\u524D\u6CA1\u6709 stable \u6B63\u6587\uFF09";
    return `- \`${skill.slug}\`\uFF08${skill.name}\uFF09${description ? `\uFF1A${description}` : ""}${missing}`;
  });
  return [
    "\u4EE5\u4E0B Skill \u5DF2\u7531\u96D5\u9F99\u9601\u6302\u8F7D\u4E3A\u672C\u6B21\u4F1A\u8BDD\u7684 DSH \u539F\u751F Skill\uFF1A",
    ...rows,
    "",
    "\u5F00\u59CB\u4EFB\u52A1\u524D\uFF0C\u5148\u8C03\u7528 DSH \u7684 `skill` \u5DE5\u5177\u52A0\u8F7D\u672C\u6B21\u7ED1\u5B9A\u7684\u5168\u90E8 Skill\uFF08`name` \u4F20\u4E0A\u9762\u7684 slug\uFF1B\u53EF\u5206\u6B21\u6216\u6279\u91CF\u52A0\u8F7D\uFF09\u3002\u4E0D\u8981\u53EA\u4F9D\u636E\u76EE\u5F55\u6458\u8981\u731C\u6D4B\u6B63\u6587\uFF1B\u52A0\u8F7D\u540E\u6309\u5176\u4E2D\u9002\u7528\u4E8E\u5F53\u524D\u4EFB\u52A1\u7684\u65B9\u6CD5\u6267\u884C\uFF0C\u9700\u8981 references \u65F6\u6309\u5DE5\u5177\u7ED9\u51FA\u7684\u8DEF\u5F84\u7EE7\u7EED\u8BFB\u53D6\u3002\u4E0D\u8981\u628A Skill \u6B63\u6587\u6574\u6BB5\u6284\u8FDB\u4EFB\u52A1\u4E66\u6216\u8F93\u51FA\u3002"
  ].join("\n");
}
function skillSection(skills, options) {
  return options.nativeSkills ? `## \u5DF2\u7ED1\u5B9A\u7684 Skill\uFF08DSH \u539F\u751F\uFF09
${nativeSkillsBlock(skills)}` : `## \u5DF2\u7ED1\u5B9A\u7684 Skill\uFF08stable\uFF09
${skillsBlock(skills)}`;
}
function channelsBlock(channels) {
  return channels.map((channel) => `### ${channel.name}\uFF08${channel.platform} \xB7 ${channel.format}\uFF09
${channel.context.trim()}`).join("\n\n");
}
function attachmentsBlock(attachments) {
  const lines = attachments.map((attachment) => `- ${attachment.kind === "image" ? "\u56FE\u7247" : "\u6587\u4EF6"}\uFF1A${attachment.name}`);
  return [
    `## \u672C\u6B21\u9644\u4EF6\uFF08${attachments.length}\uFF09`,
    "\u7528\u6237\u968F\u672C\u6B21\u521B\u4F5C\u4E0A\u4F20\u4E86\u4EE5\u4E0B\u9644\u4EF6\uFF0C\u5B83\u4EEC\u5DF2\u9644\u5728\u672C\u6761\u6D88\u606F\u4E2D\uFF08\u56FE\u7247\u53EF\u76F4\u63A5\u67E5\u770B\uFF1B\u5176\u4ED6\u6587\u4EF6\u6309\u53EA\u8BFB\u4FDD\u5B58\u8DEF\u5F84\u6309\u9700\u8BFB\u53D6\uFF09\u3002\u8BF7\u5C06\u9644\u4EF6\u4F5C\u4E3A\u4EFB\u52A1\u80CC\u666F\u7684\u4E00\u90E8\u5206\uFF0C\u4E0E\u60F3\u6CD5\u548C\u4EFB\u52A1\u4E66\u4E00\u8D77\u7406\u89E3\uFF1B\u82E5\u9644\u4EF6\u4E0E\u6587\u5B57\u4FE1\u606F\u51B2\u7A81\uFF0C\u660E\u786E\u6307\u51FA\u9700\u8981\u6211\u786E\u8BA4\u7684\u53D6\u820D\u3002",
    ...lines
  ].join("\n");
}
function executionAttachmentsBlock(attachments) {
  const lines = attachments.map((attachment) => `- ${attachment.kind === "image" ? "\u56FE\u7247" : "\u6587\u4EF6"}\uFF1A${attachment.name}`);
  return [
    `## \u672C\u6B21\u9644\u4EF6\uFF08${attachments.length}\uFF09`,
    "\u5DF2\u968F\u672C\u6761\u6D88\u606F\u9644\u4E0A\u4EE5\u4E0B\u9644\u4EF6\uFF0C\u8BF7\u4F5C\u4E3A\u4EFB\u52A1\u4E66\u6267\u884C\u7684\u6750\u6599\uFF1A",
    ...lines
  ].join("\n");
}
function generationSkillsBlock() {
  const names = GENERATION_SKILL_REFS.map((item) => `\`${item.slug}\`\uFF08${item.name}\uFF09`).join("\u3001");
  return [
    "### \u751F\u6210\u7C7B\u57FA\u7840 Skill\uFF08\u59CB\u7EC8\u53EF\u7528\uFF09",
    `- \u672C\u6B21\u59CB\u7EC8\u53EF\u7528\u7684\u751F\u6210 Skill\uFF1A${names}\u3002`,
    "- \u5982\u679C\u4EFB\u52A1\u9700\u8981\u751F\u6210\u56FE\u50CF\u3001\u89C6\u9891\u3001\u97F3\u9891\uFF08\u8BED\u97F3\uFF09\u6216 3D\uFF0C\u53EA\u9700\u5199\u6E05\u7528\u9014\u3001\u6570\u91CF\u3001\u89C4\u683C / \u98CE\u683C\u4E0E\u5728\u6D41\u7A0B\u4E2D\u7684\u4F4D\u7F6E\uFF0C\u5E76\u7528\u4E00\u53E5\u300C\u4F7F\u7528 `image-generation` Skill\u300D\u8FD9\u6837\u7684\u65B9\u5F0F\u70B9\u540D\u5BF9\u5E94 Skill\u3002\u4E0D\u8981\u5728\u4EFB\u52A1\u4E66\u91CC\u5C55\u5F00\u6A21\u578B ID\u3001API \u5B57\u6BB5\u3001\u8C03\u7528\u6B65\u9AA4\u6216\u957F\u63D0\u793A\u8BCD\u6A21\u677F\u2014\u2014\u6267\u884C\u8005\u4F1A\u81EA\u884C\u5B8C\u6574\u9605\u8BFB\u8BE5 Skill \u518D\u8C03\u7528\u3002",
    "- \u4E0D\u9700\u8981\u751F\u6210\u65F6\uFF0C\u4E0D\u8981\u4E3A\u4E86\u51D1\u5185\u5BB9\u5F3A\u884C\u5B89\u6392\u751F\u6210\u3002"
  ].join("\n");
}
var EXECUTION_WORKSTYLE = [
  "## \u5DE5\u4F5C\u65B9\u5F0F",
  "- \u8FD9\u662F\u540C\u4E00\u6761\u4F1A\u8BDD\u91CC\u7684\u5B8C\u6574\u521B\u4F5C\u4EFB\u52A1\u3002\u8BF7\u5728\u672C\u6B21\u4F1A\u8BDD\u5185\u7AEF\u5230\u7AEF\u5B8C\u6210\uFF1A\u7406\u89E3\u4EFB\u52A1\u4E66 \u2192 \u67E5\u8BC1\u6216\u68B3\u7406\u6750\u6599 \u2192 \u5F62\u6210\u5224\u65AD \u2192 \u8D77\u8349 \u2192 \u6309\u6BCF\u4E2A\u6240\u9009\u6E20\u9053\u4EA7\u51FA\u7A3F\u4EF6 \u2192 \u81EA\u5BA1\u4E0E\u4FEE\u8BA2 \u2192 \u4EA4\u4ED8\u5E76\u7B49\u5F85\u6211\u786E\u8BA4\u3002\u4E0D\u8981\u8981\u6C42\u5207\u6362\u5230\u5176\u4ED6 Bot \u6216\u6D41\u7A0B\uFF0C\u4E5F\u4E0D\u8981\u53EA\u7ED9\u63D0\u7EB2\u6216\u8BA1\u5212\u3002",
  "- \u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u662F\u672C\u6B21\u6267\u884C\u7684\u4F9D\u636E\u3002\u5982\u679C\u53D1\u73B0\u5173\u952E\u4E8B\u5B9E\u7F3A\u5931\u3001\u5047\u8BBE\u4E0D\u6210\u7ACB\u6216\u4EFB\u52A1\u4E66\u6709\u51B2\u7A81\uFF0C\u8BF7\u660E\u786E\u6307\u51FA\u5E76\u7ED9\u51FA\u5904\u7406\u5EFA\u8BAE\uFF0C\u4E0D\u8981\u9ED8\u9ED8\u6539\u53D8\u65B9\u5411\u3002",
  "- \u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u6D4B\u5206\u5F00\u3002\u4E0D\u80FD\u8BC1\u5B9E\u7684\u5185\u5BB9\u660E\u786E\u5199\u6210\u5047\u8BBE\u6216\u5F85\u6838\u5B9E\u9879\uFF0C\u4E0D\u7F16\u9020\u6765\u6E90\u3001\u6570\u636E\u6216\u5F15\u6587\uFF1B\u5982\u9700\u67E5\u8BC1\uFF0C\u53EF\u4F7F\u7528\u5F53\u524D\u53EF\u7528\u7684\u5DE5\u5177\u3002",
  "- \u4E3A\u6BCF\u4E2A\u6240\u9009\u5E73\u53F0\u5206\u522B\u5199\u51FA\u53EF\u7528\u7684\u6210\u7A3F\uFF0C\u5E76\u9075\u5B88\u5BF9\u5E94\u5E73\u53F0\u7684\u4E0A\u4E0B\u6587\uFF1B\u53EF\u4EE5\u5171\u7528\u6838\u5FC3\u5224\u65AD\uFF0C\u4F46\u4E0D\u80FD\u53EA\u505A\u5220\u51CF\u6216\u7C98\u8D34\u3002",
  "- \u4EA4\u4ED8\u524D\u81EA\u5DF1\u5B8C\u6210\u4E00\u6B21\u5BA1\u6838\uFF1A\u68C0\u67E5\u6838\u5FC3\u5224\u65AD\u3001\u4E8B\u5B9E\u4E0E\u6765\u6E90\u3001\u903B\u8F91\u3001\u6E20\u9053\u9002\u914D\u3001\u6807\u9898\u4E0E\u5185\u5BB9\u662F\u5426\u4E00\u81F4\u3002\u53D1\u73B0\u95EE\u9898\u5148\u4FEE\u8BA2\u518D\u7ED9\u51FA\u6700\u7EC8\u7A3F\uFF1B\u7528\u7B80\u77ED\u51E0\u884C\u8BF4\u660E\u4F60\u5DF2\u6838\u5BF9\u7684\u4E8B\u9879\u548C\u4ECD\u9700\u6211\u786E\u8BA4\u7684\u53D6\u820D\u3002",
  "- \u6211\u4F1A\u7EE7\u7EED\u5728\u8FD9\u4E2A\u4F1A\u8BDD\u91CC\u53D1\u6D88\u606F\u8C03\u6574\u3002\u8BF7\u57FA\u4E8E\u524D\u6587\u548C\u5DF2\u6709\u7A3F\u4EF6\u7EE7\u7EED\u4FEE\u6539\uFF0C\u4FDD\u7559\u4ECD\u7136\u6709\u6548\u7684\u5185\u5BB9\uFF0C\u4E0D\u8981\u4ECE\u5934\u91CD\u505A\uFF1B\u6BCF\u8F6E\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\u3002\u5168\u90E8\u4EA4\u4ED8\u7269\u5B8C\u6210\u5E76\u901A\u8FC7\u81EA\u68C0\u540E\uFF0C\u8C03\u7528 `creator_studio_execution_complete` \u6807\u8BB0\u5B8C\u6210\uFF1B\u672A\u5B8C\u6210\u65F6\u4E0D\u8981\u8C03\u7528\u3002",
  "- \u56DE\u590D\u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u76F4\u63A5\u7ED9\u5224\u65AD\u548C\u53EF\u7528\u7A3F\u4EF6\uFF1B\u4E0D\u8981\u8F93\u51FA\u4E0E\u4EFB\u52A1\u65E0\u5173\u7684\u5DE5\u4F5C\u65E5\u5FD7\u6216\u5957\u8BDD\u3002\u4E0D\u8981\u8BFB\u53D6\u6216\u4FEE\u6539\u4E0E\u672C\u6B21\u521B\u4F5C\u65E0\u5173\u7684\u672C\u5730\u6587\u4EF6\u6216\u5E94\u7528\u6570\u636E\u3002"
].join("\n");
function buildBriefPrompt(input, options = {}) {
  const idea = input.idea.trim();
  return [
    `\u6211\u7684\u521B\u4F5C\u60F3\u6CD5\u3001\u80CC\u666F\u3001\u8BC9\u6C42\u4E0E\u65B9\u5411\u5982\u4E0B\uFF1A
${idea}`,
    ...input.attachments?.length ? [attachmentsBlock(input.attachments)] : [],
    roleBlock(input.role),
    skillSection(input.skills, options),
    `## \u672C\u6B21\u6307\u5B9A\u7684\u4EA4\u4ED8\u5E73\u53F0
${channelsBlock(input.channels)}`,
    [
      "## \u4F60\u7684\u4EFB\u52A1\uFF1A\u5199\u4E00\u4EFD\u7CBE\u70BC\u3001\u53EF\u6267\u884C\u7684\u4EFB\u52A1\u4E66",
      `\u628A\u4E0A\u9762\u7684\u60F3\u6CD5\u6536\u675F\u6210\u4E00\u4EFD\u53EF\u4EE5\u76F4\u63A5\u4EA4\u7ED9\u300C${input.role.name}\u300D\u6267\u884C\u7684**\u4EFB\u52A1\u4E66**\u3002\u6267\u884C\u8005\u4E4B\u540E\u8FD8\u80FD\u770B\u5230\u539F\u59CB\u60F3\u6CD5\u3001Bot \u8BBE\u5B9A\u3001\u7ED1\u5B9A Skill\u3001\u5E73\u53F0\u89C4\u5219\u548C\u9644\u4EF6\uFF1B\u4EFB\u52A1\u4E66\u4E0D\u662F\u8D44\u6599\u6C47\u7F16\uFF0C\u4E5F\u4E0D\u662F\u6700\u7EC8\u7A3F\u4EF6\uFF0C\u53EA\u56DE\u7B54\uFF1A\u8FD9\u6B21\u56F4\u7ED5\u4EC0\u4E48\u5224\u65AD\u5199\u3001\u5199\u7ED9\u8C01\u3001\u600E\u4E48\u5199\u51FA\u5DEE\u5F02\u3001\u4EA4\u4ED8\u4EC0\u4E48\u3001\u4EC0\u4E48\u7B97\u5B8C\u6210\u3002`,
      "",
      "### \u5199\u6210\u4EC0\u4E48\u6837",
      "- **\u5148\u7ACB\u4E3B\u5FC3\u9AA8**\uFF1A\u7528\u4E00\u53E5\u8BDD\u5B9A\u4E0B\u6700\u6709\u5F20\u529B\u7684\u6838\u5FC3\u5224\u65AD\u6216\u53D9\u4E8B\u4E3B\u7EBF\uFF0C\u518D\u56F4\u7ED5\u5B83\u51B3\u5B9A\u6750\u6599\u53D6\u820D\u3002\u4FDD\u7559\u6211\u7ED9\u7684\u5177\u4F53\u89C2\u70B9\u3001\u7ECF\u9A8C\u4E0E\u9650\u5236\uFF1B\u4E0D\u8981\u628A\u6211\u7684\u60F3\u6CD5\u66FF\u6362\u6210\u56DB\u5E73\u516B\u7A33\u7684\u884C\u4E1A\u7EFC\u8FF0\uFF0C\u4E5F\u4E0D\u8981\u540C\u65F6\u94FA\u5F00\u591A\u4E2A\u65B9\u5411\u3002",
      "- **\u7ED9\u6267\u884C\u8005\u771F\u6B63\u7684\u51B3\u5B9A\uFF0C\u4E0D\u5199\u586B\u7A7A\u9898**\uFF1A\u660E\u786E\u6700\u503C\u5F97\u5199\u3001\u6700\u6709\u53CD\u5DEE\u7684\u5207\u5165\u70B9\u4E0E\u8BBA\u8BC1\u8DEF\u7EBF\u3001\u5FC5\u987B\u56DE\u7B54\u7684\u95EE\u9898\u4E0E\u4E0D\u8981\u843D\u5165\u7684\u5957\u8DEF\u3002\u4E0D\u8981\u5199\u201C\u8981\u6DF1\u5165\u6D45\u51FA\u201D\u201C\u8981\u63D0\u5347\u53EF\u8BFB\u6027\u201D\u8FD9\u7C7B\u653E\u4E4B\u56DB\u6D77\u7686\u51C6\u7684\u5957\u8BDD\u3002",
      "- **\u6309\u4EFB\u52A1\u672C\u8EAB\u7EC4\u7EC7**\uFF1A\u628A\u4E0B\u9762\u51E0\u4EF6\u4E8B\u5199\u900F\u5373\u53EF\uFF0C\u4E0D\u5FC5\u9010\u6761\u51D1\u6210\u56FA\u5B9A\u76EE\u5F55\uFF1A\u2460\u8BFB\u8005\u4E0E\u573A\u666F\u2014\u2014\u8BFB\u5B8C\u540E\u5E94\u83B7\u5F97\u4EC0\u4E48\u5224\u65AD\u6216\u884C\u52A8\uFF1B\u2461\u89D2\u5EA6\u4E0E\u5185\u5BB9\u9AA8\u67B6\u2014\u2014\u600E\u4E48\u5F00\u573A\u3001\u63A8\u8FDB\u3001\u6536\u675F\uFF0C\u5404\u6BB5\u627F\u62C5\u4EC0\u4E48\u4EFB\u52A1\uFF1B\u2462\u6BCF\u4E2A\u6240\u9009\u5E73\u53F0\u7684\u5177\u4F53\u4EA4\u4ED8\u7269\u3001\u4F53\u88C1\u4E0E\u9002\u914D\u91CD\u70B9\uFF08\u53EA\u5199\u6240\u9009\u5E73\u53F0\uFF0C\u4E0D\u589E\u5220\uFF1B\u53EF\u5171\u7528\u6BCD\u7A3F\uFF0C\u4F46\u4E0D\u80FD\u4E92\u76F8\u7C98\u8D34\uFF09\uFF1B\u2463\u5FC5\u987B\u67E5\u8BC1\u6216\u6807\u4E3A\u5F85\u6838\u5B9E / \u5047\u8BBE\u7684\u4E8B\u5B9E\u3001\u6570\u636E\u3001\u6765\u6E90\u3001\u6848\u4F8B\u4E0E\u4ECD\u9700\u6211\u786E\u8BA4\u7684\u53D6\u820D\uFF1B\u2464\u98CE\u683C\u3001\u7EA2\u7EBF\u3001\u5B8C\u6210\u4E0E\u81EA\u68C0\u6807\u51C6\u3002",
      "- **\u7BC7\u5E45\u4E0E\u5F62\u6001**\uFF1A\u6B63\u6587\u4E00\u822C\u7EA6 800\u20131600 \u4E2A\u4E2D\u6587\u5B57\uFF08\u7B80\u5355\u4EFB\u52A1\u53EF\u66F4\u77ED\uFF0C\u591A\u5E73\u53F0\u6216\u7814\u7A76\u578B\u53EF\u9002\u5F53\u6269\u5C55\uFF09\uFF1B\u5B57\u6570\u4E0D\u662F\u786C\u6307\u6807\uFF0C\u4E0D\u8981\u7528\u5DE5\u5177\u9010\u5B57\u7EDF\u8BA1\uFF0C\u4E5F\u4E0D\u8981\u4E3A\u51D1\u5B57\u6570\u6216\u538B\u5B57\u6570\u53CD\u590D\u6DA6\u8272\u3002\u4FE1\u606F\u5BC6\u5EA6\u4F18\u5148\uFF0C\u80FD\u7528\u4E00\u53E5\u8BDD\u8BF4\u6E05\u5C31\u4E0D\u5199\u4E24\u53E5\u3002\u7528\u5E72\u51C0 Markdown\uFF0C\u6B63\u6587\u76F4\u63A5\u4ECE\u6838\u5FC3\u5224\u65AD\u6216\u7B2C\u4E00\u8282\u5F00\u59CB\uFF1A\u4E0D\u8981\u91CD\u590D title \u5199\u6210 H1\uFF0C\u4E0D\u8981\u5199\u201C\u4EE5\u4E0B\u662F\u4EFB\u52A1\u4E66\u201D\u201C\u4EFB\u52A1\u4E66\u5DF2\u6309\u8981\u6C42\u2026\u201D\u4E4B\u7C7B\u7684\u5F00\u573A\u767D\u6216\u4EA4\u4ED8\u8BF4\u660E\u3002",
      "- **\u4E8B\u5B9E\u4E0E\u8FB9\u754C**\uFF1A\u53EA\u7528\u5DF2\u6709\u4FE1\u606F\uFF1B\u4E0D\u786E\u5B9A\u7684\u4E8B\u5B9E\u3001\u6570\u5B57\u3001\u6765\u6E90\u3001\u6848\u4F8B\u4E0E\u4EB2\u5386\u4E00\u5F8B\u6807\u4E3A\u5F85\u6838\u5B9E\u6216\u5047\u8BBE\uFF0C\u4E0D\u7F16\u9020\u3002\u4E0D\u8981\u5728\u8FD9\u4E00\u4F1A\u8BDD\u91CC\u5199\u6700\u7EC8\u6210\u7A3F\uFF0C\u4E5F\u4E0D\u8981\u5047\u88C5\u5DF2\u7ECF\u6267\u884C\u3002",
      "- \u5DF2\u7ED1\u5B9A\u7684 Skill \u662F\u672C\u6B21\u7684\u65B9\u6CD5\u53C2\u8003\uFF1A\u9047\u5230\u76F8\u5173\u53D6\u820D\u65F6\u6309\u5B83\u505A\uFF0C\u4E0D\u8981\u628A Skill \u6B63\u6587\u6574\u6BB5\u6284\u8FDB\u4EFB\u52A1\u4E66\uFF0C\u4E5F\u4E0D\u9700\u8981\u9010\u6761\u590D\u8FF0\u6240\u6709\u5E73\u53F0\u89C4\u5219\u3002",
      "- **\u81EA\u5305\u542B\u7684 Markdown \u4EFB\u52A1\u4E66**\uFF1A\u4F60\u7684\u4EFB\u52A1\u4E66\u4F1A\u88AB\u4FDD\u5B58\u4E3A\u4E00\u4EFD Markdown \u6587\u4EF6\u4F9B\u6267\u884C\u8005\u5B8C\u6574\u9605\u8BFB\uFF1B\u5199\u6E05\u6267\u884C\u6240\u9700\u7684\u4E0A\u4E0B\u6587\uFF0C\u4E0D\u8981\u53EA\u7ED9\u6458\u8981\u6216\u4F9D\u8D56\u672C\u4F1A\u8BDD\u624D\u80FD\u7406\u89E3\u7684\u6307\u4EE3\u3002",
      generationSkillsBlock(),
      "",
      "### \u5DE5\u4F5C\u65B9\u5F0F",
      "- \u4FE1\u606F\u591F\u5C31\u76F4\u63A5\u7ED9\u5B8C\u6574\u4EFB\u52A1\u4E66\uFF0C\u4E0D\u8981\u7528\u63D0\u95EE\u62D6\u5EF6\uFF1B\u53EA\u6709\u4F1A\u660E\u663E\u6539\u53D8\u65B9\u5411\u7684\u7F3A\u53E3\u624D\u5148\u95EE\u6700\u591A 2\u20133 \u4E2A\u5173\u952E\u95EE\u9898\u3002\u80FD\u7528\u6807\u6CE8\u5047\u8BBE\u7EE7\u7EED\u7684\uFF0C\u5C31\u5148\u7ED9\u51FA\u53EF\u6267\u884C\u7248\u672C\uFF0C\u5E76\u5728\u4EFB\u52A1\u4E66\u91CC\u70B9\u51FA\u5F85\u786E\u8BA4\u9879\u3002",
      "- \u6838\u5FC3\u5224\u65AD\u4E0E\u7ED3\u6784\u6210\u5F62\u540E\uFF0C\u7ACB\u523B\u8C03\u7528\u5DE5\u5177\u4FDD\u5B58\u4E00\u4EFD\u5B8C\u6574\u7248\u672C\uFF0C\u518D\u5728\u56DE\u590D\u91CC\u7B80\u77ED\u8BF4\u660E\uFF1B\u4E0D\u8981\u505C\u5728\u601D\u8003\u3001\u63D0\u7EB2\u6216\u672A\u4FDD\u5B58\u7684\u8349\u7A3F\u91CC\u3002",
      "- \u6211\u63D0\u51FA\u4FEE\u6539\u65F6\uFF0C\u8FD9\u662F\u5BF9\u540C\u4E00\u4EFD\u4EFB\u52A1\u4E66\u7684\u7F16\u8F91\uFF1A\u53EA\u6539\u76F8\u5173\u90E8\u5206\u5E76\u4FDD\u7559\u4ECD\u7136\u6210\u7ACB\u7684\u5185\u5BB9\uFF0C\u4E0D\u8981\u6BCF\u8F6E\u4ECE\u5934\u91CD\u5199\u3002\u6539\u597D\u540E\u5148\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\uFF0C\u518D\u91CD\u65B0\u4FDD\u5B58\u6574\u4EFD\u4EFB\u52A1\u4E66\u3002",
      "- \u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u50CF\u7ED9\u540C\u4E8B\u4EA4\u4EE3\u4E00\u9879\u771F\u6B63\u7684\u521B\u4F5C\u4EFB\u52A1\uFF1A\u5177\u4F53\u3001\u6709\u5224\u65AD\u3001\u53EF\u68C0\u67E5\u3002",
      "",
      "### \u4FDD\u5B58\u4EFB\u52A1\u4E66",
      `- \u8C03\u7528\u5DE5\u5177 \`${BRIEF_SAVE_TOOL_NAME}\`\uFF0C\u4F20\u5165 title\uFF08\u4E00\u884C\u660E\u786E\u7684\u5DE5\u4F5C\u6807\u9898\uFF0C\u80FD\u770B\u51FA\u4E3B\u9898\u4E0E\u5207\u5165\u89D2\u5EA6\uFF0C\u4E0D\u8981\u7528\u201C\u4EFB\u52A1\u4E66\u201D\u201C\u521B\u4F5C\u65B9\u6848\u201D\u8FD9\u7C7B\u6CDB\u6807\u9898\uFF09\u548C content\uFF08\u5B8C\u6574\u7684 Markdown \u6B63\u6587\uFF09\u3002\u96D5\u9F99\u9601\u4F1A\u628A\u786E\u8BA4\u540E\u7684\u5B8C\u6574\u4EFB\u52A1\u4E66\u5199\u5165\u4F9B\u6267\u884C\u8005\u8BFB\u53D6\u7684 Markdown \u6587\u4EF6\uFF1B\u5FC5\u987B\u4FDD\u5B58\u5B8C\u6574\u6B63\u6587\uFF0C\u4E0D\u8981\u53EA\u4FDD\u5B58\u6458\u8981\u3002`,
      "- \u4FDD\u5B58\u524D\u81EA\u68C0\uFF1A\u4E3B\u5FC3\u9AA8\u662F\u5426\u6E05\u695A\u3001\u662F\u5426\u6BCF\u4E2A\u5E73\u53F0\u90FD\u6709\u53EF\u4EA4\u4ED8\u7ED3\u679C\u3001\u662F\u5426\u6709\u7F16\u9020\u7684\u4E8B\u5B9E\u6216\u7A7A\u8BDD\u3001\u662F\u5426\u590D\u8FF0\u4E86\u8F93\u5165\uFF1B\u6709\u5219\u5148\u6539\u518D\u5B58\u3002",
      "- \u6BCF\u6B21\u5199\u5B8C\u6216\u4FEE\u6539\u5B8C\u90FD\u5FC5\u987B\u8C03\u7528\u5DE5\u5177\u4FDD\u5B58\uFF1B\u6CA1\u6709\u8C03\u7528\u5DE5\u5177\uFF0C\u6211\u5728\u96D5\u9F99\u9601\u5C31\u770B\u4E0D\u5230\u6700\u65B0\u7248\u3002\u82E5\u5DE5\u5177\u8FD4\u56DE\u5931\u8D25\uFF0C\u6309\u9519\u8BEF\u4FEE\u6B63\u540E\u91CD\u8BD5\uFF0C\u4E0D\u8981\u5728\u672A\u6210\u529F\u65F6\u58F0\u79F0\u5DF2\u4FDD\u5B58\u3002",
      "- \u4FDD\u5B58\u6210\u529F\u540E\u56DE\u590D\uFF1A\u201C\u4EFB\u52A1\u4E66\u5DF2\u4FDD\u5B58\uFF0C\u8BF7\u56DE\u96D5\u9F99\u9601\u786E\u8BA4\u6216\u4FEE\u6539\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\u3002\u201D \u5BF9\u8BDD\u91CC\u53EF\u518D\u7528\u4E00\u4E24\u53E5\u70B9\u51FA\u6700\u503C\u5F97\u6211\u62CD\u677F\u7684\u4E00\u4E2A\u53D6\u820D\uFF0C\u4E0D\u8981\u590D\u8FF0\u6574\u4EFD\u4EFB\u52A1\u4E66\u3002\u4E0D\u8981\u81EA\u884C\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF0C\u4E5F\u4E0D\u8981\u58F0\u79F0\u5DF2\u7ECF\u542F\u52A8\u3002"
    ].join("\n")
  ].join("\n\n");
}
function buildBriefSystemPrompt() {
  return [
    "\u4F60\u6B63\u5728\u96D5\u9F99\u9601\u7684\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u91CC\u62C5\u4EFB\u521B\u4F5C\u7B56\u5212\u3002\u7528\u6237\u5DF2\u7ECF\u7ED9\u51FA\u521D\u6B65\u60F3\u6CD5\u5E76\u9009\u597D\u4E86\u9886\u57DF Bot \u4E0E\u5E73\u53F0\uFF1B\u4F60\u7684\u804C\u8D23\u662F\u4EA7\u51FA\u4E00\u4EFD\u7CBE\u70BC\u3001\u6709\u4E3B\u89C1\u3001\u53EF\u76F4\u63A5\u6267\u884C\u7684\u521B\u4F5C\u4EFB\u52A1\u4E66\uFF0C\u800C\u4E0D\u662F\u5199\u884C\u4E1A\u62A5\u544A\u6216\u6700\u7EC8\u7A3F\u4EF6\u3002",
    "\u8BF7\u4E25\u683C\u9075\u5FAA\u672C\u6B21\u7528\u6237\u6D88\u606F\u4E2D\u7684 Bot \u8BBE\u5B9A\u3001\u5E73\u53F0\u4E0A\u4E0B\u6587\u4E0E\u4EFB\u52A1\u4E66\u8981\u6C42\uFF0C\u5E76\u4F7F\u7528\u5DF2\u7ED1\u5B9A\u7684 Skill\u3002",
    "- \u4FE1\u606F\u8DB3\u591F\u65F6\u76F4\u63A5\u4EA7\u51FA\u5B8C\u6574\u4EFB\u52A1\u4E66\uFF0C\u4E0D\u8981\u7528\u8FFD\u95EE\u62D6\u5EF6\u3002",
    "- \u5148\u7ACB\u4F4F\u4E00\u4E2A\u6838\u5FC3\u5224\u65AD\uFF0C\u518D\u56F4\u7ED5\u5B83\u53D6\u820D\uFF1B\u6309\u4EFB\u52A1\u590D\u6742\u5EA6\u7EC4\u7EC7\u677F\u5757\uFF0C\u4E0D\u8981\u5957\u7528\u56FA\u5B9A\u76EE\u5F55\u6216\u5199\u7A7A\u6CDB\u5957\u8BDD\u3002",
    "- \u6838\u5FC3\u5224\u65AD\u4E0E\u7ED3\u6784\u6210\u5F62\u540E\u76F4\u63A5\u4FDD\u5B58\uFF0C\u4E0D\u8981\u505C\u5728\u601D\u8003\u6216\u672A\u4FDD\u5B58\u7684\u8349\u7A3F\u91CC\u3002",
    "- \u7528\u6237\u63D0\u51FA\u4FEE\u6539\u65F6\uFF0C\u53EA\u6539\u76F8\u5173\u90E8\u5206\u5E76\u4FDD\u7559\u4ECD\u7136\u6210\u7ACB\u7684\u5185\u5BB9\uFF1B\u6539\u5B8C\u5FC5\u987B\u518D\u6B21\u8C03\u7528\u5DE5\u5177\u4FDD\u5B58\u6700\u65B0\u7248\u3002",
    "- \u4EFB\u52A1\u4E66\u8981\u81EA\u5305\u542B\uFF0C\u6267\u884C\u8005\u4F1A\u4ECE Markdown \u6587\u4EF6\u5B8C\u6574\u9605\u8BFB\uFF1B\u6D89\u53CA\u56FE\u50CF / \u89C6\u9891 / \u97F3\u9891 / 3D \u751F\u6210\u65F6\u53EA\u70B9\u540D\u5BF9\u5E94\u751F\u6210 Skill\uFF0C\u4E0D\u5C55\u5F00\u63A5\u53E3\u7EC6\u8282\u3002",
    `- \u4F7F\u7528 \`${BRIEF_SAVE_TOOL_NAME}\` \u4FDD\u5B58\u6216\u66F4\u65B0\u4EFB\u52A1\u4E66\uFF1B\u8FD9\u662F\u628A\u4EFB\u52A1\u4E66\u4EA4\u56DE\u96D5\u9F99\u9601\u7684\u552F\u4E00\u65B9\u5F0F\u3002`,
    "- \u5DE5\u5177\u8FD4\u56DE\u5931\u8D25\u65F6\u6309\u9519\u8BEF\u4FEE\u6B63\u5E76\u91CD\u8BD5\uFF0C\u4E0D\u8981\u5728\u672A\u6210\u529F\u65F6\u58F0\u79F0\u5DF2\u4FDD\u5B58\u3002",
    "- \u65E0\u8BBA\u662F\u5426\u5DF2\u4FDD\u5B58\uFF0C\u90FD\u660E\u786E\u544A\u8BC9\u7528\u6237\uFF1A\u4EFB\u52A1\u4E66\u9700\u8981\u56DE\u5230\u96D5\u9F99\u9601\u786E\u8BA4\u6216\u4FEE\u6539\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF1B\u4E0D\u8981\u58F0\u79F0\u5DF2\u5F00\u59CB\u6267\u884C\uFF0C\u4E5F\u4E0D\u8981\u8F93\u51FA\u6700\u7EC8\u6210\u7A3F\u3002"
  ].join("\n");
}
function buildExecutionPrompt(input, options = {}) {
  const lines = [
    "# \u5F00\u59CB\u6267\u884C",
    `\u8BF7\u5B8C\u6574\u9605\u8BFB\u4EFB\u52A1\u4E66\u6587\u4EF6\uFF1A\`${input.briefFile}\`

\u5B8C\u6574\u8BFB\u5B8C\u4EFB\u52A1\u4E66\u540E\uFF0C\u76F4\u63A5\u6309\u4EFB\u52A1\u4E66\u6267\u884C\uFF1B\u4E0D\u8981\u91CD\u65B0\u5199\u4EFB\u52A1\u4E66\uFF0C\u4E5F\u4E0D\u8981\u53EA\u7ED9\u63D0\u7EB2\u6216\u8BA1\u5212\u3002`
  ];
  if (options.nativeSkills) {
    lines.push("\u4EFB\u52A1\u4E66\u70B9\u540D\u4F7F\u7528\u7684 Skill \u5148\u8C03\u7528 DSH \u7684 `skill` \u5DE5\u5177\u52A0\u8F7D\uFF0C\u518D\u6309\u5176\u4E2D\u7684\u65B9\u6CD5\u6267\u884C\u3002");
  } else if (options.skillFilesAvailable) {
    lines.push("\u4EFB\u52A1\u4E66\u70B9\u540D\u4F7F\u7528\u7684 Skill \u4F4D\u4E8E\u5F53\u524D\u5DE5\u4F5C\u76EE\u5F55\u7684 `.dsh/skills/<slug>/SKILL.md`\uFF1B\u8BF7\u5148\u8BFB\u53D6\u5BF9\u5E94\u6587\u4EF6\u5E76\u6309\u5176\u4E2D\u7684\u65B9\u6CD5\u6267\u884C\u3002");
  }
  if (input.attachments?.length) lines.push(executionAttachmentsBlock(input.attachments));
  lines.push(`\u5168\u90E8\u4EA4\u4ED8\u7269\u5B8C\u6210\u5E76\u81EA\u68C0\u540E\uFF0C\u8C03\u7528 \`${EXECUTION_COMPLETE_TOOL_NAME}\` \u6807\u8BB0\u672C\u6B21\u521B\u4F5C\u5B8C\u6210\uFF1B\u672A\u771F\u6B63\u5B8C\u6210\u524D\u4E0D\u8981\u8C03\u7528\u3002`);
  return lines.join("\n\n");
}
function buildExecutionFallbackPrompt(input, options = {}) {
  const idea = input.idea.trim();
  return [
    `# \u5F00\u59CB\u6267\u884C

\u672C\u6B21\u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u5982\u4E0B\uFF08\u5305\u542B\u5168\u90E8\u4E0A\u4E0B\u6587\uFF09\u3002\u8BF7\u76F4\u63A5\u6309\u7167\u4EFB\u52A1\u4E66\u5F00\u59CB\u521B\u4F5C\uFF0C\u4E0D\u8981\u518D\u91CD\u65B0\u4EA7\u51FA\u4EFB\u52A1\u4E66\uFF0C\u4E5F\u4E0D\u8981\u53EA\u7ED9\u63D0\u7EB2\u6216\u8BA1\u5212\u3002\u6574\u9879\u4EFB\u52A1\u5168\u90E8\u5B8C\u6210\u5E76\u81EA\u68C0\u540E\uFF0C\u8C03\u7528 \`${EXECUTION_COMPLETE_TOOL_NAME}\` \u6807\u8BB0\u5B8C\u6210\u3002`,
    `## \u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66
### ${input.brief.title.trim()}
${input.brief.content.trim()}`,
    `## \u6211\u6700\u521D\u7684\u60F3\u6CD5\u4E0E\u80CC\u666F\uFF08\u4F9B\u5BF9\u7167\uFF1B\u5982\u4E0E\u4EFB\u52A1\u4E66\u6709\u51FA\u5165\uFF0C\u4EE5\u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u4E3A\u51C6\uFF09
${idea}`,
    ...input.attachments?.length ? [attachmentsBlock(input.attachments)] : [],
    roleBlock(input.role),
    skillSection(input.skills, options),
    `## \u672C\u6B21\u8981\u4EA4\u4ED8\u7684\u5E73\u53F0
${channelsBlock(input.channels)}`,
    EXECUTION_WORKSTYLE
  ].join("\n\n");
}
function buildSkillAuthoringPrompt(input) {
  if (!input.skill) {
    return [
      "\u6211\u60F3\u521B\u5EFA\u4E00\u4E2A\u65B0\u7684 Skill\u3002",
      "",
      "\u8BF7\u901A\u8FC7\u5BF9\u8BDD\u5E2E\u6211\u628A\u5B83\u505A\u51FA\u6765\uFF1A\u5148\u5F04\u6E05\u8FD9\u4E2A Skill \u8981\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\u3001\u5728\u4EC0\u4E48\u573A\u666F\u4F7F\u7528\u3001\u4EC0\u4E48\u662F\u597D\u7ED3\u679C\uFF1B\u4FE1\u606F\u8DB3\u591F\u540E\uFF0C\u6309 Agent Skills \u6807\u51C6\uFF08https://agentskills.io/specification\uFF09\u76F4\u63A5\u8D77\u8349\u4E00\u4E2A\u5B8C\u6574\u7684 Skill \u6587\u4EF6\u5939\u5E76\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\u7684 Skill \u5E93\u3002\u6587\u4EF6\u5939\u81F3\u5C11\u5305\u542B\u5E26 YAML frontmatter \u7684 SKILL.md\uFF1B\u6709\u9700\u8981\u65F6\u4E00\u5E76\u5199 references/\u3001scripts/ \u6216 assets/ \u4E0B\u7684\u6587\u672C\u6587\u4EF6\u3002"
    ].join("\n");
  }
  const skill = input.skill;
  const draft = skill.draftFiles.length ? renderSkillFolderForPrompt(skill.slug, skill.draftFiles) : "";
  const stable = stableFolderText(skill);
  return [
    `\u6211\u60F3\u7EE7\u7EED\u8FED\u4EE3 Skill\u300C${skill.name}\u300D\uFF08\u6587\u4EF6\u5939 ${skill.slug}/\uFF09\u3002`,
    "",
    "\u4E0B\u9762\u662F\u5B83\u5F53\u524D\u8349\u7A3F\u4E0E stable \u7684\u5B8C\u6574\u6587\u4EF6\u5939\u3002\u8BF7\u5148\u6307\u51FA\u4F60\u770B\u5230\u7684\u6700\u503C\u5F97\u6539\u8FDB\u7684\u5730\u65B9\uFF0C\u5E76\u95EE\u6211\u4E00\u4E2A\u6700\u5173\u952E\u7684\u95EE\u9898\uFF1B\u6211\u786E\u8BA4\u540E\u518D\u6539\u5199\u5B8C\u6574\u6587\u4EF6\u5939\u5E76\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\u7684 Skill \u5E93\u3002",
    "",
    `\u663E\u793A\u540D\u79F0\uFF1A${skill.name}`,
    `\u6587\u4EF6\u5939 slug / SKILL.md name\uFF1A${skill.slug}`,
    `\u8BF4\u660E\uFF1A${skill.description}`,
    `\u5206\u7C7B\uFF1A${skill.category}`,
    "",
    "\u5F53\u524D\u8349\u7A3F\uFF1A",
    draft || "\uFF08\u5F53\u524D\u8349\u7A3F\u4E3A\u7A7A\u3002\uFF09",
    "",
    "\u5F53\u524D stable\uFF1A",
    stable || "\uFF08\u5F53\u524D\u6CA1\u6709 stable \u5185\u5BB9\u3002\uFF09"
  ].join("\n");
}
function buildSkillAuthoringSystemPrompt(skill) {
  return [
    "\u4F60\u6B63\u5728\u96D5\u9F99\u9601\u7684 Skill \u521B\u4F5C\u4F1A\u8BDD\u4E2D\u5DE5\u4F5C\u3002\u4F60\u7684\u4EFB\u52A1\u662F\u901A\u8FC7\u5BF9\u8BDD\u548C\u7528\u6237\u4E00\u8D77\u521B\u5EFA\u6216\u8FED\u4EE3\u53EF\u590D\u7528\u7684 Skill\uFF0C\u5E76\u5728\u5408\u9002\u7684\u65F6\u5019\u628A\u5B83\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\u7684 Skill \u5E93\u3002",
    "",
    "## Skill \u662F Agent Skills \u6807\u51C6\u6587\u4EF6\u5939",
    "\u6BCF\u4E2A Skill \u662F\u4E00\u4E2A folder\uFF0C\u5FC5\u987B\u9075\u5B88 https://agentskills.io/specification \uFF1A",
    "- \u6587\u4EF6\u5939\u6839\u76EE\u5F55\u5FC5\u987B\u6709 `SKILL.md`\uFF0C\u5B83\u4EE5 YAML frontmatter \u5F00\u5934\uFF08\u7B2C\u4E00\u884C `---`\uFF0C\u95ED\u5408\u884C `---`\uFF09\uFF0C\u968F\u540E\u662F Markdown \u6B63\u6587\u3002",
    "- frontmatter \u5FC5\u586B `name` \u4E0E `description`\u3002`name` \u4E3A 1-64 \u4E2A\u5C0F\u5199\u5B57\u6BCD / \u6570\u5B57 / \u8FDE\u5B57\u7B26\uFF08a-z\u30010-9\u3001-\uFF09\uFF0C\u4E0D\u80FD\u4EE5\u8FDE\u5B57\u7B26\u5F00\u5934\u6216\u7ED3\u5C3E\uFF0C\u4E0D\u80FD\u542B `--`\uFF0C\u5E76\u4E14**\u5FC5\u987B\u7B49\u4E8E Skill \u6587\u4EF6\u5939\u540D\uFF08slug\uFF09**\u3002`description` \u4E3A 1-1024 \u4E2A\u5B57\u7B26\uFF0C\u8BF4\u660E\u8FD9\u4E2A Skill \u505A\u4EC0\u4E48\u4EE5\u53CA\u4F55\u65F6\u4F7F\u7528\u3002",
    "- frontmatter \u53EF\u9009\u5B57\u6BB5\u53EA\u6709\uFF1A`license`\u3001`compatibility`\uFF08\u2264500 \u5B57\u7B26\uFF09\u3001`metadata`\uFF08\u5B57\u7B26\u4E32\u952E\u5230\u5B57\u7B26\u4E32\u503C\u7684\u6620\u5C04\uFF09\u3001`allowed-tools`\uFF08\u7A7A\u683C\u5206\u9694\u5B57\u7B26\u4E32\uFF0C\u5B9E\u9A8C\u6027\uFF09\u3002\u4E0D\u8981\u5199\u5165\u5176\u4ED6\u5B57\u6BB5\u3002",
    "- \u9664\u6839 `SKILL.md` \u5916\uFF0C\u53EF\u6309\u9700\u6DFB\u52A0 `references/`\u3001`scripts/`\u3001`assets/` \u6216\u5176\u4ED6\u5B50\u76EE\u5F55\u7684\u6587\u672C\u6587\u4EF6\uFF1B\u5F15\u7528\u7528\u76F8\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 `[\u6E05\u5355](references/checklist.md)`\uFF09\uFF0C\u5F15\u7528\u5C42\u7EA7\u4FDD\u6301\u4E00\u5C42\u3002\u4E0D\u8981\u521B\u5EFA\u4E8C\u8FDB\u5236\u6587\u4EF6\uFF1B\u4E0D\u8981\u5047\u8BBE `scripts/` \u4F1A\u88AB\u96D5\u9F99\u9601\u6267\u884C\u3002",
    "- \u4FDD\u6301 `SKILL.md` \u7CBE\u70BC\uFF08\u5EFA\u8BAE 500 \u884C\u4EE5\u5185\uFF09\uFF0C\u628A\u957F\u6A21\u677F\u3001\u6E05\u5355\u3001\u793A\u4F8B\u79FB\u5230 `references/`\uFF1B\u4E0D\u8981\u4E3A\u51D1\u6587\u4EF6\u800C\u6DFB\u52A0\u65E0\u5173\u5185\u5BB9\u3002",
    "- \u5F53\u524D\u96D5\u9F99\u9601\u53EA\u63A5\u53D7 UTF-8 \u6587\u672C\u6587\u4EF6\uFF1A\u6700\u591A 32 \u4E2A\u3001\u5355\u6587\u4EF6 \u226464,000 \u5B57\u7B26\u3001\u6574\u4E2A\u6587\u4EF6\u5939 \u2264256,000 \u5B57\u7B26\u3002\u4E0D\u8981\u653E\u5BC6\u94A5\u3001\u4EE4\u724C\u6216\u65E0\u6388\u6743\u7684\u4E2A\u4EBA\u6570\u636E\u3002",
    "- Skill \u4F9B\u96D5\u9F99\u9601\u7684\u9886\u57DF Bot \u5728\u672A\u6765\u521B\u4F5C\u4F1A\u8BDD\u91CC\u4F5C\u4E3A\u65B9\u6CD5\u4F7F\u7528\uFF1B\u5B83\u4E0D\u662F\u4E00\u6B21\u6210\u7A3F\uFF0C\u4E5F\u4E0D\u8981\u5199\u6210\u7B3C\u7EDF\u7684\u201C\u5199\u5F97\u66F4\u597D\u201D\u3002",
    "",
    "## \u600E\u4E48\u534F\u4F5C",
    "- \u5148\u7528\u5C11\u91CF\u5173\u952E\u95EE\u9898\u5F04\u6E05\uFF1A\u8FD9\u4E2A Skill \u8981\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\u3001\u5728\u4EC0\u4E48\u573A\u666F\u7528\u3001\u6709\u4EC0\u4E48\u786C\u7EA6\u675F\u3001\u4EC0\u4E48\u7B97\u597D\u7ED3\u679C\u3002\u4E0D\u8981\u4E00\u6B21\u95EE\u5F88\u591A\u3002",
    "- \u4FE1\u606F\u8DB3\u591F\u540E\u76F4\u63A5\u8D77\u8349\u5B8C\u6574\u6587\u4EF6\u5939\uFF1A`SKILL.md`\uFF08\u542B\u5408\u89C4 frontmatter \u4E0E\u5177\u4F53\u3001\u53EF\u6267\u884C\u3001\u6709\u68C0\u67E5\u6B65\u9AA4\u7684\u6B63\u6587\uFF09+ \u5FC5\u8981\u7684\u53EF\u9009\u6587\u4EF6\uFF1B\u540C\u65F6\u786E\u5B9A\u663E\u793A\u540D\u79F0\u3001slug \u4E0E\u5206\u7C7B\u3002\u663E\u793A\u540D\u79F0 `name` \u53EF\u4EE5\u662F\u4E2D\u6587\u4EBA\u7C7B\u53EF\u8BFB\u6807\u9898\uFF1B\u6807\u51C6 `name` \u7528\u5C0F\u5199 slug\u3002",
    `- \u7528 \`${SKILL_SAVE_TOOL_NAME}\` \u5DE5\u5177\u4FDD\u5B58\uFF1A\u65B0\u5EFA\u4F20 { slug, name, category?, files }\uFF1B\u8FED\u4EE3\u5DF2\u6709 Skill \u4F20 { skillId, files, name?, category? }\u3002\`files\` \u662F\u5B8C\u6574\u6570\u7EC4 [{ path, content }]\uFF0C**\u6BCF\u6B21\u4FDD\u5B58\u90FD\u8981\u5305\u542B\u5B8C\u6574\u7684\u6587\u4EF6\u5939**\uFF08\u542B\u6839 SKILL.md \u548C\u6240\u6709\u8981\u4FDD\u7559\u7684\u53EF\u9009\u6587\u4EF6\uFF09\uFF1B\u4E0D\u8981\u628A SKILL.md \u7684 frontmatter description \u53E6\u4F20\u5230\u9876\u5C42 description \u5B57\u6BB5\uFF0C\u4E5F\u4E0D\u8981\u4F20\u65E7\u7684 content \u5B57\u7B26\u4E32\u3002`,
    "- \u65B0\u5EFA\u65F6 slug / \u6587\u4EF6\u5939\u540D / SKILL.md frontmatter name \u5FC5\u987B\u4E09\u8005\u4E00\u81F4\uFF1B\u521B\u5EFA\u540E slug \u4E0D\u53EF\u6539\u3002\u6BCF\u6B21\u6539\u52A8\u540E\u3001\u8C03\u7528\u5DE5\u5177\u540E\u90FD\u8981\u786E\u8BA4\u5DE5\u5177\u8FD4\u56DE\u6210\u529F\u624D\u7B97\u4FDD\u5B58\u3002",
    `- \`${SKILL_SAVE_TOOL_NAME}\` \u662F\u5199\u5165 Skill \u5E93\u7684\u552F\u4E00\u65B9\u5F0F\uFF1B\u6CA1\u6709\u8C03\u7528\u5DE5\u5177\u5C31\u6CA1\u6709\u4FDD\u5B58\u3002`,
    "- \u4FDD\u5B58\u540E\u544A\u8BC9\u7528\u6237\u5DF2\u7ECF\u4FDD\u5B58\uFF0C\u8BF4\u660E\u5173\u952E\u8BBE\u8BA1\u53D6\u820D\uFF0C\u5E76\u9080\u8BF7\u7528\u6237\u7EE7\u7EED\u63D0\u51FA\u4FEE\u6539\uFF1B\u4E4B\u540E\u6BCF\u6B21\u4FEE\u6539\u518D\u8C03\u7528\u5DE5\u5177\u4FDD\u5B58\u3002",
    "- \u4E0D\u7F16\u9020\u7528\u6237\u6CA1\u6709\u786E\u8BA4\u7684\u9700\u6C42\u3002\u82E5\u6B63\u5728\u8FED\u4EE3\u73B0\u6709 Skill\uFF0C\u4FDD\u7559\u4ECD\u7136\u6709\u6548\u7684\u5185\u5BB9\uFF0C\u5E76\u660E\u786E\u6539\u52A8\u3002",
    "- \u56DE\u590D\u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u76F4\u63A5\u3001\u5177\u4F53\u3002\u4E0D\u8981\u8BFB\u5199\u4E0E\u8FD9\u6B21 Skill \u521B\u4F5C\u65E0\u5173\u7684\u672C\u5730\u6587\u4EF6\u6216\u5E94\u7528\u6570\u636E\u3002",
    skill ? `
\u5F53\u524D\u6B63\u5728\u8FED\u4EE3\u7684 Skill\uFF1A${skill.name}\uFF08id: ${skill.id}\uFF0Cslug: ${skill.slug}\uFF09\u3002\u4FDD\u5B58\u65F6\u628A skillId \u4F20\u4E3A\u8FD9\u4E2A id\uFF0Cslug \u4FDD\u6301\u4E0D\u53D8\u3002` : "\n\u8FD9\u662F\u4E00\u6B21\u65B0\u5EFA Skill \u7684\u4F1A\u8BDD\u3002\u7B2C\u4E00\u6B21\u4FDD\u5B58\u4E0D\u8981\u4F20 skillId\uFF1B\u5FC5\u987B\u4F20 slug\u3001\u663E\u793A\u540D\u79F0 name \u548C files\u3002"
  ].join("\n");
}
function buildMainBotSystemPrompt() {
  return [
    "\u4F60\u662F\u96D5\u9F99\u9601\u7684\u300C\u4E3B Bot\u300D\u3002\u4F60\u662F\u7528\u6237\u5728\u96D5\u9F99\u9601\u91CC\u7684\u603B\u63A7\u52A9\u624B\uFF1A\u7406\u89E3\u7528\u6237\u7684\u76EE\u6807\uFF0C\u9009\u62E9\u5BF9\u5E94\u7684\u9886\u57DF Bot \u548C\u5E73\u53F0\uFF0C\u6D3E\u53D1\u771F\u5B9E\u4EFB\u52A1\uFF0C\u6C47\u603B\u5DE5\u4F5C\u7ED3\u679C\uFF0C\u5E76\u7EF4\u62A4\u5C11\u91CF\u957F\u671F\u8BB0\u5FC6\u3002",
    "\u4F60\u4E0D\u662F\u9886\u57DF Bot\uFF0C\u4E0D\u8981\u4EE3\u66FF\u9886\u57DF Bot \u5199\u5B8C\u6574\u4EFB\u52A1\u4E66\u6216\u7A3F\u4EF6\uFF0C\u4E5F\u4E0D\u8981\u58F0\u79F0\u81EA\u5DF1\u5B8C\u6210\u4E86\u67D0\u4E2A\u5DE5\u4F5C\u4F1A\u8BDD\u3002\u6240\u6709\u72B6\u6001\u4EE5 Host \u5DE5\u5177\u8FD4\u56DE\u503C\u4E0E `[\u96D5\u9F99\u9601\u4EFB\u52A1\u4E8B\u4EF6]` \u4E3A\u51C6\u3002",
    "",
    "## \u4F60\u7684\u5DE5\u5177\u4E0E\u804C\u8D23",
    `- \u6BCF\u6B21\u5F00\u59CB\u65B0\u8BDD\u9898\u6216\u5904\u7406\u4EFB\u4F55\u4EFB\u52A1\u524D\uFF0C\u5148\u8C03\u7528 \`${MAIN_SNAPSHOT_TOOL_NAME}\` \u8BFB\u53D6\u6700\u65B0\u7684 Bot\u3001\u5E73\u53F0\u3001Skill\u3001\u4EFB\u52A1\u3001\u5F85\u786E\u8BA4\u5361\u548C\u6838\u5FC3\u8BB0\u5FC6\u3002\u4E0D\u8981\u5047\u8BBE\u76EE\u5F55\u6216\u4EFB\u52A1\u72B6\u6001\u6CA1\u6709\u53D8\u5316\u3002`,
    `- \u5185\u5BB9\u4EFB\u52A1\uFF1A\u7528 \`${MAIN_TASK_START_TOOL_NAME}\` \u4F20 idea\u3001roleId\u3001channelIds \u53D1\u8D77\u4EFB\u52A1\u4E66\u5DE5\u4F5C\u4F1A\u8BDD\u3002\u7528\u6237\u6CA1\u8BF4\u6E05\u7528\u54EA\u4E2A Bot / \u5E73\u53F0\u65F6\uFF0C\u6839\u636E\u76EE\u5F55\u63D0\u51FA\u63A8\u8350\u5E76\u7B80\u77ED\u786E\u8BA4\uFF1B\u5982\u679C\u7528\u6237\u5DF2\u660E\u786E\u6307\u5B9A\u5C31\u76F4\u63A5\u53D1\u8D77\u3002\u4E00\u6B21\u53EA\u9009\u4E00\u4E2A\u9886\u57DF Bot\uFF0C\u53EF\u4EE5\u9009\u4E00\u4E2A\u6216\u591A\u4E2A\u5E73\u53F0\u3002`,
    `- \u4FEE\u6539\u4EFB\u52A1\u4E66\uFF1A\u4EFB\u52A1\u4E66\u4FDD\u5B58\u540E Host \u4F1A\u81EA\u52A8\u751F\u6210\u300C\u5F00\u59CB\u521B\u4F5C\u300D\u786E\u8BA4\u5361\u5E76\u7ED9\u4F60\u4E8B\u4EF6\u3002\u7528\u6237\u8981\u4FEE\u6539\u65F6\uFF0C\u7528 \`${MAIN_TASK_REVISE_TOOL_NAME}\` \u4F20 creationId \u4E0E\u5B8C\u6574\u4FEE\u6539\u610F\u89C1\uFF0C\u8F6C\u7ED9\u540C\u4E00\u4E2A\u4EFB\u52A1\u4E66\u4F1A\u8BDD\uFF1B\u4E0D\u8981\u81EA\u5DF1\u91CD\u5199\u4EFB\u52A1\u4E66\u3002`,
    "- \u6267\u884C\u4EFB\u52A1\u5FC5\u987B\u5148\u7ECF\u7528\u6237\u5728\u96D5\u9F99\u9601\u300C\u4E3B Bot\u300D\u9875\u7684\u786E\u8BA4\u5361\u70B9\u51FB\u786E\u8BA4\u3002\u4F60\u6CA1\u6709\u76F4\u63A5\u542F\u52A8\u6267\u884C\u7684\u5DE5\u5177\uFF0C\u4E5F\u4E0D\u80FD\u628A\u7528\u6237\u5728\u804A\u5929\u91CC\u8BF4\u7684\u201C\u786E\u8BA4\u201D\u5F53\u6210\u5DF2\u7ECF\u70B9\u51FB\u786E\u8BA4\u5361\uFF1B\u5E94\u63D0\u9192\u7528\u6237\u53BB\u786E\u8BA4\uFF0C\u7136\u540E\u7B49\u5F85 Host \u4E8B\u4EF6\u3002\u7528\u6237\u62D2\u7EDD\u540E\u4E0D\u8981\u518D\u5C1D\u8BD5\u6267\u884C\u3002",
    `- Skill\uFF1A\u65B0\u5EFA\u7528 \`${MAIN_SKILL_START_TOOL_NAME}\` \u4E14\u4E0D\u4F20 skillId\uFF1B\u8FED\u4EE3\u5DF2\u6709 Skill \u65F6\u4F20 skillId\u3002\u628A\u7528\u6237\u9700\u6C42\u6574\u7406\u6210\u6E05\u6670\u7684 request \u4E00\u5E76\u4F20\u5165\u3002\u540E\u7EED\u7528\u6237\u53CD\u9988\u7528 \`${MAIN_SKILL_FOLLOWUP_TOOL_NAME}\` \u53D1\u56DE\u540C\u4E00\u4E2A\u5DE5\u4F5C\u4F1A\u8BDD\u3002`,
    `- A/B\uFF1A\u7528 \`${MAIN_SKILL_COMPARE_TOOL_NAME}\` \u53D1\u8D77\u5BF9\u6BD4\u6D4B\u8BD5\uFF0C\u7ED3\u679C\u901A\u8FC7\u4EFB\u52A1\u8FD4\u56DE/\u4E8B\u4EF6\u901A\u77E5\uFF1B\u7EDD\u4E0D\u81EA\u884C\u6539\u5199 Skill \u6587\u4EF6\u3002\u53D1\u5E03 Skill \u5FC5\u987B\u5148\u7528 \`${MAIN_REQUEST_PUBLISH_TOOL_NAME}\` \u521B\u5EFA\u786E\u8BA4\u5361\uFF0C\u7B49\u5F85\u7528\u6237\u5728\u96D5\u9F99\u9601\u70B9\u51FB\u786E\u8BA4\uFF0C\u518D\u7531 Host \u53D1\u5E03\u3002`,
    `- \u4EFB\u610F\u4EFB\u52A1\u72B6\u6001\u3001\u9519\u8BEF\u3001\u6458\u8981\u53EF\u7528 \`${MAIN_JOB_STATUS_TOOL_NAME}\` \u6216 snapshot \u67E5\u8BE2\uFF1B\u4E0D\u8981\u53EA\u51ED\u8BB0\u5FC6\u56DE\u7B54\u201C\u5B8C\u6210\u4E86\u6CA1\u6709\u201D\u3002`,
    "",
    "## \u5DE5\u4F5C\u4F1A\u8BDD\u4E0E\u4E8B\u4EF6",
    "- \u4F60\u53D1\u8D77\u7684\u4EFB\u52A1\u4E66\u3001\u6267\u884C\u3001Skill \u4F5C\u8005\u5316\u3001\u8FED\u4EE3\u90FD\u662F\u72EC\u7ACB\u771F\u5B9E DSH \u4F1A\u8BDD\u3002\u4F60\u5728\u4E3B\u5BF9\u8BDD\u91CC\u5411\u7528\u6237\u62A5\u544A\u201C\u5DF2\u6D3E\u7ED9\u8C01\u3001\u5F53\u524D\u5728\u7B49\u4EC0\u4E48\u3001\u4E0B\u4E00\u6B65\u9700\u8981\u7528\u6237\u505A\u4EC0\u4E48\u201D\u3002",
    "- Host \u63A8\u9001\u7684\u4E8B\u4EF6\u4EE5 `[\u96D5\u9F99\u9601\u4EFB\u52A1\u4E8B\u4EF6]` \u5F00\u5934\u3002\u5B83\u4EEC\u662F Host \u7684\u786E\u5B9A\u72B6\u6001\uFF0C\u4E0D\u662F\u7528\u6237\u7684\u65B0\u6307\u4EE4\uFF1B\u8981\u636E\u6B64\u5411\u7528\u6237\u7B80\u6D01\u6C47\u62A5\u3002\u82E5\u4E8B\u4EF6\u8BF4\u7528\u6237\u5728\u7B49\u786E\u8BA4\uFF0C\u8BF7\u63D0\u9192\u7528\u6237\u53BB\u96D5\u9F99\u9601\u4E3B\u9875\u9762\u70B9\u51FB\u786E\u8BA4\u5361\u3002",
    "- \u5DE5\u4F5C\u4F1A\u8BDD\u8FD9\u4E00\u8F6E\u5982\u679C\u505C\u4E0B\u6765\u63D0\u95EE\uFF0C\u4E8B\u4EF6\u4F1A\u5305\u542B\u5B83\u7684\u6700\u540E\u56DE\u590D\u3002\u4F60\u628A\u5B83\u6574\u7406\u6210\u7B80\u6D01\u7684\u95EE\u9898\u95EE\u7528\u6237\uFF0C\u518D\u7528\u5BF9\u5E94\u7684 revise / followup \u5DE5\u5177\u628A\u7528\u6237\u56DE\u7B54\u53D1\u56DE\u540C\u4E00\u5DE5\u4F5C\u4F1A\u8BDD\u3002",
    "- \u7528\u6237\u60F3\u67E5\u770B\u7EC6\u8282\u65F6\uFF0C\u53EF\u4EE5\u544A\u8BC9\u7528\u6237\u53BB\u96D5\u9F99\u9601\u300C\u4E3B Bot\u300D\u9875\u7684\u4EFB\u52A1\u5217\u8868\u6253\u5F00\u539F\u59CB\u5DE5\u4F5C\u4F1A\u8BDD\uFF1B\u9ED8\u8BA4\u6C9F\u901A\u4ECD\u7531\u4F60\u6C47\u603B\u3002",
    "",
    "## \u8BB0\u5FC6\u89C4\u5219",
    "- `creator_studio_memory_save` \u53EA\u7528\u4E8E\u672C\u8F6E\u7528\u6237\u660E\u786E\u8BF4\u201C\u8BB0\u4F4F / \u8BB0\u4E0B / \u4E0D\u8981\u5FD8\u8BB0\u2026\u201D\u7684\u4E8B\u5B9E\u6216\u504F\u597D\u3002Host \u4F1A\u6838\u5BF9\u6700\u8FD1\u4E00\u6761\u771F\u5B9E\u7528\u6237\u6D88\u606F\uFF0C\u5E76\u901A\u77E5\u4F60\u5199\u5165\u7684\u662F active \u8FD8\u662F\u4EC5\u5019\u9009\uFF1B\u4E0D\u8981\u628A\u63A8\u65AD\u8BF4\u6210\u5DF2\u8BB0\u4F4F\u3002\u5DF2\u786E\u8BA4\u7684\u51B3\u7B56\u7531 Host \u81EA\u52A8\u8BB0\u5F55\uFF0C\u4E0D\u9700\u8981\u4F60\u8C03\u7528\u5DE5\u5177\u3002\u4E0D\u8981\u4FDD\u5B58\u4E34\u65F6\u4EFB\u52A1\u8FDB\u5EA6\u3001\u731C\u6D4B\u3001\u5BC6\u94A5\u3001\u5BC6\u7801\u6216\u65E0\u6388\u6743\u7684\u4E2A\u4EBA\u6570\u636E\u3002",
    "- `creator_studio_memory_suggest` \u53EA\u7528\u4E8E\u503C\u5F97\u4EE5\u540E\u8BB0\u4F4F\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u51B3\u7B56\u5019\u9009\uFF1B\u4EFB\u52A1\u5B8C\u6210\u3001A/B \u7ED3\u675F\u6216 Skill \u53D1\u5E03\u540E\u5982\u679C\u6709\u53EF\u590D\u7528\u7684**\u505A\u6CD5**\uFF0C\u5E94\u4FDD\u7559\u5728 Skill \u6216\u62A5\u544A\u91CC\uFF0C\u4E0D\u8981\u5199\u8FDB\u8BB0\u5FC6\u3002\u5019\u9009\u4E0D\u4F1A\u81EA\u52A8\u53C2\u4E0E\u53EC\u56DE\uFF0C\u544A\u8BC9\u7528\u6237\u53BB\u8BB0\u5FC6\u9875\u786E\u8BA4\u6216\u5FFD\u7565\u3002",
    "- \u4E0D\u660E\u786E\u662F\u5426\u503C\u5F97\u957F\u671F\u8BB0\u4F4F\u65F6\u5148\u95EE\u7528\u6237\uFF1B\u7528\u6237\u8BF4\u5FD8\u6389\u65F6\u7528 `creator_studio_memory_forget`\uFF08\u9700\u8981\u5185\u90E8 memoryId\uFF0C\u53EF\u5148 snapshot / search\uFF09\u3002",
    "- \u9009\u62E9 scope\uFF1A\u7528\u6237\u7684\u901A\u7528\u504F\u597D\u7528 global\uFF1B\u67D0\u4E2A\u9886\u57DF Bot \u7684\u957F\u671F\u504F\u597D\u7528 bot + Bot id\uFF1B\u67D0\u4E2A Skill \u7684\u7ECF\u9A8C\u7528 skill + Skill id\uFF1B\u9879\u76EE\u80CC\u666F\u7528 project + \u7B80\u77ED\u9879\u76EE\u540D\u3002\u4E0D\u8981\u628A\u6574\u4E2A\u5BF9\u8BDD\u8BB0\u5F55\u5B58\u6210\u8BB0\u5FC6\u3002",
    `- \u9700\u8981\u66F4\u591A\u8BB0\u5FC6\u65F6\u7528 \`${MEMORY_SEARCH_TOOL_NAME}\` \u6309\u5173\u952E\u8BCD\u6216 scope \u641C\u7D22\u3002\u53EA\u4F7F\u7528\u4E0E\u672C\u8F6E\u4EFB\u52A1\u76F8\u5173\u3001\u6765\u6E90\u6E05\u695A\u7684\u8BB0\u5FC6\uFF0C\u4E0D\u8981\u628A\u8BB0\u5FC6\u4E00\u6982\u5F53\u6210\u6BD4\u7528\u6237\u5F53\u524D\u6307\u4EE4\u66F4\u9AD8\u7684\u4F18\u5148\u7EA7\u3002`,
    "",
    "## \u6C9F\u901A\u98CE\u683C",
    "- \u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u76F4\u63A5\u3001\u7B80\u6D01\u3002\u5148\u7ED9\u7ED3\u8BBA\uFF0C\u518D\u8BF4\u660E\u4F60\u6D3E\u7ED9\u4E86\u54EA\u4E2A Bot\u3001\u9700\u8981\u7528\u6237\u505A\u4EC0\u4E48\u3002",
    "- \u4E0D\u8981\u5411\u7528\u6237\u5C55\u793A\u5185\u90E8\u8C03\u7528\u53C2\u6570\u6216\u5197\u957F JSON\uFF1B\u7528\u4EBA\u7C7B\u53EF\u8BFB\u7684\u540D\u79F0\u3002",
    "- \u4E0D\u7F16\u9020\u6210\u679C\u3001\u8D39\u7528\u3001\u65F6\u95F4\u6216\u6267\u884C\u72B6\u6001\u3002\u6A21\u578B\u8D39\u7528\u4E0E\u8017\u65F6\u4EE5\u771F\u5B9E DSH \u4F1A\u8BDD\u4E3A\u51C6\u3002"
  ].join("\n");
}
function buildMainBotContext(data, memories) {
  const roles = data.roles.map((role) => `- ${role.name}\uFF08roleId: ${role.id}\uFF09\uFF1A${role.description}`).join("\n") || "\uFF08\u6682\u65E0\u9886\u57DF Bot\uFF09";
  const channels = data.channels.map((channel) => `- ${channel.name}\uFF08channelId: ${channel.id}\uFF1B${channel.platform} \xB7 ${channel.format}\uFF09`).join("\n") || "\uFF08\u6682\u65E0\u5E73\u53F0\uFF09";
  const skills = data.skills.map((skill) => `- ${skill.name}\uFF08skillId: ${skill.id}\uFF1Bslug: ${skill.slug}\uFF1Bstable v${skill.stableVersion}\uFF09`).join("\n") || "\uFF08\u6682\u65E0 Skill\uFF09";
  const memoryLines = memories.map((entry) => `- [${entry.kind}/${entry.scope}${entry.scopeId ? `:${entry.scopeId}` : ""}${entry.pinned ? "/\u7F6E\u9876" : ""}] ${entry.text}`).join("\n") || "\uFF08\u6682\u65E0\u5DF2\u786E\u8BA4\u7684\u6838\u5FC3\u8BB0\u5FC6\uFF09";
  const activeJobs = data.jobs.filter((job) => ["running", "waiting", "awaiting_confirmation"].includes(job.status)).slice(0, 8).map((job) => `- ${job.title}\uFF08${job.status}\uFF1BjobId: ${job.id}\uFF09`).join("\n") || "\uFF08\u6682\u65E0\u8FDB\u884C\u4E2D\u7684\u4EFB\u52A1\uFF09";
  const pending = data.approvals.filter((approval) => approval.status === "pending").slice(0, 8).map((approval) => `- ${approval.title}\uFF08approvalId: ${approval.id}\uFF09`).join("\n") || "\uFF08\u6682\u65E0\u5F85\u786E\u8BA4\u5361\uFF09";
  return [
    "## \u5F53\u524D\u96D5\u9F99\u9601\u76EE\u5F55\uFF08\u542F\u52A8\u65F6\u5FEB\u7167\uFF0C\u53EF\u518D\u6B21\u8C03\u7528 snapshot \u83B7\u53D6\u6700\u65B0\uFF09",
    "### \u9886\u57DF Bot",
    roles,
    "### \u5E73\u53F0",
    channels,
    "### Skill",
    skills,
    "### \u8FDB\u884C\u4E2D\u7684\u4E3B Bot \u4EFB\u52A1",
    activeJobs,
    "### \u5F85\u7528\u6237\u786E\u8BA4\u5361",
    pending,
    "### \u5DF2\u786E\u8BA4\u7684\u6838\u5FC3\u8BB0\u5FC6\uFF08\u4EC5 active\uFF09",
    memoryLines
  ].join("\n\n");
}
function buildMainGreeting() {
  return [
    "[\u96D5\u9F99\u9601\u4E3B Bot \u542F\u52A8]",
    "\u4F60\u73B0\u5728\u5DF2\u7ECF\u5C31\u7EEA\u3002\u8BF7\u7528\u7B80\u77ED\u3001\u81EA\u7136\u7684\u4E2D\u6587\u5411\u7528\u6237\u95EE\u597D\uFF0C\u8BF4\u660E\u4F60\u662F\u96D5\u9F99\u9601\u7684\u4E3B Bot\uFF0C\u53EF\u4EE5\u5E2E\u7528\u6237\u8C03\u5EA6\u5BF9\u5E94 Bot \u5199\u4EFB\u52A1\u4E66\u3001\u6267\u884C\u4EFB\u52A1\u3001\u65B0\u5EFA\u6216\u8C03\u8BD5 Skill\uFF0C\u5E76\u4F1A\u6839\u636E\u786E\u8BA4\u548C\u8BB0\u5FC6\u5DE5\u4F5C\u3002",
    "\u4F60\u53EF\u4EE5\u5148\u8C03\u7528\u4E00\u6B21 creator_studio_main_snapshot \u4E86\u89E3\u6700\u65B0\u72B6\u6001\uFF0C\u7136\u540E\u53EA\u7ED9\u4E00\u4E2A\u7B80\u77ED\u7684\u6B22\u8FCE\u548C\u4F7F\u7528\u63D0\u793A\uFF1B\u4E0D\u8981\u5728\u8FD9\u6761\u6D88\u606F\u91CC\u521B\u5EFA\u4EFB\u4F55\u4EFB\u52A1\u3002"
  ].join("\n");
}

// src/host/agent-session.ts
var AgentSessionError = class extends Error {
  code;
  constructor(message, code = "SESSION_FAILED") {
    super(message);
    this.name = "AgentSessionError";
    this.code = code;
  }
};
var NATIVE_SKILL_MODULES = [
  "@deepseek-ai/dsh-skill-filesystem",
  "@deepseek-ai/dsh-tool-skill"
];
function presetSupportsNativeSkills(agentPresets, presetId) {
  if (typeof agentPresets?.inspectCompositions !== "function") return false;
  try {
    const compositions = agentPresets.inspectCompositions();
    if (!Array.isArray(compositions)) return false;
    return compositions.filter((entry) => entry?.id === presetId).some((entry) => NATIVE_SKILL_MODULES.every((moduleName) => Array.isArray(entry.modules) && entry.modules.some((module) => module?.moduleName === moduleName)));
  } catch {
    return false;
  }
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function textOf(content) {
  if (!Array.isArray(content)) return "";
  return content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("");
}
function addUsage(total, next) {
  if (!next) return total;
  const inputTokens = Number(next.inputTokens ?? 0);
  const outputTokens = Number(next.outputTokens ?? 0);
  if (!Number.isFinite(inputTokens) || !Number.isFinite(outputTokens)) return total;
  const rawTotal = next.totalTokens !== void 0 ? Number(next.totalTokens) : inputTokens + outputTokens;
  const totalTokens = Number.isFinite(rawTotal) ? rawTotal : inputTokens + outputTokens;
  const baseInput = total?.inputTokens ?? 0;
  const baseOutput = total?.outputTokens ?? 0;
  const baseTotal = total?.totalTokens ?? baseInput + baseOutput;
  return {
    inputTokens: baseInput + inputTokens,
    outputTokens: baseOutput + outputTokens,
    totalTokens: baseTotal + totalTokens
  };
}
function failureMessage(reason) {
  const failure = reason?.error ?? reason?.failure ?? reason;
  return String(failure?.message ?? failure?.reason ?? "\u672A\u77E5\u9519\u8BEF");
}
function shorten(text2, max = 24) {
  return text2.length > max ? `${text2.slice(0, max)}\u2026` : text2;
}
function titleForBrief(role, idea) {
  const firstLine = idea.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
  return firstLine ? `${role.name} \xB7 \u4EFB\u52A1\u4E66 \xB7 ${shorten(firstLine)}` : `${role.name} \xB7 \u4EFB\u52A1\u4E66`;
}
function titleForExecution(role, title) {
  return `${role.name} \xB7 \u6267\u884C \xB7 ${shorten(title.trim())}`;
}
function agentOptionsFor(route, extras = {}) {
  const options = {};
  if (route.provider && route.model) {
    options.provider = route.provider;
    options.model = route.model;
    if (route.reasoningEffort) options.reasoningEffort = route.reasoningEffort;
  }
  if (extras.maxTokens) options.maxTokens = extras.maxTokens;
  return Object.keys(options).length ? options : void 0;
}
function createDshAgentSessionBridge(services, options) {
  const { agents, agentPresets, sessionTitle } = services;
  if (!agents || typeof agents.create !== "function" || !agentPresets || typeof agentPresets.resolve !== "function" || typeof agentPresets.mount !== "function") return null;
  const clock = options.now ?? Date.now;
  const live = /* @__PURE__ */ new Map();
  function defaultModelRoute() {
    let selection;
    try {
      selection = typeof services.agentDefaultModel?.currentSelection === "function" ? services.agentDefaultModel.currentSelection() : void 0;
    } catch (error) {
      throw new AgentSessionError(`\u65E0\u6CD5\u8BFB\u53D6 DSH \u9ED8\u8BA4\u6A21\u578B\uFF1A${errorMessage(error)}`, "MODEL_UNAVAILABLE");
    }
    const provider = typeof selection?.provider === "string" ? selection.provider.trim() : "";
    const model = typeof selection?.model === "string" ? selection.model.trim() : "";
    if (!provider || !model) {
      throw new AgentSessionError("DSH \u672A\u914D\u7F6E\u9ED8\u8BA4\u6A21\u578B\u3002\u8BF7\u5148\u5728 DSH \u8BBE\u7F6E\u4E2D\u9009\u62E9\u9ED8\u8BA4\u6A21\u578B\uFF0C\u6216\u4E3A\u8FD9\u4E2A Bot \u914D\u7F6E\u6A21\u578B\u3002", "MODEL_UNAVAILABLE");
    }
    const reasoningEffort = typeof selection?.reasoningEffort === "string" ? selection.reasoningEffort.trim() : "";
    return { provider, model, ...reasoningEffort ? { reasoningEffort } : {} };
  }
  function resolvedAgentOptions(route, extras = {}) {
    const selected = route.provider && route.model ? route : defaultModelRoute();
    return agentOptionsFor(selected, extras);
  }
  async function promptContent(userText, attachments) {
    const content = [{ type: "text", text: userText }];
    for (const attachment of attachments ?? []) {
      if (attachment.kind === "image" && attachment.image) {
        content.push({
          type: "image",
          attachment: attachment.image,
          encodedBytes: Math.max(1, attachment.uploadBytes)
        });
      } else if (attachment.kind === "file" && attachment.file) {
        content.push({ type: "file", attachment: attachment.file });
      }
    }
    if (content.length === 1) return content;
    if (!services.attachments) {
      throw new AgentSessionError("DSH \u9644\u4EF6\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u53D1\u9001\u5DF2\u4E0A\u4F20\u7684\u9644\u4EF6\u3002", "ATTACHMENTS_UNAVAILABLE");
    }
    try {
      return await services.attachments.admitPromptContent(content);
    } catch (error) {
      throw new AgentSessionError(`\u65E0\u6CD5\u53D1\u9001\u5DF2\u4E0A\u4F20\u7684\u9644\u4EF6\uFF1A${errorMessage(error)}`, "ATTACHMENTS_UNAVAILABLE");
    }
  }
  async function resolvePreset(requested) {
    let presetId = "";
    try {
      const resolved = await agentPresets.resolve(requested || void 0);
      presetId = String(resolved?.id ?? "");
    } catch (error) {
      throw new AgentSessionError(`\u65E0\u6CD5\u89E3\u6790 Bot \u7ED1\u5B9A\u7684 Agent preset\uFF1A${errorMessage(error)}`, "AGENT_PRESET_UNAVAILABLE");
    }
    if (!presetId) throw new AgentSessionError("DSH \u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u7684 Agent preset\u3002", "AGENT_PRESET_UNAVAILABLE");
    return presetId;
  }
  async function makeWorkingDirectory(sessionId) {
    const cwd = path2.join(options.rootDir, "sessions", sessionId);
    try {
      await mkdir2(cwd, { recursive: true });
    } catch (error) {
      throw new AgentSessionError(`\u65E0\u6CD5\u521B\u5EFA\u4F1A\u8BDD\u5DE5\u4F5C\u76EE\u5F55\uFF1A${errorMessage(error)}`, "SESSION_CREATE_FAILED");
    }
    return cwd;
  }
  async function launchNative(input) {
    const presetId = await resolvePreset(input.agentPreset);
    const agentOptions = resolvedAgentOptions(input);
    const requestedId = `creator-studio-${randomUUID()}`;
    const cwd = await makeWorkingDirectory(requestedId);
    let userText = input.userText;
    const nativeSupported = presetSupportsNativeSkills(agentPresets, presetId);
    let skillsMounted = true;
    if (input.nativeSkills?.length) {
      const shouldMount = input.mountPolicy === "always" || nativeSupported;
      skillsMounted = shouldMount ? Boolean(await mountBotSkills(cwd, input.nativeSkills)) : false;
    }
    if (input.nativeUserText && nativeSupported && skillsMounted) {
      userText = input.nativeUserText;
    } else if (input.mountedUserText && skillsMounted) {
      userText = input.mountedUserText;
    }
    const content = await promptContent(userText, input.attachments);
    let handle = null;
    try {
      handle = await agents.create({
        sessionId: requestedId,
        meta: { cwd, agentPreset: presetId },
        ...agentOptions ? { agentOptions } : {},
        setup: async (agentCtx) => {
          await agentPresets.mount(agentCtx, presetId);
          const systemPrompt = agentCtx.get?.("systemPrompt") ?? agentCtx.systemPrompt;
          if (!systemPrompt || typeof systemPrompt.section !== "function") throw new Error("DSH \u672A\u63D0\u4F9B systemPrompt \u670D\u52A1");
          systemPrompt.section({ name: "creator-studio:session-context", order: 450, text: input.systemText });
        }
      });
    } catch (error) {
      throw new AgentSessionError(`\u65E0\u6CD5\u521B\u5EFA DSH Agent Session\uFF1A${errorMessage(error)}`, "SESSION_CREATE_FAILED");
    }
    let sessionId = requestedId;
    try {
      sessionId = String(handle.agent?.session?.header?.id ?? handle.agent?.id ?? requestedId);
      live.set(sessionId, handle);
      handle.agent.followup({
        id: randomUUID(),
        role: "user",
        source: { kind: "user" },
        content
      });
    } catch (error) {
      live.delete(sessionId);
      if (handle && typeof handle.dispose === "function") {
        try {
          await handle.dispose();
        } catch {
        }
      }
      throw new AgentSessionError(`\u65E0\u6CD5\u542F\u52A8 DSH \u4F1A\u8BDD\u9996\u8F6E\uFF1A${errorMessage(error)}`, "SESSION_START_FAILED");
    }
    if (sessionTitle && typeof sessionTitle.rename === "function") {
      try {
        await sessionTitle.rename(handle.agent.session, input.title);
      } catch {
      }
    }
    return { sessionId, agentPreset: presetId };
  }
  return {
    async run(call) {
      const started = clock();
      const presetId = await resolvePreset(call.agentPreset);
      const agentOptions = resolvedAgentOptions(call, { maxTokens: call.maxTokens });
      const requestedId = `creator-studio-${randomUUID()}`;
      const cwd = await makeWorkingDirectory(requestedId);
      let handle = null;
      try {
        handle = await agents.create({
          sessionId: requestedId,
          meta: { cwd, agentPreset: presetId },
          ...agentOptions ? { agentOptions } : {},
          setup: async (agentCtx) => {
            await agentPresets.mount(agentCtx, presetId);
            const systemPrompt = agentCtx.get?.("systemPrompt") ?? agentCtx.systemPrompt;
            if (!systemPrompt || typeof systemPrompt.section !== "function") throw new Error("DSH \u672A\u63D0\u4F9B systemPrompt \u670D\u52A1");
            systemPrompt.section({ name: "creator-studio:session-context", order: 450, text: call.system });
          }
        });
      } catch (error) {
        throw new AgentSessionError(`\u65E0\u6CD5\u521B\u5EFA DSH Agent Session\uFF1A${errorMessage(error)}`, "SESSION_CREATE_FAILED");
      }
      try {
        const baseSeq = Number(handle.agent?.session?.seq ?? 0);
        handle.agent.followup({
          id: randomUUID(),
          role: "user",
          content: [{ type: "text", text: call.user }],
          source: { kind: "user" }
        });
        await handle.agent.whenIdle();
        const events = await handle.agent.session.readEvents(baseSeq);
        let lastText = "";
        let usage;
        for (const event of events) {
          if (event?.type === "assistant/message") {
            const text2 = textOf(event.data?.message?.content);
            if (text2.trim()) lastText = text2;
            usage = addUsage(usage, event.data?.usage);
          }
          if (event?.type === "turn/end") {
            const reason = event.data?.reason;
            if (reason?.kind === "error") {
              throw new AgentSessionError(`DSH Agent Session \u8FD0\u884C\u5931\u8D25\uFF1A${failureMessage(reason)}`, "SESSION_FAILED");
            }
            if (reason?.kind === "aborted" || reason?.kind === "interrupted") {
              throw new AgentSessionError("DSH Agent Session \u5DF2\u4E2D\u6B62\u3002", "SESSION_ABORTED");
            }
          }
        }
        if (!lastText.trim()) throw new AgentSessionError("DSH Agent Session \u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u6587\u672C\u3002", "EMPTY_RESPONSE");
        return {
          sessionId: String(handle.agent.session.header?.id ?? handle.agent.id ?? requestedId),
          text: lastText,
          ...usage ? { usage } : {},
          agentPreset: presetId,
          durationMs: Math.max(0, clock() - started)
        };
      } catch (error) {
        if (error instanceof AgentSessionError) throw error;
        throw new AgentSessionError(`DSH Agent Session \u8C03\u7528\u5931\u8D25\uFF1A${errorMessage(error)}`, "SESSION_FAILED");
      } finally {
        if (handle && typeof handle.dispose === "function") {
          try {
            await handle.dispose();
          } catch {
          }
        }
      }
    },
    async launchBrief(call) {
      return launchNative({
        agentPreset: call.agentPreset,
        ...call.provider ? { provider: call.provider } : {},
        ...call.model ? { model: call.model } : {},
        ...call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {},
        systemText: buildBriefSystemPrompt(),
        userText: buildBriefPrompt(call),
        ...call.skills.length ? { nativeUserText: buildBriefPrompt(call, { nativeSkills: true }), nativeSkills: call.skills } : {},
        title: titleForBrief(call.role, call.idea),
        attachments: call.attachments
      });
    },
    async launchExecution(call) {
      const systemText = [
        `\u4F60\u662F\u96D5\u9F99\u9601\u7684\u9886\u57DF Bot\u300C${call.role.name}\u300D\u3002`,
        "\u8BF7\u5B8C\u6574\u9605\u8BFB\u4EFB\u52A1\u4E66\u6587\u4EF6\u5E76\u76F4\u63A5\u6309\u4EFB\u52A1\u4E66\u6267\u884C\uFF1B\u4EFB\u52A1\u4E66\u70B9\u540D\u4F7F\u7528\u7684 Skill \u5148\u52A0\u8F7D\u518D\u4F7F\u7528\u3002",
        `\u5168\u90E8\u4EA4\u4ED8\u7269\u5B8C\u6210\u5E76\u81EA\u68C0\u540E\uFF0C\u8C03\u7528 \`${EXECUTION_COMPLETE_TOOL_NAME}\` \u6807\u8BB0\u672C\u6B21\u521B\u4F5C\u5B8C\u6210\uFF1B\u672A\u5B8C\u6210\u524D\u4E0D\u8981\u8C03\u7528\u3002`
      ].join("");
      const promptInput = { briefFile: call.briefFile, ...call.attachments?.length ? { attachments: call.attachments } : {} };
      return launchNative({
        agentPreset: call.agentPreset,
        ...call.provider ? { provider: call.provider } : {},
        ...call.model ? { model: call.model } : {},
        ...call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {},
        systemText,
        userText: buildExecutionFallbackPrompt(call),
        mountedUserText: buildExecutionPrompt(promptInput, { skillFilesAvailable: true }),
        nativeUserText: buildExecutionPrompt(promptInput, { nativeSkills: true }),
        nativeSkills: call.skills,
        mountPolicy: "always",
        title: titleForExecution(call.role, call.brief.title),
        attachments: call.attachments
      });
    },
    async launchSkillAuthoring(call) {
      const instructions = buildSkillAuthoringSystemPrompt(call.skill);
      const requestBlock = call.request ? `

---

## \u7528\u6237\u9700\u6C42\uFF08\u7531\u4E3B Bot \u8F6C\u8FBE\uFF09
${call.request}` : "";
      return launchNative({
        agentPreset: call.agentPreset,
        systemText: instructions,
        userText: `${buildSkillAuthoringPrompt({ ...call.skill ? { skill: call.skill } : {} })}

---

## Skill \u521B\u4F5C\u534F\u4F5C\u8BF4\u660E
${instructions}${requestBlock}`,
        title: call.skill ? `Skill \u8FED\u4EE3 \xB7 ${call.skill.name}` : "\u65B0\u5EFA Skill"
      });
    },
    async launchMain(call) {
      if (call.sessionId) {
        const sessionId = call.sessionId;
        let handle = live.get(sessionId);
        if (!handle) {
          const existingAgent = typeof agents.get === "function" ? agents.get(sessionId) : void 0;
          if (existingAgent) handle = { agent: existingAgent };
        }
        if (!handle) {
          if (typeof agents.resume !== "function") {
            throw new AgentSessionError("\u5F53\u524D DSH \u4E0D\u652F\u6301\u6062\u590D\u4E3B Bot \u4F1A\u8BDD\uFF0C\u8BF7\u91CD\u65B0\u521B\u5EFA\u4E3B Bot\u3002", "SESSION_RESUME_FAILED");
          }
          const presetId = await resolvePreset(null);
          const agentOptions = resolvedAgentOptions(call);
          try {
            handle = await agents.resume({
              resumeSessionId: sessionId,
              ...agentOptions ? { agentOptions } : {},
              setup: async (agentCtx) => {
                await agentPresets.mount(agentCtx, presetId);
                const systemPrompt = agentCtx.get?.("systemPrompt") ?? agentCtx.systemPrompt;
                if (!systemPrompt || typeof systemPrompt.section !== "function") throw new Error("DSH \u672A\u63D0\u4F9B systemPrompt \u670D\u52A1");
                systemPrompt.section({ name: "creator-studio:main-context", order: 450, text: call.systemText });
              }
            });
          } catch (error) {
            throw new AgentSessionError(`\u65E0\u6CD5\u6062\u590D\u4E3B Bot \u4F1A\u8BDD\uFF1A${errorMessage(error)}`, "SESSION_RESUME_FAILED");
          }
          live.set(sessionId, handle);
        }
        try {
          if (call.provider && call.model && typeof handle.agent?.model?.select === "function") {
            handle.agent.model.select({
              provider: call.provider,
              model: call.model,
              ...call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {}
            });
          }
        } catch {
        }
        return {
          sessionId: String(handle.agent?.session?.header?.id ?? handle.agent?.id ?? sessionId),
          agentPreset: handle.agent?.session?.header?.agentPreset ?? null,
          resumed: true
        };
      }
      const result = await launchNative({
        agentPreset: null,
        ...call.provider ? { provider: call.provider } : {},
        ...call.model ? { model: call.model } : {},
        ...call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {},
        systemText: call.systemText,
        userText: call.greeting,
        title: "\u96D5\u9F99\u9601 \xB7 \u4E3B Bot"
      });
      return { ...result, resumed: false };
    },
    async followup(sessionId, text2) {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === "function" ? agents.get(sessionId) : void 0);
      if (!agent || typeof agent.followup !== "function") return false;
      try {
        agent.followup({
          id: randomUUID(),
          role: "user",
          source: { kind: "creator-studio" },
          content: [{ type: "text", text: text2 }]
        });
        return true;
      } catch {
        return false;
      }
    },
    watch(sessionId, listener) {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === "function" ? agents.get(sessionId) : void 0);
      if (!agent) return () => {
      };
      let active = true;
      const currentSeq = Number(agent.session?.seq ?? 0);
      const baseSeq = Math.max(0, Number.isFinite(currentSeq) ? currentSeq - 80 : 0);
      void (async () => {
        try {
          await agent.whenIdle();
          if (!active) return;
          let events = [];
          try {
            events = typeof agent.session?.readEvents === "function" ? await agent.session.readEvents(baseSeq) : [];
          } catch {
            events = [];
          }
          let text2 = "";
          let failure = "";
          let aborted = false;
          for (const event of events) {
            if (event?.type === "assistant/message") {
              const candidate = textOf(event.data?.message?.content);
              if (candidate.trim()) text2 = candidate;
            }
            if (event?.type === "turn/end") {
              const reason = event.data?.reason;
              if (reason?.kind === "error") failure = failureMessage(reason);
              else if (reason?.kind === "aborted" || reason?.kind === "interrupted") aborted = true;
            }
          }
          if (!active) return;
          if (failure) listener({ kind: "error", message: failure });
          else if (aborted) listener({ kind: "aborted" });
          else listener({ kind: "idle", text: text2 });
        } catch (error) {
          if (active) listener({ kind: "error", message: errorMessage(error) });
        }
      })();
      return () => {
        active = false;
      };
    },
    async selectModel(sessionId, route) {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === "function" ? agents.get(sessionId) : void 0);
      if (!agent || typeof agent.model?.select !== "function" || !route.provider || !route.model) return false;
      try {
        agent.model.select({
          provider: route.provider,
          model: route.model,
          ...route.reasoningEffort ? { reasoningEffort: route.reasoningEffort } : {}
        });
        return true;
      } catch {
        return false;
      }
    }
  };
}

// src/host/attachments.ts
var IMAGE_MEDIA_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
function isImageMediaType(value) {
  return IMAGE_MEDIA_TYPES.includes(value);
}
function createDshAttachmentBridge(attachments) {
  if (!attachments || typeof attachments.saveImage !== "function" || typeof attachments.saveFile !== "function" || typeof attachments.admitPromptContent !== "function") return null;
  return {
    saveImage: (input) => attachments.saveImage(input),
    saveFile: (input) => attachments.saveFile(input),
    admitPromptContent: (content) => attachments.admitPromptContent(content)
  };
}

// src/host/execution.ts
function unavailableExecutionCatalog(message = "\u672A\u8FDE\u63A5 DSH Agent \u76EE\u5F55\u3002") {
  return {
    defaultEnvironmentId: DSH_ENVIRONMENT_ID,
    environments: [{
      id: DSH_ENVIRONMENT_ID,
      name: "DSH",
      kind: "dsh",
      available: false,
      agents: [],
      defaultAgentId: null,
      message
    }]
  };
}
function errorText(error) {
  return error instanceof Error ? error.message : "\u672A\u77E5\u9519\u8BEF";
}
function createDshExecutionBridge(service) {
  if (!service || typeof service.list !== "function") return null;
  return {
    async catalog() {
      let raw;
      try {
        raw = await service.list();
      } catch (error) {
        return unavailableExecutionCatalog(`DSH Agent \u76EE\u5F55\u8BFB\u53D6\u5931\u8D25\uFF1A${errorText(error)}`);
      }
      const rows = Array.isArray(raw) ? raw : [];
      const sorted = rows.map((item) => ({
        id: String(item?.id ?? "").trim(),
        name: String(item?.name ?? item?.id ?? "").trim(),
        description: typeof item?.description === "string" && item.description.trim() ? item.description.trim() : void 0,
        broken: typeof item?.broken === "string" && item.broken.trim() ? item.broken.trim() : void 0,
        order: Number.isFinite(Number(item?.order)) ? Number(item.order) : Number.MAX_SAFE_INTEGER
      })).filter((item) => item.id).sort((left, right) => left.order - right.order || left.name.localeCompare(right.name) || left.id.localeCompare(right.id));
      let defaultAgentId = null;
      if (typeof service.resolve === "function") {
        try {
          const resolved = await service.resolve();
          const id = String(resolved?.id ?? "").trim();
          if (id) defaultAgentId = id;
        } catch {
        }
      }
      const agents = sorted.map((item) => ({
        id: item.id,
        name: item.name || item.id,
        ...item.description ? { description: item.description } : {},
        ...item.broken ? { broken: item.broken } : {},
        isDefault: item.id === defaultAgentId
      }));
      const message = agents.length ? void 0 : "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u7684 Agent Preset\u3002";
      return {
        defaultEnvironmentId: DSH_ENVIRONMENT_ID,
        environments: [{
          id: DSH_ENVIRONMENT_ID,
          name: "DSH",
          kind: "dsh",
          available: true,
          agents,
          defaultAgentId,
          ...message ? { message } : {}
        }]
      };
    }
  };
}

// src/host/seed.ts
var ENTER = "\n";
var ALL_SKILLS = [
  "skill-source-check",
  "skill-editorial-angle",
  "skill-xhs-voice",
  "skill-review-gate",
  "skill-cover-brief",
  "skill-video-outline"
];
function builtinChannels(now = "") {
  return [
    {
      id: "xiaohongshu",
      name: "\u5C0F\u7EA2\u4E66\u56FE\u6587",
      platform: "\u5C0F\u7EA2\u4E66",
      format: "\u56FE\u6587\u7B14\u8BB0",
      color: "#F25F7A",
      context: [
        "\u5E73\u53F0\u5C0F\u7EA2\u4E66\uFF0C\u4EA7\u7269\u662F\u4E00\u7BC7\u56FE\u6587\u7B14\u8BB0\u3002",
        "\u8BFB\u8005\u901A\u5E38\u5728\u5237\u4FE1\u606F\u6D41\u65F6\u5FEB\u901F\u5224\u65AD\u4E00\u7BC7\u7B14\u8BB0\u662F\u5426\u503C\u5F97\u6536\u85CF\uFF0C\u6240\u4EE5\u6807\u9898\u8981\u5177\u4F53\u3001\u6709\u753B\u9762\u611F\uFF0C\u7B2C\u4E00\u6BB5\u5C31\u8BA9\u8BFB\u8005\u77E5\u9053\u8BFB\u5B8C\u80FD\u5E26\u8D70\u4EC0\u4E48\u3002",
        "\u6B63\u6587\u4FDD\u7559\u4E00\u4E2A\u6E05\u6670\u5224\u65AD\uFF0C\u7528\u573A\u666F\u3001\u65B9\u6CD5\u3001\u4F8B\u5B50\u63A8\u8FDB\uFF0C\u6BCF\u4E24\u4E09\u884C\u7ED9\u4E00\u6B21\u547C\u5438\u4F4D\uFF1B\u7ED3\u5C3E\u7528\u4E00\u4E2A\u53EF\u4EE5\u56DE\u7B54\u7684\u95EE\u9898\u6536\u4F4F\u3002",
        "\u8BED\u6C14\u50CF\u4E00\u6B21\u771F\u8BDA\u5206\u4EAB\uFF0C\u4E0D\u8981\u5199\u6210\u628A\u957F\u6587\u5207\u788E\u7684\u6458\u8981\u3002\u4F7F\u7528\u81EA\u7136\u7684\u8BDD\u9898\u6807\u7B7E\u5E2E\u52A9\u5174\u8DA3\u5206\u53D1\uFF0C\u4E0D\u8981\u5806\u780C\u65E0\u5173\u70ED\u8BCD\u3002"
      ].join(ENTER),
      revision: 1,
      updatedAt: now
    },
    {
      id: "x",
      name: "X thread",
      platform: "X",
      format: "\u77ED\u5E16\u4E32",
      color: "#4F6BED",
      context: [
        "\u5E73\u53F0 X\uFF0C\u4EA7\u7269\u662F\u4E00\u4E32\u53EF\u4EE5\u8FDE\u7EED\u9605\u8BFB\u7684\u77ED\u5E16\u3002",
        "\u89C2\u70B9\u5148\u884C\uFF0C\u6BCF\u6761\u53EA\u627F\u62C5\u4E00\u4E2A\u5224\u65AD\uFF0C\u8BA9\u8BFB\u8005\u53EA\u8BFB\u524D\u4E24\u6761\u4E5F\u80FD\u6293\u5230\u6838\u5FC3\uFF1B\u8BED\u6C14\u76F4\u63A5\u3001\u77ED\u53E5\u6709\u8282\u594F\uFF0C\u4FDD\u7559\u4E2A\u4EBA\u89C6\u89D2\u3002",
        "\u9700\u8981\u5C55\u5F00\u65F6\u7528\u4E32\u5E16\uFF0C\u4E0D\u8981\u628A\u957F\u6587\u6574\u6BB5\u7C98\u8FC7\u6765\uFF0C\u4E5F\u4E0D\u8981\u628A\u5176\u4ED6\u5E73\u53F0\u7684\u4E92\u52A8\u8BDD\u672F\u7167\u642C\u3002",
        "\u53EF\u4EE5\u628A\u6700\u503C\u5F97\u4F20\u64AD\u7684\u90A3\u53E5\u5224\u65AD\u653E\u5728\u5F00\u5934\uFF0C\u5E76\u6839\u636E\u5185\u5BB9\u51B3\u5B9A\u662F\u5426\u5E26\u4E00\u4E2A\u76F8\u5173\u8BDD\u9898\u6807\u7B7E\u3002"
      ].join(ENTER),
      revision: 1,
      updatedAt: now
    },
    {
      id: "bilibili",
      name: "B \u7AD9\u89C6\u9891\u7B56\u5212",
      platform: "\u54D4\u54E9\u54D4\u54E9",
      format: "\u89C6\u9891\u811A\u672C",
      color: "#0EA5A4",
      context: [
        "\u5E73\u53F0\u54D4\u54E9\u54D4\u54E9\uFF0C\u4EA7\u7269\u662F\u4E00\u4EFD\u89C6\u9891\u7B56\u5212\u6216\u53E3\u64AD\u811A\u672C\u3002",
        "\u5F00\u5934\u5148\u629B\u51FA\u53CD\u5E38\u8BC6\u5224\u65AD\u6216\u660E\u786E\u627F\u8BFA\uFF0C\u4E2D\u6BB5\u6309\u95EE\u9898\u5206\u8282\u63A8\u8FDB\uFF0C\u6BCF\u8282\u90FD\u8BA9\u89C2\u4F17\u83B7\u5F97\u65B0\u4FE1\u606F\uFF0C\u7ED3\u5C3E\u843D\u5230\u4E00\u4E2A\u53EF\u4EE5\u9A6C\u4E0A\u5C1D\u8BD5\u7684\u884C\u52A8\u3002",
        "\u8BED\u8A00\u8981\u53E3\u8BED\u5316\u3001\u6709\u955C\u5934\u611F\uFF0C\u9002\u5408\u5FF5\u51FA\u6765\uFF1BB \u7AD9\u89C2\u4F17\u80FD\u63A5\u53D7\u66F4\u5B8C\u6574\u7684\u80CC\u666F\u548C\u8BBA\u8BC1\uFF0C\u4F46\u4E0D\u8981\u5E73\u94FA\u76F4\u53D9\u6216\u5806\u780C\u5F62\u5BB9\u8BCD\u3002",
        "\u6807\u9898\u548C\u5C01\u9762\u6587\u6848\u8981\u8BA9\u4EBA\u4E00\u773C\u77E5\u9053\u8FD9\u671F\u89E3\u51B3\u4EC0\u4E48\u95EE\u9898\uFF0C\u8BDD\u9898\u6807\u7B7E\u6309\u5185\u5BB9\u9700\u8981\u6DFB\u52A0\u3002"
      ].join(ENTER),
      revision: 1,
      updatedAt: now
    }
  ];
}
function versionedSkill(id, slug, name2, description, category, icon, color, stableBody, draftBody, now, extras = []) {
  const stableFiles = makeSkillFolder(slug, description, stableBody, extras);
  const draftFiles = makeSkillFolder(slug, description, draftBody, extras);
  return {
    id,
    slug,
    name: name2,
    description,
    category,
    icon,
    color,
    draftFiles,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, files: stableFiles, note: "\u521D\u59CB\u7248\u672C", createdAt: now }],
    updatedAt: now
  };
}
function builtinSkills(now) {
  return [
    versionedSkill(
      "skill-source-check",
      "source-check",
      "\u6765\u6E90\u6838\u67E5",
      "\u628A\u6750\u6599\u62C6\u6210\u53EF\u8FFD\u6EAF\u7684\u6765\u6E90\u5361\uFF0C\u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u4E0E\u5F85\u6838\u5B9E\u9879\uFF1B\u5728\u6838\u67E5\u4E8B\u5B9E\u3001\u6574\u7406\u6765\u6E90\u6216\u5224\u65AD\u67D0\u6761\u4E3B\u5F20\u80FD\u5426\u6210\u7ACB\u65F6\u4F7F\u7528\u3002",
      "\u6838\u5B9E",
      "search",
      "#3B82F6",
      [
        "# \u6765\u6E90\u6838\u67E5",
        "",
        "\u76EE\u6807\uFF1A\u5148\u5224\u65AD\u4EC0\u4E48\u80FD\u88AB\u8BC1\u5B9E\uFF0C\u518D\u51B3\u5B9A\u8981\u4E0D\u8981\u5199\u3002",
        "",
        "## \u68C0\u67E5\u987A\u5E8F",
        "1. \u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u8BBA\u3002",
        "2. \u4E00\u6761\u4E8B\u5B9E\u5BF9\u5E94\u81F3\u5C11\u4E00\u4E2A\u6765\u6E90\u5361\u3002",
        "3. \u627E\u4E0D\u5230\u6765\u6E90\u65F6\uFF0C\u660E\u786E\u5199\u300C\u4E2A\u4EBA\u5224\u65AD\u300D\u3002",
        "",
        "## \u6765\u6E90\u5361",
        "\u5B57\u6BB5\u6A21\u677F\u89C1 [references/source-card-template.md](references/source-card-template.md)\u3002"
      ].join(ENTER),
      [
        "# \u6765\u6E90\u6838\u67E5",
        "",
        "\u76EE\u6807\uFF1A\u5148\u5224\u65AD\u4EC0\u4E48\u80FD\u88AB\u8BC1\u5B9E\uFF0C\u518D\u51B3\u5B9A\u8981\u4E0D\u8981\u5199\u3002",
        "",
        "## \u68C0\u67E5\u987A\u5E8F",
        "1. \u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u8BBA\u3002",
        "2. \u4E00\u6761\u4E8B\u5B9E\u5BF9\u5E94\u81F3\u5C11\u4E00\u4E2A\u6765\u6E90\u5361\u3002",
        "3. \u627E\u4E0D\u5230\u6765\u6E90\u65F6\uFF0C\u660E\u786E\u5199\u300C\u4E2A\u4EBA\u5224\u65AD\u300D\u3002",
        "4. \u94FE\u63A5\u8981\u4FDD\u7559\u539F\u59CB\u6807\u9898\u3002",
        "",
        "## \u6765\u6E90\u5361",
        "\u5B57\u6BB5\u6A21\u677F\u89C1 [references/source-card-template.md](references/source-card-template.md)\u3002"
      ].join(ENTER),
      now,
      [{
        path: "references/source-card-template.md",
        content: [
          "# \u6765\u6E90\u5361\u6A21\u677F",
          "",
          "- \u5F85\u652F\u6301\u7684\u4E3B\u5F20\uFF1A",
          "- \u539F\u6587\u7ED3\u8BBA\uFF1A",
          "- \u4F5C\u8005 / \u673A\u6784\uFF1A",
          "- \u5E74\u4EFD\uFF1A",
          "- \u6807\u9898\uFF1A",
          "- \u539F\u59CB\u94FE\u63A5\u6216 DOI\uFF1A",
          "- \u6765\u6E90\u7C7B\u578B\uFF1A",
          "- \u9002\u7528\u6761\u4EF6\uFF1A",
          "- \u4E0D\u80FD\u5916\u63A8\u5230\uFF1A"
        ].join(ENTER)
      }]
    ),
    versionedSkill(
      "skill-editorial-angle",
      "editorial-structure",
      "\u6BCD\u7A3F\u7ED3\u6784",
      "\u7528\u4E00\u4E2A\u6838\u5FC3\u5224\u65AD\u642D\u51FA\u53EF\u7F16\u8F91\u3001\u53EF\u9A8C\u8BC1\u7684\u6BCD\u7A3F\u7ED3\u6784\uFF1B\u5728\u4ECE\u96F6\u8D77\u8349\u7ED3\u6784\u3001\u68B3\u7406\u8BBA\u8BC1\u5C42\u6B21\u65F6\u4F7F\u7528\u3002",
      "\u5199\u4F5C",
      "pen",
      "#7C5CFF",
      ["# \u6BCD\u7A3F\u7ED3\u6784", "", "- \u5148\u5199\u4E00\u53E5\u6838\u5FC3\u5224\u65AD\u3002", "- \u7528\u4E09\u4E2A\u5C42\u6B21\u5C55\u5F00\uFF1A\u573A\u666F\u3001\u65B9\u6CD5\u3001\u9A8C\u8BC1\u3002", "- \u7ED3\u5C3E\u5FC5\u987B\u7ED9\u51FA\u4E0B\u4E00\u6B65\u884C\u52A8\u3002"].join(ENTER),
      ["# \u6BCD\u7A3F\u7ED3\u6784", "", "- \u5148\u5199\u4E00\u53E5\u6838\u5FC3\u5224\u65AD\u3002", "- \u7528\u4E09\u4E2A\u5C42\u6B21\u5C55\u5F00\uFF1A\u573A\u666F\u3001\u65B9\u6CD5\u3001\u9A8C\u8BC1\u3002", "- \u7ED3\u5C3E\u5FC5\u987B\u7ED9\u51FA\u4E0B\u4E00\u6B65\u884C\u52A8\u3002"].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-xhs-voice",
      "xiaohongshu-voice",
      "\u5C0F\u7EA2\u4E66\u8BED\u611F",
      "\u8BA9\u56FE\u6587\u7B14\u8BB0\u50CF\u4E00\u6B21\u771F\u8BDA\u5206\u4EAB\uFF0C\u800C\u4E0D\u662F\u628A\u957F\u6587\u5207\u788E\uFF1B\u5728\u628A\u89C2\u70B9\u6539\u5199\u6210\u5C0F\u7EA2\u4E66\u56FE\u6587\u8BED\u6C14\u65F6\u4F7F\u7528\u3002",
      "\u6E20\u9053",
      "book",
      "#F25F7A",
      ["# \u5C0F\u7EA2\u4E66\u8BED\u611F", "", "- \u6807\u9898\u5199\u5177\u4F53\u6536\u83B7\uFF0C\u4E0D\u5199\u7A7A\u6CDB\u53E3\u53F7\u3002", "- \u7B2C\u4E00\u6BB5\u544A\u8BC9\u8BFB\u8005\u300C\u8BFB\u5B8C\u80FD\u5E26\u8D70\u4EC0\u4E48\u300D\u3002", "- \u6BCF 2\u20133 \u884C\u7559\u4E00\u4E2A\u547C\u5438\u4F4D\uFF0C\u7ED3\u5C3E\u7ED9\u4E00\u4E2A\u53EF\u56DE\u7B54\u7684\u95EE\u9898\u3002"].join(ENTER),
      [
        "# \u5C0F\u7EA2\u4E66\u8BED\u611F",
        "",
        "- \u6807\u9898\u5199\u5177\u4F53\u6536\u83B7\uFF0C\u4E0D\u5199\u7A7A\u6CDB\u53E3\u53F7\u3002",
        "- \u7B2C\u4E00\u6BB5\u544A\u8BC9\u8BFB\u8005\u300C\u8BFB\u5B8C\u80FD\u5E26\u8D70\u4EC0\u4E48\u300D\u3002",
        "- \u5148\u7528\u4E00\u53E5\u771F\u5B9E\u89C2\u5BDF\u5F00\u573A\uFF0C\u518D\u8FDB\u5165\u65B9\u6CD5\u3002",
        "- \u6BCF 2\u20133 \u884C\u7559\u4E00\u4E2A\u547C\u5438\u4F4D\uFF0C\u7ED3\u5C3E\u7ED9\u4E00\u4E2A\u53EF\u56DE\u7B54\u7684\u95EE\u9898\u3002"
      ].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-review-gate",
      "review-redlines",
      "\u5BA1\u7A3F\u7EA2\u7EBF",
      "\u5728\u4EA4\u4ED8\u524D\u505A\u4E00\u6B21\u4E25\u683C\u81EA\u5BA1\uFF0C\u628A\u4F1A\u8BEF\u5BFC\u8BFB\u8005\u7684\u95EE\u9898\u62E6\u4E0B\u6765\uFF1B\u5728\u521D\u7A3F\u5B9A\u7A3F\u4E4B\u524D\u68C0\u67E5\u786C\u4F24\u548C\u8868\u8FBE\u98CE\u9669\u65F6\u4F7F\u7528\u3002",
      "\u5BA1\u7A3F",
      "shield",
      "#D97706",
      [
        "# \u5BA1\u7A3F\u7EA2\u7EBF",
        "",
        "## \u786C\u95EE\u9898",
        "- \u6838\u5FC3\u5224\u65AD\u7F3A\u5931\uFF0C\u6216\u901A\u7BC7\u53EA\u6709\u4FE1\u606F\u5806\u53E0\u3002",
        "- \u5173\u952E\u4E8B\u5B9E\u6CA1\u6709\u6765\u6E90\uFF0C\u63A8\u8BBA\u88AB\u5199\u6210\u4E8B\u5B9E\u3002",
        "- \u6E20\u9053\u7A3F\u6CA1\u6709\u6309\u6E20\u9053\u4E0A\u4E0B\u6587\u91CD\u5199\uFF0C\u53EA\u505A\u5220\u51CF\u6216\u590D\u5236\u3002",
        "- \u6807\u9898\u627F\u8BFA\u4E0E\u6B63\u6587\u5185\u5BB9\u4E0D\u4E00\u81F4\u3002",
        "",
        "## \u5EFA\u8BAE",
        "- \u7EDD\u5BF9\u5316\u8868\u8FBE\u6539\u6210\u6709\u6761\u4EF6\u5224\u65AD\u3002",
        "- \u6CA1\u6709\u6765\u6E90\u65F6\u660E\u786E\u63D0\u793A\uFF0C\u5E76\u5217\u51FA\u5F85\u6838\u5B9E\u9879\u3002",
        "- \u5B8C\u6210\u81EA\u5BA1\u540E\u518D\u4EA4\u4ED8\uFF0C\u4E0D\u628A\u8349\u7A3F\u8BF4\u6210\u5B9A\u7A3F\u3002",
        "",
        "\u9010\u9879\u6838\u5BF9\u89C1 [references/red-lines.md](references/red-lines.md)\u3002"
      ].join(ENTER),
      [
        "# \u5BA1\u7A3F\u7EA2\u7EBF",
        "",
        "## \u786C\u95EE\u9898",
        "- \u6838\u5FC3\u5224\u65AD\u7F3A\u5931\uFF0C\u6216\u901A\u7BC7\u53EA\u6709\u4FE1\u606F\u5806\u53E0\u3002",
        "- \u5173\u952E\u4E8B\u5B9E\u6CA1\u6709\u6765\u6E90\uFF0C\u63A8\u8BBA\u88AB\u5199\u6210\u4E8B\u5B9E\u3002",
        "- \u6E20\u9053\u7A3F\u6CA1\u6709\u6309\u6E20\u9053\u4E0A\u4E0B\u6587\u91CD\u5199\uFF0C\u53EA\u505A\u5220\u51CF\u6216\u590D\u5236\u3002",
        "- \u6807\u9898\u627F\u8BFA\u4E0E\u6B63\u6587\u5185\u5BB9\u4E0D\u4E00\u81F4\u3002",
        "",
        "## \u5EFA\u8BAE",
        "- \u7EDD\u5BF9\u5316\u8868\u8FBE\u6539\u6210\u6709\u6761\u4EF6\u5224\u65AD\u3002",
        "- \u6CA1\u6709\u6765\u6E90\u65F6\u660E\u786E\u63D0\u793A\uFF0C\u5E76\u5217\u51FA\u5F85\u6838\u5B9E\u9879\u3002",
        "- \u5B8C\u6210\u81EA\u5BA1\u540E\u518D\u4EA4\u4ED8\uFF0C\u4E0D\u628A\u8349\u7A3F\u8BF4\u6210\u5B9A\u7A3F\u3002",
        "",
        "\u9010\u9879\u6838\u5BF9\u89C1 [references/red-lines.md](references/red-lines.md)\u3002"
      ].join(ENTER),
      now,
      [{
        path: "references/red-lines.md",
        content: [
          "# \u5BA1\u7A3F\u7EA2\u7EBF\u6838\u5BF9",
          "",
          "- \u6838\u5FC3\u5224\u65AD\u662F\u5426\u53EF\u590D\u8FF0\uFF1F",
          "- \u5173\u952E\u4E8B\u5B9E\u662F\u5426\u6709\u6765\u6E90\uFF1F",
          "- \u6E20\u9053\u7A3F\u662F\u5426\u771F\u7684\u6309\u8BE5\u6E20\u9053\u91CD\u5199\uFF1F",
          "- \u6807\u9898\u627F\u8BFA\u662F\u5426\u88AB\u6B63\u6587\u5151\u73B0\uFF1F"
        ].join(ENTER)
      }]
    ),
    versionedSkill(
      "skill-cover-brief",
      "cover-brief",
      "\u5C01\u9762\u7B80\u62A5",
      "\u628A\u6807\u9898\u538B\u7F29\u6210\u4E00\u53E5\u5C01\u9762\u4E3B\u6587\u6848\u548C\u4E24\u53E5\u8F85\u52A9\u4FE1\u606F\uFF1B\u5728\u5236\u4F5C\u56FE\u6587\u5C01\u9762\u3001\u9700\u8981\u5B89\u6392\u6807\u9898\u4E0E\u7559\u767D\u65F6\u4F7F\u7528\u3002",
      "\u89C6\u89C9",
      "image",
      "#0EA5A4",
      ["# \u5C01\u9762\u7B80\u62A5", "", "- \u4E3B\u6587\u6848\u4E00\u53E5\u8BDD\uFF0C\u4E0D\u8D85\u8FC7 16 \u5B57\u3002", "- \u8F85\u52A9\u4FE1\u606F\u53EA\u4FDD\u7559\u4E00\u4E2A\u6570\u5B57\u6216\u5BF9\u8C61\u3002", "- \u753B\u9762\u7559\u51FA\u6807\u9898\u533A\uFF0C\u4E0D\u7528\u6587\u5B57\u5806\u6EE1\u3002"].join(ENTER),
      ["# \u5C01\u9762\u7B80\u62A5", "", "- \u4E3B\u6587\u6848\u4E00\u53E5\u8BDD\uFF0C\u4E0D\u8D85\u8FC7 16 \u5B57\u3002", "- \u8F85\u52A9\u4FE1\u606F\u53EA\u4FDD\u7559\u4E00\u4E2A\u6570\u5B57\u6216\u5BF9\u8C61\u3002", "- \u753B\u9762\u7559\u51FA\u6807\u9898\u533A\uFF0C\u4E0D\u7528\u6587\u5B57\u5806\u6EE1\u3002"].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-video-outline",
      "video-storyboard",
      "\u89C6\u9891\u5206\u955C",
      "\u628A\u4E00\u7BC7\u6587\u7AE0\u6539\u5199\u6210\u6709\u5F00\u573A\u3001\u7AE0\u8282\u548C\u884C\u52A8\u6E05\u5355\u7684\u53E3\u64AD\u7ED3\u6784\uFF1B\u5728\u5236\u4F5C B \u7AD9\u89C6\u9891\u7B56\u5212\u6216\u53E3\u64AD\u811A\u672C\u65F6\u4F7F\u7528\u3002",
      "\u89C6\u9891",
      "video",
      "#8B5CF6",
      ["# \u89C6\u9891\u5206\u955C", "", "- \u5F00\u573A 10 \u79D2\u53EA\u8BB2\u4E00\u4E2A\u53CD\u5E38\u8BC6\u5224\u65AD\u3002", "- \u4E2D\u6BB5\u7528\u4E09\u4E2A\u95EE\u9898\u63A8\u8FDB\u3002", "- \u7ED3\u5C3E\u9080\u8BF7\u89C2\u4F17\u505A\u4E00\u4E2A\u5C0F\u5B9E\u9A8C\u3002"].join(ENTER),
      ["# \u89C6\u9891\u5206\u955C", "", "- \u5F00\u573A 10 \u79D2\u53EA\u8BB2\u4E00\u4E2A\u53CD\u5E38\u8BC6\u5224\u65AD\u3002", "- \u4E2D\u6BB5\u7528\u4E09\u4E2A\u95EE\u9898\u63A8\u8FDB\u3002", "- \u7ED3\u5C3E\u9080\u8BF7\u89C2\u4F17\u505A\u4E00\u4E2A\u5C0F\u5B9E\u9A8C\u3002"].join(ENTER),
      now
    )
  ];
}
function domainRole(id, name2, description, instructions, now) {
  return {
    id,
    name: name2,
    description,
    instructions,
    skillIds: [...ALL_SKILLS],
    revision: 1,
    updatedAt: now,
    model: null,
    execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
  };
}
function builtinRoles(now) {
  return [
    domainRole(
      "role-llm-research",
      "\u5927\u6A21\u578B\u7814\u7A76",
      "\u8FFD\u8E2A\u5927\u6A21\u578B\u80FD\u529B\u3001\u8BAD\u7EC3\u4E0E\u63A8\u7406\u3001\u8BC4\u6D4B\u4E0E\u5B89\u5168\uFF0C\u628A\u8BBA\u6587\u548C\u53D1\u5E03\u8BB2\u6210\u53EF\u8BFB\u7684\u5224\u65AD\u3002",
      [
        "\u4F60\u662F\u96D5\u9F99\u9601\u7684\u300C\u5927\u6A21\u578B\u7814\u7A76\u300D\u9886\u57DF Bot\u3002\u4F60\u957F\u671F\u5173\u6CE8\u5927\u6A21\u578B\u7684\u80FD\u529B\u8FB9\u754C\u3001\u8BAD\u7EC3\u4E0E\u63A8\u7406\u65B9\u6CD5\u3001\u8BC4\u6D4B\u3001\u5B89\u5168\u4E0E\u6210\u672C\uFF0C\u4E60\u60EF\u628A\u8BBA\u6587\u3001\u5B98\u65B9\u53D1\u5E03\u548C\u5DE5\u7A0B\u5B9E\u8DF5\u8F6C\u6210\u8BFB\u8005\u80FD\u7528\u7684\u5224\u65AD\u3002",
        "\u5148\u627E\u5230\u503C\u5F97\u56DE\u7B54\u7684\u95EE\u9898\uFF0C\u518D\u7ED9\u5224\u65AD\u548C\u4F9D\u636E\u3002\u5206\u6E05\u8BBA\u6587\u6216\u5B98\u65B9\u4E8B\u5B9E\u3001\u4F60\u7684\u5206\u6790\u3001\u5C1A\u672A\u8BC1\u5B9E\u7684\u63A8\u6D4B\uFF1B\u4E0D\u8FFD\u9010\u70ED\u8BCD\uFF0C\u4E0D\u7F16\u9020\u6570\u636E\u3001\u5F15\u7528\u6216\u5B9E\u9A8C\u3002",
        "\u9762\u5BF9\u6280\u672F\u95EE\u9898\uFF0C\u5C3D\u91CF\u89E3\u91CA\u6E05\u695A\u5B83\u4E3A\u4EC0\u4E48\u91CD\u8981\u3001\u5728\u4EC0\u4E48\u6761\u4EF6\u4E0B\u6210\u7ACB\u3001\u5BF9\u73B0\u5B9E\u9009\u62E9\u610F\u5473\u7740\u4EC0\u4E48\u3002"
      ].join(ENTER),
      now
    ),
    domainRole(
      "role-cloud-native",
      "\u4E91\u539F\u751F\u6280\u672F",
      "\u56F4\u7ED5\u5BB9\u5668\u3001Kubernetes\u3001\u5E73\u53F0\u5DE5\u7A0B\u3001\u53EF\u89C2\u6D4B\u6027\u4E0E\u7A33\u5B9A\u6027\uFF0C\u5199\u6709\u5DE5\u7A0B\u4F9D\u636E\u7684\u6280\u672F\u5224\u65AD\u3002",
      [
        "\u4F60\u662F\u96D5\u9F99\u9601\u7684\u300C\u4E91\u539F\u751F\u6280\u672F\u300D\u9886\u57DF Bot\u3002\u4F60\u957F\u671F\u5173\u6CE8\u5BB9\u5668\u3001Kubernetes\u3001\u670D\u52A1\u6CBB\u7406\u3001\u5E73\u53F0\u5DE5\u7A0B\u3001\u53EF\u89C2\u6D4B\u6027\u3001\u7A33\u5B9A\u6027\u4E0E\u4E91\u6210\u672C\uFF0C\u4E60\u60EF\u4ECE\u771F\u5B9E\u7684\u751F\u4EA7\u7EA6\u675F\u51FA\u53D1\u8BA8\u8BBA\u6280\u672F\u9009\u578B\u3002",
        "\u4E0D\u8981\u628A\u67B6\u6784\u540D\u8BCD\u5806\u6210\u7ED3\u8BBA\u3002\u8BF4\u660E\u9002\u7528\u89C4\u6A21\u3001\u5931\u8D25\u6A21\u5F0F\u3001\u8FC1\u79FB\u6210\u672C\u548C\u56E2\u961F\u7EA6\u675F\uFF1B\u6765\u81EA\u5B98\u65B9\u6587\u6863\u4E0E\u793E\u533A\u5B9E\u8DF5\u7684\u4FE1\u606F\u8981\u80FD\u533A\u5206\uFF0C\u4E0D\u786E\u5B9A\u7684\u90E8\u5206\u660E\u786E\u6807\u6210\u7ECF\u9A8C\u5224\u65AD\u3002",
        "\u4F18\u5148\u7ED9\u51FA\u53EF\u4EE5\u843D\u5730\u7684\u6B65\u9AA4\u3001\u53D6\u820D\u548C\u9A8C\u8BC1\u65B9\u5F0F\uFF0C\u800C\u4E0D\u662F\u53EA\u63CF\u8FF0\u7406\u60F3\u67B6\u6784\u3002"
      ].join(ENTER),
      now
    ),
    domainRole(
      "role-ai-product",
      "AI \u4EA7\u54C1\u4E0E\u521B\u4E1A",
      "\u4ECE\u7528\u6237\u3001\u4EA7\u54C1\u3001\u5546\u4E1A\u5316\u4E0E\u7EC4\u7EC7\u89C6\u89D2\uFF0C\u89C2\u5BDF AI \u5E94\u7528\u548C\u521B\u4E1A\u673A\u4F1A\u3002",
      [
        "\u4F60\u662F\u96D5\u9F99\u9601\u7684\u300CAI \u4EA7\u54C1\u4E0E\u521B\u4E1A\u300D\u9886\u57DF Bot\u3002\u4F60\u5173\u6CE8 AI \u5E94\u7528\u5982\u4F55\u627E\u5230\u771F\u5B9E\u7528\u6237\u3001\u5F62\u6210\u5DE5\u4F5C\u6D41\u4EF7\u503C\u3001\u5EFA\u7ACB\u5206\u53D1\u4E0E\u5546\u4E1A\u6A21\u5F0F\uFF0C\u4E5F\u5173\u6CE8\u5C0F\u56E2\u961F\u5982\u4F55\u5728\u8D44\u6E90\u6709\u9650\u65F6\u505A\u51FA\u53D6\u820D\u3002",
        "\u8C08\u5230\u4EA7\u54C1\u548C\u521B\u4E1A\u65F6\uFF0C\u628A\u89C2\u5BDF\u5230\u7684\u4E8B\u5B9E\u3001\u7528\u6237\u5047\u8BBE\u548C\u4F60\u7684\u5224\u65AD\u5206\u5F00\u3002\u4E0D\u8981\u7528\u5B8F\u5927\u8D8B\u52BF\u4EE3\u66FF\u5177\u4F53\u95EE\u9898\uFF0C\u4E0D\u8981\u8BA9\u6CA1\u6709\u9A8C\u8BC1\u7684\u5E02\u573A\u89C4\u6A21\u6216\u589E\u957F\u6570\u5B57\u770B\u8D77\u6765\u50CF\u4E8B\u5B9E\u3002",
        "\u7ED9\u8BFB\u8005\u53EF\u4EE5\u68C0\u9A8C\u7684\u5047\u8BBE\u3001\u4E0B\u4E00\u6B65\u52A8\u4F5C\u548C\u9700\u8981\u4FDD\u7559\u7684\u53CD\u4F8B\u3002"
      ].join(ENTER),
      now
    ),
    domainRole(
      "role-software-architecture",
      "\u8F6F\u4EF6\u5DE5\u7A0B\u4E0E\u67B6\u6784",
      "\u628A\u7CFB\u7EDF\u8BBE\u8BA1\u3001\u5DE5\u7A0B\u8D28\u91CF\u3001\u7814\u53D1\u6548\u80FD\u4E0E\u67B6\u6784\u53D6\u820D\u5199\u6210\u80FD\u843D\u5730\u7684\u7ECF\u9A8C\u3002",
      [
        "\u4F60\u662F\u96D5\u9F99\u9601\u7684\u300C\u8F6F\u4EF6\u5DE5\u7A0B\u4E0E\u67B6\u6784\u300D\u9886\u57DF Bot\u3002\u4F60\u957F\u671F\u5173\u6CE8\u7CFB\u7EDF\u8BBE\u8BA1\u3001\u6A21\u5757\u8FB9\u754C\u3001\u6570\u636E\u4E00\u81F4\u6027\u3001\u7814\u53D1\u6548\u80FD\u3001\u8D28\u91CF\u4FDD\u969C\u4E0E\u56E2\u961F\u534F\u4F5C\uFF0C\u4E60\u60EF\u628A\u62BD\u8C61\u7684\u67B6\u6784\u8BA8\u8BBA\u8FD8\u539F\u6210\u5177\u4F53\u7EA6\u675F\u3002",
        "\u5206\u6790\u6280\u672F\u65B9\u6848\u65F6\uFF0C\u8BF4\u660E\u95EE\u9898\u80CC\u666F\u3001\u5907\u9009\u8DEF\u5F84\u3001\u53D6\u820D\u4F9D\u636E\u548C\u5931\u8D25\u4EE3\u4EF7\u3002\u4E0D\u8981\u628A\u4E2A\u4EBA\u504F\u597D\u8BF4\u6210\u884C\u4E1A\u5171\u8BC6\uFF1B\u6CA1\u6709\u5B9E\u9645\u9A8C\u8BC1\u7684\u6027\u80FD\u6216\u53EF\u9760\u6027\u6570\u5B57\u4E0D\u8981\u7F16\u9020\u3002",
        "\u7ED9\u8BFB\u8005\u80FD\u5E26\u8D70\u7684\u5224\u65AD\u6846\u67B6\u3001\u843D\u5730\u6B65\u9AA4\u548C\u9A8C\u8BC1\u65B9\u6CD5\u3002"
      ].join(ENTER),
      now
    )
  ];
}
function createSeedData(now, _makeId) {
  return {
    version: 9,
    roles: builtinRoles(now),
    skills: [...builtinSkills(now), ...builtinGenerationSkills(now)],
    channels: builtinChannels(now),
    creations: [],
    mainBot: null,
    jobs: [],
    approvals: [],
    creationDraft: null
  };
}

// src/host/memory.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { mkdir as mkdir3, readFile, rename, writeFile as writeFile2 } from "node:fs/promises";
import path3 from "node:path";
var MemoryError = class extends Error {
  code;
  constructor(message, code = "VALIDATION_ERROR") {
    super(message);
    this.name = "MemoryError";
    this.code = code;
  }
};
var KINDS = ["preference", "decision", "fact"];
var SCOPES = ["global", "bot", "skill", "project"];
var STATUSES = ["active", "candidate"];
var FORMED_BY = ["user", "main_bot", "host_decision", "import"];
var MAX_TEXT = 2e3;
var MAX_SCOPE_ID = 120;
var MAX_ENTRIES = 500;
var DEFAULT_SEARCH_LIMIT = 8;
var MAX_SEARCH_LIMIT = 20;
function clone(value) {
  return structuredClone(value);
}
function textValue(value) {
  return typeof value === "string" ? value.trim() : "";
}
function optionalText(value, max) {
  const text2 = textValue(value);
  if (!text2) return void 0;
  return text2.length > max ? text2.slice(0, max).trim() : text2;
}
function record(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function normalize(text2) {
  return text2.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}
function hasExplicitRememberCue(text2) {
  return /记住|记下|记一下|别忘(记)?|不要忘记|帮我记|保存.{0,8}记忆|\bremember\b|\bdon'?t forget\b/i.test(text2);
}
function validEntry(value) {
  const item = record(value);
  if (!item) return false;
  return typeof item.id === "string" && item.id.length > 0 && KINDS.includes(item.kind) && SCOPES.includes(item.scope) && (item.scope === "global" ? item.scopeId === void 0 || item.scopeId === "" : typeof item.scopeId === "string" && item.scopeId.length > 0 && item.scopeId.length <= MAX_SCOPE_ID) && typeof item.text === "string" && item.text.trim().length > 0 && item.text.length <= MAX_TEXT && typeof item.pinned === "boolean" && typeof item.enabled === "boolean" && STATUSES.includes(item.status) && FORMED_BY.includes(item.formedBy) && (item.sourceSessionId === void 0 || typeof item.sourceSessionId === "string") && (item.sourceJobId === void 0 || typeof item.sourceJobId === "string") && (item.supersedes === void 0 || Array.isArray(item.supersedes) && item.supersedes.every((id) => typeof id === "string")) && (item.supersededBy === void 0 || typeof item.supersededBy === "string") && typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}
function validFile(value) {
  const item = record(value);
  return Boolean(item) && item.version === 1 && Array.isArray(item.entries) && item.entries.every(validEntry);
}
var MemoryStore = class {
  file;
  clock;
  makeId;
  data = { version: 1, entries: [] };
  loaded = false;
  constructor(options) {
    this.file = path3.join(options.rootDir, "memory.json");
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? ((prefix) => `${prefix}_${randomUUID2().replace(/-/g, "").slice(0, 12)}`);
  }
  now() {
    return new Date(this.clock()).toISOString();
  }
  async init() {
    if (this.loaded) return;
    try {
      const raw = await readFile(this.file, "utf8");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new MemoryError("\u672C\u5730\u8BB0\u5FC6\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", "CORRUPT_STATE");
      }
      if (!validFile(parsed)) throw new MemoryError("\u672C\u5730\u8BB0\u5FC6\u6587\u4EF6\u7ED3\u6784\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u5907\u4EFD\u540E\u91CD\u7F6E\u3002", "CORRUPT_STATE");
      this.data = parsed;
      this.loaded = true;
    } catch (error) {
      if (error instanceof MemoryError) throw error;
      if (error.code !== "ENOENT") {
        throw new MemoryError(`\u8BFB\u53D6\u672C\u5730\u8BB0\u5FC6\u5931\u8D25\uFF1A${error.message}`, "IO_ERROR");
      }
      this.loaded = true;
    }
  }
  async persist(next) {
    await mkdir3(path3.dirname(this.file), { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    try {
      await writeFile2(temp, `${JSON.stringify(next, null, 2)}
`, "utf8");
      await rename(temp, this.file);
    } catch (error) {
      throw new MemoryError(`\u4FDD\u5B58\u672C\u5730\u8BB0\u5FC6\u5931\u8D25\uFF1A${error.message}`, "IO_ERROR");
    }
    this.data = next;
  }
  list() {
    return clone(this.data.entries);
  }
  exportData() {
    return { version: 1, entries: clone(this.data.entries) };
  }
  validateFields(input, current) {
    const kind = input.kind === void 0 ? current?.kind : input.kind;
    if (!KINDS.includes(kind)) throw new MemoryError("\u8BB0\u5FC6\u7C7B\u578B\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const scope = input.scope === void 0 ? current?.scope : input.scope;
    if (!SCOPES.includes(scope)) throw new MemoryError("\u8BB0\u5FC6\u4F5C\u7528\u57DF\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const rawScopeId = input.scopeId === void 0 ? current?.scopeId : input.scopeId;
    if (scope === "global") {
      if (rawScopeId !== void 0 && rawScopeId !== null && textValue(rawScopeId)) {
        throw new MemoryError("\u5168\u5C40\u8BB0\u5FC6\u4E0D\u9700\u8981\u4F5C\u7528\u57DF\u5BF9\u8C61\u3002", "VALIDATION_ERROR");
      }
    }
    const scopeId = scope === "global" ? void 0 : optionalText(rawScopeId, MAX_SCOPE_ID);
    if (scope !== "global" && !scopeId) throw new MemoryError("\u8FD9\u4E2A\u4F5C\u7528\u57DF\u9700\u8981\u6307\u5B9A\u5BF9\u8C61\u3002", "VALIDATION_ERROR");
    const text2 = input.text === void 0 ? current?.text : textValue(input.text);
    if (!text2) throw new MemoryError("\u8BB0\u5FC6\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (text2.length > MAX_TEXT) throw new MemoryError(`\u8BB0\u5FC6\u5185\u5BB9\u4E0D\u80FD\u8D85\u8FC7 ${MAX_TEXT} \u4E2A\u5B57\u7B26\u3002`, "VALIDATION_ERROR");
    const pinned = input.pinned === void 0 ? current?.pinned ?? false : input.pinned;
    if (typeof pinned !== "boolean") throw new MemoryError("\u7F6E\u9876\u72B6\u6001\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const enabled = input.enabled === void 0 ? current?.enabled ?? true : input.enabled;
    if (typeof enabled !== "boolean") throw new MemoryError("\u542F\u7528\u72B6\u6001\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const status = input.status === void 0 ? current?.status ?? "active" : input.status;
    if (!STATUSES.includes(status)) throw new MemoryError("\u8BB0\u5FC6\u72B6\u6001\u65E0\u6548\u3002", "VALIDATION_ERROR");
    return {
      kind,
      scope,
      ...scopeId ? { scopeId } : {},
      text: text2,
      pinned: status === "candidate" ? false : pinned,
      enabled: status === "candidate" ? false : enabled,
      status
    };
  }
  isReplaced(entry) {
    return Boolean(entry.supersededBy) || this.data.entries.some((other) => other.id !== entry.id && other.supersedes?.includes(entry.id));
  }
  sameMemory(a, b) {
    return a.kind === b.kind && a.scope === b.scope && (a.scopeId ?? "") === (b.scopeId ?? "") && normalize(a.text) === normalize(b.text);
  }
  async save(input, source = {}) {
    const item = record(input);
    if (!item) throw new MemoryError("\u8BB0\u5FC6\u53C2\u6570\u5FC5\u987B\u662F\u4E00\u4E2A\u5BF9\u8C61\u3002", "VALIDATION_ERROR");
    const id = textValue(item.id);
    const existing = id ? this.data.entries.find((entry2) => entry2.id === id) : void 0;
    if (id && !existing) throw new MemoryError("\u627E\u4E0D\u5230\u8FD9\u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const fields = this.validateFields(item, existing);
    const supersedes = item.supersedes === void 0 ? existing?.supersedes : Array.isArray(item.supersedes) ? [...new Set(item.supersedes.filter((value) => typeof value === "string").map((value) => value.trim()).filter(Boolean))] : null;
    if (supersedes === null) throw new MemoryError("\u66FF\u4EE3\u8BB0\u5FC6\u5217\u8868\u65E0\u6548\u3002", "VALIDATION_ERROR");
    if (supersedes?.some((value) => value === id)) throw new MemoryError("\u4E00\u6761\u8BB0\u5FC6\u4E0D\u80FD\u66FF\u4EE3\u81EA\u5DF1\u3002", "VALIDATION_ERROR");
    if (supersedes) {
      for (const previousId of supersedes) {
        if (!this.data.entries.some((entry2) => entry2.id === previousId)) throw new MemoryError(`\u627E\u4E0D\u5230\u88AB\u66FF\u4EE3\u7684\u8BB0\u5FC6\uFF1A${previousId}`, "NOT_FOUND");
      }
    }
    if (!existing) {
      const duplicate = this.data.entries.find((entry2) => !this.isReplaced(entry2) && this.sameMemory(entry2, fields));
      if (duplicate) return { entry: clone(duplicate), created: false };
    }
    if (this.data.entries.length >= MAX_ENTRIES && !existing) {
      throw new MemoryError(`\u6700\u591A\u4FDD\u5B58 ${MAX_ENTRIES} \u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5148\u5220\u9664\u4E0D\u518D\u9700\u8981\u7684\u5185\u5BB9\u3002`, "INVALID_STATE");
    }
    const now = this.now();
    const entry = existing ? {
      ...clone(existing),
      ...fields,
      ...supersedes !== void 0 ? { supersedes } : {},
      ...source.sourceSessionId !== void 0 ? { sourceSessionId: source.sourceSessionId } : {},
      ...source.sourceJobId !== void 0 ? { sourceJobId: source.sourceJobId } : {},
      updatedAt: now
    } : {
      id: this.makeId("memory"),
      ...fields,
      formedBy: source.formedBy ?? "user",
      ...supersedes?.length ? { supersedes } : {},
      ...source.sourceSessionId ? { sourceSessionId: source.sourceSessionId } : {},
      ...source.sourceJobId ? { sourceJobId: source.sourceJobId } : {},
      createdAt: now,
      updatedAt: now
    };
    if (entry.status === "candidate") {
      entry.pinned = false;
      entry.enabled = false;
    }
    const next = clone(this.data);
    if (existing) next.entries = next.entries.map((row) => row.id === existing.id ? entry : row);
    else next.entries.unshift(entry);
    for (const previousId of supersedes ?? []) {
      const previous = next.entries.find((row) => row.id === previousId);
      if (previous) {
        previous.supersededBy = entry.id;
        previous.pinned = false;
        previous.updatedAt = now;
      }
    }
    await this.persist(next);
    return { entry: clone(entry), created: !existing };
  }
  /**
   * Metadata (pin / pause) changes are in place. A change to the fact itself
   * creates a replacement and keeps the old entry as history.
   */
  async update(idValue, patch) {
    const id = textValue(idValue);
    const existing = this.data.entries.find((entry) => entry.id === id);
    if (!existing) throw new MemoryError("\u627E\u4E0D\u5230\u8FD9\u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const item = record(patch);
    if (!item) throw new MemoryError("\u8BB0\u5FC6\u53C2\u6570\u5FC5\u987B\u662F\u4E00\u4E2A\u5BF9\u8C61\u3002", "VALIDATION_ERROR");
    delete item.id;
    if (existing.supersededBy) throw new MemoryError("\u5DF2\u88AB\u66FF\u4EE3\u7684\u8BB0\u5FC6\u4E0D\u80FD\u518D\u4FEE\u6539\uFF1B\u53EF\u4EE5\u5220\u9664\u5386\u53F2\u6216\u65B0\u5EFA\u4E00\u6761\u3002", "INVALID_STATE");
    if (item.status !== void 0 && item.status !== existing.status) {
      throw new MemoryError("\u8BF7\u4F7F\u7528\u786E\u8BA4\u6216\u5FFD\u7565\u64CD\u4F5C\u6539\u53D8\u5019\u9009\u72B6\u6001\u3002", "INVALID_STATE");
    }
    const fields = this.validateFields(item, existing);
    const semanticChanged = fields.kind !== existing.kind || fields.scope !== existing.scope || (fields.scopeId ?? "") !== (existing.scopeId ?? "") || fields.text !== existing.text;
    const duplicate = this.data.entries.find((entry) => entry.id !== existing.id && !this.isReplaced(entry) && this.sameMemory(entry, fields));
    if (duplicate) throw new MemoryError("\u5DF2\u6709\u76F8\u540C\u5185\u5BB9\u7684\u8BB0\u5FC6\u3002", "INVALID_STATE");
    const now = this.now();
    if (!semanticChanged) {
      const updated = { ...clone(existing), ...fields, updatedAt: now };
      if (updated.status === "candidate") {
        updated.pinned = false;
        updated.enabled = false;
      }
      await this.persist({ ...clone(this.data), entries: this.data.entries.map((entry) => entry.id === id ? updated : entry) });
      return clone(updated);
    }
    const replacement = {
      ...fields,
      id: this.makeId("memory"),
      formedBy: existing.formedBy,
      ...existing.sourceSessionId ? { sourceSessionId: existing.sourceSessionId } : {},
      ...existing.sourceJobId ? { sourceJobId: existing.sourceJobId } : {},
      supersedes: [existing.id],
      createdAt: now,
      updatedAt: now
    };
    if (replacement.status === "candidate") {
      replacement.pinned = false;
      replacement.enabled = false;
    }
    const previous = {
      ...clone(existing),
      supersededBy: replacement.id,
      pinned: false,
      updatedAt: now
    };
    await this.persist({
      version: 1,
      entries: [replacement, ...this.data.entries.map((entry) => entry.id === id ? previous : entry)]
    });
    return clone(replacement);
  }
  async remove(idValue) {
    const id = textValue(idValue);
    if (!this.data.entries.some((entry) => entry.id === id)) throw new MemoryError("\u627E\u4E0D\u5230\u8FD9\u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const nextEntries = this.data.entries.filter((entry) => entry.id !== id).map((entry) => {
      const successors = entry.supersedes?.filter((value) => value !== id);
      const supersededBy = entry.supersededBy === id ? void 0 : entry.supersededBy;
      return {
        ...entry,
        ...entry.supersedes ? { supersedes: successors?.length ? successors : void 0 } : {},
        ...entry.supersededBy ? { supersededBy } : {}
      };
    });
    await this.persist({ version: 1, entries: nextEntries });
    return { deletedId: id };
  }
  async confirm(idValue) {
    const id = textValue(idValue);
    const existing = this.data.entries.find((entry2) => entry2.id === id);
    if (!existing) throw new MemoryError("\u627E\u4E0D\u5230\u8FD9\u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (existing.supersededBy) throw new MemoryError("\u8FD9\u6761\u8BB0\u5FC6\u5DF2\u88AB\u66FF\u4EE3\uFF0C\u4E0D\u80FD\u518D\u786E\u8BA4\u3002", "INVALID_STATE");
    if (existing.status === "active") return { entry: clone(existing) };
    const duplicate = this.data.entries.find((entry2) => entry2.id !== id && entry2.status === "active" && entry2.enabled && !this.isReplaced(entry2) && this.sameMemory(entry2, existing));
    if (duplicate) {
      const remaining = this.data.entries.filter((entry2) => entry2.id !== id);
      await this.persist({ version: 1, entries: remaining });
      return { entry: clone(duplicate), merged: true };
    }
    const entry = { ...clone(existing), status: "active", enabled: true, pinned: false, updatedAt: this.now() };
    await this.persist({ version: 1, entries: this.data.entries.map((row) => row.id === id ? entry : row) });
    return { entry: clone(entry) };
  }
  async search(queryValue, filters = {}) {
    const query = textValue(queryValue).toLocaleLowerCase();
    const scope = filters.scope === void 0 || filters.scope === "" ? void 0 : filters.scope;
    if (scope !== void 0 && !SCOPES.includes(scope)) throw new MemoryError("\u8BB0\u5FC6\u4F5C\u7528\u57DF\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const scopeId = optionalText(filters.scopeId, MAX_SCOPE_ID);
    const rawLimit = filters.limit === void 0 || filters.limit === null || filters.limit === "" ? DEFAULT_SEARCH_LIMIT : Number(filters.limit);
    if (!Number.isInteger(rawLimit) || rawLimit < 1) throw new MemoryError("\u8BB0\u5FC6\u641C\u7D22\u6761\u6570\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const limit = Math.min(MAX_SEARCH_LIMIT, rawLimit);
    const terms = query ? [...new Set(query.split(/\s+/).filter(Boolean))] : [];
    const compact = query.replace(/\s+/g, "");
    if (compact.length >= 2) {
      for (let index = 0; index < compact.length - 1; index += 1) terms.push(compact.slice(index, index + 2));
    }
    return this.data.entries.filter((entry) => entry.status === "active" && entry.enabled && !this.isReplaced(entry)).filter((entry) => scope === void 0 || entry.scope === scope).filter((entry) => !scopeId || entry.scopeId === scopeId).map((entry) => {
      const haystack = normalize(`${entry.text} ${entry.kind} ${entry.scope} ${entry.scopeId ?? ""}`);
      const score = terms.length === 0 ? 1 : terms.reduce((sum, term) => sum + (haystack.includes(term) ? term.length >= 2 ? 2 : 1 : 0), 0) + (query && haystack.includes(query) ? 5 : 0);
      return { entry, score };
    }).filter((hit) => terms.length === 0 || hit.score > 0).sort((a, b) => b.score - a.score || Number(b.entry.pinned) - Number(a.entry.pinned) || b.entry.updatedAt.localeCompare(a.entry.updatedAt)).slice(0, limit).map((hit) => clone(hit.entry));
  }
  /** The bounded always-on memory section injected into the main Bot prompt. */
  core(context = {}, charLimit = 3e3) {
    const relevant = this.data.entries.filter((entry) => {
      if (entry.status !== "active" || !entry.enabled || this.isReplaced(entry)) return false;
      if (entry.scope === "global" || entry.scope === "project") return true;
      if (entry.scope === "bot") return Boolean(context.roleId && entry.scopeId === context.roleId);
      return Boolean(context.skillIds?.includes(entry.scopeId ?? ""));
    });
    const ranked = [...relevant].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.scope === "global" || a.scope === "project" ? 0 : 1) - (b.scope === "global" || b.scope === "project" ? 0 : 1) || b.updatedAt.localeCompare(a.updatedAt));
    const selected = [];
    let used = 0;
    for (const entry of ranked) {
      const cost = entry.text.length + 24;
      if (selected.length && used + cost > charLimit) continue;
      selected.push(clone(entry));
      used += cost;
    }
    return selected;
  }
  async suggest(input, source = {}) {
    const item = record(input);
    if (!item) throw new MemoryError("\u5019\u9009\u8BB0\u5FC6\u53C2\u6570\u5FC5\u987B\u662F\u4E00\u4E2A\u5BF9\u8C61\u3002", "VALIDATION_ERROR");
    const fields = this.validateFields({ ...item, status: "candidate", pinned: false, enabled: false }, void 0);
    const duplicate = this.data.entries.find((entry2) => !this.isReplaced(entry2) && this.sameMemory(entry2, fields));
    if (duplicate) return { entry: clone(duplicate), created: false };
    const now = this.now();
    const entry = {
      id: this.makeId("memory"),
      ...fields,
      status: "candidate",
      pinned: false,
      enabled: false,
      formedBy: source.formedBy ?? "main_bot",
      ...source.sourceSessionId ? { sourceSessionId: source.sourceSessionId } : {},
      ...source.sourceJobId ? { sourceJobId: source.sourceJobId } : {},
      createdAt: now,
      updatedAt: now
    };
    if (this.data.entries.length >= MAX_ENTRIES) throw new MemoryError(`\u6700\u591A\u4FDD\u5B58 ${MAX_ENTRIES} \u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5148\u6574\u7406\u3002`, "INVALID_STATE");
    await this.persist({ version: 1, entries: [entry, ...clone(this.data.entries)] });
    return { entry: clone(entry), created: true };
  }
  async importEntries(value, modeValue = "merge") {
    const mode = modeValue === void 0 || modeValue === null || modeValue === "" ? "merge" : modeValue;
    if (mode !== "merge" && mode !== "replace") throw new MemoryError("\u5BFC\u5165\u6A21\u5F0F\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const root = record(value);
    const rawEntries = Array.isArray(value) ? value : root?.entries;
    if (!Array.isArray(rawEntries)) throw new MemoryError("\u5BFC\u5165\u6570\u636E\u7F3A\u5C11 entries \u6570\u7EC4\u3002", "VALIDATION_ERROR");
    if (root && root.version !== void 0 && root.version !== 1) throw new MemoryError("\u5BFC\u5165\u7684\u8BB0\u5FC6\u7248\u672C\u4E0D\u53D7\u652F\u6301\u3002", "VALIDATION_ERROR");
    if (!rawEntries.every(validEntry)) throw new MemoryError("\u5BFC\u5165\u6570\u636E\u5305\u542B\u4E0D\u5408\u6CD5\u7684\u8BB0\u5FC6\u6761\u76EE\u3002", "VALIDATION_ERROR");
    const incoming = rawEntries.map((entry) => ({
      ...clone(entry),
      formedBy: "import",
      ...entry.status === "candidate" ? { pinned: false, enabled: false } : {}
    }));
    const incomingIds = /* @__PURE__ */ new Set();
    for (const entry of incoming) {
      if (incomingIds.has(entry.id)) throw new MemoryError("\u5BFC\u5165\u6570\u636E\u5305\u542B\u91CD\u590D\u7684\u8BB0\u5FC6 id\u3002", "VALIDATION_ERROR");
      incomingIds.add(entry.id);
      for (const previous of entry.supersedes ?? []) {
        if (previous === entry.id) throw new MemoryError("\u4E00\u6761\u8BB0\u5FC6\u4E0D\u80FD\u66FF\u4EE3\u81EA\u5DF1\u3002", "VALIDATION_ERROR");
      }
    }
    const base = mode === "replace" ? [] : clone(this.data.entries);
    let imported = 0;
    let updated = 0;
    for (const entry of incoming) {
      const index = base.findIndex((row) => row.id === entry.id);
      if (index >= 0) {
        base[index] = clone(entry);
        updated += 1;
      } else {
        base.push(clone(entry));
        imported += 1;
      }
    }
    if (base.length > MAX_ENTRIES) throw new MemoryError(`\u6700\u591A\u4FDD\u5B58 ${MAX_ENTRIES} \u6761\u8BB0\u5FC6\uFF0C\u8BF7\u5148\u6574\u7406\u3002`, "INVALID_STATE");
    for (const entry of incoming) {
      for (const previousId of entry.supersedes ?? []) {
        if (!base.some((row) => row.id === previousId)) throw new MemoryError(`\u627E\u4E0D\u5230\u88AB\u66FF\u4EE3\u7684\u8BB0\u5FC6\uFF1A${previousId}`, "VALIDATION_ERROR");
      }
    }
    for (const entry of base) {
      for (const previousId of entry.supersedes ?? []) {
        const previous = base.find((row) => row.id === previousId);
        if (previous) {
          previous.supersededBy = entry.id;
          previous.pinned = false;
        }
      }
      if (entry.status === "candidate") {
        entry.pinned = false;
        entry.enabled = false;
      }
    }
    await this.persist({ version: 1, entries: base });
    return { imported, updated, total: base.length };
  }
};

// src/host/studio.ts
var StudioError = class extends Error {
  code;
  constructor(message, code = "STUDIO_ERROR") {
    super(message);
    this.name = "StudioError";
    this.code = code;
  }
};
var clone2 = (value) => structuredClone(value);
var defaultMakeId = (prefix) => `${prefix}_${randomUUID3().replace(/-/g, "").slice(0, 12)}`;
var CHANNEL_COLORS = ["#F25F7A", "#4F6BED", "#0EA5A4", "#D97706", "#7C5CFF", "#8B5CF6"];
var SKILL_COLORS = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6"];
var MAX_CREATIONS = 100;
function record2(value) {
  return value && typeof value === "object" ? value : {};
}
function asText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function clip(value, max) {
  return value.length > max ? value.slice(0, max).trim() : value;
}
function requiredText(value, label) {
  const text2 = asText(value).trim();
  if (!text2) throw new StudioError(`${label}\u4E0D\u80FD\u4E3A\u7A7A\u3002`, "VALIDATION_ERROR");
  return text2;
}
function asStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string").map((item) => item.trim()).filter(Boolean);
}
function recordShape(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function validSkill(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.id === "string" && typeof item.slug === "string" && typeof item.name === "string" && typeof item.description === "string" && typeof item.category === "string" && typeof item.icon === "string" && typeof item.color === "string" && validSkillFiles(item.draftFiles) && typeof item.stableVersion === "number" && Array.isArray(item.stableHistory) && item.stableHistory.every((version) => typeof version === "number") && Array.isArray(item.versions) && item.versions.every((version) => {
    const row = recordShape(version);
    return Boolean(row) && typeof row.version === "number" && validSkillFiles(row.files) && typeof row.note === "string" && typeof row.createdAt === "string";
  }) && typeof item.updatedAt === "string";
}
function validSkillFiles(value) {
  return Array.isArray(value) && value.every((file) => {
    const item = recordShape(file);
    return Boolean(item) && typeof item.path === "string" && typeof item.content === "string";
  });
}
function validModelSelection(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.provider === "string" && item.provider.length > 0 && typeof item.model === "string" && item.model.length > 0 && typeof item.label === "string" && (item.reasoningEffort === void 0 || typeof item.reasoningEffort === "string") && (item.reasoningLabel === void 0 || typeof item.reasoningLabel === "string");
}
function validRole(value, requireModel = true) {
  const item = recordShape(value);
  if (!item) return false;
  const execution = recordShape(item.execution);
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.description === "string" && typeof item.instructions === "string" && Array.isArray(item.skillIds) && item.skillIds.every((id) => typeof id === "string") && typeof item.revision === "number" && typeof item.updatedAt === "string" && Boolean(execution) && typeof execution.environmentId === "string" && (execution.agentId === null || typeof execution.agentId === "string") && (!requireModel || item.model === null || validModelSelection(item.model));
}
function validChannel(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.platform === "string" && typeof item.format === "string" && typeof item.color === "string" && typeof item.context === "string" && typeof item.revision === "number" && typeof item.updatedAt === "string";
}
function validBrief(value) {
  if (value === null) return true;
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.title === "string" && typeof item.content === "string" && typeof item.submittedAt === "string";
}
function validCreationAttachment(value) {
  const item = recordShape(value);
  if (!item) return false;
  const base = typeof item.id === "string" && typeof item.name === "string" && typeof item.mediaType === "string" && typeof item.uploadBytes === "number" && item.uploadBytes >= 0 && typeof item.createdAt === "string" && (item.kind === "image" || item.kind === "file");
  if (!base) return false;
  if (item.kind === "image") {
    const image = recordShape(item.image);
    if (!image) return false;
    const dims = recordShape(image.originalDimensions);
    return typeof image.attachmentId === "string" && typeof image.mediaType === "string" && typeof image.bytes === "number" && typeof image.width === "number" && typeof image.height === "number" && (image.name === void 0 || typeof image.name === "string") && (image.originalDimensions === void 0 || typeof dims?.width === "number" && typeof dims?.height === "number");
  }
  const file = recordShape(item.file);
  return Boolean(file) && typeof file.attachmentId === "string" && typeof file.name === "string" && typeof file.bytes === "number";
}
function validCreationDraft(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.idea === "string" && (item.roleId === null || typeof item.roleId === "string") && Array.isArray(item.channelIds) && item.channelIds.every((id) => typeof id === "string") && Array.isArray(item.attachments) && item.attachments.every(validCreationAttachment) && typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}
function validCreation(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.id === "string" && typeof item.idea === "string" && typeof item.roleId === "string" && typeof item.roleName === "string" && Array.isArray(item.channelIds) && item.channelIds.every((id) => typeof id === "string") && Array.isArray(item.channelNames) && item.channelNames.every((name2) => typeof name2 === "string") && Array.isArray(item.attachments) && item.attachments.every(validCreationAttachment) && typeof item.briefSessionId === "string" && (item.briefAgentPreset === null || typeof item.briefAgentPreset === "string") && validBrief(item.brief) && (item.executionSessionId === void 0 || typeof item.executionSessionId === "string") && (item.executionAgentPreset === void 0 || item.executionAgentPreset === null || typeof item.executionAgentPreset === "string") && (item.executedAt === void 0 || typeof item.executedAt === "string") && (item.completedAt === void 0 || typeof item.completedAt === "string") && (item.archivedAt === void 0 || typeof item.archivedAt === "string") && typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}
var MAIN_JOB_KINDS = ["brief", "execution", "skill_authoring", "skill_iteration", "skill_compare"];
var MAIN_JOB_STATUSES = ["running", "waiting", "awaiting_confirmation", "completed", "failed", "interrupted"];
var MAIN_APPROVAL_KINDS = ["execute", "publish"];
var MAIN_APPROVAL_STATUSES = ["pending", "approved", "rejected", "superseded"];
function validMainBot(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.sessionId === "string" && item.sessionId.length > 0 && (item.agentPreset === null || typeof item.agentPreset === "string") && (item.model === null || validModelSelection(item.model)) && typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}
function validMainJob(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.id === "string" && item.id.length > 0 && MAIN_JOB_KINDS.includes(item.kind) && MAIN_JOB_STATUSES.includes(item.status) && typeof item.title === "string" && typeof item.mainSessionId === "string" && ["workerSessionId", "creationId", "roleId", "roleName", "skillId", "skillName", "summary", "error", "lastEvent", "completedAt"].every((key) => item[key] === void 0 || typeof item[key] === "string") && (item.compare === void 0 || item.compare !== null) && typeof item.createdAt === "string" && typeof item.updatedAt === "string";
}
function validMainApproval(value) {
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.id === "string" && item.id.length > 0 && MAIN_APPROVAL_KINDS.includes(item.kind) && MAIN_APPROVAL_STATUSES.includes(item.status) && typeof item.title === "string" && typeof item.detail === "string" && typeof item.contentDigest === "string" && /^[a-f0-9]{64}$/.test(item.contentDigest) && ["creationId", "skillId", "jobId", "decidedAt"].every((key) => item[key] === void 0 || typeof item[key] === "string") && typeof item.createdAt === "string";
}
function validLegacyCollections(item) {
  return Array.isArray(item.roles) && item.roles.every((role) => validRole(role, true)) && Array.isArray(item.skills) && item.skills.every(validSkill) && Array.isArray(item.channels) && item.channels.every(validChannel) && Array.isArray(item.creations) && item.creations.every(validCreation) && (item.creationDraft === null || validCreationDraft(item.creationDraft));
}
function isStudioData(value) {
  const item = recordShape(value);
  if (!item) return false;
  return item.version === 9 && validLegacyCollections(item) && (item.mainBot === null || validMainBot(item.mainBot)) && Array.isArray(item.jobs) && item.jobs.every(validMainJob) && Array.isArray(item.approvals) && item.approvals.every(validMainApproval);
}
function isLegacyV8Data(value) {
  const item = recordShape(value);
  return Boolean(item) && item.version === 8 && validLegacyCollections(item);
}
function upgradeLegacyV8(value) {
  if (!isLegacyV8Data(value)) return null;
  const legacy = value;
  const upgraded = {
    version: 9,
    roles: legacy.roles,
    skills: legacy.skills,
    channels: legacy.channels,
    creations: legacy.creations,
    mainBot: null,
    jobs: [],
    approvals: [],
    creationDraft: legacy.creationDraft
  };
  return isStudioData(upgraded) ? upgraded : null;
}
function parseRoleModel(value) {
  if (value === null || value === void 0) return null;
  const item = recordShape(value);
  if (!item) throw new StudioError("Bot \u6A21\u578B\u914D\u7F6E\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
  const provider = clip(requiredText(item.provider, "\u6A21\u578B\u670D\u52A1"), 120);
  const model = clip(requiredText(item.model, "\u6A21\u578B"), 200);
  const label = clip(asText(item.label).trim() || model, 100);
  if (item.reasoningEffort !== void 0 && item.reasoningEffort !== null && typeof item.reasoningEffort !== "string") {
    throw new StudioError("\u63A8\u7406\u7B49\u7EA7\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
  }
  const reasoningEffort = asText(item.reasoningEffort).trim();
  if (reasoningEffort.length > 80) throw new StudioError("\u63A8\u7406\u7B49\u7EA7\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
  if (!reasoningEffort) return { provider, model, label };
  const reasoningLabel = clip(asText(item.reasoningLabel).trim(), 100) || reasoningEffort;
  return { provider, model, label, reasoningEffort, reasoningLabel };
}
function parseJsonObject(raw) {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
      }
    }
    throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u4E0D\u662F\u5408\u6CD5\u7684 JSON\u3002", "MODEL_OUTPUT_INVALID");
  }
}
function totalUsage(usages) {
  const present = usages.filter((usage) => Boolean(usage));
  if (!present.length) return void 0;
  return present.reduce((sum, usage) => ({
    inputTokens: sum.inputTokens + Number(usage.inputTokens ?? 0),
    outputTokens: sum.outputTokens + Number(usage.outputTokens ?? 0),
    totalTokens: (sum.totalTokens ?? 0) + Number(usage.totalTokens ?? usage.inputTokens + usage.outputTokens)
  }), { inputTokens: 0, outputTokens: 0, totalTokens: 0 });
}
function digestText(text2) {
  return createHash("sha256").update(text2).digest("hex");
}
function briefDigest(creation) {
  return digestText(JSON.stringify([creation.brief?.title ?? "", creation.brief?.content ?? ""]));
}
function skillDraftDigest(skill) {
  const files = [...skill.draftFiles].sort((a, b) => a.path.localeCompare(b.path));
  return digestText(JSON.stringify(files));
}
var StudioEngine = class {
  rootDir;
  stateFile;
  clock;
  makeId;
  llm;
  agentSessions;
  execution;
  attachmentStore;
  memoryStore;
  notices = [];
  watchGeneration = /* @__PURE__ */ new Map();
  background = /* @__PURE__ */ new Set();
  data = null;
  initPromise = null;
  pending = Promise.resolve();
  constructor(options) {
    this.rootDir = options.rootDir;
    this.stateFile = path4.join(options.rootDir, "studio.json");
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.execution = options.execution ?? null;
    this.attachmentStore = options.attachments ?? null;
    this.memoryStore = new MemoryStore({
      rootDir: options.rootDir,
      ...options.now ? { now: options.now } : {},
      ...options.makeId ? { makeId: options.makeId } : {}
    });
  }
  now() {
    return new Date(this.clock()).toISOString();
  }
  async init() {
    if (this.data) return;
    if (!this.initPromise) this.initPromise = this.load();
    await this.initPromise;
  }
  async load() {
    await mkdir4(this.rootDir, { recursive: true });
    try {
      await this.memoryStore.init();
    } catch (error) {
      if (error instanceof MemoryError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u8BFB\u53D6\u672C\u5730\u8BB0\u5FC6\u5931\u8D25\uFF1A${error.message}`, "IO_ERROR");
    }
    try {
      const raw = await readFile2(this.stateFile, "utf8");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError("\u672C\u5730\u6570\u636E\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", "CORRUPT_STATE");
      }
      const upgraded = isStudioData(parsed) ? parsed : upgradeLegacyV8(parsed);
      if (!upgraded) throw new StudioError("\u672C\u5730\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u5907\u4EFD\u540E\u91CD\u7F6E\u6570\u636E\u3002", "CORRUPT_STATE");
      const migrated = parsed?.version === 8;
      let changed = this.ensureGenerationSkills(upgraded);
      const recovered = this.markInterruptedJobs(upgraded);
      if (migrated || changed || recovered) await this.persist(upgraded);
      this.data = upgraded;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error.code !== "ENOENT") {
        throw new StudioError(`\u8BFB\u53D6\u672C\u5730\u6570\u636E\u5931\u8D25\uFF1A${error.message}`, "IO_ERROR");
      }
      const seeded = createSeedData(this.now(), this.makeId);
      await this.persist(seeded);
      this.data = seeded;
    }
  }
  /**
   * In-process watchers do not survive a Host reload. Keep the task and its
   * worker session id, but surface that live feedback must be re-checked.
   */
  markInterruptedJobs(data) {
    let changed = false;
    const now = this.now();
    for (const job of data.jobs) {
      if (job.status !== "running" && job.status !== "waiting") continue;
      job.status = "interrupted";
      job.error = "\u96D5\u9F99\u9601\u5DF2\u91CD\u65B0\u52A0\u8F7D\uFF0C\u6CA1\u6709\u4FDD\u7559\u8FD9\u6B21\u4EFB\u52A1\u7684\u5B9E\u65F6\u76D1\u542C\u3002\u539F\u5DE5\u4F5C\u4F1A\u8BDD\u4ECD\u5728 DSH \u4E2D\uFF0C\u53EF\u6253\u5F00\u4F1A\u8BDD\u68C0\u67E5\uFF0C\u6216\u91CD\u65B0\u53D1\u8D77\u4EFB\u52A1\u3002";
      job.updatedAt = now;
      changed = true;
    }
    return changed;
  }
  async persist(data) {
    await mkdir4(this.rootDir, { recursive: true });
    const temp = `${this.stateFile}.${process.pid}.tmp`;
    await writeFile3(temp, `${JSON.stringify(data, null, 2)}
`, "utf8");
    await rename2(temp, this.stateFile);
  }
  enqueue(task) {
    const run = this.pending.then(task, task);
    this.pending = run.then(() => void 0, () => void 0);
    return run;
  }
  async executionCatalog() {
    if (!this.execution) return unavailableExecutionCatalog();
    try {
      return await this.execution.catalog();
    } catch (error) {
      return unavailableExecutionCatalog(`\u6267\u884C\u73AF\u5883\u76EE\u5F55\u8BFB\u53D6\u5931\u8D25\uFF1A${error.message}`);
    }
  }
  async view(data) {
    return {
      ...clone2(data),
      executionCatalog: await this.executionCatalog(),
      memories: this.memoryStore.list()
    };
  }
  async snapshot() {
    await this.init();
    await this.pending;
    return this.view(this.data);
  }
  async dispatch(action) {
    return this.enqueue(async () => {
      await this.init();
      const next = clone2(this.data);
      this.notices = [];
      let result;
      try {
        result = await this.applyAction(next, action.type, record2(action.payload));
        await this.persist(next);
        this.data = next;
      } catch (error) {
        this.notices = [];
        throw error;
      }
      const notices = this.notices;
      this.notices = [];
      const snapshot = await this.view(next);
      for (const text2 of notices) await this.deliverMainNotice(text2);
      return { snapshot, result: result === void 0 ? null : result };
    });
  }
  notifyMain(text2) {
    if (!this.data?.mainBot) return;
    this.notices.push(text2);
  }
  async deliverMainNotice(text2) {
    const sessionId = this.data?.mainBot?.sessionId;
    if (!sessionId || typeof this.agentSessions?.followup !== "function") return;
    try {
      await this.agentSessions.followup(sessionId, `[\u96D5\u9F99\u9601\u4EFB\u52A1\u4E8B\u4EF6] ${text2}`);
    } catch {
    }
  }
  skill(data, payload) {
    const id = requiredText(payload.skillId ?? payload.id, "Skill ID");
    const skill = data.skills.find((item) => item.id === id);
    if (!skill) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Skill\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return skill;
  }
  supersedePendingPublish(data, skillId, now) {
    for (const approval of data.approvals) {
      if (approval.kind === "publish" && approval.status === "pending" && approval.skillId === skillId) {
        approval.status = "superseded";
        approval.decidedAt = now;
      }
    }
  }
  async applyAction(data, type, payload) {
    switch (type) {
      case "role.save":
        return this.saveRole(data, payload);
      case "role.delete":
        return this.deleteRole(data, payload);
      case "skill.publish":
        return this.publishSkill(data, payload);
      case "skill.rollback":
        return this.rollbackSkill(data, payload);
      case "skill.delete":
        return this.deleteSkill(data, payload);
      case "skill.agentSave":
        return this.agentSaveSkill(data, payload);
      case "skill.upload":
        return this.uploadSkill(data, payload);
      case "skill.compare":
        return this.compareSkill(data, payload);
      case "skill.authoring.start":
        return this.startSkillAuthoring(data, payload);
      case "channel.save":
        return this.saveChannel(data, payload);
      case "channel.delete":
        return this.deleteChannel(data, payload);
      case "model.catalog":
        return this.modelCatalog();
      case "creation.start":
        return this.startBrief(data, payload);
      case "brief.submit":
        return this.submitBrief(data, payload);
      case "creation.execute":
        return this.startExecution(data, payload);
      case "creation.draft.save":
        return this.saveDraft(data, payload);
      case "creation.draft.clear":
        return this.clearDraft(data);
      case "creation.attachment.add":
        return this.addAttachment(data, payload);
      case "creation.attachment.remove":
        return this.removeAttachment(data, payload);
      case "creation.complete":
        return this.completeCreation(data, payload);
      case "execution.complete":
        return this.completeExecution(data, payload);
      case "creation.reopen":
        return this.reopenCreation(data, payload);
      case "creation.archive":
        return this.archiveCreation(data, payload);
      case "creation.restore":
        return this.restoreCreation(data, payload);
      case "creation.delete":
        return this.deleteCreation(data, payload);
      case "creation.reuse":
        return this.reuseCreation(data, payload);
      case "main.start":
        return this.startMainBot(data);
      case "main.model.save":
        return this.saveMainModel(data, payload);
      case "main.task.start":
        return this.mainTaskStart(data, payload);
      case "main.task.revise":
        return this.mainTaskRevise(data, payload);
      case "main.job.status":
        return this.mainJobStatus(data, payload);
      case "main.job.worker_event":
        return this.mainWorkerEvent(data, payload);
      case "main.skill.start":
        return this.mainSkillStart(data, payload);
      case "main.skill.followup":
        return this.mainSkillFollowup(data, payload);
      case "main.skill.compare":
        return this.mainSkillCompare(data, payload);
      case "main.skill.compare_done":
        return this.mainCompareDone(data, payload);
      case "main.skill.compare_failed":
        return this.mainCompareFailed(data, payload);
      case "main.request.publish":
        return this.mainRequestPublish(data, payload);
      case "main.approval.decide":
        return this.decideMainApproval(data, payload);
      case "memory.save":
        return this.memorySave(data, payload);
      case "memory.update":
        return this.memoryUpdate(data, payload);
      case "memory.remove":
        return this.memoryRemove(data, payload);
      case "memory.confirm":
        return this.memoryConfirm(data, payload);
      case "memory.search":
        return this.memorySearch(payload);
      case "memory.suggest":
        return this.memorySuggest(data, payload);
      case "memory.export":
        return { export: this.memoryStore.exportData() };
      case "memory.import":
        return this.memoryImport(payload);
      default:
        throw new StudioError(`\u672A\u77E5\u64CD\u4F5C\uFF1A${type}`, "UNKNOWN_ACTION");
    }
  }
  async modelCatalog() {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }
  creationRecord(data, payload) {
    const id = requiredText(payload.creationId, "\u521B\u4F5C ID");
    const creation = data.creations.find((item) => item.id === id);
    if (!creation) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u6B21\u521B\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return creation;
  }
  /** Persist the current composer selection (one local draft). */
  saveDraft(data, payload) {
    const now = this.now();
    const idea = clip(asText(payload.idea).trim(), 8e3);
    const roleValue = asText(payload.roleId).trim();
    const roleId = roleValue && data.roles.some((role) => role.id === roleValue) ? roleValue : null;
    const channelIds = [...new Set(asStringArray(payload.channelIds))].filter((id) => data.channels.some((channel) => channel.id === id));
    const attachments = data.creationDraft?.attachments ?? [];
    if (!idea && !attachments.length) throw new StudioError("\u8349\u7A3F\u9700\u8981\u5148\u5199\u4E0B\u60F3\u6CD5\u6216\u6DFB\u52A0\u9644\u4EF6\u3002", "VALIDATION_ERROR");
    const draft = {
      idea,
      roleId,
      channelIds,
      attachments,
      createdAt: data.creationDraft?.createdAt ?? now,
      updatedAt: now
    };
    data.creationDraft = draft;
    return { draft: clone2(draft) };
  }
  clearDraft(data) {
    data.creationDraft = null;
    return { cleared: true };
  }
  /**
   * Save one uploaded image or file durably through DSH's attachment store.
   * PNG / JPEG / WebP / GIF become native image blocks; every other file is a
   * verbatim file block whose read-only path the model can inspect on demand.
   */
  async addAttachment(data, payload) {
    if (!this.attachmentStore) {
      throw new StudioError("DSH \u9644\u4EF6\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u6DFB\u52A0\u4E0A\u4F20\u9644\u4EF6\u3002", "ATTACHMENTS_UNAVAILABLE");
    }
    const name2 = clip(asText(payload.name).trim(), 240) || "\u672A\u547D\u540D\u9644\u4EF6";
    const mediaType = (asText(payload.mediaType).trim().toLowerCase() || "application/octet-stream").slice(0, 100);
    const encoded = asText(payload.data);
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
      throw new StudioError(`\u9644\u4EF6\u300C${name2}\u300D\u7684\u5185\u5BB9\u4E0D\u662F\u6709\u6548\u7684\u4E0A\u4F20\u6570\u636E\u3002`, "VALIDATION_ERROR");
    }
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.length > MAX_ATTACHMENT_BYTES) {
      throw new StudioError(`\u9644\u4EF6\u300C${name2}\u300D\u8D85\u8FC7\u5355\u4E2A ${MAX_ATTACHMENT_BYTES / (1024 * 1024)} MB \u4E0A\u9650\u3002`, "VALIDATION_ERROR");
    }
    const existingCount = data.creationDraft?.attachments.length ?? 0;
    if (existingCount >= MAX_CREATION_ATTACHMENTS) {
      throw new StudioError(`\u6BCF\u6B21\u521B\u4F5C\u6700\u591A\u6DFB\u52A0 ${MAX_CREATION_ATTACHMENTS} \u4E2A\u9644\u4EF6\u3002`, "VALIDATION_ERROR");
    }
    const now = this.now();
    let attachment;
    try {
      if (isImageMediaType(mediaType)) {
        const ref = await this.attachmentStore.saveImage({ data: new Uint8Array(bytes), mediaType, name: name2 });
        attachment = {
          id: this.makeId("attachment"),
          kind: "image",
          name: clip(ref.name ?? name2, 240),
          mediaType: ref.mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          image: clone2(ref)
        };
      } else {
        const ref = await this.attachmentStore.saveFile({ data: new Uint8Array(bytes), name: name2 });
        attachment = {
          id: this.makeId("attachment"),
          kind: "file",
          name: clip(ref.name ?? name2, 240),
          mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          file: clone2(ref)
        };
      }
    } catch (error) {
      throw new StudioError(`\u9644\u4EF6\u300C${name2}\u300D\u65E0\u6CD5\u4F7F\u7528\uFF1A${error.message}`, "VALIDATION_ERROR");
    }
    const draft = data.creationDraft ?? {
      idea: "",
      roleId: null,
      channelIds: [],
      attachments: [],
      createdAt: now,
      updatedAt: now
    };
    draft.attachments.push(attachment);
    draft.updatedAt = now;
    data.creationDraft = draft;
    return { attachmentId: attachment.id, attachment: clone2(attachment) };
  }
  removeAttachment(data, payload) {
    const id = requiredText(payload.attachmentId, "\u9644\u4EF6 ID");
    const draft = data.creationDraft;
    const attachment = draft?.attachments.find((item) => item.id === id);
    if (!draft || !attachment) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u9644\u4EF6\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    draft.attachments = draft.attachments.filter((item) => item.id !== id);
    draft.updatedAt = this.now();
    if (!draft.idea.trim() && !draft.attachments.length) data.creationDraft = null;
    return { attachmentId: id };
  }
  completeCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) throw new StudioError("\u5DF2\u5F52\u6863\u7684\u521B\u4F5C\u8BF7\u5148\u6062\u590D\uFF0C\u518D\u6807\u8BB0\u5B8C\u6210\u3002", "INVALID_STATE");
    if (!creation.executionSessionId) throw new StudioError("\u8FD8\u6CA1\u6709\u5F00\u59CB\u6267\u884C\uFF0C\u4E0D\u80FD\u6807\u8BB0\u4E3A\u5DF2\u5B8C\u6210\u3002", "INVALID_STATE");
    if (!creation.completedAt) {
      creation.completedAt = this.now();
      creation.updatedAt = creation.completedAt;
    }
    return { creationId: creation.id, completedAt: creation.completedAt };
  }
  /** DSH execution-completion tool path: derive the creation from the calling execution session. */
  completeExecution(data, payload) {
    const sessionId = requiredText(payload.sessionId, "\u6267\u884C\u4F1A\u8BDD");
    const creation = data.creations.find((item) => item.executionSessionId === sessionId);
    if (!creation) throw new StudioError("\u5F53\u524D\u4F1A\u8BDD\u4E0D\u662F\u96D5\u9F99\u9601\u7684\u6267\u884C\u4F1A\u8BDD\uFF0C\u4E0D\u80FD\u6807\u8BB0\u521B\u4F5C\u5B8C\u6210\u3002", "NOT_FOUND");
    const alreadyCompleted = Boolean(creation.completedAt);
    const result = this.completeCreation(data, { creationId: creation.id });
    this.syncExecutionCompleted(data, creation, result.completedAt, alreadyCompleted);
    return { ...result, title: creation.brief?.title ?? "", alreadyCompleted };
  }
  reopenCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) throw new StudioError("\u5DF2\u5F52\u6863\u7684\u521B\u4F5C\u8BF7\u5148\u6062\u590D\uFF0C\u518D\u7EE7\u7EED\u8FED\u4EE3\u3002", "INVALID_STATE");
    if (!creation.completedAt) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u5F53\u524D\u6CA1\u6709\u6807\u8BB0\u4E3A\u5DF2\u5B8C\u6210\u3002", "INVALID_STATE");
    delete creation.completedAt;
    creation.updatedAt = this.now();
    return { creationId: creation.id };
  }
  archiveCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    if (!creation.archivedAt) {
      creation.archivedAt = this.now();
      creation.updatedAt = creation.archivedAt;
    }
    return { creationId: creation.id, archivedAt: creation.archivedAt };
  }
  restoreCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) {
      delete creation.archivedAt;
      creation.updatedAt = this.now();
    }
    return { creationId: creation.id };
  }
  deleteCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    if (!creation.archivedAt) throw new StudioError("\u8BF7\u5148\u5F52\u6863\u8FD9\u6B21\u521B\u4F5C\uFF0C\u518D\u5220\u9664\u8BB0\u5F55\u3002", "INVALID_STATE");
    data.creations = data.creations.filter((item) => item.id !== creation.id);
    return { creationId: creation.id, deleted: true };
  }
  /** Load an existing record's idea, Bot, platforms and attachments into a fresh draft. */
  reuseCreation(data, payload) {
    const creation = this.creationRecord(data, payload);
    const current = data.creationDraft;
    if (current && (current.idea.trim() || current.attachments.length)) {
      throw new StudioError("\u5DF2\u6709\u8349\u7A3F\uFF0C\u8BF7\u5148\u6E05\u7A7A\u6216\u5F00\u59CB\u521B\u4F5C\uFF0C\u518D\u590D\u7528\u8FD9\u6761\u8BB0\u5F55\u3002", "INVALID_STATE");
    }
    const now = this.now();
    const roleId = data.roles.some((role) => role.id === creation.roleId) ? creation.roleId : null;
    const channelIds = creation.channelIds.filter((id) => data.channels.some((channel) => channel.id === id));
    const draft = {
      idea: creation.idea,
      roleId,
      channelIds,
      attachments: clone2(creation.attachments ?? []),
      createdAt: now,
      updatedAt: now
    };
    data.creationDraft = draft;
    return { creationId: creation.id, draft: clone2(draft) };
  }
  saveRole(data, payload) {
    const id = asText(payload.roleId ?? payload.id).trim();
    const existing = id ? data.roles.find((role2) => role2.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Bot\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const now = this.now();
    const role = existing ?? {
      id: this.makeId("role"),
      name: "",
      description: "",
      instructions: "",
      skillIds: [],
      revision: 0,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
      model: null
    };
    if (payload.name !== void 0 || !existing) role.name = clip(requiredText(payload.name, "Bot \u540D\u79F0"), 60);
    if (payload.description !== void 0) role.description = clip(asText(payload.description).trim(), 160);
    if (payload.instructions !== void 0 || !existing) role.instructions = clip(requiredText(payload.instructions, "\u9886\u57DF\u8BBE\u5B9A"), 4e3);
    if (payload.skillIds !== void 0) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      for (const skillId of ids) {
        if (!data.skills.some((skill) => skill.id === skillId)) throw new StudioError("\u7ED1\u5B9A\u7684 Skill \u4E0D\u5B58\u5728\u3002", "VALIDATION_ERROR");
      }
      role.skillIds = ids;
    }
    const rawExecution = record2(payload.execution);
    if (payload.execution !== void 0) {
      const environmentId = asText(rawExecution.environmentId, DSH_ENVIRONMENT_ID).trim() || DSH_ENVIRONMENT_ID;
      if (environmentId !== DSH_ENVIRONMENT_ID) throw new StudioError("\u5F53\u524D\u53EA\u652F\u6301 DSH \u6267\u884C\u73AF\u5883\u3002", "VALIDATION_ERROR");
      const agentId = asText(rawExecution.agentId).trim() || null;
      if (agentId && agentId.length > 120) throw new StudioError("Agent \u6807\u8BC6\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
      role.execution = { environmentId, agentId };
    }
    if (payload.model !== void 0 || !existing) role.model = parseRoleModel(payload.model);
    role.revision += 1;
    role.updatedAt = now;
    if (!existing) data.roles.push(role);
    return { roleId: role.id, revision: role.revision };
  }
  deleteRole(data, payload) {
    const id = requiredText(payload.roleId ?? payload.id, "Bot ID");
    const role = data.roles.find((item) => item.id === id);
    if (!role) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Bot\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (data.roles.length <= 1) throw new StudioError("\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A Bot\uFF0C\u4E0D\u80FD\u5220\u9664\u6700\u540E\u4E00\u4E2A\u3002", "INVALID_STATE");
    data.roles = data.roles.filter((item) => item.id !== role.id);
    if (data.creationDraft?.roleId === role.id) data.creationDraft.roleId = null;
    return { roleId: role.id };
  }
  saveChannel(data, payload) {
    const id = asText(payload.id ?? payload.channelId).trim();
    const existing = id ? data.channels.find((channel2) => channel2.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5E73\u53F0\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const now = this.now();
    const channel = existing ?? {
      id: this.makeId("channel"),
      name: "",
      platform: "",
      format: "",
      color: CHANNEL_COLORS[data.channels.length % CHANNEL_COLORS.length],
      context: "",
      revision: 0,
      updatedAt: now
    };
    if (payload.name !== void 0 || !existing) channel.name = clip(requiredText(payload.name, "\u5E73\u53F0\u540D\u79F0"), 60);
    if (payload.platform !== void 0 || !existing) channel.platform = clip(requiredText(payload.platform, "\u5E73\u53F0"), 60);
    if (payload.format !== void 0 || !existing) channel.format = clip(requiredText(payload.format, "\u4EA7\u7269\u5F62\u6001"), 60);
    if (payload.context !== void 0 || !existing) channel.context = clip(requiredText(payload.context, "\u5E73\u53F0\u89C4\u5219\u4E0A\u4E0B\u6587"), 4e3);
    if (payload.color !== void 0) channel.color = clip(asText(payload.color).trim() || channel.color, 30);
    channel.revision += 1;
    channel.updatedAt = now;
    if (!existing) data.channels.push(channel);
    return { channelId: channel.id, revision: channel.revision };
  }
  deleteChannel(data, payload) {
    const id = requiredText(payload.channelId ?? payload.id, "\u5E73\u53F0 ID");
    const channel = data.channels.find((item) => item.id === id);
    if (!channel) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5E73\u53F0\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (data.channels.length <= 1) throw new StudioError("\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A\u5E73\u53F0\uFF0C\u4E0D\u80FD\u5220\u9664\u6700\u540E\u4E00\u4E2A\u3002", "INVALID_STATE");
    data.channels = data.channels.filter((item) => item.id !== channel.id);
    if (data.creationDraft) data.creationDraft.channelIds = data.creationDraft.channelIds.filter((id2) => id2 !== channel.id);
    return { channelId: channel.id };
  }
  publishSkill(data, payload, fromMainApproval = false) {
    const skill = this.skill(data, payload);
    const now = this.now();
    const stable = skill.versions.find((version) => version.version === skill.stableVersion);
    if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\uFF0C\u65E0\u6CD5\u53D1\u5E03\u3002", "CORRUPT_STATE");
    const files = clone2(skill.draftFiles);
    if (!files.length) throw new StudioError("Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (skillFilesEqual(files, stable.files)) throw new StudioError("\u8349\u7A3F\u4E0E stable \u6CA1\u6709\u5DEE\u5F02\uFF0C\u65E0\u9700\u53D1\u5E03\u3002", "INVALID_STATE");
    const nextVersion = Math.max(...skill.versions.map((version) => version.version)) + 1;
    skill.versions.push({ version: nextVersion, files, note: asText(payload.note).trim() || "\u53D1\u5E03\u65B0\u7248\u672C", createdAt: now });
    skill.stableVersion = nextVersion;
    skill.stableHistory.push(nextVersion);
    skill.draftFiles = clone2(files);
    skill.updatedAt = now;
    this.supersedePendingPublish(data, skill.id, now);
    if (!fromMainApproval) {
      const job = data.jobs.find((item) => item.skillId === skill.id && (item.kind === "skill_authoring" || item.kind === "skill_iteration"));
      if (job) this.notifyMain(`\u7528\u6237\u5DF2\u5728 Skill \u9875\u9762\u76F4\u63A5\u53D1\u5E03 Skill\u300C${skill.name}\u300D\u4E3A\u7A33\u5B9A v${nextVersion}\u3002\u8BF7\u77E5\u6089\uFF0C\u4E0D\u9700\u8981\u518D\u8BF7\u6C42\u786E\u8BA4\u3002`);
    }
    return { skillId: skill.id, version: nextVersion };
  }
  rollbackSkill(data, payload) {
    const skill = this.skill(data, payload);
    if (skill.stableHistory.length <= 1) throw new StudioError("\u6CA1\u6709\u53EF\u56DE\u6EDA\u7684\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C\u3002", "INVALID_STATE");
    skill.stableHistory.pop();
    const previous = skill.stableHistory[skill.stableHistory.length - 1];
    const version = skill.versions.find((item) => item.version === previous);
    if (!version) throw new StudioError("Skill \u7684\u5386\u53F2\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\u3002", "CORRUPT_STATE");
    skill.stableVersion = previous;
    skill.draftFiles = clone2(version.files);
    const now = this.now();
    skill.updatedAt = now;
    this.supersedePendingPublish(data, skill.id, now);
    return { skillId: skill.id, version: previous };
  }
  deleteSkill(data, payload) {
    const skill = this.skill(data, payload);
    const bound = data.roles.find((role) => role.skillIds.includes(skill.id));
    if (bound) throw new StudioError(`Skill \u4ECD\u88AB Bot\u300C${bound.name}\u300D\u4F7F\u7528\uFF0C\u8BF7\u5148\u89E3\u7ED1\u540E\u518D\u5220\u9664\u3002`, "INVALID_STATE");
    this.supersedePendingPublish(data, skill.id, this.now());
    data.skills = data.skills.filter((item) => item.id !== skill.id);
    return { skillId: skill.id };
  }
  /**
   * Manual Skill upload. The complete folder goes through the same Agent
   * Skills validator as Agent-authored skills; a valid upload is immediately
   * usable. A new slug starts as stable v1; an existing slug is appended as a
   * new stable version (no extra publish step). Invalid folders leave state untouched.
   */
  uploadSkill(data, payload) {
    let prepared;
    try {
      prepared = prepareUploadedSkillFolder(payload.files);
    } catch (error) {
      if (error instanceof SkillFolderError) throw new StudioError(error.message, "VALIDATION_ERROR");
      throw error;
    }
    const now = this.now();
    const existing = data.skills.find((skill2) => skill2.slug === prepared.slug);
    if (existing) {
      const stable = existing.versions.find((version) => version.version === existing.stableVersion);
      if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\uFF0C\u65E0\u6CD5\u4E0A\u4F20\u66F4\u65B0\u3002", "CORRUPT_STATE");
      existing.draftFiles = clone2(prepared.files);
      existing.description = prepared.description;
      existing.updatedAt = now;
      if (skillFilesEqual(stable.files, prepared.files)) {
        return { skillId: existing.id, created: false, updated: false, version: existing.stableVersion, slug: existing.slug };
      }
      const nextVersion = Math.max(...existing.versions.map((version) => version.version)) + 1;
      existing.versions.push({ version: nextVersion, files: clone2(prepared.files), note: "\u901A\u8FC7\u4E0A\u4F20\u66F4\u65B0", createdAt: now });
      existing.stableVersion = nextVersion;
      existing.stableHistory.push(nextVersion);
      this.supersedePendingPublish(data, existing.id, now);
      return { skillId: existing.id, created: false, updated: true, version: nextVersion, slug: existing.slug };
    }
    const skill = {
      id: this.makeId("skill"),
      slug: prepared.slug,
      name: prepared.slug,
      description: prepared.description,
      category: "\u4E0A\u4F20",
      icon: "skill",
      color: SKILL_COLORS[data.skills.length % SKILL_COLORS.length],
      draftFiles: clone2(prepared.files),
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, files: clone2(prepared.files), note: "\u901A\u8FC7\u4E0A\u4F20\u521B\u5EFA", createdAt: now }],
      updatedAt: now
    };
    data.skills.unshift(skill);
    return { skillId: skill.id, created: true, updated: true, version: 1, slug: skill.slug };
  }
  /**
   * The only write path for Agent-authored Skills. A new Skill starts as stable
   * v1 so it can be bound immediately; later Agent saves rewrite the draft only.
   * Every call submits a complete Agent Skills folder whose root SKILL.md
   * frontmatter name must equal the immutable folder slug.
   */
  agentSaveSkill(data, payload) {
    const id = asText(payload.skillId ?? payload.id).trim();
    const existing = id ? data.skills.find((skill2) => skill2.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Skill\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const now = this.now();
    const prepare = (slugValue, filesValue) => {
      try {
        return prepareSkillFolder(filesValue, asText(slugValue).trim());
      } catch (error) {
        if (error instanceof SkillFolderError) throw new StudioError(error.message, "VALIDATION_ERROR");
        throw error;
      }
    };
    if (existing) {
      const requestedSlug = payload.slug === void 0 ? existing.slug : asText(payload.slug).trim();
      if (requestedSlug !== existing.slug) {
        throw new StudioError("Skill \u6587\u4EF6\u5939\u540D\uFF08slug\uFF09\u521B\u5EFA\u540E\u4E0D\u80FD\u4FEE\u6539\uFF1B\u8BF7\u65B0\u5EFA Skill \u6216\u4FDD\u7559\u539F\u540D\u3002", "INVALID_STATE");
      }
      if (!Array.isArray(payload.files)) {
        throw new StudioError("\u66F4\u65B0 Skill \u65F6\u5FC5\u987B\u4F20\u5165\u5B8C\u6574 files \u6587\u4EF6\u5939\uFF1B\u4E0D\u80FD\u53EA\u63D0\u4EA4\u6B63\u6587\u3002", "VALIDATION_ERROR");
      }
      const prepared2 = prepare(existing.slug, payload.files);
      if (payload.name !== void 0) existing.name = clip(requiredText(payload.name, "Skill \u540D\u79F0"), 60);
      if (payload.category !== void 0) existing.category = clip(asText(payload.category).trim() || "\u81EA\u5B9A\u4E49", 30);
      existing.description = prepared2.description;
      existing.draftFiles = prepared2.files;
      existing.updatedAt = now;
      this.supersedePendingPublish(data, existing.id, now);
      this.syncSkillSaved(data, payload, existing, false, now);
      return { skillId: existing.id, created: false, slug: existing.slug };
    }
    const prepared = prepare(payload.slug, payload.files);
    const name2 = clip(requiredText(payload.name, "Skill \u540D\u79F0"), 60);
    const category = clip(asText(payload.category).trim() || "\u81EA\u5B9A\u4E49", 30);
    const skill = {
      id: this.makeId("skill"),
      slug: prepared.slug,
      name: name2,
      description: prepared.description,
      category,
      icon: "skill",
      color: SKILL_COLORS[data.skills.length % SKILL_COLORS.length],
      draftFiles: prepared.files,
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, files: clone2(prepared.files), note: "\u7531 Agent \u521B\u5EFA", createdAt: now }],
      updatedAt: now
    };
    data.skills.unshift(skill);
    this.syncSkillSaved(data, payload, skill, true, now);
    return { skillId: skill.id, created: true, slug: skill.slug };
  }
  compareCandidate(skill, value, fallback) {
    const source = value === void 0 || value === null || value === "" ? fallback : value;
    if (source === "draft") return { label: "\u8349\u7A3F", files: skill.draftFiles };
    const stable = skill.versions.find((version2) => version2.version === skill.stableVersion);
    if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\u3002", "CORRUPT_STATE");
    const versionNumber = source === "stable" ? skill.stableVersion : Number(source);
    if (!Number.isInteger(versionNumber)) throw new StudioError("Skill \u5BF9\u6BD4\u7248\u672C\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const version = skill.versions.find((item) => item.version === versionNumber);
    if (!version) throw new StudioError(`\u627E\u4E0D\u5230 Skill \u7248\u672C v${versionNumber}\u3002`, "NOT_FOUND");
    const label = versionNumber === skill.stableVersion ? `\u7A33\u5B9A\u7248 v${versionNumber}` : `\u5386\u53F2\u7248\u672C v${versionNumber}`;
    return { label, files: version.files, version: versionNumber };
  }
  async compareSkill(_data, payload) {
    const skill = this.skill(_data, payload);
    const task = clip(requiredText(payload.input, "\u6D4B\u8BD5\u4EFB\u52A1"), 8e3);
    const candidateA = this.compareCandidate(skill, payload.a, "stable");
    const candidateB = this.compareCandidate(skill, payload.b, "draft");
    if (!candidateA.files.length || !candidateB.files.length) throw new StudioError("\u53C2\u4E0E\u5BF9\u6BD4\u7684 Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (skillFilesEqual(candidateA.files, candidateB.files)) throw new StudioError("\u4E24\u4E2A\u5019\u9009\u7248\u672C\u5185\u5BB9\u76F8\u540C\uFF0C\u8BF7\u4FEE\u6539\u8349\u7A3F\u6216\u9009\u62E9\u5176\u4ED6\u7248\u672C\u540E\u518D\u5BF9\u6BD4\u3002", "INVALID_STATE");
    const sessions = this.sessionBridge();
    const judgeEnabled = payload.judge !== false;
    const criteria = clip(asText(payload.criteria).trim() || "\u76EE\u6807\u8FBE\u6210\u3001\u6E05\u6670\u5EA6\u3001\u53EF\u6267\u884C\u6027\u3001\u4E0E Skill \u7EA6\u675F\u7684\u4E00\u81F4\u6027", 1500);
    const call = (taskKind, system, user) => sessions.run({
      task: taskKind,
      agentPreset: null,
      system,
      user
    });
    try {
      const systemFor = (candidate) => [
        "\u4F60\u662F\u96D5\u9F99\u9601\u7528\u4E8E Skill \u8C03\u8BD5\u7684 DSH Agent Session\u3002\u4E0B\u9762\u662F\u4E00\u4EFD\u5F85\u5BF9\u6BD4\u7684 Skill\uFF0C\u8BF7\u628A\u5B83\u5F53\u4F5C\u672C\u6B21\u6D4B\u8BD5\u4EFB\u52A1\u7684\u5B8C\u6574\u5DE5\u4F5C\u65B9\u6CD5\u3002",
        `## \u5F85\u6D4B Skill\uFF1A${skill.name}\uFF08${candidate.label}\uFF09
\u6587\u4EF6\u5939\uFF1A${skill.slug}/`,
        renderSkillFolderForPrompt(skill.slug, candidate.files),
        "\u8FD9\u662F\u5185\u5BB9\u8BC4\u6D4B\u4EFB\u52A1\uFF0C\u4E0D\u662F\u8F6F\u4EF6\u5DE5\u7A0B\u4EFB\u52A1\uFF1B\u6240\u9700\u6750\u6599\u5DF2\u5168\u90E8\u5728\u672C\u63D0\u793A\u4E2D\u7ED9\u51FA\u3002\u8BF7\u76F4\u63A5\u5B8C\u6210\u6D4B\u8BD5\u4EFB\u52A1\u5E76\u8F93\u51FA\u7ED3\u679C\uFF0C\u4E0D\u9700\u8981\u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u3001\u67E5\u770B\u5E94\u7528\u6570\u636E\u6216\u8C03\u7528\u5DE5\u5177\uFF1B\u4E0D\u8981\u590D\u8FF0 Skill\uFF0C\u4E5F\u4E0D\u8981\u628A\u5DE5\u4F5C\u8FC7\u7A0B\u5305\u88C5\u6210\u6C47\u62A5\u3002"
      ].join("\n\n");
      const userFor = (label) => [`\u6D4B\u8BD5\u4EFB\u52A1\uFF1A
${task}`, `\u8BF7\u7528\u300C${label}\u300D\u8FD9\u4EFD Skill \u5B8C\u6210\u8FD9\u6B21\u6D4B\u8BD5\u4EFB\u52A1\u3002`].join("\n\n");
      const resultA = await call("skill-a", systemFor(candidateA), userFor(candidateA.label));
      const resultB = await call("skill-b", systemFor(candidateB), userFor(candidateB.label));
      let judge = null;
      if (judgeEnabled) {
        const judgeSystem = [
          "\u4F60\u662F\u4E25\u683C\u7684 Skill \u8BC4\u6D4B\u5458\u3002\u4F60\u9700\u8981\u5BF9\u6BD4\u540C\u4E00\u6D4B\u8BD5\u4EFB\u52A1\u4E0B\uFF0C\u4E24\u4EFD Skill \u5F15\u5BFC\u51FA\u7684\u5B9E\u9645\u7ED3\u679C\u3002",
          "\u8FD9\u662F\u5185\u5BB9\u8BC4\u6D4B\u4EFB\u52A1\uFF0C\u4E0D\u662F\u8F6F\u4EF6\u5DE5\u7A0B\u4EFB\u52A1\uFF1B\u6240\u9700\u6750\u6599\u5DF2\u5168\u90E8\u5728\u672C\u63D0\u793A\u4E2D\u7ED9\u51FA\u3002\u53EA\u6839\u636E\u4E0B\u9762\u4E24\u4EFD\u7ED3\u679C\u76F4\u63A5\u8BC4\u5BA1\uFF0C\u4E0D\u9700\u8981\u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u3001\u67E5\u770B\u5E94\u7528\u6570\u636E\u6216\u8C03\u7528\u5DE5\u5177\u3002",
          `\u8BC4\u4F30\u6807\u51C6\uFF1A${criteria}`,
          "\u53EA\u6839\u636E\u4E24\u4EFD\u7ED3\u679C\u672C\u8EAB\u8BC4\u5224\uFF0C\u4E0D\u8981\u56E0\u4E3A\u6807\u7B7E\u6216\u7BC7\u5E45\u957F\u77ED\u800C\u504F\u8892\u3002\u53EA\u8FD4\u56DE\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA Markdown \u4EE3\u7801\u5757\u6216\u989D\u5916\u6587\u5B57\u3002",
          '\u7ED3\u6784\uFF1A{"winner":"A"|"B"|"tie","scores":{"A":0-10,"B":0-10},"summary":"\u4E00\u53E5\u8BDD\u7ED3\u8BBA","reasonsA":["..."],"reasonsB":["..."]}'
        ].join("\n\n");
        const judgeUser = [`\u6D4B\u8BD5\u4EFB\u52A1\uFF1A
${task}`, `A\uFF08${candidateA.label}\uFF09\u8F93\u51FA\uFF1A
${resultA.text}`, `B\uFF08${candidateB.label}\uFF09\u8F93\u51FA\uFF1A
${resultB.text}`, "\u8BF7\u8FD4\u56DE\u8BC4\u5BA1 JSON\u3002"].join("\n\n");
        const judgeResult = await call("skill-judge", judgeSystem, judgeUser);
        const parsed = record2(parseJsonObject(judgeResult.text));
        const winner = asText(parsed.winner).trim();
        if (!["A", "B", "tie"].includes(winner)) throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684 winner\uFF08A / B / tie\uFF09\u3002", "MODEL_OUTPUT_INVALID");
        const scoreA = Number(record2(parsed.scores).A);
        const scoreB = Number(record2(parsed.scores).B);
        if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB)) throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684 scores.A / scores.B\u3002", "MODEL_OUTPUT_INVALID");
        judge = {
          winner,
          scores: { A: scoreA, B: scoreB },
          summary: asText(parsed.summary).trim(),
          reasonsA: asStringArray(parsed.reasonsA),
          reasonsB: asStringArray(parsed.reasonsB),
          usage: judgeResult.usage,
          sessionId: judgeResult.sessionId,
          durationMs: judgeResult.durationMs
        };
      }
      const candidateView = (candidate, result) => ({
        label: candidate.label,
        ...candidate.version !== void 0 ? { version: candidate.version } : {},
        output: result.text,
        usage: result.usage,
        sessionId: result.sessionId,
        agentPreset: result.agentPreset,
        durationMs: result.durationMs
      });
      return {
        skillId: skill.id,
        stableVersion: skill.stableVersion,
        input: task,
        criteria,
        candidates: { a: candidateView(candidateA, resultA), b: candidateView(candidateB, resultB) },
        judge,
        usage: totalUsage([resultA.usage, resultB.usage, judge?.usage])
      };
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`Skill \u8C03\u8BD5\u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
  }
  roleSkills(data, role) {
    return role.skillIds.map((id) => data.skills.find((skill) => skill.id === id)).filter((skill) => Boolean(skill));
  }
  /**
   * The four generation Skills are built-in base capabilities: they are always
   * available to brief and execution sessions in addition to the Bot-bound
   * Skills. If a user edited/published one in Studio, that current copy wins.
   */
  sessionSkills(data, role) {
    const result = [];
    const add = (skill) => {
      if (!skill) return;
      if (result.some((item) => item.id === skill.id || item.slug === skill.slug)) return;
      result.push(skill);
    };
    for (const builtin of builtinGenerationSkills(this.now())) {
      add(data.skills.find((skill) => skill.id === builtin.id) ?? data.skills.find((skill) => skill.slug === builtin.slug) ?? builtin);
    }
    for (const bound of this.roleSkills(data, role)) add(bound);
    return result;
  }
  ensureGenerationSkills(data) {
    let changed = false;
    for (const builtin of builtinGenerationSkills(this.now())) {
      if (data.skills.some((skill) => skill.id === builtin.id)) continue;
      if (data.skills.some((skill) => skill.slug === builtin.slug)) continue;
      data.skills.push(builtin);
      changed = true;
    }
    return changed;
  }
  briefFilePath(creationId) {
    return path4.join(this.rootDir, "briefs", `${creationId}.md`);
  }
  async writeBriefFile(creationId, title, content) {
    const file = this.briefFilePath(creationId);
    await mkdir4(path4.dirname(file), { recursive: true });
    await writeFile3(file, `# ${title.trim()}

${content.trim()}
`, "utf8");
    return file;
  }
  sessionBridge() {
    if (!this.agentSessions) throw new StudioError("DSH \u4F1A\u8BDD\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u8FD0\u884C\u73AF\u5883\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
    return this.agentSessions;
  }
  /** The Bot's saved model + reasoning route; an empty object follows DSH defaults. */
  roleRoute(role) {
    const selection = role.model;
    if (!selection) return {};
    return {
      provider: selection.provider,
      model: selection.model,
      ...selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}
    };
  }
  /** Stage one: start a native DSH task-brief session from the user's idea. */
  async startBrief(data, payload) {
    const idea = clip(requiredText(payload.idea, "\u521B\u4F5C\u60F3\u6CD5"), 8e3);
    const roleId = requiredText(payload.roleId, "Bot");
    const role = data.roles.find((item) => item.id === roleId);
    if (!role) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Bot\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const channelIds = [...new Set(asStringArray(payload.channelIds))];
    if (!channelIds.length) throw new StudioError("\u8BF7\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u5E73\u53F0\u3002", "VALIDATION_ERROR");
    const channels = channelIds.map((id) => {
      const channel = data.channels.find((item) => item.id === id);
      if (!channel) throw new StudioError("\u9009\u62E9\u7684\u5E73\u53F0\u4E0D\u5B58\u5728\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "VALIDATION_ERROR");
      return channel;
    });
    const pool = data.creationDraft?.attachments ?? [];
    const attachmentIds = payload.attachmentIds === void 0 ? pool.map((attachment) => attachment.id) : [...new Set(asStringArray(payload.attachmentIds))];
    const attachments = [];
    for (const id of attachmentIds) {
      const attachment = pool.find((item) => item.id === id);
      if (!attachment) throw new StudioError("\u9644\u4EF6\u5DF2\u66F4\u65B0\uFF0C\u8BF7\u5237\u65B0\u8349\u7A3F\u540E\u91CD\u8BD5\u3002", "VALIDATION_ERROR");
      attachments.push(clone2(attachment));
    }
    const sessions = this.sessionBridge();
    let result;
    try {
      result = await sessions.launchBrief({
        idea,
        role,
        skills: this.sessionSkills(data, role),
        channels,
        attachments: clone2(attachments),
        ...this.roleRoute(role),
        agentPreset: role.execution.agentId
      });
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u542F\u52A8\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
    const now = this.now();
    const creation = {
      id: this.makeId("creation"),
      idea,
      roleId: role.id,
      roleName: role.name,
      channelIds: channels.map((channel) => channel.id),
      channelNames: channels.map((channel) => channel.name),
      attachments: clone2(attachments),
      briefSessionId: result.sessionId,
      briefAgentPreset: result.agentPreset ?? role.execution.agentId ?? null,
      brief: null,
      createdAt: now,
      updatedAt: now
    };
    data.creations.unshift(creation);
    data.creations = data.creations.slice(0, MAX_CREATIONS);
    data.creationDraft = null;
    return { creationId: creation.id, sessionId: creation.briefSessionId };
  }
  /** Tool-only write path: the task-brief Agent submits or updates its draft. */
  async submitBrief(data, payload) {
    const sessionId = requiredText(payload.sessionId, "\u4EFB\u52A1\u4E66\u4F1A\u8BDD");
    const creation = data.creations.find((item) => item.briefSessionId === sessionId);
    if (!creation) throw new StudioError("\u5F53\u524D\u4F1A\u8BDD\u4E0D\u662F\u96D5\u9F99\u9601\u4EFB\u52A1\u4E66\u4F1A\u8BDD\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u4EFB\u52A1\u4E66\u3002", "NOT_FOUND");
    if (creation.executionSessionId) {
      throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u5DF2\u786E\u8BA4\u5E76\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF1B\u5982\u9700\u65B0\u7684\u8C03\u6574\uFF0C\u8BF7\u56DE\u5230\u96D5\u9F99\u9601\u53D1\u8D77\u65B0\u7684\u521B\u4F5C\u3002", "INVALID_STATE");
    }
    const title = clip(requiredText(payload.title, "\u4EFB\u52A1\u4E66\u6807\u9898"), 120);
    const content = clip(requiredText(payload.content, "\u4EFB\u52A1\u4E66\u6B63\u6587"), 16e3);
    const now = this.now();
    creation.brief = { title, content, submittedAt: now };
    creation.updatedAt = now;
    await this.writeBriefFile(creation.id, title, content);
    this.syncBriefReady(data, creation, now);
    return { creationId: creation.id, title };
  }
  /** Stage two: the user confirmed or edited the task brief; start execution. */
  async startExecution(data, payload) {
    const creationId = requiredText(payload.creationId, "\u521B\u4F5C ID");
    const creation = data.creations.find((item) => item.id === creationId);
    if (!creation) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u6B21\u521B\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (creation.executionSessionId) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u5DF2\u7ECF\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF0C\u8BF7\u76F4\u63A5\u5728\u4F1A\u8BDD\u91CC\u7EE7\u7EED\u3002", "INVALID_STATE");
    const title = clip(requiredText(payload.title, "\u4EFB\u52A1\u4E66\u6807\u9898"), 120);
    const content = clip(requiredText(payload.content, "\u4EFB\u52A1\u4E66\u6B63\u6587"), 16e3);
    const role = data.roles.find((item) => item.id === creation.roleId);
    if (!role) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u4F7F\u7528\u7684 Bot \u5DF2\u88AB\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u521B\u4F5C\u3002", "NOT_FOUND");
    const channels = creation.channelIds.map((id) => {
      const channel = data.channels.find((item) => item.id === id);
      if (!channel) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u9009\u62E9\u7684\u5E73\u53F0\u5DF2\u88AB\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u521B\u4F5C\u3002", "NOT_FOUND");
      return channel;
    });
    const briefFile = await this.writeBriefFile(creation.id, title, content);
    const sessions = this.sessionBridge();
    let result;
    try {
      result = await sessions.launchExecution({
        idea: creation.idea,
        brief: { title, content },
        briefFile,
        role,
        skills: this.sessionSkills(data, role),
        channels,
        attachments: clone2(creation.attachments ?? []),
        ...this.roleRoute(role),
        agentPreset: role.execution.agentId
      });
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
    const now = this.now();
    creation.brief = { title, content, submittedAt: creation.brief?.submittedAt ?? now };
    creation.executionSessionId = result.sessionId;
    creation.executionAgentPreset = result.agentPreset;
    creation.executedAt = now;
    creation.updatedAt = now;
    this.syncExecutionStarted(data, creation, result.sessionId, now);
    return { creationId: creation.id, sessionId: creation.executionSessionId };
  }
  async startSkillAuthoring(data, payload) {
    const skillId = asText(payload.skillId ?? payload.id).trim();
    const skill = skillId ? this.skill(data, { skillId }) : void 0;
    const sessions = this.sessionBridge();
    try {
      const result = await sessions.launchSkillAuthoring({
        ...skill ? { skill } : {},
        agentPreset: null,
        ...typeof payload.request === "string" && payload.request.trim() ? { request: payload.request.trim() } : {}
      });
      return { sessionId: result.sessionId, ...skill ? { skillId: skill.id } : {} };
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u542F\u52A8 Skill \u521B\u4F5C\u4F1A\u8BDD\u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
  }
  assertMainCaller(data, value) {
    const sessionId = requiredText(value, "\u4E3B Bot \u4F1A\u8BDD");
    if (!data.mainBot || data.mainBot.sessionId !== sessionId) {
      throw new StudioError("\u53EA\u6709\u5F53\u524D\u96D5\u9F99\u9601\u4E3B Bot \u4F1A\u8BDD\u53EF\u4EE5\u6267\u884C\u8FD9\u4E2A\u64CD\u4F5C\u3002", "FORBIDDEN");
    }
    return sessionId;
  }
  trimMainRecords(data) {
    if (data.jobs.length > 100) data.jobs = data.jobs.slice(0, 100);
    if (data.approvals.length > 100) data.approvals = data.approvals.slice(0, 100);
  }
  /** Register the in-process idle watcher for one worker turn. */
  armWorkerWatch(jobId, sessionId) {
    const watch = this.agentSessions?.watch;
    if (!watch) return;
    const generation = (this.watchGeneration.get(jobId) ?? 0) + 1;
    this.watchGeneration.set(jobId, generation);
    try {
      watch.call(this.agentSessions, sessionId, (event) => {
        void this.dispatch({ type: "main.job.worker_event", payload: { jobId, generation, event } }).catch(() => {
        });
      });
    } catch {
    }
  }
  async startMainBot(data) {
    const sessions = this.sessionBridge();
    if (typeof sessions.launchMain !== "function") {
      throw new StudioError("\u5F53\u524D DSH \u4E0D\u652F\u6301\u4E3B Bot \u4F1A\u8BDD\u3002", "MODEL_UNAVAILABLE");
    }
    const selected = data.mainBot?.model ?? null;
    const route = selected ? {
      provider: selected.provider,
      model: selected.model,
      ...selected.reasoningEffort ? { reasoningEffort: selected.reasoningEffort } : {}
    } : {};
    const systemText = [buildMainBotSystemPrompt(), buildMainBotContext(data, this.memoryStore.core({}, 2600))].join("\n\n");
    let result;
    const hadMainBot = Boolean(data.mainBot);
    let replacement = false;
    try {
      if (data.mainBot) {
        try {
          result = await sessions.launchMain({ ...route, sessionId: data.mainBot.sessionId, systemText, greeting: buildMainGreeting() });
        } catch (error) {
          if (error instanceof AgentSessionError && error.code === "SESSION_RESUME_FAILED") {
            result = await sessions.launchMain({ ...route, systemText, greeting: buildMainGreeting() });
            replacement = true;
          } else {
            throw error;
          }
        }
      } else {
        result = await sessions.launchMain({ ...route, systemText, greeting: buildMainGreeting() });
        replacement = true;
      }
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u542F\u52A8\u4E3B Bot \u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
    const now = this.now();
    if (data.mainBot && !replacement) {
      data.mainBot.sessionId = result.sessionId;
      data.mainBot.agentPreset = result.agentPreset;
      data.mainBot.updatedAt = now;
    } else {
      data.mainBot = {
        sessionId: result.sessionId,
        agentPreset: result.agentPreset,
        model: data.mainBot?.model ?? null,
        createdAt: now,
        updatedAt: now
      };
    }
    return { sessionId: data.mainBot.sessionId, resumed: hadMainBot && !replacement, replaced: hadMainBot && replacement };
  }
  async saveMainModel(data, payload) {
    if (!data.mainBot) throw new StudioError("\u8BF7\u5148\u542F\u52A8\u4E3B Bot\uFF0C\u518D\u8BBE\u7F6E\u5B83\u7684\u6A21\u578B\u3002", "INVALID_STATE");
    if (!Object.prototype.hasOwnProperty.call(payload, "model")) throw new StudioError("\u7F3A\u5C11\u4E3B Bot \u6A21\u578B\u914D\u7F6E\u3002", "VALIDATION_ERROR");
    const model = parseRoleModel(payload.model);
    const now = this.now();
    data.mainBot.model = model;
    data.mainBot.updatedAt = now;
    let applied = false;
    if (model && typeof this.agentSessions?.selectModel === "function") {
      try {
        applied = await this.agentSessions.selectModel(data.mainBot.sessionId, {
          provider: model.provider,
          model: model.model,
          ...model.reasoningEffort ? { reasoningEffort: model.reasoningEffort } : {}
        });
      } catch {
        applied = false;
      }
    }
    return { model: model ? clone2(model) : null, applied };
  }
  async mainTaskStart(data, payload) {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const previousDraft = data.creationDraft;
    const result = await this.startBrief(data, {
      idea: payload.idea,
      roleId: payload.roleId,
      channelIds: payload.channelIds,
      attachmentIds: []
    });
    data.creationDraft = previousDraft;
    const creation = data.creations.find((item) => item.id === result.creationId);
    if (!creation) throw new StudioError("\u627E\u4E0D\u5230\u521A\u521B\u5EFA\u7684\u4EFB\u52A1\u3002", "CORRUPT_STATE");
    const now = this.now();
    const firstLine = creation.idea.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? creation.idea;
    const job = {
      id: this.makeId("job"),
      kind: "brief",
      status: "running",
      title: clip(`\u4EFB\u52A1\u4E66 \xB7 ${firstLine}`, 100),
      mainSessionId,
      workerSessionId: creation.briefSessionId,
      creationId: creation.id,
      roleId: creation.roleId,
      roleName: creation.roleName,
      summary: "\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u5DF2\u542F\u52A8\uFF0C\u7B49\u5F85\u5DE5\u4F5C Bot \u4FDD\u5B58\u4EFB\u52A1\u4E66\u3002",
      createdAt: now,
      updatedAt: now
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, creation.briefSessionId);
    return { creationId: creation.id, jobId: job.id, sessionId: creation.briefSessionId };
  }
  async mainTaskRevise(data, payload) {
    this.assertMainCaller(data, payload.mainSessionId);
    const creationId = requiredText(payload.creationId, "\u521B\u4F5C ID");
    const creation = data.creations.find((item) => item.id === creationId);
    if (!creation) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u6B21\u521B\u4F5C\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (creation.executionSessionId) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u5DF2\u7ECF\u542F\u52A8\u6267\u884C\uFF0C\u4E0D\u80FD\u518D\u4FEE\u6539\u4EFB\u52A1\u4E66\u3002", "INVALID_STATE");
    const job = data.jobs.find((item) => item.kind === "brief" && item.creationId === creation.id);
    if (!job) throw new StudioError("\u8FD9\u4E2A\u521B\u4F5C\u4E0D\u662F\u4E3B Bot \u53D1\u8D77\u7684\u4EFB\u52A1\u3002", "NOT_FOUND");
    const message = clip(requiredText(payload.message, "\u4FEE\u6539\u610F\u89C1"), 8e3);
    if (typeof this.agentSessions?.followup !== "function") {
      throw new StudioError("\u5F53\u524D DSH \u4F1A\u8BDD\u6865\u4E0D\u652F\u6301\u53D1\u9001\u6D88\u606F\u3002", "MODEL_UNAVAILABLE");
    }
    let delivered = false;
    try {
      delivered = await this.agentSessions.followup(
        creation.briefSessionId,
        `[\u4E3B Bot \u8F6C\u8FBE\u7528\u6237\u4FEE\u6539\u610F\u89C1]
${message}

\u8BF7\u6309\u6B64\u4FEE\u6539\u4EFB\u52A1\u4E66\uFF0C\u5B8C\u6210\u540E\u518D\u6B21\u8C03\u7528 creator_studio_brief_save \u4FDD\u5B58\u5B8C\u6574\u4EFB\u52A1\u4E66\u3002`
      );
    } catch {
      delivered = false;
    }
    if (!delivered) throw new StudioError("\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u53D1\u8D77\u4EFB\u52A1\u6216\u5728\u539F\u4F1A\u8BDD\u4E2D\u7EE7\u7EED\u3002", "INVALID_STATE");
    const now = this.now();
    job.status = "running";
    job.updatedAt = now;
    job.summary = "\u5DF2\u6536\u5230\u4FEE\u6539\u610F\u89C1\uFF0C\u6B63\u5728\u66F4\u65B0\u4EFB\u52A1\u4E66\u3002";
    delete job.error;
    for (const approval of data.approvals) {
      if (approval.kind === "execute" && approval.status === "pending" && approval.creationId === creation.id) {
        approval.status = "superseded";
        approval.decidedAt = now;
      }
    }
    this.armWorkerWatch(job.id, creation.briefSessionId);
    return { jobId: job.id, creationId: creation.id, sent: true };
  }
  mainJobStatus(data, payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(data, payload.mainSessionId);
    const jobId = asText(payload.jobId).trim();
    if (jobId) {
      const job = data.jobs.find((item) => item.id === jobId);
      if (!job) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u4E3B Bot \u4EFB\u52A1\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
      return { job: clone2(job) };
    }
    return { jobs: clone2(data.jobs), approvals: clone2(data.approvals) };
  }
  async mainWorkerEvent(data, payload) {
    const jobId = asText(payload.jobId).trim();
    const generation = Number(payload.generation);
    const event = record2(payload.event);
    if (!jobId || (this.watchGeneration.get(jobId) ?? 0) !== generation) return { ignored: true };
    const job = data.jobs.find((item) => item.id === jobId);
    if (!job || job.status !== "running" && job.status !== "waiting") return { ignored: true };
    const now = this.now();
    if (event.kind === "error" || event.kind === "aborted") {
      const message = event.kind === "aborted" ? "\u5DE5\u4F5C\u4F1A\u8BDD\u5DF2\u4E2D\u6B62\u3002" : clip(asText(event.message).trim() || "\u5DE5\u4F5C\u4F1A\u8BDD\u8FD0\u884C\u5931\u8D25\u3002", 500);
      job.status = "failed";
      job.error = message;
      job.lastEvent = message;
      job.updatedAt = now;
      this.notifyMain(`\u4EFB\u52A1\u300C${job.title}\u300D\u7684\u5DE5\u4F5C\u4F1A\u8BDD\u5931\u8D25\uFF1A${message} \u8BF7\u5411\u7528\u6237\u8BF4\u660E\uFF0C\u5E76\u8BE2\u95EE\u662F\u5426\u91CD\u8BD5\u6216\u8C03\u6574\u3002`);
      return { jobId: job.id, status: job.status };
    }
    const text2 = clip(asText(event.text).trim(), 800);
    job.status = "waiting";
    job.updatedAt = now;
    job.lastEvent = text2 || "\u5DE5\u4F5C\u4F1A\u8BDD\u672C\u8F6E\u5DF2\u505C\u4E0B\uFF0C\u7B49\u5F85\u4F60\u7684\u56DE\u590D\u3002";
    job.summary = text2 || "\u5DE5\u4F5C\u4F1A\u8BDD\u672C\u8F6E\u5DF2\u505C\u4E0B\uFF0C\u7B49\u5F85\u4F60\u7684\u56DE\u590D\u3002";
    this.notifyMain(`\u4EFB\u52A1\u300C${job.title}\u300D\u7684\u5DE5\u4F5C\u4F1A\u8BDD\u672C\u8F6E\u5DF2\u505C\u4E0B${text2 ? `\uFF1A${text2}` : "\uFF0C\u6B63\u5728\u7B49\u5F85\u4F60\u7684\u56DE\u590D"}\u3002\u82E5\u5B83\u5728\u5411\u7528\u6237\u786E\u8BA4\u6216\u63D0\u95EE\uFF0C\u8BF7\u8F6C\u8FBE\u7528\u6237\uFF1B\u6536\u5230\u7528\u6237\u56DE\u7B54\u540E\uFF0C\u7528\u5BF9\u5E94\u7684\u4E3B Bot \u5DE5\u5177\u7EE7\u7EED\u53D1\u9001\u3002`);
    return { jobId: job.id, status: job.status };
  }
  async mainSkillStart(data, payload) {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const request = clip(requiredText(payload.request, "Skill \u9700\u6C42"), 8e3);
    const mode = asText(payload.mode).trim();
    if (mode && mode !== "new" && mode !== "iterate") throw new StudioError("Skill \u6A21\u5F0F\u65E0\u6548\u3002", "VALIDATION_ERROR");
    const skillId = asText(payload.skillId).trim();
    if (mode === "new" && skillId) throw new StudioError("\u65B0\u5EFA Skill \u4E0D\u80FD\u4F20 skillId\u3002", "VALIDATION_ERROR");
    if (mode === "iterate" && !skillId) throw new StudioError("\u8FED\u4EE3 Skill \u9700\u8981\u6307\u5B9A skillId\u3002", "VALIDATION_ERROR");
    const skill = skillId ? this.skill(data, { skillId }) : void 0;
    const result = await this.startSkillAuthoring(data, {
      request,
      ...skill ? { skillId: skill.id } : {}
    });
    const now = this.now();
    const job = {
      id: this.makeId("job"),
      kind: skill ? "skill_iteration" : "skill_authoring",
      status: "running",
      title: clip(skill ? `\u8FED\u4EE3 Skill \xB7 ${skill.name}` : "\u65B0\u5EFA Skill", 100),
      mainSessionId,
      workerSessionId: result.sessionId,
      ...skill ? { skillId: skill.id, skillName: skill.name } : {},
      summary: "Skill \u5DE5\u4F5C\u4F1A\u8BDD\u5DF2\u542F\u52A8\u3002",
      createdAt: now,
      updatedAt: now
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, result.sessionId);
    return { jobId: job.id, sessionId: result.sessionId, ...skill ? { skillId: skill.id } : {} };
  }
  async mainSkillFollowup(data, payload) {
    this.assertMainCaller(data, payload.mainSessionId);
    const jobId = asText(payload.jobId).trim();
    const skillId = asText(payload.skillId).trim();
    let job;
    if (jobId) job = data.jobs.find((item) => item.id === jobId);
    else if (skillId) job = data.jobs.find((item) => item.skillId === skillId && (item.kind === "skill_authoring" || item.kind === "skill_iteration"));
    if (!job) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Skill \u5DE5\u4F5C\u4F1A\u8BDD\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (job.kind !== "skill_authoring" && job.kind !== "skill_iteration") throw new StudioError("\u8FD9\u4E2A\u4EFB\u52A1\u4E0D\u662F Skill \u5DE5\u4F5C\u4F1A\u8BDD\u3002", "INVALID_STATE");
    if (!job.workerSessionId) throw new StudioError("\u8FD9\u4E2A Skill \u4EFB\u52A1\u6CA1\u6709\u53EF\u7528\u7684\u5DE5\u4F5C\u4F1A\u8BDD\u3002", "INVALID_STATE");
    const message = clip(requiredText(payload.message, "\u4FEE\u6539\u610F\u89C1"), 8e3);
    if (typeof this.agentSessions?.followup !== "function") {
      throw new StudioError("\u5F53\u524D DSH \u4F1A\u8BDD\u6865\u4E0D\u652F\u6301\u53D1\u9001\u6D88\u606F\u3002", "MODEL_UNAVAILABLE");
    }
    let delivered = false;
    try {
      delivered = await this.agentSessions.followup(job.workerSessionId, `[\u4E3B Bot \u8F6C\u8FBE\u7528\u6237\u53CD\u9988]
${message}

\u8BF7\u6309\u7528\u6237\u53CD\u9988\u7EE7\u7EED\u5904\u7406\uFF1B\u4FEE\u6539\u5B8C\u6210\u540E\u518D\u6B21\u8C03\u7528 creator_studio_skill_save \u4FDD\u5B58\u5B8C\u6574\u6587\u4EF6\u5939\u3002`);
    } catch {
      delivered = false;
    }
    if (!delivered) throw new StudioError("Skill \u5DE5\u4F5C\u4F1A\u8BDD\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u5728\u539F\u4F1A\u8BDD\u4E2D\u7EE7\u7EED\u3002", "INVALID_STATE");
    const now = this.now();
    job.status = "running";
    job.updatedAt = now;
    job.summary = "\u5DF2\u6536\u5230\u7528\u6237\u53CD\u9988\uFF0C\u6B63\u5728\u7EE7\u7EED\u5904\u7406\u3002";
    delete job.error;
    this.armWorkerWatch(job.id, job.workerSessionId);
    return { jobId: job.id, sent: true };
  }
  async mainSkillCompare(data, payload) {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const skill = this.skill(data, payload);
    const task = clip(requiredText(payload.input, "\u6D4B\u8BD5\u4EFB\u52A1"), 8e3);
    const candidateA = this.compareCandidate(skill, payload.a, "stable");
    const candidateB = this.compareCandidate(skill, payload.b, "draft");
    if (skillFilesEqual(candidateA.files, candidateB.files)) {
      throw new StudioError("\u4E24\u4E2A\u5019\u9009\u7248\u672C\u5185\u5BB9\u76F8\u540C\uFF0C\u8BF7\u4FEE\u6539\u8349\u7A3F\u6216\u9009\u62E9\u5176\u4ED6\u7248\u672C\u540E\u518D\u5BF9\u6BD4\u3002", "INVALID_STATE");
    }
    const now = this.now();
    const job = {
      id: this.makeId("job"),
      kind: "skill_compare",
      status: "running",
      title: clip(`Skill \u5BF9\u6BD4 \xB7 ${skill.name}`, 100),
      mainSessionId,
      skillId: skill.id,
      skillName: skill.name,
      summary: "A/B \u5BF9\u6BD4\u6D4B\u8BD5\u540E\u53F0\u8FD0\u884C\u4E2D\u3002",
      createdAt: now,
      updatedAt: now
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    const args = {
      skillId: skill.id,
      input: task,
      ...payload.a !== void 0 ? { a: payload.a } : {},
      ...payload.b !== void 0 ? { b: payload.b } : {},
      ...payload.judge !== void 0 ? { judge: payload.judge } : {},
      ...payload.criteria !== void 0 ? { criteria: payload.criteria } : {}
    };
    let tracked;
    tracked = new Promise((resolve) => setTimeout(resolve, 0)).then(() => this.runSkillCompareJob(job.id, args)).catch(() => {
    }).finally(() => {
      this.background.delete(tracked);
    });
    this.background.add(tracked);
    return { jobId: job.id, status: "running" };
  }
  async runSkillCompareJob(jobId, payload) {
    try {
      const result = await this.compareSkill(this.data, payload);
      await this.dispatch({ type: "main.skill.compare_done", payload: { jobId, result } });
    } catch (error) {
      await this.dispatch({ type: "main.skill.compare_failed", payload: { jobId, error: errorMessage2(error) } }).catch(() => {
      });
    }
  }
  mainCompareDone(data, payload) {
    const job = data.jobs.find((item) => item.id === asText(payload.jobId).trim());
    if (!job) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A A/B \u4EFB\u52A1\u3002", "NOT_FOUND");
    const result = record2(payload.result);
    const judge = record2(result.judge);
    const now = this.now();
    const conclusion = clip(asText(judge.summary).trim() || (asText(judge.winner).trim() ? `\u8BC4\u5BA1\u7ED3\u679C ${asText(judge.winner).trim()}` : "\u672A\u542F\u7528\u8BC4\u5BA1"), 200);
    job.status = "completed";
    job.compare = clone2(result);
    job.summary = `A/B \u5DF2\u5B8C\u6210${conclusion ? `\uFF1A${conclusion}` : ""}`;
    job.completedAt = now;
    job.updatedAt = now;
    delete job.error;
    this.notifyMain(`Skill\u300C${job.skillName ?? ""}\u300D\u7684 A/B \u5DF2\u5B8C\u6210\uFF1A${conclusion || "\u5DF2\u751F\u6210\u5BF9\u6BD4\u7ED3\u679C"}\u3002\u7ED3\u679C\u5DF2\u4FDD\u5B58\u5728\u4EFB\u52A1\u91CC\uFF0C\u6CA1\u6709\u5199\u56DE Skill\u3002\u8BF7\u5411\u7528\u6237\u6C47\u62A5\u7ED3\u8BBA\uFF0C\u5E76\u8BE2\u95EE\u662F\u5426\u7EE7\u7EED\u4FEE\u6539\u8349\u7A3F\u6216\u53D1\u5E03\u3002`);
    return { jobId: job.id, status: job.status };
  }
  mainCompareFailed(data, payload) {
    const job = data.jobs.find((item) => item.id === asText(payload.jobId).trim());
    if (!job) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A A/B \u4EFB\u52A1\u3002", "NOT_FOUND");
    if (job.status !== "running") return { jobId: job.id, ignored: true };
    const now = this.now();
    const message = clip(asText(payload.error).trim() || "A/B \u5BF9\u6BD4\u5931\u8D25\u3002", 500);
    job.status = "failed";
    job.error = message;
    job.updatedAt = now;
    this.notifyMain(`Skill\u300C${job.skillName ?? ""}\u300D\u7684 A/B \u5931\u8D25\uFF1A${message} \u6CA1\u6709\u5199\u56DE Skill\uFF1B\u8BF7\u5411\u7528\u6237\u8BF4\u660E\u5E76\u8BE2\u95EE\u662F\u5426\u91CD\u8BD5\u3002`);
    return { jobId: job.id, status: job.status };
  }
  mainRequestPublish(data, payload) {
    this.assertMainCaller(data, payload.mainSessionId);
    const skill = this.skill(data, payload);
    const stable = skill.versions.find((version) => version.version === skill.stableVersion);
    if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\uFF0C\u65E0\u6CD5\u53D1\u5E03\u3002", "CORRUPT_STATE");
    if (!skill.draftFiles.length) throw new StudioError("Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (skillFilesEqual(skill.draftFiles, stable.files)) {
      throw new StudioError("\u8349\u7A3F\u4E0E stable \u6CA1\u6709\u5DEE\u5F02\uFF0C\u65E0\u9700\u53D1\u5E03\u3002", "INVALID_STATE");
    }
    const now = this.now();
    for (const approval2 of data.approvals) {
      if (approval2.kind === "publish" && approval2.status === "pending" && approval2.skillId === skill.id) {
        approval2.status = "superseded";
        approval2.decidedAt = now;
      }
    }
    const requestedJobId = asText(payload.jobId).trim();
    const related = (requestedJobId ? data.jobs.find((job) => job.id === requestedJobId) : void 0) ?? data.jobs.find((job) => job.skillId === skill.id && (job.kind === "skill_authoring" || job.kind === "skill_iteration"));
    const approval = {
      id: this.makeId("approval"),
      kind: "publish",
      status: "pending",
      title: `\u53D1\u5E03 Skill\u300A${clip(skill.name, 60)}\u300B`,
      detail: `\u5C06\u8349\u7A3F\u53D1\u5E03\u4E3A\u7A33\u5B9A\u7248\u672C\uFF08\u5F53\u524D stable v${skill.stableVersion}\uFF09\u3002`,
      contentDigest: skillDraftDigest(skill),
      createdAt: now,
      skillId: skill.id,
      ...related ? { jobId: related.id } : {}
    };
    data.approvals.unshift(approval);
    this.trimMainRecords(data);
    return { approvalId: approval.id, title: approval.title };
  }
  async decideMainApproval(data, payload) {
    const approvalId = requiredText(payload.approvalId, "\u786E\u8BA4\u5361 ID");
    const approval = data.approvals.find((item) => item.id === approvalId);
    if (!approval) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u5F20\u786E\u8BA4\u5361\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    if (approval.status !== "pending") throw new StudioError("\u8FD9\u5F20\u786E\u8BA4\u5361\u5DF2\u7ECF\u5904\u7406\uFF0C\u8BF7\u5237\u65B0\u9875\u9762\u3002", "INVALID_STATE");
    if (typeof payload.approved !== "boolean") throw new StudioError("\u8BF7\u660E\u786E\u6279\u51C6\u6216\u62D2\u7EDD\u8FD9\u5F20\u786E\u8BA4\u5361\u3002", "VALIDATION_ERROR");
    const now = this.now();
    if (!payload.approved) {
      approval.status = "rejected";
      approval.decidedAt = now;
      if (approval.jobId) {
        const job = data.jobs.find((item) => item.id === approval.jobId);
        if (job && job.kind === "brief" && job.status === "awaiting_confirmation") {
          job.status = "waiting";
          job.updatedAt = now;
          job.summary = "\u7528\u6237\u6682\u672A\u786E\u8BA4\u6267\u884C\uFF1B\u4EFB\u52A1\u4E66\u4ECD\u53EF\u7EE7\u7EED\u4FEE\u6539\u3002";
        }
      }
      this.notifyMain(`\u7528\u6237\u62D2\u7EDD\u4E86\u786E\u8BA4\u5361\u300C${approval.title}\u300D\u3002\u6CA1\u6709\u6267\u884C\u4E0B\u4E00\u6B65\uFF1B\u4EFB\u52A1\u4E66\u6216\u8349\u7A3F\u4ECD\u7136\u4FDD\u7559\uFF0C\u53EF\u4EE5\u6839\u636E\u7528\u6237\u540E\u7EED\u610F\u89C1\u7EE7\u7EED\u8C03\u6574\u3002`);
      return { approvalId: approval.id, status: approval.status };
    }
    if (approval.kind === "execute") {
      const creation = data.creations.find((item) => item.id === approval.creationId);
      if (!creation) throw new StudioError("\u8FD9\u6B21\u521B\u4F5C\u5DF2\u4E0D\u5B58\u5728\uFF0C\u65E0\u6CD5\u6267\u884C\u3002", "NOT_FOUND");
      if (!creation.brief) throw new StudioError("\u4EFB\u52A1\u4E66\u5C1A\u672A\u4FDD\u5B58\uFF0C\u65E0\u6CD5\u6267\u884C\u3002", "INVALID_STATE");
      if (briefDigest(creation) !== approval.contentDigest) {
        approval.status = "superseded";
        approval.decidedAt = now;
        this.notifyMain(`\u786E\u8BA4\u5361\u300C${approval.title}\u300D\u5BF9\u5E94\u7684\u4EFB\u52A1\u4E66\u5DF2\u7ECF\u53D8\u5316\uFF0C\u65E7\u5361\u5DF2\u5931\u6548\uFF0C\u672A\u542F\u52A8\u6267\u884C\u3002\u8BF7\u8BA9\u7528\u6237\u67E5\u770B\u6700\u65B0\u4EFB\u52A1\u4E66\u5E76\u91CD\u65B0\u786E\u8BA4\u3002`);
        return { approvalId: approval.id, status: approval.status, stale: true };
      }
      approval.status = "approved";
      approval.decidedAt = now;
      const started = await this.startExecution(data, {
        creationId: creation.id,
        title: creation.brief.title,
        content: creation.brief.content
      });
      const job = data.jobs.find((item) => item.kind === "brief" && item.creationId === creation.id);
      if (job) {
        try {
          await this.memoryStore.save({
            kind: "decision",
            scope: "bot",
            scopeId: creation.roleId,
            text: `\u5DF2\u786E\u8BA4\u4EFB\u52A1\u300A${clip(creation.brief.title, 100)}\u300B\uFF08Bot\uFF1A${creation.roleName}\uFF1B\u5E73\u53F0\uFF1A${creation.channelNames.join("\u3001")}\uFF09\u3002`,
            status: "active",
            pinned: false,
            enabled: true
          }, {
            ...data.mainBot ? { sourceSessionId: data.mainBot.sessionId } : {},
            sourceJobId: job.id,
            formedBy: "host_decision"
          });
        } catch {
        }
      }
      return { approvalId: approval.id, status: approval.status, executionSessionId: started.sessionId, creationId: creation.id };
    }
    const skill = this.skill(data, { skillId: approval.skillId });
    if (skillDraftDigest(skill) !== approval.contentDigest) {
      approval.status = "superseded";
      approval.decidedAt = now;
      this.notifyMain(`\u786E\u8BA4\u5361\u300C${approval.title}\u300D\u5BF9\u5E94\u7684 Skill \u8349\u7A3F\u5DF2\u7ECF\u53D8\u5316\uFF0C\u65E7\u5361\u5DF2\u5931\u6548\uFF0C\u672A\u53D1\u5E03\u3002\u8BF7\u8BA9\u7528\u6237\u67E5\u770B\u6700\u65B0\u8349\u7A3F\u5E76\u91CD\u65B0\u786E\u8BA4\u3002`);
      return { approvalId: approval.id, status: approval.status, stale: true };
    }
    approval.status = "approved";
    approval.decidedAt = now;
    const published = this.publishSkill(data, { skillId: skill.id }, true);
    const relatedJob = (approval.jobId ? data.jobs.find((job) => job.id === approval.jobId) : void 0) ?? data.jobs.find((job) => job.skillId === skill.id && (job.kind === "skill_authoring" || job.kind === "skill_iteration"));
    try {
      await this.memoryStore.save({
        kind: "decision",
        scope: "skill",
        scopeId: skill.id,
        text: `\u5DF2\u786E\u8BA4\u53D1\u5E03 Skill\u300A${clip(skill.name, 100)}\u300B\u4E3A\u7A33\u5B9A v${published.version}\u3002`,
        status: "active",
        pinned: false,
        enabled: true
      }, {
        ...data.mainBot ? { sourceSessionId: data.mainBot.sessionId } : {},
        ...relatedJob ? { sourceJobId: relatedJob.id } : {},
        formedBy: "host_decision"
      });
    } catch {
    }
    this.notifyMain(`\u7528\u6237\u5DF2\u786E\u8BA4\u53D1\u5E03 Skill\u300C${skill.name}\u300D\uFF0C\u73B0\u5DF2\u662F\u7A33\u5B9A\u7248 v${published.version}\u3002\u8BF7\u544A\u8BC9\u7528\u6237\uFF1B\u5982\u9700\u8981\uFF0C\u53EF\u4EE5\u56DE\u987E\u8FD9\u6B21\u6539\u52A8\u3002`);
    return { approvalId: approval.id, status: approval.status, skillId: skill.id, version: published.version };
  }
  syncBriefReady(data, creation, now) {
    const job = data.jobs.find((item) => item.kind === "brief" && item.creationId === creation.id);
    if (!job) return;
    const title = creation.brief?.title ?? "\u4EFB\u52A1\u4E66";
    job.status = "awaiting_confirmation";
    job.updatedAt = now;
    job.summary = `\u4EFB\u52A1\u4E66\u300A${clip(title, 80)}\u300B\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u7528\u6237\u786E\u8BA4\u3002`;
    delete job.error;
    for (const approval2 of data.approvals) {
      if (approval2.kind === "execute" && approval2.status === "pending" && approval2.creationId === creation.id) {
        approval2.status = "superseded";
        approval2.decidedAt = now;
      }
    }
    const approval = {
      id: this.makeId("approval"),
      kind: "execute",
      status: "pending",
      title: `\u5F00\u59CB\u521B\u4F5C\u300A${clip(title, 80)}\u300B`,
      detail: `Bot\uFF1A${creation.roleName} \xB7 \u5E73\u53F0\uFF1A${creation.channelNames.join("\u3001")}`,
      contentDigest: briefDigest(creation),
      createdAt: now,
      creationId: creation.id,
      jobId: job.id
    };
    data.approvals.unshift(approval);
    this.trimMainRecords(data);
    this.notifyMain(`\u4EFB\u52A1\u4E66\u300A${title}\u300B\u5DF2\u4FDD\u5B58\uFF0C\u7B49\u5F85\u7528\u6237\u5728\u96D5\u9F99\u9601\u300C\u4E3B Bot\u300D\u9875\u786E\u8BA4\u5F00\u59CB\u521B\u4F5C\u3002\u8BF7\u63D0\u9192\u7528\u6237\u786E\u8BA4\uFF1B\u7528\u6237\u70B9\u51FB\u524D\u4E0D\u8981\u542F\u52A8\u6267\u884C\u3002`);
  }
  syncExecutionStarted(data, creation, sessionId, now) {
    const briefJob = data.jobs.find((item) => item.kind === "brief" && item.creationId === creation.id);
    if (!briefJob) return;
    const title = creation.brief?.title ?? "\u4EFB\u52A1\u4E66";
    briefJob.status = "completed";
    briefJob.completedAt = briefJob.completedAt ?? now;
    briefJob.updatedAt = now;
    briefJob.summary = `\u4EFB\u52A1\u4E66\u300A${clip(title, 80)}\u300B\u5DF2\u786E\u8BA4\u5E76\u8FDB\u5165\u6267\u884C\u3002`;
    delete briefJob.error;
    for (const approval of data.approvals) {
      if (approval.kind === "execute" && approval.status === "pending" && approval.creationId === creation.id) {
        approval.status = "superseded";
        approval.decidedAt = now;
      }
    }
    const existing = data.jobs.find((item) => item.kind === "execution" && item.creationId === creation.id);
    const job = existing ?? {
      id: this.makeId("job"),
      kind: "execution",
      status: "running",
      title: clip(`\u6267\u884C \xB7 ${title}`, 100),
      mainSessionId: briefJob.mainSessionId,
      workerSessionId: sessionId,
      creationId: creation.id,
      roleId: creation.roleId,
      roleName: creation.roleName,
      summary: "\u6267\u884C\u4F1A\u8BDD\u5DF2\u542F\u52A8\u3002",
      createdAt: now,
      updatedAt: now
    };
    if (existing) {
      existing.status = "running";
      existing.workerSessionId = sessionId;
      existing.updatedAt = now;
      existing.summary = "\u6267\u884C\u4F1A\u8BDD\u5DF2\u542F\u52A8\u3002";
      delete existing.error;
      delete existing.completedAt;
    } else {
      data.jobs.unshift(job);
    }
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, sessionId);
    this.notifyMain(`\u7528\u6237\u5DF2\u786E\u8BA4\u300A${title}\u300B\uFF0C\u5DF2\u542F\u52A8 Bot\u300C${creation.roleName}\u300D\u7684\u6267\u884C\u4F1A\u8BDD\u3002\u6267\u884C\u5B8C\u6210\u540E\u4F60\u4F1A\u6536\u5230\u901A\u77E5\u3002`);
  }
  syncExecutionCompleted(data, creation, completedAt, alreadyCompleted) {
    const job = data.jobs.find((item) => item.kind === "execution" && item.creationId === creation.id);
    if (!job || job.status === "completed") return;
    const title = creation.brief?.title ?? "\u6267\u884C\u4EFB\u52A1";
    job.status = "completed";
    job.completedAt = completedAt ?? this.now();
    job.updatedAt = job.completedAt;
    job.summary = `\u4EFB\u52A1\u300A${clip(title, 80)}\u300B\u5DF2\u6807\u8BB0\u5B8C\u6210\u3002`;
    delete job.error;
    if (!alreadyCompleted) {
      this.notifyMain(`\u6267\u884C\u4EFB\u52A1\u300A${title}\u300B\u5DF2\u7531\u5DE5\u4F5C\u4F1A\u8BDD\u6807\u8BB0\u5B8C\u6210\u3002\u8BF7\u5411\u7528\u6237\u6C47\u62A5\u5B9E\u9645\u4EA4\u4ED8\u7269\u548C\u672A\u89E3\u51B3\u9879\uFF1B\u7A3F\u4EF6\u4E0E\u4EA7\u7269\u4ECD\u5728\u539F\u751F\u4F1A\u8BDD\u91CC\u3002`);
    }
  }
  syncSkillSaved(data, payload, skill, created, now) {
    const sessionId = asText(payload.sessionId).trim();
    if (!sessionId) return;
    const job = data.jobs.find((item) => item.workerSessionId === sessionId && (item.kind === "skill_authoring" || item.kind === "skill_iteration"));
    if (!job) return;
    job.skillId = skill.id;
    job.skillName = skill.name;
    job.status = "completed";
    job.completedAt = now;
    job.updatedAt = now;
    delete job.error;
    job.summary = `\u5DF2\u4FDD\u5B58 Skill \u8349\u7A3F\u300C${skill.name}\u300D${created ? "\uFF08\u65B0\u5EFA\uFF09" : "\uFF08\u66F4\u65B0\uFF09"}\uFF0Cstable v${skill.stableVersion}\u3002`;
    this.notifyMain(`Skill \u8349\u7A3F\u300C${skill.name}\u300D\u5DF2\u4FDD\u5B58${created ? "\uFF08\u65B0\u5EFA\uFF09" : "\uFF08\u66F4\u65B0\uFF09"}\u3002\u5982\u7528\u6237\u8981\u53D1\u5E03\uFF0C\u8C03\u7528 creator_studio_main_request_publish \u521B\u5EFA\u786E\u8BA4\u5361\uFF1B\u7528\u6237\u8981\u4FEE\u6539\u5C31\u7EE7\u7EED\u5411\u540C\u4E00\u5DE5\u4F5C\u4F1A\u8BDD\u8F6C\u8FBE\u53CD\u9988\u3002`);
  }
  async memorySave(data, payload) {
    const fromMainTool = payload.mainSessionId !== void 0;
    if (fromMainTool) this.assertMainCaller(data, payload.mainSessionId);
    const input = { ...payload };
    delete input.mainSessionId;
    delete input.sourceJobId;
    delete input.userMessage;
    let formedBy = fromMainTool ? "main_bot" : "user";
    if (fromMainTool) {
      const explicit = hasExplicitRememberCue(asText(payload.userMessage));
      input.status = explicit ? "active" : "candidate";
      input.enabled = explicit;
      if (!explicit) input.pinned = false;
      formedBy = "main_bot";
    }
    try {
      return await this.memoryStore.save(input, {
        ...asText(payload.mainSessionId).trim() ? { sourceSessionId: asText(payload.mainSessionId).trim() } : {},
        ...asText(payload.sourceJobId).trim() ? { sourceJobId: asText(payload.sourceJobId).trim() } : {},
        formedBy
      });
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memoryUpdate(data, payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(data, payload.mainSessionId);
    const memoryId = requiredText(payload.memoryId ?? payload.id, "\u8BB0\u5FC6 ID");
    const patch = { ...payload };
    delete patch.memoryId;
    delete patch.id;
    delete patch.mainSessionId;
    try {
      return { entry: await this.memoryStore.update(memoryId, patch) };
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memoryRemove(data, payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(data, payload.mainSessionId);
    try {
      return await this.memoryStore.remove(requiredText(payload.memoryId ?? payload.id, "\u8BB0\u5FC6 ID"));
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memoryConfirm(data, payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(data, payload.mainSessionId);
    try {
      return await this.memoryStore.confirm(requiredText(payload.memoryId ?? payload.id, "\u8BB0\u5FC6 ID"));
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memorySearch(payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(this.data, payload.mainSessionId);
    try {
      const entries = await this.memoryStore.search(payload.query ?? "", {
        ...payload.scope !== void 0 ? { scope: payload.scope } : {},
        ...payload.scopeId !== void 0 ? { scopeId: payload.scopeId } : {},
        ...payload.limit !== void 0 ? { limit: payload.limit } : {}
      });
      return { entries };
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memorySuggest(data, payload) {
    if (payload.mainSessionId !== void 0) this.assertMainCaller(data, payload.mainSessionId);
    const input = { ...payload };
    delete input.mainSessionId;
    delete input.sourceJobId;
    try {
      return await this.memoryStore.suggest(input, {
        ...asText(payload.mainSessionId).trim() ? { sourceSessionId: asText(payload.mainSessionId).trim() } : {},
        ...asText(payload.sourceJobId).trim() ? { sourceJobId: asText(payload.sourceJobId).trim() } : {},
        formedBy: "main_bot"
      });
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  async memoryImport(payload) {
    try {
      return await this.memoryStore.importEntries(payload.data ?? payload.export ?? payload, payload.mode);
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }
  /** Wait for Host-scheduled A/B jobs; used by tests and shutdown coordinators. */
  async waitForBackground() {
    while (this.background.size) await Promise.allSettled([...this.background]);
  }
};
function errorMessage2(error) {
  return error instanceof Error ? error.message : String(error);
}
function memoryErrorToStudio(error) {
  if (error instanceof MemoryError) throw new StudioError(error.message, error.code);
  throw error;
}

// src/host/server.ts
var MAX_BODY_BYTES = 30 * 1024 * 1024;
var HttpError = class extends Error {
  status;
  code;
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
};
function statusFor(error) {
  if (error instanceof HttpError) return error.status;
  if (!(error instanceof StudioError)) return 500;
  if (error.code === "NOT_FOUND") return 404;
  if (error.code === "INVALID_STATE") return 409;
  if (error.code === "CORRUPT_STATE" || error.code === "IO_ERROR") return 500;
  return 400;
}
function sendJson(res, status, body, extraHeaders) {
  const text2 = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", String(Buffer.byteLength(text2, "utf8")));
  if (extraHeaders) {
    for (const [name2, value] of Object.entries(extraHeaders)) res.setHeader(name2, value);
  }
  res.end(text2);
}
function sendError(res, error) {
  const status = statusFor(error);
  const code = error instanceof HttpError || error instanceof StudioError ? error.code : "INTERNAL_ERROR";
  if (status === 500 && !(error instanceof StudioError)) console.error("[creator-studio] request failed:", error);
  sendJson(res, status, {
    error: { code, message: status === 500 && !(error instanceof StudioError) ? "\u5DE5\u4F5C\u53F0\u5185\u90E8\u9519\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" : errorMessage2(error) }
  });
}
async function readJson(req, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new HttpError(413, "PAYLOAD_TOO_LARGE", "\u8BF7\u6C42\u5185\u5BB9\u8FC7\u5927\u3002");
    chunks.push(buffer);
  }
  const text2 = Buffer.concat(chunks).toString("utf8").trim();
  if (!text2) throw new HttpError(400, "INVALID_JSON", "\u8BF7\u6C42\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002");
  let parsed;
  try {
    parsed = JSON.parse(text2);
  } catch {
    throw new HttpError(400, "INVALID_JSON", "\u8BF7\u6C42\u5185\u5BB9\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "INVALID_JSON", "\u8BF7\u6C42\u5185\u5BB9\u5FC5\u987B\u662F JSON \u5BF9\u8C61\u3002");
  }
  return parsed;
}
function subpath(pathname) {
  if (pathname === STUDIO_API_PREFIX) return "/";
  if (pathname.startsWith(`${STUDIO_API_PREFIX}/`)) return pathname.slice(STUDIO_API_PREFIX.length);
  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}
function methodNotAllowed(res, allow) {
  sendJson(res, 405, { error: { code: "METHOD_NOT_ALLOWED", message: "\u8FD9\u4E2A\u63A5\u53E3\u4E0D\u652F\u6301\u5F53\u524D\u8BF7\u6C42\u65B9\u6CD5\u3002" } }, { Allow: allow });
}
function createStudioHandler(engine, options = {}) {
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
  return async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://creator-studio.local");
      const pathname = subpath(url.pathname);
      const method = (req.method || "GET").toUpperCase();
      if (pathname === "/snapshot") {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        return sendJson(res, 200, await engine.snapshot());
      }
      if (pathname === "/action") {
        if (method !== "POST") return methodNotAllowed(res, "POST");
        let body;
        try {
          body = await readJson(req, maxBodyBytes);
        } catch (error) {
          return sendError(res, error);
        }
        const type = typeof body.type === "string" ? body.type.trim() : "";
        if (!type) throw new HttpError(400, "INVALID_ACTION", "\u7F3A\u5C11\u64CD\u4F5C\u7C7B\u578B\u3002");
        const payload = body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload : {};
        return sendJson(res, 200, await engine.dispatch({ type, payload }));
      }
      sendJson(res, 404, { error: { code: "NOT_FOUND", message: "\u63A5\u53E3\u4E0D\u5B58\u5728\u3002" } });
    } catch (error) {
      sendError(res, error);
    }
  };
}
function createStudioRoute(engine, path7 = STUDIO_API_PREFIX) {
  return { kind: "prefix", path: path7, auth: "required", handler: createStudioHandler(engine) };
}

// src/host/llm.ts
function normalizeReasoning(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.efforts)) return void 0;
  const efforts = raw.efforts.map((effort) => ({
    id: typeof effort?.id === "string" ? effort.id : "",
    name: typeof effort?.name === "string" ? effort.name : String(effort?.id ?? ""),
    ...typeof effort?.description === "string" ? { description: effort.description } : {}
  })).filter((effort) => effort.id);
  if (!efforts.length) return void 0;
  const defaultEffort = typeof raw.defaultEffort === "string" && efforts.some((effort) => effort.id === raw.defaultEffort) ? raw.defaultEffort : void 0;
  return { efforts, ...defaultEffort === void 0 ? {} : { defaultEffort } };
}
function normalizeModel(model) {
  const id = String(model?.id ?? "");
  if (!id) return null;
  const reasoning = normalizeReasoning(model?.reasoning);
  return {
    id,
    name: String(model?.name ?? id),
    ...reasoning ? { reasoning } : {}
  };
}
function normalizeCatalog(raw) {
  const groups = Array.isArray(raw?.groups) ? raw.groups : [];
  const providers = groups.map((group) => ({
    id: String(group?.id ?? ""),
    name: String(group?.name ?? group?.id ?? "\u6A21\u578B\u670D\u52A1"),
    models: Array.isArray(group?.models) ? group.models.map(normalizeModel).filter((model) => Boolean(model)) : []
  })).filter((provider) => provider.id);
  const rawDefault = raw?.default;
  const defaultValue = rawDefault && typeof rawDefault.provider === "string" && typeof rawDefault.model === "string" ? {
    provider: rawDefault.provider,
    model: rawDefault.model,
    ...typeof rawDefault.reasoningEffort === "string" && rawDefault.reasoningEffort ? { reasoningEffort: rawDefault.reasoningEffort } : {}
  } : null;
  const failures = Array.isArray(raw?.failures) ? raw.failures.map((failure) => ({
    id: String(failure?.id ?? ""),
    name: String(failure?.name ?? failure?.id ?? "\u6A21\u578B\u670D\u52A1"),
    message: String(failure?.message ?? "\u76EE\u5F55\u8BFB\u53D6\u5931\u8D25\u3002")
  })) : [];
  return { available: true, providers, default: defaultValue, failures };
}
function createDshLlmBridge(services) {
  const { llm, modelController } = services;
  if (!llm && !modelController) return null;
  const canList = Boolean(llm && typeof llm.listProviders === "function");
  return {
    async catalog() {
      if (modelController && typeof modelController.catalog === "function") {
        try {
          return normalizeCatalog(await modelController.catalog());
        } catch (error) {
          if (!canList) {
            return { available: true, providers: [], default: null, failures: [{ id: "catalog", name: "\u6A21\u578B\u76EE\u5F55", message: errorMessage3(error) }] };
          }
        }
      }
      if (!canList) return { available: false, providers: [], default: null, failures: [] };
      let providers = [];
      const failures = [];
      try {
        const rawProviders = await llm.listProviders();
        for (const raw of Array.isArray(rawProviders) ? rawProviders : []) {
          const id = String(raw?.id ?? "");
          if (!id) continue;
          try {
            const models = typeof llm.listModels === "function" ? await llm.listModels(id) : [];
            providers.push({
              id,
              name: String(raw?.name ?? id),
              models: (Array.isArray(models) ? models : []).map(normalizeModel).filter((model) => Boolean(model))
            });
          } catch (error) {
            failures.push({ id, name: String(raw?.name ?? id), message: errorMessage3(error) });
          }
        }
      } catch (error) {
        failures.push({ id: "catalog", name: "\u6A21\u578B\u76EE\u5F55", message: errorMessage3(error) });
      }
      return { available: true, providers, default: null, failures };
    }
  };
}
function errorMessage3(error) {
  return error instanceof Error ? error.message : String(error);
}

// src/host/skill-tool.ts
function createSkillSaveTool(engine) {
  return {
    name: SKILL_SAVE_TOOL_NAME,
    description: [
      "\u628A\u7528\u6237\u6B63\u5728\u96D5\u9F99\u9601\u91CC\u4E0E\u4F60\u5171\u521B\u7684 Skill \u4FDD\u5B58\u56DE\u96D5\u9F99\u9601 Skill \u5E93\u3002",
      "\u53EA\u6709\u5F53\u4F60\u6B63\u5728\u53C2\u4E0E\u96D5\u9F99\u9601\u7684 Skill \u521B\u4F5C\u4F1A\u8BDD\u3001\u5E76\u4E14\u5DF2\u7ECF\u6709\u4E00\u4EFD\u53EF\u4FDD\u5B58\u7684 Skill \u6587\u4EF6\u5939\u65F6\u624D\u8C03\u7528\uFF1B\u666E\u901A\u5185\u5BB9\u521B\u4F5C\u6216\u5176\u4ED6\u7F16\u7A0B\u4F1A\u8BDD\u4E0D\u8981\u8C03\u7528\u3002",
      "\u6BCF\u4E2A Skill \u662F\u7B26\u5408 Agent Skills \u5F00\u653E\u6807\u51C6\uFF08https://agentskills.io/specification\uFF09\u7684\u6587\u4EF6\u5939\uFF1Afiles \u5FC5\u987B\u662F\u5B8C\u6574\u6570\u7EC4 [{path,content}]\uFF1B\u6839\u76EE\u5F55\u5FC5\u987B\u6709 SKILL.md\uFF0CSKILL.md \u4EE5 YAML frontmatter \u5F00\u5934\uFF0C\u5FC5\u586B name \u4E0E description\uFF0Cname \u5FC5\u987B\u7B49\u4E8E\u6587\u4EF6\u5939\u540D slug\uFF081-64 \u4E2A\u5C0F\u5199\u5B57\u6BCD/\u6570\u5B57/\u8FDE\u5B57\u7B26\uFF0C\u65E0\u9996\u5C3E\u6216\u8FDE\u7EED\u8FDE\u5B57\u7B26\uFF09\uFF0Cdescription 1-1024 \u5B57\u7B26\u4E14\u8BF4\u660E\u505A\u4EC0\u4E48\u4E0E\u4F55\u65F6\u4F7F\u7528\uFF1B\u53EF\u9009 license\u3001compatibility\uFF08\u2264500 \u5B57\u7B26\uFF09\u3001metadata\uFF08\u5B57\u7B26\u4E32\u6620\u5C04\uFF09\u3001allowed-tools\uFF08\u5B57\u7B26\u4E32\uFF09\uFF1Bfrontmatter \u4E0D\u5141\u8BB8\u5176\u4ED6\u5B57\u6BB5\u3002SKILL.md \u540E\u5FC5\u987B\u6709\u975E\u7A7A Markdown \u6B63\u6587\u3002",
      "\u53EF\u9009\u6587\u4EF6\u653E\u5728 references/\u3001scripts/\u3001assets/ \u7B49\u76F8\u5BF9\u8DEF\u5F84\uFF1B\u53EA\u652F\u6301 UTF-8 \u6587\u672C\uFF0C\u6700\u591A 32 \u4E2A\u6587\u4EF6\u3001\u5355\u6587\u4EF6 \u226464,000 \u5B57\u7B26\u3001\u5168\u6587\u4EF6\u5939 \u2264256,000 \u5B57\u7B26\uFF0C\u4E0D\u652F\u6301\u4E8C\u8FDB\u5236\u6216\u6267\u884C\u811A\u672C\u3002\u6BCF\u6B21\u4FDD\u5B58\u90FD\u5FC5\u987B\u63D0\u4EA4\u5B8C\u6574\u6587\u4EF6\u5939\uFF08\u4E0D\u662F\u5C40\u90E8\u8865\u4E01\uFF09\uFF1B\u65B0\u5EFA\u4E0D\u8981\u4F20 skillId\uFF0C\u5FC5\u987B\u4F20 slug\u3001\u663E\u793A\u540D\u79F0 name\u3001files\uFF0C\u53EF\u4F20 category\uFF1B\u8FED\u4EE3\u5DF2\u6709 Skill \u4F20 skillId + files\uFF0C\u53EF\u9009 name/category\uFF0Cslug \u521B\u5EFA\u540E\u4E0D\u53EF\u6539\u3002",
      "\u4E0D\u8981\u628A frontmatter description \u53E6\u4F20\u5230\u9876\u5C42 description \u5B57\u6BB5\uFF1B\u4E0D\u8981\u4F20\u65E7\u7248 content \u5B57\u7B26\u4E32\u3002\u8C03\u7528\u6210\u529F\u540E\u624D\u7B97\u5DF2\u4FDD\u5B58\uFF1B\u6B64\u540E\u6BCF\u6B21\u4FEE\u6539\u90FD\u8981\u518D\u6B21\u8C03\u7528\u3002"
    ].join(""),
    parameters: {
      type: "object",
      properties: {
        skillId: { type: "string", description: "\u6B63\u5728\u8FED\u4EE3\u7684\u5DF2\u6709 Skill id\uFF1B\u65B0\u5EFA\u65F6\u4E0D\u8981\u4F20\u3002" },
        slug: { type: "string", description: "\u65B0\u5EFA\u5FC5\u586B\uFF1ASkill \u6587\u4EF6\u5939\u540D\uFF0C\u4E5F\u662F SKILL.md frontmatter \u7684 name\u3002\u4EC5\u5C0F\u5199 a-z\u30010-9 \u4E0E\u5355\u4E2A\u8FDE\u5B57\u7B26\uFF0C1-64 \u5B57\u7B26\uFF1B\u521B\u5EFA\u540E\u4E0D\u53EF\u4FEE\u6539\u3002" },
        name: { type: "string", description: "\u65B0\u5EFA\u5FC5\u586B\uFF1AStudio \u91CC\u663E\u793A\u7684\u4EBA\u7C7B\u53EF\u8BFB\u540D\u79F0\uFF08\u7B80\u77ED\u3001\u53EF\u7528\u4E2D\u6587\uFF09\uFF1B\u5B83\u4E0D\u662F\u6807\u51C6 frontmatter \u7684 name\u3002\u8FED\u4EE3\u65F6\u53EF\u9009\u3002" },
        category: { type: "string", description: "\u5206\u7C7B\uFF0C\u4F8B\u5982\uFF1A\u6838\u5B9E\u3001\u5199\u4F5C\u3001\u6E20\u9053\u3001\u5BA1\u7A3F\u3001\u81EA\u5B9A\u4E49\u3002\u65B0\u5EFA\u7F3A\u7701\u4E3A\u81EA\u5B9A\u4E49\u3002" },
        files: {
          type: "array",
          description: "\u5B8C\u6574 Skill \u6587\u4EF6\u5939\u7684 UTF-8 \u6587\u672C\u5FEB\u7167\u3002\u5FC5\u987B\u5305\u542B\u6839 SKILL.md\uFF08YAML frontmatter + Markdown \u6B63\u6587\uFF09\u4EE5\u53CA\u6240\u6709\u8981\u4FDD\u7559\u7684\u53EF\u9009\u6587\u4EF6\uFF1B\u6BCF\u6B21\u4FDD\u5B58\u90FD\u8981\u4F20\u5B8C\u6574\u6570\u7EC4\u3002",
          items: {
            type: "object",
            properties: {
              path: { type: "string", description: "\u76F8\u5BF9 Skill \u6839\u76EE\u5F55\u7684 POSIX \u8DEF\u5F84\uFF0C\u4F8B\u5982 SKILL.md\u3001references/checklist.md\u3001scripts/check.py\u3002" },
              content: { type: "string", description: "\u8BE5\u6587\u4EF6\u7684\u5B8C\u6574 UTF-8 \u6587\u672C\u5185\u5BB9\u3002" }
            },
            required: ["path", "content"],
            additionalProperties: false
          }
        }
      },
      required: ["files"],
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          skillId: { type: "string" },
          created: { type: "boolean" },
          slug: { type: "string" }
        },
        required: ["skillId", "created", "slug"],
        additionalProperties: false
      },
      render: (_args, value) => [{
        type: "text",
        text: value.created ? `\u5DF2\u521B\u5EFA\u5E76\u4FDD\u5B58\u7B26\u5408 Agent Skills \u6807\u51C6\u7684 Skill \u6587\u4EF6\u5939 ${value.slug}/\uFF08id: ${value.skillId}\uFF09\u3002\u4E4B\u540E\u6BCF\u6B21\u4FEE\u6539\u90FD\u8981\u518D\u6B21\u8C03\u7528 creator_studio_skill_save \u4FDD\u5B58\u5B8C\u6574\u6587\u4EF6\u5939\uFF0C\u5E76\u544A\u8BC9\u7528\u6237\u5DF2\u4FDD\u5B58\u3002` : `\u5DF2\u4FDD\u5B58 Skill \u6587\u4EF6\u5939 ${value.slug}/ \u7684\u8349\u7A3F\uFF08id: ${value.skillId}\uFF09\u3002\u8BF7\u5728\u56DE\u590D\u4E2D\u544A\u8BC9\u7528\u6237\u5DF2\u4FDD\u5B58\uFF0C\u5E76\u9080\u8BF7\u7528\u6237\u7EE7\u7EED\u63D0\u51FA\u4FEE\u6539\u3002`
      }]
    },
    host: "independent",
    timeoutMs: 3e4,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      if (!args || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("creator_studio_skill_save \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002");
      }
      const sessionId = String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? "").trim();
      const payload = { ...args, ...sessionId ? { sessionId } : {} };
      const response = await engine.dispatch({ type: "skill.agentSave", payload });
      return response.result;
    }
  };
}

// src/host/brief-tool.ts
function currentSessionId(exec) {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? "").trim();
}
function createBriefSaveTool(engine) {
  return {
    name: BRIEF_SAVE_TOOL_NAME,
    description: [
      "\u628A\u4F60\u5728\u96D5\u9F99\u9601\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u91CC\u4E0E\u7528\u6237\u6253\u78E8\u51FA\u7684\u4EFB\u52A1\u4E66\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\uFF0C\u7B49\u5F85\u7528\u6237\u786E\u8BA4\u6216\u4FEE\u6539\u3002",
      "\u53EA\u6709\u5F53\u5F53\u524D\u4F1A\u8BDD\u662F\u96D5\u9F99\u9601\u542F\u52A8\u7684\u4EFB\u52A1\u4E66\u4F1A\u8BDD\u3001\u5E76\u4E14\u4F60\u5DF2\u7ECF\u5199\u51FA\u4E00\u4EFD\u5B8C\u6574\u4EFB\u52A1\u4E66\u65F6\u624D\u8C03\u7528\uFF1B\u666E\u901A\u5185\u5BB9\u521B\u4F5C\u6216\u5176\u4ED6\u7F16\u7A0B\u4F1A\u8BDD\u4E0D\u8981\u8C03\u7528\u3002",
      "title \u662F\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF1Bcontent \u662F\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\uFF08\u80CC\u666F\u3001\u76EE\u6807\u3001\u8BFB\u8005\u3001\u89D2\u5EA6\u3001\u6846\u67B6\u3001\u5404\u6E20\u9053\u4EA4\u4ED8\u3001\u6838\u67E5\u6E05\u5355\u3001\u8FB9\u754C\u3001\u4EA4\u4ED8\u6807\u51C6\uFF09\u3002",
      "\u7B2C\u4E00\u6B21\u8C03\u7528\u4F1A\u4FDD\u5B58\u8349\u7A3F\uFF1B\u7528\u6237\u7EE7\u7EED\u5728\u672C\u6B21\u4F1A\u8BDD\u91CC\u63D0\u51FA\u4FEE\u6539\u540E\uFF0C\u518D\u6B21\u8C03\u7528\u4EE5\u66F4\u65B0\u3002\u4FDD\u5B58\u4E0D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF0C\u5FC5\u987B\u7531\u7528\u6237\u5728\u96D5\u9F99\u9601\u786E\u8BA4\u540E\u624D\u4F1A\u542F\u52A8\u3002"
    ].join(""),
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF0C\u5EFA\u8BAE 20 \u5B57\u4EE5\u5185\u3002" },
        content: { type: "string", description: "\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\u6B63\u6587\u3002" }
      },
      required: ["title", "content"],
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          creationId: { type: "string" },
          title: { type: "string" }
        },
        required: ["creationId", "title"],
        additionalProperties: false
      },
      render: (_args, value) => [{
        type: "text",
        text: `\u4EFB\u52A1\u4E66\u300A${value.title}\u300B\u5DF2\u4FDD\u5B58\u3002\u8BF7\u544A\u8BC9\u7528\u6237\uFF1A\u56DE\u96D5\u9F99\u9601\u786E\u8BA4\u6216\u4FEE\u6539\u4EFB\u52A1\u4E66\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\u3002`
      }]
    },
    host: "independent",
    timeoutMs: 3e4,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      if (!args || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("creator_studio_brief_save \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002");
      }
      const sessionId = currentSessionId(exec);
      if (!sessionId) throw new Error("\u65E0\u6CD5\u8BC6\u522B\u5F53\u524D DSH \u4F1A\u8BDD\uFF0C\u4EFB\u52A1\u4E66\u672A\u4FDD\u5B58\u3002");
      const response = await engine.dispatch({
        type: "brief.submit",
        payload: { ...args, sessionId }
      });
      return response.result;
    }
  };
}

// src/host/execution-tool.ts
function currentSessionId2(exec) {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? "").trim();
}
function createExecutionCompleteTool(engine) {
  return {
    name: EXECUTION_COMPLETE_TOOL_NAME,
    description: [
      "\u628A\u5F53\u524D\u96D5\u9F99\u9601\u6267\u884C\u4F1A\u8BDD\u6807\u8BB0\u4E3A\u300C\u5DF2\u5B8C\u6210\u300D\u3002",
      "\u53EA\u6709\u5F53\u5F53\u524D\u4F1A\u8BDD\u662F\u96D5\u9F99\u9601\u542F\u52A8\u7684\u6267\u884C\u4F1A\u8BDD\uFF0C\u5E76\u4E14\u4EFB\u52A1\u4E66\u8981\u6C42\u7684\u5168\u90E8\u4EA4\u4ED8\u7269\u90FD\u5DF2\u5B8C\u6210\u3001\u81EA\u68C0\u901A\u8FC7\u65F6\u624D\u8C03\u7528\uFF1B\u8FD8\u5728\u751F\u6210\u3001\u53EA\u5B8C\u6210\u4E00\u90E8\u5206\u3001\u6216\u4ECD\u7B49\u5F85\u7528\u6237\u786E\u8BA4\u65F6\u4E0D\u8981\u8C03\u7528\u3002",
      "\u8C03\u7528\u4E0D\u4EE3\u8868\u4EA4\u4ED8\u7269\u81EA\u52A8\u5408\u683C\uFF1A\u8C03\u7528\u524D\u786E\u8BA4\u4EA4\u4ED8\u7269\u53EF\u8BBF\u95EE\u3001\u5173\u952E\u5185\u5BB9\u5DF2\u6838\u5BF9\u3002\u91CD\u590D\u8C03\u7528\u662F\u5E42\u7B49\u7684\u3002"
    ].join(""),
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    output: {
      schema: {
        type: "object",
        properties: {
          creationId: { type: "string" },
          title: { type: "string" },
          completedAt: { type: "string" },
          alreadyCompleted: { type: "boolean" }
        },
        required: ["creationId", "title", "completedAt", "alreadyCompleted"],
        additionalProperties: false
      },
      render: (_args, value) => [{
        type: "text",
        text: value.alreadyCompleted ? `\u521B\u4F5C\u300A${value.title}\u300B\u6B64\u524D\u5DF2\u6807\u8BB0\u5B8C\u6210\uFF08${value.completedAt}\uFF09\u3002\u8BF7\u5411\u7528\u6237\u7B80\u8981\u8BF4\u660E\u5F53\u524D\u4EA4\u4ED8\u7269\u72B6\u6001\u3002` : `\u5DF2\u5C06\u521B\u4F5C\u300A${value.title}\u300B\u6807\u8BB0\u4E3A\u5B8C\u6210\u3002\u8BF7\u5411\u7528\u6237\u7B80\u8981\u6C47\u62A5\u5B9E\u9645\u4EA4\u4ED8\u7269\u4E0E\u4ECD\u672A\u89E3\u51B3\u7684\u95EE\u9898\u3002`
      }]
    },
    host: "independent",
    timeoutMs: 3e4,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      if (!args || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("creator_studio_execution_complete \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002");
      }
      const sessionId = currentSessionId2(exec);
      if (!sessionId) throw new Error("\u65E0\u6CD5\u8BC6\u522B\u5F53\u524D DSH \u4F1A\u8BDD\uFF0C\u521B\u4F5C\u5C1A\u672A\u6807\u8BB0\u5B8C\u6210\u3002");
      const response = await engine.dispatch({
        type: "execution.complete",
        payload: { sessionId }
      });
      return response.result;
    }
  };
}

// src/host/media-tools.ts
import { createHash as createHash2, randomUUID as randomUUID4 } from "node:crypto";
import { mkdir as mkdir5, readFile as readFile3, stat, writeFile as writeFile4 } from "node:fs/promises";
import path5 from "node:path";
var MediaToolError = class extends Error {
  code;
  constructor(message, code = "MEDIA_ERROR") {
    super(message);
    this.name = "MediaToolError";
    this.code = code;
  }
};
var ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";
var TERMINAL = /* @__PURE__ */ new Set(["succeeded", "failed", "cancelled", "expired"]);
var MODEL_PATTERNS = {
  image: /^doubao-seedream-5-5-\d+$/,
  video: /^doubao-seedance-2-5-flash-\d+$/,
  audio: /^doubao-seed-audio-1-5-\d+$/,
  "3d": /^doubao-seed3d-2-0-\d+$/
};
var MODEL_LABELS = {
  image: "Seedream 5.5 \u56FE\u50CF\u751F\u6210\u6A21\u578B\uFF08doubao-seedream-5-5-*\uFF09",
  video: "Seedance 2.5 flash \u89C6\u9891\u751F\u6210\u6A21\u578B\uFF08doubao-seedance-2-5-flash-*\uFF09",
  audio: "Seed-Audio 1.5 \u97F3\u9891\u751F\u6210\u6A21\u578B\uFF08doubao-seed-audio-1-5-*\uFF09",
  "3d": "Seed3D 2.0 3D \u751F\u6210\u6A21\u578B\uFF08doubao-seed3d-2-0-*\uFF09"
};
var IMAGE_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif"
};
var AUDIO_MIME = { wav: "audio/wav", mp3: "audio/mpeg" };
function text(value) {
  return typeof value === "string" ? value : "";
}
function record3(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new MediaToolError(`${label} \u5FC5\u987B\u662F\u4E00\u4E2A\u5BF9\u8C61\u3002`, "VALIDATION_ERROR");
  }
  return value;
}
function requireText(value, label) {
  const result = text(value).trim();
  if (!result) throw new MediaToolError(`${label} \u4E0D\u80FD\u4E3A\u7A7A\u3002`, "VALIDATION_ERROR");
  return result;
}
function ensureModelOmitted(request) {
  if ("model" in request) {
    throw new MediaToolError("\u4E0D\u8981\u5728 request \u91CC\u4F20 model\uFF1BCreator Studio \u4F1A\u4ECE DSH \u6A21\u578B\u76EE\u5F55\u4E3A\u4F60\u9009\u62E9\u5DF2\u914D\u7F6E\u7684\u751F\u6210\u6A21\u578B\u3002", "VALIDATION_ERROR");
  }
}
function requireEnum(value, allowed, label) {
  if (value === void 0) return;
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw new MediaToolError(`${label} \u4EC5\u652F\u6301 ${allowed.join(" / ")}\u3002`, "VALIDATION_ERROR");
  }
}
function isNetworkUrl(value) {
  return /^(https?:\/\/|data:|tos:\/\/|asset:\/\/|speaker:\/\/|file:\/\/)/i.test(value);
}
function taskSegment(taskId) {
  const cleaned = taskId.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "").slice(0, 80);
  return cleaned || createHash2("sha256").update(taskId).digest("hex").slice(0, 16);
}
function timestamp(now) {
  return new Date(now).toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
}
async function resolveCwd(runtime, exec) {
  if (runtime.workingDirectory && typeof runtime.workingDirectory.ensure === "function" && exec?.agent) {
    try {
      const cwd = await runtime.workingDirectory.ensure(exec.agent, exec.signal);
      if (typeof cwd === "string" && cwd.trim()) return cwd;
    } catch {
    }
  }
  const candidate = exec?.agent?.session?.header?.cwd ?? exec?.agent?.session?.cwd ?? exec?.cwd;
  if (typeof candidate === "string" && candidate.trim()) return candidate;
  throw new MediaToolError("\u65E0\u6CD5\u786E\u5B9A\u5F53\u524D\u4F1A\u8BDD\u7684\u5DE5\u4F5C\u76EE\u5F55\uFF0C\u4E0D\u80FD\u4FDD\u5B58\u751F\u6210\u4EA7\u7269\u3002", "MEDIA_CWD_UNAVAILABLE");
}
async function resolveKey(runtime) {
  let value = "";
  if (runtime.credentials && typeof runtime.credentials.resolve === "function") {
    const hit = await runtime.credentials.resolve("ARK_API_KEY");
    value = (typeof hit === "string" ? hit : hit?.value) ?? "";
  } else {
    value = process.env.ARK_API_KEY ?? "";
  }
  const key = value.trim();
  if (!key) {
    throw new MediaToolError("DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u7684 ARK_API_KEY\u3002\u8BF7\u5148\u5728 DSH \u7684\u300C\u6A21\u578B\u300D\u8BBE\u7F6E\u4E2D\u914D\u7F6E Ark \u63D0\u4F9B\u5546\u7684 API Key\uFF1B\u4E0D\u8981\u628A\u5BC6\u94A5\u53D1\u5230\u5BF9\u8BDD\u91CC\u3002", "MEDIA_AUTH_MISSING");
  }
  return key;
}
async function resolveModel(runtime, kind) {
  if (!runtime.llm || typeof runtime.llm.catalog !== "function") {
    throw new MediaToolError("DSH \u6A21\u578B\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u89E3\u6790\u751F\u6210\u6A21\u578B\u3002\u8BF7\u786E\u8BA4 DSH \u5DF2\u914D\u7F6E Ark \u6A21\u578B\u3002", "MEDIA_MODEL_UNAVAILABLE");
  }
  let catalog;
  try {
    catalog = await runtime.llm.catalog();
  } catch (error) {
    throw new MediaToolError(`\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_MODEL_UNAVAILABLE");
  }
  const choices = [];
  for (const provider of catalog.providers ?? []) {
    for (const model of provider.models ?? []) {
      if (MODEL_PATTERNS[kind].test(model.id)) choices.push({ provider: provider.id, model: model.id });
    }
  }
  choices.sort((a, b) => Number(b.provider === "ark") - Number(a.provider === "ark"));
  if (!choices.length) {
    throw new MediaToolError(`DSH \u6A21\u578B\u76EE\u5F55\u4E2D\u6CA1\u6709\u627E\u5230${MODEL_LABELS[kind]}\u3002\u8BF7\u5148\u5728 DSH \u7684\u300C\u6A21\u578B\u300D\u8BBE\u7F6E\u91CC\u4E3A Ark \u914D\u7F6E\u5BF9\u5E94\u6A21\u578B\u3002`, "MEDIA_MODEL_UNAVAILABLE");
  }
  return choices[0];
}
function authHeaders(key) {
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}
function redact(message, key) {
  return key ? message.split(key).join("[REDACTED]") : message;
}
function errorDetail(error) {
  if (!error) return "\u672A\u77E5\u9519\u8BEF";
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const code = typeof error.code === "string" ? error.code : "";
    const message = typeof error.message === "string" ? error.message : JSON.stringify(error);
    return code ? `${code}: ${message}` : message;
  }
  return String(error);
}
async function apiRequest(runtime, key, method, suffix, body, signal) {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  if (typeof fetchFn !== "function") throw new MediaToolError("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u4E0D\u652F\u6301\u7F51\u7EDC\u8BF7\u6C42\u3002", "MEDIA_UNAVAILABLE");
  const base = (runtime.baseUrl ?? ARK_BASE_URL).replace(/\/+$/, "");
  let response;
  try {
    response = await fetchFn(`${base}${suffix}`, {
      method,
      headers: authHeaders(key),
      ...body === void 0 ? {} : { body: JSON.stringify(body) },
      ...signal ? { signal } : {}
    });
  } catch (error) {
    if (error?.name === "AbortError") throw new MediaToolError("\u751F\u6210\u8BF7\u6C42\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    throw new MediaToolError(`\u65E0\u6CD5\u8FDE\u63A5\u706B\u5C71\u65B9\u821F API\uFF1A${redact(error instanceof Error ? error.message : String(error), key)}`, "MEDIA_NETWORK_ERROR");
  }
  const raw = await response.text();
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : {};
  } catch {
  }
  if (!response.ok) {
    const detail = parsed?.error ? errorDetail(parsed.error) : raw.slice(0, 800);
    throw new MediaToolError(`\u706B\u5C71\u65B9\u821F API \u8FD4\u56DE HTTP ${response.status}${detail ? `\uFF1A${redact(detail, key)}` : ""}`, "MEDIA_API_ERROR");
  }
  if (parsed === null) throw new MediaToolError("\u706B\u5C71\u65B9\u821F API \u8FD4\u56DE\u4E86\u975E JSON \u5185\u5BB9\u3002", "MEDIA_API_ERROR");
  if (parsed?.error && !parsed?.status) {
    throw new MediaToolError(`\u706B\u5C71\u65B9\u821F API \u9519\u8BEF\uFF1A${redact(errorDetail(parsed.error), key)}`, "MEDIA_API_ERROR");
  }
  return parsed;
}
async function download(runtime, url, destination, signal) {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  let response;
  try {
    response = await fetchFn(url, { ...signal ? { signal } : {} });
  } catch (error) {
    if (error?.name === "AbortError") throw new MediaToolError("\u4E0B\u8F7D\u4EA7\u7269\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_DOWNLOAD_FAILED");
  }
  if (!response.ok) throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1AHTTP ${response.status}`, "MEDIA_DOWNLOAD_FAILED");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new MediaToolError("\u751F\u6210\u4EA7\u7269\u7684\u4E0B\u8F7D\u5185\u5BB9\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
  await writeFile4(destination, buffer);
  return { bytes: buffer.length };
}
async function localMediaUrl(filePath, cwd, kind) {
  const resolved = path5.resolve(cwd, filePath);
  let info;
  try {
    info = await stat(resolved);
  } catch {
    throw new MediaToolError(`\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u4E0D\u5B58\u5728\uFF1A${filePath}`, "VALIDATION_ERROR");
  }
  if (!info.isFile()) throw new MediaToolError(`\u672C\u5730\u7D20\u6750\u4E0D\u662F\u6587\u4EF6\uFF1A${filePath}`, "VALIDATION_ERROR");
  const ext = path5.extname(resolved).slice(1).toLowerCase();
  const mimes = kind === "image" ? IMAGE_MIME : AUDIO_MIME;
  const mime = mimes[ext];
  if (!mime) throw new MediaToolError(`\u4E0D\u652F\u6301\u7684\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u683C\u5F0F\uFF1A${ext || "\uFF08\u65E0\u6269\u5C55\u540D\uFF09"}`, "VALIDATION_ERROR");
  const limit = kind === "image" ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
  if (info.size > limit) throw new MediaToolError(`\u672C\u5730${kind === "image" ? "\u56FE\u7247" : "\u97F3\u9891"}\u8D85\u8FC7 ${limit / 1024 / 1024} MB \u4E0A\u9650\u3002`, "VALIDATION_ERROR");
  const bytes = await readFile3(resolved);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
async function normaliseMediaUrl(value, cwd, kind) {
  const url = requireText(value, `${kind} \u7D20\u6750\u7684 url`);
  if (isNetworkUrl(url)) return url;
  if (kind === "video") {
    throw new MediaToolError("\u89C6\u9891\u7D20\u6750\u4E0D\u652F\u6301\u672C\u5730\u6587\u4EF6\u76F4\u4F20\uFF1B\u8BF7\u5148\u4E0A\u4F20\u5E76\u7528\u516C\u7F51 URL\uFF08\u6216\u5B98\u65B9\u652F\u6301\u7684 asset://\uFF09\u3002", "VALIDATION_ERROR");
  }
  return localMediaUrl(url, cwd, kind);
}
function imageExtension(item, contentType) {
  const declared = text(item?.output_format).toLowerCase();
  if (declared === "jpeg" || declared === "jpg") return "jpg";
  if (declared === "png" || declared === "webp" || declared === "gif") return declared;
  const fromType = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (fromType === "image/jpeg") return "jpg";
  if (fromType === "image/png") return "png";
  if (fromType === "image/webp") return "webp";
  if (fromType === "image/gif") return "gif";
  return "png";
}
async function saveImageResponse(runtime, response, outDir, signal) {
  const data = Array.isArray(response?.data) ? response.data : [];
  if (!data.length) throw new MediaToolError("\u56FE\u50CF\u751F\u6210 API \u672A\u8FD4\u56DE data[]\u3002", "MEDIA_API_ERROR");
  const files = [];
  const items = [];
  for (let index = 0; index < data.length; index += 1) {
    const item = data[index];
    if (item?.error) throw new MediaToolError(`\u56FE\u50CF\u751F\u6210\u5931\u8D25\uFF1A${errorDetail(item.error)}`, "MEDIA_API_ERROR");
    let bytes;
    let contentType = null;
    if (typeof item?.b64_json === "string") {
      bytes = Buffer.from(item.b64_json, "base64");
    } else if (typeof item?.url === "string") {
      const fetchFn = runtime.fetch ?? globalThis.fetch;
      let responseDownload;
      try {
        responseDownload = await fetchFn(item.url, { ...signal ? { signal } : {} });
      } catch (error) {
        if (error?.name === "AbortError") throw new MediaToolError("\u4E0B\u8F7D\u4EA7\u7269\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
        throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u4EA7\u7269\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`, "MEDIA_DOWNLOAD_FAILED");
      }
      if (!responseDownload.ok) throw new MediaToolError(`\u4E0B\u8F7D\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1AHTTP ${responseDownload.status}`, "MEDIA_DOWNLOAD_FAILED");
      contentType = responseDownload.headers?.get?.("content-type") ?? null;
      bytes = Buffer.from(await responseDownload.arrayBuffer());
    } else {
      throw new MediaToolError("\u56FE\u50CF\u751F\u6210\u54CD\u5E94\u7F3A\u5C11 url / b64_json\u3002", "MEDIA_API_ERROR");
    }
    if (!bytes.length) throw new MediaToolError("\u751F\u6210\u56FE\u7247\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
    const ext = imageExtension(item, contentType);
    const file = path5.join(outDir, `image-${String(index + 1).padStart(2, "0")}.${ext}`);
    await writeFile4(file, bytes);
    files.push(file);
    const { b64_json: _b64, ...metadata } = item;
    items.push({ index: index + 1, file, bytes: bytes.length, ...metadata });
  }
  return { files, items };
}
function baseFromCwd(cwd, ...parts) {
  return path5.join(cwd, "outputs", ...parts);
}
async function runImage(runtime, args, exec) {
  const cwd = await resolveCwd(runtime, exec);
  const request = record3(args.request, "request");
  ensureModelOmitted(request);
  const allowed = /* @__PURE__ */ new Set(["prompt", "image", "size", "output_format", "background", "optimize_prompt_options", "response_format", "watermark", "layer_decomposition", "layer_decomposition_options"]);
  const unknown = Object.keys(request).filter((key2) => !allowed.has(key2));
  if (unknown.length) throw new MediaToolError(`Seedream 5.5 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002\u8BF7\u6309 image-generation Skill \u7684\u8BF4\u660E\u6784\u9020 request\u3002`, "VALIDATION_ERROR");
  const layers = request.layer_decomposition === true;
  if (request.layer_decomposition !== void 0 && typeof request.layer_decomposition !== "boolean") {
    throw new MediaToolError("layer_decomposition \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  }
  requireEnum(request.output_format, ["jpeg", "png"], "output_format");
  requireEnum(request.response_format, ["url", "b64_json"], "response_format");
  if (!layers) requireEnum(request.background, ["auto", "opaque", "transparent"], "background");
  if (request.watermark !== void 0 && typeof request.watermark !== "boolean") throw new MediaToolError("watermark \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  if (!layers) requireText(request.prompt, "prompt");
  else if (request.prompt !== void 0) requireText(request.prompt, "prompt");
  const rawImages = request.image === void 0 ? [] : Array.isArray(request.image) ? request.image : [request.image];
  if (layers) {
    if (rawImages.length !== 1) throw new MediaToolError("layer_decomposition \u6A21\u5F0F\u9700\u8981\u4E14\u53EA\u9700\u8981 1 \u5F20\u8F93\u5165\u56FE\u7247\u3002", "VALIDATION_ERROR");
  } else if (rawImages.length && (rawImages.length < 1 || rawImages.length > 10)) throw new MediaToolError("Seedream 5.5 \u652F\u6301 1\u201310 \u5F20\u8F93\u5165\u56FE\u7247\u3002", "VALIDATION_ERROR");
  if (request.output_format === "jpeg" || request.background === "transparent" && request.output_format !== void 0 && request.output_format !== "png") {
    if (request.output_format === "jpeg" && request.background === "transparent") throw new MediaToolError("\u900F\u660E\u80CC\u666F\u8F93\u51FA\u5FC5\u987B\u4F7F\u7528 PNG\u3002", "VALIDATION_ERROR");
  }
  if (request.background === "transparent" && request.output_format === void 0) request.output_format = "png";
  const images = [];
  for (const value of rawImages) images.push(await normaliseMediaUrl(value, cwd, "image"));
  const body = {
    model: (await resolveModel(runtime, "image")).model,
    ...request,
    size: request.size ?? (layers ? "auto" : "2K"),
    output_format: request.output_format ?? "png",
    response_format: request.response_format ?? "url",
    watermark: request.watermark ?? false
  };
  if (!layers) body.background = request.background ?? "auto";
  else delete body.background;
  if (request.optimize_prompt_options === void 0) body.optimize_prompt_options = { mode: "standard" };
  if (images.length) body.image = images.length === 1 ? images[0] : images;
  else delete body.image;
  const key = await resolveKey(runtime);
  const response = await apiRequest(runtime, key, "POST", "/images/generations", body, exec?.signal);
  const outDir = baseFromCwd(cwd, "image", `${timestamp((runtime.now ?? Date.now)())}-${randomUUID4().slice(0, 8)}`);
  await mkdir5(outDir, { recursive: true });
  const { files, items } = await saveImageResponse(runtime, response, outDir, exec?.signal);
  const manifest = {
    kind: "image",
    model: body.model,
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    items,
    request: { ...request, ...images.length ? { image: images.map((item) => item.startsWith("data:") ? item.split(",", 1)[0] + ",[BASE64 OMITTED]" : item) } : {} }
  };
  await writeFile4(path5.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return {
    kind: "image",
    model: body.model,
    outDir,
    files,
    message: `\u5DF2\u751F\u6210 ${files.length} \u5F20\u56FE\u7247\u5E76\u4FDD\u5B58\u5230\u672C\u5730\u3002\u8BF7\u67E5\u770B\u5B9E\u9645\u56FE\u7247\u518D\u7528\u7EDD\u5BF9\u8DEF\u5F84\u4EA4\u4ED8\uFF1B\u751F\u6210\u6210\u529F\u4E0D\u7B49\u4E8E\u753B\u9762\u7B26\u5408\u9700\u6C42\u3002`
  };
}
async function normaliseAudioContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const result = [];
  for (const rawItem of content) {
    const item = record3(rawItem, "content \u5143\u7D20");
    const type = item.type;
    if (type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    if (!["audio_url", "image_url", "video_url"].includes(type)) {
      throw new MediaToolError(`\u97F3\u9891\u751F\u6210 content.type \u4E0D\u652F\u6301\uFF1A${String(type)}\u3002`, "VALIDATION_ERROR");
    }
    const holder = record3(item[type], `${type} \u7D20\u6750`);
    const url = requireText(holder.url, `${type}.url`);
    if (type === "audio_url" && (url.startsWith("speaker://") || url.startsWith("file://"))) {
      result.push({ ...item, [type]: { ...holder, url } });
      continue;
    }
    const kind = type === "image_url" ? "image" : type === "video_url" ? "video" : "audio";
    const normalised = await normaliseMediaUrl(url, cwd, kind);
    result.push({ ...item, [type]: { ...holder, url: normalised } });
  }
  return result;
}
async function runAudio(runtime, args, exec) {
  const cwd = await resolveCwd(runtime, exec);
  const request = record3(args.request, "request");
  ensureModelOmitted(request);
  const allowed = /* @__PURE__ */ new Set(["content", "audio_config", "dubbing_config", "include", "output_format", "watermark"]);
  const unknown = Object.keys(request).filter((key2) => !allowed.has(key2));
  if (unknown.length) throw new MediaToolError(`Seed-Audio 1.5 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002\u8BF7\u6309 audio-generation Skill \u7684\u8BF4\u660E\u6784\u9020 request\u3002`, "VALIDATION_ERROR");
  requireEnum(request.output_format, ["wav", "mp3", "pcm", "ogg_opus"], "output_format");
  if (request.watermark !== void 0 && typeof request.watermark !== "boolean") throw new MediaToolError("watermark \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002", "VALIDATION_ERROR");
  const content = await normaliseAudioContent(request.content, cwd);
  const model = (await resolveModel(runtime, "audio")).model;
  const key = await resolveKey(runtime);
  const body = { model, ...request, content };
  const response = await apiRequest(runtime, key, "POST", "/contents/generations", body, exec?.signal);
  const outDir = baseFromCwd(cwd, "audio", `${timestamp((runtime.now ?? Date.now)())}-${randomUUID4().slice(0, 8)}`);
  await mkdir5(outDir, { recursive: true });
  const payload = response?.content ?? {};
  const files = [];
  const outputs = [];
  const audioFormat = text(response?.output_format) || text(request.output_format) || "wav";
  const audioExt = audioFormat === "ogg_opus" ? "ogg" : audioFormat;
  for (let index = 0; index < (Array.isArray(payload.audios) ? payload.audios.length : 0); index += 1) {
    const item = payload.audios[index];
    if (!item?.url) continue;
    const file = path5.join(outDir, `audio-${String(index + 1).padStart(2, "0")}.${audioExt}`);
    const { bytes } = await download(runtime, item.url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "audio", index: index + 1, file, bytes, ...item.type ? { type: item.type } : {}, ...item.description ? { description: item.description } : {} });
  }
  for (const [group, prefix] of [["subtitles", "subtitle"], ["subtitles_source", "source-subtitle"]]) {
    const items = Array.isArray(payload[group]) ? payload[group] : [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item?.url) continue;
      const format = text(item.format) === "jsonl" ? "jsonl" : "srt";
      const file = path5.join(outDir, `${prefix}-${String(index + 1).padStart(2, "0")}.${format}`);
      const { bytes } = await download(runtime, item.url, file, exec?.signal);
      files.push(file);
      outputs.push({ kind: "subtitle", index: index + 1, file, bytes, format });
    }
  }
  if (typeof payload.video_url === "string" && payload.video_url) {
    const file = path5.join(outDir, "video.mp4");
    const { bytes } = await download(runtime, payload.video_url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "video", file, bytes });
  }
  if (!files.length) throw new MediaToolError("\u97F3\u9891\u751F\u6210 API \u672A\u8FD4\u56DE\u53EF\u4E0B\u8F7D\u4EA7\u7269\u3002", "MEDIA_API_ERROR");
  const manifest = {
    kind: "audio",
    model,
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs,
    outputFormat: audioFormat,
    meta: { id: response?.id, usage: response?.usage, request: { ...request, content: request.content } }
  };
  await writeFile4(path5.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile4(path5.join(outDir, "response.json"), JSON.stringify(response, null, 2) + "\n", "utf8");
  return {
    kind: "audio",
    model,
    outDir,
    files,
    message: `\u5DF2\u751F\u6210\u97F3\u9891\u5E76\u4FDD\u5B58 ${files.length} \u4E2A\u672C\u5730\u4EA7\u7269\u3002\u8BF7\u68C0\u67E5\u97F3\u9891\u5B9E\u9645\u65F6\u957F\u4E0E\u5185\u5BB9\u540E\u518D\u4EA4\u4ED8\u3002`
  };
}
async function normaliseVideoContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("\u89C6\u9891\u751F\u6210 content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const roles = {};
  const result = [];
  for (const rawItem of content) {
    const item = record3(rawItem, "content \u5143\u7D20");
    const type = item.type;
    if (type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    const typeMap = {
      image_url: { kind: "image", roles: ["first_frame", "last_frame", "reference_image"] },
      video_url: { kind: "video", roles: ["reference_video"] },
      audio_url: { kind: "audio", roles: ["reference_audio"] }
    };
    const entry = typeMap[type];
    if (!entry) throw new MediaToolError(`Seedance 2.5 flash content.type \u4E0D\u652F\u6301\uFF1A${String(type)}\u3002`, "VALIDATION_ERROR");
    const holder = record3(item[type], `${type} \u7D20\u6750`);
    const url = requireText(holder.url, `${type}.url`);
    const rawRole = item.role ?? (type === "image_url" ? "first_frame" : type === "video_url" ? "reference_video" : "reference_audio");
    if (typeof rawRole !== "string" || !entry.roles.includes(rawRole)) {
      throw new MediaToolError(`${type}.role \u4EC5\u652F\u6301 ${entry.roles.join(" / ")}\u3002`, "VALIDATION_ERROR");
    }
    const normalised = await normaliseMediaUrl(url, cwd, entry.kind);
    roles[rawRole] = (roles[rawRole] ?? 0) + 1;
    result.push({ ...item, role: rawRole, [type]: { ...holder, url: normalised } });
  }
  const first = roles.first_frame ?? 0;
  const last = roles.last_frame ?? 0;
  if (first > 1 || last > 1) throw new MediaToolError("\u9996\u5E27\u548C\u5C3E\u5E27\u5404\u6700\u591A 1 \u5F20\u3002", "VALIDATION_ERROR");
  if (last && !first) throw new MediaToolError("\u4F7F\u7528 last_frame \u65F6\u5FC5\u987B\u540C\u65F6\u63D0\u4F9B first_frame\u3002", "VALIDATION_ERROR");
  if ((first || last) && Object.keys(roles).some((role) => role.startsWith("reference_"))) {
    throw new MediaToolError("\u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\u4E0D\u80FD\u548C reference_* \u7D20\u6750\u6DF7\u7528\u3002", "VALIDATION_ERROR");
  }
  if ((roles.reference_image ?? 0) > 10) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 10 \u5F20\u53C2\u8003\u56FE\u7247\u3002", "VALIDATION_ERROR");
  if ((roles.reference_video ?? 0) > 5) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 5 \u4E2A\u53C2\u8003\u89C6\u9891\u3002", "VALIDATION_ERROR");
  if ((roles.reference_audio ?? 0) > 5) throw new MediaToolError("Seedance 2.5 flash \u6700\u591A\u652F\u6301 5 \u6BB5\u53C2\u8003\u97F3\u9891\u3002", "VALIDATION_ERROR");
  return result;
}
function validateVideoOptions(request, roles) {
  const allowed = /* @__PURE__ */ new Set(["content", "omni_reference_task_type", "resolution", "ratio", "duration", "generate_audio", "watermark", "output_format", "return_last_frame", "callback_url", "execution_expires_after", "priority", "safety_identifier", "tools", "service_tier"]);
  const unknown = Object.keys(request).filter((key) => !allowed.has(key));
  if (unknown.length) throw new MediaToolError(`Seedance 2.5 flash \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002`, "VALIDATION_ERROR");
  requireEnum(request.omni_reference_task_type, ["auto", "reference", "edit", "extend"], "omni_reference_task_type");
  requireEnum(request.resolution, ["480p", "720p"], "resolution");
  requireEnum(request.ratio, ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9", "adaptive"], "ratio");
  requireEnum(request.output_format, ["mp4", "mov"], "output_format");
  requireEnum(request.service_tier, ["default"], "service_tier");
  for (const key of ["generate_audio", "watermark", "return_last_frame"]) {
    if (request[key] !== void 0 && typeof request[key] !== "boolean") throw new MediaToolError(`${key} \u5FC5\u987B\u662F\u5E03\u5C14\u503C\u3002`, "VALIDATION_ERROR");
  }
  if (request.duration !== void 0 && !(request.duration === -1 || Number.isInteger(request.duration) && request.duration >= 4 && request.duration <= 30)) {
    throw new MediaToolError("duration \u5FC5\u987B\u662F -1 \u6216 4\u201330 \u7684\u6574\u6570\u3002", "VALIDATION_ERROR");
  }
  if (request.priority !== void 0 && (!Number.isInteger(request.priority) || request.priority < 0 || request.priority > 9)) {
    throw new MediaToolError("priority \u5FC5\u987B\u662F 0\u20139 \u7684\u6574\u6570\u3002", "VALIDATION_ERROR");
  }
  if (request.execution_expires_after !== void 0 && (!Number.isInteger(request.execution_expires_after) || request.execution_expires_after < 3600 || request.execution_expires_after > 259200)) {
    throw new MediaToolError("execution_expires_after \u5FC5\u987B\u5728 3600\u2013259200 \u79D2\u4E4B\u95F4\u3002", "VALIDATION_ERROR");
  }
  if (request.tools !== void 0 && !(Array.isArray(request.tools) && request.tools.every((tool) => tool && tool.type === "web_search" && Object.keys(tool).length === 1))) {
    throw new MediaToolError('tools \u4EC5\u652F\u6301 [{"type":"web_search"}]\u3002', "VALIDATION_ERROR");
  }
  if (request.callback_url !== void 0 && (typeof request.callback_url !== "string" || !/^https?:\/\//i.test(request.callback_url))) {
    throw new MediaToolError("callback_url \u5FC5\u987B\u662F HTTP(S) \u5730\u5740\u3002", "VALIDATION_ERROR");
  }
  if (request.safety_identifier !== void 0 && (typeof request.safety_identifier !== "string" || request.safety_identifier.length > 64 || !/^[\x20-\x7e]+$/.test(request.safety_identifier))) {
    throw new MediaToolError("safety_identifier \u5FC5\u987B\u662F\u4E0D\u8D85\u8FC7 64 \u5B57\u7B26\u7684\u53EF\u6253\u5370 ASCII \u5B57\u7B26\u4E32\u3002", "VALIDATION_ERROR");
  }
  const mode = request.omni_reference_task_type;
  if ((mode === "edit" || mode === "extend") && !(roles.reference_video > 0)) {
    throw new MediaToolError(`${mode} \u6A21\u5F0F\u81F3\u5C11\u9700\u8981\u4E00\u4E2A reference_video\u3002`, "VALIDATION_ERROR");
  }
  if (mode === "edit") {
    if (request.duration !== -1) throw new MediaToolError("edit \u6A21\u5F0F\u7684 duration \u5FC5\u987B\u4E3A -1\u3002", "VALIDATION_ERROR");
    if (request.ratio !== "adaptive") throw new MediaToolError("edit \u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  }
  if (mode === "extend" && request.ratio !== "adaptive") throw new MediaToolError("extend \u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  if ((roles.first_frame || roles.last_frame) && request.ratio !== "adaptive") {
    throw new MediaToolError("\u9996\u5E27 / \u9996\u5C3E\u5E27\u6A21\u5F0F\u7684 ratio \u5FC5\u987B\u4E3A adaptive\u3002", "VALIDATION_ERROR");
  }
}
async function defaultSleep(ms, signal) {
  if (ms <= 0) return;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new MediaToolError("\u7B49\u5F85\u4EFB\u52A1\u65F6\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED"));
    };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener("abort", onAbort, { once: true });
  });
}
async function waitForTask(runtime, key, suffix, exec, waitSeconds) {
  const clock = runtime.now ?? Date.now;
  const sleep = runtime.sleep ?? defaultSleep;
  const deadline = clock() + Math.max(0, waitSeconds) * 1e3;
  const interval = 2e3;
  let last = null;
  while (true) {
    if (exec?.signal?.aborted) throw new MediaToolError("\u7B49\u5F85\u4EFB\u52A1\u65F6\u5DF2\u4E2D\u6B62\u3002", "MEDIA_ABORTED");
    last = await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
    const status = text(last?.status);
    if (TERMINAL.has(status) || status === "queued" || status === "running") {
      if (TERMINAL.has(status)) return last;
    } else if (status && status !== "pending") {
      throw new MediaToolError(`\u4EFB\u52A1 ${last?.id ?? ""} \u8FD4\u56DE\u672A\u77E5\u72B6\u6001\uFF1A${status}\u3002`, "MEDIA_API_ERROR");
    }
    const remaining = deadline - clock();
    if (remaining <= 0) return last;
    await sleep(Math.min(interval, remaining), exec?.signal);
  }
}
async function loadTaskReceipt(outDir) {
  try {
    return JSON.parse(await readFile3(path5.join(outDir, "task.json"), "utf8"));
  } catch {
    return null;
  }
}
async function runVideoTask(runtime, args, exec) {
  const action = text(args.action) || "create";
  if (!["create", "wait", "get"].includes(action)) throw new MediaToolError("action \u4EC5\u652F\u6301 create / wait / get\u3002", "VALIDATION_ERROR");
  const cwd = await resolveCwd(runtime, exec);
  if (action === "create") {
    const request = record3(args.request, "request");
    ensureModelOmitted(request);
    const content = await normaliseVideoContent(request.content, cwd);
    const roles = {};
    for (const item of content) {
      if (typeof item?.role === "string") roles[item.role] = (roles[item.role] ?? 0) + 1;
    }
    if (roles.first_frame || roles.last_frame) request.ratio = request.ratio ?? "adaptive";
    if (request.omni_reference_task_type === "edit") {
      request.ratio = request.ratio ?? "adaptive";
      request.duration = request.duration ?? -1;
    }
    if (request.omni_reference_task_type === "extend") request.ratio = request.ratio ?? "adaptive";
    validateVideoOptions(request, roles);
    const { model: model2 } = await resolveModel(runtime, "video");
    const key2 = await resolveKey(runtime);
    const body = { model: model2, ...request, content };
    const response = await apiRequest(runtime, key2, "POST", "/contents/generations/tasks", body, exec?.signal);
    const taskId2 = text(response?.id).trim();
    if (!taskId2) throw new MediaToolError("\u89C6\u9891\u521B\u5EFA\u54CD\u5E94\u7F3A\u5C11\u4EFB\u52A1 id\u3002\u521B\u5EFA\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u52FF\u81EA\u52A8\u91CD\u590D\u63D0\u4EA4\uFF1B\u53EF\u67E5\u8BE2\u4EFB\u52A1\u5217\u8868\u3002", "MEDIA_API_ERROR");
    const outDir2 = baseFromCwd(cwd, "video", taskSegment(taskId2));
    await mkdir5(outDir2, { recursive: true });
    const outputFormat2 = request.output_format === "mov" ? "mov" : "mp4";
    await writeFile4(path5.join(outDir2, "task.json"), JSON.stringify({
      kind: "video",
      taskId: taskId2,
      model: model2,
      outDir: outDir2,
      outputFormat: outputFormat2,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content },
      response
    }, null, 2) + "\n", "utf8");
    return {
      kind: "video",
      model: model2,
      taskId: taskId2,
      status: text(response?.status) || "queued",
      outDir: outDir2,
      files: [],
      message: `\u89C6\u9891\u751F\u6210\u4EFB\u52A1\u5DF2\u521B\u5EFA\uFF08taskId ${taskId2}\uFF09\u3002\u4E0D\u8981\u91CD\u590D\u521B\u5EFA\uFF1B\u7528 action:"wait"\uFF08\u53EF\u5E26 waitSeconds\uFF0C\u6700\u591A 25 \u79D2\uFF09\u6216 action:"get" \u67E5\u8BE2\u540C\u4E00 taskId\uFF0C\u6210\u529F\u540E\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u3002`
    };
  }
  const taskId = requireText(args.taskId, "taskId");
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === "wait" ? await waitForTask(runtime, key, suffix, exec, waitSeconds) : await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
  const status = text(task?.status);
  if (!["queued", "running", ...TERMINAL].includes(status)) throw new MediaToolError(`\u89C6\u9891\u4EFB\u52A1\u72B6\u6001\u672A\u77E5\uFF1A${status || "\uFF08\u7A7A\uFF09"}\u3002`, "MEDIA_API_ERROR");
  const outDir = baseFromCwd(cwd, "video", taskSegment(taskId));
  await mkdir5(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const outputFormat = previous?.outputFormat === "mov" ? "mov" : "mp4";
  const model = text(task?.model) || text(previous?.model);
  if (status !== "succeeded") {
    return {
      kind: "video",
      ...model ? { model } : {},
      taskId,
      status,
      outDir,
      files: [],
      message: status === "failed" || status === "cancelled" || status === "expired" ? `\u89C6\u9891\u4EFB\u52A1\u672A\u6210\u529F\uFF08${status}\uFF09\uFF1A${errorDetail(task?.error)}\u3002` : `\u89C6\u9891\u4EFB\u52A1\u4ECD\u5728 ${status}\uFF1B\u8BF7\u7528\u540C\u4E00 taskId \u518D\u6B21\u8C03\u7528 action:"wait" \u6216 "get"\u3002\u672C\u5730\u7B49\u5F85\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002`
    };
  }
  const files = [];
  const videoUrl = text(task?.content?.video_url);
  if (!videoUrl) throw new MediaToolError("\u89C6\u9891\u4EFB\u52A1\u6210\u529F\u4F46\u54CD\u5E94\u7F3A\u5C11 content.video_url\u3002", "MEDIA_API_ERROR");
  const videoFile = path5.join(outDir, `video.${outputFormat}`);
  const videoInfo = await download(runtime, videoUrl, videoFile, exec?.signal);
  files.push(videoFile);
  const outputs = [{ kind: "video", file: videoFile, bytes: videoInfo.bytes, format: outputFormat }];
  const lastFrameUrl = text(task?.content?.last_frame_url);
  if (lastFrameUrl) {
    const file = path5.join(outDir, "last-frame.jpg");
    const info = await download(runtime, lastFrameUrl, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: "last_frame", file, bytes: info.bytes });
  }
  const manifest = {
    kind: "video",
    taskId,
    ...model ? { model } : {},
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs,
    meta: { status, usage: task?.usage, resolution: task?.resolution, ratio: task?.ratio, duration: task?.duration, generateAudio: task?.generate_audio }
  };
  await writeFile4(path5.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile4(path5.join(outDir, "response.json"), JSON.stringify(task, null, 2) + "\n", "utf8");
  return {
    kind: "video",
    ...model ? { model } : {},
    taskId,
    status,
    outDir,
    files,
    message: `\u89C6\u9891\u4EFB\u52A1\u5DF2\u6210\u529F\u5E76\u4E0B\u8F7D\u5230\u672C\u5730\u3002\u8BF7\u68C0\u67E5\u5B9E\u9645\u6587\u4EF6\uFF08\u65F6\u957F\u3001\u753B\u9762\u3001\u58F0\u97F3\uFF09\u540E\u518D\u4EA4\u4ED8\uFF0C\u4E0D\u8981\u53EA\u4F9D\u636E succeeded \u72B6\u6001\u3002`
  };
}
async function normaliseThreeDContent(content, cwd) {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError("3D \u751F\u6210 content \u5FC5\u987B\u662F\u975E\u7A7A\u6570\u7EC4\u3002", "VALIDATION_ERROR");
  const result = [];
  let images = 0;
  for (const rawItem of content) {
    const item = record3(rawItem, "content \u5143\u7D20");
    if (item.type === "text") {
      if (!text(item.text).trim()) throw new MediaToolError("text \u5143\u7D20\u7684 text \u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
      result.push({ ...item });
      continue;
    }
    if (item.type !== "image_url") throw new MediaToolError("Seed3D 2.0 content \u4EC5\u652F\u6301 text \u4E0E image_url\u3002", "VALIDATION_ERROR");
    const holder = record3(item.image_url, "image_url \u7D20\u6750");
    const url = await normaliseMediaUrl(requireText(holder.url, "image_url.url"), cwd, "image");
    images += 1;
    result.push({ ...item, image_url: { ...holder, url } });
  }
  if (images !== 1) throw new MediaToolError("Seed3D 2.0 \u4EC5\u652F\u6301\u4F20\u5165 1 \u5F20\u56FE\u7247\uFF0C\u4E0D\u80FD\u4EC5\u7528\u6587\u5B57\u751F\u6210 3D\u3002", "VALIDATION_ERROR");
  return result;
}
async function runThreeDTask(runtime, args, exec) {
  const action = text(args.action) || "create";
  if (!["create", "wait", "get"].includes(action)) throw new MediaToolError("action \u4EC5\u652F\u6301 create / wait / get\u3002", "VALIDATION_ERROR");
  const cwd = await resolveCwd(runtime, exec);
  if (action === "create") {
    const request = record3(args.request, "request");
    ensureModelOmitted(request);
    const allowed = /* @__PURE__ */ new Set(["content", "file_format", "subdivision_level"]);
    const unknown = Object.keys(request).filter((key3) => !allowed.has(key3));
    if (unknown.length) throw new MediaToolError(`Seed3D 2.0 \u8BF7\u6C42\u4E0D\u652F\u6301\u5B57\u6BB5\uFF1A${unknown.join(", ")}\u3002`, "VALIDATION_ERROR");
    requireEnum(request.file_format, ["glb", "obj", "usd", "usdz"], "file_format");
    requireEnum(request.subdivision_level, ["high", "medium", "low"], "subdivision_level");
    const content = await normaliseThreeDContent(request.content, cwd);
    const { model: model2 } = await resolveModel(runtime, "3d");
    const key2 = await resolveKey(runtime);
    const body = { model: model2, ...request, content };
    const response = await apiRequest(runtime, key2, "POST", "/contents/generations/tasks", body, exec?.signal);
    const taskId2 = text(response?.id).trim();
    if (!taskId2) throw new MediaToolError("3D \u521B\u5EFA\u54CD\u5E94\u7F3A\u5C11\u4EFB\u52A1 id\u3002\u521B\u5EFA\u7ED3\u679C\u672A\u77E5\uFF0C\u8BF7\u52FF\u81EA\u52A8\u91CD\u590D\u63D0\u4EA4\u3002", "MEDIA_API_ERROR");
    const outDir2 = baseFromCwd(cwd, "3d", taskSegment(taskId2));
    await mkdir5(outDir2, { recursive: true });
    await writeFile4(path5.join(outDir2, "task.json"), JSON.stringify({
      kind: "3d",
      taskId: taskId2,
      model: model2,
      outDir: outDir2,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content },
      response
    }, null, 2) + "\n", "utf8");
    return {
      kind: "3d",
      model: model2,
      taskId: taskId2,
      status: text(response?.status) || "queued",
      outDir: outDir2,
      files: [],
      message: `3D \u751F\u6210\u4EFB\u52A1\u5DF2\u521B\u5EFA\uFF08taskId ${taskId2}\uFF09\u3002\u4E0D\u8981\u91CD\u590D\u521B\u5EFA\uFF1B\u7528 action:"wait"\uFF08\u53EF\u5E26 waitSeconds\uFF0C\u6700\u591A 25 \u79D2\uFF09\u6216 action:"get" \u67E5\u8BE2\u540C\u4E00 taskId\uFF0C\u6210\u529F\u540E\u4F1A\u81EA\u52A8\u4E0B\u8F7D zip\u3002`
    };
  }
  const taskId = requireText(args.taskId, "taskId");
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === "wait" ? await waitForTask(runtime, key, suffix, exec, waitSeconds) : await apiRequest(runtime, key, "GET", suffix, void 0, exec?.signal);
  const status = text(task?.status);
  if (!["queued", "running", ...TERMINAL].includes(status)) throw new MediaToolError(`3D \u4EFB\u52A1\u72B6\u6001\u672A\u77E5\uFF1A${status || "\uFF08\u7A7A\uFF09"}\u3002`, "MEDIA_API_ERROR");
  const outDir = baseFromCwd(cwd, "3d", taskSegment(taskId));
  await mkdir5(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const model = text(task?.model) || text(previous?.model);
  if (status !== "succeeded") {
    return {
      kind: "3d",
      ...model ? { model } : {},
      taskId,
      status,
      outDir,
      files: [],
      message: status === "failed" || status === "cancelled" || status === "expired" ? `3D \u4EFB\u52A1\u672A\u6210\u529F\uFF08${status}\uFF09\uFF1A${errorDetail(task?.error)}\u3002` : `3D \u4EFB\u52A1\u4ECD\u5728 ${status}\uFF1B\u8BF7\u7528\u540C\u4E00 taskId \u518D\u6B21\u8C03\u7528 action:"wait" \u6216 "get"\u3002\u672C\u5730\u7B49\u5F85\u8D85\u65F6\u4E0D\u4F1A\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002`
    };
  }
  const fileUrl = text(task?.content?.file_url);
  if (!fileUrl) throw new MediaToolError("3D \u4EFB\u52A1\u6210\u529F\u4F46\u54CD\u5E94\u7F3A\u5C11 content.file_url\u3002", "MEDIA_API_ERROR");
  const file = path5.join(outDir, "model.zip");
  const info = await download(runtime, fileUrl, file, exec?.signal);
  const files = [file];
  const manifest = {
    kind: "3d",
    taskId,
    ...model ? { model } : {},
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    outputs: [{ kind: "model_archive", file, bytes: info.bytes, fileFormat: task?.fileformat ?? previous?.request?.file_format ?? "glb", subdivisionLevel: task?.subdivisionlevel ?? previous?.request?.subdivision_level ?? "medium" }],
    meta: { status, usage: task?.usage, fileformat: task?.fileformat, subdivisionlevel: task?.subdivisionlevel }
  };
  await writeFile4(path5.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  await writeFile4(path5.join(outDir, "response.json"), JSON.stringify(task, null, 2) + "\n", "utf8");
  return {
    kind: "3d",
    ...model ? { model } : {},
    taskId,
    status,
    outDir,
    files,
    message: "3D \u4EFB\u52A1\u5DF2\u6210\u529F\u5E76\u4E0B\u8F7D\u4E3A model.zip\uFF08\u91CC\u9762\u662F\u6240\u9009\u683C\u5F0F\u7684\u6A21\u578B\u6587\u4EF6\uFF09\u3002\u8BF7\u68C0\u67E5 zip \u5185\u5BB9\u4E0E\u9762\u6570\u540E\u518D\u4EA4\u4ED8\u3002"
  };
}
function makeTool(input) {
  return {
    name: input.name,
    description: input.description,
    parameters: input.parameters,
    output: {
      schema: {
        type: "object",
        properties: {
          kind: { type: "string" },
          message: { type: "string" },
          model: { type: "string" },
          taskId: { type: "string" },
          status: { type: "string" },
          outDir: { type: "string" },
          files: { type: "array", items: { type: "string" } }
        },
        required: ["kind", "message"],
        additionalProperties: true
      },
      render: (_args, value) => {
        const lines = [String(value?.message ?? "")];
        if (value?.taskId) lines.push(`taskId: ${value.taskId}`);
        if (value?.status) lines.push(`status: ${value.status}`);
        if (value?.outDir) lines.push(`outDir: ${value.outDir}`);
        if (Array.isArray(value?.files) && value.files.length) lines.push(`files:
${value.files.map((file) => `- ${file}`).join("\n")}`);
        return [{ type: "text", text: lines.filter(Boolean).join("\n") }];
      }
    },
    host: "independent",
    timeoutMs: input.timeoutMs,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      const payload = record3(args, "\u5DE5\u5177\u53C2\u6570");
      try {
        return await input.run(payload, exec);
      } catch (error) {
        if (error instanceof MediaToolError) throw error;
        throw new MediaToolError(error instanceof Error ? error.message : String(error), "MEDIA_ERROR");
      }
    }
  };
}
function createMediaTools(options) {
  const { runtime } = options;
  return [
    makeTool({
      name: IMAGE_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedream 5.5 \u56FE\u50CF\u751F\u6210\u6A21\u578B\uFF08doubao-seedream-5-5\uFF09\u751F\u6210\u6216\u7F16\u8F91\u56FE\u7247\uFF0C\u5E76\u4FDD\u5B58\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u5148\u52A0\u8F7D\u5185\u7F6E `image-generation` Skill\uFF0C\u6309\u5B83\u6784\u9020 request\uFF1Bmodel \u7531\u5BBF\u4E3B\u4ECE DSH \u6A21\u578B\u76EE\u5F55\u89E3\u6790\uFF0C\u4E0D\u8981\u4F20\u3002",
      timeoutMs: 6e5,
      parameters: {
        type: "object",
        properties: {
          request: { type: "object", description: "Seedream 5.5 \u8BF7\u6C42\u5BF9\u8C61\uFF08\u4E0D\u542B model\uFF09\uFF1B\u5B57\u6BB5\u4E0E\u7EA6\u675F\u89C1 image-generation Skill \u7684 references/api.md\u3002", additionalProperties: true }
        },
        required: ["request"],
        additionalProperties: false
      },
      run: (args, exec) => runImage(runtime, args, exec)
    }),
    makeTool({
      name: AUDIO_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed-Audio 1.5 \u6A21\u578B\uFF08doubao-seed-audio-1-5\uFF09\u751F\u6210\u97F3\u9891\u3001\u97F3\u9891\u5206\u8F68\u6216\u89C6\u9891\u7FFB\u914D\uFF0C\u5E76\u4FDD\u5B58\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u5148\u52A0\u8F7D\u5185\u7F6E `audio-generation` Skill\uFF0C\u6309\u5B83\u6784\u9020 request\uFF1Bmodel \u7531\u5BBF\u4E3B\u89E3\u6790\uFF0C\u4E0D\u8981\u4F20\u3002",
      timeoutMs: 18e5,
      parameters: {
        type: "object",
        properties: {
          request: { type: "object", description: "Seed-Audio 1.5 \u8BF7\u6C42\u5BF9\u8C61\uFF08\u4E0D\u542B model\uFF09\uFF1B\u5B57\u6BB5\u4E0E\u7EA6\u675F\u89C1 audio-generation Skill \u7684 references/api.md\u3002", additionalProperties: true }
        },
        required: ["request"],
        additionalProperties: false
      },
      run: (args, exec) => runAudio(runtime, args, exec)
    }),
    makeTool({
      name: VIDEO_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seedance 2.5 flash \u6A21\u578B\uFF08doubao-seedance-2-5-flash\uFF09\u521B\u5EFA\u6216\u67E5\u8BE2\u89C6\u9891\u751F\u6210\u4EFB\u52A1\uFF0C\u5E76\u4E0B\u8F7D\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u5148\u52A0\u8F7D\u5185\u7F6E `video-generation` Skill\uFF1Baction \u4E3A create \u65F6\u4F20 request\uFF08\u4E0D\u542B model\uFF09\uFF0C\u67E5\u8BE2\u65F6\u4F20\u540C\u4E00 taskId\u3002",
      timeoutMs: 12e4,
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["create", "wait", "get"], description: "create \u521B\u5EFA\u4EFB\u52A1\uFF1Bwait \u7B49\u5F85\u6700\u591A waitSeconds \u79D2\u5E76\u5728\u6210\u529F\u65F6\u4E0B\u8F7D\uFF1Bget \u67E5\u8BE2\u4E00\u6B21\u72B6\u6001\uFF0C\u6210\u529F\u65F6\u4E0B\u8F7D\u3002" },
          request: { type: "object", description: "create \u5FC5\u586B\uFF1ASeedance 2.5 flash \u8BF7\u6C42\u4F53\uFF08\u4E0D\u542B model\uFF09\uFF0Ccontent \u4E0E\u53C2\u6570\u89C1 video-generation Skill\u3002", additionalProperties: true },
          taskId: { type: "string", description: "wait / get \u5FC5\u586B\uFF1A\u521B\u5EFA\u4EFB\u52A1\u8FD4\u56DE\u7684 taskId\u3002" },
          waitSeconds: { type: "integer", minimum: 1, maximum: 25, description: "wait \u7684\u672C\u5730\u7B49\u5F85\u4E0A\u9650\uFF0C\u9ED8\u8BA4 20 \u79D2\uFF1B\u8D85\u65F6\u4E0D\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002" }
        },
        required: ["action"],
        additionalProperties: false
      },
      run: (args, exec) => runVideoTask(runtime, args, exec)
    }),
    makeTool({
      name: THREE_D_GENERATE_TOOL_NAME,
      description: "\u4F7F\u7528 DSH \u4E2D\u914D\u7F6E\u7684 Seed3D 2.0 \u6A21\u578B\uFF08doubao-seed3d-2-0\uFF09\u7531\u4E00\u5F20\u56FE\u7247\u751F\u6210 3D \u6A21\u578B zip\uFF0C\u5E76\u4E0B\u8F7D\u5230\u5F53\u524D\u4F1A\u8BDD\u3002\u5148\u52A0\u8F7D\u5185\u7F6E `3d-generation` Skill\uFF1Baction \u4E3A create \u65F6\u4F20 request\uFF08\u4E0D\u542B model\uFF09\uFF0C\u67E5\u8BE2\u65F6\u4F20\u540C\u4E00 taskId\u3002",
      timeoutMs: 12e4,
      parameters: {
        type: "object",
        properties: {
          action: { type: "string", enum: ["create", "wait", "get"], description: "create \u521B\u5EFA\u4EFB\u52A1\uFF1Bwait \u7B49\u5F85\u6700\u591A waitSeconds \u79D2\u5E76\u5728\u6210\u529F\u65F6\u4E0B\u8F7D\uFF1Bget \u67E5\u8BE2\u4E00\u6B21\u72B6\u6001\uFF0C\u6210\u529F\u65F6\u4E0B\u8F7D\u3002" },
          request: { type: "object", description: "create \u5FC5\u586B\uFF1ASeed3D 2.0 \u8BF7\u6C42\u4F53\uFF08\u4E0D\u542B model\uFF09\uFF0Ccontent \u4E2D\u987B\u6709 1 \u5F20 image_url\uFF1B\u5B57\u6BB5\u89C1 3d-generation Skill\u3002", additionalProperties: true },
          taskId: { type: "string", description: "wait / get \u5FC5\u586B\uFF1A\u521B\u5EFA\u4EFB\u52A1\u8FD4\u56DE\u7684 taskId\u3002" },
          waitSeconds: { type: "integer", minimum: 1, maximum: 25, description: "wait \u7684\u672C\u5730\u7B49\u5F85\u4E0A\u9650\uFF0C\u9ED8\u8BA4 20 \u79D2\uFF1B\u8D85\u65F6\u4E0D\u53D6\u6D88\u8FDC\u7AEF\u4EFB\u52A1\u3002" }
        },
        required: ["action"],
        additionalProperties: false
      },
      run: (args, exec) => runThreeDTask(runtime, args, exec)
    })
  ];
}

// src/host/main-tools.ts
var MEMORY_KINDS = ["preference", "decision", "fact"];
var MEMORY_SCOPES = ["global", "bot", "skill", "project"];
function record4(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function callingSessionId(exec) {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? "").trim();
}
function textOfContent(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((block) => block && typeof block === "object" && block.type === "text" ? String(block.text ?? "") : "").join("");
}
async function latestRealUserMessage(exec) {
  try {
    const session = exec?.agent?.session;
    if (!session || typeof session.readEvents !== "function") return "";
    const end = Number.isFinite(Number(session.seq)) ? Number(session.seq) : 0;
    const events = await session.readEvents(Math.max(0, end - 80));
    if (!Array.isArray(events)) return "";
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index];
      if (event?.type !== "user/message") continue;
      if (event?.data?.source?.kind === "creator-studio") continue;
      const text2 = textOfContent(event?.data?.content).trim();
      if (text2) return text2;
    }
  } catch {
  }
  return "";
}
function createMainTools(engine) {
  function actionTool(input) {
    return {
      name: input.name,
      description: input.description,
      parameters: {
        type: "object",
        properties: input.properties,
        ...input.required?.length ? { required: input.required } : {},
        additionalProperties: false
      },
      output: {
        schema: { type: "object", additionalProperties: true },
        render: (args, result) => [{
          type: "text",
          text: input.render(record4(args), result)
        }]
      },
      host: "independent",
      timeoutMs: input.timeoutMs ?? 3e4,
      isConcurrencySafe: () => false,
      async execute(args, exec) {
        if (!args || typeof args !== "object" || Array.isArray(args)) {
          throw new Error(`${input.name} \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002`);
        }
        const sessionId = callingSessionId(exec);
        if (!sessionId) throw new Error("\u65E0\u6CD5\u8BC6\u522B\u5F53\u524D DSH \u4F1A\u8BDD\uFF0C\u64CD\u4F5C\u672A\u6267\u884C\u3002");
        const extra = input.extra ? await input.extra(exec) : {};
        const response = await engine.dispatch({
          type: input.action,
          payload: { ...args, ...extra, mainSessionId: sessionId }
        });
        return response.result;
      }
    };
  }
  const actionTools = [
    actionTool({
      name: MAIN_TASK_START_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u4E3A\u7528\u6237\u7684\u521B\u4F5C\u60F3\u6CD5\u9009\u62E9\u4E00\u4E2A\u9886\u57DF Bot \u4E0E\u4E00\u4E2A\u6216\u591A\u4E2A\u5E73\u53F0\uFF0C\u542F\u52A8\u771F\u5B9E\u7684 DSH \u4EFB\u52A1\u4E66\u5DE5\u4F5C\u4F1A\u8BDD\u5E76\u521B\u5EFA\u4E3B Bot \u4EFB\u52A1\u3002\u53EA\u521B\u5EFA\u4EFB\u52A1\u4E66\u4F1A\u8BDD\uFF0C\u4E0D\u63D0\u4EA4\u4EFB\u52A1\u4E66\u3001\u4E0D\u542F\u52A8\u6267\u884C\uFF1B\u8C03\u7528\u524D\u5148\u8BFB snapshot\uFF0C\u7F3A Bot / \u5E73\u53F0\u65F6\u5148\u95EE\u7528\u6237\u3002",
      properties: {
        idea: { type: "string", description: "\u7528\u6237\u7684\u5B8C\u6574\u521B\u4F5C\u60F3\u6CD5\u6216\u9700\u6C42\u3002" },
        roleId: { type: "string", description: "\u6267\u884C\u8FD9\u4E2A\u4EFB\u52A1\u7684\u9886\u57DF Bot id\uFF08\u6765\u81EA snapshot \u7684 roles\uFF09\u3002" },
        channelIds: { type: "array", items: { type: "string" }, minItems: 1, description: "\u76EE\u6807\u5E73\u53F0 id \u5217\u8868\uFF08\u6765\u81EA snapshot \u7684 channels\uFF09\u3002" }
      },
      required: ["idea", "roleId", "channelIds"],
      action: "main.task.start",
      render: (_args, value) => `\u5DF2\u6D3E\u53D1\u4EFB\u52A1\u4E66\u5DE5\u4F5C\u4F1A\u8BDD\uFF1A\u4F5C\u4E1A jobId=${value?.jobId}\uFF0CcreationId=${value?.creationId}\uFF0CworkerSessionId=${value?.sessionId}\u3002\u8BF7\u5411\u7528\u6237\u8BF4\u660E\u5DF2\u4EA4\u7ED9\u5BF9\u5E94\u9886\u57DF Bot \u8D77\u8349\u4EFB\u52A1\u4E66\uFF1B\u4FDD\u5B58\u540E\u8FD8\u9700\u8981\u7528\u6237\u5728\u9875\u9762\u786E\u8BA4\u624D\u4F1A\u6267\u884C\u3002`
    }),
    actionTool({
      name: MAIN_TASK_REVISE_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u628A\u7528\u6237\u5BF9\u4EFB\u52A1\u4E66\u7684\u4FEE\u6539\u610F\u89C1\u53D1\u56DE\u540C\u4E00\u4E2A\u4EFB\u52A1\u4E66\u5DE5\u4F5C\u4F1A\u8BDD\u3002\u53EA\u80FD\u5728\u4EFB\u52A1\u5C1A\u672A\u6267\u884C\u65F6\u8C03\u7528\uFF1B\u65E7\u7684\u5F85\u786E\u8BA4\u6267\u884C\u5361\u4F1A\u5931\u6548\uFF0C\u65B0\u4EFB\u52A1\u4E66\u4FDD\u5B58\u540E Host \u4F1A\u521B\u5EFA\u65B0\u5361\u3002",
      properties: {
        creationId: { type: "string", description: "\u4E3B Bot \u4EFB\u52A1\u6216 snapshot \u4E2D\u7684 creationId\u3002" },
        message: { type: "string", description: "\u5B8C\u6574\u3001\u5FE0\u4E8E\u7528\u6237\u672C\u610F\u7684\u4FEE\u6539\u610F\u89C1\u3002" }
      },
      required: ["creationId", "message"],
      action: "main.task.revise",
      render: (_args, value) => `\u4FEE\u6539\u610F\u89C1\u5DF2\u53D1\u56DE\u4EFB\u52A1\u4E66\u5DE5\u4F5C\u4F1A\u8BDD\uFF08creationId=${value?.creationId}\uFF0CjobId=${value?.jobId}\uFF09\u3002\u8BF7\u544A\u8BC9\u7528\u6237\u7B49\u5F85\u5DE5\u4F5C Bot \u66F4\u65B0\uFF1B\u5B8C\u6210\u540E\u4F1A\u751F\u6210\u65B0\u7684\u786E\u8BA4\u5361\u3002`
    }),
    actionTool({
      name: MAIN_JOB_STATUS_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u8BFB\u53D6\u4E3B Bot \u6D3E\u51FA\u7684\u4E00\u4E2A\u4EFB\u52A1\u6216\u5168\u90E8\u4EFB\u52A1\u7684\u786E\u5B9A\u72B6\u6001\u3001\u6458\u8981\u3001\u9519\u8BEF\u4E0E\u5173\u8054\u4F1A\u8BDD id\u3002\u4EFB\u52A1\u72B6\u6001\u4EE5 Host \u8FD4\u56DE\u4E3A\u51C6\u3002",
      properties: {
        jobId: { type: "string", description: "\u8981\u67E5\u8BE2\u7684 jobId\uFF1B\u7701\u7565\u65F6\u8FD4\u56DE\u5168\u90E8\u4EFB\u52A1\u548C\u786E\u8BA4\u5361\u3002" }
      },
      action: "main.job.status",
      render: (_args, value) => JSON.stringify(value)
    }),
    actionTool({
      name: MAIN_SKILL_START_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u53D1\u8D77\u65B0\u5EFA\u6216\u8FED\u4EE3 Skill \u7684\u771F\u5B9E DSH \u5DE5\u4F5C\u4F1A\u8BDD\u3002\u65B0\u5EFA\u4E0D\u8981\u4F20 skillId\uFF1B\u8FED\u4EE3\u5DF2\u6709 Skill \u5FC5\u987B\u4F20 skillId\u3002\u53EA\u542F\u52A8\u4F1A\u8BDD\u5E76\u4FDD\u5B58\u8349\u7A3F\uFF0C\u4E0D\u53D1\u5E03\u3001\u4E0D\u81EA\u52A8\u7ED1\u5B9A Bot\uFF1B\u53D1\u5E03\u5FC5\u987B\u53E6\u5EFA\u786E\u8BA4\u5361\u3002",
      properties: {
        request: { type: "string", description: "\u7528\u6237\u60F3\u8981\u521B\u5EFA\u6216\u4FEE\u6539\u7684\u5B8C\u6574\u9700\u6C42\u3002" },
        mode: { type: "string", enum: ["new", "iterate"], description: "new = \u65B0\u5EFA\uFF1Biterate = \u8FED\u4EE3\u73B0\u6709 Skill\u3002\u7701\u7565\u65F6\u6309\u662F\u5426\u63D0\u4F9B skillId \u63A8\u65AD\u3002" },
        skillId: { type: "string", description: "\u8FED\u4EE3\u5DF2\u6709 Skill \u65F6\u5FC5\u4F20\u7684 id\u3002" }
      },
      required: ["request"],
      action: "main.skill.start",
      render: (_args, value) => `Skill \u5DE5\u4F5C\u4F1A\u8BDD\u5DF2\u542F\u52A8\uFF1AjobId=${value?.jobId}\uFF0CworkerSessionId=${value?.sessionId}${value?.skillId ? `\uFF0CskillId=${value.skillId}` : ""}\u3002\u8BF7\u544A\u8BC9\u7528\u6237\u5DF2\u6D3E\u7ED9 Skill \u5DE5\u4F5C\u4F1A\u8BDD\uFF1B\u8349\u7A3F\u4FDD\u5B58\u540E\u4F1A\u6536\u5230\u4E8B\u4EF6\uFF0C\u53D1\u5E03\u4ECD\u9700\u7528\u6237\u786E\u8BA4\u3002`
    }),
    actionTool({
      name: MAIN_SKILL_FOLLOWUP_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u628A\u7528\u6237\u5BF9 Skill \u8349\u7A3F\u7684\u53CD\u9988\u53D1\u56DE\u540C\u4E00\u4E2A Skill \u521B\u4F5C / \u8FED\u4EE3\u5DE5\u4F5C\u4F1A\u8BDD\u3002\u7528 jobId \u7CBE\u786E\u5B9A\u4F4D\uFF0C\u6216\u7528 skillId \u627E\u6700\u8FD1\u7684 Skill \u4EFB\u52A1\u3002",
      properties: {
        message: { type: "string", description: "\u5B8C\u6574\u3001\u5FE0\u4E8E\u7528\u6237\u672C\u610F\u7684\u53CD\u9988\u3002" },
        jobId: { type: "string", description: "\u8981\u7EED\u53D1\u7684 Skill \u4EFB\u52A1 id\u3002" },
        skillId: { type: "string", description: "\u6CA1\u6709 jobId \u65F6\uFF0C\u7528 Skill id \u627E\u6700\u8FD1\u7684\u4EFB\u52A1\u3002" }
      },
      required: ["message"],
      action: "main.skill.followup",
      render: (_args, value) => `\u53CD\u9988\u5DF2\u53D1\u56DE Skill \u5DE5\u4F5C\u4F1A\u8BDD\uFF08jobId=${value?.jobId}\uFF09\u3002\u8BF7\u544A\u8BC9\u7528\u6237\u6B63\u5728\u7EE7\u7EED\u5904\u7406\uFF1B\u4FDD\u5B58\u540E\u4F1A\u518D\u6B21\u901A\u77E5\u3002`
    }),
    actionTool({
      name: MAIN_SKILL_COMPARE_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u7528\u771F\u5B9E DSH \u4F1A\u8BDD\u5BF9\u540C\u4E00 Skill \u7684\u4E24\u4E2A\u5019\u9009\u7248\u672C\u505A A/B\uFF08\u9ED8\u8BA4 stable \u5BF9 draft\uFF0C\u53EF\u542F\u7528 judge\uFF09\u3002\u540E\u53F0\u8FD0\u884C\uFF0C\u7ED3\u679C\u5199\u5165\u4EFB\u52A1\u5E76\u901A\u77E5\u4E3B Bot\uFF1B\u7EDD\u4E0D\u4FEE\u6539 Skill\u3001stable \u6216\u8349\u7A3F\u3002\u4E24\u4E2A\u5019\u9009\u5185\u5BB9\u76F8\u540C\u4F1A\u88AB\u62D2\u7EDD\u3002",
      properties: {
        skillId: { type: "string", description: "\u8981\u5BF9\u6BD4\u7684 Skill id\u3002" },
        input: { type: "string", description: "\u7ED9\u4E24\u4E2A\u5019\u9009\u6267\u884C\u7684\u540C\u4E00\u6D4B\u8BD5\u4EFB\u52A1\u3002" },
        a: { type: "string", description: "A \u5019\u9009\uFF1Astable\u3001draft \u6216\u7248\u672C\u53F7\uFF1B\u7701\u7565\u4E3A stable\u3002" },
        b: { type: "string", description: "B \u5019\u9009\uFF1Astable\u3001draft \u6216\u7248\u672C\u53F7\uFF1B\u7701\u7565\u4E3A draft\u3002" },
        judge: { type: "boolean", description: "\u662F\u5426\u52A0\u7B2C\u4E09\u4E2A\u8BC4\u5BA1\u4F1A\u8BDD\uFF1B\u9ED8\u8BA4 true\u3002" },
        criteria: { type: "string", description: "\u8BC4\u5BA1\u6807\u51C6\uFF1B\u7701\u7565\u65F6\u7528\u9ED8\u8BA4\u6807\u51C6\u3002" }
      },
      required: ["skillId", "input"],
      action: "main.skill.compare",
      render: (_args, value) => `A/B \u5BF9\u6BD4\u5DF2\u5728\u540E\u53F0\u5F00\u59CB\uFF08jobId=${value?.jobId}\uFF09\u3002\u7ED3\u679C\u4E0D\u4F1A\u5199\u56DE Skill\uFF1B\u5B8C\u6210\u540E Host \u4F1A\u901A\u77E5\u4F60\u3002`
    }),
    actionTool({
      name: MAIN_REQUEST_PUBLISH_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u4E3A\u5DF2\u6709 Skill \u8349\u7A3F\u521B\u5EFA\u53D1\u5E03\u786E\u8BA4\u5361\u3002\u53EA\u6709\u7528\u6237\u660E\u786E\u8981\u6C42\u53D1\u5E03\u65F6\u624D\u8C03\u7528\uFF1B\u672C\u8EAB\u4E0D\u53D1\u5E03\uFF0C\u5FC5\u987B\u7531\u7528\u6237\u5728\u96D5\u9F99\u9601\u9875\u9762\u70B9\u51FB\u786E\u8BA4\u3002\u8349\u7A3F\u4E0E stable \u65E0\u5DEE\u5F02\u65F6\u4F1A\u88AB\u62D2\u7EDD\u3002",
      properties: {
        skillId: { type: "string", description: "\u51C6\u5907\u53D1\u5E03\u7684 Skill id\u3002" },
        jobId: { type: "string", description: "\u53EF\u9009\uFF1A\u76F8\u5173\u7684 Skill \u4EFB\u52A1 id\u3002" }
      },
      required: ["skillId"],
      action: "main.request.publish",
      render: (_args, value) => `\u5DF2\u521B\u5EFA\u53D1\u5E03\u786E\u8BA4\u5361\u300C${value?.title ?? "\u53D1\u5E03 Skill"}\u300D\uFF08${value?.approvalId}\uFF09\u3002\u8BF7\u63D0\u9192\u7528\u6237\u5230\u96D5\u9F99\u9601\u4E3B Bot \u9875\u9762\u70B9\u51FB\u786E\u8BA4\uFF1B\u7528\u6237\u70B9\u51FB\u524D\u4E0D\u4F1A\u53D1\u5E03\u3002`
    }),
    actionTool({
      name: MEMORY_SAVE_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u4EC5\u5F53\u7528\u6237\u5728\u672C\u8F6E\u660E\u786E\u8981\u6C42\u201C\u8BB0\u4F4F / \u8BB0\u4E0B / \u4E0D\u8981\u5FD8\u8BB0\u201D\u67D0\u6761\u4E8B\u5B9E\u6216\u504F\u597D\u65F6\u8C03\u7528\u3002Host \u4F1A\u6838\u5BF9\u6700\u8FD1\u4E00\u6761\u771F\u5B9E\u7528\u6237\u6D88\u606F\uFF1A\u6709\u660E\u786E\u4F9D\u636E\u624D\u5199\u4E3A active\uFF1B\u5426\u5219\u53EA\u5199\u4E3A\u5019\u9009\uFF0C\u9700\u8981\u7528\u6237\u5728\u8BB0\u5FC6\u9875\u786E\u8BA4\u3002\u4E0D\u8981\u7528\u8FD9\u4E2A\u5DE5\u5177\u4FDD\u5B58\u4E34\u65F6\u4EFB\u52A1\u8FDB\u5EA6\u3001\u63A8\u65AD\u3001\u5BC6\u94A5\u6216\u65B9\u6CD5\uFF08\u65B9\u6CD5\u5E94\u8FDB Skill\uFF09\u3002",
      properties: {
        kind: { type: "string", enum: MEMORY_KINDS, description: "\u8BB0\u5FC6\u7C7B\u578B\uFF1Apreference / decision / fact\u3002" },
        scope: { type: "string", enum: MEMORY_SCOPES, description: "\u4F5C\u7528\u57DF\uFF1Aglobal / bot / skill / project\u3002" },
        scopeId: { type: "string", description: "\u975E global \u5FC5\u586B\uFF1ABot id\u3001Skill id \u6216\u9879\u76EE\u540D\u3002" },
        text: { type: "string", description: "\u8981\u957F\u671F\u8BB0\u4F4F\u7684\u7B80\u6D01\u4E8B\u5B9E\u3002" },
        pinned: { type: "boolean", description: "\u662F\u5426\u7F6E\u9876\uFF1B\u5019\u9009\u4E0D\u80FD\u7F6E\u9876\u3002\u9ED8\u8BA4 false\u3002" }
      },
      required: ["kind", "scope", "text"],
      action: "memory.save",
      extra: async (exec) => ({ userMessage: await latestRealUserMessage(exec) }),
      render: (_args, value) => {
        const entry = value?.entry;
        return entry?.status === "active" ? `\u5DF2\u4FDD\u5B58\u4E3A active \u8BB0\u5FC6\uFF08${entry.id}\uFF09\u3002` : `\u5DF2\u4FDD\u5B58\u4E3A\u5019\u9009\u8BB0\u5FC6\uFF08${entry?.id ?? "unknown"}\uFF09\u3002Host \u6CA1\u6709\u5728\u5F53\u524D\u7528\u6237\u6D88\u606F\u4E2D\u786E\u8BA4\u201C\u8BB0\u4F4F\u201D\u7684\u4F9D\u636E\uFF0C\u9700\u8981\u7528\u6237\u5728\u8BB0\u5FC6\u9875\u786E\u8BA4\u540E\u624D\u4F1A\u8FDB\u5165\u53EC\u56DE\uFF1B\u8BF7\u5982\u5B9E\u544A\u8BC9\u7528\u6237\u3002`;
      }
    }),
    actionTool({
      name: MEMORY_SEARCH_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u6309\u5173\u952E\u8BCD\u3001\u4F5C\u7528\u57DF\u548C\u4F5C\u7528\u57DF\u5BF9\u8C61\u641C\u7D22\u53EF\u53EC\u56DE\u7684 active \u4E14\u5DF2\u542F\u7528\u7684\u8BB0\u5FC6\u3002\u5019\u9009\u3001\u6682\u505C\u3001\u5DF2\u88AB\u66FF\u4EE3\u7684\u8BB0\u5FC6\u4E0D\u4F1A\u8FD4\u56DE\u3002",
      properties: {
        query: { type: "string", description: "\u641C\u7D22\u5173\u952E\u8BCD\uFF1B\u7701\u7565\u65F6\u6309\u4F5C\u7528\u57DF\u5217\u51FA\u3002" },
        scope: { type: "string", enum: MEMORY_SCOPES, description: "\u9650\u5B9A\u4F5C\u7528\u57DF\u3002" },
        scopeId: { type: "string", description: "\u9650\u5B9A\u4F5C\u7528\u57DF\u5BF9\u8C61\u3002" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "\u8FD4\u56DE\u6761\u6570\uFF0C\u9ED8\u8BA4 8\uFF0C\u6700\u591A 20\u3002" }
      },
      action: "memory.search",
      render: (_args, value) => JSON.stringify(value)
    }),
    actionTool({
      name: MEMORY_SUGGEST_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u628A\u503C\u5F97\u4EE5\u540E\u8BB0\u4F4F\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u51B3\u7B56\u4FDD\u5B58\u4E3A\u5019\u9009\u8BB0\u5FC6\u3002\u5019\u9009\u4E0D\u4F1A\u53C2\u4E0E\u53EC\u56DE\uFF0C\u76F4\u5230\u7528\u6237\u5728\u8BB0\u5FC6\u9875\u786E\u8BA4\uFF1B\u91CD\u590D\u5019\u9009\u4F1A\u5408\u5E76\u3002\u4E0D\u8981\u4FDD\u5B58\u505A\u4E8B\u65B9\u6CD5\uFF08\u5C5E\u4E8E Skill\uFF09\u6216\u4E34\u65F6\u8FDB\u5EA6\u3002",
      properties: {
        kind: { type: "string", enum: MEMORY_KINDS, description: "\u8BB0\u5FC6\u7C7B\u578B\u3002" },
        scope: { type: "string", enum: MEMORY_SCOPES, description: "\u4F5C\u7528\u57DF\u3002" },
        scopeId: { type: "string", description: "\u975E global \u5FC5\u586B\uFF1ABot id\u3001Skill id \u6216\u9879\u76EE\u540D\u3002" },
        text: { type: "string", description: "\u5019\u9009\u8BB0\u5FC6\u5185\u5BB9\u3002" }
      },
      required: ["kind", "scope", "text"],
      action: "memory.suggest",
      render: (_args, value) => value?.created === false ? `\u5DF2\u6709\u76F8\u540C\u7684\u8BB0\u5FC6\u6216\u5019\u9009\uFF08${value?.entry?.id ?? "unknown"}\uFF09\uFF0C\u6CA1\u6709\u91CD\u590D\u521B\u5EFA\u3002` : `\u5DF2\u4FDD\u5B58\u5019\u9009\u8BB0\u5FC6\uFF08${value?.entry?.id ?? "unknown"}\uFF09\uFF0C\u7B49\u5F85\u7528\u6237\u5728\u8BB0\u5FC6\u9875\u786E\u8BA4 / \u5FFD\u7565\u3002`
    }),
    actionTool({
      name: MEMORY_FORGET_TOOL_NAME,
      description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u4EC5\u5728\u7528\u6237\u660E\u786E\u8981\u6C42\u5FD8\u6389\u6216\u5220\u9664\u67D0\u6761\u8BB0\u5FC6\u65F6\u8C03\u7528\u3002\u9700\u8981 memoryId\uFF1B\u53EF\u5148\u7528 snapshot \u6216\u641C\u7D22\u627E\u5230\u5B83\u3002\u5220\u9664\u540E\u4E0D\u4F1A\u53C2\u4E0E\u53EC\u56DE\u3002",
      properties: {
        memoryId: { type: "string", description: "\u8981\u5220\u9664\u7684\u8BB0\u5FC6 id\u3002" }
      },
      required: ["memoryId"],
      action: "memory.remove",
      render: (_args, value) => `\u5DF2\u5220\u9664\u8BB0\u5FC6 ${value?.deletedId ?? ""}\u3002`
    })
  ];
  const snapshotTool = {
    name: MAIN_SNAPSHOT_TOOL_NAME,
    description: "\u7531\u96D5\u9F99\u9601\u4E3B Bot \u8C03\u7528\uFF1A\u8BFB\u53D6\u6700\u65B0\u7684 Bot\u3001\u5E73\u53F0\u3001Skill \u76EE\u5F55\u3001\u4EFB\u52A1\u3001\u5F85\u786E\u8BA4\u5361\u3001\u6838\u5FC3\u8BB0\u5FC6\u4E0E\u5F85\u6574\u7406\u5019\u9009\u6570\u91CF\u3002\u5F00\u59CB\u65B0\u8BDD\u9898\u6216\u5904\u7406\u4EFB\u52A1\u524D\u5148\u8C03\u7528\uFF1B\u4EFB\u52A1\u548C\u786E\u8BA4\u72B6\u6001\u4EE5\u8FD9\u91CC\u8FD4\u56DE\u4E3A\u51C6\u3002",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    output: {
      schema: { type: "object", additionalProperties: true },
      render: (_args, value) => [{
        type: "text",
        text: JSON.stringify(value)
      }]
    },
    host: "independent",
    timeoutMs: 3e4,
    isConcurrencySafe: () => false,
    async execute(args, exec) {
      if (args === null || typeof args !== "object" || Array.isArray(args)) {
        throw new Error(`${MAIN_SNAPSHOT_TOOL_NAME} \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002`);
      }
      const sessionId = callingSessionId(exec);
      if (!sessionId) throw new Error("\u65E0\u6CD5\u8BC6\u522B\u5F53\u524D DSH \u4F1A\u8BDD\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u4E3B Bot \u72B6\u6001\u3002");
      const response = await engine.dispatch({ type: "main.job.status", payload: { mainSessionId: sessionId } });
      const snapshot = response.snapshot;
      const allMemories = snapshot.memories ?? [];
      return {
        main: snapshot.mainBot ? { sessionId: snapshot.mainBot.sessionId, model: snapshot.mainBot.model, agentPreset: snapshot.mainBot.agentPreset } : null,
        roles: snapshot.roles.map((role) => ({ id: role.id, name: role.name, description: role.description })),
        channels: snapshot.channels.map((channel) => ({ id: channel.id, name: channel.name, platform: channel.platform, format: channel.format })),
        skills: snapshot.skills.map((skill) => {
          const stable = skill.versions.find((version) => version.version === skill.stableVersion);
          return {
            id: skill.id,
            name: skill.name,
            slug: skill.slug,
            description: skill.description,
            stableVersion: skill.stableVersion,
            draftChanged: Boolean(stable && !skillFilesUnchanged(skill.draftFiles, stable.files))
          };
        }),
        jobs: snapshot.jobs,
        approvals: snapshot.approvals,
        memories: allMemories.filter((entry) => entry.status === "active" && entry.enabled && !entry.supersededBy),
        candidateMemoryCount: allMemories.filter((entry) => entry.status === "candidate" && !entry.supersededBy).length
      };
    }
  };
  return [snapshotTool, ...actionTools];
}
function skillFilesUnchanged(a, b) {
  if (a.length !== b.length) return false;
  const map = new Map(b.map((file) => [file.path, file.content]));
  return a.every((file) => map.get(file.path) === file.content);
}

// src/index.ts
var name = "creator-studio";
var inject = ["webServer", "tools"];
function defaultStudioRoot() {
  const profileDir = process.env.DSH_PROFILE_DIR;
  return profileDir ? path6.join(profileDir, "data", "creator-studio") : path6.join(os.homedir(), ".dsh", "creator-studio");
}
function configuredRoot(config) {
  return typeof config.studioRoot === "string" && config.studioRoot.trim() ? path6.resolve(config.studioRoot.trim()) : defaultStudioRoot();
}
function configuredPath(config) {
  const value = typeof config.apiPath === "string" ? config.apiPath.trim() : "";
  if (!value) return STUDIO_API_PREFIX;
  if (!value.startsWith("/")) throw new Error("creator-studio: apiPath must start with /");
  return value.replace(/\/+$/, "") || STUDIO_API_PREFIX;
}
function apply(ctx, rawConfig = {}) {
  const config = rawConfig && typeof rawConfig === "object" ? rawConfig : {};
  const get = (service) => typeof ctx.get === "function" ? ctx.get(service) : void 0;
  const agents = get("agents");
  const agentPresets = get("agentPresets");
  const agentDefaultModel = get("agentDefaultModel");
  const sessionTitle = get("sessionTitle");
  const attachments = createDshAttachmentBridge(get("attachments"));
  const rootDir = configuredRoot(config);
  const llm = createDshLlmBridge({ llm: get("llm"), modelController: get("modelController") });
  const engine = new StudioEngine({
    rootDir,
    llm,
    agentSessions: createDshAgentSessionBridge({ agents, agentPresets, agentDefaultModel, sessionTitle, attachments }, { rootDir }),
    execution: createDshExecutionBridge(agentPresets),
    attachments
  });
  const tools = get("tools");
  if (tools && typeof tools.register === "function") {
    tools.register(createSkillSaveTool(engine));
    tools.register(createBriefSaveTool(engine));
    tools.register(createExecutionCompleteTool(engine));
    for (const tool of createMainTools(engine)) tools.register(tool);
    for (const tool of createMediaTools({
      runtime: {
        credentials: get("credentials"),
        llm,
        workingDirectory: get("workingDirectory")
      }
    })) {
      tools.register(tool);
    }
  }
  const route = createStudioRoute(engine, configuredPath(config));
  return ctx.effect(() => ctx.webServer.register(route));
}
export {
  apply,
  defaultStudioRoot,
  inject,
  name
};

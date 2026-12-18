// src/index.ts
import os from "node:os";
import path4 from "node:path";

// src/shared/constants.ts
var STUDIO_API_PREFIX = "/creator-studio/api";
var DSH_ENVIRONMENT_ID = "dsh";
var BRIEF_SAVE_TOOL_NAME = "creator_studio_brief_save";
var SKILL_SAVE_TOOL_NAME = "creator_studio_skill_save";
var MAX_CREATION_ATTACHMENTS = 8;
var MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

// src/host/studio.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { mkdir as mkdir3, readFile, rename, writeFile as writeFile2 } from "node:fs/promises";
import path3 from "node:path";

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
  const text = skillMd.content.replace(/\r\n?/g, "\n");
  const lines = text.split("\n");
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
  files[0] = { path: SKILL_MD_PATH, content: text };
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
var EXECUTION_WORKSTYLE = [
  "## \u5DE5\u4F5C\u65B9\u5F0F",
  "- \u8FD9\u662F\u540C\u4E00\u6761\u4F1A\u8BDD\u91CC\u7684\u5B8C\u6574\u521B\u4F5C\u4EFB\u52A1\u3002\u8BF7\u5728\u672C\u6B21\u4F1A\u8BDD\u5185\u7AEF\u5230\u7AEF\u5B8C\u6210\uFF1A\u7406\u89E3\u4EFB\u52A1\u4E66 \u2192 \u67E5\u8BC1\u6216\u68B3\u7406\u6750\u6599 \u2192 \u5F62\u6210\u5224\u65AD \u2192 \u8D77\u8349 \u2192 \u6309\u6BCF\u4E2A\u6240\u9009\u6E20\u9053\u4EA7\u51FA\u7A3F\u4EF6 \u2192 \u81EA\u5BA1\u4E0E\u4FEE\u8BA2 \u2192 \u4EA4\u4ED8\u5E76\u7B49\u5F85\u6211\u786E\u8BA4\u3002\u4E0D\u8981\u8981\u6C42\u5207\u6362\u5230\u5176\u4ED6 Bot \u6216\u6D41\u7A0B\uFF0C\u4E5F\u4E0D\u8981\u53EA\u7ED9\u63D0\u7EB2\u6216\u8BA1\u5212\u3002",
  "- \u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u662F\u672C\u6B21\u6267\u884C\u7684\u4F9D\u636E\u3002\u5982\u679C\u53D1\u73B0\u5173\u952E\u4E8B\u5B9E\u7F3A\u5931\u3001\u5047\u8BBE\u4E0D\u6210\u7ACB\u6216\u4EFB\u52A1\u4E66\u6709\u51B2\u7A81\uFF0C\u8BF7\u660E\u786E\u6307\u51FA\u5E76\u7ED9\u51FA\u5904\u7406\u5EFA\u8BAE\uFF0C\u4E0D\u8981\u9ED8\u9ED8\u6539\u53D8\u65B9\u5411\u3002",
  "- \u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u6D4B\u5206\u5F00\u3002\u4E0D\u80FD\u8BC1\u5B9E\u7684\u5185\u5BB9\u660E\u786E\u5199\u6210\u5047\u8BBE\u6216\u5F85\u6838\u5B9E\u9879\uFF0C\u4E0D\u7F16\u9020\u6765\u6E90\u3001\u6570\u636E\u6216\u5F15\u6587\uFF1B\u5982\u9700\u67E5\u8BC1\uFF0C\u53EF\u4F7F\u7528\u5F53\u524D\u53EF\u7528\u7684\u5DE5\u5177\u3002",
  "- \u4E3A\u6BCF\u4E2A\u6240\u9009\u5E73\u53F0\u5206\u522B\u5199\u51FA\u53EF\u7528\u7684\u6210\u7A3F\uFF0C\u5E76\u9075\u5B88\u5BF9\u5E94\u5E73\u53F0\u7684\u4E0A\u4E0B\u6587\uFF1B\u53EF\u4EE5\u5171\u7528\u6838\u5FC3\u5224\u65AD\uFF0C\u4F46\u4E0D\u80FD\u53EA\u505A\u5220\u51CF\u6216\u7C98\u8D34\u3002",
  "- \u4EA4\u4ED8\u524D\u81EA\u5DF1\u5B8C\u6210\u4E00\u6B21\u5BA1\u6838\uFF1A\u68C0\u67E5\u6838\u5FC3\u5224\u65AD\u3001\u4E8B\u5B9E\u4E0E\u6765\u6E90\u3001\u903B\u8F91\u3001\u6E20\u9053\u9002\u914D\u3001\u6807\u9898\u4E0E\u5185\u5BB9\u662F\u5426\u4E00\u81F4\u3002\u53D1\u73B0\u95EE\u9898\u5148\u4FEE\u8BA2\u518D\u7ED9\u51FA\u6700\u7EC8\u7A3F\uFF1B\u7528\u7B80\u77ED\u51E0\u884C\u8BF4\u660E\u4F60\u5DF2\u6838\u5BF9\u7684\u4E8B\u9879\u548C\u4ECD\u9700\u6211\u786E\u8BA4\u7684\u53D6\u820D\u3002",
  "- \u6211\u4F1A\u7EE7\u7EED\u5728\u8FD9\u4E2A\u4F1A\u8BDD\u91CC\u53D1\u6D88\u606F\u8C03\u6574\u3002\u8BF7\u57FA\u4E8E\u524D\u6587\u548C\u5DF2\u6709\u7A3F\u4EF6\u7EE7\u7EED\u4FEE\u6539\uFF0C\u4FDD\u7559\u4ECD\u7136\u6709\u6548\u7684\u5185\u5BB9\uFF0C\u4E0D\u8981\u4ECE\u5934\u91CD\u505A\uFF1B\u6BCF\u8F6E\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\u3002\u6211\u786E\u8BA4\u540E\uFF0C\u5F53\u524D\u7248\u672C\u624D\u662F\u5B9A\u7A3F\u3002",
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
      "",
      "### \u5DE5\u4F5C\u65B9\u5F0F",
      "- \u4FE1\u606F\u591F\u5C31\u76F4\u63A5\u7ED9\u5B8C\u6574\u4EFB\u52A1\u4E66\uFF0C\u4E0D\u8981\u7528\u63D0\u95EE\u62D6\u5EF6\uFF1B\u53EA\u6709\u4F1A\u660E\u663E\u6539\u53D8\u65B9\u5411\u7684\u7F3A\u53E3\u624D\u5148\u95EE\u6700\u591A 2\u20133 \u4E2A\u5173\u952E\u95EE\u9898\u3002\u80FD\u7528\u6807\u6CE8\u5047\u8BBE\u7EE7\u7EED\u7684\uFF0C\u5C31\u5148\u7ED9\u51FA\u53EF\u6267\u884C\u7248\u672C\uFF0C\u5E76\u5728\u4EFB\u52A1\u4E66\u91CC\u70B9\u51FA\u5F85\u786E\u8BA4\u9879\u3002",
      "- \u6838\u5FC3\u5224\u65AD\u4E0E\u7ED3\u6784\u6210\u5F62\u540E\uFF0C\u7ACB\u523B\u8C03\u7528\u5DE5\u5177\u4FDD\u5B58\u4E00\u4EFD\u5B8C\u6574\u7248\u672C\uFF0C\u518D\u5728\u56DE\u590D\u91CC\u7B80\u77ED\u8BF4\u660E\uFF1B\u4E0D\u8981\u505C\u5728\u601D\u8003\u3001\u63D0\u7EB2\u6216\u672A\u4FDD\u5B58\u7684\u8349\u7A3F\u91CC\u3002",
      "- \u6211\u63D0\u51FA\u4FEE\u6539\u65F6\uFF0C\u8FD9\u662F\u5BF9\u540C\u4E00\u4EFD\u4EFB\u52A1\u4E66\u7684\u7F16\u8F91\uFF1A\u53EA\u6539\u76F8\u5173\u90E8\u5206\u5E76\u4FDD\u7559\u4ECD\u7136\u6210\u7ACB\u7684\u5185\u5BB9\uFF0C\u4E0D\u8981\u6BCF\u8F6E\u4ECE\u5934\u91CD\u5199\u3002\u6539\u597D\u540E\u5148\u8BF4\u660E\u6539\u4E86\u4EC0\u4E48\uFF0C\u518D\u91CD\u65B0\u4FDD\u5B58\u6574\u4EFD\u4EFB\u52A1\u4E66\u3002",
      "- \u7528\u7B80\u4F53\u4E2D\u6587\uFF0C\u50CF\u7ED9\u540C\u4E8B\u4EA4\u4EE3\u4E00\u9879\u771F\u6B63\u7684\u521B\u4F5C\u4EFB\u52A1\uFF1A\u5177\u4F53\u3001\u6709\u5224\u65AD\u3001\u53EF\u68C0\u67E5\u3002",
      "",
      "### \u4FDD\u5B58\u4EFB\u52A1\u4E66",
      `- \u8C03\u7528\u5DE5\u5177 \`${BRIEF_SAVE_TOOL_NAME}\`\uFF0C\u4F20\u5165 title\uFF08\u4E00\u884C\u660E\u786E\u7684\u5DE5\u4F5C\u6807\u9898\uFF0C\u80FD\u770B\u51FA\u4E3B\u9898\u4E0E\u5207\u5165\u89D2\u5EA6\uFF0C\u4E0D\u8981\u7528\u201C\u4EFB\u52A1\u4E66\u201D\u201C\u521B\u4F5C\u65B9\u6848\u201D\u8FD9\u7C7B\u6CDB\u6807\u9898\uFF09\u548C content\uFF08\u5B8C\u6574\u7684 Markdown \u6B63\u6587\uFF09\u3002`,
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
    `- \u4F7F\u7528 \`${BRIEF_SAVE_TOOL_NAME}\` \u4FDD\u5B58\u6216\u66F4\u65B0\u4EFB\u52A1\u4E66\uFF1B\u8FD9\u662F\u628A\u4EFB\u52A1\u4E66\u4EA4\u56DE\u96D5\u9F99\u9601\u7684\u552F\u4E00\u65B9\u5F0F\u3002`,
    "- \u5DE5\u5177\u8FD4\u56DE\u5931\u8D25\u65F6\u6309\u9519\u8BEF\u4FEE\u6B63\u5E76\u91CD\u8BD5\uFF0C\u4E0D\u8981\u5728\u672A\u6210\u529F\u65F6\u58F0\u79F0\u5DF2\u4FDD\u5B58\u3002",
    "- \u65E0\u8BBA\u662F\u5426\u5DF2\u4FDD\u5B58\uFF0C\u90FD\u660E\u786E\u544A\u8BC9\u7528\u6237\uFF1A\u4EFB\u52A1\u4E66\u9700\u8981\u56DE\u5230\u96D5\u9F99\u9601\u786E\u8BA4\u6216\u4FEE\u6539\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\uFF1B\u4E0D\u8981\u58F0\u79F0\u5DF2\u5F00\u59CB\u6267\u884C\uFF0C\u4E5F\u4E0D\u8981\u8F93\u51FA\u6700\u7EC8\u6210\u7A3F\u3002"
  ].join("\n");
}
function buildExecutionPrompt(input, options = {}) {
  const idea = input.idea.trim();
  return [
    `# \u5F00\u59CB\u6267\u884C

\u4E0B\u9762\u662F\u6211\u5728\u96D5\u9F99\u9601\u5DF2\u7ECF\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u3002\u8BF7\u76F4\u63A5\u6309\u7167\u4EFB\u52A1\u4E66\u5F00\u59CB\u521B\u4F5C\uFF0C\u4E0D\u8981\u518D\u91CD\u65B0\u4EA7\u51FA\u4EFB\u52A1\u4E66\uFF0C\u4E5F\u4E0D\u8981\u53EA\u7ED9\u63D0\u7EB2\u6216\u8BA1\u5212\u3002`,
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
function shorten(text, max = 24) {
  return text.length > max ? `${text.slice(0, max)}\u2026` : text;
}
function titleForBrief(role, idea) {
  const firstLine = idea.split(/\r?\n/).map((line) => line.trim()).find(Boolean) ?? "";
  return firstLine ? `${role.name} \xB7 \u4EFB\u52A1\u4E66 \xB7 ${shorten(firstLine)}` : `${role.name} \xB7 \u4EFB\u52A1\u4E66`;
}
function titleForExecution(role, title) {
  return `${role.name} \xB7 \u6267\u884C \xB7 ${shorten(title.trim())}`;
}
function createDshAgentSessionBridge(services, options) {
  const { agents, agentPresets, sessionTitle } = services;
  if (!agents || typeof agents.create !== "function" || !agentPresets || typeof agentPresets.resolve !== "function" || typeof agentPresets.mount !== "function") return null;
  const clock = options.now ?? Date.now;
  const live = /* @__PURE__ */ new Map();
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
    const requestedId = `creator-studio-${randomUUID()}`;
    const cwd = await makeWorkingDirectory(requestedId);
    let userText = input.userText;
    if (input.nativeUserText && input.nativeSkills?.length && presetSupportsNativeSkills(agentPresets, presetId) && await mountBotSkills(cwd, input.nativeSkills)) {
      userText = input.nativeUserText;
    }
    const content = await promptContent(userText, input.attachments);
    let handle = null;
    try {
      handle = await agents.create({
        sessionId: requestedId,
        meta: { cwd, agentPreset: presetId },
        agentOptions: { provider: input.provider, model: input.model },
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
      const requestedId = `creator-studio-${randomUUID()}`;
      const cwd = await makeWorkingDirectory(requestedId);
      let handle = null;
      try {
        handle = await agents.create({
          sessionId: requestedId,
          meta: { cwd, agentPreset: presetId },
          agentOptions: { provider: call.provider, model: call.model, ...call.maxTokens ? { maxTokens: call.maxTokens } : {} },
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
            const text = textOf(event.data?.message?.content);
            if (text.trim()) lastText = text;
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
        provider: call.provider,
        model: call.model,
        systemText: buildBriefSystemPrompt(),
        userText: buildBriefPrompt(call),
        ...call.skills.length ? { nativeUserText: buildBriefPrompt(call, { nativeSkills: true }), nativeSkills: call.skills } : {},
        title: titleForBrief(call.role, call.idea),
        attachments: call.attachments
      });
    },
    async launchExecution(call) {
      return launchNative({
        agentPreset: call.agentPreset,
        provider: call.provider,
        model: call.model,
        systemText: `\u4F60\u73B0\u5728\u662F\u96D5\u9F99\u9601\u7684\u9886\u57DF Bot\u300C${call.role.name}\u300D\uFF0C\u8D1F\u8D23\u6267\u884C\u5DF2\u786E\u8BA4\u7684\u4EFB\u52A1\u4E66\u3002\u8BF7\u4E25\u683C\u9075\u5FAA\u672C\u6B21\u7528\u6237\u6D88\u606F\u4E2D\u7684\u4EFB\u52A1\u4E66\u3001Bot \u8BBE\u5B9A\u3001\u5E73\u53F0\u4E0A\u4E0B\u6587\u4E0E\u5DE5\u4F5C\u65B9\u5F0F\uFF0C\u5E76\u4F7F\u7528\u672C\u6B21\u7ED1\u5B9A\u7684 Skill\uFF0C\u5728\u6574\u6761\u4F1A\u8BDD\u91CC\u6301\u7EED\u627F\u62C5\u521B\u4F5C\u3001\u81EA\u5BA1\u3001\u4FEE\u8BA2\u4E0E\u786E\u8BA4\uFF0C\u76F4\u5230\u7528\u6237\u786E\u8BA4\u5B9A\u7A3F\u3002`,
        userText: buildExecutionPrompt(call),
        ...call.skills.length ? { nativeUserText: buildExecutionPrompt(call, { nativeSkills: true }), nativeSkills: call.skills } : {},
        title: titleForExecution(call.role, call.brief.title),
        attachments: call.attachments
      });
    },
    async launchSkillAuthoring(call) {
      const instructions = buildSkillAuthoringSystemPrompt(call.skill);
      return launchNative({
        agentPreset: call.agentPreset,
        provider: call.provider,
        model: call.model,
        systemText: instructions,
        userText: `${buildSkillAuthoringPrompt({ ...call.skill ? { skill: call.skill } : {} })}

---

## Skill \u521B\u4F5C\u534F\u4F5C\u8BF4\u660E
${instructions}`,
        title: call.skill ? `Skill \u8FED\u4EE3 \xB7 ${call.skill.name}` : "\u65B0\u5EFA Skill"
      });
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
    version: 7,
    roles: builtinRoles(now),
    skills: builtinSkills(now),
    channels: builtinChannels(now),
    settings: { textModel: null },
    creations: [],
    creationDraft: null
  };
}

// src/host/studio.ts
var StudioError = class extends Error {
  code;
  constructor(message, code = "STUDIO_ERROR") {
    super(message);
    this.name = "StudioError";
    this.code = code;
  }
};
var clone = (value) => structuredClone(value);
var defaultMakeId = (prefix) => `${prefix}_${randomUUID2().replace(/-/g, "").slice(0, 12)}`;
var CHANNEL_COLORS = ["#F25F7A", "#4F6BED", "#0EA5A4", "#D97706", "#7C5CFF", "#8B5CF6"];
var SKILL_COLORS = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6"];
var MAX_CREATIONS = 100;
function record(value) {
  return value && typeof value === "object" ? value : {};
}
function asText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}
function clip(value, max) {
  return value.length > max ? value.slice(0, max).trim() : value;
}
function requiredText(value, label) {
  const text = asText(value).trim();
  if (!text) throw new StudioError(`${label}\u4E0D\u80FD\u4E3A\u7A7A\u3002`, "VALIDATION_ERROR");
  return text;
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
function validRole(value) {
  const item = recordShape(value);
  if (!item) return false;
  const execution = recordShape(item.execution);
  return typeof item.id === "string" && typeof item.name === "string" && typeof item.description === "string" && typeof item.instructions === "string" && Array.isArray(item.skillIds) && item.skillIds.every((id) => typeof id === "string") && typeof item.revision === "number" && typeof item.updatedAt === "string" && Boolean(execution) && typeof execution.environmentId === "string" && (execution.agentId === null || typeof execution.agentId === "string");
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
function isStudioData(value) {
  const item = recordShape(value);
  if (!item) return false;
  const settings = recordShape(item.settings);
  const textModel = settings && settings.textModel !== null ? recordShape(settings.textModel) : null;
  return item.version === 7 && Array.isArray(item.roles) && item.roles.every(validRole) && Array.isArray(item.skills) && item.skills.every(validSkill) && Array.isArray(item.channels) && item.channels.every(validChannel) && Array.isArray(item.creations) && item.creations.every(validCreation) && (item.creationDraft === null || validCreationDraft(item.creationDraft)) && Boolean(settings) && (settings.textModel === null || Boolean(textModel) && typeof textModel.provider === "string" && typeof textModel.model === "string" && typeof textModel.label === "string");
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
var StudioEngine = class {
  rootDir;
  stateFile;
  clock;
  makeId;
  llm;
  agentSessions;
  execution;
  attachmentStore;
  data = null;
  initPromise = null;
  pending = Promise.resolve();
  constructor(options) {
    this.rootDir = options.rootDir;
    this.stateFile = path3.join(options.rootDir, "studio.json");
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.execution = options.execution ?? null;
    this.attachmentStore = options.attachments ?? null;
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
    await mkdir3(this.rootDir, { recursive: true });
    try {
      const raw = await readFile(this.stateFile, "utf8");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError("\u672C\u5730\u6570\u636E\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", "CORRUPT_STATE");
      }
      if (!isStudioData(parsed)) throw new StudioError("\u672C\u5730\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u4E0D\u53D7\u652F\u6301\uFF0C\u8BF7\u5907\u4EFD\u540E\u91CD\u7F6E\u6570\u636E\u3002", "CORRUPT_STATE");
      this.data = parsed;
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
  async persist(data) {
    await mkdir3(this.rootDir, { recursive: true });
    const temp = `${this.stateFile}.${process.pid}.tmp`;
    await writeFile2(temp, `${JSON.stringify(data, null, 2)}
`, "utf8");
    await rename(temp, this.stateFile);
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
    return { ...clone(data), executionCatalog: await this.executionCatalog() };
  }
  async snapshot() {
    await this.init();
    await this.pending;
    return this.view(this.data);
  }
  async dispatch(action) {
    return this.enqueue(async () => {
      await this.init();
      const next = clone(this.data);
      const result = await this.applyAction(next, action.type, record(action.payload));
      await this.persist(next);
      this.data = next;
      return { snapshot: await this.view(next), result: result === void 0 ? null : result };
    });
  }
  skill(data, payload) {
    const id = requiredText(payload.skillId ?? payload.id, "Skill ID");
    const skill = data.skills.find((item) => item.id === id);
    if (!skill) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Skill\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return skill;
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
      case "model.text.save":
        return this.saveTextModel(data, payload);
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
      default:
        throw new StudioError(`\u672A\u77E5\u64CD\u4F5C\uFF1A${type}`, "UNKNOWN_ACTION");
    }
  }
  async modelCatalog() {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }
  saveTextModel(data, payload) {
    const provider = requiredText(payload.provider, "\u6A21\u578B\u670D\u52A1");
    const model = requiredText(payload.model, "\u6A21\u578B");
    const label = clip(asText(payload.label).trim() || model, 100);
    const textModel = { provider, model, label };
    data.settings.textModel = textModel;
    return { textModel };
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
    return { draft: clone(draft) };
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
          image: clone(ref)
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
          file: clone(ref)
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
    return { attachmentId: attachment.id, attachment: clone(attachment) };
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
      attachments: clone(creation.attachments ?? []),
      createdAt: now,
      updatedAt: now
    };
    data.creationDraft = draft;
    return { creationId: creation.id, draft: clone(draft) };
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
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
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
    const rawExecution = record(payload.execution);
    if (payload.execution !== void 0) {
      const environmentId = asText(rawExecution.environmentId, DSH_ENVIRONMENT_ID).trim() || DSH_ENVIRONMENT_ID;
      if (environmentId !== DSH_ENVIRONMENT_ID) throw new StudioError("\u5F53\u524D\u53EA\u652F\u6301 DSH \u6267\u884C\u73AF\u5883\u3002", "VALIDATION_ERROR");
      const agentId = asText(rawExecution.agentId).trim() || null;
      if (agentId && agentId.length > 120) throw new StudioError("Agent \u6807\u8BC6\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
      role.execution = { environmentId, agentId };
    }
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
  publishSkill(data, payload) {
    const skill = this.skill(data, payload);
    const now = this.now();
    const stable = skill.versions.find((version) => version.version === skill.stableVersion);
    if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\uFF0C\u65E0\u6CD5\u53D1\u5E03\u3002", "CORRUPT_STATE");
    const files = clone(skill.draftFiles);
    if (!files.length) throw new StudioError("Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (skillFilesEqual(files, stable.files)) throw new StudioError("\u8349\u7A3F\u4E0E stable \u6CA1\u6709\u5DEE\u5F02\uFF0C\u65E0\u9700\u53D1\u5E03\u3002", "INVALID_STATE");
    const nextVersion = Math.max(...skill.versions.map((version) => version.version)) + 1;
    skill.versions.push({ version: nextVersion, files, note: asText(payload.note).trim() || "\u53D1\u5E03\u65B0\u7248\u672C", createdAt: now });
    skill.stableVersion = nextVersion;
    skill.stableHistory.push(nextVersion);
    skill.draftFiles = clone(files);
    skill.updatedAt = now;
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
    skill.draftFiles = clone(version.files);
    skill.updatedAt = this.now();
    return { skillId: skill.id, version: previous };
  }
  deleteSkill(data, payload) {
    const skill = this.skill(data, payload);
    const bound = data.roles.find((role) => role.skillIds.includes(skill.id));
    if (bound) throw new StudioError(`Skill \u4ECD\u88AB Bot\u300C${bound.name}\u300D\u4F7F\u7528\uFF0C\u8BF7\u5148\u89E3\u7ED1\u540E\u518D\u5220\u9664\u3002`, "INVALID_STATE");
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
      existing.draftFiles = clone(prepared.files);
      existing.description = prepared.description;
      existing.updatedAt = now;
      if (skillFilesEqual(stable.files, prepared.files)) {
        return { skillId: existing.id, created: false, updated: false, version: existing.stableVersion, slug: existing.slug };
      }
      const nextVersion = Math.max(...existing.versions.map((version) => version.version)) + 1;
      existing.versions.push({ version: nextVersion, files: clone(prepared.files), note: "\u901A\u8FC7\u4E0A\u4F20\u66F4\u65B0", createdAt: now });
      existing.stableVersion = nextVersion;
      existing.stableHistory.push(nextVersion);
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
      draftFiles: clone(prepared.files),
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, files: clone(prepared.files), note: "\u901A\u8FC7\u4E0A\u4F20\u521B\u5EFA", createdAt: now }],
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
      versions: [{ version: 1, files: clone(prepared.files), note: "\u7531 Agent \u521B\u5EFA", createdAt: now }],
      updatedAt: now
    };
    data.skills.unshift(skill);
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
    const selection = _data.settings.textModel;
    if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9\u6587\u672C\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u914D\u7F6E\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
    if (!this.agentSessions) throw new StudioError("DSH Agent Session \u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u8FD0\u884C\u73AF\u5883\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
    const judgeEnabled = payload.judge !== false;
    const criteria = clip(asText(payload.criteria).trim() || "\u76EE\u6807\u8FBE\u6210\u3001\u6E05\u6670\u5EA6\u3001\u53EF\u6267\u884C\u6027\u3001\u4E0E Skill \u7EA6\u675F\u7684\u4E00\u81F4\u6027", 1500);
    const call = (taskKind, system, user) => this.agentSessions.run({
      task: taskKind,
      agentPreset: null,
      provider: selection.provider,
      model: selection.model,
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
        const parsed = record(parseJsonObject(judgeResult.text));
        const winner = asText(parsed.winner).trim();
        if (!["A", "B", "tie"].includes(winner)) throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684 winner\uFF08A / B / tie\uFF09\u3002", "MODEL_OUTPUT_INVALID");
        const scoreA = Number(record(parsed.scores).A);
        const scoreB = Number(record(parsed.scores).B);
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
  sessionSetup(data) {
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9\u6587\u672C\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u914D\u7F6E\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
    if (!this.agentSessions) throw new StudioError("DSH \u4F1A\u8BDD\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u8FD0\u884C\u73AF\u5883\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
    return { selection, sessions: this.agentSessions };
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
      attachments.push(clone(attachment));
    }
    const { selection, sessions } = this.sessionSetup(data);
    let result;
    try {
      result = await sessions.launchBrief({
        idea,
        role,
        skills: this.roleSkills(data, role),
        channels,
        attachments: clone(attachments),
        provider: selection.provider,
        model: selection.model,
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
      attachments: clone(attachments),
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
  submitBrief(data, payload) {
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
    const { selection, sessions } = this.sessionSetup(data);
    let result;
    try {
      result = await sessions.launchExecution({
        idea: creation.idea,
        brief: { title, content },
        role,
        skills: this.roleSkills(data, role),
        channels,
        attachments: clone(creation.attachments ?? []),
        provider: selection.provider,
        model: selection.model,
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
    return { creationId: creation.id, sessionId: creation.executionSessionId };
  }
  async startSkillAuthoring(data, payload) {
    const skillId = asText(payload.skillId ?? payload.id).trim();
    const skill = skillId ? this.skill(data, { skillId }) : void 0;
    const { selection, sessions } = this.sessionSetup(data);
    try {
      const result = await sessions.launchSkillAuthoring({
        ...skill ? { skill } : {},
        provider: selection.provider,
        model: selection.model,
        agentPreset: null
      });
      return { sessionId: result.sessionId, ...skill ? { skillId: skill.id } : {} };
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u542F\u52A8 Skill \u521B\u4F5C\u4F1A\u8BDD\u5931\u8D25\uFF1A${error.message}`, "MODEL_ERROR");
    }
  }
};
function errorMessage2(error) {
  return error instanceof Error ? error.message : String(error);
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
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", String(Buffer.byteLength(text, "utf8")));
  if (extraHeaders) {
    for (const [name2, value] of Object.entries(extraHeaders)) res.setHeader(name2, value);
  }
  res.end(text);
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
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) throw new HttpError(400, "INVALID_JSON", "\u8BF7\u6C42\u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002");
  let parsed;
  try {
    parsed = JSON.parse(text);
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
function createStudioRoute(engine, path5 = STUDIO_API_PREFIX) {
  return { kind: "prefix", path: path5, auth: "required", handler: createStudioHandler(engine) };
}

// src/host/llm.ts
function normalizeCatalog(raw) {
  const groups = Array.isArray(raw?.groups) ? raw.groups : [];
  const providers = groups.map((group) => ({
    id: String(group?.id ?? ""),
    name: String(group?.name ?? group?.id ?? "\u6A21\u578B\u670D\u52A1"),
    models: Array.isArray(group?.models) ? group.models.map((model) => ({ id: String(model?.id ?? ""), name: String(model?.name ?? model?.id ?? "") })).filter((model) => model.id) : []
  })).filter((provider) => provider.id);
  const rawDefault = raw?.default;
  const defaultValue = rawDefault && typeof rawDefault.provider === "string" && typeof rawDefault.model === "string" ? { provider: rawDefault.provider, model: rawDefault.model } : null;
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
              models: (Array.isArray(models) ? models : []).map((model) => ({
                id: String(model?.id ?? ""),
                name: String(model?.name ?? model?.id ?? "")
              })).filter((model) => model.id)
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
    async execute(args) {
      if (!args || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("creator_studio_skill_save \u9700\u8981\u4E00\u4E2A\u5BF9\u8C61\u53C2\u6570\u3002");
      }
      const payload = args;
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

// src/index.ts
var name = "creator-studio";
var inject = ["webServer", "tools"];
function defaultStudioRoot() {
  const profileDir = process.env.DSH_PROFILE_DIR;
  return profileDir ? path4.join(profileDir, "data", "creator-studio") : path4.join(os.homedir(), ".dsh", "creator-studio");
}
function configuredRoot(config) {
  return typeof config.studioRoot === "string" && config.studioRoot.trim() ? path4.resolve(config.studioRoot.trim()) : defaultStudioRoot();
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
  const sessionTitle = get("sessionTitle");
  const attachments = createDshAttachmentBridge(get("attachments"));
  const rootDir = configuredRoot(config);
  const engine = new StudioEngine({
    rootDir,
    llm: createDshLlmBridge({ llm: get("llm"), modelController: get("modelController") }),
    agentSessions: createDshAgentSessionBridge({ agents, agentPresets, sessionTitle, attachments }, { rootDir }),
    execution: createDshExecutionBridge(agentPresets),
    attachments
  });
  const tools = get("tools");
  if (tools && typeof tools.register === "function") {
    tools.register(createSkillSaveTool(engine));
    tools.register(createBriefSaveTool(engine));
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

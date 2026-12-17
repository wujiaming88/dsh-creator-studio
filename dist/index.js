// src/index.ts
import os from "node:os";
import path3 from "node:path";

// src/shared/constants.ts
var STUDIO_API_PREFIX = "/creator-studio/api";
var DSH_ENVIRONMENT_ID = "dsh";

// src/host/studio.ts
import { createHash, randomUUID as randomUUID2 } from "node:crypto";
import { mkdir as mkdir2, readFile, rename, writeFile } from "node:fs/promises";
import path2 from "node:path";

// src/host/generator.ts
var BANNED_PATTERN = /全网第一|绝对有效|100%|保证有效|最有效/;
function clip(text, max) {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  if (max <= 0) return "";
  return `${chars.slice(0, max - 1).join("")}\u2026`;
}
function firstSentence(text, max = 80) {
  const normalized = text.replace(/\s+/g, " ").trim();
  const sentence = normalized.split(/[。！？!?.\n]/)[0]?.trim() || normalized;
  return clip(sentence, max);
}
function thesisFor(title, brief) {
  const lead = firstSentence(brief, 58);
  if (lead) return lead;
  return `\u628A\u300C${clip(title, 28)}\u300D\u4ECE\u201C\u542C\u8D77\u6765\u6709\u9053\u7406\u201D\u63A8\u8FDB\u5230\u201C\u4ECA\u5929\u5C31\u80FD\u8BD5\u4E00\u6B21\u201D\u3002`;
}
function hashtagsFor(channelId) {
  if (channelId === "xiaohongshu") return ["#\u5185\u5BB9\u521B\u4F5C", "#AI\u5DE5\u4F5C\u6D41", "#\u6548\u7387\u5DE5\u5177"];
  if (channelId === "x") return ["#CreatorEconomy", "#Workflow"];
  return [];
}
function sourceCards(brief, makeId) {
  const urls = brief.match(/https?:\/\/[^\s)）]+/g) ?? [];
  const cards = urls.slice(0, 3).map((url, index) => ({
    id: makeId("src"),
    title: `\u9879\u76EE\u7B80\u62A5\u4E2D\u7684\u53C2\u8003\u94FE\u63A5 ${index + 1}`,
    note: "\u6765\u81EA\u9879\u76EE\u7B80\u62A5\uFF0C\u5BFC\u51FA\u524D\u8BF7\u4EBA\u5DE5\u6838\u5B9E\u539F\u59CB\u6765\u6E90\u3002",
    url
  }));
  cards.push({
    id: makeId("src"),
    title: "\u9879\u76EE\u7B80\u62A5",
    note: firstSentence(brief, 90) || "\u7531\u521B\u4F5C\u8005\u63D0\u4F9B\u7684\u9009\u9898\u80CC\u666F\u3002"
  });
  return cards;
}
function buildContent(input) {
  const topic = clip(input.title.trim() || "\u672A\u547D\u540D\u9009\u9898", 48);
  const brief = input.brief.trim() || `\u56F4\u7ED5\u300C${topic}\u300D\u628A\u6838\u5FC3\u5224\u65AD\u3001\u4F9D\u636E\u548C\u4E0B\u4E00\u6B65\u52A8\u4F5C\u8BB2\u6E05\u695A\u3002`;
  const thesis = thesisFor(topic, input.angle.trim() || brief);
  const lead = firstSentence(brief, 92);
  const opening = lead && lead !== thesis ? `\u5148\u628A\u80CC\u666F\u8BF4\u6E05\u695A\uFF1A${lead}` : `\u56F4\u7ED5\u300C${topic}\u300D\uFF0C\u5148\u628A\u95EE\u9898\u653E\u56DE\u5177\u4F53\u573A\u666F\u3002`;
  const master = {
    thesis,
    body: [
      opening,
      "\u53EF\u4EE5\u4ECE\u4E09\u4E2A\u95EE\u9898\u5F00\u59CB\u62C6\uFF1A",
      "01. \u573A\u666F\uFF1A\u8FD9\u9879\u53D8\u5316\u5177\u4F53\u53D1\u751F\u5728\u8C01\u8EAB\u4E0A\uFF0C\u89E3\u51B3\u54EA\u4E00\u4E2A\u771F\u5B9E\u95EE\u9898\uFF1F",
      "02. \u65B9\u6CD5\uFF1A\u628A\u8FC7\u7A0B\u5199\u6E05\u695A\uFF0C\u8BA9\u8BFB\u8005\u80FD\u590D\u7528\uFF0C\u800C\u4E0D\u662F\u53EA\u8BB0\u4F4F\u4E00\u4E2A\u6F02\u4EAE\u7684\u7ED3\u8BBA\u3002",
      "03. \u9A8C\u8BC1\uFF1A\u7528\u4E00\u6B21\u5C0F\u89C4\u6A21\u8BD5\u8DD1\uFF0C\u68C0\u67E5\u5B83\u662F\u5426\u771F\u7684\u8282\u7701\u65F6\u95F4\u6216\u63D0\u9AD8\u8D28\u91CF\u3002",
      `\u5982\u679C\u53EA\u5E26\u8D70\u4E00\u53E5\u8BDD\uFF1A${thesis}`,
      "\u73B0\u5728\uFF0C\u6311\u4E00\u4E2A\u4ECA\u5929\u5C31\u80FD\u5F00\u59CB\u7684\u5C0F\u52A8\u4F5C\uFF0C\u628A\u5224\u65AD\u4EA4\u7ED9\u771F\u5B9E\u53CD\u9988\u3002"
    ].join("\n\n"),
    sources: sourceCards(brief, input.makeId),
    updatedAt: input.now
  };
  const variants = input.channelIds.map((channelId) => {
    const hashtags = hashtagsFor(channelId);
    let title = topic;
    let body;
    if (channelId === "xiaohongshu") {
      title = topic;
      body = [
        `\u6700\u8FD1\u5728\u590D\u76D8\u300C${topic}\u300D\uFF0C\u628A\u53EF\u4EE5\u5E26\u8D70\u7684 3 \u70B9\u653E\u5728\u8FD9\u91CC\u3002`,
        "",
        `01\uFF5C\u5148\u786E\u8BA4\u573A\u666F\uFF1A\u4E0D\u8FFD\u7740\u70ED\u8BCD\u8DD1\uFF0C\u5148\u627E\u5230\u771F\u5B9E\u7684\u4EBA\u4E0E\u95EE\u9898\u3002`,
        `02\uFF5C\u518D\u62C6\u65B9\u6CD5\uFF1A${clip(thesis, 50)}`,
        "03\uFF5C\u505A\u4E00\u6B21\u5C0F\u9A8C\u8BC1\uFF1A\u628A\u52A8\u4F5C\u7F29\u5C0F\u5230\u4ECA\u5929\u5C31\u80FD\u5B8C\u6210\uFF0C\u518D\u51B3\u5B9A\u8981\u4E0D\u8981\u653E\u5927\u3002",
        "",
        `\u6211\u7684\u5224\u65AD\uFF1A${lead}`,
        "",
        "\u4F60\u51C6\u5907\u5148\u8BD5\u54EA\u4E00\u6B65\uFF1F\u8BC4\u8BBA\u533A\u804A\u804A\u3002"
      ].join("\n");
    } else if (channelId === "x") {
      title = topic;
      body = [
        `1/ ${clip(thesis, 55)}`,
        "2/ \u5148\u8FA8\u8BA4\u573A\u666F\uFF0C\u518D\u8C08\u5DE5\u5177\u4E0E\u6D41\u7A0B\u3002",
        "3/ \u628A\u65B9\u6CD5\u62C6\u6210\u53EF\u4EE5\u590D\u7528\u7684\u6B65\u9AA4\uFF0C\u800C\u4E0D\u662F\u4E00\u6B21\u6027\u7684\u6280\u5DE7\u3002",
        "4/ \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\uFF0C\u800C\u4E0D\u662F\u7B49\u5F85\u4E00\u4E2A\u5B8C\u7F8E\u65B9\u6848\u3002",
        "",
        "\u4F60\u6B63\u5728\u89E3\u51B3\u54EA\u4E00\u6B65\uFF1F"
      ].join("\n");
    } else if (channelId === "bilibili") {
      title = `\u3010\u6DF1\u5EA6\u62C6\u89E3\u3011${topic}`;
      body = [
        `\u3010\u5F00\u573A\u3011\u5982\u679C\u628A\u300C${topic}\u300D\u53EA\u5F53\u6210\u4E00\u4E2A\u70ED\u8BCD\uFF0C\u6211\u4EEC\u5F88\u5BB9\u6613\u9519\u8FC7\u5B83\u771F\u6B63\u6539\u53D8\u7684\u5DE5\u4F5C\u65B9\u5F0F\u3002`,
        `\u3010\u95EE\u9898\u3011${lead}`,
        `\u3010\u62C6\u89E3\u3011\u7B2C\u4E00\u5C42\uFF0C\u5148\u770B\u573A\u666F\u4E0E\u7EA6\u675F\uFF1B\u7B2C\u4E8C\u5C42\uFF0C\u770B\u65B9\u6CD5\u80FD\u5426\u590D\u7528\u5230\u4E0B\u4E00\u5929\uFF1B\u7B2C\u4E09\u5C42\uFF0C\u7528\u884C\u52A8\u9A8C\u8BC1\u5224\u65AD\uFF0C\u800C\u4E0D\u662F\u7528\u60C5\u7EEA\u8BC1\u660E\u7ACB\u573A\u3002${thesis}`,
        "\u3010\u884C\u52A8\u6E05\u5355\u3011\u5199\u4E0B\u4F60\u6B63\u5728\u5904\u7406\u7684\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1\uFF0C\u6311\u51FA\u4E00\u5904\u6700\u8017\u65F6\u7684\u73AF\u8282\uFF0C\u7528\u4E00\u6B21\u5C0F\u5B9E\u9A8C\u66FF\u6362\u5B83\uFF0C\u5E76\u8BB0\u5F55\u5F00\u59CB\u524D\u540E\u7684\u65F6\u95F4\u4E0E\u7ED3\u679C\u3002",
        "\u3010\u7ED3\u5C3E\u3011\u628A\u8FD9\u671F\u5185\u5BB9\u8F6C\u7ED9\u4F60\u7684\u534F\u4F5C\u4F19\u4F34\uFF0C\u4E00\u8D77\u8BD5\u8BD5\u8FD9\u4E00\u4E2A\u5C0F\u52A8\u4F5C\u3002"
      ].join("\n");
    } else {
      title = topic;
      body = `${lead}

${thesis}

01. \u5148\u770B\u771F\u5B9E\u573A\u666F\u3002
02. \u518D\u62C6\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u3002
03. \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\u5224\u65AD\u3002`;
    }
    return {
      id: input.makeId("var"),
      channelId,
      title,
      body,
      hashtags,
      updatedAt: input.now
    };
  });
  return { master, variants };
}
function evaluateProject(project, channels, now) {
  const issues = [];
  const pushIssue = (level, code, message, suggestion, channelId) => {
    issues.push({
      id: `${level}-${code}-${channelId ?? "master"}-${issues.length + 1}`,
      level,
      code,
      message,
      suggestion,
      ...channelId ? { channelId } : {}
    });
  };
  if (!project.channelIds.length) {
    pushIssue("error", "missing_channels", "\u8FD8\u6CA1\u6709\u9009\u62E9\u53D1\u5E03\u6E20\u9053", "\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u6E20\u9053\uFF0C\u518D\u751F\u6210\u6E20\u9053\u7A3F\u3002");
  }
  if (!project.master.thesis.trim()) {
    pushIssue("error", "missing_thesis", "\u6BCD\u7A3F\u7F3A\u5C11\u6838\u5FC3\u5224\u65AD", "\u7528\u4E00\u53E5\u8BDD\u5199\u6E05\u695A\u8FD9\u7BC7\u5185\u5BB9\u60F3\u8BA9\u8BFB\u8005\u8BB0\u4F4F\u4EC0\u4E48\u3002");
  }
  if (!project.master.body.trim()) {
    pushIssue("error", "empty_master", "\u6BCD\u7A3F\u6B63\u6587\u4E3A\u7A7A", "\u5148\u8865\u5145\u8BBA\u70B9\u3001\u4F9D\u636E\u4E0E\u884C\u52A8\u5EFA\u8BAE\u3002");
  }
  for (const channelId of project.channelIds) {
    const channel = channels.find((item) => item.id === channelId);
    const variant = project.variants.find((item) => item.channelId === channelId);
    if (!channel) {
      pushIssue("error", "unknown_channel", `\u6E20\u9053 ${channelId} \u5C1A\u672A\u914D\u7F6E`, "\u5728\u6E20\u9053\u914D\u7F6E\u4E2D\u542F\u7528\u8BE5\u6E20\u9053\uFF0C\u6216\u79FB\u9664\u5B83\u3002", channelId);
      continue;
    }
    if (!variant) {
      pushIssue("error", "missing_variant", `\u7F3A\u5C11\u300C${channel.name}\u300D\u6E20\u9053\u7A3F`, "\u91CD\u65B0\u751F\u6210\uFF0C\u6216\u4E3A\u8FD9\u4E2A\u6E20\u9053\u8865\u4E00\u7BC7\u7A3F\u3002", channelId);
      continue;
    }
    if (variant.stale) {
      pushIssue("error", "stale_variant", `\u300C${channel.name}\u300D\u6E20\u9053\u7A3F\u57FA\u4E8E\u65E7\u6BCD\u7A3F`, "\u6BCD\u7A3F\u5DF2\u4FEE\u6539\uFF0C\u91CD\u65B0\u751F\u6210\u8FD9\u4E2A\u6E20\u9053\u7A3F\u540E\u518D\u786E\u8BA4\u3002", channelId);
    }
    const title = variant.title.trim();
    const body = variant.body.trim();
    if (!title) pushIssue("error", "missing_title", `\u300C${channel.name}\u300D\u7F3A\u5C11\u6807\u9898`, "\u8865\u4E00\u4E2A\u5177\u4F53\u3001\u53EF\u8BFB\u7684\u6807\u9898\u3002", channelId);
    if (!body) pushIssue("error", "empty_variant", `\u300C${channel.name}\u300D\u6B63\u6587\u4E3A\u7A7A`, "\u8865\u5145\u6B63\u6587\u540E\u518D\u9001\u5BA1\u3002", channelId);
    if (BANNED_PATTERN.test(`${title}
${body}`)) {
      pushIssue(
        "warning",
        "absolute_claim",
        `\u300C${channel.name}\u300D\u51FA\u73B0\u7EDD\u5BF9\u5316\u8868\u8FBE`,
        "\u5EFA\u8BAE\u6539\u6210\u6709\u6761\u4EF6\u7684\u5224\u65AD\uFF0C\u6216\u8865\u5145\u53EF\u6838\u5B9E\u7684\u4F9D\u636E\u3002",
        channelId
      );
    }
  }
  if (!project.master.sources.length) {
    pushIssue("warning", "no_sources", "\u6BCD\u7A3F\u8FD8\u6CA1\u6709\u6765\u6E90\u5361", "\u81F3\u5C11\u8BB0\u5F55\u4E00\u6761\u6765\u6E90\u6216\u660E\u786E\u6807\u6CE8\u4E3A\u4E2A\u4EBA\u89C2\u70B9\u3002");
  }
  const errors = issues.filter((issue) => issue.level === "error").length;
  const warnings = issues.length - errors;
  const score = Math.max(0, 100 - errors * 25 - warnings * 5);
  const summary = errors ? `\u53D1\u73B0 ${errors} \u4E2A\u786C\u95EE\u9898${warnings ? `\u3001${warnings} \u4E2A\u63D0\u9192` : ""}\u3002\u4FEE\u6539\u540E\u91CD\u65B0\u5BA1\u7A3F\u3002` : warnings ? `\u786C\u95EE\u9898\u5DF2\u6E05\u96F6\uFF0C\u8FD8\u6709 ${warnings} \u4E2A\u63D0\u9192\uFF0C\u53EF\u4EE5\u8FDB\u5165\u4EBA\u5DE5\u786E\u8BA4\u3002` : "\u5168\u90E8\u68C0\u67E5\u901A\u8FC7\uFF0C\u53EF\u4EE5\u8FDB\u5165\u4EBA\u5DE5\u786E\u8BA4\u3002";
  return { issues, reviewedAt: now, summary, score };
}
function countErrors(review) {
  return review?.issues.filter((issue) => issue.level === "error").length ?? 0;
}
function countWarnings(review) {
  return review?.issues.filter((issue) => issue.level === "warning").length ?? 0;
}

// src/host/llm.ts
var LlmCallError = class extends Error {
  code;
  constructor(message, code = "LLM_ERROR") {
    super(message);
    this.name = "LlmCallError";
    this.code = code;
  }
};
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
            return { available: true, providers: [], default: null, failures: [{ id: "catalog", name: "\u6A21\u578B\u76EE\u5F55", message: errorMessage(error) }] };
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
            failures.push({ id, name: String(raw?.name ?? id), message: errorMessage(error) });
          }
        }
      } catch (error) {
        failures.push({ id: "catalog", name: "\u6A21\u578B\u76EE\u5F55", message: errorMessage(error) });
      }
      return { available: true, providers, default: null, failures };
    }
  };
}
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

// src/host/model-generation.ts
function stableSkillContent(skill) {
  const stable = skill.versions.find((version) => version.version === skill.stableVersion);
  return (stable?.content ?? skill.draft ?? "").trim();
}
function stepContext(input, kind) {
  const step = input.workflow.steps.find((item) => item.kind === kind);
  const role = step?.roleId ? input.roles.find((item) => item.id === step.roleId) : void 0;
  const skills = role ? role.skillIds.map((id) => input.skills.find((skill) => skill.id === id)).filter((skill) => Boolean(skill)) : [];
  return { step, role, skills };
}
function roleContext(input, kind) {
  const context = stepContext(input, kind);
  const { step, role, skills } = context;
  const parts = [
    `\u4F60\u662F\u96D5\u9F99\u9601\u5DE5\u4F5C\u6D41\u300C${input.workflow.name}\u300D\u4E2D\u7684${role ? `\u300C${role.name}\u300D\u5C97\u4F4D` : "\u81EA\u52A8\u6B65\u9AA4"}\u3002\u8FD9\u662F\u4E00\u6B21\u771F\u5B9E\u7684 DSH Agent Session\uFF1B\u8BF7\u6309\u4E0B\u9762\u7684\u804C\u8D23\u3001Skill \u548C\u6B65\u9AA4\u8981\u6C42\u5B8C\u6210\u5DE5\u4F5C\u3002`,
    role?.instructions?.trim() ? `## \u804C\u8D23\u4E0E\u5B9A\u4F4D
${role.instructions.trim()}` : "## \u804C\u8D23\u4E0E\u5B9A\u4F4D\n\u6309\u672C\u6B65\u9AA4\u8981\u6C42\u5B8C\u6210\u5DE5\u4F5C\u3002",
    step?.instruction?.trim() ? `## \u672C\u6B65\u9AA4\u8981\u6C42
${step.instruction.trim()}` : ""
  ];
  for (const skill of skills) {
    const content = stableSkillContent(skill);
    if (content) parts.push(`## \u7ED1\u5B9A Skill\uFF1A${skill.name}\uFF08stable v${skill.stableVersion}\uFF09
${clip(content, 3200)}`);
  }
  return { context, system: parts.join("\n\n") };
}
function channelContext(channels, channelIds) {
  return channelIds.map((id) => {
    const channel = channels.find((item) => item.id === id);
    if (!channel) return `### ${id}
\uFF08\u6E20\u9053\u6863\u6848\u7F3A\u5931\uFF09`;
    return [
      `### channelId: ${channel.id} | ${channel.name}`,
      `\u5E73\u53F0\uFF1A${channel.platform}\uFF1B\u4EA7\u7269\uFF1A${channel.format}`,
      channel.context.trim()
    ].join("\n");
  }).join("\n\n");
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
    throw new LlmCallError("\u6A21\u578B\u8FD4\u56DE\u7684\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002\u8BF7\u91CD\u8BD5\u3002", "MODEL_OUTPUT_INVALID");
  }
}
function doc(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function textOf(value) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map((item) => textOf(item)).filter(Boolean).join("\n\n");
  return "";
}
function textArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => typeof item === "string" ? item.trim() : "").filter(Boolean);
}
function normalizeSources(raw, brief, makeId) {
  const sources = Array.isArray(raw) ? raw : [];
  const cards = [];
  for (const item of sources.slice(0, 5)) {
    const entry = doc(item);
    const title = textOf(entry.title) || "\u9879\u76EE\u7B80\u62A5";
    const note = textOf(entry.note) || textOf(entry.summary) || firstSentence(brief, 90) || "\u7531\u521B\u4F5C\u8005\u63D0\u4F9B\u7684\u9009\u9898\u80CC\u666F\u3002";
    const url = textOf(entry.url);
    cards.push({
      id: makeId("src"),
      title: clip(title, 100),
      note: clip(note, 500),
      ...url ? { url } : {}
    });
  }
  if (!cards.length) {
    cards.push({
      id: makeId("src"),
      title: "\u9879\u76EE\u7B80\u62A5",
      note: firstSentence(brief, 90) || "\u7531\u521B\u4F5C\u8005\u63D0\u4F9B\u7684\u9009\u9898\u80CC\u666F\u3002"
    });
  }
  return cards;
}
function totalUsage(usages) {
  const present = usages.filter((usage) => Boolean(usage));
  if (!present.length) return void 0;
  const inputTokens = present.reduce((sum, usage) => sum + Number(usage.inputTokens ?? 0), 0);
  const outputTokens = present.reduce((sum, usage) => sum + Number(usage.outputTokens ?? 0), 0);
  const totalTokens = present.reduce((sum, usage) => sum + Number(usage.totalTokens ?? usage.inputTokens + usage.outputTokens), 0);
  return { inputTokens, outputTokens, totalTokens };
}
function trace(kind, role, result) {
  return {
    kind,
    ...role ? { roleId: role.id, roleName: role.name } : {},
    sessionId: result.sessionId,
    ...result.agentPreset ? { agentPreset: result.agentPreset } : {},
    ...result.durationMs !== void 0 ? { durationMs: result.durationMs } : {},
    ...result.usage ? { usage: result.usage } : {}
  };
}
async function runStep(input, context, task, system, user) {
  if (!input.bridge) {
    throw new LlmCallError("DSH Agent Session \u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "MODEL_UNAVAILABLE");
  }
  const role = context.role;
  const environment = role?.execution?.environmentId;
  if (environment && environment !== "dsh") {
    throw new LlmCallError(`\u5C97\u4F4D\u300C${role?.name ?? ""}\u300D\u7ED1\u5B9A\u4E86\u4E0D\u652F\u6301\u7684\u6267\u884C\u73AF\u5883\u300C${environment}\u300D\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002`, "VALIDATION_ERROR");
  }
  return input.bridge.run({
    task,
    agentPreset: role?.execution?.agentId ?? null,
    provider: input.provider,
    model: input.model,
    system,
    user
  });
}
async function generateWithModel(input) {
  const sessions = [];
  const usages = [];
  const researchContext = roleContext(input, "research");
  const masterContext = roleContext(input, "master");
  const adaptContext = roleContext(input, "adapt");
  let researchNotes = "";
  let master;
  if (!input.existingMaster) {
    if (researchContext.context.step) {
      const researchSystem = [
        researchContext.system,
        "## \u8F93\u51FA\u7EA6\u5B9A",
        "\u672C\u6B65\u9AA4\u7684\u4EA7\u51FA\u662F\u7ED9\u4E3B\u7F16\u7EE7\u7EED\u4F7F\u7528\u7684\u5185\u90E8\u7814\u7A76\u8BB0\u5F55\uFF0C\u4E0D\u662F\u6700\u7EC8\u53D1\u5E03\u7A3F\u3002",
        "\u8FD9\u662F\u5185\u5BB9\u751F\u4EA7\u4EFB\u52A1\uFF0C\u4E0D\u662F\u8F6F\u4EF6\u5DE5\u7A0B\u4EFB\u52A1\uFF1B\u6240\u9700\u6750\u6599\u5DF2\u5168\u90E8\u5728\u672C\u63D0\u793A\u4E2D\u7ED9\u51FA\u3002\u76F4\u63A5\u57FA\u4E8E\u9009\u9898\u3001\u5C97\u4F4D\u804C\u8D23\u4E0E Skill \u5B8C\u6210\uFF0C\u4E0D\u9700\u8981\u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u3001\u67E5\u770B\u5E94\u7528\u6570\u636E\u6216\u8C03\u7528\u5DE5\u5177\uFF1B\u4E0D\u8981\u4FEE\u6539\u96D5\u9F99\u9601\u7684\u4E1A\u52A1\u6570\u636E\u3002",
        "\u8F93\u51FA\u4E2D\u6587\u7EAF\u6587\u672C\uFF08\u53EF\u7528 Markdown \u5217\u8868\uFF09\uFF0C\u628A\u5DF2\u77E5\u4E8B\u5B9E\u3001\u5F85\u6838\u5B9E\u9879\u3001\u6F5C\u5728\u53CD\u4F8B\u548C\u53EF\u7528\u6765\u6E90\u5206\u5F00\u5199\uFF1B\u4E0D\u8981\u8F93\u51FA JSON\u3002"
      ].join("\n\n");
      const researchUser = [
        `\u9009\u9898\u6807\u9898\uFF1A${input.title}`,
        `\u5185\u5BB9\u7B80\u62A5\uFF1A
${input.brief.trim() || "\uFF08\u672A\u586B\u5199\uFF0C\u56F4\u7ED5\u6807\u9898\u5199\u4E00\u7248\u53EF\u7EE7\u7EED\u7F16\u8F91\u7684\u521D\u7A3F\uFF09"}`,
        `\u6838\u5FC3\u89D2\u5EA6\uFF1A${input.angle.trim() || "\uFF08\u672A\u6307\u5B9A\uFF0C\u7531\u4F60\u63D0\u70BC\u4E00\u4E2A\u6E05\u6670\u5224\u65AD\uFF09"}`,
        `\u5F53\u524D\u5DE5\u4F5C\u6D41\uFF1A${input.workflow.name} \xB7 v${input.workflow.revision}
${input.workflow.description}`,
        "\u8BF7\u5B8C\u6210\u672C\u6B65\u9AA4\u300C\u8C03\u7814\u300D\u5E76\u8F93\u51FA\u53EF\u76F4\u63A5\u4EA4\u7ED9\u4E3B\u7F16\u7684\u7814\u7A76\u8BB0\u5F55\u3002"
      ].join("\n\n");
      const research = await runStep(input, researchContext.context, "research", researchSystem, researchUser);
      researchNotes = clip(research.text.trim(), 6e3);
      sessions.push(trace("research", researchContext.context.role, research));
      usages.push(research.usage);
    }
    if (!masterContext.context.step) {
      throw new LlmCallError("\u5F53\u524D\u5DE5\u4F5C\u6D41\u7F3A\u5C11\u300C\u6BCD\u7A3F\u8D77\u8349\u300D\u6B65\u9AA4\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "VALIDATION_ERROR");
    }
    const masterSystem = [
      masterContext.system,
      "## \u8F93\u51FA\u7EA6\u5B9A",
      "\u8FD9\u662F\u5185\u5BB9\u751F\u4EA7\u4EFB\u52A1\uFF0C\u4E0D\u662F\u8F6F\u4EF6\u5DE5\u7A0B\u4EFB\u52A1\uFF1B\u6240\u9700\u6750\u6599\u5DF2\u5168\u90E8\u5728\u672C\u63D0\u793A\u4E2D\u7ED9\u51FA\u3002\u76F4\u63A5\u57FA\u4E8E\u9009\u9898\u3001\u5C97\u4F4D\u804C\u8D23\u3001Skill \u4E0E\u524D\u5E8F\u8C03\u7814\u5B8C\u6210\uFF0C\u4E0D\u9700\u8981\u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u3001\u67E5\u770B\u5E94\u7528\u6570\u636E\u6216\u8C03\u7528\u5DE5\u5177\u3002",
      "\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA Markdown \u4EE3\u7801\u5757\u6216 JSON \u4E4B\u5916\u7684\u4EFB\u4F55\u6587\u5B57\u3002",
      '\u7ED3\u6784\uFF1A{"thesis":"\u4E00\u53E5\u8BDD\u6838\u5FC3\u5224\u65AD","body":"\u6BCD\u7A3F\u6B63\u6587\uFF0C\u6BB5\u843D\u4E4B\u95F4\u7A7A\u4E00\u884C","sources":[{"title":"\u6765\u6E90\u6807\u9898","note":"\u6765\u6E90\u8981\u70B9","url":"\u53EF\u9009\u94FE\u63A5"}]}',
      "\u4E8B\u5B9E\u4E0E\u89C2\u70B9\u5206\u5F00\uFF1B\u672A\u63D0\u4F9B\u7684\u5177\u4F53\u4E8B\u5B9E\u4E0D\u8981\u7F16\u9020\uFF0C\u7F3A\u5C11\u4F9D\u636E\u65F6\u5728\u6B63\u6587\u4E2D\u660E\u786E\uFF0C\u5E76\u5728 sources \u91CC\u8BF4\u660E\u6765\u6E90\u4E3A\u9879\u76EE\u7B80\u62A5\u3002"
    ].join("\n\n");
    const masterUser = [
      `\u9009\u9898\u6807\u9898\uFF1A${input.title}`,
      `\u5185\u5BB9\u7B80\u62A5\uFF1A
${input.brief.trim() || "\uFF08\u672A\u586B\u5199\uFF0C\u56F4\u7ED5\u6807\u9898\u5199\u4E00\u7248\u53EF\u7EE7\u7EED\u7F16\u8F91\u7684\u521D\u7A3F\uFF09"}`,
      `\u6838\u5FC3\u89D2\u5EA6\uFF1A${input.angle.trim() || "\uFF08\u672A\u6307\u5B9A\uFF0C\u7531\u4F60\u63D0\u70BC\u4E00\u4E2A\u6E05\u6670\u5224\u65AD\uFF09"}`,
      `\u5F53\u524D\u5DE5\u4F5C\u6D41\uFF1A${input.workflow.name} \xB7 v${input.workflow.revision}
${input.workflow.description}`,
      `\u524D\u5E8F\u8C03\u7814\u8BB0\u5F55\uFF1A
${researchNotes || "\uFF08\u6CA1\u6709\u989D\u5916\u8C03\u7814\u8BB0\u5F55\uFF0C\u6309\u7B80\u62A5\u5B8C\u6210\uFF09"}`,
      "\u8BF7\u5B8C\u6210\u672C\u6B65\u9AA4\u300C\u6BCD\u7A3F\u8D77\u8349\u300D\u3002"
    ].join("\n\n");
    const masterResult = await runStep(input, masterContext.context, "master", masterSystem, masterUser);
    const parsed = doc(parseJsonObject(masterResult.text));
    const thesis = textOf(parsed.thesis);
    const body = textOf(parsed.body);
    if (!thesis) throw new LlmCallError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6838\u5FC3\u5224\u65AD\uFF08thesis\uFF09\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "MODEL_OUTPUT_INVALID");
    if (!body) throw new LlmCallError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6BCD\u7A3F\u6B63\u6587\uFF08body\uFF09\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "MODEL_OUTPUT_INVALID");
    master = {
      thesis,
      body,
      sources: normalizeSources(parsed.sources, input.brief, input.makeId),
      updatedAt: input.now
    };
    sessions.push(trace("master", masterContext.context.role, masterResult));
    usages.push(masterResult.usage);
  } else {
    master = {
      thesis: input.existingMaster.thesis,
      body: input.existingMaster.body,
      sources: [],
      updatedAt: input.now
    };
  }
  if (!adaptContext.context.step) {
    throw new LlmCallError("\u5F53\u524D\u5DE5\u4F5C\u6D41\u7F3A\u5C11\u300C\u6E20\u9053\u6539\u5199\u300D\u6B65\u9AA4\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "VALIDATION_ERROR");
  }
  const channels = channelContext(input.channels, input.channelIds);
  const adaptSystem = [
    adaptContext.system,
    "## \u6E20\u9053\u5B9A\u4F4D\u4E0E\u89C4\u5219\u4E0A\u4E0B\u6587",
    channels,
    "## \u8F93\u51FA\u7EA6\u5B9A",
    "\u8FD9\u662F\u5185\u5BB9\u751F\u4EA7\u4EFB\u52A1\uFF0C\u4E0D\u662F\u8F6F\u4EF6\u5DE5\u7A0B\u4EFB\u52A1\uFF1B\u6240\u9700\u6750\u6599\u5DF2\u5168\u90E8\u5728\u672C\u63D0\u793A\u4E2D\u7ED9\u51FA\u3002\u76F4\u63A5\u57FA\u4E8E\u6BCD\u7A3F\u3001\u5C97\u4F4D\u804C\u8D23\u3001Skill \u4E0E\u6E20\u9053\u4E0A\u4E0B\u6587\u5B8C\u6210\uFF0C\u4E0D\u9700\u8981\u8BFB\u53D6\u672C\u5730\u6587\u4EF6\u3001\u67E5\u770B\u5E94\u7528\u6570\u636E\u6216\u8C03\u7528\u5DE5\u5177\u3002",
    "\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA Markdown \u4EE3\u7801\u5757\u6216 JSON \u4E4B\u5916\u7684\u4EFB\u4F55\u6587\u5B57\u3002",
    '\u7ED3\u6784\uFF1A{"variants":[{"channelId":"\u5FC5\u987B\u4E0E\u4E0B\u65B9 channelId \u4E00\u81F4","title":"\u6E20\u9053\u6807\u9898","body":"\u6E20\u9053\u6B63\u6587\uFF0C\u6BB5\u843D\u4E4B\u95F4\u7A7A\u4E00\u884C","hashtags":["#\u8BDD\u9898"]}]}',
    "\u6BCF\u4E2A\u9009\u4E2D\u7684\u6E20\u9053\u90FD\u8981\u6709\u4E00\u6761 variant\u3002\u9075\u5B88\u4E0A\u9762\u7684\u6E20\u9053\u5B9A\u4F4D\u4E0E\u89C4\u5219\u4E0A\u4E0B\u6587\uFF1B\u4E8B\u5B9E\u4E0E\u89C2\u70B9\u5206\u5F00\uFF0C\u4E0D\u7F16\u9020\u672A\u63D0\u4F9B\u7684\u4E8B\u5B9E\u3002"
  ].join("\n\n");
  const adaptUser = [
    `\u9009\u9898\u6807\u9898\uFF1A${input.title}`,
    `\u5185\u5BB9\u7B80\u62A5\uFF1A
${input.brief.trim() || "\uFF08\u672A\u586B\u5199\uFF09"}`,
    `\u5DF2\u6709\u6BCD\u7A3F\uFF08\u5FC5\u987B\u4FDD\u7559\u5176\u4E2D\u7684\u6838\u5FC3\u5224\u65AD\u4E0E\u4E8B\u5B9E\uFF0C\u53EA\u6539\u5199\u6307\u5B9A\u6E20\u9053\uFF0C\u4E0D\u8981\u6539\u5199\u6BCD\u7A3F\uFF09\uFF1A
\u6838\u5FC3\u5224\u65AD\uFF1A${master.thesis}
${master.body}`,
    `\u672C\u6B21\u9700\u8981\u6539\u5199\u7684 channelId\uFF1A${input.channelIds.join("\u3001")}`,
    "\u8BF7\u5B8C\u6210\u672C\u6B65\u9AA4\u300C\u6E20\u9053\u6539\u5199\u300D\u5E76\u8FD4\u56DE JSON\u3002"
  ].join("\n\n");
  const adaptResult = await runStep(input, adaptContext.context, "adapt", adaptSystem, adaptUser);
  sessions.push(trace("adapt", adaptContext.context.role, adaptResult));
  usages.push(adaptResult.usage);
  const parsedAdapt = doc(parseJsonObject(adaptResult.text));
  const rawVariants = Array.isArray(parsedAdapt.variants) ? parsedAdapt.variants : [];
  const byChannel = /* @__PURE__ */ new Map();
  for (const raw of rawVariants) {
    const entry = doc(raw);
    const channelId = textOf(entry.channelId);
    if (channelId) byChannel.set(channelId, entry);
  }
  const variants = input.channelIds.map((channelId) => {
    const entry = byChannel.get(channelId);
    const channel = input.channels.find((item) => item.id === channelId);
    if (!entry) {
      throw new LlmCallError(`\u6A21\u578B\u8FD4\u56DE\u7684\u5185\u5BB9\u7F3A\u5C11\u300C${channel?.name ?? channelId}\u300D\u6E20\u9053\u7A3F\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002\u8BF7\u91CD\u8BD5\u3002`, "MODEL_OUTPUT_INVALID");
    }
    const hashtags = textArray(entry.hashtags).map((tag) => tag.startsWith("#") ? tag : `#${tag}`);
    const title = textOf(entry.title);
    const variantBody = textOf(entry.body);
    if (!title || !variantBody) {
      throw new LlmCallError(`\u6A21\u578B\u8FD4\u56DE\u7684\u300C${channel?.name ?? channelId}\u300D\u6E20\u9053\u7A3F\u7F3A\u5C11\u6807\u9898\u6216\u6B63\u6587\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002`, "MODEL_OUTPUT_INVALID");
    }
    return {
      id: input.makeId("var"),
      channelId,
      title,
      body: variantBody,
      hashtags,
      updatedAt: input.now,
      stale: false
    };
  });
  return {
    master,
    variants,
    ...totalUsage(usages) ? { usage: totalUsage(usages) } : {},
    sessions
  };
}

// src/host/agent-session.ts
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
var AgentSessionError = class extends Error {
  code;
  constructor(message, code = "SESSION_FAILED") {
    super(message);
    this.name = "AgentSessionError";
    this.code = code;
  }
};
function errorMessage2(error) {
  return error instanceof Error ? error.message : String(error);
}
function textOf2(content) {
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
function createDshAgentSessionBridge(services, options) {
  const { agents, agentPresets } = services;
  if (!agents || typeof agents.create !== "function" || !agentPresets || typeof agentPresets.resolve !== "function" || typeof agentPresets.mount !== "function") return null;
  const clock = options.now ?? Date.now;
  return {
    async run(call) {
      const started = clock();
      let presetId;
      try {
        const resolved = await agentPresets.resolve(call.agentPreset || void 0);
        presetId = String(resolved?.id ?? "");
      } catch (error) {
        throw new AgentSessionError(`\u65E0\u6CD5\u89E3\u6790\u5C97\u4F4D\u7ED1\u5B9A\u7684 Agent preset\uFF1A${errorMessage2(error)}`, "AGENT_PRESET_UNAVAILABLE");
      }
      if (!presetId) {
        throw new AgentSessionError("DSH \u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u7684 Agent preset\u3002", "AGENT_PRESET_UNAVAILABLE");
      }
      const sessionId = `creator-studio-${randomUUID()}`;
      const cwd = path.join(options.rootDir, "sessions", sessionId);
      try {
        await mkdir(cwd, { recursive: true });
      } catch (error) {
        throw new AgentSessionError(`\u65E0\u6CD5\u521B\u5EFA\u4F1A\u8BDD\u5DE5\u4F5C\u76EE\u5F55\uFF1A${errorMessage2(error)}`, "SESSION_CREATE_FAILED");
      }
      let handle = null;
      try {
        handle = await agents.create({
          sessionId,
          meta: { cwd, agentPreset: presetId },
          agentOptions: { provider: call.provider, model: call.model, ...call.maxTokens ? { maxTokens: call.maxTokens } : {} },
          setup: async (agentCtx) => {
            await agentPresets.mount(agentCtx, presetId);
            const systemPrompt = agentCtx.get?.("systemPrompt") ?? agentCtx.systemPrompt;
            if (!systemPrompt || typeof systemPrompt.section !== "function") {
              throw new Error("DSH \u672A\u63D0\u4F9B systemPrompt \u670D\u52A1");
            }
            systemPrompt.section({
              name: "creator-studio:session-context",
              order: 450,
              text: call.system
            });
          }
        });
      } catch (error) {
        throw new AgentSessionError(`\u65E0\u6CD5\u521B\u5EFA DSH Agent Session\uFF1A${errorMessage2(error)}`, "SESSION_CREATE_FAILED");
      }
      try {
        const baseSeq = Number(handle.agent?.session?.seq ?? 0);
        const userMessage = {
          id: randomUUID(),
          role: "user",
          content: [{ type: "text", text: call.user }],
          source: { kind: "user" }
        };
        handle.agent.followup(userMessage);
        await handle.agent.whenIdle();
        const events = await handle.agent.session.readEvents(baseSeq);
        let lastText = "";
        let usage;
        for (const event of events) {
          if (event?.type === "assistant/message") {
            const text = textOf2(event.data?.message?.content);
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
        if (!lastText.trim()) {
          throw new AgentSessionError("DSH Agent Session \u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u6587\u672C\u3002", "EMPTY_RESPONSE");
        }
        return {
          sessionId: String(handle.agent.session.header?.id ?? handle.agent.id ?? sessionId),
          text: lastText,
          ...usage ? { usage } : {},
          agentPreset: presetId,
          durationMs: Math.max(0, clock() - started)
        };
      } catch (error) {
        if (error instanceof AgentSessionError) throw error;
        throw new AgentSessionError(`DSH Agent Session \u8C03\u7528\u5931\u8D25\uFF1A${errorMessage2(error)}`, "SESSION_FAILED");
      } finally {
        if (handle && typeof handle.dispose === "function") {
          try {
            await handle.dispose();
          } catch {
          }
        }
      }
    }
  };
}

// src/host/publish-export.ts
var MEDIA_LABELS = { image: "\u56FE\u50CF", video: "\u89C6\u9891", audio: "\u97F3\u9891", "3d": "3D" };
function characters(text) {
  return Array.from(text).length;
}
function localDisplayTime(iso) {
  if (!iso) return "\u672A\u8BB0\u5F55";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const beijing = new Date(date.getTime() + 8 * 60 * 60 * 1e3).toISOString();
  return `${beijing.slice(0, 10)} ${beijing.slice(11, 16)}\uFF08\u5317\u4EAC\u65F6\u95F4\uFF09`;
}
function normalizeHashtags(hashtags) {
  const seen = /* @__PURE__ */ new Set();
  const result = [];
  for (const raw of hashtags ?? []) {
    const tag = raw.trim();
    if (!tag) continue;
    const normalized = tag.startsWith("#") ? tag : `#${tag}`;
    if (normalized === "#") continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}
function bodyWithHashtags(variant) {
  const body = variant.body.trimEnd();
  const missing = normalizeHashtags(variant.hashtags).filter((tag) => !body.includes(tag));
  if (!missing.length) return body;
  const lines = body.split("\n");
  const lastLine = lines[lines.length - 1].trim();
  if (/^(?:#[^\s#]+\s*)+$/u.test(lastLine)) {
    lines[lines.length - 1] = `${lines[lines.length - 1].trimEnd()} ${missing.join(" ")}`;
    return lines.join("\n");
  }
  return `${body}

${missing.join(" ")}`;
}
function channelFileName(exportId, channelId) {
  return `${exportId}-${channelId}.txt`;
}
function channelText(input, channel, variant) {
  const confirmation = confirmationLines(input);
  return [
    `\u300A${input.project.title}\u300B \xB7 ${channel.name}\u53D1\u5E03\u7A3F`,
    `\u7248\u672C v${input.version} \xB7 \u5BFC\u51FA\u7F16\u53F7 ${input.exportId}`,
    `\u786E\u8BA4\u4EBA\uFF1A${confirmation.by} \xB7 \u786E\u8BA4\u65F6\u95F4\uFF1A${confirmation.time}`,
    "",
    "\u3010\u6807\u9898\u3011",
    variant.title,
    "",
    "\u3010\u6B63\u6587\uFF08\u542B\u8BDD\u9898\u6807\u7B7E\uFF09\u3011",
    bodyWithHashtags(variant),
    ""
  ].join("\n");
}
function confirmationLines(input) {
  const approval = input.project.approval;
  return {
    by: approval?.by ?? "\u672C\u5730\u521B\u4F5C\u8005",
    time: localDisplayTime(approval?.at ?? input.exportedAt)
  };
}
function manifestText(input, summaries) {
  const approval = input.project.approval;
  const confirmation = confirmationLines(input);
  const lines = [
    `\u300A${input.project.title}\u300B\u53D1\u5E03\u6E05\u5355`,
    `\u7248\u672C v${input.version} \xB7 \u5BFC\u51FA\u7F16\u53F7 ${input.exportId}`,
    `\u786E\u8BA4\u4EBA\uFF1A${confirmation.by} \xB7 \u786E\u8BA4\u65F6\u95F4\uFF1A${confirmation.time}`
  ];
  if (approval?.note) lines.push(`\u786E\u8BA4\u5907\u6CE8\uFF1A${approval.note}`);
  lines.push(
    "",
    "\u53D1\u5E03\u6587\u4EF6",
    ...summaries,
    "- \u53D1\u5E03\u6E05\u5355 \u2192 \u672C\u6587\u4EF6",
    "",
    "\u600E\u4E48\u7528",
    "1. \u6253\u5F00\u5BF9\u5E94\u6E20\u9053\u7684 .txt \u6587\u4EF6\uFF0C\u5206\u522B\u590D\u5236\u3010\u6807\u9898\u3011\u548C\u3010\u6B63\u6587\uFF08\u542B\u8BDD\u9898\u6807\u7B7E\uFF09\u3011\u3002",
    "2. \u5C0F\u7EA2\u4E66\u7B49\u5E73\u53F0\u7684\u6807\u9898\u548C\u6B63\u6587\u5206\u5F00\u586B\u5199\uFF1B\u8BF7\u4EE5\u5BF9\u5E94\u5E73\u53F0\u5F53\u524D\u7F16\u8F91\u5668\u4E3A\u51C6\u3002",
    "3. X thread \u6CA1\u6709\u72EC\u7ACB\u6807\u9898\u680F\uFF1B\u6807\u9898\u4F9B\u5F52\u6863\u6216\u9996\u5E16\u53C2\u8003\uFF0C\u6B63\u6587\u53EF\u76F4\u63A5\u4F5C\u4E3A\u7EBF\u7A0B\u6587\u6848\u3002",
    "4. \u8BDD\u9898\u6807\u7B7E\u5DF2\u5E76\u5165\u6B63\u6587\uFF1B\u82E5\u6B63\u6587\u539F\u672C\u5DF2\u542B\u6807\u7B7E\uFF0C\u4E0D\u4F1A\u91CD\u590D\u6DFB\u52A0\u3002",
    "5. \u8FD9\u662F\u4EBA\u5DE5\u53D1\u5E03\u7528\u7684\u6587\u5B57\u7A3F\uFF1B\u96D5\u9F99\u9601\u4E0D\u4F1A\u81EA\u52A8\u767B\u5F55\u6216\u53D1\u5E03\u5230\u5E73\u53F0\uFF0C\u4E5F\u4E0D\u5305\u542B\u672A\u7ED1\u5B9A\u5230\u8BE5\u6E20\u9053\u7684\u5A92\u4F53\u6587\u4EF6\u3002",
    "6. \u5DF2\u6302\u8F7D\u7684\u6E20\u9053\u7D20\u6750\u5217\u5728\u5BF9\u5E94\u6E20\u9053\u4E0B\u9762\uFF0C\u5E76\u4E0E\u53D1\u5E03\u6E05\u5355\u3001JSON \u6821\u9A8C\u8BB0\u5F55\u4E00\u8D77\u653E\u5165\u5B8C\u6574\u53D1\u5E03\u5305 ZIP\u3002",
    "",
    "\u6821\u9A8C\u6587\u4EF6",
    `- ${input.exportId}.json \u2192 \u4EC5\u7528\u4E8E\u7248\u672C\u6821\u9A8C / \u5F52\u6863\uFF08contentHash \u4E0E approval\uFF09\uFF0C\u4E0D\u662F\u53D1\u5E03\u7A3F\u3002`,
    ""
  );
  return lines.join("\n");
}
function buildPublishExport(input) {
  const channelFiles = [];
  const summaries = [];
  for (const channel of input.channels) {
    const variant = input.project.variants.find((item) => item.channelId === channel.id);
    if (!variant) continue;
    const text = channelText(input, channel, variant);
    const fileName = channelFileName(input.exportId, channel.id);
    channelFiles.push({
      key: channel.id,
      kind: "channel",
      label: channel.name,
      channelId: channel.id,
      fileName,
      bytes: Buffer.byteLength(text, "utf8"),
      text
    });
    summaries.push(
      `- ${channel.name} \u2192 ${fileName}\uFF08\u6807\u9898 ${characters(variant.title)} \u5B57 \xB7 \u6B63\u6587 ${characters(variant.body)} \u5B57 \xB7 ${normalizeHashtags(variant.hashtags).length} \u4E2A\u6807\u7B7E\uFF09`
    );
    for (const media of input.media?.filter((item) => item.channelId === channel.id) ?? []) {
      summaries.push(`  \xB7 \u7D20\u6750\uFF1A${media.fileName}\uFF08${MEDIA_LABELS[media.capability]}\uFF09`);
    }
  }
  const manifestFileName = `${input.exportId}-manifest.txt`;
  const manifest = {
    key: "manifest",
    kind: "manifest",
    label: "\u53D1\u5E03\u6E05\u5355",
    fileName: manifestFileName,
    bytes: 0,
    text: ""
  };
  manifest.text = manifestText(input, summaries);
  manifest.bytes = Buffer.byteLength(manifest.text, "utf8");
  return [manifest, ...channelFiles];
}

// src/host/publish-archive.ts
import { crc32 } from "node:zlib";
function assertEntryName(name2) {
  if (!name2 || name2.startsWith("/") || name2.includes("\\") || name2.split("/").includes("..")) {
    throw new Error(`\u4E0D\u5B89\u5168\u7684\u5F52\u6863\u8DEF\u5F84\uFF1A${name2}`);
  }
}
function dosDateTime(iso) {
  const date = new Date(iso);
  const safe = Number.isNaN(date.getTime()) || date.getUTCFullYear() < 1980 ? new Date(Date.UTC(1980, 0, 1)) : date;
  const time = safe.getUTCHours() << 11 | safe.getUTCMinutes() << 5 | Math.floor(safe.getUTCSeconds() / 2);
  const day = safe.getUTCFullYear() - 1980 << 9 | safe.getUTCMonth() + 1 << 5 | safe.getUTCDate();
  return { time, date: day };
}
function buildZip(entries, modifiedAt) {
  const names = /* @__PURE__ */ new Set();
  const { time, date } = dosDateTime(modifiedAt);
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries) {
    assertEntryName(entry.name);
    if (names.has(entry.name)) throw new Error(`\u5F52\u6863\u5185\u6709\u91CD\u540D\u6587\u4EF6\uFF1A${entry.name}`);
    names.add(entry.name);
    const name2 = Buffer.from(entry.name, "utf8");
    const checksum = crc32(entry.data) >>> 0;
    const size = entry.data.byteLength;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(67324752, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(2048, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(size, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(name2.byteLength, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, name2, entry.data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(33639248, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(2048, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(size, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(name2.byteLength, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, name2);
    offset += local.byteLength + name2.byteLength + size;
  }
  const centralDir = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(101010256, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDir.byteLength, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralDir, end]);
}

// src/host/media.ts
var MediaCallError = class extends Error {
  code;
  constructor(message, code = "MEDIA_ERROR") {
    super(message);
    this.name = "MediaCallError";
    this.code = code;
  }
};
function errorMessage3(error) {
  return error instanceof Error ? error.message : String(error);
}
function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function numericUsage(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return void 0;
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    const number = finiteNumber(value);
    if (number !== void 0) out[key] = number;
  }
  return Object.keys(out).length ? out : void 0;
}
function formatName(value, fallback) {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  return /^[a-z0-9]+$/.test(raw) ? raw : fallback;
}
function mediaMime(capability, format) {
  const normalized = (format ?? "").toLowerCase();
  if (capability === "image") return normalized === "jpg" || normalized === "jpeg" ? "image/jpeg" : normalized === "webp" ? "image/webp" : "image/png";
  if (capability === "video") return normalized === "webm" ? "video/webm" : "video/mp4";
  if (capability === "audio") return normalized === "mp3" ? "audio/mpeg" : "audio/wav";
  return normalized === "glb" ? "model/gltf-binary" : normalized === "obj" ? "model/obj" : "application/zip";
}
function mediaExtension(capability, format) {
  const normalized = formatName(format, "");
  if (normalized === "jpeg") return "jpg";
  if (normalized) return normalized;
  if (capability === "image") return "png";
  if (capability === "video") return "mp4";
  if (capability === "audio") return "wav";
  return "zip";
}
function baseEndpoint(endpoint) {
  const value = (endpoint ?? "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(value)) {
    throw new MediaCallError("\u5A92\u4F53\u6A21\u578B\u7AEF\u70B9\u4E0D\u662F\u6709\u6548\u7684 HTTP(S) URL\u3002", "MEDIA_ENDPOINT_INVALID");
  }
  return value;
}
function responseMessage(payload, fallback) {
  const candidates = [payload?.error?.message, payload?.message, payload?.error?.code, payload?.error?.type];
  return candidates.find((item) => typeof item === "string" && item.trim()) ?? fallback;
}
function imageSubmission(payload) {
  const item = Array.isArray(payload?.data) ? payload.data[0] : null;
  const format = formatName(item?.output_format ?? payload?.output_format, "png");
  let fileUrl = typeof item?.url === "string" ? item.url : "";
  if (!fileUrl && typeof item?.b64_json === "string" && item.b64_json) {
    fileUrl = `data:${mediaMime("image", format)};base64,${item.b64_json}`;
  }
  if (!fileUrl) throw new MediaCallError("Seedream \u6CA1\u6709\u8FD4\u56DE\u56FE\u50CF URL \u6216\u56FE\u50CF\u6570\u636E\u3002", "MEDIA_OUTPUT_INVALID");
  const size = /^(\d+)x(\d+)$/i.exec(typeof item?.size === "string" ? item.size : "");
  return {
    status: "succeeded",
    fileUrl,
    format,
    mime: mediaMime("image", format),
    ...size ? { width: Number(size[1]), height: Number(size[2]) } : {},
    ...numericUsage(payload?.usage) ? { usage: numericUsage(payload?.usage) } : {}
  };
}
function audioSubmission(payload) {
  const content = payload?.content ?? {};
  const audios = Array.isArray(content.audios) ? content.audios : [];
  const first = audios[0];
  const fileUrl = typeof first === "string" ? first : typeof first?.url === "string" ? first.url : typeof content.audio === "string" ? content.audio : typeof content.audio?.url === "string" ? content.audio.url : typeof payload?.audio === "string" ? payload.audio : "";
  if (!fileUrl) throw new MediaCallError("Seed Audio \u6CA1\u6709\u8FD4\u56DE\u97F3\u9891 URL\u3002", "MEDIA_OUTPUT_INVALID");
  const format = formatName(payload?.output_format, "wav");
  const usage = numericUsage(payload?.usage);
  const durationMs = finiteNumber(payload?.usage?.duration_ms) ?? finiteNumber(payload?.usage?.final_duration_ms);
  return {
    status: "succeeded",
    fileUrl,
    format,
    mime: mediaMime("audio", format),
    ...durationMs !== void 0 ? { durationMs } : {},
    ...usage ? { usage } : {}
  };
}
function createMediaBridge(options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const env = options.env ?? process.env;
  async function resolveCredential(ref) {
    if (!ref) throw new MediaCallError("\u5A92\u4F53\u6A21\u578B\u6CA1\u6709\u914D\u7F6E\u51ED\u636E\u5F15\u7528\u3002", "MEDIA_CREDENTIAL_MISSING");
    let stored;
    if (options.credentials && typeof options.credentials.resolve === "function") {
      try {
        const hit = await options.credentials.resolve(ref);
        stored = typeof hit?.value === "string" ? hit.value.trim() : void 0;
      } catch (error) {
        if (!env[ref]) throw new MediaCallError(`\u8BFB\u53D6 DSH \u51ED\u636E\u300C${ref}\u300D\u5931\u8D25\u3002`, "MEDIA_CREDENTIAL_MISSING");
        stored = env[ref]?.trim();
      }
    }
    const value = stored || env[ref]?.trim();
    if (!value) throw new MediaCallError(`DSH \u51ED\u636E\u300C${ref}\u300D\u672A\u914D\u7F6E\u3002`, "MEDIA_CREDENTIAL_MISSING");
    return value;
  }
  function headers(key) {
    return { "Content-Type": "application/json", Authorization: `Bearer ${key}` };
  }
  async function requestJson(url, init) {
    let response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(12e4) });
    } catch (error) {
      throw new MediaCallError(`\u706B\u5C71\u65B9\u821F\u8BF7\u6C42\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MEDIA_REQUEST_FAILED");
    }
    let text = "";
    try {
      text = await response.text();
    } catch (error) {
      throw new MediaCallError(`\u8BFB\u53D6\u706B\u5C71\u65B9\u821F\u54CD\u5E94\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MEDIA_REQUEST_FAILED");
    }
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const message = responseMessage(payload, text.trim().slice(0, 300) || `HTTP ${response.status}`);
      throw new MediaCallError(`\u706B\u5C71\u65B9\u821F\u63A5\u53E3\u8FD4\u56DE\u9519\u8BEF\uFF08${response.status}\uFF09\uFF1A${message}`, "MEDIA_API_ERROR");
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new MediaCallError("\u706B\u5C71\u65B9\u821F\u63A5\u53E3\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u54CD\u5E94\u3002", "MEDIA_OUTPUT_INVALID");
    }
    return payload;
  }
  async function submit(call) {
    const base = baseEndpoint(call.endpoint);
    const key = await resolveCredential(call.credentialRef);
    const auth = headers(key);
    if (call.capability === "image") {
      const payload = await requestJson(`${base}/images/generations`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          prompt: call.prompt,
          size: "2K",
          response_format: "url",
          output_format: "png",
          watermark: false
        })
      });
      return imageSubmission(payload);
    }
    if (call.capability === "audio") {
      const payload = await requestJson(`${base}/contents/generations`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [{ type: "text", text: call.prompt }],
          output_format: "wav"
        })
      });
      return audioSubmission(payload);
    }
    if (call.capability === "video") {
      const payload = await requestJson(`${base}/contents/generations/tasks`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [{ type: "text", text: call.prompt }],
          resolution: "720p",
          ratio: "16:9",
          duration: 5,
          watermark: false
        })
      });
      if (typeof payload.id !== "string" || !payload.id) {
        throw new MediaCallError("Seedance \u6CA1\u6709\u8FD4\u56DE\u89C6\u9891\u4EFB\u52A1 ID\u3002", "MEDIA_OUTPUT_INVALID");
      }
      return { status: "pending", taskId: payload.id, format: "mp4", mime: "video/mp4" };
    }
    if (call.capability === "3d") {
      if (!call.imageUrl) throw new MediaCallError("3D \u751F\u6210\u9700\u8981\u4E00\u5F20\u53C2\u8003\u56FE\u7684\u516C\u7F51 URL\u3002", "VALIDATION_ERROR");
      const payload = await requestJson(`${base}/contents/generations/tasks`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [
            { type: "text", text: "--subdivisionlevel medium --fileformat obj" },
            { type: "image_url", image_url: { url: call.imageUrl } }
          ]
        })
      });
      if (typeof payload.id !== "string" || !payload.id) {
        throw new MediaCallError("Seed3D \u6CA1\u6709\u8FD4\u56DE 3D \u4EFB\u52A1 ID\u3002", "MEDIA_OUTPUT_INVALID");
      }
      return { status: "pending", taskId: payload.id, format: "zip", mime: "application/zip" };
    }
    throw new MediaCallError(`\u4E0D\u652F\u6301\u7684\u5A92\u4F53\u80FD\u529B\uFF1A${String(call.capability)}`, "VALIDATION_ERROR");
  }
  async function poll(call) {
    if (!call.taskId) throw new MediaCallError("\u7F3A\u5C11\u5A92\u4F53\u4EFB\u52A1 ID\u3002", "VALIDATION_ERROR");
    const base = baseEndpoint(call.endpoint);
    const key = await resolveCredential(call.credentialRef);
    const payload = await requestJson(`${base}/contents/generations/tasks/${encodeURIComponent(call.taskId)}`, {
      method: "GET",
      headers: headers(key)
    });
    const status = typeof payload.status === "string" ? payload.status.toLowerCase() : "";
    if (status === "queued" || status === "running" || status === "pending") {
      return { status: "pending", taskId: call.taskId };
    }
    if (status === "failed" || status === "cancelled" || status === "expired") {
      const rawError = payload.error;
      const message = typeof rawError === "string" ? rawError : responseMessage(payload, typeof rawError?.message === "string" ? rawError.message : "");
      return {
        status: "failed",
        taskId: call.taskId,
        error: message || `\u5A92\u4F53\u4EFB\u52A1\u72B6\u6001\uFF1A${status}`
      };
    }
    if (status !== "succeeded") {
      throw new MediaCallError(`\u672A\u77E5\u7684\u5A92\u4F53\u4EFB\u52A1\u72B6\u6001\uFF1A${status || "\u7A7A"}\u3002`, "MEDIA_OUTPUT_INVALID");
    }
    const usage = numericUsage(payload.usage);
    if (call.capability === "video") {
      const fileUrl = typeof payload.content?.video_url === "string" ? payload.content.video_url : "";
      if (!fileUrl) throw new MediaCallError("\u89C6\u9891\u4EFB\u52A1\u6210\u529F\uFF0C\u4F46\u6CA1\u6709\u8FD4\u56DE\u89C6\u9891\u4E0B\u8F7D\u5730\u5740\u3002", "MEDIA_OUTPUT_INVALID");
      const format = formatName(payload.output_format, "mp4");
      const seconds = finiteNumber(payload.duration);
      return {
        status: "succeeded",
        taskId: call.taskId,
        fileUrl,
        format,
        mime: mediaMime("video", format),
        ...seconds !== void 0 ? { durationMs: Math.round(seconds * 1e3) } : {},
        ...usage ? { usage } : {}
      };
    }
    if (call.capability === "3d") {
      const fileUrl = typeof payload.content?.file_url === "string" ? payload.content.file_url : "";
      if (!fileUrl) throw new MediaCallError("3D \u4EFB\u52A1\u6210\u529F\uFF0C\u4F46\u6CA1\u6709\u8FD4\u56DE\u6587\u4EF6\u4E0B\u8F7D\u5730\u5740\u3002", "MEDIA_OUTPUT_INVALID");
      return {
        status: "succeeded",
        taskId: call.taskId,
        fileUrl,
        format: "zip",
        mime: "application/zip",
        ...usage ? { usage } : {}
      };
    }
    throw new MediaCallError("\u53EA\u6709\u89C6\u9891\u4E0E 3D \u4EFB\u52A1\u9700\u8981\u8F6E\u8BE2\u3002", "MEDIA_INVALID_TASK");
  }
  async function download(call, url) {
    if (url.startsWith("data:")) {
      const match = /^data:([^;]*)?(;base64)?,(.*)$/s.exec(url);
      if (!match) throw new MediaCallError("\u56FE\u50CF\u6570\u636E\u5730\u5740\u65E0\u6548\u3002", "MEDIA_OUTPUT_INVALID");
      let bytes2;
      try {
        bytes2 = match[2] ? new Uint8Array(Buffer.from(match[3], "base64")) : new Uint8Array(Buffer.from(decodeURIComponent(match[3]), "utf8"));
      } catch {
        throw new MediaCallError("\u56FE\u50CF\u6570\u636E\u65E0\u6CD5\u89E3\u7801\u3002", "MEDIA_OUTPUT_INVALID");
      }
      if (!bytes2.byteLength) throw new MediaCallError("\u4E0B\u8F7D\u5230\u7684\u56FE\u50CF\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
      return { bytes: bytes2, ...match[1] ? { contentType: match[1] } : {} };
    }
    let response;
    try {
      response = await fetchImpl(url, { signal: AbortSignal.timeout(3e5) });
    } catch (error) {
      throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MEDIA_DOWNLOAD_FAILED");
    }
    if (!response.ok) throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`, "MEDIA_DOWNLOAD_FAILED");
    let bytes;
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MEDIA_DOWNLOAD_FAILED");
    }
    if (!bytes.byteLength) throw new MediaCallError("\u4E0B\u8F7D\u5230\u7684\u751F\u6210\u7ED3\u679C\u4E3A\u7A7A\u3002", "MEDIA_DOWNLOAD_FAILED");
    return { bytes, ...response.headers.get("content-type") ? { contentType: response.headers.get("content-type") } : {} };
  }
  return { submit, poll, download };
}

// src/host/media-library.ts
var ARK_MEDIA_ENDPOINT = "https://ark.cn-beijing.volces.com/api/v3";
var ARK_MEDIA_CREDENTIAL_REF = "ARK_API_KEY";
var DOCS = {
  image: "https://docs.volcengine.com/docs/ark/image-generation-api?lang=zh",
  video: "https://docs.volcengine.com/docs/ark/create-video-generation-task-api?lang=zh",
  audio: "https://docs.volcengine.com/docs/ark/generate-audio-api?lang=zh",
  "3d": "https://docs.volcengine.com/docs/ark/create-3d-generation-task-api?lang=zh"
};
function mediaSkill(id, name2, description, icon, color, capability, defaultPrompt, content, now) {
  return {
    id,
    name: name2,
    description,
    category: "\u5A92\u4F53",
    icon,
    color,
    draft: content,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, content, note: "\u521D\u59CB\u7248\u672C \xB7 \u5B98\u65B9 API \u5951\u7EA6", createdAt: now }],
    updatedAt: now,
    media: { capability, defaultPrompt, docsUrl: DOCS[capability] },
    builtin: true
  };
}
function builtinMediaSkills(now) {
  return [
    mediaSkill(
      "skill-media-seedream",
      "\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5",
      "\u7528\u4E00\u6BB5\u6587\u5B57\u751F\u6210\u5C01\u9762\u6216\u6B63\u6587\u914D\u56FE\uFF0C\u4FDD\u5B58\u4E3A\u672C\u5730 PNG\u3002",
      "image",
      "#C4485B",
      "image",
      "\u6781\u7B80\u7F16\u8F91\u5DE5\u4F5C\u53F0\uFF0C\u9AA8\u767D\u8272\u7EB8\u5F20\u4E0E\u6696\u70AD\u8272\u684C\u9762\uFF0C\u4FA7\u4E0A\u65B9\u81EA\u7136\u5149\uFF0C\u514B\u5236\u7684\u6742\u5FD7\u9759\u7269\u6444\u5F71\uFF0C\u65E0\u6587\u5B57",
      [
        "# \u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5",
        "",
        "\u7528\u9014\uFF1A\u6839\u636E\u6587\u5B57\u63CF\u8FF0\u751F\u6210\u5C01\u9762\u6216\u6B63\u6587\u914D\u56FE\u3002",
        "",
        "## \u8C03\u7528\u65B9\u5F0F",
        "- \u6A21\u578B\uFF1Adoubao-seedream-5-5-261028",
        "- \u63A5\u53E3\uFF1APOST /images/generations",
        "- \u56FA\u5B9A\u53C2\u6570\uFF1A2K\u3001PNG\u3001\u65E0\u6C34\u5370",
        "",
        "## \u8FD0\u884C\u63D0\u793A",
        "- \u63D0\u793A\u8BCD\u5199\u6E05\u4E3B\u4F53\u3001\u573A\u666F\u3001\u6784\u56FE\u3001\u98CE\u683C\u4E0E\u5149\u7EBF\u3002",
        "- \u4E0D\u8981\u5728\u753B\u9762\u91CC\u8981\u6C42\u6A21\u578B\u751F\u6210\u5927\u6BB5\u6587\u5B57\u3002",
        "- \u751F\u6210\u7ED3\u679C\u4FDD\u5B58\u5728\u672C\u5730\u5A92\u4F53\u5E93\uFF0C\u53EF\u76F4\u63A5\u9884\u89C8\u6216\u4E0B\u8F7D\u3002"
      ].join("\n"),
      now
    ),
    mediaSkill(
      "skill-media-seedance",
      "\u89C6\u9891\u751F\u6210 \xB7 Seedance 2.5 Flash",
      "\u8F93\u5165\u753B\u9762\u63CF\u8FF0\uFF0C\u63D0\u4EA4 Seedance \u4EFB\u52A1\u5E76\u4FDD\u5B58\u672C\u5730 MP4\u3002",
      "video",
      "#6C5CE7",
      "video",
      "\u6696\u70AD\u8272\u7F16\u8F91\u5DE5\u4F5C\u53F0\u7279\u5199\uFF0C\u955C\u5934\u7F13\u6162\u6A2A\u79FB\uFF0C\u9AA8\u767D\u7EB8\u9875\u8F7B\u8F7B\u7FFB\u52A8\uFF0C\u4FA7\u5149\u63A0\u8FC7\u684C\u9762\uFF0C\u514B\u5236\u7684\u7535\u5F71\u8D28\u611F",
      [
        "# \u89C6\u9891\u751F\u6210 \xB7 Seedance 2.5 Flash",
        "",
        "\u7528\u9014\uFF1A\u628A\u4E00\u53E5\u753B\u9762\u63CF\u8FF0\u53D8\u6210 5 \u79D2\u77ED\u89C6\u9891\u3002",
        "",
        "## \u8C03\u7528\u65B9\u5F0F",
        "- \u6A21\u578B\uFF1Adoubao-seedance-2-5-flash-261115",
        "- \u521B\u5EFA\uFF1APOST /contents/generations/tasks",
        "- \u67E5\u8BE2\uFF1AGET /contents/generations/tasks/{id}",
        "- \u9ED8\u8BA4\uFF1A720p\u300116:9\u30015 \u79D2\uFF1B\u8FD4\u56DE MP4",
        "",
        "## \u8FD0\u884C\u63D0\u793A",
        "- \u63CF\u8FF0\u4E3B\u4F53\u52A8\u4F5C\u3001\u955C\u5934\u8FD0\u52A8\u3001\u573A\u666F\u4E0E\u5149\u7EBF\u3002",
        "- \u4EFB\u52A1\u5728\u540E\u53F0\u751F\u6210\uFF1B\u53EF\u4EE5\u5173\u95ED\u7A97\u53E3\uFF0C\u7A0D\u540E\u56DE\u5230\u5A92\u4F53\u5E93\u5237\u65B0\u72B6\u6001\u3002"
      ].join("\n"),
      now
    ),
    mediaSkill(
      "skill-media-seed-audio",
      "\u97F3\u9891\u751F\u6210 \xB7 Seed Audio 1.5",
      "\u8F93\u5165\u53E3\u64AD\u6216\u65C1\u767D\u6587\u672C\uFF0C\u751F\u6210\u53EF\u4E0B\u8F7D\u7684 WAV \u97F3\u9891\u3002",
      "audio",
      "#2F8F83",
      "audio",
      "\u7528\u6C89\u7A33\u514B\u5236\u7684\u4E2D\u6587\u5973\u58F0\u6717\u8BFB\uFF1A\u597D\u7684\u5185\u5BB9\uFF0C\u4ECE\u4E00\u4E2A\u6E05\u6670\u7684\u5224\u65AD\u5F00\u59CB\u3002\u5148\u5199\u6BCD\u7A3F\uFF0C\u518D\u6309\u6E20\u9053\u91CD\u5199\uFF0C\u6700\u540E\u7531\u4F60\u786E\u8BA4\u5E76\u5BFC\u51FA\u3002",
      [
        "# \u97F3\u9891\u751F\u6210 \xB7 Seed Audio 1.5",
        "",
        "\u7528\u9014\uFF1A\u628A\u6587\u5B57\u8F6C\u6210\u53EF\u4E0B\u8F7D\u7684\u65C1\u767D\u6216\u53E3\u64AD\u97F3\u9891\u3002",
        "",
        "## \u8C03\u7528\u65B9\u5F0F",
        "- \u6A21\u578B\uFF1Adoubao-seed-audio-1-5-261128",
        "- \u63A5\u53E3\uFF1APOST /contents/generations",
        "- \u8F93\u51FA\uFF1AWAV\uFF1B\u8FD4\u56DE\u97F3\u9891\u65F6\u957F",
        "",
        "## \u8FD0\u884C\u63D0\u793A",
        "- \u5728\u6587\u672C\u4E2D\u5199\u6E05\u97F3\u8272\u3001\u8BED\u6C14\u4E0E\u6717\u8BFB\u8981\u6C42\u3002",
        "- \u4F8B\uFF1A\u300C\u7528\u6C89\u7A33\u514B\u5236\u7684\u4E2D\u6587\u5973\u58F0\u6717\u8BFB\uFF1A\u6B22\u8FCE\u6765\u5230\u96D5\u9F99\u9601\u3002\u300D"
      ].join("\n"),
      now
    ),
    mediaSkill(
      "skill-media-seed3d",
      "3D \u751F\u6210 \xB7 Seed3D 2.0",
      "\u8F93\u5165\u4E00\u5F20\u516C\u7F51\u56FE\u7247 URL\uFF0C\u751F\u6210\u5E26\u7EB9\u7406\u7684 3D \u538B\u7F29\u5305\u3002",
      "cube",
      "#4A78A8",
      "3d",
      "",
      [
        "# 3D \u751F\u6210 \xB7 Seed3D 2.0",
        "",
        "\u7528\u9014\uFF1A\u4ECE\u4E00\u5F20\u53C2\u8003\u56FE\u7247\u751F\u6210\u5E26\u7EB9\u7406\u7684 3D \u6587\u4EF6\u3002",
        "",
        "## \u8C03\u7528\u65B9\u5F0F",
        "- \u6A21\u578B\uFF1Adoubao-seed3d-2-0-260328",
        "- \u521B\u5EFA\uFF1APOST /contents/generations/tasks",
        "- \u67E5\u8BE2\uFF1AGET /contents/generations/tasks/{id}",
        "- \u56FA\u5B9A\u53C2\u6570\uFF1Amedium \u7EC6\u5206\u3001OBJ \u683C\u5F0F\uFF1B\u8F93\u51FA ZIP \u538B\u7F29\u5305",
        "",
        "## \u8FD0\u884C\u63D0\u793A",
        "- \u9700\u8981\u4E00\u5F20\u516C\u7F51\u53EF\u8BBF\u95EE\u7684\u56FE\u7247 URL\uFF1B\u6E05\u6670\u4E3B\u4F53\u3001\u771F\u5B9E\u7269\u4F53\u66F4\u5408\u9002\u3002",
        "- \u538B\u7F29\u5305\u5185\u542B OBJ\u3001MTL \u4E0E\u8D34\u56FE\uFF0C\u53EF\u4E0B\u8F7D\u540E\u7528 3D \u8F6F\u4EF6\u6253\u5F00\u3002"
      ].join("\n"),
      now
    )
  ];
}
function builtinMediaModels(now = "") {
  const model = (id, name2, capability, modelId, description) => ({
    id,
    name: name2,
    provider: "ark",
    capability,
    model: modelId,
    endpoint: ARK_MEDIA_ENDPOINT,
    credentialRef: ARK_MEDIA_CREDENTIAL_REF,
    status: "preview",
    description,
    note: "\u7531\u521D\u59CB\u5A92\u4F53 Skill \u8C03\u7528\uFF1B\u6A21\u578B\u8C03\u7528\u9700\u8981\u53EF\u7528\u7684 DSH \u51ED\u636E\u3002",
    revision: 1,
    updatedAt: now
  });
  return [
    model("model-image-seedream", "Seedream 5.5", "image", "doubao-seedream-5-5-261028", "\u706B\u5C71\u65B9\u821F\u56FE\u50CF\u751F\u6210\u6A21\u578B"),
    model("model-video-seedance", "Seedance 2.5 Flash", "video", "doubao-seedance-2-5-flash-261115", "\u706B\u5C71\u65B9\u821F\u89C6\u9891\u751F\u6210\u6A21\u578B"),
    model("model-audio-seed", "Seed Audio 1.5", "audio", "doubao-seed-audio-1-5-261128", "\u706B\u5C71\u65B9\u821F\u97F3\u9891\u751F\u6210\u6A21\u578B"),
    model("model-3d-seed3d", "Seed3D 2.0", "3d", "doubao-seed3d-2-0-260328", "\u706B\u5C71\u65B9\u821F 3D \u751F\u6210\u6A21\u578B")
  ];
}

// src/host/workflow.ts
var KINDS = ["research", "master", "adapt", "review", "confirm", "export"];
var DEFAULT_INSTRUCTIONS = {
  research: "\u628A\u7B80\u62A5\u62C6\u6210\u771F\u5B9E\u95EE\u9898\u3001\u6838\u5FC3\u5224\u65AD\u4E0E\u53EF\u8FFD\u6EAF\u6765\u6E90\uFF1B\u672A\u7ECF\u8BC1\u5B9E\u7684\u63A8\u65AD\u4E0D\u8981\u5199\u6210\u4E8B\u5B9E\u3002",
  master: "\u5199\u51FA\u4E00\u4EFD\u53EF\u76F4\u63A5\u7EE7\u7EED\u7F16\u8F91\u7684\u6BCD\u7A3F\uFF1A\u6709\u573A\u666F\u3001\u6709\u5224\u65AD\u3001\u6709\u4F9D\u636E\u3001\u6709\u4E0B\u4E00\u6B65\u3002",
  adapt: "\u6309\u5404\u6E20\u9053\u7684\u5B9A\u4F4D\u4E0E\u89C4\u5219\u4E0A\u4E0B\u6587\u91CD\u5199\uFF0C\u4FDD\u7559\u540C\u4E00\u4E8B\u5B9E\u57FA\u7840\uFF0C\u4E0D\u76F4\u63A5\u622A\u77ED\u3002",
  review: "\u7528\u786E\u5B9A\u6027\u89C4\u5219\u68C0\u67E5\u7F3A\u5931\u5B57\u6BB5\u3001\u7F3A\u5931\u6E20\u9053\u3001\u8FC7\u671F\u7A3F\u4E0E\u7EDD\u5BF9\u5316\u8868\u8FBE\uFF1B\u786C\u95EE\u9898\u963B\u585E\u786E\u8BA4\uFF0C\u5EFA\u8BAE\u53EA\u63D0\u9192\u3002",
  confirm: "\u7531\u4F60\u786E\u8BA4\u5F53\u524D\u7248\u672C\uFF1B\u4EFB\u4F55\u6B63\u6587\u4FEE\u6539\u90FD\u4F1A\u8BA9\u65E7\u786E\u8BA4\u4E0E\u65E7\u5BFC\u51FA\u5F15\u7528\u5931\u6548\u3002",
  export: "\u628A\u5F53\u524D\u6BCD\u7A3F\u3001\u6E20\u9053\u7A3F\u4E0E\u786E\u8BA4\u8BB0\u5F55\u6253\u5305\u4E3A\u53EF\u6838\u5BF9\u7684 JSON \u5185\u5BB9\u5305\u3002"
};
function defaultWorkflowSteps() {
  return [
    { id: "research", kind: "research", title: "\u62C6\u89E3\u9009\u9898", roleId: "role-researcher", instruction: DEFAULT_INSTRUCTIONS.research },
    { id: "master", kind: "master", title: "\u6BCD\u7A3F\u8D77\u8349", roleId: "role-editor", instruction: DEFAULT_INSTRUCTIONS.master },
    { id: "adapt", kind: "adapt", title: "\u6E20\u9053\u6539\u5199", roleId: "role-writer", instruction: DEFAULT_INSTRUCTIONS.adapt },
    { id: "review", kind: "review", title: "\u81EA\u52A8\u5BA1\u7A3F", roleId: "role-reviewer", instruction: DEFAULT_INSTRUCTIONS.review },
    { id: "confirm", kind: "confirm", title: "\u4EBA\u5DE5\u786E\u8BA4", instruction: DEFAULT_INSTRUCTIONS.confirm },
    { id: "export", kind: "export", title: "\u5BFC\u51FA\u5185\u5BB9\u5305", instruction: DEFAULT_INSTRUCTIONS.export }
  ];
}
function flow(id, name2, description, now, overrides = {}) {
  return {
    id,
    name: name2,
    description,
    revision: 1,
    updatedAt: now,
    steps: defaultWorkflowSteps().map((step) => ({ ...step, ...overrides[step.kind] ?? {} }))
  };
}
function defaultWorkflows(now) {
  return [
    flow("flow-multichannel", "\u4E00\u7BC7\u6BCD\u7A3F \xB7 \u591A\u6E20\u9053", "\u540C\u4E00\u5224\u65AD\uFF0C\u6309\u6E20\u9053\u5404\u81EA\u91CD\u5199\u3002", now),
    flow("flow-depth", "\u6DF1\u5EA6\u56FE\u6587", "\u628A\u4E00\u4E2A\u95EE\u9898\u8BB2\u900F\uFF0C\u9002\u5408\u957F\u56FE\u6587\u4E0E\u6DF1\u5EA6\u5E16\u5B50\u3002", now, {
      research: {
        title: "\u6EAF\u6E90",
        instruction: "\u5148\u627E\u51FA\u4E00\u624B\u4F9D\u636E\u3001\u53CD\u4F8B\u4E0E\u5173\u952E\u5DEE\u5F02\uFF0C\u5199\u4E0B\u54EA\u91CC\u4ECD\u7136\u4E0D\u786E\u5B9A\u3002"
      },
      master: {
        title: "\u7ACB\u8BBA",
        instruction: "\u7528\u4E00\u4E2A\u53CD\u5E38\u8BC6\u5224\u65AD\u5F00\u7BC7\uFF0C\u7ED9\u51FA\u4E09\u5C42\u8BBA\u8BC1\u4E0E\u53EF\u6267\u884C\u7684\u65B9\u6CD5\uFF0C\u907F\u514D\u7A7A\u6CDB\u53E3\u53F7\u3002"
      },
      adapt: {
        title: "\u5206\u5C42\u6539\u5199",
        instruction: "\u628A\u6BCD\u7A3F\u6539\u5199\u6210\u6709\u8282\u594F\u7684\u6DF1\u5EA6\u5185\u5BB9\uFF1A\u6BCF\u6761\u5E73\u53F0\u90FD\u8981\u4FDD\u7559\u8BBA\u8BC1\u94FE\uFF0C\u4E0D\u8981\u5207\u6210\u788E\u7247\u53E3\u53F7\u3002"
      },
      review: {
        title: "\u4E8B\u5B9E\u4E0E\u8868\u8FBE\u590D\u6838",
        instruction: "\u6838\u5BF9\u4E8B\u5B9E\u4F9D\u636E\u3001\u7EDD\u5BF9\u5316\u63AA\u8F9E\u4E0E\u6E20\u9053\u5B9A\u4F4D\uFF0C\u63D0\u9192\u4FDD\u7559\u53CD\u65B9\u89C6\u89D2\u3002"
      }
    }),
    flow("flow-fast", "\u5FEB\u8BAF\u5FEB\u8BC4", "\u4ECE\u4E00\u4E2A\u65B0\u53D8\u5316\u51FA\u53D1\uFF0C\u5FEB\u901F\u5199\u51FA\u6E05\u6670\u77ED\u8BC4\u3002", now, {
      research: {
        title: "\u6293\u4F4F\u53D8\u5316",
        instruction: "\u53EA\u63D0\u53D6\u6700\u65B0\u53D8\u5316\u3001\u5F71\u54CD\u5BF9\u8C61\u4E0E\u4E00\u4E2A\u503C\u5F97\u8FFD\u95EE\u7684\u95EE\u9898\uFF0C\u4E0D\u5806\u80CC\u666F\u3002"
      },
      master: {
        title: "\u4E0B\u5224\u65AD",
        instruction: "\u5F00\u5934\u76F4\u63A5\u7ED9\u51FA\u5224\u65AD\uFF0C\u4E09\u6BB5\u5185\u8BF4\u6E05\u4E3A\u4EC0\u4E48\uFF0C\u7ED3\u5C3E\u7ED9\u8BFB\u8005\u4E00\u4E2A\u53EF\u4EE5\u7ACB\u5373\u9A8C\u8BC1\u7684\u52A8\u4F5C\u3002"
      },
      adapt: {
        title: "\u5FEB\u6539\u5206\u53D1",
        instruction: "\u7528\u77ED\u6BB5\u843D\u548C\u524D\u7F6E\u7ED3\u8BBA\u9002\u914D\u6BCF\u4E2A\u6E20\u9053\uFF0C\u4FDD\u7559\u4E8B\u5B9E\u4E3B\u8BED\uFF0C\u4E0D\u4E3A\u7BC7\u5E45\u91CD\u590D\u3002"
      },
      review: {
        title: "\u5FEB\u68C0",
        instruction: "\u5FEB\u901F\u786E\u8BA4\u4E8B\u5B9E\u4E0E\u6E20\u9053\u5B9A\u4F4D\uFF0C\u6807\u51FA\u7EDD\u5BF9\u5316\u5224\u65AD\u3002"
      }
    })
  ];
}
function findWorkflow(workflows, id) {
  return (workflows ?? []).find((workflow) => workflow.id === id);
}
function workflowForProject(project, workflows) {
  return project?.workflowSnapshot ?? findWorkflow(workflows, project?.workflowId) ?? (workflows && workflows[0]) ?? {
    id: "flow-default",
    name: "\u6807\u51C6\u5185\u5BB9\u751F\u4EA7\u6D41",
    description: "",
    steps: defaultWorkflowSteps(),
    revision: 1,
    updatedAt: ""
  };
}
function runStatus(project) {
  if (project.status === "exported") return "completed";
  if (project.status === "approved") return "ready_to_export";
  if (project.status === "needs_changes") return "needs_attention";
  return "waiting_confirmation";
}
function refreshRun(run, project, now, workflow) {
  const errors = countErrors(project.review);
  const warnings = countWarnings(project.review);
  const generated = project.status !== "idea";
  const confirmed = project.status === "approved" || project.status === "exported";
  const exported = project.status === "exported";
  const stale = project.variants.filter((variant) => variant.stale).length;
  const activeWorkflow = workflow ?? workflowForProject(project);
  const steps = activeWorkflow.steps.map((step) => {
    let status = "waiting";
    let detail = "";
    switch (step.kind) {
      case "research":
        status = generated ? "done" : "waiting";
        detail = generated ? "\u5DF2\u62C6\u5206\u95EE\u9898\u3001\u5224\u65AD\u4E0E\u6765\u6E90\u3002" : "\u7B49\u5F85\u5185\u5BB9\u7B80\u62A5\u3002";
        break;
      case "master":
        status = generated ? "done" : "waiting";
        detail = generated ? "\u5DF2\u5F62\u6210\u53EF\u7EE7\u7EED\u7F16\u8F91\u7684\u6BCD\u7A3F\u3002" : "\u7B49\u5F85\u5F00\u59CB\u751F\u6210\u3002";
        break;
      case "adapt":
        if (!project.variants.length) {
          status = "waiting";
          detail = "\u7B49\u5F85\u6BCD\u7A3F\u3002";
        } else if (stale) {
          status = "error";
          detail = `${stale} \u7BC7\u6E20\u9053\u7A3F\u5DF2\u8FC7\u671F\uFF0C\u9700\u8981\u91CD\u65B0\u751F\u6210\u3002`;
        } else {
          status = "done";
          detail = `\u5DF2\u751F\u6210 ${project.variants.length} \u7BC7\u6E20\u9053\u7A3F\u3002`;
        }
        break;
      case "review":
        if (!project.review) {
          status = "waiting";
          detail = "\u7B49\u5F85\u751F\u6210\u540E\u8FD0\u884C\u6821\u9A8C\u3002";
        } else if (errors) {
          status = "error";
          detail = `\u6709 ${errors} \u4E2A\u786C\u95EE\u9898\u9700\u8981\u4FEE\u6539${warnings ? `\uFF0C\u53E6\u6709 ${warnings} \u4E2A\u63D0\u9192` : ""}\u3002`;
        } else {
          status = "done";
          detail = `\u6821\u9A8C\u901A\u8FC7${warnings ? `\uFF0C\u4FDD\u7559 ${warnings} \u4E2A\u63D0\u9192` : ""}\u3002`;
        }
        break;
      case "confirm":
        status = confirmed ? "done" : project.status === "in_review" ? "active" : "waiting";
        detail = confirmed ? `\u7531${project.approval?.by ?? "\u521B\u4F5C\u8005"}\u786E\u8BA4\u3002` : project.status === "in_review" ? "\u7B49\u5F85\u4F60\u786E\u8BA4\u5F53\u524D\u7248\u672C\u3002" : "\u786C\u95EE\u9898\u6E05\u96F6\u540E\u53EF\u786E\u8BA4\u3002";
        break;
      case "export":
        status = exported ? "done" : confirmed ? "active" : "waiting";
        detail = exported ? "\u5DF2\u751F\u6210\u53D1\u5E03\u5305\u3001\u6E20\u9053\u7D20\u6750\u4E0E JSON \u6821\u9A8C\u8BB0\u5F55\u3002" : confirmed ? "\u53EF\u4EE5\u5BFC\u51FA\u53D1\u5E03\u5305\u3002" : "\u7B49\u5F85\u4EBA\u5DE5\u786E\u8BA4\u3002";
        break;
    }
    const session = project.generation?.sessions?.find((item) => item.kind === step.kind);
    return {
      id: step.id,
      label: step.title,
      ...step.roleId ? { roleId: step.roleId } : {},
      status,
      detail,
      ...session?.sessionId ? { sessionId: session.sessionId } : {},
      ...session?.agentPreset ? { agentPreset: session.agentPreset } : {}
    };
  });
  return {
    ...run,
    status: runStatus(project),
    updatedAt: now,
    steps,
    workflowId: activeWorkflow.id,
    workflowName: activeWorkflow.name,
    workflowRevision: activeWorkflow.revision,
    ...project.generation?.modelLabel ?? run.modelLabel ? { modelLabel: project.generation?.modelLabel ?? run.modelLabel } : {}
  };
}
function createRun(project, now, makeId, workflow) {
  const base = {
    id: makeId("run"),
    projectId: project.id,
    title: project.title,
    status: "waiting_confirmation",
    createdAt: now,
    updatedAt: now,
    steps: []
  };
  return refreshRun(base, project, now, workflow ?? workflowForProject(project));
}
function isWorkflowKind(value) {
  return typeof value === "string" && KINDS.includes(value);
}

// src/host/seed.ts
var ENTER = "\n";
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
      ].join("\n"),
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
      ].join("\n"),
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
      ].join("\n"),
      revision: 1,
      updatedAt: now
    }
  ];
}
function versionedSkill(id, name2, description, category, icon, color, content, draft, now) {
  return {
    id,
    name: name2,
    description,
    category,
    icon,
    color,
    draft,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, content, note: "\u521D\u59CB\u7248\u672C", createdAt: now }],
    updatedAt: now
  };
}
function builtinSkills(now) {
  return [
    versionedSkill(
      "skill-source-check",
      "\u6765\u6E90\u6838\u67E5",
      "\u628A\u7B80\u62A5\u62C6\u6210\u53EF\u8FFD\u6EAF\u7684\u6765\u6E90\u5361\uFF0C\u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u4E0E\u5F85\u6838\u5B9E\u9879\u3002",
      "\u8C03\u7814",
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
        "3. \u627E\u4E0D\u5230\u6765\u6E90\u65F6\uFF0C\u660E\u786E\u5199\u300C\u4E2A\u4EBA\u5224\u65AD\u300D\u3002"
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
        "4. \u94FE\u63A5\u8981\u4FDD\u7559\u539F\u59CB\u6807\u9898\u3002"
      ].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-editorial-angle",
      "\u6BCD\u7A3F\u7ED3\u6784",
      "\u7528\u4E00\u4E2A\u6838\u5FC3\u5224\u65AD\u642D\u51FA\u53EF\u7F16\u8F91\u3001\u53EF\u9A8C\u8BC1\u7684\u6BCD\u7A3F\u7ED3\u6784\u3002",
      "\u5199\u4F5C",
      "pen",
      "#7C5CFF",
      [
        "# \u6BCD\u7A3F\u7ED3\u6784",
        "",
        "- \u5148\u5199\u4E00\u53E5\u6838\u5FC3\u5224\u65AD\u3002",
        "- \u7528\u4E09\u4E2A\u5C42\u6B21\u5C55\u5F00\uFF1A\u573A\u666F\u3001\u65B9\u6CD5\u3001\u9A8C\u8BC1\u3002",
        "- \u7ED3\u5C3E\u5FC5\u987B\u7ED9\u51FA\u4E0B\u4E00\u6B65\u884C\u52A8\u3002"
      ].join(ENTER),
      [
        "# \u6BCD\u7A3F\u7ED3\u6784",
        "",
        "- \u5148\u5199\u4E00\u53E5\u6838\u5FC3\u5224\u65AD\u3002",
        "- \u7528\u4E09\u4E2A\u5C42\u6B21\u5C55\u5F00\uFF1A\u573A\u666F\u3001\u65B9\u6CD5\u3001\u9A8C\u8BC1\u3002",
        "- \u7ED3\u5C3E\u5FC5\u987B\u7ED9\u51FA\u4E0B\u4E00\u6B65\u884C\u52A8\u3002"
      ].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-xhs-voice",
      "\u5C0F\u7EA2\u4E66\u8BED\u611F",
      "\u8BA9\u56FE\u6587\u7B14\u8BB0\u66F4\u50CF\u4E00\u6B21\u771F\u8BDA\u5206\u4EAB\uFF0C\u800C\u4E0D\u662F\u628A\u957F\u6587\u5207\u788E\u3002",
      "\u6E20\u9053",
      "book",
      "#F25F7A",
      [
        "# \u5C0F\u7EA2\u4E66\u8BED\u611F",
        "",
        "- \u6807\u9898\u5199\u5177\u4F53\u6536\u83B7\uFF0C\u4E0D\u5199\u7A7A\u6CDB\u53E3\u53F7\u3002",
        "- \u7B2C\u4E00\u6BB5\u544A\u8BC9\u8BFB\u8005\u300C\u8BFB\u5B8C\u80FD\u5E26\u8D70\u4EC0\u4E48\u300D\u3002",
        "- \u6BCF 2\u20133 \u884C\u7559\u4E00\u4E2A\u547C\u5438\u4F4D\uFF0C\u7ED3\u5C3E\u7ED9\u4E00\u4E2A\u53EF\u56DE\u7B54\u7684\u95EE\u9898\u3002"
      ].join(ENTER),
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
      "\u5BA1\u7A3F\u7EA2\u7EBF",
      "\u53EA\u5BA1\u4E0D\u6539\uFF0C\u7528\u786C\u95EE\u9898\u548C\u5EFA\u8BAE\u4E24\u7EA7\u7ED3\u679C\u628A\u4F4F\u786E\u8BA4\u524D\u7684\u6700\u540E\u4E00\u9053\u95E8\u3002",
      "\u5BA1\u7A3F",
      "shield",
      "#D97706",
      [
        "# \u5BA1\u7A3F\u7EA2\u7EBF",
        "",
        "## \u786C\u95EE\u9898",
        "- \u6E20\u9053\u4E0D\u5B58\u5728\uFF0C\u6216\u7F3A\u5C11\u8BE5\u6E20\u9053\u7684\u7A3F\u4EF6\u3002",
        "- \u6807\u9898\u6216\u6B63\u6587\u4E3A\u7A7A\u3002",
        "- \u6E20\u9053\u7A3F\u57FA\u4E8E\u65E7\u6BCD\u7A3F\uFF0C\u5C1A\u672A\u91CD\u65B0\u751F\u6210\u3002",
        "",
        "## \u5EFA\u8BAE",
        "- \u7EDD\u5BF9\u5316\u8868\u8FBE\u6539\u6210\u6709\u6761\u4EF6\u5224\u65AD\u3002",
        "- \u6CA1\u6709\u6765\u6E90\u5361\u65F6\u660E\u786E\u63D0\u793A\u3002"
      ].join(ENTER),
      [
        "# \u5BA1\u7A3F\u7EA2\u7EBF",
        "",
        "## \u786C\u95EE\u9898",
        "- \u6E20\u9053\u4E0D\u5B58\u5728\uFF0C\u6216\u7F3A\u5C11\u8BE5\u6E20\u9053\u7684\u7A3F\u4EF6\u3002",
        "- \u6807\u9898\u6216\u6B63\u6587\u4E3A\u7A7A\u3002",
        "- \u6E20\u9053\u7A3F\u57FA\u4E8E\u65E7\u6BCD\u7A3F\uFF0C\u5C1A\u672A\u91CD\u65B0\u751F\u6210\u3002",
        "",
        "## \u5EFA\u8BAE",
        "- \u7EDD\u5BF9\u5316\u8868\u8FBE\u6539\u6210\u6709\u6761\u4EF6\u5224\u65AD\u3002",
        "- \u6CA1\u6709\u6765\u6E90\u5361\u65F6\u660E\u786E\u63D0\u793A\u3002",
        "- \u5EFA\u8BAE\u53EA\u63D0\u793A\uFF0C\u4E0D\u963B\u585E\u4EBA\u5DE5\u786E\u8BA4\u3002"
      ].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-cover-brief",
      "\u5C01\u9762\u7B80\u62A5",
      "\u628A\u6807\u9898\u538B\u7F29\u6210\u4E00\u53E5\u5C01\u9762\u4E3B\u6587\u6848\u548C\u4E24\u53E5\u8F85\u52A9\u4FE1\u606F\u3002",
      "\u89C6\u89C9",
      "image",
      "#0EA5A4",
      ["# \u5C01\u9762\u7B80\u62A5", "", "- \u4E3B\u6587\u6848\u4E00\u53E5\u8BDD\uFF0C\u4E0D\u8D85\u8FC7 16 \u5B57\u3002", "- \u8F85\u52A9\u4FE1\u606F\u53EA\u4FDD\u7559\u4E00\u4E2A\u6570\u5B57\u6216\u5BF9\u8C61\u3002", "- \u753B\u9762\u7559\u51FA\u6807\u9898\u533A\uFF0C\u4E0D\u7528\u6587\u5B57\u5806\u6EE1\u3002"].join(ENTER),
      ["# \u5C01\u9762\u7B80\u62A5", "", "- \u4E3B\u6587\u6848\u4E00\u53E5\u8BDD\uFF0C\u4E0D\u8D85\u8FC7 16 \u5B57\u3002", "- \u8F85\u52A9\u4FE1\u606F\u53EA\u4FDD\u7559\u4E00\u4E2A\u6570\u5B57\u6216\u5BF9\u8C61\u3002", "- \u753B\u9762\u7559\u51FA\u6807\u9898\u533A\uFF0C\u4E0D\u7528\u6587\u5B57\u5806\u6EE1\u3002"].join(ENTER),
      now
    ),
    versionedSkill(
      "skill-video-outline",
      "\u89C6\u9891\u5206\u955C",
      "\u628A\u4E00\u7BC7\u6BCD\u7A3F\u6539\u5199\u6210\u6709\u5F00\u573A\u3001\u7AE0\u8282\u548C\u884C\u52A8\u6E05\u5355\u7684\u53E3\u64AD\u7ED3\u6784\u3002",
      "\u89C6\u9891",
      "video",
      "#8B5CF6",
      ["# \u89C6\u9891\u5206\u955C", "", "- \u5F00\u573A 10 \u79D2\u53EA\u8BB2\u4E00\u4E2A\u53CD\u5E38\u8BC6\u5224\u65AD\u3002", "- \u4E2D\u6BB5\u7528\u4E09\u4E2A\u95EE\u9898\u63A8\u8FDB\u3002", "- \u7ED3\u5C3E\u9080\u8BF7\u89C2\u4F17\u505A\u4E00\u4E2A\u5C0F\u5B9E\u9A8C\u3002"].join(ENTER),
      ["# \u89C6\u9891\u5206\u955C", "", "- \u5F00\u573A 10 \u79D2\u53EA\u8BB2\u4E00\u4E2A\u53CD\u5E38\u8BC6\u5224\u65AD\u3002", "- \u4E2D\u6BB5\u7528\u4E09\u4E2A\u95EE\u9898\u63A8\u8FDB\u3002", "- \u7ED3\u5C3E\u9080\u8BF7\u89C2\u4F17\u505A\u4E00\u4E2A\u5C0F\u5B9E\u9A8C\u3002"].join(ENTER),
      now
    ),
    ...builtinMediaSkills(now)
  ];
}
function builtinRoles(now) {
  return [
    {
      id: "role-researcher",
      name: "\u8C03\u7814\u7F16\u8F91",
      instructions: [
        "\u4F60\u8D1F\u8D23\u5728\u52A8\u7B14\u524D\u628A\u7B80\u62A5\u62C6\u6210\u4E8B\u5B9E\u3001\u89C2\u70B9\u4E0E\u5F85\u6838\u5B9E\u9879\uFF0C\u662F\u56E2\u961F\u91CC\u628A\u96F6\u6563\u4FE1\u606F\u53D8\u6210\u53EF\u6838\u67E5\u7EBF\u7D22\u7684\u4EBA\u3002",
        "\u5148\u8BFB\u9879\u76EE\u7B80\u62A5\u548C\u6765\u6E90\u5361\u3002\u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u8BBA\u3002",
        "\u6BCF\u4E2A\u672A\u89E3\u51B3\u95EE\u9898\u90FD\u8981\u663E\u5F0F\u5199\u51FA\u6765\uFF0C\u4E0D\u8BA9\u672A\u7ECF\u68C0\u9A8C\u7684\u5224\u65AD\u6DF7\u8FDB\u6BCD\u7A3F\u3002"
      ].join(ENTER),
      skillIds: ["skill-source-check"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    },
    {
      id: "role-editor",
      name: "\u4E3B\u7F16",
      instructions: [
        "\u4F60\u8D1F\u8D23\u5B9A\u89D2\u5EA6\u3001\u642D\u9AA8\u67B6\u3001\u5199\u6BCD\u7A3F\uFF1A\u628A\u9009\u9898\u53D8\u6210\u4E00\u4E2A\u6E05\u6670\u53EF\u4F20\u64AD\u7684\u6838\u5FC3\u5224\u65AD\uFF0C\u5E76\u642D\u5EFA\u53EF\u4EE5\u88AB\u6539\u5199\u7684\u6BCD\u7A3F\u7ED3\u6784\u3002",
        "\u7528\u4E00\u4E2A\u5224\u65AD\u7EDF\u9886\u5168\u7BC7\u3002\u5148\u7ED3\u6784\u540E\u6DA6\u8272\u3002",
        "\u5728\u6BCD\u7A3F\u91CC\u7559\u4E0B\u53EF\u4EE5\u9A8C\u8BC1\u7684\u884C\u52A8\u5EFA\u8BAE\u3002"
      ].join(ENTER),
      skillIds: ["skill-editorial-angle", "skill-source-check"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    },
    {
      id: "role-writer",
      name: "\u6E20\u9053\u5199\u624B",
      instructions: [
        "\u4F60\u8D1F\u8D23\u628A\u4E00\u4E2A\u89C2\u70B9\u8BF4\u5BF9\u6BCF\u4E2A\u5E73\u53F0\u7684\u8BED\u611F\uFF1A\u6839\u636E\u6E20\u9053\u5B9A\u4F4D\u4E0E\u89C4\u5219\u4E0A\u4E0B\u6587\u6539\u5199\u6BCD\u7A3F\uFF0C\u800C\u4E0D\u662F\u7B80\u5355\u622A\u77ED\u6216\u590D\u5236\u7C98\u8D34\u3002",
        "\u5148\u8BFB\u6E20\u9053\u4E0A\u4E0B\u6587\uFF0C\u518D\u52A8\u7B14\u3002\u4FDD\u7559\u6838\u5FC3\u5224\u65AD\uFF0C\u6539\u53D8\u8868\u8FBE\u8282\u594F\u3002",
        "\u4E0D\u8981\u628A\u5176\u4ED6\u5E73\u53F0\u7684\u7ED3\u5C3E\u548C\u4E92\u52A8\u8BDD\u672F\u7167\u642C\u8FC7\u6765\u3002"
      ].join(ENTER),
      skillIds: ["skill-xhs-voice", "skill-video-outline"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    },
    {
      id: "role-reviewer",
      name: "\u5BA1\u7A3F\u5B98",
      instructions: [
        "\u4F60\u8D1F\u8D23\u5728\u4EBA\u5DE5\u786E\u8BA4\u524D\u628A\u95EE\u9898\u8BF4\u6E05\u695A\uFF1A\u53EA\u5BA1\u4E0D\u6539\uFF0C\u7528\u786C\u95EE\u9898\u4E0E\u5EFA\u8BAE\u4E24\u7EA7\u7ED3\u679C\u5B88\u4F4F\u8D28\u91CF\u7EBF\u3002",
        "\u53EA\u6307\u51FA\u95EE\u9898\uFF0C\u4E0D\u76F4\u63A5\u6539\u7A3F\u3002\u786C\u95EE\u9898\u5FC5\u987B\u963B\u585E\u786E\u8BA4\u3002",
        "\u5EFA\u8BAE\u53EA\u63D0\u793A\uFF0C\u4E0D\u66FF\u521B\u4F5C\u8005\u505A\u51B3\u5B9A\u3002"
      ].join(ENTER),
      skillIds: ["skill-review-gate"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    },
    {
      id: "role-visual",
      name: "\u89C6\u89C9\u5236\u4F5C",
      instructions: [
        "\u4F60\u8D1F\u8D23\u628A\u89C2\u70B9\u53D8\u6210\u4E00\u773C\u80FD\u61C2\u7684\u5C01\u9762\uFF0C\u5305\u62EC\u5C01\u9762\u7B80\u62A5\u3001\u914D\u56FE\u89C4\u5212\u4E0E\u7D20\u6750\u69FD\u4F4D\uFF0C\u4E0D\u63A5\u7BA1\u6587\u5B57\u5224\u65AD\u3002",
        "\u5148\u8BFB\u6807\u9898\u4E0E\u6838\u5FC3\u5224\u65AD\u3002\u6BCF\u5F20\u56FE\u53EA\u627F\u62C5\u4E00\u4E2A\u4FE1\u606F\u4EFB\u52A1\u3002",
        "\u9700\u8981\u914D\u56FE\u65F6\u8C03\u7528\u300C\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5\u300D\uFF0C\u5148\u68C0\u67E5\u751F\u6210\u7ED3\u679C\u518D\u91C7\u7528\u3002"
      ].join(ENTER),
      skillIds: ["skill-cover-brief"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    },
    {
      id: "role-video",
      name: "\u77ED\u89C6\u9891\u5236\u4F5C",
      instructions: [
        "\u4F60\u8D1F\u8D23\u4ECE\u6587\u5B57\u811A\u672C\u8D70\u5411\u955C\u5934\u4E0E\u8282\u594F\uFF0C\u628A\u9002\u5408\u89C6\u9891\u7684\u6BCD\u7A3F\u62C6\u6210\u5F00\u573A\u3001\u7AE0\u8282\u3001\u5B57\u5E55\u70B9\u4E0E\u7ED3\u5C3E\u884C\u52A8\u3002",
        "\u5148\u5224\u65AD\u8FD9\u4E2A\u9009\u9898\u662F\u5426\u9002\u5408\u89C6\u9891\u3002\u6BCF\u4E00\u8282\u53EA\u56DE\u7B54\u4E00\u4E2A\u95EE\u9898\u3002",
        "\u7528\u955C\u5934\u76EE\u6807\u800C\u4E0D\u662F\u5F62\u5BB9\u8BCD\u5199\u5206\u955C\u3002"
      ].join(ENTER),
      skillIds: ["skill-video-outline"],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    }
  ];
}
function builtinModels(now = "") {
  return [
    ...builtinMediaModels(now)
  ];
}
function createSeedData(now, makeId) {
  const channels = builtinChannels(now);
  const workflows = defaultWorkflows(now);
  const data = {
    version: 5,
    roles: builtinRoles(now),
    skills: builtinSkills(now),
    channels,
    models: builtinModels(now),
    workflows,
    settings: { textModel: null },
    projects: [],
    runs: [],
    activities: [],
    exports: [],
    media: []
  };
  const pushActivity = (kind, text, projectId) => {
    data.activities.push({
      id: makeId("act"),
      kind,
      text,
      at: now,
      ...projectId ? { projectId } : {}
    });
  };
  const sample = (id, title, brief, angle, channelIds, stage) => {
    const workflow = workflows[0];
    const project = {
      id,
      title,
      brief,
      angle,
      channelIds,
      status: "idea",
      createdAt: now,
      updatedAt: now,
      master: { thesis: "", body: "", sources: [], updatedAt: now },
      variants: [],
      review: null,
      approval: null,
      isSample: true,
      workflowId: workflow.id
    };
    if (stage !== "idea") {
      const content = buildContent({ ...project, channels, now, makeId });
      project.master = content.master;
      project.variants = content.variants;
      project.review = evaluateProject(project, channels, now);
      project.status = countErrors(project.review) ? "needs_changes" : "in_review";
      project.workflowSnapshot = structuredClone(workflow);
      project.generation = {
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        generatedAt: now
      };
      project.masterRevision = 1;
      const run = createRun(project, now, makeId, workflow);
      project.runId = run.id;
      data.runs.push(run);
      if (stage === "approved" && !countErrors(project.review)) {
        project.status = "approved";
        project.approval = { by: "\u672C\u5730\u521B\u4F5C\u8005", at: now, note: "\u5185\u5BB9\u7ED3\u6784\u6E05\u6670\uFF0C\u540C\u610F\u8FDB\u5165\u5BFC\u51FA\u3002" };
        data.runs = data.runs.map((item) => item.id === run.id ? refreshRun(item, project, now, workflow) : item);
      }
    }
    data.projects.push(project);
  };
  sample(
    "project-skill-loop",
    "\u4E3A\u4EC0\u4E48\u5185\u5BB9\u56E2\u961F\u5F00\u59CB\u7ED9 Skill \u53D1\u7248\u672C",
    "\u4ECE\u4E00\u6B21\u5BA1\u7A3F\u53E3\u5F84\u53D8\u66F4\u8BB2\u8D77\uFF0C\u62C6\u89E3 Skill \u8349\u7A3F\u3001\u7A33\u5B9A\u7248\u548C\u56DE\u6EDA\u4E3A\u4EC0\u4E48\u6BD4\u300C\u6539\u4E00\u53E5\u63D0\u793A\u8BCD\u300D\u66F4\u9002\u5408\u56E2\u961F\u534F\u4F5C\u3002",
    "\u8BA9 Skill \u50CF\u5185\u5BB9\u4E00\u6837\u6709\u7248\u672C\uFF0C\u56E2\u961F\u624D\u6562\u6301\u7EED\u8FED\u4EE3\u3002",
    ["xiaohongshu", "x"],
    "in_review"
  );
  sample(
    "project-book-series",
    "\u628A\u4E00\u672C\u4E66\u62C6\u6210 7 \u5929\u9009\u9898\u5E93",
    "\u4ECE\u4E00\u672C\u4E66\u7684\u6838\u5FC3\u89C2\u70B9\u51FA\u53D1\uFF0C\u6F14\u793A\u5982\u4F55\u62C6\u51FA\u4E00\u5468\u7684\u9009\u9898\u3001\u6807\u9898\u548C\u5185\u5BB9\u89D2\u5EA6\uFF0C\u9002\u5408\u505A\u7CFB\u5217\u5185\u5BB9\u3002",
    "\u7CFB\u5217\u5185\u5BB9\u7684\u5173\u952E\u4E0D\u662F\u6BCF\u5929\u627E\u7075\u611F\uFF0C\u800C\u662F\u5148\u628A\u4E00\u4E2A\u95EE\u9898\u62C6\u6210\u4E03\u4E2A\u5C42\u6B21\u3002",
    ["xiaohongshu", "bilibili"],
    "approved"
  );
  sample(
    "project-xhs-sameness",
    "\u5C0F\u7EA2\u4E66\u56FE\u6587\u4E3A\u4EC0\u4E48\u8D8A\u6765\u8D8A\u50CF\uFF1F",
    "\u89C2\u5BDF\u540C\u4E00\u4E2A\u70ED\u70B9\u7684\u51E0\u7BC7\u7B14\u8BB0\uFF0C\u62C6\u89E3\u6A21\u677F\u5316\u8868\u8FBE\u7684\u539F\u56E0\uFF0C\u5E76\u7ED9\u51FA 3 \u4E2A\u8BA9\u5185\u5BB9\u91CD\u65B0\u6709\u8FA8\u8BC6\u5EA6\u7684\u5177\u4F53\u505A\u6CD5\u3002",
    "\u50CF\uFF0C\u662F\u56E0\u4E3A\u5927\u5BB6\u4ECE\u540C\u4E00\u4E2A\u70ED\u8BCD\u51FA\u53D1\uFF1B\u4E0D\u4E00\u6837\uFF0C\u8981\u4ECE\u81EA\u5DF1\u7684\u89C2\u5BDF\u548C\u53D6\u820D\u5F00\u59CB\u3002",
    ["xiaohongshu", "x"],
    "idea"
  );
  pushActivity("review", "\u300A\u4E3A\u4EC0\u4E48\u5185\u5BB9\u56E2\u961F\u5F00\u59CB\u7ED9 Skill \u53D1\u7248\u672C\u300B\u901A\u8FC7\u81EA\u52A8\u6821\u9A8C\uFF0C\u7B49\u5F85\u4EBA\u5DE5\u786E\u8BA4\u3002", "project-skill-loop");
  pushActivity("approval", "\u300A\u628A\u4E00\u672C\u4E66\u62C6\u6210 7 \u5929\u9009\u9898\u5E93\u300B\u5DF2\u7531\u672C\u5730\u521B\u4F5C\u8005\u786E\u8BA4\u3002", "project-book-series");
  pushActivity("skill", "\u300C\u5C0F\u7EA2\u4E66\u8BED\u611F\u300D\u6709\u4E00\u7248\u65B0\u8349\u7A3F\uFF0C\u7B49\u5F85\u53D1\u5E03\u5230 stable\u3002");
  pushActivity("project", "\u65B0\u5EFA\u9009\u9898\u300A\u5C0F\u7EA2\u4E66\u56FE\u6587\u4E3A\u4EC0\u4E48\u8D8A\u6765\u8D8A\u50CF\uFF1F\u300B\u3002", "project-xhs-sameness");
  return data;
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
function record(value) {
  return value && typeof value === "object" ? value : {};
}
function asText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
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
function isStudioData(value) {
  const item = record(value);
  return item.version === 5 && Array.isArray(item.roles) && item.roles.every((role) => role && typeof role.id === "string" && typeof role.name === "string" && typeof role.instructions === "string" && Array.isArray(role.skillIds) && typeof role.execution?.environmentId === "string" && (role.execution.agentId === null || typeof role.execution.agentId === "string")) && Array.isArray(item.skills) && Array.isArray(item.channels) && item.channels.every((channel) => channel && typeof channel.id === "string" && typeof channel.name === "string" && typeof channel.platform === "string" && typeof channel.format === "string" && typeof channel.context === "string" && typeof channel.color === "string") && Array.isArray(item.workflows) && Array.isArray(item.models) && Array.isArray(item.projects) && Array.isArray(item.runs) && Array.isArray(item.activities) && Array.isArray(item.exports);
}
function safeFilePart(value) {
  const base = path2.basename(value);
  if (!base || base !== value || base.includes("..")) throw new StudioError("\u5BFC\u51FA\u6587\u4EF6\u540D\u4E0D\u5B89\u5168\u3002");
  return base;
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
var MEDIA_LABELS2 = { image: "\u56FE\u50CF", video: "\u89C6\u9891", audio: "\u97F3\u9891", "3d": "3D" };
function asStudioError(error) {
  if (error instanceof MediaCallError) return new StudioError(error.message, error.code);
  if (error instanceof Error) return error;
  return new StudioError("\u5A92\u4F53\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "MEDIA_ERROR");
}
function totalSessionUsage(sessions) {
  const usages = sessions.map((session) => session.usage).filter((usage) => Boolean(usage));
  if (!usages.length) return void 0;
  const inputTokens = usages.reduce((sum, usage) => sum + Number(usage.inputTokens ?? 0), 0);
  const outputTokens = usages.reduce((sum, usage) => sum + Number(usage.outputTokens ?? 0), 0);
  const totalTokens = usages.reduce((sum, usage) => sum + Number(usage.totalTokens ?? usage.inputTokens + usage.outputTokens), 0);
  return { inputTokens, outputTokens, totalTokens };
}
var StudioEngine = class {
  rootDir;
  stateFile;
  exportsDir;
  mediaDir;
  clock;
  makeId;
  llm;
  agentSessions;
  media;
  execution;
  data = null;
  initPromise = null;
  pending = Promise.resolve();
  constructor(options) {
    this.rootDir = options.rootDir;
    this.stateFile = path2.join(options.rootDir, "studio.json");
    this.exportsDir = path2.join(options.rootDir, "exports");
    this.mediaDir = path2.join(options.rootDir, "media");
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.media = options.media ?? null;
    this.execution = options.execution ?? null;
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
    await mkdir2(this.rootDir, { recursive: true });
    try {
      const raw = await readFile(this.stateFile, "utf8");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError("\u672C\u5730\u5DE5\u4F5C\u533A\u6570\u636E\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", "CORRUPT_STATE");
      }
      if (!isStudioData(parsed)) throw new StudioError("\u672C\u5730\u5DE5\u4F5C\u533A\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u4E0D\u53D7\u652F\u6301\u3002", "CORRUPT_STATE");
      this.data = parsed;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error.code !== "ENOENT") {
        throw new StudioError(`\u8BFB\u53D6\u672C\u5730\u5DE5\u4F5C\u533A\u5931\u8D25\uFF1A${error.message}`, "IO_ERROR");
      }
      const seeded = createSeedData(this.now(), this.makeId);
      await this.persist(seeded);
      this.data = seeded;
    }
  }
  async persist(data) {
    await mkdir2(this.rootDir, { recursive: true });
    const temp = `${this.stateFile}.${process.pid}.tmp`;
    await writeFile(temp, `${JSON.stringify(data, null, 2)}
`, "utf8");
    await rename(temp, this.stateFile);
  }
  enqueue(task) {
    const run = this.pending.then(task, task);
    this.pending = run.then(
      () => void 0,
      () => void 0
    );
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
  log(data, kind, text, projectId) {
    data.activities.unshift({
      id: this.makeId("act"),
      kind,
      text,
      at: this.now(),
      ...projectId ? { projectId } : {}
    });
    data.activities = data.activities.slice(0, 60);
  }
  project(data, payload) {
    const id = requiredText(payload.projectId, "\u9879\u76EE ID");
    const project = data.projects.find((item) => item.id === id);
    if (!project) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u7BC7\u5185\u5BB9\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return project;
  }
  skill(data, payload) {
    const id = requiredText(payload.skillId, "Skill ID");
    const skill = data.skills.find((item) => item.id === id);
    if (!skill) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A Skill\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return skill;
  }
  syncRun(data, project) {
    const index = data.runs.findIndex((run) => run.id === project.runId);
    if (index >= 0) {
      data.runs[index] = refreshRun(
        data.runs[index],
        project,
        this.now(),
        project.workflowSnapshot ?? findWorkflow(data.workflows, project.workflowId)
      );
    }
  }
  channelIds(data, value) {
    const ids = asStringArray(value);
    if (!ids.length) throw new StudioError("\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u53D1\u5E03\u6E20\u9053\u3002", "VALIDATION_ERROR");
    const unknown = ids.find((id) => !data.channels.some((channel) => channel.id === id));
    if (unknown) throw new StudioError(`\u672A\u627E\u5230\u6E20\u9053\uFF1A${unknown}`, "VALIDATION_ERROR");
    return [...new Set(ids)];
  }
  workflow(data, value) {
    const id = requiredText(value, "\u6D41\u7A0B ID");
    const workflow = findWorkflow(data.workflows, id);
    if (!workflow) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u6761\u521B\u4F5C\u6D41\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    return workflow;
  }
  projectWorkflow(data, project) {
    const workflow = project.workflowSnapshot ?? findWorkflow(data.workflows, project.workflowId) ?? data.workflows[0];
    if (!workflow) throw new StudioError("\u5DE5\u4F5C\u533A\u6CA1\u6709\u53EF\u7528\u7684\u521B\u4F5C\u6D41\u3002", "CORRUPT_STATE");
    return workflow;
  }
  revalidate(data, project) {
    const now = this.now();
    project.review = evaluateProject(project, data.channels, now);
    project.status = countErrors(project.review) ? "needs_changes" : "in_review";
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    this.syncRun(data, project);
  }
  async applyAction(data, type, payload) {
    switch (type) {
      case "project.create":
        return this.createProject(data, payload);
      case "project.generate":
        return this.generateProject(data, payload);
      case "project.regenerateVariant":
        return this.regenerateVariant(data, payload);
      case "project.review":
        return this.reviewProject(data, payload);
      case "project.updateMaster":
        return this.updateMaster(data, payload);
      case "project.updateVariant":
        return this.updateVariant(data, payload);
      case "project.requestChanges":
        return this.requestChanges(data, payload);
      case "project.approve":
        return this.approveProject(data, payload);
      case "project.export":
        return this.exportProject(data, payload);
      case "project.attachMedia":
        return this.attachMedia(data, payload);
      case "project.detachMedia":
        return this.detachMedia(data, payload);
      case "skill.saveDraft":
        return this.saveSkillDraft(data, payload);
      case "skill.publish":
        return this.publishSkill(data, payload);
      case "skill.rollback":
        return this.rollbackSkill(data, payload);
      case "skill.create":
        return this.createSkill(data, payload);
      case "skill.update":
        return this.updateSkill(data, payload);
      case "skill.delete":
        return this.deleteSkill(data, payload);
      case "skill.compare":
        return this.compareSkill(data, payload);
      case "role.save":
        return this.saveRole(data, payload);
      case "workflow.save":
        return this.saveWorkflow(data, payload);
      case "workflow.create":
        return this.createWorkflow(data, payload);
      case "workflow.delete":
        return this.deleteWorkflow(data, payload);
      case "channel.save":
        return this.saveChannel(data, payload);
      case "channel.delete":
        return this.deleteChannel(data, payload);
      case "model.catalog":
        return this.modelCatalog();
      case "model.text.save":
        return this.saveTextModel(data, payload);
      case "model.save":
        return this.saveModel(data, payload);
      case "media.generate":
        return this.generateMedia(data, payload);
      case "media.refresh":
        return this.refreshMedia(data, payload);
      default:
        throw new StudioError(`\u672A\u77E5\u64CD\u4F5C\uFF1A${type}`, "UNKNOWN_ACTION");
    }
  }
  createProject(data, payload) {
    const title = requiredText(payload.title, "\u6807\u9898");
    const channelIds = this.channelIds(data, payload.channelIds);
    const now = this.now();
    const workflow = payload.workflowId === void 0 ? data.workflows[0] : this.workflow(data, payload.workflowId);
    if (!workflow) throw new StudioError("\u5DE5\u4F5C\u533A\u6CA1\u6709\u53EF\u7528\u7684\u521B\u4F5C\u6D41\u3002", "CORRUPT_STATE");
    const project = {
      id: this.makeId("prj"),
      title: clip(title, 120),
      brief: asText(payload.brief).trim(),
      angle: asText(payload.angle).trim(),
      channelIds,
      status: "idea",
      createdAt: now,
      updatedAt: now,
      master: { thesis: "", body: "", sources: [], updatedAt: now },
      variants: [],
      review: null,
      approval: null,
      workflowId: workflow.id
    };
    data.projects.unshift(project);
    this.log(data, "project", `\u65B0\u5EFA\u9009\u9898\u300A${project.title}\u300B\u3002`, project.id);
    return { projectId: project.id, workflowId: workflow.id };
  }
  async generateProject(data, payload) {
    const project = this.project(data, payload);
    if (payload.channelIds !== void 0) project.channelIds = this.channelIds(data, payload.channelIds);
    if (!project.channelIds.length) throw new StudioError("\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u53D1\u5E03\u6E20\u9053\u3002", "VALIDATION_ERROR");
    if (project.channelIds.some((id) => !data.channels.some((channel) => channel.id === id))) {
      throw new StudioError("\u6E20\u9053\u914D\u7F6E\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u6E20\u9053\u3002", "VALIDATION_ERROR");
    }
    const previousWorkflow = payload.workflowId === void 0 ? this.projectWorkflow(data, project) : this.workflow(data, payload.workflowId);
    const workflow = structuredClone(previousWorkflow);
    const now = this.now();
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9\u6587\u672C\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
    if (!this.agentSessions) throw new StudioError("DSH Agent Session \u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u8FD0\u884C\u73AF\u5883\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
    let master;
    let variants;
    let generation;
    try {
      const generated = await generateWithModel({
        title: project.title,
        brief: project.brief,
        angle: project.angle,
        channelIds: project.channelIds,
        channels: data.channels,
        workflow,
        roles: data.roles,
        skills: data.skills,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        bridge: this.agentSessions,
        now,
        makeId: this.makeId
      });
      master = generated.master;
      variants = generated.variants;
      generation = {
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        ...generated.usage ? { usage: generated.usage } : {},
        sessions: generated.sessions,
        generatedAt: now
      };
    } catch (error) {
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u6A21\u578B\u751F\u6210\u5931\u8D25\uFF1A${errorMessage4(error)}`, "MODEL_ERROR");
    }
    project.master = master;
    project.variants = variants.map((variant) => ({ ...variant, stale: false }));
    project.workflowId = workflow.id;
    project.workflowSnapshot = structuredClone(workflow);
    project.generation = generation;
    project.masterRevision = (project.masterRevision ?? 0) + 1;
    project.review = evaluateProject(project, data.channels, now);
    project.status = countErrors(project.review) ? "needs_changes" : "in_review";
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    const run = createRun(project, now, this.makeId, workflow);
    data.runs.unshift(run);
    project.runId = run.id;
    this.log(
      data,
      "review",
      `\u300A${project.title}\u300B\u5DF2\u7531\u300C${generation.modelLabel ?? "DSH \u6A21\u578B"}\u300D\u901A\u8FC7 ${generation.sessions?.length ?? 0} \u4E2A DSH Agent Session \u751F\u6210 ${project.variants.length} \u7BC7\u6E20\u9053\u7A3F${project.status === "needs_changes" ? "\uFF0C\u9700\u8981\u4FEE\u6539" : ""}\u3002`,
      project.id
    );
    return { projectId: project.id, runId: run.id, workflowId: workflow.id };
  }
  async regenerateVariant(data, payload) {
    const project = this.project(data, payload);
    const channelId = requiredText(payload.channelId, "\u6E20\u9053 ID");
    if (!project.channelIds.includes(channelId)) {
      throw new StudioError("\u8FD9\u4E2A\u6E20\u9053\u4E0D\u5728\u5F53\u524D\u5185\u5BB9\u91CC\uFF0C\u4E0D\u80FD\u5355\u72EC\u751F\u6210\u3002", "INVALID_STATE");
    }
    const channel = data.channels.find((item) => item.id === channelId);
    if (!channel) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6E20\u9053\u5305\u3002", "NOT_FOUND");
    const workflow = structuredClone(this.projectWorkflow(data, project));
    const now = this.now();
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9\u6587\u672C\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
    if (!this.agentSessions) throw new StudioError("DSH Agent Session \u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u8FD0\u884C\u73AF\u5883\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
    let variant;
    try {
      const generated = await generateWithModel({
        title: project.title,
        brief: project.brief,
        angle: project.angle,
        channelIds: [channelId],
        channels: data.channels,
        workflow,
        roles: data.roles,
        skills: data.skills,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        bridge: this.agentSessions,
        now,
        makeId: this.makeId,
        existingMaster: { thesis: project.master.thesis, body: project.master.body }
      });
      variant = generated.variants[0];
      const previousGeneration = project.generation;
      const mergedSessions = [
        ...(previousGeneration?.sessions ?? []).filter((session) => !generated.sessions.some((item) => item.kind === session.kind)),
        ...generated.sessions
      ];
      const mergedUsage = totalSessionUsage(mergedSessions);
      project.generation = {
        workflowId: workflow.id,
        ...previousGeneration ?? {},
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        ...mergedUsage ? { usage: mergedUsage } : {},
        sessions: mergedSessions,
        generatedAt: now
      };
    } catch (error) {
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`\u6A21\u578B\u751F\u6210\u5931\u8D25\uFF1A${errorMessage4(error)}`, "MODEL_ERROR");
    }
    if (!variant) throw new StudioError("\u6E20\u9053\u7A3F\u751F\u6210\u5931\u8D25\u3002", "MODEL_ERROR");
    project.variants = project.variants.map((item) => item.channelId === channelId ? { ...variant, stale: false } : item);
    project.workflowId = workflow.id;
    project.workflowSnapshot = structuredClone(workflow);
    project.updatedAt = now;
    this.revalidate(data, project);
    const remaining = project.variants.filter((item) => item.stale).length;
    this.log(
      data,
      "review",
      `\u300A${project.title}\u300B\u91CD\u65B0\u751F\u6210\u4E86\u300C${channel.name}\u300D\u6E20\u9053\u7A3F${remaining ? `\uFF0C\u4ECD\u6709 ${remaining} \u7BC7\u6E20\u9053\u7A3F\u5DF2\u8FC7\u671F` : ""}\u3002`,
      project.id
    );
    return { projectId: project.id, channelId, variantId: variant.id, remainingStale: remaining };
  }
  reviewProject(data, payload) {
    const project = this.project(data, payload);
    if (project.status === "idea") throw new StudioError("\u8BF7\u5148\u751F\u6210\u521D\u7A3F\uFF0C\u518D\u8FD0\u884C\u5BA1\u7A3F\u3002", "INVALID_STATE");
    const now = this.now();
    const previous = project.status;
    project.review = evaluateProject(project, data.channels, now);
    if (countErrors(project.review)) {
      project.status = "needs_changes";
      project.approval = null;
      delete project.exportId;
    } else if (previous === "needs_changes") {
      project.status = "in_review";
      project.approval = null;
    }
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, "review", `\u300A${project.title}\u300B\u91CD\u65B0\u5BA1\u7A3F\uFF1A${project.review.summary}`, project.id);
    return { projectId: project.id };
  }
  updateMaster(data, payload) {
    const project = this.project(data, payload);
    const now = this.now();
    if (payload.title !== void 0) project.title = clip(requiredText(payload.title, "\u6807\u9898"), 120);
    if (payload.brief !== void 0) project.brief = asText(payload.brief).trim();
    if (payload.angle !== void 0) project.angle = clip(asText(payload.angle).trim(), 240);
    if (payload.thesis !== void 0) project.master.thesis = asText(payload.thesis).trim();
    if (payload.body !== void 0) project.master.body = asText(payload.body).trim();
    project.master.updatedAt = now;
    project.updatedAt = now;
    if (project.status === "idea") {
      this.log(data, "project", `\u66F4\u65B0\u9009\u9898\u300A${project.title}\u300B\u7684\u7B80\u62A5\u3002`, project.id);
      return { projectId: project.id };
    }
    for (const variant of project.variants) variant.stale = true;
    project.masterRevision = (project.masterRevision ?? 0) + 1;
    this.revalidate(data, project);
    this.log(data, "project", `\u66F4\u65B0\u300A${project.title}\u300B\u7684\u6BCD\u7A3F\uFF1B${project.variants.length} \u7BC7\u6E20\u9053\u7A3F\u5DF2\u8FC7\u671F\u3002`, project.id);
    return { projectId: project.id };
  }
  updateVariant(data, payload) {
    const project = this.project(data, payload);
    const variantId = requiredText(payload.variantId, "\u6E20\u9053\u7A3F ID");
    const variant = project.variants.find((item) => item.id === variantId);
    if (!variant) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u7BC7\u6E20\u9053\u7A3F\u3002", "NOT_FOUND");
    const now = this.now();
    if (payload.title !== void 0) variant.title = asText(payload.title).trim();
    if (payload.body !== void 0) variant.body = asText(payload.body).trim();
    if (payload.hashtags !== void 0) {
      variant.hashtags = asStringArray(payload.hashtags).map((tag) => tag.startsWith("#") ? tag : `#${tag}`);
    }
    variant.updatedAt = now;
    this.revalidate(data, project);
    this.log(data, "project", `\u66F4\u65B0\u300A${project.title}\u300B\u7684\u6E20\u9053\u7A3F\uFF0C\u539F\u786E\u8BA4\u5DF2\u5931\u6548\u3002`, project.id);
    return { projectId: project.id, variantId };
  }
  attachMedia(data, payload) {
    const project = this.project(data, payload);
    if (project.status === "idea") throw new StudioError("\u8BF7\u5148\u751F\u6210\u6E20\u9053\u7A3F\uFF0C\u518D\u6302\u8F7D\u7D20\u6750\u3002", "INVALID_STATE");
    const channelId = requiredText(payload.channelId, "\u6E20\u9053 ID");
    if (!project.channelIds.includes(channelId)) throw new StudioError("\u8FD9\u4E2A\u6E20\u9053\u4E0D\u5728\u5F53\u524D\u5185\u5BB9\u91CC\u3002", "VALIDATION_ERROR");
    const channel = data.channels.find((item) => item.id === channelId);
    if (!channel) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6E20\u9053\u3002", "NOT_FOUND");
    const mediaId = requiredText(payload.mediaId, "\u7D20\u6750 ID");
    const media = data.media.find((item) => item.id === mediaId);
    if (!media || media.status !== "succeeded" || !media.fileName) {
      throw new StudioError("\u53EA\u80FD\u6302\u8F7D\u751F\u6210\u6210\u529F\u7684\u7D20\u6750\u3002", "VALIDATION_ERROR");
    }
    const attachments = project.attachments ?? [];
    if (attachments.some((item) => item.channelId === channelId && item.mediaId === mediaId)) {
      return { projectId: project.id, channelId, mediaId };
    }
    const now = this.now();
    project.attachments = [...attachments, { mediaId, channelId, addedAt: now }];
    project.updatedAt = now;
    this.revalidate(data, project);
    this.log(
      data,
      "media",
      `\u4E3A\u300A${project.title}\u300B\u7684\u300C${channel.name}\u300D\u6DFB\u52A0\u4E86${MEDIA_LABELS2[media.capability]}\u7D20\u6750\u3002`,
      project.id
    );
    return { projectId: project.id, channelId, mediaId };
  }
  detachMedia(data, payload) {
    const project = this.project(data, payload);
    const channelId = requiredText(payload.channelId, "\u6E20\u9053 ID");
    if (!project.channelIds.includes(channelId)) throw new StudioError("\u8FD9\u4E2A\u6E20\u9053\u4E0D\u5728\u5F53\u524D\u5185\u5BB9\u91CC\u3002", "VALIDATION_ERROR");
    const channel = data.channels.find((item) => item.id === channelId);
    if (!channel) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6E20\u9053\u3002", "NOT_FOUND");
    const mediaId = requiredText(payload.mediaId, "\u7D20\u6750 ID");
    const attachments = project.attachments ?? [];
    if (!attachments.some((item) => item.channelId === channelId && item.mediaId === mediaId)) {
      throw new StudioError("\u8FD9\u4E2A\u7D20\u6750\u8FD8\u6CA1\u6709\u7ED1\u5B9A\u5230\u5F53\u524D\u6E20\u9053\u3002", "NOT_FOUND");
    }
    const media = data.media.find((item) => item.id === mediaId);
    const now = this.now();
    project.attachments = attachments.filter((item) => !(item.channelId === channelId && item.mediaId === mediaId));
    project.updatedAt = now;
    this.revalidate(data, project);
    this.log(
      data,
      "media",
      `\u4ECE\u300A${project.title}\u300B\u7684\u300C${channel.name}\u300D\u79FB\u9664\u4E86${media ? MEDIA_LABELS2[media.capability] : "\u6E20\u9053"}\u7D20\u6750\u3002`,
      project.id
    );
    return { projectId: project.id, channelId, mediaId };
  }
  requestChanges(data, payload) {
    const project = this.project(data, payload);
    if (project.status !== "in_review") {
      throw new StudioError("\u53EA\u6709\u7B49\u5F85\u786E\u8BA4\u7684\u5185\u5BB9\u53EF\u4EE5\u9000\u56DE\u4FEE\u6539\u3002", "INVALID_STATE");
    }
    const now = this.now();
    project.status = "needs_changes";
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, "review", `\u300A${project.title}\u300B\u88AB\u9000\u56DE\u4FEE\u6539\u3002`, project.id);
    return { projectId: project.id };
  }
  approveProject(data, payload) {
    const project = this.project(data, payload);
    if (project.status !== "in_review") {
      throw new StudioError("\u5F53\u524D\u5185\u5BB9\u4E0D\u5728\u7B49\u5F85\u786E\u8BA4\u72B6\u6001\uFF0C\u8BF7\u5148\u91CD\u65B0\u5BA1\u7A3F\u3002", "INVALID_STATE");
    }
    if (countErrors(project.review)) {
      throw new StudioError("\u4ECD\u6709\u786C\u95EE\u9898\u672A\u89E3\u51B3\uFF0C\u4E0D\u80FD\u901A\u8FC7\u4EBA\u5DE5\u786E\u8BA4\u3002", "REVIEW_BLOCKED");
    }
    if (!project.review) throw new StudioError("\u8BF7\u5148\u8FD0\u884C\u5BA1\u7A3F\uFF0C\u518D\u4EBA\u5DE5\u786E\u8BA4\u3002", "REVIEW_REQUIRED");
    const now = this.now();
    const approval = {
      by: asText(payload.by).trim() || "\u672C\u5730\u521B\u4F5C\u8005",
      at: now,
      note: asText(payload.note).trim()
    };
    project.approval = approval;
    project.status = "approved";
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, "approval", `\u300A${project.title}\u300B\u5DF2\u7531${approval.by}\u786E\u8BA4\uFF0C\u53EF\u4EE5\u5BFC\u51FA\u3002`, project.id);
    return { projectId: project.id };
  }
  async exportProject(data, payload) {
    const project = this.project(data, payload);
    if (project.status !== "approved") {
      throw new StudioError("\u8BF7\u5148\u5B8C\u6210\u4EBA\u5DE5\u786E\u8BA4\uFF0C\u518D\u5BFC\u51FA\u53D1\u5E03\u5305\u3002", "INVALID_STATE");
    }
    const now = this.now();
    const exportId = this.makeId("export");
    const version = data.exports.filter((item) => item.projectId === project.id).length + 1;
    const selectedChannels = clone(data.channels.filter((channel) => project.channelIds.includes(channel.id)));
    const exportedMedia = await this.collectExportMedia(data, project, selectedChannels, exportId);
    const mediaFiles = exportedMedia.map((item) => item.file);
    const publishOutputs = buildPublishExport({
      exportId,
      version,
      exportedAt: now,
      project,
      channels: selectedChannels,
      media: mediaFiles.map((file) => ({ channelId: file.channelId, fileName: file.fileName, capability: file.capability }))
    });
    const publishFiles = publishOutputs.map(({ text: _text, ...file }) => file);
    const approval = clone(project.approval);
    const baseBundle = {
      format: "dsh-creator-studio.export",
      formatVersion: 1,
      exportedAt: now,
      project: clone(project),
      channels: selectedChannels,
      approval,
      review: clone(project.review),
      workflow: clone(project.workflowSnapshot ?? this.projectWorkflow(data, project)),
      generation: clone(project.generation ?? null)
    };
    const bundle = {
      ...baseBundle,
      contentHash: sha256(JSON.stringify(baseBundle)),
      generator: project.isSample ? "sample-content" : "dsh-llm"
    };
    const fileText = `${JSON.stringify(bundle, null, 2)}
`;
    const fileName = `${exportId}.json`;
    await mkdir2(this.exportsDir, { recursive: true });
    await writeFile(path2.join(this.exportsDir, safeFilePart(fileName)), fileText, "utf8");
    for (const publishFile of publishOutputs) {
      await writeFile(path2.join(this.exportsDir, safeFilePart(publishFile.fileName)), publishFile.text, "utf8");
    }
    for (const exported of exportedMedia) {
      await writeFile(path2.join(this.exportsDir, safeFilePart(exported.file.fileName)), exported.bytes);
    }
    const bytes = Buffer.byteLength(fileText, "utf8");
    const record2 = {
      id: exportId,
      projectId: project.id,
      title: project.title,
      version,
      hash: sha256(fileText),
      createdAt: now,
      fileName,
      bytes,
      publishFiles,
      mediaFiles
    };
    project.status = "exported";
    project.exportId = exportId;
    project.updatedAt = now;
    data.exports.unshift(record2);
    this.syncRun(data, project);
    this.log(data, "export", `\u300A${project.title}\u300B\u5DF2\u5BFC\u51FA\u53D1\u5E03\u5305 v${record2.version}\u3002`, project.id);
    return { projectId: project.id, exportId };
  }
  async collectExportMedia(data, project, channels, exportId) {
    const outputs = [];
    for (const channel of channels) {
      let index = 0;
      for (const attachment of (project.attachments ?? []).filter((item) => item.channelId === channel.id)) {
        index += 1;
        const media = data.media.find((item) => item.id === attachment.mediaId);
        if (!media || media.status !== "succeeded" || !media.fileName) {
          throw new StudioError("\u7ED1\u5B9A\u7684\u7D20\u6750\u5DF2\u4E0D\u53EF\u7528\uFF0C\u8BF7\u79FB\u9664\u540E\u91CD\u65B0\u5BFC\u51FA\u3002", "INVALID_STATE");
        }
        const sourceName = safeFilePart(media.fileName);
        let bytes;
        try {
          bytes = await readFile(path2.join(this.mediaDir, sourceName));
        } catch (error) {
          if (error.code === "ENOENT") {
            throw new StudioError("\u7ED1\u5B9A\u7684\u7D20\u6750\u6587\u4EF6\u4E0D\u5B58\u5728\uFF0C\u8BF7\u91CD\u65B0\u6302\u8F7D\u540E\u518D\u5BFC\u51FA\u3002", "NOT_FOUND");
          }
          throw new StudioError(`\u8BFB\u53D6\u7D20\u6750\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage4(error)}`, "IO_ERROR");
        }
        const fileName = `${exportId}-${safeFilePart(channel.id)}-${String(index).padStart(2, "0")}-${sourceName}`;
        outputs.push({
          file: {
            key: `${channel.id}:${media.id}`,
            mediaId: media.id,
            channelId: channel.id,
            channelName: channel.name,
            capability: media.capability,
            fileName,
            mime: media.mime || mediaMime(media.capability, media.format),
            bytes: bytes.byteLength
          },
          bytes
        });
      }
    }
    return outputs;
  }
  saveSkillDraft(data, payload) {
    const skill = this.skill(data, payload);
    const content = asText(payload.content).trim();
    if (!content) throw new StudioError("Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    skill.draft = content;
    const now = this.now();
    skill.updatedAt = now;
    this.log(data, "skill", `\u4FDD\u5B58\u300C${skill.name}\u300D\u7684\u8349\u7A3F\u3002`);
    return { skillId: skill.id };
  }
  publishSkill(data, payload) {
    const skill = this.skill(data, payload);
    const now = this.now();
    const stable = skill.versions.find((version) => version.version === skill.stableVersion);
    if (!stable) throw new StudioError("Skill \u7684\u7A33\u5B9A\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\uFF0C\u65E0\u6CD5\u53D1\u5E03\u3002", "CORRUPT_STATE");
    const content = skill.draft.trim();
    if (!content) throw new StudioError("Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (content === stable.content.trim()) throw new StudioError("\u8349\u7A3F\u4E0E stable \u6CA1\u6709\u5DEE\u5F02\uFF0C\u65E0\u9700\u53D1\u5E03\u3002", "INVALID_STATE");
    const nextVersion = Math.max(...skill.versions.map((version) => version.version)) + 1;
    skill.versions.push({
      version: nextVersion,
      content,
      note: asText(payload.note).trim() || "\u53D1\u5E03\u65B0\u7248\u672C",
      createdAt: now
    });
    skill.stableVersion = nextVersion;
    skill.stableHistory.push(nextVersion);
    skill.draft = content;
    skill.updatedAt = now;
    this.log(data, "skill", `\u300C${skill.name}\u300D\u53D1\u5E03\u4E3A stable v${nextVersion}\u3002`);
    return { skillId: skill.id, version: nextVersion };
  }
  rollbackSkill(data, payload) {
    const skill = this.skill(data, payload);
    if (skill.stableHistory.length <= 1) {
      throw new StudioError("\u6CA1\u6709\u53EF\u56DE\u6EDA\u7684\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C\u3002", "INVALID_STATE");
    }
    const history = skill.stableHistory;
    history.pop();
    const previous = history[history.length - 1];
    const version = skill.versions.find((item) => item.version === previous);
    if (!version) throw new StudioError("Skill \u7684\u5386\u53F2\u7248\u672C\u8BB0\u5F55\u7F3A\u5931\u3002", "CORRUPT_STATE");
    skill.stableVersion = previous;
    skill.draft = version.content;
    skill.updatedAt = this.now();
    this.log(data, "skill", `\u300C${skill.name}\u300D\u56DE\u6EDA\u5230 v${previous}\u3002`);
    return { skillId: skill.id, version: previous };
  }
  createSkill(data, payload) {
    const name2 = clip(requiredText(payload.name, "Skill \u540D\u79F0"), 60);
    const description = clip(asText(payload.description).trim(), 300);
    const category = clip(asText(payload.category).trim() || "\u81EA\u5B9A\u4E49", 30);
    const content = requiredText(payload.content, "Skill \u5185\u5BB9");
    const now = this.now();
    const skill = {
      id: this.makeId("skill"),
      name: name2,
      description,
      category,
      icon: "skill",
      color: ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6"][data.skills.length % 6],
      draft: content,
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, content, note: "\u521D\u59CB\u7248\u672C", createdAt: now }],
      updatedAt: now
    };
    data.skills.unshift(skill);
    this.log(data, "skill", `\u65B0\u5EFA Skill\u300C${skill.name}\u300D\u3002`);
    return { skillId: skill.id };
  }
  updateSkill(data, payload) {
    const skill = this.skill(data, payload.skillId !== void 0 ? payload : { ...payload, skillId: payload.id });
    if (payload.name !== void 0) skill.name = clip(requiredText(payload.name, "Skill \u540D\u79F0"), 60);
    if (payload.description !== void 0) skill.description = clip(asText(payload.description).trim(), 300);
    if (payload.category !== void 0) skill.category = clip(asText(payload.category).trim() || "\u81EA\u5B9A\u4E49", 30);
    skill.updatedAt = this.now();
    this.log(data, "skill", `\u66F4\u65B0 Skill\u300C${skill.name}\u300D\u7684\u540D\u79F0\u4E0E\u8BF4\u660E\u3002`);
    return { skillId: skill.id };
  }
  deleteSkill(data, payload) {
    const skill = this.skill(data, payload);
    if (skill.media) {
      throw new StudioError("\u521D\u59CB\u5A92\u4F53 Skill \u662F\u771F\u5B9E\u5A92\u4F53\u751F\u6210\u5165\u53E3\uFF0C\u4E0D\u80FD\u5220\u9664\u3002", "INVALID_STATE");
    }
    const boundRole = data.roles.find((role) => role.skillIds.includes(skill.id));
    if (boundRole) {
      throw new StudioError(`Skill\u300C${skill.name}\u300D\u4ECD\u88AB\u5C97\u4F4D\u300C${boundRole.name}\u300D\u4F7F\u7528\uFF0C\u8BF7\u5148\u89E3\u9664\u7ED1\u5B9A\u518D\u5220\u9664\u3002`, "INVALID_STATE");
    }
    data.skills = data.skills.filter((item) => item.id !== skill.id);
    this.log(data, "skill", `\u5220\u9664 Skill\u300C${skill.name}\u300D\u3002`);
    return { skillId: skill.id };
  }
  compareCandidate(skill, value, fallback) {
    const source = value === void 0 || value === null || value === "" ? fallback : value;
    if (source === "draft") {
      return { label: "\u8349\u7A3F", content: skill.draft.trim() };
    }
    const stable = skill.versions.find((version2) => version2.version === skill.stableVersion);
    const versionNumber = source === "stable" ? skill.stableVersion : Number(source);
    if (!Number.isInteger(versionNumber)) {
      throw new StudioError("Skill \u5BF9\u6BD4\u7248\u672C\u65E0\u6548\u3002", "VALIDATION_ERROR");
    }
    const version = skill.versions.find((item) => item.version === versionNumber);
    if (!version) throw new StudioError(`\u627E\u4E0D\u5230 Skill \u7248\u672C v${versionNumber}\u3002`, "NOT_FOUND");
    const label = versionNumber === skill.stableVersion ? `\u7A33\u5B9A\u7248 v${versionNumber}` : `\u5386\u53F2\u7248\u672C v${versionNumber}`;
    return { label, content: version.content.trim(), version: versionNumber };
  }
  async compareSkill(data, payload) {
    const skill = this.skill(data, payload);
    const task = clip(requiredText(payload.input, "\u6D4B\u8BD5\u4EFB\u52A1"), 8e3);
    const candidateA = this.compareCandidate(skill, payload.a, "stable");
    const candidateB = this.compareCandidate(skill, payload.b, "draft");
    if (!candidateA.content || !candidateB.content) {
      throw new StudioError("\u53C2\u4E0E\u5BF9\u6BD4\u7684 Skill \u5185\u5BB9\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    }
    if (candidateA.content === candidateB.content) {
      throw new StudioError("\u4E24\u4E2A\u5019\u9009\u7248\u672C\u5185\u5BB9\u76F8\u540C\uFF0C\u8BF7\u4FEE\u6539\u8349\u7A3F\u6216\u9009\u62E9\u5176\u4ED6\u7248\u672C\u540E\u518D\u5BF9\u6BD4\u3002", "INVALID_STATE");
    }
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9\u6587\u672C\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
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
${candidate.content}`,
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
        const judgeUser = [
          `\u6D4B\u8BD5\u4EFB\u52A1\uFF1A
${task}`,
          `A\uFF08${candidateA.label}\uFF09\u8F93\u51FA\uFF1A
${resultA.text}`,
          `B\uFF08${candidateB.label}\uFF09\u8F93\u51FA\uFF1A
${resultB.text}`,
          "\u8BF7\u8FD4\u56DE\u8BC4\u5BA1 JSON\u3002"
        ].join("\n\n");
        const judgeResult = await call("skill-judge", judgeSystem, judgeUser);
        const parsed = record(parseJsonObject(judgeResult.text));
        const winner = asText(parsed.winner).trim();
        if (!["A", "B", "tie"].includes(winner)) {
          throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684 winner\uFF08A / B / tie\uFF09\u3002", "MODEL_OUTPUT_INVALID");
        }
        const scoreA = Number(record(parsed.scores).A);
        const scoreB = Number(record(parsed.scores).B);
        if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB)) {
          throw new StudioError("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684 scores.A / scores.B\u3002", "MODEL_OUTPUT_INVALID");
        }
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
      const candidateView = (candidate, result2) => ({
        label: candidate.label,
        ...candidate.version !== void 0 ? { version: candidate.version } : {},
        output: result2.text,
        usage: result2.usage,
        sessionId: result2.sessionId,
        agentPreset: result2.agentPreset,
        durationMs: result2.durationMs
      });
      const usageSessions = [
        { kind: "research", sessionId: resultA.sessionId, usage: resultA.usage },
        { kind: "research", sessionId: resultB.sessionId, usage: resultB.usage },
        ...judge?.sessionId ? [{ kind: "research", sessionId: judge.sessionId, usage: judge.usage }] : []
      ];
      const result = {
        skillId: skill.id,
        stableVersion: skill.stableVersion,
        input: task,
        criteria,
        candidates: { a: candidateView(candidateA, resultA), b: candidateView(candidateB, resultB) },
        judge,
        usage: totalSessionUsage(usageSessions)
      };
      this.log(data, "skill", `\u8C03\u8BD5 Skill\u300C${skill.name}\u300D\uFF1A${candidateA.label} vs ${candidateB.label}${judge ? `\uFF0CDSH \u8BC4\u5BA1\uFF1A${judge.winner === "tie" ? "\u6301\u5E73" : judge.winner + " \u66F4\u4F18"}` : ""}\u3002`);
      return result;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`Skill \u8C03\u8BD5\u5931\u8D25\uFF1A${errorMessage4(error)}`, "MODEL_ERROR");
    }
  }
  saveWorkflow(data, payload) {
    const existing = this.workflow(data, payload.workflowId ?? payload.id);
    const now = this.now();
    const next = structuredClone(existing);
    if (payload.name !== void 0) next.name = clip(requiredText(payload.name, "\u6D41\u7A0B\u540D\u79F0"), 60);
    if (payload.description !== void 0) next.description = clip(asText(payload.description).trim(), 200);
    if (payload.steps !== void 0) {
      if (!Array.isArray(payload.steps)) throw new StudioError("\u6D41\u7A0B\u6B65\u9AA4\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
      const rawSteps = payload.steps.map((item) => record(item));
      const seen = /* @__PURE__ */ new Set();
      const steps = rawSteps.map((raw) => {
        const kind = raw.kind;
        if (!isWorkflowKind(kind)) throw new StudioError("\u672A\u77E5\u7684\u6D41\u7A0B\u6B65\u9AA4\u7C7B\u578B\u3002", "VALIDATION_ERROR");
        if (seen.has(kind)) throw new StudioError("\u6D41\u7A0B\u6B65\u9AA4\u4E0D\u80FD\u91CD\u590D\u3002", "VALIDATION_ERROR");
        seen.add(kind);
        const title = clip(requiredText(raw.title, "\u6B65\u9AA4\u6807\u9898"), 44);
        const roleId = asText(raw.roleId).trim();
        if (roleId && !data.roles.some((role) => role.id === roleId)) {
          throw new StudioError("\u6D41\u7A0B\u6B65\u9AA4\u5F15\u7528\u4E86\u4E0D\u5B58\u5728\u7684\u5C97\u4F4D\u3002", "VALIDATION_ERROR");
        }
        return {
          id: kind,
          kind,
          title,
          ...roleId ? { roleId } : {},
          instruction: clip(asText(raw.instruction).trim(), 2e3)
        };
      });
      const required = ["research", "master", "adapt", "review", "confirm", "export"];
      if (steps.length !== required.length || required.some((kind) => !seen.has(kind))) {
        throw new StudioError("\u521B\u4F5C\u6D41\u5FC5\u987B\u4FDD\u7559\u5B8C\u6574\u516D\u4E2A\u9636\u6BB5\u3002", "VALIDATION_ERROR");
      }
      if (steps.some((step, index) => step.kind !== required[index])) {
        throw new StudioError("\u521B\u4F5C\u6D41\u6309\u56FA\u5B9A\u4F9D\u8D56\u987A\u5E8F\u6267\u884C\uFF1A\u8C03\u7814 \u2192 \u6BCD\u7A3F\u8D77\u8349 \u2192 \u6E20\u9053\u6539\u5199 \u2192 \u81EA\u52A8\u5BA1\u7A3F \u2192 \u4EBA\u5DE5\u786E\u8BA4 \u2192 \u5BFC\u51FA\u3002", "VALIDATION_ERROR");
      }
      next.steps = steps;
    }
    if (next.steps.some((step, index) => step.kind !== ["research", "master", "adapt", "review", "confirm", "export"][index])) {
      throw new StudioError("\u521B\u4F5C\u6D41\u6309\u56FA\u5B9A\u4F9D\u8D56\u987A\u5E8F\u6267\u884C\uFF1A\u8C03\u7814 \u2192 \u6BCD\u7A3F\u8D77\u8349 \u2192 \u6E20\u9053\u6539\u5199 \u2192 \u81EA\u52A8\u5BA1\u7A3F \u2192 \u4EBA\u5DE5\u786E\u8BA4 \u2192 \u5BFC\u51FA\u3002", "VALIDATION_ERROR");
    }
    next.revision += 1;
    next.updatedAt = now;
    data.workflows = data.workflows.map((workflow) => workflow.id === next.id ? next : workflow);
    this.log(data, "workflow", `\u66F4\u65B0\u521B\u4F5C\u6D41\u300C${next.name}\u300D\u4E3A v${next.revision}\u3002`);
    return { workflowId: next.id, revision: next.revision };
  }
  createWorkflow(data, payload) {
    const source = payload.fromWorkflowId === void 0 ? data.workflows[0] : this.workflow(data, payload.fromWorkflowId);
    if (!source) throw new StudioError("\u5DE5\u4F5C\u533A\u6CA1\u6709\u53EF\u7528\u4E8E\u65B0\u5EFA\u7684\u521B\u4F5C\u6D41\u3002", "CORRUPT_STATE");
    const now = this.now();
    const name2 = clip(asText(payload.name).trim() || `${source.name} \xB7 \u526F\u672C`, 60);
    const workflow = {
      id: this.makeId("flow"),
      name: name2,
      description: clip(asText(payload.description).trim() || source.description, 200),
      steps: structuredClone(source.steps),
      revision: 1,
      updatedAt: now
    };
    data.workflows.push(workflow);
    this.log(data, "workflow", `\u65B0\u5EFA\u521B\u4F5C\u6D41\u300C${workflow.name}\u300D\uFF08\u57FA\u4E8E\u300C${source.name}\u300D\uFF09\u3002`);
    return { workflowId: workflow.id };
  }
  deleteWorkflow(data, payload) {
    const workflow = this.workflow(data, payload.workflowId ?? payload.id);
    if (data.workflows.length <= 1) {
      throw new StudioError("\u81F3\u5C11\u4FDD\u7559\u4E00\u6761\u521B\u4F5C\u6D41\uFF0C\u4E0D\u80FD\u5220\u9664\u6700\u540E\u4E00\u6761\u3002", "INVALID_STATE");
    }
    data.workflows = data.workflows.filter((item) => item.id !== workflow.id);
    const fallback = data.workflows[0];
    for (const project of data.projects) {
      if (project.workflowId === workflow.id && !project.workflowSnapshot) {
        project.workflowId = fallback.id;
        project.updatedAt = this.now();
        this.syncRun(data, project);
      }
    }
    this.log(data, "workflow", `\u5220\u9664\u521B\u4F5C\u6D41\u300C${workflow.name}\u300D\u3002`);
    return { workflowId: workflow.id };
  }
  async modelCatalog() {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }
  saveChannel(data, payload) {
    const id = asText(payload.id).trim();
    const existing = id ? data.channels.find((channel2) => channel2.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6E20\u9053\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const now = this.now();
    const channel = existing ?? {
      id: this.makeId("channel"),
      name: "",
      platform: "",
      format: "",
      color: ["#F25F7A", "#4F6BED", "#0EA5A4", "#D97706", "#7C5CFF", "#8B5CF6"][data.channels.length % 6],
      context: "",
      revision: 0,
      updatedAt: now
    };
    if (payload.name !== void 0 || !existing) channel.name = clip(requiredText(payload.name, "\u6E20\u9053\u540D\u79F0"), 60);
    if (payload.platform !== void 0 || !existing) channel.platform = clip(requiredText(payload.platform, "\u5E73\u53F0"), 60);
    if (payload.format !== void 0 || !existing) channel.format = clip(requiredText(payload.format, "\u4EA7\u7269\u5F62\u6001"), 60);
    if (payload.context !== void 0 || !existing) channel.context = clip(requiredText(payload.context, "\u6E20\u9053\u89C4\u5219\u4E0A\u4E0B\u6587"), 4e3);
    if (payload.color !== void 0) channel.color = clip(asText(payload.color).trim() || channel.color, 30);
    channel.revision += 1;
    channel.updatedAt = now;
    if (!existing) data.channels.push(channel);
    this.log(data, "channel", `${existing ? "\u66F4\u65B0" : "\u65B0\u5EFA"}\u6E20\u9053\u300C${channel.name}\u300D\u4E3A r${channel.revision}\u3002`);
    return { channelId: channel.id };
  }
  deleteChannel(data, payload) {
    const id = requiredText(payload.channelId ?? payload.id, "\u6E20\u9053 ID");
    const channel = data.channels.find((item) => item.id === id);
    if (!channel) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6E20\u9053\u3002", "NOT_FOUND");
    const usedBy = data.projects.filter((project) => project.channelIds.includes(channel.id));
    if (usedBy.length) {
      throw new StudioError(`\u6E20\u9053\u300C${channel.name}\u300D\u4ECD\u88AB ${usedBy.length} \u4E2A\u5185\u5BB9\u9879\u76EE\u4F7F\u7528\uFF0C\u4E0D\u80FD\u5220\u9664\u3002`, "INVALID_STATE");
    }
    data.channels = data.channels.filter((item) => item.id !== channel.id);
    this.log(data, "channel", `\u5220\u9664\u6E20\u9053\u300C${channel.name}\u300D\u3002`);
    return { channelId: channel.id };
  }
  saveTextModel(data, payload) {
    const provider = requiredText(payload.provider, "\u6A21\u578B\u670D\u52A1");
    const model = requiredText(payload.model, "\u6A21\u578B");
    const label = clip(asText(payload.label).trim() || model, 100);
    const textModel = { provider, model, label };
    data.settings.textModel = textModel;
    this.log(data, "model", `\u9009\u62E9 DSH \u6587\u672C\u6A21\u578B\u300C${label}\u300D\u3002`);
    return { textModel };
  }
  saveModel(data, payload) {
    const id = asText(payload.id).trim();
    const existing = id ? data.models.find((model) => model.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6A21\u578B\u6863\u6848\u3002", "NOT_FOUND");
    const now = this.now();
    const capability = asText(payload.capability, existing?.capability ?? "image").trim();
    if (!["image", "video", "audio", "3d"].includes(capability)) {
      throw new StudioError("\u6587\u672C\u6A21\u578B\u8BF7\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u9009\u62E9 DSH \u6A21\u578B\u3002", "VALIDATION_ERROR");
    }
    const profile = existing ?? {
      id: this.makeId("model"),
      name: "",
      provider: "",
      capability,
      status: "not_configured",
      description: "",
      note: "",
      revision: 0,
      updatedAt: now
    };
    if (payload.name !== void 0 || !existing) profile.name = clip(requiredText(payload.name, "\u6A21\u578B\u540D\u79F0"), 60);
    if (payload.provider !== void 0 || !existing) profile.provider = clip(requiredText(payload.provider, "\u670D\u52A1\u63D0\u4F9B\u65B9"), 80);
    if (payload.capability !== void 0) profile.capability = capability;
    if (payload.model !== void 0) profile.model = clip(asText(payload.model).trim(), 120);
    if (payload.endpoint !== void 0) profile.endpoint = clip(asText(payload.endpoint).trim(), 300);
    if (payload.credentialRef !== void 0) profile.credentialRef = clip(asText(payload.credentialRef).trim(), 100) || void 0;
    if (payload.description !== void 0) profile.description = clip(asText(payload.description).trim(), 300);
    if (payload.note !== void 0) profile.note = clip(asText(payload.note).trim(), 300);
    profile.status = profile.model ? "preview" : "not_configured";
    profile.revision = (profile.revision ?? 0) + 1;
    profile.updatedAt = now;
    if (!profile.note) profile.note = profile.model ? "\u5DF2\u4FDD\u5B58\u6A21\u578B\u6863\u6848\uFF0C\u53EF\u7531\u540C\u7C7B\u578B\u5A92\u4F53 Skill \u8C03\u7528\u3002" : "\u5C1A\u672A\u914D\u7F6E\u6A21\u578B\u3002";
    if (!existing) {
      profile.description = profile.description || "\u5A92\u4F53\u6A21\u578B\u6863\u6848";
      data.models.push(profile);
    }
    this.log(data, "model", `${existing ? "\u66F4\u65B0" : "\u65B0\u5EFA"}\u300C${profile.name}\u300D\u6A21\u578B\u6863\u6848\u4E3A r${profile.revision}\u3002`);
    return { modelId: profile.id };
  }
  saveRole(data, payload) {
    const id = asText(payload.id).trim();
    const existing = id ? data.roles.find((role2) => role2.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5C97\u4F4D\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002", "NOT_FOUND");
    const now = this.now();
    const role = existing ?? {
      id: this.makeId("role"),
      name: "",
      instructions: "",
      skillIds: [],
      revision: 0,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null }
    };
    if (payload.name !== void 0) role.name = requiredText(payload.name, "\u5C97\u4F4D\u540D\u79F0");
    if (payload.instructions !== void 0) role.instructions = clip(asText(payload.instructions).trim(), 6e3);
    if (payload.skillIds !== void 0) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      const unknown = ids.find((skillId) => !data.skills.some((skill) => skill.id === skillId));
      if (unknown) throw new StudioError(`\u627E\u4E0D\u5230\u7ED1\u5B9A\u7684 Skill\uFF1A${unknown}`, "VALIDATION_ERROR");
      role.skillIds = ids;
    }
    if (payload.execution !== void 0) {
      const raw = record(payload.execution);
      const environmentId = asText(raw.environmentId).trim() || DSH_ENVIRONMENT_ID;
      if (environmentId !== DSH_ENVIRONMENT_ID) {
        throw new StudioError("\u5F53\u524D\u53EA\u652F\u6301 DSH \u6267\u884C\u73AF\u5883\u3002", "VALIDATION_ERROR");
      }
      const agentId = asText(raw.agentId).trim() || null;
      if (agentId && agentId.length > 120) {
        throw new StudioError("Agent \u6807\u8BC6\u683C\u5F0F\u4E0D\u6B63\u786E\u3002", "VALIDATION_ERROR");
      }
      role.execution = { environmentId, agentId };
    }
    if (!role.name) throw new StudioError("\u5C97\u4F4D\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    if (!role.instructions.trim()) throw new StudioError("\u5C97\u4F4D\u7684\u804C\u8D23\u4E0E\u5B9A\u4F4D\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
    role.revision += 1;
    role.updatedAt = now;
    if (!existing) data.roles.push(role);
    this.log(data, "role", `${existing ? "\u66F4\u65B0" : "\u65B0\u5EFA"}\u5C97\u4F4D\u300C${role.name}\u300D\u4E3A v${role.revision}\u3002`);
    return { roleId: role.id };
  }
  mediaModelFor(data, capability) {
    const profile = data.models.find((model) => model.capability === capability && Boolean(model.model?.trim()));
    const label = MEDIA_LABELS2[capability];
    if (!profile) {
      throw new StudioError(`\u8FD8\u6CA1\u6709\u53EF\u7528\u7684${label}\u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u4E0E\u6E20\u9053\u300D\u586B\u5199\u540C\u7C7B\u578B\u6A21\u578B\u6863\u6848\u7684\u6A21\u578B ID\u3002`, "MEDIA_NOT_CONFIGURED");
    }
    if (!profile.endpoint?.trim()) {
      throw new StudioError(`\u6A21\u578B\u300C${profile.name}\u300D\u8FD8\u6CA1\u6709\u914D\u7F6E API \u7AEF\u70B9\u3002`, "MEDIA_NOT_CONFIGURED");
    }
    if (!profile.credentialRef?.trim()) {
      throw new StudioError(`\u6A21\u578B\u300C${profile.name}\u300D\u8FD8\u6CA1\u6709\u914D\u7F6E\u51ED\u636E\u5F15\u7528\u3002`, "MEDIA_CREDENTIAL_MISSING");
    }
    return profile;
  }
  mediaImageUrl(value) {
    const text = asText(value).trim();
    if (!text) throw new StudioError("3D \u751F\u6210\u9700\u8981\u4E00\u5F20\u53C2\u8003\u56FE\u7684\u516C\u7F51 URL\u3002", "VALIDATION_ERROR");
    if (text.length > 8192) throw new StudioError("\u53C2\u8003\u56FE URL \u8FC7\u957F\u3002", "VALIDATION_ERROR");
    let parsed;
    try {
      parsed = new URL(text);
    } catch {
      throw new StudioError("\u53C2\u8003\u56FE URL \u4E0D\u662F\u6709\u6548\u7684\u94FE\u63A5\u3002", "VALIDATION_ERROR");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new StudioError("\u53C2\u8003\u56FE URL \u53EA\u652F\u6301 http \u6216 https\u3002", "VALIDATION_ERROR");
    }
    return text;
  }
  mediaCall(record2) {
    return {
      capability: record2.capability,
      provider: record2.provider,
      model: record2.model,
      endpoint: record2.endpoint,
      credentialRef: record2.credentialRef,
      prompt: record2.prompt,
      ...record2.sourceImageUrl ? { imageUrl: record2.sourceImageUrl } : {},
      ...record2.taskId ? { taskId: record2.taskId } : {}
    };
  }
  async generateMedia(data, payload) {
    const skill = this.skill(data, payload);
    const spec = skill.media;
    if (!spec) throw new StudioError("\u8FD9\u4E2A Skill \u4E0D\u662F\u53EF\u6267\u884C\u7684\u5A92\u4F53 Skill\u3002", "VALIDATION_ERROR");
    if (!this.media) throw new StudioError("\u5A92\u4F53\u751F\u6210\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u63D2\u4EF6\u5BBF\u4E3B\u670D\u52A1\u3002", "MEDIA_UNAVAILABLE");
    const profile = this.mediaModelFor(data, spec.capability);
    let prompt;
    if (spec.capability === "3d") {
      prompt = asText(payload.prompt).trim().slice(0, 4e3) || "\u4ECE\u53C2\u8003\u56FE\u751F\u6210 3D \u6A21\u578B";
    } else {
      prompt = requiredText(payload.prompt, "\u63D0\u793A\u8BCD");
      if (prompt.length > 4e3) throw new StudioError("\u63D0\u793A\u8BCD\u4E0D\u80FD\u8D85\u8FC7 4000 \u4E2A\u5B57\u7B26\u3002", "VALIDATION_ERROR");
    }
    const sourceImageUrl = spec.capability === "3d" ? this.mediaImageUrl(payload.imageUrl) : void 0;
    const call = {
      capability: spec.capability,
      provider: profile.provider,
      model: profile.model.trim(),
      endpoint: profile.endpoint.trim(),
      credentialRef: profile.credentialRef.trim(),
      prompt,
      ...sourceImageUrl ? { imageUrl: sourceImageUrl } : {}
    };
    let submission;
    try {
      submission = await this.media.submit(call);
    } catch (error) {
      throw asStudioError(error);
    }
    const now = this.now();
    const record2 = {
      id: this.makeId("media"),
      skillId: skill.id,
      skillName: skill.name,
      capability: spec.capability,
      provider: call.provider,
      model: call.model,
      modelLabel: profile.name,
      endpoint: call.endpoint,
      credentialRef: call.credentialRef,
      prompt,
      ...sourceImageUrl ? { sourceImageUrl } : {},
      status: submission.status,
      ...submission.taskId ? { taskId: submission.taskId } : {},
      ...submission.format ? { format: submission.format } : {},
      ...submission.mime ? { mime: submission.mime } : {},
      createdAt: now,
      updatedAt: now
    };
    if (submission.status === "succeeded") {
      if (!submission.fileUrl) throw new StudioError("\u5A92\u4F53\u751F\u6210\u7ED3\u679C\u7F3A\u5C11\u4E0B\u8F7D\u5730\u5740\u3002", "MEDIA_OUTPUT_INVALID");
      await this.storeMedia(record2, call, submission);
    } else if (submission.status === "failed") {
      record2.error = submission.error || "\u5A92\u4F53\u751F\u6210\u5931\u8D25\u3002";
      record2.completedAt = now;
    }
    data.media.unshift(record2);
    if (record2.status === "succeeded") {
      this.log(data, "media", `\u4F7F\u7528\u300C${skill.name}\u300D\u751F\u6210${MEDIA_LABELS2[spec.capability]}\uFF0C\u5DF2\u4FDD\u5B58\u5230\u5A92\u4F53\u5E93\u3002`);
    }
    return { mediaId: record2.id, status: record2.status };
  }
  async refreshMedia(data, payload) {
    const mediaId = requiredText(payload.mediaId, "\u5A92\u4F53\u8BB0\u5F55 ID");
    const record2 = data.media.find((item) => item.id === mediaId);
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u6761\u5A92\u4F53\u751F\u6210\u8BB0\u5F55\u3002", "NOT_FOUND");
    if (record2.status !== "pending") return { mediaId: record2.id, status: record2.status };
    if (!this.media) throw new StudioError("\u5A92\u4F53\u751F\u6210\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u63D2\u4EF6\u5BBF\u4E3B\u670D\u52A1\u3002", "MEDIA_UNAVAILABLE");
    if (!record2.taskId) throw new StudioError("\u8FD9\u6761\u751F\u6210\u8BB0\u5F55\u7F3A\u5C11\u4EFB\u52A1 ID\uFF0C\u65E0\u6CD5\u5237\u65B0\u3002", "INVALID_STATE");
    const call = this.mediaCall(record2);
    let submission;
    try {
      submission = await this.media.poll({ ...call, taskId: record2.taskId });
    } catch (error) {
      throw asStudioError(error);
    }
    const now = this.now();
    if (submission.status === "pending") {
      record2.updatedAt = now;
      return { mediaId: record2.id, status: "pending" };
    }
    if (submission.status === "failed") {
      record2.status = "failed";
      record2.error = submission.error || "\u5A92\u4F53\u4EFB\u52A1\u751F\u6210\u5931\u8D25\u3002";
      record2.completedAt = now;
      record2.updatedAt = now;
      this.log(data, "media", `\u300C${record2.skillName}\u300D\u751F\u6210\u5931\u8D25\u3002`);
      return { mediaId: record2.id, status: "failed" };
    }
    if (!submission.fileUrl) throw new StudioError("\u5A92\u4F53\u4EFB\u52A1\u5DF2\u5B8C\u6210\uFF0C\u4F46\u6CA1\u6709\u8FD4\u56DE\u4E0B\u8F7D\u5730\u5740\u3002", "MEDIA_OUTPUT_INVALID");
    await this.storeMedia(record2, call, submission);
    this.log(data, "media", `\u300C${record2.skillName}\u300D\u751F\u6210\u5B8C\u6210\uFF0C\u5DF2\u4FDD\u5B58\u5230\u5A92\u4F53\u5E93\u3002`);
    return { mediaId: record2.id, status: record2.status };
  }
  async storeMedia(record2, call, submission) {
    if (!this.media || !submission.fileUrl) throw new StudioError("\u5A92\u4F53\u751F\u6210\u7ED3\u679C\u7F3A\u5C11\u4E0B\u8F7D\u5730\u5740\u3002", "MEDIA_OUTPUT_INVALID");
    let artifact;
    try {
      artifact = await this.media.download(call, submission.fileUrl);
    } catch (error) {
      throw asStudioError(error);
    }
    const format = submission.format ?? record2.format;
    const extension = mediaExtension(record2.capability, format);
    const base = record2.id.replace(/[^a-zA-Z0-9_-]/g, "_") || "media";
    const fileName = `${base}.${extension}`;
    await mkdir2(this.mediaDir, { recursive: true });
    await writeFile(path2.join(this.mediaDir, fileName), artifact.bytes);
    const completedAt = this.now();
    const contentType = artifact.contentType?.split(";")[0]?.trim();
    record2.status = "succeeded";
    record2.fileName = fileName;
    record2.format = format ?? extension;
    record2.mime = submission.mime ?? (contentType || mediaMime(record2.capability, format));
    record2.bytes = artifact.bytes.byteLength;
    if (submission.width !== void 0) record2.width = submission.width;
    if (submission.height !== void 0) record2.height = submission.height;
    if (submission.durationMs !== void 0) record2.durationMs = submission.durationMs;
    if (submission.usage) record2.usage = submission.usage;
    if (submission.taskId) record2.taskId = submission.taskId;
    record2.completedAt = completedAt;
    record2.updatedAt = completedAt;
    delete record2.error;
  }
  async readMedia(mediaId) {
    await this.init();
    await this.pending;
    const record2 = this.data.media.find((item) => item.id === mediaId);
    if (!record2 || !record2.fileName) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5A92\u4F53\u6587\u4EF6\u3002", "NOT_FOUND");
    const fileName = safeFilePart(record2.fileName);
    let bytes;
    try {
      bytes = await readFile(path2.join(this.mediaDir, fileName));
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError("\u5A92\u4F53\u6587\u4EF6\u4E0D\u5B58\u5728\u3002", "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u5A92\u4F53\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage4(error)}`, "IO_ERROR");
    }
    return { record: clone(record2), bytes, contentType: record2.mime || mediaMime(record2.capability, record2.format) };
  }
  async readExport(exportId) {
    await this.init();
    const record2 = clone(this.data.exports.find((item) => item.id === exportId));
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5BFC\u51FA\u5305\u3002", "NOT_FOUND");
    const safeName = safeFilePart(record2.fileName);
    const text = await readFile(path2.join(this.exportsDir, safeName), "utf8");
    return { record: record2, text };
  }
  async readExportFile(exportId, fileKey) {
    await this.init();
    const record2 = clone(this.data.exports.find((item) => item.id === exportId));
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5BFC\u51FA\u5305\u3002", "NOT_FOUND");
    const file = record2.publishFiles?.find((item) => item.key === fileKey);
    if (!file) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u53D1\u5E03\u6587\u4EF6\u3002", "NOT_FOUND");
    const safeName = safeFilePart(file.fileName);
    let text;
    try {
      text = await readFile(path2.join(this.exportsDir, safeName), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError("\u53D1\u5E03\u6587\u4EF6\u4E0D\u5B58\u5728\u3002", "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u53D1\u5E03\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage4(error)}`, "IO_ERROR");
    }
    return { record: record2, file: clone(file), text };
  }
  async readExportStored(name2, missingMessage) {
    const safeName = safeFilePart(name2);
    try {
      return await readFile(path2.join(this.exportsDir, safeName));
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError(missingMessage, "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u53D1\u5E03\u5305\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage4(error)}`, "IO_ERROR");
    }
  }
  async readExportMedia(exportId, mediaKey) {
    await this.init();
    const record2 = clone(this.data.exports.find((item) => item.id === exportId));
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5BFC\u51FA\u5305\u3002", "NOT_FOUND");
    const file = record2.mediaFiles?.find((item) => item.key === mediaKey);
    if (!file) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u53D1\u5E03\u5305\u7D20\u6750\u3002", "NOT_FOUND");
    const bytes = await this.readExportStored(file.fileName, "\u53D1\u5E03\u5305\u7D20\u6750\u4E0D\u5B58\u5728\u3002");
    return { record: record2, file: clone(file), bytes };
  }
  async readExportArchive(exportId) {
    await this.init();
    const record2 = clone(this.data.exports.find((item) => item.id === exportId));
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5BFC\u51FA\u5305\u3002", "NOT_FOUND");
    if (!record2.publishFiles?.length) throw new StudioError("\u8FD9\u4E2A\u5BFC\u51FA\u6CA1\u6709\u53EF\u6253\u5305\u7684\u53D1\u5E03\u6587\u4EF6\u3002", "NOT_FOUND");
    const entries = [];
    for (const file of record2.publishFiles) {
      entries.push({ name: file.fileName, data: await this.readExportStored(file.fileName, "\u53D1\u5E03\u6587\u4EF6\u4E0D\u5B58\u5728\u3002") });
    }
    for (const file of record2.mediaFiles ?? []) {
      entries.push({ name: file.fileName, data: await this.readExportStored(file.fileName, "\u53D1\u5E03\u5305\u7D20\u6750\u4E0D\u5B58\u5728\u3002") });
    }
    entries.push({ name: record2.fileName, data: await this.readExportStored(record2.fileName, "\u5BFC\u51FA\u6821\u9A8C\u6587\u4EF6\u4E0D\u5B58\u5728\u3002") });
    return { record: record2, bytes: buildZip(entries, record2.createdAt) };
  }
};
function errorMessage4(error) {
  if (error instanceof StudioError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}

// src/host/server.ts
var MAX_BODY_BYTES = 1024 * 1024;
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
  if (error.code === "INVALID_STATE" || error.code === "REVIEW_BLOCKED" || error.code === "REVIEW_REQUIRED") return 409;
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
function sendText(res, status, text, headers) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", String(Buffer.byteLength(text, "utf8")));
  for (const [name2, value] of Object.entries(headers)) res.setHeader(name2, value);
  res.end(text);
}
function sendBytes(res, status, bytes, headers) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Length", String(bytes.byteLength));
  for (const [name2, value] of Object.entries(headers)) res.setHeader(name2, value);
  res.end(bytes);
}
function sendError(res, error) {
  const status = statusFor(error);
  const code = error instanceof HttpError || error instanceof StudioError ? error.code : "INTERNAL_ERROR";
  if (status === 500 && !(error instanceof StudioError)) console.error("[creator-studio] request failed:", error);
  sendJson(res, status, {
    error: { code, message: status === 500 && !(error instanceof StudioError) ? "\u5DE5\u4F5C\u53F0\u5185\u90E8\u9519\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" : errorMessage4(error) }
  });
}
async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "PAYLOAD_TOO_LARGE", "\u8BF7\u6C42\u5185\u5BB9\u8FC7\u5927\u3002");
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
  sendJson(
    res,
    405,
    { error: { code: "METHOD_NOT_ALLOWED", message: "\u8FD9\u4E2A\u63A5\u53E3\u4E0D\u652F\u6301\u5F53\u524D\u8BF7\u6C42\u65B9\u6CD5\u3002" } },
    { Allow: allow }
  );
}
function createStudioHandler(engine) {
  return async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://creator-studio.local");
      const pathname = subpath(url.pathname);
      const method = (req.method || "GET").toUpperCase();
      if (pathname === "/snapshot") {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const snapshot = await engine.snapshot();
        return sendJson(res, 200, snapshot);
      }
      if (pathname === "/action") {
        if (method !== "POST") return methodNotAllowed(res, "POST");
        let body;
        try {
          body = await readJson(req);
        } catch (error) {
          return sendError(res, error);
        }
        const type = typeof body.type === "string" ? body.type.trim() : "";
        if (!type) throw new HttpError(400, "INVALID_ACTION", "\u7F3A\u5C11\u64CD\u4F5C\u7C7B\u578B\u3002");
        const payload = body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload : {};
        const response = await engine.dispatch({ type, payload });
        return sendJson(res, 200, response);
      }
      const exportFileMatch = /^\/export\/([^/]+)\/files\/([^/]+)$/.exec(pathname);
      if (exportFileMatch) {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const exportId = decodeURIComponent(exportFileMatch[1]);
        const fileKey = decodeURIComponent(exportFileMatch[2]);
        const { file, text } = await engine.readExportFile(exportId, fileKey);
        return sendText(res, 200, text, {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${file.fileName}"`
        });
      }
      const exportMediaMatch = /^\/export\/([^/]+)\/media\/([^/]+)$/.exec(pathname);
      if (exportMediaMatch) {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const exportId = decodeURIComponent(exportMediaMatch[1]);
        const mediaKey = decodeURIComponent(exportMediaMatch[2]);
        const { file, bytes } = await engine.readExportMedia(exportId, mediaKey);
        return sendBytes(res, 200, bytes, {
          "Content-Type": file.mime || "application/octet-stream",
          "Content-Disposition": `attachment; filename="${file.fileName}"`
        });
      }
      const exportPackageMatch = /^\/export\/([^/]+)\/package\.zip$/.exec(pathname);
      if (exportPackageMatch) {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const exportId = decodeURIComponent(exportPackageMatch[1]);
        const { record: record2, bytes } = await engine.readExportArchive(exportId);
        return sendBytes(res, 200, bytes, {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${record2.id}-publish-pack.zip"`
        });
      }
      const exportMatch = /^\/export\/([^/]+)$/.exec(pathname);
      if (exportMatch) {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const exportId = decodeURIComponent(exportMatch[1]);
        const { record: record2, text } = await engine.readExport(exportId);
        return sendText(res, 200, text, {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${record2.fileName}"`
        });
      }
      const mediaMatch = /^\/media\/([^/]+)$/.exec(pathname);
      if (mediaMatch) {
        if (method !== "GET") return methodNotAllowed(res, "GET");
        const mediaId = decodeURIComponent(mediaMatch[1]);
        const { record: record2, bytes, contentType } = await engine.readMedia(mediaId);
        const inline = record2.capability !== "3d";
        return sendBytes(res, 200, bytes, {
          "Content-Type": contentType,
          "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${record2.fileName ?? "media"}"`
        });
      }
      sendJson(res, 404, { error: { code: "NOT_FOUND", message: "\u63A5\u53E3\u4E0D\u5B58\u5728\u3002" } });
    } catch (error) {
      sendError(res, error);
    }
  };
}
function createStudioRoute(engine, path4 = STUDIO_API_PREFIX) {
  return {
    kind: "prefix",
    path: path4,
    auth: "required",
    handler: createStudioHandler(engine)
  };
}

// src/index.ts
var name = "creator-studio";
var inject = ["webServer"];
function defaultStudioRoot() {
  const profileDir = process.env.DSH_PROFILE_DIR;
  return profileDir ? path3.join(profileDir, "data", "creator-studio") : path3.join(os.homedir(), ".dsh", "creator-studio");
}
function configuredRoot(config) {
  return typeof config.studioRoot === "string" && config.studioRoot.trim() ? path3.resolve(config.studioRoot.trim()) : defaultStudioRoot();
}
function configuredPath(config) {
  const value = typeof config.apiPath === "string" ? config.apiPath.trim() : "";
  if (!value) return STUDIO_API_PREFIX;
  if (!value.startsWith("/")) throw new Error("creator-studio: apiPath must start with /");
  return value.replace(/\/+$/, "") || STUDIO_API_PREFIX;
}
function apply(ctx, rawConfig = {}) {
  const config = rawConfig && typeof rawConfig === "object" ? rawConfig : {};
  const llm = typeof ctx.get === "function" ? ctx.get("llm") : void 0;
  const modelController = typeof ctx.get === "function" ? ctx.get("modelController") : void 0;
  const agents = typeof ctx.get === "function" ? ctx.get("agents") : void 0;
  const credentials = typeof ctx.get === "function" ? ctx.get("credentials") : void 0;
  const agentPresets = typeof ctx.get === "function" ? ctx.get("agentPresets") : void 0;
  const rootDir = configuredRoot(config);
  const engine = new StudioEngine({
    rootDir,
    llm: createDshLlmBridge({ llm, modelController }),
    agentSessions: createDshAgentSessionBridge({ agents, agentPresets }, { rootDir }),
    media: createMediaBridge({ credentials }),
    execution: createDshExecutionBridge(agentPresets)
  });
  const route = createStudioRoute(engine, configuredPath(config));
  return ctx.effect(() => ctx.webServer.register(route));
}
export {
  apply,
  defaultStudioRoot,
  inject,
  name
};

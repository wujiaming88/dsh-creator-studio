// src/index.ts
import os from "node:os";
import path2 from "node:path";

// src/shared/constants.ts
var STUDIO_API_PREFIX = "/creator-studio/api";

// src/host/studio.ts
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// src/host/generator.ts
var BANNED_PATTERN = /全网第一|绝对有效|100%|保证有效|最有效/;
function charCount(text) {
  return Array.from(text).length;
}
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
    const channel = input.channels.find((item) => item.id === channelId);
    const hashtags = hashtagsFor(channelId);
    let title = topic;
    let body;
    if (channelId === "xiaohongshu") {
      title = clip(topic, channel?.maxTitle ?? 20);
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
      title = clip(topic, channel?.maxTitle ?? 80);
      body = clip(
        [
          `1/ ${clip(thesis, 55)}`,
          "2/ \u5148\u8FA8\u8BA4\u573A\u666F\uFF0C\u518D\u8C08\u5DE5\u5177\u4E0E\u6D41\u7A0B\u3002",
          "3/ \u628A\u65B9\u6CD5\u62C6\u6210\u53EF\u4EE5\u590D\u7528\u7684\u6B65\u9AA4\uFF0C\u800C\u4E0D\u662F\u4E00\u6B21\u6027\u7684\u6280\u5DE7\u3002",
          "4/ \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\uFF0C\u800C\u4E0D\u662F\u7B49\u5F85\u4E00\u4E2A\u5B8C\u7F8E\u65B9\u6848\u3002",
          "",
          "\u4F60\u6B63\u5728\u89E3\u51B3\u54EA\u4E00\u6B65\uFF1F"
        ].join("\n"),
        channel?.maxBody ?? 280
      );
    } else if (channelId === "bilibili") {
      title = clip(`\u3010\u6DF1\u5EA6\u62C6\u89E3\u3011${topic}`, channel?.maxTitle ?? 80);
      body = [
        `\u3010\u5F00\u573A\u3011\u5982\u679C\u628A\u300C${topic}\u300D\u53EA\u5F53\u6210\u4E00\u4E2A\u70ED\u8BCD\uFF0C\u6211\u4EEC\u5F88\u5BB9\u6613\u9519\u8FC7\u5B83\u771F\u6B63\u6539\u53D8\u7684\u5DE5\u4F5C\u65B9\u5F0F\u3002`,
        `\u3010\u95EE\u9898\u3011${lead}`,
        `\u3010\u62C6\u89E3\u3011\u7B2C\u4E00\u5C42\uFF0C\u5148\u770B\u573A\u666F\u4E0E\u7EA6\u675F\uFF1B\u7B2C\u4E8C\u5C42\uFF0C\u770B\u65B9\u6CD5\u80FD\u5426\u590D\u7528\u5230\u4E0B\u4E00\u5929\uFF1B\u7B2C\u4E09\u5C42\uFF0C\u7528\u884C\u52A8\u9A8C\u8BC1\u5224\u65AD\uFF0C\u800C\u4E0D\u662F\u7528\u60C5\u7EEA\u8BC1\u660E\u7ACB\u573A\u3002${thesis}`,
        "\u3010\u884C\u52A8\u6E05\u5355\u3011\u5199\u4E0B\u4F60\u6B63\u5728\u5904\u7406\u7684\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1\uFF0C\u6311\u51FA\u4E00\u5904\u6700\u8017\u65F6\u7684\u73AF\u8282\uFF0C\u7528\u4E00\u6B21\u5C0F\u5B9E\u9A8C\u66FF\u6362\u5B83\uFF0C\u5E76\u8BB0\u5F55\u5F00\u59CB\u524D\u540E\u7684\u65F6\u95F4\u4E0E\u7ED3\u679C\u3002",
        "\u3010\u7ED3\u5C3E\u3011\u628A\u8FD9\u671F\u5185\u5BB9\u8F6C\u7ED9\u4F60\u7684\u534F\u4F5C\u4F19\u4F34\uFF0C\u4E00\u8D77\u8BD5\u8BD5\u8FD9\u4E00\u4E2A\u5C0F\u52A8\u4F5C\u3002"
      ].join("\n");
    } else {
      title = clip(topic, channel?.maxTitle ?? 60);
      body = `${lead}

${thesis}

01. \u5148\u770B\u771F\u5B9E\u573A\u666F\u3002
02. \u518D\u62C6\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u3002
03. \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\u5224\u65AD\u3002`;
    }
    if (channel) {
      let guard = 0;
      while (charCount(body) < channel.minBody && guard < 20) {
        body = `${body}

\u8865\u5145\u8BF4\u660E\uFF1A${brief}`;
        guard += 1;
      }
      if (charCount(body) > channel.maxBody) body = clip(body, channel.maxBody);
      while (hashtags.length < channel.minHashtags) hashtags.push(`#\u8BDD\u9898${hashtags.length + 1}`);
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
function buildVariantFromMaster(input) {
  const topic = clip(input.topic.trim() || "\u672A\u547D\u540D\u9009\u9898", 48);
  const thesis = input.thesis.trim() || thesisFor(topic, input.brief);
  const lead = firstSentence(input.masterBody || input.brief, 92) || thesis;
  const channel = input.channel;
  const hashtags = hashtagsFor(input.channelId);
  let title = topic;
  let body;
  if (input.channelId === "xiaohongshu") {
    title = clip(topic, channel?.maxTitle ?? 20);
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
  } else if (input.channelId === "x") {
    title = clip(topic, channel?.maxTitle ?? 80);
    body = clip(
      [
        `1/ ${clip(thesis, 55)}`,
        "2/ \u5148\u8FA8\u8BA4\u573A\u666F\uFF0C\u518D\u8C08\u5DE5\u5177\u4E0E\u6D41\u7A0B\u3002",
        "3/ \u628A\u65B9\u6CD5\u62C6\u6210\u53EF\u4EE5\u590D\u7528\u7684\u6B65\u9AA4\uFF0C\u800C\u4E0D\u662F\u4E00\u6B21\u6027\u7684\u6280\u5DE7\u3002",
        "4/ \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\uFF0C\u800C\u4E0D\u662F\u7B49\u5F85\u4E00\u4E2A\u5B8C\u7F8E\u65B9\u6848\u3002",
        "",
        "\u4F60\u6B63\u5728\u89E3\u51B3\u54EA\u4E00\u6B65\uFF1F"
      ].join("\n"),
      channel?.maxBody ?? 280
    );
  } else if (input.channelId === "bilibili") {
    title = clip(`\u3010\u6DF1\u5EA6\u62C6\u89E3\u3011${topic}`, channel?.maxTitle ?? 80);
    body = [
      `\u3010\u5F00\u573A\u3011\u5982\u679C\u628A\u300C${topic}\u300D\u53EA\u5F53\u6210\u4E00\u4E2A\u70ED\u8BCD\uFF0C\u6211\u4EEC\u5F88\u5BB9\u6613\u9519\u8FC7\u5B83\u771F\u6B63\u6539\u53D8\u7684\u5DE5\u4F5C\u65B9\u5F0F\u3002`,
      `\u3010\u95EE\u9898\u3011${lead}`,
      `\u3010\u62C6\u89E3\u3011\u7B2C\u4E00\u5C42\uFF0C\u5148\u770B\u573A\u666F\u4E0E\u7EA6\u675F\uFF1B\u7B2C\u4E8C\u5C42\uFF0C\u770B\u65B9\u6CD5\u80FD\u5426\u590D\u7528\u5230\u4E0B\u4E00\u5929\uFF1B\u7B2C\u4E09\u5C42\uFF0C\u7528\u884C\u52A8\u9A8C\u8BC1\u5224\u65AD\uFF0C\u800C\u4E0D\u662F\u7528\u60C5\u7EEA\u8BC1\u660E\u7ACB\u573A\u3002${thesis}`,
      "\u3010\u884C\u52A8\u6E05\u5355\u3011\u5199\u4E0B\u4F60\u6B63\u5728\u5904\u7406\u7684\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1\uFF0C\u6311\u51FA\u4E00\u5904\u6700\u8017\u65F6\u7684\u73AF\u8282\uFF0C\u7528\u4E00\u6B21\u5C0F\u5B9E\u9A8C\u66FF\u6362\u5B83\uFF0C\u5E76\u8BB0\u5F55\u5F00\u59CB\u524D\u540E\u7684\u65F6\u95F4\u4E0E\u7ED3\u679C\u3002",
      "\u3010\u7ED3\u5C3E\u3011\u628A\u8FD9\u671F\u5185\u5BB9\u8F6C\u7ED9\u4F60\u7684\u534F\u4F5C\u4F19\u4F34\uFF0C\u4E00\u8D77\u8BD5\u8BD5\u8FD9\u4E00\u4E2A\u5C0F\u52A8\u4F5C\u3002"
    ].join("\n");
  } else {
    title = clip(topic, channel?.maxTitle ?? 60);
    body = `${lead}

${thesis}

01. \u5148\u770B\u771F\u5B9E\u573A\u666F\u3002
02. \u518D\u62C6\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u3002
03. \u7528\u5C0F\u5B9E\u9A8C\u9A8C\u8BC1\u5224\u65AD\u3002`;
  }
  if (channel) {
    let guard = 0;
    while (charCount(body) < channel.minBody && guard < 20) {
      body = `${body}

\u8865\u5145\u8BF4\u660E\uFF1A${input.brief}`;
      guard += 1;
    }
    if (charCount(body) > channel.maxBody) body = clip(body, channel.maxBody);
    while (hashtags.length < channel.minHashtags) hashtags.push(`#\u8BDD\u9898${hashtags.length + 1}`);
  }
  return {
    id: input.makeId("var"),
    channelId: input.channelId,
    title,
    body,
    hashtags,
    updatedAt: input.now,
    stale: false
  };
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
    if (charCount(title) > channel.maxTitle) {
      pushIssue(
        "error",
        "title_too_long",
        `\u300C${channel.name}\u300D\u6807\u9898\u8D85\u8FC7 ${channel.maxTitle} \u5B57`,
        `\u5F53\u524D ${charCount(title)} \u5B57\uFF0C\u8BF7\u5220\u51CF\u5230\u9650\u5236\u5185\u3002`,
        channelId
      );
    }
    if (charCount(body) > 0 && charCount(body) < channel.minBody) {
      pushIssue(
        "error",
        "body_too_short",
        `\u300C${channel.name}\u300D\u6B63\u6587\u4F4E\u4E8E ${channel.minBody} \u5B57`,
        `\u518D\u8865\u5145\u4E00\u4E2A\u4F9D\u636E\u6216\u884C\u52A8\u5EFA\u8BAE\uFF0C\u5F53\u524D ${charCount(body)} \u5B57\u3002`,
        channelId
      );
    }
    if (charCount(body) > channel.maxBody) {
      pushIssue(
        "error",
        "body_too_long",
        `\u300C${channel.name}\u300D\u6B63\u6587\u8D85\u8FC7 ${channel.maxBody} \u5B57`,
        `\u5220\u51CF\u91CD\u590D\u8868\u8FBE\uFF0C\u5F53\u524D ${charCount(body)} \u5B57\u3002`,
        channelId
      );
    }
    if (variant.hashtags.length < channel.minHashtags) {
      pushIssue(
        "error",
        "hashtag_too_few",
        `\u300C${channel.name}\u300D\u81F3\u5C11\u9700\u8981 ${channel.minHashtags} \u4E2A\u8BDD\u9898\u6807\u7B7E`,
        `\u5F53\u524D ${variant.hashtags.length} \u4E2A\uFF0C\u8BF7\u8865\u8DB3\u540E\u518D\u786E\u8BA4\u3002`,
        channelId
      );
    }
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
  if (!llm || typeof llm.stream !== "function") return null;
  return {
    async catalog() {
      if (modelController && typeof modelController.catalog === "function") {
        try {
          return normalizeCatalog(await modelController.catalog());
        } catch (error) {
          if (!llm.listProviders) {
            return { available: true, providers: [], default: null, failures: [{ id: "catalog", name: "\u6A21\u578B\u76EE\u5F55", message: errorMessage(error) }] };
          }
        }
      }
      if (typeof llm.listProviders !== "function") return { available: false, providers: [], default: null, failures: [] };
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
    },
    async generate(call) {
      let text = "";
      let usage;
      let finishReason;
      let stream;
      try {
        stream = llm.stream({
          provider: call.provider,
          model: call.model,
          system: call.system,
          messages: [{ role: "user", content: [{ type: "text", text: call.user }] }],
          temperature: call.temperature ?? 0.4,
          maxTokens: call.maxTokens ?? 3200
        });
      } catch (error) {
        throw new LlmCallError(`\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF1A${errorMessage(error)}`);
      }
      for await (const chunk of stream) {
        if (!chunk || typeof chunk !== "object") continue;
        if (chunk.type === "text-delta" && typeof chunk.text === "string") text += chunk.text;
        if (chunk.type === "usage" && chunk.usage) {
          const inputTokens = Number(chunk.usage.inputTokens ?? 0);
          const outputTokens = Number(chunk.usage.outputTokens ?? 0);
          usage = {
            inputTokens,
            outputTokens,
            ...chunk.usage.totalTokens !== void 0 ? { totalTokens: Number(chunk.usage.totalTokens) } : { totalTokens: inputTokens + outputTokens }
          };
        }
        if (chunk.type === "finish") {
          finishReason = String(chunk.reason?.kind ?? "");
          if (chunk.reason?.kind === "error" || chunk.reason?.kind === "aborted") {
            const failure = chunk.reason.failure ?? {};
            const message = String(failure.message ?? "\u6A21\u578B\u8C03\u7528\u672A\u5B8C\u6210\u3002");
            const code = String(failure.code ?? (chunk.reason.kind === "aborted" ? "ABORTED" : "LLM_ERROR"));
            throw new LlmCallError(`\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF1A${message}`, code);
          }
        }
      }
      if (!text.trim()) throw new LlmCallError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u53EF\u7528\u6587\u672C\u3002", "EMPTY_RESPONSE");
      return { text, ...usage ? { usage } : {}, ...finishReason ? { finishReason } : {} };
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
function buildModelPrompt(input) {
  const { workflow, roles, skills, channels, channelIds } = input;
  const editorialSteps = workflow.steps.filter((step) => step.kind === "research" || step.kind === "master" || step.kind === "adapt" || step.kind === "review");
  const stepLines = editorialSteps.map((step, index) => {
    const role = roles.find((item) => item.id === step.roleId);
    const roleLabel = role ? `${role.name}${role.tagline ? ` \xB7 ${role.tagline}` : ""}` : "\u672A\u6307\u5B9A\u5C97\u4F4D";
    const bound = role ? role.skillIds.map((id) => skills.find((skill) => skill.id === id)).filter((skill) => Boolean(skill)) : [];
    const skillBlocks = bound.map((skill) => {
      const content = stableSkillContent(skill);
      return content ? `\u3010Skill / ${skill.name}\uFF08stable v${skill.stableVersion}\uFF09\u3011
${clip(content, 2600)}` : "";
    }).filter(Boolean);
    const roleInstructions = role?.instructions?.trim();
    return [
      `### \u6B65\u9AA4 ${index + 1} \xB7 ${step.title}\uFF08${step.kind}\uFF09`,
      `\u5C97\u4F4D\uFF1A${roleLabel}`,
      roleInstructions ? `\u5C97\u4F4D\u6307\u4EE4\uFF1A
${roleInstructions}` : "",
      step.instruction?.trim() ? `\u672C\u6B65\u8981\u6C42\uFF1A
${step.instruction.trim()}` : "",
      ...skillBlocks
    ].filter(Boolean).join("\n");
  }).join("\n\n");
  const channelLines = channelIds.map((id) => {
    const channel = channels.find((item) => item.id === id);
    if (!channel) return `- ${id}`;
    return [
      `- channelId: ${channel.id} | ${channel.name}\uFF08${channel.format}\uFF09`,
      `  \u6807\u9898\u6700\u591A ${channel.maxTitle} \u5B57\uFF1B\u6B63\u6587 ${channel.minBody}\u2013${channel.maxBody} \u5B57\uFF1B\u81F3\u5C11 ${channel.minHashtags} \u4E2A\u8BDD\u9898\u6807\u7B7E\u3002`,
      channel.ruleLines.length ? `  \u89C4\u5219\uFF1A${channel.ruleLines.join("\uFF1B")}` : ""
    ].filter(Boolean).join("\n");
  }).join("\n");
  const system = [
    "\u4F60\u662F Creator Studio \u7684\u5185\u5BB9\u751F\u6210\u5F15\u64CE\u3002\u8BF7\u4E25\u683C\u4F9D\u636E\u7ED9\u5B9A\u7684\u5DE5\u4F5C\u6D41\u3001\u5C97\u4F4D\u6307\u4EE4\u4E0E\u7ED1\u5B9A Skill\uFF0C\u628A\u9009\u9898\u7B80\u62A5\u5199\u6210\u4E00\u7248\u53EF\u76F4\u63A5\u5BA1\u9605\u7684\u4E2D\u6587\u6BCD\u7A3F\u548C\u6BCF\u4E2A\u6E20\u9053\u7684\u72EC\u7ACB\u7A3F\u4EF6\u3002",
    "\u4E0D\u8981\u8C03\u7528\u5DE5\u5177\u3002\u53EA\u8FD4\u56DE\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u8F93\u51FA Markdown \u4EE3\u7801\u5757\u3001\u89E3\u91CA\u6216 JSON \u4E4B\u5916\u7684\u4EFB\u4F55\u6587\u5B57\u3002",
    "\u8F93\u51FA JSON \u7ED3\u6784\uFF1A",
    '{"thesis":"\u4E00\u53E5\u8BDD\u6838\u5FC3\u5224\u65AD","body":"\u6BCD\u7A3F\u6B63\u6587\uFF0C\u6BB5\u843D\u4E4B\u95F4\u7A7A\u4E00\u884C","sources":[{"title":"\u6765\u6E90\u6807\u9898","note":"\u6765\u6E90\u8981\u70B9","url":"\u53EF\u9009\u94FE\u63A5"}],"variants":[{"channelId":"\u5FC5\u987B\u4E0E\u4E0B\u65B9 channelId \u4E00\u81F4","title":"\u6E20\u9053\u6807\u9898","body":"\u6E20\u9053\u6B63\u6587\uFF0C\u6BB5\u843D\u4E4B\u95F4\u7A7A\u4E00\u884C","hashtags":["#\u8BDD\u9898"]}]}',
    "\u8981\u6C42\uFF1A\u4E8B\u5B9E\u4E0E\u89C2\u70B9\u5206\u5F00\uFF1B\u672A\u63D0\u4F9B\u7684\u5177\u4F53\u4E8B\u5B9E\u4E0D\u8981\u7F16\u9020\uFF0C\u7F3A\u5C11\u4F9D\u636E\u65F6\u5728\u6B63\u6587\u4E2D\u660E\u786E\uFF0C\u5E76\u5728 sources \u91CC\u8BF4\u660E\u6765\u6E90\u4E3A\u9879\u76EE\u7B80\u62A5\u3002\u6BCF\u4E2A\u6E20\u9053\u90FD\u5FC5\u987B\u6709\u4E00\u6761 variant\uFF0C\u9075\u5B88\u5404\u81EA\u6807\u9898\u3001\u6B63\u6587\u957F\u5EA6\u548C\u6807\u7B7E\u8981\u6C42\u3002"
  ].join("\n");
  const user = [
    `\u9009\u9898\u6807\u9898\uFF1A${input.title}`,
    `\u5185\u5BB9\u7B80\u62A5\uFF1A
${input.brief.trim() || "\uFF08\u672A\u586B\u5199\uFF0C\u56F4\u7ED5\u6807\u9898\u5199\u4E00\u7248\u53EF\u7EE7\u7EED\u7F16\u8F91\u7684\u521D\u7A3F\uFF09"}`,
    `\u6838\u5FC3\u89D2\u5EA6\uFF1A${input.angle.trim() || "\uFF08\u672A\u6307\u5B9A\uFF0C\u7531\u4F60\u63D0\u70BC\u4E00\u4E2A\u6E05\u6670\u5224\u65AD\uFF09"}`,
    `\u5F53\u524D\u5DE5\u4F5C\u6D41\uFF1A${workflow.name} \xB7 v${workflow.revision}
${workflow.description}`,
    `\u5305\u542B\u6E20\u9053\uFF1A
${channelLines}`,
    `\u5DE5\u4F5C\u6D41\u6B65\u9AA4\u3001\u5C97\u4F4D\u4E0E Skill\uFF1A
${stepLines || "\uFF08\u6CA1\u6709\u989D\u5916\u6307\u4EE4\uFF0C\u6309\u901A\u7528\u5185\u5BB9\u7F16\u8F91\u6807\u51C6\u5B8C\u6210\uFF09"}`,
    input.existingMaster ? `\u5DF2\u6709\u6BCD\u7A3F\uFF08\u5FC5\u987B\u4FDD\u7559\u5176\u4E2D\u7684\u6838\u5FC3\u5224\u65AD\u4E0E\u4E8B\u5B9E\uFF0C\u53EA\u6539\u5199\u6307\u5B9A\u6E20\u9053\uFF0C\u4E0D\u8981\u6539\u5199\u6BCD\u7A3F\uFF09\uFF1A
\u6838\u5FC3\u5224\u65AD\uFF1A${input.existingMaster.thesis}
${input.existingMaster.body}` : ""
  ].join("\n\n");
  return { system, user };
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
    throw new LlmCallError("\u6A21\u578B\u8FD4\u56DE\u7684\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002\u8BF7\u91CD\u8BD5\u6216\u5207\u6362\u5230\u672C\u5730\u6A21\u677F\u3002", "MODEL_OUTPUT_INVALID");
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
async function generateWithModel(input) {
  const { system, user } = buildModelPrompt(input);
  const result = await input.bridge.generate({
    provider: input.provider,
    model: input.model,
    system,
    user,
    temperature: 0.45,
    maxTokens: 3200
  });
  const parsed = doc(parseJsonObject(result.text));
  const thesis = textOf(parsed.thesis);
  const body = textOf(parsed.body);
  if (!thesis) throw new LlmCallError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6838\u5FC3\u5224\u65AD\uFF08thesis\uFF09\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "MODEL_OUTPUT_INVALID");
  if (!body) throw new LlmCallError("\u6A21\u578B\u6CA1\u6709\u8FD4\u56DE\u6BCD\u7A3F\u6B63\u6587\uFF08body\uFF09\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002", "MODEL_OUTPUT_INVALID");
  const rawVariants = Array.isArray(parsed.variants) ? parsed.variants : [];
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
      throw new LlmCallError(`\u6A21\u578B\u8FD4\u56DE\u7684\u5185\u5BB9\u7F3A\u5C11\u300C${channel?.name ?? channelId}\u300D\u6E20\u9053\u7A3F\uFF0C\u672A\u5199\u56DE\u9879\u76EE\u3002\u8BF7\u91CD\u8BD5\u6216\u5207\u6362\u672C\u5730\u6A21\u677F\u3002`, "MODEL_OUTPUT_INVALID");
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
    master: {
      thesis,
      body,
      sources: normalizeSources(parsed.sources, input.brief, input.makeId),
      updatedAt: input.now
    },
    variants,
    ...result.usage ? { usage: result.usage } : {}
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
    "5. \u8FD9\u662F\u4EBA\u5DE5\u53D1\u5E03\u7528\u7684\u6587\u5B57\u7A3F\uFF1BCreator Studio \u4E0D\u4F1A\u81EA\u52A8\u767B\u5F55\u6216\u53D1\u5E03\u5230\u5E73\u53F0\uFF0C\u4E5F\u4E0D\u5305\u542B\u672A\u7ED1\u5B9A\u5230\u8BE5\u6E20\u9053\u7684\u5A92\u4F53\u6587\u4EF6\u3002",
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
function errorMessage2(error) {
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
      throw new MediaCallError(`\u706B\u5C71\u65B9\u821F\u8BF7\u6C42\u5931\u8D25\uFF1A${errorMessage2(error)}`, "MEDIA_REQUEST_FAILED");
    }
    let text = "";
    try {
      text = await response.text();
    } catch (error) {
      throw new MediaCallError(`\u8BFB\u53D6\u706B\u5C71\u65B9\u821F\u54CD\u5E94\u5931\u8D25\uFF1A${errorMessage2(error)}`, "MEDIA_REQUEST_FAILED");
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
      throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF1A${errorMessage2(error)}`, "MEDIA_DOWNLOAD_FAILED");
    }
    if (!response.ok) throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`, "MEDIA_DOWNLOAD_FAILED");
    let bytes;
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      throw new MediaCallError(`\u4E0B\u8F7D\u751F\u6210\u7ED3\u679C\u5931\u8D25\uFF1A${errorMessage2(error)}`, "MEDIA_DOWNLOAD_FAILED");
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
        "- \u4F8B\uFF1A\u300C\u7528\u6C89\u7A33\u514B\u5236\u7684\u4E2D\u6587\u5973\u58F0\u6717\u8BFB\uFF1A\u6B22\u8FCE\u6765\u5230 Creator Studio\u3002\u300D"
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
function refreshLegacyRoleCopy(data, now) {
  const visual = data.roles.find((role) => role.id === "role-visual");
  if (visual) {
    let changed = false;
    if (visual.description === "\u8D1F\u8D23\u5C01\u9762\u7B80\u62A5\u3001\u914D\u56FE\u89C4\u5212\u4E0E\u7D20\u6750\u69FD\u4F4D\uFF0C\u4E0D\u63A5\u7BA1\u6587\u5B57\u5224\u65AD\u3002") {
      visual.description = "\u8D1F\u8D23\u5C01\u9762\u7B80\u62A5\u3001\u914D\u56FE\u89C4\u5212\u4E0E\u56FE\u50CF\u751F\u6210\uFF0C\u4E0D\u63A5\u7BA1\u6587\u5B57\u5224\u65AD\u3002";
      changed = true;
    }
    const oldInstruction = "\u751F\u6210\u56FE\u7247\u524D\u5148\u786E\u8BA4\u56FE\u7247\u6A21\u578B\u69FD\u4F4D\u662F\u5426\u5DF2\u8FDE\u63A5\u3002";
    if (visual.instructions.includes(oldInstruction)) {
      visual.instructions = visual.instructions.replace(oldInstruction, "\u9700\u8981\u914D\u56FE\u65F6\u8C03\u7528\u300C\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5\u300D\uFF0C\u5148\u68C0\u67E5\u751F\u6210\u7ED3\u679C\u518D\u91C7\u7528\u3002");
      changed = true;
    }
    if (visual.tools.includes("\u56FE\u7247\u80FD\u529B\u69FD\uFF08\u672A\u8FDE\u63A5\uFF09")) {
      visual.tools = visual.tools.map((tool) => tool === "\u56FE\u7247\u80FD\u529B\u69FD\uFF08\u672A\u8FDE\u63A5\uFF09" ? "\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5" : tool);
      changed = true;
    }
    if (changed) {
      visual.revision += 1;
      visual.updatedAt = now;
    }
  }
  const video = data.roles.find((role) => role.id === "role-video");
  if (video) {
    let changed = false;
    if (video.description === "\u628A\u9002\u5408\u89C6\u9891\u7684\u6BCD\u7A3F\u62C6\u6210\u5F00\u573A\u3001\u7AE0\u8282\u3001\u5B57\u5E55\u70B9\u4E0E\u7ED3\u5C3E\u884C\u52A8\uFF0C\u4E3A\u540E\u7EED\u89C6\u9891\u80FD\u529B\u9884\u7559\u7ED3\u6784\u3002") {
      video.description = "\u628A\u9002\u5408\u89C6\u9891\u7684\u6BCD\u7A3F\u62C6\u6210\u5F00\u573A\u3001\u7AE0\u8282\u3001\u5B57\u5E55\u70B9\u4E0E\u7ED3\u5C3E\u884C\u52A8\uFF0C\u5E76\u7528\u89C6\u9891\u751F\u6210\u5B8C\u6210\u955C\u5934\u3002";
      changed = true;
    }
    if (video.tools.includes("\u89C6\u9891\u80FD\u529B\u69FD\uFF08\u672A\u8FDE\u63A5\uFF09")) {
      video.tools = video.tools.map((tool) => tool === "\u89C6\u9891\u80FD\u529B\u69FD\uFF08\u672A\u8FDE\u63A5\uFF09" ? "\u89C6\u9891\u751F\u6210 \xB7 Seedance 2.5 Flash" : tool);
      changed = true;
    }
    if (changed) {
      video.revision += 1;
      video.updatedAt = now;
    }
  }
}
function ensureMediaLibrary(data, now) {
  if (!Array.isArray(data.media)) data.media = [];
  const legacyPlaceholders = /* @__PURE__ */ new Set(["model-cover-slot", "model-video-slot"]);
  data.models = data.models.filter((model) => !(legacyPlaceholders.has(model.id) && !model.model && model.provider === "\u672A\u8FDE\u63A5"));
  for (const profile of builtinMediaModels(now)) {
    const alreadyThere = data.models.some((model) => model.id === profile.id || model.provider === profile.provider && model.model === profile.model && model.capability === profile.capability);
    if (!alreadyThere) data.models.push(profile);
  }
  const skillIds = new Set(data.skills.map((skill) => skill.id));
  for (const skill of builtinMediaSkills(now)) {
    if (!skillIds.has(skill.id)) data.skills.push(skill);
  }
  refreshLegacyRoleCopy(data, now);
}

// src/host/workflow.ts
var KINDS = ["research", "master", "adapt", "review", "confirm", "export"];
var DEFAULT_INSTRUCTIONS = {
  research: "\u628A\u7B80\u62A5\u62C6\u6210\u771F\u5B9E\u95EE\u9898\u3001\u6838\u5FC3\u5224\u65AD\u4E0E\u53EF\u8FFD\u6EAF\u6765\u6E90\uFF1B\u672A\u7ECF\u8BC1\u5B9E\u7684\u63A8\u65AD\u4E0D\u8981\u5199\u6210\u4E8B\u5B9E\u3002",
  master: "\u5199\u51FA\u4E00\u4EFD\u53EF\u76F4\u63A5\u7EE7\u7EED\u7F16\u8F91\u7684\u6BCD\u7A3F\uFF1A\u6709\u573A\u666F\u3001\u6709\u5224\u65AD\u3001\u6709\u4F9D\u636E\u3001\u6709\u4E0B\u4E00\u6B65\u3002",
  adapt: "\u6309\u5404\u6E20\u9053\u7684\u6807\u9898\u3001\u5B57\u6570\u548C\u8BED\u6001\u89C4\u5219\u91CD\u5199\uFF0C\u4FDD\u7559\u540C\u4E00\u4E8B\u5B9E\u57FA\u7840\uFF0C\u4E0D\u76F4\u63A5\u622A\u77ED\u3002",
  review: "\u7528\u786E\u5B9A\u6027\u89C4\u5219\u68C0\u67E5\u7F3A\u5931\u5B57\u6BB5\u3001\u5B57\u6570\u3001\u6807\u7B7E\u4E0E\u7EDD\u5BF9\u5316\u8868\u8FBE\uFF1B\u786C\u95EE\u9898\u963B\u585E\u786E\u8BA4\uFF0C\u5EFA\u8BAE\u53EA\u63D0\u9192\u3002",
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
        instruction: "\u6838\u5BF9\u4E8B\u5B9E\u4F9D\u636E\u3001\u7EDD\u5BF9\u5316\u63AA\u8F9E\u4E0E\u6E20\u9053\u9650\u5236\uFF0C\u63D0\u9192\u4FDD\u7559\u53CD\u65B9\u89C6\u89D2\u3002"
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
        instruction: "\u7528\u77ED\u6BB5\u843D\u548C\u524D\u7F6E\u7ED3\u8BBA\u9002\u914D\u6BCF\u4E2A\u6E20\u9053\uFF0C\u4FDD\u7559\u4E8B\u5B9E\u4E3B\u8BED\uFF0C\u4E0D\u4E3A\u51D1\u5B57\u6570\u91CD\u590D\u3002"
      },
      review: {
        title: "\u5FEB\u68C0",
        instruction: "\u5FEB\u901F\u786E\u8BA4\u4E8B\u5B9E\u3001\u6807\u9898\u957F\u5EA6\u4E0E\u6E20\u9053\u9650\u5236\uFF0C\u6807\u51FA\u7EDD\u5BF9\u5316\u5224\u65AD\u3002"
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
    return {
      id: step.id,
      label: step.title,
      ...step.roleId ? { roleId: step.roleId } : {},
      status,
      detail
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
    engine: project.generation?.engine ?? run.engine,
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
function builtinChannels() {
  return [
    {
      id: "xiaohongshu",
      name: "\u5C0F\u7EA2\u4E66\u56FE\u6587",
      platform: "\u5C0F\u7EA2\u4E66",
      format: "\u56FE\u6587\u7B14\u8BB0",
      tagline: "\u77ED\u6807\u9898 \xB7 \u5F3A\u6536\u83B7 \xB7 \u8BDD\u9898\u6807\u7B7E",
      description: "\u9002\u5408\u628A\u4E00\u7BC7\u6BCD\u7A3F\u538B\u7F29\u6210\u53EF\u4EE5\u6536\u85CF\u548C\u8F6C\u53D1\u7684\u56FE\u6587\u7B14\u8BB0\u3002",
      color: "#F25F7A",
      maxTitle: 20,
      minBody: 60,
      maxBody: 1e3,
      minHashtags: 3,
      ruleLines: ["\u6807\u9898\u4E0D\u8D85\u8FC7 20 \u5B57", "\u6B63\u6587 60\u20131000 \u5B57", "\u81F3\u5C11 3 \u4E2A\u8BDD\u9898\u6807\u7B7E", "\u5148\u7ED9\u8BFB\u8005\u6536\u83B7\uFF0C\u518D\u5C55\u5F00\u65B9\u6CD5"]
    },
    {
      id: "x",
      name: "X thread",
      platform: "X",
      format: "\u77ED\u5E16\u4E32",
      tagline: "\u89C2\u70B9\u5148\u884C \xB7 \u77ED\u53E5\u8282\u594F",
      description: "\u628A\u6838\u5FC3\u5224\u65AD\u62C6\u6210\u53EF\u4EE5\u8FDE\u7EED\u9605\u8BFB\u7684\u77ED\u5E16\uFF0C\u4FDD\u7559\u6E05\u6670\u7684\u4E2A\u4EBA\u89C6\u89D2\u3002",
      color: "#4F6BED",
      maxTitle: 80,
      minBody: 60,
      maxBody: 280,
      minHashtags: 1,
      ruleLines: ["\u6807\u9898\u4E0D\u8D85\u8FC7 80 \u5B57", "\u6B63\u6587 60\u2013280 \u5B57", "\u81F3\u5C11 1 \u4E2A\u8BDD\u9898\u6807\u7B7E", "\u6BCF\u6761\u53EA\u653E\u4E00\u4E2A\u5224\u65AD"]
    },
    {
      id: "bilibili",
      name: "B \u7AD9\u89C6\u9891\u7B56\u5212",
      platform: "\u54D4\u54E9\u54D4\u54E9",
      format: "\u89C6\u9891\u811A\u672C",
      tagline: "\u5F00\u573A\u94A9\u5B50 \xB7 \u7AE0\u8282\u7ED3\u6784 \xB7 \u884C\u52A8\u6E05\u5355",
      description: "\u628A\u89C2\u70B9\u5C55\u5F00\u6210\u6709\u5F00\u573A\u3001\u62C6\u89E3\u548C\u7ED3\u5C3E\u884C\u52A8\u7684\u53E3\u64AD\u811A\u672C\u3002",
      color: "#0EA5A4",
      maxTitle: 60,
      minBody: 120,
      maxBody: 5e3,
      minHashtags: 0,
      ruleLines: ["\u6807\u9898\u4E0D\u8D85\u8FC7 60 \u5B57", "\u6B63\u6587 120\u20135000 \u5B57", "\u5141\u8BB8\u65E0\u8BDD\u9898\u6807\u7B7E", "\u6BCF\u6BB5\u90FD\u8981\u63A8\u8FDB\u4E00\u4E2A\u95EE\u9898"]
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
        "- \u6807\u9898\u8D85\u51FA\u6E20\u9053\u9650\u5236\u3002",
        "- \u6B63\u6587\u4E3A\u7A7A\u6216\u8FC7\u77ED\u3002",
        "- \u8BDD\u9898\u6807\u7B7E\u6570\u91CF\u4E0D\u8DB3\u3002",
        "",
        "## \u5EFA\u8BAE",
        "- \u7EDD\u5BF9\u5316\u8868\u8FBE\u6539\u6210\u6709\u6761\u4EF6\u5224\u65AD\u3002",
        "- \u6CA1\u6709\u6765\u6E90\u5361\u65F6\u660E\u786E\u63D0\u793A\u3002"
      ].join(ENTER),
      [
        "# \u5BA1\u7A3F\u7EA2\u7EBF",
        "",
        "## \u786C\u95EE\u9898",
        "- \u6807\u9898\u8D85\u51FA\u6E20\u9053\u9650\u5236\u3002",
        "- \u6B63\u6587\u4E3A\u7A7A\u6216\u8FC7\u77ED\u3002",
        "- \u8BDD\u9898\u6807\u7B7E\u6570\u91CF\u4E0D\u8DB3\u3002",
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
      tagline: "\u628A\u96F6\u6563\u4FE1\u606F\u53D8\u6210\u53EF\u6838\u67E5\u7684\u7EBF\u7D22",
      description: "\u5728\u52A8\u7B14\u524D\u628A\u7B80\u62A5\u62C6\u6210\u4E8B\u5B9E\u3001\u89C2\u70B9\u4E0E\u5F85\u6838\u5B9E\u9879\uFF0C\u4E0D\u8BA9\u672A\u7ECF\u68C0\u9A8C\u7684\u5224\u65AD\u6DF7\u8FDB\u6BCD\u7A3F\u3002",
      color: "#3B82F6",
      initials: "\u7814",
      instructions: ["\u5148\u8BFB\u9879\u76EE\u7B80\u62A5\u548C\u6765\u6E90\u5361\u3002", "\u533A\u5206\u4E8B\u5B9E\u3001\u89C2\u70B9\u548C\u63A8\u8BBA\u3002", "\u6BCF\u4E2A\u672A\u89E3\u51B3\u95EE\u9898\u90FD\u8981\u663E\u5F0F\u5199\u51FA\u6765\u3002"].join(ENTER),
      skillIds: ["skill-source-check"],
      tools: ["\u9879\u76EE\u7B80\u62A5", "\u6765\u6E90\u5361", "\u5F85\u6838\u5B9E\u6E05\u5355"],
      revision: 3,
      updatedAt: now
    },
    {
      id: "role-editor",
      name: "\u4E3B\u7F16",
      tagline: "\u5B9A\u89D2\u5EA6\u3001\u642D\u9AA8\u67B6\u3001\u5199\u6BCD\u7A3F",
      description: "\u628A\u9009\u9898\u53D8\u6210\u4E00\u4E2A\u6E05\u6670\u53EF\u4F20\u64AD\u7684\u6838\u5FC3\u5224\u65AD\uFF0C\u5E76\u642D\u5EFA\u53EF\u4EE5\u88AB\u6539\u5199\u7684\u6BCD\u7A3F\u7ED3\u6784\u3002",
      color: "#7C5CFF",
      initials: "\u7F16",
      instructions: ["\u7528\u4E00\u4E2A\u5224\u65AD\u7EDF\u9886\u5168\u7BC7\u3002", "\u5148\u7ED3\u6784\u540E\u6DA6\u8272\u3002", "\u5728\u6BCD\u7A3F\u91CC\u7559\u4E0B\u53EF\u4EE5\u9A8C\u8BC1\u7684\u884C\u52A8\u5EFA\u8BAE\u3002"].join(ENTER),
      skillIds: ["skill-editorial-angle", "skill-source-check"],
      tools: ["\u6BCD\u7A3F\u7F16\u8F91", "\u6765\u6E90\u5361", "\u7248\u672C\u5BF9\u6BD4"],
      revision: 4,
      updatedAt: now
    },
    {
      id: "role-writer",
      name: "\u6E20\u9053\u5199\u624B",
      tagline: "\u540C\u4E00\u4E2A\u89C2\u70B9\uFF0C\u8BF4\u5BF9\u6BCF\u4E2A\u5E73\u53F0\u7684\u8BED\u611F",
      description: "\u6839\u636E\u6E20\u9053\u89C4\u5219\u6539\u5199\u6BCD\u7A3F\uFF0C\u800C\u4E0D\u662F\u7B80\u5355\u622A\u77ED\u6216\u590D\u5236\u7C98\u8D34\u3002",
      color: "#F25F7A",
      initials: "\u5199",
      instructions: ["\u5148\u8BFB\u6E20\u9053\u89C4\u5219\uFF0C\u518D\u52A8\u7B14\u3002", "\u4FDD\u7559\u6838\u5FC3\u5224\u65AD\uFF0C\u6539\u53D8\u8868\u8FBE\u8282\u594F\u3002", "\u4E0D\u8981\u628A\u5176\u4ED6\u5E73\u53F0\u7684\u7ED3\u5C3E\u7167\u642C\u8FC7\u6765\u3002"].join(ENTER),
      skillIds: ["skill-xhs-voice", "skill-video-outline"],
      tools: ["\u6E20\u9053\u5305", "\u6E20\u9053\u7A3F", "\u8BDD\u9898\u6807\u7B7E"],
      revision: 2,
      updatedAt: now
    },
    {
      id: "role-reviewer",
      name: "\u5BA1\u7A3F\u5B98",
      tagline: "\u53EA\u5BA1\u4E0D\u6539\uFF0C\u628A\u95EE\u9898\u8BF4\u6E05\u695A",
      description: "\u5728\u4EBA\u5DE5\u786E\u8BA4\u524D\u6267\u884C\u786E\u5B9A\u6027\u68C0\u67E5\uFF0C\u7528\u786C\u95EE\u9898\u4E0E\u5EFA\u8BAE\u4E24\u7EA7\u7ED3\u679C\u5B88\u4F4F\u8D28\u91CF\u7EBF\u3002",
      color: "#D97706",
      initials: "\u5BA1",
      instructions: ["\u53EA\u6307\u51FA\u95EE\u9898\uFF0C\u4E0D\u76F4\u63A5\u6539\u7A3F\u3002", "\u786C\u95EE\u9898\u5FC5\u987B\u963B\u585E\u786E\u8BA4\u3002", "\u5EFA\u8BAE\u53EA\u63D0\u793A\uFF0C\u4E0D\u66FF\u521B\u4F5C\u8005\u505A\u51B3\u5B9A\u3002"].join(ENTER),
      skillIds: ["skill-review-gate"],
      tools: ["\u786E\u5B9A\u6027\u68C0\u67E5", "\u5BA1\u7A3F\u6E05\u5355", "\u786E\u8BA4\u524D\u95E8\u7981"],
      revision: 2,
      updatedAt: now
    },
    {
      id: "role-visual",
      name: "\u89C6\u89C9\u5236\u4F5C",
      tagline: "\u628A\u89C2\u70B9\u53D8\u6210\u4E00\u773C\u80FD\u61C2\u7684\u5C01\u9762",
      description: "\u8D1F\u8D23\u5C01\u9762\u7B80\u62A5\u3001\u914D\u56FE\u89C4\u5212\u4E0E\u7D20\u6750\u69FD\u4F4D\uFF0C\u4E0D\u63A5\u7BA1\u6587\u5B57\u5224\u65AD\u3002",
      color: "#0EA5A4",
      initials: "\u89C6",
      instructions: ["\u5148\u8BFB\u6807\u9898\u4E0E\u6838\u5FC3\u5224\u65AD\u3002", "\u6BCF\u5F20\u56FE\u53EA\u627F\u62C5\u4E00\u4E2A\u4FE1\u606F\u4EFB\u52A1\u3002", "\u9700\u8981\u914D\u56FE\u65F6\u8C03\u7528\u300C\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5\u300D\uFF0C\u5148\u68C0\u67E5\u751F\u6210\u7ED3\u679C\u518D\u91C7\u7528\u3002"].join(ENTER),
      skillIds: ["skill-cover-brief"],
      tools: ["\u5C01\u9762\u7B80\u62A5", "\u56FE\u50CF\u751F\u6210 \xB7 Seedream 5.5"],
      revision: 1,
      updatedAt: now
    },
    {
      id: "role-video",
      name: "\u77ED\u89C6\u9891\u5236\u4F5C",
      tagline: "\u4ECE\u6587\u5B57\u811A\u672C\u8D70\u5411\u955C\u5934\u4E0E\u8282\u594F",
      description: "\u628A\u9002\u5408\u89C6\u9891\u7684\u6BCD\u7A3F\u62C6\u6210\u5F00\u573A\u3001\u7AE0\u8282\u3001\u5B57\u5E55\u70B9\u4E0E\u7ED3\u5C3E\u884C\u52A8\uFF0C\u4E3A\u540E\u7EED\u89C6\u9891\u80FD\u529B\u9884\u7559\u7ED3\u6784\u3002",
      color: "#8B5CF6",
      initials: "\u5F71",
      instructions: ["\u5148\u5224\u65AD\u8FD9\u4E2A\u9009\u9898\u662F\u5426\u9002\u5408\u89C6\u9891\u3002", "\u6BCF\u4E00\u8282\u53EA\u56DE\u7B54\u4E00\u4E2A\u95EE\u9898\u3002", "\u7528\u955C\u5934\u76EE\u6807\u800C\u4E0D\u662F\u5F62\u5BB9\u8BCD\u5199\u5206\u955C\u3002"].join(ENTER),
      skillIds: ["skill-video-outline"],
      tools: ["\u89C6\u9891\u811A\u672C", "\u5206\u955C\u6E05\u5355", "\u89C6\u9891\u751F\u6210 \xB7 Seedance 2.5 Flash"],
      revision: 1,
      updatedAt: now
    }
  ];
}
function builtinModels(now = "") {
  return [
    {
      id: "model-local-text",
      name: "Studio \u672C\u5730\u6A21\u677F",
      provider: "\u672C\u673A \xB7 \u79BB\u7EBF",
      capability: "text",
      status: "ready",
      description: "\u4E0D\u8054\u7F51\u3001\u53EF\u590D\u73B0\u7684\u79BB\u7EBF\u6A21\u677F\u3002",
      note: "\u9002\u5408\u5148\u9A8C\u8BC1\u6D41\u7A0B\uFF0C\u6216\u5728\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u65F6\u4F7F\u7528\u3002",
      revision: 1,
      updatedAt: now
    },
    ...builtinMediaModels(now)
  ];
}
function createSeedData(now, makeId) {
  const channels = builtinChannels();
  const workflows = defaultWorkflows(now);
  const data = {
    version: 3,
    roles: builtinRoles(now),
    skills: builtinSkills(now),
    channels,
    models: builtinModels(now),
    workflows,
    settings: { generationEngine: "local", textModel: null },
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
        engine: "local",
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
var defaultMakeId = (prefix) => `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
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
  return (item.version === 1 || item.version === 2 || item.version === 3) && Array.isArray(item.roles) && Array.isArray(item.skills) && Array.isArray(item.channels) && Array.isArray(item.models) && Array.isArray(item.projects) && Array.isArray(item.runs) && Array.isArray(item.activities) && Array.isArray(item.exports);
}
function upgradeStudioData(raw, now) {
  const item = record(raw);
  const data = structuredClone(raw);
  if (data.version === 1) {
    data.version = 2;
    data.workflows = defaultWorkflows(now);
    data.settings = { generationEngine: "local", textModel: null };
    const first = data.workflows[0];
    for (const project of data.projects) {
      if (!project.workflowId) project.workflowId = first.id;
    }
  }
  if (!Array.isArray(data.workflows) || !data.workflows.length) data.workflows = defaultWorkflows(now);
  if (!data.settings || typeof data.settings !== "object") {
    data.settings = { generationEngine: "local", textModel: null };
  }
  if (data.settings.generationEngine !== "dsh") data.settings.generationEngine = "local";
  data.settings.textModel = data.settings.textModel ?? null;
  for (const project of data.projects) {
    if (!project.workflowId) project.workflowId = data.workflows[0].id;
  }
  for (const model of data.models) {
    if (!model.revision) model.revision = 1;
    if (!model.updatedAt) model.updatedAt = now;
  }
  ensureMediaLibrary(data, now);
  data.version = 3;
  return data;
}
function safeFilePart(value) {
  const base = path.basename(value);
  if (!base || base !== value || base.includes("..")) throw new StudioError("\u5BFC\u51FA\u6587\u4EF6\u540D\u4E0D\u5B89\u5168\u3002");
  return base;
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
var ROLE_COLORS = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6", "#EC4899"];
var MEDIA_LABELS2 = { image: "\u56FE\u50CF", video: "\u89C6\u9891", audio: "\u97F3\u9891", "3d": "3D" };
function asStudioError(error) {
  if (error instanceof MediaCallError) return new StudioError(error.message, error.code);
  if (error instanceof Error) return error;
  return new StudioError("\u5A92\u4F53\u751F\u6210\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "MEDIA_ERROR");
}
var StudioEngine = class {
  rootDir;
  stateFile;
  exportsDir;
  mediaDir;
  clock;
  makeId;
  llm;
  media;
  data = null;
  initPromise = null;
  pending = Promise.resolve();
  constructor(options) {
    this.rootDir = options.rootDir;
    this.stateFile = path.join(options.rootDir, "studio.json");
    this.exportsDir = path.join(options.rootDir, "exports");
    this.mediaDir = path.join(options.rootDir, "media");
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.media = options.media ?? null;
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
    await mkdir(this.rootDir, { recursive: true });
    try {
      const raw = await readFile(this.stateFile, "utf8");
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError("\u672C\u5730\u5DE5\u4F5C\u533A\u6570\u636E\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684 JSON\u3002", "CORRUPT_STATE");
      }
      if (!isStudioData(parsed)) throw new StudioError("\u672C\u5730\u5DE5\u4F5C\u533A\u6570\u636E\u6587\u4EF6\u7ED3\u6784\u4E0D\u53D7\u652F\u6301\u3002", "CORRUPT_STATE");
      const upgraded = upgradeStudioData(parsed, this.now());
      const changed = JSON.stringify(parsed) !== JSON.stringify(upgraded);
      if (changed) await this.persist(upgraded);
      this.data = upgraded;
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
    await mkdir(this.rootDir, { recursive: true });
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
  async snapshot() {
    await this.init();
    await this.pending;
    return clone(this.data);
  }
  async dispatch(action) {
    return this.enqueue(async () => {
      await this.init();
      const next = clone(this.data);
      const result = await this.applyAction(next, action.type, record(action.payload));
      await this.persist(next);
      this.data = next;
      return { snapshot: clone(next), result: result === void 0 ? null : result };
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
      case "skill.debug":
        return this.debugSkill(data, payload);
      case "role.save":
        return this.saveRole(data, payload);
      case "workflow.save":
        return this.saveWorkflow(data, payload);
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
      case "settings.save":
        return this.saveSettings(data, payload);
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
    const engine = data.settings.generationEngine;
    let master;
    let variants;
    let generation;
    if (engine === "dsh") {
      const selection = data.settings.textModel;
      if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9 DSH \u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u300D\u9875\u5B8C\u6210\u914D\u7F6E\u3002", "MODEL_NOT_CONFIGURED");
      if (!this.llm) throw new StudioError("DSH \u6A21\u578B\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u6A21\u578B\u8BBE\u7F6E\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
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
          bridge: this.llm,
          now,
          makeId: this.makeId
        });
        master = generated.master;
        variants = generated.variants;
        generation = {
          engine: "dsh",
          workflowId: workflow.id,
          workflowName: workflow.name,
          workflowRevision: workflow.revision,
          provider: selection.provider,
          model: selection.model,
          modelLabel: selection.label,
          ...generated.usage ? { usage: generated.usage } : {},
          generatedAt: now
        };
      } catch (error) {
        if (error instanceof LlmCallError) throw new StudioError(error.message, error.code);
        throw new StudioError(`\u6A21\u578B\u751F\u6210\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MODEL_ERROR");
      }
    } else {
      const content = buildContent({
        title: project.title,
        brief: project.brief,
        angle: project.angle,
        channelIds: project.channelIds,
        channels: data.channels,
        now,
        makeId: this.makeId
      });
      master = content.master;
      variants = content.variants;
      generation = {
        engine: "local",
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        generatedAt: now
      };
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
      `\u300A${project.title}\u300B\u5DF2\u7531${generation.engine === "dsh" ? `\u300C${generation.modelLabel ?? "DSH \u6A21\u578B"}\u300D` : "\u672C\u5730\u6A21\u677F"}\u751F\u6210 ${project.variants.length} \u7BC7\u6E20\u9053\u7A3F${project.status === "needs_changes" ? "\uFF0C\u9700\u8981\u4FEE\u6539" : ""}\u3002`,
      project.id
    );
    return { projectId: project.id, runId: run.id, engine: generation.engine, workflowId: workflow.id };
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
    const engine = data.settings.generationEngine;
    let variant;
    let usage;
    if (engine === "dsh") {
      const selection = data.settings.textModel;
      if (!selection) throw new StudioError("\u5C1A\u672A\u9009\u62E9 DSH \u6A21\u578B\u3002\u8BF7\u5148\u5728\u300C\u6A21\u578B\u300D\u9875\u5B8C\u6210\u914D\u7F6E\u3002", "MODEL_NOT_CONFIGURED");
      if (!this.llm) throw new StudioError("DSH \u6A21\u578B\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5 DSH \u6A21\u578B\u8BBE\u7F6E\u540E\u91CD\u8BD5\u3002", "MODEL_UNAVAILABLE");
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
          bridge: this.llm,
          now,
          makeId: this.makeId,
          existingMaster: { thesis: project.master.thesis, body: project.master.body }
        });
        variant = generated.variants[0];
        usage = generated.usage;
        project.generation = {
          engine: "dsh",
          workflowId: workflow.id,
          workflowName: workflow.name,
          workflowRevision: workflow.revision,
          provider: selection.provider,
          model: selection.model,
          modelLabel: selection.label,
          ...usage ? { usage } : {},
          generatedAt: now
        };
      } catch (error) {
        if (error instanceof LlmCallError) throw new StudioError(error.message, error.code);
        throw new StudioError(`\u6A21\u578B\u751F\u6210\u5931\u8D25\uFF1A${errorMessage3(error)}`, "MODEL_ERROR");
      }
    } else {
      variant = buildVariantFromMaster({
        topic: project.title,
        thesis: project.master.thesis,
        brief: project.brief,
        masterBody: project.master.body,
        channelId,
        channel,
        now,
        makeId: this.makeId
      });
      project.generation = {
        engine: "local",
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        generatedAt: now
      };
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
      generator: project.generation?.engine === "dsh" ? "dsh-llm" : "studio-local-template-engine"
    };
    const fileText = `${JSON.stringify(bundle, null, 2)}
`;
    const fileName = `${exportId}.json`;
    await mkdir(this.exportsDir, { recursive: true });
    await writeFile(path.join(this.exportsDir, safeFilePart(fileName)), fileText, "utf8");
    for (const publishFile of publishOutputs) {
      await writeFile(path.join(this.exportsDir, safeFilePart(publishFile.fileName)), publishFile.text, "utf8");
    }
    for (const exported of exportedMedia) {
      await writeFile(path.join(this.exportsDir, safeFilePart(exported.file.fileName)), exported.bytes);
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
          bytes = await readFile(path.join(this.mediaDir, sourceName));
        } catch (error) {
          if (error.code === "ENOENT") {
            throw new StudioError("\u7ED1\u5B9A\u7684\u7D20\u6750\u6587\u4EF6\u4E0D\u5B58\u5728\uFF0C\u8BF7\u91CD\u65B0\u6302\u8F7D\u540E\u518D\u5BFC\u51FA\u3002", "NOT_FOUND");
          }
          throw new StudioError(`\u8BFB\u53D6\u7D20\u6750\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage3(error)}`, "IO_ERROR");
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
  debugSkill(data, payload) {
    const skill = this.skill(data, payload);
    const sample = asText(payload.sample).trim() || "\u5728\u8FD9\u91CC\u7C98\u8D34\u4E00\u6BB5\u6837\u4F8B\u8F93\u5165\u3002";
    const stable = skill.versions.find((version) => version.version === skill.stableVersion);
    const stableContent = stable?.content.trim() ?? "";
    const suppliedContent = typeof payload.content === "string" && payload.content.trim() ? payload.content : null;
    const previewContent = suppliedContent !== null ? suppliedContent : skill.draft;
    const editingDraft = suppliedContent !== null && previewContent !== skill.draft;
    const draftChanged = previewContent.trim() !== stableContent;
    const savedDraftChanged = skill.draft.trim() !== stableContent;
    const previewCharacters = charCount(previewContent);
    const rules = previewContent.split("\n").filter((line) => line.trim().startsWith("-")).length;
    const sourceDetail = editingDraft ? `stable v${skill.stableVersion} \xB7 \u5F53\u524D\u7F16\u8F91\u5185\u5BB9\u6709\u672A\u4FDD\u5B58\u6539\u52A8` : `stable v${skill.stableVersion} \xB7 \u8349\u7A3F${savedDraftChanged ? "\u6709\u6539\u52A8" : "\u4E0E\u7A33\u5B9A\u7248\u4E00\u81F4"}`;
    const contentLabel = editingDraft ? "\u5F53\u524D\u7F16\u8F91\u8349\u7A3F\uFF08\u672A\u4FDD\u5B58\uFF09" : savedDraftChanged ? "\u5DF2\u4FDD\u5B58\u8349\u7A3F" : "\u7A33\u5B9A\u7248";
    return {
      skillId: skill.id,
      mode: "local_preview",
      stableVersion: skill.stableVersion,
      draftChanged,
      sampleCharacters: charCount(sample),
      previewCharacters,
      trace: [
        { step: "\u8F7D\u5165 Skill", detail: sourceDetail },
        { step: "\u8BFB\u53D6\u6837\u4F8B\u8F93\u5165", detail: `${charCount(sample)} \u4E2A\u5B57\u7B26` },
        { step: "\u5185\u5BB9\u7EDF\u8BA1", detail: `${previewCharacters} \u4E2A\u5B57\u7B26 \xB7 ${rules} \u6761\u4EE5\u300C-\u300D\u5F00\u5934\u7684\u5217\u8868\u9879\uFF08\u4EC5\u7EDF\u8BA1\uFF09` },
        { step: "\u5B8C\u6210\u672C\u5730\u9884\u89C8", detail: "\u672A\u8C03\u7528\u6A21\u578B\u3001\u672A\u5199\u5165\u9879\u76EE\u3001\u672A\u751F\u6210\u5BFC\u51FA\u6587\u4EF6" }
      ],
      output: `\u672C\u5730\u9884\u89C8\u5DF2\u8F7D\u5165\u300C${skill.name}\u300D${contentLabel}\uFF0C\u53EA\u5B8C\u6210\u5B57\u7B26\u4E0E\u5217\u8868\u9879\u7EDF\u8BA1\uFF0C\u4E0D\u5224\u65AD\u53EF\u8BFB\u6027\u6216\u5185\u5BB9\u8D28\u91CF\uFF0C\u4E5F\u4E0D\u4EE3\u8868\u771F\u5B9E\u6A21\u578B\u63A8\u7406\u3002\u771F\u5B9E DSH \u4F1A\u8BDD\u8C03\u8BD5\u5C1A\u672A\u63A5\u5165\u3002`
    };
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
      next.steps = steps;
    }
    next.revision += 1;
    next.updatedAt = now;
    data.workflows = data.workflows.map((workflow) => workflow.id === next.id ? next : workflow);
    this.log(data, "workflow", `\u66F4\u65B0\u521B\u4F5C\u6D41\u300C${next.name}\u300D\u4E3A v${next.revision}\u3002`);
    return { workflowId: next.id, revision: next.revision };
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
    data.settings.generationEngine = "dsh";
    this.log(data, "model", `\u9009\u62E9 DSH \u6587\u672C\u6A21\u578B\u300C${label}\u300D\u3002`);
    return { textModel, generationEngine: "dsh" };
  }
  saveSettings(data, payload) {
    const engine = asText(payload.generationEngine).trim();
    if (engine !== "local" && engine !== "dsh") throw new StudioError("\u672A\u77E5\u7684\u751F\u6210\u5F15\u64CE\u3002", "VALIDATION_ERROR");
    if (engine === "dsh") {
      if (!data.settings.textModel) throw new StudioError("\u8BF7\u5148\u914D\u7F6E\u4E00\u4E2A DSH \u6587\u672C\u6A21\u578B\u3002", "MODEL_NOT_CONFIGURED");
      if (!this.llm) throw new StudioError("DSH \u6A21\u578B\u670D\u52A1\u5F53\u524D\u4E0D\u53EF\u7528\uFF0C\u65E0\u6CD5\u5207\u6362\u5230\u6A21\u578B\u751F\u6210\u3002", "MODEL_UNAVAILABLE");
    }
    data.settings.generationEngine = engine;
    return { settings: data.settings };
  }
  saveModel(data, payload) {
    const id = asText(payload.id).trim();
    const existing = id ? data.models.find((model) => model.id === id) : void 0;
    if (id && !existing) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u6A21\u578B\u6863\u6848\u3002", "NOT_FOUND");
    const now = this.now();
    const capability = asText(payload.capability, existing?.capability ?? "image").trim();
    if (!["image", "video", "audio", "3d"].includes(capability)) {
      throw new StudioError("\u6587\u672C\u6A21\u578B\u8BF7\u5728\u300C\u751F\u6210\u5F15\u64CE\u300D\u4E2D\u9009\u62E9 DSH \u6A21\u578B\u6216\u4F7F\u7528\u672C\u5730\u6A21\u677F\u3002", "VALIDATION_ERROR");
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
      tagline: "",
      description: "",
      color: ROLE_COLORS[data.roles.length % ROLE_COLORS.length],
      initials: "\u65B0",
      instructions: "",
      skillIds: [],
      tools: [],
      revision: 0,
      updatedAt: now
    };
    if (payload.name !== void 0) role.name = requiredText(payload.name, "\u5C97\u4F4D\u540D\u79F0");
    if (payload.tagline !== void 0) role.tagline = asText(payload.tagline).trim();
    if (payload.description !== void 0) role.description = asText(payload.description).trim();
    if (payload.instructions !== void 0) role.instructions = asText(payload.instructions).trim();
    if (payload.color !== void 0) role.color = asText(payload.color).trim() || role.color;
    if (payload.initials !== void 0) {
      role.initials = clip(asText(payload.initials).trim() || role.name.slice(0, 1), 2);
    } else if (!existing) {
      role.initials = clip(asText(payload.name).trim().slice(0, 1), 2);
    }
    if (payload.skillIds !== void 0) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      const unknown = ids.find((skillId) => !data.skills.some((skill) => skill.id === skillId));
      if (unknown) throw new StudioError(`\u627E\u4E0D\u5230\u7ED1\u5B9A\u7684 Skill\uFF1A${unknown}`, "VALIDATION_ERROR");
      role.skillIds = ids;
    }
    if (payload.tools !== void 0) role.tools = [...new Set(asStringArray(payload.tools))];
    if (!role.name) throw new StudioError("\u5C97\u4F4D\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A\u3002", "VALIDATION_ERROR");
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
    await mkdir(this.mediaDir, { recursive: true });
    await writeFile(path.join(this.mediaDir, fileName), artifact.bytes);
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
      bytes = await readFile(path.join(this.mediaDir, fileName));
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError("\u5A92\u4F53\u6587\u4EF6\u4E0D\u5B58\u5728\u3002", "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u5A92\u4F53\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage3(error)}`, "IO_ERROR");
    }
    return { record: clone(record2), bytes, contentType: record2.mime || mediaMime(record2.capability, record2.format) };
  }
  async readExport(exportId) {
    await this.init();
    const record2 = clone(this.data.exports.find((item) => item.id === exportId));
    if (!record2) throw new StudioError("\u627E\u4E0D\u5230\u8FD9\u4E2A\u5BFC\u51FA\u5305\u3002", "NOT_FOUND");
    const safeName = safeFilePart(record2.fileName);
    const text = await readFile(path.join(this.exportsDir, safeName), "utf8");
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
      text = await readFile(path.join(this.exportsDir, safeName), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError("\u53D1\u5E03\u6587\u4EF6\u4E0D\u5B58\u5728\u3002", "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u53D1\u5E03\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage3(error)}`, "IO_ERROR");
    }
    return { record: record2, file: clone(file), text };
  }
  async readExportStored(name2, missingMessage) {
    const safeName = safeFilePart(name2);
    try {
      return await readFile(path.join(this.exportsDir, safeName));
    } catch (error) {
      if (error.code === "ENOENT") throw new StudioError(missingMessage, "NOT_FOUND");
      throw new StudioError(`\u8BFB\u53D6\u53D1\u5E03\u5305\u6587\u4EF6\u5931\u8D25\uFF1A${errorMessage3(error)}`, "IO_ERROR");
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
function errorMessage3(error) {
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
    error: { code, message: status === 500 && !(error instanceof StudioError) ? "\u5DE5\u4F5C\u53F0\u5185\u90E8\u9519\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" : errorMessage3(error) }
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
function createStudioRoute(engine, path3 = STUDIO_API_PREFIX) {
  return {
    kind: "prefix",
    path: path3,
    auth: "required",
    handler: createStudioHandler(engine)
  };
}

// src/index.ts
var name = "creator-studio";
var inject = ["webServer"];
function defaultStudioRoot() {
  const profileDir = process.env.DSH_PROFILE_DIR;
  return profileDir ? path2.join(profileDir, "data", "creator-studio") : path2.join(os.homedir(), ".dsh", "creator-studio");
}
function configuredRoot(config) {
  return typeof config.studioRoot === "string" && config.studioRoot.trim() ? path2.resolve(config.studioRoot.trim()) : defaultStudioRoot();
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
  const credentials = typeof ctx.get === "function" ? ctx.get("credentials") : void 0;
  const engine = new StudioEngine({
    rootDir: configuredRoot(config),
    llm: createDshLlmBridge({ llm, modelController }),
    media: createMediaBridge({ credentials })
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

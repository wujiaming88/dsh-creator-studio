(() => {
  const runtime = window;
  runtime.__ModuleLoader__.load({
    id: "@wujiaming88/dsh-creator-studio",
    factory(require) {
      const module = { exports: {} };
      const exports = module.exports;
      (function (module, exports, require) {
      "use strict";
      var __create = Object.create;
      var __defProp = Object.defineProperty;
      var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
      var __getOwnPropNames = Object.getOwnPropertyNames;
      var __getProtoOf = Object.getPrototypeOf;
      var __hasOwnProp = Object.prototype.hasOwnProperty;
      var __export = (target, all) => {
        for (var name in all)
          __defProp(target, name, { get: all[name], enumerable: true });
      };
      var __copyProps = (to, from, except, desc) => {
        if (from && typeof from === "object" || typeof from === "function") {
          for (let key of __getOwnPropNames(from))
            if (!__hasOwnProp.call(to, key) && key !== except)
              __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
        }
        return to;
      };
      var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
        // If the importer is in node compatibility mode or this is not an ESM
        // file that has been converted to a CommonJS file using a Babel-
        // compatible transform (i.e. "__esModule" has not been set), then set
        // "default" to the CommonJS "module.exports" for node compatibility.
        isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
        mod
      ));
      var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

      // src/client/bootstrap.ts
      var bootstrap_exports = {};
      __export(bootstrap_exports, {
        createPlugin: () => createPlugin
      });
      module.exports = __toCommonJS(bootstrap_exports);

      // src/shared/constants.ts
      var STUDIO_API_PREFIX = "/creator-studio/api";
      var MEMOS_VIEWER_URL = "http://127.0.0.1:18801";
      var PRODUCT_NAME = "\u96D5\u9F99\u9601";
      var DSH_ENVIRONMENT_ID = "dsh";
      var MAX_CREATION_ATTACHMENTS = 8;
      var MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

      // src/client/api.ts
      var StudioApiError = class extends Error {
        code;
        status;
        constructor(message, code = "API_ERROR", status = 0) {
          super(message);
          this.name = "StudioApiError";
          this.code = code;
          this.status = status;
        }
      };
      var DEFAULT_TIMEOUTS = {
        snapshotMs: 1e4,
        actionMs: 12e4,
        compareMs: 6e5
      };
      async function parseJson(response) {
        try {
          return await response.json();
        } catch {
          return null;
        }
      }
      function timeoutLabel(ms) {
        if (ms >= 6e4) return `${Math.round(ms / 6e4)} \u5206\u949F`;
        return `${Math.max(1, Math.round(ms / 1e3))} \u79D2`;
      }
      function createApi(fetcher = (input, init) => fetch(input, init), base = STUDIO_API_PREFIX, timeouts = {}) {
        const resolvedTimeouts = { ...DEFAULT_TIMEOUTS, ...timeouts };
        async function request(path, init, timeoutMs, timeoutText) {
          const controller = typeof AbortController === "undefined" ? null : new AbortController();
          let timer;
          let cancelTimeout;
          const timeoutPromise = new Promise((_resolve, reject) => {
            cancelTimeout = () => reject(new StudioApiError(timeoutText, "TIMEOUT", 0));
          });
          timeoutPromise.catch(() => void 0);
          timer = setTimeout(() => {
            controller?.abort();
            cancelTimeout?.();
          }, timeoutMs);
          let response;
          let data;
          try {
            const requestInit = controller ? { ...init ?? {}, signal: controller.signal } : init;
            const responsePromise = Promise.resolve().then(() => fetcher(`${base}${path}`, requestInit));
            response = await Promise.race([responsePromise, timeoutPromise]);
            data = await Promise.race([parseJson(response), timeoutPromise]);
          } catch (error) {
            if (error instanceof StudioApiError) throw error;
            if (controller?.signal.aborted) {
              throw new StudioApiError(timeoutText, "TIMEOUT", 0);
            }
            throw new StudioApiError("\u65E0\u6CD5\u8FDE\u63A5\u672C\u5730\u5DE5\u4F5C\u53F0\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u5DF2\u542F\u7528\u540E\u91CD\u8BD5\u3002", "NETWORK_ERROR");
          } finally {
            clearTimeout(timer);
          }
          if (!response.ok) {
            const error = (data && typeof data === "object" ? data.error : void 0) ?? {};
            const message = typeof error.message === "string" ? error.message : "\u5DE5\u4F5C\u53F0\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
            const code = typeof error.code === "string" ? error.code : "API_ERROR";
            throw new StudioApiError(message, code, response.status);
          }
          return data;
        }
        return {
          async snapshot() {
            return await request(
              "/snapshot",
              void 0,
              resolvedTimeouts.snapshotMs,
              `\u8BFB\u53D6\u672C\u5730\u5DE5\u4F5C\u533A\u8D85\u65F6\uFF08${timeoutLabel(resolvedTimeouts.snapshotMs)}\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002`
            );
          },
          async action(type, payload = {}) {
            const timeoutMs = type === "skill.compare" ? resolvedTimeouts.compareMs : resolvedTimeouts.actionMs;
            return await request(
              "/action",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ type, payload })
              },
              timeoutMs,
              `\u64CD\u4F5C\u8D85\u8FC7 ${timeoutLabel(timeoutMs)}\u4ECD\u672A\u5B8C\u6210\uFF0C\u53EF\u80FD\u4ECD\u5728\u5904\u7406\u3002\u8BF7\u70B9\u51FB\u5237\u65B0\u5DE5\u4F5C\u533A\u786E\u8BA4\u6700\u65B0\u72B6\u6001\u540E\u518D\u8BD5\u3002`
            );
          }
        };
      }
      var defaultApi = createApi();

      // src/client/icons.ts
      var ICON_PATHS = {
        home: ["M3 11.5 12 4l9 7.5V21H3z", "M9 21v-6h6v6"],
        file: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6", "M9 16h6"],
        folder: ["M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"],
        flow: ["M4 5h6v5H4z", "M14 14h6v5h-6z", "M10 7.5h1a3 3 0 0 1 3 3V14", "M7 10v4"],
        role: ["M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M3 20a6 6 0 0 1 12 0", "M16 8a3 3 0 0 1 0 6", "M17.5 20a5 5 0 0 0-3.4-4.7"],
        skill: ["M12 3l2.4 6.2L21 12l-6.6 2.8L12 21l-2.4-6.2L3 12l6.6-2.8L12 3z", "M19 3v4", "M17 5h4"],
        capability: ["M7 7h10v10H7z", "M10 3v4", "M14 3v4", "M10 17v4", "M14 17v4", "M3 10h4", "M3 14h4", "M17 10h4", "M17 14h4"],
        plus: ["M12 5v14", "M5 12h14"],
        search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M16.2 16.2 21 21"],
        arrowLeft: ["M19 12H5", "M11 6l-6 6 6 6"],
        arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
        check: ["M5 12.5l4.5 4.5L19 7.5"],
        alert: ["M12 3 2.5 20h19L12 3z", "M12 9v5", "M12 17.2v.2"],
        clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3.2 2"],
        refresh: ["M20 12a8 8 0 1 1-2.3-5.6", "M20 4v5h-5"],
        edit: ["M4 20h4L19 9l-4-4L4 16v4z", "M13.5 6.5l4 4"],
        pen: ["M4 20h4L19 9l-4-4L4 16v4z", "M13.5 6.5l4 4"],
        download: ["M12 3v12", "M7 10l5 5 5-5", "M4 20h16"],
        eye: ["M2.5 12c2.2-4 5.3-6 9.5-6s7.3 2 9.5 6c-2.2 4-5.3 6-9.5 6s-7.3-2-9.5-6z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
        external: ["M14 4h6v6", "M20 4 10 14", "M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"],
        eraser: ["M4 15 14 5l5 5L9 20H4z", "M8 11l5 5", "M10 20h10"],
        close: ["M6 6l12 12", "M18 6 6 18"],
        play: ["M8 5l11 7-11 7z"],
        shield: ["M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6l8-3z", "M8.5 12l2.3 2.3 4.7-4.7"],
        image: ["M4 5h16v14H4z", "M4 16l5-5 4 4 3-3 4 4", "M8.2 9.2h.1"],
        video: ["M4 6h12v12H4z", "M16 10l4-2v8l-4-2"],
        audio: ["M4 10v4", "M8 7v10", "M12 4v16", "M16 8v8", "M20 11v2"],
        cube: ["M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z", "M4 7.5l8 4.5 8-4.5", "M12 12v9"],
        book: ["M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5z", "M6 19h12"],
        info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 11v6", "M12 7.5v.2"],
        sparkle: ["M12 2.5l2.5 6.5 6.5 2.6-6.5 2.8L12 21l-2.5-6.6L3 11.6 9.5 9 12 2.5z"],
        chevronRight: ["M9 5l7 7-7 7"],
        chevronDown: ["M6 9l6 6 6-6"],
        lock: ["M7 11V8a5 5 0 0 1 10 0v3", "M5 11h14v9H5z"],
        trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"],
        copy: ["M8 8h11v12H8z", "M5 16H4V4h11v1"],
        paperclip: ["M21 11.5l-8.8 8.8a5 5 0 0 1-7.1-7.1l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.2-8.2"],
        upload: ["M12 16V4", "M7 9l5-5 5 5", "M4 20h16"],
        archive: ["M3 7h18v4H3z", "M5 11v9h14v-9", "M9 15h6"],
        platform: ["M12 3l9 4.5-9 4.5-9-4.5z", "M3 12l9 4.5 9-4.5", "M3 16.5L12 21l9-4.5"],
        settings: ["M4 7h8", "M16 7h4", "M4 17h4", "M12 17h8", "M14 4v6", "M10 14v6"],
        panel: ["M4 4h16v16H4z", "M14 4v16", "M8 9h2", "M8 13h2", "M8 17h2"]
      };

      // src/client/markdown.ts
      var ESCAPABLE = /[\\`*_{}\[\]()#+\-.!|~>]/;
      var HEADING_RE = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
      var HR_RE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
      var QUOTE_RE = /^ {0,3}>\s?(.*)$/;
      var LIST_RE = /^ {0,3}([-+*]|\d{1,9}[.)])\s+(.*)$/;
      var FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})\s*([^\s]*)?.*$/;
      var DELIMITER_CELL_RE = /^:?-{3,}:?$/;
      function isEscaped(text, index) {
        let slashes = 0;
        for (let i2 = index - 1; i2 >= 0 && text[i2] === "\\"; i2--) slashes++;
        return slashes % 2 === 1;
      }
      function safeMarkdownUrl(raw) {
        const value = raw.trim().replace(/^<|>$/g, "");
        if (!value || /[\u0000-\u001f\u007f]/.test(value)) return null;
        if (!/^(https?:\/\/|mailto:)/i.test(value)) return null;
        return value;
      }
      function matchFence(line) {
        const match = FENCE_OPEN_RE.exec(line);
        if (!match) return null;
        return { char: match[1][0], length: match[1].length, lang: (match[2] ?? "").split(/[,\s]/)[0] };
      }
      function isFenceClose(line, char, length) {
        const trimmed = line.trim();
        return trimmed.length >= length && [...trimmed].every((ch) => ch === char);
      }
      function splitTableRow(line) {
        let source = line.trim();
        if (source.startsWith("|")) source = source.slice(1);
        if (source.endsWith("|") && !source.endsWith("\\|")) source = source.slice(0, -1);
        const cells = [];
        let current = "";
        let escaped = false;
        for (const ch of source) {
          if (ch === "|" && !escaped) {
            cells.push(current);
            current = "";
            continue;
          }
          if (escaped) {
            if (ch !== "|") current += "\\";
            current += ch;
            escaped = false;
            continue;
          }
          if (ch === "\\") {
            escaped = true;
            continue;
          }
          current += ch;
        }
        if (escaped) current += "\\";
        cells.push(current);
        return cells.map((cell) => cell.trim());
      }
      function tableAlign(line) {
        if (!line.includes("|") && !line.trim().startsWith("|")) return null;
        const cells = splitTableRow(line);
        if (!cells.length || !cells.every((cell) => DELIMITER_CELL_RE.test(cell))) return null;
        return cells.map((cell) => {
          const left = cell.startsWith(":");
          const right = cell.endsWith(":");
          if (left && right) return "center";
          if (right) return "right";
          return "left";
        });
      }
      function isTableStart(lines, index) {
        const header = lines[index] ?? "";
        const next = lines[index + 1] ?? "";
        return header.includes("|") && tableAlign(next) !== null;
      }
      function isListStart(line) {
        return LIST_RE.test(line);
      }
      function startsBlock(lines, index) {
        const line = lines[index] ?? "";
        return Boolean(matchFence(line)) || HEADING_RE.test(line) || HR_RE.test(line) || QUOTE_RE.test(line) || isListStart(line) || isTableStart(lines, index);
      }
      function findClosingMarker(text, marker, from, underscore) {
        let index = from;
        while ((index = text.indexOf(marker, index)) !== -1) {
          if (!isEscaped(text, index) && index > from && !/\s/.test(text[index - 1])) {
            if (!underscore || index + marker.length >= text.length || !/[A-Za-z0-9]/.test(text[index + marker.length])) {
              return index;
            }
          }
          index += marker.length;
        }
        return -1;
      }
      function parseLink(text, start) {
        if (text[start] !== "[") return null;
        let close = -1;
        for (let i2 = start + 1; i2 < text.length; i2++) {
          if (text[i2] === "]" && !isEscaped(text, i2)) {
            close = i2;
            break;
          }
        }
        if (close === -1 || text[close + 1] !== "(") return null;
        let end = -1;
        let depth = 0;
        for (let i2 = close + 2; i2 < text.length; i2++) {
          if (isEscaped(text, i2)) continue;
          if (text[i2] === "(") depth++;
          else if (text[i2] === ")") {
            if (depth === 0) {
              end = i2;
              break;
            }
            depth--;
          }
        }
        if (end === -1) return null;
        return { end, label: text.slice(start + 1, close), url: text.slice(close + 2, end) };
      }
      function parseMarkdownInline(text) {
        const nodes = [];
        let buffer = "";
        const flush = () => {
          if (buffer) {
            nodes.push({ type: "text", text: buffer });
            buffer = "";
          }
        };
        const pushWrapped = (type, marker, start) => {
          const end = findClosingMarker(text, marker, start + marker.length, marker.startsWith("_"));
          if (end === -1) return false;
          flush();
          nodes.push({ type, children: parseMarkdownInline(text.slice(start + marker.length, end)) });
          index = end + marker.length;
          return true;
        };
        let index = 0;
        while (index < text.length) {
          const ch = text[index];
          if (ch === "\\" && index + 1 < text.length && ESCAPABLE.test(text[index + 1])) {
            buffer += text[index + 1];
            index += 2;
            continue;
          }
          if (ch === "`") {
            const run = /^`+/.exec(text.slice(index))[0];
            const end = text.indexOf(run, index + run.length);
            if (end !== -1) {
              flush();
              nodes.push({ type: "code", text: text.slice(index + run.length, end).replace(/\n/g, " ") });
              index = end + run.length;
            } else {
              buffer += run;
              index += run.length;
            }
            continue;
          }
          const image = ch === "!" && text[index + 1] === "[";
          if (ch === "[" || image) {
            const link = parseLink(text, image ? index + 1 : index);
            if (link) {
              flush();
              const label = link.label || (image ? "\u56FE\u7247" : link.url);
              nodes.push({ type: "link", href: safeMarkdownUrl(link.url), children: parseMarkdownInline(label) });
              index = link.end + 1;
              continue;
            }
          }
          if (ch === "*" || ch === "_") {
            const double = ch.repeat(2);
            const triple = ch.repeat(3);
            const intraword = ch === "_" && index > 0 && /[A-Za-z0-9]/.test(text[index - 1]);
            const validOpen = !intraword && index + 1 < text.length && !/\s/.test(text[index + 1]);
            if (validOpen && text.startsWith(triple, index)) {
              const end = findClosingMarker(text, triple, index + 3, ch === "_");
              if (end !== -1 && end > index + 3) {
                flush();
                nodes.push({
                  type: "strong",
                  children: [{ type: "em", children: parseMarkdownInline(text.slice(index + 3, end)) }]
                });
                index = end + 3;
                continue;
              }
            }
            if (validOpen && text.startsWith(double, index)) {
              if (pushWrapped("strong", double, index)) continue;
              buffer += double;
              index += double.length;
              continue;
            }
            if (validOpen && pushWrapped("em", ch, index)) continue;
          }
          if (ch === "~" && text.startsWith("~~", index)) {
            if (pushWrapped("del", "~~", index)) continue;
          }
          buffer += ch;
          index++;
        }
        flush();
        return nodes;
      }
      function parseMarkdown(source) {
        const lines = String(source ?? "").replace(/\r\n?/g, "\n").split("\n");
        const blocks = [];
        let i2 = 0;
        while (i2 < lines.length) {
          const line = lines[i2];
          if (!line.trim()) {
            i2++;
            continue;
          }
          const fence = matchFence(line);
          if (fence) {
            const body = [];
            i2++;
            while (i2 < lines.length && !isFenceClose(lines[i2], fence.char, fence.length)) {
              body.push(lines[i2]);
              i2++;
            }
            if (i2 < lines.length) i2++;
            blocks.push({ type: "code", lang: fence.lang, code: body.join("\n") });
            continue;
          }
          const heading = HEADING_RE.exec(line);
          if (heading) {
            blocks.push({ type: "heading", level: heading[1].length, inlines: parseMarkdownInline(heading[2]) });
            i2++;
            continue;
          }
          if (HR_RE.test(line)) {
            blocks.push({ type: "rule" });
            i2++;
            continue;
          }
          if (isTableStart(lines, i2)) {
            const head = splitTableRow(lines[i2]).map((cell) => parseMarkdownInline(cell));
            const align = tableAlign(lines[i2 + 1]);
            const width = head.length;
            const rows = [];
            i2 += 2;
            while (i2 < lines.length && lines[i2].trim() && lines[i2].includes("|")) {
              const cells = splitTableRow(lines[i2]);
              const normalized = Array.from({ length: width }, (_, index) => parseMarkdownInline(cells[index] ?? ""));
              rows.push(normalized);
              i2++;
            }
            blocks.push({ type: "table", align: align.slice(0, width), head, rows });
            continue;
          }
          if (QUOTE_RE.test(line)) {
            const inner = [];
            while (i2 < lines.length) {
              const quote = QUOTE_RE.exec(lines[i2]);
              if (!quote) break;
              inner.push(quote[1]);
              i2++;
            }
            blocks.push({ type: "blockquote", children: parseMarkdown(inner.join("\n")) });
            continue;
          }
          if (isListStart(line)) {
            const first = LIST_RE.exec(line);
            const ordered = /^\d/.test(first[1]);
            const start = ordered ? Number.parseInt(first[1], 10) : 1;
            const items = [];
            while (i2 < lines.length) {
              const match = LIST_RE.exec(lines[i2]);
              if (!match) break;
              const sameKind = /^\d/.test(match[1]) === ordered;
              if (!sameKind) break;
              let body = match[2];
              i2++;
              while (i2 < lines.length && /^\s{2,}\S/.test(lines[i2]) && !LIST_RE.test(lines[i2])) {
                body += `
      ${lines[i2].trim()}`;
                i2++;
              }
              let checked = null;
              const task = /^\[([ xX])\]\s+(.*)$/s.exec(body);
              if (task) {
                checked = task[1].toLowerCase() === "x";
                body = task[2];
              }
              items.push({ inlines: parseMarkdownInline(body), checked });
            }
            blocks.push({ type: "list", ordered, start, items });
            continue;
          }
          const paragraph = [line.trim()];
          i2++;
          while (i2 < lines.length && lines[i2].trim() && !startsBlock(lines, i2)) {
            paragraph.push(lines[i2].trim());
            i2++;
          }
          blocks.push({ type: "paragraph", inlines: parseMarkdownInline(paragraph.join("\n")) });
        }
        return blocks;
      }

      // node_modules/.pnpm/radix-ui@1.9.1_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4_react-d_5feadee60fcdad73f14c2ca0ad61af24/node_modules/radix-ui/dist/alert-dialog.mjs
      var alert_dialog_exports = {};
      __export(alert_dialog_exports, {
        Action: () => AlertDialogAction,
        AlertDialog: () => AlertDialog,
        AlertDialogAction: () => AlertDialogAction,
        AlertDialogCancel: () => AlertDialogCancel,
        AlertDialogContent: () => AlertDialogContent,
        AlertDialogDescription: () => AlertDialogDescription,
        AlertDialogOverlay: () => AlertDialogOverlay,
        AlertDialogPortal: () => AlertDialogPortal,
        AlertDialogTitle: () => AlertDialogTitle,
        AlertDialogTrigger: () => AlertDialogTrigger,
        Cancel: () => AlertDialogCancel,
        Content: () => AlertDialogContent,
        Description: () => AlertDialogDescription,
        Overlay: () => AlertDialogOverlay,
        Portal: () => AlertDialogPortal,
        Root: () => AlertDialog,
        Title: () => AlertDialogTitle,
        Trigger: () => AlertDialogTrigger,
        createAlertDialogScope: () => createAlertDialogScope
      });

      // node_modules/.pnpm/@radix-ui+react-alert-dialog@1.2.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+_06c3fc2246b68cbfb0f3ed54cb01c850/node_modules/@radix-ui/react-alert-dialog/dist/index.mjs
      var React26 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+react-context@1.3.2_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-context/dist/index.mjs
      var React = __toESM(require("react"), 1);
      var import_jsx_runtime = require("react/jsx-runtime");
      var __defProp2 = Object.defineProperty;
      var __name = (target, value) => __defProp2(target, "name", { value, configurable: true });
      // @__NO_SIDE_EFFECTS__
      function createContext2(rootComponentName, defaultContext) {
        const Context = React.createContext(defaultContext);
        Context.displayName = rootComponentName + "Context";
        const Provider = /* @__PURE__ */ __name((props) => {
          const { children, ...context } = props;
          const value = React.useMemo(() => context, Object.values(context));
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Context.Provider, { value, children });
        }, "Provider");
        Provider.displayName = rootComponentName + "Provider";
        function useContext22(consumerName, options2 = {}) {
          const { optional = false } = options2;
          const context = React.useContext(Context);
          if (context) return context;
          if (defaultContext !== void 0) return defaultContext;
          if (optional) return void 0;
          throw new Error(`\`${consumerName}\` must be used within \`${rootComponentName}\``);
        }
        __name(useContext22, "useContext");
        return [Provider, useContext22];
      }
      __name(createContext2, "createContext");
      // @__NO_SIDE_EFFECTS__
      function createContextScope(scopeName, createContextScopeDeps = []) {
        let defaultContexts = [];
        function createContext32(rootComponentName, defaultContext) {
          const BaseContext = React.createContext(defaultContext);
          BaseContext.displayName = rootComponentName + "Context";
          const index = defaultContexts.length;
          defaultContexts = [...defaultContexts, defaultContext];
          const Provider = /* @__PURE__ */ __name((props) => {
            const { scope, children, ...context } = props;
            const Context = scope?.[scopeName]?.[index] || BaseContext;
            const value = React.useMemo(() => context, Object.values(context));
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Context.Provider, { value, children });
          }, "Provider");
          Provider.displayName = rootComponentName + "Provider";
          function useContext22(consumerName, scope, options2 = {}) {
            const { optional = false } = options2;
            const Context = scope?.[scopeName]?.[index] || BaseContext;
            const context = React.useContext(Context);
            if (context) return context;
            if (defaultContext !== void 0) return defaultContext;
            if (optional) return void 0;
            throw new Error(`\`${consumerName}\` must be used within \`${rootComponentName}\``);
          }
          __name(useContext22, "useContext");
          return [Provider, useContext22];
        }
        __name(createContext32, "createContext");
        const createScope = /* @__PURE__ */ __name(() => {
          const scopeContexts = defaultContexts.map((defaultContext) => {
            return React.createContext(defaultContext);
          });
          return /* @__PURE__ */ __name(function useScope(scope) {
            const contexts = scope?.[scopeName] || scopeContexts;
            return React.useMemo(
              () => ({ [`__scope${scopeName}`]: { ...scope, [scopeName]: contexts } }),
              [scope, contexts]
            );
          }, "useScope");
        }, "createScope");
        createScope.scopeName = scopeName;
        return [createContext32, composeContextScopes(createScope, ...createContextScopeDeps)];
      }
      __name(createContextScope, "createContextScope");
      function composeContextScopes(...scopes) {
        const baseScope = scopes[0];
        if (scopes.length === 1) return baseScope;
        const createScope = /* @__PURE__ */ __name(() => {
          const scopeHooks = scopes.map((createScope2) => ({
            useScope: createScope2(),
            scopeName: createScope2.scopeName
          }));
          return /* @__PURE__ */ __name(function useComposedScopes(overrideScopes) {
            const nextScopes = scopeHooks.reduce((nextScopes2, { useScope, scopeName }) => {
              const scopeProps = useScope(overrideScopes);
              const currentScope = scopeProps[`__scope${scopeName}`];
              return { ...nextScopes2, ...currentScope };
            }, {});
            return React.useMemo(() => ({ [`__scope${baseScope.scopeName}`]: nextScopes }), [nextScopes]);
          }, "useComposedScopes");
        }, "createScope");
        createScope.scopeName = baseScope.scopeName;
        return createScope;
      }
      __name(composeContextScopes, "composeContextScopes");

      // node_modules/.pnpm/@radix-ui+react-compose-refs@1.1.7_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-compose-refs/dist/index.mjs
      var React2 = __toESM(require("react"), 1);
      var __defProp3 = Object.defineProperty;
      var __name2 = (target, value) => __defProp3(target, "name", { value, configurable: true });
      function setRef(ref, value) {
        if (typeof ref === "function") {
          return ref(value);
        } else if (ref !== null && ref !== void 0) {
          ref.current = value;
        }
      }
      __name2(setRef, "setRef");
      function composeRefs(...refs) {
        return (node) => {
          let hasCleanup = false;
          const cleanups = refs.map((ref) => {
            const cleanup = setRef(ref, node);
            if (!hasCleanup && typeof cleanup == "function") {
              hasCleanup = true;
            }
            return cleanup;
          });
          if (hasCleanup) {
            return () => {
              for (let i2 = 0; i2 < cleanups.length; i2++) {
                const cleanup = cleanups[i2];
                if (typeof cleanup == "function") {
                  cleanup();
                } else {
                  setRef(refs[i2], null);
                }
              }
            };
          }
        };
      }
      __name2(composeRefs, "composeRefs");
      function useComposedRefs(...refs) {
        return React2.useCallback(composeRefs(...refs), refs);
      }
      __name2(useComposedRefs, "useComposedRefs");

      // node_modules/.pnpm/@radix-ui+react-dialog@1.3.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@_ae1cda19edeedb429e6d1591bf0339e3/node_modules/@radix-ui/react-dialog/dist/index.mjs
      var React25 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/can-use-dom.mjs
      var canUseDOM = !!(typeof window !== "undefined" && window.document && window.document.createElement);

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/dom.mjs
      var __defProp4 = Object.defineProperty;
      var __name3 = (target, value) => __defProp4(target, "name", { value, configurable: true });
      function composeEventHandlers(originalEventHandler, ourEventHandler, { checkForDefaultPrevented = true } = {}) {
        return /* @__PURE__ */ __name3(function handleEvent(event) {
          originalEventHandler?.(event);
          if (checkForDefaultPrevented === false || !event || !event.defaultPrevented) {
            return ourEventHandler?.(event);
          }
        }, "handleEvent");
      }
      __name3(composeEventHandlers, "composeEventHandlers");
      function getOwnerWindow(element) {
        if (!canUseDOM) {
          throw new Error("Cannot access window outside of the DOM");
        }
        return element?.ownerDocument?.defaultView ?? window;
      }
      __name3(getOwnerWindow, "getOwnerWindow");
      function getOwnerDocument(element) {
        if (!canUseDOM) {
          throw new Error("Cannot access document outside of the DOM");
        }
        return element?.ownerDocument ?? document;
      }
      __name3(getOwnerDocument, "getOwnerDocument");
      function getActiveElement(node, activeDescendant = false) {
        const { activeElement } = getOwnerDocument(node);
        if (!activeElement?.nodeName) {
          return null;
        }
        if (isFrame(activeElement) && activeElement.contentDocument) {
          return getActiveElement(activeElement.contentDocument.body, activeDescendant);
        }
        if (activeDescendant) {
          const id = activeElement.getAttribute("aria-activedescendant");
          if (id) {
            const element = getOwnerDocument(activeElement).getElementById(id);
            if (element) {
              return element;
            }
          }
        }
        return activeElement;
      }
      __name3(getActiveElement, "getActiveElement");
      function isFrame(element) {
        return element.tagName === "IFRAME";
      }
      __name3(isFrame, "isFrame");

      // node_modules/.pnpm/@radix-ui+react-id@1.1.7_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-id/dist/index.mjs
      var React4 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+react-use-layout-effect@1.1.6_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-use-layout-effect/dist/index.mjs
      var React3 = __toESM(require("react"), 1);
      var useLayoutEffect2 = globalThis?.document ? React3.useLayoutEffect : () => {
      };

      // node_modules/.pnpm/@radix-ui+react-id@1.1.7_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-id/dist/index.mjs
      var __defProp5 = Object.defineProperty;
      var __name4 = (target, value) => __defProp5(target, "name", { value, configurable: true });
      var useReactId = React4[" useId ".trim().toString()];
      var count = 0;
      function useIdModern(deterministicId) {
        const id = useReactId();
        return deterministicId || `radix-${id}`;
      }
      __name4(useIdModern, "useIdModern");
      function useIdLegacy(deterministicId) {
        const [id, setId] = React4.useState(void 0);
        useLayoutEffect2(() => {
          if (!deterministicId) setId((reactId) => reactId ?? String(count++));
        }, [deterministicId]);
        return deterministicId || (id ? `radix-${id}` : "");
      }
      __name4(useIdLegacy, "useIdLegacy");
      var useId = typeof useReactId === "function" ? useIdModern : useIdLegacy;

      // node_modules/.pnpm/@radix-ui+react-use-controllable-state@1.3.4_@types+react-dom@19.3.0_@types+react@19.3._48309d41a26e46a7f1fe7347ac791803/node_modules/@radix-ui/react-use-controllable-state/dist/index.mjs
      var React6 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/conditional/is-development.false.mjs
      var IS_DEVELOPMENT = false;

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/warning.mjs
      var __defProp6 = Object.defineProperty;
      var __name5 = (target, value) => __defProp6(target, "name", { value, configurable: true });
      function warning(condition, message) {
        if (IS_DEVELOPMENT) {
          if (condition) {
            return;
          }
          try {
            console.warn(message);
            throw new Error(message);
          } catch {
          }
        }
      }
      __name5(warning, "warning");

      // node_modules/.pnpm/@radix-ui+react-use-controllable-state@1.3.4_@types+react-dom@19.3.0_@types+react@19.3._48309d41a26e46a7f1fe7347ac791803/node_modules/@radix-ui/react-use-controllable-state/dist/index.mjs
      var React22 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+react-use-effect-event@0.0.7_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-use-effect-event/dist/index.mjs
      var React5 = __toESM(require("react"), 1);
      var __defProp7 = Object.defineProperty;
      var __name6 = (target, value) => __defProp7(target, "name", { value, configurable: true });
      var useReactEffectEvent = React5[" useEffectEvent ".trim().toString()];
      var useReactInsertionEffect = React5[" useInsertionEffect ".trim().toString()];
      function useEffectEvent(callback) {
        if (typeof useReactEffectEvent === "function") {
          return useReactEffectEvent(callback);
        }
        const ref = React5.useRef(() => {
          throw new Error("Cannot call an event handler while rendering.");
        });
        if (typeof useReactInsertionEffect === "function") {
          useReactInsertionEffect(() => {
            ref.current = callback;
          });
        } else {
          useLayoutEffect2(() => {
            ref.current = callback;
          });
        }
        return React5.useMemo(() => ((...args) => ref.current?.(...args)), []);
      }
      __name6(useEffectEvent, "useEffectEvent");

      // node_modules/.pnpm/@radix-ui+react-use-controllable-state@1.3.4_@types+react-dom@19.3.0_@types+react@19.3._48309d41a26e46a7f1fe7347ac791803/node_modules/@radix-ui/react-use-controllable-state/dist/index.mjs
      var __defProp8 = Object.defineProperty;
      var __name7 = (target, value) => __defProp8(target, "name", { value, configurable: true });
      var useInsertionEffect = React6[" useInsertionEffect ".trim().toString()] || useLayoutEffect2;
      function useControllableState({
        prop,
        defaultProp,
        onChange = /* @__PURE__ */ __name7(() => {
        }, "onChange"),
        caller
      }) {
        const [uncontrolledProp, setUncontrolledProp, onChangeRef] = useUncontrolledState({
          defaultProp,
          onChange
        });
        const isControlled = prop !== void 0;
        const value = isControlled ? prop : uncontrolledProp;
        if (IS_DEVELOPMENT) {
          const isControlledRef = React6.useRef(prop !== void 0);
          React6.useEffect(() => {
            const wasControlled = isControlledRef.current;
            const from = wasControlled ? "controlled" : "uncontrolled";
            const to = isControlled ? "controlled" : "uncontrolled";
            warning(
              wasControlled === isControlled,
              `${caller} is changing from ${from} to ${to}. Components should not switch from controlled to uncontrolled (or vice versa). Decide between using a controlled or uncontrolled value for the lifetime of the component.`
            );
            isControlledRef.current = isControlled;
          }, [isControlled, caller]);
        }
        const setValue = React6.useCallback(
          (nextValue) => {
            if (isControlled) {
              const value2 = isFunction(nextValue) ? nextValue(prop) : nextValue;
              if (value2 !== prop) {
                onChangeRef.current?.(value2);
              }
            } else {
              setUncontrolledProp(nextValue);
            }
          },
          [isControlled, prop, setUncontrolledProp, onChangeRef]
        );
        return [value, setValue];
      }
      __name7(useControllableState, "useControllableState");
      function useUncontrolledState({
        defaultProp,
        onChange
      }) {
        const [value, setValue] = React6.useState(defaultProp);
        const prevValueRef = React6.useRef(value);
        const onChangeRef = React6.useRef(onChange);
        useInsertionEffect(() => {
          onChangeRef.current = onChange;
        }, [onChange]);
        React6.useEffect(() => {
          if (prevValueRef.current !== value) {
            onChangeRef.current?.(value);
            prevValueRef.current = value;
          }
        }, [value, prevValueRef]);
        return [value, setValue, onChangeRef];
      }
      __name7(useUncontrolledState, "useUncontrolledState");
      function isFunction(value) {
        return typeof value === "function";
      }
      __name7(isFunction, "isFunction");
      var SYNC_STATE = /* @__PURE__ */ Symbol("RADIX:SYNC_STATE");
      function useControllableStateReducer(reducer, userArgs, initialArg, init) {
        const { prop: controlledState, defaultProp, onChange: onChangeProp, caller } = userArgs;
        const isControlled = controlledState !== void 0;
        const onChange = useEffectEvent(onChangeProp);
        if (IS_DEVELOPMENT) {
          const isControlledRef = React22.useRef(controlledState !== void 0);
          React22.useEffect(() => {
            const wasControlled = isControlledRef.current;
            const from = wasControlled ? "controlled" : "uncontrolled";
            const to = isControlled ? "controlled" : "uncontrolled";
            warning(
              wasControlled === isControlled,
              `${caller} is changing from ${from} to ${to}. Components should not switch from controlled to uncontrolled (or vice versa). Decide between using a controlled or uncontrolled value for the lifetime of the component.`
            );
            isControlledRef.current = isControlled;
          }, [isControlled, caller]);
        }
        const args = [{ ...initialArg, state: defaultProp }];
        if (init) {
          args.push(init);
        }
        const [internalState, dispatch] = React22.useReducer(
          (state2, action) => {
            if (action.type === SYNC_STATE) {
              return { ...state2, state: action.state };
            }
            const next = reducer(state2, action);
            if (isControlled && !Object.is(next.state, state2.state)) {
              onChange(next.state);
            }
            return next;
          },
          ...args
        );
        const uncontrolledState = internalState.state;
        const prevValueRef = React22.useRef(uncontrolledState);
        React22.useEffect(() => {
          if (prevValueRef.current !== uncontrolledState) {
            prevValueRef.current = uncontrolledState;
            if (!isControlled) {
              onChange(uncontrolledState);
            }
          }
        }, [uncontrolledState, prevValueRef, isControlled]);
        const state = React22.useMemo(() => {
          const isControlled2 = controlledState !== void 0;
          if (isControlled2) {
            return { ...internalState, state: controlledState };
          }
          return internalState;
        }, [internalState, controlledState]);
        React22.useEffect(() => {
          if (isControlled && !Object.is(controlledState, internalState.state)) {
            dispatch({ type: SYNC_STATE, state: controlledState });
          }
        }, [controlledState, internalState.state, isControlled]);
        return [state, dispatch];
      }
      __name7(useControllableStateReducer, "useControllableStateReducer");

      // node_modules/.pnpm/@radix-ui+react-dismissable-layer@1.2.5_@types+react-dom@19.3.0_@types+react@19.3.4__@t_87fcce002a264940acc64be984b953bf/node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs
      var React11 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+react-primitive@2.2.4_@types+react-dom@19.3.0_@types+react@19.3.4__@types+rea_6f4ea67dd51c3701d29cc8117c6ad842/node_modules/@radix-ui/react-primitive/dist/index.mjs
      var React9 = __toESM(require("react"), 1);
      var ReactDOM = __toESM(require("react-dom"), 1);

      // node_modules/.pnpm/@radix-ui+react-slot@1.5.4_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19_30c664df52377db59c6d9f8db99dd067/node_modules/@radix-ui/react-slot/dist/index.mjs
      var React8 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/react.mjs
      var React7 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/type-checking.mjs
      var __defProp9 = Object.defineProperty;
      var __name8 = (target, value) => __defProp9(target, "name", { value, configurable: true });
      function isFunction2(value) {
        return !(!value || "[object Function]" !== {}.toString.call(value));
      }
      __name8(isFunction2, "isFunction");
      function isPromiseLike(value) {
        return typeof value === "object" && value !== null && "then" in value;
      }
      __name8(isPromiseLike, "isPromiseLike");

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/react.mjs
      var __defProp10 = Object.defineProperty;
      var __name9 = (target, value) => __defProp10(target, "name", { value, configurable: true });
      var use = React7[" use ".trim().toString()];
      var REACT_LAZY_TYPE = /* @__PURE__ */ Symbol.for("react.lazy");
      function isLazyComponent(element) {
        return element != null && typeof element === "object" && "$$typeof" in element && element.$$typeof === REACT_LAZY_TYPE && "_payload" in element && isPromiseLike(element._payload);
      }
      __name9(isLazyComponent, "isLazyComponent");
      function useUnwrappedLazy(value) {
        let unwrapped = value;
        while (isLazyComponent(unwrapped) && typeof use === "function") {
          unwrapped = use(unwrapped._payload);
        }
        return unwrapped;
      }
      __name9(useUnwrappedLazy, "useUnwrappedLazy");

      // node_modules/.pnpm/@radix-ui+react-slot@1.5.4_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19_30c664df52377db59c6d9f8db99dd067/node_modules/@radix-ui/react-slot/dist/index.mjs
      var __defProp11 = Object.defineProperty;
      var __name10 = (target, value) => __defProp11(target, "name", { value, configurable: true });
      var use2 = React8[" use ".trim().toString()];
      // @__NO_SIDE_EFFECTS__
      function createSlot(ownerName) {
        const Slot2 = React8.forwardRef((props, forwardedRef) => {
          let { children, ...slotProps } = props;
          let slottableElement = null;
          let hasSlottable = false;
          const newChildren = [];
          children = useUnwrappedLazy(children);
          React8.Children.forEach(children, (maybeSlottable) => {
            if (isSlottable(maybeSlottable)) {
              hasSlottable = true;
              const slottable = maybeSlottable;
              let child = "child" in slottable.props ? slottable.props.child : slottable.props.children;
              while (isLazyComponent(child) && typeof use2 === "function") {
                child = use2(child._payload);
              }
              slottableElement = getSlottableElementFromSlottable(slottable, child);
              newChildren.push(slottableElement?.props?.children);
            } else {
              newChildren.push(maybeSlottable);
            }
          });
          if (slottableElement) {
            slottableElement = React8.cloneElement(slottableElement, void 0, newChildren);
          } else if (
            // A `Slottable` was found but it didn't resolve to a single element (e.g.
            // it wrapped multiple elements, text, or a render-prop `child` that
            // wasn't an element). Don't fall back to treating the `Slottable` wrapper
            // itself as the slot target — throw a descriptive error below instead.
            !hasSlottable && React8.Children.count(children) === 1 && React8.isValidElement(children)
          ) {
            slottableElement = children;
          }
          const slottableElementRef = slottableElement ? getElementRef(slottableElement) : void 0;
          const composedRef = useComposedRefs(forwardedRef, slottableElementRef);
          if (!slottableElement) {
            if (children || children === 0) {
              throw new Error(
                hasSlottable ? createSlottableError(ownerName) : createSlotError(ownerName)
              );
            }
            return children;
          }
          const mergedProps = mergeProps(slotProps, slottableElement.props ?? {});
          if (slottableElement.type !== React8.Fragment) {
            mergedProps.ref = forwardedRef ? composedRef : slottableElementRef;
          }
          return React8.cloneElement(slottableElement, mergedProps);
        });
        Slot2.displayName = `${ownerName}.Slot`;
        return Slot2;
      }
      __name10(createSlot, "createSlot");
      var SLOTTABLE_IDENTIFIER = /* @__PURE__ */ Symbol.for("radix.slottable");
      // @__NO_SIDE_EFFECTS__
      function createSlottable(ownerName) {
        const Slottable2 = /* @__PURE__ */ __name10((props) => "child" in props ? props.children(props.child) : props.children, "Slottable");
        Slottable2.displayName = `${ownerName}.Slottable`;
        Slottable2.__radixId = SLOTTABLE_IDENTIFIER;
        return Slottable2;
      }
      __name10(createSlottable, "createSlottable");
      var getSlottableElementFromSlottable = /* @__PURE__ */ __name10((slottable, child) => {
        if ("child" in slottable.props) {
          if (!React8.isValidElement(child)) return null;
          return React8.cloneElement(child, void 0, slottable.props.children(child.props.children));
        }
        return React8.isValidElement(child) ? child : null;
      }, "getSlottableElementFromSlottable");
      function mergeProps(slotProps, childProps) {
        const overrideProps = { ...childProps };
        for (const propName in childProps) {
          const slotPropValue = slotProps[propName];
          const childPropValue = childProps[propName];
          const isHandler = /^on[A-Z]/.test(propName);
          if (isHandler) {
            if (slotPropValue && childPropValue) {
              overrideProps[propName] = (...args) => {
                const result = childPropValue(...args);
                slotPropValue(...args);
                return result;
              };
            } else if (slotPropValue) {
              overrideProps[propName] = slotPropValue;
            }
          } else if (propName === "style") {
            overrideProps[propName] = { ...slotPropValue, ...childPropValue };
          } else if (propName === "className") {
            overrideProps[propName] = [slotPropValue, childPropValue].filter(Boolean).join(" ");
          } else if (propName === "aria-describedby") {
            overrideProps[propName] = concatAriaDescribedby(childPropValue, slotPropValue);
          }
        }
        return { ...slotProps, ...overrideProps };
      }
      __name10(mergeProps, "mergeProps");
      function getElementRef(element) {
        let getter = Object.getOwnPropertyDescriptor(element.props, "ref")?.get;
        let mayWarn = getter && "isReactWarning" in getter && getter.isReactWarning;
        if (mayWarn) {
          return element.ref;
        }
        getter = Object.getOwnPropertyDescriptor(element, "ref")?.get;
        mayWarn = getter && "isReactWarning" in getter && getter.isReactWarning;
        if (mayWarn) {
          return element.props.ref;
        }
        return element.props.ref || element.ref;
      }
      __name10(getElementRef, "getElementRef");
      function isSlottable(child) {
        return React8.isValidElement(child) && typeof child.type === "function" && "__radixId" in child.type && child.type.__radixId === SLOTTABLE_IDENTIFIER;
      }
      __name10(isSlottable, "isSlottable");
      function concatAriaDescribedby(...values) {
        const ids = /* @__PURE__ */ new Set();
        for (const value of values) {
          if (typeof value !== "string") continue;
          for (const id of String(value).trim().split(/\s+/)) {
            if (id) ids.add(id);
          }
        }
        return ids.size > 0 ? Array.from(ids).join(" ") : void 0;
      }
      __name10(concatAriaDescribedby, "concatAriaDescribedby");
      var createSlotError = /* @__PURE__ */ __name10((ownerName) => {
        return `${ownerName} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`;
      }, "createSlotError");
      var createSlottableError = /* @__PURE__ */ __name10((ownerName) => {
        return `${ownerName} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`;
      }, "createSlottableError");

      // node_modules/.pnpm/@radix-ui+react-primitive@2.2.4_@types+react-dom@19.3.0_@types+react@19.3.4__@types+rea_6f4ea67dd51c3701d29cc8117c6ad842/node_modules/@radix-ui/react-primitive/dist/index.mjs
      var import_jsx_runtime2 = require("react/jsx-runtime");
      var __defProp12 = Object.defineProperty;
      var __name11 = (target, value) => __defProp12(target, "name", { value, configurable: true });
      var NODES = [
        "a",
        "button",
        "div",
        "form",
        "h2",
        "h3",
        "img",
        "input",
        "label",
        "li",
        "nav",
        "ol",
        "p",
        "select",
        "span",
        "svg",
        "ul"
      ];
      var Primitive = NODES.reduce((primitive, node) => {
        const Slot2 = createSlot(`Primitive.${node}`);
        const Node2 = React9.forwardRef((props, forwardedRef) => {
          const { asChild, ...primitiveProps } = props;
          const Comp = asChild ? Slot2 : node;
          if (typeof window !== "undefined") {
            window[/* @__PURE__ */ Symbol.for("radix-ui")] = true;
          }
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Comp, { ...primitiveProps, ref: forwardedRef });
        });
        Node2.displayName = `Primitive.${node}`;
        return { ...primitive, [node]: Node2 };
      }, {});
      function dispatchDiscreteCustomEvent(target, event) {
        if (target) ReactDOM.flushSync(() => target.dispatchEvent(event));
      }
      __name11(dispatchDiscreteCustomEvent, "dispatchDiscreteCustomEvent");

      // node_modules/.pnpm/@radix-ui+react-use-callback-ref@1.1.7_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-use-callback-ref/dist/index.mjs
      var React10 = __toESM(require("react"), 1);
      var __defProp13 = Object.defineProperty;
      var __name12 = (target, value) => __defProp13(target, "name", { value, configurable: true });
      var useReactInsertionEffect2 = React10[" useInsertionEffect ".trim().toString()];
      function useCallbackRef(callback) {
        const callbackRef = React10.useRef(callback);
        if (typeof useReactInsertionEffect2 === "function") {
          useReactInsertionEffect2(() => {
            callbackRef.current = callback;
          });
        } else {
          useLayoutEffect2(() => {
            callbackRef.current = callback;
          });
        }
        return React10.useMemo(() => ((...args) => callbackRef.current?.(...args)), []);
      }
      __name12(useCallbackRef, "useCallbackRef");

      // node_modules/.pnpm/@radix-ui+react-dismissable-layer@1.2.5_@types+react-dom@19.3.0_@types+react@19.3.4__@t_87fcce002a264940acc64be984b953bf/node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs
      var import_jsx_runtime3 = require("react/jsx-runtime");
      var __defProp14 = Object.defineProperty;
      var __name13 = (target, value) => __defProp14(target, "name", { value, configurable: true });
      var CONTEXT_UPDATE = "dismissableLayer.update";
      var POINTER_DOWN_OUTSIDE = "dismissableLayer.pointerDownOutside";
      var FOCUS_OUTSIDE = "dismissableLayer.focusOutside";
      var originalBodyPointerEvents;
      var DismissableLayerContext = React11.createContext({
        layers: /* @__PURE__ */ new Set(),
        layersWithOutsidePointerEventsDisabled: /* @__PURE__ */ new Set(),
        branches: /* @__PURE__ */ new Set(),
        // Outside elements that belong to a layer's own dismiss affordance (eg, a
        // dialog overlay). Pressing them should dismiss the layer regardless of
        // whether or not they stop propagation.
        //
        // See https://github.com/radix-ui/primitives/issues/3346
        dismissableSurfaces: /* @__PURE__ */ new Set(),
        // The nearest ancestor layer of each layer in the React tree, used to keep
        // nested layers above their ancestors when they register first (eg. when
        // both mount in the same commit, since effects run from the inside out).
        //
        // See https://github.com/radix-ui/primitives/issues/4382
        parentLayerRefs: /* @__PURE__ */ new WeakMap()
      });
      var ParentLayerContext = React11.createContext(null);
      var DismissableLayer = /* @__PURE__ */ React11.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name13(function DismissableLayer2(props, forwardedRef) {
          const {
            disableOutsidePointerEvents = false,
            deferPointerDownOutside = false,
            onEscapeKeyDown,
            onPointerDownOutside,
            onFocusOutside,
            onInteractOutside,
            onDismiss,
            ...layerProps
          } = props;
          const context = React11.useContext(DismissableLayerContext);
          const parentLayerRef = React11.useContext(ParentLayerContext);
          const [node, setNode] = React11.useState(null);
          const nodeRef = React11.useRef(null);
          const ownerDocument = node?.ownerDocument ?? globalThis?.document;
          const [, force] = React11.useState({});
          const composedRefs = useComposedRefs(forwardedRef, setNode, nodeRef);
          const layers = Array.from(context.layers);
          const highestLayerWithOutsidePointerEventsDisabledIndex = Math.max(
            -1,
            ...Array.from(
              context.layersWithOutsidePointerEventsDisabled,
              (layer) => layers.indexOf(layer)
            )
          );
          const index = node ? layers.indexOf(node) : -1;
          const isBodyPointerEventsDisabled = context.layersWithOutsidePointerEventsDisabled.size > 0 || disableOutsidePointerEvents;
          const isPointerEventsEnabled = index >= highestLayerWithOutsidePointerEventsDisabledIndex;
          const isDeferredPointerDownOutsideRef = React11.useRef(false);
          const pointerDownOutside = usePointerDownOutside(
            (event) => {
              onPointerDownOutside?.(event);
              onInteractOutside?.(event);
              if (!event.defaultPrevented) onDismiss?.();
            },
            {
              ownerDocument,
              deferPointerDownOutside,
              isDeferredPointerDownOutsideRef,
              dismissableSurfaces: context.dismissableSurfaces,
              shouldHandlePointerDownOutside: React11.useCallback(
                (target) => {
                  if (!(target instanceof Node)) {
                    return false;
                  }
                  const isPointerDownOnBranch = [...context.branches].some(
                    (branch) => branch.contains(target)
                  );
                  return isPointerEventsEnabled && !isPointerDownOnBranch;
                },
                [context.branches, isPointerEventsEnabled]
              )
            }
          );
          const isMountingRef = React11.useRef(true);
          React11.useEffect(() => {
            isMountingRef.current = true;
            const timerId = window.setTimeout(() => {
              isMountingRef.current = false;
            }, 0);
            return () => window.clearTimeout(timerId);
          }, []);
          const focusOutside = useFocusOutside((event) => {
            if (deferPointerDownOutside && isDeferredPointerDownOutsideRef.current) {
              return;
            }
            const target = event.target;
            const isFocusInBranch = [...context.branches].some((branch) => branch.contains(target));
            if (isFocusInBranch) return;
            if (isMountingRef.current && isInsideAncestorLayer(context.parentLayerRefs, parentLayerRef, target)) {
              return;
            }
            onFocusOutside?.(event);
            onInteractOutside?.(event);
            if (!event.defaultPrevented) onDismiss?.();
          }, ownerDocument);
          const isHighestLayer = node ? index === layers.length - 1 : false;
          const handleKeyDown = useCallbackRef((event) => {
            if (event.key !== "Escape") {
              return;
            }
            if (event.isComposing || event.keyCode === 229) {
              return;
            }
            onEscapeKeyDown?.(event);
            if (!event.defaultPrevented && onDismiss) {
              event.preventDefault();
              onDismiss();
            }
          });
          React11.useEffect(() => {
            if (!isHighestLayer) {
              return;
            }
            ownerDocument.addEventListener("keydown", handleKeyDown, { capture: true });
            return () => ownerDocument.removeEventListener("keydown", handleKeyDown, { capture: true });
          }, [ownerDocument, isHighestLayer, handleKeyDown]);
          React11.useEffect(() => {
            if (!node) return;
            if (disableOutsidePointerEvents) {
              if (context.layersWithOutsidePointerEventsDisabled.size === 0) {
                originalBodyPointerEvents = ownerDocument.body.style.pointerEvents;
                ownerDocument.body.style.pointerEvents = "none";
              }
              context.layersWithOutsidePointerEventsDisabled.add(node);
            }
            addLayer(context, node, parentLayerRef);
            dispatchUpdate();
            return () => {
              if (disableOutsidePointerEvents) {
                context.layersWithOutsidePointerEventsDisabled.delete(node);
                if (context.layersWithOutsidePointerEventsDisabled.size === 0) {
                  ownerDocument.body.style.pointerEvents = originalBodyPointerEvents;
                }
              }
            };
          }, [node, ownerDocument, disableOutsidePointerEvents, context, parentLayerRef]);
          React11.useEffect(() => {
            return () => {
              if (!node) return;
              context.layers.delete(node);
              context.layersWithOutsidePointerEventsDisabled.delete(node);
              context.parentLayerRefs.delete(node);
              dispatchUpdate();
            };
          }, [node, context]);
          React11.useEffect(() => {
            const handleUpdate = /* @__PURE__ */ __name13(() => force({}), "handleUpdate");
            document.addEventListener(CONTEXT_UPDATE, handleUpdate);
            return () => document.removeEventListener(CONTEXT_UPDATE, handleUpdate);
          }, []);
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ParentLayerContext.Provider, { value: nodeRef, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Primitive.div,
            {
              ...layerProps,
              ref: composedRefs,
              style: {
                pointerEvents: isBodyPointerEventsDisabled ? isPointerEventsEnabled ? "auto" : "none" : void 0,
                ...props.style
              },
              onFocusCapture: composeEventHandlers(props.onFocusCapture, focusOutside.onFocusCapture),
              onBlurCapture: composeEventHandlers(props.onBlurCapture, focusOutside.onBlurCapture),
              onPointerDownCapture: composeEventHandlers(
                props.onPointerDownCapture,
                pointerDownOutside.onPointerDownCapture
              )
            }
          ) });
        }, "DismissableLayer")
      );
      function addLayer(context, layer, parentLayerRef) {
        if (parentLayerRef) {
          context.parentLayerRefs.set(layer, parentLayerRef);
        }
        if (context.layers.has(layer)) {
          return;
        }
        const layers = [...context.layers];
        const firstNestedLayerIndex = layers.findIndex(
          (otherLayer) => isNestedLayer(context.parentLayerRefs, otherLayer, layer)
        );
        if (firstNestedLayerIndex === -1) {
          context.layers.add(layer);
          return;
        }
        layers.splice(firstNestedLayerIndex, 0, layer);
        context.layers.clear();
        for (const orderedLayer of layers) {
          context.layers.add(orderedLayer);
        }
      }
      __name13(addLayer, "addLayer");
      function isInsideAncestorLayer(parentLayerRefs, parentLayerRef, target) {
        let ancestorLayer = parentLayerRef?.current;
        while (ancestorLayer) {
          if (ancestorLayer.contains(target)) {
            return true;
          }
          ancestorLayer = parentLayerRefs.get(ancestorLayer)?.current;
        }
        return false;
      }
      __name13(isInsideAncestorLayer, "isInsideAncestorLayer");
      function isNestedLayer(parentLayerRefs, layer, ancestorLayer) {
        let parentLayer = parentLayerRefs.get(layer)?.current;
        while (parentLayer) {
          if (parentLayer === ancestorLayer) {
            return true;
          }
          parentLayer = parentLayerRefs.get(parentLayer)?.current;
        }
        return false;
      }
      __name13(isNestedLayer, "isNestedLayer");
      var NOOP_CLICK_LISTENER_FOR_IOS_SAFARI_TAPS = /* @__PURE__ */ __name13(() => {
      }, "NOOP_CLICK_LISTENER_FOR_IOS_SAFARI_TAPS");
      function useDismissableLayerSurface() {
        const context = React11.useContext(DismissableLayerContext);
        const [node, setNode] = React11.useState(null);
        React11.useEffect(() => {
          if (!node) {
            return;
          }
          context.dismissableSurfaces.add(node);
          node.addEventListener("click", NOOP_CLICK_LISTENER_FOR_IOS_SAFARI_TAPS);
          return () => {
            context.dismissableSurfaces.delete(node);
            node.removeEventListener("click", NOOP_CLICK_LISTENER_FOR_IOS_SAFARI_TAPS);
          };
        }, [node, context.dismissableSurfaces]);
        return setNode;
      }
      __name13(useDismissableLayerSurface, "useDismissableLayerSurface");
      var IS_TRUE = /* @__PURE__ */ __name13(() => true, "IS_TRUE");
      function usePointerDownOutside(onPointerDownOutside, args) {
        const {
          ownerDocument = globalThis?.document,
          deferPointerDownOutside = false,
          isDeferredPointerDownOutsideRef,
          dismissableSurfaces,
          shouldHandlePointerDownOutside = IS_TRUE
        } = args;
        const handlePointerDownOutside = useCallbackRef(onPointerDownOutside);
        const isPointerInsideReactTreeRef = React11.useRef(false);
        const isPointerDownOutsideRef = React11.useRef(false);
        const interceptedOutsideInteractionEventsRef = React11.useRef(/* @__PURE__ */ new Map());
        const handleClickRef = React11.useRef((_event) => {
        });
        React11.useEffect(() => {
          let isListening = true;
          const timers = /* @__PURE__ */ new Set();
          function resetOutsideInteraction() {
            isPointerDownOutsideRef.current = false;
            isDeferredPointerDownOutsideRef.current = false;
            interceptedOutsideInteractionEventsRef.current.clear();
          }
          __name13(resetOutsideInteraction, "resetOutsideInteraction");
          function isOutsideInteractionIntercepted() {
            return Array.from(interceptedOutsideInteractionEventsRef.current.values()).some(Boolean);
          }
          __name13(isOutsideInteractionIntercepted, "isOutsideInteractionIntercepted");
          function handleInteractionCapture(event) {
            if (!isPointerDownOutsideRef.current) {
              return;
            }
            const target = event.target;
            const isDismissableSurface = target instanceof Node && [...dismissableSurfaces].some((surface) => surface.contains(target));
            if (!isDismissableSurface) {
              interceptedOutsideInteractionEventsRef.current.set(event.type, true);
            }
            if (event.type === "click") {
              const timerId2 = window.setTimeout(() => {
                timers.delete(timerId2);
                if (isPointerDownOutsideRef.current) {
                  handleClickRef.current(event);
                }
              }, 0);
              timers.add(timerId2);
            }
          }
          __name13(handleInteractionCapture, "handleInteractionCapture");
          function handleInteractionBubble(event) {
            if (isPointerDownOutsideRef.current) {
              interceptedOutsideInteractionEventsRef.current.set(event.type, false);
            }
          }
          __name13(handleInteractionBubble, "handleInteractionBubble");
          const handlePointerDown = /* @__PURE__ */ __name13((event) => {
            if (event.target && !isPointerInsideReactTreeRef.current) {
              let handleAndDispatchPointerDownOutsideEvent2 = function() {
                ownerDocument.removeEventListener("click", handleClickRef.current);
                const wasOutsideInteractionIntercepted = isOutsideInteractionIntercepted();
                resetOutsideInteraction();
                if (!wasOutsideInteractionIntercepted) {
                  handleAndDispatchCustomEvent(
                    POINTER_DOWN_OUTSIDE,
                    handlePointerDownOutside,
                    eventDetail,
                    { discrete: true }
                  );
                }
              };
              var handleAndDispatchPointerDownOutsideEvent = handleAndDispatchPointerDownOutsideEvent2;
              __name13(handleAndDispatchPointerDownOutsideEvent2, "handleAndDispatchPointerDownOutsideEvent");
              if (!shouldHandlePointerDownOutside(event.target)) {
                ownerDocument.removeEventListener("click", handleClickRef.current);
                resetOutsideInteraction();
                isPointerInsideReactTreeRef.current = false;
                return;
              }
              const eventDetail = { originalEvent: event };
              isPointerDownOutsideRef.current = true;
              isDeferredPointerDownOutsideRef.current = deferPointerDownOutside && event.button === 0;
              interceptedOutsideInteractionEventsRef.current.clear();
              if (!deferPointerDownOutside || event.button !== 0) {
                handleAndDispatchPointerDownOutsideEvent2();
              } else {
                ownerDocument.removeEventListener("click", handleClickRef.current);
                handleClickRef.current = (event2) => {
                  if (event2.isTrusted) {
                    handleAndDispatchPointerDownOutsideEvent2();
                    return;
                  }
                  queueMicrotask(() => {
                    if (isListening && isPointerDownOutsideRef.current) {
                      handleAndDispatchPointerDownOutsideEvent2();
                    }
                  });
                };
                ownerDocument.addEventListener("click", handleClickRef.current, { once: true });
              }
            } else {
              ownerDocument.removeEventListener("click", handleClickRef.current);
              resetOutsideInteraction();
            }
            isPointerInsideReactTreeRef.current = false;
          }, "handlePointerDown");
          const outsideInteractionEvents = [
            "pointerup",
            "mousedown",
            "mouseup",
            "touchstart",
            "touchend",
            "click"
          ];
          for (const eventName of outsideInteractionEvents) {
            ownerDocument.addEventListener(eventName, handleInteractionCapture, true);
            ownerDocument.addEventListener(eventName, handleInteractionBubble);
          }
          const timerId = window.setTimeout(() => {
            timers.delete(timerId);
            ownerDocument.addEventListener("pointerdown", handlePointerDown);
          }, 0);
          timers.add(timerId);
          return () => {
            isListening = false;
            resetOutsideInteraction();
            for (const timerId2 of timers) {
              window.clearTimeout(timerId2);
            }
            ownerDocument.removeEventListener("pointerdown", handlePointerDown);
            ownerDocument.removeEventListener("click", handleClickRef.current);
            for (const eventName of outsideInteractionEvents) {
              ownerDocument.removeEventListener(eventName, handleInteractionCapture, true);
              ownerDocument.removeEventListener(eventName, handleInteractionBubble);
            }
          };
        }, [
          ownerDocument,
          handlePointerDownOutside,
          deferPointerDownOutside,
          isDeferredPointerDownOutsideRef,
          dismissableSurfaces,
          shouldHandlePointerDownOutside
        ]);
        return {
          // ensures we check React component tree (not just DOM tree)
          onPointerDownCapture: /* @__PURE__ */ __name13(() => isPointerInsideReactTreeRef.current = true, "onPointerDownCapture")
        };
      }
      __name13(usePointerDownOutside, "usePointerDownOutside");
      function useFocusOutside(onFocusOutside, ownerDocument = globalThis?.document) {
        const handleFocusOutside = useCallbackRef(onFocusOutside);
        const isFocusInsideReactTreeRef = React11.useRef(false);
        const lastFocusedBeforeWindowBlurRef = React11.useRef(null);
        React11.useEffect(() => {
          const ownerWindow = ownerDocument.defaultView;
          let clearLastFocusedTimer;
          const handleFocus = /* @__PURE__ */ __name13((event) => {
            if (event.target && !isFocusInsideReactTreeRef.current && event.target !== lastFocusedBeforeWindowBlurRef.current) {
              const eventDetail = { originalEvent: event };
              handleAndDispatchCustomEvent(FOCUS_OUTSIDE, handleFocusOutside, eventDetail, {
                discrete: false
              });
            }
          }, "handleFocus");
          ownerDocument.addEventListener("focusin", handleFocus);
          if (!ownerWindow) {
            return () => {
              ownerDocument.removeEventListener("focusin", handleFocus);
              lastFocusedBeforeWindowBlurRef.current = null;
            };
          }
          const handleWindowBlur = /* @__PURE__ */ __name13(() => {
            if (clearLastFocusedTimer !== void 0) {
              ownerWindow.clearTimeout(clearLastFocusedTimer);
              clearLastFocusedTimer = void 0;
            }
            lastFocusedBeforeWindowBlurRef.current = ownerDocument.activeElement;
          }, "handleWindowBlur");
          const handleWindowFocus = /* @__PURE__ */ __name13(() => {
            if (clearLastFocusedTimer !== void 0) {
              ownerWindow.clearTimeout(clearLastFocusedTimer);
            }
            clearLastFocusedTimer = ownerWindow.setTimeout(() => {
              lastFocusedBeforeWindowBlurRef.current = null;
              clearLastFocusedTimer = void 0;
            }, 0);
          }, "handleWindowFocus");
          ownerWindow.addEventListener("blur", handleWindowBlur);
          ownerWindow.addEventListener("focus", handleWindowFocus);
          return () => {
            ownerDocument.removeEventListener("focusin", handleFocus);
            ownerWindow.removeEventListener("blur", handleWindowBlur);
            ownerWindow.removeEventListener("focus", handleWindowFocus);
            if (clearLastFocusedTimer !== void 0) {
              ownerWindow.clearTimeout(clearLastFocusedTimer);
            }
            lastFocusedBeforeWindowBlurRef.current = null;
          };
        }, [ownerDocument, handleFocusOutside]);
        return {
          onFocusCapture: /* @__PURE__ */ __name13(() => isFocusInsideReactTreeRef.current = true, "onFocusCapture"),
          onBlurCapture: /* @__PURE__ */ __name13(() => isFocusInsideReactTreeRef.current = false, "onBlurCapture")
        };
      }
      __name13(useFocusOutside, "useFocusOutside");
      function dispatchUpdate() {
        const event = new CustomEvent(CONTEXT_UPDATE);
        document.dispatchEvent(event);
      }
      __name13(dispatchUpdate, "dispatchUpdate");
      function handleAndDispatchCustomEvent(name, handler, detail, { discrete }) {
        const target = detail.originalEvent.target;
        const event = new CustomEvent(name, { bubbles: false, cancelable: true, detail });
        if (handler) target.addEventListener(name, handler, { once: true });
        if (discrete) {
          dispatchDiscreteCustomEvent(target, event);
        } else {
          target.dispatchEvent(event);
        }
      }
      __name13(handleAndDispatchCustomEvent, "handleAndDispatchCustomEvent");

      // node_modules/.pnpm/@radix-ui+react-focus-scope@1.3.5_@types+react-dom@19.3.0_@types+react@19.3.4__@types+r_d7a4320f0de735255baa8f35926a9c9d/node_modules/@radix-ui/react-focus-scope/dist/index.mjs
      var React12 = __toESM(require("react"), 1);
      var import_jsx_runtime4 = require("react/jsx-runtime");
      var __defProp15 = Object.defineProperty;
      var __name14 = (target, value) => __defProp15(target, "name", { value, configurable: true });
      var AUTOFOCUS_ON_MOUNT = "focusScope.autoFocusOnMount";
      var AUTOFOCUS_ON_UNMOUNT = "focusScope.autoFocusOnUnmount";
      var EVENT_OPTIONS = { bubbles: false, cancelable: true };
      var ParentFocusScopeContext = React12.createContext(null);
      ParentFocusScopeContext.displayName = "ParentFocusScopeContext";
      var FocusScope = /* @__PURE__ */ React12.forwardRef(
        /* @__PURE__ */ __name14(function FocusScope2(props, forwardedRef) {
          const {
            loop = false,
            trapped = false,
            branches,
            onMountAutoFocus: onMountAutoFocusProp,
            onUnmountAutoFocus: onUnmountAutoFocusProp,
            ...scopeProps
          } = props;
          const [container, setContainer] = React12.useState(null);
          const onMountAutoFocus = useCallbackRef(onMountAutoFocusProp);
          const onUnmountAutoFocus = useCallbackRef(onUnmountAutoFocusProp);
          const lastFocusedElementRef = React12.useRef(null);
          const composedRefs = useComposedRefs(forwardedRef, setContainer);
          const branchesRef = React12.useRef(branches);
          React12.useEffect(() => {
            branchesRef.current = branches;
          });
          const isTargetInScope = React12.useCallback(
            (target) => {
              if (!target) {
                return false;
              }
              if (container?.contains(target)) {
                return true;
              }
              const branches2 = branchesRef.current;
              if (!branches2) {
                return false;
              }
              return branches2.some((branch) => branch.contains(target));
            },
            [container]
          );
          const focusScope = React12.useRef({
            paused: false,
            pause() {
              this.paused = true;
            },
            resume() {
              this.paused = false;
            }
          }).current;
          const parentMountState = React12.useContext(ParentFocusScopeContext);
          const mountState = React12.useRef({
            isMounted: false,
            pendingNestedMounts: /* @__PURE__ */ new Set()
          }).current;
          React12.useEffect(() => {
            if (!trapped) {
              return;
            }
            let isRestoringFocus = false;
            function restoreFocus() {
              if (isRestoringFocus) {
                return;
              }
              isRestoringFocus = true;
              try {
                focus(lastFocusedElementRef.current, { select: true });
              } finally {
                isRestoringFocus = false;
              }
            }
            __name14(restoreFocus, "restoreFocus");
            function handleFocusIn(event) {
              if (focusScope.paused || !container) {
                return;
              }
              const target = event.target;
              if (isTargetInScope(target)) {
                lastFocusedElementRef.current = target;
              } else {
                restoreFocus();
              }
            }
            __name14(handleFocusIn, "handleFocusIn");
            function handleFocusOut(event) {
              if (focusScope.paused || !container) {
                return;
              }
              const relatedTarget = event.relatedTarget;
              if (relatedTarget === null) {
                return;
              }
              if (!isTargetInScope(relatedTarget)) {
                restoreFocus();
              }
            }
            __name14(handleFocusOut, "handleFocusOut");
            function handleMutations(mutations) {
              const focusedElement = document.activeElement;
              if (focusedElement !== document.body) {
                return;
              }
              if (isTargetInScope(lastFocusedElementRef.current)) {
                return;
              }
              for (const mutation of mutations) {
                if (mutation.removedNodes.length > 0) {
                  focus(container);
                  return;
                }
              }
            }
            __name14(handleMutations, "handleMutations");
            document.addEventListener("focusin", handleFocusIn);
            document.addEventListener("focusout", handleFocusOut);
            const mutationObserver = new MutationObserver(handleMutations);
            if (container) {
              mutationObserver.observe(container, { childList: true, subtree: true });
            }
            return () => {
              document.removeEventListener("focusin", handleFocusIn);
              document.removeEventListener("focusout", handleFocusOut);
              mutationObserver.disconnect();
            };
          }, [trapped, container, focusScope.paused, isTargetInScope]);
          React12.useEffect(() => {
            let unmount;
            function mount(parentMount) {
              const focusedElementBeforeMount = parentMount ? parentMount.focusedElementBeforeMount : document.activeElement;
              if (container) {
                unmount = mountFocusScope(container, focusedElementBeforeMount, Boolean(parentMount));
              }
              mountState.isMounted = true;
              for (const mountNestedScope of mountState.pendingNestedMounts) {
                mountNestedScope({ focusedElementBeforeMount });
              }
              mountState.pendingNestedMounts.clear();
            }
            __name14(mount, "mount");
            function mountFocusScope(container2, focusedElementBeforeMount, isMountingWithParent) {
              focusScopesStack.add(focusScope);
              const focusedElement = document.activeElement;
              const hasFocusedCandidate = container2.contains(focusedElementBeforeMount);
              const previouslyFocusedElement = container2.contains(focusedElement) ? focusedElementBeforeMount : focusedElement;
              if (!hasFocusedCandidate) {
                const mountEvent = new CustomEvent(AUTOFOCUS_ON_MOUNT, EVENT_OPTIONS);
                container2.addEventListener(AUTOFOCUS_ON_MOUNT, onMountAutoFocus);
                container2.dispatchEvent(mountEvent);
                if (!mountEvent.defaultPrevented) {
                  focusFirst(removeLinks(getTabbableCandidates(container2)), { select: true });
                  if (document.activeElement === focusedElement && !container2.contains(focusedElement)) {
                    focus(container2);
                  }
                }
              }
              const ownerDocument = container2.ownerDocument;
              let stopWaitingForFocus;
              if (isMountingWithParent && !isTargetInScope(ownerDocument.activeElement)) {
                focusScopesStack.remove(focusScope);
                focusScope.pause();
                const activate = /* @__PURE__ */ __name14(() => {
                  stopWaitingForFocus?.();
                  focusScope.resume();
                  focusScopesStack.add(focusScope);
                }, "activate");
                const handleFocusOut = /* @__PURE__ */ __name14((event) => {
                  if (isTargetInScope(event.relatedTarget)) {
                    activate();
                  }
                }, "handleFocusOut");
                const handleFocusIn = /* @__PURE__ */ __name14((event) => {
                  if (isTargetInScope(event.target)) {
                    activate();
                  }
                }, "handleFocusIn");
                ownerDocument.addEventListener("focusout", handleFocusOut, { capture: true });
                ownerDocument.addEventListener("focusin", handleFocusIn, { capture: true });
                stopWaitingForFocus = /* @__PURE__ */ __name14(() => {
                  ownerDocument.removeEventListener("focusout", handleFocusOut, { capture: true });
                  ownerDocument.removeEventListener("focusin", handleFocusIn, { capture: true });
                  stopWaitingForFocus = void 0;
                }, "stopWaitingForFocus");
              }
              return () => {
                stopWaitingForFocus?.();
                container2.removeEventListener(AUTOFOCUS_ON_MOUNT, onMountAutoFocus);
                const UnmountEvent = CustomEvent;
                setTimeout(() => {
                  const unmountEvent = new UnmountEvent(AUTOFOCUS_ON_UNMOUNT, EVENT_OPTIONS);
                  container2.addEventListener(AUTOFOCUS_ON_UNMOUNT, onUnmountAutoFocus);
                  container2.dispatchEvent(unmountEvent);
                  if (!unmountEvent.defaultPrevented) {
                    focus(previouslyFocusedElement ?? ownerDocument.body, { select: true });
                  }
                  container2.removeEventListener(AUTOFOCUS_ON_UNMOUNT, onUnmountAutoFocus);
                  focusScopesStack.remove(focusScope);
                }, 0);
              };
            }
            __name14(mountFocusScope, "mountFocusScope");
            if (parentMountState && !parentMountState.isMounted) {
              parentMountState.pendingNestedMounts.add(mount);
            } else {
              mount();
            }
            return () => {
              parentMountState?.pendingNestedMounts.delete(mount);
              mountState.isMounted = false;
              unmount?.();
            };
          }, [
            container,
            onMountAutoFocus,
            onUnmountAutoFocus,
            focusScope,
            mountState,
            parentMountState,
            isTargetInScope
          ]);
          const handleKeyDown = React12.useCallback(
            (event) => {
              if (!loop && !trapped) return;
              if (focusScope.paused) return;
              if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
              }
              const isTabKey = event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey;
              const focusedElement = document.activeElement;
              if (isTabKey && focusedElement) {
                const container2 = event.currentTarget;
                const [first, last] = getTabbableEdges(container2);
                const hasTabbableElementsInside = first && last;
                if (!hasTabbableElementsInside) {
                  if (focusedElement === container2) event.preventDefault();
                } else {
                  if (!event.shiftKey && focusedElement === last) {
                    event.preventDefault();
                    if (loop) focus(first, { select: true });
                  } else if (event.shiftKey && focusedElement === first) {
                    event.preventDefault();
                    if (loop) focus(last, { select: true });
                  }
                }
              }
            },
            [loop, trapped, focusScope.paused]
          );
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ParentFocusScopeContext.Provider, { value: mountState, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Primitive.div, { tabIndex: -1, ...scopeProps, ref: composedRefs, onKeyDown: handleKeyDown }) });
        }, "FocusScope")
      );
      var FocusScopeBranchContext = React12.createContext(null);
      function FocusScopeBranchProvider({ registry, children }) {
        if (!registry) {
          return children;
        }
        return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(FocusScopeBranchContext.Provider, { value: registry, children });
      }
      __name14(FocusScopeBranchProvider, "FocusScopeBranchProvider");
      function useFocusScopeBranchRegistry() {
        const [nodes, setNodes] = React12.useState([]);
        const registry = React12.useMemo(
          () => ({
            add: /* @__PURE__ */ __name14((node) => setNodes((prev) => prev.includes(node) ? prev : [...prev, node]), "add"),
            remove: /* @__PURE__ */ __name14((node) => setNodes((prev) => prev.filter((current) => current !== node)), "remove")
          }),
          []
        );
        return { nodes, registry };
      }
      __name14(useFocusScopeBranchRegistry, "useFocusScopeBranchRegistry");
      function useFocusScopeBranch(node) {
        const registry = React12.useContext(FocusScopeBranchContext);
        React12.useEffect(() => {
          if (!node || !registry) return;
          registry.add(node);
          return () => registry.remove(node);
        }, [node, registry]);
      }
      __name14(useFocusScopeBranch, "useFocusScopeBranch");
      function focusFirst(candidates, { select = false } = {}) {
        const previouslyFocusedElement = document.activeElement;
        for (const candidate of candidates) {
          focus(candidate, { select });
          if (document.activeElement !== previouslyFocusedElement) return;
        }
      }
      __name14(focusFirst, "focusFirst");
      function getTabbableEdges(container) {
        const candidates = getTabbableCandidates(container);
        const first = findVisible(candidates, container);
        const last = findVisible(candidates.reverse(), container);
        return [first, last];
      }
      __name14(getTabbableEdges, "getTabbableEdges");
      function getTabbableCandidates(container) {
        const nodes = [];
        const document2 = container.ownerDocument;
        const walker = document2.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
          acceptNode: /* @__PURE__ */ __name14((node) => {
            const isHiddenInput = node.tagName === "INPUT" && node.type === "hidden";
            if (node.disabled || node.hidden || isHiddenInput) {
              return NodeFilter.FILTER_SKIP;
            }
            return node.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          }, "acceptNode")
        });
        while (walker.nextNode()) {
          nodes.push(walker.currentNode);
        }
        return nodes;
      }
      __name14(getTabbableCandidates, "getTabbableCandidates");
      function findVisible(elements, container) {
        const canUseCheckVisibility = typeof container.checkVisibility === "function" && container.checkVisibility({ checkVisibilityCSS: true });
        for (const element of elements) {
          const hidden = canUseCheckVisibility ? !element.checkVisibility({ checkVisibilityCSS: true }) : isHidden(element, { upTo: container });
          if (!hidden) {
            return element;
          }
        }
      }
      __name14(findVisible, "findVisible");
      function isHidden(node, { upTo }) {
        if (getComputedStyle(node).visibility === "hidden") return true;
        while (node) {
          if (upTo !== void 0 && node === upTo) return false;
          if (getComputedStyle(node).display === "none") return true;
          node = node.parentElement;
        }
        return false;
      }
      __name14(isHidden, "isHidden");
      function isSelectableInput(element) {
        return element.tagName === "INPUT" && typeof element.select === "function";
      }
      __name14(isSelectableInput, "isSelectableInput");
      function focus(element, { select = false } = {}) {
        if (element && element.focus) {
          const ownerDocument = element.ownerDocument ?? document;
          const previouslyFocusedElement = ownerDocument.activeElement;
          element.focus({ preventScroll: true });
          if (element !== previouslyFocusedElement && isSelectableInput(element) && select)
            element.select();
        }
      }
      __name14(focus, "focus");
      var focusScopesStack = createFocusScopesStack();
      function createFocusScopesStack() {
        let stack = [];
        return {
          add(focusScope) {
            const activeFocusScope = stack[0];
            if (focusScope !== activeFocusScope) {
              activeFocusScope?.pause();
            }
            stack = arrayRemove(stack, focusScope);
            stack.unshift(focusScope);
          },
          remove(focusScope) {
            stack = arrayRemove(stack, focusScope);
            stack[0]?.resume();
          }
        };
      }
      __name14(createFocusScopesStack, "createFocusScopesStack");
      function arrayRemove(array, item) {
        const updatedArray = [...array];
        const index = updatedArray.indexOf(item);
        if (index !== -1) {
          updatedArray.splice(index, 1);
        }
        return updatedArray;
      }
      __name14(arrayRemove, "arrayRemove");
      function removeLinks(items) {
        return items.filter((item) => item.tagName !== "A");
      }
      __name14(removeLinks, "removeLinks");

      // node_modules/.pnpm/@radix-ui+react-portal@1.3.1_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@_c8507c985707403bfa5a3b31d8a2746c/node_modules/@radix-ui/react-portal/dist/index.mjs
      var React13 = __toESM(require("react"), 1);
      var ReactDOM2 = __toESM(require("react-dom"), 1);
      var import_jsx_runtime5 = require("react/jsx-runtime");
      var __defProp16 = Object.defineProperty;
      var __name15 = (target, value) => __defProp16(target, "name", { value, configurable: true });
      var PortalContext = React13.createContext(null);
      var Portal = /* @__PURE__ */ React13.forwardRef(
        /* @__PURE__ */ __name15(function Portal2(props, forwardedRef) {
          const { container: containerProp, ...portalProps } = props;
          const contextContainer = React13.useContext(PortalContext);
          const registry = React13.useContext(PortalRegistryContext);
          const unregisterRef = React13.useRef(null);
          const registerElement = React13.useCallback(
            (element) => {
              unregisterRef.current?.();
              unregisterRef.current = element && registry ? registry.register(element) : null;
            },
            [registry]
          );
          const composedRefs = useComposedRefs(forwardedRef, registerElement);
          const isHydrated = useIsHydrated();
          if (!isHydrated) {
            return null;
          }
          const container = containerProp || contextContainer || globalThis?.document?.body || null;
          return container ? ReactDOM2.createPortal(/* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Primitive.div, { ...portalProps, ref: composedRefs }), container) : null;
        }, "Portal")
      );
      var PortalRegistryContext = React13.createContext(null);
      function PortalRegistryProvider({ registry, children }) {
        return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PortalRegistryContext.Provider, { value: registry, children });
      }
      __name15(PortalRegistryProvider, "PortalRegistryProvider");
      function usePortalRegistry() {
        const parentRegistry = React13.useContext(PortalRegistryContext);
        const [registry] = React13.useState(() => {
          const elements = /* @__PURE__ */ new Set();
          const subscriptions = /* @__PURE__ */ new Set();
          return {
            elements,
            register(element) {
              elements.add(element);
              for (const subscription of subscriptions) {
                notifySubscription(subscription, element);
              }
              const unregisterFromParent = parentRegistry?.register(element);
              return () => {
                elements.delete(element);
                for (const { cleanups } of subscriptions) {
                  cleanups.get(element)?.();
                  cleanups.delete(element);
                }
                unregisterFromParent?.();
              };
            },
            subscribe(listener) {
              const subscription = { listener, cleanups: /* @__PURE__ */ new Map() };
              subscriptions.add(subscription);
              for (const element of elements) {
                notifySubscription(subscription, element);
              }
              return () => {
                subscriptions.delete(subscription);
              };
            }
          };
        });
        return registry;
      }
      __name15(usePortalRegistry, "usePortalRegistry");
      function notifySubscription(subscription, element) {
        const cleanup = subscription.listener(element);
        if (cleanup) {
          subscription.cleanups.set(element, cleanup);
        }
      }
      __name15(notifySubscription, "notifySubscription");
      var useSyncExternalStore = React13[" useSyncExternalStore ".trim().toString()];
      function subscribe() {
        return () => {
        };
      }
      __name15(subscribe, "subscribe");
      function useIsHydratedModern() {
        return useSyncExternalStore(
          subscribe,
          () => true,
          () => false
        );
      }
      __name15(useIsHydratedModern, "useIsHydratedModern");
      function useIsHydratedLegacy() {
        const [isHydrated, setIsHydrated] = React13.useState(false);
        useLayoutEffect2(() => setIsHydrated(true), []);
        return isHydrated;
      }
      __name15(useIsHydratedLegacy, "useIsHydratedLegacy");
      var useIsHydrated = typeof useSyncExternalStore === "function" ? useIsHydratedModern : useIsHydratedLegacy;

      // node_modules/.pnpm/@radix-ui+react-presence@1.1.15_@types+react-dom@19.3.0_@types+react@19.3.4__@types+rea_a88830ddcf4f69a8364dc38339cbf39e/node_modules/@radix-ui/react-presence/dist/index.mjs
      var React23 = __toESM(require("react"), 1);
      var React14 = __toESM(require("react"), 1);
      var __defProp17 = Object.defineProperty;
      var __name16 = (target, value) => __defProp17(target, "name", { value, configurable: true });
      function useStateMachine(initialState, machine) {
        const [state, setState] = React14.useState(initialState);
        const stateRef = React14.useRef(state);
        const send = React14.useCallback(
          (event) => {
            const transitions = machine[stateRef.current];
            const nextState = transitions[event];
            if (nextState !== void 0) {
              stateRef.current = nextState;
              setState(nextState);
            }
          },
          [machine]
        );
        return [state, send];
      }
      __name16(useStateMachine, "useStateMachine");
      var Presence = /* @__PURE__ */ __name16((props) => {
        const { present, children } = props;
        const presence = usePresence(present);
        const child = typeof children === "function" ? children({ present: presence.isPresent }) : React23.Children.only(children);
        const ref = useStableComposedRefs(presence.ref, getElementRef2(child));
        const forceMount = typeof children === "function";
        return forceMount || presence.isPresent ? React23.cloneElement(child, { ref }) : null;
      }, "Presence");
      var PRESENCE_MACHINE = {
        mounted: {
          UNMOUNT: "unmounted",
          ANIMATION_OUT: "unmountSuspended"
        },
        unmountSuspended: {
          MOUNT: "mounted",
          ANIMATION_END: "unmounted"
        },
        unmounted: {
          MOUNT: "mounted"
        }
      };
      function usePresence(present) {
        const [node, setNode] = React23.useState();
        const stylesRef = React23.useRef(null);
        const prevPresentRef = React23.useRef(present);
        const prevAnimationNameRef = React23.useRef("none");
        const mountAnimationNameRef = React23.useRef(void 0);
        const initialState = present ? "mounted" : "unmounted";
        const [state, send] = useStateMachine(initialState, PRESENCE_MACHINE);
        React23.useEffect(() => {
          if (state === "mounted") {
            prevAnimationNameRef.current = mountAnimationNameRef.current ?? getAnimationName(stylesRef.current);
            mountAnimationNameRef.current = void 0;
          } else {
            prevAnimationNameRef.current = "none";
          }
        }, [state]);
        useLayoutEffect2(() => {
          const styles = stylesRef.current;
          const wasPresent = prevPresentRef.current;
          const hasPresentChanged = wasPresent !== present;
          if (hasPresentChanged) {
            const prevAnimationName = prevAnimationNameRef.current;
            const currentAnimationName = getAnimationName(styles);
            if (present) {
              mountAnimationNameRef.current = currentAnimationName;
              send("MOUNT");
            } else if (currentAnimationName === "none" || styles?.display === "none") {
              send("UNMOUNT");
            } else {
              const isAnimating = prevAnimationName !== currentAnimationName;
              if (wasPresent && isAnimating) {
                send("ANIMATION_OUT");
              } else {
                send("UNMOUNT");
              }
            }
            prevPresentRef.current = present;
          }
        }, [present, send]);
        useLayoutEffect2(() => {
          if (node) {
            let timeoutId;
            const ownerWindow = node.ownerDocument.defaultView ?? window;
            const handleAnimationEnd = /* @__PURE__ */ __name16((event) => {
              const currentAnimationName = getAnimationName(stylesRef.current);
              const isCurrentAnimation = currentAnimationName.includes(CSS.escape(event.animationName));
              if (event.target === node && isCurrentAnimation) {
                send("ANIMATION_END");
                if (!prevPresentRef.current) {
                  const currentFillMode = node.style.animationFillMode;
                  node.style.animationFillMode = "forwards";
                  timeoutId = ownerWindow.setTimeout(() => {
                    if (node.style.animationFillMode === "forwards") {
                      node.style.animationFillMode = currentFillMode;
                    }
                  });
                }
              }
            }, "handleAnimationEnd");
            const handleAnimationStart = /* @__PURE__ */ __name16((event) => {
              if (event.target === node) {
                prevAnimationNameRef.current = getAnimationName(stylesRef.current);
              }
            }, "handleAnimationStart");
            node.addEventListener("animationstart", handleAnimationStart);
            node.addEventListener("animationcancel", handleAnimationEnd);
            node.addEventListener("animationend", handleAnimationEnd);
            return () => {
              ownerWindow.clearTimeout(timeoutId);
              node.removeEventListener("animationstart", handleAnimationStart);
              node.removeEventListener("animationcancel", handleAnimationEnd);
              node.removeEventListener("animationend", handleAnimationEnd);
            };
          } else {
            send("ANIMATION_END");
          }
        }, [node, send]);
        return {
          isPresent: ["mounted", "unmountSuspended"].includes(state),
          ref: React23.useCallback((node2) => {
            if (node2) {
              const styles = getComputedStyle(node2);
              stylesRef.current = styles;
              mountAnimationNameRef.current = getAnimationName(styles);
            } else {
              stylesRef.current = null;
            }
            setNode(node2);
          }, [])
        };
      }
      __name16(usePresence, "usePresence");
      function setRef2(ref, value) {
        if (typeof ref === "function") {
          return ref(value);
        } else if (ref !== null && ref !== void 0) {
          ref.current = value;
        }
      }
      __name16(setRef2, "setRef");
      function useStableComposedRefs(...refs) {
        const refsRef = React23.useRef(refs);
        refsRef.current = refs;
        const attachedRefsRef = React23.useRef([]);
        return React23.useCallback((node) => {
          if (node === null) {
            const attachedRefs = attachedRefsRef.current;
            attachedRefsRef.current = [];
            for (const ref of attachedRefs) {
              setRef2(ref, null);
            }
            return;
          }
          const currentRefs = refsRef.current;
          attachedRefsRef.current = currentRefs;
          let hasCleanup = false;
          const cleanups = currentRefs.map((ref) => {
            const cleanup = setRef2(ref, node);
            if (!hasCleanup && typeof cleanup === "function") {
              hasCleanup = true;
            }
            return cleanup;
          });
          if (hasCleanup) {
            return () => {
              attachedRefsRef.current = [];
              for (let i2 = 0; i2 < cleanups.length; i2++) {
                const cleanup = cleanups[i2];
                if (typeof cleanup === "function") {
                  cleanup();
                } else {
                  setRef2(currentRefs[i2], null);
                }
              }
            };
          }
        }, []);
      }
      __name16(useStableComposedRefs, "useStableComposedRefs");
      function getAnimationName(styles) {
        return styles?.animationName || "none";
      }
      __name16(getAnimationName, "getAnimationName");
      function getElementRef2(element) {
        let getter = Object.getOwnPropertyDescriptor(element.props, "ref")?.get;
        let mayWarn = getter && "isReactWarning" in getter && getter.isReactWarning;
        if (mayWarn) {
          return element.ref;
        }
        getter = Object.getOwnPropertyDescriptor(element, "ref")?.get;
        mayWarn = getter && "isReactWarning" in getter && getter.isReactWarning;
        if (mayWarn) {
          return element.props.ref;
        }
        return element.props.ref || element.ref;
      }
      __name16(getElementRef2, "getElementRef");

      // node_modules/.pnpm/@radix-ui+react-focus-guards@1.2.2_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-focus-guards/dist/index.mjs
      var React15 = __toESM(require("react"), 1);
      var __defProp18 = Object.defineProperty;
      var __name17 = (target, value) => __defProp18(target, "name", { value, configurable: true });
      var count2 = 0;
      var guards = null;
      function FocusGuards(props) {
        useFocusGuards();
        return props.children;
      }
      __name17(FocusGuards, "FocusGuards");
      function useFocusGuards() {
        React15.useEffect(() => {
          if (!guards) {
            guards = { start: createFocusGuard(), end: createFocusGuard() };
          }
          const { start, end } = guards;
          if (document.body.firstElementChild !== start) {
            document.body.insertAdjacentElement("afterbegin", start);
          }
          if (document.body.lastElementChild !== end) {
            document.body.insertAdjacentElement("beforeend", end);
          }
          count2++;
          return () => {
            if (count2 === 1) {
              guards?.start.remove();
              guards?.end.remove();
              guards = null;
            }
            count2 = Math.max(0, count2 - 1);
          };
        }, []);
      }
      __name17(useFocusGuards, "useFocusGuards");
      function createFocusGuard() {
        const element = document.createElement("span");
        element.setAttribute("data-radix-focus-guard", "");
        element.tabIndex = 0;
        element.style.outline = "none";
        element.style.opacity = "0";
        element.style.position = "fixed";
        element.style.pointerEvents = "none";
        return element;
      }
      __name17(createFocusGuard, "createFocusGuard");

      // node_modules/.pnpm/tslib@2.9.1/node_modules/tslib/tslib.es6.mjs
      var __assign = function() {
        __assign = Object.assign || function __assign2(t) {
          for (var s, i2 = 1, n = arguments.length; i2 < n; i2++) {
            s = arguments[i2];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
          }
          return t;
        };
        return __assign.apply(this, arguments);
      };
      function __rest(s, e) {
        var t = {};
        for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
          t[p] = s[p];
        if (s != null && typeof Object.getOwnPropertySymbols === "function")
          for (var i2 = 0, p = Object.getOwnPropertySymbols(s); i2 < p.length; i2++) {
            if (e.indexOf(p[i2]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i2]))
              t[p[i2]] = s[p[i2]];
          }
        return t;
      }
      function __spreadArray(to, from, pack) {
        if (pack || arguments.length === 2) for (var i2 = 0, l = from.length, ar; i2 < l; i2++) {
          if (ar || !(i2 in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i2);
            ar[i2] = from[i2];
          }
        }
        return to.concat(ar || Array.prototype.slice.call(from));
      }

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/Combination.js
      var React24 = __toESM(require("react"));

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/UI.js
      var React18 = __toESM(require("react"));

      // node_modules/.pnpm/react-remove-scroll-bar@2.3.9_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll-bar/dist/es2015/constants.js
      var zeroRightClassName = "right-scroll-bar-position";
      var fullWidthClassName = "width-before-scroll-bar";
      var noScrollbarsClassName = "with-scroll-bars-hidden";
      var removedBarSizeVariable = "--removed-body-scroll-bar-size";

      // node_modules/.pnpm/use-callback-ref@1.3.3_@types+react@19.3.4_react@19.3.1/node_modules/use-callback-ref/dist/es2015/assignRef.js
      function assignRef(ref, value) {
        if (typeof ref === "function") {
          ref(value);
        } else if (ref) {
          ref.current = value;
        }
        return ref;
      }

      // node_modules/.pnpm/use-callback-ref@1.3.3_@types+react@19.3.4_react@19.3.1/node_modules/use-callback-ref/dist/es2015/useRef.js
      var import_react2 = require("react");
      function useCallbackRef2(initialValue, callback) {
        var ref = (0, import_react2.useState)(function() {
          return {
            // value
            value: initialValue,
            // last callback
            callback,
            // "memoized" public interface
            facade: {
              get current() {
                return ref.value;
              },
              set current(value) {
                var last = ref.value;
                if (last !== value) {
                  ref.value = value;
                  ref.callback(value, last);
                }
              }
            }
          };
        })[0];
        ref.callback = callback;
        return ref.facade;
      }

      // node_modules/.pnpm/use-callback-ref@1.3.3_@types+react@19.3.4_react@19.3.1/node_modules/use-callback-ref/dist/es2015/useMergeRef.js
      var React16 = __toESM(require("react"));
      var useIsomorphicLayoutEffect = typeof window !== "undefined" ? React16.useLayoutEffect : React16.useEffect;
      var currentValues = /* @__PURE__ */ new WeakMap();
      function useMergeRefs(refs, defaultValue) {
        var callbackRef = useCallbackRef2(defaultValue || null, function(newValue) {
          return refs.forEach(function(ref) {
            return assignRef(ref, newValue);
          });
        });
        useIsomorphicLayoutEffect(function() {
          var oldValue = currentValues.get(callbackRef);
          if (oldValue) {
            var prevRefs_1 = new Set(oldValue);
            var nextRefs_1 = new Set(refs);
            var current_1 = callbackRef.current;
            prevRefs_1.forEach(function(ref) {
              if (!nextRefs_1.has(ref)) {
                assignRef(ref, null);
              }
            });
            nextRefs_1.forEach(function(ref) {
              if (!prevRefs_1.has(ref)) {
                assignRef(ref, current_1);
              }
            });
          }
          currentValues.set(callbackRef, refs);
        }, [refs]);
        return callbackRef;
      }

      // node_modules/.pnpm/use-sidecar@1.1.3_@types+react@19.3.4_react@19.3.1/node_modules/use-sidecar/dist/es2015/medium.js
      function ItoI(a) {
        return a;
      }
      function innerCreateMedium(defaults, middleware) {
        if (middleware === void 0) {
          middleware = ItoI;
        }
        var buffer = [];
        var assigned = false;
        var medium = {
          read: function() {
            if (assigned) {
              throw new Error("Sidecar: could not `read` from an `assigned` medium. `read` could be used only with `useMedium`.");
            }
            if (buffer.length) {
              return buffer[buffer.length - 1];
            }
            return defaults;
          },
          useMedium: function(data) {
            var item = middleware(data, assigned);
            buffer.push(item);
            return function() {
              buffer = buffer.filter(function(x2) {
                return x2 !== item;
              });
            };
          },
          assignSyncMedium: function(cb) {
            assigned = true;
            while (buffer.length) {
              var cbs = buffer;
              buffer = [];
              cbs.forEach(cb);
            }
            buffer = {
              push: function(x2) {
                return cb(x2);
              },
              filter: function() {
                return buffer;
              }
            };
          },
          assignMedium: function(cb) {
            assigned = true;
            var pendingQueue = [];
            if (buffer.length) {
              var cbs = buffer;
              buffer = [];
              cbs.forEach(cb);
              pendingQueue = buffer;
            }
            var executeQueue = function() {
              var cbs2 = pendingQueue;
              pendingQueue = [];
              cbs2.forEach(cb);
            };
            var cycle = function() {
              return Promise.resolve().then(executeQueue);
            };
            cycle();
            buffer = {
              push: function(x2) {
                pendingQueue.push(x2);
                cycle();
              },
              filter: function(filter) {
                pendingQueue = pendingQueue.filter(filter);
                return buffer;
              }
            };
          }
        };
        return medium;
      }
      function createSidecarMedium(options2) {
        if (options2 === void 0) {
          options2 = {};
        }
        var medium = innerCreateMedium(null);
        medium.options = __assign({ async: true, ssr: false }, options2);
        return medium;
      }

      // node_modules/.pnpm/use-sidecar@1.1.3_@types+react@19.3.4_react@19.3.1/node_modules/use-sidecar/dist/es2015/exports.js
      var React17 = __toESM(require("react"));
      var SideCar = function(_a2) {
        var sideCar = _a2.sideCar, rest = __rest(_a2, ["sideCar"]);
        if (!sideCar) {
          throw new Error("Sidecar: please provide `sideCar` property to import the right car");
        }
        var Target = sideCar.read();
        if (!Target) {
          throw new Error("Sidecar medium not found");
        }
        return React17.createElement(Target, __assign({}, rest));
      };
      SideCar.isSideCarExport = true;
      function exportSidecar(medium, exported) {
        medium.useMedium(exported);
        return SideCar;
      }

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/medium.js
      var effectCar = createSidecarMedium();

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/UI.js
      var nothing = function() {
        return;
      };
      var RemoveScroll = React18.forwardRef(function(props, parentRef) {
        var ref = React18.useRef(null);
        var _a2 = React18.useState({
          onScrollCapture: nothing,
          onWheelCapture: nothing,
          onTouchMoveCapture: nothing
        }), callbacks = _a2[0], setCallbacks = _a2[1];
        var forwardProps = props.forwardProps, children = props.children, className = props.className, removeScrollBar = props.removeScrollBar, enabled = props.enabled, shards = props.shards, sideCar = props.sideCar, noRelative = props.noRelative, noIsolation = props.noIsolation, inert = props.inert, allowPinchZoom = props.allowPinchZoom, _b2 = props.as, Container = _b2 === void 0 ? "div" : _b2, gapMode = props.gapMode, rest = __rest(props, ["forwardProps", "children", "className", "removeScrollBar", "enabled", "shards", "sideCar", "noRelative", "noIsolation", "inert", "allowPinchZoom", "as", "gapMode"]);
        var SideCar2 = sideCar;
        var containerRef = useMergeRefs([ref, parentRef]);
        var containerProps = __assign(__assign({}, rest), callbacks);
        return React18.createElement(
          React18.Fragment,
          null,
          enabled && React18.createElement(SideCar2, { sideCar: effectCar, removeScrollBar, shards, noRelative, noIsolation, inert, setCallbacks, allowPinchZoom: !!allowPinchZoom, lockRef: ref, gapMode }),
          forwardProps ? React18.cloneElement(React18.Children.only(children), __assign(__assign({}, containerProps), { ref: containerRef })) : React18.createElement(Container, __assign({}, containerProps, { className, ref: containerRef }), children)
        );
      });
      RemoveScroll.defaultProps = {
        enabled: true,
        removeScrollBar: true,
        inert: false
      };
      RemoveScroll.classNames = {
        fullWidth: fullWidthClassName,
        zeroRight: zeroRightClassName
      };

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/SideEffect.js
      var React21 = __toESM(require("react"));

      // node_modules/.pnpm/react-remove-scroll-bar@2.3.9_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll-bar/dist/es2015/component.js
      var React20 = __toESM(require("react"));

      // node_modules/.pnpm/react-style-singleton@2.2.3_@types+react@19.3.4_react@19.3.1/node_modules/react-style-singleton/dist/es2015/hook.js
      var React19 = __toESM(require("react"));

      // node_modules/.pnpm/get-nonce@1.0.1/node_modules/get-nonce/dist/es2015/index.js
      var currentNonce;
      var getNonce = function() {
        if (currentNonce) {
          return currentNonce;
        }
        if (typeof __webpack_nonce__ !== "undefined") {
          return __webpack_nonce__;
        }
        return void 0;
      };

      // node_modules/.pnpm/react-style-singleton@2.2.3_@types+react@19.3.4_react@19.3.1/node_modules/react-style-singleton/dist/es2015/singleton.js
      function makeStyleTag() {
        if (!document)
          return null;
        var tag = document.createElement("style");
        tag.type = "text/css";
        var nonce = getNonce();
        if (nonce) {
          tag.setAttribute("nonce", nonce);
        }
        return tag;
      }
      function injectStyles(tag, css) {
        if (tag.styleSheet) {
          tag.styleSheet.cssText = css;
        } else {
          tag.appendChild(document.createTextNode(css));
        }
      }
      function insertStyleTag(tag) {
        var head = document.head || document.getElementsByTagName("head")[0];
        head.appendChild(tag);
      }
      var stylesheetSingleton = function() {
        var counter = 0;
        var stylesheet = null;
        return {
          add: function(style) {
            if (counter == 0) {
              if (stylesheet = makeStyleTag()) {
                injectStyles(stylesheet, style);
                insertStyleTag(stylesheet);
              }
            }
            counter++;
          },
          remove: function() {
            counter--;
            if (!counter && stylesheet) {
              stylesheet.parentNode && stylesheet.parentNode.removeChild(stylesheet);
              stylesheet = null;
            }
          }
        };
      };

      // node_modules/.pnpm/react-style-singleton@2.2.3_@types+react@19.3.4_react@19.3.1/node_modules/react-style-singleton/dist/es2015/hook.js
      var styleHookSingleton = function() {
        var sheet = stylesheetSingleton();
        return function(styles, isDynamic) {
          React19.useEffect(function() {
            sheet.add(styles);
            return function() {
              sheet.remove();
            };
          }, [styles && isDynamic]);
        };
      };

      // node_modules/.pnpm/react-style-singleton@2.2.3_@types+react@19.3.4_react@19.3.1/node_modules/react-style-singleton/dist/es2015/component.js
      var styleSingleton = function() {
        var useStyle = styleHookSingleton();
        var Sheet = function(_a2) {
          var styles = _a2.styles, dynamic = _a2.dynamic;
          useStyle(styles, dynamic);
          return null;
        };
        return Sheet;
      };

      // node_modules/.pnpm/react-remove-scroll-bar@2.3.9_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll-bar/dist/es2015/utils.js
      var zeroGap = {
        left: 0,
        top: 0,
        right: 0,
        gap: 0
      };
      var parse = function(x2) {
        return parseInt(x2 || "", 10) || 0;
      };
      var getOffset = function(gapMode) {
        var cs = window.getComputedStyle(document.body);
        var left = cs[gapMode === "padding" ? "paddingLeft" : "marginLeft"];
        var top = cs[gapMode === "padding" ? "paddingTop" : "marginTop"];
        var right = cs[gapMode === "padding" ? "paddingRight" : "marginRight"];
        return [parse(left), parse(top), parse(right)];
      };
      var getGapWidth = function(gapMode) {
        if (gapMode === void 0) {
          gapMode = "margin";
        }
        if (typeof window === "undefined") {
          return zeroGap;
        }
        var offsets = getOffset(gapMode);
        var documentWidth = document.documentElement.clientWidth;
        var windowWidth = window.innerWidth;
        return {
          left: offsets[0],
          top: offsets[1],
          right: offsets[2],
          gap: Math.max(0, windowWidth - documentWidth + offsets[2] - offsets[0])
        };
      };

      // node_modules/.pnpm/react-remove-scroll-bar@2.3.9_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll-bar/dist/es2015/component.js
      var Style = styleSingleton();
      var lockAttribute = "data-scroll-locked";
      var getStyles = function(_a2, allowRelative, gapMode, important) {
        var left = _a2.left, top = _a2.top, right = _a2.right, gap = _a2.gap;
        if (gapMode === void 0) {
          gapMode = "margin";
        }
        return "\n  .".concat(noScrollbarsClassName, " {\n   overflow: hidden ").concat(important, ";\n   padding-right: ").concat(gap, "px ").concat(important, ";\n  }\n  body[").concat(lockAttribute, "] {\n    overflow: hidden ").concat(important, ";\n    overscroll-behavior: contain;\n    ").concat([
          allowRelative && "position: relative ".concat(important, ";"),
          gapMode === "margin" && "\n    padding-left: ".concat(left, "px;\n    padding-top: ").concat(top, "px;\n    padding-right: ").concat(right, "px;\n    margin-left:0;\n    margin-top:0;\n    margin-right: ").concat(gap, "px ").concat(important, ";\n    "),
          gapMode === "padding" && "padding-right: ".concat(gap, "px ").concat(important, ";")
        ].filter(Boolean).join(""), "\n  }\n  \n  .").concat(zeroRightClassName, " {\n    right: ").concat(gap, "px ").concat(important, ";\n  }\n  \n  .").concat(fullWidthClassName, " {\n    margin-right: ").concat(gap, "px ").concat(important, ";\n  }\n  \n  .").concat(zeroRightClassName, " .").concat(zeroRightClassName, " {\n    right: 0 ").concat(important, ";\n  }\n  \n  .").concat(fullWidthClassName, " .").concat(fullWidthClassName, " {\n    margin-right: 0 ").concat(important, ";\n  }\n  \n  body[").concat(lockAttribute, "] {\n    ").concat(removedBarSizeVariable, ": ").concat(gap, "px;\n  }\n");
      };
      var getCurrentUseCounter = function() {
        var counter = parseInt(document.body.getAttribute(lockAttribute) || "0", 10);
        return isFinite(counter) ? counter : 0;
      };
      var useLockAttribute = function() {
        React20.useEffect(function() {
          document.body.setAttribute(lockAttribute, (getCurrentUseCounter() + 1).toString());
          return function() {
            var newCounter = getCurrentUseCounter() - 1;
            if (newCounter <= 0) {
              document.body.removeAttribute(lockAttribute);
            } else {
              document.body.setAttribute(lockAttribute, newCounter.toString());
            }
          };
        }, []);
      };
      var RemoveScrollBar = function(_a2) {
        var noRelative = _a2.noRelative, noImportant = _a2.noImportant, _b2 = _a2.gapMode, gapMode = _b2 === void 0 ? "margin" : _b2;
        useLockAttribute();
        var gap = React20.useMemo(function() {
          return getGapWidth(gapMode);
        }, [gapMode]);
        return React20.createElement(Style, { styles: getStyles(gap, !noRelative, gapMode, !noImportant ? "!important" : "") });
      };

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/aggresiveCapture.js
      var passiveSupported = false;
      if (typeof window !== "undefined") {
        try {
          options = Object.defineProperty({}, "passive", {
            get: function() {
              passiveSupported = true;
              return true;
            }
          });
          window.addEventListener("test", options, options);
          window.removeEventListener("test", options, options);
        } catch (err2) {
          passiveSupported = false;
        }
      }
      var options;
      var nonPassive = passiveSupported ? { passive: false } : false;

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/handleScroll.js
      var alwaysContainsScroll = function(node) {
        return node.tagName === "TEXTAREA";
      };
      var elementCanBeScrolled = function(node, overflow) {
        if (!(node instanceof Element)) {
          return false;
        }
        var styles = window.getComputedStyle(node);
        return (
          // not-not-scrollable
          styles[overflow] !== "hidden" && // contains scroll inside self
          !(styles.overflowY === styles.overflowX && !alwaysContainsScroll(node) && styles[overflow] === "visible")
        );
      };
      var elementCouldBeVScrolled = function(node) {
        return elementCanBeScrolled(node, "overflowY");
      };
      var elementCouldBeHScrolled = function(node) {
        return elementCanBeScrolled(node, "overflowX");
      };
      var locationCouldBeScrolled = function(axis, node) {
        var ownerDocument = node.ownerDocument;
        var current = node;
        do {
          if (typeof ShadowRoot !== "undefined" && current instanceof ShadowRoot) {
            current = current.host;
          }
          var isScrollable = elementCouldBeScrolled(axis, current);
          if (isScrollable) {
            var _a2 = getScrollVariables(axis, current), scrollHeight = _a2[1], clientHeight = _a2[2];
            if (scrollHeight > clientHeight) {
              return true;
            }
          }
          current = current.parentNode;
        } while (current && current !== ownerDocument.body);
        return false;
      };
      var getVScrollVariables = function(_a2) {
        var scrollTop = _a2.scrollTop, scrollHeight = _a2.scrollHeight, clientHeight = _a2.clientHeight;
        return [
          scrollTop,
          scrollHeight,
          clientHeight
        ];
      };
      var getHScrollVariables = function(_a2) {
        var scrollLeft = _a2.scrollLeft, scrollWidth = _a2.scrollWidth, clientWidth = _a2.clientWidth;
        return [
          scrollLeft,
          scrollWidth,
          clientWidth
        ];
      };
      var elementCouldBeScrolled = function(axis, node) {
        return axis === "v" ? elementCouldBeVScrolled(node) : elementCouldBeHScrolled(node);
      };
      var getScrollVariables = function(axis, node) {
        return axis === "v" ? getVScrollVariables(node) : getHScrollVariables(node);
      };
      var getDirectionFactor = function(axis, direction) {
        return axis === "h" && direction === "rtl" ? -1 : 1;
      };
      var handleScroll = function(axis, endTarget, event, sourceDelta, noOverscroll) {
        var directionFactor = getDirectionFactor(axis, window.getComputedStyle(endTarget).direction);
        var delta = directionFactor * sourceDelta;
        var target = event.target;
        var targetInLock = endTarget.contains(target);
        var shouldCancelScroll = false;
        var isDeltaPositive = delta > 0;
        var availableScroll = 0;
        var availableScrollTop = 0;
        do {
          if (!target) {
            break;
          }
          var _a2 = getScrollVariables(axis, target), position = _a2[0], scroll_1 = _a2[1], capacity = _a2[2];
          var elementScroll = scroll_1 - capacity - directionFactor * position;
          if (position || elementScroll) {
            if (elementCouldBeScrolled(axis, target)) {
              availableScroll += elementScroll;
              availableScrollTop += position;
            }
          }
          var parent_1 = target.parentNode;
          target = parent_1 && parent_1.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? parent_1.host : parent_1;
        } while (
          // portaled content
          !targetInLock && target !== document.body || // self content
          targetInLock && (endTarget.contains(target) || endTarget === target)
        );
        if (isDeltaPositive && (noOverscroll && Math.abs(availableScroll) < 1 || !noOverscroll && delta > availableScroll)) {
          shouldCancelScroll = true;
        } else if (!isDeltaPositive && (noOverscroll && Math.abs(availableScrollTop) < 1 || !noOverscroll && -delta > availableScrollTop)) {
          shouldCancelScroll = true;
        }
        return shouldCancelScroll;
      };

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/SideEffect.js
      var getTouchXY = function(event) {
        return "changedTouches" in event ? [event.changedTouches[0].clientX, event.changedTouches[0].clientY] : [0, 0];
      };
      var getDeltaXY = function(event) {
        return [event.deltaX, event.deltaY];
      };
      var extractRef = function(ref) {
        return ref && "current" in ref ? ref.current : ref;
      };
      var deltaCompare = function(x2, y) {
        return x2[0] === y[0] && x2[1] === y[1];
      };
      var generateStyle = function(id) {
        return "\n  .block-interactivity-".concat(id, " {pointer-events: none;}\n  .allow-interactivity-").concat(id, " {pointer-events: all;}\n");
      };
      var idCounter = 0;
      var lockStack = [];
      function RemoveScrollSideCar(props) {
        var shouldPreventQueue = React21.useRef([]);
        var touchStartRef = React21.useRef([0, 0]);
        var activeAxis = React21.useRef();
        var id = React21.useState(idCounter++)[0];
        var Style2 = React21.useState(styleSingleton)[0];
        var lastProps = React21.useRef(props);
        React21.useEffect(function() {
          lastProps.current = props;
        }, [props]);
        React21.useEffect(function() {
          if (props.inert) {
            document.body.classList.add("block-interactivity-".concat(id));
            var allow_1 = __spreadArray([props.lockRef.current], (props.shards || []).map(extractRef), true).filter(Boolean);
            allow_1.forEach(function(el) {
              return el.classList.add("allow-interactivity-".concat(id));
            });
            return function() {
              document.body.classList.remove("block-interactivity-".concat(id));
              allow_1.forEach(function(el) {
                return el.classList.remove("allow-interactivity-".concat(id));
              });
            };
          }
          return;
        }, [props.inert, props.lockRef.current, props.shards]);
        var shouldCancelEvent = React21.useCallback(function(event, parent) {
          if ("touches" in event && event.touches.length === 2 || event.type === "wheel" && event.ctrlKey) {
            return !lastProps.current.allowPinchZoom;
          }
          var touch = getTouchXY(event);
          var touchStart = touchStartRef.current;
          var deltaX = "deltaX" in event ? event.deltaX : touchStart[0] - touch[0];
          var deltaY = "deltaY" in event ? event.deltaY : touchStart[1] - touch[1];
          var currentAxis;
          var target = event.target;
          var moveDirection = Math.abs(deltaX) > Math.abs(deltaY) ? "h" : "v";
          if ("touches" in event && moveDirection === "h" && target.type === "range") {
            return false;
          }
          var selection = window.getSelection();
          var anchorNode = selection && selection.anchorNode;
          var isTouchingSelection = anchorNode ? anchorNode === target || anchorNode.contains(target) : false;
          if (isTouchingSelection) {
            return false;
          }
          var canBeScrolledInMainDirection = locationCouldBeScrolled(moveDirection, target);
          if (!canBeScrolledInMainDirection) {
            return true;
          }
          if (canBeScrolledInMainDirection) {
            currentAxis = moveDirection;
          } else {
            currentAxis = moveDirection === "v" ? "h" : "v";
            canBeScrolledInMainDirection = locationCouldBeScrolled(moveDirection, target);
          }
          if (!canBeScrolledInMainDirection) {
            return false;
          }
          if (!activeAxis.current && "changedTouches" in event && (deltaX || deltaY)) {
            activeAxis.current = currentAxis;
          }
          if (!currentAxis) {
            return true;
          }
          var cancelingAxis = activeAxis.current || currentAxis;
          return handleScroll(cancelingAxis, parent, event, cancelingAxis === "h" ? deltaX : deltaY, true);
        }, []);
        var shouldPrevent = React21.useCallback(function(_event) {
          var event = _event;
          if (!lockStack.length || lockStack[lockStack.length - 1] !== Style2) {
            return;
          }
          var delta = "deltaY" in event ? getDeltaXY(event) : getTouchXY(event);
          var sourceEvent = shouldPreventQueue.current.filter(function(e) {
            return e.name === event.type && (e.target === event.target || event.target === e.shadowParent) && deltaCompare(e.delta, delta);
          })[0];
          if (sourceEvent && sourceEvent.should) {
            if (event.cancelable) {
              event.preventDefault();
            }
            return;
          }
          if (!sourceEvent) {
            var shardNodes = (lastProps.current.shards || []).map(extractRef).filter(Boolean).filter(function(node) {
              return node.contains(event.target);
            });
            var shouldStop = shardNodes.length > 0 ? shouldCancelEvent(event, shardNodes[0]) : !lastProps.current.noIsolation;
            if (shouldStop) {
              if (event.cancelable) {
                event.preventDefault();
              }
            }
          }
        }, []);
        var shouldCancel = React21.useCallback(function(name, delta, target, should) {
          var event = { name, delta, target, should, shadowParent: getOutermostShadowParent(target) };
          shouldPreventQueue.current.push(event);
          setTimeout(function() {
            shouldPreventQueue.current = shouldPreventQueue.current.filter(function(e) {
              return e !== event;
            });
          }, 1);
        }, []);
        var scrollTouchStart = React21.useCallback(function(event) {
          touchStartRef.current = getTouchXY(event);
          activeAxis.current = void 0;
        }, []);
        var scrollWheel = React21.useCallback(function(event) {
          shouldCancel(event.type, getDeltaXY(event), event.target, shouldCancelEvent(event, props.lockRef.current));
        }, []);
        var scrollTouchMove = React21.useCallback(function(event) {
          shouldCancel(event.type, getTouchXY(event), event.target, shouldCancelEvent(event, props.lockRef.current));
        }, []);
        React21.useEffect(function() {
          lockStack.push(Style2);
          props.setCallbacks({
            onScrollCapture: scrollWheel,
            onWheelCapture: scrollWheel,
            onTouchMoveCapture: scrollTouchMove
          });
          document.addEventListener("wheel", shouldPrevent, nonPassive);
          document.addEventListener("touchmove", shouldPrevent, nonPassive);
          document.addEventListener("touchstart", scrollTouchStart, nonPassive);
          return function() {
            lockStack = lockStack.filter(function(inst) {
              return inst !== Style2;
            });
            document.removeEventListener("wheel", shouldPrevent, nonPassive);
            document.removeEventListener("touchmove", shouldPrevent, nonPassive);
            document.removeEventListener("touchstart", scrollTouchStart, nonPassive);
          };
        }, []);
        var removeScrollBar = props.removeScrollBar, inert = props.inert;
        return React21.createElement(
          React21.Fragment,
          null,
          inert ? React21.createElement(Style2, { styles: generateStyle(id) }) : null,
          removeScrollBar ? React21.createElement(RemoveScrollBar, { noRelative: props.noRelative, gapMode: props.gapMode }) : null
        );
      }
      function getOutermostShadowParent(node) {
        var shadowParent = null;
        while (node !== null) {
          if (node instanceof ShadowRoot) {
            shadowParent = node.host;
            node = node.host;
          }
          node = node.parentNode;
        }
        return shadowParent;
      }

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/sidecar.js
      var sidecar_default = exportSidecar(effectCar, RemoveScrollSideCar);

      // node_modules/.pnpm/react-remove-scroll@2.7.2_@types+react@19.3.4_react@19.3.1/node_modules/react-remove-scroll/dist/es2015/Combination.js
      var ReactRemoveScroll = React24.forwardRef(function(props, ref) {
        return React24.createElement(RemoveScroll, __assign({}, props, { ref, sideCar: sidecar_default }));
      });
      ReactRemoveScroll.classNames = RemoveScroll.classNames;
      var Combination_default = ReactRemoveScroll;

      // node_modules/.pnpm/@radix-ui+utils@0.0.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4__f7c63350f4d874a056d17ed6674174a5/node_modules/@radix-ui/utils/dist/aria-hidden.mjs
      var __defProp19 = Object.defineProperty;
      var __name18 = (target, value) => __defProp19(target, "name", { value, configurable: true });
      var counterMap = /* @__PURE__ */ new WeakMap();
      var uncontrolledNodes = /* @__PURE__ */ new WeakMap();
      var lockCount = 0;
      var markerMap = /* @__PURE__ */ new Map();
      var SKIPPED_ELEMENTS = /* @__PURE__ */ new Set([
        //
        "link",
        "meta",
        "noscript",
        "script",
        "style",
        "template"
      ]);
      var EXCLUDED_SELECTOR = "[aria-live], [data-radix-aria-hidden-exclude]";
      var EXCLUDED_ELEMENT_MOUNT_EVENT = "radix-aria-hidden-exclude-mount";
      var EXCLUDED_ELEMENT_UNMOUNT_EVENT = "radix-aria-hidden-exclude-unmount";
      function notifyExcludedElementMounted(element) {
        dispatchEvent(
          element,
          new Event(EXCLUDED_ELEMENT_MOUNT_EVENT, { bubbles: true, composed: true })
        );
      }
      __name18(notifyExcludedElementMounted, "notifyExcludedElementMounted");
      function notifyExcludedElementUnmounting(element) {
        dispatchEvent(
          element,
          new Event(EXCLUDED_ELEMENT_UNMOUNT_EVENT, { bubbles: true, composed: true })
        );
      }
      __name18(notifyExcludedElementUnmounting, "notifyExcludedElementUnmounting");
      var nativeDom;
      function getNativeDomMembers() {
        const getNativeGetter = /* @__PURE__ */ __name18((prototype, name) => Object.getOwnPropertyDescriptor(prototype, name).get, "getNativeGetter");
        return {
          nodeType: getNativeGetter(Node.prototype, "nodeType"),
          parentNode: getNativeGetter(Node.prototype, "parentNode"),
          parentElement: getNativeGetter(Node.prototype, "parentElement"),
          isConnected: getNativeGetter(Node.prototype, "isConnected"),
          contains: Node.prototype.contains,
          localName: getNativeGetter(Element.prototype, "localName"),
          firstElementChild: getNativeGetter(Element.prototype, "firstElementChild"),
          nextElementSibling: getNativeGetter(Element.prototype, "nextElementSibling"),
          getAttribute: Element.prototype.getAttribute,
          setAttribute: Element.prototype.setAttribute,
          removeAttribute: Element.prototype.removeAttribute,
          querySelectorAll: Element.prototype.querySelectorAll,
          getElementsByTagName: Element.prototype.getElementsByTagName,
          addEventListener: EventTarget.prototype.addEventListener,
          removeEventListener: EventTarget.prototype.removeEventListener,
          dispatchEvent: EventTarget.prototype.dispatchEvent
        };
      }
      __name18(getNativeDomMembers, "getNativeDomMembers");
      function getNativeDom() {
        nativeDom ??= getNativeDomMembers();
        return nativeDom;
      }
      __name18(getNativeDom, "getNativeDom");
      function isElement(node) {
        return getNativeDom().nodeType.call(node) === Node.ELEMENT_NODE;
      }
      __name18(isElement, "isElement");
      function getParentNode(node) {
        return getNativeDom().parentNode.call(node);
      }
      __name18(getParentNode, "getParentNode");
      function getParentElement(node) {
        return getNativeDom().parentElement.call(node);
      }
      __name18(getParentElement, "getParentElement");
      function isConnected(node) {
        return getNativeDom().isConnected.call(node);
      }
      __name18(isConnected, "isConnected");
      function contains(node, other) {
        return getNativeDom().contains.call(node, other);
      }
      __name18(contains, "contains");
      function getLocalName(element) {
        return getNativeDom().localName.call(element);
      }
      __name18(getLocalName, "getLocalName");
      function getFirstElementChild(parent) {
        return isElement(parent) ? getNativeDom().firstElementChild.call(parent) : parent.firstElementChild;
      }
      __name18(getFirstElementChild, "getFirstElementChild");
      function getNextElementSibling(element) {
        return getNativeDom().nextElementSibling.call(element);
      }
      __name18(getNextElementSibling, "getNextElementSibling");
      function getAttribute(element, name) {
        return getNativeDom().getAttribute.call(element, name);
      }
      __name18(getAttribute, "getAttribute");
      function setAttribute(element, name, value) {
        getNativeDom().setAttribute.call(element, name, value);
      }
      __name18(setAttribute, "setAttribute");
      function removeAttribute(element, name) {
        getNativeDom().removeAttribute.call(element, name);
      }
      __name18(removeAttribute, "removeAttribute");
      function querySelectorAll(parent, selectors) {
        return isElement(parent) ? getNativeDom().querySelectorAll.call(parent, selectors) : parent.querySelectorAll(selectors);
      }
      __name18(querySelectorAll, "querySelectorAll");
      function getRenderingSlots(root) {
        const renderingSlots = [];
        const addIfRendering = /* @__PURE__ */ __name18((slot) => {
          if ("assignedNodes" in slot && typeof slot.assignedNodes === "function" && slot.assignedNodes().length > 0) {
            renderingSlots.push(slot);
          }
        }, "addIfRendering");
        if (isElement(root) && getLocalName(root) === "slot") {
          addIfRendering(root);
        }
        for (let child = getFirstElementChild(root); child !== null; child = getNextElementSibling(child)) {
          if (getLocalName(child) === "slot") {
            addIfRendering(child);
          }
          for (const slot of getNativeDom().getElementsByTagName.call(child, "slot")) {
            addIfRendering(slot);
          }
        }
        return renderingSlots;
      }
      __name18(getRenderingSlots, "getRenderingSlots");
      function addEventListener(target, type, listener) {
        getNativeDom().addEventListener.call(target, type, listener);
      }
      __name18(addEventListener, "addEventListener");
      function removeEventListener(target, type, listener) {
        getNativeDom().removeEventListener.call(target, type, listener);
      }
      __name18(removeEventListener, "removeEventListener");
      function dispatchEvent(target, event) {
        getNativeDom().dispatchEvent.call(target, event);
      }
      __name18(dispatchEvent, "dispatchEvent");
      function getContainingShadowRoot(node) {
        const parent = getParentNode(node);
        if (!parent) {
          return null;
        }
        if (getNativeDom().nodeType.call(parent) === Node.DOCUMENT_FRAGMENT_NODE) {
          return parent.host ? parent : null;
        }
        return getContainingShadowRoot(parent);
      }
      __name18(getContainingShadowRoot, "getContainingShadowRoot");
      function unwrapHost(node) {
        return getContainingShadowRoot(node)?.host ?? null;
      }
      __name18(unwrapHost, "unwrapHost");
      function getEventTarget(event) {
        return event.composedPath()[0] ?? event.target;
      }
      __name18(getEventTarget, "getEventTarget");
      function getComposedParentElement(node) {
        const parent = getParentNode(node);
        if (parent && getNativeDom().nodeType.call(parent) === Node.DOCUMENT_FRAGMENT_NODE) {
          return parent.host ?? null;
        }
        return getParentElement(node);
      }
      __name18(getComposedParentElement, "getComposedParentElement");
      function getCorrectedTarget(parent, target) {
        if (contains(parent, target)) {
          return target;
        }
        const host = unwrapHost(target);
        return host && contains(parent, host) ? host : null;
      }
      __name18(getCorrectedTarget, "getCorrectedTarget");
      function correctTargets(parent, targets) {
        const correctedTargets = /* @__PURE__ */ new Map();
        for (const target of targets) {
          const correctedTarget = getCorrectedTarget(parent, target);
          if (correctedTarget) {
            correctedTargets.set(target, correctedTarget);
          } else if (IS_DEVELOPMENT) {
            console.error("aria-hidden", target, "in not contained inside", parent, ". Doing nothing");
          }
        }
        return correctedTargets;
      }
      __name18(correctTargets, "correctTargets");
      function applyAttributeToOthers(originalTargets, parentNode, markerName, controlAttribute) {
        const targets = correctTargets(parentNode, originalTargets);
        const markerCounter = markerMap.get(markerName) ?? /* @__PURE__ */ new WeakMap();
        markerMap.set(markerName, markerCounter);
        const hiddenNodes = /* @__PURE__ */ new Set();
        const visibleAncestors = /* @__PURE__ */ new WeakSet();
        const keptTargets = new Map(targets);
        for (const target of querySelectorAll(parentNode, EXCLUDED_SELECTOR)) {
          keptTargets.set(target, target);
        }
        const shadowRoots = /* @__PURE__ */ new Set();
        for (const [target, correctedTarget] of targets) {
          if (correctedTarget === target) {
            continue;
          }
          visibleAncestors.add(correctedTarget);
          const shadowRoot = getContainingShadowRoot(target);
          if (shadowRoot && !isInsideKeptElement(correctedTarget)) {
            shadowRoots.add(shadowRoot);
            keepExcludedElementsInShadowRoot(shadowRoot);
          }
        }
        let elementsToKeep = /* @__PURE__ */ new Set();
        let elementsToStop = /* @__PURE__ */ new Set();
        let isReleased = false;
        hideOutsideKeptTargets(parentNode, keptTargets.values());
        for (const shadowRoot of shadowRoots) {
          hideInsideShadowRoot(shadowRoot);
        }
        lockCount++;
        addEventListener(parentNode, EXCLUDED_ELEMENT_MOUNT_EVENT, handleExcludedElementMount);
        addEventListener(parentNode, EXCLUDED_ELEMENT_UNMOUNT_EVENT, handleExcludedElementUnmount);
        const undo = /* @__PURE__ */ __name18(() => {
          isReleased = true;
          removeEventListener(parentNode, EXCLUDED_ELEMENT_MOUNT_EVENT, handleExcludedElementMount);
          removeEventListener(parentNode, EXCLUDED_ELEMENT_UNMOUNT_EVENT, handleExcludedElementUnmount);
          for (const node of hiddenNodes) {
            unhideNode(node);
          }
          lockCount--;
          if (!lockCount) {
            counterMap = /* @__PURE__ */ new WeakMap();
            uncontrolledNodes = /* @__PURE__ */ new WeakMap();
            markerMap.clear();
          }
        }, "undo");
        return Object.assign(undo, {
          keep(element) {
            if (!isReleased) {
              keepAddedElement(element);
            }
            return () => releaseRemovedElement(element);
          }
        });
        function hideOutsideKeptTargets(root, targetsToKeep) {
          elementsToKeep = /* @__PURE__ */ new Set();
          elementsToStop = new Set(keptTargets.keys());
          for (const target of targetsToKeep) {
            keep(target);
          }
          deep(root);
          elementsToKeep.clear();
          elementsToStop.clear();
        }
        __name18(hideOutsideKeptTargets, "hideOutsideKeptTargets");
        function keepExcludedElementsInShadowRoot(shadowRoot) {
          visibleAncestors.add(shadowRoot.host);
          for (const element of querySelectorAll(shadowRoot, EXCLUDED_SELECTOR)) {
            if (!keptTargets.has(element)) {
              keptTargets.set(element, shadowRoot.host);
            }
          }
        }
        __name18(keepExcludedElementsInShadowRoot, "keepExcludedElementsInShadowRoot");
        function hideInsideShadowRoot(shadowRoot) {
          const targetsInShadowRoot = getRenderingSlots(shadowRoot);
          for (const target of keptTargets.keys()) {
            if (contains(shadowRoot, target)) {
              targetsInShadowRoot.push(target);
            }
          }
          hideOutsideKeptTargets(shadowRoot, targetsInShadowRoot);
        }
        __name18(hideInsideShadowRoot, "hideInsideShadowRoot");
        function containsRenderingSlot(shadowRoot, node) {
          return shadowRoot !== null && contains(shadowRoot, node) && getRenderingSlots(node).length > 0;
        }
        __name18(containsRenderingSlot, "containsRenderingSlot");
        function isInsideKeptElement(node) {
          for (const target of keptTargets.keys()) {
            if (contains(target, node)) {
              return true;
            }
          }
          return false;
        }
        __name18(isInsideKeptElement, "isInsideKeptElement");
        function hideNode(node) {
          const attr = getAttribute(node, controlAttribute);
          const alreadyHidden = controlAttribute === "inert" ? attr !== null : attr !== null && attr !== "false";
          const counterValue = (counterMap.get(node) || 0) + 1;
          const markerValue = (markerCounter.get(node) || 0) + 1;
          counterMap.set(node, counterValue);
          markerCounter.set(node, markerValue);
          hiddenNodes.add(node);
          if (counterValue === 1 && alreadyHidden) {
            uncontrolledNodes.set(node, true);
          }
          if (markerValue === 1) {
            setAttribute(node, markerName, "true");
          }
          if (!alreadyHidden) {
            setAttribute(node, controlAttribute, "true");
          }
        }
        __name18(hideNode, "hideNode");
        function unhideNode(node) {
          const counterValue = counterMap.get(node) - 1;
          const markerValue = markerCounter.get(node) - 1;
          counterMap.set(node, counterValue);
          markerCounter.set(node, markerValue);
          hiddenNodes.delete(node);
          if (!counterValue) {
            if (!uncontrolledNodes.has(node)) {
              removeAttribute(node, controlAttribute);
            }
            uncontrolledNodes.delete(node);
          }
          if (!markerValue) {
            removeAttribute(node, markerName);
          }
        }
        __name18(unhideNode, "unhideNode");
        function containsKeptTarget(node) {
          for (const [target, correctedTarget] of keptTargets) {
            if (contains(node, target) || correctedTarget !== target && contains(node, correctedTarget)) {
              return true;
            }
          }
          return false;
        }
        __name18(containsKeptTarget, "containsKeptTarget");
        function handleExcludedElementMount(event) {
          keepAddedElement(getEventTarget(event));
        }
        __name18(handleExcludedElementMount, "handleExcludedElementMount");
        function handleExcludedElementUnmount(event) {
          releaseRemovedElement(getEventTarget(event));
        }
        __name18(handleExcludedElementUnmount, "handleExcludedElementUnmount");
        function keepAddedElement(element) {
          if (keptTargets.has(element)) {
            return;
          }
          const correctedTarget = getCorrectedTarget(parentNode, element);
          if (!correctedTarget) {
            return;
          }
          let hiddenAncestor = null;
          let isInsideVisibleAncestor = false;
          let node = element;
          while (node) {
            if (hiddenNodes.has(node)) {
              hiddenAncestor = node;
              break;
            }
            if (visibleAncestors.has(node)) {
              isInsideVisibleAncestor = true;
            }
            node = getParentElementInside(node);
          }
          if (!hiddenAncestor && !isInsideVisibleAncestor) {
            return;
          }
          keptTargets.set(element, correctedTarget);
          if (correctedTarget !== element) {
            visibleAncestors.add(correctedTarget);
          }
          if (!hiddenAncestor) {
            return;
          }
          unhideNode(hiddenAncestor);
          if (contains(hiddenAncestor, element)) {
            const isInsideShadowRoot = getContainingShadowRoot(hiddenAncestor) !== null;
            hideOutsideKeptTargets(hiddenAncestor, [
              element,
              ...isInsideShadowRoot ? getRenderingSlots(hiddenAncestor) : []
            ]);
            return;
          }
          const shadowRoot = getContainingShadowRoot(element);
          if (shadowRoot) {
            keepExcludedElementsInShadowRoot(shadowRoot);
          }
          hideOutsideKeptTargets(hiddenAncestor, [correctedTarget]);
          if (shadowRoot) {
            hideInsideShadowRoot(shadowRoot);
          }
        }
        __name18(keepAddedElement, "keepAddedElement");
        function releaseRemovedElement(element) {
          const correctedTarget = keptTargets.get(element);
          if (!correctedTarget) {
            return;
          }
          const ancestors = [];
          let ancestor = getParentElementInside(element);
          while (ancestor) {
            ancestors.push(ancestor);
            ancestor = getParentElementInside(ancestor);
          }
          const shadowRoot = correctedTarget === element ? null : getContainingShadowRoot(element);
          queueMicrotask(() => {
            if (isReleased || isConnected(element)) {
              return;
            }
            keptTargets.delete(element);
            for (const [target, correctedTarget2] of keptTargets) {
              if (correctedTarget2 !== target && !isConnected(target)) {
                keptTargets.delete(target);
              }
            }
            let nodeToHide = null;
            for (const ancestor2 of ancestors) {
              if (!isConnected(ancestor2)) {
                continue;
              }
              if (containsKeptTarget(ancestor2) || isInsideKeptElement(ancestor2)) {
                break;
              }
              if (visibleAncestors.has(ancestor2) && !containsRenderingSlot(shadowRoot, ancestor2)) {
                nodeToHide = ancestor2;
              }
            }
            if (!nodeToHide) {
              return;
            }
            const isShadowRootHidden = shadowRoot !== null && contains(nodeToHide, correctedTarget);
            for (const node of hiddenNodes) {
              if (contains(nodeToHide, node) || isShadowRootHidden && contains(shadowRoot, node)) {
                unhideNode(node);
              }
            }
            hideNode(nodeToHide);
          });
        }
        __name18(releaseRemovedElement, "releaseRemovedElement");
        function getParentElementInside(node) {
          return getParentNode(node) === parentNode ? null : getComposedParentElement(node);
        }
        __name18(getParentElementInside, "getParentElementInside");
        function keep(el) {
          if (!el || elementsToKeep.has(el)) {
            return;
          }
          elementsToKeep.add(el);
          keep(getParentNode(el));
        }
        __name18(keep, "keep");
        function deep(parent) {
          if (!parent || elementsToStop.has(parent)) {
            return;
          }
          visibleAncestors.add(parent);
          for (let node = getFirstElementChild(parent); node !== null; node = getNextElementSibling(node)) {
            if (SKIPPED_ELEMENTS.has(getLocalName(node))) {
              continue;
            }
            if (elementsToKeep.has(node)) {
              deep(node);
            } else {
              try {
                hideNode(node);
              } catch (e) {
                if (IS_DEVELOPMENT) {
                  console.error("aria-hidden: cannot operate on ", node, e);
                }
              }
            }
          }
        }
        __name18(deep, "deep");
      }
      __name18(applyAttributeToOthers, "applyAttributeToOthers");
      function hideOthers(originalTargets, parentNode, markerName = "data-aria-hidden") {
        return applyAttributeToOthers(originalTargets, parentNode, markerName, "aria-hidden");
      }
      __name18(hideOthers, "hideOthers");
      function inertOthers(originalTargets, parentNode, markerName = "data-inert-ed") {
        return applyAttributeToOthers(originalTargets, parentNode, markerName, "inert");
      }
      __name18(inertOthers, "inertOthers");
      function supportsInert() {
        return typeof HTMLElement !== "undefined" && HTMLElement.prototype.hasOwnProperty("inert");
      }
      __name18(supportsInert, "supportsInert");
      function suppressOthers(originalTargets, parentNode, markerName = "data-suppressed") {
        return (supportsInert() ? inertOthers : hideOthers)(originalTargets, parentNode, markerName);
      }
      __name18(suppressOthers, "suppressOthers");

      // node_modules/.pnpm/@radix-ui+react-dialog@1.3.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@_ae1cda19edeedb429e6d1591bf0339e3/node_modules/@radix-ui/react-dialog/dist/index.mjs
      var import_jsx_runtime6 = require("react/jsx-runtime");
      var __defProp20 = Object.defineProperty;
      var __name19 = (target, value) => __defProp20(target, "name", { value, configurable: true });
      var DIALOG_NAME = "Dialog";
      var [createDialogContext, createDialogScope] = createContextScope(DIALOG_NAME);
      var [DialogProvider, useDialogContext] = createDialogContext(DIALOG_NAME);
      var Dialog = /* @__PURE__ */ __name19((props) => {
        const {
          __scopeDialog,
          children,
          open: openProp,
          defaultOpen,
          onOpenChange,
          modal = true
        } = props;
        const triggerRef = React25.useRef(null);
        const contentRef = React25.useRef(null);
        const { nodes: branchNodes, registry: branchRegistry } = useFocusScopeBranchRegistry();
        const [open, setOpen] = useControllableState({
          prop: openProp,
          defaultProp: defaultOpen ?? false,
          onChange: onOpenChange,
          caller: DIALOG_NAME
        });
        const defaultTitleId = useId();
        const defaultContentId = useId();
        const [titleId, setTitleId] = React25.useState(defaultTitleId);
        const [contentId, setContentId] = React25.useState(defaultContentId);
        const [descriptionIds, setDescriptionIds] = React25.useState(() => /* @__PURE__ */ new Set());
        const [titleCount, setTitleCount] = React25.useState(0);
        if (IS_DEVELOPMENT) {
          const hasMultipleTitles = titleCount > 1;
          React25.useEffect(() => {
            warning(
              !hasMultipleTitles,
              "Dialog has multiple titles. This is not supported and will lead to accessibility issues."
            );
          }, [hasMultipleTitles]);
        }
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          DialogProvider,
          {
            scope: __scopeDialog,
            triggerRef,
            contentRef,
            contentId: contentId || defaultContentId,
            setContentId,
            titleId: titleId || defaultTitleId,
            setTitleId,
            descriptionIds,
            setDescriptionIds,
            titlePresent: titleCount > 0,
            descriptionPresent: descriptionIds.size > 0,
            setTitleCount,
            open,
            onOpenChange: setOpen,
            onOpenToggle: React25.useCallback(() => setOpen((prevOpen) => !prevOpen), [setOpen]),
            modal,
            branchNodes,
            branchRegistry,
            children
          }
        );
      }, "Dialog");
      var TRIGGER_NAME = "DialogTrigger";
      var DialogTrigger = /* @__PURE__ */ React25.forwardRef(
        /* @__PURE__ */ __name19(function DialogTrigger2(props, forwardedRef) {
          const { __scopeDialog, ...triggerProps } = props;
          const context = useDialogContext(TRIGGER_NAME, __scopeDialog);
          const composedTriggerRef = useComposedRefs(forwardedRef, context.triggerRef);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            Primitive.button,
            {
              type: "button",
              "aria-haspopup": "dialog",
              "aria-expanded": context.open,
              "aria-controls": context.open ? context.contentId : void 0,
              "data-state": getState(context.open),
              ...triggerProps,
              ref: composedTriggerRef,
              onClick: composeEventHandlers(props.onClick, context.onOpenToggle)
            }
          );
        }, "DialogTrigger")
      );
      var PORTAL_NAME = "DialogPortal";
      var [PortalProvider, usePortalContext] = createDialogContext(PORTAL_NAME, {
        forceMount: void 0
      });
      var DialogPortal = /* @__PURE__ */ __name19((props) => {
        const { __scopeDialog, forceMount, children, container } = props;
        const context = useDialogContext(PORTAL_NAME, __scopeDialog);
        return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(PortalProvider, { scope: __scopeDialog, forceMount, children: React25.Children.map(children, (child) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Presence, { present: forceMount || context.open, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Portal, { asChild: true, container, children: child }) })) });
      }, "DialogPortal");
      var OVERLAY_NAME = "DialogOverlay";
      var DialogOverlay = /* @__PURE__ */ React25.forwardRef(
        /* @__PURE__ */ __name19(function DialogOverlay2(props, forwardedRef) {
          const portalContext = usePortalContext(OVERLAY_NAME, props.__scopeDialog);
          const { forceMount = portalContext.forceMount, ...overlayProps } = props;
          const context = useDialogContext(OVERLAY_NAME, props.__scopeDialog);
          return context.modal ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Presence, { present: forceMount || context.open, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DialogOverlayImpl, { ...overlayProps, ref: forwardedRef }) }) : null;
        }, "DialogOverlay")
      );
      var Slot = createSlot("DialogOverlay.RemoveScroll");
      var DialogOverlayImpl = /* @__PURE__ */ React25.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name19(function DialogOverlayImpl2(props, forwardedRef) {
          const { __scopeDialog, ...overlayProps } = props;
          const context = useDialogContext(OVERLAY_NAME, __scopeDialog);
          const registerDismissableSurface = useDismissableLayerSurface();
          const composedRefs = useComposedRefs(forwardedRef, registerDismissableSurface);
          return (
            // Make sure `Content` is scrollable even when it doesn't live inside
            // `RemoveScroll` (eg. when `Overlay` and `Content` are siblings). Nested
            // layers are registered as branches and added as shards so they remain
            // scrollable too. See https://github.com/radix-ui/primitives/issues/3423
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
              Combination_default,
              {
                as: Slot,
                allowPinchZoom: true,
                shards: React25.useMemo(
                  () => [context.contentRef, ...context.branchNodes.map((node) => ({ current: node }))],
                  [context.contentRef, context.branchNodes]
                ),
                children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  Primitive.div,
                  {
                    "data-state": getState(context.open),
                    ...overlayProps,
                    ref: composedRefs,
                    style: { pointerEvents: "auto", ...overlayProps.style }
                  }
                )
              }
            )
          );
        }, "DialogOverlayImpl")
      );
      var CONTENT_NAME = "DialogContent";
      var DialogContent = /* @__PURE__ */ React25.forwardRef(
        /* @__PURE__ */ __name19(function DialogContent2(props, forwardedRef) {
          const portalContext = usePortalContext(CONTENT_NAME, props.__scopeDialog);
          const { forceMount = portalContext.forceMount, ...contentProps } = props;
          const context = useDialogContext(CONTENT_NAME, props.__scopeDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Presence, { present: forceMount || context.open, children: context.modal ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DialogContentModal, { ...contentProps, ref: forwardedRef }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(DialogContentNonModal, { ...contentProps, ref: forwardedRef }) });
        }, "DialogContent")
      );
      var DialogContentModal = /* @__PURE__ */ React25.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name19(function DialogContentModal2(props, forwardedRef) {
          const context = useDialogContext(CONTENT_NAME, props.__scopeDialog);
          const contentRef = React25.useRef(null);
          const composedRefs = useComposedRefs(forwardedRef, context.contentRef, contentRef);
          const portalRegistry = usePortalRegistry();
          React25.useEffect(() => {
            const content = contentRef.current;
            if (content) {
              const ownerDocument = content.ownerDocument;
              const portalledElements = [...portalRegistry.elements].filter(
                (element) => element.ownerDocument === ownerDocument
              );
              const hiddenOthers = hideOthers(
                /* @__PURE__ */ new Set([content, ...portalledElements]),
                ownerDocument.body
              );
              const unsubscribe = portalRegistry.subscribe((element) => {
                if (element.ownerDocument === ownerDocument) {
                  return hiddenOthers.keep(element);
                }
              });
              return () => {
                unsubscribe();
                hiddenOthers();
              };
            }
          }, [portalRegistry]);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(PortalRegistryProvider, { registry: portalRegistry, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            DialogContentImpl,
            {
              ...props,
              ref: composedRefs,
              trapFocus: context.open,
              disableOutsidePointerEvents: context.open,
              onCloseAutoFocus: composeEventHandlers(props.onCloseAutoFocus, (event) => {
                event.preventDefault();
                context.triggerRef.current?.focus();
              }),
              onPointerDownOutside: composeEventHandlers(props.onPointerDownOutside, (event) => {
                const originalEvent = event.detail.originalEvent;
                const ctrlLeftClick = originalEvent.button === 0 && originalEvent.ctrlKey === true;
                const isRightClick = originalEvent.button === 2 || ctrlLeftClick;
                if (isRightClick) event.preventDefault();
              }),
              onFocusOutside: composeEventHandlers(
                props.onFocusOutside,
                (event) => event.preventDefault()
              )
            }
          ) });
        }, "DialogContentModal")
      );
      var DialogContentNonModal = /* @__PURE__ */ React25.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name19(function DialogContentNonModal2(props, forwardedRef) {
          const context = useDialogContext(CONTENT_NAME, props.__scopeDialog);
          const hasInteractedOutsideRef = React25.useRef(false);
          const hasPointerDownOutsideRef = React25.useRef(false);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            DialogContentImpl,
            {
              ...props,
              ref: forwardedRef,
              trapFocus: false,
              disableOutsidePointerEvents: false,
              onCloseAutoFocus: (event) => {
                props.onCloseAutoFocus?.(event);
                if (!event.defaultPrevented) {
                  if (!hasInteractedOutsideRef.current) context.triggerRef.current?.focus();
                  event.preventDefault();
                }
                hasInteractedOutsideRef.current = false;
                hasPointerDownOutsideRef.current = false;
              },
              onInteractOutside: (event) => {
                props.onInteractOutside?.(event);
                if (!event.defaultPrevented) {
                  hasInteractedOutsideRef.current = true;
                  if (event.detail.originalEvent.type === "pointerdown") {
                    hasPointerDownOutsideRef.current = true;
                  }
                }
                const target = event.target;
                const targetIsTrigger = context.triggerRef.current?.contains(target);
                if (targetIsTrigger) event.preventDefault();
                if (event.detail.originalEvent.type === "focusin" && hasPointerDownOutsideRef.current) {
                  event.preventDefault();
                }
              }
            }
          );
        }, "DialogContentNonModal")
      );
      var DialogContentImpl = /* @__PURE__ */ React25.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name19(function DialogContentImpl2(props, forwardedRef) {
          const {
            __scopeDialog,
            trapFocus,
            onOpenAutoFocus,
            onCloseAutoFocus,
            "aria-describedby": ariaDescribedby,
            children,
            id: idProp,
            ...contentProps
          } = props;
          const context = useDialogContext(CONTENT_NAME, __scopeDialog);
          useFocusGuards();
          const { setContentId } = context;
          useLayoutEffect2(() => {
            setContentId(toValidId(idProp) || void 0);
            return () => setContentId(void 0);
          }, [idProp, setContentId]);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(FocusScopeBranchProvider, { registry: context.branchRegistry, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            FocusScope,
            {
              asChild: true,
              loop: true,
              trapped: trapFocus,
              branches: context.branchNodes,
              onMountAutoFocus: onOpenAutoFocus,
              onUnmountAutoFocus: onCloseAutoFocus,
              children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                DismissableLayer,
                {
                  role: "dialog",
                  id: context.contentId,
                  "aria-labelledby": context.titlePresent ? context.titleId : void 0,
                  "aria-describedby": context.descriptionPresent ? concatAriaDescribedby2(ariaDescribedby, ...context.descriptionIds) : ariaDescribedby,
                  "data-state": getState(context.open),
                  ...contentProps,
                  ref: forwardedRef,
                  deferPointerDownOutside: true,
                  onDismiss: () => context.onOpenChange(false),
                  children
                }
              )
            }
          ) });
        }, "DialogContentImpl")
      );
      var DialogTitle = /* @__PURE__ */ React25.forwardRef(
        /* @__PURE__ */ __name19(function DialogTitle2(props, forwardedRef) {
          const { __scopeDialog, id: idProp, ...titleProps } = props;
          const context = useDialogContext("DialogTitle", __scopeDialog);
          const { setTitleCount, setTitleId } = context;
          useLayoutEffect2(() => {
            setTitleCount((count3) => count3 + 1);
            return () => setTitleCount((count3) => count3 - 1);
          }, [setTitleCount]);
          useLayoutEffect2(() => {
            setTitleId(toValidId(idProp) || void 0);
            return () => setTitleId(void 0);
          }, [idProp, setTitleId]);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Primitive.h2, { id: context.titleId, ...titleProps, ref: forwardedRef });
        }, "DialogTitle")
      );
      var DialogDescription = /* @__PURE__ */ React25.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name19(function DialogDescription2(props, forwardedRef) {
          const { __scopeDialog, id: idProp, ...descriptionProps } = props;
          const context = useDialogContext("DialogDescription", __scopeDialog);
          const { setDescriptionIds } = context;
          const generatedId = useId();
          const id = toValidId(idProp) || generatedId;
          useLayoutEffect2(() => {
            setDescriptionIds((descriptionIds) => {
              if (descriptionIds.has(id)) {
                return descriptionIds;
              }
              const newDescriptionIds = new Set(descriptionIds);
              newDescriptionIds.add(id);
              return newDescriptionIds;
            });
            return () => {
              setDescriptionIds((descriptionIds) => {
                const newDescriptionIds = new Set(descriptionIds);
                newDescriptionIds.delete(id);
                return newDescriptionIds.size === descriptionIds.size ? descriptionIds : newDescriptionIds;
              });
            };
          }, [setDescriptionIds, id]);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Primitive.p, { id, ...descriptionProps, ref: forwardedRef });
        }, "DialogDescription")
      );
      var CLOSE_NAME = "DialogClose";
      var DialogClose = /* @__PURE__ */ React25.forwardRef(
        /* @__PURE__ */ __name19(function DialogClose2(props, forwardedRef) {
          const { __scopeDialog, ...closeProps } = props;
          const context = useDialogContext(CLOSE_NAME, __scopeDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
            Primitive.button,
            {
              type: "button",
              ...closeProps,
              ref: forwardedRef,
              onClick: composeEventHandlers(props.onClick, () => context.onOpenChange(false))
            }
          );
        }, "DialogClose")
      );
      var WarningProvider = /* @__PURE__ */ __name19((props) => {
        return props.children;
      }, "WarningProvider");
      function concatAriaDescribedby2(...values) {
        const ids = /* @__PURE__ */ new Set();
        for (const value of values) {
          if (typeof value !== "string") {
            continue;
          }
          for (const id of value.trim().split(/\s+/)) {
            if (id) {
              ids.add(id);
            }
          }
        }
        return ids.size > 0 ? Array.from(ids).join(" ") : void 0;
      }
      __name19(concatAriaDescribedby2, "concatAriaDescribedby");
      function getState(open) {
        return open ? "open" : "closed";
      }
      __name19(getState, "getState");
      function toValidId(value) {
        if (typeof value === "number") {
          return String(value);
        }
        return value;
      }
      __name19(toValidId, "toValidId");

      // node_modules/.pnpm/@radix-ui+react-alert-dialog@1.2.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+_06c3fc2246b68cbfb0f3ed54cb01c850/node_modules/@radix-ui/react-alert-dialog/dist/index.mjs
      var import_jsx_runtime7 = require("react/jsx-runtime");
      var __defProp21 = Object.defineProperty;
      var __name20 = (target, value) => __defProp21(target, "name", { value, configurable: true });
      var ROOT_NAME = "AlertDialog";
      var [createAlertDialogContext, createAlertDialogScope] = createContextScope(ROOT_NAME, [
        createDialogScope
      ]);
      var useDialogScope = createDialogScope();
      var AlertDialog = /* @__PURE__ */ __name20((props) => {
        const { __scopeAlertDialog, ...alertDialogProps } = props;
        const dialogScope = useDialogScope(__scopeAlertDialog);
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Dialog, { ...dialogScope, ...alertDialogProps, modal: true });
      }, "AlertDialog");
      var AlertDialogTrigger = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogTrigger2(props, forwardedRef) {
          const { __scopeAlertDialog, ...triggerProps } = props;
          const dialogScope = useDialogScope(__scopeAlertDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogTrigger, { ...dialogScope, ...triggerProps, ref: forwardedRef });
        }, "AlertDialogTrigger")
      );
      var AlertDialogPortal = /* @__PURE__ */ __name20((props) => {
        const { __scopeAlertDialog, ...portalProps } = props;
        const dialogScope = useDialogScope(__scopeAlertDialog);
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogPortal, { ...dialogScope, ...portalProps });
      }, "AlertDialogPortal");
      var AlertDialogOverlay = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogOverlay2(props, forwardedRef) {
          const { __scopeAlertDialog, ...overlayProps } = props;
          const dialogScope = useDialogScope(__scopeAlertDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogOverlay, { ...dialogScope, ...overlayProps, ref: forwardedRef });
        }, "AlertDialogOverlay")
      );
      var CONTENT_NAME2 = "AlertDialogContent";
      var [AlertDialogContentProvider, useAlertDialogContentContext] = createAlertDialogContext(CONTENT_NAME2);
      var AlertDialogContent = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogContent2(props, forwardedRef) {
          const { __scopeAlertDialog, children, ...contentProps } = props;
          const dialogScope = useDialogScope(__scopeAlertDialog);
          const contentRef = React26.useRef(null);
          const composedRefs = useComposedRefs(forwardedRef, contentRef);
          const cancelRef = React26.useRef(null);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(AlertDialogContentProvider, { scope: __scopeAlertDialog, cancelRef, children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
            DialogContent,
            {
              role: "alertdialog",
              ...dialogScope,
              ...contentProps,
              ref: composedRefs,
              onOpenAutoFocus: composeEventHandlers(contentProps.onOpenAutoFocus, (event) => {
                event.preventDefault();
                cancelRef.current?.focus({ preventScroll: true });
              }),
              onPointerDownOutside: (event) => event.preventDefault(),
              onInteractOutside: (event) => event.preventDefault(),
              children
            }
          ) });
        }, "AlertDialogContent")
      );
      var AlertDialogTitle = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogTitle2(props, forwardedRef) {
          const { __scopeAlertDialog, ...titleProps } = props;
          const dialogScope = useDialogScope(__scopeAlertDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogTitle, { ...dialogScope, ...titleProps, ref: forwardedRef });
        }, "AlertDialogTitle")
      );
      var AlertDialogDescription = React26.forwardRef(/* @__PURE__ */ __name20(function AlertDialogDescription2(props, forwardedRef) {
        const { __scopeAlertDialog, ...descriptionProps } = props;
        const dialogScope = useDialogScope(__scopeAlertDialog);
        return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogDescription, { ...dialogScope, ...descriptionProps, ref: forwardedRef });
      }, "AlertDialogDescription"));
      var AlertDialogAction = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogAction2(props, forwardedRef) {
          const { __scopeAlertDialog, ...actionProps } = props;
          const dialogScope = useDialogScope(__scopeAlertDialog);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogClose, { ...dialogScope, ...actionProps, ref: forwardedRef });
        }, "AlertDialogAction")
      );
      var CANCEL_NAME = "AlertDialogCancel";
      var AlertDialogCancel = React26.forwardRef(
        /* @__PURE__ */ __name20(function AlertDialogCancel2(props, forwardedRef) {
          const { __scopeAlertDialog, ...cancelProps } = props;
          const { cancelRef } = useAlertDialogContentContext(CANCEL_NAME, __scopeAlertDialog);
          const dialogScope = useDialogScope(__scopeAlertDialog);
          const ref = useComposedRefs(forwardedRef, cancelRef);
          return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(DialogClose, { ...dialogScope, ...cancelProps, ref });
        }, "AlertDialogCancel")
      );

      // node_modules/.pnpm/radix-ui@1.9.1_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@19.3.4_react-d_5feadee60fcdad73f14c2ca0ad61af24/node_modules/radix-ui/dist/dialog.mjs
      var dialog_exports = {};
      __export(dialog_exports, {
        Close: () => DialogClose,
        Content: () => DialogContent,
        Description: () => DialogDescription,
        Dialog: () => Dialog,
        DialogClose: () => DialogClose,
        DialogContent: () => DialogContent,
        DialogDescription: () => DialogDescription,
        DialogOverlay: () => DialogOverlay,
        DialogPortal: () => DialogPortal,
        DialogTitle: () => DialogTitle,
        DialogTrigger: () => DialogTrigger,
        Overlay: () => DialogOverlay,
        Portal: () => DialogPortal,
        Root: () => Dialog,
        Title: () => DialogTitle,
        Trigger: () => DialogTrigger,
        WarningProvider: () => WarningProvider,
        createDialogScope: () => createDialogScope
      });

      // node_modules/.pnpm/@radix-ui+react-switch@1.4.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@_a3e24d2b3eaae842b332d998e37b84d2/node_modules/@radix-ui/react-switch/dist/index.mjs
      var React30 = __toESM(require("react"), 1);

      // node_modules/.pnpm/@radix-ui+react-use-is-hydrated@0.1.5_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-use-is-hydrated/dist/index.mjs
      var React27 = __toESM(require("react"), 1);
      var React28 = __toESM(require("react"), 1);
      var __defProp22 = Object.defineProperty;
      var __name21 = (target, value) => __defProp22(target, "name", { value, configurable: true });
      var _isHydrated = false;
      function useIsHydrated2() {
        const [isHydrated, setIsHydrated] = React28.useState(_isHydrated);
        React28.useEffect(() => {
          if (!_isHydrated) {
            _isHydrated = true;
            setIsHydrated(true);
          }
        }, []);
        return isHydrated;
      }
      __name21(useIsHydrated2, "useIsHydrated");
      var useReactSyncExternalStore = React27[" useSyncExternalStore ".trim().toString()];
      function subscribe2() {
        return () => {
        };
      }
      __name21(subscribe2, "subscribe");
      function useIsHydratedModern2() {
        return useReactSyncExternalStore(
          subscribe2,
          () => true,
          () => false
        );
      }
      __name21(useIsHydratedModern2, "useIsHydratedModern");
      var useIsHydrated22 = typeof useReactSyncExternalStore === "function" ? useIsHydratedModern2 : useIsHydrated2;

      // node_modules/.pnpm/@radix-ui+react-use-size@1.1.8_@types+react@19.3.4_react@19.3.1/node_modules/@radix-ui/react-use-size/dist/index.mjs
      var React29 = __toESM(require("react"), 1);
      var __defProp23 = Object.defineProperty;
      var __name22 = (target, value) => __defProp23(target, "name", { value, configurable: true });
      function useSize(element) {
        const [size, setSize] = React29.useState(void 0);
        useLayoutEffect2(() => {
          if (element) {
            const initialWidth = element.offsetWidth;
            const initialHeight = element.offsetHeight;
            setSize((previousSize) => {
              if (previousSize && previousSize.width === initialWidth && previousSize.height === initialHeight) {
                return previousSize;
              }
              return { width: initialWidth, height: initialHeight };
            });
            let lastWidth = initialWidth;
            let lastHeight = initialHeight;
            let rAF = 0;
            const resizeObserver = new ResizeObserver((entries) => {
              if (!Array.isArray(entries)) {
                return;
              }
              if (!entries.length) {
                return;
              }
              const entry = entries[0];
              window.cancelAnimationFrame(rAF);
              rAF = window.requestAnimationFrame(() => {
                let width;
                let height;
                if ("borderBoxSize" in entry) {
                  const borderSizeEntry = entry["borderBoxSize"];
                  const borderSize = Array.isArray(borderSizeEntry) ? borderSizeEntry[0] : borderSizeEntry;
                  width = borderSize["inlineSize"];
                  height = borderSize["blockSize"];
                } else {
                  width = element.offsetWidth;
                  height = element.offsetHeight;
                }
                if (width === lastWidth && height === lastHeight) {
                  return;
                }
                lastWidth = width;
                lastHeight = height;
                setSize({ width, height });
              });
            });
            resizeObserver.observe(element, { box: "border-box" });
            return () => {
              window.cancelAnimationFrame(rAF);
              resizeObserver.unobserve(element);
            };
          } else {
            setSize(void 0);
          }
        }, [element]);
        return size;
      }
      __name22(useSize, "useSize");

      // node_modules/.pnpm/@radix-ui+react-switch@1.4.6_@types+react-dom@19.3.0_@types+react@19.3.4__@types+react@_a3e24d2b3eaae842b332d998e37b84d2/node_modules/@radix-ui/react-switch/dist/index.mjs
      var import_jsx_runtime8 = require("react/jsx-runtime");
      var __defProp24 = Object.defineProperty;
      var __name23 = (target, value) => __defProp24(target, "name", { value, configurable: true });
      var SWITCH_NAME = "Switch";
      var [createSwitchContext, createSwitchScope] = createContextScope(SWITCH_NAME);
      var [SwitchProviderImpl, useSwitchContext] = createSwitchContext(SWITCH_NAME);
      function SwitchProvider(props) {
        const {
          __scopeSwitch,
          checked: checkedProp,
          children,
          defaultChecked,
          disabled,
          form,
          name,
          onCheckedChange,
          required,
          value = "on",
          // @ts-expect-error
          internal_do_not_use_render
        } = props;
        const [checked, setChecked] = useControllableState({
          prop: checkedProp,
          defaultProp: defaultChecked ?? false,
          onChange: onCheckedChange,
          caller: SWITCH_NAME
        });
        const [control, setControl] = React30.useState(null);
        const [bubbleInput, setBubbleInput] = React30.useState(null);
        const [userClick, setUserClick] = React30.useState(null);
        const isHydrated = useIsHydrated22();
        const isFormControl = control ? !!form || !!control.closest("form") : (
          // We set this to true by default so that events bubble to forms without JS (SSR)
          !isHydrated
        );
        const context = {
          checked,
          setChecked,
          disabled,
          control,
          setControl,
          name,
          form,
          value,
          userClick,
          onUserClick: setUserClick,
          required,
          defaultChecked,
          isFormControl,
          bubbleInput,
          setBubbleInput
        };
        return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SwitchProviderImpl, { scope: __scopeSwitch, ...context, children: isFunction3(internal_do_not_use_render) ? internal_do_not_use_render(context) : children });
      }
      __name23(SwitchProvider, "SwitchProvider");
      var TRIGGER_NAME2 = "SwitchTrigger";
      var SwitchTrigger = /* @__PURE__ */ React30.forwardRef(
        /* @__PURE__ */ __name23(function SwitchTrigger2({ __scopeSwitch, onClick, ...switchProps }, forwardedRef) {
          const {
            control,
            form,
            value,
            disabled,
            checked,
            required,
            setControl,
            setChecked,
            onUserClick,
            isFormControl,
            bubbleInput
          } = useSwitchContext(TRIGGER_NAME2, __scopeSwitch);
          const composedRefs = useComposedRefs(forwardedRef, setControl);
          const initialCheckedStateRef = React30.useRef(checked);
          React30.useEffect(() => {
            const associatedForm = form ? control?.ownerDocument.getElementById(form) : control?.form;
            if (associatedForm instanceof HTMLFormElement) {
              const reset = /* @__PURE__ */ __name23(() => setChecked(initialCheckedStateRef.current), "reset");
              associatedForm.addEventListener("reset", reset);
              return () => associatedForm.removeEventListener("reset", reset);
            }
          }, [control, form, setChecked]);
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            Primitive.button,
            {
              type: "button",
              role: "switch",
              "aria-checked": checked,
              "aria-required": required,
              "data-state": getState2(checked),
              "data-disabled": disabled ? "" : void 0,
              disabled,
              value,
              ...switchProps,
              ref: composedRefs,
              onClick: composeEventHandlers(onClick, (event) => {
                const hasConsumerStoppedPropagation = event.isPropagationStopped();
                onUserClick({ requestedChecked: !checked, hasConsumerStoppedPropagation });
                setChecked((prevChecked) => !prevChecked);
                if (bubbleInput && isFormControl) {
                  if (!hasConsumerStoppedPropagation) {
                    event.stopPropagation();
                  }
                }
              })
            }
          );
        }, "SwitchTrigger")
      );
      var Switch = /* @__PURE__ */ React30.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name23(function Switch2(props, forwardedRef) {
          const {
            __scopeSwitch,
            name,
            checked,
            defaultChecked,
            required,
            disabled,
            value,
            onCheckedChange,
            form,
            ...switchProps
          } = props;
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            SwitchProvider,
            {
              __scopeSwitch,
              checked,
              defaultChecked,
              disabled,
              required,
              onCheckedChange,
              name,
              form,
              value,
              internal_do_not_use_render: ({ isFormControl }) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  SwitchTrigger,
                  {
                    ...switchProps,
                    ref: forwardedRef,
                    __scopeSwitch
                  }
                ),
                isFormControl && /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                  SwitchBubbleInput,
                  {
                    __scopeSwitch
                  }
                )
              ] })
            }
          );
        }, "Switch")
      );
      var BUBBLE_INPUT_NAME = "SwitchBubbleInput";
      var SwitchBubbleInput = /* @__PURE__ */ React30.forwardRef(
        // blank line to reduce diff noise
        /* @__PURE__ */ __name23(function SwitchBubbleInput2({ __scopeSwitch, onClick, ...props }, forwardedRef) {
          const {
            control,
            userClick,
            checked,
            defaultChecked,
            required,
            disabled,
            name,
            value,
            form,
            bubbleInput,
            setBubbleInput
          } = useSwitchContext(BUBBLE_INPUT_NAME, __scopeSwitch);
          const composedRefs = useComposedRefs(forwardedRef, setBubbleInput);
          const controlSize = useSize(control);
          const shouldStopClickPropagationRef = React30.useRef(false);
          const prevCheckedRef = React30.useRef(checked);
          const handledUserClickRef = React30.useRef(userClick);
          const pendingUserClickRef = React30.useRef(null);
          React30.useEffect(() => {
            const input = bubbleInput;
            if (!input) return;
            const inputProto = window.HTMLInputElement.prototype;
            const descriptor = Object.getOwnPropertyDescriptor(
              inputProto,
              "checked"
            );
            const setChecked = descriptor.set;
            if (!setChecked) {
              return;
            }
            const checkedChanged = prevCheckedRef.current !== checked;
            prevCheckedRef.current = checked;
            const isNewUserClick = userClick !== null && userClick !== handledUserClickRef.current;
            handledUserClickRef.current = userClick;
            if (isNewUserClick) {
              pendingUserClickRef.current = checkedChanged ? null : userClick;
              if (checkedChanged) {
                setChecked.call(input, checked);
              }
              input.dispatchEvent(
                new Event("click", { bubbles: !userClick.hasConsumerStoppedPropagation })
              );
            } else if (checkedChanged) {
              const pendingUserClick = pendingUserClickRef.current;
              pendingUserClickRef.current = null;
              const isPendingUserChange = pendingUserClick?.requestedChecked === checked;
              shouldStopClickPropagationRef.current = true;
              setChecked.call(input, checked);
              input.dispatchEvent(
                new Event("click", {
                  bubbles: !(isPendingUserChange && pendingUserClick.hasConsumerStoppedPropagation)
                })
              );
              shouldStopClickPropagationRef.current = false;
            }
          }, [bubbleInput, checked, userClick]);
          const defaultCheckedRef = React30.useRef(checked);
          return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            Primitive.input,
            {
              type: "checkbox",
              "aria-hidden": true,
              defaultChecked: defaultChecked ?? defaultCheckedRef.current,
              required,
              disabled,
              name,
              value,
              form,
              ...props,
              tabIndex: -1,
              ref: composedRefs,
              onClick: composeEventHandlers(onClick, (event) => {
                if (shouldStopClickPropagationRef.current) {
                  event.stopPropagation();
                }
              }),
              style: {
                ...props.style,
                ...controlSize,
                position: "absolute",
                pointerEvents: "none",
                opacity: 0,
                margin: 0,
                // We transform because the input is absolutely positioned but we have
                // rendered it **after** the button. This pulls it back to sit on top
                // of the button.
                transform: "translateX(-100%)"
              }
            }
          );
        }, "SwitchBubbleInput")
      );
      function isFunction3(value) {
        return typeof value === "function";
      }
      __name23(isFunction3, "isFunction");
      function getState2(checked) {
        return checked ? "checked" : "unchecked";
      }
      __name23(getState2, "getState");

      // src/client/ui-kit.tsx
      var import_jsx_runtime9 = require("react/jsx-runtime");
      var ROLE_TONES = ["#3B82F6", "#7C5CFF", "#F25F7A", "#D97706", "#0EA5A4", "#8B5CF6", "#EC4899"];
      function roleTone(role) {
        const name = role.name || "";
        let hash = 0;
        for (const char of name) hash = hash * 31 + char.codePointAt(0) >>> 0;
        return ROLE_TONES[hash % ROLE_TONES.length];
      }
      function roleInitial(role) {
        return Array.from(role.name.trim())[0] ?? "B";
      }
      function cx(...parts) {
        return parts.filter(Boolean).join(" ");
      }
      var SEGMENTED_CLASSES = {
        pill: { group: "cs-createModes", item: "cs-createMode", active: "cs-createMode--active", count: "cs-createModeCount" },
        compact: { group: "cs-recordFilters", item: "cs-recordFilter", active: "cs-recordFilter--active", count: "cs-recordCount" },
        tabs: { group: "cs-briefTabs", item: "cs-briefTab", active: "cs-briefTab--active" }
      };
      function createUiKit(React31) {
        const { useEffect: useEffect14, useId: useId2, useLayoutEffect: useLayoutEffect4, useRef: useRef15, useState: useState15 } = React31;
        function Icon({ name, size = 18 }) {
          const paths = ICON_PATHS[name] ?? ICON_PATHS.info;
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "svg",
            {
              width: size,
              height: size,
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.8",
              strokeLinecap: "round",
              strokeLinejoin: "round",
              "aria-hidden": "true",
              focusable: "false",
              style: { display: "block", flexShrink: 0 },
              children: paths.map((d, index) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("path", { d }, index))
            }
          );
        }
        function Spinner({ size = 14 }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-spinner", style: { width: size, height: size } });
        }
        function buttonVariantClass(variant) {
          return variant === "primary" ? "cs-btn--primary" : variant === "quiet" ? "cs-btn--subtle" : variant === "danger" ? "cs-btn--danger" : "";
        }
        function Button({
          variant = "secondary",
          size = "md",
          icon,
          iconAfter,
          iconSize,
          loading = false,
          loadingLabel,
          className,
          type = "button",
          disabled = false,
          children,
          ...rest
        }) {
          const variantClass = buttonVariantClass(variant);
          const resolvedIconSize = iconSize ?? (size === "sm" ? 13 : 15);
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            "button",
            {
              type,
              className: cx("cs-btn", variantClass, size === "sm" && "cs-btn--sm", className),
              disabled: disabled || loading,
              "aria-busy": loading || void 0,
              ...rest,
              children: [
                loading ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Spinner, { size: size === "sm" ? 13 : 14 }) : icon ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: icon, size: resolvedIconSize }) : null,
                loading && loadingLabel ? loadingLabel : children,
                !loading && iconAfter ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: iconAfter, size: resolvedIconSize }) : null
              ]
            }
          );
        }
        function ButtonLink({
          variant = "secondary",
          size = "md",
          icon,
          iconAfter,
          iconSize,
          className,
          children,
          ...rest
        }) {
          const resolvedIconSize = iconSize ?? (size === "sm" ? 13 : 15);
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("a", { className: cx("cs-btn", buttonVariantClass(variant), size === "sm" && "cs-btn--sm", className), ...rest, children: [
            icon ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: icon, size: resolvedIconSize }) : null,
            children,
            iconAfter ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: iconAfter, size: resolvedIconSize }) : null
          ] });
        }
        function IconButton({
          icon,
          label,
          title,
          tone = "default",
          iconSize = 14,
          className,
          type = "button",
          disabled = false,
          ...rest
        }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "button",
            {
              type,
              className: cx("cs-iconButton", tone === "danger" && "cs-iconButton--danger", className),
              "aria-label": label,
              title: title ?? label,
              disabled,
              ...rest,
              children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: icon, size: iconSize })
            }
          );
        }
        function Card({ as: Tag = "article", className, children, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Tag, { className: cx("cs-surface", className), ...rest, children });
        }
        function Badge({ tone = "neutral", children }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: `cs-badge cs-badge--${tone}`, children });
        }
        function Chip({ tone, small = false, dot = false, className, children, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            "span",
            {
              className: cx("cs-chip", small && "cs-chip--sm", className),
              style: tone ? { "--cs-tone": tone } : void 0,
              ...rest,
              children: [
                dot ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-chipIcon" }) : null,
                children
              ]
            }
          );
        }
        function ChannelChip({ channel, small = false }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Chip, { small, tone: channel.color, dot: true, children: channel.name });
        }
        function RoleAvatar({ role, size = "sm" }) {
          const modifier = size === "big" ? " cs-avatar--big" : size === "role" ? " cs-avatar--role" : "";
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "span",
            {
              className: `cs-avatar${modifier}`,
              style: { "--cs-tone": roleTone(role) },
              title: role.name,
              "aria-label": role.name,
              children: roleInitial(role)
            }
          );
        }
        function Switch3({ checked, onChange, label, disabled = false, className, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            Switch,
            {
              checked,
              onCheckedChange: (next) => onChange?.(next),
              className: cx("cs-switch", checked && "cs-switch--on", className),
              disabled,
              ...rest,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-switchTrack", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-switchThumb" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: label })
              ]
            }
          );
        }
        function PageHeading({ title, description, actions }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("header", { className: "cs-viewHead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-viewTitleRow", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "cs-viewTitleBlock", children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h1", { className: "cs-viewTitle", children: title }),
              description ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "cs-viewSub", children: description }) : null
            ] }) }),
            actions ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-headActions", children: actions }) : null
          ] });
        }
        function Field({ label, hint, children, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("label", { className: cx("cs-field", className), children: [
            label ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-fieldLabel", children: label }) : null,
            children,
            hint ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-fieldHint", children: hint }) : null
          ] });
        }
        function FieldGroup({ label, children, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cx("cs-field", className), children: [
            label ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-fieldLabel", children: label }) : null,
            children
          ] });
        }
        function FormGrid({ children, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: cx("cs-formGrid", className), children });
        }
        function TextInput({ className, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("input", { className: cx("cs-input", className), ...rest });
        }
        function TextArea({ className, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("textarea", { className: cx("cs-textarea", className), ...rest });
        }
        function Select({ className, children, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("select", { className: cx("cs-select", className), ...rest, children });
        }
        function MultiSelect({ ariaLabel, value = [], onChange, options: options2 = [], placeholder = "\u7531\u4E3B Bot \u9009\u62E9", disabled = false, className }) {
          const [open, setOpen] = useState15(false);
          const rootRef = useRef15(null);
          const triggerRef = useRef15(null);
          const listId = useId2();
          const selected = value ?? [];
          const chosen = options2.filter((option) => selected.includes(option.value));
          const summary = chosen.length ? chosen.map((option) => option.label).join("\u3001") : placeholder;
          useEffect14(() => {
            if (!open) return;
            function handleOutside(event) {
              if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
            }
            document.addEventListener("mousedown", handleOutside);
            document.addEventListener("touchstart", handleOutside);
            return () => {
              document.removeEventListener("mousedown", handleOutside);
              document.removeEventListener("touchstart", handleOutside);
            };
          }, [open]);
          useEffect14(() => {
            if (disabled) setOpen(false);
          }, [disabled]);
          function onKeyDown(event) {
            if (event.key === "Escape" && open) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
              if (triggerRef.current) triggerRef.current.focus();
            }
          }
          function toggle(id) {
            onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
          }
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { ref: rootRef, className: cx("cs-multiSelect", className), onKeyDown, children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
              "button",
              {
                type: "button",
                ref: triggerRef,
                className: "cs-multiSelectButton",
                "aria-label": ariaLabel,
                "aria-haspopup": "listbox",
                "aria-expanded": open,
                "aria-controls": listId,
                title: summary,
                disabled,
                onClick: () => setOpen((current) => !current),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-multiSelectValue", children: summary }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-multiSelectArrow", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: "chevronDown", size: 14 }) })
                ]
              }
            ),
            open ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-multiSelectMenu", id: listId, role: "listbox", "aria-label": ariaLabel, "aria-multiselectable": "true", children: options2.map((option) => {
              const active = selected.includes(option.value);
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                "button",
                {
                  type: "button",
                  className: cx("cs-multiSelectOption", active && "cs-multiSelectOption--active"),
                  role: "option",
                  "aria-selected": active,
                  onClick: () => toggle(option.value),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-multiSelectCheck", "aria-hidden": "true", children: active ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: "check", size: 13 }) : null }),
                    option.color ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-channelDot", style: { "--cs-tone": option.color }, "aria-hidden": "true" }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-multiSelectLabel", children: option.label })
                  ]
                },
                option.value
              );
            }) }) : null
          ] });
        }
        function FileInput({ label, inputRef, className, ...rest }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("input", { ref: inputRef, className: cx("cs-fileInput", className), "aria-label": label, ...rest });
        }
        function SegmentedControl({ ariaLabel, value, onChange, items, variant = "pill", className }) {
          const styles = SEGMENTED_CLASSES[variant];
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: cx(styles.group, className), role: "group", "aria-label": ariaLabel, children: items.map((item) => {
            const active = item.value === value;
            return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
              "button",
              {
                type: "button",
                className: cx(styles.item, active && styles.active),
                "aria-pressed": active,
                onClick: () => onChange(item.value),
                children: [
                  item.label,
                  styles.count && item.count !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: styles.count, children: item.count }) : null
                ]
              },
              item.value
            );
          }) });
        }
        function Notice({ tone = "warn", icon, action, children, className }) {
          const warn = tone === "warn";
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cx("cs-inlineNotice", warn && "cs-inlineNotice--warn", className), role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: icon ?? (warn ? "alert" : "info"), size: 15 }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children }),
            action ?? null
          ] });
        }
        function InlineError({ children, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: cx("cs-uploadError", className), role: "alert", children });
        }
        function InlineLoading({ label, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cx("cs-inlineLoading", className), role: "status", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Spinner, { size: 22 }),
            " ",
            label
          ] });
        }
        class RenderBoundary extends React31.Component {
          state = { error: null };
          static getDerivedStateFromError(error) {
            return { error };
          }
          componentDidUpdate(previous) {
            if (previous.resetKey !== this.props.resetKey && this.state.error) {
              this.setState({ error: null });
            }
          }
          render() {
            if (this.state.error) {
              return typeof this.props.fallback === "function" ? this.props.fallback(this.state.error, () => this.setState({ error: null })) : null;
            }
            return this.props.children;
          }
        }
        function ErrorBoundary({ children, fallback, resetKey }) {
          return React31.createElement(RenderBoundary, { fallback, resetKey }, children);
        }
        function EmptyState({ icon, title, description, inline = false, className, children }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: cx("cs-empty", inline && "cs-empty--inline", className), children: [
            icon ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-emptyIcon", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: icon, size: 22 }) }) : null,
            title ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-emptyTitle", children: title }) : null,
            description ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-emptyText", children: description }) : null,
            children
          ] });
        }
        function SectionHeader({ title, actions, className }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("header", { className: cx("cs-sectionHead", className), children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h2", { className: "cs-sectionTitle", children: title }),
            actions
          ] });
        }
        function Markdown({ text, className }) {
          const renderInline = (nodes, prefix) => nodes.map((node, index) => {
            const key = `${prefix}-${index}`;
            if (node.type === "text") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(React31.Fragment, { children: node.text }, key);
            if (node.type === "code") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("code", { children: node.text }, key);
            if (node.type === "strong") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { children: renderInline(node.children, key) }, key);
            if (node.type === "em") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("em", { children: renderInline(node.children, key) }, key);
            if (node.type === "del") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("del", { children: renderInline(node.children, key) }, key);
            if (node.type === "link") {
              return node.href ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("a", { href: node.href, target: "_blank", rel: "noopener noreferrer", children: renderInline(node.children, key) }, key) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-mdLinkText", children: renderInline(node.children, key) }, key);
            }
            return null;
          });
          const renderBlocks = (blocks2, prefix) => blocks2.map((block, index) => {
            const key = `${prefix}-${index}`;
            if (block.type === "heading") {
              const Heading = `h${Math.min(block.level + 1, 6)}`;
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Heading, { children: renderInline(block.inlines, key) }, key);
            }
            if (block.type === "code") {
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "cs-mdCode", children: [
                block.lang ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-mdCodeLang", children: block.lang }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("pre", { tabIndex: 0, "aria-label": block.lang ? `${block.lang} \u4EE3\u7801\u5757` : "\u4EE3\u7801\u5757", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("code", { children: block.code }) })
              ] }, key);
            }
            if (block.type === "list") {
              const items = block.items.map((item, itemIndex) => {
                const itemKey = `${key}-${itemIndex}`;
                if (item.checked !== null) {
                  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("li", { className: "cs-mdTask", "data-checked": item.checked ? "true" : "false", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "cs-mdCheck", "aria-hidden": "true" }),
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: renderInline(item.inlines, itemKey) })
                  ] }, itemKey);
                }
                return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("li", { children: renderInline(item.inlines, itemKey) }, itemKey);
              });
              return block.ordered ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ol", { start: block.start, children: items }, key) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("ul", { children: items }, key);
            }
            if (block.type === "blockquote") {
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("blockquote", { children: renderBlocks(block.children, key) }, key);
            }
            if (block.type === "table") {
              return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-mdTableWrap", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("table", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("tr", { children: block.head.map((cell, cellIndex) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("th", { scope: "col", style: { textAlign: block.align[cellIndex] ?? "left" }, children: renderInline(cell, `${key}-h-${cellIndex}`) }, cellIndex)) }) }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("tbody", { children: block.rows.map((row, rowIndex) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("tr", { children: row.map((cell, cellIndex) => /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("td", { style: { textAlign: block.align[cellIndex] ?? "left" }, children: renderInline(cell, `${key}-r-${rowIndex}-${cellIndex}`) }, cellIndex)) }, rowIndex)) })
              ] }) }, key);
            }
            if (block.type === "rule") return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("hr", {}, key);
            return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { children: renderInline(block.inlines ?? [], key) }, key);
          });
          const blocks = parseMarkdown(String(text ?? ""));
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: cx("cs-md", className), children: renderBlocks(blocks, "md") });
        }
        function ModalFrame({
          kind = "dialog",
          title,
          subtitle,
          description,
          onClose,
          children,
          footer,
          onSubmit,
          wide = false,
          initialFocusSelector,
          busy = false
        }) {
          const Part = kind === "alert" ? alert_dialog_exports : dialog_exports;
          const hostRef = useRef15(null);
          const contentRef = useRef15(null);
          const previousFocusRef = useRef15(null);
          const [container, setContainer] = useState15(null);
          const closeRef = useRef15(onClose);
          closeRef.current = onClose;
          const busyRef = useRef15(Boolean(busy));
          busyRef.current = Boolean(busy);
          useLayoutEffect4(() => {
            setContainer(hostRef.current);
          }, []);
          function onOpenAutoFocus(event) {
            if (previousFocusRef.current == null) {
              previousFocusRef.current = typeof document !== "undefined" ? document.activeElement : null;
            }
            if (initialFocusSelector) {
              const target = contentRef.current?.querySelector(initialFocusSelector);
              if (target && typeof target.focus === "function") {
                event.preventDefault();
                target.focus();
              }
            }
          }
          function onCloseAutoFocus(event) {
            event.preventDefault();
            const previous = previousFocusRef.current;
            if (previous && typeof previous.focus === "function" && previous.isConnected !== false) previous.focus();
          }
          const body = /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "cs-modalBody", children: [
              description ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Part.Description, { asChild: true, children: description }) : null,
              children
            ] }),
            footer ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-modalFoot", children: footer }) : null
          ] });
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { ref: hostRef, className: "cs-modalHost", style: { display: "contents" }, children: container ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Part.Root, { open: true, onOpenChange: (open) => {
            if (!open && !busyRef.current) closeRef.current?.();
          }, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Part.Portal, { container, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            Part.Overlay,
            {
              className: "cs-modalBackdrop",
              onMouseDown: (event) => {
                if (event.target === event.currentTarget && !busyRef.current) closeRef.current?.();
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                Part.Content,
                {
                  ref: contentRef,
                  className: cx("cs-modal", wide && "cs-modal--wide"),
                  role: "dialog",
                  "aria-modal": "true",
                  onOpenAutoFocus,
                  onCloseAutoFocus,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "cs-modalHead", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Part.Title, { asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-modalTitle", children: title }) }),
                        subtitle ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Part.Description, { asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-modalSubtitle", children: subtitle }) }) : null
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconButton, { icon: "close", label: "\u5173\u95ED", iconSize: 17, className: "cs-modalClose", onClick: onClose, disabled: busy })
                    ] }),
                    onSubmit ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                      "form",
                      {
                        className: "cs-modalForm",
                        onSubmit: (event) => {
                          event.preventDefault();
                          onSubmit(event);
                        },
                        children: body
                      }
                    ) : body
                  ]
                }
              )
            }
          ) }) }) : null });
        }
        function Modal(props) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ModalFrame, { kind: "dialog", ...props });
        }
        function Drawer({ title, onClose, children, footer }) {
          const hostRef = useRef15(null);
          const [container, setContainer] = useState15(null);
          const closeRef = useRef15(onClose);
          const previousFocusRef = useRef15(null);
          closeRef.current = onClose;
          useLayoutEffect4(() => {
            setContainer(hostRef.current);
          }, []);
          function onOpenAutoFocus() {
            if (previousFocusRef.current == null) {
              previousFocusRef.current = typeof document !== "undefined" ? document.activeElement : null;
            }
          }
          function onCloseAutoFocus(event) {
            event.preventDefault();
            const previous = previousFocusRef.current;
            if (previous && typeof previous.focus === "function" && previous.isConnected !== false) previous.focus();
          }
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { ref: hostRef, className: "cs-modalHost", style: { display: "contents" }, children: container ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Dialog, { open: true, onOpenChange: (open) => {
            if (!open) closeRef.current?.();
          }, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(DialogPortal, { container, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            DialogOverlay,
            {
              className: "cs-drawerBackdrop",
              onMouseDown: (event) => {
                if (event.target === event.currentTarget) closeRef.current?.();
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                DialogContent,
                {
                  className: "cs-drawer",
                  role: "dialog",
                  "aria-modal": "true",
                  onOpenAutoFocus,
                  onCloseAutoFocus,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "cs-drawerHead", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(DialogTitle, { asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-drawerTitle", children: title }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconButton, { icon: "close", label: "\u5173\u95ED", iconSize: 17, className: "cs-modalClose", onClick: onClose })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-drawerBody", children }),
                    footer ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "cs-drawerFoot", children: footer }) : null
                  ]
                }
              )
            }
          ) }) }) : null });
        }
        function ConfirmDialog({ title, message, confirmLabel = "\u786E\u8BA4\u5220\u9664", onCancel, onConfirm, busy = false, busyLabel = "\u5904\u7406\u4E2D\u2026" }) {
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            ModalFrame,
            {
              kind: "alert",
              title,
              description: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "cs-confirmText", children: message }),
              onClose: onCancel,
              busy,
              initialFocusSelector: "[data-cs-confirm-cancel]",
              footer: /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { "data-cs-confirm-cancel": "", onClick: onCancel, disabled: busy, children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { variant: "danger", onClick: onConfirm, loading: busy, loadingLabel: busyLabel, disabled: busy, children: confirmLabel })
              ] })
            }
          );
        }
        return {
          Icon,
          Spinner,
          Button,
          ButtonLink,
          IconButton,
          Card,
          Badge,
          Chip,
          ChannelChip,
          RoleAvatar,
          Switch: Switch3,
          PageHeading,
          Field,
          FieldGroup,
          FormGrid,
          TextInput,
          TextArea,
          Select,
          MultiSelect,
          FileInput,
          SegmentedControl,
          Notice,
          InlineError,
          InlineLoading,
          ErrorBoundary,
          EmptyState,
          SectionHeader,
          Modal,
          Drawer,
          Markdown,
          ConfirmDialog
        };
      }

      // src/client/core.tsx
      function stableFilesOf(skill) {
        return skill.versions.find((version) => version.version === skill.stableVersion)?.files ?? [];
      }
      function skillFilesKey(files) {
        return JSON.stringify([...files].map((file) => ({ path: file.path, content: file.content.replace(/\r\n?/g, "\n") })).sort((a, b) => a.path === "SKILL.md" ? -1 : b.path === "SKILL.md" ? 1 : a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
      }
      function skillMdText(files) {
        return files.find((file) => file.path === "SKILL.md")?.content ?? "";
      }
      function isSkillDraftChanged(skill) {
        return skillFilesKey(skill.draftFiles) !== skillFilesKey(stableFilesOf(skill));
      }
      function createCore(React31) {
        const ui = createUiKit(React31);
        return {
          ...ui,
          stableFilesOf,
          skillFilesKey,
          skillMdText,
          isSkillDraftChanged
        };
      }

      // src/client/format.ts
      function relativeTime(iso, nowMs = Date.now()) {
        const then = Date.parse(iso);
        if (Number.isNaN(then)) return iso;
        const seconds = Math.max(0, Math.floor((nowMs - then) / 1e3));
        if (seconds < 60) return "\u521A\u521A";
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes} \u5206\u949F\u524D`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} \u5C0F\u65F6\u524D`;
        const days = Math.floor(hours / 24);
        if (days < 7) return `${days} \u5929\u524D`;
        const date = new Date(then);
        return `${date.getMonth() + 1} \u6708 ${date.getDate()} \u65E5`;
      }

      // src/client/main-chat.ts
      var INTERNAL_PROMPT_PREFIXES = ["[\u96D5\u9F99\u9601\u4E3B Bot \u542F\u52A8]", "[\u96D5\u9F99\u9601\u4EFB\u52A1\u4E8B\u4EF6]"];
      var VISIBLE_USER_SOURCES = /* @__PURE__ */ new Set(["user", "creator-studio"]);
      function record(value) {
        return value && typeof value === "object" && !Array.isArray(value) ? value : {};
      }
      function contentBlocks(value) {
        return Array.isArray(value) ? value : [];
      }
      function textFromBlocks(blocks) {
        return contentBlocks(blocks).filter((block) => record(block).type === "text" && typeof record(block).text === "string").map((block) => record(block).text).join("\n").trim();
      }
      function attachmentsFromBlocks(blocks) {
        const attachments = [];
        for (const block of contentBlocks(blocks)) {
          const item = record(block);
          if (item.type !== "image" && item.type !== "file") continue;
          const attachment = record(item.attachment);
          const name = typeof attachment.name === "string" && attachment.name.trim() ? attachment.name.trim() : item.type === "image" ? "\u56FE\u7247" : "\u9644\u4EF6";
          attachments.push({ name, kind: item.type });
        }
        return attachments;
      }
      function mainChatMessages(entries) {
        const messages = [];
        for (const entry of entries) {
          const item = record(entry);
          if (item.type !== "event") continue;
          const event = record(item.event);
          const seq = typeof event.seq === "number" ? event.seq : messages.length;
          const data = record(event.data);
          if (event.type === "user/message") {
            const source = record(data.source);
            if (typeof source.kind === "string" && !VISIBLE_USER_SOURCES.has(source.kind)) continue;
            const text = textFromBlocks(data.content);
            if (!text || INTERNAL_PROMPT_PREFIXES.some((prefix) => text.startsWith(prefix))) continue;
            messages.push({
              key: `user-${seq}`,
              role: "user",
              text,
              attachments: attachmentsFromBlocks(data.content)
            });
          } else if (event.type === "assistant/message") {
            const content = record(data.message).content;
            const text = textFromBlocks(content);
            if (!text) continue;
            messages.push({
              key: `assistant-${seq}`,
              role: "assistant",
              text,
              attachments: []
            });
          }
        }
        return messages;
      }

      // src/client/artifacts.ts
      function artifactUrl(creationId, artifactPath, download = false) {
        const query = [
          `creationId=${encodeURIComponent(creationId)}`,
          `path=${encodeURIComponent(artifactPath)}`
        ];
        if (download) query.push("download=1");
        return `${STUDIO_API_PREFIX}/artifact?${query.join("&")}`;
      }

      // src/client/pages-create.tsx
      var import_jsx_runtime10 = require("react/jsx-runtime");
      var MAX_INLINE_TASKS = 3;
      var NOOP_SUBSCRIBE = () => () => {
      };
      var EMPTY_PENDING_INTERACTIONS = /* @__PURE__ */ new Map();
      var NO_PENDING_CARD = () => null;
      function stageOf(creation) {
        if (creation.archivedAt) return { label: "\u5DF2\u5F52\u6863", tone: "neutral" };
        if (creation.completedAt) return { label: "\u5DF2\u5B8C\u6210", tone: "success" };
        if (creation.executionSessionId) return { label: "\u8FDB\u884C\u4E2D", tone: "success" };
        if (creation.brief) return { label: "\u5F85\u786E\u8BA4", tone: "warning" };
        return { label: "\u751F\u6210\u4E2D", tone: "info" };
      }
      function excerpt(text, max2 = 48) {
        const oneLine = text.replace(/\s+/g, " ").trim();
        return oneLine.length > max2 ? `${oneLine.slice(0, max2)}\u2026` : oneLine;
      }
      function sizeLabel(bytes) {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      }
      function attachmentMeta(attachment) {
        if (attachment.kind === "image" && attachment.image) {
          return `${attachment.image.width}\xD7${attachment.image.height} \xB7 ${sizeLabel(attachment.uploadBytes)}`;
        }
        return sizeLabel(attachment.uploadBytes);
      }
      async function fileToBase64(file) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        const chunk = 32768;
        for (let index = 0; index < bytes.length; index += chunk) {
          binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
        }
        return btoa(binary);
      }
      function attachmentIcon(attachment) {
        return attachment.kind === "image" ? "image" : "file";
      }
      function clipboardFiles(data) {
        if (!data) return [];
        const direct = data.files ? Array.from(data.files).filter(Boolean) : [];
        if (direct.length) return direct;
        const picked = [];
        for (const item of Array.from(data.items ?? [])) {
          if (item?.kind === "file" && typeof item.getAsFile === "function") {
            const file = item.getAsFile();
            if (file) picked.push(file);
          }
        }
        return picked;
      }
      function uploadFileName(file, index) {
        const name = (file.name ?? "").trim();
        if (name) return name;
        if ((file.type || "").startsWith("image/")) {
          const subtype = (file.type.split("/")[1] || "png").split("+")[0].replace(/[^a-z0-9]/gi, "") || "png";
          return `\u7C98\u8D34\u56FE\u7247-${index + 1}.${subtype === "jpeg" ? "jpg" : subtype}`;
        }
        return `\u7C98\u8D34\u9644\u4EF6-${index + 1}`;
      }
      function createCreatePages(React31, core, main) {
        const { useState: useState15, useEffect: useEffect14, useRef: useRef15, useId: useId2, useSyncExternalStore: useSyncExternalStore2 } = React31;
        const {
          Icon,
          Spinner,
          Badge,
          Chip,
          RoleAvatar,
          ChannelChip,
          Markdown,
          Drawer,
          Modal,
          Button,
          ButtonLink,
          IconButton,
          Card,
          Field,
          TextInput,
          TextArea,
          FileInput,
          SegmentedControl,
          InlineError,
          ConfirmDialog,
          EmptyState,
          Notice
        } = core;
        const { MainApprovalList, MainJobList } = main;
        function BriefReview({ creation, channels, runAction, onOpenSession, busy = false }) {
          const brief = creation.brief;
          const [title, setTitle] = useState15(brief?.title ?? "");
          const [content, setContent] = useState15(brief?.content ?? "");
          const [executing, setExecuting] = useState15(false);
          const attachments = creation.attachments ?? [];
          useEffect14(() => {
            setTitle(brief?.title ?? "");
            setContent(brief?.content ?? "");
            setExecuting(false);
          }, [creation.id, brief?.submittedAt]);
          const canConfirm = Boolean(title.trim() && content.trim() && !executing && !busy);
          async function confirm() {
            if (executing || busy) return;
            setExecuting(true);
            try {
              const response = await runAction("creation.execute", { creationId: creation.id, title, content });
              const sessionId = response?.result?.sessionId;
              if (typeof sessionId === "string") {
                await onOpenSession(sessionId);
              }
            } finally {
              setExecuting(false);
            }
          }
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(Card, { as: "section", className: "cs-briefReview", id: "cs-brief-review", "aria-label": "\u5F85\u786E\u8BA4\u4EFB\u52A1\u4E66", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-briefTop", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefWho", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: "warning", children: "\u5F85\u786E\u8BA4" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(RoleAvatar, { role: { name: creation.roleName } }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-briefRoleName", children: creation.roleName }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-briefChannels", children: creation.channelIds.map((id, index) => {
                const channel = channels.find((item) => item.id === id);
                return channel ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ChannelChip, { channel, small: true }, id) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Chip, { small: true, children: creation.channelNames[index] ?? "\u5E73\u53F0" }, id);
              }) })
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Field, { children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              TextInput,
              {
                className: "cs-briefTitleInput",
                value: title,
                disabled: executing || busy,
                onChange: (event) => setTitle(event.target.value),
                "aria-label": "\u4EFB\u52A1\u4E66\u6807\u9898",
                maxLength: 120,
                placeholder: "\u8FD9\u6B21\u521B\u4F5C\u8981\u89E3\u51B3\u7684\u6838\u5FC3\u95EE\u9898"
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Field, { children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              TextArea,
              {
                className: "cs-briefEditor",
                value: content,
                disabled: executing || busy,
                onChange: (event) => setContent(event.target.value),
                "aria-label": "\u4EFB\u52A1\u4E66\u6B63\u6587",
                placeholder: "\u4EFB\u52A1\u4E66\u6B63\u6587"
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("details", { className: "cs-briefIdea", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("summary", { children: "\u539F\u59CB\u60F3\u6CD5" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { children: creation.idea })
            ] }),
            attachments.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-briefFiles", "aria-label": "\u672C\u6B21\u9644\u4EF6", children: attachments.map((attachment) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-briefFile", title: `${attachment.name} \xB7 ${attachmentMeta(attachment)}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: attachmentIcon(attachment), size: 13 }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: attachment.name })
            ] }, attachment.id)) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefFoot", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-briefHint", children: "\u53EA\u6709\u70B9\u51FB\u300C\u5F00\u59CB\u521B\u4F5C\u300D\u624D\u4F1A\u542F\u52A8\u6267\u884C\u4F1A\u8BDD\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefActions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    icon: "flow",
                    iconSize: 14,
                    onClick: () => {
                      void onOpenSession(creation.briefSessionId);
                    },
                    disabled: executing || busy,
                    children: "\u8BA9 Agent \u4FEE\u6539"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    variant: "primary",
                    icon: "play",
                    iconSize: 14,
                    loading: executing,
                    loadingLabel: "\u6B63\u5728\u542F\u52A8\u2026",
                    onClick: () => {
                      void confirm();
                    },
                    disabled: !canConfirm,
                    children: "\u5F00\u59CB\u521B\u4F5C"
                  }
                )
              ] })
            ] })
          ] });
        }
        function useMainConversation(mainChat, sessionId) {
          const retain = mainChat && typeof mainChat.retainSession === "function" ? mainChat.retainSession : null;
          const [attempt, setAttempt] = useState15(0);
          const bindingRef = useRef15(null);
          const [state, setState] = useState15(() => ({
            phase: sessionId ? "loading" : "idle",
            messages: [],
            hasMore: false,
            running: false,
            error: "",
            sessionError: "",
            loadingOlder: false
          }));
          useEffect14(() => {
            bindingRef.current = null;
            if (!sessionId) {
              setState({ phase: "idle", messages: [], hasMore: false, running: false, error: "", sessionError: "", loadingOlder: false });
              return;
            }
            if (!retain) {
              setState({ phase: "unavailable", messages: [], hasMore: false, running: false, error: "", sessionError: "", loadingOlder: false });
              return;
            }
            let active = true;
            let reference = null;
            let offEvents;
            let offSession;
            setState({ phase: "loading", messages: [], hasMore: false, running: false, error: "", sessionError: "", loadingOlder: false });
            const publish = (binding) => {
              if (!active) return;
              const window2 = binding.eventSource.getSnapshot();
              const session = binding.session.getSnapshot();
              setState({
                phase: "ready",
                messages: mainChatMessages(window2.entries),
                hasMore: Boolean(window2.hasMore),
                running: Boolean(session.running),
                error: "",
                sessionError: typeof session.lastAgentError === "string" ? session.lastAgentError : "",
                loadingOlder: Boolean(session.loadingOlder)
              });
            };
            Promise.resolve().then(() => retain.call(mainChat, sessionId)).then((opened) => {
              if (!active) {
                try {
                  opened?.release?.();
                } catch {
                }
                return void 0;
              }
              reference = opened;
              return Promise.resolve(opened?.ready);
            }).then((binding) => {
              if (!active || !binding) return;
              if (!binding.eventSource || !binding.session) throw new Error("DSH \u4F1A\u8BDD\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u5BF9\u8BDD\u6570\u636E\u3002");
              bindingRef.current = binding;
              if (typeof binding.eventSource.subscribe === "function") {
                offEvents = binding.eventSource.subscribe(() => publish(binding));
              }
              if (typeof binding.session.subscribe === "function") {
                offSession = binding.session.subscribe(() => publish(binding));
              }
              publish(binding);
            }).catch((error) => {
              if (!active) return;
              setState({
                phase: "error",
                messages: [],
                hasMore: false,
                running: false,
                error: error instanceof Error && error.message ? error.message : "\u8BFB\u53D6\u4E3B Bot \u5BF9\u8BDD\u5931\u8D25\u3002",
                sessionError: "",
                loadingOlder: false
              });
            });
            return () => {
              active = false;
              offEvents?.();
              offSession?.();
              bindingRef.current = null;
              try {
                reference?.release?.();
              } catch {
              }
            };
          }, [sessionId, retain, attempt]);
          return {
            ...state,
            retry: () => setAttempt((current) => current + 1),
            loadOlder: () => {
              const session = bindingRef.current?.session;
              if (typeof session?.loadOlder !== "function") return;
              try {
                Promise.resolve(session.loadOlder()).catch(() => {
                });
              } catch {
              }
            }
          };
        }
        function MainModelPicker({ mainBot, runAction, busy = false }) {
          const [open, setOpen] = useState15(false);
          const [pane, setPane] = useState15("root");
          const [catalog, setCatalog] = useState15(null);
          const [loading, setLoading] = useState15(false);
          const [reload, setReload] = useState15(0);
          const [saving, setSaving] = useState15(false);
          const rootRef = useRef15(null);
          const triggerRef = useRef15(null);
          const menuId = useId2();
          const current = mainBot?.model ?? null;
          const groups = Array.isArray(catalog?.providers) ? catalog.providers : [];
          const activeGroup = current ? groups.find((group) => group?.id === current.provider) : void 0;
          const activeModels = !current ? [] : activeGroup?.models?.length ? activeGroup.models : [{ id: current.model, name: current.label || current.model }];
          const activeModel = current ? activeModels.find((item) => item?.id === current.model) : void 0;
          const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : [];
          const baseLabel = current ? current.label || current.model : "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B";
          const effortLabel = current ? current.reasoningLabel || current.reasoningEffort || "" : "";
          const displayLabel = effortLabel ? `${baseLabel} \xB7 ${effortLabel}` : baseLabel;
          const locked = Boolean(busy) || saving;
          const modelGroups = groups.filter((group) => group?.id).map((group) => ({
            id: group.id,
            name: group.name ?? group.id,
            models: (Array.isArray(group.models) && group.models.length ? group.models : current?.provider === group.id ? [{ id: current.model, name: current.label || current.model }] : []).filter((item) => item?.id)
          })).filter((group) => group.models.length > 0);
          const currentInCatalog = Boolean(current && modelGroups.some((group) => group.id === current.provider && group.models.some((item) => item.id === current.model)));
          if (current && !currentInCatalog) {
            modelGroups.push({
              id: current.provider,
              name: "\u5F53\u524D\u914D\u7F6E",
              models: [{ id: current.model, name: current.label || current.model }]
            });
          }
          const hasCatalogModels = groups.some((group) => Array.isArray(group?.models) && group.models.length > 0);
          useEffect14(() => {
            if (!open) return;
            let alive = true;
            setLoading(true);
            (async () => {
              let next;
              try {
                const response = await runAction("model.catalog");
                const raw = response?.result;
                next = raw && typeof raw.available === "boolean" && Array.isArray(raw.providers) ? raw : { available: false, providers: [], default: null, failures: [] };
              } catch {
                next = { available: false, providers: [], default: null, failures: [] };
              }
              if (!alive) return;
              setCatalog(next);
              setLoading(false);
            })();
            return () => {
              alive = false;
            };
          }, [open, reload]);
          useEffect14(() => {
            if (!open) return;
            function handleOutside(event) {
              if (rootRef.current && !rootRef.current.contains(event.target)) {
                setOpen(false);
                setPane("root");
              }
            }
            document.addEventListener("mousedown", handleOutside);
            document.addEventListener("touchstart", handleOutside);
            return () => {
              document.removeEventListener("mousedown", handleOutside);
              document.removeEventListener("touchstart", handleOutside);
            };
          }, [open]);
          function closeMenu(returnFocus = false) {
            setOpen(false);
            setPane("root");
            if (returnFocus && triggerRef.current) triggerRef.current.focus();
          }
          async function saveModel(model) {
            if (saving) return;
            setSaving(true);
            try {
              const response = await runAction("main.model.save", { model }, "\u4E3B Bot \u6A21\u578B\u914D\u7F6E\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u4E3B Bot \u8F6E\u6B21\u751F\u6548\u3002");
              if (response) closeMenu();
            } finally {
              setSaving(false);
            }
          }
          function chooseModel(group, item) {
            if (saving) return;
            if (current?.provider === group.id && current?.model === item.id) {
              closeMenu();
              return;
            }
            void saveModel({ provider: group.id, model: item.id, label: item.name || item.id });
          }
          function chooseDefault() {
            if (saving) return;
            if (!current) closeMenu();
            else void saveModel(null);
          }
          function chooseEffort(effort) {
            if (saving || !current) return;
            if ((current.reasoningEffort ?? "") === effort) {
              closeMenu();
              return;
            }
            const level = efforts.find((item) => item.id === effort);
            void saveModel({
              provider: current.provider,
              model: current.model,
              label: current.label || current.model,
              ...effort ? { reasoningEffort: effort, reasoningLabel: level?.name || effort } : {}
            });
          }
          function onKeyDown(event) {
            if (!open) return;
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              if (pane === "root") closeMenu(true);
              else {
                setPane("root");
                if (triggerRef.current) triggerRef.current.focus();
              }
              return;
            }
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const items = Array.from(rootRef.current?.querySelectorAll('[role="menuitem"], [role="menuitemradio"]') ?? []).filter((item) => !item.disabled);
            if (!items.length) return;
            event.preventDefault();
            const at = items.indexOf(document.activeElement);
            const next = at < 0 ? event.key === "ArrowDown" ? 0 : items.length - 1 : (at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
            items[next]?.focus();
          }
          const groupList = modelGroups.map((group, groupIndex) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-modelGroup", role: "group", "aria-label": group.name, children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-modelGroupLabel", children: group.name }),
            group.models.map((item) => {
              const selected = current?.provider === group.id && current?.model === item.id;
              return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                "button",
                {
                  type: "button",
                  className: `cs-modelOption${selected ? " cs-modelOption--active" : ""}`,
                  role: "menuitemradio",
                  "aria-checked": selected,
                  onClick: () => chooseModel(group, item),
                  disabled: locked,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionCheck", "aria-hidden": "true", children: selected ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "check", size: 13 }) : null }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionName", children: item.name ?? item.id })
                  ]
                },
                item.id
              );
            })
          ] }, `${group.id}:${groupIndex}`));
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { ref: rootRef, className: "cs-modelPicker", onKeyDown, children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
              "button",
              {
                type: "button",
                ref: triggerRef,
                className: "cs-modelTrigger",
                "aria-label": `\u4E3B Bot \u6A21\u578B\uFF1A${displayLabel}`,
                "aria-haspopup": "menu",
                "aria-expanded": open,
                "aria-controls": open ? menuId : void 0,
                "aria-busy": saving,
                title: displayLabel,
                disabled: locked,
                onClick: () => {
                  if (open) closeMenu();
                  else {
                    setPane("root");
                    setOpen(true);
                  }
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelTriggerIcon", children: saving ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 13 }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "sparkle", size: 14 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelTriggerName", children: baseLabel }),
                  effortLabel ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelTriggerEffort", children: effortLabel }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: `cs-modelChevron${open ? " cs-modelChevron--open" : ""}`, children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronDown", size: 12 }) })
                ]
              }
            ),
            open ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-modelMenu", id: menuId, role: "menu", "aria-label": "\u4E3B Bot \u6A21\u578B\u8BBE\u7F6E", children: pane === "root" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("button", { type: "button", role: "menuitem", className: "cs-modelMenuRow", onClick: () => setPane("model"), disabled: locked, children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelMenuLabel", children: "\u6A21\u578B" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelMenuValue", children: baseLabel }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelChevronRight", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronRight", size: 13 }) })
              ] }),
              efforts.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("button", { type: "button", role: "menuitem", className: "cs-modelMenuRow", onClick: () => setPane("effort"), disabled: locked, children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelMenuLabel", children: "\u63A8\u7406\u7B49\u7EA7" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelMenuValue", children: effortLabel || "\u6A21\u578B\u9ED8\u8BA4" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelChevronRight", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronRight", size: 13 }) })
              ] }) : null
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-modelMenuHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  "button",
                  {
                    type: "button",
                    role: "menuitem",
                    className: "cs-modelMenuBack",
                    "aria-label": "\u8FD4\u56DE\u6A21\u578B\u8BBE\u7F6E",
                    onClick: () => setPane("root"),
                    children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "arrowLeft", size: 13 })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelMenuTitle", children: pane === "model" ? "\u6A21\u578B" : "\u63A8\u7406\u7B49\u7EA7" })
              ] }),
              pane === "model" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                  "button",
                  {
                    type: "button",
                    role: "menuitemradio",
                    "aria-checked": !current,
                    className: `cs-modelOption${!current ? " cs-modelOption--active" : ""}`,
                    onClick: chooseDefault,
                    disabled: locked,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionCheck", "aria-hidden": "true", children: !current ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "check", size: 13 }) : null }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionName", children: "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B" })
                    ]
                  }
                ),
                groupList,
                loading ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-modelMenuHint", role: "status", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 12 }),
                  " \u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026"
                ] }) : null,
                !loading && catalog && !catalog.available ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-modelMenuError", role: "status", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
                    "\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\u3002",
                    catalog.failures?.[0] ? ` ${catalog.failures[0].name}\uFF1A${catalog.failures[0].message}` : "",
                    "\u4ECD\u53EF\u9009\u62E9\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", variant: "quiet", onClick: () => setReload((value) => value + 1), disabled: locked, children: "\u91CD\u8BD5" })
                ] }) : null,
                !loading && catalog?.available && !hasCatalogModels ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-modelMenuHint", role: "status", children: "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002\u4ECD\u53EF\u9009\u62E9\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002" }) : null
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                  "button",
                  {
                    type: "button",
                    role: "menuitemradio",
                    "aria-checked": !current?.reasoningEffort,
                    className: `cs-modelOption${!current?.reasoningEffort ? " cs-modelOption--active" : ""}`,
                    onClick: () => chooseEffort(""),
                    disabled: locked,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionCheck", "aria-hidden": "true", children: !current?.reasoningEffort ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "check", size: 13 }) : null }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionName", children: "\u6A21\u578B\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7" })
                    ]
                  }
                ),
                efforts.map((level) => {
                  const selected = current?.reasoningEffort === level.id;
                  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: `cs-modelOption${selected ? " cs-modelOption--active" : ""}`,
                      role: "menuitemradio",
                      "aria-checked": selected,
                      onClick: () => chooseEffort(level.id),
                      disabled: locked,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionCheck", "aria-hidden": "true", children: selected ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "check", size: 13 }) : null }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-modelOptionName", children: level.name ?? level.id })
                      ]
                    },
                    level.id
                  );
                })
              ] })
            ] }) }) : null
          ] });
        }
        function useMainPendingQuestion(dshClient, sessionId) {
          const store = sessionId && dshClient?.uiSession?.pendingInteractions;
          const subscribe3 = store?.subscribe ? (listener) => store.subscribe(listener) : NOOP_SUBSCRIBE;
          const getSnapshot = () => {
            if (!store?.getSnapshot) return EMPTY_PENDING_INTERACTIONS;
            return store.getSnapshot() ?? EMPTY_PENDING_INTERACTIONS;
          };
          const bySession = useSyncExternalStore2(subscribe3, getSnapshot, getSnapshot);
          const pending = bySession && typeof bySession.get === "function" ? bySession.get(sessionId) : null;
          return pending && pending.kind === "question" ? pending : null;
        }
        function MainQuestionDialog({ pending }) {
          const questions = pending.questions ?? [];
          const idPrefix = useId2();
          const [answers, setAnswers] = useState15({});
          const [busy, setBusy] = useState15(false);
          const [sent, setSent] = useState15(false);
          const [error, setError] = useState15("");
          const subscribe3 = pending.subscribe ?? NOOP_SUBSCRIBE;
          const readCard = pending.snapshot ? () => pending.snapshot() : NO_PENDING_CARD;
          const card = useSyncExternalStore2(subscribe3, readCard, readCard);
          useEffect14(() => {
            setAnswers({});
            setBusy(false);
            setSent(false);
            setError("");
          }, [pending.key]);
          function answerFor(id) {
            return answers[id] ?? { selected: [], custom: "" };
          }
          function updateAnswer(id, patch) {
            setAnswers((previous) => ({
              ...previous,
              [id]: { ...previous[id] ?? { selected: [], custom: "" }, ...patch }
            }));
          }
          function chooseOption(question, label) {
            const current = answerFor(question.id);
            if (question.multiSelect) {
              const selected = current.selected.includes(label) ? current.selected.filter((item) => item !== label) : [...current.selected, label];
              updateAnswer(question.id, { selected });
              return;
            }
            updateAnswer(question.id, { selected: [label], custom: "" });
          }
          function changeCustom(question, value) {
            if (question.multiSelect) {
              updateAnswer(question.id, { custom: value });
              return;
            }
            updateAnswer(question.id, { selected: [], custom: value });
          }
          if (!questions.length || sent || card?.closed) return null;
          const missing = questions.some((question) => {
            const answer = answerFor(question.id);
            return !answer.selected.length && !answer.custom.trim();
          });
          const connected = !card || card.channel === "waterfall" || card.channel === "rpc";
          const canSubmit = !busy && !missing && connected;
          function answerBatch(skipMissing) {
            return questions.map((question) => {
              const answer = answerFor(question.id);
              const custom = answer.custom.trim();
              const singleSelect = !question.multiSelect;
              const selected = singleSelect && custom ? [] : [...answer.selected];
              const item = { id: question.id, selected };
              if (custom) item.custom = custom;
              if (skipMissing && !selected.length && !custom) {
                return { id: question.id, selected: [] };
              }
              return item;
            });
          }
          async function submit(skipMissing) {
            if (busy) return;
            if (!skipMissing && missing) return;
            if (!connected) {
              setError("\u4E3B Bot \u7684\u63D0\u95EE\u6B63\u5728\u8FDE\u63A5\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002");
              return;
            }
            setBusy(true);
            setError("");
            try {
              await pending.answer({ answers: answerBatch(skipMissing) });
              setSent(true);
            } catch (failure) {
              setError(failure instanceof Error && failure.message ? failure.message : "\u56DE\u7B54\u6CA1\u6709\u9001\u8FBE\uFF0C\u8BF7\u91CD\u8BD5\u3002");
            } finally {
              setBusy(false);
            }
          }
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
            Modal,
            {
              title: "\u4E3B Bot \u60F3\u786E\u8BA4\u4E00\u4E0B",
              subtitle: questions.length > 1 ? "\u9009\u597D\u540E\u4EA4\u7ED9\u4E3B Bot \u7EE7\u7EED\u3002" : "\u70B9\u9009\u540E\u4EA4\u7ED9\u4E3B Bot \u7EE7\u7EED\u3002",
              onClose: () => {
                void submit(true);
              },
              onSubmit: () => {
                void submit(false);
              },
              busy,
              footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", onClick: () => {
                  void submit(true);
                }, disabled: busy, children: "\u8DF3\u8FC7" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    type: "submit",
                    variant: "primary",
                    loading: busy,
                    loadingLabel: "\u6B63\u5728\u63D0\u4EA4\u2026",
                    disabled: !canSubmit,
                    children: "\u63D0\u4EA4\u9009\u62E9"
                  }
                )
              ] }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-askList", children: questions.map((question, index) => {
                  const answer = answerFor(question.id);
                  const options2 = question.options ?? [];
                  const multi = Boolean(question.multiSelect);
                  const fieldId = `${idPrefix}-${index}`;
                  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-askItem", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-askMeta", children: [
                      question.header ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-askHeader", children: question.header }) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-askMode", children: multi ? "\u53EF\u591A\u9009" : "\u5355\u9009" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-askQuestion", children: question.question }),
                    options2.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-askOptions", role: multi ? "group" : "radiogroup", "aria-label": question.question, children: options2.map((option) => {
                      const selected = answer.selected.includes(option.label);
                      return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                        "button",
                        {
                          type: "button",
                          role: multi ? "checkbox" : "radio",
                          "aria-checked": selected,
                          "aria-label": option.label,
                          className: `cs-askOption${selected ? " cs-askOption--selected" : ""}`,
                          onClick: () => chooseOption(question, option.label),
                          disabled: busy || !connected,
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-askCheck", "aria-hidden": "true", children: selected ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "check", size: 12 }) : null }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-askOptionText", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-askOptionLabel", children: option.label }),
                              option.description ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-askOptionDesc", children: option.description }) : null
                            ] })
                          ]
                        },
                        option.label
                      );
                    }) }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("label", { className: "cs-askCustomLabel", htmlFor: fieldId, children: options2.length ? "\u5176\u4ED6\u56DE\u7B54\uFF08\u53EF\u9009\uFF09" : "\u4F60\u7684\u56DE\u7B54" }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      TextInput,
                      {
                        id: fieldId,
                        value: answer.custom,
                        onChange: (event) => changeCustom(question, event.target.value),
                        placeholder: options2.length ? "\u6CA1\u6709\u5408\u9002\u7684\u9009\u9879\uFF1F\u76F4\u63A5\u5199\u4E0B\u6765" : "\u8F93\u5165\u4F60\u7684\u56DE\u7B54",
                        disabled: busy || !connected,
                        "aria-label": `${question.question} \u7684\u5176\u4ED6\u56DE\u7B54`,
                        autoComplete: "off"
                      }
                    )
                  ] }, question.id);
                }) }),
                !connected ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Notice, { tone: "info", icon: "info", children: "\u4E3B Bot \u7684\u63D0\u95EE\u6B63\u5728\u8FDE\u63A5\uFF0C\u8BF7\u7A0D\u5019\u2026" }) : null,
                error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(InlineError, { children: error }) : null
              ]
            }
          );
        }
        function ArtifactImagePreview({ creationId, artifact }) {
          const [attempt, setAttempt] = useState15(0);
          const [loaded, setLoaded] = useState15(false);
          const [error, setError] = useState15("");
          useEffect14(() => {
            setAttempt(0);
            setLoaded(false);
            setError("");
          }, [creationId, artifact.path]);
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-artifactPreviewBody", children: [
            !loaded && !error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-artifactPreviewLoading", role: "status", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 15 }),
              " \u6B63\u5728\u52A0\u8F7D\u56FE\u7247\u2026"
            ] }) : null,
            error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              Notice,
              {
                tone: "warning",
                icon: "alert",
                action: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", icon: "refresh", onClick: () => {
                  setError("");
                  setLoaded(false);
                  setAttempt((value) => value + 1);
                }, children: "\u91CD\u8BD5" }),
                children: error
              }
            ) : null,
            !error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              "img",
              {
                className: "cs-artifactPreviewImage",
                src: artifactUrl(creationId, artifact.path),
                alt: artifact.name,
                onLoad: () => setLoaded(true),
                onError: () => {
                  setLoaded(false);
                  setError("\u56FE\u7247\u9884\u89C8\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u4E0B\u8F7D\u540E\u67E5\u770B\u3002");
                }
              },
              `${artifact.path}-${attempt}`
            ) : null
          ] });
        }
        function ArtifactTextPreview({ creationId, artifact }) {
          const [attempt, setAttempt] = useState15(0);
          const [state, setState] = useState15({ loading: true, error: "", text: "" });
          useEffect14(() => {
            let active = true;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 15e3);
            setState({ loading: true, error: "", text: "" });
            fetch(artifactUrl(creationId, artifact.path), {
              method: "GET",
              signal: controller.signal,
              headers: { Accept: "text/plain" }
            }).then(async (response) => {
              const text = await response.text();
              if (!response.ok) {
                let message = "\u8BFB\u53D6\u6587\u4EF6\u9884\u89C8\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002";
                try {
                  const body = JSON.parse(text);
                  if (body?.error?.message) message = body.error.message;
                } catch {
                }
                throw new Error(message);
              }
              if (active) setState({ loading: false, error: "", text });
            }).catch((failure) => {
              if (!active) return;
              setState({
                loading: false,
                error: failure?.name === "AbortError" ? "\u8BFB\u53D6\u9884\u89C8\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5\u3002" : failure?.message || "\u8BFB\u53D6\u6587\u4EF6\u9884\u89C8\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
                text: ""
              });
            }).finally(() => clearTimeout(timer));
            return () => {
              active = false;
              clearTimeout(timer);
              controller.abort();
            };
          }, [creationId, artifact.path, attempt]);
          if (state.loading) {
            return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-artifactPreviewLoading", role: "status", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 15 }),
              " \u6B63\u5728\u8BFB\u53D6\u5185\u5BB9\u2026"
            ] });
          }
          if (state.error) {
            return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              Notice,
              {
                tone: "warning",
                icon: "alert",
                action: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", icon: "refresh", onClick: () => setAttempt((value) => value + 1), children: "\u91CD\u8BD5" }),
                children: state.error
              }
            );
          }
          if (!state.text) return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactPreviewEmpty", children: "\u8FD9\u4E2A\u6587\u4EF6\u5185\u5BB9\u4E3A\u7A7A\u3002" });
          if (artifact.kind === "markdown") {
            return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactMarkdown", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Markdown, { text: state.text }) });
          }
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("pre", { className: "cs-artifactText", children: state.text });
        }
        function ArtifactPreviewModal({ creation, artifact, onClose }) {
          const isImage = artifact.kind === "image";
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Modal,
            {
              title: artifact.name,
              subtitle: `${creation.brief?.title || creation.roleName} \xB7 ${artifact.path} \xB7 ${sizeLabel(artifact.bytes)}`,
              wide: true,
              onClose,
              footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  ButtonLink,
                  {
                    className: "cs-artifactPreviewDownload",
                    icon: "download",
                    href: artifactUrl(creation.id, artifact.path, true),
                    download: artifact.name,
                    children: "\u4E0B\u8F7D\u6587\u4EF6"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", onClick: onClose, children: "\u5173\u95ED" })
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactPreview", "aria-label": `${artifact.name} \u9884\u89C8`, children: isImage ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ArtifactImagePreview, { creationId: creation.id, artifact }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(ArtifactTextPreview, { creationId: creation.id, artifact }) })
            }
          );
        }
        function TaskBriefPreviewModal({ creation, onClose, onReview }) {
          const brief = creation.brief;
          if (!brief) return null;
          const pending = !creation.executionSessionId;
          const platforms = (creation.channelNames ?? []).join("\u3001") || "\u672A\u6307\u5B9A\u5E73\u53F0";
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Modal,
            {
              title: brief.title || "\u4EFB\u52A1\u4E66",
              subtitle: `\u4EFB\u52A1\u4E66 \xB7 ${creation.roleName} \xB7 ${platforms}`,
              wide: true,
              onClose,
              footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", onClick: onClose, children: "\u5173\u95ED" }),
                pending ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", icon: "check", onClick: onReview, children: "\u53BB\u786E\u8BA4\u4EFB\u52A1\u4E66" }) : null
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefPreview", "aria-label": "\u4EFB\u52A1\u4E66\u6B63\u6587", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefPreviewMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
                    "\u4FDD\u5B58\u4E8E ",
                    relativeTime(brief.submittedAt)
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
                    brief.content.length,
                    " \u5B57"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Markdown, { text: brief.content })
              ] })
            }
          );
        }
        function ConversationTaskCard({ creation, artifacts, onPreviewBrief, onPreviewArtifact }) {
          const title = creation.brief?.title?.trim() || excerpt(creation.idea, 48) || "\u672A\u547D\u540D\u4EFB\u52A1";
          const stage = stageOf(creation);
          const images = (artifacts ?? []).filter((artifact) => artifact.kind === "image");
          const files = (artifacts ?? []).filter((artifact) => artifact.kind !== "image");
          const platforms = (creation.channelNames ?? []).join("\u3001");
          const listed = artifacts !== void 0;
          const discovered = listed && artifacts.some((artifact) => artifact.source === "discovered");
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(Card, { as: "article", className: "cs-taskCard", "aria-label": `\u4EFB\u52A1\uFF1A${title}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskTop", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskIdentity", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(RoleAvatar, { role: { name: creation.roleName } }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskTitleBlock", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-taskTitle", children: title }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskMeta", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: creation.roleName }),
                    platforms ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-taskDot", "aria-hidden": "true", children: "\xB7" }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: platforms })
                    ] }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-taskDot", "aria-hidden": "true", children: "\xB7" }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: relativeTime(creation.updatedAt) })
                  ] })
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: stage.tone, children: stage.label })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-taskActions", children: creation.brief ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              IconButton,
              {
                icon: "book",
                iconSize: 15,
                onClick: () => onPreviewBrief(creation.id),
                label: `\u9884\u89C8\u4EFB\u52A1\u4E66\uFF1A${title}`,
                title: "\u9884\u89C8\u4EFB\u52A1\u4E66",
                className: "cs-taskPreviewAction"
              }
            ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-taskWaitingText", children: "\u4EFB\u52A1\u4E66\u751F\u6210\u4E2D" }) }),
            listed ? artifacts.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-deliverables", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-deliverablesHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-deliverablesTitle", children: "\u4EA4\u4ED8\u6587\u4EF6" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-deliverablesCount", children: artifacts.length })
              ] }),
              images.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactImages", "aria-label": "\u56FE\u7247\u4EA4\u4ED8\u6587\u4EF6", children: images.map((artifact) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("figure", { className: "cs-artifactImage", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "cs-artifactThumb",
                    onClick: () => onPreviewArtifact(creation.id, artifact.path),
                    "aria-label": `\u9884\u89C8\u56FE\u7247 ${artifact.name}`,
                    title: artifact.path,
                    children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("img", { src: artifactUrl(creation.id, artifact.path), alt: "", loading: "lazy" })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("figcaption", { className: "cs-artifactImageMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-artifactImageName", title: artifact.path, children: artifact.name }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                    "a",
                    {
                      className: "cs-linkBtn cs-artifactDownload",
                      href: artifactUrl(creation.id, artifact.path, true),
                      download: artifact.name,
                      "aria-label": `\u4E0B\u8F7D\u56FE\u7247 ${artifact.name}`,
                      title: `\u4E0B\u8F7D\u56FE\u7247 ${artifact.name}`,
                      children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "download", size: 15 })
                    }
                  )
                ] })
              ] }, artifact.path)) }) : null,
              files.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("ul", { className: "cs-artifactFiles", "aria-label": "\u6587\u6863\u4EA4\u4ED8\u6587\u4EF6", children: files.map((artifact) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("li", { className: "cs-artifactFile", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-artifactFileIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: artifact.kind === "markdown" ? "book" : "file", size: 17 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-artifactFileText", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-artifactFileName", title: artifact.path, children: artifact.name }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-artifactFileMeta", children: [
                    artifact.path,
                    " \xB7 ",
                    sizeLabel(artifact.bytes)
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-artifactFileActions", children: [
                  artifact.kind !== "other" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                    IconButton,
                    {
                      icon: "eye",
                      iconSize: 16,
                      onClick: () => onPreviewArtifact(creation.id, artifact.path),
                      label: `\u9884\u89C8 ${artifact.name}`,
                      className: "cs-artifactAction"
                    }
                  ) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                    "a",
                    {
                      className: "cs-linkBtn cs-artifactDownload",
                      href: artifactUrl(creation.id, artifact.path, true),
                      download: artifact.name,
                      "aria-label": `\u4E0B\u8F7D ${artifact.name}`,
                      title: `\u4E0B\u8F7D ${artifact.name}`,
                      children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "download", size: 15 })
                    }
                  )
                ] })
              ] }, artifact.path)) }) : null,
              discovered ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "div",
                {
                  className: "cs-artifactSource",
                  role: "img",
                  "aria-label": "\u4ECE\u6267\u884C\u4F1A\u8BDD\u76EE\u5F55\u6574\u7406\u7684\u4EA4\u4ED8\u6587\u4EF6",
                  title: "\u4ECE\u6267\u884C\u4F1A\u8BDD\u76EE\u5F55\u6574\u7406\u7684\u4EA4\u4ED8\u6587\u4EF6",
                  children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "info", size: 13 })
                }
              ) : null
            ] }) : creation.completedAt ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactEmpty", children: "\u8FD9\u6B21\u4EFB\u52A1\u6CA1\u6709\u767B\u8BB0\u53EF\u9884\u89C8\u6216\u4E0B\u8F7D\u7684\u4EA4\u4ED8\u6587\u4EF6\u3002" }) : null : creation.completedAt ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-artifactEmpty", children: "\u4EA4\u4ED8\u6587\u4EF6\u6E05\u5355\u6682\u65F6\u4E0D\u53EF\u7528\uFF1B\u53EF\u6253\u5F00\u539F\u59CB\u6267\u884C\u4F1A\u8BDD\u67E5\u770B\u3002" }) : null
          ] });
        }
        function ConversationTaskPanel({ tasks, artifacts, total, showingAll, onPreviewBrief, onPreviewArtifact, onToggleAll }) {
          if (!tasks.length) return null;
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: "cs-taskPanel", "aria-label": "\u4EFB\u52A1\u4E0E\u4EA4\u4ED8", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskPanelHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-taskPanelHeading", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-taskPanelIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "flow", size: 15 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-taskPanelTitle", children: "\u4EFB\u52A1\u4E0E\u4EA4\u4ED8" })
              ] }),
              total > MAX_INLINE_TASKS ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", variant: "quiet", onClick: onToggleAll, "aria-expanded": showingAll, children: showingAll ? "\u6536\u8D77\u4EFB\u52A1" : "\u5168\u90E8\u4EFB\u52A1" }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-taskList", children: tasks.map((creation) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              ConversationTaskCard,
              {
                creation,
                artifacts: artifacts?.[creation.id],
                onPreviewBrief,
                onPreviewArtifact
              },
              creation.id
            )) })
          ] });
        }
        function CreatePage({ snapshot, runAction, onOpenSession, mainChat, dshClient, busy = false, refreshSnapshot }) {
          const roles = snapshot.roles;
          const channels = snapshot.channels;
          const creations = snapshot.creations;
          const savedDraft = snapshot.creationDraft ?? null;
          const draftAttachments = savedDraft?.attachments ?? [];
          const [idea, setIdea] = useState15(savedDraft?.idea ?? "");
          const [working, setWorking] = useState15(false);
          const [uploading, setUploading] = useState15(false);
          const [attachmentError, setAttachmentError] = useState15("");
          const [selectedBriefId, setSelectedBriefId] = useState15(null);
          const [recordFilter, setRecordFilter] = useState15("current");
          const [deleteTarget, setDeleteTarget] = useState15(null);
          const [workbench, setWorkbench] = useState15(null);
          const [decidingId, setDecidingId] = useState15("");
          const [decisionNote, setDecisionNote] = useState15("");
          const [briefPreviewId, setBriefPreviewId] = useState15(null);
          const [artifactPreview, setArtifactPreview] = useState15(null);
          const [showAllTasks, setShowAllTasks] = useState15(false);
          const [conversationDrawer, setConversationDrawer] = useState15(false);
          const [conversationFilter, setConversationFilter] = useState15("active");
          const [renamingConversationId, setRenamingConversationId] = useState15("");
          const [renameValue, setRenameValue] = useState15("");
          const [deleteConversationTarget, setDeleteConversationTarget] = useState15(null);
          const [conversationBusyId, setConversationBusyId] = useState15("");
          const fileInputRef = useRef15(null);
          const chatLogRef = useRef15(null);
          const mainConversations = snapshot.mainConversations ?? [];
          const mainBot = mainConversations.find((item) => item.id === snapshot.activeMainConversationId && !item.archivedAt) ?? null;
          const activeConversations = mainConversations.filter((item) => !item.archivedAt);
          const archivedConversations = mainConversations.filter((item) => Boolean(item.archivedAt));
          const listedConversations = conversationFilter === "archived" ? archivedConversations : activeConversations;
          const activeConversationId = mainBot?.id ?? null;
          const chat = useMainConversation(mainChat, mainBot?.sessionId);
          const pendingQuestion = useMainPendingQuestion(dshClient, mainBot?.sessionId);
          const jobs = snapshot.jobs ?? [];
          const approvals = snapshot.approvals ?? [];
          const pendingApprovals = approvals.filter((approval) => approval.status === "pending");
          const activeCreations = creations.filter((item) => !item.archivedAt);
          const pending = activeCreations.filter((item) => Boolean(item.brief) && !item.executionSessionId);
          const selectedPending = pending.find((item) => item.id === selectedBriefId) ?? pending[0] ?? null;
          const waiting = activeCreations.find((item) => !item.brief && !item.executionSessionId) ?? null;
          const pendingTotal = pendingApprovals.length + pending.length;
          const artifactIndex = snapshot.artifacts ?? {};
          const mainSessionId = mainBot?.sessionId ?? "";
          const mainTaskIds = new Set(jobs.filter((job) => Boolean(job.creationId) && Boolean(mainSessionId) && job.mainSessionId === mainSessionId).map((job) => job.creationId));
          const conversationTasksAll = activeCreations.filter((item) => mainTaskIds.has(item.id)).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
          const conversationTasks = showAllTasks ? conversationTasksAll : conversationTasksAll.slice(0, MAX_INLINE_TASKS);
          const conversationTaskKey = conversationTasks.map((item) => `${item.id}:${item.updatedAt}:${item.completedAt ?? ""}:${(artifactIndex[item.id] ?? []).length}`).join("|");
          const briefPreviewCreation = briefPreviewId ? creations.find((item) => item.id === briefPreviewId) ?? null : null;
          const artifactPreviewCreation = artifactPreview ? creations.find((item) => item.id === artifactPreview.creationId) ?? null : null;
          const artifactPreviewItem = artifactPreview && artifactPreviewCreation ? (artifactIndex[artifactPreview.creationId] ?? []).find((item) => item.path === artifactPreview.path) ?? null : null;
          const chatIsEmpty = !chat.messages.length && !conversationTasks.length && (chat.phase === "idle" || chat.phase === "ready" || chat.phase === "unavailable") && !chat.running && !chat.sessionError;
          const showChatLog = chat.messages.length > 0 || conversationTasks.length > 0 || chat.hasMore || chat.running || Boolean(chat.sessionError) || chat.phase === "loading" || chat.phase === "error" || chat.phase === "unavailable";
          useEffect14(() => {
            const element = chatLogRef.current;
            if (element) element.scrollTop = element.scrollHeight;
          }, [chat.messages.length, chat.phase, chat.running, conversationTaskKey]);
          const previousConversationIdRef = useRef15(activeConversationId);
          useEffect14(() => {
            if (previousConversationIdRef.current === activeConversationId) return;
            previousConversationIdRef.current = activeConversationId;
            setIdea("");
            setAttachmentError("");
            setShowAllTasks(false);
            setSelectedBriefId(null);
            setCreateView("chat");
          }, [activeConversationId]);
          const refreshSnapshotRef = useRef15(refreshSnapshot);
          refreshSnapshotRef.current = refreshSnapshot;
          useEffect14(() => {
            if (typeof refreshSnapshotRef.current !== "function" || !mainBot?.sessionId) return;
            if (chat.phase !== "ready" || chat.running) return;
            const timer = setTimeout(() => {
              void refreshSnapshotRef.current();
            }, 350);
            return () => clearTimeout(timer);
          }, [chat.phase, chat.messages.length, chat.running, mainBot?.sessionId]);
          const [createView, setCreateView] = useState15("chat");
          const pendingKey = pending.map((item) => item.id).join("|");
          const hadNoPending = useRef15(pending.length === 0);
          useEffect14(() => {
            if (pending.length && hadNoPending.current) setCreateView("review");
            hadNoPending.current = pending.length === 0;
          }, [pendingKey]);
          const showingReview = createView === "review" && Boolean(selectedPending);
          const archivedCount = creations.length - activeCreations.length;
          const currentCount = activeCreations.length;
          const filterCount = recordFilter === "archived" ? archivedCount : recordFilter === "all" ? creations.length : currentCount;
          const visibleCreations = creations.filter((item) => {
            if (recordFilter === "all") return true;
            if (recordFilter === "archived") return Boolean(item.archivedAt);
            return !item.archivedAt;
          });
          const composerLocked = busy || working || uploading;
          const canSend = Boolean(idea.trim()) && !composerLocked;
          const attachDisabled = composerLocked || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;
          function openWorkbench(next) {
            setConversationDrawer(false);
            setWorkbench(next ?? (pendingTotal ? "approvals" : jobs.length ? "tasks" : "records"));
          }
          function closeWorkbench() {
            setWorkbench(null);
          }
          function openConversationPanel() {
            setWorkbench(null);
            setConversationFilter("active");
            setConversationDrawer(true);
            setRenamingConversationId("");
            setRenameValue("");
          }
          function closeConversationPanel() {
            setConversationDrawer(false);
            setRenamingConversationId("");
            setRenameValue("");
          }
          function conversationJobs(conversation) {
            return conversation.sessionId ? jobs.filter((job) => job.mainSessionId === conversation.sessionId) : [];
          }
          function conversationActiveWork(conversation) {
            if (!conversation.sessionId) return false;
            return conversationJobs(conversation).some(
              (job) => job.status === "running"
            ) || pendingApprovals.some(
              (approval) => approval.mainSessionId === conversation.sessionId
            );
          }
          function conversationHasHistory(conversation) {
            if (!conversation.sessionId) return false;
            return conversationJobs(conversation).length > 0 || approvals.some((approval) => approval.mainSessionId === conversation.sessionId);
          }
          async function createConversation() {
            if (composerLocked || conversationBusyId) return;
            setConversationBusyId("new");
            try {
              const response = await runAction("main.conversation.create", {}, "\u5DF2\u5F00\u542F\u65B0\u5BF9\u8BDD\u3002");
              if (!response) return;
              setIdea("");
              setAttachmentError("");
              setShowAllTasks(false);
              setSelectedBriefId(null);
              closeConversationPanel();
            } finally {
              setConversationBusyId("");
            }
          }
          async function selectConversation(conversation) {
            if (composerLocked || conversationBusyId) return;
            if (conversation.id === activeConversationId) {
              closeConversationPanel();
              return;
            }
            setConversationBusyId(conversation.id);
            try {
              const response = await runAction("main.conversation.select", { conversationId: conversation.id });
              if (!response) return;
              closeConversationPanel();
            } finally {
              setConversationBusyId("");
            }
          }
          function beginRenameConversation(conversation) {
            setRenamingConversationId(conversation.id);
            setRenameValue(conversation.title);
          }
          async function saveConversationName(conversation, event) {
            event?.preventDefault?.();
            const nextTitle = renameValue.replace(/\s+/g, " ").trim();
            if (!nextTitle || conversationBusyId) return;
            setConversationBusyId(conversation.id);
            try {
              const response = await runAction("main.conversation.rename", {
                conversationId: conversation.id,
                title: nextTitle
              }, "\u5DF2\u91CD\u547D\u540D\u5BF9\u8BDD\u3002");
              if (!response) return;
              setRenamingConversationId("");
              setRenameValue("");
            } finally {
              setConversationBusyId("");
            }
          }
          async function archiveConversation(conversation) {
            if (conversationBusyId) return;
            setConversationBusyId(conversation.id);
            try {
              const response = await runAction("main.conversation.archive", {
                conversationId: conversation.id
              }, "\u5DF2\u5F52\u6863\uFF1B\u53EF\u5728\u300C\u5DF2\u5F52\u6863\u300D\u91CC\u6062\u590D\u3002");
              if (!response) return;
              if (renamingConversationId === conversation.id) setRenamingConversationId("");
            } finally {
              setConversationBusyId("");
            }
          }
          async function restoreConversation(conversation) {
            if (conversationBusyId) return;
            setConversationBusyId(conversation.id);
            try {
              const response = await runAction("main.conversation.restore", {
                conversationId: conversation.id
              }, "\u5DF2\u6062\u590D\u5230\u8FDB\u884C\u4E2D\u7684\u5BF9\u8BDD\u3002");
              if (!response) return;
              setConversationFilter("active");
            } finally {
              setConversationBusyId("");
            }
          }
          async function deleteConversation() {
            const target = deleteConversationTarget;
            if (!target || conversationBusyId) return;
            setConversationBusyId(target.id);
            try {
              const response = await runAction("main.conversation.delete", {
                conversationId: target.id
              }, "\u5DF2\u5220\u9664\u7A7A\u5BF9\u8BDD\u8BB0\u5F55\u3002");
              if (!response) return;
              setDeleteConversationTarget(null);
            } finally {
              setConversationBusyId("");
            }
          }
          async function decide(approval, approved) {
            if (decidingId || busy) return;
            setDecidingId(approval.id);
            setDecisionNote("");
            try {
              const response = await runAction("main.approval.decide", { approvalId: approval.id, approved });
              if (!response) return;
              const result = response.result;
              if (result?.stale) setDecisionNote("\u8FD9\u5F20\u5361\u5BF9\u5E94\u7684\u5185\u5BB9\u5DF2\u7ECF\u53D8\u5316\uFF0C\u65E7\u5361\u5DF2\u5931\u6548\uFF0C\u6CA1\u6709\u6267\u884C\u3002\u8BF7\u67E5\u770B\u6700\u65B0\u4EFB\u52A1\u6216\u8349\u7A3F\u540E\u91CD\u65B0\u786E\u8BA4\u3002");
              else setDecisionNote(approved ? "\u5DF2\u786E\u8BA4\uFF0CHost \u5DF2\u6309\u786E\u8BA4\u5185\u5BB9\u89E6\u53D1\u4E0B\u4E00\u6B65\u3002" : "\u5DF2\u62D2\u7EDD\uFF1B\u4EFB\u52A1\u4E66\u6216\u8349\u7A3F\u4ECD\u7136\u4FDD\u7559\uFF0C\u53EF\u4EE5\u7EE7\u7EED\u4FEE\u6539\u3002");
            } finally {
              setDecidingId("");
            }
          }
          async function sendMainMessage(event) {
            event?.preventDefault?.();
            if (!canSend) return;
            setWorking(true);
            try {
              const response = await runAction("main.chat", {
                text: idea.trim(),
                attachmentIds: draftAttachments.map((attachment) => attachment.id)
              });
              if (!response) return;
              setIdea("");
              setAttachmentError("");
            } finally {
              setWorking(false);
            }
          }
          async function clearDraft() {
            if (composerLocked) return;
            const response = await runAction("creation.draft.clear");
            if (!response) return;
            setIdea("");
            setAttachmentError("");
          }
          async function uploadFiles(selected) {
            if (!selected.length || composerLocked) return;
            setAttachmentError("");
            setUploading(true);
            let count3 = draftAttachments.length;
            for (let index = 0; index < selected.length; index++) {
              const file = selected[index];
              const fileName = uploadFileName(file, index);
              if (count3 >= MAX_CREATION_ATTACHMENTS) {
                setAttachmentError(`\u6BCF\u6B21\u521B\u4F5C\u6700\u591A\u6DFB\u52A0 ${MAX_CREATION_ATTACHMENTS} \u4E2A\u9644\u4EF6\u3002`);
                break;
              }
              if (file.size > MAX_ATTACHMENT_BYTES) {
                setAttachmentError(`\u9644\u4EF6\u300C${fileName}\u300D\u8D85\u8FC7\u5355\u4E2A ${sizeLabel(MAX_ATTACHMENT_BYTES)} \u4E0A\u9650\u3002`);
                break;
              }
              try {
                const data = await fileToBase64(file);
                const response = await runAction("creation.attachment.add", {
                  name: fileName,
                  mediaType: file.type || "application/octet-stream",
                  data
                });
                if (!response) {
                  setAttachmentError("\u9644\u4EF6\u672A\u6DFB\u52A0\uFF0C\u8BF7\u67E5\u770B\u4E0A\u65B9\u63D0\u793A\u540E\u91CD\u8BD5\u3002");
                  break;
                }
                count3 += 1;
              } catch (error) {
                setAttachmentError(error instanceof Error ? error.message : "\u8BFB\u53D6\u9644\u4EF6\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
                break;
              }
            }
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
          }
          function handleComposerPaste(event) {
            const data = event.clipboardData ?? event.nativeEvent?.clipboardData;
            const files = clipboardFiles(data);
            if (!files.length || composerLocked) return;
            event.preventDefault();
            void uploadFiles(files);
          }
          async function removeAttachment(attachment) {
            if (composerLocked) return;
            setAttachmentError("");
            await runAction("creation.attachment.remove", { attachmentId: attachment.id });
          }
          async function reuse(creation) {
            if (busy) return;
            const response = await runAction("creation.reuse", { creationId: creation.id }, "\u5DF2\u8F7D\u5165\u5230\u5BF9\u8BDD\u8F93\u5165\u6846\u3002");
            if (!response) return;
            const draft = response.snapshot?.creationDraft;
            if (draft) {
              setIdea(draft.idea ?? "");
              setWorkbench(null);
              setCreateView("chat");
              setSelectedBriefId(null);
              setAttachmentError("");
              setTimeout(() => {
                if (typeof document === "undefined") return;
                const element = document.getElementById("cs-creation-idea");
                if (element && typeof element.focus === "function") element.focus();
              }, 0);
            }
          }
          async function complete(creation) {
            if (busy) return;
            await runAction("creation.complete", { creationId: creation.id }, "\u5DF2\u6807\u8BB0\u5B8C\u6210\u3002");
          }
          async function reopen(creation) {
            if (busy) return;
            await runAction("creation.reopen", { creationId: creation.id }, "\u5DF2\u91CD\u65B0\u6253\u5F00\u3002");
          }
          async function archive(creation) {
            if (busy) return;
            await runAction("creation.archive", { creationId: creation.id }, "\u5DF2\u5F52\u6863\u3002");
          }
          async function restore(creation) {
            if (busy) return;
            await runAction("creation.restore", { creationId: creation.id }, "\u5DF2\u6062\u590D\u3002");
          }
          async function deleteRecord(target) {
            if (busy) return;
            const response = await runAction("creation.delete", { creationId: target.id }, "\u521B\u4F5C\u8BB0\u5F55\u5DF2\u5220\u9664\u3002");
            if (response) setDeleteTarget(null);
          }
          function reviewBrief(id) {
            setSelectedBriefId(id);
            setWorkbench(null);
            setCreateView("review");
            setTimeout(() => {
              if (typeof document === "undefined") return;
              const element = document.getElementById("cs-brief-review");
              if (element && typeof element.scrollIntoView === "function") {
                element.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }, 0);
          }
          const workbenchTabs = [
            { value: "approvals", label: pendingTotal ? `\u5F85\u786E\u8BA4 ${pendingTotal}` : "\u5F85\u786E\u8BA4" },
            { value: "tasks", label: jobs.length ? `\u4EFB\u52A1 ${jobs.length}` : "\u4EFB\u52A1" },
            { value: "records", label: creations.length ? `\u521B\u4F5C\u8BB0\u5F55 ${creations.length}` : "\u521B\u4F5C\u8BB0\u5F55" }
          ];
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-page cs-createPage", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("header", { className: "cs-createTop", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-createHeading", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h1", { className: "cs-createTitle", children: "\u521B\u4F5C" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-createScope", children: "\u4E3B Bot" }),
                mainBot ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-conversationCurrentTitle", title: `\u5F53\u524D\u5BF9\u8BDD\uFF1A${mainBot.title}`, children: mainBot.title }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-createTopActions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    size: "sm",
                    variant: "quiet",
                    icon: "plus",
                    iconSize: 15,
                    onClick: () => {
                      void createConversation();
                    },
                    loading: conversationBusyId === "new",
                    loadingLabel: "\u6B63\u5728\u5F00\u542F\u2026",
                    disabled: composerLocked || Boolean(conversationBusyId),
                    title: "\u5728\u5E72\u51C0\u7684\u4E0A\u4E0B\u6587\u4E2D\u5F00\u59CB\u65B0\u7684\u521B\u4F5C\u4EFB\u52A1",
                    children: "\u65B0\u5BF9\u8BDD"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    size: "sm",
                    variant: "quiet",
                    icon: "folder",
                    iconSize: 15,
                    onClick: openConversationPanel,
                    "aria-label": "\u4E3B Bot \u5BF9\u8BDD\u5217\u8868",
                    title: "\u5207\u6362\u3001\u91CD\u547D\u540D\u3001\u5F52\u6863\u6216\u6062\u590D\u4E3B Bot \u5BF9\u8BDD",
                    children: "\u5BF9\u8BDD"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                  Button,
                  {
                    size: "sm",
                    variant: "quiet",
                    icon: "panel",
                    iconSize: 15,
                    onClick: () => openWorkbench(),
                    "aria-label": pendingTotal ? `\u5DE5\u4F5C\u53F0\uFF0C${pendingTotal} \u9879\u5F85\u786E\u8BA4` : "\u5DE5\u4F5C\u53F0",
                    title: "\u5F85\u786E\u8BA4\u3001\u4EFB\u52A1\u4E0E\u521B\u4F5C\u8BB0\u5F55",
                    children: [
                      "\u5DE5\u4F5C\u53F0",
                      pendingTotal ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-topCount", "aria-hidden": "true", children: pendingTotal }) : null
                    ]
                  }
                ),
                mainBot?.sessionId ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  IconButton,
                  {
                    icon: "external",
                    iconSize: 15,
                    onClick: () => {
                      void onOpenSession(mainBot.sessionId);
                    },
                    disabled: busy,
                    label: "\u5728 DSH \u4E2D\u6253\u5F00",
                    title: "\u5728 DSH \u4E2D\u6253\u5F00\u4E3B Bot \u4F1A\u8BDD\uFF08DSH \u539F\u751F\u89C6\u56FE\uFF09"
                  }
                ) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: `cs-createStage${showingReview ? " cs-createStage--review" : ""}`, children: showingReview ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefArea cs-briefArea--full", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefAreaTop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", size: "sm", icon: "arrowLeft", iconSize: 14, onClick: () => setCreateView("chat"), children: "\u8FD4\u56DE\u5BF9\u8BDD" }),
                pending.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  SegmentedControl,
                  {
                    ariaLabel: "\u5F85\u786E\u8BA4\u4EFB\u52A1\u4E66\u5217\u8868",
                    variant: "tabs",
                    value: selectedPending?.id ?? "",
                    onChange: (id) => setSelectedBriefId(id),
                    items: pending.map((item) => ({ value: item.id, label: excerpt(item.brief?.title ?? "", 26) }))
                  }
                ) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                BriefReview,
                {
                  creation: selectedPending,
                  channels,
                  runAction,
                  onOpenSession,
                  busy
                },
                selectedPending.id
              )
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("section", { className: `cs-mainChat${chatIsEmpty ? " cs-mainChat--empty" : ""}`, "aria-label": "\u4E3B Bot \u5BF9\u8BDD", children: [
              showChatLog ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "div",
                {
                  ref: chatLogRef,
                  className: `cs-mainChatLog${chat.messages.length || conversationTasks.length ? "" : " cs-mainChatLog--status"}`,
                  role: "log",
                  "aria-live": "polite",
                  "aria-label": "\u4E3B Bot \u6D88\u606F",
                  children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-chatStream", children: [
                    chat.phase === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-mainChatState", role: "status", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 16 }),
                      " \u6B63\u5728\u8BFB\u53D6\u5BF9\u8BDD\u2026"
                    ] }) : null,
                    chat.phase === "unavailable" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Notice, { tone: "info", icon: "info", children: "\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u5BF9\u8BDD\uFF1B\u53D1\u9001\u4ECD\u4F1A\u8FDB\u5165\u540C\u4E00\u4E2A\u4E3B Bot \u4F1A\u8BDD\u3002" }) : null,
                    chat.phase === "error" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      Notice,
                      {
                        tone: "warning",
                        icon: "alert",
                        action: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", icon: "refresh", onClick: chat.retry, children: "\u91CD\u65B0\u8BFB\u53D6" }),
                        children: chat.error || "\u8BFB\u53D6\u5BF9\u8BDD\u5931\u8D25\u3002"
                      }
                    ) : null,
                    chat.phase === "ready" && chat.hasMore ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-mainChatOlder", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", size: "sm", loading: chat.loadingOlder, loadingLabel: "\u52A0\u8F7D\u4E2D\u2026", onClick: chat.loadOlder, children: "\u52A0\u8F7D\u66F4\u65E9\u6D88\u606F" }) }) : null,
                    chat.messages.map((message) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                      "article",
                      {
                        className: `cs-chatMsg cs-chatMsg--${message.role}`,
                        "aria-label": message.role === "user" ? "\u4F60\u7684\u6D88\u606F" : "\u4E3B Bot \u7684\u56DE\u590D",
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-chatMeta", children: [
                            message.role === "assistant" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-chatAvatar", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "sparkle", size: 13 }) }) : null,
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-chatAuthor", children: message.role === "assistant" ? "\u4E3B Bot" : "\u4F60" })
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-chatBubble", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Markdown, { text: message.text, className: "cs-chatText" }),
                            message.attachments.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-chatFiles", "aria-label": "\u6D88\u606F\u4E2D\u7684\u9644\u4EF6", children: message.attachments.map((attachment, index) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-briefFile", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: attachment.kind === "image" ? "image" : "file", size: 13 }),
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: attachment.name })
                            ] }, `${message.key}-${index}`)) }) : null
                          ] })
                        ]
                      },
                      message.key
                    )),
                    chat.running ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-mainChatState", role: "status", "aria-live": "polite", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 14 }),
                      " \u4E3B Bot \u6B63\u5728\u5904\u7406\u2026"
                    ] }) : null,
                    chat.sessionError ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Notice, { tone: "warning", icon: "alert", children: chat.sessionError }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      ConversationTaskPanel,
                      {
                        tasks: conversationTasks,
                        artifacts: artifactIndex,
                        total: conversationTasksAll.length,
                        showingAll: showAllTasks,
                        onPreviewBrief: setBriefPreviewId,
                        onPreviewArtifact: (creationId, artifactPath) => setArtifactPreview({ creationId, path: artifactPath }),
                        onToggleAll: () => setShowAllTasks((value) => !value)
                      }
                    )
                  ] })
                }
              ) : null,
              waiting ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-waitingStrip", role: "status", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-waitingIcon", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "flow", size: 16 }) }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-waitingText", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-waitingTitle", children: [
                  "\u300C",
                  waiting.roleName,
                  "\u300D\u6B63\u5728\u751F\u6210\u4EFB\u52A1\u4E66"
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", onClick: () => {
                  void onOpenSession(waiting.briefSessionId);
                }, disabled: busy, children: "\u67E5\u770B\u4F1A\u8BDD" })
              ] }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                "form",
                {
                  className: `cs-composer cs-chatComposer${chatIsEmpty ? " cs-chatComposer--start" : ""}`,
                  onSubmit: sendMainMessage,
                  onPaste: handleComposerPaste,
                  "aria-label": "\u4E3B Bot \u6D88\u606F\u8F93\u5165",
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("label", { className: "cs-srOnly", htmlFor: "cs-creation-idea", children: "\u7ED9\u4E3B Bot \u7684\u6D88\u606F" }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      TextArea,
                      {
                        id: "cs-creation-idea",
                        className: "cs-composerInput",
                        value: idea,
                        disabled: composerLocked,
                        onChange: (event) => setIdea(event.target.value),
                        onKeyDown: (event) => {
                          if (event.key !== "Enter" || event.shiftKey) return;
                          if (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229 || event.nativeEvent?.keyCode === 229) return;
                          event.preventDefault();
                          void sendMainMessage();
                        },
                        placeholder: "\u7ED9\u4E3B Bot \u53D1\u6D88\u606F\u2026",
                        "aria-label": "\u7ED9\u4E3B Bot \u53D1\u6D88\u606F",
                        maxLength: 8e3,
                        rows: chatIsEmpty ? 5 : 2
                      }
                    ),
                    draftAttachments.length || uploading || attachmentError ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-composerAttachments", children: [
                      draftAttachments.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-attachmentList", "aria-label": "\u5DF2\u6DFB\u52A0\u9644\u4EF6", children: draftAttachments.map((attachment) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-attachmentChip", title: `${attachment.name} \xB7 ${attachmentMeta(attachment)}`, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-attachmentIcon", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: attachmentIcon(attachment), size: 14 }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-attachmentText", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-attachmentName", children: attachment.name }),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-attachmentMeta", children: attachmentMeta(attachment) })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          IconButton,
                          {
                            icon: "close",
                            iconSize: 12,
                            label: `\u79FB\u9664\u9644\u4EF6 ${attachment.name}`,
                            title: "\u79FB\u9664\u9644\u4EF6",
                            className: "cs-attachmentRemove",
                            onClick: () => {
                              void removeAttachment(attachment);
                            },
                            disabled: composerLocked
                          }
                        )
                      ] }, attachment.id)) }) : null,
                      uploading ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-attachmentUploading", role: "status", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Spinner, { size: 13 }),
                        " \u6B63\u5728\u6DFB\u52A0\u9644\u4EF6\u2026"
                      ] }) : null,
                      attachmentError ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(InlineError, { children: attachmentError }) : null
                    ] }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-composerBar", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-composerControls", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          Button,
                          {
                            className: "cs-attachBtn cs-iconAction",
                            icon: "paperclip",
                            iconSize: 16,
                            loading: uploading,
                            onClick: () => fileInputRef.current?.click(),
                            disabled: attachDisabled,
                            "aria-label": "\u6DFB\u52A0\u9644\u4EF6",
                            title: draftAttachments.length >= MAX_CREATION_ATTACHMENTS ? `\u6700\u591A\u5DF2\u6DFB\u52A0 ${MAX_CREATION_ATTACHMENTS} \u4E2A\u9644\u4EF6` : `\u6DFB\u52A0\u56FE\u7247\u6216\u6587\u4EF6\uFF08\u5355\u4E2A\u4E0D\u8D85\u8FC7 ${sizeLabel(MAX_ATTACHMENT_BYTES)}\uFF09`
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          FileInput,
                          {
                            inputRef: fileInputRef,
                            type: "file",
                            multiple: true,
                            label: "\u4E0A\u4F20\u56FE\u7247\u6216\u6587\u4EF6",
                            disabled: composerLocked,
                            onChange: (event) => {
                              const files = Array.from(event.target.files ?? []);
                              void uploadFiles(files);
                            }
                          }
                        )
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-composerActions", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MainModelPicker, { mainBot, runAction, busy: busy || working || uploading }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          Button,
                          {
                            variant: "quiet",
                            className: "cs-draftSave cs-iconAction",
                            icon: "eraser",
                            iconSize: 16,
                            onClick: () => {
                              void clearDraft();
                            },
                            disabled: composerLocked || !idea.trim() && !draftAttachments.length,
                            "aria-label": "\u6E05\u7A7A\u8F93\u5165",
                            title: "\u6E05\u7A7A\u6D88\u606F\u548C\u9644\u4EF6"
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          Button,
                          {
                            type: "submit",
                            variant: "primary",
                            icon: "arrowRight",
                            className: "cs-composerSend",
                            loading: working,
                            loadingLabel: "\u53D1\u9001\u4E2D\u2026",
                            disabled: !canSend,
                            children: "\u53D1\u9001"
                          }
                        )
                      ] })
                    ] })
                  ]
                }
              )
            ] }) }),
            workbench ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
              Drawer,
              {
                title: "\u5DE5\u4F5C\u53F0",
                onClose: closeWorkbench,
                footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-workbenchMemory", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-workbenchMemoryTitle", children: "\u957F\u671F\u8BB0\u5FC6" }),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("a", { className: "cs-linkBtn", href: MEMOS_VIEWER_URL, target: "_blank", rel: "noopener noreferrer", children: [
                    "MemOS Viewer",
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "arrowRight", size: 13 })
                  ] })
                ] }),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                    SegmentedControl,
                    {
                      ariaLabel: "\u5DE5\u4F5C\u53F0\u5206\u533A",
                      variant: "tabs",
                      value: workbench,
                      onChange: (next) => setWorkbench(next),
                      items: workbenchTabs
                    }
                  ),
                  workbench === "approvals" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-workbenchPane", "aria-label": "\u5F85\u786E\u8BA4", children: [
                    decisionNote ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Notice, { tone: "info", children: decisionNote }) : null,
                    pendingApprovals.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      MainApprovalList,
                      {
                        approvals: pendingApprovals,
                        decidingId,
                        busy,
                        onDecide: (approval, approved) => {
                          void decide(approval, approved);
                        }
                      }
                    ) : null,
                    pending.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefQueue", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-briefQueueHead", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-mainItemTitle", children: "\u5F85\u786E\u8BA4\u4EFB\u52A1\u4E66" }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-mainCount", children: [
                          pending.length,
                          " \u9879"
                        ] })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-mainCards", children: pending.map((item) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(Card, { className: "cs-mainApproval", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-mainApprovalHead", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-mainItemTitle", children: item.brief?.title?.trim() || excerpt(item.idea, 48) }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-mainItemSub", children: [
                              item.roleName,
                              item.channelNames.length ? ` \xB7 ${item.channelNames.join(" \xB7 ")}` : "",
                              " \xB7 ",
                              relativeTime(item.createdAt)
                            ] })
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: "warning", children: "\u4EFB\u52A1\u4E66" })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-mainButtons", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { size: "sm", variant: "primary", onClick: () => reviewBrief(item.id), disabled: busy, children: "\u5BA1\u9605\u4EFB\u52A1\u4E66" }) })
                      ] }, item.id)) })
                    ] }) : null,
                    !pendingTotal ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(EmptyState, { inline: true, icon: "check", title: "\u6CA1\u6709\u7B49\u5F85\u4F60\u786E\u8BA4\u7684\u5361\u7247" }) : null
                  ] }) : null,
                  workbench === "tasks" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-workbenchPane", "aria-label": "\u4EFB\u52A1", children: jobs.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MainJobList, { jobs, onOpenSession }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(EmptyState, { inline: true, icon: "flow", title: "\u8FD8\u6CA1\u6709\u4EFB\u52A1" }) }) : null,
                  workbench === "records" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-workbenchPane", "aria-label": "\u521B\u4F5C\u8BB0\u5F55", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      SegmentedControl,
                      {
                        ariaLabel: "\u7B5B\u9009\u521B\u4F5C\u8BB0\u5F55",
                        variant: "compact",
                        value: recordFilter,
                        onChange: (next) => setRecordFilter(next),
                        items: [
                          { value: "current", label: "\u5F53\u524D", count: currentCount },
                          { value: "archived", label: "\u5DF2\u5F52\u6863", count: archivedCount },
                          { value: "all", label: "\u5168\u90E8", count: creations.length }
                        ]
                      }
                    ),
                    visibleCreations.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Card, { as: "div", className: "cs-sessionList", children: visibleCreations.map((creation) => {
                      const stage = stageOf(creation);
                      const title = creation.brief?.title || excerpt(creation.idea, 30);
                      const archived = Boolean(creation.archivedAt);
                      const attachments = creation.attachments ?? [];
                      return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("article", { className: "cs-sessionRow", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(RoleAvatar, { role: { name: creation.roleName } }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-sessionMain", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-sessionTitleRow", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-sessionTitle", children: title }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Badge, { tone: stage.tone, children: stage.label })
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-sessionMeta", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: creation.roleName }),
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: creation.channelNames.join(" \xB7 ") }),
                            attachments.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-sessionAttachmentCount", title: `${attachments.length} \u4E2A\u9644\u4EF6\uFF1A${attachments.map((item) => item.name).join("\u3001")}`, children: [
                              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "paperclip", size: 12 }),
                              attachments.length
                            ] }) : null,
                            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: relativeTime(creation.createdAt) })
                          ] })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-sessionActions", children: [
                          !archived && creation.brief && !creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", size: "sm", onClick: () => reviewBrief(creation.id), disabled: busy, children: "\u5BA1\u9605\u4EFB\u52A1\u4E66" }) : null,
                          creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            Button,
                            {
                              variant: archived ? "quiet" : "primary",
                              size: "sm",
                              onClick: () => {
                                void onOpenSession(creation.executionSessionId);
                              },
                              disabled: busy,
                              children: "\u6253\u5F00\u6267\u884C\u4F1A\u8BDD"
                            }
                          ) : null,
                          !archived && !creation.brief ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", size: "sm", onClick: () => {
                            void onOpenSession(creation.briefSessionId);
                          }, disabled: busy, children: "\u67E5\u770B\u4F1A\u8BDD" }) : null,
                          creation.executionSessionId ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "quiet", size: "sm", onClick: () => {
                            void onOpenSession(creation.briefSessionId);
                          }, disabled: busy, children: "\u4EFB\u52A1\u4E66\u4F1A\u8BDD" }) : null,
                          archived ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            Button,
                            {
                              variant: "quiet",
                              size: "sm",
                              onClick: () => {
                                void restore(creation);
                              },
                              "aria-label": `\u6062\u590D\uFF1A${title}`,
                              title: "\u6062\u590D\u5230\u5F53\u524D\u521B\u4F5C",
                              disabled: busy,
                              children: "\u6062\u590D"
                            }
                          ) : creation.executionSessionId && (creation.completedAt ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            IconButton,
                            {
                              icon: "refresh",
                              label: `\u91CD\u65B0\u6253\u5F00\uFF1A${title}`,
                              title: "\u91CD\u65B0\u6253\u5F00",
                              className: "cs-sessionIconBtn",
                              onClick: () => {
                                void reopen(creation);
                              },
                              disabled: busy
                            }
                          ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            IconButton,
                            {
                              icon: "check",
                              label: `\u6807\u8BB0\u5B8C\u6210\uFF1A${title}`,
                              title: "\u6807\u8BB0\u5B8C\u6210",
                              className: "cs-sessionIconBtn",
                              onClick: () => {
                                void complete(creation);
                              },
                              disabled: busy
                            }
                          )),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            IconButton,
                            {
                              icon: "copy",
                              label: `\u590D\u7528\u4E3A\u5BF9\u8BDD\u8F93\u5165\uFF1A${title}`,
                              title: "\u590D\u7528\u4E3A\u5BF9\u8BDD\u8F93\u5165",
                              className: "cs-sessionIconBtn",
                              onClick: () => {
                                void reuse(creation);
                              },
                              disabled: busy
                            }
                          ),
                          archived ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            IconButton,
                            {
                              icon: "trash",
                              tone: "danger",
                              label: `\u5220\u9664\u8BB0\u5F55\uFF1A${title}`,
                              title: "\u5220\u9664\u8BB0\u5F55",
                              className: "cs-sessionIconBtn",
                              onClick: () => setDeleteTarget(creation),
                              disabled: busy
                            }
                          ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                            IconButton,
                            {
                              icon: "archive",
                              label: `\u5F52\u6863\uFF1A${title}`,
                              title: "\u5F52\u6863",
                              className: "cs-sessionIconBtn",
                              onClick: () => {
                                void archive(creation);
                              },
                              disabled: busy
                            }
                          )
                        ] })
                      ] }, creation.id);
                    }) }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "cs-recordEmpty", children: recordFilter === "archived" ? "\u6CA1\u6709\u5DF2\u5F52\u6863\u7684\u521B\u4F5C\u3002" : filterCount === 0 && archivedCount > 0 ? "\u5F53\u524D\u6CA1\u6709\u521B\u4F5C\uFF0C\u5DF2\u5F52\u6863\u7684\u8BB0\u5F55\u4ECD\u53EF\u6062\u590D\u3002" : "\u8FD8\u6CA1\u6709\u521B\u4F5C\u8BB0\u5F55\u3002" })
                  ] }) : null
                ]
              }
            ) : null,
            conversationDrawer ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(Drawer, { title: "\u4E3B Bot \u5BF9\u8BDD", onClose: closeConversationPanel, children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-conversationPanelHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  SegmentedControl,
                  {
                    ariaLabel: "\u4E3B Bot \u5BF9\u8BDD\u72B6\u6001",
                    variant: "tabs",
                    value: conversationFilter,
                    onChange: (next) => {
                      setConversationFilter(next);
                      setRenamingConversationId("");
                    },
                    items: [
                      { value: "active", label: activeConversations.length ? `\u8FDB\u884C\u4E2D ${activeConversations.length}` : "\u8FDB\u884C\u4E2D" },
                      { value: "archived", label: archivedConversations.length ? `\u5DF2\u5F52\u6863 ${archivedConversations.length}` : "\u5DF2\u5F52\u6863" }
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  Button,
                  {
                    size: "sm",
                    variant: "secondary",
                    icon: "plus",
                    iconSize: 14,
                    onClick: () => {
                      void createConversation();
                    },
                    loading: conversationBusyId === "new",
                    disabled: composerLocked || Boolean(conversationBusyId),
                    children: "\u65B0\u5BF9\u8BDD"
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "cs-conversationHint", children: "\u65B0\u5BF9\u8BDD\u4ECE\u5E72\u51C0\u7684\u4E0A\u4E0B\u6587\u5F00\u59CB\uFF1B\u539F\u5BF9\u8BDD\u7684\u6D88\u606F\u3001\u4EFB\u52A1\u548C\u9644\u4EF6\u5404\u81EA\u4FDD\u7559\uFF0C\u53EF\u968F\u65F6\u5207\u56DE\u3002" }),
              listedConversations.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("ul", { className: "cs-conversationList", "aria-label": conversationFilter === "archived" ? "\u5DF2\u5F52\u6863\u7684\u4E3B Bot \u5BF9\u8BDD" : "\u8FDB\u884C\u4E2D\u7684\u4E3B Bot \u5BF9\u8BDD", children: listedConversations.map((conversation) => {
                const isCurrent = conversation.id === activeConversationId;
                const activeWork = conversationActiveWork(conversation);
                const hasHistory = conversationHasHistory(conversation);
                const busyConversation = Boolean(conversationBusyId);
                const archiveTitle = activeWork ? "\u8FD9\u6BB5\u5BF9\u8BDD\u8FD8\u6709\u8FDB\u884C\u4E2D\u7684\u4EFB\u52A1\u6216\u5F85\u786E\u8BA4\u4E8B\u9879\uFF0C\u5904\u7406\u540E\u518D\u5F52\u6863\u3002" : isCurrent && chat.running ? "\u5F53\u524D\u5BF9\u8BDD\u4ECD\u5728\u56DE\u590D\uFF0C\u8BF7\u7A0D\u540E\u5F52\u6863\u3002" : "\u5F52\u6863\u540E\u53EF\u5728\u300C\u5DF2\u5F52\u6863\u300D\u4E2D\u6062\u590D\u3002";
                const deleteTitle = hasHistory ? "\u8FD9\u6BB5\u5BF9\u8BDD\u5DF2\u6709\u4EFB\u52A1\u8BB0\u5F55\uFF0C\u53EA\u80FD\u5F52\u6863\uFF0C\u4E0D\u80FD\u5220\u9664\u3002" : "\u5220\u9664\u8FD9\u6761\u7A7A\u5BF9\u8BDD\u8BB0\u5F55";
                return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("li", { className: `cs-conversationRow${isCurrent ? " cs-conversationRow--current" : ""}`, children: renamingConversationId === conversation.id ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                  "form",
                  {
                    className: "cs-conversationRename",
                    onSubmit: (event) => {
                      void saveConversationName(conversation, event);
                    },
                    "aria-label": "\u91CD\u547D\u540D\u5BF9\u8BDD",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        TextInput,
                        {
                          className: "cs-conversationRenameInput",
                          value: renameValue,
                          onChange: (event) => setRenameValue(event.target.value),
                          maxLength: 60,
                          "aria-label": "\u5BF9\u8BDD\u6807\u9898",
                          disabled: busyConversation,
                          autoFocus: true
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { type: "submit", size: "sm", variant: "primary", loading: conversationBusyId === conversation.id, disabled: busyConversation || !renameValue.trim(), children: "\u4FDD\u5B58" }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        Button,
                        {
                          size: "sm",
                          variant: "quiet",
                          onClick: () => {
                            setRenamingConversationId("");
                            setRenameValue("");
                          },
                          disabled: busyConversation,
                          children: "\u53D6\u6D88"
                        }
                      )
                    ]
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: "cs-conversationOpen",
                      onClick: () => {
                        void selectConversation(conversation);
                      },
                      disabled: busyConversation,
                      "aria-current": isCurrent ? "true" : void 0,
                      title: isCurrent ? "\u5F53\u524D\u5BF9\u8BDD" : `\u5207\u6362\u5230\u300C${conversation.title}\u300D`,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "cs-conversationName", children: conversation.title }),
                        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "cs-conversationMeta", children: [
                          isCurrent ? "\u5F53\u524D\u5BF9\u8BDD" : conversation.sessionId ? "\u5DF2\u5F00\u59CB" : "\u5C1A\u672A\u53D1\u9001",
                          activeWork ? " \xB7 \u6709\u5F85\u5904\u7406\u4EFB\u52A1" : "",
                          " \xB7 ",
                          relativeTime(conversation.lastActiveAt)
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "cs-conversationRowActions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      IconButton,
                      {
                        icon: "edit",
                        iconSize: 14,
                        label: `\u91CD\u547D\u540D\u5BF9\u8BDD\uFF1A${conversation.title}`,
                        title: "\u91CD\u547D\u540D",
                        onClick: () => beginRenameConversation(conversation),
                        disabled: busyConversation
                      }
                    ),
                    conversationFilter === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        IconButton,
                        {
                          icon: "refresh",
                          iconSize: 14,
                          label: `\u6062\u590D\u5BF9\u8BDD\uFF1A${conversation.title}`,
                          title: "\u6062\u590D\u5230\u8FDB\u884C\u4E2D",
                          onClick: () => {
                            void restoreConversation(conversation);
                          },
                          disabled: busyConversation
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        IconButton,
                        {
                          icon: "trash",
                          tone: "danger",
                          iconSize: 14,
                          label: `\u5220\u9664\u5BF9\u8BDD\uFF1A${conversation.title}`,
                          title: deleteTitle,
                          onClick: () => setDeleteConversationTarget(conversation),
                          disabled: busyConversation || hasHistory
                        }
                      )
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      IconButton,
                      {
                        icon: "archive",
                        iconSize: 14,
                        label: `\u5F52\u6863\u5BF9\u8BDD\uFF1A${conversation.title}`,
                        title: archiveTitle,
                        onClick: () => {
                          void archiveConversation(conversation);
                        },
                        disabled: busyConversation || activeWork || isCurrent && chat.running
                      }
                    )
                  ] })
                ] }) }, conversation.id);
              }) }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                EmptyState,
                {
                  inline: true,
                  icon: conversationFilter === "archived" ? "archive" : "sparkle",
                  title: conversationFilter === "archived" ? "\u6CA1\u6709\u5DF2\u5F52\u6863\u7684\u5BF9\u8BDD" : "\u8FD8\u6CA1\u6709\u4E3B Bot \u5BF9\u8BDD",
                  description: conversationFilter === "archived" ? "\u5F52\u6863\u7684\u5BF9\u8BDD\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\uFF0C\u53EF\u6062\u590D\u6216\u6E05\u7406\u7A7A\u8349\u7A3F\u3002" : "\u70B9\u300C\u65B0\u5BF9\u8BDD\u300D\uFF0C\u6216\u5728\u8F93\u5165\u6846\u53D1\u9001\u7B2C\u4E00\u6761\u6D88\u606F\u5F00\u59CB\u3002"
                }
              )
            ] }) : null,
            deleteConversationTarget ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              ConfirmDialog,
              {
                title: "\u5220\u9664\u8FD9\u6BB5\u5BF9\u8BDD\uFF1F",
                message: `\u5C06\u5220\u9664\u300C${deleteConversationTarget.title}\u300D\u7684\u96D5\u9F99\u9601\u5BF9\u8BDD\u8BB0\u5F55\uFF1BDSH \u539F\u751F\u4F1A\u8BDD\u4E0D\u4F1A\u88AB\u5220\u9664\u3002\u5DF2\u6709\u4EFB\u52A1\u8BB0\u5F55\u7684\u5BF9\u8BDD\u53EA\u80FD\u5F52\u6863\uFF0C\u4E0D\u80FD\u5220\u9664\u3002`,
                confirmLabel: "\u5220\u9664\u5BF9\u8BDD",
                busy: conversationBusyId === deleteConversationTarget.id,
                onCancel: () => setDeleteConversationTarget(null),
                onConfirm: () => {
                  void deleteConversation();
                }
              }
            ) : null,
            briefPreviewCreation?.brief ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              TaskBriefPreviewModal,
              {
                creation: briefPreviewCreation,
                onClose: () => setBriefPreviewId(null),
                onReview: () => {
                  setBriefPreviewId(null);
                  reviewBrief(briefPreviewCreation.id);
                }
              }
            ) : null,
            artifactPreviewCreation && artifactPreviewItem ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              ArtifactPreviewModal,
              {
                creation: artifactPreviewCreation,
                artifact: artifactPreviewItem,
                onClose: () => setArtifactPreview(null)
              }
            ) : null,
            pendingQuestion ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(MainQuestionDialog, { pending: pendingQuestion }, pendingQuestion.key) : null,
            deleteTarget ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              ConfirmDialog,
              {
                title: "\u5220\u9664\u521B\u4F5C\u8BB0\u5F55",
                message: "\u53EA\u5220\u9664\u96D5\u9F99\u9601\u91CC\u7684\u8FD9\u6761\u8BB0\u5F55\uFF0CDSH \u539F\u4F1A\u8BDD\u4E0D\u4F1A\u88AB\u5220\u9664\u3002",
                confirmLabel: "\u5220\u9664\u8BB0\u5F55",
                onCancel: () => setDeleteTarget(null),
                onConfirm: () => {
                  void deleteRecord(deleteTarget);
                },
                busy
              }
            ) : null
          ] });
        }
        return { CreatePage, BriefReview };
      }

      // src/client/skill-diff.ts
      var SKILL_DIFF_CONTEXT = 3;
      var SKILL_DIFF_LCS_LIMIT = 15e5;
      function normalizeContent(content) {
        return content.replace(/\r\n?/g, "\n");
      }
      function displayLines(content) {
        if (content === "") return [];
        const lines = content.split("\n");
        if (lines[lines.length - 1] === "") lines.pop();
        return lines;
      }
      function rawLineOperations(oldLines, newLines) {
        let prefix = 0;
        while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix += 1;
        let suffix = 0;
        while (suffix < oldLines.length - prefix && suffix < newLines.length - prefix && oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]) suffix += 1;
        const oldMiddle = oldLines.slice(prefix, oldLines.length - suffix);
        const newMiddle = newLines.slice(prefix, newLines.length - suffix);
        const n = oldMiddle.length;
        const m = newMiddle.length;
        const ops = [];
        for (let i2 = 0; i2 < prefix; i2 += 1) ops.push({ kind: "equal", text: oldLines[i2] });
        if (n === 0 || m === 0) {
          for (const text of oldMiddle) ops.push({ kind: "del", text });
          for (const text of newMiddle) ops.push({ kind: "add", text });
        } else if (n * m > SKILL_DIFF_LCS_LIMIT) {
          for (const text of oldMiddle) ops.push({ kind: "del", text });
          for (const text of newMiddle) ops.push({ kind: "add", text });
        } else {
          const stride = m + 1;
          const lcs = new Uint16Array((n + 1) * stride);
          for (let i3 = n - 1; i3 >= 0; i3 -= 1) {
            for (let j2 = m - 1; j2 >= 0; j2 -= 1) {
              lcs[i3 * stride + j2] = oldMiddle[i3] === newMiddle[j2] ? lcs[(i3 + 1) * stride + j2 + 1] + 1 : Math.max(lcs[(i3 + 1) * stride + j2], lcs[i3 * stride + j2 + 1]);
            }
          }
          let i2 = 0;
          let j = 0;
          while (i2 < n && j < m) {
            if (oldMiddle[i2] === newMiddle[j]) {
              ops.push({ kind: "equal", text: oldMiddle[i2] });
              i2 += 1;
              j += 1;
            } else if (lcs[(i2 + 1) * stride + j] >= lcs[i2 * stride + j + 1]) {
              ops.push({ kind: "del", text: oldMiddle[i2] });
              i2 += 1;
            } else {
              ops.push({ kind: "add", text: newMiddle[j] });
              j += 1;
            }
          }
          while (i2 < n) ops.push({ kind: "del", text: oldMiddle[i2++] });
          while (j < m) ops.push({ kind: "add", text: newMiddle[j++] });
        }
        for (let i2 = oldLines.length - suffix; i2 < oldLines.length; i2 += 1) ops.push({ kind: "equal", text: oldLines[i2] });
        return ops;
      }
      function annotate(ops) {
        let oldLine = 1;
        let newLine = 1;
        return ops.map((op) => {
          if (op.kind === "equal") {
            const line2 = { kind: "equal", oldLine, newLine, text: op.text };
            oldLine += 1;
            newLine += 1;
            return line2;
          }
          if (op.kind === "del") {
            const line2 = { kind: "del", oldLine, newLine: null, text: op.text };
            oldLine += 1;
            return line2;
          }
          const line = { kind: "add", oldLine: null, newLine, text: op.text };
          newLine += 1;
          return line;
        });
      }
      function foldUnchanged(annotated) {
        if (!annotated.some((line) => line.kind === "add" || line.kind === "del")) return annotated;
        const keep = new Uint8Array(annotated.length);
        annotated.forEach((line, index2) => {
          if (line.kind !== "add" && line.kind !== "del") return;
          const start = Math.max(0, index2 - SKILL_DIFF_CONTEXT);
          const end = Math.min(annotated.length - 1, index2 + SKILL_DIFF_CONTEXT);
          for (let cursor = start; cursor <= end; cursor += 1) keep[cursor] = 1;
        });
        const folded = [];
        let index = 0;
        while (index < annotated.length) {
          if (keep[index]) {
            folded.push(annotated[index]);
            index += 1;
            continue;
          }
          let end = index;
          while (end < annotated.length && !keep[end]) end += 1;
          const hiddenLines = end - index;
          folded.push({
            kind: "gap",
            oldLine: null,
            newLine: null,
            text: `\u22EF \u9690\u85CF ${hiddenLines} \u884C\u672A\u53D8\u66F4\u5185\u5BB9`,
            hiddenLines
          });
          index = end;
        }
        return folded;
      }
      function equalLines(lines) {
        return lines.map((text, index) => ({ kind: "equal", oldLine: index + 1, newLine: index + 1, text }));
      }
      function pathOrder(a, b) {
        if (a === b) return 0;
        if (a === "SKILL.md") return -1;
        if (b === "SKILL.md") return 1;
        return a < b ? -1 : 1;
      }
      function diffSkillFiles(a, b) {
        const oldByPath = new Map(a.map((file) => [file.path, file]));
        const newByPath = new Map(b.map((file) => [file.path, file]));
        const paths = [.../* @__PURE__ */ new Set([...oldByPath.keys(), ...newByPath.keys()])].sort(pathOrder);
        const files = [];
        const summary = { addedFiles: 0, removedFiles: 0, modifiedFiles: 0, unchangedFiles: 0, addedLines: 0, removedLines: 0 };
        for (const path of paths) {
          const oldFile = oldByPath.get(path);
          const newFile = newByPath.get(path);
          let status;
          let addedLines = 0;
          let removedLines = 0;
          let lines;
          if (!oldFile) {
            status = "added";
            const newLines = displayLines(normalizeContent(newFile.content));
            addedLines = newLines.length;
            lines = newLines.map((text, index) => ({ kind: "add", oldLine: null, newLine: index + 1, text }));
          } else if (!newFile) {
            status = "removed";
            const oldLines = displayLines(normalizeContent(oldFile.content));
            removedLines = oldLines.length;
            lines = oldLines.map((text, index) => ({ kind: "del", oldLine: index + 1, newLine: null, text }));
          } else {
            const oldText = normalizeContent(oldFile.content);
            const newText = normalizeContent(newFile.content);
            if (oldText === newText) {
              status = "unchanged";
              lines = equalLines(displayLines(oldText));
            } else {
              status = "modified";
              const annotated = annotate(rawLineOperations(displayLines(oldText), displayLines(newText)));
              addedLines = annotated.filter((line) => line.kind === "add").length;
              removedLines = annotated.filter((line) => line.kind === "del").length;
              lines = foldUnchanged(annotated);
              if (oldText.endsWith("\n") !== newText.endsWith("\n")) {
                lines.push({
                  kind: "note",
                  oldLine: null,
                  newLine: null,
                  text: `\u6587\u4EF6\u672B\u5C3E\u6362\u884C\u4E0D\u540C\uFF08A ${oldText.endsWith("\n") ? "\u6709" : "\u65E0"}\uFF0CB ${newText.endsWith("\n") ? "\u6709" : "\u65E0"}\uFF09`
                });
              }
            }
          }
          if (status === "added") summary.addedFiles += 1;
          else if (status === "removed") summary.removedFiles += 1;
          else if (status === "modified") summary.modifiedFiles += 1;
          else summary.unchangedFiles += 1;
          summary.addedLines += addedLines;
          summary.removedLines += removedLines;
          files.push({ path, status, addedLines, removedLines, lines });
        }
        return { files, ...summary };
      }

      // node_modules/.pnpm/fflate@0.8.4/node_modules/fflate/esm/browser.js
      var u8 = Uint8Array;
      var u16 = Uint16Array;
      var i32 = Int32Array;
      var fleb = new u8([
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        1,
        1,
        1,
        2,
        2,
        2,
        2,
        3,
        3,
        3,
        3,
        4,
        4,
        4,
        4,
        5,
        5,
        5,
        5,
        0,
        /* unused */
        0,
        0,
        /* impossible */
        0
      ]);
      var fdeb = new u8([
        0,
        0,
        0,
        0,
        1,
        1,
        2,
        2,
        3,
        3,
        4,
        4,
        5,
        5,
        6,
        6,
        7,
        7,
        8,
        8,
        9,
        9,
        10,
        10,
        11,
        11,
        12,
        12,
        13,
        13,
        /* unused */
        0,
        0
      ]);
      var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
      var freb = function(eb, start) {
        var b = new u16(31);
        for (var i2 = 0; i2 < 31; ++i2) {
          b[i2] = start += 1 << eb[i2 - 1];
        }
        var r = new i32(b[30]);
        for (var i2 = 1; i2 < 30; ++i2) {
          for (var j = b[i2]; j < b[i2 + 1]; ++j) {
            r[j] = j - b[i2] << 5 | i2;
          }
        }
        return { b, r };
      };
      var _a = freb(fleb, 2);
      var fl = _a.b;
      var revfl = _a.r;
      fl[28] = 258, revfl[258] = 28;
      var _b = freb(fdeb, 0);
      var fd = _b.b;
      var revfd = _b.r;
      var rev = new u16(32768);
      for (i = 0; i < 32768; ++i) {
        x = (i & 43690) >> 1 | (i & 21845) << 1;
        x = (x & 52428) >> 2 | (x & 13107) << 2;
        x = (x & 61680) >> 4 | (x & 3855) << 4;
        rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
      }
      var x;
      var i;
      var hMap = (function(cd, mb, r) {
        var s = cd.length;
        var i2 = 0;
        var l = new u16(mb);
        for (; i2 < s; ++i2) {
          if (cd[i2])
            ++l[cd[i2] - 1];
        }
        var le = new u16(mb);
        for (i2 = 1; i2 < mb; ++i2) {
          le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
        }
        var co;
        if (r) {
          co = new u16(1 << mb);
          var rvb = 15 - mb;
          for (i2 = 0; i2 < s; ++i2) {
            if (cd[i2]) {
              var sv = i2 << 4 | cd[i2];
              var r_1 = mb - cd[i2];
              var v = le[cd[i2] - 1]++ << r_1;
              for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
                co[rev[v] >> rvb] = sv;
              }
            }
          }
        } else {
          co = new u16(s);
          for (i2 = 0; i2 < s; ++i2) {
            if (cd[i2]) {
              co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
            }
          }
        }
        return co;
      });
      var flt = new u8(288);
      for (i = 0; i < 144; ++i)
        flt[i] = 8;
      var i;
      for (i = 144; i < 256; ++i)
        flt[i] = 9;
      var i;
      for (i = 256; i < 280; ++i)
        flt[i] = 7;
      var i;
      for (i = 280; i < 288; ++i)
        flt[i] = 8;
      var i;
      var fdt = new u8(32);
      for (i = 0; i < 32; ++i)
        fdt[i] = 5;
      var i;
      var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
      var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
      var max = function(a) {
        var m = a[0];
        for (var i2 = 1; i2 < a.length; ++i2) {
          if (a[i2] > m)
            m = a[i2];
        }
        return m;
      };
      var bits = function(d, p, m) {
        var o = p / 8 | 0;
        return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
      };
      var bits16 = function(d, p) {
        var o = p / 8 | 0;
        return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
      };
      var shft = function(p) {
        return (p + 7) / 8 | 0;
      };
      var slc = function(v, s, e) {
        if (s == null || s < 0)
          s = 0;
        if (e == null || e > v.length)
          e = v.length;
        return new u8(v.subarray(s, e));
      };
      var ec = [
        "unexpected EOF",
        "invalid block type",
        "invalid length/literal",
        "invalid distance",
        "stream finished",
        "no stream handler",
        ,
        // determined by compression function
        "no callback",
        "invalid UTF-8 data",
        "invalid extra field",
        "date not in range 1980-2099",
        "filename too long",
        "stream finishing",
        "invalid zip data",
        // determined by unknown compression method
        "comment too long"
      ];
      var err = function(ind, msg, nt) {
        var e = new Error(msg || ec[ind]);
        e.code = ind;
        if (Error.captureStackTrace)
          Error.captureStackTrace(e, err);
        if (!nt)
          throw e;
        return e;
      };
      var inflt = function(dat, st, buf, dict) {
        var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
        var noBuf = !buf, fst = st.i;
        var resize = noBuf || fst != 2;
        var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
        if (!sl || final && !lm)
          return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
        if (noBuf)
          buf = new u8(sl * 3);
        var cbuf = function(l2) {
          var bl = buf.length;
          if (l2 > bl) {
            var nbuf = new u8(Math.max(bl * 2, l2));
            nbuf.set(buf);
            buf = nbuf;
          }
        };
        do {
          if (!lm) {
            final = bits(dat, pos, 1);
            var type = bits(dat, pos + 1, 3);
            pos += 3;
            if (!type) {
              var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
              if (t > sl) {
                if (fst)
                  err(0);
                break;
              }
              if (resize)
                cbuf(bt + l);
              buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
              st.b = bt += l, st.p = pos = t * 8, st.f = final;
              continue;
            } else if (type == 1)
              lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
            else if (type == 2) {
              var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
              var tl = hLit + bits(dat, pos + 5, 31) + 1;
              pos += 14;
              var ldt = new u8(tl);
              var clt = new u8(19);
              for (var i2 = 0; i2 < hcLen; ++i2) {
                clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
              }
              pos += hcLen * 3;
              var clb = max(clt), clbmsk = (1 << clb) - 1;
              var clm = hMap(clt, clb, 1);
              for (var i2 = 0; i2 < tl; ) {
                var r = clm[bits(dat, pos, clbmsk)];
                pos += r & 15;
                var s = r >> 4;
                if (s < 16) {
                  ldt[i2++] = s;
                } else {
                  var c = 0, n = 0;
                  if (s == 16)
                    n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
                  else if (s == 17)
                    n = 3 + bits(dat, pos, 7), pos += 3;
                  else if (s == 18)
                    n = 11 + bits(dat, pos, 127), pos += 7;
                  while (n--)
                    ldt[i2++] = c;
                }
              }
              var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
              lbt = max(lt);
              dbt = max(dt);
              lm = hMap(lt, lbt, 1);
              dm = hMap(dt, dbt, 1);
            } else
              err(1);
            if (pos > tbts) {
              if (fst)
                err(0);
              break;
            }
          }
          if (resize)
            cbuf(bt + 131072);
          var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
          var lpos = pos;
          for (; ; lpos = pos) {
            var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
            pos += c & 15;
            if (pos > tbts) {
              if (fst)
                err(0);
              break;
            }
            if (!c)
              err(2);
            if (sym < 256)
              buf[bt++] = sym;
            else if (sym == 256) {
              lpos = pos, lm = null;
              break;
            } else {
              var add = sym - 254;
              if (sym > 264) {
                var i2 = sym - 257, b = fleb[i2];
                add = bits(dat, pos, (1 << b) - 1) + fl[i2];
                pos += b;
              }
              var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
              if (!d)
                err(3);
              pos += d & 15;
              var dt = fd[dsym];
              if (dsym > 3) {
                var b = fdeb[dsym];
                dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
              }
              if (pos > tbts) {
                if (fst)
                  err(0);
                break;
              }
              if (resize)
                cbuf(bt + 131072);
              var end = bt + add;
              if (bt < dt) {
                var shift = dl - dt, dend = Math.min(dt, end);
                if (shift + bt < 0)
                  err(3);
                for (; bt < dend; ++bt)
                  buf[bt] = dict[shift + bt];
              }
              for (; bt < end; ++bt)
                buf[bt] = buf[bt - dt];
            }
          }
          st.l = lm, st.p = lpos, st.b = bt, st.f = final;
          if (lm)
            final = 1, st.m = lbt, st.d = dm, st.n = dbt;
        } while (!final && (resize || bt < buf.length));
        return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
      };
      var et = /* @__PURE__ */ new u8(0);
      var b2 = function(d, b) {
        return d[b] | d[b + 1] << 8;
      };
      var b4 = function(d, b) {
        return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
      };
      var b8 = function(d, b) {
        return b4(d, b) + b4(d, b + 4) * 4294967296;
      };
      function inflateSync(data, opts) {
        return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
      }
      var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
      var tds = 0;
      try {
        td.decode(et, { stream: true });
        tds = 1;
      } catch (e) {
      }
      var dutf8 = function(d) {
        for (var r = "", i2 = 0; ; ) {
          var c = d[i2++];
          var eb = (c > 127) + (c > 223) + (c > 239);
          if (i2 + eb > d.length)
            return { s: r, r: slc(d, i2 - 1) };
          if (!eb)
            r += String.fromCharCode(c);
          else if (eb == 3) {
            c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
          } else if (eb & 1)
            r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
          else
            r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
        }
      };
      function strFromU8(dat, latin1) {
        if (latin1) {
          var r = "";
          for (var i2 = 0; i2 < dat.length; i2 += 16384)
            r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
          return r;
        } else if (td) {
          return td.decode(dat);
        } else {
          var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
          if (r.length)
            err(8);
          return s;
        }
      }
      var slzh = function(d, b) {
        return b + 30 + b2(d, b + 26) + b2(d, b + 28);
      };
      var dzs = function(d, u, c) {
        return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
      };
      var rzd = function(e) {
        return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
      };
      var zh = function(d, b, c) {
        var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
        var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
        return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
      };
      var z64hs = function(d, b, l, sc, su, off) {
        var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
        var nf = nsc + nsu + noff;
        if (nf) {
          for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
            if (b2(d, b) == 1) {
              return [
                nsc ? b8(d, b + 4 + 8 * nsu) : sc,
                nsu ? b8(d, b + 4) : su,
                noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
                1
              ];
            }
          }
        }
        return [sc, su, off, 0];
      };
      function unzipSync(data, opts) {
        var files = /* @__PURE__ */ Object.create(null);
        var l = data.length;
        var e = l - 22;
        for (; b4(data, e) != 101010256; --e) {
          if (e < 0 || l - e > 65558)
            err(13);
        }
        ;
        var c = b2(data, e + 8);
        var o = b4(data, e + 16);
        if (b4(data, e - 20) == 117853008) {
          var ze = b8(data, e - 12);
          if (b4(data, ze) == 101075792) {
            c = b4(data, ze + 32);
            o = b8(data, ze + 48);
          }
        }
        if (!c)
          return files;
        var fltr = opts && opts.filter;
        var fnd = opts && opts.filenameDecoder;
        for (var i2 = 0; i2 < c; ++i2) {
          var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
          o = no;
          if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
            err(13);
          if (!fltr || fltr({
            name: fn,
            compression: c_1,
            mtime: mtm,
            attrs: ea,
            size: sc,
            originalSize: su
          })) {
            if (!c_1)
              files[fn] = slc(data, b, b + sc);
            else if (c_1 == 8)
              files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
            else
              err(14, "unknown compression type " + c_1);
          }
        }
        return files;
      }

      // src/client/skill-upload.ts
      var MAX_ZIP_BYTES = 3 * 1024 * 1024;
      var MAX_ZIP_ENTRY_BYTES = 512 * 1024;
      var MAX_ZIP_UNPACKED_BYTES = 2 * 1024 * 1024;
      var MAX_ZIP_ENTRIES = 40;
      async function bytesOf(file) {
        return new Uint8Array(await file.arrayBuffer());
      }
      function normalizePath(input) {
        return input.replace(/\\/g, "/").replace(/^\.\//, "");
      }
      function ignoredFile(name) {
        const normalized = normalizePath(name);
        if (!normalized || normalized.endsWith("/")) return true;
        const parts = normalized.split("/");
        return parts.includes("__MACOSX") || parts.some((part) => part === ".DS_Store" || part === "Thumbs.db" || part === "desktop.ini");
      }
      function decodeText(bytes, name) {
        if (bytes.includes(0)) throw new Error(`Skill \u53EA\u652F\u6301 UTF-8 \u6587\u672C\uFF0C\u6587\u4EF6\u300C${name}\u300D\u4E0D\u662F\u6587\u672C\u6587\u4EF6\u3002`);
        try {
          return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          throw new Error(`Skill \u6587\u4EF6\u300C${name}\u300D\u4E0D\u662F\u6709\u6548\u7684 UTF-8 \u6587\u672C\u3002`);
        }
      }
      async function skillFilesFromFolder(files) {
        const result = [];
        for (let index = 0; index < files.length; index += 1) {
          const file = files[index];
          const rawPath = String(file.webkitRelativePath || file.name || "");
          if (ignoredFile(rawPath)) continue;
          const path = normalizePath(rawPath);
          const bytes = await bytesOf(file);
          result.push({ path, content: decodeText(bytes, path) });
        }
        if (!result.length) throw new Error("\u6240\u9009\u6587\u4EF6\u5939\u91CC\u6CA1\u6709\u53EF\u5BFC\u5165\u7684 Skill \u6587\u672C\u6587\u4EF6\u3002");
        return result;
      }
      async function skillFilesFromZip(file) {
        if (file.size > MAX_ZIP_BYTES) throw new Error("Skill \u538B\u7F29\u5305\u4E0D\u80FD\u8D85\u8FC7 3 MB\u3002");
        const bytes = await bytesOf(file);
        let unpackedBytes = 0;
        let entries = 0;
        let files;
        try {
          files = unzipSync(bytes, {
            filter: (info) => {
              const name = normalizePath(info.name);
              if (ignoredFile(name)) return false;
              entries += 1;
              unpackedBytes += info.originalSize;
              if (entries > MAX_ZIP_ENTRIES) throw new Error("Skill \u538B\u7F29\u5305\u91CC\u7684\u6587\u4EF6\u8FC7\u591A\u3002");
              if (info.originalSize > MAX_ZIP_ENTRY_BYTES || unpackedBytes > MAX_ZIP_UNPACKED_BYTES) {
                throw new Error("Skill \u538B\u7F29\u5305\u89E3\u538B\u540E\u7684\u5185\u5BB9\u8FC7\u5927\u3002");
              }
              return true;
            }
          });
        } catch (error) {
          if (error instanceof Error && /^(Skill |无法读取)/.test(error.message)) throw error;
          throw new Error("\u65E0\u6CD5\u8BFB\u53D6\u8FD9\u4E2A ZIP\uFF0C\u8BF7\u786E\u8BA4\u5B83\u662F\u6709\u6548\u7684 Skill \u538B\u7F29\u5305\u3002");
        }
        const result = [];
        for (const [rawName, content] of Object.entries(files)) {
          const path = normalizePath(rawName);
          result.push({ path, content: decodeText(content, path) });
        }
        if (!result.length) throw new Error("\u538B\u7F29\u5305\u91CC\u6CA1\u6709\u53EF\u5BFC\u5165\u7684 Skill \u6587\u672C\u6587\u4EF6\u3002");
        return result;
      }

      // src/client/pages-studio.tsx
      var import_jsx_runtime11 = require("react/jsx-runtime");
      function createStudioPages(React31, core) {
        const { useState: useState15, useEffect: useEffect14, useRef: useRef15, useMemo: useMemo8 } = React31;
        const {
          Icon,
          Badge,
          RoleAvatar,
          Switch: Switch3,
          PageHeading,
          Modal,
          Button,
          IconButton,
          Card,
          Field,
          FieldGroup,
          FormGrid,
          TextInput,
          TextArea,
          Select,
          FileInput,
          SegmentedControl,
          InlineError,
          InlineLoading,
          EmptyState,
          ConfirmDialog
        } = core;
        const SKILL_DIFF_STATUS = {
          added: { label: "\u65B0\u589E", sign: "+" },
          removed: { label: "\u5220\u9664", sign: "\u2212" },
          modified: { label: "\u4FEE\u6539", sign: "~" },
          unchanged: { label: "\u76F8\u540C", sign: "=" }
        };
        function skillFileGroups(files) {
          const groups = /* @__PURE__ */ new Map();
          for (const file of files) {
            const slash = file.path.indexOf("/");
            const group = slash < 0 ? "\u6839\u76EE\u5F55" : `${file.path.slice(0, slash)}/`;
            groups.set(group, [...groups.get(group) ?? [], file]);
          }
          return [...groups.entries()].map(([name, grouped]) => ({ name, files: grouped }));
        }
        function executionEnvironments(snapshot) {
          const catalog = snapshot?.executionCatalog;
          return catalog?.environments?.length ? catalog.environments : [{
            id: DSH_ENVIRONMENT_ID,
            name: "DSH",
            kind: "dsh",
            available: false,
            agents: [],
            defaultAgentId: null,
            message: "\u672A\u8FDE\u63A5 DSH Agent \u76EE\u5F55\u3002"
          }];
        }
        function RolesPage({ snapshot, runAction, busy = false }) {
          const [editing, setEditing] = useState15(void 0);
          const roles = snapshot.roles;
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-page cs-rolesPage", children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              PageHeading,
              {
                title: "Bot",
                description: "\u4E3A\u4E0D\u540C\u9886\u57DF\u8BBE\u5B9A\u534F\u4F5C\u65B9\u5F0F\u3001\u6A21\u578B\u4E0E Skill\u3002",
                actions: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { variant: "primary", icon: "plus", iconSize: 16, onClick: () => setEditing(null), disabled: busy, children: "\u65B0\u5EFA Bot" })
              }
            ),
            roles.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-roleGrid", children: roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Card, { className: "cs-roleCard", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-roleHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(RoleAvatar, { role, size: "role" }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-roleTitle", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-roleName", children: role.name }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-roleBrief", title: role.description || role.instructions, children: role.description || role.instructions.split("\n")[0] || "\u8FD8\u6CA1\u6709\u7B80\u4ECB" }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  "div",
                  {
                    className: "cs-roleModel",
                    title: role.model ? `${role.model.label} \xB7 ${role.model.provider}${role.model.reasoningLabel ? ` \xB7 ${role.model.reasoningLabel}` : ""}` : "\u5728 DSH \u4E2D\u4F7F\u7528\u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7",
                    children: role.model ? `${role.model.label} \xB7 ${role.model.provider}${role.model.reasoningLabel ? ` \xB7 ${role.model.reasoningLabel}` : ""}` : "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B"
                  }
                )
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                IconButton,
                {
                  icon: "edit",
                  iconSize: 15,
                  label: `\u7F16\u8F91 ${role.name}`,
                  title: "\u7F16\u8F91",
                  className: "cs-roleEdit",
                  onClick: () => setEditing(role),
                  disabled: busy
                }
              )
            ] }) }, role.id)) }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(EmptyState, { icon: "role", title: "\u8FD8\u6CA1\u6709 Bot" }),
            editing !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              RoleEditorModal,
              {
                role: editing,
                skills: snapshot.skills,
                executionCatalog: snapshot.executionCatalog,
                canDelete: roles.length > 1,
                onClose: () => setEditing(void 0),
                runAction
              },
              editing?.id ?? "new-role"
            ) : null
          ] });
        }
        function RoleEditorModal({ role, skills, executionCatalog, canDelete, onClose, runAction }) {
          const [name, setName] = useState15(role?.name ?? "");
          const [description, setDescription] = useState15(role?.description ?? "");
          const [instructions, setInstructions] = useState15(role?.instructions ?? "");
          const [selectedSkills, setSelectedSkills] = useState15(role?.skillIds ?? []);
          const [agentId, setAgentId] = useState15(role?.execution?.agentId ?? "");
          const initialModel = role?.model ?? null;
          const [provider, setProvider] = useState15(initialModel?.provider ?? "");
          const [model, setModel] = useState15(initialModel?.model ?? "");
          const [reasoningEffort, setReasoningEffort] = useState15(initialModel?.reasoningEffort ?? "");
          const [reasoningLabel, setReasoningLabel] = useState15(initialModel?.reasoningLabel ?? "");
          const [catalog, setCatalog] = useState15(null);
          const [catalogLoading, setCatalogLoading] = useState15(true);
          const [working, setWorking] = useState15(false);
          const environmentId = role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID;
          const environments = executionEnvironments({ executionCatalog });
          const environment = environments.find((item) => item.id === environmentId) ?? environments[0];
          const agents = environment?.agents ?? [];
          const defaultAgent = agents.find((item) => item.id === environment?.defaultAgentId);
          const currentAgent = agents.find((item) => item.id === agentId) ?? (agentId ? void 0 : defaultAgent);
          const currentAgentDescription = currentAgent?.description ?? "";
          useEffect14(() => {
            let alive = true;
            (async () => {
              try {
                const response = runAction ? await runAction("model.catalog") : null;
                if (!alive) return;
                const raw = response?.result;
                setCatalog(raw && typeof raw.available === "boolean" && Array.isArray(raw.providers) ? raw : { available: false, providers: [], default: null, failures: Array.isArray(raw?.failures) ? raw.failures : [] });
              } catch {
                if (alive) setCatalog({ available: false, providers: [], default: null, failures: [] });
              } finally {
                if (alive) setCatalogLoading(false);
              }
            })();
            return () => {
              alive = false;
            };
          }, []);
          const groups = catalog?.providers ?? [];
          const activeGroup = provider ? groups.find((group) => group.id === provider) : void 0;
          const models = !provider ? [] : activeGroup?.models?.length ? activeGroup.models : initialModel?.provider === provider ? [{ id: initialModel.model, name: initialModel.label }] : [];
          const modelOptions = [...models];
          if (provider && model && !modelOptions.some((item) => item.id === model)) {
            modelOptions.push({
              id: model,
              name: initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model
            });
          }
          const activeModel = models.find((item) => item.id === model);
          const efforts = activeModel?.reasoning?.efforts ?? [];
          const defaultEffort = activeModel?.reasoning?.defaultEffort;
          const defaultEffortName = efforts.find((item) => item.id === defaultEffort)?.name;
          const selectedModelName = activeModel?.name ?? (initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model);
          const selectedEffortName = efforts.find((item) => item.id === reasoningEffort)?.name ?? reasoningLabel ?? reasoningEffort;
          const noCatalog = !catalogLoading && (!catalog?.available || !groups.length);
          function changeProvider(next) {
            setProvider(next);
            setReasoningEffort("");
            setReasoningLabel("");
            if (!next) {
              setModel("");
              return;
            }
            const group = groups.find((item) => item.id === next);
            const preferred = group?.models?.find((item) => next === catalog?.default?.provider && item.id === catalog?.default?.model) ?? group?.models?.[0];
            if (preferred) setModel(preferred.id);
            else if (initialModel?.provider === next) setModel(initialModel.model);
            else setModel("");
          }
          function changeModel(next) {
            setModel(next);
            setReasoningEffort("");
            setReasoningLabel("");
          }
          function toggleSkill(id) {
            setSelectedSkills((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
          }
          async function submit() {
            if (working || !name.trim() || !instructions.trim() || provider && !model) return;
            setWorking(true);
            const selectedModel = provider && model ? {
              provider,
              model,
              label: selectedModelName || model,
              ...reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}
            } : null;
            const payload = {
              name,
              description,
              instructions,
              skillIds: selectedSkills,
              execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: agentId || null },
              model: selectedModel
            };
            if (role) payload.roleId = role.id;
            const response = await runAction("role.save", payload, role ? "Bot \u8BBE\u5B9A\u5DF2\u66F4\u65B0\u3002" : "Bot \u5DF2\u521B\u5EFA\u3002");
            if (response) onClose();
            else setWorking(false);
          }
          async function remove() {
            setWorking(true);
            try {
              const response = await runAction("role.delete", { roleId: role.id }, "Bot \u5DF2\u5220\u9664\u3002");
              if (response) onClose();
              else setWorking(false);
            } catch {
              setWorking(false);
            }
          }
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
            Modal,
            {
              title: role ? `\u7F16\u8F91 Bot \xB7 ${role.name}` : "\u65B0\u5EFA Bot",
              onClose,
              busy: working,
              onSubmit: submit,
              wide: true,
              footer: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                role ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  Button,
                  {
                    variant: "danger",
                    icon: "trash",
                    iconSize: 14,
                    style: { marginRight: "auto" },
                    onClick: remove,
                    disabled: working || !canDelete,
                    title: !canDelete ? "\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A Bot" : "\u5220\u9664\u8FD9\u4E2A Bot",
                    children: "\u5220\u9664 Bot"
                  }
                ) : null,
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  Button,
                  {
                    type: "submit",
                    variant: "primary",
                    icon: "check",
                    loading: working,
                    loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026",
                    disabled: working || !name.trim() || !instructions.trim() || Boolean(provider) && !model,
                    children: "\u4FDD\u5B58"
                  }
                )
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-roleForm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(FormGrid, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TextInput, { value: name, disabled: working, onChange: (event) => setName(event.target.value), placeholder: "\u4F8B\u5982\uFF1A\u5927\u6A21\u578B\u7814\u7A76", "aria-label": "Bot \u540D\u79F0" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u7B80\u4ECB", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TextInput, { value: description, disabled: working, onChange: (event) => setDescription(event.target.value), placeholder: "\u4E00\u53E5\u8BDD\u7B80\u4ECB", "aria-label": "\u9886\u57DF\u7B80\u4ECB" }) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u8BBE\u5B9A", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  TextArea,
                  {
                    className: "cs-roleInstructions",
                    value: instructions,
                    disabled: working,
                    onChange: (event) => setInstructions(event.target.value),
                    placeholder: "\u8FD9\u4E2A Bot \u7684\u4E13\u957F\u3001\u5224\u65AD\u65B9\u5F0F\u4E0E\u8FB9\u754C",
                    "aria-label": "\u9886\u57DF\u8BBE\u5B9A"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(FormGrid, { className: "cs-roleFormGrid", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "Agent", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Select, { value: agentId, disabled: working, "aria-label": "Bot Agent", onChange: (event) => setAgentId(event.target.value), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: defaultAgent ? `\u9ED8\u8BA4 Agent \xB7 ${defaultAgent.name}` : "\u9ED8\u8BA4 Agent" }),
                    agents.map((item) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: item.id, disabled: Boolean(item.broken), children: [
                      item.name,
                      item.broken ? " \xB7 \u4E0D\u53EF\u7528" : ""
                    ] }, item.id)),
                    agentId && !agents.some((item) => item.id === agentId) ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: agentId, children: [
                      agentId,
                      "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                    ] }) : null
                  ] }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u6A21\u578B\u670D\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                    Select,
                    {
                      value: provider,
                      "aria-label": "Bot \u6A21\u578B\u670D\u52A1",
                      onChange: (event) => changeProvider(event.target.value),
                      disabled: working,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B" }),
                        groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: group.id, children: group.name }, group.id)),
                        provider && !groups.some((group) => group.id === provider) ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: provider, children: [
                          provider,
                          "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                        ] }) : null
                      ]
                    }
                  ) })
                ] }),
                currentAgentDescription || !environment?.available || environment?.message ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-roleAgentHint", "aria-live": "polite", children: [
                  !environment?.available || environment?.message ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-flowScope", children: environment?.message ?? "\u5F53\u524D DSH Agent \u76EE\u5F55\u4E0D\u53EF\u7528\u3002" }) : null,
                  currentAgentDescription ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-flowScope", children: currentAgentDescription }) : null
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(FormGrid, { className: "cs-roleFormGrid", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u6A21\u578B", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                    Select,
                    {
                      value: model,
                      "aria-label": "Bot \u6A21\u578B",
                      onChange: (event) => changeModel(event.target.value),
                      disabled: working || !provider,
                      children: [
                        !provider ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4" }) : null,
                        provider && !modelOptions.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: "\u6CA1\u6709\u53EF\u7528\u6A21\u578B" }) : null,
                        modelOptions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: item.id, children: item.name }, item.id))
                      ]
                    }
                  ) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u63A8\u7406\u7B49\u7EA7", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                    Select,
                    {
                      value: reasoningEffort,
                      "aria-label": "Bot \u63A8\u7406\u7B49\u7EA7",
                      onChange: (event) => {
                        const next = event.target.value;
                        setReasoningEffort(next);
                        setReasoningLabel(efforts.find((item) => item.id === next)?.name ?? next);
                      },
                      disabled: working || !provider || !model || !efforts.length && !reasoningEffort,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "", children: defaultEffortName ? `\u6A21\u578B\u9ED8\u8BA4 \xB7 ${defaultEffortName}` : "\u6A21\u578B\u9ED8\u8BA4" }),
                        efforts.map((item) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: item.id, children: [
                          item.name,
                          item.id === defaultEffort ? "\uFF08\u9ED8\u8BA4\uFF09" : ""
                        ] }, item.id)),
                        reasoningEffort && !efforts.some((item) => item.id === reasoningEffort) ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("option", { value: reasoningEffort, children: [
                          reasoningLabel || reasoningEffort,
                          "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                        ] }) : null
                      ]
                    }
                  ) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-roleFormNotes", children: [
                  catalogLoading ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(InlineLoading, { label: "\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026" }) : null,
                  noCatalog ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-flowScope", children: [
                    catalog?.available ? "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002" : "\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\u3002",
                    catalog?.failures?.[0] ? ` ${catalog.failures[0].name}\uFF1A${catalog.failures[0].message}` : "",
                    "\u53EF\u4FDD\u5B58\u5F53\u524D\u914D\u7F6E\u6216\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002"
                  ] }) : null,
                  !catalogLoading && provider && model && !efforts.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-flowScope", children: "\u5F53\u524D\u6A21\u578B\u672A\u63D0\u4F9B\u53EF\u9009\u63A8\u7406\u7B49\u7EA7\uFF0C\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u7B49\u7EA7\u3002" }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-flowScope", children: provider ? "\u8FD9\u4E2A Bot \u751F\u6210\u4EFB\u52A1\u4E66\u548C\u6267\u884C\u4F1A\u8BDD\u65F6\u90FD\u4F7F\u7528\u8FD9\u91CC\u7684\u6A21\u578B\u4E0E\u63A8\u7406\u7B49\u7EA7\uFF1B\u4FEE\u6539\u4ECE\u4E0B\u6B21\u4F1A\u8BDD\u751F\u6548\u3002" : "\u8FD9\u4E2A Bot \u7684\u4EFB\u52A1\u4E66\u548C\u6267\u884C\u4F1A\u8BDD\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\uFF1B\u53EF\u5728\u4E0A\u9762\u9009\u62E9\u81EA\u5DF1\u7684\u6A21\u578B\u4E0E\u63A8\u7406\u7B49\u7EA7\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  FieldGroup,
                  {
                    label: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-roleSkillLabel", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: "Skill" }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-roleSkillCount", children: [
                        "\u5DF2\u9009 ",
                        selectedSkills.length,
                        " / ",
                        skills.length
                      ] })
                    ] }),
                    children: skills.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillPicker", children: skills.map((skill) => {
                      const active = selectedSkills.includes(skill.id);
                      const draftChanged = isSkillDraftChanged(skill);
                      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                        "label",
                        {
                          className: `cs-skillPick${active ? " cs-skillPick--active" : ""}`,
                          style: { "--cs-tone": skill.color },
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("input", { type: "checkbox", checked: active, disabled: working, onChange: () => toggleSkill(skill.id) }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillPickBody", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillPickHead", children: [
                                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillPickName", children: skill.name }),
                                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillPickVersion", children: [
                                  "v",
                                  skill.stableVersion,
                                  " stable"
                                ] }),
                                draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillPickDraft", children: "\u8349\u7A3F\u5F85\u53D1\u5E03" }) : null
                              ] }),
                              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillPickDesc", children: skill.description }),
                              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillPickMeta", children: [
                                skill.category,
                                " \xB7 ",
                                stableFilesOf(skill).length,
                                " \u4E2A\u6587\u4EF6"
                              ] })
                            ] })
                          ]
                        },
                        skill.id
                      );
                    }) }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-flowScope", children: "\u8FD8\u6CA1\u6709 Skill" })
                  }
                )
              ] })
            }
          );
        }
        function SkillUploadModal({ onClose, runAction, onUploaded }) {
          const zipRef = useRef15(null);
          const folderRef = useRef15(null);
          const [working, setWorking] = useState15(false);
          const [error, setError] = useState15("");
          async function importFiles(selected, kind) {
            if (working || !selected.length) return;
            setError("");
            setWorking(true);
            try {
              const files = kind === "zip" ? await skillFilesFromZip(selected[0]) : await skillFilesFromFolder(selected);
              const response = await runAction("skill.upload", { files }, "Skill \u5DF2\u4E0A\u4F20\uFF0C\u6821\u9A8C\u901A\u8FC7\u5E76\u5DF2\u53EF\u76F4\u63A5\u4F7F\u7528\u3002");
              if (!response) {
                setError("\u672A\u901A\u8FC7\u6821\u9A8C\uFF0C\u6216\u64CD\u4F5C\u672A\u5B8C\u6210\uFF1B\u8BF7\u6839\u636E\u4E0A\u65B9\u63D0\u793A\u4FEE\u6B63\u540E\u91CD\u8BD5\u3002");
                return;
              }
              const skillId = response?.result?.skillId;
              onUploaded(typeof skillId === "string" ? skillId : void 0);
              onClose();
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : "\u8BFB\u53D6 Skill \u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
            } finally {
              setWorking(false);
            }
          }
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
            Modal,
            {
              title: "\u4E0A\u4F20 Skill",
              onClose,
              busy: working,
              footer: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "cs-uploadHint", children: "ZIP \u6216\u6587\u4EF6\u5939\uFF0C\u6839\u76EE\u5F55\u5305\u542B SKILL.md\uFF1B\u6821\u9A8C\u901A\u8FC7\u540E\u76F4\u63A5\u53EF\u7528\u3002" }),
                error ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(InlineError, { children: error }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-uploadChoices", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: "cs-uploadChoice",
                      onClick: () => zipRef.current?.click(),
                      disabled: working,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceIcon", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "upload", size: 18 }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-uploadChoiceText", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceTitle", children: "\u9009\u62E9 ZIP" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceMeta", children: ".zip" })
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: "cs-uploadChoice",
                      onClick: () => folderRef.current?.click(),
                      disabled: working,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceIcon", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "folder", size: 18 }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-uploadChoiceText", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceTitle", children: "\u9009\u62E9\u6587\u4EF6\u5939" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-uploadChoiceMeta", children: "\u542B SKILL.md \u7684\u76EE\u5F55" })
                        ] })
                      ]
                    }
                  )
                ] }),
                working ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(InlineLoading, { label: "\u6B63\u5728\u6821\u9A8C\u2026" }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  FileInput,
                  {
                    inputRef: zipRef,
                    type: "file",
                    accept: ".zip,application/zip",
                    label: "\u9009\u62E9 Skill ZIP \u6587\u4EF6",
                    disabled: working,
                    onChange: (event) => {
                      const files = Array.from(event.target.files ?? []);
                      event.target.value = "";
                      void importFiles(files, "zip");
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  FileInput,
                  {
                    inputRef: folderRef,
                    type: "file",
                    multiple: true,
                    label: "\u9009\u62E9 Skill \u6587\u4EF6\u5939",
                    disabled: working,
                    onChange: (event) => {
                      const files = Array.from(event.target.files ?? []);
                      event.target.value = "";
                      void importFiles(files, "folder");
                    },
                    ...{ webkitdirectory: "", directory: "" }
                  }
                )
              ]
            }
          );
        }
        function SkillsPage({ snapshot, runAction, onOpenSession, busy = false }) {
          const skills = snapshot.skills;
          const roles = snapshot.roles;
          const [selectedId, setSelectedId] = useState15(skills[0]?.id ?? null);
          const [compareTarget, setCompareTarget] = useState15(null);
          const [deleteTarget, setDeleteTarget] = useState15(null);
          const [authoring, setAuthoring] = useState15(false);
          const [uploadOpen, setUploadOpen] = useState15(false);
          const [previewPath, setPreviewPath] = useState15("SKILL.md");
          const [skillQuery, setSkillQuery] = useState15("");
          const [skillCategory, setSkillCategory] = useState15("all");
          const skillCategories = [...new Set(skills.map((skill) => skill.category).filter(Boolean))];
          const normalizedSkillQuery = skillQuery.trim().toLowerCase();
          const visibleSkills = skills.filter((skill) => {
            if (skillCategory !== "all" && skill.category !== skillCategory) return false;
            if (!normalizedSkillQuery) return true;
            return [skill.name, skill.description, skill.category, skill.slug].some((value) => String(value ?? "").toLowerCase().includes(normalizedSkillQuery));
          });
          const selected = visibleSkills.find((skill) => skill.id === selectedId) ?? visibleSkills[0] ?? null;
          useEffect14(() => {
            if (skillCategory !== "all" && !skills.some((skill) => skill.category === skillCategory)) setSkillCategory("all");
          }, [skills, skillCategory]);
          async function startAuthoring(skill) {
            if (authoring || busy) return;
            setAuthoring(true);
            try {
              const response = await runAction("skill.authoring.start", skill ? { skillId: skill.id } : {});
              const sessionId = response?.result?.sessionId;
              if (typeof sessionId === "string") await onOpenSession(sessionId);
            } finally {
              setAuthoring(false);
            }
          }
          async function publish(skill) {
            if (busy) return;
            const response = await runAction("skill.publish", { skillId: skill.id, note: "\u4ECE\u96D5\u9F99\u9601\u53D1\u5E03" }, "\u5DF2\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C\u3002");
            if (response) setCompareTarget(null);
          }
          async function rollback(skill) {
            if (busy) return;
            await runAction("skill.rollback", { skillId: skill.id }, "\u5DF2\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C\u3002");
          }
          async function remove(skill) {
            if (busy) return;
            const response = await runAction("skill.delete", { skillId: skill.id }, "Skill \u5DF2\u5220\u9664\u3002");
            if (response) {
              setDeleteTarget(null);
              setSelectedId(null);
            }
          }
          function clearSkillFilters() {
            setSkillQuery("");
            setSkillCategory("all");
          }
          const pageActions = /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              Button,
              {
                icon: "upload",
                iconSize: 15,
                onClick: () => setUploadOpen(true),
                disabled: !runAction || busy,
                title: "\u4E0A\u4F20 ZIP \u6216 Skill \u6587\u4EF6\u5939\uFF0C\u6821\u9A8C\u901A\u8FC7\u540E\u76F4\u63A5\u53EF\u7528",
                children: "\u4E0A\u4F20 Skill"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              Button,
              {
                variant: "primary",
                icon: "plus",
                iconSize: 16,
                onClick: () => {
                  void startAuthoring();
                },
                loading: authoring,
                loadingLabel: "\u6B63\u5728\u542F\u52A8\u4F1A\u8BDD\u2026",
                disabled: authoring || busy,
                "aria-busy": busy || authoring || void 0,
                title: "\u901A\u8FC7\u548C Agent \u5BF9\u8BDD\u521B\u5EFA\u4E00\u4E2A\u65B0 Skill",
                children: "\u65B0\u5EFA Skill"
              }
            )
          ] });
          if (!skills.length) {
            return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-page cs-skillPage", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(PageHeading, { title: "Skill", description: "\u53EA\u8BFB\u67E5\u770B\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u6587\u4EF6\u5939\uFF1BAgent \u521B\u4F5C\u4E0E A/B \u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u3002", actions: pageActions }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(EmptyState, { icon: "skill", title: "\u8FD8\u6CA1\u6709 Skill" }),
              uploadOpen ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                SkillUploadModal,
                {
                  onClose: () => setUploadOpen(false),
                  runAction,
                  onUploaded: (skillId) => {
                    if (skillId) {
                      setSelectedId(skillId);
                      setPreviewPath("SKILL.md");
                    }
                  }
                }
              ) : null
            ] });
          }
          const draftChanged = selected ? isSkillDraftChanged(selected) : false;
          const bound = selected ? roles.find((role) => role.skillIds.includes(selected.id)) : void 0;
          const canCompare = selected ? selected.versions.length > 1 || draftChanged : false;
          const draftFiles = selected?.draftFiles ?? [];
          const activePath = draftFiles.some((file) => file.path === previewPath) ? previewPath : "SKILL.md";
          const activeFile = draftFiles.find((file) => file.path === activePath);
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-page cs-skillPage", children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(PageHeading, { title: "Skill", description: "\u53EA\u8BFB\u67E5\u770B\u53EF\u590D\u7528\u7684\u65B9\u6CD5\u6587\u4EF6\u5939\uFF1BAgent \u521B\u4F5C\u4E0E A/B \u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u3002", actions: pageActions }),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillLayout", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("aside", { className: "cs-skillSidebar", "aria-label": "Skill \u5E93", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillLibraryHead", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillLibraryTitle", children: "Skill \u5E93" }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillLibraryCount", "aria-live": "polite", children: [
                    visibleSkills.length,
                    " / ",
                    skills.length
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillSearchBox", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillSearchIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "search", size: 14 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    TextInput,
                    {
                      type: "search",
                      className: "cs-skillSearchInput",
                      value: skillQuery,
                      onChange: (event) => setSkillQuery(event.target.value),
                      placeholder: "\u641C\u7D22\u540D\u79F0\u3001\u8BF4\u660E\u6216\u5206\u7C7B",
                      "aria-label": "\u641C\u7D22 Skill"
                    }
                  ),
                  skillQuery ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    IconButton,
                    {
                      icon: "close",
                      label: "\u6E05\u7A7A Skill \u641C\u7D22",
                      title: "\u6E05\u7A7A\u641C\u7D22",
                      className: "cs-skillSearchClear",
                      onClick: () => setSkillQuery("")
                    }
                  ) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                  Select,
                  {
                    className: "cs-skillCategoryFilter",
                    value: skillCategory,
                    "aria-label": "\u6309\u5206\u7C7B\u7B5B\u9009 Skill",
                    onChange: (event) => setSkillCategory(event.target.value),
                    disabled: !skillCategories.length,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "all", children: "\u5168\u90E8\u5206\u7C7B" }),
                      skillCategories.map((category) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: category, children: category }, category))
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillList", "aria-label": "Skill \u5217\u8868", children: visibleSkills.length ? visibleSkills.map((skill) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: `cs-skillItem${selected?.id === skill.id ? " cs-skillItem--active" : ""}`,
                    onClick: () => {
                      setSelectedId(skill.id);
                      setPreviewPath("SKILL.md");
                    },
                    "aria-pressed": selected?.id === skill.id,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillIcon", style: { "--cs-tone": skill.color }, children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: skill.icon, size: 16 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillInfo", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillName", children: [
                        skill.name,
                        isSkillDraftChanged(skill) ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillDirty", title: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-srOnly", children: "\u6709\u672A\u53D1\u5E03\u7684\u8349\u7A3F\u6539\u52A8" })
                        ] }) : null
                      ] }) })
                    ]
                  },
                  skill.id
                )) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillListEmpty", children: "\u6CA1\u6709\u5339\u914D\u7684 Skill" }) })
              ] }),
              selected ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Card, { as: "section", className: "cs-card", "aria-label": "Skill \u8BE6\u60C5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-editorHeader", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-editorTitle", children: selected.name }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillSummary", children: selected.description || "\u8FD8\u6CA1\u6709\u8BF4\u660E" }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-editorMeta", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Badge, { tone: draftChanged ? "neutral" : "success", children: [
                        "v",
                        selected.stableVersion,
                        " stable"
                      ] }),
                      draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: "warning", children: "\u8349\u7A3F\u5F85\u53D1\u5E03" }) : null
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-editorActions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      Button,
                      {
                        variant: "primary",
                        size: "sm",
                        icon: "sparkle",
                        iconSize: 13,
                        onClick: () => {
                          void startAuthoring(selected);
                        },
                        loading: authoring,
                        loadingLabel: "\u6B63\u5728\u542F\u52A8\u4F1A\u8BDD\u2026",
                        disabled: authoring || busy,
                        title: "\u6253\u5F00\u4E00\u6761 DSH \u4F1A\u8BDD\uFF0C\u548C Agent \u4E00\u8D77\u8FED\u4EE3\u8FD9\u4E2A Skill",
                        children: "\u548C Agent \u8FED\u4EE3"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      Button,
                      {
                        size: "sm",
                        icon: "play",
                        iconSize: 13,
                        onClick: () => setCompareTarget(selected),
                        disabled: !canCompare || busy,
                        "aria-label": "A/B \u8C03\u8BD5",
                        title: !canCompare ? "\u5148\u8BA9 Agent \u8FED\u4EE3\u51FA\u8349\u7A3F\uFF0C\u6216\u53D1\u5E03\u7B2C\u4E8C\u4E2A\u7248\u672C" : "\u7528\u771F\u5B9E DSH Agent Session \u505A A/B \u8C03\u8BD5",
                        children: "A/B"
                      }
                    ),
                    draftChanged ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      Button,
                      {
                        size: "sm",
                        icon: "shield",
                        iconSize: 13,
                        onClick: () => {
                          void publish(selected);
                        },
                        loading: busy,
                        "aria-label": "\u53D1\u5E03 stable",
                        title: "\u5C06\u5F53\u524D\u8349\u7A3F\u53D1\u5E03\u4E3A\u65B0\u7684 stable \u7248\u672C",
                        children: "\u53D1\u5E03"
                      }
                    ) : null,
                    selected.stableHistory.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      Button,
                      {
                        size: "sm",
                        icon: "refresh",
                        iconSize: 13,
                        onClick: () => {
                          void rollback(selected);
                        },
                        loading: busy,
                        "aria-label": "\u56DE\u6EDA\u4E0A\u4E00\u7248",
                        title: "\u56DE\u6EDA\u5230\u4E0A\u4E00\u7A33\u5B9A\u7248\u672C",
                        children: "\u56DE\u6EDA"
                      }
                    ) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      IconButton,
                      {
                        icon: "trash",
                        label: "\u5220\u9664 Skill",
                        tone: "danger",
                        onClick: () => setDeleteTarget(selected),
                        disabled: Boolean(bound) || busy,
                        title: bound ? `\u4ECD\u88AB Bot\u300C${bound.name}\u300D\u4F7F\u7528\uFF0C\u5148\u5728 Bot \u9875\u89E3\u7ED1` : "\u5220\u9664\u8FD9\u4E2A Skill"
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillContentHead", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-sectionLabel", children: draftChanged ? "\u8349\u7A3F" : "\u6587\u4EF6" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillFolder", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("nav", { className: "cs-skillTree", "aria-label": "Skill \u6587\u4EF6", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillRoot", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "folder", size: 15 }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillRootName", children: [
                        selected.slug,
                        "/"
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-skillRootCount", children: [
                        draftFiles.length,
                        " \u4E2A\u6587\u4EF6"
                      ] })
                    ] }),
                    skillFileGroups(draftFiles).map((group) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillGroup", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillGroupName", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: group.name === "\u6839\u76EE\u5F55" ? "file" : "folder", size: 13 }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: group.name === "\u6839\u76EE\u5F55" ? "\u6839\u76EE\u5F55" : group.name })
                      ] }),
                      group.files.map((file) => /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                        "button",
                        {
                          type: "button",
                          className: `cs-skillFileButton${file.path === activePath ? " cs-skillFileButton--active" : ""}`,
                          "aria-label": `\u67E5\u770B\u6587\u4EF6 ${file.path}`,
                          "aria-pressed": file.path === activePath,
                          title: file.path,
                          onClick: () => setPreviewPath(file.path),
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "file", size: 13 }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: group.name === "\u6839\u76EE\u5F55" ? file.path : file.path.slice(group.name.length) })
                          ]
                        },
                        file.path
                      ))
                    ] }, group.name))
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillFilePane", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillFilePath", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "file", size: 13 }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { children: [
                        selected.slug,
                        "/",
                        activePath
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("pre", { className: "cs-skillReadonly", "aria-label": `Skill \u6587\u4EF6 ${activePath}`, children: activeFile?.content ?? "\uFF08\u7A7A\uFF09" })
                  ] })
                ] })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Card, { as: "section", className: "cs-card cs-skillEmptyPane", "aria-label": "Skill \u8BE6\u60C5", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(EmptyState, { icon: "search", title: "\u6CA1\u6709\u5339\u914D\u7684 Skill", description: "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u9664\u641C\u7D22\u4E0E\u5206\u7C7B\u7B5B\u9009\u3002", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { size: "sm", onClick: clearSkillFilters, children: "\u6E05\u9664\u7B5B\u9009" }) }) })
            ] }),
            compareTarget ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              SkillCompareModal,
              {
                skill: compareTarget,
                onClose: () => setCompareTarget(null),
                runAction
              },
              compareTarget.id
            ) : null,
            deleteTarget ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              ConfirmDialog,
              {
                title: `\u5220\u9664 Skill \xB7 ${deleteTarget.name}`,
                message: "\u5220\u9664\u540E\u4E0D\u80FD\u6062\u590D\u3002",
                onCancel: () => setDeleteTarget(null),
                onConfirm: () => {
                  void remove(deleteTarget);
                },
                busy
              }
            ) : null,
            uploadOpen ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              SkillUploadModal,
              {
                onClose: () => setUploadOpen(false),
                runAction,
                onUploaded: (skillId) => {
                  if (skillId) {
                    setSelectedId(skillId);
                    setPreviewPath("SKILL.md");
                  }
                }
              }
            ) : null
          ] });
        }
        function SkillCompareModal({ skill, onClose, runAction }) {
          const versions = [...skill.versions].sort((a, b) => b.version - a.version);
          const draftDiffers = isSkillDraftChanged(skill);
          const fallbackB = draftDiffers ? "draft" : versions.find((version) => version.version !== skill.stableVersion)?.version ?? "draft";
          const [view, setView] = useState15("files");
          const [diffPath, setDiffPath] = useState15(null);
          const [testInput, setTestInput] = useState15("");
          const [versionA, setVersionA] = useState15(String(skill.stableVersion));
          const [versionB, setVersionB] = useState15(String(fallbackB));
          const [judge, setJudge] = useState15(true);
          const [criteria, setCriteria] = useState15("");
          const [result, setResult] = useState15(null);
          const [working, setWorking] = useState15(false);
          const sameCandidate = versionA === versionB;
          const optionLabel = (version) => `v${version.version}${version.version === skill.stableVersion ? " stable" : ""}`;
          const filesFor = (value) => {
            if (value === "draft") return skill.draftFiles;
            return skill.versions.find((version) => String(version.version) === value)?.files ?? [];
          };
          const filesDiff = useMemo8(
            () => diffSkillFiles(filesFor(versionA), filesFor(versionB)),
            [skill, versionA, versionB]
          );
          const changedFiles = filesDiff.addedFiles + filesDiff.removedFiles + filesDiff.modifiedFiles;
          const activeDiff = filesDiff.files.find((file) => file.path === diffPath) ?? filesDiff.files.find((file) => file.status !== "unchanged") ?? filesDiff.files[0] ?? null;
          async function runCompare() {
            if (view !== "run" || working || !testInput.trim() || sameCandidate) return;
            setWorking(true);
            const payload = {
              skillId: skill.id,
              input: testInput,
              a: versionA === "draft" ? "draft" : Number(versionA),
              b: versionB === "draft" ? "draft" : Number(versionB),
              judge
            };
            if (judge && criteria.trim()) payload.criteria = criteria.trim();
            try {
              const response = await runAction("skill.compare", payload);
              if (response) setResult(response.result);
            } finally {
              setWorking(false);
            }
          }
          function tokenText(usage) {
            if (!usage) return "";
            const total = usage.totalTokens ?? Number(usage.inputTokens ?? 0) + Number(usage.outputTokens ?? 0);
            return total ? `${total} tokens` : "";
          }
          function CandidateCard({ side, candidate }) {
            return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("article", { className: "cs-compareCard", children: [
              /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("header", { className: "cs-compareHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: side === "A" ? "info" : "warning", children: side }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("strong", { className: "cs-compareLabel", children: candidate.label }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-compareMeta", children: tokenText(candidate.usage) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-compareOutput", "aria-label": `${side} \u8F93\u51FA`, children: candidate.output })
            ] });
          }
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
            Modal,
            {
              title: `A/B \xB7 ${skill.name}`,
              onClose,
              busy: working,
              onSubmit: runCompare,
              wide: true,
              footer: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { onClick: onClose, disabled: working, children: "\u5173\u95ED" }),
                view === "run" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  Button,
                  {
                    type: "submit",
                    variant: "primary",
                    icon: "play",
                    iconSize: 14,
                    loading: working,
                    loadingLabel: judge ? "\u6B63\u5728\u8FD0\u884C A/B \u4E0E\u8BC4\u5BA1\u2026" : "\u6B63\u5728\u8FD0\u884C A/B\u2026",
                    disabled: working || !testInput.trim() || sameCandidate,
                    children: result ? "\u91CD\u65B0\u5BF9\u6BD4" : "\u5F00\u59CB\u5BF9\u6BD4"
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { type: "button", variant: "primary", icon: "play", iconSize: 14, onClick: () => setView("run"), children: "\u53BB\u8FD0\u884C\u5BF9\u6BD4" })
              ] }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(FormGrid, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "A", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Select, { value: versionA, disabled: working, "aria-label": "A \u7248\u672C", onChange: (event) => {
                    setVersionA(event.target.value);
                    setResult(null);
                    setDiffPath(null);
                  }, children: [
                    versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "draft", children: "\u8349\u7A3F" })
                  ] }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "B", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Select, { value: versionB, disabled: working, "aria-label": "B \u7248\u672C", onChange: (event) => {
                    setVersionB(event.target.value);
                    setResult(null);
                    setDiffPath(null);
                  }, children: [
                    versions.map((version) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: String(version.version), children: optionLabel(version) }, version.version)),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("option", { value: "draft", children: "\u8349\u7A3F" })
                  ] }) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  SegmentedControl,
                  {
                    ariaLabel: "A/B \u89C6\u56FE",
                    value: view,
                    onChange: (next) => setView(next),
                    items: [
                      { value: "files", label: "\u6587\u4EF6\u5DEE\u5F02" },
                      { value: "run", label: "\u8FD0\u884C\u5BF9\u6BD4" }
                    ],
                    variant: "tabs",
                    className: "cs-abViewTabs"
                  }
                ),
                sameCandidate ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-compareHint", children: "A\u3001B \u4E0D\u80FD\u76F8\u540C\u3002" }) : null,
                view === "files" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("section", { className: "cs-skillDiff", "aria-label": "Skill \u6587\u4EF6\u5DEE\u5F02", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillDiffHead", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillDiffTitleGroup", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillDiffTitle", children: "\u6587\u4EF6\u5DEE\u5F02" }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillDiffDirection", "aria-label": "\u4ECE A \u5230 B", children: "A \u2192 B" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillDiffSummary", "aria-live": "polite", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: !filesDiff.files.length ? "\u6CA1\u6709\u53EF\u6BD4\u8F83\u7684\u6587\u4EF6" : changedFiles ? `${changedFiles} \u4E2A\u6587\u4EF6\u6709\u53D8\u5316` : "\u6587\u4EF6\u5185\u5BB9\u5B8C\u5168\u76F8\u540C" }),
                      changedFiles ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffStat", "aria-label": `\u65B0\u589E ${filesDiff.addedLines} \u884C\uFF0C\u5220\u9664 ${filesDiff.removedLines} \u884C`, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffAdd", children: [
                          "+",
                          filesDiff.addedLines
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffRemove", children: [
                          "\u2212",
                          filesDiff.removedLines
                        ] })
                      ] }) : null
                    ] })
                  ] }),
                  !filesDiff.files.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillDiffEmpty", children: "\u4E24\u4E2A\u7248\u672C\u90FD\u6CA1\u6709\u53EF\u5C55\u793A\u7684\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillDiffLayout", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("nav", { className: "cs-skillDiffFiles", "aria-label": "A/B \u5DEE\u5F02\u6587\u4EF6\u5217\u8868", children: filesDiff.files.map((file) => {
                      const meta = SKILL_DIFF_STATUS[file.status];
                      const active = activeDiff?.path === file.path;
                      return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
                        "button",
                        {
                          type: "button",
                          className: `cs-skillDiffFile${active ? " cs-skillDiffFile--active" : ""}`,
                          "aria-pressed": active,
                          "aria-label": `\u67E5\u770B\u5DEE\u5F02 ${file.path}\uFF08${meta.label}\uFF09`,
                          onClick: () => setDiffPath(file.path),
                          children: [
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: `cs-skillDiffGlyph cs-skillDiffGlyph--${file.status}`, "aria-hidden": "true", children: meta.sign }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillDiffPath", children: file.path }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-skillDiffState", children: meta.label })
                          ]
                        },
                        file.path
                      );
                    }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillDiffPane", children: activeDiff ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-skillDiffFileHead", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("code", { className: "cs-skillDiffFilePath", children: activeDiff.path }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: `cs-skillDiffBadge cs-skillDiffBadge--${activeDiff.status}`, children: SKILL_DIFF_STATUS[activeDiff.status].label }),
                        activeDiff.status !== "unchanged" ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffStat", "aria-label": `\u65B0\u589E ${activeDiff.addedLines} \u884C\uFF0C\u5220\u9664 ${activeDiff.removedLines} \u884C`, children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffAdd", children: [
                            "+",
                            activeDiff.addedLines
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-diffRemove", children: [
                            "\u2212",
                            activeDiff.removedLines
                          ] })
                        ] }) : null
                      ] }),
                      activeDiff.lines.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillDiffScroll", tabIndex: 0, role: "region", "aria-label": `${activeDiff.path} \u6587\u4EF6\u5DEE\u5F02\u5185\u5BB9`, children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("table", { className: "cs-skillDiffTable", "aria-label": `${activeDiff.path} \u6587\u4EF6\u5DEE\u5F02`, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("tr", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("th", { scope: "col", className: "cs-skillDiffNoHead", children: "A \u884C" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("th", { scope: "col", className: "cs-skillDiffNoHead", children: "B \u884C" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("th", { scope: "col", className: "cs-skillDiffSignHead", children: "\u53D8\u5316" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("th", { scope: "col", children: "\u5185\u5BB9" })
                        ] }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("tbody", { children: activeDiff.lines.map((line, index) => {
                          if (line.kind === "gap" || line.kind === "note") {
                            return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("tr", { className: `cs-skillDiffRow cs-skillDiffRow--${line.kind}`, children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("td", { colSpan: 4, className: "cs-skillDiffGap", children: line.text }) }, index);
                          }
                          const mark = line.kind === "add" ? "+" : line.kind === "del" ? "\u2212" : "";
                          const sr = line.kind === "add" ? "\u65B0\u589E" : line.kind === "del" ? "\u5220\u9664" : "\u672A\u53D8\u66F4";
                          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("tr", { className: `cs-skillDiffRow cs-skillDiffRow--${line.kind}`, children: [
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("td", { className: "cs-skillDiffNo", children: line.oldLine ?? "" }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("td", { className: "cs-skillDiffNo", children: line.newLine ?? "" }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("td", { className: "cs-skillDiffSign", children: [
                              /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { "aria-hidden": "true", children: mark }),
                              mark ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-srOnly", children: sr }) : null
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("td", { className: "cs-skillDiffText", children: line.text || "\xA0" })
                          ] }, index);
                        }) })
                      ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-skillDiffEmpty", children: "\u8FD9\u4E2A\u6587\u4EF6\u6CA1\u6709\u53EF\u5C55\u793A\u7684\u6587\u672C\u884C\u3002" })
                    ] }) : null })
                  ] })
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u4EFB\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                    TextArea,
                    {
                      value: testInput,
                      disabled: working,
                      onChange: (event) => {
                        setTestInput(event.target.value);
                        setResult(null);
                      },
                      "aria-label": "A/B \u6D4B\u8BD5\u4EFB\u52A1",
                      placeholder: "\u63CF\u8FF0\u4E00\u4E2A\u5177\u4F53\u4EFB\u52A1",
                      style: { minHeight: 96 }
                    }
                  ) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-compareControls", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Switch3, { checked: judge, disabled: working, onChange: (next) => {
                      setJudge(next);
                      setResult(null);
                    }, label: "DSH \u8BC4\u5BA1" }),
                    judge ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      TextInput,
                      {
                        className: "cs-compareCriteria",
                        value: criteria,
                        disabled: working,
                        onChange: (event) => {
                          setCriteria(event.target.value);
                          setResult(null);
                        },
                        "aria-label": "\u8BC4\u5BA1\u6807\u51C6",
                        placeholder: "\u8BC4\u5BA1\u6807\u51C6\uFF08\u53EF\u9009\uFF09"
                      }
                    ) : null
                  ] }),
                  result ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-compareGrid", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(CandidateCard, { side: "A", candidate: result.candidates.a }),
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(CandidateCard, { side: "B", candidate: result.candidates.b })
                    ] }),
                    result.judge ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("section", { className: "cs-judgePanel", "aria-label": "DSH \u8BC4\u5BA1\u7ED3\u679C", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-judgeHead", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-judgeTitle", children: "\u8BC4\u5BA1\u7ED3\u8BBA" }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Badge, { tone: result.judge.winner === "tie" ? "neutral" : "success", children: result.judge.winner === "tie" ? "\u6301\u5E73" : `${result.judge.winner} \u66F4\u4F18` }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-judgeScore", children: [
                          "A ",
                          result.judge.scores.A,
                          " \xB7 B ",
                          result.judge.scores.B
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-compareMeta", children: tokenText(result.judge.usage) })
                      ] }),
                      result.judge.summary ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "cs-judgeSummary", children: result.judge.summary }) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-judgeReasons", children: [
                        result.judge.reasonsA?.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-fieldLabel", children: "A" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { children: result.judge.reasonsA.map((reason, index) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("li", { children: reason }, index)) })
                        ] }) : null,
                        result.judge.reasonsB?.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-fieldLabel", children: "B" }),
                          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ul", { children: result.judge.reasonsB.map((reason, index) => /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("li", { children: reason }, index)) })
                        ] }) : null
                      ] })
                    ] }) : null
                  ] }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-compareHint", children: "A/B \u4E0E DSH \u8BC4\u5BA1\u4F7F\u7528 DSH \u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\u3002" })
              ]
            }
          );
        }
        function ChannelEditorModal({ channel, onClose, runAction }) {
          const [name, setName] = useState15(channel?.name ?? "");
          const [platform, setPlatform] = useState15(channel?.platform ?? "");
          const [format, setFormat] = useState15(channel?.format ?? "");
          const [context, setContext] = useState15(channel?.context ?? "");
          const [working, setWorking] = useState15(false);
          const editing = Boolean(channel);
          async function submit() {
            if (working || !name.trim() || !platform.trim() || !format.trim() || !context.trim()) return;
            setWorking(true);
            const payload = { name, platform, format, context };
            if (editing) payload.id = channel.id;
            const response = await runAction("channel.save", payload, editing ? "\u5E73\u53F0\u89C4\u5219\u4E0A\u4E0B\u6587\u5DF2\u66F4\u65B0\u3002" : "\u5E73\u53F0\u5DF2\u521B\u5EFA\u3002");
            if (response) onClose();
            else setWorking(false);
          }
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
            Modal,
            {
              title: editing ? `\u7F16\u8F91\u5E73\u53F0 \xB7 ${channel.name}` : "\u65B0\u5EFA\u5E73\u53F0",
              onClose,
              busy: working,
              onSubmit: submit,
              wide: true,
              footer: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(import_jsx_runtime11.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  Button,
                  {
                    type: "submit",
                    variant: "primary",
                    icon: "check",
                    iconSize: 15,
                    loading: working,
                    loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026",
                    disabled: working || !name.trim() || !platform.trim() || !format.trim() || !context.trim(),
                    children: editing ? "\u4FDD\u5B58" : "\u521B\u5EFA"
                  }
                )
              ] }),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(FormGrid, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u540D\u79F0", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TextInput, { value: name, disabled: working, onChange: (event) => setName(event.target.value), "aria-label": "\u5E73\u53F0\u540D\u79F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66\u56FE\u6587" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u6240\u5C5E\u5E73\u53F0", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TextInput, { value: platform, disabled: working, onChange: (event) => setPlatform(event.target.value), "aria-label": "\u6240\u5C5E\u5E73\u53F0", placeholder: "\u4F8B\u5982\uFF1A\u5C0F\u7EA2\u4E66" }) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u5F62\u5F0F", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(TextInput, { value: format, disabled: working, onChange: (event) => setFormat(event.target.value), "aria-label": "\u4EA7\u7269\u5F62\u6001", placeholder: "\u4F8B\u5982\uFF1A\u56FE\u6587\u7B14\u8BB0\u3001\u77ED\u5E16\u4E32\u3001\u89C6\u9891\u811A\u672C" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Field, { label: "\u8BF4\u660E", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  TextArea,
                  {
                    className: "cs-channelContextInput",
                    value: context,
                    disabled: working,
                    onChange: (event) => setContext(event.target.value),
                    "aria-label": "\u5E73\u53F0\u89C4\u5219\u4E0A\u4E0B\u6587",
                    placeholder: "\u63CF\u8FF0\u8BFB\u8005\u3001\u8868\u8FBE\u65B9\u5F0F\u4E0E\u4EA4\u4ED8\u8981\u6C42",
                    style: { minHeight: 190 }
                  }
                ) })
              ]
            }
          );
        }
        function PlatformsPage({ snapshot, runAction, busy = false }) {
          const channels = snapshot.channels ?? [];
          const [editingChannel, setEditingChannel] = useState15(void 0);
          return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-page cs-platformsPage", children: [
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              PageHeading,
              {
                title: "\u5E73\u53F0",
                description: "\u8BB0\u4E0B\u6BCF\u4E2A\u5E73\u53F0\u7684\u8BFB\u8005\u3001\u8BED\u6C14\u4E0E\u4EA4\u4ED8\u4E60\u60EF\u3002",
                actions: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                  Button,
                  {
                    variant: "primary",
                    icon: "plus",
                    iconSize: 16,
                    onClick: () => setEditingChannel(null),
                    disabled: !runAction || busy,
                    "aria-label": "\u65B0\u5EFA\u5E73\u53F0",
                    children: "\u65B0\u5EFA\u5E73\u53F0"
                  }
                )
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("section", { className: "cs-capSection", "aria-label": "\u5E73\u53F0\u5217\u8868", children: channels.length ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "cs-channelGrid", children: channels.map((channel) => {
              const canDelete = channels.length > 1 && Boolean(runAction) && !busy;
              return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(Card, { className: "cs-channelCard", style: { "--cs-tone": channel.color }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-channelTop cs-channelTop--compact", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "cs-channelRuleDot" }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("h3", { className: "cs-channelName", children: channel.name }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "cs-channelFormat", children: [
                    channel.platform,
                    " \xB7 ",
                    channel.format
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "cs-channelActions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      IconButton,
                      {
                        icon: "edit",
                        label: `\u7F16\u8F91\u5E73\u53F0 ${channel.name}`,
                        title: "\u7F16\u8F91\u5E73\u53F0",
                        onClick: () => setEditingChannel(channel),
                        disabled: !runAction || busy
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
                      IconButton,
                      {
                        icon: "trash",
                        label: `\u5220\u9664\u5E73\u53F0 ${channel.name}`,
                        title: channels.length <= 1 ? "\u81F3\u5C11\u4FDD\u7559\u4E00\u4E2A\u5E73\u53F0" : "\u5220\u9664\u5E73\u53F0",
                        tone: "danger",
                        onClick: async () => {
                          await runAction("channel.delete", { channelId: channel.id }, "\u5E73\u53F0\u5DF2\u5220\u9664\u3002");
                        },
                        disabled: !canDelete
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "cs-channelContext", title: channel.context, children: channel.context })
              ] }, channel.id);
            }) }) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(EmptyState, { title: "\u8FD8\u6CA1\u6709\u5E73\u53F0" }) }),
            editingChannel !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
              ChannelEditorModal,
              {
                channel: editingChannel,
                onClose: () => setEditingChannel(void 0),
                runAction
              },
              editingChannel?.id ?? "new-channel"
            ) : null
          ] });
        }
        return {
          RolesPage,
          SkillsPage,
          PlatformsPage,
          RoleEditorModal,
          SkillUploadModal,
          SkillCompareModal,
          ChannelEditorModal,
          ConfirmDialog
        };
      }

      // src/client/pages-main.tsx
      var import_jsx_runtime12 = require("react/jsx-runtime");
      var JOB_STATUS = {
        running: "\u8FDB\u884C\u4E2D",
        waiting: "\u7B49\u5F85\u56DE\u590D",
        awaiting_confirmation: "\u5F85\u786E\u8BA4",
        completed: "\u5DF2\u5B8C\u6210",
        failed: "\u5931\u8D25",
        interrupted: "\u5DF2\u4E2D\u65AD"
      };
      var JOB_KIND = {
        brief: "\u4EFB\u52A1\u4E66",
        execution: "\u6267\u884C",
        skill_authoring: "\u65B0\u5EFA Skill",
        skill_iteration: "\u8FED\u4EE3 Skill",
        skill_compare: "A/B \u5BF9\u6BD4"
      };
      function formatTime(value) {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
      }
      function createMainPages(React31, core) {
        const { useState: useState15, useEffect: useEffect14 } = React31;
        const {
          Icon,
          Button,
          Badge,
          Card,
          PageHeading,
          SectionHeader,
          EmptyState,
          Notice,
          Field,
          TextInput,
          TextArea,
          Select,
          Switch: Switch3,
          Modal,
          ConfirmDialog,
          InlineError,
          InlineLoading
        } = core;
        function statusTone(status) {
          if (status === "completed") return "success";
          if (status === "failed" || status === "interrupted") return "danger";
          if (status === "awaiting_confirmation" || status === "waiting") return "warning";
          return "neutral";
        }
        function MainModelModal({ mainBot, onClose, runAction }) {
          const initial = mainBot?.model ?? null;
          const [provider, setProvider] = useState15(initial?.provider ?? "");
          const [model, setModel] = useState15(initial?.model ?? "");
          const [reasoningEffort, setReasoningEffort] = useState15(initial?.reasoningEffort ?? "");
          const [reasoningLabel, setReasoningLabel] = useState15(initial?.reasoningLabel ?? "");
          const [catalog, setCatalog] = useState15(null);
          const [loading, setLoading] = useState15(true);
          const [working, setWorking] = useState15(false);
          useEffect14(() => {
            let alive = true;
            (async () => {
              try {
                const response = await runAction("model.catalog");
                if (!alive) return;
                const raw = response?.result;
                setCatalog(raw && typeof raw.available === "boolean" && Array.isArray(raw.providers) ? raw : { available: false, providers: [], default: null, failures: [] });
              } catch {
                if (alive) setCatalog({ available: false, providers: [], default: null, failures: [] });
              } finally {
                if (alive) setLoading(false);
              }
            })();
            return () => {
              alive = false;
            };
          }, []);
          const groups = catalog?.providers ?? [];
          const activeGroup = provider ? groups.find((item) => item.id === provider) : void 0;
          const models = !provider ? [] : activeGroup?.models?.length ? activeGroup.models : initial?.provider === provider ? [{ id: initial.model, name: initial.label }] : [];
          const modelOptions = [...models];
          if (provider && model && !modelOptions.some((item) => item.id === model)) {
            modelOptions.push({ id: model, name: initial?.provider === provider && initial?.model === model ? initial.label : model });
          }
          const activeModel = models.find((item) => item.id === model);
          const efforts = activeModel?.reasoning?.efforts ?? [];
          const selectedModelName = activeModel?.name ?? (initial?.provider === provider && initial?.model === model ? initial.label : model);
          const selectedEffortName = efforts.find((item) => item.id === reasoningEffort)?.name ?? (initial?.reasoningEffort === reasoningEffort ? reasoningLabel : reasoningEffort) ?? reasoningEffort;
          function changeProvider(next) {
            setProvider(next);
            setReasoningEffort("");
            setReasoningLabel("");
            if (!next) {
              setModel("");
              return;
            }
            const group = groups.find((item) => item.id === next);
            const preferred = group?.models?.find((item) => next === catalog?.default?.provider && item.id === catalog?.default?.model) ?? group?.models?.[0];
            if (preferred) setModel(preferred.id);
            else if (initial?.provider === next) setModel(initial.model);
            else setModel("");
          }
          async function save() {
            if (working || provider && !model) return;
            setWorking(true);
            const payload = provider && model ? {
              provider,
              model,
              label: selectedModelName || model,
              ...reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}
            } : null;
            try {
              const response = await runAction("main.model.save", { model: payload }, "\u4E3B Bot \u6A21\u578B\u914D\u7F6E\u5DF2\u4FDD\u5B58\uFF0C\u4E0B\u6B21\u4E3B Bot \u8F6E\u6B21\u751F\u6548\u3002");
              if (response) onClose();
            } finally {
              setWorking(false);
            }
          }
          return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
            Modal,
            {
              title: "\u4E3B Bot \u6A21\u578B",
              subtitle: "\u53EA\u5F71\u54CD\u4E3B Bot\uFF1B\u9886\u57DF Bot \u4E0E Skill \u5DE5\u4F5C\u4F1A\u8BDD\u4ECD\u4F7F\u7528\u5404\u81EA\u914D\u7F6E\u3002",
              onClose,
              busy: working,
              onSubmit: save,
              footer: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { onClick: onClose, disabled: working, children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { type: "submit", variant: "primary", icon: "check", loading: working, loadingLabel: "\u6B63\u5728\u4FDD\u5B58\u2026", disabled: working || Boolean(provider) && !model, children: "\u4FDD\u5B58\u6A21\u578B" })
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainForm", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Field, { label: "\u6A21\u578B\u670D\u52A1", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Select, { value: provider, onChange: (event) => changeProvider(event.target.value), "aria-label": "\u4E3B Bot \u6A21\u578B\u670D\u52A1", disabled: working, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "", children: "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B" }),
                  groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: group.id, children: group.name ?? group.id }, group.id)),
                  provider && !groups.some((group) => group.id === provider) ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("option", { value: provider, children: [
                    provider,
                    "\uFF08\u5F53\u524D\u914D\u7F6E\uFF09"
                  ] }) : null
                ] }) }),
                provider ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Field, { label: "\u6A21\u578B", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Select, { value: model, disabled: working, onChange: (event) => {
                  setModel(event.target.value);
                  setReasoningEffort("");
                  setReasoningLabel("");
                }, "aria-label": "\u4E3B Bot \u6A21\u578B", children: [
                  !modelOptions.length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "", children: "\u6CA1\u6709\u53EF\u9009\u6A21\u578B" }) : null,
                  modelOptions.map((item) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: item.id, children: item.name ?? item.id }, item.id))
                ] }) }) : null,
                provider && efforts.length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Field, { label: "\u63A8\u7406\u7B49\u7EA7", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
                  Select,
                  {
                    value: reasoningEffort,
                    disabled: working,
                    onChange: (event) => {
                      const value = event.target.value;
                      setReasoningEffort(value);
                      setReasoningLabel(efforts.find((item) => item.id === value)?.name ?? value);
                    },
                    "aria-label": "\u4E3B Bot \u63A8\u7406\u7B49\u7EA7",
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: "", children: "\u6A21\u578B\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7" }),
                      efforts.map((item) => /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("option", { value: item.id, children: item.name ?? item.id }, item.id))
                    ]
                  }
                ) }) : null,
                loading ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(InlineLoading, { label: "\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\u2026" }) : null,
                !loading && catalog && (!catalog.available || !groups.length) ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Notice, { tone: "warn", children: [
                  catalog.available ? "DSH \u5F53\u524D\u6CA1\u6709\u53EF\u7528\u6A21\u578B\u3002" : "\u65E0\u6CD5\u8BFB\u53D6 DSH \u6A21\u578B\u76EE\u5F55\u3002",
                  catalog.failures?.[0] ? ` ${catalog.failures[0].name}\uFF1A${catalog.failures[0].message}` : "",
                  "\u53EF\u4EE5\u4FDD\u5B58\u4E3A\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B\u3002"
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "cs-mainHint", children: provider ? "\u4FDD\u5B58\u540E\u4ECE\u4E3B Bot \u7684\u4E0B\u4E00\u6B21\u8F6E\u6B21\u751F\u6548\uFF1B\u5DF2\u6709\u5BF9\u8BDD\u4FDD\u7559\u3002" : "\u4E3B Bot \u8DDF\u968F DSH \u5F53\u524D\u9ED8\u8BA4\u6A21\u578B\u4E0E\u9ED8\u8BA4\u63A8\u7406\u7B49\u7EA7\u3002" })
              ] })
            }
          );
        }
        function MainApprovalList({ approvals, decidingId, busy, onDecide }) {
          return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainCards", children: approvals.map((approval) => {
            const deciding = decidingId === approval.id;
            return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Card, { className: "cs-mainApproval", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainApprovalHead", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainItemTitle", children: approval.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainItemSub", children: [
                    approval.detail,
                    " \xB7 ",
                    formatTime(approval.createdAt)
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Badge, { tone: "warning", children: approval.kind === "execute" ? "\u5F00\u59CB\u521B\u4F5C" : "\u53D1\u5E03 Skill" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainButtons", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  Button,
                  {
                    size: "sm",
                    onClick: () => onDecide(approval, false),
                    disabled: Boolean(decidingId) || busy,
                    loading: deciding,
                    loadingLabel: "\u5904\u7406\u4E2D\u2026",
                    children: "\u62D2\u7EDD"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  Button,
                  {
                    size: "sm",
                    variant: "primary",
                    icon: "check",
                    onClick: () => onDecide(approval, true),
                    disabled: Boolean(decidingId) || busy,
                    loading: deciding,
                    loadingLabel: "\u5904\u7406\u4E2D\u2026",
                    "aria-label": `\u786E\u8BA4 ${approval.title}`,
                    children: approval.kind === "execute" ? "\u786E\u8BA4\u6267\u884C" : "\u786E\u8BA4\u53D1\u5E03"
                  }
                )
              ] })
            ] }, approval.id);
          }) });
        }
        function MainJobList({ jobs, onOpenSession }) {
          return /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainCards", children: jobs.map((job) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Card, { className: "cs-mainJob", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainJobHead", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainJobHeading", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainItemTitle", children: job.title }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainItemSub", children: [
                  JOB_KIND[job.kind] ?? job.kind,
                  job.roleName ? ` \xB7 ${job.roleName}` : "",
                  job.skillName ? ` \xB7 ${job.skillName}` : "",
                  ` \xB7 ${formatTime(job.updatedAt)}`
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Badge, { tone: statusTone(job.status), children: JOB_STATUS[job.status] ?? job.status })
            ] }),
            job.error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainJobError", children: job.error }) : null,
            job.summary && !job.error ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "cs-mainJobSummary", children: job.summary }) : null,
            job.compare ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("details", { className: "cs-mainCompare", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("summary", { children: "\u67E5\u770B A/B \u5BF9\u6BD4\u7ED3\u679C" }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("pre", { children: JSON.stringify(job.compare, null, 2) })
            ] }) : null,
            job.workerSessionId ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainButtons", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              Button,
              {
                size: "sm",
                variant: "quiet",
                icon: "arrowRight",
                onClick: () => {
                  void onOpenSession(job.workerSessionId);
                },
                "aria-label": `\u6253\u5F00\u300C${job.title}\u300D\u7684\u5DE5\u4F5C\u4F1A\u8BDD`,
                children: "\u6253\u5F00\u5DE5\u4F5C\u4F1A\u8BDD"
              }
            ) }) : null
          ] }, job.id)) });
        }
        function MainPage({ snapshot, runAction, onOpenSession, busy = false }) {
          const mainBot = snapshot.mainConversations.find((item) => item.id === snapshot.activeMainConversationId) ?? null;
          const jobs = snapshot.jobs ?? [];
          const approvals = snapshot.approvals ?? [];
          const pendingApprovals = approvals.filter((approval) => approval.status === "pending");
          const [starting, setStarting] = useState15(false);
          const [modelOpen, setModelOpen] = useState15(false);
          const [decidingId, setDecidingId] = useState15("");
          const [decisionNote, setDecisionNote] = useState15("");
          async function startMain() {
            if (starting || busy) return;
            setStarting(true);
            try {
              const response = await runAction("main.start");
              const sessionId = response?.result?.sessionId ?? response?.snapshot?.mainConversations?.find((item) => item.id === response?.snapshot?.activeMainConversationId)?.sessionId;
              if (typeof sessionId === "string") await onOpenSession(sessionId);
            } finally {
              setStarting(false);
            }
          }
          async function decide(approval, approved) {
            if (decidingId || busy) return;
            setDecidingId(approval.id);
            setDecisionNote("");
            try {
              const response = await runAction("main.approval.decide", { approvalId: approval.id, approved });
              if (!response) return;
              const result = response.result;
              if (result?.stale) setDecisionNote("\u8FD9\u5F20\u5361\u5BF9\u5E94\u7684\u5185\u5BB9\u5DF2\u7ECF\u53D8\u5316\uFF0C\u65E7\u5361\u5DF2\u5931\u6548\uFF0C\u6CA1\u6709\u6267\u884C\u3002\u8BF7\u67E5\u770B\u6700\u65B0\u4EFB\u52A1\u6216\u8349\u7A3F\u540E\u91CD\u65B0\u786E\u8BA4\u3002");
              else setDecisionNote(approved ? "\u5DF2\u786E\u8BA4\uFF0CHost \u5DF2\u6309\u786E\u8BA4\u5185\u5BB9\u89E6\u53D1\u4E0B\u4E00\u6B65\u3002" : "\u5DF2\u62D2\u7EDD\uFF1B\u4EFB\u52A1\u4E66\u6216\u8349\u7A3F\u4ECD\u7136\u4FDD\u7559\uFF0C\u53EF\u4EE5\u7EE7\u7EED\u4FEE\u6539\u3002");
            } finally {
              setDecidingId("");
            }
          }
          const modelLabel = mainBot?.model ? `${mainBot.model.label} \xB7 ${mainBot.model.provider}${mainBot.model.reasoningLabel ? ` \xB7 ${mainBot.model.reasoningLabel}` : ""}` : "\u8DDF\u968F DSH \u9ED8\u8BA4\u6A21\u578B";
          return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-page cs-mainPage", children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              PageHeading,
              {
                title: "\u4E3B Bot",
                description: "\u603B\u63A7\u4EFB\u52A1\u3001\u786E\u8BA4\u4E0B\u4E00\u6B65\uFF1B\u957F\u671F\u8BB0\u5FC6\u7531 MemOS \u81EA\u52A8\u7BA1\u7406\u3002",
                actions: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(import_jsx_runtime12.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { icon: "settings", onClick: () => setModelOpen(true), disabled: !mainBot || busy, title: !mainBot ? "\u5148\u5F00\u59CB\u4E3B Bot \u5BF9\u8BDD" : "\u8BBE\u7F6E\u4E3B Bot \u6A21\u578B", children: "\u6A21\u578B" }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Button, { variant: "primary", icon: "sparkle", loading: starting, loadingLabel: "\u6B63\u5728\u8FDB\u5165\u2026", onClick: () => {
                    void startMain();
                  }, disabled: busy, children: mainBot ? "\u7EE7\u7EED\u5BF9\u8BDD" : "\u5F00\u59CB\u5BF9\u8BDD" })
                ] })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-stack", children: [
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Card, { className: "cs-mainHero", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainHeroMain", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainHeroIcon", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Icon, { name: "sparkle", size: 20 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainHeroTitle", children: "\u4E3B Bot \u662F\u4F60\u7684\u603B\u63A7\u52A9\u624B" }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "cs-mainHint", children: mainBot ? "\u5728\u539F\u751F DSH \u4F1A\u8BDD\u91CC\u5BF9\u8BDD\u3002\u6D3E\u5DE5\u4E0E\u786E\u8BA4\u7531\u96D5\u9F99\u9601\u4E3B\u9875\u9762\u548C Host \u7BA1\u7406\uFF1B\u957F\u671F\u8BB0\u5FC6\u7531 MemOS \u5B98\u65B9\u63D2\u4EF6\u81EA\u52A8\u53EC\u56DE\u4E0E\u6C89\u6DC0\u3002" : "\u8FD8\u6CA1\u6709\u4E3B Bot \u4F1A\u8BDD\u3002\u70B9\u51FB\u300C\u5F00\u59CB\u5BF9\u8BDD\u300D\uFF0C\u8FDB\u5165\u4E00\u6761\u6301\u4E45\u7684 DSH \u539F\u751F\u4F1A\u8BDD\u3002" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainHeroMeta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: modelLabel }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
                    pendingApprovals.length,
                    " \u9879\u5F85\u786E\u8BA4"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
                    jobs.filter((job) => job.status === "running" || job.status === "waiting" || job.status === "awaiting_confirmation").length,
                    " \u9879\u8FDB\u884C\u4E2D"
                  ] })
                ] })
              ] }),
              decisionNote ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Notice, { tone: "info", children: decisionNote }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { "aria-label": "\u5F85\u786E\u8BA4", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  SectionHeader,
                  {
                    title: "\u5F85\u786E\u8BA4",
                    actions: pendingApprovals.length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Badge, { tone: "warning", children: [
                      pendingApprovals.length,
                      " \u9879"
                    ] }) : null
                  }
                ),
                pendingApprovals.length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  MainApprovalList,
                  {
                    approvals: pendingApprovals,
                    decidingId,
                    busy,
                    onDecide: (approval, approved) => {
                      void decide(approval, approved);
                    }
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(EmptyState, { inline: true, icon: "check", title: "\u6CA1\u6709\u7B49\u5F85\u4F60\u786E\u8BA4\u7684\u5361\u7247", description: "\u4EFB\u52A1\u4E66\u4FDD\u5B58\u6216\u8BF7\u6C42\u53D1\u5E03\u540E\uFF0C\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { "aria-label": "\u4EFB\u52A1", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  SectionHeader,
                  {
                    title: "\u4EFB\u52A1",
                    actions: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { className: "cs-mainCount", children: [
                      jobs.length,
                      " \u9879"
                    ] })
                  }
                ),
                jobs.length ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(MainJobList, { jobs, onOpenSession }) : /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(EmptyState, { inline: true, icon: "flow", title: "\u8FD8\u6CA1\u6709\u4EFB\u52A1", description: "\u5728\u4E3B Bot \u5BF9\u8BDD\u91CC\u8BF4\u51FA\u76EE\u6807\uFF0C\u5B83\u4F1A\u9009\u62E9\u5408\u9002\u7684\u9886\u57DF Bot \u5F00\u59CB\u4EFB\u52A1\u4E66\u3002" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("section", { "aria-label": "\u957F\u671F\u8BB0\u5FC6", children: [
                /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
                  SectionHeader,
                  {
                    title: "\u957F\u671F\u8BB0\u5FC6",
                    actions: /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("a", { className: "cs-linkBtn", href: MEMOS_VIEWER_URL, target: "_blank", rel: "noopener noreferrer", children: [
                      "\u6253\u5F00 MemOS Viewer",
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Icon, { name: "arrowRight", size: 13 })
                    ] })
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(Card, { className: "cs-mainMemoryInfo", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainMemoryInfoHead", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainHeroIcon", children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(Icon, { name: "book", size: 18 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("div", { className: "cs-mainItemTitle", children: "\u7531 MemOS \u5B98\u65B9\u63D2\u4EF6\u81EA\u52A8\u7BA1\u7406" }),
                      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "cs-mainHint", children: "\u5B89\u88C5\u5E76\u542F\u7528 MemOS \u540E\uFF0CDSH \u4F1A\u5728\u76F8\u5173\u5BF9\u8BDD\u524D\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u8BB0\u5FC6\uFF0C\u5E76\u5728\u540E\u53F0\u6C89\u6DC0\u771F\u5B9E\u4F1A\u8BDD\u3002 \u8FD9\u91CC\u4E0D\u518D\u63D0\u4F9B\u5019\u9009\u5BA1\u6838\u3001\u7F6E\u9876\u3001\u6682\u505C\u6216\u7F16\u8F91\uFF1B\u9700\u8981\u67E5\u770B\u6216\u7BA1\u7406\u65F6\uFF0C\u8BF7\u6253\u5F00\u672C\u673A\u7684 MemOS Viewer\u3002" })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "cs-mainMemoryInfoFoot", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("span", { children: [
                      "Viewer\uFF1A",
                      MEMOS_VIEWER_URL
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { children: "\u5982\u679C\u65E0\u6CD5\u6253\u5F00\uFF0C\u8BF7\u786E\u8BA4 DSH \u4E2D\u5DF2\u542F\u7528 MemOS \u63D2\u4EF6\u5E76\u91CD\u542F DSH\u3002" })
                  ] })
                ] })
              ] })
            ] }),
            modelOpen ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(MainModelModal, { mainBot, onClose: () => setModelOpen(false), runAction }) : null
          ] });
        }
        return { MainPage, MainModelModal, MainApprovalList, MainJobList };
      }

      // src/client/styles.ts
      var STUDIO_CSS = `
      .cs-shell {
        /* DESIGN.md v0.6 \u2014 warm paper & moss ink, an editorial quiet workspace. */
        --cs-bg: #edece4;
        --cs-surface: #faf9f4;
        --cs-surface2: #e7e6dc;
        --cs-overlay: #f9f8f2;
        --cs-border: rgba(27, 31, 26, .13);
        --cs-border-strong: rgba(27, 31, 26, .28);
        --cs-text: #1e221d;
        --cs-muted: #6b6e63;
        --cs-brand: #294a39;
        --cs-success: #2f6048;
        --cs-warn: #8b5a22;
        --cs-error: #a44635;
        --cs-idle: #7e8075;
        --cs-brand-soft: color-mix(in srgb, var(--cs-brand) 9%, transparent);
        --cs-brand-soft-strong: color-mix(in srgb, var(--cs-brand) 16%, transparent);
        --cs-shadow: 0 28px 64px -24px rgba(23, 30, 24, .34), 0 2px 8px rgba(23, 30, 24, .06);
        --cs-shadow-soft: 0 1px 2px rgba(23, 30, 24, .04), 0 16px 36px -28px rgba(23, 30, 24, .28);
        --cs-on-brand: #f7f6ef;
        --cs-ink: #1c211c;
        --cs-ink-surface: #2b312a;
        --cs-ink-bone: #ecece2;
        --cs-ink-muted: #b0b6a9;
        --cs-ink-border: rgba(236, 236, 226, .15);
        --cs-chat-rail: 960px;
        --cs-chat-scrollbar: 15px;
        --cs-sky: #e2ece9;
        --cs-blue: #3e7c7c;
        --cs-accent: #b36249;
        --cs-accent-soft: color-mix(in srgb, var(--cs-accent) 12%, transparent);
        --cs-font-ui: Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        --cs-font-display: "Iowan Old Style", "Palatino Linotype", "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif;
        position: relative;
        display: flex;
        width: 100%;
        height: 100%;
        min-height: 720px;
        overflow: hidden;
        background: var(--cs-bg);
        color: var(--cs-text);
        font-family: Inter, "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        font-size: 14px;
        line-height: 1.55;
        -webkit-font-smoothing: antialiased;
        text-align: left;
      }
      .cs-shell *, .cs-shell *::before, .cs-shell *::after { box-sizing: border-box; }
      .cs-shell button, .cs-shell input, .cs-shell textarea, .cs-shell select { font: inherit; }
      .cs-shell button { cursor: pointer; }
      .cs-shell a:not(.cs-btn) { color: inherit; text-decoration: none; }
      .cs-shell h1, .cs-shell h2, .cs-shell h3, .cs-shell h4, .cs-shell p { margin: 0; }
      .cs-shell :focus-visible { outline: 2px solid var(--cs-brand); outline-offset: 2px; }
      .cs-shell ::selection { background: var(--cs-brand-soft-strong); }

      .cs-sidebar {
        position: relative;
        z-index: 2;
        display: flex;
        flex: 0 0 244px;
        flex-direction: column;
        width: 244px;
        height: 100%;
        padding: 22px 15px 16px;
        overflow-y: auto;
        border-right: 1px solid var(--cs-border);
        background: color-mix(in srgb, var(--cs-surface) 58%, var(--cs-bg));
      }
      .cs-brand {
        display: flex;
        align-items: center;
        gap: 11px;
        min-height: 40px;
        padding: 0 6px;
        border-radius: 12px;
        background: transparent;
        border: 0;
        color: var(--cs-text);
        text-align: left;
      }
      .cs-brand:hover .cs-brandTitle { color: var(--cs-brand); }
      .cs-brandMark {
        display: grid;
        place-items: center;
        width: 36px;
        height: 36px;
        flex: 0 0 36px;
        border-radius: 12px;
        color: var(--cs-on-brand);
        background: linear-gradient(145deg, var(--cs-brand), color-mix(in srgb, var(--cs-brand) 55%, var(--cs-success, #0ea5a4)));
        box-shadow: 0 6px 16px color-mix(in srgb, var(--cs-brand) 28%, transparent);
      }
      .cs-brandText { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
      .cs-brandTitle { font-size: 15px; font-weight: 750; letter-spacing: -.01em; transition: color .15s; }
      .cs-brandSub { margin-top: 3px; color: var(--cs-muted); font-size: 11px; letter-spacing: .05em; }

      .cs-newBtn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        margin-top: 22px;
        padding: 10px 12px;
        border: 1px solid color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border));
        border-radius: 12px;
        background: color-mix(in srgb, var(--cs-brand) 11%, var(--cs-surface));
        color: var(--cs-brand);
        font-weight: 700;
        transition: background .16s ease, transform .16s ease, box-shadow .16s ease;
      }
      .cs-newBtn:hover { background: color-mix(in srgb, var(--cs-brand) 17%, var(--cs-surface)); transform: translateY(-1px); box-shadow: var(--cs-shadow-soft); }
      .cs-newBtn:active { transform: translateY(0); }

      .cs-nav { display: flex; flex-direction: column; gap: 3px; margin-top: 22px; }
      .cs-navItem {
        display: flex;
        align-items: center;
        gap: 11px;
        width: 100%;
        min-height: 42px;
        padding: 9px 11px;
        border: 1px solid transparent;
        border-radius: 12px;
        background: transparent;
        color: var(--cs-muted);
        font-weight: 560;
        text-align: left;
        transition: background .15s ease, color .15s ease, border-color .15s ease;
      }
      .cs-navItem:hover { background: color-mix(in srgb, var(--cs-text) 5%, transparent); color: var(--cs-text); }
      .cs-navItem--active {
        background: var(--cs-brand-soft);
        border-color: color-mix(in srgb, var(--cs-brand) 16%, transparent);
        color: var(--cs-brand);
        font-weight: 700;
      }
      .cs-navItem--active:hover { background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-navIcon { display: grid; place-items: center; width: 20px; height: 20px; flex: 0 0 20px; }
      .cs-navLabel { flex: 1; min-width: 0; font-size: 13.5px; }
      .cs-navBadge {
        display: inline-grid;
        grid-auto-flow: column;
        place-items: center;
        gap: 3px;
        min-width: 19px;
        height: 19px;
        padding: 0 6px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--cs-brand) 15%, var(--cs-surface));
        color: var(--cs-brand);
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
      }
      .cs-navBadgeUnit { font-size: 10px; font-weight: 600; letter-spacing: .01em; }
      .cs-navItem:not(.cs-navItem--active) .cs-navBadge { background: color-mix(in srgb, var(--cs-muted) 11%, transparent); color: var(--cs-muted); }

      .cs-sidebarFoot { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin-top: auto; padding: 18px 4px 0; }
      .cs-localCard { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
      .cs-localDot { width: 7px; height: 7px; flex: 0 0 7px; margin-top: 6px; border-radius: 50%; background: var(--cs-success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--cs-success) 15%, transparent); }
      .cs-localText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .cs-localTitle { font-size: 12px; font-weight: 650; }
      .cs-localSub { color: var(--cs-muted); font-size: 11px; line-height: 1.45; }
      .cs-refreshBtn, .cs-iconBtn {
        display: inline-grid;
        place-items: center;
        width: 32px;
        height: 32px;
        flex: 0 0 32px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 9px;
        background: transparent;
        color: var(--cs-muted);
        transition: background .15s, color .15s, border-color .15s;
      }
      .cs-refreshBtn:hover, .cs-iconBtn:hover { background: var(--cs-surface); border-color: var(--cs-border); color: var(--cs-text); }
      .cs-refreshBtn:disabled { opacity: .45; cursor: wait; }

      .cs-main { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; height: 100%; }
      .cs-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        min-height: 58px;
        padding: 18px 30px 0;
        flex: 0 0 auto;
      }
      .cs-crumb { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--cs-muted); font-size: 12px; letter-spacing: .015em; }
      .cs-crumbSep { opacity: .42; }
      .cs-crumbCurrent { color: var(--cs-text); font-weight: 650; }
      .cs-topMeta { display: flex; align-items: center; gap: 10px; }
      .cs-enginePill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border: 1px solid var(--cs-border);
        border-radius: 999px;
        background: color-mix(in srgb, var(--cs-surface) 65%, transparent);
        color: var(--cs-muted);
        font-size: 11.5px;
        white-space: nowrap;
      }
      .cs-pulseDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-success); }
      .cs-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 30px 42px; scrollbar-width: thin; }
      .cs-page { width: 100%; max-width: 1320px; margin: 0 auto; }

      .cs-viewHead { display: flex; align-items: flex-end; justify-content: space-between; gap: 22px; margin-bottom: 22px; }
      .cs-viewTitleRow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
      .cs-eyebrow { margin-bottom: 6px; color: var(--cs-brand); font-size: 11px; font-weight: 750; letter-spacing: .12em; text-transform: uppercase; }
      .cs-viewTitle { font-size: 28px; font-weight: 760; letter-spacing: -.025em; line-height: 1.25; }
      .cs-viewSub { max-width: 720px; margin-top: 7px; color: var(--cs-muted); font-size: 13.5px; line-height: 1.7; }
      .cs-headActions { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }

      .cs-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 36px;
        padding: 8px 13px;
        border: 1px solid var(--cs-border);
        border-radius: 10px;
        background: var(--cs-surface);
        color: var(--cs-text);
        font-size: 13px;
        font-weight: 650;
        line-height: 1.2;
        text-decoration: none;
        white-space: nowrap;
        transition: background .15s ease, border-color .15s ease, transform .15s ease, box-shadow .15s ease, opacity .15s ease;
      }
      .cs-btn:hover { border-color: var(--cs-border-strong); background: var(--cs-surface2); transform: translateY(-1px); }
      .cs-btn:active { transform: translateY(0); }
      .cs-btn:disabled { opacity: .45; cursor: not-allowed; transform: none; box-shadow: none; }
      .cs-btn--primary {
        border-color: var(--cs-brand);
        background: var(--cs-brand);
        color: var(--cs-on-brand);
        box-shadow: 0 8px 20px color-mix(in srgb, var(--cs-brand) 23%, transparent);
      }
      .cs-btn--primary:hover { background: color-mix(in srgb, var(--cs-brand) 86%, var(--cs-text)); border-color: var(--cs-brand); }
      .cs-btn--subtle { border-color: transparent; background: transparent; color: var(--cs-muted); }
      .cs-btn--subtle:hover { background: color-mix(in srgb, var(--cs-text) 6%, transparent); border-color: transparent; color: var(--cs-text); }
      .cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 8%, var(--cs-surface)); color: var(--cs-error); }
      .cs-btn--sm { min-height: 30px; padding: 6px 10px; border-radius: 9px; font-size: 12px; }
      .cs-btn--wide { width: 100%; }
      .cs-btn--iconOnly { width: 34px; min-height: 34px; padding: 0; }
      .cs-btn .cs-spin { animation: cs-spin 1s linear infinite; }

      .cs-hero {
        position: relative;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 28px;
        min-height: 242px;
        padding: 32px 34px;
        overflow: hidden;
        border: 1px solid var(--cs-border);
        border-radius: 26px;
        background:
          radial-gradient(120% 160% at 100% 0%, color-mix(in srgb, var(--cs-success) 11%, transparent) 0%, transparent 48%),
          linear-gradient(122deg, color-mix(in srgb, var(--cs-brand) 15%, var(--cs-surface)) 0%, var(--cs-surface) 58%, color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)) 100%);
        box-shadow: var(--cs-shadow-soft);
      }
      .cs-heroGlow { position: absolute; z-index: 0; width: 240px; height: 240px; border-radius: 50%; pointer-events: none; background: color-mix(in srgb, var(--cs-brand) 13%, transparent); filter: blur(2px); }
      .cs-heroGlow--one { top: -124px; right: 80px; }
      .cs-heroGlow--two { right: -90px; bottom: -150px; width: 300px; height: 300px; background: color-mix(in srgb, var(--cs-success) 10%, transparent); }
      .cs-heroMain { position: relative; z-index: 1; max-width: 700px; }
      .cs-heroKicker { display: inline-flex; align-items: center; gap: 7px; padding: 5px 9px; border: 1px solid color-mix(in srgb, var(--cs-brand) 22%, var(--cs-border)); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); color: var(--cs-brand); font-size: 11.5px; font-weight: 700; letter-spacing: .03em; }
      .cs-heroTitle { max-width: 670px; margin-top: 17px; font-size: clamp(30px, 4.1vw, 46px); font-weight: 780; letter-spacing: -.04em; line-height: 1.14; }
      .cs-heroText { max-width: 590px; margin-top: 12px; color: var(--cs-muted); font-size: 14px; line-height: 1.72; }
      .cs-heroActions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
      .cs-heroTeam { display: flex; align-items: center; gap: 10px; margin-top: 18px; color: var(--cs-muted); font-size: 12px; }
      .cs-avatarStack { display: flex; padding-left: 3px; }
      .cs-avatar {
        display: inline-grid;
        place-items: center;
        width: 27px;
        height: 27px;
        flex: 0 0 27px;
        margin-left: -6px;
        border: 2px solid var(--cs-surface);
        border-radius: 50%;
        background: var(--cs-tone, var(--cs-brand));
        color: #fff;
        font-size: 11px;
        font-weight: 700;
      }
      .cs-avatar:first-child { margin-left: 0; }
      .cs-avatar--big { width: 48px; height: 48px; flex-basis: 48px; margin-left: 0; border: 0; border-radius: 15px; font-size: 19px; }
      .cs-avatar--role { width: 44px; height: 44px; flex-basis: 44px; margin-left: 0; border-radius: 14px; font-size: 17px; }
      .cs-heroPanel { position: relative; z-index: 1; flex: 0 0 224px; padding: 17px; border: 1px solid color-mix(in srgb, var(--cs-border) 90%, transparent); border-radius: 18px; background: color-mix(in srgb, var(--cs-surface) 76%, transparent); box-shadow: var(--cs-shadow-soft); backdrop-filter: blur(8px); }
      .cs-heroPanelLabel { color: var(--cs-muted); font-size: 11.5px; font-weight: 650; letter-spacing: .04em; }
      .cs-heroPanelValue { margin-top: 5px; font-size: 32px; font-weight: 770; letter-spacing: -.04em; line-height: 1.1; }
      .cs-heroPanelText { margin-top: 5px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-heroPanelBtns { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
      .cs-heroPanelBtn { width: 100%; }

      .cs-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; margin-top: 16px; }
      .cs-metric { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 15px 16px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-metricIcon { display: grid; place-items: center; width: 36px; height: 36px; flex: 0 0 36px; border-radius: 11px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-metricBody { min-width: 0; }
      .cs-metricLabel { color: var(--cs-muted); font-size: 12px; font-weight: 560; }
      .cs-metricValue { margin-top: 3px; font-size: 26px; font-weight: 760; letter-spacing: -.035em; line-height: 1.15; }
      .cs-metricSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      .cs-dashboardGrid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(300px, .85fr); gap: 16px; align-items: start; margin-top: 16px; }
      .cs-gridTwo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(280px, .85fr); gap: 16px; align-items: start; }
      .cs-card { min-width: 0; padding: 21px; border: 1px solid var(--cs-border); border-radius: 20px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-card--flush { padding: 7px; }
      .cs-card--tinted { background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
      .cs-stack { display: flex; flex-direction: column; gap: 16px; }
      .cs-cardHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 14px; }
      .cs-cardTitleGroup { min-width: 0; }
      .cs-cardTitle { font-size: 15px; font-weight: 720; letter-spacing: -.01em; }
      .cs-cardSub { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-cardAction { flex: 0 0 auto; }
      .cs-linkBtn { display: inline-flex; align-items: center; gap: 4px; padding: 3px 0; border: 0; background: transparent; color: var(--cs-brand); font-size: 12px; font-weight: 650; }
      .cs-linkBtn:hover { text-decoration: underline; text-underline-offset: 3px; }

      .cs-pipelineList { display: flex; flex-direction: column; gap: 2px; }
      .cs-projRow {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-width: 0;
        padding: 10px;
        border: 1px solid transparent;
        border-radius: 14px;
        background: transparent;
        color: var(--cs-text);
        text-align: left;
        transition: background .15s ease, border-color .15s ease, transform .15s ease;
      }
      .cs-projRow:hover { background: var(--cs-surface2); border-color: var(--cs-border); transform: translateX(2px); }
      .cs-cover {
        position: relative;
        display: grid;
        place-items: center;
        width: 58px;
        height: 58px;
        flex: 0 0 58px;
        overflow: hidden;
        border-radius: 14px;
        background:
          radial-gradient(95% 95% at 100% 0%, color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 32%, transparent) 0%, transparent 62%),
          color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 11%, var(--cs-surface2));
        color: var(--cs-tone, var(--cs-brand));
        font-size: 23px;
        font-weight: 780;
      }
      .cs-cover::after { position: absolute; right: -16px; bottom: -25px; width: 56px; height: 56px; border: 1px solid currentColor; border-radius: 50%; content: ""; opacity: .22; }
      .cs-coverGlyph { position: relative; z-index: 1; }
      .cs-cover--big { width: 76px; height: 76px; flex-basis: 76px; border-radius: 17px; font-size: 30px; }
      .cs-coverLabel { position: absolute; right: 8px; bottom: 5px; z-index: 2; color: var(--cs-muted); font-size: 10px; font-weight: 650; }
      .cs-projBody { flex: 1; min-width: 0; }
      .cs-projTop { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .cs-projTitle { flex: 1; min-width: 0; overflow: hidden; color: var(--cs-text); font-size: 13.5px; font-weight: 680; text-overflow: ellipsis; white-space: nowrap; }
      .cs-projDesc { display: -webkit-box; margin-top: 3px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 1; }
      .cs-projMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 7px; color: var(--cs-muted); font-size: 11px; }
      .cs-projArrow { display: grid; place-items: center; width: 25px; height: 25px; flex: 0 0 25px; color: var(--cs-muted); opacity: .55; }
      .cs-filterBar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 15px; }
      .cs-searchBox { position: relative; flex: 1 1 240px; max-width: 360px; }
      .cs-searchIcon { position: absolute; top: 50%; left: 12px; color: var(--cs-muted); transform: translateY(-50%); pointer-events: none; }
      .cs-searchInput { width: 100%; height: 38px; padding: 8px 12px 8px 36px; border: 1px solid var(--cs-border); border-radius: 11px; outline: none; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; }
      .cs-searchInput:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
      .cs-filterPills { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
      .cs-filterPill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 600; }
      .cs-filterPill:hover { background: color-mix(in srgb, var(--cs-text) 5%, transparent); color: var(--cs-text); }
      .cs-filterPill--active { border-color: color-mix(in srgb, var(--cs-brand) 20%, transparent); background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-filterCount { color: inherit; font-size: 11px; opacity: .7; }

      .cs-projectList { display: flex; flex-direction: column; gap: 9px; }
      .cs-projectRow { display: flex; align-items: center; gap: 16px; width: 100%; min-width: 0; padding: 15px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); color: var(--cs-text); text-align: left; box-shadow: var(--cs-shadow-soft); transition: border-color .15s, box-shadow .15s, transform .15s; }
      .cs-projectRow:hover { border-color: color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border)); box-shadow: var(--cs-shadow); transform: translateY(-2px); }
      .cs-projectRowBody { flex: 1; min-width: 0; }
      .cs-projectRowTitle { margin-top: 6px; font-size: 16px; font-weight: 710; letter-spacing: -.015em; line-height: 1.4; }
      .cs-projectRowDesc { display: -webkit-box; margin-top: 5px; overflow: hidden; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-projectRowMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 10px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-projectRowSide { display: flex; align-items: center; gap: 10px; flex: 0 0 auto; }

      .cs-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 8px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 70%, transparent); color: var(--cs-muted); font-size: 11px; line-height: 1.45; white-space: nowrap; }
      .cs-chip--brand { border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-chip--tone { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 20%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 9%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-chip--sm { padding: 2px 6px; font-size: 10.5px; }
      .cs-chipIcon { width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: var(--cs-tone, currentColor); }
      .cs-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border: 1px solid transparent; border-radius: 999px; font-size: 11px; font-weight: 650; line-height: 1.4; white-space: nowrap; }
      .cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; }
      .cs-badge--neutral { background: color-mix(in srgb, var(--cs-idle) 12%, transparent); color: var(--cs-muted); }
      .cs-badge--brand { background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-badge--info { background: color-mix(in srgb, var(--cs-brand) 9%, transparent); color: var(--cs-brand); }
      .cs-badge--success { background: color-mix(in srgb, var(--cs-success) 11%, transparent); color: var(--cs-success); }
      .cs-badge--warning { background: color-mix(in srgb, var(--cs-warn) 12%, transparent); color: var(--cs-warn); }
      .cs-badge--danger { background: color-mix(in srgb, var(--cs-error) 11%, transparent); color: var(--cs-error); }
      .cs-metaText { color: var(--cs-muted); font-size: 11.5px; }

      .cs-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 220px; padding: 30px 18px; border: 1px dashed var(--cs-border-strong); border-radius: 17px; background: color-mix(in srgb, var(--cs-surface2) 60%, transparent); text-align: center; }
      .cs-emptyIcon { display: grid; place-items: center; width: 46px; height: 46px; margin-bottom: 12px; border-radius: 14px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-emptyTitle { font-size: 14px; font-weight: 700; }
      .cs-emptyText { max-width: 420px; margin-top: 6px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
      .cs-empty .cs-btn { margin-top: 15px; }

      .cs-taskList { display: flex; flex-direction: column; gap: 7px; }
      .cs-task { display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--cs-text); text-align: left; }
      .cs-task:hover { border-color: var(--cs-border); background: var(--cs-surface2); }
      .cs-taskIcon { display: grid; place-items: center; width: 32px; height: 32px; flex: 0 0 32px; border-radius: 10px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-taskBody { flex: 1; min-width: 0; }
      .cs-taskTitle { font-size: 12.5px; font-weight: 680; }
      .cs-taskSub { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; }
      .cs-taskArrow { color: var(--cs-muted); opacity: .6; }

      .cs-activityList { display: flex; flex-direction: column; }
      .cs-activity { display: flex; align-items: flex-start; gap: 11px; width: 100%; padding: 10px 2px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 65%, transparent); background: transparent; color: var(--cs-text); text-align: left; }
      .cs-activity:last-child { border-bottom: 0; padding-bottom: 2px; }
      button.cs-activity:hover .cs-activityText { color: var(--cs-brand); }
      .cs-activityDot { display: grid; place-items: center; width: 26px; height: 26px; flex: 0 0 26px; border-radius: 9px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 10%, var(--cs-surface2)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-activityBody { flex: 1; min-width: 0; }
      .cs-activityText { font-size: 12.5px; line-height: 1.55; transition: color .15s; }
      .cs-activityTime { margin-top: 2px; color: var(--cs-muted); font-size: 11px; }

      .cs-stages { display: flex; align-items: flex-start; gap: 0; margin: 18px 2px 22px; overflow-x: auto; padding-bottom: 2px; }
      .cs-stage { display: flex; flex: 1; align-items: flex-start; min-width: 96px; }
      .cs-stageInner { display: flex; flex: 0 0 auto; flex-direction: column; align-items: center; gap: 6px; min-width: 62px; }
      .cs-stageDot { display: grid; place-items: center; width: 25px; height: 25px; border: 1px solid var(--cs-border-strong); border-radius: 50%; background: var(--cs-surface); color: var(--cs-muted); font-size: 10px; font-weight: 700; transition: background .15s, border-color .15s, color .15s; }
      .cs-stage--done .cs-stageDot { border-color: color-mix(in srgb, var(--cs-success) 40%, var(--cs-border)); background: color-mix(in srgb, var(--cs-success) 13%, var(--cs-surface)); color: var(--cs-success); }
      .cs-stage--active .cs-stageDot { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); box-shadow: 0 0 0 4px var(--cs-brand-soft); }
      .cs-stage--error .cs-stageDot { border-color: var(--cs-error); background: color-mix(in srgb, var(--cs-error) 12%, var(--cs-surface)); color: var(--cs-error); }
      .cs-stageLabel { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
      .cs-stage--done .cs-stageLabel { color: var(--cs-text); }
      .cs-stage--active .cs-stageLabel { color: var(--cs-brand); font-weight: 700; }
      .cs-stageLine { flex: 1; height: 1px; margin-top: 12px; background: var(--cs-border); }
      .cs-stageLine--done { background: color-mix(in srgb, var(--cs-success) 45%, var(--cs-border)); }

      .cs-detailHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 6px; }
      .cs-detailHeadMain { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
      .cs-backBtn { display: inline-grid; place-items: center; width: 34px; height: 34px; flex: 0 0 34px; margin-top: 2px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); color: var(--cs-muted); }
      .cs-backBtn:hover { color: var(--cs-text); border-color: var(--cs-border-strong); background: var(--cs-surface2); }
      .cs-detailTitleWrap { min-width: 0; }
      .cs-detailTitle { max-width: 840px; font-size: clamp(22px, 2.5vw, 31px); font-weight: 770; letter-spacing: -.03em; line-height: 1.3; }
      .cs-detailMeta { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
      .cs-detailActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .cs-detailGrid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(286px, .75fr); gap: 16px; align-items: start; }
      .cs-mainColumn, .cs-sideColumn { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      .cs-masterThesis { display: flex; gap: 11px; margin-bottom: 14px; padding: 11px 13px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, var(--cs-border)); border-radius: 13px; background: color-mix(in srgb, var(--cs-brand) 6%, var(--cs-surface)); }
      .cs-quoteBar { width: 3px; flex: 0 0 3px; border-radius: 2px; background: var(--cs-brand); }
      .cs-masterThesisText { font-size: 13.5px; font-weight: 640; line-height: 1.7; }
      .cs-masterBody { color: var(--cs-text); font-size: 13.5px; line-height: 1.95; white-space: pre-wrap; overflow-wrap: anywhere; }
      .cs-smallNote { margin-top: 11px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
      .cs-sourceList { display: flex; flex-direction: column; gap: 7px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-sourceTitle { color: var(--cs-muted); font-size: 11px; font-weight: 700; letter-spacing: .04em; }
      .cs-sourceCard { display: flex; align-items: flex-start; gap: 9px; padding: 8px 10px; border-radius: 10px; background: var(--cs-surface2); }
      .cs-sourceIcon { display: grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; border-radius: 7px; background: color-mix(in srgb, var(--cs-brand) 11%, var(--cs-surface)); color: var(--cs-brand); }
      .cs-sourceName { font-size: 12px; font-weight: 620; }
      .cs-sourceNote { margin-top: 2px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }
      .cs-sourceUrl { color: var(--cs-brand); text-decoration: underline; text-underline-offset: 2px; }

      .cs-channelTabs { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; padding-bottom: 14px; border-bottom: 1px solid var(--cs-border); }
      .cs-channelTab { display: inline-flex; align-items: center; gap: 7px; padding: 6px 10px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 600; }
      .cs-channelTab:hover { background: var(--cs-surface2); color: var(--cs-text); }
      .cs-channelTab--active { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 22%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 9%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-channelDot { width: 8px; height: 8px; border-radius: 50%; background: var(--cs-tone, var(--cs-brand)); }
      .cs-variantTitle { margin-top: 17px; font-size: 19px; font-weight: 740; letter-spacing: -.015em; line-height: 1.45; overflow-wrap: anywhere; }
      .cs-variantBody { margin-top: 11px; color: var(--cs-text); font-size: 13.5px; line-height: 1.9; white-space: pre-wrap; overflow-wrap: anywhere; }
      .cs-hashtags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
      .cs-hashtag { padding: 3px 8px; border-radius: 7px; background: color-mix(in srgb, var(--cs-brand) 8%, var(--cs-surface2)); color: var(--cs-brand); font-size: 11.5px; }
      .cs-reviewTop { display: flex; align-items: center; gap: 13px; margin-bottom: 14px; }
      .cs-scoreRing { display: grid; place-items: center; width: 68px; height: 68px; flex: 0 0 68px; border-radius: 50%; background: conic-gradient(var(--cs-tone, var(--cs-success)) var(--cs-score, 100%), var(--cs-border) 0); }
      .cs-scoreInner { display: flex; align-items: baseline; justify-content: center; gap: 1px; width: 54px; height: 54px; border-radius: 50%; background: var(--cs-surface); padding-top: 19px; }
      .cs-scoreValue { font-size: 18px; font-weight: 760; letter-spacing: -.04em; line-height: 1; }
      .cs-scoreLabel { font-size: 9.5px; color: var(--cs-muted); letter-spacing: -.02em; }
      .cs-reviewSummary { font-size: 13px; font-weight: 640; line-height: 1.6; }
      .cs-reviewSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-issueList { display: flex; flex-direction: column; gap: 8px; }
      .cs-issue { padding: 10px 11px; border-left: 2px solid var(--cs-tone, var(--cs-warn)); border-radius: 0 10px 10px 0; background: color-mix(in srgb, var(--cs-tone, var(--cs-warn)) 7%, var(--cs-surface2)); }
      .cs-issue--error { --cs-tone: var(--cs-error); }
      .cs-issue--warning { --cs-tone: var(--cs-warn); }
      .cs-issueHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; color: var(--cs-tone); font-size: 12px; font-weight: 700; }
      .cs-issueMsg { margin-top: 3px; color: var(--cs-text); font-size: 12px; line-height: 1.55; }
      .cs-issueSuggestion { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
      .cs-emptyIssues { display: flex; align-items: flex-start; gap: 9px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-success) 23%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-success) 6%, var(--cs-surface2)); }
      .cs-emptyIssues .cs-issueCheck { display: grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; border-radius: 50%; background: color-mix(in srgb, var(--cs-success) 15%, var(--cs-surface)); color: var(--cs-success); }
      .cs-confirmPanel { margin-top: 15px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-confirmLabel { color: var(--cs-muted); font-size: 11px; font-weight: 700; letter-spacing: .04em; }
      .cs-confirmTitle { margin-top: 4px; font-size: 14px; font-weight: 700; }
      .cs-confirmText { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.65; }
      .cs-confirmActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
      .cs-approvalBox { margin-top: 12px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-success) 22%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-success) 6%, var(--cs-surface2)); }
      .cs-approvalBy { display: flex; align-items: center; gap: 6px; color: var(--cs-success); font-size: 12px; font-weight: 700; }
      .cs-approvalNote { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; overflow-wrap: anywhere; }
      .cs-exportBox { margin-top: 11px; padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-brand) 20%, var(--cs-border)); border-radius: 12px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface2)); }
      .cs-exportName { font-size: 12px; font-weight: 700; }
      .cs-exportMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; overflow-wrap: anywhere; }

      .cs-flowHero { padding: 23px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 22px; background: linear-gradient(120deg, color-mix(in srgb, var(--cs-brand) 10%, var(--cs-surface)), var(--cs-surface) 65%, color-mix(in srgb, var(--cs-success) 5%, var(--cs-surface))); }
      .cs-flowHeroHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 15px; flex-wrap: wrap; }
      .cs-flowHeroTitle { margin-top: 4px; font-size: 20px; font-weight: 750; letter-spacing: -.02em; }
      .cs-flowHeroDesc { max-width: 700px; margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
      .cs-flowStages { display: flex; align-items: stretch; gap: 0; margin-top: 22px; overflow-x: auto; padding-bottom: 2px; }
      .cs-flowStage { position: relative; flex: 1; min-width: 126px; padding: 13px 12px; border: 1px solid var(--cs-border); border-radius: 13px; background: color-mix(in srgb, var(--cs-surface) 82%, transparent); }
      .cs-flowStage + .cs-flowStage { margin-left: 11px; }
      .cs-flowStage + .cs-flowStage::before { position: absolute; top: 50%; left: -12px; width: 12px; border-top: 1px dashed var(--cs-border-strong); content: ""; }
      .cs-flowStageNum { display: grid; place-items: center; width: 23px; height: 23px; border-radius: 7px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 11px; font-weight: 750; }
      .cs-flowStage--human { border-color: color-mix(in srgb, var(--cs-warn) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-warn) 5%, var(--cs-surface)); }
      .cs-flowStage--human .cs-flowStageNum { background: color-mix(in srgb, var(--cs-warn) 14%, var(--cs-surface)); color: var(--cs-warn); }
      .cs-flowStageTitle { margin-top: 9px; font-size: 12.5px; font-weight: 700; }
      .cs-flowStageRole { margin-top: 4px; color: var(--cs-brand); font-size: 11px; font-weight: 650; }
      .cs-flowStageDesc { margin-top: 5px; color: var(--cs-muted); font-size: 11px; line-height: 1.55; }
      .cs-flowStage--human .cs-flowStageRole { color: var(--cs-warn); }
      .cs-runsList { display: flex; flex-direction: column; gap: 10px; }
      .cs-runCard { padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-runHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .cs-runTitleWrap { min-width: 0; }
      .cs-runTitle { font-size: 14px; font-weight: 700; line-height: 1.5; }
      .cs-runMeta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-runSteps { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 13px; }
      .cs-runStep { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border: 1px solid var(--cs-border); border-radius: 999px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 11px; }
      .cs-runStepDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-border-strong); }
      .cs-runStep--done { color: var(--cs-success); border-color: color-mix(in srgb, var(--cs-success) 18%, var(--cs-border)); background: color-mix(in srgb, var(--cs-success) 5%, var(--cs-surface2)); }
      .cs-runStep--done .cs-runStepDot { background: var(--cs-success); }
      .cs-runStep--active { color: var(--cs-brand); border-color: color-mix(in srgb, var(--cs-brand) 25%, var(--cs-border)); background: var(--cs-brand-soft); font-weight: 650; }
      .cs-runStep--active .cs-runStepDot { background: var(--cs-brand); }
      .cs-runStep--waiting { color: var(--cs-muted); }
      .cs-runStep--error { color: var(--cs-error); border-color: color-mix(in srgb, var(--cs-error) 20%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 5%, var(--cs-surface2)); }
      .cs-runStep--error .cs-runStepDot { background: var(--cs-error); }
      .cs-runDetail { margin-top: 12px; padding: 9px 11px; border-radius: 10px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-runFoot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 11px; }

      .cs-roleGrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px; }
      .cs-roleCard { display: flex; flex-direction: column; min-width: 0; padding: 18px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-roleHead { display: flex; align-items: flex-start; gap: 11px; }
      .cs-roleName { padding-top: 1px; font-size: 15px; font-weight: 720; letter-spacing: -.01em; }
      .cs-roleTagline { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-roleDesc { display: -webkit-box; min-height: 42px; margin-top: 12px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.65; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-roleMeta { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 12px; }
      .cs-roleFooter { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 15px; }
      .cs-roleRevision { color: var(--cs-muted); font-size: 11px; }

      .cs-skillLayout { display: grid; grid-template-columns: 282px minmax(0, 1fr); gap: 16px; align-items: start; }
      .cs-skillList { display: flex; flex-direction: column; gap: 5px; padding: 6px; border: 1px solid var(--cs-border); border-radius: 18px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-skillItem { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 11px 10px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--cs-text); text-align: left; }
      .cs-skillItem:hover { background: var(--cs-surface2); }
      .cs-skillItem--active { border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: var(--cs-brand-soft); }
      .cs-skillIcon { display: grid; place-items: center; width: 33px; height: 33px; flex: 0 0 33px; border-radius: 10px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 12%, var(--cs-surface)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-skillInfo { flex: 1; min-width: 0; }
      .cs-skillName { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 680; }
      .cs-skillMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; }
      .cs-skillDirty { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-warn); }
      .cs-editorHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
      .cs-editorTitle { font-size: 19px; font-weight: 750; letter-spacing: -.02em; }
      .cs-editorDesc { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
      .cs-editorActions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
      .cs-editorMeta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 12px; }
      .cs-textarea.cs-textarea--code { min-height: 330px; padding: 14px 15px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace; font-size: 12.5px; line-height: 1.8; tab-size: 2; }
      .cs-skillFooter { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
      .cs-diffStat { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-diffAdd { color: var(--cs-success); }
      .cs-diffRemove { color: var(--cs-error); }
      .cs-versionList { display: flex; flex-direction: column; gap: 0; margin-top: 19px; padding-top: 15px; border-top: 1px solid var(--cs-border); }
      .cs-versionItem { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 65%, transparent); }
      .cs-versionItem:last-child { border-bottom: 0; }
      .cs-versionNum { display: inline-grid; place-items: center; min-width: 35px; height: 22px; border-radius: 7px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 11px; font-weight: 700; }
      .cs-versionItem--current .cs-versionNum { background: color-mix(in srgb, var(--cs-success) 12%, var(--cs-surface2)); color: var(--cs-success); }
      .cs-versionBody { flex: 1; min-width: 0; }
      .cs-versionNote { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-versionTime { color: var(--cs-muted); font-size: 11px; }

      .cs-capSection { margin-top: 24px; }
      .cs-sectionHead { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .cs-sectionTitle { font-size: 16px; font-weight: 730; letter-spacing: -.01em; }
      .cs-sectionSub { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
      .cs-capGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
      .cs-modelCard { display: flex; flex-direction: column; min-width: 0; padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-modelHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .cs-modelIcon { display: grid; place-items: center; width: 35px; height: 35px; border-radius: 11px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 11%, var(--cs-surface2)); color: var(--cs-tone, var(--cs-brand)); }
      .cs-modelName { margin-top: 12px; font-size: 14px; font-weight: 700; }
      .cs-modelProvider { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-modelDesc { margin-top: 10px; color: var(--cs-text); font-size: 12px; line-height: 1.65; }
      .cs-modelNote { margin-top: 6px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
      .cs-channelGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
      .cs-channelCard { min-width: 0; padding: 17px; border: 1px solid var(--cs-border); border-radius: 17px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-channelHead { display: flex; align-items: flex-start; gap: 10px; }
      .cs-channelName { font-size: 14px; font-weight: 700; }
      .cs-channelFormat { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-channelDesc { margin-top: 10px; color: var(--cs-text); font-size: 12px; line-height: 1.65; }
      .cs-ruleList { display: flex; flex-direction: column; gap: 4px; margin: 11px 0 0; padding: 0; list-style: none; }
      .cs-ruleItem { display: flex; align-items: flex-start; gap: 6px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
      .cs-ruleItem::before { width: 4px; height: 4px; flex: 0 0 4px; margin-top: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-brand)); content: ""; }
      .cs-callout { display: flex; align-items: flex-start; gap: 11px; padding: 14px 16px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 15px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
      .cs-calloutIcon { display: grid; place-items: center; width: 28px; height: 28px; flex: 0 0 28px; border-radius: 9px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-calloutTitle { font-size: 12.5px; font-weight: 680; }
      .cs-calloutText { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }

      .cs-chipRow { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .cs-variantHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-top: 17px; }
      .cs-variantHead .cs-variantTitle { margin-top: 0; }
      .cs-projectRowBody, .cs-taskBody, .cs-activityBody, .cs-skillInfo { display: block; }
      .cs-projectRowTitle, .cs-taskTitle, .cs-taskSub, .cs-activityText, .cs-activityTime, .cs-skillMeta { display: block; }

      .cs-modalBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 24px; background: color-mix(in srgb, var(--cs-text) 37%, transparent); backdrop-filter: blur(4px); animation: cs-fade .16s ease-out; }
      .cs-modal { display: flex; flex-direction: column; width: min(580px, 100%); max-height: min(86vh, 860px); overflow: hidden; border: 1px solid var(--cs-border); border-radius: 22px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 28px 90px color-mix(in srgb, var(--cs-text) 28%, transparent); animation: cs-rise .18s ease-out; outline: none; }
      .cs-modal--wide { width: min(760px, 100%); }
      .cs-modalHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 15px; padding: 22px 23px 0; }
      .cs-modalTitle { font-size: 20px; font-weight: 760; letter-spacing: -.025em; line-height: 1.3; }
      .cs-modalSubtitle { margin-top: 5px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-modalClose { display: inline-grid; place-items: center; width: 31px; height: 31px; flex: 0 0 31px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--cs-muted); }
      .cs-modalClose:hover { border-color: var(--cs-border); background: var(--cs-surface2); color: var(--cs-text); }
      .cs-modalForm { display: flex; flex-direction: column; min-height: 0; }
      .cs-modalBody { display: flex; flex-direction: column; gap: 14px; padding: 19px 23px 4px; overflow-y: auto; }
      .cs-modalFoot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; padding: 17px 23px 22px; }
      .cs-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
      .cs-fieldLabel { color: var(--cs-text); font-size: 12px; font-weight: 680; }
      .cs-fieldHint { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
      .cs-input, .cs-textarea { width: 100%; border: 1px solid var(--cs-border); border-radius: 11px; outline: none; background: var(--cs-surface2); color: var(--cs-text); font-size: 13px; line-height: 1.6; transition: border-color .15s, box-shadow .15s; }
      .cs-input { height: 39px; padding: 8px 11px; }
      .cs-textarea { min-height: 92px; padding: 9px 11px; resize: vertical; }
      .cs-input::placeholder, .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
      .cs-input:focus, .cs-textarea:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
      .cs-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
      .cs-formGrid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .cs-choiceRow { display: flex; flex-wrap: wrap; gap: 7px; }
      .cs-choice { display: flex; align-items: flex-start; gap: 8px; min-width: 150px; flex: 1; padding: 9px 10px; border: 1px solid var(--cs-border); border-radius: 11px; background: var(--cs-surface2); cursor: pointer; transition: border-color .15s, background .15s; }
      .cs-choice:hover { border-color: var(--cs-border-strong); }
      .cs-choice--active { border-color: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 38%, var(--cs-border)); background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 8%, var(--cs-surface2)); }
      .cs-choice input { margin: 3px 0 0; accent-color: var(--cs-brand); }
      .cs-choiceLabel { display: block; font-size: 12px; font-weight: 680; }
      .cs-choiceDesc { display: block; margin-top: 2px; color: var(--cs-muted); font-size: 11px; line-height: 1.45; }
      .cs-modalText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.75; }
      .cs-modalSummary { padding: 12px 13px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface2); }
      .cs-modalSummaryTitle { font-size: 13px; font-weight: 700; }
      .cs-modalSummaryMeta { margin-top: 4px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }

      .cs-toast { position: fixed; z-index: 1200; bottom: 26px; left: 50%; display: flex; align-items: flex-start; gap: 8px; max-width: min(520px, calc(100% - 34px)); padding: 10px 14px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 12px 36px color-mix(in srgb, var(--cs-text) 18%, transparent); font-size: 12.5px; line-height: 1.55; transform: translateX(-50%); animation: cs-rise .18s ease-out; }
      .cs-toast--success { border-color: color-mix(in srgb, var(--cs-success) 28%, var(--cs-border)); }
      .cs-toast--error { border-color: color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); }
      .cs-toastIcon { display: grid; place-items: center; width: 19px; height: 19px; flex: 0 0 19px; margin-top: 1px; border-radius: 50%; }
      .cs-toast--success .cs-toastIcon { background: color-mix(in srgb, var(--cs-success) 13%, transparent); color: var(--cs-success); }
      .cs-toast--error .cs-toastIcon { background: color-mix(in srgb, var(--cs-error) 13%, transparent); color: var(--cs-error); }
      .cs-toast--info .cs-toastIcon { background: var(--cs-brand-soft); color: var(--cs-brand); }

      .cs-loadingScreen { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; gap: 13px; min-height: 480px; color: var(--cs-muted); }
      .cs-spinner { width: 22px; height: 22px; border: 2px solid var(--cs-border); border-top-color: var(--cs-brand); border-radius: 50%; animation: cs-spin .8s linear infinite; }
      .cs-loadingTitle { font-size: 13px; font-weight: 650; color: var(--cs-text); }
      .cs-loadingText { font-size: 12px; }
      .cs-loadError { max-width: 440px; text-align: center; }
      .cs-loadError .cs-spin { display: none; }
      .cs-debugTrace { display: flex; flex-direction: column; gap: 6px; }
      .cs-debugStep { display: flex; gap: 10px; padding: 8px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface2); }
      .cs-debugStepNum { display: grid; place-items: center; width: 19px; height: 19px; flex: 0 0 19px; border-radius: 6px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10px; font-weight: 700; }
      .cs-debugStepTitle { font-size: 12px; font-weight: 680; }
      .cs-debugStepText { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-debugOutput { padding: 11px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, var(--cs-border)); border-radius: 11px; background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface2)); color: var(--cs-muted); font-size: 12px; line-height: 1.7; white-space: pre-wrap; }
      .cs-srOnly { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
      .cs-dotDivider { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .5; }

      /* ============================================================
         DESIGN.md v2 \u2014 warm charcoal & bone
         Reference: awesome-design-md / retool, adapted for this workbench.
         ============================================================ */
      .cs-shell {
        background-color: var(--cs-bg);
        background-image:
          linear-gradient(rgba(21, 21, 21, .035) 1px, transparent 1px),
          linear-gradient(90deg, rgba(21, 21, 21, .035) 1px, transparent 1px);
        background-size: 64px 64px;
        font-size: 14px;
        line-height: 1.5;
      }
      .cs-shell button { transition: background .15s ease, color .15s ease, border-color .15s ease, opacity .15s ease; }
      .cs-shell .cs-cardSub, .cs-sectionSub, .cs-editorDesc, .cs-roleTagline, .cs-roleDesc, .cs-channelDesc, .cs-modelDesc, .cs-modelNote { display: none !important; }
      .cs-shell .cs-smallNote { color: var(--cs-muted); font-size: 12px; line-height: 1.6; }

      /* Sidebar: warm charcoal, bone interactions */
      .cs-sidebar { flex: 0 0 228px; width: 228px; padding: 26px 18px 18px; border-right: 0; background: var(--cs-ink); color: var(--cs-ink-bone); }
      .cs-brand { gap: 10px; min-height: 36px; padding: 0 2px; border-radius: 0; color: var(--cs-ink-bone); }
      .cs-brandMark { width: 34px; height: 34px; flex-basis: 34px; border-radius: 50%; background: var(--cs-ink-bone); color: var(--cs-ink); box-shadow: none; }
      .cs-brandTitle { color: var(--cs-ink-bone); font-size: 14px; font-weight: 600; letter-spacing: .005em; }
      .cs-brandSub { margin-top: 3px; color: var(--cs-ink-muted); font-size: 12px; letter-spacing: .015em; }
      .cs-brand:hover .cs-brandTitle { color: var(--cs-ink-bone); }
      .cs-newBtn { justify-content: flex-start; min-height: 42px; margin-top: 28px; padding: 10px 15px; border: 0; border-radius: 999px; background: var(--cs-ink-bone); color: var(--cs-ink); font-size: 13.5px; font-weight: 550; box-shadow: none; }
      .cs-newBtn::after { margin-left: auto; content: "\u2192"; font-size: 15px; font-weight: 400; }
      .cs-newBtn:hover { background: #f7f8f4; box-shadow: none; transform: none; }
      .cs-nav { gap: 1px; margin-top: 28px; }
      .cs-navItem { min-height: 40px; padding: 9px 10px; border: 1px solid transparent; border-radius: 10px; color: var(--cs-ink-muted); font-weight: 450; }
      .cs-navItem:hover { background: rgba(233, 235, 223, .07); color: var(--cs-ink-bone); }
      .cs-navItem--active, .cs-navItem--active:hover { border-color: rgba(233, 235, 223, .15); background: rgba(233, 235, 223, .11); color: var(--cs-ink-bone); font-weight: 600; }
      .cs-navLabel { font-size: 13.5px; }
      .cs-navBadge { background: rgba(233, 235, 223, .12); color: var(--cs-ink-bone); font-weight: 500; }
      .cs-navItem:not(.cs-navItem--active) .cs-navBadge { border: 1px solid rgba(233, 235, 223, .16); background: transparent; color: var(--cs-ink-muted); }
      .cs-navBadgeUnit { font-size: 10.5px; }
      .cs-sidebarFoot { padding: 16px 2px 0; border-top: 1px solid var(--cs-ink-border); }
      .cs-localCard { align-items: center; gap: 8px; }
      .cs-localDot { width: 6px; height: 6px; margin-top: 0; background: #a6c9b3; box-shadow: none; }
      .cs-localTitle { color: var(--cs-ink-bone); font-size: 12px; font-weight: 450; }
      .cs-localSub { display: none; }

      /* Topbar + canvas */
      .cs-topbar { min-height: 54px; padding: 18px 40px 0; }
      .cs-crumb { gap: 8px; color: var(--cs-muted); font-size: 12.5px; letter-spacing: .005em; }
      .cs-crumbSep { opacity: .45; }
      .cs-crumbCurrent { color: var(--cs-text); font-weight: 550; }
      .cs-topMeta { gap: 10px; }
      .cs-enginePill { gap: 7px; padding: 5px 11px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-text); font-size: 12px; }
      .cs-pulseDot { background: #4f8767; box-shadow: none; }
      .cs-refreshBtn { width: 34px; height: 34px; border-radius: 50%; color: var(--cs-text); }
      .cs-refreshBtn:hover { border-color: var(--cs-border); background: var(--cs-surface2); }
      .cs-scroll { padding: 10px 40px 64px; scrollbar-color: rgba(21, 21, 21, .25) transparent; }
      .cs-page { max-width: 1280px; }

      /* Type scale: light display, quiet metadata */
      .cs-viewHead { align-items: flex-end; gap: 24px; margin-bottom: 30px; }
      .cs-viewTitle { color: var(--cs-text); font-size: clamp(36px, 3.5vw, 52px); font-weight: 330; line-height: 1.05; letter-spacing: -.045em; }
      .cs-headActions { gap: 8px; }
      .cs-sectionHead { margin-bottom: 14px; }
      .cs-sectionTitle, .cs-listHead h2 { color: var(--cs-text); font-size: 18px; font-weight: 500; line-height: 1.3; letter-spacing: -.015em; }
      .cs-cardHeader { margin-bottom: 16px; }
      .cs-cardTitle { color: var(--cs-text); font-size: 19px; font-weight: 500; line-height: 1.3; letter-spacing: -.02em; }
      .cs-cardTitleGroup { gap: 0; }
      .cs-detailTitle { color: var(--cs-text); font-size: clamp(32px, 3.4vw, 46px); font-weight: 360; line-height: 1.08; letter-spacing: -.04em; }
      .cs-detailMeta { gap: 10px 12px; margin-top: 12px; align-items: center; }
      .cs-metaText { color: var(--cs-muted); font-size: 12px; }
      .cs-engineMeta { color: var(--cs-muted); font-size: 12px; }
      .cs-briefBody { margin-top: 14px; max-width: 720px; color: var(--cs-muted); font-size: 14px; line-height: 1.75; }

      /* Hairline surfaces, no rounded card language */
      .cs-card { padding: 26px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 48%, transparent); box-shadow: none; }
      .cs-card--tinted { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 72%, transparent); }
      .cs-roleCard, .cs-modelCard, .cs-channelCard, .cs-runCard { border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 42%, transparent); box-shadow: none; }

      /* Buttons */
      .cs-btn { min-height: 38px; padding: 9px 16px; border: 1px solid var(--cs-border-strong); border-radius: 999px; background: transparent; color: var(--cs-text); font-size: 13px; font-weight: 500; box-shadow: none; }
      .cs-btn:hover { border-color: var(--cs-text); background: color-mix(in srgb, var(--cs-text) 6%, transparent); box-shadow: none; transform: none; }
      .cs-btn:active { transform: none; }
      .cs-btn--primary { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: none; }
      .cs-btn--primary:hover { border-color: #0b0b0a; background: #0b0b0a; color: #f7f8f4; box-shadow: none; }
      .cs-btn--subtle { border-color: transparent; color: var(--cs-muted); }
      .cs-btn--subtle:hover { border-color: transparent; background: color-mix(in srgb, var(--cs-text) 6%, transparent); color: var(--cs-text); }
      .cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 36%, var(--cs-border)); background: transparent; color: var(--cs-error); }
      .cs-btn--sm { min-height: 32px; padding: 7px 12px; border-radius: 999px; font-size: 12.5px; }
      .cs-btn--iconOnly { width: 38px; min-height: 38px; padding: 0; }
      .cs-btn--bone { border-color: var(--cs-ink-bone); background: var(--cs-ink-bone); color: var(--cs-ink); }
      .cs-btn--bone:hover { border-color: #f7f8f4; background: #f7f8f4; color: var(--cs-ink); }
      .cs-btn--inkGhost { border-color: var(--cs-ink-border); background: transparent; color: var(--cs-ink-bone); }
      .cs-btn--inkGhost:hover { border-color: rgba(233, 235, 223, .42); background: rgba(233, 235, 223, .07); color: var(--cs-ink-bone); }

      /* Status is text + a small dot, not a rainbow pill */
      .cs-badge { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-size: 12px; font-weight: 500; line-height: 1.3; white-space: nowrap; }
      .cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; opacity: .85; }
      .cs-badge--neutral { color: var(--cs-muted); }
      .cs-badge--info { color: var(--cs-blue); }
      .cs-badge--brand { color: var(--cs-text); }
      .cs-badge--success { color: var(--cs-success); }
      .cs-badge--warning { color: var(--cs-warn); }
      .cs-badge--danger { color: var(--cs-error); }
      .cs-chip { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; line-height: 1.4; }
      .cs-chip--sm { font-size: 12px; }
      .cs-chipIcon { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }

      /* Avatars / covers: ink surfaces, data tones become small accents */
      .cs-avatar { border: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); font-weight: 500; }
      .cs-avatar--role, .cs-avatar--big { border: 1px solid var(--cs-ink-border); border-radius: 50%; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: inset 0 -3px 0 var(--cs-tone, var(--cs-ink-border)); }
      .cs-cover { border-left: 3px solid var(--cs-tone, var(--cs-idle)); border-radius: 2px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: none; }
      .cs-cover::after { display: none; }
      .cs-coverGlyph { color: var(--cs-ink-bone); font-weight: 400; }
      .cs-coverLabel { right: 8px; bottom: 7px; color: var(--cs-ink-muted); font-size: 10px; font-weight: 450; letter-spacing: .02em; }
      .cs-cover--big { width: 84px; height: 84px; flex-basis: 84px; border-radius: 2px; font-size: 28px; }

      /* Overview: one ink focus panel, hairline work queues */
      .cs-commandRow { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(280px, .75fr); gap: 26px; align-items: stretch; margin-bottom: 38px; }
      .cs-focusCard { position: relative; display: flex; flex-direction: column; min-height: 322px; padding: 30px 32px 0; overflow: hidden; border: 1px solid var(--cs-ink); border-radius: 2px; background-color: var(--cs-ink); background-image: radial-gradient(90% 120% at 92% 0%, rgba(216, 230, 243, .16), transparent 55%); color: var(--cs-ink-bone); }
      .cs-focusKicker { display: flex; align-items: center; gap: 8px; color: var(--cs-ink-muted); font-size: 12px; letter-spacing: .02em; }
      .cs-liveDot { width: 6px; height: 6px; border-radius: 50%; background: #a6c9b3; }
      .cs-focusTitle { display: block; max-width: 760px; margin: 18px 0 0; padding: 0; border: 0; background: transparent; color: var(--cs-ink-bone); font-family: inherit; font-size: clamp(30px, 3.1vw, 44px); font-weight: 360; line-height: 1.12; letter-spacing: -.035em; text-align: left; }
      button.cs-focusTitle { cursor: pointer; }
      button.cs-focusTitle:hover { color: var(--cs-ink-bone); }
      .cs-focusMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; margin-top: 16px; color: var(--cs-ink-muted); font-size: 12.5px; }
      .cs-dotSep { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; }
      .cs-focusActions { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 24px; }
      .cs-focusStats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: auto -32px 0; border-top: 1px solid var(--cs-ink-border); }
      .cs-focusStat { display: flex; flex-direction: column-reverse; gap: 4px; min-width: 0; padding: 16px 18px 18px 20px; }
      .cs-focusStat:first-child { padding-left: 32px; }
      .cs-focusStat:last-child { padding-right: 32px; }
      .cs-focusStat + .cs-focusStat { border-left: 1px solid var(--cs-ink-border); }
      .cs-focusStat span { color: var(--cs-ink-muted); font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .cs-focusStat strong { color: var(--cs-ink-bone); font-size: 32px; font-weight: 350; line-height: 1.05; letter-spacing: -.04em; }
      .cs-nextPanel { display: flex; flex-direction: column; min-width: 0; padding-top: 2px; border-top: 1px solid var(--cs-text); }
      .cs-overMicro { margin: 14px 0 0; color: var(--cs-muted); font-size: 12px; letter-spacing: .02em; }
      .cs-nextList { display: flex; flex-direction: column; margin-top: 10px; }
      .cs-nextRow { display: flex; align-items: center; gap: 13px; width: 100%; padding: 15px 0; border: 0; border-top: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; }
      .cs-nextRow:first-child { border-top: 0; padding-top: 4px; }
      .cs-nextRow:hover .cs-nextTitle { text-decoration: underline; text-underline-offset: 3px; }
      .cs-nextNum { flex: 0 0 20px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .08em; }
      .cs-nextBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
      .cs-nextTitle { color: var(--cs-text); font-size: 15px; font-weight: 480; line-height: 1.4; }
      .cs-nextSub { color: var(--cs-muted); font-size: 12px; }
      .cs-nextRow > svg { color: var(--cs-muted); }
      .cs-nextEmpty { padding: 18px 0; color: var(--cs-muted); font-size: 13px; }
      .cs-overviewColumns { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(300px, .8fr); gap: 44px; align-items: start; }
      .cs-overviewSection, .cs-overviewSide { min-width: 0; }
      .cs-listHead { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; padding-bottom: 13px; border-bottom: 1px solid var(--cs-text); }
      .cs-countMeta { color: var(--cs-muted); font-size: 12px; }
      .cs-linkBtn { display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; background: transparent; color: var(--cs-text); font-size: 12px; font-weight: 500; }
      .cs-linkBtn:hover { text-decoration: underline; text-underline-offset: 3px; }
      .cs-linkBtn:disabled { opacity: .4; }
      .cs-overviewSection .cs-pipelineList { gap: 0; }
      .cs-overviewSection .cs-projRow { gap: 16px; padding: 17px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-overviewSection .cs-projRow:hover { border-color: var(--cs-border); background: transparent; transform: none; }
      .cs-overviewSection .cs-projRow:hover .cs-projTitle { text-decoration: underline; text-underline-offset: 3px; }
      .cs-overviewSide .cs-listHead { margin-bottom: 4px; }
      .cs-activityList { display: flex; flex-direction: column; }
      .cs-activity--v2 { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; width: 100%; padding: 13px 0; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; }
      .cs-activity--v2:hover .cs-activityText { text-decoration: underline; text-underline-offset: 3px; }
      .cs-activity--v2 .cs-activityTime { color: var(--cs-muted); font-size: 11.5px; }
      .cs-activity--v2 .cs-activityText { display: -webkit-box; overflow: hidden; color: var(--cs-text); font-size: 13px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-overEmpty { padding: 22px 0; color: var(--cs-muted); font-size: 13px; }
      .cs-empty--inline { min-height: 170px; align-items: flex-start; padding: 28px 0; border: 0; background: transparent; text-align: left; }

      /* Content list: editorial rows, no card repetition */
      .cs-filterBar { align-items: center; gap: 22px; margin: 8px 0 24px; }
      .cs-searchBox { flex-basis: 260px; max-width: 320px; }
      .cs-searchIcon { left: 2px; color: var(--cs-muted); }
      .cs-searchInput { height: 40px; padding: 8px 10px 8px 28px; border: 0; border-bottom: 1px solid var(--cs-border-strong); border-radius: 0; background: transparent; color: var(--cs-text); font-size: 13px; }
      .cs-searchInput:focus { border-color: var(--cs-text); box-shadow: none; }
      .cs-filterPills { gap: 4px; }
      .cs-filterPill { gap: 6px; padding: 7px 12px; border: 1px solid transparent; border-radius: 999px; color: var(--cs-muted); font-size: 12.5px; font-weight: 450; }
      .cs-filterPill:hover { background: rgba(21, 21, 21, .05); color: var(--cs-text); }
      .cs-filterPill--active, .cs-filterPill--active:hover { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); font-weight: 500; }
      .cs-filterCount { font-size: 11.5px; opacity: .65; }
      .cs-projectList { gap: 0; border-top: 1px solid var(--cs-text); }
      .cs-projectRow { gap: 22px; padding: 22px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; box-shadow: none; }
      .cs-projectRow:hover { border-color: var(--cs-border); background: transparent; box-shadow: none; transform: none; }
      .cs-projectRow:hover .cs-projectRowTitle { text-decoration: underline; text-underline-offset: 4px; }
      .cs-projRow { gap: 14px; padding: 15px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-projRow:hover { border-color: var(--cs-border); background: transparent; box-shadow: none; transform: none; }
      .cs-projTitle { font-size: 14px; font-weight: 500; }
      .cs-projDesc { margin-top: 4px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
      .cs-projMeta { gap: 8px 12px; margin-top: 8px; color: var(--cs-muted); font-size: 12px; }
      .cs-projArrow { color: var(--cs-muted); opacity: .5; }
      .cs-projectRowTitle { margin-top: 8px; font-size: 21px; font-weight: 450; line-height: 1.32; letter-spacing: -.02em; }
      .cs-projectRowDesc { max-width: 780px; margin-top: 5px; color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
      .cs-projectRowMeta { gap: 10px 13px; margin-top: 10px; color: var(--cs-muted); font-size: 12px; }
      .cs-projectRowSide { color: var(--cs-muted); font-size: 12px; }
      .cs-cover--big { border-left-width: 3px; }

      /* Roles: roster grid as hairline columns */
      .cs-roleGrid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0 34px; }
      .cs-roleCard { padding: 20px 0 22px; border: 0; border-top: 1px solid var(--cs-text); border-radius: 0; background: transparent; }
      .cs-roleHead { gap: 13px; align-items: center; }
      .cs-roleName { margin-top: 0; font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
      .cs-roleMeta { gap: 7px 13px; margin-top: 15px; }
      .cs-roleMeta .cs-chip { color: var(--cs-muted); font-size: 12px; }
      .cs-roleFooter { justify-content: flex-end; margin-top: auto; padding-top: 18px; }
      .cs-roleRevision { display: none; }

      /* Skills: quiet list, dark inspector-like editor */
      .cs-skillLayout { grid-template-columns: 268px minmax(0, 1fr); gap: 28px; }
      .cs-skillList { gap: 0; padding: 0; border: 0; border-top: 1px solid var(--cs-text); border-radius: 0; background: transparent; box-shadow: none; }
      .cs-skillItem { gap: 12px; padding: 14px 4px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-skillItem:hover { background: transparent; }
      .cs-skillItem--active, .cs-skillItem--active:hover { padding-left: 12px; border-bottom-color: var(--cs-text); background: transparent; box-shadow: inset 3px 0 0 var(--cs-ink); }
      .cs-skillIcon { width: 34px; height: 34px; flex-basis: 34px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }
      .cs-skillItem--active .cs-skillIcon { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
      .cs-skillName { font-size: 14px; font-weight: 500; }
      .cs-skillMeta { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
      .cs-editorHeader { align-items: flex-start; gap: 18px; }
      .cs-editorTitle { font-size: 28px; font-weight: 420; line-height: 1.2; letter-spacing: -.03em; }
      .cs-editorMeta { gap: 12px; margin-top: 12px; flex-wrap: wrap; }
      .cs-editorActions { gap: 7px; flex-wrap: wrap; justify-content: flex-end; }
      .cs-textarea.cs-textarea--code { min-height: 360px; padding: 18px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; line-height: 1.8; }
      .cs-skillFooter { gap: 20px; align-items: flex-start; margin-top: 14px; }
      .cs-skillFooter .cs-fieldHint { display: block !important; max-width: 480px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-diffStat { white-space: nowrap; }

      /* Inputs become squared and quiet */
      .cs-input, .cs-textarea, .cs-select { border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 13px; }
      .cs-input { height: 40px; }
      .cs-input:focus, .cs-textarea:focus, .cs-select:focus { border-color: var(--cs-text); box-shadow: none; outline: none; }
      .cs-field { gap: 7px; margin-bottom: 16px; }
      .cs-fieldLabel { color: var(--cs-text); font-size: 12px; font-weight: 500; letter-spacing: .01em; }
      .cs-select { width: 100%; height: 40px; padding: 7px 11px; }
      .cs-choice { min-width: 148px; padding: 11px 12px; border: 1px solid var(--cs-border); border-radius: 2px; background: transparent; }
      .cs-choice:hover { border-color: var(--cs-border-strong); }
      .cs-choice--active { border-color: var(--cs-text); background: transparent; box-shadow: inset 0 -2px 0 var(--cs-text); }
      .cs-choiceLabel { font-size: 13px; font-weight: 500; }
      .cs-choiceDesc { margin-top: 3px; color: var(--cs-muted); font-size: 12px; }
      .cs-choice input { accent-color: var(--cs-text); }

      /* Detail: stages, master, channels, right rail */
      .cs-backBtn { width: 36px; height: 36px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }
      .cs-backBtn:hover { border-color: var(--cs-text); background: transparent; }
      .cs-detailHead { align-items: flex-start; gap: 20px; margin-bottom: 18px; }
      .cs-stages { margin: 14px 0 28px; }
      .cs-stageDot { width: 22px; height: 22px; border: 1px solid var(--cs-border); background: transparent; color: var(--cs-muted); font-size: 11px; font-weight: 500; }
      .cs-stage--done .cs-stageDot { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
      .cs-stage--active .cs-stageDot { border-color: var(--cs-ink); background: transparent; color: var(--cs-text); font-weight: 600; }
      .cs-stage--error .cs-stageDot { border-color: var(--cs-error); background: transparent; color: var(--cs-error); }
      .cs-stageLabel { color: var(--cs-text); font-size: 12px; font-weight: 450; }
      .cs-stage--waiting .cs-stageLabel { color: var(--cs-muted); }
      .cs-stageLine { background: var(--cs-border); }
      .cs-stageLine--done { background: var(--cs-ink); }
      .cs-detailGrid { grid-template-columns: minmax(0, 1.55fr) minmax(310px, .7fr); gap: 28px; }
      .cs-detailGrid > .cs-card { padding: 26px 28px; }
      .cs-masterHead { margin-bottom: 18px; }
      .cs-masterThesis { gap: 15px; padding: 10px 0 10px 18px; border: 0; border-left: 2px solid var(--cs-ink); border-radius: 0; background: transparent; }
      .cs-masterThesisText { color: var(--cs-text); font-size: 16px; font-weight: 500; line-height: 1.65; }
      .cs-quoteBar { display: none; }
      .cs-masterBody { max-width: 68ch; margin-top: 22px; color: var(--cs-text); font-size: 15px; line-height: 1.95; }
      .cs-channelTabs { gap: 24px; margin-top: 4px; border-bottom: 1px solid var(--cs-border); }
      .cs-channelTab { gap: 7px; padding: 0 0 11px; border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 13px; }
      .cs-channelTab:hover { background: transparent; color: var(--cs-text); }
      .cs-channelTab--active, .cs-channelTab--active:hover { border-bottom-color: var(--cs-text); background: transparent; color: var(--cs-text); font-weight: 550; }
      .cs-channelDot { width: 6px; height: 6px; background: var(--cs-tone, var(--cs-muted)); }
      .cs-staleTag { margin-left: 2px; padding: 1px 7px; border-radius: 999px; background: var(--cs-sky); color: #26465c; font-size: 10.5px; font-weight: 500; }
      .cs-variantHead { align-items: flex-start; gap: 16px; margin-top: 20px; }
      .cs-variantTitle { font-size: 21px; font-weight: 480; line-height: 1.4; letter-spacing: -.015em; }
      .cs-variantActions { display: flex; flex-wrap: wrap; gap: 7px; justify-content: flex-end; }
      .cs-variantBody { margin-top: 12px; color: var(--cs-text); font-size: 14px; line-height: 1.9; }
      .cs-hashtags { gap: 10px; margin-top: 14px; color: var(--cs-blue); font-size: 12.5px; }
      .cs-hashtag { padding: 0; border: 0; background: transparent; color: var(--cs-blue); font-size: 12.5px; }
      .cs-sideColumn { gap: 16px; }
      .cs-sideColumn .cs-card { padding: 22px; }
      .cs-reviewTop { gap: 14px; align-items: center; }
      .cs-scoreRing { width: 62px; height: 62px; background: conic-gradient(var(--cs-tone) var(--cs-score), var(--cs-border) 0); }
      .cs-scoreInner { width: 54px; height: 54px; border: 0; background: var(--cs-bg); }
      .cs-scoreValue { font-size: 19px; font-weight: 500; }
      .cs-scoreLabel { font-size: 9px; }
      .cs-reviewSummary { font-size: 15px; font-weight: 500; }
      .cs-issue { border-radius: 2px; background: transparent; }
      .cs-issueHead { font-weight: 500; letter-spacing: .01em; }
      .cs-issueMsg { font-size: 13px; line-height: 1.6; }
      .cs-issueSuggestion { font-size: 12px; line-height: 1.6; }
      .cs-emptyIssues { padding: 2px 0 2px 13px; border: 0; border-left: 2px solid var(--cs-success); border-radius: 0; background: transparent; }
      .cs-emptyIssues .cs-issueCheck { width: 21px; height: 21px; border: 1px solid color-mix(in srgb, var(--cs-success) 44%, var(--cs-border)); border-radius: 50%; background: transparent; color: var(--cs-success); }
      .cs-approvalBox { margin-top: 16px; padding: 14px 0 0; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-approvalBy { font-size: 12.5px; font-weight: 500; }
      .cs-approvalNote { margin-top: 5px; font-size: 12px; line-height: 1.6; }
      .cs-exportBox { margin-top: 14px; padding: 14px 0 0; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-exportName { font-size: 13px; font-weight: 500; }
      .cs-exportMeta { margin-top: 5px; font-size: 12px; line-height: 1.55; }
      .cs-publishHint { margin-top: 8px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-publishList { display: grid; gap: 0; margin-top: 12px; border-top: 1px solid var(--cs-border); }
      .cs-shell a.cs-publishFile { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 42px; padding: 9px 0; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); }
      .cs-shell a.cs-publishFile:hover { text-decoration: underline; text-underline-offset: 3px; }
      .cs-publishFileMain { display: inline-flex; align-items: center; gap: 7px; min-width: 0; font-size: 13px; font-weight: 550; }
      .cs-publishFileMeta { flex: none; color: var(--cs-muted); font-size: 11px; font-weight: 400; }
      .cs-shell a.cs-publishFile--manifest .cs-publishFileMain { color: var(--cs-muted); font-weight: 450; }
      .cs-shell a.cs-publishFile--manifest:hover .cs-publishFileMain { color: var(--cs-text); }
      .cs-audit { margin-top: 12px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-audit > summary { cursor: pointer; width: fit-content; }
      .cs-audit > summary:hover { color: var(--cs-text); }
      .cs-auditBody { display: grid; gap: 4px; margin-top: 6px; line-height: 1.55; overflow-wrap: anywhere; }
      .cs-shell a.cs-auditLink { color: var(--cs-text); text-decoration: underline; text-underline-offset: 2px; width: fit-content; }
      .cs-sourceList { gap: 0; margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-sourceTitle { margin-bottom: 2px; color: var(--cs-muted); font-size: 12px; font-weight: 500; letter-spacing: .01em; }
      .cs-sourceCard { gap: 10px; padding: 12px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-sourceCard:last-child { border-bottom: 0; }
      .cs-sourceIcon { width: 24px; height: 24px; flex-basis: 24px; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-muted); }
      .cs-sourceName { font-size: 13px; font-weight: 500; }
      .cs-sourceNote { margin-top: 3px; font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
      .cs-sourceUrl { color: var(--cs-blue); text-decoration: underline; text-underline-offset: 2px; }
      .cs-confirmLabel { color: var(--cs-muted); font-size: 11.5px; letter-spacing: .03em; }
      .cs-confirmTitle { font-size: 18px; font-weight: 500; letter-spacing: -.01em; }
      .cs-confirmText { color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
      .cs-confirmActions { gap: 8px; margin-top: 16px; }

      /* Flows: editable list + dark inspector */
      .cs-flowWorkbench { margin-bottom: 36px; }
      .cs-flowBar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 0 18px; border-bottom: 1px solid var(--cs-text); }
      .cs-flowPicker { display: flex; align-items: center; gap: 11px; color: var(--cs-muted); font-size: 12px; }
      .cs-flowSelect { width: auto; height: 34px; padding: 3px 24px 3px 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-size: 17px; font-weight: 480; letter-spacing: -.01em; }
      .cs-flowVersion { color: var(--cs-muted); font-size: 12px; }
      .cs-flowGrid { display: grid; grid-template-columns: minmax(0, 1fr) 430px; gap: 34px; align-items: start; }
      .cs-flowStepsColumn { min-width: 0; padding-top: 18px; }
      .cs-flowNameField .cs-input { height: 44px; padding: 6px 0; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); font-size: 19px; font-weight: 430; letter-spacing: -.02em; }
      .cs-flowSteps { display: flex; flex-direction: column; margin-top: 10px; }
      .cs-flowStep { display: flex; align-items: center; gap: 15px; width: 100%; padding: 16px 4px; border: 0; border-top: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); text-align: left; }
      .cs-flowStep:last-child { border-bottom: 1px solid var(--cs-border); }
      .cs-flowStep:hover { background: rgba(21, 21, 21, .04); }
      .cs-flowStep--active, .cs-flowStep--active:hover { padding-right: 14px; padding-left: 14px; border-color: var(--cs-ink); border-radius: 2px; background: var(--cs-ink); color: var(--cs-ink-bone); }
      .cs-flowStepNum { flex: 0 0 26px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .07em; }
      .cs-flowStep--active .cs-flowStepNum { color: var(--cs-ink-muted); }
      .cs-flowStepBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
      .cs-flowStepTitle { font-size: 16px; font-weight: 480; line-height: 1.4; letter-spacing: -.01em; }
      .cs-flowStepRole { color: var(--cs-muted); font-size: 12px; }
      .cs-flowStep--active .cs-flowStepRole { color: var(--cs-ink-muted); }
      .cs-flowStep > svg { color: var(--cs-muted); }
      .cs-flowStep--active > svg { color: var(--cs-ink-muted); }
      .cs-flowInspector { position: sticky; top: 4px; padding: 26px; border: 1px solid var(--cs-ink); border-radius: 2px; background: var(--cs-ink-surface); color: var(--cs-ink-bone); --cs-text: var(--cs-ink-bone); --cs-muted: var(--cs-ink-muted); --cs-border: var(--cs-ink-border); --cs-border-strong: #68685f; --cs-surface: var(--cs-ink-surface); --cs-surface2: var(--cs-ink); --cs-brand: var(--cs-ink-bone); --cs-on-brand: var(--cs-ink); --cs-brand-soft: rgba(233, 235, 223, .1); }
      .cs-flowInspectorHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
      .cs-flowStepIndex { margin-bottom: 9px; color: var(--cs-muted); font-size: 11px; letter-spacing: .14em; }
      .cs-flowInspectorTitle { margin: 0; color: var(--cs-text); font-size: 26px; font-weight: 380; line-height: 1.2; letter-spacing: -.03em; }
      .cs-stepMoves { display: flex; gap: 6px; }
      .cs-iconButton { display: inline-grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); font-size: 14px; }
      .cs-iconButton:hover:not(:disabled) { border-color: var(--cs-text); background: rgba(233, 235, 223, .08); }
      .cs-iconButton:disabled { opacity: .3; cursor: not-allowed; }
      .cs-flowInspector .cs-input, .cs-flowInspector .cs-textarea, .cs-flowInspector .cs-select { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); }
      .cs-flowInspector .cs-input:focus, .cs-flowInspector .cs-textarea:focus, .cs-flowInspector .cs-select:focus { border-color: var(--cs-ink-bone); }
      .cs-flowInstruction { min-height: 156px; font-size: 13px; line-height: 1.75; resize: vertical; }
      .cs-flowScope { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-flowExecution { display: grid; gap: 8px; margin-bottom: 14px; padding: 13px 15px; border: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 55%, transparent); }
      .cs-flowExecution .cs-chipRow { gap: 6px; }
      .cs-flowExecution .cs-chip { padding: 2px 7px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-text); font-size: 11px; }
      .cs-runsHead { margin-top: 2px; }
      .cs-runsList { gap: 0; }
      .cs-runCard { padding: 20px 0 18px; border: 0; border-top: 1px solid var(--cs-border); border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-runCard + .cs-runCard { border-top: 0; }
      .cs-runTitle { font-size: 15px; font-weight: 500; }
      .cs-runMeta { gap: 7px 10px; margin-top: 6px; color: var(--cs-muted); font-size: 12px; }
      .cs-runSteps { gap: 8px 17px; margin-top: 14px; }
      .cs-runStep { gap: 6px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; }
      .cs-runStepDot { width: 5px; height: 5px; }
      .cs-runStep--done { border: 0; background: transparent; color: var(--cs-text); }
      .cs-runStep--done .cs-runStepDot { background: #4f8767; }
      .cs-runStep--active { border: 0; background: transparent; color: var(--cs-text); font-weight: 550; }
      .cs-runStep--active .cs-runStepDot { background: var(--cs-text); }
      .cs-runStep--error { border: 0; background: transparent; color: var(--cs-error); }
      .cs-runDetail { margin-top: 12px; padding: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 12px; }
      .cs-runFoot { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--cs-border); }

      /* Models & channels */
      .cs-sectionLabel { padding-bottom: 12px; margin-bottom: 0; border-bottom: 1px solid var(--cs-text); color: var(--cs-text); font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
      .cs-engineGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-top: 18px; }
      .cs-engineGrid--single { grid-template-columns: minmax(0, 680px); }
      .cs-engineCard { display: flex; flex-direction: column; min-height: 156px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
      .cs-engineCard--active { border-color: var(--cs-ink); box-shadow: inset 0 3px 0 var(--cs-ink); }
      .cs-engineHead { display: flex; align-items: center; gap: 10px; }
      .cs-engineMark { display: grid; place-items: center; width: 30px; height: 30px; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
      .cs-engineName { color: var(--cs-text); font-size: 18px; font-weight: 480; letter-spacing: -.015em; }
      .cs-engineCurrent { margin-left: auto; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .04em; }
      .cs-engineMeta { margin-top: 18px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.5; overflow-wrap: anywhere; }
      .cs-engineActions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; padding-top: 18px; }
      .cs-executionCard { display: flex; flex-direction: column; gap: 16px; margin-top: 18px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
      .cs-executionHead { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
      .cs-executionIdentity { flex: 1 1 260px; min-width: 0; }
      .cs-executionHead > .cs-badge { margin-left: auto; }
      .cs-executionName { color: var(--cs-text); font-size: 18px; font-weight: 500; letter-spacing: -.015em; }
      .cs-executionMeta { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
      .cs-executionTarget { display: flex; flex-direction: column; gap: 9px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-executionTargetHead { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .cs-executionTargetHead > .cs-badge { margin-left: auto; }
      .cs-executionTargetName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
      .cs-executionAgents { display: flex; flex-wrap: wrap; gap: 7px; }
      .cs-mediaGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 26px; margin-top: 0; }
      .cs-mediaCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 0 18px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-mediaTop { display: flex; align-items: center; gap: 8px; }
      .cs-mediaIcon { display: grid; place-items: center; width: 28px; height: 28px; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
      .cs-mediaType { color: var(--cs-muted); font-size: 12px; }
      .cs-mediaTop .cs-badge { margin-left: auto; }
      .cs-mediaName { margin-top: 14px; color: var(--cs-text); font-size: 17px; font-weight: 500; letter-spacing: -.015em; }
      .cs-mediaFacts { display: flex; flex-direction: column; gap: 4px; margin: 10px 0 0; }
      .cs-mediaFacts > div { display: flex; gap: 10px; min-width: 0; }
      .cs-mediaFacts dt { flex: 0 0 32px; color: var(--cs-muted); font-size: 12px; }
      .cs-mediaFacts dd { min-width: 0; margin: 0; overflow: hidden; color: var(--cs-text); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
      .cs-mediaFoot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 14px; color: var(--cs-muted); font-size: 11.5px; }
      .cs-channelGrid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 26px; }
      .cs-channelCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 0 18px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; }
      .cs-channelTop { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cs-channelRuleDot { width: 7px; height: 7px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
      .cs-channelName { margin: 0; color: var(--cs-text); font-size: 16px; font-weight: 500; letter-spacing: -.01em; }
      .cs-channelFormat { margin-left: auto; color: var(--cs-muted); font-size: 12px; }
      .cs-channelLimits { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 13px; color: var(--cs-text); font-size: 12px; }
      .cs-ruleList { gap: 6px; margin-top: 13px; }
      .cs-ruleItem { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-inlineLoading { display: flex; align-items: center; gap: 10px; padding: 24px 0; color: var(--cs-muted); font-size: 13px; }
      .cs-capSection { margin-top: 34px; }
      .cs-capSection .cs-listHead { padding-bottom: 12px; }
      .cs-mediaGrid, .cs-channelGrid { margin-top: 2px; }

      /* Modal: an ink sheet with bone controls */
      .cs-modalBackdrop { background: rgba(12, 12, 11, .52); backdrop-filter: blur(5px); }
      .cs-modal { --cs-bg: #1c1c1b; --cs-overlay: #1c1c1b; --cs-surface: #242424; --cs-surface2: #151515; --cs-text: #e9ebdf; --cs-muted: #a9aaa1; --cs-border: #3f3f3d; --cs-border-strong: #66665f; --cs-brand: #e9ebdf; --cs-on-brand: #151515; --cs-brand-soft: rgba(233, 235, 223, .08); --cs-brand-soft-strong: rgba(233, 235, 223, .15); --cs-success: #a6c9b3; --cs-warn: #d7aa6e; --cs-error: #e69d8f; --cs-idle: #8e8e84; color-scheme: dark; width: min(560px, 100%); max-height: min(86vh, 860px); border: 1px solid var(--cs-border); border-radius: 4px; background: var(--cs-overlay); color: var(--cs-text); box-shadow: 0 32px 100px rgba(0, 0, 0, .42); }
      .cs-modal--wide { width: min(720px, 100%); }
      .cs-modalHead { align-items: flex-start; padding: 26px 28px 0; }
      .cs-modalTitle { color: var(--cs-text); font-size: 24px; font-weight: 380; line-height: 1.25; letter-spacing: -.03em; }
      .cs-modalClose { width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: var(--cs-muted); }
      .cs-modalClose:hover { background: rgba(233, 235, 223, .08); color: var(--cs-text); }
      .cs-modalBody { padding: 22px 28px 8px; }
      .cs-modalFoot { gap: 9px; padding: 18px 28px 26px; }
      .cs-modal .cs-btn { border-color: var(--cs-border-strong); color: var(--cs-text); }
      .cs-modal .cs-btn:hover { border-color: var(--cs-text); background: rgba(233, 235, 223, .08); color: var(--cs-text); }
      .cs-modal .cs-btn--primary { border-color: var(--cs-ink-bone); background: var(--cs-ink-bone); color: var(--cs-ink); }
      .cs-modal .cs-btn--primary:hover { border-color: #f7f8f4; background: #f7f8f4; color: var(--cs-ink); }
      .cs-modal .cs-input, .cs-modal .cs-textarea, .cs-modal .cs-select { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); }
      .cs-modal .cs-input::placeholder, .cs-modal .cs-textarea::placeholder { color: rgba(233, 235, 223, .34); }
      .cs-modal .cs-input:focus, .cs-modal .cs-textarea:focus, .cs-modal .cs-select:focus { border-color: var(--cs-ink-bone); box-shadow: none; }
      .cs-modal .cs-fieldLabel { color: var(--cs-text); }
      .cs-modal .cs-choice { border-color: var(--cs-border); background: transparent; }
      .cs-modal .cs-choice--active { border-color: var(--cs-ink-bone); box-shadow: inset 0 -2px 0 var(--cs-ink-bone); background: rgba(233, 235, 223, .04); }
      .cs-modal .cs-choiceDesc { color: var(--cs-muted); }
      .cs-modal .cs-modalText { color: var(--cs-muted); font-size: 13px; }
      .cs-modal .cs-modalNotice { display: flex; flex-direction: column; gap: 5px; padding: 18px 0; }
      .cs-modalNoticeTitle { color: var(--cs-text); font-size: 18px; font-weight: 430; letter-spacing: -.015em; }
      .cs-modalNoticeText { color: var(--cs-muted); font-size: 13px; line-height: 1.65; }
      .cs-modal .cs-flowScope { color: var(--cs-muted); font-size: 12px; }
      .cs-modal .cs-debugStep { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); }
      .cs-modal .cs-debugStepNum { background: rgba(233, 235, 223, .08); color: var(--cs-text); font-weight: 500; }
      .cs-modal .cs-debugOutput { border-color: var(--cs-border); border-radius: 2px; background: var(--cs-surface2); color: var(--cs-text); font-size: 12.5px; }
      .cs-modal .cs-empty { color: var(--cs-text); }
      .cs-modal .cs-emptyTitle { color: var(--cs-text); font-weight: 450; }
      .cs-modal .cs-emptyText, .cs-modal .cs-smallNote { color: var(--cs-muted); }
      .cs-modal .cs-issue { border-color: var(--cs-border); }

      /* Toast */
      .cs-toast { padding: 10px 16px; border: 1px solid var(--cs-ink-border); border-radius: 999px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: 0 12px 32px rgba(0, 0, 0, .18); font-size: 13px; }
      .cs-toast--error { border-color: var(--cs-error); color: #f2c6bd; }
      .cs-toastIcon { color: currentColor; }
      .cs-loadingTitle { color: var(--cs-text); font-size: 15px; font-weight: 500; }
      .cs-loadingText { color: var(--cs-muted); font-size: 12.5px; }
      .cs-spinner { border-color: rgba(21, 21, 21, .2); border-top-color: var(--cs-text); }
      .cs-modal .cs-spinner { border-color: rgba(233, 235, 223, .24); border-top-color: var(--cs-text); }
      .cs-debugTrace { gap: 5px; }
      .cs-debugStep { border-radius: 2px; }
      .cs-emptyTitle { font-size: 18px; font-weight: 450; letter-spacing: -.01em; }
      .cs-emptyText { color: var(--cs-muted); font-size: 13px; }
      .cs-emptyIcon { border: 1px solid var(--cs-border); border-radius: 50%; background: transparent; color: var(--cs-text); }

      @keyframes cs-spin { to { transform: rotate(360deg); } }
      @keyframes cs-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes cs-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes cs-rise-centered { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }
      .cs-toast { animation-name: cs-rise-centered; }

      @media (max-width: 1120px) {
        .cs-dashboardGrid, .cs-detailGrid, .cs-gridTwo { grid-template-columns: minmax(0, 1fr); }
        .cs-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-capGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-skillLayout { grid-template-columns: 242px minmax(0, 1fr); }
      }
      @media (max-width: 860px) {
        .cs-shell { flex-direction: column; height: auto; min-height: 100%; overflow: visible; }
        .cs-sidebar { flex: none; width: 100%; height: auto; padding: 11px 15px; overflow-x: auto; border-right: 0; border-bottom: 1px solid var(--cs-border); flex-direction: row; align-items: center; gap: 9px; }
        .cs-brandText, .cs-sidebarFoot { display: none; }
        .cs-brand { flex: 0 0 auto; padding: 0; }
        .cs-newBtn { flex: 0 0 auto; width: auto; margin-top: 0; padding: 8px 10px; font-size: 12px; }
        .cs-nav { flex: 1 1 auto; flex-direction: row; margin-top: 0; min-width: 0; overflow-x: auto; }
        .cs-navItem { flex: 0 0 auto; min-height: 36px; padding: 8px 9px; }
        .cs-navLabel { font-size: 12px; }
        .cs-navBadge { display: none; }
        .cs-main { height: auto; min-height: 0; }
        .cs-scroll { overflow: visible; padding: 8px 17px 36px; }
        .cs-topbar { min-height: 42px; padding: 12px 17px 0; }
        .cs-topMeta .cs-enginePill { display: none; }
        .cs-hero { padding: 24px; flex-direction: column; align-items: flex-start; }
        .cs-heroPanel { flex: none; width: 100%; }
        .cs-viewHead { align-items: flex-start; flex-direction: column; margin-bottom: 17px; }
        .cs-viewTitle { font-size: 25px; }
        .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
        .cs-skillList { flex-direction: row; overflow-x: auto; align-items: stretch; }
        .cs-skillItem { flex: 0 0 200px; }
      }
      @media (max-width: 620px) {
        .cs-metrics, .cs-capGrid, .cs-channelGrid, .cs-formGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-metrics { gap: 9px; }
        .cs-hero { border-radius: 20px; padding: 21px; min-height: 0; }
        .cs-heroTitle { font-size: 30px; }
        .cs-card { padding: 16px; border-radius: 17px; }
        .cs-projectRow { align-items: flex-start; gap: 11px; padding: 12px; }
        .cs-cover--big { width: 58px; height: 58px; flex-basis: 58px; font-size: 23px; }
        .cs-projectRowSide { display: none; }
        .cs-detailTitle { font-size: 23px; }
        .cs-modalBackdrop { padding: 12px; align-items: flex-end; }
        .cs-modal { max-height: 92vh; border-radius: 19px; }
        .cs-modalHead { padding: 18px 17px 0; }
        .cs-modalBody { padding: 15px 17px 4px; }
        .cs-modalFoot { padding: 14px 17px 18px; }
        .cs-stage { min-width: 83px; }
        .cs-flowStage { min-width: 114px; }
      }
      /* DESIGN.md v2 responsive \u2014 grids and dark work surfaces */
      @media (max-width: 1120px) {
        .cs-commandRow, .cs-overviewColumns, .cs-flowGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-focusCard { min-height: 0; }
        .cs-flowInspector { position: static; }
        .cs-mediaGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-roleGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 860px) {
        .cs-sidebar { padding: 12px 15px; background: var(--cs-ink); }
        .cs-newBtn::after { display: none; }
        .cs-scroll { padding: 10px 18px 44px; }
        .cs-topbar { padding: 14px 18px 0; }
        .cs-viewTitle { font-size: 30px; }
        .cs-engineGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-mediaGrid, .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-roleGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-focusCard { padding: 24px 24px 0; }
        .cs-focusStats { margin-right: -24px; margin-left: -24px; }
        .cs-focusStat:first-child { padding-left: 24px; }
        .cs-focusStat:last-child { padding-right: 24px; }
        .cs-variantHead { flex-direction: column; }
        .cs-variantActions { justify-content: flex-start; }
        .cs-editorHeader { flex-direction: column; }
        .cs-editorActions { justify-content: flex-start; }
      }
      @media (max-width: 620px) {
        .cs-focusCard { padding: 22px 20px 0; }
        .cs-focusStats { grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 22px -20px 0; }
        .cs-focusStat, .cs-focusStat:first-child, .cs-focusStat:last-child { padding: 13px 16px; }
        .cs-focusStat:nth-child(odd) { border-left: 0; }
        .cs-focusStat:nth-child(even) { border-left: 1px solid var(--cs-ink-border); }
        .cs-focusStat:nth-child(n+3) { border-top: 1px solid var(--cs-ink-border); }
        .cs-mediaGrid, .cs-channelGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-card { padding: 18px; border-radius: 2px; }
        .cs-projectRow { align-items: flex-start; gap: 13px; padding: 17px 0; }
        .cs-cover--big { width: 64px; height: 64px; flex-basis: 64px; font-size: 24px; }
        .cs-filterBar { align-items: stretch; gap: 12px; }
        .cs-searchBox { flex-basis: 100%; max-width: none; }
        .cs-flowInspector { padding: 20px; }
        .cs-modal { border-radius: 4px; }
        .cs-modalHead { padding: 20px 18px 0; }
        .cs-modalBody { padding: 17px 18px 4px; }
        .cs-modalFoot { padding: 15px 18px 20px; }
        .cs-detailGrid > .cs-card { padding: 18px; }
        .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
        .cs-skillItem { flex-basis: 190px; }
      }
      /* v0.9 \u2014 per-Bot model and reasoning summary */
      .cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

      /* v0.10 \u2014 main Bot workspace: approvals, jobs and the MemOS viewer entry */
      .cs-shell .cs-mainHero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 24px; padding: 22px 24px; border-color: color-mix(in srgb, var(--cs-brand) 20%, var(--cs-border)); background: linear-gradient(120deg, var(--cs-surface), color-mix(in srgb, var(--cs-brand-soft) 55%, var(--cs-surface))); }
      .cs-shell .cs-mainHeroMain { display: flex; align-items: center; gap: 13px; min-width: 0; }
      .cs-shell .cs-mainHeroIcon { display: grid; place-items: center; flex: 0 0 auto; width: 40px; height: 40px; border-radius: 12px; background: var(--cs-brand-soft-strong); color: var(--cs-brand); }
      .cs-shell .cs-mainHeroTitle { margin-bottom: 3px; font-family: var(--cs-font-display); font-size: 21px; line-height: 1.35; letter-spacing: -.012em; }
      .cs-shell .cs-mainHint { color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
      .cs-shell .cs-mainHeroMeta { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-mainHeroMeta span + span::before { content: '\xB7'; margin-right: 14px; color: var(--cs-border-strong); }
      .cs-shell .cs-mainCount { color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
      .cs-shell .cs-mainCards { display: flex; flex-direction: column; gap: 9px; }
      .cs-shell .cs-mainApproval, .cs-shell .cs-mainJob { padding: 16px 18px; }
      .cs-shell .cs-mainApproval { border-left: 3px solid var(--cs-warn); }
      .cs-shell .cs-mainApprovalHead, .cs-shell .cs-mainJobHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .cs-shell .cs-mainJobHeading { min-width: 0; }
      .cs-shell .cs-mainItemTitle { overflow-wrap: anywhere; font-size: 14px; font-weight: 600; line-height: 1.5; }
      .cs-shell .cs-mainItemSub { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
      .cs-shell .cs-mainButtons { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 7px; margin-top: 12px; }
      .cs-shell .cs-mainApproval .cs-mainButtons, .cs-shell .cs-mainJob .cs-mainButtons { margin-top: 12px; }
      .cs-shell .cs-mainJobSummary { margin-top: 10px; color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; }
      .cs-shell .cs-mainJobError { margin-top: 10px; padding: 9px 11px; border-radius: 8px; background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); font-size: 12px; line-height: 1.65; }
      .cs-shell .cs-mainCompare { margin-top: 10px; font-size: 12px; }
      .cs-shell .cs-mainCompare summary { cursor: pointer; color: var(--cs-muted); }
      .cs-shell .cs-mainCompare pre { max-height: 280px; margin: 8px 0 0; padding: 11px; overflow: auto; border-radius: 8px; background: var(--cs-surface2); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
      .cs-shell .cs-mainMemoryInfo { padding: 18px 20px; }
      .cs-shell .cs-mainMemoryInfoHead { display: flex; align-items: flex-start; gap: 12px; }
      .cs-shell .cs-mainMemoryInfoHead .cs-mainHeroIcon { width: 36px; height: 36px; border-radius: 10px; }
      .cs-shell .cs-mainMemoryInfo .cs-mainHint { max-width: 760px; margin-top: 4px; }
      .cs-shell .cs-mainMemoryInfoFoot { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 11.5px; line-height: 1.7; }
      .cs-shell .cs-linkBtn { text-decoration: none; }
      .cs-shell .cs-mainForm { display: flex; flex-direction: column; gap: 13px; }
      .cs-shell .cs-mainFormRow { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 13px; }
      .cs-shell .cs-mainSwitches { display: flex; flex-wrap: wrap; gap: 10px 22px; }
      @media (max-width: 860px) {
        .cs-shell .cs-mainApprovalHead, .cs-shell .cs-mainJobHead { flex-direction: column; }
        .cs-shell .cs-mainFormRow { grid-template-columns: minmax(0, 1fr); }
      }
      @media (prefers-reduced-motion: reduce) {
        .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
      }

      /* Initial media Skills \u2014 one dark sheet, real generated artifacts. */
      .cs-formError { padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--cs-error) 35%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); font-size: 12.5px; line-height: 1.6; }
      .cs-mediaModelLine { display: flex; align-items: center; gap: 10px; min-height: 32px; flex-wrap: wrap; }
      .cs-mediaModelName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
      .cs-mediaDocs { margin-left: auto; color: var(--cs-muted); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
      .cs-mediaDocs:hover { color: var(--cs-text); }
      .cs-mediaPrompt { min-height: 120px; resize: vertical; }
      .cs-mediaResult { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid var(--cs-border); background: var(--cs-surface); }
      .cs-mediaResultHead { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
      .cs-mediaResultTitle { color: var(--cs-text); font-size: 13px; font-weight: 500; }
      .cs-mediaResultModel { color: var(--cs-muted); font-size: 12px; }
      .cs-mediaPending { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
      .cs-mediaPendingText { flex: 1 1 240px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
      .cs-mediaEmpty { padding: 14px; border: 1px dashed var(--cs-border); color: var(--cs-muted); font-size: 12.5px; text-align: center; }
      .cs-mediaArtifact { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
      .cs-mediaPreview { display: block; width: 100%; max-height: 330px; object-fit: contain; border: 1px solid var(--cs-border); background: var(--cs-ink); }
      .cs-mediaAudio { display: block; width: 100%; height: 40px; color-scheme: dark; }
      .cs-media3d { display: flex; gap: 12px; align-items: center; padding: 16px; border: 1px solid var(--cs-border); background: var(--cs-surface2); }
      .cs-media3dIcon { display: grid; place-items: center; width: 42px; height: 42px; flex: 0 0 42px; border: 1px solid var(--cs-border); color: var(--cs-text); }
      .cs-media3dName { color: var(--cs-text); font-size: 13px; font-weight: 500; }
      .cs-mediaMeta { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-mediaDownload { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; color: var(--cs-text); font-size: 12.5px; text-decoration: underline; text-underline-offset: 3px; }
      .cs-mediaDownload:hover { color: var(--cs-muted); }
      .cs-mediaHistory { display: flex; flex-direction: column; padding-top: 12px; border-top: 1px solid var(--cs-border); }
      .cs-mediaHistoryTitle { margin-bottom: 5px; color: var(--cs-muted); font-size: 11.5px; letter-spacing: .04em; }
      .cs-mediaHistoryRow { display: flex; width: 100%; align-items: center; gap: 10px; padding: 9px 2px; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-size: 12px; }
      .cs-mediaHistoryRow:last-child { border-bottom: 0; }
      .cs-mediaHistoryRow:hover, .cs-mediaHistoryRow--active { background: var(--cs-brand-soft); }
      .cs-mediaHistoryPrompt { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-mediaHistoryTime { flex: 0 0 auto; color: var(--cs-muted); font-size: 11.5px; }
      .cs-mediaStatus { flex: 0 0 auto; }
      .cs-mediaStatus--succeeded { color: var(--cs-success); }
      .cs-mediaStatus--pending { color: var(--cs-warn); }
      .cs-mediaStatus--failed { color: var(--cs-error); }

      /* Workspace controls: segmented tabs, switches and production board */
      .cs-segmented { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--cs-border); border-radius: 999px; background: var(--cs-surface); }
      .cs-segment { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 12px; border: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; cursor: pointer; }
      .cs-segment:hover { color: var(--cs-text); }
      .cs-segment--active, .cs-segment--active:hover { background: var(--cs-text); color: var(--cs-on-brand); }
      .cs-segmentCount { font-size: 10.5px; opacity: .7; }
      .cs-switch { display: inline-flex; align-items: center; gap: 8px; padding: 4px 0; border: 0; background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; cursor: pointer; }
      .cs-switch:hover { color: var(--cs-text); }
      .cs-switchTrack { position: relative; display: inline-block; width: 30px; height: 16px; flex: 0 0 30px; padding: 2px; border: 1px solid var(--cs-border-strong); border-radius: 999px; transition: background .15s, border-color .15s; }
      .cs-switchThumb { display: block; width: 10px; height: 10px; border-radius: 50%; background: var(--cs-muted); transition: transform .15s, background .15s; }
      .cs-switch--on { color: var(--cs-text); }
      .cs-switch--on .cs-switchTrack { border-color: var(--cs-text); background: var(--cs-text); }
      .cs-switch--on .cs-switchThumb { background: var(--cs-on-brand); transform: translateX(14px); }
      .cs-switch:disabled { cursor: default; opacity: .5; }

      .cs-kpiRow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; margin: 0 0 28px; border-top: 1px solid var(--cs-border-strong); border-bottom: 1px solid var(--cs-border); }
      .cs-kpi { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 14px 18px 15px 0; border: 0; border-right: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
      .cs-kpi:last-child { border-right: 0; }
      .cs-kpi:hover { background: var(--cs-surface); }
      .cs-kpiTop { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--cs-muted); font-size: 12px; }
      .cs-kpiValue { font-size: 34px; font-weight: 330; letter-spacing: -.045em; line-height: 1.05; }
      .cs-kpiCaption { color: var(--cs-muted); font-size: 11px; line-height: 1.4; }
      .cs-boardSection { margin-top: 2px; }
      .cs-board { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; align-items: start; margin-top: 14px; }
      .cs-boardCol { min-width: 0; min-height: 190px; padding: 0 0 10px; border-top: 2px solid var(--cs-tone, var(--cs-border-strong)); }
      .cs-boardCol--idea { --cs-tone: var(--cs-idle); }
      .cs-boardCol--needs_changes { --cs-tone: var(--cs-error); }
      .cs-boardCol--in_review { --cs-tone: var(--cs-warn); }
      .cs-boardCol--approved { --cs-tone: var(--cs-success); }
      .cs-boardCol--exported { --cs-tone: var(--cs-blue); }
      .cs-boardColHead { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0; padding: 11px 2px 12px; color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
      .cs-boardColLabel { display: inline-flex; align-items: center; gap: 7px; }
      .cs-boardColLabel::before { display: block; width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); content: ""; }
      .cs-boardColCount { color: var(--cs-muted); font-size: 11px; font-weight: 400; }
      .cs-boardCards { display: flex; flex-direction: column; gap: 7px; }
      .cs-boardCard { display: flex; flex-direction: column; gap: 7px; width: 100%; min-width: 0; padding: 11px 11px 10px; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 75%, transparent); color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; transition: border-color .15s, background .15s; }
      .cs-boardCard:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); }
      .cs-boardCard:focus-visible { outline: 2px solid var(--cs-text); outline-offset: 2px; }
      .cs-boardCardChannels { display: flex; flex-wrap: wrap; gap: 5px; }
      .cs-boardCardChannels .cs-chip { max-width: 100%; font-size: 10.5px; }
      .cs-boardCardTitle { display: -webkit-box; overflow: hidden; font-size: 13px; font-weight: 500; line-height: 1.45; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
      .cs-boardCardFoot { display: flex; align-items: center; gap: 7px; min-width: 0; color: var(--cs-muted); font-size: 10.5px; }
      .cs-boardCardStat { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
      .cs-boardScore { padding: 1px 5px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-muted); font-size: 10px; line-height: 1.35; }
      .cs-boardArrow { margin-left: auto; display: inline-flex; opacity: .55; }
      .cs-boardEmpty { display: block; padding: 10px 2px; color: var(--cs-border-strong); font-size: 13px; }

      .cs-overviewFooter { display: grid; grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr); gap: 30px; margin-top: 32px; }
      .cs-overviewBlock { min-width: 0; }
      .cs-exportRow { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--cs-border); }
      .cs-exportRowMain { display: flex; flex: 1; flex-direction: column; gap: 4px; min-width: 0; padding: 0; border: 0; background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
      .cs-exportRowMain:hover .cs-exportRowTitle { text-decoration: underline; text-underline-offset: 3px; }
      .cs-exportRowTitle { overflow: hidden; font-size: 13px; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
      .cs-exportRowMeta { overflow: hidden; color: var(--cs-muted); font-size: 11.5px; text-overflow: ellipsis; white-space: nowrap; }
      .cs-overviewActivityList { display: flex; flex-direction: column; }
      .cs-overviewActivity { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; padding: 11px 0; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; font-size: 12px; }
      .cs-overviewActivity--link { cursor: pointer; }
      .cs-overviewActivity--link:hover .cs-overviewActivityText { text-decoration: underline; text-underline-offset: 3px; }
      .cs-overviewActivityIcon { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: 0 0 22px; border: 1px solid var(--cs-border); color: var(--cs-muted); }
      .cs-overviewActivityText { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-overviewActivityTime { flex: 0 0 auto; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }

      .cs-contentControls { display: flex; align-items: center; gap: 10px; margin-left: auto; }
      .cs-channelFilter { width: 126px; min-height: 34px; padding-top: 6px; padding-bottom: 6px; font-size: 12px; }
      .cs-filterBar--pills { margin-top: -10px; justify-content: flex-start; }

      /* Asset library + channel attachment tray + publish package */
      .cs-assetToolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 14px; margin: 4px 0 18px; }
      .cs-assetCount { margin-left: auto; color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
      .cs-assetGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
      .cs-assetCard { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 55%, transparent); }
      .cs-assetStage { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; aspect-ratio: 16 / 10; overflow: hidden; background: var(--cs-ink); }
      .cs-assetKind { position: absolute; top: 9px; left: 9px; z-index: 2; display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px; border: 1px solid var(--cs-ink-border); background: color-mix(in srgb, var(--cs-ink) 90%, transparent); color: var(--cs-ink-bone); font-size: 10.5px; }
      .cs-assetImage { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cs-assetVideo { width: 100%; height: 100%; object-fit: contain; display: block; background: var(--cs-ink); }
      .cs-assetAudioWrap { display: flex; flex-direction: column; align-items: center; gap: 14px; width: 72%; }
      .cs-assetAudioMark { display: inline-flex; color: var(--cs-ink-muted); }
      .cs-assetAudio { width: 100%; height: 36px; color-scheme: dark; }
      .cs-asset3d { display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--cs-ink-muted); font-size: 12px; }
      .cs-assetBody { display: flex; flex: 1; flex-direction: column; gap: 8px; padding: 13px 14px 14px; }
      .cs-assetBody .cs-assetMeta { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0; overflow: hidden; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
      .cs-assetPrompt { display: -webkit-box; overflow: hidden; color: var(--cs-text); font-size: 13px; font-weight: 500; line-height: 1.5; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-assetUsage { display: flex; flex-wrap: wrap; gap: 5px; min-height: 24px; align-items: center; }
      .cs-assetUse { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 3px 7px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 10.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
      .cs-assetUse:hover { border-color: var(--cs-border-strong); }
      .cs-assetUseDot { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
      .cs-assetUnused { color: var(--cs-muted); font-size: 11px; }
      .cs-assetActions { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 3px; }
      .cs-generatorList { display: flex; flex-direction: column; }
      .cs-generatorOption { display: flex; align-items: center; gap: 12px; width: 100%; padding: 13px 2px; border: 0; border-bottom: 1px solid var(--cs-border); background: transparent; color: var(--cs-text); text-align: left; font-family: inherit; cursor: pointer; }
      .cs-generatorOption:last-child { border-bottom: 0; }
      .cs-generatorOption:hover { background: var(--cs-brand-soft); }
      .cs-generatorIcon { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; flex: 0 0 34px; border: 1px solid var(--cs-border); color: var(--cs-text); }
      .cs-generatorBody { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
      .cs-generatorTitle { font-size: 13px; font-weight: 500; }
      .cs-generatorName { overflow: hidden; color: var(--cs-muted); font-size: 11.5px; text-overflow: ellipsis; white-space: nowrap; }
      .cs-generatorState { flex: 0 0 auto; color: var(--cs-muted); font-size: 11px; }
      .cs-formNote { padding: 8px 10px; border-left: 2px solid var(--cs-warn); background: color-mix(in srgb, var(--cs-warn) 8%, transparent); color: var(--cs-warn); font-size: 12px; line-height: 1.5; }

      .cs-channelAssets { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-channelAssetsHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .cs-channelAssetsTitle { display: inline-flex; align-items: center; gap: 7px; color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
      .cs-attachmentCount { display: inline-flex; justify-content: center; min-width: 18px; padding: 1px 6px; border-radius: 999px; background: var(--cs-surface2); color: var(--cs-muted); font-size: 10.5px; font-weight: 400; }
      .cs-attachmentGrid { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
      .cs-attachment { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 8px; border: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 64%, transparent); }
      .cs-attachmentThumb { display: flex; align-items: center; justify-content: center; width: 42px; height: 42px; flex: 0 0 42px; overflow: hidden; border: 1px solid var(--cs-border); background: var(--cs-surface2); color: var(--cs-muted); }
      .cs-attachmentThumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cs-attachmentBody { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
      .cs-attachmentName { overflow: hidden; color: var(--cs-text); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
      .cs-attachmentMeta { color: var(--cs-muted); font-size: 10.5px; }
      .cs-attachmentRemove { width: 27px; height: 27px; flex: 0 0 27px; border-color: transparent; color: var(--cs-muted); }
      .cs-attachmentRemove:hover { border-color: var(--cs-border); color: var(--cs-text); }
      .cs-attachmentEmpty { display: flex; align-items: center; gap: 8px; width: 100%; margin-top: 9px; padding: 9px 10px; border: 1px dashed var(--cs-border); background: transparent; color: var(--cs-muted); font-family: inherit; font-size: 12px; text-align: left; cursor: pointer; }
      .cs-attachmentEmpty:hover { border-color: var(--cs-border-strong); color: var(--cs-text); }
      .cs-publishZip { width: 100%; justify-content: center; margin-top: 12px; }
      .cs-publishGroup { border-bottom: 1px solid var(--cs-border); }
      .cs-publishGroup .cs-publishFile { border-bottom: 0; }
      .cs-shell a.cs-publishMediaFile { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; margin: -3px 0 0 20px; padding: 2px 0 9px; color: var(--cs-muted); font-size: 11px; text-decoration: none; }
      .cs-shell a.cs-publishMediaFile:hover { color: var(--cs-text); text-decoration: underline; text-underline-offset: 2px; }
      .cs-publishMediaFile > span:first-child { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
      .cs-publishMediaBytes { flex: 0 0 auto; font-size: 10.5px; }

      .cs-pickerTools { margin-bottom: 10px; }
      .cs-pickerGrid { display: flex; flex-direction: column; max-height: 52vh; overflow: auto; }
      .cs-pickerItem { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-bottom: 1px solid var(--cs-border); }
      .cs-pickerItem:last-child { border-bottom: 0; }
      .cs-pickerPreview { display: flex; align-items: center; justify-content: center; width: 64px; height: 48px; flex: 0 0 64px; overflow: hidden; border: 1px solid var(--cs-border); background: var(--cs-ink); color: var(--cs-ink-muted); }
      .cs-pickerPreview img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cs-pickerInfo { flex: 1; min-width: 0; }
      .cs-pickerPrompt { overflow: hidden; color: var(--cs-text); font-size: 12.5px; text-overflow: ellipsis; white-space: nowrap; }
      .cs-pickerMeta { margin-top: 3px; color: var(--cs-muted); font-size: 11px; }
      .cs-flowScope { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }

      /* v0.2 \u2014 context-first CRUD and real A/B Skill evaluation */
      .cs-roleTitle { min-width: 0; }
      .cs-roleBrief { margin-top: 3px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
      .cs-channelHeadActions { display: flex; align-items: center; gap: 8px; }
      .cs-channelHeadActions .cs-iconButton, .cs-channelActions .cs-iconButton { width: 28px; height: 28px; border-radius: 8px; }
      .cs-channelActions { display: flex; align-items: center; flex: 0 0 auto; gap: 4px; }
      .cs-channelTop--compact { flex-wrap: nowrap; }
      .cs-channelTop--compact .cs-channelFormat { flex: 1; min-width: 0; margin-left: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-channelContext { margin: 11px 0 0; color: var(--cs-text); font-size: 12px; line-height: 1.65; white-space: pre-line; }
      .cs-channelFoot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; color: var(--cs-muted); font-size: 11px; }
      .cs-compareGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
      .cs-compareCard { min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface2); }
      .cs-compareHead { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--cs-border); }
      .cs-compareLabel { font-size: 12px; font-weight: 650; }
      .cs-compareMeta { margin-left: auto; color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
      .cs-compareOutput { max-height: 330px; min-height: 120px; overflow: auto; padding: 12px; color: var(--cs-text); font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
      .cs-compareFoot { display: flex; align-items: center; gap: 5px; padding: 8px 12px; border-top: 1px solid var(--cs-border); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; }
      .cs-compareControls { display: flex; align-items: center; gap: 10px; margin-top: 4px; }
      .cs-compareCriteria { flex: 1; min-width: 0; }
      .cs-compareHint { margin-top: 6px; color: var(--cs-warn); font-size: 11.5px; line-height: 1.5; }
      .cs-judgePanel { margin-top: 14px; padding: 14px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); }
      .cs-judgeHead { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .cs-judgeTitle { font-size: 12px; font-weight: 680; }
      .cs-judgeScore { color: var(--cs-text); font-size: 12px; font-variant-numeric: tabular-nums; }
      .cs-judgeSummary { margin: 10px 0 0; font-size: 12.5px; line-height: 1.65; }
      .cs-judgeReasons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 10px; }
      .cs-judgeReasons ul { margin: 5px 0 0; padding-left: 17px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
      .cs-modalSummaryMeta { white-space: pre-line; }

      /* v0.3 \u2014 brief \u2192 confirm \u2192 execution, Agent-authored Skill */
      .cs-inlineNotice { display: flex; align-items: center; gap: 10px; margin: 12px 0; padding: 10px 12px; border: 1px solid var(--cs-border); border-left: 2px solid var(--cs-muted); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 64%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
      .cs-inlineNotice > span { flex: 1; min-width: 0; }
      .cs-inlineNotice--warn { border-left-color: var(--cs-warn); color: var(--cs-warn); }
      .cs-inlineNotice--info { border-left-color: var(--cs-blue); }
      .cs-confirmText { color: var(--cs-ink-bone); font-size: 13px; line-height: 1.7; }
      .cs-skillSummary { margin-top: 5px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.55; }
      .cs-skillContentHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
      .cs-skillReadonly { min-height: 360px; max-height: 480px; overflow: auto; margin: 8px 0 0; padding: 18px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.8; white-space: pre-wrap; word-break: break-word; }
      .cs-skillFolder { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 10px; align-items: stretch; margin-top: 8px; }
      .cs-skillTree { min-height: 360px; padding: 8px 6px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); font-size: 12px; }
      .cs-skillRoot { display: flex; align-items: center; gap: 6px; padding: 5px 5px 10px; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); font-size: 12px; font-weight: 500; }
      .cs-skillRootName { min-width: 0; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .cs-skillRootCount { margin-left: auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 400; white-space: nowrap; }
      .cs-skillGroup { margin-top: 9px; }
      .cs-skillGroupName { display: flex; align-items: center; gap: 5px; padding: 3px 6px; color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; }
      .cs-skillFileButton { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 28px; padding: 4px 6px 4px 16px; border: 0; border-left: 2px solid transparent; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; text-align: left; overflow-wrap: anywhere; }
      .cs-skillFileButton:hover { background: var(--cs-surface2); color: var(--cs-text); }
      .cs-skillFileButton--active { border-left-color: var(--cs-ink); background: var(--cs-surface2); color: var(--cs-text); font-weight: 500; }
      .cs-skillFilePane { min-width: 0; }
      .cs-skillFilePath { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 7px; min-height: 36px; padding: 8px 12px; border: 1px solid var(--cs-border); border-bottom: 0; background: var(--cs-surface2); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.4; overflow-wrap: anywhere; }
      .cs-skillFilePath > span:not(.cs-skillFileKind) { flex: 1; min-width: 0; }
      .cs-skillFileKind { flex-basis: 100%; margin-left: 20px; color: var(--cs-muted); font-size: 10.5px; white-space: nowrap; }
      .cs-skillFolder .cs-skillReadonly { min-height: 324px; max-height: 444px; margin: 0; border-top: 0; }

      .cs-composer { margin-top: 24px; padding: 20px 20px 14px; border: 1px solid var(--cs-text); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 72%, transparent); }
      .cs-composer:focus-within { border-color: var(--cs-ink); }
      .cs-composerInput { display: block; width: 100%; min-height: 132px; padding: 0; border: 0; outline: none; background: transparent; color: var(--cs-text); font-size: 16px; line-height: 1.75; resize: vertical; }
      .cs-composerInput::placeholder { color: var(--cs-muted); opacity: .85; }
      .cs-composerInput:focus-visible { outline: none; }
      .cs-composerBar { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
      .cs-composerControls { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; min-width: 0; flex: 1; }
      .cs-composerField { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .cs-composerLabel { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
      .cs-composerSelect { min-height: 32px; max-width: 190px; padding: 4px 26px 4px 8px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 12.5px; }
      .cs-composerSend { min-height: 38px; white-space: nowrap; }
      .cs-channelDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
      .cs-roleHint { display: flex; align-items: center; gap: 10px; margin-top: 12px; padding: 0 2px; }
      .cs-roleHintMain { flex: 1; min-width: 0; }
      .cs-roleHintName { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
      .cs-roleHintDesc { margin-top: 2px; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; text-overflow: ellipsis; white-space: nowrap; }
      .cs-roleHintSkills { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px 10px; max-width: 55%; }
      .cs-composerNote { display: flex; flex-wrap: wrap; gap: 6px 24px; margin-top: 10px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-composerNote strong { color: var(--cs-text); font-weight: 500; }

      .cs-waitingStrip { display: flex; align-items: center; gap: 11px; margin: 18px 0 0; padding: 12px 14px; border: 1px solid var(--cs-border); border-left: 2px solid var(--cs-ink); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 64%, transparent); }
      .cs-waitingIcon { display: inline-flex; color: var(--cs-muted); }
      .cs-waitingText { flex: 1; min-width: 0; }
      .cs-waitingTitle { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
      .cs-waitingSub { margin-top: 2px; overflow: hidden; color: var(--cs-muted); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }

      .cs-briefArea { margin-top: 2px; }
      .cs-briefTabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
      .cs-briefTab { padding: 5px 10px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; }
      .cs-briefTab--active { border-color: var(--cs-ink); background: var(--cs-ink); color: var(--cs-ink-bone); }
      .cs-briefReview { margin: 12px 0 22px; padding: 24px 26px; border: 1px solid var(--cs-ink); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 82%, transparent); }
      .cs-briefTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 18px; }
      .cs-briefIntro { min-width: 0; }
      .cs-briefTitle { margin-top: 6px; font-size: 26px; font-weight: 420; line-height: 1.2; letter-spacing: -.025em; }
      .cs-briefSub { max-width: 640px; margin-top: 8px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }
      .cs-briefWho { display: flex; align-items: center; gap: 9px; flex: 0 0 auto; max-width: 280px; }
      .cs-briefRoleName { color: var(--cs-text); font-size: 12.5px; font-weight: 500; }
      .cs-briefChannels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 3px; }
      .cs-briefReview .cs-field { margin-top: 12px; }
      .cs-briefTitleInput { font-size: 15px; font-weight: 500; }
      .cs-briefEditor { min-height: 380px; resize: vertical; font-size: 13.5px; line-height: 1.75; }
      .cs-briefIdea { margin-top: 12px; color: var(--cs-muted); font-size: 12px; }
      .cs-briefIdea summary { width: fit-content; cursor: pointer; }
      .cs-briefIdea p { max-width: 900px; margin: 8px 0 0; color: var(--cs-text); font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; }
      .cs-briefFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
      .cs-briefHint { flex: 1; min-width: 220px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-briefActions { display: flex; flex-wrap: wrap; gap: 8px; }

      .cs-recent { margin-top: 30px; }
      .cs-sectionMeta { color: var(--cs-muted); font-size: 12px; }
      .cs-sessionList { display: flex; flex-direction: column; margin-top: 8px; border-top: 1px solid var(--cs-text); }
      .cs-sessionRow { display: flex; align-items: center; gap: 12px; padding: 14px 2px; border-bottom: 1px solid var(--cs-border); }
      .cs-sessionMain { flex: 1; min-width: 0; }
      .cs-sessionTitleRow { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .cs-sessionTitle { color: var(--cs-text); font-size: 13.5px; font-weight: 500; line-height: 1.45; }
      .cs-sessionMeta { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 4px; color: var(--cs-muted); font-size: 12px; }
      .cs-sessionActions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; flex: 0 0 auto; max-width: 360px; }

      @media (max-width: 1120px) {
        .cs-board { grid-template-columns: repeat(5, minmax(210px, 1fr)); overflow-x: auto; padding-bottom: 6px; }
        .cs-assetGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-skillLayout { grid-template-columns: 230px minmax(0, 1fr); gap: 20px; }
        .cs-channelGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 860px) {
        .cs-kpiRow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .cs-kpi:nth-child(2) { border-right: 0; }
        .cs-kpi:nth-child(n+3) { border-top: 1px solid var(--cs-border); }
        .cs-overviewFooter { grid-template-columns: minmax(0, 1fr); gap: 24px; }
        .cs-assetGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-contentControls { width: 100%; margin-left: 0; }
        .cs-channelFilter { flex: 1; }
        .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
        .cs-compareControls { align-items: stretch; flex-direction: column; }
        .cs-roleGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
        .cs-skillList { max-height: 320px; overflow-y: auto; }
        .cs-skillFolder { grid-template-columns: minmax(0, 1fr); }
        .cs-skillTree { min-height: 0; }
        .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
        .cs-channelGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-briefTop { flex-direction: column; }
        .cs-briefWho { max-width: none; }
        .cs-sessionRow { align-items: flex-start; flex-direction: column; }
        .cs-sessionActions { justify-content: flex-start; max-width: none; }
      }
      @media (max-width: 620px) {
        .cs-composerBar { align-items: stretch; flex-direction: column; }
        .cs-briefReview { padding: 18px 16px; }
        .cs-skillFileKind { display: none; }
        .cs-skillContentHead { align-items: flex-start; flex-direction: column; }
        .cs-briefFoot { align-items: stretch; flex-direction: column; }
        .cs-briefActions .cs-btn { flex: 1 1 auto; }
        .cs-modal { width: 100%; }
        .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
        .cs-compareControls { align-items: stretch; flex-direction: column; }
      }

      /* v0.4 \u2014 quiet UI. Copy is kept only where it carries state, action or content. */
      .cs-topbar { justify-content: flex-end; }
      .cs-topMeta { min-height: 34px; }
      .cs-navBadge { gap: 0; font-variant-numeric: tabular-nums; }

      .cs-viewHead { align-items: center; margin-bottom: 24px; }
      .cs-roleCard { padding: 18px 0 20px; }
      .cs-roleHead { gap: 12px; align-items: center; }
      .cs-roleTitle { flex: 1; }
      .cs-roleBrief { margin-top: 4px; color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-iconBtn.cs-roleEdit { width: 32px; height: 32px; margin-left: auto; border: 1px solid var(--cs-border); border-radius: 50%; color: var(--cs-text); }
      .cs-iconBtn.cs-roleEdit:hover { border-color: var(--cs-text); background: var(--cs-surface); }

      .cs-composer { margin-top: 20px; }
      .cs-composerIcon { display: inline-flex; align-items: center; flex: 0 0 auto; color: var(--cs-muted); }
      .cs-composerInput { min-height: 120px; }
      .cs-composerBar { padding-top: 12px; }

      .cs-briefTop { margin-bottom: 10px; }
      .cs-briefWho { flex: 0 1 auto; flex-wrap: wrap; max-width: none; gap: 8px; }
      .cs-briefChannels { margin-top: 0; }
      .cs-briefEditor { min-height: 320px; }
      .cs-briefFoot { justify-content: flex-end; }
      .cs-recent { margin-top: 28px; }

      .cs-skillItem { align-items: center; }
      .cs-skillSummary { display: -webkit-box; max-width: 68ch; margin-top: 7px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-editorMeta { gap: 10px; margin-top: 12px; }
      .cs-skillContentHead { margin-top: 24px; }
      .cs-skillContentHead .cs-sectionLabel { padding-bottom: 9px; font-size: 16px; }
      .cs-skillTree { min-height: 0; }
      .cs-skillFolder .cs-skillReadonly { min-height: 360px; }

      .cs-engineRow { display: flex; align-items: center; gap: 14px; padding: 17px 0; border-top: 1px solid var(--cs-text); border-bottom: 1px solid var(--cs-border); }
      .cs-engineRowText { flex: 1; min-width: 0; }
      .cs-engineRow .cs-sectionLabel { padding-bottom: 0; border-bottom: 0; font-size: 16px; line-height: 1.3; }
      .cs-engineRow .cs-engineMeta { margin-top: 4px; font-size: 12px; }
      .cs-engineRow > .cs-btn { flex: 0 0 auto; }
      .cs-capSection { margin-top: 28px; }
      .cs-channelCard { padding-bottom: 20px; }
      .cs-channelContext { display: -webkit-box; margin-top: 10px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-height: 1.65; }

      @media (max-width: 860px) {
        .cs-viewHead { align-items: flex-start; }
        .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
      }
      @media (max-width: 620px) {
        .cs-briefWho { align-items: flex-start; }
        .cs-engineRow { align-items: flex-start; }
        .cs-skillContentHead { align-items: flex-start; }
      }

      /* v0.5 \u2014 attachments, upload and creation lifecycle. */
      .cs-fileInput { display: none; }
      .cs-composerTop { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .cs-quietBtn { padding: 3px 5px; border: 0; border-radius: 2px; background: transparent; color: var(--cs-muted); font-size: 12px; cursor: pointer; }
      .cs-quietBtn:hover:not(:disabled) { color: var(--cs-text); text-decoration: underline; }
      .cs-quietBtn:disabled { opacity: .4; cursor: not-allowed; }
      .cs-composerAttachments { display: flex; flex-direction: column; gap: 8px; margin: 12px 0 2px; }
      .cs-attachmentList { display: flex; flex-wrap: wrap; gap: 8px; }
      .cs-attachmentChip { display: inline-flex; align-items: center; gap: 8px; max-width: min(100%, 340px); padding: 7px 7px 7px 10px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); }
      .cs-attachmentIcon { display: inline-flex; flex: 0 0 auto; color: var(--cs-muted); }
      .cs-attachmentText { display: flex; flex-direction: column; min-width: 0; line-height: 1.35; }
      .cs-attachmentName { overflow: hidden; color: var(--cs-text); font-size: 12.5px; font-weight: 520; text-overflow: ellipsis; white-space: nowrap; }
      .cs-attachmentMeta { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
      .cs-attachmentRemove { display: inline-grid; place-items: center; width: 22px; height: 22px; flex: 0 0 22px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--cs-muted); cursor: pointer; }
      .cs-attachmentRemove:hover:not(:disabled) { background: var(--cs-surface2); color: var(--cs-text); }
      .cs-attachmentRemove:disabled { opacity: .4; cursor: not-allowed; }
      .cs-attachmentUploading { display: inline-flex; align-items: center; gap: 8px; color: var(--cs-muted); font-size: 12px; }
      .cs-attachBtn { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 4px 9px; border: 1px dashed var(--cs-border-strong); border-radius: 2px; background: transparent; color: var(--cs-text); font-size: 12.5px; cursor: pointer; }
      .cs-attachBtn:hover:not(:disabled) { border-style: solid; background: var(--cs-surface2); }
      .cs-attachBtn:disabled { opacity: .4; cursor: not-allowed; }
      .cs-composerActions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; flex: 0 0 auto; }
      .cs-draftSave { min-height: 38px; white-space: nowrap; }
      .cs-uploadError { padding: 8px 10px; border: 1px solid color-mix(in srgb, var(--cs-error) 38%, var(--cs-border)); border-radius: 2px; color: var(--cs-error); font-size: 12px; line-height: 1.55; }
      .cs-briefFiles { display: flex; flex-wrap: wrap; gap: 7px; margin: 10px 0 2px; }
      .cs-briefFile { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 9px; border: 1px solid var(--cs-border); border-radius: 2px; color: var(--cs-text); font-size: 12px; overflow-wrap: anywhere; }
      .cs-recordHead { align-items: center; flex-wrap: wrap; }
      .cs-recordFilters { display: inline-flex; align-items: center; gap: 2px; }
      .cs-recordFilter { display: inline-flex; align-items: center; gap: 5px; padding: 5px 8px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--cs-muted); font-size: 12px; cursor: pointer; }
      .cs-recordFilter:hover { color: var(--cs-text); }
      .cs-recordFilter--active { border-bottom-color: var(--cs-text); color: var(--cs-text); }
      .cs-recordCount { color: inherit; font-size: 11px; font-variant-numeric: tabular-nums; opacity: .72; }
      .cs-recordEmpty { padding: 16px 2px; border-bottom: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
      .cs-sessionActions { align-items: center; max-width: 480px; }
      .cs-iconBtn.cs-sessionIconBtn { width: 28px; height: 28px; flex: 0 0 28px; border-radius: 50%; color: var(--cs-text); }
      .cs-iconBtn.cs-sessionIconBtn:hover:not(:disabled) { border-color: var(--cs-text); background: var(--cs-surface); }
      .cs-iconBtn.cs-sessionIconBtn:disabled { opacity: .35; cursor: not-allowed; }
      .cs-sessionAttachmentCount { display: inline-flex; align-items: center; gap: 3px; color: var(--cs-muted); }

      .cs-skillPicker { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; max-height: 310px; overflow-y: auto; padding: 2px; }
      .cs-skillPick { display: flex; align-items: flex-start; gap: 9px; padding: 10px 11px; border: 1px solid var(--cs-border); border-radius: 2px; background: transparent; color: var(--cs-text); cursor: pointer; transition: border-color .15s, background .15s; }
      .cs-skillPick:hover { border-color: var(--cs-border-strong); }
      .cs-skillPick--active { border-color: var(--cs-ink-bone); background: rgba(233, 235, 223, .04); box-shadow: inset 0 -2px 0 var(--cs-ink-bone); }
      .cs-skillPick input { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--cs-text); }
      .cs-skillPickBody { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
      .cs-skillPickHead { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
      .cs-skillPickName { color: var(--cs-text); font-size: 13px; font-weight: 600; line-height: 1.4; }
      .cs-skillPickVersion { color: var(--cs-muted); font-size: 11px; white-space: nowrap; }
      .cs-skillPickDraft { color: var(--cs-warn); font-size: 11px; white-space: nowrap; }
      .cs-skillPickDesc { display: -webkit-box; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.55; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-skillPickMeta { color: var(--cs-muted); font-size: 11px; line-height: 1.4; opacity: .8; }

      .cs-uploadHint { margin: 0; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }
      .cs-uploadChoices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .cs-uploadChoice { display: flex; align-items: center; gap: 12px; padding: 15px 14px; border: 1px dashed var(--cs-border-strong); border-radius: 2px; background: transparent; color: var(--cs-text); text-align: left; cursor: pointer; transition: border-color .15s, background .15s; }
      .cs-uploadChoice:hover:not(:disabled) { border-style: solid; border-color: var(--cs-text); background: rgba(233, 235, 223, .05); }
      .cs-uploadChoice:disabled { opacity: .45; cursor: not-allowed; }
      .cs-uploadChoiceIcon { display: inline-grid; place-items: center; width: 36px; height: 36px; flex: 0 0 36px; border: 1px solid var(--cs-border); border-radius: 50%; }
      .cs-uploadChoiceText { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .cs-uploadChoiceTitle { font-size: 13px; font-weight: 560; line-height: 1.35; }
      .cs-uploadChoiceMeta { color: var(--cs-muted); font-size: 11px; line-height: 1.35; }

      @media (max-width: 860px) {
        .cs-skillPicker { grid-template-columns: minmax(0, 1fr); max-height: 300px; }
      }
      @media (max-width: 620px) {
        .cs-composerActions { width: 100%; }
        .cs-draftSave { flex: 0 0 auto; }
        .cs-composerActions .cs-composerSend { flex: 1 1 auto; justify-content: center; }
        .cs-recordHead { align-items: flex-start; flex-direction: column; }
        .cs-uploadChoices { grid-template-columns: minmax(0, 1fr); }
        .cs-skillPicker { max-height: 42vh; }
      }

      /* ============================================================
         v0.6 \u2014 warm paper & moss ink
         One intentional layer for type, rhythm, surfaces and controls.
         ============================================================ */
      .cs-shell .cs-surface { min-width: 0; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell {
        font-family: var(--cs-font-ui);
        background-color: var(--cs-bg);
        background-image:
          radial-gradient(920px 540px at 86% -12%, rgba(255, 253, 245, .92), transparent 62%),
          radial-gradient(760px 540px at -8% 108%, rgba(197, 208, 189, .28), transparent 64%),
          linear-gradient(rgba(27, 31, 26, .028) 1px, transparent 1px),
          linear-gradient(90deg, rgba(27, 31, 26, .028) 1px, transparent 1px);
        background-size: auto, auto, 80px 80px, 80px 80px;
        font-size: 14px;
        line-height: 1.55;
        text-rendering: optimizeLegibility;
      }
      .cs-shell .cs-sidebar {
        flex: 0 0 220px;
        width: 220px;
        padding: 24px 16px 18px;
        border-right: 1px solid rgba(0, 0, 0, .22);
        background: linear-gradient(180deg, #1f251f 0%, #191e19 100%);
        color: var(--cs-ink-bone);
      }
      .cs-shell .cs-brand { gap: 11px; padding: 0 4px; }
      .cs-shell .cs-brandMark { width: 34px; height: 34px; flex-basis: 34px; background: var(--cs-ink-bone); color: var(--cs-ink); box-shadow: 0 2px 12px rgba(0, 0, 0, .16); }
      .cs-shell .cs-brandTitle { color: var(--cs-ink-bone); font-family: var(--cs-font-display); font-size: 17px; font-weight: 400; letter-spacing: .045em; }
      .cs-shell .cs-brand:hover .cs-brandTitle { color: var(--cs-ink-bone); }
      .cs-shell .cs-nav { gap: 3px; margin-top: 32px; }
      .cs-shell .cs-navItem { gap: 11px; min-height: 42px; padding: 10px 12px; border: 1px solid transparent; border-radius: 10px; color: var(--cs-ink-muted); font-size: 13px; font-weight: 450; transition: background .16s, color .16s, border-color .16s; }
      .cs-shell .cs-navItem:hover { background: rgba(236, 236, 226, .055); color: var(--cs-ink-bone); }
      .cs-shell .cs-navItem--active, .cs-shell .cs-navItem--active:hover { border-color: rgba(236, 236, 226, .1); background: rgba(236, 236, 226, .105); color: var(--cs-ink-bone); font-weight: 600; }
      .cs-shell .cs-navIcon { display: inline-flex; align-items: center; justify-content: center; opacity: .9; }
      .cs-shell .cs-navItem--active .cs-navIcon { color: #d9e5d6; }
      .cs-shell .cs-navBadge { display: inline-grid; place-items: center; min-width: 20px; height: 20px; margin-left: auto; padding: 0 6px; border: 1px solid rgba(236, 236, 226, .14); border-radius: 999px; background: rgba(236, 236, 226, .1); color: var(--cs-ink-bone); font-size: 10.5px; font-weight: 550; font-variant-numeric: tabular-nums; }

      .cs-shell .cs-topbar { min-height: 46px; padding: 14px 40px 0; }
      .cs-shell .cs-refreshBtn { width: 34px; height: 34px; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 52%, transparent); color: var(--cs-muted); }
      .cs-shell .cs-refreshBtn:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); color: var(--cs-text); }
      .cs-shell .cs-scroll { padding: 2px 40px 72px; scrollbar-color: color-mix(in srgb, var(--cs-text) 22%, transparent) transparent; }
      .cs-shell .cs-page { max-width: 1180px; padding-bottom: 24px; }
      .cs-shell .cs-page.cs-createPage { max-width: 1180px; }
      .cs-shell .cs-page.cs-configPage { max-width: 1040px; }

      .cs-shell .cs-viewHead { align-items: flex-end; gap: 24px; margin-bottom: 28px; }
      .cs-shell .cs-viewTitleBlock { display: flex; flex-direction: column; min-width: 0; }
      .cs-shell .cs-viewTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: clamp(30px, 3vw, 38px); font-weight: 400; line-height: 1.1; letter-spacing: -.012em; }
      .cs-shell .cs-viewSub { max-width: 60ch; margin-top: 9px; color: var(--cs-muted); font-size: 13px; line-height: 1.65; letter-spacing: .006em; }
      .cs-shell .cs-headActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

      .cs-shell .cs-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; padding: 0 16px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13px; font-weight: 550; line-height: 1.2; letter-spacing: .005em; box-shadow: none; text-decoration: none; white-space: nowrap; transition: background .16s ease, border-color .16s ease, color .16s ease, transform .16s ease, box-shadow .16s ease, opacity .16s ease; }
      .cs-shell .cs-btn:hover:not(:disabled) { border-color: var(--cs-border-strong); background: color-mix(in srgb, var(--cs-surface) 80%, #ffffff); transform: translateY(-1px); }
      .cs-shell .cs-btn:active:not(:disabled) { transform: translateY(0); }
      .cs-shell .cs-btn--primary { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); box-shadow: 0 8px 20px -12px color-mix(in srgb, var(--cs-brand) 74%, transparent); }
      .cs-shell .cs-btn--primary:hover:not(:disabled) { border-color: #1d3829; background: #1d3829; color: var(--cs-on-brand); box-shadow: 0 10px 24px -14px color-mix(in srgb, var(--cs-brand) 82%, transparent); }
      .cs-shell .cs-btn--sm { min-height: 34px; padding: 0 12px; border-radius: 9px; font-size: 12.5px; }
      .cs-shell .cs-btn--iconOnly { width: 40px; padding: 0; }
      .cs-shell .cs-btn--subtle { border-color: transparent; background: transparent; color: var(--cs-muted); }
      .cs-shell .cs-btn--subtle:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-brand) 7%, transparent); color: var(--cs-text); }
      .cs-shell .cs-btn--danger { border-color: color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); background: transparent; color: var(--cs-error); }
      .cs-shell .cs-btn--danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-error) 55%, var(--cs-border)); background: color-mix(in srgb, var(--cs-error) 7%, var(--cs-surface)); color: var(--cs-error); }
      .cs-shell .cs-btn:disabled { opacity: .45; box-shadow: none; cursor: not-allowed; transform: none; }
      .cs-shell .cs-btn .cs-spinner { border-color: color-mix(in srgb, currentColor 28%, transparent); border-top-color: currentColor; }
      .cs-shell .cs-iconBtn, .cs-shell .cs-iconButton { display: inline-grid; place-items: center; width: 36px; height: 36px; min-height: 0; padding: 0; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); transition: background .16s, border-color .16s, color .16s; }
      .cs-shell .cs-iconBtn:hover, .cs-shell .cs-iconButton:hover { border-color: color-mix(in srgb, var(--cs-brand) 16%, transparent); background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-channelHeadActions .cs-iconButton, .cs-shell .cs-channelActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
      .cs-shell .cs-channelActions .cs-iconButton[aria-label^="\u5220\u9664"]:hover { border-color: color-mix(in srgb, var(--cs-error) 18%, transparent); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); }
      .cs-shell .cs-iconBtn:disabled, .cs-shell .cs-iconButton:disabled { opacity: .32; cursor: not-allowed; }

      .cs-shell .cs-input, .cs-shell .cs-textarea, .cs-shell .cs-select { border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 78%, var(--cs-bg)); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13.5px; line-height: 1.65; transition: border-color .16s, box-shadow .16s, background .16s; }
      .cs-shell .cs-input { width: 100%; height: 42px; padding: 9px 12px; }
      .cs-shell .cs-textarea { width: 100%; min-height: 100px; padding: 11px 12px; resize: vertical; }
      .cs-shell .cs-select { width: 100%; height: 42px; padding: 8px 12px; }
      .cs-shell .cs-input:hover, .cs-shell .cs-textarea:hover, .cs-shell .cs-select:hover { border-color: var(--cs-border-strong); }
      .cs-shell .cs-input:focus, .cs-shell .cs-textarea:focus, .cs-shell .cs-select:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
      .cs-shell .cs-input::placeholder, .cs-shell .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
      .cs-shell .cs-field { gap: 7px; }
      .cs-shell .cs-fieldLabel { color: var(--cs-muted); font-size: 12px; font-weight: 600; letter-spacing: .012em; }
      .cs-shell .cs-fieldHint { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }

      .cs-shell .cs-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 1px solid transparent; border-radius: 999px; background: color-mix(in srgb, var(--cs-idle) 11%, transparent); color: var(--cs-muted); font-size: 11.5px; font-weight: 600; line-height: 1.35; letter-spacing: .004em; white-space: nowrap; }
      .cs-shell .cs-badge::before { width: 5px; height: 5px; flex: 0 0 5px; border-radius: 50%; background: currentColor; content: ""; opacity: .85; }
      .cs-shell .cs-badge--neutral { background: color-mix(in srgb, var(--cs-idle) 11%, transparent); color: var(--cs-muted); }
      .cs-shell .cs-badge--brand { background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-badge--info { background: color-mix(in srgb, var(--cs-blue) 13%, transparent); color: var(--cs-blue); }
      .cs-shell .cs-badge--success { background: color-mix(in srgb, var(--cs-success) 11%, transparent); color: var(--cs-success); }
      .cs-shell .cs-badge--warning { background: color-mix(in srgb, var(--cs-warn) 12%, transparent); color: var(--cs-warn); }
      .cs-shell .cs-badge--danger { background: color-mix(in srgb, var(--cs-error) 11%, transparent); color: var(--cs-error); }
      .cs-shell .cs-chip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 4px 10px; border: 1px solid color-mix(in srgb, var(--cs-border) 88%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 36%, transparent); color: var(--cs-text); font-size: 11.5px; line-height: 1.35; white-space: nowrap; }
      .cs-shell .cs-chip--sm { padding: 3px 8px; font-size: 11px; }
      .cs-shell .cs-chipIcon { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }

      .cs-shell .cs-createModes { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 18px; padding: 4px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 44%, transparent); }
      .cs-shell .cs-createMode { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 16px; border: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12.5px; font-weight: 550; }
      .cs-shell .cs-createMode:hover { color: var(--cs-text); }
      .cs-shell .cs-createMode--active, .cs-shell .cs-createMode--active:hover { background: var(--cs-surface); color: var(--cs-text); box-shadow: 0 1px 2px rgba(23, 30, 24, .08), inset 0 0 0 1px color-mix(in srgb, var(--cs-border) 86%, transparent); }
      .cs-shell .cs-createModeCount { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10.5px; font-weight: 650; font-variant-numeric: tabular-nums; }

      .cs-shell .cs-composer { position: relative; margin-top: 0; padding: 20px 24px 20px; border: 1px solid color-mix(in srgb, var(--cs-border) 92%, var(--cs-text) 8%); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .18s, box-shadow .18s; }
      .cs-shell .cs-composer:focus-within { border-color: color-mix(in srgb, var(--cs-brand) 40%, var(--cs-border)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--cs-brand) 6%, transparent), var(--cs-shadow-soft); }
      .cs-shell .cs-composerTop { align-items: center; gap: 8px; margin-bottom: 8px; }
      .cs-shell .cs-quietBtn { min-height: 28px; padding: 0 9px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-quietBtn:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 54%, transparent); color: var(--cs-text); text-decoration: none; }
      .cs-shell .cs-composerInput { display: block; width: 100%; min-height: 104px; padding: 2px 0 6px; border: 0; border-radius: 0; background: transparent; color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 16.5px; line-height: 1.75; letter-spacing: .002em; resize: vertical; outline: none; box-shadow: none; }
      .cs-shell .cs-composerInput::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
      .cs-shell .cs-composerInput:focus, .cs-shell .cs-composerInput:focus-visible { border: 0; background: transparent; outline: none; box-shadow: none; }
      .cs-shell .cs-composerAttachments { gap: 8px; margin: 6px 0 2px; }
      .cs-shell .cs-attachmentChip { gap: 8px; max-width: min(100%, 320px); padding: 6px 6px 6px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-bg) 42%, var(--cs-surface)); }
      .cs-shell .cs-attachmentIcon { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--cs-surface); color: var(--cs-muted); }
      .cs-shell .cs-attachmentName { font-size: 12.5px; font-weight: 550; }
      .cs-shell .cs-attachmentMeta { color: var(--cs-muted); font-size: 10.5px; }
      .cs-shell .cs-attachmentRemove { width: 24px; height: 24px; border-radius: 7px; }
      .cs-shell .cs-attachmentRemove:hover:not(:disabled) { background: var(--cs-surface2); color: var(--cs-text); }
      .cs-shell .cs-uploadError { padding: 9px 12px; border: 1px solid color-mix(in srgb, var(--cs-error) 30%, var(--cs-border)); border-radius: 10px; background: color-mix(in srgb, var(--cs-error) 6%, var(--cs-surface)); color: var(--cs-error); font-size: 12px; line-height: 1.55; }
      .cs-shell .cs-composerBar { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 14px 20px; margin-top: 12px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-composerControls { display: flex; align-items: flex-end; flex-wrap: wrap; flex: 1 1 520px; min-width: 0; gap: 10px 18px; }
      .cs-shell .cs-composerField { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; }
      .cs-shell .cs-composerLabel { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 11px; font-weight: 600; line-height: 1.2; letter-spacing: .045em; text-transform: uppercase; white-space: nowrap; }
      .cs-shell .cs-composerSelect { width: auto; height: 36px; min-height: 36px; min-width: 174px; max-width: 240px; padding: 0 30px 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background-color: var(--cs-surface); color: var(--cs-text); font-size: 13px; font-weight: 500; box-shadow: none; }
      .cs-shell .cs-composerSelect:hover { border-color: var(--cs-border-strong); }
      .cs-shell .cs-composerSelect:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
      .cs-shell .cs-channelDot { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); opacity: .95; }
      .cs-shell .cs-multiSelect { position: relative; display: inline-flex; min-width: 0; }
      .cs-shell .cs-multiSelectButton { display: inline-flex; align-items: center; justify-content: space-between; gap: 10px; height: 36px; min-width: 174px; max-width: 240px; padding: 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); color: var(--cs-text); font-family: inherit; font-size: 13px; font-weight: 500; line-height: 1; text-align: left; cursor: pointer; }
      .cs-shell .cs-multiSelectButton:hover { border-color: var(--cs-border-strong); }
      .cs-shell .cs-multiSelectButton:focus-visible { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
      .cs-shell .cs-multiSelectButton:disabled { opacity: .55; cursor: default; }
      .cs-shell .cs-multiSelectValue { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-multiSelectArrow { display: inline-flex; flex: 0 0 auto; color: var(--cs-muted); }
      .cs-shell .cs-multiSelectMenu { position: absolute; left: 0; bottom: calc(100% + 6px); z-index: 40; display: flex; flex-direction: column; gap: 1px; min-width: 100%; max-width: 280px; padding: 5px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-multiSelectOption { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 10px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 13px; line-height: 1.3; text-align: left; white-space: nowrap; cursor: pointer; }
      .cs-shell .cs-multiSelectOption:hover, .cs-shell .cs-multiSelectOption:focus-visible { background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); outline: none; }
      .cs-shell .cs-multiSelectCheck { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 16px; width: 16px; height: 16px; border: 1px solid var(--cs-border-strong); border-radius: 5px; color: var(--cs-on-brand); background: transparent; }
      .cs-shell .cs-multiSelectOption--active .cs-multiSelectCheck { border-color: var(--cs-brand); background: var(--cs-brand); }
      .cs-shell .cs-multiSelectLabel { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
      /* Main Bot model slot in the composer \u2014 quiet trigger + anchored drill menu (DSH-native pattern). */
      .cs-shell .cs-modelPicker { position: relative; display: inline-flex; min-width: 0; max-width: min(320px, calc(100vw - 48px)); }
      .cs-shell .cs-modelTrigger { display: inline-flex; align-items: center; gap: 5px; height: 36px; min-width: 0; max-width: 100%; padding: 0 8px; border: 0; border-radius: 10px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 13px; font-weight: 400; line-height: 1; cursor: pointer; }
      .cs-shell .cs-modelTrigger:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
      .cs-shell .cs-modelTrigger:focus-visible { box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
      .cs-shell .cs-modelTrigger:disabled { opacity: .55; cursor: default; }
      .cs-shell .cs-modelTriggerIcon, .cs-shell .cs-modelChevron, .cs-shell .cs-modelChevronRight { display: inline-flex; align-items: center; flex: 0 0 auto; color: var(--cs-muted); }
      .cs-shell .cs-modelTriggerName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-modelTriggerEffort { flex-shrink: 1000; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--cs-muted); }
      .cs-shell .cs-modelChevron { transition: transform .12s ease; }
      .cs-shell .cs-modelChevron--open { transform: rotate(180deg); }
      .cs-shell .cs-modelMenu { position: absolute; right: 0; bottom: calc(100% + 8px); z-index: 45; display: flex; flex-direction: column; gap: 1px; width: min(320px, calc(100vw - 48px)); max-height: min(420px, calc(100vh - 132px)); overflow-y: auto; padding: 5px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-modelMenuHead { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; margin-bottom: 2px; padding: 4px 4px 6px; border-bottom: 1px solid var(--cs-border); }
      .cs-shell .cs-modelMenuBack { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: 0 0 28px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); cursor: pointer; }
      .cs-shell .cs-modelMenuBack:hover, .cs-shell .cs-modelMenuBack:focus-visible { background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); color: var(--cs-text); outline: none; }
      .cs-shell .cs-modelMenuTitle { color: var(--cs-text); font-size: 12px; font-weight: 600; }
      .cs-shell .cs-modelMenuRow, .cs-shell .cs-modelOption { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 9px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 13px; font-weight: 400; line-height: 1.3; text-align: left; cursor: pointer; }
      .cs-shell .cs-modelMenuRow:hover:not(:disabled), .cs-shell .cs-modelMenuRow:focus-visible, .cs-shell .cs-modelOption:hover:not(:disabled), .cs-shell .cs-modelOption:focus-visible { background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); outline: none; }
      .cs-shell .cs-modelMenuRow:disabled, .cs-shell .cs-modelOption:disabled { opacity: .55; cursor: default; }
      .cs-shell .cs-modelMenuLabel { flex: 0 0 auto; color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-modelMenuValue { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
      .cs-shell .cs-modelGroup { display: flex; flex-direction: column; gap: 1px; }
      .cs-shell .cs-modelGroup + .cs-modelGroup { margin-top: 3px; padding-top: 3px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-modelGroupLabel { padding: 6px 9px 3px; color: var(--cs-muted); font-size: 11px; font-weight: 600; letter-spacing: .04em; }
      .cs-shell .cs-modelOptionCheck { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 16px; width: 16px; height: 16px; color: var(--cs-brand); }
      .cs-shell .cs-modelOptionName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-modelMenuHint { display: flex; align-items: center; gap: 6px; padding: 8px 9px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-shell .cs-modelMenuError { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; padding: 7px 8px; border-radius: 8px; background: color-mix(in srgb, var(--cs-warn) 8%, var(--cs-surface)); color: var(--cs-warn); font-size: 11.5px; line-height: 1.5; }
      .cs-shell .cs-attachBtn { display: inline-flex; align-items: center; justify-content: center; align-self: flex-end; gap: 6px; height: 36px; min-height: 36px; padding: 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background: transparent; color: var(--cs-text); font-size: 12.5px; font-weight: 500; white-space: nowrap; }
      .cs-shell .cs-attachBtn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); color: var(--cs-brand); }
      .cs-shell .cs-attachBtn:disabled { opacity: .42; cursor: not-allowed; }
      .cs-shell .cs-attachBtn.cs-iconAction { width: 36px; padding: 0; }
      .cs-shell .cs-composerActions { display: flex; align-items: center; justify-content: flex-end; flex: 0 0 auto; flex-wrap: wrap; gap: 6px; }
      .cs-shell .cs-draftSave { min-height: 40px; border-color: transparent; background: transparent; color: var(--cs-muted); box-shadow: none; font-weight: 500; }
      .cs-shell .cs-draftSave:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 58%, transparent); color: var(--cs-text); }
      .cs-shell .cs-composerSend { min-height: 40px; padding: 0 18px; font-size: 13px; font-weight: 600; }
      .cs-shell .cs-inlineNotice { display: flex; align-items: center; gap: 10px; margin: 14px 0; padding: 10px 14px; border: 1px solid var(--cs-border); border-left: 3px solid var(--cs-muted); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 70%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
      .cs-shell .cs-inlineNotice--warn { border-color: color-mix(in srgb, var(--cs-warn) 22%, var(--cs-border)); border-left-color: var(--cs-warn); background: color-mix(in srgb, var(--cs-warn) 5%, var(--cs-surface)); color: var(--cs-warn); }
      .cs-shell .cs-waitingStrip { display: flex; align-items: center; gap: 11px; margin: 0 0 16px; padding: 12px 14px; border: 1px solid var(--cs-border); border-left: 3px solid var(--cs-brand); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 72%, var(--cs-bg)); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-waitingIcon { display: inline-grid; place-items: center; width: 30px; height: 30px; flex: 0 0 30px; border-radius: 9px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-waitingTitle { color: var(--cs-text); font-size: 12.5px; font-weight: 550; }

      .cs-shell .cs-briefArea { margin-top: 0; }
      .cs-shell .cs-briefTabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
      .cs-shell .cs-briefTab { padding: 6px 13px; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-briefTab:hover { border-color: var(--cs-border-strong); color: var(--cs-text); }
      .cs-shell .cs-briefTab--active, .cs-shell .cs-briefTab--active:hover { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); }
      .cs-shell .cs-briefReview { margin: 0 0 26px; padding: 24px 28px 20px; border: 1px solid color-mix(in srgb, var(--cs-brand) 24%, var(--cs-border)); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-briefTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; margin-bottom: 12px; }
      .cs-shell .cs-briefWho { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: 0 1 auto; max-width: none; }
      .cs-shell .cs-briefRoleName { color: var(--cs-text); font-size: 12.5px; font-weight: 600; }
      .cs-shell .cs-briefChannels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 0; }
      .cs-shell .cs-briefReview .cs-field { gap: 0; margin: 0; }
      .cs-shell .cs-briefTitleInput { width: 100%; height: auto; margin-bottom: 14px; padding: 4px 2px 12px; border: 0; border-bottom: 1px solid var(--cs-border); border-radius: 0; background: transparent; color: var(--cs-text); font-family: var(--cs-font-display); font-size: clamp(24px, 2.4vw, 30px); font-weight: 400; line-height: 1.3; letter-spacing: -.015em; box-shadow: none; }
      .cs-shell .cs-briefTitleInput:hover { border-bottom-color: var(--cs-border-strong); background: transparent; }
      .cs-shell .cs-briefTitleInput:focus { border-bottom-color: var(--cs-brand); background: transparent; box-shadow: 0 0 0 0 transparent; outline: none; }
      .cs-shell .cs-briefEditor { min-height: 320px; padding: 16px 18px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 24%, var(--cs-surface)); color: var(--cs-text); font-family: var(--cs-font-ui); font-size: 13.5px; line-height: 1.85; box-shadow: inset 0 1px 2px rgba(23, 30, 24, .025); resize: vertical; }
      .cs-shell .cs-briefEditor:focus { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
      .cs-shell .cs-briefIdea { margin-top: 14px; color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-briefIdea summary { width: fit-content; padding: 2px 0; font-weight: 500; cursor: pointer; }
      .cs-shell .cs-briefIdea p { max-width: 78ch; margin-top: 9px; padding: 10px 13px; border-left: 2px solid var(--cs-border); border-radius: 0 9px 9px 0; background: color-mix(in srgb, var(--cs-bg) 34%, var(--cs-surface)); color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-wrap; }
      .cs-shell .cs-briefFiles { display: flex; flex-wrap: wrap; gap: 7px; margin: 12px 0 0; }
      .cs-shell .cs-briefFile { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 5px 10px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 36%, transparent); color: var(--cs-text); font-size: 11.5px; line-height: 1.4; overflow-wrap: anywhere; }
      .cs-shell .cs-briefFoot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 16px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-briefHint { flex: 1; min-width: 220px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
      .cs-shell .cs-briefActions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

      .cs-shell .cs-recent { margin-top: 36px; }
      .cs-shell .cs-sectionHead.cs-recordHead { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 16px; margin-bottom: 12px; }
      .cs-shell .cs-sectionTitle { font-family: var(--cs-font-display); color: var(--cs-text); font-size: 22px; font-weight: 400; line-height: 1.3; letter-spacing: -.012em; }
      .cs-shell .cs-recordFilters { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border: 1px solid var(--cs-border); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 44%, transparent); }
      .cs-shell .cs-recordFilter { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border: 0; border-bottom: 0; border-radius: 999px; background: transparent; color: var(--cs-muted); font-size: 12px; font-weight: 500; line-height: 1.35; }
      .cs-shell .cs-recordFilter:hover { background: color-mix(in srgb, var(--cs-surface) 55%, transparent); color: var(--cs-text); }
      .cs-shell .cs-recordFilter--active, .cs-shell .cs-recordFilter--active:hover { border-bottom: 0; background: var(--cs-surface); color: var(--cs-text); font-weight: 600; box-shadow: 0 1px 2px rgba(23, 30, 24, .08), inset 0 0 0 1px color-mix(in srgb, var(--cs-border) 72%, transparent); }
      .cs-shell .cs-recordCount { color: inherit; font-size: 10.5px; font-variant-numeric: tabular-nums; opacity: .62; }
      .cs-shell .cs-recordFilter--active .cs-recordCount { color: var(--cs-brand); opacity: 1; font-weight: 650; }
      .cs-shell .cs-sessionList { display: flex; flex-direction: column; margin-top: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-sessionRow { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-bottom: 1px solid var(--cs-border); transition: background .16s; }
      .cs-shell .cs-sessionRow:last-child { border-bottom: 0; }
      .cs-shell .cs-sessionRow:hover { background: color-mix(in srgb, var(--cs-bg) 30%, var(--cs-surface)); }
      .cs-shell .cs-sessionTitle { color: var(--cs-text); font-size: 14px; font-weight: 560; line-height: 1.45; letter-spacing: -.002em; }
      .cs-shell .cs-sessionMeta { display: flex; flex-wrap: wrap; gap: 4px 8px; margin-top: 5px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; }
      .cs-shell .cs-sessionMeta > span + span::before { margin-right: 8px; color: color-mix(in srgb, var(--cs-muted) 52%, transparent); content: "\xB7"; }
      .cs-shell .cs-sessionActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; flex: 0 0 auto; gap: 4px; max-width: 480px; }
      .cs-shell .cs-sessionActions .cs-btn--sm { min-height: 32px; padding: 0 11px; border-radius: 8px; font-size: 12px; }
      .cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger) { border-color: transparent; background: transparent; color: var(--cs-muted); }
      .cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger):hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
      .cs-shell .cs-iconButton.cs-sessionIconBtn { width: 30px; height: 30px; flex: 0 0 30px; border: 1px solid transparent; border-radius: 8px; color: var(--cs-muted); }
      .cs-shell .cs-iconButton.cs-sessionIconBtn:hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
      .cs-shell .cs-iconButton.cs-sessionIconBtn:disabled { opacity: .32; }
      .cs-shell .cs-recordEmpty { margin-top: 0; padding: 22px 16px; border: 1px dashed var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 40%, transparent); color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; text-align: center; }

      /* Bot cards */
      .cs-shell .cs-page.cs-rolesPage, .cs-shell .cs-page.cs-platformsPage { max-width: 1120px; }
      .cs-shell .cs-roleGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .cs-shell .cs-roleCard { display: flex; flex-direction: column; min-width: 0; padding: 20px 22px; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .16s, box-shadow .16s, transform .16s; }
      .cs-shell .cs-roleCard:hover { border-color: var(--cs-border-strong); box-shadow: 0 2px 3px rgba(23, 30, 24, .04), 0 22px 42px -30px rgba(23, 30, 24, .34); transform: translateY(-1px); }
      .cs-shell .cs-roleHead { align-items: center; gap: 13px; }
      .cs-shell .cs-roleTitle { flex: 1; min-width: 0; }
      .cs-shell .cs-avatar--role, .cs-shell .cs-avatar--big { width: 42px; height: 42px; flex-basis: 42px; border: 1px solid transparent; border-radius: 50%; background: var(--cs-ink); color: var(--cs-ink-bone); font-size: 16px; font-weight: 500; box-shadow: inset 0 -2px 0 var(--cs-tone, var(--cs-ink-border)); }
      .cs-shell .cs-roleName { padding-top: 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; }
      .cs-shell .cs-roleBrief { display: -webkit-box; margin-top: 6px; overflow: hidden; color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; white-space: normal; text-overflow: clip; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
      .cs-shell .cs-roleEdit { flex: 0 0 auto; margin-top: -2px; }

      /* Skill list + read-only detail */
      .cs-shell .cs-skillLayout { display: grid; grid-template-columns: 256px minmax(0, 1fr); gap: 18px; align-items: start; }
      .cs-shell .cs-skillList { display: flex; flex-direction: column; gap: 4px; padding: 8px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-skillItem { align-items: center; gap: 11px; padding: 9px 10px; border: 1px solid transparent; border-radius: 11px; background: transparent; }
      .cs-shell .cs-skillItem:hover { background: color-mix(in srgb, var(--cs-bg) 46%, var(--cs-surface)); }
      .cs-shell .cs-skillItem--active, .cs-shell .cs-skillItem--active:hover { padding-left: 10px; border-color: color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); box-shadow: none; }
      .cs-shell .cs-skillIcon { display: inline-grid; place-items: center; width: 32px; height: 32px; flex: 0 0 32px; border: 1px solid var(--cs-border); border-radius: 9px; background: color-mix(in srgb, var(--cs-bg) 34%, var(--cs-surface)); color: var(--cs-muted); }
      .cs-shell .cs-skillItem--active .cs-skillIcon { border-color: var(--cs-brand); background: var(--cs-brand); color: var(--cs-on-brand); }
      .cs-shell .cs-skillName { font-size: 13.5px; font-weight: 550; line-height: 1.4; }
      .cs-shell .cs-skillInfo { min-width: 0; flex: 1; }
      .cs-shell .cs-skillDirty { display: inline-block; width: 6px; height: 6px; margin-left: 7px; border-radius: 50%; background: var(--cs-warn); vertical-align: 1px; }
      .cs-shell .cs-skillLayout > .cs-card { min-width: 0; padding: 26px 28px 28px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-editorHeader { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px 20px; flex-wrap: wrap; }
      .cs-shell .cs-editorTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 30px; font-weight: 400; line-height: 1.2; letter-spacing: -.015em; }
      .cs-shell .cs-skillSummary { max-width: 66ch; margin-top: 7px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
      .cs-shell .cs-editorMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
      .cs-shell .cs-editorActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 7px; max-width: 390px; }
      .cs-shell .cs-editorActions .cs-btn--sm { min-height: 34px; padding: 0 12px; }
      .cs-shell .cs-editorActions .cs-iconButton { flex: 0 0 auto; }
      .cs-shell .cs-skillContentHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-skillContentHead .cs-sectionLabel { padding-bottom: 0; border-bottom: 0; color: var(--cs-muted); font-size: 12.5px; font-weight: 600; letter-spacing: .035em; }
      .cs-shell .cs-skillFolder { display: grid; grid-template-columns: 218px minmax(0, 1fr); gap: 12px; align-items: stretch; margin-top: 10px; }
      .cs-shell .cs-skillTree { min-height: 0; padding: 10px 8px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 30%, var(--cs-surface)); font-size: 12px; }
      .cs-shell .cs-skillRoot { gap: 6px; padding: 6px 7px 10px; border-bottom: 1px solid var(--cs-border); color: var(--cs-text); font-size: 12px; font-weight: 600; }
      .cs-shell .cs-skillRootName { font-size: 11.5px; }
      .cs-shell .cs-skillRootCount { margin-left: auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 400; white-space: nowrap; }
      .cs-shell .cs-skillGroup { margin-top: 10px; }
      .cs-shell .cs-skillGroupName { display: flex; align-items: center; gap: 5px; padding: 4px 7px; color: var(--cs-muted); font-size: 11px; }
      .cs-shell .cs-skillFileButton { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 30px; padding: 5px 8px 5px 12px; border: 0; border-left: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 11.5px; line-height: 1.45; text-align: left; overflow-wrap: anywhere; }
      .cs-shell .cs-skillFileButton:hover { background: var(--cs-surface); color: var(--cs-text); }
      .cs-shell .cs-skillFileButton--active, .cs-shell .cs-skillFileButton--active:hover { border-left: 0; border-radius: 8px; background: color-mix(in srgb, var(--cs-brand) 9%, var(--cs-surface)); color: var(--cs-brand); font-weight: 550; box-shadow: inset 2px 0 0 var(--cs-brand); }
      .cs-shell .cs-skillFilePane { min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 25%, var(--cs-surface)); }
      .cs-shell .cs-skillFilePath { display: flex; align-items: center; gap: 6px; min-height: 38px; padding: 8px 13px; overflow-x: auto; border-bottom: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 38%, var(--cs-bg)); color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.5; white-space: nowrap; }
      .cs-shell .cs-skillFolder .cs-skillReadonly { min-height: 380px; max-height: 460px; margin: 0; padding: 16px 18px; overflow: auto; border: 0; border-radius: 0; background: transparent; color: #2c332c; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12px; line-height: 1.8; white-space: pre-wrap; word-break: break-word; }

      /* Platform cards */
      .cs-shell .cs-channelGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 0; }
      .cs-shell .cs-channelCard { display: flex; flex-direction: column; min-width: 0; min-height: 164px; padding: 20px 22px 22px; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); transition: border-color .16s, box-shadow .16s; }
      .cs-shell .cs-channelCard:hover { border-color: var(--cs-border-strong); box-shadow: 0 2px 3px rgba(23, 30, 24, .04), 0 22px 42px -30px rgba(23, 30, 24, .34); }
      .cs-shell .cs-channelTop { display: flex; align-items: center; flex-wrap: nowrap; gap: 9px; }
      .cs-shell .cs-channelTop--compact { flex-wrap: nowrap; }
      .cs-shell .cs-channelRuleDot { width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
      .cs-shell .cs-channelName { margin: 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; white-space: nowrap; }
      .cs-shell .cs-channelFormat { flex: 1; min-width: 0; margin-left: 3px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.4; letter-spacing: .01em; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-channelActions { display: flex; align-items: center; flex: 0 0 auto; gap: 2px; margin-left: 4px; }
      .cs-shell .cs-channelActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
      .cs-shell .cs-channelContext { display: block; margin: 14px 0 0; overflow: visible; color: var(--cs-text); font-size: 12.5px; line-height: 1.75; white-space: pre-line; -webkit-line-clamp: unset; }

      /* Config: one considered settings card instead of an empty rule */
      .cs-shell .cs-configSection { display: block; min-width: 0; }
      .cs-shell .cs-engineRow { display: flex; align-items: center; gap: 16px; max-width: 720px; padding: 22px 24px; border: 1px solid var(--cs-border); border-radius: 16px; background: var(--cs-surface); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-engineMark { display: inline-grid; place-items: center; width: 46px; height: 46px; flex: 0 0 46px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, var(--cs-border)); border-radius: 12px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-engineRowText { flex: 1; min-width: 0; }
      .cs-shell .cs-engineRow .cs-sectionLabel { padding: 0; border: 0; color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .04em; }
      .cs-shell .cs-engineRow .cs-engineMeta { margin-top: 5px; color: var(--cs-text); font-size: 16px; font-weight: 550; line-height: 1.45; overflow-wrap: anywhere; }
      .cs-shell .cs-engineHint { max-width: 52ch; margin-top: 7px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }
      .cs-shell .cs-engineRow > .cs-btn { flex: 0 0 auto; }

      /* Empty states */
      .cs-shell .cs-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 46px 24px; border: 1px dashed var(--cs-border-strong); border-radius: 14px; background: color-mix(in srgb, var(--cs-surface) 45%, transparent); text-align: center; }
      .cs-shell .cs-emptyIcon { display: inline-grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); color: var(--cs-brand); }
      .cs-shell .cs-emptyTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 21px; font-weight: 400; letter-spacing: -.01em; }
      .cs-shell .cs-emptyText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.65; }

      /* Modals: paper sheets, light fields, a stable footer */
      .cs-shell .cs-modalBackdrop { background: rgba(19, 24, 19, .46); backdrop-filter: blur(6px); }
      .cs-shell .cs-modal {
        --cs-bg: #edece4;
        --cs-overlay: #faf9f4;
        --cs-surface: #faf9f4;
        --cs-surface2: #e7e6dc;
        --cs-text: #1e221d;
        --cs-muted: #6b6e63;
        --cs-border: rgba(27, 31, 26, .13);
        --cs-border-strong: rgba(27, 31, 26, .28);
        --cs-brand: #294a39;
        --cs-on-brand: #f7f6ef;
        --cs-brand-soft: color-mix(in srgb, #294a39 9%, transparent);
        --cs-brand-soft-strong: color-mix(in srgb, #294a39 16%, transparent);
        --cs-success: #2f6048;
        --cs-warn: #8b5a22;
        --cs-error: #a44635;
        --cs-idle: #7e8075;
        --cs-ink: #1e221d;
        --cs-ink-bone: #1e221d;
        --cs-ink-border: rgba(27, 31, 26, .14);
        --cs-ink-muted: #6b6e63;
        --cs-ink-surface: #faf9f4;
        color-scheme: light;
        display: flex;
        flex-direction: column;
        width: min(560px, 100%);
        max-height: min(86vh, 880px);
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--cs-border-strong) 72%, transparent);
        border-radius: 16px;
        background: var(--cs-surface);
        color: var(--cs-text);
        box-shadow: var(--cs-shadow);
      }
      .cs-shell .cs-modal--wide { width: min(840px, 100%); }
      .cs-shell .cs-modalHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 24px 26px 0; }
      .cs-shell .cs-modalTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 26px; font-weight: 400; line-height: 1.25; letter-spacing: -.015em; }
      .cs-shell .cs-modalSubtitle { margin-top: 6px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; }
      .cs-shell .cs-modalClose { display: inline-grid; place-items: center; width: 34px; height: 34px; flex: 0 0 34px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--cs-muted); }
      .cs-shell .cs-modalClose:hover { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-bg) 58%, transparent); color: var(--cs-text); }
      .cs-shell .cs-modalForm { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
      .cs-shell .cs-modalBody { display: flex; flex: 1 1 auto; flex-direction: column; gap: 16px; min-height: 0; padding: 20px 26px 8px; overflow-y: auto; }
      .cs-shell .cs-modalFoot { display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 8px; padding: 16px 26px 20px; border-top: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface) 82%, var(--cs-bg)); }
      .cs-shell .cs-confirmText { color: var(--cs-text); font-size: 13px; line-height: 1.75; }
      .cs-shell .cs-modal .cs-spinner { border-color: color-mix(in srgb, var(--cs-muted) 24%, transparent); border-top-color: var(--cs-brand); }
      .cs-shell .cs-modal .cs-fieldLabel { color: var(--cs-muted); }
      .cs-shell .cs-modal .cs-input, .cs-shell .cs-modal .cs-textarea, .cs-shell .cs-modal .cs-select { border-color: var(--cs-border); background: color-mix(in srgb, var(--cs-bg) 38%, var(--cs-surface)); color: var(--cs-text); }
      .cs-shell .cs-modal .cs-input::placeholder, .cs-shell .cs-modal .cs-textarea::placeholder { color: color-mix(in srgb, var(--cs-muted) 72%, transparent); }
      .cs-shell .cs-modal .cs-input:focus, .cs-shell .cs-modal .cs-textarea:focus, .cs-shell .cs-modal .cs-select:focus { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); background: var(--cs-surface); box-shadow: 0 0 0 3px var(--cs-brand-soft); }
      .cs-shell .cs-modalText { color: var(--cs-muted); font-size: 12.5px; line-height: 1.75; }
      .cs-shell .cs-formGrid { gap: 12px; }
      .cs-shell .cs-choice { display: flex; align-items: flex-start; gap: 9px; padding: 11px 12px; border: 1px solid var(--cs-border); border-radius: 11px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); cursor: pointer; transition: border-color .16s, background .16s, box-shadow .16s; }
      .cs-shell .cs-choice:hover { border-color: var(--cs-border-strong); }
      .cs-shell .cs-choice--active, .cs-shell .cs-choice--active:hover { border-color: color-mix(in srgb, var(--cs-brand) 45%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 6%, var(--cs-surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-brand) 18%, transparent); }
      .cs-shell .cs-choice input { margin-top: 3px; accent-color: var(--cs-brand); }
      .cs-shell .cs-choiceLabel { font-size: 12.5px; font-weight: 600; }
      .cs-shell .cs-choiceDesc { margin-top: 3px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }

      /* Skill picker and upload choices inside modals */
      .cs-shell .cs-skillPicker { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; max-height: none; overflow: visible; padding: 4px; }
      .cs-shell .cs-skillPick { display: flex; align-items: flex-start; gap: 10px; padding: 12px 13px; border: 1px solid var(--cs-border); border-radius: 11px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); color: var(--cs-text); cursor: pointer; transition: border-color .16s, background .16s, box-shadow .16s; }
      .cs-shell .cs-skillPick:hover { border-color: var(--cs-border-strong); background: var(--cs-surface); }
      .cs-shell .cs-skillPick--active { border-color: color-mix(in srgb, var(--cs-brand) 45%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-brand) 18%, transparent); }
      .cs-shell .cs-skillPick input { flex: 0 0 auto; margin: 3px 0 0; accent-color: var(--cs-brand); }
      .cs-shell .cs-skillPickName { color: var(--cs-text); font-size: 13px; font-weight: 600; }
      .cs-shell .cs-skillPickVersion, .cs-shell .cs-skillPickMeta { color: var(--cs-muted); }
      .cs-shell .cs-skillPickDesc { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-shell .cs-uploadHint { color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
      .cs-shell .cs-uploadChoices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .cs-shell .cs-uploadChoice { display: flex; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 28%, var(--cs-surface)); color: var(--cs-text); text-align: left; cursor: pointer; transition: border-color .16s, background .16s; }
      .cs-shell .cs-uploadChoice:hover:not(:disabled) { border-style: solid; border-color: color-mix(in srgb, var(--cs-brand) 32%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
      .cs-shell .cs-uploadChoice:disabled { opacity: .42; cursor: not-allowed; }
      .cs-shell .cs-uploadChoiceIcon { display: inline-grid; place-items: center; width: 38px; height: 38px; flex: 0 0 38px; border: 1px solid var(--cs-border); border-radius: 11px; background: var(--cs-surface); color: var(--cs-brand); }
      .cs-shell .cs-uploadChoiceTitle { font-size: 13px; font-weight: 600; line-height: 1.4; }
      .cs-shell .cs-uploadChoiceMeta { color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }

      /* Compare + judge */
      .cs-shell .cs-compareGrid { gap: 12px; margin-top: 0; }
      .cs-shell .cs-compareCard { overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 32%, var(--cs-surface)); }
      .cs-shell .cs-compareHead { border-bottom-color: var(--cs-border); }
      .cs-shell .cs-compareLabel { font-size: 12px; font-weight: 600; }
      .cs-shell .cs-compareMeta { color: var(--cs-muted); }
      .cs-shell .cs-compareOutput { color: var(--cs-text); font-size: 12.5px; line-height: 1.75; }
      .cs-shell .cs-compareFoot { border-top-color: var(--cs-border); color: var(--cs-muted); }
      .cs-shell .cs-judgePanel { border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-bg) 25%, var(--cs-surface)); }
      .cs-shell .cs-judgeTitle { font-size: 12.5px; font-weight: 600; }
      .cs-shell .cs-judgeSummary { font-size: 12.5px; line-height: 1.75; }
      .cs-shell .cs-judgeReasons ul { color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }

      /* Toast and small utility polish */
      .cs-shell .cs-toast { border: 1px solid var(--cs-ink-border); border-radius: 12px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: var(--cs-shadow); font-size: 13px; }
      .cs-shell .cs-loadingTitle { color: var(--cs-text); font-size: 15px; font-weight: 550; }
      .cs-shell .cs-loadingText { color: var(--cs-muted); font-size: 12.5px; }

      /* v0.7 \u2014 reusable UI kit glue: semantic variants layered on the v0.6 primitives. */
      .cs-shell .cs-iconButton--danger:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-error) 22%, transparent); background: color-mix(in srgb, var(--cs-error) 8%, transparent); color: var(--cs-error); }
      .cs-shell .cs-attachmentRemove { border: 0; }
      .cs-shell .cs-quietBtn { font-weight: 500; letter-spacing: 0; }

      @media (max-width: 1120px) {
        .cs-shell .cs-skillLayout { grid-template-columns: 232px minmax(0, 1fr); gap: 16px; }
      }
      @media (max-width: 860px) {
        .cs-shell { flex-direction: column; height: auto; min-height: 100%; overflow: visible; }
        .cs-shell .cs-sidebar { flex: none; flex-direction: row; align-items: center; width: 100%; height: auto; padding: 11px 16px; gap: 10px; overflow-x: auto; border-right: 0; border-bottom: 1px solid rgba(236, 236, 226, .1); background: #1a1f1a; }
        .cs-shell .cs-brand { flex: 0 0 auto; padding: 0; }
        .cs-shell .cs-brandText { display: none; }
        .cs-shell .cs-nav { flex: 1 1 auto; flex-direction: row; min-width: 0; margin-top: 0; gap: 2px; overflow-x: auto; }
        .cs-shell .cs-navItem { flex: 0 0 auto; min-height: 36px; padding: 8px 10px; }
        .cs-shell .cs-navBadge { display: none; }
        .cs-shell .cs-main { height: auto; min-height: 0; }
        .cs-shell .cs-topbar { min-height: 40px; padding: 10px 17px 0; }
        .cs-shell .cs-scroll { overflow: visible; padding: 0 17px 44px; }
        .cs-shell .cs-viewHead { align-items: flex-start; flex-direction: column; gap: 14px; margin-bottom: 22px; }
        .cs-shell .cs-viewTitle { font-size: 32px; }
        .cs-shell .cs-roleGrid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
        .cs-shell .cs-channelGrid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
        .cs-shell .cs-skillLayout { grid-template-columns: minmax(0, 1fr); gap: 16px; }
        .cs-shell .cs-skillList { flex-direction: row; max-height: none; padding: 6px; overflow-x: auto; }
        .cs-shell .cs-skillItem { flex: 0 0 auto; max-width: 220px; }
        .cs-shell .cs-skillFolder { grid-template-columns: minmax(0, 1fr); }
        .cs-shell .cs-skillTree { min-height: 0; }
        .cs-shell .cs-skillFolder .cs-skillReadonly { min-height: 280px; max-height: 420px; }
        .cs-shell .cs-composer { padding: 18px 16px; }
        .cs-shell .cs-composerBar { align-items: stretch; gap: 14px; }
        .cs-shell .cs-composerControls { flex: 1 1 100%; gap: 10px 14px; }
        .cs-shell .cs-composerActions { justify-content: flex-end; width: 100%; }
        .cs-shell .cs-composerBar .cs-composerField { flex: 1 1 200px; }
        .cs-shell .cs-composerSelect { width: 100%; max-width: none; min-width: 0; }
        .cs-shell .cs-multiSelect { width: 100%; max-width: none; }
        .cs-shell .cs-multiSelectButton { width: 100%; max-width: none; }
        .cs-shell .cs-briefReview { padding: 20px 18px 18px; }
        .cs-shell .cs-briefFoot { align-items: stretch; flex-direction: column; }
        .cs-shell .cs-briefActions { width: 100%; }
        .cs-shell .cs-briefActions .cs-btn { flex: 1 1 auto; justify-content: center; }
        .cs-shell .cs-sessionRow { align-items: flex-start; flex-direction: column; }
        .cs-shell .cs-sessionActions { justify-content: flex-start; width: 100%; max-width: none; }
        .cs-shell .cs-modal--wide { width: 100%; }
        .cs-shell .cs-skillPicker { grid-template-columns: minmax(0, 1fr); }
        .cs-shell .cs-uploadChoices { grid-template-columns: minmax(0, 1fr); }
        .cs-shell .cs-formGrid { grid-template-columns: minmax(0, 1fr); }
        .cs-shell .cs-compareGrid, .cs-shell .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
      }
      @media (max-width: 620px) {
        .cs-shell .cs-composerActions { width: 100%; }
        .cs-shell .cs-draftSave { flex: 0 0 auto; }
        .cs-shell .cs-composerActions .cs-composerSend { flex: 1 1 auto; justify-content: center; }
        .cs-shell .cs-recordHead { align-items: flex-start; flex-direction: column; }
        .cs-shell .cs-briefReview { padding: 18px 15px; }
        .cs-shell .cs-modalBackdrop { padding: 12px; }
        .cs-shell .cs-modal { max-height: 92vh; border-radius: 14px; }
        .cs-shell .cs-modalHead { padding: 20px 18px 0; }
        .cs-shell .cs-modalBody { padding: 16px 18px 6px; }
        .cs-shell .cs-modalFoot { padding: 14px 18px 16px; }
        .cs-shell .cs-editorActions { justify-content: flex-start; max-width: none; }
        .cs-shell .cs-briefTab { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .cs-shell .cs-sessionMeta > span + span::before { display: none; }
        .cs-shell .cs-engineRow { align-items: flex-start; flex-wrap: wrap; padding: 18px; }
        .cs-shell .cs-engineRow > .cs-btn { flex: 1 1 100%; }
      }
      /* v0.9 \u2014 per-Bot model and reasoning summary */
      .cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

      /* v0.13 \u2014 conversation-first \u521B\u4F5C workspace: full-height stream, on-demand workbench, typed replies */
      .cs-shell.cs-shell--create .cs-scroll { display: flex; flex-direction: column; padding: 0; overflow: hidden; }
      .cs-shell .cs-page.cs-createPage { display: flex; flex: 1 1 auto; flex-direction: column; width: 100%; height: auto; max-width: none; min-height: 0; margin: 0; padding: 0; overflow: hidden; }
      .cs-shell .cs-createTop { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 12px 20px; padding: 16px 32px 10px; }
      .cs-shell .cs-createHeading { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
      .cs-shell .cs-createTitle { margin: 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 24px; font-weight: 400; line-height: 1.15; letter-spacing: -.01em; }
      .cs-shell .cs-createScope { color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .07em; white-space: nowrap; }
      .cs-shell .cs-conversationCurrentTitle { min-width: 0; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-createTopActions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 2px; }
      .cs-shell .cs-createTopActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
      .cs-shell .cs-topCount { display: inline-grid; place-items: center; min-width: 18px; height: 18px; margin-left: 6px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--cs-warn) 15%, transparent); color: var(--cs-warn); font-size: 10.5px; font-weight: 650; line-height: 1; font-variant-numeric: tabular-nums; }
      /* v0.14 \u2014 multiple main Bot conversations: switcher and lifecycle panel */
      .cs-shell .cs-conversationPanelHead { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; }
      .cs-shell .cs-conversationHint { margin: 12px 0 14px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.65; }
      .cs-shell .cs-conversationList { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
      .cs-shell .cs-conversationRow { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 4px; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 90%, transparent); }
      .cs-shell .cs-conversationRow--current { border-color: color-mix(in srgb, var(--cs-brand) 30%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 5%, var(--cs-surface)); }
      .cs-shell .cs-conversationOpen { display: flex; flex: 1 1 auto; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; padding: 9px 8px; border: 0; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
      .cs-shell .cs-conversationOpen:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-brand) 6%, transparent); }
      .cs-shell .cs-conversationOpen:disabled { cursor: default; opacity: .6; }
      .cs-shell .cs-conversationName { max-width: 100%; overflow: hidden; color: var(--cs-text); font-size: 13.5px; font-weight: 600; line-height: 1.45; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-conversationMeta { max-width: 100%; overflow: hidden; color: var(--cs-muted); font-size: 11px; line-height: 1.45; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-conversationRowActions { display: flex; flex: 0 0 auto; align-items: center; gap: 1px; }
      .cs-shell .cs-conversationRowActions .cs-iconButton { width: 28px; height: 28px; border-radius: 8px; }
      .cs-shell .cs-conversationRename { display: flex; flex: 1 1 auto; align-items: center; flex-wrap: wrap; gap: 6px; min-width: 0; padding: 4px; }
      .cs-shell .cs-conversationRenameInput { flex: 1 1 150px; min-width: 0; height: 32px; }
      .cs-shell .cs-createStage { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; }
      .cs-shell .cs-createStage--review { overflow-y: auto; padding: 4px 32px 32px; }
      .cs-shell .cs-briefArea--full { width: 100%; max-width: 1100px; margin: 0 auto; }
      .cs-shell .cs-briefAreaTop { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
      .cs-shell .cs-briefQueue { margin-top: 16px; }
      .cs-shell .cs-briefQueueHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 9px; }
      .cs-shell .cs-briefQueueHead .cs-mainItemTitle { color: var(--cs-muted); font-size: 13px; font-weight: 600; }

      .cs-shell .cs-mainChat { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0; min-width: 0; min-height: 0; }
      .cs-shell .cs-mainChat--empty { justify-content: center; padding: 12px 0 44px; }
      .cs-shell .cs-mainChatLog { display: block; flex: 1 1 auto; min-height: 0; max-height: none; padding: 24px 32px 16px; overflow-y: auto; border: 0; border-radius: 0; background: transparent; box-shadow: none; scrollbar-gutter: stable both-edges; }
      .cs-shell .cs-chatStream { display: flex; flex-direction: column; gap: 28px; width: 100%; max-width: var(--cs-chat-rail); margin: 0 auto; }
      .cs-shell .cs-mainChatLog--status { flex: 0 0 auto; max-width: none; min-height: 0; padding: 0 calc(32px + var(--cs-chat-scrollbar)); overflow: visible; scrollbar-gutter: auto; }
      .cs-shell .cs-mainChatLog--status .cs-chatStream { gap: 12px; }
      .cs-shell .cs-mainChatState { display: flex; align-items: center; gap: 7px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.5; }
      .cs-shell .cs-mainChatOlder { display: flex; justify-content: center; }
      .cs-shell .cs-chatMsg { display: flex; flex-direction: column; gap: 8px; min-width: 0; max-width: 100%; }
      .cs-shell .cs-chatMsg--assistant { align-self: flex-start; align-items: flex-start; width: 100%; max-width: var(--cs-chat-rail); }
      .cs-shell .cs-chatMsg--user { align-self: flex-end; align-items: flex-end; max-width: min(76%, 760px); }
      .cs-shell .cs-chatMeta { display: flex; align-items: center; gap: 8px; min-height: 26px; padding: 0 2px; }
      .cs-shell .cs-chatMsg--user .cs-chatMeta { justify-content: flex-end; }
      .cs-shell .cs-chatAvatar { display: inline-grid; flex: 0 0 26px; place-items: center; width: 26px; height: 26px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, transparent); border-radius: 50%; background: var(--cs-brand-soft-strong); color: var(--cs-brand); }
      .cs-shell .cs-chatAuthor { color: var(--cs-muted); font-size: 12px; font-weight: 600; line-height: 1; letter-spacing: .02em; }
      .cs-shell .cs-chatBubble { min-width: 0; overflow-wrap: anywhere; font-size: 15px; line-height: 1.78; }
      .cs-shell .cs-chatMsg--assistant .cs-chatBubble { width: 100%; padding: 17px 20px 19px; border: 1px solid var(--cs-border); border-radius: 4px 16px 16px 16px; background: color-mix(in srgb, var(--cs-surface) 88%, transparent); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-chatMsg--user .cs-chatBubble { padding: 11px 16px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, transparent); border-radius: 16px 16px 4px 16px; background: var(--cs-brand-soft-strong); }
      .cs-shell .cs-chatFiles { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .cs-shell .cs-taskPanel { display: flex; flex-direction: column; align-self: flex-start; gap: 10px; width: 100%; max-width: var(--cs-chat-rail); min-width: 0; }
      .cs-shell .cs-taskPanelHead { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 2px; }
      .cs-shell .cs-taskPanelHeading { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
      .cs-shell .cs-taskPanelIcon { display: inline-grid; flex: 0 0 24px; place-items: center; width: 24px; height: 24px; border-radius: 8px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-taskPanelTitle { color: var(--cs-text); font-family: var(--cs-font-display); font-size: 18px; font-weight: 500; line-height: 1.3; }
      .cs-shell .cs-taskList { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .cs-shell .cs-taskCard { display: flex; flex-direction: column; gap: 12px; min-width: 0; padding: 16px 18px; border: 1px solid var(--cs-border); border-radius: 14px; background: color-mix(in srgb, var(--cs-surface) 88%, transparent); box-shadow: var(--cs-shadow-soft); }
      .cs-shell .cs-taskTop { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; min-width: 0; }
      .cs-shell .cs-taskIdentity { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
      .cs-shell .cs-taskTitleBlock { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .cs-shell .cs-taskTitle { color: var(--cs-text); font-size: 14px; font-weight: 600; line-height: 1.55; }
      .cs-shell .cs-taskMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-shell .cs-taskDot { opacity: .55; }
      .cs-shell .cs-taskActions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .cs-shell .cs-taskPreviewAction { width: 32px; height: 32px; border: 1px solid var(--cs-border); border-radius: 9px; color: var(--cs-text); }
      .cs-shell .cs-taskWaitingText { color: var(--cs-muted); font-size: 12px; }
      .cs-shell .cs-deliverables { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding-top: 12px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-deliverablesHead { display: flex; align-items: center; gap: 7px; }
      .cs-shell .cs-deliverablesTitle { color: var(--cs-text); font-size: 12px; font-weight: 600; letter-spacing: .02em; }
      .cs-shell .cs-deliverablesCount { display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--cs-brand-soft-strong); color: var(--cs-brand); font-size: 11px; font-weight: 600; }
      .cs-shell .cs-artifactImages { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 10px; min-width: 0; }
      .cs-shell .cs-artifactImage { display: flex; flex-direction: column; gap: 6px; min-width: 0; margin: 0; }
      .cs-shell .cs-artifactThumb { display: block; width: 100%; aspect-ratio: 4 / 3; padding: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-bg); cursor: zoom-in; }
      .cs-shell .cs-artifactThumb img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .2s; }
      .cs-shell .cs-artifactThumb:hover img { transform: scale(1.025); }
      .cs-shell .cs-artifactImageMeta { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
      .cs-shell .cs-artifactImageName { min-width: 0; overflow: hidden; color: var(--cs-muted); font-size: 11px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-artifactFiles { display: flex; flex-direction: column; gap: 0; min-width: 0; margin: 0; padding: 0; list-style: none; }
      .cs-shell .cs-artifactFile { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 8px 2px; border-top: 1px solid color-mix(in srgb, var(--cs-border) 55%, transparent); }
      .cs-shell .cs-artifactFile:first-child { border-top: 0; }
      .cs-shell .cs-artifactFileIcon { display: inline-grid; flex: 0 0 30px; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: var(--cs-brand-soft); color: var(--cs-brand); }
      .cs-shell .cs-artifactFileText { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
      .cs-shell .cs-artifactFileName { overflow: hidden; color: var(--cs-text); font-size: 12.5px; font-weight: 600; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-artifactFileMeta { overflow: hidden; color: var(--cs-muted); font-size: 11px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
      .cs-shell .cs-artifactFileActions { display: flex; flex: 0 0 auto; align-items: center; gap: 4px; }
      .cs-shell .cs-artifactAction { width: 30px; height: 30px; border-radius: 8px; color: var(--cs-muted); }
      .cs-shell .cs-artifactDownload { display: inline-grid; flex: 0 0 auto; place-items: center; width: 30px; height: 30px; border-radius: 8px; color: var(--cs-muted); white-space: nowrap; }
      .cs-shell .cs-artifactDownload:hover { background: var(--cs-brand-soft); color: var(--cs-brand); text-decoration: none; }
      .cs-shell .cs-artifactPreviewDownload { flex: 0 0 auto; }
      .cs-shell .cs-artifactEmpty, .cs-shell .cs-artifactSource { color: var(--cs-muted); font-size: 11.5px; line-height: 1.6; }
      .cs-shell .cs-artifactSource { display: inline-grid; place-items: center; width: 24px; height: 24px; }
      .cs-shell .cs-artifactSource:hover { color: var(--cs-brand); }
      .cs-shell .cs-briefPreview { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .cs-shell .cs-briefPreviewMeta { display: flex; flex-wrap: wrap; gap: 14px; padding-bottom: 10px; border-bottom: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-shell .cs-artifactPreview { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .cs-shell .cs-artifactPreviewBody { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-width: 0; min-height: 160px; }
      .cs-shell .cs-artifactPreviewLoading { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 120px; color: var(--cs-muted); font-size: 12.5px; }
      .cs-shell .cs-artifactPreviewImage { display: block; width: auto; max-width: 100%; height: auto; max-height: 60vh; object-fit: contain; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-bg); }
      .cs-shell .cs-artifactMarkdown { width: 100%; max-height: 60vh; overflow-y: auto; padding: 2px; font-size: 14px; line-height: 1.8; color: var(--cs-text); }
      .cs-shell .cs-artifactText { width: 100%; max-height: 60vh; margin: 0; padding: 14px 16px; overflow: auto; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-bg) 45%, var(--cs-surface)); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
      .cs-shell .cs-artifactPreviewEmpty { padding: 28px 0; color: var(--cs-muted); font-size: 12.5px; text-align: center; }
      .cs-shell .cs-askList { display: flex; flex-direction: column; gap: 18px; }
      .cs-shell .cs-askItem { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
      .cs-shell .cs-askMeta { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 18px; }
      .cs-shell .cs-askHeader { color: var(--cs-brand); font-size: 11.5px; font-weight: 600; line-height: 1.4; letter-spacing: .04em; }
      .cs-shell .cs-askMode { color: var(--cs-muted); font-size: 11px; line-height: 1.4; }
      .cs-shell .cs-askQuestion { color: var(--cs-text); font-size: 15px; font-weight: 560; line-height: 1.55; }
      .cs-shell .cs-askOptions { display: flex; flex-direction: column; gap: 8px; }
      .cs-shell .cs-askOption { display: flex; align-items: flex-start; gap: 10px; width: 100%; padding: 11px 12px; border: 1px solid var(--cs-border); border-radius: 11px; background: var(--cs-surface); color: var(--cs-text); text-align: left; transition: border-color .15s, background .15s, box-shadow .15s; }
      .cs-shell .cs-askOption:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 35%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 4%, var(--cs-surface)); }
      .cs-shell .cs-askOption--selected { border-color: color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 8%, var(--cs-surface)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--cs-brand) 20%, transparent); }
      .cs-shell .cs-askOption:disabled { cursor: not-allowed; opacity: .55; }
      .cs-shell .cs-askCheck { display: inline-grid; flex: 0 0 18px; place-items: center; width: 18px; height: 18px; margin-top: 1px; border: 1px solid var(--cs-border-strong); border-radius: 50%; color: var(--cs-on-brand); }
      .cs-shell .cs-askOption[role="checkbox"] .cs-askCheck { border-radius: 5px; }
      .cs-shell .cs-askOption--selected .cs-askCheck { border-color: var(--cs-brand); background: var(--cs-brand); }
      .cs-shell .cs-askOptionText { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .cs-shell .cs-askOptionLabel { font-size: 13.5px; font-weight: 560; line-height: 1.5; }
      .cs-shell .cs-askOptionDesc { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
      .cs-shell .cs-askCustomLabel { margin-top: 2px; color: var(--cs-muted); font-size: 11.5px; font-weight: 500; line-height: 1.4; }
      .cs-shell .cs-askItem .cs-input { width: 100%; }
      .cs-shell .cs-chatComposer { flex: 0 0 auto; width: calc(100% - 64px - 2 * var(--cs-chat-scrollbar)); max-width: var(--cs-chat-rail); margin: 0 auto 20px; padding: 16px 20px 14px; }
      .cs-shell .cs-mainChat--empty .cs-chatComposer { margin-top: 0; margin-bottom: 0; }
      .cs-shell .cs-chatComposer .cs-composerInput { min-height: 58px; }
      .cs-shell .cs-chatComposer--start .cs-composerInput { min-height: 132px; font-size: 17px; }
      .cs-shell .cs-chatComposer .cs-composerBar { align-items: center; gap: 10px 14px; margin-top: 8px; padding-top: 12px; }
      .cs-shell .cs-chatComposer .cs-composerControls { flex: 1 1 420px; align-items: center; flex-wrap: wrap; gap: 8px 10px; }
      .cs-shell .cs-chatComposer .cs-composerActions { gap: 4px; }
      .cs-shell .cs-chatComposer .cs-draftSave { min-height: 36px; padding: 0 10px; }
      .cs-shell .cs-chatComposer .cs-draftSave.cs-iconAction { width: 36px; padding: 0; }
      .cs-shell .cs-chatComposer .cs-composerSend { min-height: 40px; padding: 0 18px; }
      .cs-shell .cs-waitingStrip { flex: 0 0 auto; width: calc(100% - 64px - 2 * var(--cs-chat-scrollbar)); max-width: var(--cs-chat-rail); margin: 0 auto 10px; }

      /* Workbench sheet \u2014 hidden until asked for; never shrinks the conversation column */
      .cs-shell .cs-drawerBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; justify-content: flex-end; background: color-mix(in srgb, var(--cs-text) 26%, transparent); animation: cs-fade .16s ease-out; }
      .cs-shell .cs-drawer { display: flex; flex-direction: column; width: min(460px, 100%); height: 100%; max-height: 100%; overflow: hidden; border-left: 1px solid var(--cs-border); background: var(--cs-overlay); color: var(--cs-text); box-shadow: -24px 0 64px -32px color-mix(in srgb, var(--cs-text) 34%, transparent); outline: none; animation: cs-drawerIn .2s ease-out; }
      .cs-shell .cs-drawerHead { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 20px 12px; }
      .cs-shell .cs-drawerTitle { font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; }
      .cs-shell .cs-drawerBody { display: flex; flex: 1 1 auto; flex-direction: column; gap: 14px; min-height: 0; padding: 4px 20px 18px; overflow-y: auto; }
      .cs-shell .cs-drawerBody .cs-briefTabs { margin-bottom: 0; }
      .cs-shell .cs-drawerBody .cs-briefTab { padding: 5px 11px; font-size: 12px; }
      .cs-shell .cs-drawerFoot { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px 16px; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-workbenchPane { display: flex; flex-direction: column; gap: 12px; min-width: 0; min-height: 0; }
      .cs-shell .cs-workbenchPane .cs-briefQueue { margin-top: 0; }
      .cs-shell .cs-workbenchPane .cs-briefQueueHead { margin-bottom: 0; }
      .cs-shell .cs-workbenchPane .cs-sessionList { margin-top: 0; }
      .cs-shell .cs-workbenchPane .cs-sessionRow { flex-wrap: wrap; align-items: flex-start; gap: 8px 12px; padding: 12px 14px; }
      .cs-shell .cs-workbenchPane .cs-sessionMain { flex: 1 1 180px; min-width: 0; }
      .cs-shell .cs-workbenchPane .cs-sessionActions { width: 100%; max-width: none; justify-content: flex-start; gap: 3px; }
      .cs-shell .cs-workbenchPane .cs-recordEmpty { margin-top: 0; }
      .cs-shell .cs-workbenchPane .cs-recordFilters { align-self: flex-start; }
      .cs-shell .cs-workbenchPane .cs-mainApproval { padding: 14px; }
      .cs-shell .cs-workbenchMemory { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
      .cs-shell .cs-workbenchMemoryTitle { color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .06em; }
      .cs-shell .cs-workbenchMemory .cs-linkBtn { font-size: 12px; }

      /* Markdown replies: headings, paragraphs, lists, quotes, tables, code and links (React elements, no HTML injection) */
      .cs-shell .cs-md { color: var(--cs-text); overflow-wrap: anywhere; }
      .cs-shell .cs-md > :first-child { margin-top: 0; }
      .cs-shell .cs-md > :last-child { margin-bottom: 0; }
      .cs-shell .cs-md p { margin: 0 0 10px; white-space: pre-wrap; line-height: 1.78; }
      .cs-shell .cs-md h2, .cs-shell .cs-md h3, .cs-shell .cs-md h4, .cs-shell .cs-md h5, .cs-shell .cs-md h6 { margin: 16px 0 8px; font-family: var(--cs-font-display); font-weight: 500; line-height: 1.35; letter-spacing: -.01em; color: var(--cs-text); }
      .cs-shell .cs-md h2 { font-size: 22px; }
      .cs-shell .cs-md h3 { font-size: 19px; }
      .cs-shell .cs-md h4 { font-size: 16.5px; }
      .cs-shell .cs-md h5, .cs-shell .cs-md h6 { font-size: 14.5px; }
      .cs-shell .cs-md strong { font-weight: 650; }
      .cs-shell .cs-md em { font-style: italic; }
      .cs-shell .cs-md del { color: var(--cs-muted); }
      .cs-shell .cs-md a { color: var(--cs-brand); text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
      .cs-shell .cs-mdLinkText { color: var(--cs-muted); }
      .cs-shell .cs-md ul, .cs-shell .cs-md ol { margin: 8px 0; padding-left: 1.4em; }
      .cs-shell .cs-md li { margin: 3px 0; white-space: pre-wrap; line-height: 1.72; }
      .cs-shell .cs-md li::marker { color: var(--cs-muted); }
      .cs-shell .cs-md li.cs-mdTask { display: flex; align-items: flex-start; gap: 8px; margin-left: -1.15em; list-style: none; }
      .cs-shell .cs-mdCheck { display: inline-block; flex: 0 0 14px; width: 14px; height: 14px; margin-top: .38em; border: 1px solid var(--cs-border-strong); border-radius: 4px; background: var(--cs-surface); }
      .cs-shell .cs-mdTask[data-checked="true"] .cs-mdCheck { border-color: var(--cs-brand); background: var(--cs-brand); }
      .cs-shell .cs-mdCheck::after { display: block; width: 100%; height: 100%; color: var(--cs-on-brand); font-size: 10px; line-height: 12px; text-align: center; content: ""; }
      .cs-shell .cs-mdTask[data-checked="true"] .cs-mdCheck::after { content: "\u2713"; }
      .cs-shell .cs-md code { padding: .14em .38em; border: 1px solid var(--cs-border); border-radius: 6px; background: color-mix(in srgb, var(--cs-bg) 44%, var(--cs-surface)); font-family: "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .88em; }
      .cs-shell .cs-md .cs-mdCode { margin: 10px 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-text) 4%, var(--cs-surface)); }
      .cs-shell .cs-mdCodeLang { padding: 6px 12px; border-bottom: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .07em; text-transform: uppercase; }
      .cs-shell .cs-mdCode pre { margin: 0; padding: 12px 14px; overflow-x: auto; background: transparent; }
      .cs-shell .cs-mdCode pre code { padding: 0; border: 0; border-radius: 0; background: transparent; font-size: 12.5px; line-height: 1.65; white-space: pre; }
      .cs-shell .cs-md blockquote { margin: 10px 0; padding: 2px 0 2px 14px; border-left: 2px solid var(--cs-brand); color: var(--cs-muted); }
      .cs-shell .cs-md hr { margin: 16px 0; border: 0; border-top: 1px solid var(--cs-border); }
      .cs-shell .cs-mdTableWrap { max-width: 100%; margin: 10px 0; overflow-x: auto; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); }
      .cs-shell .cs-md table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.6; }
      .cs-shell .cs-md th, .cs-shell .cs-md td { padding: 8px 12px; border-bottom: 1px solid var(--cs-border); text-align: left; vertical-align: top; }
      .cs-shell .cs-md th { background: color-mix(in srgb, var(--cs-bg) 38%, var(--cs-surface)); font-weight: 600; white-space: nowrap; }
      .cs-shell .cs-md tr:last-child td { border-bottom: 0; }
      .cs-shell .cs-chatMsg--user .cs-md p { margin-bottom: 8px; line-height: 1.72; }
      .cs-shell .cs-chatMsg--user .cs-md > :last-child { margin-bottom: 0; }

      @keyframes cs-drawerIn { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: translateX(0); } }

      @media (max-width: 1040px) {
        .cs-shell .cs-createTop { padding: 14px 24px 8px; }
        .cs-shell .cs-mainChatLog { padding: 20px 24px 12px; }
        .cs-shell .cs-mainChatLog--status { padding: 0 calc(24px + var(--cs-chat-scrollbar)); }
        .cs-shell .cs-chatComposer { width: calc(100% - 48px - 2 * var(--cs-chat-scrollbar)); }
        .cs-shell .cs-waitingStrip { width: calc(100% - 48px - 2 * var(--cs-chat-scrollbar)); }
        .cs-shell .cs-createStage--review { padding: 4px 24px 28px; }
      }
      @media (max-width: 860px) {
        .cs-shell.cs-shell--create { height: 100%; min-height: 0; overflow: hidden; }
        .cs-shell.cs-shell--create .cs-main { flex: 1 1 auto; height: auto; min-height: 0; }
      }
      @media (max-width: 760px) {
        .cs-shell .cs-createTop { flex-wrap: wrap; padding: 12px 16px 8px; }
        .cs-shell .cs-createTitle { font-size: 21px; }
        .cs-shell .cs-conversationCurrentTitle { max-width: 160px; }
        .cs-shell .cs-mainChat { min-height: 0; }
        .cs-shell .cs-mainChatLog { padding: 16px 16px 8px; }
        .cs-shell .cs-mainChatLog--status { padding: 0 calc(16px + var(--cs-chat-scrollbar)); }
        .cs-shell .cs-chatComposer, .cs-shell .cs-mainChat--empty .cs-chatComposer { width: calc(100% - 32px - 2 * var(--cs-chat-scrollbar)); margin-bottom: 12px; padding: 14px 14px 12px; }
        .cs-shell .cs-mainChat--empty .cs-chatComposer { margin-bottom: 0; }
        .cs-shell .cs-waitingStrip { width: calc(100% - 32px - 2 * var(--cs-chat-scrollbar)); }
        .cs-shell .cs-chatMsg--user { max-width: 88%; }
        .cs-shell .cs-taskCard { padding: 14px; }
        .cs-shell .cs-taskTop { gap: 8px; }
        .cs-shell .cs-artifactImages { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }
        .cs-shell .cs-artifactFile { flex-wrap: wrap; }
        .cs-shell .cs-artifactFileActions { width: 100%; margin-left: 39px; }
        .cs-shell .cs-createStage--review { padding: 4px 16px 24px; }
        .cs-shell .cs-drawer { width: min(440px, 100%); }
      }
      @media (prefers-reduced-motion: reduce) {
        .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
      }

      /* v0.15 \u2014 compact Bot editor and a scalable Skill library workbench */
      .cs-shell .cs-roleForm { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
      .cs-shell .cs-roleForm .cs-field { gap: 4px; }
      .cs-shell .cs-roleForm .cs-formGrid { gap: 10px; align-items: start; }
      .cs-shell .cs-roleFormGrid { align-items: start; }
      .cs-shell .cs-roleInstructions { min-height: 100px; }
      .cs-shell .cs-roleAgentHint { display: flex; flex-direction: column; gap: 3px; margin-top: -3px; }
      .cs-shell .cs-roleAgentHint .cs-flowScope { display: block; margin: 0; font-size: 11.5px; line-height: 1.55; }
      .cs-shell .cs-roleFormNotes { display: flex; flex-direction: column; gap: 3px; margin-top: -2px; }
      .cs-shell .cs-roleFormNotes .cs-flowScope { display: block; margin: 0; font-size: 11.5px; line-height: 1.55; }
      .cs-shell .cs-roleSkillLabel { display: flex; align-items: baseline; gap: 8px; width: 100%; }
      .cs-shell .cs-roleSkillCount { margin-left: auto; color: var(--cs-muted); font-size: 11px; font-weight: 500; letter-spacing: 0; }
      .cs-shell .cs-roleForm .cs-skillPicker { gap: 6px; max-height: 164px; overflow-y: auto; padding: 2px 6px 2px 2px; scrollbar-gutter: stable; }
      .cs-shell .cs-roleForm .cs-skillPick { gap: 8px; padding: 8px 10px; border-radius: 9px; }
      .cs-shell .cs-roleForm .cs-skillPick input { margin-top: 2px; }
      .cs-shell .cs-roleForm .cs-skillPickBody { gap: 2px; }
      .cs-shell .cs-roleForm .cs-skillPickHead { gap: 2px 6px; }
      .cs-shell .cs-roleForm .cs-skillPickDesc { font-size: 11.5px; line-height: 1.45; -webkit-line-clamp: 1; }
      .cs-shell .cs-roleForm .cs-skillPickVersion, .cs-shell .cs-roleForm .cs-skillPickDraft, .cs-shell .cs-roleForm .cs-skillPickMeta { font-size: 10.5px; line-height: 1.4; }

      .cs-shell .cs-skillSidebar {
        position: sticky;
        top: 0;
        display: flex;
        flex-direction: column;
        gap: 7px;
        min-width: 0;
        max-height: min(760px, calc(100vh - 190px));
        padding: 10px;
        border: 1px solid var(--cs-border);
        border-radius: 16px;
        background: var(--cs-surface);
        box-shadow: var(--cs-shadow-soft);
      }
      .cs-shell .cs-skillLibraryHead { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 1px 2px 0; }
      .cs-shell .cs-skillLibraryTitle { color: var(--cs-text); font-size: 13px; font-weight: 600; line-height: 1.4; }
      .cs-shell .cs-skillLibraryCount { color: var(--cs-muted); font-size: 11px; font-variant-numeric: tabular-nums; line-height: 1.4; white-space: nowrap; }
      .cs-shell .cs-skillSearchBox { position: relative; display: flex; align-items: center; min-width: 0; }
      .cs-shell .cs-skillSearchIcon { position: absolute; left: 10px; display: inline-flex; color: var(--cs-muted); pointer-events: none; }
      .cs-shell .cs-skillSearchInput { width: 100%; height: 34px; padding: 5px 34px 5px 30px; font-size: 12.5px; }
      .cs-shell .cs-skillSearchInput::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
      .cs-shell .cs-skillSearchClear { position: absolute; right: 3px; width: 28px; height: 28px; border-radius: 8px; }
      .cs-shell .cs-skillCategoryFilter { width: 100%; height: 34px; padding: 4px 10px; font-size: 12px; }
      .cs-shell .cs-skillSidebar .cs-skillList { display: flex; flex: 1 1 auto; flex-direction: column; align-items: stretch; gap: 3px; min-height: 0; margin: 0; padding: 2px 4px 2px 0; overflow-y: auto; border: 0; border-radius: 0; background: transparent; box-shadow: none; scrollbar-gutter: stable; overscroll-behavior: contain; }
      .cs-shell .cs-skillSidebar .cs-skillItem { flex: 0 0 auto; max-width: none; }
      .cs-shell .cs-skillListEmpty { padding: 22px 8px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; text-align: center; }
      .cs-shell .cs-skillEmptyPane { display: flex; align-items: center; justify-content: center; min-height: 360px; }
      .cs-shell .cs-skillEmptyPane .cs-empty { width: 100%; min-height: 280px; justify-content: center; margin: 0; }

      @media (max-width: 860px) {
        .cs-shell .cs-skillSidebar { position: static; max-height: none; }
        .cs-shell .cs-skillSidebar .cs-skillList { flex: 0 0 auto; flex-direction: row; padding: 4px 2px 6px; overflow-x: auto; overflow-y: hidden; }
        .cs-shell .cs-skillSidebar .cs-skillItem { flex: 0 0 auto; max-width: 220px; }
        .cs-shell .cs-roleForm .cs-skillPicker { grid-template-columns: minmax(0, 1fr); }
      }

      /* v0.16 \u2014 Skill A/B folder diff: A is the base, B is the candidate (A \u2192 B). */
      .cs-shell .cs-abViewTabs { margin-bottom: 0; }
      .cs-shell .cs-skillDiff { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 14px; background: color-mix(in srgb, var(--cs-bg) 24%, var(--cs-surface)); }
      .cs-shell .cs-skillDiffHead { display: flex; align-items: center; justify-content: space-between; gap: 8px 14px; flex-wrap: wrap; padding: 10px 13px; border-bottom: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 36%, var(--cs-bg)); }
      .cs-shell .cs-skillDiffTitleGroup { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .cs-shell .cs-skillDiffTitle { color: var(--cs-text); font-size: 12.5px; font-weight: 600; line-height: 1.5; }
      .cs-shell .cs-skillDiffDirection { display: inline-flex; align-items: center; padding: 2px 7px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 10px; line-height: 1.4; white-space: nowrap; }
      .cs-shell .cs-skillDiffSummary { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
      .cs-shell .cs-skillDiffSummary .cs-diffStat { gap: 6px; font-size: 11.5px; }
      .cs-shell .cs-skillDiffLayout { display: grid; grid-template-columns: 196px minmax(0, 1fr); height: 336px; min-height: 0; }
      .cs-shell .cs-skillDiffFiles { display: flex; flex-direction: column; align-items: stretch; gap: 2px; min-height: 0; padding: 7px 6px; overflow-y: auto; border-right: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-bg) 20%, var(--cs-surface)); scrollbar-gutter: stable; overscroll-behavior: contain; }
      .cs-shell .cs-skillDiffFile { display: flex; align-items: flex-start; gap: 6px; width: 100%; min-height: 29px; padding: 5px 6px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 11px; line-height: 1.5; text-align: left; cursor: pointer; }
      .cs-shell .cs-skillDiffFile:hover { background: var(--cs-surface); color: var(--cs-text); }
      .cs-shell .cs-skillDiffFile:focus-visible { outline: 2px solid var(--cs-brand); outline-offset: 1px; }
      .cs-shell .cs-skillDiffFile--active, .cs-shell .cs-skillDiffFile--active:hover { background: color-mix(in srgb, var(--cs-brand) 9%, var(--cs-surface)); color: var(--cs-text); box-shadow: inset 2px 0 0 var(--cs-brand); }
      .cs-shell .cs-skillDiffGlyph { flex: 0 0 auto; width: 12px; padding-top: 1px; color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; font-weight: 600; line-height: 1.4; text-align: center; }
      .cs-shell .cs-skillDiffGlyph--added { color: var(--cs-success); }
      .cs-shell .cs-skillDiffGlyph--removed { color: var(--cs-error); }
      .cs-shell .cs-skillDiffGlyph--modified { color: var(--cs-warn); }
      .cs-shell .cs-skillDiffPath { flex: 1; min-width: 0; overflow-wrap: anywhere; }
      .cs-shell .cs-skillDiffFile--active .cs-skillDiffPath { color: var(--cs-text); font-weight: 550; }
      .cs-shell .cs-skillDiffState { flex: 0 0 auto; padding-top: 1px; color: var(--cs-muted); font-size: 10px; line-height: 1.4; white-space: nowrap; opacity: .85; }
      .cs-shell .cs-skillDiffFile--active .cs-skillDiffState { color: var(--cs-brand); opacity: 1; }
      .cs-shell .cs-skillDiffPane { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
      .cs-shell .cs-skillDiffFileHead { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; min-height: 38px; padding: 7px 12px; border-bottom: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 28%, var(--cs-bg)); }
      .cs-shell .cs-skillDiffFilePath { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; color: var(--cs-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 10.5px; line-height: 1.5; }
      .cs-shell .cs-skillDiffBadge { display: inline-flex; align-items: center; flex: 0 0 auto; padding: 1px 6px; border-radius: 999px; font-size: 10px; font-weight: 600; line-height: 1.5; }
      .cs-shell .cs-skillDiffBadge--added { background: color-mix(in srgb, var(--cs-success) 13%, transparent); color: var(--cs-success); }
      .cs-shell .cs-skillDiffBadge--removed { background: color-mix(in srgb, var(--cs-error) 11%, transparent); color: var(--cs-error); }
      .cs-shell .cs-skillDiffBadge--modified { background: color-mix(in srgb, var(--cs-warn) 13%, transparent); color: var(--cs-warn); }
      .cs-shell .cs-skillDiffBadge--unchanged { background: color-mix(in srgb, var(--cs-idle) 12%, transparent); color: var(--cs-muted); }
      .cs-shell .cs-skillDiffScroll { flex: 1 1 auto; min-height: 0; overflow: auto; background: color-mix(in srgb, var(--cs-bg) 24%, var(--cs-surface)); overscroll-behavior: contain; }
      .cs-shell .cs-skillDiffScroll:focus-visible { outline: 2px solid var(--cs-brand); outline-offset: -2px; }
      .cs-shell .cs-skillDiffTable { width: max-content; min-width: 100%; border-collapse: collapse; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; line-height: 1.7; }
      .cs-shell .cs-skillDiffTable th { position: sticky; top: 0; z-index: 1; padding: 5px 8px; border-bottom: 1px solid var(--cs-border); background: color-mix(in srgb, var(--cs-surface2) 88%, var(--cs-bg)); color: var(--cs-muted); font-family: inherit; font-size: 10px; font-weight: 500; line-height: 1.5; text-align: left; white-space: nowrap; }
      .cs-shell .cs-skillDiffNoHead { width: 40px; min-width: 40px; text-align: right !important; }
      .cs-shell .cs-skillDiffSignHead { width: 24px; min-width: 24px; text-align: center !important; }
      .cs-shell .cs-skillDiffRow--add { background: color-mix(in srgb, var(--cs-success) 10%, transparent); }
      .cs-shell .cs-skillDiffRow--del { background: color-mix(in srgb, var(--cs-error) 8%, transparent); }
      .cs-shell .cs-skillDiffRow--gap, .cs-shell .cs-skillDiffRow--note { background: color-mix(in srgb, var(--cs-surface2) 58%, transparent); }
      .cs-shell .cs-skillDiffNo { width: 40px; min-width: 40px; padding: 0 8px; color: var(--cs-muted); font-size: 10px; font-variant-numeric: tabular-nums; line-height: 1.7; text-align: right; user-select: none; white-space: nowrap; }
      .cs-shell .cs-skillDiffSign { width: 24px; min-width: 24px; padding: 0 4px; color: var(--cs-muted); font-weight: 650; text-align: center; user-select: none; white-space: nowrap; }
      .cs-shell .cs-skillDiffRow--add .cs-skillDiffSign { color: var(--cs-success); }
      .cs-shell .cs-skillDiffRow--del .cs-skillDiffSign { color: var(--cs-error); }
      .cs-shell .cs-skillDiffText { padding: 0 12px 0 6px; color: var(--cs-text); line-height: 1.7; white-space: pre; tab-size: 2; }
      .cs-shell .cs-skillDiffGap { padding: 5px 12px; border-top: 1px solid color-mix(in srgb, var(--cs-border) 55%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 55%, transparent); color: var(--cs-muted); font-size: 10.5px; line-height: 1.6; text-align: center; white-space: nowrap; }
      .cs-shell .cs-skillDiffRow--note .cs-skillDiffGap { color: var(--cs-warn); }
      .cs-shell .cs-skillDiffEmpty { display: flex; align-items: center; justify-content: center; min-height: 132px; padding: 18px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; text-align: center; }
      .cs-shell .cs-skillDiffPane > .cs-skillDiffEmpty { flex: 1 1 auto; min-height: 0; }

      @media (max-width: 860px) {
        .cs-shell .cs-skillDiffLayout { grid-template-columns: 168px minmax(0, 1fr); height: 300px; }
        .cs-shell .cs-skillDiffFiles { padding: 6px 4px; }
        .cs-shell .cs-skillDiffState { display: none; }
      }
      @media (max-width: 680px) {
        .cs-shell .cs-skillDiffLayout { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); height: 430px; }
        .cs-shell .cs-skillDiffFiles { flex-direction: row; max-height: 70px; padding: 6px; overflow-x: auto; overflow-y: hidden; border-right: 0; border-bottom: 1px solid var(--cs-border); scrollbar-gutter: auto; }
        .cs-shell .cs-skillDiffFile { flex: 0 0 auto; width: auto; max-width: 210px; }
        .cs-shell .cs-skillDiffState { display: inline; }
      }
      `;

      // src/client/factory.tsx
      var import_jsx_runtime13 = require("react/jsx-runtime");
      var NAV_ITEMS = [
        { key: "create", label: "\u521B\u4F5C", icon: "sparkle" },
        { key: "roles", label: "Bot", icon: "role" },
        { key: "skills", label: "Skill", icon: "skill" },
        { key: "platforms", label: "\u5E73\u53F0", icon: "platform" }
      ];
      async function waitForNativeSession(sessions, sessionId, options2 = {}) {
        const attempts = options2.attempts ?? 30;
        const intervalMs = options2.intervalMs ?? 100;
        const refreshTimeoutMs = options2.refreshTimeoutMs ?? 400;
        const has = () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId]);
        if (has()) return true;
        const pull = async () => {
          try {
            if (typeof sessions?.refresh === "function") {
              let timer;
              try {
                await Promise.race([
                  Promise.resolve(sessions.refresh()),
                  new Promise((resolve) => {
                    timer = setTimeout(resolve, refreshTimeoutMs);
                  })
                ]);
              } finally {
                clearTimeout(timer);
              }
            }
          } catch {
          }
        };
        await pull();
        if (has()) return true;
        for (let attempt = 0; attempt < attempts; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, intervalMs));
          if (has()) return true;
          if (attempt % 5 === 4) await pull();
        }
        return has();
      }
      function assertStudioSnapshot(value) {
        if (!value || typeof value !== "object" || Array.isArray(value)) {
          throw new Error("\u5DE5\u4F5C\u533A\u8FD4\u56DE\u7684\u6570\u636E\u4E3A\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\u3002");
        }
        const data = value;
        const arrays = ["roles", "skills", "channels", "creations", "mainConversations", "jobs", "approvals"];
        if (arrays.some((key) => !Array.isArray(data[key]))) {
          throw new Error("\u5DE5\u4F5C\u533A\u6570\u636E\u683C\u5F0F\u4E0D\u5B8C\u6574\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\uFF1B\u5982\u679C\u4ECD\u5931\u8D25\uFF0C\u8BF7\u91CD\u8F7D\u9875\u9762\u6216\u66F4\u65B0\u96D5\u9F99\u9601\u3002");
        }
        if (!("activeMainConversationId" in data) || data.activeMainConversationId !== null && typeof data.activeMainConversationId !== "string") {
          throw new Error("\u5DE5\u4F5C\u533A\u6570\u636E\u683C\u5F0F\u4E0D\u5B8C\u6574\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\uFF1B\u5982\u679C\u4ECD\u5931\u8D25\uFF0C\u8BF7\u91CD\u8F7D\u9875\u9762\u6216\u66F4\u65B0\u96D5\u9F99\u9601\u3002");
        }
        if (!("creationDraft" in data) || data.creationDraft !== null && (typeof data.creationDraft !== "object" || Array.isArray(data.creationDraft))) {
          throw new Error("\u5DE5\u4F5C\u533A\u6570\u636E\u683C\u5F0F\u4E0D\u5B8C\u6574\uFF0C\u8BF7\u91CD\u65B0\u52A0\u8F7D\uFF1B\u5982\u679C\u4ECD\u5931\u8D25\uFF0C\u8BF7\u91CD\u8F7D\u9875\u9762\u6216\u66F4\u65B0\u96D5\u9F99\u9601\u3002");
        }
        return data;
      }
      function createClientPlugin(React31) {
        const { useState: useState15, useEffect: useEffect14, useRef: useRef15 } = React31;
        const core = createCore(React31);
        const studio = createStudioPages(React31, core);
        const main = createMainPages(React31, core);
        const create = createCreatePages(React31, core, main);
        const { Icon, Button, Spinner } = core;
        let openSessionImpl = null;
        let retainSessionImpl = null;
        let clientCtx = null;
        const mainChatAccess = {
          retainSession(sessionId) {
            if (!retainSessionImpl) {
              throw new Error("\u5F53\u524D\u73AF\u5883\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u4E3B Bot \u5BF9\u8BDD\uFF0C\u8BF7\u5728 DSH \u4E2D\u6253\u5F00\u8BE5\u4F1A\u8BDD\u3002");
            }
            return retainSessionImpl(sessionId);
          }
        };
        function StudioIcon({ size = 20 }) {
          return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { style: { display: "grid", placeItems: "center", width: size, height: size, color: "inherit" }, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "sparkle", size: Math.max(15, Number(size) - 3) }) });
        }
        function AppInner(props = {}) {
          const api = props.__api || defaultApi;
          const [snapshot, setSnapshot] = useState15(null);
          const [loading, setLoading] = useState15(true);
          const [loadError, setLoadError] = useState15("");
          const [busy, setBusy] = useState15(false);
          const pendingCountRef = useRef15(0);
          const taskChainRef = useRef15(Promise.resolve());
          const alive = useRef15(true);
          const loadSeq = useRef15(0);
          const openingSession = useRef15(false);
          const toastSeq = useRef15(0);
          const [toast, setToast] = useState15(null);
          const requestedView = props.__view === "main" ? "create" : props.__view;
          const initialView = NAV_ITEMS.some((item) => item.key === requestedView) ? requestedView : "create";
          const [view, setView] = useState15(initialView);
          const scrollRef = useRef15(null);
          function notify(message, kind = "success") {
            toastSeq.current += 1;
            setToast({ id: toastSeq.current, message, kind });
          }
          async function loadInitial() {
            const sequence = loadSeq.current + 1;
            loadSeq.current = sequence;
            setLoading(true);
            setLoadError("");
            try {
              const data = assertStudioSnapshot(await api.snapshot());
              if (!alive.current || sequence !== loadSeq.current) return;
              setSnapshot(data);
              setLoading(false);
            } catch (error) {
              if (!alive.current || sequence !== loadSeq.current) return;
              setLoadError(error instanceof Error && error.message ? error.message : "\u65E0\u6CD5\u8BFB\u53D6\u672C\u5730\u5DE5\u4F5C\u533A\u3002");
              setLoading(false);
            }
          }
          useEffect14(() => {
            alive.current = true;
            void loadInitial();
            return () => {
              alive.current = false;
            };
          }, []);
          useEffect14(() => {
            if (!toast) return;
            const timer = setTimeout(() => {
              setToast((current) => current && current.id === toast.id ? null : current);
            }, 3600);
            return () => clearTimeout(timer);
          }, [toast]);
          useEffect14(() => {
            if (scrollRef.current) scrollRef.current.scrollTop = 0;
          }, [view]);
          async function enqueueTask(task) {
            pendingCountRef.current += 1;
            if (alive.current) setBusy(true);
            const run = taskChainRef.current.then(task, task);
            taskChainRef.current = run.then(() => void 0, () => void 0);
            try {
              return await run;
            } finally {
              pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
              if (alive.current) setBusy(pendingCountRef.current > 0);
            }
          }
          async function refresh() {
            try {
              const data = await enqueueTask(async () => assertStudioSnapshot(await api.snapshot()));
              if (!alive.current) return;
              setSnapshot(data);
              notify("\u5DF2\u5237\u65B0\u672C\u5730\u5DE5\u4F5C\u533A\u3002", "info");
            } catch (error) {
              if (alive.current) notify(error instanceof Error && error.message ? error.message : "\u5237\u65B0\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
            }
          }
          async function runAction(type, payload = {}, successMessage) {
            try {
              const response = await enqueueTask(async () => {
                const raw = await api.action(type, payload);
                if (!raw || typeof raw !== "object" || !("snapshot" in raw)) {
                  throw new Error("\u672C\u5730\u5DE5\u4F5C\u53F0\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C\uFF0C\u8BF7\u5237\u65B0\u5DE5\u4F5C\u533A\u540E\u91CD\u8BD5\u3002");
                }
                return { ...raw, snapshot: assertStudioSnapshot(raw.snapshot) };
              });
              if (!alive.current) return response;
              setSnapshot(response.snapshot);
              if (successMessage) notify(successMessage, "success");
              return response;
            } catch (error) {
              if (alive.current) notify(error instanceof Error && error.message ? error.message : "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
              return null;
            }
          }
          async function refreshSnapshot() {
            try {
              const data = await enqueueTask(async () => assertStudioSnapshot(await api.snapshot()));
              if (alive.current) setSnapshot(data);
            } catch {
            }
          }
          async function openSession(sessionId) {
            const opener = props.__openSession || openSessionImpl;
            if (!opener) {
              notify("\u5F53\u524D\u73AF\u5883\u65E0\u6CD5\u6253\u5F00 DSH \u4F1A\u8BDD\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
              return false;
            }
            if (openingSession.current) {
              notify("\u6B63\u5728\u6253\u5F00 DSH \u4F1A\u8BDD\uFF0C\u8BF7\u7A0D\u5019\u3002", "info");
              return false;
            }
            openingSession.current = true;
            notify("\u6B63\u5728\u6253\u5F00 DSH \u4F1A\u8BDD\u2026", "info");
            try {
              await opener(sessionId);
              return true;
            } catch (error) {
              notify(error instanceof Error ? error.message : "\u6253\u5F00 DSH \u4F1A\u8BDD\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", "error");
              return false;
            } finally {
              openingSession.current = false;
            }
          }
          function navigate(next) {
            setView(next);
          }
          const pendingBriefs = snapshot ? snapshot.creations.filter((item) => Boolean(item.brief) && !item.executionSessionId).length : 0;
          const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
          const pendingApprovals = snapshot ? (snapshot.approvals ?? []).filter((approval) => approval.status === "pending").length : 0;
          const navBadges = {
            create: { count: pendingApprovals + pendingBriefs, unit: "\u5F85\u786E\u8BA4" },
            skills: { count: pendingSkills, unit: "\u5F85\u53D1\u5E03" }
          };
          let page = null;
          if (snapshot) {
            if (view === "create") {
              page = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                create.CreatePage,
                {
                  snapshot,
                  runAction,
                  onOpenSession: openSession,
                  mainChat: mainChatAccess,
                  dshClient: clientCtx,
                  busy,
                  refreshSnapshot
                }
              );
            } else if (view === "roles") {
              page = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(studio.RolesPage, { snapshot, runAction, busy });
            } else if (view === "skills") {
              page = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                studio.SkillsPage,
                {
                  snapshot,
                  runAction,
                  onOpenSession: openSession,
                  busy
                }
              );
            } else if (view === "platforms") {
              page = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(studio.PlatformsPage, { snapshot, runAction, busy });
            } else {
              page = /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                create.CreatePage,
                {
                  snapshot,
                  runAction,
                  onOpenSession: openSession,
                  mainChat: mainChatAccess,
                  dshClient: clientCtx,
                  busy,
                  refreshSnapshot
                }
              );
            }
          }
          const toastIcon = toast?.kind === "error" ? "alert" : toast?.kind === "success" ? "check" : "info";
          const errorText = (error) => error instanceof Error && error.message ? error.message : "\u9875\u9762\u6E32\u67D3\u65F6\u53D1\u751F\u672A\u77E5\u9519\u8BEF\u3002";
          return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: `cs-shell cs-shell--${view}`, children: [
            /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("style", { children: STUDIO_CSS }),
            snapshot ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("aside", { className: "cs-sidebar", "aria-label": `${PRODUCT_NAME} \u5BFC\u822A`, children: [
                /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("button", { type: "button", className: "cs-brand", onClick: () => navigate("create"), "aria-label": "\u8FD4\u56DE\u521B\u4F5C\u5165\u53E3", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-brandMark", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "sparkle", size: 20 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-brandText", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-brandTitle", children: PRODUCT_NAME }) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("nav", { className: "cs-nav", "aria-label": "\u5DE5\u4F5C\u533A", children: NAV_ITEMS.map((item) => {
                  const active = view === item.key;
                  const badge = navBadges[item.key];
                  const badgeCount = badge?.count ?? 0;
                  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: `cs-navItem${active ? " cs-navItem--active" : ""}`,
                      onClick: () => navigate(item.key),
                      "aria-current": active ? "page" : void 0,
                      "aria-label": badge && badgeCount ? `${item.label} ${badgeCount}` : void 0,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-navIcon", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: item.icon, size: 18 }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-navLabel", children: item.label }),
                        badge && badgeCount ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-navBadge", title: `${badgeCount} \u9879${badge.unit}`, children: badgeCount }) : null
                      ]
                    },
                    item.key
                  );
                }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-main", children: [
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("header", { className: "cs-topbar", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-topMeta", children: [
                  busy ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-metaText", role: "status", "aria-live": "polite", children: "\u5904\u7406\u4E2D\u2026" }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "cs-refreshBtn", onClick: refresh, "aria-label": "\u5237\u65B0\u5DE5\u4F5C\u533A", title: "\u5237\u65B0\u5DE5\u4F5C\u533A", disabled: busy, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "refresh", size: 16 }) })
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-scroll", ref: scrollRef, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
                  core.ErrorBoundary,
                  {
                    resetKey: view,
                    fallback: (error, reset) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-loadError", role: "alert", style: { margin: "72px auto", padding: "0 24px" }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-emptyIcon", style: { margin: "0 auto 13px" }, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "alert", size: 21 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingTitle", children: "\u5F53\u524D\u9875\u9762\u6682\u65F6\u65E0\u6CD5\u663E\u793A" }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: errorText(error) }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: "\u53EF\u4EE5\u5207\u6362\u5230\u5176\u4ED6\u9875\u9762\u7EE7\u7EED\u64CD\u4F5C\uFF0C\u6216\u91CD\u8BD5\u5F53\u524D\u9875\u9762\u3002" }),
                      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }, children: [
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button, { icon: "refresh", iconSize: 15, onClick: reset, children: "\u91CD\u8BD5\u5F53\u524D\u9875\u9762" }),
                        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button, { variant: "primary", icon: "refresh", iconSize: 15, onClick: props.__reload, children: "\u91CD\u65B0\u52A0\u8F7D\u9875\u9762" })
                      ] })
                    ] }),
                    children: page
                  }
                ) })
              ] })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingScreen", role: "status", "aria-live": "polite", children: loading ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Spinner, { size: 22 }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingTitle", children: "\u6B63\u5728\u6253\u5F00\u672C\u5730\u5DE5\u4F5C\u533A" })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-loadError", children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-emptyIcon", style: { margin: "0 auto 13px" }, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "alert", size: 21 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingTitle", children: "\u6CA1\u80FD\u6253\u5F00\u5DE5\u4F5C\u533A" }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: loadError || "\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button, { variant: "primary", icon: "refresh", iconSize: 15, style: { marginTop: 16 }, onClick: loadInitial, children: "\u91CD\u65B0\u52A0\u8F7D" })
            ] }) }),
            toast ? /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: `cs-toast cs-toast--${toast.kind}`, role: "status", "aria-live": "polite", children: [
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "cs-toastIcon", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: toastIcon, size: 12 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { children: toast.message })
            ] }) : null
          ] });
        }
        function App(props = {}) {
          const reloadPage = () => {
            if (typeof props.__reload === "function") {
              props.__reload();
              return;
            }
            if (typeof window !== "undefined" && typeof window.location?.reload === "function") {
              window.location.reload();
            }
          };
          return /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
            core.ErrorBoundary,
            {
              fallback: (error, reset) => /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-shell", children: [
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("style", { children: STUDIO_CSS }),
                /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingScreen", role: "alert", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "cs-loadError", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-emptyIcon", style: { margin: "0 auto 13px" }, children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Icon, { name: "alert", size: 21 }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingTitle", children: "\u96D5\u9F99\u9601\u9875\u9762\u6682\u65F6\u65E0\u6CD5\u663E\u793A" }),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "cs-loadingText", style: { marginTop: 7 }, children: error instanceof Error && error.message ? error.message : "\u9875\u9762\u6E32\u67D3\u65F6\u53D1\u751F\u672A\u77E5\u9519\u8BEF\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button, { icon: "refresh", iconSize: 15, onClick: reset, children: "\u91CD\u8BD5\u663E\u793A" }),
                    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button, { variant: "primary", icon: "refresh", iconSize: 15, onClick: reloadPage, children: "\u91CD\u65B0\u52A0\u8F7D\u9875\u9762" })
                  ] })
                ] }) })
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(AppInner, { ...props, __reload: reloadPage })
            }
          );
        }
        function apply(ctx) {
          clientCtx = ctx;
          openSessionImpl = async (sessionId) => {
            const ready = await waitForNativeSession(ctx.sessions, sessionId);
            if (!ready) {
              throw new Error("\u4F1A\u8BDD\u5DF2\u521B\u5EFA\uFF0C\u4F46\u8FD8\u6CA1\u6709\u51FA\u73B0\u5728 DSH \u4F1A\u8BDD\u5217\u8868\u4E2D\u3002\u8BF7\u7A0D\u5019\u4ECE\u300C\u521B\u4F5C\u8BB0\u5F55\u300D\u91CD\u8BD5\u6253\u5F00\u3002");
            }
            ctx.uiWorkspace.openSession(sessionId);
          };
          if (typeof ctx.sessions?.retain === "function") {
            retainSessionImpl = async (sessionId) => {
              const ready = await waitForNativeSession(ctx.sessions, sessionId);
              if (!ready) {
                throw new Error("\u4E3B Bot \u4F1A\u8BDD\u8FD8\u6CA1\u6709\u51FA\u73B0\u5728 DSH \u4F1A\u8BDD\u5217\u8868\u4E2D\u3002\u8BF7\u7A0D\u540E\u91CD\u8BD5\uFF1B\u53D1\u9001\u65B0\u6D88\u606F\u4ECD\u4F1A\u8FDB\u5165\u540C\u4E00\u6761\u4E3B Bot \u4F1A\u8BDD\u3002");
              }
              return ctx.sessions.retain(sessionId, {
                source: "gateway",
                facets: { conversation: true }
              });
            };
          }
          ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "creator-studio" }, App));
          ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
            name: "sidebar.panellist",
            id: "creator-studio",
            order: 12,
            label: PRODUCT_NAME
          }, StudioIcon));
        }
        return {
          inject: ["slots", "uiWorkspace", "sessions", "uiSession"],
          apply,
          App,
          Icon,
          __components: {
            ...create,
            ...studio,
            ...main,
            ...core
          }
        };
      }

      // src/client/bootstrap.ts
      function createPlugin(React31) {
        return createClientPlugin(React31);
      }

      })(module, exports, require);
      const loaded = module.exports;
      if (typeof loaded.createPlugin !== 'function') throw new Error('client entry did not export createPlugin');
      return loaded.createPlugin(require('react'));
    },
  });
})();

export const STUDIO_CSS = `
.cs-shell {
  /* DESIGN.md v0.6 — warm paper & moss ink, an editorial quiet workspace. */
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
.cs-badge--icon::before { display: none; }
.cs-chip--icon > svg { color: var(--cs-tone, var(--cs-brand)); opacity: .9; }
.cs-tooltipTrigger { display: inline-flex; min-width: 0; max-width: 100%; }
.cs-tooltipHost { position: fixed; inset: 0; z-index: 130; overflow: visible; pointer-events: none; }

/* v0.28.7: icon-first info, tooltip and stat primitives. */
.cs-tooltip { z-index: 120; max-width: min(360px, calc(100vw - 24px)); padding: 8px 10px; border: 1px solid var(--cs-border); border-radius: 9px; background: var(--cs-ink); color: var(--cs-ink-bone); box-shadow: var(--cs-shadow); font-size: 12px; line-height: 1.55; white-space: normal; overflow-wrap: anywhere; }
.cs-tooltipTitle { display: block; margin-bottom: 2px; color: color-mix(in srgb, var(--cs-ink-bone) 66%, transparent); font-size: 11px; font-weight: 650; letter-spacing: .02em; }
.cs-tooltipText { display: block; }
.cs-tooltipArrow { fill: var(--cs-ink); }
.cs-shell .cs-infoTip { width: 22px; height: 22px; flex: 0 0 22px; border-radius: 999px; color: var(--cs-muted); }
.cs-shell .cs-infoTip:hover { color: var(--cs-brand); }
.cs-stat { display: inline-flex; align-items: center; gap: 9px; min-width: 0; padding: 7px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); }
.cs-statIcon { display: grid; place-items: center; width: 26px; height: 26px; flex: 0 0 26px; border-radius: 8px; background: color-mix(in srgb, var(--cs-tone, var(--cs-brand)) 10%, var(--cs-surface2)); color: var(--cs-tone, var(--cs-brand)); }
.cs-statCopy { display: flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap; }
.cs-statLabel { color: var(--cs-muted); font-size: 11px; }
.cs-statValue { color: var(--cs-text); font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; }
.cs-tabsRoot { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.cs-tabs { display: flex; align-items: center; gap: 2px; border-bottom: 1px solid var(--cs-border); min-width: 0; overflow-x: auto; }
.cs-shell .cs-tab { appearance: none; display: inline-flex; align-items: center; gap: 7px; flex: 0 0 auto; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--cs-muted); padding: 8px 12px; margin-bottom: -1px; font: inherit; font-size: 13px; font-weight: 600; line-height: 1.4; cursor: pointer; }
.cs-shell .cs-tab:hover { color: var(--cs-text); }
.cs-shell .cs-tab[data-state="active"] { color: var(--cs-brand); border-bottom-color: var(--cs-brand); }
.cs-tabCount { min-width: 18px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--cs-muted) 10%, transparent); font-size: 10.5px; line-height: 1.6; text-align: center; }
.cs-tabPanel { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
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

.cs-optionDot { width: 8px; height: 8px; border-radius: 50%; background: var(--cs-tone, var(--cs-brand)); }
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
   DESIGN.md v2 — warm charcoal & bone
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
.cs-shell .cs-cardSub, .cs-sectionSub, .cs-editorDesc, .cs-roleTagline, .cs-roleDesc, .cs-modelDesc, .cs-modelNote { display: none !important; }
.cs-shell .cs-smallNote { color: var(--cs-muted); font-size: 12px; line-height: 1.6; }

/* Sidebar: warm charcoal, bone interactions */
.cs-sidebar { flex: 0 0 228px; width: 228px; padding: 26px 18px 18px; border-right: 0; background: var(--cs-ink); color: var(--cs-ink-bone); }
.cs-brand { gap: 10px; min-height: 36px; padding: 0 2px; border-radius: 0; color: var(--cs-ink-bone); }
.cs-brandMark { width: 34px; height: 34px; flex-basis: 34px; border-radius: 50%; background: var(--cs-ink-bone); color: var(--cs-ink); box-shadow: none; }
.cs-brandTitle { color: var(--cs-ink-bone); font-size: 14px; font-weight: 600; letter-spacing: .005em; }
.cs-brandSub { margin-top: 3px; color: var(--cs-ink-muted); font-size: 12px; letter-spacing: .015em; }
.cs-brand:hover .cs-brandTitle { color: var(--cs-ink-bone); }
.cs-newBtn { justify-content: flex-start; min-height: 42px; margin-top: 28px; padding: 10px 15px; border: 0; border-radius: 999px; background: var(--cs-ink-bone); color: var(--cs-ink); font-size: 13.5px; font-weight: 550; box-shadow: none; }
.cs-newBtn::after { margin-left: auto; content: "→"; font-size: 15px; font-weight: 400; }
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
.cs-roleCard, .cs-modelCard, .cs-runCard { border: 1px solid var(--cs-border); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 42%, transparent); box-shadow: none; }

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

/* Detail: stages, master, skill content, right rail */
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
.cs-optionDot { width: 6px; height: 6px; background: var(--cs-tone, var(--cs-muted)); }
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

/* Models */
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
.cs-ruleList { gap: 6px; margin-top: 13px; }
.cs-ruleItem { color: var(--cs-muted); font-size: 12px; line-height: 1.55; }
.cs-inlineLoading { display: flex; align-items: center; gap: 10px; padding: 24px 0; color: var(--cs-muted); font-size: 13px; }
.cs-capSection { margin-top: 34px; }
.cs-capSection .cs-listHead { padding-bottom: 12px; }
.cs-mediaGrid { margin-top: 2px; }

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
  .cs-capGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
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
  .cs-metrics, .cs-capGrid, .cs-formGrid { grid-template-columns: minmax(0, 1fr); }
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
/* DESIGN.md v2 responsive — grids and dark work surfaces */
@media (max-width: 1120px) {
  .cs-commandRow, .cs-overviewColumns, .cs-flowGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-focusCard { min-height: 0; }
  .cs-flowInspector { position: static; }
  .cs-mediaGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-roleGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .cs-sidebar { padding: 12px 15px; background: var(--cs-ink); }
  .cs-newBtn::after { display: none; }
  .cs-scroll { padding: 10px 18px 44px; }
  .cs-topbar { padding: 14px 18px 0; }
  .cs-viewTitle { font-size: 30px; }
  .cs-engineGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-mediaGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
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
  .cs-mediaGrid { grid-template-columns: minmax(0, 1fr); }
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
/* v0.9 — per-Bot model and reasoning summary */
.cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

/* v0.10 — main Bot workspace: approvals, jobs and the MemOS viewer entry */
.cs-shell .cs-mainHero { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 24px; padding: 22px 24px; border-color: color-mix(in srgb, var(--cs-brand) 20%, var(--cs-border)); background: linear-gradient(120deg, var(--cs-surface), color-mix(in srgb, var(--cs-brand-soft) 55%, var(--cs-surface))); }
.cs-shell .cs-mainHeroMain { display: flex; align-items: center; gap: 13px; min-width: 0; }
.cs-shell .cs-mainHeroIcon { display: grid; place-items: center; flex: 0 0 auto; width: 40px; height: 40px; border-radius: 12px; background: var(--cs-brand-soft-strong); color: var(--cs-brand); }
.cs-shell .cs-mainHeroTitle { margin-bottom: 3px; font-family: var(--cs-font-display); font-size: 21px; line-height: 1.35; letter-spacing: -.012em; }
.cs-shell .cs-mainHint { color: var(--cs-muted); font-size: 12.5px; line-height: 1.7; }
.cs-shell .cs-mainHeroMeta { display: flex; flex-wrap: wrap; gap: 6px 14px; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-mainHeroMeta span + span::before { content: '·'; margin-right: 14px; color: var(--cs-border-strong); }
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

/* Initial media Skills — one dark sheet, real generated artifacts. */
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
.cs-filterBar--pills { margin-top: -10px; justify-content: flex-start; }

/* Asset library + attachment tray + publish package */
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

/* v0.2 — context-first CRUD and real A/B Skill evaluation */
.cs-roleTitle { min-width: 0; }
.cs-roleBrief { margin-top: 3px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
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

/* v0.3 — brief → confirm → execution, Agent-authored Skill */
.cs-inlineNotice { display: flex; align-items: center; gap: 10px; margin: 12px 0; padding: 10px 12px; border: 1px solid var(--cs-border); border-left: 2px solid var(--cs-muted); border-radius: 2px; background: color-mix(in srgb, var(--cs-surface) 64%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
.cs-inlineNotice > span { flex: 1; min-width: 0; }
.cs-inlineNotice--warning { border-left-color: var(--cs-warn); color: var(--cs-warn); }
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
.cs-composerInput { display: block; width: 100%; min-height: 132px; padding: 0; border: 0; outline: none; background: transparent; color: var(--cs-text); font-size: 16px; line-height: 1.75; resize: none; }
.cs-composerInput::placeholder { color: var(--cs-muted); opacity: .85; }
.cs-composerInput:focus-visible { outline: none; }
.cs-composerBar { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1px solid var(--cs-border); }
.cs-composerControls { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 18px; min-width: 0; flex: 1; }
.cs-composerField { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cs-composerLabel { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-muted); font-size: 12px; white-space: nowrap; }
.cs-composerSelect { min-height: 32px; max-width: 190px; padding: 4px 26px 4px 8px; border: 1px solid var(--cs-border); border-radius: 2px; background: var(--cs-surface); color: var(--cs-text); font-size: 12.5px; }
.cs-composerSend { min-height: 38px; white-space: nowrap; }
.cs-optionDot { width: 6px; height: 6px; border-radius: 50%; background: var(--cs-tone, var(--cs-muted)); }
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
}
@media (max-width: 860px) {
  .cs-kpiRow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-kpi:nth-child(2) { border-right: 0; }
  .cs-kpi:nth-child(n+3) { border-top: 1px solid var(--cs-border); }
  .cs-overviewFooter { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .cs-assetGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-contentControls { width: 100%; margin-left: 0; }
  .cs-compareGrid, .cs-judgeReasons { grid-template-columns: minmax(0, 1fr); }
  .cs-compareControls { align-items: stretch; flex-direction: column; }
  .cs-roleGrid { grid-template-columns: minmax(0, 1fr); }
  .cs-skillLayout { grid-template-columns: minmax(0, 1fr); }
  .cs-skillList { max-height: 320px; overflow-y: auto; }
  .cs-skillFolder { grid-template-columns: minmax(0, 1fr); }
  .cs-skillTree { min-height: 0; }
  .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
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

/* v0.4 — quiet UI. Copy is kept only where it carries state, action or content. */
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

@media (max-width: 860px) {
  .cs-viewHead { align-items: flex-start; }
  .cs-skillFolder .cs-skillReadonly { min-height: 260px; }
}
@media (max-width: 620px) {
  .cs-briefWho { align-items: flex-start; }
  .cs-engineRow { align-items: flex-start; }
  .cs-skillContentHead { align-items: flex-start; }
}

/* v0.5 — attachments, upload and creation lifecycle. */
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
   v0.6 — warm paper & moss ink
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
  transition: flex-basis .18s ease, width .18s ease, padding .18s ease;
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
.cs-shell .cs-sidebarHead { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cs-shell .cs-sidebarHead .cs-brand { flex: 1 1 auto; min-width: 0; }
.cs-shell .cs-sidebarToggle { display: inline-flex; align-items: center; justify-content: center; gap: 4px; flex: 0 0 auto; min-height: 32px; padding: 0 7px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--cs-ink-muted); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.cs-shell .cs-sidebarToggle:hover { border-color: rgba(236, 236, 226, .1); background: rgba(236, 236, 226, .055); color: var(--cs-ink-bone); }
@media (min-width: 861px) {
  .cs-shell .cs-sidebar--collapsed { flex: 0 0 68px; width: 68px; padding: 24px 10px 18px; overflow-x: hidden; }
  .cs-shell .cs-sidebar--collapsed .cs-sidebarHead { flex-direction: column; gap: 8px; }
  .cs-shell .cs-sidebar--collapsed .cs-brand { flex: 0 0 auto; justify-content: center; padding: 0; }
  .cs-shell .cs-sidebar--collapsed .cs-brandText { display: none; }
  .cs-shell .cs-sidebar--collapsed .cs-nav { margin-top: 24px; }
  .cs-shell .cs-sidebar--collapsed .cs-navItem { position: relative; justify-content: center; gap: 0; padding: 9px 0; }
  .cs-shell .cs-sidebar--collapsed .cs-navLabel { display: none; }
  .cs-shell .cs-sidebar--collapsed .cs-navBadge { position: absolute; top: 3px; right: 1px; min-width: 16px; height: 16px; margin-left: 0; padding: 0 4px; font-size: 9px; }
  .cs-shell .cs-sidebar--collapsed .cs-sidebarToggle { width: 36px; padding: 0; }
  .cs-shell .cs-sidebar--collapsed .cs-sidebarToggleLabel { display: none; }
}
@media (max-width: 860px) {
  .cs-shell .cs-sidebarToggle { display: none; }
}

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
.cs-shell .cs-composerSkill { max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 2px 7px; border: 1px solid color-mix(in srgb, var(--cs-border) 78%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 62%, transparent); color: var(--cs-text); font-size: 11px; line-height: 1.5; }
.cs-shell .cs-composerSkillEmpty { padding-top: 1px; color: var(--cs-muted); font-size: 11px; }
.cs-shell .cs-composerModelPicker { position: relative; display: inline-flex; min-width: 0; max-width: min(320px, calc(100vw - 48px)); }
.cs-shell .cs-composerModelTrigger { display: inline-flex; align-items: center; gap: 5px; height: 36px; min-width: 0; max-width: 100%; padding: 0 8px; border: 0; border-radius: 10px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 13px; font-weight: 400; line-height: 1; cursor: pointer; }
.cs-shell .cs-composerModelTrigger:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
.cs-shell .cs-composerModelTrigger:focus-visible { box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-composerModelTrigger:disabled { opacity: .55; cursor: default; }
.cs-shell .cs-composerModelTriggerIcon, .cs-shell .cs-composerModelChevron, .cs-shell .cs-composerModelChevronRight { display: inline-flex; align-items: center; flex: 0 0 auto; color: var(--cs-muted); }
.cs-shell .cs-composerModelTriggerName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-composerModelTriggerEffort { flex-shrink: 1000; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--cs-muted); }
.cs-shell .cs-composerModelChevron { transition: transform .12s ease; }
.cs-shell .cs-composerModelChevron--open { transform: rotate(180deg); }
.cs-shell .cs-composerModelMenu { position: absolute; left: 0; bottom: calc(100% + 8px); z-index: 45; display: flex; flex-direction: column; gap: 1px; width: min(320px, calc(100vw - 48px)); max-height: min(420px, calc(100vh - 132px)); overflow-y: auto; padding: 5px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-composerModelMenuHead { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; margin-bottom: 2px; padding: 4px 4px 6px; border-bottom: 1px solid var(--cs-border); }
.cs-shell .cs-composerModelMenuBack { display: inline-grid; place-items: center; width: 28px; height: 28px; flex: 0 0 28px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); cursor: pointer; }
.cs-shell .cs-composerModelMenuBack:hover, .cs-shell .cs-composerModelMenuBack:focus-visible { background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); color: var(--cs-text); outline: none; }
.cs-shell .cs-composerModelMenuTitle { color: var(--cs-text); font-size: 12px; font-weight: 600; }
.cs-shell .cs-composerModelMenuRow, .cs-shell .cs-composerModelOption { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 9px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-text); font-family: inherit; font-size: 13px; font-weight: 400; line-height: 1.3; text-align: left; cursor: pointer; }
.cs-shell .cs-composerModelMenuRow:hover:not(:disabled), .cs-shell .cs-composerModelMenuRow:focus-visible, .cs-shell .cs-composerModelOption:hover:not(:disabled), .cs-shell .cs-composerModelOption:focus-visible { background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); outline: none; }
.cs-shell .cs-composerModelMenuRow:disabled, .cs-shell .cs-composerModelOption:disabled { opacity: .55; cursor: default; }
.cs-shell .cs-composerModelMenuLabel { flex: 0 0 auto; color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-composerModelMenuValue { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
.cs-shell .cs-composerModelGroup { display: flex; flex-direction: column; gap: 1px; }
.cs-shell .cs-composerModelGroup + .cs-composerModelGroup { margin-top: 3px; padding-top: 3px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-composerModelGroupLabel { padding: 6px 9px 3px; color: var(--cs-muted); font-size: 11px; font-weight: 600; letter-spacing: .04em; }
.cs-shell .cs-composerModelOptionCheck { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 16px; width: 16px; height: 16px; color: var(--cs-brand); }
.cs-shell .cs-composerModelOptionName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-composerModelMenuHint { display: flex; align-items: center; gap: 6px; padding: 8px 9px; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; }
.cs-shell .cs-composerModelMenuBotDefault { justify-content: space-between; flex-wrap: wrap; margin-top: 3px; padding-top: 8px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-composerModelMenuReset { padding: 2px 5px; border: 0; border-radius: 6px; background: transparent; color: var(--cs-brand); font-family: inherit; font-size: 11.5px; cursor: pointer; white-space: nowrap; }
.cs-shell .cs-composerModelMenuReset:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-brand) 8%, transparent); }
.cs-shell .cs-composerModelMenuReset:focus-visible { box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-composerModelMenuReset:disabled { opacity: .55; cursor: default; }
.cs-shell .cs-composerModelMenuError { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; padding: 7px 8px; border-radius: 8px; background: color-mix(in srgb, var(--cs-warn) 8%, var(--cs-surface)); color: var(--cs-warn); font-size: 11.5px; line-height: 1.5; }
.cs-shell .cs-attachBtn { display: inline-flex; align-items: center; justify-content: center; align-self: flex-end; gap: 6px; height: 36px; min-height: 36px; padding: 0 12px; border: 1px solid var(--cs-border); border-radius: 10px; background: transparent; color: var(--cs-text); font-size: 12.5px; font-weight: 500; white-space: nowrap; }
.cs-shell .cs-attachBtn:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 28%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 7%, var(--cs-surface)); color: var(--cs-brand); }
.cs-shell .cs-attachBtn:disabled { opacity: .42; cursor: not-allowed; }
.cs-shell .cs-attachBtn.cs-iconAction { width: 36px; padding: 0; }
.cs-shell .cs-composerActions { display: flex; align-items: center; justify-content: flex-end; flex: 0 0 auto; flex-wrap: wrap; gap: 6px; }
.cs-shell .cs-draftSave { min-height: 40px; border-color: transparent; background: transparent; color: var(--cs-muted); box-shadow: none; font-weight: 500; }
.cs-shell .cs-draftSave:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 58%, transparent); color: var(--cs-text); }
.cs-shell .cs-composerSend { min-height: 40px; padding: 0 18px; font-size: 13px; font-weight: 600; }
.cs-shell .cs-inlineNotice { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 14px 0; padding: 10px 14px; border: 1px solid var(--cs-border); border-left: 3px solid var(--cs-muted); border-radius: 10px; background: color-mix(in srgb, var(--cs-surface) 70%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.55; }
.cs-shell .cs-inlineNotice > svg { flex: 0 0 15px; }
.cs-shell .cs-inlineNotice > span { flex: 1 1 220px; min-width: 0; }
.cs-shell .cs-inlineNotice > .cs-btn { flex: 0 0 auto; }
.cs-shell .cs-inlineNotice--neutral { border-left-color: var(--cs-muted); }
.cs-shell .cs-inlineNotice--info { border-left-color: var(--cs-blue); }
.cs-shell .cs-inlineNotice--info > svg { color: var(--cs-blue); }
.cs-shell .cs-inlineNotice--success { border-color: color-mix(in srgb, var(--cs-success) 20%, var(--cs-border)); border-left-color: var(--cs-success); background: color-mix(in srgb, var(--cs-success) 4%, var(--cs-surface)); }
.cs-shell .cs-inlineNotice--success > svg { color: var(--cs-success); }
.cs-shell .cs-inlineNotice--warning { border-color: color-mix(in srgb, var(--cs-warn) 22%, var(--cs-border)); border-left-color: var(--cs-warn); background: color-mix(in srgb, var(--cs-warn) 5%, var(--cs-surface)); color: var(--cs-warn); }
.cs-shell .cs-inlineNotice--error { border-color: color-mix(in srgb, var(--cs-error) 26%, var(--cs-border)); border-left-color: var(--cs-error); background: color-mix(in srgb, var(--cs-error) 5%, var(--cs-surface)); color: var(--cs-error); }
.cs-shell .cs-inlineNotice--strong { padding: 12px 14px; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent); font-weight: 550; }
.cs-shell .cs-inlineNotice--quiet { display: inline-flex; align-items: center; gap: 6px; flex-wrap: nowrap; max-width: 100%; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; color: var(--cs-muted); font-size: 11.5px; font-weight: 450; line-height: 1.5; }
.cs-shell .cs-inlineNotice--quiet > svg { flex: 0 0 13px; width: 13px; height: 13px; }
.cs-shell .cs-inlineNotice--quiet > span { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-inlineNotice--quiet.cs-inlineNotice--success { color: var(--cs-success); }
.cs-shell .cs-inlineNotice--quiet.cs-inlineNotice--warning { color: var(--cs-warn); }
.cs-shell .cs-inlineNotice--quiet.cs-inlineNotice--error { color: var(--cs-error); }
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
.cs-shell .cs-sessionMeta > span + span::before { margin-right: 8px; color: color-mix(in srgb, var(--cs-muted) 52%, transparent); content: "·"; }
.cs-shell .cs-sessionActions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; flex: 0 0 auto; gap: 4px; max-width: 480px; }
.cs-shell .cs-sessionActions .cs-btn--sm { min-height: 32px; padding: 0 11px; border-radius: 8px; font-size: 12px; }
.cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger) { border-color: transparent; background: transparent; color: var(--cs-muted); }
.cs-shell .cs-sessionActions .cs-btn:not(.cs-btn--primary):not(.cs-btn--danger):hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-iconButton.cs-sessionIconBtn { width: 30px; height: 30px; flex: 0 0 30px; border: 1px solid transparent; border-radius: 8px; color: var(--cs-muted); }
.cs-shell .cs-iconButton.cs-sessionIconBtn:hover:not(:disabled) { border-color: var(--cs-border); background: var(--cs-surface); color: var(--cs-text); }
.cs-shell .cs-iconButton.cs-sessionIconBtn:disabled { opacity: .32; }
.cs-shell .cs-recordEmpty { margin-top: 0; padding: 22px 16px; border: 1px dashed var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-surface) 40%, transparent); color: var(--cs-muted); font-size: 12.5px; line-height: 1.6; text-align: center; }

/* Bot cards */
.cs-shell .cs-page.cs-rolesPage { max-width: 1120px; }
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
.cs-shell .cs-toast--success { border-color: color-mix(in srgb, var(--cs-success) 52%, var(--cs-ink-border)); }
.cs-shell .cs-toast--error { border-color: color-mix(in srgb, var(--cs-error) 62%, var(--cs-ink-border)); }
.cs-shell .cs-toast--warning { border-color: color-mix(in srgb, var(--cs-warn) 62%, var(--cs-ink-border)); }
.cs-shell .cs-toast--neutral { border-color: var(--cs-ink-border); }
.cs-shell .cs-toast--success .cs-toastIcon { color: #b9dcc6; }
.cs-shell .cs-toast--error .cs-toastIcon { color: #f2c6bd; }
.cs-shell .cs-toast--warning .cs-toastIcon { color: #f0d6b4; }
.cs-shell .cs-toastBody { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.cs-shell .cs-loadingTitle { color: var(--cs-text); font-size: 15px; font-weight: 550; }
.cs-shell .cs-loadingText { color: var(--cs-muted); font-size: 12.5px; }

/* v0.7 — reusable UI kit glue: semantic variants layered on the v0.6 primitives. */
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
/* v0.9 — per-Bot model and reasoning summary */
.cs-shell .cs-roleModel { margin-top: 4px; overflow: hidden; color: var(--cs-muted); font-size: 11.5px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }

/* v0.13 — conversation-first 创作 workspace: full-height stream, on-demand workbench, typed replies */
.cs-shell.cs-shell--create .cs-scroll { display: flex; flex-direction: column; padding: 0; overflow: hidden; }
.cs-shell .cs-page.cs-createPage { display: flex; flex: 1 1 auto; flex-direction: column; width: 100%; height: auto; max-width: none; min-height: 0; margin: 0; padding: 0; overflow: hidden; }
.cs-shell .cs-createTop { position: relative; z-index: 4; display: flex; flex: 0 0 auto; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 9px 24px; padding: 16px 32px 12px; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 55%, transparent); }
.cs-shell .cs-createHeading { display: contents; }
.cs-shell .cs-createTitleRow { order: 1; display: flex; flex: 1 1 auto; align-items: center; gap: 10px; min-width: 0; }
.cs-shell .cs-createEyebrow { flex: 0 0 auto; padding: 2px 8px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 11px; font-weight: 600; line-height: 1.5; letter-spacing: .08em; white-space: nowrap; }
.cs-shell .cs-createTitle { min-width: 0; margin: 0; overflow: hidden; color: var(--cs-text); font-family: var(--cs-font-display); font-size: 24px; font-weight: 400; line-height: 1.3; letter-spacing: -.015em; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-createContext { order: 3; display: flex; flex: 1 0 100%; flex-wrap: wrap; align-items: center; gap: 6px; width: auto; max-width: 100%; min-width: 0; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--cs-muted); font-size: 13px; line-height: 1.5; }
.cs-shell .cs-createContext > * { display: flex; align-items: center; gap: 6px; min-width: 0; height: 32px; padding: 0 9px; border: 1px solid color-mix(in srgb, var(--cs-border) 85%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface) 62%, transparent); transition: border-color .16s ease, background .16s ease; }
.cs-shell .cs-createContext > *:hover { border-color: color-mix(in srgb, var(--cs-brand) 22%, var(--cs-border)); background: color-mix(in srgb, var(--cs-surface) 86%, transparent); }
.cs-shell .cs-createContext > * > svg { flex: 0 0 auto; color: var(--cs-muted); }
.cs-shell .cs-createContext .cs-botPicker { gap: 6px; }
.cs-shell .cs-createContext .cs-workLocation { gap: 0; }
.cs-shell .cs-createContext .cs-workLocationTrigger { height: 30px; min-height: 30px; padding: 0; border: 0; border-radius: 0; background: transparent; font-size: 13px; gap: 5px; }
.cs-shell .cs-createContext .cs-workLocationTrigger:hover:not(:disabled) { background: transparent; }
.cs-shell .cs-createContext .cs-workLocationTriggerText { color: var(--cs-text); font-size: 13px; font-weight: 600; }
.cs-shell .cs-createContext .cs-workLocationTriggerHost { color: var(--cs-muted); font-weight: 500; }
.cs-shell .cs-createContext .cs-botPickerLabel { color: var(--cs-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .06em; }
.cs-shell .cs-createContext .cs-botSelect { width: auto; min-width: 0; max-width: 220px; height: 30px; min-height: 30px; padding: 2px 20px 2px 0; border-color: transparent; border-radius: 0; background-color: transparent; color: var(--cs-text); font-size: 13px; font-weight: 600; box-shadow: none; }
.cs-shell .cs-createContext .cs-botSelect:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
.cs-shell .cs-createContext .cs-botSelect:focus-visible { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-createContext .cs-botSelect:disabled { -webkit-appearance: none; appearance: none; padding-right: 0; border-color: transparent; background-color: transparent; color: var(--cs-text); opacity: 1; cursor: default; }
.cs-shell .cs-contextGroup { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cs-shell .cs-contextLabel { flex: 0 0 auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .06em; }
.cs-shell .cs-contextSkills { align-items: center; }
.cs-shell .cs-contextSkillDetails { position: relative; }
.cs-shell .cs-contextSkillSummary { display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 2px 7px 2px 8px; border: 1px solid color-mix(in srgb, var(--cs-border) 78%, transparent); border-radius: 999px; background: color-mix(in srgb, var(--cs-surface2) 62%, transparent); color: var(--cs-text); font-size: 12.5px; line-height: 1.4; cursor: pointer; list-style: none; }
.cs-shell .cs-contextSkillSummary::-webkit-details-marker { display: none; }
.cs-shell .cs-contextSkillSummary:hover { border-color: var(--cs-border-strong); background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
.cs-shell .cs-contextSkillSummary:focus-visible { box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-contextSkillCount { white-space: nowrap; }
.cs-shell .cs-contextSkillChevron { display: inline-flex; align-items: center; color: var(--cs-muted); transition: transform .12s ease; }
.cs-shell .cs-contextSkillDetails[open] .cs-contextSkillChevron { transform: rotate(180deg); }
.cs-shell .cs-contextSkillPanel { position: absolute; top: calc(100% + 8px); left: 0; z-index: 60; width: min(360px, calc(100vw - 48px)); max-height: min(360px, calc(100vh - 140px)); overflow-y: auto; padding: 10px; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-overlay); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-contextSkillList { display: flex; flex-direction: column; gap: 9px; margin: 0; padding: 0; list-style: none; }
.cs-shell .cs-contextSkillItem { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; }
.cs-shell .cs-contextSkillDesc { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
.cs-shell .cs-createContext .cs-composerModelTrigger { height: 30px; padding: 0; border-radius: 0; font-size: 13px; font-weight: 600; }
.cs-shell .cs-createContext .cs-composerModelTriggerIcon > svg { display: none; }
.cs-shell .cs-createContext .cs-composerModelTriggerEffort { padding: 1px 5px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10.5px; font-weight: 600; }
.cs-shell .cs-createContext .cs-contextSkillSummary { height: 30px; min-height: 30px; padding: 0 2px; border-color: transparent; border-radius: 0; background: transparent; color: var(--cs-text); font-size: 13px; font-weight: 600; }
.cs-shell .cs-createContext .cs-composerModelTrigger:disabled { color: var(--cs-text); opacity: 1; cursor: default; }
.cs-shell .cs-createContext .cs-composerModelTrigger:disabled .cs-composerModelChevron { display: none; }
.cs-shell .cs-createContext .cs-composerModelMenu { top: calc(100% + 8px); bottom: auto; }
.cs-shell .cs-createTopActions { order: 2; display: flex; flex: 0 0 auto; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 2px; }
.cs-shell .cs-createTopActions .cs-iconButton { width: 32px; height: 32px; border-radius: 9px; }
.cs-shell .cs-topCount { display: inline-grid; place-items: center; min-width: 18px; height: 18px; margin-left: 6px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--cs-warn) 15%, transparent); color: var(--cs-warn); font-size: 10.5px; font-weight: 650; line-height: 1; font-variant-numeric: tabular-nums; }
/* v0.14 — multiple main Bot conversations: switcher and lifecycle panel */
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
.cs-shell .cs-mainChatLog { display: block; flex: 1 1 auto; min-height: 0; max-height: none; padding: 24px 32px 16px; overflow-x: hidden; overflow-y: auto; border: 0; border-radius: 0; background: transparent; box-shadow: none; scrollbar-gutter: stable both-edges; }
.cs-shell .cs-chatStream { display: flex; flex-direction: column; gap: 24px; width: 100%; max-width: var(--cs-chat-rail); margin: 0 auto; }
.cs-shell .cs-mainChatLog--status { flex: 0 0 auto; max-width: none; min-height: 0; padding: 0 calc(32px + var(--cs-chat-scrollbar)); overflow: visible; scrollbar-gutter: auto; }
.cs-shell .cs-mainChatLog--status .cs-chatStream { gap: 12px; }
.cs-shell .cs-mainChatState { display: flex; align-items: center; gap: 7px; color: var(--cs-muted); font-size: 12.5px; line-height: 1.5; }
.cs-shell .cs-mainChatOlder { display: flex; justify-content: center; }
.cs-shell .cs-chatMsg { display: flex; flex-direction: column; gap: 8px; min-width: 0; max-width: 100%; }
.cs-shell .cs-chatMsg--assistant { align-self: flex-start; align-items: flex-start; width: 100%; max-width: var(--cs-chat-rail); }
.cs-shell .cs-chatMsg--user { align-self: flex-end; align-items: flex-end; max-width: min(76%, 760px); }
.cs-shell .cs-chatMeta { display: flex; align-items: center; gap: 8px; min-height: 24px; padding: 0 2px; }
.cs-shell .cs-chatAvatar { display: inline-grid; flex: 0 0 24px; place-items: center; width: 24px; height: 24px; border: 1px solid color-mix(in srgb, var(--cs-brand) 18%, transparent); border-radius: 50%; background: var(--cs-brand-soft-strong); color: var(--cs-brand); }
.cs-shell .cs-chatAuthor { color: var(--cs-muted); font-size: 12px; font-weight: 600; line-height: 1; letter-spacing: .02em; }
.cs-shell .cs-chatBubble { min-width: 0; overflow-wrap: anywhere; font-size: 15px; line-height: 1.78; }
.cs-shell .cs-chatMsg--assistant .cs-chatBubble { width: 100%; padding: 0 4px 0 34px; border: 0; border-radius: 0; background: transparent; box-shadow: none; }
.cs-shell .cs-chatMsg--user .cs-chatBubble { padding: 11px 16px; border: 1px solid color-mix(in srgb, var(--cs-brand) 16%, transparent); border-radius: 16px 16px 4px 16px; background: var(--cs-brand-soft-strong); }
.cs-shell .cs-chatFiles { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px; margin-top: 10px; }
.cs-shell .cs-chatImage { display: inline-block; max-width: min(100%, 360px); overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); }
.cs-shell .cs-chatImage img { display: block; width: auto; max-width: 100%; max-height: 320px; object-fit: contain; }
.cs-shell .cs-taskPanel { display: flex; flex: 0 0 auto; flex-direction: column; gap: 10px; width: 100%; min-width: 0; }
.cs-shell .cs-taskEntryMeta { padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--cs-muted) 10%, transparent); color: var(--cs-muted); font-size: 11px; font-weight: 600; line-height: 1.5; letter-spacing: .02em; }
.cs-shell .cs-taskEntryMeta--success { background: color-mix(in srgb, var(--cs-success) 12%, transparent); color: var(--cs-success); }
.cs-shell .cs-taskEntryMeta--warning { background: color-mix(in srgb, var(--cs-warn) 12%, transparent); color: var(--cs-warn); }
.cs-shell .cs-taskEntryMeta--danger { background: color-mix(in srgb, var(--cs-error) 12%, transparent); color: var(--cs-error); }
.cs-shell .cs-taskPanelTitle { color: var(--cs-muted); font-family: var(--cs-font-ui); font-size: 11.5px; font-weight: 600; line-height: 1.3; letter-spacing: .04em; white-space: nowrap; }
.cs-shell .cs-taskList { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.cs-shell .cs-taskCard { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 11px 16px; border: 1px solid var(--cs-border); border-radius: 14px; background: color-mix(in srgb, var(--cs-surface) 88%, transparent); box-shadow: var(--cs-shadow-soft); }
.cs-shell .cs-taskTop { display: flex; flex-direction: column; align-items: stretch; gap: 8px; min-width: 0; }
.cs-shell .cs-taskHeading { display: flex; flex: 1 1 auto; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; min-width: 0; }
.cs-shell .cs-taskTitle { display: block; margin: 0; min-width: 0; overflow: hidden; color: var(--cs-text); font-size: 14px; font-weight: 600; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-drawerBody .cs-taskCard { gap: 14px; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; }
.cs-shell .cs-drawerBody .cs-taskTop { gap: 10px; }
.cs-shell .cs-drawerBody .cs-taskHeading { align-items: center; }
.cs-shell .cs-drawerBody .cs-taskPanelTitle { font-size: 12px; letter-spacing: .05em; }
.cs-shell .cs-drawerBody .cs-taskTitle { overflow: visible; font-family: var(--cs-font-display); font-size: 20px; font-weight: 400; line-height: 1.4; letter-spacing: -.01em; text-overflow: clip; white-space: normal; overflow-wrap: anywhere; }
.cs-shell .cs-drawerBody .cs-deliverables { padding-top: 14px; }
.cs-shell .cs-drawerBody .cs-taskPanel { flex: 1 1 auto; min-height: 0; }
.cs-shell .cs-drawerBody .cs-taskList { flex: 1 1 auto; min-height: 0; }
.cs-shell .cs-drawerBody .cs-taskCard--deliverablesOpen { flex: 1 1 auto; min-height: 0; }
.cs-shell .cs-drawerBody .cs-taskCard--deliverablesOpen .cs-deliverables { flex: 1 1 auto; min-height: 0; }
.cs-shell .cs-drawerBody .cs-taskCard--deliverablesOpen .cs-deliverablesBody { flex: 1 1 auto; min-height: 0; max-height: none; }
.cs-shell .cs-taskControls { display: flex; flex: 0 0 auto; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
.cs-shell .cs-taskActions { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.cs-shell .cs-taskActions .cs-btn { min-height: 32px; padding: 0 9px; font-size: 12px; }
.cs-shell .cs-taskWaitingText { color: var(--cs-muted); font-size: 12px; }
.cs-shell .cs-deliverables { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding-top: 12px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-deliverablesToggle { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 28px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--cs-text); font: inherit; text-align: left; cursor: pointer; }
.cs-shell .cs-deliverablesToggle:hover { color: var(--cs-brand); }
.cs-shell .cs-deliverablesToggle:focus-visible { box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-deliverablesSummary { display: flex; align-items: center; gap: 7px; min-width: 0; }
.cs-shell .cs-deliverablesChevron { display: inline-flex; align-items: center; color: var(--cs-muted); transition: transform .12s ease; }
.cs-shell .cs-deliverablesChevron--open { transform: rotate(180deg); }
.cs-shell .cs-deliverablesBody { display: flex; flex-direction: column; gap: 10px; min-width: 0; max-height: min(300px, 34vh); overflow-y: auto; overscroll-behavior: contain; padding-right: 4px; }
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
.cs-shell .cs-botPicker { display: flex; align-items: center; gap: 7px; min-width: 0; }
.cs-shell .cs-botPickerLabel { color: var(--cs-muted); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.cs-shell .cs-botSelect { width: auto; min-width: 148px; max-width: 240px; height: 36px; padding: 5px 28px 5px 10px; border-radius: 10px; background: transparent; font-size: 13px; }
.cs-shell .cs-botSelect--missing { border-color: color-mix(in srgb, var(--cs-warn) 62%, var(--cs-border)); }
.cs-shell .cs-botPrompt { margin: 0 0 9px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-shell .cs-botPrompt .cs-inlineError { margin: 0; }
.cs-shell .cs-chatComposer { flex: 0 0 auto; width: calc(100% - 64px - 2 * var(--cs-chat-scrollbar)); max-width: var(--cs-chat-rail); margin: 0 auto 20px; padding: 14px 18px 12px; }
.cs-shell .cs-mainChat--empty .cs-chatComposer { margin-top: 0; margin-bottom: 0; }
.cs-shell .cs-chatComposer .cs-composerInput { min-height: 58px; max-height: 200px; overflow-y: auto; resize: none; }
.cs-shell .cs-chatComposer--start .cs-composerInput { min-height: 132px; font-size: 17px; }
/* v0.27 — start-with-a-Bot empty state */
.cs-shell .cs-mainChat--empty.cs-mainChat--start { justify-content: flex-start; overflow-y: auto; padding: 12px 0 28px; }
.cs-shell .cs-startHero { display: flex; flex-direction: column; align-items: center; flex: 0 0 auto; width: calc(100% - 64px - 2 * var(--cs-chat-scrollbar)); max-width: var(--cs-chat-rail); margin: 0 auto 22px; text-align: center; }
.cs-shell .cs-mainChat--start > .cs-startHero { margin-top: auto; }
.cs-shell .cs-mainChat--start > .cs-chatComposer { margin-bottom: auto; }
.cs-shell .cs-startHeroEyebrow { display: block; color: var(--cs-brand); font-size: 11.5px; font-weight: 650; letter-spacing: .12em; line-height: 1.4; }
.cs-shell .cs-startHeroTitle { margin: 8px 0 0; color: var(--cs-text); font-family: var(--cs-font-display); font-size: clamp(26px, 2.4vw, 34px); font-weight: 400; line-height: 1.22; letter-spacing: -.02em; }
.cs-shell .cs-startHeroText { max-width: 620px; margin: 10px 0 0; color: var(--cs-muted); font-size: 13px; line-height: 1.75; }
.cs-shell .cs-startBotGrid { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; width: 100%; margin: 24px 0 0; padding: 0; list-style: none; text-align: left; }
.cs-shell .cs-startBotGrid > li { flex: 1 1 calc((100% - 20px) / 3); max-width: calc((100% - 20px) / 3); min-width: 0; }
.cs-shell .cs-startBotCard { display: flex; align-items: flex-start; gap: 12px; width: 100%; height: 100%; min-height: 112px; padding: 14px; border: 1px solid var(--cs-border); border-radius: 14px; background: color-mix(in srgb, var(--cs-surface) 86%, transparent); color: var(--cs-text); font: inherit; text-align: left; cursor: pointer; transition: border-color .16s, background .16s, box-shadow .16s, transform .16s; }
.cs-shell .cs-startBotCard:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 34%, var(--cs-border)); background: color-mix(in srgb, var(--cs-brand) 4%, var(--cs-surface)); box-shadow: 0 2px 3px rgba(23, 30, 24, .03), 0 18px 32px -26px rgba(23, 30, 24, .32); transform: translateY(-1px); }
.cs-shell .cs-startBotCard:focus-visible { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-startBotCard:disabled { cursor: not-allowed; opacity: .55; transform: none; }
.cs-shell .cs-startBotCard .cs-avatar { flex: 0 0 auto; }
.cs-shell .cs-startBotCopy { display: flex; flex: 1 1 auto; flex-direction: column; gap: 3px; min-width: 0; }
.cs-shell .cs-startBotName { color: var(--cs-text); font-size: 14px; font-weight: 600; line-height: 1.45; }
.cs-shell .cs-startBotDesc { display: -webkit-box; overflow: hidden; color: var(--cs-muted); font-size: 12px; line-height: 1.6; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.cs-shell .cs-startBotChevron { display: inline-flex; flex: 0 0 auto; margin-top: 3px; color: var(--cs-border-strong); transition: color .16s, transform .16s; }
.cs-shell .cs-startBotCard:hover:not(:disabled) .cs-startBotChevron { color: var(--cs-brand); transform: translateX(2px); }
.cs-shell .cs-startHeroTop { display: flex; align-items: flex-start; gap: 16px; width: 100%; text-align: left; }
.cs-shell .cs-startHeroAvatar { display: inline-flex; flex: 0 0 auto; padding-top: 2px; }
.cs-shell .cs-startHeroCopy { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
.cs-shell .cs-startHeroHead { display: flex; align-items: center; justify-content: flex-start; gap: 10px 20px; flex-wrap: wrap; }
.cs-shell .cs-startHeroHead .cs-startHeroTitle { flex: 0 1 auto; min-width: 0; margin-top: 0; font-size: clamp(24px, 2vw, 30px); }
.cs-shell .cs-startHeroHead .cs-btn { flex: 0 0 auto; }
.cs-shell .cs-startHeroCopy .cs-startHeroText { margin-top: 8px; }
.cs-shell .cs-startHeroNote { display: flex; align-items: flex-start; gap: 6px; margin: 10px 0 0; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-shell .cs-startHeroNote > svg { flex: 0 0 auto; margin-top: 1px; color: var(--cs-brand); }
.cs-shell .cs-chatComposer .cs-composerBar { align-items: center; gap: 10px 14px; margin-top: 8px; padding-top: 10px; }
.cs-shell .cs-chatComposer .cs-composerControls { flex: 1 1 auto; align-items: center; flex-wrap: wrap; gap: 8px 10px; }
.cs-shell .cs-chatComposer .cs-composerActions { gap: 4px; }
.cs-shell .cs-chatComposer .cs-draftSave { min-height: 36px; padding: 0 10px; }
.cs-shell .cs-chatComposer .cs-draftSave.cs-iconAction { width: 36px; padding: 0; }
.cs-shell .cs-chatComposer .cs-composerSend { min-height: 40px; padding: 0 18px; }
.cs-shell .cs-iconButton { position: relative; }
.cs-shell .cs-iconButtonBadge { position: absolute; top: -5px; right: -5px; display: inline-grid; place-items: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px; background: var(--cs-brand); color: var(--cs-on-brand); font-size: 10px; font-weight: 700; line-height: 1; box-shadow: 0 0 0 2px var(--cs-surface); pointer-events: none; }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop, .cs-shell .cs-composerActions .cs-iconButton.cs-composerAbandon { width: 36px; height: 36px; flex: 0 0 36px; padding: 0; border: 1px solid var(--cs-border); border-radius: 999px; background: transparent; color: var(--cs-muted); }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop:hover:not(:disabled), .cs-shell .cs-composerActions .cs-iconButton.cs-composerAbandon:hover:not(:disabled) { border-color: color-mix(in srgb, var(--cs-brand) 34%, var(--cs-border)); background: var(--cs-brand-soft); color: var(--cs-brand); }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop > svg { fill: currentColor; stroke: none; }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop--primary { width: 40px; height: 40px; flex-basis: 40px; border-color: transparent; background: var(--cs-brand); color: var(--cs-on-brand); box-shadow: 0 8px 20px -12px color-mix(in srgb, var(--cs-brand) 74%, transparent); }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop--primary:hover:not(:disabled) { border-color: #1d3829; background: #1d3829; color: var(--cs-on-brand); box-shadow: 0 10px 24px -14px color-mix(in srgb, var(--cs-brand) 82%, transparent); }
.cs-shell .cs-composerActions .cs-iconButton.cs-composerStop:disabled, .cs-shell .cs-composerActions .cs-iconButton.cs-composerAbandon:disabled { opacity: .4; cursor: not-allowed; }
.cs-shell .cs-waitingStrip { flex: 0 0 auto; width: calc(100% - 64px - 2 * var(--cs-chat-scrollbar)); max-width: var(--cs-chat-rail); margin: 0 auto 10px; }

/* Workbench sheet — hidden until asked for; never shrinks the conversation column */
.cs-shell .cs-drawerBackdrop { position: fixed; inset: 0; z-index: 1000; display: flex; justify-content: flex-end; background: color-mix(in srgb, var(--cs-text) 26%, transparent); animation: cs-fade .16s ease-out; }
.cs-shell .cs-drawer { display: flex; flex-direction: column; width: min(460px, 100%); height: 100%; max-height: 100%; overflow: hidden; border-left: 1px solid var(--cs-border); background: var(--cs-overlay); color: var(--cs-text); box-shadow: -24px 0 64px -32px color-mix(in srgb, var(--cs-text) 34%, transparent); outline: none; animation: cs-drawerIn .2s ease-out; }
.cs-shell .cs-drawerHead { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 20px 12px; }
.cs-shell .cs-drawerTitle { font-family: var(--cs-font-display); font-size: 22px; font-weight: 400; line-height: 1.25; letter-spacing: -.01em; }
.cs-shell .cs-drawerBody { display: flex; flex: 1 1 auto; flex-direction: column; gap: 14px; min-height: 0; padding: 4px 20px 18px; overflow-y: auto; }
.cs-shell .cs-drawerBody .cs-briefTabs { margin-bottom: 0; }
.cs-shell .cs-drawerBody .cs-briefTab { padding: 5px 11px; font-size: 12px; }
.cs-shell .cs-drawerFoot { display: flex; flex: 0 0 auto; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px 16px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-taskDrawerFoot { display: flex; flex-direction: column; gap: 8px; width: 100%; min-width: 0; }
.cs-shell .cs-taskDrawerFoot .cs-remoteTaskExtras { width: 100%; margin-top: 0; align-items: stretch; gap: 8px; }
.cs-shell .cs-taskDrawerFoot .cs-remoteTaskExtras > .cs-btn { align-self: flex-start; }

.cs-shell .cs-workbenchMemory { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
.cs-shell .cs-workbenchMemoryTitle { color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .06em; }
.cs-shell .cs-workbenchMemory .cs-linkBtn { font-size: 12px; }

/* Markdown replies: headings, paragraphs, lists, quotes, tables, code and links (React elements, no HTML injection) */
.cs-shell .cs-md { color: var(--cs-text); font-size: 15px; line-height: 1.8; overflow-wrap: anywhere; }
.cs-shell .cs-md > :first-child { margin-top: 0; }
.cs-shell .cs-md > :last-child { margin-bottom: 0; }
.cs-shell .cs-md p { margin: 0 0 12px; white-space: pre-wrap; line-height: 1.8; }
.cs-shell .cs-md h2, .cs-shell .cs-md h3, .cs-shell .cs-md h4, .cs-shell .cs-md h5, .cs-shell .cs-md h6 { margin: 22px 0 10px; font-family: var(--cs-font-display); font-weight: 500; line-height: 1.3; letter-spacing: -.015em; color: var(--cs-text); }
.cs-shell .cs-md h2 { padding-bottom: 6px; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 70%, transparent); font-size: 24px; }
.cs-shell .cs-md h3 { font-size: 20px; }
.cs-shell .cs-md h4 { font-size: 17px; }
.cs-shell .cs-md h5, .cs-shell .cs-md h6 { font-size: 15px; }
.cs-shell .cs-md strong { font-weight: 650; }
.cs-shell .cs-md em { font-style: italic; }
.cs-shell .cs-md del { color: var(--cs-muted); }
.cs-shell .cs-md a, .cs-shell .cs-md .cs-mdLink { color: var(--cs-brand); font-weight: 500; text-decoration: underline; text-decoration-thickness: 1px; text-decoration-color: color-mix(in srgb, var(--cs-brand) 45%, transparent); text-underline-offset: 3px; overflow-wrap: anywhere; }
.cs-shell .cs-md a:hover, .cs-shell .cs-md .cs-mdLink:hover { color: color-mix(in srgb, var(--cs-brand) 82%, var(--cs-text)); text-decoration-color: var(--cs-brand); }
.cs-shell .cs-mdLinkText { color: var(--cs-muted); }
.cs-shell .cs-mdImageFallback { color: var(--cs-muted); }
.cs-shell .cs-md ul, .cs-shell .cs-md ol { margin: 10px 0; padding-left: 1.5em; }
.cs-shell .cs-md li { margin: 5px 0; white-space: pre-wrap; line-height: 1.75; }
.cs-shell .cs-md li > ul, .cs-shell .cs-md li > ol { margin: 6px 0; }
.cs-shell .cs-md li::marker { color: var(--cs-muted); }
.cs-shell .cs-md li.cs-mdTask { display: flex; align-items: flex-start; gap: 8px; margin-left: -1.15em; list-style: none; }
.cs-shell .cs-mdCheck { display: inline-block; flex: 0 0 14px; width: 14px; height: 14px; margin-top: .38em; border: 1px solid var(--cs-border-strong); border-radius: 4px; background: var(--cs-surface); }
.cs-shell .cs-mdTask[data-checked="true"] .cs-mdCheck { border-color: var(--cs-brand); background: var(--cs-brand); }
.cs-shell .cs-mdCheck::after { display: block; width: 100%; height: 100%; color: var(--cs-on-brand); font-size: 10px; line-height: 12px; text-align: center; content: ""; }
.cs-shell .cs-mdTask[data-checked="true"] .cs-mdCheck::after { content: "✓"; }
.cs-shell .cs-md code { padding: .14em .38em; border: 1px solid var(--cs-border); border-radius: 6px; background: color-mix(in srgb, var(--cs-bg) 44%, var(--cs-surface)); font-family: "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .88em; }
.cs-shell .cs-md .cs-mdCode { margin: 14px 0; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: color-mix(in srgb, var(--cs-text) 4%, var(--cs-surface)); }
.cs-shell .cs-mdCodeLang { padding: 7px 14px; border-bottom: 1px solid var(--cs-border); color: var(--cs-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .07em; text-transform: uppercase; }
.cs-shell .cs-mdCode pre { margin: 0; padding: 14px 16px; overflow-x: auto; background: transparent; }
.cs-shell .cs-mdCode pre code { padding: 0; border: 0; border-radius: 0; background: transparent; font-size: 12.5px; line-height: 1.7; white-space: pre; }
.cs-shell .cs-md blockquote { margin: 12px 0; padding: 8px 14px; border-left: 3px solid color-mix(in srgb, var(--cs-brand) 55%, var(--cs-border)); border-radius: 0 10px 10px 0; background: color-mix(in srgb, var(--cs-brand) 4%, var(--cs-surface)); color: var(--cs-muted); }
.cs-shell .cs-md blockquote p { margin-bottom: 8px; }
.cs-shell .cs-md hr { margin: 20px 0; border: 0; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-mdFigure { max-width: 100%; margin: 16px 0; }
.cs-shell .cs-mdFigureLink, .cs-shell .cs-mdImageWrap > a { text-decoration: none; }
.cs-shell .cs-mdFigureLink:hover, .cs-shell .cs-mdImageWrap > a:hover { text-decoration: none; }
.cs-shell .cs-mdFigureLink { display: block; max-width: 100%; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); }
.cs-shell .cs-mdFigure img { display: block; width: 100%; max-height: min(520px, 70vh); object-fit: contain; }
.cs-shell .cs-mdFigure figcaption { margin-top: 6px; color: var(--cs-muted); font-size: 12px; line-height: 1.5; }
.cs-shell .cs-mdImageWrap { display: inline-block; max-width: 100%; vertical-align: middle; }
.cs-shell .cs-mdImageWrap > a { display: inline-block; max-width: 100%; overflow: hidden; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface); }
.cs-shell .cs-mdImageWrap img { display: block; width: auto; max-width: 100%; max-height: min(360px, 60vh); object-fit: contain; }
.cs-shell .cs-mdTableWrap { max-width: 100%; margin: 14px 0; overflow-x: auto; border: 1px solid var(--cs-border); border-radius: 12px; background: var(--cs-surface); }
.cs-shell .cs-md table { width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.65; }
.cs-shell .cs-md th, .cs-shell .cs-md td { padding: 9px 12px; border-bottom: 1px solid var(--cs-border); text-align: left; vertical-align: top; }
.cs-shell .cs-md th { background: color-mix(in srgb, var(--cs-bg) 38%, var(--cs-surface)); font-weight: 600; white-space: nowrap; }
.cs-shell .cs-md tbody tr:nth-child(even) { background: color-mix(in srgb, var(--cs-bg) 22%, transparent); }
.cs-shell .cs-md tr:last-child td { border-bottom: 0; }
.cs-shell .cs-chatMsg--user .cs-md p { margin-bottom: 8px; line-height: 1.72; }
.cs-shell .cs-chatMsg--user .cs-md > :last-child { margin-bottom: 0; }

@keyframes cs-drawerIn { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: translateX(0); } }

@media (max-width: 1040px) {
  .cs-shell .cs-createTop { padding: 14px 24px 8px; }
  .cs-shell .cs-mainChatLog { padding: 20px 24px 12px; }
  .cs-shell .cs-mainChatLog--status { padding: 0 calc(24px + var(--cs-chat-scrollbar)); }
  .cs-shell .cs-chatComposer { width: calc(100% - 48px - 2 * var(--cs-chat-scrollbar)); }
  .cs-shell .cs-startHero { width: calc(100% - 48px - 2 * var(--cs-chat-scrollbar)); }
  .cs-shell .cs-waitingStrip { width: calc(100% - 48px - 2 * var(--cs-chat-scrollbar)); }
  .cs-shell .cs-createStage--review { padding: 4px 24px 28px; }
}
@media (max-width: 860px) {
  .cs-shell.cs-shell--create { height: 100%; min-height: 0; overflow: hidden; }
  .cs-shell.cs-shell--create .cs-main { flex: 1 1 auto; height: auto; min-height: 0; }
}
@media (max-width: 760px) {
  .cs-shell .cs-createTop { flex-wrap: wrap; padding: 12px 16px 8px; }
  .cs-shell .cs-createTitle { display: -webkit-box; font-size: 20px; overflow: hidden; white-space: normal; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .cs-shell .cs-createContext { gap: 6px; }
  .cs-shell .cs-createContext > * { padding: 0 9px; }
  .cs-shell .cs-createContext .cs-botSelect { max-width: 170px; }
  .cs-shell .cs-contextSkillPanel { width: min(320px, calc(100vw - 32px)); }
  .cs-shell .cs-taskCard { padding: 11px 12px; }
  .cs-shell .cs-taskHeading { flex-basis: 100%; align-items: center; }
  .cs-shell .cs-taskTitle { width: 100%; overflow: visible; text-overflow: clip; white-space: normal; }
  .cs-shell .cs-mainChat { min-height: 0; }
  .cs-shell .cs-mainChatLog { padding: 16px 16px 8px; }
  .cs-shell .cs-mainChatLog--status { padding: 0 calc(16px + var(--cs-chat-scrollbar)); }
  .cs-shell .cs-chatComposer, .cs-shell .cs-mainChat--empty .cs-chatComposer { width: calc(100% - 32px - 2 * var(--cs-chat-scrollbar)); margin-bottom: 12px; padding: 14px 14px 12px; }
  .cs-shell .cs-mainChat--empty .cs-chatComposer { margin-bottom: 0; }
  .cs-shell .cs-startHero { width: calc(100% - 32px - 2 * var(--cs-chat-scrollbar)); margin-bottom: 18px; }
  .cs-shell .cs-startHeroTitle { font-size: 24px; }
  .cs-shell .cs-startBotGrid { margin-top: 18px; }
  .cs-shell .cs-startBotGrid > li { flex-basis: calc((100% - 10px) / 2); max-width: calc((100% - 10px) / 2); }
  .cs-shell .cs-startBotCard { min-height: 96px; gap: 10px; padding: 12px; }
  .cs-shell .cs-startHeroTop { gap: 12px; }
  .cs-shell .cs-startHeroHead { gap: 8px 14px; }
  .cs-shell .cs-waitingStrip { width: calc(100% - 32px - 2 * var(--cs-chat-scrollbar)); }
  .cs-shell .cs-chatMsg--user { max-width: 88%; }
  .cs-shell .cs-taskTop { gap: 6px 10px; }
  .cs-shell .cs-artifactImages { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); }
  .cs-shell .cs-artifactFile { flex-wrap: wrap; }
  .cs-shell .cs-artifactFileActions { width: 100%; margin-left: 39px; }
  .cs-shell .cs-createStage--review { padding: 4px 16px 24px; }
  .cs-shell .cs-drawer { width: min(440px, 100%); }
}
@media (max-width: 560px) {
  .cs-shell .cs-startBotGrid > li { flex-basis: 100%; max-width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}

/* v0.15 — compact Bot editor and a scalable Skill library workbench */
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
.cs-shell .cs-skillLibraryTitle { display: inline-flex; align-items: center; gap: 5px; color: var(--cs-text); font-size: 13px; font-weight: 600; line-height: 1.4; }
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

/* v0.16 — Skill A/B folder diff: A is the base, B is the candidate (A → B). */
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
/* v0.26 — compact work-location picker (DSH-style) */
.cs-shell .cs-workLocation { position: relative; display: inline-flex; align-items: center; min-width: 0; }
.cs-shell .cs-workLocationTrigger { display: inline-flex; align-items: center; gap: 5px; height: 28px; min-height: 28px; padding: 0 6px; border-color: transparent; border-radius: 7px; background: transparent; color: var(--cs-text); font-size: 13px; font-weight: 600; }
.cs-shell .cs-workLocationTrigger:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
.cs-shell .cs-workLocationTrigger:disabled { opacity: .6; }
.cs-shell .cs-workLocationTrigger > svg { color: var(--cs-muted); }
.cs-shell .cs-workLocationTriggerLabel { flex: 0 0 auto; color: var(--cs-muted); font-size: 10.5px; font-weight: 600; letter-spacing: .06em; }
.cs-shell .cs-workLocationTriggerText { display: inline-flex; align-items: baseline; min-width: 0; max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-workLocationTriggerHost { min-width: 0; overflow: hidden; color: var(--cs-muted); font-weight: 500; text-overflow: ellipsis; }
.cs-shell .cs-workLocationChevron { display: inline-flex; flex: 0 0 auto; align-items: center; color: var(--cs-muted); }
.cs-shell .cs-workLocationDot { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: var(--cs-idle); }
.cs-shell .cs-workLocationDot--ready { background: var(--cs-success); }
.cs-shell .cs-workLocationDot--connecting { background: var(--cs-warn); }
.cs-shell .cs-workLocationDot--needs-update { background: var(--cs-warn); }
.cs-shell .cs-workLocationDot--auth-required, .cs-shell .cs-workLocationDot--incompatible, .cs-shell .cs-workLocationDot--error { background: var(--cs-error); }
.cs-shell .cs-workLocationMenu { position: absolute; top: calc(100% + 8px); left: 0; z-index: 80; display: flex; flex-direction: column; width: min(328px, calc(100vw - 48px)); padding: 8px; border: 1px solid var(--cs-border); border-radius: 14px; background: var(--cs-overlay); box-shadow: var(--cs-shadow-soft); color: var(--cs-text); }
.cs-shell .cs-workLocationMenuHead { padding: 4px 8px 7px; color: var(--cs-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .04em; }
.cs-shell .cs-workLocationMenu .cs-workLocationOption { display: flex; align-items: center; justify-content: flex-start; gap: 8px; width: 100%; min-height: 40px; padding: 7px 8px; border: 0; border-radius: 9px; background: transparent; color: var(--cs-text); font-size: 13px; font-weight: 500; line-height: 1.35; text-align: left; }
.cs-shell .cs-workLocationMenu .cs-workLocationOption:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); }
.cs-shell .cs-workLocationMenu .cs-workLocationOption > svg { flex: 0 0 auto; color: var(--cs-muted); }
.cs-shell .cs-workLocationOption--current { background: var(--cs-brand-soft); }
.cs-shell .cs-workLocationOptionText { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
.cs-shell .cs-workLocationOptionTitle { color: var(--cs-text); font-size: 13px; font-weight: 600; }
.cs-shell .cs-workLocationOptionMeta { overflow: hidden; color: var(--cs-muted); font-size: 11px; font-weight: 400; line-height: 1.45; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-workLocationCheck { display: inline-flex; flex: 0 0 auto; align-items: center; margin-left: auto; color: var(--cs-brand); }
.cs-shell .cs-workLocationHosts { display: flex; flex-direction: column; gap: 2px; margin: 2px 0 4px 16px; padding: 3px 0 3px 10px; border-left: 1px solid var(--cs-border); }
.cs-shell .cs-workLocationMenu .cs-workLocationHost { display: flex; align-items: center; justify-content: flex-start; gap: 7px; width: 100%; min-height: 38px; padding: 6px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-text); font-size: 12.5px; font-weight: 500; line-height: 1.35; text-align: left; }
.cs-shell .cs-workLocationMenu .cs-workLocationHost:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); }
.cs-shell .cs-workLocationMenu .cs-workLocationHost > svg { flex: 0 0 auto; color: var(--cs-muted); }
.cs-shell .cs-workLocationHost--current { background: var(--cs-brand-soft); }
.cs-shell .cs-workLocationHostText { display: flex; flex: 1 1 auto; flex-direction: column; gap: 1px; min-width: 0; }
.cs-shell .cs-workLocationHostName { overflow: hidden; color: var(--cs-text); font-size: 12.5px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-workLocationHostMeta { overflow: hidden; color: var(--cs-muted); font-size: 11px; font-weight: 400; line-height: 1.45; text-overflow: ellipsis; white-space: nowrap; }
.cs-shell .cs-workLocationEmpty { padding: 8px 6px; color: var(--cs-muted); font-size: 12px; line-height: 1.6; }
.cs-shell .cs-workLocationFoot { display: flex; justify-content: flex-start; margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--cs-border); }
.cs-shell .cs-workLocationMenu .cs-workLocationManage { justify-content: flex-start; width: 100%; min-height: 34px; padding: 6px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--cs-muted); font-size: 12.5px; font-weight: 500; }
.cs-shell .cs-workLocationMenu .cs-workLocationManage:hover:not(:disabled) { border-color: transparent; background: color-mix(in srgb, var(--cs-bg) 55%, var(--cs-surface)); color: var(--cs-text); }
.cs-shell .cs-workLocationHint { padding: 6px 8px 2px; color: var(--cs-muted); font-size: 11px; line-height: 1.55; }
@media (max-width: 680px) {
  .cs-shell .cs-workLocationMenu { width: min(320px, calc(100vw - 32px)); }
  .cs-shell .cs-workLocationTriggerText { max-width: 160px; }
}
/* v0.26 — shared remote creation adapter slots */
.cs-shell .cs-workLocationGroup { align-items: center; }
.cs-shell .cs-composerNotices { display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.cs-shell .cs-composerNotices .cs-inlineError, .cs-shell .cs-composerNotices .cs-inlineNotice { margin: 0; }
.cs-shell .cs-composerNotices .cs-inlineNotice { flex-wrap: wrap; }
.cs-shell .cs-remoteComposerActions { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; min-width: 0; }
.cs-shell .cs-remoteQueueDock { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border: 1px solid var(--cs-border); border-radius: 10px; background: color-mix(in srgb, var(--cs-bg) 45%, var(--cs-surface)); }
.cs-shell .cs-remoteQueueHead { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 6px; border-bottom: 1px solid color-mix(in srgb, var(--cs-border) 70%, transparent); }
.cs-shell .cs-remoteQueueTitle { display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--cs-text); font-size: 12px; font-weight: 600; }
.cs-shell .cs-remoteQueueTitle > svg { color: var(--cs-brand); }
.cs-shell .cs-remoteQueueCount { padding: 1px 6px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10.5px; font-weight: 600; white-space: nowrap; }
.cs-shell .cs-remoteQueueList { display: flex; flex-direction: column; gap: 0; margin: 0; padding: 0; list-style: none; }
.cs-shell .cs-remoteQueueItem { display: flex; align-items: flex-start; gap: 8px; padding: 6px 2px; border: 0; border-top: 1px solid color-mix(in srgb, var(--cs-border) 58%, transparent); border-radius: 0; background: transparent; }
.cs-shell .cs-remoteQueueItem:first-child { border-top: 0; }
.cs-shell .cs-remoteQueueIndex { display: inline-grid; place-items: center; flex: 0 0 18px; width: 18px; height: 18px; border-radius: 999px; background: var(--cs-brand-soft); color: var(--cs-brand); font-size: 10.5px; font-weight: 600; line-height: 1; }
.cs-shell .cs-remoteQueueBody { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.cs-shell .cs-remoteQueueText { color: var(--cs-text); font-size: 12.5px; line-height: 1.55; overflow-wrap: anywhere; white-space: pre-wrap; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.cs-shell .cs-remoteQueueAttachments { display: flex; flex-wrap: wrap; gap: 4px; }
.cs-shell .cs-remoteQueueAttachment { padding: 1px 6px; border: 1px solid var(--cs-border); border-radius: 999px; color: var(--cs-muted); font-size: 11px; line-height: 1.5; }
.cs-shell .cs-remoteQueueItemActions { display: flex; align-items: center; flex-wrap: nowrap; justify-content: flex-end; gap: 0; flex: 0 0 auto; }
.cs-shell .cs-remoteQueueDock .cs-iconButton { width: 28px; height: 28px; border-radius: 8px; }
.cs-shell .cs-remoteQueueEmpty, .cs-shell .cs-remoteQueueMore { color: var(--cs-muted); font-size: 11.5px; line-height: 1.55; }
.cs-shell .cs-remoteQueueNotice { padding: 5px 8px; border-radius: 7px; background: color-mix(in srgb, var(--cs-warn) 7%, var(--cs-surface)); color: var(--cs-warn); font-size: 11.5px; line-height: 1.5; }
@media (max-width: 680px) {
  .cs-shell .cs-remoteQueueItemActions { width: auto; justify-content: flex-end; padding-left: 0; }
}
.cs-shell .cs-remoteTaskExtras { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin-top: 14px; }
.cs-shell .cs-createContext .cs-remotePresetSelect { width: auto; min-width: 0; max-width: 190px; height: 30px; min-height: 30px; padding: 2px 20px 2px 0; border-color: transparent; border-radius: 0; background-color: transparent; color: var(--cs-text); font-size: 13px; font-weight: 600; box-shadow: none; }
.cs-shell .cs-createContext .cs-remotePresetSelect:hover:not(:disabled) { background: color-mix(in srgb, var(--cs-bg) 58%, transparent); }
.cs-shell .cs-createContext .cs-remotePresetSelect:focus-visible { border-color: color-mix(in srgb, var(--cs-brand) 58%, var(--cs-border)); box-shadow: 0 0 0 3px var(--cs-brand-soft); outline: none; }
.cs-shell .cs-createContext .cs-remotePresetSelect:disabled { opacity: .65; }
.cs-shell .cs-approvalPre { max-height: 50vh; margin: 0; padding: 12px; overflow: auto; border: 1px solid var(--cs-border); border-radius: 10px; background: var(--cs-surface2); color: var(--cs-text); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
`;

export const STUDIO_CSS = `
.cs-shell {
  --cs-bg: var(--dsw-alias-bg-base, #f6f5f0);
  --cs-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --cs-surface2: var(--dsw-alias-bg-layer-2, #f8f7f4);
  --cs-overlay: var(--dsw-alias-bg-overlay, #ffffff);
  --cs-border: var(--dsw-alias-border-l1, rgba(24, 28, 45, .10));
  --cs-border-strong: var(--dsw-alias-border-l2, rgba(24, 28, 45, .18));
  --cs-text: var(--dsw-alias-label-primary, #1d2130);
  --cs-muted: var(--dsw-alias-label-secondary, #6a7080);
  --cs-brand: var(--dsw-alias-brand-primary, #4b63e8);
  --cs-success: var(--dsw-alias-state-success-primary, #15803d);
  --cs-warn: var(--dsw-alias-state-warn-primary, #b45309);
  --cs-error: var(--dsw-alias-state-error-primary, #be123c);
  --cs-idle: var(--dsw-alias-state-idle-primary, #8b8f9d);
  --cs-brand-soft: color-mix(in srgb, var(--cs-brand) 12%, transparent);
  --cs-brand-soft-strong: color-mix(in srgb, var(--cs-brand) 20%, transparent);
  --cs-shadow: 0 12px 34px color-mix(in srgb, var(--cs-text) 7%, transparent);
  --cs-shadow-soft: 0 2px 10px color-mix(in srgb, var(--cs-text) 5%, transparent);
  --cs-on-brand: var(--dsw-alias-bg-base, #ffffff);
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
.cs-shell a { color: inherit; text-decoration: none; }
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
@media (prefers-reduced-motion: reduce) {
  .cs-shell *, .cs-shell *::before, .cs-shell *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
}
`;

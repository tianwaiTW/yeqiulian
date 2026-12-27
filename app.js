/* wild football 数据看板 - H5/PWA（本地调试版） */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

const REMOTE_BASE = (window.WF_CONFIG && window.WF_CONFIG.dataBase) || "./data/";
const LOCAL_BASE = "./data/"; // APK 内置数据 / 同源本地数据
const SAME_ORIGIN = (() => { try { return new URL(REMOTE_BASE, location.href).origin === location.origin; } catch (e) { return true; } })();

const ARCH = {1:"门将-扑救",2:"门将-清道夫",3:"中卫-推进",4:"中卫-铁卫",5:"破坏者",6:"边卫-突击",7:"回收者",8:"指挥家",9:"创造者",10:"火花",11:"魔术师",12:"终结者",13:"支点前锋"};

const STATE = {
  meta: null, club: null, players: [], matches: [], playerMatches: [], ranking: null,
  view: "overview", compareSel: [], compareMode: "table", compareMetric: "rating",
  matchFilter: "all", playerFilter: "all", dataSource: "remote", offlineHint: "", matchWindow: "all",
  playersMode: "list", leaderBoard: "goals", scrollPos: {}, matchQuery: "", matchResult: "all",
  myPlayer: (() => { try { return localStorage.getItem("wf_my_player") || ""; } catch (e) { return ""; } })(),
  missing: [], usedCache: [], openMatchId: null, groundsError: "", groundsLoading: false,
  _openTimer: null, _lastFocus: null,
};

const TEAM_ZH = "野球连", TEAM_EN = "wild football";

const COLORS = ["#00c2ff", "#34d399", "#f59e0b", "#f472b6", "#a78bfa", "#fb7185", "#22d3ee"];

const ICONS = {
  "activity": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\"/>",
  "arrow-left": "<path d=\"m12 19-7-7 7-7\"/> <path d=\"M19 12H5\"/>",
  "arrow-right": "<path d=\"M5 12h14\"/> <path d=\"m12 5 7 7-7 7\"/>",
  "arrow-up": "<path d=\"m5 12 7-7 7 7\"/> <path d=\"M12 19V5\"/>",
  "bar-chart-3": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/> <path d=\"M18 17V9\"/> <path d=\"M13 17V5\"/> <path d=\"M8 17v-3\"/>",
  "calendar-days": "<path d=\"M8 2v3\"/> <path d=\"M16 2v3\"/> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/> <path d=\"M3 9h18\"/> <path d=\"M8 13h.01\"/> <path d=\"M12 13h.01\"/> <path d=\"M16 13h.01\"/> <path d=\"M8 17h.01\"/> <path d=\"M12 17h.01\"/> <path d=\"M16 17h.01\"/>",
  "chart-line": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/> <path d=\"m19 9-5 5-4-4-3 3\"/>",
  "check": "<path d=\"M20 6 9 17l-5-5\"/>",
  "chevron-down": "<path d=\"m6 9 6 6 6-6\"/>",
  "chevron-up": "<path d=\"m18 15-6-6-6 6\"/>",
  "circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"/> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"/>",
  "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"m16 9-5.5 5.5L8 12\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"M12 6v6l4 2\"/>",
  "cloud-off": "<path d=\"M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057\"/> <path d=\"M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78\"/> <path d=\"m2 2 20 20\"/>",
  "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>",
  "crown": "<path d=\"M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z\"/> <path d=\"M5 21h14\"/>",
  "dumbbell": "<path d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\"/> <path d=\"m2.5 21.5 1.4-1.4\"/> <path d=\"m20.1 3.9 1.4-1.4\"/> <path d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\"/> <path d=\"m9.6 14.4 4.8-4.8\"/>",
  "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"/> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\"/> <path d=\"M10 9H8\"/> <path d=\"M16 13H8\"/> <path d=\"M16 17H8\"/>",
  "filter": "<path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\"/>",
  "flame": "<path d=\"M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4\"/>",
  "goal": "<path d=\"M12 13V2l8 4-8 4\"/> <path d=\"M20.561 10.222a9 9 0 1 1-12.55-5.29\"/> <path d=\"M8.002 9.997a5 5 0 1 0 8.9 2.02\"/>",
  "home": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <path d=\"M12 16v-4\"/> <path d=\"M12 8h.01\"/>",
  "list": "<path d=\"M3 5h.01\"/> <path d=\"M3 12h.01\"/> <path d=\"M3 19h.01\"/> <path d=\"M8 5h13\"/> <path d=\"M8 12h13\"/> <path d=\"M8 19h13\"/>",
  "medal": "<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\"/> <path d=\"M11 12 5.12 2.2\"/> <path d=\"m13 12 5.88-9.8\"/> <path d=\"M8 7h8\"/> <circle cx=\"12\" cy=\"17\" r=\"5\"/> <path d=\"M12 18v-2h-.5\"/>",
  "message-square": "<path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\"/>",
  "moon": "<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\"/>",
  "newspaper": "<path d=\"M15 18h-5\"/> <path d=\"M18 14h-8\"/> <path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2\"/> <rect width=\"8\" height=\"4\" x=\"10\" y=\"6\" rx=\"1\"/>",
  "radar": "<path d=\"M19.07 4.93A10 10 0 0 0 6.99 3.34\"/> <path d=\"M4 6h.01\"/> <path d=\"M2.29 9.62a10 10 0 1 0 19.02-1.27\"/> <path d=\"M16.24 7.76a6 6 0 1 0-8.01 8.91\"/> <path d=\"M12 18h.01\"/> <path d=\"M17.99 11.66a6 6 0 0 1-2.22 5.01\"/> <circle cx=\"12\" cy=\"12\" r=\"2\"/> <path d=\"m13.41 10.59 5.66-5.66\"/>",
  "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/> <path d=\"M21 3v5h-5\"/> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/> <path d=\"M8 16H3v5\"/>",
  "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/> <path d=\"M3 3v5h5\"/>",
  "search": "<path d=\"m21 21-4.34-4.34\"/> <circle cx=\"11\" cy=\"11\" r=\"8\"/>",
  "share-2": "<circle cx=\"18\" cy=\"5\" r=\"3\"/> <circle cx=\"6\" cy=\"12\" r=\"3\"/> <circle cx=\"18\" cy=\"19\" r=\"3\"/> <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\"/> <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\"/>",
  "shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/>",
  "shirt": "<path d=\"M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23\"/>",
  "sliders-horizontal": "<path d=\"M10 5H3\"/> <path d=\"M12 19H3\"/> <path d=\"M14 3v4\"/> <path d=\"M16 17v4\"/> <path d=\"M21 12h-9\"/> <path d=\"M21 19h-5\"/> <path d=\"M21 5h-7\"/> <path d=\"M8 10v4\"/> <path d=\"M8 12H3\"/>",
  "sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\"/> <path d=\"M20 2v4\"/> <path d=\"M22 4h-4\"/> <circle cx=\"4\" cy=\"20\" r=\"2\"/>",
  "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z\"/>",
  "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/> <path d=\"M12 2v2\"/> <path d=\"M12 20v2\"/> <path d=\"m4.93 4.93 1.41 1.41\"/> <path d=\"m17.66 17.66 1.41 1.41\"/> <path d=\"M2 12h2\"/> <path d=\"M20 12h2\"/> <path d=\"m6.34 17.66-1.41 1.41\"/> <path d=\"m19.07 4.93-1.41 1.41\"/>",
  "table": "<path d=\"M12 3v18\"/> <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/> <path d=\"M3 9h18\"/> <path d=\"M3 15h18\"/>",
  "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/> <circle cx=\"12\" cy=\"12\" r=\"6\"/> <circle cx=\"12\" cy=\"12\" r=\"2\"/>",
  "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/> <path d=\"M12 9v4\"/> <path d=\"M12 17h.01\"/>",
  "trophy": "<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\"/> <path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\"/> <path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\"/> <path d=\"M4 22h16\"/> <path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\"/> <path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\"/>",
  "trash-2": "<path d=\"M10 11v6\"/> <path d=\"M14 11v6\"/> <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/> <path d=\"M3 6h18\"/> <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"/>",
  "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/> <circle cx=\"12\" cy=\"7\" r=\"4\"/>",
  "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\"/> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/> <circle cx=\"9\" cy=\"7\" r=\"4\"/>",
  "wifi": "<path d=\"M12 20h.01\"/> <path d=\"M2 8.82a15 15 0 0 1 20 0\"/> <path d=\"M5 12.859a10 10 0 0 1 14 0\"/> <path d=\"M8.5 16.429a5 5 0 0 1 7 0\"/>",
  "x": "<path d=\"M18 6 6 18\"/> <path d=\"m6 6 12 12\"/>",
  "zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\"/>",
};

function ic(name, size = 18) {
  const body = ICONS[name] || "";
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* ---------------- 原生能力（Capacitor 官方插件，仅原生端生效） ---------------- */
const CAP = (typeof window !== "undefined" && window.Capacitor) || null;
const IS_NATIVE = !!(CAP && typeof CAP.isNativePlatform === "function" && CAP.isNativePlatform());
function capPlugin(name) { try { return (CAP && CAP.Plugins && CAP.Plugins[name]) || null; } catch (e) { return null; } }
function haptic(style) {
  if (!IS_NATIVE) return;
  try {
    const H = capPlugin("Haptics");
    if (H && H.impact) { const r = H.impact({ style: style || "LIGHT" }); if (r && r.catch) r.catch(() => {}); }
  } catch (e) {}
}
function syncStatusBar(theme) {
  if (!IS_NATIVE) return;
  const SB = capPlugin("StatusBar");
  if (!SB) return;
  try {
    if (SB.setStyle) { const r = SB.setStyle({ style: theme === "light" ? "LIGHT" : "DARK" }); if (r && r.catch) r.catch(() => {}); }
    if (SB.setBackgroundColor) { const r2 = SB.setBackgroundColor({ color: theme === "light" ? "#f5f7fa" : "#0b0e14" }); if (r2 && r2.catch) r2.catch(() => {}); }
  } catch (e) {}
}
function nativeShare(title, text, tipEl) {
  const S = IS_NATIVE ? capPlugin("Share") : null;
  if (S && S.share) {
    try {
      const r = S.share({ title: title, text: text, dialogTitle: "分享" });
      if (r && r.then) r.then(() => haptic("LIGHT")).catch((err) => {
        const msg = String((err && (err.message || err)) || "");
        if (/cancel|取消/i.test(msg)) return; // user cancelled: do not copy / overwrite clipboard
        copyText(text, tipEl || null);
      });
      return true;
    } catch (e) {}
  }
  return false;
}
const TAB_ICONS = { overview: "home", matches: "calendar-days", players: "users", leaders: "trophy", grounds: "sliders-horizontal" };
const TAB_ORDER = ["overview", "matches", "players", "leaders", "grounds"];



function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
const fmt = (v, d = 1) => (v === null || v === undefined || v === "") ? "—" : (typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(d)) : esc(v));
const pct = (v) => (v === null || v === undefined || v === "") ? "—" : (typeof v === "number" ? (Number.isFinite(v) ? Math.round(v * 10) / 10 : "—") : esc(v)) + "%";
const num = (v) => (typeof v === "number" && isFinite(v)) ? v : "—";

/* ---------- 数据口径 / DNP helpers (V1.33) ---------- */
const SCOPE_ARCH = "已录入·实际出场";
const SCOPE_OFFICIAL = "官方赛季";
const isPlayed = (r) => !!r && Number(r.minutes) > 0;
function allRowsOf(name) { return (STATE.playerMatches || []).filter(x => x.player === name); }
function playedRowsOf(name) { return allRowsOf(name).filter(isPlayed); }
function scopeTag(text, title) {
  return `<span class="scope-tag"${title ? ` title="${esc(title)}"` : ""}>${esc(text)}</span>`;
}
function rowSum(rows, fn) { return rows.reduce((s, r) => s + (Number(fn(r)) || 0), 0); }
function weightedRating(rows) {
  const mins = rowSum(rows, r => r.minutes);
  if (!mins) return null;
  return rowSum(rows, r => (Number(r.rating) || 0) * (Number(r.minutes) || 0)) / mins;
}
function aggregateRatio(rows, madeKey, attKey) {
  const att = rowSum(rows, r => r[attKey]);
  return att ? rowSum(rows, r => r[madeKey]) / att * 100 : null;
}
function canonicalStats(name) {
  const p = (STATE.players || []).find(x => x.name === name) || {};
  const t = p.tracked || {};
  const all = allRowsOf(name);
  const rows = all.filter(isPlayed);
  const mins = rowSum(rows, r => r.minutes);
  const computed = {
    matches: rows.length, appearances: rows.length, records: all.length, dnp: all.length - rows.length,
    minutes: mins, goals: rowSum(rows, r => r.goals), assists: rowSum(rows, r => r.assists),
    shots: rowSum(rows, r => r.shots), passes_made: rowSum(rows, r => r.passes_made),
    passes_att: rowSum(rows, r => r.passes_att), tackles_made: rowSum(rows, r => r.tackles_made),
    tackle_att: rowSum(rows, r => r.tackle_att), motm: rows.filter(r => r.mom).length,
    red_cards: rowSum(rows, r => r.red_cards),
    avg_rating: weightedRating(rows),
    pass_pct: aggregateRatio(rows, "passes_made", "passes_att"),
    tackle_pct: aggregateRatio(rows, "tackles_made", "tackle_att"),
    wins: rows.filter(r => r.result === "W").length,
    draws: rows.filter(r => r.result === "D").length,
    losses: rows.filter(r => r.result === "L").length,
    goals_per90: mins ? rowSum(rows, r => r.goals) / (mins / 90) : null,
    assists_per90: mins ? rowSum(rows, r => r.assists) / (mins / 90) : null,
  };
  const played = rows.filter(r => r.rating != null && r.rating !== "");
  computed.best = played.length ? Math.max(...played.map(r => Number(r.rating))) : null;
  computed.worst = played.length ? Math.min(...played.map(r => Number(r.rating))) : null;
  computed.win_pct = rows.length ? computed.wins / rows.length * 100 : null;
  // Prefer server-canonical tracked fields when available, fallback to local rows
  return Object.assign(computed, {
    matches: Number.isFinite(Number(t.matches)) ? Number(t.matches) : computed.matches,
    appearances: Number.isFinite(Number(t.matches)) ? Number(t.matches) : computed.matches,
    records: Number.isFinite(Number(t.records)) ? Number(t.records) : computed.records,
    dnp: Number.isFinite(Number(t.dnp)) ? Number(t.dnp) : computed.dnp,
    minutes: Number.isFinite(Number(t.minutes)) ? Number(t.minutes) : computed.minutes,
    avg_rating: (t.avg_rating !== undefined && t.avg_rating !== null) ? Number(t.avg_rating) : computed.avg_rating,
    pass_pct: (t.pass_pct !== undefined && t.pass_pct !== null) ? Number(t.pass_pct) : computed.pass_pct,
    tackle_pct: (t.tackle_pct !== undefined && t.tackle_pct !== null) ? Number(t.tackle_pct) : computed.tackle_pct,
    goals: Number.isFinite(Number(t.goals)) ? Number(t.goals) : computed.goals,
    assists: Number.isFinite(Number(t.assists)) ? Number(t.assists) : computed.assists,
    shots: Number.isFinite(Number(t.shots)) ? Number(t.shots) : computed.shots,
    motm: Number.isFinite(Number(t.motm)) ? Number(t.motm) : computed.motm,
    red_cards: Number.isFinite(Number(t.red_cards)) ? Number(t.red_cards) : computed.red_cards,
    best: (t.best !== undefined && t.best !== null) ? Number(t.best) : computed.best,
    worst: (t.worst !== undefined && t.worst !== null) ? Number(t.worst) : computed.worst,
    goals_per90: (t.goals_per90 !== undefined && t.goals_per90 !== null) ? Number(t.goals_per90) : computed.goals_per90,
    assists_per90: (t.assists_per90 !== undefined && t.assists_per90 !== null) ? Number(t.assists_per90) : computed.assists_per90,
  });
}

async function fetchJSONFrom(base, name) {
  // 远端数据加时间戳穿透 CDN 缓存（GitHub Pages max-age=600），确保拿到最新
  let url = base + name;
  if (/^https?:\/\//.test(base)) url += (url.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
  const ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 12000) : null;
  try {
    const r = await fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
    if (!r.ok) throw new Error(name + " " + r.status);
    return await r.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchAll(base) {
  // 核心数据（meta/club/matches）失败才整体失败；其余缺失时降级为空，页面仍可用
  const names = ["meta", "club", "players", "matches", "player_matches", "ranking", "check"];
  const res = await Promise.allSettled(names.map(n => fetchJSONFrom(base, n + ".json")));
  const get = (i, fallback) => res[i].status === "fulfilled" ? res[i].value : fallback;
  if (res[0].status !== "fulfilled" || res[1].status !== "fulfilled" || res[3].status !== "fulfilled") {
    throw (res.find(r => r.status === "rejected") || {}).reason || new Error("core data failed");
  }
  const d = { meta: get(0), club: get(1), players: get(2, []), matches: get(3),
    playerMatches: get(4, []), ranking: get(5, { ranking: [] }), check: get(6, null) };
  d.failed = names.filter((n, i) => res[i].status !== "fulfilled");
  d.partial = d.failed.some(n => n !== "check");
  d.missing = d.failed.filter(n => n !== "check");
  d.usedCache = [];
  return d;
}
function cacheLastGood(d) {
  try { localStorage.setItem("wf_last_good", JSON.stringify(d)); } catch (e) { /* 配额不足则跳过 */ }
}
function readLastGood() {
  try { const raw = localStorage.getItem("wf_last_good"); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}

const MISSING_LABELS = { players: "球员", player_matches: "球员逐场", ranking: "实力榜", check: "数据检查" };
function missingText(names) { return (names || []).map(n => MISSING_LABELS[n] || n).join("、"); }
function mergeLastGood(d) {
  if (!d || !d.partial) { if (d) { d.missing = d.missing || []; d.usedCache = d.usedCache || []; } return d; }
  const lg = readLastGood();
  const failed = (d.failed || []).filter(n => n !== "check");
  d.missing = failed.slice();
  d.usedCache = d.usedCache || [];
  if (lg) {
    for (const n of failed) {
      const key = n === "player_matches" ? "playerMatches" : n;
      if (lg[key] !== undefined && lg[key] !== null && !(Array.isArray(lg[key]) && !lg[key].length && n === "players")) {
        d[key] = lg[key];
        d.missing = d.missing.filter(x => x !== n);
        d.usedCache.push(n);
      }
    }
    if (d.check == null && lg.check) d.check = lg.check;
  }
  return d;
}
function buildOfflineHint(d, extra) {
  const bits = [];
  if (d && d.missing && d.missing.length) bits.push("部分数据缺失：" + missingText(d.missing) + (d.usedCache && d.usedCache.length ? "（已沿用上次缓存）" : "（暂无缓存）"));
  else if (d && d.partial) bits.push("部分数据加载失败，已沿用上次缓存");
  if (extra) bits.push(extra);
  return bits.join("；");
}

function normalizeDataOrder(d) {
  if (!d || !Array.isArray(d.matches)) return d;
  d.matches = [...d.matches].sort((a, b) => {
    const ka = `${a.date_bj || ""} ${a.time_bj || ""} ${a.match_id || ""}`;
    const kb = `${b.date_bj || ""} ${b.time_bj || ""} ${b.match_id || ""}`;
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  if (Array.isArray(d.playerMatches)) {
    const order = new Map(d.matches.map((m, i) => [m.match_id, i]));
    d.playerMatches = [...d.playerMatches].sort((a, b) => (order.has(a.match_id) ? order.get(a.match_id) : 1e9) - (order.has(b.match_id) ? order.get(b.match_id) : 1e9));
  }
  return d;
}
function applyData(d, source, extraHint) {
  normalizeDataOrder(d);
  Object.assign(STATE, d);
  STATE.dataSource = source;
  STATE.missing = d.missing || [];
  STATE.usedCache = d.usedCache || [];
  STATE.offlineHint = buildOfflineHint(d, extraHint || "");
  // Never write a partial payload to the "last good" cache
  if (source === "remote" && !d.partial && !extraHint) cacheLastGood(d);
  updateStatusBar();
}

function shortTime(ts) {
  const m = /^(\d{4})-(\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(ts || "");
  return m ? m[2] + " " + m[3] : (ts || "");
}

function updateStatusBar() {
  const m = STATE.meta;
  if (!m) return;
  const parseTs = (v) => Date.parse(String(v || "").replace(" ", "T") + "+08:00");
  const nowMs = Date.now();
  const last = (STATE.matches || [])[STATE.matches.length - 1];
  const latest = last ? shortTime(last.date_bj + " " + last.time_bj) : "—";
  const checkedRaw = (STATE.check && STATE.check.checked_at) || m.updated_at;
  const checked = checkedRaw ? shortTime(checkedRaw) : "—";
  const totalSeason = (STATE.club && STATE.club.season && STATE.club.season.games_played) || null;
  const archived = (STATE.matches || []).length;
  const coverage = totalSeason ? `${archived} / ${totalSeason}` : String(archived);
  const chk = STATE.check && STATE.check.checked_at ? parseTs(STATE.check.checked_at) : NaN;
  const upd = parseTs(m.updated_at);
  let stale = "";
  if (isFinite(chk)) { if (nowMs - chk > 48 * 3600 * 1000) stale = "数据可能未更新（上次检查 " + Math.max(1, Math.round((nowMs - chk) / 86400000)) + " 天前）"; }
  else if (isFinite(upd) && nowMs - upd > 48 * 3600 * 1000) stale = "数据可能未更新（" + Math.max(1, Math.round((nowMs - upd) / 86400000)) + " 天前导出）";
  // Header subtitle is the team's English name; live status lives in the separate strip.
  const lu = $("#lastUpdated"); if (lu) lu.textContent = TEAM_EN;
  const set = (id, text) => { const e = $("#" + id); if (e) e.textContent = text; };
  set("dsLatest", latest); set("dsChecked", checked); set("dsCoverage", coverage + " 场");
  const badge = $("#dsBadge");
  if (badge) {
    let txt = "", cls = "";
    if (stale) { txt = stale; cls = "warn"; }
    else if (STATE.offlineHint) { txt = "数据已降级"; cls = "warn"; }
    else if (STATE.dataSource === "local") { txt = "缓存/内置数据"; cls = "muted"; }
    else { txt = "已检查"; cls = "ok"; }
    badge.textContent = txt; badge.className = "ds-badge " + cls; badge.hidden = !txt;
  }
  setNetBanner(STATE.offlineHint || "");
}

function setNetBanner(msg) {
  const b = $("#netBanner");
  if (!b) return;
  if (!msg) { b.classList.add("hidden"); return; }
  b.classList.remove("hidden");
  const tb = document.querySelector(".topbar");
  if (tb) b.style.top = Math.round(tb.getBoundingClientRect().bottom) + "px";
  const tx = b.querySelector(".nb-text");
  if (tx) tx.innerHTML = ic("cloud-off", 15) + " " + esc(msg);
}

// 先用内置/本地数据快速显示（APK 离线也可用），再后台联网刷新最新
async function loadData() {
  if (SAME_ORIGIN) {
    try {
      const d = mergeLastGood(await fetchAll(REMOTE_BASE));
      applyData(d, "remote", d.missing && d.missing.length ? "" : "");
      return "remote";
    } catch (e) {
      const cached = readLastGood();
      if (cached) { cached.missing = []; cached.usedCache = []; cached.partial = false; applyData(cached, "local", "联网失败，当前展示上次数据"); return "local"; }
      throw e;
    }
  }
  let d = null, source = "remote";
  try { d = await fetchAll(LOCAL_BASE); source = "local"; } catch (e) { /* 无内置数据 */ }
  if (!d) { d = await fetchAll(REMOTE_BASE); source = "remote"; }
  applyData(d, source);
  if (source === "local") refreshInBackground();
  return source;
}

async function refreshInBackground() {
  try {
    const d = mergeLastGood(await fetchAll(REMOTE_BASE));
    const prevMeta = STATE.meta && STATE.meta.updated_at;
    if (!STATE.meta || d.meta.updated_at !== prevMeta) {
      applyData(d, "remote");
      renderAll();
    } else {
      // meta may be unchanged when there is no new match; still apply remote check/partial merge
      STATE.check = d.check || STATE.check;
      STATE.missing = d.missing || [];
      STATE.usedCache = d.usedCache || [];
      STATE.dataSource = "remote";
      STATE.offlineHint = buildOfflineHint(d, "");
      if (typeof updateDataDependentState === "function") updateDataDependentState();
      updateStatusBar();
    }
  } catch (e) {
    STATE.offlineHint = "联网失败，当前展示上次数据";
    updateStatusBar();
  }
}

/* ---------------- 安全区（状态栏/挖孔） ---------------- */
function applySafeAreaTop() {
  try {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none;";
    document.body.appendChild(probe);
    let h = probe.getBoundingClientRect().height;
    probe.remove();
    if (!(h > 0) && window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform()) {
      h = 44; // Android 原生兜底（覆盖大多数状态栏/挖孔高度）
    }
    if (h > 0) document.documentElement.style.setProperty("--safe-top", Math.round(h) + "px");
  } catch (e) { /* ignore */ }
}

/* ---------------- 主题 ---------------- */
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("wf_theme", t);
  const tb = $("#btnTheme");
  if (tb) { tb.innerHTML = ic(t === "dark" ? "sun" : "moon", 18); tb.title = t === "dark" ? "切换浅色" : "切换深色"; tb.setAttribute("aria-label", tb.title); }
  syncStatusBar(t);
}
function initTheme() {
  const saved = localStorage.getItem("wf_theme") || "dark";
  applyTheme(saved);
  $("#btnTheme").addEventListener("click", () => { haptic("LIGHT"); applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); });
}

/* ---------------- 导航 ---------------- */
function switchView(v) {
  const prev = STATE.view;
  if (prev) { STATE.scrollPos = STATE.scrollPos || {}; STATE.scrollPos[prev] = window.scrollY || 0; }
  STATE.view = v;
  $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === v));
  $$(".view").forEach(s => s.classList.toggle("active", s.id === "view-" + v));
  if (v === "leaders") renderLeaders();
  if (v === "grounds") renderGrounds();
  if (prev !== v) {
    const y = (STATE.scrollPos || {})[v] || 0;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }
  fadeInActiveView();
  updateToTop();
}
function initTabs() {
  $$(".tab").forEach(t => {
    const label = t.textContent.trim();
    t.innerHTML = `${ic(TAB_ICONS[t.dataset.view] || "circle-alert", 20)}<span class="tab-lb">${esc(label)}</span>`;
    t.addEventListener("click", () => { haptic("LIGHT"); switchView(t.dataset.view); });
  });
}

function kv(k, v) { return `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`; }

/* ---------------- 总览 ---------------- */
const WIN_OPTS = [["all", "全部"], ["20", "近20场"], ["10", "近10场"], ["5", "近5场"]];

function windowRows(win) {
  const list = STATE.matches || [];
  if (win === "all") return list;
  const k = Math.min(Number(win) || list.length, list.length);
  return list.slice(-k);
}

function windowLabel(win, total) {
  if (win === "all") return "全部 " + total + " 场";
  return "最近 " + Math.min(Number(win) || total, total) + " 场";
}

function computeAgg(rows) {
  const n = rows.length;
  if (!n) return null;
  const sum = (fn) => rows.reduce((acc, r) => acc + (Number(fn(r)) || 0), 0);
  const gf = sum(r => r.score_for), ga = sum(r => r.score_against);
  const sh = sum(r => r.shots_for), osh = sum(r => r.shots_against);
  const pmn = sum(r => r.passes_made), pan = sum(r => r.passes_att);
  const opmn = sum(r => r.opp_passes_made), opan = sum(r => r.opp_passes_att);
  const tk = sum(r => r.tackles_made), tka = sum(r => r.tackle_att);
  const poss = rows.map(r => r.possession_pct).filter(v => v !== null && v !== undefined);
  const ratings = rows.map(r => r.avg_rating).filter(v => v !== null && v !== undefined);
  const orat = rows.map(r => r.opp_avg_rating).filter(v => v !== null && v !== undefined);
  const avg = (a) => a.length ? a.reduce((x, v) => x + v, 0) / a.length : null;
  return {
    n,
    w: rows.filter(r => r.result === "W").length,
    d: rows.filter(r => r.result === "D").length,
    l: rows.filter(r => r.result === "L").length,
    gf, ga,
    gf_per_game: +(gf / n).toFixed(2), ga_per_game: +(ga / n).toFixed(2),
    goal_diff_per_game: +((gf - ga) / n).toFixed(2),
    shots_per_game: +(sh / n).toFixed(2), shots_against_per_game: +(osh / n).toFixed(2),
    shot_diff_per_game: +((sh - osh) / n).toFixed(2),
    shot_conv_pct: sh ? +(gf / sh * 100).toFixed(1) : null,
    opp_shot_conv_pct: osh ? +(ga / osh * 100).toFixed(1) : null,
    pass_pct: pan ? +(pmn / pan * 100).toFixed(1) : null,
    opp_pass_pct: opan ? +(opmn / opan * 100).toFixed(1) : null,
    tackles_per_game: +(tk / n).toFixed(2),
    tackle_pct: tka ? +(tk / tka * 100).toFixed(1) : null,
    possession_pct: poss.length ? +avg(poss).toFixed(1) : null,
    avg_rating: ratings.length ? +avg(ratings).toFixed(2) : null,
    opp_avg_rating: orat.length ? +avg(orat).toFixed(2) : null,
  };
}

function renderRankNote() {
  const w = (STATE.ranking && STATE.ranking.weights) || { attack: 20, rating: 30, eff: 10, stab: 10, win: 30 };
  const ver = (STATE.ranking && STATE.ranking.formula_version) || "v3.1";
  const scope = (STATE.ranking && STATE.ranking.scope) || SCOPE_ARCH;
  return `<div class="rank-note">统计范围：${esc(scope)}（0 分钟 / 未出场不计入；评分按分钟加权）。评分标准（公式 ${esc(ver)}）：进攻贡献 ${w.attack}%（进球+助攻/90分钟，队内相对）＋ 场均评分 ${w.rating}%（分钟加权）＋ 传球与抢断综合 ${w.eff}%（合计成功率与场均次数各半）＋ 表现稳定性 ${w.stab}%（评分≥7/≥8 场次占比，0.6/0.4）＋ 胜率 ${w.win}%（实际出场胜率）；加权分理论 0–100，本队当前约 45–66.6，随数据重算。出勤与场上位置不纳入评分；样本仅 5 人，请当作队内相对参考，不是绝对能力评估。</div>`;
}

function renderOverview() {
  const el = $("#view-overview");
  const c = STATE.club || {};
  const s = c.season;
  if (!s) {
    el.innerHTML = `<div class="card empty">暂无赛季数据：数据可能尚未同步，请稍后重试。</div>`;
    return;
  }
  const matches = Array.isArray(STATE.matches) ? STATE.matches : [];
  const players = Array.isArray(STATE.players) ? STATE.players : [];
  const total = matches.length;
  const win = STATE.matchWindow || "all";
  const a = computeAgg(windowRows(win)) || c.archived || {
    w: 0, d: 0, l: 0, gf: 0, ga: 0, gf_per_game: 0, ga_per_game: 0, shots_per_game: 0,
    shots_against_per_game: 0, shot_diff_per_game: 0, shot_conv_pct: null, possession_pct: null,
    opp_shot_conv_pct: null, pass_pct: null, opp_pass_pct: null, tackles_per_game: 0,
    tackle_pct: null, avg_rating: null, opp_avg_rating: null,
  };
  const pmMissing = (STATE.missing || []).includes("player_matches");
  const ranking = (STATE.ranking && Array.isArray(STATE.ranking.ranking)) ? STATE.ranking.ranking : [];
  // 近期状态（近 10 场；团队口径）
  const lastN = matches.slice(-10);
  const fw = lastN.filter(m => m.result === "W").length, fd = lastN.filter(m => m.result === "D").length, fl = lastN.filter(m => m.result === "L").length;
  let streak = 0; const tail = lastN[lastN.length - 1];
  if (tail) { for (let i = lastN.length - 1; i >= 0 && lastN[i].result === tail.result; i--) streak++; }
  const streakTxt = tail ? (tail.result === "W" ? streak + "连胜" : tail.result === "L" ? streak + "连败" : streak + "连平") : "";
  const lm0 = matches[matches.length - 1];
  const lmPl = lm0 ? (STATE.playerMatches || []).filter(x => x.match_id === lm0.match_id) : [];
  const scorers0 = lmPl.filter(x => (x.goals || 0) > 0).map(x => esc(x.player) + " " + x.goals + "球").join(" · ");
  const mom0 = lmPl.filter(x => x.mom).map(x => esc(x.player)).join("、");
  const latestBody = pmMissing && !lmPl.length
    ? "球员数据暂缺"
    : (scorers0 ? "进球：" + scorers0 : "本场无进球") + (mom0 ? " · 本场最佳：" + mom0 : "");
  const latestCard = lm0 ? `
    <div class="card latest-card clickable" data-openmatch="${esc(lm0.match_id)}" title="点击查看比赛详情">
      <div class="g-sec-head" style="margin-bottom:6px"><b>${ic("zap", 15)} 最新一场</b><span class="hint">${esc(lm0.date_bj)} ${esc(lm0.time_bj)} · ${esc(lm0.match_type)} <span class="lc-go">详情 ›</span></span></div>
      <div class="latest-score">${TEAM_ZH} <b>${num(lm0.score_for)} : ${num(lm0.score_against)}</b> ${esc(lm0.opponent)}
        <span class="badge ${["W","D","L"].includes(lm0.result) ? lm0.result : ""}">${lm0.result === "W" ? "胜" : lm0.result === "D" ? "平" : "负"}</span></div>
      <div class="hint">${latestBody}</div>
    </div>` : "";
  const myP = players.find(x => x.name === STATE.myPlayer) || null;
  const myRank = myP ? ranking.findIndex(r => r.player === myP.name) : -1;
  const myTotal = myRank >= 0 ? (ranking[myRank] || {}).total : null;
  const myT = myP ? Object.assign({}, canonicalStats(myP.name), myP.tracked || {}) : null;
  const personalCard = `
    <div class="card">
      <div class="g-sec-head" style="margin-bottom:6px"><b>${ic("user", 15)} 我的速览 ${scopeTag(SCOPE_ARCH, "已录入归档、且实际出场（minutes>0）的场次；DNP 不计")}</b>
        <select class="g-input" id="myPlayerSel" aria-label="选择我的球员">
          <option value="">选择我是谁</option>
          ${players.map(x => `<option value="${esc(x.name)}" ${myP && x.name === myP.name ? "selected" : ""}>${esc(x.name)}</option>`).join("")}
        </select></div>
      ${myP ? `<div class="statline">
        <div><div class="num">${num(myT.goals)}</div><div class="lbl">进球</div></div>
        <div><div class="num">${num(myT.assists)}</div><div class="lbl">助攻</div></div>
        <div><div class="num">${fmt(myT.avg_rating)}</div><div class="lbl">场均评分</div></div>
        <div><div class="num">${myRank >= 0 ? "第" + (myRank + 1) : "—"}</div><div class="lbl">队内实力榜</div></div>
      </div>${playerFormStrip(myP.name)}
      <div class="p-actions" style="margin-top:8px">
        <span class="hint" style="flex:1;align-self:center">已录入 ${num(myT.matches)} 场 · 官方赛季 ${num(myP.season && myP.season.games)} 场 · 实力榜综合分 ${fmt(myTotal)}</span>
        <span class="chip chip-ic" id="myOpenCard">${ic("user", 13)} 查看我的档案</span>
      </div>` : `<div class="hint">选一次你是谁，下次打开直接看自己的数据和队内位次。</div>`}
    </div>`;
  const rankRows = ranking.map((r, i) => `
        <div class="rank-row">
          <div class="rank-num ${i === 0 ? "gold" : ""}">${i + 1}</div>
          <div class="rank-bar">
            <div class="rank-name">${esc(r.player)}</div>
            <div class="rank-progress"><i style="width:${Math.min(100, Number(r.total) || 0)}%"></i></div>
          </div>
          <div class="rank-score">${fmt(r.total)}</div>
        </div>`).join("");
  const dimsTable = ranking.length ? `
      <details class="rank-more">
        <summary>查看分项与样本（公式 ${esc((STATE.ranking && STATE.ranking.formula_version) || "v3.1")} · ${esc((STATE.ranking && STATE.ranking.scope) || SCOPE_ARCH)}）</summary>
        <div class="table-scroll"><table><thead><tr><th>球员</th><th>进攻</th><th>评分</th><th>效率</th><th>稳定</th><th>胜率</th><th>样本</th></tr></thead>
        <tbody>${ranking.map(r => `<tr><td>${esc(r.player)}</td><td>${fmt(r.dims && r.dims.attack)}</td><td>${fmt(r.dims && r.dims.rating)}</td><td>${fmt(r.dims && r.dims.eff)}</td><td>${fmt(r.dims && r.dims.stab)}</td><td>${fmt(r.dims && r.dims.win)}%</td><td>${num(r.sample_n)} 场</td></tr>`).join("")}</tbody></table></div>
      </details>` : "";
  el.innerHTML = `
    ${latestCard}
    ${personalCard}
    <div class="hero-card">
      <div class="hero-top">
        <span class="hero-kicker">${scopeTag(SCOPE_OFFICIAL, "FCClub 官方赛季数据，含未归档场次")} 战绩</span>
        <span class="hero-badge">第 ${s.current_division} 级${s.best_division && s.best_division !== s.current_division ? " · 最佳第 " + s.best_division + " 级" : ""}</span>
        <span class="hero-minis">
          <span class="hero-mini">积分 <b>${s.points}</b></span>
          <span class="hero-mini">SR <b>${s.skill_rating}</b></span>
        </span>
      </div>
      <div class="hero-record">
        <span class="hero-w">${s.wins}</span><span class="hero-sep">-</span><span class="hero-d">${s.draws}</span><span class="hero-sep">-</span><span class="hero-l">${s.losses}</span>
        <span class="hero-goals">进 <b>${s.goals_for}</b> : 失 <b>${s.goals_against}</b></span>
      </div>
      <div class="hero-sub">胜-平-负 · 官方赛季共 ${num(s.games_played)} 场（联赛 ${num(s.league_appearances)} · 季后赛 ${num(s.playoff_appearances)}）· 已录入逐场 ${total} 场${s.games_played !== total ? "，差额为未归档场次" : ""}；下方逐场分析均使用「${SCOPE_ARCH}」口径。</div>
      <div class="hero-form-row">
        <div class="form-strip">${lastN.map(m => `<span class="form-sq ${m.result}" title="${esc(m.date_bj)} ${esc(m.opponent)} ${m.score_for}-${m.score_against}">${m.result === "W" ? "胜" : m.result === "D" ? "平" : "负"}</span>`).join("")}</div>
        <span class="hint">近 ${lastN.length} 场 ${fw}胜${fd}平${fl}负${streakTxt ? " · " + streakTxt : ""}</span>
      </div>
    </div>

    <div class="quick-grid">
      <div class="quick-tile" data-go="players">${ic("users", 20)}<b>球员</b><span>档案 · 对比 · 雷达</span></div>
      <div class="quick-tile" data-go="leaders">${ic("trophy", 20)}<b>榜单</b><span>进球/评分/胜率</span></div>
      <div class="quick-tile" data-go="grounds">${ic("sliders-horizontal", 20)}<b>加点</b><span>The Grounds 模拟器</span></div>
    </div>

    <div class="card">
      <h2 class="h-ic">${ic("bar-chart-3", 16)} 已录入数据 ${scopeTag(SCOPE_ARCH, "逐场归档且 minutes>0；不含 0 分钟记录")} <span class="hint">（${windowLabel(win, total)}）</span></h2>
      <div class="chips" id="winChips">
        ${WIN_OPTS.map(([k, label]) => `<span class="chip ${win === k ? "on" : ""}" data-win="${k}">${label}</span>`).join("")}
      </div>
      <div class="statline">
        <div><div class="num">${a.w}-${a.d}-${a.l}</div><div class="lbl">胜-平-负</div></div>
        <div><div class="num">${a.gf}:${a.ga}</div><div class="lbl">进:失</div></div>
        <div><div class="num">${pct(a.shot_conv_pct)}</div><div class="lbl">射门转化</div></div>
        <div><div class="num">${pct(a.possession_pct)}</div><div class="lbl">控球率</div></div>
      </div>
      ${kv("场均进球 / 失球", `${a.gf_per_game} / ${a.ga_per_game}`)}
      ${kv("场均射门 / 被射门", `${a.shots_per_game} / ${a.shots_against_per_game}`)}
      ${kv("场均射门差", a.shot_diff_per_game)}
      ${kv("射门转化 / 对手", `${pct(a.shot_conv_pct)} / ${pct(a.opp_shot_conv_pct)}`)}
      ${kv("传球成功率 / 对手", `${pct(a.pass_pct)} / ${pct(a.opp_pass_pct)}`)}
      ${kv("场均抢断 / 抢断成功率", `${a.tackles_per_game} / ${pct(a.tackle_pct)}`)}
      ${kv("场均评分 / 对手", `${fmt(a.avg_rating, 2)} / ${fmt(a.opp_avg_rating, 2)}`)}
    </div>

    <div class="card">
      ${lm0 ? reportCardHtml(lm0, lmPl, pmMissing) : `<div class="empty">暂无比赛数据</div>`}
    </div>

    <div class="card">
      <h2 class="h-ic">${ic("medal", 16)} 队内实力榜 ${scopeTag(SCOPE_ARCH, "仅实际出场；权重与算法见下方")} <span class="hint">（综合评分，实验性）</span></h2>
      <div class="rank-list">${rankRows || `<div class="empty">暂无实力榜数据</div>`}</div>
      ${renderRankNote()}
      ${dimsTable}
    </div>

    <div class="card" style="padding:10px 14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span class="hint">当前版本 V${esc(currentAppVersion().name)}</span>
        <span class="chip" id="btnCheckUpdate">检查更新</span>
      </div>
    </div>`;
  el.querySelectorAll("#winChips .chip").forEach(ch => ch.addEventListener("click", () => {
    haptic("LIGHT");
    STATE.matchWindow = ch.dataset.win;
    renderOverview();
  }));
  el.querySelectorAll(".quick-tile").forEach(q => q.addEventListener("click", () => { haptic("LIGHT"); switchView(q.dataset.go); }));
  bindCopyReport(el);
  const mySel = el.querySelector("#myPlayerSel");
  if (mySel) mySel.addEventListener("change", () => {
    haptic("LIGHT");
    STATE.myPlayer = mySel.value;
    try { localStorage.setItem("wf_my_player", mySel.value); } catch (e) {}
    renderOverview();
  });
  const myOpen = el.querySelector("#myOpenCard");
  if (myOpen) myOpen.addEventListener("click", () => { haptic("LIGHT"); openPlayer(STATE.myPlayer); });
  el.querySelectorAll("[data-openmatch]").forEach(c => c.addEventListener("click", () => { haptic("LIGHT"); openMatchFromLatest(c.dataset.openmatch); }));
  const chk = el.querySelector("#btnCheckUpdate");
  if (chk) chk.addEventListener("click", () => checkAppUpdate(true));
}

/* ---------------- 比赛 ---------------- */
function openMatchFromLatest(id) {
  STATE.matchFilter = "all"; STATE.matchResult = "all"; STATE.matchQuery = "";
  STATE.openMatchId = null;
  renderMatches();
  switchView("matches");
  if (STATE._openTimer) clearTimeout(STATE._openTimer);
  STATE._openTimer = setTimeout(() => {
    STATE._openTimer = null;
    if (STATE.view !== "matches") return;
    if (!STATE.matches.some(m => m.match_id === id)) return;
    toggleMatchDetail(id);
    const box = document.getElementById("md-" + id);
    if (box) { const row = box.closest(".match-row"); if (row && row.scrollIntoView) row.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }, 80);
}
function matchRowHtml(m) {
  const res = ["W", "D", "L"].includes(m.result) ? m.result : "";
  return `
        <div class="card match-row" data-id="${esc(m.match_id)}" role="button" tabindex="0" aria-expanded="false">
          <div class="match-head">
            <div>
              <div class="opp">${esc(m.opponent)}</div>
              <div class="hint">${esc(m.date_bj)} ${esc(m.time_bj)} · ${esc(m.match_type)} · ${num(m.players_for)}v${num(m.players_against)}</div>
            </div>
            <div class="match-score">
              <div class="ms-num">${num(m.score_for)}-${num(m.score_against)}</div>
              <span class="badge ${res}">${m.result === "W" ? "胜" : m.result === "D" ? "平" : "负"}</span>
              <span class="m-chev">${ic("chevron-down", 17)}</span>
            </div>
          </div>
          <div class="match-detail" id="md-${esc(m.match_id)}"></div>
        </div>`;
}
function filteredMatches() {
  const q = (STATE.matchQuery || "").trim().toLowerCase();
  const r = STATE.matchResult || "all";
  return STATE.matches.slice().reverse().filter(m =>
    (STATE.matchFilter === "all" || m.match_type === STATE.matchFilter) &&
    (r === "all" || m.result === r) &&
    (!q || String(m.opponent || "").toLowerCase().includes(q) ||
      String(m.date_bj || "").includes(q) || String(m.match_type || "").includes(q)));
}
function renderMatchList() {
  const box = $("#matchList"); if (!box) return;
  const filtered = filteredMatches();
  const filteredIds = new Set(filtered.map(m => m.match_id));
  if (STATE.openMatchId && !filteredIds.has(STATE.openMatchId)) STATE.openMatchId = null;
  box.innerHTML = (filtered.length ? filtered.map(matchRowHtml).join("")
    : `<div class="empty">没有符合条件的比赛，换个关键词试试</div>`)
    + `<div class="hint" style="text-align:center;padding:6px 0">共 ${filtered.length} 场</div>`;
  box.querySelectorAll(".match-row").forEach(row => {
    row.addEventListener("click", e => {
      if (e.target.closest(".match-detail") || e.target.closest(".chip")) return;
      haptic("LIGHT"); toggleMatchDetail(row.dataset.id);
    });
    row.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest("button, a, input, summary")) {
        e.preventDefault(); haptic("LIGHT"); toggleMatchDetail(row.dataset.id);
      }
    });
  });
  // Preserve an expanded match across refresh/filter re-render.
  if (STATE.openMatchId) {
    const row = Array.from(box.querySelectorAll(".match-row")).find(r => r.dataset.id === STATE.openMatchId);
    if (row) toggleMatchDetail(STATE.openMatchId);
  }
}
function renderMatches() {
  const el = $("#view-matches");
  el.innerHTML = `
    <div class="search-row">${ic("search", 16)}<input id="matchSearch" type="search" placeholder="搜对手 / 日期，如 Missis 或 2026-12" value="${esc(STATE.matchQuery || "")}" aria-label="搜索比赛"></div>
    <div class="chips">
      ${["all", "联赛", "季后赛"].map(t => `<span class="chip ${STATE.matchFilter === t ? "on" : ""}" data-f="${t}">${t === "all" ? "全部" : t}</span>`).join("")}
      <span class="chip-sep" aria-hidden="true"></span>
      ${[["all", "全部"], ["W", "胜"], ["D", "平"], ["L", "负"]].map(([k, l]) => `<span class="chip ${STATE.matchResult === k ? "on" : ""}" data-r="${k}">${l}</span>`).join("")}
    </div>
    <div id="matchList"></div>`;
  el.querySelectorAll(".chip[data-f]").forEach(ch => ch.addEventListener("click", () => { haptic("LIGHT"); STATE.matchFilter = ch.dataset.f; renderMatches(); }));
  el.querySelectorAll(".chip[data-r]").forEach(ch => ch.addEventListener("click", () => { haptic("LIGHT"); STATE.matchResult = ch.dataset.r; renderMatches(); }));
  const inp = el.querySelector("#matchSearch");
  if (inp) inp.addEventListener("input", () => { STATE.matchQuery = inp.value; renderMatchList(); });
  renderMatchList();
}

/* ---------------- 自动战报 ---------------- */
function genMatchReportLines(m, pl, playerDataMissing) {
  const L = [];
  const verb = m.result === "W" ? "战胜" : m.result === "D" ? "战平" : "不敌";
  L.push(`【${m.date_bj} · ${m.match_type}】${TEAM_ZH} ${m.score_for}:${m.score_against} ${verb} ${m.opponent}。`);
  L.push(`全队控球率 ${pct(m.possession_pct)}，传球成功率 ${pct(m.pass_pct)}（对手 ${pct(m.opp_pass_pct)}），射门 ${m.shots_for} 次（转化率 ${pct(m.shot_conv_pct)}）。`);
  const noPlayers = !!playerDataMissing && !(pl && pl.length);
  if (noPlayers) {
    L.push("球员逐场数据暂缺，本段仅含球队数据。");
  } else {
    const scorers = pl.filter(p => (p.goals || 0) > 0).map(p => `${p.player}（${p.goals}球${p.assists ? "，" + p.assists + "助攻" : ""}）`);
    if (scorers.length) L.push(`进球：${scorers.join("、")}。`);
    else L.push("本场无进球。");
    const mom = pl.filter(p => p.mom).map(p => p.player);
    if (mom.length) L.push(`本场最佳：${mom.join("、")}。`);
    const rated = pl.filter(p => p.rating != null);
    if (rated.length) {
      const best = rated.reduce((a, b) => (Number(b.rating) > Number(a.rating) ? b : a));
      L.push(`全队最高评分 ${best.player}（${fmt(best.rating)}）。`);
    }
    if (pl.some(p => (p.goals || 0) >= 3)) L.push("上演帽子戏法！");
  }
  if (Number(m.score_against) === 0) L.push("后防线完成零封，防守端表现出色。");
  if (Number(m.possession_pct) >= 60) L.push("球队牢牢掌控比赛节奏。");
  if (m.result === "L" && Math.abs(Number(m.goal_diff)) === 1) L.push("一球惜败，把握机会能力有待提升。");
  if (m.result === "W" && Number(m.goal_diff) >= 3) L.push("一场大胜，进攻端多点开花。");
  if (m.result === "D") L.push("双方势均力敌，握手言和。");
  const idx = STATE.matches.findIndex(x => x.match_id === m.match_id);
  const recent = STATE.matches.slice(Math.max(0, idx - 4), idx + 1).map(x => x.result);
  const w = recent.filter(r => r === "W").length, d = recent.filter(r => r === "D").length, l = recent.filter(r => r === "L").length;
  L.push(`近${recent.length}场 ${w}胜${d}平${l}负。`);
  return L;
}
function reportCardHtml(m, pl, playerDataMissing) {
  if (!m) return `<div class="empty">暂无比赛数据</div>`;
  const lines = genMatchReportLines(m, pl, playerDataMissing);
  const id = esc(m.match_id);
  return `<div class="report-card">
    <div class="g-sec-head" style="margin-bottom:6px"><b class="rp-title">${ic("newspaper", 15)} 赛后战报 · ${esc(m.date_bj)} ${esc(m.match_type)} · ${esc(m.opponent)} ${m.score_for}:${m.score_against}</b>
      <span class="rp-actions">
        <span class="chip chip-ic" data-copyreport="${id}">${ic("copy", 13)} 复制</span>
        <span class="chip chip-ic" data-sharereport="${id}">${ic("share-2", 13)} 分享</span>
      </span></div>
    <div class="report-text">${lines.map(l => esc(l)).join("<br>")}</div>
  </div>`;
}
function fallbackCopy(text) {
  let ok = false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    ok = document.execCommand("copy") === true;
    document.body.removeChild(ta);
  } catch (e) { ok = false; }
  return ok;
}
function copyText(text, tipEl) {
  if (tipEl && tipEl.dataset && tipEl.dataset.copyBusy === "1") return;
  const done = () => {
    haptic("LIGHT");
    if (tipEl) {
      tipEl.dataset.copyBusy = "1";
      const o = tipEl.innerHTML;
      tipEl.innerHTML = ic("check", 13) + " 已复制";
      setTimeout(() => { tipEl.innerHTML = o; delete tipEl.dataset.copyBusy; }, 1500);
    }
  };
  const fail = () => { showToast("复制失败，请长按文本手动复制"); };
  const tryFallback = () => { if (fallbackCopy(text)) done(); else fail(); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, tryFallback);
  } else tryFallback();
}
function bindCopyReport(scopeEl) {
  scopeEl.querySelectorAll("[data-copyreport]").forEach(b => b.addEventListener("click", e => {
    e.stopPropagation();
    const el = e.target.closest("[data-copyreport]");
    if (!el) return;
    const id = el.dataset.copyreport;
    const m = STATE.matches.find(x => x.match_id === id);
    const pl = (STATE.playerMatches || []).filter(x => x.match_id === id);
    const pmMissing = (STATE.missing || []).includes("player_matches") && !pl.length;
    if (m) copyText(genMatchReportLines(m, pl, pmMissing).join("\n"), el);
  }));
  scopeEl.querySelectorAll("[data-sharereport]").forEach(b => b.addEventListener("click", e => {
    e.stopPropagation();
    const el = e.target.closest("[data-sharereport]");
    if (!el) return;
    const id = el.dataset.sharereport;
    const m = STATE.matches.find(x => x.match_id === id);
    const pl = (STATE.playerMatches || []).filter(x => x.match_id === id);
    if (!m) return;
    const pmMissing = (STATE.missing || []).includes("player_matches") && !pl.length;
    const text = genMatchReportLines(m, pl, pmMissing).join("\n");
    if (!nativeShare("野球连战报", text, el)) copyText(text, el);
  }));
}

function toggleMatchDetail(id, preserve) {
  const box = $("#md-" + id);
  if (!box) return;
  const row = box.closest(".match-row");
  if (box.classList.contains("open")) {
    box.classList.remove("open"); box.innerHTML = "";
    if (row) { row.classList.remove("open"); row.setAttribute("aria-expanded", "false"); }
    if (!preserve) STATE.openMatchId = null;
    return;
  }
  box.classList.add("open");
  if (row) { row.classList.add("open"); row.setAttribute("aria-expanded", "true"); }
  STATE.openMatchId = id;
  const m = STATE.matches.find(x => x.match_id === id);
  if (!m) return;
  const pl = (STATE.playerMatches || []).filter(x => x.match_id === id);
  const pmMissing = (STATE.missing || []).includes("player_matches") && !pl.length;
  box.innerHTML = `
    ${reportCardHtml(m, pl, pmMissing)}
    <h3>球队数据</h3>
    <div class="table-scroll"><table><tbody>
      <tr><td>控球率</td><td>${pct(m.possession_pct)}</td></tr>
      <tr><td>射门 / 被射门</td><td>${num(m.shots_for)} / ${num(m.shots_against)}</td></tr>
      <tr><td>射门差</td><td>${num(m.shot_diff)}</td></tr>
      <tr><td>射门转化 / 对手</td><td>${pct(m.shot_conv_pct)} / ${pct(m.opp_shot_conv_pct)}</td></tr>
      <tr><td>传球成功率 / 对手</td><td>${pct(m.pass_pct)} / ${pct(m.opp_pass_pct)}</td></tr>
      <tr><td>传球 / 对手传球</td><td>${num(m.passes_made)}/${num(m.passes_att)} · ${num(m.opp_passes_made)}/${num(m.opp_passes_att)}</td></tr>
      <tr><td>抢断 / 对手抢断</td><td>${num(m.tackles_made)}/${num(m.tackle_att)} · ${num(m.opp_tackles_made)}/${num(m.opp_tackle_att)}</td></tr>
      <tr><td>抢断成功率 / 对手</td><td>${pct(m.tackle_pct)} / ${pct(m.opp_tackle_pct)}</td></tr>
      <tr><td>场均评分 / 对手</td><td>${fmt(m.avg_rating)} / ${fmt(m.opp_avg_rating)}</td></tr>
      <tr><td>人数 / 时长 / 对手SR</td><td>${num(m.players_for)}v${num(m.players_against)} · ${num(m.duration_min)}′ · ${fmt(m.opponent_sr, 0)}</td></tr>
    </tbody></table></div>
    <h3>球员数据 ${scopeTag(SCOPE_ARCH, "仅实际出场；未出场行不计入个人统计")}</h3>
    ${pmMissing ? `<div class="empty">球员逐场数据暂缺，暂无本场球员表。</div>` : `<div class="table-scroll"><table class="sticky-first"><thead><tr><th>球员</th><th>位置</th><th>分钟</th><th>评分</th><th>球</th><th>助</th><th>射</th><th>传球</th><th>传球%</th><th>抢断</th><th>抢断%</th><th>MOTM</th><th>红牌</th><th>原型</th></tr></thead>
    <tbody>${pl.map(p => `<tr class="${isPlayed(p) ? "" : "dnp"}"><td>${esc(p.player)}</td><td>${posCn(p.pos)}</td><td>${isPlayed(p) ? num(p.minutes) : "0（未出场）"}</td><td>${isPlayed(p) ? fmt(p.rating) : "—"}</td><td>${isPlayed(p) ? num(p.goals) : "—"}</td><td>${isPlayed(p) ? num(p.assists) : "—"}</td><td>${isPlayed(p) ? num(p.shots) : "—"}</td><td>${isPlayed(p) ? num(p.passes_made) + "/" + num(p.passes_att) : "—"}</td><td>${isPlayed(p) ? pct(p.pass_pct) : "—"}</td><td>${isPlayed(p) ? num(p.tackles_made) + "/" + num(p.tackle_att) : "—"}</td><td>${isPlayed(p) ? pct(p.tackle_pct) : "—"}</td><td>${p.mom ? "★" : ""}</td><td>${p.red_cards || ""}</td><td>${esc(ARCH[p.archetype_id] || p.archetype_id || "—")}</td></tr>`).join("")}</tbody></table></div>`}`;
  bindCopyReport(box);
}


/* ---------------- 球员 ---------------- */
function renderPlayers() {
  const el = $("#view-players");
  const players = Array.isArray(STATE.players) ? STATE.players : [];
  // Drop selections that disappeared after a partial refresh.
  STATE.compareSel = (STATE.compareSel || []).filter(n => players.some(p => p.name === n));
  el.innerHTML = `<div class="chips">
    ${[["list", "列表"], ["compare", "对比"], ["radar", "雷达"]].map(([k, l]) => `<span class="chip ${STATE.playersMode === k ? "on" : ""}" data-pm="${k}">${l}</span>`).join("")}
  </div><div id="playersBody"></div>`;
  el.querySelectorAll("[data-pm]").forEach(c => c.addEventListener("click", () => { STATE.playersMode = c.dataset.pm; renderPlayers(); }));
  const body = $("#playersBody");
  if (!players.length) { body.innerHTML = `<div class="card empty">暂无球员数据：数据可能尚未同步或未能加载。</div>`; return; }
  if (STATE.playersMode === "compare") renderCompareInto(body);
  else if (STATE.playersMode === "radar") renderRadars(body);
  else renderPlayerList(body);
}
function renderPlayerList(body) {
  body.innerHTML = STATE.players.map(p => {
    const s = p.season || {};
    const t = Object.assign({}, canonicalStats(p.name), p.tracked || {});
    const officialLine = s.games ? `官方赛季（${num(s.games)} 场）：${num(s.goals)} 球 · ${num(s.assists)} 助 · 评分 ${fmt(s.rating)}` : "官方赛季数据暂缺";
    return `
    <div class="card player-card" data-name="${esc(p.name)}">
      <div class="player-head">
        <div class="avatar">${esc(p.name).slice(0, 2).toUpperCase()}</div>
        <div class="player-meta">
          <div class="player-name">${esc(p.name)} <span class="hint">${esc(p.pro_name)}</span></div>
          <div class="player-sub">${esc(p.position)} · ${num(p.overall)} 总评 · ${num(p.height)}cm · ${scopeTag(SCOPE_ARCH)} ${num(t.matches)} 场（在队记录 ${num(t.records)} · 未出场 ${num(t.dnp)}）</div>
        </div>
      </div>
      <div class="statline">
        <div><div class="num">${num(t.goals)}</div><div class="lbl">进球</div></div>
        <div><div class="num">${num(t.assists)}</div><div class="lbl">助攻</div></div>
        <div><div class="num">${fmt(t.avg_rating)}</div><div class="lbl">评分（分钟加权）</div></div>
        <div><div class="num">${num(s.power_score)}</div><div class="lbl">Power（官方赛季）</div></div>
      </div>
      <div class="hint" style="margin-top:8px">${officialLine}</div>
    </div>`;
  }).join("");
  body.querySelectorAll(".player-card").forEach(c => c.addEventListener("click", () => { haptic("LIGHT"); openPlayer(c.dataset.name); }));
}

function playerFormStrip(name) {
  // Only actual appearances; DNP rows (minutes=0) never count as form/streak.
  const rows = playedRowsOf(name).slice(-10);
  if (!rows.length) return `<div class="hint">暂无实际出场数据</div>`;
  let streak = 0; const tail = rows[rows.length - 1];
  if (tail) { for (let i = rows.length - 1; i >= 0 && rows[i].result === tail.result; i--) streak++; }
  const streakTxt = tail ? (tail.result === "W" ? streak + "连胜" : tail.result === "L" ? streak + "连败" : streak + "连平") : "";
  const w = rows.filter(r => r.result === "W").length, d = rows.filter(r => r.result === "D").length, l = rows.filter(r => r.result === "L").length;
  return `<div class="form-strip">${rows.map(m => `<span class="form-sq ${m.result}" title="${esc(m.date_bj)} ${esc(m.opponent)} ${m.score_for}-${m.score_against}">${m.result === "W" ? "胜" : m.result === "D" ? "平" : "负"}</span>`).join("")}</div>
    <div class="hint">近 ${rows.length} 次出场 ${w}胜${d}平${l}负${streakTxt ? " · " + streakTxt : ""} ${scopeTag(SCOPE_ARCH)}</div>`;
}

function posCn(p) {
  const map = { forward: "前锋", midfielder: "中场", defender: "后卫", goalkeeper: "门将", fwd: "前锋", mid: "中场", def: "后卫", gk: "门将" };
  return map[p] || esc(p || "—");
}

function openModal(label) {
  const m = $("#modal"); if (!m) return;
  if (m.classList.contains("hidden")) STATE._lastFocus = document.activeElement;
  m.classList.remove("hidden");
  m.setAttribute("aria-label", label || "弹窗");
  document.body.classList.add("modal-open");
  const close = $("#modalClose");
  if (close && close.focus) setTimeout(() => { try { close.focus(); } catch (e) {} }, 0);
}
function closeModal() {
  const m = $("#modal"), box = $("#modalBox");
  if (!m || !box) return;
  box.style.transition = ""; box.style.transform = "";
  m.classList.add("hidden");
  m.removeAttribute("aria-label");
  document.body.classList.remove("modal-open");
  box.innerHTML = "";
  const prev = STATE._lastFocus;
  STATE._lastFocus = null;
  if (prev && prev.focus && document.contains(prev)) { try { prev.focus(); } catch (e) {} }
}
function trapModalTab(e) {
  const m = $("#modal"); if (!m || m.classList.contains("hidden") || e.key !== "Tab") return;
  const nodes = $$('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])', m).filter(el => !el.disabled && el.offsetParent !== null);
  if (!nodes.length) return;
  const first = nodes[0], last = nodes[nodes.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

function openPlayer(name) {
  const p = (STATE.players || []).find(x => x.name === name);
  if (!p) return;
  const s = p.season || {};
  const d = p.detail || {};
  const allRows = allRowsOf(name);
  const played = allRows.filter(isPlayed);
  const st = canonicalStats(name);
  const pctile = d.percentiles || {};
  const tr = (d.trend || []).slice(-6);
  const byp = d.by_position || [];
  const radar = (buildRadars().find(x => x.p.name === name) || {}).vals || null;
  const tbl = (inner) => `<div class="table-scroll"><table><tbody>${inner}</tbody></table></div>`;
  const archCount = {};
  allRows.forEach(r => { const k = r.archetype_id; if (k != null) archCount[k] = (archCount[k] || 0) + 1; });
  const commonArch = Object.entries(archCount).sort((a, b) => b[1] - a[1])[0];
  const archId = d.archetype_id != null ? d.archetype_id : (commonArch ? Number(commonArch[0]) : null);
  const archLabel = archId != null ? (ARCH[archId] || String(archId)) : "—";
  const archIsCommon = d.archetype_id == null && archId != null;
  const ge7 = played.filter(r => r.rating != null && Number(r.rating) >= 7).length;
  const ge8 = played.filter(r => r.rating != null && Number(r.rating) >= 8).length;
  const ge7Pct = played.length ? ge7 / played.length * 100 : null;
  const ge8Pct = played.length ? ge8 / played.length * 100 : null;
  const mins90 = st.minutes ? st.minutes / 90 : 0;
  const g90 = mins90 ? st.goals / mins90 : null;
  const a90 = mins90 ? st.assists / mins90 : null;
  const pass90 = mins90 ? st.passes_made / mins90 : null;
  const tackle90 = mins90 ? st.tackles_made / mins90 : null;
  const hasPct = Object.values(pctile).some(v => v !== null && v !== undefined);
  const dnpCount = st.dnp;
  $("#modalBox").innerHTML = `
    <div class="sheet-handle" aria-hidden="true"></div>
    <button class="modal-close" id="modalClose" aria-label="关闭">${ic("x", 18)}</button>
    <div class="player-head">
      <div class="avatar">${esc(p.name).slice(0, 2).toUpperCase()}</div>
      <div class="player-meta">
        <div class="player-name">${esc(p.name)} <span class="hint">${esc(p.pro_name || "")}</span></div>
        <div class="player-sub">${esc(p.position || "—")} · 总评 ${num(p.overall)} · 身高 ${num(p.height)}cm · ${archIsCommon ? "常用原型" : "资料原型"} ${esc(archLabel)}</div>
      </div>
    </div>
    <div class="p-actions"><span class="chip chip-ic" id="btnSetMy">${ic("user", 13)} ${p.name === STATE.myPlayer ? "已是我的球员" : "设为我的球员"}</span></div>
    <div class="p-stats">
      <div><div class="num">${num(st.goals)}</div><div class="lbl">进球</div></div>
      <div><div class="num">${num(st.assists)}</div><div class="lbl">助攻</div></div>
      <div><div class="num">${fmt(st.avg_rating, 2)}</div><div class="lbl">评分（分钟加权）</div></div>
      <div><div class="num">${num(st.motm)}</div><div class="lbl">MOTM</div></div>
    </div>
    <div class="hint" style="margin:6px 0 2px">${scopeTag(SCOPE_ARCH)} 实际出场 ${num(st.matches)} 场 · 在队记录 ${num(st.records)} 条（未出场 ${num(dnpCount)}）· 官方赛季 ${num(s.games)} 场</div>
    <div class="p-block"><h3>${ic("activity", 14)} 近期状态 <span class="hint">（最近 10 次实际出场）</span></h3>${playerFormStrip(name)}</div>
    ${radar ? `<div class="p-block"><h3>${ic("radar", 14)} 队内相对画像 <span class="hint">（虚线＝队内均值；50=均值，仅 5 人参照）</span></h3><div class="radar-card">${radarSvg(radar, 240)}</div></div>` : ""}
    <details class="g-fold" open><summary>已录入·实际出场（${num(st.matches)} 场 / ${num(st.minutes)} 分钟）</summary>${tbl(`
      <tr><td>进球 / 助攻</td><td>${num(st.goals)} / ${num(st.assists)}</td><td>G+A</td><td>${num(st.goals + st.assists)}</td></tr>
      <tr><td>每90进球 / 助攻</td><td>${fmt(g90, 2)} / ${fmt(a90, 2)}</td><td>射门</td><td>${num(st.shots)}</td></tr>
      <tr><td>传球</td><td>${num(st.passes_made)}/${num(st.passes_att)}</td><td>传球成功率（合计）</td><td>${pct(st.pass_pct)}</td></tr>
      <tr><td>抢断</td><td>${num(st.tackles_made)}/${num(st.tackle_att)}</td><td>抢断成功率（合计）</td><td>${pct(st.tackle_pct)}</td></tr>
      <tr><td>场均评分（分钟加权）</td><td>${fmt(st.avg_rating, 2)}</td><td>最佳 / 最差</td><td>${fmt(st.best)} / ${fmt(st.worst)}</td></tr>
      <tr><td>MOTM</td><td>${num(st.motm)}</td><td>红牌</td><td>${num(st.red_cards)}</td></tr>`)}</details>
    <details class="g-fold"><summary>官方赛季（${num(s.games)} 场 · 含未归档） ${scopeTag(SCOPE_OFFICIAL)}</summary>${tbl(`
      <tr><td>进球 / 助攻</td><td>${num(s.goals)} / ${num(s.assists)}</td><td>场均 G+A</td><td>${s.games ? fmt((Number(s.goals) + Number(s.assists)) / Number(s.games), 2) : "—"}</td></tr>
      <tr><td>场均评分</td><td>${fmt(s.rating)}</td><td>MOTM</td><td>${num(s.motm)}</td></tr>
      <tr><td>传球成功率</td><td>${pct(s.pass_pct)}</td><td>射门成功率</td><td>${pct(s.shot_pct)}</td></tr>
      <tr><td>抢断成功率</td><td>${pct(s.tackle_pct)}</td><td>胜率</td><td>${pct(s.win_pct)}</td></tr>
      <tr><td>传球数</td><td>${num(s.passes_made)}（${fmt(s.passes_per_game)}/场）</td><td>抢断数</td><td>${num(s.tackles_made)}（${fmt(s.tackles_per_game)}/场）</td></tr>
      <tr><td>Player Power</td><td>${num(s.power_score)}（${esc(s.power_tier || "—")}）</td><td>红牌</td><td>${num(s.red_cards)}</td></tr>`)}</details>
    <details class="g-fold"><summary>每 90 分钟（已录入·实际出场）</summary>${tbl(`
      <tr><td>进球</td><td>${fmt(g90, 2)}</td><td>助攻</td><td>${fmt(a90, 2)}</td></tr>
      <tr><td>传球</td><td>${fmt(pass90, 2)}</td><td>抢断</td><td>${fmt(tackle90, 2)}</td></tr>
      <tr><td>射门</td><td>${fmt(st.shots / (mins90 || 1), 2)}</td><td>场均评分</td><td>${fmt(st.avg_rating, 2)}</td></tr>`)}</details>
    <details class="g-fold"><summary>稳定性 / 百分位</summary>${tbl(`
      <tr><td>最高 / 最低评分</td><td>${fmt(st.best)} / ${fmt(st.worst)}</td><td>≥7 / ≥8 场次比</td><td>${pct(ge7Pct)} / ${pct(ge8Pct)}</td></tr>
      ${hasPct ? `<tr><td>进球百分位（越小越好）</td><td>${fmt(pctile.goals, 0)}</td><td>助攻百分位（越小越好）</td><td>${fmt(pctile.assists, 0)}</td></tr>
      <tr><td>评分百分位（越小越好）</td><td>${fmt(pctile.rating, 0)}</td><td>MOTM 百分位（越小越好）</td><td>${fmt(pctile.motm, 0)}</td></tr>
      <tr><td>场均进球百分位（越小越好）</td><td>${fmt(pctile.goalsPerGame, 0)}</td><td></td><td></td></tr>` : `<tr><td colspan="4" class="hint">FCClub 百分位待补全；上方稳定性已按实际出场重算。</td></tr>`}`)}</details>
    ${byp.length ? `<details class="g-fold"><summary>位置分布（FCClub 详情）</summary><div class="table-scroll"><table><thead><tr><th>位置</th><th>场次</th><th>分钟</th><th>球</th><th>助</th><th>评分</th></tr></thead>
    <tbody>${byp.map(b => `<tr><td>${posCn(b.pos)}</td><td>${num(b.matches)}</td><td>${num(b.minutes)}</td><td>${num(b.goals)}</td><td>${num(b.assists)}</td><td>${fmt(b.avgRating, 2)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
    ${tr.length ? `<details class="g-fold"><summary>趋势（FCClub 赛季快照）</summary><div class="table-scroll"><table><thead><tr><th>场次</th><th>进球</th><th>助攻</th><th>评分</th><th>MOTM</th></tr></thead>
    <tbody>${tr.map(x => `<tr><td>${num(x.games_played)}</td><td>${num(x.goals)}</td><td>${num(x.assists)}</td><td>${fmt(x.rating_ave)}</td><td>${num(x.man_of_the_match)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
    <details class="g-fold"><summary>逐场记录（在队 ${allRows.length} 条 · 实际出场 ${played.length} 场 · 未出场 ${dnpCount}）</summary><div class="table-scroll"><table><thead><tr><th>日期</th><th>对手</th><th>结果</th><th>位置</th><th>分钟</th><th>评分</th><th>球</th><th>助</th><th>射</th><th>传球</th><th>抢断</th></tr></thead>
    <tbody>${allRows.slice().reverse().map(x => `<tr class="${isPlayed(x) ? "" : "dnp"}"><td>${esc(x.date_bj)}</td><td>${esc(x.opponent)}</td><td><span class="badge ${x.result || ""}">${x.result === "W" ? "胜" : x.result === "D" ? "平" : "负"}</span></td><td>${posCn(x.pos)}</td><td>${isPlayed(x) ? num(x.minutes) : "0（未出场）"}</td><td>${isPlayed(x) ? fmt(x.rating) : "—"}</td><td>${isPlayed(x) ? num(x.goals) : "—"}</td><td>${isPlayed(x) ? num(x.assists) : "—"}</td><td>${isPlayed(x) ? num(x.shots) : "—"}</td><td>${isPlayed(x) ? num(x.passes_made) + "/" + num(x.passes_att) : "—"}</td><td>${isPlayed(x) ? num(x.tackles_made) + "/" + num(x.tackle_att) : "—"}</td></tr>`).join("")}</tbody></table></div></details>`;
  openModal(name + " 的球员档案");
  $("#modalClose").addEventListener("click", closeModal);
  const bs = $("#btnSetMy");
  if (bs) bs.addEventListener("click", () => {
    haptic("LIGHT");
    STATE.myPlayer = name;
    try { localStorage.setItem("wf_my_player", name); } catch (e) {}
    showToast("已设为我的球员");
    closeModal();
    if (STATE.view === "overview") renderOverview();
  });
}

/* ---------------- 对比 ---------------- */
const COMPARE_METRICS = [
  { key: "rating", label: "场均评分" }, { key: "goals", label: "进球" },
  { key: "assists", label: "助攻" }, { key: "shots", label: "射门" },
  { key: "passes_made", label: "传球数" }, { key: "pass_pct", label: "传球成功率%" },
  { key: "tackles_made", label: "抢断" },
];
const TABLE_METRICS = [
  ["进球 · 官方赛季", p => (p.season || {}).goals, v => v],
  ["助攻 · 官方赛季", p => (p.season || {}).assists, v => v],
  ["场均评分 · 官方赛季", p => (p.season || {}).rating, v => fmt(v)],
  ["MOTM · 官方赛季", p => (p.season || {}).motm, v => v],
  ["传球成功率 · 官方赛季", p => (p.season || {}).pass_pct, v => pct(v)],
  ["射门成功率 · 官方赛季", p => (p.season || {}).shot_pct, v => pct(v)],
  ["抢断成功率 · 官方赛季", p => (p.season || {}).tackle_pct, v => pct(v)],
  ["每90进球 · 已录入", p => (p.tracked || {}).goals_per90, v => fmt(v, 2)],
  ["每90助攻 · 已录入", p => (p.tracked || {}).assists_per90, v => fmt(v, 2)],
  ["Power · 官方赛季（不计实力榜）", p => (p.season || {}).power_score, v => v],
];

function renderCompareInto(body) {
  const el = body;
  el.innerHTML = `
    <div class="card">
      <h2>选择球员（≥2）</h2>
      <div class="chips">${STATE.players.map(p => `<span class="chip ${STATE.compareSel.includes(p.name) ? "on" : ""}" data-c="${esc(p.name)}">${esc(p.name)}</span>`).join("")}</div>
      <div class="seg">
        <button class="${STATE.compareMode === "table" ? "on" : ""}" data-m="table">数据对比表</button>
        <button class="${STATE.compareMode === "chart" ? "on" : ""}" data-m="chart">折线图</button>
      </div>
      <div id="compareBody"></div>
    </div>`;
  el.querySelectorAll(".chip[data-c]").forEach(ch => ch.addEventListener("click", () => {
    const n = ch.dataset.c; const i = STATE.compareSel.indexOf(n);
    if (i >= 0) STATE.compareSel.splice(i, 1); else STATE.compareSel.push(n);
    renderPlayers();
  }));
  el.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => { STATE.compareMode = b.dataset.m; renderPlayers(); }));
  renderCompareBody();
}

function renderCompareBody() {
  const body = $("#compareBody"); const sel = STATE.compareSel;
  if (sel.length < 2) { body.innerHTML = `<div class="empty">请选择至少 2 名球员进行对比</div>`; return; }
  if (STATE.compareMode === "table") renderCompareTable(body, sel); else renderCompareChart(body, sel);
}

function renderCompareTable(body, sel) {
  const players = sel.map(n => STATE.players.find(p => p.name === n)).filter(Boolean);
  if (players.length < 2) { body.innerHTML = `<div class="empty">请选择至少 2 名有效球员进行对比</div>`; return; }
  const cnt = players.length;
  const rows = TABLE_METRICS.map(([label, get, fmtv]) => {
    const vals = players.map(p => {
      const raw = get(p);
      if (raw === null || raw === undefined || raw === "" || isNaN(Number(raw))) return null;
      return Number(raw);
    });
    const valid = vals.filter(v => v !== null);
    const max = valid.length ? Math.max(...valid) : null;
    const min = valid.length ? Math.min(...valid) : null;
    const cells = vals.map(v => {
      let cls = "";
      if (v !== null && cnt >= 2 && max !== null && max !== min) {
        if (v === max) cls = "cmp-best";
        else if (cnt > 2 && v === min) cls = "cmp-worst";
      }
      return `<td class="${cls}">${v === null ? "—" : fmtv(v)}</td>`;
    }).join("");
    return `<tr><td>${label}</td>${cells}</tr>`;
  }).join("");
  body.innerHTML = `<div class="hint" style="margin:8px 0">官方赛季与已录入口径分开展示；射手/助攻/MOTM 为官方赛季，每90 为已录入·实际出场。图表仅使用「${SCOPE_ARCH}」。</div><div class="table-scroll"><table><thead><tr><th>指标</th>${players.map(p => `<th>${esc(p.name)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function renderCompareChart(body, sel) {
  body.innerHTML = `
    <div class="hint" style="margin:6px 0">数据范围：${scopeTag(SCOPE_ARCH, "逐场归档且实际出场；0 分钟不计入，缺场断开")} 指标：</div>
    <div class="metric-select">
      <div class="chips">${COMPARE_METRICS.map(m => `<span class="chip ${m.key === STATE.compareMetric ? "on" : ""}" data-mk="${m.key}">${m.label}</span>`).join("")}</div>
    </div>
    <div class="chart-box" id="chartBox"></div><div class="legend" id="chartLegend"></div>`;
  body.querySelectorAll(".chip[data-mk]").forEach(ch => ch.addEventListener("click", () => {
    STATE.compareMetric = ch.dataset.mk;
    renderCompareBody();
  }));
  drawChart(sel);
}

function metricValue(pm, key) {
  if (key === "pass_pct") return pm.passes_att > 0 ? +(pm.passes_made / pm.passes_att * 100).toFixed(1) : null;
  return pm[key] ?? null;
}

function drawChart(sel) {
  const box = $("#chartBox"); if (!box) return;
  const order = STATE.matches.map(m => m.match_id);
  const idx = {}; order.forEach((id, i) => idx[id] = i);
  const series = sel.map(name => ({
    name, color: COLORS[sel.indexOf(name) % COLORS.length],
    pts: playedRowsOf(name)
      .map(x => [idx[x.match_id], metricValue(x, STATE.compareMetric)])
      .filter(p => p[0] !== undefined && p[1] !== null && p[1] !== undefined).sort((a, b) => a[0] - b[0]),
  }));
  const allVals = series.flatMap(s => s.pts.map(p => p[1]));
  if (!allVals.length) { box.innerHTML = `<div class="empty">暂无数据</div>`; return; }
  let min = Math.min(...allVals), max = Math.max(...allVals);
  if (STATE.compareMetric === "rating") { min = Math.floor(min); max = Math.ceil(max); } else min = 0;
  if (max === min) max = min + 1;
  const W = 640, H = 300, L = 40, R = 12, T = 14, B = 30, n = Math.max(order.length - 1, 1);
  const X = i => L + i / n * (W - L - R), Y = v => T + (1 - (v - min) / (max - min)) * (H - T - B);
  let grid = "";
  for (let g = 0; g <= 4; g++) { const val = min + (max - min) * g / 4, y = Y(val);
    grid += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="var(--border)"/><text x="${L - 6}" y="${y + 3}" fill="var(--text2)" font-size="10" text-anchor="end">${val === Math.round(val) ? val : val.toFixed(1)}</text>`; }
  // Break the line wherever the player did not appear (or DNP); never connect across gaps.
  const pathFor = (pts) => {
    let d = "", prev = null;
    for (const p of pts) {
      const seg = prev === null || p[0] !== prev + 1;
      d += `${seg ? "M" : "L"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)} `;
      prev = p[0];
    }
    return d.trim();
  };
  const paths = series.map(s => `<path d="${pathFor(s.pts)}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`).join("");
  const dots = series.map(s => s.pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="2.6" fill="${s.color}"/>`).join("")).join("");
  const xlabels = order.length ? `<text x="${X(0)}" y="${H - 10}" fill="var(--text2)" font-size="10">${esc(STATE.matches[0].date_bj)}</text><text x="${X(order.length - 1)}" y="${H - 10}" fill="var(--text2)" font-size="10" text-anchor="end">${esc(STATE.matches[order.length - 1].date_bj)}</text>` : "";
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="300" preserveAspectRatio="none">${grid}${paths}${dots}${xlabels}</svg>`;
  $("#chartLegend").innerHTML = series.map(s => `<span class="item"><span class="dot" style="background:${s.color}"></span>${esc(s.name)}</span>`).join("");
}

/* ---------------- 刷新 & SW ---------------- */
async function refresh() {
  const btn = $("#btnRefresh");
  if (btn) { btn.style.opacity = ".4"; btn.classList.add("spinning"); }
  haptic("LIGHT");
  try {
    if (SAME_ORIGIN) {
      const d = mergeLastGood(await fetchAll(REMOTE_BASE));
      applyData(d, "remote"); renderAll();
    } else {
      try {
        const d = mergeLastGood(await fetchAll(REMOTE_BASE));
        applyData(d, "remote"); renderAll();
      } catch (e) {
        const d = await fetchAll(LOCAL_BASE);
        applyData(d, "local", "联网失败，当前展示内置数据"); renderAll();
      }
    }
    // Refresh grounds data too (parallel; handles error/retry inside)
    try { loadGroundsData(); } catch (e) {}
    haptic("LIGHT");
  } catch (e) {
    STATE.offlineHint = "刷新失败，当前展示上次数据";
    updateStatusBar();
    console.error(e);
  }
  finally { if (btn) { btn.style.opacity = "1"; btn.classList.remove("spinning"); } }
}
function renderAll() { renderOverview(); renderMatches(); renderPlayers(); switchView(STATE.view); }
function initSW() {
  if (!("serviceWorker" in navigator)) return;
  // 原生 APK：页面资源随安装包打包，不需要 SW；同时清理历史 SW 缓存，避免升级后仍显示旧版本
  if (IS_NATIVE) {
    try {
      navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
      if (window.caches && caches.keys) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});
    } catch (e) {}
    return;
  }
  // 网页版：SW 接管新版本后自动刷新一次，避免“升级后仍显示旧版本”
  let swReloaded = false;
  try {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (swReloaded) return;
      try { if (sessionStorage.getItem("wf_sw_reloaded")) return; sessionStorage.setItem("wf_sw_reloaded", "1"); } catch (e) {}
      swReloaded = true;
      location.reload();
    });
  } catch (e) {}
  navigator.serviceWorker.register("./sw.js").then(reg => {
    try { reg.update(); } catch (e) {}
    try {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") { try { reg.update(); } catch (e) {} }
      });
    } catch (e) {}
    // 允许本会话后续再次触发更新接管
    setTimeout(() => { try { sessionStorage.removeItem("wf_sw_reloaded"); } catch (e) {} }, 4000);
  }).catch(() => {});
}

/* ---------------- 原生：返回键 / 状态栏 ---------------- */
function initNative() {
  try { syncStatusBar(document.documentElement.getAttribute("data-theme") || "dark"); } catch (e) {}
  if (!IS_NATIVE) return;
  const App = capPlugin("App");
  if (!App || !App.addListener) return;
  try {
    App.addListener("backButton", () => {
      if (!$("#modal").classList.contains("hidden")) { closeModal(); return; }
      if (STATE.view === "matches") {
        const openDetail = document.querySelector(".match-detail.open");
        if (openDetail) {
          openDetail.classList.remove("open"); openDetail.innerHTML = "";
          const row = openDetail.closest(".match-row");
          if (row) { row.classList.remove("open"); row.setAttribute("aria-expanded", "false"); }
          STATE.openMatchId = null;
          return;
        }
      }
      if (STATE.view !== "overview") { switchView("overview"); return; }
      try { App.exitApp(); } catch (e) {}
    });
  } catch (e) { console.error("[native] backButton listener failed", e); }
}

/* ---------------- 回到顶部 ---------------- */
function updateToTop() {
  const b = $("#toTop");
  if (b) b.classList.toggle("show", (window.scrollY || 0) > 420);
}
function initToTop() {
  const btn = $("#toTop");
  if (!btn) return;
  btn.innerHTML = ic("arrow-up", 20);
  window.addEventListener("scroll", updateToTop, { passive: true });
  btn.addEventListener("click", () => { haptic("LIGHT"); window.scrollTo({ top: 0, behavior: "smooth" }); });
}

/* ---------------- 下拉刷新 ---------------- */
function initPullToRefresh() {
  const ptr = $("#ptr"); if (!ptr) return;
  const tx = ptr.querySelector(".ptr-tx");
  const icEl = ptr.querySelector(".ptr-ic");
  if (icEl) icEl.innerHTML = ic("refresh-cw", 16);
  let startY = 0, pulling = false, moved = 0, active = false;
  const THRESH = 60;
  const reset = () => { ptr.classList.remove("show", "ready", "loading"); };
  document.addEventListener("touchstart", e => {
    if (e.touches.length !== 1 || (window.scrollY || 0) > 0) { pulling = false; return; }
    const t = e.target;
    if (t.closest(".table-scroll,.modal,input,select,textarea")) { pulling = false; return; }
    startY = e.touches[0].clientY; pulling = true; moved = 0; active = false;
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!pulling) return;
    const dy = e.touches[0].clientY - startY;
    if (dy <= 0 || (window.scrollY || 0) > 0) { if (active) { reset(); active = false; } return; }
    moved = Math.min(90, dy * 0.5);
    if (moved > 8) {
      active = true;
      ptr.classList.add("show");
      const ready = moved >= THRESH;
      ptr.classList.toggle("ready", ready);
      if (tx) tx.textContent = ready ? "松开刷新" : "下拉刷新";
      e.preventDefault();
    }
  }, { passive: false });
  const end = () => {
    if (!pulling) return;
    pulling = false;
    if (active && moved >= THRESH) {
      ptr.classList.add("loading");
      ptr.classList.remove("ready");
      if (tx) tx.textContent = "正在刷新…";
      Promise.resolve(refresh()).finally(() => { reset(); });
    } else { reset(); }
    active = false; moved = 0;
  };
  document.addEventListener("touchend", end);
  document.addEventListener("touchcancel", end);
}

/* ---------------- 左右滑动切 Tab ---------------- */
function initSwipeTabs() {
  let sx = 0, sy = 0, tracking = false;
  document.addEventListener("touchstart", e => {
    if (e.touches.length !== 1) { tracking = false; return; }
    const t = e.target;
    if (t.closest(".table-scroll,.modal,.chart-box,input,select,textarea,.tabbar,details")) { tracking = false; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 55) return;
    const i = TAB_ORDER.indexOf(STATE.view);
    if (i < 0) return;
    const ni = dx < 0 ? i + 1 : i - 1;
    if (ni >= 0 && ni < TAB_ORDER.length) { haptic("LIGHT"); switchView(TAB_ORDER[ni]); }
  }, { passive: true });
}

/* ---------------- 弹窗下滑关闭 ---------------- */
function initModalDrag() {
  const modal = $("#modal"), box = $("#modalBox");
  if (!modal || !box) return;
  let sy = 0, dy = 0, dragging = false;
  box.addEventListener("touchstart", e => {
    if (e.touches.length !== 1) { dragging = false; return; }
    if (box.scrollTop > 0) { dragging = false; return; }
    sy = e.touches[0].clientY; dy = 0; dragging = true;
  }, { passive: true });
  box.addEventListener("touchmove", e => {
    if (!dragging) return;
    dy = e.touches[0].clientY - sy;
    if (dy > 0) {
      if (box.scrollTop > 0) { dragging = false; return; }
      box.style.transition = "none";
      box.style.transform = "translateY(" + Math.min(dy * 0.8, 260) + "px)";
      if (dy > 10) e.preventDefault();
    }
  }, { passive: false });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    box.style.transition = "transform .2s ease";
    if (dy > 90) { closeModal(); }
    else { box.style.transform = ""; }
    setTimeout(() => { box.style.transition = ""; box.style.transform = ""; }, 220);
    dy = 0;
  };
  box.addEventListener("touchend", end);
  box.addEventListener("touchcancel", end);
}

/* ---------------- 加点模拟器（The Grounds） ---------------- */
const GROUNDS = { archetype: null, level: 55, targets: {}, mastery: {}, height: null, weight: null, facilities: {}, clubLevel: 10, showBonus: true, folds: { body: false, mastery: true, facilities: false, playstyles: true } };
function gSnapshot() {
  return { a: GROUNDS.archetype, l: GROUNDS.level, t: GROUNDS.targets, m: GROUNDS.mastery,
    h: GROUNDS.height, w: GROUNDS.weight, f: GROUNDS.facilities, cl: GROUNDS.clubLevel };
}
function gApplySnapshot(o, strict) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  if (strict && !gValidateSnapshot(o)) return false;
  if (typeof o.a === "string") GROUNDS.archetype = o.a;
  if (Number.isFinite(Number(o.l))) GROUNDS.level = Math.max(1, Math.min(70, Number(o.l)));
  GROUNDS.targets = (o.t && typeof o.t === "object" && !Array.isArray(o.t)) ? o.t : {};
  GROUNDS.mastery = (o.m && typeof o.m === "object" && !Array.isArray(o.m)) ? o.m : {};
  GROUNDS.height = (o.h !== null && o.h !== undefined && Number.isFinite(Number(o.h))) ? Number(o.h) : null;
  GROUNDS.weight = (o.w !== null && o.w !== undefined && Number.isFinite(Number(o.w))) ? Number(o.w) : null;
  GROUNDS.facilities = (o.f && typeof o.f === "object" && !Array.isArray(o.f)) ? o.f : {};
  if (Number.isFinite(Number(o.cl))) GROUNDS.clubLevel = Math.max(1, Math.min(10, Number(o.cl)));
  return true;
}
function gValidateSnapshot(o) {
  const g = G();
  if (!g || !g.archetypes || !g.costs || !g.meta) return false;
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const arch = (g.archetypes || []).find(a => a.key === o.a);
  if (!arch) return false;
  const lb = gLevelBounds();
  if (!Number.isFinite(Number(o.l)) || Number(o.l) < lb.min || Number(o.l) > lb.max) return false;
  if (!o.t || typeof o.t !== "object" || Array.isArray(o.t)) return false;
  for (const [k, v] of Object.entries(o.t)) {
    const a = arch.attributes && arch.attributes[k];
    if (!a) return false;
    if (typeof v !== "number" || !Number.isFinite(v) || v < a.start || v > a.cap) return false;
  }
  if (!o.m || typeof o.m !== "object" || Array.isArray(o.m)) return false;
  const mast = (g.mastery && g.mastery.archetypes) || {};
  for (const k of Object.keys(o.m)) {
    const [akey, node] = String(k).split(":");
    if (!mast[akey] || !["lv10", "lv30", "lv55"].includes(node) || !o.m[k]) return false;
  }
  if (!o.f || typeof o.f !== "object" || Array.isArray(o.f)) return false;
  const facIds = new Set(((g.facilities && g.facilities.items) || []).map(f => String(f.index)));
  for (const [k, v] of Object.entries(o.f)) {
    if (!facIds.has(String(k)) || !Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 3) return false;
  }
  const r = (g.meta.body && g.meta.body.ranges && g.meta.body.ranges[arch.key]) || null;
  if (!r) return false;
  if (typeof o.h !== "number" || !Number.isFinite(o.h) || o.h < r.h[0] || o.h > r.h[1]) return false;
  if (typeof o.w !== "number" || !Number.isFinite(o.w) || o.w < r.w[0] || o.w > r.w[1]) return false;
  if (!Number.isFinite(Number(o.cl)) || Number(o.cl) < 1 || Number(o.cl) > 10) return false;
  return true;
}
function gSaveLocal() { try { localStorage.setItem("wf_grounds_build", JSON.stringify(gSnapshot())); } catch (e) {} }
function gRestoreLocal() {
  try { const raw = localStorage.getItem("wf_grounds_build"); if (raw) { const o = JSON.parse(raw); if (o && !Array.isArray(o)) gApplySnapshot(o, false); } } catch (e) {}
}
function gEncodeBuild() {
  const json = JSON.stringify(gSnapshot());
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function gDecodeBuild(code) {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64 + "===".slice((b64.length + 3) % 4);
    const obj = JSON.parse(decodeURIComponent(escape(atob(pad))));
    return (obj && typeof obj === "object" && !Array.isArray(obj)) ? obj : null;
  } catch (e) { return null; }
}
function clearBuildHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
function applySharedBuild(code) {
  // Read the existing local build BEFORE switching/rendering grounds: renderGrounds() saves the
  // current snapshot, which would otherwise create a fake "previous build" on a fresh device.
  let local = null;
  try { const raw = localStorage.getItem("wf_grounds_build"); if (raw) local = JSON.parse(raw); } catch (e) {}
  if (local && (typeof local !== "object" || Array.isArray(local))) local = null;
  const snap = gDecodeBuild(code);
  if (!snap || !gValidateSnapshot(snap)) {
    clearBuildHash();
    showToast("分享方案无效或数据不完整，已保留本机方案");
    return false;
  }
  const differs = !!(local && JSON.stringify(local) !== JSON.stringify(snap));
  if (differs) {
    let ok = false;
    try { ok = window.confirm("加载分享方案将覆盖本机当前加点方案，是否继续？"); } catch (e) { ok = false; }
    if (!ok) {
      clearBuildHash();
      switchView("grounds");
      showToast("已取消加载，本机方案未变");
      return false;
    }
    try { localStorage.setItem("wf_grounds_backup", JSON.stringify(local)); } catch (e) {}
  }
  if (!gApplySnapshot(snap, true)) {
    clearBuildHash();
    showToast("分享方案无效，已保留本机方案");
    return false;
  }
  gSaveLocal();
  switchView("grounds");
  renderGrounds();
  clearBuildHash();
  showToast("已加载分享的加点方案" + (differs ? "（原方案已备份）" : ""));
  return true;
}
function gShareBuild() {
  const arch = gArchetype();
  const r = gRange();
  // A shared build must be self-contained and pass strict validation; if the user never touched
  // body sliders, materialize the archetype defaults before encoding (do not weaken validation).
  if (r) {
    if (GROUNDS.height == null || !Number.isFinite(Number(GROUNDS.height))) GROUNDS.height = r.hDefault;
    if (GROUNDS.weight == null || !Number.isFinite(Number(GROUNDS.weight))) GROUNDS.weight = r.wDefault;
  }
  const code = gEncodeBuild();
  const base = IS_NATIVE ? "https://tianwaitw.github.io/yeqiulian/" : (location.origin + location.pathname);
  const url = base.replace(/#.*$/, "") + "#build=" + code;
  const text = "野球连加点方案 · " + ((arch && arch.zh) || GROUNDS.archetype || "") + " Lv." + GROUNDS.level + "（已用 " + gTotalAP() + " AP）\n" + url;
  if (nativeShare("野球连加点方案", text, $("#gShare"))) return;
  copyText(text, $("#gShare"));
}

const G = () => STATE.grounds || null;
const gArchetype = () => { const g = G(); return g ? (g.archetypes || []).find(a => a.key === GROUNDS.archetype) : null; };
const gCost = () => { const g = G(); return (g.costs || {})[GROUNDS.archetype] || null; };
const gRange = () => { const g = G(); return (g.meta && g.meta.body && g.meta.body.ranges || {})[GROUNDS.archetype] || null; };
const gMastery = () => { const g = G(); return (g.mastery && g.mastery.archetypes || {})[GROUNDS.archetype] || null; };
const gApTable = () => { const g = G(); return (g.meta && g.meta.level_progression && g.meta.level_progression.apByLevel) || {}; };
const gLevelBounds = () => { const lp = (G() && G().meta && G().meta.level_progression) || {}; return { min: Number(lp.minLevel) || 1, max: Number(lp.maxLevel) || 70 }; };

function gAttrDef(key) { const a = gArchetype(); return a ? (a.attributes ? a.attributes[key] : null) : null; }
function gTarget(key) {
  const a = gAttrDef(key); if (!a) return 0;
  const t = GROUNDS.targets[key] ?? a.start;
  return Math.max(a.start, Math.min(a.cap, Math.round(t)));
}
function gAPUsed(key) {
  const c = gCost(); const cu = c ? (c.attributes ? c.attributes[key] : null) : null;
  if (!cu || !cu.cumulative) return 0;
  const a = gAttrDef(key);
  return Number(cu.cumulative[String(gTarget(key))] || 0) - Number(cu.cumulative[String(a.start)] || 0);
}
function gTotalAP() { let t = 0; const a = gArchetype(); for (const k of Object.keys((a && a.attributes) || {})) t += gAPUsed(k); return t; }
function gPointCost(key) {
  const c = gCost(); const cu = c ? (c.attributes ? c.attributes[key] : null) : null;
  if (!cu || !cu.cumulative) return 0;
  const t = gTarget(key);
  return Math.max(0, Number(cu.cumulative[String(t + 1)] ?? cu.cumulative[String(t)] ?? 0) - Number(cu.cumulative[String(t)] || 0));
}
function gRefund(key) {
  const c = gCost(); const cu = c ? (c.attributes ? c.attributes[key] : null) : null;
  if (!cu || !cu.cumulative) return 0;
  const t = gTarget(key);
  return Math.max(0, Number(cu.cumulative[String(t)] || 0) - Number(cu.cumulative[String(t - 1)] ?? 0));
}
function gBodyMods() {
  const r = gRange(); if (!r) return {};
  if (GROUNDS.height == null) { GROUNDS.height = r.hDefault; GROUNDS.weight = r.wDefault; }
  const tier = (d, band) => Math.sign(d) * Math.ceil(Math.abs(d) / band);
  const H = tier(GROUNDS.height - r.hDefault, 4), W = tier(GROUNDS.weight - r.wDefault, 8);
  const gk = gArchetype() && gArchetype().position === "Goalkeeper";
  return gk
    ? { gk_diving: H - W, gk_handling: -H + W, gk_reflexes: H - W, acceleration: -H - W, sprint_speed: H - W, strength: H + W, agility: -H - W, balance: -H + W, jumping: H + W }
    : { acceleration: -H - W, sprint_speed: H - W, agility: -H - W, balance: -H + W, jumping: H + W, strength: H + W };
}
function gMasteryBonus() {
  const g = G(); const out = {};
  if (!g || !g.mastery || !g.mastery.archetypes) return out;
  const sel = GROUNDS.mastery || {};
  for (const [akey, m] of Object.entries(g.mastery.archetypes)) {
    for (const node of ["lv10", "lv30", "lv55"]) {
      if (!sel[akey + ":" + node]) continue;
      for (const [k, v] of Object.entries(m[node] || {})) out[k] = (out[k] || 0) + v;
    }
  }
  return out;
}
function gFacilityBudget() {
  const items = (G() && G().facilities && G().facilities.items) || [];
  let cost = 0;
  for (const [id, lv] of Object.entries(GROUNDS.facilities || {})) {
    const f = items.find(x => String(x.index) === String(id));
    const ld = f ? (f.levels || []).find(x => Number(x.level) === Number(lv)) : null;
    if (ld) cost += Number(String(ld.cost || "0").replace("M", "")) || 0;
  }
  const budgets = (G() && G().meta && G().meta.club_budgets) || {};
  return cost * (Number(budgets[String(GROUNDS.clubLevel)] || 1));
}
function gFacilityBonus() {
  const items = (G() && G().facilities && G().facilities.items) || [];
  const out = {};
  for (const [id, lv] of Object.entries(GROUNDS.facilities || {})) {
    if (!lv) continue;
    const f = items.find(x => String(x.index) === String(id));
    const ld = f ? (f.levels || []).find(x => Number(x.level) === Number(lv)) : null;
    if (!ld) continue;
    for (const b of ld.boosts || []) {
      const k = b.attribute_en || b.attribute;
      if (k) out[k] = (out[k] || 0) + Number(b.value || 0);
    }
  }
  return out;
}
function gShown(key) {
  const v = gAttrValues(key);
  if (!v) return 0;
  return GROUNDS.showBonus ? v.match : v.base;
}

function gAttrValues(key) {
  const a = gAttrDef(key); if (!a) return null;
  const base = gTarget(key);
  const mastery = gMasteryBonus()[key] || 0;
  const body = gBodyMods()[key] || 0;
  const pre = base + mastery + body;
  const cap = a.cap;
  const capped = Math.max(1, Math.min(cap, pre));
  const overflow = pre - capped;
  const facility = gFacilityBonus()[key] || 0;
  const match = Math.max(1, Math.min(99, capped + facility));
  return { base, mastery, body, pre, cap, capped, overflow, facility, match };
}
function gAccelerate() {
  const g = G(); const acc = g && g.meta && g.meta.body && g.meta.body.accelerate;
  if (!acc || GROUNDS.height == null) return "—";
  const a = acc.male || acc;
  if (GROUNDS.height <= Number(a.explosiveMax)) return "爆发（≤" + a.explosiveMax + "cm）";
  if (GROUNDS.height >= Number(a.lengthyMin)) return "持续（≥" + a.lengthyMin + "cm）";
  return "掌控";
}
function gPlaystatuses() {
  const list = (G() && G().playstyles) || [];
  const attrs = (gArchetype() && gArchetype().attributes) || {};
  const out = [];
  for (const p of list) {
    const reqs = Object.entries(p.requirements || {});
    if (!reqs.length) continue;
    if (reqs.some(([k]) => !attrs[k])) continue; // 该原型不适用
    let ok = true, worst = null;
    for (const [k, min] of reqs) {
      const diff = gShown(k) - Number(min);
      if (diff < 0) { ok = false; if (!worst || diff < worst.diff) worst = { k, min, diff }; }
    }
    out.push({ p, ok, worst });
  }
  out.sort((x, y) => (y.ok - x.ok) || (x.p.zh > y.p.zh ? 1 : -1));
  return out;
}
function gAttrZh(key) { const g = G(); const l = g && g.meta && g.meta.attribute_labels && g.meta.attribute_labels[key]; return (l && l.zh) || key; }

const GROUNDS_CACHE_KEY = "wf_grounds_data";
async function loadGroundsData() {
  const names = ["meta", "archetypes", "costs", "mastery", "facilities", "playstyles"];
  STATE.groundsLoading = true; STATE.groundsError = "";
  if (STATE.view === "grounds") renderGrounds();
  const readCache = () => { try { const raw = localStorage.getItem(GROUNDS_CACHE_KEY); const c = raw ? JSON.parse(raw) : null; return (c && c.meta && c.archetypes && c.costs) ? c : null; } catch (e) { return null; } };
  try {
    const vals = await Promise.all(names.map(n => fetchJSONFrom(REMOTE_BASE, "grounds_" + n + ".json").catch(() => fetchJSONFrom(LOCAL_BASE, "grounds_" + n + ".json"))));
    const out = {}; names.forEach((n, i) => out[n] = vals[i]);
    if (!out.archetypes || !out.archetypes.length || !out.costs || !out.meta) throw new Error("grounds payload incomplete");
    STATE.grounds = out;
    try { localStorage.setItem(GROUNDS_CACHE_KEY, JSON.stringify(out)); } catch (e) {}
    if (!GROUNDS.archetype || !(out.archetypes || []).some(a => a.key === GROUNDS.archetype)) GROUNDS.archetype = (out.archetypes || [])[0] ? out.archetypes[0].key : null;
    STATE.groundsLoading = false; STATE.groundsError = "";
    if (STATE.view === "grounds") { renderGrounds(); fadeInActiveView(); }
    return true;
  } catch (e) {
    console.error("[grounds] 数据加载失败", e);
    const cached = readCache();
    if (cached) {
      STATE.grounds = cached;
      if (!GROUNDS.archetype || !(cached.archetypes || []).some(a => a.key === GROUNDS.archetype)) GROUNDS.archetype = (cached.archetypes || [])[0] ? cached.archetypes[0].key : null;
      STATE.groundsLoading = false; STATE.groundsError = "";
      if (STATE.view === "grounds") { renderGrounds(); fadeInActiveView(); }
      return true;
    }
    STATE.groundsLoading = false;
    STATE.groundsError = "加点数据加载失败：请检查网络后重试。";
    if (STATE.view === "grounds") { renderGrounds(); fadeInActiveView(); }
    return false;
  }
}

function gLightUpdate(kind, value) {
  if (kind === "level") {
    GROUNDS.level = value;
    const lvEl = $("#gLevelText"); if (lvEl) lvEl.textContent = "Lv." + value;
    const used = gTotalAP(), total = Number(gApTable()[String(value)] || 0), left = total - used;
    [["gApUsed", used], ["gApTotal", total], ["gApLeft", left], ["gsUsed", used], ["gsTotal", total], ["gsLeft", left]].forEach(([id, v]) => { const e = $("#" + id); if (e) e.textContent = v; });
    const le = $("#gApLeft"); if (le) le.style.color = left < 0 ? "var(--loss)" : "inherit";
    const sle = $("#gsLeft"); if (sle) sle.style.color = left < 0 ? "var(--loss)" : "inherit";
    const gsl = $("#gsLv"); if (gsl) gsl.textContent = "Lv." + value;
    return;
  }
  if (kind === "height" || kind === "weight") {
    GROUNDS[kind === "height" ? "height" : "weight"] = value;
    const hEl = $("#gHeightText"), wEl = $("#gWeightText");
    if (hEl) hEl.textContent = (GROUNDS.height == null ? "—" : GROUNDS.height + "cm");
    if (wEl) wEl.textContent = (GROUNDS.weight == null ? "—" : GROUNDS.weight + "kg");
    const bm = $("#gBodyModText");
    if (bm) bm.textContent = "修正（H/W 档）：" + Object.entries(gBodyMods()).map(([k, v]) => esc(gAttrZh(k)) + (v > 0 ? "+" : "") + v).join("，");
    const ac = $("#gAccelText"); if (ac) ac.textContent = gAccelerate();
    return;
  }
  if (kind === "club") {
    GROUNDS.clubLevel = value;
    const cEl = $("#gClubText"); if (cEl) cEl.textContent = "Lv" + value;
    const budget = Math.round(gFacilityBudget() * 10) / 10;
    const fs = $("#gFacSummary");
    if (fs) fs.textContent = Object.keys(GROUNDS.facilities || {}).filter(k => GROUNDS.facilities[k]).length + " 项已选 · 费用 " + budget + "M";
    return;
  }
}

/* ---------------- 球员雷达图 ---------------- */
function rawRadarVals(name) {
  const rows = playedRowsOf(name);
  const n = rows.length; if (!n) return null;
  const mins = rowSum(rows, r => r.minutes) || 1;
  const g = rowSum(rows, r => r.goals);
  const a = rowSum(rows, r => r.assists);
  const g90 = g / (mins / 90), a90 = a / (mins / 90);
  const rating = weightedRating(rows) ?? 0;
  // Aggregate success rates (sum made / sum attempts); DNP excluded, 0 attempts are not treated as 0%.
  const pass = aggregateRatio(rows, "passes_made", "passes_att") ?? 0;
  const tk = aggregateRatio(rows, "tackles_made", "tackle_att") ?? 0;
  const wins = rows.filter(r => r.result === "W").length;
  const winPct = n ? wins / n * 100 : 0;
  return [
    { label: "评分", raw: Math.min(100, rating * 10), disp: fmt(rating) },
    { label: "进球", raw: Math.min(100, g90 / 1.5 * 100), disp: fmt(g90, 2) + "/90" },
    { label: "助攻", raw: Math.min(100, a90 / 1.0 * 100), disp: fmt(a90, 2) + "/90" },
    { label: "传球", raw: pass, disp: (Math.round(pass * 10) / 10) + "%" },
    { label: "抢断", raw: tk, disp: (Math.round(tk * 10) / 10) + "%" },
    { label: "胜率", raw: winPct, disp: (Math.round(winPct * 10) / 10) + "%" },
  ];
}
function buildRadars() {
  const raws = STATE.players.map(p => ({ p, v: rawRadarVals(p.name) })).filter(x => x.v);
  if (!raws.length) return [];
  const dims = raws[0].v.map((_, i) => {
    const arr = raws.map(r => r.v[i].raw);
    const mean = arr.reduce((s, x) => s + x, 0) / arr.length;
    const maxDev = Math.max(...arr.map(x => Math.abs(x - mean)), 0.0001);
    return { mean, maxDev };
  });
  return raws.map(r => ({
    p: r.p,
    vals: r.v.map((d, i) => ({
      label: d.label, disp: d.disp,
      value: Math.max(0, Math.min(100, 50 + (d.raw - dims[i].mean) / dims[i].maxDev * 50)),
    })),
  }));
}
function radarSvg(vals, size) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 34;
  const pt = (i, f) => { const ang = -Math.PI / 2 + i * Math.PI / 3; return (cx + Math.cos(ang) * R * f).toFixed(1) + "," + (cy + Math.sin(ang) * R * f).toFixed(1); };
  const grid = [0.25, 0.75, 1].map(f => `<polygon points="${vals.map((v, i) => pt(i, f)).join(" ")}" fill="none" stroke="var(--border)" stroke-width="1"/>`).join("");
  const refRing = `<polygon points="${vals.map((v, i) => pt(i, 0.5)).join(" ")}" fill="none" stroke="var(--text2)" stroke-width="1.1" stroke-dasharray="4 3"/>`;
  const area = vals.map((v, i) => pt(i, Math.max(0.02, v.value / 100))).join(" ");
  const dots = vals.map((v, i) => { const [x, y] = pt(i, Math.max(0.02, v.value / 100)).split(","); return `<circle cx="${x}" cy="${y}" r="2.4" fill="var(--accent)"/>`; }).join("");
  const labels = vals.map((v, i) => {
    const ang = -Math.PI / 2 + i * Math.PI / 3;
    const lx = cx + Math.cos(ang) * (R + 20), ly = cy + Math.sin(ang) * (R + 20);
    const anchor = lx < cx - 8 ? "end" : lx > cx + 8 ? "start" : "middle";
    return `<text x="${lx.toFixed(1)}" y="${(ly - 1).toFixed(1)}" text-anchor="${anchor}" font-size="10" fill="var(--text2)">${esc(v.label)}</text>`
      + `<text x="${lx.toFixed(1)}" y="${(ly + 10).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" fill="var(--text)">${esc(v.disp)}</text>`;
  }).join("");
  return `<svg viewBox="-34 -6 ${size + 68} ${size + 12}" style="width:100%;max-width:280px;display:block;margin:0 auto">${grid}${refRing}<polygon points="${area}" fill="rgba(56,189,248,.25)" stroke="var(--accent)" stroke-width="1.6"/>${dots}${labels}</svg>`;
}
function renderRadars(body) {
  const data = buildRadars();
  if (!data.length) { body.innerHTML = `<div class="card empty">暂无实际出场数据，无法生成队内相对画像。</div>`; return; }
  body.innerHTML = `<div class="hint" style="margin:0 0 10px">${scopeTag(SCOPE_ARCH)} 以下六轴全部按实际出场计算：传球/抢断为合计成功率；雷达位置 = 50 ±（本人−队内均值）/队内最大偏差 × 50。</div>` + data.map(x => `<div class="radar-card">
      <div class="radar-head"><b>${esc(x.p.name)}</b><span class="hint">${esc(x.p.position)} · ${scopeTag(SCOPE_ARCH)} 出场 ${playedRowsOf(x.p.name).length} 场</span></div>
      ${radarSvg(x.vals, 240)}
    </div>`).join("") + `<div class="hint">这是「队内相对画像」，不是绝对能力值：虚线六边形＝队内均值（50%环），比均值高向外凸、低向内凹；仅 5 人参照，端点由最大偏差决定，微小差距可能被放大。实际数值见各轴标签（评分=分钟加权；进球/助攻为每90分钟；传球、抢断、胜率为%）。</div>`;
}

/* ---------------- 榜单 ---------------- */
function leaderAgg(player) {
  const rows = playedRowsOf(player);
  const n = rows.length;
  if (!n) return null;
  const mins = rowSum(rows, r => r.minutes) || 1;
  return {
    n, mins,
    goals: rowSum(rows, r => r.goals),
    assists: rowSum(rows, r => r.assists),
    mom: rows.filter(r => r.mom).length,
    rating: weightedRating(rows) ?? 0,
    wins: rows.filter(r => r.result === "W").length,
    draws: rows.filter(r => r.result === "D").length,
    losses: rows.filter(r => r.result === "L").length,
  };
}
function renderLeaders() {
  const el = $("#view-leaders");
  const boards = [["goals", "进球榜"], ["assists", "助攻榜"], ["mom", "MOTM榜"], ["rating", "评分榜"], ["winrate", "胜率榜"], ["apps", "出场榜"]];
  const agg = (STATE.players || []).map(p => ({ p, a: leaderAgg(p.name) })).filter(x => x.a);
  const sorters = {
    goals: (x, y) => y.a.goals - x.a.goals || y.a.assists - x.a.assists,
    assists: (x, y) => y.a.assists - x.a.assists || y.a.goals - x.a.goals,
    mom: (x, y) => y.a.mom - x.a.mom || y.a.goals - x.a.goals,
    rating: (x, y) => y.a.rating - x.a.rating || y.a.goals - x.a.goals,
    winrate: (x, y) => (y.a.wins / y.a.n) - (x.a.wins / x.a.n) || y.a.wins - x.a.wins,
    apps: (x, y) => y.a.n - x.a.n || y.a.mins - x.a.mins,
  };
  const rows = [...agg].sort(sorters[STATE.leaderBoard] || sorters.goals);
  el.innerHTML = `
    <div class="chips">${boards.map(([k, l]) => `<span class="chip ${STATE.leaderBoard === k ? "on" : ""}" data-lb="${k}">${l}</span>`).join("")}</div>
    <div class="card">
      ${rows.length ? rows.map((x, i) => {
        const a = x.a;
        let val = "", sub = "";
        if (STATE.leaderBoard === "goals") { val = a.goals + " 球"; sub = "场均 " + fmt(a.goals / (a.mins / 90), 2) + "/90 · " + a.assists + " 助"; }
        else if (STATE.leaderBoard === "assists") { val = a.assists + " 助"; sub = "场均 " + fmt(a.assists / (a.mins / 90), 2) + "/90 · " + a.goals + " 球"; }
        else if (STATE.leaderBoard === "mom") { val = a.mom + " 次"; sub = "实际出场 " + a.n + " 场"; }
        else if (STATE.leaderBoard === "rating") { val = fmt(a.rating); sub = "分钟加权 · 实际出场 " + a.n + " 场"; }
        else if (STATE.leaderBoard === "winrate") { val = pct(Math.round(a.wins / a.n * 1000) / 10); sub = a.wins + "胜" + a.draws + "平" + a.losses + "负 · " + a.n + " 场"; }
        else { val = a.n + " 场"; sub = "共 " + Math.round(a.mins) + " 分钟"; }
        return `<div class="lead-row">
          <div class="lead-num ${i === 0 ? "gold" : ""}">${i + 1}</div>
          <div class="lead-name">${esc(x.p.name)}<div class="hint">${esc(x.p.position)} · ${esc(x.p.pro_name)}</div></div>
          <div style="text-align:right"><div class="lead-val">${val}</div><div class="lead-sub">${sub}</div></div>
        </div>`;
      }).join("") : `<div class="empty">暂无实际出场数据，无法生成榜单。</div>`}
    </div>
    <div class="hint" style="padding:0 4px">统计范围：${scopeTag(SCOPE_ARCH, "已录入归档且 minutes>0；0 分钟 DNP 不计入")} 榜单基于逐场归档实时计算；评分榜按出场分钟加权；出场榜只计实际出场。</div>`;
  el.querySelectorAll("[data-lb]").forEach(c => c.addEventListener("click", () => { STATE.leaderBoard = c.dataset.lb; renderLeaders(); }));
}

function renderGrounds() {
  const el = $("#view-grounds");
  if (!el) return;
  const g = G();
  if (!g || !g.archetypes || !g.costs) {
    if (STATE.groundsError) {
      el.innerHTML = `<div class="card"><div class="g-error"><div>${esc(STATE.groundsError)}</div><button type="button" class="chip chip-ic" id="gRetry">${ic("refresh-cw", 13)} 重试加载</button></div></div>`;
      const rt = el.querySelector("#gRetry");
      if (rt) rt.addEventListener("click", () => { haptic("LIGHT"); loadGroundsData(); });
    } else {
      el.innerHTML = `<div class="empty">加点数据加载中…${STATE.groundsLoading ? "" : "若长时间无内容，请点重试或联网重试"}</div>`;
    }
    return;
  }
  if (!GROUNDS.archetype) GROUNDS.archetype = g.archetypes[0].key;
  const arch = gArchetype();
  const bounds = gLevelBounds();
  const apUsed = gTotalAP();
  const apTotal = Number(gApTable()[String(GROUNDS.level)] || 0);
  const left = apTotal - apUsed;
  const tierCls = { high: "tier-high", medium: "tier-medium", low: "tier-low", discount: "tier-discount" };
  const cats = (g.meta && g.meta.category_order) || [];
  const attrs = arch.attributes || {};
  const costOf = gCost();

  // 属性行
  let rows = "";
  const grouped = {};
  for (const k of Object.keys(attrs)) grouped[k] = true;
  for (const [catZh, keys] of cats) {
    const present = keys.filter(k => grouped[k]);
    if (!present.length) continue;
    rows += `<div class="g-group-label">${esc(catZh)}</div>`;
    for (const k of present) {
      const cu = (costOf.attributes || {})[k] || {};
      const v = gAttrValues(k);
      const over = GROUNDS.showBonus && v.overflow > 0;
      const leftVal = GROUNDS.showBonus ? v.base : attrs[k].start;
      const rightVal = GROUNDS.showBonus ? v.match : v.base;
      rows += `<div class="g-attr-row">
        <div class="g-attr-name">${esc(gAttrZh(k))}<div class="g-tier-tag ${tierCls[cu.tier] || ""}">${esc(cu.displayTier || "")}</div></div>
        <button class="g-btn" data-gm="${k}" data-d="-1" ${gTarget(k) <= attrs[k].start || gRefund(k) <= 0 ? "disabled" : ""}>−</button>
        <div class="g-attr-val">${leftVal}${over ? '<span style="color:var(--loss)">⚠</span>' : ""}</div>
        <div class="g-attr-arrow">→</div>
        <div class="g-attr-val">${rightVal}</div>
        <button class="g-btn" data-gm="${k}" data-d="1" ${gTarget(k) >= attrs[k].cap || left < gPointCost(k) ? "disabled" : ""}>＋</button>
        <div class="g-row-foot">${gPointCost(k) > 0 ? "+1需" + gPointCost(k) + "AP" : ""}</div>
      </div>`;
    }
  }

  // 身体
  const r = gRange();
  let bodySec = "";
  if (r) {
    if (GROUNDS.height == null) { GROUNDS.height = r.hDefault; GROUNDS.weight = r.wDefault; }
    bodySec = `<details class="g-fold" id="gfold-body" ${GROUNDS.folds.body ? "open" : ""}><summary>身体（身高体重）· 加速类型：<span id="gAccelText">${gAccelerate()}</span></summary>
      <div class="hint">默认 ${r.hDefault}cm / ${r.wDefault}kg；身高 4cm 一档、体重 8kg 一档</div>
      <div class="kv"><span class="k">身高</span><span class="v" id="gHeightText">${GROUNDS.height}cm</span></div>
      <input class="g-range" type="range" min="${r.h[0]}" max="${r.h[1]}" value="${GROUNDS.height}" data-gbody="height">
      <div class="kv"><span class="k">体重</span><span class="v" id="gWeightText">${GROUNDS.weight}kg</span></div>
      <input class="g-range" type="range" min="${r.w[0]}" max="${r.w[1]}" value="${GROUNDS.weight}" data-gbody="weight">
      <div class="hint" id="gBodyModText">修正（H/W 档）：${Object.entries(gBodyMods()).map(([k, v]) => esc(gAttrZh(k)) + (v > 0 ? "+" : "") + v).join("，")}</div>
    </details>`;
  }

  // 精通
  let masterySec = "";
  if (g && g.mastery && g.mastery.archetypes) {
    const nodes = [[10, "lv10"], [30, "lv30"], [55, "lv55"]];
    const rows = Object.keys(g.mastery.archetypes).map(k => {
      const m = g.mastery.archetypes[k];
      const chips = nodes.map(([req, node]) => {
        const bonusMap = m[node] || {};
        const on = !!((GROUNDS.mastery || {})[k + ":" + node]);
        return `<div class="g-attr-row" style="border:none;padding:2px 0">
          <div class="g-attr-name" style="width:auto;flex:1">Lv${req}：${Object.entries(bonusMap).map(([a, v]) => esc(gAttrZh(a)) + "+" + v).join("、")}</div>
          <span class="g-chip-mini ${on ? "on" : ""}" data-gmastt="${esc(k)}:${node}">${on ? "已投入" : "可投入"}</span>
        </div>`;
      }).join("");
      return `<div style="margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--border)">
        <div class="g-sec-head" style="margin-bottom:2px">
          <b style="font-size:13px">${esc(m.zh || k)}</b>
        </div>${chips}</div>`;
    }).join("");
    masterySec = `<details class="g-fold" id="gfold-mastery" ${GROUNDS.folds.mastery ? "open" : ""}><summary>精通（全部原型 · 数值通用 · 按钮直接勾选）</summary>
      <div class="hint">列出全部原型的 Lv10/30/55 精通模板，点击按钮投入/取消。勾选高等级会自动带上低等级（如勾 Lv55＝自动投入 Lv10+30+55）；取消低等级会连带取消更高等级。已投入的模板全局生效。</div>
      ${rows}
    </details>`;
  }

  // 设施
  const facItems = (g.facilities && g.facilities.items) || [];
  const budgets = (g.meta && g.meta.club_budgets) || {};
  const budget = Math.round(gFacilityBudget() * 10) / 10;
  const facilitySec = `<details class="g-fold" id="gfold-facilities" ${GROUNDS.folds.facilities ? "open" : ""}><summary>俱乐部设施（<span id="gFacSummary">${Object.keys(GROUNDS.facilities || {}).filter(k => GROUNDS.facilities[k]).length} 项已选 · 费用 ${budget}M</span>）</summary>
    <div class="hint">设施费用按俱乐部等级 ×${budgets[String(GROUNDS.clubLevel)] || 1}</div>
    <div class="kv"><span class="k">俱乐部等级</span><span class="v" id="gClubText">Lv${GROUNDS.clubLevel}</span></div>
    <input class="g-range" type="range" min="1" max="10" value="${GROUNDS.clubLevel}" data-gclub="level">
    ${facItems.map(f => {
      const cur = GROUNDS.facilities[String(f.index)] || 0;
      return `<div class="g-attr-row">
        <div class="g-attr-name" style="width:auto;flex:1">${esc(f.name || "")}<div class="hint">${esc(f.summary || "")}</div></div>
        ${[0, 1, 2, 3].map(lv => `<span class="g-chip-mini ${cur === lv ? "on" : ""}" data-gfac="${esc(String(f.index))}" data-gfl="${lv}">${lv === 0 ? "关" : "Lv" + lv}</span>`).join("")}
      </div>`;
    }).join("")}
  </details>`;

  // 比赛风格
  const ps = gPlaystatuses();
  const psSec = `<details class="g-fold" id="gfold-playstyles" ${GROUNDS.folds.playstyles ? "open" : ""}><summary>比赛风格（数值影响解锁）</summary>
    ${ps.map(x => {
      if (x.ok) return `<div class="kv"><span class="k">${esc(x.p.zh || x.p.name)} <span class="g-badge-ok">已解锁</span></span><span class="v">${Object.entries(x.p.requirements || {}).map(([k, v]) => esc(gAttrZh(k)) + "≥" + v).join(" · ")}</span></div>`;
      return `<div class="kv"><span class="k">${esc(x.p.zh || x.p.name)} <span class="g-badge-no">还差${x.worst.min - gShown(x.worst.k)}</span></span><span class="v">${esc(gAttrZh(x.worst.k))} ${gShown(x.worst.k)}/${x.worst.min}</span></div>`;
    }).join("")}
  </details>`;

  el.innerHTML = `
    <div class="card">
      <div class="g-sec-head">
        <h2 style="margin:0">加点模拟 <span class="hint">The Grounds</span></h2>
        <span class="g-actions"><span class="chip chip-ic" id="gShare">${ic("share-2", 13)} 分享方案</span>
        <span class="chip chip-ic" id="gReset">${ic("rotate-ccw", 13)} 重置属性</span>
        <span class="chip chip-ic" id="gClear">${ic("trash-2", 13)} 清空</span></span>
      </div>
      <div class="hint" style="margin-bottom:6px">方案自动保存在本机，刷新不丢；「重置属性」只清加点/设施/身体（保留精通），「清空」清除全部；点「分享方案」把链接发给队友，对方打开即可加载同一套加点。</div>
      <div class="kv"><span class="k">原型</span><span class="v">
        <select class="g-input" id="gArch">
          ${(g.meta && g.meta.model_order || []).map(([zh, keys]) => `<optgroup label="${esc(zh)}">${keys.map(k => `<option value="${esc(k)}" ${k === GROUNDS.archetype ? "selected" : ""}>${esc((g.archetypes.find(a => a.key === k) || {}).zh || k)}</option>`).join("")}</optgroup>`).join("")}
        </select>
      </span></div>
      <div class="kv"><span class="k">球员等级</span><span class="v" id="gLevelText">Lv.${GROUNDS.level}</span></div>
      <input class="g-range" type="range" min="${bounds.min}" max="${bounds.max}" value="${GROUNDS.level}" data-glevel="level">
      <div class="statline" style="margin-top:8px">
        <div><div class="num" id="gApUsed">${apUsed}</div><div class="lbl">已用 AP</div></div>
        <div><div class="num" id="gApTotal">${apTotal}</div><div class="lbl">总 AP</div></div>
        <div><div class="num" id="gApLeft" style="color:${left < 0 ? "var(--loss)" : "inherit"}">${left}</div><div class="lbl">剩余</div></div>
      </div>
    </div>

    <div class="card">
      <div class="g-sec-head"><h2 style="margin:0">属性加点 <span class="hint">（${GROUNDS.showBonus ? "左＝加完点 · 右＝加成后" : "左＝原始 · 右＝加完点"}）</span></h2>
        <span class="chip" id="gBonusToggle">${GROUNDS.showBonus ? "加成显示：开" : "加成显示：关"}</span>
      </div>
      ${rows}
      <div class="hint" style="margin-top:6px">档位：<span class="tier-high">高价</span> <span class="tier-medium">中价</span> <span class="tier-low">低价</span> <span class="tier-discount">折扣</span>；⚠=达到原型上限（溢出）。“加成显示：开”＝计入精通/身高体重/设施；“关”＝只看原始与加点数值。</div>
    </div>

    <div class="card">${bodySec}</div>
    <div class="card">${masterySec}</div>
    <div class="card">${facilitySec}</div>
    <div class="card">${psSec}</div>

    <div class="g-sticky" id="gSticky">
      <span class="gs-arch">${esc(arch.zh || arch.key || "")} <span class="hint" id="gsLv">Lv.${GROUNDS.level}</span></span>
      <span class="gs-stat">已用 <b id="gsUsed">${apUsed}</b> / <span id="gsTotal">${apTotal}</span> · 剩余 <b id="gsLeft" style="${left < 0 ? "color:var(--loss)" : ""}">${left}</b></span>
    </div>

    <div class="card" style="padding:10px 14px"><span class="hint">数据来源：7FCLAB 社区实测（非 EA 官方），版本 2026-12-14；修正链：基础＋AP加点 → ＋精通＋身体 → 原型上限 → ＋设施 → 实战数值（上限99）。</span></div>`;

  // 事件
  el.querySelector("#gArch").addEventListener("change", e => { GROUNDS.archetype = e.target.value; GROUNDS.targets = {}; GROUNDS.facilities = {}; GROUNDS.height = null; GROUNDS.weight = null; /* 精通投资保留：全原型共享 */ renderGrounds(); });
  el.querySelector("#gReset").addEventListener("click", () => { haptic("LIGHT"); GROUNDS.targets = {}; GROUNDS.facilities = {}; GROUNDS.height = null; GROUNDS.weight = null; renderGrounds(); });
  const gclr = el.querySelector("#gClear");
  if (gclr) gclr.addEventListener("click", () => { haptic("LIGHT"); GROUNDS.targets = {}; GROUNDS.mastery = {}; GROUNDS.facilities = {}; GROUNDS.height = null; GROUNDS.weight = null; GROUNDS.clubLevel = 10; renderGrounds(); showToast("已清空方案"); });
  const gsh = el.querySelector("#gShare");
  if (gsh) gsh.addEventListener("click", () => { haptic("LIGHT"); gShareBuild(); });
  gSaveLocal();
  const bt = el.querySelector("#gBonusToggle");
  if (bt) bt.addEventListener("click", () => { GROUNDS.showBonus = !GROUNDS.showBonus; renderGrounds(); });
  el.querySelectorAll("[data-glevel]").forEach(x => {
    x.addEventListener("input", e => gLightUpdate("level", Number(e.target.value)));
    x.addEventListener("change", () => renderGrounds());
  });
  el.querySelectorAll("[data-gbody]").forEach(x => {
    x.addEventListener("input", e => gLightUpdate(e.target.dataset.gbody, Number(e.target.value)));
    x.addEventListener("change", () => renderGrounds());
  });
  el.querySelectorAll("[data-gclub]").forEach(x => {
    x.addEventListener("input", e => gLightUpdate("club", Number(e.target.value)));
    x.addEventListener("change", () => renderGrounds());
  });
  el.querySelectorAll("[data-gm]").forEach(b => b.addEventListener("click", e => {
    const k = e.target.dataset.gm, d = Number(e.target.dataset.d);
    const a = gAttrDef(k);
    haptic("LIGHT");
    GROUNDS.targets[k] = Math.max(a.start, Math.min(a.cap, gTarget(k) + d));
    renderGrounds();
  }));
  ["body", "mastery", "facilities", "playstyles"].forEach(k => {
    const d = $("#gfold-" + k);
    if (d) d.addEventListener("toggle", () => { GROUNDS.folds = GROUNDS.folds || {}; GROUNDS.folds[k] = d.open; });
  });
  el.querySelectorAll("[data-gmastt]").forEach(ch => ch.addEventListener("click", e => {
    const [akey, node] = e.target.dataset.gmastt.split(":");
    GROUNDS.mastery = GROUNDS.mastery || {};
    const req = node === "lv10" ? 10 : node === "lv30" ? 30 : 55;
    const cur = !!(GROUNDS.mastery[akey + ":" + node]);
    if (cur) {
      // 取消：连带取消更高等级
      for (const [n, r] of [["lv10", 10], ["lv30", 30], ["lv55", 55]]) if (r >= req) delete GROUNDS.mastery[akey + ":" + n];
    } else {
      // 投入：连带投入更低等级
      for (const [n, r] of [["lv10", 10], ["lv30", 30], ["lv55", 55]]) if (r <= req) GROUNDS.mastery[akey + ":" + n] = true;
    }
    renderGrounds();
  }));

  el.querySelectorAll("[data-gfac]").forEach(ch => ch.addEventListener("click", e => {
    const id = e.target.dataset.gfac, lv = Number(e.target.dataset.gfl);
    haptic("LIGHT");
    if (lv === 0) delete GROUNDS.facilities[id]; else GROUNDS.facilities[id] = lv;
    renderGrounds();
  }));
}

/* ---------------- 加点模拟器 end ---------------- */

/* ---------------- 骨架屏与动效 ---------------- */
function skelOverview() {
  const nums = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px">' + '<div class="skel skel-num"></div>'.repeat(4) + '</div>';
  return `<div class="card"><div class="skel skel-line" style="width:42%"></div>${nums}<div class="skel skel-line" style="width:72%"></div><div class="skel skel-line" style="width:56%"></div></div>
    <div class="card"><div class="skel skel-line" style="width:42%"></div>${nums}<div class="skel skel-line" style="width:82%"></div><div class="skel skel-line" style="width:62%"></div></div>
    <div class="card"><div class="skel skel-line" style="width:42%"></div>${'<div class="skel skel-line" style="width:94%"></div>'.repeat(4)}</div>`;
}
function skelList() {
  return Array.from({ length: 6 }).map(() => `<div class="card"><div class="skel skel-line" style="width:55%"></div><div class="skel skel-line" style="width:34%"></div></div>`).join("");
}
function skelGrounds() {
  return `<div class="card"><div class="skel skel-line" style="width:46%"></div><div class="skel skel-line" style="width:76%"></div><div class="skel skel-line" style="width:58%"></div></div>
    <div class="card">${'<div class="skel skel-line" style="width:92%"></div>'.repeat(10)}</div>`;
}
function showSkeletons() {
  const map = { overview: skelOverview(), matches: skelList(), players: skelList(), grounds: skelGrounds() };
  for (const [k, html] of Object.entries(map)) {
    const el = $("#view-" + k);
    if (el) el.innerHTML = html;
  }
}
function fadeInActiveView() {
  const v = document.querySelector(".view.active");
  if (!v) return;
  v.classList.remove("fade-in");
  void v.offsetWidth;
  v.classList.add("fade-in");
}

/* ---------------- App 版本更新 ---------------- */
function initVersionBadge() {
  const el = $("#appVer");
  if (!el) return;
  el.textContent = "V" + currentAppVersion().name;
  el.style.cursor = "pointer";
  el.title = "点击检查更新";
  el.addEventListener("click", () => checkAppUpdate(true));
}

function currentAppVersion() {
  const v = window.WF_APP_VERSION;
  return (v && v.code) ? v : { code: 0, name: "dev" };
}

function versionJsonUrl() {
  return REMOTE_BASE.replace(/data\/?$/, "version.json") + "?t=" + Date.now();
}

function showToast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; setTimeout(() => t.remove(), 300); }, 1800);
}

async function checkAppUpdate(manual) {
  const cur = currentAppVersion();
  if (!manual && (WF_UPDATING || !$("#modal").classList.contains("hidden"))) return;
  if (manual && WF_UPDATING) { showToast("正在更新，请稍候"); return; }
  if (!cur.code) {
    if (manual) showToast("当前是网页/调试环境，无安装包版本");
    return;
  }
  const fetchOnce = async () => {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 8000) : null;
    try {
      const r = await fetch(versionJsonUrl(), { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
      if (r.ok) return await r.json();
    } catch (e) { /* 网络失败 */ }
    finally { if (timer) clearTimeout(timer); }
    return null;
  };
  let v = await fetchOnce();
  if (!v) { await new Promise(res => setTimeout(res, 1500)); v = await fetchOnce(); }  // 失败自动重试一次
  if (!v || !v.versionCode) {
    if (manual) showToast("检查更新失败，请确认网络");
    return;
  }
  if (v.versionCode <= cur.code) {
    if (manual) showToast("已是最新版本 V" + cur.name);
    return;
  }
  // “稍后”只对本次启动生效：本次会话内不再提醒，下次启动重新提醒
  if (!manual && WF_SKIP_SESSION >= v.versionCode) return;
  showUpdateDialog(v);
}

function initUpdateWatchers() {
  // 回到前台时自动复查（最多每 5 分钟一次）
  let last = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    const now = Date.now();
    if (now - last < 5 * 60 * 1000) return;
    if (WF_UPDATING || !$("#modal").classList.contains("hidden")) return;
    last = now;
    try { checkAppUpdate(false); } catch (e) {}
  });
}

function showUpdateDialog(v) {
  if (WF_UPDATING) return;
  const cur = currentAppVersion();
  const notes = (Array.isArray(v.notes) ? v.notes : []).map(n => `<div>· ${esc(String(n).replace(/^[-–—•·]\s*/, ""))}</div>`).join("");
  $("#modalBox").innerHTML = `
    <div class="sheet-handle" aria-hidden="true"></div>
    <button type="button" class="modal-close" id="modalClose" aria-label="关闭">${ic("x", 18)}</button>
    <h2 style="margin:0 0 4px">发现新版本 V${esc(v.versionName || "")}</h2>
    <div class="hint" style="margin-bottom:10px">当前版本 V${esc(cur.name)} · 安装包将先校验 SHA-256 / 包名 / 签名 / 版本号，再交给系统安装器</div>
    ${notes ? `<div style="font-size:13px;line-height:1.7">${notes}</div>` : ""}
    <div class="chips" style="margin-top:14px">
      <button type="button" class="chip" id="btnUpdateLater">稍后</button>
      <button type="button" class="chip on" id="btnUpdateNow">立即更新</button>
    </div>
    <div id="updateProgressWrap" style="display:none;margin-top:12px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="progress"><i id="updateProgressBar"></i></div>
    </div>
    <div id="updateProgress" class="hint" style="display:none;margin-top:8px;font-size:12px" role="status" aria-live="polite"></div>`;
  openModal("发现新版本");
  const mc = $("#modalClose"); if (mc) mc.onclick = closeModal;
  const later = $("#btnUpdateLater"); if (later) later.onclick = () => { WF_SKIP_SESSION = v.versionCode; closeModal(); };
  const now = $("#btnUpdateNow"); if (now) now.onclick = () => startUpdate(v);
}

let WF_UPDATING = false;
let WF_SKIP_SESSION = 0;  // 本次启动内点过“稍后”的版本号；下次启动自动清零

async function startUpdate(v) {
  if (WF_UPDATING) return;
  WF_UPDATING = true;
  const url = v.apkUrl || REMOTE_BASE.replace(/data\/?$/, "yequilian.apk");
  const prog = $("#updateProgress");
  const wrap = $("#updateProgressWrap");
  const bar = $("#updateProgressBar");
  const btnNow = $("#btnUpdateNow");
  const btnLater = $("#btnUpdateLater");

  if (btnNow) { btnNow.style.display = "none"; btnNow.disabled = true; }
  if (btnLater) { btnLater.style.display = "none"; btnLater.disabled = true; }
  if (wrap) { wrap.style.display = ""; wrap.setAttribute("aria-valuenow", "0"); }
  if (prog) { prog.style.display = ""; prog.textContent = ""; }
  if (bar) bar.style.width = "0%";

  const setProgress = (pct, text) => {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    if (bar) bar.style.width = p + "%";
    if (wrap) wrap.setAttribute("aria-valuenow", String(Math.round(p)));
    if (prog) prog.textContent = text != null ? text : ("下载中 " + p + "%");
  };
  const restoreButtons = () => {
    WF_UPDATING = false;
    if (btnNow) { btnNow.style.display = ""; btnNow.disabled = false; }
    if (btnLater) { btnLater.style.display = ""; btnLater.disabled = false; }
  };

  const cap = window.Capacitor;
  const native = !!(cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform());
  const plugin = native && cap.Plugins && cap.Plugins.ApkUpdate;
  let handle = null;
  try {
    if (plugin) {
      if (!v.sha256 || !v.size || !v.versionCode) throw new Error("版本清单缺少校验信息，无法安全更新");
      try {
        handle = await plugin.addListener("progress", (d) => {
          const p = d && d.percent != null ? d.percent : 0;
          setProgress(p);
        });
      } catch (e) { /* ignore */ }
      const res = await plugin.downloadAndInstall({ url, sha256: v.sha256, size: v.size, versionCode: v.versionCode, versionName: v.versionName || "" });
      if (res && res.needPermission) {
        setProgress(0, "请允许「安装未知应用」后，重新点「立即更新」");
      } else {
        setProgress(100, "安装器已打开，请按提示完成安装（如取消可再次点「立即更新」）");
      }
    } else {
      setProgress(0, "正在打开浏览器下载…");
      try { window.open(url, "_system"); } catch (e) { location.href = url; }
      setTimeout(() => { setProgress(100, "已请求浏览器下载；如未开始，请再点一次"); }, 800);
    }
  } catch (e) {
    setProgress(0, "更新失败：" + ((e && e.message) || e));
  } finally {
    if (handle && handle.remove) { try { handle.remove(); } catch (e) {} }
    restoreButtons();
  }
}

/* ---------------- App 版本更新 end ---------------- */

async function boot() {
  initTheme(); initTabs(); applySafeAreaTop(); initVersionBadge();
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", e => {
    if (!$("#modal") || $("#modal").classList.contains("hidden")) return;
    if (e.key === "Escape") { e.preventDefault(); closeModal(); }
    else if (e.key === "Tab") trapModalTab(e);
  });
  $("#btnRefresh").addEventListener("click", refresh);
  const nr = $("#netRetry");
  if (nr) nr.addEventListener("click", () => refresh());
  showSkeletons();
  for (const fn of [initNative, initToTop, initPullToRefresh, initSwipeTabs, initModalDrag]) {
    try { fn(); } catch (e) { console.error("[init]", fn.name, e); }
  }
  try { await loadData(); renderAll(); } catch (e) {
    const lu = $("#lastUpdated"); if (lu) lu.textContent = TEAM_EN;
    const db = $("#dsBadge"); if (db) { db.textContent = "加载失败"; db.className = "ds-badge warn"; db.hidden = false; }
    STATE.offlineHint = "数据加载失败，请检查网络后重试";
    setNetBanner(STATE.offlineHint);
    console.error(e);
  }
  initSW();
  setTimeout(() => { try { checkAppUpdate(false); } catch (e) {} }, 800);
  initUpdateWatchers();
  gRestoreLocal();
  const buildMatch = /#build=([A-Za-z0-9_-]+)/.exec(location.hash || "");
  if (buildMatch) {
    loadGroundsData().then(ok => {
      if (!ok) { switchView("grounds"); showToast("加点数据未加载，无法载入分享方案"); return; }
      applySharedBuild(buildMatch[1]);
    }).catch(() => { switchView("grounds"); showToast("加点数据未加载，无法载入分享方案"); });
  } else {
    loadGroundsData();
  }
}
boot();

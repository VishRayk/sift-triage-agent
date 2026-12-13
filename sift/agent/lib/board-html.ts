/** Divya's Board: one self-contained page (no framework, no external resources). Served by agent/channels/qa.ts. */
export const BOARD_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sift · Divya's Board</title>
<style>
  :root {
    --bg:#f5f6f8; --card:#ffffff; --line:#e7e7e7; --soft:#f0f0f0; --ink:#111111; --muted:#666666; --faint:#8a8a8a;
    --blue:#257de0; --blue-d:#1b64be; --axis:#c2c2c2; --pill:#f0f2f5; --pill-ink:#333333; --head:#0b0b0c; --seg-grey:#cfd4dc;
  }
  * { box-sizing:border-box; }
  html { -webkit-text-size-adjust:100%; }
  body { margin:0; font:14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color:var(--ink); background:var(--bg); -webkit-font-smoothing:antialiased; }
  .num, .hb-v, .col-v, .lt-tick, .lt-lab, .clock, .seg-p, .legend b, td.r { font-variant-numeric:tabular-nums; }

  /* Header */
  header.top { position:sticky; top:0; z-index:5; background:var(--head); color:#fff; }
  .top-in { max-width:1360px; margin:0 auto; padding:13px 28px; display:flex; align-items:center; gap:16px; }
  .brand { display:flex; align-items:center; gap:10px; white-space:nowrap; }
  .mark { width:26px; height:26px; border-radius:7px; background:var(--blue); color:#fff; display:grid; place-items:center; font-weight:700; font-size:14px; }
  .brand h1 { margin:0; font-size:17px; font-weight:650; letter-spacing:-0.01em; }
  .brand h1 .dim { color:#a3a3a3; font-weight:500; }
  .sub { color:#a3a3a3; font-size:13px; padding-left:16px; border-left:1px solid #2c2c2f; white-space:nowrap; }
  .hright { margin-left:auto; display:flex; align-items:center; gap:16px; font-size:13px; white-space:nowrap; }
  .live { display:inline-flex; align-items:center; gap:7px; color:#cfcfcf; }
  .live i { width:8px; height:8px; border-radius:50%; background:var(--blue); box-shadow:0 0 0 3px rgba(37,125,224,.28); }
  .live.off i { background:#6f6f6f; box-shadow:none; }
  .clock { color:#a3a3a3; background:#18181a; border:1px solid #2c2c2f; border-radius:8px; padding:5px 11px; }
  .clock b { color:#fff; font-weight:600; margin-left:4px; }

  /* Layout */
  main { max-width:1360px; margin:0 auto; padding:24px 28px 56px; display:grid; gap:20px; }
  .grid2 { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:20px; align-items:start; }
  .charts { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:20px; }
  @media (max-width:1180px) { .charts { grid-template-columns:repeat(2, minmax(0,1fr)); } }
  @media (max-width:960px) { .grid2 { grid-template-columns:minmax(0,1fr); } }
  @media (max-width:680px) { .charts { grid-template-columns:minmax(0,1fr); } .sub { display:none; } }

  /* KPI tiles */
  .tiles { display:grid; grid-template-columns:repeat(6, minmax(0,1fr)); gap:14px; }
  @media (max-width:1240px) { .tiles { grid-template-columns:repeat(3, minmax(0,1fr)); } }
  .tile { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:15px 16px 16px; display:flex; flex-direction:column; gap:6px; min-width:0; color:inherit; text-decoration:none; }
  .tile .v { font-size:26px; font-weight:650; letter-spacing:-0.02em; line-height:1.15; white-space:nowrap; }
  .tile .v.long { font-size:21px; line-height:1.4; }
  .tile .v .u { color:#9a9a9a; font-weight:500; }
  .tile .k { color:var(--muted); font-size:12.5px; line-height:1.4; }
  .tile.hot { background:var(--blue); border-color:var(--blue); color:#fff; }
  .tile.hot .k, .tile.hot .v .u { color:rgba(255,255,255,.86); }
  a.tile.hot:hover { background:var(--blue-d); border-color:var(--blue-d); }

  /* Cards & section headers */
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px 20px 20px; min-width:0; }
  .sh { display:flex; align-items:center; gap:10px; margin:0 0 14px; flex-wrap:wrap; }
  .sh h2 { margin:0; font-size:15px; font-weight:650; letter-spacing:-0.01em; }
  .sh .s { color:var(--muted); font-size:12.5px; }
  .count { display:inline-block; min-width:22px; padding:0 7px; border-radius:999px; background:var(--pill); color:var(--pill-ink); font-size:12px; font-weight:650; text-align:center; line-height:20px; font-variant-numeric:tabular-nums; }
  .count.blue { background:var(--blue); color:#fff; }
  #approvals-sec { scroll-margin-top:80px; }
  #approvals-sec.attn { border-color:#cfe0f5; box-shadow:inset 3px 0 0 var(--blue); }
  .scroll { max-height:560px; overflow:auto; margin:0 -6px; padding:0 6px; }

  /* List items */
  .item { border:1px solid var(--line); border-radius:10px; padding:12px 14px; margin-top:10px; background:#fff; }
  .item:first-child { margin-top:0; }
  .item.sev-S0 { box-shadow:inset 3px 0 0 #0e3d7e; } .item.sev-S1 { box-shadow:inset 3px 0 0 #1b64be; }
  .item.sev-S2 { box-shadow:inset 3px 0 0 #338ced; } .item.sev-S3 { box-shadow:inset 3px 0 0 #84b9f3; }
  .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .row.meta { margin-top:9px; gap:6px; }
  .ttl { align-items:baseline; }
  .ttl .id { font-weight:650; }
  .ttl .t { flex:1; min-width:180px; }
  .ttl .st { color:var(--muted); font-size:12px; }
  .note { color:#444; margin-top:9px; font-size:13px; }
  .to { color:var(--muted); font-size:13px; }
  .to b { color:var(--ink); font-weight:600; }
  .tool { font-weight:650; }
  .acts { margin-left:auto; display:flex; gap:8px; }
  .path { color:var(--muted); font-size:12px; margin-top:3px; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .empty { color:var(--faint); font-size:13px; padding:14px 0 4px; }
  .empty code { font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background:var(--pill); color:#333; padding:1px 6px; border-radius:5px; font-size:12px; }

  /* Pills */
  .pill { display:inline-flex; align-items:center; gap:4px; padding:1px 9px; border-radius:999px; font-size:12px; line-height:19px; background:var(--pill); color:var(--pill-ink); white-space:nowrap; }
  .pill.sev { font-weight:700; letter-spacing:.02em; min-width:30px; justify-content:center; }
  .pill.S0 { background:#0e3d7e; color:#fff; } .pill.S1 { background:#1b64be; color:#fff; }
  .pill.S2 { background:#338ced; color:#111; } .pill.S3 { background:#84b9f3; color:#111; }
  .pill.sentinel { background:#0b0b0c; color:#fff; font-weight:550; }

  pre { white-space:pre-wrap; word-break:break-word; margin:10px 0 0; font:12.5px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background:#f7f8fa; border:1px solid #eef0f3; padding:10px 12px; border-radius:8px; color:#222; }

  /* Buttons */
  button { font:inherit; font-size:13px; font-weight:600; border-radius:8px; padding:6px 16px; cursor:pointer; border:1px solid #d4d4d4; background:#fff; color:#111; }
  button.approve { background:var(--blue); border-color:var(--blue); color:#fff; }
  button.approve:hover { background:var(--blue-d); border-color:var(--blue-d); }
  button.deny:hover { background:#f5f6f8; border-color:#bdbdbd; }
  button:disabled { opacity:.5; cursor:default; }
  button:focus-visible, [data-tip]:focus-visible, a.tile:focus-visible { outline:2px solid var(--blue); outline-offset:2px; }

  /* Queue table */
  .tablewrap { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:13.5px; }
  th { text-align:left; font-size:11.5px; text-transform:uppercase; letter-spacing:.05em; color:var(--muted); font-weight:600; padding:0 10px 10px; border-bottom:1px solid var(--line); white-space:nowrap; }
  td { padding:12px 10px; border-bottom:1px solid var(--soft); vertical-align:top; }
  tbody tr:last-child td { border-bottom:0; }
  tbody tr:hover td { background:#fafbfc; }
  th.r, td.r { text-align:right; }
  .cid { font-weight:650; white-space:nowrap; }
  .small { font-size:12px; color:var(--muted); margin-top:3px; }
  .dash { color:#c2c2c2; }

  /* Charts */
  .chart { display:flex; flex-direction:column; }
  .chart .sh { flex-direction:column; align-items:flex-start; gap:1px; margin-bottom:16px; }
  .chart .sh h2 { font-size:14px; }
  .chart .body { flex:1; display:flex; flex-direction:column; }
  .nodata { flex:1; min-height:132px; display:grid; place-items:center; text-align:center; padding:12px; color:var(--faint); font-size:13px; background:#fafbfc; border:1px solid #eef0f3; border-radius:10px; }
  .foot { color:var(--muted); font-size:12px; margin-top:12px; }
  .legend { display:flex; gap:16px; flex-wrap:wrap; margin-top:14px; font-size:12.5px; color:#333; }
  .legend span { display:inline-flex; align-items:center; gap:6px; }
  .legend b { font-weight:650; color:#111; }
  .sw { width:10px; height:10px; border-radius:3px; display:inline-block; flex:none; }
  .sw.f, .sw.d { background:var(--blue); } .sw.a { background:var(--seg-grey); } .sw.c { background:#111; }
  .sw.dot { border-radius:50%; }

  .hbars { display:flex; flex-direction:column; gap:2px; }
  .hb { display:grid; grid-template-columns:112px minmax(0,1fr); align-items:center; gap:12px; padding:5px 6px; margin:0 -6px; border-radius:6px; cursor:default; }
  .hbars.wide .hb { grid-template-columns:148px minmax(0,1fr); }
  .hb:hover, .hb:focus-visible { background:#f3f6fa; }
  .hb-l { min-width:0; font-size:13px; color:#333; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .hb-l b { display:block; font-weight:650; color:#111; }
  .hb-l span { display:block; font-size:12px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; }
  .hb-t { display:flex; align-items:center; min-width:0; height:22px; border-left:1px solid var(--axis); }
  .hb-b { flex:none; height:14px; background:var(--blue); border-radius:0 4px 4px 0; }
  .hb:hover .hb-b, .hb:focus-visible .hb-b { background:var(--blue-d); }
  .hb-v { margin-left:8px; font-size:12.5px; font-weight:650; color:#111; white-space:nowrap; }

  .cols { display:flex; padding:0 6px; }
  .col { flex:1; display:flex; flex-direction:column; align-items:center; border-radius:6px; cursor:default; }
  .col:hover, .col:focus-visible { background:#f3f6fa; }
  .col-p { width:100%; height:146px; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; border-bottom:1px solid var(--axis); }
  .col-v { font-size:12.5px; font-weight:650; color:#111; margin-bottom:5px; }
  .col-b { width:18px; border-radius:4px 4px 0 0; }
  .col:hover .col-b, .col:focus-visible .col-b { filter:brightness(.88); }
  .col-k { margin:8px 0 4px; font-size:12px; font-weight:650; color:#333; }

  .fva .big { font-size:32px; font-weight:650; letter-spacing:-0.02em; line-height:1; }
  .fva .cap { color:var(--muted); font-size:13px; margin:6px 0 18px; }
  .seg { display:flex; gap:2px; height:28px; }
  .seg-p { min-width:3px; border-radius:4px; display:flex; align-items:center; font-size:12.5px; font-weight:650; cursor:default; white-space:nowrap; }
  .seg-p span { margin-left:9px; }
  .seg-p.f { background:var(--blue); color:#fff; } .seg-p.a { background:var(--seg-grey); color:#111; }
  .seg-p.f:hover, .seg-p.f:focus-visible { background:var(--blue-d); } .seg-p.a:hover, .seg-p.a:focus-visible { background:#bcc3ce; }

  .lt-row { display:grid; grid-template-columns:112px minmax(0,1fr); gap:12px; align-items:center; }
  .lt-l { min-width:0; font-size:12px; line-height:1.3; color:var(--muted); }
  .lt-l b { display:block; font-size:13px; color:#111; font-weight:650; }
  .lt-l span { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .lt-tr { position:relative; height:48px; margin:0 10px; }
  .lt-g { position:absolute; top:0; bottom:0; width:1px; background:var(--line); }
  .lt-line { position:absolute; top:33px; height:2px; margin-top:-1px; background:#aab3bf; border-radius:1px; }
  .lt-lab { position:absolute; top:5px; transform:translateX(-50%); font-size:12px; font-weight:650; color:#111; white-space:nowrap; background:#fff; padding:0 4px; border-radius:4px; cursor:default; }
  .lt-dot { position:absolute; top:33px; width:12px; height:12px; margin:-6px 0 0 -6px; border-radius:50%; box-shadow:0 0 0 2px #fff; cursor:default; }
  .lt-dot::after { content:""; position:absolute; left:-7px; top:-7px; width:26px; height:26px; border-radius:50%; }
  .lt-dot.d { background:var(--blue); } .lt-dot.c { background:#111; }
  .lt-dot:hover, .lt-dot:focus-visible { box-shadow:0 0 0 2px #fff, 0 0 0 5px rgba(37,125,224,.32); outline:none; }
  .lt-ax { position:relative; height:24px; margin:0 10px; border-top:1px solid var(--axis); }
  .lt-tick { position:absolute; top:5px; transform:translateX(-50%); font-size:11.5px; color:var(--muted); white-space:nowrap; }

  /* Tooltip */
  #tip { position:fixed; z-index:50; display:none; pointer-events:none; max-width:300px; background:#111; color:#fff; border-radius:8px; padding:7px 10px; font-size:12px; line-height:1.4; box-shadow:0 6px 20px rgba(0,0,0,.18); }
  #tip b { display:block; font-size:13.5px; font-weight:650; font-variant-numeric:tabular-nums; }
  #tip span { color:#c9c9c9; }
</style>
</head>
<body>
<header class="top"><div class="top-in">
  <div class="brand"><span class="mark">S</span><h1>Sift <span class="dim">· Divya's Board</span></h1></div>
  <span class="sub">ChantaGo triage desk</span>
  <div class="hright"><span class="live" id="live"><i></i><span id="live-t">Connecting</span></span><span class="clock" id="clock"></span></div>
</div></header>
<main>
  <div class="tiles" id="tiles"></div>

  <section class="card" id="approvals-sec">
    <div class="sh"><h2>Needs your approval</h2><span class="count" id="approvals-n">0</span><span class="s">Sift holds these actions until you decide</span></div>
    <div id="approvals"></div>
  </section>

  <div class="charts">
    <section class="card chart"><div class="sh"><h2>Outcomes</h2><span class="s" id="ch-outcomes-s">Reports by lane</span></div><div class="body" id="ch-outcomes"></div></section>
    <section class="card chart"><div class="sh"><h2>Reports by source</h2><span class="s" id="ch-sources-s">Where reports came in</span></div><div class="body" id="ch-sources"></div></section>
    <section class="card chart"><div class="sh"><h2>Severity mix</h2><span class="s" id="ch-severity-s">Reports by severity, S0 most severe</span></div><div class="body" id="ch-severity"></div></section>
    <section class="card chart"><div class="sh"><h2>Found vs asked</h2><span class="s">Details Sift looked up instead of asking the reporter</span></div><div class="body" id="ch-found"></div></section>
    <section class="card chart"><div class="sh"><h2>🛰 Sentinel lead time</h2><span class="s">Detected vs first customer complaint, story time (IST)</span></div><div class="body" id="ch-lead"></div></section>
    <section class="card chart"><div class="sh"><h2>₹ at risk by incident</h2><span class="s">Money at risk in each incident</span></div><div class="body" id="ch-money"></div></section>
  </div>

  <div class="grid2">
    <section class="card"><div class="sh"><h2>Incidents</h2><span class="count" id="incidents-n">0</span></div><div class="scroll" id="incidents"></div></section>
    <section class="card"><div class="sh"><h2>Sent to reporters &amp; customers</h2><span class="count" id="outbox-n">0</span><span class="s">Newest first</span></div><div class="scroll" id="outbox"></div></section>
  </div>

  <section class="card"><div class="sh"><h2>Queue</h2><span class="count" id="cases-n">0</span><span class="s">Sorted by impact: severity, then ₹ at risk, then people affected</span></div><div class="tablewrap" id="cases"></div></section>

  <div class="grid2">
    <section class="card"><div class="sh"><h2>🩺 Intake Doctor: proposed fixes</h2><span class="count" id="fixes-n">0</span></div><div id="fixes"></div></section>
    <section class="card"><div class="sh"><h2>Generated for others</h2><span class="count" id="generated-n">0</span></div><div id="generated"></div></section>
  </div>
</main>
<div id="tip" role="tooltip"></div>
<script>
  var token = new URLSearchParams(location.search).get("token") || localStorage.getItem("siftToken") || "";
  if (token) localStorage.setItem("siftToken", token);
  function headers() { var h = { "content-type": "application/json" }; if (token) h.authorization = "Bearer " + token; return h; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }

  // ─── Formatting helpers ─────────────────────────────────────────────────────
  var IST = 5.5 * 3600000, MIN = 60000;
  var SEV = ["S0", "S1", "S2", "S3"];
  var SEV_COLOR = { S0: "#0e3d7e", S1: "#1b64be", S2: "#338ced", S3: "#84b9f3" };
  var LANES = [["money_trust", "Money / trust"], ["engineer_ready", "Engineer-ready"], ["not_a_bug", "Not a bug"], ["needs_info", "Needs info"], ["triage", "Triage / other"]];
  var SOURCES = { play_store: "Play Store", support_ticket: "Support ticket", support_chat: "Support chat", email: "Email", whatsapp: "WhatsApp", github: "GitHub", slack_qa: "Slack QA", desk: "Desk", sentinel: "Sentinel" };

  function num(n) { n = Number(n); return isFinite(n) ? n : 0; }
  function fmt(n) { return num(n).toLocaleString("en-IN"); }
  function rupees(n) { return "₹" + num(n).toLocaleString("en-IN"); }
  function arr(a) { return Array.isArray(a) ? a : []; }
  function pct(v, total) { return total > 0 ? Math.round(num(v) / total * 100) + "%" : "0%"; }
  function plural(n, one, many) { return fmt(n) + " " + (num(n) === 1 ? one : many); }
  function humanize(s) { s = String(s == null ? "" : s).replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isSev(s) { return s === "S0" || s === "S1" || s === "S2" || s === "S3"; }
  function srcLabel(s) { return has(SOURCES, s) ? SOURCES[s] : humanize(s || "unknown"); }
  function laneIndex(l) { for (var i = 0; i < LANES.length; i++) if (LANES[i][0] === l) return i; return LANES.length - 1; }
  function laneLabel(l) { return LANES[laneIndex(l)][1]; }
  function ms(iso) { if (!iso) return null; var t = Date.parse(iso); return isNaN(t) ? null : t; }
  function ist(iso) { var t = ms(iso); return t == null ? "" : new Date(t + IST).toISOString().slice(0, 16).replace("T", " ") + " IST"; }
  function hm(t) { return new Date(t + IST).toISOString().slice(11, 16); }
  function sev(s) { return isSev(s) ? '<span class="pill sev ' + s + '">' + s + "</span>" : (s ? '<span class="pill">' + esc(s) + "</span>" : ""); }
  function reportsOf(cases) { return arr(cases).filter(function (c) { return c && c.source !== "sentinel" && c.source !== "desk"; }); }

  // ─── Charts: pure functions, data in, HTML string out ───────────────────────
  // Every mark carries data-tip (value) + data-tl (label); the tooltip reads them with textContent.
  function tipAttrs(label, value) { return ' tabindex="0" data-tip="' + esc(value) + '" data-tl="' + esc(label) + '" aria-label="' + esc(label + ": " + value) + '"'; }
  function nodata(msg) { return '<div class="nodata">' + esc(msg || "No data yet") + "</div>"; }

  /** Horizontal bars, one series. rows: [{ label, sub?, value, tip? }]. Value label sits at the bar tip. */
  function hbars(rows, o) {
    o = o || {};
    var max = 0;
    rows.forEach(function (r) { max = Math.max(max, num(r.value)); });
    if (!rows.length || max <= 0) return nodata(o.empty);
    var room = o.money ? 112 : 44;
    return '<div class="hbars' + (o.wide ? " wide" : "") + '">' + rows.map(function (r) {
      var v = num(r.value), f = v > 0 ? Math.max(v / max, 0.02) : 0, shown = o.money ? rupees(v) : fmt(v);
      var label = r.sub != null ? "<b>" + esc(r.label) + "</b><span>" + esc(r.sub) + "</span>" : esc(r.label);
      return '<div class="hb"' + tipAttrs(r.tip || r.label, shown) + '><div class="hb-l">' + label + "</div>" +
        '<div class="hb-t">' + (f ? '<div class="hb-b" style="width:calc((100% - ' + room + "px) * " + f.toFixed(4) + ')"></div>' : "") +
        '<span class="hb-v">' + esc(shown) + "</span></div></div>";
    }).join("") + "</div>";
  }

  function outcomesChart(reports) {
    var counts = LANES.map(function () { return 0; });
    reports.forEach(function (c) { counts[laneIndex(c.lane)]++; });
    return hbars(LANES.map(function (l, i) {
      return { label: l[1], value: counts[i], tip: l[1] + " · " + pct(counts[i], reports.length) + " of reports" };
    }), { empty: "No reports yet" });
  }

  function sourcesChart(reports) {
    var counts = Object.create(null);
    reports.forEach(function (c) { var k = srcLabel(c.source); counts[k] = (counts[k] || 0) + 1; });
    var rows = Object.keys(counts).map(function (k) { return { label: k, value: counts[k], tip: k + " · " + pct(counts[k], reports.length) + " of reports" }; });
    rows.sort(function (a, b) { return b.value - a.value || (a.label < b.label ? -1 : 1); });
    return hbars(rows, { empty: "No reports yet" });
  }

  /** Columns S0..S3, ordinal blue ramp (dark = more severe), always labelled. */
  function severityChart(reports) {
    var counts = { S0: 0, S1: 0, S2: 0, S3: 0 }, rated = 0, max = 0;
    reports.forEach(function (c) { if (isSev(c.severity)) { counts[c.severity]++; rated++; } });
    SEV.forEach(function (k) { max = Math.max(max, counts[k]); });
    if (!max) return nodata(reports.length ? "No severity set yet" : "No reports yet");
    var unrated = reports.length - rated;
    return '<div class="cols">' + SEV.map(function (k) {
      var v = counts[k], f = v ? Math.max(v / max, 0.03) : 0;
      return '<div class="col"' + tipAttrs(k + " · " + pct(v, rated) + " of rated reports", plural(v, "report", "reports")) + '><div class="col-p"><span class="col-v">' + fmt(v) + "</span>" +
        (f ? '<div class="col-b" style="height:calc((100% - 24px) * ' + f.toFixed(4) + ");background:" + SEV_COLOR[k] + '"></div>' : "") +
        '</div><div class="col-k">' + k + "</div></div>";
    }).join("") + "</div>" + (unrated > 0 ? '<div class="foot">' + plural(unrated, "report", "reports") + " not rated yet</div>" : "");
  }

  /** One 100% bar: details found without asking (blue) vs questions asked (grey). */
  function foundAskedChart(found, asked, reportsN) {
    found = num(found); asked = num(asked);
    var total = found + asked;
    if (total <= 0) return nodata("No details collected yet");
    var parts = [{ k: "f", name: "Found without asking", v: found }, { k: "a", name: "Questions asked", v: asked }];
    var bar = "", legend = "";
    parts.forEach(function (p) {
      var inside = p.v > 0 && p.v / total >= 0.14;
      if (p.v > 0) bar += '<div class="seg-p ' + p.k + '" style="flex:' + p.v + ' 1 0px"' + tipAttrs(p.name + " · " + pct(p.v, total), fmt(p.v)) + ">" + (inside ? "<span>" + fmt(p.v) + "</span>" : "") + "</div>";
      legend += '<span><i class="sw ' + p.k + '"></i>' + esc(p.name) + (inside ? "" : " <b>" + fmt(p.v) + "</b>") + "</span>";
    });
    return '<div class="fva"><div class="big">' + pct(found, total) + '</div><div class="cap">of ' + plural(total, "detail", "details") + " found without asking" +
      (reportsN ? ", across " + plural(reportsN, "report", "reports") : "") + '</div><div class="seg">' + bar + '</div><div class="legend">' + legend + "</div></div>";
  }

  /** Sentinel incidents with a first complaint: detected dot -> complaint dot on one story-time axis. */
  function leadChart(incidents) {
    var sent = incidents.filter(function (i) { return i && i.openedBy === "sentinel"; });
    var rows = sent.filter(function (i) { return ms(i.firstComplaintAt) != null && ms(i.openedAtStoryTime) != null; });
    var waiting = sent.length - rows.length;
    if (!rows.length) return nodata(waiting ? plural(waiting, "Sentinel incident", "Sentinel incidents") + " open, no customer complaint yet" : "No Sentinel incidents yet");
    var lo = Infinity, hi = -Infinity;
    rows.forEach(function (i) { var a = ms(i.openedAtStoryTime), b = ms(i.firstComplaintAt); lo = Math.min(lo, a, b); hi = Math.max(hi, a, b); });
    if (hi - lo < 20 * MIN) { var mid = (lo + hi) / 2; lo = mid - 10 * MIN; hi = mid + 10 * MIN; }
    var pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    var span = hi - lo, steps = [5, 10, 15, 30, 60, 120, 180, 360, 720, 1440], step = 1440;
    for (var k = 0; k < steps.length; k++) if (span / (steps[k] * MIN) <= 4) { step = steps[k]; break; }
    var sm = step * MIN, ticks = [];
    for (var t = Math.ceil((lo + IST) / sm) * sm - IST; t <= hi && ticks.length < 16; t += sm) ticks.push(t);
    function x(v) { return ((v - lo) / span * 100).toFixed(2) + "%"; }
    var grid = ticks.map(function (v) { return '<i class="lt-g" style="left:' + x(v) + '"></i>'; }).join("");
    var body = rows.map(function (i) {
      var a = ms(i.openedAtStoryTime), b = ms(i.firstComplaintAt);
      var lead = i.sentinelLeadMinutes != null ? num(i.sentinelLeadMinutes) : Math.round((b - a) / MIN);
      var leadTxt = (lead > 0 ? "+" : lead < 0 ? "−" : "") + fmt(Math.abs(lead)) + " min";
      var l = Math.min(a, b), r = Math.max(a, b);
      return '<div class="lt-row"><div class="lt-l"><b>' + esc(i.id) + "</b><span>" + esc(i.title) + "</span></div>" +
        '<div class="lt-tr">' + grid +
        '<i class="lt-line" style="left:' + x(l) + ";width:" + ((r - l) / span * 100).toFixed(2) + '%"></i>' +
        '<span class="lt-lab" style="left:' + x((a + b) / 2) + '"' + tipAttrs(i.id + (lead >= 0 ? " · Sentinel lead before the first complaint" : " · first complaint came before detection"), leadTxt) + ">" + esc(leadTxt) + "</span>" +
        '<span class="lt-dot d" style="left:' + x(a) + '"' + tipAttrs(i.id + " · detected by Sentinel", hm(a) + " IST") + "></span>" +
        '<span class="lt-dot c" style="left:' + x(b) + '"' + tipAttrs(i.id + " · first customer complaint", hm(b) + " IST") + "></span>" +
        "</div></div>";
    }).join("");
    var axis = '<div class="lt-row"><div></div><div class="lt-ax">' + ticks.map(function (v) { return '<span class="lt-tick" style="left:' + x(v) + '">' + hm(v) + "</span>"; }).join("") + "</div></div>";
    var legend = '<div class="legend"><span><i class="sw dot d"></i>Detected by Sentinel</span><span><i class="sw dot c"></i>First customer complaint</span></div>';
    var note = waiting > 0 ? '<div class="foot">' + plural(waiting, "more Sentinel incident has", "more Sentinel incidents have") + " no customer complaint yet</div>" : "";
    return '<div class="lt">' + body + axis + "</div>" + legend + note;
  }

  function moneyChart(incidents) {
    var rows = incidents.filter(function (i) { return i && num(i.rupeesAtRisk) > 0; })
      .sort(function (a, b) { return num(b.rupeesAtRisk) - num(a.rupeesAtRisk); })
      .map(function (i) { return { label: i.id, sub: i.title || "", value: num(i.rupeesAtRisk), tip: i.id + " · " + (i.title || "") + " · " + plural(i.usersAffected, "person", "people") + " affected" }; });
    return hbars(rows, { money: true, wide: true, empty: "No money at risk in any incident" });
  }

  function tile(v, k, cls, href) {
    var tag = href ? "a" : "div";
    var long = v.replace(/<[^>]*>/g, "").length > 10;
    return "<" + tag + ' class="tile' + (cls ? " " + cls : "") + '"' + (href ? ' href="' + href + '"' : "") + '><div class="v' + (long ? " long" : "") + '">' + v + '</div><div class="k">' + k + "</div></" + tag + ">";
  }
  function tilesHtml(m) {
    var ts = m.timeSaved || {}, pending = num(m.pendingApprovals);
    var saved = String(ts.label || "—").replace(/ of waiting saved$/, "");
    var u = function (s) { return '<span class="u">' + s + "</span>"; };
    return tile(fmt(m.reportsIn) + u(" → ") + fmt(m.engineerItems), "Reports in → engineer items") +
      tile(fmt(m.detailsFoundWithoutAsking) + u(" / ") + fmt(m.questionsAsked), "Details found without asking / questions asked") +
      tile(esc(saved), "Waiting saved (" + plural(ts.roundTripsAvoided, "round trip", "round trips") + " avoided)") +
      tile(rupees(m.rupeesAtRisk), "Money at risk in open incidents") +
      tile(fmt(m.incidentsBySentinel) + u(" · ") + fmt(m.bestSentinelLeadMinutes) + u(" min"), "🛰 Incidents caught by Sentinel · best lead before first complaint") +
      tile(fmt(pending), "Waiting for your approval", pending > 0 ? "hot" : "", pending > 0 ? "#approvals-sec" : "");
  }

  // ─── Sections ───────────────────────────────────────────────────────────────
  function approvalsHtml(approvals) {
    return approvals.length ? approvals.map(function (a) {
      return '<div class="item"><div class="row"><span class="tool">' + esc(humanize(a.toolName || "approval")) + "</span>" + (a.caseId ? '<span class="pill">' + esc(a.caseId) + "</span>" : "") +
        '<span class="acts"><button class="approve" data-s="' + esc(a.sessionId) + '" data-i="' + esc(a.interactionId) + '" data-d="approve">Approve</button>' +
        '<button class="deny" data-s="' + esc(a.sessionId) + '" data-i="' + esc(a.interactionId) + '" data-d="deny">Deny</button></span></div>' +
        (a.prompt ? "<pre>" + esc(a.prompt) + "</pre>" : "") + "</div>";
    }).join("") : '<div class="empty">Nothing waiting.</div>';
  }

  function incidentsHtml(incidents) {
    return incidents.length ? incidents.map(function (i) {
      var lead = i.sentinelLeadMinutes != null && i.sentinelLeadMinutes > 0 ? '<span class="pill sentinel">🛰 opened ' + esc(i.sentinelLeadMinutes) + " min before the first complaint</span>" : (i.openedBy === "sentinel" ? '<span class="pill sentinel">🛰 opened by Sentinel</span>' : "");
      return '<div class="item' + (isSev(i.severity) ? " sev-" + i.severity : "") + '"><div class="row ttl">' + sev(i.severity) + '<span class="id">' + esc(i.id) + '</span><span class="t">' + esc(i.title) + "</span>" +
        (i.status ? '<span class="st">' + esc(humanize(i.status)) + "</span>" : "") + "</div>" +
        '<div class="row meta">' + lead + '<span class="pill">' + plural(arr(i.caseIds).length, "report", "reports") + " attached</span>" +
        (i.rupeesAtRisk ? '<span class="pill">' + rupees(i.rupeesAtRisk) + " at risk</span>" : "") +
        '<span class="pill">' + esc(i.usersAffected) + " affected</span>" + (i.kitPath ? '<span class="pill">🧰 kit: ' + esc(i.kitPath) + "</span>" : "") + "</div>" +
        (i.clusterSummary ? '<div class="note">🔎 ' + esc(i.clusterSummary) + "</div>" : "") + "</div>";
    }).join("") : '<div class="empty">No incidents.</div>';
  }

  function outboxHtml(outbox) {
    return outbox.length ? outbox.slice().reverse().map(function (o) {
      return '<div class="item"><div class="row"><span class="pill">' + esc(humanize(o.kind)) + '</span><span class="pill">' + esc(srcLabel(o.channel)) + '</span><span class="pill">' + esc(o.language) + "</span>" +
        (o.questions ? '<span class="pill">' + plural(o.questions, "question", "questions") + "</span>" : "") + '<span class="to">to <b>' + esc(o.to) + "</b></span></div><pre>" + esc(o.text) + "</pre></div>";
    }).join("") : '<div class="empty">Nothing sent yet.</div>';
  }

  function queueHtml(queue) {
    if (!queue.length) return '<div class="empty">No reports yet: run <code>bash scripts/replay-overnight.sh</code></div>';
    var rows = queue.map(function (c) {
      var L = c.links || {}, links = [L.ticket, L.incident, L.issue].filter(Boolean).join(" · ");
      return "<tr><td>" + sev(c.severity) + '</td><td><div class="cid">' + esc(c.caseId) + '</div><div class="small">' + esc(srcLabel(c.source)) + "</div></td>" +
        "<td>" + esc(c.verdict || c.summary) + '<div class="small">' + esc(c.questionsSaved) + (c.questionsAsked ? " · asked " + esc(c.questionsAsked) : " · asked nothing") + "</div></td>" +
        "<td>" + (c.lane ? '<span class="pill">' + esc(laneLabel(c.lane)) + "</span>" : "") + "</td>" +
        "<td>" + esc(humanize(c.status)) + (links ? '<div class="small">' + esc(links) + "</div>" : "") + "</td>" +
        '<td class="r">' + (c.rupeesAtRisk ? rupees(c.rupeesAtRisk) : '<span class="dash">—</span>') + "</td></tr>";
    }).join("");
    return '<table><thead><tr><th style="width:56px">Sev</th><th style="width:130px">Case</th><th>Verdict</th><th style="width:140px">Lane</th><th style="width:210px">Status / links</th><th class="r" style="width:110px">₹ at risk</th></tr></thead><tbody>' + rows + "</tbody></table>";
  }

  function fixesHtml(fixes) {
    return fixes.length ? fixes.map(function (p) {
      return '<div class="item"><b>' + esc(p.source) + "</b>: " + esc(p.problem) + '<div class="small">' + esc(p.evidence) + "</div><pre>" + esc(p.fix) + "</pre></div>";
    }).join("") : '<div class="empty">Run the intake-doctor schedule to get proposals.</div>';
  }

  function generatedList(s) {
    var gen = [];
    arr(s.tickets).forEach(function (t) { gen.push('<div class="item"><div class="row">' + sev(t.severity) + "<b>" + esc(t.id) + "</b><span>" + esc(t.title) + '</span></div><div class="path">out/tickets/' + esc(t.id) + ".md</div></div>"); });
    arr(s.notices).forEach(function (n) { gen.push('<div class="item">🪧 Store notice · ' + esc(n.storeId) + '<div class="path">' + esc(n.file) + "</div></div>"); });
    arr(s.regressionTests).forEach(function (r) { gen.push('<div class="item">🧪 Regression test · ' + esc(r.issueId) + " · " + esc(r.title) + "</div>"); });
    arr(s.feedback).forEach(function (f) { gen.push('<div class="item">💡 Product feedback · ' + esc(f.summary) + "</div>"); });
    return gen;
  }

  // ─── Render ─────────────────────────────────────────────────────────────────
  function html(id, h) { var el = document.getElementById(id); if (el) el.innerHTML = h; }
  function count(id, n, blue) { var el = document.getElementById(id); if (el) { el.textContent = fmt(n); el.className = "count" + (blue && n > 0 ? " blue" : ""); } }

  function render(s) {
    var m = s.metrics || {}, cases = arr(s.cases), incidents = arr(s.incidents), approvals = arr(s.approvals), outbox = arr(s.outbox);
    var reports = reportsOf(cases), queue = cases.filter(function (c) { return c && c.source !== "sentinel"; });
    var fixes = arr(s.intakeFixes), gen = generatedList(s);

    html("clock", "Story time <b>" + esc(ist(s.storyNow)) + "</b>");
    html("tiles", tilesHtml(m));

    count("approvals-n", approvals.length, true);
    var sec = document.getElementById("approvals-sec");
    if (sec) sec.className = "card" + (approvals.length ? " attn" : "");
    html("approvals", approvalsHtml(approvals));

    var rn = reports.length ? plural(reports.length, "report", "reports") : "Reports";
    html("ch-outcomes-s", esc(rn) + " by lane");
    html("ch-sources-s", esc(rn) + " by where they came in");
    html("ch-outcomes", outcomesChart(reports));
    html("ch-sources", sourcesChart(reports));
    html("ch-severity", severityChart(reports));
    html("ch-found", foundAskedChart(m.detailsFoundWithoutAsking, m.questionsAsked, reports.length));
    html("ch-lead", leadChart(incidents));
    html("ch-money", moneyChart(incidents));

    count("incidents-n", incidents.length); html("incidents", incidentsHtml(incidents));
    count("outbox-n", outbox.length); html("outbox", outboxHtml(outbox));
    count("cases-n", queue.length); html("cases", queueHtml(queue));
    count("fixes-n", fixes.length); html("fixes", fixesHtml(fixes));
    count("generated-n", gen.length); html("generated", gen.join("") || '<div class="empty">Nothing yet.</div>');
  }

  // ─── Tooltip (one element, shared by every chart mark) ──────────────────────
  var tipEl = document.getElementById("tip"), tipFor = null;
  function fillTip(el) {
    tipEl.innerHTML = "";
    var v = document.createElement("b"); v.textContent = el.getAttribute("data-tip") || "";
    var l = document.createElement("span"); l.textContent = el.getAttribute("data-tl") || "";
    tipEl.appendChild(v); tipEl.appendChild(l);
    tipEl.style.display = "block";
    tipFor = el;
  }
  function placeTip(x, y) {
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight, left = x + 14, top = y - h - 12;
    if (left + w > window.innerWidth - 8) left = Math.max(8, x - w - 14);
    if (top < 8) top = y + 18;
    tipEl.style.left = left + "px"; tipEl.style.top = top + "px";
  }
  function hideTip() { tipEl.style.display = "none"; tipFor = null; }
  document.addEventListener("mousemove", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!el) { if (tipFor) hideTip(); return; }
    if (el !== tipFor) fillTip(el);
    placeTip(e.clientX, e.clientY);
  });
  document.addEventListener("focusin", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-tip]") : null;
    if (!el) return;
    fillTip(el);
    var r = el.getBoundingClientRect();
    placeTip(r.left + r.width / 2, r.top);
  });
  document.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  // ─── Approve / Deny ─────────────────────────────────────────────────────────
  var lastJson = "";
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-d]");
    if (!b) return;
    b.disabled = true;
    fetch("/eve/v1/qa/respond", { method: "POST", headers: headers(), body: JSON.stringify({ sessionId: b.dataset.s, interactionId: b.dataset.i, decision: b.dataset.d }) })
      .then(function () { lastJson = ""; setTimeout(load, 800); }, function () { lastJson = ""; b.disabled = false; });
  });

  // ─── Polling ────────────────────────────────────────────────────────────────
  function setLive(ok) {
    var el = document.getElementById("live"), t = document.getElementById("live-t");
    if (el) el.className = "live" + (ok ? "" : " off");
    if (t) t.textContent = ok ? "Live" : "Reconnecting";
  }
  function load() {
    fetch("/eve/v1/qa/state", { headers: headers() }).then(function (r) {
      if (r.status === 401) { token = prompt("QA console token") || ""; localStorage.setItem("siftToken", token); return null; }
      return r.text();
    }).then(function (t) {
      if (t == null) return;
      setLive(true);
      if (t === lastJson) return;
      render(JSON.parse(t));
      lastJson = t;
    }).catch(function () { setLive(false); });
  }
  load();
  setInterval(load, 3000);
</script>
</body>
</html>`;

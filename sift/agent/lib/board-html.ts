/** Divya's Board: one self-contained page (no framework). Served by agent/channels/qa.ts. */
export const BOARD_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sift · Divya's Board</title>
<style>
  :root { --ink:#16202a; --muted:#5b6672; --line:#e3e8ee; --bg:#f6f8fa; --card:#fff; --green:#1b7f4c; --red:#c62828; --amber:#b26a00; --blue:#1f5fbf; }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.45 system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color:var(--ink); background:var(--bg); }
  header { display:flex; align-items:baseline; gap:16px; padding:16px 24px; background:var(--card); border-bottom:1px solid var(--line); position:sticky; top:0; z-index:2; }
  header h1 { margin:0; font-size:20px; }
  header .sub { color:var(--muted); }
  header .clock { margin-left:auto; color:var(--muted); font-variant-numeric:tabular-nums; }
  main { padding:20px 24px 48px; display:grid; gap:20px; max-width:1400px; margin:0 auto; }
  .tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px; }
  .tile { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:12px 14px; }
  .tile .v { font-size:24px; font-weight:650; font-variant-numeric:tabular-nums; }
  .tile .k { color:var(--muted); font-size:12px; }
  section { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  section h2 { margin:0 0 10px; font-size:15px; }
  .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:20px; }
  @media (max-width: 980px) { .grid2 { grid-template-columns:1fr; } }
  .card { border:1px solid var(--line); border-radius:8px; padding:10px 12px; margin:8px 0; }
  .row { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  .pill { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px; border:1px solid var(--line); color:var(--muted); }
  .S0 { background:#fdecea; color:var(--red); border-color:#f5c2bd; font-weight:600; }
  .S1 { background:#fff4e0; color:var(--amber); border-color:#f3d6a4; font-weight:600; }
  .S2 { background:#eaf1fb; color:var(--blue); border-color:#c6d8f3; }
  .S3 { background:#f1f3f5; }
  .sentinel { background:#e8f5ee; color:var(--green); border-color:#bfe3cf; font-weight:600; }
  .muted { color:var(--muted); }
  pre { white-space:pre-wrap; margin:6px 0 0; font:13px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; background:#f6f8fa; padding:8px; border-radius:6px; }
  table { width:100%; border-collapse:collapse; }
  th, td { text-align:left; padding:7px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
  th { font-size:12px; color:var(--muted); font-weight:600; }
  button { font:inherit; border-radius:6px; border:1px solid var(--line); padding:5px 14px; cursor:pointer; background:#fff; }
  button.approve { background:var(--green); color:#fff; border-color:var(--green); }
  button.deny { color:var(--red); }
  .empty { color:var(--muted); font-style:italic; }
  .lane { font-size:12px; }
</style>
</head>
<body>
<header>
  <h1>Sift · Divya's Board</h1>
  <span class="sub">ChantaGo triage desk</span>
  <span class="clock" id="clock"></span>
</header>
<main>
  <div class="tiles" id="tiles"></div>
  <section><h2>Needs your approval</h2><div id="approvals"></div></section>
  <div class="grid2">
    <section><h2>Incidents</h2><div id="incidents"></div></section>
    <section><h2>Sent to reporters &amp; customers</h2><div id="outbox"></div></section>
  </div>
  <section><h2>Queue (sorted by impact: severity, then ₹ at risk, then people affected)</h2><div id="cases"></div></section>
  <div class="grid2">
    <section><h2>🩺 Intake Doctor: proposed fixes</h2><div id="fixes"></div></section>
    <section><h2>Generated for others</h2><div id="generated"></div></section>
  </div>
</main>
<script>
  var token = new URLSearchParams(location.search).get("token") || localStorage.getItem("siftToken") || "";
  if (token) localStorage.setItem("siftToken", token);
  function headers() { var h = { "content-type": "application/json" }; if (token) h.authorization = "Bearer " + token; return h; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
  function sev(s) { return s ? '<span class="pill ' + esc(s) + '">' + esc(s) + "</span>" : ""; }
  function rupees(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function ist(iso) { if (!iso) return ""; var d = new Date(Date.parse(iso) + 5.5 * 3600000); return d.toISOString().slice(0, 16).replace("T", " ") + " IST"; }
  function tile(v, k) { return '<div class="tile"><div class="v">' + v + '</div><div class="k">' + k + "</div></div>"; }

  function render(s) {
    var m = s.metrics;
    document.getElementById("clock").textContent = "Story time: " + ist(s.storyNow);
    document.getElementById("tiles").innerHTML =
      tile(m.reportsIn + " → " + m.engineerItems, "reports in → engineer items") +
      tile(m.detailsFoundWithoutAsking + " / " + m.questionsAsked, "details found without asking / questions asked") +
      tile(esc(m.timeSaved.label), "waiting saved (" + m.timeSaved.roundTripsAvoided + " round trips avoided)") +
      tile(rupees(m.rupeesAtRisk), "money at risk in open incidents") +
      tile(m.incidentsBySentinel + " · " + m.bestSentinelLeadMinutes + " min", "🛰 incidents caught by Sentinel · best lead before first complaint") +
      tile(m.pendingApprovals, "waiting for your approval");

    document.getElementById("approvals").innerHTML = s.approvals.length ? s.approvals.map(function (a) {
      return '<div class="card"><div class="row"><b>' + esc(a.toolName || "approval") + '</b><span class="pill">' + esc(a.caseId || "") + '</span>' +
        '<span style="margin-left:auto" class="row"><button class="approve" data-s="' + esc(a.sessionId) + '" data-i="' + esc(a.interactionId) + '" data-d="approve">Approve</button>' +
        '<button class="deny" data-s="' + esc(a.sessionId) + '" data-i="' + esc(a.interactionId) + '" data-d="deny">Deny</button></span></div>' +
        (a.prompt ? "<pre>" + esc(a.prompt) + "</pre>" : "") + "</div>";
    }).join("") : '<div class="empty">Nothing waiting.</div>';

    document.getElementById("incidents").innerHTML = s.incidents.length ? s.incidents.map(function (i) {
      var lead = i.sentinelLeadMinutes != null && i.sentinelLeadMinutes > 0 ? '<span class="pill sentinel">🛰 opened ' + i.sentinelLeadMinutes + " min before the first complaint</span>" : (i.openedBy === "sentinel" ? '<span class="pill sentinel">🛰 opened by Sentinel</span>' : "");
      return '<div class="card"><div class="row">' + sev(i.severity) + "<b>" + esc(i.id) + "</b> " + esc(i.title) + "</div>" +
        '<div class="row muted">' + lead + '<span class="pill">' + i.caseIds.length + " report(s) attached</span>" +
        (i.rupeesAtRisk ? '<span class="pill">' + rupees(i.rupeesAtRisk) + " at risk</span>" : "") +
        '<span class="pill">' + esc(i.usersAffected) + " affected</span>" + (i.kitPath ? '<span class="pill">🧰 kit: ' + esc(i.kitPath) + "</span>" : "") + "</div>" +
        (i.clusterSummary ? '<div class="muted" style="margin-top:6px">🔎 ' + esc(i.clusterSummary) + "</div>" : "") + "</div>";
    }).join("") : '<div class="empty">No incidents.</div>';

    document.getElementById("outbox").innerHTML = s.outbox.length ? s.outbox.slice().reverse().map(function (o) {
      return '<div class="card"><div class="row"><span class="pill">' + esc(o.kind) + '</span><span class="pill">' + esc(o.channel) + "</span> to " + esc(o.to) +
        '<span class="pill">' + esc(o.language) + "</span>" + (o.questions ? '<span class="pill">' + o.questions + " question(s)</span>" : "") + "</div><pre>" + esc(o.text) + "</pre></div>";
    }).join("") : '<div class="empty">Nothing sent yet.</div>';

    var rows = s.cases.filter(function (c) { return c.source !== "sentinel"; }).map(function (c) {
      return "<tr><td>" + sev(c.severity) + "</td><td><b>" + esc(c.caseId) + '</b><div class="muted">' + esc(c.source) + "</div></td><td>" +
        esc(c.verdict || c.summary) + '<div class="muted">' + esc(c.questionsSaved) + (c.questionsAsked ? " · asked " + c.questionsAsked : " · asked nothing") + "</div></td>" +
        '<td class="lane">' + esc(c.lane || "") + "</td><td>" + esc(c.status) + '<div class="muted">' + esc([c.links.ticket, c.links.incident, c.links.issue].filter(Boolean).join(" · ")) + "</div></td>" +
        "<td>" + (c.rupeesAtRisk ? rupees(c.rupeesAtRisk) : "") + "</td></tr>";
    }).join("");
    document.getElementById("cases").innerHTML = rows ? "<table><tr><th>Sev</th><th>Case</th><th>Verdict</th><th>Lane</th><th>Status / links</th><th>₹ at risk</th></tr>" + rows + "</table>" : '<div class="empty">No reports yet: run bash scripts/replay-overnight.sh</div>';

    document.getElementById("fixes").innerHTML = s.intakeFixes.length ? s.intakeFixes.map(function (p) {
      return '<div class="card"><b>' + esc(p.source) + "</b>: " + esc(p.problem) + '<div class="muted">' + esc(p.evidence) + "</div><pre>" + esc(p.fix) + "</pre></div>";
    }).join("") : '<div class="empty">Run the intake-doctor schedule to get proposals.</div>';

    var gen = [];
    s.tickets.forEach(function (t) { gen.push('<div class="card">' + sev(t.severity) + " <b>" + esc(t.id) + "</b> " + esc(t.title) + '<div class="muted">out/tickets/' + esc(t.id) + ".md</div></div>"); });
    s.notices.forEach(function (n) { gen.push('<div class="card">🪧 Store notice · ' + esc(n.storeId) + '<div class="muted">' + esc(n.file) + "</div></div>"); });
    s.regressionTests.forEach(function (r) { gen.push('<div class="card">🧪 Regression test · ' + esc(r.issueId) + " · " + esc(r.title) + "</div>"); });
    s.feedback.forEach(function (f) { gen.push('<div class="card">💡 Product feedback · ' + esc(f.summary) + "</div>"); });
    document.getElementById("generated").innerHTML = gen.join("") || '<div class="empty">Nothing yet.</div>';
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-d]");
    if (!b) return;
    b.disabled = true;
    fetch("/eve/v1/qa/respond", { method: "POST", headers: headers(), body: JSON.stringify({ sessionId: b.dataset.s, interactionId: b.dataset.i, decision: b.dataset.d }) })
      .then(function () { setTimeout(load, 800); });
  });

  function load() {
    fetch("/eve/v1/qa/state", { headers: headers() }).then(function (r) {
      if (r.status === 401) { token = prompt("QA console token") || ""; localStorage.setItem("siftToken", token); return null; }
      return r.json();
    }).then(function (s) { if (s) render(s); });
  }
  load();
  setInterval(load, 3000);
</script>
</body>
</html>`;

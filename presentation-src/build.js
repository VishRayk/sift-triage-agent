// Builds ../sift/docs/Sift-presentation.pptx: the Sift pitch deck.
// Structured deck (theme + layouts + sections), product screenshots from assets/, Lucide icons, native charts,
// speaker notes. No gradients, no neon, no decorative stripes. Rebuild: node capture.mjs && node build.js
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require(process.env.APPLY_THEME);

const OUT = process.env.OUT || path.resolve("../sift/docs/Sift-presentation.pptx");
const A = path.resolve("assets");

const THEME = {
  name: "Sift",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "111111", lt1: "FFFFFF", dk2: "0B0B0C", lt2: "F5F6F8",
    accent1: "257DE0", accent2: "1B64BE", accent3: "0E3D7E", accent4: "84B9F3", accent5: "666666", accent6: "E3E6EA",
    hlink: "257DE0", folHlink: "1B64BE",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Sift: the triage desk that finds before it asks";
pres.subject = "IndiaMART hackathon, Problem 27: The It's Broken Bug Report";
pres.author = "VishRayk";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, M = 0.6, CW = W - 2 * M;

// ─── Layouts ──────────────────────────────────────────────────────────────────
pres.defineSlideMaster({
  title: "Dark title",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.55, w: 5.7, h: 1.2, fontSize: 66, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "Title" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.9, w: 5.95, h: 1.2, fontSize: 24, color: C.accent4, valign: "top", margin: 0 }, text: "Subtitle" } },
  ],
});
pres.defineSlideMaster({
  title: "Dark statement",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.3, w: 7.4, h: 1.9, fontSize: 44, bold: true, color: C.background1, valign: "top", margin: 0 }, text: "Statement" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.3, w: 7.4, h: 1.0, fontSize: 20, color: C.accent4, valign: "top", margin: 0 }, text: "Supporting line" } },
  ],
});
pres.defineSlideMaster({
  title: "Content",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.42, w: CW, h: 0.8, fontSize: 36, bold: true, color: C.text1, valign: "middle", margin: 0 }, text: "Title" } },
    { text: { text: "Sift · Problem 27 · IndiaMART hackathon", options: { x: M, y: 7.02, w: 6, h: 0.28, fontSize: 10, color: C.accent5, margin: 0, isTextBox: true } } },
  ],
  slideNumber: { x: W - M - 0.6, y: 7.02, w: 0.6, h: 0.28, fontSize: 10, color: C.accent5, align: "right" },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
let n = 0;
const id = (s) => `${s}-${++n}`;
const shadow = () => ({ type: "outer", color: "000000", opacity: 0.12, blur: 10, offset: 3, angle: 90 });
function pngSize(file) { const b = fs.readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
function title(s, t) { s.addText(t, { placeholder: "title" }); }
function text(s, t, o) { s.addText(t, { margin: 0, isTextBox: true, valign: "top", color: C.text1, fontSize: 16, ...o, objectName: o.objectName || id("text") }); }
function card(s, x, y, w, h, fill = C.background2, line = HEX.accent6) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: line, width: 0.75 }, objectName: id("card") });
}
function tile(s, icon, x, y, size = 0.55, fill = C.accent1) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: size, h: size, rectRadius: 0.1, fill: { color: fill }, line: { color: HEX.accent1, width: 0 }, objectName: id("icon-tile") });
  const p = size * 0.24;
  s.addImage({ path: path.join(A, "icons", `${icon}.png`), x: x + p, y: y + p, w: size - 2 * p, h: size - 2 * p, altText: `${icon} icon`, objectName: id("icon") });
}
function letter(s, ch, x, y, size) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: size, h: size, rectRadius: 0.14, fill: { color: C.accent1 }, line: { color: HEX.accent1, width: 0 }, objectName: id("mark") });
  text(s, ch, { x, y, w: size, h: size, align: "center", valign: "middle", fontSize: Math.round(size * 32), bold: true, color: C.background1 });
}
/** A screenshot in a white frame. browser=true adds a slim top bar with three dots. Fits inside w x maxH. */
function shot(s, file, { x, y, w, maxH, browser = false, alt }) {
  const { w: iw, h: ih } = pngSize(path.join(A, file));
  const bar = browser ? 0.26 : 0, pad = 0.08;
  let fw = w, ih2 = (fw - 2 * pad) * (ih / iw);
  if (maxH && ih2 + bar + 2 * pad > maxH) { ih2 = maxH - bar - 2 * pad; fw = ih2 * (iw / ih) + 2 * pad; }
  const fx = x + (w - fw) / 2, fh = ih2 + bar + 2 * pad;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: fx, y, w: fw, h: fh, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: HEX.accent6, width: 0.75 }, shadow: shadow(), objectName: id("frame") });
  if (browser) {
    [0, 1, 2].forEach((i) => s.addShape(pres.shapes.OVAL, { x: fx + 0.16 + i * 0.16, y: y + 0.09, w: 0.09, h: 0.09, fill: { color: "D5D9DF" }, line: { color: "D5D9DF", width: 0 }, objectName: id("dot") }));
  }
  s.addImage({ path: path.join(A, file), x: fx + pad, y: y + bar + pad, w: fw - 2 * pad, h: ih2, altText: alt || file, objectName: id("shot") });
  return { x: fx, y, w: fw, h: fh };
}
const chartText = { catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", titleFontFace: "+mn-lt", legendFontFace: "+mn-lt" };
const bars = (o) => ({ ...chartText, showValue: true, dataLabelPosition: "outEnd", dataLabelColor: HEX.dk1, dataLabelFontSize: 14, catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, catAxisLineShow: true, showLegend: false, showTitle: true, titleFontSize: 16, titleColor: HEX.dk1, ...o });

// ─── 1 · Title ────────────────────────────────────────────────────────────────
pres.addSection({ title: "Opening" });
{
  const s = pres.addSlide({ masterName: "Dark title", sectionTitle: "Opening" });
  letter(s, "S", M, 1.35, 0.85);
  s.addText("Sift", { placeholder: "title" });
  s.addText("The triage desk that finds before it asks", { placeholder: "body" });
  text(s, "IndiaMART hackathon · Problem 27: The “It's Broken” Bug Report · an eve agent on Gemini", { x: M, y: 6.45, w: 5.9, h: 0.55, fontSize: 13, color: C.accent5 });
  const f = shot(s, "board-hero.png", { x: 6.75, y: 1.2, w: 6.0, browser: true, alt: "Divya's Board after the overnight run" });
  text(s, "Divya's Board, after the overnight run", { x: f.x, y: f.y + f.h + 0.15, w: f.w, h: 0.3, fontSize: 12, color: C.accent5 });
  s.addNotes("Sift is an eve agent that works as a bug-triage desk for a fictional Kochi grocery app, ChantaGo. It turns vague reports into engineer-ready bug reports, one incident per pattern, reopened regressions, or an honest 'not a bug', and it asks the reporter as little as possible. On the right: the real Board after the recorded run.");
}

// ─── 2 · The problem ──────────────────────────────────────────────────────────
pres.addSection({ title: "The problem" });
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The problem" });
  title(s, "Every morning, the queue says “not working”");
  const quotes = [
    ["star", "Play Store", "“App not working. Worst app. 1 star.”"],
    ["ticket", "Support ticket", "“Payment cut ho gaya but order nahi hua!!! ₹1,240 gaya.”"],
    ["smartphone", "14 support chats", "“Since the update I can't log in, OTP never comes.”"],
    ["git-branch", "GitHub, intern", "“Fix the bug in cart” (empty body)"],
  ];
  quotes.forEach(([icon, src, q], i) => {
    const y = 1.5 + i * 1.27;
    card(s, M, y, 6.45, 1.05);
    tile(s, icon, M + 0.25, y + 0.25, 0.55);
    text(s, src, { x: M + 1.05, y: y + 0.17, w: 5.2, h: 0.28, fontSize: 12, bold: true, color: C.accent2 });
    text(s, q, { x: M + 1.05, y: y + 0.47, w: 5.2, h: 0.45, fontSize: 16 });
  });
  const stats = [
    ["message-circle", "5 questions", "asked again and again before an engineer can even look", C.accent1],
    ["clock", "~19 hours", "average wait for a reporter to reply, and half never do", C.accent1],
    ["banknote", "2 days", "a payment bug sat as “payment issue pls check” while 40 customers had been charged", C.accent3],
  ];
  stats.forEach(([icon, big, label, color], i) => {
    const y = 1.5 + i * 1.72;
    tile(s, icon, 7.55, y + 0.1, 0.62, color);
    text(s, big, { x: 8.4, y, w: 4.3, h: 0.8, fontSize: 40, bold: true, color });
    text(s, label, { x: 8.4, y: y + 0.8, w: 4.33, h: 0.75, fontSize: 14, color: C.accent5 });
  });
  s.addNotes("These are the overnight reports from the brief. The real cost is the loop: go back, ask the same five questions, wait about a day. The story's worst failure was an understated payment bug that sat for two days.");
}

// ─── 3 · The 8 reports → outcomes ────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The problem" });
  title(s, "This morning's 8 reports, and what Sift did with them");
  const items = [
    ["banknote", "₹1,240 “payment cut ho gaya” (Hinglish)", "Found the payment from the ticket's phone number: captured, no order. Paged payments, replied in Hinglish, 0 questions"],
    ["smartphone", "14× “OTP never comes”", "One incident, opened by Sentinel 25 min before the first chat. Mixed app versions, one network: not the update"],
    ["hash", "QA Slack: checkout crash on staging", "Crash exists only on build rc.4, so the bug was filed against rc.4 with the crash group"],
    ["mail", "Email + screenshot of another app", "Checked their real cart; asked kindly for a ChantaGo screenshot"],
    ["git-branch", "Intern's empty GitHub issue", "Friendly reply with what a good report needs; kept out of the engineering queue"],
    ["store", "Store partner: “prices are wrong”", "Prices match the late-night rule: explained in Malayalam, printable notice, won't-fix for Divya"],
    ["git-compare", "Power user on v4.8.2, matches #312", "#312 fixed in 4.8.1 and 4.8.2 ≥ 4.8.1, so it's a regression: reopened after approval, test added"],
    ["star", "1-star “App not working”", "Device and version from review metadata → startup crash; honest public reply for Divya to approve"],
  ];
  const cw = (CW - 0.23) / 2;
  items.forEach(([icon, rep, out], i) => {
    const x = M + (i % 2) * (cw + 0.23), y = 1.42 + Math.floor(i / 2) * 1.36;
    card(s, x, y, cw, 1.22);
    tile(s, icon, x + 0.2, y + 0.2, 0.5);
    text(s, rep, { x: x + 0.88, y: y + 0.14, w: cw - 1.05, h: 0.34, fontSize: 15, bold: true });
    text(s, out, { x: x + 0.88, y: y + 0.5, w: cw - 1.05, h: 0.62, fontSize: 14, color: C.accent5 });
  });
  s.addNotes("Every report ends in a definite outcome. The pattern: look it up first, then decide. Divya only sees what needs a human: public replies, won't-fix, reopening, and messages to customers who didn't write in.");
}

// ─── 4 · Approach ─────────────────────────────────────────────────────────────
pres.addSection({ title: "The solution" });
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Find before you ask");
  const steps = [
    ["inbox", "Intake", "7 sources, one shape; reporter identified in code"],
    ["search", "Look up", "orders, payments, devices, crashes, deploys, prices"],
    ["git-compare", "Relate", "duplicate, regression or cluster: version check in code"],
    ["scale", "Judge", "severity from facts only, never from tone"],
    ["zap", "Act", "page on-call, incident, file, reopen, close"],
    ["reply", "Reply", "their language, at most 2 questions, no promises"],
  ];
  const bw = (CW - 5 * 0.17) / 6;
  steps.forEach(([icon, name, desc], i) => {
    const x = M + i * (bw + 0.17);
    card(s, x, 1.45, bw, 2.6, C.background1);
    tile(s, icon, x + 0.2, 1.65, 0.55);
    text(s, `Step ${i + 1}`, { x: x + 0.2, y: 2.35, w: bw - 0.4, h: 0.26, fontSize: 11, bold: true, color: C.accent2 });
    text(s, name, { x: x + 0.2, y: 2.6, w: bw - 0.4, h: 0.4, fontSize: 20, bold: true });
    text(s, desc, { x: x + 0.2, y: 3.05, w: bw - 0.35, h: 0.95, fontSize: 14, color: C.accent5 });
  });
  const lanes = [
    ["banknote", "Money & trust first", "Payments and logins are escalated before anything else, with a hook as a backstop"],
    ["file-check", "Engineer-ready", "Every fact is marked reporter / looked up / guessed, or listed as missing"],
    ["message-circle", "Not a bug, explained", "Checked against the rules, explained kindly; Divya approves the close"],
  ];
  const lw = (CW - 2 * 0.2) / 3;
  lanes.forEach(([icon, h, d], i) => {
    const x = M + i * (lw + 0.2), dark = i === 0;
    card(s, x, 4.35, lw, 2.25, dark ? C.text2 : C.background2, dark ? HEX.dk2 : HEX.accent6);
    tile(s, icon, x + 0.25, 4.6, 0.55);
    text(s, h, { x: x + 1.0, y: 4.68, w: lw - 1.2, h: 0.42, fontSize: 19, bold: true, color: dark ? C.background1 : C.text1 });
    text(s, d, { x: x + 0.25, y: 5.35, w: lw - 0.5, h: 1.1, fontSize: 15, color: dark ? C.accent6 : C.accent5 });
  });
  s.addNotes("For every missing detail Sift looks it up first, infers it with a stated confidence second, and only then asks: at most two questions. Every report lands in one of three lanes.");
}

// ─── 5 · Three MVPs ───────────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Three MVPs, each demoable on its own");
  const mvps = [
    ["inbox", "Triage desk", "Reports from 7 sources become engineer-ready bugs, one incident per pattern, reopened regressions, or an honest “not a bug”.", "0 questions", "asked to the ₹1,240 customer", "board-found.png"],
    ["radar", "Sentinel", "Rules in code check payments-without-orders and OTP delivery every 5 minutes, and open the incident before anyone complains.", "25 min", "ahead of the first complaint, twice", "board-lead.png"],
    ["layout-dashboard", "Divya's Board", "One page: lanes, incidents, ₹ at risk, six live charts, and Approve / Deny for anything public, final or “won't fix”.", "6 charts", "plus one-click approvals", "board-approvals.png"],
  ];
  const cw = (CW - 2 * 0.2) / 3;
  mvps.forEach(([icon, h, d, big, small, img], i) => {
    const x = M + i * (cw + 0.2), y = 1.42;
    card(s, x, y, cw, 5.3);
    shot(s, img, { x: x + 0.2, y: y + 0.2, w: cw - 0.4, maxH: 2.1 });
    tile(s, icon, x + 0.25, y + 2.5, 0.48);
    text(s, h, { x: x + 0.88, y: y + 2.52, w: cw - 1.05, h: 0.45, fontSize: 22, bold: true });
    text(s, d, { x: x + 0.25, y: y + 3.15, w: cw - 0.45, h: 1.15, fontSize: 14, color: C.accent5 });
    text(s, big, { x: x + 0.25, y: y + 4.3, w: cw - 0.45, h: 0.55, fontSize: 30, bold: true, color: C.accent1 });
    text(s, small, { x: x + 0.25, y: y + 4.85, w: cw - 0.45, h: 0.3, fontSize: 13, color: C.accent5 });
  });
  s.addNotes("Three pieces, each working on its own. The triage desk handles reports; Sentinel catches problems with zero complaints; the Board is Divya's one place to see and decide. The images are the real Board from the recorded run.");
}

// ─── 6 · Product shot: the Board ─────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Divya's Board: the whole morning on one page");
  shot(s, "board-hero.png", { x: M, y: 1.45, w: 7.9, browser: true, alt: "Divya's Board with KPI tiles, approvals and charts" });
  const feats = [
    ["gauge", "Six live charts", "outcomes, sources, severity, found-vs-asked, Sentinel lead time, ₹ at risk"],
    ["siren", "Incidents", "with the Sentinel lead badge and what the reporters have in common"],
    ["list-checks", "Impact-sorted queue", "severity, then ₹ at risk, then people affected"],
    ["user-check", "Approve / Deny", "for anything public, final or “won't fix”"],
  ];
  feats.forEach(([icon, h, d], i) => {
    const y = 1.5 + i * 1.3;
    tile(s, icon, 8.85, y, 0.55);
    text(s, h, { x: 9.6, y: y - 0.02, w: 3.13, h: 0.36, fontSize: 17, bold: true });
    text(s, d, { x: 9.6, y: y + 0.36, w: 3.13, h: 0.75, fontSize: 14, color: C.accent5 });
  });
  s.addNotes("This is the real Board after the overnight run: 21 reports in, 6 engineer items, 150 details found vs 2 questions asked. It refreshes every 3 seconds; approvals are answered here.");
}

// ─── 7 · Sentinel ─────────────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Sentinel opens the incident before anyone complains");
  // time scale: 21:30 → 00:30, with room for outer labels inside the left column
  const x0 = 2.2, aw = 3.3, t0 = 21 * 60 + 30, span = 180;
  const X = (hh, mm) => x0 + (((hh < 12 ? hh + 24 : hh) * 60 + mm - t0) / span) * aw;
  const rows = [
    ["OTP SMS to one network collapses", 21, 45, 22, 10, "VayuNet, north Kerala: 97% → 8% delivery"],
    ["4 UPI payments, no order created", 23, 55, 0, 20, "₹4,960 across 4 customers; webhook 502s"],
  ];
  rows.forEach(([label, h1, m1, h2, m2, sub], i) => {
    const y = 2.05 + i * 1.3;
    text(s, label, { x: M, y: y - 0.55, w: 6.4, h: 0.35, fontSize: 18, bold: true });
    const a = X(h1, m1), b = X(h2, m2);
    s.addShape(pres.shapes.LINE, { x: a, y: y + 0.2, w: b - a, h: 0, line: { color: HEX.accent1, width: 4 }, objectName: id("lead") });
    s.addShape(pres.shapes.OVAL, { x: a - 0.13, y: y + 0.07, w: 0.26, h: 0.26, fill: { color: C.accent1 }, line: { color: HEX.lt1, width: 1.5 }, objectName: id("dot") });
    s.addShape(pres.shapes.OVAL, { x: b - 0.13, y: y + 0.07, w: 0.26, h: 0.26, fill: { color: C.text1 }, line: { color: HEX.lt1, width: 1.5 }, objectName: id("dot") });
    text(s, "+25 min", { x: (a + b) / 2 - 0.6, y: y - 0.22, w: 1.2, h: 0.28, fontSize: 14, bold: true, color: C.accent2, align: "center" });
    text(s, `${String(h1).padStart(2, "0")}:${String(m1).padStart(2, "0")} detected`, { x: a - 1.9, y: y + 0.08, w: 1.7, h: 0.28, fontSize: 12, color: C.accent2, align: "right" });
    text(s, `${String(h2).padStart(2, "0")}:${String(m2).padStart(2, "0")} first complaint`, { x: b + 0.2, y: y + 0.08, w: 1.9, h: 0.28, fontSize: 12, color: C.text1 });
    text(s, sub, { x: M, y: y + 0.45, w: 6.4, h: 0.3, fontSize: 14, color: C.accent5 });
  });
  card(s, M, 4.35, 6.45, 2.3);
  tile(s, "radar", M + 0.25, 4.55, 0.5);
  text(s, "At detection", { x: M + 0.9, y: 4.6, w: 5.2, h: 0.4, fontSize: 18, bold: true });
  text(s, [
    { text: "Plain code rules, no model call when all is well", options: { bullet: true, breakLine: true } },
    { text: "On-call paged (payments / auth); one incident; Incident Kit written", options: { bullet: true, breakLine: true } },
    { text: "Message to the 4 silent customers drafted for Divya", options: { bullet: true, breakLine: true } },
    { text: "Later complaints attach to it, with zero model calls", options: { bullet: true } },
  ], { x: M + 0.25, y: 5.15, w: 6.0, h: 1.4, fontSize: 14, paraSpaceAfter: 4 });
  shot(s, "board-incidents.png", { x: 7.35, y: 1.45, w: CW - 6.75, maxH: 5.2, alt: "Incidents on the Board with the 'opened 25 min before the first complaint' badge" });
  s.addNotes("Story time: OTP delivery collapses at 21:40; Sentinel opens the incident at 21:45; the first chat arrives at 22:10. Payments: four orphan captures by 23:55, the ₹1,240 ticket at 00:20. When the ticket arrives, payments on-call is already on it, so it is paged once, not twice. Right: the incidents as they appear on the Board.");
}

// ─── 8 · Patterns ─────────────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "14 complaints become 1 incident, and the claim is tested");
  const common = bars({ w: 3.95, h: 3.6, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [HEX.accent1], barGapWidthPct: 60 });
  s.addChart(pres.charts.BAR, [{ name: "Reporters", labels: ["VayuNet", "Other networks"], values: [14, 0] }], { ...common, x: M, y: 1.5, title: "Mobile network (14 reporters)", objectName: id("chart-network") });
  s.addChart(pres.charts.BAR, [{ name: "Reporters", labels: ["4.9.0 (“the update”)", "4.8.2"], values: [8, 6] }], { ...bars({ w: 3.95, h: 3.6, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [HEX.accent1], barGapWidthPct: 60 }), x: M + 4.15, y: 1.5, title: "App version (14 reporters)", objectName: id("chart-version") });
  card(s, 9.0, 1.5, W - M - 9.0, 3.6, C.text2, HEX.dk2);
  tile(s, "search", 9.25, 1.72, 0.5);
  text(s, "Verdict", { x: 9.9, y: 1.8, w: 2.6, h: 0.35, fontSize: 16, bold: true, color: C.accent4 });
  text(s, "One network, mixed versions: the update isn't the cause. It's still our incident, because our customers can't log in.", { x: 9.25, y: 2.45, w: 3.3, h: 2.5, fontSize: 17, color: C.background1 });
  card(s, M, 5.35, CW, 1.3);
  tile(s, "git-compare", M + 0.25, 5.6, 0.5);
  text(s, "Regression or duplicate is decided in code, not by the model", { x: M + 0.95, y: 5.5, w: 11, h: 0.35, fontSize: 16, bold: true });
  text(s, "Power user on 4.8.2; #312 was fixed in 4.8.1. Since 4.8.2 ≥ 4.8.1 it's a regression: reopen (Divya approves) and add a regression test. Older than the fix would be a duplicate: ask them to update.", { x: M + 0.95, y: 5.87, w: 11, h: 0.7, fontSize: 14, color: C.accent5 });
  s.addNotes("The cluster analysis runs in code over the reporters' customer records. All 14 share VayuNet and north Kerala, but 8 are on 4.9.0 and 6 on 4.8.2, so 'since the update' is correlation, not cause.");
}

// ─── 9 · Severity on facts ────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Severity is judged on facts, not tone");
  card(s, M, 1.5, 3.75, 2.45);
  tile(s, "message-square", M + 0.25, 1.72, 0.48);
  text(s, "What the reporter wrote", { x: M + 0.88, y: 1.8, w: 2.7, h: 0.32, fontSize: 14, bold: true, color: C.accent5 });
  text(s, "“WORST APP!!! 1 star”", { x: M + 0.25, y: 2.45, w: 3.3, h: 0.45, fontSize: 20, bold: true });
  text(s, "“payment issue pls check”", { x: M + 0.25, y: 3.05, w: 3.3, h: 0.45, fontSize: 20, bold: true });
  text(s, "→", { x: M + 3.8, y: 2.35, w: 0.45, h: 0.6, fontSize: 32, bold: true, color: C.accent1, align: "center" });
  card(s, M + 4.3, 1.5, 3.75, 2.45, C.text2, HEX.dk2);
  tile(s, "scale", M + 4.55, 1.72, 0.48);
  text(s, "What the severity judge sees", { x: M + 5.18, y: 1.8, w: 2.75, h: 0.32, fontSize: 14, bold: true, color: C.accent4 });
  text(s, "Startup crash, Android 11/12 low-RAM, 382 users → S1", { x: M + 4.55, y: 2.45, w: 3.3, h: 0.6, fontSize: 15, color: C.background1 });
  text(s, "Money taken without service → S0", { x: M + 4.55, y: 3.15, w: 3.3, h: 0.5, fontSize: 15, color: C.background1 });
  text(s, "The severity judge is a separate eve subagent with no tools. It only ever sees the message it's sent, so tone can't leak in. That's how “pls check” can't hide a payment bug again.", { x: M, y: 4.3, w: 8.05, h: 1.3, fontSize: 17 });
  s.addChart(pres.charts.BAR, [{ name: "Reports", labels: ["S0", "S1", "S2", "S3"], values: [1, 16, 1, 3] }], {
    ...bars({ barDir: "col", chartColors: [HEX.accent3, HEX.accent2, "338CED", HEX.accent4], barGapWidthPct: 50 }),
    x: 9.05, y: 1.45, w: W - M - 9.05, h: 4.65, title: "Severity of the 21 reports", objectName: id("chart-severity"),
  });
  text(s, "Dark = more severe; each bar is labelled", { x: 9.05, y: 6.15, w: W - M - 9.05, h: 0.3, fontSize: 12, color: C.accent5 });
  s.addNotes("The 14 OTP reports are S1: a core flow broken for a segment. The one S0 is the money case. The judge's rubric makes S0 only money, data exposure, or an outage for all users.");
}

// ─── 10 · Replies in their language ──────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "Replies in the reporter's own language");
  const f = shot(s, "kit-replies.png", { x: M, y: 1.45, w: 6.3, maxH: 5.25, alt: "Incident Kit support replies in English, Hinglish, Malayalam and Manglish" });
  text(s, "Incident Kit: support replies for the payment incident", { x: f.x, y: f.y + f.h + 0.08, w: f.w, h: 0.26, fontSize: 11, color: C.accent5 });
  shot(s, "store-notice.png", { x: 7.2, y: 1.45, w: W - M - 7.2, alt: "Printable late-night pricing notice in Malayalam and English" });
  const pts = [
    ["languages", "Mirrors the reporter", "English, Hinglish, Manglish, Malayalam, checked against what they wrote"],
    ["shield-check", "Checked before sending", "one script, no promises, no personal data, at most 2 questions"],
    ["store", "Helps the store too", "a printable Malayalam + English notice, so staff aren't blamed for late-night prices"],
  ];
  pts.forEach(([icon, h, d], i) => {
    const y = 4.05 + i * 0.9;
    tile(s, icon, 7.2, y, 0.48);
    text(s, h, { x: 7.85, y: y - 0.04, w: 4.9, h: 0.32, fontSize: 16, bold: true });
    text(s, d, { x: 7.85, y: y + 0.28, w: 4.9, h: 0.55, fontSize: 13, color: C.accent5 });
  });
  s.addNotes("Real outputs from the run. The Malayalam is machine-generated and needs a native speaker's review before real use; the guard checks the script and language, not the quality of the Malayalam.");
}

// ─── 11 · Odd cases ───────────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "The solution" });
  title(s, "The odd cases, handled like a good support lead");
  const p1 = shot(s, "basketbee-cart.png", { x: M, y: 1.45, w: 2.2, maxH: 4.7, alt: "Customer's screenshot from another grocery app" });
  const p2 = shot(s, "chantago-cart.png", { x: M + 2.45, y: 1.45, w: 2.2, maxH: 4.7, alt: "The ChantaGo cart screenshot Sift asked for" });
  text(s, "What they sent", { x: p1.x, y: p1.y + p1.h + 0.12, w: p1.w, h: 0.3, fontSize: 13, bold: true, align: "center" });
  text(s, "What Sift asked for", { x: p2.x, y: p2.y + p2.h + 0.12, w: p2.w, h: 0.3, fontSize: 13, bold: true, align: "center" });
  const cases = [
    ["mail", "A screenshot from another app", "Assume an honest mix-up: check their real ChantaGo cart, ask once for the right screenshot, file nothing until it arrives."],
    ["git-branch", "The intern's empty issue", "“Hi Rohan! Thanks for opening the issue. Could you please share the app version and what happens exactly (steps or error message)…?”"],
    ["circle-check", "Closing the loop", "“The bug where your cart quantity reset to 1 after app resume has been fixed in version 4.9.1. Thank you so much for your report…”"],
  ];
  cases.forEach(([icon, h, d], i) => {
    const y = 1.45 + i * 1.75;
    card(s, 5.6, y, W - M - 5.6, 1.55);
    tile(s, icon, 5.85, y + 0.25, 0.5);
    text(s, h, { x: 6.5, y: y + 0.27, w: 6.0, h: 0.36, fontSize: 17, bold: true });
    text(s, d, { x: 6.5, y: y + 0.68, w: 6.0, h: 0.8, fontSize: 14, color: C.accent5, italic: i > 0 });
  });
  s.addNotes("Both phone screens are the fictional demo screenshots. The two quotes are Sift's real replies from the recorded run: the mentoring reply to the intern, and the fix notice the close-the-loop schedule sent to the power user.");
}

// ─── 12 · Results ─────────────────────────────────────────────────────────────
pres.addSection({ title: "Results" });
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "Results" });
  title(s, "One real run on Gemini, from the demo video");
  const stats = [
    ["21 → 6", "reports in → engineer items (3 bug reports, 3 incidents)"],
    ["150 / 2", "details found without asking / questions asked"],
    ["~15 days", "of reporter waiting saved (19 round trips × 19 h)"],
    ["₹4,960", "found at risk; payments paged before the first ticket"],
  ];
  stats.forEach(([big, label], i) => {
    const y = 1.45 + i * 1.3;
    text(s, big, { x: M, y, w: 2.75, h: 0.8, fontSize: 40, bold: true, color: C.accent1 });
    text(s, label, { x: M + 2.8, y: y + 0.1, w: 2.75, h: 0.75, fontSize: 14, color: C.accent5, valign: "middle" });
  });
  const f = shot(s, "board-charts.png", { x: 6.4, y: 1.45, w: W - M - 6.4, browser: true, alt: "The Board's six charts after the run" });
  shot(s, "board-tiles.png", { x: 6.4, y: f.y + f.h + 0.25, w: W - M - 6.4, alt: "The Board's KPI tiles after the run" });
  s.addNotes("These numbers come from the recorded run: Sentinel at 21:45 and 23:55, then the 21 overnight messages, then Divya's approvals on the Board. The images are the Board's charts and tiles from that run.");
}

// ─── 13 · Gates + approvals ──────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "Results" });
  title(s, "Rules enforced in code, and Divya stays in control");
  const gates = [
    ["file-check", "Ready to file?", "Refused until every essential is present or explained"],
    ["shield-check", "Safe to send?", "No personal data, no refund-date or fix-date promises, ≤ 2 questions"],
    ["languages", "Right language?", "Checked against what the reporter wrote, in one script"],
    ["git-compare", "Really a regression?", "Reopening is refused unless the version check says so"],
    ["user-check", "Who approves?", "Only the QA lead: public, final and “won't fix” actions"],
    ["reply", "Reporter first", "Answer them before anything waits on Divya; one page per incident"],
  ];
  gates.forEach(([icon, h, d], i) => {
    const y = 1.45 + i * 0.86;
    tile(s, icon, M, y + 0.05, 0.48);
    text(s, h, { x: M + 0.65, y, w: 5.3, h: 0.32, fontSize: 16, bold: true });
    text(s, d, { x: M + 0.65, y: y + 0.32, w: 5.3, h: 0.45, fontSize: 14, color: C.accent5 });
  });
  const f = shot(s, "board-approvals.png", { x: 6.85, y: 1.45, w: W - M - 6.85, browser: true, alt: "The four real approval requests from the run, on the Board" });
  text(s, "Each rule was added or tightened after a real run caught it: a “will be refunded within 5–7 days” promise, an English reply to a Hinglish customer, a double page, Hindi script inside Hinglish.", { x: 6.85, y: f.y + f.h + 0.2, w: W - M - 6.85, h: 1.0, fontSize: 14 });
  s.addNotes("In eve, hooks only observe, so gates live in approval policies: they can block a call before it runs and tell the model why, so it rewrites and tries again. Right: the four real approval requests from the run, as Divya saw them before answering.");
}

// ─── 14 · eve features ────────────────────────────────────────────────────────
pres.addSection({ title: "How it's built" });
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "How it's built" });
  title(s, "Every eve feature is there for a reason");
  const feats = [
    ["webhook", "Channels", "One intake webhook for 7 sources; replies continue the same session; the Board"],
    ["package", "Tools (32)", "Lookups over the backend, and actions: page, incident, file, reopen, close, reply"],
    ["shield-check", "Approval policies", "The rules in code, and Divya-only approvals"],
    ["bot", "Subagents", "Duplicate detective (own search tools); severity judge (facts only)"],
    ["layers", "Skills", "Bug-report standard, bug-or-not, reporter voice, public replies, Incident Kit"],
    ["workflow", "Hooks", "Money backstop (sends Sift back once if nobody was paged), audit trail"],
    ["calendar-clock", "Schedules", "Sentinel (every 5 min), morning summary, Intake Doctor, close the loop"],
    ["flask-conical", "Evals", "12 evals: the overnight reports, the cluster, Sentinel, 3 safety cases"],
  ];
  const cw = (CW - 3 * 0.18) / 4;
  feats.forEach(([icon, h, d], i) => {
    const x = M + (i % 4) * (cw + 0.18), y = 1.42 + Math.floor(i / 4) * 2.15;
    card(s, x, y, cw, 2.0);
    tile(s, icon, x + 0.22, y + 0.22, 0.5);
    text(s, h, { x: x + 0.85, y: y + 0.3, w: cw - 1.0, h: 0.36, fontSize: 18, bold: true });
    text(s, d, { x: x + 0.22, y: y + 0.9, w: cw - 0.4, h: 1.0, fontSize: 14, color: C.accent5 });
  });
  text(s, "Not used, on purpose: memory and sandbox (out of scope), connections and Slack/GitHub channels (reviewers run it from a zip), a “reporter whisperer” subagent (it's a skill: same role, different procedure).", { x: M, y: 5.85, w: CW, h: 0.75, fontSize: 14, color: C.accent5 });
  s.addNotes("The brief says more features don't mean a better score, so each feature has a stated job, and the ones we skipped are named with reasons.");
}

// ─── 15 · Stack & quality ─────────────────────────────────────────────────────
{
  const s = pres.addSlide({ masterName: "Content", sectionTitle: "How it's built" });
  title(s, "Built to run from a zip with one free key");
  const half = (CW - 0.25) / 2;
  [["terminal", "Stack", ["eve 1.11 (Vercel's agent framework), TypeScript", "Gemini Flash-Lite through the AI SDK", "Built-in limiter: 12 requests/min, retries when Google asks", "Fake ChantaGo backend with planted truths", "Code for anything exact; Gemini for language"]],
   ["circle-check", "Checked", ["14 unit tests for the code-only core", "12 evals pass their gates on Gemini", "Clean-unzip test: install, add key, run", "No API key in the zip or git history", "Every commit pushed, one per phase"]]].forEach(([icon, h, lines], i) => {
    const x = M + i * (half + 0.25);
    card(s, x, 1.45, half, 3.15);
    tile(s, icon, x + 0.25, 1.67, 0.5);
    text(s, h, { x: x + 0.9, y: 1.74, w: half - 1.2, h: 0.4, fontSize: 18, bold: true });
    text(s, lines.map((l, k) => ({ text: l, options: { bullet: true, breakLine: k < lines.length - 1 } })), { x: x + 0.3, y: 2.35, w: half - 0.6, h: 2.15, fontSize: 16, paraSpaceAfter: 9 });
  });
  card(s, M, 4.85, CW, 1.75, C.text2, HEX.dk2);
  tile(s, "zap", M + 0.25, 5.07, 0.5);
  text(s, "Run it", { x: M + 0.9, y: 5.14, w: 3, h: 0.36, fontSize: 16, bold: true, color: C.accent4 });
  text(s, "npm ci  →  put a Gemini key in .env.local  →  npm run dev  →  bash scripts/sentinel-demo.sh  →  bash scripts/replay-overnight.sh  →  open localhost:2000/eve/v1/qa/board", { x: M + 0.3, y: 5.75, w: CW - 0.6, h: 0.7, fontSize: 14, color: C.background1, fontFace: "Courier New" });
  s.addNotes("Nothing to deploy: the submission is a zip. Reviewers need Node and a free Gemini key. The replay takes about 15 minutes because of the free tier's 15 requests a minute.");
}

// ─── 16 · Close ───────────────────────────────────────────────────────────────
pres.addSection({ title: "Close" });
{
  const s = pres.addSlide({ masterName: "Dark statement", sectionTitle: "Close" });
  letter(s, "S", M, 1.25, 0.85);
  s.addText([{ text: "The best bug report is", options: { breakLine: true } }, { text: "the one nobody had to write" }], { placeholder: "title" });
  s.addText("Sift looks things up first, catches patterns before the complaints, and leaves the final calls to Divya.", { placeholder: "body" });
  text(s, "Next: connect the real help desk, payment ledger and crash reporting · native-speaker review of Malayalam replies · screen recordings → numbered steps", { x: M, y: 5.65, w: 7.4, h: 0.75, fontSize: 14, color: C.accent6 });
  text(s, "Demo video: sift-demo.mp4 · Code: github.com/VishRayk/sift-triage-agent", { x: M, y: 6.55, w: 7.4, h: 0.35, fontSize: 13, color: C.accent4 });
  shot(s, "board-lead.png", { x: 8.55, y: 2.3, w: W - M - 8.55, alt: "Sentinel lead time chart from the Board" });
  s.addNotes("Close on the idea behind Sentinel and Intake Doctor: the best report is the one nobody had to write. Next steps are about real integrations and a native-speaker review of the Malayalam text.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();

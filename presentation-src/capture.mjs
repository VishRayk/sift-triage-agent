// Captures the deck's images: product screenshots of Divya's Board (real data from the recorded run),
// rendered Sift outputs (Incident Kit replies, store notice, bug report), the sample phone screenshots,
// and white Lucide icons as PNGs. Needs the Board running on http://127.0.0.1:2000.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://127.0.0.1:2000";
const SIFT = path.resolve("../sift");
const A = path.resolve("assets");
fs.mkdirSync(A, { recursive: true });
const browser = await chromium.launch();

// ─── Board screenshots ───────────────────────────────────────────────────────
async function boardPage(mutate) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  if (mutate) {
    await page.route("**/eve/v1/qa/state", async (route) => {
      const res = await route.fetch();
      const s = mutate(await res.json());
      await route.fulfill({ response: res, body: JSON.stringify(s), headers: { ...res.headers(), "content-type": "application/json" } });
    });
  }
  await page.goto(BASE + "/eve/v1/qa/board");
  await page.waitForTimeout(3000);
  return { ctx, page };
}
const card = (page, inner) => page.locator(inner).locator("xpath=ancestor::*[contains(concat(' ', normalize-space(@class), ' '), ' card ')][1]");

{
  const { ctx, page } = await boardPage();
  await page.screenshot({ path: `${A}/board-hero.png` });
  await page.locator("#tiles").screenshot({ path: `${A}/board-tiles.png` });
  await page.locator("#ch-outcomes").locator("xpath=ancestor::*[contains(@class,'card')][1]/..").screenshot({ path: `${A}/board-charts.png` });
  await card(page, "#ch-lead").screenshot({ path: `${A}/board-lead.png` });
  await card(page, "#ch-found").screenshot({ path: `${A}/board-found.png` });
  await card(page, "#incidents").screenshot({ path: `${A}/board-incidents.png` });
  await card(page, "#outbox").screenshot({ path: `${A}/board-outbox.png` });
  await card(page, "#cases").screenshot({ path: `${A}/board-queue.png` });
  await ctx.close();
}
{
  // The moment before Divya answered: the 4 real approval requests from the run, shown as open.
  const { ctx, page } = await boardPage((s) => {
    const raw = JSON.parse(fs.readFileSync(path.join(SIFT, "data/approvals.json"), "utf8"));
    s.approvals = raw.map((a) => ({ ...a, status: "open" }));
    s.metrics.pendingApprovals = s.approvals.length;
    return s;
  });
  await page.locator("#approvals-sec").screenshot({ path: `${A}/board-approvals.png` });
  await page.screenshot({ path: `${A}/board-hero-approvals.png` });
  await ctx.close();
}

// ─── Sift outputs, rendered ──────────────────────────────────────────────────
const esc = (s) => String(s).replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));
function md(src) {
  const out = []; let list = false; let table = [];
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|\s)_(.+?)_(?=\s|$)/g, "$1<i>$2</i>").replace(/`(.+?)`/g, "<code>$1</code>");
  const flush = () => { if (!table.length) return; const rows = table.filter((r) => !/^\|\s*-/.test(r)); out.push("<table>" + rows.map((r, i) => "<tr>" + r.split("|").slice(1, -1).map((c) => `<${i ? "td" : "th"}>${inline(c.trim())}</${i ? "td" : "th"}>`).join("") + "</tr>").join("") + "</table>"); table = []; };
  for (const l of src.split("\n")) {
    if (l.startsWith("|")) { table.push(l); continue; } flush();
    if (/^\s*[-*] /.test(l)) { if (!list) { out.push("<ul>"); list = true; } out.push("<li>" + inline(l.replace(/^\s*[-*] /, "")) + "</li>"); continue; }
    if (list) { out.push("</ul>"); list = false; }
    if (l.startsWith("<!--") || !l.trim()) continue;
    if (l.trim() === "---") out.push("<hr>");
    else if (/^### /.test(l)) out.push("<h3>" + inline(l.slice(4)) + "</h3>");
    else if (/^## /.test(l)) out.push("<h2>" + inline(l.slice(3)) + "</h2>");
    else if (/^# /.test(l)) out.push("<h1>" + inline(l.slice(2)) + "</h1>");
    else out.push("<p>" + inline(l) + "</p>");
  }
  flush(); if (list) out.push("</ul>");
  return out.join("");
}
const DOC = `body{margin:0;background:#fff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Noto Sans Malayalam',sans-serif;color:#111}
.doc{padding:34px 40px;width:900px} h1{font-size:26px;margin:0 0 14px} h2{font-size:18px;color:#1b64be;margin:20px 0 6px} h3{font-size:16px}
p,li{font-size:16px;line-height:1.55;margin:6px 0} table{border-collapse:collapse;font-size:14px;width:100%} th,td{border-bottom:1px solid #e7e7e7;padding:6px 8px;text-align:left} th{color:#666}
code{background:#f0f2f5;padding:1px 6px;border-radius:5px} hr{border:0;border-top:1px solid #e7e7e7;margin:18px 0} i{color:#666}`;
const stripDoubleNumbers = (src) => src.replace(/^(\d+)\. (step\s*)?\d+[.):-]\s*/gim, "$1. ");
async function renderDoc(file, out, maxH = 1400) {
  const ctx = await browser.newContext({ viewport: { width: 980, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${DOC}</style></head><body><div class="doc">${md(stripDoubleNumbers(fs.readFileSync(file, "utf8")))}</div></body></html>`);
  const box = await page.locator(".doc").boundingBox();
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: box.width, height: Math.min(box.height, maxH) } });
  await ctx.close();
}
const OUT = path.join(SIFT, "out");
const incDirs = fs.readdirSync(path.join(OUT, "incidents")).map((d) => path.join(OUT, "incidents", d));
const payKit = incDirs.find((d) => /UPI|payment|orphan/i.test(fs.readFileSync(path.join(d, "support-replies.md"), "utf8").split("\n").slice(0, 3).join(" ")));
await renderDoc(path.join(payKit, "support-replies.md"), `${A}/kit-replies.png`);
const notice = fs.readdirSync(path.join(OUT, "notices"))[0];
await renderDoc(path.join(OUT, "notices", notice), `${A}/store-notice.png`);
const staging = fs.readdirSync(path.join(OUT, "tickets")).map((f) => path.join(OUT, "tickets", f)).find((f) => /rc\.4/.test(fs.readFileSync(f, "utf8")));
await renderDoc(staging, `${A}/bug-report.png`, 1100);

// ─── Sample phone screenshots ────────────────────────────────────────────────
for (const f of ["basketbee-cart.png", "chantago-cart.png"]) fs.copyFileSync(path.join(SIFT, "samples/attachments", f), `${A}/${f}`);

// ─── Icons: white Lucide strokes on transparent, 256 px ──────────────────────
const ICONS = ["inbox", "search", "git-compare", "scale", "zap", "message-circle", "shield-check", "radar", "layout-dashboard", "banknote", "user-check", "languages", "git-branch", "file-check", "clock", "smartphone", "star", "ticket", "message-square", "mail", "store", "hash", "siren", "circle-check", "list-checks", "package", "terminal", "flask-conical", "bot", "layers", "webhook", "calendar-clock", "workflow", "users", "timer", "gauge", "reply"];
const ctx = await browser.newContext({ viewport: { width: 256, height: 256 } });
const page = await ctx.newPage();
fs.mkdirSync(`${A}/icons`, { recursive: true });
for (const name of ICONS) {
  const svg = fs.readFileSync(`node_modules/lucide-static/icons/${name}.svg`, "utf8").replace(/stroke="currentColor"/g, 'stroke="#FFFFFF"').replace(/width="24"/, 'width="256"').replace(/height="24"/, 'height="256"');
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await page.locator("svg").screenshot({ path: `${A}/icons/${name}.png`, omitBackground: true });
}
await ctx.close();
await browser.close();
console.log("assets:", fs.readdirSync(A).filter((f) => f.endsWith(".png")).join(", "), `+ ${ICONS.length} icons`);

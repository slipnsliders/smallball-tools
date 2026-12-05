// 🧪 WebKit check (the engine inside Safari on iPhone): real SmallBall pages, logged in with SB_COOKIE, emulated
// iPhone, the Club Kit phone script added the way the Userscripts app does. One browser profile for the whole
// run (like a real phone: saved data carries over between pages and reloads). Switches "Your club" a few times
// (the team selector) and watches for crashes, freezes, errors, request floods and saved-data growth.
// Read-only: it never presses Play or anything else on SmallBall.
import { webkit, devices } from "playwright";
import fs from "fs";
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const KIT = process.env.KIT ? fs.readFileSync(process.env.KIT, "utf8") : "";
const STEPS = (process.env.STEPS || "#/games,switch,#/team,#/team/1008,#/season,#/games,switch,#/team,switch,#/team,#/").split(",");
const dev = devices["iPhone 13"];
const browser = await webkit.launch();
const ctx = await browser.newContext({ ...dev });
// count every canvas the page makes and how much picture memory they hold (iPhone Safari caps canvas memory)
await ctx.addInitScript(() => {
  window.__cv = { n: 0, mb: 0 }; const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width"), h = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "height");
  const area = new WeakMap(); const upd = (c) => { const a = (c.width || 0) * (c.height || 0) * 4, o = area.get(c) || 0; window.__cv.mb += (a - o) / 1e6; area.set(c, a); };
  Object.defineProperty(HTMLCanvasElement.prototype, "width", { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); upd(this); }, configurable: true });
  Object.defineProperty(HTMLCanvasElement.prototype, "height", { get() { return h.get.call(this); }, set(v) { h.set.call(this, v); upd(this); }, configurable: true });
  const ce = Document.prototype.createElement; Document.prototype.createElement = function (t) { const e = ce.apply(this, arguments); if (String(t).toLowerCase() === "canvas") { window.__cv.n++; upd(e); } return e; };
});
if (COOKIE) await ctx.addCookies(COOKIE.split(/;\s*/).filter((x) => x.includes("=")).map((kv) => { const i = kv.indexOf("="); return { name: kv.slice(0, i).trim(), value: kv.slice(i + 1).trim(), domain: "play.smallball.com", path: "/", secure: true }; }));
let page, req = {}, errs = [], crashed = false;
const open = async () => {
  page = await ctx.newPage(); crashed = false;
  page.on("crash", () => { crashed = true; });
  page.on("pageerror", (e) => errs.push(String(e.message).slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") errs.push("console: " + m.text().slice(0, 140)); });
  page.on("request", (q) => { const u = new URL(q.url()); if (u.host !== "play.smallball.com") return; const k = u.pathname.replace(/\d+/g, "N"); req[k] = (req[k] || 0) + 1; });
};
const inject = async () => { if (KIT) await page.addScriptTag({ content: KIT }); };
const go = async (h) => { await page.goto("https://play.smallball.com/" + h, { waitUntil: "load", timeout: 30000 }); await page.waitForTimeout(1500); await inject(); };
const alive = () => Promise.race([page.evaluate(() => 1).then(() => true).catch(() => false), new Promise((r) => setTimeout(() => r(false), 4000))]);
const stat = () => Promise.race([page.evaluate(() => {
  let ls = 0; const big = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || ""; ls += k.length + v.length; if (v.length > 50000) big.push(k + ":" + Math.round(v.length / 1000) + "k"); }
  let ss = 0; for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); ss += (sessionStorage.getItem(k) || "").length; }
  const sel = document.getElementById("who-team");
  return { cvn: (window.__cv || {}).n, cvmb: Math.round(((window.__cv || {}).mb || 0) * 10) / 10, nodes: document.getElementsByTagName("*").length, lsKB: Math.round(ls / 1000), ssKB: Math.round(ss / 1000), big: big.join(" "), clubs: sel ? sel.options.length : 0 };
}), new Promise((r) => setTimeout(() => r(null), 5000))]);
await open(); await go("#/games");
let n = 0;
for (const st of STEPS) {
  n++; req = {}; errs = []; let note = st;
  try {
    if (st === "reload") { await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1500); await inject(); }
    else if (st === "switch") {
      note = "switch club " + (await page.evaluate(() => { const s = document.getElementById("who-team"); if (!s || s.options.length < 2) return "n/a"; s.selectedIndex = (s.selectedIndex + 1) % s.options.length; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; }));
    } else { if (crashed) await open(); await go(st); }
  } catch (e) { errs.push("RUN " + String(e.message).slice(0, 140)); }
  let frz = 0; for (let i = 0; i < 10 && !crashed; i++) { await page.waitForTimeout(2000); if (!(await alive())) frz++; }
  const s = crashed ? null : await stat();
  if (!crashed && /#\/team/.test(st)) { try { await page.screenshot({ path: "shot-" + n + ".png" }); } catch (_) {} }
  const tot = Object.values(req).reduce((a, b) => a + b, 0), top = Object.entries(req).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + "×" + v).join(" ");
  console.log(`${String(n).padStart(2)} ${note.padEnd(22)} crash=${crashed} freeze=${frz} ${s ? `canvases=${s.cvn} canvasMB=${s.cvmb} nodes=${s.nodes} ls=${s.lsKB}k ss=${s.ssKB}k clubs=${s.clubs} ${s.big}` : ""} req=${tot} [${top}] err=${errs.length} ${errs.slice(0, 2).join(" | ")}`);
}
await browser.close();

// 📖 Tidy ticket tray (switch traytidy) on SmallBall's own Standard trainer, every answer made up here, nothing real touched.
// Needs a saved copy of play.smallball.com/training, with its /game/ and /img/ files beside it. Run: node tools/ticket-tray-test.mjs --page=<saved training page> [--ext=<kit folder>] [--phone=<user.js>] [--ipad=<user.js>] [--column] [--shots=<folder>]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path";
const arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").slice(k.length + 3), rq = createRequire(import.meta.url);
let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node22/lib/node_modules/playwright"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w, x) => { console.log((c ? "✅ " : "❌ ") + w + (c ? "" : "  " + JSON.stringify(x))); if (!c) fails++; };
const us = arg("phone") || arg("ipad"), W = arg("phone") ? 390 : arg("ipad") ? 1024 : 1500, H = arg("phone") ? 844 : 1000, ext = path.resolve(arg("ext") || "club-kit/extension"), shots = arg("shots");
const SK = ["pitch_skill", "catch_skill", "pass_power", "run_speed", "swing_skill", "swing_power", "contact_odds"], PS = ["1B", "2B", "SS", "3B", "LF", "CF", "RF", "P", "C", "B1", "B2", "B3"];
const roster = PS.map((position, i) => Object.assign({ player_id: 101 + i, name: "Man " + (i + 1), position, fit: 92, tp: 92, mood: 60, slot: i, season: {}, career: {}, extra: {} }, Object.fromEntries(SK.map((k, j) => [k, 30 + (i * 7 + j * 13) % 45]))));
const nine = roster.slice(0, 9).map((p) => p.player_id), team = { team_id: 548, name: "Sample Club", players: 12, roster, lineup: nine, batting: nine, hat: "#123a8c", uni: "#ffffff", owner_id: 1 };
let T = [[1, "manual", ""], [2, "qt", "pitch_skill"], [3, "notebox", "7"], [4, "qt", "catch_skill"], [5, "note", "77"], [6, "qt", "run_speed"]].map(([ticket_id, kind, arg]) => ({ ticket_id, kind, arg, reason: "", park_name: null, gift_from: kind === "note" ? 77 : null, gift_from_name: kind === "note" ? "Aces" : null, note_from_code: null, note_opened: null }));
const orders = [], need = new Set(); let writes = [];
function api(m, p, b) {
  if (m !== "GET") writes.push(m + " " + p);
  if (/\/tickets\/order$/.test(p)) { orders.push(b.ids); T.sort((x, y) => b.ids.indexOf(x.ticket_id) - b.ids.indexOf(y.ticket_id)); return { ok: true }; }
  if (/inventory$/.test(p)) return { deluxe: true, tickets: T, now: new Date().toISOString() };
  if (p === "/account/me") return { account: { id: 1, name: "T" }, teams: [team] }; if (p === "/teams") return [team]; if (/^\/teams\/548(\/profile)?$/.test(p)) return team;
  if (p === "/training/config") return { fit_max: 100, fit_regen_per_hour: 0, fit_per_rep: 1, gain_per_rep: .12, skill_cap: 100, mood_per_rep: .05, drill_rep_mult: 2, rest_regen_mult: 2 };
  if (p === "/notes/me") return { name: "T", teams: [team] }; const q = /^\/players\/(\d+)$/.exec(p); return q ? roster.find((x) => x.player_id == q[1]) : null;
}
let html = fs.readFileSync(arg("page"), "utf8"); const gate = '&&!/smallball\\.com$/.test(location.hostname)'; if (html.includes(gate)) html = html.replace(gate, "");
const exe = ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
const ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "tray-")), { ...(exe ? { executablePath: exe } : { channel: "chromium" }), headless: true, viewport: { width: W, height: H }, hasTouch: !!us, args: [...(us ? [] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`]), "--no-sandbox", "--mute-audio"] });
await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.protocol === "chrome-extension:") return r.continue(); if (u.hostname !== "play.smallball.com") return r.abort();
  if (u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: html });
  const f = path.join(path.dirname(arg("page")), u.pathname.slice(1)); if (/^\/(game|img|parks)\//.test(u.pathname)) return fs.existsSync(f) ? r.fulfill({ path: f }) : (need.add(u.pathname), r.fulfill({ status: 404, body: "" }));
  let b = {}; try { b = JSON.parse(r.request().postData() || "{}"); } catch { /* none */ } const o = api(r.request().method(), u.pathname, b); return o ? r.fulfill({ contentType: "application/json", body: JSON.stringify(o) }) : r.fulfill({ status: 404, contentType: "application/json", body: "{}" }); });
const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
if (process.argv.includes("--column")) await p.addInitScript(() => { if (location.protocol !== "about:" && !localStorage.getItem("sbx-features")) localStorage.setItem("sbx-features", '{"stpp":false}'); });   // the tray beside the field, top to bottom
await p.addInitScript(() => { if (location.protocol === "about:") return; localStorage.setItem("sbx-dt-direct-off", "1"); localStorage.setItem("sbx-tour-v1", "1"); localStorage.setItem("sbx-onetab", "0"); });
const load = async (hash = "") => { await p.goto("about:blank"); await p.goto("https://play.smallball.com/training?team=548&sbxst=1" + hash); if (us) await p.evaluate(fs.readFileSync(us, "utf8")).catch((e) => errs.push("script: " + e.message.slice(0, 160)));
  await p.waitForSelector("#sbx-traytidy", { timeout: 15000, state: "attached" }); await p.waitForTimeout(2500); };
const see = () => p.evaluate(() => { const t = document.getElementById("inv-tray"), b = document.getElementById("sbx-traytidy"); return { line: b && b.textContent, cards: [...t.querySelectorAll(":scope > .inv-t")].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(c).visibility !== "hidden"; }).map((c) => +c.dataset.ticket), all: t.children.length,
  box: Object.fromEntries([...t.children].map((c) => { const r = c.getBoundingClientRect(); return [c.dataset.ticket, [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]]; })), dir: getComputedStyle(t).flexDirection, sw: (JSON.parse(localStorage.getItem("sbx-features") || "{}")).traytidy, hash: location.hash }; });
const line = (re) => p.waitForFunction((s) => new RegExp(s).test((document.getElementById("sbx-traytidy") || {}).textContent || ""), re, { timeout: 6000 }).then(() => true, () => false);
const press = () => p.evaluate(() => document.getElementById("sbx-traytidy").click()), shot = async (n) => { if (!shots) return; const e = p.locator("#inv"); await e.scrollIntoViewIfNeeded().catch(() => {}); await e.screenshot({ path: path.join(shots, n + ".png") }).catch(() => {}); };

await load(); let s = await see();
ok(s.cards.length === 6 && /Put notes and manual away/.test(s.line), "off to start: all six cards show, and the line offers to put them away", s); await shot("1-before");
await press(); await p.waitForTimeout(400); s = await see();
ok(String(s.cards) === "2,4,6" && s.all === 6 && s.sw === true, "one press leaves only the tickets you can use, and it's remembered", s);
const [a, b, c] = [2, 4, 6].map((k) => s.box[k]), d = s.dir.startsWith("row") ? [Math.abs(a[0] - b[0]) - a[2], Math.abs(b[0] - c[0]) - b[2]] : [Math.abs(a[1] - b[1]) - a[3], Math.abs(b[1] - c[1]) - b[3]];
ok(d.every((g) => Math.abs(g - 7) <= 1), "no holes where they were (" + s.dir + ")", { d, box: s.box });
ok(await line("1 new note ▸ Show"), "a note you haven't opened still says so", (await see()).line); await shot("2-put-away");
// dragging a ticket still lands where you let go, and the hidden cards keep their place in SmallBall's own list
if (!us) { await p.locator("#inv").scrollIntoViewIfNeeded(); await p.waitForTimeout(300); s = await see(); const r = s.box, from = r[6], to = r[2], col = !s.dir.startsWith("row"); await p.mouse.move(from[0] + from[2] / 2, from[1] + from[3] / 2); await p.mouse.down(); await p.mouse.move(from[0] + from[2] / 2 + 12, from[1] + from[3] / 2 + 12, { steps: 3 });
  await p.mouse.move(col ? to[0] + to[2] / 2 : to[0] + to[2] - 2, col ? to[1] + to[3] - 2 : to[1] + to[3] / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(700); s = await see(); const o = orders.at(-1) || [];
  ok(String(s.cards) === "6,2,4" && o.length === 6, "dragging the last ticket to the front works, and no card is lost from SmallBall's list", { cards: s.cards, orders }); }
T.find((t) => t.kind === "note").note_opened = new Date().toISOString();
await load(); ok(await line("3 put away ▸ Show") && (await see()).cards.length === 3, "still put away after a refresh, and an opened note is no longer new", await see());
await p.evaluate(() => document.querySelector('#inv-tray [data-ticket="3"]').click()); ok(await p.waitForFunction(() => document.querySelector("#nt-wrap.on"), null, { timeout: 5000 }).then(() => true, () => false), "Write a note can still open the box of note cards while it's put away");
await load("#sbxtray"); s = await see(); ok(s.cards.length === 6 && s.sw === true && s.hash === "", "coming from the Ticket inventory page shows them for that visit, and the switch stays on", s);
await press(); await p.waitForTimeout(300); ok((await see()).cards.length === 3, "one press puts them away again"); await press(); await p.waitForTimeout(300); s = await see(); ok(s.cards.length === 6 && s.sw === false, "▸ Show brings them back and is remembered", s);
T = T.filter((t) => t.kind === "qt"); await p.goto("about:blank"); await p.goto("https://play.smallball.com/training?team=548&sbxst=1"); if (us) await p.evaluate(fs.readFileSync(us, "utf8")).catch(() => {}); await p.waitForSelector('#inv-tray [data-ticket="4"]', { state: "attached" }); await p.waitForTimeout(2500); ok(!(await see()).line, "no line when a club has no notes or manual");
ok(!writes.some((w) => /give|drop|use|craft|combine/.test(w)), "nothing was used, given or dropped", writes); ok(!errs.length, "no page errors", errs);
await ctx.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

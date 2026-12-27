// 🎓 SmallBall College League games on the Community Channel: a live one cuts in, in plain school names, with nothing over the
// field. Stand-in SmallBall pages, nothing real is touched. usage: node tools/scl-channel-test.mjs [extension folder]   (SHOTS=<folder> saves pictures)
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), ext = path.resolve(process.argv[2] || path.join(root, "club-kit/extension")), SH = process.env.SHOTS;
let fail = 0; const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) fail++; };
const H = 3600e3, now = Date.now(), iso = (t) => new Date(t).toISOString();
const css = "<style>body{margin:0;background:#123;font:16px serif;color:#fff}.nm{padding:20px;background:#fff}.stage-wrap{position:relative;width:100%;aspect-ratio:1160/730;background:#264}</style>";
const HOME = `<!doctype html><html><head><meta charset="utf-8"><title>SmallBall</title>${css}</head><body><div id="app"><header class="top"><nav id="nav"><a href="#/">Home</a></nav></header><main id="view">stand-in page</main></div></body></html>`;
const LINE = (n, r) => `<tr><th>${n}</th><td>${r}</td><td></td><td class="tot">${r}</td></tr>`;
const GAME = HOME.replace(/<main.*<\/main>/, `<div class="stage-col"><div class="stage-wrap"><canvas></canvas><div class="sb" aria-label="Scoreboard"><div class="sb-time">▼1</div><div class="sb-bso"><div><i></i></div><div><i></i></div><div><i></i></div></div><div class="sb-line"><table><tr><th></th><th>1</th><th>2</th><th>R</th></tr>${LINE("Red Barn Nine", 2)}${LINE("Gulf Coasters", 0)}</table></div><div class="sb-msg"><b>Now batting: Bo</b><span>Ball one</span></div></div><div id="diamond"><i></i><i></i><i></i></div></div></div>`);
// Houston and Cincinnati are Lockout League cities too: they must not get a big league badge here
const S = (s, id) => ({ s, sid: s.toLowerCase(), id: String(id) }), SCL = (up) => ({ updated: up, season: 69, open: true, locked: true, schools: [], games: [{ id: "g1", ev: "Big 12", kind: "challenge", name: "x", n: 1, o: now - H, c: now + 90 * H, a: S("Houston", 501), h: S("Cincinnati", 502), st: "open" }] });
const LEAGUE = { series: [{ id: "a", home: "Boston", away: "Seattle", status: "open", start: now - H, end: now + 71 * H, rost: { h: ["601"], a: ["602"] }, days: [{ live: [], pairs: [], used: {} }] }] };
const row = (id, a, h, an, hn) => ({ game_id: id, away_team_id: a, home_team_id: h, away_name: an, home_name: hn, kind: "big", live: true });
const COL = row(888, 501, 502, "Red Barn Nine", "Gulf Coasters"), BACK = row(889, 502, 501, "Gulf Coasters", "Red Barn Nine"), LOCK = row(890, 602, 601, "Sound", "Harbor"), OTHER = row(700, 11, 12, "Aces", "Bats");
async function one(name, { rows, tag = "📡 Live", up = now, want }) {
  const errs = [], posts = [], cx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "scc-")), { executablePath: ["/usr/bin/google-chrome", "/opt/pw-browsers/chromium"].find((p) => fs.existsSync(p)), headless: true, viewport: { width: 1400, height: 900 }, args: ["--no-sandbox", `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--headless=new"] });
  let pick = { id: 700, t0: now, until: now + H, live: true, away: "Aces", home: "Bats", tag };
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (u.protocol === "chrome-extension:") return r.continue(); if (q.method() === "OPTIONS") return J({});
    if (/scl\/schedule\.json/.test(u.pathname)) return J(SCL(up)); if (/league\/league\.json/.test(u.pathname)) return J(LEAGUE);
    if (u.host.startsWith("smallball-bot") && u.pathname === "/channel") { if (q.method() === "POST") { const b = q.postDataJSON(); posts.push(b); pick = b.pick; } return J({ pick }); }
    if (u.host.startsWith("sbsn-live") && u.pathname === "/state") return J({ live: false });
    if (u.host === "play.smallball.com") { if (q.resourceType() === "document") return r.fulfill({ contentType: "text/html", body: /training/.test(u.pathname) ? GAME : HOME }); if (u.pathname === "/games/all") return J({ rows }); const g = rows.find((x) => u.pathname === "/games/" + x.game_id);
      return J(g ? { ...g, now: iso(Date.now()), started_at: iso(now - 6e5), finished_at: iso(now), live_until: iso(now + H) } : {}); }
    return r.abort(); });
  const p = await cx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("https://play.smallball.com/#/sbsn"); await p.evaluate(() => { ["sbx-tour-v1", "sbx-xmas-2026", "sbx-chan-chat-v2"].forEach((k) => localStorage.setItem(k, "1")); localStorage.setItem("sbx-seen-version", "99.0.0"); localStorage.setItem("sbx-store-move", JSON.stringify({ snooze: Date.now() + 864e8 })); localStorage.setItem("sbx-features", JSON.stringify({ wnpop: false, tnpromo: false, cfbpop: false, chnudge: false, xmas: false })); }); await p.reload();
  await p.waitForSelector("#sbx-chpage", { timeout: 20000 });
  if (!want) { await p.waitForTimeout(9000); ok(!posts.length, name + ": nothing cuts in " + JSON.stringify(posts)); }
  else {
    for (let i = 0; i < 100 && !posts.length; i++) await p.waitForTimeout(200); const g = posts[0] || {};
    ok(g.prev === 700 && g.pick && g.pick.id === want.id && g.pick.tag === want.tag, name + ": cuts in " + JSON.stringify(g));
    const c = p.locator("#sbx-chpage .sbx-chcard.lgbrk"); await c.waitFor({ timeout: 15000 }).catch(() => {});
    const z = await p.evaluate(() => { const c = document.querySelector("#sbx-chpage .sbx-chcard.lgbrk"), R = (e) => e.getBoundingClientRect(), f = document.querySelector("#sbx-chpage iframe"); if (!c || !f) return null; const a = R(c), b = R(f); return { t: c.textContent, html: c.innerHTML, over: a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1 }; });
    ok(z && !z.over && want.card.test(z.t), name + ": Breaking In card, off the field: " + (z && z.t)); if (SH) { await p.waitForTimeout(900); await p.screenshot({ path: `${SH}/scc-${want.id}-card.png` }); }
    await p.waitForTimeout(14500); const s = await p.evaluate(() => ({ b: document.querySelector("#sbx-chpage [data-sb]")?.textContent, vt: document.querySelector("#sbx-chpage [data-strip] [data-vt]")?.textContent, bad: document.querySelectorAll("#sbx-chpage .sbx-lgb").length, lg: document.querySelector("#sbx-chpage").classList.contains("lgx") }));
    if (want.cg) { ok(/Red Barn Nine\s*Houston/.test(s.b) && /Gulf Coasters\s*Cincinnati/.test(s.b) && s.lg, name + ": the scoreboard says which school each club plays for: " + s.b); ok(/College League/.test(s.vt) && /Houston at\s*Cincinnati/.test(s.vt), name + ": the strip: " + s.vt); ok(!s.bad && !/sbx-lgb|<img/.test(z ? z.html : ""), name + ": no badges or logos, even for a school named like a big league city"); }
    else ok(s.bad > 0, name + ": the Lockout League keeps its city badges");
    if (SH) await p.screenshot({ path: `${SH}/scc-${want.id}-board.png` });
  }
  ok(!errs.length, name + ": no page errors " + errs.join(" | ").slice(0, 200)); await cx.close();
}
const L = [["a live college game", { rows: [OTHER, COL], want: { id: 888, cg: 1, tag: "🎓 College League · Houston at Cincinnati", card: /COLLEGE LEAGUE.*Houston.*at.*Cincinnati/ } }], ["both leagues live", { rows: [OTHER, COL, LOCK], want: { id: 890, tag: "⚾ Lockout League · Seattle at Boston", card: /LOCKOUT LEAGUE/ } }],
  ["a viewer picked the game", { rows: [OTHER, COL], tag: "🗳 Viewers' pick" }], ["an old schedule", { rows: [OTHER, COL], up: now - 13 * H }], ["wrong way round", { rows: [OTHER, BACK] }]];
await Promise.all(L.map(([n, o]) => one(n, o).catch((e) => ok(false, n + ": " + String(e.message).split("\n")[0]))));
console.log(fail ? fail + " FAILED" : "all ok"); process.exit(fail ? 1 : 0);

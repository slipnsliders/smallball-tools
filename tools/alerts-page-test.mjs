// 🔔 SB Alerts (docs/alerts/) in a real browser with made-up answers: nothing is sent and no site is contacted.
// Run from the repo root: node tools/alerts-page-test.mjs [folder for pictures]   (needs playwright)
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { createRequire } from "node:module";
let pw; try { pw = createRequire(import.meta.url)("playwright"); } catch { pw = createRequire("/opt/node-tools/node_modules/")("playwright"); }
const PICS = process.argv[2] || "", now = Date.now(), H = 36e5, play = (a, b) => `https://play.smallball.com/?sbx_as=${a}#/team/${b}`;
const T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png" };
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x"), f = path.join("docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(e ? "" : b); }); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const BASE = "http://127.0.0.1:" + srv.address().port + "/alerts/";
const board = { reach: 3, moundOpenTo: 3, formLink: "https://example.com/form", ace: { rank: 0, name: "Ace", club: "Ace Club", clubId: 900, w: 9, l: 1 }, ladder: [{ rank: 1, name: "Mack", club: "Mack Trucks", clubId: 901, w: 5, l: 3 }, { rank: 2, name: "Dewey", club: "Dewey Decimals", clubId: 902, w: 4, l: 3 }, { rank: 3, name: "Fan", club: "Test Tigers", clubId: 11, w: 3, l: 3 }, { rank: 4, name: "Fan Two", club: "Test Bears", clubId: 12, w: 2, l: 3 }],
  charges: [{ ch: "Fan", chId: 11, df: "Mack", dfId: 901, created: new Date(now - H).toISOString(), deadline: new Date(now + 9 * H).toISOString(), status: "open" }] };
const league = { perDay: 3, cities: [{ city: "Atlanta", team: "Atlanta Braves", reps: [{ id: 11, name: "Fan" }] }, { city: "Boston", team: "Boston Red Sox", reps: [{ id: 77, name: "Sam" }] }], standings: { Atlanta: { w: 2, l: 1 } }, series: [{ w: 3, status: "open", home: "Atlanta", away: "Boston", start: now - 5 * H, end: now + 67 * H, days: [{ n: 2, h: 1, hg: 2, hp: 500, a: 1, ag: 2, ap: 500, used: { 11: 1 } }, {}, {}] }] };
const full = {
  due: { ok: true, due: [{ ev: "🏆 Christmas Night Live · Round 2", line: "Your 11 vs Brock · 55 · you start it", by: now + 2 * H, play: play(11, 55) }, { ev: "⚾ Lockout League · game 1", line: "Your 11 vs Sam · 77 (the Boston Red Sox) · 2 of 3 left today", by: now + 19 * H, play: play(11, 77) }, { ev: "🏆 ProLeague", line: "Your 12 vs Val · 88 · 4 to start", by: 0, play: play(12, 88) }], deck: [{ ev: "🏆 Slow Pitch · Round 1", line: "vs Nico · opens Sat 9 AM ET", by: now + 30 * H }], found: [], gm: [] },
  live: { ok: true, live: [{ gid: 5001, me: "12", my: "Test Bears", opp: "Rivals", oid: "66", side: "challenged", ck: "b", ends: now + H, url: "https://play.smallball.com/training?watch=5001", kind: "BigLeague", sc: { a: [1, 0, 2, 0, 0, 1, 0, 0, 0], h: [0, 0, 0, 3, 0, 0, 1, 0, "x"], t0: now - H, t1: now + H } }] },
  results: { ok: true, results: [{ gid: 1, my: "Test Tigers", opp: "Hill Folk", oid: 5, me: 11, r: 5, ra: 3, won: true, side: "started", kind: "BigLeague", at: now - 3 * H, url: "https://play.smallball.com/training?watch=1" }] },
  pl: { ok: true, clubs: [{ id: 12, n: "Test Bears", lg: "Third League", w: 6, l: 4, total: 20, live: [], mine: [{ opp: "Valley Cats", oid: 88, own: "Val", round: 11, play: play(12, 88) }], theirs: [] }] },
  sp: { ok: true, v: 2, open: [{ name: "Sunday Scramble", t: "s", close: now + 40 * H, clubs: [{ id: 11, n: "Test Tigers", st: 6.1, s: "" }] }], auto: [] },
  ru: { ok: true, day: "2026-12-25", days: [], html: "<div style='padding:20px;background:#f6efdc;color:#222'>The paper</div>" }, pocket: { ok: true, clubs: [{ id: "11", name: "Test Tigers", pct: 92 }, { id: "12", name: "Test Bears", pct: 40 }] },
};
const quietDay = { ...full, due: { ok: true, due: [], deck: [], found: [], gm: [{ ev: "🎯 Good match · BigLeague", line: "Your 11 vs Gus · 99 · both 6★", play: play(11, 99) }] }, live: { ok: true, live: [] }, results: { ok: true, results: [] }, pl: { ok: true, clubs: [] }, sp: { ok: true, open: [], auto: [] }, ru: { ok: true, off: true } };
const b = await pw.chromium.launch(); let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
async function open(ans, me = {}, size = { width: 390, height: 844 }, q = "?app=1", hash = "", empty = false) {
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 2, serviceWorkers: "block" }), p = await ctx.newPage(), sent = [], errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  let ME = { ok: true, email: "fan@example.com", k: "k", clubs: ["11", "12"], on: true, deck: true, deckHour: 12, prefs: {}, chal: true, ru: true, hill: false, push: "md", noMail: "", tpAt: 0, tpSeen: {}, lgMail: "yes", cfbMail: "yes", ...me };
  await p.route((u) => u.hostname !== "127.0.0.1", async (r) => {
    const q = r.request(), u = q.url(), j = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(o) });
    if (q.method() === "OPTIONS") return j({});
    if (/hill\/board/.test(u)) return j(empty ? { ladder: [], charges: [] } : board); if (/league\/league/.test(u)) return j(empty ? { cities: [], series: [] } : league);
    if (/\/league\/web/.test(u)) { const x = JSON.parse(q.postData()); sent.push(x);
      if (x.do === "prefs") { const P = x.prefs ? JSON.parse(x.prefs) : {}; ME = { ...ME, on: x.emailOn, noMail: P._ex == null ? ME.noMail : P._ex.replace("-", ""), lgMail: P._lg || ME.lgMail, cfbMail: P._cfb || ME.cfbMail }; return j(ME); }
      return j(x.do === "me" || x.do === "unsub" ? ME : ans[x.do] || { ok: false }); }
    if (/\/pm$/.test(u)) { const x = JSON.parse(q.postData()); return j(x.do === "list" ? { ok: true, unread: empty ? 0 : 2, rows: [] } : { ok: true, me: ["11"] }); }
    if (/\/push\//.test(u)) return j({ ok: true, devices: 1, log: [{ t: "⚔ Challenged", b: "Rivals started a game", at: now, p: 1 }] });
    return r.abort(); });
  await p.route("**/owners/owners.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ owners: [{ n: "Fan", teams: [{ id: 11, n: "Test Tigers" }, { id: 12, n: "Test Bears" }] }] }) }));
  await p.route("**/fantasy/**", (r) => r.abort());
  await p.addInitScript(() => localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "fan@example.com", k: "k" })));
  await p.goto(BASE + q + hash, { waitUntil: "load" }); await p.waitForTimeout(900);
  return { p, sent, errs, done: () => ctx.close(), pic: async (n) => { if (PICS) { fs.mkdirSync(PICS, { recursive: true }); await p.screenshot({ path: path.join(PICS, n + ".png") }); } }, open: () => p.$$eval(".sect.open", (L) => L.filter((x) => x.offsetHeight).map((x) => x.id).join()), rows: () => p.$$eval("#due-list [data-go]", (L) => L.map((x) => x.dataset.go).join()) };
}
await Promise.all([
  (async () => { // a busy day
    const X = await open(full), { p } = X; await X.pic("1-today");
    ok(await X.rows() === "c-live,c-t,c-mound,c-lg,c-pl,c-pm,c-res,c-ru", "busy day: one line each, soonest deadline first: " + await X.rows());
    ok(await X.open() === "", "nothing else is open to start"); ok(await p.textContent("#due-n") === "4", "Due Up count: " + await p.textContent("#due-n"));
    ok(await p.$eval('#due-list [data-go="c-t"] a.play', (a) => a.href) === play(11, 55), "▶ Play starts the soonest game");
    for (const [id, has] of [["c-t", "Brock"], ["c-mound", "Mack"], ["c-lg", "Boston"], ["c-pl", "Valley Cats"], ["c-live", "Rivals"], ["c-res", "Hill Folk"], ["c-pm", "Open inbox"], ["c-ru", "Read it"]]) {
      await p.click(`#due-list [data-go="${id}"] .t`); await p.waitForTimeout(450); const t = await p.innerText("#" + id); ok(await X.open() === id && t.includes(has), "a tap opens only " + id); await X.pic("2-" + id); }
    ok((await p.innerText("#due-list")).split("Brock").length === 2 && !(await p.innerText("#c-lg")).includes("Brock"), "a game shows in its own section only");
    await p.click('#icons [data-sec="c-qd"]'); await p.waitForTimeout(600); ok(await X.open() === "c-qd" && (await p.innerText("#qd-list")).includes("92%"), "QuickDraw icon opens its section with TP"); await X.pic("3-quickdraw");
    ok(await p.$eval(".qdgo", (a) => a.href) === "https://play.smallball.com/#/tickets/quickdraw", "QuickDraw opens in the Club Kit");
    await p.click('#icons [data-sec="c-qd"]'); ok(await X.open() === "", "tapping the icon again closes it");
    await p.click("#b-more"); ok(await p.$$eval("#club-tiles a", (L) => L.length) === 15, "More spots has all 15"); 
    ok(!X.sent.some((x) => /charge|prefs|spin/.test(x.do)), "looking around sends nothing"); ok(await p.$$eval("[id]", (L) => L.map((x) => x.id).filter((x, i, a) => a.indexOf(x) !== i).join()) === "", "every id is used once"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { // emails
    const X = await open(full), { p } = X; const last = () => JSON.parse(X.sent.filter((x) => x.do === "prefs").pop().prefs);
    await p.click("#tab-set"); await p.waitForTimeout(300); await X.pic("4-alerts-emails"); ok(!(await p.isVisible("#c-due")) && await p.isVisible("#c-mail"), "Alerts tab");
    await p.selectOption("#ev-lg", "series"); await p.waitForTimeout(300); ok(last()._lg === "series" && last()._own === 1 && last()._cfb === undefined, "Lockout League: series only is sent");
    await p.click("#ev-cfb"); await p.waitForTimeout(300); ok(last()._cfb === "no" && last()._lg === undefined, "CFB off is sent, league left alone");
    await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._lg === "no" && last()._ex.length === 8 && /OFF/.test(await p.innerText("#mail-state")), "Turn off all emails covers the league too"); await X.pic("5-all-off");
    await p.selectOption("#ev-lg", "yes"); await p.waitForTimeout(300); ok(/1 of 10/.test(await p.innerText("#mail-state")), "only league emails back on: " + await p.innerText("#mail-state"));
    await p.click("#b-mailall"); await p.waitForTimeout(300); await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._lg === "yes" && last()._cfb === "yes" && last()._ex === "-", "and all back on");
    await p.click("#c-deck h2"); await p.waitForTimeout(200); ok(await p.isVisible("#t-deck") && await p.isChecked("#t-deck"), "a folded switch opens"); await p.click("#tab-now"); await p.click('#due-list [data-go="c-t"] .t'); ok(await p.isVisible('#icons [data-sec="c-mound"] .bd'), "Due Up and the icon numbers stay after a save"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { const X = await open(quietDay, { lgMail: undefined, cfbMail: undefined }, undefined, undefined, "", true), { p } = X; await X.pic("6-quiet-day");
    ok(/Nothing due/.test(await p.innerText("#due-list")) && await X.rows() === "c-gm", "quiet day: nothing due, good matches offered: " + await X.rows()); ok(await p.$("#ev-lg") === null, "not in the league (or before the script update): no league row");
    await p.click('#due-list [data-go="c-gm"] .t'); await p.waitForTimeout(400); ok((await p.innerText("#gm-wrap")).includes("Gus"), "good matches open"); await p.click('#gm-wrap [data-gm="0"]'); await p.waitForTimeout(200); ok(/is hidden/.test(await p.innerText("#due-list")), "Hide still works"); await p.click("#due-list [data-gm]"); await p.waitForTimeout(200); ok(await X.rows() === "c-gm", "and comes back");
    ok(await p.$eval('#icons [data-sec="c-pl"]', (a) => /season/.test(a.href) && a.classList.contains("none")), "an empty icon goes to the page itself"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { const X = await open(full, {}, undefined, "?app=1", "#e=fan@example.com&k=k&go=mail"); ok(await X.p.isVisible("#c-mail"), "an email's link lands on the email switches"); await X.done();
    const Y = await open(full, {}, undefined, "?app=1", "#ru"); ok(await Y.open() === "c-ru" && await Y.p.isVisible("#ru-paper"), "a Round-Up alert opens the paper"); await Y.done(); })(),
  (async () => { const X = await open(full, {}, { width: 1280, height: 900 }, ""); await X.pic("7-computer"); ok(await X.p.isVisible("#icons") && !X.errs.length, "computer, website view"); await X.done();
    const Y = await open(full, {}, { width: 320, height: 640 }); await Y.pic("8-small-phone"); ok(await Y.p.evaluate(() => document.querySelector(".wrap").scrollWidth <= innerWidth), "small phone: nothing runs off the side"); await Y.done(); })(),
]);
await b.close(); srv.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

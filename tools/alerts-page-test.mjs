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
async function open(ans, me = {}, size = { width: 390, height: 844 }, q = "?app=1", hash = "", empty = false, sat = 0) {
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 2, serviceWorkers: "block" }), p = await ctx.newPage(), sent = [], errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  let ME = { ok: true, email: "fan@example.com", k: "k", clubs: ["11", "12"], on: true, deck: true, deckHour: 12, prefs: {}, chal: true, ru: true, hill: false, push: "md", noMail: "", tpAt: 0, tpSeen: {}, lgMail: "yes", cfbMail: "yes", evPh: 1, ...me };
  await p.route((u) => u.hostname !== "127.0.0.1", async (r) => {
    const q = r.request(), u = q.url(), j = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(o) });
    if (q.method() === "OPTIONS") return j({});
    if (/hill\/board/.test(u)) return j(empty ? { ladder: [], charges: [] } : board); if (/league\/league/.test(u)) return j(empty ? { cities: [], series: [] } : league);
    if (/\/league\/web/.test(u)) { const x = JSON.parse(q.postData()); sent.push(x);
      if (x.do === "prefs") { const P = x.prefs ? JSON.parse(x.prefs) : {}; ME = { ...ME, on: x.emailOn, push: P._px == null ? ME.push : P._px.replace("-", ""), noMail: P._ex == null ? ME.noMail : P._ex.replace("-", ""), lgMail: P._lg || ME.lgMail, cfbMail: P._cfb || ME.cfbMail, world: ME.world && (P._we || ME.world), soc: ME.soc && { on: P._soc ? !/^off/.test(P._soc) : ME.soc.on, clubs: P._soc ? P._soc.match(/\d+/g) || [] : ME.soc.clubs, mail: P._socm || ME.soc.mail } }; return j(ME); }
      return j(x.do === "me" || x.do === "unsub" ? ME : ans[x.do] || { ok: false }); }
    if (/\/pm$/.test(u)) { const x = JSON.parse(q.postData()); return j(x.do === "list" ? { ok: true, unread: empty ? 0 : 2, rows: [] } : { ok: true, me: ["11"] }); }
    if (/\/cup\/web/.test(u)) return j(q.method() === "GET" ? { ok: !!ME.soc, open: !!ME.soc } : { ok: true, state: { me: { no: "1234", club: "Numbers FC", rank: 0, name: "Fan" }, targets: [], why: "", auto: true } });
    if (/\/push\//.test(u)) return j({ ok: true, devices: 1, log: [{ t: "⚔ Challenged", b: "Rivals started a game", at: now, p: 1 }] });
    return r.abort(); });
  await p.route("**/owners/owners.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ owners: [{ n: "Fan", teams: [{ id: 11, n: "Test Tigers" }, { id: 12, n: "Test Bears" }] }] }) }));
  await p.route("**/fantasy/**", (r) => r.abort());
  if (me.soc) { await p.route("**/soccer/founders.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ clubs: { 1234: { n: "Numbers <FC>", f: "aa" }, 3266: { n: "Chewsday", f: "bb", o: "aa" }, 77: { n: "Not mine", f: "aa", o: "cc" }, 78: { n: "Gone", f: "aa", gone: 1 } } }) })); await p.route("**/history/base.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ clubs: { 11: { h: "aa" } } }) })); }
  await p.addInitScript(() => { localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "fan@example.com", k: "k" })); localStorage.setItem("sbx-fold", '{"c-due":1}'); });
  if (sat) await (await ctx.newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets: { top: sat, topMax: sat, bottom: 34, bottomMax: 34 } });
  await p.goto(BASE + q + hash, { waitUntil: "load" }); await p.waitForTimeout(900);
  return { p, sent, errs, done: () => ctx.close(), pic: async (n) => { if (PICS) { fs.mkdirSync(PICS, { recursive: true }); await p.screenshot({ path: path.join(PICS, n + ".png") }); } }, open: () => p.$$eval(".sect.open", (L) => L.filter((x) => x.offsetHeight).map((x) => x.id).join()), rows: () => p.$$eval("#due-list [data-go]", (L) => L.map((x) => x.dataset.go).join()) };
}
await Promise.all([
  (async () => { // a busy day
    const X = await open(full), { p } = X; await X.pic("1-today");
    ok(await X.rows() === "c-live,c-t,c-mound,c-lg,c-pl,c-pm,c-res,c-ru", "busy day: one line each, soonest deadline first: " + await X.rows());
    ok(await X.open() === "", "nothing else is open to start"); ok(await p.textContent("#due-n") === "4", "Due Up count: " + await p.textContent("#due-n"));
    const day = await p.innerText("#due-list"); ok(await p.isVisible("#due-list") && ["Test Tigers vs Brock", "Test Tigers vs Sam", "Test Bears vs Val", "Hill Folk", "Rivals", "Tied today"].every((x) => day.includes(x)), "the day's games show without a tap, even if Due Up was folded before");
    ok(/^4 games to start · first deadline .+ left\)$/.test(await p.innerText("#due-sub")), "the day in one line: " + await p.innerText("#due-sub"));
    const bd = await p.$$eval("#icons [data-sec]", (L) => L.filter((a) => ["c-t", "c-mound", "c-lg", "c-pl"].includes(a.dataset.sec)).reduce((n, a) => n + (Number(a.querySelector(".bd").textContent) || 0), 0)); ok(bd === 4, "the red numbers add up to Due Up: " + bd);
    ok(await p.$eval('#due-list [data-go="c-t"] a.play', (a) => a.href) === play(11, 55), "▶ Play starts the soonest game");
    for (const [id, has] of [["c-t", "Brock"], ["c-mound", "Mack"], ["c-lg", "Boston"], ["c-pl", "Valley Cats"], ["c-live", "Rivals"], ["c-res", "Hill Folk"], ["c-pm", "Open inbox"], ["c-ru", "Read it"]]) {
      await p.click(`#due-list [data-go="${id}"] .t`); await p.waitForTimeout(450); const t = await p.innerText("#" + id); ok(await X.open() === id && t.includes(has), "a tap opens only " + id); await X.pic("2-" + id); }
    ok((await p.innerText("#due-list")).split("Brock").length === 2 && !(await p.innerText("#c-lg")).includes("Brock"), "a game shows in its own section only");
    await p.click('#icons [data-sec="c-qd"]'); await p.waitForTimeout(600); ok(await X.open() === "c-qd" && (await p.innerText("#qd-list")).includes("92%"), "QuickDraw icon opens its section with TP"); await X.pic("3-quickdraw");
    ok(await p.$eval(".qdgo", (a) => a.href) === "https://play.smallball.com/#/tickets/quickdraw", "QuickDraw opens in the Club Kit");
    await p.click('#icons [data-sec="c-qd"]'); ok(await X.open() === "", "tapping the icon again closes it");
    await p.click("#b-more"); ok(await p.$$eval("#club-tiles a", (L) => L.length) === 15, "More spots has all 15"); 
    ok(!X.sent.some((x) => /charge|prefs|spin/.test(x.do)), "looking around sends nothing"); ok(await p.$$eval("[id]", (L) => L.map((x) => x.id).filter((x, i, a) => a.indexOf(x) !== i).join()) === "", "every id is used once"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { // 🌍 Around the World
    const X = await open(full, { world: "no", push: "mdcftrphlb" }), { p } = X, last = () => { const L = X.sent.filter((x) => x.do === "prefs"); return JSON.parse(L[L.length - 1].prefs); };
    await p.click("#tab-set"); await p.waitForTimeout(300); ok(!(await p.isChecked("#ev-we")) && !(await p.isChecked('[data-w="pw"]')) && /Around the World/.test(await p.innerText("#way")), "Around the World: its own row, off to start");
    await p.click("#ev-we"); await p.waitForTimeout(300); ok(last()._we === "yes" && await p.isChecked("#ev-we"), "email on"); await p.click('[data-w="pw"]'); await p.waitForTimeout(300); ok(last()._px === "mdcftrphlbw" && last()._we === undefined, "phone on, nothing else touched");
    await p.$eval("#way", (e) => e.scrollIntoView()); await X.pic("7-world"); await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._we === "no", "Turn off all emails covers it"); ok(!X.errs.length, "no page errors " + X.errs); await X.done();
  })(),
  (async () => { // ⚽ Soccer
    const X = await open(full, { soc: { on: true, clubs: [], mail: "no" }, push: "md" }), { p } = X, n = () => X.sent.filter((x) => x.do === "prefs").length, last = () => JSON.parse(X.sent.filter((x) => x.do === "prefs").pop().prefs), nap = () => new Promise((r) => setTimeout(r, 300));
    ok(await p.isVisible("#c-cup"), "the Keep the Cup box shows, as before"); await p.click("#tab-set"); await nap(); const sug = await p.$$eval("#soc-sug button", (L) => L.map((b) => b.dataset.sa).join());
    ok(await p.isChecked("#t-soc") && /nothing is sent/.test(await p.innerText("#soc-clubs")) && !(await p.$("#ev-soc")) && sug === "1234,3266", "Soccer: no club yet, nothing sent, your own clubs offered: " + sug); ok((await p.innerText("#soc-sug")).includes("Numbers <FC>"), "names are escaped"); ok(!n(), "looking sends nothing");
    await p.click('[data-sa="1234"]'); await nap(); ok(last()._soc === "on 1234" && last()._px === "mds" && last()._socm === undefined && await p.isChecked('[data-w="ps"]') && !(await p.isChecked("#ev-soc")), "first club: saved, and alerts go to the phone that is on"); ok(/your phone/.test(await p.innerText("#ok-soc")), await p.innerText("#ok-soc"));
    await p.click("#ev-soc"); await nap(); ok(last()._socm === "yes" && last()._soc === undefined, "email on, clubs left alone"); await p.fill("#soc-add", "club 2290"); await p.click("#b-soc"); await nap(); ok(last()._soc === "on 1234 2290", "a club by its number"); await p.$eval("#c-soc", (e) => e.scrollIntoView()); await X.pic("11-soccer"); await p.$eval("#way", (e) => e.scrollIntoView()); await X.pic("12-soccer-row");
    await p.click("#b-mailall"); await nap(); ok(last()._socm === "no", "Turn off all emails covers it"); await p.click("#t-soc"); await nap(); ok(last()._soc === "off 1234 2290" && !(await p.$("#ev-soc")) && await p.isVisible("#soc-off"), "off: clubs remembered, row gone"); await p.$eval("#c-soc", (e) => e.scrollIntoView()); await X.pic("13-soccer-off");
    await p.click("#tab-now"); ok(!(await p.isVisible("#c-cup")), "and the Cup box leaves Today"); await p.click("#tab-set"); await p.click("#t-soc"); await nap(); ok(last()._soc === "on 1234 2290" && await p.$$eval("#soc-clubs .club", (L) => L.length) === 2, "back on with the same clubs"); await p.click("#tab-now"); ok(await p.isVisible("#c-cup"), "and the box is back"); await p.click("#tab-set");
    await p.click('[data-sx="1234"]'); await nap(); ok(last()._soc === "on 2290", "a club can be removed"); ok(!X.errs.length, "no page errors " + X.errs); await X.done();
    const Y = await open(full, { soc: { on: true, clubs: ["1234"], mail: "yes" } }, { width: 320, height: 640 }); await Y.p.click("#tab-set"); await nap(); ok(await Y.p.evaluate(() => document.querySelector(".wrap").scrollWidth <= innerWidth), "small phone: soccer fits"); await Y.p.$eval("#c-soc", (e) => e.scrollIntoView()); await Y.pic("14-soccer-small"); await Y.done();
    const Z = await open(full, { soc: { on: true, clubs: ["1234"], mail: "yes" } }, { width: 1280, height: 900 }, ""); await Z.p.click("#tab-set"); await nap(); await Z.p.$eval("#c-soc", (e) => e.scrollIntoView()); await Z.pic("15-soccer-computer"); await Z.done();
    const W = await open(full); await W.p.click("#tab-set"); ok(!(await W.p.isVisible("#c-soc")), "before the script update: no Soccer card"); await W.done();
  })(),
  (async () => { // 🎓 College League
    const X = await open(full, { scl: "no", push: "md" }), { p } = X, last = () => { const L = X.sent.filter((x) => x.do === "prefs"); return JSON.parse(L[L.length - 1].prefs); };
    await p.click("#tab-set"); await p.waitForTimeout(300); ok(/College League/.test(await p.innerText("#way")) && /not official SCL notices/.test(await p.innerText("#way")) && !(await p.isChecked('[data-w="pg"]')), "College League: its own row, off to start, labelled as ours");
    ok(!(await p.$("#ev-sc")) && await p.$eval('#way a[href*="scl.smallball.fans"]', (a) => a.href) === "https://scl.smallball.fans/owner/notifications", "no email tick: a link to SCL's own email settings");
    await p.click('[data-w="pg"]'); await p.waitForTimeout(300); ok(last()._px === "mdg" && last()._sc === undefined, "phone on, nothing else touched"); await p.$eval("#way", (e) => e.scrollIntoView()); await X.pic("8-college");
    await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._px === "mdg", "Turn off all emails leaves the phone alone"); ok(!X.errs.length, "no page errors " + X.errs); await X.done();
    const Y = await open(full); await Y.p.click("#tab-set"); await Y.p.waitForTimeout(300); ok(!/College League/.test(await Y.p.innerText("#way")), "no school, no row"); await Y.done();
  })(),
  (async () => { // emails
    const X = await open(full), { p } = X; const last = () => JSON.parse(X.sent.filter((x) => x.do === "prefs").pop().prefs);
    await p.click("#tab-set"); await p.waitForTimeout(300); await X.pic("4-alerts-emails"); ok(!(await p.isVisible("#c-due")) && await p.isVisible("#c-mail"), "Alerts tab");
    await p.selectOption("#ev-lgk", "series"); await p.waitForTimeout(300); ok(last()._lg === "series" && last()._own === 1 && last()._cfb === undefined, "Lockout League: series only is sent");
    await p.click('[data-w="pl"]'); await p.waitForTimeout(300); await p.click('[data-w="pb"]'); await p.waitForTimeout(300); ok(last()._px === "mdlb" && await p.isChecked('[data-w="pl"]') && await p.isChecked('[data-w="pb"]'), "Lockout League and CFB on the phone: " + last()._px);
    await p.click('[data-all="p"]'); await p.waitForTimeout(300); ok(last()._px.length === 10 && /l.*b/.test(last()._px), "phone All on has them too"); await p.click('[data-all="p"]'); await p.waitForTimeout(300); ok(last()._px === "-", "and All off");
    await p.click("#ev-cfb"); await p.waitForTimeout(300); ok(last()._cfb === "no" && last()._lg === undefined, "CFB off is sent, league left alone");
    await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._lg === "no" && last()._ex.length === 8 && /OFF/.test(await p.innerText("#mail-state")), "Turn off all emails covers the league too"); await X.pic("5-all-off");
    await p.click("#ev-lg"); await p.waitForTimeout(300); ok(/1 of 10/.test(await p.innerText("#mail-state")), "only league emails back on: " + await p.innerText("#mail-state"));
    await p.click("#b-mailall"); await p.waitForTimeout(300); await p.click("#b-mailall"); await p.waitForTimeout(300); ok(last()._lg === "yes" && last()._cfb === "yes" && last()._ex === "-", "and all back on");
    await p.click("#c-deck h2"); await p.waitForTimeout(200); ok(await p.isVisible("#t-deck") && await p.isChecked("#t-deck"), "a folded switch opens"); await p.click("#tab-now"); await p.click('#due-list [data-go="c-t"] .t'); ok(await p.isVisible('#icons [data-sec="c-mound"] .bd'), "Due Up and the icon numbers stay after a save"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { const X = await open(quietDay, { lgMail: undefined, cfbMail: undefined }, undefined, undefined, "", true), { p } = X; await X.pic("6-quiet-day");
    ok(/Nothing due/.test(await p.innerText("#due-list")) && await X.rows() === "c-gm", "quiet day: nothing due, good matches offered: " + await X.rows()); ok(await p.$("#ev-lg") === null, "not in the league (or before the script update): no league row");
    await p.click('#due-list [data-go="c-gm"] .t'); await p.waitForTimeout(400); ok((await p.innerText("#gm-wrap")).includes("Gus"), "good matches open"); await p.click('#gm-wrap [data-gm="0"]'); await p.waitForTimeout(200); ok(/is hidden/.test(await p.innerText("#due-list")), "Hide still works"); await p.click("#due-list [data-gm]"); await p.waitForTimeout(200); ok(await X.rows() === "c-gm", "and comes back");
    ok(await p.$eval('#icons [data-sec="c-pl"]', (a) => /season/.test(a.href) && a.classList.contains("none")), "an empty icon goes to the page itself"); ok(!X.errs.length, "no page errors " + X.errs); await X.done(); })(),
  (async () => { // an iPhone's clock strip and a full day
    const more = { ...full, due: { ...full.due, due: [...full.due.due, ...[21, 22, 23].map((n) => ({ ev: "⚾ Lockout League · game 1", line: `Your 12 vs Owner ${n} · ${n} (the Boston Red Sox)`, by: now + 19 * H, play: play(12, n) }))] }, pl: { ok: true, clubs: [{ ...full.pl.clubs[0], mine: Array.from({ length: 50 }, () => full.pl.clubs[0].mine[0]) }] } };
    const X = await open(more, {}, { width: 393, height: 852 }, undefined, "", false, 59), { p } = X; await X.pic("9-iphone");
    const box = (s) => p.$eval(s, (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
    ok((await box(".apphead"))[0] >= 70, "the name and greeting start below the clock: " + await box(".apphead")); ok((await box(".openbar"))[1] === 852, "Open SmallBall sits at the very bottom");
    await p.$eval(".wrap", (w) => (w.scrollTop = 300)); ok((await box(".wrap"))[0] === 59, "nothing scrolls under the clock"); await X.pic("10-iphone-scrolled");
    ok(await p.innerText('#icons [data-sec="c-pl"] .bd') === "1" && /50 left this season/i.test(await p.innerText('#due-list [data-go="c-pl"]')), "Pro League's number is what's due, not the season"); ok(/next 3/i.test(await p.innerText('#due-list [data-go="c-lg"]')), "a long group stops at three"); ok(!X.errs.length, "no page errors " + X.errs); await X.done();
    const Y = await open(full, { evPh: undefined }); await Y.p.click("#tab-set"); ok(await Y.p.$('[data-w="pl"]') === null, "before the script update: no phone box that wouldn't work"); await Y.done(); })(),
  (async () => { const X = await open(full, {}, undefined, "?app=1", "#e=fan@example.com&k=k&go=mail"); ok(await X.p.isVisible("#c-mail"), "an email's link lands on the email switches"); await X.done();
    const Y = await open(full, {}, undefined, "?app=1", "#ru"); ok(await Y.open() === "c-ru" && await Y.p.isVisible("#ru-paper"), "a Round-Up alert opens the paper"); await Y.done(); })(),
  (async () => { const X = await open(full, {}, { width: 1280, height: 900 }, ""); await X.pic("7-computer"); ok(await X.p.isVisible("#icons") && !X.errs.length, "computer, website view"); await X.done();
    const Y = await open(full, {}, { width: 320, height: 640 }); await Y.pic("8-small-phone"); ok(await Y.p.evaluate(() => document.querySelector(".wrap").scrollWidth <= innerWidth), "small phone: nothing runs off the side"); await Y.done(); })(),
]);
await b.close(); srv.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

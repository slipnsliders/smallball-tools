// 🏅 Earned cards (cardsEarned in discord-bot/worker.js) and the 🌍 country cards (worldDue), with the real worker, a stand-in store and
// made-up country files, then the passport page in Chrome. Nothing real is touched.
//   node tools/earned-cards-test.mjs [screenshot folder] [--bot]      (--bot = no page)
import fs from "fs"; import http from "http"; import path from "path"; import { createRequire } from "module"; import { createHash } from "crypto";
const real = globalThis.fetch, names = JSON.parse(fs.readFileSync("docs/challenges/map.json", "utf8")).names, F = {
  "read.json": { 100: { g: "", w: ["cu", "br"], of: 9, v: ["jp"] }, 200: { g: "", w: ["br"], of: 9 }, 300: { g: "", w: Object.keys(names).slice(0, 130), of: 130 } },
  "board.json": { now: 124, us: { st: 9, un: [["ad", 1, "x", 1]] }, rows: [[100, "The Hundreds"], [200, "Two Hundred <b>"], [300, "World Tour FC"]] },
  "c/0.json": { v: 1, c: { 100: { p: { cu: [55, "2026-12-07", "Jedi Knights", 60, 5, 1, 0, 80] } }, 200: { p: { br: [77, "2026-12-09", "Guardians", 60, 3, 2, 1, 60] } } } } };
let sbDown = false, asked = 0;
globalThis.fetch = async (u, o) => {
  u = String(u); const b = o && o.body ? JSON.parse(o.body) : {};
  if (u === "https://tc.test/") return Response.json({ ok: true, email: b.k + "@example.com", clubs: b.k === "none" ? [] : b.k.split("-").slice(1) });
  let m = /challenges\/([^?]+)/.exec(u); if (m && F[m[1]]) return Response.json(F[m[1]]);
  if (/play\.smallball\.com\/teams\/400\/achievements/.test(u)) { asked++; return sbDown ? new Response("", { status: 503 }) : Response.json({ countries: [{ a2: "is", wins: 2, games: 3 }, { a2: "ca", wins: 0, games: 1 }] }); }
  m = /docs\/([^?]+)/.exec(u) || /smallball-tools\/([^?]+)/.exec(u); if (!m) return new Response("", { status: 404 });
  try { return new Response(fs.readFileSync("docs/" + m[1])); } catch { return new Response("", { status: 404 }); }
};
const src = fs.readFileSync("discord-bot/worker.js", "utf8"), tmp = fs.mkdtempSync("/tmp/earn-"); fs.cpSync("discord-bot", tmp, { recursive: true }); fs.writeFileSync(tmp + "/package.json", '{"type":"module"}');
const live = /world: \{ on: true/.test(src); fs.writeFileSync(tmp + "/worker.js", src.replace("world: { on: false", "world: { on: true").replace("movie: { on: false", "movie: { on: true").replace(/dauntless: '[0-9a-f]{64}'/, "dauntless: '" + createHash("sha256").update("film:dauntless:TESTWORD").digest("hex") + "'"));   // tested switched on, whatever the file says
const { default: W, CardStore } = await import(tmp + "/worker.js"), { fakeBox } = await import("./card-box-fake.mjs");
const kvs = {}, KV = { get: async (k) => kvs[k] ?? null, put: async (k, v) => { kvs[k] = v; }, delete: async (k) => { delete kvs[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kvs).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const env = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s" }; env.CARDBOX = fakeBox(CardStore, env, kvs).ns;
let ip = 0; const go = async (k, b) => (await W.fetch(new Request("https://bot.test/cards", { method: "POST", body: JSON.stringify({ email: "x", k, do: "earned", ...b }), headers: { "content-type": "application/json", "cf-connecting-ip": "10.0.0." + (++ip % 250) } }), env, { waitUntil() {} })).json();
let bad = 0; const ok = (c, t, x) => { console.log((c ? "✅ " : "❌ ") + t + (c ? "" : " → " + JSON.stringify(x))); if (!c) bad++; };
console.log("Country cards are switched " + (live ? "ON" : "OFF") + " in worker.js");
{ const a = await go("a-100"), n = await go("a-100", { take: 1 }); ok(a.ok && a.due.length === 5 && !Object.keys(a.earn).length, "3 countries and 2 shared journey cards wait", a); ok(n.ask === 1 && !Object.keys(n.earn).length, "someone new to cards is asked first, nothing saved", n); }
{ const [x, y] = await Promise.all([go("a-100", { take: 1, yes: 1 }), go("a-100", { take: 1, yes: 1 })]), E = x.earn; ok(x.got.length + y.got.length === 5, "two taps at once give them once", [x.got, y.got]);
  ok(E["world:cu"].lv === "w" && E["world:cu"].gm[2] === "Jedi Knights" && E["world:cu"].no === 1 && E["world:br"].lv === "w" && !E["world:br"].gm, "a win = the stamped card with its game, No. 1; a win from the old days has no game", E);
  ok(E["world:jp"].lv === "v" && !E["world:jp"].no && E["world:jp"].n === "Japan", "played but not beaten = the visitor card, no number", E["world:jp"]);
  const me = await go("a-100", { do: "me" }); ok(me.cards.length === 0 && me.opt === 1 && !me.earn, "they stay out of the binder's own cards", me.cards); ok(!Object.keys(kvs).some((k) => k.startsWith("cards:reg:")), "and out of the card record"); }
{ const r = await go("b-200", { take: 1, yes: 1 }); ok(r.earn["world:br"].no === 2 && r.earn["world:br"].lv === "g", "the second collector to beat Brazil is No. 2, and it's gold", r.earn); }
{ F["read.json"][100].w.push("jp"); F["read.json"][100].v = []; F["c/0.json"].c[100].p.jp = [88, "2026-12-26", "Tokyo Nine", 60, 4, 3, 1, 60]; const first = (await go("a-100")).earn["world:jp"], r = await go("a-100", { take: 1 }), c = r.earn["world:jp"];
  ok(r.got.join() === "world:jp" && c.lv === "g" && c.no === 1 && c.at === first.at && c.up, "beating Japan turns the visitor card into the gold one, first day kept", c); ok(!(await go("a-100")).due.length, "then nothing is waiting"); }
{ F["read.json"][100].w = ["cu"]; F["c/0.json"].c[100].p = {}; const r = await go("a-100", { take: 1 }); ok(!r.got.length && r.earn["world:jp"].lv === "g" && r.earn["world:br"], "nothing earned is ever taken away", r); }
{ const r = await go("c-100-200", { take: 1, yes: 1 }); ok(r.earn["world:br"].lv === "g" && r.earn["world:br"].club.t === 200, "two clubs, one Brazil card: the better one", r.earn); }
{ const r = await go("d-300", { take: 1, yes: 1 }), J = Object.values(r.earn).filter((c) => c.lv === "j"); ok(Object.keys(r.earn).filter((k) => /^world:[a-z]{2}$/.test(k)).length === 130 && J.length >= 13 && J.every((c) => c.st.length && c.st.length <= 9 && c.line), "a 130-country club: every country and " + J.length + " journey cards (" + J.map((c) => c.n).join(", ") + ")", J);
  const size = JSON.stringify(r.earn).length; ok(size < 60000, "its whole album is " + Math.round(size / 1024) + " KB"); ok(!(await go("d-300")).due.length, "and stays put"); }
{ const r = await go("e-400", { take: 1, yes: 1 }); ok(r.earn["world:is"].lv === "w" && r.earn["world:ca"].lv === "v" && asked === 1, "a club the robot hasn't read is asked from SmallBall", r.earn); sbDown = true; const x = await go("f-400"); ok(x.ok && !x.due.length, "SmallBall down: no error, nothing yet", x); }
{ const r = await go("none"); ok(r.ok && !r.due.length && !r.clubs.length, "no clubs: nothing"); const k = F["read.json"]; F["read.json"] = null; delete F["read.json"]; const f = fs.readFileSync; const y = await go("a-100"); ok(y.ok && Object.keys(y.earn).length >= 5, "cards you hold show whatever happens"); F["read.json"] = k; void f; }
// 🏅 the moment cards: Our story, Hot Take, Long Story Small, King of the Hill (every test above has none of them waiting: no story, no take, clubs 100 to 400 never took the Hill)
{ const K = JSON.parse(fs.readFileSync("docs/cards/kings.json", "utf8")).kings, mine = K.filter((k) => k.c === "8897"), put = (live, x) => { kvs["story:8897"] = JSON.stringify({ live, ...x }); };
  put({ q: "Quote one.", nm: "Name.", we: "", by: "Slip", k: "11", at: 1 }, { pend: { q: "Not approved yet", k: "11", at: 2 } });
  kvs.hottakes = JSON.stringify([{ id: "H1", t: "Take one", heat: 3, club: "8897", name: "Ann Example", credit: true, st: "aired", aired: 1000, reply: "Ha." }, { id: "H2", t: "Not aired", club: "8897", st: "ok" }, { id: "H3", t: "Someone else", club: "9", st: "aired", aired: 5 }, { id: "H4", t: "Quiet one", club: "8897", name: "Bo", credit: false, st: "aired", aired: 9 }]);
  const a = await go("k-8897", { take: 1, yes: 1 }), E = a.earn, kg = Object.values(E).filter((c) => c.ek === "king");
  ok(kg.length === mine.length && kg.length > 10 && kg.every((c) => c.took && c.no === 1), "King of the Hill: one per takeover (" + kg.length + ")", kg); const S = E["story:8897"];
  ok(S && S.q === "Quote one." && S.by === "Slip" && !/Not approved/.test(JSON.stringify(E)), "Our story: the approved words only", S);
  ok(E["take:H1"].by === "Ann" && E["take:H1"].reply === "Ha." && E["take:H4"] && !E["take:H4"].by && !E["take:H2"] && !E["take:H3"], "Hot take: only aired ones, first name only, no name when they asked for none", E);
  ok(!(await go("k-8897")).due.length, "then nothing waits"); put({ q: "Quote two.", nm: "Name.", by: "Slip", k: "11", at: 3 }); let r = await go("k-8897", { take: 1 }), c = r.earn["story:8897"];
  ok(r.got.join() === "story:8897" && c.q === "Quote two." && c.no === S.no && c.at === S.at && c.up, "the story changes, so does its card: same number, same first day", c);
  put({ q: "New owner here.", by: "Other", k: "22", at: 4 }); r = await go("k-8897", { take: 1 }); ok(!r.got.length && r.earn["story:8897"].q === "Quote two.", "a new owner's story never lands on the old owner's card", r.got);
  put(undefined); r = await go("k-8897", { take: 1 }); ok(r.earn["story:8897"].gone && !r.earn["story:8897"].q && !(await go("k-8897")).due.length, "a story taken down leaves the card too", r.earn["story:8897"]); put({ q: "Back again.", by: "Slip", k: "11", at: 5 }); r = await go("k-8897", { take: 1 }); ok(r.earn["story:8897"].q === "Back again." && !r.earn["story:8897"].gone, "and a new one brings it back");
  const b = await go("l-8897", { take: 1, yes: 1 }), d = await go("m-8897", { take: 1, yes: 1 }); ok(Object.keys(b.earn).length > 10 && !Object.keys(d.earn).length, "at most 2 sign-ins get a club's cards", [Object.keys(b.earn).length, Object.keys(d.earn).length]);
  const w = await go("m-8897", { do: "filmword", word: "wrong" }); ok(!w.ok && /card word/.test(w.error), "a wrong card word gets nothing", w);
  ok(/^[0-9a-f]{64}$/.test(/dauntless: '([^']+)'/.exec(src)[1]), "the real card word isn't in the file, only a scrambled copy");
  const x = await go("m-8897", { do: "filmword", word: " test-word " }), y = await go("m-8897", { take: 1, yes: 1 }), z = await go("m-8897", { do: "filmword", word: "TESTWORD" }); ok(x.film === "dauntless" && y.earn["film:dauntless"] && y.earn["film:dauntless"].no === 1 && z.had === 1, "the right one gives the film's card, once", [x, y.earn, z]);
  const no = await go("m-8897", { do: "movie", f: "constructor" }), m1 = await go("m-8897", { do: "movie", f: "dauntless" }), m2 = await go("m-8897", { take: 1 }), m3 = await go("m-8897", { do: "movie", f: "dauntless" }), M = m2.earn["movie:dauntless"];
  ok(!no.ok && m1.ok && M && M.n === "Movie Night" && M.no === 1 && m3.had === 1 && !(await go("m-8897")).due.length, "Movie Night: one card per film, and no card for a film that isn't there", [no, m1, m2.got, m3]);
  // 🏟 Living Parks
  const pl = JSON.parse(fs.readFileSync("docs/skins/live/parks.json", "utf8")).parks.filter((p) => !p.quiet).map((p) => p.id), p0 = await go("m-8897", { do: "park", p: "constructor,nope" }), p1 = await go("m-8897", { do: "park", p: "ocean,ocean,nope" }), p2 = await go("m-8897", { take: 1 }), p3 = await go("m-8897", { do: "park", p: "ocean" }), pc = p2.earn["park:ocean"];
  ok(!p0.ok && p1.parks.join() === "ocean" && pc && pc.n === "Modern Ocean Park" && pc.no === 1 && pc.s && p3.had === 1 && !(await go("m-8897")).due.length, "Living Parks: one card per park, none for a park that isn't there", [p0, p1, p2.got, p3]);
  await go("m-8897", { do: "park", p: pl.slice(0, 5).join() }); const p5 = await go("m-8897", { take: 1 }); ok(p5.got.length === 5 && p5.earn["park:set-5"].st.length === 5 && !p5.earn["park:set-12"], "five parks: the first season ticket too", p5.got);
  await go("m-8897", { do: "park", p: pl.join() }); const p9 = await go("m-8897", { take: 1 }); ok(Object.keys(p9.earn).filter((k) => /^park:/.test(k)).length === pl.length + 3 && p9.earn["park:set-5"].no === 1 && !(await go("m-8897")).due.length, "all " + pl.length + ": every card and three season tickets, then nothing waits", p9.got);
  for (const id of pl) for (const f of [`docs/cards/img/parks/${id}.webp`, `docs/skins/live/${id}/park.webp`]) if (!fs.existsSync(f)) ok(false, "no picture " + f);
  put(undefined); kvs.hottakes = "[]"; }
for (const [id] of Object.entries(names)) if (!fs.existsSync(`docs/cards/img/world/${id}.webp`)) ok(false, "no picture for " + id);
if (!process.argv.includes("--bot")) {
  const { chromium } = createRequire(import.meta.url)("playwright"), shots = process.argv[2], T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
  const srv = http.createServer((q, r) => { let f = path.join("docs", decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html"; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": T[path.extname(f)] || "text/plain" }); r.end(b); }); }); await new Promise((z) => srv.listen(0, z));
  const base = `http://localhost:${srv.address().port}/cards/passport/`, br = await chromium.launch();
  for (const [nm, vp] of [["computer", { width: 1400, height: 950 }], ["phone", { width: 390, height: 844 }]]) {
    const pg = await br.newPage({ viewport: vp, hasTouch: nm === "phone" }), errs = []; pg.on("pageerror", (e) => errs.push(String(e))); let key = nm === "phone" ? "q-100" : "p-300";
    F["read.json"][100] = { w: ["cu", "br", "is", "gb"], v: ["jp", "ke"], of: 9 }; F["c/0.json"].c[100] = { p: { cu: [55, "2026-12-07", "Jedi Knights", 60, 5, 1, 0, 80], is: [56, "2026-12-08", "Northern Lights", 60, 5, 4, 1, 60] } };
    await pg.route(/workers\.dev/, async (rt) => { const q = rt.request(); if (q.method() !== "POST" || !q.url().endsWith("/cards")) return rt.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, contentType: "application/json", body: "{}" }); const b = JSON.parse(q.postData()); rt.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(await go(b.k, b)) }); });
    await pg.goto(base); await pg.waitForSelector("#sign"); if (shots) await pg.screenshot({ path: `${shots}/passport-${nm}-signed-out.png` });
    ok(await pg.locator("#sign").count() === 1, nm + ": signed out shows the sign-in and sample cards"); await pg.evaluate((k) => localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "x", k })), key); await pg.reload();
    await pg.waitForSelector("[data-take]"); await pg.click("[data-take]"); await pg.waitForSelector("[data-yes]"); await pg.click("[data-yes]"); await pg.waitForSelector(".pp-grid .cd"); await pg.waitForTimeout(1500); if (shots) await pg.screenshot({ path: `${shots}/passport-${nm}.png` });
    const n = await pg.locator(".pp-grid .cd").count(); ok(n >= (nm === "phone" ? 6 : 60), nm + ": the album fills (" + n + " cards drawn)"); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nm + ": nothing sticks out sideways");
    await pg.click(".pp-grid .cd"); await pg.waitForSelector("dialog[open] .cc"); await pg.click("dialog[open] [data-flip]"); await pg.waitForSelector("dialog[open] .cb"); await pg.waitForTimeout(500); if (shots) await pg.screenshot({ path: `${shots}/passport-${nm}-back.png` });
    await pg.keyboard.press("Escape"); ok(await pg.locator("dialog[open]").count() === 0, nm + ": a card opens, turns over and closes");
    await pg.click('[data-f="v"]'); await pg.waitForTimeout(300); if (nm === "phone") ok(await pg.locator(".pp-grid .cd").count() === 2, "phone: Visited shows the 2 visitor cards"); if (shots) await pg.screenshot({ path: `${shots}/passport-${nm}-visited.png`, fullPage: true });
    // 🍿 the trainer's "Get my card" link, signed out first
    await pg.evaluate(() => localStorage.setItem("sbx-alerts-me", "null")); await pg.goto("about:blank"); await pg.goto(base + "#movie=dauntless"); await pg.waitForSelector("#sign"); ok(/Movie Night card is ready/.test(await pg.textContent("#main")), nm + ": signed out, the link says a Movie Night card is waiting"); if (shots) await pg.screenshot({ path: `${shots}/movie-${nm}-out.png` });
    await pg.evaluate((k) => localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "x", k })), key); await pg.reload(); await pg.waitForSelector("[data-take]"); await pg.click("[data-take]"); await pg.waitForSelector("button .mo-movie"); await pg.waitForTimeout(900); ok(await pg.locator("button .mo-movie").count() === 1 && !(await pg.evaluate(() => location.hash)), nm + ": signed in, the card lands in the album"); if (shots) await pg.screenshot({ path: `${shots}/movie-${nm}.png` });
    await pg.goto("about:blank"); await pg.goto(base + "#movie=dauntless"); await pg.waitForSelector("button .mo-movie"); ok(/already yours/.test(await pg.textContent("#main")), nm + ": the same link again says it's already yours");
    await pg.goto("about:blank"); await pg.goto(base + "#park=ocean,rough,league,homerun,yard"); await pg.waitForSelector("[data-take]"); await pg.click("[data-take]"); await pg.waitForSelector("button .lp-s"); await pg.waitForTimeout(900); ok(await pg.locator("#parks button .lp").count() === 6 && !(await pg.evaluate(() => location.hash)), nm + ": the kit's Living Parks link fills the shelf"); if (shots) { await pg.evaluate(() => document.querySelector("#parks").scrollIntoView()); await pg.waitForTimeout(500); await pg.screenshot({ path: `${shots}/parks-${nm}.png` }); }
    ok(!errs.length, nm + ": no page errors", errs); await pg.close();
  }
  await br.close(); srv.close();
}
fs.rmSync(tmp, { recursive: true }); console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);

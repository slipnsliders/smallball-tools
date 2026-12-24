// 🎁 Feedback mini packs, end to end: the bot (earn, one a day, opt in, rip, take back), the question after sending on the website and in
// the Club Kit's panel, the pick-up page, the Rip page's button and Slip's log. The pages come from docs/, the bot is the real worker.js
// with a stand-in store and a stand-in sign-in. Nothing real is touched.
// usage: node tools/feedback-pack-test.mjs [shot-prefix]     --bot = only the bot
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), shot = process.argv.slice(2).find((a) => !a.startsWith("--")) || "";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const store = new Map(), KV = { async get(k) { const v = store.get(k); return v ? v.v : null; }, async put(k, v, o) { if (o && o.metadata && JSON.stringify(o.metadata).length > 1024) throw new Error("metadata too big"); store.set(k, { v, m: o && o.metadata }); }, async delete(k) { store.delete(k); },
  async list({ prefix = "" }) { return { keys: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: store.get(name).m })), list_complete: true }; } };
// Tournament Central: the sign-in (k "u-<name>" = <name>@example.com, club 33472) and the locked counters
const TC = {}, take = (p) => { const cur = Math.max(TC[p.key] || 0, p.floor || 0); if (p.max && cur + p.n > p.max) return 0; TC[p.key] = cur + p.n; return cur + 1; }, real = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  u = String(u); const b = o && o.body ? JSON.parse(o.body) : {};
  if (u === "https://tc.test/") return new Response(JSON.stringify(b.via === "cardtake" ? { ok: true, starts: b.takes.map(take) } : b.do === "login" ? { ok: true } : b.do === "verify" ? { ok: true, email: b.email, k: "u-" + b.email.split("@")[0] } : /^u-/.test(b.k || "") ? { ok: true, email: b.k.slice(2) + "@example.com", clubs: b.k === "u-noclub" ? [] : ["33472"] } : { ok: false, error: "Sign in again." }));
  const m = /(?:docs|smallball-tools|smallball\.club)\/((?:cards|hill|tournaments|t)\/[^?]+)/.exec(u); if (m) { const f = path.join(root, "docs", m[1]); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response("", { status: 404 }); }
  return real(u, o);
};
const { default: W } = await import(url.pathToFileURL((() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "fbpk-")); fs.cpSync(path.join(root, "discord-bot"), d, { recursive: true }); fs.writeFileSync(path.join(d, "package.json"), '{"type":"module"}'); return path.join(d, "worker.js"); })()).href);
const env = { CLANS: KV, LOGOS: KV, SHARED_SECRET: "s", TOURNEY_URL: "https://tc.test/", HILL_URL: "https://tc.test/" };
let ip = 1; const hit = (p, b) => W.fetch(new Request("https://b.test" + p, { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json", "cf-connecting-ip": "ip" + (ip++ >> 2) } }), env, { waitUntil() {} }), J = async (p, b) => (await hit(p, b)).json();
const send = (t, x) => J("/feedback", Object.assign({ do: "send", ty: "idea", area: "club", t, name: "Test Owner" }, x)), card = (k, b) => J("/cards", Object.assign({ email: k + "@example.com", k: "u-" + k }, b)), log = async (id) => (await J("/feedback", { key: "s", do: "get", id })).r;
const LONG = "The squad table should keep my sort when I come back to it.", binder = (o) => JSON.parse(store.get("cards:" + o.id).v);

console.log("the bot");
{
  const s = await send(LONG), short = await send("Make it blue"), junk = await send("aaaa aaaa aaaa aaaa aaaa aaaa aaaa aaaa"), cl = await send("This is really close, but tweak… it", { ty: "close" });
  ok(s.pack === 1 && short.pack === 0 && junk.pack === 0 && cl.pack === 0, "a real sentence earns a pack; a few words, the same word over and over, or only the form's own starter don't", [s.pack, short.pack, junk.pack, cl.pack]);
  ok((await send("I hate the new colors, please put the old ones back")).pack === 1, "a complaint earns the same as praise");
  const a = await card("ann", { do: "fbclaim", id: s.id, tok: s.tok }); ok(a.ask === 1 && !a.got && !(await log(s.id)).pk, "someone new to cards is asked first, nothing is saved", a);
  ok(!(await card("ann", { do: "fbclaim", id: s.id, tok: "0".repeat(32), yes: 1 })).ok && !(await J("/cards", { do: "fbclaim", email: "a@b.co", k: "bad", id: s.id, tok: s.tok, yes: 1 })).ok, "needs the report's own token and a real sign-in");
  const y = await card("ann", { do: "fbclaim", id: s.id, tok: s.tok, yes: 1 }), me = await card("ann", { do: "me" }); ok(y.got === 1 && me.opt === 1 && me.fbp.length === 1 && me.fbp[0].id === s.id && !me.cards.length, "yes opts them in and the pack is waiting", [y, me.fbp]);
  ok((await card("ann", { do: "fbclaim", id: s.id, tok: s.tok })).got === 1 && (await card("ann", { do: "me" })).fbp.length === 1, "picking it up twice is still one pack");
  ok(!(await card("bob", { do: "fbclaim", id: s.id, tok: s.tok, yes: 1 })).ok, "one report never earns two people a pack");
  const s2 = await send("Another good idea about the games page today"), t = await card("ann", { do: "fbclaim", id: s2.id, tok: s2.tok }); ok(t.today === 1 && !t.ok, "one a day (" + t.error + ")", t);
  ok(!(await card("cat", { do: "fbclaim", id: short.id, tok: short.tok, yes: 1 })).ok && !(await card("cat", { do: "me" })).opt, "a short one doesn't earn a pack, and doesn't opt anyone in");
  const rows = (await J("/feedback", { key: "s", do: "all" })).rows.find((r) => r.id === s.id); ok(rows.pk === "wait" && (await log(s.id)).pk.st === "wait", "the log shows who earned one", rows);
  const p = await card("ann", { do: "fbrip", id: s.id }), men = p.pack.filter((c) => !c.kind), sp = p.pack.filter((c) => c.kind === "leg");
  const F = JSON.parse(fs.readFileSync(path.join(root, "docs/cards/sets.json"))).sets.find((x) => x.id === "feedback").cards, crewOf = (L) => L.filter((c) => c.set === "Feedback Crew");
  ok(p.ok && men.length === 3 && sp.length === 1 && p.pack.every((c) => c.mint && c.ed === "fb" && c.at) && new Set(p.pack.map((c) => c.mint)).size === 4 && men.filter((c) => String(c.club.t) === "33472").length === 2 && men.every((c) => ["", "holo", "ref"].includes(c.par)) && sp[0].no === F.find((c) => c.area === "club").no && !p.fbp.length && p.cards.length === 4 && p.team.fb === 1, "it opens to 2 of their own men, 1 to trade and the Club page's own Crew card, each with its own number", p.pack || p);
  ok(!(await card("ann", { do: "fbrip", id: s.id })).ok && binder(me).cards.length === 4, "it opens once");
  ok([...store.keys()].some((k) => k.startsWith("cards:reg:") && JSON.parse(store.get(k).v).src === "fb:" + s.id), "the card record has the pack");
  ok((await log(s.id)).pk.st === "rip" && !/@/.test(JSON.stringify(await log(s.id))), "the log says it was opened, and holds no email");
  // tomorrow
  const B = binder(me); B.fbd = "2020-01-01"; store.get("cards:" + me.id).v = JSON.stringify(B); ok((await card("ann", { do: "fbclaim", id: s2.id, tok: s2.tok })).got === 1, "another day, another pack, no question this time");
  const old = await send("A report from last week that nobody picked up"), R = JSON.parse(store.get("fb:r:" + old.id).v); R.at -= 72 * 36e5; store.get("fb:r:" + old.id).v = JSON.stringify(R); ok(/too old/.test((await card("dan", { do: "fbclaim", id: old.id, tok: old.tok, yes: 1 })).error), "a report from days ago doesn't earn one");
  // take back
  ok((await J("/feedback", { do: "unpack", id: s.id })).ok !== true, "only Slip can take a pack back");
  store.set("cards:mv:" + me.id, { v: JSON.stringify({ out: [p.pack[0].mint + "-" + Date.parse(p.pack[0].at).toString(36)], in: [] }) });
  const u = await J("/feedback", { key: "s", do: "unpack", id: s.id }), B2 = binder(me); ok(u.ok && u.r.pk.st === "back" && u.r.pk.n === 3 && u.r.pk.left === 1 && B2.cards.length === 1 && B2.cards[0].mint === p.pack[0].mint, "taking back an opened pack removes its cards, but not one already traded", [u.r && u.r.pk, B2.cards.length]);
  const u2 = await J("/feedback", { key: "s", do: "unpack", id: s2.id }); ok(u2.ok && !binder(me).fbp.length && !(await card("ann", { do: "fbrip", id: s2.id })).ok && !(await card("ann", { do: "fbclaim", id: s2.id, tok: s2.tok })).open, "taking back one nobody opened: it's gone");
  ok(!(await J("/feedback", { key: "s", do: "unpack", id: s2.id })).ok, "…once");
  const n = await send("Works without a club on the sign-in too I hope"); await card("noclub", { do: "fbclaim", id: n.id, tok: n.tok, yes: 1 }); ok((await card("noclub", { do: "fbrip", id: n.id })).pack?.length === 4, "someone with no club listed gets a pack too");
  // 🃏 the Card Critic pack, day after day: 2 Crew cards every time, at least 1 Card Critic, new ones first
  const areas = [...fs.readFileSync(path.join(root, "docs/feedback/feedback.js"), "utf8").match(/var AREAS = (.*);/)[1].matchAll(/\['(\w+)'/g)].map((x) => x[1]);
  ok(areas.length === 16 && areas.every((a) => F.some((c) => c.area === a)) && F.every((c, i) => c.no === "FB-" + String(i + 1).padStart(2, "0") && fs.existsSync(path.join(root, "docs", c.img))), "every place on the form has its own Crew card, and every card has its picture", areas.filter((a) => !F.some((c) => c.area === a)));
  const day = async (area, who = "gus") => { const r = await send(LONG, { area }), m = await card(who, { do: "me" }); if (m.id && store.has("cards:" + m.id)) { const b = binder(m); delete b.fbd; store.get("cards:" + m.id).v = JSON.stringify(b); } await card(who, { do: "fbclaim", id: r.id, tok: r.tok, yes: 1 }); return { r, me: await card(who, { do: "me" }), p: await card(who, { do: "fbrip", id: r.id }) }; };
  const crew0 = new Set(); let bad = [], got = new Set(), wild = {}, shiny = 0; const N = 60; for (let i = 0; i < N; i++) { const d = await day("cards"), c = crewOf(d.p.pack || []), plainCrew = c.filter((x) => !x.par), crit = plainCrew.filter((x) => x.sec === "Card Critics"); if (!d.p.pack || d.p.pack.length !== 4 || plainCrew.length !== 2 || plainCrew[0].no === plainCrew[1].no || !crit.length || d.p.team.crit !== 1 || d.me.fbp[0].a !== "cards" || d.p.pack.some((x) => ["one", "gold", "glizzy"].includes(x.par) || typeof x.g === "string" || x.rare === "gold") || (crit.every((x) => got.has(x.no)) && F.some((c) => c.area === "cards" && !got.has(c.no) && !crew0.has(c.no)))) bad.push([i, c.map((x) => x.no)]); plainCrew.forEach((x) => got.add(x.no)); const w = d.p.pack[3]; if (w.par === "holo") { shiny++; crew0.add(w.no); } else wild[w.set] = (wild[w.set] || 0) + 1; }
  ok(!bad.length && F.filter((c) => c.area === "cards").every((c) => got.has(c.no)), "Card Critic pack: 4 cards, 2 of them Crew cards with a Card Critic always in, all 5 critics within 5 packs; never a 1 of 1, a gift or gold", bad.slice(0, 3)); console.log("       60 packs: " + shiny + " shiny Crew cards, wild cards " + JSON.stringify(wild));
  bad = []; for (const a of areas.filter((x) => x !== "cards")) { const d = await day(a, "hal"), c = crewOf(d.p.pack || []); if (c.length !== 1 || c[0].no !== F.find((x) => x.area === a).no) bad.push([a, c.map((x) => x.no)]); } ok(!bad.length, "the other 15 places each give their own card the first time", bad);
  const again = await day("trainer", "hal"); ok(again.p.pack.length === 4 && !crewOf(again.p.pack).some((c) => c.area === "trainer"), "a second pack from the same place doesn't repeat its card");
  const all = (await card("gus", { do: "me" })).cards.concat((await card("hal", { do: "me" })).cards); ok(crewOf(all).length && new Set(crewOf(all).map((c) => c.no)).size === F.length, "the whole set can be collected (" + F.length + " so far)", new Set(crewOf(all).map((c) => c.no)).size);
  // the taps on which cards they like most
  const tap = await send("", { area: "cards", likes: ["own", "booth", "nope", "own", "fun", "shiny"] }), tl = await log(tap.id), why = await send("I like them because they are my own men, and I know them all", { area: "cards", likes: ["own"] }), off = await send(LONG, { likes: ["own"] });
  ok(tap.ok && tl.likes.join() === "own,booth,fun" && !tap.pack && why.pack === 1 && !(await log(off.id)).likes && (await J("/feedback", { key: "s", do: "all" })).rows.find((r) => r.id === tap.id).lk === "own,booth,fun", "taps alone are saved and counted, up to 3; saying why earns the pack", [tap, tl.likes, why]);
}
if (process.argv.includes("--bot")) { console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0); }

console.log("the pages");
const require = createRequire(import.meta.url); let pw; for (const p of ["playwright-core", "playwright", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} } if (!pw) { console.error("playwright not found"); process.exit(2); }
const br = await pw.chromium.launch(), mime = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg" }, errs = [];
const HOST = (cards) => `<!doctype html><body style="margin:0"><iframe src="https://smallball.club/feedback/?in=kit" style="width:100vw;height:100vh;border:0"></iframe><script>window.got=[];addEventListener("message",e=>{const d=e.data;if(!d||d.sbfb!==1)return;got.push(d);if(d.do==="ready")e.source.postMessage({sbfb:1,do:"ctx",name:"Test Owner",club:"33472",ss:false,${cards == null ? "" : "cards:" + cards + ","}from:{page:"https://play.smallball.com/",ed:"computer download",ver:"9.9.9"}},"https://smallball.club")})</script>`;
async function open(size) {
  const c = await br.newContext({ viewport: size || { width: 500, height: 860 }, deviceScaleFactor: shot ? 2 : 1, reducedMotion: "reduce" });
  await c.route("**/*", async (r) => {
    const u = new URL(r.request().url()); if (u.host === "smallball-bot.bamafan425.workers.dev") { if (r.request().method() !== "POST") { const x = await W.fetch(new Request("https://b.test" + u.pathname + u.search), env, { waitUntil() {} }); return r.fulfill({ status: x.status, contentType: "application/json", body: await x.text(), headers: { "access-control-allow-origin": "*" } }); }
      const x = u.pathname === "/league/web" ? await globalThis.fetch("https://tc.test/", { body: r.request().postData() }) : await hit(u.pathname, JSON.parse(r.request().postData())); return r.fulfill({ status: x.status, contentType: "application/json", body: await x.text(), headers: { "access-control-allow-origin": "*" } }); }
    if (u.host === "play.smallball.com") return r.fulfill({ contentType: "text/html", body: HOST(u.searchParams.get("cards")) });
    if (u.host !== "smallball.club") return shot && /fonts\./.test(u.host) ? r.continue() : r.abort();
    let f = path.join(root, "docs", decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html"; else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f += "/index.html"; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ contentType: mime[f.split(".").pop()] || "application/octet-stream", body: fs.readFileSync(f) });
  });
  c.on("weberror", (e) => errs.push(String(e.error()))); return c;
}
const snap = async (p, n) => { if (shot) await p.screenshot({ path: shot + n + ".png" }); }, fill = async (f, t) => { await f.click('[data-ty="idea"]'); await f.fill("#t", t || LONG); if (!(await f.inputValue("#name"))) await f.fill("#name", "Test Owner"); await f.click("#send"); await f.waitForSelector("#done .tk"); }, frame = async (p) => { await p.waitForSelector("iframe"); const f = p.frames().find((x) => /feedback/.test(x.url())); await f.waitForFunction(() => document.querySelector("#name").value); return f; }, says = async (f) => { await f.waitForTimeout(500); return f.$eval("#pk", (e) => e.innerText); };
{
  const c = await open(), p = await c.newPage(); await p.goto("https://smallball.club/feedback/"); await p.click('[data-ty="idea"]'); ok(await p.isVisible("#pkl"), "website: the form says a sentence or two earns a pack"); await snap(p, "form"); await fill(p, "Make it blue"); ok(!(await says(p)), "website: a few words, no pack talk"); await p.click('[data-d="again"]');
  await fill(p); ok(/Want a mini pack/.test(await says(p)), "website: someone new gets one friendly question"); await snap(p, "ask"); await p.click('[data-pk="no"]'); ok(/won't ask again/.test(await says(p)), "website: no thanks"); await p.click('[data-d="again"]'); await p.click('[data-ty="idea"]'); ok(!(await p.isVisible("#pkl")), "website: …and the line on the form goes too"); await fill(p); ok(!(await says(p)), "website: …it never asks again"); await c.close();
}
{
  const c = await open(), p = await c.newPage(); await p.goto("https://smallball.club/feedback/"); await fill(p); await says(p); await p.click('[data-pk="go"]'); await p.waitForSelector("#box form"); ok(!/#/.test(p.url()), "pick-up page: the private token leaves the address bar"); await snap(p, "pack-sign-in");
  await p.fill("#box input", "eve@example.com"); await p.click("#box .send"); await p.waitForSelector('[placeholder="6-digit code"]'); await snap(p, "pack-code"); await p.fill("#box input", "123456"); await p.click("#box .send"); await p.waitForSelector('a[href*="rips/?rip"]'); ok(/It's yours/.test(await p.innerText("#box")), "pick-up page: email, code, and the pack is theirs"); await snap(p, "pack-yours");
  await p.goto("https://smallball.club/feedback/"); await fill(p); ok(/already yours/.test(await says(p)), "website: the second one that day says so kindly");
  const id = (await card("eve", { do: "me" })).fbp[0].id; await p.goto("https://smallball.club/cards/open/?solo"); await p.waitForSelector(`button[data-fb="${id}"]`, { timeout: 15000 }); await p.locator("button[data-fb]").scrollIntoViewIfNeeded(); await snap(p, "rip-button"); await p.click("button[data-fb]"); await p.waitForFunction(() => !document.querySelector("button[data-fb]")); await p.waitForTimeout(1500); await snap(p, "rip-open"); ok((await card("eve", { do: "me" })).cards.length === 4, "Rip page: the button opens it"); await c.close();
}
{
  const c = await open(), p = await c.newPage(); await p.goto("https://smallball.club/feedback/"); await p.evaluate(() => localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "fay@example.com", k: "u-fay" }))); await fill(p); ok(/Yes, I'm in/.test(await says(p)), "website: signed in for alerts but not in cards still gets asked"); await p.click('[data-pk="yes"]'); await p.waitForSelector('#pk a[href*="rips"]'); ok((await card("fay", { do: "me" })).opt === 1, "website: one press and it's theirs"); await snap(p, "earned"); await c.close();
}
for (const [v, want, what] of [[null, "", "an older kit: nothing about cards"], [0, "", "card messages hidden: nothing about cards"], [1, "Want a mini pack", "new to cards: one question"], [2, "You earned a mini pack", "already in: no question, straight to the pack"]]) {
  const c = await open(), p = await c.newPage(); await p.goto("https://play.smallball.com/" + (v == null ? "" : "?cards=" + v)); const f = await frame(p); await f.click('[data-ty="idea"]'); const line = await f.isVisible("#pkl"); await fill(f); const t = await says(f); ok(want ? t.includes(want) && line : !t && !line, "kit: " + what, t);
  if (v === 1) { await snap(p, "kit-ask"); ok(await f.$eval("#ssh", (e) => e.hidden), "kit: one question at a time"); await f.click('[data-pk="no"]'); ok(await p.evaluate(() => got.some((d) => d.do === "cards" && d.on === false)) && !(await f.$eval("#ssh", (e) => e.hidden)), "kit: a no goes to the kit to keep"); }
  if (v === 2) { await snap(p, "kit-earned"); const [q] = await Promise.all([c.waitForEvent("page"), f.click("#pk a")]); await q.waitForSelector("#box form"); ok(/smallball\.club\/feedback\/pack\//.test(q.url()), "kit: the pick-up page opens in its own tab"); }
  await c.close();
}
{
  const c = await open({ width: 1200, height: 860 }), p = await c.newPage(), n = await send("The log needs one more report to look at"); await card("ivy", { do: "fbclaim", id: n.id, tok: n.tok, yes: 1 }); await p.goto("https://smallball.club/feedback/admin/#" + n.id); await p.fill("#k", "s"); await p.click("#go"); await p.waitForSelector("#pkb"); ok(/Earned a mini pack/.test(await p.innerText("#one")), "log: the report shows its pack"); await snap(p, "log"); await p.click("#pkb"); ok(/Take the pack back/.test(await p.innerText("#pkb")), "log: asks once before taking it back"); await p.click("#pkb"); await p.waitForFunction(() => /taken back/.test(document.querySelector("#one").innerText)); ok(!(await card("ivy", { do: "me" })).fbp.length, "log: …and it's gone from their binder"); await c.close();
}
ok(!errs.length, "no page errors", errs.slice(0, 4)); await br.close();
console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);

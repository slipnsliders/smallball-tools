// 🎁 Up for grabs packs + the 🌭 Hot Dog Shower gift: the real relay (sbsn-live/worker.js /grabs, /trade, /rips) talking to the real bot
// (discord-bot/worker.js) with fake storage and a clock we can move. Checks that every card ends in exactly one place, however many tap.
// Run from the repo root: node tools/grabs-test.mjs
import fs from "fs"; import os from "os"; import path from "path"; import { pathToFileURL } from "url";
const RT = Date.now; let skew = 0; Date.now = () => RT() + skew; const go = (min) => { skew += min * 60000; };
const { default: BOT } = await import("../discord-bot/worker.js");
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "grabs-")), "relay.mjs");
fs.writeFileSync(f, fs.readFileSync("sbsn-live/worker.js", "utf8").replace("import { DurableObject } from 'cloudflare:workers';", "class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } }"));
const { SbsnLive, default: RELAY } = await import(pathToFileURL(f).href);
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const sets = JSON.parse(fs.readFileSync("docs/cards/sets.json", "utf8")), booth = sets.sets.find((s) => s.id === "booth");
if (!booth.cards.some((c) => c.no === "SB-HS")) { console.log("   (SB-HS isn't in sets.json yet: a stand-in is used)"); booth.cards.push({ no: "SB-HS", name: "Hot Dog Shower", rare: "base", img: "/cards/img/booth/hotdog-shower.jpg" }); }
const KVS = {}, W = { botDown: false, tradeDown: false, lost: 0 }; let mint = 5000;
const tick = () => new Promise((r) => setTimeout(r, Math.random() * 2));
const KV = { get: async (k) => { await tick(); return KVS[k] ?? null; }, put: async (k, v) => { await tick(); KVS[k] = v; }, delete: async (k) => { delete KVS[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(KVS).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const benv = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s" }, clubsOf = {};
globalThis.fetch = async (u, o) => {
  u = String(u);
  if (u === "https://tc.test/") { const b = JSON.parse(o.body); if (b.via === "cardtake" || b.takes) return Response.json({ ok: true, starts: b.takes.map((t) => { const s = mint + 1; mint += t.n; return s; }) }); const p = String(b.email).split("@")[0]; return Response.json(b.k === "signkey-" + p ? { ok: true, email: b.email, clubs: clubsOf[p] || [] } : { ok: false, error: "Sign in again." }); }
  const m = u.match(/(cards\/[\w./-]+\.json)/); if (m) return m[1] === "cards/sets.json" ? Response.json(sets) : fs.existsSync("docs/" + m[1]) ? new Response(fs.readFileSync("docs/" + m[1])) : new Response("", { status: 404 });
  throw new Error("unexpected fetch " + u);
};
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const OBJ = {}; const obj = (name) => OBJ[name] || (OBJ[name] = (() => {
  let lock = Promise.resolve(); const M = new Map();
  const raw = { get: async (k) => { await tick(); return structuredClone(M.get(k)); }, put: async (k, v) => { await tick(); M.set(k, structuredClone(v)); }, delete: async (k) => { await tick(); return M.delete(k); },
    list: async ({ prefix = "", limit = 1e9, reverse } = {}) => { await tick(); const K = [...M.keys()].filter((k) => k.startsWith(prefix)).sort(); if (reverse) K.reverse(); return new Map(K.slice(0, limit).map((k) => [k, structuredClone(M.get(k))])); } };
  const storage = Object.fromEntries(Object.entries(raw).map(([n, fn]) => [n, async (...a) => { await lock; return fn(...a); }]));
  storage.transaction = (fn) => { const run = lock.then(async () => { const was = new Map(M); try { return await fn(raw); } catch (e) { M.clear(); was.forEach((v, k) => M.set(k, v)); throw e; } }); lock = run.catch(() => {}); return run; };
  return { M, o: new SbsnLive({ storage, waitUntil() {} }, env) };
})());
const env = { SBSN_KEY: "airkey", BOT: { fetch: (u, o) => { if (W.botDown) throw new Error("down"); return BOT.fetch(new Request(u, o), benv, { waitUntil() {} }); } },
  LIVE: { idFromName: (n) => n, get: (n) => ({ fetch: async (u, o) => { if (n === "trade" && String(u).endsWith("/award")) { if (W.tradeDown) throw new Error("down"); const r = await obj(n).o.fetch(new Request(u, o)); if (W.lost > 0) { W.lost--; throw new Error("answer lost"); } return r; } return obj(n).o.fetch(new Request(u, o)); } }) } };
const get = async () => (await RELAY.fetch(new Request("https://r.test/grabs"), env, { waitUntil() {} })).json();
const post = async (b, ip = "1.1.1.1") => (await RELAY.fetch(new Request("https://r.test/grabs", { method: "POST", headers: { "cf-connecting-ip": ip }, body: JSON.stringify(b) }), env, { waitUntil() {} })).json();
const as = (k, b, ip) => post(Object.assign({ e: k + "@example.com", k: "signkey-" + k }, b), ip || k);
const sha = async (t) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))).toString("hex"), bid = async (k) => (await sha("cards|" + k + "@example.com")).slice(0, 12);
const G = () => obj("grabs").M, T = () => obj("trade").M, inB = (b) => [...T()].filter(([k]) => k.startsWith("in:" + b + ":")).map(([, c]) => c);
const inAll = () => [...T().keys()].filter((k) => k.startsWith("in:")).map((k) => k.split(":")[2]), cid = (c) => c.mint + "-" + Date.parse(c.at).toString(36);
const where = () => [...inAll(), ...(G().get("left") || []).map(cid), ...[...G()].filter(([k, a]) => k.startsWith("aw:") && a.card).map(([, a]) => cid(a.card)), ...((G().get("cur") || {}).done === undefined && G().get("cur") ? G().get("cur").cards.map(cid) : [])];
const once = (w) => { const L = where(), made = Object.entries(KVS).filter(([k]) => k.startsWith("cards:grab:")).flatMap(([, v]) => JSON.parse(v).map(cid)); ok(new Set(L).size === L.length && L.length === made.length && made.every((x) => L.includes(x)), `${w}: all ${made.length} cards made are in exactly one place`); };
const pick = async (k, i, ip) => { const o = await get(); return as(k, { do: "tap", id: o.cur && o.cur.id, i }, ip); };

for (let i = 0; i < 80; i++) clubsOf["p" + i] = [String(20000 + i)]; clubsOf.noclub = []; clubsOf.ann = ["1008"]; clubsOf.annalt = ["1008", "77777"];
let o = await get(); ok(o.ok && !o.on && !o.cur && !o.next, "party not started: no pack, no time shown"); go(60); o = await get(); ok(!o.cur && !Object.keys(KVS).some((k) => k.startsWith("cards:grab:")), "and an hour of looking makes no cards");
ok(!(await post({ mk: "nope", do: "now" })).ok && !(await post({ key: "nope", do: "now" })).ok, "a wrong key can't open one"); ok(/isn't on/.test((await post({ key: "s", do: "now" })).error || ""), "Slip can't open one before the party either");
KVS["cards:party"] = JSON.stringify({ at: Date.now() }); go(1); o = await get(); ok(o.on && !o.cur && o.next > Date.now() + 8 * 60000, "party on: the first one comes about 10 minutes in"); go(10); o = await get(); await get(); o = await get();
ok(o.cur && o.cur.cards.length === 6 && o.cur.n.join() === "0,0,0,0,0,0", "a pack of 6 opens by itself"); ok(o.cur.open - o.cur.at === 8000 && o.cur.ends - o.cur.open === 840000, "an 8 second cut-in first, then the pack stays open 14 minutes"); await post({ key: "s", do: "set", win: 75 }); { const c = o.cur.cards, n = (p) => c.filter((x) => x.par === p).length; ok(n("holo") === 2 && n("gold") === 1 && n("ref") + n("dog") === 2 && c.filter((x) => x.kind === "leg" && x.rare === "gold").length === 1, "2 holos, 1 gold, 2 refractors or Hot Dogs, 1 gold special: " + c.map((x) => (x.par || x.set) + " " + x.n).join(", ")); ok(c.every((x) => x.kind === "leg" || (x.club.st >= 6 && !/^(Unnamed|No\. )/.test(x.n))) && c.every((x) => x.kind !== "gift" && !["one", "hawt", "star", "glizzy"].includes(x.par) && x.mint > 5000), "no gift cards, 1 of 1s or Hawt Dogs, all numbered; named men from 6★ and up clubs"); }
const first = o.cur.cards.map(cid).sort().join(), id1 = o.cur.id; go(15); o = await get(); ok(o.cur.done && !o.cur.done.length, "nobody tapped: nobody wins"); once("unclaimed"); ok(!(await as("p1", { do: "tap", id: id1, i: 0 })).ok, "a closed pack can't be tapped"); go(1); await get(); o = await get(); ok(o.cur && o.cur.id !== id1 && o.cur.cards.map(cid).sort().join() === first, "the same cards come back 15 minutes later, nothing new is made");
// who may tap
let r = await post({ do: "tap", id: o.cur.id, i: 0 }); ok(!r.ok && !r.i, "no sign-in, no card"); ok(!(await post({ e: "p1@example.com", k: "wrong-key", do: "tap", id: o.cur.id, i: 0 })).ok, "a wrong sign-in is refused"); ok(/club/.test((await pick("noclub", 0)).error), "an email with no club is refused");
ok(o.cur.ends - o.cur.open === 75000, "Slip can make it shorter: 75 seconds"); clubsOf.noclub = ["31337"]; r = await as("noclub", { do: "me" }); ok(r.ok && r.mine.join() === "31337" && r.way === false, "a club added a moment ago counts right away"); clubsOf.noclub = [];
r = await pick("ann", 2); ok(r.ok && r.i === 2 && r.left === 3, "ann picks card 3"); r = await pick("ann", 4); ok(r.i === 4 && (await get()).cur.n.join() === "0,0,0,0,1,0", "and changes to card 5: one pick at a time"); ok(/one of your clubs/.test((await pick("annalt", 1)).error), "a second sign-in with the same club can't pick too");
ok((await pick("p1", 0, "home")).ok && (await pick("p2", 0, "home")).ok && !(await pick("p3", 1, "home")).ok, "two people at one address, not three"); ok(!(await pick("p5", 9)).ok && !(await pick("p5", -1)).ok && !(await pick("p5", "x")).ok, "only the 6 cards can be tapped"); ok(!JSON.stringify(await get()).includes("@") && !JSON.stringify(await get()).includes("home"), "no emails or addresses in the public feed");
// the rush: 70 people at once, the trade ledger down, then an answer lost
await Promise.all(Array.from({ length: 70 }, (_, i) => pick("p" + (i + 10), i % 3))); o = await get(); ok(o.cur.n.reduce((a, b) => a + b, 0) === 73, "70 taps at once, all counted: " + o.cur.n.join());
W.tradeDown = true; go(2); await Promise.all(Array.from({ length: 12 }, get)); o = await get(); ok(o.cur.done.length === 4 && new Set(o.cur.done.map((d) => d.i)).size === 4 && o.cur.done.every((d) => /^[0-9a-f]{12}$/.test(d.b)), "one winner per tapped card, drawn once however many are looking"); ok(inAll().length === 0 && [...G().keys()].filter((k) => k.startsWith("aw:")).length === 4, "binders can't be reached: the 4 cards wait"); once("waiting");
W.tradeDown = false; W.lost = 2; go(1); await get(); go(1); await get(); go(1); await get(); ok(inAll().length === 4 && ![...G().keys()].some((k) => k.startsWith("aw:")), "then they land, once each, even when an answer got lost"); once("delivered"); { const d = o.cur.done.find((x) => x.i === 4); ok(d.b === await bid("ann") && inB(d.b).length === 1, "ann has card 5 in the binder"); }
const me = await (await RELAY.fetch(new Request("https://r.test/trade?b=" + await bid("ann")), env, { waitUntil() {} })).json(); ok(me.in.length === 1 && !me.out.length, "the binder pages see it like a traded card");
ok((await RELAY.fetch(new Request("https://r.test/award", { method: "POST", body: JSON.stringify({ to: await bid("ann"), card: me.in[0] }) }), env, {})).status === 404 && (await RELAY.fetch(new Request("https://r.test/ripname"), env, {})).status === 404, "the give-a-card door can't be reached from the internet"); await new Promise((z) => setTimeout(z, 200));
ok(Object.keys(KVS).filter((k) => /^cards:reg:486:t:/.test(k)).length === 4, "the card record has a line for each");
// a won card can be traded on, and a new pack is topped up
go(12); await get(); o = await get(); ok(o.cur.cards.length === 6 && o.cur.cards.filter((c) => first.includes(cid(c))).length === 2, "next pack: the 2 leftovers plus 4 new ones");
// cap
await post({ key: "s", do: "set", every: 3 }); for (let k = 0; k < 6; k++) { await pick("ann", 0); go(4); await get(); await get(); go(1); await get(); } ok(inB(await bid("ann")).length === 3, "3 cards a person, then it's someone else's turn: " + ((await pick("ann", 0)).error || "")); go(13 * 60); await get(); go(1); await get(); await get(); ok((await pick("ann", 0)).ok, "and again 12 hours later");
// pause, bot down
r = await post({ key: "s", do: "set", off: true }); ok(r.ok && r.off && !r.cur && r.left >= 6, "paused: the open cards go back in the pile"); once("paused"); go(30); ok(!(await get()).cur, "nothing opens while paused"); ok(!(await post({ key: "s", do: "now" })).ok, "not even by hand"); await post({ key: "s", do: "set", off: false });
await post({ key: "s", do: "now" }); o = await get(); ok(o.cur && !o.cur.done, "Slip opens the next pack now"); for (const i of [0, 1, 2, 3, 4, 5]) await pick("p" + (30 + i), i); W.botDown = true; go(4); await get(); await get(); go(1); await get(); go(4); o = await get(); ok(o.ok, "the bot is down: the feed still answers"); W.botDown = false; go(1); await get(); go(1); await get(); await get(); ok((await get()).cur, "and packs go on when it's back"); once("after the bot came back");
// 🌭
const air = (b) => post(Object.assign({ air: "airkey" }, b)); ok(!(await post({ air: "nope", do: "dog", user: "Bob" })).ok, "only On Air can report a Hawt dog");
r = await as("p1", { do: "dogcode" }); const code = r.code; ok(/^[A-Z2-9]{5}$/.test(code) && (await as("p1", { do: "dogcode" })).code === code, "a signed-in owner gets a chat code, always the same one");
ok((await air({ do: "code", user: "Fan_1", code: "ZZZZZ" })).st === "bad", "a wrong code says so"); ok((await air({ do: "code", user: "Fan_1", code: code.toLowerCase() })).st === "none", "linked before buying: no card yet"); const had = inB(await bid("p1")).length; ok((await air({ do: "dog", user: "fan_1" })).st === "sent", "then buys a Hawt dog: the card is sent"); ok((await air({ do: "dog", user: "fan_1" })).st === "had", "a second Hawt dog: no second card");
{ const c = inB(await bid("p1")); ok(c.length === had + 1 && c.filter((x) => x.id === "SB-HS").length === 1, "one Hot Dog Shower card in the binder"); } ok((await air({ do: "dog", user: "fan_2" })).st === "code", "a buyer nobody knows is told to get a code"); ok((await air({ do: "code", user: "fan_2", code })).st === "had", "a second Twitch name can't fill the same binder twice");
const c2 = (await as("p2", { do: "dogcode" })).code; delete KVS["cards:party"]; go(1); ok((await air({ do: "dog", user: "fan_3" })).st === "off", "no gift when the party is over"); ok((await air({ do: "code", user: "fan_2", code: c2 })).st === "sent" && inB(await bid("p2")).some((x) => x.id === "SB-HS"), "but someone who bought during it can still collect"); ok((await as("p2", { do: "me" })).dog.got, "and the page says so");
{ const w = await Promise.all([1, 2, 3, 4].map(() => air({ do: "code", user: "fan_2", code: c2 }))); ok(w.every((x) => x.st === "had"), "asking 4 times at once gives nothing extra"); }
go(5); await get(); o = await get(); ok(!o.on && (!o.cur || o.cur.done), "party over: the last pack closed and no new one opens"); once("the end");
console.log(fails ? `\n${fails} FAILED` : "\nAll good."); process.exit(fails ? 1 : 0);

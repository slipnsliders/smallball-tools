// 📺 The Rip Break shelf: the real relay (sbsn-live/worker.js /shelf, /trade) talking to the real bot (discord-bot/worker.js, do:'onair')
// with fake storage and a clock we can move. Run from the repo root: node tools/shelf-test.mjs
import fs from "fs"; import os from "os"; import path from "path"; import { pathToFileURL } from "url";
const RT = Date.now; let skew = 0; Date.now = () => RT() + skew; const go = (min) => { skew += min * 60000; };
const BF = "discord-bot/.shelf-test.mjs", bot0 = fs.readFileSync("discord-bot/worker.js", "utf8"); fs.writeFileSync(BF, bot0.replace("const CARDS_ONAIR_ON = false", "const CARDS_ONAIR_ON = globalThis.__AIR_ON !== false && true"));   // the bot with its switch on
let BOT; try { BOT = (await import("../" + BF)).default; } finally { fs.unlinkSync(BF); }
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
const get = async () => (await RELAY.fetch(new Request("https://r.test/shelf"), env, { waitUntil() {} })).json();
const post = async (b, ip = "1.1.1.1") => (await RELAY.fetch(new Request("https://r.test/shelf", { method: "POST", headers: { "cf-connecting-ip": ip }, body: JSON.stringify(b) }), env, { waitUntil() {} })).json();
const as = (k, b, ip) => post(Object.assign({ e: k + "@example.com", k: "signkey-" + k }, b), ip || k);
const sha = async (t) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))).toString("hex"), bid = async (k) => (await sha("cards|" + k + "@example.com")).slice(0, 12);
const G = () => obj("shelf").M, T = () => obj("trade").M, inB = (b) => [...T()].filter(([k]) => k.startsWith("in:" + b + ":")).map(([, c]) => c);
const inAll = () => [...T().keys()].filter((k) => k.startsWith("in:")).map((k) => k.split(":")[2]), cid = (c) => c.mint + "-" + Date.parse(c.at).toString(36);

for (let i = 0; i < 80; i++) clubsOf["p" + i] = [String(20000 + i)]; clubsOf.noclub = []; clubsOf.p1b = ["20001", "9"];
const air = (b) => post(Object.assign({ air: "airkey" }, b)), tap = (k, m, ip) => as(k, { do: "tap", m }, ip), made = () => Object.entries(KVS).filter(([k]) => k.startsWith("cards:air:")).flatMap(([, v]) => JSON.parse(v).map(cid));
const where = () => [...inAll(), ...(G().get("back") || []).map(cid), ...(G().get("spots") || []).filter((x) => x && !x.got).map((x) => cid(x.card)), ...[...G()].filter(([k]) => k.startsWith("aw:")).map(([, a]) => cid(a.card))];
const once = (w) => { const L = where(), M = made(); ok(new Set(L).size === L.length && L.length === M.length && M.every((x) => L.includes(x)), `${w}: all ${M.length} cards made are in exactly one place`); };
let o = await get(), r; ok(o.ok && !o.cards.length && !made().length, "nothing on the shelf, and looking makes no cards");
ok(!(await post({ do: "rip" })).ok && !(await post({ air: "nope", do: "rip" })).ok && !made().length, "only On Air can rip a pack");
r = await air({ do: "rip" }); ok(r.st === "new" && r.cards.length === 6 && r.no === 1, "On Air rips the first pack: six cards"); const P1 = r.cards.map((x) => x.card);
ok(P1.every((c) => c.ed === "onair" && c.air && c.air.n) && new Set(P1.map((c) => c.air.n)).size === 6, "every card is an SBSN On Air card with its own number"); ok(P1[0].par === "gold" || P1[0].rare === "gold", "the first one is the chase card");
o = await get(); ok(!o.cards.length && o.soon && !JSON.stringify(o).includes(String(P1[0].mint) + ","), "viewers don't see it before the show opens it"); ok(!(await tap("p1", P1[0].mint)).ok, "and can't claim it either");
o = await air({ do: "open" }); o = await get(); ok(o.cards.length === 6 && o.left === 6, "the show opens the shelf"); once("open");
ok((await air({ do: "rip" })).st === "wait", "no second pack right away"); ok((await air({ do: "rip", force: 1 })).st === "full", "not even by hand while the shelf is full");
r = await post({ do: "tap", m: P1[1].mint }); ok(!r.ok, "no sign-in, no card"); ok(/club/.test((await tap("noclub", P1[1].mint)).error), "no club, no card");
r = await tap("p1", P1[1].mint); ok(r.ok && r.used && r.card.mint === P1[1].mint && inB(await bid("p1")).length === 1, "p1 claims a card and it's in the binder"); once("p1");
ok(/quicker/.test((await tap("p2", P1[1].mint)).error), "too late: somebody was quicker"); ok(/already claimed/.test((await tap("p1", P1[2].mint)).error) && /already claimed/.test((await tap("p1b", P1[2].mint)).error), "one claim per owner, a second sign-in with the same club too");
ok((await tap("p2", P1[2].mint, "10.0.0.7")).ok && (await tap("p3", P1[3].mint, "10.0.0.7")).ok && !(await tap("p4", P1[4].mint, "10.0.0.7")).ok, "two people at one address, not three");
o = await get(); ok(o.left === 3 && o.cards.filter((x) => x.got && x.got.who).length === 3 && !JSON.stringify(o).includes("@") && !JSON.stringify(o).includes("10.0.0.7") && !JSON.stringify(o).includes(await bid("p1")), "the feed says who claimed, with no emails, addresses or binders"); go(4); o = await get(); ok(o.cards.length === 3, "claimed cards leave the shelf after 3 minutes");
go(90); r = await air({ do: "rip" }); ok(r.st === "new" && r.no === 2 && r.cards.length === 6 && made().length === 9, "90 minutes later: three new cards fill the three empty spots"); ok(!r.cards.filter((x) => x.no === 2).some((x) => x.card.par === "gold"), "no second chase card the same day"); once("pack 2"); go(2); o = await get(); ok(o.cards.length === 6, "it opens by itself if On Air never says so");
ok((await tap("p1", P1[0].mint)).ok, "p1 may claim again after the next Rip Break");
// the rush, binders down, an answer lost
W.tradeDown = true; o = await get(); const M = o.cards.filter((x) => !x.got).map((x) => x.card.mint), RR = await Promise.all(Array.from({ length: 60 }, (_, i) => tap("p" + (i + 10), M[i % M.length]))); ok(RR.filter((x) => x.ok).length === M.length, "60 taps at once: every card has exactly one owner"); once("rush"); W.tradeDown = false; W.lost = 2; for (let i = 0; i < 4; i++) { go(1); await get(); } ok(![...G().keys()].some((k) => k.startsWith("aw:")), "binders back: all delivered"); once("delivered");
// two asks at once, bot down, cards nobody wants
go(90); const two = await Promise.all([air({ do: "rip" }), air({ do: "rip" })]); ok(two[0].no === 3 && two[1].no === 3 && G().get("spots").filter(Boolean).length === 6, "two asks at once make one pack"); once("pack 3");
go(25 * 60); o = await get(); ok(!o.cards.length, "after a day unclaimed cards leave the shelf"); W.botDown = true; r = await air({ do: "rip" }); ok(r.st === "busy", "the bot is down: says so"); W.botDown = false; r = await air({ do: "rip" }); ok(r.st === "new" && r.cards.length === 6, "and it works when it's back"); once("pack 4"); const n4 = made().length;
go(25 * 60); r = await air({ do: "rip" }); ok(r.st === "new" && r.cards.length === 6 && made().length === n4, "cards nobody claimed come round again, no new ones made"); once("pack 5");
await air({ do: "set", off: true }); go(2); ok(!(await get()).cards.length && (await air({ do: "rip", force: 1 })).st === "off" && /closed/.test((await tap("p70", r.cards[0].card.mint)).error), "switched off: nothing shown, nothing claimed"); await air({ do: "set", off: false }); ok((await get()).cards.length === 6, "and back on");
{ const st = await (await RELAY.fetch(new Request("https://r.test/trade?b=" + await bid("p1")), env, { waitUntil() {} })).json(); ok(st.in.length === 2, "the binder pages see them like traded cards"); }
{ const { default: B0 } = await import("../discord-bot/worker.js"); const q = await (await B0.fetch(new Request("https://smallball-bot/cards/trade", { method: "POST", body: JSON.stringify({ do: "onair", id: "zz" }) }), benv, { waitUntil() {} })).json(); console.log("   the bot's own switch right now: " + (q.ok ? "on" : q.error)); }
console.log(fails ? `\n${fails} FAILED` : "\nAll good."); process.exit(fails ? 1 : 0);

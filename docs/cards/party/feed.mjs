// 🃏 The Rip Party's data, shared by the SBSN party board (cards/party/), the Just Ripped side window and the 🃏 Party tab in
// the SBSN Live Companion: finished packs from the sbsn-live relay (/rips) and trades from the trade forum (/trade).
// demo = made-up packs from real clubs' cards, for rehearsals; nothing is sent or saved.
import { RANK, PRETTY } from "../card-view.mjs?v=9";
export const RELAY = "https://sbsn-live.bamafan425.workers.dev";
export const PARTY = { open: Infinity, end: Date.parse("2027-01-02T05:00:00Z") };   // open = when Slip pressed ▶ Start (cards/fixes/), Infinity until then; the Christmas Edition ends after New Year's Day
const get = (u, ms = 8000) => fetch(u, { signal: AbortSignal.timeout(ms) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
// 🎁 The Christmas ticket collection (cards/gifts/, Benton: "Announce the collection a bunch on rip party. Used now or to grow the game as
// new owners come in"): tickets that reached club 1552 inside the window, from the Prize Vault's own list (filled hourly).
export const GIFTS = { from: Date.parse("2026-12-23T19:15:00Z"), to: Date.parse("2026-12-25T17:00:00Z") };
// 🔥 SmallBall's own flash sale (its /shop answer, "DT Flash Sale"): a cheap day to buy a Deluxe Trainer and give it. Gone by itself when it ends.
export const SALE = { from: Date.parse("2026-12-23T23:11:00Z"), to: Date.parse("2026-12-24T23:11:00Z") };
export async function giftFeed(demo) {
  if (demo) return (await demo_()).gifts();
  const v = await get(new URL("../../vault/vault.json?t=" + Math.floor(Date.now() / 3e5), import.meta.url)); if (!v || !Array.isArray(v.tickets)) return null;
  return v.tickets.filter((t) => t.at >= GIFTS.from && t.at < GIFTS.to).map((t) => ({ id: String(t.id), who: t.owner || t.team || "A friend of SmallBall", what: t.label || "A ticket", at: t.at })).sort((a, b) => b.at - a.at);
}
// one line per giver, newest first: { who, n, what: "Quick Train: Pitching" or "3 tickets", at }
export const givers = (L) => { const m = new Map(); for (const t of L) { const g = m.get(t.who) || { who: t.who, n: 0, what: t.what, at: t.at }; g.n++; if (g.n > 1) g.what = g.n + " tickets"; m.set(t.who, g); } return [...m.values()]; };
// has Slip started the party? Asks the bot and sets PARTY.open; a failed look changes nothing
export async function partyGo() { const o = await get("https://smallball-bot.bamafan425.workers.dev/cards/party"); if (o && o.ok) { PARTY.open = o.on ? Math.min(o.at, Date.now()) : Infinity; if (o.end) PARTY.end = o.end; } return Date.now() >= PARTY.open && Date.now() < PARTY.end; }
export const send = (b) => fetch(RELAY + "/rips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach SBSN just now. Try again in a minute." }));
export const best = (m) => (m.kind === "gift" ? (m.g === "dt" ? 120 : m.g ? 85 : 80) : m.kind === "leg" ? 19 : 0) + (m.par === "star" ? 40 : m.par === "sweater" ? 14 : 0) + RANK(m);
export const isBig = (m) => !!m && (m.par === "hawt" || m.kind === "gift" || m.par === "one" || m.par === "glizzy" || !!m.one);
export const ago = (t, now) => { const m = Math.max(0, Math.floor((now - t) / 60000)); return m < 1 ? "just now" : m < 60 ? m + " min" : m < 1440 ? Math.floor(m / 60) + " hr" : Math.floor(m / 1440) + " d"; };
export const packName = (p) => p.src === "leg" ? "Legends pack" : p.src === "hill" ? "Hill pack" : p.src === "mini" ? "Tournament mini pack" : p.src === "turnin" ? "Turn-in pack" : p.no ? `Pack ${p.no} of 5` : "Christmas pack";
const isDT = (m) => m.kind === "gift" && m.g === "dt";   // 🏆 the Golden Deluxe Trainer: a gift, never a chance pull: no odds and no "still out there" anywhere
const KIND = (m) => isDT(m) ? "Golden Deluxe Trainer" : m.par === "hawt" ? "HAWT DOG" : m.par === "glizzy" ? "Super Hot Dog Refractor" : m.kind === "gift" ? (m.g === "park" ? "Stadium card" : m.g === "lefty" ? "Lefty Santa Small" : m.g ? m.n || "Gift card" : "Santa Small") : m.par === "one" || m.one ? "1 of 1" : m.par === "star" ? "Christmas Star" : m.par === "gold" ? "Gold " + (m.serial || "") + "/50" : m.par === "holo" ? "Holo" : m.par === "ref" ? "Refractor" : m.par === "dog" ? "Hot Dog" : m.par === "sweater" ? "Ugly Sweater" : m.kind === "leg" ? "Legend" : m.kind === "bat" ? "Cookies & Milk" : m.kind === "tour" ? "Tournament card" : "";
export const kindOf = KIND;
export const cardLine = (m) => { const k = KIND(m); return m.kind === "gift" ? k : m.kind === "bat" ? "Cookies & Milk" : m.kind === "tour" ? PRETTY(m).replace(/^🎟 /, "") : m.n + (k && (m.kind !== "leg" || m.par === "glizzy") ? " · " + k : ""); };
export const whyBig = (m) => isDT(m) ? `No. ${m.dtNo || "?"} of ${m.of || 3}, a Christmas gift from Slip, good for a real Deluxe Trainer` : m.par === "hawt" ? `No. ${m.hawtNo || "?"} of ${m.hawtOf || 12}, one of the rarest cards in the set` : m.g === "park" ? `No. ${m.parkNo || "?"} of ${m.of || 5}, good for a real SmallBall stadium item` : m.g === "lefty" ? `No. ${m.leftyNo || "?"} of ${m.of || 3}, a rarer Santa, good for a real Quick Train ticket` : m.kind === "gift" && m.g ? "A Christmas gift card" : m.kind === "gift" ? `No. ${m.santaNo || "?"} of ${m.of || 10}, good for a real Quick Train ticket` : m.par === "one" || m.one ? "The only one that will ever exist" : m.par === "star" ? "For ripping all five Christmas packs" : (m.club && m.club.n) || "";
// the other specials in a pack, in words: "Ugly Sweater, Hot Dog and 2 Refractors"
export function also(cards) {
  const c = {}; for (const m of cards) { const k = KIND(m); if (k) c[k] = (c[k] || 0) + 1; }
  const L = Object.entries(c).map(([k, n]) => (n > 1 ? n + " " + k + "s" : k)); return !L.length ? "" : L.length === 1 ? L[0] : L.slice(0, -1).join(", ") + " and " + L[L.length - 1];
}
export async function tradeFeed(demo) {
  if (demo) return (await demo_()).trade();
  const o = await get(RELAY + "/trade"); if (!o || !o.ok) return null;
  const nm = (id) => { const n = (o.names || {})[id]; return n && n !== "Collector" ? n : "A collector"; };
  return { off: !!o.off, up: (o.list || []).map((x) => ({ who: nm(x.who), card: x.c, x: x.x || "", at: x.at })), done: (o.done || []).map((x) => ({ a: nm(x.a), b: nm(x.b), give: x.give || [], get: x.get || [], at: x.at })).sort((x, y) => y.at - x.at) };
}
export async function ripFeed(demo) { if (demo) return (await demo_()).rips(); const o = await get(RELAY + "/rips"); return o && o.ok ? o : null; }
// 🎁 Up for grabs packs (Benton, Dec 24): a pack opens by itself on the party, signed-in owners tap one card each, a random draw picks each
// card's new owner. null = the relay doesn't have it (yet), and every page just leaves it out.
export async function grabFeed(demo) { if (demo) return (await demo_()).grabs(); const o = await get(RELAY + "/grabs"); return o && o.ok ? o : null; }
export const grabSend = async (b, demo) => (demo ? (await demo_()).grabTap(b) : fetch(RELAY + "/grabs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach SBSN just now. Try again." })));
export const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
let DEMO = null; const demo_ = () => (DEMO = DEMO || demoStart());
async function demoStart() {
  const root = new URL("../packs/486/", import.meta.url), P = (await Promise.all([1064, 1008, 654, 8897, 748, 90].map((t) => get(root + t + ".json")))).filter((x) => x && x.men && x.men.length > 5);
  const who = ["Sample Sam", "Sample Jo", "Sample Ray", "Sample Kit", "Sample Longname McGee"], S = { packs: [], big: [], show: [], n: 0, tot: { packs: 0, cards: 0, santa: 0, hawt: 0, one: 0, gold: 0, holo: 0, star: 0, people: 5 } }; let mint = 100, next = 0;
  const card = (p, i, x) => Object.assign({}, p.men[i % p.men.length], { club: p.club, ed: "xmas", mint: mint++, season: 486, at: new Date().toISOString() }, x);
  const slim = (m) => { const y = Object.assign({}, m); delete y.b; delete y.best; return y; };
  const make = (now) => {
    const p = P[S.n % P.length], k = S.n++, no = 1 + (k % 5), cs = Array.from({ length: 12 }, (_, i) => card(p, i, i === 3 ? { par: "sweater" } : i === 6 ? { par: "dog" } : i === 9 ? { par: "ref" } : {})); cs[0].par = "holo";
    if (k % 6 === 2) Object.assign(cs[1], { par: "one", one: 1 }); if (k % 6 === 4) cs[1] = { kind: "gift", id: "SQ-1", n: "Santa Small", santaNo: ++S.tot.santa, of: 10, club: p.club, mint: mint++, at: new Date().toISOString() }; if (k % 12 === 7) Object.assign(cs[1], { par: "hawt", hawtNo: ++S.tot.hawt, hawtOf: 12 }); if (k % 5 === 3) cs[2].par = "gold", (cs[2].serial = 12);
    const cards = cs.map(slim).sort((a, b) => best(b) - best(a)), x = { id: "demo" + k, at: now, src: k % 7 === 5 ? "leg" : "xmas", no, n: 12, club: { t: p.club.t, n: p.club.n }, cards, rx: { "🔥": k % 7, "😱": k % 3 }, who: who[k % who.length] };
    S.packs.unshift(x); S.packs.length = Math.min(12, S.packs.length); S.tot.packs++; S.tot.cards += 12; if (isBig(cards[0])) { S.big.unshift({ id: x.id, at: now, card: cards[0], who: x.who }); if (cards[0].par === "one") S.tot.one++; }
    if (k % 4 === 1) S.show.unshift({ id: "s" + k, at: now, line: k % 6, card: slim(card(p, 5, { par: "holo" })), who: who[(k + 2) % who.length] });
  };
  const t0 = Date.now(); for (let i = 0; i < 5; i++) make(t0 - (5 - i) * 60000);
  const LINES = ["Look what I pulled!", "Best card in my binder", "Not for trade. Ever.", "Make me an offer", "My favorite player", "Merry Christmas, SmallBall!"];
  // rehearsal of the Up for grabs packs: one opens after 12 seconds and stays open 2 minutes, a new one every 2 and a half
  const GS = { no: 0, cur: null, next: t0 + 12000, me: -1 }, grabCards = (k) => { const g = (j, x) => slim(card(P[(k + j) % P.length], k + j * 2, x)); return [g(0, { par: "holo" }), g(1, { par: "gold", serial: 7 + k }), g(2, { par: "ref" }), g(3, { par: "holo" }), g(4, { par: "dog" }), { kind: "leg", set: "SmallBall Lore", id: "LR-01", no: "LR-01", n: "Play Ball", when: "1999", line: "SmallBall Baseball launches on RealArcade.", rare: "gold", par: "", ed: "xmas", mint: mint++, season: 486, at: new Date().toISOString(), club: { t: 0, n: "SmallBall" } }]; };
  const grabs = () => {
    const now = Date.now(); if (now >= GS.next && (!GS.cur || GS.cur.done)) { GS.no++; GS.me = -1; GS.cur = { id: "demo-g" + GS.no, no: GS.no, at: now, open: now + 8000, ends: now + 128000, cards: grabCards(GS.no), n: [0, 0, 0, 0, 0, 0], done: null }; GS.next = now + 160000; }
    const C = GS.cur; if (C && !C.done) { if (now >= C.ends) C.done = [0, 1, 3, 5].filter((i) => C.n[i]).map((i) => ({ i, b: i === GS.me ? "me" : "x" + i, who: i === GS.me ? "You" : who[i % 5], of: C.n[i] })); else { const f = (now - C.at) / 128000; C.n = [5, 4, 0, 3, 0, 2].map((m, i) => Math.min(m, Math.floor(m * f * 1.6)) + (GS.me === i ? 1 : 0)); } }
    return { ok: true, now, on: true, off: false, every: 15, win: 840, cap: 3, next: GS.next, cur: C && now - C.ends < 180000 ? Object.assign({}, C) : null };
  };
  const grabTap = (b) => { if (b.do === "tap") GS.me = b.i; return { ok: true, me: "me", id: GS.cur ? GS.cur.id : "", i: GS.me, left: 3, clubs: 1, mine: ["8897"], way: false, code: "DEMO7", dog: { code: "", got: false } }; };
  return { grabs, grabTap, rips: () => { const now = Date.now(); if (now > next && !globalThis.__quiet) { if (next) make(now); next = now + 25000; } const v = globalThis.__vote ? { open: true, ends: now + 36e5, n: 14, opts: S.big.slice(0, 5).map((x, i) => Object.assign({ votes: 6 - i }, x)) } : null; return { ok: true, now, packs: S.packs.slice(), big: S.big.slice(0, 12), show: S.show.slice(0, 8), lines: LINES, tot: Object.assign({}, S.tot), vote: v }; },
    gifts: () => { const now = Date.now(), W = ["Quick Train: Pitching", "Quick Train: Batting", "Stadium: Sample Park", "Quick Train: Running"]; return Array.from({ length: Math.min(9, 3 + Math.floor((now - t0) / 60000)) }, (_, i) => ({ id: "g" + i, who: who[(i * 2) % 5], what: W[i % 4], at: t0 - 6e5 + i * 6e4 })).reverse(); },
    trade: () => { const now = Date.now(), c = (i, j, x) => slim(card(P[i % P.length], j, x)); return { off: false, up: Array.from({ length: 14 }, (_, i) => ({ who: who[i % 5], card: c(i, i, i % 3 ? {} : { par: "holo" }), x: i % 2 ? "" : "any Christmas Star", at: now - 360000 - i * 9e5 })), done: [{ a: who[1], b: who[2], give: [c(1, 1, { par: "holo" })], get: [c(2, 2, { par: "gold", serial: 12 })], at: now - 120000 }] }; } };
}

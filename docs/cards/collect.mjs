// 🎯 Collections (Benton, Dec 24, 2026: "Make the goal to complete sets and collections. Organize our current setup to fit that and let
// people track what they wanna collect/have collected"). One place that says what every collection is and how far along a binder is, for
// the collections page (collections/), the front door and the end of a pack (open/):
//   team:<club>   every man on a club's roster (Career, tournament and wrapped elf cards don't count as having him), and inside it
//                 every look of every man (plain + the 🎭 variants his numbers allow, same rules as cardsVary in discord-bot/worker.js)
//   set:<id>      a checklist from sets.json. Only cards some pack can deal count toward the total; the rest are bonus cards
//   looks         one card in each look and shine, any men
// Which ones an owner follows is saved in their binder (bot do:'track'), so it's the same on every device.
import { VARS, PAR } from "./card-view.mjs?v=15";
import { tradeId } from "./trades.mjs?v=4";
const BOT = "https://smallball-bot.bamafan425.workers.dev", HERE = (f) => new URL(f, import.meta.url), SEASON = 486;
const get = (f) => fetch(HERE(f), { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const isMan = (c) => !!c && !c.kind && !c.car && !c.tf && !!c.id;
export const setKey = (c) => String(c.no || c.id || "");
const SHINES = ["ref", "gold", "holo", "dog"];   // the shines luck can bring anyone; 1 of 1s, Stars and HAWT DOGs are too few to ask for

// can a pack deal this checklist card? (change it with ways() in want.mjs)
const inPacks = (c, set, titles) => (set.id === "duo" ? false : set.id === "champs" ? titles[c.club] >= 3 : set.id === "today" ? (c.tags || []).concat(c.tag || "").some((t) => /Hill King/.test(t)) : c.no !== "SB-HS");
// every look a man can come in: "" = the plain card
export const looksOf = (m, r) => [""].concat(Object.keys(VARS).filter((v) => (v === "best" ? m.best : v === "worst" ? m.wg : v === "five" ? m.l5 : v === "mile" ? r && r.cr && r.cr.games >= 50 : true)));

let SETS = null, INDEX = null; const PACKS = {};
export const sets = () => (SETS = SETS || get("sets.json").then((d) => (d ? d.sets : ((SETS = null), []))));
export const clubsIndex = () => (INDEX = INDEX || get(`packs/${SEASON}/index.json`).then((d) => (d ? d.c.map(([t, n, st, men]) => ({ t: String(t), n, st, men })) : ((INDEX = null), []))));
export const pack = (t) => (PACKS[t] = PACKS[t] || get(`packs/${SEASON}/${t}.json`).then((d) => d || ((PACKS[t] = null), null)));

export function team(P, cards) {
  const t = String(P.club.t), by = {}; for (const c of cards) if (isMan(c)) (by[c.id] = by[c.id] || []).push(c);
  const items = (P.men || []).map((m) => { const L = by[m.id] || [], looks = looksOf(m, (P.roster || []).find((r) => String(r.id) === String(m.id))), have = new Set(L.map((c) => c.va || "")); return { key: "m:" + t + ":" + m.id, card: Object.assign({}, m, { b: undefined, par: "", club: P.club }), got: L, looks: looks.map((v) => ({ v, on: have.has(v) })) }; });
  const all = items.flatMap((x) => x.looks);
  return done({ id: "team:" + t, kind: "team", t, icon: "👕", name: P.club.n, sub: "Every man on the team", items, deep: { have: all.filter((x) => x.on).length, total: all.length } });
}
export function set(S, cards) {
  const by = {}, titles = {}; for (const c of cards) if (c && c.kind && c.kind !== "wrap") (by[setKey(c)] = by[setKey(c)] || []).push(c);
  if (S.id === "champs") for (const c of S.cards) titles[c.club] = (titles[c.club] || 0) + 1;
  return done({ id: "set:" + S.id, kind: "set", set: S, icon: S.icon || "🃏", name: S.name, sub: S.note, grows: S.id === "feedback" || S.id === "classics", items: S.cards.map((c) => ({ key: setKey(c), raw: c, got: by[setKey(c)] || [], bonus: !inPacks(c, S, titles) })) });
}
export function looks(cards) {
  const men = cards.filter(isMan), one = (key, name, icon, f) => ({ key, name, icon, got: men.filter(f) });
  return done({ id: "looks", kind: "looks", icon: "🌈", name: "One of every look", sub: "Any man counts. Get one card in each look and each shine.", items: Object.entries(VARS).map(([v, x]) => Object.assign(one(v, x[1], x[0], (c) => c.va === v), { about: x[2] })).concat(SHINES.map((p) => Object.assign(one(p, PAR[p].replace(/^\W+/u, ""), "✨", (c) => c.par === p), { about: "Shiny cards come up by luck" }))) });
}
function done(c) { const need = c.items.filter((x) => !x.bonus); c.total = need.length; c.have = need.filter((x) => x.got.length).length; c.extra = c.items.filter((x) => x.bonus && x.got.length).length; c.left = c.total - c.have; c.full = c.total > 0 && !c.left; c.part = c.total ? c.have / c.total : 0; return c; }

// every collection for a binder. clubs = the clubs to show (yours, the ones you follow); anything that can't be read is left out
export async function build(cards, clubs) {
  const [S, P] = await Promise.all([sets(), Promise.all([...new Set((clubs || []).map(String))].map(pack))]);
  return P.filter((p) => p && (p.men || []).length).map((p) => team(p, cards)).concat(S.filter((s) => s.id !== "duo").map((s) => set(s, cards)), looks(cards));
}
export const goalClubs = (goals) => (goals || []).filter((g) => /^team:/.test(g)).map((g) => g.slice(5));
// the ones to talk about first: what you follow, else the closest to done that you've started
export const top = (L, goals, n = 3) => { const G = new Set(goals || []), order = (a, b) => b.part - a.part || a.left - b.left, f = L.filter((c) => G.has(c.id) && !c.full).sort(order); return (f.length ? f : L.filter((c) => c.have && !c.full && c.id !== "looks").sort(order)).slice(0, n); };
// what a pack moved: collections with a card that wasn't there before it
export const gained = (L, given) => { const N = new Set(given.map(tradeId)); return L.map((c) => ({ c, n: c.items.filter((x) => !x.bonus && x.got.length && x.got.every((g) => N.has(tradeId(g)))).length })).filter((x) => x.n).sort((a, b) => b.c.part - a.c.part); };
export const follow = (me, goal, on) => fetch(BOT + "/cards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "track", email: me.e, k: me.k, goal, on: on ? 1 : 0 }), signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);

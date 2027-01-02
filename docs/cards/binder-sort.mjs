// 📒 How a binder is put in order (Benton, Dec 27, 2026: "Binder should be unlimited and arranged in a way that make senses. Group same
// player cards together", "Rotates through the different ones. Hits up front obviously"). Your teams come first, then the other teams A to Z,
// then the special sets. Inside a team the men with a hit (a shiny card) come first, the best hit leading, then everybody else by position.
// Every card of one man sits together, his best one on top. In a set the shiny ones lead too, then it goes by number. Used by My binder on cards/open/.
// Test: node tools/binder-sort-test.mjs
const POS = ["P", "SP", "RP", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "OF", "DH"];
const posNo = (p) => { const i = POS.indexOf(String(p || "").toUpperCase()); return i < 0 ? POS.length : i; };
const az = (a, b) => String(a || "").localeCompare(String(b || ""), "en", { numeric: true, sensitivity: "base" });
export const isMan = (c) => !c.kind || c.kind === "wrap";
export const teamOf = (c) => String((c.club || {}).t || 0);
// the same man (or the same special card) has the same key, whatever look, shine or pack the card came in
export const cardKey = (c) => (c.kind ? "s:" + c.kind + ":" + (c.no || c.id || c.mint) : "m:" + c.id);
// cards → [{ key, cards }], the best card first in each (rank = how good a card is; same rank: the newest)
export function stacks(cards, rank) {
  const M = new Map(); for (const c of cards) { const k = cardKey(c); if (!M.has(k)) M.set(k, { key: k, cards: [] }); M.get(k).cards.push(c); }
  for (const s of M.values()) s.cards.sort((a, b) => rank(b) - rank(a) || (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
  return [...M.values()];
}
export const byPos = (a, b) => posNo(a.pos) - posNo(b.pos) || az(a.n, b.n) || az(a.id, b.id);
export const isHit = (c) => !!(c && (c.par || c.one));
export const hitsFirst = (rank, then) => (a, b) => isHit(b) - isHit(a) || (isHit(a) ? rank(b) - rank(a) : 0) || then(a, b);
const men = (cards, rank) => stacks(cards, rank).sort((a, b) => hitsFirst(rank, byPos)(a.cards[0], b.cards[0]));
// one part per team or set: [{ id, label, own, stacks }]. clubs = your own club numbers in your order, name(t) = a club's name
export function sections(cards, { clubs = [], name, rank }) {
  const own = clubs.map(String), T = new Map(), S = new Map(), out = [];
  for (const c of cards) { const M = isMan(c) ? T : S, k = isMan(c) ? teamOf(c) : c.set || "More cards"; if (!M.has(k)) M.set(k, []); M.get(k).push(c); }
  const nm = (t) => (T.get(t).find((c) => c.club && c.club.n) || { club: {} }).club.n || (name && name(t)) || "Team " + t;
  for (const t of own) if (T.has(t)) out.push({ id: "t" + t, label: (name && name(t)) || nm(t), own: 1, stacks: men(T.get(t), rank) });
  for (const [t, n] of [...T.keys()].filter((t) => !own.includes(t)).map((t) => [t, nm(t)]).sort((a, b) => az(a[1], b[1]) || az(a[0], b[0]))) out.push({ id: "t" + t, label: n, own: 0, stacks: men(T.get(t), rank) });
  for (const k of [...S.keys()].sort((a, b) => (a === "More cards") - (b === "More cards") || az(a, b))) out.push({ id: "s" + k, label: k, set: 1, own: 0, stacks: stacks(S.get(k), rank).sort((a, b) => hitsFirst(rank, (x, y) => az(x.no || x.id, y.no || y.id))(a.cards[0], b.cards[0])) });
  return out;
}
// 🔎 does a card match what was typed: his name, team, position, set, card number or serial
export const finds = (c, q) => { const t = [c.n, c.pos, c.set, c.no, c.mint ? "#" + c.mint : "", (c.club || {}).n, c.tag].join(" ").toLowerCase(); return String(q || "").toLowerCase().split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };

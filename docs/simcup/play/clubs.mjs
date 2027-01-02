// 🎲 Try a game: who plays. Real clubs come from public box scores (docs/realstats/all/: clubs, names, lineups, ratings), the showcase clubs are made up.
// Nobody's SmallBall skills are here or anywhere on this page. Legs and a catcher's arm aren't in box scores, so they start as a guess from his
// position (marked as one on the page) and the viewer can slide them to what he knows.
import { clamp, many } from "./sim.mjs?v=2";
export const STD = { steal: "go", bunt: "std", ph: "late", pr: "late", pen: "off", field: "auto", ibb: "late", hand: "on", hr: "std" };
const LEGS = [5, 3, 2, 3, 6, 4, 6, 5, 7, 5], hash = (n) => { let h = Math.imul(n ^ 0x5bd1e995, 2654435761) >>> 0; h ^= h >>> 15; return h >>> 0; };
// sk: his skin (0 to 3) as SmallBall has it (docs/realstats/all/skins.json, scripts/skins.mjs); until we have it, or for made-up men, an even mix by his number. Never from his name.
export const mixed = (id) => (Math.imul(id, 2654435761) >>> 9) % 4;
export function man(id, n, pos, r, L = 0, x = {}) { const g = +r[3]; return { id, sk: mixed(id), n, pos, c: +r[0], p: +r[1], a: pos === 1 || !pos ? +r[2] : 1, g, s: clamp(LEGS[pos] + hash(id) % 4 - 1, 0, 9), t: Math.round(2.5 + g / 2), L: L ? 1 : 0, R: pos === 1 && L ? 1 : 0, ...x }; }
export const sandlot = () => ({ t: 0, n: "The Sandlot Nine", o: "", hat: 249, uni: 56, s10: 58, men: [["Pip", 8, "6455"], ["Marlow", 4, "7356"], ["Tuck", 7, "6655"], ["Boomer", 3, "4954"], ["Sully", 5, "5755"], ["Ozzie", 6, "6358"], ["Reed", 9, "5564"], ["Moose", 2, "4665"], ["Lefty Lou", 1, "3256"]].map(([n, pos, r], i) => man(-1 - i, n, pos, r, n === "Lefty Lou" || n === "Tuck")), bench: [man(-10, "Big Walt", 0, "6713", 1, { s: 2 }), man(-11, "Skeets", 0, "3165", 0, { s: 9 }), man(-12, "Doc Finch", 0, "2175", 0)] });
// a real club's nine, and three for the bench: its own men when it's signed up for the Sim Cup, or stand-ins
export function real(F, t) {
  const c = F.clubs[t], L = F.line[t]; if (!c || !L) return null; const k = F.col[t] || [249, 56], who = (id, pos) => man(id, F.name.get(id) || "Player", pos, F.rate[id] || "5555", F.left.has(id), (F.skin || {})[id] != null ? { sk: F.skin[id] } : {});
  const men = L.slice(1).map((id, i) => who(id, +L[0][i])), avg = Math.round(men.reduce((a, m) => a + m.c, 0) / 9), in9 = new Set(L.slice(1)), own = ((F.men || {})[t] || []).filter((m) => !in9.has(m[0])).slice(0, 3).map((m) => ({ ...who(m[0], 0), n: F.tidy(m[1]) || "Bench man" }));
  const fill = [man(-21, "Bench bat", 0, `${clamp(avg + 2, 3, 9)}${clamp(avg + 1, 3, 9)}13`, 1, { s: 4, x: 1 }), man(-22, "Bullpen arm", 0, "2155", 0, { s: 8, x: 1 }), man(-23, "Closer", 0, "2165", 1, { s: 5, R: 1, x: 1 })];
  return { t: +t, n: F.tidy(c[0]) || "Club " + t, o: c[1] || "", s10: c[3], hat: k[0], uni: k[1], men, bench: own.length === 3 ? own : fill };
}
export const stars = (c) => (c.s10 == null ? "" : ((c.s10 + 9) / 10).toFixed(1) + "★");

// The showcase clubs. off = how they differ from your own nine (contact, power, glove), so it's a fair game whatever club you bring
export const SHOWS = [
  { k: "steals", t: "Steals", h: "A track meet", n: "The Pickpockets", hat: 0, uni: 7, d: "Everybody runs, and their catcher can’t throw. Watch the bases.", see: ["sbt"], plan: { steal: "go", bunt: "hit", pr: "late" }, off: [1, -2, 0], legs: 9, C: { t: 0, g: 3 }, P: { h: 0 }, men: ["Slippery Sid", "Quick Nick", "Dodger Dawkins", "Lightfoot Lee", "Zip Zamora", "Swift Eddie", "Artful Art", "Noodle Arm Norm", "Slow-Mo Joe", "Blur", "Fingers", "Gus Getaway"] },
  { k: "hbp", t: "Hit batters", h: "Watch your ribs", n: "The Wild Things", hat: 10, uni: 50, d: "Their pitchers have no idea where it’s going. Expect bruises, walks and wild pitches.", see: ["hbp", "wp"], plan: { pen: "quick", steal: "pick" }, off: [0, 1, -1], legs: 5, C: { g: 2, t: 4 }, P: { w: 8 }, men: ["Ducky Dunn", "Bonker Bill", "Stan Backwards", "Bruiser Bo", "Hector Helmet", "Ow Owens", "Rib Roast Ray", "Backstop Bob", "Wild Wes", "Plunk Planck", "Haywire Hank", "Lou Scannon"] },
  { k: "bunts", t: "Bunts", h: "Small ball", n: "The Bunt Cakes", hat: 212, uni: 210, d: "Bunt him over, bring him in. They pull the infield in to stop you doing the same.", see: ["bunt"], plan: { bunt: "small", field: "in", steal: "pick", pen: "close" }, off: [1, -3, 2], legs: 7, C: { t: 6 }, P: {}, men: ["Crumbs Cooper", "Sugar Shane", "Muffin Murphy", "Icing Ike", "Batter Brown", "Flour Flowers", "Sprinkles", "Pan Pannell", "Yeasty Yates", "Dusty Rolls", "Butters", "Baker Banks"] },
  { k: "bench", t: "Bullpen and bench", h: "A chess match", n: "The Grandmasters", hat: 0, uni: 0, d: "New arms from the 6th, pinch hitters, free passes. Every late inning is a decision.", see: ["pen", "ph", "ibb"], plan: { pen: "quick", ibb: "more", ph: "late", pr: "late" }, off: [0, 0, 1], legs: 5, C: { t: 7 }, P: { a: -1 }, arms: 8, men: ["Rook Rollins", "Bishop Banks", "Castle Casey", "King Kowalski", "Queenie Quinn", "Knight Nichols", "Gambit Gray", "Pawn Pearson", "Check Chester", "Mate Mathis", "Endgame Eli", "Stale Nate"] },
  { k: "power", t: "Big bats", h: "Swing away", n: "The Boomtown Bashers", hat: 245, uni: 250, d: "Nobody runs, nobody bunts, everybody swings. Do you pitch to them or walk them?", see: ["hr", "ibb"], plan: { steal: "no", bunt: "no", ibb: "no", field: "norm", hr: "no" }, off: [-1, 3, -1], mix: 1, legs: 2, C: { t: 5 }, P: {}, men: ["Lead Pipe Lenny", "Crusher Cruz", "Tank Tanner", "Moonshot Mike", "Dynamite Dan", "Thumper Tripp", "Big Lumber", "Wallop Wally", "Gopher Gil", "Haymaker", "Boom Boom Bates", "Kaboom Kelly"] },
];
const ORDER = [8, 4, 7, 3, 5, 9, 6, 2, 1];
export function showcase(k, me) {
  const S = SHOWS.find((x) => x.k === k), nine = me.men.filter((m) => m.pos !== 1), avg = (f) => nine.reduce((a, m) => a + m[f], 0) / nine.length, P = me.men.find((m) => m.pos === 1), d = (v, o, i) => clamp(Math.round(v + o + [1, 0, 1, 1, 0, 0, -1, -1][i % 8]), 0, 9), id = -100 - SHOWS.indexOf(S) * 20;
  const mk = (i, pos) => { const a = clamp(Math.round(P.a + (pos ? S.P.a || 0 : 0)), 2, 9); return { id: id - i, sk: mixed(id - i), n: S.men[i], pos, c: pos === 1 ? 2 : d(avg("c"), S.off[0] + (S.mix ? [1, -1][i % 2] : 0), i), p: pos === 1 ? 1 : d(avg("p"), S.off[1] + (S.mix ? [2, -3][i % 2] : 0), i), a: pos === 1 ? a : pos ? 1 : clamp(S.arms || a, 3, 9), g: d(avg("g"), S.off[2], i + 3), s: clamp(S.legs + [0, 0, -1, -2, 0, -1, 0, -3, -4][i % 9], 0, 9), t: 5, L: i % 3 === 1 ? 1 : 0, R: 0, ...(pos === 2 ? S.C : {}), ...(pos === 1 || !pos ? { w: S.P.w, h: S.P.h } : {}), ...(!pos && i === 9 ? { c: d(avg("c"), 2, 1), p: d(avg("p"), 1, 1), a: 1 } : !pos ? { c: 2, p: 2, s: i === 10 ? 8 : 5 } : {}) }; };
  return { t: 0, k, n: S.n, o: "", made: 1, s10: me.s10, hat: S.hat, uni: S.uni, men: ORDER.map((p, i) => mk(i, p)), bench: [9, 10, 11].map((i) => mk(i, 0)), plan: { ...STD, ...S.plan }, adj: 0 };
}
// make a showcase club as good as yours: nudge it until each side wins about half with everybody on standard calls
// (a few games while it's far off, more as it closes in, so a phone isn't kept waiting; the same two clubs always get the same answer)
const was = new Map();
export function level(me, foe) {
  const key = JSON.stringify([me.men, me.bench, me.adj, foe.men, foe.plan]); if (was.has(key)) { foe.adj = was.get(key); return foe; }
  let lo = -6, hi = 6; const p = [[{ at: 0, c: foe.plan }], [{ at: 0, c: STD }]];
  for (const games of [60, 80, 120, 200, 300, 300]) { foe.adj = (lo + hi) / 2; const o = many({ clubs: [foe, me], plans: p, games }); if ((o.w + o.tie / 2) / o.g > 0.5) lo = foe.adj; else hi = foe.adj; }
  foe.adj = Math.round((lo + hi) * 10) / 20; was.set(key, foe.adj); return foe;
}
// two real clubs: the better one, by stars, gets a little more than its box scores already say
export const edge = (me, foe) => { const d = clamp(((foe.s10 ?? me.s10 ?? 50) - (me.s10 ?? foe.s10 ?? 50)) / 10 * 0.5, -2.5, 2.5); return { ...foe, adj: Math.round(d * 10) / 10 }; };

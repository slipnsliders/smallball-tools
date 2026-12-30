// 📺 The daily show on Plays to watch (Benton, Dec 29, 2026: "like sports center/webgems/everything, highlight the drama score,
// give stat lines and box scores"). Works out, from Real Stats' game files only: the game of the day, the day's best stat lines,
// the wildest games and a few numbers, for the 24 hours up to the newest finished game. Used by scripts/plays.mjs. Facts only;
// never skills, mood or fit. Player rows in the files: [id, name, pos, left, ab, h, 2b, 3b, hr, bb, k, rbi, po, a, e, dp, ip].
import { drama, upsetOf } from "../docs/realstats/stats.mjs"; import { cleanName, clubName, manName } from "./plays-words.mjs";
const other = (s) => (s === "a" ? "h" : "a"), sum = (b, i) => b.reduce((t, x) => t + (x[i] || 0), 0), plural = (n, w) => (n === 1 ? w : `${n} ${w}`);
const okMan = (n) => cleanName(n) && manName(n).length > 1;
const okGame = (g) => cleanName(g.a.n, g.h.n, clubName(g.a.n), clubName(g.h.n)) && clubName(g.a.n).length > 1 && clubName(g.h.n).length > 1;

// a box score for the page; a name that isn't fit to say on camera shows as his position
export const compact = (g) => { const side = (x) => ({ n: clubName(x.n), s: x.s10 ? x.s10 / 10 : x.s || 0, r: x.r, ln: x.ln, b: x.b.map((m) => [okMan(m[1]) ? manName(m[1]) : m[2], m[2], ...m.slice(4, 12), m[16] || 0]) }); return { at: g.at, a: side(g.a), h: side(g.h) }; };

export const batLine = (m) => [`${m[5]} for ${m[4]}`, m[8] && plural(m[8], m[8] === 1 ? "homer" : "homers"), m[7] && plural(m[7], m[7] === 1 ? "triple" : "triples"), m[6] && plural(m[6], m[6] === 1 ? "double" : "doubles"), m[11] && `${m[11]} RBI`].filter(Boolean).join(", ");

export function buildShow(all, plays = []) {
  const done = all.filter((g) => g.a && g.h && g.a.b && g.h.b && g.a.ln && g.h.ln), last = done.reduce((t, g) => (g.at > t ? g.at : t), ""); if (!last) return { v: 1, at: "", ids: [] };
  const from = new Date(Date.parse(last) - 864e5).toISOString(), day = done.filter((g) => g.at > from), fair = day.filter((g) => g.gm !== false && g.k !== "exhibition"), play = (id) => { const g = plays.find((x) => x.g === id && x.p.length); return g ? g.p[0].id : ""; };
  const scored = day.filter(okGame).map((g) => ({ g, d: drama(g) })).filter((x) => x.d).sort((x, y) => y.d.pts - x.d.pts || y.g.a.r + y.g.h.r - x.g.a.r - x.g.h.r);
  const card = ({ g, d }) => ({ g: g.id, tm: [clubName(g.a.n), clubName(g.h.n)], r: [g.a.r, g.h.r], h: [sum(g.a.b, 5), sum(g.h.b, 5)], e: [sum(g.a.b, 14), sum(g.h.b, 14)], ln: [g.a.ln, g.h.ln], inn: d.inn, drama: d.pts, why: d.tags, play: play(g.id) });
  // stat lines: fair games only, so nobody pads his numbers against a much weaker club
  const bats = [], arms = [];
  for (const g of fair) if (okGame(g)) for (const s of ["a", "h"]) { const me = g[s], op = g[other(s)]; for (const m of me.b) { if (!okMan(m[1])) continue;
    const base = { g: g.id, n: manName(m[1]), c: clubName(me.n), o: clubName(op.n), w: me.r > op.r, sc: `${me.r}–${op.r}`, play: play(g.id) };
    bats.push({ v: m[5] + m[6] + 2 * m[7] + 3 * m[8] + 0.7 * m[11] - 0.3 * (m[4] - m[5]), ...base, x: batLine(m) });
    if (m[2] === "P" && m[16] >= 9) { const ha = sum(op.b, 5), k = sum(op.b, 10), bb = sum(op.b, 9); arms.push({ v: m[16] * 2 + k - op.r * 4 - ha * 1.5 - bb, ...base, x: [`${m[16]} innings`, `${ha} ${ha === 1 ? "hit" : "hits"}`, `${op.r} ${op.r === 1 ? "run" : "runs"}`, `${k} strikeouts`].join(", "), tag: ha === 0 ? (bb === 0 && sum(op.b, 14) >= 0 && sum(me.b, 14) === 0 ? "Perfect game" : "No-hitter") : op.r === 0 ? "Shutout" : "" }); } } }
  const best = (L) => { const seen = {}, out = []; for (const x of L.sort((p, q) => q.v - p.v)) { if (seen[x.n + x.c] || (seen[x.c] || 0) >= 2) continue; seen[x.n + x.c] = 1; seen[x.c] = (seen[x.c] || 0) + 1; const { v, ...y } = x; out.push(y); if (out.length >= 5) break; } return out; };
  // numbers
  const named = scored.map((x) => x.g), max = (f) => named.reduce((t, g) => (f(g) > (t ? f(t) : -1) ? g : t), null), title = (g) => `${clubName(g.a.n)} at ${clubName(g.h.n)}`, num = [];
  const downOf = (x) => Number((/Came back from (\d+)/.exec(x.d.tags.join("|")) || [])[1] || 0), cb = scored.slice().sort((x, y) => downOf(y) - downOf(x))[0], long = max((g) => Math.max(g.a.ln.length, g.h.ln.length)), hit = max((g) => g.a.r + g.h.r);
  num.push({ v: day.length, t: "games played", d: `${day.reduce((t, g) => t + sum(g.a.b, 8) + sum(g.h.b, 8), 0).toLocaleString("en-US")} homers hit` });
  if (cb && downOf(cb)) num.push({ v: downOf(cb), t: "biggest comeback, in runs", d: clubName((cb.g.h.r > cb.g.a.r ? cb.g.h : cb.g.a).n), g: cb.g.id });
  if (long) num.push({ v: Math.max(long.a.ln.length, long.h.ln.length), t: "innings in the longest game", d: title(long), g: long.id });
  if (hit) num.push({ v: hit.a.r + hit.h.r, t: "runs in the wildest slugfest", d: title(hit), g: hit.id });
  const up = named.map((g) => ({ g, u: upsetOf(g) })).filter((x) => x.u && x.u.up).sort((x, y) => y.u.gap - x.u.gap)[0];
  if (up) num.push({ v: (up.u.gap / 10).toFixed(1) + "★", t: "biggest upset, by star gap", d: `${clubName(up.g[up.u.dog].n)} beat ${clubName(up.g[other(up.u.dog)].n)}`, g: up.g.id });
  const top = scored[0] ? card(scored[0]) : null, games = scored.slice(1, 9).map(card);
  if (top) { const g = scored[0].g; top.stars = ["a", "h"].flatMap((s) => g[s].b.filter((m) => okMan(m[1])).map((m) => ({ v: m[5] + m[6] + 2 * m[7] + 3 * m[8] + 0.7 * m[11], n: manName(m[1]), c: clubName(g[s].n), x: batLine(m) }))).sort((p, q) => q.v - p.v).slice(0, 3).map(({ v, ...x }) => x); }
  const hitters = best(bats), pitchers = best(arms);
  return { v: 1, at: last, from, top, games, bats: hitters, arms: pitchers, num, ids: [...new Set([top, ...games, ...hitters, ...pitchers, ...num].filter((x) => x && x.g).map((x) => x.g))] };
}

// ⚽📊 Soccer Real Stats: the sums shared by the robot (scripts/soccer-stats.mjs) and the page (app.mjs).
// A man's match row: [man, name, spot (0 = keeper), goals, assists, shots, on goal, passes, completed, balls won, saves, goals let in]
export const ROW = ["id", "n", "spot", "g", "a", "sh", "sog", "pa", "cp", "w", "sv", "ga"];
// A man's season row
export const TOT = ["mp", "g", "a", "sh", "sog", "pa", "cp", "w", "sv", "ga", "cs", "gk", "wa"];   // cs = clean sheets in goal, gk = matches in goal, wa = wins added
export const GAME = 600, ADDED = 12;   // a match is ten minutes on the clock (two halves of 300 s) plus a little added time

// Win chance from the score and the clock only, as if both clubs were equal: each scores at the season's average rate. Nothing about the men.
export function chance(diff, ms, rate) {
  const left = Math.max(ADDED, GAME + ADDED - ms / 1000), L = rate * left / GAME, P = [Math.exp(-L)];
  for (let k = 1; k < 16; k++) P[k] = P[k - 1] * L / k;
  let h = 0, d = 0, a = 0;
  P.forEach((x, i) => P.forEach((y, j) => { const e = diff + i - j; if (e > 0) h += x * y; else if (e < 0) a += x * y; else d += x * y; }));
  const s = h + d + a; return { h: h / s, d: d / s, a: a / s };
}
const worth = (c) => c.h + c.d / 2;   // a draw is half a win
// goals: [[ms, side 0 home 1 away, scorer or null, helper or null], ...] → each with the chance before and after, and what it was worth to the side that scored
export function story(goals, rate) {
  let diff = 0;
  return goals.map(([ms, side, man, help]) => { const before = chance(diff, ms, rate); diff += side ? -1 : 1; const after = chance(diff, ms, rate); return { ms, side, man, help, before, after, add: Math.abs(worth(after) - worth(before)) }; });
}
export const swing = (goals, rate) => Math.round(story(goals, rate).reduce((t, g) => t + g.add, 0) * 100) / 100;
export const clock = (ms) => `${Math.floor(ms / 6e4)}:${String(Math.floor(ms / 1e3) % 60).padStart(2, "0")}`;

// Every match of a season → what the page opens with, and each club's own match rows
export function build(season, days, info) {
  const all = Object.entries(days).flatMap(([day, l]) => l.map((m) => ({ ...m, day }))).sort((x, y) => Date.parse(x.at) - Date.parse(y.at) || x.id - y.id);
  const goals = all.reduce((t, m) => t + m.h.g + m.a.g, 0), rate = Math.round((goals + 4) / (all.length + 1) / 2 * 1000) / 1000;   // one made-up 2-2 match keeps the first day sane
  const clubs = {}, men = {}, logs = {}, matches = [], best = { g: [], sv: [], w: [], cp: [] };
  for (const m of all) {
    const wa = {}; for (const g of story(m.goals, rate)) if (g.man != null) wa[g.man] = (wa[g.man] || 0) + g.add;
    matches.push([m.id, m.at, m.h.t, m.a.t, m.h.g, m.a.g, m.k === "big" ? 1 : 0, swing(m.goals, rate), m.day, m.h.sh, m.a.sh, m.h.sog, m.a.sog, m.h.pos]);
    for (const s of [m.h, m.a]) {
      clubs[s.t] = [s.n, s.l, ...s.c, s.st, s.house];
      (logs[s.t] = logs[s.t] || []).push([m.id, s.men.map((r) => [r[0], ...r.slice(2), Math.round((wa[r[0]] || 0) * 100) / 100])]);
      for (const r of s.men) {
        const o = Object.fromEntries(ROW.map((k, i) => [k, r[i]])), x = (men[o.id] = men[o.id] || { b: null, x: null }), k = m.k === "big" ? "b" : "x", gk = o.spot === 0;
        x.n = o.n; x.c = s.t; const t = (x[k] = x[k] || TOT.map(() => 0));
        [1, o.g, o.a, o.sh, o.sog, o.pa, o.cp, o.w, o.sv, gk ? o.ga : 0, gk && !o.ga ? 1 : 0, gk ? 1 : 0, wa[o.id] || 0].forEach((v, i) => (t[i] += v));
        for (const c of Object.keys(best)) if (o[c] > 0) best[c].push([o[c], o.id, m.id, s.t, m.k === "big" ? 1 : 0]);
      }
    }
  }
  for (const x of Object.values(men)) for (const k of ["b", "x"]) if (x[k]) x[k][12] = Math.round(x[k][12] * 100) / 100;
  for (const c of Object.keys(best)) { const top = (f) => best[c].filter(f).sort((p, q) => q[0] - p[0] || p[2] - q[2]).slice(0, 10), b = top((r) => r[4]), a = top(() => 1); best[c] = [...new Map([...b, ...a].map((r) => [r[1] + "." + r[2], r])).values()]; }
  return { season: { v: 1, ...season, rate, clubs: { ...info, ...clubs }, matches: matches.reverse(), men, best }, logs };
}

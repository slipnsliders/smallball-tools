// 🧢 Coaches mode (smallball.club/coach/): checks the rules and plays thousands of innings.   node tools/coach-test.mjs [innings]
import fs from "fs"; import * as R from "../docs/coach/rules.mjs";
const N = +process.argv[2] || 3000, D = new URL("../docs/realstats/all/", import.meta.url), J = (f) => JSON.parse(fs.readFileSync(new URL(f, D))), rate = J("ratings.json").m, lines = J("lineups.json").c, clubs = J("clubs.json").c;
let bad = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };
const club = (t) => R.teamOf(lines[t].slice(1).map((id, i) => { const r = rate[id] || "5555"; return { id, c: +r[0], p: +r[1], a: +r[2], g: +r[3], L: id % 4 === 0 ? 1 : 0, pos: +lines[t][0][i] }; }));
const avg = R.teamOf([4, 3, 5, 6, 7, 8, 9, 2, 1].map((pos, i) => ({ c: [6, 7, 6, 4, 5, 6, 4, 5, 3][i], p: [2, 3, 6, 9, 7, 5, 6, 4, 2][i], a: 5, g: 5, L: i % 3 === 1 ? 1 : 0, pos })));
let sums = 0, lost = 0, two = 0;
for (const m of avg.men) for (let b = 0; b < 8; b++) for (let o = 0; o < 3; o++) for (const side of ["hit", "pitch"]) for (const c of side === "hit" ? R.HITS : R.throws(m)) {
  const set = side === "hit" ? R.autoSet(m, b, o) : c[2], x = side === "hit" ? R.hitOdds(m, avg, c, set, b, o) : R.pitchOdds(m, avg, c, b, o), f = R.flags(side, c, set); if (x.reduce((a, v) => a + v, 0) !== 100 || x.some((v) => v < 0)) sums++;
  x.forEach((p, i) => { if (!p) return; const r = R.play(R.OUT[i], b, o, f), n = (q) => [1, 2, 4].filter((k) => q & k).length; if (r.outs < 3 && n(b) + 1 !== n(r.bases) + r.runs + r.outs - o) lost++; const seen = {}; for (const [, t, out] of r.moves) if (!out && t && t < 4) { if (seen[t]) two++; seen[t] = 1; } });
}
ok(!sums, "every set of odds adds up to 100"); ok(!lost, "no man vanishes"); ok(!two, "never two men on a base");
const run = (G, how, seed) => { let C = G.C, half = G.half, at = 0, b = 0, o = 0, r = 0, got = 0, st = { ab: 0, h: 0, hr: 0, bb: 0, k: 0 }; for (;;) {
  const side = half, men = side === "hit" ? G.you.men : G.them.men, m = men[at], L = side === "hit" ? R.HITS : R.throws(m), c = how === "best" ? (G.B[side + got + "," + [at, b, o, r]] ||= C.best(at, b, o, r)[1]) : L[Math.random() * (L.length - (side === "pitch" ? 1 : 0)) | 0];
  let x = Math.random() * 100, i = 0; for (const p of C.odds(at, c, b, o)) { if (x < p) break; x -= p; i++; } const res = R.OUT[i], q = R.play(res, b, o, R.flags(side, c, C.setOf(m, c, b, o))); if (side === G.watch) { if (res === "bb") st.bb++; else st.ab++; if (i > 5) st.h++; if (res === "hr") st.hr++; if (res === "k") st.k++; }
  r += q.runs; b = q.bases; o = q.outs; at = (at + 1) % 9; const over = o > 2 || r >= (half === "hit" ? G.need : G.kind === "pitch" ? 2 : 99);
  if (!over) continue; if (half === "pitch" && G.kind === "both") { if (r >= 5) return [0, st]; got = r; half = "hit"; G.need = r + 1; C = G.bot[r] ||= G.bottom(r + 1); at = b = o = r = 0; continue; }
  return [half === "hit" ? (r >= G.need ? 1 : r === G.need - 1 ? .5 : 0) : r > 1 ? 0 : r ? .5 : 1, st]; } };
const kinds = {};
for (const kind of ["hit", "pitch", "both"]) { const t = Date.now(), G = Object.assign(R.game(kind, avg, avg), { you: avg, them: avg, kind, B: {}, bot: {}, need: 2, watch: kind === "hit" ? "hit" : "pitch" }), v = G.C.value(0, 0, 0, 0), ms = Date.now() - t, out = [];
  for (const how of ["best", "random"]) { let s = 0; const T = { ab: 0, h: 0, hr: 0, bb: 0, k: 0 }; for (let i = 0; i < N; i++) { const [w, st] = run(G, how); s += w; for (const k in T) T[k] += st[k]; } out.push(s / N); console.log(`     ${kind} ${how}: win ${(s / N * 100).toFixed(1)}  avg ${(T.h / T.ab).toFixed(3)}  hr ${(T.hr / T.ab).toFixed(3)}  walks ${(T.bb / (T.ab + T.bb)).toFixed(3)}  strikeouts ${(T.k / T.ab).toFixed(3)}`); }
  ok(Math.abs(out[0] - v) < .035, `${kind}: the win chance on screen (${(v * 100).toFixed(0)}%) matches played innings, worked out in ${ms} ms`); ok(out[0] > out[1] + .08, `${kind}: good calls beat random ones`); kinds[kind] = {}; const u = {}, s = {}; for (const [k, c] of Object.entries(G.B)) if (!k.startsWith("hit")) { u[c[0]] = (u[c[0]] || 0) + 1; s[c[2]] = (s[c[2]] || 0) + 1; } else u[c[0]] = (u[c[0]] || 0) + 1; console.log("     best calls", u, s); }
// real clubs of the same stars should be a fair fight
const L = Object.keys(lines).filter((t) => clubs[t] && clubs[t][3] >= 60 && clubs[t][3] <= 63).slice(0, 12), W = L.slice(1).map((t) => R.game("both", club(L[0]), club(t)).C.value(0, 0, 0, 0)); console.log("     same stars, whole 9th:", W.map((v) => Math.round(v * 100)).join(" "));
console.log(bad ? bad + " FAILED" : "All good."); process.exit(bad ? 1 : 0);

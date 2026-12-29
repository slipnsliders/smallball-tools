// 🧢 Coaches mode rules: made-up odds, no page code. Test: node tools/coach-test.mjs
// Men carry four public numbers, 0 to 9, from their box scores (contact, power, arm, glove; scripts/hit-ratings.mjs). Never SmallBall's skills or formulas.
export const SPOTS = [84, 68, 56, 45, 34, 22, 6];   // degrees up from the first base line: left field line ... right field line
export const BUNTS = [76, 45, 14];
const LEFT = ["down the left field line", "to left", "into left center", "up the middle", "into right center", "to right", "down the right field line"], BW = ["down third", "back at the pitcher", "down first"];
export const TYPES = { ground: "Grounder", line: "Line drive", fly: "Fly ball", fence: "Swing for the fence", bunt: "Bunt" };
export const PITCHES = { fast: "Fastball", curve: "Curve", change: "Changeup", sink: "Sinker" };
export const SETS = { std: "Normal", left: "Shade left", right: "Shade right", in: "Infield in", deep: "Outfield deep" };
const ROW = ["high", "", "low"], COL = ["inside", "", "outside"];
export const where = (side, c) => (side === "hit" ? (c[0] === "bunt" ? BW : LEFT)[c[1]] : [ROW[c[1] / 3 | 0], COL[c[1] % 3]].filter(Boolean).join(" and ") || "right down the middle");
// What can happen, from worst to best for the hitter: strikeout, double play, ground out, line out, fly out, walk, single, double, triple, homer
export const OUT = ["k", "dp", "go", "lo", "fo", "bb", "s", "d", "t", "hr"];
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), pct = (d) => 22 + 7.5 * d, AVG = 4.5;
// a team: { men: [{ c, p, a, g, L }] in batting order, arm, gloves: { 1: pitcher ... 9: right field } }
export const teamOf = (men) => ({ men, arm: (men.find((m) => m.pos === 1) || {}).a ?? 5, gloves: Object.fromEntries(men.map((m) => [m.pos, m.g])) });
export const autoSet = (m, bases, outs) => ((bases & 4) && outs < 2 ? "in" : m.p >= 8 ? "deep" : m.p >= 6 ? (m.L ? "right" : "left") : m.p <= 1 ? (m.L ? "left" : "right") : "std");
export function fielders(set) {   // [degrees, distance from home in base paths, scorebook position]
  const s = set === "left" ? 7 : set === "right" ? -7 : 0, d = set === "deep" ? .28 : 0, i = set === "in";
  return { inf: [[14 + s * .5, i ? 1.02 : 1.25, 3], [33 + s, i ? 1.12 : 1.55, 4], [57 + s, i ? 1.12 : 1.55, 6], [76 + s * .4, i ? 1.02 : 1.25, 5]], of: [[22 + s, 2.5 + d, 9], [45 + s, 2.72 + d, 8], [68 + s, 2.5 + d, 7]] };
}
const near = (a, L) => L.reduce((b, f) => (Math.abs(f[0] - a) < Math.abs(b[0] - a) ? f : b));
// Once he hits it there: chances of [single, double, triple, homer]
function raw(m, D, type, a, set) {
  const F = fielders(set), edge = a > 80 || a < 10, mid = a > 40 && a < 50, air = type !== "ground" && type !== "bunt", f = near(a, air ? F.of : F.inf), g = Math.abs(f[0] - a), P = pct(m.p), C = pct(m.c), glove = 1 + (AVG - (D.gloves[f[2]] ?? 5)) * .035;
  let s = 0, d = 0, t = 0, hr = 0;
  if (type === "ground") { s = cl(.12 + .048 * g, .12, .6) + (set === "in" ? .12 : 0); if (edge) { s *= .8; d = s * .35; s -= d; } }
  if (type === "line") { const h = cl(.3 + .033 * g, .3, .66) * (.5 + .6 * C / 100) * (edge ? .85 : 1) + (set === "deep" && !edge ? .05 : 0); d = h * (set === "deep" ? .5 : 1) * (edge ? .42 : g > 7 ? .34 : .05); t = g > 7 || edge ? h * .05 : 0; s = h - d - t; hr = P * .0004; }
  if (type === "fly") { const h = cl(.09 + .029 * g, .09, .42) * (edge ? .8 : 1); d = h * (set === "deep" ? .3 : .6); t = g > 7 ? h * .05 : 0; s = h - d - t; hr = cl((P - 38) * .0045, .005, .26) * (edge ? 1.15 : mid ? .75 : 1); }
  if (type === "fence") { hr = (.03 + .56 * Math.pow(cl((P - 25) / 75, 0, 1), 1.5)) * (edge ? 1.12 : mid ? .78 : 1); d = .08; s = .03; }
  if (type === "bunt") s = .13 * (mid ? .45 : 1) * (set === "in" ? .35 : 1);
  return [s * glove, d * glove, t * glove, hr * (D.wind || 1)];
}
const armK = (a) => .8 + .4 * a / 9, armH = (a) => 1.08 - .16 * a / 9, kBase = (m) => 1.7 - 1.15 * pct(m.c) / 100;
const dpPart = (bases, outs) => ((bases & 1) && outs < 2 ? .45 : 0);
function whole(x) {   // whole numbers that add up to 100
  const v = x.map((n) => n * 100), f = v.map(Math.floor), left = 100 - f.reduce((a, b) => a + b, 0);
  v.map((n, i) => [n - f[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach((q) => f[q[1]]++); return f;
}
// ── you hit: call = [type, spot]. The better his contact, the more often it goes where you aim
export function hitOdds(m, D, call, set, bases, outs) {
  const [type, spot] = call, L = type === "bunt" ? BUNTS : SPOTS, aim = .45 + .5 * pct(m.c) / 100, side = [spot - 1, spot + 1].filter((i) => L[i] != null);
  const r = raw(m, D, type, L[spot], set).map((v) => v * aim); for (const i of side) raw(m, D, type, L[i], set).forEach((v, k) => { r[k] += v * (1 - aim) / side.length; });
  const k = { ground: .13, line: .27, fly: .2, fence: .36, bunt: .14 }[type] * kBase(m) * armK(D.arm), H = r.map((v) => v * (1 - k) * armH(D.arm)), out = 1 - k - H.reduce((a, b) => a + b, 0);
  const dp = type === "ground" ? out * dpPart(bases, outs) : type === "line" && bases && outs < 2 ? out * .08 : 0, o = out - dp, g = type === "ground" || type === "bunt";
  return whole([k, dp, g ? o : 0, type === "line" ? o : 0, type === "fly" || type === "fence" ? o : 0, 0, ...H]);
}
// ── you pitch: call = [pitch, place 0-8 (high inside ... low outside), fielders]. Inside pitches get pulled, low ones get beaten into the ground
const MIX = [[.16, .24, .6], [.4, .3, .3], [.66, .2, .14]], PULL = [.16, .28, .24, .16, .08, .05, .03], MIDDLE = [.08, .17, .2, .2, .16, .12, .07], AWAY = [.04, .08, .12, .2, .24, .2, .12];
export function spread(m, pitch, loc) {   // where he tends to hit it: [[type, spot, chance]]
  const row = loc / 3 | 0, col = loc % 3, w = [PULL, MIDDLE, AWAY][col], dir = m.L ? [...w].reverse() : w; let [g, l, f] = MIX[row];
  if (pitch === "sink") { g += f * .6; f *= .4; } if (pitch === "curve") { g += l * .2; l *= .8; }
  const big = f * cl((pct(m.p) - 45) / 130, 0, .35), out = []; dir.forEach((p, i) => { out.push(["ground", i, g * p], ["line", i, l * p], ["fly", i, (f - big) * p]); if (big) out.push(["fence", i, big * p]); }); return out;
}
export function pitchBase(m, D, call) {   // everything but double plays, which depend on who's on
  const [pitch, loc, set] = call; if (pitch === "walk") return { bb: 1, k: 0, H: [0, 0, 0, 0], go: 0, lo: 0, fo: 0 };
  const row = loc / 3 | 0, col = loc % 3, edges = (row !== 1) + (col !== 1), low = row === 2, high = row === 0;
  const k = cl(.165 * kBase(m) * armK(D.arm) * [.5, 1, 1.25][edges] * { fast: (high ? 1.25 : .95) * (1.18 - .04 * m.p), curve: (low ? 1.3 : high ? .75 : 1.05) * (1.3 - .065 * m.c), change: (low ? 1.2 : 1) * (.8 + .05 * m.c), sink: .5 }[pitch], 0, .6);
  const bb = cl([.01, .06, .19][edges] * { fast: .8, curve: 1.35, change: 1.1, sink: .85 }[pitch] * (1.5 - .11 * D.arm), 0, .45);
  const q = [1.5, 1.2, 1.02][edges] * { fast: .98 + (m.p - AVG) * .025, curve: (high ? 1.15 : .95) + (m.c - AVG) * .02, change: 1.02 - (m.c - AVG) * .02, sink: high ? 1.15 : .95 }[pitch] * armH(D.arm), pow = { fast: 1.25, curve: 1, change: .7, sink: .5 }[pitch], H = [0, 0, 0, 0], o = { ground: 0, line: 0, fly: 0, fence: 0 };
  for (const [type, i, p] of spread(m, pitch, loc)) { const r = raw(m, D, type, SPOTS[i], set).map((v, j) => v * q * (j === 3 ? pow : 1)); let s = 0; r.forEach((v, j) => { H[j] += v * p; s += v; }); o[type] += p * Math.max(0, 1 - s); }
  const left = 1 - k - bb, sum = H.reduce((a, b) => a + b, 0) + o.ground + o.line + o.fly + o.fence, z = left / sum;
  return { bb, k, H: H.map((v) => v * z), go: o.ground * z, lo: o.line * z, fo: (o.fly + o.fence) * z };
}
export function pitchOdds(m, D, call, bases, outs, B = pitchBase(m, D, call)) { const dp = B.go * dpPart(bases, outs); return whole([B.k, dp, B.go - dp, B.lo, B.fo, B.bb, ...B.H]); }
// ── what happens to everybody. bases: 1 = first, 2 = second, 4 = third. right = hit to the right side. moves: [from base, to base (4 = scores), out?]
export function play(res, bases, outs, o = {}) {
  const mv = [], on = (b) => bases & (1 << (b - 1)), go = (f, t, x) => mv.push([f, t, x ? 1 : 0]), all = (fn) => { for (const b of [3, 2, 1]) if (on(b)) fn(b); }; let n = outs;
  if (res === "k") { n++; all((b) => go(b, b)); }
  else if (res === "bb") { if (on(3)) go(3, on(1) && on(2) ? 4 : 3); if (on(2)) go(2, on(1) ? 3 : 2); if (on(1)) go(1, 2); go(0, 1); }
  else if (res === "hr" || res === "t") { all((b) => go(b, 4)); go(0, res === "t" ? 3 : 4); }
  else if (res === "d") { if (on(3)) go(3, 4); if (on(2)) go(2, 4); if (on(1)) go(1, o.edge ? 3 : 4); go(0, 2); }
  else if (res === "s") { if (on(3)) go(3, 4); if (on(2)) go(2, o.bunt ? 3 : 4); if (on(1)) go(1, !o.bunt && o.right ? 3 : 2); go(0, 1); }
  else if (res === "dp") { n += 2; const live = n < 3; if (o.line) { const lead = on(1) ? 1 : on(2) ? 2 : 3; all((b) => go(b, b, b === lead)); go(0, 0, 1); } else { if (on(3)) go(3, live ? 4 : 3); if (on(2)) go(2, live ? 3 : 2); go(1, 2, 1); go(0, 1, 1); } }
  else { n++; const live = n < 3;
    if (res === "lo") all((b) => go(b, b));
    else if (res === "fo") { if (on(3)) go(3, live ? 4 : 3); if (on(2)) go(2, live && o.right ? 3 : 2); if (on(1)) go(1, 1); }
    else { const push = o.bunt || on(1) || o.right, home = live && !(o.in && !o.bunt); if (on(3)) go(3, home ? 4 : 3); if (on(2)) go(2, live && push && (!on(3) || home) ? 3 : 2); if (on(1)) go(1, live && (!on(2) || !on(3) || home) ? 2 : 1); }
    go(0, res === "go" ? 1 : 0, 1); }
  let nb = 0, runs = 0; for (const [f, t, x] of mv) { if (x || !t) continue; if (t === 4) runs++; else nb |= 1 << (t - 1); }
  return { bases: n > 2 ? 0 : nb, outs: Math.min(3, n), runs, moves: mv };
}
// How a call changes what the runners do
export const flags = (side, call, set) => (side === "hit" ? { bunt: call[0] === "bunt", line: call[0] === "line", right: (call[0] === "bunt" ? BUNTS : SPOTS)[call[1]] < 45, edge: call[0] !== "bunt" && (call[1] === 0 || call[1] === 6), in: set === "in" } : { right: call[3] === 1, in: set === "in" });
export const HITS = Object.keys(TYPES).flatMap((t) => (t === "bunt" ? BUNTS : SPOTS).map((_, i) => [t, i]));
// call[3] = 1 when the pitch's place sends the ball to the right side for this batter
export const pitchCall = (m, pitch, loc, set) => [pitch, loc, set, (loc % 3 === (m.L ? 0 : 2)) ? 1 : 0];
export const throws = (m) => [...Object.keys(PITCHES).flatMap((p) => [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((l) => Object.keys(SETS).map((s) => pitchCall(m, p, l, s)))), pitchCall(m, "walk", 4, "std")];
// ── your chance to win, from any spot in the half-inning, if you make the best call every time.
// bat, field = teams. stop = runs that end it on the spot (Infinity in the top half). end(runs) = your chance once the half is over
export const TOP = 6;
export function chances({ side, bat, field, stop, end, noWalk }) {
  const memo = new Map(), bases0 = new Map(), up = side === "hit" ? 1 : -1;
  const setOf = (m, call, b, o) => (side === "hit" ? autoSet(m, b, o) : call[2]);
  const odds = (i, call, b, o) => { const m = bat.men[i]; if (side === "hit") return hitOdds(m, field, call, autoSet(m, b, o), b, o); const k = i + call.join(); let B = bases0.get(k); if (!B) bases0.set(k, B = pitchBase(m, field, call)); return pitchOdds(m, field, call, b, o, B); };
  const after = (i, b, o, r) => (r >= stop || r >= TOP ? end(Math.min(r, stop, TOP)) : o > 2 ? end(r) : value(i, b, o, r));
  const moves = new Map(), step = (res, b, o, f) => { const k = res + b + "," + o + (f.bunt ? 1 : 0) + (f.line ? 1 : 0) + (f.right ? 1 : 0) + (f.edge ? 1 : 0) + (f.in ? 1 : 0); let p = moves.get(k); if (!p) moves.set(k, p = play(res, b, o, f)); return p; };
  const worth = (i, b, o, r, call) => { const f = flags(side, call, setOf(bat.men[i], call, b, o)); let v = 0; odds(i, call, b, o).forEach((p, j) => { if (!p) return; const q = step(OUT[j], b, o, f); v += p / 100 * after((i + 1) % 9, q.bases, q.outs, r + q.runs); }); return v; };
  const list = (i) => (side === "hit" ? HITS : throws(bat.men[i]).slice(0, noWalk ? -1 : undefined));
  // every batter adds an out, a run or a man on base, so this always comes to an end
  function value(i, b, o, r) { const k = (((i * 8 + b) * 3 + o) * (TOP + 1)) + r; let v = memo.get(k); if (v == null) { v = Math.max(...list(i).map((c) => worth(i, b, o, r, c))); memo.set(k, v); } return v; }
  const best = (i, b, o, r) => list(i).reduce((m, c) => { const v = worth(i, b, o, r, c); return v > m[0] + 1e-9 ? [v, c] : m; }, [-1, null]);
  return { odds, worth, value, best, after, up, setOf };
}
// 🧢 Today's Jam (jams.mjs): the last half-inning, from any spot. You always face the same men
export function jam(j, you, them) {
  const D = { ...(j.h ? them : you) }; D.arm = Math.max(0, Math.min(9, D.arm + (j.arm || 0))); if (j.wind) D.wind = j.wind; const lead = j.s[0] - j.s[1];
  const C = j.h ? chances({ side: "hit", bat: you, field: D, stop: 1 - lead, end: (r) => (r > -lead ? 1 : r === -lead ? .5 : 0) }) : chances({ side: "pitch", bat: them, field: D, stop: lead + 1, end: (r) => (r < lead ? 1 : r === lead ? .5 : 0), noWalk: j.noWalk });
  return { runs: j.s, half: j.h ? "hit" : "pitch", C, stop: j.h ? 1 - lead : lead + 1, field: D };
}
// The three ways to play. runs = [yours, theirs] when you start
export function game(kind, you, them) {
  const last = (need) => (r) => (r >= need ? 1 : r === need - 1 ? .5 : 0);   // you bat last: tied after nine counts as half
  const bottom = (need) => chances({ side: "hit", bat: you, field: them, stop: need, end: last(need) });
  if (kind === "hit") return { bottom, runs: [3, 4], half: "hit", C: bottom(2) };
  if (kind === "pitch") return { bottom, runs: [4, 3], half: "pitch", C: chances({ side: "pitch", bat: them, field: you, stop: 2, end: (r) => (r > 1 ? 0 : r === 1 ? .5 : 1) }) };
  const V = []; const start = (r) => (r >= 5 ? 0 : V[r] ?? (V[r] = bottom(r + 1).value(0, 0, 0, 0)));
  return { bottom, runs: [3, 3], half: "pitch", C: chances({ side: "pitch", bat: them, field: you, stop: Infinity, end: start }) };
}

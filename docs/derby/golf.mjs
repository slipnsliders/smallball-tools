// Golf: three holes of mini putt, dealt from the 45 in holes.mjs so they change every round. Pull back like a slingshot and let go.
// You look straight down on it. x is across the hole, d is how far along it is. On a tall screen the hole runs up, on a wide one it runs to the right.
import { cue } from "./cue.mjs?v=15";
import * as M from "./holes.mjs?v=15";
import { cl, mix, man, mem } from "./kit.mjs?v=15";
const BR = 4.4, MAX = 6, PULL = 92, FAR = 760;   // MAX = putts before you pick it up, PULL = the longest pull, FAR = how far that one rolls
// see = how much of the roll the dots show, hole = the cup's size, fast = the fastest a ball can go and still drop, hills = how much slopes push, quick = how fast windmills and gates move, open = nothing gets in the way
export const LEVELS = [
  { text: "Tap, and the ball rolls all the way there!", see: 1, hole: 15, fast: 999, auto: 1, open: 1 },
  { text: "3 new holes every time. Pull back, line up the dots, let go!", see: .8, hole: 13, fast: 140, hills: .7, quick: .7 },
  { text: "Real hills, quicker windmills, and fewer dots.", see: .42, hole: 10.5, fast: 115, hills: 1, quick: 1 },
  { text: "Small cups, fast windmills, and hardly any dots.", see: .2, hole: 9.2, fast: 100, hills: 1.15, quick: 1.25 }
];
const PTS = [0, 5, 3, 2, 1, 1, 1], WORD = ["", "HOLE IN 1!", "In two!", "In three!", "It's in!", "It's in!", "It's in!"];
export const sport = {
  id: "golf", board: "mini", name: "Golf", icon: "⛳", title: "Golf: mini putt", tries: 3, cost: 3, hot: 5, unit: "hole", pitch: "3 holes out of 45. Can you get a hole in one?", hint: "Pull back, then let go", hint0: "Pull back or tap!", LEVELS, turn, down, move, up, key, step, draw, paintField, bare: true, view: (v) => { V = v; lay(); }, wall: (v) => v.y0,
  intro: (n) => ["Hole " + (n + 1), G.W.n], stars: (pts) => (pts > 9 ? 3 : pts > 5 ? 2 : 1), recap: (d) => { const n = d.filter((x) => x > 4).length; return n ? n + (n > 1 ? " holes in one!" : " hole in one!") : "Hole in one is 5 points."; }
};

let G = null, V = null;
export const now = () => G;
// where the hole sits on the screen: as big as fits under the words, with room to pull
const DEPTH = 4 + 240 * M.LONG; let S = { wide: false, s: 1, x: 200, y: 300 };
function lay() { const w = V.x1 - V.x0, h = V.y1 - 66, wide = w > h * 1.25; if (wide) { const s = Math.min((w - 90) / (DEPTH + 10), (h - 12) / 236); S = { wide, s, x: (V.x0 + V.x1) / 2 - DEPTH / 2 * s + 12, y: 66 + (h - 4) / 2 - 200 * s }; } else { const s = Math.min((h - 48) / (DEPTH + 8), (w - 16) / 236); S = { wide, s, x: (V.x0 + V.x1) / 2 - 200 * s, y: 68 + (DEPTH + 4) * s }; } }
const at = (x, d) => (S.wide ? [S.x + d * S.s, S.y + x * S.s] : [S.x + x * S.s, S.y - d * S.s]), turned = (x, y) => (S.wide ? [y, x] : [x, -y]);   // turned: a direction on the screen, as a direction on the hole
// the next hole: all 45 come up before one comes back, even if you stop and play again tomorrow
function deal() { let L = mem.get("mini", []); L = Array.isArray(L) ? L.filter((i) => M.HOLES[i]) : []; if (!L.length) L = M.HOLES.map((_, i) => i).sort(() => Math.random() - .5); const i = L.pop(); mem.set("mini", L); return i; }
export function turn(lvl, dots, pick) {
  const Q = LEVELS[lvl], i = pick ?? (dots ? deal() : Math.floor(Math.random() * M.HOLES.length)), W = M.build(M.HOLES[i], Math.random() < .5 ? -1 : 1, Q);
  return (G = { lvl, Q, i, W, ph: "aim", t: 0, clock: 0, n: 0, fx: [], shake: 0, rate: 1, ball: { x: W.tee[0], d: W.tee[1], vx: 0, vd: 0 }, trail: [], spin: 0, back: 0, gone: 0 });
}
// ── the pull: the farther back, the farther it rolls ──
function plan(p, a) { const [dx, dd] = turned(a.x - p.x, a.y - p.y), len = Math.hypot(dx, dd); if (len < 9) return null; const n = len, v = M.speedFor(Math.pow(cl(len / PULL), 1.3) * FAR); return { vx: dx / n * v, vd: dd / n * v, len }; }
function down(p) { if (G.ph !== "aim") return; G.f = p; G.aim = null; G.keys = null; }
function move(p) { if (G.ph !== "aim" || !G.f) return; const was = G.aim ? Math.floor(G.aim.len / 9) : 0; G.aim = plan(p, G.f); G.dots = G.aim && look(G.aim); if (G.aim && Math.floor(G.aim.len / 9) !== was) G.host.noise("tick", cl(G.aim.len / 90) * .6); }
function up(gone) { if (G.ph !== "aim" || !G.f) return; const a = G.aim; G.f = null; if (gone) { G.aim = null; return; } if (G.Q.auto) return glide(); if (a) putt(a.vx, a.vd); }
function key(k) {
  if (G.ph !== "aim") return false; const b = G.ball, d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, 9], ArrowDown: [0, -9] }[k], go = k === " " || k === "Enter"; if (!d && !go) return false; if (G.Q.auto) { if (go) glide(); return true; }
  const [x, y] = ahead(), K = G.keys || (G.keys = { a: Math.atan2(x - b.x, y - b.d), n: Math.min(FAR, Math.hypot(x - b.x, y - b.d) * 1.12) }); if (d) { K.a += d[0]; K.n = cl(K.n + d[1], 20, FAR); }
  const v = M.speedFor(K.n); G.aim = { vx: Math.sin(K.a) * v, vd: Math.cos(K.a) * v, len: Math.pow(K.n / FAR, 1 / 1.3) * PULL }; G.dots = look(G.aim); if (go) putt(G.aim.vx, G.aim.vd); return true;
}
// the next corner on the way to the cup, from where the ball is
function ahead() { const P = G.W.way, b = G.ball; let best = 1e9, i = 1; for (let k = 1; k < P.length; k++) { const n = M.left({ way: P.slice(k - 1, k + 1) }, b.x, b.d) - Math.hypot(P[k][0] - b.x, P[k][1] - b.d) + near(P[k - 1], P[k], b); if (n <= best) { best = n; i = k; } } return P[i]; }
function near(a, z, b) { const X = z[0] - a[0], D = z[1] - a[1], u = cl(((b.x - a[0]) * X + (b.d - a[1]) * D) / (X * X + D * D)); return Math.hypot(b.x - a[0] - X * u, b.d - a[1] - D * u); }
function look(a) { const b = { x: G.ball.x, d: G.ball.d, vx: a.vx, vd: a.vd }, L = []; let way = 0; const all = (a.vx ** 2 + a.vd ** 2) / 2 / M.SLOW * G.Q.see + 12; for (let i = 0; i < 1500 && way < all; i++) { const x = b.x, d = b.d, r = M.roll(G.W, b, M.DT, 0, true); if (r === "water" || r === "cup") { L.push([b.x, b.d]); break; } if (r === "pipe") { L.push([b.x, b.d]); continue; } const s = Math.hypot(b.x - x, b.d - d); if (s < .02) break; if (Math.floor((way + s) / 9) !== Math.floor(way / 9)) L.push([b.x, b.d]); way += s; } return L; }
export function putt(vx, vd) { const pow = cl(Math.hypot(vx, vd) / 330), b = G.ball; if (G.ph !== "aim") return; G.n++; Object.assign(G, { ph: "swing", t: 0, pow, go: [vx, vd], back: Math.max(G.back, .35 + pow * .4), f: null, tee: [b.x, b.d], trail: [], roll: 0 }); b.lip = 0; G.host.say(); }
// T-Ball: every tap rolls it farther along the way, around everything, until it drops
const spotAt = (s) => { const P = G.W.way; for (let i = 1; i < P.length; i++) { const n = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= n) return [mix(P[i - 1][0], P[i][0], s / n), mix(P[i - 1][1], P[i][1], s / n)]; s -= n; } return P[P.length - 1]; };
const whole = () => G.W.way.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - G.W.way[i][0], p[1] - G.W.way[i][1]), 0);
function glide() { const all = whole(), step = all / Math.min(3, Math.ceil(all / 170)); G.n++; Object.assign(G, { ph: "swing", t: 0, pow: .5, go: null, back: .5, f: null, trail: [], from: G.gone, to: Math.min(all, G.gone + step + 1) }); G.host.say(); }
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); const H = G.host, b = G.ball, W = G.W; if (G.told) G.end += dt;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "aim") { G.back = mix(G.back, G.aim ? cl(G.aim.len / PULL) : 0, Math.min(1, dt * 16)); return; }
  G.t += dt;
  if (G.ph === "swing") { if (G.t < .07) return; G.ph = G.go ? "roll" : "glide"; G.t = 0; if (G.go) [b.vx, b.vd] = G.go; H.noise("putt", G.pow); H.buzz(12); }
  if (G.ph === "glide") { const T = .55 + (G.to - G.from) / 320, u = cl(G.t / T), [x, d] = spotAt(mix(G.from, G.to, 1 - (1 - u) ** 2)); G.spin += Math.hypot(x - b.x, d - b.d) * .2; b.x = x; b.d = d; trace(); if (u >= 1) { G.gone = G.to; if (G.gone >= whole() - 2) drop(); else { G.ph = "aim"; H.say("", "Tap again!"); } } return; }
  if (G.ph === "roll") {
    const gap = Math.hypot(b.x - W.cup[0], b.d - W.cup[1]), v = Math.hypot(b.vx, b.vd); G.rate = !H.calm && gap < 28 && v < W.fast * 1.25 && !b.lip ? .5 : 1; G.roll += dt; G.near = Math.min(G.near ?? 999, gap);   // near the hole, time slows down
    for (let left = dt * G.rate; left > 0 && G.ph === "roll"; left -= M.DT) {
      const r = M.roll(W, b, Math.min(left, M.DT), G.clock - left), s = Math.hypot(b.vx, b.vd); G.spin += s * M.DT * .2;
      if (r === "cup") { const [dx, dd] = [W.cup[0] - b.x, W.cup[1] - b.d]; G.pure = (s ? Math.abs(dx * b.vd - dd * b.vx) / s : 0) < W.hole * .3; drop(); }
      else if (r === "water") { G.ph = "wet"; G.t = 0; H.noise("bounce", .8); H.buzz(20); G.how = "wet"; G.wet = [b.x, b.d]; const [X, Y] = at(b.x, b.d); if (!H.calm) for (let i = 0; i < 18; i++) G.fx.push({ x: X, y: Y, vx: (Math.random() - .5) * 70, vy: -30 - Math.random() * 70, t: 0, d: .7, r: 1.6, col: i % 2 ? "#fff" : "#8fd6ff" }); H.say("Splash!", "Back to where you hit it"); }
      else if (r === "pipe") { H.noise("whoosh", .6); H.buzz(10); G.trail = []; const [X, Y] = at(b.x, b.d); if (!H.calm) for (let i = 0; i < 8; i++) G.fx.push({ x: X, y: Y, vx: (Math.random() - .5) * 50, vy: -20 - Math.random() * 30, t: 0, d: .5, r: 1.4, col: "#fff" }); }
      else if (r === "lip") { H.noise("rim"); H.buzz(12); }
      else if (r === "post") { H.noise("rim"); H.buzz(12); G.shake = .3; G.bop = { t: G.clock, x: b.x, d: b.d }; }
      else if (r === "wall" && G.roll - (G.knock || -1) > .09) { G.knock = G.roll; H.noise("board", cl(s / 260) * .6); H.buzz(6); }
      if (G.ph === "roll" && (M.still(W, b) || G.roll > 14)) stop();
    }
    trace(); return;
  }
  if (G.ph === "wet" && G.t > 1) { [b.x, b.d] = G.tee; b.vx = b.vd = 0; if (G.n >= MAX) return pickup(); again(); }
  if (G.ph === "drop" && G.t > .16) { const [x, y] = at(...W.cup), ace = G.n === 1; G.ph = "done"; G.t = 0; G.good = 1; G.how = "in"; G.shake = .35; party(x, y, ace ? 60 : 28); G.told = 1; G.end = 0; H.noise("chime", .4); H.bam(x, Math.max(96, y - 34), ace); H.done(G.Q.auto ? 3 : PTS[G.n], G.Q.auto ? "It's in!" : WORD[G.n], ""); }
  if (G.ph === "done" && G.t > (G.good ? 1.5 : 1.3)) { G.ph = "over"; H.next(); }
}
function trace() { const b = G.ball, L = G.trail[G.trail.length - 1]; if (!L || Math.hypot(L[0] - b.x, L[1] - b.d) > 5) { G.trail.push([b.x, b.d]); if (G.trail.length > 90) G.trail.shift(); } }
function drop() { const b = G.ball; G.ph = "drop"; G.t = 0; G.rate = 1; G.from = [b.x, b.d]; G.host.noise("cup"); G.host.buzz(30); }
function again() { G.ph = "aim"; G.t = 0; G.aim = null; G.rate = 1; G.trail = []; G.host.say("", "Putt " + (G.n + 1)); }
function pickup() { G.ph = "done"; G.t = 0; G.good = 0; G.how = "miss"; G.told = 1; G.end = 0; G.host.done(0, "Tough hole!", "Pick it up. Next one!"); }
function stop() { const b = G.ball; b.vx = b.vd = 0; if (G.n >= MAX) return pickup(); const close = G.near < G.W.hole + 8; G.near = 999; again(); if (close) G.host.say("So close!", "Putt " + (G.n + 1)); }
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 110; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#8e4bb8"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The grass and everything beside the hole, seen from above. No fans here: you're looking down
function paintField(c, v, layer) {
  if (layer) return; const { x0, x1, y0, y1 } = v; let seed = 23; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; c.fillStyle = "#3f9a45"; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.save(); c.translate(200, 200); c.rotate(-.6); for (let i = -14; i < 14; i++) if (i % 2) { c.fillStyle = "#46a34c"; c.fillRect(-700, i * 34, 1400, 34); } c.restore();
  for (let i = 0; i < 2200; i++) { c.fillStyle = R() < .5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.09)"; c.fillRect(mix(x0, x1, R()), mix(y0, y1, R()), 1.3, 2); }
  const [ax, ay] = at(82, -12), [bx, by] = at(318, DEPTH + 12), bed = [Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by)], free = (x, y, r) => x + r < bed[0] || x - r > bed[1] || y + r < bed[2] || y - r > bed[3];
  const blob = (x, y, r, col, lite) => { dot(c, x + 2.5, y + 3, r, r, "rgba(0,0,0,.22)"); for (let i = 0; i < 9; i++) { const a = i * .698, k = r * .62; dot(c, x + Math.cos(a) * k, y + Math.sin(a) * k, r * .42, r * .42, col); } dot(c, x, y, r * .8, r * .8, col); for (let i = 0; i < 6; i++) { const a = R() * 7, k = R() * r * .6; dot(c, x - r * .15 + Math.cos(a) * k, y - r * .2 + Math.sin(a) * k, r * .2, r * .2, lite); } };
  const palm = (x, y, r) => { for (let i = 0; i < 7; i++) { const a = i * .9 + .3, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, q = [x + Math.cos(a + .45) * r * .62, y + Math.sin(a + .45) * r * .62], w = [x + Math.cos(a - .35) * r * .5, y + Math.sin(a - .35) * r * .5]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(...q, X, Y); c.quadraticCurveTo(...w, x, y); c.fillStyle = i % 2 ? "#2f9a4a" : "#38ad55"; c.fill(); c.strokeStyle = "#1d6a33"; c.lineWidth = .9; c.stroke(); } dot(c, x, y, r * .15, r * .15, "#8a5a2c"); };
  const posy = (x, y) => { const col = ["#ffd84a", "#ff7ab8", "#fff", "#ff8a3c"][R() * 4 | 0]; for (let i = 0; i < 5; i++) dot(c, x + Math.cos(i * 1.257) * 2.3, y + Math.sin(i * 1.257) * 2.3, 1.7, 1.7, col); dot(c, x, y, 1.4, 1.4, "#b9731a"); };
  const shade = (x, y, r) => { dot(c, x + 3, y + 4, r, r, "rgba(0,0,0,.22)"); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, i * Math.PI / 4, (i + 1) * Math.PI / 4); c.closePath(); c.fillStyle = i % 2 ? "#fff" : "#e8452c"; c.fill(); } dot(c, x, y, r, r, 0, INK, 1); dot(c, x, y, 1.6, 1.6, INK); };
  const home = (x, y) => Math.hypot(x - spot()[0], y - spot()[1] + 14) > 44; const put = []; for (let i = 0; i < 900 && put.length < 70; i++) { const x = mix(x0, x1, R()), y = mix(y0, y1, R()), k = R(), r = k < .16 ? 17 : k < .36 ? 15 : k < .41 ? 13 : k < .56 ? 7 : 4; if (!free(x, y, r + 3) || !home(x, y) || put.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 3)) continue; put.push([x, y, r]); if (k < .16) palm(x, y, r + 3); else if (k < .36) blob(x, y, r, "#1f7a3c", "#3aa65a"); else if (k < .41) shade(x, y, r); else if (k < .56) blob(x, y, r, "#2a8a44", "#54b868"); else posy(x, y); }
}
const spot = () => (S.wide ? [V.x0 + 30, V.y1 - 10] : [V.x0 + 28, V.y1 - 10]);   // Eugene's place: the bottom left corner, clear of every hole
// each hole gets its own carpet
const CARPET = [["#6ccb6a", "#62c161"], ["#45b7a0", "#3eab95"], ["#5aa9e6", "#519fdc"], ["#e59a55", "#dc904b"], ["#a884dc", "#9e79d3"]], WOOD = "#a8662f", LITE = "#d99a56", DARK = "#5c3413", INK = "#12294d";
// From here on it's drawn flat on the hole: x across, y = -d
const way = (c, P) => { c.beginPath(); P.forEach(([x, d], i) => c[i ? "lineTo" : "moveTo"](x, -d)); c.closePath(); };
function arrow(c, x, y, ax, ay, z, col, w = 1.9) { c.save(); c.translate(x, y); c.rotate(Math.atan2(ay, ax)); c.beginPath(); c.moveTo(-z * .5, -z); c.lineTo(z * .5, 0); c.lineTo(-z * .5, z); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); c.restore(); }
function plank(c, x, y, w, h, top = LITE, edge = DARK) { c.fillStyle = "rgba(0,0,0,.24)"; c.fillRect(x + 2.4, y + 2.4, w, h); c.fillStyle = top; c.fillRect(x, y, w, h); c.strokeStyle = edge; c.lineWidth = 1.6; c.strokeRect(x, y, w, h); c.fillStyle = "rgba(255,255,255,.25)"; if (w > h) c.fillRect(x + 1, y + 1.4, w - 2, h * .24); else c.fillRect(x + 1.4, y + 1, w * .24, h - 2); }
// everything that lies flat
function ground(c) {
  const W = G.W, calm = G.host.calm, [A, B] = CARPET[G.i % 5]; c.lineJoin = "round"; c.save(); c.translate(3, 3); way(c, W.edge); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 13; c.stroke(); c.restore();
  c.save(); way(c, W.edge); c.fillStyle = A; c.fill(); c.clip(); c.fillStyle = B; for (let d = 0; d < DEPTH + 10; d += 36) c.fillRect(80, -d - 18, 240, 18);
  if (W.lean[0] || W.lean[1]) for (let r = 0; r < 12; r++) for (let q = 0; q < 9; q++) { const [ax, ay] = W.lean, n = Math.hypot(ax, ay), go = calm ? .5 : (G.clock * (.25 + n / 60) + q * .37 + r * .61) % 1; arrow(c, 94 + q * 26 + (r % 2) * 13 + ax / n * (go - .5) * 30, -14 - r * 36 + ay / n * (go - .5) * 30, ax, ay, 4.4, `rgba(14,40,60,${Math.sin(go * Math.PI) * .6})`, 2.3); }
  let mouths = 0; for (const z of W.zones) { const X = z.x ?? 0, Y = -(z.d ?? 0);
    if (z.k === "pond") { dot(c, X, Y, z.a + 4, z.b + 4, "#d8c48a"); dot(c, X, Y, z.a, z.b, "#2f8fd6", "#1f6fb0", 1.6); dot(c, X - z.a * .1, Y - z.b * .1, z.a * .72, z.b * .72, "rgba(120,200,255,.35)"); if (!calm) for (let i = 0; i < 2; i++) { const u = (G.clock * .35 + i * .5) % 1; dot(c, X, Y, z.a * u, z.b * u, 0, `rgba(255,255,255,${.5 * (1 - u)})`, 1.4); } dot(c, X + z.a * .45, Y + z.b * .4, 5, 4.4, "#3fae5a", "#22753a", 1); dot(c, X + z.a * .45 + 1, Y + z.b * .4 - 1, 1.6, 1.6, "#ff9ecb"); }
    else if (z.k === "sand") { dot(c, X, Y, z.a, z.b, "#ecd9a0", "#c9b06f", 2); c.strokeStyle = "rgba(170,140,80,.45)"; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(X, Y, z.a * i / 4, z.b * i / 4, 0, .3, 2.7); c.stroke(); } }
    else if (z.k === "fast") { c.fillStyle = "#1f6fd0"; c.fillRect(z.x0, -z.d1, z.x1 - z.x0, z.d1 - z.d0); c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.strokeRect(z.x0, -z.d1, z.x1 - z.x0, z.d1 - z.d0); c.save(); c.beginPath(); c.rect(z.x0, -z.d1, z.x1 - z.x0, z.d1 - z.d0); c.clip(); for (let i = -1; i < 9; i++) arrow(c, (z.x0 + z.x1) / 2, -z.d0 - (i + (calm ? 0 : G.clock * 2.2 % 1)) * 17, z.ax, -z.ad, 9, "#ffd84a", 4); c.restore(); }
    else if (z.k === "pipe") { const col = ["#e8452c", "#f2b705", "#8e4bb8"][mouths++ % 3]; for (const [x, d] of [[z.x, z.d], [z.X, z.D]]) { dot(c, x + 1.5, -d + 1.5, 13, 13, "rgba(0,0,0,.25)"); dot(c, x, -d, 12.5, 12.5, col, INK, 1.6); dot(c, x, -d, 8.6, 8.6, "#101a2e"); dot(c, x - 4, -d - 8.4, 3, 1.4, "rgba(255,255,255,.6)"); } arrow(c, z.X + z.vx * 21, -z.D - z.vd * 21, z.vx, -z.vd, 5, col, 3.2); }
    else { const up = z.push > 0, hot = z.k === "volcano", N = 7; for (let i = 0; i < N; i++) { const k = i / N, n = mix(z.r, hot ? W.hole + 3 : z.r * .12, k), s = up ? -k * 2.4 : k * 2.4; dot(c, X + s, Y + s, n, n, hot ? `rgb(${Math.round(mix(112, 190, k))},${Math.round(mix(66, 96, k))},${Math.round(mix(48, 52, k))})` : up ? `rgba(255,255,255,${.05 + .02 * k})` : `rgba(10,40,60,${.06 + .02 * k})`, i ? 0 : "rgba(14,40,60,.35)", 1.2); }
      if (hot) for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4, n = z.r * (.62 + .2 * (i % 2)), f = W.hole + 4, w = calm ? 0 : Math.sin(G.clock * 3 + i) * .5; c.lineCap = "round"; poly(c, [X + Math.cos(a) * f, Y + Math.sin(a) * f, X + Math.cos(a + .16) * (f + n) / 2, Y + Math.sin(a + .16) * (f + n) / 2, X + Math.cos(a) * n, Y + Math.sin(a) * n], 0, "#ff7a2a", 5 + w); poly(c, [X + Math.cos(a) * f, Y + Math.sin(a) * f, X + Math.cos(a + .1) * (f + n) * .42, Y + Math.sin(a + .1) * (f + n) * .42], 0, "#ffd84a", 2); }
      else for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, go = calm ? .5 : (G.clock * .7 + i * .13) % 1, n = z.r * (up ? mix(.3, .9, go) : mix(.95, .3, go)), s = up ? 1 : -1; arrow(c, X + Math.cos(a) * n, Y + Math.sin(a) * n, Math.cos(a) * s, Math.sin(a) * s, 4, `rgba(14,40,60,${Math.sin(go * Math.PI) * .65})`, 2.2); } }
  }
  c.restore(); way(c, W.edge); for (const [w, col] of [[9.6, DARK], [7, WOOD], [3, LITE]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  const [tx, td] = W.tee; plank(c, tx - 11, -td - 3, 22, 10, "#2c7a45", "#1c5530"); dot(c, tx, -td, 2, 2, "#fff");
}
// everything that stands up. The ball rolls over the flat things and under the roofs
const ROOF = /mill|castle/;
function standing(c, m) {
  const t = G.clock, X = m.x ?? 0, Y = -(m.d ?? 0), open = G.W.open; c.save();
  if (m.k === "block") plank(c, m.x0, -m.d1, m.x1 - m.x0, m.d1 - m.d0);
  else if (m.k === "post") { const hit = G.bop && Math.hypot(G.bop.x - m.x, G.bop.d - m.d) < m.r + 9 ? cl(1 - (t - G.bop.t) * 5) : 0, r = m.r * (1 + hit * .3); dot(c, X + 2.4, Y + 2.4, r, r, "rgba(0,0,0,.28)"); dot(c, X, Y, r, r, hit ? "#ffd84a" : "#e8452c", INK, 1.6); dot(c, X, Y, r * .66, r * .66, "#fff"); dot(c, X, Y, r * .36, r * .36, hit ? "#ffd84a" : "#e8452c"); }
  else if (m.k === "log") { const x = open ? X : M.logAt(m, t), a = m.len / 2; c.fillStyle = "rgba(18,41,77,.2)"; c.beginPath(); c.roundRect(X - m.far - a, Y - 4, (m.far + a) * 2, 8, 4); c.fill(); c.beginPath(); c.roundRect(x - a - 5 + 2, Y - 8 + 2.4, m.len + 10, 16, 7); c.fillStyle = "rgba(0,0,0,.25)"; c.fill(); c.beginPath(); c.roundRect(x - a - 5, Y - 8, m.len + 10, 16, 7); c.fillStyle = "#9a5f2c"; c.fill(); c.strokeStyle = DARK; c.lineWidth = 1.6; c.stroke(); poly(c, [x - a, Y - 3, x + a - 2, Y - 3], 0, "#c98b4c", 2.4); poly(c, [x - a + 6, Y + 3, x + a - 8, Y + 3], 0, "#7a4820", 1.6); }
  else if (m.k === "spin") { const a = open ? 0 : M.arm(m, t); c.translate(X, Y); c.save(); c.translate(2.4, 3); c.rotate(-a); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(-m.len, -5, m.len * 2, 10); c.restore(); c.rotate(-a); c.beginPath(); c.roundRect(-m.len - 3, -5.4, m.len * 2 + 6, 10.8, 5); c.fillStyle = "#f2b705"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); for (const s of [-1, 1]) { c.fillStyle = "#e8452c"; c.fillRect(s * m.len * .55 - 5, -4.4, 10, 8.8); } dot(c, 0, 0, 7, 7, "#fff", INK, 1.8); dot(c, 0, 0, 2.4, 2.4, INK); }
  else {   // a windmill or a castle from above. The ball goes in one side and comes out the other
    const D = M.DEEP, w = 26, k = open ? 0 : cl(M.gate(m, t)), N = M.DOOR; for (const s of [-1, 1]) if (m.half > w) plank(c, s < 0 ? X - m.half : X + w, Y - D * .5, m.half - w, D, m.k === "mill" ? LITE : "#b9c2d4", m.k === "mill" ? DARK : INK);
    const body = (o) => { c.beginPath(); c.moveTo(X - w + o, Y - D + o); c.lineTo(X - N + o, Y - D + o); c.lineTo(X - N + o, Y - D + 6 + o); c.lineTo(X + N + o, Y - D + 6 + o); c.lineTo(X + N + o, Y - D + o); c.lineTo(X + w + o, Y - D + o); c.lineTo(X + w + o, Y + D + o); c.lineTo(X + N + o, Y + D + o); c.lineTo(X + N + o, Y + D - 6 + o); c.lineTo(X - N + o, Y + D - 6 + o); c.lineTo(X - N + o, Y + D + o); c.lineTo(X - w + o, Y + D + o); c.closePath(); };
    c.fillStyle = "#1a2338"; c.fillRect(X - N, Y - D, N * 2, D * 2); body(2.6); c.fillStyle = "rgba(0,0,0,.24)"; c.fill();
    if (m.k === "mill") {
      body(0); c.fillStyle = "#e8452c"; c.fill(); c.save(); c.clip(); c.fillStyle = "#cf3521"; c.fillRect(X, Y - D, w, D * 2); c.strokeStyle = "rgba(90,15,8,.35)"; c.lineWidth = 1.2; for (let y = Y - D + 6; y < Y + D; y += 7) { c.beginPath(); c.moveTo(X - w, y); c.lineTo(X + w, y); c.stroke(); } c.restore(); poly(c, [X, Y - D + 6, X, Y + D - 6], 0, "#ffd9c9", 2.2); body(0); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
      c.translate(X, Y); const a = open ? .78 : m.speed * .9 * t; for (const [ox, sh] of [[3, 1], [0, 0]]) { c.save(); c.translate(ox, ox); c.rotate(a); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.rect(-5, 4, 10, 32); c.fillStyle = sh ? "rgba(0,0,0,.2)" : "#fff"; c.fill(); if (!sh) { c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.fillStyle = i % 2 ? "#4fc1f0" : "#f2b705"; c.fillRect(-3.6, 20, 7.2, 14.6); } } c.restore(); } dot(c, 0, 0, 5, 5, "#fff", INK, 1.6);
    } else {
      body(0); c.fillStyle = "#b9c2d4"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); c.strokeStyle = "rgba(18,41,77,.35)"; c.lineWidth = 1.2; c.strokeRect(X - w + 6, Y - D + 9, w * 2 - 12, D * 2 - 18); poly(c, [X - 7, Y - 6, X + 7, Y - 6, X + 7, Y + 6, X - 7, Y + 6], "#8e99b0"); poly(c, [X, Y + 3, X, Y - 9, X + 10, Y - 6, X, Y - 3], "#f2b705", INK, 1.2);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = X + sx * (w - 3), y = Y + sy * (D - 3); dot(c, x + 1.6, y + 1.8, 9, 9, "rgba(0,0,0,.22)"); dot(c, x, y, 9, 9, "#1f6fd0", INK, 1.6); c.beginPath(); c.moveTo(x, y); c.arc(x, y, 8.2, -2.6, -1); c.closePath(); c.fillStyle = "rgba(255,255,255,.35)"; c.fill(); dot(c, x, y, 1.8, 1.8, "#fff"); }
      if (k > .02) for (const s of [-1, 1]) { const y = Y + s * (D - 2); poly(c, [X - N, y, X - N + N * 2 * k, y], 0, INK, 6); poly(c, [X - N, y, X - N + N * 2 * k, y], 0, k > .5 ? "#ff5a3c" : "#dfe7f5", 3.4); }
    }
  } c.restore();
}
function draw(c, art) {
  const H = G.host, W = G.W, b = G.ball, hot = H.streak >= 3, hr = W.hole, [hx, hy] = at(...W.cup), drop = G.ph === "drop" || (G.good && (G.ph === "done" || G.ph === "over")), flat = (f) => { c.save(); if (S.wide) c.transform(0, S.s, -S.s, 0, S.x, S.y); else c.transform(S.s, 0, 0, S.s, S.x, S.y); f(); c.restore(); }, r = Math.max(BR * S.s, 3.4);
  flat(() => { ground(c); dot(c, W.cup[0], -W.cup[1], hr + 1.4, hr + 1.4, "#fff"); dot(c, W.cup[0], -W.cup[1], hr, hr, "#0b2415"); });
  // your line: where it will roll, as far as you can see
  if (G.ph === "aim" && G.aim && G.dots) G.dots.forEach(([x, d], i) => { const [X, Y] = at(x, d), k = 1 - i / (G.dots.length + 4); dot(c, X, Y, 2.1 + k, 2.1 + k, INK); dot(c, X, Y, 1.2 + k, 1.2 + k, "#fff"); });
  for (let i = 1; i < G.trail.length; i++) { const [X, Y] = at(...G.trail[i]); dot(c, X, Y, 1.7, 1.7, hot ? "rgba(255,140,40,.6)" : "rgba(255,255,255,.5)"); }
  // the ball
  const ball = (x, y, z) => { dot(c, x + z * .35, y + z * .45, z, z, "rgba(0,0,0,.28)"); if (hot && G.ph !== "drop") dot(c, x, y, z + 2.4, z + 2.4, "rgba(255,120,30,.5)"); dot(c, x, y, z, z, "#fff", "#41506b", .9); dot(c, x + Math.cos(G.spin) * z * .45, y + Math.sin(G.spin) * z * .45, z * .16, z * .16, "#9fb0c6"); };
  const now = () => { if (G.ph === "wet") return; if (!drop) ball(...at(b.x, b.d), r); else if (G.ph === "drop") { const u = cl(G.t / .16); ball(...at(mix(G.from[0], W.cup[0], u), mix(G.from[1], W.cup[1], u)), r * (1 - u * .45)); } };
  flat(() => W.items.filter((m) => /block|post|log|spin/.test(m.k)).forEach((m) => standing(c, m))); now();
  // under a roof you still see where it is, faintly
  const roofs = W.items.filter((m) => ROOF.test(m.k)); flat(() => roofs.forEach((m) => standing(c, m))); if (roofs.some((m) => Math.abs(b.x - m.x) < 26 && Math.abs(b.d - m.d) < M.DEEP) && !drop) { c.globalAlpha = .45; now(); c.globalAlpha = 1; }
  { const wave = H.calm ? 0 : Math.sin(G.clock * 4) * 1.6, up = G.good && !H.calm ? Math.sin(G.t * 18) * 3 * cl(1.2 - G.t) : 0; poly(c, [hx + 1, hy + 1, hx + 13, hy + 5], 0, "rgba(0,0,0,.22)", 2.4); poly(c, [hx, hy, hx + 5, hy - 26], 0, INK, 3); poly(c, [hx, hy, hx + 5, hy - 26], 0, "#fff", 1.7); poly(c, [hx + 5, hy - 26, hx + 20, hy - 20 + wave + up, hx + 3, hy - 14], "#e8452c", "#8a1f12", 1); }
  // Eugene sits in his corner and hops when one drops. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !H.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0, [ex, ey] = spot(); if (art.dog.naturalWidth) { dot(c, ex, ey, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, ex - 22, ey - 39 - hop, 46, 40.8); }
  // you and your putter: back with your pull, then through the ball. You walk up to wherever it stopped
  if (G.ph === "aim" || G.ph === "swing") G.stand = [b.x, b.d]; const [bx, by] = at(...(G.stand || W.tee)); {
    const z = 1.02, k = G.ph === "aim" ? -G.back : G.ph === "swing" ? mix(-G.back, .1, G.t / .07) : cl(.1 + G.t * 6, 0, .7), mx = bx - 20, my = by + 4, cheer = G.good && !H.calm ? Math.abs(Math.sin(G.t * 8)) * 7 * cl(1.3 - G.t) : 0; dot(c, mx + 4, my, 10, 3.4, "rgba(0,0,0,.25)");
    if (G.good) man(c, art.us, "stand", 0, mx, my - cheer, z); else man(c, art.us, "lead3", H.calm ? 0 : (G.clock * 3) % 3, mx, my, z);
    if (!G.good) { const px = mx + 14 * z, py = my - 7 * z, qx = bx - 5 + 2 * k, qy = by + 1 - k * 13; poly(c, [px, py, qx, qy], 0, INK, 2.8); poly(c, [px, py, qx, qy], 0, "#dfe7f5", 1.5); poly(c, [qx - 1, qy + 1.2, qx + 4, qy - 1.2], 0, INK, 3.8); poly(c, [qx - 1, qy + 1.2, qx + 4, qy - 1.2], 0, "#dfe7f5", 2.2); }
  }
  // your pull: a rubber band from the ball
  if (G.ph === "aim" && G.aim && G.f) { const [ox, oy] = at(0, 0), [vx, vy] = at(G.aim.vx, G.aim.vd), n = Math.hypot(vx - ox, vy - oy), ux = (ox - vx) / n, uy = (oy - vy) / n, l = Math.min(PULL, G.aim.len) * .55, col = `hsl(${mix(130, 8, cl(G.aim.len / PULL))},85%,52%)`; poly(c, [bx, by, bx + ux * l, by + uy * l], 0, "rgba(14,27,51,.5)", 7); poly(c, [bx, by, bx + ux * l, by + uy * l], 0, col, 4.4); dot(c, bx + ux * l, by + uy * l, 6, 6, "#fff", col, 3); }
  // where your thumb goes, and what it does
  if (G.ph === "aim" && H.guide && !G.f && !G.aim) { const [ux, uy] = S.wide ? [-1, 0] : [0, 1], p = [bx + ux * 13, by + uy * 13]; cue(c, V, G.Q.auto ? [p] : [p, [p[0] + ux * 36, p[1] + uy * 36]], G.Q.auto ? "TAP TO PUTT!" : "PULL BACK!", { t: G.clock, big: H.guide > 1, calm: H.calm, at: S.wide ? [bx + 10, Math.min(V.y1 - 10, by + 34)] : bx > 230 ? [bx - 66, p[1] + 14] : [bx + 66, p[1] + 14] }); }
  // two birds drift over now and then
  if (!H.calm) for (const s of [0, 1]) { const u = (G.clock * .045 + s * .04 + .1) % 1, x = mix(V.x0 - 30, V.x1 + 30, u), y = mix(V.y1 - 40, 90, u) + s * 13, f = Math.sin(G.clock * 9 + s) * 2.4; poly(c, [x - 6 + 9, y + 16, x + 9, y + 14, x + 15, y + 16], 0, "rgba(0,0,0,.16)", 2); poly(c, [x - 6, y - f, x, y, x + 6, y - f], 0, "#fff", 2); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
// for the test: the putt to try from here
export const solve = () => M.solve(G.W, G.ball, G.clock, .3, 72);

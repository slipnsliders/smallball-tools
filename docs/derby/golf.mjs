// Golf: three holes of mini putt, dealt from the 45 in holes.mjs so they change every round. Pull back like a slingshot and let go.
// The holes are worked out flat, as if seen from above (x across, d = how far away), and drawn tipped back: one step away is .6 of a step up the screen.
import { cue } from "./cue.mjs?v=14";
import * as M from "./holes.mjs?v=14";
import { cl, mix, ease, man, fans, mem } from "./kit.mjs?v=14";
const TIP = .6, BR = 4.4, MAX = 6, PULL = 92, FAR = 440;   // MAX = putts before you pick it up, PULL = the longest pull, FAR = how far that one rolls
// see = how much of the roll the dots show, hole = the cup's size, fast = the fastest a ball can go and still drop, hills = how much slopes push, quick = how fast windmills and gates move, open = nothing gets in the way
export const LEVELS = [
  { text: "Tap, and the ball rolls all the way there!", see: 1, hole: 15, fast: 999, auto: 1, open: 1 },
  { text: "3 new holes every time. Pull back, line up the dots, let go!", see: .8, hole: 13, fast: 130, hills: .7, quick: .7 },
  { text: "Real hills, quicker windmills, and fewer dots.", see: .42, hole: 10.5, fast: 105, hills: 1, quick: 1 },
  { text: "Small cups, fast windmills, and hardly any dots.", see: .2, hole: 9.2, fast: 90, hills: 1.15, quick: 1.25 }
];
const PTS = [0, 5, 3, 2, 1, 1, 1], WORD = ["", "HOLE IN 1!", "In two!", "In three!", "It's in!", "It's in!", "It's in!"];
export const sport = {
  id: "golf", board: "mini", name: "Golf", icon: "⛳", title: "Golf: mini putt", tries: 3, cost: 3, hot: 5, unit: "hole", pitch: "3 holes out of 45. Can you get a hole in one?", hint: "Pull back, then let go", hint0: "Pull back or tap!", LEVELS, turn, down, move, up, key, step, draw, paintField, bare: true, view: (v) => { V = v; }, wall: (v) => wall(v),
  intro: (n) => ["Hole " + (n + 1), G.W.n], stars: (pts) => (pts > 9 ? 3 : pts > 5 ? 2 : 1), recap: (d) => { const n = d.filter((x) => x > 4).length; return n ? n + (n > 1 ? " holes in one!" : " hole in one!") : "Hole in one is 5 points."; }
};

let G = null, V = null;
export const now = () => G;
const wall = (v = V) => Math.max(54, v.by - 172), at = (x, d) => [x, V.by - 4 - d * TIP], size = (d) => 1 - d * .0011;
// the next hole: all 45 come up before one comes back, even if you stop and play again tomorrow
function deal() { let L = mem.get("mini", []); L = Array.isArray(L) ? L.filter((i) => M.HOLES[i]) : []; if (!L.length) L = M.HOLES.map((_, i) => i).sort(() => Math.random() - .5); const i = L.pop(); mem.set("mini", L); return i; }
export function turn(lvl, dots, pick) {
  const Q = LEVELS[lvl], i = pick ?? (dots ? deal() : Math.floor(Math.random() * M.HOLES.length)), W = M.build(M.HOLES[i], Math.random() < .5 ? -1 : 1, Q);
  return (G = { lvl, Q, i, W, ph: "aim", t: 0, clock: 0, n: 0, fx: [], shake: 0, rate: 1, ball: { x: W.tee[0], d: W.tee[1], vx: 0, vd: 0 }, trail: [], spin: 0, back: 0, gone: 0 });
}
// ── the pull: the farther back, the farther it rolls ──
function plan(p, a) { let dx = a.x - p.x, dd = (p.y - a.y) / TIP; const len = Math.hypot(dx, dd * TIP); if (len < 9) return null; const n = Math.hypot(dx, dd), v = M.speedFor(Math.pow(cl(len / PULL), 1.3) * FAR); return { vx: dx / n * v, vd: dd / n * v, len }; }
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
function look(a) { const b = { x: G.ball.x, d: G.ball.d, vx: a.vx, vd: a.vd }, L = []; let way = 0; const all = (a.vx ** 2 + a.vd ** 2) / 2 / M.SLOW * G.Q.see + 12; for (let i = 0; i < 1100 && way < all; i++) { const x = b.x, d = b.d, r = M.roll(G.W, b, M.DT, 0, true); if (r === "water" || r === "cup") { L.push([b.x, b.d]); break; } if (r === "pipe") { L.push([b.x, b.d]); continue; } const s = Math.hypot(b.x - x, b.d - d); if (s < .02) break; if (Math.floor((way + s) / 9) !== Math.floor(way / 9)) L.push([b.x, b.d]); way += s; } return L; }
export function putt(vx, vd) { const pow = cl(Math.hypot(vx, vd) / 230), b = G.ball; if (G.ph !== "aim") return; G.n++; Object.assign(G, { ph: "swing", t: 0, pow, go: [vx, vd], back: Math.max(G.back, .35 + pow * .4), f: null, tee: [b.x, b.d], trail: [], roll: 0 }); b.lip = 0; G.host.say(); }
// T-Ball: every tap rolls it farther along the way, around everything, until it drops
const spotAt = (s) => { const P = G.W.way; for (let i = 1; i < P.length; i++) { const n = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= n) return [mix(P[i - 1][0], P[i][0], s / n), mix(P[i - 1][1], P[i][1], s / n)]; s -= n; } return P[P.length - 1]; };
const whole = () => G.W.way.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - G.W.way[i][0], p[1] - G.W.way[i][1]), 0);
function glide() { const all = whole(), step = all / Math.min(3, Math.ceil(all / 130)); G.n++; Object.assign(G, { ph: "swing", t: 0, pow: .5, go: null, back: .5, f: null, trail: [], from: G.gone, to: Math.min(all, G.gone + step + 1) }); G.host.say(); }
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); const H = G.host, b = G.ball, W = G.W; if (G.told) G.end += dt;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "aim") { G.back = mix(G.back, G.aim ? cl(G.aim.len / PULL) : 0, Math.min(1, dt * 16)); return; }
  G.t += dt;
  if (G.ph === "swing") { if (G.t < .07) return; G.ph = G.go ? "roll" : "glide"; G.t = 0; if (G.go) [b.vx, b.vd] = G.go; H.noise("putt", G.pow); H.buzz(12); }
  if (G.ph === "glide") { const T = .55 + (G.to - G.from) / 210, u = cl(G.t / T), [x, d] = spotAt(mix(G.from, G.to, 1 - (1 - u) ** 2)); G.spin += Math.hypot(x - b.x, d - b.d) * .2; b.x = x; b.d = d; trace(); if (u >= 1) { G.gone = G.to; if (G.gone >= whole() - 2) drop(); else { G.ph = "aim"; H.say("", "Tap again!"); } } return; }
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
  if (G.ph === "drop" && G.t > .16) { const [x, y] = at(...W.cup), ace = G.n === 1; G.ph = "done"; G.t = 0; G.good = 1; G.how = "in"; G.shake = .35; party(x, y - rise(...W.cup), ace ? 60 : 28); G.told = 1; G.end = 0; H.noise("chime", .4); H.bam(x, y - 38 - rise(...W.cup), ace); H.done(G.Q.auto ? 3 : PTS[G.n], G.Q.auto ? "It's in!" : WORD[G.n], ""); }
  if (G.ph === "done" && G.t > (G.good ? 1.5 : 1.3)) { G.ph = "over"; H.next(); }
}
function trace() { const b = G.ball, L = G.trail[G.trail.length - 1]; if (!L || Math.hypot(L[0] - b.x, L[1] - b.d) > 5) { G.trail.push([b.x, b.d]); if (G.trail.length > 60) G.trail.shift(); } }
function drop() { const b = G.ball; G.ph = "drop"; G.t = 0; G.rate = 1; G.from = [b.x, b.d]; G.host.noise("cup"); G.host.buzz(30); }
function again() { G.ph = "aim"; G.t = 0; G.aim = null; G.rate = 1; G.trail = []; G.host.say("", "Putt " + (G.n + 1)); }
function pickup() { G.ph = "done"; G.t = 0; G.good = 0; G.how = "miss"; G.told = 1; G.end = 0; G.host.done(0, "Tough hole!", "Pick it up. Next one!"); }
function stop() { const b = G.ball; b.vx = b.vd = 0; if (G.n >= MAX) return pickup(); const close = G.near < G.W.hole + 8; G.near = 999; again(); if (close) G.host.say("So close!", "Putt " + (G.n + 1)); }
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 110; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#8e4bb8"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// how high the ground is here (hills up, bowls down)
const tall = (z) => (z.k === "volcano" ? 17 : z.push > 0 ? z.r * .3 : -z.r * .1), humpAt = (z, n) => { const flat = z.k === "volcano" ? G.W.hole + 1 : 0; return tall(z) * (.5 + .5 * Math.cos(Math.PI * cl((n - flat) / (z.r - flat)))); };
function rise(x, d) { let h = 0; for (const z of G.W.zones) if (z.k === "hill" || z.k === "volcano") { const n = Math.hypot(x - z.x, d - z.d); if (n < z.r) h += humpAt(z, n); } return h; }
// The still parts, painted once for each screen size: sky, trees and rough, then the fans in two layers that take turns jumping
function paintField(c, v, layer) {
  const { x0, x1, y0, y1 } = v, w = wall(v); if (layer) return fans(c, { x0, x1, y0: w - 26 }, layer, w - 9);
  let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, sky = c.createLinearGradient(0, y0, 0, w); sky.addColorStop(0, "#4fa3e0"); sky.addColorStop(1, "#c9e8f7"); c.fillStyle = sky; c.fillRect(x0, y0, x1 - x0, w - y0);
  for (let i = 0; i < 5; i++) { const x = mix(x0, x1, R()), y = mix(y0 + 10, w - 80, R()); if (y > y0) for (let k = 0; k < 4; k++) dot(c, x + k * 11 - 16, y + (k % 2) * -4, 12, 7, "rgba(255,255,255,.8)"); }
  for (const [hgt, col] of [[58, "#2f7a45"], [44, "#23663a"]]) for (let x = x0 - 10; x < x1 + 20; x += 13 + R() * 9) { const r = 13 + R() * 9, y = w - hgt + R() * 14; dot(c, x, y, r, r * 1.05, col); c.fillStyle = col; c.fillRect(x - r, y, r * 2, w - y); }
  c.fillStyle = "#1c5530"; c.fillRect(x0, w - 30, x1 - x0, 30); c.fillStyle = "#2f8a45"; c.fillRect(x0, w, x1 - x0, y1 - w); c.fillStyle = "#f7fafc"; for (let x = Math.ceil(x0 / 26) * 26; x < x1; x += 26) c.fillRect(x, w - 6, 2, 10); poly(c, [x0, w - 4, x1, w - 4], 0, "#f7fafc", 1.2);
  for (let i = 0; i < 2600; i++) { c.fillStyle = R() < .5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.09)"; c.fillRect(mix(x0, x1, R()), mix(w + 5, y1, R()), 1.2, 2.2); }
  for (const s of [-1, 1]) dot(c, 200 + s * 196, w + 34, 32, 10, "#ecd9a0", "#c9b06f", 2);   // sand
}
// each hole gets its own carpet
const CARPET = [["#5cbf60", "#54b558"], ["#45b7a0", "#3eab95"], ["#5aa9e6", "#519fdc"], ["#e59a55", "#dc904b"], ["#a884dc", "#9e79d3"]], WOOD = "#a8662f", LITE = "#d99a56", DARK = "#5c3413";
const way = (c, P, up = 0) => { c.beginPath(); P.forEach((p, i) => { const [x, y] = at(...p); c[i ? "lineTo" : "moveTo"](x, y - up); }); c.closePath(); };
function crate(c, x0, d0, x1, d1, h, top = LITE, front = WOOD) { const y0 = at(0, d0)[1], y1 = at(0, d1)[1]; c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x0 + 2, y1, x1 - x0 + 2, y0 - y1 + 2); c.fillStyle = front; c.fillRect(x0, y0 - h, x1 - x0, h); c.fillStyle = top; c.fillRect(x0, y1 - h, x1 - x0, y0 - y1); c.strokeStyle = DARK; c.lineWidth = 1.2; c.strokeRect(x0, y1 - h, x1 - x0, y0 - y1 + h); c.beginPath(); c.moveTo(x0, y0 - h); c.lineTo(x1, y0 - h); c.stroke(); }
// everything that lies flat
function ground(c) {
  const W = G.W, calm = G.host.calm, [A, B] = CARPET[G.i % 5]; c.lineJoin = "round"; way(c, W.edge, -4); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 11; c.stroke();
  c.save(); way(c, W.edge); c.fillStyle = A; c.fill(); c.clip(); c.fillStyle = B; for (let d = 0; d < 260; d += 32) c.fillRect(100, at(0, d + 16)[1], 200, 16 * TIP);
  if (W.lean[0] || W.lean[1]) for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) { const [ax, ad] = [W.lean[0], -W.lean[1]], n = Math.hypot(ax, ad), go = calm ? .5 : (G.clock * (.25 + n / 60) + q * .37 + r * .61) % 1; arrow(c, 122 + q * 26 + (r % 2) * 13 + ax / n * (go - .5) * 30, 14 + r * 36 + ad / n * (go - .5) * 30, ax, ad, 3.6, `rgba(14,40,60,${Math.sin(go * Math.PI) * .6})`); }
  let mouths = 0; for (const z of W.zones) { const [X, Y] = at(z.x ?? 0, z.d ?? 0);
    if (z.k === "pond") { dot(c, X, Y, z.a + 3, (z.b + 3) * TIP, "#d8c48a"); dot(c, X, Y, z.a, z.b * TIP, "#2f8fd6", "#1f6fb0", 1.4); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const s = calm ? 0 : Math.sin(G.clock * 1.6 + i * 2) * 4; c.beginPath(); c.ellipse(X + (i - 1) * z.a * .42 + s, Y + (i % 2 ? -.3 : .25) * z.b * TIP, z.a * .2, 1.6, 0, 3.4, 6); c.stroke(); } }
    else if (z.k === "sand") { dot(c, X, Y, z.a, z.b * TIP, "#ecd9a0", "#c9b06f", 1.6); c.fillStyle = "rgba(150,120,60,.4)"; for (let i = 0; i < 14; i++) { const a = i * 2.4, k = Math.sqrt(i / 15) * .85; c.fillRect(X + Math.cos(a) * z.a * k, Y + Math.sin(a) * z.b * TIP * k, 1.4, 1.1); } }
    else if (z.k === "fast") { const y0 = at(0, z.d0)[1], y1 = at(0, z.d1)[1]; c.fillStyle = "#1f6fd0"; c.fillRect(z.x0, y1, z.x1 - z.x0, y0 - y1); c.save(); c.beginPath(); c.rect(z.x0, y1, z.x1 - z.x0, y0 - y1); c.clip(); for (let i = -1; i < 5; i++) arrow(c, (z.x0 + z.x1) / 2, z.d0 + ((i + (calm ? 0 : G.clock * 1.8 % 1)) * 17), z.ax, z.ad, 9, "#ffd84a", 3.4); c.restore(); }
    else if (z.k === "pipe") { const col = ["#e8452c", "#f2b705", "#8e4bb8"][mouths++ % 3]; for (const [x, d] of [[z.x, z.d], [z.X, z.D]]) { const [p, q] = at(x, d); dot(c, p, q, 13, 13 * TIP, col, INK, 1.4); dot(c, p, q, 9, 9 * TIP, "#101a2e"); } arrow(c, z.X + z.vx * 20, z.D + z.vd * 20, z.vx, z.vd, 4.4, col, 2.6); }
    else { const N = 9, up = z.push > 0, flat = z.k === "volcano" ? W.hole + 1 : 0; for (let i = 0; i <= N; i++) { const n = z.r - (z.r - flat) * i / N, k = i / N; dot(c, X, Y - humpAt(z, n), n, n * TIP, z.k === "volcano" ? `rgb(${Math.round(mix(120, 196, k))},${Math.round(mix(72, 92, k))},${Math.round(mix(52, 48, k))})` : up ? `rgba(255,255,255,${.045 + .02 * k})` : `rgba(10,40,60,${.05 + .015 * k})`, i ? 0 : "rgba(14,40,60,.25)", 1); }
      if (z.k === "volcano") for (let i = 0; i < 5; i++) { const a = i * 1.26 + .5, X1 = X + Math.cos(a) * (flat + 1), Y1 = Y - 17 + Math.sin(a) * (flat + 1) * TIP; poly(c, [X1, Y1, X + Math.cos(a) * z.r * .66, Y - 8 + Math.sin(a) * z.r * .62 * TIP], 0, "#ff7a2a", 3.4); }
      else for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, go = calm ? .5 : (G.clock * .7 + i * .13) % 1, n = z.r * (up ? mix(.3, .9, go) : mix(.95, .3, go)), x = z.x + Math.cos(a) * n, d = z.d + Math.sin(a) * n; c.save(); c.translate(0, -humpAt(z, n)); arrow(c, x, d, Math.cos(a) * (up ? 1 : -1), Math.sin(a) * (up ? 1 : -1), 3.4, `rgba(14,40,60,${Math.sin(go * Math.PI) * .6})`); c.restore(); } }
  }
  c.restore(); way(c, W.edge); c.strokeStyle = DARK; c.lineWidth = 7.6; c.stroke(); way(c, W.edge, 1.5); c.strokeStyle = WOOD; c.lineWidth = 5.6; c.stroke(); way(c, W.edge, 3); c.strokeStyle = LITE; c.lineWidth = 3; c.stroke();
  dot(c, ...at(...W.tee), 8, 8 * TIP, "rgba(255,255,255,.35)", "#fff", 1.2);
}
const INK = "#12294d";
function arrow(c, x, d, ax, ad, z, col, w = 1.9) { const [X, Y] = at(x, d); c.save(); c.translate(X, Y); c.rotate(Math.atan2(-ad * TIP, ax)); c.beginPath(); c.moveTo(-z * .5, -z); c.lineTo(z * .5, 0); c.lineTo(-z * .5, z); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); c.restore(); }
// everything that stands up. Each one knows how far away it is, so the ball can go behind it
function standing(c, m, seeThrough) {
  const t = G.clock, [X, Y] = at(m.x ?? 0, m.d ?? 0); c.save();
  if (m.k === "block") crate(c, m.x0, m.d0, m.x1, m.d1, 7);
  else if (m.k === "post") { const hit = G.bop && Math.hypot(G.bop.x - m.x, G.bop.d - m.d) < m.r + 9 ? cl(1 - (t - G.bop.t) * 5) : 0, r = m.r * (1 + hit * .25); dot(c, X + 2, Y + 2, r, r * TIP, "rgba(0,0,0,.25)"); c.fillStyle = "#b52a1a"; c.fillRect(X - r, Y - 9, r * 2, 9); dot(c, X, Y, r, r * TIP, "#b52a1a"); dot(c, X, Y - 9, r, r * TIP, hit ? "#ffd84a" : "#e8452c", INK, 1.2); dot(c, X, Y - 9, r * .5, r * .5 * TIP, "#fff"); }
  else if (m.k === "log") { const x = G.W.open ? m.x : M.logAt(m, t), y = Y - 5, a = m.len / 2; dot(c, X, Y, m.far + a, 3, "rgba(18,41,77,.22)"); c.lineCap = "round"; for (const [w, col, o] of [[15, DARK, 0], [12, "#9a5f2c", 0], [4, "#c98b4c", -2.6]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - a, y + o); c.lineTo(x + a, y + o); c.stroke(); } dot(c, x + a, y, 3.6, 5, "#e2b57c", DARK, 1); }
  else if (m.k === "spin") { const a = G.W.open ? 0 : M.arm(m, t), x = Math.cos(a) * m.len, y = Math.sin(a) * m.len * TIP; poly(c, [X - x, Y + y + 3, X + x, Y - y + 3], 0, "rgba(0,0,0,.25)", 8); poly(c, [X - x, Y + y - 5, X + x, Y - y - 5], 0, INK, 9); poly(c, [X - x, Y + y - 5, X + x, Y - y - 5], 0, "#f2b705", 6); poly(c, [X - x * .3, Y + y * .3 - 5, X + x * .3, Y - y * .3 - 5], 0, "#e8452c", 6); dot(c, X, Y - 6, 6, 4.4, "#fff", INK, 1.4); }
  else {   // a windmill or a castle, with a door in the middle
    const y = at(0, m.d0)[1], D = M.DOOR, k = G.W.open ? 0 : cl(M.gate(m, t)), w = 25; if (m.half > w) for (const s of [-1, 1]) crate(c, s < 0 ? m.x - m.half : m.x + w, m.d0, s < 0 ? m.x - w : m.x + m.half, m.d1, 9, m.k === "mill" ? LITE : "#b9c2d4", m.k === "mill" ? WOOD : "#8e99b0"); if (seeThrough) c.globalAlpha = .42;
    const door = () => { c.beginPath(); c.moveTo(X - D + 1, y); c.lineTo(X - D + 1, y - 10); c.arc(X, y - 10, D - 1, Math.PI, 0); c.lineTo(X + D - 1, y); c.closePath(); };
    if (m.k === "mill") {
      poly(c, [X - w, y, X - 18, y - 48, X + 18, y - 48, X + w, y], "#f4ead2", INK, 1.6); for (let i = 1; i < 4; i++) poly(c, [X - w + i * 1.7, y - i * 12, X + w - i * 1.7, y - i * 12], 0, "rgba(120,90,50,.28)", 1); poly(c, [X - 22, y - 47, X, y - 66, X + 22, y - 47], "#e8452c", INK, 1.6); door(); c.fillStyle = "#1a2338"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
      const a = G.W.open ? .78 : m.speed * .9 * t, hy = y - 42; for (let i = 0; i < 4; i++) { const q = a + i * Math.PI / 2; c.save(); c.translate(X, hy); c.rotate(q); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.rect(-1.4, 3, 9, 37); c.fill(); c.stroke(); c.fillStyle = i % 2 ? "#4fc1f0" : "#f2b705"; c.fillRect(0, 18, 6.4, 20); c.restore(); } dot(c, X, hy, 4, 4, "#e8452c", INK, 1.3);
    } else {
      c.fillStyle = "#b9c2d4"; c.strokeStyle = INK; c.lineWidth = 1.6; c.fillRect(X - 18, y - 32, 36, 32); c.strokeRect(X - 18, y - 32, 36, 32); for (let i = 0; i < 4; i++) { c.fillRect(X - 17 + i * 9.6, y - 37, 5.6, 6); c.strokeRect(X - 17 + i * 9.6, y - 37, 5.6, 6); }
      for (const s of [-1, 1]) { const x = X + s * 21 - 6.5; c.fillStyle = "#cdd5e4"; c.fillRect(x, y - 46, 13, 46); c.strokeRect(x, y - 46, 13, 46); poly(c, [x - 2, y - 46, x + 6.5, y - 61, x + 15, y - 46], "#1f6fd0", INK, 1.6); c.fillStyle = INK; c.fillRect(x + 5, y - 36, 3, 7); }
      door(); c.fillStyle = "#1a2338"; c.fill(); c.save(); door(); c.clip(); c.strokeStyle = "#dfe7f5"; c.lineWidth = 2; const h = 24 * k; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(X + i * 5.4, y - 24); c.lineTo(X + i * 5.4, y - 24 + h); c.stroke(); } for (let q = 4; q < h; q += 7) { c.beginPath(); c.moveTo(X - D, y - 24 + q); c.lineTo(X + D, y - 24 + q); c.stroke(); } c.restore(); door(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
    }
  } c.restore();
}
function draw(c, art) {
  const H = G.host, W = G.W, b = G.ball, hot = H.streak >= 3, [hx, hy0] = at(...W.cup), hy = hy0 - rise(...W.cup), sz = size(W.cup[1]), hr = W.hole * sz, done = G.ph === "done" || G.ph === "over", drop = G.ph === "drop" || (G.good && done);
  ground(c); dot(c, hx, hy, hr, hr * TIP, "#0b2415", "#fff", 1.4);
  // Eugene sits by the first hole's sign and hops when one drops. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !H.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0, ex = V.x0 < 30 ? 44 : 92, ey = V.x0 < 30 ? V.by - 20 : V.by + 32; if (art.dog.naturalWidth) { dot(c, ex, ey, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, ex - 22, ey - 39 - hop, 46, 40.8); }
  const L = [], wave = H.calm ? 0 : Math.sin(G.clock * 4) * 1.6, ballY = () => { const [x, y] = at(b.x, b.d); return [x, y - 2 - rise(b.x, b.d)]; };
  for (const m of W.items) if (/block|post|log|spin|mill|castle/.test(m.k)) L.push([m.d0 ?? m.d, () => standing(c, m, b.d > m.d0 && b.d < m.d + 110 && Math.abs(b.x - m.x) < 34)]);
  L.push([W.cup[1] + .1, () => { const up = G.good && !H.calm ? Math.sin(G.t * 18) * 3 * cl(1.2 - G.t) : 0; poly(c, [hx, hy, hx, hy - 52], 0, INK, 3); poly(c, [hx, hy, hx, hy - 52], 0, "#fff", 1.7); poly(c, [hx + 1, hy - 51, hx + 21, hy - 45 + wave + up, hx + 1, hy - 38], "#e8452c", "#8a1f12", 1); }]);
  // your line: where it will roll, as far as you can see
  if (G.ph === "aim" && G.aim && G.dots) G.dots.forEach(([x, d], i) => { const [X, Y] = at(x, d), k = 1 - i / (G.dots.length + 4), y = Y - rise(x, d); dot(c, X, y, 2.2 + 1.3 * k, 1.8 + k, INK); dot(c, X, y, 1.2 + 1.4 * k, 1 + 1.1 * k, "#fff"); });
  for (let i = 1; i < G.trail.length; i++) { const [X, Y] = at(...G.trail[i]); dot(c, X, Y - rise(...G.trail[i]), 1.8, 1.3, hot ? "rgba(255,140,40,.6)" : "rgba(255,255,255,.45)"); }
  // you and your putter: back with your pull, then through the ball. You walk up to wherever it stopped
  const from = G.ph === "aim" ? [b.x, b.d] : G.ph === "swing" ? [b.x, b.d] : (G.stand || G.tee || [b.x, b.d]); if (G.ph === "aim" || G.ph === "swing") G.stand = [b.x, b.d];
  L.push([from[1] + 1, () => {
    const s = size(from[1]), z = (1.75 + (V.by - 229) / 320) * s * .94, k = G.ph === "aim" ? -G.back : G.ph === "swing" ? mix(-G.back, .1, G.t / .07) : cl(.1 + G.t * 6, 0, .7), [bx, y0] = at(...from), by = y0 - rise(...from), mx = bx - 33 * z / 1.75 - 3, my = by + 6, cheer = G.good && !H.calm ? Math.abs(Math.sin(G.t * 8)) * 7 * cl(1.3 - G.t) : 0; dot(c, mx + 8, my, 17 * s, 5 * s, "rgba(0,0,0,.25)");
    if (G.good) man(c, art.us, "stand", 0, mx, my - cheer, z); else man(c, art.us, "lead3", H.calm ? 0 : (G.clock * 3) % 3, mx, my, z);
    if (!G.good) { const px = mx + 14 * z, py = my - 7 * z, qx = bx - 7 + 3 * k, qy = by + 1 - k * 22; poly(c, [px, py, qx, qy], 0, INK, 3.4); poly(c, [px, py, qx, qy], 0, "#dfe7f5", 1.8); poly(c, [qx - 1, qy + 1.5, qx + 5, qy - 1.5], 0, INK, 4.6); poly(c, [qx - 1, qy + 1.5, qx + 5, qy - 1.5], 0, "#dfe7f5", 2.6); }
  }]);
  const ball = (x, y, r) => { dot(c, x + 1.5, y + r * .7, r, r * .5, "rgba(0,0,0,.28)"); if (hot && G.ph !== "drop") dot(c, x, y, r + 2.6, r + 2.6, "rgba(255,120,30,.45)"); dot(c, x, y, r, r, "#fff", "#41506b", 1); dot(c, x + Math.cos(G.spin) * r * .45, y + Math.sin(G.spin) * r * .45, r * .16, r * .16, "#9fb0c6"); };
  L.push([b.d, () => { if (G.ph === "wet") return; if (!drop) ball(...ballY(), BR * size(b.d) * 1.08); else if (G.ph === "drop") { const u = cl(G.t / .16), [x, y] = at(mix(G.from[0], W.cup[0], u), mix(G.from[1], W.cup[1], u)); c.save(); c.beginPath(); c.rect(hx - 60, hy - 90, 120, 90 + hr * TIP); c.clip(); ball(x, y - rise(...G.from) - 2 + u * u * 7, BR * sz * (1 - u * .3)); c.restore(); } }]);
  L.sort((a, z) => z[0] - a[0]).forEach((q) => q[1]());
  // your pull: a rubber band from the ball
  const [bx, by] = ballY(); if (G.ph === "aim" && G.aim && G.f) { const n = Math.hypot(G.aim.vx, G.aim.vd * TIP), ux = -G.aim.vx / n, uy = G.aim.vd * TIP / n, l = Math.min(PULL, G.aim.len) * .5, col = `hsl(${mix(130, 8, cl(G.aim.len / PULL))},85%,52%)`; poly(c, [bx, by, bx + ux * l, by + uy * l], 0, "rgba(14,27,51,.5)", 7); poly(c, [bx, by, bx + ux * l, by + uy * l], 0, col, 4.4); dot(c, bx + ux * l, by + uy * l, 6, 6, "#fff", col, 3); }
  // where your thumb goes, and what it does
  if (G.ph === "aim" && H.guide && !G.f && !G.aim) { const y = by + 13; cue(c, V, G.Q.auto ? [[bx, y]] : [[bx, y], [bx, y + 38]], G.Q.auto ? "TAP TO PUTT!" : "PULL BACK!", { t: G.clock, big: H.guide > 1, calm: H.calm, at: bx > 230 ? [bx - 66, y + 16] : [bx + 66, y + 16] }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
// for the test: the putt to try from here
export const solve = () => M.solve(G.W, G.ball, G.clock, .3, 72);

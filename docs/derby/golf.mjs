// Golf: one putt. Pull back like a slingshot and let go. The green tilts, the little arrows run downhill, and the ball drifts with them.
// The green is worked out flat, as if seen from above (x across, d = how far away), and drawn tipped back: one step away is .6 of a step up the screen.
import { cue } from "./cue.mjs?v=12";
import { cl, mix, ease, man, fans } from "./kit.mjs?v=12";
const TIP = .6, SLOW = 62, BR = 4.4, DT = 1 / 120;   // SLOW = how fast the grass stops a ball
// tilt = how hard the green leans (from, to), hill = up or down hill as well, twist = the lean can change halfway, see = how much of the roll the dots show, hole = its size, fast = the fastest a ball can go and still drop
export const LEVELS = [
  { text: "Pull back or tap. It rolls right in!", tilt: [0, 0], see: 1, hole: 15, fast: 999, auto: 1 },
  { text: "Pull back, line up the dots, and let go!", tilt: [7, 15], see: .8, hole: 13, fast: 130 },
  { text: "The arrows run downhill. Aim up the hill and let it drift.", tilt: [15, 25], see: .42, hole: 10.5, fast: 105 },
  { text: "Big slopes that can turn halfway, and hardly any dots.", tilt: [23, 35], hill: 13, twist: .5, see: .2, hole: 9.2, fast: 90 }
];
export const sport = { id: "golf", name: "Golf", icon: "⛳", title: "Golf: the putt", tries: 10, hint: "Pull back, then let go", hint0: "Pull back or tap!", LEVELS, turn, down, move, up, key, step, draw, paintField, bare: true, view: (v) => { V = v; }, wall: (v) => wall(v) };

let G = null, V = null;
export const now = () => G;
const wall = (v = V) => Math.max(54, v.by - 172), at = (x, d) => [x, V.by - 4 - d * TIP], size = (d) => 1 - d * .0011;
const rnd = (a, b) => a + (b - a) * Math.random(), either = () => (Math.random() < .5 ? -1 : 1);
function turn(lvl, dots = []) {
  const Q = LEVELS[lvl], s = either(), far = lvl === 0 ? rnd(95, 120) : rnd(118, 168), hx = 200 + either() * rnd(0, lvl ? 48 : 14);
  return (G = { lvl, Q, ph: "aim", t: 0, clock: 0, fx: [], shake: 0, rate: 1, ball: { x: 200, d: 0, vx: 0, vd: 0 }, hole: { x: hx, d: far }, sx: s * rnd(...Q.tilt), sd: Q.hill ? rnd(-Q.hill, Q.hill * .6) : 0, turnAt: Q.twist && Math.random() < Q.twist ? far * .55 : 0, trail: [], spin: 0, near: 999, back: 0 });
}
// which way downhill is, and how steep, at this distance
const lean = (d) => [G.turnAt ? G.sx * cl((G.turnAt - d) / 26 + .5, 0, 1) * 1.25 - G.sx * .85 * cl((d - G.turnAt) / 26 + .5, 0, 1) : G.sx, G.sd];
function roll(b, dt) { const v = Math.hypot(b.vx, b.vd), [ax, ad] = lean(b.d), k = cl(v / 26), n = Math.max(0, v - SLOW * dt) / (v || 1); b.vx = b.vx * n + ax * k * dt; b.vd = b.vd * n - ad * k * dt; b.x += b.vx * dt; b.d += b.vd * dt; }
// ── the pull: the farther back, the farther it rolls ──
const speedFor = (dist) => Math.sqrt(2 * SLOW * dist);
function plan(p, a) { let dx = a.x - p.x, dd = (p.y - a.y) / TIP; if (dd < 0) { dx = -dx; dd = -dd; } const len = Math.hypot(dx, dd * TIP); if (len < 9) return null; const n = Math.hypot(dx, dd), v = speedFor(cl(len / 82, 0, 1) * 265); return { vx: dx / n * v, vd: dd / n * v, len }; }   // pushing forward works too
function down(p) { if (G.ph !== "aim") return; G.f = p; G.aim = null; G.keys = null; }
function move(p) { if (G.ph !== "aim" || !G.f) return; const was = G.aim ? Math.floor(G.aim.len / 9) : 0; G.aim = plan(p, G.f); G.dots = G.aim && look(G.aim); if (G.aim && Math.floor(G.aim.len / 9) !== was) G.host.noise("tick", cl(G.aim.len / 90) * .6); }
function up(gone) { if (G.ph !== "aim" || !G.f) return; const a = G.aim; G.f = null; if (gone) { G.aim = null; return; } if (G.Q.auto) return putt(...sure()); if (a) putt(a.vx, a.vd); }
function sure() { const { x, d } = G.hole, n = Math.hypot(x - 200, d), v = speedFor(n + 14); return [(x - 200) / n * v, d / n * v]; }
function key(k) {
  if (G.ph !== "aim") return false; const n = Math.hypot(G.hole.x - 200, G.hole.d), K = G.keys || (G.keys = { a: Math.atan2(G.hole.x - 200, G.hole.d), n: n * 1.12 }), d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, 7], ArrowDown: [0, -7] }[k], go = k === " " || k === "Enter"; if (!d && !go) return false;
  if (d) { K.a = cl(K.a + d[0], -1, 1); K.n = cl(K.n + d[1], 30, 265); } const v = speedFor(K.n); G.aim = { vx: Math.sin(K.a) * v, vd: Math.cos(K.a) * v, len: K.n / 265 * 82 }; G.dots = look(G.aim); if (go) putt(...(G.Q.auto ? sure() : [G.aim.vx, G.aim.vd])); return true;
}
function look(a) { const b = { x: 200, d: 0, vx: a.vx, vd: a.vd }, L = []; let way = 0; const all = (a.vx ** 2 + a.vd ** 2) / 2 / SLOW * G.Q.see + 12; for (let i = 0; i < 900 && way < all; i++) { const x = b.x, d = b.d; roll(b, DT); const s = Math.hypot(b.x - x, b.d - d); if (s < .02) break; if (Math.floor((way + s) / 9) !== Math.floor(way / 9)) L.push([b.x, b.d]); way += s; } return L; }
export function putt(vx, vd) { const pow = cl(Math.hypot(vx, vd) / 180); Object.assign(G, { ph: "swing", t: 0, pow, go: [vx, vd], back: Math.max(G.back, .35 + pow * .4), f: null }); }
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); const H = G.host, b = G.ball, h = G.hole; if (G.told) G.end += dt;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "aim") { G.back = mix(G.back, G.aim ? cl(G.aim.len / 82) : 0, Math.min(1, dt * 16)); return; }
  G.t += dt;
  if (G.ph === "swing") { if (G.t < .07) return; G.ph = "roll"; G.t = 0; [b.vx, b.vd] = G.go; H.noise("putt", G.pow); H.buzz(12); }
  if (G.ph === "roll") {
    const v0 = Math.hypot(b.vx, b.vd), gap0 = Math.hypot(b.x - h.x, b.d - h.d); G.rate = !H.calm && gap0 < 30 && v0 < G.Q.fast * 1.25 && !G.lip ? .5 : 1;   // near the hole, time slows down
    for (let left = dt * G.rate; left > 0 && G.ph === "roll"; left -= DT) {
      roll(b, Math.min(left, DT)); const dx = h.x - b.x, dd = h.d - b.d, gap = Math.hypot(dx, dd), v = Math.hypot(b.vx, b.vd); G.near = Math.min(G.near, gap); G.spin += v * DT * .2;
      if (gap < G.Q.hole) {
        if (v < G.Q.fast * (1 - .45 * gap / G.Q.hole)) { G.ph = "drop"; G.t = 0; G.from = [b.x, b.d]; const side = v ? Math.abs(dx * b.vd - dd * b.vx) / v : 0; G.pure = side < G.Q.hole * .3; H.noise("cup"); H.buzz(30); break; }
        if (!G.lip && gap > G.Q.hole * .35) { G.lip = 1; const s = Math.sign(dx * b.vd - dd * b.vx) || 1, c = Math.cos(.7 * s), q = Math.sin(.7 * s), [x, d] = [b.vx, b.vd]; b.vx = (x * c + d * q) * .7; b.vd = (d * c - x * q) * .7; H.noise("rim"); H.buzz(12); }   // too fast: it catches the edge and spins out
      }
      if (v < 2.5 || b.d > 262 || b.d < -40 || Math.abs(b.x - 200) > 170) { G.ph = "done"; G.t = 0; miss(); }
    }
    const [x, d] = [b.x, b.d], L = G.trail[G.trail.length - 1]; if (!L || Math.hypot(L[0] - x, L[1] - d) > 5) { G.trail.push([x, d]); if (G.trail.length > 60) G.trail.shift(); } return;
  }
  if (G.ph === "drop" && G.t > .16) { G.ph = "done"; G.t = 0; G.good = 1; G.how = "in"; const [x, y] = at(h.x, h.d); G.shake = .35; party(x, y, G.pure ? 55 : 28); G.told = 1; G.end = 0; H.noise("chime", .4); H.bam(x, y - 34, G.pure); H.done(G.pure ? 2 : 1, G.pure ? "DEAD CENTER!" : G.lip ? "It fell in!" : "It's in!", ""); }
  if (G.ph === "done" && G.t > (G.good ? 1.35 : 1.1)) { G.ph = "over"; H.next(); }
}
function miss() {
  const b = G.ball, h = G.hole, H = G.host, n = Math.hypot(h.x - 200, h.d), ux = (h.x - 200) / n, ud = h.d / n, along = (b.x - 200) * ux + b.d * ud; G.how = "miss"; G.told = 1; G.end = 0;
  const [sx] = lean(h.d * .5), side = Math.sign((b.x - 200) * ud - b.d * ux), short = along < n - G.Q.hole; const near = G.near < G.Q.hole + 7;
  H.done(0, G.lip ? "Lipped out!" : near ? "So close!" : short ? "Too short!" : along > n + 45 ? "Too far!" : "Just missed!", G.lip ? "A little softer" : short ? "Pull back farther" : along > n + 45 && near ? "A little softer" : side === Math.sign(sx) && Math.abs(sx) > 6 ? "Aim more up the hill" : "Aim a little closer to the hole");
}
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 110; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#8e4bb8"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
const GREEN = () => [200, V.by - 56, 168, 86];   // the putting green: middle, half its width and height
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
function draw(c, art) {
  const Q = G.Q, H = G.host, b = G.ball, h = G.hole, [gx, gy, ga, gb] = GREEN(), hot = H.streak >= 3;
  // the green: lighter where it's high, darker where it's low
  dot(c, gx, gy + 3, ga + 7, gb + 5, "#3f9f4d"); const s = cl(G.sx / 32, -1, 1), tone = (k) => `rgb(${Math.round(104 + 44 * k)},${Math.round(190 + 34 * k)},${Math.round(98 + 34 * k)})`, g = c.createLinearGradient(gx - ga, 0, gx + ga, 0); g.addColorStop(0, tone(s)); g.addColorStop(.5, tone(0)); g.addColorStop(1, tone(-s)); dot(c, gx, gy, ga, gb, g);
  if (G.turnAt) { const [, y] = at(0, G.turnAt), k = c.createLinearGradient(gx - ga, 0, gx + ga, 0); k.addColorStop(0, tone(-s * .8)); k.addColorStop(.5, tone(0)); k.addColorStop(1, tone(s * .8)); c.save(); c.beginPath(); c.rect(gx - ga, gy - gb, ga * 2, y - gy + gb); c.clip(); dot(c, gx, gy, ga, gb, k); c.restore(); }
  c.save(); c.beginPath(); c.ellipse(gx, gy, ga, gb, 0, 0, 7); c.clip(); c.fillStyle = "rgba(255,255,255,.05)"; for (let x = gx - ga; x < gx + ga; x += 34) c.fillRect(x, gy - gb, 17, gb * 2);
  for (let r = 0; r < 6; r++) for (let q = 0; q < 8; q++) {   // little arrows drift downhill, faster where it's steeper
    const d0 = 4 + r * 40, [ax, ad] = lean(d0), n = Math.hypot(ax, ad); if (n < 3) continue; const go = H.calm ? .5 : (G.clock * (.25 + n / 60) + (q * .37 + r * .61)) % 1, x = 48 + q * 44 + (r % 2) * 20 + ax / n * (go - .5) * 34, d = d0 - ad / n * (go - .5) * 34, [X, Y] = at(x, d), a = Math.atan2(ad * TIP, ax), z = 2.6 + n * .07; c.globalAlpha = Math.sin(go * Math.PI) * cl(.35 + n / 50); c.save(); c.translate(X, Y); c.rotate(a); c.beginPath(); c.moveTo(-z, -z); c.lineTo(z * .5, 0); c.lineTo(-z, z); c.strokeStyle = "#0e4a24"; c.lineWidth = 1.9; c.lineCap = "round"; c.stroke(); c.restore();
  }
  c.globalAlpha = 1; c.restore();
  // the hole and its flag
  const [hx, hy] = at(h.x, h.d), sz = size(h.d), hr = Q.hole * sz, wave = H.calm ? 0 : Math.sin(G.clock * 4) * 1.6, front = b.d < h.d; dot(c, hx, hy, hr, hr * TIP, "#0b2415", "#e9f5ea", 1.3);
  const drop = G.ph === "drop" || (G.good && G.ph !== "aim"), flag = () => { poly(c, [hx, hy, hx, hy - 62], 0, "#12294d", 3); poly(c, [hx, hy, hx, hy - 62], 0, "#fff", 1.7); const up = G.good && !H.calm ? Math.sin(G.t * 18) * 3 * cl(1.2 - G.t) : 0; poly(c, [hx + 1, hy - 61, hx + 23, hy - 54 + wave + up, hx + 1, hy - 46], "#e8452c", "#8a1f12", 1); };
  // Eugene sits by the green and hops when one drops. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !H.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0, ex = V.x0 < 30 ? 44 : 96, ey = V.x0 < 30 ? V.by - 20 : V.by + 14; if (art.dog.naturalWidth) { dot(c, ex, ey, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, ex - 22, ey - 39 - hop, 46, 40.8); }
  // where it will roll, as far as you can see
  if (G.ph === "aim" && G.aim && G.dots) G.dots.forEach(([x, d], i) => { const [X, Y] = at(x, d), k = 1 - i / (G.dots.length + 4); dot(c, X, Y, 1.2 + 1.5 * k, 1 + 1.1 * k, `rgba(255,255,255,${.35 + .6 * k})`); });
  for (let i = 1; i < G.trail.length; i++) { const [X, Y] = at(...G.trail[i]); dot(c, X, Y, 1.7, 1.2, hot ? "rgba(255,140,40,.6)" : "rgba(255,255,255,.35)"); }
  if (!front) flag();
  // you and your putter: back with your pull, then through the ball
  const z = 1.75 + (V.by - 229) / 320, k = G.ph === "aim" ? -G.back : G.ph === "swing" ? mix(-G.back, .1, G.t / .07) : cl(.1 + G.t * 6, 0, .7) * (G.ph === "roll" ? 1 : .7), [bx, by] = at(200, 0), mx = bx - 33 * z / 1.75 - 3, my = by + 6; dot(c, mx + 8, my, 17, 5, "rgba(0,0,0,.25)"); const cheer = G.good && !H.calm ? Math.abs(Math.sin(G.t * 8)) * 7 * cl(1.3 - G.t) : 0;
  if (G.good) man(c, art.us, "stand", 0, mx, my - cheer, z); else man(c, art.us, "lead3", H.calm ? 0 : (G.clock * 3) % 3, mx, my, z);
  if (!G.good) { const px = mx + 14 * z, py = my - 7 * z, qx = bx - 7 + 3 * k, qy = by + 1 - k * 22; poly(c, [px, py, qx, qy], 0, "#12294d", 3.4); poly(c, [px, py, qx, qy], 0, "#dfe7f5", 1.8); poly(c, [qx - 1, qy + 1.5, qx + 5, qy - 1.5], 0, "#12294d", 4.6); poly(c, [qx - 1, qy + 1.5, qx + 5, qy - 1.5], 0, "#dfe7f5", 2.6); }
  // the ball
  const ball = (x, y, r) => { dot(c, x + 1.5, y + r * .7, r, r * .5, "rgba(0,0,0,.28)"); if (hot && G.ph !== "drop") dot(c, x, y, r + 2.6, r + 2.6, "rgba(255,120,30,.45)"); dot(c, x, y, r, r, "#fff", "#41506b", .9); dot(c, x + Math.cos(G.spin) * r * .45, y + Math.sin(G.spin) * r * .45, r * .16, r * .16, "#9fb0c6"); };
  if (!drop) { const [x, y] = at(b.x, b.d); ball(x, y - 2, BR * size(b.d)); } else if (G.ph === "drop") { const u = cl(G.t / .16), [x, y] = at(mix(G.from[0], h.x, u), mix(G.from[1], h.d, u)); c.save(); c.beginPath(); c.rect(hx - 60, hy - 90, 120, 90 + hr * TIP); c.clip(); ball(x, y - 2 + u * u * 7, BR * sz * (1 - u * .3)); c.restore(); }
  if (front) flag();
  // your pull: a rubber band from the ball
  if (G.ph === "aim" && G.aim && G.f) { const n = Math.hypot(G.aim.vx, G.aim.vd * TIP), ux = -G.aim.vx / n, uy = G.aim.vd * TIP / n, l = Math.min(82, G.aim.len) * .55, col = `hsl(${mix(130, 8, cl(G.aim.len / 82))},85%,52%)`; poly(c, [bx, by - 2, bx + ux * l, by - 2 + uy * l], 0, "rgba(14,27,51,.5)", 7); poly(c, [bx, by - 2, bx + ux * l, by - 2 + uy * l], 0, col, 4.4); dot(c, bx + ux * l, by - 2 + uy * l, 6, 6, "#fff", col, 3); }
  // where your thumb goes, and what it does
  if (G.ph === "aim" && H.guide && !G.f && !G.aim) { const y = by + 10, e = Math.min(V.y1 - 12, y + 48); cue(c, V, Q.auto ? [[bx, y]] : [[bx, y], [bx, e]], Q.auto ? "TAP TO PUTT!" : "PULL BACK!", { t: G.clock, big: H.guide > 1, calm: H.calm, at: Q.auto ? 0 : [bx + 66, y + 14] }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
// for the test: the putt that drops, found by trying a lot of them
export function solve() { let best = [9e9]; const n = Math.hypot(G.hole.x - 200, G.hole.d), a0 = Math.atan2(G.hole.x - 200, G.hole.d); for (let k = 1.02; k < 1.4; k += .05) for (let a = -.7; a <= .7; a += .02) { const v = speedFor(n * k), b = { x: 200, d: 0, vx: Math.sin(a0 + a) * v, vd: Math.cos(a0 + a) * v }, go = [b.vx, b.vd]; for (let i = 0; i < 700; i++) { roll(b, DT * 1.5); const gap = Math.hypot(b.x - G.hole.x, b.d - G.hole.d), sp = Math.hypot(b.vx, b.vd); if (gap < best[0] && sp < G.Q.fast * .6) best = [gap, a, k, go]; if (sp < 3) break; } } return best; }

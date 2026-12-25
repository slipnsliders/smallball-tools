// Baseball: one swing. Swipe through the ball as it gets to the plate. It is the kid games' swing (../hit/swing.mjs), not a second one.
// You stand behind home plate. Drawn in "park" units: the plate is at x 200 near the bottom, the wall is up at WALL.
import { cue, pad } from "./cue.mjs?v=12";
import { cl, mix, man, fans, me } from "./kit.mjs?v=12";
import * as B from "../hit/swing.mjs?v=1";
const WALL = 96, CX = 200, BR = 4.6, WIND = 1.05, TEXT = ["The ball sits on a tee. Tap to hit it!", "Slow pitches. Swipe when the ring turns gold!", "Faster pitches, and no ring. A perfect swing is a homer!", "Real heat, with change-ups. Wait for it, then rip it!"];
export const LEVELS = B.LEVELS.map((l, i) => ({ ...l, text: TEXT[i] }));
export const sport = { id: "baseball", name: "Baseball", icon: "⚾", title: "Baseball: home run!", tries: 10, hint: "Swipe through the ball as it gets there", hint0: "Tap to swing!", LEVELS, turn, down, move, up, key, step, draw, paintField, view: (v) => { V = v; }, wall: () => WALL };

let G = null, V = null;
export const now = () => G;
const KZ = () => 1.9 + (V.by - 229) / 300, plate = (v = V) => v.by - 2, spot = () => [CX + 2 * KZ(), plate() - 12 * KZ()], mound = (v = V) => mix(WALL, plate(v), .42);   // spot = where the bat meets the ball
function turn(lvl) { return (G = { lvl, Q: LEVELS[lvl], T: B.pitchTime(lvl), ph: lvl ? "wind" : "tee", t: 0, clock: 0, sw: -1, looks: 0, fx: [], slash: [], trail: [], shake: 0, stop: 0 }); }
// ── the touch: at T-Ball it swings right away. After that a swipe swings and aims, and a quick tap swings too ──
const live = () => G.ph === "pitch" || G.ph === "tee";
function down(p) {
  if (G.ph === "rest") { G.ph = "wind"; G.t = 0; G.host.say(); return; }
  if (!G.lvl) return swing(); if (G.ph === "wind" || G.ph === "pitch") { G.from = p; G.t0 = p.t; G.slash = [[p.x, p.y, G.clock]]; }
}
function move(p) {
  if (G.slash.length) G.slash.push([p.x, p.y, G.clock]); if (!G.from) return; const k = V.z / V.d, f = B.flickOf((p.x - G.from.x) * k, (p.y - G.from.y) * k, p.t - G.from.t);
  if (f) { G.from = null; swing(f, p.t); } else if (p.t - G.from.t > 250) G.from = p;   // resting a finger on the glass isn't a swing
}
function up(gone) { const f = G.from; G.from = null; if (f && !gone && f.t === G.t0 && performance.now() - f.t < 250) swing(); }
function key(k) { const a = { " ": 0, Enter: 0, ArrowUp: 0, ArrowLeft: -.7, ArrowRight: .7 }[k]; if (a == null) return false; if (G.ph === "rest") down(); else swing(a ? { a, fast: false } : null); return true; }
export function swing(flick, t) { if (!live() || G.sw >= 0) return; G.flick = flick || null; G.sw = 0; G.off = B.offBy(G.t + (G.host.ago ? G.host.ago(t) : 0), G.lvl ? G.T : 0); G.host.noise("whoosh", .4); G.host.buzz(10); }
function contact() {
  if (!B.hits(G.off, G.Q.win)) { G.missed = 1; return; }
  // from All-Star up there are no lucky homers: it takes a near-perfect swing
  const hr = B.homer(G.lvl, G.off, G.flick, [1, 1, .85, .65][G.lvl], G.lvl > 1 ? () => 1 : Math.random), a = B.aimOf(G.lvl, G.off, G.flick, me.L), H = G.host, s = Math.sin(a), far = hr ? 1.06 + Math.random() * .25 : .5 + Math.random() * .38;
  const y = hr ? WALL - 10 - Math.random() * 14 : mix(plate(), WALL + 5, far), x = cl(CX + s * (hr ? 135 : 125 * far), V.x0 + 14, V.x1 - 14);
  Object.assign(G, { ph: "fly", t: 0, hr, a: spot(), to: [x, y], h: hr ? 74 : 14 + Math.random() * 34, D: hr ? 1.9 : 1.15, ft: Math.round(hr ? 335 + (far - 1.06) * 440 : 330 * far), stop: hr ? .11 : .06, shake: hr ? 1 : .5 });
  H.noise("crack", hr ? 1 : .5); H.buzz(hr ? [45, 30, 70] : 35); burst(...G.a, hr ? 24 : 10); H.bam(G.a[0], G.a[1] - 14, hr); H.say(hr ? "HOME RUN SWING!" : "Crack!");
}
function burst(x, y, n, up = 50) { if (!G.host.calm) for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 110; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, d: .6 + Math.random() * .7, r: 1.7, col: ["#ffc629", "#fff", "#ff8a1f", "#6fd0ff"][i % 4] }); } }
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); if (G.stop > 0) { G.stop -= dt; return; }   // bat and ball stick together for a blink
  G.t += dt; G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; } G.slash = G.slash.filter((q) => G.clock - q[2] < .3);
  if (G.sw >= 0) { const was = G.sw; G.sw += dt; if (was < B.LAG && G.sw >= B.LAG && live()) { G.sw = B.LAG; contact(); if (G.ph === "fly") return; } }
  const H = G.host;
  if (G.ph === "wind" && G.t > WIND) { G.ph = "pitch"; G.t = 0; }
  else if (G.ph === "pitch" && G.t > G.T + .34) {
    H.noise("glove"); if (G.sw >= 0) end(0, "Swing and a miss!", G.off < 0 ? "Swing a little later" : "Swing a little sooner");
    else if (G.looks++) end(0, "Strike!", "Swing when it gets to you"); else { G.ph = "rest"; G.t = 0; G.from = null; H.say("You let it go", "Tap for another pitch"); }   // the first one you let go is free, and the game waits
  } else if (G.ph === "tee" && G.missed) end(0, "Oops!", "Try again");
  else if (G.ph === "fly") {
    const u = cl(G.t / G.D); G.trail.push(at(u)); if (G.trail.length > 14) G.trail.shift();
    if (u >= 1) { if (G.hr) { burst(...G.to, 50, 70); H.noise("bounce", .6); H.buzz(40); G.shake = .6; } else H.noise("bounce", .7); end(G.hr ? 2 : 1, G.hr ? G.ft + " FEET!" : "Base hit!", ""); }
  } else if (G.ph === "done" && G.t > (G.hr ? 1.5 : 1.15)) { G.ph = "over"; H.next(); }
}
function end(n, big, note) { G.ph = "done"; G.t = 0; G.good = n > 0; G.host.done(n, big, note); }
const at = (u) => [mix(G.a[0], G.to[0], u), mix(G.a[1], G.to[1], u) - 4 * G.h * u * (1 - u), mix(1.25, G.hr ? .62 : .8, u), mix(plate(), G.hr ? WALL + 4 : G.to[1], u)];

// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The still parts, painted once for each screen size: mowed grass, the dirt and the lines, then the fans in two layers that take turns jumping
function paintField(c, v, layer) {
  const { x0, x1, y0, y1 } = v, P = plate(v), M = mound(v); if (layer) { fans(c, v, layer, WALL - 20); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(18,24,48,.6)"; c.fillRect(x0, y0, x1 - x0, y1 - y0); return; }   // the seats are dim, so the ball and the words stand out
  c.fillStyle = "#1b2240"; c.fillRect(x0, y0, x1 - x0, WALL - y0); for (let y = WALL - 20; y > y0 - 12; y -= 10) { c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x0, y + 6, x1 - x0, 3); }
  let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, far = 520;
  for (let i = -22; i < 22; i++) { c.fillStyle = i & 1 ? "#4a9d44" : "#419039"; c.beginPath(); c.moveTo(CX + i * 24, WALL); c.lineTo(CX + (i + 1) * 24, WALL); c.lineTo(CX + (i + 1) * 74, y1 + 9); c.lineTo(CX + i * 74, y1 + 9); c.fill(); }   // mowed toward the plate
  c.fillStyle = "#b9794a"; c.fillRect(x0, WALL, x1 - x0, 8); c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x0, WALL, x1 - x0, 2);   // the warning track
  const g = c.createLinearGradient(0, WALL - 15, 0, WALL); g.addColorStop(0, "#1d5f45"); g.addColorStop(1, "#123f2e"); c.fillStyle = g; c.fillRect(x0, WALL - 15, x1 - x0, 15); c.fillStyle = "#ffc629"; c.fillRect(x0, WALL - 16, x1 - x0, 2);
  for (let x = CX - far; x < CX + far; x += 40) { c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(x, WALL - 14, 1, 14); }
  // the infield, seen from behind the plate
  const dirt = "#bd7f4e", bx = 92, by = mix(P, M, .7), top = M - 16; poly(c, [CX, P + 12, CX - bx - 18, by, CX, top - 12, CX + bx + 18, by], dirt); poly(c, [CX, P - 22, CX - bx + 14, by, CX, top + 3, CX + bx - 14, by], "#4a9d44");
  dot(c, CX, P, 58, 24, dirt); dot(c, CX, M + 2, 24, 8, "#c98b58"); poly(c, [CX - 5, M, CX + 5, M], 0, "#fff", 1.8);
  for (const s of [-1, 1]) { poly(c, [CX + s * 8, P - 3, CX + s * 250, WALL + 40], 0, "rgba(255,255,255,.85)", 1.8); poly(c, [CX + s * (bx - 5), by - 1, CX + s * (bx + 1), by - 4, CX + s * (bx + 7), by - 1, CX + s * (bx + 1), by + 2], "#fff"); poly(c, [CX + s * 12, P - 14, CX + s * 34, P - 14, CX + s * 38, P + 12, CX + s * 13, P + 12, CX + s * 12, P - 14], 0, "rgba(255,255,255,.8)", 1.4); }
  poly(c, [CX - 5, top - 1, CX, top - 4, CX + 5, top - 1, CX, top + 2], "#fff"); poly(c, [CX - 7, P - 4, CX + 7, P - 4, CX + 7, P, CX, P + 5, CX - 7, P], "#fff", "#8d8d8d", .6);
  for (let i = 0; i < 700; i++) { const x = mix(x0, x1, R()), y = mix(WALL + 8, y1, R()); c.fillStyle = R() < .5 ? "rgba(255,255,255,.07)" : "rgba(10,40,10,.13)"; c.fillRect(x, y, 1.4, 1.2); }   // a little texture
}
function ball(c, x, y, k, spin = 0) {
  const r = BR * k; dot(c, x, y, r, r, "#fff", "#1b2a4a", Math.max(.7, r * .18)); if (r < 2) return; c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = "#d8342b"; c.lineWidth = r * .2; c.beginPath(); c.arc(-r * 1.1, 0, r * .8, -.8, .8); c.stroke(); c.beginPath(); c.arc(r * 1.1, 0, r * .8, 2.35, 3.95); c.stroke(); c.restore();
}
function draw(c, art) {
  const H = G.host, z = KZ(), P = plate(), M = mound(), [sx, sy] = spot(), lefty = me.L ? "L" : "", hot = H.streak >= 3, calm = H.calm;
  // the pitcher. In T-Ball there isn't one: the ball sits on its tee
  if (G.lvl) man(c, art.them, "pitch", G.ph === "wind" ? G.t / WIND * 50 : G.ph === "rest" ? 0 : Math.min(91, 50 + (G.ph === "pitch" ? G.t * 60 : 41)), CX, M, 1.1);
  else { poly(c, [sx, P + 1, sx, sy + BR * 1.2], 0, "#12294d", 3.4); poly(c, [sx - 8, P + 1, sx + 8, P + 1], 0, "#12294d", 3); }
  // Eugene watches from beside the dugout, well behind the ball. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0, dx = Math.max(V.x0 + 26, 92); if (art.dog.naturalWidth) { dot(c, dx, P + 10, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, dx - 22, P - 29 - hop, 46, 41); }
  // the ring that says when: it closes on the plate and turns gold
  if (G.lvl < 2 && G.sw < 0 && live()) { const tee = !G.lvl, u = tee ? (calm ? .1 : .15 + .15 * Math.sin(G.clock * 5)) : cl(1 - (G.t + B.LAG) / G.T), gold = tee || Math.abs(G.t + B.LAG - G.T) < G.Q.win, r = BR * 1.25 + 3; dot(c, sx, sy, r + u * 38, r + u * 38, gold ? "rgba(255,198,41,.22)" : 0, gold ? "#ffd84a" : "#fff", gold ? 3 : 1.8); }
  if (G.ph === "pitch" && !(G.sw >= B.LAG && !G.missed)) { const u = Math.min(1.14, G.t / G.T), d = u * u * .45 + u * .55, x = mix(CX - 3, sx, d), y = mix(M - 24, sy, d); dot(c, x, mix(M, P, d), 3 + 3 * d, 1 + d, "rgba(0,0,0,.28)"); ball(c, x, y, mix(.5, 1.25, d), G.clock * 16); }
  if (G.ph === "tee") ball(c, sx, sy, 1.25);
  // your man
  const sw = G.sw >= 0; man(c, art.us, (sw ? "swing" : "idle") + lefty, sw ? B.swingAt(G.sw) : calm ? 0 : (G.clock * 14) % 29, CX + (me.L ? 11 : -12) * z, P + 5 * z * .6, z);
  if (G.ph === "fly" || (G.ph === "done" && G.good)) {
    const u = G.ph === "fly" ? cl(G.t / G.D) : 1, b = at(u); if (G.ph === "fly") {
      dot(c, b[0], b[3], 5 * b[2], 1.8 * b[2], "rgba(0,0,0,.25)"); const L = G.trail; for (let i = 0; i < L.length; i++) { c.globalAlpha = .6 * i / L.length; const r = BR * L[i][2] * (.35 + .6 * i / L.length); dot(c, L[i][0], L[i][1], r, r, hot ? ["#ff5a1f", "#ffc629", "#fff3b0"][i % 3] : G.hr ? "#ffc629" : "#fff"); } c.globalAlpha = 1;
    }
    if (!(G.hr && G.ph === "done")) { const y = G.ph === "done" && !calm ? Math.abs(Math.sin(G.t * 9)) * 12 * Math.exp(-G.t * 3) : 0; ball(c, b[0], b[1] - y, b[2], G.clock * 14); }   // a homer is somebody's souvenir now
    if (G.ph === "fly" && G.shake > .1) { const q = (G.hr ? 1.6 : 1) * (G.stop > 0 ? 1 : G.shake * G.shake * .7); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, d = (i % 2 ? 6 : 15) * q; c[i ? "lineTo" : "moveTo"](sx + Math.cos(a) * d, sy + Math.sin(a) * d); } c.closePath(); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#ffc629"; c.lineWidth = 1.6 * q; c.stroke(); }
  }
  // the gold streak your finger leaves
  c.lineCap = "round"; for (let i = 1; i < G.slash.length; i++) { const a = G.slash[i - 1], b = G.slash[i], k = cl(1 - (G.clock - b[2]) / .3); c.globalAlpha = k; c.strokeStyle = "#ffc629"; c.lineWidth = 1 + 4 * k; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } c.globalAlpha = 1;
  // where your thumb goes, and what it does
  if (H.guide && G.sw < 0 && (live() || G.ph === "wind")) { const p = pad(V), left = G.ph === "pitch" ? G.T - G.t : 9, now = G.lvl && left < .3, u = G.lvl ? (left > .45 ? .1 : cl(.2 + (.45 - left) / .45 * .5)) : undefined, dir = me.L ? -1 : 1; cue(c, V, G.lvl ? [[p.x - 34 * dir, p.y], [p.x + 34 * dir, p.y - 10]] : [[p.x, p.y]], G.lvl ? (now ? "NOW!" : left > 5 ? "GET READY…" : "SWIPE!") : "TAP TO SWING!", { t: G.clock, big: H.guide > 1, calm: H.calm, u, col: now ? "#8dff9a" : 0, at: p.tall ? [p.x, p.y + 36] : [p.x + 92, p.y] }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}

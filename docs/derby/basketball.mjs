// Basketball: one jump shot. Hold to jump, and let go at the top. The ring closes on the ball and turns gold when it's time.
// Everything is drawn in "park" units: x 100 to 300 across the middle, the floor near the bottom, whatever the screen.
import { cl, mix, ease, man, fans } from "./kit.mjs?v=11";
const RX = 284, HALF = 14, BR = 6.6;   // the rim's middle, half its width, and the ball
// top = seconds from the touch to the top of the jump (two numbers: it changes from shot to shot), good = how far off you can be and still make it, perf = how far off is still a swish, ring = when the ring fades away (part of the jump), spots = where you shoot from
export const LEVELS = [
  { text: "Tap or hold, and up it goes!", top: [.8, .8], good: .2, perf: .08, ring: 9, spots: [214, 202, 220], easy: 1 },
  { text: "Hold to jump. Let go when the ring turns gold!", top: [.95, .95], good: .15, perf: .055, ring: 9, spots: [214, 196, 206, 182, 196] },
  { text: "Farther shots take a bigger jump. Watch the ring!", top: [.72, 1], good: .085, perf: .032, ring: 9, spots: [204, 176, 190, 160, 148] },
  { text: "The ring fades, so feel the top of the jump. He wants to block it!", top: [.6, .92], good: .066, perf: .025, ring: .55, spots: [196, 160, 180, 148, 170], block: 1 }
];
export const sport = { id: "basketball", name: "Basketball", icon: "🏀", title: "Basketball: jump shot", tries: 10, hint: "Hold to jump, let go at the top", hint0: "Tap to shoot!", bare: true, LEVELS, turn, down, move() {}, up, key, lift, step, draw, paintField, view: (v) => { V = v; }, wall: (v) => floor(v) - 46 };

let G = null, V = null;
export const now = () => G;
const floor = (v = V) => v.by + 8, KZ = () => 1.7 + (V.by - 229) / 300, RY = () => floor() - 70 * KZ();   // the rim hangs about two men high
function turn(lvl, dots = []) {
  const Q = LEVELS[lvl], n = dots.length; let x = Q.spots[n % Q.spots.length], miss = 0; for (let i = n - 1; i >= 0 && !dots[i]; i--) miss++;
  if (lvl === 1 && miss > 1) x = 218;   // two misses in a row: take a step closer
  const far = cl((216 - x) / 70), top = Q.block ? mix(...Q.top, Math.random()) : mix(...Q.top, far);
  return (G = { lvl, Q, x, top, ph: "aim", t: 0, clock: 0, fx: [], shake: 0, rate: 1, net: 0, trail: [], ball: null, segs: [], spin: 0, foe: { at: top * mix(.75, 1.2, Math.random()), t: 0 } });
}
// ── the touch ──
const ago = (t) => (G.host.ago ? G.host.ago(t) : 0);   // how long after the last picture on the screen a touch came: the jump is timed by your finger, not by the screen
function down(p) { if (G.ph !== "aim") return; G.ph = "hold"; G.t = -ago(p && p.t); G.foe.t = 0; G.host.noise("squeak"); }
function up(gone, at) {
  if (G.ph !== "hold" || G.Q.easy) return;   // T-Ball: he lets go for you
  if (gone || G.t + ago(at) < G.top * .3) { G.ph = "aim"; G.t = 0; if (!gone) G.host.say("", "Hold it, then let go at the top"); return; }   // just a tap: that wasn't a shot
  shoot(G.t + ago(at) - G.top - .012);
}
function key(k) { if (k !== " " && k !== "Enter" && k !== "ArrowUp") return false; if (G.ph === "aim") down(); return true; }
function lift(k) { if (k === " " || k === "Enter" || k === "ArrowUp") up(); }
// off = seconds late (or early, under 0)
export function shoot(off) {
  const Q = G.Q, H = G.host, F = floor(), ry = RY(), a = hand(), late = off > 0, d = Math.abs(off), side = late ? 1 : -1, far = RX - a[0], T = .62 + far * .0021, h = 40 + far * .26;
  Object.assign(G, { ph: "fly", t0: G.t, t: 0, off, leg: 0, segs: [], ball: a }); H.noise("whoosh", .25); H.buzz(10);
  const go = (b, hop, time, hit) => { const p = G.segs.length ? G.segs[G.segs.length - 1].b : a; G.segs.push({ a: p, b, h: hop, T: time, hit }); };
  const bounce = (x, dir) => { go([x + dir * 20, F - BR], 16, .4, "floor"); go([x + dir * 32, F - BR], 6, .26, "floor"); };
  const drop = (sway) => { go([RX + sway, ry + 24], 0, .17, "in"); go([RX + sway * 2, F - BR], 0, .3, "floor"); bounce(RX + sway * 2, -1); };
  const rim = (s) => [RX + s * (HALF - 2), ry - BR * .8];
  if (d <= Q.perf) { G.how = "swish"; go([RX, ry - 1], h, T, ""); drop(0); return; }
  if (d <= Q.good) {   // off the rim, up, and in. Close to the edge it takes another bounce to make up its mind
    G.how = "in"; go(rim(side), h, T, "rim"); if ((d - Q.perf) / (Q.good - Q.perf) > .6) go(rim(-side), 17, .4, "rim"); go([RX, ry - 1], 13, .34, ""); drop(-side); return;
  }
  const bad = (d - Q.good) / Q.good;
  if (Q.block && late && bad > .25) { G.how = "block"; const p = [G.x + 40, ry - 14]; go(p, 8, .13, "slap"); go([G.x + 96, F - BR], 26, .62, "floor"); bounce(G.x + 96, 1); return; }
  if (bad < 1.1) { G.how = "rim"; go(rim(side), h, T, "rim"); if (bad < .45) go(rim(-side), 19, .42, "rim"); go([RX - 44, F - BR], 30, .85, "floor"); bounce(RX - 44, -1); return; }
  G.how = late ? "long" : "air"; if (late) { go([RX + 15, ry - 25], h, T, "board"); go([RX - 40, F - BR], 12, .75, "floor"); bounce(RX - 40, -1); } else { go([RX - 34, F - BR], h * 1.1, T * 1.35, "floor"); bounce(RX - 34, -1); }
}
// how far into the jump he is: a dip, then up, slow at the top, and down again
const air = (t) => { const s = (t / G.top - .28) / .72; return s <= 0 ? 0 : Math.max(0, 1 - (1 - s) ** 2); };
const high = () => 30 * KZ() / 1.7;
const pose = (t) => { const u = t / G.top; return u < .28 ? mix(6, 3, Math.sin(u / .28 * Math.PI)) : u < 1 ? mix(5, 14, ease((u - .28) / .6)) : 15; };
const HAND = [[0, 11, -5], [4, 16, -10], [6, 14, -15], [8, 14, -24], [10, 11, -35], [12, 8, -38], [14, 6, -41], [31, 7, -40]];   // where his mitt is in each picture
function hand() {
  const n = pose(G.t), z = KZ(); let i = 0; while (i < HAND.length - 2 && HAND[i + 1][0] <= n) i++; const [p, q] = [HAND[i], HAND[i + 1]], u = cl((n - p[0]) / (q[0] - p[0]));
  return [G.x + mix(p[1], q[1], u) * z, floor() - air(G.t) * high() + (mix(p[2], q[2], u) - 2) * z];
}
const along = (s, u) => [mix(s.a[0], s.b[0], u), mix(s.a[1], s.b[1], s.h ? u : u * u) - 4 * s.h * u * (1 - u)];
const legAt = () => { const s = G.segs[G.leg]; return s ? along(s, cl(G.t / s.T)) : G.segs[G.segs.length - 1].b; };
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); G.net = Math.max(0, G.net - dt * 1.5); G.foe.t += dt; const H = G.host;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "aim") { const b = Math.floor(G.clock / .62); if (b !== G.beat) { G.beat = b; if (!H.calm) H.noise("bounce", .1); } return; }
  if (G.ph === "hold") {
    G.t += dt; if (G.Q.easy && G.t >= G.top) return shoot((Math.random() - .5) * .34);
    const gold = Math.abs(G.t - G.top) < G.Q.good; if (gold && !G.gold) { G.gold = 1; if (G.Q.ring > 1) H.noise("tick", 1); } if (G.t > G.top * 1.55) shoot(G.t - G.top); return;   // he can't hang up there forever
  }
  // the ball: one leg of its trip after another
  const s = G.segs[G.leg]; G.t0 += dt;
  if (s) {
    const maybe = G.leg > 0 && !G.told && (G.how === "in" || G.how === "rim"); G.rate = maybe && !H.calm ? .55 : 1; G.t += dt * G.rate; G.spin += dt * 9 * G.rate;   // on the rim, time slows down
    G.trail.push(legAt()); if (G.trail.length > 13) G.trail.shift(); if (G.t < s.T) return;
    G.t -= s.T; G.leg++; const [x, y] = s.b;
    if (s.hit === "rim") { H.noise("rim"); H.buzz(12); G.shake = Math.max(G.shake, .3); G.wob = 1; }
    else if (s.hit === "board") { H.noise("board"); G.shake = .3; }
    else if (s.hit === "slap") { H.noise("glove"); H.buzz(25); G.shake = .7; }
    else if (s.hit === "floor") H.noise("bounce", .5);
    else if (s.hit === "in") { G.net = 1; H.noise("net", G.how === "swish" ? .9 : .4); H.buzz(30); G.shake = .5; party(x, y, G.how === "swish" ? 55 : 26); }
    const late = G.off > 0, tip = late ? "Let go a little sooner" : "Let go a little later";
    if (!G.told) {
      if (s.hit === "in") tell(G.how === "swish" ? 2 : 1, G.how === "swish" ? "SWISH!" : G.segs.length > 6 ? "It rolled in!" : "It's good!", "");
      else if (G.how === "block") tell(0, "Blocked!", tip); else if (G.how === "rim" && G.segs[G.leg].hit === "floor") tell(0, "Off the rim!", tip);
      else if (G.how === "air" && s.hit === "floor") tell(0, "Too short!", tip); else if (G.how === "long") tell(0, "Too long!", tip);
    }
  }
  if (G.told && (G.end += dt) > (G.good ? 1.25 : 1.15) && G.ph !== "over") { G.ph = "over"; H.next(); }
}
function tell(n, big, note) { G.told = 1; G.end = 0; G.good = n > 0; G.host.done(n, big, note); }
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 110; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#6fd08c"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The still parts, painted once for each screen size: the wooden floor, then the fans in two layers that take turns jumping
function paintField(c, v, layer) {
  const { x0, x1, y0, y1 } = v, F = floor(v), w = F - 46;
  if (layer) { fans(c, v, layer, w - 9); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(18,24,48,.62)"; c.fillRect(x0, y0, x1 - x0, y1 - y0); return; }   // the lights are down in the seats, so the ball stands out
  c.fillStyle = "#1b2240"; c.fillRect(x0, y0, x1 - x0, w + 12 - y0); for (let y = w - 9; y > y0 - 12; y -= 10) { c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x0, y + 6, x1 - x0, 3); }
  const g = c.createLinearGradient(0, w, 0, w + 13); g.addColorStop(0, "#1f6fd0"); g.addColorStop(1, "#154b91"); c.fillStyle = g; c.fillRect(x0, w, x1 - x0, 13); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x0, w, x1 - x0, 1.3);
  let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0, y = w + 13; y < y1; i++) { const h = 5 + i * 1.5; for (let x = x0 - R() * 60; x < x1; ) { const n = 50 + R() * 60; c.fillStyle = ["#d99b5a", "#dfa465", "#d29350", "#e3ab6d"][R() * 4 | 0]; c.fillRect(x, y, n + .5, h + .5); c.fillStyle = "rgba(90,45,10,.22)"; c.fillRect(x, y, .8, h); x += n; } c.fillStyle = "rgba(90,45,10,.18)"; c.fillRect(x0, y, x1 - x0, .8); y += h; }
  c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(x0, w + 13, x1 - x0, 3);
  poly(c, [212, F - 20, 330, F - 20, 344, F + 22, 200, F + 22], "rgba(31,79,160,.8)", "#fff", 2.2); c.closePath(); c.stroke();   // the paint under the hoop
  c.beginPath(); c.ellipse(206, F + 1, 30, 21, 0, Math.PI * .5, Math.PI * 1.5); c.strokeStyle = "#fff"; c.lineWidth = 2.2; c.stroke(); poly(c, [x0, F - 28, x1, F - 28], 0, "#fff", 2);
}
function ball(c, x, y, r, spin) {
  dot(c, x, y, r, r, "#e8792b", "#3a1a08", Math.max(.8, r * .14)); c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = "#3a1a08"; c.lineWidth = r * .13; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.moveTo(-r * .72, -r * .7); c.quadraticCurveTo(-r * .1, 0, -r * .72, r * .7); c.moveTo(r * .72, -r * .7); c.quadraticCurveTo(r * .1, 0, r * .72, r * .7); c.stroke(); c.restore(); dot(c, x - r * .35, y - r * .4, r * .22, r * .16, "rgba(255,255,255,.45)");
}
function hoop(c, ry, front) {
  const w = G.wob && !G.host.calm ? Math.sin(G.clock * 60) * 1.2 * (G.wob = Math.max(0, G.wob - .03)) : 0, y = ry + w;
  if (!front) {
    const F = floor(); poly(c, [RX + 40, F - 12, RX + 40, ry - 8, RX + 20, ry - 14], 0, "#39425c", 6); dot(c, RX + 40, F - 11, 13, 4, "#39425c");
    poly(c, [RX + 15, ry - 42, RX + 24, ry - 46, RX + 24, ry + 8, RX + 15, ry + 5], "#f4f7fb", "#8fa1ae", 1.4); poly(c, [RX + 17, ry - 24, RX + 21.5, ry - 26, RX + 21.5, ry - 5, RX + 17, ry - 6, RX + 17, ry - 24], 0, "#d8342b", 1.6);
    c.beginPath(); c.ellipse(RX, y, HALF, 4, 0, Math.PI, Math.PI * 2); c.strokeStyle = "#b8381c"; c.lineWidth = 3; c.stroke(); return;
  }
  // the net, puffed out while a ball goes through
  const k = G.host.calm ? 0 : G.net, puff = Math.sin(k * Math.PI) * 4, sway = k ? Math.sin(G.clock * 26) * 3 * k : 0, at = (i, j) => { const u = i / 6 * 2 - 1, v = j / 4; return [RX + u * (mix(HALF - 1, 7.5, Math.sqrt(v)) + puff * v) + sway * v, y + 1 + Math.sqrt(1 - u * u) * 3.6 * (1 - v * .4) + v * (22 - puff)]; };
  c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 4; j++) for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) if (i + s >= 0 && i + s <= 6 && (i + j) % 2 === 0) { c.moveTo(...at(i, j)); c.lineTo(...at(i + s, j + 1)); } c.stroke();
  c.beginPath(); c.ellipse(RX, y, HALF, 4, 0, 0, Math.PI); c.strokeStyle = "#f0522b"; c.lineWidth = 3.4; c.stroke();
}
function draw(c, art) {
  const Q = G.Q, H = G.host, z = KZ(), F = floor(), ry = RY(), hot = H.streak >= 3, held = G.ph === "aim" || G.ph === "hold", t = G.ph === "aim" ? 0 : G.ph === "hold" ? G.t : G.t0, lift = air(t) * high();
  hoop(c, ry, false);
  // Eugene watches from the sideline and hops when one goes in. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !H.calm ? Math.abs(Math.sin(G.end * 9)) * 9 * cl(1.4 - G.end) : 0; if (art.dog.naturalWidth) { dot(c, 98, F + 14, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, 76, F - 25 - hop, 46, 40.8); }
  // the man in front of you, with a hand up
  if (Q.block) {
    const T = G.foe.at, s = held && G.ph !== "hold" ? 0 : cl(G.foe.t / T, 0, 2), y = G.how === "block" ? Math.max(0, 1 - (1 - cl(G.t0 / G.top, 0, 2)) ** 2) : Math.max(0, 1 - (1 - s) ** 2) * (s > 0 ? 1 : 0);
    dot(c, G.x + 46, F + 1, 13 - y * 4, 4, "rgba(0,0,0,.28)"); man(c, art.them, "high", G.ph === "aim" ? 9 : 14, G.x + 40, F - y * 24, z);
  }
  // your man
  dot(c, G.x + 2, F + 1, 14 - lift * .12, 4.4, "rgba(0,0,0,.3)");
  const bob = G.ph === "aim" && !H.calm ? Math.abs(Math.sin(G.clock * 5.07)) * 1.4 : 0; man(c, art.us, "high", G.ph === "aim" ? 3 : pose(t), G.x, F - lift + bob, z);
  // the ball: bouncing by his side, up in his hand, or on its way
  let b = null, front = true;
  if (G.ph === "aim") { const u = (G.clock / .62) % 1, [hx, hy] = hand(); b = [hx + 2, H.calm ? hy : mix(F - BR, hy, 4 * u * (1 - u))]; dot(c, b[0], F + 1, 6, 2.2, "rgba(0,0,0,.3)"); }
  else if (G.ph === "hold") b = hand();
  else { b = legAt(); const s = G.segs[G.leg]; front = !(s && s.hit === "in") && !(G.leg > 0 && G.segs[G.leg - 1].hit === "in" && b[1] < ry + 34); dot(c, b[0], F + 1, 6, 2.2, `rgba(0,0,0,${.3 - .2 * cl((F - b[1]) / 160)})`); }
  if (G.ph === "fly" && !G.told) { const L = G.trail; for (let i = 0; i < L.length; i++) { c.globalAlpha = (hot ? .7 : .4) * i / L.length; dot(c, ...L[i], BR * (.35 + .6 * i / L.length), BR * (.35 + .6 * i / L.length), hot ? ["#ff5a1f", "#ffc629", "#fff3b0"][i % 3] : "#ffe2b8"); } c.globalAlpha = 1; }
  if (!front) ball(c, ...b, BR, G.spin); hoop(c, ry, true); if (front) { if (hot && held) flames(c, ...b, BR); ball(c, ...b, BR, held ? .4 : G.spin); }
  // the ring: it closes on the ball, and it's gold when it's time
  if (G.ph === "hold") {
    const u = G.t / G.top, gold = Math.abs(G.t - G.top) < Q.good, a = cl((Q.ring - u) * 6 + (Q.ring > 1 ? 1 : 0)), r = BR + 2 + Math.abs(1 - u) * 34; if (a > 0) { c.globalAlpha = a; dot(c, ...b, r, r, gold ? "rgba(242,183,5,.3)" : 0, gold ? "#ffd84a" : "#fff", gold ? 4 : 2.4); if (!gold && u < 1) dot(c, ...b, BR + 3, BR + 3, 0, "rgba(255,216,74,.8)", 1.4); c.globalAlpha = 1; }
  }
  // the first time: a finger shows how
  if (G.ph === "aim" && H.teach) { const w = H.calm ? .5 : (G.clock % 1.9) / 1.9, press = w > .15 && w < .7, x = G.x - 4, y = Math.min(F + 36, V.y1 - 20), q = cl((w - .15) / .55); dot(c, x, y, press ? 11 : 14, press ? 11 : 14, press ? "rgba(255,216,74,.55)" : "rgba(255,255,255,.3)", "#fff", 2.4); if (press) { c.beginPath(); c.arc(x, y, 17, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); c.strokeStyle = "#ffd84a"; c.lineWidth = 4; c.stroke(); } else if (w >= .7 && w < .9) dot(c, x, y, 17 + (w - .7) * 60, 17 + (w - .7) * 60, 0, `rgba(255,216,74,${(.9 - w) * 5})`, 3); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
function flames(c, x, y, r) { const t = G.host.calm ? 0 : G.clock * 14; for (let i = 0; i < 7; i++) { const s = Math.sin(t + i * 2.1); c.globalAlpha = .75; dot(c, x + (i - 3) * r * .3, y - r * .5 - Math.abs(s) * r * .8, r * .42, r * .7, ["#ff5a1f", "#ffc629"][i % 2]); } c.globalAlpha = 1; }

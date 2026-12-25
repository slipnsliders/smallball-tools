// Hockey: one breakaway. Skate up, back and side to side with the puck to fool the goalie, then flick it at the open net.
// Up close the shot gets there sooner, but he fills more of the net.
// He slides after the puck, a little late: get him going one way and shoot the other. Drawn in "park" units: the net is x 142 to 258 and y 78 to 134.
import { cue, pad } from "./cue.mjs?v=16";
import { cl, mix, ease, man, fans } from "./kit.mjs?v=16";
const L = 142, Rt = 258, TOP = 78, LINE = 134, PR = 5.6;
// quick = how fast he follows the puck, sure = how little he slides past where he wants to be, read = how fast he goes for the shot, wait = seconds before he reads it, slow = up to this much longer some of the time, r = how much he covers, easy = how far outside still counts as in, auto = letting go shoots at the open side, clock = seconds before the horn
export const LEVELS = [
  { text: "Nobody's in goal. Tap or flick to shoot!", empty: 1, auto: 1, easy: 999 },
  { text: "Pull him one way, then let go. It shoots at the open side!", quick: 3.6, sure: .8, read: 3.6, wait: .06, slow: .16, r: 22, auto: 1, easy: 999 },
  { text: "He's faster. Fake one way, then flick it the other!", quick: 5, sure: .75, read: 4.6, wait: .08, slow: .16, r: 22, easy: 12 },
  { text: "Fast goalie, five seconds. Fake, then flick right away!", quick: 6.5, sure: .72, read: 4.5, wait: .06, slow: .14, r: 21, easy: 2, clock: 5 }
];
export const sport = { id: "hockey", name: "Hockey", icon: "🏒", title: "Hockey: breakaway", tries: 10, hint: "Drag to skate, then flick to shoot", hint0: "Tap to shoot!", bare: true, LEVELS, turn, down, move, up, key, step, draw, paintField, view: (v) => { V = v; } };

let G = null, V = null;
export const now = () => G;
const KZ = () => 1.75 + (V.by - 229) / 320, home = () => V.by - 6, near = () => home() - (home() - LINE) * .52, close = (y) => cl((home() - y) / (home() - LINE));   // near = how far up the ice you can skate, close = how close to the net you are
function turn(lvl) {
  const y = V ? home() : 220;
  return (G = { lvl, Q: LEVELS[lvl], ph: "aim", t: 0, clock: 0, fx: [], shake: 0, rate: 1, p: [200, y], want: [200, y], eye: 200, eyeV: 0, v: 0, me: 200, my: y, vy: 0, face: 1, g: { x: 200, v: 0, up: 0 }, left: 0, lamp: 0, trail: [] });
}
// ── the touch: the puck follows your finger from wherever you put it down ──
function down(p) { if (G.ph !== "aim") return; G.f = [p]; G.from = [...G.p]; if (!G.on) { G.on = 1; } }
function move(p) {
  if (G.ph !== "aim" || !G.f) return; const a = G.f[0]; G.f.push(p); if (G.f.length > 600) G.f.splice(1, 1);
  G.want = [cl(G.from[0] + (p.x - a.x) * 1.25, 122, 282), cl(G.from[1] + (p.y - a.y) * 1.1, near(), home() + 8)];
}
function up(gone) {
  if (G.ph !== "aim" || !G.f) return; const P = G.f, z = P[P.length - 1]; G.f = null; if (gone) return;
  if (G.Q.auto) return shoot(open(), G.Q.empty ? 104 : 96, .5);   // let go, and it finds the open side
  const turned = (q) => { const low = Math.max(...q.map((b) => b.y)); return q.filter((b) => b.y >= low - 1.5).pop(); };   // the flick starts where the finger turned up the ice
  const a = turned(P.filter((q) => z.t - q.t < 200)), dt = Math.max(.016, (z.t - a.t) / 1000), dx = z.x - a.x, dy = z.y - a.y, speed = Math.hypot(dx, dy) / dt;
  if (dy > -9 || speed < 110) { if (P[0].y - z.y > 25 && G.lvl < 3) G.host.say("", "Flick it to shoot!"); return; }   // sideways, or a slow push? That's skating, and the puck stays on your stick
  const pow = cl((speed - 200) / 1100), y = mix(118, 78, pow), x = mix(G.p[0], 200, .55) + dx / -dy * 95;   // straight up is at the net, wherever you are; slant it to pick a side
  shoot(x, y, pow);
}
const open = () => { const x = G.g.x + G.g.v * .25; return 200 + (x > 200.5 ? -1 : x < 199.5 ? 1 : G.p[0] > 200 ? 1 : -1) * 43; };   // the side he is leaving
function key(k) {
  if (G.ph !== "aim") return false; const d = { ArrowLeft: -60, ArrowRight: 60 }[k], u = { ArrowUp: -26, ArrowDown: 26 }[k]; if (d || u) { G.on = 1; G.want = [cl(G.want[0] + (d || 0), 122, 282), cl(G.want[1] + (u || 0), near(), home() + 8)]; return true; }
  if (k === " " || k === "Enter") { shoot(open(), 94, .6); return true; } return false;
}
export function shoot(x, y, pow) {
  const Q = G.Q; if (x > L - Q.easy && x < Rt + Q.easy) x = cl(x, L + 7, Rt - 7); y = cl(y, TOP - 3, LINE - 5); if (Q.easy > 9) y = Math.max(y, TOP + 7);
  Object.assign(G, { ph: "fly", t: 0, pow, a: [...G.p], to: [x, y], T: mix(.5, .34, pow) * (.8 + (G.p[1] - LINE) / 480) }); G.r = Q.r && Q.r * (1 + .6 * close(G.p[1])); G.wait = Q.wait + (Q.slow || 0) * Math.random(); G.f = null; G.shake = .2 + .4 * pow; G.stop = .04;
  G.host.noise("slap", pow); G.host.noise("whoosh", pow * .7); G.host.buzz(12); snow(G.p[0], G.p[1] + 4, 8);
}
const gap = () => Math.hypot(G.to[0] - G.g.x, (Math.min(0, G.to[1] - 96)) * .45) / G.r;   // under 1 = he's got it. Up high there's a little more room
function chase(dt) {   // he slides after the puck, and can't stop on a dime
  const Q = G.Q, g = G.g; if (Q.empty) return; const shot = G.ph !== "aim", seen = shot && G.t > G.wait;
  const want = seen ? cl(G.to[0], 150, 250) : 200 + (G.eye - 200) * .34 + cl(G.eyeV * .03, -9, 9), w = seen ? Q.read : Q.quick;
  g.v += ((want - g.x) * w * w - 2 * Q.sure * w * g.v) * dt; g.x = cl(g.x + g.v * dt, 150, 250);
}
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); G.lamp = Math.max(0, G.lamp - dt); const H = G.host;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g ?? 150) * dt; }
  if (G.ph === "aim") {
    const was = G.p[0]; G.p = [mix(G.p[0], G.want[0], Math.min(1, dt * 55)), mix(G.p[1], G.want[1], Math.min(1, dt * 55))]; const v = (G.p[0] - was) / Math.max(dt, .001); G.v = mix(G.v, v, Math.min(1, dt * 18));
    const e = G.eye; G.eye = mix(e, G.want[0], Math.min(1, dt * 28)); G.eyeV = mix(G.eyeV, (G.eye - e) / Math.max(dt, .001), Math.min(1, dt * 18));   // the puck sticks to your finger; his eyes are a moment behind it
    if (Math.abs(G.v) > 45 && Math.sign(G.v) !== G.face) { G.face = Math.sign(G.v); H.noise("puck", cl(Math.abs(G.v) / 500)); H.buzz(6); snow(G.me, G.my + 18, 7); H.noise("skate", cl(Math.abs(G.v) / 500)); }
    G.me = mix(G.me, 200 + (G.p[0] - 200) * .72, Math.min(1, dt * 9)); const my = G.my; G.my = mix(my, G.p[1], Math.min(1, dt * 11)); G.go = (G.go || 0) + Math.abs(G.my - my); if (G.go > 26) { G.go = 0; H.noise("skate", .35); snow(G.me - 14, G.my + 30, 4); } chase(dt);
    if (G.Q.clock && G.on) { const w = G.left; G.left += dt; if (Math.floor(w) !== Math.floor(G.left) && G.left > 1) H.noise("tick", .5); if (G.left >= G.Q.clock) { G.ph = "done"; G.t = 0; G.f = null; G.how = "time"; H.noise("horn", .2); H.done(0, "Out of time!", "Fake once, then shoot"); } }
    return;
  }
  if (G.stop > 0) { G.stop -= dt; return; }
  G.t += dt * G.rate; chase(dt * G.rate); G.me = mix(G.me, 200 + (G.p[0] - 200) * .72, Math.min(1, dt * 5));
  if (G.ph === "fly") {
    const u = G.t / G.T, inside = G.to[0] > L && G.to[0] < Rt; G.trail.push(at(u)); if (G.trail.length > 10) G.trail.shift();
    G.rate = !H.calm && !G.Q.empty && inside && u > .7 && gap() < 1.7 ? .35 : 1; if (u >= 1) land();
  }
  if (G.ph === "done" && G.t > (G.good ? 1.5 : 1.2)) { G.ph = "over"; H.next(); }
}
const at = (u) => { u = cl(u); const f = 1 - Math.pow(1 - u, 1.25); return [mix(G.a[0], G.to[0], f), mix(G.a[1], G.to[1], f)]; };
function land() {
  const [x, y] = G.to, H = G.host; G.ph = "done"; G.t = 0; G.rate = 1; G.at = G.g.x;
  const wide = x < L - 3 || x > Rt + 3, post = !wide && (x < L + 3 || x > Rt - 3 || y < TOP + 2);
  if (post) { G.how = "post"; G.shake = .6; H.noise("post"); H.done(0, "Off the post!", "So close!"); return; }
  if (wide) { G.how = "out"; H.noise("board"); H.done(0, "Wide!", "Flick at the net"); return; }
  if (!G.Q.empty && gap() < 1) { G.how = "save"; H.noise("glove"); H.buzz(20); H.done(0, "Saved!", G.lvl === 1 ? "Drag it farther, then let go" : Math.abs(G.g.x - 200) < 9 ? "Fake him out first" : "Shoot away from him"); return; }
  G.good = true; G.how = "goal"; G.lamp = 1.6; G.shake = .5 + .5 * G.pow; H.noise("net", G.pow); H.noise("horn", .6); H.buzz(30); const shelf = y < TOP + 17 && (x < L + 34 || x > Rt - 34); party(x, y, shelf ? 60 : 30);
  H.bam(x, y, shelf); H.done(shelf ? 2 : 1, shelf ? "TOP SHELF!" : gap() > 2 && !G.Q.empty ? "FOOLED HIM!" : "GOAL!", "");
}
const snow = (x, y, n) => { if (G.host.calm) return; for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: -G.face * -30 * Math.random() + (Math.random() - .5) * 60, vy: -10 - Math.random() * 45, t: 0, d: .3 + Math.random() * .25, r: 1.3, col: "#fff" }); };
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 120; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#1f6fd0", "#e8452c", "#4fc1f0", "#2e9a57"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The still parts, painted once for each screen size: the ice and the boards, then the fans in two layers that take turns jumping
function paintField(c, v, layer) {
  const { x0, x1, y0, y1, by } = v; if (layer) return fans(c, v, layer, 45);
  c.fillStyle = "#29314d"; c.fillRect(x0, y0, x1 - x0, 66 - y0); for (let y = 45; y > y0 - 12; y -= 10) { c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x0, y + 6, x1 - x0, 3); }
  const g = c.createLinearGradient(0, 96, 0, y1); g.addColorStop(0, "#cfe6f2"); g.addColorStop(.4, "#e6f3fa"); g.addColorStop(1, "#d3e8f4"); c.fillStyle = g; c.fillRect(x0, 90, x1 - x0, y1 - 90);
  c.fillStyle = "#f7fafc"; c.fillRect(x0, 54, x1 - x0, 38); c.fillStyle = "#1f6fd0"; c.fillRect(x0, 54, x1 - x0, 3); c.fillStyle = "#f2b705"; c.fillRect(x0, 88, x1 - x0, 5); c.fillStyle = "rgba(20,41,77,.12)"; for (let x = Math.ceil(x0 / 70) * 70; x < x1; x += 70) c.fillRect(x, 57, 1.2, 31); c.fillRect(x0, 93, x1 - x0, 5);
  const R0 = "#d8342b", B = "#2f6fd0"; poly(c, [x0, LINE, x1, LINE], 0, R0, 2);
  c.beginPath(); c.ellipse(200, LINE, 82, 30, 0, 0, Math.PI); c.fillStyle = "rgba(79,170,235,.45)"; c.fill(); c.strokeStyle = R0; c.lineWidth = 2; c.stroke();
  const cy = mix(LINE, by, .62); for (const s of [-1, 1]) { dot(c, 200 + s * 150, cy, 74, 30, 0, "rgba(216,52,43,.75)", 2.2); dot(c, 200 + s * 150, cy, 7, 3, R0); }
  c.fillStyle = B; c.fillRect(x0, by + 26, x1 - x0, 7); let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; c.strokeStyle = "rgba(120,160,190,.35)"; c.lineWidth = .8; for (let i = 0; i < 70; i++) { const x = mix(x0, x1, R()), y = mix(104, y1, R()), r = 8 + R() * 30, a = R() * 6; c.beginPath(); c.ellipse(x, y, r, r * .35, 0, a, a + .7); c.stroke(); }   // skate marks
}
function goal(c) {
  const b = G.how === "goal" ? Math.exp(-G.t * 2) * (1 + .3 * Math.sin(G.t * 17)) : 0, k = G.host.calm ? 0 : b;
  poly(c, [L + 8, TOP + 4, Rt - 8, TOP + 4, Rt, LINE, L, LINE], "rgba(20,41,77,.3)"); const P = (u, v) => { let x = mix(mix(L + 9, Rt - 9, u), mix(L + 2, Rt - 2, u), v), y = mix(TOP + 4, LINE - 3, v); if (k > .01) { const d = Math.hypot(x - G.to[0], y - G.to[1]), q = k * Math.exp(-d * d / 420); x += (G.to[0] - x) * .16 * q; y -= 8 * q; } return [x, y]; };
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = .8; c.beginPath(); for (let i = 0; i <= 16; i++) for (let j = 0; j <= 8; j++) c[j ? "lineTo" : "moveTo"](...P(i / 16, j / 8)); for (let i = 0; i <= 7; i++) for (let j = 0; j <= 18; j++) c[j ? "lineTo" : "moveTo"](...P(j / 18, i / 7)); c.stroke();
}
const puck = (c, x, y, r) => { c.fillStyle = "#0c111d"; c.beginPath(); c.ellipse(x, y + r * .38, r, r * .52, 0, 0, 7); c.fill(); c.fillRect(x - r, y, r * 2, r * .38); dot(c, x, y, r, r * .52, "#39425c", "#0c111d", .8); };
function draw(c, art) {
  const Q = G.Q, H = G.host, g = G.g, done = G.ph === "done" || G.ph === "over", hot = H.streak >= 3;
  // the red light behind the net
  const lit = G.lamp > 0 && (H.calm || Math.sin(G.clock * 22) > -.2); if (lit) dot(c, 200, 62, 26, 18, "rgba(255,60,40,.35)"); c.fillStyle = "#39425c"; c.fillRect(196, 66, 8, 12); dot(c, 200, 63, 6, 6, lit ? "#ff3b28" : "#7a2620", "#39425c", 1.4);
  goal(c); let puckAt = null, behind = false;
  if (done) {
    const [x, y] = G.to || G.p, t = G.t; behind = G.how === "goal";
    if (G.how === "goal") puckAt = [mix(x, 200, .06 * ease(t * 3)), mix(y, LINE - 5, ease((t - .1) / .35)), 3.9]; else if (G.how === "save") puckAt = [x + (x < g.x ? -1 : 1) * 60 * ease(t * 1.6), y + (LINE + 26 - y) * ease(t * 2), 4.2]; else if (G.how === "post") puckAt = [x + (x < 200 ? -46 : 46) * t, Math.min(LINE + 30, y + 90 * t), 4.2]; else if (G.how === "out") puckAt = [x + (x < 200 ? -30 : 30) * ease(t * 2), Math.min(LINE + 8, y + 40 * t), 3.9]; else puckAt = [...G.p, PR];
  }
  if (behind) puck(c, ...puckAt);
  if (!Q.empty) {   // the goalie, his pads and his stick
    const slide = cl(g.v / 130, -1, 1), flop = done && G.how === "save" ? ease(G.t * 6) * Math.sign(G.to[0] - g.x || 1) * cl(Math.abs(G.to[0] - g.x) / 14) : done && G.good ? Math.sign(g.v || 1) * ease(G.t * 3) : 0, lean = slide * .18 + flop * .5, y = LINE + 5;
    dot(c, g.x, y, 25, 5, "rgba(20,41,77,.25)"); if (Math.abs(flop) > .55) man(c, art.them, flop < 0 ? "diveL" : "diveR", 12, g.x - flop * 6, y, 1.5, flop * .5); else man(c, art.them, "stand", 0, g.x, y, 1.5, lean);
    c.save(); c.translate(g.x, y); c.rotate(lean + (Math.abs(flop) > .55 ? flop * .5 : 0)); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 9 - 6.5, -21, 13, 22, 4); c.fillStyle = "#f7fafc"; c.fill(); c.strokeStyle = "#12294d"; c.lineWidth = 1.3; c.stroke(); c.fillStyle = "#d8342b"; c.fillRect(s * 9 - 6, -14, 12, 2.4); c.fillRect(s * 9 - 6, -8, 12, 2.4); } poly(c, [-20, -30, -9, 0, 7, 1], 0, "#12294d", 4.6); poly(c, [-20, -30, -9, 0, 7, 1], 0, "#d9a05c", 3); c.restore();
  }
  poly(c, [L, LINE + 1, L, TOP + 4, L + 4, TOP, Rt - 4, TOP, Rt, TOP + 4, Rt, LINE + 1], 0, "#7c1a14", 5.6); poly(c, [L, LINE + 1, L, TOP + 4, L + 4, TOP, Rt - 4, TOP, Rt, TOP + 4, Rt, LINE + 1], 0, "#e23a2e", 3.8);
  // Eugene watches from the side and hops for a goal. His art is his own: don't recolor him, and no puck ever gets near him
  const hop = G.how === "goal" && !H.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0; if (art.dog.naturalWidth) { const dx = V.x0 < 30 ? 44 : 92, dy = V.x0 < 30 ? V.by - 34 : V.by - 74; dot(c, dx, dy, 13, 4, "rgba(20,41,77,.25)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, dx - 20, dy - 35 - hop, 41, 36.4); }
  // you, your stick and the puck
  const far = 1 - .34 * close(G.my), z = KZ() * far, [px, py] = G.ph === "aim" || G.how === "time" ? G.p : G.a, sw = G.ph === "aim" ? 0 : G.ph === "fly" ? 1 : cl(1 - G.t * 2), mx = G.me - 20 * far, my = G.my + 32 * far, sx = mix(px, px + 10, sw), sy = mix(py + 3, py - 12, sw), lean = cl(G.v / 900, -.22, .22) * (G.ph === "aim" ? 1 : 0), cheer = done && G.good && !H.calm ? Math.abs(Math.sin(G.t * 8)) * 6 * cl(1.4 - G.t) : 0;
  dot(c, mx, my, 17, 5, "rgba(20,41,77,.28)"); man(c, art.us, "go1", done && G.good ? (G.clock * 14) % 15 : 8 + Math.sin(G.clock * 5) * (H.calm ? 0 : 1), mx, my - cheer, z, lean);
  const hx = mx + 9, hy = my - 21 * z / 1.75 - cheer; for (const [w, col] of [[4.6, "#12294d"], [2.8, "#d9a05c"]]) poly(c, [hx, hy, sx + 7, sy + 2, sx - 7, sy + 3.4], 0, col, w);
  if (G.ph === "aim" || G.how === "time") { dot(c, G.p[0], G.p[1] + 4, PR + 1, 2.6, "rgba(20,41,77,.25)"); if (hot) glow(c, ...G.p); puck(c, ...G.p, PR);
    if (Q.clock && G.on) { const u = 1 - G.left / Q.clock; c.beginPath(); c.arc(...G.p, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cl(u)); c.strokeStyle = u < .35 ? "#d8342b" : "#1f6fd0"; c.lineWidth = 3; c.stroke(); } }
  else if (G.ph === "fly") { const L1 = G.trail; for (let i = 0; i < L1.length; i++) { c.globalAlpha = .55 * i / L1.length; dot(c, ...L1[i], PR * .8, PR * .5, hot ? ["#ff5a1f", "#ffc629"][i % 2] : "#39425c"); } c.globalAlpha = 1; const u = cl(G.t / G.T), [x, y] = at(u); dot(c, x, mix(G.a[1] + 4, LINE + 2, u), 5, 2, "rgba(20,41,77,.25)"); puck(c, x, y, mix(PR, 3.9, u)); }
  else if (!behind) puck(c, ...puckAt);
  // where your thumb goes, and what it does
  if (G.ph === "aim" && H.guide && !G.f && !G.on) { const p = pad(V), y = p.y; cue(c, V, Q.empty ? [[p.x, y]] : Q.auto ? [[p.x, y], [p.x - 62, y]] : [[p.x, y], [p.x - 50, y], [p.x - 56, y - 6], [p.x - 8, y - 66]], Q.empty ? "TAP TO SHOOT!" : Q.auto ? "SLIDE, THEN LET GO!" : "FAKE, FLICK!", { t: G.clock, big: H.guide > 1, calm: H.calm }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
function glow(c, x, y) { const t = G.host.calm ? 0 : G.clock * 14; for (let i = 0; i < 7; i++) { const s = Math.sin(t + i * 2.1); c.globalAlpha = .75; dot(c, x + (i - 3) * 2.2, y - 2 - Math.abs(s) * 5, 2.6, 4.4, ["#ff5a1f", "#ffc629"][i % 2]); } c.globalAlpha = 1; }

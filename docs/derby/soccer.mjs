// Soccer: one kick at goal. Swipe from the ball to where you want it, and the swipe puts the spin on it:
//   curve the swipe = sidespin, and it curls · speed up at the end = topspin, and it dips · fast and dead straight = no spin, and it knuckles
// Every goal moves the next kick farther back (SPOT below).
// Everything is drawn in "park" units: the goal mouth is x 100 to 300 and y 64 to 134, whatever the screen.
import { cue, pad, words } from "./cue.mjs?v=25";
import { cl, mix, ease, man, dye, me, otherLook } from "./kit.mjs?v=25";
import { back } from "./scene.mjs?v=25";
const L = 100, Rt = 300, TOP = 64, LINE = 134;
// How far out you kick from, in yards: the first kick, how much farther after each goal, and the farthest. step: 0 = every kick from the same spot
const SPOT = { first: 12, step: 2, most: 30 };
// tell = how far he leans before you kick, true = how often he dives the way he leans, wait = seconds before he reads the ball, go = how fast he dives, r = his reach, fool = how much a bend tricks him, sharp = how often he sees right through it, off = how badly he can misjudge it, fix = how far along the ball is before he sees where it is really going, easy = how far outside still counts as in, snap = the quick controls: he runs up while you swipe, so the ball goes as you let go, the bend follows the whole swipe, and a touch starts the next kick
export const LEVELS = [
  { text: "Nobody's in goal. Tap or swipe to kick!", empty: 1, easy: 999 },
  { text: "He leans before he dives. Kick it the other way!", tell: 13, true: 1, wait: .06, go: 130, r: 24, fool: 1, sharp: 0, off: 10, fix: .8, easy: 60 },
  { text: "A smaller lean, and sometimes he's faking.", tell: 9, true: .72, wait: .12, go: 150, r: 25, fool: .8, sharp: .1, off: 26, fix: .7, easy: 7 },
  { text: "No lean. He reads the ball, so bend it. Too hard and it sails.", tell: 0, true: 0, wait: .14, go: 152, r: 20, fool: .75, sharp: .12, off: 64, fix: .65, easy: 0, snap: 1 }
];
export const sport = { id: "soccer", name: "Soccer", icon: "⚽", title: "Soccer: score!", get zoom() { return G ? 1 - .36 * G.deep : 1; }, tries: 10, hint: "Swipe from the ball to the goal", hint0: "Kick it!", LEVELS, turn, down, move, up, key, step, draw, paintField, view: (v) => view(v) };

let G = null, V = null;   // G = this kick, V = the view
export const now = () => G;
const ballAt = () => [200, V.by], KZ = () => 1.75 + (V.by - 229) / 320;
export const view = (v) => { V = v; };
function turn(lvl, dots = []) {
  const Q = LEVELS[lvl], yards = Math.min(SPOT.most, SPOT.first + SPOT.step * dots.filter(Boolean).length); G = { lvl, Q, yards, deep: (yards - 12) / 18, side: 0, top: 0, knuck: 0, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], ph: "aim", t: 0, clock: 0, path: null, aim: null, k: { x: 200, side: 0, lean: 0, dx: 0, up: 0, dive: 0 }, fx: [], shake: 0, bul: null, rate: 1 };
  G.k.side = Q.empty ? 0 : Math.random() < .5 ? -1 : 1; if (lvl === 2 && Math.random() < .2) G.k.side = 0; return G;
}
// ── the swipe ──
const RUN = () => (G.Q.snap ? .07 : .3);
function down(p) { if (G.ph !== "aim") return; G.path = [p]; G.aim = null; }
function move(p) { if (G.ph !== "aim" || !G.path) return; const q = G.path[G.path.length - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > 1.5) { G.path.push(p); if (G.path.length % 5 === 0) G.host.noise("tick", cl((V.by - p.y) / 200)); } }
function up() {
  if (G.ph !== "aim" || !G.path) return; const P = G.path, a = P[0], z = P[P.length - 1]; G.path = null; const dx = z.x - a.x, dy = z.y - a.y, len = Math.hypot(dx, dy);
  if (G.Q.empty && (len < 16 || dy > -10)) { kick(cl(z.x, 125, 275), z.y < LINE ? z.y : 96, 0, .5); return; }   // T-Ball: a tap or a poke anywhere kicks it too
  if (len < 16 || dy > -10) { G.host.say("", "Swipe up at the goal"); return; }
  let bend = 0; for (const p of P) { const d = ((p.x - a.x) * -dy + (p.y - a.y) * dx) / len; if (Math.abs(d) > Math.abs(bend)) bend = d; }   // the widest the swipe got from a straight line
  if (G.Q.snap) {   // the bend from every point along the swipe, not just the widest one, so a shaky finger doesn't throw it off
    let sum = 0, way = 0; for (let i = 1; i < P.length; i++) { const p = P[i], q = P[i - 1], d = ((p.x + q.x - 2 * a.x) * -dy + (p.y + q.y - 2 * a.y) * dx) / len / 2, w = Math.hypot(p.x - q.x, p.y - q.y); sum += d * w; way += w; }
    bend = 1.5 * sum / way; bend = Math.sign(bend) * Math.max(0, Math.abs(bend) - len * .02) * 1.1;
  } else if (Math.abs(bend) < len * [9, .11, .05, .05][G.lvl]) bend = 0;   // little hands wobble: that isn't a bend
  let run = 0; for (let i = 1; i < P.length; i++) run += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
  const pow = cl((run / Math.max(.03, (z.t - a.t) / 1000) - 180) / (G.Q.snap ? 1500 : 900)), [bx, by] = ballAt(); let x = bx + dx, y = by + dy, k = 1;
  if (y > LINE + 8) { k = (by - 100) / -dy; x = bx + dx * k; y = mix(122, 76, pow); }   // a short flick: carry it on to the goal, harder = higher
  // speeding up at the end puts topspin on it: the last third of the swipe against the first third
  const pace = (from, to) => { let n = 0, s0 = null, s1 = null, way = 0; for (let i = 1; i < P.length; i++) { const w = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (way >= run * from && way <= run * to) { n += w; s0 ??= P[i - 1].t; s1 = P[i].t; } way += w; } return n / Math.max(6, s1 - s0); };
  kick(x, y, bend * Math.min(k, 2), pow, P.length > 5 ? cl((pace(.6, 1) / pace(0, .4) - 1.6) / 1.4) : 0);
}
function key(k) {
  if (G.ph !== "aim") return false; const A = G.aim || (G.aim = { x: 200, y: 104 });
  const d = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, -7], ArrowDown: [0, 7] }[k]; if (d) { A.x = cl(A.x + d[0], 84, 316); A.y = cl(A.y + d[1], 52, 130); return true; }
  if (k === " " || k === "Enter") { kick(A.x, A.y, 0, .55); return true; } return false;
}
export function kick(x, y, bend, pow, top = 0) {
  const Q = G.Q, [bx, by] = ballAt(); const most = Q.snap ? .9 : .82; if (G.lvl > 1 && pow > most) y -= (pow - most) * 130 * (1 - .75 * top);   // hit it too hard and it sails, unless topspin brings it down
  if (x > L - Q.easy && x < Rt + Q.easy) x = cl(x, L + 7, Rt - 7); if (y > TOP - Q.easy) y = Math.max(y, TOP + 7); y = Math.min(y, LINE - 5);
  bend = cl(bend, -70, 70); const dx = x - bx, dy = y - by, n = Math.hypot(dx, dy);
  Object.assign(G, { ph: "run", t: 0, aim: null, pow, bend, T: mix(.98, .56, pow) * (1 + .22 * G.deep), top, side: bend, knuck: G.lvl > 1 && pow > .7 && Math.abs(bend) < 6 && top < .3 ? 1 : 0, to: [x, y], c: [(bx + x) / 2 - dy / n * bend * 2, (by + y) / 2 + dx / n * bend * 2] });
  // where he thinks it's going: the way the ball starts out. A bend fools him
  const hx = G.c[0] - bx, hy = G.c[1] - by, guess = hy < -4 ? cl(bx + hx / hy * (LINE - 24 - by), 80, 320) : x, read = Math.random() >= Q.true;
  G.k.go = Q.empty ? null : read ? { x: Math.random() < Q.sharp ? x : mix(x, guess, Q.fool) + (Math.random() - .5) * 2 * Q.off * (G.knuck ? 1.25 : 1), y: y - 14 * top * Q.fool, wait: Q.wait + .1 * Math.random(), again: 1 } : { x: 200 + (G.k.side || (Math.random() < .5 ? -1 : 1)) * 78, y: mix(88, 122, Math.random()), wait: 0 };
}
// the way it flies: sidespin breaks late, topspin climbs and then drops, and a knuckleball can't make up its mind
const curve = (u) => { const [bx, by] = ballAt(), [x, y] = G.to, [cx, cy] = G.c, w = Math.pow(u, 1.18), b = 2 * w * (1 - w), mx = (bx + x) / 2, my = (by + y) / 2; return [mix(bx, x, u) + b * (cx - mx) + (G.knuck ? Math.sin(u * 15) * 26 * u * (1 - u) : 0), mix(by, y, u) + b * (cy - my) - G.top * 34 * 4 * Math.pow(u, 1.3) * (1 - Math.pow(u, 1.3))]; };
// ── the spin you can see: the ball is a real little globe, turned a bit every moment ──
function turnBall(dt) {
  const fly = G.ph === "fly", slow = G.ph === "done" ? Math.exp(-G.t * (G.how === "goal" ? 2.4 : 1)) : 1; if (!fly && G.ph !== "done") return; const side = cl(G.side * .5, -20, 20), wy = side * slow, wx = (G.knuck ? .5 : G.top > .2 ? -9 - 11 * G.top : Math.abs(side) > 6 ? -2 : -7) * slow, n = Math.hypot(wx, wy) || 1, a = n * dt, x = wx / n, y = wy / n, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  const R = [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c], M = G.rot, O = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O.push(R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j]); G.rot = O;
}
const far = (u) => 1 - Math.pow(1 - u, 1.3);   // things far away move less on the screen
const hands = () => [200 + G.k.dx + Math.sign(G.k.dx) * 7 * ease(Math.abs(G.k.dx) / 30), 109 - G.k.up];
const gap = () => { const [hx, hy] = hands(), stretch = 1 + .35 * cl(Math.abs(G.k.dx) / 60); return Math.hypot((G.to[0] - hx) / stretch, (G.to[1] - hy) * .92) / G.Q.r; };   // under 1 = he's got it
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); G.t += dt * G.rate; turnBall(dt * G.rate); const k = G.k, Q = G.Q, H = G.host;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "aim") { if (Q.snap) { const a = G.path && G.path[0], z = a && G.path[G.path.length - 1]; G.lead = mix(G.lead || 0, a ? cl((a.y - z.y) / 90) * .8 : 0, Math.min(1, dt * 22)); } const want = Q.tell ? k.side * Q.tell * cl((G.clock - .35) * 2.2) : 0; k.lean += (want - k.lean) * Math.min(1, dt * 7); return; }
  if (G.ph === "run" && G.t >= RUN()) { G.ph = "fly"; G.t = 0; G.stop = Q.snap ? .025 : .055; G.shake = .25 + .4 * G.pow; H.noise("kick", G.pow); H.noise("whoosh", cl(G.pow * .7 + Math.abs(G.bend) / 120)); H.buzz(12); for (let i = 0; i < 9; i++) dust(200, V.by); }
  if (G.stop > 0) { G.stop -= dt; G.t = 0; return; }   // the foot meets the ball: everything holds for a blink
  if (k.go && (G.ph === "fly" || G.ph === "done")) {
    const s = G.ph === "fly" ? G.t : G.T + G.t; if (s > k.go.wait) { const want = k.go.x - 200, d = want - k.dx, m = Q.go * dt * G.rate * (k.go.again === 0 ? .4 : 1);   // already in the air, he can only adjust a little
       k.dx += cl(d, -m, m); k.dx = cl(k.dx, -84, 84); k.dive = Math.min(1, k.dive + dt * G.rate * 2.6); const h = cl(109 - k.go.y, -10, 28); k.up += (h - k.up) * Math.min(1, dt * G.rate * 5); }
    if (G.ph === "done") k.up = Math.max(-8, k.up - dt * 60);
  }
  if (G.ph === "fly") {
    if (k.go && k.go.again && G.t > G.T * Q.fix) { k.go.again = 0; k.go.x = G.to[0]; }   // now he sees where it's really going
    const u = G.t / G.T, inside = G.to[0] > L && G.to[0] < Rt && G.to[1] > TOP;
    G.rate = !H.calm && !Q.empty && inside && u > .74 && u < 1 && gap() < 1.75 ? (Q.snap ? .55 : .34) : 1;   // a close one: time slows down
    if (u >= 1) land();
  }
  if (G.ph === "done" && G.t > (G.good ? 1.5 : 1.25)) { G.ph = "over"; H.next(); }
}
const dust = (x, y) => G.fx.push({ x, y, vx: (Math.random() - .5) * 90, vy: -20 - Math.random() * 70, t: 0, d: .35 + Math.random() * .2, r: 1.6, col: ["#7a5a33", "#3f8a42", "#5fae5c"][Math.random() * 3 | 0] });
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 120; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#6fd08c"][i % 5] }); } }
function land() {
  const [x, y] = G.to, H = G.host; G.ph = "done"; G.t = 0; G.rate = 1;
  const wide = x < L - 3 || x > Rt + 3, over = y < TOP - 3, post = !wide && !over && (x < L + 4 || x > Rt - 4 || y < TOP + 4);
  if (post) { G.how = "post"; G.off = [x < L + 4 ? 40 : x > Rt - 4 ? -40 : 0, 60]; G.shake = .7; H.noise("post"); H.done(0, "Off the post!", "So close!"); return; }
  if (wide || over) { G.how = "out"; H.done(0, over ? "Over the bar!" : "Wide!", over && G.pow > (G.Q.snap ? .9 : .82) ? "A little softer" : "Aim inside"); return; }
  if (!G.Q.empty && gap() < 1) { G.how = "save"; H.noise("glove"); H.buzz(20); H.done(0, "Saved!", G.k.go.wait ? (Math.abs(G.bend) < 8 && G.lvl > 2 ? "Try bending it" : "He read it") : "He guessed right"); return; }
  G.good = true; G.how = "goal"; G.bul = [x, y]; G.shake = .5 + .5 * G.pow; H.noise("net", G.pow); H.buzz(30);
  const corner = (x < L + 32 || x > Rt - 32) && y < TOP + 28; party(x, y, corner ? 60 : 30);
  H.bam(G.to[0], G.to[1], corner); H.done(corner ? 2 : 1, corner ? "TOP CORNER!" : G.top > .45 ? "WHAT A DIP!" : Math.abs(G.bend) > 24 ? "CURLED IT IN!" : G.knuck ? "KNUCKLEBALL!" : G.yards > 19 ? G.yards + " YARDS!" : G.pow > .75 ? "ROCKET!" : "GOAL!", "");
}
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = "butt"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The still parts, painted once for each screen size: the grass. The crowd is drawn live, by scene.mjs
function paintField(c, v) {
  let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, { x0, x1, y0, y1, by } = v;
  back(c, v, "soccer", 54);
    const g = c.createLinearGradient(0, 53, 0, 66); g.addColorStop(0, "#1f6fd0"); g.addColorStop(1, "#154b91"); c.fillStyle = g; c.fillRect(x0, 54, x1 - x0, 12); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x0, 54, x1 - x0, 1.3);
    for (let i = 0, y = 66; y < y1; i++) { const h = 11 + i * 4.5; c.fillStyle = i % 2 ? "#3f9a45" : "#4bab50"; c.fillRect(x0, y, x1 - x0, h + 1); y += h; }
    c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(x0, 66, x1 - x0, 4); for (let i = 0; i < 3200; i++) { c.fillStyle = R() < .5 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.07)"; c.fillRect(mix(x0, x1, R()), mix(70, y1, R()), 1.2, 1.2); }
    const W = "#f4fff0", yd = G ? G.yards : 12, b = mix(LINE, by, .8 * 12 / yd); poly(c, [x0, LINE, x1, LINE], 0, W, 2.4); poly(c, [84, LINE, 66, 164, 334, 164, 316, LINE], 0, W, 2); poly(c, [22, LINE, -40, b, 440, b, 378, LINE], 0, W, 2.5);
    c.beginPath(); c.ellipse(200, b, 62, 24, 0, 0, Math.PI); c.stroke(); dot(c, 200, mix(LINE, by + 3, 12 / yd), 5, 2.6, W);
}
function net(c, b) {
  const at = (u, v) => { let x = mix(mix(118, 282, u), mix(104, 296, u), v), y = mix(70, 128, v); if (b) { const d = Math.hypot(x - b[0], y - b[1]), k = b[2] * Math.exp(-d * d / 620); x += (b[0] - x) * .16 * k; y -= 11 * k; } return [x, y]; };
  c.strokeStyle = "rgba(255,255,255,.62)"; c.lineWidth = .8; c.beginPath(); for (let i = 0; i <= 22; i++) for (let j = 0; j <= 10; j++) c[j ? "lineTo" : "moveTo"](...at(i / 22, j / 10)); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 28; j++) c[j ? "lineTo" : "moveTo"](...at(j / 28, i / 8)); c.stroke();
}
const PATCH = (() => { const g = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, g), L = []; for (const s of [-1, 1]) for (const t of [-g, g]) L.push([0, s, t], [s, t, 0], [t, 0, s]); return L.map((v) => v.map((q) => q / n)); })();   // the 12 black patches
function ball(c, x, y, r) {
  const M = G.rot, P = PATCH.map(([a, b, d]) => [M[0] * a + M[1] * b + M[2] * d, M[3] * a + M[4] * b + M[5] * d, M[6] * a + M[7] * b + M[8] * d]); dot(c, x, y, r, r, "#fff", "#1b2436", Math.max(.8, r * .13)); c.save(); c.beginPath(); c.arc(x, y, r * .95, 0, 7); c.clip();
  c.strokeStyle = "rgba(27,36,54,.5)"; c.lineWidth = r * .07; c.beginPath(); for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const A = P[i], B = P[j]; if (A[2] + B[2] > .1 && A[0] * B[0] + A[1] * B[1] + A[2] * B[2] > .4) { c.moveTo(x + A[0] * r, y + A[1] * r); c.lineTo(x + B[0] * r, y + B[1] * r); } } c.stroke();
  for (const [a, b, d] of P) if (d > -.12) { c.save(); c.translate(x + a * r, y + b * r); c.rotate(Math.atan2(b, a)); dot(c, 0, 0, r * .33 * Math.max(.14, d), r * .33, "#1b2436"); c.restore(); }
  dot(c, x - r * .32, y - r * .36, r * .26, r * .2, "rgba(255,255,255,.55)"); c.restore();
}
// little lines racing around the ball the way it spins. side: which way it curls, top: over the front
function swirl(c, x, y, r, side, top, a) {
  if (a < .05) return; const t = G.host.calm ? 0 : G.clock * 9; c.save(); c.translate(x, y); c.globalAlpha = a; c.lineCap = "round"; const flat = Math.abs(side) > top * 30, s = flat ? Math.sign(side) : 1; if (!flat) c.rotate(-Math.PI / 2); for (const [w, col] of [[3.4, "rgba(18,41,77,.75)"], [1.9, "#ffd84a"]]) for (let i = 0; i < 2; i++) { const from = t * s + i * Math.PI; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .62, 0, from, from - s * 1.7, s > 0); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } c.restore();
}
// ── the two men: 16 poses in art/soccer-men.png (scripts/derby-soccer-men.py), painted in the player's colors ──
const MEN = new Image(), CW = 112, CH = 126; MEN.src = new URL("art/soccer-men.png?v=1", import.meta.url).href; let dyed = {};
const lying = () => ready() && G.k.dive && Math.abs(G.k.dx) >= 5 && G.ph !== "fly" && G.t > .4;   // the dive is over
const ready = () => MEN.complete && MEN.naturalWidth > 0;
const men = (who, look) => { const k = look.join(); if (!dyed[who] || dyed[who].k !== k) dyed[who] = { k, im: dye(MEN, ...look) }; return dyed[who].im; };
// p = which pose, the dot (ax, ay) of its cell goes on (x, y), z = size, flip = facing the other way
function pose(c, im, p, ax, ay, x, y, z, flip, turn = 0) { c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); if (turn) c.rotate(turn); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(im, p % 4 * CW, (p >> 2) * CH, CW, CH, -ax * z, -ay * z, CW * z, CH * z); c.restore(); }
function keeper(c) {
  const k = G.k, im = men("them", otherLook()), z = .62, s = Math.sign(k.dx), far = Math.abs(k.dx), calm = G.host.calm, x = 200 + k.lean + k.dx, foot = LINE + 3, [hx, hy] = hands(), shade = (w) => dot(c, x, foot - 1, w, 3, "rgba(0,0,0,.3)");
  if (k.dive && far >= 5) {   // he dives left in the picture, so the other way is flipped. In the air his gloves are what's lined up
    if (k.dive < .3) { shade(16); return pose(c, im, 12, 54, 112, x, foot, z, s > 0); }
    shade(26); return lying() ? pose(c, im, 14, 16, 112, hx, foot, z, s > 0) : pose(c, im, 13, 16, 47, hx, Math.min(hy, foot - 38), z, s > 0);
  }
  const done = G.ph === "done" || G.ph === "over"; shade(15);
  if ((G.how === "out" || G.how === "post") && done && G.t > .3) return pose(c, im, 15, 56, 112, x, foot, z);
  if (k.dive && k.up > 9) return pose(c, im, 10, 56, 113, x, foot - Math.max(0, k.up - 14), z);
  if (k.dive && (k.up < -3 || G.how === "save")) return pose(c, im, 11, 57, 112, x, foot, z);
  const sway = calm ? 0 : Math.sin(G.clock * (G.lvl === 3 ? 7 : 3.4)); pose(c, im, k.lean < -3 ? 9 : k.lean > 3 ? 9 : sway > .3 && !k.lean ? 9 : 8, 56, 112, x + sway * 1.5, foot, z, k.lean < -3);
}
const STEPS = [0, 1, 2, 3, 2, 1, 4];   // the run up, ending with his leg back
function kicker(c, mx, my, u) {
  const im = men("us", [me.hat, me.uni, me.skin]), z = KZ() * .4, calm = G.host.calm, done = G.ph === "done" || G.ph === "over"; let p = 0, y = my;
  if (G.ph === "run" || G.ph === "aim") p = u > .05 ? STEPS[Math.min(6, Math.floor(u * 7))] : 0;
  else if (G.ph === "fly") p = G.stop > 0 || G.t < .1 ? 5 : 6;
  else if (done && G.good) { p = 7; if (!calm) y -= Math.abs(Math.sin(G.t * 8)) * 7; }
  dot(c, mx, my - 1, 15 * z / .7, 4.4 * z / .7, "rgba(0,0,0,.3)"); pose(c, im, p, 55, 114, mx, y, z);
}
function draw(c, art) {
  const k = G.k, Q = G.Q, done = G.ph === "done" || G.ph === "over", hot = G.host.streak >= 3, [bx, by] = ballAt();
  // the goal, and him in it
  poly(c, [110, 66, 290, 66, 300, LINE, L, LINE], "rgba(10,40,25,.28)"); const b = G.how === "goal" ? Math.exp(-G.t * 2) * (1 + .3 * Math.sin(G.t * 17)) : 0; net(c, b > .01 && !G.host.calm ? [...G.bul, b] : null);
  poly(c, [102, 66, 118, 70], 0, "#dfe8ef", 2); poly(c, [298, 66, 282, 70], 0, "#dfe8ef", 2);
  let bz = null;   // the ball: [x, y, size, spin]
  if (done) {
    const t = G.t, [x, y] = G.to;
    if (G.how === "goal") bz = [x + (200 - x) * .05 * ease(t * 3), mix(y, LINE - 5, ease((t - .12) / .4)), 4.7, 20 + t];
    else if (G.how === "save") { const [hx, hy] = hands(); bz = [hx, lying() ? LINE - 4 : hy, 4.7, 20]; }
    else if (G.how === "post") bz = [x + G.off[0] * t, Math.min(LINE + 26, y + G.off[1] * t * (1 + t)), 4.7 + t, 20 + t * 9];
    else bz = [x + (x - bx) * .25 * t, y - 26 * t, 4.7 - 2 * t, 20 + t * 9];
  }
  if (bz) bz[2] *= 1.15 * (1 + .4 * G.deep); const behind = done && G.how !== "save" && G.how !== "post"; if (behind && bz[2] > .5) ball(c, ...bz);
  if (!Q.empty && ready()) keeper(c); else if (!Q.empty) {
    const lean = k.lean * .024, bob = G.lvl === 3 && G.ph === "aim" && !G.host.calm ? Math.sin(G.clock * 7) * 3 : 0;
    if (!k.dive || Math.abs(k.dx) < 5) man(c, art.them, k.up > 9 && k.dive ? "high" : "stand", k.up > 9 && k.dive ? 13 : 0, 200 + k.lean + bob + k.dx, LINE + 3 - Math.max(0, k.up - 9), 1.45, lean);
    else { const s = Math.sign(k.dx), a = cl(Math.abs(k.dx) / 60); man(c, art.them, s < 0 ? "diveL" : "diveR", mix(4, 14, k.dive), 200 + k.dx - s * 8, LINE + 3 - Math.max(0, k.up) * .8 - 7 * a, 1.45, s * .72 * ease(a)); }
  }
  poly(c, [L, LINE + 1, L, TOP, Rt, TOP, Rt, LINE + 1], 0, "#8fa1ae", 6); poly(c, [L, LINE + 1, L, TOP, Rt, TOP, Rt, LINE + 1], 0, "#fff", 4);
  // Eugene waits by the sideline and hops for a goal. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.how === "goal" && !G.host.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0; if (art.dog.naturalWidth) { dot(c, 96, by + 6, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, 74, by - 33 - hop, 46, 40.8); }
  // your man
  const z = KZ(), u = G.ph === "run" ? mix(G.lead || 0, 1, cl(G.t / RUN())) : G.ph === "aim" ? G.lead || 0 : 1, mx = mix(200 - 38, 200 - 9, u), my = mix(by + 24, by + 9, u);
  if (ready()) kicker(c, mx + (done && G.good ? Math.min(26, G.t * 26) : 0), my, u); else if (G.ph === "aim" && !(u > .05)) man(c, art.us, "go1", 8, mx, my - (G.host.calm ? 0 : Math.abs(Math.sin(G.clock * 5)) * 1.6), z); else man(c, art.us, "go1", G.ph === "run" || G.ph === "aim" ? u * 14 : G.ph === "fly" ? 7 : G.good ? (G.clock * 20) % 15 : 9, mx + (done && G.good ? Math.min(26, G.t * 26) : 0), my, z);
  // the ball, on its spot or on its way
  if (G.ph === "aim" || G.ph === "run") { dot(c, bx + 2, by + 6, 8, 3.6, "rgba(0,0,0,.32)"); if (hot) flames(c, bx, by, 8); ball(c, bx, by, 8 * (1 + .3 * G.deep));
    if (G.yards > SPOT.first) words(c, G.yards + " YARDS", bx + 58, by + 6, 10, "#fff"); }
  else if (G.ph === "fly") {
    const q = cl(G.t / G.T), f = far(q), [x, y] = curve(f), r = mix(8.6, 6.2, f) * (1 + .4 * G.deep); dot(c, x, mix(by + 6, LINE + 2, f), r, r * .45, "rgba(0,0,0,.3)");
    const N = Math.abs(G.bend) > 10 || G.top > .2 || G.knuck ? 24 : 12; for (let i = N; i > 0; i--) { const v = q - i * .022; if (v < 0) continue; const [X, Y] = curve(far(v)); c.globalAlpha = (hot ? .75 : .5) * (1 - i / (N + 1)); dot(c, X, Y, r * .8 * (1 - i / (N + 3)), r * .8 * (1 - i / (N + 3)), hot ? ["#ff5a1f", "#ffc629", "#fff3b0"][i % 3] : "#fff"); } c.globalAlpha = 1; ball(c, x, y, r); swirl(c, x, y, r, G.side, G.top, cl(Math.max(Math.abs(G.side) / 22, G.top) * 1.2) * cl(q * 6));
  } else if (bz && !behind) ball(c, ...bz);
  // your swipe: it glows gold, wider as it goes
  if (G.path && G.path.length > 1) { const P = G.path, ox = bx - P[0].x, oy = by - P[0].y; c.lineCap = c.lineJoin = "round"; for (const [w, col] of [[9, "rgba(14,27,51,.35)"], [5.5, "#ffd84a"], [2, "#fff"]]) { c.beginPath(); P.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p.x + ox, p.y + oy)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); } }
  if (G.aim) { dot(c, G.aim.x, G.aim.y, 9, 9, "rgba(242,183,5,.3)", "#f2b705", 2.4); dot(c, G.aim.x, G.aim.y, 2, 2, "#fff"); }
  // where your thumb goes, and what it does
  if (G.ph === "aim" && G.host.guide && !G.path && !G.aim) { const H = G.host, p = pad(V), y = p.y; cue(c, V, Q.empty ? [[p.x, y]] : [0, 1, 2, 3, 4, 5, 6].map((i) => [p.x + 48 * i / 6 + (G.lvl > 1 ? 26 * Math.sin(i / 6 * 3.14) : 0), y - 92 * i / 6]), Q.empty ? "TAP TO KICK!" : G.lvl > 1 ? "SWIPE A CURVE!" : "SWIPE TO KICK!", { t: G.clock, big: H.guide > 1, calm: H.calm }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
function flames(c, x, y, r) { const t = G.host.calm ? 0 : G.clock * 14; for (let i = 0; i < 7; i++) { const s = Math.sin(t + i * 2.1); c.globalAlpha = .75; dot(c, x + (i - 3) * r * .3, y - r * .5 - Math.abs(s) * r * .8, r * .42, r * .7, ["#ff5a1f", "#ffc629"][i % 2]); } c.globalAlpha = 1; }

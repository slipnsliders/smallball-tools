// Basketball: you stand still, pull back like a slingshot, aim, and let go. Three of the ten are trick shots.
// The ball really flies: it bounces off the rim, the glass, the floor and whatever else is in the way (fly() below), and the dots you aim with come from the same rules.
// Everything is drawn in "park" units: x 100 to 300 across the middle, the floor near the bottom, whatever the screen.
import { cue, pad, words } from "./cue.mjs?v=16";
import { cl, mix, man, fans } from "./kit.mjs?v=16";
const HALF = 14, BR = 6.6, KZ = 1.75, RIM = 122, HAND = 62;   // half the rim's width, the ball, how big you are, and how high the rim and your hands are
const PULL = 92, SLOW = 100, FAST = 345, G0 = 330, H = 1 / 240;   // how far you can pull, the softest and the hardest shot, how hard the ball falls, and one tick of its flight
// spot = how far from the hoop: the first shot, how much farther after each one that goes in, and the farthest · dots = how much of the way your dots show · help = how far off your pull can be and still be nudged to a good one · block = he jumps in front of you
export const LEVELS = [
  { text: "Tap or pull, and up it goes!", spot: [80, 4, 110], dots: 1, help: .5, easy: 1 },
  { text: "Pull back, aim the dots at the hoop, and let go!", spot: [90, 9, 165], dots: 1, help: .055, tricks: 1 },
  { text: "Fewer dots, longer shots, and three trick shots.", spot: [105, 11, 195], dots: .55, help: .014, tricks: 1 },
  { text: "Hardly any dots, and he jumps to block it. Shoot when he's down!", spot: [115, 12, 215], dots: .3, help: 0, tricks: 1, block: 1 }
];
// The trick shots. far = how far out you stand. Do the trick for 3 points; if it just goes in, that's still 1
const TRICKS = {
  glass: { name: "Trick shot!", text: "Bank it in off the glass", far: 112 },
  tower: { name: "Trick shot!", text: "Over the pie tower", far: 140 },
  bounce: { name: "Trick shot!", text: "A soft lob off the trampoline", far: 190 },
  ring: { name: "Trick shot!", text: "Through the ring, then in", far: 150 },
  wheels: { name: "Trick shot!", text: "The hoop is on wheels", far: 125 }
};
export const sport = { id: "basketball", name: "Basketball", icon: "🏀", title: "Basketball: pull and shoot", tries: 10, board: "hoops", hint: "Pull back, aim, and let go", hint0: "Tap to shoot!", bare: true, LEVELS, get zoom() { return G ? zoom(G.far) : 1; }, turn, down, move, up, key, step, draw, paintField, view: (v) => { V = v; if (G) set(); }, wall: (v) => floor(v) - 46 };

let G = null, V = null, deck = [];
export const now = () => G;
const floor = (v = V) => v.by + 8, RY = () => floor() - RIM, zoom = (far) => 1 - .28 * cl((far - 120) / 80), RX = () => 200 + 84 / zoom(G ? G.far : 0), me = () => RX() - G.far, dog = () => 200 - 102 / zoom(G ? G.far : 0);
function turn(lvl, dots = [], trick) {
  const Q = LEVELS[lvl], n = dots.length, made = dots.filter(Boolean).length; let miss = 0; for (let i = n - 1; i >= 0 && !dots[i]; i--) miss++;
  if (trick === undefined) { trick = null; if (Q.tricks && n % 3 === 0 && n) { if (!deck.length) deck = Object.keys(TRICKS).sort(() => Math.random() - .5); trick = deck.pop(); } }
  let far = trick ? TRICKS[trick].far : Math.min(Q.spot[2], Q.spot[0] + Q.spot[1] * made); if (lvl === 1 && miss > 1 && !trick) far = Q.spot[0];   // two misses in a row: take a few steps closer
  G = { lvl, Q, far, trick, ph: "aim", t: 0, clock: 0, fx: [], shake: 0, rate: 1, net: 0, wob: 0, trail: [], ball: null, aim: null, p0: null, spin: 0, let: 0, left: 0, foe: Q.block && !trick ? Math.random() * 1.6 : null }; if (V) set(); return G;
}
sport.intro = () => (G.trick ? [TRICKS[G.trick].name, TRICKS[G.trick].text] : G.host.teach ? ["", G.lvl ? sport.hint : sport.hint0] : []);
// what stands in the way of a trick shot, and where
function set() { G.still = G.gate = null; if (G.trick === "ring") { const s = good(1.02, 0, "in"); if (s) { const y = Math.min(...s.path.map((q) => q[1])), i = s.path.findIndex((q) => q[1] === y); G.gate = [s.path[i][0], y]; } } if (G.trick !== "wheels" && G.foe === null) G.still = things(0); }
const hoopX = (t) => RX() + (G.trick === "wheels" ? (Math.sin(t * 1.5) - 1) * 26 : 0), from = () => [me() + 17, floor() - HAND];
const foeAt = (t) => { const u = ((t + G.foe) % 1.6) / .6; return [me() + 47, u < 1 ? 27 * 4 * u * (1 - u) : 0]; };   // the man in front of you: where he is, and how high he has jumped
const mid = () => me() + 17 + (G.far - 17) * .5, TOWER = 118, TRAMP = () => [me() + 17 + (G.far - 17) * .47, floor() - 13, 27];
// ── the ball in the air ──
// everything it can hit at time t: a line from (0,1) to (2,3), how bouncy, and what it is
function things(t) {
  if (G.still) return G.still;   // nothing moves on most shots, so it is worked out once
  const x = hoopX(t), y = RY(), F = floor(), L = [[x - HALF, y, x - HALF, y, .5, "rim"], [x + HALF, y, x + 19, y, .5, "rim"], [x + 20, y - 46, x + 20, y + 7, .66, "board"]];
  if (G.foe !== null) { const [a, b] = foeAt(t); L.push([a + 10, F - 74 - b, a, F - 20 - b, .45, "slap"]); }
  if (G.trick === "tower") L.push([mid() - 14, F - TOWER, mid() + 14, F - TOWER, .4, "tower"], [mid() - 14, F - TOWER, mid() - 14, F, .4, "tower"], [mid() + 14, F - TOWER, mid() + 14, F, .4, "tower"]);
  if (G.trick === "bounce") { const [a, b, w] = TRAMP(); L.push([a - w, b, a + w, b, 1, "tramp"]); }
  if (G.gate) for (const s of [-1, 1]) L.push([G.gate[0], G.gate[1] + s * 25, G.gate[0], G.gate[1] + s * 25, .5, "gate"]);
  return L;
}
// one tick. Returns what it hit, if anything
function tick(b, t) {
  const px = b.x, py = b.y; b.vy += G0 * H; b.x += b.vx * H; b.y += b.vy * H; const F = floor() - BR, hx = hoopX(t), ry = RY(); let hit = "";
  if (b.net > 0) { b.net -= H; b.vx *= .97; b.vy = Math.min(b.vy, 95); b.x += (hx - b.x) * .04; }   // down through the net
  else for (const [x1, y1, x2, y2, e, kind] of things(t)) {
    const lx = x2 - x1, ly = y2 - y1, n2 = lx * lx + ly * ly, u = n2 ? cl(((b.x - x1) * lx + (b.y - y1) * ly) / n2) : 0; let nx = b.x - x1 - lx * u, ny = b.y - y1 - ly * u; const d = Math.hypot(nx, ny); if (d >= BR || !d) continue; nx /= d; ny /= d; const v = b.vx * nx + b.vy * ny; b.x += nx * (BR - d); b.y += ny * (BR - d);
    if (v < 0) { if (kind === "tramp") { if (ny < 0) { b.vy = -Math.max(200, Math.abs(b.vy) * 1.27); b.tramp = 1; hit = kind; } continue; } b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; if (v < -8) { hit = kind; b[kind] = (b[kind] || 0) + 1; } }
  }
  if (G.gate && !b.gate && !b.through && (px - G.gate[0]) * (b.x - G.gate[0]) <= 0 && b.vx > 0 && Math.abs(b.y - G.gate[1]) < 25) b.through = 1;
  if (!b.in && py < ry && b.y >= ry && b.vy > 0) { if (Math.abs(b.x - hx) < HALF - 1) { b.in = 1; b.net = .24; hit = "in"; } else b.miss ??= b.x - hx; }
  else if (!b.in && py > ry && b.y <= ry && Math.abs(b.x - hx) < HALF) { b.y = ry; b.vy = Math.abs(b.vy) * .4; }   // not up through the net
  if (b.y > F) { b.y = F; if (b.vy > 14) { hit = "floor"; b.floor = (b.floor || 0) + 1; } b.vy *= -.6; b.vx *= .8; }
  if (b.x < dog() + 48 && b.vx < 0) b.vx *= -.3;   // never at Eugene
  return hit;
}
const toss = (a, v) => ({ x: from()[0], y: from()[1], vx: Math.cos(a) * v, vy: -Math.sin(a) * v, in: 0, net: 0 });
const did = (b) => !G.trick || { glass: b.board, tower: 1, bounce: b.tramp, ring: b.through, wheels: 1 }[G.trick];
// where a shot would go, all the way to the floor
function fly(a, v, t0 = G.clock) { const b = toss(a, v), path = [[b.x, b.y]]; let t = t0, off = 99; for (let i = 1; i < 900 && !b.in && !b.floor; i++) { t += H; tick(b, t); if (b.in) off = Math.abs(b.x - hoopX(t)); if (i % 5 === 0) path.push([b.x, b.y]); } return { b, path, off, a, v }; }
// the nearest good shot at this angle: near = the pull you have, or 0 to look everywhere
function good(a, near, want, most = 1) { let best = null; for (let i = 0; i <= (near ? 24 : 130); i++) { const k = near ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 12 * most : 0, s = fly(a, near ? cl(near * (1 + k), SLOW, FAST) : mix(SLOW, FAST, i / 130)); if (!s.b.in || (want !== "in" && !did(s.b))) continue; s.cost = Math.abs(k) / most * 5 + (s.b.rim ? 6 : 0) + (s.b.board ? 4 : 0) + s.off * .5; if (!best || s.cost < best.cost) best = s; } return best; }
// T-Ball, the keys and the thumb guide all start from a shot that works
export const pullFor = (s) => length(s.v);
export function solve() { let best = null; for (const a of G.trick === "bounce" ? [1.12, 1.2, 1, 1.28] : G.trick === "tower" ? [1.15, 1.22, 1.08] : [1.02, 1.1, .94, 1.18, .86]) { const s = good(a, 0); if (s && (!best || s.cost < best.cost)) best = s; if (best && best.cost < 3) break; } return best || good(1.02, 0, "in") || fly(1.02, 260); }
// ── the pull ──
function pulled(p) {
  const a = G.p0, dx = a.x - p.x, dy = p.y - a.y, len = Math.hypot(dx, dy) * zoom(G.far); if (len < 9) return null; if (dy < -4 && dx < 4) return { bad: 1 };
  return line(cl(Math.atan2(dy, dx), .45, 1.45), Math.min(len, PULL));
}
const speed = (len) => mix(SLOW, FAST, cl(len / PULL) ** .8), length = (v) => PULL * ((v - SLOW) / (FAST - SLOW)) ** 1.25;
function line(a, len) {
  const Q = G.Q, v = speed(len); let s = null, lock = 0;
  if (Q.help) { s = Q.easy ? solve() : good(a, v, "", Q.help); lock = !!s; if (!s && G.trick) s = good(a, v, "in", Q.help); }
  return { ...(s || fly(a, v)), len, dir: a, lock };
}
function down(p) { if (G.ph !== "aim") return; G.p0 = p; G.aim = null; }
function move(p) {
  if (G.ph !== "aim" || !G.p0) return; const was = G.aim, n = was && was.len ? was.len / 9 | 0 : 0; G.aim = pulled(p); G.held = 0; const A = G.aim; if (!A || A.bad) return;
  if (A.lock && !(was && was.lock)) { G.host.noise("tick", 1); G.host.buzz(8); } else if ((A.len / 9 | 0) !== n) G.host.noise("tick", A.len / PULL * .5);
}
function up(gone) {
  if (G.ph !== "aim" || !G.p0) return; const A = G.aim; G.p0 = null; if (gone) { G.aim = null; return; }
  if (G.Q.easy) return shoot(solve()); if (!A || A.bad) { G.aim = null; G.host.say("", "Pull back, then let go"); return; } shoot(A);
}
function key(k) {
  if (G.ph !== "aim") return false; const go = k === " " || k === "Enter", d = { ArrowUp: [.04, 0], ArrowDown: [-.04, 0], ArrowRight: [0, 2], ArrowLeft: [0, -2] }[k]; if (!go && !d) return false;
  const A = G.aim && !G.aim.bad ? G.aim : (() => { const s = solve(); return line(s.a, length(s.v) * [1, 1, .94, .9][G.lvl]); })();
  if (go && (G.aim || G.lvl < 2)) shoot(A); else G.aim = d && G.aim ? line(cl(A.dir + d[0], .45, 1.45), cl(A.len + d[1], 9, PULL)) : A; G.held = 1; return true;
}
export function shoot(s) { if (s.v < 100) return; if (G.trick === "wheels" && G.Q.help) s = good(s.a, s.v, "", Math.max(.03, G.Q.help)) || s; Object.assign(G, { ph: "fly", t: 0, let: .0001, from: G.aim ? G.aim.len : 40, aim: null, p0: null, ball: toss(s.a, s.v), left: 0 }); G.host.noise("whoosh", .3); G.host.buzz(10); }
function step(dt) {
  G.shake = Math.max(0, G.shake - dt * 3); G.net = Math.max(0, G.net - dt * 1.5); G.wob = Math.max(0, G.wob - dt * 2); G.tr = Math.max(0, (G.tr || 0) - dt * 3); if (G.let) G.let += dt; const X = G.host, b = G.ball;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (!b) { G.clock += dt; if (G.trick === "wheels" && G.aim && !G.aim.bad) G.aim = line(G.aim.dir, G.aim.len); return; }
  const near = !b.in && b.rim && !G.told && Math.abs(b.x - hoopX(G.clock)) < 34 && b.y < RY() + 8; G.rate = near && !X.calm ? .5 : 1;   // on the rim, time slows down
  G.t += dt; G.spin += dt * 9 * G.rate * (b.vx < 0 ? -1 : 1); G.left += dt * G.rate;
  while (G.left >= H) {
    G.left -= H; G.clock += H; const hit = tick(b, G.clock); if (!hit) continue; const loud = cl(Math.hypot(b.vx, b.vy) / 260, .15, 1);
    if (hit === "rim" || hit === "gate") { X.noise("rim", loud); X.buzz(12); G.shake = Math.max(G.shake, .3); if (hit === "rim") G.wob = 1; }
    else if (hit === "board") { X.noise("board", loud); G.shake = .3; G.wob = .6; if (G.trick === "glass" && !G.told) X.bam(b.x - 16, b.y - 20, false); } else if (hit === "slap") { X.noise("glove"); X.buzz(25); G.shake = .7; }
    else if (hit === "tower") { X.noise("bounce", .5); G.tower = 1; } else if (hit === "tramp") { X.noise("bounce", 1); X.buzz(15); G.tr = 1; }
    else if (hit === "floor") X.noise("bounce", .5 * loud);
    if (G.told) continue;
    if (hit === "in") {
      const trick = G.trick && did(b), clean = !b.rim && !b.board, n = trick ? 3 : clean || (b.board && !b.rim) ? 2 : 1; G.how = trick ? "trick" : clean ? "swish" : b.board ? "bank" : "in"; G.net = 1; X.noise("net", n > 1 ? .9 : .4); X.buzz(30); G.shake = .5; party(b.x, b.y, n > 1 ? 55 : 26); X.bam(b.x - 52, b.y - 6, n > 1);
      tell(n, trick ? "TRICK SHOT!" : clean ? (G.far > 160 ? "FROM DEEP!" : "SWISH!") : b.board ? "BANK SHOT!" : (b.rim || 0) > 1 ? "It rolled in!" : "It's good!", G.trick && !trick ? "It counts, but not the trick" : "");
    } else if (hit === "floor") {
      const m = b.miss; if (b.slap) { G.how = "block"; tell(0, "Blocked!", "Shoot when he's down, or aim higher"); } else if (b.tower) { G.how = "tower"; tell(0, "Into the tower!", "Aim higher"); } else if (b.rim) { G.how = "rim"; tell(0, "Off the rim!", m < 0 ? "Just a little farther" : "Just a little softer"); }
      else if (m === undefined || m < 0) { G.how = "short"; tell(0, "Too short!", m === undefined && b.vy > 0 ? "Aim higher" : "Pull back farther"); } else { G.how = "long"; tell(0, "Too long!", "Don't pull so far"); }
    }
  }
  if (!G.trail.length || Math.hypot(b.x - G.trail[G.trail.length - 1][0], b.y - G.trail[G.trail.length - 1][1]) > 4) { G.trail.push([b.x, b.y]); if (G.trail.length > 13) G.trail.shift(); }
  if (!G.told && G.t > 7) { G.how = "stuck"; tell(0, "So close!", ""); }
  if (G.told && (G.end += dt) > (G.good ? 1.25 : 1.05) && G.ph !== "over") { G.ph = "over"; X.next(); }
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
  const R0 = RX() - 284; c.save(); c.translate(R0, 0); poly(c, [212, F - 20, 330, F - 20, 344, F + 22, 200, F + 22], "rgba(31,79,160,.8)", "#fff", 2.2); c.closePath(); c.stroke();   // the paint under the hoop
  c.beginPath(); c.ellipse(206, F + 1, 30, 21, 0, Math.PI * .5, Math.PI * 1.5); c.strokeStyle = "#fff"; c.lineWidth = 2.2; c.stroke(); c.restore(); poly(c, [x0, F - 28, x1, F - 28], 0, "#fff", 2);
  if (G) { c.beginPath(); c.ellipse(RX() - 118, F + 1, 26, 24, 0, Math.PI * .5, Math.PI * 1.5); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 2; c.stroke(); }   // way out there: the long line
}
function ball(c, x, y, r, spin) {
  dot(c, x, y, r, r, "#e8792b", "#3a1a08", Math.max(.8, r * .14)); c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = "#3a1a08"; c.lineWidth = r * .13; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.moveTo(-r * .72, -r * .7); c.quadraticCurveTo(-r * .1, 0, -r * .72, r * .7); c.moveTo(r * .72, -r * .7); c.quadraticCurveTo(r * .1, 0, r * .72, r * .7); c.stroke(); c.restore(); dot(c, x - r * .35, y - r * .4, r * .22, r * .16, "rgba(255,255,255,.45)");
}
function hoop(c, front) {
  const X = G.host.calm ? 0 : Math.sin(G.clock * 60) * 1.4 * G.wob, x = hoopX(G.clock), ry = RY(), y = ry + X, F = floor();
  if (!front) {
    poly(c, [x + 42, F - 12, x + 42, ry - 8, x + 24, ry - 14], 0, "#39425c", 6); if (G.trick === "wheels") { c.fillStyle = "#e8452c"; c.fillRect(x + 24, F - 14, 36, 8); for (const s of [30, 54]) { dot(c, x + s, F - 4, 5.4, 5.4, "#12182b"); c.save(); c.translate(x + s, F - 4); c.rotate(x * .18); poly(c, [-3.6, 0, 3.6, 0], 0, "#dfe7f5", 1.4); poly(c, [0, -3.6, 0, 3.6], 0, "#dfe7f5", 1.4); c.restore(); } } else dot(c, x + 42, F - 11, 13, 4, "#39425c");
    const lit = G.trick === "glass" && G.ph === "aim"; poly(c, [x + 19, ry - 48, x + 28, ry - 52, x + 28, ry + 9, x + 19, ry + 6], lit ? "#ffe680" : "#f4f7fb", "#8fa1ae", 1.4); poly(c, [x + 21, ry - 27, x + 25.5, ry - 29, x + 25.5, ry - 6, x + 21, ry - 7, x + 21, ry - 27], 0, "#d8342b", 1.6); poly(c, [x + HALF, y, x + 20, ry], 0, "#b8381c", 3);
    c.beginPath(); c.ellipse(x, y, HALF, 4, 0, Math.PI, Math.PI * 2); c.strokeStyle = "#b8381c"; c.lineWidth = 3; c.stroke(); return;
  }
  // the net, puffed out while a ball goes through
  const k = G.host.calm ? 0 : G.net, puff = Math.sin(k * Math.PI) * 4, sway = k ? Math.sin(G.clock * 26) * 3 * k : 0, at = (i, j) => { const u = i / 6 * 2 - 1, v = j / 4; return [x + u * (mix(HALF - 1, 7.5, Math.sqrt(v)) + puff * v) + sway * v, y + 1 + Math.sqrt(1 - u * u) * 3.6 * (1 - v * .4) + v * (22 - puff)]; };
  c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1; c.beginPath(); for (let j = 0; j < 4; j++) for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) if (i + s >= 0 && i + s <= 6 && (i + j) % 2 === 0) { c.moveTo(...at(i, j)); c.lineTo(...at(i + s, j + 1)); } c.stroke();
  c.beginPath(); c.ellipse(x, y, HALF, 4, 0, 0, Math.PI); c.strokeStyle = "#f0522b"; c.lineWidth = 3.4; c.stroke();
}
// the pie tower, the trampoline and the ring
function props(c, front) {
  const F = floor(), x = mid(), calm = G.host.calm;
  if (G.trick === "tower" && !front) { const n = 11, h = TOWER / n; dot(c, x, F + 1, 24, 5, "rgba(0,0,0,.3)"); for (let i = 0; i < n; i++) { const y = F - i * h, s = calm ? 0 : Math.sin(G.clock * 2 + i * .25) * i * (G.tower ? .32 : .07); poly(c, [x - 13 + s, y, x + 13 + s, y, x + 17 + s, y - h * .62, x - 17 + s, y - h * .62], "#c9d2e0", "#6b7890", 1); c.beginPath(); c.roundRect(x - 18 + s, y - h * .86, 36, h * .36, 2.4); c.fillStyle = "#e2a75a"; c.fill(); c.strokeStyle = "#8a5a22"; c.lineWidth = 1; c.stroke(); if (i === n - 1) { dot(c, x + s, y - h * .84, 15, 3.4, "#c8283a", "#8a1626", 1); for (const d of [-8, 0, 8]) dot(c, x + d + s, y - h * .95, 2.6, 2.2, "#f0566a"); } } }
  if (G.trick === "bounce" && !front) { const [a, b, w] = TRAMP(), dip = calm ? 0 : Math.sin(G.tr * 9) * 6 * G.tr; dot(c, a, F + 1, w + 4, 5, "rgba(0,0,0,.3)"); for (const s of [-1, -.35, .35, 1]) poly(c, [a + s * (w - 3), b + 2, a + s * (w + 1), F + 1], 0, "#39425c", 3); c.beginPath(); c.moveTo(a - w, b); c.quadraticCurveTo(a, b + 1 + Math.max(0, dip) * 2, a + w, b); c.quadraticCurveTo(a, b + 11, a - w, b); c.fillStyle = "#12182b"; c.fill(); poly(c, [a - w - 2, b, a - w * .55, b + 1.4], 0, "#4fc1f0", 5); poly(c, [a + w + 2, b, a + w * .55, b + 1.4], 0, "#4fc1f0", 5); }
  if (G.gate) { const [gx, gy] = G.gate, lit = G.ball && G.ball.through; if (!front) poly(c, [gx, V.y0, gx, gy - 28], 0, "#8fa1ae", 1.6); c.beginPath(); c.ellipse(gx, gy, 9, 26, 0, front ? Math.PI * .5 : -Math.PI * .5, front ? Math.PI * 1.5 : Math.PI * .5); c.strokeStyle = "#12182b"; c.lineWidth = 7; c.stroke(); c.strokeStyle = lit ? "#8dff9a" : "#f2b705"; c.lineWidth = 4.2; c.stroke(); }
}
function draw(c, art) {
  const Q = G.Q, X = G.host, F = floor(), hot = X.streak >= 3, held = G.ph === "aim", A = held && G.aim && !G.aim.bad ? G.aim : null, x = me(), [hx, hy] = from(), back = A ? A.len / PULL : 0;
  hoop(c, false); props(c, false);
  // Eugene watches from the sideline and hops when one goes in. His art is his own: don't recolor him, and no ball ever gets near him
  const hop = G.good && !X.calm ? Math.abs(Math.sin(G.end * 9)) * 9 * cl(1.4 - G.end) : 0, e = dog(); if (art.dog.naturalWidth) { dot(c, e, F + 14, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, e - 22, F - 25 - hop, 46, 40.8); }
  // the man in front of you, hands up, jumping every so often
  if (G.foe !== null) { const [a, y] = foeAt(G.clock); dot(c, a, F + 1, 13 - y * .14, 4, "rgba(0,0,0,.28)"); man(c, art.them, "high", y > 1 ? 14 : 11, a - 1, F - y, KZ); }
  // you: feet planted. Your knees bend as you pull, and you follow through
  dot(c, x + 2, F + 1, 14, 4.4, "rgba(0,0,0,.3)"); const u = G.let, rise = G.ball ? 5 * cl(u * 14) * cl(1.6 - u * 2) : 0; man(c, art.us, "high", G.ball ? (u > .9 ? 11 : 14) : 10.5 - back * 2.4, x, F + back * 3 - rise, KZ);
  // the dots: where it will go, as far as you can see
  if (A) { const n = Math.max(3, Math.round(A.path.length * Q.dots)), col = A.lock ? "#ffd84a" : "#fff"; for (let i = 3; i < n; i += 3) { const [px, py] = A.path[i], k = 1 - i / n * .55; dot(c, px, py, 3.1 * k + .8, 3.1 * k + .8, "rgba(18,41,77,.75)"); dot(c, px, py, 3.1 * k, 3.1 * k, col); } }
  // the ball: in your hands, or on its way
  const b = G.ball, dir = A ? A.dir : 1, at = b ? [b.x, b.y] : [hx - Math.cos(dir) * back * 11, hy + Math.sin(dir) * back * 9 + (X.calm || A ? 0 : Math.sin(G.clock * 3) * .8)], behind = b && b.in && b.y < RY() + 34;
  if (b) { dot(c, at[0], F + 1, 6, 2.2, `rgba(0,0,0,${.3 - .2 * cl((F - at[1]) / 160)})`); if (!b.in && !b.floor) { const L = G.trail; for (let i = 0; i < L.length; i++) { c.globalAlpha = (hot ? .7 : .4) * i / L.length; dot(c, ...L[i], BR * (.35 + .6 * i / L.length), BR * (.35 + .6 * i / L.length), hot ? ["#ff5a1f", "#ffc629", "#fff3b0"][i % 3] : "#ffe2b8"); } c.globalAlpha = 1; } }
  if (behind) ball(c, ...at, BR, G.spin); hoop(c, true); if (!behind) { if (hot && held) flames(c, ...at, BR); ball(c, ...at, BR, held ? .4 : G.spin); } props(c, true);
  // your pull: a rubber band back from the ball, green for soft and red for hard
  if (A) { const l = 12 + back * 40, ex = at[0] - Math.cos(dir) * l, ey = at[1] + Math.sin(dir) * l, col = `hsl(${mix(130, 8, back)},85%,52%)`; poly(c, [...at, ex, ey], 0, "rgba(14,27,51,.5)", 7); poly(c, [...at, ex, ey], 0, col, 4.4); dot(c, ex, ey, 6.4, 6.4, "#fff", col, 3); ball(c, ...at, BR, .4); if (A.lock && !Q.easy && X.guide) words(c, "LET GO!", x + 20, Math.min(F + 26, V.y1 - 9), 13, "#8dff9a"); }
  // where your thumb goes, and what it does
  if (held && X.guide && !G.p0 && !A) { const p = pad(V), room = Math.min(34, V.y1 - p.y - 6), top = Math.min(p.y - 12, V.y1 - 44), q = [p.x + 14, top]; cue(c, V, Q.easy ? [[p.x, p.y]] : [q, [q[0] - 21, q[1] + Math.max(26, room)]], Q.easy ? "TAP TO SHOOT!" : "PULL BACK!", { t: G.clock, big: X.guide > 1, calm: X.calm, at: Q.easy ? 0 : [q[0] + 62, q[1] + 14] }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
function flames(c, x, y, r) { const t = G.host.calm ? 0 : G.clock * 14; for (let i = 0; i < 7; i++) { const s = Math.sin(t + i * 2.1); c.globalAlpha = .75; dot(c, x + (i - 3) * r * .3, y - r * .5 - Math.abs(s) * r * .8, r * .42, r * .7, ["#ff5a1f", "#ffc629"][i % 2]); } c.globalAlpha = 1; }

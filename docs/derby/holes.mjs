// ⛳ The 45 mini putt holes, and how a ball rolls on them. No pictures in here (golf.mjs draws them), so the test can play every hole by itself.
// Seen from straight above: x across (110 to 290), d = how far away (4 to 250). LONG stretches every hole that way when it's built (up to 412), and WIDER does the same sideways (88 to 312), so change those two numbers for longer or wider holes.
//   m = more pieces, already placed on the long hole ·
//   n = name · o = the outside walls, corner by corner · t = where you start · c = the cup · w = the way there, corner by corner (T-Ball rolls along it) · i = what's on it · lean = [right, up the hill]
const box = (x0, d0, x1, d1) => [[x0, d0], [x0, d1], [x1, d1], [x1, d0]];
const LANE = box(160, 4, 240, 244), WIDE = box(126, 4, 274, 244), MID = box(144, 4, 256, 244);
// the pieces
const block = (x0, d0, x1, d1) => ({ k: "block", x0, d0, x1, d1 }), post = (x, d, r = 9) => ({ k: "post", x, d, r }), pond = (x, d, a, b) => ({ k: "pond", x, d, a, b }), sand = (x, d, a, b) => ({ k: "sand", x, d, a, b });
const hill = (x, d, r, push = 90) => ({ k: "hill", x, d, r, push }), bowl = (x, d, r, push = 60) => ({ k: "hill", x, d, r, push: -push }), fast = (x0, d0, x1, d1, ax, ad) => ({ k: "fast", x0, d0, x1, d1, ax, ad });
const pipe = (x, d, X, D, vx = 0, vd = 1) => ({ k: "pipe", x, d, X, D, vx, vd }), mill = (x, d, half, speed = 1) => ({ k: "mill", x, d, half, speed }), castle = (x, d, half, speed = 1) => ({ k: "castle", x, d, half, speed });
const spin = (x, d, len, speed = 1.6) => ({ k: "spin", x, d, len, speed }), log = (x, d, far, len = 34, speed = 1.3) => ({ k: "log", x, d, far, len, speed });
export const HOLES = [
  { n: "First Pitch", o: LANE, t: [200, 20], c: [200, 205], i: [] },
  { n: "The Windmill", m: [post(178, 290), post(222, 290)], o: LANE, t: [200, 20], c: [200, 212], i: [mill(200, 118, 40)] },
  { n: "Dogleg Left", m: [sand(222, 140, 11, 24)], o: [[210, 4], [210, 170], [124, 170], [124, 244], [276, 244], [276, 4]], t: [243, 20], c: [150, 207], w: [[243, 207]], i: [] },
  { n: "Speed Strip", m: [post(180, 290), post(220, 290)], o: LANE, t: [200, 20], c: [200, 214], i: [fast(182, 70, 218, 122, 0, 150)] },
  { n: "Castle Gate", m: [fast(184, 66, 216, 120, 0, 130)], o: LANE, t: [200, 20], c: [200, 214], i: [castle(200, 124, 40)] },
  { n: "Bumper Alley", m: [post(228, 318), post(172, 326)], o: MID, t: [200, 20], c: [200, 218], w: [[200, 90], [226, 120], [200, 170]], i: [post(176, 92), post(200, 126, 10), post(174, 160), post(230, 160)] },
  { n: "The Pond", m: [sand(248, 320, 17, 28), post(238, 270)], o: WIDE, t: [200, 20], c: [200, 216], w: [[142, 90], [142, 160]], i: [pond(200, 122, 44, 40)] },
  { n: "Pitcher's Mound", m: [sand(234, 300, 14, 26), sand(166, 330, 12, 20)], o: MID, t: [200, 20], c: [200, 212], w: [[160, 118]], i: [hill(200, 116, 40, 105)] },
  { n: "Volcano", m: [sand(152, 176, 16, 28), sand(248, 176, 16, 28)], o: WIDE, t: [200, 20], c: [200, 168], i: [{ k: "volcano", x: 200, d: 168, r: 44, push: 92 }] },
  { n: "Punch Bowl", m: [post(162, 130), post(238, 130)], o: WIDE, t: [200, 20], c: [200, 165], i: [bowl(200, 165, 66, 58)] },
  { n: "Log Jam", o: MID, t: [200, 20], c: [200, 214], i: [log(200, 92, 34), log(200, 150, 34, 34, -1.7)] },
  { n: "Propeller", m: [post(172, 296), post(228, 296)], o: MID, t: [200, 20], c: [200, 214], w: [[156, 118]], i: [spin(200, 118, 36)] },
  { n: "Pipe Dream", m: [post(170, 312), post(230, 312)], o: MID, t: [200, 20], c: [200, 214], w: [[200, 100], [200, 152]], i: [block(144, 118, 256, 132), pipe(200, 100, 200, 148)] },
  { n: "Pick a Pipe", o: WIDE, t: [200, 20], c: [160, 214], w: [[158, 98], [160, 150]], i: [block(126, 116, 274, 130), pipe(158, 98, 160, 146), pipe(200, 98, 244, 146), pipe(242, 98, 200, 146)] },
  { n: "Zigzag", m: [sand(230, 290, 14, 18)], o: MID, t: [168, 20], c: [230, 218], w: [[200, 62], [232, 88], [200, 118], [168, 144], [200, 178]], i: [block(144, 70, 206, 78), block(194, 126, 256, 134), block(144, 180, 202, 188)] },
  { n: "S Curve", o: [[124, 4], [124, 104], [212, 104], [212, 150], [124, 150], [124, 244], [276, 244], [276, 4]], t: [150, 20], c: [150, 214], w: [[150, 62], [244, 62], [244, 200]], i: [block(182, 4, 190, 48)] },
  { n: "Horseshoe", m: [fast(135, 110, 167, 170, 0, 120)], o: [[122, 4], [122, 214], [146, 240], [254, 240], [278, 214], [278, 4], [220, 4], [220, 168], [180, 168], [180, 4]], t: [151, 20], c: [249, 34], w: [[151, 200], [249, 200]], i: [] },
  { n: "The Diamond", m: [post(200, 128, 7)], o: [[200, 4], [112, 124], [200, 244], [288, 124]], t: [200, 24], c: [200, 212], i: [post(150, 124, 8), post(250, 124, 8), hill(200, 118, 24, 80)], w: [[172, 118]] },
  { n: "Doughnut", m: [post(150, 330), post(250, 330)], o: WIDE, t: [200, 20], c: [200, 218], w: [[150, 70], [150, 170]], i: [block(176, 80, 224, 168)] },
  { n: "The Funnel", m: [post(160, 130), post(240, 130)], o: [[122, 4], [122, 96], [180, 170], [180, 244], [220, 244], [220, 170], [278, 96], [278, 4]], t: [200, 20], c: [200, 222], i: [] },
  { n: "Hourglass", m: [pond(160, 318, 17, 20)], o: [[130, 4], [130, 70], [182, 124], [130, 178], [130, 244], [270, 244], [270, 178], [218, 124], [270, 70], [270, 4]], t: [158, 24], c: [236, 214], w: [[200, 124]], i: [] },
  { n: "Side Hill", m: [sand(236, 220, 14, 32)], o: MID, t: [200, 20], c: [200, 206], i: [], lean: [26, 0] },
  { n: "Down the Chute", o: LANE, t: [200, 20], c: [200, 196], i: [post(178, 116, 7), post(222, 116, 7)], lean: [0, -34] },
  { n: "Uphill Battle", m: [sand(178, 220, 11, 28)], o: LANE, t: [200, 20], c: [200, 206], i: [], lean: [0, 34] },
  { n: "Island Green", m: [post(178, 300), post(222, 300)], o: WIDE, t: [200, 20], c: [200, 200], i: [pond(154, 122, 27, 44), pond(246, 122, 27, 44)] },
  { n: "Skinny Bridge", o: WIDE, t: [160, 20], c: [240, 214], w: [[200, 74], [200, 160]], i: [pond(156, 118, 30, 34), pond(244, 118, 30, 34), post(200, 196, 8)] },
  { n: "Bank Shot", m: [post(250, 170), pond(200, 150, 20, 14)], o: WIDE, t: [200, 20], c: [200, 212], w: [[146, 110], [150, 200]], i: [block(168, 150, 232, 160)] },
  { n: "Corner Pocket", m: [fast(136, 80, 168, 136, 0, 120)], o: [[122, 4], [122, 206], [160, 244], [278, 244], [278, 166], [182, 166], [182, 4]], t: [152, 20], c: [250, 205], w: [[152, 205]], i: [] },
  { n: "Triple Play", m: [post(174, 150), post(226, 150)], o: MID, t: [200, 20], c: [200, 206], w: [[178, 150]], i: [post(200, 158, 9), post(168, 186, 8), post(232, 186, 8)] },
  { n: "Stolen Base", m: [fast(184, 80, 216, 134, 0, 120)], o: LANE, t: [200, 20], c: [200, 214], i: [log(200, 176, 24, 30, 1.9)] },
  { n: "Double Windmill", o: LANE, t: [200, 20], c: [200, 218], i: [mill(200, 72, 40), mill(200, 164, 40, -1.25)] },
  { n: "Hot Corner", o: [[124, 4], [124, 244], [190, 244], [190, 176], [276, 176], [276, 110], [190, 110], [190, 4]], t: [157, 20], c: [250, 143], w: [[157, 143]], i: [fast(132, 60, 182, 92, 0, 120), post(157, 214, 9)] },
  { n: "The Maze", o: WIDE, t: [146, 20], c: [250, 218], w: [[146, 100], [200, 100], [200, 40], [250, 40], [250, 124], [225, 160], [150, 175], [150, 210]], i: [block(170, 4, 178, 76), block(218, 66, 226, 130), block(126, 130, 226, 138), block(174, 184, 274, 192)] },
  { n: "Pinball", o: WIDE, t: [200, 20], c: [200, 222], w: [[176, 90], [176, 150], [200, 184]], i: [post(150, 88), post(200, 96), post(250, 88), post(174, 128, 8), post(226, 128, 8), post(150, 166), post(200, 160), post(250, 166)] },
  { n: "Warning Track", m: [post(170, 190), post(230, 190)], o: WIDE, t: [200, 20], c: [200, 178], i: [sand(200, 226, 66, 14), sand(146, 178, 16, 34), sand(254, 178, 16, 34)] },
  { n: "Green Monster", m: [pond(200, 150, 28, 18)], o: WIDE, t: [200, 20], c: [200, 176], w: [[148, 130], [160, 224], [200, 224]], i: [block(166, 142, 234, 152), block(160, 142, 167, 184), block(233, 142, 240, 184)] },
  { n: "Knuckleball", o: MID, t: [200, 20], c: [200, 214], w: [[208, 90], [190, 150]], i: [hill(172, 84, 26, 85), hill(230, 118, 26, 85), hill(176, 158, 26, 85)] },
  { n: "Curveball", o: [[122, 4], [122, 120], [154, 190], [208, 244], [278, 244], [278, 182], [222, 150], [190, 104], [190, 4]], t: [156, 20], c: [248, 214], w: [[156, 112], [192, 178]], i: [], lean: [16, 0] },
  { n: "Rain Delay", o: WIDE, t: [200, 20], c: [200, 218], w: [[200, 60], [178, 100], [200, 150], [212, 185]], i: [pond(148, 80, 14, 13), pond(214, 98, 13, 13), pond(150, 142, 16, 15), pond(250, 146, 17, 15), pond(178, 194, 10, 10)] },
  { n: "Bullpen", o: WIDE, t: [200, 20], c: [148, 214], w: [[160, 80], [148, 110]], i: [block(172, 104, 180, 244), block(220, 104, 228, 244), sand(200, 200, 18, 34), sand(250, 200, 18, 34)] },
  { n: "The Moat", o: WIDE, t: [200, 20], c: [200, 218], i: [castle(200, 152, 74), pond(152, 104, 24, 22), pond(248, 104, 24, 22)] },
  { n: "Merry-Go-Round", m: [post(170, 300), post(230, 300)], o: WIDE, t: [200, 20], c: [200, 218], w: [[200, 80], [200, 160]], i: [spin(162, 118, 30, 1.7), spin(238, 118, 30, -1.7)] },
  { n: "Rundown", o: LANE, t: [200, 20], c: [200, 216], w: [[178, 70], [222, 124], [178, 176]], i: [log(200, 74, 22, 32, 1.4), log(200, 124, 22, 32, -1.4), log(200, 174, 22, 32, 1.4)] },
  { n: "Squeeze Play", o: [[140, 4], [140, 90], [184, 118], [184, 160], [140, 188], [140, 244], [260, 244], [260, 188], [216, 160], [216, 118], [260, 90], [260, 4]], t: [200, 20], c: [160, 218], w: [[200, 110], [200, 196]], i: [log(200, 206, 26, 26, 1.5)] },
  { n: "Grand Slam", o: WIDE, t: [200, 20], c: [200, 206], i: [mill(200, 78, 74), { k: "volcano", x: 200, d: 206, r: 34, push: 84 }] }
];
export const R = 4.4, SLOW = 85, DT = 1 / 120, DOOR = 14, DEEP = 19, LONG = 1.7, WIDER = 1.25;   // the ball, how fast the carpet stops it, one tick, half a doorway, and half of how deep a windmill or castle is
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), flipX = (s) => (x) => 200 + (x - 200) * s * WIDER;
// Get a hole ready. side = -1 turns it around, left for right, so it plays like a new one. Q = the level: how much hills count, how fast things move
export function build(h, side = 1, Q = {}) {
  const F = flipX(side), D = (d) => 4 + (d - 4) * LONG, pt = ([x, d]) => [F(x), D(d)], W = { n: h.n, tee: pt(h.t), cup: pt(h.c), way: [h.t, ...(h.w || []), h.c].map(pt), edge: h.o.map(pt), hole: Q.hole || 11, fast: Q.fast || 105, lean: [(h.lean ? h.lean[0] : 0) * side * 1.3 * (Q.hills ?? 1), (h.lean ? h.lean[1] : 0) * 1.3 * (Q.hills ?? 1)], segs: [], posts: [], zones: [], movers: [], items: [], open: !!Q.open };
  // a thin wall stays thin, a pond gets a little longer
  const stretch = (q) => { const t = { ...q }; if (q.d != null) t.d = D(q.d); if (q.D != null) t.D = D(q.D); if (q.d0 != null) { const thin = q.d1 - q.d0 < 17, m = D((q.d0 + q.d1) / 2), n = (q.d1 - q.d0) / 2; [t.d0, t.d1] = thin ? [m - n, m + n] : [D(q.d0), D(q.d1)]; } if (q.b) { t.b = q.b * 1.35; t.a = q.a * 1.2; } if (q.half) t.half = q.half * WIDER; if (q.len) t.len = q.len * 1.2; if (q.far) t.far = q.far * WIDER; if (q.k === "hill" || q.k === "volcano") t.r = q.r * 1.15; return t; };
  const seg = (a, b, L = W.segs) => L.push([a[0], a[1], b[0], b[1]]), rect = (x0, d0, x1, d1) => { const P = [[x0, d0], [x0, d1], [x1, d1], [x1, d0]]; P.forEach((p, i) => seg(p, P[(i + 1) % 4])); };
  W.edge.forEach((p, i) => seg(p, W.edge[(i + 1) % W.edge.length]));
  for (const q of [...h.i.map(stretch), ...(h.m || [])]) {
    const t = { ...q, x: F(q.x) }, k = q.k; if (q.x0 != null) { const thin = q.x1 - q.x0 < 17, m = F((q.x0 + q.x1) / 2), n = (q.x1 - q.x0) / 2 * (thin ? 1 : WIDER); [t.x0, t.x1] = [m - n, m + n]; } if (q.X != null) { t.X = F(q.X); t.vx = q.vx * side; } if (q.ax != null) t.ax = q.ax * side; if (q.speed) t.speed = q.speed * side * (Q.quick || 1);
    if (k === "block") rect(t.x0, t.d0, t.x1, t.d1); else if (k === "post") W.posts.push(t); else if (k === "spin" || k === "log") W.movers.push(t);
    else if (k === "mill" || k === "castle") { t.d0 = t.d - DEEP; t.d1 = t.d + DEEP; rect(t.x - t.half, t.d0, t.x - DOOR, t.d1); rect(t.x + DOOR, t.d0, t.x + t.half, t.d1); W.movers.push(t); }
    else { if (k === "hill" || k === "volcano") t.push = q.push * 1.3 * (q.push > 0 ? Q.hills ?? 1 : 1); W.zones.push(t); }
    W.items.push(t);
  }
  return W;
}
// is the door shut at time t? A windmill blade comes by every quarter turn; a castle gate goes down and up
export const gate = (m, t) => (m.k === "mill" ? cl((Math.cos(4 * m.speed * .9 * t) - .62) * 6) : cl(Math.sin(m.speed * 1.9 * t) * 3 - .7));
export const arm = (m, t) => m.speed * t, logAt = (m, t) => m.x + Math.sin(m.speed * t) * m.far;
const inside = (q, x, d) => { const a = (x - q.x) / q.a, b = (d - q.d) / q.b; return a * a + b * b < 1; };
function bump(b, nx, nd, gap, wall, vx = 0, vd = 0, kick = 0) {   // push the ball out, and turn it around
  b.x += nx * gap; b.d += nd * gap; const s = (b.vx - vx) * nx + (b.vd - vd) * nd; if (s >= 0) return 0; const k = (1 + wall) * -s + kick; b.vx += nx * k; b.vd += nd * k; return -s;
}
function hitSeg(b, x0, d0, x1, d1, wall, r = R, vel) { const X = x1 - x0, D = d1 - d0, u = cl(((b.x - x0) * X + (b.d - d0) * D) / (X * X + D * D)), px = x0 + X * u, pd = d0 + D * u, dx = b.x - px, dd = b.d - pd, n = Math.hypot(dx, dd); if (n >= r || !n) return 0; const v = vel ? vel(px, pd) : [0, 0]; return bump(b, dx / n, dd / n, r - n, wall, ...v); }
// One tick. t = the clock, ghost = look ahead without the moving parts. Gives back what happened: "cup", "lip", "water", "pipe", "post", "wall" or ""
export function roll(W, b, dt, t, ghost) {
  let v = Math.hypot(b.vx, b.vd), slow = SLOW, ax = W.lean[0] * cl(v / 26), ad = -W.lean[1] * cl(v / 26), out = "";
  for (const z of W.zones) {
    if (z.k === "pond") { if (inside(z, b.x, b.d)) return "water"; }
    else if (z.k === "sand") { if (inside(z, b.x, b.d)) slow = SLOW * 3.4; }
    else if (z.k === "fast") { if (b.x > z.x0 && b.x < z.x1 && b.d > z.d0 && b.d < z.d1) { ax += z.ax; ad += z.ad; } }
    else if (z.k === "pipe") { if (Math.hypot(b.x - z.x, b.d - z.d) < 11) { const s = cl(v * .85, 80, 210), n = Math.hypot(z.vx, z.vd) || 1; b.x = z.X; b.d = z.D; b.vx = z.vx / n * s; b.vd = z.vd / n * s; return "pipe"; } }
    else { const dx = b.x - z.x, dd = b.d - z.d, n = Math.hypot(dx, dd); if (n < z.r && n > .01) { const flat = z.k === "volcano" ? W.hole + 1 : 0, p = n < flat ? 0 : z.push * Math.sin(Math.PI * cl((n - flat) / (z.r - flat))); ax += dx / n * p; ad += dd / n * p; } }
  }
  const n = v ? Math.max(0, v - slow * dt) / v : 0; b.vx = b.vx * n + ax * dt; b.vd = b.vd * n + ad * dt; b.x += b.vx * dt; b.d += b.vd * dt;
  let hit = 0; for (const s of W.segs) hit = Math.max(hit, hitSeg(b, ...s, .72)); if (hit > 12) out = "wall";
  for (const p of W.posts) { const dx = b.x - p.x, dd = b.d - p.d, q = Math.hypot(dx, dd); if (q < p.r + R && q > .01 && bump(b, dx / q, dd / q, p.r + R - q, .85, 0, 0, 24)) out = "post"; }
  if (!ghost && !W.open) for (const m of W.movers) {
    if (m.k === "mill" || m.k === "castle") { if (gate(m, t) > .5 && Math.abs(b.d - m.d0) < R + 1 && b.d < m.d0 + 1 && hitSeg(b, m.x - DOOR, m.d0, m.x + DOOR, m.d0, .6)) out = "wall"; else if (gate(m, t) > .5 && Math.abs(b.d - m.d1) < R + 1 && b.d > m.d1 - 1 && hitSeg(b, m.x - DOOR, m.d1, m.x + DOOR, m.d1, .6)) out = "wall"; }
    else if (m.k === "spin") { const a = arm(m, t), X = Math.cos(a) * m.len, D = Math.sin(a) * m.len; if (hitSeg(b, m.x - X, m.d - D, m.x + X, m.d + D, .6, R + 3, (x, d) => [-(d - m.d) * m.speed, (x - m.x) * m.speed])) out = "wall"; }
    else { const x = logAt(m, t), u = Math.cos(m.speed * t) * m.speed * m.far; if (hitSeg(b, x - m.len / 2, m.d, x + m.len / 2, m.d, .6, R + 5, () => [u, 0])) out = "wall"; }
  }
  const dx = W.cup[0] - b.x, dd = W.cup[1] - b.d, gap = Math.hypot(dx, dd); v = Math.hypot(b.vx, b.vd);
  if (gap < W.hole) { if (v < W.fast * (1 - .45 * gap / W.hole)) return "cup"; if (!b.lip && gap > W.hole * .35) { b.lip = 1; const s = Math.sign(dx * b.vd - dd * b.vx) || 1, c = Math.cos(.7 * s), q = Math.sin(.7 * s), [x, d] = [b.vx, b.vd]; b.vx = (x * c + d * q) * .75; b.vd = (d * c - x * q) * .75; return "lip"; } } else if (gap > W.hole + 6) b.lip = 0;
  return out;
}
// has it stopped? On the side of a hill it keeps rolling
export const still = (W, b) => { if (Math.hypot(b.vx, b.vd) > 3) return false; for (const z of W.zones) { if (z.k === "hill" || z.k === "volcano") { const n = Math.hypot(b.x - z.x, b.d - z.d), flat = z.k === "volcano" ? W.hole + 1 : 0; if (n > flat && n < z.r && Math.abs(z.push) * Math.sin(Math.PI * cl((n - flat) / (z.r - flat))) > SLOW) return false; } else if (z.k === "fast" && b.x > z.x0 && b.x < z.x1 && b.d > z.d0 && b.d < z.d1) return false; } return true; };
// how far along the way to the cup a spot is: the steps still to go
export function left(W, x, d) { const P = W.way; let best = 1e9, rest = 0; for (let i = P.length - 1; i > 0; i--) { const [a, b] = [P[i - 1], P[i]], X = b[0] - a[0], D = b[1] - a[1], n = Math.hypot(X, D), u = cl(((x - a[0]) * X + (d - a[1]) * D) / (n * n)), off = Math.hypot(x - a[0] - X * u, d - a[1] - D * u); best = Math.min(best, (off < 26 ? off : off * 6) + (1 - u) * n + rest); rest += n; } return best; }
export const speedFor = (far) => Math.sqrt(2 * SLOW * far);
// play one putt all the way out. Gives back where it ends and what happened
export function play(W, b0, vx, vd, t = 0, tick = DT) { const b = { x: b0.x, d: b0.d, vx, vd }; let end = "stop"; for (let s = 0; s < 12; s += tick) { const r = roll(W, b, tick, t + s); if (r === "cup" || r === "water") { end = r; break; } if (still(W, b)) break; } return { x: b.x, d: b.d, end }; }
// the best putt from here, by trying a lot of them
export function solve(W, b, t = 0, wait = 0, N = 90) {
  let best = { score: 1e9 }; for (let i = 0; i < N; i++) for (const far of [40, 75, 115, 165, 225, 290, 360, 450, 560, 700]) { const a = i / N * Math.PI * 2, v = speedFor(far), r = play(W, b, Math.sin(a) * v, Math.cos(a) * v, t + wait, DT * 1.5), score = r.end === "cup" ? -1000 + far * .1 : r.end === "water" ? 9e8 : left(W, r.x, r.d); if (score < best.score) best = { score, vx: Math.sin(a) * v, vd: Math.cos(a) * v, a, far, end: r.end }; } return best;
}

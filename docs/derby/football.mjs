// Football: one pass. Pick the route he runs, hike it, and throw it where he will be. Press to see where it lands, slide if you like, and let go to throw.
// The field is worked out flat, as if seen from above (x across, d = how far away), and drawn tipped back: one step away is .6 of a step up the screen.
import { cue, words } from "./cue.mjs?v=14";
import { cl, mix, ease, man, fans } from "./kit.mjs?v=14";
const TIP = .6, END = 214;   // END = where the end zone starts
// speed = how fast he runs, r = how far off he can still reach it, sweet = how close is right in his hands (2 points), show = the ring turns green when it's good, plays = which routes can come up (you pick one of three, and it stays drawn on the field), d = how close the defender stays, deep = one more waiting deep, clock = seconds before you get tackled
export const LEVELS = [
  { text: "He's open! Tap to throw it to him.", speed: 0, r: 40, sweet: 30, auto: 1 },
  { text: "Pick his route! Then throw it in front of him. Green is good!", speed: 40, r: 27, sweet: 9, show: 1, plays: ["Go", "Slant", "Cross", "Out", "Curl"] },
  { text: "Pick his route, and lead him past the defender!", speed: 58, r: 24, sweet: 8.5, plays: ["Go", "Slant", "Cross", "Out", "Curl", "Post", "Corner"], d: 27 },
  { text: "Pick his route. Two defenders, and four seconds!", speed: 70, r: 20, plays: ["Slant", "Cross", "Out", "Curl", "Post", "Corner", "Zigzag"], sweet: 7.5, d: 21, deep: 1, clock: 4 }
];
export const sport = { id: "football", name: "Football", icon: "🏈", title: "Football: lead pass", tries: 10, get hint() { return G && G.ph === "set" ? "Pick a route, then tap to hike" : "Tap where he's going to be"; }, hint0: "Tap to throw!", bare: true, LEVELS, turn, down, move, up, key, step, draw, paintField, view: (v) => { V = v; }, wall: (v) => wall(v) };

let G = null, V = null;
export const now = () => G;
const wall = (v = V) => Math.max(54, v.by - 172), at = (x, d) => [x, V.by - 4 - d * TIP], rnd = (a, b) => a + (b - a) * Math.random(), either = () => (Math.random() < .5 ? -1 : 1);
export const flight = (x, d) => .5 + Math.hypot(x - 200, d) / 430;   // seconds in the air
// the routes: where he lines up, then each spot he runs to. x is steps toward the near sideline (under 0 = across the middle), d = how far up the field
const ROUTES = {
  Go: [[62, 34], [62, 205]], Slant: [[72, 34], [72, 62], [-66, 150]], Cross: [[74, 34], [74, 92], [-80, 100]], Out: [[38, 34], [38, 96], [88, 102]], Curl: [[52, 34], [52, 142], [26, 96]],
  Post: [[76, 34], [76, 100], [2, 205]], Corner: [[36, 34], [36, 108], [86, 198]], Zigzag: [[50, 34], [50, 74], [4, 104], [66, 134], [10, 172]]
};
const shape = (n) => ROUTES[n].map(([x, d]) => [200 + G.s * x, d]);
let last = "";   // the one you just ran sits out a turn, so the choice is always new
function turn(lvl) {
  const Q = LEVELS[lvl], s = either(), L = (Q.plays || []).filter((n) => n !== last).sort(() => Math.random() - .5).slice(0, 3);
  G = { lvl, Q, s, L, pick: 0, path: [[200 + s * rnd(20, 60), rnd(95, 130)]], ph: Q.plays ? "set" : "live", t: 0, run: 0, clock: 0, fx: [], shake: 0, rate: 1, aim: null, safe: Q.deep ? { x: 200 + rnd(-24, 24), d: 188 } : null, off: Math.random() * 3 }; if (L.length) G.path = shape(L[0]); return G;
}
function choose(i) { if (i === G.pick) return false; G.pick = i; G.path = shape(G.L[i]); G.host.noise("tick", 1); G.host.buzz(6); return true; }
// the three cards: under your thumb on a phone, beside the field on a wide screen
const wide = () => V.x1 > 420;
export const cards = () => (wide() ? G.L.map((_, i) => [360, wall() + 26 + i * 44, 62, 39]) : G.L.map((_, i) => [200 + (i - 1) * 63 - 29.5, Math.min(V.by + 34, V.y1 - 42), 59, 39]));
const onCard = (p) => cards().findIndex(([x, y, w, h]) => p.x > x - 2 && p.x < x + w + 2 && p.y > y - 3 && p.y < y + h + 3);
// where he is after t seconds of running
function him(t) {
  const { Q, path } = G; if (!Q.speed) return path[0]; let way = t * Q.speed;
  for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (way <= n) return [mix(a[0], b[0], way / n), mix(a[1], b[1], way / n)]; way -= n; } return path[path.length - 1];
}
const foe = (t) => { const [x, d] = him(Math.max(0, t - G.Q.d / G.Q.speed)); return [x + G.s * 5, d + (t < .4 ? 25 * (1 - t / .4) : 0)]; };   // he runs the same way, a step behind
const land = (p) => { const x = cl(p.x, 106, 294), d = cl((V.by - 4 - p.y) / TIP, 30, 236); return [x, d]; };
const miss = (x, d) => { const [a, b] = him(G.run + WIND + flight(x, d)); return Math.hypot(a - x, b - d); };   // how far from him it comes down
const WIND = .1;
// ── the touch ──
function hike() { last = G.L[G.pick]; G.ph = "live"; G.run = 0; G.host.noise("whistle"); G.host.say("", "Hike!"); }
function down(p) { if (G.ph === "set") { const i = onCard(p); if (i >= 0) { if (choose(i) || !G.picked) { G.picked = 1; return; } } hike(); G.held = p.t; } if (G.ph !== "live") return; G.f = 1; G.aim = land(p); }
function move(p) { if (G.ph === "live" && G.f) G.aim = land(p); G.last = p.t; }
function up(gone) {
  if (!G.f || G.ph !== "live") return; const a = G.aim; G.f = 0; if (gone || (G.held && G.run < .28)) { G.aim = null; G.held = 0; return; } G.held = 0;   // a quick first tap is only the hike
  if (G.Q.auto) return pass(...him(0)); pass(...a);
}
function key(k) {
  const go = k === " " || k === "Enter", d = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, 9], ArrowDown: [0, -9] }[k]; if (!go && !d) return false; if (G.ph === "set") { if (go) hike(); else if (d[0]) choose((G.pick + (d[0] > 0 ? 1 : 2)) % 3); return true; } if (G.ph !== "live") return true;
  if (!G.aim) G.aim = [200, 120]; if (d) G.aim = [cl(G.aim[0] + d[0], 106, 294), cl(G.aim[1] + d[1], 30, 236)]; else if (G.Q.auto) pass(...him(0)); else pass(...G.aim); return true;
}
export function pass(x, d) { if (G.ph !== "live") return; Object.assign(G, { ph: "throw", t: 0, to: [x, d], T: flight(x, d), aim: null, f: 0, at: G.run + WIND + flight(x, d), off2: miss(x, d) }); G.end = him(G.at); }
function step(dt) {
  G.clock += dt; G.shake = Math.max(0, G.shake - dt * 3); const H = G.host, Q = G.Q;
  G.fx = G.fx.filter((f) => (f.t += dt) < f.d); for (const f of G.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 150 * dt; }
  if (G.ph === "set") return; if (G.ph === "live") { G.run += dt; if (Q.clock && G.run > Q.clock) { G.ph = "done"; G.t = 0; G.how = "sack"; G.shake = .8; H.noise("glove"); H.buzz(30); H.done(0, "Tackled!", "Throw it sooner"); } return; }
  G.t += dt * G.rate; if (G.ph !== "done") G.run += dt * G.rate;
  if (G.ph === "throw" && G.t >= WIND) { G.ph = "fly"; G.t -= WIND; H.noise("whoosh", .5); H.buzz(10); }
  if (G.safe && (G.ph === "fly") && G.t > .28) { const s = G.safe, dx = G.to[0] - s.x, dd = G.to[1] - s.d, n = Math.hypot(dx, dd) || 1, v = Math.min(n, 52 * dt * G.rate); s.x += dx / n * v; s.d += dd / n * v; }
  if (G.ph === "fly") { const u = G.t / G.T; G.rate = !H.calm && !Q.auto && u > .72 && G.off2 < Q.r * 1.5 ? .5 : 1; if (u >= 1) arrive(); }   // a close one: time slows down
  if (G.ph === "done" && G.t > (G.good ? 1.5 : 1.2)) { G.ph = "over"; H.next(); }
}
function arrive() {
  const H = G.host, Q = G.Q, [x, d] = G.to, off = G.off2; G.ph = "done"; G.t = 0; G.rate = 1; const D = Q.d ? foe(G.at) : null, near = D ? Math.hypot(D[0] - x, D[1] - d) : 999, deep = G.safe ? Math.hypot(G.safe.x - x, G.safe.d - d) : 999;
  const [ax, ad] = him(G.at - .15), vx = G.end[0] - ax, vd = G.end[1] - ad, ahead = (x - G.end[0]) * vx + (d - G.end[1]) * vd > 0;
  if (Math.min(near, deep) < 13 && Math.min(near, deep) < off) { G.how = "pick"; G.thief = near < deep ? 1 : 2; H.noise("glove"); H.buzz(30); H.done(0, "Picked off!", near < deep ? "Throw it farther in front" : "Stay away from the deep man"); return; }
  if (off > Q.r) { G.how = "drop"; H.noise("bounce", .4); H.done(0, off > Q.r * 2.4 ? "Nobody there!" : "Just missed!", ahead ? "A little less in front" : "Throw it farther in front"); return; }
  G.good = 1; G.how = "catch"; const two = off <= Q.sweet, [X, Y] = at(x, d); H.noise("glove"); H.noise("horn", two ? .4 : .1); H.buzz(30); G.shake = two ? .5 : .25; party(X, Y - 20, two ? 60 : 26); G.dive = off > Q.r * .62; G.two = two; H.bam(X, Y - 52, two); H.done(two ? 2 : 1, two ? "TOUCHDOWN!" : G.dive ? "What a catch!" : "Caught it!", "");
}
function party(x, y, n) { if (G.host.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 120; G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: 1 + Math.random() * .6, r: 1.7, col: ["#f2b705", "#fff", "#e8452c", "#4fc1f0", "#6fd08c"][i % 5] }); } }
// ── the picture ──
const poly = (c, p, f, s, w) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? "lineTo" : "moveTo"](p[i], p[i + 1]); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.stroke(); } };
const dot = (c, x, y, a, b, f, s, w) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// The still parts, painted once for each screen size: the field, the goal posts, then the fans in two layers that take turns jumping
function paintField(c, v, layer) {
  const { x0, x1, y0, y1, by } = v, w = wall(v), Y = (d) => by - 4 - d * TIP; if (layer) { fans(c, v, layer, w - 9); const g = c.createLinearGradient(0, w - 150, 0, w - 40); g.addColorStop(0, "rgba(16,22,46,.72)"); g.addColorStop(1, "rgba(16,22,46,0)"); c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, w - y0); c.restore(); return; }   // a night game: the top rows are dark, so the words stay easy to read
  c.fillStyle = "#29314d"; c.fillRect(x0, y0, x1 - x0, w + 12 - y0); for (let y = w - 9; y > y0 - 12; y -= 10) { c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(x0, y + 6, x1 - x0, 3); }
  for (let d = -200; d < 300; d += 25) { c.fillStyle = (d / 25) % 2 ? "#3f9a45" : "#4bab50"; const a = Math.max(w + 10, Y(d + 25)), b = Math.min(y1, Y(d)); if (b > a) c.fillRect(x0, a, x1 - x0, b - a + .5); }
  c.fillStyle = "#1f4fa0"; c.fillRect(66, w + 14, 268, Y(END) - w - 14); c.fillStyle = "rgba(255,255,255,.9)"; c.font = '400 17px "Alfa Slab One",Rockwell,Georgia,serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SMALLBALL", 200, (w + 14 + Y(END)) / 2 + 1);
  const W = "rgba(255,255,255,.85)"; poly(c, [66, y1, 66, w + 14, 334, w + 14, 334, y1], 0, "#fff", 3); for (let d = END; d > -200; d -= 25) { const y = Y(d); if (y < y1) poly(c, [66, y, 334, y], 0, d === END ? "#fff" : W, d === END ? 3 : 1.4); }
  c.fillStyle = W; for (let d = END - 12.5; d > -160; d -= 12.5) for (const x of [150, 250]) if (Y(d) < y1) c.fillRect(x - 4, Y(d), 8, 1.2); c.font = '700 13px Barlow,system-ui,sans-serif'; [[END - 50, "10"], [END - 100, "20"], [END - 150, "30"], [END - 200, "40"]].forEach(([d, t]) => { for (const x of [100, 300]) c.fillText(t, x, Y(d) + 8); });
  for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.07)"; c.fillRect(x0 + (i * 97.31) % (x1 - x0), w + 12 + (i * 41.77) % Math.max(1, y1 - w - 12), 1.2, 2); }
  const g = c.createLinearGradient(0, w, 0, w + 12); g.addColorStop(0, "#1f6fd0"); g.addColorStop(1, "#154b91"); c.fillStyle = g; c.fillRect(x0, w, x1 - x0, 12);
}
const DIR = (x, d) => { const a = Math.atan2(x, d * TIP) / (Math.PI / 4); return ((Math.round(a) % 8) + 8) % 8; };
function runner(c, im, x, d, vx, vd, still, z, lift = 0) { const [X, Y] = at(x, d), s = z * (1 - d * .0009); dot(c, X, Y, 12 * s / 1.6, 3.8, "rgba(0,0,0,.28)"); if (still) man(c, im, "stand", 0, X, Y - lift, s); else man(c, im, "run" + DIR(vx, vd), (G.clock * 22 + x) % 15, X, Y - lift, s); return [X, Y, s]; }
function pigskin(c, x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); dot(c, 0, 0, r, r * .6, "#8a4a22", "#3a1a08", .9); c.strokeStyle = "#fff"; c.lineWidth = r * .14; c.beginPath(); c.moveTo(-r * .4, 0); c.lineTo(r * .4, 0); for (const q of [-.25, 0, .25]) { c.moveTo(r * q, -r * .18); c.lineTo(r * q, r * .18); } c.stroke(); c.restore(); }
// a line with an arrow at the end
function chalk(c, L, col, w, tip) { const n = L.length, a = Math.atan2(L[n - 1] - L[n - 3], L[n - 2] - L[n - 4]), arm = (s) => [L[n - 2] - Math.cos(a + s) * tip, L[n - 1] - Math.sin(a + s) * tip]; poly(c, L, 0, col, w); c.save(); c.setLineDash([]); poly(c, [...arm(-.6), L[n - 2], L[n - 1], ...arm(.6)], 0, col, w); c.restore(); }
function pickers(c) {
  const B = cards(); words(c, "PICK HIS ROUTE", B[1][0] + B[1][2] / 2, B[0][1] - 9, 11, "#fff");
  B.forEach(([x, y, w, h], i) => { const on = i === G.pick, P = ROUTES[G.L[i]]; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fillStyle = on ? "#12294d" : "rgba(18,41,77,.82)"; c.fill(); c.strokeStyle = on ? "#ffd84a" : "rgba(255,255,255,.55)"; c.lineWidth = on ? 3 : 1.4; c.stroke();
    const L = P.flatMap(([a, d]) => [x + w / 2 + G.s * a * .26, y + h - 15 - (d - 34) * .115]); chalk(c, L, on ? "#ffd84a" : "#fff", 2.2, 5); dot(c, L[0], L[1], 2.4, 2.4, "#fff"); c.font = "700 10px Barlow,system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText(G.L[i], x + w / 2, y + h - 6.5); });
}
function draw(c, art) {
  const Q = G.Q, H = G.host, z = 1.6 + (V.by - 229) / 420, done = G.ph === "done" || G.ph === "over", hot = H.streak >= 3, hop = (t) => (H.calm ? 0 : Math.abs(Math.sin(t * 8)) * 7 * cl(1.3 - t)), live = G.ph !== "set";
  for (const x of [186, 214]) { poly(c, [x, wall() - 34, x, wall() - 2], 0, "#8a6a00", 3.6); poly(c, [x, wall() - 34, x, wall() - 2], 0, "#f2c81e", 2.4); } poly(c, [186, wall() - 2, 214, wall() - 2], 0, "#f2c81e", 2.8); poly(c, [200, wall() - 2, 200, wall() + 14], 0, "#f2c81e", 3.4);
  // Eugene watches from the sideline and hops for a catch. His art is his own: don't recolor him, and no ball ever gets near him
  const eh = G.good && !H.calm ? Math.abs(Math.sin(G.t * 9)) * 9 * cl(1.4 - G.t) : 0, ex = V.x0 < 30 ? 40 : 91, ey = V.by + 14; if (art.dog.naturalWidth) { dot(c, ex, ey, 15, 4.5, "rgba(0,0,0,.28)"); c.imageSmoothingEnabled = true; c.drawImage(art.dog, 0, 376, 106, 94, ex - 22, ey - 39 - eh, 46, 40.8); }
  // his route, drawn like on a chalkboard. It stays there the whole play
  if (Q.plays && !done) { const L = G.path.flatMap((q) => at(...q)); if (!live) chalk(c, L, "rgba(18,41,77,.55)", 7, 13); c.setLineDash(live ? [5, 6] : []); chalk(c, L, live ? "rgba(255,255,255,.75)" : "#ffd84a", live ? 2.4 : 3.8, live ? 9 : 12); c.setLineDash([]); }
  // where it will land
  const ring = (x, d, ok) => { const [X, Y] = at(x, d), r = Math.min(Q.r, 26), col = ok ? "#6fe08c" : "#ffd84a"; dot(c, X, Y, r, r * TIP, ok ? "rgba(80,220,120,.35)" : "rgba(255,216,74,.22)", "rgba(14,27,51,.6)", 5); dot(c, X, Y, r, r * TIP, 0, col, 3); poly(c, [X - r - 7, Y, X - r + 4, Y], 0, col, 3); poly(c, [X + r - 4, Y, X + r + 7, Y], 0, col, 3); dot(c, X, Y, 2.4, 1.6, "#fff"); };
  if (G.ph === "live" && G.aim && !Q.auto && !(G.held && G.run < .28)) ring(...G.aim, Q.show && miss(...G.aim) <= Q.r); if (G.ph === "throw" || G.ph === "fly") ring(...G.to, Q.show && G.off2 <= Q.r);
  // everyone, the far ones first
  const men = [], t = G.run, go = (t0) => { const [a, b] = him(t0), [p, q] = him(t0 + .05); return [a, b, p - a, q - b]; };
  { let [x, d, vx, vd] = go(done && G.how !== "sack" ? G.at : t), still = !live || Math.hypot(vx, vd) < .3; const u = G.ph === "fly" ? ease((G.t / G.T - .55) / .45) : done && G.how !== "sack" ? 1 : 0;
    if (u && G.off2 <= Q.r) { x = mix(x, G.to[0], u); d = mix(d, G.to[1], u); }
    men.push([d, () => { let lift = 0; if (G.good && G.two && !Q.auto) { const w = ease(G.t / 1.1); d = mix(d, Math.max(d, END + 18), w); vx = 0; vd = 1; still = G.t > 1.1; lift = G.t > 1.1 ? hop(G.t - 1.1) : 0; } else if (G.good) { still = true; lift = G.dive ? 0 : hop(G.t); }
      if (G.dive && G.t < .75) { const [X, Y] = at(x, d), s = (G.to[0] >= G.end[0] ? 1 : -1); dot(c, X, Y, 15, 4, "rgba(0,0,0,.28)"); man(c, art.us, s > 0 ? "diveR" : "diveL", 12, X, Y, z, s * .6); pigskin(c, X + s * 22, Y - 18, 6, .3); return; }
      const [X, Y, s] = runner(c, art.us, x, d, vx, vd, still, z, lift); if (G.good) pigskin(c, X + 9 * s / 1.6, Y - 17 * s - lift, 6.4 * s / 1.7, -.5); if (still && !done && Q.auto && !H.calm) poly(c, [X - 7, Y - 62 - Math.sin(G.clock * 6) * 3, X, Y - 54 - Math.sin(G.clock * 6) * 3, X + 7, Y - 62 - Math.sin(G.clock * 6) * 3], 0, "#ffd84a", 4); }]); }
  if (Q.d) { const T = done && G.how !== "sack" ? G.at : t; let [x, d] = foe(live ? T : 0); const [p, q] = foe(T + .05); if (G.how === "pick" && G.thief === 1) [x, d] = G.to; men.push([d, () => { const [X, Y, s] = runner(c, art.them, x, d, p - x, q - d, !live || done, z, G.thief === 1 ? hop(G.t) : 0); if (G.thief === 1) pigskin(c, X + 10, Y - 17 * s - hop(G.t), 6, -.5); }]); }
  if (G.safe) men.push([G.safe.d, () => { const S = G.safe, mv = G.ph === "fly" && G.t > .28, [X, Y, s] = runner(c, art.them, S.x, S.d, mv ? G.to[0] - S.x : 0, mv ? G.to[1] - S.d : -1, !mv, z, G.thief === 2 ? hop(G.t) : 0); if (G.thief === 2) pigskin(c, X + 10, Y - 17 * s - hop(G.t), 6, -.5); }]);
  if (Q.clock && live) { const u = cl(t / Q.clock), w = G.ph === "live" || G.how === "sack" ? u : cl(G.at / Q.clock), d = mix(84, 12, w); men.push([d, () => runner(c, art.them, mix(200 + G.s * -46, 200 + 12, w), d, G.s * 40, -60, G.ph !== "live", z)]); }
  men.push([0, () => {   // you
    const x = 192, [X, Y] = at(x, 0), aim = G.to ? G.to[0] - 200 : 0, k = aim > 34 ? "throw1" : aim < -34 ? "throw7" : "throw0", f = G.ph === "throw" ? mix(6, 11, G.t / WIND) : G.ph === "fly" ? mix(11, 20, G.t / G.T) : 5; dot(c, X, Y + 3, 14, 4.4, "rgba(0,0,0,.28)");
    if (G.how === "sack") man(c, art.us, "diveL", 14, X, Y + 3, z, -.9 * ease(G.t * 5)); else if (G.good) man(c, art.us, "run0", 7, X, Y + 3 - hop(G.t), z); else man(c, art.us, G.ph === "live" || G.ph === "set" ? "throw0" : k, f, X, Y + 3, z); if (G.ph === "set" || G.ph === "live") pigskin(c, X + 10 * z / 1.6, Y - 17 * z, 6.6, -.7); }]);
  men.sort((a, b) => b[0] - a[0]).forEach((m) => m[1]());
  // the ball, spinning in a spiral
  if (G.ph === "fly") { const u = cl(G.t / G.T), A = at(200, 0), B = at(...G.to), h = 34 + Math.hypot(G.to[0] - 200, G.to[1]) * .2, P = (v) => [mix(A[0], B[0], v), mix(A[1] - 40, B[1] - 14, v) - 4 * h * v * (1 - v)], [x, y] = P(u), [p, q] = P(u + .03); dot(c, x, mix(A[1], B[1], u), 6, 2.4, "rgba(0,0,0,.3)"); for (let i = 9; i > 0; i--) { const v = u - i * .024; if (v < 0) continue; const [X, Y] = P(v); c.globalAlpha = (hot ? .7 : .4) * (1 - i / 10); dot(c, X, Y, 4.4 - i * .3, 3.4 - i * .25, hot ? ["#ff5a1f", "#ffc629", "#fff3b0"][i % 3] : "#fff"); } c.globalAlpha = 1; pigskin(c, x, y, mix(8.4, 6, u), Math.atan2(q - y, p - x) + (H.calm ? 0 : Math.sin(G.clock * 40) * .06)); }
  if (G.how === "drop") { const [x, y] = at(...G.to), t1 = G.t; pigskin(c, x + 26 * ease(t1), y - 4 - Math.abs(Math.sin(t1 * 7)) * 12 * cl(1 - t1), 6.2, t1 * 9 * cl(1 - t1 * .7)); }
  // time left before you get tackled
  if (Q.clock && G.ph === "live") { const [X, Y] = at(192, 0), u = 1 - G.run / Q.clock; c.beginPath(); c.arc(X, Y - 26, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cl(u)); c.strokeStyle = u < .35 ? "#ff5a3c" : "rgba(255,255,255,.75)"; c.lineWidth = 3; c.stroke(); }
  if (!live && Q.plays) pickers(c);
  // where your thumb goes, and what it does
  if (!live && H.guide) cue(c, V, [at(200, 32)], "TAP TO HIKE!", { t: G.clock, big: H.guide > 1, calm: H.calm, at: [200, V.by - 58] });
  if (H.guide && !G.f && !G.aim && G.ph === "live") { const [x, d] = him(G.run + (Q.auto ? 0 : 1.05)), [X, Y] = at(x, d); cue(c, V, [[X, Y]], Q.auto ? "TAP HIM!" : "THROW IT HERE!", { t: G.clock, big: H.guide > 1, calm: H.calm, at: [X, Y - 26] }); }
  for (const f of G.fx) { c.globalAlpha = cl((f.d - f.t) * 3); c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); } c.globalAlpha = 1;
}
// for the test: where he will be, and where to throw right now so he catches it in stride
export const where = (t) => him(G.run + t);
export function lead() { let p = him(G.run), T = 1; for (let i = 0; i < 12; i++) { T = WIND + flight(...p); p = him(G.run + T); } return p; }

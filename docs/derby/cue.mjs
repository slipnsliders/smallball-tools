// 👍 The help on the field, for every sport: where your thumb goes, which way it moves, and a big BAM! when it works.
import { cl, mix, ease } from "./kit.mjs?v=24";
import { burstPic } from "./scene.mjs?v=24";
const GOLD = "#ffd84a", INK = "#12294d", FONT = (n) => `400 ${n}px "Alfa Slab One",Rockwell,Georgia,serif`;
const ring = (c, x, y, r, f, s, w) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
// words with a dark edge, so they read on grass, ice and wood alike
export function words(c, t, x, y, n, col = "#fff", align = "center") { c.font = FONT(n); c.textAlign = align; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = n * .34; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
// a comfortable place for a thumb: low in the middle, under your player. tall = there's room for the words below it too
export const pad = (V) => { const room = V.y1 - V.by; return room > 64 ? { x: 200, y: V.by + Math.min(42, room - 42), tall: true } : { x: 200, y: V.y1 - Math.min(20, room * .42), tall: false }; };
// a white glove, pointing at (x, y)
function hand(c, x, y, down) {
  c.save(); c.translate(x + 1, y + 1); c.rotate(-.32); const k = down ? .92 : 1.06; c.scale(k, k); c.lineJoin = "round"; const P = new Path2D(); P.roundRect(-4.6, -3, 9.2, 24, 4.6); P.roundRect(-6, 13, 21, 17, 7); P.roundRect(-13, 14, 13, 8.4, 4.2);
  c.strokeStyle = INK; c.lineWidth = 3.6; c.stroke(P); c.fillStyle = "#fff"; c.fill(P); c.strokeStyle = "rgba(18,41,77,.55)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4.8, 14); c.lineTo(4.8, 20); c.moveTo(9.6, 14.5); c.lineTo(9.6, 20); c.stroke(); c.restore();
}
/* path = where the thumb goes, starting on the pad ([x, y] points; just one = a tap). o.big = show the hand too, not only the pad.
   o.u = how far along the move is (0 to 1), for a move that has to wait for the right moment; left out, it loops by itself. o.at = where the words go, if not by the pad */
export function cue(c, V, path, label, o) {
  const [x, y] = path[0], calm = o.calm, beat = calm ? 0 : Math.sin(o.t * 5), tap = path.length < 2, u = o.u ?? (calm ? .5 : (o.t % 1.7) / 1.7), q = ease((u - .22) / .5), press = u > .16 && u < .78, dim = o.big ? 1 : .55;
  const pt = (v) => { const n = path.length - 1, i = Math.min(n - 1, Math.floor(v * n)), f = v * n - i; return n ? [mix(path[i][0], path[i + 1][0], f), mix(path[i][1], path[i + 1][1], f)] : path[0]; };
  c.save(); c.lineCap = c.lineJoin = "round"; c.globalAlpha = dim;
  if (!tap) {   // a chunky arrow
    const e = pt(1), b = pt(.86), a = Math.atan2(e[1] - b[1], e[0] - b[0]), line = (w, col) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 14; i++) c[i ? "lineTo" : "moveTo"](...pt(i / 14 * .93)); c.stroke(); c.lineWidth = w * .5; c.beginPath(); c.moveTo(e[0] + Math.cos(a) * 6, e[1] + Math.sin(a) * 6); for (const s of [2.5, -2.5]) c.lineTo(e[0] + Math.cos(a + s) * 12, e[1] + Math.sin(a + s) * 12); c.closePath(); c.fill(); c.stroke(); };
    line(9.5, "rgba(18,41,77,.55)"); line(5.5, GOLD);
  }
  ring(c, x, y, 13 + beat, "rgba(255,216,74,.32)", INK, 5); ring(c, x, y, 13 + beat, 0, "#fff", 2.6); if (!calm) { const w = o.t * .9 % 1; ring(c, x, y, 13 + w * 13, 0, `rgba(255,255,255,${.8 * (1 - w)})`, 2); }
  c.globalAlpha = 1;
  if (o.big && u < .95) { const [hx, hy] = tap ? [x, y] : pt(q); if (press) ring(c, hx, hy, 7, GOLD, "#fff", 2); hand(c, hx, hy + (press ? 0 : 5), press); }
  if (label) {   // always inside the screen: beside the pad if there's no room under it, and smaller if it has to be
    const side = !o.at && !pad(V).tall, [lx, ly] = o.at || (side ? [x + 24, y] : [x, y + (o.big ? 38 : 27)]); let n = 13; c.font = FONT(n); const w = c.measureText(label).width + 6, free = side ? V.x1 - 5 - lx : V.x1 - V.x0 - 12; n *= Math.min(1, free / w);
    words(c, label, side ? lx : cl(lx, V.x0 + w / 2 + 5, V.x1 - w / 2 - 5), ly, n, o.col || GOLD, side ? "left" : "center");
  }
  c.restore();
}
// ── BAM! ──
const WORDS = ["BAM!", "POW!", "BOOM!", "WHAM!", "KAPOW!", "ZAP!"]; let was = "";
export const bam = (x, y, big, t) => { let w; do w = WORDS[Math.floor(Math.random() * WORDS.length)]; while (w === was); was = w; return { x, y, big, t, w, turn: (Math.random() - .5) * .34 }; };
export const LAST = .95;
export function burst(c, V, b, t, calm) {
  const u = t - b.t; if (u < 0 || u > LAST) return; const grow = calm ? 1 : u < .1 ? mix(.3, 1.25, u / .1) : 1.25 - .25 * ease((u - .1) / .12), z = (b.big ? 1.25 : 1) * grow, R = 31, wide = 9 * b.w.length / 4;
  const x = cl(b.x, V.x0 + 50 * z, V.x1 - 50 * z), y = Math.max(b.y, V.y0 + 40 * z); c.save(); c.globalAlpha = cl((LAST - u) * 6); c.translate(x, y); c.rotate(b.turn); c.scale(z, z); c.lineJoin = "round";
  const star = (r, k, f, s, w) => { c.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, d = i % 2 ? r * .7 : r * (1 + .16 * Math.sin(i * 2.4)); c.lineTo(Math.cos(a) * (d + wide) * k, Math.sin(a) * d * .82); } c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
  if (!burstPic(c, b.big, 74 + wide * 2.4)) { star(R + 5, 1, b.big ? "#e8452c" : "#ff8a1f", INK, 3); star(R - 4, 1, "#ffd84a"); } words(c, b.w, 0, 1, 19, "#fff"); c.restore();
}

// Your player and the pie, for SmallBall Derby. They work the same as in ../hit/app.mjs (paint, tp, pie): keep the two alike.
// The same player and the same TP as in the baseball games, read from this browser (hit-*), so a grown-up's limits count here too.
import * as R from "../hit/rules.mjs?v=5";
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
export const mem = { get(k, d) { try { const v = JSON.parse(localStorage.getItem("hit-" + k)); return v == null ? d : v; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem("hit-" + k, JSON.stringify(v)); } catch (_) {} } };

// ── the men ──
// Just one: you. It's the "That's me!" player from the baseball games, kept in this browser only.
export const me = { id: "me", me: 1, n: "", hat: 249, uni: 56, L: 0, skin: 1, ...mem.get("me", {}) }, saveMe = () => mem.set("me", me);
const looks = mem.get("looks", {}); if ("me" in looks) me.skin = looks.me; me.skin &= 3;
export const setSkin = (i) => { me.skin = i; saveMe(); mem.set("looks", { ...mem.get("looks", {}), me: i }); };
export const HATS = [[249, "Blue"], [240, "Red"], [241, "Orange"], [242, "Yellow"], [245, "Green"], [247, "Teal"], [251, "Purple"], [253, "Pink"], [9, "Silver"]];
export const SHIRTS = [[56, "White"], [24, "Gray"], [232, "Red"], [233, "Yellow"], [234, "Green"], [235, "Teal"], [236, "Blue"], [237, "Purple"], [238, "Pink"]];
export const hatColor = (v) => `rgb(${rgb((v & 15) / 15, (v >> 4) / 15, .8)})`, shirtColor = (v) => `rgb(${rgb((v & 7) / 7, (v >> 6) / 3, .3 + (v >> 3 & 7) / 7 * .65)})`;
let ART = null, SHEET = null; const sprites = new Map();
export async function loadMen() {
  const get = async (u) => { const r = await fetch("../hit/" + u); if (!r.ok) throw new Error(u + " " + r.status); return r; };
  const [a, b] = await Promise.all([get("men.json?v=5").then((r) => r.json()), get("men.bin?v=5").then((r) => r.blob())]);
  SHEET = new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); ART = a;
}
const hsv = (r, g, b) => { const n = Math.max(r, g, b), m = Math.min(r, g, b), l = n - m, s = n ? l / n : 0; let h = 0; if (l) { h = r === n ? (g - b) / l : g === n ? 2 + (b - r) / l : 4 + (r - g) / l; h /= 6; if (h < 0) h++; } return [h, s, n / 255]; };
const rgb = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return [f(5), f(3), f(1)]; };
function kitPal(pal, hat, uni, skin) {   // SmallBall's own recolor
  const hh = (hat & 15) / 15, hs = (hat >> 4 & 15) / 15, uh = (uni & 7) / 7, us = (uni >> 3 & 7) / 7, ua = (uni >> 6 & 3) / 3, ss = (skin & 3) / 3;
  return pal.map(([r, g, b, a], i) => {
    if (i < 4) return [r, g, b, Math.round(a * .6)];
    const [h, s, v] = hsv(r, g, b), lift = (e, t, n) => Math.min(1, v * (e * (n - t) + t));
    if (s < .07 || (h > .34 && s < .2)) return [...rgb(uh, ua, lift(us, .5, 1.2)), a];
    if (h > .58 && h < .7) return [...rgb(hh, hs, v), a];
    if (a < 255 && h > .2 && h < .4) return [r, g, b, a];
    return [...rgb(h, s, lift(ss, .4, 1.3)), a];
  });
}
export function paint(hat, uni, skin, bare) {   // bare = without the shadow, for a man who leaves the ground
  const k = [hat, uni, skin, !!bare].join(); if (sprites.has(k)) return sprites.get(k);
  const c = document.createElement("canvas"); c.width = ART.w; c.height = ART.h; const x = c.getContext("2d"), im = x.createImageData(ART.w, ART.h), d = im.data, pal = kitPal(ART.pal, hat, uni, skin);
  for (let i = 0; i < SHEET.length; i++) { const q = SHEET[i]; if (q && !(bare && q < 4)) { const p = pal[q]; d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = p[3]; } }
  x.putImageData(im, 0, 0); if (sprites.size > 7) sprites.delete(sprites.keys().next().value); sprites.set(k, c); return c;
}
export const kit = (bare) => paint(me.hat, me.uni, me.skin, bare);
// the keeper's colors: never the shirt you're wearing
export const other = (bare) => (me.uni === 233 ? paint(240, 232, 2, bare) : paint(241, 233, 2, bare));
// one man: k = which move, n = which picture, feet at (x, y), z = size, turn = tilt around his belt
export function man(c, im, k, n, x, y, z, turn = 0) {
  const a = ART.at[k]; n = cl(Math.floor(n), 0, a.n - 1); c.save(); c.translate(x, y); if (turn) { c.translate(0, -18 * z); c.rotate(turn); c.translate(0, 18 * z); }
  c.imageSmoothingEnabled = false; c.drawImage(im, (n % a.c) * a.w, a.y + Math.floor(n / a.c) * a.h, a.w, a.h, -a.ax * z, -a.ay * z, a.w * z, a.h * z); c.restore();
}
// the fans, in two layers (1 and 2) that take turns jumping. low = the front row
export function fans(c, { x0, x1, y0 }, layer, low) {
  let seed = 9; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, F = ["#c8283a", "#2f6fd0", "#f2b705", "#ffffff", "#2e9a57", "#e7772c", "#8e4bb8"], S = ["#f0c49c", "#c98f63", "#8a5a3a", "#e2ab7c"], round = (x, y, a, b) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  for (let y = low; y > y0 - 12; y -= 10) for (let x = x0 - 4 - Math.abs(y % 4); x < x1 + 4; x += 7.5) { const gone = R() < .12, a = R(), b = R(), s = R(), h = R(), mine = R() < .5; if (gone || mine !== (layer === 1)) continue; const X = x + a * 2, Y = y + b * 1.5; c.fillStyle = F[s * 7 | 0]; c.fillRect(X - 2.6, Y, 5.2, 6); c.fillStyle = S[h * 4 | 0]; round(X, Y - 1.6, 2.1, 2.3); c.fillStyle = F[(s * 7 + 3) % 7 | 0]; c.fillRect(X - 2.1, Y - 4, 4.2, 1.7); }
}
export function face(p) { p.width = p.height = 48; const a = ART.at.idle, k = p.getContext("2d"); k.imageSmoothingEnabled = false; k.drawImage(kit(), 0, a.y, a.w, a.h, Math.round(24 - a.w / 2), 46 - a.ay, a.w, a.h); }

// ── the pie: a grown-up's limit, shared with the baseball games. Ten tries eat a few slices ──
// A grown-up's settings (hit-par) are read again before every round, so a change counts right away
const PAR0 = { speed: 1, fill: "day", size: 1, bite: R.DERBY, free: null, lvls: [true, true, true, true], games: {} };
let par, limited, tank = mem.get("tp", { at: 0, v: [] });
export let lvls, allowed;
function settle() {
  par = { ...PAR0, ...mem.get("par", {}) }; if (par.speed > 2) { par.speed = 1; par.free = { who: "*", until: R.nextDay() }; mem.set("par", par); }   // the old "No limit" ends by itself now
  lvls = par.lvls; allowed = "derby" in par.games ? par.games.derby : Object.values(par.games).every(Boolean);   // same rule as the kid games: it starts on, unless a grown-up has turned some off
  limited = !R.unlimited(par, "me");
}
settle(); export const nolimit = () => !limited;
const ME = 60, save = () => mem.set("tp", tank);
export const day = (t) => new Date(t - 5 * 36e5).toDateString();   // a new day starts at 5 AM
export function tp() {
  if (!limited) return 100; const h = tank.at ? (Date.now() - tank.at) / 36e5 : 0;
  if (tank.at && ((par.fill === "day" && day(tank.at) !== day(Date.now())) || (par.fill === "hour" && h > 1))) { tank = { at: 0, v: [] }; save(); }
  if (par.fill === "slow" && h > .02) { tank.v = tank.v.map((v) => (v == null ? v : Math.min(100, v + h * R.REFILL))); tank.at = Date.now(); save(); }
  const v = tank.v[ME]; return v == null ? 100 : v;
}
export function fresh() { settle(); tank = mem.get("tp", tank); if (R.feastDay(par) && tank.v.includes(0)) { tank.v = tank.v.map((v) => v || null); save(); } }   // Christmas Day: an empty pie is swapped for a new one, unless a grown-up picked their own pie
export const setTank = (v) => { tank = { at: Date.now(), v: Array(61).fill(v) }; save(); };
const slice = () => R.sliceOf(par), bite = () => R.sliceOf(par, par.bite), left = () => tp(), fit = (n) => Math.max(left() > 0 ? 1 : 0, Math.floor(left() / n + .01));   // a whole slice, and what one try here eats: a grown-up picks how much
export const slices = () => fit(slice()), tries = () => (limited ? fit(bite()) : Infinity);
export function eat() { if (!limited) return; const was = left(); if (was <= 0) return; let now = was - Math.min(was, bite()); if (now < bite() * .5) now = 0; tank.v[ME] = now; tank.at = Date.now(); save(); }
export const wake = () => ({ slow: "A new slice bakes every couple of hours.", hour: "You'll be ready in an hour.", day: "You'll be ready in the morning.", me: "Ask a grown-up to fill you up." }[par.fill]);
// a stretch break after every 20 minutes of play in a day, counted together with the kid games
export function rest() { const d = day(Date.now()), log = mem.get("log", {}), r = mem.get("rest", {}); if (log.d !== d || log.s - (r.d === d ? r.s : 0) < R.REST) return false; mem.set("rest", { d, s: log.s }); return true; }
export const plenty = (n) => n + (n === 1 ? " slice" : " slices");
export function jot(sec) { let log = mem.get("log", { d: "", n: {}, s: 0 }); const d = day(Date.now()); if (log.d !== d) log = { d, n: {}, s: 0 }; log.n.derby = (log.n.derby || 0) + 1; log.s += sec; mem.set("log", log); }   // for the grown-ups' screen
const turnTo = (v, q) => { const t = v / 100 * Math.PI * 2 - Math.PI / 2; return (Math.cos(t) * q).toFixed(2) + " " + (Math.sin(t) * q).toFixed(2); };
const arc = (a, b, q) => (b - a > 99.9 ? `M0 ${-q}A${q} ${q} 0 1 1 0 ${q}A${q} ${q} 0 1 1 0 ${-q}Z` : `M0 0L${turnTo(a, q)}A${q} ${q} 0 ${b - a > 50 ? 1 : 0} 1 ${turnTo(b, q)}Z`);
const CHERRY = Array.from({ length: 11 }, (_, i) => { const t = i * 2.4 + .5, q = i ? 5 + 13 * Math.sqrt(i / 11) : 0, x = Math.cos(t) * q, y = Math.sin(t) * q; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.4" fill="${i % 2 ? "#e23b46" : "#d42a38"}"/><circle cx="${(x - 1.3).toFixed(1)}" cy="${(y - 1.4).toFixed(1)}" r="1.2" fill="#ffb9b4"/>`; }).join("");
let ids = 0;
export function pie() {
  const v = left(), n = slices(), o = document.createElement("span"), id = "dp" + ids++, gone = 100 - v; o.className = "pie"; o.setAttribute("role", "img"); o.setAttribute("aria-label", v <= 0 ? "No pie left" : plenty(n) + " of pie left"); let cuts = "";
  const each = slice(); for (let q = each; q < 99.5; q += each) if (q > gone + .1) cuts += `M${turnTo(q, 3)}L${turnTo(q, 27.5)}`;
  o.innerHTML = `<svg viewBox="-32 -32 64 64" aria-hidden="true"><circle r="31" fill="#dfe7f5"/><circle r="28.5" fill="#20345f"/>${v > 0 ? `<clipPath id="${id}"><path d="${arc(gone, 100, 28)}"/></clipPath><g clip-path="url(#${id})"><circle r="28" fill="#e9a94f"/><circle r="26" fill="none" stroke="#f9d58c" stroke-width="4" stroke-dasharray="3.4 2.04"/><circle r="22" fill="#a81526" stroke="#b8752b" stroke-width="1.6"/>${CHERRY}<path d="${cuts}" stroke="#5e0d18" stroke-opacity=".55" stroke-width=".8" fill="none"/></g>` : ""}</svg>`; return o;
}

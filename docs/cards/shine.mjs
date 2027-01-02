// ✨ Rare cards tilt toward your finger and their foil shines; a big pull throws confetti (Benton, Jan 2, 2027).
// All our own work. Nothing here comes from pokemon-cards-css: that one is GPL, so never copy from it.
//   auto(root)                one line on a page: every rare card on it, now and later, wears its foil
//   shine(el)                 the one big card on show also tilts toward a finger or mouse. Gives back its .cc, or null for an ordinary card
//   show(cc)                  one slow turn on its own, for a card that was just pulled     busy(cc)  it's being turned right now
//   party(canvas, cc, card)   confetti from behind the card: holo and up. A refractor just shines
// Which foil a card has is foils.mjs (cardHtml writes it on the card as data-foil). Test: node tools/card-shine-test.mjs
// An ordinary card gets nothing, so the rare ones stand out. Reduced motion: the foil stays, standing still, and no confetti.
import confetti from "./vendor/confetti.mjs?v=1";
import { foilOf, kindOf, foil, RAMP, OWN } from "./foils.mjs?v=1";
export { foilOf, kindOf };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const FRAME = (k) => (["one", "hawt", "gold", "ref"].includes(k) ? k : k === "prize" ? "gold" : ["dog", "sweater", "star"].includes(k) ? "own" : "holo");   // which frame it wears; dogs, sweaters and Stars keep their own

// ---------- the rules for the foils in use, one small sheet per page (or per shadow root) ----------
function dust(seed) { let n = seed, s = "<rect width='190' height='190' fill='#000'/>"; const r = () => ((n = (n * 16807) % 2147483647) / 2147483647);   // white specks on black: only where two sheets meet does one light up
  for (let i = 0; i < 330; i++) { const g = Math.round(150 + r() * 105); s += `<circle cx='${(r() * 190).toFixed(1)}' cy='${(r() * 190).toFixed(1)}' r='${(1 + r() * 2.1).toFixed(1)}' fill='rgb(${g},${g},${g})'/>`; }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='190' height='190'>${s}</svg>`)}")`; }
let DUST = ""; const SHEET = new WeakMap();
function rule(cc, f) { const root = cc.getRootNode(), at = root.head || root; let e = SHEET.get(root);
  if (!e || !e.el.isConnected) { const el = document.createElement("style"); el.id = "sbx-shine-foils"; DUST = DUST || `--sh-dust-a:${dust(11)};--sh-dust-b:${dust(4242)}`; el.textContent = `.cc.sh{${DUST}}`; at.append(el); e = { el, has: new Set() }; SHEET.set(root, e); }
  if (e.has.has(f.id)) return; e.has.add(f.id); const wheel = /^conic/.test(RAMP[f.r]);
  e.el.append(`\n.cc.sh-f-${f.id}{--sh-p:${f.p};--sh-s:${f.s};--sh-r:${RAMP[f.r]};--sh-m:${f.m};--sh-o:${f.o};--sh-d:${f.d}${wheel ? ";--sh-rs:100% 100%" : ""}${f.slide ? ";--sh-at:calc(100% - var(--mx)*100%) calc(var(--my)*100%)" : f.s === "100% 100%" ? ";--sh-at:0 0" : ""}}`); }

// ---------- tilt ----------
const S = new WeakMap(), MAX = 15;   // degrees
function put(cc, x, y, turn) { const c = cc.style; c.setProperty("--mx", x.toFixed(3)); c.setProperty("--my", y.toFixed(3)); if (turn) { c.setProperty("--ry", ((x - .5) * 2 * MAX).toFixed(2) + "deg"); c.setProperty("--rx", ((.5 - y) * 2 * MAX).toFixed(2) + "deg"); } }
function run(cc) { const s = S.get(cc); if (!s || s.on) return; s.on = true; let was = 0;
  const step = (t) => { if (!cc.isConnected) { s.on = false; return; }
    if (s.show) { const k = (t - s.show) / 3200; if (k >= 1) { s.show = 0; s.last = performance.now(); s.tx = s.ty = .5; } else { const a = k * Math.PI * 4, f = Math.sin(k * Math.PI); s.tx = .5 + Math.sin(a) * .46 * f; s.ty = .5 - Math.cos(a) * .3 * f; } }
    const go = 1 - Math.pow(.84, was ? Math.min(t - was, 250) / 16.7 : 1); was = t; s.x += (s.tx - s.x) * go; s.y += (s.ty - s.y) * go;   // by the clock, not by the frame, so a slow phone keeps up with the finger
    put(cc, s.x, s.y, true);
    if (s.show || Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > .002) requestAnimationFrame(step); else s.on = false; };
  requestAnimationFrame(step); }
const mk = (c) => { const i = document.createElement("i"); i.className = c; i.setAttribute("aria-hidden", "true"); return i; };
const names = (cc) => { const f = foil(cc.dataset.foil); return f ? ["sh", "sh-" + FRAME(f.t), "sh-f-" + f.id] : null; };
function dress(cc) { const f = foil(cc.dataset.foil), box = f && cc.querySelector(".cc-in,.lg-in,.sk-in,.dt-in,.gf-in,.pk-in,.rvc-in"); if (!box || cc.classList.contains("sh")) return !!box;
  rule(cc, f); cc.classList.add(...names(cc)); const L = [mk("sh-foil")]; if (f.d) L.push(mk("sh-dust")); const gnd = box.querySelector(":scope>.cc-gnd"), pic = box.querySelector(":scope>:is(.sk-pic,.pk-img,.rvc-pic)");
  if (gnd) gnd.before(...L); else if (pic) pic.after(...L); else box.prepend(...L); cc.append(mk("sh-glare")); return true; }
function undress(cc) { if (!cc.classList.contains("sh") || S.has(cc)) return; cc.classList.remove(...names(cc)); cc.querySelectorAll(".sh-foil,.sh-dust,.sh-glare").forEach((e) => e.remove()); }
// cardHtml() writes data-foil on every rare card. big = the .cc on show, or anything around it
export function shine(el, { tilt = true } = {}) {
  const cc = el && (el.matches && el.matches(".cc") ? el : el.querySelector(".cc[data-foil]")); if (!cc || !dress(cc) || S.has(cc)) return cc && S.has(cc) ? cc : null; 
  if (!tilt || still()) return cc;
  cc.classList.add("tilts"); const s = { x: .5, y: .5, tx: .5, ty: .5, on: false, show: 0 }; S.set(cc, s); let moved = false;
  const at = (e) => { const p = cc.parentElement.getBoundingClientRect(); s.show = 0; s.tx = Math.max(0, Math.min(1, (e.clientX - p.left) / p.width)); s.ty = Math.max(0, Math.min(1, (e.clientY - p.top) / p.height)); run(cc); };   // the parent doesn't tilt, so the reading doesn't wobble
  const home = () => { s.from = null; s.tx = s.ty = .5; run(cc); };
  cc.addEventListener("pointerdown", (e) => { s.from = [e.clientX, e.clientY]; moved = false; if (e.pointerType !== "mouse") try { cc.setPointerCapture(e.pointerId); } catch (_) {} });
  cc.addEventListener("pointermove", (e) => { if (s.from && Math.hypot(e.clientX - s.from[0], e.clientY - s.from[1]) > 8) moved = true; if (e.pointerType === "mouse" || s.from) at(e); });
  for (const n of ["pointerleave", "pointercancel"]) cc.addEventListener(n, home); cc.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") home(); else s.from = null; });
  cc.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } });   // turning the card isn't a tap, so it doesn't flip
  return cc;
}
export function show(cc) { const s = S.get(cc); if (!s) return; s.show = performance.now(); run(cc); }
// is somebody tilting this card, or is its slow turn still going? (so a page doesn't take it away)
export const busy = (cc) => { const s = cc && S.get(cc); return !!(s && (s.show || s.from || performance.now() - (s.last || 0) < 1500)); };
// every rare card on a page, also the ones added later: dressed when it comes near the screen and undressed when it leaves, so a
// binder of hundreds stays quick. Small cards don't tilt; their light moves as the page scrolls. root = the page, or a shadow root.
const ON = new WeakSet();
export function auto(root = document.body) {
  if (ON.has(root)) return; ON.add(root);
  const on = new Set(); let q = false;
  const light = () => { q = false; const h = innerHeight || 1; for (const cc of on) { if (!cc.isConnected) { on.delete(cc); continue; } if (S.has(cc)) continue; const r = cc.getBoundingClientRect(), y = (r.top + r.height / 2) / h; put(cc, Math.max(0, Math.min(1, y * .9 + (r.left / innerWidth) * .25)), Math.max(0, Math.min(1, 1 - y)), false); } };
  const soon = () => { if (!q) { q = true; requestAnimationFrame(light); } };
  const IO = new IntersectionObserver((E) => { E.forEach((e) => { const cc = e.target; if (e.isIntersecting) { dress(cc); on.add(cc); } else { on.delete(cc); undress(cc); } }); soon(); }, { rootMargin: "120px" });
  const see = (n) => { if (n.nodeType !== 1) return; if (n.matches(".cc[data-foil]")) IO.observe(n); else n.querySelectorAll(".cc[data-foil]").forEach((c) => IO.observe(c)); };
  const drop = (n) => { if (n.nodeType !== 1 || n.isConnected) return; for (const c of n.matches(".cc[data-foil]") ? [n] : n.querySelectorAll(".cc[data-foil]")) { IO.unobserve(c); on.delete(c); } };
  root.querySelectorAll(".cc[data-foil]").forEach((c) => IO.observe(c)); new MutationObserver((M) => M.forEach((m) => { m.removedNodes.forEach(drop); m.addedNodes.forEach(see); })).observe(root, { childList: true, subtree: true });
  if (!still()) addEventListener("scroll", soon, { passive: true, capture: true });
}

// ---------- confetti ----------
let BALL = null;
function ball() { if (BALL !== null) return BALL; try { const n = 48, c = new OffscreenCanvas(n, n), x = c.getContext("2d"); x.fillStyle = "#fff"; x.beginPath(); x.arc(24, 24, 22, 0, 7); x.fill(); x.strokeStyle = "#cfc6b8"; x.lineWidth = 2; x.stroke();
    x.strokeStyle = "#d0213a"; x.lineWidth = 3; x.beginPath(); x.arc(-2, 24, 18, -.95, .95); x.stroke(); x.beginPath(); x.arc(50, 24, 18, Math.PI - .95, Math.PI + .95); x.stroke();
    const k = 10 / n; BALL = { type: "bitmap", bitmap: c.transferToImageBitmap(), matrix: [k, 0, 0, k, -5, -5] }; } catch (_) { BALL = false; } return BALL; }   // an older phone just gets paper
const MIX = { star: ["#ffe066", "#ffffff", "#ff3b3b", "#2bd07a", "#5fc4ff"], prize: ["#fff3b0", "#ffd34d", "#c8901c", "#ffffff"], holo: ["#ff6ad5", "#ffe066", "#7cffcb", "#5fc4ff", "#b07bff"], gold: ["#fff3b0", "#ffd34d", "#c8901c", "#ffffff"], one: ["#ffd34d", "#ffffff", "#3b3b44", "#ff4fb0", "#4affb0", "#4ab8ff"], hawt: ["#ff2e1f", "#ffd21f", "#ff8a14", "#fff36b"] };
const SIZE = { star: [80, 8], prize: [90, 14], holo: [34, 6], gold: [60, 9], hawt: [90, 14], one: [110, 18] };   // paper, baseballs (each side)
export function party(canvas, cc, m) {
  const k = !m || !(m.par || m.one || m.kind === "gift") ? "" : OWN.has(kindOf(m)) ? "holo" : kindOf(m); if (!SIZE[k] || still() || !canvas || !cc) return false;
  const fire = canvas._sh || (canvas._sh = confetti.create(canvas, { resize: true, disableForReducedMotion: true })), b = canvas.getBoundingClientRect(), r = cc.getBoundingClientRect(), y = (r.top + r.height * .45 - b.top) / b.height;
  const go = (n, balls) => [[r.left + r.width * .2, 120], [r.right - r.width * .2, 60]].forEach(([px, angle]) => { const o = { angle, spread: 62, origin: { x: (px - b.left) / b.width, y }, startVelocity: 34, gravity: .9, ticks: 190 }, B = ball();
    fire({ ...o, particleCount: n, colors: MIX[k], scalar: 1 }); if (B) fire({ ...o, particleCount: balls, shapes: [B], scalar: 2, flat: true, startVelocity: 30 }); });
  const [n, balls] = SIZE[k]; go(n, balls); if (["one", "hawt", "prize"].includes(k)) { setTimeout(() => go(n / 2 | 0, balls / 2 | 0), 450); setTimeout(() => go(n / 2 | 0, balls / 2 | 0), 950); }
  return true;
}
export const clear = (canvas) => { if (canvas && canvas._sh) canvas._sh.reset(); };
// 📱 tipping the phone itself. Call it from a tap (iPhones ask first). which() = the card on show. Resolves false if this phone won't say how it's held.
export async function phoneTilt(which) {
  if (still() || !("DeviceOrientationEvent" in window)) return false;
  try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return false; } catch (_) { return false; }
  return new Promise((ok) => { let zero = null; const t = setTimeout(() => { removeEventListener("deviceorientation", on); ok(false); }, 1500);
    function on(e) { if (e.beta == null || e.gamma == null) return; if (!zero) { zero = [e.beta, e.gamma]; clearTimeout(t); ok(true); }
      zero[0] += (e.beta - zero[0]) * .01; zero[1] += (e.gamma - zero[1]) * .01;   // however it's held becomes level again after a moment
      const cc = which(), s = cc && S.get(cc); if (!s || s.show) return; s.tx = Math.max(0, Math.min(1, .5 + (e.gamma - zero[1]) / 44)); s.ty = Math.max(0, Math.min(1, .5 + (e.beta - zero[0]) / 44)); run(cc); }
    addEventListener("deviceorientation", on); });
}

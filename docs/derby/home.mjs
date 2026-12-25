// Putting the Derby on a Home Screen, and what it does once it's there: its own opening screen, no site menus, and it plays with no internet.
import { man } from "./kit.mjs?v=14";
import { CLIPS } from "./sound.mjs?v=14";
const $ = (id) => document.getElementById(id), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const real = matchMedia("(display-mode: standalone),(display-mode: fullscreen)").matches || navigator.standalone === true;   // really opened from an icon
export const app = document.documentElement.classList.contains("app");
const UA = navigator.userAgent, IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), PAD = IOS && !/iP(hone|od)/.test(UA), DROID = /Android|Silk/.test(UA);
const INSIDE = IOS ? !/Safari\//.test(UA) || /FBAN|FBAV|Instagram|Discord/i.test(UA) : /; wv\)|FBAN|FBAV|Instagram|Discord/i.test(UA);   // a page opened inside another app can't make an icon
const LINK = "https://smallball.club/derby/";

// ── the steps, with pictures of the buttons to look for ──
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIC = { share: SVG('<path d="M12 15V3M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/>'), plus: SVG('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>'), more: SVG('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>'), dots: SVG('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="4"/>'), web: SVG('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>') };
export function steps() {
  if (INSIDE) return [["web", IOS ? "Open this page in Safari" : "Open this page in Chrome", "It's inside another app right now, and that can't make an icon. Copy the link, then paste it there."]];
  if (IOS) { const crios = /CriOS|FxiOS|EdgiOS/.test(UA); return [["share", "Tap Share", crios || PAD ? "The square with an arrow, near the top of the screen." : "The square with an arrow. Don't see it? Tap the three dots by the address first."], ["plus", "Tap Add to Home Screen", "Scroll down a little to find it."], ["app", "Tap Add", "Leave \"Open as Web App\" on if you see it. That's it!"]]; }
  return [["dots", "Tap the menu", "Three dots or three lines, by the address."], ["plus", "Tap Add to Home screen", "It may say Install app. If it asks, pick Install."], ["app", "Tap Install or Add", "That's it! Look for the gold star."]];
}
function how() {
  $("hsteps").replaceChildren(...steps().map(([p, a, b]) => { const li = el("li"), s = el("span", null, "hpic"), t = el("div"); if (p === "app") { const i = new Image(); i.src = "img/app-192.png"; i.alt = ""; s.append(i); } else s.innerHTML = PIC[p]; t.append(el("b", a), el("small", b)); li.append(s, t); return li; }));
  $("hcopy").hidden = !INSIDE; $("hcopy").textContent = "Copy the link"; $("hnote").textContent = IOS && !INSIDE ? "On iPhone and iPad the icon keeps its own player, best scores and Grown-ups settings, so set those up again the first time you open it." : ""; $("how").showModal();
}
// changed() = something a grown-up set may be different now
export function setup(changed) {
  const btn = $("home"), show = () => { btn.hidden = real || app || !(IOS || DROID || window.derbyInstall); }; show(); addEventListener("derby-install", show);
  addEventListener("appinstalled", () => { window.derbyInstall = null; btn.hidden = true; });
  btn.onclick = async () => { const ask = window.derbyInstall; if (!ask) return how(); window.derbyInstall = null; try { ask.prompt(); await ask.userChoice; } catch (_) { how(); } show(); };   // Android and computers can do it in one tap
  $("hdone").onclick = () => $("how").close(); $("how").onclick = (e) => { if (e.target === $("how")) $("how").close(); };
  $("hcopy").onclick = async () => { try { await navigator.clipboard.writeText(LINK); $("hcopy").textContent = "Copied!"; } catch (_) { $("hcopy").textContent = LINK; } };
  // the Grown-ups screen is the kid games' own, in a frame, so there is only one of it and it works inside the app
  const shut = () => { const d = $("adult"); if (d.open) d.close(); }, box = $("adult");
  $("grown").onclick = () => { const f = document.createElement("iframe"); f.title = "Grown-ups"; f.src = "../hit/#grown"; f.onload = () => { $("await").hidden = true; }; $("await").hidden = false; box.append(f); box.showModal(); };
  addEventListener("message", (e) => { if (e.origin === location.origin && e.data === "grown-done") shut(); }); $("adone").onclick = shut; box.addEventListener("close", () => { box.querySelector("iframe")?.remove(); changed(); });
  keep();
}
// The first thing you see when you open it from the icon. The tap also turns the sound on: phones ask for that.
export function splash(K, dog, go) {
  const s = $("splash"); if (!app) return; s.hidden = false; $("start").inert = true;
  const h = $("hero"), p = $("pup"), k = h.getContext("2d"), q = p.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches; h.width = 260; h.height = 240; p.width = 106; p.height = 94; const pup = () => q.drawImage(dog, 0, 376, 106, 94, 0, 0, 106, 94); if (dog.complete) pup(); else dog.onload = pup;   // Eugene, just as he is
  const im = K.kit(), t0 = performance.now(); let on = true; const paint = (t) => { if (!on) return; const u = ((t - t0) / 1000) % 3; k.clearRect(0, 0, 260, 240); man(k, im, "swing", still ? 34 : Math.min(59, u * 34), 150, 214, 4); if (!still) requestAnimationFrame(paint); }; paint(t0);
  s.onclick = () => { on = false; $("start").inert = false; s.classList.add("bye"); setTimeout(() => { s.hidden = true; }, still ? 0 : 260); $("play").focus({ preventScroll: true }); go(); }; s.focus({ preventScroll: true });
}
// Plays with no internet: sw.js keeps a copy of what the game used, plus the crowd clips
function keep() {
  if (!("serviceWorker" in navigator)) return; const go = async () => { try { await navigator.serviceWorker.register("sw.js"); const r = await navigator.serviceWorker.ready; const L = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => !/\/hit\/(index|#|$)/.test(u)); r.active.postMessage({ keep: [...new Set([location.pathname, ...L, ...Object.keys(CLIPS).map((k) => new URL("../hit/sfx/" + k + ".mp3", location.href).href)])] }); } catch (_) {} };
  if (document.readyState === "complete") setTimeout(go, 1500); else addEventListener("load", () => setTimeout(go, 1500));
}

/* SmallBall Derby: keeps a copy of the game on the phone so it plays with no internet, like in the car.
   The page itself is asked for fresh every time (the copy is only used when there's no answer), so a new version shows up right away.
   Everything else has a version number in its address, so the copy is used first and refreshed behind the scenes. */
const BOX = "derby-1", MINE = /^\/(derby|hit|assets)\//, FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const ours = (u) => FONTS.test(u.href) || (u.origin === location.origin && MINE.test(u.pathname) && u.pathname !== "/derby/sw.js");
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^derby-/.test(k) && k !== BOX) await caches.delete(k); await self.clients.claim(); })()));
async function put(req, res) {
  if (!res || !(res.ok || res.type === "opaque")) return; const box = await caches.open(BOX), u = new URL(req.url); await box.put(req, res);
  if (u.origin === location.origin && u.search) for (const old of await box.keys()) { const o = new URL(old.url); if (o.origin === u.origin && o.pathname === u.pathname && o.search !== u.search) await box.delete(old); }   // the old version isn't needed any more
}
const PAGE = new URL("./", location.href).href;
async function page(req) {
  const fresh = fetch(req).then(async (r) => { if (r.ok) await put(new Request(PAGE), r.clone()); return r; }), copy = await caches.match(PAGE); if (!copy) return fresh;
  return Promise.race([fresh.catch(() => copy.clone()), new Promise((y) => setTimeout(() => y(copy), 4000))]);   // slow internet: don't wait forever
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate") { if (u.origin === location.origin && /^\/derby\/(index\.html)?$/.test(u.pathname)) e.respondWith(page(e.request)); return; }
  if (!ours(u)) return;
  e.respondWith((async () => { const copy = await caches.match(e.request); if (copy) { if (!u.search) e.waitUntil(fetch(e.request).then((r) => put(e.request, r)).catch(() => {})); return copy; } const r = await fetch(e.request); e.waitUntil(put(e.request, r.clone())); return r; })());
});
self.addEventListener("message", (e) => { const L = (e.data && e.data.keep) || []; e.waitUntil((async () => { const box = await caches.open(BOX); for (const x of L) { try { const u = new URL(x, location.href); if (!ours(u)) continue; const q = u.pathname === "/derby/" ? PAGE : u.href; if (!(await box.match(q))) await put(new Request(q), await fetch(q)); } catch (_) {} } })()); });

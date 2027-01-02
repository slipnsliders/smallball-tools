// ==UserScript==
// @name         SmallBall Skins (phone and iPad)
// @namespace    slipnsliders.smallball.skins
// @version      1.470.0
// @description  Shows the stadium skins you picked in the Club Kit (🏟 Skins) in SmallBall's game player, and brings the living ones to life. Goes with the phone or iPad Club Kit. Nothing is sent anywhere.
// @match        https://play.smallball.com/training*
// @run-at       document-start
// @inject-into  page
// @grant        none
// @updateURL    https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/downloads/SmallBall-Skins.user.js
// @downloadURL  https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/downloads/SmallBall-Skins.user.js
// ==/UserScript==
// SmallBall Club Kit: stadium skins. Runs in SmallBall's game player pages before the player starts.
// The player draws each park from one picture per park number. Since late Nov 2026 it loads them as files
// (/parks/8/art.jpg); before that they were built into the page as JPEGs. When it loads a park's picture and
// you've saved a skin for that park in the Club Kit (🏟 Skins), this hands the player your image instead.
// Nothing is sent anywhere: skins live in this browser only. (🎓 College home parks, below, reads a public list and picture.)
// The old Fun-mode skins (The Range, Long Range, Jurassic Darts) used to show only in exhibitions; since the game-player
// Fun modes were retired (Dec 1, 2026) they're ordinary skins that show in every game, like any other.
(() => {
  // Full page storage: read what kit.js kept for this tab too, like trainer-bridge.js (see its top). The same lines, on purpose.
  const localStorage = (() => { let L = null, K = null; try { L = window.localStorage; } catch (_) {} document.addEventListener("sbx-keep", () => { K = null; });
    const held = (k) => { if (!K) { try { K = JSON.parse(sessionStorage.getItem("sbx-keep") || "{}") || {}; } catch (_) { K = {}; } } return Object.prototype.hasOwnProperty.call(K, k) ? K[k] : null; }, gone = (k) => { if (held(k)) document.dispatchEvent(new CustomEvent("sbx-unkeep", { detail: k })); };
    return { getItem(k) { const v = L.getItem(k), x = held(k); return x && x.was === v ? x.v : v; }, removeItem(k) { L.removeItem(k); gone(k); }, setItem(k, v) { try { L.setItem(k, v); } catch (e) { if (!L.getItem("sbx-spare")) throw e; L.removeItem("sbx-spare"); L.setItem(k, v); } gone(k); } }; })();
  let skins = {}, rot = {};
  // 🗄 The pictures live in the browser's database now (kit.js, "The big store"): page storage only says which parks have one
  // ("sbx-db-skins" = stamp|2,8). The database answers in a few thousandths of a second; a park's picture asked for before
  // that waits for it (at most 3 seconds, then SmallBall's own shows).
  const parks = (k) => { try { return (String(localStorage.getItem(k) || "").split("|")[1] || "").split(",").filter(Boolean); } catch (_) { return []; } };
  let want = [], wantR = [], got = null;
  try { localStorage.setItem("sbx-skins-js", "2"); } catch (_) {}   // lets the phone/iPad kit know the SmallBall Skins script is installed
  const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  if (!desc || !desc.set) return;
  // 🎓 College home parks (Benton, Dec 27): in a SmallBall College League game the home school's own park shows, when somebody has
  // painted one for the SmallBall park the game is in. It wins over your own and rotating skins for that game only; nothing is saved
  // over them. The list (docs/scl/parks.json, made by scripts/scl-parks.mjs) names every College League game and checked skin, so an
  // ordinary game between the same clubs keeps your skins. SBSN On Air and the Community Channel only take skins the list lets on air
  // (Benton: no school logos or mascots there). Anything slow or missing: your usual park shows. Switch: "sbx-sclpark" (kit.js).
  let cg = null;
  try {
    const gid = (/[?&](?:watch|game)=(\d+)/.exec(location.search) || [])[1], KEEP = "sbx-scl-parks";
    if (gid && localStorage.getItem("sbx-sclpark") !== "0" && localStorage.getItem("sbx-skins-off") !== "1") {
      const air = /[?&]sbch=1\b/.test(location.search) || sessionStorage.getItem("sbx-onair-tab") === "1", me = cg = { open: true, parks: null, skin: null, done: null };
      const J = async (u, o) => { const r = await fetch(u, { signal: AbortSignal.timeout(3500), ...o }); if (!r.ok) throw new Error(u + " " + r.status); return r.json(); };
      const list = async () => {
        let old = null; try { old = JSON.parse(localStorage.getItem(KEEP) || "null"); } catch (_) {}
        if (old && old.d && Math.abs(Date.now() - old.at) < 600000) return old.d;
        for (const u of ["https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/scl/parks.json", "https://smallball.club/scl/parks.json"]) try {
          const j = await J(u, { credentials: "omit" }), d = { show: j.show, skins: j.skins, games: j.games };
          if (!Array.isArray(d.skins) || !Array.isArray(d.games)) continue;
          try { localStorage.setItem(KEEP, JSON.stringify({ at: Date.now(), d })); } catch (_) {}
          return d;
        } catch (_) {}
        return old && old.d;
      };
      const pick = async () => {
        const d = await list(); if (!d) return null;
        const show = (d.show || {})[air ? "sbsn" : "kit"], L = show === "all" ? d.skins : show === "clean" ? d.skins.filter((k) => !k.logos) : [];
        me.parks = new Set(L.map((k) => String(k.park))); if (!L.length) return null;
        const g = await J("/games/" + gid, { credentials: "include" }), a = String(g.away_team_id), h = String(g.home_team_id), now = Date.now();
        const t = Date.parse(g.first_pitch_at || g.started_at || g.finished_at || "") || now;
        // a College League game: the one SCL named, or (before SCL has read the result) the same clubs and sides inside the window
        const F = d.games.filter((x) => x[0] === a && x[1] === h), mine = F.find((x) => String(x[4]) === gid) || (g.kind && g.kind !== "big" ? null : F.find((x) => !x[4] && x[2] <= t && t < x[3] + 7200000));
        const k = mine && L.find((x) => x.club === h && String(x.park) === String(g.park_id)); if (!k) return null;
        const r = await fetch(k.img, { credentials: "omit", signal: AbortSignal.timeout(3500) }), b = await r.blob(); if (!r.ok || !/^image\/(jpeg|png)$/.test(b.type)) return null;
        const url = await new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = n; f.readAsDataURL(b); });
        return { park: String(k.park), id: k.id, name: k.name, by: k.by, ...await cut(url, k.park) };
      };
      // a full art (wide) skin: its middle is the park, the whole picture fills the side strips (same sizes as kit.js's skinPack)
      const cut = async (url, park) => {
        const [W, H] = { 3: [671, 561], 4: [700, 600], 10: [800, 450], 11: [714, 600] }[park] || [800, 600], i = document.createElement("img");
        await new Promise((y, n) => { i.onload = y; i.onerror = n; desc.set.call(i, url); });
        if (i.naturalWidth / i.naturalHeight < W / H * 1.05) return { src: url };
        const c = document.createElement("canvas"), cw = i.naturalHeight * W / H; c.width = W; c.height = H;
        c.getContext("2d").drawImage(i, (i.naturalWidth - cw) / 2, 0, cw, i.naturalHeight, 0, 0, W, H);
        return { src: c.toDataURL("image/jpeg", 0.88), wide: url };
      };
      me.done = Promise.race([pick().catch(() => null), new Promise((y) => setTimeout(y, 4000, null))]).then((k) => { me.skin = k; me.open = false; });
    }
  } catch (_) { cg = null; }
  try {
    if (localStorage.getItem("sbx-skins-off") === "1") return;
    skins = JSON.parse(localStorage.getItem("sbx-skins") || "{}") || {};
    // 🔀 Rotate skins (Dec 16): while it's on, the kit keeps this game's Gallery skin for each park in "sbx-skins-rot";
    // it wins over your own skin for that park, and "sbx-skin-rot-used" tells the kit which one showed (it lines up the next)
    const r = JSON.parse(localStorage.getItem("sbx-skin-rot") || "null");
    if (r && r.on) { rot = JSON.parse(localStorage.getItem("sbx-skins-rot") || "{}") || {}; wantR = parks("sbx-db-skins-rot"); }
    want = parks("sbx-db-skins");
  } catch (_) { if (!cg) return; }
  if (!cg && !Object.keys(skins).length && !Object.keys(rot).length && !want.length && !wantR.length) return;
  if (want.length || wantR.length) got = new Promise((res) => {
    const end = () => { want = wantR = []; res(); }; setTimeout(end, 3000);
    try {
      const q = indexedDB.open("sbx-kit-save", 1); q.onupgradeneeded = () => q.result.createObjectStore("s"); q.onerror = q.onblocked = end;
      q.onsuccess = () => { try {
        const tx = q.result.transaction("s", "readonly"), s = tx.objectStore("s"), a = want.length ? s.get("b:sbx-skins") : null, b = wantR.length ? s.get("b:sbx-skins-rot") : null;
        const read = (r) => { try { return JSON.parse((r && r.result && r.result.v) || "{}") || {}; } catch (_) { return {}; } };
        tx.oncomplete = () => { if (want.length || wantR.length) { skins = { ...read(a), ...skins }; rot = { ...read(b), ...rot }; } q.result.close(); end(); }; tx.onerror = tx.onabort = end;
      } catch (_) { end(); } };
    } catch (_) { end(); }
  });
  let txt = null;
  // Which park a built-in picture belongs to: find it in the page's own script and read the park number
  // written just before it ({2:"data:image/jpeg…", 3:"…", …}).
  function parkOf(v) {
    try {
      // JPEGs of the same size start alike, so match on the end of the picture, which is unique.
      const tail = v.slice(-400);
      for (let pass = 0; pass < 2; pass++) {
        if (txt === null || pass === 1) txt = Array.from(document.scripts).map((s) => s.textContent).join("\n");
        const i = txt.indexOf(tail);
        if (i >= 0) { const start = i + tail.length - v.length; const m = /[,{]\s*(\d{1,2})\s*:\s*["'`]$/.exec(txt.slice(Math.max(0, start - 12), start)); return m ? m[1] : null; }
      }
    } catch (_) {}
    return null;
  }
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    configurable: true, enumerable: desc.enumerable,
    get() { return this.sbxWait || desc.get.call(this); },
    set(v) {
      if (this.sbxWait) { delete this.sbxWait; delete this.complete; delete this.decode; }
      if (typeof v === "string") {
        let id = null;
        // Park pictures as files: /parks/<n>/art.jpg (current site), or the older park<n>.jpg names.
        const m = /\/parks\/(\d{1,2})\/art\.(?:jpe?g|png|webp)(?:[?#].*)?$/i.exec(v) || /(?:^|\/)park(\d{1,2})(?:-hi)?\.jpe?g(?:[?#].*)?$/i.exec(v);
        if (m) id = m[1];
        else if (v.length > 20000 && v.startsWith("data:image/")) id = parkOf(v);   // built into the page (older site)
        const db = id && (want.includes(id) || wantR.includes(id)), col = id && cg && cg.open && (!cg.parks || cg.parks.has(id));
        if (db || col) {   // still on its way: hold the picture back, and tell the player it isn't there yet
          const img = this, ready = Promise.all([db && got, col && cg.done]); Object.defineProperty(img, "sbxWait", { value: v, configurable: true });
          Object.defineProperty(img, "complete", { get: () => false, configurable: true });
          Object.defineProperty(img, "decode", { value: () => ready.then(() => HTMLImageElement.prototype.decode.call(img)), configurable: true });
          ready.then(() => { if (img.sbxWait === v) img.src = v; }); return;
        }
        const c = id && cg && cg.skin && cg.skin.park === id ? cg.skin : null, r = !c && id && rot[id], s = c || (r && r.src && r) || (id && skins[id]);
        if (s && s.src) { v = s.src; skinImg = this; skinSrc = v; skinWide = typeof s.wide === "string" ? s.wide : ""; sides();
          if (c) try { localStorage.removeItem("sbx-skin-rot-used"); document.documentElement.dataset.sbxSclpark = JSON.stringify({ id: c.id, name: c.name, by: c.by }); } catch (_) {}   // kit.js says whose park it is, under the field
          if (s === r) try { localStorage.setItem("sbx-skin-rot-used", JSON.stringify({ park: id, id: r.gal || "", at: Date.now() })); } catch (_) {} }
      }
      desc.set.call(this, v);
    }
  });
  // 🌫 The side strips: the game player is wider than a park picture (about 1.59 : 1 against 4 : 3), and SmallBall fills
  // the strips left and right of the park with copies of the picture's edges. On its own art that blends in; on a skin
  // it shows as a repeated slice (Slip, Dec 12, on his phone). While a skin is showing, those strips get a soft blur and
  // a darker tint laid over them (nothing on the field moves). localStorage "sbx-skin-sides" = "off" leaves them as they are.
  // 🖼 A full art (wide) skin brings its own strips: the edges of its wide picture are laid in there instead of the blur
  // (Slip, Dec 13). Those show even with "sbx-skin-sides" off, since they're the maker's art.
  // 🌫 Dec 15 (Slip): the strips had gone plain black (the blur only softened whatever SmallBall drew there, and that's
  // black now), so the blur is painted from the skin's own picture: the park stretched across the whole player, blurred
  // and darkened, showing only in the strips. A full art (wide) skin still lays in its own edges instead.
  // 🔀 the kit's ⏭ Next / ⏮ Back during a game: hand the open game the new picture (SmallBall may keep drawing the one it
  // already has until the next game; the kit says so)
  addEventListener("message", (e) => {
    const d = e.data; if (e.source !== window || !d || d.sbxSkinSwap !== 1 || typeof d.src !== "string" || !/^data:image\/(jpeg|png);/.test(d.src)) return;
    if (!skinImg) return; skinSrc = d.src; skinWide = typeof d.wide === "string" && /^data:image\//.test(d.wide) ? d.wide : "";
    try { desc.set.call(skinImg, d.src); } catch (_) {}
    if (sideBox) { sideBox.dataset.wd = "x"; sideBox.dataset.bl = "x"; } sides(); try { place(); } catch (_) {}
  });
  let skinSrc = "", skinImg = null, skinWide = "", wideAR = 0, wideFor = "", sideBox = null, sideCv = null;
  function sides() {
    try { if (localStorage.getItem("sbx-skin-sides") === "off" && !skinWide) return; } catch (_) {}
    if (sides.on) return; sides.on = true;
    const tick = () => { try { place(); } catch (_) {} };
    const start = () => { tick(); setInterval(tick, 1500); addEventListener("resize", tick); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  }
  function stage() {
    const c = document.querySelector(".stage-wrap canvas, canvas#stage"); if (c) return c;
    let best = null, area = 0; for (const x of document.querySelectorAll("canvas")) { const r = x.getBoundingClientRect(), a = r.width * r.height; if (a > area) { area = a; best = x; } }
    return area > 40000 ? best : null;
  }
  function place() {
    const cv = stage(), iw = skinImg && skinImg.naturalWidth, ih = skinImg && skinImg.naturalHeight;
    if (!cv || !iw || !ih || !cv.parentElement) { if (sideBox) sideBox.style.display = "none"; return; }
    const W = cv.offsetWidth, H = cv.offsetHeight; if (W < 50 || H < 50) return;
    // where the park picture sits: as large as fits, centered (the strips are what's left over)
    const k = Math.min(W / iw, H / ih), aw = iw * k, ah = ih * k, sx = (W - aw) / 2, sy = (H - ah) / 2;
    if (!sideBox || sideCv !== cv || !sideBox.isConnected) {
      sideBox?.remove(); sideCv = cv;
      sideBox = document.createElement("div"); sideBox.id = "sbx-skin-sides"; sideBox.setAttribute("aria-hidden", "true");
      sideBox.style.cssText = "position:absolute;pointer-events:none;margin:0;padding:0;border:0;";
      sideBox.innerHTML = '<i><b></b></i><i><b></b></i>';
      for (const el of sideBox.children) { el.style.cssText = "position:absolute;display:block;overflow:hidden;background:#0b1220;";
        el.firstChild.style.cssText = "position:absolute;display:block;background:no-repeat center / cover;filter:blur(14px) brightness(.6) saturate(.85);transform:scale(1.06);"; }
      if (getComputedStyle(cv.parentElement).position === "static") cv.parentElement.style.position = "relative";
      cv.insertAdjacentElement("afterend", sideBox);   // right after the canvas: above the field, under the game's own buttons
    }
    sideBox.style.display = "";
    // wide art: the whole wide picture spans the player's height, centered on the park (its middle is the park itself)
    if (skinWide && wideFor !== skinWide) { wideFor = skinWide; wideAR = 0; const t = new Image(), was = skinWide; t.onload = () => { if (wideFor === was) { wideAR = t.naturalWidth / t.naturalHeight; place(); } }; t.src = skinWide; }
    const ww = skinWide && wideAR ? Math.round(ah * wideAR) : 0, wd = ww ? `${ww}|${W}|${H}` : "", bl = wd ? "" : skinSrc;
    if (sideBox.dataset.wd !== wd || sideBox.dataset.bl !== String(bl.length) + bl.slice(-40)) {
      sideBox.dataset.wd = wd; sideBox.dataset.bl = String(bl.length) + bl.slice(-40);
      const wl = (W - ww) / 2;
      for (const el of sideBox.children) {
        el.style.background = wd ? `url("${skinWide}") no-repeat` : "#0b1220";
        el.style.backgroundSize = wd ? `${ww}px ${Math.round(ah)}px` : "";
        el.dataset.wl = wd ? String(wl) : "";
        el.firstChild.style.display = wd || !bl ? "none" : "block";
        el.firstChild.style.backgroundImage = wd || !bl ? "none" : `url("${bl.replace(/"/g, "%22")}")`;
      }
    }
    sideBox.style.left = cv.offsetLeft + "px"; sideBox.style.top = cv.offsetTop + "px"; sideBox.style.width = W + "px"; sideBox.style.height = H + "px";
    const [a, b] = sideBox.children, put = (el, l, t, w, h) => { el.style.left = l + "px"; el.style.top = t + "px"; el.style.width = Math.max(0, w) + "px"; el.style.height = Math.max(0, h) + "px"; };
    if (sx >= 2) { put(a, 0, 0, Math.ceil(sx), H); put(b, Math.floor(sx + aw), 0, Math.ceil(W - sx - aw), H);
      if (wd) { const wl = +a.dataset.wl; a.style.backgroundPosition = `${Math.round(wl)}px ${Math.round(sy)}px`; b.style.backgroundPosition = `${Math.round(wl - Math.floor(sx + aw))}px ${Math.round(sy)}px`; } }
    else if (sy >= 2) { put(a, 0, 0, W, Math.ceil(sy)); put(b, 0, Math.floor(sy + ah), W, Math.ceil(H - sy - ah)); }
    else { put(a, 0, 0, 0, 0); put(b, 0, 0, 0, 0); }
    // the blur layer spans the whole player from inside each strip, so both strips show one smooth, blurred park
    if (!wd) for (const el of sideBox.children) { const f = el.firstChild.style; f.left = -parseFloat(el.style.left || 0) + "px"; f.top = -parseFloat(el.style.top || 0) + "px"; f.width = W + "px"; f.height = H + "px"; }
  }
})();

// SmallBall Club Kit: 🐬 living parks. Runs in SmallBall's game player before it starts (page world, every frame).
// When a park picture we've brought to life is showing, it moves: water, dolphins, waves, cars and trains, and crowds that bustle, do the
// wave and jump up when somebody scores (Benton, Dec 29: "start to have stadium skins come alive", "Crowds bustle should be in nearly every
// stadium where it makes sense"). The kit repaints SmallBall's own park picture, the one under every man and the ball, so nothing here can
// cover a player. Read-only: it looks at the picture being drawn and sends nothing.
//   the parks      docs/skins/live/parks.json, one line per park (made by /living-parks/make in the project files). A new crowd-only park needs no new kit.
//   which park     the picture itself is compared with a tiny fingerprint, so it works however the skin got there (Gallery, Rotate, a set)
//   art            docs/skins/live/<park>/ (5 to 260 KB), fetched only when that park is showing. Nothing goes in the kit's storage
//   slow devices   it times the page with and without itself: fewer frames first, then back to the still picture, and it stays off on that
//                  device ("sbx-livepark-slow") until ⚙ → 📺 Game player → Living parks is switched off and on again
//   off            the switch ("sbx-livepark" = "0", kit.js), a device set to less motion, tiny frames, the trainer
(() => {
  if (window.__sbxLive || (window.__sbxTour !== true && (!/^\/training/.test(location.pathname) || !/[?&](watch|game|demo|sbch)\b/.test(location.search))) || typeof WebGL2RenderingContext === "undefined") return;
  const LV = window.__sbxLive = { state: "waiting", fps: 0, t: 0 };
  const raf = window.requestAnimationFrame.bind(window), CD = CanvasRenderingContext2D.prototype, GP = WebGL2RenderingContext.prototype, di = CD.drawImage, gi = CD.getImageData, ti = GP.texImage2D, ts = GP.texSubImage2D;
  const ls = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, SLOW = "sbx-livepark-slow";
  const TOUR = window.__sbxTour === true;   // smallball.club/parks/ runs this same file on its own little stage
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), LITE = matchMedia("(hover:none) and (pointer:coarse)").matches || Math.min(screen.width, screen.height) < 500 || (window !== window.top && !TOUR && !/[?&]watch=990000/.test(location.search));
  // 📺 SBSN On Air and the 🎲 Sim Cup show: the picture is for the viewers, so the parks move there unless the switch itself is off. The streaming
  // computer's own "less motion" setting doesn't count, and "too slow" only lasts for that one game and is never written down.
  const CUP = !TOUR && /[?&]watch=990000/.test(location.search), READER = CUP && /[?&]sbxcu=read/.test(location.search); let tired = false, awake = !CUP;   // READER: a frame that only reads a game, never seen. awake: the show has this game on screen (it holds dozens, asleep)
  const show = () => { if (CUP) return true; try { return !TOUR && sessionStorage.getItem("sbx-onair-tab") === "1"; } catch (_) { return false; } };
  const wanted = () => ls("sbx-livepark") !== "0" && !READER && awake && (show() ? !tired : !calm.matches && !ls(SLOW));
  const WEB = ["https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/skins/live/", "https://smallball.club/skins/live/"];

  // ── the parks ── print = the picture as 8 × 6 blocks of average color; act = what moves besides water, wind and crowd (ACTS, below)
  let list = null; const parks = () => list || (list = (async () => { for (const base of WEB) try { const r = await fetch(base + "parks.json", { credentials: "omit", signal: AbortSignal.timeout(15000) }); if (r.ok) return (await r.json()).parks.filter((p) => !p.act || ACTS[p.act]); } catch (_) {} list = null; throw new Error("list"); })());
  const probe = document.createElement("canvas"); probe.width = 96; probe.height = 72; const pc = probe.getContext("2d", { willReadFrequently: true });
  function look(img) {
    di.call(pc, img, 0, 0, 96, 72); const d = gi.call(pc, 0, 0, 96, 72).data, a = new Array(144).fill(0);
    for (let y = 0; y < 72; y++) for (let x = 0; x < 96; x++) { const o = ((y / 12 | 0) * 8 + (x / 12 | 0)) * 3, i = (y * 96 + x) * 4; a[o] += d[i] / 144; a[o + 1] += d[i + 1] / 144; a[o + 2] += d[i + 2] / 144; }
    return a;
  }
  const which = (L, a) => { let best = null, m = 4; for (const p of L) { let e = 0; for (let i = 0; i < 144; i++) e += Math.abs(a[i] - p.print[i]); if (e / 144 < m) { m = e / 144; best = p; } } return best; };

  // ── finding SmallBall's park picture: it draws the park on a sheet, reads the sheet, and hands it to the graphics card once ──
  const sheets = new WeakMap(); let last = null, on = null, own = null;
  CD.drawImage = function (s, ...a) {
    const r = di.call(this, s, ...a);
    if (a.length === 4 && s instanceof HTMLImageElement && this.canvas.width >= 1000 && a[2] > 600) try { sheets.set(this.canvas, { a: look(s), x: Math.round(a[0]), y: Math.round(a[1]), w: Math.round(a[2]), h: Math.round(a[3]) }); } catch (_) { sheets.delete(this.canvas); }
    return r;
  };
  CD.getImageData = function (...a) { if (sheets.has(this.canvas)) last = this.canvas; return gi.apply(this, a); };
  GP.texImage2D = function (...a) {
    const r = ti.apply(this, a);
    if (last && a.length === 9) { const c = last; last = null; try { if (a[3] === c.width && a[4] === c.height) { on = { ...sheets.get(c), gl: this, tex: this.getParameter(this.TEXTURE_BINDING_2D), still: c }; LV.on = on; begin(); } } catch (_) {} }
    return r;
  };

  // 🎟 Living Parks cards: three minutes of a real game at a park (the tab in front, moving or not) and it's on the list the kit reads
  // ("sbx-parks-seen": { park: [day, name] }). Only park names, only on this device, until somebody presses Get my card.
  if (!TOUR && !CUP && /[?&]watch=\d{2,}/.test(location.search)) { let sec = 0, sheet = null, p = null; setInterval(async () => {
    if (!on || document.hidden || !window.smallball || !window.smallball.phase) return; if (sheet !== on.still) { sheet = on.still; sec = 0; p = null; try { p = which(await parks(), on.a); if (p && p.quiet) p = null; } catch (_) { sheet = null; } }
    if (!p || (sec += 5) < 180) return; sec = -1e9; try { const S = JSON.parse(localStorage.getItem("sbx-parks-seen") || "{}") || {}; if (!S[p.id]) { S[p.id] = [new Date().toISOString().slice(0, 10), p.name]; localStorage.setItem("sbx-parks-seen", JSON.stringify(S)); } } catch (_) {} }, 5000); }

  // ── the painter: our own small canvas on the graphics card ──
  const VS = "#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p.x,p.y,0,1); }";
  const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D B,M,F,C; uniform float t,hz,rough,crowd,night,cheer,wave; uniform vec2 sz,flow;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.7));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 q=uv*sz; vec3 m=texture(M,uv).rgb, still=texture(B,uv).rgb; float fr=texture(C,uv).r; vec4 sp=texture(F,uv);
  float g=sin(t*1.1+q.x*.012)+.5*sin(t*2.3+q.x*.03+q.y*.02)+.3*sin(t*4.1+q.y*.05); vec2 u=uv-m.b*g*vec2(2.2,.5)/sz;                  // palms lean with the wind
  if(m.g>.02&&crowd<.5) u-=vec2(sin(t*.7+q.x*.02)*.7,sin(t*1.25+q.x*.025)*1.5)*m.g/sz;                                                       // boats bob
  vec3 col=texture(B,u).rgb;
  if(m.r>.02){                                                                                                                      // water
    float z=clamp((q.y-hz)/250.,.03,1.), big=mix(.35,1.,z); vec2 w;                                                                 // far water moves less
    float T1=t*(1.+rough*.6); w.x=sin(q.y*.34/big+T1*1.5+2.*n(q*.02+t*.1))*1.1+sin(q.y*.13/big-T1*1.05+q.x*.03)*1.3;
    w.y=sin(q.x*.11/big+T1*1.25+3.*n(q*.03/big))*.75+sin(q.x*.05+q.y*.09-T1*.8)*.6; w*=big*(1.+rough*1.6);
    float a=fract(t*.16),b=fract(a+.5),k=abs(a*2.-1.); vec2 fl=flow*big*(1.+rough*1.4)+(vec2(n(q*.012+3.),n(q*.012+9.))-.5)*6.*big;                // a slow drift: two copies slide along and trade places
    vec2 ua=u+(w-fl*(a-.5)*2.)/sz, ub=u+(w-fl*(b-.5)*2.)/sz;
    vec3 ca=texture(M,ua).r>.75?texture(B,ua).rgb:col, cb=texture(M,ub).r>.75?texture(B,ub).rgb:col, wc=mix(ca,cb,k);
    float r1=n(vec2(q.x*.10,q.y*.42)/big+vec2(t*.55,-t*.7)), r2=n(vec2(q.x*.13,q.y*.5)/big+vec2(-t*.6,t*.45));                      // light on the ripples
    wc+=smoothstep(.66,.95,r1*.5+r2*.5+.12*sin(q.x*.03+t*.6))*mix(vec3(.13,.16,.16),vec3(.13),rough)*mix(.6,1.,z);
    wc*=1.+(sin(q.y*.075/big-q.x*.015+T1*1.1+4.*n(q*.008))*.5)*(.06+rough*.22); col=mix(col,wc,m.r);
  }
  if(m.g>.02&&crowd>.5){                                                                                                           // a crowd: every fan (a small uneven cell) moves on his own
    vec2 cs=vec2(6.5,8.5)*mix(.8,1.25,smoothstep(150.,600.,q.y)), c=q/cs, ci=floor(c), id=vec2(0); float bd=9.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 e=ci+vec2(x,y), f=e+.2+.6*h2(e)-c; f.y*=.9; float l=dot(f,f); if(l<bd){bd=l;id=e;} }
    vec2 r=h2(id+.5), ctr=id*cs; float ph=r.x*6.283, sp1=1.6+r.y*2.4;
    vec2 mv=vec2(sin(t*sp1+ph)*.8, sin(t*sp1*1.3+ph*2.)*.55);                                                                      // shuffling in the seat
    mv.y+=step(.80,h(id+floor(t*.45+r.x*3.)))*abs(sin(t*6.+ph))*2.2;                                                               // a few hop up
    mv.y+=cheer*abs(sin(t*(8.+3.*r.y)+ph))*(2.+3.*r.x);                                                                            // somebody scored
    float dw=atan(ctr.x-sz.x*.5,sz.y*.55-ctr.y)-wave, W=exp(-dw*dw*26.); mv.y+=W*8.;                                               // the wave goes round
    vec2 cu=u+mv/sz; vec3 cc=texture(B,texture(M,cu).g>.4?cu:u).rgb*(1.+W*mix(.25,1.1,night)+cheer*.12*sin(t*9.+ph));
    col=mix(col,cc,smoothstep(.2,.7,m.g)); col+=night*step(.9975-cheer*.006,h(id*1.7+floor(t*9.+r.y*9.)))*exp(-bd*34.)*1.8*m.g;     // cameras flash at night
  }
  col=sp.rgb+col*(1.-sp.a); o=vec4(mix(col,still,fr),1.); }`;
  let act = null, gl = null, U = {}, T = [], S = null, s = null, im = null, art = null, ready = false;
  const tex = (n, src, pre) => { const x = T[n] || (T[n] = gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); ti.call(gl, gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  async function fetchArt(p) {
    for (const base of WEB) try {
      const L = await Promise.all(["mask", ...(p.files || [])].map(async (n) => { const r = await fetch(`${base}${p.id}/${n}.webp?v=${p.v}`, { credentials: "omit", signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(n + " " + r.status); return [n, await createImageBitmap(await r.blob())]; }));
      return Object.fromEntries(L);
    } catch (_) {}
    throw new Error("art");
  }
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function setup(p) {
    own = document.createElement("canvas"); own.width = on.w; own.height = on.h;
    gl = own.getContext("webgl2", { alpha: false, antialias: false, depth: false }); if (!gl) throw new Error("webgl");
    const me = own; own.addEventListener("webglcontextlost", () => { if (own !== me) return; ready = false; stop("lost"); });
    const sh = (t, c) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, g = gl.createProgram();
    gl.attachShader(g, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(g); gl.useProgram(g);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(g, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; T = []; for (const n of ["B", "M", "F", "C", "t", "hz", "rough", "crowd", "night", "cheer", "wave", "sz", "flow"]) U[n] = gl.getUniformLocation(g, n);
    S = document.createElement("canvas"); S.width = own.width; S.height = own.height; s = S.getContext("2d");
    let base = im.base; if (!base) { base = mk(on.w, on.h); di.call(base.getContext("2d"), on.still, -on.x, -on.y); }   // no painted-over picture: the park's own
    tex(0, base); tex(1, im.mask); tex(2, S, true); tex(3, im.front || mk(2, 2)); ["B", "M", "F", "C"].forEach((n, i) => gl.uniform1i(U[n], i));
    gl.uniform2f(U.sz, p.w, p.h); gl.uniform2f(U.flow, ...(p.flow || [0, 0])); for (const [u, k] of [["hz", "horizon"], ["rough", "rough"], ["crowd", "crowd"], ["night", "night"]]) gl.uniform1f(U[u], p[k] || 0); act = p.act ? ACTS[p.act]() : null; gl.viewport(0, 0, own.width, own.height); ready = true;
  }
  // hand a picture to SmallBall's own park texture, leaving its graphics settings as they were
  function give(src, x, y, w, h) {
    const g = on.gl; if (g.isContextLost()) return false; const unit = g.getParameter(g.TEXTURE_BINDING_2D), f = g.getParameter(g.UNPACK_FLIP_Y_WEBGL), a = g.getParameter(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
    g.bindTexture(g.TEXTURE_2D, on.tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (w) ts.call(g, g.TEXTURE_2D, 0, x, y, w, h, g.RGBA, g.UNSIGNED_BYTE, src); else ts.call(g, g.TEXTURE_2D, 0, x, y, g.RGBA, g.UNSIGNED_BYTE, src);
    g.bindTexture(g.TEXTURE_2D, unit); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, f); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, a); return true;
  }
  // the crowd watches the game: up on their feet when the home club scores, a few of them when the visitors do, and the wave now and then
  let runs = null, up = 0, loud = 0, next = 25 + Math.random() * 40, roll = -1; LV.cheer = 0; LV.wave = -9;
  function fans(dt) {
    const sc = window.smallball && window.smallball.score; if (sc) { if (runs && (sc[1] > runs[1] || sc[0] > runs[0])) { const home = sc[1] > runs[1]; loud = home ? 1 : .3; up = home ? 6 : 3; } runs = [sc[0], sc[1]]; }
    up = Math.max(0, up - dt); LV.cheer += ((up > 0 ? loud : 0) - LV.cheer) * Math.min(1, dt * 3);
    if (roll >= 0) { roll += dt; LV.wave = -3.2 + roll * 1.36; if (LV.wave > 3.4) { roll = -1; LV.wave = -9; next = 60 + Math.random() * 90; } } else if ((next -= dt) < 0) roll = 0;
  }
  LV.doWave = () => { roll = 0; }; LV.doCheer = () => { loud = 1; up = 6; };
  function step(dt) {
    LV.t += dt; const p = on.p, k = own.width / p.w; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, S.width, S.height); s.setTransform(k, 0, 0, k, 0, 0); if (act) act(s, LV.t, dt); if (p.crowd) fans(dt);
    tex(2, S, true); gl.uniform1f(U.t, LV.t); gl.uniform1f(U.cheer, LV.cheer); gl.uniform1f(U.wave, LV.wave); gl.drawArrays(gl.TRIANGLES, 0, 3); LV.n = (LV.n || 0) + 1; return give(own, on.x, on.y);
  }
  LV.step = (dt) => ready && on && step(dt);

  // ── on, off, and keeping up ──
  let run = 0, busy = false, made = null;
  const stop = (why) => { if (LV.state === "on") { try { give(on.still, 0, 0); } catch (_) {} } run++; LV.state = why; };   // SmallBall's own still picture goes back
  // the Sim Cup show puts a game on screen or back to sleep: only the one on screen holds a painter, so the graphics card never runs out of them
  if (CUP && !READER) addEventListener("message", (e) => { const c = e.origin === location.origin && e.source === window.parent && e.data && e.data.sbxCupDo; if (!c || !("sleep" in c) || awake === !c.sleep) return; awake = !c.sleep; if (awake) return void begin(); run++; LV.state = "off"; if (ready) { const x = gl.getExtension("WEBGL_lose_context"); own = made = null; ready = false; if (x) x.loseContext(); } });
  async function begin() {
    if (CUP && !awake && !READER && on && ls("sbx-livepark") !== "0") { LV.state = "off"; try { const p = which(await parks(), on.a); if (p && !art && !awake) { const got = await fetchArt(p); if (!art) { im = got; art = p; } } } catch (_) {} if (!awake) return; }   // the pictures are ready before it's on
    if (busy || !on) return; if (!wanted()) { LV.state = tired || ls(SLOW) ? "slow" : "off"; return; }
    if (!TOUR && window !== window.top && innerWidth < 420) { LV.state = "small"; return; }
    busy = true;
    try { const L = await parks(), p = on.p = which(L, on.a); if (!p) { LV.state = "not a living park"; return; } LV.park = p.id; if (art !== p) { im = await fetchArt(p); art = p; ready = false; } if (!wanted()) { LV.state = "off"; return; } if (!ready || own.width !== on.w || own.height !== on.h || made !== on.still) { setup(p); made = on.still; } LV.state = "on"; loop(++run); }
    catch (e) { LV.state = "no art"; LV.err = String(e && e.message).slice(0, 200); } finally { busy = false; }
  }
  const RATES = LITE ? [15, 10] : [30, 20, 12];
  LV.probe = null;   // tests can fake the page's speed here: (paused) => milliseconds per frame
  // Every 4 seconds of play: how long the page's frames take. Too long? Hold still for a second and time it without us. If that's no
  // better, the page is just busy (or a phone on low power) and we carry on; if it is, fewer frames, and in the end the still picture.
  function loop(me) {
    let lv = 0, prev = 0, acc = 0, sum = 0, n = 0, resting = true, base = 0, skip = 20; LV.fps = RATES[0];
    const tick = (now) => {
      if (me !== run) return; raf(tick); const gap = now - prev; prev = now; if (gap > 1000 || gap <= 0) { sum = n = 0; skip = 10; return; }   // came back to the tab
      if (skip > 0) skip--; else { sum += LV.probe ? LV.probe(resting) : gap; n++; }
      if (resting) { if (sum < 1000 && n < 60) return; if (n < 8) return; const free = sum / n; if (base && LV.bad > free * 1.25 && LV.bad > 22) { if (++lv >= RATES.length) { if (show()) tired = true; else try { localStorage.setItem(SLOW, new Date().toISOString().slice(0, 10)); } catch (_) {} stop("slow"); return; } LV.fps = RATES[lv]; } base = free; resting = false; sum = n = 0; skip = 10; acc = 1; }
      else if (sum > 4000) { const took = sum / n; sum = n = 0; if (took > 22 && took > base * 1.25) { LV.bad = took; resting = true; skip = 4; return; } }
      acc += gap / 1000; if (acc < 1 / RATES[lv] - .004) return; const dt = Math.min(acc, .1); acc = 0;
      try { if (!step(dt)) stop("lost"); } catch (e) { LV.err = String(e && e.message).slice(0, 200); stop("error"); }
    };
    raf(tick);
  }
  // the switch works while a game is open; switching it off also clears "too slow", so off and on gives it another go
  setInterval(() => { if (ls("sbx-livepark") === "0") tired = false; if (ls("sbx-livepark") === "0" && ls(SLOW)) try { localStorage.removeItem(SLOW); } catch (_) {} if (!on) return; const w = wanted(); if (LV.state === "on" && !w) stop("off"); else if (w && (LV.state === "off" || LV.state === "slow")) begin(); }, 1000);

  // ── what else moves ── positions are in the picture's own pixels (p.w × p.h)
  const rr = (a, b) => a + (b - a) * Math.random(), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, P = [], RG = [], SP = [];
  // drops thrown up and falling back, rings on the surface, and the painting's own splash
  const splash = (x, y, z, dir, big) => { for (let i = big ? (LITE ? 34 : 70) : (LITE ? 14 : 26); i--;) { const a = -Math.PI / 2 + rr(-.75, .75) + dir * .25, v = rr(14, big ? 62 : 34) * z; P.push({ x: x + rr(-7, 7) * z, y: y + rr(-1, 1.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v, y0: y + rr(-1, 3), r: rr(.35, big ? 1.25 : .9) * z }); }
    for (let i = 0; i < 3; i++) RG.push({ x, y: y + 1, r: 3 * z, v: (13 + i * 7) * z, t: -i * .16, life: 1.9 }); if (big) SP.push({ x, y: y + 5 * z, z, t: 0 }); };
  const water = (s, dt) => {
    for (let i = RG.length - 1; i >= 0; i--) { const r = RG[i]; r.t += dt; if (r.t < 0) continue; const f = r.t / r.life; if (f >= 1) { RG.splice(i, 1); continue; } const R = r.r + r.v * r.t * (1 - f * .35); s.strokeStyle = `rgba(236,253,255,${.75 * (1 - f) ** 1.4})`; s.lineWidth = 1.5 * (1 - f) + .3; for (let k = 0; k < 7; k++) { const a = k * .9 + r.v; s.beginPath(); s.ellipse(r.x, r.y, R, R * .32, 0, a, a + .62); s.stroke(); } }
    for (let i = SP.length - 1; i >= 0; i--) { const q = SP[i]; q.t += dt; const f = q.t / .85; if (f >= 1) { SP.splice(i, 1); continue; } const h = f < .35 ? ss(0, .35, f) : 1 - .55 * ss(.35, 1, f), w = .75 + .5 * f; s.globalAlpha = f < .5 ? 1 : 1 - (f - .5) * 2; di.call(s, im.splash, q.x - 24 * w * q.z, q.y - 29 * h * q.z, 48 * w * q.z, 35 * h * q.z); s.globalAlpha = 1; }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.vy += 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vy > 0 && p.y > p.y0) { P.splice(i, 1); continue; } s.fillStyle = p.r > .8 ? "#ffffff" : "rgba(225,250,252,.92)"; s.beginPath(); s.ellipse(p.x, p.y, p.r * (1 + Math.hypot(p.vx, p.vy) * .022), p.r * .8, Math.atan2(p.vy, p.vx), 0, 7); s.fill(); }
  };
  const reset = () => { P.length = RG.length = SP.length = 0; };
  function oceanAct() {   // 🐬 Modern Ocean Park
    reset();
    // his soft dark shape for swimming under water: shrunk and stretched back, which blurs it in every browser
    const dark = mk(84, 66);
    { const a = mk(28, 22), g = a.getContext("2d"), d = dark.getContext("2d"); di.call(g, im.dolphin, 1.33, 1.33, 25.33, 19.33); g.globalCompositeOperation = "source-in"; g.fillStyle = "#0b4f70"; g.fillRect(0, 0, 28, 22); d.imageSmoothingQuality = "high"; di.call(d, a, 0, 0, 84, 66); }   // 🖌 art
    // the painted dolphin's back is one round curve, so sliding him along that curve is a jump. CX, CY = the middle of the curve in his picture
    const CX = 25.6, CY = 56.7, body = (s, sh, x, y, z, face, phi) => { s.save(); s.translate(x, y); s.scale(z * face, z); s.rotate(phi); if (sh) di.call(s, dark, -CX - 4, -CY - 4, 84, 66); else di.call(s, im.dolphin, -CX, -CY, 76, 58); s.restore(); };
    // one trip through the air: f 0..1, x0 to x1 along the water line y; deep = how far under it the curve's middle sits, hop = extra height
    function leap(s, f, x0, x1, y, z, face, deep, hop, a0, a1) {
      const x = x0 + (x1 - x0) * f, up = Math.sin(Math.PI * f), cy = y + (deep - hop * up) * z, phi = (a0 + (a1 - a0) * (f + .06 * Math.sin(2 * Math.PI * f))) * Math.PI / 180;
      s.save(); s.beginPath(); s.rect(x - 90, y, 180, 60); s.clip(); s.globalAlpha = .3; body(s, true, x, cy, z, face, phi); s.restore();   // the part still under water
      s.save(); s.globalAlpha = .16 * up; s.fillStyle = "#053a55"; s.beginPath(); s.ellipse(x - 6 * face, y + 7 * z, 26 * z, 5 * z, 0, 0, 7); s.fill(); s.restore();   // his shadow   // 🖌 art
      s.save(); s.beginPath(); s.moveTo(x - 90, y - 120); s.lineTo(x + 90, y - 120); s.lineTo(x + 90, y); for (let i = 20; i >= -20; i--) s.lineTo(x + i * 4.5, y + Math.sin(i * .9 + f * 20) * .8); s.closePath(); s.clip(); body(s, false, x, cy, z, face, phi); s.restore();
    }
    const under = (s, x, y, z, ang, t, a) => { s.save(); s.translate(x, y); s.rotate(ang); s.scale(-z, z * .5 * (1 + .1 * Math.sin(t * 9))); s.globalAlpha = a; s.rotate(.35 + .07 * Math.sin(t * 9)); di.call(s, dark, -42, -33, 84, 66); s.restore(); };
    const curve = (Q, u) => { const n = Q.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, p = (j) => Q[Math.max(0, Math.min(n, j))], c = (k) => { const a = p(i - 1)[k], b = p(i)[k], d = p(i + 1)[k], e = p(i + 2)[k]; return .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; return [c(0), c(1)]; };
    const IN = [[838, 296], [806, 268], [780, 246], [752, 232]], OUT = [[655, 216], [634, 205], [628, 190], [645, 176], [676, 176], [712, 186], [760, 204], [840, 222]];
    function dolphin(s, T, z, ox, oy, was) {
      const at = (t0, ...a) => { if (was.p < t0 && T >= t0 && T - was.p < 1) splash(a[0] + ox, a[1] + oy, ...a.slice(2)); };
      const swim = (Q, t0, t1) => { const u = (T - t0) / (t1 - t0); if (u < 0 || u > 1) return; const a = curve(Q, u), b = curve(Q, Math.min(1, u + .02)), c = curve(Q, Math.max(0, u - .02)); under(s, a[0] + ox, a[1] + oy, z * .82, Math.atan2(b[1] - c[1], b[0] - c[0]), T, .34 * Math.min(1, u * 8, (1 - u) * 8)); };
      swim(IN, 0, 2.6); if (T > .9 && T < 2.1) leap(s, (T - .9) / 1.2, 796 + ox, 772 + ox, 250 + oy, z * .9, 1, 26, 0, 75, -75); at(1.05, 806, 250, z * .7, -1, false);
      if (T >= 2.6 && T < 4.5) leap(s, (T - 2.6) / 1.9, 712 + ox, 682 + ox, 222 + oy, z, 1, 6, 30, 112, -160); at(2.72, 748, 222, z, -1, true); at(3.72, 652, 222, z * .8, -1, false); at(3.95, 650, 222, z * 1.15, -1, true);
      swim(OUT, 4.3, 9.2); if (T > 6.5 && T < 7.7) leap(s, (T - 6.5) / 1.2, 668 + ox, 692 + ox, 184 + oy, z * .8, -1, 24, 0, 75, -75); at(6.7, 660, 184, z * .6, 1, false);
      was.p = T;
    }
    // the pair by the right field wall come round every 11 to 20 seconds; a small one far out past center jumps now and then
    const A = { p: 0 }, B = { p: 0 }; let t0 = 0, len = 13, f0 = 3, far = -1;
    return (s, t, dt) => {
      if (t - t0 > len) { t0 = t; len = rr(11, 20); A.p = B.p = 0; } const T = t - t0; if (T > .85) dolphin(s, T - .85, .8, 14, -26, B); dolphin(s, T, 1, 10, 2, A);
      if (t > f0) { const u = t - f0; if (u < 1.5) leap(s, u / 1.5, 452, 440, 83, .34, 1, 6, 24, 112, -160); if (far < .1 && u >= .1) splash(464, 83, .35, -1, true); if (far < 1.1 && u >= 1.1) splash(429, 83, .4, -1, true); far = u; if (u > 2) { f0 = t + rr(5, 14); far = -1; } }
      water(s, dt);
    };
  }
  function roughAct() {   // 🌊 Rough Seas: a painted wave, 8 pictures, blended from one to the next. [x, y at the foot of the wall or rock, size, seconds between, start]
    reset();
    const HIT = [[20, 268, .62, 5.2, 0.2], [44, 432, .8, 6.1, 3.0], [104, 512, 1.0, 5.6, 1.2], [176, 590, 1.1, 6.6, 4.4], [628, 178, .5, 4.9, 2.2], [672, 208, .62, 5.4, .6], [712, 246, .55, 6.2, 3.6], [724, 152, .5, 5.1, 1.7], [778, 176, .55, 6.4, 4.6], [776, 346, .7, 5.7, 2.6], [760, 468, .95, 5.3, 4.0], [688, 552, 1.05, 6.0, .9], [640, 606, 1.1, 6.8, 5.2]];
    return (s, t, dt) => { const pic = im.crash, FW = pic.width / 4, FH = pic.height / 2; for (let [x, y, z, ev, st] of HIT) { z *= 1.35; ev *= .62; const T = (t - st + ev * 9) % ev, D = 1.75; if (T > D) continue; const u = Math.pow(T / D, .85) * 7, a = Math.min(7, Math.floor(u)), f = u - a, w = 74 * z, h = w * FH / FW;
        const put = (k, al) => { if (k > 7) return; s.globalAlpha = al; di.call(s, pic, k % 4 * FW, (k >> 2) * FH, FW, FH, x - w / 2, y - h * .965, w, h); }; const end = T > D - .3 ? (D - T) / .3 : 1, beg = Math.min(1, T / .12);
        put(a, beg * end * (a >= 5 ? 1 - f * .5 : 1)); put(a + 1, beg * end * ss(.25, 1, f)); s.globalAlpha = 1; if (T > .45 && T < .95) for (let i = 0; i < 3; i++) P.push({ x: x + rr(-14, 14) * z, y: y - rr(24, 60) * z, vx: rr(-32, 32) * z, vy: -rr(5, 45) * z, y0: y + rr(-2, 4), r: rr(.35, .9) * z, t: 0 }); } water(s, dt);
      // the two buoys blink
      const bl = (x, y, c, on) => { if (on <= 0) return; const g = s.createRadialGradient(x, y, 0, x, y, 17); g.addColorStop(0, c.replace("A", .85 * on)); g.addColorStop(.3, c.replace("A", .3 * on)); g.addColorStop(1, c.replace("A", 0)); s.fillStyle = g; s.fillRect(x - 17, y - 17, 34, 34); }; const p = (q) => Math.max(0, Math.sin(q)) ** 6; bl(107, 67 + Math.sin(t * 1.25 + 2.7) * 1.2, "rgba(255,225,120,A)", p(t * 2.1)); bl(689, 69 + Math.sin(t * 1.25 + 17) * 1.2, "rgba(255,70,60,A)", p(t * 2.1 + 1.6)); };
  }
  function homerunAct() {   // 🚕 Modern Homerun: the painted cars, cut out and driven, and the train
    const Q = [[262, 134], [222, 137], [187, 145], [130, 163], [91, 174], [36, 212], [-34, 268]], L = []; let len = 0; for (let i = 0; i < Q.length; i++) { if (i) len += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); L.push(len); }
    const on = (d) => { d = Math.max(0, Math.min(len - .01, d)); let i = 1; while (L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1]); return [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * f, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * f]; };
    const CARS = [["taxi", 0, 0], ["blue", 62, 0], ["taxi", 140, 150], ["blue", 205, 300], ["blue", 268, 95]];
    return (s, t) => {
      for (const [k, x0, v] of [["over1", 20, 26], ["over2", 150, -31], ["over1", 215, 26], ["over2", 40, -31], ["over3", 120, 26]]) { const span = 270, x = ((x0 + v * t) % span + span) % span - 30, lane = v > 0 ? 119 : 115, i = im[k], w = 21, h = w * i.height / i.width; s.save(); s.translate(x, lane + x * .005); s.scale(v > 0 ? -1 : 1, 1); di.call(s, i, -w / 2, -h / 2, w, h); s.restore(); }
      for (const [k, d0, hue] of CARS.sort((a, b) => ((a[1] + 34 * t) % 330) - ((b[1] + 34 * t) % 330))) { const d = (d0 + 34 * t) % 330; if (d > len) continue; const [x, y] = on(d), z = .34 + .66 * ss(135, 212, y) + Math.max(0, y - 212) * .004, i = im[k], w = (k === "blue" ? 43 : 29 * 1.42) * z, h = w * i.height / i.width; s.save(); s.globalAlpha = Math.min(1, d / 20);
        const g = s.createRadialGradient(x - w * .62, y + h * .55, 0, x - w * .62, y + h * .55, w * .55); g.addColorStop(0, "rgba(255,240,190,.38)"); g.addColorStop(1, "rgba(255,240,190,0)"); s.fillStyle = g; s.beginPath(); s.ellipse(x - w * .62, y + h * .55, w * .55, w * .3, -.6, 0, 7); s.fill(); if (hue) s.filter = `hue-rotate(${hue}deg) saturate(.6)`; di.call(s, i, x - w / 2, y - h / 2, w, h); s.restore(); }
      // 🚇 the train rolls through, car after car
      const LP = 11, T = (t + 10.6) % LP; if (T < 6.2) { const o = T * 62 - 60, ux = .755 * .84, uy = 1 * .84, vx = 14, vy = 17.2; s.save(); for (let j = 16; j >= 1; j--) di.call(s, im.body, o * ux - vx * j, 350 + o * uy - vy * j, 50, 110); di.call(s, im.train, o * ux, 350 + o * uy, 50, 110); s.restore(); }
      // smoke from the stack, and neon that buzzes
      for (let i = 0; i < 9; i++) { const f = (t * .11 + i / 9) % 1; s.fillStyle = `rgba(150,160,185,${.2 * Math.sin(Math.PI * f)})`; s.beginPath(); s.ellipse(663 + f * 44 + Math.sin(i * 7 + t * .4) * 4, 27 - f * 22, 3 + f * 12, 2.4 + f * 6, 0, 0, 7); s.fill(); }
      const buzz = Math.sin(t * 3) > .93 || (t % 6.5 > 5.9 && Math.sin(t * 60) > 0); if (buzz) { s.fillStyle = "rgba(10,8,20,.55)"; s.beginPath(); [[136, 232], [211, 194], [223, 222], [149, 261]].forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.fill(); }
    };
  }
  function yardAct() {   // 🤼 Backyard Wrestling: three dives through three tables, then a breather
    reset();
    // half-size sheet cells: [x,y,w,h, anchor x, anchor y]   1 arms up, 2 crouch, 3 fly, 4 elbow, 5 man on table, 6 crash, 7 wreck, 8 chair
    const F = [0, [30, 10, 110, 170, 87, 168], [205, 45, 95, 135, 252, 166], [340, 40, 160, 95, 425, 93], [515, 45, 138, 95, 585, 95], [8, 238, 152, 122, 84, 330], [178, 222, 148, 140, 250, 332], [340, 252, 160, 102, 420, 332], [550, 196, 85, 172, 588, 362]];
    const D = [];
    const boom = (x, y, k) => { for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + rr(-1.25, 1.25), v = rr(18, 62) * k; P.push({ x: x + rr(-9, 9) * k, y: y - 7 * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v, y0: y + rr(-4, 7) * k, a: rr(0, 6), w: rr(-14, 14), l: rr(1.4, 4.4) * k, t: 0, c: Math.random() < .5 ? "#7a5230" : "#b98a58" }); } puff(x, y, k, 11, .5); };   // 🖌 art
    const puff = (x, y, k, n, a) => { for (let i = 0; i < n; i++) { const g = rr(0, 6.28); D.push({ x: x + Math.cos(g) * 8 * k, y: y - 4 * k + Math.sin(g) * 4 * k, vx: Math.cos(g) * rr(6, 18) * k, vy: Math.sin(g) * 5 * k - 5 * k, r: rr(4, 8) * k, t: 0, life: rr(.6, 1.1), a }); } };
    const spr = (s, pic, i, x, y, k, o = {}) => { const f = F[i]; s.save(); s.translate(x, y); if (o.flip) s.scale(-1, 1); if (o.rot) s.rotate(o.rot); s.scale(o.sx || 1, o.sy || 1); if (o.a !== undefined) s.globalAlpha = o.a; di.call(s, pic, f[0], f[1], f[2], f[3], (f[0] - f[4]) * k, (f[1] - f[5]) * k, f[2] * k, f[3] * k); s.restore(); };
    const shade = (s, x, y, w, a) => { s.fillStyle = `rgba(20,30,10,${a})`; s.beginPath(); s.ellipse(x, y, w, w * .34, 0, 0, 7); s.fill(); };
    // one dive. at = where his feet start, to = middle of the table on the ground, fly = when he takes off
    function dive(s, im, T, was, at, to, k, fly, move, pre) {
      const on = (t) => was < t && T >= t, L = fly + .85, W = L + .45, P2 = W + 4.2, E = P2 + 3.2, flip = to[0] < at[0]; if (T < 0 || T > E + .2) return;
      if (on(0)) puff(to[0], to[1], k / .28, 9, .75); if (on(L)) boom(to[0], to[1], k / .28); if (on(P2)) puff(to[0], to[1], k / .28, 14, .85); if (on(E)) puff(to[0], to[1], k / .28, 10, .8);
      if (T > .15 && T < L) { shade(s, to[0], to[1] - 3, 70 * k, .28); spr(s, im, 5, to[0], to[1] + (T > fly - .8 ? Math.sin(T * 34) * .25 : 0), k); }
      else if (T >= L && T < W) { const f = (T - L) / .45; shade(s, to[0], to[1] - 3, 74 * k, .3); spr(s, im, 6, to[0] + Math.sin(T * 70) * 1.1 * (1 - f), to[1] + 3 * k * 10 * ss(0, 1, f) * .3, k, { sx: 1 + .06 * (1 - f), sy: 1 - .14 * Math.sin(f * 3.1) }); }
      else if (T >= W && T < P2 + .12) { shade(s, to[0], to[1] - 2, 78 * k, .26); spr(s, im, 7, to[0], to[1], k, { sy: 1 + .012 * Math.sin(T * 3.4) }); }
      else if (T > P2 + .2 && T < E + .1) { const h = Math.abs(Math.sin((T - P2) * 5.2)) * 7 * k * 1.6; shade(s, to[0], to[1], 34 * k, .3); spr(s, im, 8, to[0], to[1] + 2 - h, k, { rot: Math.sin((T - P2) * 5.2) * .06 }); }
      if (T < fly) pre(T); else if (T < L) { const f = (T - fly) / .85, x = at[0] + (to[0] - at[0]) * f, y0 = at[1] - 22 * k * 4, y1 = to[1] - 15 * k * 4 * .8, y = y0 + (y1 - y0) * f - 4 * f * (1 - f) * 17 * (k / .28); shade(s, x, at[1] + (to[1] - at[1]) * f, 30 * k * (.6 + f * .6), .2 * f); spr(s, im, move, x, y, k * 1.04, { flip, rot: -.5 + 1.0 * f }); }
    }
    const stand = (s, im, at, k, fly, flip) => (T) => { if (T < .15) return; shade(s, at[0], at[1], 24 * k, .25); if (T < fly - .75) spr(s, im, 1, at[0], at[1] - Math.abs(Math.sin(T * 6)) * 2.2, k, { rot: Math.sin(T * 6) * .04 }); else { const f = (T - fly + .75) / .75; spr(s, im, 2, at[0], at[1], k, { flip, sy: 1 - .1 * Math.sin(Math.min(1, f * 1.3) * 3.1), sx: 1.02 }); } };
    let was = -1;
    return (s, t, dt) => { const a = im.pair1, b = im.pair2, LP = 40, T = t % LP; if (T < was) was = -1; const k = .34;
      dive(s, a, T - .6, was - .6, [34, 66], [121, 90], k, 2.7, 4, stand(s, a, [34, 66], k, 2.7));
      dive(s, a, T - 9.6, was - 9.6, [360, 60], [263, 90], k, 2.7, 3, stand(s, a, [360, 60], k, 2.7, true));
      dive(s, b, T - 18.2, was - 18.2, [687, 58], [634, 108], k, 2.7, 3, stand(s, b, [687, 58], k, 2.7, true));
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.y >= p.y0 && p.vy > 0) { p.vx = p.vy = p.w = 0; } else { p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; } if (p.t > 4.5) { P.splice(i, 1); continue; } s.save(); s.globalAlpha = Math.min(1, (4.5 - p.t) * 2); s.translate(p.x, p.y); s.rotate(p.a); s.fillStyle = p.c; s.fillRect(-p.l / 2, -.45, p.l, 1); s.restore(); }
      for (let i = D.length - 1; i >= 0; i--) { const d = D[i]; d.t += dt; const f = d.t / d.life; if (f >= 1) { D.splice(i, 1); continue; } d.x += d.vx * dt; d.y += d.vy * dt; const r = d.r * (.7 + f * .9), g = s.createRadialGradient(d.x, d.y, 0, d.x, d.y, r); g.addColorStop(0, `rgba(226,211,180,${d.a * (1 - f)})`); g.addColorStop(1, "rgba(226,211,180,0)"); s.fillStyle = g; s.beginPath(); s.arc(d.x, d.y, r, 0, 7); s.fill(); }
      was = T; };
  }
  function wildAct() {   // 🦌 Winter Wonderland Park: elk and a moose cross the snow behind the fence. wild.webp = two rows (elk, moose) of four steps of one walk
    const CW = 150, CH = 140;
    // everything they walk behind: the log fence, the red elevator and the two foul poles
    const HIDE = [[[27, 290], [56, 244], [133, 187], [236, 154], [289, 138], [468, 137], [555, 171], [598, 187], [631, 211], [663, 236], [663, 196], [675, 167], [684, 158], [752, 152], [761, 175], [759, 198], [769, 223], [768, 250], [800, 285], [800, 600], [27, 600]], [[21, 115], [32, 115], [32, 267], [27, 280], [21, 290]], [[713, 148], [725, 148], [725, 152], [713, 155]]];
    // the way across, left to right: down by the frozen creek, up along the fence, and out past the elevator
    const Q = [[-60, 192], [60, 184], [150, 166], [250, 149], [400, 141], [540, 148], [650, 160], [760, 168], [880, 176]], L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const at = (d) => { let i = 1; while (i < Q.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1]); return [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * f, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * f]; };
    // one trip each time: three elk going right, or the moose going left. [row, how far behind the first, size, up or down, step he starts on]
    const TRIPS = [{ go: 1, v: 13, who: [[0, 0, 1, 0, 0], [0, 52, .9, -3, 1.4], [0, 88, .96, 3, 2.7]] }, { go: -1, v: 11, who: [[1, 0, 1.12, 2, 0]] }]; let k = 0, d = 70, rest = 0;
    return (s, t, dt) => {
      if (rest > 0) { rest -= dt; return; } const T = TRIPS[k], end = L[L.length - 1]; d += T.v * dt; if (d > end + 100) { k = (k + 1) % TRIPS.length; d = 0; rest = rr(8, 25); return; }
      s.save(); s.beginPath(); s.rect(-80, 0, 1000, 360); for (const h of HIDE) { h.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); } s.clip("evenodd"); s.imageSmoothingQuality = "high";
      for (const [row, back, z0, dy, st] of T.who.slice().sort((a, b) => a[3] - b[3])) { const g = d - back; if (g < 0 || g > end) continue; const [x, y0] = at(T.go > 0 ? g : end - g), y = y0 + dy, z = z0 * (.17 + .1 * ss(138, 186, y)), f = Math.floor(g / (z * 34) + st) % 4;
        s.fillStyle = "rgba(60,80,120,.22)"; s.beginPath(); s.ellipse(x, y, 58 * z, 6 * z, 0, 0, 7); s.fill();   // 🖌 art
        s.save(); s.translate(x, y); s.scale(T.go * z, z); di.call(s, im.wild, f * CW, row * CH, CW, CH, -CW / 2, 1.5 - CH, CW, CH); s.restore();
        // his breath in the cold
        const b = (t * .42 + st * .3) % 1; if (b < .5) { const u = b * 2; s.fillStyle = `rgba(245,250,255,${.5 * (1 - u)})`; s.beginPath(); s.ellipse(x + T.go * (74 + u * 16) * z, y - (row ? 72 : 76) * z - u * 5 * z, (5 + u * 11) * z, (3 + u * 7) * z, 0, 0, 7); s.fill(); }   // 🖌 art
      }
      s.restore(); };
  }
  const ACTS = { ocean: oceanAct, rough: roughAct, homerun: homerunAct, yard: yardAct, wild: wildAct };
})();

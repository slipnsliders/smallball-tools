// ==UserScript==
// @name         SmallBall Skins (phone and iPad)
// @namespace    slipnsliders.smallball.skins
// @version      1.425.1
// @description  Shows the stadium skins you picked in the Club Kit (🏟 Skins) in SmallBall's game player. Goes with the phone or iPad Club Kit. Nothing is sent anywhere.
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

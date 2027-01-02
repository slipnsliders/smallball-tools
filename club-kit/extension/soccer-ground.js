// ⚽🏟 Modern training grounds for both soccer trainers, in the club's own colors and with its logo (Benton, Jan 2, 2027: "bring a modern training skin for DT and ST to soccer", "Add team logos and color like baseball").
// SmallBall draws one flat picture under the men (trainer.ground.painting). This swaps that one picture and puts it back when it is off: no man, ball or station moves.
// SmallBall's own lines, cones, wall and ball cannon are lifted off its picture and laid back in the same place. Runs in the page, before soccer-drills.js (that one paints its stations on top).
// Off: sbx-features.socground = false, or Trainer settings, Ground (sbx-soc-ground = "0"). Pictures: soccer-skins-art.js.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.__sbxSocGround) return;
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const wanted = () => { try { return JSON.parse(get("sbx-features") || "{}")?.socground !== false && !(JSON.parse(get("sbx-sport") || "{}")?.off || []).includes("socground"); } catch (_) { return true; } };
  const on = () => wanted() && get("sbx-soc-ground") !== "0";
  // where each picture sits, in the page's own pitch units, and how sharp it is painted
  const AREA = { st: { x: -52, y: 108, w: 716, h: 537 }, dt: { x: -190, y: -7, w: 1330, h: 748 } }, SMALL = Math.min(screen.width, screen.height) < 760, SHARP = SMALL ? { st: 1.4, dt: 1.1 } : { st: 2, dt: 1.6 };
  const VIEW = { x0: -48, x1: 642, y0: 112, y1: 640.7 };   // the Standard Trainer's view, a little wider than SmallBall's, so the clubhouse is in it
  const P = (x, y, z = 0) => { const n = (385 - y) / 385; return [474 + x * 8.6508 * n, 411 - (y * .6157 + z * 1.5) * 9.8974 * n]; };

  const art = {}, asked = {};
  document.addEventListener("sbx-ground-art", (e) => { try { const d = JSON.parse(e.detail), i = new Image(); i.onload = () => { art[d.k] = i; tick(); }; i.src = "data:image/jpeg;base64," + d.art; } catch (_) {} });
  const need = (k) => { if (art[k] || (asked[k] && Date.now() - asked[k] < 2e4)) return art[k]; asked[k] = Date.now(); document.dispatchEvent(new CustomEvent("sbx-ground-want", { detail: k })); };

  // ---- the club: its colors and letters from SmallBall's own badge, its logo from soccer-logos.js
  const rgb = (h) => { const c = document.createElement("canvas").getContext("2d"); if (!h) return [31, 143, 69]; c.fillStyle = h; const v = c.fillStyle; return v[0] === "#" ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : [31, 143, 69]; };
  const lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], css = (c) => `rgb(${c.map(Math.round)})`, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  function club(t) {
    const k = document.querySelector("#training .clubtop .crest, .clubtop .crest") || document.querySelector("#training .crest"), s = k?.style, a = rgb(s?.getPropertyValue("--a").trim()), b = rgb(s?.getPropertyValue("--b").trim());
    const pale = (c) => lum(c) > 205, M = pale(a) ? pale(b) ? [44, 62, 92] : b : a, m = Math.max(1, lum(M) / 105), main = M.map((v) => v / m), acc = [a, b, [255, 211, 77], [255, 255, 255]].find((c) => c !== M && lum(c) > 120 && far(c, main) > 110) || [255, 255, 255];
    return { name: String(t.club?.name || ""), ini: (k?.querySelector(":scope > span")?.textContent || "").trim().slice(0, 4), logo: k?.querySelector(".sbx-sl-img")?.src || "", main, acc };
  }
  const pics = new Map();   // logos, read once. One that can't be read falls back to the letters
  const logoOf = (u) => { if (!u) return null; if (!pics.has(u)) { pics.set(u, null); const i = new Image(); if (!/^data:/.test(u)) i.crossOrigin = "anonymous"; i.onload = () => { if (i.width) { pics.set(u, i); tick(); } }; i.src = u; } return pics.get(u); };

  // ---- painting
  const arc = (o) => { const p = [], q = (cx, cy, a) => { for (let i = 0; i <= 16; i++) { const u = a + Math.PI / 2 * i / 16; p.push(P(cx + Math.cos(u) * o.r, cy + Math.sin(u) * o.r)); } }; q(o.x - o.r, o.a + o.r, -Math.PI / 2); q(o.x - o.r, o.b - o.r, 0); q(o.r - o.x, o.b - o.r, Math.PI / 2); q(o.r - o.x, o.a + o.r, Math.PI); return p; };
  const IN = arc({ x: 56, a: -40, b: 51, r: 9.5 }), OUT = arc({ x: 59.5, a: -43.5, b: 54.5, r: 13 }), MID = arc({ x: 57.75, a: -41.75, b: 52.75, r: 11.25 });   // the running track
  const path = (x, ...ps) => { x.beginPath(); for (const p of ps) { p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); } };
  function paint(mode, src, at, L, lg) {
    const D = mode === "dt", B = AREA[mode], k = SHARP[mode], c = document.createElement("canvas"), M = css(L.main), A = css(L.acc); c.width = Math.round(B.w * k); c.height = Math.round(B.h * k);
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(art[mode], 0, 0, c.width, c.height); x.scale(k, k); x.translate(-B.x, -B.y);
    const tint = (p) => { x.save(); x.globalCompositeOperation = "multiply"; path(x, p); x.fillStyle = M; x.fill(); x.restore(); };
    const font = (px) => `800 ${px}px "Big Shoulders Display","Barlow Condensed","Arial Narrow",Arial,sans-serif`;
    const say = (t, X, Y, px, f, wide) => { x.letterSpacing = "1.2px"; do x.font = font(px); while (x.measureText(t).width > wide && --px > 7); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = f; x.fillText(t, X, Y); x.letterSpacing = "0px"; };
    const mark = (cx, cy, h, wide, grass) => { x.save(); x.translate(cx, cy); if (grass) x.scale(1, .78);
      if (lg) { const s = Math.min(h / lg.height, wide / lg.width), w = lg.width * s, t = lg.height * s; if (grass) x.globalAlpha = .5; x.drawImage(lg, -w / 2, -t / 2, w, t); if (grass) { x.globalCompositeOperation = "soft-light"; x.globalAlpha = .66; x.drawImage(lg, -w / 2, -t / 2, w, t); } }
      else if (L.ini) { let px = h * .8; do x.font = font(px); while (x.measureText(L.ini).width > wide * .92 && (px -= 2) > 8); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; if (grass) x.globalAlpha = .62; x.lineWidth = px * .14; x.strokeStyle = grass ? M : "rgba(0,0,0,.35)"; x.strokeText(L.ini, 0, 0); x.fillStyle = grass ? "#fff" : A; x.fillText(L.ini, 0, 0); } x.restore(); };
    // the low boards down both sides
    for (const e of D ? [-72.2, 72.2] : [-58.3, 17.8]) { const ys = Array.from({ length: 55 }, (_, i) => (D ? 63 : 45) - i * 2); tint([...ys.map((y) => P(e, y)), ...ys.reverse().map((y) => P(e, y, D ? 1.5 : 1.6))]); }
    const sign = (X, Y, w, h, r) => { x.fillStyle = M; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 1.7; x.stroke(); }, name = L.name.toUpperCase();
    if (!D) {
      tint([[95, 139.8], [565, 139.8], [565, 158.6], [95, 158.6]]); x.fillStyle = A; x.fillRect(95, 138.6, 470, 1.6); sign(299, 111, 62, 49, 4); mark(330, 135.5, 43, 54); say(name, 197, 149.8, 15, "#fff", 176); say("TRAINING GROUND", 463, 149.8, 15, "#fff", 176); mark(252, 533, 100, 118, 1);
    } else {
      sign(344, 6, 260, 68, 5); mark(385, 40, 58, 66); say(name, 510, 31, 29, "#fff", 166); say("PERFORMANCE CENTER", 510, 55, 14, A, 166); x.fillStyle = A; x.fillRect(48, 36.5, 296, 2.6); x.fillRect(604, 36.5, 296, 2.6);
      path(x, OUT, IN); x.fillStyle = M; x.fill("evenodd"); x.save(); path(x, OUT, IN); x.clip("evenodd"); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.12)"; x.fillRect(-70 + R() * 1090, 90 + R() * 650, 1.1, 1.1); } x.restore();
      x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 1.5; path(x, OUT); x.stroke(); path(x, IN); x.stroke(); x.lineWidth = .9; path(x, MID); x.stroke(); x.fillStyle = "#fff"; path(x, [P(-.2, -40), P(.2, -40), P(.2, -43.5), P(-.2, -43.5)]); x.fill(); mark(474, 263, 104, 150, 1);
    }
    gear(x, D, src, at, L); return c;
  }
  // SmallBall's lines and gear: everything on its picture that isn't grass (or, in the Deluxe Trainer, the red track)
  function gear(x, D, src, at, L) {
    const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height, o = document.createElement("canvas"); o.width = W; o.height = H; const y = o.getContext("2d", { willReadFrequently: true }); y.drawImage(src, 0, 0);
    const sx = at.w / W, sy = at.h / H;
    if (D) { y.save(); y.scale(1 / sx, 1 / sy); y.translate(-at.x, -at.y); y.globalCompositeOperation = "destination-out"; path(y, OUT, IN); y.fill("evenodd"); y.lineWidth = 9; path(y, OUT); y.stroke(); y.lineWidth = 3; path(y, IN); y.stroke(); y.restore(); }
    const im = y.getImageData(0, 0, W, H), d = im.data, G = [68, 148, 62];
    for (let j = 0, n = 0; j < H; j++) { const V = at.y + j * sy; for (let i = 0; i < W; i++, n += 4) {
      if (!d[n + 3]) continue; const r = d[n], g = d[n + 1], b = d[n + 2], hi = r > b ? r : b; let a = (hi - g + 52) / 44; if (a <= 0) { d[n + 3] = 0; continue; } if (a > 1) a = 1;
      if (!D && V < 152) a = 0;   // the black above the Standard Trainer's grass
      else if (hi < 175 && r >= g - 14 && g >= b && r - b < 110 && r - b > 8) a = 0;   // worn earth
      else if (D && hi < 70 && Math.abs(r - g) < 12 && V < 300 && V > 150 && at.x + i * sx < 870) a = 0;   // stray marks by the long kick
      if (D && a > .12 && r - b > 75 && r >= g - 6) a = 1;   // cones, discs, cannon: kept whole
      if (!a) { d[n + 3] = 0; continue; }
      let R = r, E = g, U = b; if (a < 1) { R = (r - (1 - a) * G[0]) / a; E = (g - (1 - a) * G[1]) / a; U = (b - (1 - a) * G[2]) / a; }
      if (!D && V < 178) { const c = R > 150 && E < 90 ? [L.main, R / 215] : U > 130 && R < 90 ? [L.acc, U / 185] : null; if (c) { R = c[0][0] * c[1]; E = c[0][1] * c[1]; U = c[0][2] * c[1]; } }   // the benches, in the club's colors
      d[n] = R; d[n + 1] = E; d[n + 2] = U; d[n + 3] = a * 255;
    } }
    y.putImageData(im, 0, 0); x.drawImage(o, at.x, at.y, at.w, at.h); o.width = o.height = 0;
  }

  // ---- in and out
  const centre = (g) => { const f = g.frame; if (g.look && g.look.zoom === 1) { g.look.x = (f.x0 + f.x1) / 2; g.look.y = (f.y0 + f.y1) / 2; } };
  let now = null;   // { g, mode, own, at, frame, paint, key }
  function off() { const n = now; now = null; if (!n) return; const g = n.g; if (g.painting === n.paint || g.painting?.__sbxOver === n.paint) { g.painting = n.own; g.paintAt = n.at; if (g.frame === VIEW) { g.frame = n.frame; centre(g); } } n.paint.width = n.paint.height = 0; }
  function fit(g) {   // true when our ground is under the men
    const t = window.trainer; if (!g || t?.ground !== g || !t.club || !g.painting || !g.paintAt) return false; if (!on()) { off(); return false; }
    const mode = document.getElementById("training")?.classList.contains("dtx") ? "dt" : "st", top = g.painting, p = top.__sbxOver || top, ours = now && now.g === g && p === now.paint; if (!need(mode)) { return false; }
    const own = ours ? now.own : p, at = ours ? now.at : g.paintAt, frame = ours ? now.frame : g.frame; if (!(own.naturalWidth || own.width) || !g.k) return false;
    const L = club(t), lg = logoOf(L.logo), key = [mode, L.name, L.ini, L.main, L.acc, lg ? L.logo.slice(-60) : ""].join("|"); if (ours && now.key === key) return true;
    let c; if (now && now.key === key && now.own === own && now.paint.width) c = now.paint; else { try { c = paint(mode, own, at, L, lg); } catch (e) { console.warn("[Club Kit] training ground:", e); return false; } if (now?.paint) now.paint.width = now.paint.height = 0; }
    now = { g, mode, own, at, frame, paint: c, key }; g.painting = c; g.paintAt = AREA[mode]; if (mode === "st") { g.frame = VIEW; centre(g); } return true;
  }
  const tick = () => { try { const g = window.trainer?.ground; if (g?.canvas?.isConnected) fit(g); else if (now) { now.paint.width = now.paint.height = 0; now = null; } } catch (_) {} };
  setInterval(() => { if (!document.hidden) tick(); }, 300);
  window.__sbxSocGround = { fit, get wanted() { return wanted(); }, get on() { return on(); }, get shown() { return now && now.mode; }, flip: () => { try { localStorage.setItem("sbx-soc-ground", on() ? "0" : "1"); } catch (_) {} tick(); } };
})();

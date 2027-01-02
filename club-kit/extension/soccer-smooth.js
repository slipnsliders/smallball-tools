// ✨⚽ Smoother men on SmallBall Soccer (soccer page only; off: sbx-features.socsmooth = false). Benton, Jan 2, 2027: "Soccer sprites feel more pixelated than baseball".
// Why: SmallBall draws soccer's men much bigger than baseball's from art the same size (each dot is about four times as large on a phone), and baseball's men already get a smoother finish from the kit (bigplayers.js).
// How: as SmallBall paints a man, his picture (never more than 29 x 32 dots) is swapped for the same one at four times the size: Scale2x twice for round edges, then baseball's
// finish (close shades blended, a soft light top left, a thin dark edge bottom right). Same place, size, pose and colors. Shadows are only softened. Goals and the ball are SmallBall's own.
// Each picture is made once, the first time it is needed, a few a frame at most; until then the man is drawn from SmallBall's own, softened. At most 300 are kept (about 12 MB).
// Nothing is sent and nothing on SmallBall is changed. This file must run BEFORE soccer-fx.js and soccer-skins.js: its drawImage has to be the innermost one.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSmooth) return;
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socsmooth !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socsmooth"); } catch (_) { return true; } };
  if (!wanted()) return;
  const CD = CanvasRenderingContext2D.prototype, di = CD.drawImage, MAX = 300, BIG = 36, BUDGET = 6;   // BUDGET: milliseconds a frame for making new ones
  let sheets = new WeakMap(), ids = 0, spent = 0, frame = 0, pad = null; const kept = new Map();
  const S = window.__sbxSmooth = { on: true, made: 0, drawn: 0, size: () => kept.size, reset() { kept.clear(); sheets = new WeakMap(); pad = null; } };   // reset: soccer-skins.js calls it after a graphics restart. The rest is for the tests

  // Scale2x: every dot becomes four, and a corner takes its neighbors' color where the two agree
  function twice(s, W, H) {
    const o = new Uint32Array(W * H * 4), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : s[y * W + x]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = s[y * W + x], a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1), i = (y * 2 * W + x) * 2;
      o[i] = c === a && c !== d && a !== b ? a : p; o[i + 1] = a === b && a !== c && b !== d ? b : p;
      o[i + W * 2] = d === c && d !== b && c !== a ? c : p; o[i + W * 2 + 1] = b === d && b !== a && d !== c ? d : p;
    }
    return o;
  }
  function finish(s, W, H) {
    const from = new Uint8ClampedArray(s.slice().buffer), to = new Uint8ClampedArray(s.buffer), solid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && from[(y * W + x) * 4 + 3] > 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4; if (!from[o + 3]) continue; let r = 0, g = 0, b = 0, n = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        if (!solid(x + i, y + j)) continue; const q = ((y + j) * W + x + i) * 4, R = from[q] - from[o], G = from[q + 1] - from[o + 1], B = from[q + 2] - from[o + 2];
        if (R * R + G * G + B * B > 3025) continue; const w = 1 / (1 + i * i + j * j); r += from[q] * w; g += from[q + 1] * w; b += from[q + 2] * w; n += w;
      }
      const lit = (solid(x, y - 3) ? 0 : 18) + (solid(x - 3, y) ? 0 : 12), edge = solid(x, y + 3) && solid(x + 3, y) ? 1 : 0.65, f = (v) => ((v / n + lit) * edge - 128) * 1.08 + 128;
      to[o] = f(r); to[o + 1] = f(g); to[o + 2] = f(b);
    }
    return to;
  }
  function make(sheet, x, y, w, h) {
    if (!pad) { pad = document.createElement("canvas"); pad.width = pad.height = BIG + 2; pad = pad.getContext("2d", { willReadFrequently: true }); }
    const W = w + 2, H = h + 2; pad.clearRect(0, 0, BIG + 2, BIG + 2); di.call(pad, sheet, x, y, w, h, 1, 1, w, h);
    const d = new Uint32Array(pad.getImageData(0, 0, W, H).data.buffer); let any = false;
    for (let i = 0; i < d.length; i++) { const on = d[i] >>> 24 >= 120; d[i] = on ? (d[i] | 0xff000000) >>> 0 : 0; any = any || on; }   // the art's see-through outline made a pale box around every dot: in or out, and the round edge does the softening
    if (!any) return null;   // a blank sheet (the graphics just restarted): don't remember that
    const c = document.createElement("canvas"); c.width = W * 4; c.height = H * 4; c.getContext("2d").putImageData(new ImageData(finish(twice(twice(d, W, H), W * 2, H * 2), W * 4, H * 4), W * 4, H * 4), 0, 0); S.made++; return c;
  }
  function man(sheet, x, y, w, h) {
    let id = sheets.get(sheet); if (!id) sheets.set(sheet, id = ++ids); const k = id + ":" + x + ":" + y; let c = kept.get(k);
    if (c) { kept.delete(k); kept.set(k, c); return c; }   // newest last, so the ones nobody uses go first
    const t = performance.now(); if (t - frame > 12) { frame = t; spent = 0; } if (spent > BUDGET) return null;
    c = make(sheet, x, y, w, h); spent += performance.now() - t; if (!c) return null;
    kept.set(k, c); if (kept.size > MAX) kept.delete(kept.keys().next().value); return c;
  }
  CD.drawImage = function (s, ...a) {
    // only SmallBall's own men and shadows: a small piece of a hidden sheet, going onto the match or the training field
    if (!S.on || a.length !== 8 || a[2] > BIG || a[3] > BIG || a[3] < 8 || (this.canvas.id !== "stage" && this.canvas.id !== "ground") || !(s instanceof HTMLCanvasElement) || s.isConnected || s.width < 512) return di.call(this, s, ...a);
    const was = this.imageSmoothingEnabled, q = this.imageSmoothingQuality, [x, y, w, h, X, Y, WW, HH] = a; this.imageSmoothingEnabled = true; this.imageSmoothingQuality = "high";
    try {
      const t = this.getTransform(), kx = WW / w, ky = HH / h, c = !t.c && Math.abs(t.a) * kx > 1.05 ? man(s, x, y, w, h) : null;   // t.c: a shadow, lying down. Smaller than its art: nothing to round
      if (c) { S.drawn++; di.call(this, c, X - kx, Y - ky, WW + 2 * kx, HH + 2 * ky); } else di.call(this, s, ...a);
    } finally { this.imageSmoothingEnabled = was; this.imageSmoothingQuality = q; }
  };
})();

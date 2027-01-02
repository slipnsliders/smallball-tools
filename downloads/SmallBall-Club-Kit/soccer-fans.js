// ⚽🎆 Goal fireworks and the supporters' sections for SmallBall Soccer (soccer page only; off: sbx-features.socfans = false). Benton, Jan 2, 2027: "Fire works for goals and hooligan sections would be great next".
// Fireworks go off over the far stand and in the sky beside the scoreboard, in the scoring club's colors, and are a pure function of the match clock, so pause, the slider and a live match just work.
// The home club's loud end is on the left and the visitors' on the right: shirts in club colors (done in soccer-skins.js, it reads window.__sbxFans), flags, flares with colored smoke, and a banner with the club's name.
// Everything is painted on the picture, under the men and the ball. Needs a pitch skin: SmallBall's own pitch has no crowd to dress.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxFans) return;
  const KEY = "sbx-soc-fans", O = { fire: true, fans: true }, $ = (id) => document.getElementById(id), OX = 284, PW = 951;
  const F = window.__sbxFans = { on: 0, col: new Float32Array(12), jump: [0, 0], flash: [1, 1, 1, 0], ends: null, far: null };
  try { Object.assign(O, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (_) {} };
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socfans !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socfans"); } catch (_) { return true; } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // where the left section is in each picture (1519 x 651): the end stand's four corners, clockwise from the back, then a block of the far stand (x0, x1, y0, y1). The right one is the mirror.
  const WHERE = {
    beach: [[181, 190, 277, 209, 204, 558, 103, 532], [372, 500, 104, 180]], street: [[201, 199, 273, 220, 209, 535, 118, 509], [372, 500, 122, 185]],
    night: [[129, 197, 286, 251, 248, 501, 53, 440], [372, 520, 118, 176]], old: [[187, 194, 275, 228, 194, 588, 84, 551], [380, 505, 108, 174]],
    south: [[137, 190, 289, 243, 251, 516, 46, 456], [372, 520, 72, 172]], verde: [[196, 204, 275, 232, 194, 588, 94, 557], [366, 490, 124, 176]] };
  const C = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const rng = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const hex = (c) => { const m = /^#(..)(..)(..)$/.exec(c); return m ? m.slice(1).map((v) => parseInt(v, 16)) : (String(c).match(/\d+/g) || [200, 200, 200]).slice(0, 3).map(Number); };
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, lum = (c) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let K = [[[215, 25, 45], [255, 255, 255]], [[29, 79, 184], [255, 255, 255]]], kitOf = "";
  function kits() {
    const s = ["hnc", "vnc"].map((id) => $(id)?.style.background || ""), k = s.join("|"); if (k === kitOf) return; kitOf = k;
    K = s.map((v, i) => { const c = (v.match(/#[0-9a-f]{6}|rgba?\([^)]*\)/gi) || []).map(hex), a = c[0] || K[i][0]; let b = c[c.length - 1] || [255, 255, 255]; if (gap(a, b) < 70) b = lum(a) > 0.6 ? [28, 32, 48] : [255, 255, 255]; return [a, b]; });
    F.col.set([...K[0][0], ...K[0][1], ...K[1][0], ...K[1][1]].map((v) => v / 255)); puffs.clear();
  }
  const puffs = new Map();   // a soft round cloud in any color, made once
  function puff(c) { const k = c.join(); let p = puffs.get(k); if (p) return p; p = document.createElement("canvas"); p.width = p.height = 64; const g = p.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, css(c, 1)); r.addColorStop(0.45, css(c, 0.55)); r.addColorStop(1, css(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); puffs.set(k, p); return p; }
  const dot = (g, c, x, y, r, a) => { if (a <= 0.004 || r <= 0) return; g.globalAlpha = a; g.drawImage(puff(c), x - r, y - r, r * 2, r * 2); };

  // ── 🎆 the show after a goal ── x and y in the pitch's own units, the sky is above 0. High ones go off beside the scoreboard, low ones over the far stand. A quiet spell while the corner flag close-up plays, then a finale.
  const shows = new Map();
  function show(goal) {
    const id = goal.t + "/" + goal.home; let s = shows.get(id); if (s) return s;
    const r = rng(Math.round(goal.t) * 13 + 7); r(); r(); s = []; const add = (t, high, big = 1) => { const left = s.length % 4 < 2; s.push({ t, x: high ? (left ? -250 + 215 * r() : 985 + 215 * r()) : 70 + 810 * r(), y: high ? -150 + 62 * r() : 4 + 44 * r(), R: (high ? 64 + 24 * r() : 44 + 16 * r()) * big, c: Math.floor(r() * 3), ring: r() < 0.25, seed: Math.floor(r() * 1e6) + 3, n: high ? 64 : 48 }); };
    for (const [t, h] of [[0.5, 1], [0.75, 0], [0.95, 1], [1.2, 0], [1.5, 1], [2.1, 1], [2.8, 1], [3.5, 1], [4.2, 1], [4.9, 1], [5.6, 1]]) add(t, h);
    for (let i = 0; i < 12; i++) add(6.5 + i * 0.19, i % 2, 1.12);
    shows.set(id, s); return s;
  }
  const END = 10.5, GOLD = [255, 205, 84];
  function burst(g, b, u, kit) {
    if (u < -0.55 || u > 1.9) return; const col = [kit[0], kit[1], GOLD][b.c], dark = lum(col) < 0.25 ? col.map((v) => C(v * 1.3 + 50, 0, 255)) : col;
    if (u < 0) { const k = 1 + u / 0.55, y0 = b.y > 0 ? 118 : 60, y = y0 + (b.y - y0) * (1 - (1 - k) * (1 - k)), x = b.x - (1 - k) * 8; g.globalAlpha = 0.85; g.strokeStyle = css(GOLD); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - 1.2, y + 15); g.lineTo(x, y); g.stroke(); dot(g, [255, 244, 210], x, y, 4, 0.9); return; }
    const fade = C((1.9 - u) / 1.1), r = rng(b.seed); dot(g, dark, b.x, b.y, b.R * 1.15, 0.42 * Math.exp(-u * 3.2)); dot(g, [255, 250, 230], b.x, b.y, b.R * 0.4, 0.95 * Math.exp(-u * 9));
    const at = (a, v, q) => { const d = b.R * v * (1 - Math.exp(-3.1 * q)); return [b.x + Math.cos(a) * d, b.y + Math.sin(a) * d + 13 * q * q]; }, L = [[], []];
    for (let i = 0; i < b.n; i++) { const a = (i + r() * 0.6) / b.n * TAU, v = b.ring ? 0.92 + 0.08 * r() : Math.sqrt(0.08 + 0.92 * r()), tw = r(); if (u > 1.25 && Math.sin(u * 16 + tw * 40) < -0.2) continue; L[i % 5 === 0 ? 1 : 0].push([at(a, v, Math.max(0, u - 0.2 - 0.1 * tw)), at(a, v, u)]); }
    // a colored tail with a pale middle, so it shows on a night sky and on a blue one
    L.forEach((set, q) => { for (const [w, c, a] of [[3, q ? GOLD : dark, 0.85], [1.1, [255, 252, 236], 0.9]]) { g.globalAlpha = a * fade; g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); for (const [p, e] of set) { g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); } g.stroke(); } });
  }
  let live = null;   // the goal being cheered and how long ago it was, in match seconds
  function look() { live = null; const s = window.soccer; if (!s?.goals || !(s.time > 0)) return; for (const g of s.goals) if (s.time >= g.t && s.time < g.t + END * 1000) live = { g, s: (s.time - g.t) / 1000, side: g.home ? 0 : 1 }; }
  function fire(g) { g.save(); g.lineCap = "round"; for (const b of show(live.g)) burst(g, b, live.s - b.t, K[live.side]); g.restore(); }

  // ── the sky beside the scoreboard: a canvas in the full-page picture, behind everything on the page ──
  let sky = null, drew = false, last = 0;
  function heavens(n) {
    const back = $("sbx-pitchpage"), go = back && live && O.fire && !calm.matches;
    if (!go) { if (drew && sky) { sky.width = sky.width; drew = false; } return; }
    if (n - last < 28) return; last = n;
    if (!sky) { sky = document.createElement("canvas"); sky.id = "sbx-fansky"; } if (sky.parentNode !== back) back.append(sky);
    const f = $("stage").parentNode.getBoundingClientRect(), k = f.width / PW, q = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(1519 * k * q), h = Math.round(300 * k * q); if (!w) return;
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
    sky.style.cssText = `position:absolute;left:${f.left + scrollX - OX * k}px;top:${f.top + scrollY - 300 * k}px;width:${1519 * k}px;height:${300 * k}px`;
    const g = sky.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k * q, 0, 0, k * q, OX * k * q, 300 * k * q); fire(g); drew = true;
  }

  // ── 🚩 the sections ──
  const at = (e, u, v) => { const a = [e[0] + (e[2] - e[0]) * u, e[1] + (e[3] - e[1]) * u], b = [e[6] + (e[4] - e[6]) * u, e[7] + (e[5] - e[7]) * u]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
  const FLAGS = [[0.3, 0.16, 1.2, 0], [0.72, 0.3, 1, 1], [0.25, 0.46, 1.6, 2], [0.7, 0.62, 1.15, 3], [0.3, 0.8, 1.45, 1]], FARF = [[0.2, 0.75, 0.9, 3], [0.62, 0.6, 1.2, 0]];
  function flag(g, x, y, d, size, kind, t, kit, wild) {   // d: -1 = blows to the left. kind: halves, stripes, diagonal, disc
    const lean = d * 0.16 + Math.sin(t * (1.7 + wild * 1.6) + x) * (0.16 + wild * 0.2), L = 27 * size, tx = x + Math.sin(lean) * L, ty = y - Math.cos(lean) * L, W = 25 * size, H = 15 * size, N = 8;
    g.globalAlpha = 1; g.strokeStyle = "#3a3024"; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
    for (let i = 0; i < N; i++) {
      const u = i / N, v = (i + 1) / N, wv = (q) => Math.sin(q * 5.2 - t * 6.5 + x) * 2.6 * size * q, x0 = tx + d * W * u, x1 = tx + d * W * v + d * 0.35, y0 = ty + wv(u) + u * 2, y1 = ty + wv(v) + v * 2, sh = 1 + 0.16 * Math.cos(u * 5.2 - t * 6.5 + x);
      const cell = (a, b, c) => { g.fillStyle = css(c.map((q) => C(q * sh, 0, 255))); g.beginPath(); g.moveTo(x0, y0 + H * a); g.lineTo(x1, y1 + H * a); g.lineTo(x1, y1 + H * b); g.lineTo(x0, y0 + H * b); g.fill(); };
      if (kind === 0) { cell(0, 0.5, kit[0]); cell(0.5, 1, kit[1]); } else if (kind === 1) for (let s = 0; s < 5; s++) cell(s / 5, (s + 1) / 5 + 0.01, kit[s % 2]);
      else if (kind === 2) { cell(0, 1, kit[0]); cell(C(u * 0.8 - 0.05), C(u * 0.8 + 0.28), kit[1]); } else { cell(0, 1, kit[0]); const q = Math.abs(u + 0.06 - 0.5) * 3.2; if (q < 1) { const e = Math.sqrt(1 - q * q) * 0.32; cell(0.5 - e, 0.5 + e, kit[1]); } }
    }
  }
  function flare(g, x, y, d, t, a, kit) {   // a light held up in the crowd, and smoke in the club's color that drifts up and away from the pitch
    const c = lum(kit[0]) > 0.85 && lum(kit[1]) < 0.85 ? kit[1] : kit[0], N = 11;
    for (let i = 0; i < N; i++) { const q = (t * 0.17 + i / N) % 1, s = Math.floor(t * 0.17 + i / N) * 7 + i; dot(g, c, x + d * q * (16 + (s * 37 % 23)) + Math.sin(s + q * 4) * 5, y - 7 - q * 62, 5 + q * 21, a * 0.5 * C(q * 7) * (1 - q)); }
    const fl = 0.85 + 0.15 * Math.sin(t * 7 + x); dot(g, [255, 96, 48], x, y - 7, 17, a * 0.6 * fl); dot(g, [255, 236, 190], x, y - 7, 5.5, a);
  }
  const names = ["", ""]; let clothes = [null, null];
  function cloth(i) {   // the club's name on a banner along the wall, made once
    const n = ($(i ? "vn" : "hn")?.textContent || "").trim().toUpperCase(), k = n + K[i].join(); if (names[i] === k) return clothes[i]; names[i] = k; if (!n) return clothes[i] = null;
    const c = document.createElement("canvas"); c.width = 560; c.height = 44; const g = c.getContext("2d"), [a, b] = K[i]; g.fillStyle = css(a); g.fillRect(0, 0, 560, 44); g.fillStyle = css(b); g.fillRect(0, 0, 560, 4); g.fillRect(0, 40, 560, 4);
    g.font = "900 34px Arial Black,Arial,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(n).width; g.save(); g.translate(280, 23); g.scale(Math.min(1, 520 / w), 1); g.fillText(n, 0, 0); g.restore(); return clothes[i] = c;
  }
  function crowd(g, t) {
    const sm = window.soccer?.time || 0;
    for (const i of [0, 1]) {
      const X = (x) => (i ? 1516 - x : x) - OX, d = i ? 1 : -1, mine = live && live.side === i, sad = live && !mine, wild = mine ? C(live.s * 3) * C((END - live.s) / 2) : 0, c = cloth(i), b = F.far;
      if (c) g.drawImage(c, i ? X(b[0] + 142) : X(b[0]), 180, 142, 13);
      // flares: three for a goal, and one now and then just because
      const quiet = (sm / 1000 + 19 * i) % 46, one = quiet < 13 ? C(quiet) * C((13 - quiet) / 2) : 0, lit = [[0.45, 0.3, Math.max(one, wild)], [0.55, 0.55, wild], [0.4, 0.74, wild]];
      const all = [...FLAGS.map((f) => [...at(F.ends, f[0], f[1]), f[2], f[3]]), ...FARF.map((f) => [b[0] + (b[1] - b[0]) * f[0], b[2] + (b[3] - b[2]) * f[1], f[2], f[3]])];
      for (const [u, v, a] of lit) if (a > 0) { const p = at(F.ends, u, v); flare(g, X(p[0]), p[1], d, t, a, K[i]); }
      if (wild) flare(g, X(b[0] + 62), b[3] - 6, d, t + 3, wild, K[i]);
      for (const [x, y, s, k] of all) flag(g, X(x), y + (sad ? 6 : 0), d, s * (sad ? 0.8 : 1), k, calm.matches ? 1 : t, K[i], wild);
    }
  }
  const t0 = performance.now();
  (window.__sbxPitchUnder ||= []).push((g) => {
    const skin = window.__sbxPitchSkin?.(), w = WHERE[skin], n = performance.now(); F.on = 0; F.flash[3] = 0; F.jump[0] = F.jump[1] = 0;
    if (!w || !wanted()) { live = null; heavens(n); return; }
    kits(); look(); F.ends = w[0]; F.far = w[1];
    if (O.fans) { F.on = 1; if (!calm.matches) for (const i of [0, 1]) F.jump[i] = live ? (live.side === i ? 1 : 0.06) : 0.34; crowd(g, (n - t0) / 1000); }
    if (O.fire && live && !calm.matches) {
      let a = 0, c = K[live.side][0]; for (const b of show(live.g)) { const u = live.s - b.t; if (u > 0 && u < 1.2) a += 0.16 * C(u * 9) * Math.exp(-u * 3.4); } F.flash = [0.35 + c[0] / 390, 0.35 + c[1] / 390, 0.3 + c[2] / 390, Math.min(0.24, a)];
      g.globalAlpha = 1; g.beginPath(); g.rect(-OX, 0, 1519, 178); g.clip(); fire(g);
    }
    heavens(n);
  });

  // two small switches beside the other soccer buttons
  let B = null;
  function button() {
    const slot = $("sbx-sc-slot"); if (!slot) return; if (!wanted()) { B?.forEach((b) => b.remove()); return; }
    if (!B) B = [["fire", "Fireworks", "Fireworks after a goal, in the scoring club's colors"], ["fans", "Fan sections", "The loud end for each club: colors, flags, flares and a banner"]].map(([k, n, tip]) => { const b = document.createElement("button"); b.type = "button"; b.id = "sbx-fans-" + k; b.textContent = n; b.title = tip; b.k = k; b.onclick = () => { O[k] = !O[k]; keep(); button(); }; return b; });
    for (const b of B) { b.setAttribute("aria-pressed", String(!!O[b.k])); const off = !window.__sbxPitchSkin?.(); if (b.hidden !== off) { b.hidden = off; b.style.display = off ? "none" : ""; } if (b.parentNode !== slot) slot.append(b); }
  }
  setInterval(button, 700);
})();

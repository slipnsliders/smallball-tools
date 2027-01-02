// SmallBall Club Kit: 🎆 Home run fireworks (Benton, Dec 29: "home run fireworks? Top of the fence for each park?").
// The ball clears the fence, and fireworks go up from the top of the wall right where it left. The home club gets the show, in its
// own colors: a few bursts, or the whole fence for a grand slam or a walk-off. A visitor's homer gets one sad little puff.
//
// The launch line is SmallBall's own: the top of the park's fence (park.top) put through SmallBall's own view, so every park brings
// its own wall. Two parks have walls drawn somewhere else in the picture (FIX). Everything is painted only ABOVE that line, so the
// sparks fall behind the wall and never cover a man on the field. Presses go straight through it.
// No spoilers: whether a ball is a homer is read only once the ball is past the fence on YOUR screen, and only for a ball the kit saw in
// flight: opening a game late, skipping ahead or catching up to live shows nothing.
//
// Runs in the page (MAIN world) on /training?watch=<id> only, never in a frame and never On Air. It draws only while a show is up.
// Phones and iPads get a lighter show: fewer sparks, no glow, no sound, half the frames.
// Switch: kit.js puts data-sbx-hrfw="1" on <html> while ⚙ "hrfw" is on and the pop-up settings (😤 Grumpy, 🔕) allow it.
(() => {
  if (window.top !== window || window.__sbxFw) return; window.__sbxFw = { busy: () => false };
  const Q = new URLSearchParams(location.search);
  if (!/^\d+$/.test(Q.get("watch") || "") || ["embed", "stream", "sbch", "sbxrecap", "sbxrecapf", "sbxrecapq", "sbxrecapv", "sbxcu"].some((k) => Q.has(k))) return;
  const de = () => document.documentElement, num = (v) => Number(v) || 0, ID = "sbx-hrfw";
  const onAir = () => { try { if (sessionStorage.getItem("sbx-onair-tab") === "1") return true; } catch (_) {} return de().classList.contains("sbx-onair"); };
  const allowed = () => de().dataset.sbxHrfw === "1" && !onAir() && !document.hidden && !matchMedia("(prefers-reduced-motion:reduce)").matches;
  const LITE = matchMedia("(hover:none) and (pointer:coarse)").matches || Math.min(screen.width, screen.height) < 500;
  const W = 1160, H = 730, JUMP = 6000;   // the field in SmallBall's units; JUMP = more game time than this between two looks is a skip, not watching

  // ---------- the top of the wall ----------
  // Ocean Park and Jurassic Park: SmallBall's fence isn't where the wall is drawn, so these were traced on the picture
  const FIX = { 12: [[140, 282], [150, 231], [282, 195], [365, 148], [715, 146], [864, 247], [995, 349]], 11: [[150, 420], [240, 400], [285, 290], [330, 208], [905, 208], [950, 360], [1000, 405]] };
  let line = [];
  function wall(e, v) {
    const id = e.park.metrics && e.park.metrics.spec && e.park.metrics.spec.id; if (FIX[id]) return void (line = FIX[id]);
    const L = []; for (const s of e.park.top.segs) { const a = v.project(s.x0, s.y0, s.height), b = v.project(s.x1, s.y1, s.height); L.push([a.x, a.y], [b.x, b.y]); }
    line = L.sort((a, b) => a[0] - b[0]);
  }
  const yAt = (x) => { if (x <= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return b[0] - a[0] < 0.5 ? Math.min(a[1], b[1]) : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return line[line.length - 1][1]; };
  // where the ball crossed the fence, or null while it's still inside. far = it's gone for sure, so only its direction counts
  function exit(e, v, b, far) {
    if (!b || b.y <= 0) return null;
    for (const s of e.park.top.segs) { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, D = b.x * dy - b.y * dx; if (!D) continue; const t = (s.x0 * dy - s.y0 * dx) / D, u = Math.abs(dx) > Math.abs(dy) ? (b.x * t - s.x0) / dx : (b.y * t - s.y0) / dy; if (t > 0 && u >= 0 && u <= 1) return t <= 1 || far ? v.project(b.x * t, b.y * t, s.height).x : null; }
    return null;
  }

  // ---------- the club's colors, as bright as fireworks (a grey or black uniform burns white). The numbers are SmallBall's own, see dugout.js ----------
  const hsv = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return `rgb(${f(5)},${f(3)},${f(1)})`; };
  const WHITE = "#ffffff", GOLD = "#ffc93d", CREAM = "#fff3c4";   // 🖌 art
  const colors = (k) => { const us = num(k.uni) >> 6 & 3, hs = num(k.hat) >> 4 & 15, a = us ? hsv((k.uni & 7) / 7 % 1, 0.45 + us * 0.15, 1) : WHITE, b = hs > 3 ? hsv((k.hat & 15) / 15 % 1, Math.max(0.6, hs / 15 * 0.9), 1) : GOLD; return [a, b === a ? GOLD : b, us ? CREAM : GOLD]; };

  // ---------- the show, in field units and seconds ----------
  let P = [], R = [], S = [], F = [], T = 0, end = 0, flash = -9, seed = 11;   // sparks, rockets waiting, fountains, flashes; the show's clock
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, r = (a, b) => a + (b - a) * rnd(), DENSE = LITE ? 0.5 : 1;
  const shell = (t, x, o) => R.push({ t: T + t, x, ...o });
  function burst(x, y, o) {
    const n = Math.round(o.r * 1.1 * DENSE); boom(o.r);
    if (!LITE && T - flash > 0.4) { flash = T; F.push({ x, y, t: 0, c: o.c, r: o.r }); }   // at most two soft flashes a second, for people who can't take more
    const ring = (n, sp, c, life, w) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(-0.05, 0.05), v = sp * r(0.86, 1.06); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: life * r(0.8, 1.1), t: 0, drag: 2.3, g: w ? 26 : 20, tr: [], w, tw: rnd() < 0.3 }); } };
    if (o.willow) { ring(n, o.r * 2.5, o.c, 2.6, 1); ring(n, o.r * 1.9, o.c, 2.5, 1); ring(n >> 1, o.r * 1.2, CREAM, 2.2, 1); return; }
    ring(n, o.r * 2.6, o.c, 1.7); ring(Math.round(n * 0.8), o.r * 2.05, o.c, 1.6); ring(Math.round(n * 0.7), o.r * 1.45, o.c2, 1.5); ring(Math.round(n * 0.4), o.r * 0.8, o.c2, 1.3); ring(8, o.r * 0.35, WHITE, 0.9);
  }
  // SmallBall's big scoreboard hangs over center field (unless ⚾ Baseball only moved it): a show that would be hidden behind it goes up beside it
  function board() { const st = document.getElementById("stage"), sb = st && st.closest(".stage-wrap").querySelector(".sb"); if (!sb) return null; const a = Element.prototype.getBoundingClientRect.call(st), q = sb.getBoundingClientRect(), k = W / a.width; return q.width && q.height && getComputedStyle(sb).visibility !== "hidden" ? [(q.left - a.left) * k - 45, (q.right - a.left) * k + 45] : null; }
  function plan(kind, x, C) {
    const L = line[0][0] + 14, Z = line[line.length - 1][0] - 14, B = kind === "all" ? null : board(), at = (q, i) => { if (B && q > B[0] && q < B[1]) q = i % 2 ? (q - B[0] < B[1] - q ? B[1] + 25 : B[0] - 25) : q - B[0] < B[1] - q ? B[0] : B[1]; return Math.max(L, Math.min(Z, q)); }; T = 0; flash = -9; P = []; R = []; S = []; F = [];
    if (kind === "puff") return shell(0.35, at(x, 0), { puff: 1, up: 74, fuse: 1.05 });
    if (kind === "few") return [[0, 0, 78], [0.4, -95, 62], [0.75, 78, 66], [1.35, -20, 70]].forEach(([t, d, s], i) => shell(t, at(x + d, i), { up: s + 24, fuse: 0.5, r: s, c: C[i % 2], c2: i % 2 ? C[0] : C[2] }));
    x = at(x, 0);   // the whole fence: starts where the ball left, runs both ways to the poles, then everything at once
    shell(0, x, { up: 95, fuse: 0.5, r: 92, c: C[0], c2: C[2] });
    for (let i = 1; i <= 6; i++) for (const d of [-1, 1]) { const q = d < 0 ? x + (L - x) * i / 6 : x + (Z - x) * i / 6; if (!LITE || i % 2) S.push({ t: 0.25 + i * 0.24, x: q, end: 6.6, c: i % 2 ? C[0] : GOLD }); shell(0.35 + i * 0.3, q, { up: r(66, 100), fuse: 0.5, r: r(62, 80), c: C[i % 3], c2: C[(i + 1) % 3] }); }
    for (let i = 0; i < 9; i++) shell(2.9 + i * 0.17, L + (Z - L) * ((i * 5) % 9 + 0.5) / 9, { up: r(60, 105), fuse: 0.45, r: r(60, 80), c: [C[0], GOLD, C[1]][i % 3], c2: WHITE });
    [0, 0.5, 1, 0.25, 0.75].forEach((f, i) => shell(4.7 + (i > 2 ? 0.3 : 0), L + 40 + (Z - L - 80) * f, { up: 105, fuse: 0.55, r: 105, c: i % 2 ? C[0] : GOLD, c2: WHITE, willow: 1 }));
  }
  function step(dt) {
    T += dt;
    for (let i = R.length - 1; i >= 0; i--) if (R[i].t <= T) { const q = R.splice(i, 1)[0], y = yAt(q.x) + 3; whistle(q.puff); P.push({ rocket: q, x: q.x, y, y0: y, t: 0, life: q.fuse, tr: [] }); }
    for (const s of S) if (T >= s.t && T < s.end) { const y = yAt(s.x), k = Math.min(1, (s.end - T) / 0.6); for (let j = LITE ? 3 : 5; j; j--) P.push({ x: s.x, y: y + 2, vx: r(-22, 22), vy: -r(85, 150) * k, c: rnd() < 0.35 ? WHITE : s.c, life: r(0.35, 0.7), t: 0, g: 130, drag: 0.3, tr: [], sm: 1 }); }
    const gone = [];
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i], f = (p.t += dt) / p.life; if (f >= 1) { P.splice(i, 1); if (p.rocket) gone.push(p); continue; }
      if (p.smoke) { p.x += p.vx * dt; p.y += p.vy * dt; continue; }
      p.tr.push([p.x, p.y]); if (p.tr.length > (p.w ? 11 : p.sm ? 2 : p.rocket ? 7 : 5) * (LITE ? 0.6 : 1)) p.tr.shift();
      if (p.rocket) { const q = p.rocket, u = q.puff ? f * (1.25 - 0.25 * f) : 1 - (1 - f) ** 2; p.x = q.x + Math.sin(p.t * (q.puff ? 17 : 9)) * (q.puff ? 4 : 1); p.y = p.y0 - Math.max(16, Math.min(q.up, p.y0 - (q.puff ? 30 : 34))) * u; continue; }
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (const p of gone) {
      if (!p.rocket.puff) { burst(p.x, p.y, p.rocket); continue; } pfft();
      for (let j = 0; j < 14; j++) P.push({ smoke: 1, x: p.x + r(-9, 9), y: p.y + r(-6, 6), vx: r(-9, 9), vy: r(-9, -1), t: 0, life: r(1.7, 2.6), R: r(6, 10) });
      for (let j = 0; j < 5; j++) P.push({ x: p.x, y: p.y, vx: r(-20, 20), vy: r(-14, 4), c: "#c9a86a", life: r(0.7, 1.1), t: 0, g: 45, drag: 1, tr: [], sm: 1 });   // 🖌 art
    }
    F = F.filter((f) => (f.t += dt) < 0.35);
  }

  // ---------- on the screen: two see-through sheets right on top of the park, under SmallBall's own words and the kit's ----------
  let box = null, cv = null, gl = null, g = null, G = null;
  function mount() {
    const st = document.getElementById("stage"), wrap = st && st.closest(".stage-wrap"); if (!wrap) return false;
    if (!box) {
      box = document.createElement("div"); box.id = ID; box.setAttribute("aria-hidden", "true"); box.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
      const mk = (w, h, css) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.style.cssText = "position:absolute;max-width:none;pointer-events:none;background:none;border:0;" + css; box.appendChild(c); return c; };
      if (!LITE) { gl = mk(W / 2, H / 2, "mix-blend-mode:screen"); G = gl.getContext("2d"); } cv = mk(W, H, "image-rendering:pixelated"); g = cv.getContext("2d");
    }
    if (st.nextSibling !== box) st.after(box); place(); return true;
  }
  function place() {   // exactly over SmallBall's picture, also where the kit makes it bigger (phones, full screen)
    const st = document.getElementById("stage"), wrap = st && st.closest(".stage-wrap"); if (!wrap || !box) return;
    const w = wrap.getBoundingClientRect(), q = Element.prototype.getBoundingClientRect.call(st), k = w.width / (wrap.offsetWidth || w.width) || 1;
    for (const c of [gl, cv]) if (c) Object.assign(c.style, { left: (q.left - w.left) / k - wrap.clientLeft + "px", top: (q.top - w.top) / k - wrap.clientTop + "px", width: q.width / k + "px", height: q.height / k + "px" });
    if (gl) gl.style.filter = `blur(${(7 * q.width / k / W).toFixed(1)}px)`;
  }
  function clear() { for (const c of [g, G]) if (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); } }
  function draw() {
    clear(); const cam = window.__sbxCam, z = cam ? cam.s : 1, o = cam ? cam.at({ x: 0, y: 0 }) : { x: 0, y: 0 };   // 🎥 Follow the ball: the fence moves with the park
    for (const c of [g, G]) if (c) { const h = c === G ? 0.5 : 1; c.save(); c.setTransform(z * h, 0, 0, z * h, o.x * h, o.y * h); c.beginPath(); c.moveTo(0, -9); c.lineTo(0, line[0][1]); for (const p of line) c.lineTo(p[0], p[1]); c.lineTo(W, line[line.length - 1][1]); c.lineTo(W, -9); c.closePath(); c.clip(); }
    if (G) for (const f of F) { const q = G.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.7); q.addColorStop(0, f.c); q.addColorStop(1, "transparent"); G.globalAlpha = (1 - f.t / 0.35) * 0.55; G.fillStyle = q; G.fillRect(f.x - 180, f.y - 180, 360, 360); }
    const dot = (x, y, s, c, a) => { x = Math.round(x - s / 2); y = Math.round(y - s / 2); g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, s, s); if (G) { G.globalAlpha = a; G.fillStyle = c; G.fillRect(x - 1, y - 1, s + 2, s + 2); } };
    for (const p of P) {
      const f = p.t / p.life;
      if (p.smoke) { g.globalAlpha = 0.8 * (1 - f); g.fillStyle = p.vx > 0 ? "#e4e4e4" : "#b4b8be"; const q = p.R * (1 + f); for (let b = -Math.ceil(q); b <= q; b++) { const w = Math.floor(Math.sqrt(Math.max(0, q * q - b * b))); g.fillRect(Math.round(p.x) - w, Math.round(p.y) + b, 2 * w + 1, 1); } continue; }   // 🖌 art
      if (p.rocket) { p.tr.forEach((q, i) => dot(q[0], q[1], 2, p.rocket.puff ? "#ffb347" : "#ffdf8a", (i + 1) / p.tr.length * 0.8)); dot(p.x, p.y, 4, p.rocket.puff ? "#ffe0a0" : WHITE, 1); continue; }   // 🖌 art
      let a = f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45; if (p.tw && f > 0.5) a *= Math.floor(p.t * 24) % 2 ? 1 : 0.15;
      if (late < 12) p.tr.forEach((q, i) => dot(q[0], q[1], 2, p.c, a * (i + 1) / p.tr.length * 0.6)); dot(p.x, p.y, p.sm ? 2 : 3, f < 0.12 ? WHITE : p.c, a);
    }
    for (const c of [g, G]) if (c) c.restore();
  }

  // ---------- the sound: soft, made here, computers only, and only once you've pressed something on the page. The kit's 🔇 Mute covers it (game-audio.js) ----------
  let ac = null, out = null, noise = null;
  function sound() {
    if (LITE || !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return null;
    try {
      const v = (() => { try { const s = JSON.parse(localStorage.getItem("sbx-audio") || "{}"); return s.mute ? 0 : s.mode === "custom" && s.game != null ? Math.pow(Math.max(0, Math.min(100, +s.game)) / 100, 2) : 1; } catch (_) { return 1; } })(); if (!v) return null;
      if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state === "suspended") ac.resume().catch(() => {}); out.gain.value = 0.5 * v; return ac;
    } catch (_) { return null; }
  }
  const fall = (p, v, at, d) => { p.setValueAtTime(v, at); p.exponentialRampToValueAtTime(0.0001, at + d); };
  function hiss(type, hz, v, d) { const c = sound(); if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), k = c.createGain(), t = c.currentTime; s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; fall(k.gain, v, t, d); s.connect(f); f.connect(k); k.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d); }
  function tone(a, b, v, d) { const c = sound(); if (!c) return; const s = c.createOscillator(), k = c.createGain(), t = c.currentTime; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + d); fall(k.gain, v, t, d); s.connect(k); k.connect(out); s.start(t); s.stop(t + d); }
  const boom = (s) => { hiss("lowpass", 300, 0.9 * s / 80, 0.9); tone(70, 38, 0.5 * s / 80, 0.6); }, whistle = (sad) => (sad ? tone(1300, 520, 0.07, 1.05) : tone(1500, 2900, 0.02, 0.5)), pfft = () => hiss("bandpass", 1200, 0.5, 0.45);

  // ---------- running ----------
  let live = false, t0 = 0, odd = false, pl = 0, late = 0;   // late: frames that came slowly in this show; a dozen of them and the tails are left out, so the game stays smooth
  function stop() { live = false; P = []; R = []; S = []; F = []; if (box) box.remove(); if (ac && ac.state === "running") setTimeout(() => { if (!live && ac.state === "running") ac.suspend().catch(() => {}); }, 1500); }
  function frame(now) {
    if (!live) return; requestAnimationFrame(frame); if (LITE && (odd = !odd)) return;
    const gap = now - t0; t0 = now; if (gap > (LITE ? 80 : 45)) late++; if (gap > 1500 || !allowed() || !(P.length || R.length || F.length || S.some((s) => T < s.end)) || !box.isConnected) return stop();   // done, switched off, or the tab was in the back
    try { if (now - pl > 250) { pl = now; place(); } step(Math.min(0.05, Math.max(0, gap / 1000))); draw(); } catch (_) { stop(); }
  }
  function show(kind, x, C) {
    if (!mount()) return; plan(kind, x, C); if (!live) { live = true; late = 0; t0 = performance.now(); requestAnimationFrame(frame); }
    document.dispatchEvent(new CustomEvent("sbx-hrfw", { detail: kind }));
  }
  const cool = () => { R = []; for (const s of S) s.end = Math.min(s.end, T + 0.3); };   // the next pitch is here: nothing new goes up, what's in the air burns out
  window.__sbxFw = { busy: () => live, stop };

  // ---------- when ----------
  let clk = null, eng = null, hit = null, done = null, ball = null, was = null;   // was: the score and the men on base as the pitch was thrown
  setInterval(() => {
    try {
      const e = window.smallball, v = window.smallballView; if (!e || !v || e.mode !== "watch") return;
      const c = num(e.clock), jump = eng !== e || clk === null || c < clk || c - clk > JUMP; eng = e; clk = c;
      if (jump) { hit = ball = was = null; done = e.hit || null; if (live) stop(); }
      if (e.phase !== "play") { if (!e.hit) { was = { s: [num(e.score[0]), num(e.score[1])], on: (e.bases || []).filter(Boolean).length }; hit = ball = null; } if (live && e.phase === "windup") cool(); return; }   // any time between plays, so a wind-up too short to see at 8× is no problem
      if (!e.hit || e.hit === done) return;
      const b = e.ballAt, landed = !e.ballLive || e.ballTime > e.hit.path.totalTime; let x = b ? exit(e, v, b, false) : null;
      if (e.hit !== hit) { hit = e.hit; if (x !== null || landed || !was) { done = e.hit; return; } }   // already gone the first time it was seen: that's a skip, not a ball you watched
      if (x === null && !landed) { if (b) ball = { x: b.x, y: b.y }; return; }
      done = e.hit; if (!e.play || !e.play.homer) return;
      if (x === null) x = exit(e, v, ball, true); if (x === null || !allowed()) return;
      const home = e.top === false, runs = was.on + 1, d = was.s[0] - was.s[1], big = runs === 4 || (e.inning >= 9 && d >= 0 && runs > d);
      wall(e, v); show(!home ? "puff" : big ? "all" : "few", x, colors(e.kitOf(1)));
    } catch (_) {}
  }, 80);
  addEventListener("resize", () => { if (live) place(); });
})();

// 🎲 Try a game: the replay. Turns one thing that happened (an entry of sim.mjs's log) into a few seconds on the field, with SmallBall's own men
// (docs/hit/men.bin, recolored the same way as Coaches mode). Field spots are [degrees from the first-base line, distance in bases], worked out on one flat
// field of our own (HOME, BASE...); the stage then lays that field onto whichever SmallBall park is showing (parks.json), men at SmallBall's own size.
// Benton, Jan 1, 2027: "doesn't look like a SmallBall game in a SmallBall stadium". Fielders stand where they stand in a real game.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const way = (a, b) => (Math.round(Math.atan2(b[0] - a[0], a[1] - b[1]) / (Math.PI / 4)) + 8) % 8;
export const HOME = [500, 541], MOUND = [501, 441], BASE = [HOME, [701, 436], [503, 331], [302, 436], HOME], PLATE = [500, 533];
const at = (d, r) => { const t = d * Math.PI / 180, a = Math.cos(t) * r, b = Math.sin(t) * r; return [HOME[0] + a * 201 - b * 198, HOME[1] - (a + b) * 105]; };
const GATE = [606, 556], DUGOUT = [404, 548], CATCH = [500, 552], DECK = [392, 538], YARD = { r: () => 3.6, up: () => 24 };
const NO = [3, 4, 6, 5, 9, 8, 7, 1, 2];   // who stands where in the list of nine: first, second, short, third, right, center, left, pitcher, catcher
const spots = (how, W) => { const n = how === "in" ? 0.76 : 1, o = how === "deep" ? 0.2 : 0, out = (d, r) => at(d, Math.min(r + o, W.r(d) * (o ? 0.9 : 0.82))), mid = how === "dp" ? [[35, 1.78], [55, 1.78]] : [[30, 1.96 * n], [54, 1.96 * n]]; return [at(12, 1.5 * n), at(...mid[0]), at(...mid[1]), at(78, 1.5 * n), out(17, 2.95), out(45, 3), out(73, 2.75), MOUND, CATCH]; };

// what happens in this entry: where the ball goes, who moves, and when. C = the moment the ball gets to the plate
const C = 0.95, WIND = 0.5;
export function shoot(e, how, on, W = YARD) {
  const wall = W.r, P = spots(how, W), f = { e, P, on, ball: [], go: {}, act: {}, legs: [], bat: true, end: 1.5, pitch: true, swing: null, in: [], show: 0 };
  const throwTo = (from, to, t, i) => { const d = Math.max(0.2, dist(from, to) / 420); f.ball.push({ a: from, b: to, t0: t, t1: t + d, h: 15, arc: 20 }); if (i != null) (f.act[i] ||= []).push([t, "throw", way(from, to)]); return t + d; };
  const pitch = (x = 0, h = 14) => f.ball.push({ a: MOUND, b: [PLATE[0] + x, PLATE[1]], t0: WIND, t1: C, h, arc: 4 }), caught = (x = 0) => f.ball.push({ a: [PLATE[0] + x, PLATE[1]], b: [CATCH[0] + x / 2, CATCH[1] - 4], t0: C, t1: C + 0.1, h: 12, arc: 0 });
  const run = (m, T0 = C, step = 0.95) => { const n = Math.max(0, m.to - m.from), l = { ...m, t0: T0, T: Math.max(0.1, n * step + (m.from ? 0 : 0.25)) }; f.legs.push(l); return l.t0 + l.T; };
  const k = e.k, side = e.L ? 1 : -1; let t;
  if (k === "half" || k === "up" || k === "over") { f.pitch = false; f.bat = k === "up"; f.end = k === "half" ? 1.5 : k === "up" ? 0.5 : 0.8; f.sweep = k === "half"; }
  else if (k === "ball") { const q = e.n % 4; pitch([20, -20, 6, 17][q], [14, 12, 2, 26][q]); caught([20, -20, 6, 17][q]); f.end = 1.35; }
  else if (k === "look") { pitch(-5); caught(-5); f.end = 1.35; }
  else if (k === "miss") { f.swing = "miss"; pitch(6, 9); caught(6); f.end = 1.5; }
  else if (k === "k") { if (e.res === "miss") f.swing = "miss"; pitch(5, 10); caught(5); f.end = 1.9; }
  else if (k === "foul") { f.swing = e.bunt ? "bunt" : "hit"; pitch(0); const to = at(e.deg, e.bunt ? 0.7 : 2.1); f.ball.push({ a: PLATE, b: to, t0: C, t1: C + (e.bunt ? 0.8 : 1.1), h: 10, arc: e.bunt ? 6 : 90 }); f.end = e.bunt ? 1.9 : 2; }
  else if (k === "ibb") { f.pitch = false; f.act[7] = [[0.35, "throw", 4]]; f.ball.push({ a: MOUND, b: [CATCH[0] + 64, CATCH[1] - 14], t0: 0.45, t1: 1, h: 18, arc: 16 }); f.go[8] = [[0, 0.4, [CATCH[0] + 64, CATCH[1] - 10]]]; f.end = run(e.mv[e.mv.length - 1], 1, 1) + 0.2; }
  else if (k === "bb") { pitch(20, 8); caught(20); for (const m of e.mv) t = run(m, C + 0.25, 1.15); f.end = t + 0.25; }
  else if (k === "hbp") { const b = [HOME[0] + side * 24, HOME[1] - 6]; f.ball.push({ a: MOUND, b, t0: WIND, t1: C, h: 20, arc: 5 }, { a: b, b: [b[0] + side * 26, b[1] + 22], t0: C, t1: C + 0.45, h: 16, arc: 14, drop: 1 }, { a: [b[0] + side * 26, b[1] + 22], b: [b[0] + side * 30, b[1] + 24], t0: C + 0.45, t1: 9, h: 0, arc: 0 }); f.hurt = [C, C + 0.9]; for (const m of e.mv) t = run(m, C + (m.from ? 1 : 0.9), 1.15); f.end = t + 0.35; }
  else if (k === "wp" || k === "pb") { const s = e.n % 2 ? 1 : -1, far = [500 + s * 108, 560]; f.ball.push({ a: MOUND, b: [500 + s * 14, 545], t0: WIND, t1: C, h: k === "wp" ? 2 : 14, arc: 4 }, { a: [500 + s * 14, 545], b: far, t0: C, t1: C + 0.75, h: 3, arc: 8 }, { a: far, b: far, t0: C + 0.75, t1: C + 1.5, h: 0, arc: 0 }); f.go[8] = [[C + 0.25, C + 1.5, [far[0], far[1] + 4]]]; for (const m of e.mv) t = run(m, C + 0.2, 1.15); throwTo(far, [500, 540], C + 1.6, 8); f.end = Math.max(t, C + 2) + 0.35; }
  else if (k === "pick" || k === "toss") { const b = BASE[e.b], i = e.b === 1 ? 0 : 1; f.pitch = false; f.go[i] = [[0, 0.5, [b[0] - 4, b[1] - 2]]]; t = throwTo(MOUND, b, 0.55, 7); f.legs.push({ from: e.b, to: e.b, x: k === "pick" ? t + 0.15 : 0, t0: 0.5, T: 0.5, dive: 1 }); f.end = t + 1; }
  else if (k === "sb" || k === "cs") {
    const to = BASE[e.b], i = e.b === 3 ? 3 : e.bat % 2 ? 1 : 2, safe = k === "sb", T = 1.42 - e.fast * 0.02; if (e.res === "miss") f.swing = "miss"; pitch(5, 12); caught(5); f.go[i] = [[0.5, 1.45, [to[0] + (e.b === 3 ? 8 : 4), to[1] - 3]]];
    const t0 = 0.3, slide = e.b === 2 || e.b === 3, out = t0 + 0.35 + T, late = safe ? out + 0.1 : out - 0.16, rel = C + 0.34, d = Math.max(0.3, late - rel); (f.act[8] ||= []).push([rel, "throw", way(CATCH, to)]);
    f.ball.push({ a: [CATCH[0], CATCH[1] - 4], b: CATCH, t0: C + 0.1, t1: rel, h: 12, arc: 0 }, { a: [CATCH[0], CATCH[1] - 6], b: e.off ? [to[0] + 6, to[1] - 8] : to, t0: rel, t1: rel + d, h: 16, arc: 26 });
    const m = e.mv[0]; f.legs.push({ from: m.from, to: e.b, x: safe ? 0 : out + 0.55, t0: t0 + 0.05, T: out - t0, slide, then: m.to > e.b ? m.to : 0, lead: 1 }); if (e.off) { const z = e.b === 2 ? at(45, 2.1) : at(86, 1.9); f.ball.push({ a: [to[0] + 6, to[1] - 8], b: z, t0: rel + d, t1: rel + d + 0.6, h: 14, arc: 6, drop: 1 }, { a: z, b: z, t0: rel + d + 0.6, t1: 9, h: 0, arc: 0 }); const o = e.b === 2 ? 5 : 6; f.go[o] = [[rel + d, rel + d + 1.1, z]]; }
    f.end = out + (e.off ? 1.6 : 1.1); f.slow = [out - 0.45, out + 0.25];
  } else if (k === "ph" || k === "pr" || k === "pen") { f.pitch = false; f.bat = k === "pr"; const to = k === "ph" ? [HOME[0] + side * 26, HOME[1] + 2] : k === "pr" ? BASE[e.base] : MOUND, from = k === "pen" ? GATE : DUGOUT, T = k === "ph" ? 1.1 : 1.5; f.in.push({ from, to, t0: 0.1, T, mine: k !== "pen" }, { from: to, to: k === "pen" ? DUGOUT : from, t0: 0, T, mine: k !== "pen", out: 1 }); if (k === "pr") f.hide = e.base; f.end = T + 0.7; }
  else {   // the ball is in play: a bunt, a hit, an out, an error, a homer
    const a = e.deg, bunt = e.type === "bunt", type = e.type, hr = k === "hr", hit = k === "hit" || (bunt && e.res === "s"), w = hr ? -1 : NO.indexOf(e.by), fly = type === "fly"; f.swing = bunt ? "bunt" : "hit"; pitch(0);
    let to, D, arc; if (hr) { to = at(a, wall(a) + 0.45); D = 2.3; arc = 190; }
    else if (bunt) { to = at(a, 0.52); D = 0.85; arc = 5; }
    else if (hit) { const far = e.res === "s" ? (type === "ground" ? 2.55 : 2.35) : 9; to = at(clamp(a, 9, 81), Math.min(far, wall(a) - 0.16)); D = type === "ground" ? 1.5 : type === "line" ? 1.05 : 1.8; arc = type === "ground" ? 5 : type === "line" ? 34 : 120; }
    else if (type === "ground") { to = mix(P[w], at(a, dist(P[w], HOME) / 226), 0.45); D = 0.9; arc = 5; } else { to = mix(P[w], at(a, Math.min(wall(a) - 0.2, fly ? 2.9 : 2.5)), w > 3 ? 0.55 : 0.1); D = fly ? 2 : 0.75; arc = fly ? 160 : 24; }
    const got = C + D + (hit ? 0.35 : 0); f.ball.push({ a: PLATE, b: to, t0: C, t1: C + D, h: 10, arc, hop: type === "ground" || bunt, rise: hr ? W.up(a) + 10 : 0 }); if (hr) f.boom = { at: to, t: C + D, up: W.up(a) + 10 };
    let th = got + 0.3; const late = {}; let p = to;
    if (!hr) { f.go[w] = [[C + 0.12, got, to]]; if (type === "ground" || bunt) (f.act[w] ||= []).push([got - 0.45, "scoop", 0]); else if (!hit) (f.act[w] ||= []).push([got - 0.35, "high", 0]); f.ball.push({ a: to, b: to, t0: C + D, t1: th, h: hit ? 1 : 10, arc: 0 });
      const cover = { 1: w === 0 ? 7 : 0, 2: w === 2 || a > 50 ? 1 : 2, 3: 3, 4: 8 }, toss = (b) => { const i = cover[b], q = b === 4 ? [500, 544] : BASE[b]; if (i !== w) (f.go[i] ||= []).push([C + 0.15, Math.max(th, C + 0.7), q]); const z = throwTo(p, q, th, i === w ? null : w); late[b] = z; if (p === to) (f.act[w] ||= []).push([th, "throw", way(p, q)]); p = q; th = z + 0.18; };
      const outs = e.mv.filter((m) => m.x).sort((x, y) => y.from - x.from); if (k === "err") { f.fumble = 1; f.ball.push({ a: to, b: [to[0] + 22, to[1] + 9], t0: th, t1: th + 0.5, h: 5, arc: 8, drop: 1 }, { a: [to[0] + 22, to[1] + 9], b: [to[0] + 22, to[1] + 9], t0: th + 0.5, t1: 9, h: 0, arc: 0 }); }
      else if (type === "ground" || bunt) { if (w === 0 && outs.length === 1 && outs[0].to === 1) { f.go[0].push([got + 0.1, got + 0.7, BASE[1]]); late[1] = got + 0.7; f.ball.push({ a: to, b: BASE[1], t0: got + 0.1, t1: got + 0.7, h: 10, arc: 0 }); } else if (hit) toss(type === "ground" ? 2 : 1); else for (const o of outs) toss(o.to); if (!outs.length && !hit && !late[1]) toss(1); }
      else { const home = e.mv.some((m) => m.from && m.to === 4); if (hit || home) toss(hit ? (home ? 4 : 2) : 4); } }
    t = C; for (const m of e.mv) { const wait = fly && !hit && !hr && m.from && k !== "err" ? C + D : C, L = { ...m, t0: wait, x: m.x ? (late[m.to] ?? C + D) + (m.from || late[m.to] ? 0.05 : 0) : 0 }; const n = m.to - m.from; L.T = m.x ? Math.max(0.3, (late[m.to] ?? C + D + 0.3) - wait + 0.12) : n * (hr ? 0.72 : 0.95) + (m.from ? 0 : 0.25); if (!m.x && late[m.to] && m.to < 4 && !hit) L.T = Math.max(L.T, 0.4); L.slide = m.to > 1 && m.to < 4 && !hr && !!late[m.to] || m.to === 4 && !!late[4]; f.legs.push(L); t = Math.max(t, m.x ? L.x + 0.5 : wait + L.T + 0.15); }
    f.end = Math.max(t, C + D + 0.5, ...f.ball.filter((b) => b.t1 < 8).map((b) => b.t1 + 0.3)) + 0.3; if (k === "home" || late[4]) f.slow = [late[4] - 0.4, late[4] + 0.2];
  }
  return f;
}

// ---- drawing
// a park from parks.json, ready to play in: where a spot on our flat field is on its picture, and how far out and how tall the wall is that way
export function yard(p) {
  const [hx, hy] = p.home, on = ([x, y]) => { const s = (541 - y) / 105, a = (x - 500 + 198 * s) / 399, b = s - a; return [hx + a * (p.b1[0] - hx) + b * (p.b3[0] - hx), hy + a * (p.b1[1] - hy) + b * (p.b3[1] - hy)]; };
  const r = (d) => { const o = on(at(d, 0)), q = on(at(d, 1)), dx = q[0] - o[0], dy = q[1] - o[1]; let best = 0; for (let i = 1; i < p.foot.length; i++) { const [x1, y1] = p.foot[i - 1], [x2, y2] = p.foot[i], ex = x2 - x1, ey = y2 - y1, z = dx * ey - dy * ex; if (Math.abs(z) < 1e-9) continue; const t = ((x1 - o[0]) * ey - (y1 - o[1]) * ex) / z, u = ((x1 - o[0]) * dy - (y1 - o[1]) * dx) / z; if (t > 0.5 && u >= -0.02 && u <= 1.02) best = best ? Math.min(best, t) : t; } return clamp(best || 3.6, 2.7, 5); };
  const level = (L, x) => { for (let i = 1; i < L.length; i++) if (x >= L[i - 1][0] && x <= L[i][0]) { const u = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0] || 1); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u; } return x < L[0][0] ? L[0][1] : L[L.length - 1][1]; };
  return { ...p, on, r, up: (d) => { const x = on(at(d, r(d)))[0]; return clamp(level(p.foot, x) - level(p.top, x), 8, 120); } };
}
export function stage(cv, ART, SHEET, park) {
  const c = cv.getContext("2d"), U = 0.625; let w = 0, dpr = 1, ms = 1, Y = park; const sc = () => w / Y.w; const coats = new Map();
  const hsv = (r, g, b) => { const n = Math.max(r, g, b), m = Math.min(r, g, b), s = n ? (n - m) / n : 0; let h = 0; if (s) { const l = n - m, c = (n - r) / l, u = (n - g) / l, d = (n - b) / l; h = r === n ? d - u : g === n ? 2 + c - d : 4 + u - c; h /= 6; if (h < 0) h += 1; } return [h, s, n / 255]; };
  const rgb = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return [f(5), f(3), f(1)]; };
  const pal = (hat, uni, skin) => { const hh = (hat & 15) / 15, hs = (hat >> 4 & 15) / 15, uh = (uni & 7) / 7, us = (uni >> 3 & 7) / 7, ua = (uni >> 6 & 3) / 3, ss = (skin & 3) / 3; return ART.pal.map(([r, g, b, a], i) => { if (i < 4) return [r, g, b, Math.round(a * 0.6)]; const [h, s, v] = hsv(r, g, b), lift = (e, t, n) => Math.min(1, v * (e * (n - t) + t)); if (s < 0.07 || (h > 0.34 && s < 0.2)) return [...rgb(uh, ua, lift(us, 0.5, 1.2)), a]; if (h > 0.58 && h < 0.7) return [...rgb(hh, hs, v), a]; if (a < 255 && h > 0.2 && h < 0.4) return [r, g, b, a]; return [...rgb(h, s, lift(ss, 0.4, 1.3)), a]; }); };
  const paint = (hat, uni, skin) => { const k = hat + "," + uni + "," + skin; if (coats.has(k)) return coats.get(k); const o = document.createElement("canvas"); o.width = ART.w; o.height = ART.h; const x = o.getContext("2d"), im = x.createImageData(ART.w, ART.h), d = im.data, L = pal(hat, uni, skin); for (let i = 0; i < SHEET.length; i++) { const q = SHEET[i]; if (q) { const p = L[q]; d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = p[3]; } } x.putImageData(im, 0, 0); coats.set(k, o); while (coats.size > 9) coats.delete(coats.keys().next().value); return o; };
  const sp = (im, k, n, p) => { const a = ART.at[k]; n = clamp(Math.floor(n), 0, a.n - 1); const q = sc(), z = q * ms, [x, y] = Y.on(p); c.drawImage(im, (n % a.c) * a.w, a.y + Math.floor(n / a.c) * a.h, a.w, a.h, Math.round(x * q - a.ax * z), Math.round(y * q - a.ay * z), a.w * z, a.h * z); };
  const ball = (p, up) => { const q = sc(), [x, y] = Y.on(p), X = x * q, V = y * q, R = (1.7 + up / 130) * Math.max(q, 0.8); c.fillStyle = "#0007"; c.beginPath(); c.ellipse(X, V, R, R * 0.6, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.strokeStyle = "#333"; c.lineWidth = 0.5 * q; c.beginPath(); c.arc(X, V - up * q, R, 0, 7); c.fill(); c.stroke(); };
  const tag = (p, text, gold) => { const q = sc(), [x0, y0] = Y.on(p), f = 13; c.font = `700 ${f}px Barlow,sans-serif`; const W = c.measureText(text).width + 8, x = clamp(x0 * q - W / 2, 2, w - W - 2), V = y0 * q + 4; c.fillStyle = gold ? "#f2b705" : "rgba(8,16,34,.8)"; c.beginPath(); c.roundRect ? c.roundRect(x, V, W, f + 4, 3) : c.rect(x, V, W, f + 4); c.fill(); c.fillStyle = gold ? "#1b1400" : "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, x + 4, V + f / 2 + 2.5); };
  const DIR = [1, 7, 5, 3], along = (l, t) => { const n = l.to - l.from, u = clamp((t - l.t0) / l.T, 0, 1) * n, i = Math.min(3, l.from + Math.min(Math.floor(u), Math.max(0, n - 1))), v = n ? u - (i - l.from) : 0; return [n ? mix(BASE[i], BASE[i + 1], clamp(v, 0, 1)) : BASE[l.from], DIR[i], u >= n]; };
  return {
    fit(W) { if (!W) return; w = W; ms = w < 560 ? 1.5 : 1; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(w * Y.h / Y.w * dpr); },
    park(p) { Y = p; },
    face(to, coat, L, sk = 1) { const g = to.getContext("2d"), a = ART.at["idle" + (L ? "L" : "")], im = paint(...coat, sk), z = 5; g.imageSmoothingEnabled = false; g.clearRect(0, 0, to.width, to.height); g.drawImage(im, 0, a.y, a.w, a.h, Math.round((to.width - a.w * z) / 2), 6, a.w * z, a.h * z); },
    paint,
    // f = the film, t = seconds into it, x = { bat: [hat, uni], field: [hat, uni], names, pic: the park's picture, if it isn't behind this canvas already,
    //   sk: each man's skin: { f: the nine in the field, bat, on: the men on first, second and third, who: a new man coming in, was: the man he relieves } }
    draw(f, t, x, clock) {
      if (!w) return; const q = sc(), k = clock / 1000, K = x.sk || { f: [], on: [] }, A = paint(...x.bat, K.bat ?? 1), on = (b) => paint(...x.bat, b ? K.on[b - 1] ?? 1 : K.bat ?? 1), L = f.e.L; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; if (x.pic) c.drawImage(x.pic, 0, 0, w, w * Y.h / Y.w); else c.clearRect(0, 0, w + 1, w * Y.h / Y.w + 1); c.imageSmoothingEnabled = false;
      const men = [], tags = [], put = (im, n, fr, p, g = 1) => men.push([p[1], () => { c.globalAlpha = g; sp(im, n, fr, p); c.globalAlpha = 1; }]), idle = x.calm ? 0 : k * 8, legs = x.calm ? 0 : k * 26 % 15;
      const sprint = (im, p, to, g) => { const d = way(p, to); put(im, "go" + (d % 2 ? d : to[0] > p[0] ? (d === 4 ? 3 : 1) : d === 4 ? 5 : 7), legs, p, g); };
      f.P.forEach((p0, i) => { const B = paint(...x.field, K.f[i] ?? 2);
        if (i === 7 && f.in.some((m) => !m.mine)) return; let p = p0; if (f.sweep && !x.calm) { const from = mix(DUGOUT, p0, clamp(t / 1.1, 0, 1)); if (t < 1.1) return sprint(B, from, p0); }
        for (const [a, b, to] of f.go[i] || []) { const u = clamp((t - a) / (b - a || 1), 0, 1); if (u > 0 && u < 1 && dist(p, to) > 10) { p = mix(p, to, u); return sprint(B, p, to); } if (u >= 1) p = to; else if (u > 0) p = mix(p, to, u); }
        for (const [a, n, d] of f.act[i] || []) if (n === "throw" ? t > a - 0.25 && t < a + 0.42 : t > a && t < a + 0.55) return put(B, n === "throw" ? "throw" + d : n, n === "throw" ? 9 + (t - a) * 34 : n === "scoop" ? (t - a) * 15 : 14 + (t - a) * 24, p);
        if (i === 7) return put(B, f.pitch && t < 1.6 ? "pitch" : "stand", f.pitch && t < 1.6 ? (t < WIND ? t / WIND * 50 : Math.min(91, 50 + (t - WIND) * 50)) : idle % 17, p);
        put(B, i === 8 ? "catcher" : "stand", i === 8 ? (f.pitch && t > C - 0.05 && t < C + 0.4 ? 20 : idle % 8) : (idle + i * 5) % 17, p);
      });
      if (!f.in.some((m) => m.mine)) put(A, "idle", x.calm ? 0 : Math.floor(k * 9) % 29, DECK);
      const box = [HOME[0] + (L ? 26 : -26), HOME[1] + 2], runs = f.legs.find((l) => !l.from), left = runs && t > runs.t0 + (f.hurt ? 0 : 0.2);
      if (f.bat && !left) { const sw = f.swing; put(A, "swing" + (L ? "L" : ""), f.hurt && t > C ? 59 : sw && t > C - 0.2 ? (sw === "bunt" ? 22 : clamp(24 + (t - C) * (t < C ? 50 : 90), 0, 59)) : f.pitch && t > WIND ? clamp((t - WIND) * 40, 0, 18) : x.calm ? 0 : Math.floor(k * 6) % 8, f.hurt && t > C ? [box[0] + Math.sin(t * 40) * 2, box[1]] : box); if (x.names.bat && !f.hurt) tags.push([box, x.names.bat]); }
      for (const m of f.in) { const u = clamp((t - m.t0) / m.T, 0, 1), p = mix(m.from, m.to, u); if (m.out && u >= 1) continue; const im = paint(...(m.mine ? x.bat : x.field), (m.out ? K.was : K.who) ?? (m.mine ? 1 : 2)); u < 1 ? sprint(im, p, m.to) : put(im, m.mine && !f.hide ? "swing" + (L ? "L" : "") : "stand", 0, p); if (!m.out) tags.push([p, x.names.who, 1]); }
      const moving = new Set(f.legs.map((l) => l.from)); f.on.forEach((m, b) => { if (m == null || moving.has(b + 1) || f.hide === b + 1 && f.in.length) return; const p = mix(BASE[b + 1], BASE[b + 2], f.pitch ? 0.1 : 0.03); put(on(b + 1), "lead" + [1, 3, 5][b], idle % 18, p); });
      for (const l of f.legs) {
        if (!l.from && !left) continue; const A = on(l.from), g = l.x && t > l.x ? 1 - (t - l.x) / 0.5 : 1; if (g <= 0) continue;
        if (l.dive) { const u = clamp((t - l.t0) / l.T, 0, 1), p = mix(mix(BASE[l.from], BASE[l.from + 1], 0.12), BASE[l.from], u); put(A, u > 0 && u < 1 ? "dive" + (l.from === 1 ? "R" : "L") : "lead" + [1, 1, 3, 5][l.from], u > 0 && u < 1 ? u * 28 : idle % 18, p, g); tags.push([p, x.names.who, 1]); continue; }
        let m = l, T = t; if (l.then && t > l.t0 + l.T + 0.5) m = { from: l.to, to: l.then, t0: l.t0 + l.T + 0.5, T: 0.95 };
        let [p, d, end] = along(m, m.x ? Math.min(T, m.x) : T); if (t < m.t0 && l.from) p = mix(BASE[l.from], BASE[l.from + 1], 0.1 * (1 - 0));
        else if (l.from && m === l && !end) p = mix(p, mix(BASE[l.from], BASE[l.from + 1], 0.1), clamp(1 - (t - l.t0) / 0.4, 0, 1)); if (end && m.to === 4 && t > m.t0 + m.T + 0.3) continue;
        const near = m.slide && t > m.t0 + m.T - 0.42 && t < m.t0 + m.T + 0.5; if (near) put(A, "slide" + (m.to === 2 ? 7 : m.to === 3 ? 5 : 3), clamp((t - (m.t0 + m.T - 0.42)) * 40, 0, 29), p, g); else put(A, t < m.t0 && l.from ? "lead" + [1, 1, 3, 5][l.from] : end || g < 1 ? "stand" : "go" + d, t < m.t0 || end ? idle % 17 : legs, p, g);
        if ((l.lead || !l.from) && g === 1 && x.names.run) tags.push([p, x.names.run, 1]);
      }
      men.sort((a, b) => a[0] - b[0]).forEach((m) => m[1]());
      if (x.names.pit && !f.in.some((m) => !m.mine)) tags.push([f.P[7], x.names.pit]); for (const [p, n, g] of tags) if (n) tag(p, n, g);
      const b = f.ball.filter((z) => t >= z.t0 && t <= z.t1).pop(); if (b) { const u = clamp((t - b.t0) / (b.t1 - b.t0), 0, 1); ball(mix(b.a, b.b, u), b.hop ? Math.abs(Math.sin(u * 9)) * 5 * (1 - u) + 1 : U * (b.h * (b.drop ? 1 - u : 1) + b.arc * 4 * u * (1 - u)) + (b.rise || 0) * u); }
      if (f.boom && t > f.boom.t && !x.calm) { const u = (t - f.boom.t) / 0.9; if (u < 1) { const [bx, by] = Y.on(f.boom.at); for (let i = 0; i < 22; i++) { const a = i * 0.571, r = (12 + i % 4 * 9) * Math.sqrt(u) * q * 2; c.fillStyle = ["#f2b705", "#fff", "#ff6b57"][i % 3]; c.globalAlpha = 1 - u; c.fillRect(bx * q + Math.cos(a) * r, (by - f.boom.up) * q + Math.sin(a) * r + u * u * 20, 4, 4); } } c.globalAlpha = 1; }
    },
  };
}

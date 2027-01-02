// 🎥 Sim Cup replays: draws one recorded game on its SmallBall park. The recording (games/<cup>-<game>.bin, made in the private repo by record.mjs) holds only
// where every man and the ball were, so nobody's skills are here. Between two kept moments a man moves in a straight line. men.bin = SmallBall's own frames.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), unzip = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); };
export async function art(u) { const b = await unzip(u), n = new DataView(b.buffer).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); let at = 4 + n; for (const k in m.reels) for (const d in m.reels[k]) m.reels[k][d] = m.reels[k][d].map(([w, h, x, y]) => { const f = { w, h, x, y, at }; at += w * h; return f; }); m.px = b; return m; }
export async function tape(u) {   // the recording: columns of small steps, back to real numbers
  const g = JSON.parse(new TextDecoder().decode(await unzip(u))), open = (c) => { const o = c.map((a) => Float64Array.from(a)); for (const k of [0, 1, 2, 4]) for (let i = 1; i < o[k].length; i++) o[k][i] += o[k][i - 1]; return { t: o[0], x: o[1], y: o[2], s: o[3], p: o[4], i: 0 }; };
  g.tr = g.tr.map(open); g.ball = open(g.ball); return g;
}
const find = (k, T) => { let i = k.i; const t = k.t; if (i >= t.length || t[i] > T) i = 0; if (T - t[i] > 400) { let a = i, b = t.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (t[m] <= T) a = m; else b = m - 1; } i = a; } while (i + 1 < t.length && t[i + 1] <= T) i++; return (k.i = i); };
// where he is at moment T: [x, y, pose, how far into it]
export const where = (k, T) => { const i = find(k, T), j = i + 1; if (k.s[i] < 0) return null; if (j < k.t.length && k.s[j] === k.s[i] && !(k.t[j] - k.t[i] < 2 && Math.hypot(k.x[j] - k.x[i], k.y[j] - k.y[i]) > 48)) { const u = (T - k.t[i]) / (k.t[j] - k.t[i]); return [(k.x[i] + (k.x[j] - k.x[i]) * u) / 4, (k.y[i] + (k.y[j] - k.y[i]) * u) / 4, k.s[i], k.p[i] + (k.p[j] - k.p[i]) * u]; } return [k.x[i] / 4, k.y[i] / 4, k.s[i], k.p[i]]; };

const LOOP = { "defense.idles.breath": 2400, "defense.stand": 3400, "offense.walk": 700, "defense.run": 520, "offense.runner.run": 520, "defense.run.look": 1500 };
const LOOPS = /idles|defense\.stand|defense\.run$|runner\.run$|offense\.walk|offense\.stand|swing\.idle|run\.look|catcher\.set|pitch\.set/;
export function stage(cv, ART, G, Y) {
  const c = cv.getContext("2d"), made = new Map(), pals = new Map(); let w = 0, dpr = 1, ms = 1;
  const hsv = (r, g, b) => { const n = Math.max(r, g, b), m = Math.min(r, g, b), s = n ? (n - m) / n : 0; let h = 0; if (s) { const l = n - m, c = (n - r) / l, u = (n - g) / l, d = (n - b) / l; h = r === n ? d - u : g === n ? 2 + c - d : 4 + u - c; h /= 6; if (h < 0) h += 1; } return [h, s, n / 255]; };
  const rgb = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return [f(5), f(3), f(1)]; };
  // SmallBall's way of coloring a man: cap, uniform and skin (the same as ../play/film.mjs)
  const pal = (hat, uni, skin) => { const k = hat + "," + uni + "," + skin; if (pals.has(k)) return pals.get(k); const hh = (hat & 15) / 15, hs = (hat >> 4 & 15) / 15, uh = (uni & 7) / 7, us = (uni >> 3 & 7) / 7, ua = (uni >> 6 & 3) / 3, ss = (skin & 3) / 3, P = ART.pal.map(([r, g, b, a], i) => { if (i < 4) return [r, g, b, Math.round(a * 0.6)]; const [h, s, v] = hsv(r, g, b), lift = (e, t, n) => Math.min(1, v * (e * (n - t) + t)); if (s < 0.07 || (h > 0.34 && s < 0.2)) return [...rgb(uh, ua, lift(us, 0.5, 1.2)), a]; if (h > 0.58 && h < 0.7) return [...rgb(hh, hs, v), a]; if (a < 255 && h > 0.2 && h < 0.4) return [r, g, b, a]; return [...rgb(h, s, lift(ss, 0.4, 1.3)), a]; }); pals.set(k, P); return P; };
  const frame = (m, reel, way, p) => { const R = ART.reels[reel]; if (!R) return null; const L = R[way] || Object.values(R)[0], i = clamp(Math.floor(p * L.length), 0, L.length - 1), f = L[i], K = G.clubs[m < 9 ? 0 : 1].kit, sk = G.men[m][2], k = f.at + "," + (m < 9 ? 0 : 1) + sk; let o = made.get(k); if (o) return o;
    const im = document.createElement("canvas"); im.width = f.w; im.height = f.h; const x = im.getContext("2d"), q = x.createImageData(f.w, f.h), d = q.data, P = pal(K[0], K[1], sk); for (let n = 0; n < f.w * f.h; n++) { const v = ART.px[f.at + n]; if (v) { const z = P[v]; d[n * 4] = z[0]; d[n * 4 + 1] = z[1]; d[n * 4 + 2] = z[2]; d[n * 4 + 3] = z[3]; } } x.putImageData(q, 0, 0); if (made.size > 900) for (const z of [...made.keys()].slice(0, 300)) made.delete(z); o = { im, f }; made.set(k, o); return o; };
  const on = (x, y) => { const u = (y / G.base + x / G.base) / 2, v = (y / G.base - x / G.base) / 2, [hx, hy] = Y.home; return [hx + u * (Y.b1[0] - hx) + v * (Y.b3[0] - hx), hy + u * (Y.b1[1] - hy) + v * (Y.b3[1] - hy)]; }, UP = G.up * (Y.b1[0] - Y.b3[0]) / 2 / G.base;
  const tag = (x0, y0, text, gold) => { c.font = "700 13px Barlow,sans-serif"; const W = c.measureText(text).width + 8, x = clamp(x0 - W / 2, 2, w - W - 2), V = y0 + 4; c.fillStyle = gold ? "#f2b705" : "rgba(8,16,34,.8)"; c.fillRect(x, V, W, 17); c.fillStyle = gold ? "#1b1400" : "#fff"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, x + 4, V + 9); };
  return {
    on,
    fit(W) { if (!W) return; w = W; ms = w < 560 ? 1.5 : 1; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(w * Y.h / Y.w * dpr); },
    face(to, m) { const o = frame(m, "defense.stand", 4, 0), g = to.getContext("2d"), z = 5; g.imageSmoothingEnabled = false; g.clearRect(0, 0, to.width, to.height); if (o) g.drawImage(o.im, Math.round((to.width - o.f.w * z) / 2), 6, o.f.w * z, o.f.h * z); },
    // T = the moment, names: { man: text, gold first }, pop: { at, x, y } a homer's sparks
    draw(T, names, pop) {
      if (!w) return; const q = w / Y.w, L = []; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w + 1, w * Y.h / Y.w + 1); c.imageSmoothingEnabled = false; const tags = [];
      G.tr.forEach((k, m) => { const a = where(k, T); if (!a) return; const reel = G.reels[a[2] >> 4], ms1 = LOOP[reel] || 2400, p = LOOPS.test(reel) ? (T * G.tick / ms1 + m * 0.137) % 1 : a[3] / 60, o = frame(m, reel, a[2] >> 1 & 7, p); if (!o) return; const [x, y] = on(a[0], a[1]), z = q * ms, f = o.f, X = Math.round(x * q), V = Math.round(y * q);
        L.push([y, () => { if (a[2] & 1) { c.save(); c.translate(X, 0); c.scale(-1, 1); c.drawImage(o.im, -f.x * z, V - f.y * z, f.w * z, f.h * z); c.restore(); } else c.drawImage(o.im, X - f.x * z, V - f.y * z, f.w * z, f.h * z); }]); if (names && names[m]) tags.push([X, V, ...names[m]]); });
      const b = where(G.ball, T), z = b && ballUp(T); if (b) { const [x, y] = on(b[0], b[1]), up = Math.max(0, z) * UP, R = (2.4 + up / 130) * Math.max(q, 0.85); c.fillStyle = "#0007"; c.beginPath(); c.ellipse(x * q + up * 0.12 * q, y * q, R, R * 0.6, 0, 0, 7); c.fill(); L.push([y + 0.5, () => { c.fillStyle = "#fff"; c.strokeStyle = "#333"; c.lineWidth = 0.5; c.beginPath(); c.arc(x * q, (y - up) * q, R, 0, 7); c.fill(); c.stroke(); }]); }
      L.sort((a, b) => a[0] - b[0]).forEach((m) => m[1]()); for (const t of tags) tag(...t);
      if (pop) { const u = (T - pop.at) / 22; if (u > 0 && u < 1) { const [bx, by] = on(pop.x, pop.y); for (let i = 0; i < 22; i++) { const a = i * 0.571, r = (12 + i % 4 * 9) * Math.sqrt(u) * q * 2; c.fillStyle = ["#f2b705", "#fff", "#ff6b57"][i % 3]; c.globalAlpha = 1 - u; c.fillRect(bx * q + Math.cos(a) * r, (by - 40) * q + Math.sin(a) * r + u * u * 20, 4, 4); } c.globalAlpha = 1; } }
    },
  };
  function ballUp(T) { const a = where(G.ball, T); return a ? a[3] : 0; }
}

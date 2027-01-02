// ⚽🎉 Goal celebrations for SmallBall Soccer (soccer page only; off: sbx-features.socgoals = false). Benton, Jan 1, 2027: "start coming up with celebrations for goals", "Slides, classic soccer stuff".
// After a goal the ball is dead for almost ten seconds. In that time a close-up by the corner flag plays over the match window, then hands back before the kick-off, so it never covers play.
// It is a pure function of the match clock (soccer.time minus the goal), so pause, the slider and 2x just work and a live match is never held up. Nothing is changed on SmallBall.
// The men: SmallBall's own soccer man in 24 poses it doesn't have, drawn in Gemini on the same pixel grid in the page's own colors; suit() dresses them with the same sums the page uses.
(() => {
  if (!/^\/soccer/.test(location.pathname)) return;
  const ART = {"pal": [[0, 0, 0], [20, 20, 20], [22, 25, 44], [30, 32, 29], [29, 33, 38], [28, 34, 56], [33, 29, 24], [33, 30, 35], [39, 36, 28], [43, 42, 41], [25, 29, 67], [29, 35, 75], [43, 48, 81], [44, 51, 111], [59, 67, 58], [60, 67, 73], [61, 66, 104], [61, 65, 120], [68, 59, 51], [67, 60, 70], [66, 61, 86], [64, 62, 99], [79, 70, 58], [96, 78, 62], [97, 84, 62], [81, 81, 78], [80, 79, 110], [91, 99, 89], [93, 98, 101], [92, 97, 118], [105, 89, 76], [102, 90, 107], [116, 101, 85], [112, 113, 110], [51, 59, 137], [58, 66, 150], [61, 70, 165], [78, 80, 142], [72, 81, 176], [92, 97, 134], [92, 98, 150], [92, 98, 184], [100, 92, 134], [97, 93, 154], [97, 94, 162], [96, 95, 170], [115, 109, 141], [111, 109, 174], [79, 90, 200], [88, 99, 212], [90, 102, 225], [109, 112, 202], [123, 131, 122], [119, 128, 135], [123, 131, 131], [125, 130, 139], [126, 136, 131], [125, 129, 150], [125, 129, 168], [124, 130, 185], [137, 112, 90], [145, 120, 104], [160, 126, 102], [160, 126, 105], [160, 127, 119], [137, 120, 141], [144, 131, 116], [173, 139, 113], [192, 150, 125], [192, 152, 123], [193, 153, 124], [196, 154, 126], [198, 156, 126], [200, 157, 127], [143, 145, 143], [147, 142, 174], [151, 161, 149], [152, 160, 150], [154, 160, 153], [154, 161, 158], [155, 164, 153], [156, 161, 154], [156, 160, 156], [156, 162, 156], [158, 160, 157], [158, 160, 158], [158, 161, 159], [159, 160, 158], [159, 160, 159], [159, 161, 159], [156, 164, 154], [158, 164, 157], [158, 161, 168], [158, 161, 184], [174, 147, 142], [171, 150, 173], [164, 162, 157], [175, 175, 175], [158, 162, 210], [176, 157, 192], [175, 174, 205], [167, 172, 225], [190, 192, 190], [190, 192, 202], [196, 157, 132], [192, 159, 160], [210, 169, 140], [205, 175, 170], [229, 185, 151], [228, 188, 163], [225, 190, 177], [240, 191, 160], [196, 174, 193], [197, 182, 196], [210, 185, 194], [194, 192, 190], [213, 195, 188], [207, 207, 207], [208, 210, 232], [223, 224, 223], [223, 224, 233], [222, 224, 244], [224, 213, 205], [225, 221, 218], [226, 224, 222], [240, 240, 240]], "fr": [[26, 23, 10, 19], [21, 28, 13, 15], [30, 28, 10, 16], [30, 28, 9, 16], [38, 14, 6, 22], [17, 33, 15, 9], [15, 30, 16, 14], [32, 31, 8, 13], [24, 29, 13, 13], [22, 29, 14, 14], [17, 36, 15, 9], [17, 36, 16, 9], [20, 32, 14, 12], [22, 27, 12, 17], [15, 21, 17, 16], [14, 29, 17, 15], [26, 27, 11, 14], [20, 30, 12, 14], [11, 30, 18, 14], [20, 30, 14, 14], [27, 27, 10, 14], [21, 30, 12, 14], [12, 30, 18, 14], [20, 30, 14, 14]], "px": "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"};
  const KEY = "sbx-soc-goals", O = { on: true }, $ = (id) => document.getElementById(id);
  try { Object.assign(O, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) {}
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socgoals !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socgoals"); } catch (_) { return true; } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ── each man's skin color ── when a match is ready the page makes two lists of eleven names, then two lists of eleven skin numbers (home, away).
  // SmallBall's match player forgets to pass the skin on (fb() in its page, v0.9.62), so every man in a match comes out the same, number 2, though SmallBall sent the right ones with the match.
  // Here they are put back, by name, from that same answer: the field and the celebrations then show each man as his club page does. Once SmallBall fixes it, this changes nothing.
  let TONES = [[], []], NM = [], names = 0, pair = [], ROST = null;
  const get0 = window.fetch;
  window.fetch = function (u) {
    const p = get0.apply(this, arguments);
    try { if (/\/soccer\/api\/matches\/\d+$/.test(String((u && u.url) || u).split("?")[0])) p.then((r) => (r.ok ? r.clone().json() : null)).then((j) => { const r = j?.match?.rosters; if (r) ROST = [r.home, r.away].map((x) => (x?.men || []).map((m) => ({ name: m.name, skin: m.skin })));   /* nothing else is kept: that answer also holds the men's skills */ }).catch(() => {}); } catch (_) {}
    return p;
  };
  function real(o, nm, men) {
    if (!nm || !men) return; const left = men.slice(), got = nm.map((n) => { const i = left.findIndex((m) => String(m.name) === n); return i < 0 ? -1 : left.splice(i, 1)[0].skin ?? -1; }).map(Number);
    if (got.filter((v) => v >= 0).length < 8) return;   // another match's men: leave it
    got.forEach((v, i) => { if (v === 0 || v === 1 || v === 2 || v === 3) o[i] = v; });
  }
  const from0 = Array.from;
  Array.from = function (a, ...r) {
    const o = from0.call(this, a, ...r);
    try {
      if (a && a.length === 11 && !Array.isArray(a) && Object.keys(a).length === 1 && typeof r[0] === "function") {
        if (o.every((v) => typeof v === "string")) { names++; pair = []; NM = [...NM.slice(-1), o]; } else if (names >= 2 && o.every((v) => v === 0 || v === 1 || v === 2 || v === 3)) { real(o, NM[pair.length], ROST?.[pair.length]); pair.push(o); if (pair.length === 2) { TONES = pair; pair = []; names = 0; } }
      }
    } catch (_) {}
    return o;
  };

  // ── dressing a man ──
  const hsv = (r, g, b) => { const n = Math.max(r, g, b), l = n - Math.min(r, g, b); let h = 0; if (l) { h = r === n ? (g - b) / l : g === n ? 2 + (b - r) / l : 4 + (r - g) / l; h /= 6; if (h < 0) h += 1; } return [h, n ? l / n : 0, n / 255]; };
  const rgb = (h, s, v) => [5, 3, 1].map((q) => { const k = (q + (h % 1) * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); });
  const hex = (c) => { const m = /^#(..)(..)(..)$/.exec(c); return m ? m.slice(1).map((v) => parseInt(v, 16)) : (String(c).match(/\d+/g) || [200, 200, 200]).slice(0, 3).map(Number); };
  function suit(kit, tone) {
    const a = hsv(...hex(kit[0])), l = hsv(...hex(kit[1])), f = [0.52, 0.72, 1, 1.18][Math.max(0, Math.min(3, tone | 0))];
    return ART.pal.map((c) => { const [h, s, v] = hsv(...c);
      if (s < 0.07 || (h > 0.34 && s < 0.2)) return rgb(a[0], a[1] * (1 - 0.25 * Math.max(0, v - 0.75)), Math.min(1, a[2] * (0.25 + 0.85 * v)));
      if (h > 0.58 && h < 0.7) return rgb(l[0], l[1], Math.min(1, l[2] * Math.min(1, 0.35 + v * 0.95)));
      return f !== 1 && s > 0.12 && h < 0.14 ? rgb(h, Math.min(1, s * (f < 1 ? 1.12 : 0.9)), Math.min(1, v * f)) : c; });
  }
  let PX = null, P0 = [];
  async function open() { const b = Uint8Array.from(atob(ART.px), (c) => c.charCodeAt(0)); PX = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); let o = 0; for (const [w, h] of ART.fr) { P0.push(o); o += w * h; } }
  let cache = new Map();
  const UP = 4;   // each pixel is made 4x4 first, so close up a man looks like pixels with soft edges, as in the baseball scenes
  function sprite(kit, tone, p) {
    const k = kit + "/" + tone + "/" + p; let c = cache.get(k); if (c) return c;
    let pal = cache.get(kit + "/" + tone); if (!pal) cache.set(kit + "/" + tone, pal = suit(kit, tone));
    const [w, h] = ART.fr[p], s = document.createElement("canvas"); s.width = w; s.height = h; const g = s.getContext("2d"), d = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const q = PX[P0[p] + i]; if (q) d.data.set([...pal[q - 1], 255], i * 4); } g.putImageData(d, 0, 0);
    c = document.createElement("canvas"); c.width = w * UP; c.height = h * UP; const u = c.getContext("2d"); u.imageSmoothingEnabled = false; u.drawImage(s, 0, 0, w * UP, h * UP); cache.set(k, c); return c;
  }

  // ── small sums ──
  const C = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), seg = (t, a, b) => C((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, out = (k) => 1 - (1 - k) * (1 - k), io = (k) => k * k * (3 - 2 * k), hop = (t, per, h) => Math.abs(Math.sin(Math.PI * t / per)) * h;
  const rng = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const KNEES = 0, FISTS = 1, PLANE = 2, BELLY = 4, LEAP = 5, BABY = 6, SHIRT = 7, HUG = 8, HUG2 = 9, DANCE = 10, SKY = 12, BOW = 13, TUCK = 14, SAD = 15, RUN = 16;
  const stride = (x) => RUN + (((Math.floor(x / 9.5) % 8) + 8) % 8);

  // ── the celebrations ── x: pitch units from the corner flag, minus = back into the pitch; y: down from the touchline, toward us; z: off the ground.
  // A man is a function of time giving {p: pose, x, y, z, f: 1 = facing back into the pitch, r: turn in radians}. cam gives the middle of the view and how much height shows.
  // runs in from the pitch, gets to xe at te, then does what then(u) says
  const comes = (te, xe, y, then, v = 92) => (t) => { if (t < te) { const x = xe - v * (te - t); return { p: stride(x), x, y, z: 0 }; } return { x: xe, y, z: 0, ...then(t - te) }; };
  const jumps = (per, h = 9, p = LEAP) => (u) => ({ p, z: hop(u, per, h) });
  const SCENES = {
    knees: () => ({ len: 5.4, title: "Knee slide", men: [
      comes(0.95, -104, 8, (u) => ({ p: u < 0.85 ? KNEES : FISTS, x: -104 + 54 * out(C(u / 1.25)) })),
      comes(2.3, -84, 2, jumps(0.5)), comes(2.7, -24, 1, (u) => ({ p: SKY, f: 1, z: hop(u, 0.42, 6) })), comes(3.0, -140, 11, (u) => ({ p: FISTS, x: -140 + 24 * out(C(u / 0.7)) })) ],
      slides: [[0.95, 2.0, -104, 54, 8], [3.0, 3.6, -140, 24, 11]], cam: (t) => [mix(-96, -56, io(seg(t, 0.4, 2))), mix(150, 104, io(seg(t, 0.8, 2.2)))] }),
    belly: () => ({ len: 5.2, title: "Belly slide", men: [
      comes(0.9, -112, 9, (u) => ({ p: BELLY, x: -112 + 70 * out(C(u / 1.5)), z: u < 0.16 ? 7 * (1 - u / 0.16) : 0 })),
      comes(1.25, -130, 0, (u) => ({ p: BELLY, x: -130 + 66 * out(C(u / 1.5)), z: u < 0.16 ? 7 * (1 - u / 0.16) : 0 })),
      comes(1.5, -146, 19, (u) => ({ p: BELLY, x: -146 + 74 * out(C(u / 1.5)), z: u < 0.16 ? 7 * (1 - u / 0.16) : 0 })), comes(3.2, -106, 4, jumps(0.5)) ],
      slides: [[1.0, 2.2, -106, 66, 9], [1.4, 2.5, -124, 62, 0], [1.65, 2.8, -140, 70, 19]], cam: (t) => [mix(-106, -62, io(seg(t, 0.5, 2.3))), mix(150, 112, io(seg(t, 0.8, 2.4)))] }),
    plane: () => { const at = (t) => { const s = t - 1.15, a = s * 1.75; if (s < 0) return { p: PLANE, x: -84 + 105 * s, y: 0, f: 0, r: Math.sin(t * 6) * 0.1, z: hop(t, 0.2, 2.5) }; return { p: PLANE, x: -84 + 60 * Math.sin(a), y: 11 * (1 - Math.cos(a)), f: Math.cos(a) < 0 ? 1 : 0, r: Math.sin(a) * 0.2 * (Math.cos(a) < 0 ? 1 : -1) + 0.06, z: hop(t, 0.2, 2.5) }; };
      return { len: 5.6, title: "Airplane", men: [at, (t) => at(t - 0.42), (t) => at(t - 0.84)], slides: [], cam: (t) => [mix(-96, -74, io(seg(t, 0.3, 1.8))), mix(150, 122, io(seg(t, 0.5, 2)))] }; },
    flip: () => ({ len: 5.4, title: "Somersault", men: [ (t) => { const J = [[0.8, 1.35, -150, -104], [1.5, 2.05, -94, -48]];
        for (const [a, b, x0, x1] of J) if (t >= a && t < b) { const k = (t - a) / (b - a); return { p: k > 0.1 && k < 0.9 ? TUCK : stride(3), x: mix(x0, x1, k), y: 6, z: 96 * k * (1 - k), r: k > 0.1 && k < 0.9 ? Math.PI * 2 * (k - 0.1) / 0.8 : 0 }; }
        if (t < 0.8) return { p: stride(-150 - 92 * (0.8 - t)), x: -150 - 92 * (0.8 - t), y: 6, z: 0 }; if (t < 1.5) return { p: stride(t * 92), x: mix(-104, -94, seg(t, 1.35, 1.5)), y: 6, z: 0 };
        return { p: t < 2.3 ? SKY : LEAP, x: -48, y: 6, z: t < 2.3 ? 0 : hop(t - 2.3, 0.55, 13) }; },
      comes(2.9, -74, 1, (u) => ({ p: HUG, z: hop(u, 0.5, 5) })), comes(3.2, -96, 10, jumps(0.46)) ],
      slides: [[1.33, 1.5, -104, 8, 6], [2.03, 2.2, -48, 8, 6]], cam: (t) => [mix(-128, -56, io(seg(t, 0.5, 2.1))), mix(150, 112, io(seg(t, 1.2, 2.5)))] }),
    dance: () => { const d = (k) => (u, t) => ({ p: DANCE + (Math.floor((t - 1.1) / 0.3 + k) & 1), z: hop(t - 1.1, 0.3, 3) }), m = (te, xe, y, k) => (t) => t < te ? comes(te, xe, y, () => 0)(t) : { x: xe + Math.sin((t - 1.1) * Math.PI / 0.6) * 2, y, ...d(k)(0, t) };
      return { len: 5.6, title: "Corner flag dance", men: [m(1.1, -17, 7, 0), m(1.9, -47, 3, 0), m(2.3, -77, 9, 0)], slides: [], cam: (t) => [mix(-92, -38, io(seg(t, 0.2, 1.3))), mix(150, 100, io(seg(t, 0.8, 2)))] }; },
    baby: () => { const m = (te, xe, y) => (t) => t < te ? comes(te, xe, y, () => 0)(t) : { p: BABY, x: xe + Math.sin(t * 5.2) * 2.5, y, r: Math.sin(t * 5.2) * 0.13, z: 0 };
      return { len: 5.2, title: "Rock the baby", men: [m(1.0, -38, 7), m(1.6, -68, 5), m(2.0, -98, 8)], slides: [], cam: (t) => [mix(-96, -66, io(seg(t, 0.2, 1.6))), mix(150, 106, io(seg(t, 0.8, 2.2)))] }; },
    pile: () => { const on = (te, xe, z, f) => (t) => { const j = te - 0.32; if (t < j) return comes(j, xe - 30, 8, () => 0)(t); const k = seg(t, j, te); return k < 1 ? { p: HUG, x: mix(xe - 30, xe, k), y: 8.1, z: mix(0, z, k) + 50 * k * (1 - k), r: 0.9 * k } : { p: BELLY, x: xe, y: 8 + z / 50, f, z: z + hop(t - te, 0.34, 2.2) * (1 - seg(t, te, te + 1)), r: f ? -0.07 : 0.07 }; };
      return { len: 6, title: "Pile-on", men: [comes(0.9, -106, 8, (u) => ({ p: BELLY, x: -106 + 52 * out(C(u / 1.1)), z: u < 0.16 ? 7 * (1 - u / 0.16) : 0 })), on(2.1, -52, 8, 1), on(2.6, -56, 16, 0), on(3.1, -51, 24, 1), comes(3.3, -94, 3, jumps(0.46)), comes(3.6, -16, 2, (u) => ({ p: SKY, f: 1, z: hop(u, 0.4, 7) }))],
        slides: [[1.0, 2.0, -100, 46, 8]], cam: (t) => [mix(-96, -55, io(seg(t, 0.4, 2))), mix(150, 108, io(seg(t, 0.9, 2.6)))] }; },
    shirt: () => ({ len: 5.6, title: "Shirt over the head", men: [ (t) => t < 1 ? comes(1, -122, 8, () => 0)(t) : { p: SHIRT, x: -122 + 76 * io(seg(t, 1, 3.6)), y: 8 + Math.sin(t * 2.4) * 5, f: Math.floor(t / 0.21) & 1, r: Math.sin(t * Math.PI / 0.21) * 0.07, z: hop(t, 0.21, 3.5) },
      comes(3.7, -72, 2, (u) => ({ p: HUG, z: hop(u, 0.5, 4) })), comes(4.0, -98, 11, jumps(0.46)) ], slides: [], cam: (t) => [mix(-116, -58, io(seg(t, 0.8, 3.4))), mix(150, 108, io(seg(t, 0.8, 2)))] }),
    bow: () => { const m = (i) => (t) => { const te = 0.9 + i * 0.2, xe = -18 - i * 30; if (t < te) return comes(te, xe, 6, () => 0)(t); const q = t - 1.9 - i * 0.1, b = (q > 0 && q < 0.95) || (q > 1.75 && q < 2.7); return { p: q < 0 ? RUN + 2 : b ? BOW : SKY, x: xe, y: 6, z: 0 }; };
      return { len: 5.6, title: "Take a bow", men: [0, 1, 2, 3].map(m), slides: [], cam: (t) => [mix(-100, -60, io(seg(t, 0.2, 1.6))), mix(150, 116, io(seg(t, 0.8, 2.2)))] }; },
    sky: () => ({ len: 5.4, title: "Point to the sky", men: [ comes(1.1, -54, 7, (u) => ({ p: SKY, z: u > 2 ? hop(u, 0.5, 4) : 0 })), (t) => { const j = 2.5; if (t < j) return comes(j, -88, 7.5, () => 0)(t); const k = seg(t, j, j + 0.35); return { p: k < 1 ? HUG : HUG2, x: mix(-88, -69, k), y: 7.5, z: 36 * k * (1 - k) + (k < 1 ? 0 : hop(t, 0.5, 4)) }; },
      comes(3.1, -98, 2, jumps(0.5)), comes(3.3, -22, 2, (u) => ({ p: LEAP, f: 1, z: hop(u, 0.44, 8) })) ], slides: [], cam: (t) => [mix(-96, -58, io(seg(t, 0.2, 1.7))), mix(150, 104, io(seg(t, 0.8, 2.4)))] }),
    sad: () => ({ len: 3.6, sad: 1, title: "Own goal", men: [ () => ({ p: SAD, x: -96, y: 16, z: 0 }), () => ({ p: SAD, x: -142, y: 2, z: 0, f: 1 }) ], slides: [], cam: (t) => [-102, mix(140, 92, io(seg(t, 0.2, 3.4)))] }),
  };
  const BIG = ["pile", "shirt"], USUAL = ["knees", "belly", "plane", "flip", "dance", "baby", "sky", "bow", "knees", "belly"];

  // ── which one ── worked out from the match itself, so everybody who watches it sees the same. No party twice in a row; the big ones are for a man's third goal and a late goal that levels it or wins it.
  let PLAN = null, of = null;
  function plan(s) {
    const tp = s.tape; if (tp === of) return PLAN; of = tp; PLAN = []; const T = tp.times, W = 114, by = {}, n = [0, 0], end = tp.length || T[T.length - 1]; let was = "";
    for (const g of s.goals) {
      const i = Math.max(0, T.findIndex((v) => v >= g.t)), side = g.home ? 0 : 1, own = !(g.man >= 0), d = n[side] - n[1 - side], rnd = rng(Math.round(g.t) * 31 + (g.man | 0) * 977 + 7); rnd(); rnd(); n[side]++;
      const hat = !own && (by[side + "/" + g.man] = (by[side + "/" + g.man] || 0) + 1) === 3, late = g.t > end * 0.88 && (d === 0 || d === -1), L = (hat || late ? BIG : USUAL).filter((k) => k !== was);
      const kind = window.__sbxGoalPick || (own ? "sad" : L[Math.floor(rnd() * L.length)]); was = kind;
      // it has to be over before the next kick-off
      const next = (tp.moments || []).find((m) => m.t > g.t + 2500 && /^(kick|got|start)$/.test(m.what)), who = own ? 1 - side : side, pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((m) => m !== g.man); for (let q = pool.length - 1; q > 0; q--) { const j = Math.floor(rnd() * (q + 1)); [pool[q], pool[j]] = [pool[j], pool[q]]; }
      { const seen = [0, 0, 0, 0], T = (m) => TONES[who]?.[m] ?? 2; if (!own) seen[T(g.man)]++; for (let q = 0; q < pool.length; q++) { let b = q; for (let j = q; j < pool.length; j++) if (seen[T(pool[j])] < seen[T(pool[b])]) b = j; seen[T(pool[b])]++; pool.splice(q, 0, pool.splice(b, 1)[0]); } if (own) pool.push(pool.shift()); }   // the mates who run in are a mix of the club's own men
      const S = SCENES[kind](); S.a = g.t + 1100; S.len = Math.min(S.len * 1000, (next ? next.t : end) - S.a - 500); S.side = who; S.man = [own ? pool.pop() : g.man, ...pool]; S.dir = tp.frames[i * W] >= 0 ? 1 : -1; S.seed = Math.round(g.t); S.kind = kind; if (S.len > 2800 && g.man !== 0) PLAN.push(S);
    }
    return PLAN;
  }

  // ── drawing ──
  const FX = 867, FY = 217.3, MID = 474;   // the far corner flag on the page's pitch (951 x 651); the left one is its mirror
  let cv = null, sig = "", bits = null;
  const kits = () => ["hnc", "vnc"].map((id, i) => { const c = ($(id)?.style.background || "").match(/#[0-9a-f]{6}|rgba?\([^)]*\)/gi) || []; return [c[0] || ["#d7192d", "#1d4fb8"][i], c[c.length - 1] || "#ffffff"]; });
  const GROUND = { beach: ["#e6c88f", "#d2ab6b", "#f1dcae", "#c1965a"], street: ["#8f8b88", "#6c6967", "#aaa6a2", "#545150"], "": ["#4f8f40", "#2f6a28", "#6aa84f", "#8a5a30"] };
  let seen = [0, 1];   // the part of the match window that is on the screen: where it starts and how tall it is, in canvas dots
  function paint(S, t) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, art = window.__sbxPitchArt?.(), K = kits(), kit = K[S.side], D = S.dir, X = (x) => D > 0 ? FX + x : 2 * MID - FX - x;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (!art?.img) return;
    // the wipe: two bands in the club's colors, in and out
    const a = 420, k = t < a ? t / a : t > S.len - a ? 1 + (t - S.len + a) / a : 1, q = k > 1 ? k - 1 : k, sl = H * 0.35, bw = W * 0.09, e = mix(-sl - bw * 2, W + sl + bw * 2, io(q)), poly = (x0, x1) => { g.beginPath(); g.moveTo(x0 + sl, 0); g.lineTo(x1 + sl, 0); g.lineTo(x1 - sl, H); g.lineTo(x0 - sl, H); g.closePath(); };
    const wipe = k !== 1; g.save(); if (wipe) { k < 1 ? poly(-W * 2, e - bw) : poly(e + bw, W * 3); g.clip(); }
    // the camera: never past the edge of the picture
    let [cx, vh] = S.cam(t / 1000); vh *= W / H < 1.25 ? 1.2 : 1; const iw = art.img.width / art.k, z = seen[1] / vh, hw = Math.min(W / z, iw) / 2, sz = Math.max(z, W / iw); cx = C(X(cx), -art.ox + hw, iw - art.ox - hw); const up0 = (seen[0] + seen[1] * 0.64) / sz, cy = Math.max(FY - up0, 2) + H / sz / 2;   // the ground sits low in the part of the window that is on the screen
    g.translate(W / 2, H / 2); g.scale(sz, sz); g.translate(-cx, -cy); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(art.img, -art.ox, 0, iw, art.img.height / art.k);
    let skin = ""; if (art.ox) try { skin = localStorage.getItem("sbx-soc-pitch") || "beach"; if (/^[{"]/.test(skin)) { const j = JSON.parse(skin); skin = j.skin ?? j; } } catch (_) {}
    const dirt = GROUND[skin] || GROUND[""], s = t / 1000, rnd = rng(S.seed + 3);
    // marks a slide leaves behind
    for (const [t0, t1, x0, d, y] of S.slides) { const u = out(seg(s, t0, t1)); if (u > 0) { g.globalAlpha = 0.2; g.fillStyle = dirt[3]; const p = X(x0), r = X(x0 + d * u); g.fillRect(Math.min(p, r), FY + y - 1.6, Math.abs(r - p), 1.1); g.fillRect(Math.min(p, r), FY + y + 0.3, Math.abs(r - p), 1.1); g.globalAlpha = 1; } }
    const L = S.men.map((f, i) => ({ ...f(s), i })); for (const m of L) m.Y = FY + m.y;
    g.fillStyle = "#000"; for (const m of L) { const w = m.p === BELLY ? 17 : m.p < 2 ? 12 : 9, n = 1 - C(m.z / 50) * 0.5; g.globalAlpha = 0.26 * n; g.beginPath(); g.ellipse(X(m.x), m.Y - 0.9, w * n, 2.5 * n, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    const flag = () => { const x = X(0), y = FY; g.globalAlpha = 0.25; g.fillStyle = "#000"; g.fillRect(x - 5, y, 6, 1.2); g.globalAlpha = 1; g.fillStyle = "#f6f3e8"; g.fillRect(x - 0.7, y - 25, 1.4, 25.5); g.fillStyle = "#b9b3a2"; g.fillRect(x + 0.2, y - 25, 0.5, 25.5); g.fillStyle = kit[0]; for (let i = 0; i < 12; i++) { const h = 8 * (1 - i / 14), w = Math.sin(s * 7 - i * 0.55) * i * 0.1; g.fillRect(x + D * (0.7 + i) - (D < 0 ? 1 : 0), y - 25 + w + (8 - h) / 2, 1.1, h); } };
    const man = (m) => { const c = sprite(kit, TONES[S.side]?.[S.man[m.i]] ?? 2, m.p), [w, h, x0, y0] = ART.fr[m.p], low = m.p === TUCK || m.p === BELLY || m.p < 2 || m.p === LEAP || m.p === HUG, hy = low ? h : 44 - y0, left = (m.f ? 1 : 0) ^ (D < 0 ? 1 : 0), mid = m.p === TUCK || m.p === BELLY ? h / 2 : 0;
      g.save(); g.translate(X(m.x), m.Y - m.z - mid); if (left) g.scale(-1, 1); if (m.r) g.rotate(m.r); g.drawImage(c, x0 - 24, mid - hy, w, h); g.restore(); };
    let up = false; for (const m of L.sort((p, r) => p.y - r.y)) { if (!up && m.y > 0) { flag(); up = true; } man(m); } if (!up) flag();
    // what a slide throws up
    for (const [t0, t1, x0, d, y] of S.slides) for (let i = 0; i < 46; i++) { const b = t0 + rnd() * (t1 - t0) * 0.75, vx = (0.35 + rnd()) * 46, vz = 22 + rnd() * 44, off = rnd() * 7, c = rnd() * 4 | 0, r = rnd() < 0.4 ? 1.7 : 1, u = s - b, x = x0 + d * out(seg(b, t0, t1)) + 8; const zz = vz * u - 95 * u * u; if (u < 0 || zz < 0) continue; g.fillStyle = dirt[c]; g.fillRect(X(x + vx * u), FY + y + off - 3 - zz, r, r); }
    // paper in the club's colors, out of the stands
    if (!S.sad) for (let i = 0; i < 90; i++) { const x = -190 + rnd() * 260, b = 1 + rnd() * 2.6, v = 15 + rnd() * 13, w = rnd() * 6, c = i & 1, y = -95 + (s - b) * v, land = -4 + rnd() * 40; if (s < b || y > land) continue; g.fillStyle = kit[c]; const r = Math.abs(Math.sin(s * 6 + w)); g.fillRect(X(x + Math.sin(s * 2 + w) * 5), FY + y, 1.5, 0.5 + r * 1.3); }
    g.restore();
    if (wipe) { poly(e - bw, e); g.fillStyle = kit[0]; g.fill(); poly(e, e + bw); g.fillStyle = kit[1]; g.fill(); }
  }

  // ── on the match page ──
  const gone = () => { if (cv && !cv.hidden) { cv.hidden = true; sig = ""; } };
  function frame() {
    requestAnimationFrame(frame);
    const s = window.soccer, m = $("match"); if (!PX || !O.on || !m || m.hidden || !s || calm.matches || !$("wait")?.hidden || !wanted() || (parseInt($("speed")?.textContent, 10) || 1) > 2) return gone();
    let S = null, t = 0; try { const ms = s.time; if (s.tape?.times?.length > 1) { S = plan(s).find((v) => ms >= v.a && ms < v.a + v.len); t = S ? ms - S.a : 0; } } catch (e) { if (!frame.bad) { frame.bad = 1; console.warn("[Club Kit] goal celebrations:", e.message); } }
    if (!S) return gone();
    const st = $("stage"); if (!st) return gone();
    if (!cv) { cv = document.createElement("canvas"); cv.id = "sbx-goalcam"; cv.hidden = true; cv.setAttribute("aria-hidden", "true"); }
    if (cv.previousSibling !== st) st.after(cv);   // right over the pitch and under SmallBall's own GOAL! line
    const r = [st.offsetLeft, st.offsetTop, st.clientWidth, st.clientHeight], q = Math.min(devicePixelRatio || 1, 1700 / Math.max(1, r[2]), 2), k = r.join() + q, vr = st.getBoundingClientRect(), y0 = C(-vr.top, 0, vr.height), y1 = C(innerHeight - vr.top, 0, vr.height), full = y1 - y0 < vr.height * 0.45, now = [y0 | 0, y1 | 0] + "/" + S.a + "/" + Math.round(t) + "/" + k; if (now === sig) return;
    if (cv.dataset.k !== k) { cv.dataset.k = k; cv.style.cssText = `position:absolute;left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px;pointer-events:none`; cv.width = Math.round(r[2] * q); cv.height = Math.round(r[3] * q); }
    seen = full ? [0, cv.height] : [y0 * q, (y1 - y0) * q];
    if (cache.size > 900) cache = new Map();
    try { paint(S, t); cv.hidden = false; sig = now; } catch (e) { gone(); if (!frame.bad) { frame.bad = 1; console.warn("[Club Kit] goal celebrations:", e.message); } }
  }
  // the switch, beside the other soccer buttons
  let b = null;
  function button() {
    const slot = $("sbx-sc-slot") || document.querySelector("#match .bar"); if (!slot || !wanted()) return b?.remove();
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "sbx-goalsb"; b.textContent = "Celebrations"; b.title = "Goal celebrations: a close-up by the corner flag after each goal, before the kick-off"; b.onclick = () => { O.on = !O.on; try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (_) {} button(); }; }
    b.setAttribute("aria-pressed", String(!!O.on)); if (b.parentNode !== slot) slot.append(b);
  }
  window.__sbxGoalScenes = () => Object.keys(SCENES);
  open().then(() => { requestAnimationFrame(frame); setInterval(button, 1000); }).catch((e) => console.warn("[Club Kit] goal celebrations:", e.message));
})();

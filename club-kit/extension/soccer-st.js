// ⚽ ST++ for soccer (Benton, Jan 1 2027: "Let's work on the next steps to bringing the full looks match from baseball St++. And this things Basically unusable
// on mobile"). Soccer's Standard Trainer laid out like baseball's ST++. On a computer: your club on the left, drills, buttons and the whole field in the
// middle, one Trainer's Assistant panel on the right (Benton, Jan 1: "Need to scroll down to see field, kinda chaotic still"). On a phone it all fits one screen.
//  - Everyone rests when the trainer opens (Benton, Jan 1: "Need to default men to rest all on open"); a switch in the settings turns that off.
//  - It only lays out and presses SmallBall's own things: the field, its buttons and its station buttons stay the page's own, hidden where this shows the same.
//  - Matches and every other page are left alone. Off switch: sbx-features.socst = false.
//  - DT++ (Benton, Jan 1: "Try to train a team and pick up any bugs we could smooth out and the. Work on DT++"): the same layout for the Deluxe Trainer, with its own
//    eleven stations. Fixes what was wrong there: Close covered RestAll and Positions on phones and iPads, the page slid sideways, and the field and the men never
//    fit one screen. ClipBoard, AutoTrain and the rest are still SmallBall's own buttons. Off switch: sbx-features.socdt = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocSt) return;
  const $ = (id) => document.getElementById(id), R = document.documentElement;
  const SK = [["runPower", "RUN", "Running"], ["kickPower", "KIK", "Kicking"], ["aim", "AIM", "Aiming"], ["dribble", "DRB", "Dribbling"], ["drive", "DRV", "Driving"], ["intercept", "INT", "Intercepting"], ["reaction", "REA", "Reaction"], ["jumpSkill", "JMP", "Jumping"], ["catchSkill", "CAT", "Catching"]];
  const TIER = ["#6b7280", "#a16207", "#cbd5e1", "#a3e635", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#facc15"], col = (v) => TIER[Math.max(0, Math.min(10, Math.floor(v / 10)))];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), last = (n) => n.trim().split(/\s+/).pop();
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socst !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socst"); } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const t = $("training"); return !!t && !t.hidden && !!t.querySelector(".yard.st") && !t.classList.contains("dtx"); };
  const isDT = () => { const t = $("training"); try { if (JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdt === false || (JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socdt")) return false; } catch (_) {} return !!t && !t.hidden && t.classList.contains("dtx"); };
  const press = (id) => { const b = $(id); if (b && !b.disabled) b.click(); };
  const phone = () => Math.min(innerWidth, screen.width || innerWidth) < 1000, A = () => isDT() ? DX : window.__sbxSocDrills || null;
  const sorts = { skill: { k: "", d: -1 }, gain: { k: "", d: -1 } };
  let shown = -1, kept = false, saidAt = 0, saidWhat = "", tab = "drill", lastPick = -1, lastDrill = "", arm = 0, seenAt = 0, open = false, head = false, full = false, busy = false, ses = null, mWay = null, mKey = "", mOrd = [], mAt = 0, mHold = 0;

  // ---- the Deluxe Trainer's own stations: id, icon, name, skills, how many fit (SmallBall's own numbers), color
  const DS = [["goal", "🧤", "Goal", ["jumpSkill", "catchSkill"], 1, "#ffa45c"], ["shot", "🎯", "Shots", ["aim", "kickPower"], 15, "#ffd34d"], ["play", "⚽", "Passing circle", ["kickPower", "aim", "intercept"], 15, "#5cc8ff"], ["drive", "🛡", "Keep the ball", ["drive", "dribble", "intercept"], 15, "#ff9ad5"], ["dribble1", "🔶", "Cones, left", ["dribble", "drive"], 1, "#fb923c"], ["dribble2", "🔶", "Cones, right", ["dribble", "drive"], 1, "#fdba74"], ["wall", "🧱", "Wall", ["kickPower", "aim"], 15, "#c4b5fd"], ["kick", "🚀", "Long kick", ["kickPower", "aim"], 1, "#fca5a5"], ["catch", "💥", "Ball cannon", ["intercept"], 3, "#86efac"], ["react", "⚡", "Quick feet", ["reaction"], 3, "#fde047"], ["run", "🏃", "Track", ["runPower"], 15, "#f0abfc"]];
  const DX = { picking: true, aim: "shot", note: "", last: false, id: "dt",
    slots: () => { const t = T(), at = t.club.men.map((_, i) => t.field.station(i)); return DS.map(([v, icon, name, reps, max, c]) => ({ v, icon, name, reps, max, col: c, men: at.flatMap((s, i) => s === v ? [i] : []) })); },
    spot: (i) => { const s = T().field.station(i); return s === "rest" ? "" : s; },
    place(i, v) { const t = T(), m = t.club.men[i], z = DX.slots().find((x) => x.v === v); DX.note = ""; if (!m) return false;
      if (z && !z.men.includes(i)) { if (m.tp < 1) { DX.note = last(m.name) + " has no TP left. Let him rest."; return false; } if (v === "goal" && z.men.length) { const o = z.men[0], f = t.field; f.go(i, "goal"); setTimeout(() => { if (T()?.field === f && T().club.men[i] === m) { f.go(o, "rest"); later(); } }, 350); return true; }   // a new keeper: the old one rests
        if (z.men.length >= z.max) { DX.note = `${z.name} is full (${z.max === 1 ? "one man" : z.max + " men"}). Take someone out first.`; return false; } }
      const s = document.querySelector(`#dtsquad [data-send="${i}"]`); if (v !== "rest" && s) { s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); } else { const b = document.querySelector(`#dtsquad [data-rest="${i}"]`); b && v === "rest" ? b.click() : t.field.go(i, v); }
      later(); return true; },
    fill() { DX.note = ""; press("dtpos"); later(); }, clear() { DX.note = ""; press("dtrest"); later(); }, again() {},
    guide: () => ({ name: "Stations", tip: "Every station trains its own skills.", use: ["Pick a man and his card opens. Then pick a station in the Send panel or on the field. He goes nowhere until you do.", "With nobody picked, press any station to zoom in. Swipe the grass for the next one, and tap it again for the whole field.", "Positions sends everyone to a station at once.", "ClipBoard plans each man's day, ten balls to a man. AutoTrain then moves the men for you."] }) };

  // ---- this practice: what each man had when the trainer opened, TP spent and skills gained since
  const key = (c) => c.name + "|" + c.men.map((m) => m.name).join();
  function session(c) {
    const k = key(c); if (ses?.k !== k) ses = { k, at: Date.now(), spent: 0, log: [], men: c.men.map((m) => ({ s: { ...m.skill }, tp: m.tp, f: Object.fromEntries(SK.map(([x]) => [x, Math.floor(m.skill[x])])) })) };
    c.men.forEach((m, i) => { const o = ses.men[i]; if (m.tp < o.tp) ses.spent += o.tp - m.tp; o.tp = m.tp;
      for (const [x, , nm] of SK) { const f = Math.floor(m.skill[x]); if (f > o.f[x]) ses.log.unshift([m.name, nm, f]); o.f[x] = f; } });
    ses.log.length = Math.min(ses.log.length, 12);
  }
  const up = (m, i, x) => m.skill[x] - ses.men[i].s[x], gain = (m, i) => SK.reduce((a, [x]) => a + up(m, i, x), 0);
  // where a man is, in words: his group when a drill is on
  const where = (i) => { const s = T().field.station(i), v = A()?.picking && A().spot(i), z = v && A().slots().find((x) => x.v === v); return z ? (z.v === "g0" && z.men.length > 1 ? (z.men[0] === i ? "Shooting" : "On deck") : z.name) : s === "goal" ? "Goal" : s === "rest" ? "Resting" : isDT() ? "Waiting for a station" : "Open play"; };
  // the places you can send him
  const spots = () => [...(A() ? A().slots().map((z) => [z.v, z.icon, z.name]) : [["goal", "🧤", "Goal"], ["play", "⚽", "Open play"]]), ["rest", "😴", "Rest"]];
  function send(to) {
    const t = T(), i = t.ground.selected; if (!(i >= 0)) return;
    if (A()) A().place(i, to); else document.querySelector(`#stations [data-s="${to}"]`)?.click(); later();
  }
  const later = () => setTimeout(draw, 250);

  // how big the men are drawn. SmallBall keeps them the same size on every screen, so on a phone's small field they look huge. Large = SmallBall's own
  const SZ = [["S", "Small", 1.05], ["M", "Medium", 1.5], ["L", "Large", 2]];
  const size = () => { let v = ""; try { v = localStorage.getItem("sbx-socsz") || ""; } catch (_) {} return SZ.find((z) => z[0] === v) || SZ[innerWidth < 600 || innerHeight < 500 ? 0 : 2]; };
  function men(g, k) {
    try { if (k === 2 && !(cam.on && g.look?.zoom > 1.02)) { if (g._sz) { g._sz = 0; g.native = true; g.men = 1; } return; }
      const w = g.canvas.getBoundingClientRect().width; if (!w) return; g._sz = k; g.native = false; g.men = k * Math.max(1, Math.round(g.canvas.width / w)) / g.base() / (cam.on ? Math.max(1, g.look?.zoom || 1) ** .35 : 1); } catch (_) {}
  }

  // 🥧 baseball's TP pies and gold selector (Benton, Jan 1: "bringing same rotating tp pies and selector icons over from baseball"). SmallBall's own field only turns a
  // pie under the man you picked; here every man has one, and the picked man also gets the gold ring and the bobbing arrow. Drawn on the grass, straight after
  // SmallBall's field picture and before any man, so nothing ever covers a player. Numbers are the same TP SmallBall uses. Off: sbx-socpies = "0".
  const piesOn = () => { try { return localStorage.getItem("sbx-socpies") !== "0"; } catch (_) { return true; } };
  let pieOn = piesOn();
  function pies(g, f, e, tp, subs) {
    const c = g.g, W = g.canvas.width, b = g.canvas.getBoundingClientRect(); if (!b.width) return;
    const d = W / b.width, I = g.menNow || g.men || 1, rr = Math.max(11 * I, 13 * Math.max(1, Math.round(d)) / g.k), turn = (e / 2400 % 1) * Math.PI * 2 - Math.PI / 2, ph = (Math.sin(e / 180) + 1) / 2, n = window.trainer?.club?.men?.length || 15;
    const arc = (R0, fill, line, w) => { c.beginPath(); c.arc(0, 0, R0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } };
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (f.who(a) === g.selected) - (f.who(b) === g.selected));   // the picked man's ring goes on top of the others' pies
    for (const i of order) {
      const at = g.at(f, i); if (!at) continue; const q = g.client(at[0], at[1]), x = ((q[0] - b.left) * d - g.ox) / g.k, y = ((q[1] - b.top) * d - g.oy) / g.k;
      const man = f.who(i), p = Math.max(0, Math.min(1, (+tp(man) || 0) / 100)), sel = man === g.selected; if (!isFinite(x) || !isFinite(y)) continue;
      c.save(); c.translate(x, y - .5); c.scale(1, .5); c.globalAlpha = .92; arc(rr * 1.1, "rgba(0,0,0,.45)");
      if (p >= .01) { c.fillStyle = p > .3 ? "#3fbf5a" : "#e7b43a"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, rr, turn, turn + Math.PI * 2 * p); c.closePath(); c.fill(); } else arc(rr * .93, "", "#ff8a2a", rr * .14);
      if (!sel && subs?.has?.(man)) arc(rr * 1.1, "", "rgba(120,180,255,.95)", rr * .13);   // SmallBall's blue mark for the four on the bench, as a rim round the pie
      if (sel) { const R1 = rr * (1.28 + .14 * ph); c.globalAlpha = 1; c.shadowColor = "rgba(255,215,60,.95)"; c.shadowBlur = (10 + 8 * ph) * d; arc(R1, "", "#ffd23a", rr * (.25 + .1 * ph)); c.shadowBlur = 0; arc(R1, "", "#fff", rr * .085); }
      c.restore();
      if (sel) { const k = Math.max(I, 1.1 * d / g.k), top = y - 27 * I - 8 - (g.tag ? 30 * d / g.k : 12) - (4 + 5 * ph) * k; c.save(); c.translate(x, top); c.scale(.8 * k, .8 * k); c.fillStyle = "#ffd23a"; c.strokeStyle = "rgba(60,30,0,.85)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.lineTo(0, 2); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    }
  }
  // 🔢 every man has his own numbered spot to rest at, by squad number, like baseball's Deluxe Trainer (Benton, Jan 1: "Assign men rest areas like baseball as well").
  // SmallBall sends a resting man to a random place in its rest area; this only changes which place. Off: sbx-soc-roomy = "0"
  const roomy = () => { try { return localStorage.getItem("sbx-soc-roomy") !== "0"; } catch (_) { return true; } }, seated = new WeakSet(); let roomOn = roomy();
  function seats(f) {
    if (f._sbxSeats) return f._sbxSeats; let o; try { o = f.outline("rest"); } catch (_) {} if (!o?.length) return []; const xs = o.map((p) => p[0]), ys = o.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const two = x1 - x0 < 80; return f._sbxSeats = Array.from({ length: 15 }, (_, i) => two ? [x0 + 2.2 + i * (x1 - x0 - 4.4) / 14, i % 2 ? y0 + .8 : y1 - 2.6] : [x0 + 2.5 + i * (x1 - x0 - 5) / 14, (y0 + y1) / 2]);   // the small rest area holds two staggered rows, the Deluxe Trainer's one long one
  }
  function seatHook(f) {
    const act = f?.drills; if (!act || seated.has(act) || typeof act.zoneRest !== "function") return; seated.add(act); const own = act.zoneRest;
    act.zoneRest = function (m, e) {
      try { const h = roomOn && seats(f)[[...Array(15).keys()].find((i) => f.body(f.bodyOf(i)) === m)], p = m.getD2(); if (!h || !this.restZone) return own.call(this, m, e); const x = p.getX() / 16777216 - h[0], y = p.getY() / 16777216 - h[1];
        if (Math.hypot(x, y) < .9) m.beReady(); else { const C = Object.getPrototypeOf(p).constructor; m.runTo_1(new C().$D2_2(Math.round(h[0] * 16777216), Math.round(h[1] * 16777216))); const b = this.petCoach_.ballTakenBy_1(m); if (b) b.stop(); } } catch (_) { return own.call(this, m, e); }
    };
  }
  // when the trainer opens they start at their spots. Walking there would count as Running and Reaction practice and cost TP
  function seatAll(t) {
    const f = t?.field; if (!roomOn || !f || typeof f.point !== "function") return; seatHook(f); const l = seats(f);
    for (let i = 0; i < l.length; i++) try { const m = f.body(f.bodyOf(i)); m.beReady(); m.moveTo_1(f.point(l[i][0], l[i][1])); } catch (_) {}
  }
  function seatNumbers(g, f) {
    const c = g.g, b = g.canvas.getBoundingClientRect(); if (!b.width) return; const d = g.canvas.width / b.width, I = g.menNow || g.men || 1, rr = Math.max(8 * I, 9 * d / g.k);
    c.save(); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `800 ${rr * 1.05}px Inter,system-ui,sans-serif`;
    seats(f).forEach((p, i) => { const q = g.client(p[0], p[1]), x = ((q[0] - b.left) * d - g.ox) / g.k, y = ((q[1] - b.top) * d - g.oy) / g.k; c.save(); c.translate(x, y); c.scale(1, .6); c.beginPath(); c.arc(0, 0, rr, 0, 7); c.fillStyle = "rgba(0,0,0,.22)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = rr * .1; c.stroke(); c.fillStyle = "rgba(255,255,255,.85)"; c.fillText(i + 1, 0, rr * .06); c.restore(); }); c.restore();
  }
  // what each Deluxe Trainer station trains, on the grass under its name, as see-through as in the Standard Trainer (Benton, Jan 2: "Add skills trained to grsss below stations on DT too").
  // Written on the grass each time it is drawn, so men run over it and it is as sharp zoomed in as zoomed out. [x, y] = where SmallBall writes the name, down = how far under it, row = all on one line, side = beside it.
  // Never under 11px: where the whole field is too small for that (phones), the station you zoom in on says it. SmallBall's Signs button hides it along with the names
  const SIGN = { goal: [-47.2, 0], shot: [-39, 0], play: [0, 0, { down: 23 }], drive: [-11, -31, { row: 1 }], dribble1: [-18.5, 0], dribble2: [18.5, 0], wall: [41, 0], kick: [0, 45.5, { row: 1, down: 29 }], catch: [36, -29], react: [38, 33, { down: 28 }], run: [-20, -41.75, { side: 1 }] };
  function skillSigns(g) {
    const c = g.g, w = g.canvas.getBoundingClientRect().width, need = w ? 11 * g.canvas.width / w / g.k : 99, px = Math.max(10.5, need), only = need > 17.5 ? g.look?.zoom > 1.05 && cam.at : ""; if (only === false || need > 34 || !(g.signs || g.hand)) return;
    c.save(); c.globalAlpha = .5; c.font = `700 ${px}px Barlow,system-ui,sans-serif`; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.lineWidth = px * .2; c.strokeStyle = "rgba(0,0,0,.35)"; c.fillStyle = "#ffe9a8";
    for (const [id, , , reps] of DS) { const s = SIGN[id]; if (!s || (need > 17.5 && id !== only) || (g.allowed && !g.allowed.has(id))) continue; const n = (385 - s[1]) / 385, x = 474 + s[0] * 8.6508 * n + (id === "goal" || id === "shot" ? Math.min(9, (px - 10.5) * 1.6) : 0), y = 411 - s[1] * 6.0938 * n, o = s[2] || {}, t = reps.map(nm); c.textAlign = o.side ? "left" : "center";
      (o.row || o.side ? [t.join(" · ")] : t).forEach((l, i) => { const low = (g.canvas.height - g.oy) / g.k - 7, cut = o.side && y > low, X = x + (o.side && !cut ? 18 : 0), Y = o.side ? Math.min(low, y - 2) : y + (o.down || 11) + (px - 10.5) * .8 + i * px * 1.1; if (cut && cam.at !== "run") return; if (cut) l = `Track: ${l}`; c.strokeText(l, X, Y); c.fillText(l, X, Y); }); }
    c.restore();
  }
  const pied = new WeakSet(), NONE = new Set();
  function pieHook(g) {
    if (!g || pied.has(g) || typeof g.draw !== "function" || typeof g.at !== "function" || typeof g.client !== "function" || !g.g) return; pied.add(g); const dr = g.draw, un = g.under;
    // zoomed in, a man is bigger than the spot SmallBall lets you grab him by. Grow it with him
    if (typeof un === "function") g.under = function (f, x, y, q, ...a) { const w = this.canvas.getBoundingClientRect().width; return un.call(this, f, x, y, cam.on && w ? Math.max(q, Math.min(60, 13 * (this.menNow || 1) * this.k * w / this.canvas.width)) : q, ...a); };
    g.draw = function (f, e, nm, al, tp, ...a) {
      try { camTick(g); } catch (_) {}
      const dt = isDT(); if (!(pieOn || roomOn || dt) || typeof tp !== "function") return dr.call(this, f, e, nm, al, tp, ...a);
      const c = this.g, pic = this.painting, subs = this.bench; let done = false;
      c.drawImage = function (im, ...z) { CanvasRenderingContext2D.prototype.drawImage.call(c, im, ...z); if (!done && im === pic) { done = true; delete c.drawImage; try { if (roomOn) seatNumbers(g, f); if (dt) skillSigns(g); if (pieOn) { pies(g, f, e, tp, subs); g.bench = NONE; } } catch (_) {} } };
      try { return dr.call(this, f, e, nm, al, tp, ...a); } finally { delete c.drawImage; this.bench = subs; }
    };
  }

  // 🔍 the Deluxe Trainer's camera (Benton, Jan 1: "A zoom and swipe option between stations for DT definitely needed"). Tap a station on the grass to zoom in, swipe the
  // grass to the next one, tap the grass again for the whole field. Men and balls are still SmallBall's to carry: this only moves SmallBall's own view (ground.look)
  const cam = { on: false, at: "", drag: null, pts: new Map(), pinch: 0, box: null, key: "", t: 0, tap: 0, wh: 0 };
  const CAMS = DS.filter((z) => z[0] !== "run").map((z) => z[0]);   // the track runs round everything, so it is the whole field
  const shape = (id) => { try { const o = T().field.outline(id); return o?.length ? o : null; } catch (_) { return null; } };
  function spotBox(g, id) {   // a station on SmallBall's field picture, in the picture's own pixels
    const o = shape(id), b = g.canvas.getBoundingClientRect(); if (!o || !b.width || !g.k) return null; const d = g.canvas.width / b.width;
    const q = o.map((p) => { const c = g.client(p[0], p[1]); return [((c[0] - b.left) * d - g.ox) / g.k, ((c[1] - b.top) * d - g.oy) / g.k]; }), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }
  const mid = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const inside = (o, x, y) => { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > y) !== (o[j][1] > y) && x < (o[j][0] - o[i][0]) * (y - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; };
  const stationUnder = (cx, cy) => { const g = T().ground, b = g.canvas.getBoundingClientRect(), [x, y] = g.grass(cx - b.left, cy - b.top); return CAMS.find((id) => { const o = shape(id); return o && inside(o, x, y); }) || ""; };
  const near = (cx, cy) => { const s = stationUnder(cx, cy); if (s) return s; const g = T().ground; let to = "", best = 1e9; for (const id of CAMS) for (const p of shape(id) || []) { const c = g.client(p[0], p[1]), d = Math.hypot(c[0] - cx, c[1] - cy); if (d < best) { best = d; to = id; } } return to; };
  function camGo(id) { cam.at = CAMS.includes(id) ? id : ""; cam.box = null; if (cam.at) { DX.aim = cam.at; DX.note = ""; } }
  const camStep = (n) => { const i = CAMS.indexOf(cam.at || DX.aim); camGo(CAMS[((i < 0 ? 0 : i) + (i < 0 ? 0 : n) + CAMS.length) % CAMS.length]); };
  // the closest station the way you swiped. Nothing that way: it settles back where it was
  function camSwipe(g, dx, dy) {
    const a = spotBox(g, cam.at); if (!a) return; const [ax, ay] = mid(a), l = Math.hypot(dx, dy); let to = "", best = 1e9;
    for (const id of CAMS) { if (id === cam.at) continue; const b = spotBox(g, id); if (!b) continue; const [x, y] = mid(b), d = Math.hypot(x - ax, y - ay) || 1, c = ((x - ax) * -dx + (y - ay) * -dy) / d / l, s = d * (2.2 - c); if (c > .5 && s < best) { best = s; to = id; } }
    if (to) camGo(to);
  }
  function camTick(g) {
    const n = performance.now(), dt = Math.min(60, n - cam.t); cam.t = n; if (!cam.on || !g.look) return;
    men(g, size()[2]); if (g.hand || cam.drag?.pan) return;
    const f = g.frame, W = g.canvas.width, H = g.canvas.height, key = [W, H, f.x0, f.x1, f.y0, f.y1].join(); let z = 1, x = (f.x0 + f.x1) / 2, y = (f.y0 + f.y1) / 2;
    if (cam.at) { if (!cam.box || cam.key !== key) { cam.box = spotBox(g, cam.at); cam.key = key; } const b = cam.box; if (b) { const k = g.base(); z = Math.max(1.35, Math.min(3, W / (b.x1 - b.x0 + 70) / k, H / (b.y1 - b.y0 + 84) / k)); [x, y] = mid(b); y -= 12; } }
    const e = 1 - Math.exp(-dt / 95), L = g.look; L.zoom *= (z / L.zoom) ** e; if (Math.abs(L.zoom - z) < .004) L.zoom = z; L.x += (x - L.x) * e; L.y += (y - L.y) * e;
  }
  const onField = (e) => R.classList.contains("sbx-sst") && !!e.target && e.target === T()?.ground?.canvas, onGrass = (e) => cam.on && onField(e);
  // which station (or the rest area) a tap on the grass means
  const tapped = (cx, cy) => { const g = T().ground, f = T().field, b = g.canvas.getBoundingClientRect(), [x, y] = g.grass(cx - b.left, cy - b.top), s = f.stationAt(x, y); if (s === "rest") return s; if (cam.on) return stationUnder(cx, cy) || (s === "run" ? s : ""); return A()?.picking ? A().under?.(x, y) || "" : ""; };
  addEventListener("pointerdown", (e) => { if (!onField(e)) return; const g = T().ground, f = T().field, b = g.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, touch = e.pointerType === "touch";
    cam.pts.set(e.pointerId, [e.clientX, e.clientY]); if (cam.pts.size === 2) { const [p, q] = [...cam.pts.values()]; cam.pinch = Math.hypot(p[0] - q[0], p[1] - q[1]); cam.drag = null; return; }
    let free = true; try { const [gx, gy] = g.grass(x, y); free = g.under(f, x, y, touch ? 30 : 22) < 0 && !(f.ballNear?.(gx, gy + .6, touch ? 2.8 : 2) >= 0) && !g.magnet; } catch (_) {}
    cam.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, free, sel: g.selected, twice: performance.now() - cam.tap < 400, pan: false }; }, true);
  addEventListener("pointermove", (e) => { if (!cam.pts.has(e.pointerId)) return; cam.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (cam.pts.size === 2) { if (cam.on && cam.pinch && !T().ground.hand) { const [p, q] = [...cam.pts.values()], r = Math.hypot(p[0] - q[0], p[1] - q[1]) / cam.pinch; if (r > 1.25 || r < .8) { cam.pinch = 0; camGo(r > 1 ? near((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) : ""); draw(); } } return; }
    const d = cam.drag; if (d?.id === e.pointerId && d.free && !d.twice && cam.at && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.pan = true; }, true);
  const camUp = (e) => { if (!cam.pts.delete(e.pointerId)) return; const d = cam.drag; if (!d || d.id !== e.pointerId) return; cam.drag = null; const t = T(), g = t.ground, dx = e.clientX - d.x, dy = e.clientY - d.y, l = Math.hypot(dx, dy);
    if (g.hand) { if (cam.at) { const i = g.selected; setTimeout(() => { const s = t.field.station(i); if (cam.at && CAMS.includes(s)) { camGo(s); draw(); } }, 60); } return; }   // carried to another station: the view goes with him
    // a man is picked and you press the goal: he goes in, also when you hit the keeper who is standing there
    if (!d.free && e.type !== "pointercancel" && l <= 6 && !d.twice && d.sel >= 0 && A()?.picking && A().spot(d.sel) !== "goal" && tapped(e.clientX, e.clientY) === "goal") { setTimeout(() => { if (t.ground.selected !== d.sel) t.pick(d.sel); sendTo("goal"); draw(); later(); }, 0); return; }
    if (!d.free || e.type === "pointercancel") { if (l <= 6) setTimeout(draw, 40); return; }   // you clicked a man: his card comes up at once
    if (d.pan) { if (l > 32) camSwipe(g, dx, dy); } else if (l <= 6 && !d.twice) { cam.tap = performance.now(); if (d.sel >= 0) { const v = tapped(e.clientX, e.clientY); if (v && A()?.picking) setTimeout(() => { if (t.ground.selected !== d.sel) t.pick(d.sel); if (sendTo(v) && cam.at) camGo(v); draw(); later(); }, 0); return; }
      if (!cam.on) return; const s = stationUnder(e.clientX, e.clientY); camGo(s === cam.at ? "" : s); } else return; draw(); };
  addEventListener("pointerup", camUp, true); addEventListener("pointercancel", camUp, true);
  addEventListener("wheel", (e) => { if (!onGrass(e)) return; e.preventDefault(); const n = performance.now(); if (n - cam.wh < 450 || Math.abs(e.deltaY) < 4) return; if (e.deltaY < 0 ? cam.at : !cam.at) return; cam.wh = n; camGo(e.deltaY < 0 ? near(e.clientX, e.clientY) : ""); draw(); }, { passive: false, capture: true });

  // a club that owns the Deluxe Trainer opens on it (Benton, Jan 1: "Soccer teams with DT need to auto open on DT"). SmallBall's own quiet switch: a club without one
  // just stays in the Standard Trainer, and nothing is bought or used. Once you close it yourself it stays closed until the page loads again. Off: sbx-socdtopen = "0"
  const dtFirst = () => { try { return localStorage.getItem("sbx-socdtopen") !== "0"; } catch (_) { return true; } }, noDT = new Set(), shut = new Set(); let dtFor = "";
  const clubKey = (t) => t.club.name + "|" + t.club.men[0]?.name;
  function autoDT(t) {
    const pg = $("training"); if (!t?.club?.men?.length || typeof t.setMode !== "function" || !pg || pg.hidden || !pg.getClientRects().length) { dtFor = ""; return; }
    const k = clubKey(t); if (k === dtFor) return; dtFor = k; if (isDT() || !isST() || !wanted() || !dtFirst() || noDT.has(k) || shut.has(k)) return;
    try { if (JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdt === false || (JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socdt")) return; } catch (_) {}
    t.setMode("dt", true); if (!pg.classList.contains("dtx")) noDT.add(k);
  }
  // closing it, here or with SmallBall's own button
  document.addEventListener("click", (e) => { if (e.target.closest?.('#dtclose,#mode')) { const t = T(); if (t?.club && isDT()) shut.add(clubKey(t)); } }, true);

  const restOpen = () => { try { return localStorage.getItem("sbx-socrest") !== "0"; } catch (_) { return true; } };
  // the trainer just opened, or moved on to another club, or came back from the Deluxe Trainer (its resting men landed out on this field): everyone to the rest area, once.
  // It waits for the club: on a slow line the page was there first, and then nobody was sent to rest (Benton, Jan 2: "confirm we have auto rest all for both trainers")
  let stKey = "";
  function opening(t, on) {
    const pg = $("training"); if (!on || !pg || pg.hidden || !pg.getClientRects().length) { stKey = ""; arm = 0; return; }
    const k = t.club.name + "|" + t.club.men[0]?.name; if (k !== stKey) { stKey = k; seenAt = 0; arm = restOpen() && !document.fullscreenElement ? Date.now() + 15000 : 0; }
    if (!arm) return; if (Date.now() > arm) { arm = 0; return; }
    const f = t.field; if (f.ready === false || !f.openAct) { seenAt = 0; return; } if (!seenAt) { seenAt = Date.now(); setTimeout(draw, 300); return; } if (Date.now() - seenAt < 250) return;   // SmallBall sets its own places first
    arm = 0; roomOn = roomy(); seatAll(t); t.club.men.forEach((m, i) => { if (f.station(i) !== "rest") f.go(i, "rest"); }); later();
  }

  // the same for the Deluxe Trainer, each time it opens or moves on to another club. Not while AutoTrain is running his plans
  let dtKey = "", dtArm = 0, dtSeen = 0;
  function dtOpening(t, on) {
    if (!on) { dtKey = ""; dtArm = 0; return; } const k = t.club.name + "|" + t.club.men[0]?.name; if (k !== dtKey) { dtKey = k; dtSeen = 0; dtArm = restOpen() ? Date.now() + 15000 : 0; camGo(""); DX.aim = "shot"; }
    if (!dtArm) return; if (Date.now() > dtArm || pressed("dtauto")) { dtArm = 0; return; } if (t.field.ready === false) return; if (!dtSeen) { dtSeen = Date.now(); setTimeout(draw, 300); return; } if (Date.now() - dtSeen < 250) return;
    dtArm = 0; roomOn = roomy(); seatAll(t); if (!resting(t.club)) DX.clear();
  }

  // Benton, Jan 1: "When I select a man it shouldn't automatically send him to a station, I need to then click the station to send him." A tap on a man only picks him.
  // The next station you press (card, button or the grass itself) is where he goes, and then nobody is picked any more (on his card he stays picked, so the card stays up)
  let hint = "";
  function sendTo(v) {
    const t = T(), i = t.ground.selected, z = A().slots().find((x) => x.v === v); hint = ""; if (!(i >= 0)) { hint = `Pick a man first, then ${z?.name || "a station"}.`; return false; }
    if (z?.men.includes(i)) { hint = `${last(t.club.men[i].name)} is already at ${z.name}.`; return false; }
    const ok = A().place(i, v) !== false; if (ok) { kept = tab === "man"; t.pick(-1); } else { saidAt = Date.now(); if (t.ground.selected !== i) t.pick(i); } return ok;
  }
  // the Deluxe Trainer's panel (Benton, Jan 1: "when you click on a player it should bring up his man card. Send to panel should be available always"): your pick opens
  // his card, and the card stays up after you send him, so you can send him on. aimed() is the man the Send panel talks about
  const aimed = () => { const s = T().ground.selected; return s >= 0 ? s : tab === "man" && shown >= 0 && shown < T().club.men.length ? shown : -1; };
  const repick = () => { const i = aimed(); if (i >= 0 && T().ground.selected !== i) T().pick(i); return i; };
  const left = (z) => z.max > 5 ? `${z.men.length}` : `${z.men.length}/${z.max}`;
  const act = {
    ground: () => window.__sbxSocGround?.flip(),
    nums: () => window.__sbxSocNums?.flip(),
    bg: () => window.__sbxSocBg?.flip(),
    size: () => { const n = SZ[(SZ.indexOf(size()) + 2) % 3][0]; try { localStorage.setItem("sbx-socsz", n); } catch (_) {} },
    tab: (v) => { tab = v; hint = ""; lastPick = T().ground.selected; /* the tab you press wins over a pick the page had not caught up with */ if (!phone()) open = false; }, look: (v) => camGo(v === cam.at ? "" : v), sendto: (v) => { if (repick() < 0) { if (isDT()) { if (v !== "rest") camGo(v === cam.at ? "" : v); } else { hint = ""; saidWhat = "Click a man first."; saidAt = Date.now(); } return; } if (sendTo(v) && cam.at) camGo(v); },
    aim: (v) => { const some = T().ground.selected >= 0; if (isDT() && !some) return v === "rest" ? null : camGo(v === cam.at ? "" : v); if (sendTo(v) && cam.at) camGo(v); }, cam: (v) => { if (v === "0") camGo(cam.at ? "" : DX.aim === "run" ? "shot" : DX.aim); else camStep(+v); }, out: (v) => { A().place(+v, "rest"); }, again: () => A().again(),
    man: (v) => { const t = T(), i = +v; hint = ""; t.pick(t.ground.selected === i ? -1 : i); }, send, more: () => { open = !open; }, head: () => { head = !head; if (head) scrollTo(0, 0); },
    boots: () => { const a = window.__sbxSocDrills; if (a) { if (isDT()) a.dtBoots = !a.dtBoots; else a.boots = !a.boots; } },
    openf: () => { const a = window.__sbxSocDrills; if (a) { a.choose(a.id === "open" ? "stations" : "open"); open = false; } },
    pies: () => { pieOn = !piesOn(); try { localStorage.setItem("sbx-socpies", pieOn ? "1" : "0"); } catch (_) {} },
    sort: (v) => { const o = sorts[tab]; if (!o) return; const d0 = v === "name" ? 1 : -1; if (o.k !== v) { o.k = v; o.d = d0; } else if (o.d === d0) o.d = -d0; else o.k = ""; },
    mensort: (v) => { const w = menTp(); menTp(v === "squad" ? "" : w === "hi" ? "lo" : w === "lo" && v === "turn" ? "" : "hi"); const e = $("sst-men") || $("sst-left"); if (e) e.scrollLeft = e.scrollTop = 0; },
    roomy: () => { const v = roomy(); try { localStorage.setItem("sbx-soc-roomy", v ? "0" : "1"); } catch (_) {} look(); if (!v && resting(T().club)) seatAll(T()); },
    full: () => { full = !full; }, dtopen: () => { const v = dtFirst(); try { localStorage.setItem("sbx-socdtopen", v ? "0" : "1"); } catch (_) {} }, restopen: () => { const v = restOpen(); try { localStorage.setItem("sbx-socrest", v ? "0" : "1"); } catch (_) {} }, go: (v) => { location.hash = v; }, rot: () => window.__sbxSocDrills?.rotate?.(), pos: () => DX.fill(), auto: () => press("dtauto"), clip: () => { if (tab === "man") repick(); press("dtclip"); }, fs: () => press("dtfs"), dtx: () => { open = false; press("dtclose"); }, next: () => press("dtnextclub"), mine: () => repick() >= 0 && document.querySelector(`#dtsquad [data-auto="${T().ground.selected}"]`)?.click(), rest: () => A()?.picking ? A().clear() : press("restall"), all: () => A() ? A().fill() : press("fill"), press,
    speed: () => { const b = [...document.querySelectorAll("#sbx-socspd [data-x]")], n = b.findIndex((x) => x.getAttribute("aria-pressed") === "true"); b[(n + 1) % b.length]?.click(); },
    match: () => press("tomatch")
  };

  // ---- pieces
  const nm = (k) => SK.find((x) => x[0] === k)[2];
  const sendBtns = (sel) => spots().map(([v, e, n]) => `<button data-do="send" data-v="${v}"${sel < 0 ? " disabled" : ""}><i>${e}</i><span>${esc(n)}</span></button>`).join("");
  // who is going, what each station trains, and how to use the drill
  const guide = (c, ph) => { const a = A(), g = a?.guide(); if (!g) return `<p class="hint">Pick a man, then send him where you want him.</p>`;
    const tap = ph ? "Tap" : "Click", n = hint || a.note, sel = T().ground.selected, none = a.slots().every((z) => !z.men.length);
    const tip = !a.picking ? (none ? `Everyone is resting. Press Send all, or ${tap.toLowerCase()} a man to send him out.` : "") : sel >= 0 ? "" : none ? `Everyone is resting. Pick a man, then the station you want him at${isDT() ? "" : ", or press Pick for me"}.` : `${tap} a man, then ${tap.toLowerCase()} a station to send him.`;
    const who = a.picking && sel >= 0 ? `<p class="say go">👤 <span><b>${esc(c.men[sel].name)}</b> is picked. ${tap} a station to send him.</span><button data-do="aim" data-v="rest">😴 Rest</button></p>` : "";
    const zs = a.slots(), room = !isDT() && zs.some((z) => z.men.length < z.max) && c.men.some((m, i) => m.tp >= 5 && !a.spot(i)), lone = a.picking && !isDT() && zs[1].men.length && !zs[0].men.length;
    const quick = a.picking && room ? `<div class="qk"><button data-do="all">⚡ ${none ? "Pick for me" : "Fill the rest"}</button>${a.last ? `<button data-do="again">↩ Same men as last time</button>` : ""}</div>` : "";
    const how = `<h6>How to use it</h6><ol>${g.use.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
    if (isDT() && !ph) return dtStations(c, zs, n, how);
    const cards = a.slots().map((z) => `<div class="pl${z.men.includes(sel) || cam.at === z.v ? " on" : ""}${sel >= 0 ? " rdy" : ""}" style="--c:${z.col}"><button class="ph" data-do="aim" data-v="${z.v}" aria-pressed="${z.men.includes(sel)}"><b>${z.icon} ${esc(z.name)}</b><strong>${left(z)}</strong></button><div class="rp">${z.reps.length ? z.reps.map((k) => `<em>${nm(k)}</em>`).join("") : "<small>No training, no TP spent</small>"}</div>${z.men.length ? `<div class="sstwho">${z.men.map((i, k) => `<button data-do="out" data-v="${i}" aria-label="Take ${esc(c.men[i].name)} out">${z.v === "g0" && z.men.length > 1 ? (k ? "⏳ " : "⚽ ") : ""}${esc(last(c.men[i].name))} ✕</button>`).join("")}</div>` : ""}</div>`).join("");
    return `<div class="gd">${who}${n ? `<p class="say">📣 ${esc(n)}</p>` : lone ? `<p class="say">🧤 Your keeper needs a shooter. Add a man to the Shooting line.</p>` : tip ? `<p class="say">👉 ${esc(tip)}</p>` : ""}${ph ? quick + `<h5>What each one trains</h5><div class="sst-tr">${a.slots().map((z) => `<p style="--c:${z.col}"><b>${z.icon} ${esc(z.name)}</b><span>${z.reps.map(nm).join(", ")}</span></p>`).join("")}</div><h5>${esc(g.name)}</h5>` + how : `<h5>${esc(g.name)}</h5><p>${esc(g.tip)}</p><h6>Who’s going</h6>${quick}${cards}${how}`}</div>`; };
  // the Stations tab in the Deluxe Trainer (Benton, Jan 1: "Stations tab when you click on it should zoom in on station. Shows only active stations. Others grayed out and minimized")
  const dtStations = (c, zs, n, how) => {
    const out = (z) => z.men.map((i) => `<button data-do="out" data-v="${i}" aria-label="Take ${esc(c.men[i].name)} out">${esc(last(c.men[i].name))} ✕</button>`).join(""), at = (z) => ` data-do="look" data-v="${z.v}" aria-pressed="${cam.at === z.v}"${z.v === "run" ? ' title="The track runs round the whole field"' : ` title="${cam.at === z.v ? "Back to the whole field" : "Zoom in on " + esc(z.name)}"`}`;
    const live = zs.filter((z) => z.men.length), idle = zs.filter((z) => !z.men.length);
    return `<div class="gd">${n ? `<p class="say">📣 ${esc(n)}</p>` : ""}${live.length ? `<h6>🏃 Training now<small>click one to zoom in</small></h6>` : ""}${live.map((z) => `<div class="pl${cam.at === z.v ? " on" : ""}" style="--c:${z.col}"><button class="ph"${at(z)}><b>${z.icon} ${esc(z.name)}</b><strong>${cam.at === z.v ? "🔍 " : ""}${left(z)}</strong></button><div class="rp">${z.reps.map((k) => `<em>${nm(k)}</em>`).join("")}</div><div class="sstwho">${out(z)}</div></div>`).join("")}${idle.length ? `<h6 class="idh">Empty</h6><div class="idle">${idle.map((z) => `<button${at(z)}>${z.icon} ${esc(z.name)}</button>`).join("")}</div>` : ""}${how}</div>`; };
  // always there under the tabs, whatever you are looking at
  const notice = () => { const n = A()?.note || ""; if (n && n !== saidWhat) { saidWhat = n; saidAt = Date.now(); } return Date.now() - saidAt < 7000 ? n || saidWhat : ""; };
  const sendPanel = (c) => { const i = aimed(), m = c.men[i], a = A(), says = notice(), now = m && (a.spot(i) || "rest");
    return `<div class="snd${m ? " rdy" : ""}${isDT() ? "" : " two"}"><p>${m ? `📍 Send <b>${esc(m.name)}</b> to` : "📍 Click a man, then a station"}</p>${says ? `<p class="nt" role="status">📣 ${esc(says)}</p>` : ""}<div>${a.slots().map((z) => `<button data-do="sendto" data-v="${z.v}" aria-pressed="${!!m && now === z.v}" style="--c:${z.col}"><i>${z.icon}</i><span>${esc(z.name)}</span><small>${left(z)}</small></button>`).join("")}<button data-do="sendto" data-v="rest" aria-pressed="${!!m && now === "rest"}"${m ? "" : " disabled"} style="--c:#94a3b8"><i>😴</i><span>Rest</span></button></div></div>`; };
  const board = (c, sel, ph) => {
    const dt = isDT() || !!A()?.picking; if (dt && tab === "man") sel = aimed();
    const tabs = [["drill", A()?.picking ? "📍 Stations" : "📖 Open field"], ["man", "🪪 Man card"], ["skill", ph ? "📊 Skills" : "📊 Skill board"], ["gain", "📈 Gains"]].map(([v, n]) => `<button data-do="tab" data-v="${v}" aria-pressed="${(ph || !open) && tab === v}">${n}</button>`).join("");
    let b;
    if (!ph && open) b = `<div class="sets">${sets()}</div>`;
    else if (tab === "drill") b = guide(c, ph);
    else if (tab === "man" && sel >= 0) {
      const m = c.men[sel], tp = Math.round(m.tp);
      b = `<div class="mc"><div class="ml"><div class="mh"><b>${esc(m.name)}</b><span>${esc(where(sel))}</span></div><div class="mg">${SK.map(([x, sh, n]) => { const g = Math.floor(m.skill[x]) - Math.floor(ses.men[sel].s[x]); return `<div style="--c:${col(m.skill[x])}" title="${n}"><u><i>${n}</i><i>${sh}</i></u><b>${Math.floor(m.skill[x])}${g > 0 ? `<s>+${g}</s>` : ""}</b></div>`; }).join("")}</div></div><div class="ring" style="--p:${tp}"><div><b>${tp}</b><small>TP LEFT</small></div></div></div>${ph ? "" : dt ? (isDT() ? day(sel) : "<p>Or carry him there on the field.</p>") : `<h5>📍 Send him to</h5><div class="to">${sendBtns(sel)}</div><p>Or carry him there on the field.</p>`}`;
    } else if (tab === "man") b = `<p class="hint">${ph ? "Tap" : "Click"} a man on the field or in the list to see his card.</p>`;
    else {
      // tap a heading to sort by it, again to turn it round, a third time for squad order (Benton, Jan 1: "Skill Board should be sortable")
      const g = tab === "gain", so = sorts[tab], val = (m, i) => so.k === "name" ? m.name.trim().split(/\s+/).pop().toLowerCase() : so.k === "tp" ? (g ? gain(m, i) : m.tp) : g ? up(m, i, so.k) : m.skill[so.k];
      const th = (k, n, tip) => `<th aria-sort="${so.k === k ? (so.d > 0 ? "ascending" : "descending") : "none"}"><button data-do="sort" data-v="${k}" title="Sort by ${tip}">${n}${so.k === k ? `<s>${so.d > 0 ? "▲" : "▼"}</s>` : ""}</button></th>`;
      const list = c.men.map((m, i) => [m, i]); if (so.k) list.sort((a, b) => { const x = val(...a), y = val(...b); return (x < y ? -1 : x > y ? 1 : 0) * so.d || a[1] - b[1]; });
      const slim = g && (!ph || innerWidth > innerHeight), dot = (x) => "+" + (!slim ? x : x >= 10 ? Math.round(x) : x.replace(/^0(?=\.)/, ""));   // "+.6" on a computer, where all eleven columns share a narrow panel
      b = `<table${slim ? ' class="gt"' : ""}><thead><tr>${th("name", "Man", "name")}${SK.map(([x, sh, n]) => th(x, sh, n)).join("")}${th("tp", g ? "ALL" : "TP", g ? "all gains" : "TP left")}</tr></thead><tbody>${list.map(([m, i]) => `<tr data-do="man" data-v="${i}"${i === sel ? ' class="on"' : ""}><td><i>${i + 1}</i>${esc(ph && !slim ? m.name : m.name.trim()[0] + ". " + last(m.name))}</td>${SK.map(([x]) => { const d = up(m, i, x); return g ? `<td class="${d > .004 ? "up" : "no"}">${d > .004 ? dot(d.toFixed(1)) : "·"}</td>` : `<td style="color:color-mix(in srgb,${col(m.skill[x])} 78%,#fff)">${Math.floor(m.skill[x])}</td>`; }).join("")}<td class="tl">${g ? dot(gain(m, i).toFixed(1)) : Math.round(m.tp)}</td></tr>`).join("")}</tbody></table>${g && !ph ? log() : ""}`;
    }
    return `${ph ? "" : `<h4 class="tah">🧰 TRAINER’S ASSISTANT<button class="sstgear" data-do="more" aria-expanded="${open}">⚙️ Trainer settings ${open ? "▴" : "▾"}</button></h4>`}<div class="tabs">${tabs}</div>${dt && !ph && !open ? sendPanel(c) : ""}<div class="bd">${b}</div>`;
  };
  // his ten balls for the day, from SmallBall's ClipBoard
  const day = (i) => { const d = document.querySelector(`#dtsquad tr[data-m="${i}"] .dots`), n = d ? d.querySelectorAll(".y,.g,.now").length : 0; return `<h5>📋 His day on the ClipBoard</h5><div class="dots">${d ? d.innerHTML : ""}</div><p>${n ? n + " of 10 balls dealt." : "No balls dealt yet, so AutoTrain skips him."}</p><div class="to"><button data-do="clip">📋 Open his ClipBoard</button><button data-do="mine">🤖 Back to his plan</button></div>`; };
  // the row of men by TP (Benton, Jan 2: "A sort by option on the selector bar in ST/DT for soccer for sorting by TP"): most first, least first, or squad order, remembered.
  // TP moves all the time, so the men only change places every few seconds, and never while your mouse or finger is on the list
  const menTp = (v) => { if (v !== undefined) { mWay = v; mKey = ""; try { localStorage.setItem("sbx-soc-msort", v); } catch (_) {} } else if (mWay === null) { mWay = ""; try { const k = localStorage.getItem("sbx-soc-msort"); if (k === "hi" || k === "lo") mWay = k; } catch (_) {} } return mWay; };
  const lineUp = (c) => { const v = menTp(), all = c.men.map((_, i) => i); if (!v) return all; const k = v + "|" + key(c), n = Date.now(), tp = (i) => Math.round(c.men[i].tp);
    if (k !== mKey || (n - mAt > 4000 && n - mHold > 3000 && (phone() || !$("sst-left")?.matches(":hover")))) { mKey = k; mAt = n; mOrd = all.sort((a, b) => (tp(a) - tp(b)) * (v === "hi" ? -1 : 1) || a - b); } return mOrd; };
  const sortBar = (ph) => { const v = menTp(), ar = v === "lo" ? "▲" : "▼", tip = v === "hi" ? "Most TP first. Press for least TP first" : v === "lo" ? "Least TP first. Press for " + (ph ? "squad order" : "most TP first") : "Sort the men by TP";
    return ph ? `<button class="sstby" data-do="mensort" data-v="turn" aria-pressed="${!!v}" aria-label="${tip}"><i>${v ? ar : "↕"}</i><b>${v ? "TP" : "Sort"}</b></button>`
      : `<div class="sstby"><span>Sort</span><button data-do="mensort" data-v="squad" aria-pressed="${!v}" title="Squad order">Squad</button><button data-do="mensort" data-v="tp" aria-pressed="${!!v}" title="${tip}">TP${v ? " " + ar : ""}</button></div>`; };
  const menRow = (c, sel, wide) => { const a = A(), zs = a ? a.slots() : []; return sortBar(!wide) + lineUp(c).map((i) => { const m = c.men[i], tp = Math.round(m.tp), r = T().field.station(i) === "rest", z = a?.picking && zs.find((x) => x.men.includes(i)), at = `data-do="man" data-v="${i}" aria-pressed="${i === sel}"`, st = z ? `;--c:${z.col}` : ""; return wide
    ? `<button class="rw${tp < 15 ? " low" : ""}${z ? " in" : ""}" ${at} style="--p:${tp}%${st}"><b>${r && !z ? "😴 " : ""}${esc(z && a.picking ? m.name.trim()[0] + ". " + last(m.name) : m.name)}</b>${z && a.picking ? `<em>${z.v === "g0" && z.men.length > 1 ? (z.men[0] === i ? "Shooting" : "On deck") : esc(z.name)}</em>` : ""}<span>${tp}</span></button>`
    : `<button class="mn${tp < 15 ? " low" : ""}${r && !z ? " r" : ""}${z ? " in" : ""}" ${at} style="${st.slice(1)}"><span class="pie" style="--p:${tp}"><i>${tp}</i></span><b>${esc(last(m.name))}</b></button>`; }).join(""); };
  const gains = () => ses.log.length;
  const log = () => `<h4>📜 SKILL LOG<span>${gains()} gain${gains() === 1 ? "" : "s"}</span></h4>${ses.log.length ? ses.log.map(([n, s, v]) => `<p class="lg"><b>${esc(last(n))}</b> ${s} <em>${v}</em></p>`).join("") : "<p>Every gain lands here as it happens.</p>"}`;
  const pressed = (id) => $(id)?.getAttribute("aria-pressed") === "true";
  const speed = () => document.querySelector('#sbx-socspd [aria-pressed="true"]')?.textContent || "1×";
  const resting = (c) => c.men.every((m, i) => T().field.station(i) === "rest");
  const canTurn = () => !isDT() && !!A()?.turns?.();
  // Boots Off in the Deluxe Trainer: its own switch. When it is on, the whole field wears a gold frame and a gold tag says so (Benton, Jan 1: "Needs to be obvious when its toggled on")
  const shoeless = () => isDT() && !!window.__sbxSocDrills?.dtBoots, NOSHOE = "Running and Reaction earn nothing and cost no TP, so it all goes into the ball skills. The Track and Quick feet still train as normal";
  const shoeTag = (ph) => shoeless() ? `<button class="bo" data-do="boots" title="${NOSHOE}. Press to turn it off">${ph ? "👟 BOOTS OFF ✕" : "👟 BOOTS OFF IS ON <small>No Running or Reaction · Turn off ✕</small>"}</button>` : "";
  const ctl = (c, ph) => { const r = resting(c), b = (d, e, n, x = "") => `<button data-do="${d}"${x}><i>${e}</i><span>${n}</span></button>`, B = window.__sbxSocBg, bg = B?.wanted ? b("bg", "⏱️", B.left ? B.left + " to go" : "Background", ` aria-pressed="${B.on}" title="${esc(B.tip)}"`) : "";
    if (isDT()) { const au = pressed("dtauto"), pos = b("pos", "📋", "Positions", r ? ' class="go"' : ""), rs = b("rest", "😴", "Rest all", r ? " disabled" : ""), at = b("auto", "🤖", au ? "Auto on" : "AutoTrain", ` aria-pressed="${au}"`), cb = b("clip", "🗒", "ClipBoard"), s = b("speed", "⏩", speed() + " speed"); return ph ? pos + rs + at + cb + s + b("more", "⋯", "More", ` aria-expanded="${open}"`) : pos + rs + at + cb + s + bg + (window.__sbxSocDrills ? b("boots", "👟", shoeless() ? "Boots Off ✓" : "Boots Off", ` aria-pressed="${shoeless()}" title="${NOSHOE}"`) : "") + b("fs", "⛶", "Full screen"); }
    const a0 = window.__sbxSocDrills, bt = a0 ? b("boots", "👟", "Boots Off", ` aria-pressed="${a0.boots}" title="Running and Reaction earn nothing and cost no TP, except in the Dribble box"`) : "";
    const turn = canTurn() ? b("rot", "🔄", "Rotate") : "", go = r ? (A()?.picking ? b("all", "⚡", "Pick for me", ' class="go"') : b("all", "🏃", "Send all", ' class="go"')) : b("rest", "😴", "Rest all"), sp = b("speed", "⏩", speed() + " speed");
    return ph ? turn + sp + go + bt + b("match", "🏟", "Match") + b("more", "⋯", "More", ` aria-expanded="${open}"`) : go + turn + sp + bg + bt + b("full", full ? "↩" : "↔", full ? "Exit wide" : "Full width") + b("match", "🏟", "Match"); };
  // the zoom strip: off the field, so it never covers a man
  const camBar = () => { const z = DS.find((x) => x[0] === (cam.at || (DX.aim === "run" ? "shot" : DX.aim))); return `<button data-do="cam" data-v="-1" aria-label="The station before">‹</button><button class="cm" data-do="cam" data-v="0" aria-pressed="${!!cam.at}" style="--c:${z[5]}">${cam.at ? `${z[1]} ${z[2]} <small>${(phone() && window.__sbxSocNums?.line(cam.at)) || "⤢ Whole field"}</small>` : `🔍 Zoom in <small>${z[1]} ${z[2]}</small>`}</button><button data-do="cam" data-v="1" aria-label="The next station">›</button>${phone() ? "" : shoeTag(false)}`; };
  const sets = () => { const row = (id, e, n, tip, tog) => { const b = $(id); return !b || b.hidden ? "" : `<button data-do="press" data-v="${id}"${tog ? ` aria-pressed="${pressed(id)}"` : ""}><i>${e}</i><span><b>${n}</b><small>${tip}</small></span></button>`; };
    const gnd = () => window.__sbxSocGround?.wanted ? `<button data-do="ground" aria-pressed="${window.__sbxSocGround.on}"><i>🏟</i><span><b>Modern ground</b><small>Your club’s own training ground. Off is SmallBall’s plain field</small></span></button>` : "", num = () => window.__sbxSocNums?.wanted ? `<button data-do="nums" aria-pressed="${window.__sbxSocNums.on}"><i>📊</i><span><b>Training numbers</b><small>Shots, saves, passes, long kicks, wall and laps, under the field. On a phone, zoom in on a station</small></span></button>` : "";
    const bgr = () => { const B = window.__sbxSocBg; return B?.wanted ? `<button data-do="bg" aria-pressed="${B.on}"><i>⏱️</i><span><b>Train in Background${B.left ? ": catching up " + B.left : ""}</b><small>${phone() ? "Time away is made up when you come back, until their TP runs out" : "Your men keep training when this tab is hidden, until their TP runs out"}</small></span></button>` : ""; };
    if (isDT()) return bgr() + gnd() + num() + (window.__sbxSocDrills ? `<button data-do="boots" aria-pressed="${shoeless()}"><i>👟</i><span><b>Boots Off${shoeless() ? " is ON" : ""}</b><small>No Running or Reaction, and no TP spent on them. The Track and Quick feet still count</small></span></button>` : "") + row("names", "🏷", "Names", "Names on the field", 1) + row("signs", "🪧", "Signs", "Station names on the grass", 1) + row("sound", "🔊", "Sound", "Kicks and whistles", 1) + `<button data-do="dtopen" aria-pressed="${dtFirst()}"><i>⭐</i><span><b>Open on the Deluxe Trainer</b><small>For clubs that own it</small></span></button><button data-do="restopen" aria-pressed="${restOpen()}"><i>😴</i><span><b>Start everyone resting</b><small>When the trainer opens</small></span></button><button data-do="roomy" aria-pressed="${roomy()}"><i>🔢</i><span><b>Numbered rest spots</b><small>Every man rests at his own number</small></span></button>` + `<button data-do="size"><i>🧍</i><span><b>Player size: ${size()[1]}</b><small>Tap to change how big they are</small></span></button>` + row("dtff", "▶▶", "SmallBall’s Fast Forward", "Twice the speed, reps count half", 1) + row("dtlineup", "👕", "Lineup", "Open your lineup page") + (phone() ? row("dtfs", "⛶", "Full screen", "Use the whole screen") : "") + row("mode", "🧰", "Standard Trainer", "Open the other trainer");
    const op = window.__sbxSocDrills?.id === "open";
    return bgr() + gnd() + (op || !window.__sbxSocDrills ? row("fill", "📋", "Positions", "Everyone to his place") : "") + `<button data-do="size"><i>🧍</i><span><b>Player size: ${size()[1]}</b><small>Tap to change how big they are</small></span></button>` + (window.__sbxSocDrills ? `<button data-do="boots" aria-pressed="${window.__sbxSocDrills.boots}"><i>👟</i><span><b>Boots Off</b><small>No Running or Reaction, and no TP spent on them, except in the Dribble box</small></span></button><button data-do="openf" aria-pressed="${op}"><i>🌱</i><span><b>Open field</b><small>SmallBall’s plain field, without the stations</small></span></button>` : "") + `<button data-do="pies" aria-pressed="${piesOn()}"><i>🥧</i><span><b>TP pies</b><small>A turning pie under every man, gold ring on the one you pick</small></span></button>` + `${noDT.has(clubKey(T())) ? "" : `<button data-do="dtopen" aria-pressed="${dtFirst()}"><i>⭐</i><span><b>Open on the Deluxe Trainer</b><small>For clubs that own it</small></span></button>`}<button data-do="restopen" aria-pressed="${restOpen()}"><i>😴</i><span><b>Start everyone resting</b><small>When the trainer opens</small></span></button><button data-do="roomy" aria-pressed="${roomy()}"><i>🔢</i><span><b>Numbered rest spots</b><small>Every man rests at his own number</small></span></button>` + row("names", "🏷", "Names", "Names on the field", 1) + row("magnet", "🧲", "Magnet", "Hold it on the field and they run to it", 1) + (op || !window.__sbxSocDrills ? row("moreballs", "⚽", esc($("moreballs")?.textContent.replace("⚽", "").trim() || "Balls"), "Tap to change how many") : "") + row("sound", "🔊", "Sound", "Kicks and whistles", 1) + row("zoom", "🔍", "Zoom in", "A closer look at the field", 1) + row("mode", "⭐", "Deluxe Trainer", "Open the other trainer") + (phone() ? "" : `<button data-do="go" data-v="#/library"><i>❔</i><span><b>How training works</b><small>SmallBall’s own page</small></span></button>`); };
  // what SmallBall's own board says ("Nobody has the TP to train"...), since that board is hidden here. Its tips stay out
  const says = () => { const lag = window.__sbxSocBg?.left; if (lag) return "⏱️ Catching up on your time away: " + lag; const e = document.querySelector("#board .stt > div"); return !e || /tip/i.test(e.querySelector("i")?.textContent || "") ? "" : (e.querySelector("span")?.textContent.trim() || "").replace(/^welcome .*/i, ""); };

  // ---- put it on the page. Something you are pressing is never swapped out under your finger
  const put = (el, h) => { if (busy || el._h === h) return; el._h = h; const sc = [...el.querySelectorAll(".bd")].map((x) => x.scrollTop); el.innerHTML = h; el.querySelectorAll(".bd").forEach((x, n) => { x.scrollTop = sc[n] || 0; }); };
  const box = (id, tr) => { let e = $(id); if (!e) { e = document.createElement("div"); e.id = id; e.className = "sst"; tr.append(e); } return e; };
  const IDS = ["sst-dtb", "sst-bar", "sst-top", "sst-ctl", "sst-send", "sst-men", "sst-left", "sst-set", "sst-cam"];
  function draw() {
    autoDT(T()); const t = T(), dtm = isDT(), on = wanted() && (dtm || isST()) && !!t?.club?.men?.length && !!t.field; opening(t, on && !dtm); cam.on = on && dtm; if (!cam.on) { cam.at = ""; cam.drag = null; cam.pts.clear(); } dtOpening(t, cam.on); R.classList.toggle("sbx-sst", on); R.classList.toggle("sst-dt", on && dtm); R.classList.toggle("sst-bo", on && shoeless());
    if (!on) { if (isST() && t?.ground) men(t.ground, 2); IDS.forEach((i) => $(i)?.remove()); R.classList.remove("sst-ph", "sst-full", "sst-head"); open = false; return; }
    if (!$("sst-css")) { const s = document.createElement("style"); s.id = "sst-css"; s.textContent = CSS; document.head.append(s); }
    const tr = $("training"), c = t.club, ph = phone(); let sel = t.ground.selected; session(c); men(t.ground, size()[2]);
    R.classList.toggle("sst-ph", ph); R.classList.toggle("sst-full", full && !ph); R.classList.toggle("sst-head", head);
    if (dtm) full = false;
    if (!ph) { const y = dtm ? "66px" : Math.round(tr.getBoundingClientRect().top + (full ? 8 : scrollY)) + "px"; if (R.style.getPropertyValue("--top") !== y) R.style.setProperty("--top", y); }
    if (sel !== lastPick) { if (sel >= 0) { tab = "man"; shown = sel; saidAt = 0; if (!ph) open = false; } else if (tab === "man" && !kept) tab = "drill"; kept = false; lastPick = sel; hint = ""; }
    const dk = (A()?.id || "") + "|" + (A()?.note || ""); if (dk !== lastDrill) { if (lastDrill && !dtm && (dk.split("|")[0] !== lastDrill.split("|")[0])) { tab = "drill"; if (!ph) open = false; } lastDrill = dk; }
    put(box("sst-top", tr), board(c, sel, ph)); put(box("sst-ctl", tr), ctl(c, ph));
    if (dtm) put(box("sst-cam", tr), camBar()); else $("sst-cam")?.remove();
    const drop = (...a) => a.forEach((i) => $(i)?.remove());
    if (ph) {
      drop("sst-left");
      const av = c.men.reduce((a, m) => a + m.tp, 0) / c.men.length;
      put(box("sst-bar", tr), `<b>${esc(c.name)}</b><span>${Math.round(av)}% TP</span>${shoeTag(true) || `<span>+${c.men.reduce((a, m, i) => a + gain(m, i), 0).toFixed(1)} skill</span>`}${dtm ? `<button data-do="dtx" aria-label="Close the Deluxe Trainer">✕ Close</button>` : `<button data-do="head" aria-expanded="${head}">${head ? "✕ Close" : "☰ Menu"}</button>`}`);
      put(box("sst-send", tr), `<p>${notice() ? `<b>📣 ${esc(notice())}</b>` : sel >= 0 ? `Tap a station for <b>${esc(c.men[sel].name)}</b>` : esc(says()) || "Tap a man, then the station you want him at"}</p><div>${A()?.picking ? A().slots().map((z) => `<button class="am${sel >= 0 ? " rdy" : dtm && !z.men.length ? " idl" : ""}" data-do="aim" data-v="${z.v}" aria-pressed="${z.men.includes(sel) || cam.at === z.v}" style="--c:${z.col}"><i>${z.icon} ${left(z)}</i><span>${esc(z.name)}</span></button>`).join("") + `<button class="am${sel >= 0 ? " rdy" : ""}" data-do="aim" data-v="rest"${sel < 0 ? " disabled" : ""} style="--c:#94a3b8"><i>😴</i><span>Rest</span></button>` : sendBtns(sel)}</div>`);
      put(box("sst-men", tr), menRow(c, sel, false));
    } else {
      drop("sst-bar", "sst-send", "sst-men"); head = false;
const av = c.men.reduce((a, m) => a + m.tp, 0) / c.men.length;
      put(box("sst-left", tr), `${sel >= 0 && A()?.picking ? `<h4 class="aim" style="--c:#ffd34d">👉 ${esc(last(c.men[sel].name))}<span>pick his station</span></h4>` : `<h4>👕 ${esc(c.name.toUpperCase())}<span>${Math.round(av)}% TP</span></h4>`}${menRow(c, sel, true)}`);
    }
    if (dtm && !ph) put(box("sst-dtb", tr), `<b class="br"><i>Deluxe</i> <em>Trainer</em></b><span class="cl"><b>${esc(c.name)}</b>${((a) => `<span class="stars" data-savg="${a.toFixed(2)}" aria-label="${Math.min(10, Math.ceil(a / 10))} stars">${Math.min(10, Math.ceil(a / 10))}★</span>`)(c.men.slice(0, 11).reduce((a, m) => a + SK.slice(0, 7).reduce((n, [k]) => n + Number(m.skill[k]), 0) / 7, 0) / 11)}<small>${esc($("dtnext")?.textContent || "")}</small></span><p>${esc($("dtsay")?.textContent || "")}</p>${$("dtnextclub")?.hidden === false ? `<button data-do="next">Next club: <b>${esc($("dtnextname")?.textContent || "")}</b> ▶</button>` : ""}<button class="x" data-do="dtx" aria-label="Close the Deluxe Trainer">✕ Close</button>`); else drop("sst-dtb");
    if (ph && open) put(box("sst-set", tr), `<h4>⚙️ TRAINER SETTINGS<button data-do="more" aria-label="Close">✕</button></h4><div class="sets">${sets()}</div>`); else drop("sst-set");
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.(".sst [data-do]"); if (!b || b.disabled) { if (open && e.isTrusted && phone() && !e.target.closest?.("#sst-set")) { open = false; draw(); } return; }
    e.stopPropagation(); busy = false; const d = b.dataset.do; act[d]?.(b.dataset.v); if (d === "press" && /^(mode|fill)$/.test(b.dataset.v)) open = false; draw(); later(); }, true);
  addEventListener("pointerdown", (e) => { busy = !!e.target.closest?.(".sst"); }, true);
  for (const k of ["pointerdown", "scroll"]) document.addEventListener(k, (e) => { if (e.target.closest?.("#sst-men,#sst-left")) mHold = Date.now(); }, { capture: true, passive: true });   // a finger on the list: nobody changes places
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => setTimeout(() => { busy = false; }, 350), true);
  addEventListener("resize", () => draw()); addEventListener("keydown", (e) => { if (e.key === "Escape" && full && R.classList.contains("sbx-sst")) { full = false; draw(); } });

  const CSS = `
html.sbx-sst:not(.sst-ph){--fw:calc((100vh - var(--top,66px) - 74px)*1.3)}
html.sbx-sst .wrap.game{max-width:1840px;padding-left:10px;padding-right:10px}
html.sbx-sst #training{display:grid;gap:8px;align-items:start;grid-template-columns:220px minmax(0,max(420px,var(--fw))) minmax(340px,1fr);grid-template-rows:auto 1fr;grid-template-areas:"l c r" "l f r"}html.sbx-sst #sbx-socdr{display:none}
html.sbx-sst #training>.bar,html.sbx-sst #training>.camp,html.sbx-sst #board,html.sbx-sst #sbx-socspd{display:none!important}
/* SmallBall's own header in one slim row, so the field fits under it */
html.sbx-sst:not(.sst-ph) #view{display:none!important}html.sbx-sst:not(.sst-ph) .wrap.game{margin-top:6px}
html.sbx-sst:not(.sst-ph) header.top .wrap{padding-top:4px!important;padding-bottom:4px!important;min-height:0!important;flex-wrap:nowrap!important;align-items:center!important;gap:14px!important;max-width:1840px!important}
html.sbx-sst:not(.sst-ph) header.top .logo img{height:40px!important;width:auto!important}html.sbx-sst:not(.sst-ph) header.top .ver{display:none}html.sbx-sst:not(.sst-ph) header.top nav.main{flex:0 1 auto!important;width:auto!important;margin:0 auto!important}html.sbx-sst:not(.sst-ph) header.top .who{flex:0 0 auto!important;width:auto!important;margin:0!important}
html.sbx-sst.sbx-vin:not(.sst-ph) header.top{background:linear-gradient(#cc0000 0 4px,transparent 4px)!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top>.wrap{padding-top:13px!important}
html.sbx-sst.sbx-vin:not(.sst-ph) header.top .logo,html.sbx-sst.sbx-vin:not(.sst-ph) header.top #sbx-sport{order:1!important;margin:0!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top nav#nav.main{order:2!important;flex:0 1 auto!important;flex-wrap:nowrap!important;gap:clamp(8px,1.3vw,22px)!important;margin:0 auto!important;padding:13px 16px!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top nav#nav.main::before{left:0!important;right:0!important;bottom:0!important;background:linear-gradient(#62975d,#548c56)!important;border-radius:8px}html.sbx-sst.sbx-vin:not(.sst-ph) header.top #who{margin:0!important}
html.sbx-sst .yardrow{grid-area:f;display:block!important;margin:0!important;max-width:none!important;min-width:0}
html.sbx-sst .yard.st{border-radius:10px!important;padding:0!important}html.sbx-sst .yard.st #ground{margin:0!important}
html.sbx-sst .tray{margin-top:8px}html.sbx-sst .tray:has(.trempty){display:none}
.sst,.sst *{box-sizing:border-box}
.sst{background:#0b1220;color:#ede6d3;border-radius:12px;padding:10px;font:600 13px/1.3 Inter,system-ui,sans-serif;min-width:0}
.sst button{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.sst button:focus-visible{outline:3px solid #f5b301;outline-offset:2px}.sst button[disabled]{opacity:.45;cursor:default}
.sst i,.sst u,.sst s,.sst em{font-style:normal;text-decoration:none}
.sst h4,.sst h5{margin:0 0 7px;font:800 13px/1.2 Inter,system-ui,sans-serif;letter-spacing:.05em;color:#ffe08a;display:flex;align-items:center;background:none;clip-path:none;padding:0;text-transform:none}
.sst h4:before,.sst h4:after,.sst h5:before,.sst h5:after{content:none}
.sst h4 span{margin-left:auto;letter-spacing:0;font-weight:600;color:#a89f88}.sst h5{margin:12px 0 5px;font-size:12px;color:#9fb0c8}
.sst p{margin:0 0 8px;color:#b9c3d6}.sst p b{color:#ffe08a}
#sst-top{grid-area:r;padding:10px;background:#0b1220;height:calc(100vh - var(--top,66px) - 10px);min-height:430px;display:flex;flex-direction:column}
#sst-top .tabs{display:flex;gap:5px;margin:0 0 5px;padding:0;border:0;flex:none}#sst-top .tabs button{padding:5px 9px;border-radius:99px;background:#1a2337;color:#cbd5e1;font-weight:700;font-size:12px;white-space:nowrap}#sst-top .tabs button[aria-pressed="true"]{background:#2563eb;color:#fff}
#sst-top .bd{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#c9962b transparent;overscroll-behavior:contain}
#sst-top table{width:100%;border-collapse:collapse;font:700 12px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
#sst-top th{position:sticky;top:0;background:#0b1220;color:#9fb0c8;font-size:10px;padding:1px 2px 3px;text-align:right;border:0}#sst-top td{padding:1.5px 2px;text-align:right;border:0}#sst-top th:first-child,#sst-top td:first-child{text-align:left;white-space:nowrap;color:#fff}
#training #sst-top th s{position:absolute;left:50%;transform:translateX(-50%);top:-3px;font-size:7px;line-height:1}#training #sst-top th:first-child s{left:0;transform:none}#training #sst-top th button{display:block;position:relative;width:100%;padding:5px 0;text-align:inherit;color:inherit;background:none;white-space:nowrap}#training #sst-top th button:hover,#training #sst-top th[aria-sort$="ending"] button{color:#ffe08a}#sst-top .gt{font-size:10.5px!important;letter-spacing:-.03em}#sst-top .gt td,#sst-top .gt th{padding-left:1px;padding-right:1px}#sst-top .gt td:first-child{max-width:78px;overflow:hidden;text-overflow:ellipsis}#sst-top td i{display:inline-block;width:16px;color:#7f8fb0;font-size:10px}#sst-top tr{cursor:pointer}#sst-top tbody tr:hover{background:#17213a}#sst-top tr.on{background:#3a3010!important}#sst-top .tl{color:#9bd0ff}#sst-top .up{color:#7dff6a}#sst-top .no{color:#3d4a66}
#training .sst .hint{padding:24px 8px;text-align:center}
#training .sst .mc{display:flex;gap:12px;align-items:center;height:100%}#training .sst .ml{flex:1;min-width:0}#training .sst .mh{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}#training .sst .mh b{font-size:21px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#training .sst .mh span{color:#9fb0c8;white-space:nowrap}
#training .sst .mg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}#training .sst .mg div{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,#0b1222),#0b1222);border:1.5px solid color-mix(in srgb,var(--c) 70%,#0b1222);border-top:4px solid var(--c);border-radius:8px;padding:4px 1px 5px;text-align:center;min-width:0}
#training .sst .mg u{display:block;font-size:10.5px;letter-spacing:-.03em;font-weight:700;color:#fff;overflow:hidden;white-space:nowrap}#training .sst .mg u i+i{display:none}#training .sst .mg b{font:800 20px/1.1 Inter,system-ui,sans-serif;color:color-mix(in srgb,var(--c) 80%,#fff)}#training .sst .mg s{font-size:12px;color:#7dff6a;margin-left:2px}
#training .sst .ring{flex:none;width:104px;height:104px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#22304d 0);display:grid;place-items:center}#training .sst .ring div{width:84%;height:84%;border-radius:50%;background:#0b1222;display:flex;flex-direction:column;align-items:center;justify-content:center}#training .sst .ring b{font-size:34px;line-height:1;color:#fff}#training .sst .ring small{font-size:10px;color:#a7f3c0;letter-spacing:.05em}
#sst-ctl{grid-area:c;display:flex;gap:6px;padding:6px 8px}html:not(.sst-ph) #sst-ctl button{min-height:36px;flex-direction:row;gap:5px;white-space:nowrap;font-size:12.5px}html:not(.sst-ph) #sst-ctl i{font-size:17px}#sst-ctl button{flex:1 1 0;min-width:0;min-height:54px;border-radius:12px;background:#233150;border:1px solid #2d3b5e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:800;font-size:13px;text-align:center}#sst-ctl button:hover{background:#2d3f68}#sst-ctl i{font-size:20px;line-height:1}#sst-ctl .go{background:#16a34a;border-color:#16a34a;color:#fff}
#sst-left{grid-area:l;height:calc(100vh - var(--top,66px) - 10px);min-height:430px;overflow:auto;scrollbar-width:thin;scrollbar-color:#2a3654 transparent}#sst-left h4{font-size:12px}#sst-left .sstby{display:flex;align-items:center;gap:4px;height:24px;margin:0 0 4px}#sst-left .sstby span{margin-right:auto;color:#9fb0c8;font-size:12px}#training #sst-left .sstby button{min-width:58px;height:24px;padding:0 9px;border-radius:6px;background:#233150;color:#fff;font-size:12px;font-weight:800;text-align:center}#training #sst-left .sstby button:hover{background:#2d3f68}#training #sst-left .sstby button[aria-pressed="true"]{background:#ffd34d;color:#111}
html:not(.sst-ph) #training .sst .mc{height:auto;margin-bottom:12px}html:not(.sst-ph) #training .sst .mg{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}.sst .tah{white-space:nowrap;flex-wrap:wrap;gap:6px;letter-spacing:0}.sst .gd h5{margin:2px 0 4px;font-size:19px;color:#fff;letter-spacing:0}.sst .gd p{font-size:14px;line-height:1.4}.sst .gd .say{padding:9px 11px;border-radius:9px;background:#14331f;border:1px solid #22a04a;color:#eafff0}
.sst .gd .say.go{display:flex;align-items:center;gap:8px;background:#3a3010;border-color:#ffd34d}.sst .gd .say.go span{flex:1}#training .sst .say button{padding:7px 11px;border-radius:9px;background:#233150;color:#fff;font-weight:800;white-space:nowrap}.sst .pl.rdy{cursor:pointer;border-color:color-mix(in srgb,var(--c) 60%,#22304d)}.sst .pl.rdy:hover{background:#24304c}#training #sst-send button.am.rdy{border-color:var(--c)}.sst .gd h6{margin:12px 0 5px;font:800 12px/1.2 Inter,system-ui,sans-serif;color:#ffe08a;background:none;padding:0;text-transform:none;letter-spacing:.03em}.sst .gd ol{margin:0;padding:0 0 0 22px;list-style:decimal;color:#e6ebf5;font-size:14px;line-height:1.4}.sst .gd li{margin:0 0 5px}
.sst .pl{padding:8px 9px;margin-bottom:6px;border-radius:10px;background:#141d31;border:2px solid #22304d;border-left:6px solid var(--c)}.sst .pl.on{border-color:var(--c);background:#1c2740}
#training .sst .ph,#training .sst .ph:hover{background:none;color:#fff}#training .sst .ph{display:flex;align-items:center;width:100%;margin-bottom:5px}.sst .ph b{color:#fff;font-size:15px}.sst .ph strong{margin-left:auto;font-size:15px;color:var(--c)}.sst .rp{display:flex;flex-wrap:wrap;gap:4px}.sst .pl em{padding:2px 7px;border-radius:99px;background:#1d3a6b;color:#d6e6ff;font-size:12px}.sst .pl small{color:#9fb0c8}
.sst .sstwho{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#training .sst .sstwho button{padding:5px 9px;border-radius:8px;background:color-mix(in srgb,var(--c) 22%,#0b1220);color:#fff;font-weight:700}#training .sst .sstwho button:hover{background:#8a1f1f}
.sst .qk{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#training .sst .qk button{padding:8px 12px;border-radius:9px;background:#0f9488;color:#fff;font-weight:800;font-size:13px}#training .sst .qk button:hover{background:#12aa9c}
#training .sst .aim{margin:-4px -4px 6px;padding:6px 8px;border-radius:8px;background:var(--c);color:#111}#training .sst .aim span{color:#111;font-weight:800}
#training .sst .rw em{margin-left:auto;padding:1px 6px;border-radius:5px;background:var(--c);color:#111;font-size:11px;font-weight:800;white-space:nowrap}#training .sst .rw em+span{margin-left:0}#training .sst .rw.in{box-shadow:inset 4px 0 0 var(--c)}#training #sst-men .mn:not([aria-pressed="true"]):hover{background:none;color:inherit}#sst-men .in .pie{box-shadow:0 0 0 3px var(--c)}
#training .sst .to{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px;margin-bottom:8px}#training .sst .to button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:4px 8px;border-radius:10px;background:#14331f;border:1px solid #22a04a;color:#fff;font-weight:800;text-align:center}#training .sst .to button:hover{background:#16a34a}
#training .sst .rw{display:flex;align-items:center;width:100%;height:clamp(23px,calc((100vh - var(--top,66px) - 84px)/15 - 4px),38px);padding:0 9px;margin-bottom:4px;border-radius:6px;background:linear-gradient(#3fbf5a,#3fbf5a) 0 100%/var(--p) 3px no-repeat #1a2337;font-size:13.5px}#training .sst .rw:hover{background-color:#24304c}#training .sst .rw b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}#training .sst .rw span{margin-left:auto;padding-left:6px;font-weight:800}#training .sst .rw.low{background:linear-gradient(#e04646,#e04646) 0 100%/var(--p) 3px no-repeat #1a2337}#training .sst .rw[aria-pressed="true"]{outline:2px solid #ffd34d}
#training .sst .lg{margin:0 0 3px}#training .sst .lg em{color:#7dff6a;font-weight:800}
#training .sst .set{margin-left:auto;padding:7px 11px;border-radius:9px;background:#ffdd75;color:#1b2340;font-weight:800;font-size:13px;letter-spacing:0;white-space:nowrap}
#training .sst .sets{display:grid;gap:5px;margin-bottom:12px}#training .sst .sets button{display:flex;gap:10px;align-items:center;padding:7px 10px;border-radius:10px;background:#1a2337;border:1px solid #2a3654}#training .sst .sets i{font-size:18px;width:22px;text-align:center}#training .sst .sets b{display:block;font-size:14px;color:#fff}#training .sst .sets small{color:#9fb0c8;font-size:12px}#training .sst .sets [aria-pressed="true"]{background:#14532d;border-color:#22a04a}
html.sst-full{overflow:hidden}html.sst-full #training{position:fixed;inset:0;z-index:1000;overflow:auto;margin:0!important;padding:8px;background:#060a14;max-width:none!important}


html.sst-ph .wrap.game{padding:0;margin:0}html.sst-ph,html.sst-ph body{background:#060a14!important}html.sst-ph.sst-head header.top,html.sst-ph.sst-head #view{background:#fff;color:#131f3a}
html.sst-ph:not(.sst-head) header.top,html.sst-ph:not(.sst-head) #view{display:none!important}
html.sst-ph footer{display:none}
html.sst-ph #training{display:flex;flex-direction:column;align-items:stretch;gap:0;margin:0!important;padding:0 0 env(safe-area-inset-bottom);background:#060a14}
html.sst-ph .sst{border-radius:0}
#sst-bar{order:1;display:flex;align-items:center;gap:10px;padding:4px 8px 4px 12px;min-height:44px}#sst-bar b{font:400 19px/1 Anton,Impact,sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-bar span{color:#a7f3c0;font-size:12px;white-space:nowrap}#sst-bar button{margin-left:auto;min-height:40px;padding:0 12px;border-radius:10px;background:#233150;font-weight:800;display:flex;align-items:center;white-space:nowrap}
html.sst-ph #sst-top{order:2;min-height:0;background:#05070d;height:clamp(148px,calc(100dvh - 556px),340px);border:0;border-top:1px solid #22304d;padding:6px 8px}
html.sst-ph #sst-top .tabs button{padding:7px 11px}html.sst-ph #sst-top td{padding:4px 1px}html.sst-ph #sst-top th{background:#05070d}html.sst-ph .sst .gd h5{font-size:15px}html.sst-ph .sst .gd ol,html.sst-ph .sst .gd p{font-size:13px;margin-bottom:4px}html.sst-ph .sst .gd h6{margin:7px 0 3px}html.sst-ph .sst .gd .say{padding:6px 9px}
html.sst-ph .yardrow{order:3}html.sst-ph .yard.st{border-radius:0!important}html.sst-ph .yard.st #ground{aspect-ratio:680/501!important}html.sst-ph .tray{margin:0;border-radius:0;order:9}
html.sst-ph #sst-ctl{order:4;gap:6px;padding:6px 8px}html.sst-ph #sst-ctl button{min-height:48px;font-size:11px}html.sst-ph #sst-ctl i{font-size:18px}
#sst-send{order:6;padding:4px 8px 6px;border-top:1px solid #1f2a44}#sst-send p{margin:0 0 5px;font-size:12px}#sst-send p b{color:#fff}#sst-send div{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}#sst-send button{min-height:46px;border-radius:11px;background:#1a2337;border:1px solid #2a3654;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:800;text-align:center;line-height:1.1}#sst-send button:not([disabled]){border-color:#22a04a;background:#14331f}#sst-send i{font-size:16px;line-height:1}#sst-send .am i{font-size:14px;white-space:nowrap}#training #sst-send button.am{background:#1a2337;border:1.5px solid #2a3654;border-top:4px solid var(--c)}#training #sst-send button.am[aria-pressed="true"]{background:var(--c);border-color:var(--c);color:#111}
#training .sst-tr p{display:flex;flex-wrap:wrap;gap:0 8px;margin:0 0 5px;padding-left:8px;border-left:4px solid var(--c);font-size:13.5px;line-height:1.35}#training .sst-tr b{color:#fff}#training .sst-tr span{color:#ffe9a8}#sst-men{order:7;display:flex;gap:4px;overflow-x:auto;padding:6px 8px 10px;scrollbar-width:none;border-top:1px solid #1f2a44}#sst-men .mn{flex:none;width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;border-radius:10px;font-size:11px}#sst-men b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-men .r{opacity:.6}#training #sst-men .sstby{position:sticky;left:-8px;z-index:2;flex:none;width:48px;margin-left:-8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-radius:0 10px 10px 0;background:#233150;color:#fff;outline:0;font-size:12px}#training #sst-men .sstby i{font-size:17px;line-height:1}#training #sst-men .sstby[aria-pressed="true"]{background:#ffd34d;color:#111}#training #sst-men .sstby:focus-visible{outline:3px solid #fff}#sst-men [aria-pressed="true"]{background:#3a3010;outline:2px solid #ffd34d}
#sst-men .pie{width:36px;height:36px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#2a3654 0);display:grid;place-items:center}#sst-men .low .pie{background:conic-gradient(#e04646 calc(var(--p)*1%),#2a3654 0)}#sst-men .pie i{width:26px;height:26px;border-radius:50%;background:#0b1220;display:grid;place-items:center;font-size:12px;font-weight:800}
#sst-set{position:fixed;left:0;right:0;bottom:0;z-index:1200;max-height:72vh;overflow:auto;border-radius:16px 16px 0 0!important;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px #000c;border-top:2px solid #ffdd75}#sst-set h4 button{margin-left:auto;width:44px;height:36px;display:grid;place-items:center;border-radius:10px;background:#233150}#sst-set .sets{margin:0}#sst-set .sets button{min-height:48px}
html.sst-ph #training .sst .mc{gap:8px}html.sst-ph #training .sst .mh{margin-bottom:5px}html.sst-ph #training .sst .mh b{font-size:16px}html.sst-ph #training .sst .mg{grid-template-columns:repeat(9,minmax(0,1fr));gap:3px}html.sst-ph #training .sst .mg u{font-size:9px}html.sst-ph #training .sst .mg u i{display:none}html.sst-ph #training .sst .mg u i+i{display:inline}html.sst-ph #training .sst .mg b{font-size:16px}html.sst-ph #training .sst .mg s{display:block;font-size:10px;margin:0;line-height:1}html.sst-ph #training .sst .ring{width:66px;height:66px}html.sst-ph #training .sst .ring b{font-size:21px}html.sst-ph #training .sst .ring small{font-size:7px}html.sst-ph #training .sst .hint{padding:14px 8px}
@media (min-width:600px) and (min-height:501px){html.sst-ph #sst-top{height:210px}html.sst-ph #sst-men .mn{flex:1 0 62px}}
@media (orientation:portrait) and (max-width:600px) and (max-height:760px){#sst-bar{min-height:40px;padding-top:2px;padding-bottom:2px}#sst-bar button{min-height:36px}html.sst-ph #sst-top{height:clamp(118px,calc(100dvh - 501px),240px);padding:4px 8px}html.sst-ph #training .sst .mh{margin-bottom:3px}html.sst-ph #training .sst .hint{padding:8px}html.sst-ph #sst-ctl{padding:4px 8px}html.sst-ph #sst-ctl button{min-height:44px}#sst-send{padding:4px 8px}#sst-send p{display:none}#sst-send button{min-height:44px}#sst-men{padding:3px 8px 5px}#sst-men .mn{padding:3px 2px}}
@media (orientation:landscape) and (max-height:500px){html.sst-ph #training{--fw:min(56vw,calc(100vh*1.357));padding-left:var(--fw)}html.sst-ph .yardrow{position:fixed;left:0;top:0;bottom:0;width:var(--fw);background:#060a14;display:grid!important;align-items:center}html.sst-ph .tray{display:none}html.sst-ph.sst-head .yardrow{display:none!important}html.sst-ph #sst-top{height:128px}html.sst-ph #sst-set{max-height:92vh;left:var(--fw)}html.sst-ph #sst-ctl button{min-height:42px}}
#sst-top .snd{flex:none;margin:0 0 7px;padding:7px 8px 8px;border-radius:10px;background:#101a2e;border:1px solid #2a3c66}#sst-top .snd.rdy{border-color:#ffd34d;background:#2a2410}#sst-top .snd p{margin:0 0 6px;font-size:13px;line-height:1.25;color:#cbd5e1}#sst-top .snd p b{color:#ffe08a}#sst-top .snd .nt{color:#fff;font-weight:700}#sst-top .snd div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#training #sst-top .snd button{display:flex;align-items:center;gap:4px;min-width:0;min-height:29px;padding:2px 6px;border-radius:8px;background:#1a2337;border:1px solid color-mix(in srgb,var(--c) 45%,#22304d);color:#e6ebf5;font-size:11.5px;font-weight:700;text-align:left;line-height:1.05}#training #sst-top .snd button span{flex:1;min-width:0}#training #sst-top .snd button small{color:#9fb0c8;font-size:10.5px}#training #sst-top .snd button i{font-style:normal}#training #sst-top .snd button:hover{background:#2a3c66}#training #sst-top .snd.rdy button:hover{background:#15803d}#training #sst-top .snd button[aria-pressed="true"]{background:color-mix(in srgb,var(--c) 30%,#1a2337);border-color:var(--c)}#sst-top .snd button:disabled{opacity:.45}
#sst-top .snd.two div{grid-template-columns:repeat(2,minmax(0,1fr))}.sst .gd h6 small{margin-left:7px;color:#9fb0c8;font-weight:600;font-size:11px}.sst .idle{display:flex;flex-wrap:wrap;gap:4px}#training .sst .idle button{padding:4px 8px;border-radius:99px;background:#141b2b;border:1px solid #2a3242;color:#8791ab;font-size:11px;font-weight:600;filter:grayscale(1)}#training .sst .idle button:hover{color:#fff;background:#2a3242}#training .sst .idle button[aria-pressed="true"]{color:#fff;border-color:#fff;filter:none}#training .sst .gd h6.idh{color:#8791ab}#training #sst-send button.idl{opacity:.5;filter:grayscale(1)}
html.sst-dt #training>.dthead,html.sst-dt #training>.dtcorner,html.sst-dt #training>.dtbelow{display:none!important}html.sst-dt{overflow:hidden;scrollbar-gutter:auto}
html.sst-dt #training.dtx{padding:8px 10px;background:linear-gradient(#0e1c45,#070d1f 220px);align-content:start;overflow:auto}html.sst-dt #training.dtx>*{max-width:none!important;margin:0!important}
html.sst-dt:not(.sst-ph){--fw:calc((100vh - 66px - 62px)*1.62)}html.sst-dt:not(.sst-ph) #training{grid-template-columns:232px minmax(0,max(420px,var(--fw))) minmax(330px,1fr)!important;grid-template-rows:auto auto 1fr!important;grid-template-areas:"b b b" "l c r" "l f r"!important}
html.sst-dt .yard{aspect-ratio:1.62!important;display:block!important;border-radius:10px!important;background:#2c7a22!important}html.sst-dt #ground{aspect-ratio:auto!important;height:100%!important}
#sst-dtb{grid-area:b;display:flex;align-items:center;gap:16px;height:50px;padding:0 10px 0 14px;background:linear-gradient(#20449a,#123277);border:1px solid #6f8fe0}#training #sst-dtb .br{font:italic 400 27px/1 Impact,Anton,sans-serif;padding:5px 12px;background:#000;border:2px solid #9aa9c9;border-radius:6px;white-space:nowrap}#sst-dtb .br i{color:#ff4a50}#sst-dtb .br em{color:#6b9bff}#sst-dtb .cl{display:flex;align-items:baseline;gap:8px;white-space:nowrap}#sst-dtb .cl b{font:400 21px/1 Anton,Impact,sans-serif;color:#fff}#sst-dtb u{color:#ffd23a;font-weight:800}#sst-dtb small{color:#cfe0ff}#training #sst-dtb p{flex:1;min-width:0;margin:0;color:#ffe08a;font-weight:700;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-dtb button{min-height:36px;display:flex;align-items:center;gap:5px;padding:0 13px;border-radius:9px;background:#0d2256;border:1px solid #6f8fe0;color:#fff;font-weight:800;white-space:nowrap}#sst-dtb .x{background:#c3202a;border-color:#ff8a8f}
#sst-ctl button[aria-pressed="true"],#sst-ctl button[aria-pressed="true"]:hover{background:#ffd34d;border-color:#ffd34d;color:#111}html:not(.sst-ph) .sst .gd{display:grid;grid-template-columns:1fr 1fr;gap:6px}html:not(.sst-ph) .sst .gd>*{grid-column:1/-1;margin:0}html:not(.sst-ph) .sst .gd>.pl{grid-column:auto;padding:5px 7px}.sst .gd>h5,.sst .gd>h5+p{display:none}.sst .pl em{font-size:11px;padding:1px 6px}.sst .ph b{font-size:13.5px}
.sst .dots{display:flex;gap:5px;margin:0 0 6px}.sst .dots i{width:15px;height:15px;border-radius:50%;background:#2a3654}.sst .dots i.y{background:#ffd23a}.sst .dots i.g{background:#3cc86a}.sst .dots i.now{background:#fff;box-shadow:0 0 0 2px #ffd23a}
html.sst-dt.sst-ph #training.dtx{padding:0;background:#060a14}html.sst-dt.sst-ph .yard{border-radius:0!important}html.sst-dt.sst-ph #sst-send div{grid-auto-columns:minmax(78px,1fr);overflow-x:auto;scrollbar-width:none;padding-bottom:1px}
html:not(.sst-ph) #sst-top .tabs{gap:3px}html:not(.sst-ph) #sst-top .tabs button{padding:5px 6px;font-size:11px;letter-spacing:-.01em}html:not(.sst-ph) #training .sst .mh{flex-wrap:wrap;gap:0 8px}html.sst-dt.sst-ph #sst-top{height:clamp(118px,calc(100dvh - 472px),420px)!important}html.sst-dt.sst-ph #sst-ctl button{font-size:10.5px;letter-spacing:-.02em}html.sst-dt .game .cbdlg,.game #training.dtx>.cbdlg{max-width:none!important}
#sst-cam{display:flex;gap:6px;padding:6px 8px}#sst-cam button{flex:none;min-width:46px;min-height:36px;border-radius:12px;background:#233150;border:1px solid #2d3b5e;color:#fff;font-weight:800;font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center}#sst-cam button:hover{background:#2d3f68}#training #sst-cam .cm{flex:1;min-width:0;gap:8px;font-size:13px;white-space:nowrap;overflow:hidden}#sst-cam .cm small{font-size:11.5px;color:#9fb0c8}html.sst-bo .yardrow{outline:4px solid #ffd34d!important;outline-offset:-1px;border-radius:10px}#training .sst button.bo{flex:none;width:auto;min-width:0;padding:0 12px;border:0;border-radius:12px;background:#ffd34d;color:#111;font-size:13px;font-weight:900;white-space:nowrap;display:flex;align-items:center;gap:8px}#training .sst button.bo small{color:#3a2a00;font-size:11.5px;font-weight:700}html.sst-ph #training .sst button.bo{font-size:11px;padding:0 8px;min-height:34px}
#training #sst-cam .cm[aria-pressed="true"]{background:#1c2740;border:2px solid var(--c)}
html:not(.sst-ph) #training #sst-ctl button{flex:1 1 auto;padding-left:6px;padding-right:6px}@media (max-width:1400px){html:not(.sst-ph) #training #sst-ctl button{padding-left:3px;padding-right:3px;gap:3px}html:not(.sst-ph) #training #sst-ctl button[data-do="bg"] i{display:none}}html:not(.sst-ph) #training #sst-ctl #sbx-sfinb{flex:0 0 auto;padding:0 8px}@media (max-width:1300px){html:not(.sst-ph) #training #sst-ctl button[data-do="bg"]{display:none}}html.sst-dt:not(.sst-ph){--fw:calc((100vh - 66px - 122px)*1.62)}html.sst-dt:not(.sst-ph) #training{grid-template-rows:auto auto auto 1fr!important;grid-template-areas:"b b b" "l c r" "l f r" "l z r"!important}html:not(.sst-ph) #sst-cam{align-self:start}#sst-cam{grid-area:z}html.sst-dt.sst-ph #sst-cam{order:3;padding:5px 8px 0}html.sst-dt.sst-ph #sst-cam button{min-height:38px}html.sst-dt.sst-ph #sst-top{height:clamp(104px,calc(100dvh - 61.8vw - 276px),420px)!important}
@media (orientation:landscape) and (max-height:500px){#sst-top .gt{font-size:9.5px!important}#sst-top .gt td:first-child{max-width:70px}html.sst-dt.sst-ph #sst-top{height:128px!important}html.sst-dt.sst-ph #sst-ctl button{font-size:9.5px;letter-spacing:-.04em}html.sst-dt.sst-ph #sst-top .tabs button{padding:6px 8px;font-size:11.5px}html.sst-dt.sst-ph #training.dtx{--fw:min(56vw,calc(100vh*1.62));padding-left:var(--fw)}}`;
  window.__sbxSocSt = { draw, dt: DX, cam, get arming() { return !!arm; } };
  const look = () => { try { pieOn = piesOn(); const on = wanted() && (isST() || isDT()); roomOn = on && roomy(); if (on) { pieHook(T()?.ground); seatHook(T()?.field); } } catch (_) {} };
  draw(); look(); { const pg = $("training"); if (pg) new MutationObserver(() => setTimeout(() => { look(); draw(); }, 0)).observe(pg, { attributes: true, attributeFilter: ["hidden"] }); }   // no half second of the wrong trainer first
  setInterval(() => { if (!document.hidden) { look(); draw(); } }, 500);
})();

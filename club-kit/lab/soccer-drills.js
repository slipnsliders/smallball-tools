// 👟 Soccer Standard Trainer drills (Benton, Jan 1 2027: "What similar modes to around the horn, cleats off, etc could we do for soccer ST? ... a few
// more specialized stations than one giant field?" then "all those modes are great, and we can add lines to the trainer"). Private kit only for now.
//  - One row of options, and each one turns off the skills it doesn't train (Benton, Jan 1: "Id rather the options turn the skills off. Having individual
//    buttons feels too much"). A rep in a skill that's off earns nothing and spends no TP (the page's own count for it is emptied before the page reads it).
//    Boots Off = open play without Running and Reaction, like baseball's Cleats Off. Those two are about 80% of all reps in open play.
//  - Rotate (Benton, Jan 1: "Make rotating men easy"): one tap moves every group to the next station; Auto does it every 2 minutes.
//  - Drills: your men are placed in groups on the page's own field, each group keeps its own ball, and the lines are painted on the grass under them.
//    Carry a man anywhere and he joins the nearest group. Nothing is sent or read here, and your lineup is never touched. Deluxe Trainer: always off.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocDrills) return;
  const FX = 16777216, $ = (id) => document.getElementById(id), KEY = "sbx-soc-drill";
  const SK = ["runPower", "kickPower", "aim", "dribble", "drive", "intercept", "reaction", "jumpSkill", "catchSkill"], KEEP = ["jumpSkill", "catchSkill"];
  // places are the page's own field spots: goal line x -50 to midfield x 10, y -30 to 34
  const ring = (name, x, y, r, reps, job) => ({ name, x, y, r, reps, job }), box = (reps) => ({ name: "Shooting line", box: 1, x: -39, y: 0, reps });
  const DRILLS = {
    open: { name: "Open play", use: ["Press Send all and they spread out over the whole field on their own.", "Want a man somewhere else? Carry him there, or pick him and choose a spot on his card.", "Good for a bit of everything. Most of the TP goes into Running and Reaction."], tip: "SmallBall's own free practice. Every skill trains.", at: [] },
    boots: { name: "👟 Boots Off", use: ["Works like Open play, but Running and Reaction earn nothing and cost no TP.", "Use it when you want TP to go into Kicking, Aiming, Dribbling, Driving and Intercepting.", "It stays on until you pick something else."], tip: "Open play with Running and Reaction off, so your TP goes into the ball skills.", off: ["runPower", "reaction"], at: [] },
    shoot: { name: "Shooting line", use: ["Up to eight men shoot from the box. The rest pass in the ring and wait their turn.", "Put the men who need Kicking and Aiming most in the box: carry them there, or use Send him to.", "Press Rotate and the men who were passing step into the box.", "Keep a man in goal. Every shot trains him too."], tip: "Trains Kicking and Aiming, plus Jumping and Catching for your keeper. Up to eight men shoot and the rest pass it around.", at: [box(["kickPower", "aim"]), ring("Passing ring", -8, 4, 12, ["kickPower", "aim"])], first: 8 },
    ring: { name: "Around the Box", use: ["Each ring passes the ball around one man in the middle, who tries to cut it out.", "Press Rotate and the next man goes in the middle.", "Pick your best passer for the outside and a defender for the middle."], tip: "Trains Kicking and Aiming on the outside of each ring, and Intercepting for the man in the middle.", at: [ring("Ring 1", -28, 3, 11, ["kickPower", "aim"]), ring("Ring 2", -3, 3, 11, ["kickPower", "aim"])], mid: 1 },
    keeper: { name: "Keeper day", use: ["Put the man you want to train in goal first: pick him, then choose Goal.", "Everyone else shoots at him and spends no TP, so it's safe for tired men.", "Change keepers any time by sending another man to Goal."], tip: "Trains only your keeper's Jumping and Catching. Everyone else shoots at him and spends no TP.", at: [box([])], first: 15 },
    duel: { name: "1-on-1", use: ["Three zones. In each one, a man keeps the ball and another tries to take it.", "They swap turns on their own every 12 seconds, so there's nothing to press.", "Three or more in a zone is fine: the others wait at the edge.", "Carry a man to another zone to change who he faces."], tip: "Trains Dribbling and Driving for the man on the ball, and Intercepting for the man after it. They take turns on their own.", at: [["Zone 1", -30, 14], ["Zone 2", -5, 14], ["Zone 3", -18, -14]].map(([n, x, y]) => ({ ...ring(n, x, y, 10, []), duel: 1 })) },
    three: { name: "3 stations", use: ["Your men split into three groups, one at each station.", "Press Rotate and every group moves on to the next station.", "Turn on Auto and they rotate every 2 minutes by themselves.", "Carry a man to another station to move only him."], tip: "Shooting line: Kicking, Aiming. Passing ring: those plus Intercepting. Dribble box: Dribbling, Driving, Intercepting.", at: [box(["kickPower", "aim"]), ring("Passing ring", -8, 19, 10, ["kickPower", "aim", "intercept"]), ring("Dribble box", -8, -15, 11, ["dribble", "drive", "intercept"], "drive")], first: 5 }
  };
  let drill = "open", auto = false, turned = 0, D = null, note = "";
  try { if (localStorage.getItem(KEY) === "boots") drill = "boots"; } catch (_) {}
  const save = () => { try { drill === "boots" ? localStorage.setItem(KEY, drill) : localStorage.removeItem(KEY); } catch (_) {} };   // Boots Off stays on after a refresh; a drill doesn't
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdrills !== false; } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const h = document.querySelector("#training .dthead"); return !!$("training") && !$("training").hidden && !(h && h.getClientRects().length); };

  // ---- reps that count
  const hooked = new WeakSet();
  function hook(f) {
    if (!f || hooked.has(f) || typeof f.step !== "function" || !f.team) return;
    const step = f.step;
    f.step = function (ms) {
      const r = step.call(this, ms);
      if (wanted() && (DRILLS[drill].off || D) && isStNow) for (let i = 0; i < 15; i++) {
        const live = this.team.getPlayer(i)?.live?.(); if (!live) continue;
        const can = D && D.f === this ? D.reps(i) : null;
        for (const k of SK) if (live[k] && (DRILLS[drill].off?.includes(k) || (can && !can.includes(k)))) live[k].train_ = 0;
      }
      return r;
    };
    // where you let go of a man. He trails behind your hand, so after a quick flick he can land short: the spot you meant still counts
    const put = f.put;
    if (typeof put === "function") f.put = function (b, x, y, ...a) { const r = put.call(this, b, x, y, ...a); if (D && D.f === this) { const i = this.who(b); if (D.grp.has(i)) D.want.set(i, [x, y, Date.now()]); } return r; };
    hooked.add(f);
  }
  let isStNow = false;

  // ---- drills
  function stop() {
    if (!D) return; const d = D; D = null;
    for (const k of ["inPlay", "others", "chase", "press", "roam", "stir", "haveBall_2", "sweep"]) delete d.act[k];
    for (const i of d.grp.keys()) d.f.job(i, "");
    try { if (d.ground.painting === d.paint) d.ground.painting = d.was; } catch (_) {}
    try { d.f.positions({}, () => true); } catch (_) {}
  }
  // everyone back to his place. SmallBall's Positions leaves a resting keeper resting, so the last man who kept goal goes back there too
  let calls = 0, keeper = 0;
  function out() {
    const t = T(); if (!t) return; $("fill")?.click();
    setTimeout(() => { const f = T()?.field; if (f !== t.field || t.club.men.some((m, i) => f.station(i) === "goal")) return; if (t.club.men[keeper]?.tp >= 5) f.go(keeper, "goal"); }, 150);
  }
  function start(id, groups, tries = 0) {
    const had = !!D, me = ++calls; stop(); drill = id; note = ""; turned = Date.now();
    const t = T(), def = DRILLS[id];
    // everyone is resting when the trainer opens, so picking a drill also sends them out to it
    if (t?.field && isST() && tries < 8 && t.club.men.filter((m, i) => t.field.station(i) === "play").length < (def.at.length ? 4 : 1) && t.club.men.filter((m) => m.tp >= 5).length > 4) {
      if (!tries) out(); note = "Everyone is on the way."; save(); setTimeout(() => { if (me === calls) start(id, groups, tries + 1); }, 400); return draw(); }
    if (!t || !def.at.length || !isST()) { if (def.at.length) drill = "open"; else if (t && had && !tries) $("fill")?.click(); save(); return draw(); }
    const f = t.field, act = f.openAct; if (!act) { drill = "open"; note = "The field is still getting ready. Try again in a moment."; return draw(); }
    const men = []; for (let i = 0; i < 15; i++) if (f.station(i) === "play" && t.club.men[i].tp >= 5) men.push(i);
    if (men.length < 4) { drill = "open"; note = "You need at least four men with TP for a drill."; return draw(); }
    const grp = new Map(), at = def.at, homes = {};   // man -> group number
    const rings = at.map((z, n) => n).filter((n) => !at[n].box);
    if (groups) { groups.forEach((l, g) => l.forEach((i) => { if (men.includes(i)) grp.set(i, g); })); for (const i of men) if (!grp.has(i)) grp.set(i, at.length - 1); }
    else {
      const rest = men.slice();
      if (at[0].box) { const n = id === "three" ? Math.min(5, Math.ceil(rest.length / 3)) : Math.min(def.first, at.length > 1 ? Math.max(1, rest.length - 3) : rest.length); rest.splice(0, n).forEach((i) => grp.set(i, 0)); }
      rest.forEach((i, k) => grp.set(i, rings[Math.floor(k * rings.length / rest.length)]));
    }
    const mids = new Set(), f2 = (i) => f.body(f.bodyOf(i));
    at.forEach((z, n) => { if (z.box) return; const us = [...grp].filter((e) => e[1] === n).map((e) => e[0]); us.forEach((i, k) => {
      if (def.mid && us.length > 3 && k === 0) { mids.add(i); homes[i] = [z.x, z.y]; return; }
      const m = def.mid && us.length > 3 ? us.length - 1 : us.length, j = def.mid && us.length > 3 ? k - 1 : k, a = 2 * Math.PI * j / m; homes[i] = [z.x + Math.cos(a) * z.r * .8, z.y + Math.sin(a) * z.r * .8]; }); });
    act.calmStrikers?.();
    D = { id, f, act, ground: t.ground, grp, mids, at, set: new Map(), want: new Map(), ball: new WeakMap(),
      reps(i) { const g = grp.get(i); if (f.bodyOf(i) >= 0 && f.station(i) === "goal") return KEEP; if (g === undefined) return all; if (at[g].duel) { const p = d0.pair?.get(g); return !p ? [] : p[0] === i ? ["dribble", "drive"] : p[1] === i ? ["intercept"] : []; } return def.mid && mids.has(i) ? ["intercept"] : at[g].reps; } };
    const d0 = D, all = [...new Set(at.flatMap((z) => z.duel ? ["dribble", "drive", "intercept"] : z.reps))];
    const d = D, who = (b) => grp.get(f.who(act.indexOf(b)));
    // each ball belongs to one group: only its men chase it, press it and get the pass
    const own = (b) => { if (!rings.length) return -1; let g = d.ball.get(b); if (g === undefined) { const all = [act.playBall, ...act.extras].filter(Boolean), n = all.indexOf(b); g = rings[(n < 0 ? 0 : n) % rings.length]; d.ball.set(b, g); } return g; };
    const P = Object.getPrototypeOf(act); let only = null;
    act.inPlay = function () { const l = P.inPlay.call(this); return only === null ? l : l.filter((m) => { const g = who(m); return g === undefined || g === only; }); };
    act.others = function (m) { const g = who(m), l = P.others.call(this, m), same = g === undefined ? l : l.filter((o) => who(o) === g); return same.length ? same : l; };
    for (const k of ["chase", "press"]) act[k] = function (b, ...a) { const keep = only; only = b === this.keeperBall ? null : own(b); try { return P[k].call(this, b, ...a); } finally { only = keep; } };
    // a man looks for the ball of his own group, never the nearest one of somebody else's
    const among = (g, a, fn) => { const pb = a.playBall, ex = a.extras, mine = [pb, ...ex].filter((b) => b && own(b) === g), keep = only; a.playBall = mine[0] || null; a.extras = mine.slice(1); only = g; try { return fn(); } finally { a.playBall = pb; a.extras = ex; only = keep; } };
    act.roam = function (m) { const g = who(m); if (g === undefined || !rings.includes(g)) return P.roam.call(this, m);
      const h = this.homes.get(this.indexOf(m)); if (!h) return among(g, this, () => P.roam.call(this, m));
      const C = Object.getPrototypeOf(m.getD2()).constructor; m.runTo_1(new C().$D2_2(Math.round((h[0] + (Math.random() - .5) * 5) * FX), Math.round((h[1] + (Math.random() - .5) * 5) * FX))); };
    act.stir = function () { for (const g of rings) among(g, this, () => P.stir.call(this)); };
    // passing groups: a loose ball that left the ring goes back to the middle of it, and a man without it stays near his spot on the ring
    act.sweep = function () {
      P.sweep.call(this);
      for (const b of [this.playBall, ...this.extras]) { const z = b && at[own(b)]; if (!z || z.box || z.duel || b.takenBy() || this.lure?.ball === b) continue;
        const p = b.at(), x = p.getX() / FX, y = p.getY() / FX; if (Math.hypot(x - z.x, y - z.y) < z.r + 5) continue;
        const m = f.body(0), C = Object.getPrototypeOf(m.getD2()).constructor; b.stop(); b.standAt_1(new C().$D2_2(Math.round(z.x * FX), Math.round(z.y * FX))); }
    };
    if (at.some((z) => z.duel)) duels(d, P, among, own);
    for (const [i, g] of grp) if (at[g].job) f.job(i, at[g].job);
    if (rings.length && f.playBalls < Math.min(3, rings.length)) f.setBalls(Math.min(t.club.balls ?? 3, rings.length));
    f.places(homes);
    for (const [i, xy] of Object.entries(homes)) d.set.set(+i, xy);
    // the box: each man gets a shooting spot, the same note the page makes when you carry a man into the box, and he runs there himself. Orders go through its own queue
    let Order = null; const send = f.send; try { f.send = (a) => { Order = a.constructor; }; f.focus(-1); } finally { if (Object.hasOwn(f, "send")) delete f.send; if (f.send !== send) f.send = send; }
    const line = [...grp].filter((e) => at[e[1]].box).map((e) => e[0]);
    line.forEach((i, k) => { const y = line.length > 1 ? -15 + 30 * k / (line.length - 1) : 0, x = k % 2 ? -35 : -40; d.set.set(i, "box");
      f.send(new Order(() => { const n = f.bodyOf(i), b = f.body(n); act.homes.set(n, [x, y]); act.noise.set(n, [0, 0]); act.strikers.set(b, { at: act.standing(x, y), ball: null, shot: -1e9, sent: act.ms, since: act.ms }); act.zoneTraining_1(b); })); });
    save(); paint(d); draw();
  }
  // Rotate: 3 stations = every group moves on one station. Shooting line = the men who were passing step into the box. Around the Box = the next man goes in the middle
  const turns = () => !!D && ["shoot", "ring", "three"].includes(D.id);
  function rotate() {
    if (!turns()) return; const id = D.id; let g = D.at.map((z, n) => [...D.grp].filter((e) => e[1] === n).map((e) => e[0]));
    if (id === "three") g.unshift(g.pop());
    else if (id === "ring") g = g.map((l) => { const m = l.find((i) => D.mids.has(i)), q = l.filter((i) => i !== m); return m === undefined ? l : [...q, m]; });
    else { const n = g[0].length, l = [...g[1], ...g[0]]; g = [l.slice(0, n), l.slice(n)]; }
    start(id, g);
  }
  // 1-on-1: in each zone one man has the ball and keeps driving it away from the other; the rest of the group waits at the edge. Turns change every 12 seconds of practice
  function duels(d, P, among, own) {
    const { act, f, at } = d; d.pair = new Map(); let turn = 0, since = act.clock; const tries = new Map();
    const body = (i) => f.body(f.bodyOf(i)), men = (g) => [...d.grp].filter((e) => e[1] === g && f.station(e[0]) === "play").map((e) => e[0]);
    const xy = (b) => { const p = b.getD2(); return [p.getX() / FX, p.getY() / FX]; }, spot = (m, x, y) => { const p = m.getD2(), C = act.randomSource && Object.getPrototypeOf(p).constructor; return new C().$D2_2(Math.round(x * FX), Math.round(y * FX)); };
    const deal = () => at.forEach((z, g) => { const l = men(g); d.pair.set(g, l.length ? [l[turn % l.length], l[(turn + 1) % l.length]] : []); });
    deal();
    act.haveBall_2 = function (m, b) {
      const i = f.who(this.indexOf(m)), g = d.grp.get(i), z = at[g], p = d.pair.get(g);
      if (b === this.keeperBall || !z || !z.duel || !p || own(b) !== g) return P.haveBall_2.call(this, m, b);
      this.chasers.delete(b);
      // he won it, or the two of them are stuck on it (more than 3 touches in half a second): the ball goes to a fresh spot in the zone and they go again
      const t = (tries.get(b) || 0) + 1; tries.set(b, t);
      if (i !== p[0] || t > 3) { const a = Math.random() * 2 * Math.PI; b.stop(); b.standAt_1(spot(m, z.x + Math.cos(a) * z.r * .6, z.y + Math.sin(a) * z.r * .6)); this.zoneTraining_1(m); return; }
      const [x, y] = xy(m), [ex, ey] = p[1] === undefined || p[1] === i ? [z.x, z.y] : xy(body(p[1])); let best = null, far = -1;
      for (let n = 0; n < 8; n++) { const a = Math.random() * 2 * Math.PI, q = [z.x + Math.cos(a) * z.r * .75, z.y + Math.sin(a) * z.r * .75], s = Math.hypot(q[0] - ex, q[1] - ey) - .3 * Math.abs(Math.hypot(q[0] - x, q[1] - y) - 7); if (s > far) { far = s; best = q; } }
      m.driveTo(b, spot(m, ...best));
    };
    act.sweep = function () {
      if (this.clock - since > 12) { since = this.clock; turn++; deal(); }
      tries.clear(); P.sweep.call(this);
    };
    act.stir = function () {};
    act.roam = function (m) { const i = f.who(this.indexOf(m)), h = this.homes.get(this.indexOf(m)); if (!h || d.pair.get(d.grp.get(i))?.includes(i)) return P.roam.call(this, m); m.runTo_1(spot(m, h[0] + (Math.random() - .5) * 3, h[1] + (Math.random() - .5) * 3)); };
    const go = function (b, holder) {
      const g = own(b), p = d.pair.get(g); if (!p?.length) return;
      const a = body(p[0]), e = p[1] === undefined || p[1] === p[0] ? null : body(p[1]);
      if (!holder) { if (!a.tackling()) a.gotoBall(b); if (e && !e.tackling()) e.gotoBall(b); this.chasers.set(b, e ? [a, e] : [a]); return; }
      if (holder !== a) return;
      if (e && !e.tackling()) { const [x, y] = xy(e), [hx, hy] = xy(a); e.gotoBall(b); this.chasers.set(b, [e]); if (Math.hypot(x - hx, y - hy) > 12) return; }
    };
    act.chase = function (b) { return b === this.keeperBall ? P.chase.call(this, b, 0) : go.call(this, b, null); };
    act.press = function (b, m) { return go.call(this, b, m); };
  }
  // a man carried somewhere else joins the group he was dropped in
  function follow() {
    const d = D; if (!d) return;
    if (T()?.field !== d.f || !isST() || d.f.openAct !== d.act) { stop(); drill = "open"; return; }
    for (const [i, [x, y, at]] of d.want) {
      if (Date.now() - at < 600 || d.ground.hand) continue; d.want.delete(i); if (d.f.station(i) !== "play") continue;
      let to = -1, near = 1e9; d.at.forEach((z, n) => { const q = z.box ? (x < -33.5 && Math.abs(y) < 20.2 ? -99 : 1e8) : Math.hypot(x - z.x, y - z.y) - z.r; if (q < near) { near = q; to = n; } });
      if (to >= 0 && to !== d.grp.get(i)) return join(i, to);
    }
    for (const [i, g] of d.grp) {
      const b = d.f.bodyOf(i), h = d.act.homes.get(b), was = d.set.get(i); if (!h || d.f.station(i) !== "play") continue;
      if (was === "box" ? d.act.strikers.has(d.f.body(b)) : was && Math.hypot(h[0] - was[0], h[1] - was[1]) < .5) continue;
      if (was === "box" && !d.seen?.has(i)) { (d.seen ||= new Set()).add(i); continue; }
      let to = g, near = 1e9; d.at.forEach((z, n) => { const q = z.box ? (d.act.strikers.has(d.f.body(b)) ? -99 : 1e8) : Math.hypot(h[0] - z.x, h[1] - z.y) - z.r; if (q < near) { near = q; to = n; } });
      const z = d.at[to]; if (!z.box && near > 0) { const k = z.r * .8 / (near + z.r); h[0] = z.x + (h[0] - z.x) * k; h[1] = z.y + (h[1] - z.y) * k; }   // dropped outside the line: he takes a spot just inside it
      if (to !== g) d.f.job(i, d.at[to].job || ""); d.grp.set(i, to); d.mids.delete(i); d.set.set(i, d.at[to].box ? "box" : [...h]);
    }
  }
  // lines on the grass: a copy of the page's own field picture with the groups drawn on it, so your men run over the lines
  function paint(d) {
    const g = d.ground, src = g.painting; if (!src) return; const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w || !h) return;
    const r = g.canvas.getBoundingClientRect(), i = g.canvas.width / r.width, A = g.paintAt;
    const pt = (x, y) => { const c = g.client(x, y); return [(((c[0] - r.left) * i - g.ox) / g.k - A.x) * w / A.w, (((c[1] - r.top) * i - g.oy) / g.k - A.y) * h / A.h]; };
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), s = w / A.w; x.drawImage(src, 0, 0, w, h);
    x.lineJoin = "round";
    for (const z of d.at) {
      const line = z.box ? [[-49.5, -20], [-33.5, -20], [-33.5, 20], [-49.5, 20]] : Array.from({ length: 48 }, (_, n) => [z.x + Math.cos(n * Math.PI / 24) * z.r, z.y + Math.sin(n * Math.PI / 24) * z.r]);
      x.beginPath(); line.forEach((p, n) => { const q = pt(...p); n ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath();
      x.fillStyle = "rgba(255,255,255,.07)"; x.fill(); x.strokeStyle = "#ffd34d"; x.lineWidth = 2.5 * s; x.setLineDash([9 * s, 6 * s]); x.stroke(); x.setLineDash([]);
      const q = z.box ? pt(-41, 21.5) : pt(z.x, z.y + z.r + 1.6);
      x.font = `700 ${14 * s}px Barlow,system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 4 * s; x.strokeStyle = "rgba(0,0,0,.65)"; x.strokeText(z.name, ...q); x.fillStyle = "#fff"; x.fillText(z.name, ...q);
    }
    d.was = src; d.paint = c; g.painting = c;
  }

  // ---- the row above the trainer
  const CSS = `#sbx-socdr{display:flex;flex-direction:column;gap:6px;margin:0 0 8px;font:700 14px/1.2 Barlow,system-ui,sans-serif}
#sbx-socdr .w{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#sbx-socdr .l{min-width:44px}
#sbx-socdr button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 11px;border-radius:8px;border:1px solid #2a3c66;background:#13254a;color:#f4ebd9;font:700 14px/1 Barlow,system-ui,sans-serif;cursor:pointer}
#sbx-socdr button:hover{background:#2a3c66}
#sbx-socdr button:focus-visible{outline:3px solid #f5b301;outline-offset:2px}
#sbx-socdr .w button[aria-pressed="true"]{background:#f5b301;color:#111;border-color:#f5b301}
#sbx-socdr .r{display:inline-flex;gap:6px;margin-left:10px}
#sbx-socdr .r[hidden]{display:none}
#sbx-socdr .r button{background:#15803d;border-color:#15803d;color:#fff}
#sbx-socdr .n{font-weight:600;font-size:13px}
@media (pointer:coarse){#sbx-socdr button{height:40px}}`;
  function draw() {
    const yard0 = document.querySelector("#training .yard"), yard = yard0?.closest(".yardrow") || yard0, old = $("sbx-socdr");
    if (!yard || !wanted() || !isST()) { old?.remove(); return; }
    let el = old;
    if (!el) {
      if (!$("sbx-socdr-css")) { const s = document.createElement("style"); s.id = "sbx-socdr-css"; s.textContent = CSS; document.head.append(s); }
      el = document.createElement("div"); el.id = "sbx-socdr";
      const r = document.createElement("div"), l = document.createElement("span"); r.className = "w"; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Drill"); l.className = "l"; l.textContent = "Drill"; r.append(l); el.append(r);
      const btn = (to, text, tip, go) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = tip; b.onclick = go; to.append(b); return b; };
      for (const [id, d] of Object.entries(DRILLS)) btn(r, d.name, d.tip, () => start(id)).dataset.id = id;
      const t = document.createElement("span"); t.className = "r"; r.append(t); btn(t, "🔄 Rotate", "Everyone moves on to the next spot", rotate).dataset.go = "rotate";
      btn(t, "Auto", "Rotate by itself every 2 minutes", () => { auto = !auto; turned = Date.now(); draw(); }).dataset.go = "auto";
      const n = document.createElement("div"); n.className = "n"; n.setAttribute("role", "status"); el.append(n);
    }
    const nx = el.nextElementSibling; if (nx !== yard && !(nx?.id === "sbx-socspd" && nx.nextElementSibling === yard)) (yard.previousElementSibling?.id === "sbx-socspd" ? yard.previousElementSibling : yard).before(el);   // never moved without need: that would undo a swipe along the row
    const put = (b, v) => { v = String(v); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); };
    for (const b of el.querySelectorAll("[data-id]")) put(b, b.dataset.id === drill);
    put(el.querySelector('[data-go="auto"]'), auto); const rr = el.querySelector(".r"); if (rr.hidden === turns()) rr.hidden = !turns();
    el.classList.toggle("says", !!note); const txt = note || DRILLS[drill].tip + (D && D.at.length > 1 ? " Carry a man to another group to move him." : "");
    if (el.lastElementChild.textContent !== txt) el.lastElementChild.textContent = txt;
  }
  const tick = () => { const t = T(); isStNow = isST(); if (t) { hook(t.field); const k = t.field?.team && t.club?.men ? t.club.men.findIndex((m, i) => t.field.station(i) === "goal") : -1; if (k >= 0) keeper = k; } follow(); if (auto && turns() && Date.now() - turned > 120000) { if (t.club.men.filter((m, i) => t.field.station(i) === "play").length >= 4) rotate(); else turned = Date.now(); } /* resting men are never called back by Auto */ draw(); };
  // the send buttons: this man goes to that group
  const join = (i, n) => { if (!D?.at[n]) return; const g = D.at.map((z, k) => [...D.grp].filter((e) => e[1] === k && e[0] !== i).map((e) => e[0])); g[n].push(i); start(D.id, g); };
  window.__sbxSocDrills = { start, rotate, join, get on() { return D; }, get id() { return drill; }, get note() { return note; }, get auto() { return auto; },
    guide: () => { const d = DRILLS[drill]; return { name: d.name, tip: d.tip, use: d.use, off: d.off || [], at: d.at.map((z, g) => ({ name: z.name, reps: z.duel ? ["dribble", "drive", "intercept"] : z.reps, men: D ? [...D.grp].filter((e) => e[1] === g && D.f.station(e[0]) === "play").map((e) => e[0]) : [] })) }; } };
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 500);
})();

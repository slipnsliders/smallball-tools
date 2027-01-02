// 📍 Soccer Standard Trainer stations (Benton, Jan 1 2027: "Too much going on with the drills. Can they just be permanent on the field like actual stations? Shooting line
// is great. Combine it with keeper training. 1 man at a time shooting. Can put 2 men on deck for shooting. 1 man keeper training. Man can shoot without keeper ideally.
// Then a dribble box, passing circle, and 1on1 zone.")
//  - Four stations painted on the grass for good, all running at once. You pick who goes to each; everyone else rests. Each keeps its own ball.
//  - A station trains its own skills only. A rep in another skill earns nothing and spends no TP (the page's own count for it is emptied before the page reads it).
//    Boots Off is a switch (Benton: "Boots off is a setting really not a drill"): on = no Running or Reaction anywhere; off = they count at the stations too.
//  - Shooting line and passing rate stay under the Deluxe Trainer's ("Don't wanna step on DT toes").
//  - SmallBall's own open field is a switch in the trainer settings (sbx-soc-open = "1"). Nothing is sent or read here, and your lineup is never touched. Deluxe Trainer: always off.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocDrills) return;
  const FX = 16777216, $ = (id) => document.getElementById(id), KEY = "sbx-soc-drill";
  const SK = ["runPower", "kickPower", "aim", "dribble", "drive", "intercept", "reaction", "jumpSkill", "catchSkill"], KEEP = ["jumpSkill", "catchSkill"], AIMS = ["kickPower", "aim"];
  // max: how many men a station takes. Places are the page's own field spots: goal line x -50 to midfield x 10, y -30 to 34
  const DRILLS = {
    open: { name: "Open field", use: ["Press Send all and everyone spreads out over the whole field.", "Or pick a man, then where you want him.", "Your stations come back when you turn this off in Trainer settings."], tip: "SmallBall's own free practice. Every skill trains.", at: [] },
    stations: { name: "Stations", use: ["Pick a man, then the station you want him at. He goes nowhere until you pick one.", "Shooting line: the first man shoots until he’s done, out of TP or maxed. Two wait on deck, and the next one steps up by himself.", "Rotate moves men on to the next station. Or carry a man there yourself."], tip: "Four stations, all running at once. Each one trains its own skills.", at: [
      { name: "Shooting line", box: 1, x: -39, y: 0, reps: ["kickPower", "aim"], max: 3 },
      { name: "Dribble box", sq: 1, x: -6, y: -18, r: 10, reps: ["dribble", "drive", "runPower", "reaction"], run: 1, job: "drive", max: 4 },
      { name: "Passing circle", x: -14, y: 2, r: 9, reps: ["kickPower", "aim", "intercept"], job: "", max: 5 },
      { name: "1-on-1", duel: 1, x: -6, y: 23, r: 10, reps: [], job: "", max: 3 }] }
  };
  const OPEN = "sbx-soc-open", home = () => { try { return localStorage.getItem(OPEN) === "1" ? "open" : "stations"; } catch (_) { return "stations"; } };
  let drill = home(), D = null, note = "", boots = true, dtBoots = false;
  const NORUN = ["runPower", "reaction"];
  try { boots = localStorage.getItem(KEY) !== "off"; } catch (_) {}   // on until you turn it off: otherwise most of the TP goes into Running and Reaction
  // the Deluxe Trainer has its own switch, and it starts off: it trains everything until you say so (Benton, Jan 1: "Yes boots off in DT if its beneficial. Needs to be obvious when its toggled on")
  try { dtBoots = localStorage.getItem(KEY + "-dt") === "boots"; } catch (_) {}
  const setDtBoots = (v) => { dtBoots = !!v; try { localStorage.setItem(KEY + "-dt", dtBoots ? "boots" : "off"); } catch (_) {} };
  const isDT = () => { const t = $("training"); return !!t && !t.hidden && t.classList.contains("dtx"); }, ONLY = ["run", "react"];   // the Track and Quick feet train nothing else, so there it stays out of the way
  const setBoots = (v) => { boots = !!v; try { localStorage.setItem(KEY, boots ? "boots" : "off"); } catch (_) {} draw(); };   // stays as you left it, whatever drill you pick
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdrills !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socdrills"); } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const t = $("training"); return !!t && !t.hidden && !t.classList.contains("dtx"); };

  // ---- reps that count
  // SmallBall lets a man train down to his last point, and carrying him out always did. "Send to" used to turn him away under 5, so on a club that had trained hard nobody went (Benton, Jan 2: "send to doesn't work but drag and drop works well")
  const SPENT = 1;
  const GOALX = -43;   // the painted keeper's box, a little deeper than the six-yard box, so it is easy to hit
  const hooked = new WeakSet(), dropped = new Map();   // dropped: where you last let go of each man
  function hook(f) {
    if (!f || hooked.has(f) || typeof f.step !== "function" || !f.team) return;
    const step = f.step;
    f.step = function (ms) {
      const before = D?.f === this && isStNow ? Array.from({ length: 15 }, (_, i) => { const l = this.team.getPlayer(i)?.live?.(); return l && SK.map((k) => l[k]?.train_ || 0); }) : [], held = (live, was, k, by) => { const b = was[SK.indexOf(k)]; if (live[k]?.train_ > b) live[k].train_ = by ? b + Math.trunc((live[k].train_ - b) / by) : b; };
      const r = step.call(this, ms);
      if (wanted() && (boots || D) && isStNow) for (let i = 0; i < 15; i++) {
        const live = this.team.getPlayer(i)?.live?.(); if (!live) continue;
        const can = D && D.f === this ? D.reps(i) : null;
        // a kick from the box counts for a lot, and here nobody has to run for the ball. One part in four counts here, so DT keeps its edge. TP is spent only on what counts
        const was = before[i], z = can && D.at[D.grp.get(i)]; if (was && z?.box) AIMS.forEach((k) => held(live, was, k, 4));
        // the Dribble box trains Running and Reaction too, also with Boots Off on (Benton, Jan 1: "Include run and reaction in dribble box"). One part in three, so DT's Track, Quick feet and Cones stay ahead
        if (was && z?.run) NORUN.forEach((k) => held(live, was, k, 3));
        // a keeper's save counts once every six seconds of practice
        if (was && can === KEEP && KEEP.some((k) => live[k]?.train_ > was[SK.indexOf(k)])) { const c = D.act.clock; if (c - (D.saved ?? -9) < 6) KEEP.forEach((k) => held(live, was, k, 0)); else D.saved = c; }
        // on deck nobody earns or spends anything, also with Boots Off turned off: one man at a time (Benton, Jan 2: "Shooting line with ST+ should just be 1 person at a time")
        const deck = z?.box && picks.g[0].length > 1 && picks.g[0][0] !== i;
        for (const k of SK) if (live[k] && (deck || (NORUN.includes(k) ? boots && !z?.run : can && !can.includes(k)))) live[k].train_ = 0;
      }
      if (dtBoots && !isStNow && wanted() && isDT()) for (let i = 0; i < 15; i++) { const live = this.team.getPlayer(i)?.live?.(); if (live && !ONLY.includes(this.station(i))) for (const k of NORUN) if (live[k]) live[k].train_ = 0; }
      return r;
    };
    // a man with a ball at his feet: the press took the ball, so he could be neither picked nor carried. At the stations the man wins
    const near1 = f.ballNear;
    if (typeof near1 === "function") f.ballNear = function (x, y, ...a) {
      const b = near1.call(this, x, y, ...a); if (!(b >= 0) || D?.f !== this || !isStNow) return b;
      for (const i of D.grp.keys()) { const p = this.body(this.bodyOf(i)).getD2(); if (Math.hypot(p.getX() / FX - x, p.getY() / FX - y) < 4) return -1; }
      return b;
    };
    // where you let go of a man. He trails behind your hand, so after a quick flick he can land short: the spot you meant still counts
    // SmallBall puts a new keeper straight between the posts, but the man who was keeper last has to walk there from his rest spot, and every shot on the way stops him:
    // up to a minute beside the goal with nothing earned. He is put there like the others
    const order = f.order;
    if (typeof order === "function" && typeof f.point === "function") f.order = function (i, v, ...a) {
      try { const g = this.drills?.goalie_, b = this.body(this.bodyOf(i)); if (v === "goal" && g && b === g && wanted()) { const p = b.getD2(); if (Math.hypot(p.getX() / FX + 47.5, p.getY() / FX) > 7) { b.beReady(); b.moveTo_1(this.point(-47.5, 0)); } } } catch (_) {}
      return order.call(this, i, v, ...a);
    };
    const put = f.put;
    if (typeof put === "function") f.put = function (b, x, y, ...a) {
      // let go of a man anywhere by the goal and he is the keeper. SmallBall only takes the three steps between the posts, so a near miss made him a shooter (Benton, Jan 1: "It was hard to get a player to go into goal on ST++")
      const k = isST() && wanted() && under(x, y) === "goal" ? this.who(b) : -1; if (k >= 0 && T().club.men[k]?.tp >= SPENT) { x = Math.min(x, -49.5); y = Math.max(-3, Math.min(3, y)); setTimeout(() => { if (T()?.field === this && isST()) place(k, "goal"); }, 0); }
      const r = put.call(this, b, x, y, ...a); const i = this.who(b); dropped.set(i, [x, y]); if (D && D.f === this && D.grp.has(i)) D.want.set(i, [x, y, Date.now()]); return r; };
    hooked.add(f);
  }
  let isStNow = false;

  // ---- drills
  function stop() {
    if (!D) return; const d = D; D = null;
    for (const k of ["inPlay", "others", "chase", "press", "roam", "stir", "haveBall_2", "sweep", "shootOut", "missBall", "interceptPlayer", "goForPlay_1"]) delete d.act[k];
    for (const i of d.grp.keys()) d.f.job(i, "");
    try { d.f.positions({}, (i) => d.f.station(i) === "play"); } catch (_) {}
  }
  // everyone back to his place. SmallBall's Positions leaves a resting keeper resting, so the last man who kept goal goes back there too
  let keeper = 0;
  function out() {
    const t = T(); if (!t) return; $("fill")?.click();
    setTimeout(() => { const f = T()?.field; if (f !== t.field || t.club.men.some((m, i) => f.station(i) === "goal")) return; if (t.club.men[keeper]?.tp >= 5) f.go(keeper, "goal"); }, 150);
  }

  // ---- who goes where (Benton, Jan 1: "I need to be able to pick WHO is going out to do each drill! We should limit each station to 3-5 players").
  // You pick a station, then tap men into it. Everyone you didn't pick rests. picks is the one list everything else follows.
  // a man on his own shoots from two spots in turn: standing still on one, he never gave the keeper time for a single save
  const SOLO = [[-37.5, -5], [-37.5, 5]], LINE = [[-37.5, -5], [-35, 12.5], [-35, 16.5]], COL = ["#ffd34d", "#ff9ad5", "#5cc8ff", "#86efac"], GOAL = "#ffa45c", LAST = "sbx-soc-last";
  let picks = { g: DRILLS[drill].at.map(() => []), goal: -1 }, calls = 0, busy = false, at0 = 0, whose = "";
  const def = () => DRILLS[drill], has = () => def().at.length > 0, full = (g) => picks.g[g].length >= def().at[g].max, fullNote = (g) => `${def().at[g].name} is full (${def().at[g].max} men). Take someone out first.`, none = () => ({ g: def().at.map(() => []), goal: -1 });
  const spot = (i) => { if (!has()) { const s = T()?.field?.station(i); return s === "goal" || s === "play" ? s : ""; } const g = picks.g.findIndex((l) => l.includes(i)); return g >= 0 ? "g" + g : picks.goal === i ? "goal" : ""; };
  const short = (i) => T().club.men[i].name.trim().split(/\s+/).pop();
  const clubOf = (c) => c.name + "|" + c.men.map((m) => m.name).join();
  const memory = (v) => { try { const all = JSON.parse(localStorage.getItem(LAST) || "{}") || {}, k = T().club.club_id || T().club.name; if (!v) return all[k]?.[drill] || null; (all[k] ||= {})[drill] = v; localStorage.setItem(LAST, JSON.stringify(all)); } catch (_) {} return null; };
  const empty = () => picks.goal < 0 && !picks.g.some((l) => l.length);
  function choose(id) {
    if (!DRILLS[id] || id === drill) return draw(); try { id === "open" ? localStorage.setItem(OPEN, "1") : localStorage.removeItem(OPEN); } catch (_) {}
    stop(); calls++; busy = false; drill = id; note = ""; dropped.clear(); picks = none(); if (has()) sync(); else T()?.field?.setBalls?.(Math.min(3, T().club.balls ?? 3)); draw();
  }
  // take him out of wherever he is, then put him in v. False = no room or no TP
  function place(i, v) {
    const t = T(), m = t?.club.men[i]; if (!m) return false; note = "";
    if (v !== "rest" && m.tp < SPENT) { note = short(i) + " has no TP left. Let him rest."; draw(); return false; }
    if (!has()) { t.field.go(i, v); draw(); return true; }
    const g = v[0] === "g" && v !== "goal" ? +v.slice(1) : -1; if (v !== "goal" && v !== "rest" && !picks.g[g]) return false;
    if (g >= 0 && !picks.g[g].includes(i) && full(g)) { note = fullNote(g); draw(); return false; }
    if (spot(i) === v) return true;
    picks.g = picks.g.map((l) => l.filter((x) => x !== i)); if (picks.goal === i) picks.goal = -1;
    if (v === "goal") picks.goal = i; else if (g >= 0) picks.g[g].push(i);
    sync(); draw(); return true;
  }
  function fill() {
    const t = T(); if (!t) return; note = ""; if (!has()) { out(); return draw(); }
    const free = t.club.men.map((m, i) => i).filter((i) => !spot(i) && t.club.men[i].tp >= 5).sort((a, b) => t.club.men[b].tp - t.club.men[a].tp);
    if (!free.length && empty()) { note = "Nobody has the TP to train right now."; return draw(); }
    if (picks.goal < 0 && free.length) { const k = (i) => t.club.men[i].skill.catchSkill + t.club.men[i].skill.jumpSkill, b = free.reduce((a, i) => (k(i) > k(a) ? i : a)); picks.goal = b; free.splice(free.indexOf(b), 1); }
    for (const i of free) { const room = picks.g.filter((l, g) => !full(g)); if (!room.length) break; room.reduce((a, x) => (x.length < a.length ? x : a)).push(i); }
    sync(); draw();
  }
  function clear() { note = ""; picks = none(); if (has()) sync(); draw(); }
  const recall = () => { const v = memory(), c = T()?.club; if (!v || !c) return null; const f = (n) => c.men.findIndex((m) => m.name === n && m.tp >= SPENT), g = v.g.map((l, n) => l.map(f).filter((i) => i >= 0).slice(0, def().at[n]?.max)); return g.length === def().at.length && g.some((l) => l.length) ? { g, goal: v.goal ? f(v.goal) : -1 } : null; };
  function again() { const v = recall(); if (!v) return; note = ""; picks = v; sync(); draw(); }
  // send everyone where the list says, then start the drill with the men who are out. Quick taps in a row start it once
  // whoever stands in goal wears the keeper's body, and keeps it after he comes out. SmallBall never lets that body shoot, so he wandered off. He trades with a resting man first, the way SmallBall trades keepers
  function swapBody(t) {
    const f = t.field, a = f.drills, g = a?.goalie_; if (!g) return false; const n = [...Array(15).keys()].find((b) => f.body(b) === g), i = f.who(n); if (!/^g\d/.test(spot(i))) return false;
    const j = [...Array(15).keys()].find((x) => x !== i && !spot(x)); if (j === undefined) return false; let Order = null; const send = f.send; try { f.send = (q) => { Order = q.constructor; }; f.focus(-1); } finally { if (Object.hasOwn(f, "send")) delete f.send; if (f.send !== send) f.send = send; }
    f.send(new Order(() => { const o = f.body(f.bodyOf(j)); if (o === g) return; for (const m of [g, o]) { m.beReady(); const b = a.petCoach_?.ballTakenBy_1?.(m); if (b) b.stop(); }
      const C = Object.getPrototypeOf(g.getD2()).constructor, at = (m) => new C().$D2_2(m.getD2().getX(), m.getD2().getY()), p = at(g), q = at(o); o.changeMind(g); o.moveTo_1(p); g.moveTo_1(q); a.addToZone(g, a.restZone); a.addToZone(o, a.restZone); }));
    return true;
  }
  function sync() {
    const me = ++calls, t = T(); if (!t) return; const f = t.field, from = Date.now(), told = new Map(); let begun = false; busy = true;
    if (!empty()) memory({ g: picks.g.map((l) => l.map((i) => t.club.men[i].name)), goal: t.club.men[picks.goal]?.name || "" });
    const go = () => {
      if (me !== calls) return; if (T()?.field !== f || !isST()) { busy = false; return; }
      const now = Date.now(); let ready = !!f.openAct, all = ready;
      if (!t.ground.hand) for (let i = 0; i < 15; i++) { const v = spot(i), w = v === "goal" ? v : v ? "play" : "rest"; if (f.station(i) === w) continue; all = false; if (w === "play") ready = false; if (now - (told.get(i) || 0) > 1500) { told.set(i, now); f.go(i, w); } }
      if (!begun && now - from > 600 && (ready || now - from > 4000)) { begun = true; start(drill, picks.g); }
      if (begun && (all || now - from > 9000)) { busy = false; at0 = now; return; }
      setTimeout(go, 200);
    };
    if (swapBody(t)) setTimeout(go, 250); else go();
  }
  // you carried a man, or one ran out of TP: the list follows the field
  const off = new Map();
  function settle(t) {
    const k = clubOf(t.club); if (k !== whose) { const first = !whose; whose = k; if (!first && has()) { stop(); calls++; busy = false; picks = none(); note = ""; } }
    if (!has() || busy || window.__sbxSocSt?.arming || t.ground.hand || !isStNow || Date.now() - at0 < 1000) { off.clear(); return; }
    const f = t.field; let redo = false;
    for (let i = 0; i < 15; i++) {
      const v = spot(i), w = v === "goal" ? v : v ? "play" : "rest", s = f.station(i); if (s === w) { off.delete(i); continue; }
      const n = (off.get(i) || 0) + 1; off.set(i, n); if (n < 2 || !s) continue; off.delete(i);
      if (v) { picks.g = picks.g.map((l) => l.filter((x) => x !== i)); if (picks.goal === i) picks.goal = -1; if (D) { D.grp.delete(i); } }
      if (s === "goal") { picks.goal = i; redo = true; }
      else if (s === "play") { const p = f.body(f.bodyOf(i)).getD2(), [x, y] = dropped.get(i) || [p.getX() / FX, p.getY() / FX], g = near(def().at, x, y); if (!full(g)) picks.g[g].push(i); else note = `${def().at[g].name} is full (${def().at[g].max} men). ${short(i)} goes back to rest.`; redo = true; }
    }
    if (redo) sync();
  }
  const near = (at, x, y) => { let to = 0, best = 1e9; at.forEach((z, n) => { const q = z.box ? (x < -33.5 && Math.abs(y) < 20.2 ? -99 : Math.hypot(x + 41, y)) : Math.hypot(x - z.x, y - z.y) - z.r; if (q < best) { best = q; to = n; } }); return to; };

  // the drill itself, with the men in groups (man numbers, one list per station)
  function start(id, groups) {
    stop(); const t = T(), def = DRILLS[id]; if (!t || !def.at.length || !isST()) return draw();
    const f = t.field, act = f.openAct; if (!act) { note = "The field is still getting ready. Try again in a moment."; return draw(); }
    const grp = new Map(), at = def.at, homes = {};   // man -> group number
    groups.forEach((l, g) => l.forEach((i) => { if (f.station(i) === "play") grp.set(i, g); })); if (!grp.size && f.station(picks.goal) !== "goal") return draw(); const pass = (n) => !at[n].box && !at[n].duel;
    const rings = at.map((z, n) => n).filter((n) => !at[n].box && [...grp.values()].includes(n));
    at.forEach((z, n) => { if (z.box) return; const us = [...grp].filter((e) => e[1] === n).map((e) => e[0]); us.forEach((i, k) => {
      const a = 2 * Math.PI * k / us.length; homes[i] = [z.x + Math.cos(a) * z.r * .8, z.y + Math.sin(a) * z.r * .8]; }); });
    act.calmStrikers?.();
    D = { id, f, act, ground: t.ground, grp, at, set: new Map(), want: new Map(), ball: new WeakMap(),
      reps(i) { const g = grp.get(i); if (f.bodyOf(i) >= 0 && f.station(i) === "goal") return KEEP; if (g === undefined) return all; if (at[g].duel) { const p = d0.pair?.get(g); return p?.includes(i) ? ["dribble", "drive", "intercept"] : []; } return at[g].reps; } };
    const d0 = D, all = [...new Set(at.flatMap((z) => z.duel ? ["dribble", "drive", "intercept"] : z.reps))];
    const d = D, who = (b) => grp.get(f.who(act.indexOf(b)));
    // each ball belongs to one group: only its men chase it, press it and get the pass
    const own = (b) => { if (!rings.length) return -1; let g = d.ball.get(b); if (g === undefined) { const all = [act.playBall, ...act.extras].filter(Boolean), n = all.indexOf(b); g = rings[(n < 0 ? 0 : n) % rings.length]; d.ball.set(b, g); } return g; };
    const P = Object.getPrototypeOf(act); let only = null;
    act.inPlay = function () { const l = P.inPlay.call(this); return only === null ? l : l.filter((m) => { const g = who(m); return g === undefined || g === only; }); };
    act.others = function (m) { const g = who(m), l = P.others.call(this, m), same = g === undefined ? l : l.filter((o) => who(o) === g); return same.length ? same : l; };
    for (const k of ["chase", "press"]) act[k] = function (b, ...a) { const keep = only; only = b === this.keeperBall ? null : own(b); try { return P[k].call(this, b, ...a); } finally { only = keep; } };
    // the keeper's spare ball goes back in the goal by itself: with nobody in goal, SmallBall sends the two nearest men after it, and it took men and ball out of 1-on-1
    const fetch = act.chase; act.chase = function (b, ...a) { if (b !== this.keeperBall) return fetch.call(this, b, ...a); const C = Object.getPrototypeOf(f.body(0).getD2()).constructor; this.chasers.delete(b); b.standAt_1(new C().$D2_2(-47 * FX, 0)); };
    // a man looks for the ball of his own group, never the nearest one of somebody else's
    const among = (g, a, fn) => { const pb = a.playBall, ex = a.extras, mine = [pb, ...ex].filter((b) => b && own(b) === g), keep = only; a.playBall = mine[0] || null; a.extras = mine.slice(1); only = g; try { return fn(); } finally { a.playBall = pb; a.extras = ex; only = keep; } };
    act.roam = function (m) { const g = who(m); if (g === undefined || !rings.includes(g)) return P.roam.call(this, m);
      const h = this.homes.get(this.indexOf(m)); if (!h) return among(g, this, () => P.roam.call(this, m));
      const C = Object.getPrototypeOf(m.getD2()).constructor; m.runTo_1(new C().$D2_2(Math.round((h[0] + (Math.random() - .5) * 5) * FX), Math.round((h[1] + (Math.random() - .5) * 5) * FX))); };
    act.stir = function () { for (const g of rings.filter(pass)) among(g, this, () => P.stir.call(this)); };
    // passing groups: a loose ball that left the ring goes back to the middle of it, and a man without it stays near his spot on the ring
    act.sweep = function () {
      P.sweep.call(this);
      for (const b of [this.playBall, ...this.extras]) { const z = b && at[own(b)]; if (!z || z.box || z.duel || b.takenBy() || this.lure?.ball === b) continue;
        const p = b.at(), x = p.getX() / FX, y = p.getY() / FX; if (Math.hypot(x - z.x, y - z.y) < z.r + 5) continue;
        const m = f.body(0), C = Object.getPrototypeOf(m.getD2()).constructor; b.stop(); b.standAt_1(new C().$D2_2(Math.round(z.x * FX), Math.round(z.y * FX))); }
    };
    // the man with the ball only ever takes it somewhere inside his own station. SmallBall's own open play sends him anywhere on the field
    act.haveBall_2 = function (m, b) {
      const g = who(m), z = at[g]; if (b === this.keeperBall || !z || z.box || own(b) !== g) return P.haveBall_2.call(this, m, b);
      const C = Object.getPrototypeOf(m.getD2()).constructor, keep = (q) => { const [x, y] = fit(z, q.getX() / FX, q.getY() / FX, 2.2), p = m.getD2(); if (Math.hypot(x - p.getX() / FX, y - p.getY() / FX) > 2.5) return new C().$D2_2(Math.round(x * FX), Math.round(y * FX)); const a = Math.random() * 7; return new C().$D2_2(Math.round((z.x + Math.cos(a) * z.r * .5) * FX), Math.round((z.y + Math.sin(a) * z.r * .5) * FX)); };
      m.driveTo = function (a, q) { return Object.getPrototypeOf(this).driveTo.call(this, a, keep(q)); }; m.deliverAt = function (q, a) { return Object.getPrototypeOf(this).driveTo.call(this, a, keep(q)); };   // alone in the circle he works on the ball instead of kicking it away
      try { return P.haveBall_2.call(this, m, b); } finally { delete m.driveTo; delete m.deliverAt; }
    };
    // a loose ball is only ever gone after by the men whose ball it is
    const closest = (g, q) => { let to = null, best = 1e9; for (const m of P.inPlay.call(act)) { if (who(m) !== g || act.strikers.has(m)) continue; const p = m.getD2(), n = Math.hypot(p.getX() - q.getX(), p.getY() - q.getY()); if (n < best) { best = n; to = m; } } return to; };
    act.interceptPlayer = function (k, b) { const g = b === this.keeperBall ? -1 : own(b); if (k !== "play" || g < 0) return P.interceptPlayer.call(this, k, b); const n = b.captureAt(), m = n && !b.taken() && closest(g, n.where()); if (m) m.intercept_Rendezvous(n); };
    act.goForPlay_1 = function (q) { const g = this.playBall ? own(this.playBall) : -1; return g < 0 ? P.goForPlay_1.call(this, q) : closest(g, q); };
    act.missBall = function (m, b) { return who(m) === undefined ? P.missBall.call(this, m, b) : this.zoneTraining_1(m); };
    if (at.some((z) => z.duel)) duels(d, P, among, own);
    for (const [i, g] of grp) if (at[g].job) f.job(i, at[g].job);
    f.setBalls(Math.min(t.club.balls ?? 3, rings.length));   // one ball for each station that needs one
    f.places(homes);
    for (const [i, xy] of Object.entries(homes)) d.set.set(+i, xy);
    // the box: each man gets a shooting spot, the same note the page makes when you carry a man into the box, and he runs there himself. Orders go through its own queue
    let Order = null; const send = f.send; try { f.send = (a) => { Order = a.constructor; }; f.focus(-1); } finally { if (Object.hasOwn(f, "send")) delete f.send; if (f.send !== send) f.send = send; }
    f.send(new Order(() => { for (const i of Object.keys(homes)) act.noise.set(f.bodyOf(+i), [0, 0]); act.repost(); }));   // SmallBall adds up to six units of its own to a man's place
    const line = [...grp].filter((e) => at[e[1]].box).map((e) => e[0]);
    line.forEach((i, k) => { const [x, y] = LINE[Math.min(k, LINE.length - 1)]; d.set.set(i, "box");
      f.send(new Order(() => { const n = f.bodyOf(i), b = f.body(n); act.homes.set(n, [x, y]); act.noise.set(n, [0, 0]); act.strikers.set(b, { at: [x, y], ball: null, shot: -1e9 + k, sent: act.ms, since: act.ms }); act.zoneTraining_1(b); })); });
    if (line.length) inLine(d);
    fence(d, own);
    draw();
  }
  // how far a place is outside a station (below zero = inside), and the nearest place inside it, m in from the line
  const over = (z, x, y) => z.sq ? Math.max(Math.abs(x - z.x), Math.abs(y - z.y)) - z.r : Math.hypot(x - z.x, y - z.y) - z.r;
  const fit = (z, x, y, m) => { const r = z.r - m; if (z.sq) return [Math.max(z.x - r, Math.min(z.x + r, x)), Math.max(z.y - r, Math.min(z.y + r, y))]; const k = Math.hypot(x - z.x, y - z.y); return k <= r ? [x, y] : [z.x + (x - z.x) * r / k, z.y + (y - z.y) * r / k]; };
  // the painted line works like a net (Benton, Jan 1: "The men follow the ball out of the zones in the ST+ and the ball just goes everywhere"): a ball that reaches it stops dead there,
  // and a man who has run past it turns back. Ten times a second of practice, from SmallBall's own clock. Somebody you are carrying, or a ball in your hand, is left alone
  function fence(d, own) {
    const { act, f, at } = d, shoot = act.shootOut, been = new Set(), back = new Map();
    act.shootOut = function (ms) {
      const r = shoot.call(this, ms); if (this.magnet || D !== d) return r;
      for (const b of [this.playBall, ...this.extras]) {
        const z = b && at[own(b)]; if (!z || z.box || this.lure?.ball === b || this.parked.has(b)) continue;
        const p = b.at(), x = p.getX() / FX, y = p.getY() / FX; if (over(z, x, y) < .2) continue;
        const m = b.takenBy(), C = Object.getPrototypeOf(f.body(0).getD2()).constructor, [u, v] = fit(z, x, y, 1.2); b.stop(); b.standAt_1(new C().$D2_2(Math.round(u * FX), Math.round(v * FX)));
        if (m && this.indexOf(m) >= 0 && m !== this.goalie_) this.zoneTraining_1(m);
      }
      for (const [i, g] of d.grp) {
        const z = at[g]; if (z.box || f.station(i) !== "play" || d.ground.hand?.body === f.bodyOf(i)) continue; const m = f.body(f.bodyOf(i)), p = m.getD2(), x = p.getX() / FX, y = p.getY() / FX, o = over(z, x, y);
        if (o < 0) { been.add(i); continue; } if (!been.has(i) || o < 1 || d.want.has(i) || this.clock - (back.get(i) ?? -9) < 1) continue; back.set(i, this.clock);
        for (const [b, l] of this.chasers) if (l.includes(m)) this.chasers.set(b, l.filter((q) => q !== m)); this.wanted.delete(m);
        const C = Object.getPrototypeOf(p).constructor, [u, v] = fit(z, x, y, 3.5); m.runTo_1(new C().$D2_2(Math.round(u * FX), Math.round(v * FX)));
      }
      return r;
    };
  }
  // one man shoots until he's done, the other two wait on deck beside the box (Benton, Jan 2: "Shooting line for ST++ needs 1 man shooting until he's done then 2 on deck that will
  // rotate in after him"). Done = out of TP, both skills full, or you take him out. Then he rests and the next man steps up. He shoots from two spots in turn, and no faster than a
  // man on his own did, so the Deluxe Trainer's Shots stay ahead (Benton: "Don't wanna step on DT toes")
  function inLine(d) {
    const act = d.act, P = Object.getPrototypeOf(act); let said = "", shot = 0, side = 0, gone = false;
    const done = (i) => { const m = T()?.club.men[i]; return !!m && (m.tp < SPENT ? "is out of TP" : AIMS.every((k) => m.skill[k] >= 99.99) ? "is maxed out" : ""); };
    act.shootOut = function (ms) {
      const all = this.striking(); if (!all.length || this.magnet) return P.shootOut.call(this, ms);
      const num = (b) => d.f.who(this.indexOf(b)), l = all.sort((a, b) => (picks.g[0].indexOf(num(a)) + 99) % 99 - (picks.g[0].indexOf(num(b)) + 99) % 99), i = num(l[0]), why = l.length > 1 && !gone && done(i);
      if (why) { gone = true; setTimeout(() => { if (D !== d || spot(i) !== "g0") return; place(i, "rest"); const n = picks.g[0][0]; note = `${short(i)} ${why}.` + (n >= 0 ? ` ${short(n)} steps up to shoot.` : ""); draw(); }, 0); }
      const key = l.map((b) => this.indexOf(b)).join() + side; if (key !== said && this.ms - shot > 700) { said = key; l.forEach((b, k) => { const z = this.strikers.get(b), to = k ? LINE[Math.min(k, LINE.length - 1)] : SOLO[side], n = this.indexOf(b); if (Math.hypot(z.at[0] - to[0], z.at[1] - to[1]) < .1) return; z.at = [...to]; z.since = z.sent = this.ms; this.homes.set(n, [...to]); if (!b.moving() || !z.ball) this.zoneTraining_1(b); }); }
      for (const b of l.slice(1)) { const z = this.strikers.get(b); if (z.ball && this.ms - z.shot > 2600) { this.stow(z.ball); z.ball = null; } }
      const z = this.strikers.get(l[0]), p = l[0].getD2(), up = said === key && Math.hypot(z.at[0] - p.getX() / FX, z.at[1] - p.getY() / FX) <= 1.6, next = this.nextShot; if (!up) this.nextShot = Infinity;
      const was = this.nextShot, own = this.striking; let r; this.striking = () => [l[0]]; try { r = P.shootOut.call(this, ms); } finally { if (own === P.striking) delete this.striking; else this.striking = own; }
      if (this.nextShot !== was) { shot = this.ms; side = 1 - side; this.nextShot = this.ms + 4200; } else if (!up) this.nextShot = next;
      return r;
    };
  }
  // Rotate: the men who have been at a station longest (two at most) move on to the next one that has men. Nobody's station grows or shrinks; the keeper stays
  const turns = () => !!D && picks.g.filter((l) => l.length).length > 1;
  function rotate() {
    if (!turns()) return; const on = picks.g.map((l, n) => n).filter((n) => picks.g[n].length), k = Math.min(2, ...on.map((n) => picks.g[n].length)), was = picks.g, g = was.map((l) => [...l]);
    on.forEach((n, q) => { const from = on[(q + on.length - 1) % on.length]; g[n] = [...was[n].slice(k), ...was[from].slice(0, k)]; });
    picks.g = g; note = ""; start(drill, g);
  }
  // 1-on-1: one man drives the ball away from the other, who stays on his heels; the rest of the group waits at the edge. Win the ball and it's yours: you drive, he chases.
  // (Until Jan 2 a won ball was put down somewhere else and both ran after it, so nobody had it most of the time and the men earned a fifth of what the Dribble box gave.)
  // With a third man, whoever has been in longest steps out every 12 seconds of practice
  function duels(d, P, among, own) {
    const { act, f, at } = d, B = Object.fromEntries(["haveBall_2", "sweep", "stir", "roam", "chase", "press"].map((k) => [k, act[k]])), mine = (b) => b !== act.keeperBall && !!at[own(b)]?.duel; d.pair = new Map(); let since = act.clock; const line = new Map(), tries = new Map(), won = new Set(); let gave = -9;
    const body = (i) => f.body(f.bodyOf(i)), men = (g) => [...d.grp].filter((e) => e[1] === g && f.station(e[0]) === "play").map((e) => e[0]);
    const xy = (b) => { const p = b.getD2(); return [p.getX() / FX, p.getY() / FX]; }, spot = (m, x, y) => { const p = m.getD2(), C = act.randomSource && Object.getPrototypeOf(p).constructor; return new C().$D2_2(Math.round(x * FX), Math.round(y * FX)); };
    const deal = (one) => at.forEach((z, g) => { if (!z.duel || (one ?? g) !== g) return; const l = men(g), was = line.get(g) || [], q = [...was.filter((i) => l.includes(i)), ...l.filter((i) => !was.includes(i))], old = d.pair.get(g), same = old?.length && old.every((i) => l.includes(i));
      if (same && q.length < 3 && new Set(old).size === q.length && (q.length < 2 || won.delete(g))) return;   // two men: the ball decides who drives
      if (same && q.length > 1) {   // the man who steps out, or the one of two who kept the ball a whole turn, leaves it for the other
        if (q.length < 3 ? q[0] !== old[0] : 0) q.reverse(); const i = q.shift(); q.push(i); gave = act.clock;
        for (const b of [act.playBall, ...act.extras]) if (b && own(b) === g && b.takenBy() === body(i)) { b.stop(); act.zoneTraining_1(body(i)); } }
      line.set(g, q); d.pair.set(g, q.length ? [q[0], q[1] ?? q[0]] : []); });
    deal();
    // a man who went to rest (or anywhere else) is out of the duel at once, not at the next turn. Sent after the ball from the rest area he set off order after order inside one step, and the whole page
    // crawled or froze until the turn changed (Benton, Jan 2: everyone resting, "Sent one and he was really slow going out")
    const pairOf = (g) => { const p = d.pair.get(g); if (p?.some((i) => f.station(i) !== "play")) deal(g); return d.pair.get(g); };
    act.haveBall_2 = function (m, b) {
      const i = f.who(this.indexOf(m)), g = d.grp.get(i), z = at[g], p = z?.duel ? pairOf(g) : null;
      if (b === this.keeperBall || !z || !z.duel || !p || own(b) !== g) return B.haveBall_2.call(this, m, b);
      this.chasers.delete(b);
      // he won it: now he drives and the other man chases
      if (i !== p[0] && i === p[1]) { p[1] = p[0]; p[0] = i; won.add(g); }
      // the two of them are stuck on it (more than 3 touches in half a second): the ball goes to a fresh spot in the zone and they go again
      const t = (tries.get(b) || 0) + 1; tries.set(b, t);
      if (i !== p[0] || t > 3) { const a = Math.random() * 2 * Math.PI; b.stop(); b.standAt_1(spot(m, z.x + Math.cos(a) * z.r * .6, z.y + Math.sin(a) * z.r * .6)); this.zoneTraining_1(m); return; }
      const [x, y] = xy(m), [ex, ey] = p[1] === undefined || p[1] === i ? [z.x, z.y] : xy(body(p[1])); let best = null, far = -1;
      for (let n = 0; n < 8; n++) { const a = Math.random() * 2 * Math.PI, q = [z.x + Math.cos(a) * z.r * .75, z.y + Math.sin(a) * z.r * .75], s = Math.hypot(q[0] - ex, q[1] - ey) - .3 * Math.abs(Math.hypot(q[0] - x, q[1] - y) - 7); if (s > far) { far = s; best = q; } }
      m.driveTo(b, spot(m, ...best));
    };
    act.sweep = function () {
      if (this.clock - since > 12) { since = this.clock; deal(); }
      tries.clear(); B.sweep.call(this);
    };
    act.roam = function (m) { const i = f.who(this.indexOf(m)), h = this.homes.get(this.indexOf(m)); const g = d.grp.get(i); if (!at[g]?.duel) return B.roam.call(this, m); if (!h || pairOf(g)?.includes(i)) return among(g, this, () => P.roam.call(this, m)); m.runTo_1(spot(m, h[0] + (Math.random() - .5) * 3, h[1] + (Math.random() - .5) * 3)); };
    const catcher = (b) => { const p = pairOf(own(b)); return !p || p[1] === undefined || p[1] === p[0] ? null : body(p[1]); }, catchIt = act.interceptPlayer, go1 = act.goForPlay_1;
    act.interceptPlayer = function (k, b) { const m = k === "play" && mine(b) && catcher(b); if (!m) return catchIt.call(this, k, b); const n = b.captureAt(); if (n && !b.taken()) m.intercept_Rendezvous(n); };
    act.goForPlay_1 = function (q) { return (this.playBall && mine(this.playBall) && catcher(this.playBall)) || go1.call(this, q); };
    const go = function (b, holder) {
      const g = own(b), p = pairOf(g); if (!p?.length) return;
      const a = body(p[0]), e = p[1] === undefined || p[1] === p[0] ? null : body(p[1]);
      if (!holder) { if (!a.tackling()) a.gotoBall(b); const two = e && this.clock - gave > 2; if (two && !e.tackling()) e.gotoBall(b); this.chasers.set(b, two ? [a, e] : [a]); return; }
      if (holder !== a) return;
      // he goes in for the ball the way SmallBall's own men do, slides and all: a tackle trains Intercepting, and a clean one Dribbling too
      if (e && !e.tackling()) { const was = Object.getOwnPropertyDescriptor(this, "others"); this.others = () => [e]; this.chasers.set(b, [e]); try { P.press.call(this, b, a, 1); } finally { if (was) Object.defineProperty(this, "others", was); else delete this.others; } }
    };
    act.chase = function (b, ...a) { return mine(b) ? go.call(this, b, null) : B.chase.call(this, b, ...a); };
    act.press = function (b, m, ...a) { return mine(b) ? go.call(this, b, m) : B.press.call(this, b, m, ...a); };
  }
  // a man carried somewhere else joins the group he was dropped in
  function follow() {
    const d = D; if (!d) return;
    if (T()?.field !== d.f || !isST() || d.f.openAct !== d.act) { stop(); calls++; busy = false; picks = none(); return; }
    for (const [i, [x, y, at]] of d.want) {
      if (Date.now() - at < 600 || d.ground.hand) continue; d.want.delete(i); if (d.f.station(i) !== "play") continue;
      let to = -1, near = 1e9; d.at.forEach((z, n) => { const q = z.box ? (x < -33.5 && Math.abs(y) < 20.2 ? -99 : 1e8) : Math.hypot(x - z.x, y - z.y) - z.r; if (q < near) { near = q; to = n; } });
      if (to >= 0 && to !== d.grp.get(i)) { if (!place(i, "g" + to)) { const n = note; sync(); note = n; draw(); } return; }
    }
    for (const [i, g] of d.grp) {
      const b = d.f.bodyOf(i), h = d.act.homes.get(b), was = d.set.get(i); if (!h || d.f.station(i) !== "play") continue;
      if (was === "box" ? d.act.strikers.has(d.f.body(b)) : was && Math.hypot(h[0] - was[0], h[1] - was[1]) < .5) continue;
      if (was === "box" && !d.seen?.has(i)) { (d.seen ||= new Set()).add(i); continue; }
      let to = g, near = 1e9; d.at.forEach((z, n) => { const q = z.box ? (d.act.strikers.has(d.f.body(b)) ? -99 : 1e8) : Math.hypot(h[0] - z.x, h[1] - z.y) - z.r; if (q < near) { near = q; to = n; } });
      const z = d.at[to]; if (!z.box && near > 0) { const k = z.r * .8 / (near + z.r); h[0] = z.x + (h[0] - z.x) * k; h[1] = z.y + (h[1] - z.y) * k; }   // dropped outside the line: he takes a spot just inside it
      if (to !== g) { if (full(to)) { note = fullNote(to); sync(); return draw(); } picks.g = picks.g.map((l, n) => n === to ? [...l.filter((x) => x !== i), i] : l.filter((x) => x !== i)); d.f.job(i, d.at[to].job || ""); } d.grp.set(i, to); d.set.set(i, d.at[to].box ? "box" : [...h]);
    }
  }
  // the stations on the grass: a copy of the page's own field picture with them drawn on it, so your men run over the lines. There all the time, also when nobody is out
  const SAYS = { runPower: "Running", kickPower: "Kicking", aim: "Aiming", dribble: "Dribbling", drive: "Driving", intercept: "Intercepting", reaction: "Reaction", jumpSkill: "Jumping", catchSkill: "Catching" }, trains = (z) => z.duel ? ["dribble", "drive", "intercept"] : z.reps;
  let art = null;
  function grass(g) {
    window.__sbxSocGround?.fit(g);   // the modern ground first, the stations go on top of it
    const on = !!g && isST() && wanted() && has(); if (art && (!on || g !== art.g)) { if (art.g.painting === art.paint) art.g.painting = art.was; art = null; }
    if (!on || (art && g.painting === art.paint)) return; const src = g.painting; if (!src || !g.k || !g.paintAt) return; const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w || !h) return;
    const r = g.canvas.getBoundingClientRect(), i = g.canvas.width / r.width; if (!r.width) return; const A = g.paintAt;
    const pt = (x, y) => { const c = g.client(x, y); return [(((c[0] - r.left) * i - g.ox) / g.k - A.x) * w / A.w, (((c[1] - r.top) * i - g.oy) / g.k - A.y) * h / A.h]; };
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), s = w / A.w; x.drawImage(src, 0, 0, w, h);
    x.lineJoin = "round";
    // what each station trains, always under its name (Benton, Jan 2: "We need to list what each one trains plainly somewhere so folks always know"). Never under 11px on the screen when it is painted, phones too
    // on a sheet of their own, laid on the grass a little see-through (Benton, Jan 2: "The skill labels for ST+ zones could be slightly transparent", then the Deluxe Trainer's fainter look: "Same on ST now")
    const sheet = document.createElement("canvas"); sheet.width = w; sheet.height = h; const v = sheet.getContext("2d"); v.lineJoin = "round";
    const px = Math.max(11.5, 11 * i / g.k) * s, skills = (l, [qx, qy], tall) => { const t = l.map((k) => SAYS[k]), rows = tall ? t : t.length > 2 ? [t.slice(0, 2).join(" · "), t.slice(2).join(" · ")] : [t.join(" · ")]; v.font = `700 ${px}px Barlow,system-ui,sans-serif`; v.textAlign = "center"; v.textBaseline = "middle"; v.lineWidth = px * .2; v.strokeStyle = "rgba(0,0,0,.35)"; v.fillStyle = "#ffe9a8"; rows.forEach((w, n) => { v.strokeText(w, qx, qy + n * px * 1.2); v.fillText(w, qx, qy + n * px * 1.2); }); };
    for (const [n, z] of def().at.entries()) {
      const line = z.box ? [[-49.5, -20], [-33.5, -20], [-33.5, 20], [-49.5, 20]] : z.sq ? [[z.x - z.r, z.y - z.r], [z.x + z.r, z.y - z.r], [z.x + z.r, z.y + z.r], [z.x - z.r, z.y + z.r]] : Array.from({ length: 48 }, (_, n) => [z.x + Math.cos(n * Math.PI / 24) * z.r, z.y + Math.sin(n * Math.PI / 24) * z.r]);
      x.beginPath(); line.forEach((p, n) => { const q = pt(...p); n ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath();
      x.fillStyle = "rgba(255,255,255,.07)"; x.fill(); x.strokeStyle = COL[n]; x.lineWidth = 2.5 * s; x.setLineDash([9 * s, 6 * s]); x.stroke(); x.setLineDash([]);
      const q = z.box ? pt(-41, -12.5) : pt(z.x, z.y + z.r - 2);   // the Shooting line says it at the empty end: the two men on deck stand at the other one
      x.font = `700 ${Math.max(14 * s, px * 1.1)}px Barlow,system-ui,sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 4 * s; x.strokeStyle = "rgba(0,0,0,.65)"; x.strokeText(z.name, ...q); x.fillStyle = "#fff"; x.fillText(z.name, ...q);
      skills(trains(z), [q[0], q[1] + 9 * s + px * .6]);
    }
    { const q = [[-51.5, -9.6], [GOALX, -9.6], [GOALX, 9.6], [-51.5, 9.6]].map((p) => pt(...p)); x.beginPath(); q.forEach((p, n) => n ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fillStyle = "rgba(255,164,92,.2)"; x.fill(); x.strokeStyle = GOAL; x.lineWidth = 3 * s; x.stroke();
      const m = pt((GOALX - 51.5) / 2, 7.4); x.font = `700 ${Math.max(12 * s, px)}px Barlow,system-ui,sans-serif`; x.lineWidth = 4 * s; x.strokeStyle = "rgba(0,0,0,.65)"; x.strokeText("Keeper", ...m); x.fillStyle = "#fff"; x.fillText("Keeper", ...m); skills(KEEP, pt((GOALX - 51.5) / 2, -3.6), 1); }
    x.globalAlpha = .5; x.drawImage(sheet, 0, 0); x.globalAlpha = 1; sheet.width = sheet.height = 0;
    c.__sbxOver = src; art = { g, was: src, paint: c }; g.painting = c;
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
#sbx-socdr .o{margin-left:auto}html.sbx-sst #sbx-socdr .o{display:none}
#sbx-socdr .r[hidden]{display:none}
#sbx-socdr .r button{background:#15803d;border-color:#15803d;color:#fff}
#sbx-socdr .n{font-weight:600;font-size:13px}
@media (pointer:coarse){#sbx-socdr button{height:40px}}`;
  const tip = () => boots && !has() ? "Boots Off: no Running or Reaction, so your TP goes into the ball skills." : def().tip;
  function draw() {
    const yard0 = document.querySelector("#training .yard"), yard = yard0?.closest(".yardrow") || yard0, old = $("sbx-socdr");
    if (!yard || !wanted() || !isST()) { old?.remove(); return; }
    let el = old;
    if (!el) {
      if (!$("sbx-socdr-css")) { const s = document.createElement("style"); s.id = "sbx-socdr-css"; s.textContent = CSS; document.head.append(s); }
      el = document.createElement("div"); el.id = "sbx-socdr";
      const r = document.createElement("div"), l = document.createElement("span"); r.className = "w"; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Stations"); l.className = "l"; l.textContent = "Practice"; r.append(l); el.append(r);
      const btn = (to, text, tip, go) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = tip; b.onclick = go; to.append(b); return b; };
      for (const [id, d] of Object.entries(DRILLS)) btn(r, d.name, d.tip, () => choose(id)).dataset.id = id;
      btn(r, "⚡ Pick for me", "Fills every station", fill).dataset.go = "fill";
      const t = document.createElement("span"); t.className = "r"; r.append(t); btn(t, "🔄 Rotate", "Everyone moves on to the next spot", rotate).dataset.go = "rotate";
      const o = btn(r, "👟 Boots Off", "A setting: Running and Reaction earn nothing and cost no TP, except in the Dribble box", () => setBoots(!boots)); o.dataset.go = "boots"; o.className = "o";
      const n = document.createElement("div"); n.className = "n"; n.setAttribute("role", "status"); el.append(n);
    }
    const nx = el.nextElementSibling; if (nx !== yard && !(nx?.id === "sbx-socspd" && nx.nextElementSibling === yard)) (yard.previousElementSibling?.id === "sbx-socspd" ? yard.previousElementSibling : yard).before(el);   // never moved without need: that would undo a swipe along the row
    const put = (b, v) => { v = String(v); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); };
    for (const b of el.querySelectorAll("[data-id]")) put(b, b.dataset.id === drill); put(el.querySelector(".o"), boots);
    const rr = el.querySelector(".r"); if (rr.hidden === turns()) rr.hidden = !turns();
    el.classList.toggle("says", !!note); const txt = note || tip();
    if (el.lastElementChild.textContent !== txt) el.lastElementChild.textContent = txt;
  }
  const tick = () => { const t = T(); isStNow = isST(); if (t) { hook(t.field); const k = t.field?.team && t.club?.men ? t.club.men.findIndex((m, i) => t.field.station(i) === "goal") : -1; if (k >= 0) keeper = k; if (t.field?.team && t.club?.men) settle(t); } if (!busy) follow(); try { grass(t?.ground); } catch (_) {} draw(); };
  // which painted station a place on the field is in
  const under = (x, y) => { if (!has()) return ""; if (x < GOALX && Math.abs(y) < 9.6) return "goal"; const n = def().at.findIndex((z) => z.box ? x < -33.5 && Math.abs(y) < 20.2 : z.sq ? Math.max(Math.abs(x - z.x), Math.abs(y - z.y)) < z.r : Math.hypot(x - z.x, y - z.y) < z.r); return n < 0 ? "" : "g" + n; };
  // the stations you can fill, for the trainer's layout (soccer-st.js)
  const slots = () => { const t = T(), c = t?.club.men || [], on = (v) => c.map((m, i) => i).filter((i) => spot(i) === v), goal = { v: "goal", name: "Goal", icon: "🧤", reps: KEEP, max: 1, col: GOAL, men: on("goal") };
    if (has()) { const l = def().at.map((z, n) => ({ v: "g" + n, name: z.name, icon: z.box ? "🎯" : z.duel ? "⚔️" : z.sq ? "🔶" : "⚽", reps: trains(z), max: z.max, col: COL[n], men: picks.g[n] })); l.splice(1, 0, { ...goal, name: "Keeper" }); return l; } return [goal, { v: "play", name: "On the field", icon: "⚽", reps: SK.filter((k) => !KEEP.includes(k) && !(boots && NORUN.includes(k))), max: 15, col: COL[0], men: on("play") }]; };
  window.__sbxSocDrills = { tick, choose, rotate, place, fill, under, clear, again, spot, slots, get on() { return D; }, get id() { return drill; }, turns, get note() { return note; }, get picking() { return has(); }, get last() { return has() && empty() && !!recall(); },
    get boots() { return boots; }, set boots(v) { setBoots(v); }, get dtBoots() { return dtBoots; }, set dtBoots(v) { setDtBoots(v); },
    guide: () => { const d = def(); return { name: d.name, tip: tip(), use: has() || !boots ? d.use : [...d.use.slice(0, 2), "👟 Boots Off is on: Running and Reaction earn nothing and cost no TP, except in the Dribble box. Press it again to train them."] }; } };
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 500);
})();

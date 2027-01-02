// 👟 Soccer Standard Trainer drills (Benton, Jan 1 2027: "What similar modes to around the horn, cleats off, etc could we do for soccer ST? ... a few
// more specialized stations than one giant field?" then "all those modes are great, and we can add lines to the trainer"). Private kit only for now.
//  - One row of options, and each one turns off the skills it doesn't train (Benton, Jan 1: "Id rather the options turn the skills off. Having individual
//    buttons feels too much"). A rep in a skill that's off earns nothing and spends no TP (the page's own count for it is emptied before the page reads it).
//    Boots Off is a switch, not a drill (Benton, Jan 1: "Boots off is a setting really not a drill"): no Running or Reaction reps, like baseball's Cleats Off. Those two
//    are about 80% of all reps in open play. The drills leave them out anyway.
//  - Rotate (Benton, Jan 1: "Make rotating men easy"): one tap moves every group to the next station. (Auto, every 2 minutes, came out again: "Let’s take off auto rotate for now".)
//  - Drills: your men are placed in groups on the page's own field, each group keeps its own ball, and the lines are painted on the grass under them.
//    Carry a man anywhere and he joins the nearest group. Nothing is sent or read here, and your lineup is never touched. Deluxe Trainer: always off.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocDrills) return;
  const FX = 16777216, $ = (id) => document.getElementById(id), KEY = "sbx-soc-drill";
  const SK = ["runPower", "kickPower", "aim", "dribble", "drive", "intercept", "reaction", "jumpSkill", "catchSkill"], KEEP = ["jumpSkill", "catchSkill"], AIMS = ["kickPower", "aim"];
  // max: how many men a station takes (Benton, Jan 1: "limit each station to 3-5 players", "Should some stations limit even more than 5? Like shooting?", "Don't wanna step on DT toes")
  // places are the page's own field spots: goal line x -50 to midfield x 10, y -30 to 34
  const ring = (name, x, y, r, reps, job, max = 5) => ({ name, x, y, r, reps, job, max }), box = (reps) => ({ name: "Shooting line", box: 1, x: -39, y: 0, reps, max: 2 });
  const DRILLS = {
    open: { name: "Open play", use: ["Press Send all and everyone spreads out over the whole field.", "Or tap men one at a time to send only the ones you want. Tap a man again to rest him.", "Good for a bit of everything. Most of the TP goes into Running and Reaction."], tip: "SmallBall's own free practice. Every skill trains.", at: [] },
    shoot: { name: "Shooting line", use: ["Shooting line: pick two men who need Kicking and Aiming most. They take turns: one shoots while the other waits.", "Passing ring: up to 5 more men pass while they wait.", "Press Rotate and the next men in line step into the box.", "Goal: pick a keeper. Every shot trains him too."], tip: "Trains Kicking and Aiming, plus Jumping and Catching for your keeper. One group shoots and the other passes.", at: [box(["kickPower", "aim"]), ring("Passing ring", -8, 4, 12, ["kickPower", "aim"])] },
    ring: { name: "Around the Box", use: ["Pick up to 5 men for each ring. They pass the ball around it.", "With four or five in a ring, the first one you pick goes in the middle and tries to cut the ball out.", "Press Rotate and the next man goes in the middle."], tip: "Trains Kicking and Aiming on the outside of each ring, and Intercepting for the man in the middle.", at: [ring("Ring 1", -28, 3, 11, ["kickPower", "aim"]), ring("Ring 2", -3, 3, 11, ["kickPower", "aim"])], mid: 1 },
    keeper: { name: "Keeper day", use: ["Goal: pick the keeper you want to train.", "Shooting line: pick two men to shoot at him. They take turns. They spend no TP, so tired men are fine.", "To change keepers, tap Goal and pick another man."], tip: "Trains only your keeper's Jumping and Catching. Everyone else shoots at him and spends no TP.", at: [box([])] },
    duel: { name: "1-on-1", use: ["Pick 2 or 3 men for a zone. One keeps the ball and another tries to take it.", "They swap turns on their own every 12 seconds. The third man waits at the edge.", "One zone is enough to start. Add the others if you want more men training."], tip: "Trains Dribbling and Driving for the man on the ball, and Intercepting for the man after it. They take turns on their own.", at: [["Zone 1", -30, 14], ["Zone 2", -5, 14], ["Zone 3", -18, -14]].map(([n, x, y]) => ({ ...ring(n, x, y, 10, [], "", 3), duel: 1 })) },
    three: { name: "3 stations", use: ["Pick your men: 2 for the shooting line, 5 for the passing ring, 4 for the dribble box.", "Press Rotate and two men from each station move on to the next one.", "Carry a man to another station to move only him."], tip: "Shooting line: Kicking, Aiming. Passing ring: those plus Intercepting. Dribble box: Dribbling, Driving, Intercepting.", at: [box(["kickPower", "aim"]), ring("Passing ring", -8, 19, 10, ["kickPower", "aim", "intercept"]), ring("Dribble box", -8, -15, 11, ["dribble", "drive", "intercept"], "drive", 4)] }
  };
  let drill = "open", D = null, note = "", boots = false;
  const NORUN = ["runPower", "reaction"];
  try { boots = localStorage.getItem(KEY) === "boots"; } catch (_) {}
  const setBoots = (v) => { boots = !!v; try { boots ? localStorage.setItem(KEY, "boots") : localStorage.removeItem(KEY); } catch (_) {} draw(); };   // stays as you left it, whatever drill you pick
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdrills !== false; } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const t = $("training"); return !!t && !t.hidden && !t.classList.contains("dtx"); };

  // ---- reps that count
  const hooked = new WeakSet(), dropped = new Map();   // dropped: where you last let go of each man
  function hook(f) {
    if (!f || hooked.has(f) || typeof f.step !== "function" || !f.team) return;
    const step = f.step;
    f.step = function (ms) {
      const before = D?.f === this && isStNow ? Array.from({ length: 15 }, (_, i) => { const l = this.team.getPlayer(i)?.live?.(); return l && AIMS.map((k) => l[k].train_); }) : [];
      const r = step.call(this, ms);
      if (wanted() && (boots || D) && isStNow) for (let i = 0; i < 15; i++) {
        const live = this.team.getPlayer(i)?.live?.(); if (!live) continue;
        const can = D && D.f === this ? D.reps(i) : null;
        // a kick from the box counts for a lot, and here nobody has to run for the ball. One part in four counts here, so DT keeps its edge. TP is spent only on what counts
        if (before[i] && D?.f === this && D.at[D.grp.get(i)]?.box) AIMS.forEach((k, n) => { const b = before[i][n]; if (live[k].train_ > b) live[k].train_ = b + Math.trunc((live[k].train_ - b) / 4); });
        for (const k of SK) if (live[k] && ((boots && NORUN.includes(k)) || (can && !can.includes(k)))) live[k].train_ = 0;
      }
      return r;
    };
    // where you let go of a man. He trails behind your hand, so after a quick flick he can land short: the spot you meant still counts
    const put = f.put;
    if (typeof put === "function") f.put = function (b, x, y, ...a) { const r = put.call(this, b, x, y, ...a); const i = this.who(b); dropped.set(i, [x, y]); if (D && D.f === this && D.grp.has(i)) D.want.set(i, [x, y, Date.now()]); return r; };
    hooked.add(f);
  }
  let isStNow = false;

  // ---- drills
  function stop() {
    if (!D) return; const d = D; D = null;
    for (const k of ["inPlay", "others", "chase", "press", "roam", "stir", "haveBall_2", "sweep", "shootOut"]) delete d.act[k];
    for (const i of d.grp.keys()) d.f.job(i, "");
    try { if (d.ground.painting === d.paint) d.ground.painting = d.was; } catch (_) {}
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
  const LINE = [[-39.5, 0], [-36.4, 2.2], [-34.4, 4.4]], COL = ["#ffd34d", "#5cc8ff", "#ff9ad5"], GOAL = "#ffa45c", LAST = "sbx-soc-last";
  let picks = { g: [], goal: -1 }, aim = "play", calls = 0, busy = false, at0 = 0, whose = "";
  const def = () => DRILLS[drill], has = () => def().at.length > 0, full = (g) => picks.g[g].length >= def().at[g].max, fullNote = (g) => `${def().at[g].name} is full (${def().at[g].max} men). Take someone out first.`, keeps = () => !has() || def().at.some((z) => z.box);
  const spot = (i) => { if (!has()) { const s = T()?.field?.station(i); return s === "goal" || s === "play" ? s : ""; } const g = picks.g.findIndex((l) => l.includes(i)); return g >= 0 ? "g" + g : picks.goal === i ? "goal" : ""; };
  const short = (i) => T().club.men[i].name.trim().split(/\s+/).pop();
  const clubOf = (c) => c.name + "|" + c.men.map((m) => m.name).join();
  const memory = (v) => { try { const all = JSON.parse(localStorage.getItem(LAST) || "{}") || {}, k = T().club.club_id || T().club.name; if (!v) return all[k]?.[drill] || null; (all[k] ||= {})[drill] = v; localStorage.setItem(LAST, JSON.stringify(all)); } catch (_) {} return null; };
  const empty = () => picks.goal < 0 && !picks.g.some((l) => l.length);
  function choose(id) {
    if (!DRILLS[id]) return; if (id === drill && has()) return draw();
    stop(); calls++; busy = false; drill = id; note = ""; dropped.clear(); picks = { g: def().at.map(() => []), goal: -1 }; aim = id === "keeper" ? "goal" : has() ? "g0" : "play"; if (has()) sync(); draw();
  }
  // take him out of wherever he is, then put him in v. False = no room or no TP
  function place(i, v) {
    const t = T(), m = t?.club.men[i]; if (!m) return false; note = "";
    if (v !== "rest" && m.tp < 5 && !(drill === "keeper" && v !== "goal" && m.tp >= 1)) { note = short(i) + " has no TP left. Let him rest."; draw(); return false; }
    if (!has()) { t.field.go(i, v); draw(); return true; }
    const g = v[0] === "g" && v !== "goal" ? +v.slice(1) : -1; if (v !== "goal" && v !== "rest" && !picks.g[g]) return false;
    if (g >= 0 && !picks.g[g].includes(i) && full(g)) { note = fullNote(g); draw(); return false; }
    if (spot(i) === v) return true;
    picks.g = picks.g.map((l) => l.filter((x) => x !== i)); if (picks.goal === i) picks.goal = -1;
    if (v === "goal") picks.goal = i; else if (g >= 0) picks.g[g].push(i);
    sync(); draw(); return true;
  }
  // a tap on a man: into the station you're filling, or back to the rest area if he's already there. A full station hands over to the next one
  function pick(i) {
    if (spot(i) === aim) return place(i, "rest"); if (!place(i, aim) || !has()) return;
    if (aim === "goal" ? picks.goal >= 0 : full(+aim.slice(1))) { const n = picks.g.findIndex((l, g) => !full(g)); if (n >= 0) aim = "g" + n; } draw();
  }
  function fill() {
    const t = T(); if (!t) return; note = ""; if (!has()) { out(); return draw(); }
    const free = t.club.men.map((m, i) => i).filter((i) => !spot(i) && t.club.men[i].tp >= 5).sort((a, b) => t.club.men[b].tp - t.club.men[a].tp);
    if (!free.length && empty()) { note = "Nobody has the TP to train right now."; return draw(); }
    if (keeps() && picks.goal < 0 && free.length) { const k = (i) => t.club.men[i].skill.catchSkill + t.club.men[i].skill.jumpSkill, b = free.reduce((a, i) => (k(i) > k(a) ? i : a)); picks.goal = b; free.splice(free.indexOf(b), 1); }
    for (const i of free) { const room = picks.g.filter((l, g) => !full(g)); if (!room.length) break; room.reduce((a, x) => (x.length < a.length ? x : a)).push(i); }
    sync(); draw();
  }
  function clear() { note = ""; picks = { g: def().at.map(() => []), goal: -1 }; if (has()) { aim = drill === "keeper" ? "goal" : "g0"; sync(); } draw(); }
  const recall = () => { const v = memory(), c = T()?.club; if (!v || !c) return null; const f = (n) => c.men.findIndex((m) => m.name === n && m.tp >= 5), g = v.g.map((l, n) => l.map(f).filter((i) => i >= 0).slice(0, def().at[n]?.max)); return g.length === def().at.length && g.some((l) => l.length) ? { g, goal: v.goal ? f(v.goal) : -1 } : null; };
  function again() { const v = recall(); if (!v) return; note = ""; picks = v; sync(); draw(); }
  // send everyone where the list says, then start the drill with the men who are out. Quick taps in a row start it once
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
    go();
  }
  // you carried a man, or one ran out of TP: the list follows the field
  const off = new Map();
  function settle(t) {
    const k = clubOf(t.club); if (k !== whose) { const first = !whose; whose = k; if (!first && has()) { stop(); calls++; busy = false; drill = "open"; picks = { g: [], goal: -1 }; aim = "play"; note = ""; } }
    if (!has() || busy || t.ground.hand || !isStNow || Date.now() - at0 < 1000) { off.clear(); return; }
    const f = t.field; let redo = false;
    for (let i = 0; i < 15; i++) {
      const v = spot(i), w = v === "goal" ? v : v ? "play" : "rest", s = f.station(i); if (s === w) { off.delete(i); continue; }
      const n = (off.get(i) || 0) + 1; off.set(i, n); if (n < 2 || !s) continue; off.delete(i);
      if (v) { picks.g = picks.g.map((l) => l.filter((x) => x !== i)); if (picks.goal === i) picks.goal = -1; if (D) { D.grp.delete(i); D.mids.delete(i); } }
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
    groups.forEach((l, g) => l.forEach((i) => { if (f.station(i) === "play") grp.set(i, g); })); if (!grp.size) return draw();
    const rings = at.map((z, n) => n).filter((n) => !at[n].box && [...grp.values()].includes(n));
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
    line.forEach((i, k) => { const [x, y] = LINE[Math.min(k, LINE.length - 1)]; d.set.set(i, "box");
      f.send(new Order(() => { const n = f.bodyOf(i), b = f.body(n); act.homes.set(n, [x, y]); act.noise.set(n, [0, 0]); act.strikers.set(b, { at: [x, y], ball: null, shot: -1e9 + k, sent: act.ms, since: act.ms }); act.zoneTraining_1(b); })); });
    if (line.length) inLine(d);
    paint(d); draw();
  }
  // one man shoots at a time, like the Deluxe Trainer's Shots (Benton, Jan 1: "Shooting line in DT is 1 at a time? Ours too", "Two men taking turns"): the man at the front shoots, then
  // goes to the back of the line and the next one steps up. SmallBall's own shot, just never two at once
  function inLine(d) {
    const act = d.act, P = act.shootOut; let said = "", shot = 0;
    act.shootOut = function (ms) {
      const l = this.striking().sort((a, b) => this.strikers.get(a).shot - this.strikers.get(b).shot); if (!l.length || this.magnet) return P.call(this, ms);
      // a moment after each shot everyone moves up
      const key = l.map((b) => this.indexOf(b)).join(); if (key !== said && this.ms - shot > 700) { said = key; l.forEach((b, k) => { const z = this.strikers.get(b), to = LINE[Math.min(k, LINE.length - 1)], n = this.indexOf(b); if (Math.hypot(z.at[0] - to[0], z.at[1] - to[1]) < .1) return; z.at = [...to]; z.since = z.sent = this.ms; this.homes.set(n, [...to]); if (!b.moving() || !z.ball) this.zoneTraining_1(b); }); }
      const z = this.strikers.get(l[0]), p = l[0].getD2(), up = said === key && Math.hypot(z.at[0] - p.getX() / FX, z.at[1] - p.getY() / FX) <= 1.6, next = this.nextShot; if (!up) this.nextShot = Infinity;
      const was = this.nextShot, r = P.call(this, ms); if (this.nextShot !== was) { shot = this.ms; this.nextShot = this.ms + 1900; } else if (!up) this.nextShot = next;
      return r;
    };
  }
  // Rotate: 3 stations = every group moves on one station. Shooting line = the men who were passing step into the box. Around the Box = the next man goes in the middle
  const turns = () => !!D && ["shoot", "ring", "three"].includes(D.id);
  function rotate() {
    if (!turns()) return; const id = D.id; let g = D.at.map((z, n) => [...D.grp].filter((e) => e[1] === n).map((e) => e[0]));
    // the men who have been there longest move on, no more than the smallest station can take; anyone left over goes next time
    if (id === "three") { const k = Math.min(...D.at.map((z) => z.max)), was = g; g = was.map((l, n) => [...l.slice(k), ...was[(n + 2) % 3].slice(0, k)]); }
    else if (id === "ring") g = g.map((l) => { const m = l.find((i) => D.mids.has(i)), q = l.filter((i) => i !== m); return m === undefined ? l : [...q, m]; });
    else { const n = g[0].length, l = [...g[1], ...g[0]]; g = [l.slice(0, n), l.slice(n)]; }
    picks.g = g; note = ""; start(id, g);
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
    if (T()?.field !== d.f || !isST() || d.f.openAct !== d.act) { stop(); calls++; busy = false; drill = "open"; picks = { g: [], goal: -1 }; aim = "play"; return; }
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
      if (to !== g) { if (full(to)) { note = fullNote(to); sync(); return draw(); } picks.g = picks.g.map((l, n) => n === to ? [...l.filter((x) => x !== i), i] : l.filter((x) => x !== i)); d.f.job(i, d.at[to].job || ""); } d.grp.set(i, to); d.mids.delete(i); d.set.set(i, d.at[to].box ? "box" : [...h]);
    }
  }
  // lines on the grass: a copy of the page's own field picture with the groups drawn on it, so your men run over the lines
  function paint(d) {
    const g = d.ground, src = g.painting; if (!src) return; const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (!w || !h) return;
    const r = g.canvas.getBoundingClientRect(), i = g.canvas.width / r.width, A = g.paintAt;
    const pt = (x, y) => { const c = g.client(x, y); return [(((c[0] - r.left) * i - g.ox) / g.k - A.x) * w / A.w, (((c[1] - r.top) * i - g.oy) / g.k - A.y) * h / A.h]; };
    const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), s = w / A.w; x.drawImage(src, 0, 0, w, h);
    x.lineJoin = "round";
    for (const [n, z] of d.at.entries()) {
      const line = z.box ? [[-49.5, -20], [-33.5, -20], [-33.5, 20], [-49.5, 20]] : Array.from({ length: 48 }, (_, n) => [z.x + Math.cos(n * Math.PI / 24) * z.r, z.y + Math.sin(n * Math.PI / 24) * z.r]);
      x.beginPath(); line.forEach((p, n) => { const q = pt(...p); n ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath();
      x.fillStyle = "rgba(255,255,255,.07)"; x.fill(); x.strokeStyle = COL[n]; x.lineWidth = 2.5 * s; x.setLineDash([9 * s, 6 * s]); x.stroke(); x.setLineDash([]);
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
      const r = document.createElement("div"), l = document.createElement("span"); r.className = "w"; r.setAttribute("role", "group"); r.setAttribute("aria-label", "Drill"); l.className = "l"; l.textContent = "Drill"; r.append(l); el.append(r);
      const btn = (to, text, tip, go) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.title = tip; b.onclick = go; to.append(b); return b; };
      for (const [id, d] of Object.entries(DRILLS)) btn(r, d.name, d.tip, () => choose(id)).dataset.id = id;
      const t = document.createElement("span"); t.className = "r"; r.append(t); btn(t, "🔄 Rotate", "Everyone moves on to the next spot", rotate).dataset.go = "rotate";
      const o = btn(r, "👟 Boots Off", "A setting: Running and Reaction earn nothing and cost no TP", () => setBoots(!boots)); o.dataset.go = "boots"; o.className = "o";
      const n = document.createElement("div"); n.className = "n"; n.setAttribute("role", "status"); el.append(n);
    }
    const nx = el.nextElementSibling; if (nx !== yard && !(nx?.id === "sbx-socspd" && nx.nextElementSibling === yard)) (yard.previousElementSibling?.id === "sbx-socspd" ? yard.previousElementSibling : yard).before(el);   // never moved without need: that would undo a swipe along the row
    const put = (b, v) => { v = String(v); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); };
    for (const b of el.querySelectorAll("[data-id]")) put(b, b.dataset.id === drill); put(el.querySelector(".o"), boots);
    const rr = el.querySelector(".r"); if (rr.hidden === turns()) rr.hidden = !turns();
    el.classList.toggle("says", !!note); const txt = note || tip() + (D && D.at.length > 1 ? " Carry a man to another group to move him." : "");
    if (el.lastElementChild.textContent !== txt) el.lastElementChild.textContent = txt;
  }
  const tick = () => { const t = T(); isStNow = isST(); if (t) { hook(t.field); const k = t.field?.team && t.club?.men ? t.club.men.findIndex((m, i) => t.field.station(i) === "goal") : -1; if (k >= 0) keeper = k; if (t.field?.team && t.club?.men) settle(t); } if (!busy) follow(); draw(); };
  // the stations you can fill, for the trainer's layout (soccer-st.js)
  const slots = () => { const t = T(), c = t?.club.men || [], on = (v) => c.map((m, i) => i).filter((i) => spot(i) === v), goal = { v: "goal", name: "Goal", icon: "🧤", reps: KEEP, max: 1, col: GOAL, men: on("goal") };
    return has() ? [...(keeps() ? [goal] : []), ...def().at.map((z, n) => ({ v: "g" + n, name: z.name, icon: z.box ? "🎯" : z.duel ? "⚔️" : "⚽", reps: z.duel ? ["dribble", "drive", "intercept"] : z.reps, max: z.max, col: COL[n], men: picks.g[n] }))] : [goal, { v: "play", name: "On the field", icon: "⚽", reps: SK.filter((k) => !KEEP.includes(k) && !(boots && NORUN.includes(k))), max: 15, col: COL[0], men: on("play") }]; };
  window.__sbxSocDrills = { choose, rotate, place, pick, fill, clear, again, spot, slots, get on() { return D; }, get id() { return drill; }, get note() { return note; }, get aim() { return aim; }, set aim(v) { if (slots().some((z) => z.v === v)) { aim = v; note = ""; } }, get picking() { return has(); }, get last() { return has() && empty() && !!recall(); },
    get boots() { return boots; }, set boots(v) { setBoots(v); },
    guide: () => { const d = def(); return { name: d.name, tip: tip(), use: has() || !boots ? d.use : [...d.use.slice(0, 2), "👟 Boots Off is on: Running and Reaction earn nothing and cost no TP. Press it again to train them."] }; } };
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 500);
})();

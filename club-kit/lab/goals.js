  // 🎯 Goals: the TP budget for phones (Benton, Dec 27, picked "1 first, then 2": goals on his card, then a club board). Lab only.
  // A goal is a level for one skill. The kit turns a man's goals into two things the trainer already has: his ten baseballs, split by
  // the TP each goal still needs, and 🔒 Lock skill at, so AutoTrain moves on when a goal is reached and rests him when all are.
  // His own baseballs are kept and come back with ⚾ Baseballs. Nobody trains until the owner presses Auto. TP and days are
  // estimates from what the kit has watched on this phone (sbx-sk-est); nothing is sent anywhere.
  //   localStorage sbx-phone-goals = {view: "goals"|"balls", m: {pid: {g: {station: level}, own: {his baseballs}, last: {balls we set}, lk: {locks we set}}}}
  // With the Lab off this only wakes up to put things back, if goals were left on.
  if (LAB || (() => { try { return MOBILE && localStorage.getItem("sbx-phone-goals"); } catch (_) { return null; } })()) {
    const LGK = "sbx-phone-goals", IDS = DT_BPS.map((x) => x[0]), LG = { sel: "", at: 0, hold: 0, undo: null, copy: false, prof: 0 };
    if (LAB) LAB_F.push(["goals", "🎯 Goals (TP budget): set a level for each skill on his card, and AutoTrain works to it. A 💰 TP budget board shows the whole club", 1]);
    const read = () => { let o = {}; try { o = JSON.parse(localStorage.getItem(LGK) || "{}") || {}; } catch (_) {} if (!o.m || typeof o.m !== "object") o.m = {}; return o; };
    const save = (o) => { try { localStorage.setItem(LGK, JSON.stringify(o)); return true; } catch (_) { say("Your phone's storage is full, so that wasn't saved."); return false; } };
    const say = (t) => { DTU.toast = t; DTU.toastAt = Date.now(); };
    const view = () => labOn("goals") && labHdrWant() && read().view !== "balls";
    const goalsOf = (pid, o) => { const e = (o || read()).m[String(pid)]; return (e && e.g) || {}; }, has = (g) => Object.keys(g).length > 0;
    const zero = () => Object.fromEntries(IDS.map((id) => [id, 0])), lvl = (m, i) => +((m.e && m.e[i]) || m.s[i]) || 0, there = (m, i, g) => Math.floor((+m.s[i] || 0) + 1e-6) >= g;

    // ---------- the sums ----------
    let estAt = 0, est = {}; const estNow = () => { if (Date.now() - estAt > 3000) { estAt = Date.now(); try { est = JSON.parse(localStorage.getItem("sbx-sk-est") || "{}") || {}; } catch (_) { est = {}; } } return est; };
    // his own rate, else the average of the men watched so far, else a plain start value
    function rate(pid, i, f, d) { const D = estNow(), k = SKL[i][1], v = ((D[pid] || {})[k] || {})[f]; if (v > 0) return { v, seen: true }; const L = Object.values(D).map((x) => (x[k] || {})[f]).filter((x) => x > 0); return L.length ? { v: L.reduce((a, x) => a + x, 0) / L.length, seen: true } : { v: d, seen: false }; }
    // How a cage's TP lands: [its own skill, each other bat skill]. The trainer splits it half and two quarters; 🎯 Cages train only their skill sends it all to its own.
    const split = () => (labOn("cagef") ? [1, 0] : [0.5, 0.25]);
    // TP each goal needs from these levels
    function need(m, g, at, per) {
      const N = [0, 0, 0, 0, 0, 0, 0], T = zero(), [own, oth] = split(); let seen = true;
      IDS.forEach((id, i) => { if (g[id] == null) return; const r = rate(m.pid, i, "lr", 0.1); if (!r.seen) seen = false; N[i] = Math.max(0, g[id] - at[i]) / r.v * per; if (i < 4) T[id] = N[i]; });
      const x = [0, 0, 0]; for (let z = 0; z < 40; z++) for (let j = 0; j < 3; j++) x[j] = Math.max(0, (N[4 + j] - oth * (x[0] + x[1] + x[2] - x[j])) / own); x.forEach((v, j) => { if (g[IDS[4 + j]] != null) T[IDS[4 + j]] = v; });
      IDS.forEach((id, i) => { if (N[i] > 0) T[id] = Math.max(T[id], per); });   // the other cages may cover a small bat goal, but he still gets a ball for it
      return { T, sum: IDS.reduce((a, id) => a + T[id], 0), seen };
    }
    function tpDay(team, pid, fm) { const P = PROF[team] && PROF[team].data; if (!P) { if (Date.now() - LG.prof > 30000) { LG.prof = Date.now(); try { Promise.resolve(profileOf(team, 36e5)).catch(() => {}); } catch (_) {} } return fm / 2; } const T = tpManRates(P); return (T.R[pid] || 0) * 864e5 || fm / 2; }
    // Trained once a day at this time: every goal skill fades overnight, TP refills, then the goals spend it.
    function plan(D, m, g) {
      const per = +D.per || 1, fm = D.fm || 100, free = Math.max(0, m.tp - tpKeepOf(m.pid)), ids = IDS.filter((id) => g[id] != null), at = IDS.map((_, i) => lvl(m, i)); ids.forEach((id) => { const i = IDS.indexOf(id); if (there(m, i, g[id])) at[i] = Math.max(at[i], g[id]); });
      const n0 = need(m, g, at, per), today = Math.min(free, n0.sum), out = { T: n0.T, need: n0.sum, today, left: free - today, free, seen: n0.seen, met: ids.length > 0 && ids.every((id) => there(m, IDS.indexOf(id), g[id])), day: null };
      if (out.met || n0.sum <= free + 0.5) { out.day = 0; return out; }
      const add = tpDay(D.team, m.pid, fm); let tp = free, lv = at.slice(), N = n0;
      for (let d = 0; d < 31; d++) {
        if (d) { ids.forEach((id) => { const i = IDS.indexOf(id); lv[i] = Math.max(0, lv[i] - rate(m.pid, i, "lh", 0.02).v * 24); }); tp = Math.min(fm - tpKeepOf(m.pid), tp + add); N = need(m, g, lv, per); }
        if (N.sum <= tp + 0.5) { out.day = d; break; } const f = tp / N.sum; ids.forEach((id) => { const i = IDS.indexOf(id); if (lv[i] < g[id]) lv[i] += (g[id] - lv[i]) * f; }); tp = 0;
      }
      return out;
    }
    const dayNm = (d) => { if (!d) return "Today"; const x = new Date(); x.setDate(x.getDate() + d); return d < 7 ? x.toLocaleDateString([], { weekday: "short" }) : x.toLocaleDateString([], { month: "short", day: "numeric" }); };
    // ten baseballs, one at least for every goal he still has to reach. All reached: his goals keep them, and the locks rest him.
    function balls(T, g) {
      const S = zero(); let it = IDS.filter((id) => T[id] > 0.01).map((id) => ({ id, v: T[id], n: 1 })); if (!it.length) it = IDS.filter((id) => g[id] != null).map((id) => ({ id, v: 1, n: 1 })); const sum = it.reduce((a, x) => a + x.v, 0);
      for (let n = it.length; n < 10 && it.length; n++) it.reduce((a, x) => (x.v / sum * 10 - x.n > a.v / sum * 10 - a.n + 1e-9 ? x : a)).n++; it.forEach((x) => { S[x.id] = x.n; }); return S;
    }
    const same = (a, b) => IDS.every((id) => (+(a || {})[id] || 0) === (+(b || {})[id] || 0)), pickB = (S) => Object.assign(zero(), Object.fromEntries(IDS.map((id) => [id, +(S || {})[id] || 0])));

    // ---------- his goals into the trainer ----------
    function locks(pid, e, g) {   // only locks this put on are ever taken off
      const was = e.lk || {}, now = sklkOf(pid); for (const id of Object.keys(was)) if (g[id] == null && now[id] === was[id]) { sklkSet(pid, id, null); delete was[id]; }
      for (const id of Object.keys(g)) { if (now[id] !== g[id]) sklkSet(pid, id, g[id]); was[id] = g[id]; } e.lk = was;
    }
    async function fit(D, m, o) {   // his balls and locks follow his goals
      const e = o.m[String(m.pid)]; if (!e || !has(e.g)) return false; const cur = pickB(m.sched);
      if (!e.own || (e.last && !same(cur, e.last))) e.own = cur;   // balls set somewhere else are his own from now on
      const S = balls(plan(D, m, e.g).T, e.g); locks(m.pid, e, e.g); e.last = S; if (!save(o)) return false;
      if (!same(cur, S)) { m.sched = S; DTU.bpS = null; await dtCmd({ op: "sched", pid: m.pid, sched: S }); } return true;
    }
    async function free(D, pid, o) {   // back on his own baseballs
      const e = o.m[pid]; if (!e) return; locks(pid, e, {}); const own = e.own; delete e.own; delete e.last; if (!has(e.g || {})) delete o.m[pid]; if (!own) return;
      const m = D && (D.men || []).find((x) => String(x.pid) === pid); if (m) { DTU.bpS = null; m.sched = own; save(o); await dtCmd({ op: "sched", pid: m.pid, sched: own }); } else try { localStorage.setItem("sb.dt.balls." + pid, JSON.stringify(own)); } catch (_) {}
    }
    async function setGoal(pid, id, v) {
      const o = read(), k = String(pid), e = o.m[k] || (o.m[k] = { g: {} }), D = dtMen(), m = D && (D.men || []).find((x) => String(x.pid) === k); if (!m) return; e.g = e.g || {};
      if (v == null) delete e.g[id]; else e.g[id] = Math.max(1, Math.min(100, Math.round(v)));
      if (has(e.g)) { await fit(D, m, o); if (m.au) { await dtCmd({ op: "auto1", pid: m.pid, on: false }); await dtCmd({ op: "auto1", pid: m.pid, on: true }); } } else { await free(D, k, o); save(o); }
      redraw();
    }
    async function setView(v) { const o = read(), D = dtMen(); o.view = v; LG.sel = ""; DTU.bp = false; if (v === "balls") for (const pid of Object.keys(o.m)) await free(D, pid, o); if (save(o)) say(v === "balls" ? "⚾ Everyone is back on his own baseballs. Your goals are kept." : "🎯 Goals are on. Tap a + under a skill to set one."); if (v !== "balls") await tick(); redraw(); }
    // Every few seconds: men who aren't on AutoTrain get today's split, so ▶ Auto all is right too. Goals or the Lab off: everything goes back.
    let ticking = false; async function tick() {
      if (ticking) return; ticking = true; try { const D = dtMen(); if (!D || !Array.isArray(D.men)) return; const o = read();
        if (!labOn("goals")) { if (Object.values(o.m).some((e) => e.own || has(e.lk || {}))) { for (const pid of Object.keys(o.m)) await free(D, pid, o); save(o); } return; }
        if (o.view === "balls" || Date.now() - LG.hold < 1500) return; for (const m of D.men) if (!m.au && Array.isArray(m.s) && has(goalsOf(m.pid, o))) await fit(D, m, o);
      } catch (_) {} finally { ticking = false; } }
    setInterval(tick, 4000);
    async function auto(D, m) {
      const g = goalsOf(m.pid); if (!has(g)) { say("Tap a + under a skill to give him a goal first."); return redraw(); } if (plan(D, m, g).met) { say("🎯 " + m.name + " is at every goal already."); return redraw(); }
      if (m.au) { await dtCmd({ op: "auto1", pid: m.pid, on: false }); await new Promise((r) => setTimeout(r, 120)); }
      await fit(D, m, read()); const S = m.sched || {}, r = await dtCmd({ op: "auto1", pid: m.pid, on: true });
      if (r && r.ok) { if (m.w && m.w !== "rest" && !(+S[m.w] > 0)) { const top = IDS.slice().sort((a, b) => S[b] - S[a])[0]; if (S[top] > 0) dtCmd({ op: "send", pid: m.pid, where: top }).catch(() => {}); } say("🤖 " + m.name + " is working on his goals."); LG.sel = ""; } else say((r && r.msg) || "Couldn't start him."); redraw(); setTimeout(redraw, 300);
    }

    // ---------- on his card ----------
    const act = () => { const D = dtMen(); return { D, m: D && (D.men || []).find((x) => x.act && Array.isArray(x.s)) }; };
    function redraw() { const K = document.getElementById("sbx-dtk"), B = document.getElementById("sbx-lgb"); if (K) K.dataset.sig = ""; if (B) B.dataset.sig = ""; document.querySelectorAll("#sbx-lp-bud").forEach((x) => { x.removeAttribute("data-h"); x._busy = 0; }); try { dtRails(); labHdr(); } catch (_) {} strip(); }
    labX.on = (pid) => labOn("goals") && read().view !== "balls" && has(goalsOf(pid));
    labX.sig = () => (view() ? localStorage.getItem(LGK) + LG.sel : "");
    labX.head = (m) => { if (!view()) return ""; const g = goalsOf(m.pid); if (!has(g)) return "🎯 –"; const D = dtMen() || {}; return plan(D, m, g).met ? "🎯 ✓" : "💰" + Math.round(plan(D, m, g).today); };
    labX.row = (m) => { if (!view()) return ""; const g = goalsOf(m.pid); return '<div class="kb sbx-lgr">' + DT_BPS.map(([id, i, nm]) => { const v = g[id], ok = v != null && there(m, i, v); return '<button type="button" data-lgsel="' + id + '" class="' + (v == null ? "z" : ok ? "sbx-lg-ok" : "sbx-lg-g") + (LG.sel === id ? " sbx-lg-sel" : "") + '" aria-label="' + nm + (v == null ? ": set a goal" : " goal " + v + (ok ? ", reached" : "")) + '">' + (v == null ? "+" : (ok ? "✓" : "→") + v) + "</button>"; }).join("") + "</div>"; };
    labX.clear = async (pid) => { if (!view()) return false; const o = read(), k = String(pid); if (!o.m[k] || !has(o.m[k].g || {})) return true; LG.undo = { t: Date.now(), m: { [k]: { ...o.m[k].g } } }; o.m[k].g = {}; await free(dtMen(), k, o); save(o); LG.sel = ""; say("🎯 His goals are cleared. He's back on his own baseballs."); redraw(); return true; };
    labX.btn = () => (labOn("goals") ? '<button type="button" data-lgx="goals">🎯 Goals</button>' : "");
    const words = (p, n) => { const all = n === 1 ? "his goal" : n === 2 ? "both goals" : "all " + n + " goals"; if (p.met) return "<b>He's there.</b> He trains again if he fades under " + (n === 1 ? "it." : "one."); if (p.free < 1) return "No TP to spend right now."; const t = Math.max(1, Math.round(p.today));
      if (p.day === 0) return "<b>About " + t + " of his " + Math.round(p.free) + " TP</b> gets " + all + " today. " + Math.round(p.left) + " TP left."; return "<b>All " + t + " TP</b> goes to " + all + " today. " + (p.day == null ? "At this pace he doesn't get there in a month. Try a lower number." : "He gets there about <b>" + dayNm(p.day) + "</b>."); };
    function strip() {
      let B = document.getElementById("sbx-lgb"); const h = document.getElementById("sbx-labhdr"), { D, m } = act(); if (!LG.sel || !m || !h || !view() || LABH.v !== "man") { if (B) B.remove(); if (!m) LG.sel = ""; return; }
      if (LG.pid !== m.pid) { const was = LG.pid; LG.pid = m.pid; if (was != null && goalsOf(m.pid)[LG.sel] == null) { LG.sel = ""; B && B.remove(); return; } }   // a new man: stay open only on a goal he has
      css(); if (!B) { B = document.createElement("div"); B.id = "sbx-lgb"; wire(B); } const T = h.querySelector(".sbx-lh-t"); if (T && B.nextElementSibling !== T) h.insertBefore(B, T);
      const g = goalsOf(m.pid), i = IDS.indexOf(LG.sel), v = g[LG.sel], P = plan(D, m, g), sig = JSON.stringify([m.pid, m.s, m.tp, m.au, LG.sel, g, P.day]); if (B.dataset.sig === sig || Date.now() - LG.hold < 600) return; B.dataset.sig = sig; const n = Object.keys(g).length, mx = Math.max(1, D.fm || 100);
      B.innerHTML = '<div class="sbx-lgb-r"><div class="sbx-lgb-n"><b>' + LABH_SK[i] + " " + DT_BPS[i][2] + " goal</b><span>He's " + Math.floor(m.s[i] + 1e-6) + ' now</span></div><button type="button" data-lgd="-1" aria-label="Lower the goal">−</button><b class="sbx-lgb-v" aria-live="polite">' + (v ?? "–") + '</b><button type="button" data-lgd="1" aria-label="Raise the goal">+</button><button type="button" class="sbx-lgb-ok" data-lgx="done" aria-label="Done">✓</button></div>' +
        '<div class="sbx-lgb-b">' + IDS.map((id, j) => (P.T[id] > 0.2 && P.need > 0 ? '<i style="width:' + (P.today * P.T[id] / P.need / mx * 100).toFixed(1) + "%;background:" + dtKcol(m.s[j]) + '"></i>' : "")).join("") + '</div><div class="sbx-lgb-t">' + (n ? words(P, n) + (P.seen || P.met ? "" : " A rough guess until the kit has watched him train.") : "No goal yet. Tap + to set one.") + "</div>" +
        '<div class="sbx-lgb-r"><button type="button" data-lgx="balls">⚾ Baseballs</button>' + (v == null ? "" : '<button type="button" data-lgx="del">✕ Goal</button>') + (m.au ? '<button type="button" data-lgx="stop">⏹ Stop him</button>' : '<button type="button" class="sbx-lgb-go" data-lgx="auto">🤖 Auto him</button>') + "</div>";
    }
    function wire(B) {
      let tm = 0, pid = "", id = "", v = null;
      const move = (d) => { const { m } = act(); if (!m) return; const i = IDS.indexOf(LG.sel), now = Math.floor(m.s[i] + 1e-6); if (!pid) { pid = m.pid; id = LG.sel; v = goalsOf(m.pid)[id] ?? now; } v = Math.max(Math.min(now, 100), Math.min(100, v + d)); LG.hold = Date.now(); const o = B.querySelector(".sbx-lgb-v"); if (o) o.textContent = v; };
      const end = () => { clearTimeout(tm); tm = 0; if (!pid) return; const p = pid, s = id, g = v; pid = ""; LG.hold = 0; setGoal(p, s, g); };
      const go = (d) => { move(d); let w = 380; const rep = () => { move(d); w = 80; tm = setTimeout(rep, w); }; clearTimeout(tm); tm = setTimeout(rep, w); };
      B.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-lgd]"); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} go(+b.dataset.lgd); });
      for (const n of ["pointerup", "pointercancel"]) B.addEventListener(n, end); B.addEventListener("contextmenu", (e) => e.preventDefault());
      B.addEventListener("click", (e) => { const b = e.target.closest("[data-lgd]"); if (b && e.detail === 0) { move(+b.dataset.lgd); end(); } });   // a keyboard or a screen reader
    }

    // ---------- 💰 the club board ----------
    // pitchers: the men tagged ⚾ or marked by name, and the one on the mound in the saved lineup
    const pits = (D) => { try { const P = PROF[D.team].data, out = { ...pitchMap(String(D.team), P.roster || []) }, sp = (P.roster || []).find((p, i) => (p.slot ?? i) === Number((P.field_pos || [])[0])); if (sp) out[sp.player_id] = 1; return out; } catch (_) { return {}; } };
    labX.panel = (p, D) => {
      if (p !== "bud") return ""; css(); const o = read(); if (o.view === "balls") return '<div class="sbx-lgp"><p>Everyone is on his own baseballs.</p><div class="sbx-lgb-r"><button type="button" class="sbx-lgb-go" data-lgx="goals">🎯 Use goals</button></div></div>';
      const men = (D.men || []).filter((m) => Array.isArray(m.s)), R = men.map((m) => ({ m, g: goalsOf(m.pid, o) })).map((x) => ({ ...x, P: has(x.g) ? plan(D, x.m, x.g) : null })), on = R.filter((x) => x.P), src = R.find((x) => x.m.act && x.P) || on[0];
      const row = ({ m, g, P }) => '<button type="button" class="sbx-lgp-m' + (m.act ? " sbx-lgp-a" : "") + '" data-lhpick="' + esc(String(m.pid)) + '"><b>' + (m.au ? "🤖 " : "") + esc(labNm(m.name)) + "</b><span class=\"sbx-lgp-g\">" + (P ? IDS.map((id, i) => (g[id] == null ? "" : "<i" + (there(m, i, g[id]) ? ' class="sbx-lgp-k"' : "") + ">" + LABH_SK[i] + g[id] + "</i>")).join("") : '<em>+ Set goals</em>') + "</span><span>" + (P && !P.met ? Math.round(P.today) : "") + '</span><span class="' + (!P ? "" : P.met || P.day === 0 ? "sbx-lh-up" : P.day == null ? "sbx-lh-dn" : "sbx-lgp-d") + '">' + (!P ? "" : P.met ? "✓ There" : P.free < 1 && P.day !== 0 ? (P.day == null ? "Too much" : dayNm(P.day)) : P.day == null ? "Too much" : dayNm(P.day)) + "</span></button>";
      return '<div class="sbx-lgp"><div class="sbx-lgp-m sbx-lgp-h"><b>Man</b><span>Goals</span><span>TP</span><span>Gets there</span></div>' + on.concat(R.filter((x) => !x.P)).map(row).join("") +
        (LG.copy && src ? '<p>Give ' + esc(labNm(src.m.name)) + "'s goals to: (Pitchers are the men you tagged ⚾ and your starter.)</p><div class=\"sbx-lgb-r\">" + [["h", "Hitters"], ["p", "Pitchers"], ["a", "Everyone"]].map(([k, t]) => '<button type="button" data-lgc="' + k + ":" + esc(String(src.m.pid)) + '">' + t + "</button>").join("") + '<button type="button" data-lgx="nocopy" aria-label="Never mind">✕</button></div>' :
          '<div class="sbx-lgb-r">' + (LG.undo && Date.now() - LG.undo.t < 12e4 ? '<button type="button" data-lgx="undo">↩ Undo</button>' : src ? '<button type="button" data-lgx="copy">👥 Copy ' + esc(labNm(src.m.name)) + "'s goals</button>" : "") + '<button type="button" class="sbx-lgb-go" data-lgx="all">' + (D.auto ? "⏹ Stop all" : "🤖 Auto all") + "</button></div>") + "<p>TP is for today. Estimates, for one training a day. Men with no goals use their baseballs.</p></div>";
    };
    async function copyTo(k, from) { const D = dtMen(); try { await profileOf(D.team, 36e5); } catch (_) {} const o = read(), g = { ...goalsOf(from, o) }, P = pits(D), U = {}; let n = 0; if (k !== "a" && !Object.keys(P).length) { say("Couldn't tell who pitches just now. Try again in a moment."); return redraw(); }
      for (const m of D.men || []) { const pid = String(m.pid); if (pid === from || !Array.isArray(m.s) || (k === "h" && P[pid]) || (k === "p" && !P[pid])) continue; U[pid] = { ...goalsOf(pid, o) }; const e = o.m[pid] || (o.m[pid] = {}); e.g = { ...g }; await fit(D, m, o); n++; }
      LG.copy = false; if (n) LG.undo = { t: Date.now(), m: U }; say(n ? "👥 " + n + (n === 1 ? " man has" : " men have") + " those goals now." : "Nobody else fits that."); redraw(); }
    async function undo() { const D = dtMen(), o = read(), U = LG.undo; LG.undo = null; if (!U) return; for (const [pid, g] of Object.entries(U.m)) { const e = o.m[pid] || (o.m[pid] = {}); e.g = { ...g }; const m = (D.men || []).find((x) => String(x.pid) === pid); if (has(g) && m) await fit(D, m, o); else if (!has(g)) await free(D, pid, o); } save(o); say("↩ Goals are back the way they were."); redraw(); }

    document.addEventListener("click", async (e) => {
      const t = e.target && e.target.closest && e.target.closest("[data-lgsel],[data-lgx],[data-lgc]"); if (!t || !t.closest("#dt")) return; e.preventDefault(); e.stopPropagation(); const { D, m } = act(), k = t.dataset.lgx;
      if (t.dataset.lgsel) { if (!m) return; const id = t.dataset.lgsel, i = IDS.indexOf(id), was = LG.sel; LG.sel = was === id ? "" : id; LG.pid = m.pid; if (LG.sel && goalsOf(m.pid)[id] == null && m.s[i] < 100) return setGoal(m.pid, id, Math.min(100, Math.floor(m.s[i] + 1e-6) + 2)); return redraw(); }
      if (t.dataset.lgc) { const [a, from] = t.dataset.lgc.split(":"); return copyTo(a, from); }
      if (k === "done") { LG.sel = ""; return redraw(); } if (k === "balls" || k === "goals") return setView(k); if (k === "copy" || k === "nocopy") { LG.copy = k === "copy"; return redraw(); } if (k === "undo") return undo();
      if (k === "all") { if (!D.auto) await tick(); const r = await dtCmd({ op: "auto", on: !D.auto }); if (!r || !r.ok) say("Couldn't press AutoTrain."); return setTimeout(redraw, 400); }
      if (!m) return; if (k === "del") { const id = LG.sel; LG.sel = ""; return setGoal(m.pid, id, null); } if (k === "auto") return auto(D, m); if (k === "stop") { await dtCmd({ op: "auto1", pid: m.pid, on: false }); return setTimeout(redraw, 200); }
    }, true);
    setInterval(() => { try { const j = LABP.findIndex((x) => x[0] === "bud"), w = labOn("goals"); if (w && j < 0) LABP.push(["bud", "💰", "TP budget"]); else if (!w && j >= 0) { LABP.splice(j, 1); document.getElementById("sbx-lp-bud")?.remove(); } strip(); } catch (_) {} }, 500);

    function css() {
      if (document.getElementById("sbx-lgb-css")) return; const c = document.createElement("style"); c.id = "sbx-lgb-css"; const H = "#sbx-labhdr#sbx-labhdr#sbx-labhdr ";   // stronger than the board's own reset
      c.textContent = `${H}#sbx-lgb,${H}.sbx-lgp{box-sizing:border-box;display:block;padding:8px;background:#0b1220;color:#e5e7eb;font:600 13px/1.35 Inter,system-ui,sans-serif}
${H}#sbx-lgb *,${H}.sbx-lgp *{box-sizing:border-box}
${H}.sbx-lh-slot.sbx-lh-slot.sbx-lh-slot:not(.sbx-lh-big) #sbx-lp-bud{max-height:262px}
${H}.sbx-lgp>.sbx-lgb-r{position:sticky;bottom:-6px;padding:6px 0;background:#0b1220}
${H}.sbx-lgb-r{display:flex;align-items:center;gap:6px}
${H}.sbx-lgb-r button{all:unset;box-sizing:border-box;flex:1;min-width:0;min-height:42px;padding:0 8px;border-radius:10px;background:#1f2a44;border:1px solid #334155;color:#e5e7eb;font:800 14px/1.2 Inter,system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
${H}.sbx-lgb-r button[data-lgd],${H}.sbx-lgb-r .sbx-lgb-ok{flex:0 0 48px;height:44px;font-size:20px;touch-action:none}
${H}.sbx-lgb-r button.sbx-lgb-ok{background:#facc15;border-color:#facc15;color:#111}
${H}.sbx-lgb-r button.sbx-lgb-go{background:#16a34a;border-color:#16a34a;color:#fff}
${H}.sbx-lgb-r button[data-lgx="del"],${H}.sbx-lgb-r button[data-lgx="nocopy"]{flex:0 0 auto;padding:0 12px}
${H}.sbx-lgb-n{flex:1;min-width:0}
${H}.sbx-lgb-n b,${H}.sbx-lgb-n span{display:block;white-space:nowrap}
${H}.sbx-lgb-n b{font-size:14px;font-weight:800}
${H}.sbx-lgb-n span{color:#94a3b8}
${H}.sbx-lgb-v{flex:0 0 44px;text-align:center;font:900 24px/1 Inter,system-ui,sans-serif;color:#facc15}
${H}.sbx-lgb-b{display:flex;height:10px;margin:8px 0 6px;border-radius:5px;background:#1f2a44;overflow:hidden}
${H}.sbx-lgb-b i{display:block;height:100%}
${H}.sbx-lgb-t{margin-bottom:8px}
${H}.sbx-lgb-t b{color:#4ade80}
#sbx-dtk .sbx-lgr button{font-size:14px!important;font-weight:800!important;color:#94a3b8!important}
#sbx-dtk .sbx-lgr button.sbx-lg-g{background:#facc15!important;border-color:#facc15!important;color:#111!important;opacity:1!important}
#sbx-dtk .sbx-lgr button.sbx-lg-ok{background:#16a34a!important;border-color:#16a34a!important;color:#fff!important;opacity:1!important}
#sbx-dtk .sbx-lgr button.sbx-lg-sel{outline:3px solid #60a5fa!important;outline-offset:-2px}
${H}.sbx-lgp-m{all:unset;box-sizing:border-box;display:grid;grid-template-columns:78px minmax(0,1fr) 44px 74px;align-items:center;gap:6px;width:100%;min-height:38px;border-top:1px solid #1f2a44;font:700 13px/1.2 Inter,system-ui,sans-serif;color:#e5e7eb;cursor:pointer}
${H}.sbx-lgp-m b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${H}.sbx-lgp-m>span:nth-child(3){text-align:right}
${H}.sbx-lgp-m>span:nth-child(4){white-space:nowrap}
${H}.sbx-lgp-h{min-height:32px;border:0;color:#94a3b8;font-size:12px;cursor:default}
${H}.sbx-lgp-a{background:#1f2a44}
${H}.sbx-lgp-g{display:flex;flex-wrap:wrap;gap:3px;padding:3px 0}
${H}.sbx-lgp-g i{font-style:normal;padding:2px 5px;border-radius:8px;background:#1f2a44}
${H}.sbx-lgp-g i.sbx-lgp-k{background:#16a34a;color:#fff}
${H}.sbx-lgp-g em{font-style:normal;color:#facc15}
${H}.sbx-lgp-d{color:#facc15}
${H}.sbx-lgp p{margin:8px 0;color:#94a3b8}
${H}.sbx-lgp>.sbx-lgb-r{margin-top:8px}`; (document.head || document.documentElement).appendChild(c);
    }
  }

// SmallBall Club Kit: 🧢 LINEUP CARD (page #/lineupcard).
// Benton, Dec 24: "Lineup optimizer should walk folks through setting up their presets and go away from making suggestions
// for them. A few very simple preset starts but strongly suggest they step in and become manager. Have options for each park
// and different ideas there. Make it very easy to have a 'set every line up with this preset' and it will be that forever."
// The owner answers a few questions, picks men, signs the card and sets every club with one press. A card holds RULES (what
// matters at each spot, the batting order, an idea per ballpark) plus the men picked by hand for a club, so one card works on
// every club. Nothing here ever saves by itself: every save follows a press, goes through SmallBall's own lineup form and Save
// button in a hidden copy of the club page (as the Deluxe Trainer's 🧩 Lineup does), and is checked against SmallBall after.
// When training moves men, the kit says so and the owner puts them back with one press (Benton: "Build it, owner presses to fix").
// Same file in the public and the private kit. kit.js gives it the page and a few helpers (window.__sbxLCK), builder.js the
// form filling (window.__sbxLB). localStorage: sbx-lcard (the card), sbx-lcard-undo (the lineups before the last set).
(() => {
  const localStorage = (() => { let L = null; try { L = window.localStorage; } catch (_) {} return { getItem: (k) => L.getItem(k), removeItem: (k) => L.removeItem(k), setItem(k, v) { try { L.setItem(k, v); } catch (e) { if (!L.getItem("sbx-spare")) throw e; L.removeItem("sbx-spare"); L.setItem(k, v); } } }; })();
  if (window.top !== window || window.__sbxLC) return;
  try { if (JSON.parse(localStorage.getItem("sbx-features") || "{}").builder === false) return; } catch (_) {}

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const KEY = "sbx-lcard", UKEY = "sbx-lcard-undo";
  const POS = ["1B", "2B", "SS", "3B", "LF", "CF", "RF", "P", "C"];   // the lineup form's order (the bench follows)
  const INF = ["1B", "2B", "SS", "3B"], OUT = ["LF", "CF", "RF"], ALL8 = [...INF, ...OUT, "C"], CORN = ["1B", "3B", "LF", "RF"];
  const T = { bat: "Bat", glove: "Glove", arm: "Arm", legs: "Legs", pitch: "Pitching" }, SH = { bat: "BAT", glove: "GLV", arm: "ARM", legs: "RUN", pitch: "PIT" };
  const N = (p, k) => Number(p[k]) || 0;
  const V = { bat: (p) => (N(p, "contact_odds") + N(p, "swing_skill") + N(p, "swing_power")) / 3, glove: (p) => N(p, "catch_skill"), arm: (p) => N(p, "pass_power"), legs: (p) => N(p, "run_speed"), pitch: (p) => N(p, "pitch_skill") };
  const STYLE = [["bat", "We out-hit them", "Bats come first when a spot is close."], ["glove", "We don't give outs away", "Gloves come first when a spot is close."], ["legs", "We run all day", "Legs come first when a spot is close."], ["arm", "Nobody takes a base on us", "Arms come first when a spot is close."]];
  const STARTS = [["bat", "Bats first"], ["glove", "Gloves first"], ["legs", "Legs first"]];
  const ORD = [["hand", "I set it by hand", "Move every man yourself. Clubs you haven't done by hand start with the best bats."], ["bat", "Best bats first", "Your best hitters come up the most."], ["legs", "Fast men first", "Runners at the top, bats behind them."], ["turn", "Fast, then big", "Two runners, then your biggest bats, then the rest."]];
  // Every ballpark: [id, name, runs a game, homers a game, ideas [title, words, what it changes]]. The numbers are public Real
  // Stats, Seasons 485 and 486, clubs within a star of each other. Ideas change some spots (l) or the batting order (o).
  const spots = (list, k) => Object.fromEntries(list.map((p) => [p, [k]]));
  const PARKS = [
    [4, "Homerun stadium", 25.8, 7.2, [["Swing for it", "Bats first at first, third, left and right", { l: spots(CORN, "bat") }], ["Shut the door", "Gloves first at every spot", { l: spots(ALL8, "glove") }], ["Runners on, then boom", "Two runners hit in front of your biggest bats", { o: "turn" }]]],
    [12, "Ocean Park", 21.6, 6.3, [["Big bats by the beach", "Bats first in left and right", { l: spots(["LF", "RF"], "bat") }], ["Chase it down", "Legs first across the outfield", { l: spots(OUT, "legs") }], ["Send up the best", "Your best hitters bat the most", { o: "bat" }]]],
    [13, "Centennial Field", 18.1, 5.2, [["Wait them out", "Best bats first in the order", { o: "bat" }], ["Save the legs", "Gloves first at every spot", { l: spots(ALL8, "glove") }], ["Clear the bases", "Your biggest bats behind two runners", { o: "turn" }]]],
    [11, "Jurassic Park", 13.4, 0, [["Run wild", "Fast men first in the order", { o: "legs" }], ["Cover the ground", "Legs first across the outfield", { l: spots(OUT, "legs") }], ["Cut them off", "Arms first across the outfield", { l: spots(OUT, "arm") }]]],
    [10, "Letterbox Park", 13.2, 0.3, [["Keep the line moving", "Best bats first in the order", { o: "bat" }], ["Tight infield", "Gloves first in the infield", { l: spots(INF, "glove") }], ["Take the extra base", "Fast men first in the order", { o: "legs" }]]],
    [6, "Monster Park", 13, 0.1, [["Play the wall", "Arms first in the outfield", { l: spots(OUT, "arm") }], ["Off the wall", "Bats first at first, third, left and right", { l: spots(CORN, "bat") }], ["Leg it out", "Fast men first in the order", { o: "legs" }]]],
    [2, "League field", 11.6, 0.4, [["Play it straight", "Gloves up the middle, bats at the corners", { l: { ...spots(["2B", "SS", "CF"], "glove"), ...spots(CORN, "bat") } }], ["Load up", "Bats first everywhere but pitcher and catcher", { l: spots([...INF, ...OUT], "bat") }], ["Pressure", "Fast men first in the order", { o: "legs" }]]],
    [9, "Field of Dreams", 10.2, 0.7, [["Old-time ball", "Fast, then big in the order", { o: "turn" }], ["No free outs", "Gloves first in the infield", { l: spots(INF, "glove") }], ["One big swing", "Bats first at first, third, left and right", { l: spots(CORN, "bat") }]]],
    [7, "BrickYard", 9.2, 0.2, [["Win it 2 to 1", "Gloves first at every spot", { l: spots(ALL8, "glove") }], ["Scratch one out", "Fast men first in the order", { o: "legs" }], ["Add a bat", "Bats first at first and third", { l: spots(["1B", "3B"], "bat") }]]],
    [5, "World Park", 8.5, 0, [["Cover the ground", "Legs first across the outfield", { l: spots(OUT, "legs") }], ["Every run counts", "Fast, then big in the order", { o: "turn" }], ["Add a bat", "Bats first at first and third", { l: spots(["1B", "3B"], "bat") }]]],
    [8, "Alice's Park", 7.3, 0.2, [["Win it 2 to 1", "Gloves first at every spot", { l: spots(ALL8, "glove") }], ["Go get one", "Bats first at first, third, left and right", { l: spots(CORN, "bat") }], ["Steal a run", "Fast men first in the order", { o: "legs" }]]],
  ];
  const parkOf = (id) => PARKS.find((p) => p[0] === +id), parkNm = (id) => (parkOf(id) || [0, "this park"])[1];

  // ---------- the card ----------
  const blank = () => ({ v: 1, name: "", starter: "", style: "", look: {}, ord: "", p9: true, men: {}, bat: {}, parks: {}, own: {}, clubs: {}, skip: {}, road: {}, rev: 1 });
  function cardGet() { let c = null; try { c = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) {} const b = blank(); if (!c || typeof c !== "object") return b; for (const k of Object.keys(b)) if (c[k] == null || typeof c[k] !== typeof b[k]) c[k] = b[k]; return c; }
  let C = cardGet();
  function put() { try { localStorage.setItem(KEY, JSON.stringify(C)); return true; } catch (_) { return false; } }
  const touch = () => { C.rev = Date.now(); put(); };   // a change to the card itself: clubs keep what they have until the next set
  // the six calls that make it the owner's card (a borrowed start isn't one)
  const calls = (c = C) => [c.style, Object.keys(c.look).length, Object.values(c.men).some((m) => Object.keys(m).length), c.ord, Object.keys(c.parks).length, c.name.trim()].map(Boolean);
  const hasCard = (c = C) => !!c.starter || calls(c).slice(0, 5).some(Boolean);

  // what a park's idea changes: {nm, l: {spot: [what matters]}, o: order}
  function idea(c, pk) {
    const v = c.parks[pk], P = parkOf(pk); if (v == null || !P) return null;
    if (v === "own") { const w = c.own[pk] || {}, l = {}; if (w.inf) Object.assign(l, spots(INF, w.inf)); if (w.out) Object.assign(l, spots(OUT, w.out)); if (w.c) l.C = [w.c];
      return { nm: (w.nm || "").trim() || "My own idea", l, o: w.o || "" }; }
    const i = P[4][+v]; return i ? { nm: i[0], l: i[2].l || {}, o: i[2].o || "" } : null;
  }

  // ---------- filling out a lineup from the card ----------
  // live: {pos: [9 ids], order: [9 ids]} as SmallBall has it. pk: a park id for its idea, or 0 for the regular card.
  // A spot with a man picked by hand keeps him. A spot with a rule goes to the man who fits it best (the whole nine is weighed
  // together). A spot with no rule keeps the man who is there unless a rule needs him somewhere else.
  const WT = [4, 2, 1, 0.5];
  function fill(c, team, roster, live, pk) {
    const men = roster.map((p) => String(p.player_id)), by = new Map(roster.map((p) => [String(p.player_id), p])), it = pk ? idea(c, pk) : null, style = c.style || c.starter;
    if (men.length < 9 || men.length > 16) return null;
    const pick = {}, mine = c.men[team] || {}; for (const p of POS) if (mine[p] && by.has(String(mine[p])) && !(it && it.l[p])) pick[p] = String(mine[p]);
    const pinned = new Set(Object.values(pick)), why = {};
    const score = (id, p, i) => {
      const m = by.get(id), here = live && live.pos[i] === id;
      if (p === "P") return V.pitch(m) * 10 + (here ? 0.5 : 0);
      const l = (it && it.l[p]) || (c.look[p] && c.look[p].length ? c.look[p] : style ? [style] : null), all = (V.bat(m) + V.glove(m) + V.arm(m) + V.legs(m)) / 16;
      if (!l) return all / 4 + (here ? 30 : 0);
      let a = 0, b = 0; l.forEach((k, n) => { a += V[k](m) * WT[n]; b += WT[n]; });
      return a / b * 4 + all + (here ? 0.5 : 0);
    };
    let cur = new Map([[0, [0, []]]]);
    POS.forEach((p, i) => { const nx = new Map();
      for (const [mask, [v, a]] of cur) men.forEach((id, k) => {
        if ((mask >> k) & 1 || (pick[p] ? pick[p] !== id : pinned.has(id))) return;
        const key = mask | (1 << k), x = v + score(id, p, i), o = nx.get(key); if (!o || o[0] < x) nx.set(key, [x, [...a, id]]);
      });
      cur = nx; why[p] = pick[p] ? "you" : (it && it.l[p]) || (c.look[p] && c.look[p].length) || style || p === "P" ? "rule" : "stay";
    });
    let best = null; for (const v of cur.values()) if (!best || v[0] > best[0]) best = v; if (!best) return null;
    const pos = best[1], P = pos[7], on = new Set(pos);
    const hand = c.bat[team] && !(it && it.o) ? c.bat[team].map(String) : null, how = (it && it.o) || (c.ord && c.ord !== "hand" ? c.ord : hand || c.ord ? "bat" : "stay");
    const desc = (k) => (a, b) => V[k](by.get(b)) - V[k](by.get(a)), keepIn = (seq) => { const left = pos.filter((id) => !seq.includes(id)).sort((a, b) => (a === P) - (b === P) || desc("bat")(a, b)); return seq.map((id) => (on.has(id) ? id : left.shift())).filter(Boolean).concat(left).slice(0, 9); };
    let order;
    if (hand) order = keepIn(hand);
    else if (how === "stay" && live && live.order.length === 9) order = keepIn(live.order);
    else {
      const pool = pos.filter((id) => !(c.p9 && id === P));
      if (how === "legs") pool.sort((a, b) => desc("legs")(a, b) || desc("bat")(a, b));
      else if (how === "turn") { const r = [...pool].sort((a, b) => desc("legs")(a, b) || desc("bat")(a, b)), two = r.slice(0, 2); pool.splice(0, 9, ...two, ...r.slice(2).sort(desc("bat"))); }
      else pool.sort(desc("bat"));
      order = c.p9 ? [...pool, P] : pool;
    }
    return { pos, order, why };
  }
  const same = (a, b) => !!(a && b) && POS.every((_, i) => a.pos[i] === b.pos[i]) && a.order.length === b.order.length && a.order.every((x, i) => x === b.order[i]);
  const nine = (f) => (f ? { pos: f.pos.slice(0, 9).map(String), order: f.order.map(String) } : null);
  const liveOf = (prof) => { const LB = window.__sbxLB, f = LB && LB.serverForm(prof); return f && f.pos.every(Boolean) && f.order.length === 9 ? nine(f) : null; };
  const here = (f, prof) => { const S = new Set((prof.roster || []).map((p) => String(p.player_id))); return f.pos.every((id) => S.has(id)); };
  // the regular lineup the card wants for a club: what was signed, or a fresh fill when the card changed or a signed man left.
  // Other clubs start games in your park, so the club's own park idea is part of its regular lineup.
  function want(team, prof) {
    const e = C.clubs[team]; if (e && e.rev === C.rev && e.form && here(e.form, prof)) return nine(e.form);
    return fill(C, String(team), prof.roster || [], liveOf(prof), prof.home_park_id);
  }
  // on = plays the card · off = something moved since it was set · road = on a ballpark's card · edit = the card changed since · new = never set
  function status(team, prof) {
    const e = C.clubs[team], r = C.road[team], live = prof && liveOf(prof); if (!live) return "";
    if (r && same(live, r.form)) return "road";
    if (!e) return "new";
    if (e.rev === C.rev) return same(live, e.form) ? "on" : "off";
    return same(live, e.form) ? "edit" : "off";
  }
  function commit(team, form) { C = cardGet(); C.clubs[team] = { rev: C.rev, form: nine(form), at: Date.now() }; delete C.road[team]; put(); }
  // "This is my card for this club": the lineup it has now becomes its card
  function adopt(team, form) { const f = nine(form); C = cardGet(); C.men[team] = Object.fromEntries(POS.map((p, i) => [p, f.pos[i]])); C.bat[team] = f.order; C.clubs[team] = { rev: C.rev, form: f, at: Date.now() }; delete C.road[team]; put(); }

  // ---------- reading clubs ----------
  const kit = () => window.__sbxLCK || {};
  const PR = {}, OFF = {};   // fresh profiles for the page · clubs seen off the card: team → "off" | "road"
  function clubs() { const sel = document.getElementById("who-team"), L = sel ? [...sel.options].filter((o) => /^\d+$/.test(o.value)).map((o) => [o.value, o.textContent.replace(/\s*-[A-Za-z]{2,4}-\s*$/, "").trim()]) : []; return L.length ? L : Object.keys(PR).map((id) => [id, PR[id].name || "Club " + id]); }
  const asleep = (id) => { try { return !!kit().isAsleep(id); } catch (_) { return false; } };
  const cur = () => { const s = document.getElementById("who-team"); return s && /^\d+$/.test(s.value) ? s.value : ""; };
  const nmOf = (id) => (PR[id] && PR[id].name) || (clubs().find((c) => c[0] === String(id)) || [0, "Club " + id])[1];
  async function read(id) { const r = await fetch("/teams/" + encodeURIComponent(id) + "/profile", { credentials: "include", cache: "no-store" }); if (!r.ok) throw new Error("SmallBall said " + r.status); const d = await r.json(); if (!d || !Array.isArray(d.roster)) throw new Error("no roster"); PR[id] = d; saw(id, d); try { kit().fresh(id, d); } catch (_) {} return d; }
  // kit.js calls this with every club page it reads, so noticing a moved man costs no extra reading
  function saw(team, prof) { try { if (!prof || !prof.mine || (!C.clubs[team] && !C.road[team])) { delete OFF[team]; return; } const s = status(String(team), prof); if (s === "off" || (s === "road" && Date.now() - C.road[team].at > 30 * 6e4)) OFF[team] = s; else delete OFF[team]; } catch (_) {} }
  const offList = () => Object.keys(OFF).filter((id) => !C.skip[id] && !asleep(id));

  // ---------- saving through SmallBall's own form ----------
  const RUN = { on: false, i: 0, n: 0, team: "", stop: false, res: {}, what: "", end: "" };
  let FR = null;
  const frEnd = () => { if (FR) { FR.remove(); FR = null; } };
  async function frOpen(team, ids) {
    const ready = () => { let d = null; try { d = FR.contentDocument; } catch (_) {} if (!d || !d.getElementById("lu-save") || d.querySelectorAll("#t-lineup ol.order li").length < 9) return null;
      const s = [...Array(9)].map((_, i) => d.querySelector('#t-lineup select[data-pos="' + i + '"], select[data-pos="' + i + '"]')); if (s.some((x) => !x)) return null;
      const has = new Set([...s[0].options].map((o) => o.value)); return ids.every((id) => has.has(id)) && s.every((x) => has.has(x.value)) && FR.contentWindow.location.hash === "#/team/" + team ? d : null; };
    for (let go = 0; go < 2; go++) {
      if (FR && !go) { try { FR.contentWindow.location.hash = "#/team/" + team; } catch (_) { frEnd(); } }
      if (!FR || go) { frEnd(); FR = document.createElement("iframe"); FR.setAttribute("aria-hidden", "true"); FR.tabIndex = -1; FR.style.cssText = "position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;opacity:0;pointer-events:none"; FR.src = "/?sbxlu=2#/team/" + encodeURIComponent(team); document.body.appendChild(FR); }
      for (let n = 0; n < 70; n++) { await sleep(250); const d = ready(); if (d) { await sleep(350); if (ready() === d) return d; } }
    }
    return null;
  }
  // Saves one club's lineup and asks SmallBall what it kept. Returns "" when it's right, else a plain sentence.
  async function saveOne(team, form, prof) {
    const LB = window.__sbxLB; if (!LB || !LB.applyTo) return "The Lineup Builder is off, so the kit can't fill the form.";
    if (same(liveOf(prof), form)) return "";
    const byId = new Map(prof.roster.map((p) => [String(p.player_id), p])), rest = prof.roster.map((p) => String(p.player_id)).filter((id) => !form.pos.includes(id));
    if (!form.pos.every((id) => byId.has(id))) return "A man on this lineup has left the club.";
    const doc = await frOpen(team, form.pos); if (!doc) return "Couldn't open this club's lineup form.";
    const target = { pos: [...form.pos, rest[0] || "", rest[1] || "", rest[2] || ""], order: form.order.slice() };
    let ok = false; for (let k = 0; k < 2 && !ok; k++) ok = same(nine(await LB.applyTo(doc, target, byId)), form);
    if (!ok) return "SmallBall's form didn't take every man, so nothing was saved.";
    doc.getElementById("lu-save").click();
    for (let k = 0; k < 8; k++) { await sleep(900); let d = null; try { d = await read(team); } catch (_) { continue; } if (same(liveOf(d), form)) return ""; }
    return "SmallBall didn't keep all of it. Open the club to see what it has.";
  }
  const hold = (e) => { e.preventDefault(); e.returnValue = ""; };
  // jobs: [{team, form(prof) → the lineup, done(form, old)}]. One at a time; a club that fails keeps the lineup it had.
  async function run(what, jobs) {
    if (RUN.on || !jobs.length) return; Object.assign(RUN, { on: true, i: 0, n: jobs.length, stop: false, res: {}, what, end: "" }); addEventListener("beforeunload", hold);
    try {
      for (const j of jobs) { if (RUN.stop) break; RUN.team = j.team; draw();
        let bad = ""; try { const prof = await read(j.team), old = liveOf(prof), f = j.form(prof); if (!f) bad = "Couldn't make a full nine from this club's men."; else { bad = await saveOne(j.team, f, prof); if (!bad) j.done(f, old); } } catch (e) { bad = "Couldn't reach SmallBall (" + (e.message || e) + ")."; }
        RUN.res[j.team] = bad || "ok"; RUN.i++; try { saw(j.team, PR[j.team]); } catch (_) {} draw(); }
    } finally { frEnd(); removeEventListener("beforeunload", hold); RUN.on = false; RUN.team = ""; const R = Object.values(RUN.res), good = R.filter((x) => x === "ok").length; RUN.end = R.length > good || RUN.stop ? good + " of " + RUN.n + " saved." + (R.length > good ? " The rest kept the lineup they had." : "") : ""; draw(); road(true); }
  }
  const undoGet = () => { try { const u = JSON.parse(localStorage.getItem(UKEY) || "null"); return u && u.clubs && Object.keys(u.clubs).length ? u : null; } catch (_) { return null; } };
  function setClubs(ids) {
    const U = { at: Date.now(), clubs: {} };
    return run("set", ids.map((team) => ({ team, form: (prof) => want(team, prof), done: (f, old) => { if (old && !same(old, f)) { U.clubs[team] = { form: old, was: C.clubs[team] || null }; try { localStorage.setItem(UKEY, JSON.stringify(U)); } catch (_) {} } commit(team, f); } })));
  }
  function undo() { const U = undoGet(); if (!U) return; return run("undo", Object.keys(U.clubs).map((team) => ({ team, form: () => nine(U.clubs[team].form), done: () => { C = cardGet(); if (U.clubs[team].was) C.clubs[team] = U.clubs[team].was; else delete C.clubs[team]; put(); delete U.clubs[team]; try { localStorage.setItem(UKEY, JSON.stringify(U)); } catch (_) {} } }))); }
  // a ballpark's card, for the game you're about to start
  function roadSet(team, pk) { return run("road", [{ team, form: (prof) => fill(C, team, prof.roster, liveOf(prof), pk), done: (f, old) => { C = cardGet(); const r = C.road[team]; C.road[team] = { park: +pk, at: Date.now(), form: f, back: (r && r.back) || old }; put(); } }]); }
  function roadBack(team) { const r = C.road[team]; return run("back", [{ team, form: (prof) => (C.clubs[team] ? want(team, prof) : r && here(r.back, prof) ? nine(r.back) : want(team, prof)), done: (f) => { if (C.clubs[team]) commit(team, f); else { C = cardGet(); delete C.road[team]; put(); } } }]); }

  // ---------- the page ----------
  const STEPS = ["Start", "Your style", "Who plays where", "Batting order", "Ballparks", "Sign and set"];
  const XY = { P: [50, 58], C: [50, 90], "1B": [81, 58], "2B": [67, 38], SS: [33, 38], "3B": [19, 58], LF: [17, 17], CF: [50, 11], RF: [83, 17] };
  const U = { s: -1, spot: "SS", team: "", root: null, load: 0, err: {}, say: "", ask: false };
  const CSS = `
#sbx-lcard :is(h2,h3,p,ul,ol,li,button,a,input,select,label,fieldset,legend,b,small,span,i,div,details,summary,img){all:revert;box-sizing:border-box;letter-spacing:normal;text-transform:none}
#sbx-lcard{color:var(--ink,#e7ebf5);font:500 16px/1.45 var(--f-body,system-ui,sans-serif)}
#sbx-lcard :is(h2,h3,p,ul,ol){margin:0;padding:0}#sbx-lcard h2{font:800 30px/1.1 var(--f-display,"Alfa Slab One",Georgia,serif);color:var(--ink,#fff)}#sbx-lcard h3{font:800 18px/1.25 var(--f-body,system-ui,sans-serif);color:var(--ink,#fff)}#sbx-lcard p{max-width:68ch}
#sbx-lcard :is(button,input,select){font:inherit;color:inherit}#sbx-lcard :is(button,input,select,summary,a):focus-visible{outline:3px solid #facc15;outline-offset:2px}
#sbx-lcard .lkc-dim{color:var(--ink-2,#b3bcd3)}
#sbx-lcard .lkc-top{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between;background:var(--panel,#141c31);border:1px solid var(--line,#2b3654);border-radius:14px;padding:16px 18px}
#sbx-lcard .lkc-sig{background:#fef9c3;color:#1b1300;border-radius:6px;padding:10px 14px;width:250px;max-width:100%}#sbx-lcard .lkc-sig b{display:block;font:800 21px/1.2 var(--f-display,"Alfa Slab One",Georgia,serif);overflow-wrap:anywhere}#sbx-lcard .lkc-sig small{font-size:14px;font-weight:600}
#sbx-lcard .lkc-pips{display:flex;gap:4px;margin:6px 0 2px}#sbx-lcard .lkc-pips i{flex:1;height:8px;border-radius:2px;background:rgba(0,0,0,.16)}#sbx-lcard .lkc-pips i.lkc-on{background:#15803d}
#sbx-lcard .lkc-nav{display:flex;gap:2px;overflow-x:auto;border-bottom:2px solid var(--line,#2b3654);margin:10px 0 18px}#sbx-lcard .lkc-nav button{flex:none;border:0;border-bottom:4px solid transparent;background:none;padding:11px 12px 9px;font-weight:700;color:var(--ink-2,#b3bcd3);cursor:pointer}#sbx-lcard .lkc-nav button[aria-current]{color:var(--ink,#fff);border-bottom-color:#facc15}
#sbx-lcard .lkc-main>*+*{margin-top:16px}
#sbx-lcard .lkc-go{background:#facc15;color:#1b1300;border:0;border-radius:8px;padding:12px 20px;font-weight:800;font-size:17px;min-height:46px;cursor:pointer;text-decoration:none;display:inline-block}
#sbx-lcard .lkc-alt{background:none;border:2px solid var(--line,#2b3654);border-radius:8px;padding:9px 15px;font-weight:700;min-height:44px;cursor:pointer;text-decoration:none;display:inline-block}#sbx-lcard :is(.lkc-go,.lkc-alt):disabled{opacity:.5;cursor:default}
#sbx-lcard .lkc-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
#sbx-lcard .lkc-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))}
#sbx-lcard .lkc-pick{display:block;width:100%;text-align:left;background:var(--panel,#141c31);border:3px solid var(--line,#2b3654);border-radius:10px;padding:13px 15px;cursor:pointer}#sbx-lcard .lkc-pick b{display:block;font-size:18px;line-height:1.25}#sbx-lcard .lkc-pick span{color:var(--ink-2,#b3bcd3);font-size:15px}#sbx-lcard .lkc-pick[aria-pressed=true]{border-color:#facc15}
#sbx-lcard .lkc-box{background:var(--panel,#141c31);border:1px solid var(--line,#2b3654);border-radius:12px;padding:14px 16px}#sbx-lcard .lkc-box>*+*{margin-top:8px}
#sbx-lcard .lkc-hero{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;padding:22px;border-color:#facc15}#sbx-lcard .lkc-hero p{max-width:46ch;margin-top:6px}
#sbx-lcard .lkc-two{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;align-items:start}#sbx-lcard .lkc-two>*{min-width:0}@media (max-width:820px){#sbx-lcard .lkc-two{grid-template-columns:minmax(0,1fr)}}
#sbx-lcard .lkc-fld{position:relative;aspect-ratio:1/.94;border-radius:12px;overflow:hidden;background:#1f5a2a}#sbx-lcard .lkc-fld svg{position:absolute;inset:0;width:100%;height:100%}
#sbx-lcard .lkc-sp{position:absolute;transform:translate(-50%,-50%);width:26%;min-height:46px;border:2px solid #fff;border-radius:7px;background:#111a2e;color:#fff;padding:4px 3px;font-size:14px;line-height:1.15;text-align:center;cursor:pointer}#sbx-lcard .lkc-sp b{display:block;color:#fde68a}#sbx-lcard .lkc-sp span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}#sbx-lcard .lkc-sp.lkc-auto{border-style:dashed}#sbx-lcard .lkc-sp.lkc-auto span{font-weight:500}#sbx-lcard .lkc-sp.lkc-on{background:#facc15;color:#1b1300;border-color:#1b1300}#sbx-lcard .lkc-sp.lkc-on b{color:#1b1300}
#sbx-lcard .lkc-chips{display:flex;flex-wrap:wrap;gap:8px}#sbx-lcard .lkc-chips button[aria-pressed=true]{background:#facc15;border-color:#facc15;color:#1b1300}
#sbx-lcard .lkc-men{list-style:none;border-top:1px solid var(--line,#2b3654);max-height:440px;overflow:auto}#sbx-lcard .lkc-men li{list-style:none}
#sbx-lcard .lkc-men button{display:grid;grid-template-columns:minmax(0,1fr) repeat(4,42px);gap:4px;align-items:center;width:100%;min-height:46px;padding:6px;border:0;border-bottom:1px solid var(--line,#2b3654);background:none;text-align:left;cursor:pointer}#sbx-lcard .lkc-men button[aria-pressed=true]{box-shadow:inset 0 0 0 3px #facc15}#sbx-lcard .lkc-men small{font-size:14px;color:var(--ink-2,#b3bcd3)}
#sbx-lcard .lkc-men i{font-style:normal;font-weight:800;text-align:center;line-height:1.1;padding:3px 0;border-radius:5px}#sbx-lcard .lkc-men i small{display:block;font-size:12px;font-weight:600}#sbx-lcard .lkc-men i.lkc-k{background:#facc15;color:#1b1300}#sbx-lcard .lkc-men i.lkc-k small{color:#1b1300}
#sbx-lcard .lkc-bat{list-style:none}#sbx-lcard .lkc-bat li{list-style:none;display:grid;grid-template-columns:28px minmax(0,1fr) 44px 44px;gap:6px;align-items:center;border-bottom:1px solid var(--line,#2b3654);padding:5px 0}#sbx-lcard .lkc-bat li>b{font-size:18px}#sbx-lcard .lkc-bat button{border:2px solid var(--line,#2b3654);background:none;border-radius:7px;min-height:40px;font-weight:800;cursor:pointer}#sbx-lcard .lkc-bat button:disabled{opacity:.35}
#sbx-lcard .lkc-parks{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(290px,100%),1fr));align-items:start}#sbx-lcard .lkc-park{background:var(--panel,#141c31);border:1px solid var(--line,#2b3654);border-radius:12px;overflow:hidden}#sbx-lcard .lkc-park img{display:block;width:100%;aspect-ratio:16/8;object-fit:cover;background:#1f5a2a}#sbx-lcard .lkc-park>div{padding:12px 14px 14px}
#sbx-lcard fieldset{border:0;padding:0;margin:8px 0 0;min-width:0}#sbx-lcard .lkc-opt{display:flex;gap:10px;align-items:flex-start;padding:7px 0;line-height:1.3;cursor:pointer}#sbx-lcard .lkc-opt input{flex:none;width:20px;height:20px;margin:0;accent-color:#facc15}#sbx-lcard .lkc-opt small{display:block;font-size:14px;color:var(--ink-2,#b3bcd3)}
#sbx-lcard .lkc-own{display:grid;gap:8px;margin-top:6px}#sbx-lcard .lkc-own label{display:grid;grid-template-columns:104px minmax(0,1fr);gap:8px;align-items:center}
#sbx-lcard :is(input[type=text],select){background:var(--panel-2,#1b2540);color:var(--ink,#e7ebf5);border:2px solid var(--line,#2b3654);border-radius:8px;padding:8px 10px;min-height:42px;width:100%;max-width:330px}
#sbx-lcard .lkc-club{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:4px 12px;align-items:center;border-bottom:1px solid var(--line,#2b3654);padding:10px 0}#sbx-lcard .lkc-club>input{width:22px;height:22px;margin:0;accent-color:#facc15}#sbx-lcard .lkc-club label{cursor:pointer}#sbx-lcard .lkc-club details{grid-column:2/-1;font-size:15px;color:var(--ink-2,#b3bcd3)}#sbx-lcard .lkc-club summary{cursor:pointer}#sbx-lcard .lkc-club .lkc-bad{grid-column:2/-1}
#sbx-lcard .lkc-st{font-weight:800;text-align:right}#sbx-lcard .lkc-good{color:#4ade80}#sbx-lcard .lkc-bad{color:#f87171}html.sbx-lt #sbx-lcard .lkc-good{color:#15803d}html.sbx-lt #sbx-lcard .lkc-bad{color:#b91c1c}
#sbx-lcard .lkc-foot{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;border-top:2px solid var(--line,#2b3654);padding-top:16px}
#sbx-lcroad{box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:10px 0;padding:12px 14px;border-radius:12px;border:2px solid #facc15;background:var(--panel,#141c31);color:var(--ink,#e7ebf5);font:500 16px/1.4 var(--f-body,system-ui,sans-serif);text-align:left}#sbx-lcroad>span{flex:1 1 260px;min-width:0}#sbx-lcroad small{display:block;font-size:14px;color:var(--ink-2,#b3bcd3)}
#sbx-lcroad button{all:unset;box-sizing:border-box;background:#facc15;color:#1b1300;border-radius:8px;padding:10px 16px;font-weight:800;cursor:pointer}#sbx-lcroad button:disabled{opacity:.6;cursor:default}#sbx-lcroad button:focus-visible{outline:3px solid #fff;outline-offset:2px}`;
  const css = () => { if (!document.getElementById("sbx-lcard-css")) { const s = document.createElement("style"); s.id = "sbx-lcard-css"; s.textContent = CSS; document.head.appendChild(s); } };
  const press = (on, act) => ' aria-pressed="' + !!on + '" data-lkc="' + act + '"';
  const pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const team = () => { const L = clubs().map((c) => c[0]); if (!L.includes(U.team)) U.team = L.includes(cur()) ? cur() : L.find((id) => !asleep(id)) || L[0] || ""; return U.team; };
  const clubSel = (words) => { const L = clubs(), t = team(); return L.length < 2 ? "" : '<label class="lkc-row"><b>' + words + '</b><select data-lkcteam>' + L.map(([id, n]) => '<option value="' + id + '"' + (id === t ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select></label>"; };
  const grpOf = (p) => (INF.includes(p) ? ["infield", INF] : OUT.includes(p) ? ["outfield", OUT] : null);
  const wait = (t) => '<div class="lkc-box"><p>' + (U.err[t] ? "Couldn't read this club. " + esc(U.err[t]) + '</p><p><button type="button" class="lkc-alt" data-lkc="reload">Try again</button>' : t ? "Reading your men…" : "Sign in to SmallBall and your clubs show up here.") + "</p></div>";
  const nowTx = (f, by) => POS.map((p, i) => "<b>" + p + "</b> " + esc((by.get(f.pos[i]) || {}).name || "?")).join(", ");

  const VIEW = [
    () => { const L = clubs().filter((c) => !asleep(c[0])), got = L.filter((c) => PR[c[0]]).length;
      return '<div class="lkc-box lkc-hero"><div><h2>You\'re the manager.</h2><p>Answer a few questions, pick your men and sign the card. Nobody knows your clubs better than you do.</p></div><button type="button" class="lkc-go" data-lkc="step:1">Fill out my own card</button></div>' +
      '<h3>Already happy with your lineups?</h3><button type="button" class="lkc-pick"' + (got && got === L.length ? "" : " disabled") + ' data-lkc="adopt"><b>Make the lineups my clubs have now my card</b><span>' + (L.length && got < L.length ? "Reading your clubs, " + got + " of " + L.length + "…" : "Every club keeps its own men and order. When training moves someone, one press puts them back.") + "</span></button>" +
      '<h3>Or borrow a start and make it yours</h3><div class="lkc-grid">' + STARTS.map(([k, n]) => '<button type="button" class="lkc-pick"' + press(C.starter === k, "starter:" + k) + "><b>" + n + "</b><span>One rule and nothing else. The rest is up to you.</span></button>").join("") + "</div>" +
      '<p class="lkc-dim">A borrowed start says "No manager yet" on the card until you make a call of your own.</p>'; },
    () => "<h2>How do your clubs win?</h2><p>This settles it when a spot is close. You can say something different for any position next.</p>" + '<div class="lkc-grid">' + STYLE.map(([k, n, d]) => '<button type="button" class="lkc-pick"' + press(C.style === k, "style:" + k) + "><b>" + esc(n) + "</b><span>" + d + "</span></button>").join("") + "</div>",
    () => { const t = team(), prof = PR[t], head = "<h2>Who plays where?</h2>" + clubSel("Picking men for"); if (!prof || !liveOf(prof)) return head + wait(t);
      const by = new Map(prof.roster.map((p) => [String(p.player_id), p])), f = fill(C, t, prof.roster, liveOf(prof), 0), mine = C.men[t] || {}, p = U.spot, isP = p === "P", l = C.look[p] || [], hi = isP ? ["pitch"] : l.length ? l : C.style || C.starter ? [C.style || C.starter] : [];
      if (!f) return head + '<div class="lkc-box"><p>This club doesn\'t have nine men to play yet.</p></div>';
      const cols = isP ? ["pitch", "glove", "arm", "bat"] : ["bat", "glove", "arm", "legs"], sc = (m) => hi.reduce((a, k, i) => a + V[k](m) * WT[i], 0), men = [...prof.roster]; if (hi.length) men.sort((a, b) => sc(b) - sc(a));
      const g = grpOf(p), picked = POS.filter((x) => mine[x] && by.has(String(mine[x]))).length, others = Object.keys(C.men).filter((id) => id !== t && C.men[id][p]).length;
      return head + '<div class="lkc-two"><div><div class="lkc-fld"><svg viewBox="0 0 100 94" preserveAspectRatio="none" aria-hidden="true"><path d="M50 92 L-6 36 Q50 -26 106 36Z" fill="#166534"/><path d="M-6 36 Q50 -26 106 36" fill="none" stroke="#b45309" stroke-width="2.5"/><path d="M50 88 L82 56 Q50 23 18 56Z" fill="#b45309"/><path d="M50 81 L72 58 L50 36 L28 58Z" fill="#166534"/><path d="M50 88 L2 40M50 88 L98 40" stroke="#fff" stroke-width=".5"/></svg>' +
        POS.map((x, i) => '<button type="button" class="lkc-sp' + (x === p ? " lkc-on" : "") + (f.why[x] === "you" ? "" : " lkc-auto") + '" style="left:' + XY[x][0] + "%;top:" + XY[x][1] + '%" data-lkc="spot:' + x + '" aria-label="' + x + ", " + esc(by.get(f.pos[i]).name) + ", " + (f.why[x] === "you" ? "your pick" : f.why[x] === "rule" ? "by your rule" : "there now") + '"><b>' + x + "</b><span>" + esc(by.get(f.pos[i]).name) + "</span></button>").join("") + "</div>" +
        '<p class="lkc-dim" style="margin-top:8px">Tap a spot, then a man. Solid box: your pick (' + picked + " of 9). Dashed: " + (C.style || C.starter || Object.keys(C.look).length ? "by your rule, or the man who's there now." : "the man who's there now.") + (picked ? ' <button type="button" class="lkc-alt" data-lkc="unpick">Clear my picks</button>' : "") + "</p></div><div>" +
        "<h3>" + (isP ? "Your pitcher" : "What do you want at " + p + "?") + "</h3>" + (isP ? '<p class="lkc-dim" style="margin:6px 0 10px">Your men, best Pitching first.</p>' :
          '<div class="lkc-chips" style="margin:8px 0">' + ["bat", "glove", "arm", "legs"].map((k) => { const i = l.indexOf(k); return '<button type="button" class="lkc-alt"' + press(i >= 0, "look:" + k) + ">" + (i >= 0 ? i + 1 + ". " : "") + T[k] + "</button>"; }).join("") + (g && l.length ? '<button type="button" class="lkc-alt" data-lkc="same">Same for the whole ' + g[0] + "</button>" : "") + '</div><p class="lkc-dim" style="margin-bottom:8px">' + (l.length ? "Every club follows this at " + p + ". Below, your men sorted by your answer. You make the pick." : hi.length ? "Sorted by your style. Tap what matters most at this spot to change it." : "Tap what matters most to you and the men sort themselves.") + "</p>") +
        (others ? '<p class="lkc-dim" style="margin-bottom:8px">' + pl(others, "other club") + " keep" + (others === 1 ? "s" : "") + " the man you picked at " + p + '. <button type="button" class="lkc-alt" data-lkc="rulep">Use the rule there instead</button></p>' : "") +
        '<ul class="lkc-men">' + men.map((m) => { const id = String(m.player_id), at = POS[f.pos.indexOf(id)]; return '<li><button type="button"' + press(String(mine[p] || "") === id, "man:" + id) + "><span><b>" + esc(m.name) + "</b>" + (at ? " <small>at " + at + "</small>" : " <small>bench</small>") + "</span>" + cols.map((k) => '<i class="' + (hi.includes(k) ? "lkc-k" : "") + '"><small>' + SH[k] + "</small>" + Math.floor(V[k](m)) + "</i>").join("") + "</button></li>"; }).join("") + "</ul></div></div>"; },
    () => { const t = team(), prof = PR[t], head = "<h2>Who hits when?</h2>"; const f = prof && liveOf(prof) ? fill(C, t, prof.roster, liveOf(prof), 0) : null, by = f && new Map(prof.roster.map((p) => [String(p.player_id), p])), on = C.bat[t] ? "hand" : C.ord;
      return head + '<div class="lkc-two"><div class="lkc-main">' + ORD.map(([k, n, d]) => '<button type="button" class="lkc-pick"' + press(on === k, "ord:" + k) + "><b>" + n + "</b><span>" + d + "</span></button>").join("") + '<label class="lkc-opt"><input type="checkbox" data-lkcp9' + (C.p9 ? " checked" : "") + "><span>My pitcher bats ninth</span></label></div><div>" + clubSel("Order for") +
        (f ? '<ol class="lkc-bat">' + f.order.map((id, i) => { const m = by.get(id); return "<li><b>" + (i + 1) + "</b><span><b>" + esc(m.name) + '</b> <span class="lkc-dim">' + POS[f.pos.indexOf(id)] + ", bat " + Math.floor(V.bat(m)) + ", run " + Math.floor(V.legs(m)) + '</span></span><button type="button" aria-label="Move ' + esc(m.name) + ' up" data-lkc="up:' + i + '"' + (i ? "" : " disabled") + '>▲</button><button type="button" aria-label="Move ' + esc(m.name) + ' down" data-lkc="dn:' + i + '"' + (i < 8 ? "" : " disabled") + ">▼</button></li>"; }).join("") + "</ol>" : wait(t)) + "</div></div>"; },
    () => { const homes = {}; clubs().forEach(([id]) => { const h = PR[id] && PR[id].home_park_id; if (h) homes[h] = (homes[h] || 0) + 1; }); const o = (v, a, w) => '<option value="' + v + '"' + ((w || "") === v ? " selected" : "") + ">" + a + "</option>";
      return "<h2>What changes at each park?</h2><p>When you start a game you play in the other club's park, so you know where you'll be. Pick an idea for a park, make your own, or leave it on your regular card. Before you press Play on that club's page, the kit asks if you want that park's card.</p>" + '<div class="lkc-parks">' + PARKS.map(([id, n, r, h, L]) => { const v = C.parks[id], w = C.own[id] || {};
        return '<div class="lkc-park"><img loading="lazy" src="/parks/' + id + '/art.jpg" alt=""><div><h3>' + esc(n) + '</h3><p class="lkc-dim">' + r.toFixed(1) + " runs and " + h.toFixed(1) + " homers a game</p>" + (homes[id] ? "<p><b>🏠 Home of " + pl(homes[id], "club") + " of yours.</b> Your idea here is their everyday lineup.</p>" : "") +
          "<fieldset><legend><b>My card here</b></legend>" + [["", "My regular card", ""], ...L.map((x, i) => [String(i), x[0], x[1]]), ["own", "My own idea", "Say what changes here"]].map(([k, a, d]) => '<label class="lkc-opt"><input type="radio" name="lkcpk' + id + '" data-lkcpk="' + id + '" value="' + k + '"' + ((v == null ? "" : v) === k ? " checked" : "") + "><span><b>" + esc(a) + "</b>" + (d ? "<small>" + esc(d) + "</small>" : "") + "</span></label>").join("") +
          (v === "own" ? '<div class="lkc-own"><label>Name it<input type="text" maxlength="24" data-lkcown="' + id + ':nm" value="' + esc(w.nm || "") + '" placeholder="My own idea"></label>' + [["inf", "Infield"], ["out", "Outfield"], ["c", "Catcher"]].map(([k, a]) => "<label>" + a + '<select data-lkcown="' + id + ":" + k + '">' + o("", "My regular card", w[k]) + ["bat", "glove", "arm", "legs"].map((x) => o(x, T[x] + " first", w[k])).join("") + "</select></label>").join("") + '<label>Batting order<select data-lkcown="' + id + ':o">' + o("", "My regular card", w.o) + ORD.slice(1).map((x) => o(x[0], x[1], w.o)).join("") + "</select></label></div>" : "") + "</fieldset></div></div>"; }).join("") + "</div>" + '<p class="lkc-dim">Runs and homers are from Real Stats, Seasons 485 and 486, games between clubs within a star of each other. Centennial Field is Season 486 only.</p>'; },
    () => { const L = clubs(), rows = L.map(([id, n]) => { const prof = PR[id], live = prof && liveOf(prof), st = live ? status(id, prof) : "", w = live && hasCard() ? want(id, prof) : null, skip = C.skip[id] != null ? C.skip[id] : asleep(id), res = RUN.res[id], on = !skip;
        const ch = w && live ? POS.filter((_, i) => w.pos[i] !== live.pos[i]) : [], by = prof && new Map(prof.roster.map((p) => [String(p.player_id), p])), ord = w && live && w.order.some((x, i) => x !== live.order[i]), todo = on && w && (!same(w, live) || (st !== "on"));
        const tx = RUN.on && RUN.team === id ? "Saving…" : !on ? "Left alone" : U.err[id] ? "Couldn't read it" : !prof ? "Reading…" : !w ? "" : st === "on" ? "On your card" : st === "off" ? "Off your card" : st === "road" ? parkNm(C.road[id].park) + " card" : "Ready";
        const say = !on ? "Keeps the lineup it has." : !w ? "" : !ch.length && !ord ? "Already has this lineup." : (ch.length ? pl(ch.length, "spot") + (ch.length === 1 ? " changes" : " change") : "Same nine") + (ord ? ", new batting order" : "") + ".";
        return { id, on, todo, st, html: '<div class="lkc-club"><input type="checkbox" id="lkcc' + id + '" data-lkcskip="' + id + '"' + (on ? " checked" : "") + (RUN.on ? " disabled" : "") + '><label for="lkcc' + id + '"><b>' + esc(n) + "</b>" + (asleep(id) ? ' <span class="lkc-dim">retired or hidden</span>' : "") + '</label><span class="lkc-st' + (tx === "On your card" ? " lkc-good" : tx === "Off your card" ? " lkc-bad" : "") + '">' + esc(tx) + "</span>" +
          (on && w ? "<details><summary>" + say + "</summary><p>" + nowTx(w, by) + "</p><p>Batting: " + w.order.map((x, i) => i + 1 + ". " + esc((by.get(x) || {}).name || "?")).join(", ") + "</p>" + (ch.length ? "<p>Now: " + ch.map((p) => p + " " + esc((by.get(live.pos[POS.indexOf(p)]) || {}).name || "?")).join(", ") + "</p>" : "") + "</details>" : say ? '<span class="lkc-dim" style="grid-column:2/-1">' + say + "</span>" : "") + (res && res !== "ok" ? '<span class="lkc-bad">' + esc(res) + "</span>" : "") + "</div>" }; });
      const todo = rows.filter((r) => r.todo), off = todo.filter((r) => r.st === "off" && C.clubs[r.id].rev === C.rev), back = todo.length && off.length + todo.filter((r) => r.st === "road").length === todo.length, reading = L.some(([id]) => !PR[id] && !U.err[id]), signed = Object.keys(C.clubs).length, UN = undoGet(), rule = C.style || C.starter || Object.keys(C.look).length, n = todo.length;
      if (!hasCard()) return "<h2>Sign it and set your clubs</h2>" + '<div class="lkc-box"><p>Your card is blank. Make a call or two first and this is where every club gets it.</p><p><button type="button" class="lkc-go" data-lkc="step:0">Fill out my card</button></p></div>';
      return "<h2>" + (signed ? "Your clubs" : "Sign it and set your clubs") + "</h2>" + '<label class="lkc-row"><b>Name your card</b><input type="text" maxlength="24" data-lkcname value="' + esc(C.name) + '" placeholder="Glove and a prayer"></label>' +
        (back && !RUN.on ? '<div class="lkc-box"><h3>' + pl(n, "club") + (n === 1 ? " is" : " are") + " off your card</h3><p>Men moved since you set it, most likely in training. Your card hasn't changed.</p></div>" : "") +
        "<div>" + rows.map((r) => r.html).join("") + "</div>" + '<div class="lkc-row">' +
        (RUN.on ? '<b role="status">Saving to SmallBall: ' + RUN.i + " of " + RUN.n + ' done. Keep this page open.</b><button type="button" class="lkc-alt" data-lkc="stop"' + (RUN.stop ? " disabled" : "") + ">Stop after this one</button>" :
          n ? '<button type="button" class="lkc-go" data-lkc="set"' + (reading ? " disabled" : "") + ">" + (reading ? "Reading your clubs…" : back ? "Put " + (n === 1 ? "it" : "them") + " back on my card" : "Set " + (n === L.length && n > 1 ? "every club" : pl(n, "club")) + " with this card") + '</button><span class="lkc-dim">Saves ' + pl(n, "lineup") + " to SmallBall. You can undo it after.</span>" : reading ? '<span class="lkc-dim">Reading your clubs…</span>' : '<b class="lkc-good" role="status">Every club you checked is on your card.</b>') + "</div>" +
        (RUN.end && !RUN.on ? '<p role="status"><b>' + esc(RUN.end) + "</b></p>" : "") +
        (signed && !RUN.on ? '<div class="lkc-box"><p><b>This is your card from now on.</b> It stays on ' + pl(signed, "club") + " until you change it. If training moves a man, the kit tells you and you put him back with one press. A new club gets the card when you set it here.</p>" + '<div class="lkc-row">' + (rule && !n ? '<button type="button" class="lkc-alt" data-lkc="again">Pick again with today\'s skills</button>' : "") + (UN ? '<button type="button" class="lkc-alt" data-lkc="undo">Undo the last set (' + pl(Object.keys(UN.clubs).length, "club") + ")</button>" : "") + "</div></div>" : "") +
        (U.ask ? '<div class="lkc-box"><p><b>Start over with a blank card?</b> Your clubs keep the lineups they have.</p><div class="lkc-row"><button type="button" class="lkc-alt" data-lkc="wipe">Yes, start over</button><button type="button" class="lkc-alt" data-lkc="ask">Keep my card</button></div></div>' : RUN.on ? "" : '<p><button type="button" class="lkc-alt" data-lkc="ask">Start over with a blank card</button></p>'); },
  ];

  function draw(top) {
    const R = U.root; if (!R || !R.isConnected) return; const c = calls(), n = c.filter(Boolean).length, s = U.s;
    const act = document.activeElement, sel = act && R.contains(act) ? (act.dataset.lkc ? '[data-lkc="' + act.dataset.lkc + '"]' : act.dataset.lkcname != null ? "[data-lkcname]" : act.dataset.lkcown ? '[data-lkcown="' + act.dataset.lkcown + '"]' : act.dataset.lkcpk ? '[data-lkcpk="' + act.dataset.lkcpk + '"][value="' + act.value + '"]' : act.id ? "#" + act.id : act.dataset.lkcteam != null ? "[data-lkcteam]" : "") : "", caret = act && act.type === "text" ? act.selectionStart : null;
    const ml = R.querySelector(".lkc-men"), my = ml && !top ? ml.scrollTop : 0, nx = (R.querySelector(".lkc-nav") || {}).scrollLeft || 0, open = [...R.querySelectorAll("details[open]")].map((d) => d.closest(".lkc-club").querySelector("input").id);
    R.innerHTML = '<div class="lkc-top"><div><h2>🧢 Lineup card</h2><p class="lkc-dim">Your calls, on every club you own.</p></div><div class="lkc-sig"><small>' + (n ? "Manager" : "No manager yet") + "</small><b>" + (n ? esc(C.name.trim() || "Your card") : C.starter ? "Borrowed start" : "Blank card") + '</b><div class="lkc-pips">' + c.map((x) => '<i class="' + (x ? "lkc-on" : "") + '"></i>').join("") + "</div><small>" + n + " of 6 calls are yours</small></div></div>" +
      '<div class="lkc-nav" role="group" aria-label="Steps">' + STEPS.map((t, i) => '<button type="button" data-lkc="step:' + i + '"' + (i === s ? ' aria-current="step"' : "") + ">" + t + "</button>").join("") + '</div><div class="lkc-main">' + VIEW[s]() +
      (s ? '<div class="lkc-foot"><button type="button" class="lkc-alt" data-lkc="step:' + (s - 1) + '">Back</button>' + (s < 5 ? '<button type="button" class="lkc-go" data-lkc="step:' + (s + 1) + '">Next: ' + STEPS[s + 1].toLowerCase() + "</button>" : "") + "</div>" : "") + "</div>";
    const m2 = R.querySelector(".lkc-men"); if (m2) m2.scrollTop = my; const nv = R.querySelector(".lkc-nav"); nv.scrollLeft = nx; open.forEach((id) => { const d = document.getElementById(id), x = d && d.parentElement.querySelector("details"); if (x) x.open = true; });
    if (top) { const a = nv.querySelector("[aria-current]"); if (a) nv.scrollLeft = a.offsetLeft - nv.offsetLeft - 40; const y = R.getBoundingClientRect().top; if (y < 0) window.scrollTo({ top: Math.max(0, y + window.scrollY - 12) }); }
    else if (sel) { let f = null; try { f = R.querySelector(sel); } catch (_) {} if (f) { f.focus({ preventScroll: true }); if (caret != null && f.setSelectionRange) try { f.setSelectionRange(caret, caret); } catch (_) {} } }
  }
  const ACT = {
    step: (v) => { U.s = +v; U.ask = false; draw(true); return 1; },
    starter: (v) => { C.starter = C.starter === v ? "" : v; touch(); if (C.starter) return ACT.step(1); },
    style: (v) => { C.style = C.style === v ? "" : v; touch(); },
    spot: (v) => { U.spot = v; const l = U.root.querySelector(".lkc-men"); if (l) l.scrollTop = 0; },
    look: (v) => { const l = [...(C.look[U.spot] || [])], i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else l.push(v); if (l.length) C.look[U.spot] = l; else delete C.look[U.spot]; touch(); },
    same: () => { const g = grpOf(U.spot); if (g) g[1].forEach((p) => { C.look[p] = [...(C.look[U.spot] || [])]; }); touch(); },
    man: (id) => { const m = (C.men[U.team] = C.men[U.team] || {}), p = U.spot, was = POS.find((x) => String(m[x] || "") === id), old = m[p]; if (was === p) delete m[p]; else { if (was) { if (old) m[was] = old; else delete m[was]; } m[p] = id; } if (!Object.keys(m).length) delete C.men[U.team]; touch(); },
    unpick: () => { delete C.men[U.team]; touch(); },
    rulep: () => { for (const id of Object.keys(C.men)) if (id !== U.team) { delete C.men[id][U.spot]; if (!Object.keys(C.men[id]).length) delete C.men[id]; } touch(); },
    ord: (v) => { if (v === "hand") { const o = orderNow(); if (o) C.bat[U.team] = o; } else C.bat = {}; C.ord = v; touch(); },
    move: (i, d) => { const o = orderNow(); if (!o) return; [o[i], o[i + d]] = [o[i + d], o[i]]; C.bat[U.team] = o; if (!C.ord) C.ord = "hand"; touch(); },
    up: (v) => ACT.move(+v, -1), dn: (v) => ACT.move(+v, 1),
    adopt: () => { clubs().forEach(([id]) => { const f = PR[id] && !asleep(id) && liveOf(PR[id]); if (f) adopt(id, f); }); C.ord = C.ord || "hand"; put(); return ACT.step(5); },
    set: () => { const ids = clubs().map((c) => c[0]).filter((id) => !(C.skip[id] != null ? C.skip[id] : asleep(id)) && PR[id] && liveOf(PR[id]) && !(status(id, PR[id]) === "on")); setClubs(ids); return 1; },
    stop: () => { RUN.stop = true; }, undo: () => { undo(); return 1; }, again: () => { touch(); }, reload: () => { load(true); }, ask: () => { U.ask = !U.ask; },
    wipe: () => { C = blank(); C.rev = Date.now(); put(); for (const k of Object.keys(OFF)) delete OFF[k]; RUN.end = ""; RUN.res = {}; return ACT.step(0); },
  };
  const orderNow = () => { const prof = PR[team()], f = prof && fill(C, U.team, prof.roster, liveOf(prof), 0); return f ? f.order.slice() : null; };
  async function load(again) {
    if (U.load && !again) return; const me = (U.load = Date.now()), L = clubs().map((c) => c[0]), first = team(), ids = [first, ...L.filter((id) => id !== first)].filter(Boolean); U.err = {};
    const one = async () => { while (ids.length && U.load === me) { const id = ids.shift(); try { await read(id); } catch (e) { U.err[id] = String(e.message || e); } if (!RUN.on && !typing()) draw(); } };
    await Promise.all([one(), one(), one()]); if (U.load === me) U.load = 0; draw();
  }
  const typing = () => { const a = document.activeElement; return !!(U.root && a && U.root.contains(a) && (a.type === "text" || a.tagName === "SELECT")); };
  // kit.js calls this when the address is #/lineupcard (el = the kit's page box); arg "set" opens the clubs list
  function page(el, arg) {
    css(); C = cardGet(); try { kit().used("lucard"); } catch (_) {}
    if (U.s < 0 || arg === "set") U.s = arg === "set" || Object.keys(C.clubs).length ? 5 : 0;
    let R = el.querySelector("#sbx-lcard"); if (!R) { el.textContent = ""; R = document.createElement("div"); R.id = "sbx-lcard"; el.appendChild(R);
      R.addEventListener("click", (e) => { const b = e.target.closest("[data-lkc]"); if (!b || b.disabled) return; const [k, ...v] = b.dataset.lkc.split(":"); if (RUN.on && !/^(step|spot|stop)$/.test(k)) return; if (ACT[k](v.join(":")) !== 1) draw(); });
      R.addEventListener("change", (e) => { const t = e.target, d = t.dataset; if (RUN.on) return draw();
        if (d.lkcteam != null) U.team = t.value; else if (d.lkcp9 != null) { C.p9 = t.checked; touch(); } else if (d.lkcskip) { C.skip[d.lkcskip] = !t.checked; put(); }
        else if (d.lkcpk) { if (t.value === "") delete C.parks[d.lkcpk]; else C.parks[d.lkcpk] = t.value; touch(); }
        else if (d.lkcown) { const [id, k] = d.lkcown.split(":"); C.own[id] = { ...(C.own[id] || {}), [k]: t.value }; if (k === "nm") put(); else touch(); } else return; draw(); });
      R.addEventListener("input", (e) => { const t = e.target; if (t.dataset.lkcname != null) { C.name = t.value; put(); draw(); } }); }
    U.root = R; draw(true); load();
  }

  // ---------- 🏟 before a road game: the other club's park has its own card ----------
  // On another club's page, under SmallBall's matchup (never over the field). The owner presses; Play is still SmallBall's.
  const RD = { busy: false, opp: {} };
  async function road(now) {
    const m = /^#\/team\/(\d+)/.exec(location.hash || ""), me = cur(), old = document.getElementById("sbx-lcroad"), play = document.getElementById("mu-play"), mu = play && (play.closest("main > .matchup") || play.parentElement);
    if (!m || !me || !mu || m[1] === me || clubs().some((c) => c[0] === m[1]) || (!Object.keys(C.parks).length && !C.road[me])) { if (old) old.remove(); return; }
    if (RD.busy) return; RD.busy = true;
    try {
      const opp = RD.opp[m[1]] || (RD.opp[m[1]] = await kit().prof(m[1], 6e5)), prof = PR[me] && !now ? PR[me] : await read(me);
      if (!opp || !prof || !prof.mine || (/^#\/team\/(\d+)/.exec(location.hash || "") || [])[1] !== m[1] || cur() !== me) return;
      const pk = +opp.home_park_id, it = idea(C, pk), live = liveOf(prof), r = C.road[me], onRoad = r && same(live, r.form), f = it && live ? fill(C, me, prof.roster, live, pk) : null, set = f && (same(live, f) || (onRoad && r.park === pk)); let h = "";
      const mine = RUN.on && RUN.team === me, err = !RUN.on && /^(road|back)$/.test(RUN.what) && RUN.res[me] && RUN.res[me] !== "ok" ? "<small>" + esc(RUN.res[me]) + "</small>" : "";
      if (mine) h = "<span><b>Saving " + esc(nmOf(me)) + "'s lineup to SmallBall…</b><small>Wait for this before you press Play.</small></span>";
      else if (onRoad && r.park === pk) h = "<span><b>🧢 Your " + esc(parkNm(pk)) + " card is in.</b> Press Play when you're ready.<small>After the game, put your regular card back so it's there when clubs visit you.</small>" + err + '</span><button type="button" data-lcr="back">Back to my regular card</button>';
      else if (f && !set) h = "<span><b>🧢 This game is at " + esc(parkNm(pk)) + ". Your card here is " + esc(it.nm) + ".</b><small>" + esc(nmOf(me)) + ": " + (() => { const by = new Map(prof.roster.map((p) => [String(p.player_id), p])), ch = POS.filter((_, i) => f.pos[i] !== live.pos[i]); return ch.length ? ch.map((p) => p + " " + esc((by.get(f.pos[POS.indexOf(p)]) || {}).name || "?")).join(", ") : "same nine, new batting order"; })() + "</small>" + err + '</span><button type="button" data-lcr="set:' + pk + '">Set it for this game</button>';
      else if (onRoad) h = "<span><b>🧢 " + esc(nmOf(me)) + " is still on your " + esc(parkNm(r.park)) + " card.</b>" + err + '</span><button type="button" data-lcr="back">Back to my regular card</button>';
      let el = document.getElementById("sbx-lcroad"); if (!h) { if (el) el.remove(); return; }
      css(); if (!el) { el = document.createElement("div"); el.id = "sbx-lcroad"; el.setAttribute("role", "status"); el.addEventListener("click", (e) => { const b = e.target.closest("[data-lcr]"), t = cur(); if (!b || RUN.on || !t) return; b.disabled = true; const [k, v] = b.dataset.lcr.split(":"); if (k === "set") roadSet(t, +v); else roadBack(t); setTimeout(road, 50); }); }
      const after = document.getElementById("sbx-chas") || mu; if (el.previousElementSibling !== after) after.insertAdjacentElement("afterend", el);
      if (el.dataset.h !== h && !(kit().pressed && kit().pressed())) { el.dataset.h = h; el.innerHTML = h; }
    } catch (_) {} finally { RD.busy = false; }
  }
  setInterval(() => { if (!document.hidden) road(); }, 1200);

  // ---------- 🤫 one quiet line when clubs are off the card (at most once a day) ----------
  const NAG = "sbx-lcard-nag";
  async function nag() {
    const K = kit(); if (!K.lite || document.hidden || RUN.on || !/^\/?$/.test(location.pathname) || /^#\/(lineupcard|login|new)/.test(location.hash) || !(Object.keys(C.clubs).length || Object.keys(C.road).length)) return;
    let o = {}; try { o = JSON.parse(localStorage.getItem(NAG) || "{}") || {}; } catch (_) {} const day = new Date().toDateString(), save = () => { try { localStorage.setItem(NAG, JSON.stringify(o)); } catch (_) {} };
    if (o.day === day || !K.ok("lucard")) return;
    if (Date.now() - (o.look || 0) > 6 * 36e5) { o.look = Date.now(); save(); for (const id of Object.keys({ ...C.clubs, ...C.road })) { if (C.skip[id] || asleep(id)) continue; try { saw(id, await K.prof(id, 36e5)); } catch (_) {} await sleep(400); } }
    const L = offList(); if (!L.length || !K.ok("lucard")) return; const rd = L.filter((id) => OFF[id] === "road"), one = L.length === 1;
    o.day = day; save(); K.mark("lucard");
    K.lite({ k: "lucard", ms: 15000, art: '<span style="font-size:26px;line-height:1">🧢</span>', t: rd.length === L.length ? (one ? nmOf(L[0]) + " is" : L.length + " clubs are") + " still on a road card" : (one ? nmOf(L[0]) + " is" : L.length + " clubs are") + " off your lineup card", s: "One press puts " + (one ? "it" : "them") + " back.", b: "Show me", go: () => { location.hash = "#/lineupcard/set"; } });
  }
  setTimeout(nag, 25000); setInterval(nag, 10 * 6e4);
  // another tab changed the card
  addEventListener("storage", (e) => { if (e.key === KEY && !RUN.on) { C = cardGet(); if (!typing()) draw(); } });

  window.__sbxLC = { page, saw, want, commit, adopt, status, same, has: hasCard, off: offList, signed: (t) => !!cardGet().clubs[t], name: () => C.name.trim(), sync: () => { C = cardGet(); },
    _t: { fill, idea, blank, PARKS, POS, run: RUN, setClubs, undo, card: () => C, load: (c) => { C = c; }, saveOne } };
})();

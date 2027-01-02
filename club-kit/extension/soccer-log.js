// ⚽📜 The soccer Training Log (Benton, Jan 1 2027: "we need to start building skill board, gain loss factory, and I reckon learn forget").
// One page, three boards, the way baseball's Training log has them: #/log (Skill Board), #/log/gains (Gains & Loss Factory), #/log/learn (Learn & Forget).
// A club number at the end picks the club: #/log/gains/1008. SmallBall has no such page (it draws its front page there), so #view is only hidden.
//  - Gains and losses: SmallBall keeps no history of a man's skills, so the kit writes down your own men's skills when you visit (about every 3 hours,
//    and round every training) and adds up each rise and drop. Kept in this browser only: sbx-soc-log. Sums of 1/100 skill points, a month at most.
//  - Learn: SmallBall sends it with your own club (it calls it a man's gift), 20 to 79. Real numbers, not measured.
//  - Forget: NOT sent for soccer as of page v0.9.62 (baseball has it in box scores; soccer matches carry no rates). So that board shows what each man
//    really lost per day without training, and says so. If SmallBall ever sends a forget rate with the club, rates() picks it up and it shows instead.
// Numbers only: no grade, no "best at", no advice (Benton, Jan 1: "making decisions without making the decision for them").
// READ ONLY: GET /me and GET /clubs/<your own club>. Never another club's men. Soccer and baseball club numbers overlap: never touch a baseball store here.
// Off: sbx-features soclog = false, or "off": ["soclog"] in docs/soccer/flip.json. Test: scripts/soccer-log-test.mjs.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-slogon")) return; root.setAttribute("data-sbx-slogon", "");
  const SK = [["runPower", "RUN", "Running"], ["kickPower", "KIK", "Kicking"], ["aim", "AIM", "Aiming"], ["dribble", "DRB", "Dribbling"], ["drive", "DRV", "Driving"], ["intercept", "INT", "Intercepting"], ["reaction", "REA", "Reaction"], ["jumpSkill", "JMP", "Jumping"], ["catchSkill", "CAT", "Catching"]], N = SK.length;
  const KEY = "sbx-soc-log", HOUR = 36e5, DAY = 864e5, GAP = 3 * HOUR, KEEP = 32 * DAY, FINE = 3 * DAY;
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } };
  const jget = (k) => { try { const v = JSON.parse(get(k) || "null"); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; } };
  const on = () => jget("sbx-features").soclog !== false && !(jget("sbx-sport").off || []).includes("soclog");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), $ = (id) => document.getElementById(id);
  const zero = () => Array(N).fill(0), sum = (a) => a.reduce((x, y) => x + y, 0);
  let finger = matchMedia("(pointer: coarse)").matches; const touch = () => finger;   // what you last pointed with, so a laptop with a touch screen works both ways
  for (const t of ["pointerdown", "pointermove"]) addEventListener(t, (e) => { finger = e.pointerType === "touch"; }, { capture: true, passive: true });

  // ── reading ──
  async function api(p) {
    const r = await fetch(location.origin + "/soccer/api" + p, { credentials: "same-origin", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status)); return r.json();
  }
  let ME = null, meAt = 0; const CL = {}, busy = {};   // CL: what each of your clubs looked like at the last read
  async function me() { if (!ME || Date.now() - meAt > 3e5) { ME = await api("/me"); meAt = Date.now(); } return ME; }
  const clubs = () => (ME && ME.login && ME.allowed !== false && Array.isArray(ME.clubs) ? ME.clubs : []), mine = (id) => clubs().some((c) => String(c.club_id) === String(id));
  const nine = (o) => { const a = o && typeof o === "object" ? SK.map(([k]) => +o[k]) : []; return a.length && a.every((v) => v >= 1 && v <= 99) ? a.map(Math.round) : null; };
  const forgetOf = (m) => { const k = Object.keys(m).find((x) => /forget|slip|decay/i.test(x)); return k ? nine(m[k]) : null; };
  function look(id) {   // one look at one of your clubs, written down
    if (busy[id]) return busy[id];
    return (busy[id] = (async () => {
      await me(); if (!mine(id)) throw new Error("not yours");
      const d = await api("/clubs/" + Number(id)), c = d && d.club; if (!c || !Array.isArray(d.men) || !d.men.length || c.mine === false) throw new Error("shape");
      const men = d.men.map((m, i) => ({ id: String(m.man_id), name: String(m.name ?? ""), i, tp: +m.tp || 0, r: m.reps == null ? null : +m.reps, s: SK.map(([k]) => +(m.skill || {})[k] || 0), l: nine(m.gift), f: forgetOf(m) }));
      CL[id] = { at: Date.now(), c, men, away: !!(c.retired_since || Date.parse(c.holiday_until || "") > Date.now()) }; note(id); return CL[id];
    })().finally(() => { delete busy[id]; }));
  }

  // ── the record ── c[club] = { at, away, m: {man: {s, r, l}} = the last look, d: [{f, t, g, l}] = rises and drops between two looks, a: [{t, m: {man: [TP spent, 9 changes]}}] = the training sessions, n: {man: name}, i: {man: [thousandths of a day, 9 losses]} = while he did not train }
  const log = (id) => (jget(KEY).c || {})[id] || null;
  function note(id) {
    const A = jget(KEY); A.v = 1; A.c = A.c || {}; const K = CL[id], now = K.at, o = A.c[id] || { d: [], i: {} }, m = {};
    for (const x of K.men) m[x.id] = { s: x.s.map((v) => Math.round(v * 100)), r: x.r, ...(x.l ? { l: x.l } : {}) };
    if (o.m && now - o.at < 2e4) return;
    if (o.m) {
      const e = { f: o.at, t: now, g: {}, l: {} }, tr = {}; let any = false;
      for (const [k, b] of Object.entries(m)) {
        const a = o.m[k]; if (!a) continue;
        if (a.l && b.l && a.l.join() !== b.l.join()) { delete o.i[k]; continue; }   // a new man under the same number
        const dl = b.s.map((v, j) => v - a.s[j]);
        const tp = a.r != null && b.r != null ? Math.round(b.r - a.r) : 0; if (tp > 0) tr[k] = [tp, ...dl.map((v) => Math.round(v / 10) / 10)];   // his reps go up one for each TP he spends
        dl.forEach((v, j) => { if (!v) return; any = true; const M = v > 0 ? e.g : e.l; (M[k] = M[k] || {})[j] = Math.abs(v); });
        if (!o.away && !K.away && a.r != null && a.r === b.r && dl.every((v) => v <= 0)) { const q = o.i[k] || (o.i[k] = [0, ...zero()]); q[0] += Math.round((now - o.at) / DAY * 1000); dl.forEach((v, j) => { q[j + 1] -= v; }); }
      }
      if (any) o.d.push(e);
      if (Object.keys(tr).length) {   // 📋 the archive: looks in the middle of a training (right after each other, under 90 minutes) are one session. The newest 150 are kept
        const A2 = o.a || (o.a = []), p = A2[A2.length - 1]; o.n = { ...o.n, ...Object.fromEntries(K.men.map((x) => [x.id, x.name])) };
        if (p && p.t === o.at && now - o.at < 54e5) { p.t = now; for (const [k, v] of Object.entries(tr)) p.m[k] = p.m[k] ? v.map((n, j) => Math.round((n + p.m[k][j]) * 10) / 10) : v; } else A2.push({ t: now, m: tr }); o.a = A2.slice(-150);
      }
      for (const k of Object.keys(o.i)) if (!m[k]) delete o.i[k];
    } else o.since = now;
    // the last three days look by look, older ones a day at a time
    const out = []; for (const e of o.d) {
      if (e.t < now - KEEP) continue; const p = out[out.length - 1];
      if (p && e.t < now - FINE && new Date(p.t).toDateString() === new Date(e.t).toDateString()) { p.t = e.t; for (const k of ["g", "l"]) for (const [id2, q] of Object.entries(e[k])) { const z = p[k][id2] || (p[k][id2] = {}); for (const [j, v] of Object.entries(q)) z[j] = (z[j] || 0) + v; } } else out.push(e);
    }
    A.c[id] = { ...o, at: now, away: K.away, m, d: out }; for (const k of Object.keys(A.c)) if (A.c[k].at < now - 120 * DAY) delete A.c[k];
    put(KEY, JSON.stringify(A));
  }
  function range(id, days) {   // every rise and drop since the last look before the range starts
    const L = log(id) || { d: [] }, start = Date.now() - days * DAY, E = L.d.filter((e) => e.t > start), G = {}, D = {};
    for (const e of E) for (const [M, q] of [[G, e.g], [D, e.l]]) for (const [k, v] of Object.entries(q)) { const a = M[k] || (M[k] = zero()); for (const [j, n] of Object.entries(v)) a[j] += n / 100; }
    return { G, D, from: E.length ? E[0].f : 0, since: L.since || 0, any: E.length > 0 };
  }
  const idle = (id, man) => { const q = ((log(id) || {}).i || {})[man]; return q && q[0] >= 500 ? { days: q[0] / 1000, a: q.slice(1).map((v) => v / 100 / (q[0] / 1000)) } : null; };   // half a day at least
  // what 10 TP buys him now: SmallBall's own sum for its trainer (page v0.9.62): 3 TP a lesson, smaller as the skill rises, times his gift
  const TBL = [21, 17, 16, 15, 12, 11, 8, 6], ten = (v, l) => { let s = v; for (let left = 10 / 3; left > 0; left--) s = Math.min(100, s + TBL[Math.min(7, Math.max(0, Math.floor(s * 8 / 100)))] / 100 * Math.min(1, left) * (.1 + l / 100 * 5.9)); return s - v; };

  // ── the page ──
  const CSS = `html[data-sbx-slog] #view { display: none !important; }
#sbx-slog { --hb: linear-gradient(90deg, #446041, #62975d); color: var(--ink, #111); font: 14px/1.4 Arial, Helvetica, sans-serif; padding-bottom: 40px; font-variant-numeric: tabular-nums; } #sbx-slog * { box-sizing: border-box; } #sbx-slog p { margin: 0 0 8px; }
#sbx-slog a { color: inherit; font-weight: bold; } #sbx-slog button { font-family: inherit; cursor: pointer; } #sbx-slog :is(a, button, select):focus-visible { outline: 3px solid #f5b301; outline-offset: 1px; }
#sbx-slog .slo-hd { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 14px; margin: 18px 0 12px; padding: 14px 20px; border: 1px solid var(--line, #cedece); border-left: 7px solid #a3101b; border-radius: 8px; background: var(--panel, #fff); } #sbx-slog h1 { margin: 0; color: #a3101b; font: bold 27px/1.15 Arial, Helvetica, sans-serif; letter-spacing: 0; text-transform: none; } html[data-theme="dark"] #sbx-slog h1 { color: #ff8f8f; } #sbx-slog .slo-hd :is(span, select) { font: bold 14px Arial, Helvetica, sans-serif; } #sbx-slog select { min-height: 36px; max-width: 100%; padding: 6px 10px; border: 1px solid #4b7c4c; border-radius: 4px; background: var(--panel, #fff); color: var(--ink, #111); }
#sbx-slog .slo-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; } #sbx-slog .slo-q { display: inline-block; padding: 8px 13px; border: 1px solid #4b7c4c; border-radius: 4px; background: linear-gradient(#fff, #dbe6dc); color: #1a2266; font: bold 13px/16px Arial, Helvetica, sans-serif; text-decoration: none; } #sbx-slog .slo-q:hover { background: #fef9c3; } #sbx-slog .slo-q:is([aria-current], [aria-pressed="true"]) { background: linear-gradient(#62975d, #446041); color: #fff; }
#sbx-slog .slo-bx { margin: 0 0 14px; border: 1px solid #5d9a5f; border-radius: 6px 6px 0 0; background: var(--panel, #fff); } #sbx-slog .slo-bx > h2 { margin: 0; padding: 6px 10px; border: 0; background: var(--hb); color: #fff; font: bold 16px/20px Arial, Helvetica, sans-serif; letter-spacing: 0; text-transform: none; clip-path: none; max-width: none; width: auto; box-shadow: none; } #sbx-slog .slo-bx > h2::before, #sbx-slog .slo-bx > h2::after { display: none; }
#sbx-slog .slo-in { padding: 10px 12px 2px; } #sbx-slog .slo-sp { display: flex; flex-wrap: wrap; gap: 0 22px; } #sbx-slog .slo-mu { color: var(--ink-2, #444); font-size: 13px; } #sbx-slog .slo-ft { margin: 0; padding: 9px 12px; border-top: 1px solid var(--line, #cedece); color: var(--ink-2, #444); font-size: 13px; } #sbx-slog .slo-emp { padding: 24px 16px; text-align: center; }
#sbx-slog .slo-sc { overflow-x: auto; } #sbx-slog table { width: 100%; border-collapse: separate; border-spacing: 2px; } #sbx-slog th, #sbx-slog td { border: 0; text-align: center; } #sbx-slog thead th { padding: 0; background: linear-gradient(#a30c0c, #c22a2a 50%, #e54b4b); color: #fff; font: bold 12px Arial, Helvetica, sans-serif; }
#sbx-slog thead button { width: 100%; min-height: 32px; padding: 6px 2px; border: 0; background: none; color: #fff; font: inherit; white-space: nowrap; } #sbx-slog td { padding: 6px 3px; background: none; color: var(--ink, #111); font-size: 14px; } #sbx-slog .slo-nm { padding: 6px 8px; background: none; color: var(--ink, #111); font-size: 14px; font-weight: bold; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #sbx-slog .slo-nm small { color: var(--ink-2, #444); font-weight: normal; font-size: 12px; }
#sbx-slog tbody tr:hover > :is(.slo-nm, .slo-x) { background: var(--panel-2, #f3f7f3); } #sbx-slog td.slo-c { width: 7.4%; border-radius: 3px; cursor: default; } #sbx-slog td.slo-hv { color: #fff; } #sbx-slog td sup { margin-left: 2px; font-size: 12px; line-height: 1; } #sbx-slog .slo-up { color: #15803d; } #sbx-slog .slo-dn { color: #a8121f; } #sbx-slog td.slo-hv :is(.slo-up, .slo-dn) { color: #fff; }
html[data-theme="dark"] #sbx-slog .slo-up { color: #7fdc98; } html[data-theme="dark"] #sbx-slog .slo-dn { color: #fca5a5; } html[data-theme="dark"] #sbx-slog td.slo-hv :is(.slo-up, .slo-dn) { color: #fff; }
#sbx-slog tfoot :is(td, th) { border-top: 2px solid #5d9a5f; font-weight: bold; } #sbx-slog .slo-br { border-top: 2px dashed var(--line, #cedece) !important; }
#sbx-slog .slo-tl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; padding: 12px; } #sbx-slog .slo-tl div { padding: 9px 6px; border: 1px solid var(--line, #cedece); border-radius: 6px; background: var(--panel-2, #f3f7f3); text-align: center; } #sbx-slog .slo-tl b { display: block; font-size: 21px; line-height: 1.2; } #sbx-slog .slo-tl span { color: var(--ink-2, #444); font-size: 13px; }
#sbx-slog .slo-key { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; } #sbx-slog .slo-key i { width: 90px; height: 11px; border-radius: 3px; }
#sbx-slotip { all: initial; position: fixed; z-index: 2147483000; box-sizing: border-box; width: 256px; pointer-events: none; padding: 9px 11px; border: 1px solid #facc15; border-radius: 10px; background: #0f2a1a; color: #f4ebd9; box-shadow: 0 8px 24px rgba(0, 0, 0, .45); font: 14px/1.35 Arial, Helvetica, sans-serif; } #sbx-slotip * { all: unset; box-sizing: border-box; } #sbx-slotip b { display: block; margin-bottom: 4px; font-weight: bold; font-size: 15px; } #sbx-slotip p { display: block; margin-top: 4px; font-size: 13px; } #sbx-slotip p u { display: block; position: relative; height: 9px; margin-top: 2px; border-radius: 5px; background: rgba(255, 255, 255, .16); } #sbx-slotip p u i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; background: #60a5fa; }
@media (max-width: 760px) { #sbx-slog { padding-left: 6px; padding-right: 6px; } #sbx-slog .slo-hd { padding: 10px 13px; margin-top: 12px; } #sbx-slog h1 { font-size: 21px; } #sbx-slog .slo-hm { display: none; } #sbx-slog table { table-layout: fixed; border-spacing: 1px; } #sbx-slog td { padding: 6px 0; font-size: 12px; } #sbx-slog td.slo-c { width: auto; } #sbx-slog td sup { display: block; margin: 1px 0 0; } #sbx-slog .slo-nmh { width: 20%; } #sbx-slog thead th { overflow: hidden; } #sbx-slog .slo-nm { padding: 6px 2px; font-size: 12px; } #sbx-slog thead button { min-height: 40px; font-size: 12px; letter-spacing: -.4px; } #sbx-slog .slo-q { padding: 11px 12px; } #sbx-slog .slo-tl { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`;
  const TABS = { skills: ["📊", "Skill Board"], gains: ["🏭", "Gains & Loss Factory"], learn: ["🧬", "Learn & Forget"], reports: ["📋", "Training reports"] };
  const route = () => { const m = /^#\/log(?:\/(skills|gains|learn|reports))?(?:\/(\d+))?$/.exec(location.hash); return m ? { tab: m[1] || "skills", id: m[2] || "" } : null; };
  let box = null, err = "", at = "", tip = null; const sorts = {}, opt = (k, d, ok) => { const v = get("sbx-soc-log-" + k); return ok.includes(v) ? v : d; };
  const MODES = { both: "↕ Both", gain: "📈 Gains", loss: "📉 Losses" }, DAYS = { 1: "24 h", 3: "3 days", 7: "7 days", 14: "14 days", 30: "Month" };
  const mode = () => opt("mode", "both", Object.keys(MODES)), days = () => +opt("days", "7", Object.keys(DAYS)), lf = () => opt("lf", "l", ["l", "f"]);
  const last = (n) => { const w = n.trim().split(/\s+/); return w[w.length - 1]; };
  const sg = (v, d = 1) => { const r = +Math.abs(v).toFixed(d); return (r ? (v > 0 ? "+" : "−") : "") + r.toFixed(d); }, when = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const bx = (t, x) => '<section class="slo-bx"><h2>' + t + "</h2>" + x + "</section>", pick = (k, v, t, cur) => '<button type="button" class="slo-q" data-slo="' + k + ":" + v + '" aria-pressed="' + (String(v) === String(cur)) + '">' + t + "</button>";
  const shade = (rgb, x, heavy = .78) => { const a = .08 + .8 * Math.max(0, Math.min(1, x)); return { c: a > heavy ? " slo-hv" : "", s: "background:rgba(" + rgb + "," + a.toFixed(2) + ")" }; };
  const cell = (m, j, h, x) => '<td class="slo-c' + h.c + '" style="' + h.s + '" data-slom="' + esc(m.id) + ":" + j + '">' + x + "</td>";
  // one sortable table for all three boards. cols: [key, heading, tip, value(man), class]; squad order until you press a heading
  function grid(tab, men, cols, row, foot) {
    const so = sorts[tab] || {}, q = cols.find((c) => c[0] === so.k), L = men.slice();
    if (q) L.sort((a, b) => { const x = q[3](a), y = q[3](b); return x == null || y == null ? (x == null) - (y == null) : ((x < y ? -1 : x > y ? 1 : 0) * so.d || a.i - b.i); });
    return '<div class="slo-sc"><table><thead><tr>' + cols.map(([k, n, t, , c]) => '<th scope="col" class="' + (c || "") + (k === "name" ? " slo-nmh" : "") + '" aria-sort="' + (so.k === k ? (so.d > 0 ? "ascending" : "descending") : "none") + '"><button type="button" data-slosort="' + k + '" title="Sort by ' + esc(t) + '">' + n + (so.k === k ? (so.d > 0 ? "▴" : "▾") : "") + "</button></th>").join("") + "</tr></thead><tbody>" +
      L.map((m) => "<tr>" + row(m, !q && m.i === 11 ? " slo-br" : "") + "</tr>").join("") + "</tbody>" + (foot ? "<tfoot><tr>" + foot + "</tr></tfoot>" : "") + "</table></div>";
  }
  const spot = (m) => (m.i === 0 ? "Keeper" : m.i < 11 ? "Starter" : "Bench"), nameCol = ["name", "Man", "name", (m) => last(m.name).toLowerCase()];
  const nm = (m, c) => '<th scope="row" class="slo-nm' + c + '" title="' + esc(m.name) + '">' + esc(innerWidth <= 760 ? last(m.name) : m.name) + ' <small class="slo-hm">' + spot(m) + "</small></th>";
  const avg = (m) => m.i === 0 ? (m.s[7] + m.s[8]) / 2 : sum(m.s.slice(0, 7)) / 7;   // SmallBall's own stars: the keeper on Jumping and Catching, everyone else on the other seven
  const hint = () => (touch() ? "Tap" : "Point at") + " a number for more. " + (touch() ? "Tap" : "Click") + " a heading to sort.";

  function skills(K, id) {
    const R = range(id, 1), top = Math.max(50, ...K.men.flatMap((m) => m.s)), ch = (m, j) => ((R.G[m.id] || [])[j] || 0) - ((R.D[m.id] || [])[j] || 0), sup = (v) => Math.abs(v) >= .1 ? '<sup class="' + (v > 0 ? "slo-up" : "slo-dn") + '">' + sg(v) + "</sup>" : "";
    const S = K.men.slice(0, 11), mean = (f) => sum(S.map(f)) / S.length, cols = [nameCol, ["avg", "Stars", "stars", avg, "slo-hm"], ...SK.map(([k, a, n], j) => [k, a, n, (m) => m.s[j]]), ["tp", "TP", "training points left", (m) => m.tp]];
    return bx("📊 Skill Board", '<div class="slo-in"><p>' + hint() + (R.any ? ' The small number is the change since ' + esc(when(R.from)) + "." : " Changes show beside each skill once the kit has seen one.") + "</p></div>" + grid("skills", K.men, cols, (m, c) => nm(m, c) + '<td class="slo-hm slo-x' + c + '"><span class="stars" data-savg="' + avg(m).toFixed(1) + '" aria-label="' + Math.min(10, Math.ceil(avg(m) / 10)) + ' stars">' + Math.min(10, Math.ceil(avg(m) / 10)) + "★</span></td>" + m.s.map((v, j) => cell(m, j, shade("47,112,58", v / top), Math.floor(v) + sup(ch(m, j)))).join("") + '<td class="slo-x' + c + '">' + Math.floor(m.tp) + "</td>",
      '<th scope="row" class="slo-nm">Starters</th><td class="slo-hm"></td>' + SK.map((_, j) => "<td>" + Math.floor(mean((m) => m.s[j])) + sup(mean((m) => ch(m, j))) + "</td>").join("") + "<td>" + Math.floor(mean((m) => m.tp)) + "</td>") +
      '<p class="slo-ft slo-key"><span>0</span><i style="background:linear-gradient(90deg,rgba(47,112,58,.08),rgba(47,112,58,.88))"></i><span>' + Math.round(top) + "</span><span>Darker is higher, against this club's best skill. The bottom row is the average of your eleven starters.</span></p>");
  }
  // 📈 Skill per 100 TP, day by day (Benton, Jan 2, 2027: "Baseball and soccer both need Skill per TP displayed on training report and as a trend somewhere").
  // Skill gained for every 100 TP spent; drops aren't taken off. Real numbers from the kit's own looks, never an estimate; under 5 TP = no number.
  // A: the club's training sessions, oldest first: { t: when, m: { man: [TP spent, what each skill changed by] } }. The same code for both games: kit.js and soccer-log.js.
  const per100 = (g, tp) => (tp >= 5 ? g / tp * 100 : null), per1 = (v) => (v == null ? "–" : v.toFixed(1));
  // ⭐ 🚩 Benton, Jan 2: "Flag abnormally low training sessions. And star really good training sessions". Against the club's own usual at the time: the middle one
  // of the 12 sessions before it that used 50 TP or more, five at least, so an old mark never changes. Far from it = 35% off, or more where the club's sessions always swing a lot. Under 50 TP is never marked: too few points to tell.
  const arcSum = (x) => { const V = Object.values(x.m), up = (v) => v.slice(1).reduce((a, n) => a + Math.max(0, n), 0), P = V.filter((v) => v[0] > 0); return { t: x.t, n: V.length, tp: V.reduce((a, v) => a + v[0], 0), all: V.reduce((a, v) => a + up(v), 0), g: P.reduce((a, v) => a + up(v), 0) }; };   // g: only by men who spent TP (a Quick Train's skill is free)
  const arcUsual = (A, to) => { const L = []; for (let i = A.length - 1; i >= 0 && L.length < 12; i--) if (!to || A[i].t < to) { const s = arcSum(A[i]); if (s.tp >= 50) L.push(s); } return tptUsual(L); };   // A: oldest first
  const arcMark = (A, s, to) => { const U = s.tp >= 50 ? arcUsual(A, to || s.t) : null, k = tptMark(U, s.g, s.tp); return { k, say: k ? tptSay(k, U) : "" }; };
  function tptUsual(L) {
    const mid = (a) => { a = a.slice().sort((x, y) => x - y); const n = a.length >> 1; return a.length % 2 ? a[n] : (a[n - 1] + a[n]) / 2; }, R = L.map((x) => x.g / x.tp * 100); if (R.length < 5) return null;
    const m = mid(R); if (!(m > 0)) return null; const b = Math.min(.7, Math.max(.35, 3 * mid(R.map((v) => Math.abs(v - m))) / m)); return { m, lo: m * (1 - b), hi: m * (1 + b) };
  }
  const tptMark = (U, g, tp) => { const v = U && tp >= 50 ? g / tp * 100 : null; return v == null ? "" : v >= U.hi ? "⭐" : v <= U.lo ? "🚩" : ""; };
  const tptSay = (k, U) => (k === "⭐" ? "⭐ Really good" : "🚩 Unusually low") + ": your usual is " + U.m.toFixed(1) + " per 100 TP";
  function tptHtml(A, men) {
    const D = {}; for (const x of A) for (const [id, v] of Object.entries(x.m)) if (v[0] > 0) { const d = new Date(x.t).toLocaleDateString("en-CA"), M = D[d] || (D[d] = {}), q = M[id] || (M[id] = [0, 0]); q[0] += v[0]; for (const n of v.slice(1)) if (n > 0) q[1] += n; }
    const esc2 = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), t0 = new Date(), days = [];
    for (let i = 29; i >= 0; i--) { const d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - i), m = D[d.toLocaleDateString("en-CA")] || {}, a = Object.values(m).reduce((x, v) => [x[0] + v[0], x[1] + v[1]], [0, 0]); days.push({ d, m, tp: a[0], g: a[1], r: per100(a[1], a[0]) }); }
    const U = arcUsual(A); for (const x of days) Object.assign(x, arcMark(A, x, +x.d)); const seen = days.filter((x) => x.r != null), sum = (L, id) => { let tp = 0, g = 0; for (const x of L) { const v = id == null ? [x.tp, x.g] : x.m[id]; if (v) { tp += v[0]; g += v[1]; } } return { tp, g, r: per100(g, tp) }; };
    const W = days.slice(23), B = days.slice(16, 23), now = sum(W), was = sum(B), all = sum(days), nm = (d, w) => d.toLocaleDateString([], w ? { weekday: "short", month: "short", day: "numeric" } : { month: "short", day: "numeric" });
    const chg = (a, b) => { if (a == null || b == null) return "–"; const v = Math.round((a - b) * 10) / 10; return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1); };
    const what = '<p class="sbx-tpt-n">Skill gained for every 100 TP spent. Skill that slipped isn\'t taken off.</p>';
    if (seen.length < 2) return what + '<p class="sbx-tpt-n"><b>' + (seen.length ? nm(seen[0].d, 1) + ": " + per1(seen[0].r) + " per 100 TP. " : "") + "Not enough history for a trend yet.</b> It shows once the kit has seen this club train on two different days.</p>";
    const hi = Math.max(...seen.map((x) => x.r)), first = days.indexOf(seen[0]), L = days.slice(Math.min(first, 16)), end = L.map((x) => x.r != null).lastIndexOf(true), top = L.findIndex((x) => x.r === hi), few = L.length <= 14;
    const say = (x) => nm(x.d, 1) + ": " + (x.r == null ? (x.tp ? "only " + Math.round(x.tp) + " TP spent" : "no training seen") : per1(x.r) + " per 100 TP (+" + (Math.round(x.g * 10) / 10) + " skill for " + Math.round(x.tp) + " TP)" + (x.k ? ". " + x.say : ""));
    const bars = L.map((x, i) => '<span class="sbx-tpt-c" tabindex="' + (x.r == null ? -1 : 0) + '" data-tpt="' + esc2(say(x)) + '" aria-label="' + esc2(say(x)) + '" role="img">' + (x.r == null ? "" : (x.k ? "<b>" + x.k + "</b>" : (few || i === end || (i === top && Math.abs(end - top) > 3) ? "<b>" + (few ? per1(x.r) : Math.round(x.r)) + "</b>" : "")) + '<i style="height:' + Math.max(2, x.r / (hi || 1) * 84).toFixed(1) + 'px"></i>') + "</span>").join("");
    const rows = men.map(([id, n]) => ({ n, a: sum(W, id), b: sum(B, id), c: sum(days, id) })).filter((x) => x.c.r != null).sort((x, y) => (y.a.r ?? -1) - (x.a.r ?? -1) || y.c.r - x.c.r), td = (v) => "<td>" + v + "</td>";
    return what + '<div class="sbx-tpt-k"><span><b>' + per1(now.r) + "</b>last 7 days</span><span><b>" + per1(was.r) + "</b>the 7 days before</span><span><b>" + per1(all.r) + "</b>last 30 days</span></div>" +
      '<div class="sbx-tpt-g">' + bars + '</div><div class="sbx-tpt-x"><span>' + nm(L[0].d) + "</span><span>Today</span></div>" + '<p class="sbx-tpt-s" role="status">' + esc2(say(L[end])) + "</p>" + '<p class="sbx-tpt-n">' + (U ? "⭐ = a really good day, 🚩 = an unusually low one, against this club's own usual at the time (now " + U.m.toFixed(1) + "). Days under 50 TP aren't marked. Training skills that are already high always buys less." : "⭐ really good and 🚩 unusually low days are marked once the kit has five sessions of 50 TP or more to compare with.") + "</p>" +
      '<div class="sbx-tpt-w"><table class="sbx-tpt-t"><thead><tr><th scope="col">Man</th><th scope="col">Last 7 days</th><th scope="col">7 days before</th><th scope="col">Change</th><th scope="col">30 days</th></tr></thead><tbody>' + rows.map((x) => '<tr><td title="' + esc2(x.n) + '"><b>' + esc2(x.n) + "</b></td>" + td(per1(x.a.r)) + td(per1(x.b.r)) + td(chg(x.a.r, x.b.r)) + td(per1(x.c.r)) + "</tr>").join("") + "</tbody></table></div>" +
      '<p class="sbx-tpt-n">A dash means he spent under 5 TP. Skills grow slower the higher they get, so this number tends to come down as a man improves. From what the kit has seen in this browser' + (first > 0 ? ", since " + nm(seen[0].d) : "") + ".</p>";
  }
  // 📋 The training report archive (Benton, Jan 2: "simple table of each training session, reports should be exportable via CSV or something"). One line a session;
  // press it for that session's report. The spreadsheet files are made and saved here in the browser; nothing is sent anywhere. SK: [[short, name]], nm: id → name.
  let ARC = null;
  function arcHtml(A, SK, nm, club) { ARC = { A: A.slice().sort((x, y) => y.t - x.t), SK, nm, club, k: club, open: ARC && ARC.k === club ? ARC.open : 0, all: ARC && ARC.k === club ? ARC.all : false }; return '<div class="sbx-arc">' + arcBody() + "</div>"; }
  function arcBody() {
    const { A, SK, nm } = ARC, B = A.slice().reverse(), e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), f = (v) => (Math.round(v * 10) / 10).toFixed(1), up = (v) => v.slice(1).reduce((a, n) => a + Math.max(0, n), 0), when = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    if (!A.length) return '<p class="sbx-tpt-n">No sessions yet. Each time you train, the kit adds one here.</p>';
    const one = (x) => { const M = Object.entries(x.m).sort((a, b) => up(b[1]) - up(a[1])), cell = (n) => "<td>" + (Math.abs(n) >= .05 ? (n > 0 ? "+" : "−") + f(Math.abs(n)) : "") + "</td>";
      return '<tr class="sbx-arc-d"><td colspan="5"><div class="sbx-arc-w"><table class="sbx-tpt-t"><thead><tr><th scope="col">Man</th>' + SK.map(([a, n]) => '<th scope="col" title="' + e(n) + '">' + e(a) + "</th>").join("") + '<th scope="col">Total</th><th scope="col">TP</th><th scope="col">Per 100</th></tr></thead><tbody>' + M.map(([id, v]) => "<tr><td><b>" + e(nm(id)) + "</b></td>" + SK.map((_, i) => cell(v[i + 1] || 0)).join("") + "<td><b>+" + f(up(v)) + "</b></td><td>" + Math.round(v[0]) + "</td><td>" + per1(per100(up(v), v[0])) + "</td></tr>").join("") + '</tbody></table></div><button type="button" class="sbx-arc-b" data-arc="dl:' + x.t + '">⬇️ This report (CSV)</button></td></tr>'; };
    const L = ARC.all ? A : A.slice(0, 15), U = arcUsual(B);
    return '<div class="sbx-arc-h"><button type="button" class="sbx-arc-b" data-arc="dl:sessions" title="A spreadsheet file with one line for each session">⬇️ Sessions (CSV)</button><button type="button" class="sbx-arc-b" data-arc="dl:men" title="A spreadsheet file with one line for each man in each session, skill by skill">⬇️ Every man (CSV)</button></div>' +
      '<table class="sbx-tpt-t sbx-arc-t"><thead><tr><th scope="col">Session</th><th scope="col">Men</th><th scope="col">TP</th><th scope="col">Skill</th><th scope="col">Per 100 TP</th></tr></thead><tbody>' + L.map((x) => { const s = arcSum(x), v = per100(s.g, s.tp), { k, say } = arcMark(B, s), o = ARC.open === x.t;
        return '<tr class="sbx-arc-r" data-arc="open:' + x.t + '"><td><button type="button" class="sbx-arc-o" aria-expanded="' + o + '">' + (o ? "▾ " : "▸ ") + e(when(x.t)) + "</button></td><td>" + s.n + "</td><td>" + Math.round(s.tp) + "</td><td>+" + f(s.all) + "</td><td" + (k ? ' title="' + e(say) + '"' : "") + ">" + (k ? '<span role="img" aria-label="' + e(say) + '">' + k + "</span> " : "") + per1(v) + "</td></tr>" + (o ? one(x) : ""); }).join("") + "</tbody></table>" +
      (A.length > L.length ? '<button type="button" class="sbx-arc-b" data-arc="all">Show all ' + A.length + " sessions</button>" : "") + '<p class="sbx-tpt-n">Press a session for its report.' + (U ? " ⭐ = really good, 🚩 = unusually low, against your usual at the time (now " + U.m.toFixed(1) + " per 100 TP)." : "") + "</p>";
  }
  function arcCsv(which) {
    const { A, SK, nm, club } = ARC, B = A.slice().reverse(), z = (n) => String(n).padStart(2, "0"), r1 = (n) => Math.round(n * 10) / 10, men = which !== "sessions", out = [["Date", "Time", "Club"].concat(men ? ["Man"] : ["Men"], "TP spent", SK.map((x) => x[1]), "Skill gained", "Skill lost", "Skill per 100 TP", "Session")];
    const q = (v) => { let s = String(v == null ? "" : v); if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    for (const x of B) { if (men && which !== "men" && String(x.t) !== which) continue; const d = new Date(x.t), s = arcSum(x), { k } = arcMark(B, s), a = [d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()), z(d.getHours()) + ":" + z(d.getMinutes()), club], V = Object.entries(x.m), sum = (L, f) => r1(L.reduce((t, n) => t + f(n), 0)), pos = (n) => Math.max(0, n), neg = (n) => Math.max(0, -n), tail = k === "⭐" ? "Really good" : k ? "Unusually low" : "", p = (g, tp) => { const v = per100(g, tp); return v == null ? "" : r1(v); };
      if (men) for (const [id, v] of V) { const g = SK.map((_, i) => r1(v[i + 1] || 0)); out.push(a.concat(nm(id), Math.round(v[0]), g.map(pos), sum(g, pos), sum(g, neg), p(sum(g, pos), v[0]), tail)); }
      else out.push(a.concat(s.n, Math.round(s.tp), SK.map((_, i) => sum(V, ([, v]) => pos(v[i + 1] || 0))), r1(s.all), sum(V, ([, v]) => v.slice(1).reduce((t, n) => t + neg(n), 0)), p(s.g, s.tp), tail)); }
    return "\ufeff" + out.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.("[data-arc]"), w = b && b.closest(".sbx-arc"); if (!w || !ARC) return; const [k, v] = b.dataset.arc.split(":");
    if (k === "dl") { const a = document.createElement("a"), slug = ARC.club.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "club"; a.href = URL.createObjectURL(new Blob([arcCsv(v)], { type: "text/csv;charset=utf-8" })); a.download = "training-" + (v === "sessions" ? "sessions-" : v === "men" ? "men-" : "report-") + slug + "-" + new Date(+v || Date.now()).toLocaleDateString("en-CA") + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return; }
    if (k === "all") ARC.all = true; else ARC.open = ARC.open === +v ? 0 : +v; w.innerHTML = arcBody(); w.querySelector('[data-arc="open:' + v + '"] button')?.focus({ preventScroll: true });
  });
  const TPT_CSS = ".sbx-tpt-n{margin:0 0 8px;font-size:13px;opacity:.85}.sbx-tpt-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 10px}.sbx-tpt-k>span{padding:8px 6px;border-radius:8px;background:rgba(127,127,127,.12);text-align:center;font-size:13px}.sbx-tpt-k b{display:block;font-size:22px;line-height:1.2;font-variant-numeric:tabular-nums}" +
    ".sbx-tpt-g{display:flex;gap:2px;height:112px;border-bottom:1px solid rgba(127,127,127,.6)}.sbx-tpt-c{flex:1 1 0;min-width:0;max-width:60px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;outline:0;cursor:default}.sbx-tpt-c b{font-size:12px;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums}.sbx-tpt-c i{display:block;width:100%;max-width:24px;border-radius:4px 4px 0 0;background:#2563eb}html:not(.sbx-lt):not([data-theme=light]) .trd .sbx-tpt-c i,html[data-theme=dark] .sbx-tpt-c i{background:#60a5fa}.sbx-tpt-c:is(:hover,:focus){background:rgba(127,127,127,.18)}" +
    ".sbx-arc-h{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}.sbx-arc .sbx-arc-b{all:unset;box-sizing:border-box;cursor:pointer;padding:8px 13px;margin:0 0 8px;border:1px solid rgba(127,127,127,.5);border-radius:8px;font-size:13px;font-weight:700}.sbx-arc-h .sbx-arc-b{margin:0}.sbx-arc .sbx-arc-o{all:unset;cursor:pointer;font-weight:700}.sbx-arc :is(.sbx-arc-b,.sbx-arc-o):focus-visible{outline:2px solid #facc15;outline-offset:2px}.sbx-arc-r{cursor:pointer}.sbx-arc-r:hover,.sbx-arc .sbx-arc-b:hover{background:rgba(127,127,127,.15)}.sbx-arc-w{overflow-x:auto;margin:0 0 8px;max-width:calc(100vw - 52px)}.sbx-arc .sbx-tpt-t :is(th,td){padding:7px 5px}.sbx-arc .sbx-tpt-t :is(th,td):first-child{text-align:left}.sbx-arc .sbx-arc-t{margin:0 0 8px}.sbx-tpt-x{display:flex;justify-content:space-between;font-size:12px;opacity:.8;margin:3px 0 4px}.sbx-tpt-s{margin:0 0 10px;font-size:14px;font-weight:700;min-height:20px}.sbx-tpt-w{overflow-x:auto;margin:0 0 8px}.sbx-tpt-w .sbx-tpt-t :is(th,td){padding:6px 4px}.sbx-tpt-w .sbx-tpt-t :is(th,td):first-child{text-align:left;padding-left:8px;white-space:normal}#sbx-recap.lg2 .trd .sbx-tpt-t th{font-size:12px;opacity:1}#sbx-slog .sbx-tpt-t :is(th,td):first-child{text-align:left}#sbx-slog .sbx-tpt-t thead th{padding:7px 4px}#sbx-slog .sbx-arc .sbx-tpt-t{table-layout:auto}#sbx-slog .sbx-arc-w .sbx-tpt-t{min-width:600px}.sbx-arc-r td{white-space:nowrap}";
  for (const ev of ["pointerover", "focusin", "click"]) document.addEventListener(ev, (e) => { const c = e.target.closest?.("[data-tpt]"), s = c && c.parentElement.parentElement.querySelector(".sbx-tpt-s"); if (s) s.textContent = c.dataset.tpt; });
  const arcA = (id) => (log(id) || {}).a || [];
  const tpt = (K, id) => bx("📈 Skill per 100 TP", '<div class="slo-in">' + tptHtml(arcA(id), K.men.map((m) => [m.id, m.name])) + "</div>");
  function reports(K, id) {
    const N = Object.fromEntries(K.men.map((m) => [m.id, m.name])), O = (log(id) || {}).n || {};
    return bx("📋 Training reports", '<div class="slo-in"><p class="slo-mu">Every session the kit has seen for this club, kept in this browser. It looks at your men before and after training.</p>' + arcHtml(arcA(id), SK.map((x) => [x[1], x[2]]), (k) => N[k] || O[k] || "A man who left", String((clubs().find((c) => String(c.club_id) === String(id)) || {}).name || "Club " + id)) + "</div>");
  }
  function gains(K, id) {
    const md = mode(), dy = days(), R = range(id, dy), g = (m, j) => (R.G[m.id] || zero())[j], l = (m, j) => (R.D[m.id] || zero())[j], val = (m, j) => md === "gain" ? g(m, j) : md === "loss" ? -l(m, j) : g(m, j) - l(m, j), tot = (m) => sum(SK.map((_, j) => val(m, j)));
    const head = '<div class="slo-in slo-sp"><div class="slo-row" role="group" aria-label="What to show">' + Object.entries(MODES).map(([k, t]) => pick("mode", k, t, md)).join("") + '</div><div class="slo-row" role="group" aria-label="How far back">' + Object.entries(DAYS).map(([k, t]) => pick("days", k, t, dy)).join("") + "</div></div>";
    const club = (f) => SK.map((_, j) => sum(K.men.map((m) => f(m, j)))), TG = club(g), TL = club(l), sG = sum(TG), sL = sum(TL), big = (A) => A.indexOf(Math.max(...A)), T = (v, t, c) => '<div><b class="' + (c || "") + '">' + v + "</b><span>" + t + "</span></div>";
    if (!R.any) return bx("🏭 Gains &amp; Loss Factory", head + '<p class="slo-emp">' + (R.since && Date.now() - R.since > DAY ? "No skill has moved in this range." : "<b>The record starts now.</b><br>SmallBall doesn't keep a history of soccer skills, so the kit writes your men's skills down from today on: every few hours when you visit, and before and after training. Train, then come back here.") + "</p>");
    const mx = Math.max(.1, ...K.men.flatMap((m) => SK.map((_, j) => Math.abs(val(m, j))))), paint = (v) => !v ? { c: "", s: "" } : shade(v > 0 ? "15,122,51" : "179,18,29", Math.abs(v) / mx), show = (v) => Math.abs(v) < .05 ? '<span class="slo-mu">·</span>' : sg(v), totN = (v) => '<td class="slo-x"><b class="' + (v >= .05 ? "slo-up" : v <= -.05 ? "slo-dn" : "") + '">' + sg(v) + "</b></td>";
    const cols = [nameCol, ...SK.map(([k, a, n], j) => [k, a, n, (m) => val(m, j)]), ["tot", md === "both" ? "Net" : "All", "the total", tot]], C = SK.map((_, j) => sum(K.men.map((m) => val(m, j))));
    return bx("🏭 Gains &amp; Loss Factory", head + '<div class="slo-tl">' + T(sg(sG), "skill gained", "slo-up") + T(sL ? "−" + sL.toFixed(1) : "0.0", "skill lost", "slo-dn") + T(sG ? SK[big(TG)][2] : "–", "gained the most") + T(sL ? SK[big(TL)][2] : "–", "lost the most") + "</div>" +
      grid("gains", K.men, cols, (m, c) => nm(m, c) + SK.map((_, j) => cell(m, j, paint(val(m, j)), show(val(m, j)))).join("") + totN(tot(m)), '<th scope="row" class="slo-nm">Club</th>' + C.map((v) => "<td>" + show(v) + "</td>").join("") + totN(sum(C))) +
      '<p class="slo-ft">Since ' + esc(when(R.from)) + ", in skill points. From the kit's own looks at your men in this browser, every few hours when you visit and around training. A skill that rose and slipped between two looks counts as the difference." + (R.since > Date.now() - dy * DAY ? " The record for this club began " + esc(when(R.since)) + "." : "") + "</p>");
  }
  function learn(K, id) {
    const v = lf(), sent = K.men.some((m) => m.f), I = {}; for (const m of K.men) I[m.id] = idle(id, m.id);
    const val = (m, j) => v === "l" ? (m.l ? m.l[j] : null) : sent ? (m.f ? m.f[j] : null) : I[m.id] ? I[m.id].a[j] : null, rate = v === "l" || sent, all = K.men.flatMap((m) => SK.map((_, j) => val(m, j))).filter((x) => x != null), top = Math.max(.5, ...all), rgb = v === "l" ? "37,99,235" : "180,83,9";
    const head = '<div class="slo-in"><div class="slo-row" role="group" aria-label="Which rates">' + pick("lf", "l", "Learn", v) + pick("lf", "f", "Forget", v) + "</div><p>" + (v === "l" ? "How fast each man picks a skill up, 20 to 79. Higher means the same training gets him further. SmallBall calls it his gift." : sent ? "How fast each skill slips, 20 to 79. Higher means he loses it sooner." : "<b>SmallBall doesn't send soccer's forget rates.</b> So this is what each man really lost per day without training, in skill points, measured by the kit. Higher skills have more to lose, so compare men at about the same skill.") + "</p><p>" + hint() + "</p></div>";
    const cols = [nameCol, ...SK.map(([k, a, n], j) => [k, a, n, (m) => val(m, j)]), ...(rate ? [] : [["dy", "Days", "days of rest watched", (m) => I[m.id] ? I[m.id].days : null]])];
    const fmt = (x) => x == null ? '<span class="slo-mu">–</span>' : rate ? x : x < .005 ? "0" : x.toFixed(2);
    return bx("🧬 Learn &amp; Forget", head + (all.length ? grid("learn" + v, K.men, cols, (m, c) => nm(m, c) + SK.map((_, j) => { const x = val(m, j); return cell(m, j, x == null ? { c: "", s: "" } : shade(rgb, rate ? (x - 20) / 59 : x / top), fmt(x)); }).join("") + (rate ? "" : '<td class="slo-x">' + (I[m.id] ? I[m.id].days.toFixed(1) : "–") + "</td>")) :
      '<p class="slo-emp">' + (v === "l" ? "SmallBall didn't send the learn rates for this club." : "Nothing measured yet. A man shows here once the kit has seen him go half a day without training.") + "</p>") +
      '<p class="slo-ft">' + (v === "l" ? "These are SmallBall's own numbers for your men, not a guess. The middle is about 50." : sent ? "These are SmallBall's own numbers for your men." : "Days = how long the kit has watched him without training. The longer, the steadier the number. Time on holiday isn't counted.") + "</p>");
  }

  // ── the hover ── one box for every number, on all three boards
  function tipOff() { tip = null; $("sbx-slotip")?.remove(); }
  function tipOn(e) {
    const [mid, j] = e.dataset.slom.split(":"), K = CL[at], m = K && K.men.find((x) => x.id === mid); if (!m) return; tip = e;
    let t = $("sbx-slotip"); if (!t) { t = document.createElement("div"); t.id = "sbx-slotip"; t.setAttribute("role", "status"); document.body.append(t); }
    const I = idle(at, mid), v = m.s[j], R = range(at, days()), g = (R.G[mid] || [])[j] || 0, l = (R.D[mid] || [])[j] || 0, bar = (x) => '<u><i style="width:' + Math.max(0, Math.min(100, (x - 20) / 59 * 100)) + '%"></i></u>';
    t.innerHTML = "<b>" + esc(m.name) + ": " + SK[j][2] + " " + v.toFixed(1) + "</b><p>" + (m.l ? "Learn " + m.l[j] + bar(m.l[j]) + "</p><p>10 TP on it now: about +" + ten(v, m.l[j]).toFixed(1) : "Learn: not sent") + "</p><p>" + (m.f ? "Forget " + m.f[j] + bar(m.f[j]) : I ? "Lost " + I.a[j].toFixed(2) + " a day without training (" + I.days.toFixed(1) + " days watched)" : "Forget: nothing measured yet") + "</p>" + (R.any ? "<p>" + DAYS[days()] + ": " + (g >= .05 || l >= .05 ? "+" + g.toFixed(1) + " gained, −" + l.toFixed(1) + " lost" : "no change") + "</p>" : "");
    const r = e.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + "px"; t.style.top = (r.bottom + 8 + h > innerHeight ? Math.max(6, r.top - h - 8) : r.bottom + 8) + "px";
  }

  // ── on and off the page ──
  const cur = (r) => r.id || $("pickclub")?.value || (clubs()[0] ? String(clubs()[0].club_id) : "");
  function draw() {
    const r = route(); if (!r || !box) return; tipOff(); const id = at, K = CL[id], own = clubs(), C = own.find((c) => String(c.club_id) === id), tail = r.id ? "/" + r.id : "";
    const key = document.activeElement && box.contains(document.activeElement) ? ["slo", "slosort"].map((k) => document.activeElement.dataset[k] && "[data-" + k + '="' + document.activeElement.dataset[k] + '"]').find(Boolean) : "";
    box.innerHTML = '<div class="slo-hd"><h1>Training Log</h1>' + (own.length > 1 && C ? '<select data-sloclub aria-label="Club">' + own.map((c) => '<option value="' + Number(c.club_id) + '"' + (String(c.club_id) === id ? " selected" : "") + ">⚽ " + esc(c.name) + "</option>").join("") + "</select>" : "<span>" + (C ? "⚽ " + esc(C.name) : "") + "</span>") + "</div>" +
      '<nav class="slo-row" aria-label="Boards">' + Object.entries(TABS).map(([k, [i, t]]) => '<a class="slo-q" href="#/log/' + k + tail + '"' + (k === r.tab ? ' aria-current="page"' : "") + ">" + i + " " + esc(t) + "</a>").join("") + '<a class="slo-q" href="#/training">🏋️ Trainer</a>' + (C ? '<a class="slo-q" href="#/club/' + Number(id) + '">📜 Close log</a>' : "") + "</nav>" +
      (K ? { skills, gains, learn, reports }[r.tab](K, id) + (r.tab === "gains" ? tpt(K, id) : "") : '<p class="slo-emp">' + (err || "Reading your men…") + "</p>");
    if (key) box.querySelector(key)?.focus({ preventScroll: true });
  }
  async function show() {
    const r = route(), v = $("view");
    if (!r || !on() || !v) { if (box) { tipOff(); box.remove(); box = null; root.removeAttribute("data-sbx-slog"); } return; }
    if (!$("sbx-slog-css")) { const s = document.createElement("style"); s.id = "sbx-slog-css"; s.textContent = CSS + TPT_CSS; (document.head || root).append(s); }
    if (!box) { box = document.createElement("div"); box.id = "sbx-slog"; box.className = "wrap"; v.before(box); root.setAttribute("data-sbx-slog", ""); listen(box); }
    err = ""; document.querySelector('#nav [data-nav="training"]')?.classList.add("on");
    try {
      await me(); if (!route() || !box) return; const id = cur(route());
      if (!clubs().length) { err = ME && ME.login ? 'You have no soccer club yet. <a href="#/new">Start one</a>' : "Log in to SmallBall first, then come back here."; at = ""; return draw(); }
      if (!mine(id)) { err = "The Training Log is for your own clubs only."; at = ""; return draw(); }
      at = id; draw(); if (!CL[id] || Date.now() - CL[id].at > 6e4) { await look(id); if (at === id) draw(); }
    } catch (_) { if (!CL[at]) { err = "Your club can't be read right now. Try again in a minute."; draw(); } }
  }
  function listen(b) {
    b.addEventListener("click", (e) => {
      const q = e.target.closest("[data-slo]"), s = e.target.closest("[data-slosort]"), c = e.target.closest("[data-slom]");
      if (q) { const [k, v] = q.dataset.slo.split(":"); put("sbx-soc-log-" + k, v); draw(); }
      else if (s) { const k = s.dataset.slosort, r = route(), t = r.tab === "learn" ? "learn" + lf() : r.tab, o = sorts[t], f = k === "name" ? 1 : -1; sorts[t] = !o || o.k !== k ? { k, d: f } : o.d === f ? { k, d: -f } : null; draw(); }   // a third press puts the squad order back
      else if (c && touch()) { if (tip === c) tipOff(); else tipOn(c); } else tipOff();
    });
    b.addEventListener("change", (e) => { if (e.target.dataset.sloclub != null) location.hash = "#/log/" + route().tab + "/" + e.target.value; });
    b.addEventListener("mouseover", (e) => { if (touch()) return; const c = e.target.closest("[data-slom]"); if (c) { if (c !== tip) tipOn(c); } else tipOff(); }); b.addEventListener("mouseleave", tipOff);
  }
  // ── writing it down while you're about ── every club of yours every 3 hours, the one in the trainer every 10 minutes and once just after you leave it
  let was = false, tries = 0;
  async function round() {
    if (document.hidden || !on() || (tries && Date.now() < tries)) return; const tr = location.hash === "#/training";
    try { await me(); for (const c of clubs()) { const id = String(c.club_id), L = log(id), age = L && L.m ? Date.now() - L.at : 1 / 0; if (age > (tr && String($("pickclub")?.value || clubs()[0].club_id) === id ? 6e5 : GAP)) await look(id); } tries = 0; } catch (_) { tries = Date.now() + 5 * 6e4; }
  }
  function trainer() { const t = location.hash === "#/training", id = String($("pickclub")?.value || (clubs()[0] || {}).club_id || ""); if (id && t !== was && on()) setTimeout(() => { look(id).then(() => { if (box && at === id) draw(); }).catch(() => {}); }, t ? 0 : 5000); was = t; }   // leaving: give the trainer time to send the last reps
  // 📜 the button on your own club's page, beside Training, like baseball's (Benton, Jan 2 2027: "Training Log needs to be a button like baseball"). SmallBall writes #view anew each time
  function button() {
    const id = (/^#\/club\/(\d+)/.exec(location.hash) || [])[1], tr = id && on() && document.querySelector('#view .clubtop .acts > a[href="#/training"]'), b = $("sbx-slog-btn");   // Training is there on your own clubs only
    if (!tr) return b?.remove(); const h = "#/log/skills/" + id; if (b && b.previousElementSibling === tr && b.getAttribute("href") === h) return;
    b?.remove(); const a = document.createElement("a"); a.id = "sbx-slog-btn"; a.className = "btn"; a.href = h; a.textContent = "📜 Training Log"; a.title = "Skill Board, Gains & Loss Factory, Learn & Forget"; tr.after(a);
  }
  if ($("view")) new MutationObserver(button).observe($("view"), { childList: true }); button();
  addEventListener("hashchange", () => { trainer(); show(); button(); }); addEventListener("scroll", tipOff, { passive: true, capture: true }); addEventListener("keydown", (e) => { if (e.key === "Escape") tipOff(); });
  let wide = innerWidth <= 760; addEventListener("resize", () => { const w = innerWidth <= 760; if (w !== wide) { wide = w; draw(); } });
  document.addEventListener("change", (e) => { if (e.target.id === "pickclub" && route()) setTimeout(() => { const r = route(); if (r && r.id) location.hash = "#/log/" + r.tab; else show(); }, 0); });
  show(); setTimeout(() => { round().then(trainer); }, 4000); setInterval(round, 6e4);
})();

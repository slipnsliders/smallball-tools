// 🎯 Soccer SmallCast (Benton, Jan 1 2027: "Shot tracer and heat map/small cast can began to be built out too", then "Ball tail could be fine the whole
// time if that's easier than just on shots. and then a shot map is what I really meant"). On a match page: a tail behind the ball, drawn on the grass
// under the men (never over them), and a SmallCast in the scoreboard: match stats, a shot map for each club, ball time and moments.
// It reads only what the page already plays for everybody: where the ball and the men are, and who touched the ball. It asks SmallBall for nothing and
// sends nothing. Everything here stops at the clock: never show anything from later than window.soccer.time, never offer a jump while the match is live.
// A shot is worked out from the ball (read() below). The few it can't see had no kick. At full time SmallBall's own totals take over the numbers. Off: sbx-features.soccast = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocCast) return;

  /* read: a match's tape → its shots and everything else worth listing. Distances in metres, 0,0 = the centre spot. */
  function read(tape) {
    const F = tape.frames, T = tape.times, W = tape.stride, M = tape.moments, N = T.length, HX = 50, POST = 3.66;
    const starts = M.filter((m) => m.what === "start").map((m) => m.t), half = (t) => (starts.length > 1 && t >= starts[1] ? 2 : 1);
    const first = (t) => { let lo = 0, hi = N; while (lo < hi) { const q = (lo + hi) >> 1; if (T[q] < t) lo = q + 1; else hi = q; } return lo; };
    const P = (i) => [F[i * W] / 100, F[i * W + 1] / 100, F[i * W + 2] / 100];
    const ball = (t) => { const b = Math.min(N - 1, first(t)), a = Math.max(0, b - 1), p = P(a), q = P(b), k = T[b] > T[a] ? Math.max(0, Math.min(1, (t - T[a]) / (T[b] - T[a]))) : 0; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 25 ? (k < 0.5 ? p : q) : p.map((v, i) => v + (q[i] - v) * k); };
    // each club attacks away from its own keeper; they change ends at half time
    const way = [1, 2].map((h) => { const i = Math.min(N - 1, first((starts[h - 1] ?? starts[0] ?? 0) + 1500)), x = F[i * W + 4]; return x < 0 ? 1 : -1; });
    const fwd = (side, t) => way[half(t) - 1] * (side ? -1 : 1);
    const shots = [], list = [], touch = []; let lastTouch = null;
    M.forEach((m, i) => {
      const side = m.home ? 0 : 1;
      if (m.what === "kick" || m.what === "got") { if (m.man >= 0) { lastTouch = { t: m.t, side, man: m.man, what: m.what }; touch.push(lastTouch); } }
      if (m.what === "kick" && m.man > 0) {
        const d = fwd(side, m.t); let j = i + 1; while (j < M.length && (M[j].t <= m.t || M[j].what === "play")) j++;
        const n = M[j], end = n ? n.t : tape.length, a = first(m.t + 5); if (a + 1 >= N) return;
        const p = P(a), q = P(a + 1), dt = (T[a + 1] - T[a]) / 1000, vx = (q[0] - p[0]) / dt, vy = (q[1] - p[1]) / dt, v = Math.hypot(vx, vy);
        if (vx * d <= 0.1) return;
        const line = (A, B) => A[1] + ((B[1] - A[1]) / (B[0] - A[0])) * (HX * d - A[0]), y0 = line(p, q), far = ((HX * d - p[0]) / vx);
        // a hit ball (over 22 m a second) aimed near the goal, or a high ball that comes down at it
        if (!((v > 22 && Math.abs(y0) < 14) || (v <= 22 && q[2] > 1 && far < 2.7 && Math.abs(y0) < 9))) return;
        // where it crosses the line: the last two pictures of the flight are the truest
        let b = first(end) - 1, y = y0; if (b > a && Math.abs(F[b * W] - F[(b - 1) * W]) > 30 && Math.abs(P(b)[0]) < HX) y = line(P(b - 1), P(b)); else if (b <= a) { const s = ball(m.t); if (Math.abs(p[0] - s[0]) > 0.5) y = line(s, p); }
        const opp = n && n.home !== undefined && !!n.home !== !!m.home, touched = n && (n.what === "got" || n.what === "kick"); let how, on = Math.abs(y) < POST;
        if (n && n.what === "goal" && !opp) { how = "goal"; on = true; }
        else if (n && n.what === "goalkick") { how = "wide"; on = false; }
        else if (touched && opp) how = n.man === 0 ? (on ? "saved" : "wide") : "blocked";
        else if (n && n.what === "corner") how = on ? "saved" : "wide";
        else how = on ? "blocked" : "wide";
        const s = ball(m.t); shots.push({ t: m.t, end, side, man: m.man, on, how, half: half(m.t), x: s[0] * d, y: s[1] * d, gy: Math.max(-12, Math.min(12, y)) * d });
      } else if (m.what === "goal") {
        // a goal with no hit ball before it (walked or nudged in) still counts as that man's shot
        const own = lastTouch && lastTouch.side !== side, g = shots.findLast((s) => s.how === "goal" && s.end === m.t);
        if (own) list.push({ t: m.t, side, kind: "own" });
        else if (!g && m.man >= 0) { const k = touch.findLast((c) => c.side === side && c.man === m.man && m.t - c.t < 8000), at = k ? k.t : m.t - 400, d = fwd(side, at), s = ball(at), e = ball(m.t); shots.push({ t: at, end: m.t, side, man: m.man, on: true, how: "goal", half: half(m.t), x: s[0] * d, y: s[1] * d, gy: Math.max(-POST, Math.min(POST, e[1])) * d }); }
      } else if (m.what === "corner" || m.what === "offside") list.push({ t: m.t, side: m.what === "offside" ? 1 - side : side, kind: m.what });
    });
    // who has the ball: from a club's first touch to the other club's, play stopped left out
    const held = []; let who = null, from = 0, live = false; const shut = (t) => { if (who !== null && live && t > from) held.push([from, t, who]); from = t; };
    for (const m of M) { const s = m.home ? 0 : 1; if (m.what === "start") { live = true; who = null; from = m.t; } else if (m.what === "stop") { shut(m.t); live = false; who = null; } else if (m.what === "got" || m.what === "kick") { if (s !== who) { shut(m.t); who = s; } } else if (m.home !== undefined) { shut(m.t); who = null; } }
    return { shots, list, held, starts, ball, fwd, hidden: (t) => !!(F[Math.max(0, first(t) - 1) * W + 3] & 1) };
  }
  /* end read */

  const KEY = "sbx-soc-cast", O = { tail: true, cast: true, tl: "medium" }, $ = (id) => document.getElementById(id), root = document.documentElement;
  try { Object.assign(O, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (_) {} };
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.soccast !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("soccast"); } catch (_) { return true; } };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");

  // ── men's names ── the page makes two lists of eleven names (home, then away) when a match is ready. Names only; anything else goes by untouched.
  let NAMES = [[], []], pair = [];
  const from0 = Array.from;
  Array.from = function (a, ...r) {
    const o = from0.call(this, a, ...r);
    try { if (a && a.length === 11 && !Array.isArray(a) && Object.keys(a).length === 1 && typeof r[0] === "function" && o.every((v) => typeof v === "string")) { pair.push(o); if (pair.length === 2) { NAMES = pair; pair = []; } } } catch (_) {}
    return o;
  };

  // ── the match on the page ──
  let R = null, of = null;
  const now = () => { const m = $("match"), s = window.soccer; if (!m || m.hidden || !s || !$("wait")?.hidden) return null; let t; try { t = s.tape; } catch (_) {} if (!t?.frames || !t.moments) return null; if (t !== of) { of = t; sel = null; sig = ""; try { R = read(t); } catch (e) { R = null; console.warn("[Club Kit] SmallCast can't read this match:", e.message); } } return R ? s.time : null; };
  const isLive = () => { const l = $("live"); return !!l && !l.hidden; };

  // ── the tail ── pitch units (951 x 651), under the men: soccer-skins.js calls this right after the grass is painted
  const at = (x, y, z) => { const n = (385 - y) / 385; return [474 + x * 8.6508 * n, 411 - (y * 0.6157 + z * 1.5) * 9.8974 * n]; };
  // how much it shows (Benton, Jan 1 2027: "a little more faint with options on how obvious it is"): [strength, width]. Bold is how it first looked.
  const LEVEL = { faint: [0.3, 0.75], medium: [0.58, 0.85], bold: [1, 1] };
  function tail(g) {
    if (!O.tail || !wanted()) return; const t = now(); if (t === null) return;
    const shot = R.shots.findLast((s) => s.t <= t && t < s.end + 1400), hot = shot && t >= shot.t;
    const a = hot ? shot.t : t - 1100, b = hot ? Math.min(t, shot.end) : t, fade = hot && t > shot.end ? 1 - (t - shot.end) / 1400 : 1, step = hot ? 25 : 30;
    const pts = []; for (let u = b; u >= a; u -= step) { if (R.hidden(u)) break; const p = R.ball(u), l = pts[pts.length - 1]; if (l && Math.hypot(p[0] - l[3], p[1] - l[4]) > 2.2) break; pts.push([...at(p[0], p[1], Math.max(0, p[2])), (b - u) / Math.max(1, hot ? Math.max(700, b - a) : 1100), p[0], p[1]]); }
    if (pts.length < 2) return;
    const [S, TH] = LEVEL[O.tl] || LEVEL.medium;
    g.lineCap = "round"; g.lineJoin = "round";
    // dark edge first, so it reads on sand as well as on grass
    for (const [col, al, w] of [["#0b1a10", 0.28, 2.2], [hot ? "#ffd34d" : "#fff", hot ? 0.95 : 0.7, 0]]) for (let i = 1; i < pts.length; i++) {
      const k = hot ? 1 - pts[i][2] * 0.55 : 1 - pts[i][2]; if (k <= 0) break;
      g.globalAlpha = al * k * fade * S; g.strokeStyle = col; g.lineWidth = ((hot ? 4 : 3.4) * (0.35 + 0.65 * k) + w) * TH; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
    }
  }
  (window.__sbxPitchUnder ||= []).push(tail);

  // ── SmallCast in the scoreboard ── (Benton, Jan 1 2027: "tie that info into the scoreboard and leave the open space for the stadium skins art")
  // Nothing of ours stands beside the pitch. Each club's numbers and a small half pitch sit beside the score, ball time under the clock, the latest
  // moment in SmallBall's own line under it, and the shots are dots on the time slider. A press on a map opens #sbx-cast: bigger maps and the moments.
  // SmallBall's own pieces stay where they are; ours are added next to them and come off again with the switch.
  const CSS = `#match>.score.sbx-sb{grid-template-columns:minmax(0,1fr) auto auto auto minmax(0,1fr);grid-template-areas:"h ma c mb v" "sa ma p mb sv";gap:4px 16px;padding:6px 16px}
.score.sbx-sb>.side{grid-area:h}.score.sbx-sb>.side.v{grid-area:v}.score.sbx-sb>.mid{grid-area:c;justify-content:center}
.score.sbx-sb>[hidden],#ticker>.sbx-sbl[hidden],#ticker>.sbx-sbr[hidden]{display:none!important}
.sbx-sbt{display:flex;gap:6px;min-width:0}.sbx-sbt.a{grid-area:sa}.sbx-sbt.b{grid-area:sv;flex-direction:row-reverse}
.sbx-sbt>span{box-sizing:border-box;flex:0 1 60px;min-width:0;background:#050a18;border:1px solid #2c3c6c;border-radius:5px;padding:3px 0;text-align:center;font:600 12px/1 Arial,sans-serif;color:#b9c5e6;white-space:nowrap}
.sbx-sbt b{display:block;font:400 20px/1 var(--word,Arial);color:#ffd34d;margin-bottom:2px;font-variant-numeric:tabular-nums}
#match button.sbx-sbm{all:unset;box-sizing:border-box;cursor:pointer;width:136px;border:1px solid #2c3c6c;border-radius:6px;overflow:hidden;line-height:0}
#match button.sbx-sbm.a{grid-area:ma}#match button.sbx-sbm.b{grid-area:mb}
#match button.sbx-sbm:hover,#match button.sbx-sbm[aria-expanded=true]{border-color:#f5b301}
#match button.sbx-sbm:focus-visible,#match button.sbx-sbo:focus-visible,#sbx-cast button:focus-visible{outline:2px solid #f5b301;outline-offset:1px}
.sbx-sbm svg,#sbx-cast svg{display:block;width:100%;height:auto}
.sbx-sbp{grid-area:p;display:grid;grid-template-columns:36px 1fr 36px;align-items:center;gap:6px;font:700 13px/1 Arial,sans-serif;color:#fff;font-variant-numeric:tabular-nums}
.sbx-sbp b:last-child{text-align:right}.sbx-sbp>span{display:flex;gap:2px;height:7px}.sbx-sbp>span>s{display:block;border-radius:3px;min-width:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
#match button.sbx-sbo{all:unset;display:none;box-sizing:border-box;grid-area:o;cursor:pointer;text-align:center;background:#22336a;border:1px solid #40528c;border-radius:7px;color:#fff;padding:10px;font:600 14px/1 Arial,sans-serif}
#match button.sbx-sbo[aria-expanded=true]{background:#f5b301;border-color:#f5b301;color:#111}
#ticker{position:relative}
#ticker>.sbx-sbl,#ticker>.sbx-sbr{position:absolute;top:0;bottom:0;display:flex;align-items:center;max-width:35%;color:#c6d0ee;font:400 14px/1.2 Arial,sans-serif}
#ticker>.sbx-sbl{left:16px;color:#ffd34d;font-weight:700}#ticker>.sbx-sbr{right:16px}
#ticker>span>u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sbx-sbdots{position:absolute;left:8px;right:8px;top:3px;height:9px;pointer-events:none}html.sbx-pfull #match>.bar #sbx-sbdots{top:-1px}
#match #sbx-sbdots#sbx-sbdots button{all:unset;box-sizing:border-box;position:absolute;width:11px;height:11px;min-height:0!important;padding:0!important;top:-1px;margin-left:-5px;border-radius:50%;background:var(--k)!important;border:2px solid #fff!important;box-shadow:0 0 0 1px #111!important;pointer-events:auto;cursor:pointer}
#match #sbx-sbdots#sbx-sbdots button::after{content:"";position:absolute;inset:-6px -5px -3px;border-radius:50%}
#match #sbx-sbdots#sbx-sbdots button.off{background:#0b1730!important;border:3px solid var(--k)!important;box-shadow:0 0 0 1px #fff!important}#match #sbx-sbdots#sbx-sbdots button.goal{width:15px;height:15px;top:-3px;margin-left:-7px;border:3px solid #ffd34d!important}
#match #sbx-sbdots button:hover,#match #sbx-sbdots button:focus-visible{outline:2px solid #f5b301;outline-offset:1px}
#match #sbx-sbdots.live button{pointer-events:none}
#sbx-cast{box-sizing:border-box;color-scheme:dark;scrollbar-color:#f5b301 #1a2850;position:relative;z-index:3;background:#0f1a3a;color:#eef2ff;border:1px solid #2c3c6c;border-top:0;border-radius:0 0 12px 12px;padding:10px 14px;font:400 14px/1.3 Arial,sans-serif;display:grid;grid-template-columns:230px minmax(0,1fr) 230px;gap:0 16px;align-items:start}
html.sbx-pfull #match>#sbx-cast{order:4}
#sbx-cast[hidden]{display:none}#sbx-cast *{box-sizing:border-box}
#sbx-cast.over{position:absolute;left:0;right:0}
#sbx-cast svg{border-radius:6px;border:1px solid #2c3c6c}
#sbx-cast .sbx-ch{display:flex;align-items:center;gap:6px;font-weight:700;margin:0 0 5px;min-width:0}#sbx-cast .sbx-ch u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sbx-cast .sbx-ch i,#sbx-cast .sbx-cmom i{width:12px;height:12px;border-radius:50%;border:1px solid #fff;flex:none}
#sbx-cast .sbx-ch em{margin-left:auto;flex:none;font:400 14px/1.2 Arial,sans-serif;color:#c6d0ee}
#sbx-cast .sbx-ckey{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;color:#c6d0ee;font-size:13px}#sbx-cast .sbx-ckey span{display:inline-flex;align-items:center;gap:5px}#sbx-cast .sbx-ckey svg{width:17px;height:17px;border:0;border-radius:0}
#sbx-cast .sbx-cdot{cursor:pointer;outline:none}#sbx-cast .sbx-cdot:hover .sbx-chit{fill:#fff;fill-opacity:.18}#sbx-cast .sbx-cdot:focus-visible .sbx-chit{stroke:#f5b301;stroke-width:.8}
#sbx-cast .sbx-ctop{display:flex;align-items:center;gap:10px;margin:0 0 3px}#sbx-cast .sbx-csay{flex:1;min-width:0;color:#c6d0ee}#sbx-cast .sbx-csay b{color:#ffd34d}
#sbx-cast button{all:unset;box-sizing:border-box;cursor:pointer;color:#fff;background:#22336a;border:1px solid #40528c;border-radius:6px;padding:5px 9px;font:600 13px/1.2 Arial,sans-serif;flex:none}#sbx-cast button:hover{background:#30447f}
#sbx-cast .sbx-cmom{list-style:none;margin:0;padding:0;overflow:auto;max-height:104px}
#sbx-cast .sbx-cmom li{display:flex;align-items:center;gap:8px;padding:3px 4px 3px 0;border-top:1px solid #2a3c66;margin:0;min-height:34px}#sbx-cast .sbx-cmom li:first-child{border-top:0}
#sbx-cast .sbx-cmom .t{width:42px;flex:none;color:#a9b5d6;font-variant-numeric:tabular-nums}#sbx-cast .sbx-cmom .w{flex:1;min-width:0;overflow-wrap:anywhere}#sbx-cast .sbx-cmom .g{font-weight:700;color:#ffd34d}
#sbx-cast .sbx-cnone{color:#a9b5d6;margin:0}
#sbx-tailm{position:absolute;z-index:5;display:flex;gap:4px;padding:6px;background:#0f1a3a;border:1px solid #40528c;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.45)}#sbx-tailm[hidden]{display:none}
#match #sbx-tailm button{all:unset;box-sizing:border-box;cursor:pointer;color:#fff;background:#22336a;border:1px solid #40528c;border-radius:6px;padding:8px 10px;font:600 13px/1.2 Arial,sans-serif}#match #sbx-tailm button:hover{background:#30447f}
#match #sbx-tailm button[aria-checked=true]{background:#f5b301;border-color:#f5b301;color:#111}#match #sbx-tailm button:focus-visible{outline:2px solid #fff;outline-offset:1px}
#match .bar .sbx-pgrp#sbx-sc-slot{gap:3px}html.sbx-pfull.sbx-pfull #match>.bar #sbx-sc-slot button{padding:6px!important;font-size:13px}
@media (max-width:1139px){#match>.score.sbx-sb{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-areas:"h c v" "sa p sv" "o o o"}#match button.sbx-sbm{display:none}#match button.sbx-sbo{display:block}}
@media (max-width:760px){#match>.score.sbx-sb{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"c c" "p p" "h v" "sa sv" "o o";gap:8px 10px;padding:10px}.score.sbx-sb>.mid{justify-self:center}.sbx-sbt>span{flex:1}.sbx-sbt>span:nth-child(4){display:none}
#ticker.sbx-sbk{flex-wrap:wrap}#ticker>.sbx-sbl{position:static;max-width:none;flex:0 0 100%;justify-content:center;order:-1}#ticker>.sbx-sbr{display:none}
#sbx-cast{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;padding:10px}#sbx-cast .sbx-cmid{grid-column:1/-1;grid-row:2}#sbx-cast .sbx-cmom{max-height:200px}#sbx-cast button{padding:9px 11px}}`;
  const SAY = { goal: "Goal", saved: "Saved", wide: "Off target", blocked: "Blocked" };
  let box = null, sel = null, sig = "", btns = null, open = false, B = null;
  const club = (i) => $(i ? "vn" : "hn")?.textContent || (i ? "Away" : "Home");
  const kit = (i) => { const c = (($(i ? "vnc" : "hnc")?.style.background || "").match(/#[0-9a-f]{3,8}|rgba?\([^)]*\)/i) || [])[0]; return /^[#\w(), .%]+$/.test(c || "") ? c : i ? "#1d4fb8" : "#d7192d"; };
  const man = (s) => NAMES[s.side][s.man] || "No. " + (s.man + 1);
  const clock = (t) => { const s2 = R.starts[1], ms = Math.max(0, s2 !== undefined && t >= s2 ? 3e5 + t - s2 : t - R.starts[0]); return Math.floor(ms / 6e4) + ":" + String(Math.floor(ms / 1e3) % 60).padStart(2, "0"); };   // SmallBall's own goal times count this way
  const when = (s, t) => clock(s.how === "goal" && t >= s.end ? s.end : s.t);   // a goal's time is when it went in, as on SmallBall's own list
  const far = (s) => Math.round(Math.hypot(50 - s.x, s.y));
  const how = (s, t) => (t < s.end ? "On its way" : SAY[s.how]);
  const kind = (s, t) => (t < s.end ? "on" : s.how === "goal" ? "goal" : s.on ? "on" : "off");
  // one map for each club, its goal at the top, both halves of the match (Benton, Jan 1 2027: "a little clearer and more polished"). It shows the last
  // 30 m and 27 m to each side of the middle; a shot from further out sits on the edge. Quiet, dark grass so the shots stand out.
  const spot = (s) => [Math.max(-25, Math.min(25, -s.y)), Math.max(1.5, Math.min(27.5, 50 - s.x))], gate = (s) => -s.gy.toFixed(1), d1 = (v) => +v.toFixed(1);
  const HALF = `<rect x="-27" y="-4.5" width="54" height="34.5" fill="#1f5a36"/>${[0, 11, 22].map((y) => `<rect x="-27" y="${y}" width="54" height="5.5" fill="#fff" fill-opacity=".05"/>`).join("")}<rect x="-3.66" y="-2.6" width="7.32" height="2.6" fill="#fff" fill-opacity=".16"/><path d="M-1.8-2.6V0M0-2.6V0M1.8-2.6V0M-3.66-1.3H3.66" stroke="#fff" stroke-opacity=".3" stroke-width=".2"/><path d="M-27 0H27M-20.2 0V16.5H20.2V0M-9.2 0V5.5H9.2V0M-7.3 16.5a9.15 9.15 0 0 0 14.6 0" fill="none" stroke="#fff" stroke-opacity=".68" stroke-width=".4"/><circle cy="11" r=".5" fill="#fff" fill-opacity=".6"/><path d="M-3.66 0v-2.6h7.32V0" fill="none" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>`;
  // gold with a dark middle = goal, the club's color = on goal, hollow = off target
  function mark(x, y, kind, c, r) {
    if (kind === "goal") return `<circle cx="${x}" cy="${y}" r="${d1(r * 1.55)}" fill="#ffd34d" fill-opacity=".28"/><circle cx="${x}" cy="${y}" r="${d1(r * 1.15)}" fill="#ffd34d" stroke="#1a1300" stroke-width="${r * 0.14}"/><circle cx="${x}" cy="${y}" r="${d1(r * 0.42)}" fill="#1a1300"/>`;
    if (kind === "on") return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="${r * 0.3}"/>`;
    return `<circle cx="${x}" cy="${y}" r="${d1(r * 0.9)}" fill="#0f2a1c" fill-opacity=".75" stroke="#fff" stroke-width="${d1(r * 0.36)}"/>`;
  }
  // shots from nearly the same spot are nudged apart until each one can be seen
  const apart = (list, gap) => { const p = list.map(spot); for (let n = 0; n < 24; n++) { let hit = false; for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) { let x = p[b][0] - p[a][0], y = p[b][1] - p[a][1], d = Math.hypot(x, y); if (d >= gap - 0.01) continue; hit = true; if (d < 0.05) { x = Math.cos(b * 2.4); y = Math.sin(b * 2.4); d = 1; } const k = (gap - Math.min(d, gap)) / 2 / d || gap / 2; p[a][0] -= x * k; p[a][1] -= y * k; p[b][0] += x * k; p[b][1] += y * k; } for (const q of p) { q[0] = Math.max(-25, Math.min(25, q[0])); q[1] = Math.max(1.5, Math.min(27.5, q[1])); } if (!hit) break; } return p.map((q) => q.map(d1)); };
  // where a moment sits on SmallBall's time slider: it leaves out the half time break, and each half starts 2.5 seconds before its kick-off
  const along = (t) => { let all = 0, upto = 0; R.starts.forEach((s, i) => { const a = s - 2500, b = of.halves?.[i] ?? of.length; all += b - a; upto += Math.max(0, Math.min(t, b) - a); }); return (upto / all) * 100; };
  const el = (tag, cls, p = {}) => Object.assign(document.createElement(tag), { className: cls }, p);
  const put = (e, h) => { if (e.sbxH !== h) { e.sbxH = h; e.innerHTML = h; } };

  function paint(t) {
    const live = isLive(), done = t >= of.length - 50, shots = R.shots.filter((s) => s.t <= t), list = R.list.filter((s) => s.t <= t);
    const held = [0, 0]; for (const [a, b, s] of R.held) if (a < t) held[s] += Math.min(b, t) - a;
    const pc = held[0] + held[1] > 5000 ? Math.round((held[0] / (held[0] + held[1])) * 100) : null;
    const pick = shots.includes(sel) ? sel : shots[shots.length - 1], flying = shots.filter((s) => t < s.end).length;
    const k = [shots.length, flying, list.length, pc, live, done, open, sel ? sel.t : "", club(0), club(1), kit(0), kit(1), NAMES[0][1]].join("|"); if (k === sig) return; sig = k;
    const C = [kit(0), kit(1)], n = (f) => [0, 1].map((s) => shots.filter((x) => x.side === s && f(x)).length), ev = (w) => [0, 1].map((s) => list.filter((x) => x.side === s && x.kind === w).length);
    // SmallBall's own totals once the match is over (the page hides them until then)
    const off = (id) => { const b = [...($(id)?.querySelectorAll("b") || [])].map((e) => parseInt(e.textContent, 10)); return done && b.length === 2 && b.every((v) => v >= 0) ? b : null; };
    const all = off("s-shots") || n(() => true), rows = [["Shots", all], ["On goal", off("s-on") || n((s) => s.on && t >= s.end)], ["Corners", off("s-corner") || ev("corner")], ["Offside", off("s-off") || ev("offside")]], short = all[0] + all[1] - shots.length;
    const map = (side, big) => {
      const mine = shots.filter((s) => s.side === side), r = big ? 1.65 : 2.1, P = apart(mine, r * 2.35), line = (s, i) => `M${P[i][0]} ${P[i][1]}L${gate(s)} ${kind(s, t) === "off" ? -3.4 : -0.6}`, at = mine.indexOf(pick);
      const dot = (s, i) => { const [x, y] = P[i], m = mark(x, y, kind(s, t), C[side], r), ring = s === pick ? `<circle cx="${x}" cy="${y}" r="${d1(r * 1.75)}" fill="none" stroke="#ffd34d" stroke-width="${r * 0.28}"/>` : ""; return big ? `<g class="sbx-cdot" data-t="${s.t}" tabindex="0" role="button" aria-label="${esc(when(s, t) + ", " + man(s) + ", " + how(s, t))}"><title>${esc(`${man(s)}, ${when(s, t)}: ${how(s, t)}, ${far(s)} m`)}</title>${ring}${m}<circle class="sbx-chit" cx="${x}" cy="${y}" r="${r * 2}" fill="transparent"/></g>` : ring + m; };
      const order = mine.map((s, i) => [s, i]).sort((a, b) => (a[0] === pick) - (b[0] === pick) || (kind(a[0], t) === "goal") - (kind(b[0], t) === "goal"));
      return `<svg viewBox="-27 -4.5 54 34.5" ${big ? `role="group" aria-label="Where ${esc(club(side))} shot from"` : 'aria-hidden="true"'}>${HALF}${big ? `<path d="${mine.map((s, i) => (i === at ? "" : line(s, i))).join("")}" stroke="#fff" stroke-opacity=".22" stroke-width=".3"/>` : ""}${at >= 0 ? `<path d="${line(pick, at)}" stroke="#ffd34d" stroke-width="${big ? 0.55 : 0.8}" stroke-linecap="round"${t >= pick.end && pick.how === "blocked" ? ' stroke-dasharray="1.2 1.4"' : ""}/>` : ""}${order.map(([s, i]) => dot(s, i)).join("")}</svg>`;
    };
    const key = [["goal", "Goal"], ["on", "On goal"], ["off", "Off target"]].map(([k, w]) => `<span><svg viewBox="-3 -3 6 6" aria-hidden="true">${mark(0, 0, k, "#8fa2c7", 1.7)}</svg>${w}</span>`).join("");
    [0, 1].forEach((i) => {
      put(B.st[i], rows.map(([w, v]) => `<span><b>${v[i]}</b>${w}</span>`).join("")); put(B.map[i], map(i)); B.map[i].setAttribute("aria-label", `${club(i)} shot map. Open the big one`);
    });
    for (const b of [...B.map, B.more]) b.setAttribute("aria-expanded", String(open));
    B.ball.setAttribute("aria-label", "Ball time" + (pc === null ? "" : `: ${club(0)} ${pc}%, ${club(1)} ${100 - pc}%`));
    put(B.ball, `<b>${pc === null ? "" : pc + "%"}</b><span><s style="flex:${pc ?? 1};background:${pc === null ? "#22336a" : C[0]}"></s><s style="flex:${pc === null ? 1 : 100 - pc};background:${pc === null ? "#22336a" : C[1]}"></s></span><b>${pc === null ? "" : 100 - pc + "%"}</b>`);
    const mom = [...shots.map((s) => ({ t: s.t, at: when(s, t), side: s.side, goal: kind(s, t) === "goal", w: `${how(s, t)}: ${man(s)}`, d: `, ${far(s)} m`, up: t < s.end })), ...list.filter((x) => x.kind !== "offside").map((x) => ({ t: x.t, side: x.side, goal: x.kind === "own", w: x.kind === "own" ? "Own goal for " + club(x.side) : "Corner: " + club(x.side), d: "" }))].sort((a, b) => b.t - a.t);
    B.now.hidden = !mom[0]; B.was.hidden = !mom[1]; put(B.now, mom[0] ? `<u>${esc(mom[0].w)}</u>` : ""); put(B.was, mom[1] ? `<u>Before that: ${esc(mom[1].w.replace(": ", ", "))}</u>` : "");
    B.dots.classList.toggle("live", live);
    put(B.dots, shots.map((s) => { const g = kind(s, t), c = C[s.side]; return `<button type="button" class="${g}" style="left:${along(g === "goal" ? s.end : s.t).toFixed(2)}%;--k:${c}" ${live ? 'tabindex="-1" aria-hidden="true"' : `data-go="${s.t}" title="${esc(how(s, t) + ": " + man(s))}" aria-label="Watch: ${esc(how(s, t) + ", " + man(s))}"`}></button>`; }).join(""));
    if (!open) { box.replaceChildren(); return; }
    const go = (m) => (live || m.up ? "" : `<button type="button" data-go="${m.t}" aria-label="Watch ${esc(m.at || clock(m.t))} again">Watch</button>`), side = (i) => `<section><div class="sbx-ch"><i style="background:${C[i]}"></i><u>${esc(club(i))}</u><em>${all[i]} ${all[i] === 1 ? "shot" : "shots"}</em></div>${map(i, 1)}</section>`;
    const keepY = box.querySelector(".sbx-cmom")?.scrollTop || 0, focus = document.activeElement?.closest?.("#sbx-cast [data-t],#sbx-cast button"), fk = focus && (focus.dataset.go ? `[data-go="${focus.dataset.go}"]` : focus.dataset.t ? `.sbx-cdot[data-t="${focus.dataset.t}"]` : ".sbx-cx");
    box.innerHTML = `${side(0)}<section class="sbx-cmid"><div class="sbx-ctop"><div class="sbx-csay">${pick ? `<b>${esc(how(pick, t))}: ${esc(man(pick))}</b><br>${esc(when(pick, t))}, ${esc(club(pick.side))}, from ${far(pick)} m` : "No shots yet. Each one lands here as it is taken."}</div><button type="button" class="sbx-cx" aria-label="Close the big shot map">Close</button></div>
${mom.length ? `<ul class="sbx-cmom" tabindex="0" aria-label="Moments, newest first">${mom.map((m) => `<li><span class="t">${m.at || clock(m.t)}</span><i style="background:${C[m.side]}"></i><span class="w${m.goal ? " g" : ""}">${esc(m.w + m.d)}</span>${go(m)}</li>`).join("")}</ul>` : ""}${done && short > 0 ? `<p class="sbx-cnone">${short} more that SmallBall counted ${short > 1 ? "are" : "is"} not on the map.</p>` : ""}<div class="sbx-ckey">${key}</div></section>${side(1)}`;
    const u = box.querySelector(".sbx-cmom"); if (u) u.scrollTop = keepY; if (fk) box.querySelector(fk)?.focus({ preventScroll: true });
  }

  // the big map lies over the crowd behind the far touchline when it fits there. Anywhere a man could be (a small screen, follow the ball) it takes its own room instead.
  function place() {
    if (box.hidden) return; const m = $("match"), bar = m.querySelector(".bar"), f = m.querySelector(".field");
    const full = root.classList.contains("sbx-pfull"), room = f.clientHeight * (at(0, 35, 0)[1] / 651) - f.clientWidth * 0.045, h = box.offsetHeight;
    const over = full && innerWidth > 760 && h > 0 && h <= room;
    if (box.classList.contains("over") !== over) box.classList.toggle("over", over);
    if (over) { if (getComputedStyle(m).position === "static") m.style.position = "relative"; const top = bar.getBoundingClientRect().bottom - m.getBoundingClientRect().top + "px"; if (box.style.top !== top) box.style.top = top; } else box.style.top = "";
  }
  function board(m) {
    if (!B) {
      const tog = (e) => { open = !open; sel = null; sig = ""; tick(); if (open && e.detail === 0) box.querySelector(".sbx-cx")?.focus({ preventScroll: true }); };
      B = { st: ["a", "b"].map((c) => el("div", "sbx-sbt " + c)), map: ["a", "b"].map((c) => el("button", "sbx-sbm " + c, { type: "button", title: "Open the big shot map", onclick: tog })), ball: el("div", "sbx-sbp", { title: "Ball time" }), more: el("button", "sbx-sbo", { type: "button", textContent: "Shot map and moments", onclick: tog }), now: el("span", "sbx-sbl"), was: el("span", "sbx-sbr"), dots: el("div", "", { id: "sbx-sbdots" }) };
      B.ball.setAttribute("role", "img"); B.dots.addEventListener("click", pickAt);
    }
    const s = m.querySelector(".score"), k = $("ticker"), q = m.querySelector(".seek");
    if (!s || !k || !q) return false;
    if (B.more.parentNode !== s) { s.classList.add("sbx-sb"); s.append(B.st[0], B.map[0], B.ball, B.map[1], B.st[1], B.more); }
    if (B.was.parentNode !== k) { k.classList.add("sbx-sbk"); k.append(B.now, B.was); } if (B.dots.parentNode !== q) q.append(B.dots);
    return true;
  }
  function plain() { if (!B || !B.more.parentNode) return; B.more.parentNode.classList.remove("sbx-sb"); $("ticker")?.classList.remove("sbx-sbk"); for (const e of [...B.st, ...B.map, B.ball, B.more, B.now, B.was, B.dots]) e.remove(); sig = ""; }
  // the Tail button's little menu, right under it
  let tm = null;
  function menu(shut) {
    const b = btns[0], m = $("match");
    if (!tm) {
      tm = el("div", "", { id: "sbx-tailm", hidden: true }); tm.setAttribute("role", "radiogroup"); tm.setAttribute("aria-label", "Ball tail");
      for (const [v, n] of [["", "Off"], ["faint", "Faint"], ["medium", "Medium"], ["bold", "Bold"]]) { const x = el("button", "", { type: "button", textContent: n }); x.v = v; x.setAttribute("role", "radio"); x.onclick = () => { O.tail = !!v; if (v) O.tl = v; keep(); tick(); dress(); }; tm.append(x); }
      document.addEventListener("pointerdown", (e) => { if (!tm.hidden && !tm.contains(e.target) && e.target !== btns[0]) menu(true); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !tm.hidden) { menu(true); btns[0].focus({ preventScroll: true }); } });
      addEventListener("resize", () => menu(true)); addEventListener("hashchange", () => menu(true));
    }
    const dress = () => { for (const x of tm.children) x.setAttribute("aria-checked", String(x.v === (O.tail ? (LEVEL[O.tl] ? O.tl : "medium") : ""))); };
    const up = !shut && tm.hidden; if (tm.parentNode !== m) m.append(tm); tm.hidden = !up; b.setAttribute("aria-expanded", String(up)); if (!up) return;
    if (getComputedStyle(m).position === "static") m.style.position = "relative";
    dress(); const r = b.getBoundingClientRect(), o = m.getBoundingClientRect(); tm.style.top = r.bottom - o.top + 5 + "px"; tm.style.left = Math.max(0, Math.min(r.left - o.left, o.width - tm.offsetWidth)) + "px";
  }
  const pickAt = (e) => { const g = e.target.closest("[data-go]"), d = e.target.closest(".sbx-cdot"); if (e.target.closest(".sbx-cx")) { const back = e.detail === 0; open = false; sig = ""; tick(); if (back) (B.more.offsetParent ? B.more : B.map[0]).focus({ preventScroll: true }); } else if (g && !isLive()) { const to = +g.dataset.go - 2500; window.soccer.go(Math.max(R.starts[0] - 2500, to)); if ($("play").textContent !== "Pause") $("play").click(); sel = null; tick(); } else if (d) { sel = R.shots.find((s) => s.t === +d.dataset.t) || null; sig = ""; tick(); } };
  function tick() {
    const m = $("match"); if (!m) return;
    const use = wanted(), t = use ? now() : null, bar = m.querySelector(".bar");
    if (!$("sbx-cast-css")) { const s = document.createElement("style"); s.id = "sbx-cast-css"; s.textContent = CSS; document.head.append(s); }
    if (!btns) {
      btns = [["tail", "Tail", "The tail behind the ball: off, faint, medium or bold"], ["cast", "SmallCast", "Stats and shot maps in the scoreboard"]].map(([k, n, tip]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.title = tip; b.onclick = k === "tail" ? () => menu() : () => { O[k] = !O[k]; keep(); tick(); }; b.k = k; return b; });
      btns[0].setAttribute("aria-haspopup", "true"); btns[0].setAttribute("aria-expanded", "false");
    }
    const home = $("sbx-sc-slot") || bar; if (home && use && btns[0].parentNode !== home) home.append(...btns); if (!use) btns.forEach((b) => b.remove());
    for (const b of btns) { const p = String(!!O[b.k]); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); }
    if (!box) {
      box = document.createElement("div"); box.id = "sbx-cast"; box.hidden = true;
      box.addEventListener("click", pickAt); box.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".sbx-cdot")) { e.preventDefault(); pickAt(e); } });
    }
    const f = m.querySelector(".field"); if (f.previousElementSibling !== box) f.before(box);   // right under the scoreboard (in full page: under the buttons)
    const show = t !== null && O.cast && board(m); if (!show) plain();
    const up = !!show && open; if (box.hidden === up) box.hidden = !up;
    if (show) { paint(t); place(); }
  }
  window.__sbxSocCast = { get on() { return O; }, get shots() { const t = now(); return t === null ? [] : R.shots.filter((s) => s.t <= t); } };
  // for the soccer booth (soccer-booth.js): the match so far and nothing later than the clock. A shot counts once it has landed, a half once it has ended.
  window.__sbxSocCast.seen = () => {
    const t = now(); if (t === null) return null; const held = [0, 0]; let holder = null, won = 0, last = null;
    for (const [a, b, s] of R.held) { if (a > t) break; held[s] += Math.min(b, t) - a; holder = b >= t ? s : null; if (s !== last) { won = a; last = s; } }
    return { id: of, t, kick: R.starts[0], starts: R.starts.filter((s) => s <= t), ends: R.starts.filter((s, i) => t >= (of.halves?.[i] ?? of.length) - 60).length, shots: R.shots.filter((s) => s.end <= t), list: R.list.filter((x) => x.t <= t), held, holder, won, ball: (u) => (u <= t ? R.ball(u) : null), way: (side) => R.fwd(side, t) };
  };
  const start = () => { tick(); setInterval(() => { if (!document.hidden) tick(); }, 250); addEventListener("resize", tick); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();

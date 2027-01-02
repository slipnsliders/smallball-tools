// 📖 Soccer station walk-through (Benton, Jan 2 2027: "On first open for ST+ and DT+ would be good"). Shows by itself once for each trainer, then only from its button.
//  - It sits over the Trainer's Assistant panel (on phones, the strip above the field), never over the field, the men or the Send buttons of a phone. Picking a man closes it. In the Deluxe Trainer the kit's own zoom
//    shows the station a step is about; in the ST++ an outline is drawn round it. Nothing is trained, sent or moved.
//  - Names, skills and how many men fit are read live from the trainers (soccer-drills.js, soccer-st.js). Only the one line on what a man does there is written here (SAY).
//    Facts only: what a station is, never what to train.
//  - Grumpy Mode and the mute list count (kind "socwalk" in kit.js). Seen: sbx-socwalk {st, dt}. Switch: socguide.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocGuide) return;
  const $ = (id) => document.getElementById(id), R = document.documentElement, SEEN = "sbx-socwalk", ID = "sbx-socwalk";
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (_) { return {}; } };
  const off = (k) => read("sbx-features")[k] === false || (read("sbx-sport").off || []).includes(k);
  const quiet = () => read("sbx-features").grumpy === true || (read("sbx-pops").mute || []).includes("socwalk");
  const NAMES = { runPower: "Running", kickPower: "Kicking", aim: "Aiming", dribble: "Dribbling", drive: "Driving", intercept: "Intercepting", reaction: "Reaction", jumpSkill: "Jumping", catchSkill: "Catching" };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // what a man does there. ST++ stations go by name, the Deluxe Trainer's by SmallBall's own id
  const SAY = {
    st: { "Shooting line": "One man shoots until he's out of TP or maxed, then rests, and the next man steps up. No keeper needed.", Goal: "He stands in the orange Keeper box and saves what the shooting line sends him, so he needs a shooter.", Keeper: "He stands in the orange Keeper box and saves what the shooting line sends him, so he needs a shooter.",
      "Dribble box": "The man with the ball keeps it moving inside the box while the others try to win it.", "Passing circle": "The men pass the ball around the ring and cut off passes.", "1-on-1": "One man keeps the ball and another tries to take it. They swap jobs, and a third man waits his turn." },
    dt: { goal: "He saves what the men at Shots send him, so he needs a shooter.", shot: "The men take turns shooting at the goal.", play: "The men stand around the circle, pass the ball and cut off passes.", drive: "Men carry the ball along the lane. With more men there, the others try to win it.",
      dribble1: "He weaves the ball through the cones. There are two lines, one on each side of the passing circle.", wall: "He kicks the ball against the wall and plays it again when it comes back.", kick: "He kicks as far as he can, and the distance shows on the field.", catch: "The cannon fires balls and the men run to cut them out.", react: "Fast footwork at the little ladder.", run: "He runs laps around the whole field, and every lap is timed." } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  // which trainer is open and ready: "st", "dt" or ""
  function open() {
    const t = T(), pg = $("training"), a = window.__sbxSocSt; if (!a || !t?.club?.men?.length || !t.field || t.field.ready === false || !pg || pg.hidden || !$("sst-top") || !R.classList.contains("sbx-sst")) return "";
    if (R.classList.contains("sst-dt")) return "dt"; const d = window.__sbxSocDrills; return !off("socdrills") && d?.picking && !a.arming ? "st" : "";
  }
  const clubOf = () => T().club.name + "|" + T().club.men[0]?.name;
  function steps(m) {
    const tap = Math.min(innerWidth, screen.width || innerWidth) < 1000 ? "Tap" : "Click", zs = (m === "dt" ? window.__sbxSocSt.dt : window.__sbxSocDrills).slots(), two = m === "dt" && zs.some((z) => z.v === "dribble2");
    const mid = zs.filter((z) => z.v !== "dribble2").map((z) => ({ v: z.v, h: z.icon + " " + (two && z.v === "dribble1" ? "Cones" : z.name), p: SAY[m][m === "dt" ? z.v : z.name] || "", c: z.col, skills: z.reps.map((k) => NAMES[k] || k), room: z.max === 1 ? (two && z.v === "dribble1" ? "1 man at each line" : "Room for 1 man") : z.max > 5 ? "Room for as many as you like" : `Room for ${z.max} men` }));
    return [{ h: m === "dt" ? "⭐ The Deluxe Trainer" : "🎯 The ST++", p: `${tap} a man, then ${tap.toLowerCase()} the station you want him at. Training uses his TP, and Rest brings it back.` }, ...mid,
      { h: "👟 Boots Off", p: m === "dt" ? "Men earn Running and Reaction as they move, and that uses TP. Boots Off stops those two, except at stations made for them. It starts off here." : "Men can earn Running and Reaction as they move, and that uses TP. Boots Off stops those two, except in the Dribble box. It starts on here." }];
  }

  let G = null, tried = "";   // G = the walk-through that is up: trainer, club, steps, which one
  const mark = (m) => { const s = read(SEEN); if (s[m]) return; s[m] = Date.now(); try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch (_) {} };
  function start(m) { stop(); css(); try { T().ground.selected = -1; } catch (_) {} G = { m, club: clubOf(), s: steps(m), n: 0 }; mark(m); show(); }
  function stop() { if (!G) return; const dt = G.m === "dt"; G = null; $(ID)?.remove(); $(ID + "-o")?.remove(); if (dt) zoom(""); }
  // the kit's own Deluxe Trainer zoom. The track runs round everything, so that one is the whole field
  function zoom(v) { const c = window.__sbxSocSt?.cam; if (!c) return; c.at = c.on && v && v !== "run" ? v : ""; c.box = null; window.__sbxSocSt.draw(); }
  function show() {
    const s = G.s[G.n], end = G.n === G.s.length - 1; let e = $(ID); if (!e) { e = document.createElement("div"); e.id = ID; e.setAttribute("role", "region"); e.setAttribute("aria-label", "Station walk-through"); $("training").append(e); }
    const had = e.contains(document.activeElement) && document.activeElement.dataset.g;
    e.innerHTML = `<div class="sgd-t"><span>${G.n + 1} of ${G.s.length}</span><button data-g="x">Skip ✕</button></div><div class="sgd-b" aria-live="polite"><h3 style="--c:${s.c || "#ffd34d"}">${esc(s.h)}</h3><p>${esc(s.p)}</p>${s.skills?.length ? `<p class="sgd-k"><small>Trains</small>${s.skills.map((k) => `<em>${esc(k)}</em>`).join("")}</p><p class="sgd-r">${esc(s.room)}</p>` : ""}${quietLink()}</div><div class="sgd-n"><button data-g="b"${G.n ? "" : " disabled"}>‹ Back</button><button class="sgd-go" data-g="n">${end ? "Done" : G.n ? "Next ›" : "Show me ›"}</button></div>`;
    if (G.m === "dt") zoom(s.v || ""); place(); if (had) e.querySelector(`[data-g="${had}"]:not([disabled])`)?.focus();
  }
  const quietLink = () => G.n ? "" : `<button class="sgd-q" data-g="q">🔕 Don't show me walk-throughs here</button>`;
  // over the panel. On a phone: the strip above the field (the top of the right side when the phone lies on its side)
  function place() {
    const e = $(ID); if (!e) return; const p = $("sst-top")?.getBoundingClientRect(), c = T().ground.canvas.getBoundingClientRect(); if (!p) return; let x = p.left, y = p.top, w = p.width, h = Math.min(p.height, innerHeight - p.top - 6);
    // the men, the Send buttons and the controls stay free (Jan 2: it lay over them, so "Send to" looked broken)
    if (R.classList.contains("sst-ph")) { x = 0; w = innerWidth; y = 0; h = p.bottom; if (c.right < innerWidth * .75) { x = c.right + 2; w = innerWidth - x; const z = $("sst-cam")?.getBoundingClientRect(); if (z?.height && Math.abs(z.top - h) < 4) h = z.bottom; } }   // on its side there is little room: the zoom row too, this does the zooming
    const k = [x, y, w, h].map(Math.round).join(); if (e._k !== k) { e._k = k; e.classList.toggle("sgd-s", h < 260); e.classList.toggle("sgd-xs", h < 156); e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; } ring(c);
  }
  // the outline round an ST++ station, found by asking the trainer which station each bit of grass belongs to
  const boxes = {};
  function area(v) { if (boxes[v]) return boxes[v]; const u = window.__sbxSocDrills.under, o = []; for (let x = -52; x <= 20; x++) for (let y = -36; y <= 40; y++) if (u(x, y) === v) o.push([x, y]); return o.length ? boxes[v] = o : null; }
  function ring(c) {
    const s = G.s[G.n], a = G.m === "st" && s.v ? area(s.v) : null; let o = $(ID + "-o"); if (!a) return void o?.remove();
    const g = T().ground; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of a) { const [u, w] = g.client(x, y); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, w); y1 = Math.max(y1, w); }
    if (!o) { o = document.createElement("div"); o.id = ID + "-o"; o.setAttribute("aria-hidden", "true"); $("training").append(o); } x0 = Math.max(x0 - 6, c.left); y0 = Math.max(y0 - 6, c.top);
    o.style.cssText = `left:${x0}px;top:${y0}px;width:${Math.min(x1 + 6, c.right) - x0}px;height:${Math.min(y1 + 6, c.bottom) - y0}px;--c:${s.c}`;
  }
  document.addEventListener("click", (e) => {
    const again = e.target.closest?.("[data-sgd-open]"); if (again) { const m = open(); if (m) start(m); return; }
    const b = e.target.closest?.(`#${ID} [data-g]`); if (!b || !G) return; const a = b.dataset.g;
    if (a === "q") { const p = read("sbx-pops"); p.mute = [...new Set([...(Array.isArray(p.mute) ? p.mute : []), "socwalk"])]; try { localStorage.setItem("sbx-pops", JSON.stringify(p)); } catch (_) {} return stop(); }
    if (a === "x" || (a === "n" && G.n === G.s.length - 1)) return stop(); G.n = Math.max(0, G.n + (a === "b" ? -1 : 1)); show();
  });
  document.addEventListener("keydown", (e) => { if (!G || !$(ID)?.contains(document.activeElement)) return; if (e.key === "Escape") { e.stopPropagation(); stop(); } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") $(ID).querySelector(`[data-g="${e.key === "ArrowRight" ? "n" : "b"}"]:not([disabled])`)?.click(); }, true);

  // the button that brings it back, on the Stations tab. The panel is redrawn often, so it is put back each time
  function button() { const g = document.querySelector("#sst-top .gd"); if (!g || g.querySelector("[data-sgd-open]")) return; const b = document.createElement("button"); b.className = "sgd-open"; b.dataset.sgdOpen = ""; b.textContent = "📖 Walk me through the stations"; const h = [...g.children].filter((x) => x.tagName === "H5").pop(); h ? h.before(b) : g.append(b); }
  function tick() {
    if (off("socguide")) { stop(); document.querySelectorAll("[data-sgd-open]").forEach((b) => b.remove()); return; }
    const m = open(); if (!m) { stop(); tried = ""; return; } css(); button();
    if (G) { if (G.m !== m || G.club !== clubOf() || T().ground.selected >= 0) stop(); else place(); return; }
    // a moment after the trainer opens, so the men are on their rest spots first
    if (tried.split("@")[0] !== m) { tried = m + "@" + Date.now(); return; } if (Date.now() - +tried.split("@")[1] < 1500) return;
    if (read(SEEN)[m] || quiet() || $("clipboard")?.getClientRects().length || $("dtauto")?.getAttribute("aria-pressed") === "true") return; start(m);
  }
  function css() {
    if ($("sgd-css")) return; const s = document.createElement("style"); s.id = "sgd-css"; s.textContent = `
#${ID}{position:fixed;z-index:60;box-sizing:border-box;display:flex;flex-direction:column;padding:12px 14px;border:2px solid #f5b301;border-radius:12px;background:#0b1220;color:#ede6d3;font:600 16px/1.4 Inter,system-ui,sans-serif;text-align:left}
#${ID} *{box-sizing:border-box}#${ID} button,.sgd-open{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;text-align:center}#${ID} button:focus-visible,.sgd-open:focus-visible{outline:3px solid #fff;outline-offset:2px}#${ID} button[disabled]{opacity:.35;cursor:default}
#${ID} .sgd-t{display:flex;justify-content:space-between;align-items:center;flex:none;color:#b9c3d6;font-size:14px}#${ID} .sgd-t button{min-height:40px;padding:0 10px;color:#ffe08a;font-weight:700}
#${ID} .sgd-b{flex:0 1 auto;min-height:0;overflow:auto}#${ID} h3{all:unset;display:block;margin:4px 0 8px;padding-left:10px;border-left:5px solid var(--c);font:800 21px/1.2 Inter,system-ui,sans-serif;color:#fff}#${ID} p{margin:0 0 10px;color:#ede6d3}
#${ID} .sgd-k{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#${ID} small{font-size:14px;color:#b9c3d6}#${ID} em{font-style:normal;padding:3px 10px;border-radius:99px;background:#2c3c6c;color:#fff;font-size:15px;font-weight:700}#${ID} .sgd-r{font-size:14px;color:#b9c3d6}
#${ID} .sgd-n{display:flex;gap:8px;flex:none;margin-top:4px}#${ID} .sgd-n button{flex:1;min-height:46px;border-radius:99px;background:#1a2337;font-weight:800}#${ID} .sgd-n .sgd-go{flex:2;background:#f5b301;color:#111}
#${ID} .sgd-q{flex:none;margin-top:6px;min-height:32px;font-size:13px;color:#9fb0c8}
html.sst-ph #${ID}{border-width:0 0 2px;border-radius:0;padding:6px 12px 10px;font-size:15px;line-height:1.35}html.sst-ph #${ID} h3{font-size:18px;margin:0 0 5px}html.sst-ph #${ID} p{margin-bottom:6px}html.sst-ph #${ID} .sgd-t button{min-height:36px}html.sst-ph #${ID} .sgd-n{margin-top:auto}
/* little room under the field: every button in one row, skills beside the name */
html.sst-ph #${ID}.sgd-s{display:grid;grid-template:auto 1fr / minmax(0,1fr) auto;gap:3px 8px;padding:3px 12px 4px;font-size:14px;line-height:1.3}#${ID}.sgd-s .sgd-b{grid-area:2/1/3/3;display:flex;flex-wrap:wrap;align-content:start;align-items:center;gap:3px 10px}#${ID}.sgd-s .sgd-b p{flex:0 1 auto;margin:0}#${ID}.sgd-s .sgd-b p:not(.sgd-k,.sgd-r){order:1;flex-basis:100%}#${ID}.sgd-s .sgd-r{order:2}#${ID}.sgd-xs .sgd-r{display:none}#${ID}.sgd-s h3{margin:0!important;font-size:16px!important}#${ID}.sgd-s .sgd-k{gap:4px}#${ID}.sgd-s .sgd-k small{display:none}#${ID}.sgd-s em{padding:2px 7px;font-size:13px}#${ID}.sgd-s .sgd-t{gap:10px}#${ID}.sgd-s .sgd-n{margin:0;gap:6px}#${ID}.sgd-s .sgd-n button{min-height:40px;padding:0 13px;white-space:nowrap}#${ID}.sgd-s .sgd-q{order:3;margin:0;min-height:30px;text-align:left;text-decoration:underline}
#${ID}-o{position:fixed;z-index:5;box-sizing:border-box;pointer-events:none;border:4px solid var(--c);border-radius:14px;animation:sgd-p 1.1s ease-in-out infinite alternate}@keyframes sgd-p{to{opacity:.35}}@media(prefers-reduced-motion:reduce){#${ID}-o{animation:none}}
.sgd-open{display:block;width:100%;margin:0 0 8px;padding:8px 10px;border-radius:9px;background:#1a2337;color:#ffe08a;font:700 14px/1.2 Inter,system-ui,sans-serif}`; document.head.append(s);
  }
  window.__sbxSocGuide = { start: () => { const m = open(); if (m) start(m); }, stop, get on() { return G && { trainer: G.m, step: G.n, of: G.s.length }; } };
  new MutationObserver(() => { if (!off("socguide") && open()) button(); }).observe(document.body, { childList: true, subtree: true });
  setInterval(() => { if (!document.hidden) try { tick(); } catch (_) {} }, 300);
  addEventListener("resize", () => { if (G) place(); });
})();

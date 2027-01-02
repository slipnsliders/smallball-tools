// 🌙⚽ Grown-Up Time for soccer matches (Jan 2, 2027: "Spoil it/grown up mode for soccer has been requested"). The same hidden extra as baseball's in
// watchspeed.js, one on/off for both games (localStorage sbx-grown {on, at}): 16× 32× 64×, ⏭ Half, ⏭ Goal, 🏁 Spoil it, ✕.
// Ways in: 8× five times fast, or Alt + click on 8×. A live match has no speed buttons, so there it is five taps on the LIVE badge.
// SmallBall has played the whole match in this page before it shows a second of it. This only moves the page's own clock (window.soccer.go), so nothing is
// asked of SmallBall and nothing is changed there. go() also pauses SmallBall's own clock: while V > 0 we move it ourselves, which is how a live match
// can run ahead. SmallBall's Play goes back to live by itself, so "back to live" is that button. Shows goals and scores only, never skills.
// Turning it on puts the owner on the Bookie's flagged list, as in baseball. Never send soccer club numbers there: the list's numbers are baseball clubs.
// Buttons and notes live in the match's button row, never on the pitch. Off: sbx-features.socgrown = false, or "socgrown" in docs/soccer/flip.json.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocGrown) return;
  const $ = (id) => document.getElementById(id), rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const wanted = () => rd("sbx-features")?.socgrown !== false && !(rd("sbx-sport")?.off || []).includes("socgrown");
  const grown = () => !!rd("sbx-grown")?.on;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const tape = () => { const m = $("match"); if (!m || m.hidden || !$("wait")?.hidden) return null; try { return window.soccer?.tape || null; } catch (_) { return null; } };
  const live = () => { const l = $("live"); return !!l && !l.hidden; };
  const S = () => window.soccer, done = (t) => S().time >= t.length - 50;
  let V = 0, mine = false, self = false, of = null, last = 0;   // V: the speed we play (0 = SmallBall's own clock). mine: a live match is where we put it, not at the live moment
  window.__sbxSocGrown = { get speed() { return V; }, get ahead() { return mine; } };

  // ── the clock ──
  const own = () => { self = true; try { $("play").click(); } finally { self = false; } };
  const rest = () => { V = 0; if (tape()) S().go(S().time); };   // stop, and let SmallBall write its own button words back
  function put(t) { S().go(t); if (V) { $("play").textContent = "Pause"; if (V > 1) $("speed").textContent = V + "×"; } }   // the kit's own pieces read these two: celebrations and the close camera rest above 2×
  const starts = () => S().kickoffs, half = (t) => (starts().length > 1 && S().time >= (t.halves[0] ?? t.length) ? 1 : 0);
  function speed(v) {
    const t = tape(); if (!t || done(t)) return;
    if (V === v) { if (live()) V = 1; else { rest(); own(); } } else { V = v; if (live()) mine = true; }
    last = 0; paint();
  }
  function toLive() { V = 0; mine = false; const t = tape(); if (t) { S().go(S().time); own(); } paint(); }
  const goTo = (at) => { if (live()) { mine = true; V = 1; put(at); } else { V = 0; S().go(at); own(); } last = 0; paint(); };
  function frame(n) {
    requestAnimationFrame(frame);
    try {
      const dt = last ? Math.min(250, n - last) : 0; last = n; if (!V) return;
      const t = tape(); if (!t || t !== of) { V = 0; return; }
      let m = S().time + dt * V; const k = starts();
      for (let i = 1; i < k.length; i++) { const end = t.halves[i - 1]; if (end !== undefined && m >= end && m < k[i] - 2500) m = k[i] - 2500; }   // SmallBall leaves out the break too
      if (m >= t.length) { V = 0; S().go(t.length); say("Full time · " + score(t.length)); paint(); return; }
      put(m);
    } catch (_) { V = 0; }
  }
  requestAnimationFrame(frame);

  // ── what it says ──
  const club = (i) => $(i ? "vn" : "hn")?.textContent || (i ? "Away" : "Home");
  const goals = (upto, from = -1) => { const g = S().goals.filter((x) => x.t <= upto && x.t > from), h = g.filter((x) => x.home).length; return [h, g.length - h]; };
  const score = (upto) => { const g = goals(upto); return `${club(0)} ${g[0]}, ${club(1)} ${g[1]}`; };
  function say(txt, ms) {
    const g = $("sbx-sgu"), bar = document.querySelector("#match > .bar"); if (!bar) return; let n = $("sbx-sgsay");
    if (!n) { n = document.createElement("span"); n.id = "sbx-sgsay"; n.setAttribute("role", "status"); }
    if (n.parentNode !== (g || bar)) (g || bar).append(n);
    n.textContent = txt; clearTimeout(n.tm); n.tm = setTimeout(() => n.remove(), ms || 6000);
  }
  const CSS = `#match>.bar:has(#sbx-sgu),#match>.bar:has(#sbx-sgsay){flex-wrap:wrap}
#match #sbx-sgu{order:8;flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:4px;box-sizing:border-box;border-top:1px solid rgba(255,255,255,.12);padding-top:4px}
#match #sbx-sgu#sbx-sgu button{all:unset;box-sizing:border-box!important;cursor:pointer;display:inline-flex!important;align-items:center;min-height:32px!important;padding:0 10px!important;border-radius:7px!important;background:#22336a!important;border:1px solid #40528c!important;color:#fff!important;font:600 13px/1 Arial,sans-serif!important;white-space:nowrap}
#match #sbx-sgu#sbx-sgu button:hover{background:#30447f!important}#match #sbx-sgu#sbx-sgu button:focus-visible{outline:2px solid #f5b301!important;outline-offset:1px}
#match #sbx-sgu#sbx-sgu button[aria-pressed=true]{background:#f5b301!important;border-color:#f5b301!important;color:#111!important}#match #sbx-sgu#sbx-sgu button[hidden]{display:none!important}
#sbx-sgsay{order:30;flex:1 0 100%;box-sizing:border-box;background:#c8102e;color:#fff;border-radius:7px;padding:8px 10px;font:600 13px/1.3 Arial,sans-serif}#sbx-sgu>#sbx-sgsay{flex:1 1 200px;min-width:0}
@media (pointer:coarse){#match #sbx-sgu#sbx-sgu button{min-height:40px!important}}
#sbx-sgm{position:fixed;inset:0;z-index:2147483600;background:rgba(5,10,25,.72);display:flex;align-items:center;justify-content:center;font:500 14px/1.45 system-ui,sans-serif}
#sbx-sgm .sbx-sgb{box-sizing:border-box;max-height:calc(100% - 24px);overflow:auto;background:#0e1b33;color:#f4ebd9;border:2px solid #ffd166;border-radius:16px;padding:18px 20px;max-width:440px;width:calc(100% - 32px)}
#sbx-sgm h3{margin:0 0 8px;font:700 21px/1.15 system-ui,sans-serif;color:#ffd166}#sbx-sgm p{margin:0 0 9px;color:#f4ebd9}#sbx-sgm .sbx-sgt{font:700 12px/1.2 system-ui,sans-serif;letter-spacing:.08em;color:#9fb0d0;margin-bottom:4px}
#sbx-sgm .sbx-sgd{background:#3a1a08;border:1px solid #f59e0b;border-radius:10px;padding:9px 11px;color:#ffe2b0}
#sbx-sgm table{border-collapse:collapse;width:100%;margin:6px 0 10px;background:transparent}#sbx-sgm th,#sbx-sgm td{padding:5px;text-align:center;border:0;border-bottom:1px solid #2a3d66;background:transparent;color:#f4ebd9;font:600 14px/1.2 system-ui,sans-serif}
#sbx-sgm td:first-child{text-align:left;overflow-wrap:anywhere}#sbx-sgm td:last-child{color:#ffd166;font-size:18px}#sbx-sgm .sbx-sgw td:first-child{color:#4ade80}
#sbx-sgm ul{list-style:none;margin:0 0 10px;padding:0}#sbx-sgm li{display:flex;gap:10px;padding:3px 5px;color:#f4ebd9}#sbx-sgm li b{min-width:42px;color:#9fb0d0;font-variant-numeric:tabular-nums}#sbx-sgm li i{margin-left:auto;font-style:normal;color:#9fb0d0;text-align:right}
#sbx-sgm .sbx-sgr{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#sbx-sgm button{all:unset;box-sizing:border-box;font:600 14px/1.2 system-ui,sans-serif;border-radius:999px;padding:10px 15px;cursor:pointer;border:1px solid #2a3d66;color:#f4ebd9}
#sbx-sgm button.go{background:#ffd166;color:#1b1300;border-color:#ffd166}#sbx-sgm button:focus-visible{outline:2px solid #fff;outline-offset:2px}`;
  const css = () => { if (!$("sbx-sg-css") && document.head) { const s = document.createElement("style"); s.id = "sbx-sg-css"; s.textContent = CSS; document.head.append(s); } };
  function modal(html, acts) {
    css(); $("sbx-sgm")?.remove(); const back = document.activeElement, o = document.createElement("div"); o.id = "sbx-sgm";
    o.innerHTML = `<div class="sbx-sgb" role="dialog" aria-modal="true" aria-labelledby="sbx-sgh">${html}<div class="sbx-sgr"></div></div>`;
    const shut = () => { o.remove(); removeEventListener("keydown", key, true); back?.isConnected && back.focus?.({ preventScroll: true }); };
    const key = (e) => { if (!o.isConnected) return removeEventListener("keydown", key, true); if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); } else if (e.key === "Tab") { const b = [...o.querySelectorAll("button")], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); } };
    acts.forEach(([w, f], i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = w; if (!i) b.className = "go"; b.onclick = () => { shut(); f?.(); }; o.querySelector(".sbx-sgr").append(b); });
    o.onclick = (e) => { if (e.target === o) shut(); }; addEventListener("keydown", key, true); document.body.append(o); o.querySelector("button").focus({ preventScroll: true });
  }
  const set = (on) => { wr("sbx-grown", JSON.stringify({ on, at: Date.now() })); flag(); paint(); };
  const ask = () => modal(`<div class="sbx-sgt">CLUB KIT · HIDDEN</div><h3 id="sbx-sgh">🌙 Grown-Up Time</h3>
<p>For when the kids are in bed: <b>16× 32× 64×</b> hyper speed, <b>⏭ skip to the half</b> or the next goal, and <b>🏁 Spoil it</b>, the final score right now. It runs <b>ahead of a live match</b>. It is on for baseball and soccer together.</p>
<p>⚑ Turning it on puts you on the Bookie's <b>flagged betting list</b> (your owner name goes to Slip).</p>
<p class="sbx-sgd">🌭 <b>Do not use this to bet Dingers.</b> If you do, Big Dog Dugan will suffocate you with corn dogs. Hot dogs’ biggest rival. He’d never desecrate a hawt dog.</p>`, [["🌽 I promise. Turn it on", () => { set(true); say("🌙 Grown-Up Time on · you're on the flagged list"); }], ["Never mind"]]);

  // ── the jumps ──
  function spoil() {
    const t = tape(); if (!t) return; if (live()) mine = true; V = 0; S().go(t.length); paint();
    // two frames later SmallBall's own goal list is complete: its minutes and names, in its words
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (tape() !== t) return; const end = t.halves[0] ?? t.length, a = goals(end), f = goals(t.length), b = [f[0] - a[0], f[1] - a[1]], w = f[0] === f[1] ? -1 : f[0] > f[1] ? 0 : 1;
      const row = (i) => `<tr class="${w === i ? "sbx-sgw" : ""}"><td>${esc(club(i))}</td><td>${a[i]}</td><td>${b[i]}</td><td>${f[i]}</td></tr>`, L = [...document.querySelectorAll("#goals li:not(.none)")];
      const who = L.length === S().goals.length ? L.map((l, i) => `<li><b>${esc(l.firstElementChild?.textContent)}</b><span>${esc([...l.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join("").trim())}</span><i>${esc(club(S().goals[i].home ? 0 : 1))}</i></li>`).join("") : "";
      const L0 = live(), acts = [["👀 Show me the pitch"]]; if (L0) acts.push(["🔴 Back to live", toLive]); acts.push(["⏮ Start over", () => goTo(starts()[0] - 2500)]);
      modal(`<div class="sbx-sgt">🏁 FULL TIME · SPOILED EARLY</div><h3 id="sbx-sgh">${w < 0 ? `All square, ${f[0]}–${f[1]}` : `${esc(club(w))} win ${f[w]}–${f[1 - w]}`}</h3><table><tr><th></th><th>1st</th><th>2nd</th><th>Goals</th></tr>${row(0)}${row(1)}</table>${who ? `<ul>${who}</ul>` : ""}${L0 ? "<p>The live match hasn’t got here yet. Keep it out of chat.</p>" : ""}`, acts);
    }));
  }
  function toHalf() { const t = tape(); if (!t || done(t)) return; if (half(t) || starts().length < 2) return spoil(); goTo(starts()[1] - 2500); say("Half time · " + score(t.halves[0])); }
  function toGoal() { const t = tape(); if (!t) return; const g = S().goals.find((x) => x.t > S().time + 6000); if (!g) return say("No more goals in this one"); goTo(Math.max(starts()[0] - 2500, g.t - 6000)); say("Six seconds to the next goal"); }

  // ── the row of buttons ──
  let row = null;
  function paint() {
    const t = tape(); if (t !== of) { of = t; V = 0; mine = false; if (!t) $("sbx-sgm")?.remove(); } if (!live()) mine = false;
    const bar = document.querySelector("#match > .bar"); if (!t || !bar || !wanted() || !grown()) { row?.remove(); if (t && mine) toLive(); else if (t && V) { rest(); own(); } V = 0; return; }
    css();
    if (!row) {
      row = document.createElement("div"); row.id = "sbx-sgu"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Grown-Up Time"); row.title = "🌙 Grown-Up Time (Club Kit). No Dinger bets, or Big Dog Dugan brings the corn dogs.";
      const B = (k, w, tip, f) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = w; b.title = tip; b.onclick = f; row.append(b); };
      for (const v of [16, 32, 64]) B(v, v + "×", `Grown-Up Time: ${v}×, past the live moment too`, () => speed(v));
      B("half", "⏭ Half", "Skip to the end of this half", toHalf); B("goal", "⏭ Goal", "Skip to just before the next goal", toGoal); B("spoil", "🏁 Spoil it", "The final score, right now", spoil);
      B("live", "🔴 Back to live", "Where the live match is now", toLive); B("off", "✕", "Turn Grown-Up Time off, in baseball too", () => { set(false); say("🌙 Grown-Up Time off"); });
      row.querySelector('[data-k="off"]').setAttribute("aria-label", "Turn Grown-Up Time off");
    }
    if (row.parentNode !== bar) bar.append(row);
    for (const b of row.children) { const k = b.dataset.k; if (k > 0) { const p = String(+k === V); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); } else if (k === "live" && b.hidden === mine) b.hidden = !mine; else if (k === "goal" && b.hidden === live()) b.hidden = !live(); }   // a finished match has SmallBall's own Next goal
  }

  // ── presses on SmallBall's and the kit's own buttons ──
  let taps = [];
  document.addEventListener("click", (e) => {
    const c = e.target?.closest?.("#match *"); if (!c || self || !tape() || !wanted()) return; const at = (q) => c.closest(q);
    if (at("#play") && (V || mine)) {   // pause and play where we are: SmallBall's own Play would hop to the live moment
      if (mine && done(tape())) { V = 0; mine = false; return; }
      e.preventDefault(); e.stopImmediatePropagation(); if (V) rest(); else { V = 1; last = 0; } paint(); return;
    }
    if (V && at("#speed,#sbx-pspeed button")) { rest(); own(); paint(); }   // a normal speed again, from here
    else if (V && at("#next,#goals button,[data-go]")) { rest(); paint(); }
    const eight = at('#sbx-pspeed [data-v="8×"]'), one = at("#speed"), badge = at("#live"); if (!(eight || one || badge) || !e.isTrusted || grown()) return;
    const now = Date.now(); taps = taps.filter((x) => now - x < 4000).concat(now);
    if (e.altKey || taps.length >= (one ? 9 : 5)) { taps = []; setTimeout(ask, 0); return; }   // SmallBall's single button goes round 1, 2, 4, 8: twice round and one more
    if (taps.length === 1 && !one && now - (+(localStorage.getItem("sbx-grown-nudge") || 0) || 0) > 20 * 36e5) { wr("sbx-grown-nudge", String(now)); css(); say(`⏳ Running low on time? Many responsibilities? ${badge ? "Tap LIVE" : "Press 8×"} five times for 🌙 Grown-Up Time.`, 9000); }
  }, true);

  // ── the flagged list ── the same note kit.js sends from the baseball pages, for owners who only open soccer. One note for each on or off.
  let busy = false;
  async function flag() {
    const g = rd("sbx-grown"), sent = rd("sbx-grown-sent") || {}; if (busy || !g?.at || (sent.at === g.at && (sent.nick || !localStorage.getItem("sbx-grown-nick")))) return; busy = true;
    try {
      let nick = localStorage.getItem("sbx-grown-nick") || ""; if (!nick) { nick = String((await (await fetch("/soccer/api/me", { credentials: "same-origin" })).json())?.nick || ""); if (nick) wr("sbx-grown-nick", nick); }
      let dev = localStorage.getItem("sbx-grown-dev"); if (!dev) { dev = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); wr("sbx-grown-dev", dev); }
      const r = await fetch("https://smallball-bot.bamafan425.workers.dev/grownup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: g.on ? "on" : "off", dev, nick, clubs: [], ver: "soccer" }) });
      if (r.ok) wr("sbx-grown-sent", JSON.stringify({ at: g.at, nick }));
    } catch (_) {} busy = false;
  }
  const go = () => { paint(); setInterval(() => { if (!document.hidden) paint(); }, 400); setTimeout(flag, 4000); setInterval(flag, 30000); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go();
})();

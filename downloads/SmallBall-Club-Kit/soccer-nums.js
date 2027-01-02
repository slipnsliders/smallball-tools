// ⚽📊 The soccer Deluxe Trainer's numbers: a row of six under the field, never on the picture (Benton, Jan 2, 2027: "think of ways to display the info without muddying up the screen", then picked "A row under the field").
// Shots (ball speed, how many of the last 10 went in), Saves, Passing (passes in a row), Long kick, Wall (hits in a row), Track (lap time). On a phone the zoom bar says them for the station you zoomed in on.
// Counted from where the balls are and who has them, the way SmallBall moves them. Long kick distances and lap times are SmallBall's own. Kept for this visit only: nothing is saved or sent, no skills are read.
// Off: sbx-features.socnums = false, or Trainer settings, Training numbers (sbx-soc-nums = "0").
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.__sbxSocNums) return;
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const wanted = () => { try { return JSON.parse(get("sbx-features") || "{}")?.socnums !== false && !(JSON.parse(get("sbx-sport") || "{}")?.off || []).includes("socnums"); } catch (_) { return true; } };
  const on = () => wanted() && get("sbx-soc-nums") !== "0";
  const U = 16777216, MPH = 2.23694;   // SmallBall's own units to a meter, and meters a second to miles an hour
  const fresh = () => ({ shot: { l: [], mph: 0, best: 0 }, save: { l: [], run: 0, best: 0 }, pass: { run: 0, best: 0, n: 0 }, kick: { l: [], best: 0, unit: "m" }, wall: { run: 0, best: 0, n: 0 }, lap: { last: 0, best: 0, n: 0 } });
  const clubs = new Map(); let S = fresh();
  const add = (l, v) => { l.push(v); if (l.length > 10) l.shift(); }, yes = (l) => l.filter(Boolean).length, avg = (l) => l.reduce((a, v) => a + v, 0) / l.length;
  const row = (o, hit) => { o.n++; o.run = hit ? o.run + 1 : 0; o.best = Math.max(o.best, o.run); };

  // ---- watching: after every step of SmallBall's field, where is each ball and who has it
  const hooked = new WeakSet();
  function hook(f) {
    if (!f || hooked.has(f) || typeof f.step !== "function") return; hooked.add(f);
    const fly = [], laps = new Map(), step = f.step; let far = null, err = 0;
    f.step = function (...a) { const r = step.apply(this, a); if (err < 20 && on() && document.getElementById("training")?.classList.contains("dtx")) try { look(); } catch (_) { err++; } return r; };
    function end(i, how) { const k = fly[i]; if (!k) return; fly[i] = null;
      if (k.from === "shot") { add(S.shot.l, how === "goal"); if (k.v > 5 && k.v < 60) { S.shot.mph = k.v * MPH; S.shot.best = Math.max(S.shot.best, S.shot.mph); } if (k.keep && (how === "goal" || how === "save")) { const hit = how === "save"; add(S.save.l, hit); S.save.run = hit ? S.save.run + 1 : 0; S.save.best = Math.max(S.save.best, S.save.run); } }
      else if (k.from === "wall") row(S.wall, k.hit);
      else if (k.from === "play" && how === "dead") S.pass.run = 0; }
    function look() {
      const c = f.game.coach(), now = f.clock, balls = f.balls(), men = Array.from({ length: 15 }, (_, k) => f.body(k));
      const held = new Map(); men.forEach((m, k) => { const b = c.ballTakenBy_1(m); if (b) held.set(b, k); });
      balls.forEach((b, i) => {
        const p = b.at(), x = p.getX() / U, y = p.getY() / U, z = p.getZ() / U, k = fly[i];
        if (held.has(b)) { const man = f.who(held.get(b)), at = f.station(man);
          if (k && !k.held) { if (k.from === "play" && at === "play") { if (man !== k.man) row(S.pass, true); fly[i] = null; } else end(i, at === "goal" ? "save" : "dead"); }
          if (["shot", "wall", "play"].includes(at)) fly[i] = { from: at, man, held: true, x, y, z, t: now, v: 0 }; return; }
        if (!k) return;
        if (k.held) { k.held = false; k.t0 = now; if (k.from === "shot") k.keep = men.some((m, n) => f.station(f.who(n)) === "goal"); }
        else if (now > k.t) { if (now - k.t0 < .7) k.v = Math.max(k.v, Math.hypot(x - k.x, y - k.y, z - k.z) / (now - k.t)); }
        k.x = x; k.y = y; k.z = z; k.t = now;
        if (k.from === "shot" && x < -50 && x > -54 && Math.abs(y) < 3.7 && z < 2.6) return end(i, "goal");
        if (k.from === "wall" && x > 49.2 && x < 51.5) k.hit = true;
        if (now - k.t0 > 7 || /^stand/.test(String(b.act?.()))) end(i, "dead");
      });
      const g = window.trainer?.ground; if (g && g.distanceUntil !== far) { const d = /^\s*([\d.]+)\s*(\D*)/.exec(g.distance || ""); if (far !== null && d) { add(S.kick.l, +d[1]); S.kick.best = Math.max(S.kick.best, +d[1]); S.kick.unit = d[2].trim() || "m"; } far = g.distanceUntil; }
      f.lastLap?.forEach((s, m) => { if (laps.get(m) === s) return; laps.set(m, s); S.lap.last = s; S.lap.n++; S.lap.best = S.lap.best ? Math.min(S.lap.best, s) : s; });
    }
  }

  // ---- the numbers in words: [station, name, color, number, unit, second line]
  const r0 = Math.round, rows = () => { const s = S, n = (l) => `${yes(l)} of ${l.length}`; return [
    ["shot", "Shots", "#ffd34d", s.shot.mph ? r0(s.shot.mph) : "", "mph", `${n(s.shot.l)} in · best ${r0(s.shot.best)}`],
    ["goal", "Saves", "#ffa45c", s.save.l.length ? yes(s.save.l) : "", `of ${s.save.l.length}`, s.save.best ? `best run ${s.save.best}` : "none yet"],
    ["play", "Passing", "#5cc8ff", s.pass.n ? s.pass.run : "", "in a row", `best ${s.pass.best}`],
    ["kick", "Long kick", "#fca5a5", s.kick.l.length ? r0(s.kick.l.at(-1)) : "", s.kick.unit, s.kick.l.length ? `avg ${r0(avg(s.kick.l))} · best ${r0(s.kick.best)}` : ""],
    ["wall", "Wall", "#c4b5fd", s.wall.n ? s.wall.run : "", "in a row", `best ${s.wall.best}`],
    ["run", "Track", "#f0abfc", s.lap.n ? s.lap.last.toFixed(1) : "", "sec", s.lap.n ? `best lap ${s.lap.best.toFixed(1)}` : ""]]; };
  const WAIT = { shot: "no shots yet", goal: "no shots faced", play: "no passes yet", kick: "no kicks yet", wall: "no kicks yet", run: "no laps yet" };
  const line = (id) => { if (!on()) return ""; const r = rows().find((x) => x[0] === id); return r && r[3] !== "" ? `${r[3]} ${r[4]} · ${innerWidth > innerHeight && / · /.test(r[5]) ? r[5].split(" · ")[0] : r[5]}` : ""; };   // a phone on its side has a short bar

  const CSS = `#sbx-socnum{all:initial;grid-area:n;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;font-family:Barlow,system-ui,sans-serif;color:#fff}
#sbx-socnum .socn-c{box-sizing:border-box;min-width:0;padding:5px 4px 6px;border-radius:9px;background:#1c2740;border:1px solid #2d3b5e;border-top:3px solid var(--c);text-align:center;white-space:nowrap;overflow:hidden}
#sbx-socnum .socn-t{display:block;font:800 13px/16px Barlow,system-ui,sans-serif;color:var(--c)}#sbx-socnum .socn-v{display:block;font:700 13px/25px Barlow,system-ui,sans-serif;color:#cbd5e1}#sbx-socnum .socn-b{font-size:22px;font-weight:800;color:#ffd34d;font-variant-numeric:tabular-nums}#sbx-socnum .socn-s{display:block;font:600 12px/15px Barlow,system-ui,sans-serif;color:#9fb0c8;overflow:hidden;text-overflow:ellipsis}
#sbx-socnum .socn-c.off{opacity:.55}
html.sst-dt.sbx-socnums:not(.sst-ph){--fw:calc((100vh - 66px - 122px - 82px)*1.62)}html.sst-dt.sbx-socnums:not(.sst-ph) #training{grid-template-rows:auto auto auto auto 1fr!important;grid-template-areas:"b b b" "l c r" "l f r" "l z r" "l n r"!important}html.sbx-socnums:not(.sst-ph) #sbx-socnum{align-self:start}
@media (min-aspect-ratio:37/20){html:not(.sst-ph) #sbx-socnum .socn-c{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;column-gap:6px;padding:3px 4px 4px}html:not(.sst-ph) #sbx-socnum .socn-v{line-height:20px}html:not(.sst-ph) #sbx-socnum .socn-b{font-size:17px}html:not(.sst-ph) #sbx-socnum .socn-s{flex-basis:100%}html.sst-dt.sbx-socnums:not(.sst-ph){--fw:calc((100vh - 66px - 122px - 54px)*1.62)}}
@media (min-aspect-ratio:37/20) and (max-width:1500px){html:not(.sst-ph) #sbx-socnum .socn-t,html:not(.sst-ph) #sbx-socnum .socn-v{flex-basis:100%}html:not(.sst-ph) #sbx-socnum .socn-s{display:none}}
html.sst-ph #sbx-socnum{order:3;padding:6px 8px 0}html.sst-dt.sst-ph.sbx-socnums #sst-top{height:clamp(104px,calc(100dvh - 61.8vw - 356px),420px)!important}`;
  let was = "";
  function draw() {
    const t = window.trainer, R = document.documentElement, tr = document.getElementById("training"), dt = !!tr && !tr.hidden && R.classList.contains("sst-dt") && !!t?.field && !!t.club;
    if (t?.club) { const id = t.club.club_id ?? t.club.name; if (!clubs.has(id)) clubs.set(id, fresh()); S = clubs.get(id); } if (dt) hook(t.field);
    const show = dt && on() && (!R.classList.contains("sst-ph") || (innerWidth >= 700 && innerHeight >= 900)); R.classList.toggle("sbx-socnums", show); let e = document.getElementById("sbx-socnum");
    if (!show) { e?.remove(); was = ""; return; }
    if (!document.getElementById("sbx-socnum-css")) { const s = document.createElement("style"); s.id = "sbx-socnum-css"; s.textContent = CSS; document.head.append(s); }
    if (!e) { e = document.createElement("div"); e.id = "sbx-socnum"; e.setAttribute("role", "group"); e.setAttribute("aria-label", "Training numbers"); was = ""; } const cam = document.getElementById("sst-cam"); if (cam ? cam.nextSibling !== e : e.parentNode !== tr) cam ? cam.after(e) : tr.append(e);
    const h = rows().map(([id, name, c, v, u, s]) => `<div class="socn-c${v === "" ? " off" : ""}" style="--c:${c}"><span class="socn-t">${name}</span><span class="socn-v"><span class="socn-b">${v === "" ? "–" : v}</span>${v === "" ? "" : " " + u}</span><span class="socn-s">${v === "" ? WAIT[id] : s}</span></div>`).join(""); if (h !== was) { e.innerHTML = h; was = h; }
  }
  setInterval(() => { if (!document.hidden) try { draw(); } catch (_) {} }, 300);
  window.__sbxSocNums = { line, rows, get wanted() { return wanted(); }, get on() { return on(); }, flip: () => { try { localStorage.setItem("sbx-soc-nums", on() ? "0" : "1"); } catch (_) {} draw(); } };
})();

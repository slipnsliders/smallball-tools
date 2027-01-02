// 🎙 The soccer booth (soccer page only). Benton, Jan 1, 2027: "Start planning new radio booth characters for the soccer booth", "Miles, Boots, Corrine Cross", "Yeah build that now".
// Miles Upfield has the build-up and the big calls, Gunnar Nettles (old goalkeeper) worries through the fast breaks, Boots Tackett blames somebody. Gunnar took Corinne Cross's chair on Jan 2 (Benton: "Replace Corrine cross and keep boots"). Lines: soccer-booth-lines.js.
// Its own thing: Lithodora's Radio doesn't run on soccer and isn't touched. The voices are the browser's own, free, nothing is sent anywhere.
// It only knows what soccer-cast.js says has been shown (__sbxSocCast.seen()), so it can't give a goal away. Switched off to start. Read-only.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocBooth) return;
  const L = window.__sbxSocBoothLines, SS = window.speechSynthesis; if (!L || !SS || typeof SpeechSynthesisUtterance !== "function") return;
  const KEY = "sbx-soc-booth", USED = "sbx-soc-booth-used", O = { on: false, vol: "medium" }, VOL = { quiet: 0.35, medium: 0.7, loud: 1 }, $ = (id) => document.getElementById(id);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (_) { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  Object.assign(O, load(KEY, {})); if (!VOL[O.vol]) O.vol = "medium";
  const wanted = () => load("sbx-features", {}).socbooth !== false && !(load("sbx-sport", {}).off || []).includes("socbooth");

  // ── picking a line: one of the longest unheard, remembered from match to match ──
  let used = load(USED, {}), turn = Math.max(0, ...Object.values(used).map(Number).filter(Number.isFinite));
  const pick = (group, who) => {
    const a = L[group].map((l, i) => ({ l, k: group + i })).filter((x) => !who || who.includes(x.l[0])).sort((p, q) => (used[p.k] || 0) - (used[q.k] || 0)), x = a[Math.floor(Math.random() * Math.ceil(a.length / 3))];
    if (!x) return null; used[x.k] = ++turn; save(USED, used); return x.l;
  };

  // ── the three voices ── an English man, an American woman and an old American man where the browser has them; pitch and pace do the rest
  const WHO = {
    M: { n: "Miles", p: 0.92, r: 0.98, like: [/google uk english male/i, /\b(ryan|thomas|george|daniel|arthur|oliver)\b/i], lang: /^en[-_]GB/i },
    B: { n: "Boots", p: 0.9, r: 1.02, like: [/\b(aria|michelle|zira|samantha|allison)\b/i, /google us english/i], lang: /^en[-_]US/i },
    G: { n: "Gunnar", p: 0.6, r: 0.92, like: [/\b(roger|davis|fred|ralph|grandpa|david|mark|guy|christopher|eric)\b/i], lang: /^en[-_]US/i },
  };
  let cast = null;
  function voices() {
    const all = SS.getVoices().filter((v) => /^en/i.test(v.lang)); if (!all.length) return {};
    if (cast && cast.n === all.length) return cast.v;
    const v = {}, man = /\b(male|david|mark|guy|davis|tony|fred|ralph|grandpa|alex|ryan|thomas|george|daniel|arthur|oliver|james|william|eric|christopher|roger|steffan|brian|andrew)\b/i;
    for (const k of ["M", "B", "G"]) {
      const w = WHO[k], free = all.filter((x) => !Object.values(v).includes(x)), from = free.length ? free : all, sex = (x) => (k !== "B") === man.test(x.name);
      v[k] = w.like.map((re) => from.find((x) => re.test(x.name) && w.lang.test(x.lang))).find(Boolean) || from.find((x) => w.lang.test(x.lang) && sex(x)) || from.find(sex) || all.find(sex) || from.find((x) => w.lang.test(x.lang)) || from[0];   // no second man: Gunnar borrows Miles's voice, far lower
    }
    cast = { n: all.length, v }; return v;
  }

  // ── talking ── one at a time. Something bigger cuts in; something smaller waits a moment or is left out, so nobody ever calls old news.
  let line = null, queue = [], quiet = 0, id = 0, said = [];
  function hush() { queue = []; if (line) { clearTimeout(line.guard); line = null; id++; SS.cancel(); } quiet = performance.now(); paintBtn(); }
  function next() {
    const q = queue.shift(); if (!q) { paintBtn(); return; }
    if (performance.now() > q.by) return next();
    const me = ++id, [k, text] = q.l, w = WHO[k], u = new SpeechSynthesisUtterance(text.replace(/\b[A-Z]{3,}\b/g, (x) => x.toLowerCase())), big = q.pr >= 90 && /!/.test(text), v = voices()[k];   // some voices spell out capitals
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.pitch = Math.min(2, w.p + (big ? 0.18 : 0)); u.rate = w.r + (big ? 0.1 : 0); u.volume = VOL[O.vol];
    const done = () => { if (me !== id || !line) return; clearTimeout(line.guard); line = null; quiet = performance.now(); next(); };
    line = { pr: q.pr, k, guard: setTimeout(() => { if (me === id) SS.cancel(); done(); }, 5000 + text.length * 130) };   // a voice that never says it has finished
    u.onend = done; u.onerror = done; said.push({ at: q.at, k, text, pr: q.pr, why: q.why }); if (said.length > 400) said.shift();
    SS.speak(u); paintBtn();
  }
  // seq = lines in order; pr = how big; wait = how many seconds it may be late
  function say(seq, pr, why, at, wait = 2.5) {
    seq = seq.filter(Boolean); if (!seq.length) return false;
    const now = performance.now(), Q = seq.map((l, i) => ({ l, pr: i ? pr - 1 : pr, why, at, by: now + (i ? 30 : wait) * 1000 }));
    if (!line) { queue = Q; next(); return true; }
    if (pr > line.pr + 4) { const old = line; line = null; id++; clearTimeout(old.guard); queue = Q; SS.cancel(); const me = id; setTimeout(() => { if (me === id && !line) next(); }, 70); return true; }   // Chrome can lose a line spoken in the same breath as a cancel
    if (pr >= 40 && queue.length < 2) { queue = queue.filter((q) => q.pr >= 40).concat(Q.slice(0, 1)); return true; }
    return false;
  }

  // ── watching the match ──
  let S = null;
  const fresh = (m) => ({ m: m.id, t: m.t, w: performance.now(), goals: [0, 0], ends: m.ends, starts: m.starts.length, fast: null, broke: -1e9, calm: 7000, most: -1, flip: 0, talk: m.t, lastCorner: -1e9, cheerUntil: 0 });
  const chance = (p) => Math.random() < p, score = (m) => [0, 1].map((s) => m.shots.filter((x) => x.how === "goal" && x.side === s).length + m.list.filter((x) => x.kind === "own" && x.side === s).length);
  const inHalf2 = (m) => (m.starts.length > 1 ? m.t - m.starts[1] : -1);

  // a fast break: a club wins the ball in its own half and has it well into the other one within five seconds. About 8 a match, 1 or 2 end in a shot.
  function breaking(m) {
    if (m.holder === null || m.t - m.won < 1200 || m.t - m.won > 5000 || m.won - S.broke < 15000) return false;
    const a = m.ball(m.won), b = m.ball(m.t), d = m.way(m.holder); return !!a && !!b && a[0] * d < 0 && b[0] * d > 12;
  }
  function events(m) {
    const from = S.t, hit = (t) => t > from && t <= m.t, t = m.t;
    // the ends of the halves
    if (m.ends > S.ends) {
      S.ends = m.ends; S.fast = null; const [h, a] = S.goals = score(m), nil = !(h + a);
      if (m.ends === 1) say([pick(nil && chance(0.6) ? "halfNil" : "half"), pick(nil && chance(0.5) ? "half2Nil" : "half2")], 92, "half", t, 6);
      else { const k = nil ? "endNil" : h === a ? "endDraw" : Math.abs(h - a) >= 4 ? "endBig" : "endWon"; say([pick(k), pick(k + "2"), pick("bye")], 92, "end", t, 8); }
      return;
    }
    const g = [...m.shots.filter((s) => s.how === "goal" && hit(s.end)), ...m.list.filter((x) => x.kind === "own" && hit(x.t))].pop();
    if (g) {
      const was = S.goals, now = S.goals = score(m), late = inHalf2(m) > 2.4e5, lead = now[g.side] - now[1 - g.side], quick = S.fast && t - S.fast.t < 14000, far = g.kind ? 0 : Math.hypot(50 - g.x, g.y);
      let a, b; if (g.kind === "own") [a, b] = ["own", "ownB"]; else if (late && lead === 1) [a, b] = ["goalLate", "lateB"]; else if (lead === 0) [a, b] = ["goalLevel", was[0] + was[1] && late ? "levelB" : "after"];
      else if (far > 27) [a, b] = ["goalFar", "after"]; else if (quick) [a, b] = ["goalFast", "after"]; else [a, b] = [now[0] + now[1] >= 5 && chance(0.5) ? "goalMany" : "goal", "after"];
      const one = pick(a), two = one[0] === "B" ? pick("after2") : pick(b), third = chance(0.45) ? pick("after2", ["M", "G"].filter((k) => k !== one[0] && k !== two[0])) : null;
      S.fast = null; S.talk = t; say([one, two, third], 100, a, t, 4); return;
    }
    const s = m.shots.filter((x) => x.how !== "goal" && hit(x.end)).pop();
    if (s) {
      const k = s.how === "saved" ? "saved" : s.how === "wide" ? "wide" : "block"; S.fast = null; S.talk = t;
      if (k !== "block" || chance(0.7)) say([pick(k), k === "wide" && chance(0.25) ? pick("kick6") : null], k === "block" ? 48 : 56, k, t); return;
    }
    const c = m.list.filter((x) => (x.kind === "corner" || x.kind === "offside") && hit(x.t)).pop();
    if (c && (c.kind === "offside" || t - S.lastCorner > 45000)) { if (c.kind === "corner") S.lastCorner = t; S.fast = null; say([pick(c.kind)], 44, c.kind, t); return; }
    if (m.starts.length > S.starts) { const first = !S.starts; S.starts = m.starts.length; if (m.starts.length > 1) say([pick("second")], 60, "second", t, 5); else if (first && !line) say([pick("kick")], 30, "kick", t); return; }
    // fast break, and what became of it
    if (S.fast) {
      const dead = m.holder !== null && m.holder !== S.fast.side;
      if (S.fast.open && dead && m.t - S.fast.t < 9000) { S.fast.open = false; if (chance(0.5)) say([pick("fizz")], 20, "fizz", t); }
      else if (S.fast.open && !S.fast.more && !line && m.t - S.fast.t > 1500 && m.holder === S.fast.side) { S.fast.more = true; if (chance(0.7)) say([pick(chance(0.45) ? "fastB" : "fast")], 50, "fast", t); }
      if (m.t - S.fast.t > 15000) S.fast = null;
    } else if (breaking(m)) { S.broke = t; S.fast = { t, side: m.holder, open: true }; say([pick("fast")], 50, "fast", t, 1); }
  }
  function idle(m) {
    if (line || queue.length || m.ends > 0 && m.starts.length < 2 || m.ends > 1 || !m.starts.length || performance.now() - quiet < S.calm) return;
    const t = m.t, [h, a] = S.goals, h2 = inHalf2(m), b = m.ball(t), deep = m.holder !== null && b && b[0] * m.way(m.holder) > 20;
    S.calm = 8000 + Math.random() * 8000;
    if (h2 > 2.3e5 && Math.abs(h - a) < 2 && chance(0.6)) return void say([pick(Math.abs(h - a) === 1 && chance(0.5) ? "lateOne" : "late")], 12, "late", t);
    if (deep) return void say([pick("press")], 10, "press", t);
    const [x, y] = m.held, top = x > y ? 0 : 1, half = m.starts.length;
    if (x + y > 90000 && Math.max(x, y) / (x + y) > 0.62 && S.most !== half) { S.most = half; return void say([pick(!S.goals[top] && chance(0.5) ? "mostNil" : "most")], 10, "most", t); }
    if (t - S.talk > 45000 && chance(0.6)) { S.talk = t; const g = L.talk.map((l, i) => i).sort((p, q) => (used["talk" + p] || 0) - (used["talk" + q] || 0)), i = g[Math.floor(Math.random() * 4)]; used["talk" + i] = ++turn; save(USED, used); return void say(L.talk[i], 8, "talk", t); }
    say([pick(S.flip++ % 2 ? "teach" : "build")], 8, "fill", t);
  }
  const speed = () => parseInt($("speed")?.textContent, 10) || 1;
  function tick() {
    button(); const m = O.on && wanted() ? window.__sbxSocCast?.seen?.() : null; paintFaces(!!m);
    if (!m) { if (S) { S = null; hush(); } return; }
    const w = performance.now();
    if (!S || S.m !== m.id) {
      if (S) hush(); S = fresh(m); S.goals = score(m);
      // at the start: hello from all three. Coming in later: they just carry on.
      if (m.t < m.kick + 3000 && speed() <= 2) { S.starts = m.starts.length ? 1 : 0; say([pick("open"), pick(chance(0.5) ? "openB" : "openC")], 30, "open", m.t, 5); }
      return;
    }
    const dt = m.t - S.t, real = (w - S.w) * speed();
    if (dt < -40 || dt > real + 1800) { hush(); S = Object.assign(fresh(m), { goals: score(m), calm: 2500 }); return; }   // the slider moved
    if (speed() > 2) { if (line) hush(); S = Object.assign(fresh(m), { goals: score(m) }); return; }                    // too quick to talk over
    S.w = w; if (!dt) { queue = queue.filter((q) => q.pr >= 90); return; }                                              // paused: the line being said may finish
    events(m); S.t = m.t; idle(m);
  }

  // ── the Booth button and its little menu, beside the other soccer buttons ──
  let b = null, menu = null, from = null, lit = null;   // from: what opened the menu, the button or the faces
  const CSS = `#sbx-boothm{position:absolute;z-index:5;display:flex;gap:4px;padding:6px;background:#0f1a3a;border:1px solid #40528c;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.45)}#sbx-boothm[hidden]{display:none}
#match #sbx-boothm button{all:unset;box-sizing:border-box;cursor:pointer;color:#fff;background:#22336a;border:1px solid #40528c;border-radius:6px;padding:8px 10px;font:600 13px/1.2 Arial,sans-serif}#match #sbx-boothm button:hover{background:#30447f}
#match #sbx-boothm button[aria-checked=true]{background:#f5b301;border-color:#f5b301;color:#111}#match #sbx-boothm button:focus-visible{outline:2px solid #fff;outline-offset:1px}`;
  function paintBtn() { if (!b) return; const s = (O.on ? "on" : "") + (line ? line.k : ""); if (s === lit) return; lit = s; b.setAttribute("aria-pressed", String(!!O.on)); b.title = "The soccer booth: Miles, Boots and Gunnar call the match out loud" + (line && O.on ? `. Talking now: ${WHO[line.k].n}` : ""); }
  function set(v) {
    O.on = !!v; if (v) O.vol = v; save(KEY, O); hush(); dress(); paintBtn(); tick(); if (menu && !menu.hidden) place(); if (!v) { S = null; return; }
    SS.resume(); say([pick("openB", ["B"])], 30, "hello", 0);   // so you hear the volume, and the browser lets the page talk
  }
  const dress = () => { if (menu) for (const x of menu.children) x.setAttribute("aria-checked", String(x.v === (O.on ? O.vol : ""))); };
  const place = () => { const m = $("match"), r = (from?.offsetParent ? from : b).getBoundingClientRect(), o = m.getBoundingClientRect(); menu.style.top = r.bottom - o.top + 5 + "px"; menu.style.left = Math.max(0, Math.min(r.left - o.left, o.width - menu.offsetWidth)) + "px"; };
  function toggle(shut, by) {
    if (!shut) from = by || b;
    const m = $("match");
    if (!menu) {
      const s = document.createElement("style"); s.textContent = CSS; document.head.append(s);
      menu = document.createElement("div"); menu.id = "sbx-boothm"; menu.hidden = true; menu.setAttribute("role", "radiogroup"); menu.setAttribute("aria-label", "Soccer booth");
      for (const [v, n] of [["", "Off"], ["quiet", "Quiet"], ["medium", "Medium"], ["loud", "Loud"]]) { const x = document.createElement("button"); x.type = "button"; x.textContent = n; x.v = v; x.setAttribute("role", "radio"); x.onclick = () => set(v); menu.append(x); }
      document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== b && !faces?.contains(e.target)) toggle(true); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { toggle(true); (from?.offsetParent ? from : b).focus({ preventScroll: true }); } });
      addEventListener("resize", () => toggle(true)); addEventListener("hashchange", () => toggle(true));
    }
    const up = !shut && menu.hidden; if (m && menu.parentNode !== m) m.append(menu); menu.hidden = !up; b.setAttribute("aria-expanded", String(up)); if (!up) return;
    if (getComputedStyle(m).position === "static") m.style.position = "relative";
    dress(); place();
  }
  function button() {
    const slot = $("sbx-sc-slot") || document.querySelector("#match .bar"); if (!slot || !wanted()) { if (menu) menu.hidden = true; return b?.remove(); }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "sbx-boothb"; b.textContent = "Booth"; b.onclick = () => toggle(); b.setAttribute("aria-haspopup", "true"); b.setAttribute("aria-expanded", "false"); paintBtn(); }
    if (slot.lastElementChild !== b) slot.append(b);   // always after the others
  }
  // ── the faces ── small, in the scoreboard's own line under the score, only while the booth is on. Never on or beside the pitch. The one talking lights up.
  const ART = window.__sbxSocBoothArt, ROW = ["M", "B", "G"], calm = matchMedia("(prefers-reduced-motion: reduce)"); let faces = null, blink = 0, who = 0;
  function put(i, f) { const c = faces.children[i]; if (c.f === f) return; c.f = f; c.style.backgroundPosition = `${-f * 38}px ${-i * 38}px`; }   // 0 listen 1 talk 2 mouth wide 3 big moment 4 mouth half 5 blink 6 look 7 laugh
  function paintFaces(show) {
    const k = $("ticker"); if (!ART || !k) return;
    if (!show) { if (faces?.parentNode) { faces.remove(); k.classList.remove("sbx-bf"); } return; }
    if (!faces) {
      const s = document.createElement("style"); s.textContent = FACE; document.head.append(s);
      faces = document.createElement("div"); faces.id = "sbx-boothf"; faces.tabIndex = 0; faces.setAttribute("role", "button"); faces.setAttribute("aria-haspopup", "true"); faces.setAttribute("aria-label", "In the booth: Miles, Boots and Gunnar. Volume and off");
      faces.onclick = () => toggle(false, faces); faces.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(false, faces); } };
      for (const x of ROW) { const c = document.createElement("i"); c.title = { M: "Miles Upfield", B: "Boots Tackett", G: "Gunnar Nettles" }[x]; c.style.backgroundImage = `url(${ART})`; faces.append(c); }
    }
    if (faces.parentNode !== k) { k.append(faces); k.classList.add("sbx-bf"); }
    const t = performance.now(), on = line ? ROW.indexOf(line.k) : -1; if (t > blink + 160) { blink = t + 1200 + Math.random() * 2500; who = Math.floor(Math.random() * 3); }
    ROW.forEach((x, i) => {
      const c = faces.children[i], me = i === on; if (c.classList.contains("on") !== me) c.classList.toggle("on", me);
      if (me) put(i, calm.matches ? 1 : line.pr >= 99 ? [3, 2, 3, 1][Math.floor(t / 150) % 4] : [1, 4, 2, 0, 1, 4][Math.floor(t / 150) % 6]);
      else if (on >= 0 && line.pr === 100) put(i, 3); else if (!calm.matches && who === i && t > blink) put(i, 5); else put(i, 0);
    });
  }
  const FACE = `#ticker.sbx-bf{min-height:42px;box-sizing:border-box}#sbx-boothf{position:absolute;left:12px;top:50%;transform:translateY(-50%);display:flex;gap:4px;cursor:pointer}#sbx-boothf:focus-visible{outline:2px solid #fff;outline-offset:2px}
#sbx-boothf i{width:38px;height:38px;box-sizing:content-box;margin:0;border:0;background-size:304px 114px;background-color:#22336a;border-radius:8px 8px 0 0;opacity:.62;flex:none}#sbx-boothf i.on{opacity:1;background-color:#3b49a8;box-shadow:0 3px 0 #ffd34d}
#ticker.sbx-bf>.sbx-sbl{left:148px;max-width:calc(35% - 132px)}
@media (max-width:760px){#ticker.sbx-bf{flex-wrap:wrap}#sbx-boothf{position:static;transform:none;flex:0 0 100%;justify-content:center;order:-2;margin-bottom:4px}}`;
  window.__sbxSocBooth = { get on() { return { ...O }; }, get said() { return said; }, get talking() { return line && WHO[line.k].n; } };
  const start = () => { SS.getVoices(); addEventListener("pagehide", () => SS.cancel()); tick(); setInterval(tick, 150); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();

// ✅ Finish training + the training report, soccer (Benton, Jan 2 2027: "A proper finish training and training report for soccer ST and DT").
// One Finish button in both trainers. What it does:
//  1. Holds the practice still, so nobody spends another TP while you read.
//  2. Waits for the last reps to reach SmallBall. SmallBall's page sends its own reps in batches, before and after you press; this only watches them go.
//  3. Reads your club from SmallBall once more and shows what each man gained, the TP he used and the time. Baseball's report, with soccer's nine skills:
//     Simple (numbers only, the one that opens) or Pictures (Benton, Dec 26: numbers first, pictures one press away).
//  "Keep training" lets the men go on from exactly where they stood. "Done" opens your club page with SmallBall's own link.
// A session runs from when you open the trainer for a club until Done, and lives in this tab only (sessionStorage sbx-soc-fin). Away from the trainer 30 minutes = a new one.
// READ ONLY: one GET of your own club when the trainer opens, one or two when you finish. Never sends training, never moves a man, never changes a lineup.
// Off: sbx-features socfin = false, or "off": ["socfin"] in docs/soccer/flip.json. Test: scripts/soccer-finish-test.mjs
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocFin) return;
  const SK = [["runPower", "RUN", "Running", "🏃"], ["kickPower", "KIK", "Kicking", "🦵"], ["aim", "AIM", "Aiming", "🎯"], ["dribble", "DRB", "Dribbling", "⚽"], ["drive", "DRV", "Driving", "💨"], ["intercept", "INT", "Intercepting", "🛡"], ["reaction", "REA", "Reaction", "⚡"], ["jumpSkill", "JMP", "Jumping", "⬆️"], ["catchSkill", "CAT", "Catching", "🧤"]];
  const TIER = ["#6b7280", "#a16207", "#cbd5e1", "#a3e635", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#facc15"];
  const KEY = "sbx-soc-fin", GAP = 30 * 6e4, $ = (id) => document.getElementById(id), zz = (n) => new Promise((r) => setTimeout(r, n));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), last = (n) => String(n).trim().split(/\s+/).pop();
  const jget = (st, k) => { try { const v = JSON.parse(st.getItem(k) || "null"); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; } };
  const wanted = () => jget(localStorage, "sbx-features").socfin !== false && !(jget(localStorage, "sbx-sport").off || []).includes("socfin");
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const open = () => { const t = $("training"); return location.hash === "#/training" && !!t && !t.hidden; };
  const clubId = () => { let v = $("pickclub")?.value; if (!v) try { v = localStorage.getItem("smallball-soccer-last-club"); } catch (_) {} return /^\d+$/.test(v || "") ? String(v) : ""; };
  const one = (v) => Math.round(v * 10) / 10, num = (v) => one(Math.abs(v)).toFixed(1), sg = (v) => (v > 0 ? "+" : "−") + num(v);

  // ── watching SmallBall's own saves go out: how many are on their way, and what it took or turned down ──
  let fly = 0, lastSave = 0; const own = window.fetch;
  window.fetch = function (u, o) {
    const p = own.apply(this, arguments);
    try {
      const m = /\/soccer\/api\/clubs\/(\d+)\/train$/.exec(String(u && u.url || u).split("?")[0]);
      if (m && o && o.method === "POST") {
        const pts = JSON.parse(o.body).points || []; fly++;
        const end = (ok) => { fly--; lastSave = Date.now(); const s = S[m[1]]; if (!s) return; for (const q of pts) { const n = +q.n || 0; if (ok) s.took[q.man] = (s.took[q.man] || 0) + n; else s.no += n; } };
        p.then((r) => end(r.ok), () => end(false));
      }
    } catch (_) {}
    return p;
  };

  // ── sessions: what every man had when the trainer opened ──
  const S = jget(sessionStorage, KEY); let reading = "", tryAt = 0, savedAt = 0;
  const keep = () => { savedAt = Date.now(); try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };
  async function club(id) {
    const r = await own.call(window, "/soccer/api/clubs/" + Number(id), { credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status));
    const d = await r.json(); if (!d || !d.club || !Array.isArray(d.men) || !d.men.length) throw new Error("shape");
    return { name: String(d.club.name ?? ""), shirt: /^#[0-9a-f]{3,8}$/i.test(d.club.kit?.shirt || "") ? d.club.kit.shirt : "#1d4fb8", men: d.men.map((m, i) => ({ id: String(m.man_id), no: +m.number || i + 1, name: String(m.name ?? ""), tp: +m.tp || 0, r: m.reps == null ? null : +m.reps, s: SK.map(([k]) => +(m.skill || {})[k] || 0) })) };
  }
  async function begin(id) {
    if (reading === id || Date.now() < tryAt) return; reading = id; const at = Date.now();
    try { const c = await club(id), men = {}; for (const m of c.men) men[m.id] = { s: m.s, r: m.r, tp: m.tp }; S[id] = { at, seen: Date.now(), men, took: {}, no: 0 }; keep(); } catch (_) { tryAt = Date.now() + 5000; }
    reading = "";
  }

  // ── holding the practice still: the page's field simply isn't moved on. Everyone stays where he is, and the page sends what he has earned so far ──
  let still = false; const held = new WeakSet();
  function hold(f) { if (!f || held.has(f) || typeof f.step !== "function") return; held.add(f); const step = f.step; f.step = function (...a) { if (!still) return step.apply(this, a); }; }

  // ── the sums ──
  const star = (s) => Math.max(1, Math.ceil(s.slice(0, 7).reduce((a, b) => a + b, 0) / 70 - 1e-9));   // SmallBall's own: the average of the seven outfield skills, rounded up to the next ten
  function sums(c, s) {
    const W = { name: c.name, shirt: c.shirt, men: [], cu: SK.map(() => 0), cd: SK.map(() => 0), up: 0, down: 0, tp: 0, big: [], no: s.no, mins: Math.max(1, Math.round((Date.now() - s.at) / 6e4)) };
    for (const m of c.men) {
      const b = s.men[m.id]; if (!b) continue; const g = m.s.map((v, i) => one(v - b.s[i])), up = g.reduce((a, v) => a + Math.max(0, v), 0), down = g.reduce((a, v) => a + Math.max(0, -v), 0);
      const reps = m.r != null && b.r != null && m.r >= b.r ? m.r - b.r : s.took[m.id] || 0, tp = Math.round(reps);   // one rep = one TP. SmallBall counts his reps itself
      g.forEach((v, i) => { if (v > 0) W.cu[i] += v; else W.cd[i] -= v; }); W.up += up; W.down += down; W.tp += tp;
      const a = star(b.s), z = star(m.s); if (z > a) W.big.push([200 + z, z + "★", "<b>" + esc(m.name) + "</b> is now " + z + "★", z]);
      m.s.forEach((v, i) => { const t = Math.floor(v / 10); if (t > Math.floor(b.s[i] / 10) && t >= 4) W.big.push([v, String(t * 10), "<b>" + esc(m.name) + "</b> " + (t === 10 ? "maxed " : "reached " + t * 10 + " ") + SK[i][2], t]); });
      W.men.push({ ...m, was: b.s, g, up, down, used: tp, left: Math.max(0, Math.floor(m.tp)) });
    }
    W.big.sort((a, b) => b[0] - a[0]); W.did = W.men.filter((m) => m.up || m.used); W.sat = W.men.filter((m) => !(m.up || m.used)); return W;
  }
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
  const mark = (W) => (W.k ? '<p class="sfin-mk">' + tptSay(W.k, W.us) + "</p>" : "");
  const order = (W, k) => W.did.slice().sort((a, b) => (k < 0 ? 0 : b.g[k] - a.g[k]) || b.up - a.up);
  const r100 = (g, tp) => (tp >= 5 ? (g / tp * 100).toFixed(1) : "–"), per = (g, tp, a, b) => (tp >= 5 ? a + r100(g, tp) + b : "");   // skill gained for every 100 TP; under 5 TP says nothing
  const text = (W) => "📋 Training report · " + W.name + " (soccer)\n" + W.did.length + " men · " + W.tp + " TP used · +" + num(W.up) + " skill" + per(W.up, W.tp, " · ", " per 100 TP") + (W.down >= .05 ? " · −" + num(W.down) + " slipped" : "") + " · " + W.mins + " min\n" + (W.k ? tptSay(W.k, W.us) + "\n" : "") +
    order(W, -1).map((m) => "• " + m.name + (m.used ? " (" + m.used + " TP" + per(m.up, m.used, ", ", " per 100") + ")" : "") + ": " + (m.g.map((v, i) => v ? SK[i][2] + " " + Math.floor(m.was[i]) + "→" + Math.floor(m.s[i]) + " (" + sg(v) + ")" : "").filter(Boolean).join(", ") || "no change yet")).join("\n");

  // ── Simple ──
  function simple(W, k) {
    const cnt = {}; W.men.forEach((m) => { const l = last(m.name); cnt[l] = (cnt[l] || 0) + 1; }); const short = (m) => (cnt[last(m.name)] > 1 ? m.name.trim()[0] + ". " : "") + last(m.name);
    const nil = SK.map((_, i) => !W.did.some((m) => m.g[i])), td = (v, i, c = "") => '<td class="' + (v > 0 ? "gn" : "rd") + c + (nil[i] ? " nil" : "") + '">' + (v ? '<i class="pl">' + (v > 0 ? "+" : "") + "</i>" + (v < 0 ? "−" : "") + num(v) : "") + "</td>";
    return '<p class="sum"><b class="gn">+' + num(W.up) + "</b> skill for <b>" + W.tp + "</b> TP" + per(W.up, W.tp, " · <b>", "</b> per 100 TP") + (W.down >= .05 ? " · −" + num(W.down) + " slipped" : "") + "</p>" + mark(W) +
      '<table><thead><tr><th></th>' + SK.map(([, a, n], i) => '<th class="' + (nil[i] ? "nil" : "") + '"><button type="button" data-k="' + i + '" aria-pressed="' + (k === i) + '" aria-label="Sort by ' + n + '" title="' + n + ": put the men who gained most first\">" + a + "</button></th>").join("") + '<th>Total</th><th><i class="pl">TP used</i><i class="ab">TP</i></th><th title="Skill gained for every 100 TP used"><i class="pl">Per 100 TP</i><i class="ab">/100</i></th><th class="lf">TP left</th></tr></thead><tbody>' +
      order(W, k).map((m) => '<tr><td title="' + esc(m.name) + '"><i class="pl">' + esc(m.name) + '</i><i class="ab">' + esc(short(m)) + "</i></td>" + m.g.map((v, i) => td(v, i)).join("") + td(m.up, -1, " tl") + "<td>" + m.used + "</td><td>" + r100(m.up, m.used) + '</td><td class="lf">' + m.left + "</td></tr>").join("") +
      '<tr class="cl"><td>Club</td>' + W.cu.map((v, i) => td(v, i)).join("") + td(W.up, -1) + "<td>" + W.tp + "</td><td>" + r100(W.up, W.tp) + '</td><td class="lf"></td></tr></tbody></table>' +
      (W.sat.length ? '<p class="no">Didn\'t train: ' + W.sat.map((m) => esc(m.name) + " (" + m.left + " TP)").join(", ") + "</p>" : "");
  }
  // ── Pictures ──
  function pics(W, k, all) {
    const top = order(W, -1).filter((m) => m.up).slice(0, 3), hi = Math.max(.1, ...W.cu), few = all ? 99 : innerWidth <= 820 ? 2 : 4;
    const shirt = (m, x = "") => '<span class="sh' + x + '"><svg viewBox="0 0 48 44" aria-hidden="true"><path d="M16 2 2 9l5 12 6-3v24h22V18l6 3 5-12L32 2c-2 5-14 5-16 0Z" fill="' + W.shirt + '" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/></svg><b>' + m.no + "</b></span>";
    const step = (m, n) => m ? '<div class="st p' + n + '">' + shirt(m) + "<div><b>" + esc(m.name) + "</b><em>+" + num(m.up) + "</em></div></div>" : "<div></div>", ring = (n) => '<span class="ring" style="--p:' + Math.min(100, n) + '" title="' + n + ' TP left"><span>' + n + "<small>TP</small></span></span>";
    const bar = (m, i) => { const v = m.s[i], o = m.was[i], x = m.g[i], t = Math.min(9, Math.floor(v / 10)) * 10, pc = (n) => Math.max(0, Math.min(100, (n - t) * 10)), a = pc(Math.min(o, v)), b = pc(Math.max(o, v));   // from one ten to the next
      return '<div class="b' + (x < 0 ? " lo" : "") + '" title="' + SK[i][2] + ": " + num(o) + " → " + num(v) + '"><i>' + SK[i][3] + '</i><div class="tr" style="--c:' + TIER[t / 10] + '"><u style="width:' + a + '%"></u><u class="' + (x > 0 ? "ad" : "ls") + '" style="left:' + a + "%;width:" + Math.max(1.5, b - a) + '%"></u><span>' + SK[i][2] + " " + Math.floor(v) + "<s>" + (t + 10) + "</s></span></div><b>" + sg(x) + "</b></div>"; };
    return mark(W) + '<div class="sfin-hero"><div class="bx pb"><div class="tt">Grew the most<span>' + W.did.length + " of " + W.men.length + ' trained</span></div><div class="pod">' + step(top[1], 2) + step(top[0], 1) + step(top[2], 3) + '</div></div><div class="bx"><div class="tt">Your club today<span><b>+' + num(W.up) + "</b> for " + W.tp + " TP" + per(W.up, W.tp, " · ", " per 100") + '</span></div><div class="cols">' +
      SK.map(([, a, n, e], i) => '<button type="button" data-k="' + i + '" aria-pressed="' + (k === i) + '" title="Put the men who gained most ' + n + ' first"><span class="up">' + (W.cu[i] ? "+" + num(W.cu[i]) : "") + '<u style="height:' + Math.round(W.cu[i] / hi * 78) + '%"></u></span><span class="ic">' + e + "</span><small>" + a + "</small></button>").join("") + "</div></div></div>" +
      (W.big.length ? '<div class="big">' + W.big.slice(0, few).map((x) => '<span style="--c:' + TIER[x[3]] + '"><i>' + x[1] + "</i><span>" + x[2] + "</span></span>").join("") + (W.big.length > few ? '<button type="button" class="bt" data-all>+ ' + (W.big.length - few) + " more</button>" : "") + "</div>" : "") +
      '<p class="key"><span><i style="background:#22c55e"></i>Gained</span>' + (W.down ? '<span><i style="background:#b91c1c"></i>Slipped</span>' : "") + "<span>A full bar = the next ten</span></p>" +
      '<div class="g">' + order(W, k).map((m) => '<div class="m">' + shirt(m) + '<div class="n"><b>' + esc(m.name) + "</b>" + (m.up ? "<em>+" + num(m.up) + "</em> " : "") + "<small>" + m.used + " TP used" + per(m.up, m.used, "<br>", " per 100 TP") + "</small></div>" + ring(m.left) + '<div class="bars">' + (m.g.map((x, i) => [x, i]).filter((z) => z[0]).sort((a, b) => (a[1] === k ? -1 : b[1] === k ? 1 : b[0] - a[0])).map((z) => bar(m, z[1])).join("") || "<small>No change yet</small>") + "</div></div>").join("") + "</div>" +
      (W.sat.length ? '<div class="zz"><b>😴 Didn\'t train</b>' + W.sat.map((m) => "<span>" + shirt(m, " s") + esc(m.name) + " <small>" + m.left + " TP</small></span>").join("") + "</div>" : "");
  }

  // ── the report ──
  let ov = null, back = null;
  function close(go) {
    if (!ov) return; ov.remove(); ov = null; if (go) { location.hash = go; for (let i = 1; i < 40; i++) setTimeout(() => { if (still && !ov && !open()) still = false; }, i * 50); setTimeout(() => { if (!ov) still = false; }, 2100); } else still = false;
    if (!go && back?.isConnected) back.focus({ preventScroll: true }); back = null;
  }
  async function finish() {
    const id = clubId(), t = T(); if (ov || !open() || !t?.club) return; back = document.activeElement;
    hold(t.field); still = true; const t0 = Date.now(); css();
    const me = ov = document.createElement("div"); ov.id = "sbx-sfin"; ov.innerHTML = '<div class="box sim" role="dialog" aria-modal="true" aria-label="Training report" tabindex="-1"><h3>✅ Training report</h3><p class="wait" role="status">Saving the last reps with SmallBall…</p></div>'; document.body.append(ov); const box = ov.firstChild; box.focus({ preventScroll: true });
    try { if (document.fullscreenElement) await document.exitFullscreen(); } catch (_) {}
    // the page counts up reps four times a second, and sends the next batch half a second after the last. Quiet for over a second = all of it is in
    while (me === ov && Date.now() - t0 < 15000 && (fly > 0 || Date.now() - Math.max(t0, lastSave) < 1100)) await zz(100);
    const late = fly > 0, s = S[id]; let c = null; for (let i = 0; i < 3 && me === ov && !c; i++) { try { c = await club(id); } catch (_) { await zz(900); } }
    if (me !== ov) return;
    const acts = (x) => '<div class="acts"><p class="msg" role="status"></p>' + x + '<button type="button" class="bt" data-a="on">▶ Keep training</button><button type="button" class="bt go" data-a="done">✅ Done</button></div>';
    const wire = () => { box.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a; if (a === "on") return close(); if (a === "copy") return copy(); if (S[id]) { delete S[id]; keep(); } const p = $("dtauto"); if (p?.getAttribute("aria-pressed") === "true") p.click(); close(a === "done" ? "#/club/" + id : a === "log" ? "#/log/gains/" + id : "#/lineup"); }; };
    let W = null; const say = (x) => { const m = box.querySelector(".msg"); if (m) m.textContent = x; }, copy = () => { try { navigator.clipboard.writeText(text(W)).then(() => say("Copied. Paste it anywhere."), () => say("Your browser wouldn't let the kit copy.")); } catch (_) { say("Your browser wouldn't let the kit copy."); } };
    const top = (x) => '<button type="button" class="x" data-a="on" aria-label="Close and keep training" title="Close and keep training">✕</button><h3>✅ Training report</h3>' + x;
    wire();
    if (!c || !s) { box.innerHTML = top('<p class="wait">' + (c ? "The kit didn't get to read your club when the trainer opened, so it can't tell what changed this time." : "SmallBall didn't answer, so the report can't be shown right now.") + " What your men trained is saved by SmallBall as usual.</p>" + acts("")); box.querySelector('[data-a="done"]').focus(); return; }
    W = sums(c, s); W.us = arcUsual(((jget(localStorage, "sbx-soc-log").c || {})[id] || {}).a || [], s.at); W.k = tptMark(W.us, W.up, W.tp); let k = -1, all = false, pic = false; try { pic = localStorage.getItem("sbx-wu-view") === "pics"; } catch (_) {}
    box.innerHTML = top('<div class="hd"><span>' + esc(W.name) + " · " + W.mins + ' min in the trainer</span><span class="sw" role="group" aria-label="How to show the report"><button type="button" data-v="">Simple</button><button type="button" data-v="pics">Pictures</button></span></div>' +
      (W.no || late ? '<p class="sfin-warn">' + (late ? "SmallBall is still saving, so the last few reps may be missing here." : "SmallBall turned down " + W.no + " rep" + (W.no === 1 ? "" : "s") + " this time. These numbers are what it did save.") + "</p>" : "") + '<div class="bd"></div>' +
      acts('<button type="button" class="bt" data-a="copy">📋 Copy</button>' + (document.documentElement.hasAttribute("data-sbx-slogon") ? '<button type="button" class="bt" data-a="log">🏭 Gains & Loss</button>' : "") + '<button type="button" class="bt" data-a="lu">🧩 My lineup</button>'));
    const bd = box.querySelector(".bd"), draw = () => { box.classList.toggle("sim", !pic); for (const b of box.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", String((b.dataset.v === "pics") === pic)); bd.innerHTML = !W.did.length ? '<p class="wait">Nobody trained this time.</p>' : pic ? pics(W, k, all) : simple(W, k); };
    box.addEventListener("click", (e) => { const v = e.target.closest("[data-v]"), b = e.target.closest("[data-k]"); if (v) { pic = v.dataset.v === "pics"; try { localStorage.setItem("sbx-wu-view", pic ? "pics" : "simple"); } catch (_) {} draw(); } else if (b) { const n = b.dataset.k; k = k === +n ? -1 : +n; draw(); bd.querySelector('[data-k="' + n + '"]')?.focus({ preventScroll: true }); } else if (e.target.closest("[data-all]")) { all = true; draw(); } });
    draw(); box.querySelector('[data-a="done"]').focus({ preventScroll: true });
  }
  addEventListener("keydown", (e) => { if (!ov) return; e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "Tab") { const l = [...ov.querySelectorAll("button")]; if (!l.length) return e.preventDefault(); const i = l.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } } }, true);
  addEventListener("hashchange", () => { if (ov && location.hash !== "#/training") close(); });

  // ── the button: the bar over the field (top bar in the Deluxe Trainer and on phones). Those bars are redrawn often, so it is put back each time, before anything is painted ──
  const seen = new WeakSet(), watch = new MutationObserver(() => place());
  function place() {
    const on = wanted() && open() && !!T()?.club?.men?.length, sst = document.documentElement.classList.contains("sbx-sst"), dt = $("training")?.classList.contains("dtx");
    const at = !on ? null : sst ? $("sst-bar") || (dt ? $("sst-dtb") : $("sst-ctl")) : document.querySelector(dt ? "#training .dtrow" : "#training > .bar"); let b = $("sbx-sfinb");
    if (!at) { b?.remove(); return; } css(); if (!b) { b = document.createElement("button"); b.id = "sbx-sfinb"; b.type = "button"; b.title = "Save, stop and see what everyone gained"; b.setAttribute("aria-label", "Finish training"); b.innerHTML = '<i>✅</i><span>Finish<em> training</em></span>'; b.addEventListener("click", (e) => { e.stopPropagation(); finish(); }); }
    const nx = at.id === "sst-ctl" ? null : at.querySelector(':scope > :is([data-do="dtx"],[data-do="head"],#tomatch)'); if (b.parentElement !== at || b.nextElementSibling !== nx) at.insertBefore(b, nx);
    if (!seen.has(at)) { seen.add(at); watch.observe(at, { childList: true }); }
  }
  function tick() {
    if (wanted() && open() && T()?.club) {
      hold(T().field); const id = clubId(), s = S[id], n = Date.now();
      if (id) { if (!s || n - s.seen > GAP) begin(id); else { s.seen = n; if (n - savedAt > 5000) keep(); } }
    }
    place();
  }

  function css() {
    if ($("sbx-sfin-css")) return; const st = document.createElement("style"); st.id = "sbx-sfin-css"; const B = "#sbx-sfin "; st.textContent = `
#training #sbx-sfinb{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;display:flex;align-items:center;justify-content:center;gap:5px;min-height:36px;padding:0 13px;border-radius:9px;background:#15803d;border:1px solid #4ade80;color:#fff;font:800 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap}#training #sbx-sfinb:hover{background:#16a34a}#training #sbx-sfinb:focus-visible{outline:3px solid #f5b301;outline-offset:2px}#training #sbx-sfinb :is(i,em){font-style:normal}
#training #sst-ctl #sbx-sfinb{flex:1.35 1 0;min-width:0;border-radius:12px;padding:0 6px;font-size:12.5px}#training #sst-bar #sbx-sfinb{margin-left:auto;min-height:40px;padding:0 11px;border-radius:10px}#training #sst-bar #sbx-sfinb em{display:none}#training #sst-bar #sbx-sfinb+button{margin-left:0}
@media (max-width:1400px){#training #sst-ctl #sbx-sfinb em{display:none}}@media (max-width:380px){#training #sst-bar{gap:6px}#training #sst-bar #sbx-sfinb i{display:none}}
#sbx-sfin{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(3,7,18,.72);font:15px/1.4 system-ui,sans-serif;color:#f4ebd9;text-align:left}#sbx-sfin *{box-sizing:border-box}${B}:is(i,em,s,u){font-style:normal;text-decoration:none}
${B}.box{position:relative;width:min(1080px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;background:#111a2e;border:1px solid #2b3654;border-radius:16px;padding:18px 20px 0;outline:0;box-shadow:0 20px 60px #000a}${B}.box.sim{width:min(900px,100%)}
${B}h3{all:unset;display:block;font:800 21px/1.25 system-ui,sans-serif;color:#f4ebd9;margin:0 44px 8px 0}${B}p{margin:0 0 10px;color:#cbd5e1}${B}button{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation}${B}button:focus-visible{outline:2px solid #fde68a;outline-offset:2px}${B}.x{position:absolute;right:10px;top:10px;width:42px;height:42px;text-align:center;font-size:18px;border-radius:10px;color:#f4ebd9}${B}.x:hover{background:#2b3654}
${B}.wait{padding:10px 0 16px;font-size:16px}${B}.sfin-warn{padding:8px 12px;border-radius:10px;background:#3a3010;color:#fde68a}${B}.hd{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:0 0 10px;color:#cbd5e1}
${B}.sw{display:inline-flex;background:#1b2540;border-radius:999px;padding:3px}${B}.sw button{padding:9px 14px;font:700 14px/1.2 system-ui,sans-serif;color:#f4ebd9;border-radius:999px}${B}.sw button[aria-pressed="true"]{background:#f4ebd9;color:#111a2e}
${B}.acts{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:8px;margin:12px -20px 0;padding:10px 20px 14px;background:#111a2e;border-top:1px solid #2b3654}${B}.msg{margin:0 auto 0 0}${B}.bt{padding:11px 15px;border-radius:10px;background:#2b3654;color:#f4ebd9;font:700 14px/1.2 system-ui,sans-serif;text-align:center}${B}.bt:hover{background:#34446a}${B}.bt.go{background:#15803d;color:#fff}${B}.bt.go:hover{background:#16a34a}
${B}.sfin-mk{display:inline-block;padding:7px 12px;border-radius:10px;background:#2b3654;color:#f4ebd9;font-size:14px;font-weight:700}${B}.sum{font-size:16px}${B}.sum b{color:#f4ebd9}${B}.sum b.gn{font-size:24px;color:#7ee081}${B}table{width:100%;margin:0;border:0;border-collapse:collapse;background:none;font:15px/1.4 system-ui,sans-serif;font-variant-numeric:tabular-nums}${B}:is(tr,thead,tbody){background:none;border:0}${B}:is(th,td){position:static;padding:7px 5px;text-align:right;border:0;border-bottom:1px solid #2b3654;white-space:nowrap;background:none;color:#cbd5e1;text-transform:none;letter-spacing:0}${B}:is(th,td):first-child{text-align:left;padding-left:0;font-weight:700;color:#f4ebd9;max-width:190px;overflow:hidden;text-overflow:ellipsis}
${B}th,${B}th button{font:600 13px/1.4 system-ui,sans-serif;color:#cbd5e1}${B}th button{padding:6px 0}${B}th button[aria-pressed="true"]{color:#fde68a;text-decoration:underline}${B}td.gn{color:#7ee081}${B}td.rd{color:#fca5a5}${B}td.tl{font-weight:800}${B}tr.cl td{border-top:2px solid #cbd5e1;border-bottom:0;font-weight:800}${B}.ab{display:none}${B}.no{margin:12px 0 0;font-size:14px}
${B}:is(.sfin-hero,.big,.key,.g,.cols){min-height:0;text-shadow:none;border:0;background:none}${B}.sfin-hero{margin:0;padding:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:12px}${B}.bx{background:#1b2540;border-radius:14px;padding:12px;min-width:0}${B}.pb{display:flex;flex-direction:column;overflow:hidden}${B}.tt{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font:800 14px/1.2 system-ui,sans-serif;color:#cbd5e1}${B}.tt b{font-size:24px;color:#7ee081}
${B}.sh{position:relative;display:grid;place-items:center;width:64px;height:58px}${B}.sh svg{width:100%;height:100%;display:block}${B}.sh b{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:900 19px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}${B}.sh.s{width:32px;height:29px}${B}.sh.s b{font-size:11px}
${B}.pod{display:grid;grid-template-columns:1fr 1.15fr 1fr;align-items:end;gap:6px;margin:auto 0 -12px;padding-top:10px}${B}.st{text-align:center;min-width:0}${B}.st .sh{margin:0 auto 4px}${B}.p1 .sh{width:82px;height:75px}${B}.st>div{border-radius:10px 10px 0 0;padding:8px 4px;background:#2b3654;border-top:4px solid #ca8a04}${B}.p1>div{min-height:86px}${B}.p2>div{min-height:70px;border-top-color:#94a3b8}${B}.p3>div{min-height:58px;border-top-color:#b45309}${B}.st>div b{display:block;font-size:14px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${B}.st em{display:block;font:800 20px/1.2 system-ui,sans-serif;color:#7ee081}
${B}.cols{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px;margin-top:10px}${B}.cols button{display:flex;flex-direction:column;align-items:center;border-radius:10px;padding:4px 1px;min-width:0}${B}.cols button[aria-pressed="true"]{background:#2b3654}${B}.up{height:128px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;width:100%;border-bottom:2px solid #cbd5e1;font:900 14px/1.3 system-ui,sans-serif;color:#7ee081}${B}.up u{display:block;width:70%;border-radius:6px 6px 0 0;background:#22c55e;opacity:.8;min-height:2px}${B}.ic{font-size:20px;line-height:1.5}${B}.cols small{font-size:11px;color:#cbd5e1}
${B}.big{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}${B}.big>span{display:flex;align-items:center;gap:8px;background:#1b2540;border-radius:999px;padding:4px 14px 4px 4px;font-size:13px;line-height:1.2}${B}.big i{font:800 14px/30px system-ui,sans-serif;min-width:30px;height:30px;text-align:center;border-radius:999px;background:color-mix(in srgb,var(--c) 55%,#2b3654);color:#fff}
${B}.key{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;margin:14px 0 8px;font-size:13px}${B}.key i{display:inline-block;width:20px;height:10px;border-radius:3px;margin-right:5px}${B}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
${B}.m{background:#1b2540;border-radius:14px;padding:10px 12px;display:grid;grid-template-columns:54px minmax(0,1fr) 50px;gap:4px 10px;align-items:center;align-content:start}${B}.m>.sh{width:54px;height:49px}${B}.n b{display:block;font-size:16px;line-height:1.15}${B}.n em{font:900 20px/1.2 system-ui,sans-serif;color:#7ee081}${B}.box small{color:#cbd5e1}${B}.ring{width:50px;height:50px;border-radius:50%;background:radial-gradient(closest-side,#1b2540 68%,transparent 70%),conic-gradient(#22c55e calc(var(--p)*1%),#2b3654 0);display:grid;place-content:center;text-align:center;font:900 15px/1 system-ui,sans-serif}${B}.ring small{display:block;font:700 12px/1 system-ui,sans-serif}
${B}.bars{grid-column:1/-1;display:grid;gap:7px;margin-top:4px}${B}.b{display:grid;grid-template-columns:24px minmax(0,1fr) 46px;gap:0 6px;align-items:center}${B}.b>i{font-size:17px;text-align:center}${B}.b>b{font-size:15px;color:#7ee081;text-align:right}${B}.b.lo>b{color:#fca5a5}${B}.tr{position:relative;height:20px;border-radius:7px;background:#0f172a;overflow:hidden}${B}.tr u{position:absolute;top:0;bottom:0;left:0;background:color-mix(in srgb,var(--c) 50%,#2b3654)}${B}.tr u.ad{background:#22c55e;opacity:.85}${B}.tr u.ls{background:#b91c1c}${B}.tr span{position:absolute;inset:0;display:flex;justify-content:space-between;align-items:center;padding:0 7px;font:800 13px/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000}
${B}.zz{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:12px;background:#1b2540;border-radius:14px;padding:8px 12px}${B}.zz>span{display:flex;align-items:center;gap:6px;font-size:14px}
@media (max-width:820px){${B}.sfin-hero{grid-template-columns:minmax(0,1fr)}${B}.up{height:96px;font-size:11.5px}${B}.cols{gap:2px}${B}.cols small{font-size:10px}${B}.g{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){#sbx-sfin{padding:8px}${B}.box{padding:14px 12px 0}${B}.acts{margin:10px -12px 0;padding:8px 12px calc(10px + env(safe-area-inset-bottom));gap:6px}${B}.acts .bt{flex:1 1 30%;padding:12px 6px;white-space:nowrap}${B}.msg{flex:1 0 100%}${B}.msg:empty{display:none}${B}.pl,${B}:is(th,td).lf,${B}.nil{display:none}${B}.ab{display:inline}${B}table{font-size:12.5px}${B}:is(th,td){padding:8px 1px}${B}:is(th,td):first-child{max-width:74px}${B}th,${B}th button{font-size:11.5px}}`;
    document.head.append(st);
  }
  window.__sbxSocFin = { tick, finish, get still() { return still; }, get session() { return S[clubId()] || null; } };
  tick(); setInterval(() => { if (!document.hidden) tick(); }, 500); addEventListener("pagehide", keep);
  new MutationObserver(tick).observe($("training") || document.body, { attributes: true, attributeFilter: ["hidden", "class"] });
})();

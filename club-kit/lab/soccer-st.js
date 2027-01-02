// ⚽ ST++ for soccer (Benton, Jan 1 2027: "Let's work on the next steps to bringing the full looks match from baseball St++. And this things Basically unusable
// on mobile"). Soccer's Standard Trainer laid out like baseball's ST++. On a computer: your club on the left, drills, buttons and the whole field in the
// middle, one Trainer's Assistant panel on the right (Benton, Jan 1: "Need to scroll down to see field, kinda chaotic still"). On a phone it all fits one screen.
//  - Everyone rests when the trainer opens (Benton, Jan 1: "Need to default men to rest all on open"); a switch in the settings turns that off.
//  - It only lays out and presses SmallBall's own things: the field, its buttons and its station buttons stay the page's own, hidden where this shows the same.
//  - Matches and every other page are left alone. Off switch: sbx-features.socst = false.
//  - DT++ (Benton, Jan 1: "Try to train a team and pick up any bugs we could smooth out and the. Work on DT++"): the same layout for the Deluxe Trainer, with its own
//    eleven stations. Fixes what was wrong there: Close covered RestAll and Positions on phones and iPads, the page slid sideways, and the field and the men never
//    fit one screen. ClipBoard, AutoTrain and the rest are still SmallBall's own buttons. Off switch: sbx-features.socdt = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocSt) return;
  const $ = (id) => document.getElementById(id), R = document.documentElement;
  const SK = [["runPower", "RUN", "Running"], ["kickPower", "KIK", "Kicking"], ["aim", "AIM", "Aiming"], ["dribble", "DRB", "Dribbling"], ["drive", "DRV", "Driving"], ["intercept", "INT", "Intercepting"], ["reaction", "REA", "Reaction"], ["jumpSkill", "JMP", "Jumping"], ["catchSkill", "CAT", "Catching"]];
  const TIER = ["#6b7280", "#a16207", "#cbd5e1", "#a3e635", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#facc15"], col = (v) => TIER[Math.max(0, Math.min(10, Math.floor(v / 10)))];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), last = (n) => n.trim().split(/\s+/).pop();
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socst !== false; } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const t = $("training"); return !!t && !t.hidden && !!t.querySelector(".yard.st") && !t.classList.contains("dtx"); };
  const isDT = () => { const t = $("training"); try { if (JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socdt === false) return false; } catch (_) {} return !!t && !t.hidden && t.classList.contains("dtx"); };
  const press = (id) => { const b = $(id); if (b && !b.disabled) b.click(); };
  const phone = () => Math.min(innerWidth, screen.width || innerWidth) < 1000, A = () => isDT() ? DX : window.__sbxSocDrills || null;
  let tab = "drill", lastPick = -1, lastDrill = "", was = false, arm = 0, open = false, head = false, full = false, busy = false, ses = null, chip = "";

  // ---- the Deluxe Trainer's own stations: id, icon, name, skills, how many fit (SmallBall's own numbers), color
  const DS = [["goal", "🧤", "Goal", ["jumpSkill", "catchSkill"], 1, "#ffa45c"], ["shot", "🎯", "Shots", ["aim", "kickPower"], 15, "#ffd34d"], ["play", "⚽", "Passing circle", ["kickPower", "aim", "intercept"], 15, "#5cc8ff"], ["drive", "🛡", "Keep the ball", ["drive", "dribble", "intercept"], 15, "#ff9ad5"], ["dribble1", "🔶", "Cones, left", ["dribble", "drive"], 1, "#fb923c"], ["dribble2", "🔶", "Cones, right", ["dribble", "drive"], 1, "#fdba74"], ["wall", "🧱", "Wall", ["kickPower", "aim"], 15, "#c4b5fd"], ["kick", "🚀", "Long kick", ["kickPower", "aim"], 1, "#fca5a5"], ["catch", "💥", "Ball cannon", ["intercept"], 3, "#86efac"], ["react", "⚡", "Quick feet", ["reaction"], 3, "#fde047"], ["run", "🏃", "Track", ["runPower"], 15, "#f0abfc"]];
  const DX = { picking: true, aim: "shot", note: "", last: false, id: "dt",
    slots: () => { const t = T(), at = t.club.men.map((_, i) => t.field.station(i)); return DS.map(([v, icon, name, reps, max, c]) => ({ v, icon, name, reps, max, col: c, men: at.flatMap((s, i) => s === v ? [i] : []) })); },
    spot: (i) => { const s = T().field.station(i); return s === "rest" ? "" : s; },
    place(i, v) { const t = T(), m = t.club.men[i], z = DX.slots().find((x) => x.v === v); DX.note = ""; if (!m) return false;
      if (z && !z.men.includes(i)) { if (m.tp < 1) { DX.note = last(m.name) + " has no TP left. Let him rest."; return false; } if (z.men.length >= z.max) { DX.note = `${z.name} is full (${z.max === 1 ? "one man" : z.max + " men"}). Take someone out first.`; return false; } }
      const s = document.querySelector(`#dtsquad [data-send="${i}"]`); if (v !== "rest" && s) { s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); } else { const b = document.querySelector(`#dtsquad [data-rest="${i}"]`); b && v === "rest" ? b.click() : t.field.go(i, v); }
      later(); return true; },
    pick(i) { if (DX.spot(i) === DX.aim) return DX.place(i, "rest"); return DX.place(i, DX.aim); },
    fill() { DX.note = ""; press("dtpos"); later(); }, clear() { DX.note = ""; press("dtrest"); later(); }, again() {},
    guide: () => ({ name: "Stations", tip: "Every station trains its own skills.", use: ["Pick a station, then the men you want there. Press a man again to rest him.", "Positions sends everyone to a station at once.", "ClipBoard plans each man's day, ten balls to a man. AutoTrain then moves the men for you."] }) };

  // ---- this practice: what each man had when the trainer opened, TP spent and skills gained since
  const key = (c) => c.name + "|" + c.men.map((m) => m.name).join();
  function session(c) {
    const k = key(c); if (ses?.k !== k) ses = { k, at: Date.now(), spent: 0, log: [], men: c.men.map((m) => ({ s: { ...m.skill }, tp: m.tp, f: Object.fromEntries(SK.map(([x]) => [x, Math.floor(m.skill[x])])) })) };
    c.men.forEach((m, i) => { const o = ses.men[i]; if (m.tp < o.tp) ses.spent += o.tp - m.tp; o.tp = m.tp;
      for (const [x, , nm] of SK) { const f = Math.floor(m.skill[x]); if (f > o.f[x]) ses.log.unshift([m.name, nm, f]); o.f[x] = f; } });
    ses.log.length = Math.min(ses.log.length, 12);
  }
  const up = (m, i, x) => m.skill[x] - ses.men[i].s[x], gain = (m, i) => SK.reduce((a, [x]) => a + up(m, i, x), 0);
  // where a man is, in words: his group when a drill is on
  const where = (i) => { const s = T().field.station(i), v = A()?.picking && A().spot(i), z = v && A().slots().find((x) => x.v === v); return z ? z.name : s === "goal" ? "Goal" : s === "rest" ? "Resting" : isDT() ? "Waiting for a station" : "Open play"; };
  // the places you can send him
  const spots = () => [...(A() ? A().slots().map((z) => [z.v, z.icon, z.name]) : [["goal", "🧤", "Goal"], ["play", "⚽", "Open play"]]), ["rest", "😴", "Rest"]];
  function send(to) {
    const t = T(), i = t.ground.selected; if (!(i >= 0)) return;
    if (A()) A().place(i, to); else document.querySelector(`#stations [data-s="${to}"]`)?.click(); later();
  }
  const later = () => setTimeout(draw, 250);

  // how big the men are drawn. SmallBall keeps them the same size on every screen, so on a phone's small field they look huge. Large = SmallBall's own
  const SZ = [["S", "Small", 1.05], ["M", "Medium", 1.5], ["L", "Large", 2]];
  const size = () => { let v = ""; try { v = localStorage.getItem("sbx-socsz") || ""; } catch (_) {} return SZ.find((z) => z[0] === v) || SZ[innerWidth < 600 || innerHeight < 500 ? 0 : 2]; };
  function men(g, k) {
    try { if (k === 2) { if (g._sz) { g._sz = 0; g.native = true; g.men = 1; } return; }
      const w = g.canvas.getBoundingClientRect().width; if (!w) return; g._sz = k; g.native = false; g.men = k * Math.max(1, Math.round(g.canvas.width / w)) / g.base(); } catch (_) {}
  }

  // 🥧 baseball's TP pies and gold selector (Benton, Jan 1: "bringing same rotating tp pies and selector icons over from baseball"). SmallBall's own field only turns a
  // pie under the man you picked; here every man has one, and the picked man also gets the gold ring and the bobbing arrow. Drawn on the grass, straight after
  // SmallBall's field picture and before any man, so nothing ever covers a player. Numbers are the same TP SmallBall uses. Off: sbx-socpies = "0".
  const piesOn = () => { try { return localStorage.getItem("sbx-socpies") !== "0"; } catch (_) { return true; } };
  let pieOn = piesOn();
  function pies(g, f, e, tp, subs) {
    const c = g.g, W = g.canvas.width, b = g.canvas.getBoundingClientRect(); if (!b.width) return;
    const d = W / b.width, I = g.menNow || g.men || 1, rr = Math.max(11 * I, 13 * Math.max(1, Math.round(d)) / g.k), turn = (e / 2400 % 1) * Math.PI * 2 - Math.PI / 2, ph = (Math.sin(e / 180) + 1) / 2, n = window.trainer?.club?.men?.length || 15;
    const arc = (R0, fill, line, w) => { c.beginPath(); c.arc(0, 0, R0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } };
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => (f.who(a) === g.selected) - (f.who(b) === g.selected));   // the picked man's ring goes on top of the others' pies
    for (const i of order) {
      const at = g.at(f, i); if (!at) continue; const q = g.client(at[0], at[1]), x = ((q[0] - b.left) * d - g.ox) / g.k, y = ((q[1] - b.top) * d - g.oy) / g.k;
      const man = f.who(i), p = Math.max(0, Math.min(1, (+tp(man) || 0) / 100)), sel = man === g.selected; if (!isFinite(x) || !isFinite(y)) continue;
      c.save(); c.translate(x, y - .5); c.scale(1, .5); c.globalAlpha = .92; arc(rr * 1.1, "rgba(0,0,0,.45)");
      if (p >= .01) { c.fillStyle = p > .3 ? "#3fbf5a" : "#e7b43a"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, rr, turn, turn + Math.PI * 2 * p); c.closePath(); c.fill(); } else arc(rr * .93, "", "#ff8a2a", rr * .14);
      if (!sel && subs?.has?.(man)) arc(rr * 1.1, "", "rgba(120,180,255,.95)", rr * .13);   // SmallBall's blue mark for the four on the bench, as a rim round the pie
      if (sel) { const R1 = rr * (1.28 + .14 * ph); c.globalAlpha = 1; c.shadowColor = "rgba(255,215,60,.95)"; c.shadowBlur = (10 + 8 * ph) * d; arc(R1, "", "#ffd23a", rr * (.25 + .1 * ph)); c.shadowBlur = 0; arc(R1, "", "#fff", rr * .085); }
      c.restore();
      if (sel) { const k = Math.max(I, 1.1 * d / g.k), top = y - 27 * I - 8 - (g.tag ? 30 * d / g.k : 12) - (4 + 5 * ph) * k; c.save(); c.translate(x, top); c.scale(.8 * k, .8 * k); c.fillStyle = "#ffd23a"; c.strokeStyle = "rgba(60,30,0,.85)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.lineTo(0, 2); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    }
  }
  const pied = new WeakSet(), NONE = new Set();
  function pieHook(g) {
    if (!g || pied.has(g) || typeof g.draw !== "function" || typeof g.at !== "function" || typeof g.client !== "function" || !g.g) return; pied.add(g); const dr = g.draw;
    g.draw = function (f, e, nm, al, tp, ...a) {
      if (!pieOn || typeof tp !== "function") return dr.call(this, f, e, nm, al, tp, ...a);
      const c = this.g, pic = this.painting, subs = this.bench; let done = false;
      c.drawImage = function (im, ...z) { CanvasRenderingContext2D.prototype.drawImage.call(c, im, ...z); if (!done && im === pic) { done = true; delete c.drawImage; try { pies(g, f, e, tp, subs); g.bench = NONE; } catch (_) {} } };
      try { return dr.call(this, f, e, nm, al, tp, ...a); } finally { delete c.drawImage; this.bench = subs; }
    };
  }

  const restOpen = () => { try { return localStorage.getItem("sbx-socrest") !== "0"; } catch (_) { return true; } };
  // the trainer just opened: everyone to the rest area, once. Coming back from the Deluxe Trainer doesn't count as opening
  function opening(t, on) {
    const pg = $("training"), vis = !!pg && !pg.hidden && !!pg.getClientRects().length; if (!vis) { was = false; arm = 0; return; }
    if (!was) { was = true; arm = on && restOpen() && !document.fullscreenElement ? Date.now() + 15000 : 0; }
    if (!arm || !on) return; if (Date.now() > arm) { arm = 0; return; }
    const f = t.field; if (f.ready === false || !f.openAct) return;
    arm = 0; t.club.men.forEach((m, i) => { if (f.station(i) !== "rest") f.go(i, "rest"); }); later();
  }

  // on the Drill tab a tap on a man puts him in the station you're filling. On the other tabs it opens his card
  const picking = () => !!A() && tab === "drill" && (phone() || !open), target = () => A().slots().find((z) => z.v === A().aim) || A().slots()[0], left = (z) => z.max > 5 ? `${z.men.length}` : `${z.men.length}/${z.max}`;
  const act = {
    size: () => { const n = SZ[(SZ.indexOf(size()) + 2) % 3][0]; try { localStorage.setItem("sbx-socsz", n); } catch (_) {} },
    tab: (v) => { tab = v; if (v === "drill") T().pick(-1); if (!phone()) open = false; }, aim: (v) => { A().aim = v; }, out: (v) => { A().place(+v, "rest"); }, again: () => A().again(),
    man: (v) => { const t = T(), i = +v; if (picking()) return A().pick(i); t.pick(t.ground.selected === i ? -1 : i); }, send, more: () => { open = !open; }, head: () => { head = !head; if (head) scrollTo(0, 0); },
    boots: () => { const a = window.__sbxSocDrills; if (a) a.boots = !a.boots; },
    pies: () => { pieOn = !piesOn(); try { localStorage.setItem("sbx-socpies", pieOn ? "1" : "0"); } catch (_) {} },
    full: () => { full = !full; }, restopen: () => { const v = restOpen(); try { localStorage.setItem("sbx-socrest", v ? "0" : "1"); } catch (_) {} }, go: (v) => { location.hash = v; }, rot: () => window.__sbxSocDrills?.rotate?.(), pos: () => DX.fill(), auto: () => press("dtauto"), clip: () => press("dtclip"), fs: () => press("dtfs"), dtx: () => { open = false; press("dtclose"); }, next: () => press("dtnextclub"), mine: () => document.querySelector(`#dtsquad [data-auto="${T().ground.selected}"]`)?.click(), rest: () => A()?.picking ? A().clear() : press("restall"), all: () => A() ? A().fill() : press("fill"), press,
    speed: () => { const b = [...document.querySelectorAll("#sbx-socspd [data-x]")], n = b.findIndex((x) => x.getAttribute("aria-pressed") === "true"); b[(n + 1) % b.length]?.click(); },
    match: () => press("tomatch")
  };

  // ---- pieces
  const nm = (k) => SK.find((x) => x[0] === k)[2];
  const sendBtns = (sel) => spots().map(([v, e, n]) => `<button data-do="send" data-v="${v}"${sel < 0 ? " disabled" : ""}><i>${e}</i><span>${esc(n)}</span></button>`).join("");
  // who is going, what each station trains, and how to use the drill
  const guide = (c, ph) => { const a = A(), g = a?.guide(); if (!g) return `<p class="hint">Pick a man, then send him where you want him.</p>`;
    const tap = ph ? "Tap" : "Click", n = a.note, z0 = target(), none = a.slots().every((z) => !z.men.length);
    const tip = !a.picking ? (none ? `Everyone is resting. Press Send all, or ${tap.toLowerCase()} the men you want out there.` : "") : z0.men.length >= z0.max ? "" : `${ph ? "Tap" : "Click"} men ${ph ? "below" : "on the left"} for ${z0.name}${z0.max > 1 && z0.max < 15 ? ` (up to ${z0.max})` : ""}.`;
    const quick = a.picking && !isDT() ? `<div class="qk"><button data-do="all">⚡ ${none ? "Pick for me" : "Fill the rest"}</button>${a.last ? `<button data-do="again">↩ Same men as last time</button>` : ""}</div>` : "";
    const how = `<h6>How to use it</h6><ol>${g.use.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>`;
    const cards = a.slots().map((z) => `<div class="pl${z.v === a.aim ? " on" : ""}" style="--c:${z.col}"><button class="ph" data-do="aim" data-v="${z.v}" aria-pressed="${z.v === a.aim}"><b>${z.icon} ${esc(z.name)}</b><strong>${left(z)}</strong></button><div class="rp">${z.reps.length ? z.reps.map((k) => `<em>${nm(k)}</em>`).join("") : "<small>No training, no TP spent</small>"}</div>${z.men.length ? `<div class="who">${z.men.map((i) => `<button data-do="out" data-v="${i}" aria-label="Take ${esc(c.men[i].name)} out">${esc(last(c.men[i].name))} ✕</button>`).join("")}</div>` : ""}</div>`).join("");
    return `<div class="gd">${n ? `<p class="say">📣 ${esc(n)}</p>` : tip ? `<p class="say">👉 ${esc(tip)}</p>` : ""}${ph ? quick + `<h5>${esc(g.name)}</h5>` + how : `<h5>${esc(g.name)}</h5><p>${esc(g.tip)}</p><h6>Who’s going</h6>${quick}${cards}${how}`}</div>`; };
  const board = (c, sel, ph) => {
    const tabs = [["drill", isDT() ? "📍 Stations" : "📖 Drill"], ["man", "🪪 Man card"], ["skill", ph ? "📊 Skills" : "📊 Skill board"], ["gain", "📈 Gains"]].map(([v, n]) => `<button data-do="tab" data-v="${v}" aria-pressed="${(ph || !open) && tab === v}">${n}</button>`).join("");
    let b;
    if (!ph && open) b = `<div class="sets">${sets()}</div>`;
    else if (tab === "drill") b = guide(c, ph);
    else if (tab === "man" && sel >= 0) {
      const m = c.men[sel], tp = Math.round(m.tp);
      b = `<div class="mc"><div class="ml"><div class="mh"><b>${esc(m.name)}</b><span>${esc(where(sel))}</span></div><div class="mg">${SK.map(([x, sh, n]) => { const g = Math.floor(m.skill[x]) - Math.floor(ses.men[sel].s[x]); return `<div style="--c:${col(m.skill[x])}" title="${n}"><u><i>${n}</i><i>${sh}</i></u><b>${Math.floor(m.skill[x])}${g > 0 ? `<s>+${g}</s>` : ""}</b></div>`; }).join("")}</div></div><div class="ring" style="--p:${tp}"><div><b>${tp}</b><small>TP LEFT</small></div></div></div>${ph ? "" : `<h5>📍 Send him to</h5><div class="to">${sendBtns(sel)}</div><p>Or carry him there on the field.</p>${isDT() ? day(sel) : ""}`}`;
    } else if (tab === "man") b = `<p class="hint">${ph ? "Tap" : "Click"} a man on the field or in the list to see his card.</p>`;
    else {
      const g = tab === "gain";
      b = `<table><thead><tr><th>Man</th>${SK.map(([, sh, n]) => `<th title="${n}">${sh}</th>`).join("")}<th>${g ? "ALL" : "TP"}</th></tr></thead><tbody>${c.men.map((m, i) => `<tr data-do="man" data-v="${i}"${i === sel ? ' class="on"' : ""}><td><i>${i + 1}</i>${esc(m.name)}</td>${SK.map(([x]) => { const d = up(m, i, x); return g ? `<td class="${d > .004 ? "up" : "no"}">${d > .004 ? "+" + d.toFixed(1) : "·"}</td>` : `<td style="color:color-mix(in srgb,${col(m.skill[x])} 78%,#fff)">${Math.floor(m.skill[x])}</td>`; }).join("")}<td class="tl">${g ? "+" + gain(m, i).toFixed(1) : Math.round(m.tp)}</td></tr>`).join("")}</tbody></table>${g && !ph ? log() : ""}`;
    }
    return `${ph ? "" : `<h4 class="tah">🧰 TRAINER’S ASSISTANT<button class="set" data-do="more" aria-expanded="${open}">⚙️ Trainer settings ${open ? "▴" : "▾"}</button></h4>`}<div class="tabs">${tabs}</div><div class="bd">${b}</div>`;
  };
  // his ten balls for the day, from SmallBall's ClipBoard
  const day = (i) => { const d = document.querySelector(`#dtsquad tr[data-m="${i}"] .dots`), n = d ? d.querySelectorAll(".y,.g,.now").length : 0; return `<h5>📋 His day on the ClipBoard</h5><div class="dots">${d ? d.innerHTML : ""}</div><p>${n ? n + " of 10 balls dealt." : "No balls dealt yet, so AutoTrain skips him."}</p><div class="to"><button data-do="clip">📋 Open his ClipBoard</button><button data-do="mine">🤖 Back to his plan</button></div>`; };
  const menRow = (c, sel, wide) => { const a = A(), pk = picking(), zs = a ? a.slots() : []; return c.men.map((m, i) => { const tp = Math.round(m.tp), r = T().field.station(i) === "rest", z = (a?.picking || pk) && zs.find((x) => x.men.includes(i)), at = `data-do="man" data-v="${i}" aria-pressed="${pk ? !!z && z.v === a.aim : i === sel}"`, st = z ? `;--c:${z.col}` : ""; return wide
    ? `<button class="rw${tp < 15 ? " low" : ""}${z ? " in" : ""}" ${at} style="--p:${tp}%${st}"><b>${r && !z ? "😴 " : ""}${esc(z && a.picking ? m.name.trim()[0] + ". " + last(m.name) : m.name)}</b>${z && a.picking ? `<em>${esc(z.name)}</em>` : ""}<span>${tp}</span></button>`
    : `<button class="mn${tp < 15 ? " low" : ""}${r && !z && !pk ? " r" : ""}${z ? " in" : ""}" ${at} style="${st.slice(1)}"><span class="pie" style="--p:${tp}"><i>${tp}</i></span><b>${esc(last(m.name))}</b></button>`; }).join(""); };
  const gains = () => ses.log.length;
  const log = () => `<h4>📜 SKILL LOG<span>${gains()} gain${gains() === 1 ? "" : "s"}</span></h4>${ses.log.length ? ses.log.map(([n, s, v]) => `<p class="lg"><b>${esc(last(n))}</b> ${s} <em>${v}</em></p>`).join("") : "<p>Every gain lands here as it happens.</p>"}`;
  const pressed = (id) => $(id)?.getAttribute("aria-pressed") === "true";
  const speed = () => document.querySelector('#sbx-socspd [aria-pressed="true"]')?.textContent || "1×";
  const resting = (c) => c.men.every((m, i) => T().field.station(i) === "rest");
  const canTurn = () => { const d = A()?.on; return !!d && ["shoot", "ring", "three"].includes(d.id); };
  const ctl = (c, ph) => { const r = resting(c), b = (d, e, n, x = "") => `<button data-do="${d}"${x}><i>${e}</i><span>${n}</span></button>`;
    if (isDT()) { const au = pressed("dtauto"), pos = b("pos", "📋", "Positions", r ? ' class="go"' : ""), rs = b("rest", "😴", "Rest all", r ? " disabled" : ""), at = b("auto", "🤖", au ? "Auto on" : "AutoTrain", ` aria-pressed="${au}"`), cb = b("clip", "🗒", "ClipBoard"), s = b("speed", "⏩", speed() + " speed"); return ph ? pos + rs + at + cb + s + b("more", "⋯", "More", ` aria-expanded="${open}"`) : pos + rs + at + cb + s + b("fs", "⛶", "Full screen"); }
    const a0 = window.__sbxSocDrills, bt = a0 && a0.id === "open" ? b("boots", "👟", "Boots Off", ` aria-pressed="${a0.boots}" title="Running and Reaction earn nothing and cost no TP"`) : "";   // in the drills those two are off anyway
    const turn = canTurn() ? b("rot", "🔄", "Rotate") : "", go = r ? (A()?.picking ? b("all", "⚡", "Pick for me", ' class="go"') : b("all", "🏃", "Send all", ' class="go"')) : b("rest", "😴", "Rest all"), sp = b("speed", "⏩", speed() + " speed");
    return ph ? turn + sp + go + bt + b("match", "🏟", "Match") + b("size", "🧍", "Size " + size()[0], ` aria-label="Player size: ${size()[1]}"`) + b("more", "⋯", "More", ` aria-expanded="${open}"`) : go + turn + sp + bt + b("full", full ? "↩" : "↔", full ? "Exit wide" : "Full width") + b("match", "🏟", "Match"); };
  const sets = () => { const row = (id, e, n, tip, tog) => { const b = $(id); return !b || b.hidden ? "" : `<button data-do="press" data-v="${id}"${tog ? ` aria-pressed="${pressed(id)}"` : ""}><i>${e}</i><span><b>${n}</b><small>${tip}</small></span></button>`; };
    if (isDT()) return row("names", "🏷", "Names", "Names on the field", 1) + row("signs", "🪧", "Signs", "Station names on the grass", 1) + row("sound", "🔊", "Sound", "Kicks and whistles", 1) + row("zoom", "🔍", "Zoom in", "A closer look at the field", 1) + `<button data-do="size"><i>🧍</i><span><b>Player size: ${size()[1]}</b><small>Tap to change how big they are</small></span></button>` + row("dtff", "▶▶", "SmallBall’s Fast Forward", "Twice the speed, reps count half", 1) + row("dtlineup", "👕", "Lineup", "Open your lineup page") + (phone() ? row("dtfs", "⛶", "Full screen", "Use the whole screen") : "") + row("mode", "🧰", "Standard Trainer", "Open the other trainer");
    return row("fill", "📋", "Positions", "Everyone to his place") + (phone() ? "" : `<button data-do="size"><i>🧍</i><span><b>Player size: ${size()[1]}</b><small>Tap to change how big they are</small></span></button>`) + (window.__sbxSocDrills ? `<button data-do="boots" aria-pressed="${window.__sbxSocDrills.boots}"><i>👟</i><span><b>Boots Off</b><small>No Running or Reaction, and no TP spent on them. Drills already leave them out</small></span></button>` : "") + `<button data-do="pies" aria-pressed="${piesOn()}"><i>🥧</i><span><b>TP pies</b><small>A turning pie under every man, gold ring on the one you pick</small></span></button>` + `<button data-do="restopen" aria-pressed="${restOpen()}"><i>😴</i><span><b>Start everyone resting</b><small>When the trainer opens</small></span></button>` + row("names", "🏷", "Names", "Names on the field", 1) + row("magnet", "🧲", "Magnet", "Hold it on the field and they run to it", 1) + row("moreballs", "⚽", esc($("moreballs")?.textContent.replace("⚽", "").trim() || "Balls"), "Tap to change how many") + row("sound", "🔊", "Sound", "Kicks and whistles", 1) + row("zoom", "🔍", "Zoom in", "A closer look at the field", 1) + row("mode", "⭐", "Deluxe Trainer", "Open the other trainer") + (phone() ? "" : `<button data-do="go" data-v="#/library"><i>❔</i><span><b>How training works</b><small>SmallBall’s own page</small></span></button>`); };
  // what SmallBall's own board says ("Nobody has the TP to train"...), since that board is hidden here. Its tips stay out
  const says = () => { const e = document.querySelector("#board .stt > div"); return !e || /tip/i.test(e.querySelector("i")?.textContent || "") ? "" : (e.querySelector("span")?.textContent.trim() || "").replace(/^welcome .*/i, ""); };

  // ---- put it on the page. Something you are pressing is never swapped out under your finger
  const put = (el, h) => { if (busy || el._h === h) return; el._h = h; const sc = [...el.querySelectorAll(".bd")].map((x) => x.scrollTop); el.innerHTML = h; el.querySelectorAll(".bd").forEach((x, n) => { x.scrollTop = sc[n] || 0; }); };
  const box = (id, tr) => { let e = $(id); if (!e) { e = document.createElement("div"); e.id = id; e.className = "sst"; tr.append(e); } return e; };
  const IDS = ["sst-dtb", "sst-bar", "sst-top", "sst-ctl", "sst-send", "sst-men", "sst-left", "sst-set"];
  function draw() {
    const t = T(), dtm = isDT(), on = wanted() && (dtm || isST()) && !!t?.club?.men?.length && !!t.field; opening(t, on && !dtm); R.classList.toggle("sbx-sst", on); R.classList.toggle("sst-dt", on && dtm);
    if (!on) { if (isST() && t?.ground) men(t.ground, 2); IDS.forEach((i) => $(i)?.remove()); R.classList.remove("sst-ph", "sst-full", "sst-head"); open = false; return; }
    if (!$("sst-css")) { const s = document.createElement("style"); s.id = "sst-css"; s.textContent = CSS; document.head.append(s); }
    const tr = $("training"), c = t.club, ph = phone(); let sel = t.ground.selected; session(c); men(t.ground, size()[2]);
    R.classList.toggle("sst-ph", ph); R.classList.toggle("sst-full", full && !ph); R.classList.toggle("sst-head", head);
    if (dtm) full = false;
    if (!ph) { const y = dtm ? "66px" : Math.round(tr.getBoundingClientRect().top + (full ? 8 : scrollY)) + "px"; if (R.style.getPropertyValue("--top") !== y) R.style.setProperty("--top", y); }
    if (sel !== lastPick) { if (sel >= 0) tab = "man"; else if (tab === "man") tab = "drill"; lastPick = sel; }
    const dk = (A()?.id || "") + "|" + (A()?.note || ""); if (dk !== lastDrill) { if (lastDrill) { tab = "drill"; if (!ph) open = false; } lastDrill = dk; }
    if (tab === "drill" && sel >= 0) { t.pick(-1); sel = lastPick = -1; }
    put(box("sst-top", tr), board(c, sel, ph)); put(box("sst-ctl", tr), ctl(c, ph));
    const drop = (...a) => a.forEach((i) => $(i)?.remove());
    if (ph) {
      drop("sst-left");
      const av = c.men.reduce((a, m) => a + m.tp, 0) / c.men.length;
      put(box("sst-bar", tr), `<b>${esc(c.name)}</b><span>${Math.round(av)}% TP</span><span>+${c.men.reduce((a, m, i) => a + gain(m, i), 0).toFixed(1)} skill</span>${dtm ? `<button data-do="dtx" aria-label="Close the Deluxe Trainer">✕ Close</button>` : `<button data-do="head" aria-expanded="${head}">${head ? "✕ Close" : "☰ Menu"}</button>`}`);
      put(box("sst-send", tr), picking() ? `<p>Tap a station, then tap your men</p><div>${A().slots().map((z) => `<button class="am" data-do="aim" data-v="${z.v}" aria-pressed="${z.v === A().aim}" style="--c:${z.col}"><i>${z.icon} ${left(z)}</i><span>${esc(z.name)}</span></button>`).join("")}</div>` : `<p>${sel >= 0 ? `Send <b>${esc(c.men[sel].name)}</b> to` : esc(says()) || "Tap a man, then where to send him"}</p><div>${sendBtns(sel)}</div>`);
      put(box("sst-men", tr), menRow(c, sel, false));
    } else {
      drop("sst-bar", "sst-send", "sst-men"); head = false;
const av = c.men.reduce((a, m) => a + m.tp, 0) / c.men.length;
      put(box("sst-left", tr), `${picking() && A().picking ? `<h4 class="aim" style="--c:${target().col}">👉 ${esc(target().name)}<span>${left(target())}</span></h4>` : `<h4>👕 ${esc(c.name.toUpperCase())}<span>${Math.round(av)}% TP</span></h4>`}${menRow(c, sel, true)}`);
    }
    if (dtm && !ph) put(box("sst-dtb", tr), `<b class="br"><i>Deluxe</i> <em>Trainer</em></b><span class="cl"><b>${esc(c.name)}</b><u>${Math.min(10, Math.ceil(c.men.reduce((a, m) => a + SK.slice(0, 7).reduce((n, [k]) => n + Number(m.skill[k]), 0) / 7, 0) / c.men.length / 10))}★</u><small>${esc($("dtnext")?.textContent || "")}</small></span><p>${esc($("dtsay")?.textContent || "")}</p>${$("dtnextclub")?.hidden === false ? `<button data-do="next">Next club: <b>${esc($("dtnextname")?.textContent || "")}</b> ▶</button>` : ""}<button class="x" data-do="dtx" aria-label="Close the Deluxe Trainer">✕ Close</button>`); else drop("sst-dtb");
    const pick = ph && document.querySelector('#sbx-socdr [data-id][aria-pressed="true"]'); if (pick && pick.dataset.id !== chip) { chip = pick.dataset.id; const w = pick.parentElement; w.scrollLeft = pick.offsetLeft - w.offsetLeft - (w.clientWidth - pick.offsetWidth) / 2; }
    if (ph && open) put(box("sst-set", tr), `<h4>⚙️ TRAINER SETTINGS<button data-do="more" aria-label="Close">✕</button></h4><div class="sets">${sets()}</div>`); else drop("sst-set");
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.(".sst [data-do]"); if (!b || b.disabled) { if (open && e.isTrusted && phone() && !e.target.closest?.("#sst-set")) { open = false; draw(); } return; }
    e.stopPropagation(); busy = false; const d = b.dataset.do; act[d]?.(b.dataset.v); if (d === "press" && /^(mode|fill)$/.test(b.dataset.v)) open = false; draw(); later(); }, true);
  addEventListener("pointerdown", (e) => { busy = !!e.target.closest?.(".sst"); }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => setTimeout(() => { busy = false; }, 350), true);
  addEventListener("resize", () => draw()); addEventListener("keydown", (e) => { if (e.key === "Escape" && full && R.classList.contains("sbx-sst")) { full = false; draw(); } });

  const CSS = `
html.sbx-sst:not(.sst-ph){--fw:calc((100vh - var(--top,66px) - 126px)*1.3)}
html.sbx-sst .wrap.game{max-width:1840px;padding-left:10px;padding-right:10px}
html.sbx-sst #training{display:grid;gap:8px;align-items:start;grid-template-columns:220px minmax(0,max(420px,var(--fw))) minmax(340px,1fr);grid-template-rows:auto auto 1fr;grid-template-areas:"l dr r" "l c r" "l f r"}
html.sbx-sst #training>.bar,html.sbx-sst #training>.camp,html.sbx-sst #board,html.sbx-sst #sbx-socspd{display:none!important}
html.sbx-sst #sbx-socdr{grid-area:dr;margin:0!important;padding:8px;border-radius:12px;background:#0b1220;color:#ede6d3;min-width:0}
html.sbx-sst #sbx-socdr button{background:#233150;border-color:#2d3b5e;color:#ede6d3;font-size:13px}html.sbx-sst #sbx-socdr .l{display:none}
html.sbx-sst:not(.sst-ph) #sbx-socdr .r,html.sbx-sst:not(.sst-ph) #sbx-socdr .n{display:none}html.sbx-sst:not(.sst-ph) #sbx-socdr .w{flex-wrap:nowrap;gap:5px;container-type:inline-size}html.sbx-sst:not(.sst-ph) #sbx-socdr .w button{flex:1 1 auto;min-width:0;padding:0 5px;font-size:clamp(11px,2.15cqw,14px);white-space:nowrap}
/* SmallBall's own header in one slim row, so the field fits under it */
html.sbx-sst:not(.sst-ph) #view{display:none!important}html.sbx-sst:not(.sst-ph) .wrap.game{margin-top:6px}
html.sbx-sst:not(.sst-ph) header.top .wrap{padding-top:4px!important;padding-bottom:4px!important;min-height:0!important;flex-wrap:nowrap!important;align-items:center!important;gap:14px!important;max-width:1840px!important}
html.sbx-sst:not(.sst-ph) header.top .logo img{height:40px!important;width:auto!important}html.sbx-sst:not(.sst-ph) header.top .ver{display:none}html.sbx-sst:not(.sst-ph) header.top nav.main{flex:0 1 auto!important;width:auto!important;margin:0 auto!important}html.sbx-sst:not(.sst-ph) header.top .who{flex:0 0 auto!important;width:auto!important;margin:0!important}
html.sbx-sst.sbx-vin:not(.sst-ph) header.top{background:linear-gradient(#cc0000 0 4px,transparent 4px)!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top>.wrap{padding-top:13px!important}
html.sbx-sst.sbx-vin:not(.sst-ph) header.top .logo,html.sbx-sst.sbx-vin:not(.sst-ph) header.top #sbx-sport{order:1!important;margin:0!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top nav#nav.main{order:2!important;flex:0 1 auto!important;flex-wrap:nowrap!important;gap:clamp(8px,1.3vw,22px)!important;margin:0 auto!important;padding:13px 16px!important}html.sbx-sst.sbx-vin:not(.sst-ph) header.top nav#nav.main::before{left:0!important;right:0!important;bottom:0!important;background:linear-gradient(#62975d,#548c56)!important;border-radius:8px}html.sbx-sst.sbx-vin:not(.sst-ph) header.top #who{margin:0!important}
html.sbx-sst .yardrow{grid-area:f;display:block!important;margin:0!important;max-width:none!important;min-width:0}
html.sbx-sst .yard.st{border-radius:10px!important;padding:0!important}html.sbx-sst .yard.st #ground{margin:0!important}
html.sbx-sst .tray{margin-top:8px}html.sbx-sst .tray:has(.trempty){display:none}
.sst,.sst *{box-sizing:border-box}
.sst{background:#0b1220;color:#ede6d3;border-radius:12px;padding:10px;font:600 13px/1.3 Inter,system-ui,sans-serif;min-width:0}
.sst button{all:unset;box-sizing:border-box;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.sst button:focus-visible{outline:3px solid #f5b301;outline-offset:2px}.sst button[disabled]{opacity:.45;cursor:default}
.sst i,.sst u,.sst s,.sst em{font-style:normal;text-decoration:none}
.sst h4,.sst h5{margin:0 0 7px;font:800 13px/1.2 Inter,system-ui,sans-serif;letter-spacing:.05em;color:#ffe08a;display:flex;align-items:center;background:none;clip-path:none;padding:0;text-transform:none}
.sst h4:before,.sst h4:after,.sst h5:before,.sst h5:after{content:none}
.sst h4 span{margin-left:auto;letter-spacing:0;font-weight:600;color:#a89f88}.sst h5{margin:12px 0 5px;font-size:12px;color:#9fb0c8}
.sst p{margin:0 0 8px;color:#b9c3d6}.sst p b{color:#ffe08a}
#sst-top{grid-area:r;padding:10px;background:#0b1220;height:calc(100vh - var(--top,66px) - 10px);min-height:430px;display:flex;flex-direction:column}
#sst-top .tabs{display:flex;gap:5px;margin:0 0 5px;padding:0;border:0;flex:none}#sst-top .tabs button{padding:5px 9px;border-radius:99px;background:#1a2337;color:#cbd5e1;font-weight:700;font-size:12px;white-space:nowrap}#sst-top .tabs button[aria-pressed="true"]{background:#2563eb;color:#fff}
#sst-top .bd{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#c9962b transparent;overscroll-behavior:contain}
#sst-top table{width:100%;border-collapse:collapse;font:700 12px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
#sst-top th{position:sticky;top:0;background:#0b1220;color:#9fb0c8;font-size:10px;padding:1px 2px 3px;text-align:right;border:0}#sst-top td{padding:1.5px 2px;text-align:right;border:0}#sst-top th:first-child,#sst-top td:first-child{text-align:left;white-space:nowrap;color:#fff}
#sst-top td i{display:inline-block;width:16px;color:#7f8fb0;font-size:10px}#sst-top tr{cursor:pointer}#sst-top tbody tr:hover{background:#17213a}#sst-top tr.on{background:#3a3010!important}#sst-top .tl{color:#9bd0ff}#sst-top .up{color:#7dff6a}#sst-top .no{color:#3d4a66}
#training .sst .hint{padding:24px 8px;text-align:center}
#training .sst .mc{display:flex;gap:12px;align-items:center;height:100%}#training .sst .ml{flex:1;min-width:0}#training .sst .mh{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}#training .sst .mh b{font-size:21px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#training .sst .mh span{color:#9fb0c8;white-space:nowrap}
#training .sst .mg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}#training .sst .mg div{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,#0b1222),#0b1222);border:1.5px solid color-mix(in srgb,var(--c) 70%,#0b1222);border-top:4px solid var(--c);border-radius:8px;padding:4px 1px 5px;text-align:center;min-width:0}
#training .sst .mg u{display:block;font-size:10.5px;letter-spacing:-.03em;font-weight:700;color:#fff;overflow:hidden;white-space:nowrap}#training .sst .mg u i+i{display:none}#training .sst .mg b{font:800 20px/1.1 Inter,system-ui,sans-serif;color:color-mix(in srgb,var(--c) 80%,#fff)}#training .sst .mg s{font-size:12px;color:#7dff6a;margin-left:2px}
#training .sst .ring{flex:none;width:104px;height:104px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#22304d 0);display:grid;place-items:center}#training .sst .ring div{width:84%;height:84%;border-radius:50%;background:#0b1222;display:flex;flex-direction:column;align-items:center;justify-content:center}#training .sst .ring b{font-size:34px;line-height:1;color:#fff}#training .sst .ring small{font-size:10px;color:#a7f3c0;letter-spacing:.05em}
#sst-ctl{grid-area:c;display:flex;gap:6px;padding:6px 8px}html:not(.sst-ph) #sst-ctl button{min-height:36px;flex-direction:row;gap:5px;white-space:nowrap;font-size:12.5px}html:not(.sst-ph) #sst-ctl i{font-size:17px}#sst-ctl button{flex:1 1 0;min-width:0;min-height:54px;border-radius:12px;background:#233150;border:1px solid #2d3b5e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:800;font-size:13px;text-align:center}#sst-ctl button:hover{background:#2d3f68}#sst-ctl i{font-size:20px;line-height:1}#sst-ctl .go{background:#16a34a;border-color:#16a34a;color:#fff}
#sst-left{grid-area:l;height:calc(100vh - var(--top,66px) - 10px);min-height:430px;overflow:auto;scrollbar-width:thin;scrollbar-color:#2a3654 transparent}#sst-left h4{font-size:12px}
html:not(.sst-ph) #training .sst .mc{height:auto;margin-bottom:12px}html:not(.sst-ph) #training .sst .mg{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}.sst .tah{white-space:nowrap;flex-wrap:wrap;gap:6px;letter-spacing:0}.sst .gd h5{margin:2px 0 4px;font-size:19px;color:#fff;letter-spacing:0}.sst .gd p{font-size:14px;line-height:1.4}.sst .gd .say{padding:9px 11px;border-radius:9px;background:#14331f;border:1px solid #22a04a;color:#eafff0}
.sst .gd h6{margin:12px 0 5px;font:800 12px/1.2 Inter,system-ui,sans-serif;color:#ffe08a;background:none;padding:0;text-transform:none;letter-spacing:.03em}.sst .gd ol{margin:0;padding:0 0 0 22px;list-style:decimal;color:#e6ebf5;font-size:14px;line-height:1.4}.sst .gd li{margin:0 0 5px}
.sst .pl{padding:8px 9px;margin-bottom:6px;border-radius:10px;background:#141d31;border:2px solid #22304d;border-left:6px solid var(--c)}.sst .pl.on{border-color:var(--c);background:#1c2740}
#training .sst .ph,#training .sst .ph:hover{background:none;color:#fff}#training .sst .ph{display:flex;align-items:center;width:100%;margin-bottom:5px}.sst .ph b{color:#fff;font-size:15px}.sst .ph strong{margin-left:auto;font-size:15px;color:var(--c)}.sst .rp{display:flex;flex-wrap:wrap;gap:4px}.sst .pl em{padding:2px 7px;border-radius:99px;background:#1d3a6b;color:#d6e6ff;font-size:12px}.sst .pl small{color:#9fb0c8}
.sst .who{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}#training .sst .who button{padding:5px 9px;border-radius:8px;background:color-mix(in srgb,var(--c) 22%,#0b1220);color:#fff;font-weight:700}#training .sst .who button:hover{background:#8a1f1f}
.sst .qk{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#training .sst .qk button{padding:8px 12px;border-radius:9px;background:#0f9488;color:#fff;font-weight:800;font-size:13px}#training .sst .qk button:hover{background:#12aa9c}
#training .sst .aim{margin:-4px -4px 6px;padding:6px 8px;border-radius:8px;background:var(--c);color:#111}#training .sst .aim span{color:#111;font-weight:800}
#training .sst .rw em{margin-left:auto;padding:1px 6px;border-radius:5px;background:var(--c);color:#111;font-size:11px;font-weight:800;white-space:nowrap}#training .sst .rw em+span{margin-left:0}#training .sst .rw.in{box-shadow:inset 4px 0 0 var(--c)}#training #sst-men .mn:not([aria-pressed="true"]):hover{background:none;color:inherit}#sst-men .in .pie{box-shadow:0 0 0 3px var(--c)}
#training .sst .to{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px;margin-bottom:8px}#training .sst .to button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:4px 8px;border-radius:10px;background:#14331f;border:1px solid #22a04a;color:#fff;font-weight:800;text-align:center}#training .sst .to button:hover{background:#16a34a}
#training .sst .rw{display:flex;align-items:center;width:100%;height:clamp(23px,calc((100vh - var(--top,66px) - 56px)/15 - 4px),38px);padding:0 9px;margin-bottom:4px;border-radius:6px;background:linear-gradient(#3fbf5a,#3fbf5a) 0 100%/var(--p) 3px no-repeat #1a2337;font-size:13.5px}#training .sst .rw:hover{background-color:#24304c}#training .sst .rw b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}#training .sst .rw span{margin-left:auto;padding-left:6px;font-weight:800}#training .sst .rw.low{background:linear-gradient(#e04646,#e04646) 0 100%/var(--p) 3px no-repeat #1a2337}#training .sst .rw[aria-pressed="true"]{outline:2px solid #ffd34d}
#training .sst .lg{margin:0 0 3px}#training .sst .lg em{color:#7dff6a;font-weight:800}
#training .sst .set{margin-left:auto;padding:7px 11px;border-radius:9px;background:#ffdd75;color:#1b2340;font-weight:800;font-size:13px;letter-spacing:0;white-space:nowrap}
#training .sst .sets{display:grid;gap:5px;margin-bottom:12px}#training .sst .sets button{display:flex;gap:10px;align-items:center;padding:7px 10px;border-radius:10px;background:#1a2337;border:1px solid #2a3654}#training .sst .sets i{font-size:18px;width:22px;text-align:center}#training .sst .sets b{display:block;font-size:14px;color:#fff}#training .sst .sets small{color:#9fb0c8;font-size:12px}#training .sst .sets [aria-pressed="true"]{background:#14532d;border-color:#22a04a}
html.sst-full{overflow:hidden}html.sst-full #training{position:fixed;inset:0;z-index:1000;overflow:auto;margin:0!important;padding:8px;background:#060a14;max-width:none!important}


html.sst-ph .wrap.game{padding:0;margin:0}html.sst-ph,html.sst-ph body{background:#060a14}html.sst-ph.sst-head header.top,html.sst-ph.sst-head #view{background:#fff;color:#131f3a}
html.sst-ph:not(.sst-head) header.top,html.sst-ph:not(.sst-head) #view{display:none!important}
html.sst-ph footer{display:none}
html.sst-ph #training{display:flex;flex-direction:column;align-items:stretch;gap:0;margin:0!important;padding:0 0 env(safe-area-inset-bottom);background:#060a14}
html.sst-ph .sst{border-radius:0}
#sst-bar{order:1;display:flex;align-items:center;gap:10px;padding:4px 8px 4px 12px;min-height:44px}#sst-bar b{font:400 19px/1 Anton,Impact,sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-bar span{color:#a7f3c0;font-size:12px;white-space:nowrap}#sst-bar button{margin-left:auto;min-height:40px;padding:0 12px;border-radius:10px;background:#233150;font-weight:800;display:flex;align-items:center;white-space:nowrap}
html.sst-ph #sst-top{order:2;min-height:0;background:#05070d;height:clamp(148px,calc(100dvh - 604px),300px);border:0;border-top:1px solid #22304d;padding:6px 8px}
html.sst-ph #sst-top .tabs button{padding:7px 11px}html.sst-ph #sst-top td{padding:4px 1px}html.sst-ph #sst-top th{background:#05070d}html.sst-ph .sst .gd h5{font-size:15px}html.sst-ph .sst .gd ol,html.sst-ph .sst .gd p{font-size:13px;margin-bottom:4px}html.sst-ph .sst .gd h6{margin:7px 0 3px}html.sst-ph .sst .gd .say{padding:6px 9px}
html.sst-ph .yardrow{order:3}html.sst-ph .yard.st{border-radius:0!important}html.sst-ph .yard.st #ground{aspect-ratio:680/501!important}html.sst-ph .tray{margin:0;border-radius:0;order:9}
html.sst-ph #sst-ctl{order:4;gap:6px;padding:6px 8px}html.sst-ph #sst-ctl button{min-height:48px;font-size:11px}html.sst-ph #sst-ctl i{font-size:18px}
html.sst-ph #sbx-socdr{order:5;padding:2px 0 6px;border-radius:0;gap:0}html.sst-ph #sbx-socdr .w{flex-wrap:nowrap;overflow-x:auto;padding:0 8px;scrollbar-width:none}html.sst-ph #sbx-socdr .l,html.sst-ph #sbx-socdr .r,html.sst-ph #sbx-socdr .n{display:none!important}html.sst-ph #sbx-socdr button{flex:none;height:40px;font-size:13px;white-space:nowrap}
#sst-send{order:6;padding:4px 8px 6px;border-top:1px solid #1f2a44}#sst-send p{margin:0 0 5px;font-size:12px}#sst-send p b{color:#fff}#sst-send div{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}#sst-send button{min-height:46px;border-radius:11px;background:#1a2337;border:1px solid #2a3654;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:800;text-align:center;line-height:1.1}#sst-send button:not([disabled]){border-color:#22a04a;background:#14331f}#sst-send i{font-size:16px;line-height:1}#sst-send .am i{font-size:14px;white-space:nowrap}#training #sst-send button.am{background:#1a2337;border:1.5px solid #2a3654;border-top:4px solid var(--c)}#training #sst-send button.am[aria-pressed="true"]{background:var(--c);border-color:var(--c);color:#111}
#sst-men{order:7;display:flex;gap:4px;overflow-x:auto;padding:6px 8px 10px;scrollbar-width:none;border-top:1px solid #1f2a44}#sst-men .mn{flex:none;width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;border-radius:10px;font-size:11px}#sst-men b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-men .r{opacity:.6}#sst-men [aria-pressed="true"]{background:#3a3010;outline:2px solid #ffd34d}
#sst-men .pie{width:36px;height:36px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#2a3654 0);display:grid;place-items:center}#sst-men .low .pie{background:conic-gradient(#e04646 calc(var(--p)*1%),#2a3654 0)}#sst-men .pie i{width:26px;height:26px;border-radius:50%;background:#0b1220;display:grid;place-items:center;font-size:12px;font-weight:800}
#sst-set{position:fixed;left:0;right:0;bottom:0;z-index:1200;max-height:72vh;overflow:auto;border-radius:16px 16px 0 0!important;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px #000c;border-top:2px solid #ffdd75}#sst-set h4 button{margin-left:auto;width:44px;height:36px;display:grid;place-items:center;border-radius:10px;background:#233150}#sst-set .sets{margin:0}#sst-set .sets button{min-height:48px}
html.sst-ph #training .sst .mc{gap:8px}html.sst-ph #training .sst .mh{margin-bottom:5px}html.sst-ph #training .sst .mh b{font-size:16px}html.sst-ph #training .sst .mg{grid-template-columns:repeat(9,minmax(0,1fr));gap:3px}html.sst-ph #training .sst .mg u{font-size:9px}html.sst-ph #training .sst .mg u i{display:none}html.sst-ph #training .sst .mg u i+i{display:inline}html.sst-ph #training .sst .mg b{font-size:16px}html.sst-ph #training .sst .mg s{display:block;font-size:10px;margin:0;line-height:1}html.sst-ph #training .sst .ring{width:66px;height:66px}html.sst-ph #training .sst .ring b{font-size:21px}html.sst-ph #training .sst .ring small{font-size:7px}html.sst-ph #training .sst .hint{padding:14px 8px}
@media (min-width:600px) and (min-height:501px){html.sst-ph #sst-top{height:210px}html.sst-ph #sst-men .mn{flex:1 0 62px}}
@media (orientation:portrait) and (max-width:600px) and (max-height:760px){#sst-bar{min-height:40px;padding-top:2px;padding-bottom:2px}#sst-bar button{min-height:36px}html.sst-ph #sst-top{height:118px;padding:4px 8px}html.sst-ph #training .sst .mh{margin-bottom:3px}html.sst-ph #training .sst .hint{padding:8px}html.sst-ph #sst-ctl{padding:4px 8px}html.sst-ph #sst-ctl button{min-height:44px}html.sst-ph #sbx-socdr{padding:0 0 4px}#sst-send{padding:4px 8px}#sst-send p{display:none}#sst-send button{min-height:44px}#sst-men{padding:3px 8px 5px}#sst-men .mn{padding:3px 2px}}
@media (orientation:landscape) and (max-height:500px){html.sst-ph #training{--fw:min(56vw,calc(100vh*1.357));padding-left:var(--fw)}html.sst-ph .yardrow{position:fixed;left:0;top:0;bottom:0;width:var(--fw);background:#060a14;display:grid!important;align-items:center}html.sst-ph .tray{display:none}html.sst-ph.sst-head .yardrow{display:none!important}html.sst-ph #sst-top{height:128px}html.sst-ph #sst-set{max-height:92vh;left:var(--fw)}html.sst-ph #sst-ctl button{min-height:42px}}
html.sst-dt #training>.dthead,html.sst-dt #training>.dtcorner,html.sst-dt #training>.dtbelow{display:none!important}html.sst-dt{overflow:hidden;scrollbar-gutter:auto}
html.sst-dt #training.dtx{padding:8px 10px;background:linear-gradient(#0e1c45,#070d1f 220px);align-content:start;overflow:auto}html.sst-dt #training.dtx>*{max-width:none!important;margin:0!important}
html.sst-dt:not(.sst-ph){--fw:calc((100vh - 66px - 62px)*1.62)}html.sst-dt:not(.sst-ph) #training{grid-template-columns:232px minmax(0,max(420px,var(--fw))) minmax(330px,1fr)!important;grid-template-rows:auto auto 1fr!important;grid-template-areas:"b b b" "l c r" "l f r"!important}
html.sst-dt .yard{aspect-ratio:1.62!important;display:block!important;border-radius:10px!important;background:#2c7a22!important}html.sst-dt #ground{aspect-ratio:auto!important;height:100%!important}
#sst-dtb{grid-area:b;display:flex;align-items:center;gap:16px;height:50px;padding:0 10px 0 14px;background:linear-gradient(#20449a,#123277);border:1px solid #6f8fe0}#training #sst-dtb .br{font:italic 400 27px/1 Impact,Anton,sans-serif;padding:5px 12px;background:#000;border:2px solid #9aa9c9;border-radius:6px;white-space:nowrap}#sst-dtb .br i{color:#ff4a50}#sst-dtb .br em{color:#6b9bff}#sst-dtb .cl{display:flex;align-items:baseline;gap:8px;white-space:nowrap}#sst-dtb .cl b{font:400 21px/1 Anton,Impact,sans-serif;color:#fff}#sst-dtb u{color:#ffd23a;font-weight:800}#sst-dtb small{color:#cfe0ff}#training #sst-dtb p{flex:1;min-width:0;margin:0;color:#ffe08a;font-weight:700;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-dtb button{min-height:36px;display:flex;align-items:center;gap:5px;padding:0 13px;border-radius:9px;background:#0d2256;border:1px solid #6f8fe0;color:#fff;font-weight:800;white-space:nowrap}#sst-dtb .x{background:#c3202a;border-color:#ff8a8f}
#sst-ctl button[aria-pressed="true"],#sst-ctl button[aria-pressed="true"]:hover{background:#ffd34d;border-color:#ffd34d;color:#111}html.sst-dt:not(.sst-ph) .sst .gd{display:grid;grid-template-columns:1fr 1fr;gap:6px}html.sst-dt:not(.sst-ph) .sst .gd>*{grid-column:1/-1;margin:0}html.sst-dt:not(.sst-ph) .sst .gd>.pl{grid-column:auto;padding:5px 7px}html.sst-dt .sst .gd>h5,html.sst-dt .sst .gd>h5+p{display:none}html.sst-dt .sst .pl em{font-size:11px;padding:1px 6px}html.sst-dt .sst .ph b{font-size:13.5px}
.sst .dots{display:flex;gap:5px;margin:0 0 6px}.sst .dots i{width:15px;height:15px;border-radius:50%;background:#2a3654}.sst .dots i.y{background:#ffd23a}.sst .dots i.g{background:#3cc86a}.sst .dots i.now{background:#fff;box-shadow:0 0 0 2px #ffd23a}
html.sst-dt.sst-ph #training.dtx{padding:0;background:#060a14}html.sst-dt.sst-ph .yard{border-radius:0!important}html.sst-dt.sst-ph #sst-send div{grid-auto-columns:minmax(78px,1fr);overflow-x:auto;scrollbar-width:none;padding-bottom:1px}
html.sst-dt #sst-top .tabs{gap:4px}html.sst-dt:not(.sst-ph) #sst-top .tabs button{padding:5px 7px;font-size:11.5px}html.sst-dt.sst-ph #sst-top{height:clamp(118px,calc(100dvh - 472px),420px)!important}html.sst-dt.sst-ph #sst-ctl button{font-size:10.5px;letter-spacing:-.02em}html.sst-dt .game .cbdlg,.game #training.dtx>.cbdlg{max-width:none!important}
@media (orientation:landscape) and (max-height:500px){html.sst-dt.sst-ph #sst-top{height:128px!important}html.sst-dt.sst-ph #sst-ctl button{font-size:9.5px;letter-spacing:-.04em}html.sst-dt.sst-ph #sst-top .tabs button{padding:6px 8px;font-size:11.5px}html.sst-dt.sst-ph #training.dtx{--fw:min(56vw,calc(100vh*1.62));padding-left:var(--fw)}}`;
  window.__sbxSocSt = { draw, dt: DX };
  const look = () => { try { pieOn = piesOn(); if (wanted() && (isST() || isDT())) pieHook(T()?.ground); } catch (_) {} };
  draw(); look(); setInterval(() => { if (!document.hidden) { look(); draw(); } }, 500);
})();

// ⚽ ST++ for soccer (Benton, Jan 1 2027: "Let's work on the next steps to bringing the full looks match from baseball St++. And this things Basically unusable
// on mobile"). Soccer's Standard Trainer laid out like baseball's ST++: the board on top, the field, one row of buttons, your club on the left, Trainer's
// Assistant on the right. On a phone it all fits one screen: board, field, buttons, send row, your men with their TP.
//  - It only lays out and presses SmallBall's own things: the field, its buttons and its station buttons stay the page's own, hidden where this shows the same.
//  - Standard Trainer only. Deluxe Trainer, matches and every other page are left alone. Off switch: sbx-features.socst = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocSt) return;
  const $ = (id) => document.getElementById(id), R = document.documentElement;
  const SK = [["runPower", "RUN", "Running"], ["kickPower", "KIK", "Kicking"], ["aim", "AIM", "Aiming"], ["dribble", "DRB", "Dribbling"], ["drive", "DRV", "Driving"], ["intercept", "INT", "Intercepting"], ["reaction", "REA", "Reaction"], ["jumpSkill", "JMP", "Jumping"], ["catchSkill", "CAT", "Catching"]];
  const TIER = ["#6b7280", "#a16207", "#cbd5e1", "#a3e635", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#facc15"], col = (v) => TIER[Math.max(0, Math.min(10, Math.floor(v / 10)))];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), last = (n) => n.trim().split(/\s+/).pop();
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socst !== false; } catch (_) { return true; } };
  const T = () => { try { return window.trainer || null; } catch (_) { return null; } };
  const isST = () => { const t = $("training"), h = t?.querySelector(".dthead"); return !!t && !t.hidden && !!t.querySelector(".yard.st") && !(h && h.getClientRects().length); };
  const press = (id) => { const b = $(id); if (b && !b.disabled) b.click(); };
  const phone = () => innerWidth < 1000, D = () => window.__sbxSocDrills?.on || null;
  let tab = "skill", lastPick = -1, open = false, head = false, full = false, busy = false, ses = null, chip = "";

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
  const where = (i) => { const f = T().field, s = f.station(i), d = D(); return s === "goal" ? "Goal" : s === "rest" ? "Resting" : d && d.grp.has(i) ? d.at[d.grp.get(i)].name : "Open play"; };
  // the places you can send him
  const spots = () => [["goal", "🧤", "Goal", [8, 50]], ...(D() ? D().at.map((z, n) => ["g" + n, z.box ? "🎯" : z.duel ? "⚔️" : "⚽", z.name, z.box ? [27, 24] : [(z.x + 50) / 62 * 88 + 4, Math.max(36, 52 - z.y * 1.28)]]) : [["play", "⚽", "Open play", [55, 50]]]), ["rest", "😴", "Rest", [84, 12]]];
  function send(to) {
    const t = T(), i = t.ground.selected; if (!(i >= 0)) return;
    const st = (s) => document.querySelector(`#stations [data-s="${s}"]`)?.click();
    if (to[0] !== "g" || to === "goal") { st(to); return later(); }
    const n = +to.slice(1), go = () => { window.__sbxSocDrills?.join?.(i, n); later(); };
    if (t.field.station(i) === "play") go(); else { st("play"); setTimeout(go, 700); }
  }
  const later = () => setTimeout(draw, 250);

  // how big the men are drawn. SmallBall keeps them the same size on every screen, so on a phone's small field they look huge. Large = SmallBall's own
  const SZ = [["S", "Small", 1.05], ["M", "Medium", 1.5], ["L", "Large", 2]];
  const size = () => { let v = ""; try { v = localStorage.getItem("sbx-socsz") || ""; } catch (_) {} return SZ.find((z) => z[0] === v) || SZ[innerWidth < 600 || innerHeight < 500 ? 0 : 2]; };
  function men(g, k) {
    try { if (k === 2) { if (g._sz) { g._sz = 0; g.native = true; g.men = 1; } return; }
      const w = g.canvas.getBoundingClientRect().width; if (!w) return; g._sz = k; g.native = false; g.men = k * Math.max(1, Math.round(g.canvas.width / w)) / g.base(); } catch (_) {}
  }

  const act = {
    size: () => { const n = SZ[(SZ.indexOf(size()) + 2) % 3][0]; try { localStorage.setItem("sbx-socsz", n); } catch (_) {} },
    tab: (v) => { tab = v; }, man: (v) => { const t = T(), i = +v; t.pick(t.ground.selected === i ? -1 : i); }, send, more: () => { open = !open; }, head: () => { head = !head; if (head) scrollTo(0, 0); },
    full: () => { full = !full; }, rot: () => window.__sbxSocDrills?.rotate?.(), rest: () => press("restall"), all: () => press("fill"), press,
    speed: () => { const b = [...document.querySelectorAll("#sbx-socspd [data-x]")], n = b.findIndex((x) => x.getAttribute("aria-pressed") === "true"); b[(n + 1) % b.length]?.click(); },
    auto: () => document.querySelector('#sbx-socdr [data-go="auto"]')?.click(), match: () => press("tomatch")
  };

  // ---- pieces
  const board = (c, sel) => {
    const tabs = [["skill", "📊 Skill board"], ["gain", "📈 Gains"], ["man", "🪪 Man card"]].map(([v, n]) => `<button data-do="tab" data-v="${v}" aria-pressed="${tab === v}">${n}</button>`).join("");
    let b;
    if (tab === "man" && sel >= 0) {
      const m = c.men[sel], tp = Math.round(m.tp);
      b = `<div class="mc"><div class="ml"><div class="mh"><b>${esc(m.name)}</b><span>${esc(where(sel))}</span></div><div class="mg">${SK.map(([x, s, n]) => { const g = Math.floor(m.skill[x]) - Math.floor(ses.men[sel].s[x]); return `<div style="--c:${col(m.skill[x])}" title="${n}"><u><i>${n}</i><i>${s}</i></u><b>${Math.floor(m.skill[x])}${g > 0 ? `<s>+${g}</s>` : ""}</b></div>`; }).join("")}</div></div><div class="ring" style="--p:${tp}"><div><b>${tp}</b><small>TP LEFT</small></div></div></div>`;
    } else if (tab === "man") b = `<p class="hint">Tap a man on the field or in the list to see his card.</p>`;
    else {
      const g = tab === "gain";
      b = `<table><thead><tr><th>Man</th>${SK.map(([, s, n]) => `<th title="${n}">${s}</th>`).join("")}<th>${g ? "ALL" : "TP"}</th></tr></thead><tbody>${c.men.map((m, i) => `<tr data-do="man" data-v="${i}"${i === sel ? ' class="on"' : ""}><td><i>${i + 1}</i>${esc(m.name)}</td>${SK.map(([x]) => { const d = up(m, i, x); return g ? `<td class="${d > .004 ? "up" : "no"}">${d > .004 ? "+" + d.toFixed(1) : "·"}</td>` : `<td style="color:color-mix(in srgb,${col(m.skill[x])} 78%,#fff)">${Math.floor(m.skill[x])}</td>`; }).join("")}<td class="tl">${g ? "+" + gain(m, i).toFixed(1) : Math.round(m.tp)}</td></tr>`).join("")}</tbody></table>`;
    }
    return `<div class="tabs">${tabs}</div><div class="bd">${b}</div>`;
  };
  const pitch = (c, sel) => `<h4>📍 SEND ${sel >= 0 ? esc(c.men[sel].name.toUpperCase()) : "HIM"} TO…</h4><div class="pt"><svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true"><path d="M8 3H97V61H3Z" fill="#2c6e22"/><path d="M8 3H97V61H3ZM7 14H26L23 50H4M66 3V61" fill="none" stroke="#dfeadb" stroke-width=".6"/></svg>${spots().map(([v, e, n, [x, y]]) => `<button data-do="send" data-v="${v}" style="left:${Math.max(10, Math.min(86, x))}%;top:${Math.max(12, Math.min(88, y))}%"${sel < 0 ? " disabled" : ""}>${e} ${esc(n)}</button>`).join("")}</div><p>${sel < 0 ? "Pick a man first, or carry him there" : "Now: " + esc(where(sel))}</p>`;
  const menRow = (c, sel, wide) => c.men.map((m, i) => { const tp = Math.round(m.tp), r = T().field.station(i) === "rest"; return wide
    ? `<button class="rw${tp < 15 ? " low" : ""}" data-do="man" data-v="${i}" aria-pressed="${i === sel}" style="--p:${tp}%"><b>${r ? "😴 " : ""}${esc(m.name)}</b><span>${tp}</span></button>`
    : `<button class="mn${tp < 15 ? " low" : ""}${r ? " r" : ""}" data-do="man" data-v="${i}" aria-pressed="${i === sel}"><span class="pie" style="--p:${tp}"><i>${tp}</i></span><b>${esc(last(m.name))}</b></button>`; }).join("");
  const gains = () => ses.log.length;
  const log = () => `<h4>📜 SKILL LOG<span>${gains()} gain${gains() === 1 ? "" : "s"}</span></h4>${ses.log.length ? ses.log.map(([n, s, v]) => `<p class="lg"><b>${esc(last(n))}</b> ${s} <em>${v}</em></p>`).join("") : "<p>Every gain lands here as it happens.</p>"}`;
  const pressed = (id) => $(id)?.getAttribute("aria-pressed") === "true";
  const speed = () => document.querySelector('#sbx-socspd [aria-pressed="true"]')?.textContent || "1×";
  const resting = (c) => c.men.every((m, i) => T().field.station(i) === "rest");
  const canTurn = () => { const d = D(); return !!d && ["shoot", "ring", "three"].includes(d.id); };
  const ctl = (c, ph) => { const r = resting(c), b = (d, e, n, x = "") => `<button data-do="${d}"${x}><i>${e}</i><span>${n}</span></button>`;
    return (canTurn() && ph ? b("rot", "🔄", "Rotate") : "") + b("speed", "⏩", speed() + " speed") + (r ? b("all", "🏃", "Send all", ' class="go"') : b("rest", "😴", "Rest all")) + (ph ? "" : b("full", full ? "↩" : "↔", full ? "Exit wide" : "Full width")) + b("match", "🏟", ph ? "Match" : "Play a match") + (ph ? b("size", "🧍", "Size " + size()[0], ` aria-label="Player size: ${size()[1]}"`) + b("more", "⋯", "More", ` aria-expanded="${open}"`) : ""); };
  const sets = () => { const row = (id, e, n, tip, tog) => { const b = $(id); return !b || b.hidden ? "" : `<button data-do="press" data-v="${id}"${tog ? ` aria-pressed="${pressed(id)}"` : ""}><i>${e}</i><span><b>${n}</b><small>${tip}</small></span></button>`; };
    const au = document.querySelector('#sbx-socdr [data-go="auto"]');
    return row("fill", "📋", "Positions", "Everyone to his place") + (canTurn() && au ? `<button data-do="auto" aria-pressed="${au.getAttribute("aria-pressed")}"><i>🔄</i><span><b>Rotate by itself</b><small>Every 2 minutes</small></span></button>` : "") + (phone() ? "" : `<button data-do="size"><i>🧍</i><span><b>Player size: ${size()[1]}</b><small>Tap to change how big they are</small></span></button>`) + row("names", "🏷", "Names", "Names on the field", 1) + row("magnet", "🧲", "Magnet", "Hold it on the field and they run to it", 1) + row("moreballs", "⚽", esc($("moreballs")?.textContent.replace("⚽", "").trim() || "Balls"), "Tap to change how many") + row("sound", "🔊", "Sound", "Kicks and whistles", 1) + row("zoom", "🔍", "Zoom in", "A closer look at the field", 1) + row("mode", "⭐", "Deluxe Trainer", "Open the other trainer"); };
  // what SmallBall's own board says ("Nobody has the TP to train"...), since that board is hidden here. Its tips stay out
  const says = () => { const e = document.querySelector("#board .stt > div"); return !e || /tip/i.test(e.querySelector("i")?.textContent || "") ? "" : (e.querySelector("span")?.textContent.trim() || "").replace(/^welcome .*/i, ""); };
  const ta = (c) => { const low = c.men.map((m, i) => [m, i]).sort((a, b) => a[0].tp - b[0].tp).slice(0, 5), top = c.men.map((m, i) => [m, gain(m, i), i]).filter((x) => x[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 5), li = (n, v, i) => `<button class="li" data-do="man" data-v="${i}"><b>${esc(n)}</b><span>${v}</span></button>`;
    const at = {}; c.men.forEach((m, i) => { (at[where(i)] ||= []).push(last(m.name)); });
    return `<h4>🧰 TRAINER’S ASSISTANT</h4><p>Since <b>${new Date(ses.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</b> · <b>${Math.round(ses.spent)}</b> TP · <b>+${c.men.reduce((a, m, i) => a + gain(m, i), 0).toFixed(1)}</b> skill</p>${says() ? `<p>📣 ${esc(says())}</p>` : ""}<button class="big" data-do="rest">😴 Send all to rest area</button><button class="big" data-do="all">🏃 Send all to the field</button><h5>📍 WHERE THEY ARE</h5>${Object.entries(at).map(([k, v]) => `<p class="wh"><b>${esc(k)}</b> ${esc(v.join(", "))}</p>`).join("")}<h5>🪫 LEAST TP LEFT</h5>${low.map(([m, i]) => li(m.name, Math.round(m.tp), i)).join("")}${top.length ? `<h5>📈 MOST GAINED</h5>${top.map(([m, g, i]) => li(m.name, "+" + g.toFixed(1), i)).join("")}` : ""}`; };

  // ---- put it on the page. Something you are pressing is never swapped out under your finger
  const put = (el, h) => { if (busy || el._h === h) return; el._h = h; const sc = [...el.querySelectorAll(".bd")].map((x) => x.scrollTop); el.innerHTML = h; el.querySelectorAll(".bd").forEach((x, n) => { x.scrollTop = sc[n] || 0; }); };
  const box = (id, tr) => { let e = $(id); if (!e) { e = document.createElement("div"); e.id = id; e.className = "sst"; tr.append(e); } return e; };
  const IDS = ["sst-bar", "sst-top", "sst-pitch", "sst-ctl", "sst-send", "sst-men", "sst-left", "sst-right", "sst-set"];
  function draw() {
    const t = T(), on = wanted() && isST() && !!t?.club?.men?.length && !!t.field; R.classList.toggle("sbx-sst", on);
    if (!on) { if (isST() && t?.ground) men(t.ground, 2); IDS.forEach((i) => $(i)?.remove()); R.classList.remove("sst-ph", "sst-full", "sst-head"); open = false; return; }
    if (!$("sst-css")) { const s = document.createElement("style"); s.id = "sst-css"; s.textContent = CSS; document.head.append(s); }
    const tr = $("training"), c = t.club, ph = phone(), sel = t.ground.selected; session(c); men(t.ground, size()[2]);
    R.classList.toggle("sst-ph", ph); R.classList.toggle("sst-full", full && !ph); R.classList.toggle("sst-head", head);
    if (sel !== lastPick) { if (sel >= 0) tab = "man"; else if (tab === "man") tab = "skill"; lastPick = sel; }
    put(box("sst-top", tr), board(c, sel)); put(box("sst-ctl", tr), ctl(c, ph));
    const drop = (...a) => a.forEach((i) => $(i)?.remove());
    if (ph) {
      drop("sst-left", "sst-right", "sst-pitch");
      const av = c.men.reduce((a, m) => a + m.tp, 0) / c.men.length;
      put(box("sst-bar", tr), `<b>${esc(c.name)}</b><span>${Math.round(av)}% TP</span><span>+${c.men.reduce((a, m, i) => a + gain(m, i), 0).toFixed(1)} skill</span><button data-do="head" aria-expanded="${head}">${head ? "✕ Close" : "☰ Menu"}</button>`);
      put(box("sst-send", tr), `<p>${sel >= 0 ? `Send <b>${esc(c.men[sel].name)}</b> to` : esc(says()) || "Tap a man, then where to send him"}</p><div>${spots().map(([v, e, n]) => `<button data-do="send" data-v="${v}"${sel < 0 ? " disabled" : ""}><i>${e}</i><span>${esc(n)}</span></button>`).join("")}</div>`);
      put(box("sst-men", tr), menRow(c, sel, false));
    } else {
      drop("sst-bar", "sst-send", "sst-men"); head = false;
      put(box("sst-pitch", tr), pitch(c, sel)); put(box("sst-left", tr), `<h4>👕 ${esc(c.name.toUpperCase())}<span>TP left</span></h4>${menRow(c, sel, true)}${log()}`); put(box("sst-right", tr), `<button class="set" data-do="more" aria-expanded="${open}">⚙️ Trainer settings ${open ? "▴" : "▾"}</button>${open ? `<div class="sets">${sets()}</div>` : ""}${ta(c)}`);
    }
    const pick = ph && document.querySelector('#sbx-socdr [data-id][aria-pressed="true"]'); if (pick && pick.dataset.id !== chip) { chip = pick.dataset.id; const w = pick.parentElement; w.scrollLeft = pick.offsetLeft - w.offsetLeft - (w.clientWidth - pick.offsetWidth) / 2; }
    if (ph && open) put(box("sst-set", tr), `<h4>⚙️ TRAINER SETTINGS<button data-do="more" aria-label="Close">✕</button></h4><div class="sets">${sets()}</div>`); else drop("sst-set");
  }
  document.addEventListener("click", (e) => { const b = e.target.closest?.(".sst [data-do]"); if (!b || b.disabled) { if (open && e.isTrusted && phone() && !e.target.closest?.("#sst-set")) { open = false; draw(); } return; }
    e.stopPropagation(); busy = false; const d = b.dataset.do; act[d]?.(b.dataset.v); if (d === "press" && /^(mode|fill)$/.test(b.dataset.v)) open = false; draw(); later(); }, true);
  addEventListener("pointerdown", (e) => { busy = !!e.target.closest?.(".sst"); }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => setTimeout(() => { busy = false; }, 350), true);
  addEventListener("resize", () => draw()); addEventListener("keydown", (e) => { if (e.key === "Escape" && full && R.classList.contains("sbx-sst")) { full = false; draw(); } });

  const CSS = `
html.sbx-sst .wrap.game{max-width:1680px}
html.sbx-sst #training{display:grid;gap:8px;align-items:start;grid-template-columns:minmax(200px,250px) minmax(0,1.35fr) minmax(0,1fr) minmax(200px,260px);grid-template-areas:"l dr dr r" "l tp pt r" "l c c r" "l f f r"}
html.sbx-sst #training>.bar,html.sbx-sst #training>.camp,html.sbx-sst #board,html.sbx-sst #sbx-socspd{display:none!important}
html.sbx-sst #sbx-socdr{grid-area:dr;margin:0!important;padding:8px 10px;border-radius:12px;background:#0b1220;color:#ede6d3}
html.sbx-sst #sbx-socdr button{background:#233150;border-color:#2d3b5e;color:#ede6d3;padding:0 9px;font-size:13px}html.sbx-sst #sbx-socdr .l{display:none}html.sbx-sst #sbx-socdr .r{margin-left:auto}html.sbx-sst #sbx-socdr .n{font-size:12px;color:#9fb0c8}
html.sbx-sst:not(.sst-ph) #view .clubtop{float:right;margin:10px 0 0}html.sbx-sst:not(.sst-ph) #view .clubtop>:not(.acts){display:none}html.sbx-sst:not(.sst-ph) #view .subnav{margin:12px 0 0}html.sbx-sst:not(.sst-ph) .wrap.game{margin-top:10px;clear:both}
@media (max-width:1560px){html.sbx-sst:not(.sst-ph) #sbx-socdr{padding:7px 8px}html.sbx-sst:not(.sst-ph) #sbx-socdr .w{gap:4px}html.sbx-sst:not(.sst-ph) #sbx-socdr button{padding:0 7px;font-size:12px}html.sbx-sst:not(.sst-ph) #sbx-socdr .r{gap:4px}}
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
#sst-top{grid-area:tp;padding:8px;background:#05070d;border:1px solid #22304d;height:206px;display:flex;flex-direction:column}
#sst-top .tabs{display:flex;gap:5px;margin:0 0 5px;padding:0;border:0;flex:none}#sst-top .tabs button{padding:4px 10px;border-radius:99px;background:#1a2337;color:#cbd5e1;font-weight:700;font-size:12px;white-space:nowrap}#sst-top .tabs button[aria-pressed="true"]{background:#2563eb;color:#fff}
#sst-top .bd{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#c9962b transparent;overscroll-behavior:contain}
#sst-top table{width:100%;border-collapse:collapse;font:700 12px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
#sst-top th{position:sticky;top:0;background:#05070d;color:#9fb0c8;font-size:10px;padding:1px 2px 3px;text-align:right;border:0}#sst-top td{padding:1.5px 2px;text-align:right;border:0}#sst-top th:first-child,#sst-top td:first-child{text-align:left;white-space:nowrap;color:#fff}
#sst-top td i{display:inline-block;width:16px;color:#7f8fb0;font-size:10px}#sst-top tr{cursor:pointer}#sst-top tbody tr:hover{background:#17213a}#sst-top tr.on{background:#3a3010!important}#sst-top .tl{color:#9bd0ff}#sst-top .up{color:#7dff6a}#sst-top .no{color:#3d4a66}
#training .sst .hint{padding:24px 8px;text-align:center}
#training .sst .mc{display:flex;gap:12px;align-items:center;height:100%}#training .sst .ml{flex:1;min-width:0}#training .sst .mh{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}#training .sst .mh b{font-size:21px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#training .sst .mh span{color:#9fb0c8;white-space:nowrap}
#training .sst .mg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}#training .sst .mg div{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,#0b1222),#0b1222);border:1.5px solid color-mix(in srgb,var(--c) 70%,#0b1222);border-top:4px solid var(--c);border-radius:8px;padding:4px 1px 5px;text-align:center;min-width:0}
#training .sst .mg u{display:block;font-size:10.5px;letter-spacing:-.03em;font-weight:700;color:#fff;overflow:hidden;white-space:nowrap}#training .sst .mg u i+i{display:none}#training .sst .mg b{font:800 20px/1.1 Inter,system-ui,sans-serif;color:color-mix(in srgb,var(--c) 80%,#fff)}#training .sst .mg s{font-size:12px;color:#7dff6a;margin-left:2px}
#training .sst .ring{flex:none;width:104px;height:104px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#22304d 0);display:grid;place-items:center}#training .sst .ring div{width:84%;height:84%;border-radius:50%;background:#0b1222;display:flex;flex-direction:column;align-items:center;justify-content:center}#training .sst .ring b{font-size:34px;line-height:1;color:#fff}#training .sst .ring small{font-size:10px;color:#a7f3c0;letter-spacing:.05em}
#sst-pitch{grid-area:pt;height:206px;display:flex;flex-direction:column;background:#111a30}#sst-pitch p{margin:6px 0 0;text-align:center}
#sst-pitch .pt{position:relative;flex:1;min-height:0}#sst-pitch svg{position:absolute;inset:0;width:100%;height:100%}#sst-pitch .pt button{position:absolute;transform:translate(-50%,-50%);padding:6px 9px;border-radius:8px;background:#0b1220e6;border:1px solid #6c7da3;color:#ffe08a;font-weight:800;font-size:12px;white-space:nowrap}#sst-pitch .pt button[disabled]{opacity:.75}#sst-pitch .pt button:not([disabled]):hover{background:#16a34a;color:#fff}
#sst-ctl{grid-area:c;display:flex;gap:6px;padding:6px 8px}html:not(.sst-ph):not(.sst-full) #sst-ctl button{min-height:36px;flex-direction:row;gap:7px}html:not(.sst-ph):not(.sst-full) #sst-ctl i{font-size:17px}#sst-ctl button{flex:1 1 0;min-width:0;min-height:54px;border-radius:12px;background:#233150;border:1px solid #2d3b5e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:800;font-size:13px;text-align:center}#sst-ctl button:hover{background:#2d3f68}#sst-ctl i{font-size:20px;line-height:1}#sst-ctl .go{background:#16a34a;border-color:#16a34a;color:#fff}
#sst-left{grid-area:l}#sst-right{grid-area:r}#sst-left h4:not(:first-child){margin-top:12px}
#training .sst .rw{display:flex;align-items:center;width:100%;height:32px;padding:0 9px;margin-bottom:4px;border-radius:6px;background:linear-gradient(90deg,#6b4a10 var(--p),#1a2337 var(--p));font-size:14px}#training .sst .rw b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}#training .sst .rw span{margin-left:auto;padding-left:6px;font-weight:800}#training .sst .rw.low{background:linear-gradient(90deg,#8a1f1f var(--p),#1a2337 var(--p))}#training .sst .rw[aria-pressed="true"]{outline:2px solid #ffd34d}
#training .sst .lg{margin:0 0 3px}#training .sst .lg em{color:#7dff6a;font-weight:800}
#training .sst .set{display:block;width:100%;padding:11px;margin-bottom:12px;border-radius:10px;background:#ffdd75;color:#1b2340;font-weight:800;font-size:15px;text-align:center}
#training .sst .big{display:block;width:100%;padding:10px;margin-bottom:6px;border-radius:9px;background:#0f9488;color:#fff;font-weight:800;font-size:14px;text-align:center}#training .sst .big:hover{background:#12aa9c}
#training .sst .li{display:flex;width:100%;padding:2px 3px;border-radius:5px}#training .sst .li:hover{background:#1a2337}#training .sst .li span{margin-left:auto;color:#ffe08a;font-weight:800}#training .sst .wh{margin:0 0 4px}
#training .sst .sets{display:grid;gap:5px;margin-bottom:12px}#training .sst .sets button{display:flex;gap:10px;align-items:center;padding:7px 10px;border-radius:10px;background:#1a2337;border:1px solid #2a3654}#training .sst .sets i{font-size:18px;width:22px;text-align:center}#training .sst .sets b{display:block;font-size:14px;color:#fff}#training .sst .sets small{color:#9fb0c8;font-size:12px}#training .sst .sets [aria-pressed="true"]{background:#14532d;border-color:#22a04a}
html.sst-full{overflow:hidden}html.sst-full #training{position:fixed;inset:0;z-index:1000;overflow:auto;margin:0!important;padding:8px;background:#060a14;max-width:none!important}
html.sst-full #training{grid-template-areas:"l dr dr r" "l tp pt r" "l f f r" "l c c r"}html.sst-full #training .yardrow{width:min(100%,calc((100vh - 398px)*1.357));min-width:min(100%,560px);margin:0 auto!important}
@media (min-width:1000px) and (max-width:1240px){html.sbx-sst #training{grid-template-columns:190px minmax(0,1.5fr) minmax(0,1fr) 200px}}

html.sst-ph .wrap.game{padding:0;margin:0}html.sst-ph,html.sst-ph body{background:#060a14}html.sst-ph.sst-head header.top,html.sst-ph.sst-head #view{background:#fff;color:#131f3a}
html.sst-ph:not(.sst-head) header.top,html.sst-ph:not(.sst-head) #view{display:none!important}
html.sst-ph footer{display:none}
html.sst-ph #training{display:flex;flex-direction:column;align-items:stretch;gap:0;margin:0!important;padding:0 0 env(safe-area-inset-bottom);background:#060a14}
html.sst-ph .sst{border-radius:0}
#sst-bar{order:1;display:flex;align-items:center;gap:10px;padding:4px 8px 4px 12px;min-height:44px}#sst-bar b{font:400 19px/1 Anton,Impact,sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-bar span{color:#a7f3c0;font-size:12px;white-space:nowrap}#sst-bar button{margin-left:auto;min-height:40px;padding:0 12px;border-radius:10px;background:#233150;font-weight:800;display:flex;align-items:center;white-space:nowrap}
html.sst-ph #sst-top{order:2;height:clamp(148px,calc(100dvh - 604px),300px);border:0;border-top:1px solid #22304d;padding:6px 8px}
html.sst-ph #sst-top .tabs button{padding:7px 11px}html.sst-ph #sst-top td{padding:4px 1px}
html.sst-ph .yardrow{order:3}html.sst-ph .yard.st{border-radius:0!important}html.sst-ph .yard.st #ground{aspect-ratio:680/501!important}html.sst-ph .tray{margin:0;border-radius:0;order:9}
html.sst-ph #sst-ctl{order:4;gap:6px;padding:6px 8px}html.sst-ph #sst-ctl button{min-height:48px;font-size:11px}html.sst-ph #sst-ctl i{font-size:18px}
html.sst-ph #sbx-socdr{order:5;padding:2px 0 6px;border-radius:0;gap:0}html.sst-ph #sbx-socdr .w{flex-wrap:nowrap;overflow-x:auto;padding:0 8px;scrollbar-width:none}html.sst-ph #sbx-socdr .l,html.sst-ph #sbx-socdr .r,html.sst-ph #sbx-socdr .n{display:none!important}html.sst-ph #sbx-socdr button{flex:none;height:40px;font-size:13px;white-space:nowrap}
#sst-send{order:6;padding:4px 8px 6px;border-top:1px solid #1f2a44}#sst-send p{margin:0 0 5px;font-size:12px}#sst-send p b{color:#fff}#sst-send div{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px}#sst-send button{min-height:46px;border-radius:11px;background:#1a2337;border:1px solid #2a3654;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;font-weight:800;text-align:center;line-height:1.1}#sst-send button:not([disabled]){border-color:#22a04a;background:#14331f}#sst-send i{font-size:16px;line-height:1}
#sst-men{order:7;display:flex;gap:4px;overflow-x:auto;padding:6px 8px 10px;scrollbar-width:none;border-top:1px solid #1f2a44}#sst-men .mn{flex:none;width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;border-radius:10px;font-size:11px}#sst-men b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sst-men .r{opacity:.6}#sst-men [aria-pressed="true"]{background:#3a3010;outline:2px solid #ffd34d}
#sst-men .pie{width:36px;height:36px;border-radius:50%;background:conic-gradient(#3fbf5a calc(var(--p)*1%),#2a3654 0);display:grid;place-items:center}#sst-men .low .pie{background:conic-gradient(#e04646 calc(var(--p)*1%),#2a3654 0)}#sst-men .pie i{width:26px;height:26px;border-radius:50%;background:#0b1220;display:grid;place-items:center;font-size:12px;font-weight:800}
#sst-set{position:fixed;left:0;right:0;bottom:0;z-index:1200;max-height:72vh;overflow:auto;border-radius:16px 16px 0 0!important;padding:14px 12px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px #000c;border-top:2px solid #ffdd75}#sst-set h4 button{margin-left:auto;width:44px;height:36px;display:grid;place-items:center;border-radius:10px;background:#233150}#sst-set .sets{margin:0}#sst-set .sets button{min-height:48px}
html.sst-ph #training .sst .mc{gap:8px}html.sst-ph #training .sst .mh{margin-bottom:5px}html.sst-ph #training .sst .mh b{font-size:16px}html.sst-ph #training .sst .mg{grid-template-columns:repeat(9,minmax(0,1fr));gap:3px}html.sst-ph #training .sst .mg u{font-size:9px}html.sst-ph #training .sst .mg u i{display:none}html.sst-ph #training .sst .mg u i+i{display:inline}html.sst-ph #training .sst .mg b{font-size:16px}html.sst-ph #training .sst .mg s{display:block;font-size:10px;margin:0;line-height:1}html.sst-ph #training .sst .ring{width:66px;height:66px}html.sst-ph #training .sst .ring b{font-size:21px}html.sst-ph #training .sst .ring small{font-size:7px}html.sst-ph #training .sst .hint{padding:14px 8px}
@media (min-width:600px) and (min-height:501px){html.sst-ph #sst-top{height:210px}html.sst-ph #sst-men .mn{flex:1 0 62px}}
@media (orientation:portrait) and (max-width:600px) and (max-height:760px){#sst-bar{min-height:40px;padding-top:2px;padding-bottom:2px}#sst-bar button{min-height:36px}html.sst-ph #sst-top{height:118px;padding:4px 8px}html.sst-ph #training .sst .mh{margin-bottom:3px}html.sst-ph #training .sst .hint{padding:8px}html.sst-ph #sst-ctl{padding:4px 8px}html.sst-ph #sst-ctl button{min-height:44px}html.sst-ph #sbx-socdr{padding:0 0 4px}#sst-send{padding:4px 8px}#sst-send p{display:none}#sst-send button{min-height:44px}#sst-men{padding:3px 8px 5px}#sst-men .mn{padding:3px 2px}}
@media (orientation:landscape) and (max-height:500px){html.sst-ph #training{--fw:min(56vw,calc(100vh*1.357));padding-left:var(--fw)}html.sst-ph .yardrow{position:fixed;left:0;top:0;bottom:0;width:var(--fw);background:#060a14;display:grid!important;align-items:center}html.sst-ph .tray{display:none}html.sst-ph.sst-head .yardrow{display:none!important}html.sst-ph #sst-top{height:128px}html.sst-ph #sst-set{max-height:92vh;left:var(--fw)}html.sst-ph #sst-ctl button{min-height:42px}}`;
  window.__sbxSocSt = { draw };
  draw(); setInterval(() => { if (!document.hidden) draw(); }, 500);
})();

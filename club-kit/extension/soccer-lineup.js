// 🧩 Soccer lineup builder (Benton, Jan 1 2027: "How does the current formation builder look? Can we improve on that? Displaying all the skills easily
// and clearly and then rotating in players drag and drop like baseball one").
//  - It sits on top of SmallBall's own Lineup page and works it: every swap is the same two taps you'd make there, and Save is SmallBall's own Save.
//    Nothing is saved until you press it. If anything doesn't match up, this stays out of the way and SmallBall's page shows.
//  - The pitch shows each man's skills as bars, and the table shows every number. Tap a skill at the top of the table to see that skill on the pitch.
//  - Drag a man onto another man (finger: hold for a moment first), or tap the two. The Compare box says what you gain and lose before you let go.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocLineup) return;
  window.__sbxSocLineup = 1;
  const KEY = "sbx-soc-lineup", $ = (id) => document.getElementById(id), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SK = [["runPower", "Running", "Run"], ["kickPower", "Kicking", "Kick"], ["aim", "Aiming", "Aim"], ["dribble", "Dribbling", "Drib"], ["drive", "Driving", "Drive"], ["intercept", "Intercepting", "Int"], ["reaction", "Reaction", "React"], ["jumpSkill", "Jumping", "Jump"], ["catchSkill", "Catching", "Catch"]];
  const OUT = SK.slice(0, 7), NAME = Object.fromEntries(SK.map(([k, n]) => [k, n]));
  const TIER = ["#6b7280", "#a16207", "#94a3b8", "#84cc16", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#eab308"], col = (v) => TIER[Math.max(0, Math.min(10, Math.floor(v / 10)))];
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} };
  const wanted = () => { try { return JSON.parse(get("sbx-features") || "{}")?.soclineup !== false && !(JSON.parse(get("sbx-sport") || "{}")?.off || []).includes("soclineup"); } catch (_) { return true; } };
  const avg = (m) => OUT.reduce((t, [k]) => t + Number(m.skill[k]), 0) / 7, keep = (m) => (Number(m.skill.jumpSkill) + Number(m.skill.catchSkill)) / 2;
  const last = (m) => m.name.split(" ").pop(), short = (m) => { const p = m.name.trim().split(/\s+/); return p.length > 1 ? p[0][0] + ". " + p[p.length - 1] : m.name; };

  // ---- SmallBall's own page: read it and press it
  let nat = null, men = null, ord = [], saved = null, past = [], sel = -1, over = -1, sort = "", drag = null, msg = "", bad = "", eatClick = 0;
  const spots = () => [...nat.querySelectorAll("#pitchmap .spot, #bench .spot")].sort((a, b) => a.dataset.p - b.dataset.p);
  const seen = (el) => [...el.childNodes].find((n) => n.nodeType === 3)?.nodeValue.trim() || "", num = (el) => Number(el.querySelector("i")?.textContent);
  const form = () => Number(nat.querySelector('#forms [aria-pressed="true"]')?.dataset.f), shows = (i, s) => last(men[ord[i]]) === seen(s) && Math.floor(i ? avg(men[ord[i]]) : keep(men[ord[i]])) === num(s);
  // who stands where: SmallBall's page shows a last name and one number, so match those to your men. No clean match = leave the page alone
  function read() {
    const list = window.trainer?.club?.men, s = spots(); if (!list || list.length !== s.length || s.length !== 15) return null;
    men = list; if (ord.length === 15 && s.every((el, i) => shows(i, el))) return ord;
    const left = list.map((_, i) => i), out = [];
    for (let i = 0; i < 15; i++) { const ok = (m) => last(list[m]) === seen(s[i]) && Math.floor(i ? avg(list[m]) : keep(list[m])) === num(s[i]), m = ok(i) && left.includes(i) ? i : left.find(ok); if (m === undefined) return null; out.push(m); left.splice(left.indexOf(m), 1); }
    return out;
  }
  const tapSpot = (i) => spots()[i].click();
  function swap(i, j) { if (i === j) return; const on = spots().findIndex((s) => s.classList.contains("on")); if (on >= 0) tapSpot(on); tapSpot(i); tapSpot(j); [ord[i], ord[j]] = [ord[j], ord[i]]; if (!spots().every((s, n) => shows(n, s))) { ord = []; ord = read() || []; } }
  const snap = () => ({ o: [...ord], f: form() }), same = (a, b) => a.f === b.f && a.o.join() === b.o.join();
  function goTo(t) { if (form() !== t.f) nat.querySelector(`#forms [data-f="${t.f}"]`).click(); for (let i = 0; i < 15; i++) if (ord[i] !== t.o[i]) swap(i, ord.indexOf(t.o[i])); }
  function change(fn) { const b = snap(); fn(); if (!same(b, snap())) { past.push(b); msg = bad = ""; } sel = over = -1; draw(); }
  const move = (i, j) => change(() => swap(i, j));

  // ---- the page
  const val = (m, i) => sort && sort !== "tp" ? Number(m.skill[sort]) : sort === "tp" ? Number(m.tp) : i === 0 ? keep(m) : avg(m);
  const role = (i) => i > 10 ? "Bench" : spots()[i].querySelector("b").textContent;
  const bars = (m, i) => `<span class="bars" aria-hidden="true">${(i === 0 ? [SK[7], SK[8], SK[6], SK[5]] : OUT).map(([k]) => `<u class="${k === sort ? "lit" : ""}" style="--c:${col(m.skill[k])};--h:${Math.max(6, Math.min(100, m.skill[k]))}%"></u>`).join("")}</span>`;
  const card = (i) => { const m = men[ord[i]], v = val(m, i), r = role(i); return `<button type="button" class="cd ${i > 10 ? "bn" : ""}${sel === i ? " sel" : ""}${over === i ? " over" : ""}${drag?.live && drag.i === i ? " up" : ""}" data-i="${i}" ${i < 11 ? `style="left:${spots()[i].style.left};top:${spots()[i].style.top}"` : ""} aria-pressed="${sel === i}" aria-label="${esc(m.name)}, ${r}, ${sort ? (NAME[sort] || "TP") : i ? "average" : "keeping"} ${Math.floor(v)}"><span class="hd"><b>${r}</b><i style="--c:${sort === "tp" ? "#16a34a" : col(v)}">${Math.floor(v)}</i></span><em>${esc(last(m))}</em>${bars(m, i)}</button>`; };
  const cell = (v, k) => `<td class="${k === sort ? "lit" : ""}" style="--c:${col(v)}"><span>${Math.floor(v)}</span></td>`;
  function table() {
    const rows = ord.map((m, i) => i); if (sort) rows.sort((a, b) => val(men[ord[b]], b) - val(men[ord[a]], a));
    const th = (k, full, s) => `<th scope="col" aria-sort="${sort === k ? "descending" : "none"}"><button type="button" data-sort="${k}" title="${full}" aria-label="${full}">${s}</button></th>`;
    return `<table><thead><tr><th scope="col" class="sn"><button type="button" data-sort="" aria-label="Lineup order">Man</button></th>${SK.map(([k, n, s]) => th(k, n, s)).join("")}${th("tp", "Training points", "TP")}</tr></thead><tbody>${rows.map((i) => { const m = men[ord[i]], r = role(i); return `<tr data-i="${i}" class="${i > 10 ? "bn" : ""}${i === 11 && !sort ? " first" : ""}${sel === i ? " sel" : ""}${over === i ? " over" : ""}"><th scope="row" class="sn"><button type="button" data-i="${i}"><small class="p-${r}">${r === "Bench" ? "BN" : r}</small>${esc(short(m))}</button></th>${SK.map(([k]) => cell(m.skill[k], k)).join("")}<td class="pts${sort === "tp" ? " lit" : ""}"><span>${Math.floor(m.tp)}</span></td></tr>`; }).join("")}</tbody></table>`;
  }
  // what changes if these two swap: the man coming in against the man he replaces
  function compare() {
    if (sel < 0) return `<p>${matchMedia("(pointer:coarse)").matches ? "Hold a man and drag him onto another man, or tap the two of them." : "Drag a man onto another man, or click the two of them."} They trade places.</p>`;
    const b = over >= 0 && over !== sel ? over : -1, A = men[ord[sel]];
    if (b < 0) return `<p><b>${esc(A.name)}</b>, ${role(sel)}. Now pick who he trades places with.</p><div>${SK.map(([k, n]) => `<span style="border-bottom:3px solid ${col(A.skill[k])}">${n} <b>${Math.floor(A.skill[k])}</b></span>`).join("")}</div>`;
    let x = sel, y = b; if (x < 11 && (y > 10 || y === 0) && x !== 0) [x, y] = [y, x];   // x comes into y's spot
    const a = men[ord[x]], c = men[ord[y]], list = y === 0 ? [SK[7], SK[8], SK[6], SK[5]] : OUT;
    return `<p><b>${esc(short(a))}</b> in for <b>${esc(short(c))}</b> at ${role(y)}</p><div>${list.map(([k, , s]) => { const d = Math.floor(a.skill[k]) - Math.floor(c.skill[k]); return `<span class="${d > 0 ? "up" : d < 0 ? "dn" : ""}">${s} <b>${d > 0 ? "+" + d : d < 0 ? "−" + -d : "same"}</b></span>`; }).join("")}</div>`;
  }
  const team = () => ord.slice(1, 11).reduce((t, m) => t + avg(men[m]), 0) / 10;
  const marks = '<svg viewBox="0 0 680 800" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"><path d="M14 14H666V786H14ZM14 400H666M190 14V112H490V14M265 14V52H415V14M190 786V688H490V786M265 786V748H415V786"/><circle cx="340" cy="400" r="72"/></g></svg>';
  let html = "";
  function draw() {
    const el = $("sbx-slu"); if (!el || !nat || ord.length !== 15) return; const dirty = !same(snap(), saved), fs = [...nat.querySelectorAll("#forms [data-f]")];
    const h = `<div class="top"><div class="forms" role="group" aria-label="Formation">${fs.map((b) => `<button type="button" data-f="${b.dataset.f}" aria-pressed="${b.getAttribute("aria-pressed")}">${b.textContent}</button>`).join("")}</div><div class="acts"><button type="button" data-do="best">⭐ Best eleven</button><button type="button" data-do="undo" ${past.length ? "" : "disabled"}>↩ Undo</button><button type="button" data-do="reset" ${dirty ? "" : "disabled"}>Start over</button></div><div class="save${dirty ? " on" : ""}"><span class="${bad ? "bad" : ""}" role="status">${esc(bad || (dirty ? "Not saved yet." : msg || "This is your saved lineup."))}</span><button type="button" data-do="save" ${dirty ? "" : "disabled"}>Save the lineup</button></div></div>
<div class="grid"><div class="left"><div class="pitch">${marks}${ord.slice(0, 11).map((_, i) => card(i)).join("")}</div><div class="bench"><small>Bench: TP comes back twice as fast here</small><div>${[11, 12, 13, 14].map(card).join("")}</div></div></div>
<div class="right"><div class="cmp" aria-live="polite">${compare()}</div><div class="tbl">${table()}</div><p class="how">${sort ? `The pitch is showing <b>${sort === "tp" ? "TP" : NAME[sort]}</b>. Press Man to go back.` : "Press a skill at the top to sort by it and show it on the pitch."} Ten men out on the field average <b>${team().toFixed(1)}</b>.</p></div></div>
<button type="button" class="own" data-do="own">Use SmallBall's own lineup page</button>`;
    if (h === html) return; html = h; const a = document.activeElement, k = el.contains(a) && ["data-i", "data-sort", "data-f", "data-do"].map((n) => a.hasAttribute(n) && `${a.closest("tr") ? "tr " : ""}[${n}="${a.getAttribute(n)}"]`).find(Boolean), sc = el.querySelector(".tbl")?.scrollLeft || 0;
    el.innerHTML = h; if (sc) el.querySelector(".tbl").scrollLeft = sc; if (k) el.querySelector(k.startsWith("tr") ? "tr button" + k.slice(3) : k)?.focus({ preventScroll: true });
  }
  // while a man is being carried the page under the finger must stay the same (a phone drops the touch if its element goes), so only the marks change
  function mark() {
    const el = $("sbx-slu"); if (!el) return; html = "";
    for (const x of el.querySelectorAll(".cd, tr[data-i]")) { const i = +x.dataset.i; x.classList.toggle("sel", i === sel); x.classList.toggle("over", i === over); x.classList.toggle("up", !!drag?.live && drag.i === i && x.classList.contains("cd")); }
    el.querySelector(".cmp").innerHTML = compare();
  }
  function press(what) {
    if (what === "best") return change(() => { $("lauto").click(); ord = []; ord = read() || []; });
    if (what === "undo") { const t = past.pop(); if (t) { goTo(t); sel = over = -1; msg = bad = ""; draw(); } return; }
    if (what === "reset") return change(() => goTo(saved));
    if (what === "save") { bad = ""; msg = ""; $("lmsg").textContent = ""; $("lsave").click(); return; }
    if (what === "own") { set(KEY, "off"); tick(); }
  }
  // SmallBall says how the save went in its own line; say the same here
  const heard = new MutationObserver(() => { const m = $("lmsg"); if (!m || !nat?.isConnected) return; if (m.classList.contains("ok")) { const o = ord; ord = []; ord = read() || o; saved = snap(); past = []; msg = m.textContent; bad = ""; draw(); } else if (m.classList.contains("err")) { bad = m.textContent; draw(); } });

  function pick(i) { if (sel === i) sel = -1; else if (sel < 0) sel = i; else return move(sel, i); over = -1; draw(); }
  function wire(el) {
    const at = (t) => { const x = t?.closest?.("#sbx-slu .cd, #sbx-slu tr[data-i]"); return x ? +x.dataset.i : -1; };
    el.addEventListener("click", (e) => {
      if (Date.now() - eatClick < 80) return; const b = e.target.closest("button"), i = at(e.target);
      if (i >= 0) return pick(i); if (!b) return;
      if (b.dataset.f) change(() => nat.querySelector(`#forms [data-f="${b.dataset.f}"]`).click()); else if (b.dataset.sort !== undefined) { sort = sort === b.dataset.sort ? "" : b.dataset.sort; draw(); } else if (b.dataset.do) press(b.dataset.do);
    });
    el.addEventListener("pointerover", (e) => { if (e.pointerType !== "mouse" || drag || sel < 0) return; const i = at(e.target); if (i !== over) { over = i; mark(); } });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && sel >= 0) { sel = over = -1; draw(); } });
    const lift = () => { if (!drag) return; drag.live = true; sel = drag.i; over = -1; const m = men[ord[drag.i]], g = document.createElement("div"); g.id = "sbx-slu-ghost"; g.textContent = last(m); document.body.append(g); drag.g = g; drag.roll = setInterval(() => { if (!drag?.live) return; const up = 70 - drag.y, dn = drag.y - (innerHeight - 70), by = up > 0 && drag.y < drag.y0 - 20 ? -up : dn > 0 && drag.y > drag.y0 + 20 ? dn : 0; if (by) { scrollBy(0, by / 4); put(drag.x, drag.y); } }, 16); put(drag.x, drag.y); mark(); if (drag.touch) try { navigator.vibrate?.(15); } catch (_) {} };
    const put = (x, y) => { drag.g.style.transform = `translate(${x}px,${y}px) translate(-50%,-130%)`; const i = at(document.elementFromPoint(x, y)), o = i === drag.i ? -1 : i; if (o !== over) { over = o; mark(); } };
    const end = (drop) => { if (!drag) return; clearTimeout(drag.t); const d = drag; drag = null; clearInterval(d.roll); d.g?.remove(); if (!d.live) return; eatClick = Date.now(); const to = over; sel = over = -1; if (drop && to >= 0 && to !== d.i) move(d.i, to); else draw(); };
    el.addEventListener("pointerdown", (e) => { if (e.button || drag) return; const i = at(e.target); if (i < 0) return; const touch = e.pointerType !== "mouse"; drag = { i, id: e.pointerId, x: e.clientX, y: e.clientY, y0: e.clientY, touch, live: false }; if (touch) drag.t = setTimeout(lift, 220); });
    addEventListener("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); if (!drag.live) { if (drag.touch) { if (far > 9) { clearTimeout(drag.t); drag = null; } return; } if (far < 6) return; drag.x = e.clientX; drag.y = e.clientY; lift(); } drag.x = e.clientX; drag.y = e.clientY; put(e.clientX, e.clientY); });
    addEventListener("pointerup", (e) => { if (drag && e.pointerId === drag.id) end(true); }); addEventListener("pointercancel", (e) => { if (drag && e.pointerId === drag.id) end(false); });
    document.addEventListener("touchmove", (e) => { if (drag?.live) e.preventDefault(); }, { passive: false }); el.addEventListener("contextmenu", (e) => { if (drag?.touch) e.preventDefault(); });
    el.addEventListener("dragstart", (e) => e.preventDefault());
  }

  const root = document.documentElement; let wired = null;
  function tick() {
    const own = /^#\/lineup/.test(location.hash) && document.querySelector("#view .lineup"), off = get(KEY) === "off" || !wanted();
    if (!own || !own.querySelector("#pitchmap .spot") || !$("lsave") || !$("lauto") || off) {
      root.classList.remove("sbx-slu-on"); $("sbx-slu")?.remove(); if (drag) { drag.g?.remove(); clearTimeout(drag.t); clearInterval(drag.roll); drag = null; } nat = null; html = "";
      if (own && off && wanted() && !$("sbx-slu-back")) { const b = document.createElement("button"); b.id = "sbx-slu-back"; b.type = "button"; b.className = "btn"; b.textContent = "🧩 Use the Club Kit lineup builder"; b.onclick = () => { set(KEY, null); tick(); }; own.before(b); } else if (!own || !off) $("sbx-slu-back")?.remove();
      return;
    }
    $("sbx-slu-back")?.remove();
    if (own !== nat || !$("sbx-slu")) {
      if (own !== nat) { nat = own; ord = []; past = []; sel = over = -1; msg = bad = ""; html = ""; const o = read(); if (!o) { root.classList.remove("sbx-slu-on"); nat = null; return; } ord = [...o]; saved = snap(); heard.disconnect(); heard.observe($("lmsg"), { childList: true, characterData: true, subtree: true, attributes: true }); }
      const el = document.createElement("div"); el.id = "sbx-slu"; nat.before(el); html = ""; if (wired !== el) { wire(el); wired = el; } root.classList.add("sbx-slu-on");
    }
    if (!drag?.live) draw();
  }
  const CSS = `html.sbx-slu-on #view .lineup{display:none!important}#sbx-slu{margin-top:10px;color:var(--ink);font:14px/1.3 var(--f-body,system-ui,sans-serif);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#sbx-slu button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}#sbx-slu button:focus-visible{outline:3px solid #f5b301;outline-offset:1px}#sbx-slu button[disabled]{opacity:.4;cursor:default}
#sbx-slu .top{display:flex;flex-wrap:wrap;gap:8px 14px;justify-content:space-between;margin-bottom:10px}#sbx-slu .forms,#sbx-slu .acts{display:flex;flex-wrap:wrap;gap:6px}#sbx-slu .top button{min-height:40px;padding:0 13px;display:grid;place-items:center;border:1px solid var(--line);border-radius:8px;background:var(--panel);font-weight:700;white-space:nowrap}#sbx-slu .top button:not([disabled]):hover{border-color:#446041}#sbx-slu .forms [aria-pressed="true"]{background:#446041;border-color:#446041;color:#fff}
#sbx-slu .grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);gap:16px;align-items:start}#sbx-slu .pitch{position:relative;container-type:inline-size;aspect-ratio:68/74;background:repeating-linear-gradient(180deg,#3b8d3c 0 10%,#368437 10% 20%);border:3px solid #2c6e2d;border-radius:12px;overflow:hidden}#sbx-slu .pitch svg{position:absolute;inset:0;width:100%;height:100%}
#sbx-slu .cd{display:flex;flex-direction:column;gap:2px;width:16.6cqw;padding:4px 6px 5px;border-radius:8px;background:#0e1b33;color:#fff;border:2px solid #ffffffd0;box-shadow:0 2px 6px #0007;touch-action:manipulation;cursor:grab}#sbx-slu .pitch .cd{position:absolute;transform:translate(-50%,-50%);z-index:1}#sbx-slu .cd .hd{display:flex;justify-content:space-between;align-items:center;gap:2px}#sbx-slu .cd b{font-size:11px;color:#ffd34d;letter-spacing:.04em}#sbx-slu .cd i{font:800 14px/1.25 var(--f-body,system-ui);padding:0 5px;border-radius:5px;background:color-mix(in srgb,var(--c) 72%,#000);color:#fff}#sbx-slu .cd em{font:700 13px/1.2 var(--f-body,system-ui);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#sbx-slu .bars{display:flex;gap:2px;height:22px;align-items:flex-end}#sbx-slu .bars u{flex:1;height:100%;border-radius:2px;background:linear-gradient(0deg,var(--c) var(--h),#ffffff22 var(--h));text-decoration:none}#sbx-slu .bars u.lit{outline:1.5px solid #ffd34d}
#sbx-slu .cd:hover{border-color:#ffd34d}#sbx-slu .cd.sel{border-color:#ffd34d;box-shadow:0 0 0 3px #ffd34d;z-index:3}#sbx-slu .cd.over{background:#1d5c2c;border-color:#fff;box-shadow:0 0 0 3px #fff;z-index:4}#sbx-slu .cd.up{opacity:.45}
#sbx-slu .bench{margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel-2)}#sbx-slu .bench small{display:block;margin:0 2px 6px;font-size:12px}#sbx-slu .bench>div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}#sbx-slu .cd.bn{width:auto;background:#3b4560}
#sbx-slu .cmp{min-height:66px;padding:8px 11px;margin-bottom:8px;border:1px solid var(--line);border-left:5px solid #446041;border-radius:8px;background:var(--panel-2)}#sbx-slu .cmp p{margin:0}#sbx-slu .cmp div{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:5px}#sbx-slu .cmp span{padding:1px 7px;border-radius:5px;border:1px solid var(--line);background:var(--panel);font-size:12.5px}#sbx-slu .cmp .up{background:#15803d;border-color:#15803d;color:#fff}#sbx-slu .cmp .dn{background:#b91c1c;border-color:#b91c1c;color:#fff}
#sbx-slu .tbl{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--panel)}#sbx-slu table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0;font-variant-numeric:tabular-nums}#sbx-slu th,#sbx-slu td{padding:0!important;border:0!important;border-bottom:1px solid var(--line)!important;text-align:center;background:none;color:inherit;height:35px;text-transform:none;letter-spacing:0}#sbx-slu .sn{width:25%;text-align:left}#sbx-slu thead th{background:#446041;color:#fff}#sbx-slu thead button{width:100%;min-height:40px;display:grid;place-items:center;font:700 12px var(--f-body,system-ui);color:#fff}#sbx-slu thead .sn button{place-items:center start;padding-left:10px}#sbx-slu thead th[aria-sort="descending"]{background:#ffd34d}#sbx-slu thead th[aria-sort="descending"] button{color:#111}
#sbx-slu tbody tr{cursor:grab}#sbx-slu tbody .sn button{display:flex;align-items:center;gap:6px;width:100%;height:35px;padding:0 4px 0 6px;font:700 13px var(--f-body,system-ui);white-space:nowrap;overflow:hidden}#sbx-slu tbody small{flex:none;width:33px;padding:2px 0;border-radius:4px;text-align:center;font:800 10.5px var(--f-body,system-ui);color:#fff;background:#64748b}#sbx-slu .p-GK{background:#b45309}#sbx-slu .p-DEF{background:#1d4ed8}#sbx-slu .p-MID{background:#15803d}#sbx-slu .p-FWD{background:#b91c1c}
#sbx-slu td span{display:grid;place-items:center;height:27px;margin:0 2px;border-radius:5px;font-weight:700;font-size:13px;background:color-mix(in srgb,var(--c,transparent) 26%,var(--panel));border-bottom:3px solid var(--c,transparent)}#sbx-slu td.lit span{background:color-mix(in srgb,var(--c,#16a34a) 55%,var(--panel))}#sbx-slu .pts span{border:0;background:none;color:#15803d}#sbx-slu tr.first th,#sbx-slu tr.first td{border-top:3px solid #446041!important}#sbx-slu tbody tr:hover{background:var(--panel-2)}#sbx-slu tbody tr.sel{background:#ffe9a3;color:#111}#sbx-slu tbody tr.over{background:#bfe5c6;color:#111}
#sbx-slu .how{margin:7px 2px 0;font-size:13px}#sbx-slu .save{display:flex;align-items:center;gap:12px}#sbx-slu .save span{font-weight:700}#sbx-slu .save .bad{color:#b91c1c}#sbx-slu .top .save button{min-height:40px;padding:0 18px;border-color:#c8102e;background:#c8102e;color:#fff;font-weight:800}#sbx-slu .own{font-size:13px;text-decoration:underline;min-height:32px;padding:6px 2px}#sbx-slu-back{margin:10px 0}
#sbx-slu-ghost{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;padding:8px 14px;border-radius:9px;background:#ffd34d;color:#111;font:800 15px system-ui,sans-serif;box-shadow:0 6px 18px #0008}
@media(min-width:601px){#sbx-slu .top{position:sticky;top:0;z-index:6;padding:6px 0;background:var(--bg,var(--panel))}}@media(min-width:901px){#sbx-slu .left{display:grid;grid-template-columns:minmax(0,1fr) 104px;gap:10px;align-items:start}#sbx-slu .bench{margin:0;padding:7px 6px}#sbx-slu .bench>div{grid-template-columns:minmax(0,1fr)}#sbx-slu .grid{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}}@media(min-width:1180px){html.sbx-slu-on main#view{max-width:1400px}}@media(max-width:900px){#sbx-slu .grid{grid-template-columns:minmax(0,1fr)}#sbx-slu .pitch{max-width:640px;margin:0 auto;width:100%}}
@media(max-width:600px){#sbx-slu .top{gap:6px}#sbx-slu .save:not(.on){width:100%;justify-content:flex-end}#sbx-slu .save.on{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:900;justify-content:space-between;padding:8px 8px 8px 14px;border-radius:12px;background:#0e1b33;color:#fff;box-shadow:0 4px 18px #0008}#sbx-slu .save.on .bad{color:#ffb4b4}#sbx-slu .top .save button{min-height:44px}#sbx-slu:has(.save.on){padding-bottom:70px}#sbx-slu .forms{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;width:100%}#sbx-slu .forms button{padding:0;font-size:12.5px;letter-spacing:-.02em}#sbx-slu .acts{width:100%}#sbx-slu .acts button{flex:1;padding:0 6px}#sbx-slu .cd{padding:2px 3px 3px;border-width:1.5px;gap:1px;border-radius:6px;width:16cqw}#sbx-slu .cd b{font-size:9.5px;letter-spacing:0}#sbx-slu .cd i{font-size:12px;padding:0 3px}#sbx-slu .cd em{font-size:11.5px}#sbx-slu .bars{height:15px;gap:1px}#sbx-slu .bench{padding:6px}#sbx-slu .bench>div{gap:5px}#sbx-slu .right{margin-top:-6px}#sbx-slu .sn{width:31%}#sbx-slu tbody .sn button{padding:0 1px 0 2px;gap:3px;font-size:11.5px;letter-spacing:-.02em}#sbx-slu tbody small{width:26px;font-size:9.5px}#sbx-slu td span{margin:0 1px;font-size:12px}#sbx-slu thead button{font-size:9px;letter-spacing:-.05em}#sbx-slu thead th{letter-spacing:0!important}#sbx-slu thead .sn button{font-size:12px;padding-left:5px}#sbx-slu th,#sbx-slu td{height:38px}#sbx-slu tbody .sn button{height:38px}}`;
  const st = document.createElement("style"); st.id = "sbx-slu-css"; st.textContent = CSS; (document.head || root).append(st);
  addEventListener("hashchange", () => setTimeout(tick, 60)); setInterval(() => { if (!document.hidden) tick(); }, 300); tick();
})();

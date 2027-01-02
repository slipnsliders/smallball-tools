// ⚽🎟 Soccer Ticket inventory and ⚡ QuickDraw QuickTrain (Benton, Jan 2 2027: "Need to bring over ticket management and quick draw qt from baseball to soccer").
// #/tickets: every ticket on every soccer club you own, by ticket or by club. Gift one, send a whole kind, drop one in the soccer chat, or go use it in the trainer.
// #/tickets/quickdraw: use a Quick Train on any of your clubs without opening the trainer. Same rules as baseball's (Benton, Dec 24: "Need multiple taps to
// confirm or at least a solid system for this"): 1) pick the ticket and the club, 2) ⚡ Train reads both again and shows a check, 3) a separate ✅ Yes, use it in
// another spot, asleep for a second so a double tap can't reach it. Only that button uses a ticket, one at a time, in one tab at a time, and nothing is ever sent
// twice: with no clear answer the tray is read again instead. Every other kind of ticket is used in SmallBall's own tray.
// What it sends, only after you press the button in the box: POST /clubs/<yours>/tickets/<id>/give | drop | use, the same calls SmallBall's tray makes.
// Everything else is GET. SmallBall trains the men; the numbers in a report are its own, read before and after. The guess before is SmallBall's own sum for a rep
// (page v0.9.62: 3 TP a lesson, smaller as the skill rises, times his gift), as a range. Only your own men, kept in this browser (sbx-soc-qd-log). Nothing else is sent.
// Soccer and baseball club numbers overlap: every key here starts with sbx-soc-. There is no soccer Prize Vault, so no Donate button.
// Off: sbx-features soctix / socqd = false, or "off": ["socqd"] in docs/soccer/flip.json. Test: node tools/soccer-tickets-test.mjs
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-stixon")) return; root.setAttribute("data-sbx-stixon", "");
  const SK = [["runPower", "Running"], ["kickPower", "Kicking"], ["aim", "Aiming"], ["dribble", "Dribbling"], ["drive", "Driving"], ["intercept", "Intercepting"], ["reaction", "Reaction"], ["jumpSkill", "Jumping"], ["catchSkill", "Catching"]], NAME = Object.fromEntries(SK);
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (_) { return false; } };
  const jget = (k, d) => { try { const v = JSON.parse(get(k) || "null"); return v && typeof v === "object" ? v : d; } catch (_) { return d; } };
  const feat = (k) => jget("sbx-features", {})[k] !== false && ![].concat(jget("sbx-sport", {}).off || []).includes(k), on = () => feat("soctix"), qdOn = () => on() && feat("socqd");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), $ = (id) => document.getElementById(id), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), N = (v) => Number(v) || 0;
  const colour = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#416d43"), plural = (n, t) => n + " " + t + (n === 1 ? "" : "s");

  // ── reading ──
  async function api(p, body) {
    const r = await fetch(location.origin + "/soccer/api" + p, { method: body ? "POST" : "GET", credentials: "same-origin", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error((j && j.error) || "SmallBall said no (" + r.status + ")"), { status: r.status }); return j || {};
  }
  async function send(p, body) {   // ok = SmallBall said yes, no = it refused and nothing happened, lost = no clear answer
    try { await api(p, body); return { ok: true }; } catch (e) { return e.status && e.status < 500 ? { no: e.message } : { lost: true }; }
  }
  let ME = null, meAt = 0, skew = 0; const INV = {}, MEN = {};   // INV: each club's tray, MEN: its men and their TP at the last read
  async function me(force) { if (!ME || force || Date.now() - meAt > 3e5) { ME = await api("/me"); meAt = Date.now(); } return ME; }
  const clubs = () => (ME && ME.login && ME.allowed !== false && Array.isArray(ME.clubs) ? ME.clubs : []), ids = () => clubs().map((c) => String(c.club_id)), club = (id) => clubs().find((c) => String(c.club_id) === String(id)) || {}, nm = (id) => String(club(id).name || "Club " + id);
  const now = () => Date.now() + skew;
  async function tray(id) {
    const j = await api("/clubs/" + N(id) + "/tickets"); if (!Array.isArray(j.tickets)) throw new Error("shape"); if (j.now) skew = (Date.parse(j.now) || Date.now()) - Date.now();
    INV[id] = { at: Date.now(), t: j.tickets, max: N(j.max), days: N(j.holiday_days) || 14 }; return j.tickets;
  }
  async function trayOr(id) { try { await tray(id); } catch (_) { INV[id] = { ...(INV[id] || { t: [] }), at: Date.now(), err: true }; } }
  const pct = (M) => (M.length ? Math.round(M.reduce((s, m) => s + Math.min(100, m.tp), 0) / M.length) : null);
  async function menOf(id) {
    const d = await api("/clubs/" + N(id)), c = d.club; if (!c || !Array.isArray(d.men) || !d.men.length || !ids().includes(String(id))) throw new Error("shape");
    const men = d.men.map((m) => ({ id: String(m.man_id), name: String(m.name ?? ""), tp: Math.max(0, N(m.tp)), s: SK.map(([k]) => N((m.skill || {})[k])), g: SK.map(([k]) => { const g = Number((m.gift || {})[k]); return g > 0 ? g : 50; }) }));
    return (MEN[id] = { at: Date.now(), men, tp: pct(men), away: !!(c.retired_since || Date.parse(c.holiday_until || "") > now()) });
  }

  // ── what a ticket is ──
  const mix = (t) => { const M = t.kind === "qt" && t.mix ? Object.entries(t.mix).filter(([, n]) => n > 0) : []; return M.length ? M.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) : null; };
  const KIND = {
    qt: ["⚡", "Quick Train", "Every man spends all his TP on it, right now. A man with no TP gets nothing from it."],
    holiday: ["🏖", "Holiday", "The club goes away: not a skill slips and no mood is lost. Training, or starting a match yourself, ends it early."],
    sabbatical: ["🧳", "Sabbatical", "The club goes away for six months: not a skill slips and no mood is lost. Training, or starting a match yourself, ends it early."],
    retirement: ["🪑", "Retirement", "The club retires with its stars and its mood frozen, for as long as you like. Training, or starting a match yourself, brings it back."],
    balls: ["⚽", "Field Balls", "More balls for the practice field in the Standard Trainer."],
    vanity_id: ["🔢", "Vanity ID", "Start a club with the number you want, 1000 to 9999, if it is free."],
    name_changer: ["✏️", "Name Changer", "Opens every name again: the men, the team's name and letters, and the colors, until your next BigLeague match."],
    dt: ["🏋️", "Deluxe Trainer", "Opens the Deluxe Trainer on a club, for good."],
    pack: ["📦", "Ticket pack", "One of every Quick Train."],
  };
  const icon = (t) => (KIND[t.kind] || ["🎟"])[0], what = (t) => (KIND[t.kind] || [, , "A SmallBall ticket."])[2];
  function label(t, short) {
    const M = mix(t), all = M && M.reduce((a, x) => a + x[1], 0);
    if (M) return "Crafted: " + M.map(([k, n]) => Math.round(100 * n / all) + "% " + (NAME[k] || k)).join(", "); if (t.kind === "qt") return (short ? "" : "Quick Train: ") + (NAME[t.arg] || t.arg || "");
    if (t.kind === "holiday") { const d = N(t.arg) || 14; return "Holiday, " + (d % 7 ? plural(d, "day") : plural(d / 7, "week")); } if (t.kind === "balls") return "Field Balls, set of " + (N(t.arg) || 3);
    return KIND[t.kind] ? KIND[t.kind][1] : String(t.kind || "Ticket").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  }
  const keyOf = (t) => { const M = mix(t); return t.kind + ":" + (M ? M.map((x) => x.join("")).join() : t.arg ?? ""); };
  const cooking = (t) => Math.max(0, (Date.parse(t.ready_at || "") || 0) - now()), mins = (ms) => plural(Math.ceil(ms / 6e4), "minute");
  const crest = (id) => { const c = club(id), k = c.kit || {}; return '<span class="stk-cr" aria-hidden="true" style="background:linear-gradient(135deg,' + colour(k.shirt) + " 62%," + colour(k.shorts) + ' 62%)">' + esc(String(c.letters || "").slice(0, 3)) + "</span>"; };

  // ── the page ──
  const route = () => /^#\/tickets(?:\/(quickdraw))?$/.exec(location.hash);
  const P = { view: get("sbx-soc-tix-view") === "club" ? "club" : "ticket", q: "", busy: false, at: 0, err: "" }; let box = null, held = false;
  for (const e of ["pointerdown", "pointerup", "pointercancel"]) addEventListener(e, () => { held = e === "pointerdown"; }, { capture: true, passive: true });   // a redraw never swaps a button out from under a press
  async function load(force) {
    if (P.busy) return; P.busy = true; P.err = ""; draw();
    try {
      await me(force); await Promise.all(ids().filter((id) => force || !INV[id] || INV[id].err || Date.now() - INV[id].at > 6e4).slice(0, 15).map((id) => trayOr(id).then(draw))); P.at = Date.now();
      if (!clubs().length) P.err = ME && ME.login ? 'You have no soccer club yet. <a href="#/new">Start one</a>' : "Log in to SmallBall first, then come back here.";
    } catch (_) { P.err = "SmallBall didn't answer. Try ↻ Refresh in a minute."; }
    P.busy = false; draw();
  }
  function draw() {
    if (!box || !route()) return; if (held) { clearTimeout(P.tm); P.tm = setTimeout(draw, 300); return; }
    const q = P.q.trim().toLowerCase().replace(/^#/, ""), hit = (id, t) => !q || [label(t), icon(t), nm(id), id].some((x) => String(x).toLowerCase().includes(q)), L = ids().flatMap((id) => ((INV[id] || {}).t || []).filter((t) => hit(id, t)).map((t) => [id, t])), all = ids().reduce((n, id) => n + ((INV[id] || {}).t || []).length, 0);
    const chip = (id, T, by) => { const c = T.every(cooking); return '<button type="button" class="stk-c" data-stk="pick|' + id + "|" + N(T[0].ticket_id) + '">' + (by ? '<span class="stk-i">' + icon(T[0]) + "</span><span>" + esc(label(T[0])) + "</span>" : crest(id) + "<span>" + esc(nm(id)) + "</span>") + (T.length > 1 ? "<b>×" + T.length + "</b>" : "") + (c ? "<small>⏳ crafting</small>" : "") + "</button>"; };
    const sets = (A, f) => { const M = new Map(); for (const x of A) { const k = f(x); if (!M.has(k)) M.set(k, []); M.get(k).push(x); } return [...M.values()]; }, free = (A) => A.filter(([, t]) => !cooking(t));
    const order = (t) => (t.kind === "qt" ? (mix(t) ? 50 : SK.findIndex((x) => x[0] === t.arg)) : 99), sec = (t, n, x) => '<section class="stk-bx"><div class="stk-hd" role="heading" aria-level="2"><span>' + t + "</span><span>" + n + "</span></div>" + x + "</section>";
    let h = '<div class="stk-top"><div role="heading" aria-level="1" class="stk-h1">🎟 Ticket inventory</div><span>' + (P.busy ? "Reading your trays…" : P.at ? plural(all, "ticket") + " on " + plural(ids().length, "club") : "") + "</span></div>" +
      '<div class="stk-row">' + (qdOn() ? '<a class="stk-q stk-go" href="#/tickets/quickdraw">⚡ QuickDraw QuickTrain</a>' : "") + '<button type="button" class="stk-q" data-stk="view|ticket" aria-pressed="' + (P.view === "ticket") + '">🎟 By ticket</button><button type="button" class="stk-q" data-stk="view|club" aria-pressed="' + (P.view === "club") + '">⚽ By club</button><input type="search" class="stk-s" data-stkq placeholder="🔎 Find a ticket or club" aria-label="Find a ticket or club" autocomplete="off" spellcheck="false" value="' + esc(P.q) + '"><button type="button" class="stk-q" data-stk="load">↻ Refresh</button><a class="stk-q" href="#/shop">🛒 Ticket Shop</a></div>';
    if (P.err) h += '<p class="stk-emp">' + P.err + "</p>";
    else if (P.view === "ticket") {
      for (const [t, A] of [["⚡ Quick Trains", L.filter((x) => x[1].kind === "qt")], ["🎟 Other tickets", L.filter((x) => x[1].kind !== "qt")]]) if (A.length) h += sec(t, "×" + A.length, sets(A, (x) => keyOf(x[1])).sort((a, b) => order(a[0][1]) - order(b[0][1]) || label(a[0][1]).localeCompare(label(b[0][1]))).map((S) => { const F = free(S); return '<div class="stk-l"><div class="stk-n"><span class="stk-i">' + icon(S[0][1]) + "</span><b>" + esc(label(S[0][1], 1)) + "</b><i>×" + S.length + '</i></div><div class="stk-cs">' + sets(S, (x) => x[0]).map((C) => chip(C[0][0], C.map((x) => x[1]))).join("") + (F.length > 1 ? '<button type="button" class="stk-c stk-all" data-stk="all|' + esc(keyOf(S[0][1])) + '">📦 Send all ' + F.length + "</button>" : "") + "</div></div>"; }).join(""));
      if (!L.length) h += '<p class="stk-emp">' + (P.busy || !P.at ? "Reading your tickets…" : q ? "No ticket or club matches that." : 'No tickets on your soccer clubs yet. Quick Trains and Holidays you buy or are given land here.') + "</p>";
    } else for (const id of ids()) {
      const I = INV[id], A = L.filter((x) => x[0] === id), F = free(A); if (q && !A.length) continue;
      h += sec(crest(id) + " " + esc(nm(id)), I && !I.err ? I.t.length + (I.max ? " of " + I.max : "") : "", '<div class="stk-l"><div class="stk-cs">' + (!I ? "Reading…" : I.err && !I.t.length ? "This tray couldn't be read. Try ↻ Refresh." : A.length ? sets(A, (x) => keyOf(x[1])).sort((a, b) => order(a[0][1]) - order(b[0][1])).map((C) => chip(id, C.map((x) => x[1]), 1)).join("") : "No tickets on this club.") + (F.length > 1 && !q ? '<button type="button" class="stk-c stk-all" data-stk="club|' + id + '">📦 Send everything, ' + F.length + "</button>" : "") + "</div></div>");
    }
    h += '<p class="stk-ft">Tap a ticket to gift it, drop it in the chat or use it. Nothing is sent until you confirm, and a ticket you give away can\'t be taken back. Crafting and 2 for 1 stay in SmallBall\'s own tray, beside the Standard Trainer.</p>';
    if (box.dataset.h === h) return; const f = document.activeElement, c = f && f.matches("[data-stkq]") ? f.selectionStart : null, k = f && box.contains(f) && f.dataset.stk; box.dataset.h = h; box.innerHTML = h;
    if (c != null) { const e = box.querySelector("[data-stkq]"); e.focus({ preventScroll: true }); try { e.setSelectionRange(c, c); } catch (_) {} } else if (k) box.querySelector('[data-stk="' + CSS.escape(k) + '"]')?.focus({ preventScroll: true });
  }
  function pressed(v) {
    const [a, id, n] = v.split("|"), T = (INV[id] || {}).t || [], rest = v.slice(a.length + 1);
    if (a === "view") { P.view = id; put("sbx-soc-tix-view", id); draw(); } else if (a === "load") load(true);
    else if (a === "pick") { const t = T.find((x) => String(x.ticket_id) === n); if (t) pick(id, t); }
    else if (a === "all") { const L = ids().flatMap((c) => ((INV[c] || {}).t || []).filter((t) => keyOf(t) === rest && !cooking(t)).map((t) => [c, t])); if (L.length) give(L, label(L[0][1])); }
    else if (a === "club") { const L = T.filter((t) => !cooking(t)).map((t) => [id, t]); if (L.length) give(L, "tickets, everything on " + nm(id)); }
  }
  function show() {
    const r = on() && route(), v = $("view");
    if (!r || !v) { if (box) { box.remove(); box = null; root.removeAttribute("data-sbx-stix"); } if (D && !busy() && !r) shut(); return; }
    css(); if (!box) { box = document.createElement("div"); box.id = "sbx-stk"; box.className = "wrap"; v.before(box); root.setAttribute("data-sbx-stix", "");
      box.addEventListener("click", (e) => { const b = e.target.closest("[data-stk]"); if (b) pressed(b.dataset.stk); }); box.addEventListener("input", (e) => { if (e.target.matches("[data-stkq]") && !e.isComposing) { P.q = e.target.value; draw(); } }); }
    document.querySelector('#nav [data-nav="training"]')?.classList.add("on"); draw(); load();
    if (r[1]) { try { history.replaceState(history.state, "", "#/tickets"); } catch (_) {} if (qdOn()) qdOpen(); }
  }

  // ── one box at a time ── D = the open dialog. It won't close on a stray press while something is being sent
  let D = null, back = null, sending = false; const busy = () => sending || QD.busy;
  function shut(force) { if (!D || (busy() && !force)) return; D.remove(); D = null; if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; if (!busy()) draw(); }
  function dialog(title, html, cls) {
    css(); const old = D; if (old) old.remove(); else back = document.activeElement; D = document.createElement("div"); D.id = "sbx-stk-m"; if (cls) D.className = cls;
    D.innerHTML = '<div class="stk-box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" tabindex="-1"><div class="stk-bt"><b>' + esc(title) + '</b><button type="button" data-x aria-label="Close">✕</button></div><div data-b>' + html + "</div></div>";
    let down = null; D.addEventListener("pointerdown", (e) => { down = e.target; }); D.addEventListener("click", (e) => { if (e.target.closest("[data-x]") || (e.target === D && down === D)) shut(); });
    D.addEventListener("keydown", (e) => { if (e.key !== "Tab") return; const L = [...D.querySelectorAll("a[href],button,input")].filter((x) => !x.disabled && x.getClientRects().length), i = L.indexOf(document.activeElement); if (!L.length) return; if (e.shiftKey ? i <= 0 : i === L.length - 1) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } });
    document.body.append(D); D.firstElementChild.focus({ preventScroll: true }); return D.querySelector("[data-b]");
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && D) { e.stopPropagation(); shut(); } }, true);
  const acts = (x) => '<div class="stk-ac">' + x + "</div>", btn = (k, t, go, off) => '<button type="button" class="stk-b' + (go ? " stk-y" : "") + '" data-k="' + k + '"' + (off ? " disabled" : "") + ">" + t + "</button>";
  const press = (b, M) => { b.onclick = (e) => { const x = e.target.closest("[data-k]"); if (x && !x.disabled && !QD.busy && M[x.dataset.k]) M[x.dataset.k](x); }; };
  function trainer(id) {   // SmallBall's own club picker first, then its trainer; its tray sits beside the Standard one
    shut(); const s = $("pickclub"), h = "#/training"; if (s && s.value !== String(id) && [...s.options].some((o) => o.value === String(id))) { s.value = String(id); s.dispatchEvent(new Event("change", { bubbles: true })); setTimeout(() => { location.hash = h; }, 700); } else location.hash = h;
  }

  // one ticket: what it is, and what you can do with it
  function pick(id, t) {
    const same = INV[id].t.filter((x) => keyOf(x) === keyOf(t)), L = same.filter((x) => !cooking(x)), from = [...new Set(same.map((x) => x.gift_name).filter(Boolean))], n = L[0];
    const b = dialog(icon(t) + " " + label(t), "<p><b>" + esc(nm(id)) + "</b> (⚽ #" + N(id) + ") has " + same.length + (same.length > 1 ? " of these" : "") + ".</p><p>" + esc(what(t)) + "</p>" + (from.length ? "<p>🎁 A gift from " + esc(from.join(", ")) + "</p>" : "") +
      (!n ? "<p>⏳ Still crafting: ready in " + mins(Math.min(...same.map(cooking))) + ".</p>" + acts(btn("x", "OK", 1)) :
        acts((t.kind === "qt" && qdOn() ? btn("qd", "QuickDraw", 1) : "") + (t.kind === "vanity_id" ? '<a class="stk-b stk-y" href="#/build">🔢 Start a club with it</a>' : btn("use", "🏋️ Use in trainer", t.kind !== "qt" || !qdOn())) + btn("gift", "🎁 Gift") + (L.length > 1 ? btn("all", "📦 Send all " + L.length) : "") + btn("drop", "📣 Drop in chat")) + (t.kind === "vanity_id" ? "" : '<p class="stk-mu">In the trainer, pick the Standard one: SmallBall\'s ticket tray is beside it.</p>')));
    press(b, { x: () => shut(), use: () => trainer(id), gift: () => give([[id, n]], label(n)), all: () => give(L.map((x) => [id, x]), label(n)), drop: () => drop(id, n), qd: () => qdOpen({ k: keyOf(n), S: id }) });
  }
  const gone = (id, t) => { if (INV[id]) INV[id].t = INV[id].t.filter((x) => x.ticket_id !== t.ticket_id); };
  function drop(id, t) {
    const b = dialog("📣 Drop it in the soccer chat", "<p><b>" + esc(icon(t) + " " + label(t)) + "</b> from <b>" + esc(nm(id)) + "</b></p><p>It sits in the soccer chat, and the first owner to grab it gets it. It can't be taken back.</p><p role=\"status\" data-m></p>" + acts(btn("no", "Cancel") + btn("yes", "📣 Drop it", 1)));
    press(b, { no: () => shut(), yes: async () => {
      if (busy()) return; sending = true; b.querySelectorAll("button").forEach((x) => (x.disabled = true)); const m = b.querySelector("[data-m]"); m.textContent = "Sending…"; const r = await send("/clubs/" + N(id) + "/tickets/" + N(t.ticket_id) + "/drop", {}); sending = false;
      if (r.ok) { gone(id, t); done("📣 Dropped", "It's in the soccer chat now."); } else if (r.no) { m.textContent = "SmallBall said: " + r.no; b.querySelectorAll("button").forEach((x) => (x.disabled = false)); } else done("⚠️ No clear answer", "SmallBall didn't answer, so I can't tell if it went. Look at the tray before you try again.");
      trayOr(id).then(draw);
    } });
  }
  const done = (t, x) => { press(dialog(t, "<p>" + x + "</p>" + acts(btn("ok", "OK", 1))), { ok: () => shut() }); };
  // 🎁 one ticket, or 📦 a whole pile. A pile asks twice (Benton, Dec 13: "have a double confirm on sending all if sending somewhere"), then goes one at a time and stops at the first no
  function give(list, title) {
    const many = list.length > 1, from = [...new Set(list.map((x) => x[0]))], mine = ids().filter((id) => from.length > 1 || id !== from[0]); let to = null, tm = 0, look = 0, found = [];
    const b = dialog(many ? "📦 Send all " + list.length : "🎁 Gift a ticket", "<p><b>" + (many ? list.length + " × " : "") + esc(title) + "</b> from <b>" + from.map((id) => esc(nm(id))).join(", ") + '</b></p><label class="stk-la">Who gets ' + (many ? "them" : "it") + '? A club\'s name, its number or its owner<input data-to autocomplete="off" spellcheck="false" placeholder="Club, number or owner"></label><div class="stk-pk" data-found></div>' + (mine.length ? '<p class="stk-mu">Or one of your own clubs:</p><div class="stk-pk">' + mine.map((id) => '<button type="button" data-k="to" data-id="' + N(id) + '">' + esc(nm(id)) + "<small>⚽ #" + N(id) + "</small></button>").join("") + "</div>" : "") + '<p role="status" data-m></p>' + acts(btn("no", "Cancel") + btn("go", many ? "Next ›" : "🎁 Give it", 1, 1)));
    const m = b.querySelector("[data-m]"), go = b.querySelector('[data-k="go"]'), F = b.querySelector("[data-found]"), S = () => list.filter(([id]) => to && id !== to.id);
    const set = (x) => { to = x; b.querySelectorAll('[data-k="to"]').forEach((e) => e.setAttribute("aria-pressed", String(!!x && e.dataset.id === x.id))); go.disabled = !x || !S().length; m.innerHTML = !x ? "" : S().length ? "To <b>" + esc(x.name) + "</b> (⚽ #" + N(x.id) + (x.owner ? ", " + esc(x.owner) : "") + ")" + (many ? "" : ". A gift can't be taken back.") : "Those are on that club already."; };
    b.querySelector("[data-to]").oninput = (e) => { clearTimeout(tm); set(null); const q = e.target.value.trim().replace(/^#/, ""), my = ++look; F.innerHTML = ""; if (!q) return; tm = setTimeout(async () => {
      try { const r = await api("/clubs?q=" + encodeURIComponent(q) + "&limit=12"); if (my !== look) return; found = (r.clubs || []).filter((c) => !c.house && (many || String(c.club_id) !== from[0])).slice(0, 6); F.innerHTML = found.map((c) => '<button type="button" data-k="to" data-id="' + N(c.club_id) + '">' + esc(c.name) + "<small>⚽ #" + N(c.club_id) + (c.owner ? " · " + esc(c.owner) : "") + "</small></button>").join("") || '<p class="stk-mu">No club by that name, number or owner.</p>'; } catch (_) { if (my === look) F.innerHTML = '<p class="stk-mu">The search didn\'t answer. Try again.</p>'; }
    }, 250); };
    press(b, { no: () => shut(), to: (e) => { const c = found.find((x) => String(x.club_id) === e.dataset.id); set({ id: e.dataset.id, name: c ? c.name : nm(e.dataset.id), owner: c && c.owner }); }, go: () => {
      const L = S(); if (!L.length) return; if (!many) return mail(L, to, title);
      press(dialog("✋ Are you sure?", "<p>Send <b>" + L.length + " × " + esc(title) + "</b> to <b>" + esc(to.name) + "</b> (⚽ #" + N(to.id) + (to.owner ? ", " + esc(to.owner) : "") + ")?</p><p><b>This can't be taken back.</b> Every one of them leaves " + (from.length > 1 ? "your clubs" : "that club") + ".</p>" + acts(btn("bk", "‹ Back") + btn("yes", "Yes, send all " + L.length, 1))), { bk: () => give(list, title), yes: () => mail(L, to, title) });
    } });
  }
  async function mail(L, to, title) {
    if (busy()) return; sending = true; const b = dialog(L.length > 1 ? "📦 Sending" : "🎁 Sending", '<p role="status" data-m></p>'); let n = 0, bad = "";
    for (const [id, t] of L) {
      b.querySelector("[data-m]").textContent = "Sending " + (n + 1) + " of " + L.length + "…"; const r = await send("/clubs/" + N(id) + "/tickets/" + N(t.ticket_id) + "/give", { to: String(to.id) });
      if (!r.ok) { bad = r.no ? "SmallBall said: " + esc(r.no) + (L.length > 1 ? " The rest are still yours." : "") : "SmallBall didn't answer, so I stopped. Look at both trays before you send more."; break; } n++; gone(id, t); if (n < L.length) await sleep(2000);
    }
    sending = false; done(bad ? "⚠️ Stopped" : L.length > 1 ? "📦 All sent" : "🎁 Gift sent", (L.length > 1 ? "<b>" + n + " of " + L.length + "</b> × " : bad ? "Not sent: " : "") + esc(title) + (n ? " " + (n > 1 ? "are" : "is") + " in <b>" + esc(to.name) + "</b>'s tray now." : ".") + (bad ? "</p><p>" + bad : ""));
    for (const id of new Set([...L.map((x) => x[0]), to.id])) if (ids().includes(String(id))) trayOr(String(id)).then(draw);
  }

  // ── ⚡ QuickDraw ──
  const QD = { k: "", S: "", busy: false, ask: null, done: null, old: false, page: "", msg: "", read: 0, all: false, shop: null, stuck: new Set(), wait: new Set() }, LOG = "sbx-soc-qd-log", OPEN = "sbx-soc-tr-", LOCK = "sbx-soc-qd-lock", SHOP = "sbx-soc-qd-shop";
  const one = (v) => (Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1)), plus = (v) => (v > 0 ? "+" : "") + one(v), up = () => !!(D && D.classList.contains("stk-qd"));
  const log = () => { const L = jget(LOG, []); return Array.isArray(L) ? L : []; }, keep = (e) => { let L = [e, ...log().filter((x) => x.at !== e.at)].slice(0, 60); while (L.length && !put(LOG, JSON.stringify(L))) L = L.slice(0, L.length >> 1); };
  const elsewhere = (id) => Date.now() - N(get(OPEN + id)) < 75e3;   // that club's trainer is open in some tab: 75 s, because a tab in the background only ticks once a minute
  const ok = (t) => t.kind === "qt" && !cooking(t) && !QD.stuck.has(t.ticket_id);
  function kinds() {
    const K = new Map(); for (const id of ids()) for (const t of (INV[id] || {}).t || []) if (ok(t)) { const k = keyOf(t); if (!K.has(k)) K.set(k, { k, t, L: [] }); K.get(k).L.push([id, t]); }
    const at = (x) => (mix(x.t) ? 50 : SK.findIndex((s) => s[0] === x.t.arg)); return [...K.values()].sort((a, b) => at(a) - at(b) || a.k.localeCompare(b.k));
  }
  function payer(K, S) { const own = K.L.find((x) => x[0] === S); if (own) return own; const n = (id) => K.L.filter((x) => x[0] === id).length; return K.L.slice().sort((a, b) => n(b[0]) - n(a[0]))[0]; }   // the club's own ticket first, else from the club with the most
  const trains = (t) => { const M = mix(t) || [[t.arg, 1]], all = M.reduce((a, x) => a + x[1], 0); return M.map(([k, n]) => [SK.findIndex((s) => s[0] === k), n / all]).filter((x) => x[0] >= 0); };   // [skill, share of the TP]
  const TBL = [21, 17, 16, 15, 12, 11, 8, 6], buys = (v, g, tp) => { let s = v; for (let left = tp / 3; left > 0; left--) s = Math.min(100, s + TBL[Math.min(7, Math.max(0, Math.floor(s * 8 / 100)))] / 100 * Math.min(1, left) * (.1 + g / 100 * 5.9)); return s - v; };
  // 🔮 before: SmallBall's own sum for every man, as a range. Your real reports sharpen it: how they came out against that sum
  function guess(men, sk) {
    const R = log().filter((e) => !e.p && e.x >= 1).slice(0, 20), x = R.reduce((a, e) => a + e.x, 0), f = x >= 5 ? Math.max(.3, Math.min(2.5, R.reduce((a, e) => a + sum(e).g, 0) / x)) : 1, w = R.length > 1 && x >= 5 ? .15 : .25, gm = {}; let raw = 0, lo = 0, hi = 0;
    for (const m of men) { const g = sk.reduce((a, [i, p]) => a + buys(m.s[i], m.g[i], m.tp * p), 0), room = sk.reduce((a, [i]) => a + Math.max(0, 100 - m.s[i]), 0), h = Math.min(room, g * f * (1 + w)), l = Math.min(h, g * f * (1 - w)); raw += g; lo += l; hi += h; gm[m.id] = [Math.floor(l * 10) / 10, Math.ceil(h * 10) / 10]; }
    return { raw, lo: Math.floor(lo), hi: Math.ceil(hi), gm, n: x >= 5 ? R.length : 0 };
  }
  const span = (a) => (!a || a[1] <= 0 ? "0" : "+" + one(a[0]) + " to " + one(a[1]));
  // a report: { at, id, S, c, nm, sk, was, now, x: SmallBall's sum before, g: [lo, hi], p: 1 = numbers not in yet, 2 = never came, w: a warning, m: [[id, name, TP before, after, [before], [after]]] } (only the skills it trains)
  const cent = (v) => Math.round(v * 100) / 100, rep = (a, b, sk) => a.map((m) => { const n = b.find((x) => x.id === m.id); return n && [m.id, m.name, one(m.tp), one(n.tp), sk.map(([i]) => cent(m.s[i])), sk.map(([i]) => cent(n.s[i]))]; }).filter(Boolean);
  const gain = (m) => m[5].reduce((a, v, i) => a + Math.max(0, v - m[4][i]), 0), moved = (m) => m.some((x) => x[5].some((v, i) => v > x[4][i])), sum = (e) => ({ g: e.m.reduce((a, m) => a + gain(m), 0), tp: e.m.reduce((a, m) => a + Math.max(0, m[2] - m[3]), 0) });
  const day = (at) => new Date(at).toDateString(), when = (at) => (day(at) === day(Date.now()) ? "today " + new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : new Date(at).toLocaleDateString([], { month: "short", day: "numeric" })), total = (L) => L.reduce((a, e) => { const s = sum(e); return { g: a.g + (e.p ? 0 : s.g), tp: a.tp + s.tp }; }, { g: 0, tp: 0 }), today = () => log().filter((e) => day(e.at) === day(Date.now()));
  const more = (n) => '<button type="button" class="stk-ln" data-k="all">' + (QD.all ? "▾ Show fewer men" : "▸ All " + n + " men") + "</button>";

  async function qdOpen(w) {
    if (busy()) return; Object.assign(QD, { S: (w && w.S) || "", ask: null, done: null, old: false, page: "", msg: "", all: false }); if (w && w.k) QD.k = w.k;
    const b = dialog("⚡ QuickDraw QuickTrain", "", "stk-qd"); press(b, QK); QD.h = ""; QD.read = 1; qdDraw();
    try { await me(); if (!QD.S && ids().length === 1) QD.S = ids()[0]; const L = ids().slice(0, 15); QD.read = L.length; qdDraw(); await Promise.all(L.map(async (id) => { await Promise.all([trayOr(id), menOf(id).catch(() => {})]); QD.read--; qdDraw(); })); } catch (_) { QD.msg = "⚠️ SmallBall didn't answer. Close this and try again."; }
    QD.read = 0; qdDraw();
  }
  const awake = () => !QD.busy && !(QD.ask && Date.now() < QD.ask.at), QK = {
    prev: () => step(-1), next: () => step(1), kind: (e) => { QD.k = e.dataset.v; QD.msg = ""; qdDraw(1); }, club: (e) => { if (!QD.busy) { QD.S = QD.S === e.dataset.v ? "" : e.dataset.v; QD.msg = ""; qdDraw(1); } },
    train: () => ask(), back: () => { if (awake()) { QD.ask = null; qdDraw(1); } }, yes: () => { if (awake()) confirmed(); }, all: () => { QD.all = !QD.all; qdDraw(1); },
    home: () => { Object.assign(QD, { done: null, old: false, page: "", all: false, msg: "" }); qdDraw(1); }, log: () => { Object.assign(QD, { done: null, old: false, page: "log" }); qdDraw(1); },
    rep: (e) => { const r = log().find((x) => String(x.at) === e.dataset.v); if (!r) return; if (r.p && !QD.wait.has(r.at)) r.p = 2; Object.assign(QD, { done: r, old: true, page: "", all: false }); qdDraw(1); },
    again: () => { const e = QD.done; if (e && !QD.wait.has(e.at)) { e.p = 1; qdDraw(1); follow(e); } }, pic: () => { QD.page = "pic"; qdDraw(1); }, unpic: () => { QD.page = QD.done ? "" : "log"; qdDraw(1); }, copy: () => picGo("copy"), save: () => picGo("save"), share: () => picGo("share"),
    fill: async () => { Object.assign(QD, { done: null, page: "fill" }); qdDraw(1); if (!QD.shop) { try { QD.shop = (await api("/shop")).items || []; } catch (_) { QD.shop = null; } qdDraw(1); } },
    shop: () => { try { sessionStorage.setItem(SHOP, String(Date.now())); } catch (_) {} shut(); location.hash = "#/shop"; }, trainer: (e) => trainer(e.dataset.v),
  };
  function step(d) { const K = kinds(), i = K.findIndex((x) => x.k === QD.k); if (K.length && !QD.busy) { QD.k = K[(i + d + K.length) % K.length].k; QD.msg = ""; qdDraw(1); } }

  function qdDraw(mine) {
    const b = up() && D.querySelector("[data-b]"); if (!b) return; if (!mine && held) { clearTimeout(QD.tm); QD.tm = setTimeout(qdDraw, 300); return; }
    const pg = QD.ask ? "ask" : QD.page || (QD.done ? "done" : "pick"), h = { ask: askHtml, done: () => repHtml(QD.done), log: logHtml, fill: fillHtml, pic: picHtml, pick: pickHtml }[pg](), X = D.firstElementChild; if (QD.h === h) return;
    const y = pg === QD.pg ? X.scrollTop : 0, f = document.activeElement, k = f && b.contains(f) && f.dataset.k, v = k && f.dataset.v; b.style.minHeight = pg === "ask" ? QD.ask.h + "px" : ""; QD.h = h; QD.pg = pg; b.innerHTML = h; X.scrollTop = y;
    if (k) { const e = [...b.querySelectorAll('[data-k="' + k + '"]')].find((x) => x.dataset.v === v); if (e && !e.disabled) e.focus({ preventScroll: true }); else X.focus({ preventScroll: true }); } if (pg === "pic") paint(b.querySelector("canvas"), picOf());
  }
  function pickHtml() {
    const Ks = kinds(); let i = Ks.findIndex((x) => x.k === QD.k); if (i < 0) { i = 0; if (!QD.read && Ks.length) QD.k = Ks[0].k; } const K = Ks[i], msg = QD.msg ? '<p role="status">' + QD.msg + "</p>" : "", T = today(), t = total(T);
    const extra = '<div class="stk-x">' + (log().length ? btn("log", "📋 Reports" + (T.length ? ": " + T.length + " today, " + plus(t.g) : "")) : "") + btn("fill", "🛒 Refill") + "</div>"; if (!K) return msg + "<p>" + (QD.read ? "Reading your tickets…" : !ids().length ? "Log in to SmallBall and start a soccer club first." : "No Quick Trains on your soccer clubs right now." + (ids().some((id) => INV[id] && INV[id].err) ? " A tray couldn't be read, so close this and try again." : "")) + "</p>" + (QD.read ? "" : extra);
    const has = (id) => K.L.filter((x) => x[0] === id).length, S = ids().includes(QD.S) ? QD.S : "", M = S && MEN[S], src = S && payer(K, S), open = S && elsewhere(S), none = M && M.tp === 0 && !M.men.some((m) => m.tp > 0);
    return '<div class="stk-tk">' + (Ks.length > 1 ? '<button type="button" data-k="prev" aria-label="Previous ticket">‹</button>' : "") + "<div><u>Quick Train</u><b>" + esc(label(K.t, 1)) + "</b><small>You have " + K.L.length + (QD.read ? " · still reading…" : "") + "</small></div>" + (Ks.length > 1 ? '<button type="button" data-k="next" aria-label="Next ticket">›</button>' : "") + "</div>" +
      (Ks.length > 2 ? '<div class="stk-pk">' + Ks.map((x) => '<button type="button" data-k="kind" data-v="' + esc(x.k) + '" aria-pressed="' + (x.k === K.k) + '">' + esc(label(x.t, 1)) + " ×" + x.L.length + "</button>").join("") + "</div>" : "") +
      '<p class="stk-mu">Which club trains?</p>' + ids().map((id) => { const m = MEN[id], n = has(id); return '<button type="button" class="stk-t" data-k="club" data-v="' + N(id) + '" aria-pressed="' + (id === S) + '">' + crest(id) + "<em>" + esc(nm(id)) + "</em><i>" + (m && m.away ? "🏖 away · " : "") + (m ? m.tp + "% TP" : "") + (n ? " · 🎟 " + n : "") + "</i>" + (m ? '<span class="stk-tp"><s style="width:' + m.tp + '%"></s></span>' : "") + "</button>"; }).join("") + extra +
      '<div class="stk-f">' + msg + (S ? "<p>" + (open ? "🏋️ <b>" + esc(nm(S)) + "</b>'s trainer is open in another tab. Close it first." : none ? "<b>" + esc(nm(S)) + "</b> has no TP to spend." : "Every man spends all his TP. " + (src[0] === S ? "It uses the club's own ticket." : "The ticket comes from <b>" + esc(nm(src[0])) + "</b>.") + " You confirm on the next step.") + "</p>" : "") + btn("train", QD.busy ? "Checking…" : S ? "Train " + esc(nm(S)) : "Pick a club", 1, !S || open || none || QD.busy) + "</div>";
  }
  const manRow = (n, a, b, up_) => '<div class="stk-r"><em>' + esc(n) + "<small>" + a + '</small></em><b class="' + (up_ ? "stk-up" : "") + '">' + b + "</b></div>";
  function askHtml() {   // ✅ sits at the top, ‹ Back where Train was
    const A = QD.ask, off = QD.busy || Date.now() < A.at, c = "<b>" + esc(nm(A.S)) + "</b>", sk = trains(A.t), R = A.men.slice().sort((x, y) => A.g.gm[y.id][1] - A.g.gm[x.id][1]), L = QD.all ? R : R.slice(0, 4), full = A.men.filter((m) => m.tp >= 95).length, top = A.men.filter((m) => sk.every(([i]) => m.s[i] >= 100)), last = log().find((e) => e.S === A.S);
    return '<p class="stk-qn">Use this ticket on ' + c + "?</p>" + btn("yes", QD.busy ? "Working…" : "✅ Yes, use it", 1, off) + "<ul><li>⚡ <b>" + esc(label(A.t)) + "</b></li><li>" + c + " (⚽ #" + N(A.S) + ") has <b>" + A.tp + "% TP</b> right now. Every man spends all of his.</li><li>" + (A.from === A.S ? "It uses its own ticket." : "The ticket is <b>" + esc(nm(A.from)) + "</b>'s. It's given to " + c + " first, then used.") + "</li>" +
      (A.away ? "<li>🏖 <b>This club is away.</b> SmallBall says training ends a Holiday, Sabbatical or Retirement early, so this may bring it home.</li>" : "") +
      "<li>🔮 <b>Guesstimate: " + span([A.g.lo, A.g.hi]) + '</b> skill points for the club. <span class="stk-mu">From each man\'s TP, skill and learn rate' + (A.g.n ? ", and your last " + plural(A.g.n, "report") : "") + '.</span><div class="stk-rs">' + L.map((m) => manRow(m.name, Math.round(m.tp) + " TP" + (sk.length === 1 ? " · " + SK[sk[0][0]][1] + " " + one(m.s[sk[0][0]]) : ""), span(A.g.gm[m.id]))).join("") + "</div>" + (R.length > 4 ? more(R.length) : "") + "</li>" +
      "<li>🔋 " + full + " of " + A.men.length + " men are full.</li>" + (top.length ? "<li>💯 Already at 100: " + top.map((m) => esc(m.name)).join(", ") + ".</li>" : "") + (last ? "<li>🕑 Last one here: " + esc(last.nm) + ", " + when(last.at) + (last.p ? "" : ", " + plus(sum(last).g)) + ".</li>" : "") + "<li>🎟 " + plural(A.left, "Quick Train") + " left after this.</li><li>A used ticket can't be taken back.</li></ul>" + '<div class="stk-f">' + btn("back", "‹ Back, use nothing", 0, off) + "</div>";
  }
  const order = (e) => e.m.slice().sort((a, b) => gain(b) - gain(a) || (b[2] - b[3]) - (a[2] - a[3])), skills = (e, m) => e.sk.map(([i], j) => (e.sk.length > 1 ? SK[i][1] + " " : "") + one(m[4][j]) + " → " + one(m[5][j])).join(" · ");
  function repHtml(e) {
    const s = sum(e), R = order(e), L = QD.all ? R : R.slice(0, 5), g = e.g, avg = (j, w) => e.m.reduce((a, m) => a + m[w][j], 0) / Math.max(1, e.m.length);
    return '<p class="stk-qn">✅ <b>' + esc(e.c) + "</b> trained</p><p>⚡ " + esc(e.nm) + (e.was != null && e.now != null && e.now < e.was ? " · TP " + e.was + "% → " + e.now + "% · " + Math.round(s.tp) + " TP spent" : "") + "</p>" + (e.w ? '<p role="status">⚠️ ' + esc(e.w) + "</p>" : "") +
      (e.p ? '<p role="status">' + (e.p === 1 ? "The ticket was used. SmallBall's new skill numbers aren't in yet, checking…" : "The ticket was used, but SmallBall hasn't shown a skill change yet. This report stays under 📋 Reports.") + "</p>" :
        '<p class="stk-big"><b>' + plus(s.g) + "</b> " + (e.sk.length === 1 ? SK[e.sk[0][0]][1] : "skill") + " points</p>" + (g ? "<p>🔮 The guesstimate was " + span(g) + ": " + (s.g > g[1] ? "they beat it." : s.g < g[0] ? "it came in under." : "right in the range.") + "</p>" : "") + "<p>" + e.sk.map(([i], j) => SK[i][1] + " average <b>" + avg(j, 4).toFixed(1) + " → " + avg(j, 5).toFixed(1) + "</b>").join(" · ") + "</p>") +
      '<div class="stk-rs">' + L.map((m) => manRow(m[1], Math.round(Math.max(0, m[2] - m[3])) + " TP" + (e.p ? "" : " · " + skills(e, m)), e.p ? "…" : gain(m) > 0 ? "+" + one(gain(m)) : "0", !e.p && gain(m) > 0)).join("") + "</div>" + (R.length > 5 ? more(R.length) : "") +
      '<div class="stk-x">' + (e.p === 2 && Date.now() - e.at < 6e5 ? btn("again", "↻ Check again") : "") + (e.p ? "" : btn("pic", "📷 Picture")) + '<button type="button" class="stk-b" data-k="trainer" data-v="' + N(e.S) + '">🏋️ Open trainer</button>' + (QD.old ? "" : btn("log", "📋 Reports")) + '</div><div class="stk-f">' + (QD.old ? btn("log", "‹ All reports", 1) : btn("home", "Next club ›", 1)) + "</div>";
  }
  function logHtml() {
    const T = today(), O = log().filter((e) => !T.some((x) => x.at === e.at)), t = total(T), row = (e) => '<button type="button" class="stk-r" data-k="rep" data-v="' + N(e.at) + '"><em>' + esc(e.c) + "<small>" + esc(e.nm.replace(/^Quick Train: /, "")) + " · " + when(e.at) + '</small></em><b class="' + (!e.p && sum(e).g > 0 ? "stk-up" : "") + '">' + (e.p ? "?" : plus(sum(e).g)) + "</b></button>";
    return '<p class="stk-qn">📋 <b>Today</b></p>' + (T.length ? '<p class="stk-big"><b>' + plus(t.g) + "</b> points</p><p>" + plural(T.length, "ticket") + ", " + Math.round(t.tp) + ' TP spent</p><div class="stk-rs">' + T.map(row).join("") + '</div><div class="stk-x">' + btn("pic", "📷 Picture") + "</div>" : "<p>No Quick Trains here yet today.</p>") + (O.length ? '<p class="stk-mu">Earlier</p><div class="stk-rs">' + O.map(row).join("") + "</div>" : "") + '<p class="stk-mu">Kept in this browser only, the newest 60. Tap one for the full report.</p><div class="stk-f">' + btn("home", "‹ Back to tickets", 1) + "</div>";
  }
  // 🛒 what you hold of each and SmallBall's price. You pick and pay on SmallBall: the kit only reads the price list
  function fillHtml() {
    const Ks = kinds(), P_ = QD.shop || [], usd = (x) => (x && x.on_sale && x.price_cents ? "$" + (x.price_cents / 100).toFixed(2) : ""), pk = P_.find((x) => x.kind === "pack"), W = ids().flatMap((id) => ((INV[id] || {}).t || []).filter((t) => t.kind === "qt" && cooking(t)).map(cooking)), here = $("pickclub") && $("pickclub").value;
    return '<p class="stk-qn">🛒 <b>Refill your holster</b></p><div class="stk-rs">' + SK.map(([k, n]) => { const c = ((Ks.find((x) => x.k === "qt:" + k) || {}).L || []).length, d = usd(P_.find((x) => x.kind === "qt" && x.arg === k)); return manRow(n, d ? d + " in the shop" : "", String(c), c > 0); }).join("") + "</div>" + (W.length ? "<p>⏳ " + W.length + " still crafting, next one in " + mins(Math.min(...W)) + ".</p>" : "") + (pk && usd(pk) ? "<p>📦 " + esc(pk.title) + ": " + usd(pk) + ".</p>" : "") +
      '<p class="stk-mu">You pick and pay on SmallBall. The kit never buys anything. Tickets go to the club picked at the top of SmallBall\'s page' + (here && ids().includes(here) ? ", now <b>" + esc(nm(here)) + "</b>" : "") + ', and QuickDraw can use them on any of your clubs.</p><div class="stk-f">' + btn("shop", "🛒 Open SmallBall's Ticket Shop", 1) + btn("home", "‹ Back to tickets") + "</div>";
  }

  // step 2: a fresh look at the ticket and the men, then the check. Nothing is sent here
  async function ask() {
    const K = kinds().find((x) => x.k === QD.k), S = QD.S; if (!K || !ids().includes(S) || busy() || elsewhere(S)) return; const [from, t] = payer(K, S), h = D.querySelector("[data-b]").offsetHeight, stop = (m) => { QD.msg = "⚠️ " + m; };
    QD.busy = true; QD.msg = ""; qdDraw(1);
    try {
      const [T, M] = await Promise.all([tray(from), menOf(S)]); if (!T.some((x) => x.ticket_id === t.ticket_id)) stop("That ticket isn't there any more. Nothing was used."); else if (!M.men.some((m) => m.tp > 0)) stop("<b>" + esc(nm(S)) + "</b> has no TP to spend. Nothing was used.");
      else { QD.all = false; QD.ask = { S, from, t, k: K.k, h, tp: M.tp, men: M.men, away: M.away, g: guess(M.men, trains(t)), left: kinds().reduce((a, x) => a + x.L.length, 0) - 1, at: Date.now() + 1000 }; setTimeout(() => qdDraw(1), 1030); }
    } catch (_) { stop("SmallBall didn't answer. Nothing was used."); } finally { QD.busy = false; qdDraw(1); }
  }
  async function confirmed() {   // step 3. One tab at a time: leave a note, wait a moment, go on only if it's still ours (navigator.locks fails from an add-on in Firefox)
    const A = QD.ask, id = Date.now() + "." + Math.random(); if (!A || busy()) return; QD.busy = true; qdDraw(1);
    try {
      const v = get(LOCK); let free = !(v && Date.now() - parseFloat(v) < 12e4); if (free) { free = put(LOCK, id); await sleep(200); free = free && get(LOCK) === id; }
      QD.msg = "⚠️ " + (free ? await spend(A) || "" : "QuickDraw is working in another tab. Nothing was used here. If you closed that tab, try again in two minutes."); if (QD.done) QD.msg = "";
    } catch (_) { QD.stuck.add(A.t.ticket_id); QD.msg = "⚠️ Something went wrong, so I stopped. Look at <b>" + esc(nm(A.S)) + "</b>'s tray and TP before you try again."; }
    finally { if (get(LOCK) === id) put(LOCK, null); QD.busy = false; QD.ask = null; qdDraw(1); draw(); }
  }
  async function spend(A) {   // gives back what went wrong, or nothing and a report
    const { S, from, t: t0 } = A, c = "<b>" + esc(nm(S)) + "</b>", mv = from !== S ? " The ticket is with " + c + " now." : ""; let t = t0, was, had;
    if (elsewhere(S)) return c + "'s trainer is open in another tab. Close it first. Nothing was used.";
    try {
      if (!(await tray(from)).some((x) => x.ticket_id === t0.ticket_id)) return "That ticket isn't there any more. Nothing was used."; was = await menOf(S);
      if (from !== S) { had = new Set((await tray(S)).map((x) => x.ticket_id)); if (INV[S].max && had.size >= INV[S].max) return c + "'s tray is full, so the ticket can't move there. Nothing was used."; }
    } catch (_) { return "SmallBall didn't answer. Nothing was used."; }
    if (was.tp < A.tp - 2) return c + "'s TP dropped to " + was.tp + "% since you checked. Nothing was used.";
    if (from !== S) {
      const g = await send("/clubs/" + N(from) + "/tickets/" + N(t0.ticket_id) + "/give", { to: String(S) }); if (g.no) return "SmallBall said: " + esc(g.no) + " The ticket is still with <b>" + esc(nm(from)) + "</b>."; if (g.lost) await sleep(2500);
      try { t = (await tray(S)).find((x) => !had.has(x.ticket_id) && keyOf(x) === A.k); await tray(from); } catch (_) { t = null; } if (!t) { QD.stuck.add(t0.ticket_id); return "SmallBall didn't confirm the move to " + c + ". The ticket wasn't used. Look at both trays."; }
    }
    const u = await send("/clubs/" + N(S) + "/tickets/" + N(t.ticket_id) + "/use", {}); if (u.no) return "SmallBall said: " + esc(u.no) + " Not used." + mv;
    QD.stuck.add(t.ticket_id); if (u.lost) await sleep(2500);   // sent once: never offered again on this page, whatever comes back
    let left = null, aft = null; try { left = (await tray(S)).some((x) => x.ticket_id === t.ticket_id); } catch (_) {} try { aft = await menOf(S); } catch (_) {}
    if (!u.ok && left !== false) return "SmallBall didn't answer, so I can't tell if <b>" + esc(label(t0)) + "</b> was used on " + c + ". I won't send it again. Look at its tray and TP first." + mv;
    const sk = trains(t0), m = rep(was.men, (aft || was).men, sk), e = { at: Date.now(), id: t.ticket_id, S, c: nm(S), nm: label(t0), sk, was: was.tp, now: aft ? aft.tp : null, x: Math.round(A.g.raw * 10) / 10, g: [A.g.lo, A.g.hi], p: moved(m) ? 0 : 1, m, w: left ? "The ticket still shows in the tray. Don't use another until it's gone." : "" };
    QD.S = ""; QD.old = false; QD.all = false; QD.done = e; keep(e); follow(e); return "";
  }
  // SmallBall's numbers can land a moment later: look until they do, then once more. Stops if that club's trainer opens or another ticket goes to it, so nothing else is counted as this ticket's gain
  async function follow(e) {
    if (QD.wait.has(e.at)) return; QD.wait.add(e.at); const old = e.m.map((m) => ({ id: m[0], name: m[1], tp: +m[2], s: Object.assign([], ...e.sk.map(([i], j) => ({ [i]: m[4][j] }))) }));
    for (const w of [3, 3, 3, 4, 5, 6, 8, 10, 15, 20, 20]) {
      const last = !e.p; await sleep(w * 1000); if (elsewhere(e.S) || (QD.busy && QD.ask && QD.ask.S === e.S) || (log().find((x) => x.S === e.S) || e).at !== e.at) break;
      try { const M = await menOf(e.S), m = rep(old, M.men, e.sk); if (m.length && moved(m)) { m.forEach((x) => { const o = e.m.find((y) => y[0] === x[0]); if (o && +o[3] < +o[2]) x[3] = Math.min(x[3], o[3]); }); e.m = m; e.p = 0; if (e.now == null || M.tp < e.now) e.now = M.tp; } if (e.w && !(await tray(e.S)).some((x) => x.ticket_id === e.id)) e.w = ""; } catch (_) { continue; }
      if (QD.done && QD.done.at === e.at) QD.done = e; qdDraw(); if (last) break;
    }
    if (e.p === 1) e.p = 2; QD.wait.delete(e.at); keep(e); if (QD.done && QD.done.at === e.at) QD.done = e; qdDraw();
  }

  // 📷 one picture of a report, or of the day
  function picOf() {
    const e = QD.done; if (e) { const s = sum(e); return { t: e.c, s: e.nm + " · " + new Date(e.at).toLocaleDateString([], { month: "short", day: "numeric" }), big: plus(s.g), b: (e.sk.length === 1 ? SK[e.sk[0][0]][1] : "skill") + " points · " + Math.round(s.tp) + " TP spent", R: order(e).map((m) => [m[1], skills(e, m), plus(gain(m))]) }; }
    const L = today(), t = total(L); return { t: "Soccer Quick Train day", s: new Date().toLocaleDateString([], { month: "long", day: "numeric" }), big: plus(t.g), b: "points · " + plural(L.length, "ticket") + " · " + Math.round(t.tp) + " TP spent", R: L.map((x) => [x.c, x.nm.replace(/^Quick Train: /, ""), x.p ? "?" : plus(sum(x).g)]) };
  }
  const picHtml = () => '<canvas role="img" aria-label="Picture of this report"></canvas><p role="status" data-m></p><div class="stk-x">' + btn("copy", "📋 Copy") + btn("save", "⬇ Save") + (navigator.share && navigator.canShare ? btn("share", "📤 Share") : "") + '</div><div class="stk-f">' + btn("unpic", "‹ Back", 1) + "</div>";
  function paint(c, Q) {
    const W = 1000, rh = 52, H = 330 + Q.R.length * rh, x = c.getContext("2d"), F = (n, w) => { x.font = (w || 700) + " " + n + "px Barlow, system-ui, sans-serif"; }, fit = (s, w) => { s = String(s); if (x.measureText(s).width <= w) return s; while (s.length > 1 && x.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; };
    c.width = W; c.height = H; x.fillStyle = "#0f2a1a"; x.fillRect(0, 0, W, H); x.fillStyle = "#facc15"; x.fillRect(0, 0, W, 10); x.fillStyle = "#f4ebd9"; F(52, 800); x.fillText(fit(Q.t, W - 90), 45, 85); x.fillStyle = "#cbd5e1"; F(28, 600); x.fillText(fit("⚽⚡ " + Q.s, W - 90), 45, 130);
    x.fillStyle = "#4ade80"; F(84, 800); x.fillText(Q.big, 45, 225); const bw = x.measureText(Q.big).width; x.fillStyle = "#f4ebd9"; F(30, 600); x.fillText(fit(Q.b, W - bw - 115), 70 + bw, 222);
    Q.R.forEach((r, i) => { const y = 260 + i * rh; if (i % 2 === 0) { x.fillStyle = "rgba(255,255,255,.06)"; x.fillRect(30, y, W - 60, rh); } x.textAlign = "left"; x.fillStyle = "#f4ebd9"; F(27); x.fillText(fit(r[0], 330), 45, y + 36); x.fillStyle = "#cbd5e1"; F(23, 600); x.fillText(fit(r[1], 440), 395, y + 35); x.textAlign = "right"; x.fillStyle = r[2].startsWith("+") ? "#4ade80" : "#cbd5e1"; F(28, 800); x.fillText(r[2], W - 45, y + 36); x.textAlign = "left"; });
    x.fillStyle = "#cbd5e1"; F(22, 600); x.fillText("SmallBall Club Kit · QuickDraw QuickTrain", 45, H - 25);
  }
  function picGo(how) {
    const c = D && D.querySelector("canvas"), say = (t) => { const p = D && D.querySelector("[data-m]"); if (p) p.textContent = t; }; if (!c) return; const blob = new Promise((y, n) => c.toBlob((b) => (b ? y(b) : n(new Error("no picture"))), "image/png")), bad = () => say("That didn't work in this browser. Try ⬇ Save.");
    if (how === "copy") { try { navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(() => say("Copied. Paste it anywhere."), bad); } catch (_) { bad(); } }
    else if (how === "save") blob.then((b) => { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = "soccer-quick-train.png"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4); say("Saved."); }).catch(bad);
    else blob.then((b) => { const d = { files: [new File([b], "soccer-quick-train.png", { type: "image/png" })] }; if (!navigator.canShare(d)) return bad(); return navigator.share(d); }).catch((x) => { if (!x || x.name !== "AbortError") bad(); });
  }

  // ── ways in ── a line in SmallBall's own tray, a button on your own club's page, and a way back from the shop. The Training menu's lines are in soccer-nav.js
  function doors() {
    css(); const hd = on() && document.querySelector("#training .tray .trh"), L = $("sbx-stk-tray"), h = '<a href="#/tickets">🎟 All my tickets ›</a>' + (qdOn() ? '<a href="#/tickets/quickdraw">⚡ QuickDraw ›</a>' : "");
    if (!hd) L?.remove(); else if (!L || L.previousElementSibling !== hd || L.dataset.h !== h) { L?.remove(); const d = document.createElement("div"); d.id = "sbx-stk-tray"; d.dataset.h = h; d.innerHTML = h; hd.after(d); }
    const tr = on() && /^#\/club\/\d+/.test(location.hash) && document.querySelector('#view .clubtop .acts > a[href="#/training"]'), b = $("sbx-stk-btn"), aft = tr && ($("sbx-slog-btn") || tr);   // Training is there on your own clubs only
    if (!tr) b?.remove(); else if (!b || b.previousElementSibling !== aft) { b?.remove(); const a = document.createElement("a"); a.id = "sbx-stk-btn"; a.className = "btn"; a.href = "#/tickets"; a.textContent = "🎟 Tickets"; a.title = "Every ticket on every soccer club you own"; aft.after(a); }
    let came = false; try { came = Date.now() - N(sessionStorage.getItem(SHOP)) < 36e5; } catch (_) {} const sh = came && qdOn() && location.hash === "#/shop" && document.querySelector("#view .sshop .shop-free"), g = $("sbx-stk-shop");
    if (!sh) g?.remove(); else if (!g) { const d = document.createElement("div"); d.id = "sbx-stk-shop"; d.innerHTML = '<span>You pick and pay on SmallBall. Done?</span><a href="#/tickets/quickdraw">⚡ Back to QuickDraw</a>'; sh.before(d); }
  }
  let mineTr = ""; function beat() {   // says which club's trainer is open, so QuickDraw in another tab doesn't spend its TP under it
    const id = location.hash === "#/training" ? String($("pickclub")?.value || "") : ""; if (mineTr && mineTr !== id) put(OPEN + mineTr, null); mineTr = /^\d+$/.test(id) ? id : ""; if (mineTr) put(OPEN + mineTr, String(Date.now()));
  }

  const css = () => { if ($("sbx-stk-css")) return; const s = document.createElement("style"); s.id = "sbx-stk-css"; s.textContent = STYLE; (document.head || root).append(s); };
  const STYLE = `html[data-sbx-stix] #view{display:none!important}
#sbx-stk{color:var(--ink,#111);font:14px/1.4 Arial,Helvetica,sans-serif;padding-bottom:40px}#sbx-stk *{box-sizing:border-box}#sbx-stk p{margin:0 0 8px}#sbx-stk button{font-family:inherit;cursor:pointer}
:is(#sbx-stk,#sbx-stk-m,#sbx-stk-tray,#sbx-stk-shop) :is(a,button,input):focus-visible{outline:3px solid #f5b301;outline-offset:1px}
#sbx-stk .stk-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 14px;margin:18px 0 12px;padding:14px 20px;border:1px solid var(--line,#cedece);border-left:7px solid #a3101b;border-radius:8px;background:var(--panel,#fff);font-weight:bold}#sbx-stk .stk-h1{color:#a3101b;font:bold 27px/1.15 Arial,Helvetica,sans-serif}html[data-theme="dark"] #sbx-stk .stk-h1{color:#ff8f8f}
#sbx-stk .stk-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}#sbx-stk .stk-q{display:inline-flex;align-items:center;min-height:36px;padding:8px 13px;border:1px solid #4b7c4c;border-radius:4px;background:linear-gradient(#fff,#dbe6dc);color:#1a2266;font:bold 13px/16px Arial,Helvetica,sans-serif;text-decoration:none}#sbx-stk .stk-q:hover{background:#fef9c3}#sbx-stk .stk-q[aria-pressed="true"]{background:linear-gradient(#62975d,#446041);color:#fff}#sbx-stk .stk-go,#sbx-stk .stk-go:hover{border-color:#a3101b;background:#a3101b;color:#fff}
#sbx-stk .stk-s{flex:1 1 180px;min-width:0;max-width:280px;min-height:36px;padding:6px 10px;border:1px solid #4b7c4c;border-radius:4px;background:var(--panel,#fff);color:var(--ink,#111);font:14px Arial,Helvetica,sans-serif}
#sbx-stk .stk-bx{margin:0 0 14px;border:1px solid #5d9a5f;border-radius:6px 6px 0 0;background:var(--panel,#fff)}#sbx-stk .stk-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 10px;background:linear-gradient(90deg,#446041,#62975d);color:#fff;font:bold 16px/20px Arial,Helvetica,sans-serif}#sbx-stk .stk-hd>span:first-child{display:flex;align-items:center;gap:8px}
#sbx-stk .stk-l{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:8px 12px;border-top:1px solid var(--line,#cedece)}#sbx-stk .stk-n{display:flex;align-items:center;gap:8px;flex:0 0 230px;min-width:0;font-size:15px}#sbx-stk .stk-n b{min-width:0;overflow-wrap:anywhere}#sbx-stk .stk-n i{margin-left:auto;font-style:normal;font-weight:bold;color:var(--ink-2,#444)}
#sbx-stk .stk-cs{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 260px;min-width:0}#sbx-stk .stk-c{display:inline-flex;align-items:center;gap:7px;max-width:100%;min-height:36px;padding:5px 11px;border:1px solid var(--line,#cedece);border-radius:6px;background:var(--panel-2,#f3f7f3);color:var(--ink,#111);font:bold 13px/16px Arial,Helvetica,sans-serif;text-align:left}#sbx-stk .stk-c:hover{border-color:#416d43}#sbx-stk .stk-c>span:not(.stk-cr):not(.stk-i){min-width:0;overflow:hidden;text-overflow:ellipsis}#sbx-stk .stk-c small{font-size:12px;font-weight:normal;color:var(--ink-2,#444)}#sbx-stk .stk-all{border-style:dashed}
:is(#sbx-stk,#sbx-stk-m) .stk-cr{flex:none;display:grid;place-items:center;width:28px;height:24px;border-radius:6px;overflow:hidden;color:#fff;font:800 12px/1 system-ui;text-shadow:0 0 3px #000,0 0 3px #000}
#sbx-stk .stk-emp{padding:24px 16px;border:1px solid var(--line,#cedece);border-radius:6px;background:var(--panel,#fff);text-align:center}#sbx-stk :is(.stk-emp,.stk-ft) a{color:inherit;font-weight:bold}#sbx-stk .stk-ft{color:var(--ink-2,#444);font-size:13px}
#sbx-stk-tray{display:flex;flex-wrap:wrap;gap:4px 12px;padding:0 4px 8px}#sbx-stk-tray a{color:#fde68a;font:bold 12px/1.5 system-ui,sans-serif;text-decoration:none}#sbx-stk-tray a:hover{text-decoration:underline}
#sbx-stk-shop{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px;padding:10px 14px;border-radius:12px;background:#0f2a1a;color:#f4ebd9;font:600 14px system-ui,sans-serif}#sbx-stk-shop span{flex:1;min-width:180px}#sbx-stk-shop a{padding:12px 15px;border-radius:999px;background:#facc15;color:#1b1300;font:bold 14px/1.2 system-ui,sans-serif;text-decoration:none}
#sbx-stk-m{all:initial;position:fixed;inset:0;z-index:2147483200;display:grid;place-items:center;padding:12px;box-sizing:border-box;background:rgba(0,0,0,.55)}#sbx-stk-m :is(div,p,b,a,button,ul,li,label,input,span,small,em,i,u,s){all:revert;box-sizing:border-box}#sbx-stk-m [hidden]{display:none}
#sbx-stk-m .stk-box{width:min(520px,100%);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;padding:0 18px 16px;border:1px solid #facc15;border-radius:14px;background:#0f2a1a;color:#f4ebd9;font:14px/1.45 system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.55);outline:0}
#sbx-stk-m .stk-bt{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;margin:0 -18px 10px;padding:10px 8px 10px 18px;background:#0f2a1a;font-size:17px}#sbx-stk-m .stk-bt b{flex:1;min-width:0;overflow-wrap:anywhere}#sbx-stk-m .stk-bt button{width:44px;height:44px;border:0;border-radius:999px;background:none;color:inherit;font:700 17px/1 system-ui;cursor:pointer}
#sbx-stk-m p{margin:0 0 9px}#sbx-stk-m .stk-mu{color:#cbd5e1;font-size:13px}#sbx-stk-m [data-b]{display:flex;flex-direction:column}#sbx-stk-m [data-b]>*{flex:none}
#sbx-stk-m :is(.stk-ac,.stk-x,.stk-pk){display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}#sbx-stk-m .stk-ac{margin-top:10px}#sbx-stk-m .stk-b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:9px 16px;border:1px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.12);color:#f4ebd9;font:700 14px/1.2 system-ui,sans-serif;text-decoration:none;cursor:pointer}#sbx-stk-m .stk-y{border-color:#facc15;background:#facc15;color:#1b1300}#sbx-stk-m .stk-b:disabled{opacity:.5;cursor:default}
#sbx-stk-m .stk-la{display:block;color:#cbd5e1}#sbx-stk-m input{display:block;width:100%;min-height:44px;margin:6px 0 8px;padding:8px 12px;border:1px solid #4b7c4c;border-radius:10px;background:#052e16;color:#f4ebd9;font:16px system-ui,sans-serif}#sbx-stk-m input::placeholder{color:#cbd5e1}
#sbx-stk-m .stk-pk button{min-height:44px;padding:6px 12px;border:2px solid #446041;border-radius:10px;background:#052e16;color:#f4ebd9;font:700 13px/1.3 system-ui,sans-serif;text-align:left;cursor:pointer}#sbx-stk-m .stk-pk small{display:block;color:#cbd5e1;font-size:12px;font-weight:500}#sbx-stk-m [aria-pressed="true"]{border-color:#facc15!important}
#sbx-stk-m .stk-tk{display:flex;align-items:center;gap:8px;margin-bottom:10px}#sbx-stk-m .stk-tk>button{flex:none;width:44px;height:44px;border:0;border-radius:999px;background:rgba(255,255,255,.12);color:inherit;font:700 22px/1 system-ui;cursor:pointer}#sbx-stk-m .stk-tk>div{flex:1;min-width:0;padding-bottom:9px;border-radius:10px;overflow:hidden;background:#f4ebd9;color:#111;text-align:center}#sbx-stk-m .stk-tk u{display:block;margin-bottom:7px;padding:3px;background:#a3101b;color:#fff;font-size:13px;font-weight:700;text-decoration:none}#sbx-stk-m .stk-tk b{display:block;padding:0 8px;font-size:21px;line-height:1.2}#sbx-stk-m .stk-tk small{font-size:13px}
#sbx-stk-m .stk-t{display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%;min-height:48px;margin-bottom:6px;padding:8px 11px;border:2px solid #446041;border-radius:10px;background:#052e16;color:#f4ebd9;font:600 15px/1.2 system-ui,sans-serif;text-align:left;cursor:pointer}#sbx-stk-m .stk-t em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal}#sbx-stk-m .stk-t i{color:#cbd5e1;font-size:13px;font-style:normal}#sbx-stk-m .stk-tp{flex:1 0 100%;height:5px;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.16)}#sbx-stk-m .stk-tp s{display:block;height:100%;background:#4ade80}
#sbx-stk-m .stk-f{position:sticky;bottom:-16px;margin:auto 0 -16px;padding:10px 0 16px;background:#0f2a1a}#sbx-stk-m .stk-f .stk-b{width:100%;min-height:48px;font-size:16px}#sbx-stk-m .stk-f .stk-b+.stk-b{margin-top:8px}
#sbx-stk-m .stk-qn{font-size:17px}#sbx-stk-m [data-b]>.stk-b{align-self:flex-start;min-height:48px;padding:9px 24px;font-size:16px}#sbx-stk-m ul{margin:12px 0;padding-left:20px}#sbx-stk-m li{margin-bottom:6px}#sbx-stk-m .stk-big b{color:#4ade80;font-size:27px}
#sbx-stk-m .stk-r{display:flex;align-items:center;gap:10px;width:100%;padding:7px 10px;border:0;border-radius:8px;background:none;color:inherit;font:600 14px/1.3 system-ui,sans-serif;text-align:left}#sbx-stk-m .stk-r:nth-child(odd){background:rgba(255,255,255,.06)}#sbx-stk-m button.stk-r{min-height:44px;cursor:pointer}#sbx-stk-m .stk-r em{flex:1;min-width:0;font-style:normal;overflow-wrap:anywhere}#sbx-stk-m .stk-r small{display:block;color:#cbd5e1;font-size:12px;font-weight:500}#sbx-stk-m .stk-r b{white-space:nowrap}#sbx-stk-m .stk-up{color:#4ade80}#sbx-stk-m .stk-ln{min-height:44px;padding:0;border:0;background:none;color:#fde68a;font:700 13px system-ui,sans-serif;cursor:pointer}#sbx-stk-m canvas{display:block;width:100%;height:auto;margin-bottom:8px;border-radius:10px}
@media (max-width:760px){#sbx-stk{padding-left:6px;padding-right:6px}#sbx-stk .stk-top{margin-top:12px;padding:10px 13px}#sbx-stk .stk-h1{font-size:21px}#sbx-stk :is(.stk-q,.stk-c){min-height:44px}#sbx-stk .stk-s{flex:1 0 100%;max-width:none;min-height:44px;font-size:16px}#sbx-stk .stk-n{flex:1 0 100%}#sbx-stk-m{padding:8px}#sbx-stk-m .stk-box{max-height:calc(100dvh - 16px)}}`;

  addEventListener("hashchange", () => { beat(); show(); doors(); }); addEventListener("pagehide", () => { if (mineTr) put(OPEN + mineTr, null); });
  if ($("view")) new MutationObserver(doors).observe($("view"), { childList: true });
  beat(); show(); doors(); setInterval(beat, 5000); setInterval(() => { if (document.hidden) return; doors(); if (box && !D && ids().some((id) => INV[id] && INV[id].t.some((t) => t.ready_at))) draw(); }, 1500);
})();

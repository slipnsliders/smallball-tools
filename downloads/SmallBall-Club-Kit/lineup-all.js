// 📌 "Use this for all my teams" (Benton, Dec 25: "Use this for all teams is mainly what I needed"): the Lineup Builder's preset on every
// club you check, saved through SmallBall's own form, one club after another. Nothing is ever saved without the owner's press.
// Each club's lineup is remembered (sbx-lall), so when training moves its men the kit says so and one press puts them back.
// Replaces the lineup card walk-through (Club Kit 1.376.0 to 1.385.0); clubs set with it are carried over, and its own settings stay
// in sbx-lcard, unused. builder.js draws panel() inside itself and calls set() after every save the owner makes.
(() => {
  const localStorage = (() => { let L = null, K = null; try { L = window.localStorage; } catch (_) {} document.addEventListener("sbx-keep", () => { K = null; });
    const held = (k) => { if (!K) { try { K = JSON.parse(sessionStorage.getItem("sbx-keep") || "{}") || {}; } catch (_) { K = {}; } } return Object.prototype.hasOwnProperty.call(K, k) ? K[k] : null; }, gone = (k) => { if (held(k)) document.dispatchEvent(new CustomEvent("sbx-unkeep", { detail: k })); };
    return { getItem(k) { const v = L.getItem(k), x = held(k); return x && x.was === v ? x.v : v; }, removeItem(k) { L.removeItem(k); gone(k); }, setItem(k, v) { try { L.setItem(k, v); } catch (e) { if (!L.getItem("sbx-spare")) throw e; L.removeItem("sbx-spare"); L.setItem(k, v); } gone(k); } }; })();
  if (window.top !== window || window.__sbxLA) return;
  try { if (JSON.parse(localStorage.getItem("sbx-features") || "{}").builder === false) return; } catch (_) {}
  const KEY = "sbx-lall", UKEY = "sbx-lall-undo", OLD = "sbx-lcard", POS = ["1B", "2B", "SS", "3B", "LF", "CF", "RF", "P", "C"];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  const LB = () => window.__sbxLB, kit = () => window.__sbxLAK || {};
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const nine = (f) => (f ? { pos: f.pos.slice(0, 9).map(String), order: f.order.map(String) } : null);
  const same = (a, b) => !!(a && b) && POS.every((_, i) => a.pos[i] === b.pos[i]) && a.order.length === b.order.length && a.order.every((x, i) => x === b.order[i]);
  const liveOf = (prof) => { const L = LB(), f = L && L.serverForm(prof); return f && f.pos.every(Boolean) && f.order.length === 9 ? nine(f) : null; };
  const here = (f, prof) => { const S = new Set((prof.roster || []).map((p) => String(p.player_id))); return f.pos.every((id) => S.has(id)); };
  // {clubs: {team: {form, nm (the preset's name), at}}, skip: {team: 1} (left unchecked last time)}
  function get() {
    const c = rd(KEY); if (c && c.clubs) return { skip: {}, ...c };
    const n = { clubs: {}, skip: {} }, o = rd(OLD);
    if (o && o.clubs) { for (const [t, e] of Object.entries(o.clubs)) if (e && e.form) n.clubs[t] = { form: nine(e.form), nm: "", at: e.at || 0 }; for (const [t, r] of Object.entries(o.road || {})) if (r && r.back && !n.clubs[t]) n.clubs[t] = { form: nine(r.back), nm: "", at: r.at || 0 }; n.skip = { ...(o.skip || {}) }; wr(KEY, n); }
    return n;
  }
  // The owner saved this club's lineup: that's the one it should have from now on.
  function set(team, form, nm) { const C = get(); if (!form) return; C.clubs[team] = { form: nine(form), nm: nm === undefined ? (C.clubs[team] || {}).nm || "" : nm, at: Date.now() }; wr(KEY, C); delete OFF[team]; }
  const has = (team) => !!get().clubs[team];

  // ---------- your clubs ----------
  const PR = {}, OFF = {};   // fresh profiles · clubs whose men have moved
  function clubs() { const sel = document.getElementById("who-team"); return sel ? [...sel.options].filter((o) => /^\d+$/.test(o.value)).map((o) => [o.value, o.textContent.replace(/\s*-[A-Za-z]{2,4}-\s*$/, "").trim()]) : []; }
  const asleep = (id) => { try { return !!kit().isAsleep(id); } catch (_) { return false; } };
  const nmOf = (id) => (PR[id] && PR[id].name) || (clubs().find((c) => c[0] === String(id)) || [0, "Club " + id])[1];
  async function read(id) { const r = await fetch("/teams/" + encodeURIComponent(id) + "/profile", { credentials: "include", cache: "no-store" }); if (!r.ok) throw new Error("SmallBall said " + r.status); const d = await r.json(); if (!d || !Array.isArray(d.roster)) throw new Error("no roster"); PR[id] = d; saw(id, d); try { kit().fresh(id, d); } catch (_) {} return d; }
  const moved = (team, prof) => { const e = get().clubs[team], live = e && prof && liveOf(prof); return !!live && !same(live, e.form); };
  // kit.js calls this with every club page it reads, so noticing a moved man costs no extra reading
  function saw(team, prof) { try { if (prof && prof.mine && moved(team, prof)) OFF[team] = 1; else delete OFF[team]; } catch (_) {} }
  const offList = () => { const own = new Set(clubs().map((c) => c[0])); return Object.keys(OFF).filter((id) => own.has(id) && !asleep(id)); };

  // ---------- saving through SmallBall's own form ----------
  const RUN = { on: false, i: 0, n: 0, team: "", stop: false, res: {}, what: "", end: "" };
  let FR = null;
  const frEnd = () => { if (FR) { FR.remove(); FR = null; } };
  async function frOpen(team, ids) {
    const ready = () => { let d = null; try { d = FR.contentDocument; } catch (_) {} if (!d || !d.getElementById("lu-save") || d.querySelectorAll("#t-lineup ol.order li").length < 9) return null;
      const s = [...Array(9)].map((_, i) => d.querySelector('#t-lineup select[data-pos="' + i + '"], select[data-pos="' + i + '"]')); if (s.some((x) => !x)) return null;
      const has = new Set([...s[0].options].map((o) => o.value)); return ids.every((id) => has.has(id)) && s.every((x) => has.has(x.value)) && FR.contentWindow.location.hash === "#/team/" + team ? d : null; };
    for (let go = 0; go < 2; go++) {
      if (FR && !go) { try { FR.contentWindow.location.hash = "#/team/" + team; } catch (_) { frEnd(); } }
      if (!FR || go) { frEnd(); FR = document.createElement("iframe"); FR.setAttribute("aria-hidden", "true"); FR.tabIndex = -1; FR.style.cssText = "position:fixed;left:-10000px;top:0;width:420px;height:900px;border:0;opacity:0;pointer-events:none"; FR.src = "/?sbxlu=2#/team/" + encodeURIComponent(team); document.body.appendChild(FR); }
      for (let n = 0; n < 70; n++) { await sleep(250); const d = ready(); if (d) { await sleep(350); if (ready() === d) return d; } }
    }
    return null;
  }
  // Saves one club's lineup and asks SmallBall what it kept. Returns "" when it's right, else a plain sentence.
  async function saveOne(team, form, prof) {
    const L = LB(); if (!L || !L.applyTo) return "The Lineup Builder is off, so the kit can't fill the form.";
    if (same(liveOf(prof), form)) return "";
    const byId = new Map(prof.roster.map((p) => [String(p.player_id), p])), rest = prof.roster.map((p) => String(p.player_id)).filter((id) => !form.pos.includes(id));
    if (!form.pos.every((id) => byId.has(id))) return "A man on this lineup has left the club.";
    const doc = await frOpen(team, form.pos); if (!doc) return "Couldn't open this club's lineup form.";
    const target = { pos: [...form.pos, rest[0] || "", rest[1] || "", rest[2] || ""], order: form.order.slice() };
    let ok = false; for (let k = 0; k < 2 && !ok; k++) ok = same(nine(await L.applyTo(doc, target, byId)), form);
    if (!ok) return "SmallBall's form didn't take every man, so nothing was saved.";
    doc.getElementById("lu-save").click();
    for (let k = 0; k < 8; k++) { await sleep(900); let d = null; try { d = await read(team); } catch (_) { continue; } if (same(liveOf(d), form)) return ""; }
    return "SmallBall didn't keep all of it. Open the club to see what it has.";
  }
  const hold = (e) => { e.preventDefault(); e.returnValue = ""; };
  // jobs: [{team, form(prof) → the lineup, done(form, old)}]. One at a time; a club that fails keeps the lineup it had.
  // The club on the screen goes last and through its own form, so the page shows what was saved.
  async function run(what, jobs) {
    if (RUN.on || !jobs.length) return; const at = String((LB().here || (() => ""))()); jobs = [...jobs.filter((j) => j.team !== at), ...jobs.filter((j) => j.team === at)];
    Object.assign(RUN, { on: true, i: 0, n: jobs.length, stop: false, res: {}, what, end: "", ask: false }); addEventListener("beforeunload", hold);
    try {
      for (const j of jobs) { if (RUN.stop) break; RUN.team = j.team; draw();
        let bad = ""; try { const prof = await read(j.team), old = liveOf(prof), f = j.form(prof);
          if (!f) bad = "Couldn't make a full nine from this club's men."; else { bad = same(old, f) ? "" : j.team === at && String(LB().here()) === at ? await LB().saveHere(f, async () => same(liveOf(await read(at)), f)) : await saveOne(j.team, f, prof); if (!bad) j.done(f, old); } } catch (e) { bad = "Couldn't reach SmallBall (" + (e.message || e) + ")."; }
        RUN.res[j.team] = bad || "ok"; RUN.i++; try { saw(j.team, PR[j.team]); } catch (_) {} draw(); }
    } finally { frEnd(); removeEventListener("beforeunload", hold); RUN.on = false; RUN.team = ""; const R = Object.values(RUN.res), good = R.filter((x) => x === "ok").length;
      RUN.end = (what === "undo" ? "↩ " + pl(good, "team") + " back to the lineup before." : what === "back" ? "✅ " + pl(good, "team") + " back in place." : "✅ " + pl(good, "team") + (good === 1 ? " plays " : " play ") + "your preset, saved in SmallBall.") + (good < RUN.n ? " " + pl(RUN.n - good, "team") + " kept the lineup from before." : ""); try { LB().repaint(); } catch (_) {} draw(); }
  }
  const undoGet = () => { const u = rd(UKEY); return u && u.clubs && Object.keys(u.clubs).length ? u : null; };
  // The builder's settings on these clubs. A 🔒 locked man stays where he is on his own club.
  function useFor(ids, team) {
    const L = LB(), src = L.cfg(team), nm = L.cfgName(src), U = { at: Date.now(), clubs: {} };
    const mine = (t) => ({ ...L.cfg(t), preset: src.preset, w: src.w, order: src.order, p9: src.p9, pw: src.pw, orderOnly: src.orderOnly, mix: null });
    const C = get(); for (const [id] of clubs()) if (ids.includes(id)) delete C.skip[id]; else C.skip[id] = 1; wr(KEY, C);
    return run("set", ids.map((t) => ({ team: t, form: (prof) => { const live = liveOf(prof), byId = new Map(prof.roster.map((p) => [String(p.player_id), p])); if (!live || byId.size < 12) return null;
      const bench = [...byId.keys()].filter((id) => !live.pos.includes(id)).slice(0, 3); return nine(L.optimize({ pos: [...live.pos, ...bench], order: live.order, byId }, mine(t))); },
    done: (f, old) => { U.clubs[t] = { form: old, was: get().clubs[t] || null, cfg: L.rawCfg(t) }; wr(UKEY, U); L.saveCfg(t, mine(t)); set(t, f, nm); } })));
  }
  function putBack(ids) { return run("back", ids.filter(has).map((team) => ({ team, form: (prof) => { const e = get().clubs[team]; if (here(e.form, prof)) return nine(e.form);
    const L = LB(), live = liveOf(prof), byId = new Map(prof.roster.map((p) => [String(p.player_id), p])); if (!live || byId.size < 12) return null;   // a man has left: build it again from this club's settings
    return nine(L.optimize({ pos: [...live.pos, ...[...byId.keys()].filter((id) => !live.pos.includes(id)).slice(0, 3)], order: live.order, byId }, L.cfg(team))); }, done: (f) => set(team, f) }))); }
  function undo() { const U = undoGet(); if (!U) return; return run("undo", Object.keys(U.clubs).map((team) => ({ team, form: (prof) => (here(U.clubs[team].form, prof) ? nine(U.clubs[team].form) : null), done: () => { const u = U.clubs[team], C = get(); if (u.was) C.clubs[team] = u.was; else delete C.clubs[team]; wr(KEY, C); delete OFF[team]; LB().rawCfg(team, u.cfg); delete U.clubs[team]; wr(UKEY, U); } }))); }

  // ---------- what the builder shows ----------
  const CSS = `#sbx-build .sbla{margin-top:12px;padding:12px 14px;border-radius:12px;background:rgba(250,204,21,.1);border:1px solid rgba(250,204,21,.45);font:600 14px/1.4 system-ui,sans-serif;text-transform:none;letter-spacing:normal}
#sbx-build .sbla-r{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}#sbx-build .sbla-r>span{flex:1 1 200px;min-width:0}#sbx-build .sbla small{display:block;font:400 13px/1.35 system-ui,sans-serif;opacity:.85}
#sbx-build .sbla .bb{min-height:40px;text-transform:none;letter-spacing:normal;border:0}#sbx-build .sbla .sbla-big{font-size:15px;padding:12px 18px}
#sbx-build .sbla-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));gap:2px 12px;margin:8px 0;max-height:300px;overflow:auto}
#sbx-build .sbla-l label,#sbx-build .sbla-l p{display:flex;align-items:center;gap:8px;min-height:36px;margin:0;font:600 14px/1.3 system-ui,sans-serif;letter-spacing:normal;text-transform:none;cursor:pointer}#sbx-build .sbla-l input{width:20px;height:20px;flex:none;margin:0;accent-color:#facc15}#sbx-build .sbla-l p{cursor:default;display:block}
#sbx-build .sbla progress{width:100%;height:10px;margin-top:8px;accent-color:#facc15}`;
  const st = { ask: false, team: "" };
  const b = (a, t, cls, tip) => '<button type="button" class="bb' + (cls ? " " + cls : "") + '" data-la="' + a + '"' + (tip ? ' title="' + esc(tip) + '"' : "") + ">" + t + "</button>";
  function html(team) {
    const L = LB(), c = L.cfg(team), nm = esc(L.cfgName(c)), own = clubs(), bad = Object.entries(RUN.res).filter(([, r]) => r !== "ok"), off = offList();
    if (RUN.on) return '<div class="sbla" role="status"><div class="sbla-r"><span>💾 Saving ' + esc(nmOf(RUN.team)) + " (" + Math.min(RUN.i + 1, RUN.n) + " of " + RUN.n + ")<small>Keep this page open until it's done.</small></span>" + (RUN.stop ? "Stopping after this team…" : b("stop", "Stop")) + '</div><progress max="' + RUN.n + '" value="' + RUN.i + '"></progress></div>';
    if (own.length < 2 && !off.length && !RUN.end) return "";
    if (st.ask) return '<div class="sbla"><div class="sbla-r"><span>Use ' + nm + " for these teams?<small>It sets each team's lineup and batting order and saves it in SmallBall. 🔒 locked men stay put. You can undo it.</small></span></div>" +
      '<div class="sbla-l">' + own.map(([id, n]) => '<label><input type="checkbox" data-lac="' + id + '"' + (st.pick.has(id) ? " checked" : "") + ">" + esc(n) + "</label>").join("") + '</div><div class="sbla-r">' + b("go", "📌 Set " + pl(st.pick.size, "team"), "go sbla-big") + b("cancel", "Cancel") + b(st.pick.size < own.length ? "all" : "none", st.pick.size < own.length ? "Check all" : "Uncheck all") + "</div></div>";
    const u = undoGet();
    return '<div class="sbla"><div class="sbla-r"><span>Using ' + nm + "<small>" + (L.changed(team) ? "You've changed it. Using it for all your teams saves the changes too." : "Set it on every team once, and it stays until you change it.") + "</small></span>" + b("ask", "📌 Use this for all my teams", "go sbla-big", "Pick your teams, then one press sets and saves every lineup") + "</div>" +
      (RUN.end ? '<div class="sbla-r" role="status" style="margin-top:10px"><span>' + esc(RUN.end) + "</span>" + (u && RUN.what === "set" ? b("undo", "↩ Undo") : "") + "</div>" + (bad.length ? '<div class="sbla-l">' + bad.map(([id, r]) => "<p>⚠️ " + esc(nmOf(id)) + "<small>" + esc(r) + "</small></p>").join("") + "</div>" : "") : u && Date.now() - u.at < 864e5 ? '<div class="sbla-r" style="margin-top:10px"><span><small>You set ' + pl(Object.keys(u.clubs).length, "team") + " today.</small></span>" + b("undo", "↩ Undo") + "</div>" : "") +
      (off.length ? '<div class="sbla-r" style="margin-top:10px"><span>🧢 Men have moved on ' + off.slice(0, 3).map((id) => esc(nmOf(id))).join(", ") + (off.length > 3 ? " and " + (off.length - 3) + " more" : "") + "<small>They're not in the lineup you last saved.</small></span>" + b("back", "Put them back", "", "Puts back the lineup you last saved on " + pl(off.length, "team") + " and saves it in SmallBall") + "</div>" : "") + "</div>";
  }
  const panel = (team) => { if (st.team !== String(team)) { st.team = String(team); st.ask = false; } if (!document.getElementById("sbx-lall-css")) { const s = document.createElement("style"); s.id = "sbx-lall-css"; s.textContent = CSS; document.head.appendChild(s); } return '<div data-lall="' + esc(team) + '">' + html(String(team)) + "</div>"; };
  function draw() { const el = document.querySelector("#sbx-build [data-lall]"); if (el) { const h = html(el.dataset.lall); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } } }
  document.addEventListener("change", (e) => { const x = e.target.closest && e.target.closest("[data-lac]"); if (!x || !st.ask) return; if (x.checked) st.pick.add(x.dataset.lac); else st.pick.delete(x.dataset.lac); const id = x.dataset.lac; draw(); document.querySelector('[data-lac="' + id + '"]')?.focus({ preventScroll: true }); });
  document.addEventListener("click", (e) => {
    const x = e.target.closest && e.target.closest("#sbx-build [data-la]"); if (!x) return; const a = x.dataset.la, own = clubs().map((c) => c[0]), team = st.team;
    if (a === "stop") { RUN.stop = true; draw(); return; } if (RUN.on) return;
    if (a === "ask") { const k = get().skip; st.pick = new Set(own.filter((id) => !k[id] && !asleep(id))); st.ask = true; RUN.end = ""; }
    else if (a === "cancel") st.ask = false; else if (a === "all") st.pick = new Set(own); else if (a === "none") st.pick = new Set();
    else if (a === "go") { if (!st.pick.size) return; st.ask = false; LB().keepMine(team); useFor(own.filter((id) => st.pick.has(id)), team); }
    else if (a === "undo") undo(); else if (a === "back") putBack(offList());
    draw();
  });

  // ---------- 🤫 one quiet line when men have moved (at most once a day) ----------
  const NAG = "sbx-lcard-nag";
  async function nag() {
    const K = kit(), C = get(); if (!K.lite || document.hidden || RUN.on || !/^\/?$/.test(location.pathname) || /^#\/(login|new)/.test(location.hash) || !Object.keys(C.clubs).length) return;
    const o = rd(NAG) || {}, day = new Date().toDateString(); if (o.day === day || !K.ok("lucard")) return;
    if (Date.now() - (o.look || 0) > 6 * 36e5) { o.look = Date.now(); wr(NAG, o); for (const [id] of clubs()) { if (!C.clubs[id] || asleep(id)) continue; try { saw(id, await K.prof(id, 36e5)); } catch (_) {} await sleep(400); } }
    const L = offList(); draw(); if (!L.length || !K.ok("lucard")) return; const one = L.length === 1; o.day = day; wr(NAG, o); K.mark("lucard");
    K.lite({ k: "lucard", ms: 15000, art: '<span style="font-size:26px;line-height:1">🧢</span>', t: "Men have moved on " + (one ? nmOf(L[0]) : pl(L.length, "team")), s: "One press puts your lineup" + (one ? "" : "s") + " back.", b: "Show me", go: () => { location.hash = "#/team/" + L[0]; setTimeout(() => document.querySelector("#sbx-build")?.scrollIntoView({ behavior: "smooth", block: "start" }), 2500); } });
  }
  setTimeout(nag, 25000); setInterval(nag, 10 * 6e4);
  // links to the old lineup card page open the Lineup Builder
  const old = () => { if (/^#\/lineupcard/.test(location.hash)) { const s = document.getElementById("who-team"), id = s && /^\d+$/.test(s.value) ? s.value : (clubs()[0] || [])[0]; if (id) location.replace("/#/team/" + id); } };
  addEventListener("hashchange", old); setTimeout(old, 1500);

  window.__sbxLA = { panel, draw, saw, set, has, moved, off: offList, _t: { run: RUN, useFor, undo, putBack, get, PR, OFF } };
})();

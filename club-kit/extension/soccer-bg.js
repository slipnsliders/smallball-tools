// ⏱️ Train in Background for the soccer trainers, like baseball's (Benton, Jan 2 2027: "Need to bring train in background to soccer for st and DT").
// A browser stops drawing a page whose tab is hidden or whose window is minimized, and SmallBall's practice only moves when it draws. With this on, the kit keeps
// turning SmallBall's own frame at the normal pace while you're away: same practice, same count of reps (at most one a second for a man), same saves.
//  - It never sends a man anywhere, starts a drill or finishes training. Men train until their TP runs out, at the place you gave them. Silent while hidden.
//  - Phones and iPads stop the whole page, and so does a sleeping computer. That time (an hour at most) is made up when you come back, at 3× speed: the
//    page still counts at most one rep a second for a man, so SmallBall gets no more than usual. It stops as soon as nobody is training.
//  - The same club open in two tabs: a hidden one waits while another has it.
// On or off: the button in the trainers (sbx-soc-bg = "1"/"0"; until you choose, whatever you chose in baseball, sbx-bgtrain). Away with it: sbx-features socbg = false.
// Test: scripts/soccer-bg-test.mjs
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocBg) return;
  const KEY = "sbx-soc-bg", LOCK = "sbx-soc-bg-at", CHUNK = 100, LAG = 2000, OWE = 60 * 6e4, $ = (id) => document.getElementById(id);   // CHUNK: the most SmallBall's frame moves at once
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, obj = (k) => { try { return JSON.parse(get(k) || "{}") || {}; } catch (_) { return {}; } };
  const wanted = () => obj("sbx-features").socbg !== false && !(obj("sbx-sport").off || []).includes("socbg");
  const on = () => wanted() && (get(KEY) ?? get("sbx-bgtrain")) === "1";
  const open = () => { const t = $("training"); return location.hash === "#/training" && !!t && !t.hidden; };
  const field = () => { try { return window.trainer?.field || null; } catch (_) { return null; } };
  const clubId = () => String($("pickclub")?.value || get("smallball-soccer-last-club") || "");
  const working = () => { const f = field(), men = window.trainer?.club?.men || []; try { return !window.__sbxSocFin?.still && men.some((m, i) => m.tp >= 1 && f.station(i) !== "rest"); } catch (_) { return false; } };

  // ── one tab to a club ── whoever has the trainer in view has it; a hidden tab only takes it when nobody does
  const me = Math.random().toString(36).slice(2);
  function claim(force) {
    const id = clubId(), all = obj(LOCK), L = all[id], now = Date.now();
    if (!force && L && L.me !== me && now - L.at < 6000) return false;
    if (!L || L.me !== me || now - L.at > 1000) { for (const k in all) if (now - all[k].at > 6e4) delete all[k]; all[id] = { me, at: now }; try { localStorage.setItem(LOCK, JSON.stringify(all)); } catch (_) {} }
    return true;
  }
  const mine = () => { const L = obj(LOCK)[clubId()]; return !L || L.me === me; };

  // ── finding SmallBall's frame ── the one that moves the practice field on. While hidden the kit calls it, so the browser's own call is put off until you're back
  let frame = null, stepped = false, driving = false, drew = 0;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb) {
    if (driving && cb === frame) return 0;   // the browser still holds its own call for when you're back
    if (typeof cb !== "function" || !open()) return raf.call(window, cb);
    const run = (t) => {
      if (cb === frame && document.hidden && on()) return void raf.call(window, run);   // Firefox lets a few through in a hidden tab
      const was = stepped; stepped = false; try { cb.call(window, t); if (stepped) frame = cb; } finally { stepped = was; }
    };
    return raf.call(window, run);
  };

  let owed = 0, half = 0, hidAt = 0, ran = 0, was = false, upTo = 0, tickAt = 0, last = 0;
  const hooked = new WeakSet();
  function hook() {
    const f = field(); if (!f || typeof f.step !== "function" || hooked.has(f)) return; hooked.add(f); const step = f.step;
    f.step = function (ms) {
      stepped = true; let r = step.call(this, ms);
      if (owed > 0 && !document.hidden && !driving) {   // making up: up to 3× in all, with the speed buttons counted in (at 3× it goes on at 4×)
        const x = window.__sbxSocSpeed?.now || 1; half += x < 3 ? (3 - x) / x : 1 / 3;
        while (half >= 1 && owed > 0) { half--; owed -= ms; r = step.call(this, ms); }
      }
      return r;
    };
  }

  // ── while you're away ── called four times a second by a worker, which hidden tabs don't slow down
  const quiet = (go) => { const P = window.AudioBufferSourceNode?.prototype, own = P && Object.getOwnPropertyDescriptor(P, "start"); if (!own) return go(); P.start = function () {}; try { go(); } finally { Object.defineProperty(P, "start", own); } };
  const blank = (go) => { const g = window.trainer?.ground; if (!g) return go(); const own = Object.getOwnPropertyDescriptor(g, "draw"); g.draw = () => {}; try { go(); } finally { if (own) Object.defineProperty(g, "draw", own); else delete g.draw; } };
  function away() {
    if (!document.hidden || !frame || !open() || !on() || !field() || driving) return;
    const now = performance.now(); if (!claim(false)) { upTo = now; was = false; return; }
    if (now - upTo > LAG) upTo = now - LAG;   // a longer gap (the computer slept) is made up when you're back, not in one burst
    driving = true;
    try {
      quiet(() => {
        while (now - upTo >= CHUNK) {
          upTo += CHUNK; ran += CHUNK;
          if (upTo - tickAt >= 500) { tickAt = upTo; try { window.__sbxSocDrills?.tick?.(); } catch (_) {} try { window.__sbxSocFin?.tick?.(); } catch (_) {} }   // the stations and the training report look around twice a second
          if (upTo - drew >= 1000) { drew = upTo; frame.call(window, upTo); } else blank(() => frame.call(window, upTo));   // a picture a second: it also clears away old plus signs
        }
      });
    } catch (_) {} finally { driving = false; }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { hidAt = Date.now(); upTo = tickAt = performance.now(); ran = 0; was = open() && on() && working(); return; }
    if (!hidAt) return; const gone = Date.now() - hidAt; hidAt = 0;
    if (was && on() && mine() && gone > 3000) owed = Math.min(OWE, owed + Math.max(0, gone - ran - 1000));
    last = on() && was && mine() ? gone : 0; was = false; tend();
  }, true);

  let w = null;
  function timer(go) {
    if (go && !w) try { const u = URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},250)"], { type: "text/javascript" })); w = new Worker(u); w.onmessage = away; URL.revokeObjectURL(u); } catch (_) { w = null; }
    else if (!go && w) { w.terminate(); w = null; }
  }

  const TIP = () => (on() ? "On: your men keep training when this tab is hidden or the window is minimized, until their TP runs out. Nobody is sent anywhere. On a phone or iPad the page sleeps, so the time away is made up when you come back. In Chrome, Settings, Performance: add play.smallball.com to “Always keep these sites active”." + (last >= 6e4 ? " Last time away: " + Math.round(last / 6e4) + " min." : "") : "Off: SmallBall’s trainer stops when this tab is hidden. Press to keep your men training while you do other things.");
  const left = () => (owed < 1000 ? "" : owed >= 6e4 ? Math.ceil(owed / 6e4) + " min" : Math.ceil(owed / 1000) + " s");
  const flip = () => { const v = on() ? "0" : "1"; try { localStorage.setItem(KEY, v); } catch (_) {} if (v === "0") owed = 0; tend(); };
  // its own button, only where the kit's trainer layout is off: that one has it among its buttons
  function button() {
    const row = $("sbx-socspd"), sst = document.documentElement.classList.contains("sbx-sst"); let b = $("sbx-socbg"); if (!row || sst || !wanted()) return b?.remove();
    if (!b) { b = document.createElement("button"); b.id = "sbx-socbg"; b.type = "button"; b.onclick = flip; }
    if (b.parentElement !== row) row.lastElementChild.before(b);
    const t = left() ? "⏱️ Catching up " + left() : "⏱️ Train in Background", p = String(on()); if (b.textContent !== t) b.textContent = t; if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); if (b.title !== TIP()) b.title = TIP();
  }
  function tend() {
    if (document.hidden) return away();   // a page timer as a spare, if the browser allows no worker
    hook(); const o = open(); if (owed && (!o || !on() || !working())) owed = 0;
    if (o && field()) claim(true); timer(o && on()); button();
  }
  window.__sbxSocBg = { get wanted() { return wanted(); }, get on() { return on(); }, get left() { return left(); }, get tip() { return TIP(); }, flip };
  tend(); setInterval(tend, 500);
})();

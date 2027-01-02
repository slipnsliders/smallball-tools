// 🏆 Keep the Cup on soccer club pages (Benton, Jan 1 2027: "completely match the hill with ... onetap signups/charges"). On your own club:
// sign it up, or see its spot. On a club you can charge: ⚔️ Charge, right above SmallBall's own play buttons.
// It reads the public board (docs/cup/board.json) and, only if you linked your alerts sign-in (sbx-al, the same one Hill charges use), asks the
// bot who you may charge. Nothing is sent to SmallBall and it never starts a match. Switch: hillcard (the Hill card).
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-soccup")) return; root.setAttribute("data-sbx-soccup", "");
  const BOARD = "https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/cup/board.json", API = "https://smallball-bot.bamafan425.workers.dev/cup/web", SITE = "https://smallball.club/cup/";
  const jget = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } };
  const on = () => (jget("sbx-features") || {}).hillcard !== false;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const link = () => { const o = jget("sbx-al"); return o && o.e && o.k ? o : null; };
  const num = (h) => (/^#\/club\/(\d+)$/.exec(h || "") || [])[1] || "";
  const playing = () => document.getElementById("pickclub")?.value || num(document.querySelector('#who a[href^="#/club/"]')?.getAttribute("href"));
  const mine = (id) => !!document.querySelector('nav.subnav a.on[href="#/club/' + id + '"]');   // only on a club of yours
  const need = (n) => (n > 1 ? "win by " + n + " or more" : "any win"), when = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  let B = null, bAt = 0, ME = null, meAt = 0, sure = "", busy = false, say = null;

  async function board() {
    if (Date.now() - bAt < 12e4) return; bAt = Date.now();
    try { const r = await fetch(BOARD, { cache: "no-cache" }); if (r.ok) { B = await r.json(); draw(); } } catch (_) {}
  }
  async function ask(body) {
    const L = link(); if (!L) return null;
    try { const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, email: L.e, k: L.k }) }); return await r.json(); } catch (_) { return null; }
  }
  async function who() {   // who may I charge? At most once a minute, and only on a club that is on the ladder
    if (!link() || Date.now() - meAt < 6e4) return; meAt = Date.now();
    const r = await ask({ do: "me" }); ME = r && r.ok ? r.state : null; draw();
  }
  const spot = (no) => B && (B.holder && B.holder.no === no ? 0 : (B.ladder.find((p) => p.no === no) || {}).rank);
  const btn = (act, t, cls) => '<button type="button" class="sbx-sc-b ' + (cls || "") + '" data-sc="' + act + '"' + (busy ? " disabled" : "") + ">" + t + "</button>";
  const go = (href, t, cls) => '<a class="sbx-sc-b ' + (cls || "") + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + t + "</a>";

  function inside(id) {
    if (!B || !B.form || B.phase === "closed") return "";
    const r = spot(id), at = r === 0 ? "holds the Cup" : "is #" + r, me = playing();
    if (mine(id)) {
      if (r !== undefined) return "<span>This club " + at + ".</span>" + go(SITE, "See the ladder");
      if (B.signups.some((p) => p.no === id)) return "<span>This club is in the hat for the blind draw.</span>" + go(SITE, "See who's in");
      const top = document.querySelector(".clubtop h1"), name = top ? [...top.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(" ").trim() : "";
      const mineOn = ME && ME.me; return mineOn ? "" : "<span>The soccer ladder is open.</span>" + go(SITE + "?club=" + id + "&clubname=" + encodeURIComponent(name.slice(0, 60)) + "#me", "📝 Sign up this club", "sbx-sc-main");
    }
    if (r === undefined) return "";
    const line = "<span>This club " + at + ".</span>", my = spot(me), c = B.charges.find((x) => x.status === "Open" && x.ch.no === me && x.df.no === id);
    if (say && say.id === id) return "<span>" + esc(say.text) + "</span>" + (say.ok ? "" : btn("ok", "OK"));
    if (c || (ME && ME.open && ME.open.no === id && ME.open.status === "Open")) { const x = ME && ME.open && ME.open.no === id ? ME.open : { by: c.by, mine: true, need: c.need, type: c.type }; return "<span>" + (x.mine || x.type === "Final" ? "You need " + need(x.need) + " here. Press <b>Play an exhibition</b> by " + esc(when(x.by)) + "." : "They charged you. They start the match by " + esc(when(x.by)) + ".") + "</span>"; }
    if (B.phase !== "open" || my === undefined || my === 0) return line + go(SITE, "See the ladder");
    if (!link()) return (r === 0 ? my <= B.openTo : my > r && my - r <= B.rules.reach) ? line + go(SITE + "#me", "⚔️ Charge") : line;
    const t = ME && ME.targets.find((x) => x.no === id); if (!t) return line;
    if (sure === id) return "<span>Charge them? You need " + need(t.need) + ", and you have " + (B.rules.hours === 1 ? "an hour" : B.rules.hours + " hours") + " to start the match.</span>" + btn("charge", busy ? "Charging…" : "⚔️ Yes, charge", "sbx-sc-main") + btn("no", "Cancel");
    return line + btn("ask", "⚔️ Charge · " + need(t.need), "sbx-sc-main");
  }
  async function charge(id) {
    busy = true; draw(); const r = await ask({ do: "charge", no: id }); busy = false; sure = "";
    if (r && r.state) ME = r.state;
    say = { id, ok: !!(r && r.ok), text: r && r.ok ? "Charged! Now press Play an exhibition on this page" + (r.state && r.state.open ? " by " + when(r.state.open.by) : "") + ". It starts right away." : r ? r.error || "That didn't work. Try again." : "No answer yet. Look at the ladder before you charge again: it may already be in." };
    draw();
  }
  function draw() {
    const id = num(location.hash), top = document.querySelector(".clubtop"), old = document.getElementById("sbx-soccup"), h = on() && id && top ? inside(id) : "";
    if (!h) { old?.remove(); return; }
    if (old && old.dataset.key === h && old.isConnected) return;
    const el = document.createElement("div"); el.id = "sbx-soccup"; el.dataset.key = h; el.setAttribute("role", "status");
    el.innerHTML = '<b class="sbx-sc-t">🏆 Keep the Cup</b>' + h;
    el.onclick = (e) => { const a = e.target.closest("[data-sc]")?.dataset.sc; if (!a || busy) return; if (a === "ask") { sure = id; draw(); } if (a === "no") { sure = ""; draw(); } if (a === "ok") { say = null; meAt = 0; look(); draw(); } if (a === "charge") charge(id); };
    const f = old && old.contains(document.activeElement); if (old) old.replaceWith(el); else top.after(el); if (f) el.querySelector("button")?.focus();
  }
  const touch = matchMedia("(pointer: coarse)").matches, CSS = `
#sbx-soccup{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:10px 0 4px;padding:8px 14px;border:1px solid var(--line,#cbd5e1);border-left:5px solid #f5b301;border-radius:10px;background:var(--panel,#fff);color:var(--ink,#111);font:500 15px/1.4 Barlow,system-ui,sans-serif}
#sbx-soccup *{box-sizing:border-box}
#sbx-soccup .sbx-sc-b{all:unset;box-sizing:border-box;cursor:pointer;min-height:${touch ? 44 : 34}px;display:inline-flex;align-items:center;padding:6px 14px;border:1px solid var(--line,#cbd5e1);border-radius:999px;color:var(--ink,#111);font:700 14px/1.2 Barlow,system-ui,sans-serif}
#sbx-soccup .sbx-sc-main{background:#f5b301;border-color:#f5b301;color:#111}
#sbx-soccup .sbx-sc-b:focus-visible{outline:3px solid #f5b301;outline-offset:2px}
#sbx-soccup .sbx-sc-b:disabled{opacity:.6}`;
  function look() {
    if (document.hidden || !on() || !num(location.hash)) return;
    if (!document.getElementById("sbx-soccup-css")) { const s = document.createElement("style"); s.id = "sbx-soccup-css"; s.textContent = CSS; (document.head || root).append(s); }
    board(); const id = num(location.hash); if (B && B.form && (spot(id) !== undefined || mine(id))) who(); draw();
  }
  addEventListener("sbx-cup-charged", () => { meAt = bAt = 0; look(); });   // charged from the ⚽ Cup chip (soccer-nav.js)
  let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; look(); }, 120); };
  look(); addEventListener("hashchange", () => { sure = ""; if (say && say.ok) say = null; soon(); });
  new MutationObserver(soon).observe(document.getElementById("view") || document.body, { childList: true, subtree: true });
  setInterval(look, 5000); document.addEventListener("visibilitychange", look);
})();

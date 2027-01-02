// ⚾⚽ One button that flips between SmallBall Baseball and SmallBall Soccer (Benton, Dec 28 2026). The only piece of the Club Kit that
// runs on the soccer page (play.smallball.com/soccer): the rest is for baseball and stays off it. It only draws two links, in the same
// spot in both games, and never reads or sends anything of the game's. Each game remembers your last club by itself, so the flip opens
// the matching page (Team ↔ Club, Games ↔ Matches…) with the club you used last there.
// Off until the game opens. docs/soccer/flip.json decides, no kit release needed: "auto" = once the first season has started and the
// soccer page no longer says "invite only" (docs/soccer/status.json, kept by the Soccer watch robot), true = on now, false = off.
// The same file can switch single soccer pieces off for everyone if SmallBall changes its page, no release needed: "off": ["socgoals", …] (the
// names are the kit's soccer switches). Each piece reads the list this saves, so it counts from the next page load.
// To look early in one browser: play.smallball.com/?flip=1 (and ?flip=0 to stop).
(() => {
  "use strict";
  const SOC = /^\/soccer(?:\/|$)/.test(location.pathname);
  if (!SOC && location.pathname !== "/") return;   // not in the trainer or a game: one slip there would end your session
  try { if (window.top !== window) return; } catch (_) { return; }
  if (document.documentElement.hasAttribute("data-sbx-sport")) return;
  document.documentElement.setAttribute("data-sbx-sport", "");

  const KEY = "sbx-sport", PEEK = "sbx-sport-peek", START = Date.parse("2027-01-01T08:00:00Z"), RAW = "https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/soccer/";
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } };
  const set = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const peek = /[?&]flip=([01])\b/.exec(location.search); if (peek) set(PEEK, peek[1] === "1" ? 1 : null);

  // your own switch (⚙ All settings, "sport") counts in both games
  const wanted = () => { const f = get("sbx-features"); return !(f && f.sport === false); };
  const open = () => { const c = get(KEY); return get(PEEK) === 1 || !!(c && c.on); };
  const read = (f) => fetch(RAW + f, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  async function check() {
    const c = get(KEY); if (c && Date.now() - c.at < 18e5 && c.at <= Date.now()) return;
    try {
      const j = await read("flip.json"), o = j.open;
      const on = o === true || (o === "auto" && Date.now() >= START && (await read("status.json")).state === "changed");
      set(KEY, { on: on ? 1 : 0, at: Date.now(), ...(Array.isArray(j.off) && j.off.length ? { off: j.off.map(String) } : {}) });
    } catch (_) {}   // can't reach it: what it knew last still counts
    draw();
  }

  // the page to land on: the same kind of page in the other game
  const TO = { team: "club", teams: "clubs", games: "matches", season: "season", community: "community", shop: "shop", library: "library" };
  const BACK = { club: "team", lineup: "team", training: "team", clubs: "teams", match: "games", matches: "games", season: "season", community: "community", shop: "shop", library: "library" };
  const there = () => { const p = (/^#\/([a-z]+)/.exec(location.hash) || [])[1], to = (SOC ? BACK : TO)[p]; return (SOC ? "/" : "/soccer") + "#/" + (to || ""); };

  const CSS = `
#sbx-sport,#sbx-sport *{all:revert;box-sizing:border-box}
#sbx-sport{display:inline-flex;flex:none;align-items:center;align-self:center;padding:3px;gap:2px;margin:0;border-radius:999px;background:#13254a;border:1px solid #2a3c66;font:700 13px/1 Barlow,system-ui,sans-serif}
#sbx-sport .sbx-sport-x{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-width:34px;height:30px;padding:0 8px;border-radius:999px;color:#f4ebd9;text-decoration:none;white-space:nowrap;cursor:pointer}
#sbx-sport .sbx-sport-x[aria-current]{background:#f5b301;color:#111;cursor:default}
#sbx-sport a.sbx-sport-x:hover{background:#2a3c66}
#sbx-sport a.sbx-sport-x:focus-visible{outline:2px solid #f5b301;outline-offset:2px}
#sbx-sport .sbx-sport-b{font-size:17px;line-height:1}
#sbx-sport.sbx-sport-top{position:absolute;z-index:3}
@media (pointer:coarse){#sbx-sport .sbx-sport-x{height:32px;min-width:42px}}
#sbx-sport.sbx-sport-sm .sbx-sport-t{display:none}
#sbx-sport.sbx-sport-sm .sbx-sport-x{padding:0;width:40px;min-width:40px}
html.sbx-m[data-sbx-sport="base"] #sbx-sport{padding:2px}
html.sbx-m[data-sbx-sport="base"] #sbx-sport .sbx-sport-x{width:35px;min-width:35px;height:34px}
html.sbx-m[data-sbx-sport="base"] header.top .wrap{padding:0 10px!important;gap:4px!important}
html.sbx-m[data-sbx-sport="base"].sbx-menu-on header.top .wrap{flex-wrap:nowrap!important}
html.sbx-m[data-sbx-sport="base"] header.top .logo{flex:0 1 auto!important;min-width:0}
html.sbx-m[data-sbx-sport="base"] header.top .logo img{height:25px!important;min-width:0;max-width:100%;object-fit:contain;object-position:left center}
html.sbx-m[data-sbx-sport="base"] header.top #sbx-daynite{width:28px}
html.sbx-m[data-sbx-sport="base"] header.top #sbx-daynite+#sbx-spill,html.sbx-m[data-sbx-sport="base"] header.top #sbx-spill{margin-left:0!important;margin-right:0!important;padding:5px 7px}
html.sbx-m[data-sbx-sport="base"] header.top #sbx-menubtn{margin-left:0!important;padding-left:8px!important;padding-right:8px!important;font-size:14px!important;letter-spacing:0!important}
@media (max-width:399px){html.sbx-m[data-sbx-sport="base"] header.top .wrap{gap:3px!important}html.sbx-m[data-sbx-sport="base"] header.top #sbx-spill{font-size:0;gap:0}}
@media (max-width:384px){html.sbx-m[data-sbx-sport="base"] header.top .logo img{height:21px!important}}
@media (max-width:369px){html.sbx-m[data-sbx-sport="base"] #sbx-sport .sbx-sport-x{width:32px;min-width:32px}html.sbx-m[data-sbx-sport="base"] header.top #sbx-daynite+#sbx-spill{padding:5px}}
@media (max-width:349px){html.sbx-m[data-sbx-sport="base"] header.top #sbx-spill{display:none!important}}
html[data-sbx-sport="row"] header.top .wrap>#who{flex:1 1 0!important;min-width:0;flex-wrap:nowrap}
html[data-sbx-sport="row"] header.top #who select{min-width:0;flex:0 1 auto}`;

  // Computers and iPads: above the words beside the logo (Since 1999, Soccer), the one spot that is free in both games, so the button
  // doesn't move when you flip and nothing else on the page moves for it. Phones: the same two balls without the word, right after
  // the logo (Benton, Dec 28: "Make it always the baseball soccer toggle"); in baseball the row tightens so ☰ MENU stays on the first line.
  function place(el, logo) {
    const img = logo.querySelector("img"), h = img ? img.getBoundingClientRect() : null, small = !h || h.height < 70 || innerWidth < 700;
    el.classList.toggle("sbx-sport-top", !small); el.classList.toggle("sbx-sport-sm", small);
    document.documentElement.setAttribute("data-sbx-sport", !small ? "" : SOC ? "row" : "base");
    if (small) { el.style.left = el.style.top = ""; return; }
    const o = (el.offsetParent || document.body), b = o.getBoundingClientRect(), fixed = o === document.body && getComputedStyle(o).position === "static";
    const x = Math.round(h.right + 14 - (fixed ? -scrollX : b.left + o.clientLeft)) + "px", y = Math.round(h.top + 8 - (fixed ? -scrollY : b.top + o.clientTop)) + "px";
    if (el.style.left !== x) el.style.left = x; if (el.style.top !== y) el.style.top = y;
  }

  function draw() {
    const old = document.getElementById("sbx-sport"), wrap = document.querySelector("header.top .wrap"), logo = wrap && wrap.querySelector(".logo");
    if (!wrap || !logo || !open() || !wanted()) { old?.remove(); document.documentElement.setAttribute("data-sbx-sport", ""); return; }
    if (!document.getElementById("sbx-sport-css")) { const s = document.createElement("style"); s.id = "sbx-sport-css"; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
    let el = old;
    if (!el) {
      el = document.createElement("div"); el.id = "sbx-sport"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Baseball or soccer");
      for (const [soc, ball, name] of [[false, "⚾", "Baseball"], [true, "⚽", "Soccer"]]) {
        const x = document.createElement(soc === SOC ? "span" : "a"), b = document.createElement("span");
        x.className = "sbx-sport-x"; b.className = "sbx-sport-b"; b.textContent = ball; b.setAttribute("aria-hidden", "true"); x.append(b);
        if (soc === SOC) { x.setAttribute("aria-current", "true"); x.title = "You are in SmallBall " + name; const t = document.createElement("span"); t.className = "sbx-sport-t"; t.textContent = name; x.append(t); }
        else { x.title = "Flip to SmallBall " + name; x.setAttribute("aria-label", "Flip to SmallBall " + name); }
        el.append(x);
      }
    }
    const a = el.querySelector("a"), h = there(); if (a.getAttribute("href") !== h) a.setAttribute("href", h);
    const ver = wrap.querySelector(":scope > .ver"), at = ver || logo; if (at.nextElementSibling !== el) at.after(el);
    place(el, logo);
  }
  draw(); check();
  addEventListener("hashchange", draw); addEventListener("resize", draw); addEventListener("load", draw);
  setInterval(() => { if (!document.hidden) draw(); }, 1500);   // the switch, and a header SmallBall or the kit redrew
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();

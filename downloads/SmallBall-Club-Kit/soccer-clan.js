// ⚽🛡️ The owner's clan tag beside a soccer club's name, as on baseball's team page (Benton, Jan 2 2027: "Clan Tags can come over from baseball").
// Same clan, same tag, no joining again: docs/soccer/clans.json (scripts/soccer-clans.mjs, every few minutes) says which soccer clubs wear one, matched
// by owner. Never look a soccer club number up in a baseball list: the two games reuse numbers. READ ONLY; asks SmallBall nothing. In both kits.
// Off: 🛡️ Clans in All settings (sbx-features clans = false, one switch for both games), or "socclan" in docs/soccer/flip.json "off".
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-socclan")) return; root.setAttribute("data-sbx-socclan", "");
  const URL_ = "https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/soccer/clans.json", KEY = "sbx-soc-clans", HALF = 18e5;
  const J = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; } };
  const on = () => J("sbx-features").clans !== false && ![].concat(J("sbx-sport").off || []).includes("socclan");
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : d);
  const CSS = `.clubtop h1 a.sbx-socclan { display: inline-block; margin-left: 8px; padding: 2px 8px; border: 2px solid var(--cl2); border-radius: 6px; background: var(--cl1); color: var(--cl2); font: 800 15px/1.2 system-ui, sans-serif; letter-spacing: .03em; text-transform: none; text-decoration: none; vertical-align: middle; white-space: nowrap; }
html.sbx-vin .clubtop h1 a.sbx-socclan { padding: 1px 7px; border: 1px solid #446041; border-radius: 4px; background: linear-gradient(#446041, #33492f); color: #fff; font: bold 14px/1.3 Arial, Helvetica, sans-serif; letter-spacing: 0; vertical-align: 3px; }
.clubtop h1 a.sbx-socclan:hover { text-decoration: underline; }`;
  let map = J(KEY).m || null, busy = false, asked = 0;
  async function load() {
    const c = J(KEY); if (busy || (c.m && Date.now() - c.at < HALF) || Date.now() - asked < 6e4) return; busy = true; asked = Date.now();
    try { const r = await fetch(URL_, { credentials: "omit", signal: AbortSignal.timeout(12000) }), d = r.ok ? await r.json() : null; if (d && d.clubs && typeof d.clubs === "object") { map = d.clubs; try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), m: map })); } catch (_) {} } } catch (_) {} finally { busy = false; }
    draw();
  }
  function draw() {
    const id = (/^#\/club\/(\d+)/.exec(location.hash) || [])[1], h = id && document.querySelector("#view .clubtop h1"), was = document.querySelector(".clubtop h1 .sbx-socclan");
    if (!h || !on()) { if (was) was.remove(); return; }
    load();
    const no = (/#?(\d+)/.exec(document.querySelector("#view .clubtop .cnum")?.textContent || "") || [])[1]; if (no && no !== id) return;   // the page before is still up
    const t = map && Object.hasOwn(map, id) && Array.isArray(map[id]) ? map[id] : null, k = t ? t.join("|") : "";
    if (was && was.dataset.k === k) return; if (was) was.remove(); if (!t || !/^[a-z0-9]{1,12}$/.test(t[0])) return;
    if (!document.getElementById("sbx-socclan-css")) { const s = document.createElement("style"); s.id = "sbx-socclan-css"; s.textContent = CSS; document.head.append(s); }
    const a = document.createElement("a"); a.className = "sbx-socclan"; a.dataset.k = k; a.href = "https://smallball.club/clans/clan/?c=" + t[0]; a.target = "_blank"; a.rel = "noopener"; a.textContent = String(t[1]).slice(0, 12);
    a.title = t[4] ? "Club Kit Verified member of [" + t[1] + "] on Clan HQ" : "This club's owner is in [" + t[1] + "] on Clan HQ (not verified yet)";
    a.style.setProperty("--cl1", hex(t[2], "#17213a")); a.style.setProperty("--cl2", hex(t[3], "#facc15"));
    const f = h.querySelector("img.flag"); if (f) f.before(a, " "); else h.append(a);
  }
  const go = () => { const v = document.getElementById("view"); if (v) new MutationObserver(draw).observe(v, { childList: true }); addEventListener("hashchange", draw); draw(); setInterval(() => { if (!document.hidden) draw(); }, 3000); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go();
})();

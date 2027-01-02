// ⚽🪪 The soccer team page's header in baseball's 2005 shape (Benton, Jan 2 2027: "match the team page header to the baseball team page header ... overview
// lineup training seems redundant with the other 4 top right"). One box, top to bottom: name, star stack, logo, shorts and shirt; the buttons; the ID strip;
// the season's numbers with Team TP. Made from #sbx-tp5 in kit.js, purple turned green. SmallBall's own parts are only moved and dressed, never rebuilt,
// so its buttons keep working. The Overview / Lineup / Training row is hidden on a club's page only (soccer-logos.js still reads it); the Lineup and Training
// pages keep theirs, it is their way back. In SmallBall's own look only that row goes. Off: sbx-features sochead = false, or "sochead" in docs/soccer/flip.json "off".
// Test: scripts/soccer-head-test.mjs.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window) return;
  const J = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (_) { return {}; } };
  const on = () => J("sbx-features").sochead !== false && !(J("sbx-sport").off || []).includes("sochead");
  const V = "html.sbx-vin main.wrap .clubtop.sbx-sh", R = "html.sbx-vin main.wrap .rec.sbx-shr";   // the 2005 look is off at night, so this box is too
  const CSS = `.clubtop.sbx-sh ~ nav.subnav { display: none !important; } html:not(.sbx-vin) .sbx-sh-kit, html:not(.sbx-vin) .sbx-sh-land { display: none; }
${V} { display: grid !important; grid-template-columns: minmax(0, 1fr) auto auto auto; align-items: center; gap: 0 !important; margin: 14px 0 0 !important; padding: 0 !important; border: 1px solid #87a083 !important; border-radius: 12px 12px 0 0; overflow: hidden; background: var(--panel, #fff); }
${V}::before { content: ""; grid-area: 1 / 1 / 2 / -1; align-self: stretch; border-left: 7px solid #a3101b; background: linear-gradient(90deg, #fff, #dbe6dc); }
${V} > div:not(.acts):not(.crest) { display: contents; }
${V} h1 { grid-area: 1 / 1; margin: 0 !important; padding: 20px 12px 20px 26px; font: bold 24px/1.15 Arial, Helvetica, sans-serif !important; letter-spacing: 0 !important; color: #000; overflow-wrap: anywhere; }
${V} h1 img.flag { display: none; }
${V} > .sbx-sck { grid-area: 1 / 2; margin: 0 16px 0 0; padding: 7px 0; }
${V} > .crest { grid-area: 1 / 3; width: 56px !important; height: 56px !important; margin: 0 10px 0 0; } ${V} > .crest > span { font-size: 14px !important; }
${V} > .sbx-sh-kit { grid-area: 1 / 4; display: flex; gap: 10px; margin-right: 18px; }
.sbx-sh-kit i { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #cddccf 75%); box-shadow: 0 0 0 2px #87a083, 0 2px 4px rgba(0,0,0,.35); } .sbx-sh-kit svg { width: 38px; height: 38px; }
${V} > .acts { grid-area: 2 / 1 / 3 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 6px 10px; margin: 0 !important; padding: 8px 18px; background: var(--panel, #fff); }
${V} > .acts .btn { padding: 7px 14px !important; border: 1px solid #87a083 !important; border-radius: 999px !important; background: #fff !important; color: #1a2266 !important; box-shadow: none !important; font: bold 13px/17px Arial, Helvetica, sans-serif !important; letter-spacing: 0 !important; text-transform: none !important; }
${V} > .acts .btn:not(.red):hover { color: #c00 !important; } ${V} > .acts .btn.red { border-color: #a3101b !important; background: #a3101b !important; color: #fff !important; } ${V} > .acts a[href="#/training"]::before { content: "🏋️ "; } ${V} > .acts a[href="#/lineup"]::before { content: "📋 "; }
${V} .meta { grid-area: 3 / 1 / 4 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 20px; margin: 0 !important; padding: 7px 24px !important; border: solid #87a083; border-width: 1px 0 0; background: #cddccf !important; color: #1a3726; font: 13px/1.35 Arial, Helvetica, sans-serif; }
${V} .meta :is(.muted, a) { color: #1a3726; } ${V} .meta a { text-decoration: none; } ${V} .meta a:hover { text-decoration: underline; }
${V} .meta .cnum { padding: 0; border: 0; background: none; color: #b30000 !important; font: bold 15px Arial, Helvetica, sans-serif !important; letter-spacing: 1px; } ${V} .meta .cnum b { font: inherit !important; color: inherit !important; } ${V} .meta .cnum i { display: none; } ${V} .meta .cnum::before { content: "ID#: "; white-space: pre; }
.sbx-sh-land img { height: 13px; margin-right: 5px; vertical-align: -2px; border: 1px solid #87a083; }
${R} { display: flex; flex-wrap: wrap; gap: 0 !important; margin: 0 0 14px !important; border: 1px solid #87a083; border-top: 0; border-radius: 0 0 12px 12px; overflow: hidden; background: var(--panel, #fff); }
${R} > div:not(.bars2), ${R} > .bars2 > div { flex: 1 1 auto; display: flex; flex-direction: column-reverse; align-items: center; justify-content: flex-end; gap: 4px; min-width: 0; margin: 0 !important; padding: 9px 12px !important; border: solid #cedece !important; border-width: 0 1px 0 0 !important; border-radius: 0 !important; background: none !important; text-align: center; }
${R} > .bars2 { display: contents; } ${R} > .bars2 > div { display: grid; grid-template: "l" "b" "t" / 1fr; justify-content: stretch; justify-items: center; align-content: start; } ${R} > .bars2 > div:last-child { border-right: 0 !important; }
${R} span { color: #1a3726 !important; font: 12px/1.3 Arial, Helvetica, sans-serif !important; letter-spacing: 0 !important; text-transform: none !important; white-space: nowrap; } ${R} b, ${R} div:first-child b { color: #900 !important; font: bold 15px/1.2 Arial, Helvetica, sans-serif !important; white-space: nowrap; } ${R} b small { font: inherit !important; color: inherit !important; }
${R} > .bars2 span { grid-area: l; } ${R} > .bars2 b { grid-area: b; } ${R} > .bars2 i.tpbar { grid-area: t; width: 100%; min-width: 96px; height: 7px; margin: 0; }
@media (max-width: 760px) { ${V} h1 { grid-area: 1 / 1; padding: 14px 8px 14px 16px; font-size: 20px !important; } ${V} > .sbx-sck { position: static !important; margin: 0 10px 0 0 !important; } ${V} > .sbx-sck.k :is(u, s) { width: 12px !important; height: 12px !important; } ${V} > .sbx-sck.k .g, ${V} > .sbx-sck.k .g s { height: 4px !important; } ${V} > .crest { width: 48px !important; height: 48px !important; } ${V} > .sbx-sh-kit { grid-area: 1 / 4; margin-right: 12px; } ${V} > .sbx-sh-kit i { width: 44px; height: 44px; } .sbx-sh-kit svg { width: 32px; height: 32px; }
 ${V} > .acts { padding: 8px 12px; } ${V} > .acts .btn { min-height: 40px !important; padding: 11px 13px !important; } ${V} .meta { justify-content: flex-start; padding: 8px 16px !important; }
 ${R} { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); } ${R} > div:not(.bars2) { grid-column: span 2; border-width: 0 1px 1px 0 !important; } ${R} > div:nth-child(3n):not(.bars2) { border-right: 0 !important; } ${R} > .bars2 > div { grid-column: span 3; } }
@media (max-width: 560px) { ${V} > .sbx-sh-kit { display: none; } }`;
  const ball = (t, d, c) => '<i title="' + t + '"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + d + '" fill="' + c + '" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg></i>';
  const hue = (e, k) => { const v = (e && e.style.getPropertyValue(k).trim()) || ""; return /^#[0-9a-f]{3,8}$/i.test(v) ? v : "#fff"; };
  const land = (t) => { if (/^[A-Z]{2}$/.test(t)) try { return new Intl.DisplayNames(["en"], { type: "region" }).of(t) || t; } catch (_) {} return t; };   // SmallBall shows only the letters until it has read its country list
  function draw() {
    const top = /^#\/club\/\d+/.test(location.hash) && document.querySelector("#view .clubtop"), go = top && on(), vin = document.documentElement.classList.contains("sbx-vin");
    const was = document.querySelector("#view .clubtop.sbx-sh"); if (was && !go) was.classList.remove("sbx-sh");
    const rec = document.querySelector("#view .rec"), bars = document.querySelector("#view .bars2");
    if (!go || !vin) { if (rec?.classList.contains("sbx-shr")) { rec.classList.remove("sbx-shr"); if (bars?.parentNode === rec) rec.after(bars); } if (go) { css(); top.classList.add("sbx-sh"); } return; }
    css(); if (!top.classList.contains("sbx-sh")) top.classList.add("sbx-sh");
    if (!top.querySelector(":scope > .sbx-sh-kit")) {
      const k = top.querySelector(".meta .cnum i") || top.querySelector(":scope > .crest"), el = document.createElement("span"); el.className = "sbx-sh-kit";
      el.innerHTML = ball("Shorts", "M9 9h22l2 21-11 1-2-11-2 11-11-1z", hue(k, "--b")) + ball("Shirt", "M14 8l-9 5 3 8 4-2v14h16V19l4 2 3-8-9-5c-2 4-10 4-12 0z", hue(k, "--a")); top.append(el);
    }
    const f = top.querySelector("h1 img.flag"), m = top.querySelector(".meta");
    if (f && m && !m.querySelector(".sbx-sh-land")) { const s = document.createElement("span"), b = document.createElement("b"), i = f.cloneNode(); i.className = ""; b.textContent = land(f.title); s.className = "sbx-sh-land"; s.append(i, b); m.append(s); }
    if (rec) { rec.classList.add("sbx-shr"); if (top.nextElementSibling !== rec) top.after(rec); if (bars && bars.parentNode !== rec) rec.append(bars); }
  }
  function css() { if (!document.getElementById("sbx-sochead-css")) { const s = document.createElement("style"); s.id = "sbx-sochead-css"; s.textContent = CSS; document.head.append(s); } }
  // SmallBall writes #view anew each time, so the box is right before you see it
  const go = () => { const v = document.getElementById("view"); if (v) new MutationObserver(draw).observe(v, { childList: true }); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); addEventListener("hashchange", draw); draw(); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go();
})();

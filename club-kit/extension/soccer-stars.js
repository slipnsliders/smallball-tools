// ⭐ Star decimals and tier colors on the soccer pages, the same as baseball's (Benton, Jan 1 2027: "Start porting over star decimals and color coding to
// soccer"). Every row of SmallBall's stars becomes one chip: star in front, tier color, and for YOUR OWN clubs and men the small .0 to .9 inside the rating.
// Soccer shows other owners' skills as whole stars only, so their chips stay whole: this file never works out more than SmallBall shows.
// In the 2005 look, club pages and the Stars columns wear the 2005 star stack with its number under it, as in baseball (Benton, Jan 1: "2005 star stacks too",
// "with decimals"). A star beside a name stays a chip. Chips there instead: press the stack (sbx-soc-stack = "0").
// The look follows the baseball picks (sbx-starstyle, sbx-starcolor). Off: sbx-features socstars = false.
// For the other soccer files: <span class="stars" aria-label="4 stars" data-savg="36.7"> becomes a chip (data-savg optional); data-sskill="54" colors a skill.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window) return;
  const get = (k) => { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } }, J = (k) => { try { return JSON.parse(get(k) || "{}") || {}; } catch (_) { return {}; } };
  const feat = () => J("sbx-features").socstars !== false && !(J("sbx-sport").off || []).includes("socstars");
  // the same tables as kit.js: TIER_COLORS, SCLR_HEAT, the four looks
  const TIER = ["#6b7280", "#a16207", "#cbd5e1", "#a3e635", "#16a34a", "#06b6d4", "#2563eb", "#8b5cf6", "#ec4899", "#dc2626", "#facc15"], HEAT = ["#64748b", "#1d4ed8", "#2563eb", "#0891b2", "#0d9488", "#16a34a", "#65a30d", "#ca8a04", "#ea580c", "#dc2626", "#be123c"];
  const FLIP = { dcc: "dec", dec: "dcc", sic: "simple", simple: "sic" }, look = () => (FLIP[get("sbx-starstyle")] ? get("sbx-starstyle") : "dcc"), paint = () => { const v = get("sbx-starcolor"); return v === "level" ? "gold" : /^(gold|heat|mono)$/.test(v) ? v : "tier"; };
  const color = (t, c = paint()) => { t = Math.max(1, Math.min(10, t | 0)); return c === "gold" ? "#e0a100" : c === "heat" ? HEAT[t] : c === "mono" ? "#64748b" : TIER[t]; };
  const CSS = `.sbx-sck-h{display:none!important}
.sbx-sck{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;font:900 13px/1.25 system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums;letter-spacing:0;vertical-align:middle;cursor:pointer;color:color-mix(in srgb,var(--c) 62%,#000)!important}
.sbx-sck.c{width:4.4em;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--c) 30%,#fff);border:1.5px solid color-mix(in srgb,var(--c) 85%,#000)}.sbx-sck.c.n{width:3.4em}.sbx-sck small{font-size:.72em;font-weight:900;color:inherit!important;opacity:.85}.clubtop .sbx-sck{font-size:16px}
html[data-theme="dark"] .sbx-sck{color:color-mix(in srgb,var(--c) 70%,#fff)!important}html[data-theme="dark"] .sbx-sck.c{background:color-mix(in srgb,var(--c) 28%,#0b1020);border-color:var(--c)}
html body .sbx-ssk.sbx-ssk,html body main.wrap table.t tbody tr td.sbx-ssk,html body main.wrap table.t tbody tr td.sbx-ssk b{color:color-mix(in srgb,var(--c) var(--p,62%),#000)!important;font-weight:800!important}html[data-theme="dark"] body .sbx-ssk.sbx-ssk,html[data-theme="dark"] body main.wrap table.t tbody tr td.sbx-ssk,html[data-theme="dark"] body main.wrap table.t tbody tr td.sbx-ssk b{color:color-mix(in srgb,var(--c) 75%,#fff)!important}
.sbx-sck.k{flex-direction:column;flex:none;width:auto;line-height:1;cursor:pointer}.sbx-sck.k i{display:flex}.sbx-sck.k :is(u,s){width:8px;height:8px}.sbx-sck.k .g,.sbx-sck.k .g s{height:3px}.sbx-sck.k u{background:color-mix(in srgb,var(--c) var(--p,80%),#111);clip-path:polygon(50% 0,63% 36%,100% 36%,70% 58%,81% 96%,50% 73%,19% 96%,30% 58%,0 36%,37% 36%)}.sbx-sck.k small{margin-top:2px;color:#111!important;opacity:1;font:bold 12px/1 Arial,Helvetica,sans-serif}
.clubtop .sbx-sck.k{margin:0 12px}.clubtop .sbx-sck.k :is(u,s){width:13px;height:13px}.clubtop .sbx-sck.k .g,.clubtop .sbx-sck.k .g s{height:4px}.clubtop .sbx-sck.k small{margin-top:4px;font-size:15px}
@media (max-width:640px){.clubtop{position:relative}.clubtop .sbx-sck.k{position:absolute;right:8px;top:14px;margin:0}.clubtop .sbx-sck.k :is(u,s){width:16px;height:16px}}
#sbx-sckip{position:fixed;z-index:2147483600;box-sizing:border-box;max-width:min(340px,calc(100vw - 16px));background:#111827;color:#f3f4f6;border:1px solid #374151;border-radius:12px;padding:10px 12px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);text-align:left}#sbx-sckip p{margin:0 0 6px;color:inherit;font:inherit}#sbx-sckip b{color:#fde68a}#sbx-sckip button{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:4px;padding:9px 10px;border-radius:9px;background:#facc15;color:#1b1300;font:800 13px system-ui,sans-serif;text-align:center}#sbx-sckip button:focus-visible{outline:3px solid #fff}`;

  // ── the averages behind your own clubs' stars ── a club's stars = the starting eleven's average outfield skill, one star for every 10, rounded up
  const OUTF = ["runPower", "kickPower", "aim", "dribble", "drive", "intercept", "reaction"], AVG = {}, asked = {}; let own = null, ownAt = 0, busy = 0;
  const api = async (p) => { const r = await fetch(location.origin + "/soccer/api" + p, { credentials: "same-origin", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
  const mine = (id) => {
    const o = [...document.querySelectorAll("#pickclub option")].map((x) => x.value).filter((x) => /^\d+$/.test(x)); if (o.length) own = new Set(o);
    if (!own && Date.now() - ownAt > 6e4) { ownAt = Date.now(); api("/me").then((v) => { own = new Set((v.clubs || []).map((c) => String(c.club_id))); run(); }).catch(() => {}); }
    return !!own && own.has(String(id));
  };
  function club(id, t) {   // null until known, and for everyone else's club
    if (!id || !mine(id)) return null;
    if (!document.hidden && busy < 2 && Date.now() - (asked[id] || 0) > 6e5) {   // only your own, one read in 10 minutes each
      asked[id] = Date.now(); busy++;
      api("/clubs/" + id).then((v) => { const m = (v.men || []).slice(0, 11); if (m.length === 11) AVG[id] = m.reduce((a, x) => a + OUTF.reduce((b, k) => b + Number(x.skill[k]), 0) / 7, 0) / 11; }).catch(() => {}).finally(() => { busy--; run(); });
    }
    return AVG[id] ?? null;
  }
  const split = (v, t) => { v = Number(v); if (!(v > 0)) return null; const k = Math.max(1, Math.min(10, Math.ceil(v / 10))); return t && k !== t ? null : Math.max(0, Math.min(9, Math.floor(v - (k - 1) * 10 + 1e-9))); };   // .0 to .9 inside the rating; nothing when it disagrees with SmallBall's own stars
  const STACK = ["", "1", "11", "111", "101/000/101", "101/010/101", "111/000/111", "111/010/111", "111/101/111", "111/111/111", "111/1111/111"];
  const vin = () => document.documentElement.classList.contains("sbx-vin"), spot = (e) => vin() && (!!e.closest(".clubtop") || (e.parentElement.matches("#view td") && !e.closest("tr").querySelector("td.sprc") && e.parentElement.firstElementChild === e)), stacks = () => { const v = get("sbx-soc-stack"), y = get("sbx-starstyle"); return v ? v !== "0" : !y || y === "stk"; }   /* the 2005 look starts on stacks; a style you picked yourself stays (Benton, Jan 2: "Star stacks default for 2005 look") */;
  function fill(el, t, v, what, stack) {
    const s = look(), d = /^d/.test(s) ? split(v, t) : null, key = [t, d, s, paint(), what, stack].join("|"); if (el.dataset.k === key) return;
    el.dataset.k = key; el.className = "sbx-sck" + (/^(dcc|sic)$/.test(s) ? " c" : "") + (/^d/.test(s) ? "" : " n"); el.style.setProperty("--c", color(t)); el.dataset.t = t; el.dataset.w = what; if (v != null && split(v, t) != null) el.dataset.v = (+v).toFixed(1); else delete el.dataset.v;
    const say = t + (d == null ? "" : "." + d) + " stars"; el.setAttribute("aria-label", say); el.title = say + ". Click for how it works"; el.dataset.s = stack || "";
    if (stack === "k") { el.className = "sbx-sck k"; el.style.setProperty("--p", t === 2 || t === 3 ? "58%" : "80%"); el.innerHTML = STACK[t].split("/").map((x) => (x === "000" ? '<i class="g">' : "<i>") + [...x].map((y) => (y === "1" ? "<u></u>" : "<s></s>")).join("") + "</i>").join("") + "<small>" + t + (d == null ? "" : "." + d) + "</small>"; }
    else el.innerHTML = "★" + t + (d == null ? "" : "<small>." + d + "</small>");
  }
  const nums = (r, at, ks) => ks.map((k) => at[k] == null ? NaN : parseInt(r.cells[at[k]]?.textContent, 10)), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const SKN = [["RUN", "Running"], ["KIK", "Kicking"], ["AIM", "Aiming"], ["DRB", "Dribbling"], ["DRV", "Driving"], ["INT", "Intercepting"], ["REA", "Reaction"], ["JMP", "Jumping"], ["CAT", "Catching"]];
  const heads = (t) => { const at = {}; [...(t.tHead?.rows[0]?.cells || [])].forEach((h, i) => { const n = SKN.find((x) => h.title === x[1]); if (n) at[n[0]] = i; }); return Object.keys(at).length === 9 ? at : null; };
  const skill = (e, n, whole) => { const v = whole ? n : Math.max(1, Math.floor(n / 10)), c = color(v); if (e.style.getPropertyValue("--c") !== c || !e.classList.contains("sbx-ssk")) { e.style.setProperty("--c", c); e.style.setProperty("--p", v === 2 || v === 3 ? "50%" : "62%"); e.classList.add("sbx-ssk"); } };

  function whose(e) {   // the club or man a row of stars belongs to: [average or null, what]
    if (e.dataset.savg) return [+e.dataset.savg, "rating"];
    const h = location.hash, top = e.closest(".clubtop");
    if (top && /^#\/man\//.test(h)) {   // his own numbers are on his page when he is yours
      const t = document.querySelector("#view table.t"), at = t && heads(t), r = t?.tBodies[0]?.rows[0]; if (!at || !r || /★/.test(r.textContent)) return [null, "man"];
      const gk = [...top.querySelectorAll(".meta span")].some((x) => x.textContent.trim() === "GK"), m = mean(nums(r, at, gk ? ["JMP", "CAT"] : SKN.slice(0, 7).map((x) => x[0]))); return [m > 0 ? m + .5 : null, "man"];
    }
    if (top) return [club((h.match(/^#\/club\/(\d+)/) || [])[1] || top.querySelector(".cnum")?.textContent.replace(/\D/g, "")), "club"];
    const row = e.closest("tr"); if (row?.querySelector("td.sprc")) return [null, "man"];
    const a = e.closest('a[href^="#/club/"]') || (row || e.closest(".opp,.onm,.slg-cl,a[data-tr]") || e.parentElement)?.querySelector('a[href^="#/club/"]'), id = a?.getAttribute("href").match(/\d+/)?.[0] || e.closest("[data-tr]")?.dataset.tr || (/^For /.test(e.parentElement?.textContent.trim() || "") ? document.getElementById("pickclub")?.value : "");
    return [club(id), "club"];
  }
  function run() {
    if (!feat()) return off();
    if (!document.getElementById("sbx-sck-css")) { const s = document.createElement("style"); s.id = "sbx-sck-css"; s.textContent = CSS; (document.head || document.documentElement).append(s); }
    for (const e of document.querySelectorAll("span.stars,.slg-st,.tq-st")) {
      const t = parseInt(e.matches(".stars") ? e.getAttribute("aria-label") : e.textContent, 10); if (!(t > 0 && t <= 10)) continue;
      // on a 2005 club page the stack stands in the title row, left of the buttons, where the old page had it
      const at = spot(e), stack = at ? (stacks() ? "k" : "c") : "", top = stack === "k" && e.closest(".clubtop"), side = top && e.closest(".clubtop > div"), host = side || e; let c = host.nextElementSibling;
      if (!c?.classList.contains("sbx-sck")) { for (const x of e.closest(".clubtop")?.querySelectorAll(".sbx-sck") || []) x.remove(); c = document.createElement("span"); c.setAttribute("role", "button"); host.after(c); }
      if (!e.classList.contains("sbx-sck-h")) e.classList.add("sbx-sck-h"); const [v, what] = whose(e); fill(c, t, v, what, stack);
    }
    for (const t of document.querySelectorAll("#view table.t")) {
      const at = heads(t); if (!at) continue; const av = [...t.tHead.rows[0].cells].findIndex((h) => h.textContent.trim() === "Avg");
      for (const r of t.tBodies[0]?.rows || []) {
        for (const i of Object.values(at)) { const d = r.cells[i], n = parseInt(d?.textContent, 10); if (n >= 0) skill(d, n, /★/.test(d.textContent)); }
        const d = av >= 0 ? r.cells[av] : null; if (d && !d.querySelector(".sbx-sck")) { const n = parseInt(d.textContent, 10); if (n > 0) { d.dataset.v = n; d.textContent = ""; d.append(document.createElement("span")); } }
        if (d?.dataset.v > 0) { const v = +d.dataset.v + .5; fill(d.firstElementChild, Math.min(10, Math.ceil(v / 10)), v, "man"); }   // SmallBall rounds his average down, so 41 is somewhere in 41.0 to 41.9
      }
    }
    for (const e of document.querySelectorAll("[data-sskill]")) if (+e.dataset.sskill >= 0) skill(e, +e.dataset.sskill);
  }
  function off() {
    if (!document.getElementById("sbx-sck-css")) return; document.getElementById("sbx-sck-css").remove(); shut();
    for (const c of document.querySelectorAll(".sbx-sck")) { const d = c.parentElement; if (d.matches("td") && d.dataset.v && !c.previousElementSibling) d.textContent = d.dataset.v; else c.remove(); }
    for (const e of document.querySelectorAll(".sbx-sck-h")) e.classList.remove("sbx-sck-h"); for (const e of document.querySelectorAll(".sbx-ssk")) { e.classList.remove("sbx-ssk"); e.style.removeProperty("--c"); }
  }

  // ── press a chip: what the number means, and the same chips on/off switch as baseball ──
  const shut = () => document.getElementById("sbx-sckip")?.remove();
  function tell(c) {
    const t = +c.dataset.t, lo = (t - 1) * 10, v = c.dataset.v, man = c.dataset.w === "man", d = v && split(v, t);
    const d0 = document.createElement("div"); d0.id = "sbx-sckip"; d0.setAttribute("role", "dialog"); d0.setAttribute("aria-label", "How the stars work");
    d0.innerHTML = "<p><b>" + t + "★ " + (man ? "man" : "club") + "</b></p><p>" + (man ? "His stars are his average skill" : "A club’s stars are the starting eleven’s average skill, without Jumping and Catching") + ": one star for every 10, rounded up. " + t + "★ is " + (t === 1 ? "up to 10" : "over " + lo + ", up to " + t * 10) + ".</p>" +
      (v ? "<p>The small number shows the place <b>inside</b> " + t + "★. This one is <b>★" + t + "." + d + "</b>" + (t < 10 ? ": about " + Math.max(1, 10 - d) + " more points of average skill make " + (t + 1) + "★" : "") + ".</p>" : "<p>SmallBall shows whole stars only for other owners. Your own clubs get the small number too.</p>") + '<button type="button">' + (c.dataset.s === "k" ? "⇄ Show a chip here instead" : c.dataset.s === "c" ? "⇄ Show the 2005 star stack here" : /^(dcc|sic)$/.test(look()) ? "⇄ Try it without chips" : "⇄ Try it with chips") + "</button>";
    document.body.append(d0); const r = c.getBoundingClientRect(), w = d0.offsetWidth, h = d0.offsetHeight; d0.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - w - 8))) + "px"; d0.style.top = Math.round(r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6) + "px"; d0._c = c;
    d0.querySelector("button").onclick = () => { try { if (c.dataset.s) localStorage.setItem("sbx-soc-stack", c.dataset.s === "k" ? "0" : "1"); else localStorage.setItem("sbx-starstyle", FLIP[look()]); } catch (_) {} shut(); run(); };
  }
  document.addEventListener("click", (e) => { const c = e.target.closest?.(".sbx-sck"), o = document.getElementById("sbx-sckip"); if (!c) { if (o && !o.contains(e.target)) shut(); return; } if (c.closest(".sst")) return; e.preventDefault(); e.stopPropagation(); shut(); if (o?._c !== c) tell(c); }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); }); addEventListener("scroll", shut, { passive: true, capture: true }); addEventListener("hashchange", shut);
  const go = () => { new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); run(); setInterval(() => { if (!document.hidden) run(); }, 2000); };
  if (document.body) go(); else addEventListener("DOMContentLoaded", go);
})();

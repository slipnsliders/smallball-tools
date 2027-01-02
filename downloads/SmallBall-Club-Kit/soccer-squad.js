// ⚽ Skills / Stats / All on the soccer team page's squad table, like baseball's (Benton, Jan 1 2027: "Soccer Team PAge over view needs a toggle
// between skills and stats mode"). It only hides columns SmallBall already put there: numbers on your own clubs, stars on anyone else's.
// Each club opens on Skills; your pick sticks while you stay on that club. Off: the kit's settings, or sbx-features socsquad = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window) return;
  const J = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (_) { return {}; } };
  const feat = () => J("sbx-features").socsquad !== false && !(J("sbx-sport").off || []).includes("socsquad");
  const CSS = `#sbx-ssq{display:inline-flex;margin-left:12px;vertical-align:middle;border:1px solid #446041;border-radius:999px;overflow:hidden;background:#fff}
#sbx-ssq button{all:unset;box-sizing:border-box;cursor:pointer;min-height:30px;padding:6px 15px;font:700 13px/18px Arial,Helvetica,sans-serif;letter-spacing:0;text-transform:none;color:#33492f}
#sbx-ssq button+button{border-left:1px solid #446041}#sbx-ssq button:hover{background:#e2ece4}#sbx-ssq button[aria-pressed="true"]{background:#446041;color:#fff}#sbx-ssq button:focus-visible{box-shadow:inset 0 0 0 3px #f5b301}
.sbx-ssq-skills [data-ssq="stat"],.sbx-ssq-stats [data-ssq="skill"]{display:none!important}
@media (max-width:640px){#sbx-ssq{display:flex;margin:10px 0 2px}#sbx-ssq button{flex:1;min-height:44px;padding:13px 8px;text-align:center;font-size:14px}.sbx-ssq-stats :is(th,td){padding-left:3px!important;padding-right:3px!important;font-size:12px!important;letter-spacing:0!important}.sbx-ssq-stats td.sprc{padding:0!important;width:30px;max-width:30px}.sbx-ssq-stats td.sprc .spr{margin-left:-13px!important}.sbx-ssq-stats th:first-child{width:30px}.sbx-ssq-stats td:nth-child(2){max-width:96px;overflow:hidden;text-overflow:ellipsis}}`;
  let view = "skills", club = "";
  const table = () => { const th = document.querySelector("#view table.t thead th.st"), t = th?.closest("table"); return t && t.querySelector('th[title="Running"]') ? t : null; };
  const clean = () => { document.getElementById("sbx-ssq")?.remove(); for (const t of document.querySelectorAll(".sbx-ssq-skills,.sbx-ssq-stats")) t.classList.remove("sbx-ssq-skills", "sbx-ssq-stats"); };
  function draw() {
    const id = (location.hash.match(/^#\/club\/(\d+)/) || [])[1] || "", t = feat() && id ? table() : null;
    if (!t) return clean();
    if (id !== club) { club = id; view = "skills"; }
    const h = (t.closest(".scroll") || t).previousElementSibling; if (h?.tagName !== "H2") return clean();
    // his picture, name and place always show. SmallBall marks the stats itself (class st); what is left is skills
    const hd = [...t.tHead.rows[0].cells], at = hd.findIndex((x) => /^Place/.test(x.textContent.trim())); if (at < 0) return clean();
    const kind = hd.map((x, i) => i <= at ? "" : x.classList.contains("st") ? "stat" : "skill");
    for (const r of t.rows) if (r.cells.length === kind.length && r.dataset.ssq !== "1") { [...r.cells].forEach((c, i) => { if (kind[i]) c.dataset.ssq = kind[i]; }); r.dataset.ssq = "1"; }
    for (const v of ["skills", "stats"]) t.classList.toggle("sbx-ssq-" + v, view === v);
    if (!document.getElementById("sbx-ssq-css")) { const s = document.createElement("style"); s.id = "sbx-ssq-css"; s.textContent = CSS; document.head.append(s); }
    let el = document.getElementById("sbx-ssq");
    if (!el || el.parentNode !== h) {
      el?.remove(); el = document.createElement("span"); el.id = "sbx-ssq"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "What the squad table shows");
      for (const [v, n] of [["skills", "Skills"], ["stats", "Stats"], ["all", "All"]]) { const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.textContent = n; b.onclick = (e) => { e.stopPropagation(); view = v; draw(); }; el.append(b); }
      h.append(el);
    }
    for (const b of el.children) { const p = String(b.dataset.v === view); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); }
  }
  // the page writes itself anew into #view, so the columns are sorted out before you see them
  const go = () => { const v = document.getElementById("view"); if (v) new MutationObserver(draw).observe(v, { childList: true }); draw(); addEventListener("hashchange", draw); setInterval(() => { if (!document.hidden) draw(); }, 1000); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go();
})();

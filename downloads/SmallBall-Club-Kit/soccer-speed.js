// ⏩ Soccer trainer speed: 1×, 2×, 3× (Benton, Jan 1 2027: "Speed options desperately needed in trainer").
// Each time the page moves its practice field one step, this moves it two or three. Reps, TP and what gets sent to SmallBall stay the page's
// own: it still allows a man about one rep a second, which is why there is nothing above 3×. Nothing here sends or reads your club.
// SmallBall's Fast Forward (Deluxe Trainer) counts reps at half, so the two never run together: picking one turns the other off.
// If SmallBall turns a training save down, the speed goes back to 1× by itself and says so.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocSpeed) return;
  window.__sbxSocSpeed = true;
  const KEY = "sbx-soc-speed", MAX = 3, $ = (id) => document.getElementById(id);
  let X = 1, why = "";
  try { const n = +localStorage.getItem(KEY); if (n >= 1 && n <= MAX) X = Math.floor(n); } catch (_) {}
  const wanted = () => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socspeed !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socspeed"); } catch (_) { return true; } };
  const ffOn = () => { const f = $("ff"); return !!f && f.getAttribute("aria-pressed") === "true"; };

  function set(n, note) {
    X = n; why = note || "";
    try { localStorage.setItem(KEY, String(n)); } catch (_) {}
    if (n > 1 && ffOn()) $("ff").click();
    draw();
  }

  // the page's own field, one per club and trainer: its step() runs X times
  const done = new WeakSet();
  function hook() {
    let f; try { f = window.trainer?.field; } catch (_) { return; }
    if (!f || typeof f.step !== "function" || done.has(f)) return;
    const step = f.step;
    f.step = function (ms) { let r = step.call(this, ms); if (X > 1 && wanted() && !ffOn()) for (let i = 1; i < X; i++) r = step.call(this, ms); return r; };
    done.add(f);
  }

  const CSS = `#sbx-socspd{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 8px;font:700 14px/1.2 Barlow,system-ui,sans-serif}
#sbx-socspd button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:52px;height:34px;padding:0 10px;border-radius:8px;border:1px solid #2a3c66;background:#13254a;color:#f4ebd9;font:700 15px/1 Barlow,system-ui,sans-serif;cursor:pointer;text-shadow:none}
#sbx-socspd button:hover{background:#2a3c66}
#sbx-socspd button:focus-visible{outline:3px solid #f5b301;outline-offset:2px}
#sbx-socspd button[aria-pressed="true"]{background:#f5b301;color:#111;border-color:#f5b301}
#sbx-socspd.dt{margin:0 0 0 12px;flex-wrap:nowrap}
#sbx-socspd.dt .n{max-width:200px;color:#fff;font-size:12px}
#sbx-socspd.dt .l{display:none}
@media (pointer:coarse){#sbx-socspd button{height:42px}}
#sbx-socspd.dt.low{margin:0;flex:1 0 100%;justify-content:center;color:#fff}#sbx-socspd.dt.low .l{display:inline}`;
  function draw() {
    // Standard Trainer: a thin row above the scoreboard, in view without scrolling. Deluxe Trainer: in its top bar, by Fast Forward. Never on the field.
    const head = document.querySelector("#training .dthead"), dl = head?.querySelector(".dl"), yard0 = document.querySelector("#training .yard"), yard = yard0?.closest(".yardrow") || yard0, dt = !!head && !!$("training")?.classList.contains("dtx"), old = $("sbx-socspd");
    if (!dl || !yard || !wanted()) { old?.remove(); return; }
    let el = old;
    if (!el) {
      if (!$("sbx-socspd-css")) { const s = document.createElement("style"); s.id = "sbx-socspd-css"; s.textContent = CSS; document.head.append(s); }
      el = document.createElement("span"); el.id = "sbx-socspd"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "Trainer speed");
      const l = document.createElement("span"); l.className = "l"; l.textContent = "Speed"; el.append(l);
      for (let n = 1; n <= MAX; n++) {
        const b = document.createElement("button"); b.type = "button"; b.dataset.x = n; b.textContent = n + "×";
        b.title = n === 1 ? "Normal speed" : n + "× speed: the same TP and the same gains for each rep, just sooner";
        b.onclick = () => set(n); el.append(b);
      }
      const t = document.createElement("span"); t.className = "n"; t.setAttribute("role", "status"); el.append(t);
    }
    if (el.classList.contains("dt") !== dt) el.classList.toggle("dt", dt);
    const row = document.querySelector("#training .dtrow"), low = dt && row && innerWidth < 1100;   // phones and iPads: the top bar is full, so the row of buttons under the field
    if (el.classList.contains("low") !== !!low) el.classList.toggle("low", !!low);
    if (low) { if (row.firstElementChild !== el) row.prepend(el); } else if (dt) { if (el.parentElement !== dl) dl.append(el); } else if (el.nextElementSibling !== yard) yard.before(el);
    const now = ffOn() ? 0 : X;
    for (const b of el.querySelectorAll("button")) { const v = String(+b.dataset.x === now); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); }
    const t = el.lastElementChild; if (t.textContent !== why) t.textContent = why;
  }

  // did SmallBall take the training? (the browser's own list of finished requests; the page itself says nothing when one fails)
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (X > 1 && /\/soccer\/api\/clubs\/\d+\/train$/.test(e.name) && e.responseStatus >= 400)
        set(1, "SmallBall turned down a training save, so the speed is back to 1×.");
    }).observe({ type: "resource" });
  } catch (_) {}

  window.__sbxSocSpeed = { get now() { return ffOn() ? 2 : wanted() ? X : 1; } };
  hook(); draw();
  setInterval(() => { if (!document.hidden) { hook(); draw(); } }, 500);
})();

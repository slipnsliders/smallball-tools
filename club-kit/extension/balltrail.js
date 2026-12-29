// SmallBall Club Kit: ☄️ Ball trail (Benton, Dec 29: "Maybe we Offer a faint ball trail on actual games", "One or two notch down from
// medium", "On to start with nudge to turn off"). A thin, see-through white line behind a batted ball. It ends when a fielder has the ball
// or it clears the wall, and each bit of it fades in a second and a half. Pitches and throws have none.
//
// The line never lies over a man (Benton's rule: nothing the kit adds covers players): it is wiped out around every man on the field, so it
// looks like it passes behind them. It moves with 🎥 Follow the ball (window.__sbxCam) and takes no presses.
// No spoilers: only where the ball has already been on YOUR screen. Skipping ahead or catching up to live starts clean.
//
// Runs in the page (MAIN world) on /training?watch=<id> only, never in a frame and never On Air. It only paints while there's a trail.
// Switch: kit.js puts data-sbx-btrail="1" on <html> while ⚙ "btrail" is on. The first trail tells kit.js with the event sbx-btrail,
// so its one-time line can come up right after.
(() => {
  if (window.top !== window || window.__sbxBt) return; window.__sbxBt = { n: () => 0 };
  const Q = new URLSearchParams(location.search);
  if (!/^\d+$/.test(Q.get("watch") || "") || ["embed", "stream", "sbch", "sbxrecap", "sbxrecapf", "sbxrecapq", "sbxrecapv", "sbxcu"].some((k) => Q.has(k))) return;
  const de = () => document.documentElement, num = (v) => Number(v) || 0;
  const onAir = () => { try { if (sessionStorage.getItem("sbx-onair-tab") === "1") return true; } catch (_) {} return de().classList.contains("sbx-onair"); };
  const allowed = () => de().dataset.sbxBtrail === "1" && !onAir();
  const W = 1160, H = 730, JUMP = 6000;   // the field in SmallBall's units; JUMP = more game time than this between two frames is a skip
  const FAINT = 0.3, THICK = 2.5, LIFE = 1.5;   // Benton's pick, halfway between one and two notches under "medium"

  // has the ball crossed the top of the fence? (the same sum as fireworks.js, but well past it: a ball that bounces off the wall touches the line and comes back)
  function past(e, b) {
    if (b.y <= 0) return false;
    for (const s of e.park.top.segs) { const dx = s.x1 - s.x0, dy = s.y1 - s.y0, D = b.x * dy - b.y * dx; if (!D) continue; const t = (s.x0 * dy - s.y0 * dx) / D, u = Math.abs(dx) > Math.abs(dy) ? (b.x * t - s.x0) / dx : (b.y * t - s.y0) / dy; if (t > 0 && t <= 0.97 && u >= 0 && u <= 1) return true; }
    return false;
  }

  let box = null, cv = null, g = null, P = [], tip = null, hit = null, done = true, eng = null, clk = null, pl = 0, S = 1, told = false;
  function mount() {
    const st = document.getElementById("stage"), wrap = st && st.closest(".stage-wrap"); if (!wrap) return false;
    if (!box) { box = document.createElement("div"); box.id = "sbx-btrail"; box.setAttribute("aria-hidden", "true"); box.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none"; cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;max-width:none;pointer-events:none;background:none;border:0"; box.appendChild(cv); g = cv.getContext("2d"); }
    if (box.parentNode !== wrap) { st.after(box); pl = 0; } return true;
  }
  function place() {   // exactly over SmallBall's picture, also where the kit makes it bigger (phones, full screen)
    const st = document.getElementById("stage"), wrap = st && st.closest(".stage-wrap"); if (!wrap) return;
    const w = wrap.getBoundingClientRect(), q = Element.prototype.getBoundingClientRect.call(st), k = w.width / (wrap.offsetWidth || w.width) || 1;
    Object.assign(cv.style, { left: (q.left - w.left) / k - wrap.clientLeft + "px", top: (q.top - w.top) / k - wrap.clientTop + "px", width: q.width / k + "px", height: q.height / k + "px" });
    S = Math.max(0.5, Math.min(2, q.width * (window.devicePixelRatio || 1) / W)); const cw = Math.round(W * S), ch = Math.round(H * S); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  }
  const clear = () => { P = []; tip = null; if (box) { box.remove(); } };
  function men(e) { const L = new Set(e.defence()); for (const m of e.running.keys()) L.add(m); if (e.hitter) L.add(e.hitter); return L; }
  function draw(e, v, now) {
    const cam = window.__sbxCam, z = cam ? cam.s : 1, o = cam ? cam.at({ x: 0, y: 0 }) : { x: 0, y: 0 };
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(z * S, 0, 0, z * S, o.x * S, o.y * S); g.lineCap = "butt";
    const L = tip ? [...P, tip] : P;
    for (let i = 1; i < L.length; i++) {
      const k = 1 - (now - L[i].t) / 1000 / LIFE; if (k <= 0) continue; const a = FAINT * Math.min(1, k * 1.25), w = THICK * (0.5 + 0.5 * k);
      for (const [c, t, m] of [["#0b1220", w + 1.6, 0.35], ["#ffffff", w, 1]]) { g.globalAlpha = a * m; g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.moveTo(L[i - 1].x, L[i - 1].y); g.lineTo(L[i].x, L[i].y); g.stroke(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "destination-out";
    for (const m of men(e)) { const q = e.personView(m), p = v.project(q.x, q.y, 0); g.beginPath(); g.ellipse(p.x, p.y - 13, 15, 19, 0, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-over";
  }
  function frame() {
    requestAnimationFrame(frame);
    try {
      const e = window.smallball, v = window.smallballView; if (!e || !v || e.mode !== "watch" || !allowed()) { if (P.length) clear(); hit = e ? e.hit : null; done = true; return; }
      const now = performance.now(), c = num(e.clock), jump = eng !== e || clk === null || c < clk || c - clk > JUMP; eng = e; clk = c;
      if (jump) { clear(); hit = e.hit || null; done = true; return; }
      if (!e.hit) hit = null; else if (e.hit !== hit) { hit = e.hit; done = false; P = []; tip = null; }
      const b = e.ballAt;
      if (!done && hit && b) {
        if (e.phase !== "play") done = true;
        else {
          if (e.ballHeld || e.ballHolder != null || past(e, b)) done = true;
          const d = e.ballShow || { dx: 0, dy: 0 }, q = v.project(b.x + num(d.dx), b.y + num(d.dy), b.z), l = P[P.length - 1];
          tip = { x: q.x, y: q.y, t: now }; if (!l || Math.hypot(q.x - l.x, q.y - l.y) > 4) { P.push(tip); tip = null; }   // short steps would pile up where the ball rolls slowly, and the line wouldn't be faint there
        }
      }
      while (P.length && now - P[0].t > LIFE * 1000) P.shift(); if (tip && now - tip.t > LIFE * 1000) tip = null;
      if (P.length + (tip ? 1 : 0) < 2) { if (box && box.isConnected) box.remove(); return; }
      if (!mount()) return; if (now - pl > 250) { pl = now; place(); } draw(e, v, now);
      if (!told && done) { told = true; document.dispatchEvent(new CustomEvent("sbx-btrail")); }
    } catch (_) { P = []; done = true; }
  }
  window.__sbxBt = { n: () => P.length };
  // begun after SmallBall's own loop is going, so in every frame this runs after the ball and the men have moved
  (function begin() { if (window.smallball && window.smallballView) requestAnimationFrame(() => requestAnimationFrame(frame)); else setTimeout(begin, 200); })();
})();

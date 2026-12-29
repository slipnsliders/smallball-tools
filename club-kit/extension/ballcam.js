// SmallBall Club Kit: 🎥 Follow the ball (Benton, Dec 27: "Can we have ball follow mode on for Club Kit and SBSN on small balls
// actual player too?"). A button under the game. On: the whole park, and on the big moments the picture leans in and stays with the
// ball, in one smooth move with no cuts. The same idea as the Sim Cup's camera (SMOOTH in the private
// kit's closeup-cam.js), made for a game that can't be slowed or stopped: live games and replays, at the speed you picked.
// Runs in the page (MAIN world) on /training?watch=<id> only. On to start since Dec 28 where kit.js says so (<html data-sbx-bcdef="1">, see bcamDef there);
// a press is remembered in this browser (localStorage sbx-bcam "1" / "0") and always wins.
// BIG MOMENTS ONLY (Benton, Dec 28: "Go with the big moment idea to build tension … No always follow mode"): a ball hit deep, a ball in
// play with a man on second or third, a full count with two outs, and a close game late. See big() and look().
// Also his: "Not follow fouls too far? Stay zoomed out for the out field a little?" ⚙ switch "ballcam" shows or hides the button (localStorage sbx-bcam-on; "0" = hidden).
//
// How: SmallBall paints the whole park every frame with WebGL, into a "viewport" as big as the picture. This hands the graphics
// card a bigger viewport, moved so the ball is in the middle. So SmallBall's own men and park are drawn bigger and stay sharp,
// the picture keeps its place and size on the page, and nothing is laid over the field. Nothing in the game is touched.
// No spoilers: only where the ball and the men are NOW. Whether a ball is a homer is read only once it has left the park.
// The score: while it's on, kit.js shows ⚾ Baseball only's box score above the park (score, count, outs, runners), because
// SmallBall's scoreboard on the wall would hang over the men in a close picture.
// Faster than 2×: the whole park, since a picture chasing the ball at 8× is only a blur.
// 📺 On Air (private kit): the Producer Desk decides (stream.js puts data-sbx-oacam="1" on <html>), never the button.
(() => {
  // Full page storage: read what kit.js kept for this tab too, like easywatch.js (see its top). The same lines, on purpose.
  const localStorage = (() => { let L = null, K = null; try { L = window.localStorage; } catch (_) {} document.addEventListener("sbx-keep", () => { K = null; });
    const held = (k) => { if (!K) { try { K = JSON.parse(sessionStorage.getItem("sbx-keep") || "{}") || {}; } catch (_) { K = {}; } } return Object.prototype.hasOwnProperty.call(K, k) ? K[k] : null; }, gone = (k) => { if (held(k)) document.dispatchEvent(new CustomEvent("sbx-unkeep", { detail: k })); };
    return { getItem(k) { const v = L.getItem(k), x = held(k); return x && x.was === v ? x.v : v; }, removeItem(k) { L.removeItem(k); gone(k); }, setItem(k, v) { try { L.setItem(k, v); } catch (e) { if (!L.getItem("sbx-spare")) throw e; L.removeItem("sbx-spare"); L.setItem(k, v); } gone(k); } }; })();
  if (window.top !== window || window.__sbxBallCam) return; window.__sbxBallCam = 1;
  const Q = new URLSearchParams(location.search), GID = (/^\d+$/.exec(Q.get("watch") || "") || [])[0];
  if (!GID || ["embed", "stream", "sbxrecap", "sbxrecapf", "sbxrecapq", "sbxrecapv", "sbxcu"].some((k) => Q.has(k))) return;
  const ls = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const onAir = () => { try { if (sessionStorage.getItem("sbx-onair-tab") === "1") return true; } catch (_) {} return !!(document.documentElement && document.documentElement.classList.contains("sbx-onair")); };
  const shown = () => ls("sbx-bcam-on") !== "0" && !onAir();
  const want = () => { const v = ls("sbx-bcam"); return v === "1" || (v === null && ls("sbx-bcam-slow") !== "1" && document.documentElement?.dataset.sbxBcdef === "1"); };
  let ON = want(), go = false;
  const run = () => (onAir() ? document.documentElement.dataset.sbxOacam === "1" : ON && shown());

  // ---------- where to look. SmallBall's field is 1160 × 730 units; vw = how many of them fit across the picture (smaller = closer) ----------
  const FW = 1160, FH = 730, X0 = 95, X1 = 1065;   // X0 to X1: the park itself, without the strips beside it
  const PLATE = { x: 580, y: 590 }, IDLE = 560, PITCH = 460, PLAY = 540, OUT = 720, WIDE = 900, DEEP = 312, MAXRATE = 2.4;
  const cam = { x: 580, y: 365, l: Math.log(FW), vx: 0, vy: 0, vl: 0 };   // l = ln(vw), so leaning in and out feels even
  const aim = { x: 580, y: 365, l: Math.log(FW), tau: 0.8 };   // where the camera is asked to go, itself softened, so a new ball, man or phase never starts a move with a snap
  let t0 = 0, clk0 = -1, rate = 1, fast = false, H = null, Z = { s: 1, x: 0, y: 0 };
  const LAG = 0.38, SPD = 0.09, SOFT = 0.07, ROOM = 0.3, MORE = 170, FIRM = 0.55;   // how softly it follows a ball in play (seconds), and the extra room for a fast one
  const FULL = { x: 580, y: 365, vw: 0, tau: 0.55 };
  // a spring without bounce (critically damped): speeds up and slows down gently, whatever the frame rate
  const ease = (v, vel, to, tau, dt) => { const w = 2 / tau, q = w * dt, k = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q), d = v - to, tmp = (vel + w * d) * dt; return [to + (d + tmp) * k, (vel - w * tmp) * k]; };
  const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));

  // the same, but it slows down into the edge instead of stopping dead there
  const bend = (d, k) => (d > 30 * k ? d : k * Math.log(1 + Math.exp(d / k))), soft = (v, a, b) => { const k = Math.min(22, (b - a) / 8); return k < 0.5 ? clamp(v, a, b) : b - bend(b - (a + bend(v - a, k)), k); };

  // ---------- Big moments: which pitches are worth a close look. Only from what the scoreboard says now ----------
  const T = { n: 0, rest: 0, w: false, on: false, men: false };
  function big(e) {
    const c = e.bso || {}, b = (e.bases || []).filter(Boolean).length, me = e.top ? 0 : 1, down = e.score[1 - me] - e.score[me];   // down: runs behind, 0 = tied
    if (e.inning >= 9 && c.out === 2 && down >= 0 && down <= 3) return 2;                                                          // it can end here
    return (c.ball === 3 && c.strike === 2 && c.out === 2) || (e.inning >= 8 && b > 0 && down >= 0 && down <= b) ? 1 : 0;           // full count with two outs; the tying or winning run on base late
  }
  function pitch(e) {   // decided once a pitch, as the wind-up starts. After five close ones in a row the next three are wide, so they stay special
    const w = e.phase === "windup"; if (!w || T.w) { T.w = w; return; } T.w = true; const k = big(e); T.men = !!(e.bases && (e.bases[1] || e.bases[2]));
    if (T.rest > 0 && k < 2) { T.rest--; T.on = false; return; }
    T.on = k > 0; T.n = k === 1 ? T.n + 1 : 0; if (T.n >= 5) { T.n = 0; T.rest = 3; }
  }

  function look(e, V, now, f) {
    if (e.mode !== "watch" || e.gameOver || e.phase === "change" || !(Number(e.pitchCount) > 0 || e.phase === "windup" || e.phase === "flight")) { H = null; return FULL; }
    if (fast) return FULL;
    pitch(e); const far = !T.on;   // far: a pitch the camera stays out for
    const at = (x, y, z) => V.project(x, y, z || 0), man = (m) => { const v = e.personView(m), p = at(v.x, v.y, 0); return { x: p.x, y: p.y - 15 }; };
    if (e.phase === "windup" || (e.phase === "flight" && !e.hit)) { H = null; return far ? FULL : { x: PLATE.x, y: PLATE.y + 20, vw: PITCH, tau: 1.3 }; }
    if (e.phase === "play" && e.hit) {
      if (!H || H.hit !== e.hit) H = { hit: e.hit, at: now, held: 0, over: 0 };
      if (e.ballHolder != null && now - H.at > 250) H.held = H.held || now;
      const gx = e.ballAt.x, gy = e.ballAt.y, gd = Math.hypot(gx, gy), foul = !H.held && gd > 50 && Math.abs(gx) - gy > 20;   // where the ball is over the ground now, and whether that's foul ground
      if (H.go == null) H.go = !far || T.men;
      const c = Number(e.clock) || 0; if (!H.p) H.p = { c, d: gd, z: e.ballAt.z }; else if (c - H.p.c >= 96) {   // hit deep: where it comes down if it keeps going the way it is going now (SmallBall's gravity is about 222 a second, every second)
        const s = (c - H.p.c) / 1000, vd = (gd - H.p.d) / s, vz = (e.ballAt.z - H.p.z) / s; H.p = { c, d: gd, z: e.ballAt.z }; H.land = gd + vd * (vz + Math.sqrt(vz * vz + 444 * Math.max(0, e.ballAt.z))) / 222; }
      if (!H.go && !foul && !H.held && ((gd > 120 && e.ballAt.z > 25 && H.land > DEEP) || gd > 310)) H.go = true;
      if (!H.go) return FULL;
      const d = e.ballShow || { dx: 0, dy: 0 }, b = at(e.ballAt.x + d.dx, e.ballAt.y + d.dy, e.ballAt.z);
      if (!H.held && !H.over && (!e.ballLive || e.ballTime > e.hit.path.totalTime) && e.play && e.play.homer) H.over = now;
      if (H.over) { if (now - H.over < 1300) return H.wall || (H.wall = { x: b.x, y: b.y, vw: OUT, tau: 0.5 }); if (window.__sbxFw && window.__sbxFw.busy()) return FULL; return { x: 580, y: PLATE.y - 40, vw: 640, tau: 1 }; }   // the wall, then the whole park while 🎆 fireworks.js has a show up, or the trot
      // the ball, the man closest to it, and (once a fielder has it) everyone still running. Each one is let in and out of the
      // picture bit by bit (w: 0 to 1), so a new closest man never makes the camera hop
      const dt = clamp((now - (H.t || now)) / 1000, 0, 0.1), W = H.w || (H.w = new Map()), want = new Map(); let near = null, nd = 1e9; H.t = now;
      for (const m of e.defence()) { const v = e.personView(m), q = Math.hypot(v.x - e.ballAt.x, v.y - e.ballAt.y); if (q < nd) { nd = q; near = m; } }
      if (near) { const p = man(near); if (Math.abs(p.x - b.x) < 260 && Math.abs(p.y - b.y) < 170) want.set(near, 1); }
      if (H.held) for (const [m, r] of e.running) if (!r || !r.out) want.set(m, 1);
      for (const m of want.keys()) if (!W.has(m)) W.set(m, 0);
      const pts = [b]; for (const [m, w0] of W) { const w = w0 + ((want.has(m) ? 1 : 0) - w0) * (1 - Math.exp(-dt / 0.3)); if (w < 0.01 && !want.has(m)) { W.delete(m); continue; } W.set(m, w); const p = man(m); pts.push({ x: b.x + (p.x - b.x) * w, y: b.y + (p.y - b.y) * w }); }
      // aim ahead of a moving ball by what the camera trails. SmallBall moves the ball in uneven steps (one or two a frame), so its speed is averaged first
      if (dt > 0 && H.b) { const a = 1 - Math.exp(-dt / SPD); H.vx += ((b.x - H.b.x) / dt - H.vx) * a; H.vy += ((b.y - H.b.y) / dt - H.vy) * a; } else if (!H.b) { H.vx = H.vy = 0; } H.b = b;
      // the nearer the ball gets to the edge of the picture, the firmer the camera follows
      const cw = Math.exp(cam.l) / 2, off = clamp((Math.max(Math.abs(b.x - cam.x) / cw, Math.abs(b.y - cam.y) / (cw * FH / FW / f)) - 0.45) / 0.45, 0, 1), tau = LAG * (1 - FIRM * off * off * (3 - 2 * off));
      const lead = tau + SOFT, lx = clamp(H.vx * lead, -300, 300), ly = clamp(H.vy * lead, -230, 230);
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), l = Math.min(...xs), r = Math.max(...xs), u = Math.min(...ys), n = Math.max(...ys), as = (FH / FW) / f;
      // a hard-hit ball gets a little more room, so the camera can glide instead of chase
      const o = clamp((gd - 110) / 110, 0, 1), near0 = PLAY + (OUT - PLAY) * o * o * (3 - 2 * o);   // and the outfield is seen from further back
      const vw = clamp(Math.max(near0 + Math.min(MORE, Math.hypot(H.vx, H.vy) * ROOM), (r - l) * 1.4 + 90, ((n - u) * 1.4 + 90) / as), near0, WIDE), hw = vw / 2 * 0.6, hh = hw * as;
      // a foul gets a short look only: the camera goes a little way after it and stops there
      if (foul || H.fx) { if (!H.fx) H.fx = { x: cam.x, y: cam.y, vw: Math.max(PLAY, Math.exp(cam.l)) }; if (foul || H.held) return H.last = { x: clamp(b.x, H.fx.x - 70, H.fx.x + 70), y: clamp(b.y, H.fx.y - 50, H.fx.y + 50), vw: Math.min(WIDE, Math.max(640, H.fx.vw)), tau: 0.7 }; H.fx = null; }
      return H.last = { x: clamp((l + r) / 2, b.x - hw, b.x + hw) + lx, y: clamp((u + n) / 2, b.y - hh, b.y + hh) + ly, vw, tau, over: 130 };
    }
    if (e.phase === "result" && H && H.last && !H.over && e.phaseTime < 1500) return { x: cam.x, y: cam.y, vw: Math.max(PLAY, Math.exp(cam.l)), tau: 0.7 };   // let the end of the play land
    if (e.phase !== "result") H = null;
    if (!T.on || !big(e)) return FULL;   // between pitches it stays half way in while the spot is still tight
    return { x: PLATE.x, y: PLATE.y, vw: IDLE, tau: 1 };
  }

  function move(e, V) {
    const now = performance.now(), dt = t0 ? Math.min(0.1, (now - t0) / 1000) : 0; if (t0 && now - t0 < 1) return; t0 = now;
    const clk = Number(e.clock) || 0, d = clk0 < 0 ? 0 : clk - clk0; clk0 = clk;
    const jump = d < 0 || d > 6000;   // catching up to live, or going back
    if (!jump && dt && (e.phase === "windup" || e.phase === "flight" || e.phase === "play")) { rate += (d / (dt * 1000) / 1.6 - rate) * (1 - Math.exp(-dt / 0.35)); fast = rate > (fast ? MAXRATE - 0.3 : MAXRATE); }
    const bz = parseFloat(document.documentElement.style.getPropertyValue("--sbx-bz")), f = document.documentElement.classList.contains("sbx-bzoom") && bz > 1 ? 1 / bz : 1;   // phones: the park is cut to the picture's middle
    let to = FULL; if (go) try { to = look(e, V, now, f); } catch (_) {}
    const full = FW * f, vw = Math.min(to.vw || full, full), sp = Math.max(1, Math.min(2, rate)); aim.tau += (to.tau - aim.tau) * (1 - Math.exp(-dt / 0.12)); const tau = aim.tau / sp;
    const hw0 = vw / 2, hh0 = FH * (vw / full) / 2, tx = to.vw ? clamp(to.x, X0 + hw0 - (to.over || 0), X1 - hw0 + (to.over || 0)) : 580, ty = to.vw ? clamp(to.y, hh0, FH - hh0) : 365;
    if (jump) { cam.x = tx; cam.y = ty; cam.l = Math.log(vw); cam.vx = cam.vy = cam.vl = 0; aim.x = tx; aim.y = ty; aim.l = cam.l; }
    else if (dt) {
      const k = 1 - Math.exp(-dt * sp / SOFT); aim.x += (tx - aim.x) * k; aim.y += (ty - aim.y) * k; aim.l += (Math.log(vw) - aim.l) * k;
      [cam.x, cam.vx] = ease(cam.x, cam.vx, aim.x, tau, dt); [cam.y, cam.vy] = ease(cam.y, cam.vy, aim.y, tau, dt); [cam.l, cam.vl] = ease(cam.l, cam.vl, aim.l, Math.max(tau, 0.6 / sp), dt);
    }
    const w = Math.min(full, Math.exp(cam.l)), s = full / w, hw = FW / s / 2, hh = FH / s / 2, vis = w / 2;
    // what the canvas shows: a window hw × hh around (cx, cy); never past the park's own top and bottom, never into the strips when there's room
    const cx = X1 - X0 >= 2 * vis ? soft(cam.x, X0 + vis, X1 - vis) : 580, cy = clamp(cam.y, hh, FH - hh);
    Z = s < 1.002 ? { s: 1, x: 0, y: 0 } : { s, x: hw - cx, y: hh - cy };   // field point p lands at (p + Z) × s
  }

  // ---------- the one place it touches the picture: SmallBall's gl.viewport(0, 0, width, height) at the start of every frame ----------
  let cv = null, sbox = null, sT = "", sOut = false, dims = 0;
  function hook() {
    const c = document.getElementById("stage"), V = window.smallballView, e = window.smallball; if (!c || !V || !e || c === cv) return;
    let gl = null; try { gl = c.getContext("webgl2"); } catch (_) {} cv = c; if (!gl) { cv.sbxNoCam = 1; document.documentElement.dataset.sbxNocam = "1"; return; }   // SmallBall fell back to its plain drawing: no camera, and no button
    const vp = gl.viewport.bind(gl), rect = c.getBoundingClientRect.bind(c); dims = Math.min(...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
    gl.viewport = function (x, y, w, h) {
      if (x || y || w !== c.width || h !== c.height) return vp(x, y, w, h);
      try { if (go) pace(); if (go || Z.s > 1) move(window.smallball, window.smallballView); else t0 = 0; } catch (_) { Z = { s: 1, x: 0, y: 0 }; }
      const s = Math.min(Z.s, dims / Math.max(w, h)); strips(c);
      if (s <= 1) return vp(x, y, w, h);
      const W = w * s, HH = h * s, px = Z.x * s * w / FW, py = Z.y * s * h / FH;
      vp(Math.round(px), Math.round(h - py - HH), Math.round(W), Math.round(HH));
    };
    // SmallBall finds the man under your mouse from where the picture is, so it is told where the zoomed picture would be
    c.getBoundingClientRect = () => { const r = rect(); if (Z.s <= 1) return r; const k = r.width / FW, j = r.height / FH; return new DOMRect(r.left + Z.x * Z.s * k, r.top + Z.y * Z.s * j, r.width * Z.s, r.height * Z.s); };
    // the graphics chip dropped the picture while the camera was in: where it came on by itself, it stays off from now on
    c.addEventListener("webglcontextlost", () => { if (go && ls("sbx-bcam") === null && !onAir()) slow(); });
    c.addEventListener("pointermove", () => { const n = document.getElementById("hovername"); if (!n || n.hidden || Z.s <= 1) return; const r = rect(); hov = { x: Z.x, y: Z.y }; n.style.left = parseFloat(n.style.left) + Z.x * Z.s * r.width / FW + "px"; n.style.top = parseFloat(n.style.top) + Z.y * Z.s * r.height / FH + "px"; });
  }
  let hov = null;
  // the soft side strips skins.js lays beside a stadium skin move with the park
  function strips(c) {
    if (hov && Math.hypot(hov.x - Z.x, hov.y - Z.y) > 6) { hov = null; const n = document.getElementById("hovername"); if (n) n.hidden = true; }   // the man has moved out from under his name
    if (!sbox || !sbox.isConnected) { sbox = document.getElementById("sbx-skin-sides"); sT = ""; sOut = false; if (!sbox) return; }
    const k = c.offsetWidth / FW, j = c.offsetHeight / FH, t = Z.s <= 1 ? "" : `translate(${(Z.x * Z.s * k).toFixed(1)}px,${(Z.y * Z.s * j).toFixed(1)}px) scale(${Z.s.toFixed(4)})`;
    if (t !== sT) { sT = t; sbox.style.transformOrigin = "0 0"; sbox.style.transform = t; }
    const out = Z.s > 1 && -Z.x >= X0 && -Z.x + FW / Z.s <= X1; if (out !== sOut) { sOut = out; sbox.style.visibility = out ? "hidden" : ""; }   // both strips are out of the picture: not drawn at all, so they cost the graphics chip nothing
  }
  // for easywatch.js's play chips: where a field point is on the picture now
  window.__sbxCam = { at: (p) => (Z.s <= 1 ? p : { x: (p.x + Z.x) * Z.s, y: (p.y + Z.y) * Z.s }), get s() { return Z.s; } };

  // ---------- the button, at the end of SmallBall's speed and size row (the speed buttons keep their place) ----------
  const set = (v) => { ON = v; try { localStorage.setItem("sbx-bcam", v ? "1" : "0"); } catch (_) {} paint(); document.dispatchEvent(new CustomEvent("sbx-bcam")); };
  document.addEventListener("sbx-bcam-set", () => { ON = want(); paint(); });   // kit.js turned it off
  // A device that can't keep up: where the camera came on by itself (nobody pressed the button), under 22 frames a second for two stretches
  // of 8 seconds in a row switches it off here for good. The kit says so once; a press of the button turns it back on.
  let f0 = 0, fn = 0, fp = 0, low = 0;
  function pace() {
    const now = performance.now(), gap = now - fp; fp = now;
    if (ls("sbx-bcam") !== null || document.hidden || gap > 1500 || onAir() || now < 15000) { f0 = 0; low = 0; return; }   // another tab was in front, or the page was still loading
    if (!f0) { f0 = now; fn = 0; return; } fn++; if (now - f0 < 8000) return;
    const fps = fn * 1000 / (now - f0); f0 = now; fn = 0; low = fps < 22 ? low + 1 : 0; if (low >= 2) slow();
  }
  const slow = () => { try { localStorage.setItem("sbx-bcam-slow", "1"); } catch (_) {} ON = want(); paint(); document.dispatchEvent(new CustomEvent("sbx-bcam")); };
  // A kit card that sits in the stands is only clear of the men while the whole park shows, so the camera waits until it's gone
  const card = () => { if (!cv) return false; const r = Element.prototype.getBoundingClientRect.call(cv); return [...document.querySelectorAll("[data-sbx-pk]")].some((x) => { const q = x.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }); };
  function paint() {
    ON = want(); hook(); go = run() && !(cv && cv.sbxNoCam) && !card();
    const ctl = document.getElementById("stage-ctl"); let g = document.getElementById("sbx-bcam-grp");
    if (!ctl || !shown() || !cv || cv.sbxNoCam) { if (g) g.remove(); return; }
    if (!g) {
      g = document.createElement("div"); g.className = "sc-grp"; g.id = "sbx-bcam-grp";
      const b = document.createElement("button"); b.type = "button"; b.textContent = "🎥 Follow the ball"; b.style.whiteSpace = "nowrap";
      b.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); set(!ON); });
      g.append(b);
    }
    if (g.parentNode !== ctl) ctl.append(g);
    const b = g.firstChild, v = String(ON);
    if (b.getAttribute("aria-pressed") !== v) { b.setAttribute("aria-pressed", v); b.title = ON ? "🎥 Following the ball on big plays. Press for the whole park all the time." : "🎥 Follow the ball: on big plays (deep balls, runs about to score, tight spots) the picture leans in and stays with the ball. The score moves above the park. Faster than 2× shows the whole park."; }
  }
  const tick = () => { try { paint(); } catch (_) {} };
  if (document.readyState !== "loading") tick(); else document.addEventListener("DOMContentLoaded", tick);
  setInterval(tick, 500);
})();

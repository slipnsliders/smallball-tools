// SmallBall Club Kit: 🕺 Dugout dance (Benton, Dec 28: "A new cut scene victory dance for club kit when your team wins would be
// sweet. The sprite ones we have in the dugouts are great … Whoever wins dances in the dugout. Sad losers in the next scene").
// When a game you're watching ends, SmallBall's own finish plays first (the huddle at the mound). Then the picture cuts to the
// winners' dugout, where they celebrate and dance, then to the losers' dugout, then back to the park. About nine seconds.
// Press it, or Esc, to skip.
//
// The scenes are the ones SBSN's highlights use (reactPic in the private kit's closeup.js): SmallBall's own pictures of the
// game's own men, /sprite/<pose>.png, in the uniforms they wore, with their own skin tones. Only the dugout is drawn here.
//
// Runs in the page (MAIN world) on /training?watch=<id> only, never in a frame and never On Air (SBSN has its own ending).
// No spoilers: it reads SmallBall's engine only for whether the game has ended on YOUR screen. Opening a game that is already
// over, or jumping straight to the end, shows nothing. Once per game each time the page is opened.
// Switch: kit.js puts data-sbx-vdance="1" on <html> while ⚙ "vdance" is on and the pop-up settings (😤 Grumpy, 🔕) allow it.
(() => {
  if (window.top !== window || window.__sbxDugout) return; window.__sbxDugout = 1;
  const Q = new URLSearchParams(location.search);
  if (!/^\d+$/.test(Q.get("watch") || "") || ["embed", "stream", "sbch", "sbxrecap", "sbxrecapf", "sbxrecapq", "sbxrecapv", "sbxcu"].some((k) => Q.has(k))) return;
  const H = () => document.documentElement, num = (v) => Number(v) || 0, ID = "sbx-vdance";
  const onAir = () => { try { if (sessionStorage.getItem("sbx-onair-tab") === "1") return true; } catch (_) {} return H().classList.contains("sbx-onair"); };
  const allowed = () => H().dataset.sbxVdance === "1" && !onAir() && !matchMedia("(prefers-reduced-motion:reduce)").matches;
  const AFTER = 4500, WIN = 6000, LOSE = 3400, WIPE = 420, JUMP = 30000;   // ms; JUMP = more game time than this between two looks is a skip to the end, not watching

  // ---------- the men and the dugout ----------
  const hsv = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return `rgb(${f(5)},${f(3)},${f(1)})`; };
  const uniCol = (u) => hsv((u & 7) / 7 % 1, (u >> 6 & 3) / 3, Math.min(1, 0.72 * ((u >> 3 & 7) / 7 * 0.7 + 0.5))), hatCol = (h) => hsv((h & 15) / 15 % 1, (h >> 4 & 15) / 15, 0.85);
  const pic = (pose, kit, skin) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = `/sprite/${pose}.png?hat=${kit.hat}&uni=${kit.uni}&skin=${skin}&z=1`; });
  // what each man does, as [pose, how far he's off the ground]: a jump with an arm up, a clap, a fist pump; or hands on knees, head down
  const UP = [[["ready", 0], ["high", 2], ["high", 5], ["high", 6], ["high", 4], ["high", 1]], [["clap", 0], ["ready", 0]], [["ready", 0], ["ready", 0], ["high", 0], ["high", 0]], [["clap", 0], ["ready", 1], ["high", 4], ["high", 5], ["high", 2], ["ready", 0]]];
  const DOWN = [[["clap", 0], ["clap", 0], ["clap", -1], ["clap", -1]], [["scoop", 0]], [["breather", 0], ["breather", 0], ["breather", -1], ["scoop", 0], ["scoop", 0], ["scoop", 0]], [["scoop", 0], ["scoop", 0], ["scoop", -1], ["scoop", -1]]];
  // the dance, everyone in step: [pose, up, step to the side, turned the other way], four ticks to a beat. Arm up to the right,
  // arm up to the left, twice; clap, clap; then a wave of jumps down the bench.
  const STEP = (d) => [["ready", 0, d, d < 0], ["high", 1, 3 * d, d < 0], ["high", 2, 4 * d, d < 0], ["high", 0, 3 * d, d < 0]], CLAP = [["clap", 0, 0], ["clap", 0, 0], ["ready", 1, 0], ["ready", 0, 0]], HOP = [0, 3, 6, 7, 5, 2];
  const DANCE = [].concat(STEP(1), STEP(-1), STEP(1), STEP(-1), CLAP, CLAP), WAVE = 16, TICK = 110, START = 14;   // START: ticks of plain celebrating before the dance
  const SW = 192, SH = 93, mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  // (lines marked "🖌 art" paint the dugout itself; tools/style-check.mjs leaves their colors alone)
  async function scene(S, up) {   // S: { kit, men: [{ skin, left }], seed }. Gives a moving canvas, or null when a picture won't load.
    let seed = S.seed % 9973 + 7; const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647, ACT = up ? UP : DOWN;
    const L = S.men.slice(0, 8), back = Math.floor(L.length / 2), fr = L.length - back; if (!L.length) return null;
    const men = L.map((m, i) => { const b = i < back, k = b ? i : i - back, gap = SW / ((b ? back : fr) + (b ? 1 : 0.2)); return { x: gap * (k + (b ? 1 : 0.6)) - 18, y: b ? 25 : 46, skin: m.skin, flip: m.left, act: ACT[(i * 3 + (i / 4 | 0)) % ACT.length], off: rnd() * 8 | 0 }; });
    const bg = mk(SW, SH), front = mk(SW, SH), g = bg.getContext("2d"), h = front.getContext("2d"), px = (a, b, w, t, c) => { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(t)); };
    const club = uniCol(S.kit.uni), cap = hatCol(S.kit.hat);
    px(0, 0, SW, SH, "#33485a"); px(0, 0, SW, 6, club); px(0, 6, SW, 2, cap); px(0, 8, SW, 3, "#10161f"); for (let y = 17; y < 44; y += 7) px(0, y, SW, 1, "#2b3d4d"); for (let i = 0; i < SW; i += 24) px(i, 11, 1, 36, "#2b3d4d");   // 🖌 art
    [4, 152].forEach((bx) => { px(bx, 15, 36, 19, "#6e4a2c"); for (let k = 0; k < 4; k++) { px(bx + 2 + k * 8.5, 17, 7, 7, "#24170d"); px(bx + 2 + k * 8.5, 26, 7, 7, "#24170d"); px(bx + 3.5 + k * 8.5, 20, 4, 3, cap); px(bx + 3.5 + k * 8.5, 29, 4, 3, cap); } });   // helmets in the club's cap color  🖌 art
    for (let k = 0; k < 7; k++) { px(78 + k * 6, 15, 2, 14, ["#c99a5b", "#a8743c", "#2a2320"][k % 3]); px(78 + k * 6, 29, 1, 9, "#c99a5b"); } px(74, 24, 46, 1, "#1b2530");   // the bat rack  🖌 art
    px(0, 47, SW, 4, "#a8743c"); px(0, 47, SW, 1, "#c99a5b"); px(0, 51, SW, 4, "#5d3f22"); px(0, 55, SW, SH - 55, "#7a7f86"); for (let i = 0; i < 420; i++) px(rnd() * SW, 55 + rnd() * (SH - 55), 1, 1, ["#70757c", "#858a91", "#9a6a43"][rnd() * 3 | 0]);   // 🖌 art
    h.fillStyle = "#1f5a3d"; h.fillRect(0, SH - 13, SW, 2); h.fillRect(0, SH - 5, SW, 5); for (let i = 6; i < SW; i += 36) h.fillRect(i, SH - 13, 2, 13); h.fillStyle = "#2f7a55"; h.fillRect(0, SH - 13, SW, 1);   // the rail  🖌 art
    const IMG = {}, jobs = [], POSES = up ? ["ready", "high", "clap"] : ["breather", "scoop", "clap"];
    for (const s of new Set(men.map((m) => m.skin))) for (const po of POSES) jobs.push(pic(po, S.kit, s).then((i) => (IMG[po + s] = i)));
    if ((await Promise.all(jobs)).some((i) => !i)) return null;
    const c = mk(SW, SH), k = c.getContext("2d"); k.imageSmoothingEnabled = false; let t0 = 0;
    const figure = (m, f) => {
      let [po, y] = m.act[((up ? f : f >> 2) + m.off) % m.act.length], dx = 0, fl = m.flip;
      if (up && f >= START) { const d = (f - START) % (DANCE.length + WAVE), w = d - DANCE.length; if (w < 0) { const s = DANCE[d]; po = s[0]; y = s[1]; dx = s[2]; fl = !!s[3]; } else { const j = w - Math.round(m.x / 18); y = HOP[j] || 0; po = y ? "high" : "ready"; } }
      const X = Math.round(m.x + dx); if (fl) k.setTransform(-1, 0, 0, 1, X * 2 + 36, 0); k.drawImage(IMG[po + m.skin], X, Math.round(m.y - y), 36, 36); k.setTransform(1, 0, 0, 1, 0, 0);
    };
    const draw = (now) => { if (t0 && !c.isConnected) return; if (c.isConnected && !t0) t0 = now; const f = t0 ? Math.max(0, Math.floor((now - t0) / TICK)) : 0; k.drawImage(bg, 0, 0); men.forEach((m) => figure(m, f)); k.drawImage(front, 0, 0); requestAnimationFrame(draw); };
    requestAnimationFrame(draw); return c;
  }

  // ---------- who won, from SmallBall's own engine once the game is over ----------
  function result(e) {
    if (!e.gameOver || e.score[0] === e.score[1]) return null; const w = e.score[0] > e.score[1] ? 0 : 1;
    const side = (t) => { const k = e.kitOf(t); return { name: String(e.teamName(t) || (t ? "Home" : "Visitors")), runs: num(e.score[t]), kit: { hat: num(k.hat), uni: num(k.uni) }, seed: num(e.clock) + t * 37, men: Array.from({ length: 9 }, (_, i) => { const c = e.card(t, i); return { skin: Math.max(0, Math.min(3, num(c.skin))), left: !!c.leftHanded }; }) }; };
    return { win: side(w), lose: side(1 - w) };
  }

  // ---------- on the screen: over the park's picture, nowhere else ----------
  const CSS = `#${ID}{position:absolute;z-index:60;overflow:hidden;background:#0b1220;color:#F4EBD9;container-type:size;cursor:pointer;display:flex;flex-direction:column;font-family:system-ui,sans-serif;text-align:left}
  #${ID} *{box-sizing:border-box;margin:0;letter-spacing:normal;text-transform:none}
  #${ID} .vdn-pic{flex:1;min-height:0;overflow:hidden}#${ID} canvas{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 70%;image-rendering:pixelated;animation:sbxVdPush 6s linear both}
  #${ID} .vdn-bar{flex:none;height:20%;display:flex;align-items:center;gap:3cqw;padding:0 3cqw;border-top:.8cqh solid var(--vdh);border-left:2.4cqw solid var(--vdc);background:linear-gradient(180deg,#111a2e,#0b1220)}
  #${ID} .vdn-who{flex:1;min-width:0}#${ID} .vdn-who b{display:block;font:800 6cqw/1.15 system-ui,sans-serif;color:#facc15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#${ID}.vdn-sad .vdn-who b{color:#F4EBD9}
  #${ID} .vdn-sc{flex:none;font:800 7cqw/1 system-ui,sans-serif;color:#fff;white-space:nowrap}
  #${ID} button.vdn-x{all:unset;box-sizing:border-box;position:absolute;left:10px;top:10px;z-index:3;cursor:pointer;white-space:nowrap;background:rgba(11,20,40,.8);color:#fff;border-radius:999px;padding:8px 14px;font:700 14px/1 system-ui,sans-serif}#${ID} button.vdn-x:focus-visible{outline:2px solid #facc15}
  #${ID}>.sbx-pmute{position:absolute!important;left:96px;top:10px;z-index:3;margin:0!important;padding:8px 12px!important;border-radius:999px!important;background:rgba(11,20,40,.8)!important;color:#fff!important;opacity:1!important}
  #${ID} .vdn-wp{position:absolute;inset:0;z-index:2;overflow:hidden;pointer-events:none}#${ID} .vdn-wp i{position:absolute;top:-2%;bottom:-2%;left:-30%;width:160%;transform:translateX(-110%) skewX(-14deg)}#${ID} .vdn-wp i:nth-child(1){background:#C8102E}#${ID} .vdn-wp i:nth-child(2){background:#F4EBD9}#${ID} .vdn-wp i:nth-child(3){background:#0b1220}
  #${ID} .vdn-wp.go i{animation:sbxVdWp ${WIPE * 2}ms both cubic-bezier(.5,.1,.5,.9)}#${ID} .vdn-wp.go i:nth-child(2){animation-delay:.05s}#${ID} .vdn-wp.go i:nth-child(3){animation-delay:.1s}
  #${ID}.vdn-pre{background:none}#${ID}.vdn-pre .vdn-pic,#${ID}.vdn-pre .vdn-bar{visibility:hidden}
  @keyframes sbxVdPush{from{transform:scale(1.01)}to{transform:scale(1.06)}}@keyframes sbxVdWp{0%{transform:translateX(-110%) skewX(-14deg)}45%,58%{transform:translateX(0) skewX(-14deg)}100%{transform:translateX(110%) skewX(-14deg)}}`;
  let live = null;
  function show(R, A, B) {
    const st = document.getElementById("stage"), wrap = st && st.closest(".stage-wrap"); if (!wrap) return;
    const el = document.createElement("div"); el.id = ID; el.className = "vdn-pre"; el.setAttribute("role", "status");
    el.innerHTML = `<style>${CSS}</style><div class="vdn-pic"></div><div class="vdn-bar"><div class="vdn-who"><b></b></div><div class="vdn-sc"></div></div><div class="vdn-wp"><i></i><i></i><i></i></div><button type="button" class="vdn-x" data-x>Skip ✕</button>`;
    const place = () => { const w = wrap.getBoundingClientRect(), r = Element.prototype.getBoundingClientRect.call(st), k = w.width / (wrap.offsetWidth || w.width) || 1, l = Math.max(r.left, w.left), t = Math.max(r.top, w.top); Object.assign(el.style, { left: (l - w.left) / k - wrap.clientLeft + "px", top: (t - w.top) / k - wrap.clientTop + "px", width: Math.max(0, Math.min(r.right, w.right) - l) / k + "px", height: Math.max(0, Math.min(r.bottom, w.bottom) - t) / k + "px" }); };
    let T = []; const at = (ms, f) => T.push(setTimeout(f, ms)), wp = el.querySelector(".vdn-wp");
    const wipe = () => { wp.classList.remove("go"); void wp.offsetWidth; wp.classList.add("go"); };
    const cut = (s, c, sad) => { el.classList.remove("vdn-pre"); el.classList.toggle("vdn-sad", sad); el.style.setProperty("--vdc", uniCol(s.kit.uni)); el.style.setProperty("--vdh", hatCol(s.kit.hat)); el.querySelector(".vdn-who b").textContent = sad ? `Not today, ${s.name}` : `${s.name} win!`; el.querySelector(".vdn-sc").textContent = `${R.win.runs}–${R.lose.runs}`; el.querySelector(".vdn-pic").replaceChildren(c); };
    const quit = () => { if (live !== quit) return; live = null; T.forEach(clearTimeout); removeEventListener("resize", place); document.removeEventListener("keydown", key, true); el.remove(); };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); quit(); } };
    el.addEventListener("click", (e) => { e.stopPropagation(); if (!e.target.closest(".sbx-pmute")) quit(); });
    for (const n of ["pointerdown", "mousedown", "touchstart"]) el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });   // a press on the scene never reaches the game under it
    addEventListener("resize", place); document.addEventListener("keydown", key, true); live = quit; wrap.appendChild(el); place();
    const t1 = WIPE, t2 = t1 + WIN, t3 = t2 + LOSE;
    wipe(); at(t1, () => { place(); cut(R.win, A, false); }); at(t2 - WIPE, wipe); at(t2, () => cut(R.lose, B, true)); at(t3 - WIPE, wipe); at(t3, () => { el.classList.add("vdn-pre"); }); at(t3 + WIPE, quit);
    document.dispatchEvent(new CustomEvent("sbx-vdance"));
  }

  // ---------- when ----------
  let seen = 0, clk = 0, done = false, over = 0;
  async function ending(e) {
    const R = result(e); if (!R) return; const [A, B] = await Promise.all([scene(R.win, true), scene(R.lose, false)]); if (!A || !B) return;
    const go = () => { if (!e.gameOver || window.smallball !== e) return; if (document.hidden) return void setTimeout(go, 700); if (allowed() && !live) show(R, A, B); };   // the tab is in the back: it waits for you
    setTimeout(go, Math.max(0, over + AFTER - Date.now()));
  }
  setInterval(() => {
    try {
      const e = window.smallball; if (!e || e.mode !== "watch") return;
      if (!e.gameOver) { if (live) live(); if (num(e.clock) - clk > JUMP) seen = 0; seen++; clk = num(e.clock); return; }   // went back into the game: the scene is put away
      if (done || seen < 8) return; const near = num(e.clock) - clk < JUMP; seen = 0; if (!near || !allowed()) return;
      done = true; over = Date.now(); ending(e).catch(() => {});
    } catch (_) {}
  }, 250);
})();

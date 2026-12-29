// SmallBall Club Kit: 🐬 living parks. Runs in SmallBall's game player before it starts (page world, every frame).
// When a park picture we've brought to life is showing, its water moves and its dolphins swim and jump (Benton, Dec 29: "start to have
// stadium skins come alive"). First park: Modern Ocean Park. The kit repaints SmallBall's own park picture, the one under every man and
// the ball, so nothing here can cover a player. Read-only: it looks at the picture being drawn and sends nothing.
//   which park     the picture itself is compared with a tiny fingerprint, so it works however the skin got there (Gallery, Rotate, a set)
//   art            docs/skins/live/<park>/ (about 170 KB), fetched only when that park is showing; the browser keeps it. Nothing goes in the kit's storage
//   slow devices   it times the page with and without itself: fewer frames first, then back to the still picture, and it stays off on that
//                  device ("sbx-livepark-slow") until ⚙ → 📺 Game player → Living parks is switched off and on again
//   off            the switch ("sbx-livepark" = "0", kit.js), a device set to less motion, tiny frames, the trainer
(() => {
  if (window.__sbxLive || !/^\/training/.test(location.pathname) || !/[?&](watch|game|demo|sbch)\b/.test(location.search) || typeof WebGL2RenderingContext === "undefined") return;
  const LV = window.__sbxLive = { state: "waiting", fps: 0, t: 0 };
  const raf = window.requestAnimationFrame.bind(window), CD = CanvasRenderingContext2D.prototype, GP = WebGL2RenderingContext.prototype, di = CD.drawImage, gi = CD.getImageData, ti = GP.texImage2D, ts = GP.texSubImage2D;
  const ls = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, SLOW = "sbx-livepark-slow";
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), LITE = matchMedia("(hover:none) and (pointer:coarse)").matches || Math.min(screen.width, screen.height) < 500 || window !== window.top;
  const wanted = () => ls("sbx-livepark") !== "0" && !calm.matches && !ls(SLOW);
  const WEB = ["https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/skins/live/", "https://smallball.club/skins/live/"];

  // ── the parks ── print = the picture as 8 × 6 blocks of average color
  const PARKS = [{ id: "ocean", v: 1, w: 800, h: 600, horizon: 55, flow: [-5, 3], act: ocean, print: [155,197,208,167,197,207,140,195,218,115,186,218,111,183,215,130,191,216,135,177,182,118,158,156,117,151,135,118,152,145,124,151,139,118,149,111,119,150,111,125,165,148,120,171,168,165,191,162,118,147,129,112,132,92,104,134,64,106,140,65,105,140,65,110,140,67,124,151,123,86,160,157,141,141,96,101,135,62,99,134,60,105,135,62,106,136,64,99,133,60,100,133,60,127,144,115,123,146,123,110,133,79,113,136,67,117,136,67,118,136,67,115,137,68,106,133,74,111,128,112,160,166,131,150,135,105,128,124,75,123,136,71,123,136,72,132,127,76,115,115,95,119,152,122] }];
  const probe = document.createElement("canvas"); probe.width = 96; probe.height = 72; const pc = CD && probe.getContext("2d", { willReadFrequently: true });
  function which(img) {
    di.call(pc, img, 0, 0, 96, 72); const d = gi.call(pc, 0, 0, 96, 72).data, a = new Float64Array(144);
    for (let y = 0; y < 72; y++) for (let x = 0; x < 96; x++) { const o = ((y / 12 | 0) * 8 + (x / 12 | 0)) * 3, i = (y * 96 + x) * 4; a[o] += d[i]; a[o + 1] += d[i + 1]; a[o + 2] += d[i + 2]; }
    return PARKS.find((p) => { let e = 0; for (let i = 0; i < 144; i++) e += Math.abs(a[i] / 144 - p.print[i]); return e / 144 < 4; });
  }

  // ── finding SmallBall's park picture: it draws the park on a sheet, reads the sheet, and hands it to the graphics card once ──
  const sheets = new WeakMap(); let last = null, on = null, own = null;
  CD.drawImage = function (s, ...a) {
    const r = di.call(this, s, ...a);
    if (a.length === 4 && s instanceof HTMLImageElement && this.canvas.width >= 1000 && a[2] > 600) try { const p = which(s); if (p) sheets.set(this.canvas, { p, x: Math.round(a[0]), y: Math.round(a[1]), w: Math.round(a[2]), h: Math.round(a[3]) }); else sheets.delete(this.canvas); } catch (_) {}
    return r;
  };
  CD.getImageData = function (...a) { if (sheets.has(this.canvas)) last = this.canvas; return gi.apply(this, a); };
  GP.texImage2D = function (...a) {
    const r = ti.apply(this, a);
    if (last && a.length === 9) { const c = last; last = null; try { if (a[3] === c.width && a[4] === c.height) { on = { ...sheets.get(c), gl: this, tex: this.getParameter(this.TEXTURE_BINDING_2D), still: c }; LV.on = on; begin(); } } catch (_) {} }
    return r;
  };

  // ── the painter: our own small canvas on the graphics card ──
  const VS = "#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p.x,p.y,0,1); }";
  const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D B,M,F,C; uniform float t,hz; uniform vec2 sz,flow;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 q=uv*sz; vec3 m=texture(M,uv).rgb, still=texture(B,uv).rgb; float fr=texture(C,uv).r; vec4 sp=texture(F,uv);
  float g=sin(t*1.1+q.x*.012)+.5*sin(t*2.3+q.x*.03+q.y*.02)+.3*sin(t*4.1+q.y*.05); vec2 u=uv-m.b*g*vec2(2.2,.5)/sz;                  // palms lean with the wind
  if(m.g>.02) u-=vec2(sin(t*.7+q.x*.02)*.7,sin(t*1.25+q.x*.025)*1.5)*m.g/sz;                                                       // boats bob
  vec3 col=texture(B,u).rgb;
  if(m.r>.02){                                                                                                                      // water
    float z=clamp((q.y-hz)/250.,.03,1.), big=mix(.35,1.,z); vec2 w;                                                                 // far water moves less
    w.x=sin(q.y*.34/big+t*1.5+2.*n(q*.02+t*.1))*1.1+sin(q.y*.13/big-t*1.05+q.x*.03)*1.3;
    w.y=sin(q.x*.11/big+t*1.25+3.*n(q*.03/big))*.75+sin(q.x*.05+q.y*.09-t*.8)*.6; w*=big;
    float a=fract(t*.16),b=fract(a+.5),k=abs(a*2.-1.); vec2 fl=flow*big+(vec2(n(q*.012+3.),n(q*.012+9.))-.5)*6.*big;                // a slow drift: two copies slide along and trade places
    vec2 ua=u+(w-fl*(a-.5)*2.)/sz, ub=u+(w-fl*(b-.5)*2.)/sz;
    vec3 ca=texture(M,ua).r>.75?texture(B,ua).rgb:col, cb=texture(M,ub).r>.75?texture(B,ub).rgb:col, wc=mix(ca,cb,k);
    float r1=n(vec2(q.x*.10,q.y*.42)/big+vec2(t*.55,-t*.7)), r2=n(vec2(q.x*.13,q.y*.5)/big+vec2(-t*.6,t*.45));                      // light on the ripples
    wc+=smoothstep(.66,.95,r1*.5+r2*.5+.12*sin(q.x*.03+t*.6))*vec3(.13,.16,.16)*mix(.6,1.,z);
    wc*=1.+(sin(q.y*.075/big-q.x*.015+t*1.1+4.*n(q*.008))*.5)*.06; col=mix(col,wc,m.r);
  }
  col=sp.rgb+col*(1.-sp.a); o=vec4(mix(col,still,fr),1.); }`;
  let gl = null, U = {}, T = [], S = null, s = null, im = null, art = null, ready = false;
  const tex = (n, src, pre) => { const x = T[n] || (T[n] = gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); ti.call(gl, gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  async function fetchArt(p) {
    for (const base of WEB) try {
      const L = await Promise.all(["base", "mask", "front", "dolphin", "splash"].map(async (n) => { const r = await fetch(`${base}${p.id}/${n}.webp?v=${p.v}`, { credentials: "omit", signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(n + " " + r.status); return [n, await createImageBitmap(await r.blob())]; }));
      return Object.fromEntries(L);
    } catch (_) {}
    throw new Error("art");
  }
  function setup(p) {
    own = document.createElement("canvas"); own.width = on.w; own.height = on.h;
    gl = own.getContext("webgl2", { alpha: false, antialias: false, depth: false }); if (!gl) throw new Error("webgl");
    own.addEventListener("webglcontextlost", () => { ready = false; stop("lost"); });
    const sh = (t, c) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, g = gl.createProgram();
    gl.attachShader(g, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(g); gl.useProgram(g);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(g, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = {}; T = []; for (const n of ["B", "M", "F", "C", "t", "hz", "sz", "flow"]) U[n] = gl.getUniformLocation(g, n);
    S = document.createElement("canvas"); S.width = own.width; S.height = own.height; s = S.getContext("2d");
    tex(0, im.base); tex(1, im.mask); tex(2, S, true); tex(3, im.front); ["B", "M", "F", "C"].forEach((n, i) => gl.uniform1i(U[n], i));
    gl.uniform2f(U.sz, p.w, p.h); gl.uniform2f(U.flow, ...p.flow); gl.uniform1f(U.hz, p.horizon); gl.viewport(0, 0, own.width, own.height); ready = true;
  }
  // hand a picture to SmallBall's own park texture, leaving its graphics settings as they were
  function give(src, x, y, w, h) {
    const g = on.gl; if (g.isContextLost()) return false; const unit = g.getParameter(g.TEXTURE_BINDING_2D), f = g.getParameter(g.UNPACK_FLIP_Y_WEBGL), a = g.getParameter(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL);
    g.bindTexture(g.TEXTURE_2D, on.tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (w) ts.call(g, g.TEXTURE_2D, 0, x, y, w, h, g.RGBA, g.UNSIGNED_BYTE, src); else ts.call(g, g.TEXTURE_2D, 0, x, y, g.RGBA, g.UNSIGNED_BYTE, src);
    g.bindTexture(g.TEXTURE_2D, unit); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, f); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, a); return true;
  }
  function step(dt) {
    LV.t += dt; const p = on.p, k = own.width / p.w; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, S.width, S.height); s.setTransform(k, 0, 0, k, 0, 0); p.act(s, LV.t, dt);
    tex(2, S, true); gl.uniform1f(U.t, LV.t); gl.drawArrays(gl.TRIANGLES, 0, 3); LV.n = (LV.n || 0) + 1; return give(own, on.x, on.y);
  }
  LV.step = (dt) => ready && on && step(dt);

  // ── on, off, and keeping up ──
  let run = 0, busy = false;
  const stop = (why) => { if (LV.state === "on") { try { give(on.still, 0, 0); } catch (_) {} } run++; LV.state = why; };   // SmallBall's own still picture goes back
  async function begin() {
    if (busy || !on) return; if (!wanted()) { LV.state = ls(SLOW) ? "slow" : "off"; return; }
    if (window !== window.top && innerWidth < 420) { LV.state = "small"; return; }
    busy = true;
    try { const p = on.p; if (art !== p) { im = await fetchArt(p); art = p; ready = false; } if (!wanted()) { LV.state = "off"; return; } if (!ready || own.width !== on.w || own.height !== on.h) setup(p); LV.state = "on"; loop(++run); }
    catch (e) { LV.state = "no art"; LV.err = String(e && e.message).slice(0, 200); } finally { busy = false; }
  }
  const RATES = LITE ? [15, 10] : [30, 20, 12];
  LV.probe = null;   // tests can fake the page's speed here: (paused) => milliseconds per frame
  // Every 4 seconds of play: how long the page's frames take. Too long? Hold still for a second and time it without us. If that's no
  // better, the page is just busy (or a phone on low power) and we carry on; if it is, fewer frames, and in the end the still picture.
  function loop(me) {
    let lv = 0, prev = 0, acc = 0, sum = 0, n = 0, resting = true, base = 0, skip = 20; LV.fps = RATES[0];
    const tick = (now) => {
      if (me !== run) return; raf(tick); const gap = now - prev; prev = now; if (gap > 1000 || gap <= 0) { sum = n = 0; skip = 10; return; }   // came back to the tab
      if (skip > 0) skip--; else { sum += LV.probe ? LV.probe(resting) : gap; n++; }
      if (resting) { if (sum < 1000 && n < 60) return; if (n < 8) return; const free = sum / n; if (base && LV.bad > free * 1.25 && LV.bad > 22) { if (++lv >= RATES.length) { try { localStorage.setItem(SLOW, new Date().toISOString().slice(0, 10)); } catch (_) {} stop("slow"); return; } LV.fps = RATES[lv]; } base = free; resting = false; sum = n = 0; skip = 10; acc = 1; }
      else if (sum > 4000) { const took = sum / n; sum = n = 0; if (took > 22 && took > base * 1.25) { LV.bad = took; resting = true; skip = 4; return; } }
      acc += gap / 1000; if (acc < 1 / RATES[lv] - .004) return; const dt = Math.min(acc, .1); acc = 0;
      try { if (!step(dt)) stop("lost"); } catch (e) { LV.err = String(e && e.message).slice(0, 200); stop("error"); }
    };
    raf(tick);
  }
  // the switch works while a game is open; switching it off also clears "too slow", so off and on gives it another go
  setInterval(() => { if (ls("sbx-livepark") === "0" && ls(SLOW)) try { localStorage.removeItem(SLOW); } catch (_) {} if (!on) return; const w = wanted(); if (LV.state === "on" && !w) stop("off"); else if (w && (LV.state === "off" || LV.state === "slow")) begin(); }, 1000);

  // ── 🐬 Modern Ocean Park ── positions are in the picture's own 800 × 600
  function ocean(c, t, dt) { (ocean.go || (ocean.go = oceanAct()))(c, t, dt); }
  function oceanAct() {
    const rr = (a, b) => a + (b - a) * Math.random(), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, P = [], RG = [], SP = [];
    // drops thrown up and falling back, rings on the surface, and the painting's own splash
    const splash = (x, y, z, dir, big) => { for (let i = big ? (LITE ? 34 : 70) : (LITE ? 14 : 26); i--;) { const a = -Math.PI / 2 + rr(-.75, .75) + dir * .25, v = rr(14, big ? 62 : 34) * z; P.push({ x: x + rr(-7, 7) * z, y: y + rr(-1, 1.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v, y0: y + rr(-1, 3), r: rr(.35, big ? 1.25 : .9) * z }); }
      for (let i = 0; i < 3; i++) RG.push({ x, y: y + 1, r: 3 * z, v: (13 + i * 7) * z, t: -i * .16, life: 1.9 }); if (big) SP.push({ x, y: y + 5 * z, z, t: 0 }); };
    const water = (s, dt) => {
      for (let i = RG.length - 1; i >= 0; i--) { const r = RG[i]; r.t += dt; if (r.t < 0) continue; const f = r.t / r.life; if (f >= 1) { RG.splice(i, 1); continue; } const R = r.r + r.v * r.t * (1 - f * .35); s.strokeStyle = `rgba(236,253,255,${.75 * (1 - f) ** 1.4})`; s.lineWidth = 1.5 * (1 - f) + .3; for (let k = 0; k < 7; k++) { const a = k * .9 + r.v; s.beginPath(); s.ellipse(r.x, r.y, R, R * .32, 0, a, a + .62); s.stroke(); } }
      for (let i = SP.length - 1; i >= 0; i--) { const q = SP[i]; q.t += dt; const f = q.t / .85; if (f >= 1) { SP.splice(i, 1); continue; } const h = f < .35 ? ss(0, .35, f) : 1 - .55 * ss(.35, 1, f), w = .75 + .5 * f; s.globalAlpha = f < .5 ? 1 : 1 - (f - .5) * 2; di.call(s, im.splash, q.x - 24 * w * q.z, q.y - 29 * h * q.z, 48 * w * q.z, 35 * h * q.z); s.globalAlpha = 1; }
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.vy += 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vy > 0 && p.y > p.y0) { P.splice(i, 1); continue; } s.fillStyle = p.r > .8 ? "#ffffff" : "rgba(225,250,252,.92)"; s.beginPath(); s.ellipse(p.x, p.y, p.r * (1 + Math.hypot(p.vx, p.vy) * .022), p.r * .8, Math.atan2(p.vy, p.vx), 0, 7); s.fill(); }
    };
    // his soft dark shape for swimming under water: shrunk and stretched back, which blurs it in every browser
    const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, dark = mk(84, 66);
    { const a = mk(28, 22), g = a.getContext("2d"), d = dark.getContext("2d"); di.call(g, im.dolphin, 1.33, 1.33, 25.33, 19.33); g.globalCompositeOperation = "source-in"; g.fillStyle = "#0b4f70"; g.fillRect(0, 0, 28, 22); d.imageSmoothingQuality = "high"; di.call(d, a, 0, 0, 84, 66); }
    // the painted dolphin's back is one round curve, so sliding him along that curve is a jump. CX, CY = the middle of the curve in his picture
    const CX = 25.6, CY = 56.7, body = (s, sh, x, y, z, face, phi) => { s.save(); s.translate(x, y); s.scale(z * face, z); s.rotate(phi); if (sh) di.call(s, dark, -CX - 4, -CY - 4, 84, 66); else di.call(s, im.dolphin, -CX, -CY, 76, 58); s.restore(); };
    // one trip through the air: f 0..1, x0 to x1 along the water line y; deep = how far under it the curve's middle sits, hop = extra height
    function leap(s, f, x0, x1, y, z, face, deep, hop, a0, a1) {
      const x = x0 + (x1 - x0) * f, up = Math.sin(Math.PI * f), cy = y + (deep - hop * up) * z, phi = (a0 + (a1 - a0) * (f + .06 * Math.sin(2 * Math.PI * f))) * Math.PI / 180;
      s.save(); s.beginPath(); s.rect(x - 90, y, 180, 60); s.clip(); s.globalAlpha = .3; body(s, true, x, cy, z, face, phi); s.restore();   // the part still under water
      s.save(); s.globalAlpha = .16 * up; s.fillStyle = "#053a55"; s.beginPath(); s.ellipse(x - 6 * face, y + 7 * z, 26 * z, 5 * z, 0, 0, 7); s.fill(); s.restore();   // his shadow
      s.save(); s.beginPath(); s.moveTo(x - 90, y - 120); s.lineTo(x + 90, y - 120); s.lineTo(x + 90, y); for (let i = 20; i >= -20; i--) s.lineTo(x + i * 4.5, y + Math.sin(i * .9 + f * 20) * .8); s.closePath(); s.clip(); body(s, false, x, cy, z, face, phi); s.restore();
    }
    const under = (s, x, y, z, ang, t, a) => { s.save(); s.translate(x, y); s.rotate(ang); s.scale(-z, z * .5 * (1 + .1 * Math.sin(t * 9))); s.globalAlpha = a; s.rotate(.35 + .07 * Math.sin(t * 9)); di.call(s, dark, -42, -33, 84, 66); s.restore(); };
    const curve = (Q, u) => { const n = Q.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, p = (j) => Q[Math.max(0, Math.min(n, j))], c = (k) => { const a = p(i - 1)[k], b = p(i)[k], d = p(i + 1)[k], e = p(i + 2)[k]; return .5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f); }; return [c(0), c(1)]; };
    const IN = [[838, 296], [806, 268], [780, 246], [752, 232]], OUT = [[655, 216], [634, 205], [628, 190], [645, 176], [676, 176], [712, 186], [760, 204], [840, 222]];
    function dolphin(s, T, z, ox, oy, was) {
      const at = (t0, ...a) => { if (was.p < t0 && T >= t0 && T - was.p < 1) splash(a[0] + ox, a[1] + oy, ...a.slice(2)); };
      const swim = (Q, t0, t1) => { const u = (T - t0) / (t1 - t0); if (u < 0 || u > 1) return; const a = curve(Q, u), b = curve(Q, Math.min(1, u + .02)), c = curve(Q, Math.max(0, u - .02)); under(s, a[0] + ox, a[1] + oy, z * .82, Math.atan2(b[1] - c[1], b[0] - c[0]), T, .34 * Math.min(1, u * 8, (1 - u) * 8)); };
      swim(IN, 0, 2.6); if (T > .9 && T < 2.1) leap(s, (T - .9) / 1.2, 796 + ox, 772 + ox, 250 + oy, z * .9, 1, 26, 0, 75, -75); at(1.05, 806, 250, z * .7, -1, false);
      if (T >= 2.6 && T < 4.5) leap(s, (T - 2.6) / 1.9, 712 + ox, 682 + ox, 222 + oy, z, 1, 6, 30, 112, -160); at(2.72, 748, 222, z, -1, true); at(3.72, 652, 222, z * .8, -1, false); at(3.95, 650, 222, z * 1.15, -1, true);
      swim(OUT, 4.3, 9.2); if (T > 6.5 && T < 7.7) leap(s, (T - 6.5) / 1.2, 668 + ox, 692 + ox, 184 + oy, z * .8, -1, 24, 0, 75, -75); at(6.7, 660, 184, z * .6, 1, false);
      was.p = T;
    }
    // the pair by the right field wall come round every 11 to 20 seconds; a small one far out past center jumps now and then
    const A = { p: 0 }, B = { p: 0 }; let t0 = 0, len = 13, f0 = 3, far = -1;
    return (s, t, dt) => {
      if (t - t0 > len) { t0 = t; len = rr(11, 20); A.p = B.p = 0; } const T = t - t0; if (T > .85) dolphin(s, T - .85, .8, 14, -26, B); dolphin(s, T, 1, 10, 2, A);
      if (t > f0) { const u = t - f0; if (u < 1.5) leap(s, u / 1.5, 452, 440, 83, .34, 1, 6, 24, 112, -160); if (far < .1 && u >= .1) splash(464, 83, .35, -1, true); if (far < 1.1 && u >= 1.1) splash(429, 83, .4, -1, true); far = u; if (u > 2) { f0 = t + rr(5, 14); far = -1; } }
      water(s, dt);
    };
  }
})();

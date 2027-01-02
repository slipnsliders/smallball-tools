// ⚽🏖 Soccer pitch skins (Benton, Jan 1 2027: "Let's make the standard a full art living park style skin", "Standard width skins and then full page
// immersive skins"). On a match page SmallBall paints its own pitch picture first and the men on top of it. This swaps that one picture, so the men,
// the ball, the goals and the flags are always on top, exactly where SmallBall puts them. Nothing here is ever laid over the field.
// Full page: the same picture carries on behind the whole page, and the bar under the match moves up into the scoreboard ("We can make the bottom bar
// go away and live somewhere else too in full art mode"). The speed buttons press SmallBall's own speed button. Nothing is sent to SmallBall.
// The pictures come from soccer-skins-art.js (the kit's own files). How the picture lines up: project files soccer/skins/, memory soccer-pitch-skins.md.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window || window.__sbxSocSkins) return;
  window.__sbxSocSkins = true;
  const SKINS = { beach: { n: "Beach", ground: "#dcbd86" }, street: { n: "Street", ground: "#77706c", lights: 1 },
    // real soccer grounds
    night: { n: "Big Night", ground: "#2f8a3c", lights: 1 }, old: { n: "The Old Ground", ground: "#557a38", lights: 1 }, south: { n: "South American", ground: "#3f8f3a", lights: 1 }, verde: { n: "Cape Verde", ground: "#4aa04a" } };
  const KEY = "sbx-soc-pitch", $ = (id) => document.getElementById(id), root = document.documentElement;
  const O = { skin: "beach", full: true, near: true, more: false };
  try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); if (o.skin === "" || SKINS[o.skin]) O.skin = o.skin; if (o.full === false) O.full = false; if (o.near === false) O.near = false; if (o.more === true) O.more = true; } catch (_) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(O)); } catch (_) {} };
  // Switched off in the kit's settings (sbx-features.socskins = false): SmallBall's own pitch, view and buttons. Only the spot for the other soccer tools stays.
  const use = (() => { try { return JSON.parse(localStorage.getItem("sbx-features") || "{}")?.socskins !== false && !(JSON.parse(localStorage.getItem("sbx-sport") || "{}")?.off || []).includes("socskins"); } catch (_) { return true; } })();
  if (!use) { O.skin = ""; O.full = O.near = false; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // the picture is 1519 x 651 of SmallBall's pitch units; its middle 951 is the match window
  const UW = 1519, UH = 651, OX = 284, PW = 951, CD = CanvasRenderingContext2D.prototype, di = CD.drawImage;
  const wide = () => innerWidth >= 900, showing = () => { const m = $("match"); return !!m && !m.hidden; };
  const full = () => !!O.skin && O.full && wide();

  // ── the moving picture ──
  const VS = "#version 300 es\nin vec2 p; out vec2 uv; void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}";
  const FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D B,M; uniform float t,lights,cheer,wave,fon; uniform vec2 eq[4],hj; uniform vec4 ef,fl; uniform vec3 hc[4]; const vec2 sz=vec2(1519.,651.);
float loud(vec2 q){vec2 p=vec2(q.x>758.?1516.-q.x:q.x,q.y);float d=1e3;for(int i=0;i<4;i++){vec2 a=eq[i],e=eq[(i+1)%4]-a,w=p-a;d=min(d,(e.x*w.y-e.y*w.x)/length(e));}vec2 b=min(p-ef.xz,ef.yw-p);return max(smoothstep(-3.,9.,d),smoothstep(-3.,9.,min(b.x,b.y)));}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h2(vec2 p){return vec2(h(p),h(p+17.7));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=uv*sz; vec3 m=texture(M,uv).rgb; 
 float g=sin(t*1.1+q.x*.012)+.5*sin(t*2.3+q.x*.09+q.y*.07)+.35*sin(t*4.6+q.x*.16); vec2 u=uv-m.b*g*vec2(1.9,.7)/sz; vec3 col=texture(B,u).rgb;
 if(m.r>.02&&lights<.5){float z=clamp((q.y-48.)/95.,.04,1.),big=mix(.3,.9,z); vec2 w; w.x=sin(log(max(q.y-44.,1.))*16.+t*1.5+2.*n(q*.03+t*.1))*1.3; w.y=sin(q.x*.10+t*1.3+3.*n(q*.04))*.9+sin(q.x*.05+q.y*.12-t*.8)*.7; w*=big;
  float a=fract(t*.14),b=fract(a+.5),k=abs(a*2.-1.); vec2 fl=vec2(-2.,5.*z); vec2 ua=u+(w-fl*(a-.5)*2.)/sz,ub=u+(w-fl*(b-.5)*2.)/sz;
  vec3 ca=texture(M,ua).r>.7?texture(B,ua).rgb:col,cb=texture(M,ub).r>.7?texture(B,ub).rgb:col,wc=mix(ca,cb,k);
  float yy=log(max(q.y-44.,1.))*9.; float r1=n(vec2(q.x*.085,yy*1.5)+vec2(t*.5,-t*.55)),r2=n(vec2(q.x*.12+7.,yy*1.9)+vec2(-t*.55,t*.4)); wc+=smoothstep(.62,.95,r1*.5+r2*.5+.12*sin(q.x*.03+t*.6))*vec3(.11,.14,.14)*mix(.6,1.,z); col=mix(col,wc,m.r);}
 if(m.r>.02&&lights>.5){vec2 c=floor(q/vec2(9.,30.)); float f=.5+.5*sin(t*(1.5+2.5*h(c))+6.28*h(c+3.)); col+=m.r*vec3(.34,.24,.10)*(f-.35);}
 if(m.g>.02){vec2 cs=vec2(14.,19.),c=q/cs,ci=floor(c),id=vec2(0); float bd=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=ci+vec2(x,y),f=e+.2+.6*h2(e)-c;float l=dot(f,f);if(l<bd){bd=l;id=e;}}
  vec2 r=h2(id+.5),ctr=id*cs; float ph=r.x*6.283; vec2 mv=vec2(sin(t*(1.3+r.y*1.6)+ph)*.8,sin(t*(1.7+r.y*2.)+ph*2.)*.5);
  mv.y+=step(.78,h(id+floor(t*.4+r.x*3.)))*abs(sin(t*5.5+ph))*2.6; mv.y+=cheer*abs(sin(t*(7.+3.*r.y)+ph))*(3.+3.*r.x);
  float dw=(ctr.x-wave)/70.,W=exp(-dw*dw); mv.y+=W*6.; float L=fon>.5?loud(ctr):0.,away=step(758.,q.x),J=mix(hj.x,hj.y,away); mv.y+=L*J*abs(sin(t*5.6+ctr.x*.015+r.x*.5))*4.2; mv.x+=L*(1.-J)*sin(t*1.9+ctr.y*.02)*1.3;
  vec2 cu=u+mv/sz; vec3 cc=texture(B,texture(M,cu).g>.35?cu:u).rgb*(1.+W*.18);
  // shirts take the club's first color, what was pale already takes its second, faces stay as they are
  if(L>.01){float l=dot(cc,vec3(.3,.59,.11)),hi=max(cc.r,max(cc.g,cc.b)),sat=hi>0.?(hi-min(cc.r,min(cc.g,cc.b)))/hi:0.,sk=smoothstep(.06,.16,cc.r-cc.g)*smoothstep(.02,.1,cc.g-cc.b)*smoothstep(.3,.5,cc.r),pale=smoothstep(.5,.72,l)*(1.-smoothstep(.2,.4,sat));
   vec3 k=mix(away>.5?hc[2]:hc[0],away>.5?hc[3]:hc[1],pale);float cl=max(smoothstep(.14,.4,l),.5*smoothstep(.3,.6,sat));cc=mix(cc,clamp(k*(.22+1.25*l),0.,1.),L*(.2+.68*cl)*(1.-.65*sk));}
  cc+=fl.rgb*fl.a*(.45+.55*r.y); col=mix(col,cc,smoothstep(.2,.7,m.g));}
 o=vec4(col,1.);}`;
  // a graphics card that gave out in the last day gets an easier job: fewer dots, and about 15 pictures a second
  const GPU = "sbx-soc-gpu"; let easy = false; try { easy = Date.now() - +localStorage.getItem(GPU) < 864e5; } catch (_) {}
  let K = easy ? 1 : 1.5;   // picture dots for each pitch unit; 2 (all the art has) while the camera is in close
  let gc = null, gl = null, U = null, T = [], now = null, art = null, asked = "", still = false;
  function engine() {
    if (gc) return;
    gc = document.createElement("canvas"); gc.width = Math.round(UW * K); gc.height = Math.round(UH * K);
    try {
      gl = gc.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return;
      const sh = (t, c) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      U = {}; for (const n of ["B", "M", "t", "lights", "cheer", "wave", "fon", "eq", "hj", "ef", "fl", "hc"]) U[n] = gl.getUniformLocation(pr, n);
      gl.uniform1i(U.B, 0); gl.uniform1i(U.M, 1);
      // a graphics restart: the still picture takes over (the lightest way to carry on), and a fresh engine is made the next time a skin is picked
      gc.addEventListener("webglcontextlost", () => { gl = null; try { localStorage.setItem(GPU, Date.now()); } catch (_) {} });
    } catch (e) { gl = null; console.warn("[Club Kit] pitch skin is showing without movement:", e.message); }
  }
  function tex(i, im) {
    gl.activeTexture(gl.TEXTURE0 + i); if (T[i]) gl.deleteTexture(T[i]); gl.bindTexture(gl.TEXTURE_2D, T[i] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  const ask = () => { if (O.skin && now !== O.skin && asked !== O.skin) { asked = O.skin; document.dispatchEvent(new CustomEvent("sbx-pitch-want", { detail: O.skin })); } };
  document.addEventListener("sbx-pitch-art", async (e) => {
    let a; try { a = JSON.parse(e.detail); } catch (_) { return; }
    if (!a || !SKINS[a.skin] || a.skin !== O.skin) return;
    const pic = (b64, type) => createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type }));
    try {
      const [b, m, p] = await Promise.all([pic(a.art, "image/jpeg"), pic(a.mask, "image/png"), pic(a.page, "image/jpeg")]);
      if (a.skin !== O.skin) return;
      if (gc && !gl) gc = null;
      engine(); art = { b, p };
      if (gl) { tex(0, b); tex(1, m); gl.uniform1f(U.lights, SKINS[a.skin].lights ? 1 : 0); }
      now = a.skin; asked = ""; born = 0; backdrop(true);
    } catch (err) { console.warn("[Club Kit] pitch skin could not be read:", err.message); asked = ""; }
  });

  // ── time: water and flags always, a cheer when a goal goes in, a wave round the stands now and then ──
  let born = 0, lastPaint = 0, t = 0, lastT = 0, cheerAt = -1e9, waveAt = 0, step = easy ? 60 : 30, slow = 0, lastCall = 0;
  function paint(n) {
    if (!gl) return;
    if (born && (n - lastPaint < step || still || calm.matches)) return;
    if (!born) { born = n; waveAt = n + 9000; }
    t += Math.min(100, n - lastPaint) / 1000; lastPaint = n;
    try {
      const m = window.soccer?.time; if (m > lastT && m - lastT < 2000) for (const g of window.soccer.goals || []) if (g.t > lastT && g.t <= m) { cheerAt = n; waveAt = n + 5000; } lastT = m || 0;
    } catch (_) {}
    const c = (n - cheerAt) / 1000, w = (n - waveAt) / 1000; if (w > 4.5) waveAt = n + 45000;
    gl.viewport(0, 0, gc.width, gc.height);
    if (full()) gl.disable(gl.SCISSOR_TEST); else { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(OX * K), 0, Math.ceil(PW * K), gc.height); }
    gl.uniform1f(U.t, t); gl.uniform1f(U.cheer, c < 5 ? Math.min(1, c * 3) * Math.min(1, 5 - c) : 0); gl.uniform1f(U.wave, w > 0 ? w * 520 - 250 : -9999);
    const fans = window.__sbxFans, loud = fans?.on && fans.ends ? 1 : 0; gl.uniform1f(U.fon, loud); gl.uniform4fv(U.fl, fans ? fans.flash : [0, 0, 0, 0]);   // soccer-fans.js says who sits where and how loud they are
    if (loud) { gl.uniform2fv(U.eq, fans.ends); gl.uniform4fv(U.ef, fans.far); gl.uniform3fv(U.hc, fans.col); gl.uniform2fv(U.hj, fans.jump); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // a slow computer: fewer pictures a second, and in the end a still one, so the match itself stays smooth
  function pace(n) {
    const gap = n - lastCall; lastCall = n; if (gap > 1000 || still) return;
    slow = slow * 0.97 + (gap > 45 ? 0.03 : 0); if (slow > 0.6) { slow = 0; if (step < 60) step = 90; else if (!window.__sbxPitchMove) still = true; }
  }
  const src = () => (gl ? gc : art.b), sk = () => (gl ? K : art.b.width / UW);

  // ── 🎥 follow the ball ── (Benton, Jan 1: "think about how follow the ball mode could smoothly work?")
  // SmallBall's camera chases the ball and is always a step behind it, so every pass is a tug. This one aims at the middle of the ball's road, a second
  // or so each way: it starts to move as the pass is hit and has no catching up to do. Everything after the pitch is drawn with the same numbers, so men, goals and picture move as one.
  // In full page the match window is as wide as the page while the height stays, so nobody vanishes at the old edges.
  const cam = { on: null, f: 0, from: 0, at: 0, t: 0, n: 0, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, oAt: -1e9 };
  const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, mid = (v, a, b) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
  const MEN = 114;   // numbers a moment in the tape: the ball's four, then five for each of 22 men
  const G = 50; let road = null, roadOf = "";   // the ball's road through the match, a point every 50 ms, in pitch units
  function spot(tp, ms) {
    const e = tp.times; let a = 0, b = e.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (e[m] <= ms) a = m; else b = m - 1; }
    const c = Math.min(e.length - 1, a + 1), F = tp.frames, dx = F[c * MEN] - F[a * MEN], dy = F[c * MEN + 1] - F[a * MEN + 1], far = Math.abs(dx) > 2500 || Math.abs(dy) > 2500;
    const k = !far && e[c] > e[a] ? Math.max(0, Math.min(1, (ms - e[a]) / (e[c] - e[a]))) : 0, y = (F[a * MEN + 1] + dy * k) / 100, n = (385 - y) / 385;
    return [474 + (F[a * MEN] + dx * k) / 100 * 8.650800588388504 * n, 411 - y * 0.6157 * 9.89736412686738 * n];
  }
  function build(tp) {
    const goals = window.soccer.goals || [], id = [tp.times.length, tp.times[tp.times.length - 1], goals.length].join(); if (road && road.tp === tp && roadOf === id) return;
    const N = Math.ceil(tp.times[tp.times.length - 1] / G) + 1, X = new Float32Array(N), Y = new Float32Array(N), cut = [];
    for (let i = 0; i < N; i++) {
      let ms = i * G; for (const g of goals) if (ms > g.t - 60 && ms < g.t + 3600) { ms = g.t - 60; break; }   // a goal: stay with the men who made it, not with the ball on its way back to the middle
      [X[i], Y[i]] = spot(tp, ms); if (i && Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) > 45) cut.push([i, X[i] - X[i - 1], Y[i] - Y[i - 1]]);
    }
    // where the ball is put somewhere else (kick-off, a corner), the camera glides over instead of cutting
    for (const [c, dx, dy] of cut) for (let q = -16; q < 16; q++) { const i = c + q; if (i < 0 || i >= N) continue; const w = ease((q + 16) / 32) - (q < 0 ? 0 : 1); X[i] += dx * w; Y[i] += dy * w; }
    road = { tp, X, Y, N, att: attacks(tp) }; roadOf = id;
  }
  const ball = (ms) => { const f = Math.max(0, Math.min(road.N - 1.001, ms / G)), i = Math.floor(f), k = f - i; return [road.X[i] + (road.X[i + 1] - road.X[i]) * k, road.Y[i] + (road.Y[i + 1] - road.Y[i]) * k]; };
  // Big moments only, as in baseball (Benton, Jan 1: "Yeah exctly"): the whole pitch shows until an attack gets near the goal. An attack = the ball in
  // the last third with the side going that way the last to touch it. A keeper holding it, or a defender winning it, ends it. Goals or not, they all count, so a zoom gives nothing away.
  /* attacks */
  function attacks(tp) {
    const T = tp.times, F = tp.frames, W = 114, M = tp.moments || [], out = []; let m = 0, last = -1, cur = null, lost = -1;
    for (let i = 0; i < T.length; i++) {
      const t = T[i], o = i * W, x = F[o] / 100;
      for (; m < M.length && M[m].t <= t; m++) { const k = M[m]; if (k.what === "got" || k.what === "kick" || k.what === "corner" || k.what === "goalkick" || k.what === "offside" || k.what === "throwin") last = k.home ? 0 : 1; else if (k.what === "start" || k.what === "stop") last = -1; if (k.what === "goal") { cur && (cur[1] = k.t + 3600); cur || out.push(cur = [k.t - 2500, k.t + 3600]); cur = null; last = -1; } }
      const right = F[o + 4] < F[o + 4 + 55] ? 0 : 1;   // who goes right: the side whose keeper stands on the left
      const near = Math.abs(x) > (cur ? 24 : 31) && last === (x > 0 ? right : 1 - right);
      if (near) { if (!cur) out.push(cur = [t, t]); cur[1] = t; lost = -1; } else if (cur) { if (lost < 0) lost = t; if (t - lost > 2000) { cur = null; lost = -1; } }
    }
    // a little early going in, a breath before going out, short ones left alone and close ones joined
    const J = []; for (const [a, b] of out) { if (b - a < 1300) continue; const q = J[J.length - 1]; if (q && a - 1000 - q[1] < 3500) q[1] = Math.max(q[1], b + 900); else J.push([a - 1000, b + 900]); }
    return J;
  }
  /* end attacks */
  const attack = (ms) => road.att.some(([a, b]) => ms >= a && ms < b);
  function aim(ms, x) {   // x = how fast the match is being watched
    build(window.soccer.tape); const S = 850 * Math.min(4, x); let X = 0, Y = 0, W = 0, far = 0, last = null;
    for (let i = -14; i <= 14; i++) { const d = i / 6, w = Math.exp(-d * d / 2), b = ball(ms + d * S); X += b[0] * w; Y += b[1] * w; W += w; if (last) far += Math.min(160, Math.hypot(b[0] - last[0], b[1] - last[1])) * w; last = b; }
    X /= W; Y /= W; far /= W;   // far: how much ground the ball covers. Long balls and quick watching get a wider view, a scramble in the box a closer one
    return [X, Y - 14, 1.92 - 0.42 * ease(far / 42) - 0.12 * Math.min(3, x - 1) + 0.12 * ease((Math.abs(X - 474) - 250) / 120)];
  }
  // part of the field is under the scoreboard or past the edge of the window: the close view centers on what shows
  let leanNow = 0;
  function lean(cv) {
    const r = cv.getBoundingClientRect(), a = Math.max(0, stuckTo - r.top), b = Math.max(0, r.bottom - innerHeight), to = a + b > r.height * 0.65 ? 0 : (a - b) / 2 * cv.height / (r.height || 1);
    return (leanNow += (to - leanNow) * 0.07);
  }
  function shoot(c, n) {   // sets the camera on SmallBall's canvas. Returns false when SmallBall's own view is right as it is
    const cv = c.canvas, wide = root.classList.contains("sbx-pfull"), ok = window.soccer?.tape?.times?.length > 1, ms = ok ? window.soccer.time : 0, sp = parseInt($("speed")?.textContent, 10) || 1;
    let want = false; if (innerWidth >= 900) { if (ok && O.near && sp <= 2) { build(window.soccer.tape); want = attack(ms); } } else want = $("follow")?.getAttribute("aria-pressed") === "true";   // a phone keeps SmallBall's own button: the whole pitch is too small there
    if (cam.on === null || n - cam.n > 1500) { cam.on = want; cam.f = cam.from = want ? 1 : 0; cam.at = -1e9; cam.oAt = -1e9; }
    if (want !== cam.on) { cam.on = want; cam.from = cam.f; cam.at = n; }
    const u = ease((n - cam.at) / 1300); cam.f = cam.from + ((cam.on ? 1 : 0) - cam.from) * u;
    root.classList.toggle("sbx-pclose", wide && (cam.on || cam.f > 0.03));
    const real = n - cam.n; cam.n = n;
    // the cue for a goal celebration: once, as the match passes the goal (not on a jump past it)
    if (ok && ms > cam.t && ms - cam.t < 1500) for (const g of window.soccer.goals || []) if (g.t > cam.t && g.t <= ms) window.dispatchEvent(new CustomEvent("sbx-soc-goal", { detail: JSON.stringify({ t: g.t, home: !!g.home, man: g.man }) }));
    if ((!wide && cam.f < 0.001) || !ok) { cam.t = ms; if (!wide) return false; cam.f = 0; }
    const fw = (wide ? cv.parentNode.clientWidth * cv.width / (cv.clientWidth || 1) : cv.width), base = fw / PW, low = Math.max(1, cv.height / UH / base);
    let x = 475.5, y = 325.5, z = 1;
    if (cam.f > 0) {
      let [ax, ay, az] = aim(ms, sp); if (low > 1.01) az += 0.25;   // a phone's square window
      const hh = cv.height / 2 / (base * az), hw = cv.width / 2 / (base * az), art0 = now && O.skin === now; ay = mid(ay - lean(cv) / (base * az), hh, UH - hh); ax = mid(ax, (art0 && wide ? -OX : 0) + hw, (art0 && wide ? UW - OX : PW) - hw);
      // a jump in the match (Next goal, the slider): glide there from where the camera is
      if (cam.z && Math.abs(ms - cam.t - 0) > 400 + real * sp * 2) { cam.ox = cam.x - ax; cam.oy = cam.y - ay; cam.oz = cam.z - az; cam.oAt = n; }
      const k = 1 - ease((n - cam.oAt) / 1100); cam.x = ax + cam.ox * k; cam.y = ay + cam.oy * k; cam.z = az + cam.oz * k;
      z = low > 1.01 && !wide ? cam.z : Math.exp(Math.log(cam.z) * cam.f); const g = z > 1.0001 && cam.z > 1.0001 && !(low > 1.01) ? (1 - 1 / z) / (1 - 1 / cam.z) : cam.f;
      x += (cam.x - x) * g; y += (cam.y - y) * g;
    } else cam.z = 0;
    cam.t = ms;
    const p = base * Math.max(z, cam.f > 0.5 ? low : 1), hh = cv.height / 2 / p; if (cam.f > 0) y = mid(y, hh, UH - hh);
    c.setTransform(p, 0, 0, p, cv.width / 2 - x * p, cv.height / 2 - y * p); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    const d = cv.width / (cv.clientWidth || 1); window.__sbxPitchCam = { scale: p / d, x: cv.clientWidth / 2 - x * p / d, y: cv.clientHeight / 2 - y * p / d, follow: cam.f };   // where the pitch is inside #stage, in page pixels
    return true;
  }
  function size() { const k = easy ? 1 : cam.f > 0 && wide() && step < 60 ? 2 : 1.5; if (k === K || !gc || !gl) return; K = k; gc.width = Math.round(UW * K); gc.height = Math.round(UH * K); lastPaint = 0; }
  // the pitch picture showing now, for the other soccer tools: k = its dots for each pitch unit, ox = how far the pitch starts from its left edge
  let own = null;
  // ── 🩹 the men come back after a graphics restart ── (Benton, Jan 2: "Graphics cut out and we lose the men on the field")
  // SmallBall paints its men, goals and its own pitch once, on hidden canvases, and copies from them. When the browser's graphics restart, those go blank
  // for good, while lines and names are drawn fresh. So: a copy in plain memory (about 16 MB in all) of each one the first time it is used, and a test canvas looked at once a second.
  const seen = new WeakSet(), copies = [], wait = []; let kept = 0, turn = 0; let probe = null, eye = null, healing = false;
  const look = (c, n = 16) => { eye || (eye = document.createElement("canvas")).setAttribute("width", 16); eye.height = 16; const g = eye.getContext("2d", { willReadFrequently: true }); g.clearRect(0, 0, 16, 16); g.imageSmoothingQuality = "high"; di.call(g, c, 0, 0, c.width, c.height, 0, 0, n, n); return g.getImageData(0, 0, n, n).data.some((v, i) => i % 4 === 3 && v); };
  function note(s, on) { if (!s || seen.has(s) || !(s instanceof HTMLCanvasElement) || !on.isConnected) return;   // only what goes straight onto the page: painting the grass takes dozens of scratch canvases
    seen.add(s); if (s !== gc && !s.isConnected && s.width * s.height > 64) wait.push([new WeakRef(s), performance.now() + 1200]); }
  function copy() {   // one at a time, a moment after it was first used, so the match never waits for it. Not ready yet: again in a second, for as long as it is used
    const now1 = performance.now(), i = healing ? -1 : wait.findIndex((w) => w[1] <= now1); if (i < 0) return;
    const [w] = wait.splice(i, 1), ref = w[0], c = ref.deref(); if (!c || c.isConnected) return; const px = c.width * c.height; if (px > 6e6 || kept + px > 1.5e7) return;
    try { if (look(c)) { copies.push({ ref, px, b: c.getContext("2d").getImageData(0, 0, c.width, c.height) }); kept += px; return; } } catch (_) {}
    if ((w[2] = (w[2] || 0) + 1) < 300) { w[1] = now1 + 1000; wait.push(w); }
  }
  async function heal() {
    if (healing) return; healing = true; console.warn("[Club Kit] the graphics restarted: painting the men and the pitch again");
    // a busy computer can take a while to get its graphics going again: keep at it until two looks in a row find nothing blank
    for (let n = 0, fine = 0; n < 90 && fine < 2; n++) {
      await new Promise((f) => setTimeout(f, n ? 700 : 0)); let bad = 0;
      for (let i = copies.length - 1; i >= 0; i--) { const { ref, b, px } = copies[i], c = ref.deref(); if (!c) { kept -= px; copies.splice(i, 1); continue; }
        try { if (look(c)) continue; bad++; if (c.width === b.width && c.height === b.height) c.getContext("2d").putImageData(b, 0, 0); } catch (_) {} }
      if (bad) try { backdrop(true); window.__sbxSmooth?.reset(); } catch (_) {}
      fine = bad ? 0 : fine + 1;
    }
    window.__sbxSmooth?.reset(); probe = null; healing = false;
  }
  setInterval(() => {
    if (document.hidden || healing) return; if (!copies.length) return;
    for (let i = copies.length - 1; i >= 0; i--) if (!copies[i].ref.deref()) { kept -= copies[i].px; copies.splice(i, 1); }   // an old match's sheets
    if (!probe) { probe = document.createElement("canvas"); probe.width = probe.height = 300; const g = probe.getContext("2d"); g.fillStyle = "#ffd23a"; g.fillRect(0, 0, 300, 300); return; }
    try { const c = copies[turn++ % copies.length].ref.deref(); if (!look(probe, 4) || (c && !look(c))) heal(); } catch (_) {}
  }, 1000);
  setInterval(copy, 250);
  window.__sbxPitchArt = () => (O.skin && now === O.skin && art ? { img: src(), k: sk(), ox: OX } : own && { img: own, k: own.width / PW, ox: 0 });
  window.__sbxPitchSkin = () => (O.skin && now === O.skin && art ? O.skin : "");
  CD.drawImage = function (s, ...a) {
    note(s, this.canvas);
    if (a.length !== 4 || a[2] !== PW || a[3] !== UH || this.canvas.id !== "stage") return di.call(this, s, ...a);
    own = s; const n = performance.now(), skin = O.skin && now === O.skin && art; let mine = false; if (use) try { mine = shoot(this, n); } catch (e) { if (!cam.bad) { cam.bad = 1; console.warn("[Club Kit] follow camera:", e.message); } }
    if (skin) {
      pace(n); size(); paint(n); const k = sk();
      if (mine && root.classList.contains("sbx-pfull")) {
        // the whole width, and on a very wide screen its mirror on each side, as the page behind it has
        for (const m of [-1, 1]) { this.save(); this.translate(m < 0 ? -OX + 0.5 : UW - OX - 0.5, 0); this.scale(-1, 1); di.call(this, src(), 0, 0, UW * k, UH * k, m < 0 ? 0 : -UW, 0, UW, UH); this.restore(); }
        di.call(this, src(), 0, 0, UW * k, UH * k, -OX, 0, UW, UH);
      } else di.call(this, src(), OX * k, 0, PW * k, UH * k, a[0], a[1], PW, UH);
    } else di.call(this, s, ...a);
    // other soccer tools can draw on the grass here, over the picture and under the men (pitch units, 951 x 651)
    for (const f of window.__sbxPitchUnder || []) { this.save(); try { f(this); } catch (_) {} this.restore(); }
  };

  // ── full page: the same picture behind everything ──
  let back = null, was = "";
  function backdrop(fresh) {
    const go = full() && now === O.skin && !!art && showing();
    root.classList.toggle("sbx-pfull", go);
    if (!go) { if (back) { back.remove(); back = null; was = ""; } root.classList.remove("sbx-pclose"); return; }
    if (fresh && back) { back.remove(); back = null; was = ""; }
    if (!back) {
      back = document.createElement("div"); back.id = "sbx-pitchpage"; back.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 3; i++) { const c = document.createElement("canvas"); c.width = c.height = 1; back.append(c); }
      back.style.background = SKINS[now].ground; document.body.prepend(back);
    }
    const f = $("stage").parentNode.getBoundingClientRect(), pw0 = root.clientWidth; if (!f.width) return;
    const k = f.width / PW, x = f.left + scrollX, y = f.top + scrollY, h = document.body.offsetHeight + document.body.offsetTop, key = [k, x, y, h, pw0].map((v) => v.toFixed(1)).join();
    if (key === was) return; was = key;
    back.style.height = h + "px"; root.style.setProperty("--sbx-pw", pw0 + "px");
    const at = (el, l, tp, w, hh, tf) => { el.style.cssText = `left:${l}px;top:${tp}px;width:${w}px;height:${hh}px;${tf || ""}`; }, pw = 1700 * k, px = x - (OX + 90.5) * k, py = y - 300 * k, ph = 1251 * k, [a, b, c] = back.children;
    // the two mirrored ends are only painted on a window wide enough to show them: each picture is a big bite of the graphics card
    for (const [el, on] of [[a, 1], [b, px > 0], [c, px + pw < pw0]]) if (on && el.width < 2) { el.width = art.p.width; el.height = art.p.height; di.call(el.getContext("2d"), art.p, 0, 0); }
    at(a, px, py, pw, ph); at(b, px - pw + 1, py, pw, ph, "transform:scaleX(-1)"); at(c, px + pw - 1, py, pw, ph, "transform:scaleX(-1)");
  }

  // ── the scoreboard stays in view ── (Benton, Jan 2: "Scoreboard should scroll with the page but stop when you get to the field. Like its fixed so you can always see it")
  // It goes up with the page and stops at the top of the window, for as long as it only hides the stands. Once it would reach the men it moves on with the
  // page, and one thin row with the score takes over until the field is gone. SmallBall's own boxes stay where they are in the page.
  let stuckTo = 0, thin = null, said = "", vars = "", due = 0;
  function stick() {
    due = 0; const m = $("match"), score = m && m.querySelector(":scope>.score"), field = m && m.querySelector(":scope>.field"), go = !!field && !!score && showing();
    root.classList.toggle("sbx-pstick", go && use); if (!go || !use) { stuckTo = 0; root.classList.remove("sbx-pthinon"); if (thin) thin.hidden = true; return; }
    const tick = m.querySelector(":scope>.ticker"), bar = root.classList.contains("sbx-pfull") ? m.querySelector(":scope>.bar") : null, a = score.offsetHeight, b = tick ? tick.offsetHeight : 0, all = a + b + (bar ? bar.offsetHeight : 0);
    const f = field.getBoundingClientRect(), st = Math.min(0, Math.round(f.top + f.height * (wide() ? 0.33 : 0.1) - all)), v = [st, st + a, st + a + b].join();
    if (v !== vars) { vars = v; root.style.setProperty("--sbx-s0", st + "px"); root.style.setProperty("--sbx-s1", st + a + "px"); root.style.setProperty("--sbx-s2", st + a + b + "px"); }
    const row = st < -6 && f.bottom > 110;
    if (row && !thin) {
      thin = document.createElement("div"); thin.id = "sbx-pthin"; thin.setAttribute("aria-hidden", "true"); thin.title = "Back to the scoreboard";
      thin.innerHTML = '<i></i><span></span><b></b><em></em><b></b><span></span><i></i>'; thin.addEventListener("click", () => scrollTo({ top: scrollY + m.getBoundingClientRect().top - 8, behavior: calm.matches ? "auto" : "smooth" })); document.body.append(thin);
    }
    if (thin) thin.hidden = !row; root.classList.toggle("sbx-pthinon", row); stuckTo = row ? 36 : Math.max(0, Math.min(all + st, f.top)); if (f.top >= all) stuckTo = 0;
    if (row) {
      const x = (i) => $(i)?.textContent || "", w = [x("hn"), x("hs"), x("clock") + (/^\d/.test(x("half")) ? " · " + x("half") : x("half") ? " · " + x("half") : ""), x("vs"), x("vn"), $("hnc")?.style.background, $("vnc")?.style.background], k = w.join("|") + Math.round(f.left) + wide();
      if (k !== said) { said = k; const [c0, hn, hs, ck, vs, vn, c1] = thin.children; hn.textContent = w[0]; hs.textContent = w[1]; ck.textContent = w[2]; vs.textContent = w[3]; vn.textContent = w[4]; c0.style.background = w[5]; c1.style.background = w[6]; const r = m.getBoundingClientRect(); thin.style.left = (wide() ? r.left : 0) + "px"; thin.style.width = wide() ? r.width + "px" : "100%"; }
    }
  }
  const soon = () => { if (!due) due = requestAnimationFrame(stick); };

  // ── the buttons ──
  const CSS = `#sbx-pitchpage{position:absolute;left:0;top:0;width:100%;z-index:-1;overflow:hidden;pointer-events:none}
#sbx-pitchpage canvas{position:absolute;max-width:none}
html.sbx-pstick #match>.score,html.sbx-pstick #match>.ticker,html.sbx-pfull.sbx-pstick #match>.bar{position:sticky;z-index:6}
html.sbx-pstick #match>.score{top:var(--sbx-s0,0)}html.sbx-pstick #match>.ticker{top:var(--sbx-s1,0)}html.sbx-pfull.sbx-pstick #match>.bar{top:var(--sbx-s2,0);z-index:7}
html.sbx-pthinon #match>.score,html.sbx-pthinon #match>.ticker,html.sbx-pfull.sbx-pthinon #match>.bar{opacity:0;pointer-events:none}
#sbx-pthin{position:fixed;top:0;z-index:60;box-sizing:border-box;height:36px;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 12px;background:#13204a;color:#fff;font:700 14px/1 Arial,sans-serif;border-radius:0 0 10px 10px;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:pointer;white-space:nowrap}
#sbx-pthin[hidden]{display:none}#sbx-pthin i{width:14px;height:14px;border-radius:50%;flex:none}#sbx-pthin span{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}#sbx-pthin span:first-of-type{text-align:right;order:0}#sbx-pthin i:first-child{order:-1}
#sbx-pthin b{font-size:20px;color:#ffd34d}#sbx-pthin em{font-style:normal;font-size:13px;color:#dce7ff}
.sbx-pgrp{display:inline-flex;align-items:center;gap:4px}
#match .bar .sbx-pgrp button{min-width:0}
/* one slim row: play, speed, the slider, next goal, Options. The rest waits under Options */
#match>.bar.sbx-pbar.sbx-pbar{background:#13204a!important;color:#dce7ff;border:0!important;border-top:1px solid rgba(255,255,255,.12)!important;gap:4px 8px;padding:5px 12px!important;align-items:center}
#match>.bar.sbx-pbar.sbx-pbar button{background:transparent!important;border:0!important;box-shadow:none!important;text-shadow:none!important;color:#c6d0ee!important;font:600 13px/1 Arial,sans-serif!important;letter-spacing:0;text-transform:none;min-width:0!important;min-height:32px;padding:0 8px!important;border-radius:7px;white-space:nowrap}
#match>.bar.sbx-pbar.sbx-pbar button:hover{background:rgba(255,255,255,.1)!important;color:#fff!important}
#match>.bar.sbx-pbar.sbx-pbar button:focus-visible,#match>.bar.sbx-pbar.sbx-pbar select:focus-visible{outline:2px solid #f5b301;outline-offset:1px}
#match>.bar.sbx-pbar.sbx-pbar>#play{width:34px;height:34px;min-height:34px;padding:0!important;border-radius:50%!important;background:#c8141d!important;font-size:0!important;display:inline-flex;align-items:center;justify-content:center;flex:none}
#match>.bar.sbx-pbar.sbx-pbar>#play:hover{background:#e0262b!important}
#play::before{display:none}.sbx-pbar>#play::before{content:"";display:block;width:12px;height:13px;margin-left:2px;background:#fff;clip-path:polygon(0 0,100% 50%,0 100%)}
.sbx-pbar>#play[data-go="1"]::before{margin:0;clip-path:none;background:linear-gradient(90deg,#fff 36%,transparent 36% 64%,#fff 64%)}
#match>.bar.sbx-pbar #sbx-pspeed{gap:0;background:rgba(255,255,255,.08);border-radius:8px;padding:2px}#sbx-pspeed .l{display:none}
#match>.bar.sbx-pbar.sbx-pbar #sbx-pspeed button{min-height:26px;padding:0 7px!important;border-radius:6px;font-size:12px!important}
#match>.bar.sbx-pbar.sbx-pbar #sbx-pspeed button[aria-pressed=true]{background:#f5b301!important;color:#111!important}
#match>.bar.sbx-pbar>.seek{order:1;flex:1 1 200px;height:32px}#match>.bar.sbx-pbar>.seek input{height:32px}#match>.bar.sbx-pbar #marks,#match>.bar.sbx-pbar #sbx-sbdots{top:1px}
#match>.bar.sbx-pbar>#next{order:2}#match>.bar.sbx-pbar>#follow{order:3}#match>.bar.sbx-pbar>#sbx-pmoreb{order:4}
#sbx-pmoreb::after{content:"";display:inline-block;width:6px;height:6px;margin:0 2px 2px 7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}#sbx-pmoreb[aria-expanded=true]::after{transform:rotate(-135deg);margin-bottom:-1px}
#sbx-pmore{order:9;flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:2px;border-top:1px solid rgba(255,255,255,.12);padding-top:4px}#sbx-pmore[hidden]{display:none}
#match>.bar.sbx-pbar #sbx-pmore .sbx-pgrp,#match .bar .sbx-pgrp#sbx-sc-slot{display:contents}
#match>.bar.sbx-pbar.sbx-pbar.sbx-pbar #sbx-pmore button{padding:0 9px!important;font-size:13px!important}
#sbx-pmore button::before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;box-sizing:border-box;border:1.5px solid #7f83b9;vertical-align:0}#sbx-pmore button[aria-pressed=true]::before{background:#f5b301;border-color:#f5b301}
#match>.bar.sbx-pbar.sbx-pbar #sbx-pmore button[aria-pressed=true]{color:#fff!important}
#sbx-goalsb{order:1}#sbx-fans-fire{order:2}#sbx-fans-fans{order:3}#sbx-boothb{order:4}
#match>.bar.sbx-pbar.sbx-pbar select{order:-1;background:#22336a!important;color:#fff!important;border:1px solid #40528c!important;min-height:30px;padding:3px 8px;margin-right:6px;border-radius:7px;font:600 13px Arial,sans-serif;max-width:200px}
@media (max-width:899px){#match>.bar.sbx-pbar>.seek{order:-1;flex-basis:100%}#match>.bar.sbx-pbar.sbx-pbar button{min-height:40px}#match>.bar.sbx-pbar.sbx-pbar>#play{width:40px;height:40px}#match>.bar.sbx-pbar.sbx-pbar #sbx-pspeed button{min-height:34px;padding:0 9px!important}#match>.bar.sbx-pbar>#backtomatches{display:none}#match>.bar.sbx-pbar.sbx-pbar select{min-height:38px;max-width:none}}
#match .bar.sbx-pbar #speed{display:none}
@media (min-width:900px){#match .bar.sbx-pbar #follow{display:none}}
html.sbx-pfull #match>#sbx-cast.over{transition:opacity .35s,visibility .35s}html.sbx-pclose #match>#sbx-cast.over{opacity:0;visibility:hidden}
html.sbx-pfull.sbx-pfull,html.sbx-pfull.sbx-pfull body,html.sbx-pfull.sbx-pfull main.wrap,html.sbx-pfull.sbx-pfull main#view,html.sbx-pfull.sbx-pfull main#match{background:transparent!important}
html.sbx-pfull body{position:relative}
html.sbx-pfull.sbx-pfull header.top{background:#fff!important}
html.sbx-pfull.sbx-pfull[data-theme=dark] header.top{background:var(--panel,#0f1a3a)!important}
html.sbx-pfull.sbx-pfull #w-title.page{background:transparent!important;color:#fff!important;text-shadow:0 2px 3px rgba(0,0,0,.75),0 0 14px rgba(0,0,0,.45)!important}
html.sbx-pfull.sbx-pfull #w-title.page>em{color:#ffd34d!important}
html.sbx-pfull #w-title.page>:not(em){text-shadow:none!important}
html.sbx-pfull #match:not([hidden]){display:flex;flex-direction:column}
html.sbx-pfull #match>*{order:5}html.sbx-pfull #match>.score{order:1}html.sbx-pfull #match>.ticker{order:2}html.sbx-pfull #match>.bar{order:3}html.sbx-pfull #match>.field{order:4}
html.sbx-pfull #match>.bar{border-radius:0!important}
html.sbx-pfull #match>.field{background:transparent;overflow:visible}
html.sbx-pfull #match>.field #stage{position:absolute;top:0;left:calc(50% - var(--sbx-pw,100%)/2);width:var(--sbx-pw,100%);max-width:none;height:100%}
html.sbx-pfull #match>.field>:not(#stage){z-index:1}
html.sbx-pfull #match>.bar{position:relative;z-index:1}
html.sbx-pfull #match>.bar::before,html.sbx-pfull #match>.field::after{content:"";position:absolute;left:calc(50% - var(--sbx-pw,100%)/2);width:var(--sbx-pw,100%);background:#13204a;opacity:0;transition:opacity .9s;pointer-events:none}
html.sbx-pfull #match>.bar::before{top:-1px;bottom:0;z-index:-1}
html.sbx-pfull #match>.field::after{top:100%;height:10px}
html.sbx-pclose #match>.bar::before,html.sbx-pclose #match>.field::after{opacity:1}
html.sbx-pfull.sbx-pfull #match>.below{background:var(--panel,#fff)!important;border-radius:12px;padding:16px 18px;margin-top:150px}
html.sbx-pfull.sbx-pfull footer{background:var(--panel,#fff)!important}`;
  const grp = (id, label, items, on, pick) => {
    const g = document.createElement("span"); g.className = "sbx-pgrp"; g.id = id; g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    const l = document.createElement("span"); l.className = "l"; l.textContent = label; g.append(l);
    for (const [v, n, tip] of items) { const b = document.createElement("button"); b.type = "button"; b.dataset.v = v; b.textContent = n; if (tip) b.title = tip; b.onclick = () => { pick(v); draw(); }; g.append(b); }
    g.mark = () => { for (const b of g.querySelectorAll("button")) { const p = String(on(b.dataset.v)); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); } };
    return g;
  };
  // SmallBall's one speed button goes round 1, 2, 4, 8. These press it until it says what you picked.
  const spd = (v) => { const b = $("speed"); for (let i = 0; i < 4 && b && b.textContent !== v; i++) b.click(); };
  const slot = document.createElement("span"); slot.id = "sbx-sc-slot"; slot.className = "sbx-pgrp";   // other soccer tools put their own small buttons here
  let gS = null, gP = null, gF = null, gN = null, more = null, moreb = null;
  function draw() {
    const bar = document.querySelector("#match > .bar"); if (!bar || !showing()) { backdrop(); stick(); return; }
    if (!$("sbx-pitch-css")) { const s = document.createElement("style"); s.id = "sbx-pitch-css"; s.textContent = CSS; document.head.append(s); }
    if (!use) { if (slot.parentNode !== bar) bar.append(slot); return; }
    if (!gP) {
      gS = grp("sbx-pspeed", "Speed", ["1×", "2×", "4×", "8×"].map((v) => [v, v]), (v) => $("speed")?.textContent === v, spd);
      gP = grp("sbx-pitch", "Pitch", []);   // a pick list: seven pitches don't fit on one row
      const sel = document.createElement("select"); sel.setAttribute("aria-label", "Pitch"); sel.title = "Pick the pitch";
      for (const [k, n] of [...Object.entries(SKINS).map(([k, s]) => [k, s.n]), ["", "SmallBall's own"]]) sel.append(new Option("Pitch: " + n, k));
      sel.onchange = () => { O.skin = sel.value; still = false; slow = 0; step = 30; keep(); ask(); draw(); }; gP.firstChild.remove(); gP.append(sel); gP.mark = () => { if (sel.value !== O.skin) sel.value = O.skin; };
      gF = grp("sbx-pfullb", "", [["1", "Full page", "The picture behind the whole page, or only in the match window"]], () => O.full, () => { O.full = !O.full; keep(); }); gF.firstChild.remove(); gF.setAttribute("aria-label", "Full page");
      gN = grp("sbx-pnear", "", [["1", "Attack zoom", "The whole pitch, and in close when an attack gets near the goal. Not above 2×."]], () => O.near, () => { O.near = !O.near; keep(); }); gN.firstChild.remove(); gN.setAttribute("aria-label", "Camera");
      gF.querySelector("button").addEventListener("click", () => { born = 0; });
      // everything that isn't play, speed or the slider waits under one button (Benton, Jan 2: "nice and pretty or minimally invasiv")
      more = document.createElement("div"); more.id = "sbx-pmore"; more.setAttribute("role", "group"); more.setAttribute("aria-label", "Match options"); more.append(gP, gF, gN, slot);
      moreb = document.createElement("button"); moreb.type = "button"; moreb.id = "sbx-pmoreb"; moreb.textContent = "Options"; moreb.title = "Pitch, camera, SmallCast, goals and sound"; moreb.setAttribute("aria-controls", "sbx-pmore"); moreb.onclick = () => { O.more = !O.more; keep(); draw(); };
    }
    if (gS.parentNode !== bar) { $("speed").after(gS); bar.append(moreb, more); bar.classList.add("sbx-pbar"); }
    if (more.hidden === O.more) more.hidden = !O.more; moreb.setAttribute("aria-expanded", String(O.more));
    { const pl = $("play"), go = /pause/i.test(pl.textContent) ? "1" : "0"; if (pl.dataset.go !== go) pl.dataset.go = go; pl.setAttribute("aria-label", pl.textContent); pl.title = pl.textContent; }
    const live = $("speed").hidden; if (gS.hidden !== live) { gS.hidden = live; gS.style.display = live ? "none" : ""; }
    if (gN.hidden === wide()) { gN.hidden = !wide(); gN.style.display = wide() ? "" : "none"; }
    const nf = !O.skin || !wide(); if (gF.hidden !== nf) { gF.hidden = nf; gF.style.display = nf ? "none" : ""; }
    gS.mark(); gP.mark(); gF.mark(); gN.mark(); ask(); backdrop(); stick();
  }
  const go = () => { draw(); addEventListener("hashchange", () => setTimeout(draw, 50)); addEventListener("resize", draw); addEventListener("scroll", soon, { passive: true }); document.addEventListener("click", () => setTimeout(draw, 0)); setInterval(() => { if (!document.hidden) draw(); }, 400); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", go); else go();
})();

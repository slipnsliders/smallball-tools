// The park behind a replay, with its crowd and water moving if the browser can: the tour's livepark.js, used the same way as in ../play/app.mjs (dress, alive)
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export async function dress(cv, pic, name) {
  if (calm || !name) return () => {};
  try {
    const x = cv.getContext("webgl2", { alpha: false }); if (!x) return () => {}; if (!window.__sbxLive) { window.__sbxTour = true; await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "../../assets/livepark.js?v=1"; s.onload = ok; s.onerror = no; document.head.append(s); }); } const LV = window.__sbxLive; if (!LV) return () => {};
    const sh = (t, c) => { const q = x.createShader(t); x.shaderSource(q, c); x.compileShader(q); return q; }, g = x.createProgram(); x.attachShader(g, sh(x.VERTEX_SHADER, "#version 300 es\nin vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}")); x.attachShader(g, sh(x.FRAGMENT_SHADER, "#version 300 es\nprecision mediump float;in vec2 u;out vec4 o;uniform sampler2D t;void main(){o=vec4(texture(t,u).rgb,1);}"));
    x.linkProgram(g); x.useProgram(g); x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW); const a = x.getAttribLocation(g, "p"); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
    if (!pic.complete) await new Promise((ok, no) => { pic.addEventListener("load", ok); pic.addEventListener("error", no); }); const W = 1200, H = Math.round(W * pic.naturalHeight / pic.naturalWidth), c = document.createElement("canvas"); c.width = cv.width = W; c.height = cv.height = H; const q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(pic, 0, 0, W, H); const d = q.getImageData(0, 0, W, H), t = x.createTexture();
    x.bindTexture(x.TEXTURE_2D, t); for (const [k, v] of [[x.TEXTURE_MIN_FILTER, x.LINEAR], [x.TEXTURE_MAG_FILTER, x.LINEAR], [x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE], [x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE]]) x.texParameteri(x.TEXTURE_2D, k, v); LV.n = 0; x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, W, H, 0, x.RGBA, x.UNSIGNED_BYTE, new Uint8Array(d.data.buffer)); let on = true;
    (async () => { for (let k = 0; k < 60; k++) { if (LV.state === "on" && LV.n > 2 && LV.park === name) { cv.hidden = false; return; } await new Promise((y) => setTimeout(y, 250)); } on = false; })();
    return (cheer) => { if (!on || document.hidden) return; if (cheer) return LV.doCheer(); x.viewport(0, 0, cv.width, cv.height); x.bindTexture(x.TEXTURE_2D, t); x.drawArrays(x.TRIANGLES, 0, 3); };
  } catch (e) { console.warn("Replay: still park", e); return () => {}; }
}

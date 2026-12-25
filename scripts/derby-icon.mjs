// The SmallBall Derby app icon, drawn from the game's own player: node scripts/derby-icon.mjs → docs/derby/img/app-*.png
import fs from "fs"; import http from "http"; import path from "path"; import { createRequire } from "module";
const pw = createRequire("/opt/node-tools/node_modules/x")("playwright"), TY = { ".mjs": "text/javascript", ".json": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join("docs", q.url.split("?")[0]); if (q.url === "/font") return r.end(fs.readFileSync("discord-bot/art/AlfaSlabOne-Regular.ttf")); if (q.url === "/x") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<body>"); } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TY[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : d); }); }); await new Promise((r) => srv.listen(0, r));
const b = await pw.chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/x`);
const pics = await p.evaluate(async () => {
  const K = await import("/derby/kit.mjs?v=16"); await K.loadMen(); const slab = new FontFace("Slab", "url(/font)"); await slab.load(); document.fonts.add(slab); const im = K.paint(240, 56, 1, true), out = {};
  const c = document.createElement("canvas"), x = c.getContext("2d"), T = 7, star = (cx, cy, R, r, n = 5, a = -Math.PI / 2) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r : R, t = a + i * Math.PI / n; x.lineTo(cx + Math.cos(t) * q, cy + Math.sin(t) * q); } x.closePath(); };
  c.width = c.height = 1024; const bg = x.createRadialGradient(512, 440, 60, 512, 512, 760); bg.addColorStop(0, "#5cc3ff"); bg.addColorStop(1, "#1559c0"); x.fillStyle = bg; x.fillRect(0, 0, 1024, 1024);
  x.save(); x.translate(512, 470); x.fillStyle = "rgba(255,255,255,.2)"; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(-120, -900); x.lineTo(120, -900); x.fill(); } x.restore();
  x.lineJoin = "round"; star(512, 470, 400, 205); x.lineWidth = 58; x.strokeStyle = "#0e1b33"; x.stroke(); x.fillStyle = "#f2b705"; x.fill(); star(512, 470, 330, 170); x.fillStyle = "#ffd84a"; x.fill();   // a big gold star
  K.man(x, im, "swing", 34, 520, 770, 15);   // the player, at the end of a big swing
  const ball = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, T); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 16; x.strokeStyle = "#0e1b33"; x.stroke(); x.save(); x.clip(); x.lineWidth = 9; x.strokeStyle = "#d42a38"; for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * r * 1.25, cy, r * .85, 0, T); x.stroke(); } x.restore(); }; ball(806, 236, 78);
  x.beginPath(); x.roundRect(112, 742, 800, 170, 44); x.lineWidth = 34; x.strokeStyle = "#0e1b33"; x.stroke(); x.fillStyle = "#c8102e"; x.fill();   // the name, on a ribbon
  x.font = "400 156px Slab"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 26; x.strokeStyle = "#0e1b33"; x.strokeText("DERBY", 512, 832, 720); x.fillStyle = "#fff"; x.fillText("DERBY", 512, 832, 720);
  for (const s of [180, 192, 512]) { const o = document.createElement("canvas"); o.width = o.height = s; const y = o.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(c, 0, 0, s, s); out[s] = o.toDataURL("image/png"); } return out;
});
fs.mkdirSync("docs/derby/img", { recursive: true }); for (const s in pics) fs.writeFileSync(`docs/derby/img/app-${s}.png`, Buffer.from(pics[s].split(",")[1], "base64"));
await b.close(); srv.close();

// 🎲 Try a game (smallball.club/simcup/play/): writes docs/simcup/play/parks.json, SmallBall's twelve parks as the Sim Cup dresses them: the picture, where
// home, first and third are on it, and the wall (foot and top). Measurements: docs/skins/builder/parks.js.
//   node scripts/simcup-play-parks.mjs
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), box = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, "docs/skins/builder/parks.js"), "utf8"), box); const P = box.window.SB_PARKS;
// SmallBall park: [name, picture from docs/, living park id or ""]
const PICKS = { 2: ["Modern League Park", "skins/live/league/park.webp", "league"], 3: ["Modern Training Field", "simcup/play/parks/training.jpg", ""], 4: ["Modern Homerun", "skins/live/homerun/park.webp", "homerun"], 5: ["Modern World Park", "hit/parks/world.jpg", ""],
  6: ["Monsters of the Park", "skins/live/monsters/park.webp", "monsters"], 7: ["Modern Brickyard", "skins/live/brickyard/park.webp", "brickyard"], 8: ["Modern Alice’s Park", "skins/live/alice/park.webp", "alice"], 9: ["If You Build It", "skins/live/corn/park.webp", "corn"],
  10: ["Modern Letterbox Park", "skins/live/letterbox/park.webp", "letterbox"], 11: ["Modern Jurassic Park", "hit/parks/dino.jpg", ""], 12: ["Modern Ocean Park", "skins/live/ocean/park.webp", "ocean"], 13: ["Modern Centennial Park", "skins/live/centennial/park.webp", "centennial"] };
const thin = (L) => { if (L.length < 3) return L; const [a, b] = [L[0], L[L.length - 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, at = 0; L.forEach((p, i) => { const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / n; if (d > m) { m = d; at = i; } }); return m <= 1.5 ? [a, b] : [...thin(L.slice(0, at + 1)).slice(0, -1), ...thin(L.slice(at))]; };
const r = (L) => L.map((p) => p.map(Math.round)), out = {};
for (const [n, [name, pic, live]] of Object.entries(PICKS)) { const p = P[n]; if (!fs.existsSync(path.join(root, "docs", pic))) throw new Error("no picture " + pic); out[n] = { name, pic, live, w: p.w, h: p.h, home: p.home, b1: p.b1, b3: p.b3, foot: r(thin(p.wall.map((q) => [q[0], q[1]]))), top: r(thin(p.wall.map((q) => [q[0], q[2]]))) }; }
fs.writeFileSync(path.join(root, "docs/simcup/play/parks.json"), JSON.stringify(out).replace(/"(\d+)":\{"name"/g, '\n"$1":{"name"') + "\n"); console.log(Object.keys(out).length + " parks");

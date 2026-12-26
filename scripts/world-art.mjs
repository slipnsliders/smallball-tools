// 🌍 Draws the country pictures for the Around the World cards (docs/cards/img/world/<a2>.webp): each country's outline filled with its
// own flag, with a white sticker edge. Outlines: Natural Earth (public domain) through world-atlas. Flags: flag-icons (MIT). A country too
// small or too old to have an outline gets its flag on a round badge. Only needed again when SmallBall adds a country:
//   npm i --prefix /tmp/wa world-atlas topojson-client d3-geo i18n-iso-countries flag-icons
//   node scripts/world-art.mjs /tmp/wa [a2 ...]        (needs playwright and Chrome)
import fs from "fs"; import { createRequire } from "module";
const dir = process.argv[2], only = process.argv.slice(3), R = createRequire(dir + "/x.js"), { chromium } = createRequire(import.meta.url)("playwright");
const { feature } = R("topojson-client"), iso = R("i18n-iso-countries"), OUT = "docs/cards/img/world/", names = JSON.parse(fs.readFileSync("docs/challenges/map.json", "utf8")).names;
const { geoMercator, geoAzimuthalEqualArea, geoPath, geoCentroid, geoArea } = R("d3-geo");
const T = JSON.parse(fs.readFileSync(dir + "/node_modules/world-atlas/countries-10m.json", "utf8")), F = {};
for (const f of feature(T, T.objects.countries).features) { const a = f.id != null && iso.numericToAlpha2(String(f.id).padStart(3, "0")); if (a) F[a.toLowerCase()] = f; else if (f.properties.name === "Kosovo") F.xk = f; }
const parts = (f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((c) => ({ type: "Feature", geometry: { type: "Polygon", coordinates: c } }));
const join = (L) => ({ type: "Feature", geometry: { type: "MultiPolygon", coordinates: L.map((p) => p.geometry.coordinates) } });
const inBox = (a, x0, y0, x1, y1) => join(parts(F[a]).filter((p) => { const [x, y] = geoCentroid(p); return x > x0 && x < x1 && y > y0 && y < y1; }));
Object.assign(F, { gf: inBox("fr", -56, 1, -50, 7), gp: inBox("fr", -62, 15.7, -60.9, 16.6), mq: inBox("fr", -61.4, 14.2, -60.6, 15.1), re: inBox("fr", 54, -22, 57, -20), yt: inBox("fr", 44, -14, 46, -12), sj: inBox("no", 5, 74, 35, 82), fx: F.fr, tp: F.tl, zr: F.cd, yu: F.rs && join([...parts(F.rs), ...parts(F.me)]) });
// the main land only where far-off islands would shrink it to nothing: keep parts near the biggest one
function near(f) { const L = parts(f).map((p) => ({ p, a: geoArea(p), c: geoCentroid(p) })).sort((x, y) => y.a - x.a), m = L[0]; if (!m) return null; const span = Math.sqrt(m.a) * 57.3, dx = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  return join(L.filter((x) => x === m || x.a > m.a * 0.25 || Math.hypot(dx(x.c[0], m.c[0]) * Math.cos(m.c[1] * Math.PI / 180), x.c[1] - m.c[1]) < Math.max(1.2, span * 1.1)).map((x) => x.p)); }
const BADGE = ["mv", "vi", "cv", "km", "gg", "ag", "vg", "vc"];   // specks of islands: the flag on a badge reads better
const OWN = { yu: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><path fill="#003893" d="M0 0h640v160H0z"/><path fill="#fff" d="M0 160h640v160H0z"/><path fill="#de0000" d="M0 320h640v160H0z"/></svg>',
  an: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><path fill="#fff" d="M0 0h640v480H0z"/><path fill="#dc171d" d="M260 0h120v480H260z"/><path fill="#012a87" d="M0 160h640v160H0z"/><g fill="#fff" font-size="70" text-anchor="middle"><text x="320" y="222">★</text><text x="240" y="262">★</text><text x="400" y="262">★</text><text x="275" y="310">★</text><text x="365" y="310">★</text></g></svg>' };
const flag = (a) => OWN[a] || fs.readFileSync(`${dir}/node_modules/flag-icons/flags/4x3/${({ fx: "fr", tp: "tl", zr: "cd" })[a] || a}.svg`, "utf8");
const br = await chromium.launch(), pg = await br.newPage(); await pg.setContent("<body></body>"); fs.mkdirSync(OUT, { recursive: true }); let n = 0, size = 0; const disc = [];
for (const a of Object.keys(names).filter((x) => !only.length || only.includes(x))) {
  let d = "", box = null; const f = !BADGE.includes(a) && F[a] && near(F[a]);
  if (f && f.geometry.coordinates.length) { const c = geoCentroid(f), pr = (Math.abs(c[1]) > 58 ? geoAzimuthalEqualArea() : geoMercator()).rotate([-c[0], Math.abs(c[1]) > 58 ? -c[1] : 0]).fitExtent([[22, 22], [498, 398]], f), p = geoPath(pr); d = p(f); const b = p.bounds(f); box = [b[0][0], b[0][1], b[1][0] - b[0][0], b[1][1] - b[0][1]]; if (p.area(f) < 5500) d = ""; }
  if (!d) disc.push(a);
  const url = await pg.evaluate(async ({ d, box, flag, a }) => {
    const im = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent(flag.replace(/<svg /, '<svg width="640" height="480" ')); await im.decode();
    const c = document.createElement("canvas"); c.width = 520; c.height = 420; const x = c.getContext("2d"); let P, b = box;
    if (d) P = new Path2D(d); else { P = new Path2D(); P.arc(260, 210, 165, 0, 7); b = [95, 45, 330, 330]; }
    x.lineJoin = "round"; x.strokeStyle = "#fff"; x.lineWidth = 17; x.stroke(P); x.fillStyle = "#fff"; x.fill(P);
    const s = Math.max(b[2] / 640, b[3] / 480), w = 640 * s, h = 480 * s; x.save(); x.clip(P); x.drawImage(im, b[0] + (b[2] - w) / 2, b[1] + (b[3] - h) / 2, w, h);
    const g = x.createLinearGradient(0, b[1], b[2] * 0.4, b[1] + b[3]); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,0,30,.24)"); x.fillStyle = g; x.fillRect(b[0], b[1], b[2], b[3]); x.restore();
    x.lineWidth = 1.6; x.strokeStyle = "rgba(10,20,45,.6)"; x.stroke(P);
    return c.toDataURL("image/webp", 0.82);
  }, { d, box, flag: flag(a), a });
  const B = Buffer.from(url.split(",")[1], "base64"); fs.writeFileSync(OUT + a + ".webp", B); n++; size += B.length;
}
await br.close(); console.log(`${n} countries, ${Math.round(size / 1024)} KB. On a round badge: ${disc.join(" ")}`);

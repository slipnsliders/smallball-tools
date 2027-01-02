// ✨ The foils rare cards can have (Benton, Jan 2, 2027: "5-10x more shines"). Looks only: a foil never changes a card's odds, rank or number.
// Each foil belongs to one kind of rare card (t). A card's own foil comes from its serial number, so the same card shows the same foil
// everywhere (also cards pulled before foils came, Benton, Jan 2), and nothing has to be saved in the binder.
//   ADDING ONE: put it at the end with from: "2027-02-01" (a day after it goes live). Only cards made from that day on can get it, so
//   no card anybody already has ever changes its look. Never delete or reorder one, and never change its id.
// p = the pattern (an svg tile, or a css gradient) · s = its tile size · r = the colors (RAMP) · m = how it blends · o = how strong · d = glitter 0 to 1
// More are drawn and waiting: project files, cards/shine/foils-in-the-chamber.mjs (26 of them, for the next update). All our own drawings. Nothing comes from pokemon-cards-css (GPL): never copy from it.
const svg = (w, h, s, x = "") => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' ${x || `width='${w}' height='${h}'`}>${s}</svg>`).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%2F/g, "/").replace(/%2C/g, ",").replace(/%3A/g, ":")}")`;
const G = "#8a8a8a", bg = (w, h, c = G) => `<rect width='${w}' height='${h}' fill='${c}'/>`, T = (w, h, s, c) => svg(w, h, bg(w, h, c) + s);
const full = (s, c) => svg(280, 402, bg(280, 402, c) + s, "viewBox='0 0 280 402' preserveAspectRatio='none'");
const rnd = (n) => () => ((n = (n * 16807) % 2147483647) / 2147483647), grey = (v) => { const g = Math.round(v); return `rgb(${g},${g},${g})`; };
const poly = (n, x, y, r, a = -90) => Array.from({ length: n }, (_, i) => { const t = (a + i * 360 / n) * Math.PI / 180; return (x + r * Math.cos(t)).toFixed(1) + " " + (y + r * Math.sin(t)).toFixed(1); }).join("L");
const star = (x, y, R, r, n = 5, a = -90) => Array.from({ length: n * 2 }, (_, i) => { const t = (a + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; return (x + q * Math.cos(t)).toFixed(1) + " " + (y + q * Math.sin(t)).toFixed(1); }).join("L");
const P = (d, f = "#fff", x = "") => `<path d='M${d}Z' fill='${f}' ${x}/>`, line = (d, w = 3, c = "#fff", x = "") => `<path d='${d}' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' ${x}/>`, C = (x, y, r, f = "#fff", e = "") => `<circle cx='${x}' cy='${y}' r='${r}' fill='${f}' ${e}/>`;
const two = (w, h, f) => f(w / 4, h / 4, "#fff") + f(w * 3 / 4, h * 3 / 4, "#d4d4d4");   // the same little shape twice, like wrapping paper
const plate = (x, y, g) => P(`${x - 8} ${y - 8}h16v9l-8 8l-8 -8`, g);
const ball = (x, y, g, r = 9) => C(x, y, r, g) + line(`M${x - r * .75} ${y - r * .66}q${r * .6} ${r * .66} 0 ${r * 1.32}M${x + r * .75} ${y - r * .66}q${-r * .6} ${r * .66} 0 ${r * 1.32}`, 1.6, "#6a6a6a");
function shards(seed, X, Y, lo, hi, edge, ew) { const r = rnd(seed), w = 280 / X, h = 402 / Y, Q = []; let s = "";   // a grid of points pushed around, cut into triangles
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) Q.push([i * w + (i && i < X ? (r() - .5) * w * .85 : 0), j * h + (j && j < Y ? (r() - .5) * h * .85 : 0)].map(Math.round).join(" "));
  const tri = (...k) => { s += `<path d='M${k.map((n) => Q[n]).join("L")}Z' fill='${grey(lo + r() * (hi - lo))}' stroke='${edge}' stroke-width='${ew}'/>`; };
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + 1, c = a + X + 1, d = c + 1; if (r() < .5) { tri(a, b, c); tri(b, d, c); } else { tri(a, b, d); tri(a, d, c); } } return full(s); }
function galaxy() { const r = rnd(9); let s = `<defs><radialGradient id='g'><stop offset='0' stop-color='#fff' stop-opacity='.85'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient></defs>`; for (let i = 0; i < 9; i++) s += `<ellipse cx='${Math.round(r() * 280)}' cy='${Math.round(r() * 270)}' rx='${Math.round(50 + r() * 70)}' ry='${Math.round(18 + r() * 34)}' fill='url(#g)' transform='rotate(-32 140 140)'/>`; for (let i = 0; i < 22; i++) { const x = r() * 280, y = r() * 270; s += P(star(x, y, 4 + r() * 6, 1.2, 4)); } return full(s, "#4e4e4e"); }

// ---------- the colors. mx and my are where the light is ----------
const MX = "var(--mx)", MY = "var(--my)", spin = (c, at = "50% 38%") => `conic-gradient(from calc(${MX}*300deg + ${MY}*120deg) at ${at},${c})`;
export const RAMP = {
  rainbow: "repeating-linear-gradient(112deg,#ff3fa4 0,#ffb13f 9%,#fff04a 17%,#3dff9e 26%,#37c8ff 35%,#8b62ff 43%,#ff3fa4 50%)", candy: "linear-gradient(118deg,#ff6ad5,#ffe066,#7cffcb,#5fc4ff,#b07bff,#ff6ad5)",
  ice: "linear-gradient(118deg,#dff6ff,#5fc4ff,#3b6bff,#c9f4ff,#63e0e0,#3b6bff,#dff6ff)", 
  gold: "linear-gradient(112deg,#3a2400 20%,#a86f0c 36%,#ffe9a0 48%,#fff8dc 50%,#ffe08a 53%,#a86f0c 66%,#3a2400 82%)",
  hot: "linear-gradient(118deg,#ff2413,#ff8a14,#ffe32e,#ff5a1c,#ff2413,#ffc21c,#ff2413)", xmas: "linear-gradient(118deg,#ffe066,#ff3b3b,#ffffff,#2bd07a,#ffe066,#5fc4ff,#ffe066)", 
  wheel: spin("#ff4fb0,#ffd84a,#4affb0,#4ab8ff,#a66bff,#ff4fb0,#ffd84a,#4affb0,#4ab8ff,#a66bff,#ff4fb0"), space: spin("#5a2cff,#ff4fd0,#2ad0ff,#7a3cff,#ff9a5a,#5a2cff,#2affd0,#a66bff,#5a2cff"), goldwheel: spin("#5a3a00,#ffe08a,#a86f0c,#fff8dc,#5a3a00,#ffd34d,#8a5a08,#fff3c0,#5a3a00") };

const H = { m: "hard-light", o: .8, r: "rainbow", d: .5 }, R = { m: "hard-light", o: .58, r: "candy", d: 0 }, A = { m: "color-dodge", o: .72, r: "gold", d: .95 }, ONE = { m: "hard-light", o: .8, r: "wheel", d: .9 }, HOT = { m: "color-dodge", o: .66, r: "hot", d: 0 };
export const FOILS = [
  // ✨ Holo
  { t: "holo", id: "plates", n: "Home Plates", ...H, p: T(44, 44, two(44, 44, plate)), s: "44px" },
  { t: "holo", id: "stitch", n: "Red Stitches", ...H, p: T(40, 40, line("M10 0q11 20 0 40", 3) + line("M15 5l-9 3M17 13l-9 2M17.500 22l-9 0M17 31l-9 -2M14 39l-8 -3", 2.4) + line("M30 0q-11 20 0 40", 3) + line("M25 5l9 3M23 13l9 2M22.500 22l9 0M23 31l9 -2M26 39l8 -3", 2.4)), s: "40px" },
  { t: "holo", id: "infield", n: "Infield", ...H, p: T(50, 50, line("M25 6L44 25L25 44L6 25Z", 3.5) + [[25, 6], [44, 25], [25, 44], [6, 25]].map(([x, y]) => `<rect x='${x - 4}' y='${y - 4}' width='8' height='8' fill='#fff' transform='rotate(45 ${x} ${y})'/>`).join("") + C(25, 25, 4, "#dcdcdc")), s: "50px" },
  { t: "holo", id: "stars", n: "All-Stars", ...H, p: T(46, 46, two(46, 46, (x, y, g) => P(star(x, y, 11, 4.6), g))), s: "46px" },
  { t: "holo", id: "bolts", n: "Lightning", ...H, p: T(48, 52, two(48, 52, (x, y, g) => P(`${x + 4} ${y - 13}L${x - 8} ${y + 2}H${x - 1}L${x - 4} ${y + 13}L${x + 8} ${y - 3}H${x + 1}`, g))), s: "48px 52px" },
  { t: "holo", id: "balls", n: "Bucket of Balls", ...H, p: T(48, 48, two(48, 48, (x, y, g) => ball(x, y, g))), s: "48px" },
  // 🌈 Refractor
  { t: "ref", id: "bands", n: "Classic", ...R, p: "repeating-linear-gradient(118deg,rgba(0,0,0,.75) 0 3%,rgba(0,0,0,0) 8% 11%,rgba(0,0,0,.75) 16%)", s: "180% 180%", slide: 1 },
  { t: "ref", id: "ripple", n: "Ripple", ...R, p: `repeating-radial-gradient(circle at calc(${MX}*100%) calc(${MY}*70%),#fff 0 5px,#777 11px,#fff 17px)`, s: "100% 100%" },
  { t: "ref", id: "burst", n: "Sunburst", ...R, p: `repeating-conic-gradient(from calc(${MX}*40deg) at 50% 40%,#fff 0 7deg,#777 9deg 16deg,#fff 18deg)`, s: "100% 100%" },
  { t: "ref", id: "ice", n: "Ice", ...R, r: "ice", p: T(40, 24, line("M0 18L20 6L40 18", 5) + line("M0 30L20 18L40 30", 2, "#c4c4c4")), s: "40px 24px" },
  // 🥇 Gold
  { t: "gold", id: "brush", n: "Brushed Gold", ...A, p: "repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 1px,transparent 1px 3px)", s: "auto" },
  { t: "gold", id: "goldray", n: "Gold Rays", ...A, r: "goldwheel", p: "repeating-conic-gradient(from 0deg at 50% 38%,#fff 0 6deg,#6a6a6a 8deg 14deg,#fff 15deg)", s: "100% 100%" },
  { t: "gold", id: "hammer", n: "Hammered Gold", ...A, p: T(32, 32, [[8, 8], [24, 24]].map(([x, y]) => C(x, y, 10, "#c0c0c0") + C(x - 2, y - 2, 6.500, "#fff")).join("") + C(24, 8, 6, "#a4a4a4") + C(8, 24, 6, "#a4a4a4"), "#7a7a7a"), s: "32px" },
  // 🖤 1 of 1
  { t: "one", id: "crack", n: "Cracked Ice", ...ONE, p: shards(77, 7, 9, 95, 255, "#fff", .7), s: "100% 100%" },
  { t: "one", id: "galaxy", n: "Galaxy", ...ONE, o: .88, r: "space", d: 1, p: galaxy(), s: "100% 100%" },
  { t: "one", id: "glass", n: "Stained Glass", ...ONE, d: .3, p: shards(404, 5, 6, 190, 255, "#141414", 4), s: "100% 100%" },
  // 🌭 HAWT DOG
  { t: "hawt", id: "squig", n: "Mustard", ...HOT, p: T(60, 30, line("M0 15q7.500 -18 15 0t15 0t15 0t15 0", 6), "#555"), s: "60px 30px" },
  // 🌟 Christmas Star
  { t: "star", id: "north", n: "North Star", ...H, r: "xmas", d: .9, p: T(64, 64, two(64, 64, (x, y, g) => P(star(x, y, 16, 3, 4), g) + P(star(x, y, 8, 2.4, 4, -45), g))), s: "64px" },
  // some sets have a holo of their own, and real prizes their own gold
  { t: "booth", id: "onair", n: "On Air", ...H, p: "repeating-linear-gradient(0deg,#fff 0 2px,#8a8a8a 3px 6px)", s: "100% 100%", d: .7 },
  { t: "soccer", id: "soccer", n: "Match Ball", ...H, p: T(52, 52, two(52, 52, (x, y, g) => C(x, y, 11, g) + P(poly(5, x, y, 4.500), "#5a5a5a") + [0, 1, 2, 3, 4].map((i) => { const t = (-90 + i * 72) * Math.PI / 180; return line(`M${(x + 4.5 * Math.cos(t)).toFixed(1)} ${(y + 4.5 * Math.sin(t)).toFixed(1)}L${(x + 10 * Math.cos(t)).toFixed(1)} ${(y + 10 * Math.sin(t)).toFixed(1)}`, 1.5, "#5a5a5a"); }).join(""))), s: "52px" },
  { t: "prize", id: "ticket", n: "Golden Ticket", ...A, p: T(56, 44, two(56, 44, (x, y, g) => P(`${x - 12} ${y - 7}H${x + 12}V${y - 3}a3 3 0 0 0 0 6V${y + 7}H${x - 12}V${y + 3}a3 3 0 0 0 0 -6`, g, "transform='rotate(-14 " + x + " " + y + ")'")), "#666"), s: "56px 44px" },
];
// which kind of rare card is it? "" = an ordinary card: no foil, on purpose, so the rare ones stand out
const SETS = (m) => m.kind === "soc" ? "soccer" : m.kind !== "leg" ? "holo" : m.set === "SBSN Booth" ? "booth" : /^Hill /.test(m.set || "") ? "hill" : m.set === "Feedback Crew" ? "crew" : m.set === "PL1 Champions" ? "champ" : /Legend|Lore|Owner|Old School/.test(m.set || "") ? "legend" : "holo";
export const OWN = new Set(["booth", "hill", "legend", "champ", "crew", "soccer"]);
export const kindOf = (m) => !m || ["wrap", "tph", "tour"].includes(m.kind) ? "" : m.kind === "gift" ? "prize" : m.par === "one" || m.one ? "one" : m.par === "hawt" || m.par === "glizzy" ? "hawt" : m.par === "gold" || (m.kind === "leg" && m.rare === "gold" && m.par !== "holo") ? "gold" : m.par === "star" ? "star" : m.par === "holo" ? SETS(m) : ["ref", "dog", "sweater"].includes(m.par) ? m.par : "";
const BY = new Map(FOILS.map((f) => [f.id, f]));
export const foil = (id) => BY.get(id) || null;
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
// the one foil this card has (null = none). m.foil = a foil picked already, for a page that takes the serial off the card
export function foilOf(m) { const k = kindOf(m); if (!k) return null; const set = BY.get(m.foil); if (set && set.t === k) return set;
  const at = String(m.at || "").slice(0, 10), of = (t) => FOILS.filter((f) => f.t === t && (!f.from || (at && at >= f.from))); let L = of(k); if (!L.length && OWN.has(k)) L = of("holo");   // a set without a foil of its own yet gets a plain holo
  if (!L.length) return null; return L[hash((m.mint || m.no || m.id || m.n || "") + "|" + k) % L.length]; }

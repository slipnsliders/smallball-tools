// 📐 The odds on tournament bets (Hold the Hill 4.81): the real Hill script's lines for made-up bracket matches. Nothing touches the network.
// Run: node tools/hill-tour-odds-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const G = vm.createContext({ console }); vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G);
let stars = {}; Object.assign(G, { hillStars_: () => stars, snapFine_: () => null });
const T = { slug: "t", name: "SBTC Test Tournament", url: "" }, club = (id, st) => ({ id, n: "Club " + id, o: "", st });
const lines = (a, z, pace = "slowpitch", more = {}) => [...G.tourMatchLines_(T, { name: T.name, pace }, { id: "WR1M1", l: "Round 1", a: club(1, a), z: club(2, z), ...more })];
const chance = (o) => (o < 0 ? -o / (100 - o) : 100 / (100 + o)), odds = (L) => [L.side.a.odds, L.side.z.odds], near = (o, p, t = 0.02) => assert.ok(Math.abs(chance(o) - Math.min(0.97, p * 1.045)) < t, `${o} is ${chance(o).toFixed(3)}, wanted ${p}`);

// even clubs: the same price both ways, on every line
lines("8", "8").forEach((L) => assert.deepEqual(odds(L), [-110, -110])); assert.deepEqual(lines("8", "8").map((L) => L.mk + L.k), ["TML", "TLEGA", "TLEGB"]);
// big clubs: 2★ better is a heavy favorite in one game (it was near 60%), heavier over two games
{ const [M, A] = lines("9", "7"); near(A.side.a.odds, 0.903); near(M.side.a.odds, 0.967); assert.ok(A.side.z.odds > 500); assert.ok(chance(M.side.a.odds) > chance(A.side.a.odds)); }
// small clubs: the same 2★ gap means far less
near(lines("5", "3", "quickdraw")[0].side.a.odds, 0.691);
// today's exact stars beat the bracket's whole ones; if they can't be read, the whole ones do; with neither there is no line
stars = { 1: { stars: 75 }, 2: { stars: 85 } }; near(lines("9", "9", "quickdraw")[0].side.z.odds, 0.742); stars = null; assert.deepEqual(odds(lines("9", "9", "quickdraw")[0]), [-110, -110]); assert.equal(lines("", "9").length, 0); stars = {};
// after game 1: the lead counts, and so do the stars; the first game's own line is gone
const g1 = (ra, rb, a = "8", z = "8") => lines(a, z, "slowpitch", { sp: { A: { aired: true, ra, rb } } });
{ const L = g1(6, 2); assert.deepEqual(L.map((l) => l.mk + l.k), ["TML", "TLEGB"]); near(L[0].side.a.odds, 0.766); near(g1(2, 6)[0].side.a.odds, 0.234); assert.ok(chance(g1(2, 6, "9", "7")[0].side.a.odds) > 0.6, "2★ better can come back from 4 down"); }
// the better the club, the shorter its price, and every price keeps the house edge (it runs out only at the script's longest price, 97%)
let last = 0; for (let t = 5; t <= 100; t += 5) { stars = { 1: { stars: t }, 2: { stars: 50 } }; const [a, z] = odds(lines("5", "5", "quickdraw")[0]); assert.ok(chance(a) >= last); last = chance(a); assert.ok(chance(a) + chance(z) > (Math.max(chance(a), chance(z)) > 0.965 ? 0.999 : 1.02)); }
console.log("PASS: tournament odds");

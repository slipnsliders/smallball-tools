// 🎨 each man's skin: node tools/skins-test.mjs (scripts/skins.mjs, and how the one-game simulator uses it)
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { run, take } from "../scripts/skins.mjs"; import { real, man, mixed } from "../docs/simcup/play/clubs.mjs";
let bad = 0; const ok = (n, v, x = "") => { console.log(v ? "ok  " : "FAIL", n, v ? "" : x); if (!v) bad++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sk-")) + "/", L = (a) => ["431526789", ...Array.from({ length: 9 }, (_, i) => a + i)], W = (c) => fs.writeFileSync(dir + "lineups.json", JSON.stringify({ v: 1, c })), R = () => JSON.parse(fs.readFileSync(dir + "skins.json", "utf8"));
const page = (a, miss) => ({ roster: Array.from({ length: 12 }, (_, i) => ({ player_id: a + i, skin: (a + i) % 4, overall: 50, name: "x" })).filter((m) => m.player_id !== miss) }); let asked = [];
const get = (o) => async (p) => { asked.push(p); return o[p.split("/")[2]] || null; };
W({ 1: L(100), 2: L(200), 3: L(300) }); let r = await run({ dir, pause: 0, max: 2, get: get({ 1: page(100), 2: page(200, 203), 3: page(300) }) });
ok("two clubs a run, one left", r.clubs === 2 && r.left === 1, r); ok("only numbers and skins are kept", /^\{"v":1,"m":\{("\d+":[0-3],?)+\},"no":\{"2":"203"\}\}\n$/.test(fs.readFileSync(dir + "skins.json", "utf8")), fs.readFileSync(dir + "skins.json", "utf8"));
asked = []; r = await run({ dir, pause: 0, max: 9, get: get({ 3: page(300) }) }); ok("known clubs are not asked again", asked.join() === "/teams/3/profile" && r.left === 0, asked);
W({ 1: L(101), 3: L(300) }); asked = []; await run({ dir, pause: 0, max: 9, get: get({ 1: page(101) }) }); ok("a new man is looked up, a gone one dropped", R().m[109] === 1 && R().m[100] == null && R().m[200] == null && asked.length === 1, asked);
const was = fs.readFileSync(dir + "skins.json", "utf8"); W({ 5: L(500), 6: L(600) }); await run({ dir, pause: 0, max: 9, get: async () => null }); ok("no answer: nothing changes", fs.readFileSync(dir + "skins.json", "utf8") === was);
ok("bad values are left out", JSON.stringify(take({ roster: [{ player_id: 1, skin: 7 }, { player_id: 2, skin: null }, { player_id: 3, skin: "2" }] }, [1, 2, 3])) === '{"3":2}');
const F = { clubs: { 9: ["Nine", "", 0, 50] }, line: { 9: L(900) }, col: {}, name: new Map(), rate: {}, left: new Set(), men: {}, skin: { 900: 3, 901: 0 }, tidy: (x) => x }, c = real(F, 9);
ok("the simulator uses SmallBall's number", c.men[0].sk === 3 && c.men[1].sk === 0); ok("and an even mix for a man we don't have yet", c.men[2].sk === mixed(902) && man(-3, "x", 1, "5555").sk === mixed(-3)); const n = [0, 0, 0, 0]; for (let i = 1; i <= 4000; i++) n[mixed(3170000 + i)]++; ok("the mix is even", n.every((v) => v > 850 && v < 1150), n);
fs.rmSync(dir, { recursive: true }); console.log(bad ? bad + " failed" : "all good"); process.exit(bad ? 1 : 0);

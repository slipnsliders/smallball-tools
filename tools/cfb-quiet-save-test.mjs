// 🏈 The CFB Playoff file is saved only when something on it changed (Tournament Central 4.67). Runs the real script with a
// pretend sheet and a pretend GitHub: nothing is sent. Run from the repo root: node tools/cfb-quiet-save-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import crypto from "node:crypto";
let NOW = Date.parse("2026-12-28T02:00:00Z"); const PUTS = [], SP = { GITHUB_TOKEN: "pretend" }; let putCode = 200;
class D extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
const reply = (code, o) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(o) });
const props = { getProperty: (k) => SP[k] || null, setProperty: (k, v) => { SP[k] = v; }, deleteProperty: (k) => { delete SP[k]; } };
const ctx = vm.createContext({ console, Date: D, JSON, Math, PropertiesService: { getScriptProperties: () => props },
  Utilities: { DigestAlgorithm: {}, Charset: {}, sleep() {}, computeDigest: (a, s) => crypto.createHash("md5").update(s).digest(), base64Encode: (b) => Buffer.from(b).toString("base64") },
  UrlFetchApp: { fetch: (u, o) => { if (!o || o.method !== "put") return reply(200, { sha: "x" }); if (putCode === 200) PUTS.push(JSON.parse(Buffer.from(JSON.parse(o.payload).content, "base64").toString())); return reply(putCode, {}); } } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8"), ctx);
const run = (c) => vm.runInContext(c, ctx); let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
const kick = new Date("2026-12-31T20:00:00Z");
ctx.G = [{ GameID: "qf1", Event: "playoff", Label: "Quarterfinal · Test", SchoolA: "Alabama", SchoolB: "Michigan", Kickoff: kick, Status: "open", Result: JSON.stringify({ scan: 1, q: [{ n: 1, by: "a" }] }) }];
ctx.S = [{ Event: "playoff", School: "Alabama", ClubID: "11", Stars: 5, OwnerName: "Pat", Joined: kick }];
run(`cfg_ = () => ({}); log_ = () => {}; withSlot_ = (a, f) => f(); cfbGames_ = () => ({ rows: G }); cfbSquads_ = () => ({ rows: S });`);
const pub = (a = "") => run(`publishCfb_(${a})`);
pub(); ok(PUTS.length === 1 && PUTS[0].games.length === 1 && PUTS[0].updated === NOW, "first time: saved, with its time");
for (let i = 0; i < 20; i++) { NOW += 18e4; ctx.G[0].Result = JSON.stringify({ scan: NOW, q: [{ n: 1, by: "a" }] }); pub(); }
ok(PUTS.length === 1, "an hour of looking for games with nothing new: no saves");
ctx.G[0].Result = JSON.stringify({ q: [{ n: 1, by: "a", gid: "9", ra: 4, rb: 2 }] }); pub(); ok(PUTS.length === 2 && PUTS[1].games[0].ta === 4 && PUTS[1].updated === NOW, "a game is found: saved, with the new time");
ctx.S.push({ Event: "playoff", School: "Michigan", ClubID: "22", Stars: 5, OwnerName: "Sam", Joined: kick }); putCode = 500; pub(); putCode = 200; ok(PUTS.length === 2, "GitHub is down: not saved"); pub(); ok(PUTS.length === 3, "a club joins: saved on the next try");
NOW += 6e4; pub("true"); ok(PUTS.length === 4 && PUTS[3].updated === NOW, "the sheet's Publish button always saves");
console.log(fails ? fails + " failed" : "All good."); process.exit(fails ? 1 : 0);

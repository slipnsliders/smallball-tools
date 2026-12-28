// 🤖 Test: the Sim Cup stars robot (scripts/simcup-stars.mjs) against a pretend SmallBall and bot. node tools/simcup-stars-test.mjs
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import http from "node:http"; import { execFile } from "node:child_process"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "simstars-")), "stars.json");
let fail = 0, down = false; const ok = (c, n, x) => { console.log((c ? "  ok   " : "  FAIL ") + n + (c || x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) fail++; };
const stars = { 10: 85, 9: 40 }, cup = { ok: true, open: true, close: Date.now() + 90 * 60000, in: [{ id: "10" }, { id: "9" }], next: { in: [{ id: "9" }, { id: "11" }] } };
const srv = http.createServer((q, r) => { const m = /teams\/(\d+)\/profile/.exec(q.url); if (m && (down || !stars[m[1]])) { r.statusCode = 403; return r.end("{}"); } r.end(JSON.stringify(m ? { stars: stars[m[1]] } : cup)); });
await new Promise((z) => srv.listen(0, "127.0.0.1", z)); const at = "http://127.0.0.1:" + srv.address().port;
const run = () => new Promise((z) => execFile("node", [path.join(root, "scripts/simcup-stars.mjs"), "--base", at, "--bot", at, "--out", out], (e, so) => z({ code: e ? e.code : 0, so }))), saved = () => JSON.parse(fs.readFileSync(out)).clubs;
let r = await run(); ok(saved()[10].stars === 85 && saved()[9].stars === 40 && !saved()[11] && /^changed$/m.test(r.so) && /^lock (89|90)$/m.test(r.so), "reads this weekend's and next weekend's clubs, says when the lock is", r);
r = await run(); ok(!/^changed$/m.test(r.so), "no change, nothing saved"); stars[10] = 86; r = await run(); ok(saved()[10].stars === 86 && /^changed$/m.test(r.so), "a new rating is saved");
down = true; r = await run(); ok(r.code === 1 && saved()[10].stars === 86, "SmallBall refuses: the old ratings stay and the run fails"); cup.open = false; down = false; r = await run(); ok(/^lock 99999$/m.test(r.so), "after the lock: one reading");
srv.close(); console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);

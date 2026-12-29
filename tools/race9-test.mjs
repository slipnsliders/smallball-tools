// Test for the Race to 9★ robot (scripts/race9.mjs):  node tools/race9-test.mjs
import assert from "assert";
import fs from "fs";
import http from "http";
import os from "os";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { addReading, check, fresh } from "../scripts/race9.mjs";

const R = (id, stars, origin = "new") => ({ team_id: id, name: "Club " + id, stars, origin, founded_on: "2026-11-21T00:00:00Z" });
const H = fresh();
addReading(H, [R(1, 80), R(2, 65)], "t1");
assert.deepEqual(Object.keys(H.clubs), ["1"], "65 isn't tracked, 66+ is"); assert.equal(H.clubs[1].f, "2026-11-21");
assert.equal(addReading(H, [R(1, 80), R(2, 65)], "t2"), false, "same stars, nothing to save");
addReading(H, [R(1, 81), R(2, 66)], "t3"); assert.deepEqual(H.finish, [["t3", "1", 81]], "81 is 9.0★");
addReading(H, [R(1, 79), R(2, 82)], "t4"); addReading(H, [R(1, 83), R(2, 60)], "t5");
assert.deepEqual(H.finish.map((x) => x[1]), ["1", "2"], "a club finishes once"); assert.deepEqual(H.clubs[1].best, [83, "t5"]); assert.equal(H.clubs[2].now, 60, "still followed below 66");
addReading(H, [R(2, 61)], "t6"); assert.equal(H.clubs[1].now, 83, "a club missing from a reading keeps its last stars");
assert.throws(() => check({ rows: [R(1, 80), R(5, 70, "legacy")] })); assert.throws(() => check({ rows: [R(1, 70), R(2, 80)] })); assert.throws(() => check({ rows: [R(1, 8)] })); assert.throws(() => check({ rows: [] }));

let rows = [R(7, 80), R(8, 70)], status = 200;
const srv = http.createServer((q, a) => { a.statusCode = status; a.end(JSON.stringify({ rows })); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "race-")), "race9.json"), file = () => fs.readFileSync(out, "utf8");
const run = () => promisify(execFile)(process.execPath, [fileURLToPath(new URL("../scripts/race9.mjs", import.meta.url)), "--base", "http://127.0.0.1:" + srv.address().port, "--out", out]);
try {
  await run(); const a = file(); await run(); assert.equal(file(), a, "no change, file untouched");
  status = 403; await assert.rejects(run()); status = 200; rows = [R(9, 90, "legacy")]; await assert.rejects(run()); assert.equal(file(), a, "a refused or wrong list saves nothing");
  rows = [R(7, 81)]; assert.match((await run()).stdout, / 1 new finisher/);
  fs.writeFileSync(out, "{broken"); await assert.rejects(run()); assert.equal(file(), "{broken", "a broken history is never started over");
} finally { srv.close(); }
const D = JSON.parse(fs.readFileSync(new URL("../docs/seasons/race9.json", import.meta.url), "utf8"));
for (const [id, c] of Object.entries(D.clubs)) { assert.equal(c.now, c.log.at(-1)[1], id); assert.ok(c.log.every((x, i) => !i || (x[0] > c.log[i - 1][0] && x[1] !== c.log[i - 1][1])), id + " log in order"); }
console.log("Race to 9★: all checks passed");

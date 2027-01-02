// ⚽ node tools/soccer-matches-test.mjs   checks the soccer results robot (scripts/soccer-matches.mjs) against a pretend soccer site
import http from "http"; import fs from "fs"; import os from "os"; import path from "path"; import { spawn } from "child_process";
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) bad++; };
const T = fs.mkdtempSync(path.join(os.tmpdir(), "sm-")), OUT = path.join(T, "m.json"), CACHE = path.join(T, "c.json"), BOARD = path.join(T, "b.json"), ago = (min) => new Date(Date.now() - min * 6e4).toISOString();
const M = []; const add = (id, h, a, hg, ag, until, x = {}) => M.push({ match_id: id, kind: "big", status: "done", home_id: h, away_id: a, home_name: "SECRET NAME", home_goals: hg, away_goals: ag, show_from: ago(until + 12), show_until: ago(until), created_at: ago(until + 13), ...x });
add(1, 1000, 1001, 2, 1, 60); add(2, 1001, 1002, 0, 0, 30, { kind: "exhibition" }); add(3, 1000, 1002, null, null, -10); add(4, 1002, 1000, 3, 0, -5); add(5, 1000, 1001, 1, 0, 8 * 1440); add(6, 1000, 1001, null, null, 20, { status: "failed" });
let air = [], status = 200, hits = [], extra = 0, big = false;
const srv = http.createServer((q, r) => {
  const p = new URL(q.url, "http://x").pathname.replace("/soccer/api", ""), send = (o) => r.end(JSON.stringify(o)); hits.push(p); r.statusCode = status; let m;
  if (status !== 200) return send({});
  if (p === "/clubs") return send({ clubs: [1000, 1001, 1002, 1003].map((id) => ({ club_id: id, owner: "SECRET OWNER", record: { played: id === 1003 ? 0 : 2 + (id === 1001 ? extra : 0) } })).concat(big ? Array.from({ length: 196 }, (_, i) => ({ club_id: 9000 + i, record: { played: 0 } })) : []) });
  if (p === "/on-air") return send({ live: [], results: air, now: ago(0) });
  if ((m = /^\/clubs\/(\d+)\/matches$/.exec(p))) return send({ matches: M.filter((x) => x.home_id === +m[1] || x.away_id === +m[1]) });
  r.statusCode = 404; send({});
}).listen(0); await new Promise((r) => srv.once("listening", r));
const run = (env = { SB_COOKIE: "a=1" }) => new Promise((res) => { hits = []; const p = spawn(process.execPath, ["scripts/soccer-matches.mjs", "--out", OUT, "--cache", CACHE, "--pause", "1", "--board", BOARD, "--base", "http://127.0.0.1:" + srv.address().port], { env: { PATH: process.env.PATH, ...env } }); let o = ""; p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (o += d)); p.on("close", (code) => res({ code, o })); });
const file = () => JSON.parse(fs.readFileSync(OUT, "utf8")), ids = () => file().matches.map((m) => m[0]).join();
ok((await run({})).code === 1 && !hits.length, "no sign-in, no reading");
let x = await run(); ok(x.code === 0 && ids() === "2,1", "finished matches, newest first; not one still showing, failed or over 7 days old");
ok(JSON.stringify(file().matches[0].slice(0, 6)) === '[2,1001,1002,0,0,"exhibition"]' && file().matches[0][8] === M[1].created_at, "a 0-0 exhibition is in, in the agreed shape");
ok(!/SECRET/.test(fs.readFileSync(OUT, "utf8")), "no names"); ok(!hits.some((h) => /^\/matches/.test(h)) && !hits.includes("/clubs/1003/matches"), "never opens a match's record; skips clubs that never played");
{ const f = file(); f.matches[1] = f.matches[1].slice(0, 8); fs.writeFileSync(OUT, JSON.stringify(f)); fs.rmSync(CACHE); await run(); ok(file().matches[1][8] === M[0].created_at, "a row saved without the Play time gets it on the next full reading"); }
const c0 = file().checked; x = await run(); ok(file().checked === c0 && !hits.some((h) => /\/matches$/.test(h)), "nothing new: no club asked, file left alone");
fs.writeFileSync(OUT, JSON.stringify({ ...file(), checked: ago(26) })); await run(); ok(Date.now() - Date.parse(file().checked) < 6e4, "checked moves once it is 25 minutes old");
M[2].show_until = ago(0.01); { const c = JSON.parse(fs.readFileSync(CACHE)); c.wait[3][1] = Date.now() - 1; fs.writeFileSync(CACHE, JSON.stringify(c)); }
await run(); ok(!ids().split(",").includes("3") && hits.includes("/clubs/1000/matches"), "showing over but no score yet: asked again, not saved");
Object.assign(M[2], { home_goals: 4, away_goals: 4 }); await run(); ok(ids().startsWith("3,"), "saved as soon as the score is posted");
extra = 1; add(7, 1001, 1003, 1, 2, 1); await run(); ok(ids().split(",").includes("7") && hits.filter((h) => /\/matches$/.test(h)).join() === "/clubs/1001/matches", "a club that played since is the only one asked");
air = [{ match_id: 8, kind: "exhibition", status: "done", home_id: 5000, away_id: 5001, home_goals: 1, away_goals: 1, show_from: ago(13), show_until: ago(0.5) }]; await run(); ok(ids().split(",").includes("8"), "a result only the front page lists is kept too");
// the safety nets
add(9, 1002, 1000, 2, 5, 15, { kind: "exhibition" }); await run(); ok(!ids().split(",").includes("9"), "(an exhibition nobody saw and no count gives away)");
{ const c = JSON.parse(fs.readFileSync(CACHE)); fs.writeFileSync(CACHE, JSON.stringify({ ...c, at: Date.now() - 11 * 6e4 })); } await run(); ok(ids().split(",").includes("9"), "after a break every club is read again, so it is found");
add(10, 1002, 1000, 1, 0, 1, { kind: "exhibition" }); fs.writeFileSync(BOARD, JSON.stringify({ charges: [{ ch: { no: "1002" }, df: { no: "1000" } }] })); await run(); ok(ids().split(",").includes("10") && hits.filter((h) => /\/matches$/.test(h)).join() === "/clubs/1002/matches", "a club with an open charge is always asked"); fs.rmSync(BOARD);
fs.writeFileSync(path.join(T, "founders.json"), '{"clubs":{"1000":{},"7000":{}}}'); big = true; add(11, 7000, 7001, 3, 3, 2); fs.rmSync(CACHE); await run(); ok(ids().split(",").includes("11"), "past 200 clubs, known clubs the lists leave out are read too"); big = false;
const b4 = fs.readFileSync(OUT, "utf8"); status = 401; x = await run(); ok(x.code === 1 && /expired/.test(x.o) && fs.readFileSync(OUT, "utf8") === b4, "signed out: says so, file untouched"); status = 500; x = await run(); ok(x.code === 1 && fs.readFileSync(OUT, "utf8") === b4, "site down: checked doesn't move");
srv.close(); fs.rmSync(T, { recursive: true }); console.log(bad ? bad + " FAILED" : "All good."); process.exit(bad ? 1 : 0);

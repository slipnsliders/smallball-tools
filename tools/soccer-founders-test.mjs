// ⚽🃏 node tools/soccer-founders-test.mjs   checks scripts/soccer-founders.mjs against a pretend soccer site
import http from "http"; import fs from "fs"; import os from "os"; import path from "path"; import { spawn } from "child_process";
import { hash } from "../scripts/history.mjs";
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m, c ? "" : x ?? ""); if (!c) bad++; };
const club = (id, owner, x) => ({ club_id: id, name: "Club " + id, letters: "C" + id, kit: { shirt: "#112233", shorts: "red;}" }, stars: 3, house: false, owner, skill: 77, ...x });
let L = [club(1008, "SECRET Name"), club(1009, "Other"), club(1, "SmallBall", { house: true }), club(1010, null)], status = 200;
const srv = http.createServer((q, r) => { r.statusCode = status; r.end(JSON.stringify({ clubs: L })); }); await new Promise((r) => srv.listen(0, r));
const T = fs.mkdtempSync(path.join(os.tmpdir(), "sf-")), F = path.join(T, "f.json"), J = () => JSON.parse(fs.readFileSync(F, "utf8"));
const run = () => new Promise((res) => { const p = spawn(process.execPath, ["scripts/soccer-founders.mjs", "--out", F, "--pause", "1", "--base", "http://127.0.0.1:" + srv.address().port], { env: { PATH: process.env.PATH, SB_COOKIE: "a=1" } }); let o = ""; p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (o += d)); p.on("close", (code) => res({ code, o })); });
let x = await run(), d = J(); ok(x.code === 0 && Object.keys(d.clubs).join() === "1008,1009,1010", "three clubs, no house club", x.o);
ok(d.clubs[1008].f === hash("SECRET Name") && !/SECRET|skill|77|red/.test(fs.readFileSync(F, "utf8")), "fingerprint only: no owner name, no skills, no odd colors");
const was = fs.readFileSync(F, "utf8"); await run(); ok(fs.readFileSync(F, "utf8") === was, "nothing new, file untouched");
L = [club(1008, "New Owner", { name: "Renamed" }), club(1010, "Late"), club(1011, "Other")]; await run(); const e = J();
ok(e.clubs[1008].f === hash("SECRET Name") && e.clubs[1008].o === hash("New Owner") && e.clubs[1008].n === "Renamed" && e.clubs[1008].at === d.since, "sold: the founder stays the founder", e);
ok(e.clubs[1009].gone === 1 && e.clubs[1010].f === hash("Late") && e.clubs[1011].at > d.since && e.since === d.since, "closed club kept, missing owner filled in, new club dated later", e);
status = 401; const k = fs.readFileSync(F, "utf8"); x = await run(); ok(x.code === 1 && fs.readFileSync(F, "utf8") === k, "signed out: says so, file untouched");
status = 200; fs.writeFileSync(F, "{"); x = await run(); ok(x.code !== 0 && fs.readFileSync(F, "utf8") === "{", "a broken file isn't written over");
srv.close(); fs.rmSync(T, { recursive: true }); console.log(bad ? bad + " FAILED" : "All good."); process.exit(bad ? 1 : 0);

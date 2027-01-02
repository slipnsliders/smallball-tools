// ⚽📊 node tools/soccer-stats-test.mjs   checks the Soccer Real Stats sums and robot (scripts/soccer-stats.mjs) against a pretend soccer site
import http from "http"; import fs from "fs"; import os from "os"; import path from "path"; import { spawn } from "child_process";
import { chance, story, swing, TOT } from "../docs/soccer/realstats/stats.mjs";
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) bad++; }, near = (a, b) => Math.abs(a - b) < 1e-9;
let c = chance(0, 0, 2); ok(near(c.h, c.a) && near(c.h + c.d + c.a, 1), "0-0 at the start is even and adds to 100%");
ok(chance(1, 3e5, 2).h < chance(1, 5e5, 2).h && chance(2, 3e5, 2).h > chance(1, 3e5, 2).h, "a lead is worth more late, and a bigger one more");
ok(near(chance(-1, 2e5, 2).a, chance(1, 2e5, 2).h), "home and away are treated alike"); ok(chance(3, 65e4, 2).h > 0.99, "three up in added time is over");
{ const s = story([[1e5, 0, 1, null], [2e5, 1, 2, 3]], 2); ok(s.every((g) => g.add > 0) && s[1].before.h > s[1].after.h, "every goal helps the side that scored it"); ok(swing([], 2) === 0, "no goals, no swing"); }

const T = fs.mkdtempSync(path.join(os.tmpdir(), "ss-")), DATA = path.join(T, "data"), MF = path.join(T, "m.json");
const men = (c, g, o) => Array.from({ length: 11 }, (_, i) => ({ man_id: c * 100 + i, name: "Man " + i, place: i, skin: 1, skill: { aim: 77 }, line: { goals: i === 9 ? g : 0, assists: i === 8 ? g : 0, shots: i === 9 ? g + 1 : 0, on_goal: i === 9 ? g : 0, passes: 10, completed: 6, steals: 2, saves: i ? 0 : 3, conceded: i ? 0 : o } }));
const rep = (id, h, a, hg, ag, at, kind = "big") => ({ match: { match_id: id, kind, season_id: 1, season: "Soccer Season 1", home_id: h, away_id: a, home_name: "C" + h, away_name: "C" + a, home_letters: "H", away_letters: "A", home_kit: { shirt: "#111111", shorts: "#ffffff" }, away_kit: { shirt: "#222222", shorts: "#ffffff" }, show_until: at, home_goals: hg, away_goals: ag }, home: { men: men(h, hg, ag) }, away: { men: men(a, ag, hg) },
  goals: [...Array(hg)].map((_, i) => ({ ms: 1e5 * (i + 1), man: h * 100 + 9, home: true, assist: h * 100 + 8 })).concat([...Array(ag)].map((_, i) => ({ ms: 1e5 * (i + 1) + 5e4, man: a * 100 + 9, home: false, assist: null }))), team: { home: { shots: hg + 1, on_goal: hg, possession: 60, corners: 1, offsides: 0 }, away: { shots: ag + 1, on_goal: ag, possession: 40, corners: 0, offsides: 2 } } });
const R = { 1: rep(1, 1000, 1001, 2, 0, "2027-01-02T04:30:00Z"), 2: rep(2, 1001, 1002, 1, 1, "2027-01-02T05:30:00Z", "exhibition"), 3: { match: R_(), goals: null } }; function R_() { return { match_id: 3, season_id: 1 }; }
let status = 200, hits = [];
const srv = http.createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace("/soccer/api", ""); hits.push(p); r.statusCode = status; const m = /^\/matches\/(\d+)\/report$/.exec(p); r.end(JSON.stringify(p === "/clubs" ? { clubs: [1000, 1001, 1002].map((id) => ({ club_id: id, stars: 2, house: id === 1002, owner: "SECRET" })) } : p === "/season" ? { season: { season_id: 1, name: "Soccer Season 1", opened_at: "2027-01-01T08:00:00Z", closes_at: "2027-01-11T02:00:00Z" } } : m ? R[m[1]] : {})); }).listen(0); await new Promise((r) => srv.once("listening", r));
const run = (...x) => new Promise((res) => { hits = []; const p = spawn(process.execPath, ["scripts/soccer-stats.mjs", "--data", DATA, "--matches", MF, "--pause", "1", "--base", "http://127.0.0.1:" + srv.address().port, ...x], { env: { PATH: process.env.PATH, SB_COOKIE: "a=1" } }); let o = ""; p.stdout.on("data", (d) => (o += d)); p.stderr.on("data", (d) => (o += d)); p.on("close", (code) => res({ code, o })); });
const J = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")), all = () => fs.readdirSync(DATA, { recursive: true }).map((f) => path.join(DATA, f)).filter((f) => fs.statSync(f).isFile()).map((f) => fs.readFileSync(f, "utf8")).join("\n");
fs.writeFileSync(MF, JSON.stringify({ matches: [[3, 1000, 1001, 1, 0], [2, 1001, 1002, 1, 1], [1, 1000, 1001, 2, 0]] }));
let x = await run(); ok(x.code === 0 && /2 match reports saved, 1 not ready/.test(x.o), "two saved, one SmallBall hasn't counted yet waits");
ok(fs.existsSync(path.join(DATA, "1/days/2027-01-01.json")) && fs.existsSync(path.join(DATA, "1/days/2027-01-02.json")), "filed by Eastern day");
const S = J("1/season.json"), k = (id, w, f) => S.men[id][w]?.[TOT.indexOf(f)];
ok(S.matches.map((m) => m[0]).join() === "2,1" && J("index.json").seasons[0].matches === 2 && J("index.json").seasons[0].closes, "season list, newest first");
ok(k(100009, "b", "g") === 2 && k(100000, "b", "cs") === 1 && k(100100, "b", "cs") === 0 && k(100100, "x", "ga") === 1 && k(100109, "x", "g") === 1 && k(100109, "b", "g") === 0, "goals and clean sheets add up, exhibitions apart");
ok(k(100009, "b", "wa") > 0.3 && k(100009, "b", "wa") < 0.5 && !k(100008, "b", "wa"), "wins added go to the scorer");
ok(J("1/clubs/1001.json").length === 2 && S.clubs[1002][5] === 1, "each club's men match by match"); ok(!/skill|aim|SECRET|skin/.test(all()), "no skills or owner names saved");
const was = all(); x = await run(); ok(hits.filter((h) => /report/.test(h)).join() === "/matches/3/report" && all() === was, "only the waiting match is asked again, nothing else changes");
fs.rmSync(path.join(DATA, "1/season.json")); await run("--redo"); ok(all().length === was.length && !hits.length, "--redo works it out again without SmallBall");
R[3] = rep(3, 1000, 1001, 1, 0, "2027-01-02T06:00:00Z"); status = 401; x = await run(); ok(x.code === 1 && /expired/.test(x.o) && all().length === was.length, "signed out: says so, files untouched"); status = 200;
x = await run(); ok(J("1/season.json").matches[0][0] === 3, "saved once it is ready"); x = await run(); ok(/No new matches/.test(x.o) && !hits.length, "nothing new, nothing asked");
{ const D = "docs/soccer/realstats/", read = (f) => JSON.parse(fs.readFileSync(D + f, "utf8")); let n = 0, off = [], odd = 0;
  for (const s of fs.existsSync(D + "shots") ? fs.readdirSync(D + "shots") : []) { const M = new Map(read(`data/${s}/season.json`).matches.map((m) => [String(m[0]), m]));
    for (const f of fs.readdirSync(D + `shots/${s}/days`)) for (const [id, l] of Object.entries(read(`shots/${s}/days/${f}`))) { const m = M.get(id); if (!m) continue; n++;
      if ([0, 1].some((k) => l.filter((q) => q[2] === k && q[5]).length > m[4 + k])) off.push(id); if (l.some((q) => q.length !== 10 || q.some((v) => v !== null && typeof v !== "number"))) odd++; } }
  ok(!off.length && !odd, `${n} saved shot maps fit the scores and hold numbers only${off.length ? ": " + off : ""}`); }
srv.close(); fs.rmSync(T, { recursive: true }); console.log(bad ? bad + " FAILED" : "All good."); process.exit(bad ? 1 : 0);

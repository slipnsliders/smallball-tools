// 💤 How many ProLeague clubs look inactive: the count in scripts/owners.mjs.   usage: node tools/pl-idle-test.mjs
import { plIdle } from "../scripts/owners.mjs";
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) bad++; };
const now = 1.8e12, s = now / 1000, day = 86400, T = { 1: { owner_id: 7 }, 2: { owner_id: 7 }, 3: { owner_id: 8 }, 4: { owner_id: 9 }, 5: { owner_id: 0 }, 6: { owner_id: 0 } };
const st = { 0: { rows: [{ team_id: 99 }] }, 1: { rows: [1, 2, 3, 4, 5, 6, 50].map((team_id) => ({ team_id })) }, 2: { rows: [] } };
const run = (g) => plIdle(T, st, g, now);
ok(JSON.stringify(run([])) === '{"1":[7,7]}', "no games: everyone looks inactive, and only ProLeagues with clubs are counted", run([]));
ok(run([[1, s - day]])[1][1] === 5, "an owner who started with one club counts for all their clubs", run([[1, s - day]]));
ok(run([[3, s - 6.9 * day], [4, s - 7.1 * day]])[1][1] === 6, "seven days, not more", run([[3, s - 6.9 * day], [4, s - 7.1 * day]]));
ok(run([[5, s - day]])[1][1] === 6, "a club with no owner on file stands for itself only", run([[5, s - day]]));
ok(run([[50, s - day]])[1][1] === 6, "a club missing from the awake list still counts when it started a game", run([[50, s - day]]));
console.log(bad ? bad + " failed" : "all good"); process.exit(bad ? 1 : 0);

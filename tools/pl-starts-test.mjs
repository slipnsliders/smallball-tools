// ▶ ProLeague games started, per club and league: the count in scripts/owners.mjs.   usage: node tools/pl-starts-test.mjs
import fs from "fs"; import { plStarts, plPer } from "../scripts/owners.mjs";
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) bad++; };
const st = { 0: { rows: [{ team_id: 99 }] }, 1: { rows: [1, 2, 3, 4].map((team_id) => ({ team_id })) }, 2: { rows: [] } }, r = plStarts(st, new Map([[10, 1], [11, 1], [12, 2], [13, 99]]));
ok(JSON.stringify(r.lg) === '{"1":[4,3,3,2]}', "4 clubs, 3 each to start, 3 started, 2 with none; the BigLeague and empty leagues left out", r.lg);
ok(JSON.stringify(r.c) === '{"1":2,"2":1,"3":0,"4":0}', "each club's own count", r.c);
for (const n of ["485", "486"]) { const S = JSON.parse(fs.readFileSync(new URL("../docs/seasons/" + n + "/season.json", import.meta.url))), due = S.leagues.filter((l) => l.league_id > 0).reduce((s, l) => s + l.teams * plPer(l.teams), 0); ok(due === S.season.fixtures, "Season " + n + ": games to start add up to SmallBall's own fixtures", [due, S.season.fixtures]); }
console.log(bad ? bad + " failed" : "all good"); process.exit(bad ? 1 : 0);

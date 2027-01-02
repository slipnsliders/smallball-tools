// ⚽ node tools/soccer-watch-test.mjs   checks what the soccer watch robot (scripts/soccer-watch.mjs) counts as news
import { look, next } from "../scripts/soccer-watch.mjs";
let bad = 0; const ok = (c, m) => { console.log((c ? "  ok   " : "  FAIL ") + m); if (!c) bad++; };
const pg = (t) => "<title>SmallBall Soccer</title>" + "x".repeat(20000) + t, at = "2026-12-26T23:00Z";
const a = look(pg('<span>v0.9.8</span> invite only')), s = next(null, a, at);
ok(a.state === "alpha" && a.ver === "0.9.8", "reads invite only and the version");
ok(look("<title>Error</title>") === null && look("<title>SmallBall Soccer</title>down") === null, "an error page is not news");
ok(next(s, a, "later") === null, "nothing new, nothing saved");
const b = next(s, look(pg("<b>v0.9.9</b> invite only")), "later");
ok(b.ver === "0.9.9" && b.since === at && b.log.length === 2, "a new version is logged, same state");
const c = next(b, look(pg("<b>v1.0.0</b> Welcome")), "open");
ok(c.state === "changed" && c.since === "open" && c.log.length === 3, "no more invite only = changed");
const od = pg("<b>v0.9.62</b> Everyone can start a club then. invite only");
ok(look(od, Date.UTC(2026, 11, 31)).state === "alpha" && look(od, Date.UTC(2027, 0, 2)).state === "changed", "open from the first season on, even with the old words still in the page");
ok(next(c, null, "x") === null, "a failed read changes nothing");
process.exit(bad ? 1 : 0);

// 🎬 Test for the Plays to watch robot's rules and words (no internet), and the page's data. usage: node tools/plays-test.mjs
import fs from "node:fs"; import { pick, words, cleanName, clubName, manName } from "../scripts/plays-words.mjs"; import { choose, loadFresh, back } from "../scripts/plays.mjs";
let bad = 0; const ok = (n, c, x = "") => { if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + n + (c ? "" : " " + JSON.stringify(x))); };
const e = (o) => ({ ck: 0, h: "B9", x: "", wu: 1000, pc: 1, who: "9. Sailor Jerry", t: 1, o0: 2, pit: "Julius Caesar*", bx: [5, 2, 1, 0], bs: 7, ct: 1100, ...o });
const game = (last, fin) => ({ sc: fin, gems: [], plays: [e({ h: "T1", t: 0, wu: 10, pc: 1, s0: [0, 0], sc: [0, 0], x: "A: base hit", bs: 0 }), e({ h: "B2", wu: 500, pc: 50, s0: [12, 2], sc: [12, 2], x: "foul ball", ct: 0 }), last] });
const slam = game(e({ pc: 388, wu: 9000, s0: [17, 14], sc: [17, 14], x: "9. Sailor Jerry homers (4 runs)" }), [17, 18]), p = pick(slam)[0];
ok("walk-off slam picked", p && p.walk && p.r === 4 && p.worst === 10, p);
const w = words(p, ["Head Hunters", "Flying Lavender Zebras"]);
ok("title", w.t === "Down 3. Last out. Bases loaded.", w.t); ok("tags", w.tags.join() === "walk,slam,down", w.tags);
ok("ending told only at the end", /grand slam/.test(w.after) && /18 to 17/.test(w.after) && !/slam|18|walk-off|homers? (it|wins)/i.test([w.t, w.info, w.say, w.cap, ...w.how].join(" ")), w);
ok("same title never twice", words(p, ["A B", "C D"], new Set([w.t])).t !== w.t);
ok("runs that don't add up are left out", !pick(game(e({ pc: 9, wu: 9000, s0: [17, 14], x: "9. Sailor Jerry homers (2 runs)" }), [17, 18])).length);
const c = game(e({ pc: 9, wu: 9000, s0: [3, 2], x: "RF — fly out" }), [3, 2]); c.gems = [{ k: "leaping-catch", who: "Glove Man", ck: 1200 }]; c.gems[0].ck = 9500; c.plays[2].ct = 9100;
ok("leaping catch that is an out", pick(c)[0]?.kind === "glove"); c.plays[2].x = "9. Sailor Jerry: base hit"; ok("a glove play that is a hit is not a catch", !pick(c).some((x) => x.kind === "glove"));
ok("names", clubName("No Good Massbags(AcA/THC)") === "No Good Massbags" && clubName("iMMORTAL HOSTiLiANS_BC_ -TkO-") === "iMMORTAL HOSTiLiANS" && manName("9. Sailor Jerry") === "Sailor Jerry" && manName("Kirk.") === "Kirk" && manName("30") === "30", [clubName("iMMORTAL HOSTiLiANS_BC_ -TkO-"), manName("30")]);
ok("rough names skipped", !cleanName("Pee Pee Poo Poo") && !cleanName("Nude Guys") && !cleanName("-") && cleanName("Alabama Taters", "Bob"));
const g = (id, n) => ({ id, a: { n, r: 11, s: 5, ln: [6, 0, 0, 0, 0, 0, 0, 0, 5] }, h: { n: "Zebras", r: 12, s: 5, ln: [0, 0, 0, 0, 0, 0, 0, 10, 2] } });
ok("seen, hand-picked and rough games left out", choose([g(1, "Taters"), g(2, "Taters"), g(3, "Nude Guys"), g(4, "Taters")], { 2: 1 }, new Set([4])).map((x) => x.g.id).join() === "1");
ok("days back", back("2027-01-02", 3) === "2026-12-30");
const F = loadFresh(fs.readFileSync(new URL("../docs/plays/fresh.js", import.meta.url), "utf8")); let hole = 0, pics = 0;
for (const x of F.games) for (const y of x.p) { if (/undefined|null|NaN/.test(JSON.stringify(y)) || !(y.at > 0)) hole++; if (!fs.existsSync(new URL(`../docs/plays/pics/${y.id}.jpg`, import.meta.url))) pics++; }
ok(`fresh.js: ${F.games.length} games, all filled in, each with its picture`, !hole && !pics, [hole, pics]);
console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);

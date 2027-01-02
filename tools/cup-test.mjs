// 🏆 Keep the Cup (keep-the-cup/KeepTheCup.gs): plays the soccer ladder's rules through the real script with a made-up sheet,
// form, clock, Discord and GitHub. Run: node tools/cup-test.mjs   (--boards also rewrites docs/cup/board.json and sample.json; not once the ladder is live)
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import assert from "node:assert"; import { fileURLToPath } from "node:url"; import { world, ladder, code_ as code } from "./cup-world.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let n = 0; const test = (name, f) => { f(); n++; console.log("✓ " + name); };

test("sign-up: soccer numbers only, one club per owner, and sending it again fixes a typo", () => {
  const W = world();
  assert.match(W.join("Al", 27), /soccer club number/); assert.match(W.join("Al", "S1008"), /soccer club number/); assert.equal(W.join("Al", "#1008"), "");
  assert.match(W.join("Bo", 1008), /already signed up/); assert.match(W.join("Bo", 1009, { [W.G.K.Q.OWNER]: "al OWNER" }), /one club per owner/);
  assert.equal(W.join("Al", 1010), ""); assert.equal(W.rows("Players").length, 1); assert.equal(W.rows("Players")[0].ClubNo, "1010");
  assert.match(W.charge("Al", W.TOP), /second club/); let b = W.board(); assert.equal(b.phase, "signup"); assert.equal(b.opens, null); assert.equal(b.signups.length, 1); assert.equal(b.ladder[0].rank, 1); W.go(30); W.tick(); assert.equal(W.rows("Points").length + W.rows("Charges").length, 0, "one club alone: no match and no points");
  assert.equal(W.join("Cy", 1011, { [W.G.K.Q.CLUB]: "=1+1", [W.G.K.Q.DISCORD_ID]: "123456789012345678" }), ""); assert.equal(W.rows("Players")[1].Club, "=1+1"); assert.equal(W.rows("Players")[1].DiscordID, "123456789012345678"); assert.equal(W.board().phase, "open");
});
test("the first sign-up is announced once, the second starts the season, and a rehearsal doesn't use either up", () => {
  const W = world(), said = (re) => W.rows("Posts").filter((p) => re.test(p.Text)).length; W.join("A", 1000); W.join("B", 1001); assert.equal(said(/IS OPEN!/), 1); assert.equal(said(/IS ON!/), 1); W.G.clear_();
  W.cfg("LIVE", "TRUE"); W.cfg("DISCORD_WEBHOOK_URL", "https://hook.test/main"); W.join("A", 1000); W.join("A", 1002); assert.equal(W.sent.length, 3); assert.match(W.sent[0].content, /first club in/); assert.match(W.sent[1].content, /IS OPEN![^]*right away[^]*forms\.test\/cup/);
  W.join("B", 1001); W.join("C", 1003); W.tick(); assert.equal(said(/IS OPEN!/), 1); assert.equal(said(/IS ON!/), 1); assert.match(W.sent[4].content, /IS ON![^]*A FC[^]*B FC[^]*Either of you starts it[^]*2 up: win by 2/); assert.ok(W.sent.every((x) => !/undefined|blind|NaN/i.test(x.content)));
});
test("a sheet from before 0.5: the club waiting for the draw gets its spot, the old dates are ignored, and the next club starts it", () => {
  const W = world(); W.cfg("LIVE", "TRUE"); W.sheets.Config.rows.push(["SEASON_START", "2027-01-11 00:00", ""], ["DRAW_TIME", "2027-01-10 20:00", ""]); W.join("A", 1000); W.sheets.Players.rows[1][8] = ""; W.props.STATE = JSON.stringify({ season: 1, rests: {}, announced: "live" }); const n = W.rows("Posts").length;
  W.tick(); assert.equal(W.ranks(), "1"); assert.equal(W.rows("Posts").length, n); W.sheets.Players.rows[1][8] = ""; W.join("B", 1001); assert.equal(W.order(), "A B"); assert.equal(W.board().phase, "open"); assert.equal(W.board().charges[0].type, "Final"); assert.equal(W.rows("Posts").filter((p) => /IS OPEN!/.test(p.Text)).length, 1);
  const V = world(); V.join("A", 1000); V.join("B", 1001); V.sheets.Players.rows[1][8] = V.sheets.Players.rows[2][8] = ""; V.sheets.Charges.rows.splice(1); delete V.props.STATE; V.tick(); assert.equal(V.order(), "A B"); assert.equal(V.board().charges.length, 1, "two already waiting: the next check starts it");
});
test("opening match: a draw is replayed, then the winner holds the Cup and the loser is #1; others can charge meanwhile", () => {
  const W = world(); ["A", "B", "C", "D"].forEach((x, i) => W.join(x, 1000 + i)); assert.equal(W.board().charges.length, 1);
  assert.match(W.charge("C", W.TOP), /Nobody holds the Cup/); assert.match(W.charge("C", "B"), /already in a match/); assert.equal(W.charge("D", "C"), ""); W.report("A", 1, 1, 801); W.report("B", 1, 1, 801); assert.match(W.last(), /Play it again/); assert.equal(W.board().holder, null);
  W.report("A", 0, 2, 802); W.report("B", 2, 0, 802); assert.equal(W.order(), "B A C D"); assert.equal(W.ranks(), "0,1,2,3"); assert.equal(W.rows("Reigns").length, 1); W.tick(); assert.equal(W.rows("Charges").filter((c) => c.Type === "Final").length, 1);
});
test("opening match nobody plays goes to the commish; if a club leaves before it's played, the next one steps in", () => {
  const W = world(); ["A", "B", "C"].forEach((x, i) => W.join(x, 1000 + i)); W.go(25); W.tick(); assert.equal(W.rows("Charges")[0].Status, "Review"); W.tick(); assert.equal(W.rows("Charges").length, 1);
  W.run(W.G.give_, W.mailOf("C")); assert.equal(W.order().split(" ")[0], "C"); assert.equal(W.ranks(), "0,1,2"); assert.equal(W.board().charges.length, 0); W.tick(); assert.equal(W.rows("Charges").length, 1);
  const V = world(); ["A", "B", "C"].forEach((x, i) => V.join(x, 1000 + i)); V.run(V.G.remove_, "a@x.test"); V.tick(); const c = V.board().charges; assert.equal(c.length, 1); assert.deepEqual([c[0].ch.name, c[0].df.name], ["B", "C"]); assert.match(V.last(), /new match for the first Cup/);
});
test("winning margins: 1 up any win, 2 up by 2, 3 up by 3, 4 up not allowed", () => {
  let W = ladder(); W.play("D", "C", 1, 0); assert.equal(W.order(), "A B D C E F G H");
  W = ladder(); W.play("D", "B", 2, 1); assert.equal(W.order(), "A B C D E F G H"); assert.match(W.last(), /had to win by \*\*2\*\*/);
  W = ladder(); W.play("D", "B", 2, 0); assert.equal(W.order(), "A D B C E F G H");
  W = ladder(); W.play("E", "B", 2, 0); assert.equal(W.order(), "A B C D E F G H"); W = ladder(); W.play("E", "B", 3, 0); assert.equal(W.order(), "A E B C D F G H");
  W = ladder(); assert.match(W.charge("F", "B"), /up to 3 spots/); assert.match(W.charge("B", "C"), /above you/); assert.match(W.charge("B", "B"), /yourself/); assert.match(W.charge("A", "B"), /You hold the Cup/);
});
test("draws keep the defender; a lost charge drops as many spots as it reached", () => {
  let W = ladder(); W.play("D", "C", 1, 1); assert.equal(W.order(), "A B C D E F G H"); assert.equal(W.rows("Players")[3].Draws, 1);
  W = ladder(); W.play("D", "B", 0, 1); assert.equal(W.order(), "A B C E F D G H"); W = ladder(); W.play("H", "E", 0, 1); assert.equal(W.order(), "A B C D E F G H");
  W = ladder(); W.cfg("DRAW_RULE", "REPLAY"); W.play("D", "C", 1, 1); assert.match(W.last(), /Play it again/); assert.equal(W.board().charges.length, 1); W.report("D", 1, 0); W.go(0.5); W.tick(); assert.equal(W.order(), "A B D C E F G H");
});
test("the Cup changes hands, and the old holder drops to #3", () => {
  const W = ladder(); W.play("B", W.TOP, 1, 0); assert.equal(W.order(), "B C D A E F G H"); assert.equal(W.ranks(), "0,1,2,3,4,5,6,7"); assert.match(W.last(), /CHANGES HANDS/);
  const r = W.rows("Reigns"); assert.equal(r.length, 2); assert.equal(r[0].EndedBy, "B"); assert.equal(r[1].End, "");
});
test("defending the Cup: points double, the loser drops to #5 and rests; a draw defends too and costs nothing", () => {
  const W = ladder(); W.play("B", W.TOP, 0, 1); assert.equal(W.order(), "A C D E F B G H"); assert.equal(W.board().holder.points, 10); assert.match(W.charge("B", "F"), /recovering/); W.go(0.8); assert.equal(W.charge("B", "F"), "");
  W.play("C", W.TOP, 2, 2); assert.equal(W.board().holder.points, 30); assert.equal(W.order().split(" ")[1], "C");
});
test("title shots: #1 first, then one more spot every 4 h 20, down to #5; any win takes it from any spot", () => {
  const W = ladder(); assert.match(W.charge("C", W.TOP), /#1 only/); W.go(4.4); W.tick(); assert.match(W.last(), /#1 to #2/); assert.match(W.charge("D", W.TOP), /#1 to #2/);
  W.go(48); W.tick(); assert.equal(W.board().openTo, 5); assert.equal(W.board().nextOpen, null); assert.match(W.charge("G", W.TOP), /#1 to #5/); W.play("F", W.TOP, 1, 0); assert.equal(W.order(), "F B C A D E G H"); assert.equal(W.board().openTo, 1);
});
test("one match at a time, one title match at a time, and 24 hours before a rematch", () => {
  const W = ladder(); W.go(5); W.charge("B", W.TOP); assert.match(W.charge("C", W.TOP), /already playing for the Cup/); assert.match(W.charge("C", "B"), /already in a match/); assert.match(W.charge("B", "A"), /finish/);
  W.play("E", "D", 1, 0); assert.match(W.charge("D", "E"), /played recently/); W.go(24); assert.equal(W.charge("D", "E"), "");
});
test("reports: scores must agree, a match counts once, silence calls it off, one report is enough", () => {
  let W = ladder(); W.charge("D", "C"); W.report("D", 2, 1, 900); assert.doesNotMatch(W.last(), /2-1|2–1/); assert.equal(JSON.stringify(W.board().charges).includes("2-1"), false); W.report("C", 2, 1, 900); assert.equal(W.rows("Charges")[1].Status, "Review");
  W.run((w) => W.G.settle_(w, W.G.chargeById_(w, "K-0002"), "2-1", "commish")); assert.equal(W.order(), "A B D C E F G H"); assert.throws(() => W.run((w) => W.G.chargeById_(w, "K-0002")), /already settled/);
  W.charge("F", "E"); assert.match(W.report("F", 1, 0, 900), /already been used/); assert.match(W.report("F", "x", 0), /whole numbers/); W.go(4); W.tick(); assert.match(W.last(), /is off/); assert.equal(W.order(), "A B D C E F G H"); assert.match(W.report("F", 1, 0), /no match to report/);
  W = ladder(); W.charge("D", "C"); W.report("C", 0, 1); W.go(1); W.tick(); assert.equal(W.order(), "A B C D E F G H"); W.go(2.1); W.tick(); assert.equal(W.order(), "A B D C E F G H");
  W = ladder(); W.charge("D", "C"); W.report("D", 1, 0, 900); W.report("C", 0, 1, 901); assert.equal(W.rows("Charges")[1].Status, "Review");
});
test("how to play: the post links the other club's page, and a club can be renamed or swapped on the same spot", () => {
  const W = ladder(); W.charge("D", "C"); assert.match(W.last(), /\[C FC\]\(<https:\/\/play\.smallball\.com\/soccer#\/club\/1002>\) and press \*\*Play an exhibition/); assert.match(W.last(), /report the score by/);
  assert.match(W.join("D", 1700), /match to finish/); assert.equal(W.join("E", 1701, { [W.G.K.Q.CLUB]: "New FC" }), ""); assert.equal(W.order(), "A B C D E F G H"); assert.match(W.last(), /E FC · ⚽ #1004 is now .*New FC · ⚽ #1701/); assert.equal(W.join("E", 1701, { [W.G.K.Q.CLUB]: "New FC" }), ""); assert.match(W.join("F", 1000), /already signed up/);
});
test("match file: a charge settles from the real match, first one only, either club at home, never an older or unshown one", () => {
  const iso = (W, h) => new Date(W.t + h * 3600e3).toISOString(), put = (W, ...m) => { W.file = { v: 1, checked: iso(W, 0), matches: m }; };
  const off = (W, re) => W.board().charges.length === 0 && W.rows("Posts").some((p) => re.test(p.Text));
  const on = () => { const W = ladder(); W.cfg("MATCH_FILE", "https://matches.test/"); W.cfg("MATCH_HOURS", 1); return W; };
  let W = on(); const old = [700, 1003, 1002, 5, 0, "big", iso(W, -0.1), iso(W, 0)]; W.charge("D", "C"); assert.match(W.last(), /posts here by itself/);
  W.go(0.5); put(W, old, [703, 1003, 1002, 4, 0, "exhibition", iso(W, -0.1), iso(W, 0)], [702, 1002, 1003, 1, 0, "exhibition", iso(W, -0.3), iso(W, 0)], [701, 1003, 1004, 3, 0, "big", iso(W, -0.3), iso(W, 0)]); W.tick();
  assert.equal(W.order(), "A B C E D F G H", "702 came first and D lost it 0-1 away"); assert.equal(W.rows("Results").at(-1).MatchNo, "702"); assert.equal(W.rows("Results").at(-1).Source, "match record"); assert.match(W.report("D", 4, 0), /settled by itself/);
  W = on(); W.charge("D", "C"); W.report("D", 9, 0, 800); W.go(0.1); put(W, [800, 1003, 1002, 1, 1, "big", iso(W, -0.05), iso(W, 0)]); W.tick(); assert.equal(W.order(), "A B C D E F G H", "the record beats a wrong report");
  W = on(); W.charge("D", "C"); W.go(1.2); put(W); W.tick(); assert.equal(W.board().charges.length, 1, "may still be showing"); W.go(0.5); put(W); W.tick(); assert.ok(off(W, /is off: no match was found/));
  for (const bad of [null, "oops", { matches: [] }, { checked: "x", matches: [] }]) { W = on(); W.charge("D", "C"); W.file = bad; W.go(4); W.tick(); assert.equal(W.board().charges.length, 1); W.report("D", 1, 0); W.go(0.5); W.tick(); assert.equal(W.order(), "A B D C E F G H", "the form still works without the file"); W.charge("F", "E"); W.go(7.1); W.tick(); assert.match(W.rows("Charges").at(-1).Status, /Review/, "never called off blind"); put(W, [900, 1004, 1005, 0, 2, "exhibition", iso(W, -6.9), iso(W, -6.7)]); W.tick(); assert.equal(W.rows("Results").at(-1).MatchNo, "900", "and it still settles once the file is back"); }
  W = on(); W.charge("D", "C"); W.go(0.5); put(W, [901, 1003, 1002, 3, 0, "big", iso(W, -0.45), iso(W, 0), iso(W, -0.55)]); W.tick(); assert.equal(W.board().charges.length, 1, "pressed before the charge, shown after it"); W.go(0.9); put(W, [902, 1003, 1002, 3, 0, "exhibition", iso(W, -0.35), iso(W, 0), iso(W, -0.45)]); W.tick(); assert.equal(W.order(), "A B D C E F G H", "pressed just in time");
  W = world(); W.cfg("MATCH_FILE", "https://matches.test/"); W.join("A", 1000); W.go(1); W.join("B", 1001); const early = [1, 1000, 1001, 3, 0, "big", iso(W, -0.5), iso(W, -0.3)]; W.go(1); put(W, early); W.tick(); assert.equal(W.board().holder, null, "played before the second sign-up doesn't count"); put(W, early, [2, 1001, 1000, 2, 0, "big", iso(W, -0.5), iso(W, 0)]); W.tick(); assert.equal(W.board().holder.name, "B");
});
test("an old form page still finds the right club after the ladder moved", () => {
  const W = ladder(), old = W.choices.find((c) => c.includes(" · C · ")); W.play("D", "C", 1, 0); assert.equal(W.G.submit_("e@x.test", { [W.G.K.Q.ACTION]: W.G.K.ACT.CHARGE, [W.G.K.Q.OPPONENT]: old }), ""); assert.match(W.last(), /#4 goes for #3[^]*C FC/);
});
test("Revenge: earned with 500 points, must beat the losing margin, and blocks other title shots", () => {
  const start = () => { const W = ladder(); W.sheets.Reigns.rows[1][5] = 600; W.play("B", W.TOP, 2, 0); assert.match(W.last(), /Revenge match/); return W; };
  let W = start(); assert.match(W.charge("C", W.TOP), /Revenge match is pending/); assert.match(W.charge("D", "A"), /Revenge|above you/); assert.match(W.revenge("C"), /don't have/); assert.equal(W.revenge("A"), ""); assert.match(W.revenge("A"), /already declared/);
  W.report("A", 2, 0); W.go(0.5); W.tick(); assert.equal(W.board().holder.name, "B"); assert.match(W.rows("Results").at(-1).Outcome, /keeps the Cup/); assert.equal(W.board().holder.defenses, 1);
  W = start(); W.revenge("A"); W.report("A", 3, 0); W.go(0.5); W.tick(); assert.equal(W.order().split(" ").slice(0, 2).join(" "), "A B"); assert.equal(W.ranks(), "0,1,2,3,4,5,6,7");
  W = start(); W.go(13); W.tick(); assert.ok(W.rows("Posts").some((p) => /Revenge match ran out/.test(p.Text))); assert.equal(W.charge("C", W.TOP), "");
});
test("leaving: matches are called off, the ladder closes up, and a taken-off club can't walk back in", () => {
  const W = ladder(); W.charge("D", "C"); W.run(W.G.remove_, "c@x.test"); assert.equal(W.order(), "A B D E F G H"); assert.equal(W.ranks(), "0,1,2,3,4,5,6"); assert.match(W.join("C", 1002), /commish/);
  W.run(W.G.remove_, "a@x.test"); assert.equal(W.board().holder, null); W.run(W.G.give_, "e@x.test"); assert.equal(W.order(), "E B D F G H"); W.tick();
});
test("daily points and the season's end: open matches finish first, then awards, then no more charges", () => {
  const W = ladder(); W.at("2027-01-12T20:00:00Z"); W.tick(); assert.equal(W.board().points[0].n, 10); W.tick(); assert.equal(W.rows("Points").length, 8);
  W.at("2027-02-07T06:30:00Z"); assert.equal(W.charge("C", "B"), ""); W.at("2027-02-07T07:10:00Z"); W.tick(); assert.equal(W.board().phase, "open"); assert.match(W.charge("E", "D"), /over/); W.report("C", 4, 1); W.go(0.5); W.tick();
  const b = W.board(); assert.equal(b.phase, "closed"); assert.ok(b.awards.some((a) => a.award === "Cup Holder" && a.name === "A")); assert.ok(b.awards.some((a) => a.award === "Biggest win" && a.value === "4-1")); assert.match(W.rows("Posts").at(-1).Text, /Season 1 of Keep the Cup is over/); const c = W.rows("Posts").length; W.go(24); W.tick(); assert.equal(W.rows("Posts").length, c, "closes once");
});
test("rehearsal: nothing leaves the sheet until LIVE is TRUE", () => {
  const W = ladder(); W.props.GITHUB_TOKEN = "k"; W.cfg("DISCORD_WEBHOOK_URL", "https://hook.test/main"); W.charge("B", "C"); W.play("D", "C", 1, 0); assert.equal(W.sent.length + W.gh.length + W.mail.length, 0); assert.ok(W.rows("Posts").every((p) => p.Status === "Preview"));
  W.cfg("LIVE", true); W.play("F", "E", 1, 0); assert.equal(W.sent.length, 3, "only new posts go out, not the rehearsal"); assert.ok(W.sent.every((s) => s.allowed_mentions.parse.join() === "users")); assert.ok(W.gh.length > 0);
  const g = W.gh.length; W.tick(); assert.equal(W.gh.length, g, "no change, no save"); W.answer = 500; W.charge("H", "G"); assert.equal(W.rows("Posts").at(-1).Status, "Waiting"); W.answer = 204; W.tick(); assert.equal(W.rows("Posts").at(-1).Status, "Sent"); W.charge("A", "B"); assert.equal(W.mail.length, 1);
});
test("trying it with a real match: one person, two club numbers, and only in rehearsal", () => {
  const W = world(); W.cfg("MATCH_FILE", "https://matches.test/"); W.cfg("MATCH_HOURS", 1); assert.throws(() => W.G.try_("1234"), /two different/); assert.match(W.G.try_("1234, 5678"), /club\/5678/); W.go(0.4); const iso = (h) => new Date(W.t + h * 3600e3).toISOString();
  W.file = { checked: iso(0), matches: [[75, 1234, 5678, 2, 1, "exhibition", iso(-0.3), iso(-0.1), iso(-0.31)]] }; W.tick(); assert.equal(W.rows("Results")[0].Outcome, "TestChallenger takes #1"); assert.equal(W.sent.length + W.gh.length, 0); assert.ok(!W.rows("Log").some((l) => l.What === "ERROR"));
  W.G.clear_(); W.cfg("LIVE", "TRUE"); assert.throws(() => W.G.try_("1234 5678"), /real ladder/); assert.equal(W.rows("Players").length, 0);
});
test("clearing the rehearsal empties the ladder, and refuses once it is real", () => {
  const W = ladder(); W.cfg("LIVE", "TRUE"); assert.throws(() => W.G.clear_(), /real ladder/); assert.equal(W.rows("Players").length, 8); W.cfg("LIVE", "FALSE"); W.G.clear_(); assert.equal(W.rows("Players").length + W.rows("Posts").length, 0); assert.equal(W.props.STATE, undefined); assert.equal(W.board().phase, "signup"); assert.equal(W.choices.length, 1); assert.equal(W.join("A", 1000), "");
});
test("Discord: sign up, see who you can charge, charge, report, and nobody gets in without the shared key", () => {
  const W = ladder(), id = "111111111111111111"; assert.match(W.bot({ action: "me" }).content, /isn't connected/); W.props.BOT_SECRET = "key"; assert.equal(W.bot({ action: "ping" }).content, "pong"); assert.match(W.bot({ secret: "no", action: "ping" }).content, /isn't connected/);
  assert.match(W.dc(id, "me").content, /aren't on the ladder/); assert.match(W.dc(id, "charge", { no: "1007" }).content, /^❌ You have no club/); assert.equal(W.mail.length, 0);
  assert.match(W.dc(id, "join", { no: "27", club: "Zed FC", owner: "Zed", old: "no" }).content, /^❌ "27" isn't a soccer/);
  let r = W.dc(id, "join", { as: "Zed", no: "1500", club: "Zed FC", owner: "Zed Smith", old: "no" }); assert.ok(r.ok); assert.match(r.content, /^✅ .*joins the ladder at the bottom, \*\*#8\*\*[^]*Rehearsal/); assert.equal(W.rows("Players").at(-1).Email, "discord:" + id);
  r = W.dc(id, "charge_menu"); assert.deepEqual(r.components.flatMap((x) => x.components).map((b) => b.custom_id), ["kcup_c:1005", "kcup_c:1006", "kcup_c:1007"]); assert.match(r.components[0].components[0].label, /#5 · F · F FC · win by 3/);
  r = W.dc(id, "charge", { no: "1006" }); assert.ok(r.ok); assert.match(r.content, /win by 2/); assert.doesNotMatch(r.content, /you've been charged/); assert.equal(r.play, "https://play.smallball.com/soccer#/club/1006"); assert.equal(r.data.open.name, "G"); assert.match(W.last(), /<@111111111111111111>, open/);
  assert.match(W.dc(id, "charge", { no: "1007" }).content, /already have a match/); r = W.dc(id, "me"); assert.match(r.content, /You charged G/); assert.ok(r.components[0].components.some((b) => b.custom_id === "kcup_report"));
  assert.ok(W.dc(id, "report", { match: "900", my: "2", their: "0" }).ok); W.go(0.5); W.tick(); assert.equal(W.order(), "A B C D E F Zed G H"); assert.equal(W.ranks(), "0,1,2,3,4,5,6,7,8");
  const again = W.dc(id, "join", { as: "Zed", no: "1501", club: "Zed Two", owner: "Zed Smith", old: "no" }); assert.match(again.content, /on the same spot/); assert.equal(W.rows("Players").length, 9); assert.ok(W.mail.every((m) => !/^discord:/.test(m[0])));
  W.run(W.G.remove_, "discord:" + id); assert.match(W.dc(id, "join", { as: "Zed", no: "1502", club: "Z3", owner: "Zed", old: "no" }).content, /commish took this club off/); assert.match(W.dc(id, "nonsense").content, /aren't on the ladder/);
});
test("one tap on the website: same rules, and the button list is exactly who the ladder lets you charge", () => {
  const W = ladder(); W.props.BOT_SECRET = "key"; W.go(9);
  for (const x of "ABCDEFGH") { const s = W.web(W.mailOf(x), "me").data, can = new Set(s.targets.map((t) => t.no)); for (let i = 0; i < 8; i++) { const snap = JSON.stringify([W.props, Object.fromEntries(Object.entries(W.sheets).map(([k, v]) => [k, v.rows]))]), ok = W.web(W.mailOf(x), "charge", { no: String(1000 + i) }).ok; assert.equal(ok, can.has(String(1000 + i)), x + " at " + i); const [p, r] = JSON.parse(snap); W.props = p; for (const k in r) W.sheets[k].rows.splice(0, 1e6, ...r[k].map((q) => q.map((v) => typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v) ? new Date(v) : v))); } }
  assert.equal(W.web(W.mailOf("B"), "me").data.targets[0].rank, 0); assert.match(W.web("", "me").content, /Sign in/); assert.match(W.web("x", "join").content, /Sign in/);
  const r = W.web("new@x.test", "join", { no: "1600", club: "New", owner: "Newt Jones", name: "Newt Jones", old: "No" }); assert.ok(r.ok); assert.equal(r.data.me.name, "Newt"); assert.doesNotMatch(JSON.stringify(r.content), /@x\.test|Jones/);
});
test("linking: Discord and email become one club, with a code that works once", () => {
  const W = ladder(), id = "222222222222222222", X = "333333333333333333"; W.props.BOT_SECRET = "key"; const code = (i) => /\*\*([A-Z2-9]{8})\*\*/.exec(W.dc(i, "code").content)[1];
  let c = code(id); assert.match(W.web(W.mailOf("D"), "link", { code: "WRONG123" }).content, /isn't right/); assert.ok(W.web(W.mailOf("D"), "link", { code: c.toLowerCase() }).ok); assert.equal(W.dc(id, "me").data.me.name, "D"); assert.ok(W.dc(id, "me").data.me.linked); assert.match(W.web(W.mailOf("E"), "link", { code: c }).content, /isn't right/);
  W.dc(X, "join", { as: "Xi", no: "1700", club: "Xi", owner: "Xi", old: "no" }); c = code(X); assert.match(W.web(W.mailOf("E"), "link", { code: c }).content, /each have their own club/); assert.ok(W.web("xi@x.test", "link", { code: c }).ok); assert.equal(W.web("xi@x.test", "me").data.me.no, "1700");
  assert.equal(W.G.submit_("xi@x.test", { [W.G.K.Q.ACTION]: W.G.K.ACT.CHARGE, [W.G.K.Q.OPPONENT]: "⚽ #1007" }), ""); assert.equal(W.rows("Charges").at(-1).Challenger, "discord:" + X);
  c = code("444444444444444444"); W.go(0.3); assert.match(W.web(W.mailOf("F"), "link", { code: c }).content, /ran out/); assert.doesNotMatch(JSON.stringify(W.board()), /x\.test|\d{18}/);
});
test("Revenge and a sheet from before the bot: the button declares it, and the missing column gets added", () => {
  const W = ladder(); W.props.BOT_SECRET = "key"; W.cfg("REVENGE_POINTS", 5); W.play("B", W.TOP, 0, 1); W.go(20); W.play(W.spots()[1], W.TOP, 2, 0); const r = W.web(W.mailOf("A"), "me").data; assert.equal(r.revenge.need, 3); assert.match(r.why, /Revenge/); assert.ok(W.web(W.mailOf("A"), "revenge").ok); assert.equal(W.rows("Charges").at(-1).Type, "Revenge");
  const V = world(); V.sheets.Players.rows[0].pop(); V.join("A", 1000); V.G.columns_(); assert.equal(V.sheets.Players.rows[0].at(-1), "WebEmail"); V.join("B", 1001); assert.equal(V.rows("Players").length, 2);
});
test("the board is public: no emails, owner names or IDs, and it can never save over the Hill's", () => {
  const W = ladder(); W.join("Jane Doe", 1500, { [W.G.K.Q.DISCORD_ID]: "123456789012345678" }); for (const [x, y] of [["Ann Lee", "Ann"], ["José García López", "José"], ["The Sweeper", "The Sweeper"], ["Big Al Lee", "Big Al"], ["slip_n", "slip_n"], ["a@b.co", "Someone"]]) assert.equal(W.G.shown_({ Discord: x }), y); const s = JSON.stringify(W.board()); assert.doesNotMatch(s, /@|owner"|FC owner|123456789012345678|Doe"/);
  W.props.GITHUB_TOKEN = "k"; W.cfg("LIVE", "TRUE"); W.cfg("GITHUB_PATH", "docs/hill/board.json"); W.tick(); assert.equal(W.gh.length, 0); assert.match(W.rows("Log").at(-1).Details, /docs\/cup/); for (const p of ["docs/cup/../hill/board.json", "docs/cup/a/b.json"]) assert.throws(() => W.G.boardPath_({ GITHUB_PATH: p }), /docs\/cup/);
  W.cfg("GITHUB_PATH", "docs/cup/board.json"); W.tick(); assert.match(W.gh[0].u, /slipnsliders\/smallball-tools\/contents\/docs\/cup\/board\.json$/);
  const H = world(); H.sheets.Challenges = {}; assert.throws(() => H.G.setup(), /own new Google Sheet/); assert.doesNotMatch(code, /discord\.com\/api\/webhooks/);
});
test("a whole random season never breaks the ladder", () => {
  for (let k = 0; k < 5; k++) { const names = [..."ABCDEFGHIJKL"].map((x) => x + x.toLowerCase()), W = ladder(names), R = (m) => Math.floor(Math.random() * m);
    for (let i = 0; i < 120; i++) { const a = names[R(12)], b = R(4) ? W.order().split(" ")[Math.max(0, W.order().split(" ").indexOf(a) - 1 - R(3))] : W.TOP; if (!W.charge(a, b === W.board().holder?.name ? W.TOP : b)) { if (R(6)) W.report(a, R(5), R(4)); } else if (!R(3)) W.revenge(a); W.go(R(5)); W.tick();
      assert.equal(W.ranks(), "0,1,2,3,4,5,6,7,8,9,10,11"); assert.equal(W.rows("Reigns").filter((r) => !r.End).length, W.board().phase === "closed" ? 0 : 1); assert.ok(!W.rows("Log").some((l) => l.What === "ERROR"), JSON.stringify(W.rows("Log").find((l) => l.What === "ERROR"))); } }
});

// --boards writes the website's two starting files with the real script: the empty board and the made-up sample
if (process.argv.includes("--boards")) {
  const out = (f, W) => (W.cfg("MATCH_FILE", "https://matches.test/"), W.cfg("MATCH_HOURS", 1), fs.writeFileSync)(path.join(root, "docs/cup", f), JSON.stringify(W.board()) + "\n");
  out("board.json", world());
  const names = ["OffsideOtis", "Nutmeg", "CornerKicker", "BigBoot", "CleanSheetPete", "Wingback", "StoppageTim", "Sweeper", "LeftPost", "ThrowIn"], W = ladder(names), [, b, c, d, e, , g] = names;
  W.go(9); W.play(d, c, 2, 1); W.play(b, W.TOP, 0, 1); W.go(20); W.play(g, e, 1, 1); W.go(4); W.play(W.spots()[1], W.TOP, 3, 1); W.go(18); W.play(W.spots()[4], W.spots()[2], 2, 0); W.play(W.spots()[8], W.spots()[7], 0, 2); W.go(16); W.tick(); W.play(W.spots()[2], W.TOP, 1, 1); W.go(6); W.tick(); W.charge(W.spots()[1], W.TOP); W.charge(W.spots()[6], W.spots()[4]); W.charge(W.spots()[9], W.spots()[8]); W.report(W.spots()[9], 2, 1);
  out("sample.json", W);
}
console.log(`All ${n} checks passed.`);

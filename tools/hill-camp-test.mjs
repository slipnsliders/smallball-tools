// ⛺ No camping at #1: 3 days without a title shot = down to #2 and heavy until a played charge. Sheets and Discord are faked. Run: node tools/hill-camp-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), H = 36e5, DAY = 864e5;
let props, clock, P, ch, posts, locked, resting, cooling, wild;
const G = vm.createContext({ console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, Utilities: { formatDate: (d) => new Date(d).toISOString() } });
vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G);
const C = {}, base = { SEASON: 2, CAMP_ON: "TRUE", CAMP_FROM_SEASON: 2, CAMP_DAYS: 3, CAMP_WARN_DAYS: 2, CAMP_PENALTY: "drop+heavy", CHALLENGE_REACH: 3, STATE_REVENGE_EX_ACE: "", SEASON_START: "", SEASON_END: "" };
Object.assign(G, { cfg_: () => C, now_: () => new Date(clock), players_: () => ({ rows: P }), challenges_: () => ({ rows: ch }), readTable_: () => ({ rows: [] }), writeRow_: () => {}, trackClimb_: () => {}, log_: () => {}, post_: (s) => posts.push(s), refreshFormChoices: () => {}, potTick_: () => {}, linksLine_: () => "", homegrown_: () => ({}), slotClubs_: () => ({}), swapHeavy_: () => ({}), moundOpenTo_: () => 5, bellState_: () => ({}), wild_: () => wild, chargeLock_: (p) => locked[p.Email], restUntil_: (e) => resting[e], inCooldown_: () => cooling });
const reset = () => { Object.assign(C, base); clock = Date.parse("2027-01-10T18:00:00Z"); props = {}; posts = []; locked = {}; resting = {}; cooling = null; wild = false; ch = []; P = [0, 1, 2, 3, 4].map((r) => ({ Email: "p" + r, Discord: "o" + r, Club: "Club " + r, ClubID: "" + (100 + r), Rank: r, Status: "Active", Joined: new Date(0) })); tick(); };
const tick = () => G.campTick_(C), run = (hours) => { for (let i = 0; i < hours * 12; i++) { clock += H / 12; tick(); } };
const order = () => [...P].sort((a, b) => a.Rank - b.Rank).map((p) => p.Email.slice(1)).join(""), heavy = (r) => !!G.heavy_(P[r]);
const charge = (r, df, Type, Status) => { const c = { ID: "C" + ch.length, Type, Status, Challenger: "p" + r, Defender: "p" + df, Created: new Date(clock) }; ch.push(c); return c; };

// heads-up once at 2 days, then #2 and heavy at 3; the next club is on the clock
reset(); run(47.5); assert.equal(posts.length, 0); run(1); assert.equal(posts.length, 1); assert.match(posts[0], /next \*\*24 hours\*\*/); run(23); assert.equal(order(), "01234"); run(1); assert.equal(order(), "02134"); assert.equal(posts.length, 2); assert.match(posts[1], /#1 → \*\*#2\*\*.*heavy/); assert.ok(heavy(1)); assert.ok(!heavy(2));
run(71); assert.equal(order(), "02134"); run(2); assert.equal(order(), "01234", "the next camper pays too");
// heavy: a real charge is refused with the camping reason, and a played charge (not a void one) clears it
reset(); run(73); assert.throws(() => G.doChallenge_({ email: "p1", f: { [vm.runInContext("Q.OPPONENT", G)]: vm.runInContext("ACE_CHOICE", G) } }, C), /camping at #1/);
clock += H; const v = charge(1, 2, "Ladder", "Accepted"); tick(); assert.ok(heavy(1)); v.Status = "Void"; tick(); assert.ok(heavy(1)); const d = charge(1, 2, "Ladder", "Accepted"); clock += H; d.Status = "Done"; tick(); assert.ok(!heavy(1));
// a title shot starts the clock over; a void one, or a ladder charge from someone else, doesn't
reset(); run(60); const t = charge(1, 0, "Title", "Accepted"); run(1); t.Status = "Done"; run(60); assert.equal(order(), "01234"); run(13); assert.equal(order(), "02134");
reset(); run(60); const u = charge(1, 0, "Title", "Accepted"); run(1); u.Status = "Void"; run(13); assert.equal(order(), "02134");
// time it can't charge the Ace doesn't count
for (const [on, off] of [[() => { locked.p1 = {}; }, () => { locked = {}; }], [() => { resting.p1 = 1; }, () => { resting = {}; }], [() => { cooling = new Date(); }, () => { cooling = null; }], [() => { wild = true; }, () => { wild = false; }], [() => { C.STATE_REVENGE_EX_ACE = "p3"; }, () => { C.STATE_REVENGE_EX_ACE = ""; }], [() => charge(3, 0, "Title", "Accepted"), () => { ch = []; }], [() => charge(2, 1, "Ladder", "Accepted"), () => { ch = []; }], [() => { props.AAR = '{"phase":"armed","members":[]}'; }, () => { delete props.AAR; }], [() => { P[0].DiscordID = P[1].DiscordID = "9"; }, () => { P[0].DiscordID = ""; }], [() => { props.POST_QUEUE = '[{"lad":""}]'; }, () => { delete props.POST_QUEUE; }]]) { reset(); run(40); on(); run(100); assert.equal(order(), "01234", String(on)); off(); run(31); assert.equal(order(), "01234", String(on)); run(2); assert.equal(order(), "02134", String(on)); }
// the script being down doesn't count either; #2 in a fight waits; a new #1 gets a full clock; alone on the ladder is fine
reset(); run(40); clock += 5 * DAY; tick(); assert.equal(order(), "01234"); reset(); run(71); const w = charge(3, 2, "Ladder", "Accepted"); run(5); assert.equal(order(), "01234"); assert.ok(!heavy(1)); w.Status = "Done"; tick(); assert.equal(order(), "02134");
reset(); run(70); P[1].Rank = 2; P[2].Rank = 1; run(10); assert.equal(order(), "02134"); assert.equal(G.campLeft_(C, P[2]), 62); assert.equal(G.campLeft_(C, P[1]), null);
reset(); P = P.slice(0, 2); run(100); assert.equal(order(), "01"); assert.ok(!heavy(1));
// the other two penalties, a new season, and nothing on the Holiday Ladder, switched off or on the Farm
reset(); C.CAMP_PENALTY = "heavy"; run(150); assert.equal(order(), "01234"); assert.ok(heavy(1)); assert.equal(posts.length, 2); reset(); C.CAMP_PENALTY = "drop"; run(73); assert.equal(order(), "02134"); assert.ok(!heavy(1));
reset(); run(73); assert.ok(heavy(1)); C.SEASON = 3; tick(); assert.ok(!heavy(1));
for (const o of [{ SEASON: 1.5 }, { CAMP_ON: "FALSE" }]) { reset(); props = {}; Object.assign(C, o); run(100); assert.equal(order(), "01234"); assert.equal(posts.length, 0); assert.deepEqual(props, {}); }
reset(); props = {}; G.withLad_("farm", () => run(100)); assert.equal(order(), "01234"); assert.deepEqual(props, {});
console.log("Hill no-camping test: all good");

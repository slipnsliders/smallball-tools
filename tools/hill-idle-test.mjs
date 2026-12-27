// 💤 ZZZ mode: clubs that stop charging slide one spot a day. Sheets and Discord are faked. Run: node tools/hill-idle-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), H = 36e5, DAY = 864e5;
let props = {}, clock, P, ch, reigns, posts, locked, resting;
const mt = (d, f) => { const x = new Date(+d - 7 * H).toISOString(); return f === "H" ? x.slice(11, 13) : x.slice(0, 10); };
const G = vm.createContext({ console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, Utilities: { formatDate: (d, z, f) => mt(d, f) } });
vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G);
const C = { SEASON: 2, ZZZ_FROM_SEASON: 2, ZZZ_ON: "TRUE", ZZZ_DAYS: 5, ZZZ_WARN_DAYS: 4, ZZZ_HOUR: 10, SEASON_START: "", SEASON_END: "" };
Object.assign(G, { cfg_: () => C, now_: () => new Date(clock), players_: () => ({ rows: P }), challenges_: () => ({ rows: ch }), readTable_: () => ({ rows: reigns }), writeRow_: () => {}, trackClimb_: () => {}, log_: () => {}, post_: (s) => posts.push(s), refreshFormChoices: () => {}, potTick_: () => {}, linksLine_: () => "", chargeLock_: (p) => locked[p.Email], restUntil_: (e) => resting[e] });
const T0 = Date.parse("2027-01-10T18:00:00Z");   // 11 AM Mountain
const reset = (n = 5) => { clock = T0; props = { ZZZ_S2: JSON.stringify({ from: 1 }) }; posts = []; locked = {}; resting = {}; reigns = []; P = Array.from({ length: n + 1 }, (_, r) => ({ Email: "p" + r, Discord: "o" + r, Club: "Club " + r, ClubID: "" + (100 + r), Rank: r, Status: "Active", Joined: new Date(T0 - 60 * DAY) })); ch = P.map((p) => charge(p.Rank, 1)); };
const charge = (r, days, Status = "Done", df = 0) => ({ Type: "Ladder", Status, Challenger: "p" + r, Defender: "p" + df, Created: new Date(T0 - days * DAY) });
const idle = (r, days) => { ch = ch.filter((c) => c.Challenger !== "p" + r); ch.push(charge(r, days)); }, tick = (h = 0) => { clock += h * H; G.zzzTick_(C); };
const order = () => P.filter((p) => p.Rank !== "").sort((a, b) => a.Rank - b.Rank).map((p) => p.Email.slice(1)).join("");

reset(); tick(); assert.equal(order(), "012345"); assert.equal(posts.length, 0, "everyone awake = quiet");
// one spot a day, however often the check runs, down to the bottom, and a played charge stops it
reset(); idle(2, 6); tick(); tick(0.1); tick(3); assert.equal(order(), "013245"); assert.equal(posts.length, 1); assert.match(posts[0], /#2 → \*\*#3\*\* · 6 days/);
ch.forEach((c) => { if (c.Challenger !== "p2") c.Created = new Date(T0 + 3 * DAY); }); tick(21); assert.equal(order(), "013425"); ch.push({ ...charge(2, 0), Created: new Date(clock) }); tick(24); assert.equal(order(), "013425");
// being charged, or a charge nobody played, doesn't wake a club; the last spot just stays
reset(); idle(2, 6); ch.push(charge(4, 0.5, "Done", 2), charge(2, 0.5, "Void")); tick(); assert.equal(order(), "013245"); reset(); idle(5, 9); tick(); assert.equal(order(), "012345"); assert.equal(posts.length, 0);
// the Ace is exempt, and time on the mound doesn't count after a reign
reset(); idle(0, 20); tick(); assert.equal(order(), "012345"); reset(); idle(1, 20); reigns = [{ Email: "p1", End: new Date(T0 - 2 * DAY) }]; tick(); assert.equal(order(), "012345");
// two sleepers in a row both drop; sleepers at the bottom don't swap with each other
reset(); idle(2, 6); idle(3, 6); tick(); assert.equal(order(), "014235"); reset(); idle(4, 6); idle(5, 6); tick(); assert.equal(order(), "012345");
// an open charge (theirs or the club below) waits, then the drop still comes the same day
for (const r of [2, 3]) { reset(); idle(2, 6); ch.push(charge(5, 0, "Accepted", r)); tick(); assert.equal(order(), "012345"); ch.at(-1).Status = "Done"; tick(1); assert.equal(order(), "013245"); }
// a result still airing on this ladder waits; one on the other ladder doesn't
reset(); idle(2, 6); props.POST_QUEUE = JSON.stringify([{ at: 0, lad: "" }]); tick(); assert.equal(order(), "012345"); props.POST_QUEUE = JSON.stringify([{ at: 0, lad: "farm" }]); tick(); assert.equal(order(), "013245");
// can't charge = doesn't slide; before the hour, switched off = nothing
reset(); idle(2, 6); locked.p2 = {}; tick(); assert.equal(order(), "012345"); reset(); idle(2, 6); resting.p2 = 1; tick(); assert.equal(order(), "012345");
reset(); idle(2, 6); clock -= 2 * H; tick(); assert.equal(order(), "012345"); reset(); idle(2, 6); C.ZZZ_ON = "FALSE"; tick(); assert.equal(order(), "012345"); C.ZZZ_ON = "TRUE";
// a heads-up from day 4, once a day
reset(); idle(3, 4.2); tick(); tick(1); assert.equal(order(), "012345"); assert.equal(posts.length, 1); assert.match(posts[0], /getting sleepy/);
// nothing before Season 2, not even the clock; then everyone starts fresh: heads-up on day 4, first slide on day 5
reset(); props = { ZZZ: JSON.stringify({ from: 1 }) }; idle(2, 30); C.SEASON = 1.5; tick(); assert.equal(order(), "012345"); assert.equal(posts.length, 0); assert.ok(!props.ZZZ_S2); assert.deepEqual({ ...G.zzzIdle_(C, G.players_(), G.challenges_()) }, {});
C.SEASON = 2; const awake = () => ch.forEach((c) => { if (c.Challenger !== "p2") c.Created = new Date(clock); }); for (const [d, o, n] of [[0, "012345", 0], [3, "012345", 0], [1, "012345", 1], [1, "013245", 2]]) { clock += d * DAY; awake(); tick(); assert.equal(order(), o); assert.equal(posts.length, n); }
// the Farm keeps its own clock
reset(); idle(2, 6); props.ZZZ_S2_FARM = props.ZZZ_S2; delete props.ZZZ_S2; G.withLad_("farm", () => tick()); assert.equal(order(), "013245"); assert.ok(!props.ZZZ_S2);
console.log("Hill ZZZ mode test: all good");

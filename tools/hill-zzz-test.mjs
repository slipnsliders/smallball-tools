// 💤 Sleeping Farm clubs: off the ladder, back at #3 on a charge, asleep again when the charge fails. Sheets and Discord are faked. Run: node tools/hill-zzz-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), props = {};
const G = vm.createContext({ console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) }, CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, SpreadsheetApp: { getActive: () => ({ getSheetByName: () => ({}) }) }, Utilities: { formatDate: () => "2026-12-27" } });
vm.runInContext(fs.readFileSync(path.join(root, "hold-the-hill/HoldTheHill.gs"), "utf8"), G);
const Q = vm.runInContext("Q", G);
let farm, hill, ch, posts, ended;
const man = (r, id, who) => ({ Email: who + "@x.com#" + id, Discord: who, Club: "Club " + id, ClubID: String(id), DiscordID: "", Rank: r, Wins: 5, Losses: 0, Status: "Active" });
const reset = () => { farm = [man(0, 1395, "crez"), man(1, 82688, "jw"), man(2, 88146, "mick"), man(3, 1125, "rg"), man(4, 1041, "klutz")]; hill = [{ ...man(7, 189660, "jw"), Email: "jw@x.com" }]; ch = []; posts = []; ended = []; };
const isF = () => vm.runInContext("isFarm_()", G), copy = (a) => a.map((x, i) => ({ ...x, _row: i }));
const C = { FARM_ON: "true", CHALLENGE_REACH: 3, MATCH_HOURS: 1, STATE_REVENGE_EX_ACE: "", SEASON: 1.5, FARM_MAX_STARS: 7.77 };
Object.assign(G, { cfg_: () => C, players_: () => ({ rows: copy(isF() ? farm : hill) }), challenges_: () => ({ rows: ch }), writeRow_: (t, o) => { const { _row, ...x } = o; (isF() ? farm : hill)[_row] = x; }, trackClimb_: () => {}, log_: () => {}, post_: (s) => posts.push(s), refreshFormChoices: () => {}, endReign_: (w) => ended.push(w), farmDogAuto_: () => ended.push("auto"), moundOpenTo_: () => 1, restUntil_: () => null, bellState_: () => ({}), chargeLock_: () => null, inCooldown_: () => null, starsOf_: () => null });
const order = () => farm.filter((p) => p.Status === "Active").sort((a, b) => a.Rank - b.Rank).map((p) => p.ClubID + ":" + p.Rank).join(" "), me = () => farm.find((p) => p.ClubID === "82688");
const F = (fn) => G.withLad_("farm", fn), charge = (opp, my) => F(() => G.zzzCharge_({ email: "jw@x.com", f: { [Q.OPPONENT]: opp, ...(my ? { [Q.MY_CLUB]: my } : {}) } }));
const asleep = "1395:0 88146:1 1125:2 1041:3";

reset(); assert.equal(F(() => G.zzzPut_("82688")), true); assert.equal(order(), asleep); assert.equal(me().Status, "Zzz"); assert.equal(me().Rank, ""); assert.equal(me().Wins, 5); assert.equal(hill[0].Status, "Active"); assert.equal(hill[0].Rank, 7); assert.equal(posts.length, 0);
assert.equal(F(() => G.zzzPut_("82688")), true); assert.equal(order(), asleep, "twice is harmless");

// the real doChallenge_: rules see it at #3, and any refusal puts it back to sleep
assert.throws(() => charge("🌱 #3 · klutz · 1041")); assert.equal(order(), asleep); assert.equal(me().Status, "Zzz");
assert.throws(() => charge(vm.runInContext("FARM_ACE_CHOICE", G)), /You are #3/); assert.equal(order(), asleep);
// a charge that goes through (the charge row itself is stood in for): #3, everyone below moves down one
const real = G.doChallenge_; let seen; G.doChallenge_ = (s) => { const p = G.players_(), m = G.activeMe_(p, s.email); seen = m.Rank; ch.push({ ID: "C1", Status: vm.runInContext("OPEN[0]", G), Challenger: s.email, Defender: farm.find((x) => x.ClubID === "88146")?.Email }); };
charge("🌱 #1 · mick · 88146"); assert.equal(seen, 3); assert.equal(order(), "1395:0 88146:1 1125:2 82688:3 1041:4"); assert.match(posts.at(-1), /back on the Farm at \*\*#3/);
assert.equal(F(() => G.zzzPut_("82688")), false, "never mid-charge"); assert.equal(me().Status, "Active");

// a charge naming another club, the Farm Dog asleep, a short ladder
reset(); farm.push(man(5, 777, "jw")); F(() => G.zzzPut_("82688")); assert.equal(F(() => G.zzzFor_({ email: "jw@x.com", f: {} })), null); assert.equal(F(() => G.zzzFor_({ email: "jw@x.com", f: { [Q.MY_CLUB]: "777" } })), null); assert.equal(F(() => G.zzzFor_({ email: "jw@x.com", f: { [Q.MY_CLUB]: "82688" } })).ClubID, "82688"); assert.equal(F(() => G.zzzFor_({ email: "rg@x.com", f: {} })), null);
reset(); farm[0].Rank = 1; farm[1].Rank = 0; F(() => G.zzzPut_("82688")); assert.deepEqual(ended, ["Asleep", "auto"]);
reset(); farm = farm.slice(0, 2); F(() => G.zzzPut_("82688")); charge("x"); assert.equal(me().Rank, 1);
// still asleep: the Discord charge list offers #1 and #2 from #3, and registering it again says how to come back
reset(); G.doChallenge_ = real; F(() => G.zzzPut_("82688")); const m = G.hillBotChargeMenu_("jw@x.com"); assert.match(m.content, /💤 asleep.*#3/); assert.deepEqual(m.components.flatMap((r) => r.components).map((b) => b.custom_id).filter((x) => /~82688/.test(x)), ["hc:88146~82688", "hc:1125~82688"]);
assert.throws(() => F(() => G.doRegisterFarm_({ email: "jw@x.com", f: { [Q.DISCORD]: "jw", [Q.OWNER]: "1", [Q.CLUB]: "D", [Q.CLUB_ID]: "82688" } }, C)), /asleep/);
console.log("Hill 💤 test: all good");

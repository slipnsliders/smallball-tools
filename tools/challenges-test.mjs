// Checks the Challenges robot's counting (scripts/challenges.mjs) on made-up games: node tools/challenges-test.mjs
import assert from "assert";
import { count, badges, addRead, BADGES } from "../scripts/challenges.mjs";
const row = (h, hr = 0) => [1, "Man", "P", 0, 4, h, 0, 0, hr], nine = (h, hr) => Array.from({ length: 9 }, () => row(h, hr));
const side = (t, r, s10, o = {}) => ({ t, n: o.n || "Club " + t, r, s: Math.ceil(s10 / 10), s10, ln: o.ln || [r, 0, 0, 0, 0, 0, 0, 0, 0], b: o.b || nine(1) });
let n = 0; const game = (a, h, o = {}) => ({ id: ++n, at: o.at || "2026-12-1" + (n % 9) + "T18:00:00Z", k: o.k || "big", inn: o.inn || 9, a, h });
const P = { 1: { n: "Mine", o: "Ann", c2: "us" }, 2: { n: "Belgians", o: "Bo", c2: "be" }, 3: { n: "Mine too", o: "Ann", c2: "fr" }, 4: { n: "Danes", o: "Cy", c2: "dk" } };
// any win stamps, a fair fight turns it gold, and the gold win is the one kept
let C = count([game(side(1, 5, 60), side(2, 1, 49)), game(side(1, 5, 60), side(2, 1, 50)), game(side(1, 9, 60), side(2, 1, 70))], P);
assert.deepEqual(C[1].p.be.slice(0, 1).concat(C[1].p.be[6]), [2, 1]);
// ties, exhibitions, losses and your own clubs don't count
C = count([game(side(1, 5, 60), side(4, 5, 60)), game(side(1, 5, 60), side(4, 1, 60), { k: "exhibition" }), game(side(1, 0, 60), side(4, 1, 60)), game(side(1, 5, 60), side(3, 1, 60))], P);
assert.equal(C[1], undefined); assert.ok(C[4].p.us);
// a stamp is kept when the beaten club changes its flag
const g = [game(side(1, 5, 60), side(2, 1, 60))], one = count(g, P); C = count(g, { ...P, 2: { ...P[2], c2: "nl" } }, one);
assert.deepEqual(Object.keys(C[1].p), ["be", "nl"]); assert.deepEqual(count(g, P, one), one);
assert.equal(one[1].az, "C"); assert.deepEqual(one[1].st, [6]); assert.equal(one[1].ow, 1);
// badges
const has = (me, op, home, o) => badges(game(me, op, o), me, op, home).map((v, i) => (v ? BADGES[i] : "")).filter(Boolean).join();
assert.equal(has(side(1, 1, 60, { b: nine(0) }), side(2, 0, 60), false), "onezero");
assert.equal(has(side(1, 9, 60, { b: nine(1, 1), ln: [9] }), side(2, 3, 60), false), "everybody,nine");
assert.equal(has(side(1, 6, 60, { b: nine(0), ln: [0, 0, 0, 0, 0, 0, 0, 0, 6] }), side(2, 5, 60, { ln: [5, 0, 0, 0, 0, 0, 0, 0, 0] }), true), "walkoff,comeback");
assert.equal(has(side(1, 6, 60, { b: nine(0), ln: [6, 0, 0, 0, 0, 0, 0, 0] }), side(2, 5, 60, { ln: [0, 0, 0, 0, 0, 0, 0, 0, 5] }), true), "");
assert.equal(has(side(1, 6, 60, { b: nine(0) }), side(2, 5, 75, { b: nine(0) }), false, { inn: 12 }), "night,giant,nohitter");
// the news only lists countries that weren't there last time
const R = {}, N = [], A = (...w) => ({ countries: ["be", "dk", "fr"].map((a2) => ({ a2, wins: w.includes(a2) ? 1 : 0 })) });
assert.deepEqual(addRead(R, N, "1", A("be"), "x", "t1"), []); assert.deepEqual(addRead(R, N, "1", A("be", "dk"), "y", "t2"), ["dk"]);
assert.deepEqual(N, [["t2", 1, "dk"]]); assert.equal(addRead(R, N, "1", {}, "z", "t3"), null); assert.equal(R[1].of, 3);
console.log("Challenges robot: all good.");

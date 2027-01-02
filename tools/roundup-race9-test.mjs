// Test: 🏁 Race to 9★ in the Morning Round-Up (Tournament Central 4.73, ruRace_).  node tools/roundup-race9-test.mjs
import fs from "node:fs"; import vm from "node:vm"; import assert from "node:assert";
const G = vm.createContext({ console }); vm.runInContext(fs.readFileSync(new URL("../tournament-script/SmallBallTournament.gs", import.meta.url), "utf8"), G);
const at = (h) => new Date(Date.now() - h * 36e5).toISOString(), club = (n, ...l) => ({ n, now: l.at(-1)[1], best: [Math.max(...l.map((x) => x[1])), at(1)], log: l.map(([h, s]) => [at(h), s]) });
const R = () => ({ line: 81, updated_at: at(1), finish: [], clubs: { 1: club("Alpha <b>", [90, 74], [3, 77]), 2: club("Beta", [90, 76], [3, 75]), 3: club("Gamma", [90, 75]), 4: club("Delta", [90, 74]), 5: club("Epsi", [90, 73]), 6: club("Zeta", [90, 70]) } });
const own = { 1: { n: "Ann" } }, run = (r, ids = []) => G.ruRace_(r, ids, own, (i, t) => "<h3>" + i + t + "</h3>", "serif").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
let t = run(R());
assert.match(t, /Alpha &lt;b&gt; leads, 4 club stars from 9★/); assert.match(t, /1\. Alpha &lt;b&gt; Ann 8\.6★ 4 to go · ▲ 3 since yesterday/); assert.match(t, /T2\. Beta 8\.4★ 6 to go · ▼ 1/); assert.match(t, /T2\. Gamma 8\.4★ 6 to go · no change/);
assert.ok(!/Zeta/.test(t) && !/Your clubs/.test(t), "top five only"); assert.match(run(R(), ["6"]), /Your clubs in the race 6\. Zeta 7\.9★ 11 to go/); assert.ok(!/Your clubs/.test(run(R(), [1])), "a club in the top five isn't listed twice");
let r = R(); r.clubs[2].now = 77; assert.match(run(r), /2 clubs share the lead, 4 club stars/);
r = R(); r.clubs[1].now = 82; r.finish = [[at(2), "1", 81]]; assert.match(run(r), /got to 9★ first.*Across the line: 1\. Alpha.*9\.1★ at 9★ now/);
r.finish = [1, 2, 3, 4, 5].map((i) => [at(2), String(i), 81]); assert.equal(run(r), "", "over once five have made it");
r = R(); r.updated_at = at(60); assert.equal(run(r), "", "an old file is left out"); assert.equal(run(null), ""); assert.equal(run({}), "");
console.log("Round-Up Race to 9★: all checks passed");

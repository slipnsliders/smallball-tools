// 📒 The order of a binder (docs/cards/binder-sort.mjs): node tools/binder-sort-test.mjs
import { sections, stacks, finds } from "../docs/cards/binder-sort.mjs";
let bad = 0; const ok = (c, t) => { console.log((c ? "✅ " : "❌ ") + t); if (!c) bad++; };
const rank = (m) => ({ one: 50, gold: 30, holo: 20, ref: 10 }[m.par] || 0) + (m.va ? 8 : 0), T = { 1: "Zebras", 2: "Aces", 3: "Bats", 4: "Yaks" };
let mint = 0; const man = (id, pos, t, x) => Object.assign({ id, n: "Man " + id, pos, par: "", mint: ++mint, at: new Date(1e12 + mint * 1000).toISOString(), club: { t, n: T[t] } }, x);
const leg = (no, set, x) => Object.assign({ kind: "leg", no, id: no, n: no, set, par: "", mint: ++mint, at: "2026-12-28T00:00:00Z", club: { t: 0, n: "SmallBall" } }, x);
const C = [man(5, "RF", 1), man(9, "SS", 4), man(6, "P", 1), man(7, "C", 1), man(5, "RF", 1, { va: "vint" }), man(8, "SS", 2), man(5, "RF", 1, { par: "holo" }), man(3, "1B", 3), leg("LG-10", "Legends"), leg("LG-2", "Legends"), leg("LG-2", "Legends"), leg("SB-1", "Booth"), man(7, "C", 1)];
const S = sections(C, { clubs: [1, 3], name: (t) => T[t], rank }), order = S.map((s) => s.label).join(" · ");
ok(order === "Zebras · Bats · Aces · Yaks · Booth · Legends", "your teams in your order, other teams A to Z, then the sets: " + order);
ok(S[0].stacks.map((k) => k.cards[0].id).join() === "5,6,7", "the man with a hit first, then by position");
ok(S[0].stacks[0].cards.map((c) => c.par || c.va || "plain").join() === "holo,vint,plain" && S[0].stacks[2].cards.length === 2, "all of a man's cards together, the best on top");
ok(S[5].stacks.map((k) => k.key.split(":")[2] + "x" + k.cards.length).join() === "LG-2x2,LG-10x1", "sets go by number (2 before 10), doubles together");
ok(S.flatMap((s) => s.stacks).flatMap((k) => k.cards).length === C.length && new Set(S.flatMap((s) => s.stacks).flatMap((k) => k.cards)).size === C.length, "every card is there once");
ok(finds(C[0], "man zeb") && !finds(C[0], "man aces") && finds(C[8], "lg-10") && finds(C[0], ""), "search by name, team or number");
const big = Array.from({ length: 10000 }, (_, i) => man(i % 900, "SS", 1 + (i % 4))), t0 = Date.now(); sections(big, { clubs: [1], name: (t) => T[t], rank }); stacks(big, rank); ok(Date.now() - t0 < 1500, "10,000 cards sorted in " + (Date.now() - t0) + " ms");
console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);

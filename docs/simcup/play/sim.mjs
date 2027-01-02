// 🎲 Try a game (smallball.club/simcup/play/), the game itself: one whole Sim Cup Ball game, pitch by pitch, from a seed. Benton, Jan 1, 2027: "a 1 game
// simulator with full replay to show off Sim Ball... matchups showing off steals, hit by pitches, etc."
// THE ODDS ARE OUR OWN, made up and tuned so a game looks like the practice games on smallball.club/simcup/#rundown. Never put SmallBall's skills,
// formulas or anything from the private kit in here. Men's numbers are 0 to 9 from public box scores (docs/realstats/all/ratings.json).
// Same clubs + same calls + same seed = the same game, so a link can replay it. A plan can change during a game: what was already played stays as it was.
// The calls (steal, bunt, ph, pr, pen, field, ibb, hand, hr) and their words come from ../calls.js. Test: node tools/simcup-play-test.mjs
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const logit = (x) => 1 / (1 + Math.exp(-x));
export const rng = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const POS = ["", "P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"];
// a man: { id, n, pos 1-9 (0 = bench), c contact, p power, a arm (as a pitcher), g glove, s legs, t throwing, w wildness (pitchers, 1 = normal), L bats left, R 0/1 throws left }
const bat = (m) => m.c * 0.55 + m.p * 0.45;
const IF = [[11, 3], [33, 4], [57, 6], [79, 5]], OF = [[16, 9], [45, 8], [74, 7]];
const near = (L, d) => L.reduce((a, b) => (Math.abs(b[0] - d) < Math.abs(a[0] - d) ? b : a))[1];

// clubs: [visitors, home], each { men: nine in batting order, bench: [3 men], adj }. plans: [[{ at, c }], ...]: from batter number `at` of the game on, calls c.
// film: keep every pitch and play for the replay (off for the quick runs behind the forecast)
export function play({ clubs, plans, seed, film = false }) {
  const R = rng(seed), T = clubs.map((c, t) => ({ men: [...c.men, ...c.bench], at: c.men.map((_, i) => i), back: {}, up: 0, used: { ph: 0, pr: 0, pen: 0 }, done: new Set(), bf: 0, adj: c.adj || 0, pit: -1, row: 0, t }));
  for (const x of T) { x.box = x.men.map(() => ({ pa: 0, ab: 0, r: 0, h: 0, b2: 0, b3: 0, hr: 0, rbi: 0, bb: 0, hbp: 0, k: 0, sb: 0, cs: 0, e: 0 })); x.arm = x.men.map(() => ({ o: 0, h: 0, r: 0, bb: 0, k: 0, hbp: 0, wp: 0, pc: 0, in: 0 })); x.pit = x.men.findIndex((m) => m.pos === 1); x.slotP = x.pit; x.arm[x.pit].in = 1; x.sp = x.pit; }
  const N = [0, 1].map(() => ({ sbt: 0, sb: 0, cs: 0, bunt: 0, sac: 0, bhit: 0, ph: 0, phh: 0, pr: 0, prr: 0, pen: 0, ibb: 0, hbp: 0, wp: 0, pb: 0, inn: 0, innOut: 0, k: 0, dp: 0, har: 0 }));
  const S = { inn: 1, top: true, o: 0, b: 0, s: 0, on: [null, null, null], sc: [0, 0], line: [[], []], hits: [0, 0], err: [0, 0], pa: 0, over: false }, log = [];
  const call = (t) => { let c = plans[t][0].c; for (const p of plans[t]) if (p.at <= S.pa) c = p.c; return c; };
  const at = (t, pos) => { if (pos === 1) return T[t].men[T[t].pit]; for (let i = 0; i < 9; i++) if (clubs[t].men[i].pos === pos) return T[t].men[T[t].at[i]]; };
  const snap = () => ({ inn: S.inn, top: S.top, o: S.o, b: S.b, s: S.s, on: S.on.map((r) => r && r.m), sc: S.sc.slice() });
  const tell = (k, x) => { if (film) log.push({ k, pa: S.pa, ...x, st: snap() }); };
  const runs = (t, list, hitter) => { for (const r of list) { S.sc[t]++; T[t].box[r.m].r++; T[1 - t].arm[r.p].r++; S.line[t][S.inn - 1] = (S.line[t][S.inn - 1] || 0) + 1; if (r.pr) N[t].prr++; if (hitter != null) T[t].box[hitter].rbi++; } };
  const walkOff = () => !S.top && S.inn >= 9 && S.sc[1] > S.sc[0];

  function pitcher(f, late) {   // a new arm, when the plan says so
    const x = T[f], c = call(f), lead = S.sc[f] - S.sc[1 - f]; if (c.pen === "off") return;
    const arms = [9, 10, 11].filter((i) => !x.done.has(i) && !Object.values(x.at).includes(i) && x.men[i]).sort((a, b) => x.men[b].a - x.men[a].a), a = x.arm[x.sp]; if (!arms.length) return;
    const start = x.pit === x.sp, hurt = a.r >= 4 && a.o < 18; let want = null;
    if (c.pen === "book") want = S.inn >= 9 && lead > 0 && !x.closed ? "cl" : S.inn >= 7 && start ? "rp" : null;
    else if (c.pen === "close") want = S.inn >= 9 && lead > 0 && lead <= 3 && !x.closed ? "cl" : null;
    else if (c.pen === "quick") want = start && (S.inn >= 6 || (S.inn >= 4 && hurt)) ? "rp" : S.inn >= 9 && lead > 0 && lead <= 3 && !x.closed ? "cl" : null;
    if (!want || (late && want !== "rp")) return; const m = want === "cl" || arms.length < 2 ? arms[0] : arms[1]; if (x.men[m].a < 2) return;
    const old = x.men[x.pit]; x.done.add(m); x.pit = m; x.bf = 0; x.arm[m].in = 1; x.at[x.slotP] = m; delete x.back[x.slotP]; if (want === "cl") x.closed = true; N[f].pen++; tell("pen", { t: f, who: m, was: old.n, as: want });
  }
  function pinchHit(t, slot) {
    const x = T[t], c = call(t), d = S.sc[t] - S.sc[1 - t], me = x.men[x.at[slot]], P = T[1 - t].men[T[1 - t].pit];
    const when = c.ph === "late" ? S.inn >= 6 && d <= 0 && d >= -5 : c.ph === "pit" ? S.inn >= 5 && slot === x.slotP && d <= 1 : c.ph === "save" ? S.inn >= 9 && d <= 1 : false; if (!when || x.used.ph >= 4 || slot in x.back) return;
    const v = (m) => bat(m) + (c.hand === "on" && !!m.L !== !!P.R ? 0.7 : 0), L = [9, 10, 11].filter((i) => x.men[i] && !x.done.has(i) && !x.at.includes(i)).sort((a, b) => v(x.men[b]) - v(x.men[a])); if (!L.length || v(x.men[L[0]]) < v(me) + 1.4) return;
    x.used.ph++; N[t].ph++; x.back[slot] = x.at[slot]; x.at[slot] = L[0]; x.phNow = L[0]; tell("ph", { t, who: L[0], was: me.n });
  }
  function pinchRun(t) {
    const x = T[t], c = call(t), d = S.sc[t] - S.sc[1 - t]; if (c.pr === "no" || x.used.pr >= 4) return;
    for (const b of [1, 0]) { const r = S.on[b]; if (!r || r.slot in x.back || r.m > 8) continue; const ahead = S.on.slice(b).filter(Boolean).length;
      if (!(c.pr === "tie" ? S.inn >= 9 && d <= 0 && d + ahead >= 0 && d + ahead <= 1 : S.inn >= 7 && Math.abs(d) <= 3)) continue;
      const L = [9, 10, 11].filter((i) => x.men[i] && !x.done.has(i) && !x.at.includes(i)).sort((a, z) => x.men[z].s - x.men[a].s), q = L[0]; if (q == null || x.men[q].s < x.men[r.m].s + 3) continue;
      x.used.pr++; N[t].pr++; x.back[r.slot] = x.at[r.slot]; x.at[r.slot] = q; const was = x.men[r.m].n; r.m = q; r.pr = 1; tell("pr", { t, who: q, was, base: b + 1 }); return; }
  }
  const force = () => { const on = S.on, mv = [], sc = []; if (on[0]) { if (on[1]) { if (on[2]) { sc.push(on[2]); mv.push([3, 4]); } on[2] = on[1]; mv.push([2, 3]); } on[1] = on[0]; mv.push([1, 2]); } on[0] = null; return { mv: mv.map(([a, b]) => ({ from: a, to: b })), sc }; };
  const inHow = (f) => { const c = call(f), lead = S.sc[f] - S.sc[1 - f]; if (c.field === "norm") return "std"; if (S.on[2] && S.o < 2 && (c.field === "in" || (S.inn >= 7 && lead <= 1 && lead >= -2))) return "in"; if (c.field === "auto" && S.inn >= 8 && lead > 0 && lead <= 2) return "deep"; return S.on[0] && S.o < 2 ? "dp" : "std"; };

  // a steal: his legs and his jump against the pitcher's hold and the catcher's arm. go: a fair race is enough; pick: only when he should make it
  const race = (r, b, t, f) => { const m = T[t].men[r.m], C = at(f, 2), P = T[f].men[T[f].pit]; return logit(0.85 + (m.s - 5) * 0.34 - (C.t - 5) * 0.27 - ((P.h ?? 5) - 5) * 0.12 - (b ? 0.5 : 0)); };
  function steal(t, f) {
    const c = call(t), d = S.sc[t] - S.sc[f]; if (c.steal === "no" || S.b === 3 || d > 6 || d < -4) return null; if (c.steal === "late" && (S.inn < 7 || Math.abs(d) > 3)) return null;
    for (const b of [0, 1]) { const r = S.on[b]; if (!r || S.on[b + 1]) continue; const p = race(r, b, t, f), min = c.steal === "pick" ? 0.76 : 0.56; if (p < min) continue; if (R() < (c.steal === "pick" ? 0.09 + (p - min) * 0.7 : 0.14 + (p - min) * 0.6)) return { b, r, p }; }
    return null;
  }

  function batter() {
    const t = S.top ? 0 : 1, f = 1 - t, x = T[t], y = T[f], slot = x.up; x.phNow = null; if (S.o || S.on.some(Boolean)) pitcher(f, true); pinchHit(t, slot); pinchRun(t);
    const mi = x.at[slot], m = x.men[mi], box = x.box[mi], arm = y.arm[y.pit], P = y.men[y.pit], C = at(f, 2), ct = call(t), cf = call(f), d = S.sc[t] - S.sc[f]; S.b = S.s = 0; box.pa++; y.bf++; x.up = (x.up + 1) % 9;
    const next = x.men[x.at[x.up]], tired = Math.max(0, y.bf - (y.pit === y.sp ? 21 : 12)) * 0.09, threat = S.on[0] && !S.on[1] && ct.steal !== "no" && (ct.steal !== "late" || S.inn >= 7) && T[t].men[S.on[0].m].s >= 5 ? (ct.steal === "go" ? 0.9 : 0.4) : 0, a = P.a - tired - threat + y.adj, side = !!m.L === !!P.R ? -0.25 : 0.25, c = m.c + x.adj + side, pw = m.p + x.adj * 0.7 + side * 0.7, wild = (P.w ?? 1.35 - P.a * 0.07) * (1 + tired * 0.1);
    const how = inHow(f); if (how === "in") N[f].inn++; tell("up", { t, who: mi, slot, pit: y.pit, how });
    const on = (o) => ({ m: mi, slot, p: y.pit, ...o });
    // walk him on purpose
    if (cf.ibb !== "no" && !S.on[0] && (S.on[1] || S.on[2]) && S.inn >= (cf.ibb === "more" ? 4 : 6) && Math.abs(d) <= 2 && bat(m) >= 5 && bat(m) - bat(next) >= (cf.ibb === "more" ? 0.8 : 1.6)) { N[f].ibb++; box.bb++; arm.bb++; S.on[0] = on(); return tell("ibb", { t, who: mi, mv: [{ from: 0, to: 1 }] }); }
    // a bunt?
    const weak = bat(m), close = Math.abs(d) <= (ct.bunt === "small" ? 3 : 2); let bunt = null;
    if ((ct.bunt === "std" || ct.bunt === "small") && !S.o && S.on[0] && !S.on[2] && close && (weak < (ct.bunt === "small" ? 6.4 : 3.6) || (S.inn >= 7 && Math.abs(d) <= 1 && weak < 5.5)) && R() < (ct.bunt === "small" ? 0.8 : 0.55)) bunt = "sac";
    else if (ct.bunt !== "no" && !S.on[2] && S.o < 2 && m.s >= 7 && R() < (ct.bunt === "hit" ? 0.2 : ct.bunt === "small" ? 0.22 : 0.05)) bunt = "hit";

    let tried = ct.hr !== "more" && (ct.hr !== "std" || ct.steal === "no"), har = 0;   // the hit and run, once a batter: the runner goes with the pitch and the batter swings (no dice at all when the call is off)
    for (let n = 0; n < 40; n++) {
      // he throws over: now and then, and sometimes he has him
      for (const b of [1, 0]) { const r = S.on[b]; if (!r || R() > 0.006) continue; if (R() < 0.4) { S.on[b] = null; S.o++; arm.o++; T[t].box[r.m].po = 1; tell("pick", { t, who: r.m, b: b + 1, mv: [{ from: b + 1, to: b + 1, x: 1 }] }); if (S.o > 2) { x.up = slot; box.pa--; y.bf--; return; } } else tell("toss", { t, who: r.m, b: b + 1, mv: [] }); break; }
      let go = bunt ? null : steal(t, f); har = 0;
      if (!tried && !go && !bunt && S.on[0] && !S.on[1] && S.o < 2 && (S.o || ct.hr === "more") && S.s < 2 && S.b < 3 && S.b >= S.s && Math.abs(d) <= 4 && c >= (ct.hr === "more" ? 3.8 : 4.6)) { tried = true; if (R() < (ct.hr === "more" ? 0.8 : 0.4)) { har = 1; N[t].har++; go = { b: 0, r: S.on[0], p: race(S.on[0], 0, t, f) }; } }
      arm.pc++; const v = R(), pHit = 0.0026 * wild * (bunt ? 0.5 : 1), pBall = clamp(0.385 + (4.5 - a) * 0.011 + (wild > 2 ? 0.045 : 0) - (bunt ? 0.12 : 0) - (S.b === 3 ? 0.06 : 0), 0.24, 0.52);
      if (v < pHit) { N[f].hbp++; box.hbp++; arm.hbp++; const w = force(); S.on[0] = on(); runs(t, w.sc, mi); return tell("hbp", { t, who: mi, mv: [...w.mv, { from: 0, to: 1 }], go: 0 }); }
      let res;
      if (v < pHit + pBall) { S.b++; res = "ball"; }
      else if (bunt) res = "bunt";
      else {
        const u = R(), look = S.s === 2 ? 0.1 : 0.27; if (har) res = R() > clamp(0.83 + (c - a) * 0.019, 0.55, 0.97) ? "miss" : R() < 0.4 ? "foul" : "play"; else if (go && R() < 0.5) res = "look"; else if (u < look) res = "look";
        else if (R() > clamp(0.79 + (c - a) * 0.019, 0.5, 0.96)) res = "miss"; else res = R() < 0.4 ? "foul" : "play";
      }
      if (go && !har && res === "play") res = "foul";   // he protects the runner
      if (res === "foul") { if (S.s < 2) S.s++; tell("foul", { t, who: mi, deg: R() < 0.5 ? -14 - R() * 20 : 104 + R() * 20, mv: [] }); continue; }
      if (res === "look" || res === "miss") S.s++;
      const k = S.s > 2, walk = S.b > 3;
      if (k) { box.ab++; box.k++; arm.k++; arm.o++; N[f].k++; S.o++; }
      if (go && !walk && S.o < 3 && res !== "play") {   // off he goes with this pitch
        const { b, r, p } = go, safe = R() < p, who = T[t].men[r.m]; N[t].sbt++; S.on[b] = null; const off = safe && R() < 0.07 + (9 - C.t) * 0.016; if (safe) { S.on[b + 1] = r; N[t].sb++; T[t].box[r.m].sb++; if (off) { S.err[f]++; y.box[y.men.indexOf(C)].e++; S.on[b + 1] = null; if (b) runs(t, [r]); else S.on[2] = r; } } else { S.o++; arm.o++; N[t].cs++; T[t].box[r.m].cs++; }
        tell(safe ? "sb" : "cs", { t, who: r.m, bat: mi, b: b + 2, res, arm: C.n, off: off ? 1 : 0, mv: [{ from: b + 1, to: b + 2 + (off ? 1 : 0), x: safe ? 0 : 1 }], close: Math.abs(p - 0.6) < 0.2, fast: who.s, ...(har && { har }) });
        if (S.o > 2) { if (!k) { x.up = slot; box.pa--; y.bf--; } return; } if (k || walkOff()) return; continue;
      }
      if (k) return tell("k", { t, who: mi, res, mv: [] });
      if (walk) { box.bb++; arm.bb++; const w = force(); S.on[0] = on(); runs(t, w.sc, mi); return tell("bb", { t, who: mi, mv: [...w.mv, { from: 0, to: 1 }] }); }
      if (res === "ball" && S.on.some(Boolean) && R() < clamp(0.011 * wild * (1.45 - C.g * 0.09), 0, 0.2)) {   // it gets away
        const wp = wild > 1.2 || R() < 0.65, mv = [], sc = []; for (let b = 2; b >= 0; b--) if (S.on[b]) { mv.push({ from: b + 1, to: b + 2 }); if (b === 2) sc.push(S.on[2]); else S.on[b + 1] = S.on[b]; S.on[b] = null; } N[f][wp ? "wp" : "pb"]++; if (wp) arm.wp++; const who = mv[0]; runs(t, sc); tell(wp ? "wp" : "pb", { t, who: mi, mv, lead: who.to, sc: sc.map((r) => r.m), on: S.on.map((r) => r && r.m) }); if (walkOff()) return; continue;
      }
      if (res === "bunt") {
        if (R() < 0.22) { if (S.s < 2) { S.s++; tell("foul", { t, who: mi, deg: R() < 0.5 ? -12 : 102, bunt: 1, mv: [] }); continue; } bunt = null; continue; }
        N[t].bunt++; const deg = R() < 0.5 ? 14 + R() * 14 : 62 + R() * 16, hit = R() < (bunt === "hit" ? 0.3 : 0.07) + (m.s - 5) * 0.05 + (how === "in" ? -0.08 : 0), bad = !hit && R() < 0.14; box.ab++;
        if (hit) { N[t].bhit++; box.h++; arm.h++; S.hits[t]++; const w = force(); S.on[0] = on(); runs(t, w.sc, mi); return tell("bunt", { t, who: mi, res: "s", type: "bunt", deg, by: deg < 45 ? 3 : 5, mv: [...w.mv, { from: 0, to: 1 }] }); }
        S.o++; arm.o++; if (bad && S.on[0]) { const lead = S.on[1] ? 1 : 0; const mv = []; mv.push({ from: lead + 1, to: lead + 2, x: 1 }); if (lead) { S.on[1] = S.on[0]; mv.push({ from: 1, to: 2 }); } else S.on[0] = null; S.on[0] = on(); mv.push({ from: 0, to: 1 }); return tell("bunt", { t, who: mi, res: "fc", type: "bunt", deg, by: deg < 45 ? 3 : 5, at: lead + 2, mv }); }
        const mv = [{ from: 0, to: 1, x: 1 }]; let moved = 0; if (S.o < 3) for (const b of [1, 0]) if (S.on[b]) { S.on[b + 1] = S.on[b]; S.on[b] = null; mv.push({ from: b + 1, to: b + 2 }); moved = 1; } if (moved) { N[t].sac++; box.ab--; } return tell("bunt", { t, who: mi, res: moved ? "sac" : "go", type: "bunt", deg, by: deg < 45 ? 3 : 5, mv });
      }
      if (res !== "play") { tell(res, { t, who: mi, mv: [] }); continue; }
      return swing(t, f, mi, m, slot, pw, c, a, how, on(), har);
    }
  }
  // the ball is hit: what kind, where, and who gets it
  function swing(t, f, mi, m, slot, pw, c, a, how, me, har) {   // har: the man on first was off with the pitch
    const x = T[t], y = T[f], box = x.box[mi], arm = y.arm[y.pit], u = R(), air = clamp(0.3 + (pw - 4.5) * 0.02, 0.2, 0.45), type = u < air ? "fly" : u < air + 0.24 ? "line" : "ground", pull = m.L ? 38 : 52; box.ab++;
    let deg = clamp(pull + (R() + R() + R() - 1.5) * 52, 3, 87), res = "out", by, r = 0; const edge = (c - a) * 0.012;
    if (type === "fly" && R() < clamp(0.075 + (pw - 4.5) * 0.026 + (4.5 - a) * 0.008, 0.012, 0.4)) res = "hr";
    else if (type === "ground") { by = Math.abs(deg - 45) < 5 && R() < 0.5 ? 1 : near(IF, deg); const g = at(f, by).g; if (R() < 0.265 + edge + (m.s - 5) * 0.012 - (g - 4.5) * 0.012 + (how === "in" ? 0.13 : how === "dp" ? 0.02 : 0)) { const hole = [22, 45, 68].reduce((q, h) => (Math.abs(h - deg) < Math.abs(q - deg) ? h : q)); deg = deg < 8 ? 4 : deg > 82 ? 86 : hole + R() * 8 - 4; res = (deg < 6 || deg > 84) && R() < 0.7 ? "d" : "s"; } }
    else { const line = type === "line", p = (line ? 0.655 : 0.13) + edge - (at(f, near(OF, deg)).g - 4.5) * 0.012; by = near(line && R() < 0.3 ? IF : OF, deg); if (R() < p) { const q = R() + (pw - 4.5) * 0.02 + (how === "deep" ? -0.1 : 0) - (line ? 0 : -0.25); res = q > 0.9 && m.s >= 4 && R() < 0.14 + (m.s - 4) * 0.04 ? "t" : q > 0.72 ? "d" : "s"; if (how === "deep" && res === "s") r = 1; } else if (how === "deep" && res === "out" && line && by > 6 && R() < 0.08) res = "s"; }
    if (["s", "d", "t"].includes(res)) by = near(OF, deg);
    const mv = [], sc = [], on = S.on, base = { m: mi, type, deg, t, who: mi, mv, ...(har && { har }) }, go = (b, to) => { const q = on[b]; on[b] = null; mv.push({ from: b + 1, to }); if (to > 3) sc.push(q); else on[to - 1] = q; }, legs = (b) => x.men[on[b].m].s, two = S.o === 2 ? 0.22 : 0;
    if (res === "hr") { for (const b of [2, 1, 0]) if (on[b]) go(b, 4); mv.push({ from: 0, to: 4 }); sc.push(me); box.h++; box.hr++; arm.h++; S.hits[t]++; runs(t, sc, mi); return tell("hr", { ...base, sc: sc.length }); }
    if (res !== "out") {
      const n = { s: 1, d: 2, t: 3 }[res]; if (on[2]) go(2, 4); if (on[1]) go(1, n > 1 || R() < 0.4 + legs(1) * 0.045 + two - r * 0.1 ? 4 : 3); if (on[0]) go(0, n > 2 ? 4 : n === 2 ? (R() < 0.22 + legs(0) * 0.055 + two + (har ? 0.3 : 0) ? 4 : 3) : !on[2] && R() < 0.12 + legs(0) * 0.045 + (deg < 40 ? 0.12 : 0) + (har ? 0.35 : 0) ? 3 : 2); mv.push({ from: 0, to: n }); on[n - 1] = me;
      box.h++; arm.h++; S.hits[t]++; if (n > 1) box[n === 2 ? "b2" : "b3"]++; runs(t, sc, mi); return tell("hit", { ...base, res, by, sc: sc.length });
    }
    const man = at(f, by); if (type !== "line" && R() < 0.032 - man.g * 0.0026) { S.err[f]++; y.box[y.men.indexOf(man)].e++; for (const b of [2, 1, 0]) if (on[b]) go(b, b + 2); mv.push({ from: 0, to: 1 }); on[0] = me; runs(t, sc); return tell("err", { ...base, by, sc: sc.length }); }
    if (type === "ground") {
      if (on[0] && !har && S.o < 2 && R() < 0.36 + (how === "dp" ? 0.14 : how === "in" ? -0.2 : 0) - (m.s - 5) * 0.03 + (man.g - 4.5) * 0.015 && by !== 1) { on[0] = null; S.o += 2; arm.o += 2; N[f].dp++; mv.push({ from: 1, to: 2, x: 1 }, { from: 0, to: 1, x: 1 }); if (S.o < 3) { if (on[2]) go(2, 4); if (on[1]) go(1, 3); runs(t, sc); } return tell("dp", { ...base, by, sc: sc.length }); }
      S.o++; arm.o++; const alone = on[2] && S.o < 3;
      if (alone && how === "in" && R() < 0.75) { const home = R() < 0.55; if (home) { N[f].innOut++; on[2] = null; mv.push({ from: 3, to: 4, x: 1 }); if (on[1] && on[0]) go(1, 3); if (on[0]) go(0, 2); mv.push({ from: 0, to: 1 }); on[0] = me; return tell("home", { ...base, by }); } mv.push({ from: 0, to: 1, x: 1 }); return tell("out", { ...base, by, held: 1 }); }
      if (on[0] && !har && S.o < 3 && R() < 0.5) { on[0] = null; mv.push({ from: 1, to: 2, x: 1 }); if (on[2]) go(2, 4); if (on[1]) go(1, 3); mv.push({ from: 0, to: 1 }); on[0] = me; runs(t, sc, mi); return tell("fc", { ...base, by, sc: sc.length }); }
      mv.push({ from: 0, to: 1, x: 1 }); if (S.o < 3) { if (on[2] && R() < 0.75) go(2, 4); if (on[1] && !on[2]) go(1, 3); if (on[0] && !on[1]) go(0, 2); } runs(t, sc, mi); return tell("out", { ...base, by, sc: sc.length });
    }
    if (har && type === "line" && S.o < 2 && on[0] && R() < 0.35) { on[0] = null; S.o += 2; arm.o += 2; N[f].dp++; mv.push({ from: 0, to: 1, x: 1 }, { from: 1, to: 1, x: 1 }); return tell("dp", { ...base, by, sc: 0 }); }   // caught, and he can't get back in time
    S.o++; arm.o++; mv.push({ from: 0, to: 1, x: 1 }); let sf = 0; if (type === "fly" && by > 6 && S.o < 3) { if (on[2] && R() < 0.5 + legs(2) * 0.045) { go(2, 4); sf = 1; } if (on[1] && !on[2] && deg < 50 && R() < 0.15 + legs(1) * 0.05) go(1, 3); } if (sf) box.ab--; runs(t, sc, mi); return tell("out", { ...base, by, sc: sc.length, sf });
  }
  // ---- the nine innings
  while (!S.over) {
    const t = S.top ? 0 : 1, f = 1 - t; S.o = S.b = S.s = 0; S.on = [null, null, null]; S.line[t][S.inn - 1] = S.line[t][S.inn - 1] || 0;
    for (const x of T) { for (const s in x.back) x.at[s] = x.back[s]; x.back = {}; if (x.pit !== x.at[x.slotP]) x.at[x.slotP] = x.pit; }   // the man he hit or ran for goes back to his spot
    tell("half", { t }); pitcher(f);
    for (let g = 0; S.o < 3 && !walkOff() && g < 60; g++) { batter(); S.pa++; }
    if (walkOff() || (S.inn >= 9 && !S.top && S.sc[0] !== S.sc[1]) || (S.inn >= 9 && S.top && S.sc[1] > S.sc[0])) S.over = true;
    else if (S.inn >= 15 && !S.top) S.over = true; else { if (!S.top) S.inn++; S.top = !S.top; }
  }
  tell("over", { off: walkOff() && !S.top && S.o < 3 });
  return { sc: S.sc, line: S.line, hits: S.hits, err: S.err, n: N, log, T: T.map((x) => ({ men: x.men, box: x.box, arm: x.arm, order: clubs[x.t].men.map((_, i) => i) })), pa: S.pa, inn: S.inn };
}
// what usually happens: many quick games with the same clubs and calls. you = 0 or 1
export function many({ clubs, plans, games = 400, you = 1, from = 1 }) {
  const o = { g: 0, w: 0, tie: 0, rf: 0, ra: 0, n: [{}, {}] };
  for (let i = 0; i < games; i++) { const g = play({ clubs, plans, seed: from + i * 7919 }); o.g++; const a = g.sc[you], b = g.sc[1 - you]; if (a > b) o.w++; else if (a === b) o.tie++; o.rf += a; o.ra += b; for (const t of [0, 1]) for (const k in g.n[t]) o.n[t][k] = (o.n[t][k] || 0) + g.n[t][k]; }
  return o;
}

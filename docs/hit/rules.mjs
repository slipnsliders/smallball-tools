// The rules of a game on smallball.club/hit/: counts, outs, runners, innings and who wins. No drawing and no page here, so tools/hit-rules-test.mjs can check it by itself.
// A match is plain data (it is saved in the browser as it is). half 0 = you bat, 1 = they bat. on = who is on 1st, 2nd and 3rd (null = nobody).
export const CAP = [5, 5, 10, 99];   // the most runs in one half inning at each level, so nobody gets buried
export const fresh = (o) => ({ v: 1, len: 3, lvl: 1, inn: 1, half: 0, outs: 0, balls: 0, strikes: 0, on: [null, null, null], runs: [0, 0], line: [[], []], hits: [0, 0], at: [0, 0], pa: 0, play: "", wait: "", ...o });
const stay = (M) => M.on.map((w, i) => w == null ? null : { who: w, from: i + 1, to: i + 1 }).filter(Boolean);
function place(M, moves) {   // everybody to where he's going; 4 = home
  M.on = [null, null, null]; let n = 0; for (const m of moves) if (!m.out) { if (m.to > 3) n++; else M.on[m.to - 1] = m.who; }
  if (M.outs < 3) { n = Math.min(n, CAP[M.lvl] - (M.line[M.half][M.inn - 1] || 0)); M.runs[M.half] += n; M.line[M.half][M.inn - 1] = (M.line[M.half][M.inn - 1] || 0) + n; } else n = 0;
  return { moves, runs: n };
}
// a hit good for n bases. A man on second scores on a single.
export function hit(M, n, who) { M.hits[M.half]++; return place(M, [{ who, from: 0, to: n }, ...stay(M).map((m) => ({ ...m, to: n === 1 && m.from === 2 ? 4 : Math.min(4, m.from + n) }))]); }
export const forced = (M) => { let n = 1; while (n < 4 && M.on[n - 1] != null) n++; return n; };   // the farthest base somebody has to run to
export function walk(M, who) { const f = forced(M); return place(M, [{ who, from: 0, to: 1 }, ...stay(M).map((m) => (m.from < f ? { ...m, to: m.from + 1 } : m))]); }
export function out(M, who, first) { M.outs++; return place(M, [...(first ? [{ who, from: 0, to: 1, out: true }] : []), ...stay(M)]); }
export function grounder(M, who, gone) {   // gone = the bases where a runner was thrown out
  const f = forced(M), all = [{ who, from: 0, to: 1 }, ...stay(M).map((m) => (m.from < f ? { ...m, to: m.from + 1 } : m))]; for (const m of all) if (m.to > m.from && gone.includes(m.to)) { m.out = true; M.outs++; }
  if (!all.some((m) => m.out)) M.hits[M.half]++; return place(M, all);
}
// runners on their own: who goes for base b on his own hit (out = they got him there, so the hit is worth a base less), a steal from a base, and a pitch that got away
export function ran(M, who, b, out) { const n = out ? Math.max(1, b - 1) : b, r = hit(M, n, who); if (out) { if (n < 4) M.on[n - 1] = null; M.outs++; } return r; }
export function steal(M, from, safe) { const r = place(M, stay(M).map((m) => (m.from === from ? (safe ? { ...m, to: from + 1 } : { ...m, to: from + 1, out: true }) : m))); if (!safe) { M.outs++; if (M.outs > 2) { M.at[M.half]--; M.pa--; } } return r; }   // three outs on a steal: the same batter leads off next time
export const wild = (M) => place(M, stay(M).map((m) => ({ ...m, to: m.from + 1 })));
export function strike(M) { M.strikes++; return M.strikes > 2; }
export function ball(M) { M.balls++; return M.balls > 3; }
// the batter is done. Says what comes next: "" = the next batter, "side" = switch sides, "over" = that's the game
export function end(M) {
  M.balls = M.strikes = 0; M.play = ""; M.at[M.half]++; M.pa++;
  const last = M.inn >= M.len, [a, b] = M.runs; if (M.half && last && b > a) return "over";   // they win it in their last at bat
  if (M.outs < 3 && (M.line[M.half][M.inn - 1] || 0) < CAP[M.lvl] && !(M.lvl === 0 && M.pa > 4)) return "";   // T-Ball: five kids bat, then switch
  M.line[M.half][M.inn - 1] = M.line[M.half][M.inn - 1] || 0; M.outs = M.pa = 0; M.on = [null, null, null];
  if (!M.half) { if (last && b > a) return "over"; M.half = 1; return "side"; }
  if (last && (a !== b || M.lvl === 0 || M.inn > M.len + 1)) return "over";   // two extra innings at most
  M.inn++; M.half = 0; return "side";
}

// ── a season: you (team 0) and seven other clubs, 10 days. The other games are played by dice, a better club winning more often ──
export const DAYS = 10;
export const pairs = (d) => { const r = [0, 1, 2, 3, 4, 5, 6].map((i) => 1 + (i + d) % 7); return [[0, r[0]], [r[1], r[6]], [r[2], r[5]], [r[3], r[4]]]; };
export const season = (teams, o) => ({ v: 1, day: 0, ...o, teams: teams.map((t) => ({ w: 0, l: 0, d: 0, rs: 0, ra: 0, good: 5, ...t })), men: {}, log: [] });
const note = (t, a, b) => { t.rs += a; t.ra += b; t[a > b ? "w" : a < b ? "l" : "d"]++; };
const dice = (len, good, rnd) => { let n = 0; for (let i = 0; i < len * 4; i++) if (rnd() < .1 + .02 * good) n++; return n; };
export function dayDone(S, you, them, box, rnd = Math.random) {   // your score goes in and everybody else plays
  for (const [a, b] of pairs(S.day)) { let x = you, y = them; if (a) { x = dice(S.len, S.teams[a].good, rnd); y = dice(S.len, S.teams[b].good, rnd); if (x === y) rnd() < .5 ? x++ : y++; } else S.log.push([b, x, y]); note(S.teams[a], x, y); note(S.teams[b], y, x); }
  for (const id in box) { const m = S.men[id] || (S.men[id] = [0, 0, 0, 0, 0]); box[id].forEach((v, i) => { m[i] += v; }); }
  S.day++; return S.day >= DAYS;
}
export const pct = (t) => (t.w + t.d / 2) / Math.max(1, t.w + t.l + t.d);
export const table = (S) => S.teams.map((t, i) => ({ ...t, i })).sort((a, b) => pct(b) - pct(a) || (b.rs - b.ra) - (a.rs - a.ra) || a.i - b.i);
export const place1 = (S) => table(S).findIndex((t) => !t.i) + 1;

// ── what a swing turns into, in a game ──
// q = how far off the timing was (0 = perfect, 1 = barely touched it), power 0 to 9, rip = a hard swipe. Tuned to real SmallBall box scores
// (Seasons 485 and 486: 3.6 of 100 balls in play are homers, and 52 of 100 others fall in for hits). Even a perfect swing is only a homer some of the time.
export function batted(q, power, lvl, rip, rnd = Math.random) {
  if (!lvl) { const x = rnd(); return x < .08 ? "hr" : x < .45 ? "ground" : x < .6 ? "fly" : "line"; }
  if (q > .55 && rnd() < .55 * (q - .55) / .45) return "foul";
  if (rnd() < Math.max(0, 1 - q / .5) * [0, .1, .085, .075][lvl] * (.35 + 1.3 * power / 9) * (rip ? 1.25 : 1)) return "hr";
  const x = rnd(), pop = .06 + .3 * q, ground = .27 + .18 * q, fly = .22; return x < pop ? "pop" : x < pop + ground ? "ground" : x < pop + ground + fly ? "fly" : "line";
}

// ── the TP pie and the training report ──
// Same shape as SmallBall's trainer. A practice ball costs .75 TP whatever the drill (fit_per_rep .375 x drill_rep_mult 2 in its settings), so a full pie is 133 balls.
// One swing, pitch, throw or catch is a ball; running is a ball for every 30 feet, so 90 feet is 3. A wood bat splits its balls evenly between the three bat skills.
// A skill grows slower the better it gets: the (1 - skill / 115) curve is the one in the trainer's own offline mode. A drop or a miss still counts as practice there, and here.
// Our own numbers, not SmallBall's: SLICE (how many balls one try here stands for, so a round isn't 133 swings), GROW (an average man; SmallBall gives every man his own hidden pace) and START.
export const BALL = .75, REFILL = 2.08, GROW = .315, START = 25, CLUB = 50;   // REFILL = TP an hour in the lineup. CLUB = where a real club's man is counted from: his true skills aren't known here
export const SLICE = [3, 6, 12, 6];   // practice balls in one slice of pie: Slow, Regular, Fast, No limit. One slice = one swing, pitch, catch or throw, or 90 feet of running
// ── a grown-up's pie settings (hit-par), shared by the kid games and SmallBall Derby ──
// speed = Slow, Regular or Fast. size = how big a whole pie is. bite = how much of a slice one Derby try eats.
// free = { who, until }: no limit for one player (his id, "me" for the kid's own, "*" for everybody) until the next morning. It always ends by itself.
export const SIZE = [.5, 1, 2], DERBY = 1 / 3, REST = 1200;   // REST = seconds of play before a stretch break is suggested
export const sliceOf = (par, part = 1) => SLICE[par.speed] * BALL / (par.size || 1) * part;   // in hundredths of a pie
export const nextDay = (now = Date.now()) => { const d = new Date(now - 5 * 36e5); d.setHours(24, 0, 0, 0); return d.getTime() + 5 * 36e5; };   // a new day starts at 5 AM
export const unlimited = (par, id, now = Date.now()) => !!par.free && now < par.free.until && (par.free.who === "*" || par.free.who === String(id));
export const feastDay = (par, now = Date.now()) => { const d = new Date(now); return d.getMonth() === 11 && d.getDate() === 25 && par.speed === 1 && (par.size || 1) === 1 && par.fill === "day"; };   // Christmas: an empty pie is replaced after the round, unless a grown-up picked their own pie
export const SKILLS = {   // SmallBall's own keys, names and stations, so a report could be turned into real practice balls later
  swing_skill: { n: "Bat Skill", i: "🎯", game: "hit", at: "skill" }, swing_power: { n: "Bat Power", i: "💥", game: "hit", at: "power" }, contact_odds: { n: "Contact", i: "🤝", game: "hit", at: "contact" },
  catch_skill: { n: "Catching", i: "🧤", game: "catch", at: "gun" }, pass_power: { n: "Throwing", i: "💪", game: "throw", at: "lane" }, run_speed: { n: "Running", i: "🏃", game: "run", at: "track" }, pitch_skill: { n: "Pitching", i: "⚾", game: "pitch", at: "pen" }
};
export const DRILL = { bat: ["contact_odds", "swing_power", "swing_skill"], field: ["catch_skill", "pass_power"] };   // drills that train more than one skill
export function grow(s, balls) { for (; balls > 0; balls--) s = Math.min(100, s + GROW * (1 - s / 115) * Math.min(1, balls)); return s; }
export const skills = (n) => Object.fromEntries(Object.keys(SKILLS).map((k) => [k, n]));
// practice: s = a man's skills (changed in place). Says what each skill got: balls, how much it grew, and how many whole points that made
export function practice(s, drill, balls) {
  const L = DRILL[drill] || (SKILLS[drill] ? [drill] : []), r = {};
  for (const k of L) { const was = s[k]; s[k] = grow(was, balls / L.length); r[k] = { balls: balls / L.length, up: s[k] - was, points: Math.floor(s[k] + 1e-9) - Math.floor(was + 1e-9) }; }
  return r;
}
export const stars = (n) => Math.max(1, Math.min(10, Math.ceil(n / 10)));
export const overall = (s) => Object.values(s).reduce((a, b) => a + b, 0) / 7;

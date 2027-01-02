// ⚽🏆 The Soccer Republic's seasons (Benton, Jan 2, 2027: "start building season 1 of republic plus seasonal tournament"): the draw, the table,
// results that report themselves, and the Republic Shield, the cup that ends every season. Pure sums: worker.js (CardStore rep(), stored beside
// the claims as 'sea') calls them one at a time, the page only draws what view() says. Nobody reports anything: a result is the first match
// in docs/soccer/matches.json between the two clubs, BigLeague or exhibition, home or away, with Play pressed inside its window.
// A season S = { n, date: first day (Eastern), at: its start, clubs: { <club>: { sb, o, r, x, y, t, at } } (o = same number, same owner),
//   tables: [{ name, clubs }], days: the league's days, lc: when the league closes, cups: how many clubs in the Shield,
//   games: [{ id, rd (day, from 0), t (table), h, a, g: [h, a] | null, m: match, by: 1 = typed in by the admin, nil: 1 = never played, counts 0-0 }],
//   ko: [{ id, day, h, a, g, m, by, w: winner, hi: went through as the higher place }], seed: { <club>: place in the Shield draw }, champ }
// Days run midnight to midnight Eastern. Each league match has its day, but can be made up until the league closes. Test: node tools/republic-season-test.mjs
export const MIN = 8, CAP = 20, LEN = 14, DRAW = 24 * 36e5, LATE = 45 * 6e4;   // LATE: how long after a deadline the results list must have been read before a match counts as never played (a showing lasts about 12 minutes)
const WIN = 3;
// midnight Eastern, i days after a date like 2027-01-09
export function midnight(date, i = 0) {
  const [y, m, d] = date.split('-').map(Number); let t = Date.UTC(y, m - 1, d + i, 5);
  return t - Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(t)) * 36e5;
}
export const goodDate = (s) => /^20\d\d-\d\d-\d\d$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const random = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// who is in: every owner's first club by sign-up, then second clubs by sign-up, up to CAP
export function entrants(R, T) {
  const L = Object.entries(R.c).sort((a, b) => a[1].at - b[1].at || a[0] - b[0]), own = [], out = [];
  for (const [no, c] of L) {
    let o = own.findIndex((x) => x.e === c.e || (x.f && x.f === c.f)); const second = o >= 0; if (!second) o = own.push({ e: c.e, f: c.f }) - 1;
    const p = c.made || T.towns.find((t) => t.id === c.t); out.push({ no, second, sb: c.sb, o, r: p.r, x: p.x, y: p.y, t: c.t, at: c.at });
  }
  return out.sort((a, b) => a.second - b.second || a.at - b.at || a.no - b.no);
}

// North and South: Iron Coast + Capital Basin v High Ridges + Sunbelt, Coal & Timber to the short side, then the nearest clubs move until it's even
function halves(L) {
  const N = L.filter((c) => c.r < 2), S = L.filter((c) => c.r === 2 || c.r === 4), mid = L.filter((c) => c.r === 3).sort((a, b) => a.y - b.y);
  while (mid.length) { if (N.length <= S.length) N.push(mid.shift()); else S.push(mid.pop()); }
  while (Math.abs(N.length - S.length) > 1) { const [big, small, d] = N.length > S.length ? [N, S, -1] : [S, N, 1]; big.sort((a, b) => d * (a.y - b.y)); small.push(big.shift()); }
  return [N, S];
}
// Derby Saturday: as many tagged derbies as possible, then the shortest trips; never an owner against himself unless nothing else is left
function rivals(L, derbies) {
  const cost = (a, b) => (a.o === b.o ? 1e7 : 0) + (derbies.some((d) => (d.a === a.t && d.b === b.t) || (d.a === b.t && d.b === a.t)) ? 0 : 1e4) + Math.hypot(a.x - b.x, a.y - b.y), memo = new Map();
  const best = (left) => {   // left = bits of the clubs still without a rival; null club = the day off in an odd table
    if (!left) return [0, []]; if (memo.has(left)) return memo.get(left); const i = 31 - Math.clz32(left); let b = null;
    for (let j = 0; j < i; j++) if (left & (1 << j)) { const r = best(left & ~(1 << i) & ~(1 << j)), c = r[0] + (L[i] && L[j] ? cost(L[i], L[j]) : 0); if (!b || c < b[0]) b = [c, [[L[i], L[j]], ...r[1]]]; }
    memo.set(left, b); return b;
  };
  return best((1 << L.length) - 1)[1];
}
// everyone plays everyone once. derby = the round that gets the rivals; an owner's own two clubs meet on day 1 when that can be had
function rounds(L, derbies, derby, rnd) {
  const A = L.length % 2 ? [...L, null] : [...L], n = A.length, pairs = rivals(A, derbies), kin = (r) => r.filter(([a, b]) => a && b && a.o === b.o).length; let got = null;
  for (let k = 0; k < 400; k++) {
    const P = pairs.map((p) => (rnd() < 0.5 ? p : [p[1], p[0]])); for (let i = P.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
    const s = Array(n); P.forEach(([a, b], i) => { s[i] = a; s[n - 1 - i] = b; }); const R = [];
    for (let r = 0; r < n - 1; r++) { const q = [s[0], ...s.slice(1).map((_, i) => s[1 + ((i + r) % (n - 1))])]; R.push(Array.from({ length: n / 2 }, (_, i) => [q[i], q[n - 1 - i]])); }
    const rest = R.slice(1); let b = rest.reduce((x, y, i) => (kin(y) > kin(rest[x]) ? i : x), 0); const first = derby ? rest.splice(b, 1) : [], out = [...first, ...rest]; out.splice(derby, 0, R[0]);
    const score = kin(out[0]); if (!got || score > got.score) got = { score, out }; if (score === L.length - new Set(L.map((c) => c.o)).size) break;
  }
  const home = {}; return got.out.map((r) => r.filter(([a, b]) => a && b).map(([a, b]) => { const x = (home[a.no] || 0) - (home[b.no] || 0), [h, w] = x < 0 || (!x && rnd() < 0.5) ? [a, b] : [b, a]; home[h.no] = (home[h.no] || 0) + 1; home[w.no] = (home[w.no] || 0) - 1; return [h.no, w.no]; }));
}

// the draw: fills S from the claims. False when there aren't enough clubs.
export function draw(S, R, T, seed) {
  const L = entrants(R, T).slice(0, CAP); if (L.length < MIN) return false; const two = L.length > 12, rnd = random(seed), parts = two ? halves(L) : [L];
  S.clubs = {}; L.forEach((c) => { S.clubs[c.no] = { sb: c.sb, o: c.o, r: c.r, x: c.x, y: c.y, t: c.t, at: c.at }; });
  S.at = midnight(S.date); S.cups = two ? 8 : 4; S.lc = midnight(S.date, LEN - (two ? 3 : 2)); S.tables = parts.map((p, i) => ({ name: two ? ['North', 'South'][i] : 'The table', clubs: p.map((c) => c.no) })); S.games = []; S.ko = []; S.seed = null; S.champ = '';
  const len = Math.max(...parts.map((p) => p.length + (p.length % 2) - 1)), dow = new Date(S.date + 'T00:00:00Z').getUTCDay(); let sat = (6 - dow + 7) % 7; if (!sat && len > 7) sat = 7; S.days = len;
  parts.forEach((p, t) => { const n = p.length + (p.length % 2) - 1, d = Math.min(sat, n - 1); rounds(p, T.derbies.concat(Object.values(R.c).filter((c) => c.made).map((c) => ({ a: c.t, b: c.made.riv }))), d, rnd).forEach((r, rd) => r.forEach(([h, a]) => S.games.push({ id: 'g' + (S.games.length + 1), rd, t, h, a, g: null }))); });
  S.derby = sat < len ? sat : -1; return true;
}

// the table: 3 for a win, 1 for a draw; then goal difference, goals scored, the match between them, and who signed up first
export function table(S, t) {
  const row = {}; S.tables[t].clubs.forEach((no) => { row[no] = { no, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 }; }); const met = {};
  for (const g of S.games) { const s = g.g || (g.nil ? [0, 0] : null); if (g.t !== t || !s) continue; [[g.h, s[0], s[1]], [g.a, s[1], s[0]]].forEach(([no, f, a]) => { const r = row[no]; r.p++; r.f += f; r.a += a; r[f > a ? 'w' : f < a ? 'l' : 'd']++; r.pts += f > a ? WIN : f === a ? 1 : 0; }); met[g.h + '-' + g.a] = s[0] - s[1]; met[g.a + '-' + g.h] = s[1] - s[0]; }
  return Object.values(row).sort((x, y) => y.pts - x.pts || y.f - y.a - (x.f - x.a) || y.f - x.f || (met[y.no + '-' + x.no] || 0) - (met[x.no + '-' + y.no] || 0) || S.clubs[x.no].at - S.clubs[y.no].at);
}

function shield(S) {   // who plays whom in the first round of the Shield, best against worst, across the halves
  const Q = S.tables.map((_, t) => table(S, t).slice(0, 4)), all = Q.flatMap((q) => q.map((r, i) => ({ ...r, i }))).sort((x, y) => x.i - y.i || y.pts / y.p - x.pts / x.p || (y.f - y.a) / y.p - (x.f - x.a) / x.p || y.f / y.p - x.f / x.p || S.clubs[x.no].at - S.clubs[y.no].at);
  S.seed = {}; all.forEach((r, i) => { S.seed[r.no] = i + 1; }); const n = (t, i) => Q[t][i].no, P = S.cups === 8 ? [[n(0, 0), n(1, 3)], [n(1, 1), n(0, 2)], [n(1, 0), n(0, 3)], [n(0, 1), n(1, 2)]] : [[n(0, 0), n(0, 3)], [n(0, 1), n(0, 2)]];
  const kin = (p) => S.clubs[p[0]].o === S.clubs[p[1]].o, swaps = S.cups === 8 ? [[0, 3], [1, 2]] : [[0, 1]];   // one owner's two clubs are kept apart by swapping the lower clubs of two matches
  for (const [x, y] of swaps) if (kin(P[x]) || kin(P[y])) { const q = [[P[x][0], P[y][1]], [P[y][0], P[x][1]]]; if (!kin(q[0]) && !kin(q[1])) [P[x], P[y]] = q; }
  const first = LEN - (S.cups === 8 ? 3 : 2); S.ko = P.map(([h, a], i) => ({ id: (S.cups === 8 ? 'q' : 's') + (i + 1), day: first, h, a, g: null, w: '' }));
  if (S.cups === 8) S.ko.push({ id: 's1', day: 12, h: '', a: '', g: null, w: '' }, { id: 's2', day: 12, h: '', a: '', g: null, w: '' }); S.ko.push({ id: 'f', day: 13, h: '', a: '', g: null, w: '' });
}
const pair = (g, m) => (String(m[1]) === g.h && String(m[2]) === g.a ? [m[3], m[4]] : String(m[1]) === g.a && String(m[2]) === g.h ? [m[4], m[3]] : null);

// bring S up to date from the results list M. Answers true when something changed.
export function settle(S, M, now) {
  if (!S || !S.games || S.champ) return false; const was = JSON.stringify(S), L = ((M && M.matches) || []).map((m) => [Date.parse(m[8] || m[6]), m]).sort((a, b) => a[1][0] - b[1][0]), read = Math.min(Date.parse((M && M.checked) || 0) || 0, now);
  if (!S.seed) {
    for (const g of S.games) { if (g.by) continue; const from = midnight(S.date, g.rd), hit = L.find(([t, m]) => t >= from && t < S.lc && pair(g, m)); if (hit && !(g.m <= hit[1][0])) {   // a later rematch never replaces a counted result, even after the 7-day list has forgotten the first one
      g.g = pair(g, hit[1]); g.m = hit[1][0]; delete g.nil; } else if (!g.g && read >= S.lc + LATE) g.nil = 1; }
    if (S.games.every((g) => g.g || g.nil)) shield(S);
  }
  if (S.seed) for (const k of S.ko) {
    const up = { s1: ['q1', 'q2'], s2: ['q3', 'q4'], f: ['s1', 's2'] }[k.id];
    if (up && !k.h) { const w = up.map((i) => (S.ko.find((x) => x.id === i) || {}).w); if (w[0] && w[1]) [k.h, k.a] = w; }
    if (!k.h || k.w) continue; const from = midnight(S.date, k.day), to = midnight(S.date, k.day + 1), all = L.filter(([t, m]) => t >= from && t < to && pair(k, m)), win = all.find(([, m]) => m[3] !== m[4]), at = win || all[all.length - 1];
    if (at) { k.g = pair(k, at[1]); k.m = at[1][0]; } if (win) k.w = k.g[0] > k.g[1] ? k.h : k.a; else if (read >= to + LATE) { k.w = S.seed[k.h] < S.seed[k.a] ? k.h : k.a; k.hi = 1; }   // level or never played: the higher place goes through
  }
  const f = S.ko.find((k) => k.id === 'f'); if (f && f.w) S.champ = f.w; return JSON.stringify(S) !== was;
}

// the admin's steps, one change: { S } or { error }. o = { do: 'date' | 'cancel' | 'score' | 'auto', date, game, g: [h, a] }
export function admin(Z, o, now) {
  const S = Z.s, bad = (error) => ({ error });
  if (o.do === 'date') {
    if (S && S.games && !S.champ) return bad('Season ' + S.n + ' has been drawn already. Cancel it first to start over.');
    if (!goodDate(o.date)) return bad('Pick a start date.'); if (midnight(o.date) < now + 36e5) return bad('Pick tomorrow or later, Eastern time.');
    if (S && S.champ) { Z.past = [...(Z.past || []), S]; Z.s = null; } Z.s = { n: (Z.past || []).length + 1, date: o.date, at: midnight(o.date) }; return { ok: true };
  }
  if (!S) return bad('No season is set.');
  if (o.do === 'cancel') { if (S.champ) return bad('That season is over. Set a date for the next one instead.'); Z.s = null; return { ok: true }; }
  const g = (S.games || []).concat(S.ko || []).find((x) => x.id === o.game), ko = g && !('rd' in g); if (!g || !g.h) return bad('That match isn\'t ready.');
  if (!ko && S.seed) return bad('The Shield has been drawn, so league results are final.'); if (ko && S.ko.some((x) => x.day > g.day && (x.g || x.w))) return bad('The next round has a result already.'); if (S.champ && g.id !== 'f') return bad('The season is over.');
  const un = () => { delete g.by; delete g.nil; delete g.m; delete g.hi; g.g = null; if (ko) { g.w = ''; S.champ = ''; for (const x of S.ko) if (x.day > g.day && x.h && ((g.id[0] === 's' && x.id === 'f') || x.id === (+g.id[1] < 3 ? 's1' : 's2'))) x.h = x.a = ''; } };
  if (o.do === 'auto') { un(); return { ok: true }; } if (o.do !== 'score') return bad('Unknown step.');
  const s = (o.g || []).map(Number); if (s.length !== 2 || !s.every((n) => Number.isInteger(n) && n >= 0 && n < 100)) return bad('Type whole numbers for both scores.'); if (ko && s[0] === s[1]) return bad('A Shield match needs a winner.');
  un(); g.g = s; g.by = 1; if (ko) g.w = s[0] > s[1] ? g.h : g.a; if (g.id === 'f') S.champ = g.w; return { ok: true };
}

// time passing: the draw, 24 hours before the first day (or as soon as there are enough clubs after that), then results. True = save it.
export function tick(Z, R, T, M, now) {
  const S = Z.s; if (!S) return false; if (S.games) return settle(S, M, now); if (now < S.at - DRAW) return false;
  if (now >= S.at) return false;   // too few clubs when the day came: it waits for a new date
  return draw(S, R, T, S.at / 6e4 + S.n);
}

// what everybody may see
export function view(Z, R, T, now) {
  const S = Z.s, past = (Z.past || []).map((p) => ({ n: p.n, champ: p.champ, sb: p.clubs[p.champ].sb, date: p.date })), E = entrants(R, T), base = { min: MIN, cap: CAP, past, next: (Z.past || []).length + (S ? 0 : 1) };
  if (!S) return { ...base, phase: 'none' }; const o = { ...base, n: S.n, date: S.date, at: S.at, draw: S.at - DRAW };
  if (!S.games) return { ...o, phase: now >= S.at ? 'late' : 'set', in: E.slice(0, CAP).map((c) => c.no) };
  const day = (i) => midnight(S.date, i);
  return { ...o, phase: S.champ ? 'done' : now < S.at ? 'drawn' : S.seed ? 'cup' : 'on', lc: S.lc, derby: S.derby, cups: S.cups, champ: S.champ, sb: Object.fromEntries(Object.entries(S.clubs).map(([k, c]) => [k, c.sb])), days: Array.from({ length: LEN + 1 }, (_, i) => day(i)),
    tables: S.tables.map((t, i) => ({ name: t.name, rows: table(S, i) })), games: S.games.map(({ id, rd, t, h, a, g, m, by, nil }) => ({ id, rd, t, h, a, g, m, by, nil })), ko: S.ko.map(({ id, day: d, h, a, g, m, by, w, hi }) => ({ id, day: d, h, a, g, m, by, w, hi })), shield: [LEN - (S.cups === 8 ? 3 : 2), LEN] };
}

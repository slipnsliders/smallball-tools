// ⚽🐢 Slow Pitch Soccer, smallball.club/soccer/slowpitch/ (Benton, Jan 2, 2027: a seasonal tournament "open to any" soccer club, "Slow pitch's
// brother. No need for separate star levels right now tho"). Slow Pitch's own rules (tournament-script, spDecide_ and friends), in soccer words:
// double elimination, one bracket for every star level, seeds by sign-up; every match is two games, each club starts one, 24 hours, total goals;
// level = goals scored in the game the OTHER club started (away goals), then the higher seed; skip your game and you lose the match. Once a
// soccer season by itself: sign-ups are always open, and the bracket is drawn at 9 AM Eastern the morning after the season changes.
// Pure sums: worker.js (CardStore slo()) runs one step at a time and saves, the page only draws what view() says. Nobody reports anything:
// games come from docs/soccer/matches.json, where the club that pressed Play is the home club (BigLeague or exhibition, any stars).
// Record Z = { v, no: { <blocked club>: 1 }, c: { <club>: { sb, owner, e, f, at, auto } } sign-ups for the next bracket (e, f = fingerprints of the
//   email and of whoever started the club; auto = every season), next: { at, hand: 1 = the admin picked it } | null, off: 1 = stopped by the admin,
//   s: the bracket being played, or the last one, past: [{ n, at, champ, sb, owner, up, size }] }
// s = { n, at, clubs: { <club>: a sign-up + seed }, champ, m: [match] }, match = { id, k: 'W' | 'L' | 'F', r: round, i: spot,
//   fa, fb: [match id, 'W' | 'L'] = where its clubs come from, a, b: clubs ('' = not known yet, '-' = nobody, a bye), from, to: its 24 hours,
//   g: [the game a started, the game b started], each { m: match number, s: [a's goals, b's goals], u: showing over } | null,
//   w, l, how: 'away' | 'seed' | 'skip' | 'none' | 'hand' | 'bye', u: when it was decided, void: 1 = a second final nobody needs }
// Test: node tools/slow-soccer-test.mjs
import { goodDate, midnight, LATE } from './season.mjs';
export const MIN = 4, CAP = 64, MAX = 2, DAY = 864e5;   // MIN: with fewer, the start moves back a day; MAX: clubs for each owner
const ROOM = 300, NOBODY = '-';
const clean = (v, n) => String(v == null ? '' : v).normalize('NFC').replace(/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();
export const blank = () => ({ v: 1, no: {}, c: {}, next: null, s: null, past: [] });

// 9 AM Eastern, the first one after t
export function nine(t) { const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(t), at = (i) => { const m = midnight(d, i), u = m + 9 * 36e5, h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(u)); return u + (9 - h) * 36e5; }; return at(0) > t ? at(0) : at(1); }
// the next start: the morning after the soccer season that is on now closes. seasons = docs/soccer/realstats/data/index.json
const seasonStart = (X, now) => { const L = ((X && X.seasons) || []).map((s) => Date.parse(s.closes || '')).filter((t) => t > now); return L.length ? nine(Math.max(Math.min(...L), now + 36e5 * 12)) : 0; };

const kin = (a, b) => a.e === b.e || !!(a.f && a.f === b.f);   // the same person: same email, or the same SmallBall owner started both clubs
const bySign = (C) => Object.entries(C).sort((a, b) => a[1].at - b[1].at || a[0] - b[0]);
// who gets in when it's full: every owner's first club before anybody's second. Then the seeds go by sign-up, as in Slow Pitch.
function entrants(C) {
  const L = bySign(C), two = L.filter(([, c], i) => L.slice(0, i).some(([, d]) => kin(c, d))), one = L.filter((x) => !two.includes(x));
  return bySign(Object.fromEntries([...one, ...two].slice(0, CAP)));
}

// ----- the bracket: the same one Tournament Central builds (buildDouble_) -----
export function seedOrder(n) { let a = [1]; while (a.length < n) { const m = a.length * 2 + 1; a = a.flatMap((s) => [s, m - s]); } return a; }
export function build(seeds) {
  let n = 2; while (n < seeds.length) n *= 2; const o = seedOrder(n), M = [], add = (k, r, i, fa, fb, a = '', b = '') => { const id = k + r + '-' + (i + 1); M.push({ id, k, r, i, fa, fb, a, b, g: [null, null], w: '', l: '' }); return id; }, no = (s) => seeds[s - 1] || NOBODY;
  let up = []; for (let i = 0; i < n / 2; i++) up.push(add('W', 1, i, null, null, no(o[2 * i]), no(o[2 * i + 1])));
  const W = [up]; for (let r = 2; up.length > 1; r++) { const q = []; for (let i = 0; i < up.length / 2; i++) q.push(add('W', r, i, [up[2 * i], 'W'], [up[2 * i + 1], 'W'])); W.push((up = q)); }
  let low = [], r = 1; for (let i = 0; i < W[0].length / 2; i++) low.push(add('L', 1, i, [W[0][2 * i], 'L'], [W[0][2 * i + 1], 'L']));
  for (let k = 1; k < W.length; k++) {
    const drop = [...W[k]].reverse(); r++; low = low.map((x, i) => add('L', r, i, [x, 'W'], [drop[i], 'L']));   // reversed, so the same two clubs don't meet again quickly
    if (low.length > 1) { r++; const q = []; for (let i = 0; i < low.length; i += 2) q.push(add('L', r, i / 2, [low[i], 'W'], [low[i + 1], 'W'])); low = q; }
  }
  const gf = add('F', 1, 0, [up[0], 'W'], [low[0], 'W']); add('F', 2, 0, [gf, 'W'], [gf, 'L']); return M;
}
function draw(Z, now) {
  const L = entrants(Z.c), seeds = L.map(([no]) => no), at = Z.next.at, clash = (q) => build(q).filter((m) => m.k === 'W' && m.r === 1 && m.a !== NOBODY && m.b !== NOBODY && kin(Z.c[m.a], Z.c[m.b])).length;
  for (let i = seeds.length - 1; i > 0 && clash(seeds); i--) { const was = clash(seeds), q = [...seeds]; [q[i], q[i - 1]] = [q[i - 1], q[i]]; if (clash(q) < was) seeds.splice(0, seeds.length, ...q); }   // an owner's two clubs don't meet first: neighbors swap seeds
  const s = { n: Z.past.length + 1, at, clubs: {}, m: build(seeds), champ: '' }; seeds.forEach((no, i) => { s.clubs[no] = { ...Z.c[no], seed: i + 1 }; delete Z.c[no]; });
  Z.s = s; Z.next = null; s.m.forEach((m) => { if (m.k === 'W' && m.r === 1) { m.from = at; m.to = (now - at < 36e5 ? at : now) + DAY; } });
}

const find = (s, id) => s.m.find((m) => m.id === id);
function win(m, w, how, u) { m.w = w; m.l = w === m.a ? m.b : m.a; m.how = how; m.u = u; }
// total goals, then away goals (scored in the game the other club started), then the higher seed
function decide(s, m, u) {
  const [A, B] = m.g, hi = s.clubs[m.a].seed < s.clubs[m.b].seed ? m.a : m.b;
  if (A && B) { const a = A.s[0] + B.s[0], b = A.s[1] + B.s[1], d = a - b || B.s[0] - A.s[1]; win(m, d > 0 ? m.a : d < 0 ? m.b : hi, a !== b ? '' : d ? 'away' : 'seed', u); }
  else if (A || B) win(m, A ? m.a : m.b, 'skip', u); else win(m, hi, 'none', u);
}

// bring the bracket up to date from the results list M. What has been found stays found (the list forgets after 7 days).
function settle(Z, M, now) {
  const s = Z.s, L = ((M && M.matches) || []).map((x) => ({ m: x[0], h: String(x[1]), a: String(x[2]), s: [x[3], x[4]], at: Date.parse(x[8] || x[6]), u: Date.parse(x[7]) })).sort((x, y) => x.at - y.at || x.m - y.m), read = Math.min(Date.parse((M && M.checked) || 0) || 0, now);
  for (let again = true; again; ) {
    again = false;
    for (const m of s.m) {
      if (m.w || m.void) continue;
      if (m.fa && !m.a) { const f = find(s, m.fa[0]); if (f.w) m.a = m.fa[1] === 'W' ? f.w : f.l; } if (m.fb && !m.b) { const f = find(s, m.fb[0]); if (f.w) m.b = m.fb[1] === 'W' ? f.w : f.l; }
      if (!m.a || !m.b) continue; const u = Math.max(s.at, ...[m.fa, m.fb].filter(Boolean).map((f) => find(s, f[0]).u || 0));
      if (m.id === 'F2-1' && find(s, 'F1-1').w === find(s, 'F1-1').a) { m.void = 1; continue; }   // the club that hadn't lost won the final: no second one
      if (m.a === NOBODY || m.b === NOBODY) { win(m, m.a === NOBODY ? m.b : m.a, 'bye', u); again = true; continue; }
      if (!m.from) { m.from = u; m.to = Math.max(u, now) + DAY; }   // it opens the moment both clubs are known
      [[m.a, m.b], [m.b, m.a]].forEach(([h, a], i) => { if (m.g[i]) return; const x = L.find((q) => q.h === h && q.a === a && q.at >= m.from && q.at < m.to); if (x) m.g[i] = { m: x.m, s: i ? [x.s[1], x.s[0]] : x.s, u: x.u }; });
      if (m.g[0] && m.g[1]) decide(s, m, Math.max(m.g[0].u, m.g[1].u)); else if (read >= m.to + LATE) decide(s, m, m.to); if (m.w) again = true;
    }
  }
  const f = find(s, 'F1-1'), f2 = find(s, 'F2-1'); if (f2.w || f2.void) crown(Z, f2.w || f.w, f2.w ? f2.l : f.l, now);
}
const skipped = (s, no) => s.m.some((m) => m.l === no && (m.how === 'skip' || m.how === 'none')) || s.m.some((m) => m.w === no && m.how === 'none');
function crown(Z, no, up, now) {   // the champion, and clubs that want in every season are on the next list, unless they skipped a game
  const s = Z.s, c = s.clubs[no]; s.champ = no; s.done = now; Z.past.push({ n: s.n, at: s.at, champ: no, sb: c.sb, owner: c.owner, up: s.clubs[up].sb, size: Object.keys(s.clubs).length });
  let i = 0; for (const [n, x] of Object.entries(s.clubs).sort((a, b) => a[1].at - b[1].at)) if (x.auto && !skipped(s, n) && !Z.no[n] && !Z.c[n] && Object.values(Z.c).filter((y) => kin(x, y)).length < MAX) Z.c[n] = { sb: x.sb, owner: x.owner, e: x.e, f: x.f, auto: 1, at: now + i++ };
}

// time passing. X = the list of soccer seasons, M = the results list. True = save it.
export function tick(Z, X, M, now) {
  const was = JSON.stringify(Z);
  if (Z.s && !Z.s.champ) settle(Z, M, now);
  if (!Z.off && (!Z.s || Z.s.champ)) {
    const at = seasonStart(X, now); if (!Z.next && at) Z.next = { at };
    const q = Z.next; if (q && !q.hand && !q.late && at > q.at && at - q.at <= 4 * DAY && now < q.at) q.at = at;   // SmallBall moved the season change
    if (q && now >= q.at) { if (Object.keys(Z.c).length >= MIN) { draw(Z, now); settle(Z, M, now); } else { while (q.at <= now) q.at = nine(q.at); q.late = 1; } }   // too few clubs: a day later
  }
  return JSON.stringify(Z) !== was;
}

// one change, an owner's or the admin's: { ok } or { error }
//   owner: { do: 'in', club, owner, auto, e, f, sb } | { do: 'out', club, e }
//   admin: { do: 'date', date } | 'auto' (every season again) | 'stop' | { do: 'win', game, club } | { do: 'undo', game } | { do: 'drop' | 'unblock', club, block }
export function change(Z, o, now) {
  const s = Z.s, on = s && !s.champ, bad = (error) => ({ error }), ok = { ok: true }, no = String(o.club || ''), was = Z.c[no];
  if (o.do === 'in') {
    if (!/^\d{3,9}$/.test(no)) return bad('Type your soccer club\'s number. It\'s on your club\'s page in SmallBall Soccer.');
    if (Z.no[no]) return bad('That club can\'t enter. Ask Slip on Discord.'); const own = was || (on && s.clubs[no]); if (own && own.e !== o.e) return bad('That club is signed up already, by ' + own.owner + '. If that wasn\'t you, tell Slip on Discord.');
    const owner = clean(o.owner, 30); if (owner.length < 2) return bad('Type your name, the way other owners know you.'); if (/https?:|www\.|\.(com|net|org|gg|io)\b/i.test(owner)) return bad('Leave web addresses out, please.');
    const c = { sb: clean(o.sb, 48) || 'Club ' + no, owner, e: o.e, f: o.f || '', at: was ? was.at : now, auto: o.auto ? 1 : 0 }, fam = Object.entries(Z.c).filter(([n, x]) => n !== no && kin(x, c)).length; if (fam >= MAX) return bad('Each owner can enter ' + MAX + ' clubs, and you have ' + fam + ' in already.');
    if (!was && Object.keys(Z.c).length >= ROOM) return bad('The list is full.'); Z.c[no] = c; return ok;
  }
  if (o.do === 'out') { const x = s && s.clubs[no]; if (was ? was.e !== o.e : !(x && x.e === o.e)) return bad('That club isn\'t one of yours here.'); delete Z.c[no]; if (x) x.auto = 0; return ok; }
  if (o.do === 'drop') { if (!was && !o.block) return bad('That club isn\'t signed up.'); delete Z.c[no]; if (o.block) Z.no[no] = 1; return ok; }
  if (o.do === 'unblock') { delete Z.no[no]; return ok; }
  if (o.do === 'date') {
    if (on) return bad('Bracket ' + s.n + ' is being played. Call it off first to start over.'); let good = false; try { good = goodDate(o.date || ''); } catch (e) { /* no such day */ } if (!good) return bad('Pick a start date.');
    const at = nine(midnight(o.date)); if (at < now + 36e5) return bad('Pick a later day.'); Z.next = { at, hand: 1 }; delete Z.off; return ok;
  }
  if (o.do === 'auto') { if (on) return bad('Bracket ' + s.n + ' is being played.'); delete Z.off; Z.next = null; return ok; }
  if (o.do === 'stop') { if (on) { for (const [n, { seed, ...c }] of Object.entries(s.clubs)) if (!Z.c[n] && !Z.no[n]) Z.c[n] = c; Z.s = null; } Z.next = null; Z.off = 1; return ok; }   // called off: everybody is back on the sign-up list
  const m = s && find(s, String(o.game || '')); if (!m || !m.from) return bad('That match isn\'t open.');
  const after = (x) => s.m.filter((y) => [y.fa, y.fb].some((f) => f && f[0] === x.id)), stuck = (x) => after(x).some((y) => y.g[0] || y.g[1] || (y.w && y.how !== 'bye') || stuck(y)), clear = (x) => { x.w = x.l = ''; ['how', 'u', 'void'].forEach((k) => delete x[k]); after(x).forEach((y) => { if (y.fa[0] === x.id) y.a = ''; if (y.fb[0] === x.id) y.b = ''; delete y.from; delete y.to; clear(y); }); };
  const redo = () => { clear(m); if (s.champ) { s.champ = ''; delete s.done; Z.past.pop(); Z.next = null; } };
  if (stuck(m)) return bad('A later match has a game already, so this one is final.');
  if (o.do === 'undo') { redo(); m.g = [null, null]; if (m.to < now + 36e5) m.to = now + DAY; return ok; }   // back to the real games, and time to play them
  if (o.do === 'win') { if (no !== m.a && no !== m.b) return bad('Pick one of the two clubs.'); redo(); win(m, no, 'hand', now); return ok; }
  return bad('Unknown step.');
}

// what everybody may see: no fingerprints
const LEFT = { 1: 'final', 2: 'semifinal', 4: 'quarterfinal' };
function label(s, m) {
  if (m.k === 'F') return m.r === 1 ? 'Grand final' : 'Grand final, second match'; const row = s.m.filter((x) => x.k === m.k && x.r === m.r).length, last = Math.max(...s.m.filter((x) => x.k === m.k).map((x) => x.r));
  return m.k === 'W' ? 'Winners ' + (LEFT[row] || 'round ' + m.r) : m.r === last ? 'Losers final' : 'Losers round ' + m.r;
}
export function view(Z, now) {
  const s = Z.s, L = bySign(Z.c), IN = new Set(entrants(Z.c).map(([no]) => no)), pub = ([no, c]) => ({ no, sb: c.sb, owner: c.owner, wait: IN.has(no) ? undefined : 1 });
  return { min: MIN, cap: CAP, max: MAX, next: Z.next ? { at: Z.next.at, late: Z.next.late, hand: Z.next.hand } : null, off: Z.off, list: L.map(pub), past: Z.past,
    on: s ? { n: s.n, at: s.at, champ: s.champ, clubs: Object.fromEntries(Object.entries(s.clubs).map(([no, c]) => [no, { sb: c.sb, owner: c.owner, seed: c.seed }])), m: s.m.filter((m) => !m.void).map((m) => ({ id: m.id, k: m.k, r: m.r, i: m.i, name: label(s, m), fa: m.fa || undefined, fb: m.fb || undefined, a: m.a, b: m.b, from: m.from, to: m.to, g: m.g, w: m.w, how: m.how, u: m.u })) } : null };
}
// an owner's own clubs: signed up for the next one (and whether every season), and in the bracket now
export const mine = (Z, e) => ({ list: bySign(Z.c).filter(([, c]) => c.e === e).map(([no, c]) => ({ no, sb: c.sb, owner: c.owner, auto: c.auto })), on: Object.entries((Z.s && Z.s.clubs) || {}).filter(([, c]) => c.e === e).map(([no, c]) => ({ no, sb: c.sb, owner: c.owner, auto: c.auto })) });

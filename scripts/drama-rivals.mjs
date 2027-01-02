// 🎭 Drama page + ⚔️ Rivalries (Benton, Jan 2, 2027: "Drama page explained. All time benchmark games for each scale of drama.
// Most recent dramas. Votes on all time best. Then expand that to rivalries of SmallBall. Teams face off the most. All time
// records. Extrapolate that to the hill"). Writes, for smallball.club/realstats/:
//   docs/realstats/drama.json   #/drama: benchmark games (hand-picked in drama-picks.json), newest dramas, every game you can
//                               vote for, how many games land on each level
//   docs/realstats/rivals.json  #/rivals: club pairs and owner pairs that met the most, then the same for each user
//                               league with its best games (the Hill, the Farm, SBMLB, SCL, CFB Playoff)
// From files already in the repo (Real Stats days, <season>/classics.json, cards/hill-games.json, league, scl, playoff); no SmallBall calls.
// Runs in the Player leaders robot right after classic-games.mjs. Exhibitions and games between two clubs of the same owner
// don't count. Owner names are the ones already cut by the owner-name rule. Run: node scripts/drama-rivals.mjs
// Test: node tools/drama-rivals-test.mjs
import fs from 'node:fs';
import { drama, dramaLevel, DRAMA_LEVELS } from '../docs/realstats/stats.mjs';
import { rivalCards } from './rival-cards.mjs';   // ⚔️🃏 docs/cards/rivals.json

const P = f => new URL('../' + f, import.meta.url);
const J = (f, d = null) => { try { return JSON.parse(fs.readFileSync(P(f), 'utf8')); } catch { return d; } };
export const MIN_CLUB = 5, MIN_OWNER = 8, MIN_HILL = 3, VOTE = 20, RECENT = 10;
const MAX_CLUB = 500, MAX_OWNER = 200;
const short = n => String(n || '').replace(/\s*[([~].*$/, '').trim() || String(n || '');

const owners = (J('docs/realstats/owners.json') || {}).c || {};
const okey = t => { const o = owners[t]; return o && (o.k || o.o) ? String(o.k || o.o) : ''; };   // k = a fingerprint where two owners share a name
const same = (a, b) => a === b || (okey(a) !== '' && okey(a) === okey(b));
const hill = J('docs/cards/hill-games.json', {});
const seasons = fs.readdirSync(P('docs/realstats')).filter(s => /^\d+$/.test(s)).sort();

// one running record between two sides, games fed oldest first
const pair = (a, b) => ({ a, b, n: 0, w: [0, 0], r: [0, 0], close: 0, hot: 0, hill: 0, title: 0, last: null, best: null, run: [0, 0], long: [0, 0], at0: '', cl: [{}, {}] });   // cl = the clubs each side played with, for the Rivalry cards
function add(p, g) {   // g = { id, at, s: side that won (0 or 1), r: [a's runs, b's runs], d: drama or null, hill, title }
  p.n++; p.w[g.s]++; p.r[0] += g.r[0]; p.r[1] += g.r[1]; if (!p.at0) p.at0 = g.at;
  if (Math.abs(g.r[0] - g.r[1]) <= 2) p.close++;
  if (g.d >= RECENT) p.hot++;
  if (g.hill) p.hill++; if (g.title) p.title++;
  p.last = [g.id, g.at];
  if (g.d != null && (!p.best || g.d > p.best[1])) p.best = [g.id, g.d];
  p.run = p.run[0] === g.s && p.run[1] ? [g.s, p.run[1] + 1] : [g.s, 1];
  if (p.run[1] > p.long[1]) p.long = p.run.slice();
}
export const COLS = ['a', 'b', 'games', 'aWins', 'bWins', 'aRuns', 'bRuns', 'close', 'hot', 'hill', 'titles', 'last', 'best', 'streak', 'longest', 'first'];
const row = p => [p.a, p.b, p.n, p.w[0], p.w[1], p.r[0], p.r[1], p.close, p.hot, p.hill, p.title, p.last, p.best, p.run, p.long, p.at0];
const most = (L, min, cap) => Object.values(L).filter(p => p.n >= min).sort((x, y) => y.n - x.n || y.hot - x.hot || (x.last[1] < y.last[1] ? 1 : -1)).slice(0, cap);

// 1. Every game, oldest first, with its Drama score. classics.json already holds the score with its stage (8 and up).
const games = [], names = {}, levels = Object.fromEntries(DRAMA_LEVELS.map(l => [l[0], 0])), cls = {};
for (const s of seasons) {
  for (const r of (J(`docs/realstats/${s}/classics.json`, {}).g || [])) cls[r[0]] = r;
  const dir = `docs/realstats/${s}/days`; if (!fs.existsSync(P(dir))) continue;
  for (const f of fs.readdirSync(P(dir)).filter(f => f.endsWith('.json')).sort()) for (const g of (J(`${dir}/${f}`, {}).games || [])) {
    if (g.k === 'exhibition' || !g.a || !g.h || g.a.r === g.h.r) continue;
    const d = drama(g), c = cls[g.id];
    games.push({ g, d, sc: c ? c[2] : d ? d.pts : null, s: +s });
    names[g.a.t] = short(g.a.n); names[g.h.t] = short(g.h.n);
  }
}
games.sort((x, y) => (x.g.at < y.g.at ? -1 : x.g.at > y.g.at ? 1 : x.g.id - y.g.id));

// 2. Club and owner pairs
const clubs = {}, own = {};
for (const { g, sc } of games) {
  if (sc != null) levels[dramaLevel(sc)[0]]++;
  if (same(g.a.t, g.h.t)) continue;
  const H = hill[g.id], put = (L, ka, kb, la, lb) => {
    const flip = String(ka) > String(kb), k = flip ? kb + '|' + ka : ka + '|' + kb, p = L[k] || (L[k] = flip ? pair(lb, la) : pair(la, lb));
    const r = flip ? [g.h.r, g.a.r] : [g.a.r, g.h.r]; add(p, { id: g.id, at: g.at, s: r[0] > r[1] ? 0 : 1, r, d: sc, hill: !!H, title: !!H && H.type === 'Title' });
  };
  put(clubs, g.a.t, g.h.t, g.a.t, g.h.t);
  const oa = okey(g.a.t), oh = okey(g.h.t); if (oa && oh) put(own, oa, oh, owners[g.a.t].o, owners[g.h.t].o);
}

// 3. The Hill: its own record names owners, not clubs, and goes back to before the first season in Real Stats. The same person can
// appear under two names there (rgbartley, Rgbartley, RGB), so a name is tied to the owner whose clubs it played, where we know.
const byId = Object.fromEntries(games.map(x => [x.g.id, x])), seen = {};
for (const [id, m] of Object.entries(hill)) {
  const x = byId[id]; if (!x) continue;
  const W = x.g.a.r > x.g.h.r ? x.g.a : x.g.h, L = W === x.g.a ? x.g.h : x.g.a; if (m.wr !== W.r || m.lr !== L.r) continue;
  for (const [n, t] of [[m.w, W.t], [m.l, L.t]]) { const q = owners[t]; if (!q || !q.o) continue; const k = String(n).toLowerCase(), c = seen[k] || (seen[k] = {}), ok = okey(t); (c[ok] = c[ok] || { n: 0, o: q.o }).n++; }
}
const who = n => { const k = String(n).toLowerCase(), c = Object.entries(seen[k] || {}).sort((a, b) => b[1].n - a[1].n)[0]; return c ? { k: c[0], o: c[1].o } : { k: 'hill:' + k, o: String(n) }; };
// 4. Every user league gets its own rivalries and best games (Benton, Jan 2: "Each user league could have a rivalry and best game
// sections"). A new league = one more block here that feeds its games to league().add: A and B are its sides (an owner, a city, a school).
const slug = (a, b, used) => { const c = x => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'owner'; let k = c(a) + '-vs-' + c(b), i = 2; const k0 = k; while (used[k]) k = k0 + '-' + i++; used[k] = 1; return k; };
const allNames = {};
function league(o, min) {
  const P2 = {}, G = {}, sides = {};   // sides = game id → what each club played for, for the best games
  return {
    pairs: P2,
    add(g, A, B) {   // g = { id, at, ra, rb, type, title }, A/B = { k, o, t? or c? = club }; oldest first
      if (A.k === B.k || g.ra == null || g.rb == null || g.ra === g.rb) return;
      const flip = A.k > B.k, a = flip ? B : A, b = flip ? A : B, k = a.k + '|' + b.k, p = P2[k] || (P2[k] = pair(a.o, b.o)), r = flip ? [g.rb, g.ra] : [g.ra, g.rb], s = r[0] > r[1] ? 0 : 1, sc = byId[g.id] ? byId[g.id].sc : null;
      add(p, { id: +g.id, at: g.at, s, r, d: sc, title: g.title }); (G[k] = G[k] || []).push([+g.id, g.at, s, r[0], r[1], g.type || '', sc]);
      [a, b].forEach((z, i) => { const t = z.t || z.c; if (t) p.cl[i][t] = (p.cl[i][t] || 0) + 1; });
      if (A.t && B.t) sides[g.id] = { [A.t]: A.o, [B.t]: B.o }; else sides[g.id] = {};
    },
    done() {
      const used = {}, rows = [], games = {}, src = new Map(Object.entries(P2).map(([k, p]) => [p, k]));
      for (const p of most(P2, min, 200)) { const k = slug(p.a, p.b, used); rows.push(row(p).concat(k)); games[k] = G[src.get(p)].slice(-60).reverse(); }
      const best = Object.keys(sides).map(id => byId[id]).filter(x => x && x.d && x.sc >= 5).sort((x, y) => y.sc - x.sc || x.g.id - y.g.id).slice(0, 15)   // under 5 is never shown
        .map(x => { const z = lite(x), sd = sides[x.g.id]; z.as = [sd[x.g.a.t] || '', sd[x.g.h.t] || '']; [x.g.a.t, x.g.h.t].forEach(t => { allNames[t] = names[t]; }); return z; });
      const dates = Object.values(G).flat().map(r => r[1]).sort();
      return { ...o, min, since: dates[0] || '', n: dates.length, rows, games, best };
    }
  };
}
const detail = x => { const { g, d, sc } = x, c = cls[g.id], stage = c ? c[4] : '', parts = d.parts.slice(); if (sc > d.pts) parts.push([stage || 'Big stage', sc - d.pts]);
  const side = t => [t.t, t.r, t.s10 || 0, t.ln.slice(0, 20)]; return { id: g.id, at: g.at, s: x.s, sc, inn: d.inn, stage, hill: c ? c[13] : 0, parts, a: side(g.a), h: side(g.h) }; };
const lite = x => { const z = detail(x); delete z.parts; z.tags = x.d.tags; z.a = z.a.slice(0, 3); z.h = z.h.slice(0, 3); return z; };
const leagues = [], CARDS = {};

{ // ⛰️ Hold the Hill and 🌱 the Farm Hill, owner against owner
  const H = league({ id: 'hill', icon: '⛰️', name: 'Hold the Hill', web: 'hill/', sides: 'owners' }, MIN_HILL), F = league({ id: 'farm', icon: '🌱', name: 'The Farm Hill', web: 'hill/#farm', sides: 'owners' }, MIN_HILL);
  for (const [id, m] of Object.entries(hill).sort((a, b) => (a[1].date < b[1].date ? -1 : 1))) (m.farm ? F : H).add({ id, at: m.date, ra: m.wr, rb: m.lr, type: m.type, title: m.type === 'Title' }, ...[m.w, m.l].map((n, i) => { const x = byId[id], W = x && (x.g.a.r > x.g.h.r ? [x.g.a, x.g.h] : [x.g.h, x.g.a]); return { ...who(n), c: W && W[0].r === m.wr && W[1].r === m.lr ? W[i].t : 0 }; }));
  leagues.push(H.done(), F.done()); CARDS.hill = H.pairs; CARDS.farm = F.pairs;
}
{ // ⚾ The Lockout League, city against city: only games that counted. In history.json a game is [id, time, club, club, its runs, its runs, the first club's side, flags]
  const L = league({ id: 'sbmlb', icon: '⚾', name: 'MLB Lockout League', web: 'league/', sides: 'cities' }, MIN_HILL), all = [], ser = {};
  for (const s of (J('docs/league/history.json') || {}).series || []) {
    for (const x of s.games || []) if (x && x[7] & 1) all.push([x, s]);
    if (s.status === 'final' && s.hw !== s.aw) { const k = [s.home, s.away].sort().join('|'), w = s.hw > s.aw ? s.home : s.away; (ser[k] = ser[k] || {})[w] = (ser[k][w] || 0) + 1; }
  }
  const city = (s, h, t) => ({ k: h ? s.home : s.away, o: h ? s.home : s.away, t });
  all.sort((a, b) => a[0][1] - b[0][1]).forEach(([x, s]) => L.add({ id: x[0], at: new Date(x[1]).toISOString(), ra: x[4], rb: x[5], type: 'Series' }, city(s, x[6] === 'h', x[2]), city(s, x[6] !== 'h', x[3]))); CARDS.sbmlb = L.pairs;
  const o = L.done(); o.series = Object.fromEntries(o.rows.map(r => { const z = ser[[r[0], r[1]].sort().join('|')] || {}; return [r[16], [z[r[0]] || 0, z[r[1]] || 0]]; })); leagues.push(o);
}
{ // 🎓 The College League, school against school, from its public results. SCL keeps the official record; head to head here is our own count.
  const L = league({ id: 'scl', icon: '🎓', name: 'SmallBall College League', web: 'scl/', sides: 'schools', credit: ['SmallBall College League', 'https://scl.smallball.fans/'] }, 2), D = J('docs/scl/schedule.json') || {}, S = J('docs/featured/scl-schools.json') || {}, now = Date.now();
  const G = (D.games || []).filter(g => g.a && g.h && g.a.sid && g.h.sid);
  G.filter(g => g.r && g.r.g && g.r.a != null && g.r.h != null).sort((a, b) => (a.r.t || a.o) - (b.r.t || b.o)).forEach(g => L.add({ id: g.r.g, at: new Date(g.r.t || g.o).toISOString(), ra: g.r.a, rb: g.r.h, type: g.kind }, { k: g.a.sid, o: g.a.s, t: g.a.id }, { k: g.h.sid, o: g.h.s, t: g.h.id }));
  CARDS.scl = L.pairs; const o = L.done(), seen2 = {}; o.next = [];   // rivalry games still to come (the rival list is ours: scl-schools.json)
  for (const g of G.filter(g => !g.r && g.c > now).sort((a, b) => a.o - b.o)) { if (!((S[g.a.sid] || {}).rivals || []).includes(g.h.sid) && !((S[g.h.sid] || {}).rivals || []).includes(g.a.sid)) continue; const k = [g.a.sid, g.h.sid].sort().join('|') + g.ev; if (seen2[k]) continue; seen2[k] = 1; o.next.push([g.o, g.a.s, g.h.s, g.name]); }
  o.next = o.next.slice(0, 12); leagues.push(o);
}
{ // 🏈 The CFB Playoff, school against school
  const L = league({ id: 'cfb', icon: '🏈', name: 'CFB Playoff', web: 'playoff/', sides: 'schools' }, 1), all = [];
  for (const g of (J('docs/playoff/cfb.json') || {}).games || []) for (const q of g.q || []) if (q.played && q.gid && q.ra != null && q.rb != null) all.push([q, g]);
  all.sort((a, b) => a[0].gid - b[0].gid).forEach(([q, g]) => { const x = byId[q.gid], of = z => x ? [x.g.a.t, x.g.h.t].find(t => (z.clubs || []).some(c => String(c.id) === String(t))) : 0; L.add({ id: q.gid, at: x ? x.g.at : new Date(g.air || g.kick).toISOString(), ra: q.ra, rb: q.rb, type: String(g.label || '').split(' · ')[0] }, { k: g.a.school, o: g.a.school, t: of(g.a) }, { k: g.b.school, o: g.b.school, t: of(g.b) }); });
  leagues.push(L.done()); CARDS.cfb = L.pairs;
}

// 5. The Drama page
const fair = games.filter(x => x.d && x.sc != null && !same(x.g.a.t, x.g.h.t)), top = fair.slice().sort((x, y) => y.sc - x.sc || x.g.id - y.g.id);
const picks = (J('docs/realstats/drama-picks.json') || {}).picks || {}, bench = [];
for (const [lo] of DRAMA_LEVELS) { if (!lo) continue;
  let x = byId[picks[lo]]; if (!x || !x.d || dramaLevel(x.sc)[0] !== lo) { console.log(`⚠ Level ${lo}: the hand-picked game ${picks[lo]} doesn't fit; using the first one on ${lo}.`); x = fair.find(y => y.sc === lo && y.g.gm !== false) || fair.find(y => dramaLevel(y.sc)[0] === lo); }
  if (x) bench.push({ lv: lo, ...detail(x) }); }
const vote = top.filter(x => x.sc >= VOTE).slice(0, 400), recent = fair.filter(x => x.sc >= RECENT).slice(-40).reverse();
const use = {}; const named = L => L.forEach(z => [z.a[0], z.h[0]].forEach(t => { use[t] = names[t]; }));
const D = { v: 1, since: games.length ? games[0].g.at : '', games: Object.values(levels).reduce((a, b) => a + b, 0), levels, bench, top: top[0] ? detail(top[0]) : null, recent: recent.map(lite), vote: vote.map(lite) };
named(D.bench); if (D.top) named([D.top]); named(D.recent); named(D.vote); D.n = use;

const cp = most(clubs, MIN_CLUB, MAX_CLUB), nm = { ...allNames }; cp.forEach(p => { nm[p.a] = names[p.a]; nm[p.b] = names[p.b]; });
const RC = rivalCards({ clubs, leagues: CARDS, names, games: byId });
const R = { v: 1, since: D.since, min: { clubs: MIN_CLUB, owners: MIN_OWNER }, cols: COLS, clubs: cp.map(row), owners: most(own, MIN_OWNER, MAX_OWNER).map(row), leagues, n: nm };

for (const [f, o] of [['docs/realstats/drama.json', D], ['docs/realstats/rivals.json', R], ['docs/cards/rivals.json', RC]]) {   // saved only when something changed
  const prev = J(f, {}); const { updated_at, ...rest } = prev; if (JSON.stringify(rest) === JSON.stringify(o)) continue;
  fs.writeFileSync(P(f), JSON.stringify({ ...o, updated_at: new Date().toISOString() }));
}
console.log(`🎭 Drama: ${D.games} games, ${D.vote.length} on the ballot, ${D.recent.length} newest. ⚔️ Rivalries: ${R.clubs.length} club pairs, ${R.owners.length} owner pairs, ${leagues.map(l => l.name + ' ' + l.rows.length).join(', ')}. 🃏 ${Object.keys(RC.cards).length} Rivalry cards for ${Object.keys(RC.clubs).length} clubs.`);

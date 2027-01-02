// ⚔️🃏 Rivalry cards (Benton, Jan 2, 2027: "Go for rivalry card. Make them for leagues too. Can have rivalry packs"). Called at the end of
// scripts/drama-rivals.mjs, which has every pair in hand. Writes docs/cards/rivals.json for the bot (rivalDue and rivPack in
// discord-bot/worker.js) and the card faces (docs/cards/rival-view.mjs):
//   cards  { id: { lg, a, o, w: [a's wins, o's wins], gp: games, lv, since, hot, g? } }   a and o = the two sides { n: name, t?: club for the
//          uniform, hu?: uniform code, col: [back, letters, trim], l: letters }; g = the best game: [game, day, a's runs, o's runs, Drama]
//   clubs  { club number: [[id, 0 or 1 = which side], …] }   who a rivalry belongs to: every club that played in it
// A rivalry is two sides that met often enough AND that both won at least 1 game in 10 (a wipeout isn't a rivalry). Levels: LEVELS.
// Same owner on both sides, exhibitions and games under 10 Drama never get here. Owner names are already cut by the owner-name rule.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { kit } from '../docs/cards/scl-view.mjs';
const P = f => new URL('../' + f, import.meta.url), J = f => { try { return JSON.parse(fs.readFileSync(P(f), 'utf8')); } catch { return null; } };
export const LEVELS = [10, 25, 50], MIN = { club: 5, hill: 3, farm: 3, sbmlb: 3, scl: 2, cfb: 2 }, GAME = 10;   // levels 2, 3 and 4 start at 10, 25 and 50 games
const hex = (h, s, v) => '#' + [5, 3, 1].map(q => { const k = (q + (h % 1) * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
// a club's own color: the shirt if it has one, else the cap (SmallBall's hat and uniform codes)
function clubCol(c) { if (!c) return ['#14284f', '#ffffff', '#ffffff']; const [hat, uni] = c, us = (uni >> 6 & 3) / 3, uh = (uni & 7) / 7, hs = (hat >> 4) / 15, hh = (hat & 15) / 15;
  const a = us > .3 ? hex(uh, us, .62) : hs > .2 ? hex(hh, hs, .62) : '#3d4660'; return [a, '#ffffff', hs > .2 ? hex(hh, Math.min(1, hs), .95) : '#ffffff']; }
const letters = n => { const w = String(n).replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean); return ((w.length > 1 ? w.map(x => x[0]).join('') : w[0] || '?').slice(0, 3)).toUpperCase(); };
export function cityKits() {   // the Lockout League's own colors and letters, from its page (never MLB logos)
  const s = fs.readFileSync(P('docs/league/index.html'), 'utf8'), m = /var TEAMS = (\{.*?\});/s.exec(s), out = {}; if (!m) return out;
  for (const x of m[1].matchAll(/'((?:[^'\\]|\\.)+)': \['((?:[^'\\]|\\.)+)', '([A-Z]+)', '(#\w{6})', '(#\w{6})', '(#\w{6})'\]/g)) out[x[1]] = { l: x[3], col: [x[4], x[5], x[6]] }; return out; }
// two sides in nearly the same color: the second one shows its other color, or charcoal (the men keep their uniforms)
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) > 90;
function apart(A, O) { if (far(A.col[0], O.col[0])) return; const [a, b, c] = O.col, dark = '#' + rgb(c).map(v => Math.round(v * .6).toString(16).padStart(2, '0')).join(''), k = c.toLowerCase() !== '#ffffff' && far(A.col[0], dark) ? dark : far(A.col[0], '#3a3f4d') ? '#3a3f4d' : '#8a93a8'; O.col = [k, '#ffffff', a]; }
export function rivalCards({ clubs, leagues, names, games }) {
  const C = (J('docs/cards/club-colors.json') || {}).c || {}, S = Object.values(J('docs/featured/scl-schools.json') || {}), T = cityKits(), cards = {}, own = {};
  const look = (lg, name, cl) => { const t = Object.entries(cl || {}).sort((x, y) => y[1] - x[1])[0]; let k = null;
    if (lg === 'sbmlb') k = T[name]; if (lg === 'scl' || lg === 'cfb') { const q = S.find(x => x.n === name); if (q) k = { l: q.t, col: [q.bg, q.fg, q.bd] }; }
    return k ? { n: name, l: k.l, col: k.col, hu: kit({ col: k.col }) } : { n: name, l: letters(name), col: clubCol(t && C[t[0]]), ...(t ? { t: +t[0] } : {}) }; };
  const put = (lg, key, p, na, nb) => {
    if (p.n < MIN[lg] || Math.min(...p.w) < Math.max(1, p.n * .1)) return; const id = lg + ':' + key, x = p.best && p.best[1] >= GAME && games[p.best[0]], A = look(lg, na, p.cl[0]), O = look(lg, nb, p.cl[1]); apart(A, O);
    const c = { lg, a: A, o: O, w: p.w, gp: p.n, lv: 1 + LEVELS.filter(k => p.n >= k).length, since: p.at0.slice(0, 10) }; if (p.hot) c.hot = p.hot;
    if (x) { const side = p.cl[0][x.g.a.t] ? [x.g.a, x.g.h] : p.cl[0][x.g.h.t] ? [x.g.h, x.g.a] : null; if (side) c.g = [x.g.id, x.g.at, side[0].r, side[1].r, x.sc]; }
    cards[id] = c; p.cl.forEach((m, i) => Object.keys(m).forEach(t => { const z = p.cl[1 - i][t] || 0; if (m[t] > z || (m[t] === z && !i)) (own[t] = own[t] || []).push([id, i]); }));   // a club that switched sides belongs to the one it played more for
  };
  for (const p of Object.values(clubs)) put('club', [p.a, p.b].sort((x, y) => x - y).join('-'), { ...p, cl: [{ [p.a]: 1 }, { [p.b]: 1 }] }, names[p.a], names[p.b]);
  for (const [lg, L] of Object.entries(leagues)) for (const [k, p] of Object.entries(L)) put(lg, createHash('sha256').update(lg + '|' + k).digest('hex').slice(0, 10), p, p.a, p.b);   // owners' keys can be fingerprints, so only a scrambled key is saved
  for (const L of Object.values(own)) L.sort((x, y) => cards[y[0]].gp - cards[x[0]].gp || (x[0] < y[0] ? -1 : 1));
  return { v: 1, cards, clubs: own };
}

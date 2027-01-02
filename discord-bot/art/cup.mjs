// ⚽ Keep the Cup's pictures and GIFs (Benton, Jan 1, 2027: "Lets get the pictures and gifs going"). The ladder's script
// (keep-the-cup/KeepTheCup.gs) only says what happened; what it looks like and which GIF goes along is all decided here.
// Same calm board as the Hill's pictures (draw.mjs), with a green edge, and a gold one when it is about the Cup.
// Soccer clubs only: the clubs come in with their logo already looked up under LOGO_SOC, never under a baseball club's number.
import { calmFrame, calmBox, CALM, GOLD_CUP, resultSvg, zoneSvg, zonesSvg, txt } from './draw.mjs';

const GREEN = '#3f9a63', SITE = 'https://smallball.club/assets/cup/';
// One gag for a whole charge: how it ends has to match how it began, so the charge's own number picks it. Only matches for
// the Cup get a GIF. To add one: put <name>-charge.gif, -takes.gif and -holds.gif in docs/assets/cup/, then its name here.
export const GAGS = ['penalty', 'mice', 'mob', 'bull'];
export function gifOf(a) {
  if (a.type === 'Ladder' || (a.k !== 'charge' && a.k !== 'result')) return '';
  const part = a.k === 'charge' ? 'charge' : /^(first|takes|back)$/.test(a.how) ? 'takes' : a.how === 'holds' ? 'holds' : '', n = Number(String(a.id || '').replace(/\D/g, '')) || 0;
  return part ? SITE + GAGS[n % GAGS.length] + '-' + part + '.gif?v=1' : '';
}
const many = (n, one) => n + ' ' + one + (n === 1 ? '' : 's'), win = (n) => (n > 1 ? 'must win by ' + n : 'needs any win');

// The script's words and numbers, cut to size: nothing else gets into a picture. Returns null for something we can't draw.
export function tidy(a) {
  const s = (v, n) => String(v == null ? '' : v).slice(0, n || 40), i = (v) => Math.max(0, Math.min(9999999, Math.round(Number(v)) || 0));
  const club = (c) => ({ name: s(c && c.name), club: s(c && c.club, 60), no: s(c && c.no, 12).replace(/\D/g, ''), rank: i(c && c.rank), w: i(c && c.w), d: i(c && c.d), l: i(c && c.l) });
  if (!a || typeof a !== 'object') return null;
  const o = { k: s(a.k, 8), title: s(a.title, 24) || 'Cup Holder' };
  if (/^(charge|result|live)$/.test(o.k)) Object.assign(o, { type: s(a.type, 8), id: s(a.id, 12), need: i(a.need) || 1, ch: club(a.ch), df: club(a.df) });
  if (o.k === 'live') return o;
  if (o.k === 'charge') o.replay = a.replay ? 1 : 0;
  else if (o.k === 'result') Object.assign(o, { how: s(a.how, 8), s: [i(a.s && a.s[0]), i(a.s && a.s[1])], from: [i(a.from && a.from[0]), i(a.from && a.from[1])], defs: i(a.defs), pts: i(a.pts) });
  else if (o.k === 'ladder') Object.assign(o, { top: club(a.top), defs: i(a.defs), pts: i(a.pts), to: i(a.to) || 1, n: i(a.n), rows: (Array.isArray(a.rows) ? a.rows : []).slice(0, 15).map(club) });
  else if (o.k === 'awards') Object.assign(o, { season: i(a.season), rows: (Array.isArray(a.rows) ? a.rows : []).slice(0, 8).map((r) => ({ award: s(r && r.award), value: s(r && r.value, 24), name: s(r && r.name), club: s(r && r.club, 60), no: s(r && r.no, 12).replace(/\D/g, '') })) });
  else return null;
  return o;
}
// 🪜 The whole ladder as it stands after one result (Benton, Jan 2, 2027: "pictures for the whole ladder for the discord feed
// after each charge"). `b` is the website's board, which the script saves just AFTER it posts, so it still shows the ladder from
// before the match. A result only ever moves its own two clubs and says where they ended up; everyone else keeps their order.
// Returns null if the board doesn't fit this result (too old, a club missing): no picture beats a wrong one.
export function ladderAfter(b, a) {
  if (!b || !Array.isArray(b.ladder) || !a || a.k !== 'result' || a.how === 'replay') return null;
  const all = (b.holder ? [Object.assign({}, b.holder, { rank: 0 })] : []).concat(b.ladder.map((c, i) => Object.assign({}, c, { rank: i + 1 }))), two = [a.ch, a.df];
  const fits = two.every((c, i) => { const was = all.find((x) => String(x.no) === c.no); return c.no && was && (was.rank === a.from[i] || was.rank === c.rank); });
  if (!fits) return null;
  const top = two.find((c) => c.rank === 0) || all.find((c) => c.rank === 0 && !two.some((x) => x.no === String(c.no)));
  if (!top) return null;
  const rows = all.filter((c) => c.rank > 0 && !two.some((x) => x.no === String(c.no)));
  two.filter((c) => c.rank > 0).sort((x, y) => x.rank - y.rank).forEach((c) => rows.splice(c.rank - 1, 0, c));
  const fresh = /^(first|takes|back)$/.test(a.how), h = b.holder || {}, old = Number(h.defenses) || 0, pts = Number(h.points) || 0, held = a.how === 'holds';
  return { k: 'ladder', title: a.title, top, defs: fresh ? 0 : held ? a.defs : old, pts: fresh ? 0 : pts + (held && old < a.defs ? a.pts : 0), to: a.type === 'Ladder' ? b.openTo : 1, n: rows.length, rows: rows.map((c, i) => Object.assign({}, c, { rank: i + 1 })) };   // every club; tidy() cuts it to what fits in a picture
}
export const clubsOf = (o) => (o.k === 'ladder' ? [o.top].concat(o.rows) : o.k === 'awards' ? o.rows : [o.ch, o.df]);
export const colorOf = (o) => (o.k === 'awards' || (o.type && o.type !== 'Ladder') ? 0xf2b705 : 0x3f9a63);

// `look(club)` turns one of the script's clubs into one draw.mjs can draw: { id, club, owner, look, logo }.
export function cupSvg(o, look) {
  if (o.k === 'ladder') return ladderSvg(o, look);
  if (o.k === 'awards') return awardsSvg(o);
  const cup = o.type !== 'Ladder', n = (c) => c.name, spot = (r) => (r === 0 ? 'CUP' : '#' + r), base = { gold: cup, accent: cup ? '' : GREEN, right: 'Keep the Cup' };
  if (o.k === 'live') return resultSvg(Object.assign(base, { title: { Title: 'The Cup is on the line', Revenge: 'Revenge!', Final: 'For the first Cup' }[o.type] || "It's on", chip: 'LIVE', win: -1,   // never a score
    head: o.type === 'Final' ? 'Whoever wins lifts the Cup' : n(o.ch) + ' ' + win(o.need), note: '', rows: [o.ch, o.df].map((c) => Object.assign(look(c), { rank: spot(c.rank) })) }));
  if (o.k === 'charge') return resultSvg(Object.assign(base, {
    title: { Title: 'A charge for the Cup', Revenge: 'Revenge!', Final: 'For the first Cup' }[o.type] || 'New charge', win: -1,
    head: o.type === 'Final' ? 'Whoever wins lifts the Cup' : n(o.ch) + ' ' + win(o.need),
    note: o.replay ? 'A draw means play it again' : 'A draw ' + (o.df.rank === 0 ? 'keeps the Cup where it is' : 'keeps ' + n(o.df) + ' at #' + o.df.rank),
    rows: [o.ch, o.df].map((c) => Object.assign(look(c), { rank: spot(c.rank) })) }));
  const [x, y] = o.s, flip = y > x, a = flip ? o.df : o.ch, b = flip ? o.ch : o.df, was = (c) => (c === o.ch ? o.from[0] : o.from[1]);   // the winner goes on top; a draw keeps the challenger there
  const move = (c) => { const q = was(c) - c.rank; return o.type === 'Final' || !q || !c.rank || !was(c) ? '' : (q > 0 ? 'Up ' : 'Down ') + Math.abs(q); };
  const T = { first: ['We have a ' + o.title + '!', n(a) + ' lifts the first Cup', 'The ladder is open: come and take it'],
    takes: ['The Cup changes hands!', n(o.ch) + ' takes the Cup', 'That ends a reign of ' + many(o.defs, 'defense') + ' and ' + many(o.pts, 'point')],
    back: ['Revenge!', n(o.ch) + ' takes the Cup back', 'That ends a reign of ' + many(o.defs, 'defense') + ' and ' + many(o.pts, 'point')],
    holds: ['The Cup stays!', n(o.df) + ' keeps the Cup', (x > y ? n(o.ch) + ' had to win by ' + o.need + '. ' : '') + 'Defense ' + o.defs + ', +' + o.pts + ' points'],
    replay: ['All square', 'A draw: play it again', ''], draw: ['All square', n(o.df) + ' keeps #' + o.df.rank, 'A draw keeps the club that was charged'],
    climb: ['Moving up', n(o.ch) + ' climbs to #' + o.ch.rank, ''], above: ['Final score', 'Nobody moves', n(o.ch) + ' had already moved above ' + n(o.df)],
    short: ['Not enough', n(o.df) + ' keeps #' + o.df.rank, n(o.ch) + ' had to win by ' + o.need],
    keep: ['Charge stopped', n(o.df) + ' keeps #' + o.df.rank, ''] }[o.how] || ['Final score', '', ''];
  return resultSvg(Object.assign(base, { title: T[0], head: T[1], note: T[2], win: x === y ? -1 : 0, rows: [a, b].map((c) => Object.assign(look(c), { rank: spot(c.rank), pay: move(c), score: String(c === o.ch ? x : y) })) }));
}
function ladderSvg(o, look) {
  const wl = (c) => [c.w, c.d, c.l].join('-');
  const top = { z: 'ace', title: o.title, sub: 'Keep the Cup', rows: [look(o.top)], art: GOLD_CUP(875, 205, 3.1), tags: [many(o.defs, 'defense'), many(o.pts, 'point')] };
  const rest = { z: 'cup', title: 'The ladder', sub: 'Title shots open to ' + (Math.min(o.to, o.n) > 1 ? '#1 to #' + Math.min(o.to, o.n) : '#1 only') + (o.n > o.rows.length ? ' · ' + (o.n - o.rows.length) + ' more below' : ''), accent: GREEN, rows: o.rows.map((c) => Object.assign(look(c), { rank: c.rank, wl: wl(c) })) };
  return o.rows.length ? zonesSvg([top, rest]) : zoneSvg(top);
}
function awardsSvg(o) {
  const H = 123 + o.rows.length * 104 + 22;
  const s = GOLD_CUP(72, 62, 1.25) + txt('Season ' + o.season + ' awards', { x: 122, y: 82, z: 50, min: 32, max: 640, f: 'slab', plain: 1, c: CALM.name }) + txt('Keep the Cup', { x: 1160, y: 80, z: 42, max: 360, c: CALM.word, a: 'end' })
    + o.rows.map((r, i) => { const y = 123 + i * 104, m = y + 62;
      return calmBox(33, y, 1134, 95) + txt(r.award, { x: 60, y: m, z: 42, min: 28, max: 400, c: CALM.soft }) + txt(r.name, { x: 480, y: m + 2, z: 46, min: 28, max: 400, f: 'slab', plain: 1, c: CALM.name }) + txt(r.value, { x: 1142, y: m, z: 42, min: 28, max: 240, c: CALM.word, a: 'end' }); }).join('');
  return calmFrame(H, '', s, { accent: CALM.gold });
}

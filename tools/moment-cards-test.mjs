// 👑 King of the Hill cards: scripts/king-cards.mjs on a made-up board, then the real kept file. Run: node tools/moment-cards-test.mjs
import fs from 'node:fs';
import { kings } from '../scripts/king-cards.mjs';
let bad = 0; const ok = (n, c, x) => { console.log((c ? '  ok   ' : '  FAIL ') + n + (c ? '' : ' -> ' + JSON.stringify(x))); if (!c) bad++; };
const T = (h) => new Date(Date.UTC(2027, 0, 1, h)).toISOString();
const B = { ace: { name: 'Cee', club: 'C Club', clubId: '3' }, ladder: [{ name: 'Ay', club: 'A Club', clubId: '1' }],
  reigns: [{ n: 4, name: 'Cee', club: 'C Club', start: T(9), end: '', defenses: 0 }, { n: 3, name: 'Bee', club: 'B Old Name', start: T(6), end: T(9), defenses: 2 }, { n: 2, name: 'Ay', club: 'A Club', start: T(5), end: T(6), defenses: 0 }, { n: 1, name: 'Ay', club: 'A Club', start: T(1), end: T(5), defenses: 4 }] };
const G = { 60: { date: T(6), w: 'bee', l: 'Ay', wr: 5, lr: 4, outcome: 'Takes the hill' }, 61: { date: T(6), w: 'Bee', l: 'Zed', wr: 9, lr: 1, outcome: 'Takes the hill', farm: 1 }, 90: { date: T(9), w: 'Cee', l: 'Bee', wr: 3, lr: 2, outcome: "Ace's Revenge: reclaims the hill" } };
const sides = (ids) => (ids.includes('60') ? { 60: { t: 2, n: 'B New Name' } } : {});
const L = kings(B, G, [], sides);
ok('first Ace, two takeovers, no season opening', L.length === 3 && L.map((k) => k.c).join() === '1,2,3', L);
ok('the club comes from the game', L[1].c === '2' && L[1].n === 'B Old Name' && L[1].beat === 'Ay' && L[1].sc.join() === '5,4', L[1]);
ok('a reclaimed Hill counts', L[2].g === '90' && L[2].end === '', L[2]);
const L2 = kings({ reigns: [{ n: 4, name: 'Cee', club: 'C Club', start: T(9), end: T(12), defenses: 1 }] }, G, L, () => ({}));
ok('an ended reign is updated, old ones stay after the board clears', L2.length === 3 && L2[2].end === T(12) && L2[2].d === 1 && L2[2].c === '3', L2);
const K = JSON.parse(fs.readFileSync(new URL('../docs/cards/kings.json', import.meta.url), 'utf8')).kings;
ok('kept file: every row has a club, a name and a date, no twins', K.length > 50 && K.every((k) => /^\d+$/.test(k.c) && k.n && Date.parse(k.at)) && new Set(K.map((k) => k.at)).size === K.length, K.length);
console.log(bad ? bad + ' failed' : 'All good'); process.exit(bad ? 1 : 0);

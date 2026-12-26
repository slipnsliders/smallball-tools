// 👑 King of the Hill cards (Benton, Dec 26): every time a club took the Hill, for the earned Collector Cards.
// Writes docs/cards/kings.json from the reigns on docs/hill/board.json and keeps old ones when a new Hill season clears the
// board, so never reset it. The club comes from the game itself (Real Stats day files), so a club that changed its name is
// still right. A reign that began because a new season opened isn't a takeover and is left out. No SmallBall calls.
//   { v, kings: [{ c: club ID, n: club name then, at: when, end, d: defenses, who, beat, g: game ID, sc: [won, lost] }] }, oldest first
// Run: node scripts/king-cards.mjs   (Player leaders robot, right after classic-games.mjs). Test: node tools/moment-cards-test.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { shown } from './history.mjs';

const low = (s) => String(s || '').trim().toLowerCase(), NEAR = 15 * 60e3;
// games = hill-games.json, board = board.json, old = the kings kept so far, sides(ids) → { game ID: winner's { t, n } }
export function kings(board, games, old, sides) {
  const took = Object.entries(games).filter(([, x]) => !x.farm && /(takes|reclaims) the hill/i.test(x.outcome || ''))
    .map(([g, x]) => ({ g, x, t: Date.parse(x.date) }));
  const R = (board.reigns || []).filter((r) => r && r.start && r.name).slice().sort((a, b) => a.start < b.start ? -1 : 1);
  const hit = new Map(R.map((r) => [r, took.filter((k) => low(k.x.w) === low(r.name) && Math.abs(k.t - Date.parse(r.start)) < NEAR)[0]]));
  const side = sides([...hit.values()].filter(Boolean).map((k) => k.g));
  const ids = {}, row = (x) => { if (x && x.club && x.clubId) ids[low(x.name) + '|' + low(x.club)] = String(x.clubId); };
  [board.ace, ...(board.ladder || [])].forEach(row);
  for (const [r, k] of hit) if (k && side[k.g]) ids[low(r.name) + '|' + low(r.club)] = ids[low(r.name) + '|' + low(r.club)] || String(side[k.g].t);
  const out = new Map(old.map((k) => [k.at, k]));
  R.forEach((r, i) => {
    const k = hit.get(r), first = i === 0 && r.n === 1;
    if (!k && !first && !out.has(r.start)) return;   // no game behind it: a season opening, not a takeover
    const c = (k && side[k.g] && String(side[k.g].t)) || ids[low(r.name) + '|' + low(r.club)] || (out.get(r.start) || {}).c; if (!c) return;
    const v = Object.assign({}, out.get(r.start), { c, n: r.club, at: r.start, end: r.end || '', d: r.defenses || 0, who: shown(r.name) });
    if (k) Object.assign(v, { beat: shown(k.x.l), g: k.g, sc: [k.x.wr, k.x.lr] });
    out.set(r.start, v);
  });
  return [...out.values()].sort((a, b) => a.at < b.at ? -1 : 1);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const P = (f) => new URL('../' + f, import.meta.url), J = (f, d) => { try { return JSON.parse(fs.readFileSync(P(f), 'utf8')); } catch { return d; } };
  const F = 'docs/cards/kings.json', was = fs.existsSync(P(F)) ? JSON.parse(fs.readFileSync(P(F), 'utf8')) : { kings: [] };   // a broken file stops here: it's the only record
  const sides = (ids) => { const want = new Set(ids.map(Number)), S = {};
    for (const s of fs.readdirSync(P('docs/realstats')).filter((x) => /^\d+$/.test(x))) for (const f of fs.existsSync(P(`docs/realstats/${s}/days`)) ? fs.readdirSync(P(`docs/realstats/${s}/days`)) : [])
      for (const g of J(`docs/realstats/${s}/days/${f}`, {}).games || []) if (want.has(g.id) && g.a && g.h) S[g.id] = g.a.r > g.h.r ? g.a : g.h;
    return S; };
  const L = kings(J('docs/hill/board.json', {}), J('docs/cards/hill-games.json', {}), was.kings || [], sides), txt = JSON.stringify({ v: 1, kings: L });
  if (txt !== JSON.stringify(was)) fs.writeFileSync(P(F), txt);
  console.log(`${L.length} Hill takeovers, ${new Set(L.map((k) => k.c)).size} clubs`);
}

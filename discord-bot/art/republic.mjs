// ⚽🗺 The Soccer Republic of SmallBall (Benton, Jan 2, 2027), smallball.club/republic/: owners give their soccer club a home town. Every rule
// for a claim is here, and nothing else touches the record. worker.js (republicRoute) checks who is asking, the CardStore storage runs change()
// one claim at a time, so two people can never get the same town. Benton: typed names are live right away, no approval; he can take them down.
// Record R = { v, n, c: { <soccer club number>: claim }, no: { <blocked club>: 1 } }. A claim:
//   t = town id ('0' to '31' from docs/republic/towns.json, or 'x<n>' = invented), town = the owner's own name for it ('' = its first name)
//   how = 'town' (fix holds the style, {t} = the town's name), 'own' (cname typed) or 'keep' (the club's SmallBall name); masc, owner
//   story = the club's history in the owner's own words; '' = it takes on the town's old club (if there was one)
//   e = fingerprint of the email, f = fingerprint of the SmallBall owner who started the club (docs/soccer/founders.json), sb = SmallBall name
//   made = an invented town: { n, r, x, y, a, b, badge, ad, riv, tag }, where tag is its derby with the town riv
// Test: node tools/republic-test.mjs
export const MAX = 2;
const clean = (v, n) => String(v == null ? '' : v).normalize('NFC').replace(/[<>\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n).trim();
const same = (s) => String(s || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const link = (s) => /https?:|www\.|\b[\w-]+\.(com|net|org|gg|io|co|club|link|ly|me|tv|xyz)\b/i.test(s);
export const blank = () => ({ v: 1, n: 0, c: {}, no: {} });
const first = (c, T) => (c.made ? c.made.n : (T.towns.find((t) => t.id === c.t) || {}).n || 'Town');
export const townOf = (c, T) => c.town || first(c, T);
export const clubOf = (c, T) => (c.how === 'keep' ? c.sb : c.how === 'own' ? c.cname : String(c.fix || '{t} FC').split('{t}').join(townOf(c, T))).slice(0, 48);
const regionOf = (c, T) => (c.made ? c.made.r : T.towns.find((t) => t.id === c.t).r);
const kin = (a, b) => a.e === b.e || (a.f && a.f === b.f);   // the same person: same email, or the same SmallBall owner started both clubs
const onLand = (T, x, y) => { const c = x >> 4, r = y >> 4; return c >= 0 && r >= 0 && c < 64 && r < 64 && !!((parseInt(T.land[r * 16 + (c >> 2)], 16) >> (3 - (c % 4))) & 1); };

// what everybody may see: no fingerprints
export function pub(R, T) {
  const L = Object.entries(R.c).sort((a, b) => a[1].at - b[1].at), out = [];
  for (const [no, c] of L) out.push({ no, t: c.t, town: townOf(c, T), club: clubOf(c, T), sb: c.sb, owner: c.owner, masc: c.masc || '', story: c.story || undefined, at: c.at, second: L.some(([n, o]) => n !== no && o.at < c.at && kin(o, c)) || undefined, made: c.made || undefined, how: c.how, fix: c.fix || undefined });
  return out;
}
export const mine = (R, e) => Object.keys(R.c).filter((no) => R.c[no].e === e);

// one change; answers { R, save } or { error }. o = { do, club, e, f, sb, owner, … }, T = towns.json
export function change(R, o, T, now) {
  const no = String(o.club || ''), was = R.c[no], bad = (error) => ({ error });
  if (!/^\d{3,9}$/.test(no)) return bad('Type your soccer club\'s number. It\'s on your club\'s page in SmallBall Soccer.');
  if (o.do === 'out') { if (!was || was.e !== o.e) return bad('That club isn\'t one of yours here.'); delete R.c[no]; return { R, save: true }; }
  if (o.do === 'drop') { if (!was && !o.block) return bad('That club has no town.'); delete R.c[no]; if (o.block) R.no[no] = 1; return { R, save: true }; }
  if (o.do === 'unblock') { delete R.no[no]; return { R, save: true }; }
  if (o.do === 'edit') {   // the admin fixes words; anything left empty goes back to how it was before the owner typed
    if (!was) return bad('That club has no town.');
    const c = was, nm = clean(o.town, 18), cn = clean(o.cname, 32);
    if (c.made) { if (nm.length < 3) return bad('An invented town needs a name. To take the town off the map, remove the claim.'); Object.assign(c.made, { n: nm, badge: clean(o.badge, 30) || 'Still to come', ad: clean(o.ad, 140), tag: '#' + (clean(o.tag, 24).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 20) || 'Derby') }); }
    else c.town = nm === first(c, T) ? '' : nm;
    if (cn !== clubOf(Object.assign({}, c, { town: was.town }), T)) { if (cn) { c.how = 'own'; c.cname = cn; } else { c.how = 'keep'; c.cname = ''; } }
    c.masc = clean(o.masc, 28); if (o.story != null) c.story = clean(o.story, 200); c.owner = clean(o.owner, 30) || 'Owner'; c.up = now; return { R, save: true };
  }
  if (o.do !== 'claim') return bad('Unknown step.');
  if (R.no[no]) return bad('That club can\'t claim a town. Ask Slip on Discord.');
  if (was && was.e !== o.e) return bad('That club already has a home' + (was.owner ? ', set up by ' + was.owner : '') + '. If that wasn\'t you, tell Slip on Discord.');
  const others = Object.entries(R.c).filter(([n]) => n !== no).map(([, c]) => c), c = { t: '', e: o.e, f: o.f || '', sb: clean(o.sb, 48) || 'Club ' + no, owner: clean(o.owner, 30), at: was ? was.at : now, up: now };
  const names = new Map(); T.towns.forEach((t) => names.set(same(t.n), t.id)); others.forEach((x) => names.set(same(townOf(x, T)), x.t));
  if (c.owner.length < 2) return bad('Type your name, the way other owners know you.');
  if (o.made) {
    const m = o.made, keep = was && was.made ? was.t : '', x = Math.round(Number(m.x)), y = Math.round(Number(m.y)), r = Number(m.r), tag = clean(m.tag, 24).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 20), hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
    if (!(x >= 0 && y >= 0 && x < 1024 && y < 1024)) return bad('Tap the map to choose a spot first.');
    if (!onLand(T, x, y)) return bad('That spot is in the water. Tap somewhere on land.');
    if (!Number.isInteger(r) || !T.regions[r]) return bad('Choose a region.');
    const all = T.towns.map((t) => [t.n, t.x, t.y]).concat(others.filter((q) => q.made).map((q) => [q.made.n, q.made.x, q.made.y])), on = all.find((q) => Math.hypot(q[1] - x, q[2] - y) < 19); if (on) return bad('That\'s right on top of ' + on[0] + '. Try a little further away.');
    const n = clean(m.n, 18), ad = clean(m.ad, 140), riv = String(m.riv); if (same(n).length < 3) return bad('Give the town a name of at least 3 letters.'); if (names.has(same(n))) return bad('There\'s already a ' + n + '. Try another name.');
    if (!ad) return bad('Add a line about what the town is like.'); if (tag.length < 2) return bad('Name your derby tag, such as #CoastClash.');
    if (!T.towns.some((t) => t.id === riv) && !others.some((q) => q.t === riv && q.made)) return bad('Pick a derby rival.');
    if (T.derbies.some((d) => same(d.t) === same(tag)) || others.some((q) => q.made && same(q.made.tag) === same(tag))) return bad('#' + tag + ' is taken. Try another tag.');
    if (Object.keys(R.c).length >= 400) return bad('The map is full.');
    c.made = { n, r, x, y, a: hex(m.a, '#a3142e'), b: hex(m.b, '#f2b705'), badge: clean(m.badge, 30) || 'Still to come', ad, riv, tag: '#' + tag }; c.t = keep || 'x' + (R.n = (R.n || 0) + 1); c.town = '';
  } else {
    const t = T.towns.find((q) => q.id === String(o.t)); if (!t) return bad('Pick a town on the map.');
    const got = others.find((q) => q.t === t.id); if (got) return bad(townOf(got, T) + ' was just taken by ' + clubOf(got, T) + '. Pick another town.');
    c.t = t.id; const n = clean(o.town, 18); if (o.town != null && o.town !== '' && same(n).length < 3) return bad('Give the town a name of at least 3 letters.');
    c.town = n && n !== t.n ? n : ''; if (c.town && names.has(same(n)) && names.get(same(n)) !== t.id) return bad('There\'s already a ' + n + '. Try another name.');
  }
  c.how = ['own', 'keep'].includes(o.how) ? o.how : 'town'; if (c.how === 'own') c.cname = clean(o.cname, 32); if (c.how === 'town') c.fix = clean(o.fix, 40) || '{t} FC';
  c.masc = clean(o.masc, 28); c.story = clean(o.story, 200); const club = clubOf(c, T);
  if (same(club).length < 3) return bad('Type a name for your club, or pick another style.');
  if (others.some((q) => same(clubOf(q, T)) === same(club))) return bad('There\'s already a club called ' + club + '. Try another name.');
  if ([townOf(c, T), club, c.masc, c.story, c.owner, c.made ? c.made.ad + ' ' + c.made.badge : ''].some(link)) return bad('Leave web addresses out, please.');
  const fam = others.filter((q) => kin(q, c));
  if (fam.length >= MAX) return bad('Each owner can bring ' + MAX + ' clubs, and you have ' + fam.length + ' here already. Give one up first.');
  const clash = fam.find((q) => regionOf(q, T) === regionOf(c, T)); if (clash) return bad('You already have a club in ' + T.regions[regionOf(c, T)] + '. Your second club needs a different region.');
  // a rival invented town that is gone is fine: the page just leaves the derby out
  R.c[no] = c; return { R, save: true, moved: was && was.t !== c.t ? townOf(was, T) : '' };
}

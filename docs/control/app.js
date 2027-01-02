// 🎛 The control room. Public numbers come from the site's own data files and the two relays; the to-do counts come from the bot's
// POST /control (see discord-bot/worker.js), with this browser's own token. Nothing on this page changes anything except its Done and
// Tomorrow marks: every button opens the real admin page.
// To add a tool later (tournament teams, Hill controls): one line in TOOLS. To add a to-do: one add(...) in needs().
(() => {
  'use strict';
  const BOT = 'https://smallball-bot.bamafan425.workers.dev', TV = 'https://sbsn-live.bamafan425.workers.dev', GH = 'https://api.github.com/repos/slipnsliders/smallball-tools',
    RAW = 'https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/', TOK = 'sbctl', DAY = 864e5, DON = [1798053300000, 1798218000000], CARDS_FROM = Date.parse('2026-12-23T07:00:00Z');
  const $ = (i) => document.getElementById(i), esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), num = (n) => Number(n || 0).toLocaleString('en-US'), many = (n, one, more) => n + ' ' + (n === 1 ? one : more || one + 's');
  const store = { get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } }, json(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } } };
  const fmt = (o) => { const f = new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'America/New_York' }, o)); return (t) => f.format(new Date(t)); };
  const iso = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(t)), dayN = fmt({ weekday: 'short', month: 'short', day: 'numeric' }), hm = fmt({ hour: 'numeric', minute: '2-digit' }), clock = (t) => ({ '12:00 AM': 'midnight', '12:00 PM': 'noon' })[hm(t).replace(/\s/, ' ')] || hm(t), md = (d) => dayN(d + 'T17:00:00Z').replace(/^\w+, /, '');
  const ago = (t) => { const d = Math.floor((Date.now() - t) / DAY); return !t || d < 0 ? '' : d < 1 ? 'today' : d === 1 ? '1 day' : d + ' days'; };
  const hash = (s) => { let h = 5381; for (const c of String(s)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };

  // ---- the admin pages, opened inside this one (they ask for the key once per visit to the browser) ----
  const TOOLS = [['vault/admin/', '🏦 Payout manager', 'Prize tickets and the Vault'], ['tournaments/admin/', '➕ Tournament teams', 'Add or remove a team'], ['cards/gifts/admin/', '🎁 Donated tickets', 'Draw and give'], ['cards/fixes/', '🃏 Cards admin', 'Pulled prizes, changes'], ['feedback/admin/', '📝 Feedback log', 'Reports and replies'],
    ['feedback/admin/#tidy', '🧹 Tidy Spots', 'Approve spots, copy the link'], ['lore/review/', '🧵 Timeline review'], ['history/review/', '🧬 History notes'], ['clans/admin/', '🛡 Clan HQ'], ['featured/admin/', '🌐 Featured events'], ['sbsn/viewers/', '📈 SBSN viewers'], ['club-kit/page-vote/', '🗳️ Page vote'], ['owners/admin/', '🩺 Health goals'], ['tonight/admin/', '🌙 Tonight'], ['simcup/admin/', '🤖 Weekend Sim Cup', 'Date and sign-ups'], ['soccer/slowpitch/admin/', '🐢 Slow Pitch Soccer', 'Start date, hold, decide a match'], ['republic/admin/', '🗺 Soccer Republic', 'Season start date, scores, names'], ['sky/admin/', '🌤 Diamond in the Sky']];
  const tool = (u) => TOOLS.find((t) => t[0] === u), link = (u, label, cls) => tool(u) ? `<button class="${cls}" data-tool="${esc(u)}">${esc(label)}</button>` : `<a class="${cls}" href="${esc(/^https:/.test(u) ? u : '../' + u)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  function pane() {
    const t = tool(decodeURIComponent(location.hash.replace(/^#open=/, ''))), P = $('pane'), old = P.querySelector('iframe'); if (old) old.remove();
    P.hidden = !t; document.documentElement.style.overflow = t ? 'hidden' : ''; if (!t) return;
    const f = document.createElement('iframe'); f.title = t[1]; f.src = '../' + t[0]; P.append(f); $('pt').textContent = t[1]; $('pn').href = '../' + t[0]; $('back').focus();
  }
  addEventListener('hashchange', () => { const was = !$('pane').hidden; pane(); if (was && $('pane').hidden) load(); });
  $('back').onclick = () => { location.hash = ''; };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('pane').hidden) location.hash = ''; });

  // ---- reading ----
  let D = {}, MISS = [], M = {}, last = null, ITEMS = [], busy = 0;
  const json = async (u, o) => { const r = await fetch(u, Object.assign({ cache: 'no-store', signal: AbortSignal.timeout(25000) }, o)); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const file = (p) => json(RAW + p + '?t=' + Math.floor(Date.now() / 60000));
  async function bot(o) {
    const r = await fetch(BOT + '/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ token: store.get(TOK) }, o)), signal: AbortSignal.timeout(25000) }), j = await r.json().catch(() => ({}));
    if (j.gone) { signedOut(); throw new Error('signed out'); } if (!j.ok) throw new Error(j.error || 'No answer.'); return j;
  }
  // Games a day: the archive's day files are big, so a finished day is counted once and only its three numbers are kept.
  async function games(idx) {
    const keep = store.json('sbctl-days'), today = iso(Date.now()), out = [], S = idx.seasons.slice().sort((a, b) => a.id - b.id);
    await Promise.all(Array.from({ length: 11 }, (_, i) => iso(Date.now() - (10 - i) * DAY)).map(async (d) => {
      if (!keep[d] || !keep[d].f) {
        const a = Date.parse(d + 'T05:00:00Z'), of = S.filter((s, i) => Date.parse(s.opened_at) < a + DAY && (!S[i + 1] || Date.parse(S[i + 1].opened_at) > a)), G = [].concat(...await Promise.all(of.map((s) => file(`docs/realstats/${s.n}/days/${d}.json`).then((j) => j.games || []).catch(() => []))));
        if (!G.length) return; const c = new Set(); let g = 0; G.forEach((x) => { if (x.gm) g++; c.add(x.a.t); c.add(x.h.t); });
        keep[d] = { n: G.length, g, c: c.size, f: Date.now() - a > 2 * DAY ? 1 : 0 };   // the archive can be an hour or two behind, so yesterday is counted again
      }
      out.push(Object.assign({ d }, keep[d]));
    }));
    for (const d of Object.keys(keep)) if (d < iso(Date.now() - 15 * DAY)) delete keep[d]; store.set('sbctl-days', JSON.stringify(keep));
    return { all: out.sort((a, b) => a.d < b.d ? -1 : 1), done: out.filter((x) => x.d < today) };
  }
  async function robots() {   // GitHub allows 60 looks an hour without signing in, so an answer is kept for half an hour
    const was = store.json('sbctl-bots'); if (Date.now() - was.at < 18e5) return was;
    const W = (await json(GH + '/actions/workflows?per_page=50')).workflows.filter((w) => w.state === 'active' && /^\.github\//.test(w.path));
    const runs = (await Promise.all(W.map(async (w) => { const r = (await json(GH + `/actions/workflows/${w.id}/runs?branch=main&status=completed&per_page=1`)).workflow_runs[0]; return r && { n: w.name, at: Date.parse(r.updated_at), bad: /failure|timed_out|startup_failure/.test(r.conclusion), u: r.html_url }; }))).filter(Boolean).sort((a, b) => b.at - a.at);
    const prs = (await json(GH + '/pulls?state=open&per_page=50')).map((p) => ({ n: p.number, t: p.title, u: p.html_url, at: Date.parse(p.created_at) })), v = { at: Date.now(), runs, prs }; store.set('sbctl-bots', JSON.stringify(v)); return v;
  }
  const SRC = {
    own: ['Owners', () => file('docs/owners/owners.json')], hill: ['Hold the Hill', () => file('docs/hill/board.json')], lg: ['Lockout League', () => file('docs/league/league.json')], tour: ['Tournaments', () => file('docs/tournaments/index.json')],
    cfb: ['CFB Playoff', () => file('docs/playoff/cfb.json')], vault: ['Prize Vault', () => file('docs/vault/vault.json')], log: ['Vault log', () => file('docs/vault/log.json')], twists: ['Hill twists', () => file('hold-the-hill/twists.json')],
    to: ['Vault record', () => json(BOT + '/vault')], page: ['Page vote', () => json(BOT + '/pagevote')], live: ['SBSN on air', () => json(BOT + '/live')], views: ['SBSN viewers', () => json(TV + '/views')], rips: ['Card packs', () => json(TV + '/rips?n=1')],
    ver: ['Club Kit version', () => file('downloads/version.json')], bots: ['Robots', robots], teamPage: ['', () => fetch(RAW + 'docs/tournaments/admin/index.html', { method: 'HEAD' }).then((r) => ({ on: r.ok }))],
    idx: ['Real Stats', () => file('docs/realstats/index.json')],
  };
  const ASK = { cards: 'Prize cards', paid: 'Payouts', pulls: 'Pulled prizes', changes: 'Card changes', feedback: 'Feedback', timeline: 'Timeline', history: 'Team history', clans: 'Clan HQ', featured: 'Featured events', desk: 'Email and phone alerts', watch: 'Stream alerts' };
  async function load() {
    if (busy || !store.get(TOK)) return; busy = 1; $('re').disabled = true; const N = {}, miss = [];
    const take = (k, name, p) => p.then((v) => { N[k] = v; }, () => { if (name) miss.push(name); });
    try {
      await Promise.all([bot({ do: 'marks' }).then((j) => { M = j.marks; }, () => { miss.push('Done marks'); }), ...Object.entries(SRC).map(([k, [n, f]]) => take(k, n, f())), ...Object.entries(ASK).map(([k, n]) => take('a_' + k, n, bot({ do: 'read', what: k === 'paid' ? 'vault' : k })))]);
      if (!store.get(TOK)) return;
      if (N.idx) await take('games', 'Games a day', games(N.idx));
      const T = N.tour ? N.tour.list.filter((t) => t.finished >= CARDS_FROM && t.slug) : [];   // winners need the bracket for the semifinalists
      N.won = await Promise.all(T.map((t) => file(`docs/t/${t.slug}/bracket.json`).catch(() => null).then((b) => ({ t, b: b || {} }))));
      N.at = Date.now(); D = N; MISS = miss; draw();
    } finally { busy = 0; $('re').disabled = false; }
  }

  // ---- what needs doing ----
  const PLACE = { 1: 'Champion\'s prize', 2: 'Runner-up prize', 3: 'Semifinalist prize', 4: 'Semifinalist prize' };
  const winners = ({ t, b }) => {   // the same list the payout manager builds
    const W = [], add = (x, p) => (x && x.clubs || (x ? [x] : [])).forEach((c) => { if (!W.some((w) => w.club === String(c.id))) W.push({ club: String(c.id), name: c.n, why: PLACE[p] }); });
    add(b.champ || t.champ, 1); add(b.runner || t.runner, 2); (b.out || []).forEach((o) => { if (o.place === 3 || o.place === 4) add(o, o.place); }); return W;
  };
  const trend = (a) => { const n = a.slice(-3), b = a.slice(0, -3).slice(-7), av = (x) => x.reduce((s, v) => s + v, 0) / x.length; if (n.length < 3 || b.length < 3 || !av(b)) return null; const p = Math.round((av(n) / av(b) - 1) * 100); return { v: av(n), was: av(b), p, k: p > 5 ? 'up' : p < -5 ? 'down' : 'flat' }; };
  function clubs() { const O = {}; ((D.own || {}).owners || []).forEach((o) => (o.teams || []).forEach((t) => { O[t.id] = t.n; })); return (id, n) => (n || O[id] || 'Club') + ' #' + id; }
  function league() {
    const L = D.lg; if (!L) return null; const by = {}, y = iso(Date.now() - DAY), today = iso(Date.now()), cap = Number(L.perDay) || 0; let did = 0, could = 0, idle = 0;
    L.series.forEach((s) => { const R = s.rost ? [].concat(s.rost.h || [], s.rost.a || []) : []; (s.days || []).forEach((d, i) => { const k = iso(s.start + i * DAY + 108e5), u = d.used || {}; by[k] = (by[k] || 0) + (d.n || 0); if (k === y) R.forEach((r) => { did += Math.min(cap, u[r] || 0); could += cap; if (!u[r]) idle++; }); }); });
    return { did, could, idle, open: L.series.filter((s) => s.status === 'open').length, done: Object.entries(by).filter(([k]) => k < today).sort().slice(-10) };
  }
  const GROUPS = [['bad', '🚨 Broken'], ['gift', '🎁 Give out'], ['call', '🧭 Your call'], ['mail', '📬 People waiting on you'], ['eye', '👀 Keep an eye on']];
  function needs() {
    const L = [], add = (g, id, n, t, u, b, x) => L.push(Object.assign({ g, id, n, t, u, b, d: '', due: '', sub: [], sig: '' }, x)), club = clubs(), now = Date.now(), soon = (at) => at - now < 1.5 * DAY;
    const C = D.a_cards && D.a_cards.list, P = D.a_paid, V = D.vault && D.vault.tickets, B = D.bots, tk = 'vault/admin/', old = (A) => Math.min(...A.map((x) => x.since || x.at || now));
    if (B) { const F = B.runs.filter((r) => r.bad); if (F.length) add('bad', 'robots', F.length, F.length === 1 ? F[0].n + ' robot failed' : 'Robots failed', F[0].u, 'See why', { d: 'The last run ended with an error. Tell Claude if it doesn\'t fix itself on the next run.', sub: F.map((r) => [r.n, dayN(r.at) + ', ' + clock(r.at)]), sig: F.map((r) => r.n + r.at).join() }); }
    if (D.idx && now - Date.parse(D.idx.updated_at) > 8 * 36e5) add('bad', 'stale', '⏱', 'Real Stats has stopped updating', 'https://github.com/slipnsliders/smallball-tools/actions/workflows/archive.yml', 'See runs', { d: 'Its last update was ' + dayN(D.idx.updated_at) + ', ' + clock(D.idx.updated_at) + '. The SmallBall sign-in it uses may have run out.' });
    // gifts
    if (C) {
      const S = C.filter((c) => c.s === 'send').sort((a, b) => a.since - b.since); if (S.length) add('gift', 'send', S.length, 'Prize tickets to send', tk, 'Send', { d: 'The winners have picked a club.', due: ago(old(S)), hot: now - old(S) > 2 * DAY, sub: S.map((c) => [c.what, c.gift ? 'Gifted to ' + club(c.to) : club(c.to, c.to === c.club ? c.name : '')]), sig: S.map((c) => c.slug + c.club + c.what).join() });
      if (P && D.won) { const W = []; D.won.forEach((e) => winners(e).forEach((w) => { if (!C.some((c) => c.src === 'tour' && c.slug === e.t.slug && c.club === w.club && c.why === w.why) && !P.paid.includes(['tour', e.t.slug, w.club, w.why].join('|'))) W.push([w.why + ' · ' + e.t.name, w.name, e.t.finished]); }));
        if (W.length) add('gift', 'pick', W.length, W.length === 1 ? 'Winner needs a ticket picked' : 'Winners need a ticket picked', tk, 'Pick', { d: 'Choose a Vault ticket for each, or mark it paid.', due: ago(Math.min(...W.map((w) => w[2]))), sub: W.map((w) => [w[1], w[0]]), sig: W.map((w) => w[0] + w[1]).join() }); }
      if (V && P) { const F = V.filter((t) => t.at >= DON[0] && t.at < DON[1] && !P.hold.includes(String(t.id)) && !C.some((c) => c.s !== 'kept' && c.tid === String(t.id)));
        if (F.length) add('gift', 'donated', F.length, 'Donated Christmas tickets to give', 'cards/gifts/admin/', 'Draw', { d: 'Draw the small ones among everyone who opened a pack. Give the Deluxe Trainer by hand, or hold it for a new owner.', sub: F.map((t) => [t.label, 'from ' + (t.owner || t.team)]), sig: F.map((t) => t.id).join() }); }
      const A = C.filter((c) => c.s === 'wait'); if (A.length) add('eye', 'answer', A.length, A.length === 1 ? 'Winner hasn\'t answered yet' : 'Winners haven\'t answered yet', tk, 'See', { d: 'Their prize link is out, but they haven\'t picked a club.', due: ago(Math.min(...A.map((c) => c.at))), sub: A.map((c) => [club(c.club, c.name), c.what]), sig: A.map((c) => c.slug + c.club).join() });
    }
    if (D.a_pulls && D.a_pulls.list.length) { const S = D.a_pulls.list; add('gift', 'pulls', S.length, S.length === 1 ? 'Card prize to send' : 'Card prizes to send', tk, 'Send', { d: 'Real tickets pulled from packs.', due: ago(Math.min(...S.map((r) => r.at || now))), sub: S.map((r) => [r.what, r.to ? club(r.to) : '']), sig: S.map((r) => r.what + r.at).join() }); }
    // calls
    if (D.twists && D.hill && /holiday/i.test(D.hill.seasonName || '')) { const t = iso(now + DAY); if (now + DAY < Date.parse(D.hill.seasonEnd) && !D.twists[t.slice(5)]) add('call', 'twist', '⛰️', 'Pick tomorrow\'s Hill twist', 'https://claude.ai/', 'Tell Claude', { d: 'The Holiday Ladder has nothing set for ' + dayN(t + 'T17:00:00Z') + '.', due: 'by midnight', hot: 1, sig: t }); }
    const PR = B ? B.prs.filter((p) => now - p.at > 72e5) : [];   // younger ones are usually merged within the hour, with nothing to ask
    if (PR.length) add('call', 'prs', PR.length, PR.length === 1 ? 'Build waiting for your OK' : 'Builds waiting for your OK', PR.length === 1 ? PR[0].u : 'https://github.com/slipnsliders/smallball-tools/pulls', 'Look', { due: ago(Math.min(...PR.map((p) => p.at))), sub: PR.map((p) => [p.t.replace(/\s*\(.*\)$/, ''), '#' + p.n]), sig: PR.map((p) => p.n).join() });
    [['page', 'Leagues and Games page', 'club-kit/page-vote/', (v) => 20 - v.n]].forEach(([k, name, u, short]) => { const v = D[k]; if (!v) return;
      if (v.ends < now && now - v.ends < 14 * DAY) add('call', 'vote-' + k, '🗳️', 'Settle the ' + name + ' vote', u, 'See', { d: many(v.n, 'person', 'people') + ' voted.', due: 'closed ' + md(iso(v.ends)), sig: 'x' });
      else if (v.ends > now && short(v) > 0) add('eye', 'vote-' + k, v.n, 'Votes on the ' + name + ' choice', u, 'See', { d: 'It was meant to reach 20 by ' + dayN(v.ends) + ', ' + clock(v.ends) + '.', due: 'ends ' + md(iso(v.ends)), hot: soon(v.ends), sig: iso(now) }); });
    if (D.a_changes && D.a_changes.dt) add('call', 'dtsug', D.a_changes.dt, D.a_changes.dt === 1 ? 'Owner suggested for a Deluxe Trainer' : 'Owners suggested for a Deluxe Trainer', 'cards/gifts/admin/', 'Read', { sig: D.a_changes.dt });
    // people
    const F = D.a_feedback, NAME = { bug: 'broken', idea: 'ideas', close: 'so close', old: 'liked it before', tidy: 'tidy spots' };
    if (F && F.reply) add('mail', 'reply', F.reply, F.reply === 1 ? 'Player answered you' : 'Players answered you', 'feedback/admin/', 'Reply', { hot: 1, sig: F.reply + '-' + F.all });
    if (F && F.fresh) add('mail', 'feedback', F.fresh, F.fresh === 1 ? 'New feedback report' : 'New feedback reports', 'feedback/admin/', 'Read', { d: Object.entries(F.ty).map(([k, n]) => n + ' ' + (NAME[k] || k)).join(', ') + '.', due: ago(F.since), sig: F.fresh + '-' + F.all });
    const T = D.a_timeline; if (T && T.fresh + T.down) add('mail', 'timeline', T.fresh + T.down, 'Timeline ' + (T.fresh + T.down === 1 ? 'post' : 'posts') + ' to check', 'lore/review/', 'Review', { d: T.down ? many(T.down, 'person', 'people') + ' asked for a post to come down.' : 'Players\' own SmallBall memories.', hot: !!T.down, sig: T.fresh + '-' + T.down });
    if (D.a_history && D.a_history.fresh) add('mail', 'history', D.a_history.fresh, 'Team history ' + (D.a_history.fresh === 1 ? 'note' : 'notes') + ' to check', 'history/review/', 'Review', { sig: D.a_history.fresh });
    if (D.a_changes && D.a_changes.cards) add('mail', 'cardfix', D.a_changes.cards, 'Card ' + (D.a_changes.cards === 1 ? 'change' : 'changes') + ' asked for', 'cards/fixes/', 'Open', { due: ago(D.a_changes.since), sig: D.a_changes.cards });
    if (D.a_clans && D.a_clans.apps + D.a_clans.notes) add('mail', 'clans', D.a_clans.apps + D.a_clans.notes, 'Clan HQ', 'clans/admin/', 'Open', { d: many(D.a_clans.apps, 'clan application') + ', ' + many(D.a_clans.notes, 'open note') + '.', sig: D.a_clans.apps + '-' + D.a_clans.notes });
    if (D.a_featured && D.a_featured.fresh + D.a_featured.check) add('mail', 'featured', D.a_featured.fresh + D.a_featured.check, 'Featured events to check', 'featured/admin/', 'Open', { d: many(D.a_featured.fresh, 'new listing') + ', ' + D.a_featured.check + ' with a change or a report.', sig: D.a_featured.fresh + '-' + D.a_featured.check });
    // eye: a trend counts as new again each day
    const wk = iso(now), G = D.games && trend(D.games.done.map((x) => x.n)), Lg = league();
    if (G && G.k === 'down') add('eye', 'games', '▼', 'Games are down ' + -G.p + '%', 'realstats/', 'Stats', { d: num(Math.round(G.v)) + ' a day lately, against ' + num(Math.round(G.was)) + ' before.', sig: wk });
    if (Lg && Lg.could && Lg.did / Lg.could < 0.6) add('eye', 'league', Math.round(Lg.did / Lg.could * 100) + '%', 'of Lockout League games got played', 'league/', 'League', { d: Lg.did + ' of ' + Lg.could + ' yesterday. ' + many(Lg.idle, 'club') + ' played none.', sig: wk });
    const TW = D.views; if (TW && TW.goals && TW.goals.by && now < Date.parse(TW.goals.by + 'T05:00:00Z') + DAY && now > Date.parse(TW.goals.by + 'T05:00:00Z') - 7 * DAY) add('eye', 'tvgoal', '📺', 'SBSN goals end ' + md(TW.goals.by), 'sbsn/viewers/', 'Viewers', { d: 'Best peak ' + TW.best.t.n + ' of ' + TW.goals.twPeak + ', followers ' + TW.now.fol + ' of ' + TW.goals.fol + '.', sig: TW.goals.by });
    if (D.a_watch && !D.a_watch.on) add('eye', 'watch', '🚨', 'Stream-down alerts are off', 'sbsn/viewers/', 'Turn on', { d: 'Your phone won\'t buzz if SBSN drops off Twitch.', sig: 'off' });
    if (D.log && D.to && P) { const U = D.log.log.filter((x) => { const t = D.to.to[x.id]; return x.out && !P.named.includes(String(x.id)) && !(t && (t.club || t.who)); }); if (U.length) add('eye', 'unnamed', U.length, 'Vault tickets with no name on the record', tk, 'Fill in', { d: 'They left the Vault and the public page doesn\'t say who got them. What you type there is public.', sig: U.map((x) => x.id).join() }); }
    L.forEach((x) => { x.sig = hash(x.sig || x.id); }); return L;
  }
  const hid = (x) => { const m = M[x.id]; return !!m && m.sig === x.sig && (!m.until || Date.now() < m.until); };
  function drawNeeds() {
    const on = ITEMS.filter((x) => !hid(x)), todo = on.filter((x) => x.g !== 'eye'), was = new Set([...document.querySelectorAll('#q details[open]')].map((e) => e.dataset.id));
    const row = (x) => `<div class="it"><details data-id="${x.id}"${was.has(x.id) ? ' open' : ''}><summary><span class="n">${esc(x.n)}</span><span class="t">${esc(x.t)}</span>${x.due ? `<span class="due${x.hot ? ' hot' : ''}">${esc(x.due)}</span>` : ''}</summary><div class="bd">${x.d ? `<p>${esc(x.d)}</p>` : ''}${x.sub.length ? `<ul>${x.sub.map((r) => `<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul>` : ''}<div class="bt"><button class="sm" data-done="${x.id}">✓ Done</button><button class="sm" data-later="${x.id}">Tomorrow</button></div></div></details>${link(x.u, x.b, 'sm')}</div>`;
    $('q').innerHTML = (todo.length ? '' : '<p>Nothing needs you right now.</p>') + GROUPS.map(([k, name]) => { const L = on.filter((x) => x.g === k); if (!L.length) return '';
      return k === 'eye' ? `<details class="gp" data-id="eye"${was.has('eye') ? ' open' : ''}><summary>${name} <i>${L.length}</i> ▾</summary>${L.map(row).join('')}</details>` : `<div class="gp ${k}"><h3>${name} <i>${L.length}</i></h3>${L.map(row).join('')}</div>`; }).join('');
    $('miss').hidden = !MISS.length; $('miss').textContent = MISS.length ? 'Couldn\'t read just now: ' + MISS.join(', ') + '. Anything waiting there isn\'t in this list.' : '';
    store.set('sbctl-n', String(todo.length)); if ($('need')) $('need').textContent = todo.length;
  }
  function mark(id, v) { const was = M[id]; if (v) M[id] = v; else delete M[id]; drawNeeds(); return bot({ do: 'marks', set: { [id]: v } }).catch(() => { if (was) M[id] = was; else delete M[id]; drawNeeds(); $('undo').hidden = false; $('undo').firstElementChild.textContent = 'That didn\'t save. Try again.'; $('ub').hidden = true; }); }

  // ---- numbers ----
  const W = { up: ['▲', 'up'], flat: ['►', 'flat'], down: ['▼', 'down'], ok: ['✓', 'up'], none: ['', 'mute'] }, way = (k, t) => `<span class="w ${W[k][1]}">${W[k][0]} ${esc(t)}</span>`, word = { up: 'Growing', flat: 'Steady', down: 'Slipping' };
  const sp = (a, u) => { const m = Math.max(...a.map((x) => x[1]), 1); return `<div class="sp">${a.map(([d, v]) => `<i style="height:${Math.max(4, v / m * 100)}%" data-t="${esc(md(d) + ': ' + v + (u || ''))}"></i>`).join('')}</div>`; };
  const me = (n, a, b) => `<div class="meter"><span>${esc(n)}<b>${num(a)} of ${num(b)}</b></span><u class="${a >= b ? 'ok' : ''}"><i style="width:${Math.min(100, a / b * 100)}%"></i></u></div>`, dl = (a) => `<dl>${a.filter(Boolean).map((x) => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`;
  function chart() {
    const G = D.games && D.games.all, s = $('chart'), w0 = s.clientWidth; if (!G || !G.length || !w0) return; const H = 200, b = H - 24, m = Math.max(...G.map((x) => x.n)) * 1.05, w = w0 / G.length, bw = Math.min(w - 6, 34), y = (v) => b - v / m * (b - 16), today = iso(Date.now()), hi = G.reduce((a, x) => x.n > a.n ? x : a);
    s.innerHTML = G.map((x, i) => { const l = i * w + (w - bw) / 2, t = y(x.n), c = y(x.g); return `<g data-t="${md(x.d)}: ${num(x.n)} games, ${num(x.g)} good matches${x.d === today ? ' (so far)' : ''}"><rect x="${i * w}" y="0" width="${w}" height="${H}" fill="transparent"/><path d="M${l} ${c - 2}V${Math.min(t + 4, c - 2)}q0-4 4-4h${bw - 8}q4 0 4 4V${c - 2}z" fill="var(--bar2)"/><rect x="${l}" y="${c}" width="${bw}" height="${b - c}" fill="var(--bar)"/>${x === hi || i >= G.length - 2 ? `<text class="v" x="${l + bw / 2}" y="${t - 6}" text-anchor="middle">${num(x.n)}</text>` : ''}<text x="${l + bw / 2}" y="${H - 5}" text-anchor="middle">${i ? Number(x.d.slice(8)) : md(x.d)}</text></g>`; }).join('') + `<line x1="0" x2="${w0}" y1="${b}" y2="${b}" stroke="var(--line)"/>`;
  }
  function draw() {
    const now = Date.now(), today = iso(now), G = D.games ? D.games.done : [], ser = (f) => G.map((x) => [x.d, x[f]]), hill = D.hill ? D.hill.games.days.filter((x) => x.d < today).map((x) => [x.d, x.hill + x.farm]) : [], Lg = league(), tv = D.views ? D.views.days.filter((x) => x.d < today && x.tL).slice(-10).map((x) => [x.d, x.tA]) : [];
    const R = [['Good matches', ser('g')], ['All games', ser('n')], ['Clubs that played', ser('c')], ['Hill and Farm games', hill], ['Lockout League games', Lg ? Lg.done : []], ['Average Twitch viewers', tv, 1]].map(([n, a, dec]) => ({ n, a: a.slice(-10), dec, t: trend(a.slice(-10).map((x) => x[1])) })), T = Object.fromEntries(R.map((r) => [r.n, r.t]));
    $('rows').innerHTML = R.filter((r) => r.a.length).map((r) => { const last3 = r.a.slice(-3), v = r.t ? r.t.v : last3.reduce((s, x) => s + x[1], 0) / last3.length; return `<div class="tr"><div><b>${r.n}</b><small>${r.dec ? 'while live' : 'a day'}</small></div>${sp(r.a)}<span class="v">${r.dec ? v.toFixed(1) : num(Math.round(v))}</span>${r.t ? way(r.t.k, Math.abs(r.t.p) + '%') : '<span class="w mute">new</span>'}</div>`; }).join('');
    const g = T['All games']; $('th').textContent = !g ? 'Games a day' : g.k === 'flat' ? 'Games are steady' : 'Games are ' + g.k + ' ' + Math.abs(g.p) + '%'; $('tn').textContent = g ? `${num(Math.round(g.v))} a day over the last 3 finished days, against ${num(Math.round(g.was))} before.` : '';
    chart(); ITEMS = needs(); drawNeeds();
    const c = (k) => R.filter((r) => r.t && r.t.k === k).length; $('score').hidden = false; $('score').innerHTML = `<div class="g"><span class="big" id="need">${ITEMS.filter((x) => x.g !== 'eye' && !hid(x)).length}</span> need you</div>` + [['up', 'growing'], ['flat', 'steady'], ['down', 'slipping']].map(([k, w]) => `<div class="${k}"><span class="big">${c(k)}</span> ${W[k][0]} ${w}</div>`).join('');
    $('when').textContent = 'Updated ' + dayN(now) + ', ' + clock(now) + ' Eastern';
    // Coming up
    const E = [], ev = (t, x) => { if (t > now && t < now + 15 * DAY) E.push([t, x]); };
    if (D.lg) (D.lg.next || []).forEach((t) => ev(t, 'Lockout League series opens, ' + clock(t)));
    if (D.tour) D.tour.list.forEach((t) => { if (t.status === 'signups') ev(t.signupClose, t.name + ' sign-ups close, ' + clock(t.signupClose)); });
    if (D.cfb) D.cfb.games.forEach((x) => { if (x.kick) ev(x.kick, x.label + ', ' + clock(x.kick)); });
    if (D.page) ev(D.page.ends, 'Leagues and Games vote closes, ' + clock(D.page.ends));
    if (D.hill) { const t = Date.parse(D.hill.seasonEnd), N = D.hill.nextSeason; ev(t - 6e4, (D.hill.seasonName || 'Hill season').replace(/^\W+/, '') + ' ends, ' + clock(t)); if (N && N.name) ev(Date.parse(N.start) || t + 6e4, 'Hill ' + N.name + ' opens'); }
    if (D.idx) { const s = D.idx.seasons.reduce((a, x) => x.id > a.id ? x : a), t = Date.parse(s.closes_at); ev(t, 'SmallBall ' + s.name + ' ends, ' + clock(t)); }
    if (D.views && D.views.goals.by) ev(Date.parse(D.views.goals.by + 'T17:00:00Z'), 'SBSN goals end');
    const by = {}; E.sort((a, b) => a[0] - b[0]).forEach(([t, x]) => { (by[dayN(t)] = by[dayN(t)] || []).push(x); }); $('days').innerHTML = Object.entries(by).slice(0, 8).map(([d, L]) => `<div><b>${d}</b>${L.map((x) => `<p>${esc(x)}</p>`).join('')}</div>`).join('') || '<p class="mute">Nothing on the calendar.</p>';
    // One panel per system
    const A = [], P = (name, k, tag, big, what, body, u, l) => A.push(`<article><div class="hd"><h2>${name}</h2>${way(k, tag)}</div><div class="lead"><span class="big">${esc(big)}</span><span>${esc(what)}</span></div>${body}${tool(u) ? link(u, l, 'sm') : link(u, l, '')}</article>`), tr = (t) => t ? [t.k, word[t.k]] : ['none', ''];
    if (D.own) { const h = D.own.health, ph = h.phases[h.phase] || h.phases[0]; P('SmallBall', ...tr(T['All games']), h.score, 'health score out of 100', ph.goals.map((x) => me(x.name.replace(/^[\d,]+ /, '').replace(/^./, (q) => q.toUpperCase()), x.now, x.target)).join(''), 'owners/', 'Active Owners'); }
    if (D.hill) { const h = D.hill, y = hill[hill.length - 1]; P('Hold the Hill', ...tr(T['Hill and Farm games']), y ? y[1] : 0, 'games yesterday', sp(hill, ' games') + dl([['The Ace', h.ace ? h.ace.name : 'Nobody'], h.farm && ['Farm Dog', h.farm.ace ? h.farm.ace.name : 'Nobody'], ['On the Hill / Farm', h.ladder.length + ' / ' + (h.farm ? h.farm.ladder.length : 0)], [(h.seasonName || 'Season').replace(/^\W+/, '') + ' ends', dayN(Date.parse(h.seasonEnd) - 6e4)]]), 'hill/', 'Leaderboard'); }
    if (Lg) P('Lockout League', ...tr(T['Lockout League games']), Lg.did, 'of ' + Lg.could + ' possible games yesterday', sp(Lg.done, ' games') + dl([['Series open', Lg.open], ['Reps', D.lg.reps], ['Clubs that played none', Lg.idle], (D.lg.next || []).find((t) => t > now) && ['Next series', dayN(D.lg.next.find((t) => t > now))]]), 'league/', 'League Central');
    if (D.tour) { const L = D.tour.list, on = L.filter((t) => t.status === 'live'), up = L.filter((t) => t.status === 'signups'), f = L.filter((t) => t.finished).sort((a, b) => b.finished - a.finished)[0]; P('Tournaments', 'none', on.length ? on.length + ' live now' : 'None live', up.length, 'open for sign-ups', dl(on.map((t) => [t.name, 'Live, ' + t.clubs + ' clubs']).concat(up.map((t) => [t.name, t.clubs + ' clubs'])).concat(f && f.champ ? [['Last champion', f.champ.n || 'Crowned']] : [])), 'tournaments/', 'Tournaments'); }
    if (D.cfb) { const N = D.cfb.games.filter((x) => x.kick > now).sort((a, b) => a.kick - b.kick); P('CFB Playoff', 'none', N.length ? 'Next ' + md(iso(N[0].kick)) : 'Over', N.length, N.length === 1 ? 'game left' : 'games left', dl(N.slice(0, 4).map((x) => [x.label, dayN(x.kick)])), 'playoff/', 'Bracket'); }
    if (D.views) { const v = D.views, on = D.live && D.live.live; P('SBSN', on ? 'ok' : 'none', D.live ? (on ? 'On the air' : 'Off the air') : 'Not known', v.best.t.n, 'best peak on Twitch', me('Best peak', v.best.t.n, v.goals.twPeak) + me('Followers', v.now.fol, v.goals.fol) + '<div class="mute">Average viewers a day</div>' + sp(tv, ' average viewers'), 'sbsn/viewers/', 'Viewer history'); }
    if (D.rips) { const t = D.rips.tot || {}; P('Collector Cards', 'none', '', num(t.packs), 'packs opened', dl([['People ripping', num(t.people)], ['Holos', num(t.holo)], ['Gold cards', num(t.gold)], t.one != null && ['1 of 1s', num(t.one)]]), 'rips/', 'Rip Dashboard'); }
    if (D.vault) { const V = D.vault.tickets, n = (re) => V.filter((x) => re.test(x.label)).length, q = n(/^Quick/), s = n(/^Stad|stadium/i), d = n(/Deluxe/), w = D.a_cards ? D.a_cards.list.filter((x) => x.s === 'send').length : 0; P('Prize Vault', 'none', w ? w + ' to send' : '', V.length, 'tickets inside', dl([['Quick Trains', q], ['Stadiums', s], ['Deluxe Trainers', d], ['Everything else', V.length - q - s - d]]), 'vault/admin/', 'Payout manager'); }
    if (D.own) { const h = D.own.health; P('Club Kit', 'none', D.ver ? 'v' + (D.ver.version || D.ver.kit || '') : '', h.kit30, 'owners spotted in 30 days', dl([['Played this season', h.kitOwners], ['Share of active owners', Math.round(h.kitOwners / h.owners * 100) + '%']]), 'club-kit/', 'Club Kit page'); }
    if (D.a_feedback) { const f = D.a_feedback; P('Feedback', 'none', f.reply ? f.reply + ' to answer' : '', f.fresh, 'new reports', dl([['Broken', f.ty.bug || 0], ['Ideas', f.ty.idea || 0], ['Tidy spots', f.ty.tidy || 0], ['Every report so far', f.all]]), 'feedback/admin/', 'Feedback log'); }
    if (D.bots) { const r = D.bots.runs, bad = r.filter((x) => x.bad).length; P('Robots', bad ? 'down' : 'ok', bad ? bad + ' failed' : 'All passing', r.length, 'robots checked', dl(r.slice(0, 5).map((x) => [x.n, iso(x.at) === today ? clock(x.at) : md(iso(x.at))])), 'https://github.com/slipnsliders/smallball-tools/actions', 'All robot runs'); }
    const K = D.a_desk && D.a_desk.desk;   // Tournament Central sends these with each health report, 6 AM and 6 PM Eastern
    if (K) P('Alerts and email', 'none', 'as of ' + clock(K.at), num(K.readers), 'email readers', (K.mail != null ? me('Emails this month', K.mail, 3000) : '') + dl([['Phone alerts on', num(K.push)], ['Opened the app, 7 days', num(K.app7)]]), 'alerts/', 'SB Alerts');
    else if (D.a_desk) A.push('<article><div class="hd"><h2>Alerts and email</h2><span class="w mute">Waiting</span></div><p class="mute">The first numbers arrive with the next health report, 6 AM or 6 PM Eastern.</p><a href="../alerts/" target="_blank" rel="noopener">SB Alerts</a></article>');
    $('grid').innerHTML = A.join('');
    const tp = $('tools').querySelector('[data-tool="tournaments/admin/"]'); if (tp && D.teamPage) { tp.disabled = !D.teamPage.on; tp.lastElementChild.textContent = D.teamPage.on ? 'Add or remove a team' : 'Not switched on yet'; }
  }

  // ---- buttons ----
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'), d = b ? b.dataset : {}; if (!b) return;
    if (d.tool) { location.hash = 'open=' + d.tool; return; }
    const id = d.done || d.later; if (!id) return; const x = ITEMS.find((i) => i.id === id), t = new Date(Date.now() + DAY); last = [id, M[id]];
    const until = d.later ? Date.parse(iso(t) + 'T10:00:00Z') : 0;   // Tomorrow = 5 or 6 in the morning, Eastern
    $('undo').hidden = $('ub').hidden = false; $('undo').firstElementChild.textContent = (d.done ? 'Done: ' : 'Back tomorrow: ') + x.t; mark(id, { sig: x.sig, until });
  });
  $('ub').onclick = () => { $('undo').hidden = true; if (last) mark(last[0], last[1] || null); };
  $('re').onclick = () => { store.set('sbctl-bots', ''); load(); };
  const leave = (all) => bot({ do: 'out', all }).then(signedOut, (e) => { if (store.get(TOK)) $('when').textContent = 'Could not sign out: ' + e.message; });
  $('out').onclick = () => leave(0); $('outall').onclick = () => leave(1);
  const tip = $('tip'); addEventListener('pointermove', (e) => { const g = e.target.closest && e.target.closest('[data-t]'); tip.hidden = !g; if (g) { tip.textContent = g.dataset.t; tip.style.left = Math.min(e.clientX + 14, innerWidth - 235) + 'px'; tip.style.top = e.clientY + 16 + 'px'; } });
  let ask = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; $('inst').hidden = false; }); $('inst').onclick = () => { if (ask) ask.prompt(); ask = null; $('inst').hidden = true; };

  // ---- signing in ----
  function signedOut() { store.set(TOK, ''); store.set('sbctl-n', ''); try { sessionStorage.removeItem('sbclan-admin'); } catch (e) { } D = {}; $('app').hidden = $('score').hidden = true; $('login').hidden = false; $('q').innerHTML = $('grid').innerHTML = ''; $('k').value = ''; }
  function signedIn() { $('login').hidden = true; $('app').hidden = false; pane(); load(); }
  $('login').onsubmit = async (e) => {
    e.preventDefault(); const key = $('k').value.trim(); $('err').textContent = 'Checking…';
    try {
      const r = await fetch(BOT + '/control', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'login', key }) }), j = await r.json(); if (!j.ok) throw new Error(j.error || 'No answer.');
      store.set(TOK, j.token); if (!store.get(TOK)) throw new Error('This browser isn\'t letting the page remember anything. Turn off private browsing and try again.');
      try { sessionStorage.setItem('sbclan-admin', key); } catch (x) { }   // the admin pages look here, and it's gone when the browser closes
      $('k').value = ''; $('err').textContent = ''; signedIn();
    } catch (x) { $('err').textContent = x.message; }
  };
  const btn = ([u, n, s]) => `<button class="tl" data-tool="${u}">${n}<small>${s || ''}</small></button>`;
  $('tools').innerHTML = TOOLS.slice(0, 5).map(btn).join('') + '<button class="tl" id="more" aria-expanded="false">⋯ More admin pages<small>Everything else</small></button>';
  $('more').onclick = () => { $('more').remove(); $('tools').insertAdjacentHTML('beforeend', TOOLS.slice(5).map(btn).join('')); $('tools').children[5].focus(); };
  new ResizeObserver(chart).observe($('chart'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('pane').hidden && Date.now() - (D.at || 0) > 3e5) load(); });
  if (store.get(TOK)) signedIn(); else $('login').hidden = false;
})();

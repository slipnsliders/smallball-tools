// ⚽🐢 Slow Pitch Soccer (Benton, Jan 2, 2027). The bot decides everything (/soccer-slow, rules in discord-bot/art/slowsoccer.mjs); this page draws
// it and sends sign-ups. Signing in is the SB Alerts one (sbx-alerts-me). Test: node tools/slow-soccer-page-test.mjs
(async function () {
  'use strict';
  const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const BOT = 'https://smallball-bot.bamafan425.workers.dev', SENT = window.sbxCodeSent('sim'), HOUR = 36e5;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { } } };
  const api = (path, body) => fetch(BOT + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ ok: false, error: 'That didn’t go through. Check your connection and try again.' }));
  let ME = store.get('sbx-alerts-me'), C = null, MINE = null, KNOWN = [], BELL = null, F = {}, busy = false, step = '', form = false, err = '', good = '', tab = '', RING = ''; if (ME && !(ME.e && ME.k)) ME = null;
  if (!ME && SENT.get()) step = 'code';
  const day = { weekday: 'short', month: 'short', day: 'numeric' }, at = (t, o, z) => new Date(t).toLocaleString('en-US', Object.assign({ hour: 'numeric', minute: '2-digit' }, o, z ? { timeZone: z } : {}));
  const when = (t) => { const e = at(t, day, 'America/New_York'), y = at(t, day); return e + ' Eastern' + (e === y ? '' : ' (' + y + ' your time)'); };
  const left = (t) => { const h = (t - Date.now()) / HOUR; return h <= 0 ? 'time is up' : h < 1 ? Math.ceil(h * 60) + ' min left' : Math.floor(h) + (Math.floor(h) === 1 ? ' hour left' : ' hours left'); };
  const page = (no) => 'https://play.smallball.com/soccer#/club/' + encodeURIComponent(no), link = (no, t) => `<a href="${esc(page(no))}" target="_blank" rel="noopener">${t}</a>`;
  const on = () => C && C.on, sb = (no) => (on() && C.on.clubs[no] ? C.on.clubs[no].sb : 'Club ' + no), isMe = (no) => !!MINE && [...MINE.list, ...MINE.on].some((x) => x.no === no);
  const match = (id) => C.on.m.find((m) => m.id === id), sum = (m, i) => m.g.reduce((n, g) => n + (g ? g.s[i] : 0), 0), real = (m) => m.a && m.b && m.a !== '-' && m.b !== '-', open = (m) => real(m) && !m.w;
  const waits = (f) => (f ? (f[1] === 'W' ? 'Winner' : 'Loser') + ' of ' + esc(tag(match(f[0])).replace(/^Winners /, '')) : 'To be decided');
  const tag = (m) => m.name + (C.on.m.filter((x) => x.k === m.k && x.r === m.r).length > 1 ? ', match ' + (m.i + 1) : '');
  const HOW = { away: 'Level on goals, decided by away goals', seed: 'Level, so the higher seed goes through', skip: 'The other club didn’t play its game', none: 'Nobody played, so the higher seed goes through', hand: 'Decided by the organizer' };

  function top() {
    const s = on(), n = C.next; let h;
    if (s && !s.champ) { const go = s.m.filter(open).length, in2 = Object.keys(s.clubs).length; h = `<div class="t">Bracket ${s.n} is on</div><div class="n">${in2} clubs</div><div class="c">${go === 1 ? '1 match' : go + ' matches'} open right now. Sign-ups are open for the next one.</div>`; }
    else if (n) h = `<div class="t">${C.past.length ? 'The next bracket' : 'The first bracket'} starts</div><div class="n">${esc(at(n.at, { weekday: 'long', month: 'long', day: 'numeric', hour: undefined, minute: undefined }, 'America/New_York'))}</div><div class="c">${esc(at(n.at, {}, 'America/New_York'))} Eastern${at(n.at, day) === at(n.at, day, 'America/New_York') ? '' : ' (' + esc(at(n.at, day)) + ' your time)'}. ${C.list.length ? C.list.length + (C.list.length === 1 ? ' club is' : ' clubs are') + ' in so far.' : 'Be the first club in.'}${n.late ? ` It needs ${C.min} clubs, so it moved back a day.` : ''}</div>`;
    else h = `<div class="t">Sign-ups are open</div><div class="c">${C.off ? 'The next bracket is on hold. Your sign-up is kept.' : 'The next start date shows here soon.'}</div>`;
    if (s && s.champ) h = `<div class="t">🏆 Champion of bracket ${s.n}</div><div class="n">${esc(sb(s.champ))}</div><div class="c" style="margin-bottom:12px">${esc(s.clubs[s.champ].owner)}</div>` + h; $('top').innerHTML = h;
  }
  // an owner's match that is open now: their own game first, because that's the part that loses it
  function due(no) {
    const s = on(); if (!s || s.champ || !s.clubs[no]) return ''; const L = s.m.filter((m) => m.a === no || m.b === no), m = L.find(open); if (!m) {
      if (L.filter((x) => x.w && x.w !== no).length > 1) return `<div class="row me"><div><b>${esc(sb(no))}</b><small>Out after two losses. Good run.</small></div></div>`; const w = L.find((x) => !x.w), q = w && (w.a === no ? w.fb : w.fa);
      return `<div class="row me"><div><b>${esc(sb(no))}</b><small>Still in. ${q ? 'Next up: the ' + waits(q).toLowerCase() + '. ' : ''}Your match opens here as soon as your opponent is known.</small></div></div>`; }
    const i = m.a === no ? 0 : 1, o = i ? m.a : m.b, mine = m.g[i], theirs = m.g[1 - i], sc = (g) => `<b>${g.s[i]}-${g.s[1 - i]}</b>`;
    return `<div class="now"><b>${esc(sb(no))} v ${link(o, esc(sb(o)))}</b><p class="note" style="margin:0 0 6px">${esc(tag(m))}. Play by ${esc(when(m.to))}: ${left(m.to)}.</p>
      <div class="gm"><span>Your game, you start it</span>${mine ? sc(mine) : '<span class="note">Not played yet</span>'}</div><div class="gm"><span>Their game, they start it</span>${theirs ? sc(theirs) : '<span class="note">Not played yet</span>'}</div>
      ${mine ? '<p class="note" style="margin:6px 0 0">Your part is done.' + (theirs ? '' : ' If they don’t play theirs in time, you win the match.') + '</p>' : Date.now() < m.to ? `<a class="b one-play" href="${esc(page(o))}" target="_blank" rel="noopener">▶ Start your game</a><p class="note" style="margin:4px 0 0">On their club page, press <b>Play an exhibition</b>. Played already? It shows here within about half an hour.</p>` : '<p class="note" style="margin:6px 0 0">Time is up. The result is on its way.</p>'}</div>`;
  }
  function you() {
    const note = (err ? `<p class="bad" role="alert">${esc(err)}</p>` : '') + (good ? `<p class="good" role="status">${esc(good)}</p>` : ''), dis = busy ? ' disabled' : ''; let h;
    if (!ME) h = step === 'code'
      ? `<form id="sign"><p><b>Check your email.</b> We sent a code to ${esc(SENT.get())}. The email says Keep the Cup, because it’s the same sign-in.</p><label for="code">Your code</label><input id="code" autocomplete="one-time-code" maxlength="12">${note}<p></p><button class="b one-main"${dis}>${busy ? 'Checking…' : 'Sign in'}</button><button type="button" class="ln" data-do="email">Use another email</button></form>`
      : `<form id="sign"><p><b>Sign up your club, or see your match.</b> We email you a code, so there’s no password.</p><label for="email">Your email</label><input id="email" type="email" autocomplete="email" maxlength="120">${note}<p></p><button class="b one-main"${dis}>${busy ? 'Sending…' : 'Email me a code'}</button><p class="note" style="margin:6px 0 0">It’s the same sign-in as SB Alerts. Your email never shows here.</p></form>`;
    else if (!MINE) h = note + (busy ? '<p class="note">Looking up your clubs…</p>' : `<button class="b one-main" data-do="again">Try again</button>`);
    else {
      const L = MINE.list, K = KNOWN.filter((x) => !isMe(x.no)), running = on() && !C.on.champ, full = L.length >= C.max;
      h = note + MINE.on.map((x) => due(x.no)).join('') + (L.length ? `<h3>In the next bracket</h3>` : '') + L.map((x) => `<div class="row me"><div><b>${esc(x.sb)}</b><small>${esc(x.owner)} · ${x.auto ? 'signs up every season by itself' : 'this one only'}</small></div><div class="r"><button class="ln" style="margin:0 0 0 12px" data-auto="${esc(x.no)}"${dis}>${x.auto ? 'Just this one' : 'Every season'}</button><button class="ln" style="margin:0 0 0 12px" data-out="${esc(x.no)}"${dis}>Take out</button></div></div>`).join('') + bells();
      if (!full && (form || !L.length)) h += `<form id="in"><h3>${running ? 'Sign up for the next bracket' : L.length ? 'Add your second club' : 'Sign up your club'}</h3><label for="club">Your soccer club</label><input id="club" list="clubs" autocomplete="off" maxlength="80" placeholder="Pick it, or type its number" value="${esc(K[0] ? K[0].sb + ' · ' + K[0].no : '')}"><label for="owner">Your name, as other owners know you</label><input id="owner" maxlength="30" value="${esc((L[0] || MINE.on[0] || K[0] || {}).owner || '')}"><label class="ck"><input type="checkbox" id="auto"> Sign me up every season</label>${BELL ? '<label class="ck"><input type="checkbox" id="ring" checked> 🔔 Alert me when my match opens</label>' : ''}<button class="b one-main"${dis}>${busy ? 'Signing up…' : 'Sign up'}</button></form>`;
      else if (!full) h += `<button class="ln" data-do="add">Add your second club</button>`; h += `<button class="ln" data-do="leave">Sign out</button>`;
    }
    const keep = [...$('me').querySelectorAll('input')].map((x) => [x.id, x.type === 'checkbox' ? x.checked : x.value]); $('me').innerHTML = h; $('you').removeAttribute('aria-busy');
    for (const [i, v] of keep) { const x = $(i); if (x) x.type === 'checkbox' ? (x.checked = v) : v && (x.value = v); }
  }
  const side = (m, i) => { const no = i ? m.b : m.a, n = !no ? waits(i ? m.fb : m.fa) : no === '-' ? 'Bye' : `<span class="x">${C.on.clubs[no].seed}</span> ${esc(sb(no))}`; return `<div class="s ${!no || no === '-' || (m.w && m.w !== no) ? 'x' : ''} ${m.w && m.w === no ? 'w' : ''}"><span>${n}</span><span>${real(m) && (m.g[0] || m.g[1]) ? sum(m, i) : ''}</span></div>`; };
  const card = (m) => `<div class="m ${isMe(m.a) || isMe(m.b) ? 'me' : ''}">${side(m, 0)}${side(m, 1)}${real(m) ? `<small>${m.g.some(Boolean) ? 'Games ' + m.g.filter(Boolean).map((g) => g.s.join('-')).join(', ') + '. ' : ''}${m.w ? (HOW[m.how] ? HOW[m.how] + '.' : '') : 'Play by ' + esc(at(m.to, { weekday: 'short' }, 'America/New_York')) + ' Eastern.'}</small>` : ''}</div>`;
  function bracket() {
    const s = on(); $('brk').hidden = $('live').hidden = !s; if (!s) return; const go = s.m.filter(open).sort((a, b) => a.to - b.to); $('live').hidden = !go.length || !!s.champ;
    $('lv').innerHTML = go.map((m) => `<div class="row ${isMe(m.a) || isMe(m.b) ? 'me' : ''}"><div><b>${link(m.a, esc(sb(m.a)))} v ${link(m.b, esc(sb(m.b)))}</b><small>${esc(tag(m))}${m.g[0] || m.g[1] ? ' · ' + sum(m, 0) + '-' + sum(m, 1) + ' after one game' : ''}</small></div><div class="r">${left(m.to)}</div></div>`).join('');
    const T = [['W', 'No losses'], ['L', 'One loss'], ['F', 'Grand final']]; if (!tab) tab = s.champ || s.m.some((m) => m.k === 'F' && real(m)) ? 'F' : 'W'; $('bt').textContent = 'Bracket ' + s.n; $('tabs').innerHTML = T.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('');
    const L = s.m.filter((m) => m.k === tab), R = [...new Set(L.map((m) => m.r))].sort((a, b) => a - b).map((r) => L.filter((m) => m.r === r).sort((a, b) => a.i - b.i)).map((q) => (tab === 'L' ? q.filter((m) => m.a !== '-' && m.b !== '-') : q)).filter((q) => q.length), x = $('br').scrollLeft;
    $('br').innerHTML = R.map((q) => `<div class="rd"><h3>${esc(q[0].name)}</h3><div class="ms">${q.map(card).join('')}</div></div>`).join(''); $('br').scrollLeft = x;
  }
  function rest() {
    $('lt').textContent = C.list.length ? `Signed up for the next bracket: ${C.list.length}` : 'Signed up for the next bracket';
    $('list').innerHTML = C.list.map((c, i) => `<div class="row ${isMe(c.no) ? 'me' : ''}"><div><b>${link(c.no, esc(c.sb))}</b><small>${esc(c.owner)}</small></div><div class="r">${c.wait ? 'Waiting list' : i + 1}</div></div>`).join('') || `<p class="note" style="margin:0">Nobody yet. It takes ${C.min} clubs to start.</p>`;
    $('champs').hidden = !C.past.length; $('past').innerHTML = [...C.past].reverse().map((p) => `<div class="row"><div><b>🏆 ${esc(p.sb)}</b><small>${esc(p.owner)} · beat ${esc(p.up)} in the final</small></div><div class="r">Bracket ${p.n}, ${p.size} clubs<br>${esc(new Date(p.at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }))}</div></div>`).join('');
  }
  // 🔔 alerts when a match opens, from SB Alerts (Tournament Central 4.78): one tap, and the bot says which clubs have them on already
  const bell = (no) => BELL.includes(no);
  async function ring(no) {
    const r = await api('/league/web', { city: 'alerts:', do: 'soccon', email: ME.e, k: ME.k, club: no }); if (!r.ok || !r.soc) return (r.error || 'That didn’t go through. Try again in a minute.');
    BELL = r.soc.clubs; const p = (r.push || '').includes('s'), m = r.soc.mail === 'yes'; RING = p && m ? 'by email and on your phone' : p ? 'on your phone' : 'by email'; return '';
  }
  const bells = () => { if (!BELL) return ''; const L = [...new Map([...(on() && !C.on.champ ? MINE.on : []), ...MINE.list].map((x) => [x.no, x])).values()], off = L.filter((x) => !bell(x.no)); return !L.length ? '' : off.length ? off.map((x) => `<div class="row me"><div><b>🔔 Alerts for ${esc(x.sb)}</b><small>When its match opens, when time is running out, and its results.</small></div><div class="r"><button class="ln" style="margin:0 0 0 12px" data-bell="${esc(x.no)}"${busy ? ' disabled' : ''}>Turn on</button></div></div>`).join('') : '<p class="note">🔔 Alerts are on. <a href="../../alerts/">Change them in SB Alerts</a>.</p>'; };
  const draw = () => { if (C) { top(); bracket(); rest(); } you(); };
  async function ask(body) {   // one thing at a time; true when it went through
    if (busy || !ME) return false; busy = true; err = good = ''; you(); const r = await api('/soccer-slow', Object.assign({ email: ME.e, k: ME.k }, body)); busy = false;
    if (r.ok) { C = r.cup; MINE = r.mine; if (r.known) KNOWN = r.known; if (r.bell) BELL = r.bell; draw(); return true; } if (r.signin) { ME = MINE = null; store.set('sbx-alerts-me', null); step = ''; } err = r.error || 'That didn’t go through. Try again in a minute.'; you(); return false;
  }
  async function sign() {
    const code = step === 'code', v = $(code ? 'code' : 'email').value.trim(); if (!v || busy) return; busy = true; err = ''; you();
    const r = await api('/league/web', code ? { city: 'alerts:', do: 'verify', email: SENT.get(), code: v } : { city: 'alerts:', do: 'simlogin', for: 'cup', email: v }); busy = false;
    if (!code) { if (r.ok) { SENT.set(v); step = 'code'; } else err = r.error || 'That didn’t go through. Try again in a minute.'; you(); if (r.ok) $('code').focus(); return; }
    if (!r.ok || !r.k) { if (SENT.over(r.error)) step = ''; err = r.error || 'That code didn’t work.'; return you(); }
    SENT.clear(); step = ''; ME = { e: r.email, k: r.k }; store.set('sbx-alerts-me', ME); ask({ do: 'me' });
  }
  document.addEventListener('submit', async (e) => {
    e.preventDefault(); if (e.target.id === 'sign') return sign(); if (busy) return; const t = $('club').value.trim(), no = (/(\d+)\s*$/.exec(t) || [])[1] || Object.keys(F).find((n) => F[n].n.toLowerCase() === t.toLowerCase()), owner = $('owner').value.trim(); good = '';
    if (!no) { err = 'Pick your soccer club from the list, or type its number.'; return you(); } if (owner.length < 2) { err = 'Type your name, the way other owners know you.'; return you(); }
    const wants = $('ring') && $('ring').checked; if (!(await ask({ do: 'in', club: no, owner, auto: $('auto').checked }))) return; form = false; good = 'You’re in. Good luck!'; you(); if (!wants || bell(no)) return;
    busy = true; you(); const why = await ring(no); busy = false; if (why) err = 'Your club is in, but its alerts aren’t on. ' + why; else good = 'You’re in, and we’ll tell you ' + RING + ' when your match opens. Good luck!'; you();
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; $('br').scrollLeft = 0; bracket(); } else if (d.do === 'email') { SENT.clear(); step = err = ''; you(); } else if (d.do === 'again') ask({ do: 'me' }); else if (d.do === 'add') { form = true; err = good = ''; you(); $('club').focus(); }
    else if (d.do === 'leave') { ME = MINE = null; step = err = good = ''; store.set('sbx-alerts-me', null); draw(); }
    else if (d.auto) { const x = MINE.list.find((y) => y.no === d.auto); if (await ask({ do: 'in', club: x.no, owner: x.owner, auto: !x.auto })) { good = x.auto ? 'Saved. Just this one.' : 'Saved. You’re in every season until you take it out.'; you(); } }
    else if (d.bell) { busy = true; err = good = ''; you(); const why = await ring(d.bell); busy = false; if (why) err = why; else good = 'Alerts are on. They come ' + RING + '.'; you(); }
    else if (d.out) { if (!d.sure) { d.sure = 1; b.textContent = 'Yes, take it out'; return; } if (await ask({ do: 'out', club: d.out })) { good = 'That club is out of the next bracket.'; you(); } }
  });
  const load = async () => { const r = await api('/soccer-slow'); if (r.ok) { C = r.cup; return true; } if (!C) $('top').innerHTML = `<div class="c">${esc(r.error || 'The bracket didn’t load.')} Reload the page to try again.</div>`; return false; };
  you(); if (step === 'code') SENT.show('code');
  fetch('../founders.json').then((r) => r.json()).then((x) => { F = x.clubs || {}; const dl = document.createElement('datalist'); dl.id = 'clubs'; dl.innerHTML = Object.keys(F).sort((a, b) => F[a].n.localeCompare(F[b].n)).map((n) => `<option value="${esc(F[n].n)} · ${n}">`).join(''); document.body.append(dl); }).catch(() => { });
  if (await load()) draw(); if (ME) ask({ do: 'me' });
  setInterval(async () => { if (!document.hidden && !busy && (await load()) && !busy) { top(); bracket(); rest(); if (MINE && !$('me').contains(document.activeElement)) you(); } }, 60000);
})();

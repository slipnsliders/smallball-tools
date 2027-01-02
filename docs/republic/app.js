// ⚽🗺 The Soccer Republic of SmallBall: claim a town (Benton, Jan 2, 2027). The bot decides everything (/republic, rules in
// discord-bot/art/republic.mjs); this page only draws the map and sends what was typed. Signing in is the SB Alerts one (sbx-alerts-me).
// A claim typed before signing in is kept in this browser (sbx-republic), so a phone that reloads during the email code loses nothing.
(async function () {
  'use strict';
  const $ = (i) => document.getElementById(i), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const BOT = 'https://smallball-bot.bamafan425.workers.dev', DRAFT = 'sbx-republic', SENT = window.sbxCodeSent('sim');
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { } } };
  const api = (path, body) => fetch(BOT + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ ok: false, error: 'That didn’t go through. Check your connection and try again.' }));
  const file = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const SZ = { M: 'Metro', C: 'City', T: 'Town', V: 'Village' }, SC = ['iron-coast', 'capital-basin', 'high-ridges', 'coal-timber', 'sunbelt'], SA = ['a dockside ground between the cranes', 'a floodlit ground among the towers', 'a snowy ground beside a frozen lake', 'a mining village ground with a steam train passing', 'a beach ground beside the bay'];
  const AFTER = 'FC,United,City,Town,Athletic,Rovers,Wanderers,Albion,Rangers,County,Forest,Villa,Alliance,AFC,SC'.split(',').map((w) => '{t} ' + w), BEFORE = 'Real,Sporting,Inter,Dynamo,Racing,Union,Athletic,AC,AFC,FC'.split(',').map((w) => w + ' {t}');
  const [M, LIVE, FND] = await Promise.all([file('towns.json'), api('/republic'), file('../soccer/founders.json')]);
  if (!M || !LIVE.ok) { $('panel').innerHTML = '<p class="note" style="margin:0">' + esc((LIVE && LIVE.error) || 'The map didn’t load.') + ' Reload the page to try again.</p>'; $('panel').removeAttribute('aria-busy'); return; }
  const R = M.regions, CLUBS = (FND && FND.clubs) || {};
  let ME = store.get('sbx-alerts-me'), T = [], DB = [], MINE = [], busy = false; if (ME && !(ME.e && ME.k)) ME = null;
  // S: sel = the open town, mode = claim | invent, f = what's typed, ed = the club whose claim is being changed, step = '' | email | code (signing in)
  const S = { sel: '0', mode: 'claim', f: {}, ed: '', step: '', then: null, flt: 'all', q: '', err: '', msg: '' };
  function take(clubs, mine) {
    if (mine) MINE = mine; const by = {}; clubs.forEach((c) => { by[c.t] = c; });
    const row = (t, c) => Object.assign({}, t, { was: t.n, n: c ? c.town : t.n, c: c || null, mine: !!c && MINE.includes(c.no) });
    T = M.towns.map((t) => row(t, by[t.id])).concat(clubs.filter((c) => c.made).map((c) => Object.assign(row({ id: c.t, n: c.made.n, z: '', ...c.made }, c), { made: true })));
    DB = M.derbies.concat(clubs.filter((c) => c.made).map((c) => ({ t: c.made.tag, a: c.t, b: c.made.riv }))).filter((d) => tn(d.a) && tn(d.b)); if (!tn(S.sel)) S.sel = '0';
  }
  const tn = (i) => T.find((x) => x.id === String(i)), ours = () => T.filter((x) => x.mine);
  const pos = (x) => `left:${x.x / 10.24}%;top:${x.y / 10.24}%`, land = (x, y) => { const c = x >> 4, r = y >> 4; return c >= 0 && r >= 0 && c < 64 && r < 64 && !!((parseInt(M.land[r * 16 + (c >> 2)], 16) >> (3 - (c % 4))) & 1); };
  const near = (x, y) => T.filter((t) => !(S.ed && t.c && t.c.no === S.ed)).map((t) => [Math.hypot(t.x - x, t.y - y), t]).sort((a, b) => a[0] - b[0]);
  const crest = (a, b, l) => `<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M3 3h34v20c0 11-8 17-17 21C11 40 3 34 3 23z" fill="${esc(a)}"/><path d="M20 3h17v20c0 11-8 17-17 21z" fill="${esc(b)}"/><path d="M3 3h34v20c0 11-8 17-17 21C11 40 3 34 3 23z" fill="none" stroke="#f4ebd9" stroke-width="2.5"/><circle cx="20" cy="20" r="10" fill="#f4ebd9"/><text x="20" y="25.500" text-anchor="middle" font-family="Alfa Slab One,Rockwell,serif" font-size="15" fill="#14203a">${esc((l || '?')[0].toUpperCase())}</text></svg>`;
  const scene = (r) => `<img class="scene" src="img/scene-${SC[r]}.webp" width="800" height="375" alt="${esc(R[r])}: ${SA[r]}">`;
  const ders = (x) => DB.filter((d) => d.a === x.id || d.b === x.id).map((d) => `${esc(d.t)} v ${esc(tn(d.a === x.id ? d.b : d.a).n)}`).join('<br>');
  const opt = (v, l, c) => `<option value="${esc(v)}"${String(v) === String(c) ? ' selected' : ''}>${esc(l)}</option>`, put = (p, t) => p.split('{t}').join(t), tidy = (v) => (v || '').trim().replace(/\s+/g, ' ');
  // the club box takes a number or a name from the list ("Pinewall United · 7165")
  const no = () => { const v = tidy(S.f.club), d = v.match(/(\d{3,9})\s*$/); if (d) return d[1]; const k = Object.keys(CLUBS).filter((n) => CLUBS[n].n.toLowerCase() === v.toLowerCase()); return v && k.length === 1 ? k[0] : ''; };
  const sb = () => { const c = CLUBS[no()]; return c ? c.n : 'its SmallBall name'; };
  const town = () => (S.mode === 'invent' ? tidy(S.f.name) || 'Your town' : (S.f.own && tidy(S.f.name)) || tn(S.sel).was);
  const cname = () => { const f = S.f; return f.cm === 'keep' ? (CLUBS[no()] || {}).n || '' : f.cm === 'own' ? tidy(f.cname) : put(f.fix || '{t} FC', town()); };
  const fixes = () => { const t = town(), c = S.f.fix || '{t} FC', o = (l) => l.map((p) => opt(p, put(p, t), c)).join(''), old = S.mode === 'claim' && tn(S.sel).old; return `${old ? `<optgroup label="Bring back the old club">${opt(old, old, c)}</optgroup>` : ''}<optgroup label="After the town">${o(AFTER)}${opt('{t}', t + ' (just the town)', c)}</optgroup><optgroup label="Before the town">${o(BEFORE)}</optgroup>`; };
  const prev = () => { const m = tidy(S.f.masc); return `<b>${esc(cname() || 'Your club')}</b><span>${m ? 'Mascot: ' + esc(m) + '. ' : ''}Plays in ${esc(town())}.</span>`; };
  const goTxt = () => (busy ? 'Sending…' : S.ed ? 'Save changes' : S.mode === 'invent' ? 'Put it on the map' : `Claim ${esc(town())}`);
  const pick = (k, v, l, on) => `<button type="button" data-${k}="${v}" aria-pressed="${!!on}">${l}</button>`;
  const moves = () => { const x = !S.ed && no() && ours().find((t) => t.c.no === no()); return x ? `This club lives in ${esc(x.n)} now. Claiming here moves it.` : ''; };
  const whoBox = () => `${S.ed ? '' : `<label for="club" style="margin-top:0">Your soccer club<input id="club" list="clubs" autocomplete="off" maxlength="60" placeholder="Type its name or number" value="${esc(S.f.club)}"><small id="mv">${moves() || 'Pick it from the list, or type the number from its page in SmallBall Soccer.'}</small></label>`}<label for="owner"${S.ed ? ' style="margin-top:0"' : ''}>Your name<input id="owner" autocomplete="nickname" maxlength="30" placeholder="The way other owners know you" value="${esc(S.f.owner)}"></label>`;
  const clubBox = () => { const f = S.f, m = f.cm || 'town'; return `<fieldset><legend>Name the club</legend><div class="pick">${pick('cm', 'town', 'After the town', m === 'town')}${pick('cm', 'own', 'Its own name', m === 'own')}${pick('cm', 'keep', 'Keep <span id="kn">' + esc(sb()) + '</span>', m === 'keep')}</div>${m === 'town' ? `<label for="fix">Pick a style<select id="fix">${fixes()}</select></label>` : m === 'own' ? `<label for="cname">Your club’s name<input id="cname" maxlength="32" autocomplete="off" placeholder="Type any name" value="${esc(f.cname)}"><small>It doesn’t need to have the town in it.</small></label>` : ''}</fieldset><fieldset><legend>Name the mascot</legend><label for="masc" style="margin:0"><input id="masc" aria-label="Mascot" maxlength="28" autocomplete="off" placeholder="The Herons, or Gus the Goat" value="${esc(f.masc)}"><small>Leave it empty if you’d like to decide later.</small></label></fieldset><div class="prev" id="prev" aria-live="polite">${prev()}</div>`; };
  const townBox = (x) => `<fieldset><legend>Name the town</legend><div class="pick">${pick('own', 0, 'Keep ' + esc(x.was), !S.f.own)}${pick('own', 1, 'Choose my own name', S.f.own)}</div>${S.f.own ? `<label for="name">Your town’s new name<input id="name" maxlength="18" autocomplete="off" placeholder="Type any name" value="${esc(S.f.name)}"><small>The town keeps its spot, history and derbies.</small></label>` : ''}</fieldset>`;
  const sendRow = () => `<button class="go" id="send"${busy ? ' disabled' : ''}>${goTxt()}</button>${S.ed ? '<button type="button" class="lnk" data-do="stop" style="margin-top:10px">Cancel</button>' : ''}`;
  // signing in, right where the claim was being typed
  const signBox = () => S.step === 'code'
    ? `<form id="sign" class="namer"><h3>Check your email</h3><p class="note">We sent a code to ${esc(SENT.get())}. The email says Keep the Cup, because it’s the same sign-in.</p><label for="code">Your code<input id="code" autocomplete="one-time-code" maxlength="12"></label><button class="go"${busy ? ' disabled' : ''}>${busy ? 'Checking…' : S.then ? 'Sign in and claim' : 'Sign in'}</button><button type="button" class="lnk" data-do="email" style="margin-top:10px">Use another email</button></form>`
    : `<form id="sign" class="namer"><h3>${S.then ? 'One last step' : 'Sign in'}</h3><p class="note">We email you a code. It’s the same sign-in as SB Alerts, and your email never shows on the map.</p><label for="email">Your email<input id="email" type="email" autocomplete="email" maxlength="120"></label><button class="go"${busy ? ' disabled' : ''}>${busy ? 'Sending…' : 'Email me a code'}</button><button type="button" class="lnk" data-do="back" style="margin-top:10px">${S.then ? 'Back to my names' : 'Cancel'}</button></form>`;
  const line = () => (S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '');
  function panel() {
    const f = S.f, x = tn(S.sel), inv = S.mode === 'invent', form = !x.c || S.ed, nm = form && f.own && tidy(f.name) ? tidy(f.name) : form ? x.was : x.n; let h = `<div class="tabs"><button data-m="claim" aria-pressed="${!inv}">Claim a town</button><button data-m="invent" aria-pressed="${inv}">Invent a town</button></div>`;
    if (S.step) h = signBox();
    else if (!inv) {
      h += `${scene(x.r)}<div class="top"><span id="cr">${crest(x.a, x.b, nm)}</span><div><h2 id="big">${esc(nm)}</h2><small>${esc(R[x.r])}${SZ[x.z] ? ' · ' + SZ[x.z] : ''}${!form && x.was !== x.n ? ' · once called ' + esc(x.was) : ''}</small></div></div><p class="ad">${esc(x.ad)}</p>`;
      if (form) h += `<form id="form" class="namer">${whoBox()}${townBox(x)}${clubBox()}${sendRow()}</form>`;
      else h += `<p class="ok" style="margin-bottom:12px">Home of <a href="https://play.smallball.com/soccer#/club/${esc(x.c.no)}" target="_blank" rel="noopener">${esc(x.c.club)}</a> (${x.mine ? 'yours' : esc(x.c.owner)}).</p>${x.mine ? `<div class="act" style="margin-bottom:14px"><button data-edit="${esc(x.c.no)}">Change the names</button><button data-drop="${esc(x.c.no)}">Give it up</button></div>` : ''}`;
      h += `${x.img ? `<div class="keep"><img src="img/keepsakes-${x.img}.webp" alt=""><div><b>${esc(x.old)}, ${x.titles} old title${x.titles > 1 ? 's' : ''}</b><p>${esc(x.say)} Whoever moves in inherits it.</p></div></div>` : ''}<dl>${x.c && !S.ed && x.c.masc ? `<dt>Mascot</dt><dd>${esc(x.c.masc)}</dd>` : ''}<dt>Badge</dt><dd>${esc(x.badge[0].toUpperCase() + x.badge.slice(1))}</dd>${ders(x) ? `<dt>Derby</dt><dd>${ders(x)}</dd>` : ''}</dl>`;
    } else {
      h += `<div class="top">${crest(f.a || '#a3142e', f.b || '#f2b705', f.name)}<div><h2>${esc(f.name || 'Your new town')}</h2><small>${f.x != null ? esc(R[f.r] || 'Choose a region') : 'Tap the map where you want it'}</small></div></div>
  <form id="form" class="namer">${whoBox()}<label for="name">Town name<input id="name" maxlength="18" autocomplete="off" value="${esc(f.name)}"></label>
  <label for="r">Region<small>Filled in from your spot. Change it if you’re on a border.</small><select id="r"><option value="">Tap the map first</option>${R.map((n, i) => opt(i, n, f.x != null ? f.r : null)).join('')}</select></label>
  <div class="two"><label for="a">First color<input id="a" type="color" value="${esc(f.a || '#a3142e')}"></label><label for="b">Second color<input id="b" type="color" value="${esc(f.b || '#f2b705')}"></label></div>
  <label for="badge">Badge<input id="badge" maxlength="30" placeholder="A lighthouse, a goat, a teapot" value="${esc(f.badge)}"></label>
  <label for="ad">What’s this town like?<textarea id="ad" maxlength="140">${esc(f.ad)}</textarea></label>
  <div class="two"><label for="riv">Derby rival<select id="riv">${T.filter((t) => !(S.ed && t.c && t.c.no === S.ed)).sort((a, b) => a.n.localeCompare(b.n)).map((t) => opt(t.id, t.n, f.riv)).join('')}</select></label><label for="tag">Derby tag<input id="tag" maxlength="20" placeholder="#CoastClash" value="${esc(f.tag)}"></label></div>
  ${clubBox()}${sendRow()}</form>`;
    }
    $('panel').innerHTML = (S.msg ? `<p class="ok" role="status" style="margin:0 0 12px">${esc(S.msg)}</p>` : '') + h + line(); $('panel').removeAttribute('aria-busy');
  }
  function pins() {
    const f = S.f, inv = S.mode === 'invent'; $('map').classList.toggle('place', inv);
    $('pins').innerHTML = T.filter((x) => !(inv && S.ed && x.c && x.c.no === S.ed)).map((x) => { const on = !inv && x.id === S.sel; return `<button class="pin ${x.mine ? 'mine' : x.c ? 'taken' : ''}${on ? ' sel' : ''}" style="${pos(x)}" data-t="${esc(x.id)}" aria-label="${esc(x.n)}, ${x.c ? 'home of ' + esc(x.c.club) : 'open'}"><i>${esc(on && (!x.c || S.ed) && f.own && tidy(f.name) ? tidy(f.name) : x.n)}</i></button>`; }).join('') + (inv && f.x != null ? `<span class="pin new sel" style="${pos(f)}"><i>${esc(f.name || 'Your town')}</i></span>` : '');
  }
  function rest() {
    const n = T.filter((x) => x.c).length, q = S.q.toLowerCase(); $('spots').textContent = n ? `${n} ${n === 1 ? 'club has' : 'clubs have'} a home so far.` : 'Be the first.';
    document.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === S.flt));
    $('list').innerHTML = R.map((r, i) => { const l = T.filter((x) => x.r === i && (S.flt === 'all' || (S.flt === 'open') === !x.c) && [x.n, x.was].concat(x.c ? [x.c.club, x.c.owner, x.c.masc, x.c.sb, x.c.no] : []).join(' ').toLowerCase().includes(q)); return l.length ? `<div><h3>${esc(r)}</h3>${l.map((x) => `<button class="town" data-t="${esc(x.id)}" data-go="1">${crest(x.a, x.b, x.n)}${esc(x.n)}<span>${x.c ? esc(x.c.club) : 'Open'}</span></button>`).join('')}</div>` : ''; }).join('') || '<p class="note">No town matches that.</p>';
    const m = ours(); $('mine').innerHTML = (m.map((x) => `<div class="item">${crest(x.a, x.b, x.n)}<div><b>${esc(x.c.club)}</b><p>${esc(x.n)}, ${esc(R[x.r])}.${x.c.masc ? ' Mascot: ' + esc(x.c.masc) + '.' : ''}${x.c.sb !== x.c.club ? ' On SmallBall it’s ' + esc(x.c.sb) + '.' : ''}${x.c.second ? ' As your second club, it plays Season 1 if a spot is left.' : ''}</p></div><div class="act"><button data-edit="${esc(x.c.no)}">Change</button><button data-drop="${esc(x.c.no)}">Give up</button></div></div>`).join('') || `<p>${ME ? 'No home yet. Pick a town on the map.' : 'Claimed a town already? Sign in to change it.'}</p>`) + (m.length === 1 ? '<p class="note">You can bring one more club, in a different region.</p>' : '') + `<p class="note">${ME ? 'Signed in as ' + esc(ME.e) + '. <button class="lnk" data-do="leave">Sign out</button>' : '<button class="lnk" data-do="sign">Sign in</button>'}</p>`;
  }
  const draw = () => { panel(); pins(); rest(); }, show = () => { if (innerWidth <= 860) $('panel').scrollIntoView({ block: 'start' }); };
  const keep = () => ({ owner: S.f.owner, club: S.f.club }), fresh = (m) => { S.f = keep(); S.ed = ''; S.step = ''; S.then = null; S.err = S.msg = ''; if (m) S.mode = m; };
  const bad = (m) => { S.err = m; S.msg = ''; panel(); const e = $('panel').querySelector('.err'); if (e) e.scrollIntoView({ block: 'nearest' }); };
  function edit(n) {
    const x = T.find((t) => t.c && t.c.no === n); if (!x) return; fresh(x.made ? 'invent' : 'claim'); S.sel = x.id; S.ed = n;
    S.f = { club: n, owner: x.c.owner, own: x.n !== x.was ? 1 : 0, name: x.made || x.n !== x.was ? x.n : '', cm: x.c.how, fix: x.c.fix, cname: x.c.how === 'own' ? x.c.club : '', masc: x.c.masc };
    if (x.made) ['x', 'y', 'r', 'a', 'b', 'badge', 'ad', 'riv', 'tag'].forEach((k) => { S.f[k] = x.c.made[k]; }); draw(); show();
  }
  async function ask(body) {   // one thing at a time; answers true when it went through
    if (busy) return false; busy = true; S.err = ''; panel(); const r = await api('/republic', Object.assign({ email: ME.e, k: ME.k }, body)); busy = false;
    if (r.ok) { take(r.clubs, r.mine); return true; }
    if (r.signin) { ME = null; store.set('sbx-alerts-me', null); MINE = []; S.step = 'email'; S.then = body.do === 'me' ? null : body; rest(); panel(); return false; }
    bad(r.error || 'That didn’t go through. Try again in a minute.'); api('/republic').then((l) => { if (l.ok) { take(l.clubs); pins(); rest(); } }); return false;
  }
  async function claim(body) {
    store.set(DRAFT, { b: body, s: { mode: S.mode, sel: S.sel, ed: S.ed, f: S.f }, at: Date.now() });
    if (!ME) { S.then = body; S.step = 'email'; S.err = S.msg = ''; panel(); show(); return; }
    const was = S.ed; if (!(await ask(body))) return; store.set(DRAFT, null);
    const x = T.find((t) => t.c && t.c.no === body.club); fresh('claim'); S.f.club = ''; if (x) { S.sel = x.id; S.msg = was ? 'Saved. It’s on the map now.' : `${x.n} is yours. Welcome home, ${x.c.club}.`; } draw(); show();
  }
  function submit() {
    const f = S.f, inv = S.mode === 'invent', c = S.ed || no(), nm = tidy(f.name), body = { do: 'claim', club: c, owner: tidy(f.owner), how: f.cm || 'town', fix: f.fix || '{t} FC', cname: tidy(f.cname), masc: tidy(f.masc) };
    if (inv && f.x == null) return bad('Tap the map to choose a spot first.');
    if (!c) return bad('Pick your soccer club from the list, or type its number.');
    if (FND && !CLUBS[c]) return bad('We don’t know a soccer club with that number yet. A brand-new club takes about 5 minutes to show up here. Reload the page then.');
    if (body.owner.length < 2) return bad('Type your name, the way other owners know you.');
    if (inv || f.own) { if (nm.length < 3) return bad(inv ? 'Give the town a name of at least 3 letters.' : 'Type a name for your town, or keep the one it has.'); }
    if (body.how === 'own' && body.cname.length < 3) return bad('Type a name for your club, or pick another style.');
    if (inv) { if (f.r == null) return bad('Choose a region.'); if (!tidy(f.ad)) return bad('Add a line about what the town is like.'); if (!/[\p{L}\p{N}]{2}/u.test(f.tag || '')) return bad('Name your derby tag, such as #CoastClash.'); body.made = { n: nm, r: f.r, x: f.x, y: f.y, a: f.a || '#a3142e', b: f.b || '#f2b705', badge: tidy(f.badge), ad: tidy(f.ad), riv: f.riv, tag: f.tag }; }
    else { body.t = S.sel; body.town = f.own ? nm : ''; }
    claim(body);
  }
  async function sign() {
    if (busy) return; const code = S.step === 'code', v = tidy(($(code ? 'code' : 'email') || {}).value); if (!v) return; busy = true; S.err = ''; panel(); if (!code) $('email').value = v;
    const r = await api('/league/web', code ? { city: 'alerts:', do: 'verify', email: SENT.get(), code: v } : { city: 'alerts:', do: 'simlogin', for: 'cup', email: v }); busy = false;
    if (!code) { if (!r.ok) { bad(r.error || 'That didn’t go through. Try again in a minute.'); $('email').value = v; return; } SENT.set(v); S.step = 'code'; panel(); $('code').focus(); return; }
    if (!r.ok || !r.k) { if (SENT.over(r.error)) S.step = 'email'; return bad(r.error || 'That code didn’t work.'); }
    SENT.clear(); ME = { e: r.email, k: r.k }; store.set('sbx-alerts-me', ME); const b = S.then; S.step = ''; S.then = null;
    if (b) { if (S.ed && S.ed !== b.club) S.ed = ''; claim(b); } else if (await ask({ do: 'me' })) { S.msg = ours().length ? '' : 'You’re signed in. Pick a town on the map.'; draw(); }
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
    if (d.t != null) { fresh('claim'); S.sel = d.t; draw(); if (d.go) $('map').scrollIntoView({ block: 'center' }); else show(); }
    else if (d.m) { if (S.mode !== d.m || S.ed) { fresh(d.m); draw(); if (d.m === 'invent' && innerWidth <= 860) $('map').scrollIntoView({ block: 'start' }); } }
    else if (d.own != null) { S.f.own = +d.own; S.err = S.msg = ''; panel(); pins(); if (S.f.own) $('name').focus(); }
    else if (d.cm) { S.f.cm = d.cm; S.err = S.msg = ''; panel(); if (d.cm === 'own') $('cname').focus(); }
    else if (d.f) { S.flt = d.f; rest(); }
    else if (d.edit) edit(d.edit);
    else if (d.drop) { const x = T.find((t) => t.c && t.c.no === d.drop); if (!x) return; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Yes, give it up'; return; } const n = x.n; if (await ask({ do: 'out', club: d.drop })) { fresh('claim'); S.msg = `${n} is looking for a club again.`; draw(); } }
    else if (d.do === 'sign') { fresh(); S.step = 'email'; panel(); show(); $('email').focus(); }
    else if (d.do === 'email') { SENT.clear(); S.step = 'email'; S.err = ''; panel(); }
    else if (d.do === 'back') { S.step = ''; S.then = null; S.err = ''; store.set(DRAFT, null); panel(); }
    else if (d.do === 'stop') { fresh('claim'); draw(); }
    else if (d.do === 'leave') { ME = null; MINE = []; store.set('sbx-alerts-me', null); T.forEach((x) => { x.mine = false; }); fresh('claim'); draw(); }
  });
  $('map').addEventListener('click', (e) => {
    if (S.mode !== 'invent' || S.step) return; const b = $('map').getBoundingClientRect(), x = Math.round(((e.clientX - b.left) / b.width) * 1024), y = Math.round(((e.clientY - b.top) / b.height) * 1024), n = near(x, y); S.msg = '';
    if (!land(x, y)) return bad('That spot is in the water. Tap somewhere on land.'); if (n[0][0] < 19) return bad('That’s right on top of ' + n[0][1].n + '. Try a little further away.');
    S.err = ''; Object.assign(S.f, { x, y, r: n[0][1].r }); if (!S.f.riv || !S.ed) S.f.riv = n[0][1].id; panel(); pins(); show();
  });
  const live = () => { $('prev').innerHTML = prev(); $('send').innerHTML = goTxt(); if ($('fix')) $('fix').innerHTML = fixes(); if ($('kn')) $('kn').textContent = sb(); if ($('mv')) $('mv').textContent = moves().replace(/&#(\d+);/g, (m, c) => String.fromCharCode(c)) || 'Pick it from the list, or type the number from its page in SmallBall Soccer.'; };
  $('panel').addEventListener('input', (e) => {
    const i = e.target.id, v = e.target.value; if (!$('form') || !i) return; S.f[i] = i === 'r' ? (v === '' ? null : +v) : v; if (S.err) { S.err = ''; const x = $('panel').querySelector('.err'); if (x) x.remove(); }
    if (S.mode === 'claim' && i === 'name') { const x = tn(S.sel), n = tidy(v) || x.was; $('big').textContent = n; $('cr').innerHTML = crest(x.a, x.b, n); pins(); }
    if (['name', 'club', 'cname', 'fix', 'masc'].includes(i)) live();
    if (S.mode === 'invent' && ['a', 'b', 'name', 'r'].includes(i)) { const f = S.f; $('panel').querySelector('.top').innerHTML = `${crest(f.a || '#a3142e', f.b || '#f2b705', f.name)}<div><h2>${esc(f.name || 'Your new town')}</h2><small>${f.x != null && f.r != null ? esc(R[f.r]) : 'Tap the map where you want it'}</small></div>`; pins(); }
  });
  $('q').addEventListener('input', (e) => { S.q = e.target.value; rest(); });
  $('panel').addEventListener('submit', (e) => { e.preventDefault(); if (busy) return; if (e.target.id === 'sign') sign(); else submit(); });
  document.addEventListener('visibilitychange', async () => { if (document.hidden || busy) return; const l = await api('/republic'); if (l.ok && !busy) { take(l.clubs); pins(); rest(); } });   // somebody may have claimed meanwhile; what's being typed stays
  const dl = document.createElement('datalist'); dl.id = 'clubs'; dl.innerHTML = Object.keys(CLUBS).sort((a, b) => CLUBS[a].n.localeCompare(CLUBS[b].n)).map((n) => `<option value="${esc(CLUBS[n].n)} · ${n}">`).join(''); document.body.append(dl);

  take(LIVE.clubs); const D = store.get(DRAFT), Q = new URLSearchParams(location.search).get('club');
  const first = T.find((x) => !x.c); if (first) S.sel = first.id; if (Q && /^\d{3,9}$/.test(Q)) S.f.club = Q;
  if (D && D.b && D.s && Date.now() - D.at < 18e5 && tn(D.s.sel)) { Object.assign(S, { mode: D.s.mode, sel: D.s.sel, ed: D.s.ed, f: D.s.f || {} }); if (!ME && SENT.get()) S.then = D.b; } else if (D) store.set(DRAFT, null);
  if (!ME && SENT.get()) { S.step = 'code'; SENT.show('code'); }
  draw();
  if (ME) { const r = await api('/republic', { do: 'me', email: ME.e, k: ME.k }); if (r.ok) { take(r.clubs, r.mine); pins(); rest(); if (!S.step && !$('panel').contains(document.activeElement)) panel(); } else if (r.signin) { ME = null; store.set('sbx-alerts-me', null); rest(); } }
})();

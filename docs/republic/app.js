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
  const [M, LIVE, FND, LDR] = await Promise.all([file('towns.json'), api('/republic'), file('../soccer/founders.json'), file('leaders.json')]);
  if (!M || !LIVE.ok) { $('panel').innerHTML = '<p class="note" style="margin:0">' + esc((LIVE && LIVE.error) || 'The map didn’t load.') + ' Reload the page to try again.</p>'; $('panel').removeAttribute('aria-busy'); return; }
  const R = M.regions, CLUBS = (FND && FND.clubs) || {};
  let ME = store.get('sbx-alerts-me'), T = [], DB = [], MINE = [], busy = false, Z = { phase: 'none', min: 8, cap: 20, next: 1 }; if (ME && !(ME.e && ME.k)) ME = null;
  // S: sel = the open town, mode = claim | invent, f = what's typed, ed = the club whose claim is being changed, step = '' | email | code (signing in)
  const S = { fit: true, sel: '0', mode: 'claim', f: {}, ed: '', step: '', then: null, flt: 'all', q: '', err: '', msg: '' };
  function take(clubs, mine, z) {
    if (z) Z = z;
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
  // Benton, Jan 2, 2027: names should fit "football clubs with town names"; a mascot "can be creative but nothing too goofy" and fits the story. Advice only: he takes down what doesn't fit.
  const IDEAS = [['The Gulls', 'The Riveters', 'The Lamplighters', 'The Anchormen', 'The Stokers'], ['The Lions', 'The Stonemasons', 'The Magistrates', 'The Bellringers', 'The Falcons'], ['The Rams', 'The Snow Foxes', 'The Wolves', 'The Climbers', 'The Eagles'], ['The Stags', 'The Sawyers', 'The Badgers', 'The Pit Ponies', 'The Lanterns'], ['The Scorpions', 'The Pelicans', 'The Sailfish', 'The Sunhawks', 'The Mariners']];
  const ideas = () => { const r = S.mode === 'invent' ? (S.f.x != null ? S.f.r : null) : tn(S.sel).r, used = T.filter((t) => t.c && t.c.no !== S.ed).map((t) => (t.c.masc || '').toLowerCase()); return r == null ? '' : `<p class="note">Ideas from ${esc(R[r])}:</p><div class="pick">${IDEAS[r].filter((m) => !used.includes(m.toLowerCase())).map((m) => `<button type="button" data-masc="${m}">${m}</button>`).join('')}</div>`; };
  const guide = () => `<details class="fit"${S.fit ? ' open' : ''}><summary>What names fit here?</summary><ul><li><b>Town:</b> a place the train could stop at, like Stonebridge or Port Merrow.</li><li><b>Club:</b> a football club from that town, like Stonebridge United, Port Merrow Rovers or Real Mirage.</li><li><b>Mascot:</b> an animal, a trade or something the town is known for. Be creative, but keep it at home in the story. No jokes or memes.</li></ul><p class="note">Need a feel for the place? <a href="tour/" target="_blank">Ride the train around the Republic</a>. Names that don’t fit may be changed.</p></details>`;
  // a town's old club comes with a history. An owner who doesn't care for it writes their own (Benton, Jan 2, 2027)
  const won = (x) => (x.titles ? `${x.titles} old title${x.titles > 1 ? 's' : ''}` : x.hon);
  const storyBox = () => { const f = S.f, x = S.mode === 'claim' && tn(S.sel), o = x && x.old, own = !o || f.st; return `<fieldset><legend>Tell the club’s story</legend>${o ? `<div class="pick">${pick('st', 0, 'Take on the old club’s', !own)}${pick('st', 1, 'Write my own', own)}</div>` : ''}${own ? `<label for="story"${o ? '' : ' style="margin:0"'}>${o ? 'Your club’s story' : ''}<textarea id="story"${o ? '' : ' aria-label="Your club’s story"'} maxlength="200" placeholder="Started by two bakers who were up before everybody else.">${esc(f.story)}</textarea><small>${o ? 'It shows here instead of the old club. ' : ''}Say how it began or what it’s known for. All 60 old titles are spoken for, so yours are still to win.${o ? '' : ' Leave it empty if you’d like to decide later.'}</small></label>` : `<p class="note">${x.bad ? `You inherit ${esc(x.old)}, and everyone who hates them.` : `You inherit ${esc(x.old)}: ${esc(won(x))}.`}</p>`}</fieldset>`; };
  const clubBox = () => { const f = S.f, m = f.cm || 'town'; return `<fieldset><legend>Name the club</legend><div class="pick">${pick('cm', 'town', 'After the town', m === 'town')}${pick('cm', 'own', 'Its own name', m === 'own')}${pick('cm', 'keep', 'Keep <span id="kn">' + esc(sb()) + '</span>', m === 'keep')}</div>${m === 'town' ? `<label for="fix">Pick a style<select id="fix">${fixes()}</select></label>` : m === 'own' ? `<label for="cname">Your club’s name<input id="cname" maxlength="32" autocomplete="off" placeholder="Stonebridge Rovers" value="${esc(f.cname)}"><small>Make it sound like a football club. The town’s name fits best, but it isn’t a must.</small></label>` : ''}</fieldset><fieldset><legend>Name the mascot</legend><label for="masc" style="margin:0"><input id="masc" aria-label="Mascot" maxlength="28" autocomplete="off" placeholder="The Herons" value="${esc(f.masc)}"><small>An animal, a trade or something the town is known for. Leave it empty if you’d like to decide later.</small></label><div id="ideas">${ideas()}</div></fieldset>${storyBox()}<div class="prev" id="prev" aria-live="polite">${prev()}</div>`; };
  const townBox = (x) => `<fieldset><legend>Name the town</legend><div class="pick">${pick('own', 0, 'Keep ' + esc(x.was), !S.f.own)}${pick('own', 1, 'Choose my own name', S.f.own)}</div>${S.f.own ? `<label for="name">Your town’s new name<input id="name" maxlength="18" autocomplete="off" placeholder="Stonebridge" value="${esc(S.f.name)}"><small>Pick something that sounds like a real place. The town keeps its spot, history and derbies.</small></label>` : ''}</fieldset>`;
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
      if (form) h += `<form id="form" class="namer">${whoBox()}${guide()}${townBox(x)}${clubBox()}${sendRow()}</form>`;
      else h += `<p class="ok" style="margin-bottom:12px">Home of <a href="https://play.smallball.com/soccer#/club/${esc(x.c.no)}" target="_blank" rel="noopener">${esc(x.c.club)}</a> (${x.mine ? 'yours' : esc(x.c.owner)}).</p>${x.mine ? `<div class="act" style="margin-bottom:14px"><button data-edit="${esc(x.c.no)}">Change the names</button><button data-drop="${esc(x.c.no)}">Give it up</button></div>` : ''}`;
      h += `${!form && x.c.story ? `<div class="keep" style="display:block"><b>The story of ${esc(x.c.club)}</b><p>${esc(x.c.story)}</p></div>` : x.img && !(form && f.st) ? `<div class="keep"><img src="img/keepsakes-${x.img}.webp" alt=""><div>${x.bad ? '<small class="bad">Villains of the old league</small>' : ''}<b>${x.bad ? esc(x.old) : `${esc(x.old)}, ${esc(won(x))}`}</b>${x.bad ? `<p>They ${/^\d/.test(x.hon) ? 'had ' : ''}${esc(x.hon)}.</p>` : ''}<p>${esc(x.say)} ${form ? (x.bad ? 'Whoever moves in inherits the bad name, or writes a new story.' : 'Whoever moves in inherits it, or writes a new story.') : 'It came with the town.'}</p></div></div>` : ''}<dl>${x.c && !S.ed && x.c.masc ? `<dt>Mascot</dt><dd>${esc(x.c.masc)}</dd>` : ''}<dt>Badge</dt><dd>${esc(x.badge[0].toUpperCase() + x.badge.slice(1))}</dd>${ders(x) ? `<dt>Derby</dt><dd>${ders(x)}</dd>` : ''}</dl>`;
    } else {
      h += `<div class="top">${crest(f.a || '#a3142e', f.b || '#f2b705', f.name)}<div><h2>${esc(f.name || 'Your new town')}</h2><small>${f.x != null ? esc(R[f.r] || 'Choose a region') : 'Tap the map where you want it'}</small></div></div>
  <form id="form" class="namer">${whoBox()}${guide()}<label for="name">Town name<input id="name" maxlength="18" autocomplete="off" placeholder="Stonebridge" value="${esc(f.name)}"></label>
  <label for="r">Region<small>Filled in from your spot. Change it if you’re on a border.</small><select id="r"><option value="">Tap the map first</option>${R.map((n, i) => opt(i, n, f.x != null ? f.r : null)).join('')}</select></label>
  <div class="two"><label for="a">First color<input id="a" type="color" value="${esc(f.a || '#a3142e')}"></label><label for="b">Second color<input id="b" type="color" value="${esc(f.b || '#f2b705')}"></label></div>
  <label for="badge">Badge<input id="badge" maxlength="30" placeholder="A lighthouse, a stag, a bridge" value="${esc(f.badge)}"></label>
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
    season();
    const n = T.filter((x) => x.c).length, q = S.q.toLowerCase(); $('spots').textContent = n ? `${n} ${n === 1 ? 'club has' : 'clubs have'} a home so far.` : 'Be the first.';
    document.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === S.flt));
    $('list').innerHTML = R.map((r, i) => { const l = T.filter((x) => x.r === i && (S.flt === 'all' || (S.flt === 'open') === !x.c) && [x.n, x.was].concat(x.c ? [x.c.club, x.c.owner, x.c.masc, x.c.sb, x.c.no] : []).join(' ').toLowerCase().includes(q)); return l.length ? `<div><h3>${esc(r)}</h3>${l.map((x) => `<button class="town" data-t="${esc(x.id)}" data-go="1">${crest(x.a, x.b, x.n)}${esc(x.n)}<span>${x.c ? esc(x.c.club) : 'Open'}</span></button>`).join('')}</div>` : ''; }).join('') || '<p class="note">No town matches that.</p>';
    const m = ours(); $('mine').innerHTML = (m.map((x) => `<div class="item">${crest(x.a, x.b, x.n)}<div><b>${esc(x.c.club)}</b><p>${esc(x.n)}, ${esc(R[x.r])}.${x.c.masc ? ' Mascot: ' + esc(x.c.masc) + '.' : ''}${x.c.sb !== x.c.club ? ' On SmallBall it’s ' + esc(x.c.sb) + '.' : ''}${x.c.second ? ' As your second club, it gets a spot after everybody’s first.' : ''}</p></div><div class="act"><button data-edit="${esc(x.c.no)}">Change</button><button data-drop="${esc(x.c.no)}">Give up</button></div></div>`).join('') || `<p>${ME ? 'No home yet. Pick a town on the map.' : 'Claimed a town already? Sign in to change it.'}</p>`) + (m.length === 1 ? '<p class="note">You can bring one more club, in a different region.</p>' : '') + `<p class="note">${ME ? 'Signed in as ' + esc(ME.e) + '. <button class="lnk" data-do="leave">Sign out</button>' : '<button class="lnk" data-do="sign">Sign in</button>'}</p>`;
  }
  // the season: what's on, the tables, the Shield (all worked out by the bot, discord-bot/art/season.mjs)
  const ET = (t, o) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'America/New_York' }, o)).format(t), dOf = (t) => ET(t, { weekday: 'long', month: 'short', day: 'numeric' }), nmOf = (n) => { const x = T.find((t) => t.c && t.c.no === n); return x ? x.c.club : (Z.sb || {})[n] || 'Club ' + n; };
  const KO = { q: 'Quarterfinal', s: 'Semifinal', f: 'The final' }, dayOf = (g) => (g.rd == null ? g.day : g.rd), name = (n) => `<span${MINE.includes(n) ? ' class="me"' : ''}>${n ? esc(nmOf(n)) : 'To be decided'}</span>`, todayIs = () => Math.max(0, Z.days.filter((t) => t <= Date.now()).length - 1);
  function gRow(g) {
    const at = (n) => (T.find((t) => t.c && t.c.no === n) || {}).id, x = at(g.h), y = at(g.a), d = x && y && DB.find((q) => (q.a === x && q.b === y) || (q.b === x && q.a === y));
    const n = [g.rd == null ? KO[g.id[0]] + ', ' + dOf(Z.days[g.day]) : '', d ? d.t : '', g.nil ? 'Never played, counts as 0-0' : '', g.hi ? nmOf(g.w) + ' went through on the higher place' : '', g.by ? 'Score put in by hand' : '', g.rd == null && g.g && !g.w ? 'Level. Play again today' : ''].filter(Boolean).join(' · ');
    return `<div class="sz-g">${name(g.h)}<b>${g.g ? g.g[0] + ' - ' + g.g[1] : g.nil ? '0 - 0' : 'v'}</b>${name(g.a)}${n ? `<small>${esc(n)}</small>` : ''}</div>`;
  }
  const HOW = () => `<details${Z.phase === 'none' || Z.phase === 'set' ? ' open' : ''}><summary>How a season works</summary><ul><li>It lasts two weeks. With 8 to 12 clubs there’s one table. With 13 to 20 there’s a North and a South.</li><li>You play every club in your table once. Each match has its day, and you can make it up until the league closes.</li><li><b>Either owner starts it:</b> open the other club’s page in SmallBall Soccer and play an exhibition. The first match between you from that day on is the one that counts.</li><li>Nobody reports anything. The score shows up here a few minutes after the showing ends.</li><li>A win is 3 points and a draw is 1. A match nobody plays counts as 0-0.</li><li>Then the top clubs play for the Republic Shield, one round a day. If it’s level, play again the same day. If it’s still level, or nobody played, the club that finished higher goes through.</li><li>Days run midnight to midnight Eastern.</li></ul></details>`;
  // the two clubs of an owner who's signed in: what to play next
  function nextUp(m, G, today) {
    const L = G.filter((g) => (g.h === m || g.a === m) && !g.w && !g.nil && (!g.g || g.rd == null)), g = L[0]; if (!g) return ''; const o = g.h === m ? g.a : g.h, on = Date.now() >= Z.days[dayOf(g)], end = g.rd == null ? Z.days[g.day + 1] : Z.lc, late = L.filter((x) => dayOf(x) < today).length;
    return `<div class="sz-my"><div><b>${esc(nmOf(m))} v ${esc(nmOf(o))}</b><br>${on ? `Ready to play, until the end of ${esc(dOf(end - 1))}.${late > 1 ? ' You have ' + late + ' matches to make up.' : ''}` : 'Opens ' + esc(dOf(Z.days[dayOf(g)])) + '.'}</div>${on ? `<a class="b one-play" href="https://play.smallball.com/soccer#/club/${esc(o)}" target="_blank" rel="noopener">Open their club page</a>` : ''}</div>`;
  }
  const tab = (t) => `<div><h3>${esc(t.name)}</h3><table class="sz-t"><thead><tr><th></th><th>Club</th><th title="Played">P</th><th title="Won">W</th><th title="Drawn">D</th><th title="Lost">L</th><th title="Goal difference">GD</th><th title="Points">Pts</th></tr></thead><tbody>${t.rows.map((r, i) => `<tr${i < 4 ? ' class="in"' : ''}><td>${i + 1}</td><td>${name(r.no)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table></div>`;
  // league leaders: scripts/republic-leaders.mjs adds up the matches that counted for the league. Row: [man, name, club, matches, goals, assists, saves, clean sheets, balls won]
  const BOARD = [['Goals', 4], ['Assists', 5], ['Saves', 6], ['Clean sheets', 7], ['Balls won', 8]];
  function best() {
    const L = LDR && LDR.seasons && LDR.seasons[Z.n]; if (Z.phase === 'drawn') return ''; if (!L || !L.m) return '<h3 class="sz-lh">League leaders</h3><p class="note" style="margin-top:4px">They show up here after the first league match.</p>';
    return `<h3 class="sz-lh">League leaders</h3><div class="sz-l">${BOARD.map(([h, k]) => { const l = L.men.filter((r) => r[k]).sort((a, b) => b[k] - a[k] || a[3] - b[3] || a[0] - b[0]).slice(0, 5); return l.length ? `<div><h4>${h}</h4><ol>${l.map((r) => `<li><span><a href="../soccer/realstats/#/man/${r[0]}">${esc(r[1])}</a><small>${name(r[2])}</small></span><b>${r[k]}</b></li>`).join('')}</ol></div>` : ''; }).join('')}</div><p class="note">Only matches that count for the league, ${L.m < L.of ? `${L.m} of ${L.of} results so far` : L.m === 1 ? '1 so far' : L.m + ' so far'}. Shield matches and friendlies aren’t added.</p>`;
  }
  function season() {
    const el = $('season'), P = Z.phase, n = T.filter((x) => x.c).length, more = n < Z.min, need = more ? `It needs ${Z.min} clubs to start, and ${n || 'none'} ${n === 1 ? 'has' : 'have'} signed up.` : `${n} clubs are signed up.`, last = (Z.past || []).slice(-1)[0]; let h = '';
    if (P === 'none') h = `<h2>Season ${Z.next} is coming</h2><p>The start date isn’t set yet. ${need} There’s room for ${Z.cap}.</p>`;
    else if (P === 'late') h = `<h2>Season ${Z.n} is waiting for clubs</h2><p>${need} A new start date is coming.</p>`;
    else if (P === 'set') {
      const out = ours().filter((x) => !Z.in.includes(x.c.no)).map((x) => x.c.club).join(' and '); h = `<h2>Season ${Z.n} starts ${esc(dOf(Z.at))}</h2>`;
      h += Date.now() >= Z.draw ? `<p>${more ? need + ' The matches are drawn as soon as there are enough.' : 'The matches are being drawn. Look again in a few minutes.'}</p>` : `<p>${need} Sign up by the end of ${esc(dOf(Z.draw - 1))}, Eastern time. Then the matches are drawn.${out ? ' All ' + Z.cap + ' spots are full right now, so ' + esc(out) + ' waits for one to open.' : ''}</p>`;
    } else {
      const today = todayIs(), end = Z.shield[1] - 1, G = Z.games.concat(Z.ko), todo = Z.ko.length ? [] : Z.games.filter((g) => !g.g && g.rd < today), late = MINE.filter((m) => !Z.sb[m]); if (S.day == null || (S.day < 0 && !todo.length)) S.day = Math.min(today, end);
      h = `<h2>Season ${Z.n}</h2>` + (P === 'done' ? `<p class="sz-c">🏆 ${esc(nmOf(Z.champ))} won the Republic Shield</p>` : `<p>${P === 'drawn' ? 'The matches are drawn. Day 1 is ' + esc(dOf(Z.at)) + '.' : P === 'cup' ? 'The Republic Shield is on. The final is ' + esc(dOf(Z.days[end])) + '.' : `It’s day ${today + 1}. The league closes at the end of ${esc(dOf(Z.lc - 1))}, Eastern time.`}</p>`);
      if (P !== 'done') h += MINE.map((m) => nextUp(m, G, today)).join('');
      const day = S.day < 0 ? todo : G.filter((g) => dayOf(g) === S.day), rest = S.day >= 0 && S.day < Z.shield[0] && day.length ? Object.keys(Z.sb).filter((x) => !day.some((g) => g.h === x || g.a === x)) : [];
      const games = `<div><div class="sz-d"><button data-day="-1" aria-label="The day before"${S.day <= 0 ? ' disabled' : ''}>‹</button><b>${S.day < 0 ? 'Still to make up' : `Day ${S.day + 1}, ${esc(ET(Z.days[S.day], { weekday: 'short', month: 'short', day: 'numeric' }))}${S.day === Z.derby ? '<br>Derby Saturday' : ''}`}</b><button data-day="1" aria-label="The day after"${S.day < 0 || S.day >= end ? ' disabled' : ''}>›</button></div>${day.map(gRow).join('') || `<p class="note">${S.day >= Z.shield[0] ? 'The Republic Shield. Who plays is settled when the league closes.' : 'No new matches. It’s a day to make up the ones you missed.'}</p>`}${rest.length && rest.length < 3 ? `<p class="note">Day off: ${rest.map((x) => esc(nmOf(x))).join(' and ')}.</p>` : ''}${todo.length ? `<button data-day="todo" aria-pressed="${S.day < 0}" style="margin-top:10px">${todo.length} still to make up</button>` : ''}</div>`;
      h += `<div class="sz">${Z.ko.length ? `<div><h3>The Republic Shield</h3>${Z.ko.map(gRow).join('')}</div>` : ''}${games}<div class="sz-two">${Z.tables.map(tab).join('')}</div></div>${Z.ko.length ? '' : `<p class="note">The top 4 ${Z.tables.length > 1 ? 'of each table ' : ''}play for the Republic Shield.</p>`}${late.length ? `<p class="note">${esc(late.map(nmOf).join(' and '))} signed up after the draw, and can play from the next season.</p>` : ''}${best()}`;
    }
    if (last) h += `<p class="note">Last season’s Republic Shield went to ${esc(T.some((t) => t.c && t.c.no === last.champ) ? nmOf(last.champ) : last.sb)}.</p>`;
    const was = el.querySelector('details'), o = was && was.open, p = el.dataset.p === P; el.dataset.p = P; el.innerHTML = h + HOW(); if (was && p) el.querySelector('details').open = o;
  }
  const draw = () => { panel(); pins(); rest(); }, show = () => { if (innerWidth <= 860) $('panel').scrollIntoView({ block: 'start' }); };
  const keep = () => ({ owner: S.f.owner, club: S.f.club }), fresh = (m) => { S.f = keep(); S.ed = ''; S.step = ''; S.then = null; S.err = S.msg = ''; if (m) S.mode = m; };
  const bad = (m) => { S.err = m; S.msg = ''; panel(); const e = $('panel').querySelector('.err'); if (e) e.scrollIntoView({ block: 'nearest' }); };
  function edit(n) {
    const x = T.find((t) => t.c && t.c.no === n); if (!x) return; fresh(x.made ? 'invent' : 'claim'); S.sel = x.id; S.ed = n;
    S.f = { club: n, owner: x.c.owner, own: x.n !== x.was ? 1 : 0, name: x.made || x.n !== x.was ? x.n : '', cm: x.c.how, fix: x.c.fix, cname: x.c.how === 'own' ? x.c.club : '', masc: x.c.masc, st: x.c.story ? 1 : 0, story: x.c.story || '' };
    if (x.made) ['x', 'y', 'r', 'a', 'b', 'badge', 'ad', 'riv', 'tag'].forEach((k) => { S.f[k] = x.c.made[k]; }); draw(); show();
  }
  async function ask(body) {   // one thing at a time; answers true when it went through
    if (busy) return false; busy = true; S.err = ''; panel(); const r = await api('/republic', Object.assign({ email: ME.e, k: ME.k }, body)); busy = false;
    if (r.ok) { take(r.clubs, r.mine, r.season); return true; }
    if (r.signin) { ME = null; store.set('sbx-alerts-me', null); MINE = []; S.step = 'email'; S.then = body.do === 'me' ? null : body; rest(); panel(); return false; }
    bad(r.error || 'That didn’t go through. Try again in a minute.'); api('/republic').then((l) => { if (l.ok) { take(l.clubs, 0, l.season); pins(); rest(); } }); return false;
  }
  async function claim(body) {
    store.set(DRAFT, { b: body, s: { mode: S.mode, sel: S.sel, ed: S.ed, f: S.f }, at: Date.now() });
    if (!ME) { S.then = body; S.step = 'email'; S.err = S.msg = ''; panel(); show(); return; }
    const was = S.ed; if (!(await ask(body))) return; store.set(DRAFT, null);
    const x = T.find((t) => t.c && t.c.no === body.club); fresh('claim'); S.f.club = ''; if (x) { S.sel = x.id; S.msg = was ? 'Saved. It’s on the map now.' : `${x.n} is yours. Welcome home, ${x.c.club}.`; } draw(); show();
  }
  function submit() {
    const f = S.f, inv = S.mode === 'invent', c = S.ed || no(), nm = tidy(f.name), body = { do: 'claim', club: c, owner: tidy(f.owner), how: f.cm || 'town', fix: f.fix || '{t} FC', cname: tidy(f.cname), masc: tidy(f.masc), story: !inv && tn(S.sel).old && !f.st ? '' : tidy(f.story) };
    if (inv && f.x == null) return bad('Tap the map to choose a spot first.');
    if (!c) return bad('Pick your soccer club from the list, or type its number.');
    if (FND && !CLUBS[c]) return bad('We don’t know a soccer club with that number yet. A brand-new club takes about 5 minutes to show up here. Reload the page then.');
    if (body.owner.length < 2) return bad('Type your name, the way other owners know you.');
    if (inv || f.own) { if (nm.length < 3) return bad(inv ? 'Give the town a name of at least 3 letters.' : 'Type a name for your town, or keep the one it has.'); }
    if (body.how === 'own' && body.cname.length < 3) return bad('Type a name for your club, or pick another style.');
    if (!inv && tn(S.sel).old && f.st && body.story.length < 3) return bad('Write a line about your club, or take on the old club’s story.');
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
    else if (d.day) { const t = Math.min(todayIs(), Z.shield[1] - 1); S.day = d.day === 'todo' ? (S.day < 0 ? t : -1) : S.day + +d.day; season(); }
    else if (d.m) { if (S.mode !== d.m || S.ed) { fresh(d.m); draw(); if (d.m === 'invent' && innerWidth <= 860) $('map').scrollIntoView({ block: 'start' }); } }
    else if (d.own != null) { S.f.own = +d.own; S.err = S.msg = ''; panel(); pins(); if (S.f.own) $('name').focus(); }
    else if (d.cm) { S.f.cm = d.cm; S.err = S.msg = ''; panel(); if (d.cm === 'own') $('cname').focus(); }
    else if (d.st) { S.f.st = +d.st; S.err = S.msg = ''; panel(); if (S.f.st) $('story').focus(); }
    else if (d.masc) { S.f.masc = $('masc').value = d.masc; live(); }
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
    if (i === 'r') $('ideas').innerHTML = ideas();
    if (S.mode === 'invent' && ['a', 'b', 'name', 'r'].includes(i)) { const f = S.f; $('panel').querySelector('.top').innerHTML = `${crest(f.a || '#a3142e', f.b || '#f2b705', f.name)}<div><h2>${esc(f.name || 'Your new town')}</h2><small>${f.x != null && f.r != null ? esc(R[f.r]) : 'Tap the map where you want it'}</small></div>`; pins(); }
  });
  $('panel').addEventListener('toggle', (e) => { if (e.target.className === 'fit') S.fit = e.target.open; }, true);
  $('q').addEventListener('input', (e) => { S.q = e.target.value; rest(); });
  $('panel').addEventListener('submit', (e) => { e.preventDefault(); if (busy) return; if (e.target.id === 'sign') sign(); else submit(); });
  const again = async () => { if (document.hidden || busy) return; const l = await api('/republic'); if (l.ok && !busy) { take(l.clubs, 0, l.season); pins(); rest(); } };
  setInterval(() => { if (Z.phase === 'on' || Z.phase === 'cup') again(); }, 12e4); document.addEventListener('visibilitychange', again);   // somebody may have claimed meanwhile; what's being typed stays
  const dl = document.createElement('datalist'); dl.id = 'clubs'; dl.innerHTML = Object.keys(CLUBS).sort((a, b) => CLUBS[a].n.localeCompare(CLUBS[b].n)).map((n) => `<option value="${esc(CLUBS[n].n)} · ${n}">`).join(''); document.body.append(dl);

  take(LIVE.clubs, 0, LIVE.season); const D = store.get(DRAFT), Q = new URLSearchParams(location.search).get('club');
  const first = T.find((x) => !x.c); if (first) S.sel = first.id; if (Q && /^\d{3,9}$/.test(Q)) S.f.club = Q;
  if (D && D.b && D.s && Date.now() - D.at < 18e5 && tn(D.s.sel)) { Object.assign(S, { mode: D.s.mode, sel: D.s.sel, ed: D.s.ed, f: D.s.f || {} }); if (!ME && SENT.get()) S.then = D.b; } else if (D) store.set(DRAFT, null);
  if (!ME && SENT.get()) { S.step = 'code'; SENT.show('code'); }
  draw();
  if (ME) { const r = await api('/republic', { do: 'me', email: ME.e, k: ME.k }); if (r.ok) { take(r.clubs, r.mine, r.season); pins(); rest(); if (!S.step && !$('panel').contains(document.activeElement)) panel(); } else if (r.signin) { ME = null; store.set('sbx-alerts-me', null); rest(); } }
})();

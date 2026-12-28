/* 👋 Welcome Wagon (see index.html for how the pieces fit). Plain script, no libraries. */
(function () {
  'use strict';
  var API = 'https://smallball-bot.bamafan425.workers.dev/welcome', SB = 'https://play.smallball.com', NOTE_MAX = 500, HOLD = 2 * 864e5;
  var D = null, L8 = { owners: [], back: [] }, allLate = false, W = {}, tab = 'need', shown = 24, dir = null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var load = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var keep = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var me = load('ww-me'), tok = load('ww-tok');
  if (!tok) { tok = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); keep('ww-tok', tok); }

  // Same rule as ownerName() in scripts/owners.mjs: a real first + last name shows as the first name only (for owners newer than new.json)
  function first(s) {
    var t = String(s || '').replace(/\s+/g, ' ').trim(), w = t.split(' ');
    if (/\S@\S+\.\S/.test(t)) return 'New owner';
    return w.length >= 2 && w.length <= 4 && w.every(function (x) { return /^\p{L}[\p{L}'’.-]*$/u.test(x); }) && !/^(the|el|la|los|las|le|da|de|del|der|mr|mrs|ms|dr|big|lil|little|old|young|king|queen|sir|lord|captain|capt|coach|team|club|mister|uncle|aunt|papa|mama|doc)\.?$/i.test(w[0]) ? w[0] : t;
  }
  var day = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'long', day: 'numeric' }); };
  var ago = function (d) { var n = Math.floor((Date.now() - Date.parse(d + 'T00:00:00Z')) / 864e5); return n < 1 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
  var when = function (t) { var a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); var n = Math.round((b - a) / 864e5); return n < 1 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? n + ' days ago' : new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }); };
  var man = function (a) { return a && /^[\w-]+$/.test(a[0]) ? '<img class="man" src="' + SB + '/sprite/' + a[0] + '.png?hat=' + (+a[1] || 0) + '&amp;uni=' + (+a[2] || 0) + '&amp;skin=' + (+a[3] || 0) + '&amp;z=2" width="72" height="72" alt="" loading="lazy">' : ''; };
  var on = function (id) { return (W[id] || []).filter(function (x) { return x.da || Date.now() - x.at < HOLD; }); };
  var my = function (id) { return me && on(id).find(function (x) { return x.k === me.k; }); };
  var who = function (l) { return l.map(function (x) { return x.n; }).join(' and '); };
  var hi = function (o) { return on(o.k).some(function (x) { return x.da; }); };   // somebody has said hello
  var TABS = [['need', 'Need a hello', function (o) { return !o.f && !o.old && on(o.k).length < 1; }], ['back', 'Welcome back', function (o) { return o.old && !hi(o); }], ['zero', 'No games yet', function (o) { return !o.g && !o.old && !hi(o); }], ['all', 'Everyone', function () { return true; }]];

  var find = function (id) { return id[0] === 'm' ? L8.owners.find(function (x) { return x.k === id; }) : D.owners.find(function (x) { return String(x.k) === id; }); };
  function card(o) {
    var l = on(o.k), m = my(o.k), done = l.filter(function (x) { return x.da; }), open = l.filter(function (x) { return !x.da; }), balls = '', i;
    for (i = 0; i < D.goal; i++) balls += '<i' + (i < o.g ? ' class="on"' : '') + '></i>';
    var act = m && !m.da ? '<button type="button" class="ww-btn one-main" data-do="note" data-id="' + o.k + '">Write the note</button><button type="button" class="ww-btn one-alt" data-do="done" data-id="' + o.k + '">I said hello</button><button type="button" class="ww-btn one-alt" data-do="drop" data-id="' + o.k + '">Let somebody else</button>'
      : m || l.length >= 2 ? '' : '<button type="button" class="ww-btn one-main" data-do="take" data-id="' + o.k + '">' + (o.la ? 'I\'ll say hey' : 'I\'ll welcome them') + '</button>';
    return '<article class="ww-card' + (o.la ? ' lt' : '') + '"><p class="jn"><time datetime="' + esc(o.la || o.d) + '"><strong>' + (o.la ? 'Last started ' : o.old ? 'Came back ' : 'Joined ') + day(o.la || o.d) + '</strong><span>' + ago(o.la || o.d) + '</span></time></p><div class="ww-id">' + man(o.a) + '<div><h3>' + esc(o.n) + '</h3><p class="cl"><a href="' + SB + '/#/team/' + o.c + '" target="_blank" rel="noopener">' + esc(o.cn) + '</a></p><p class="no">Club ' + o.c + (o.st ? ' · ' + o.st + '★' : '') + (o.old ? ' · from the old days' : '') + '</p></div></div>' +
      '<div class="ww-balls">' + (o.la ? '' : balls) + '<span>' + (o.la ? 'Played on ' + o.dp + ' days since the comeback' : !o.g ? 'No games yet' : o.g === 1 ? '1 game' : o.g + ' games') + '</span></div>' +
      (l.length ? '<p class="ww-who">' + (done.length ? (o.la ? 'Got a hey from ' : 'Welcomed by ') + esc(who(done)) + '. ' : '') + (open.length ? esc(who(open)) + (open.length > 1 ? ' are' : ' is') + ' on it.' : '') + '</p>' : '') +
      (act ? '<div class="ww-act">' + act + '</div>' : '') + '</article>';
  }
  function late() {   // owners who played a lot and haven't started a game in a while, nobody writing to them first; whoever already got a hey goes last
    var L = L8.owners.filter(function (o) { var m = my(o.k); return !(m && !m.da) && (!me || o.k !== 'm' + me.k); }).sort(function (a, b) { return on(a.k).length - on(b.k).length; });
    $('lately').hidden = !L.length && !L8.back.length; $('latT').textContent = L.length ? 'These owners played a lot, and we haven\'t seen a game from them in ' + L8.from + ' to ' + L8.to + ' days. They might be training, or just busy. A friendly hey goes a long way.' : 'Everybody is playing. Nice!';
    $('latL').innerHTML = (allLate ? L : L.slice(0, 6)).map(card).join(''); $('latM').hidden = allLate || L.length <= 6; $('latM').textContent = 'Show all ' + L.length;
    $('back').hidden = !L8.back.length; $('backL').innerHTML = L8.back.slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 12).map(function (b) { return '<li><div><strong>' + esc(b.n) + '</strong> of <a href="' + SB + '/#/team/' + (+b.c) + '" target="_blank" rel="noopener">' + esc(b.cn) + '</a></div><span>Played again ' + day(b.d) + ', after a hey from ' + esc(b.by) + '</span></li>'; }).join('');
  }
  function draw() {
    if (!D) return;
    late();
    var O = D.owners, up = O.filter(function (o) { return o.g >= D.goal; }).length;
    $('lead').textContent = O.length + ' people joined SmallBall in the last ' + D.days + ' days. Reach down and help one of them up.';
    $('goal').hidden = false; $('gbar').style.width = Math.round(100 * up / O.length) + '%';
    $('gtxt').textContent = up + ' of them have played ' + D.goal + ' games. Let\'s get everybody there.';
    $('tabs').innerHTML = TABS.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' (' + O.filter(t[2]).length + ')</button>'; }).join('');
    var F = O.filter(function (o) { return o.f && !hi(o) && !my(o.k); });
    $('feat').hidden = !F.length; $('featL').innerHTML = F.map(card).join('');
    var H = []; O.forEach(function (o) { on(o.k).forEach(function (x) { if (x.da) H.push({ o: o, x: x }); }); });
    H.sort(function (a, b) { return b.x.da - a.x.da; });
    $('done').hidden = false; $('doneL').innerHTML = H.slice(0, 12).map(function (h) { return '<li><div><strong>' + esc(h.o.n) + '</strong> of ' + '<a href="' + SB + '/#/team/' + h.o.c + '" target="_blank" rel="noopener">' + esc(h.o.cn) + '</a></div><span>Welcomed by ' + esc(h.x.n) + ' ' + when(h.x.da) + '</span></li>'; }).join('') || '<li><span>Nobody yet. Say the first hello and you\'ll both be up here.</span></li>';
    var L = O.filter(TABS.find(function (t) { return t[0] === tab; })[2]);
    $('list').innerHTML = L.slice(0, shown).map(card).join('') || '<p class="ww-empty">' + (tab === 'need' ? 'Everybody new has had a hello. Nice work!' : 'Nobody here right now.') + '</p>';
    $('more').hidden = L.length <= shown;
    var M = O.concat(L8.owners).filter(function (o) { var m = my(o.k); return m && !m.da; });
    $('mine').hidden = !M.length; $('mineL').innerHTML = M.map(card).join('');
    var C = {}; O.forEach(function (o) { on(o.k).forEach(function (x) { if (!x.da) return; var c = C[x.k] = C[x.k] || { n: x.n, a: 0, p: 0 }; c.a++; if (o.g >= x.g + 3) c.p++; }); });
    C = Object.values(C).sort(function (a, b) { return b.p - a.p || b.a - a.a; });
    $('board').hidden = !C.length; $('crew').innerHTML = C.slice(0, 20).map(function (c) { return '<tr><td>' + esc(c.n) + '</td><td>' + c.a + '</td><td>' + c.p + '</td></tr>'; }).join('');
  }
  function send(what, id) {
    return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ do: what, id: String(id).replace('m', ''), k: me.k, tok: tok }, String(id)[0] === 'm' ? { lately: 1 } : {})) })
      .then(function (r) { return r.json(); }, function () { return { error: 'Couldn\'t reach the list. Check your connection and try again.' }; })
      .then(function (j) { if (j.w) { W = j.w; draw(); } return j; });
  }

  // ---------- the box
  var dlg = $('dlg');
  function box(html) { $('dc').innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); });
  function oops(t) { box('<h2 id="dh">Not this time</h2><p>' + esc(t) + '</p><div class="ww-row"><button type="button" class="ww-btn one-main" data-x>OK</button></div>'); }

  function askMe(then) {   // who are you? Picked from the owners' list, so nothing typed is ever shown to others
    box('<h2 id="dh">Who are you?</h2><p>Type your owner name or a club number, then tap yourself. This browser remembers.</p><input id="wq" autocomplete="off" spellcheck="false" placeholder="Slip, or 3249" aria-labelledby="dh"><div class="ww-sug" id="ws"></div><div class="ww-row"><button type="button" class="ww-btn one-alt" data-x>Cancel</button></div>');
    $('wq').focus();
    var hits = [], look = function () {
      var q = $('wq') ? $('wq').value.trim().toLowerCase() : ''; if (!q) { $('ws').innerHTML = ''; return; }
      if (!dir) { $('ws').textContent = 'Loading owners…'; return; }
      var own = {}, num = /^\d+$/.test(q);
      dir.forEach(function (c) { var hit = num ? c.id === q : c.n.toLowerCase().indexOf(q) >= 0 || c.c.toLowerCase().indexOf(q) >= 0; if (!hit) return;
        var o = own[c.k] = own[c.k] || { k: c.k, n: c.n, c: c.id, cn: c.c, s: c.n.toLowerCase() === q || num ? 2 : c.n.toLowerCase().indexOf(q) === 0 ? 1 : 0 }; return o; });
      hits = Object.values(own).sort(function (a, b) { return b.s - a.s; }).slice(0, 6);
      $('ws').innerHTML = hits.map(function (h, i) { return '<button type="button" data-me="' + i + '">' + esc(h.n) + '<small>' + esc(h.cn) + ' · club ' + h.c + '</small></button>'; }).join('') || 'Nobody by that name. Try one of your club numbers.';
    };
    $('wq').oninput = look;
    $('ws').onclick = function (e) { var b = e.target.closest('[data-me]'); if (!b) return; var h = hits[+b.dataset.me]; me = { k: h.k, n: h.n, c: h.c }; keep('ww-me', me); then(); };
    if (!dir) fetch('../history/base.json').then(function (r) { return r.json(); }).then(function (b) { dir = Object.keys(b.clubs).filter(function (id) { return !b.clubs[id].asleep; }).map(function (id) { var c = b.clubs[id]; return { id: id, k: String(c.k), n: c.n || '', c: c.name || '' }; }); look(); }, function () { if ($('ws')) $('ws').textContent = 'The owners list didn\'t load. Close this and try again.'; });
  }
  function words(o) {
    if (o.la) return ('Hi ' + o.n + ', I\'m ' + me.n + '. I haven\'t seen you on SmallBall lately, so I wanted to say hey. How is ' + o.cn + ' coming along? My club is ' + SB + '/#/team/' + me.c + ' if you want a game, no rush. If anything about SmallBall is bugging you or you\'re stuck, write me back and I\'ll help. There are tournaments and guides at smallball.club, and we\'re on Discord: discord.gg/TyuPzcR5mR - Hope to see you out there!').slice(0, NOTE_MAX);
    var hi = 'Hi ' + o.n + ', ' + (o.old ? 'welcome back to SmallBall!' : 'welcome to SmallBall!') + ' I\'m ' + me.n + '. ';
    var mid = !o.g ? 'I saw you started ' + o.cn + '. An easy way in: train your men a little, then play anybody. The other owner doesn\'t need to be online. '
      : o.g < D.goal ? 'I saw ' + o.cn + ' got ' + (o.g === 1 ? 'its first game' : 'its first games') + ' in. Keep training and keep playing, the men get better fast. ' : 'I saw ' + o.cn + ' has ' + o.g + ' games in already. ';
    return (hi + mid + 'My club is ' + SB + '/#/team/' + me.c + ' if you want a game. smallball.club has guides and tournaments, and we\'re on Discord: discord.gg/TyuPzcR5mR - Stuck on anything? Write me back and I\'ll help.').slice(0, NOTE_MAX);
  }
  function note(o) {
    box('<h2 id="dh">Say hello to ' + esc(o.n) + '</h2><ol><li>Make this sound like you.<textarea id="wt" maxlength="' + NOTE_MAX + '" aria-label="Your note">' + esc(words(o)) + '</textarea><span class="ww-cnt" id="wc"></span><button type="button" class="ww-btn one-main" id="wcp">Copy the note</button></li>' +
      '<li><a id="wtr" href="' + SB + '/training" target="_blank" rel="noopener">Open your trainer</a> and tap your Box of Notes in the ticket tray.</li><li>In the To box, type <b>' + o.c + '</b> and pick ' + esc(o.cn) + '. Paste the note and send it.</li></ol>' +
      '<p>No note cards left? <a href="' + SB + '/#/team/' + o.c + '" target="_blank" rel="noopener">Play them a friendly game</a> instead. Pick a club of yours close to their stars.</p>' +
      '<div class="ww-row"><button type="button" class="ww-btn one-alt" id="wd">I said hello</button><button type="button" class="ww-btn one-alt" data-x>Later</button></div>');
    var t = $('wt'), c = function () { $('wc').textContent = t.value.length + ' of ' + NOTE_MAX; $('wtr').href = SB + '/training#sbxnote=' + o.c + '&t=' + encodeURIComponent(t.value); };   // the club and the words ride along for a Club Kit that can fill SmallBall's note in; without one it's just the trainer
    t.oninput = c; c();
    $('wcp').onclick = function () { var b = this, ok = function () { b.textContent = 'Copied'; }, hand = function () { t.focus(); t.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) {} b.textContent = 'Press and hold the note to copy it'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(ok, hand); else hand(); };
    $('wd').onclick = function () { said(o); };
  }
  function said(o) { send('done', o.k).then(function (j) { if (j.error) return oops(j.error); box('<h2 id="dh">Thank you!</h2><p>' + esc(o.n) + ' has had a hello from you. A game in a few days would mean a lot too.</p><div class="ww-row"><button type="button" class="ww-btn one-main" data-x>Done</button></div>'); }); }
  function take(o) {
    if (!me) return askMe(function () { take(o); });
    box('<h2 id="dh">One moment…</h2>');
    send('take', o.k).then(function (j) { if (j.error) oops(j.error); else note(o); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; shown = 24; return draw(); }
    b = e.target.closest('[data-do]'); if (!b || !D) return; var o = find(b.dataset.id); if (!o) return;
    if (b.dataset.do === 'take') take(o); else if (b.dataset.do === 'note') note(o); else if (b.dataset.do === 'done') said(o);
    else { b.disabled = true; send('drop', o.k).then(function (j) { if (j.error) { b.disabled = false; oops(j.error); } }); }
  });
  $('latM').onclick = function () { allLate = true; draw(); };
  $('more').onclick = function () { shown += 24; draw(); };
  $('next').onclick = function () {
    if (!D) return; var L = D.owners.filter(function (o) { return !on(o.k).length && (!me || String(o.k) !== me.k); });
    if (!L.length) return oops('Everybody new has had a hello. Check back tomorrow!');
    take(L.find(function (o) { return o.f; }) || L.find(function (o) { return o.g && o.g < D.goal && !o.old; }) || L[0]);   // new and playing first, then the newest one still finding their feet
  };

  // ---------- anyone newer than the saved list (SmallBall's public owner pages, a few numbers at most)
  function newer(id, miss, n) {
    if (miss >= 2 || n >= 8) return;
    fetch(SB + '/owners/' + id).then(function (r) { return r.status === 404 ? null : r.json(); }).then(function (d) {
      var c = d && (d.clubs || [])[0]; if (!d || !d.account_id) return newer(id + 1, miss + 1, n + 1);
      if (c && !/^\s*gen\s*test\s*$/i.test(d.nick || '') && D.hide.indexOf(d.account_id) < 0) {
        D.owners.unshift({ k: d.account_id, n: first(d.nick), d: String(d.since).slice(0, 10), g: (d.stats && d.stats.games) || 0, c: c.team_id, cn: c.name, st: c.star10, cl: d.clubs.length, a: d.avatar && [d.avatar.pose, d.avatar.hat, d.avatar.uni, d.avatar.skin] }); draw();
      }
      newer(id + 1, 0, n + 1);
    }).catch(function () {});
  }
  var hot = fetch(API).then(function (r) { return r.json(); }).then(function (j) { W = j.w || {}; draw(); }).catch(function () {});
  fetch('lately.json?t=' + Math.floor(Date.now() / 3e5)).then(function (r) { return r.json(); }).then(function (d) { d.owners.forEach(function (o) { o.k = 'm' + o.k; }); L8 = d; draw(); if (location.hash === '#lately') setTimeout(function () { $('lately').scrollIntoView(); }, 300); }).catch(function () {});
  fetch('new.json?t=' + Math.floor(Date.now() / 3e5)).then(function (r) { return r.json(); }).then(function (d) { D = d; draw(); newer(d.last + 1, 0, 0); return hot; })
    .catch(function () { $('list').innerHTML = '<p class="ww-empty">The list didn\'t load. Refresh the page to try again.</p>'; });
})();

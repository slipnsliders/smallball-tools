/* 🧹 Tidy Spots (see index.html for how the pieces fit). Plain script, no libraries. */
(function () {
  'use strict';
  var API = 'https://smallball-bot.bamafan425.workers.dev/feedback';
  var AREAS = [['trainer', '🏋️ Trainer'], ['club', '🧢 Club page'], ['games', '📋 Games & box scores'], ['watch', '📺 Watching a game'], ['league', '🏆 Tournaments & leagues'], ['hill', '⛰️ Hill & bets'], ['stats', '📊 Stats'], ['cards', '🃏 Cards'], ['chat', '💬 Chat & messages'], ['sbsn', '🎙 SBSN'], ['alerts', '🔔 Alerts & email'], ['look', '🎨 Looks & skins'], ['site', '🌐 SmallBall.Club'], ['other', '🤷 Somewhere else']];
  var KINDS = ['✂️ Cut off', '🤏 Too small', '📦 Too crowded', '📐 Doesn\'t line up', '🎨 Colors are off', '🙈 Covers something', '🧭 Hard to find'];
  // Where to look next: the places with the fewest spots so far come up first
  var LOOK = [['trainer', 'The Man card, with a long name', 'Do all seven skill boxes show the whole word?'], ['trainer', 'Skill board, Gains and Losses', 'Make the window narrow. Does anything get cut off?'], ['trainer', 'Finish training report', 'Can you tell in three seconds how it went?'],
    ['club', 'A club page with a long team name', 'Does the name crowd the stars or the buttons?'], ['club', 'The squad table on a phone', 'Can you read every number without zooming?'], ['games', 'The Games page with lots of games', 'Do the scores and buttons line up from row to row?'], ['games', 'A box score in extra innings', 'Do the innings still fit?'],
    ['watch', 'A game on a small laptop', 'Is anything on top of the players, or on top of another box?'], ['watch', 'The buttons around the game', 'Are any of them touching or overlapping?'], ['league', 'A tournament bracket with long names', 'Do the names stay inside their boxes?'], ['hill', 'The Hill ladder on a phone', 'Is it clear who is next to whom?'], ['hill', 'The Bet Board', 'Can you tell at once what each button does?'],
    ['stats', 'A leaders table', 'Do the headings sit right over their numbers?'], ['cards', 'Your binder with a full page', 'Does each card have the same space around it?'], ['chat', 'Chat on a phone', 'Does the keyboard hide what you type?'], ['sbsn', 'The Community Channel page', 'What would you take off the screen?'],
    ['alerts', 'SB Alerts settings', 'Is it clear what is on and what is off?'], ['look', 'The 2005 Night look', 'Is any writing hard to read on its background?'], ['site', 'The SmallBall.Club front page', 'What is the first thing you see, and should it be?'], ['site', 'The website menus', 'Is anything in the wrong place?']];
  var ST = { new: '📥 Sent', look: '👀 Slip is looking', plan: '👍 Approved', done: '✅ Fixed', no: '🚫 Not this time' }, FL = [['all', 'All'], ['wait', 'Waiting'], ['plan', 'Approved'], ['done', 'Fixed']];
  var $ = function (i) { return document.getElementById(i); }, KEY = '', P = [null, null], S = { area: '', kind: '', f: 'all' }, L = [], PIC = {}, slot = 0, page = 0, busy = false;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; };
  var raw = function (o) { return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); };
  var post = function (o) { return raw(o).then(function (r) { return r.json(); }, function () { return { error: 'Couldn\'t reach SmallBall.Club. Your spot is still here, so try again.' }; }).catch(function () { return { error: 'No answer. Try again in a minute.' }; }); };
  var day = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }, areaNm = function (k) { return (AREAS.filter(function (a) { return a[0] === k; })[0] || ['', '🤷 Somewhere else'])[1]; };
  var fail = function (t) { $('err').textContent = t || ''; };
  function chips(box, list, cur, fn) { box.innerHTML = list.map(function (x) { var on = x[0] === cur; return '<button type="button" data-v="' + esc(x[0]) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(x[1]) + '</button>'; }).join(''); box.onclick = function (e) { var b = e.target.closest('[data-v]'); if (b) { fn(b.dataset.v); var n = box.querySelector('[data-v="' + CSS.escape(b.dataset.v) + '"]'); if (n) n.focus(); } }; }

  // ── The link ──
  function start() {
    var h = location.hash.slice(1); KEY = /^[a-f0-9]{20,40}$/.test(h) ? h : ls('sbc-tidy-link') || ''; if (!KEY) return shut();
    if (location.hash.slice(1) !== KEY) history.replaceState(null, '', '#' + KEY);   // a bookmark or a copied address keeps working
    $('app').hidden = false; $('nolink').hidden = true; load();
  }
  function shut(m) { $('app').hidden = true; $('nolink').hidden = false; if (m) $('nlh').textContent = m; }
  addEventListener('hashchange', start);

  // ── The two pictures. Drawn again here, so nothing hidden in the file (like where it was taken) is sent ──
  function slots() {
    [['How it looks now', 'A screenshot of the spot'], ['Your tidied version', 'If you made one. A sketch is fine']].forEach(function (x, i) {
      var p = P[i], e = $('s' + i); e.className = 'td-slot' + (p ? ' has' : '');
      e.innerHTML = '<b>' + x[0] + '</b>' + (p ? '<img alt="' + x[0] + '" src="' + p + '"><button type="button" class="lk" data-del="' + i + '">Take it off</button>' : '<span>' + x[1] + '</span><button type="button" class="big' + (i ? ' g' : '') + '" data-add="' + i + '">Add a picture</button>' + (matchMedia('(pointer:coarse)').matches ? '' : '<span>or drop it here' + (i === (P[0] ? 1 : 0) ? ', or paste it' : '') + '</span>'));
    });
  }
  $('f').addEventListener('click', function (e) { var b = e.target.closest('[data-add],[data-del]'); if (!b) return; if (b.dataset.del) { P[+b.dataset.del] = null; slots(); return; } slot = +b.dataset.add; $('file').click(); });
  $('file').onchange = function () { var f = $('file').files[0]; $('file').value = ''; if (f) add(f, slot); };
  addEventListener('paste', function (e) { var it = [].slice.call((e.clipboardData || {}).items || []).filter(function (x) { return /^image\//.test(x.type); })[0]; if (!it || $('app').hidden || $('big').open) return; e.preventDefault(); add(it.getAsFile(), P[0] ? 1 : 0); });
  ['dragover', 'dragleave', 'drop'].forEach(function (k) { addEventListener(k, function (e) { if (!e.dataTransfer || [].indexOf.call(e.dataTransfer.types, 'Files') < 0) return; e.preventDefault(); var s = e.target.closest && e.target.closest('.td-slot'); [0, 1].forEach(function (i) { $('s' + i).classList.toggle('over', k === 'dragover' && s === $('s' + i)); }); if (k === 'drop' && e.dataTransfer.files[0] && !$('app').hidden) add(e.dataTransfer.files[0], s ? +s.id.slice(1) : P[0] ? 1 : 0); }); });
  function add(f, i) {
    if (!f || !/^image\//.test(f.type)) return fail('That isn\'t a picture. A PNG or JPG works.'); var u = URL.createObjectURL(f), im = new Image();
    im.onload = function () { P[i] = small(im); URL.revokeObjectURL(u); fail(P[i] ? '' : 'That picture is too big. Crop it to the spot and try again.'); slots(); };
    im.onerror = function () { URL.revokeObjectURL(u); fail('Couldn\'t open that picture. Try a PNG or JPG.'); }; im.src = u;
  }
  // sharp PNG when it's small enough (screenshots are mostly writing), else a JPEG
  function small(im) {
    var k = Math.min(1, 2000 / im.naturalWidth, 2600 / im.naturalHeight), c = document.createElement('canvas'), g, d, q; c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    d = c.toDataURL('image/png'); if (d.length < 1000000) return d; g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    for (q = .9; q > .35; q -= .12) { d = c.toDataURL('image/jpeg', q); if (d.length < 1900000) return d; } return '';
  }

  // ── Send ──
  function form() { chips($('kind'), KINDS.map(function (x) { return [x, x]; }), S.kind, function (v) { S.kind = S.kind === v ? '' : v; form(); }); chips($('area'), AREAS, S.area, function (v) { S.area = v; form(); }); }
  function dev() { var u = navigator.userAgent, m; return { dev: /iPhone|Android.*Mobile/.test(u) ? 'Phone' : /iPad|Android/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'Tablet' : 'Computer', br: (m = /(Edg|Firefox|FxiOS|Chrome|CriOS)\w*\/(\d+)/.exec(u)) ? m[1].replace('Edg', 'Edge').replace('FxiOS', 'Firefox').replace('CriOS', 'Chrome') + ' ' + m[2] : 'Safari', win: innerWidth + ' × ' + innerHeight, scr: screen.width + ' × ' + screen.height, page: 'smallball.club/tidy/' }; }
  $('f').onsubmit = function (e) {
    e.preventDefault(); if (busy) return; var t = $('t').value.trim(), name = $('name').value.trim(), miss = !P[0] ? ['Add a picture of how it looks now.', '[data-add="0"]'] : t.length < 8 ? ['Say what should change, in a few words.', '#t'] : !S.area ? ['Pick where it is.', '#area button'] : name.length < 2 ? ['Put your owner name on it, so we know who to thank.', '#name'] : null;
    if (miss) { fail(miss[0]); document.querySelector(miss[1]).focus(); return; }
    fail(''); busy = true; $('send').disabled = true; $('send').textContent = 'Sending…'; ls('sbc-fb-name', name);
    var pics = [0, 1].filter(function (i) { return P[i]; }).map(function (i) { var im = $('s' + i).querySelector('img'); return { k: i ? 'after' : 'before', b64: P[i], w: im.naturalWidth, h: im.naturalHeight }; });
    post({ do: 'send', ty: 'tidy', k: KEY, t: t, name: name, area: S.area, sev: S.kind, hp: $('hp').value, from: dev(), pics: pics }).then(function (j) {
      busy = false; $('send').disabled = false; $('send').textContent = 'Send this spot'; if (!j.ok) { if (j.link === 0) return shut(j.error); return fail(j.error || 'That didn\'t go through. Try again.'); }
      own(j.id, j.tok); var r = { id: j.id, at: Date.now(), up: Date.now(), st: 'new', area: S.area, sev: S.kind, t: t, name: name, pics: pics.map(function (p) { return { k: p.k, w: p.w, h: p.h }; }), talk: [], mine: 1 }; pics.forEach(function (p, i) { PIC[j.id + i] = Promise.resolve(p.b64); });
      L.unshift(r); P = [null, null]; S.kind = ''; S.f = 'all'; $('t').value = ''; slots(); form(); list(); news('Got it, thanks! Slip will take a look. Your spot is first in the list.'); $('news').scrollIntoView({ block: 'center' });
    });
  };
  // The sender's own spots keep their private token on this device, so they can answer Slip right on the card
  ['input', 'click'].forEach(function (k) { $('f').addEventListener(k, function (e) { if (k === 'input' || e.target.closest('.chips')) fail(''); }); });
  function own(id, tok) { var m = {}; try { m = JSON.parse(ls('sbc-tidy-mine')) || {}; } catch (e) { } if (tok) { m[id] = tok; ls('sbc-tidy-mine', JSON.stringify(m)); } return m[id] || ''; }
  $('list').addEventListener('submit', function (e) {
    e.preventDefault(); var F = e.target, r = L.filter(function (x) { return x.id === F.dataset.say; })[0], i = F.querySelector('input'), t = i.value.trim(), b = F.querySelector('button'); if (!r || t.length < 2) return i.focus(); b.disabled = true;
    post({ do: 'say', id: r.id, tok: own(r.id), t: t }).then(function (j) { b.disabled = false; if (!j.ok) { F.querySelector('.err').textContent = j.error || 'That didn\'t go through. Try again.'; return; } r.talk = r.talk.concat([{ w: 'me', t: t }]); list(); });
  });
  function news(t) { $('news').hidden = !t; $('news').textContent = t || ''; }

  // ── The list ──
  function load() {
    $('list').innerHTML = '<p class="td-p">Loading the list…</p>';
    post({ do: 'tidy', k: KEY }).then(function (j) {
      if (j.link === 0) { ls('sbc-tidy-link', ''); return shut(j.error); } if (!j.ok) { $('list').innerHTML = '<p>' + esc(j.error) + '</p><button type="button" class="big g" id="again">Try again</button>'; $('again').onclick = load; return; }
      ls('sbc-tidy-link', KEY); var sent = L.filter(function (r) { return r.mine && !j.spots.some(function (x) { return x.id === r.id; }); }), was = Number(ls('sbc-tidy-seen')) || 0; L = sent.concat(j.spots);   // the bot's list can run a minute behind
      var N = function (st) { return was ? j.spots.filter(function (r) { return r.st === st && r.up > was; }).length : 0; }, d = N('done'), p = N('plan'), one = function (n, w) { return n + (n === 1 ? ' spot ' : ' spots ') + w; };
      if (d || p) news('Since your last visit: ' + [d ? one(d, 'fixed') : '', p ? one(p, 'approved') : ''].filter(Boolean).join(', ') + '.'); ls('sbc-tidy-seen', String(Date.now())); list(); next();
    });
  }
  var inF = function (r, f) { return f === 'all' || (f === 'wait' ? r.st === 'new' || r.st === 'look' : r.st === f); };
  function list() {
    chips($('flt'), FL.map(function (x) { return [x[0], x[1] + ' ' + L.filter(function (r) { return inF(r, x[0]); }).length]; }), S.f, function (v) { S.f = v; list(); });
    $('list').innerHTML = L.filter(function (r) { return inF(r, S.f); }).map(function (r) {
      return '<article class="td-s"><div class="td-top"><span class="st ' + esc(r.st) + '">' + (ST[r.st] || ST.new) + '</span><b>' + esc(areaNm(r.area)) + '</b>' + (r.sev ? '<span>' + esc(r.sev) + '</span>' : '') + '<span>' + esc(r.name) + ', ' + day(r.at) + '</span></div><p>' + esc(r.t) + '</p>' +
        (r.pics.length ? '<div class="td-two' + (r.pics.length < 2 || r.pics.every(function (p) { return p.w > p.h * 2.2; }) ? ' td-one' : '') + '">' + r.pics.map(function (p, i) { return '<button type="button" data-id="' + esc(r.id) + '" data-n="' + i + '"><span>' + (p.k === 'after' ? 'Tidied' : 'Now') + '</span><i style="aspect-ratio:' + (+p.w || 16) + '/' + (+p.h || 9) + '"><img alt="' + (p.k === 'after' ? 'The tidied version' : 'How it looks now') + '"></i></button>'; }).join('') + '</div>' : '') +
        r.talk.map(function (x) { return '<div class="say' + (x.w === 'me' ? ' me' : '') + '"><b>' + (x.w === 'me' ? esc(r.name) : 'Slip') + '</b>' + esc(x.t) + '</div>'; }).join('') +
        (r.talk.length && r.talk[r.talk.length - 1].w !== 'me' && own(r.id) ? '<form class="td-say" data-say="' + esc(r.id) + '"><input type="text" maxlength="1000" aria-label="Answer Slip" placeholder="Answer Slip"><button class="big g">Send</button><div class="err" role="alert"></div></form>' : '') + '</article>';
    }).join('') || '<p class="td-p">' + (S.f === 'all' ? 'Nothing here yet. Yours can be the first.' : 'None right now.') + '</p>';
    $('list').querySelectorAll('[data-id]').forEach(function (b) { see.observe(b); });
  }
  function pic(id, n) { var k = id + n; if (!PIC[k]) { PIC[k] = raw({ do: 'pic', id: id, n: +n, k: KEY }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(URL.createObjectURL); PIC[k].catch(function () { delete PIC[k]; }); } return PIC[k]; }
  var see = new IntersectionObserver(function (E) { E.forEach(function (e) { if (!e.isIntersecting) return; see.unobserve(e.target); var b = e.target; pic(b.dataset.id, b.dataset.n).then(function (u) { b.querySelector('img').src = u; }, function () { b.querySelector('span').textContent += ' (picture didn\'t load)'; }); }); }, { rootMargin: '300px' });
  // Big picture: flip between now and tidied in the same place
  $('list').onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; var r = L.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!r) return; flip(r, b.dataset.n); $('big').showModal(); };
  function flip(r, n) { chips($('bt'), r.pics.map(function (p, i) { return [String(i), p.k === 'after' ? 'Tidied' : 'Now']; }), String(n), function (v) { flip(r, v); }); $('bi').alt = r.pics[n].k === 'after' ? 'The tidied version' : 'How it looks now'; pic(r.id, n).then(function (u) { $('bi').src = u; }, function () { }); }
  $('bx').onclick = function () { $('big').close(); };

  // ── Where to look next ──
  function next() {
    var n = {}; L.forEach(function (r) { n[r.area] = (n[r.area] || 0) + 1; }); var seen = {}, A = LOOK.map(function (x, i) { var k = seen[x[0]] = (seen[x[0]] || 0) + 1; return [x, (n[x[0]] || 0) + k * 3, (i * 7 + new Date().getDate()) % LOOK.length]; }).sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; });
    $('next').innerHTML = [0, 1, 2].map(function (i) { var x = A[(page * 3 + i) % A.length][0]; return '<div class="td-n"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></div>'; }).join('');
  }
  $('more').onclick = function () { page++; next(); };
  $('name').value = ls('sbc-fb-name') || ''; slots(); form(); next(); start();
})();

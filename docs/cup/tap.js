// 🏆 Keep the Cup in one tap (Benton, Jan 1, 2027: "completely match the hill with ... onetap signups/charges"): sign in, sign up,
// charge, report, declare Revenge and link Discord, on smallball.club/cup/ and in the alerts app.
// The sign-in is the SB Alerts one (sbx-alerts-me), and any email works. The bot (/cup/web) checks it, and the ladder's own sheet decides
// everything; nothing here knows a rule. CupTap(box, { board, app }): app = inside the alerts app, where you are always signed in.
window.CupTap = function (el, o) {
  'use strict';
  o = o || {};
  var BOT = 'https://smallball-bot.bamafan425.workers.dev', B = o.board || null, ME = null, S = null, view = '', msg = null, pend = '', busy = false, pick = null, q = new URLSearchParams(location.search);
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var when = function (t) { return new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); };
  var need = function (n) { return n > 1 ? 'win by ' + n + ' or more' : 'any win'; };
  // The ladder answers in Discord's writing: bold, <t:…> times and links
  var plain = function (s) {
    return esc(String(s || '').replace(/^[✅❌]\s*/, '').replace(/\n-# /g, '\n').replace(/\[([^\]]*)\]\(<[^>]*>\)/g, '$1').replace(/<t:(\d+):\w>/g, function (_, n) { return when(n * 1000); }).replace(/<@\d+>/g, 'you').replace(/\\([*_~`|\\<>\[\]])/g, '$1').replace(/\n> /g, '\n'))
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  };
  if (o.me && o.me.e) ME = { e: o.me.e, k: o.me.k }; else try { ME = JSON.parse(localStorage.getItem('sbx-alerts-me') || 'null'); } catch (e) { }
  if (ME && !(ME.e && ME.k)) ME = null;
  var SENT = window.sbxCodeSent('sim');   // 📱 a phone that reloads the page while they're in their mail still gets the code box (assets/code-sent.js, loaded before this)
  if (!ME && !o.app && SENT.get()) { pend = SENT.get(); view = 'code'; SENT.show('ct-code'); }
  if (!document.getElementById('cuptap-css')) {
    var st = document.createElement('style'); st.id = 'cuptap-css';
    st.textContent = '.cuptap{text-align:left}.cuptap .ct-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}.cuptap label{display:block;margin:10px 0 3px;font-size:14px;font-weight:600}' +
      '.cuptap input,.cuptap select{width:100%;padding:10px 12px;border:1px solid #2a3c66;border-radius:10px;background:#0e1b33;color:#f4ebd9;font:16px Barlow,system-ui,sans-serif}' +
      '.cuptap button,.cuptap a.ct-go{display:inline-block;margin:0;padding:10px 18px;border:1px solid #f2b705;border-radius:10px;background:transparent;color:#f2b705;font:600 16px Barlow,system-ui,sans-serif;cursor:pointer;text-decoration:none}' +
      '.cuptap .ct-main{background:#f2b705;color:#0e1b33}.cuptap a.ct-go{background:#15803d;border-color:#15803d;color:#fff}.cuptap button:disabled{opacity:.55;cursor:default}.cuptap .ct-l{padding:0;border:0;text-decoration:underline;font-size:14px}' +
      '.cuptap .ct-t{display:flex;justify-content:space-between;gap:10px;width:100%;margin-top:8px;text-align:left;color:#f4ebd9;border-color:#2a3c66;background:rgba(244,235,217,.06)}.cuptap .ct-t span:last-child{color:#f2b705;text-align:right;flex:none}.cuptap .ct-t small{display:block;color:#aab5cd;font-weight:400;font-size:14px}' +
      '.cuptap .ct-m{margin-top:10px;padding:10px 12px;border-left:4px solid #15803d;border-radius:8px;background:rgba(244,235,217,.06);overflow-wrap:anywhere}.cuptap .ct-m.bad{border-color:#b3202c}.cuptap .ct-n{color:#aab5cd;font-size:14px;margin:8px 0 0}.cuptap p{margin:0}.cuptap [hidden]{display:none}';
    document.head.appendChild(st);
  }
  el.classList.add('cuptap');
  function send(path, body) {
    return fetch(BOT + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'That didn\'t go through. Check your connection and try again.' }; });
  }
  function ask(act, more) {   // one thing at a time: a second tap while the ladder is answering does nothing
    if (busy || !ME) return; busy = true; msg = null; draw();
    return send('/cup/web', Object.assign({ do: act, email: ME.e, k: ME.k }, more)).then(function (r) {
      busy = false;
      if (r.signin) { ME = null; S = null; view = ''; if (!o.app) try { localStorage.removeItem('sbx-alerts-me'); } catch (e) { } }
      if (r.state) S = r.state;
      if (act !== 'me' || !r.ok) msg = { ok: r.ok, text: r.ok ? r.content : r.error, play: r.play };
      if (r.ok && act !== 'me') { view = ''; pick = null; if (o.changed) o.changed(); }
      draw(); return r;
    });
  }
  var inp = function (id, label, more, val) { return '<label for="ct-' + id + '">' + label + '</label><input id="ct-' + id + '" ' + (more || '') + ' value="' + esc(val || '') + '">'; };
  var val = function (id) { var x = el.querySelector('#ct-' + id); return x ? x.value.trim() : ''; };
  var btn = function (act, text, cls, more) { return '<button type="button" data-ct="' + act + '" class="' + (cls || '') + '"' + (more || '') + (busy ? ' disabled' : '') + '>' + text + '</button>'; };
  function joinForm() {
    var m = S && S.me, no = q.get('club') || '', a = m || {};
    return '<p><b>' + (m ? 'Change your club' : 'Sign up your soccer club') + '</b></p><p class="ct-n">' + (m ? 'You keep your spot.' : 'One club per owner. You start at the bottom and can charge right away. Your soccer club number is not your baseball one: it\'s at the end of your soccer club page\'s address.') + '</p>' +
      inp('no', 'Soccer club number', 'inputmode="numeric" maxlength="8" placeholder="like 1008"', no.replace(/\D/g, '') || a.no) + inp('club', 'Soccer club name', 'maxlength="60"', q.get('clubname') || a.club) +
      inp('owner', 'Your SmallBall owner name', 'maxlength="60"', a.owner) + inp('name', 'Your name on the ladder (your Discord name)', 'maxlength="40"', a.name) +
      '<div class="ct-b">' + btn('join', busy ? 'Sending…' : m ? 'Save' : 'Sign up', 'ct-main one-main') + btn('back', 'Cancel') + '</div>';
  }
  function draw() {
    var h = '', m = S && S.me, keep = {};
    [].forEach.call(el.querySelectorAll('input,select'), function (x) { keep[x.id] = x.value; });
    var out = msg ? '<div class="ct-m' + (msg.ok ? '' : ' bad') + '" role="status">' + plain(msg.text) + (msg.play && /^https:\/\/play\.smallball\.com\//.test(msg.play) ? '<div class="ct-b"><a class="ct-go" href="' + esc(msg.play) + '" target="_blank" rel="noopener">▶ Start the match</a></div><p class="ct-n">Press <b>Play an exhibition</b> on their club page.</p>' : '') + '</div>' : '';
    if (!ME) {
      if (o.app) { el.innerHTML = out; return; }
      h = view === 'code' ? '<p><b>Check your email</b></p><p class="ct-n">We sent a code to ' + esc(pend) + '.</p>' + inp('code', 'Your code', 'autocomplete="one-time-code" maxlength="12"') + '<div class="ct-b">' + btn('verify', busy ? 'Checking…' : 'Sign in', 'ct-main one-main') + btn('back', 'Use another email') + '</div>'
        : '<p><b>' + (B && B.phase === 'signup' ? 'Sign up here' : 'Sign up or charge here') + '</b></p>' + inp('email', 'Your email', 'type="email" autocomplete="email" maxlength="120"', '') + '<div class="ct-b">' + btn('login', busy ? 'Sending…' : 'Email me a code', 'ct-main one-main') + '</div><p class="ct-n">It\'s the same sign-in as SB Alerts. Any email works, and it never shows on the ladder.</p>';
    } else if (!S) h = '<p class="ct-n">' + (busy ? 'Looking up your club…' : '') + '</p>' + (busy ? '' : '<div class="ct-b">' + btn('again', 'Try again') + '</div>');
    else if (view === 'join') h = joinForm();
    else if (view === 'report') h = '<p><b>Report a score</b></p><p class="ct-n">' + (S.auto ? 'You usually don\'t need this: results post by themselves. Use it if yours hasn\'t shown up an hour after the match ended.' : 'Report it once the match has been shown to the end.') + '</p>' + inp('match', 'Match number (the end of the match\'s web address)', 'inputmode="numeric" maxlength="12"') + inp('my', 'My goals', 'inputmode="numeric" maxlength="2"') + inp('their', 'Their goals', 'inputmode="numeric" maxlength="2"') + '<div class="ct-b">' + btn('report', busy ? 'Sending…' : 'Report it', 'ct-main one-main') + btn('back', 'Cancel') + '</div>';
    else if (view === 'link') h = '<p><b>Link Discord</b></p><p class="ct-n">In Discord, press <b>My club</b> on the Keep the Cup buttons (or type /cup), then <b>Link my email</b>. Type the code it gives you here.</p>' + inp('link', 'Link code', 'maxlength="12" autocapitalize="characters"') + '<div class="ct-b">' + btn('link', busy ? 'Linking…' : 'Link', 'ct-main one-main') + btn('back', 'Cancel') + '</div>';
    else if (pick) h = '<p>Charge <b>' + esc((pick.rank ? '#' + pick.rank + ' ' : 'the Cup Holder, ') + pick.name) + '</b> (' + esc(pick.club) + ')?</p><p class="ct-n">You need ' + need(pick.need) + '. Once you charge, the clock is running: start the match right after.</p><div class="ct-b">' + btn('charge', busy ? 'Charging…' : '⚔️ Charge', 'ct-main one-main') + btn('back', 'Cancel') + '</div>';
    else if (!m) h = '<p>You aren\'t on the ladder yet.</p><div class="ct-b">' + btn('v-join', 'Sign up my club', 'ct-main one-main') + btn('v-link', 'I signed up in Discord') + '</div>';
    else {
      h = '<p><b>' + esc(m.club) + '</b> · ⚽ #' + esc(m.no) + ' · ' + (m.rank === null ? 'signed up' : m.rank === 0 ? 'you hold the Cup' : 'you are #' + m.rank) + '</p>';
      var x = S.open;
      if (S.revenge) h += '<div class="ct-m">🔥 You have a Revenge match: ' + need(S.revenge.need) + ' takes the Cup back. Declare it by ' + esc(when(S.revenge.until)) + '.<div class="ct-b">' + btn('revenge', busy ? 'Sending…' : 'Declare Revenge', 'ct-main one-main') + '</div></div>';
      if (x) h += '<p class="ct-n">' + (x.type === 'Final' ? 'Your match for the first Cup is against ' : x.mine ? 'You charged ' : 'You have been charged by ') + '<b>' + esc(x.name) + '</b> (' + esc(x.club) + '). ' + (x.status === 'Open' ? (x.type === 'Final' ? 'Either of you starts it' : x.mine ? 'You start it' : 'They start it') + ' by ' + esc(when(x.by)) + '.' : x.status === 'Review' ? 'It\'s with the commish.' : 'The result is on its way.') + '</p>' +
        '<div class="ct-b">' + (x.status === 'Open' && (x.mine || x.type === 'Final') && !(msg && msg.play) ? '<a class="ct-go" href="' + esc(x.play) + '" target="_blank" rel="noopener">▶ Start the match</a>' : '') + (x.status === 'Review' ? '' : btn('v-report', 'Report a score', 'ct-l')) + '</div>';
      else if (S.targets.length) h += '<p class="ct-n">Tap a club to charge it:</p>' + S.targets.map(function (t, i) { return btn('pick', '<span>' + (t.rank ? '#' + t.rank : '🏆 The Cup') + ' · ' + esc(t.name) + '<small>' + esc(t.club) + '</small></span><span>' + need(t.need) + '</span>', 'ct-t', ' data-i="' + i + '"'); }).join('');
      else if (m.rank !== null && m.rank !== 0) h += '<p class="ct-n">' + esc(S.why) + '</p>';
      h += '<div class="ct-b">' + (x ? '' : btn('v-join', 'Change my club', 'ct-l')) + (m.linked ? '' : btn('v-link', 'Link Discord', 'ct-l')) + (o.app ? '' : btn('out', 'Sign out', 'ct-l')) + '</div>';
    }
    el.innerHTML = (view || pick ? '' : out) + h + (view || pick ? out : '');
    Object.keys(keep).forEach(function (id) { var y = el.querySelector('#' + id); if (y && keep[id]) y.value = keep[id]; });
  }
  el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { var b = el.querySelector('.ct-main'); if (b) { e.preventDefault(); b.click(); } } });
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ct]'), a = b && b.getAttribute('data-ct'), em; if (!a || busy) return;
    if (a === 'back') { if (view === 'code') SENT.clear(); view = ''; pick = null; msg = null; draw(); }
    else if (a.indexOf('v-') === 0) { view = a.slice(2); msg = null; draw(); var f = el.querySelector('input'); if (f) f.focus(); }
    else if (a === 'pick') { pick = S.targets[Number(b.getAttribute('data-i'))]; msg = null; draw(); }
    else if (a === 'again') ask('me');
    else if (a === 'out') { ME = null; S = null; msg = null; try { localStorage.removeItem('sbx-alerts-me'); } catch (x) { } draw(); }
    else if (a === 'login') {
      em = val('email'); if (!em) return; busy = true; msg = null; draw();
      send('/league/web', { city: 'alerts:', do: 'simlogin', for: 'cup', email: em }).then(function (r) { busy = false; if (r.ok) { pend = em; SENT.set(em); view = 'code'; } else msg = { text: r.error }; draw(); var c = el.querySelector('#ct-code'); if (c) c.focus(); });
    } else if (a === 'verify') {
      em = val('code'); if (!em) return; busy = true; msg = null; draw();
      send('/league/web', { city: 'alerts:', do: 'verify', email: pend, code: em }).then(function (r) { busy = false; if (!r.ok || !r.k) { if (SENT.over(r.error)) view = ''; msg = { text: r.error || 'That code didn\'t work.' }; draw(); return; } SENT.clear(); ME = { e: r.email, k: r.k }; view = ''; try { localStorage.setItem('sbx-alerts-me', JSON.stringify(ME)); } catch (x) { } first(); });
    } else if (a === 'join') ask('join', { no: val('no'), club: val('club'), owner: val('owner'), name: val('name') });
    else if (a === 'charge') ask('charge', { no: pick.no });
    else if (a === 'report') ask('report', { match: val('match'), my: val('my'), their: val('their') });
    else if (a === 'revenge') ask('revenge');
    else if (a === 'link') ask('link', { code: val('link') });
  });
  function first() { return ask('me').then(function (r) { if (r.ok && S && !S.me && q.get('club') && !o.app) { view = 'join'; draw(); } return r; }); }   // ?club=1008&clubname=… (from the Club Kit) opens the sign-up filled in
  draw();
  return { start: function () { return ME ? first() : Promise.resolve(null); }, state: function () { return S; }, board: function (d) { B = d; } };
};
// Is one tap on yet? (the sheet has to be connected to the bot first)
window.CupTap.open = function () { return fetch('https://smallball-bot.bamafan425.workers.dev/cup/web').then(function (r) { return r.json(); }).then(function (r) { return !!r.open; }).catch(function () { return false; }); };

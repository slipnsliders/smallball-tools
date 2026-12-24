/* 📝 "What cards do you like most?" on the card pages (Benton, Dec 24, 2026: "Make a specific special feedback card pack for feedback on the cards
   system. And in that spot mention giving feed back all through the club kits give you different packs and you can collect the whole set. Ever growing
   set"). A tap on a picture counts right there ("When clicking on the which card you like it goes to feedback form. Weird flow"): on or off, as many as
   they like, saved by itself (POST /feedback do:'likes', one set per device, localStorage "sbc-cards-like"). Saying why is a link after that; only that,
   through the feedback form, earns a pack.
   Once answered it's gone, on every card page ("Which cards do you like need to disappear after answering"): Done, the ✕, or picking some and leaving.
   Signed in, it's gone on their other devices too (/cards do:'liked'). They can still change their picks on the feedback form.
   Add it to a card page: <div id="sbk-ask"></div> where it goes, and <script src="…/cards/ask.js?v=4" defer></script>.
   The packs: fbPack() in discord-bot/worker.js. The set: scripts/crew-cards.mjs. */
(function () {
  var box = document.getElementById('sbk-ask'), root = new URL('.', document.currentScript.src).href; if (!box || window.parent !== window) return;
  var st = document.createElement('style'), Q = 'Which cards do you like most, and why?', crew = [], API = 'https://smallball-bot.bamafan425.workers.dev/feedback', me = load(), tm = 0, busy = false, fresh = [], why = '', gone = false;
  st.textContent = '#sbk-ask[hidden]{display:none!important}#sbk-ask{display:block;position:relative;margin:30px 0;padding:18px;border-radius:16px;background:#1c2f66;border:2px solid #6db3ff;color:#fff;font:400 16px/1.45 Barlow,system-ui,sans-serif;text-align:left}#sbk-ask *{box-sizing:border-box}#sbk-ask h2{margin:0 40px 4px 0;font:400 24px/1.15 "Alfa Slab One",Bungee,serif;color:#ffe066;text-align:left}#sbk-ask p{margin:0 0 12px;color:#e8f0ff}#sbk-ask p b{color:#fff}' +
    '#sbk-ask .sbk-set{display:flex;align-items:center;gap:18px;margin-top:16px;padding-top:14px;border-top:2px solid #35508f}#sbk-ask .sbk-fan{flex:none;display:flex;padding:6px 0 6px 6px}#sbk-ask .sbk-fan img{display:block;width:118px;height:104px;border-radius:8px;border:3px solid #f2b705;box-shadow:0 5px 12px rgba(0,0,0,.45);object-fit:cover;object-position:top}#sbk-ask .sbk-fan img+img{margin-left:-40px}#sbk-ask .sbk-fan img:nth-child(1){transform:rotate(-7deg)}#sbk-ask .sbk-fan img:nth-child(3){transform:rotate(7deg)}' +
    '#sbk-ask .sbk-set p{margin:0 0 8px}#sbk-ask .sbk-a{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}#sbk-ask .sbk-a button,#sbk-ask .sbk-a a{all:unset;cursor:pointer;color:#ffe066;font-weight:700;text-decoration:underline;padding:8px 0}#sbk-ask .sbk-a :focus-visible{outline:3px solid #fff}#sbk-ask .sbk-ty{margin-top:12px}#sbk-ask .sbk-ty:empty{display:none}#sbk-ask .sbk-ty p{margin:0}#sbk-ask .sbk-ty form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 0}#sbk-ask .sbk-ty input{all:unset;box-sizing:border-box;flex:1 1 170px;max-width:260px;min-height:44px;background:#fff;color:#0e1b33;border-radius:8px;padding:8px 12px;font:400 16px Barlow,system-ui,sans-serif}#sbk-ask .sbk-ty input::placeholder{color:#5b6680}#sbk-ask .sbk-ty input:focus-visible{outline:3px solid #6db3ff}#sbk-ask .sbk-ty .sbk-go{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:9px 26px;border-radius:999px;background:#f2b705;color:#0e1b33;font-weight:700;text-align:center}#sbk-ask .sbk-ty .sbk-go:hover{background:#ffe066}#sbk-ask .sbk-ty .sbk-go:focus-visible,#sbk-ask .sbk-x:focus-visible{outline:3px solid #fff}#sbk-ask .sbk-x{all:unset;box-sizing:border-box;position:absolute;right:6px;top:6px;width:44px;height:44px;display:grid;place-items:center;cursor:pointer;color:#e8f0ff;font:700 20px/1 Barlow,system-ui,sans-serif;border-radius:8px}#sbk-ask .sbk-x:hover{color:#ffe066}#sbk-ask .sbk-bye{margin:0;outline:0}#sbk-ask.sbk-out{overflow:hidden;box-sizing:border-box;transition:all .35s ease;opacity:0;height:0!important;margin:0;padding:0;border-width:0}#sbk-ask .sbk-ok i::after{content:"Saved";position:absolute;left:0;right:0;bottom:0;padding:4px;background:#3fa34d;color:#fff;font:700 14px/1.2 Barlow,system-ui,sans-serif;text-align:center}#sbk-ask .sbk-no i::after{content:"Not saved";position:absolute;left:0;right:0;bottom:0;padding:4px;background:#c8102e;color:#fff;font:700 14px/1.2 Barlow,system-ui,sans-serif;text-align:center}@media(max-width:560px){#sbk-ask{padding:14px}#sbk-ask .sbk-set{flex-direction:column;align-items:flex-start;gap:10px}}';
  document.head.appendChild(st); box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Feedback about the cards');
  function hex() { var a = crypto.getRandomValues(new Uint8Array(16)); return [].map.call(a, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function load() { var o = null; try { o = JSON.parse(localStorage.getItem('sbc-cards-like')); } catch (e) { } o = o && Array.isArray(o.on) ? o : { on: [] }; if (!/^[a-f0-9]{32}$/.test(o.tok || '')) o.tok = hex(); return o; }   // {tok, on: picks, sent: what the bot has, done: put away, syn: their sign-in knows}
  function keep() { try { localStorage.setItem('sbc-cards-like', JSON.stringify(me)); } catch (e) { } }
  function nameOf() { try { return localStorage.getItem('sbc-fb-name') || ''; } catch (e) { return ''; } }
  function sig() { return me.on.slice().sort().join() + '|' + nameOf(); }
  function answered() { return !!(me.done || me.on.length); }
  function signed() { try { var o = JSON.parse(localStorage.getItem('sbx-alerts-me')); return o && o.e && o.k ? o : null; } catch (e) { return null; } }
  function binder(o) { var s = signed(), ab = window.AbortController && new AbortController(), t = setTimeout(function () { if (ab) ab.abort(); }, 8000); return fetch(API.replace('/feedback', '/cards'), { method: 'POST', keepalive: true, signal: ab && ab.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ do: 'liked', email: s.e, k: s.k }, o)) }).then(function (r) { clearTimeout(t); return r.json(); }); }
  // signed in: their other devices know it's answered
  function sync() { var s = (answered() ? 1 : 0) + me.on.slice().sort().join(); if (!signed() || me.syn === s || (!answered() && !me.syn)) return; binder({ set: 1, done: answered() ? 1 : 0, likes: me.on, tok: me.tok }).then(function (j) { if (j.ok) { me.syn = s; keep(); } }).catch(function () { }); }
  // put it away for good. thx = say thanks first
  function bye(thx) {
    if (gone) return; gone = true; me.done = 1; save(1); sync(); if (!thx) { box.hidden = true; return; }
    box.innerHTML = '<p class="sbk-bye" tabindex="-1"><b>✓ Thanks! That helps us pick what to make next.</b> Changed your mind? Your picks are on the 📝 Feedback form, under Cards.</p>'; var p = box.firstChild, r = box.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 90) box.scrollIntoView({ block: 'center' }); p.focus({ preventScroll: true });
    setTimeout(function () { box.style.height = box.offsetHeight + 'px'; box.offsetHeight; box.classList.add('sbk-out'); setTimeout(function () { box.hidden = true; }, 400); }, 4000);
  }
  function mark(cls) { if (gone) return; fresh.splice(0).forEach(function (k) { var b = box.querySelector('[data-lk="' + k + '"]'); if (!b || (cls === 'sbk-ok' && me.on.indexOf(k) < 0)) return; b.classList.remove('sbk-ok', 'sbk-no'); b.classList.add(cls); setTimeout(function () { b.classList.remove(cls); }, 1500); }); }
  // a moment after the last tap, so a few quick ones are one trip; whatever didn't get through goes with the next tap or visit
  function save(now) {
    clearTimeout(tm); tm = 0; keep(); if (!now) { tm = setTimeout(function () { save(1); }, 500); return; }
    var s = sig(); if (busy || s === (me.sent || '|' + nameOf())) { if (!busy) { mark('sbk-ok'); thanks(); } return; } busy = true;
    fetch(API, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'likes', tok: me.tok, name: nameOf(), likes: me.on }) }).then(function (r) { return r.json(); }).then(function (j) {
      busy = false; if (!j.ok) throw new Error(j.error || ''); me.sent = s; keep(); sync(); why = ''; if (sig() !== s) return save(1); mark('sbk-ok'); thanks();
    }).catch(function (e) { busy = false; why = /^[A-Z].*\.$/.test(e.message) ? e.message : 'That didn\'t save. Check your connection and tap again.'; mark('sbk-no'); thanks(); });
  }
  function thanks() {
    if (gone) return; var el = box.querySelector('.sbk-ty'), n = me.on.length, i = el.querySelector('input'), was = i ? i.value : ''; if (i && document.activeElement === i && !why) return;   // typing their name: leave it be
    if (why) { el.innerHTML = '<p></p>'; el.firstChild.textContent = why; return; } if (!n || me.sent !== sig()) { el.innerHTML = ''; return; }
    el.innerHTML = '<p><b>✓ ' + n + ' picked and saved.</b> Tap one again to take it off.</p><form>' + (nameOf() ? '' : '<input maxlength="40" autocomplete="nickname" aria-label="Your owner name" placeholder="Owner name (optional)">') + '<button class="sbk-go">Done</button></form><div class="sbk-a"><button type="button" data-why>Want to say why?</button></div>';
    el.querySelector('[data-why]').onclick = function () { name(); form(me.on); bye(); }; i = el.querySelector('input'); if (i) i.value = was; el.querySelector('form').onsubmit = function (e) { e.preventDefault(); name(); bye(1); };
    function name() { var v = i ? i.value.trim() : ''; if (v.length > 1) try { localStorage.setItem('sbc-fb-name', v); } catch (x) { } }
  }
  addEventListener('pagehide', function () { if (tm && me.sent !== sig()) save(1); });
  addEventListener('storage', function (e) { if (e.key === 'sbc-fb-name' && me.on.length) save(1); if (e.key === 'sbc-cards-like') { me = load(); if (me.done) { gone = true; box.hidden = true; save(1); sync(); } } });   // they put their name on the form: it goes on the taps too, so nobody counts twice
  function form(L, q) { if (window.SBFeedback) SBFeedback.open({ q: q || Q, area: 'cards', likes: L.slice() }); else location.href = new URL('../feedback/?area=cards' + (L.length ? '&likes=' + L.join() : '') + '&from=' + encodeURIComponent(location.href), root).href; }
  function paint() {
    var no = false; try { no = localStorage.getItem('sbc-fb-nocards') === '1'; } catch (e) { }   // said no thanks to card packs: just the question
    box.hidden = false; box.innerHTML = '<h2>Which cards do you like most?</h2><p>Tap all the ones you like. It helps us pick what to make next.</p><button type="button" class="sbk-x" aria-label="Put this question away">✕</button><div data-tiles></div><div class="sbk-ty" role="status"></div>' +
      '<div class="sbk-set"><div class="sbk-fan" aria-hidden="true">' + [1, 22, 23].map(function (n) { return '<img src="' + new URL('img/crew/fb-' + (n < 10 ? '0' : '') + n + '.webp', root).href + '" alt="" loading="lazy">'; }).join('') + '</div><div>' +
      (no ? '' : '<p>🎁 Say why and you earn the <b>Card Critic pack</b>, with cards no other pack has.</p><p>Every part of the Club Kit has its own card too. Send 📝 Feedback from the trainer, a game or the Hill, and <b>collect the whole set</b>: <span id="sbk-n">' + (crew.length || '') + '</span> cards so far, and it keeps growing. One pack a ' + (Date.now() < 1798866000000 ? 'day' : 'week') + '.</p>') +
      '<div class="sbk-a"><button type="button" data-say>Something else about the cards</button><a href="' + new URL('./#set=feedback', root).href + '">See the Feedback Crew set</a></div></div></div>';
    me.on = me.on.filter(function (k) { return SBCLikes.name[k]; }); SBCLikes.draw(box.querySelector('[data-tiles]'), me.on, function (on, k) { if (fresh.indexOf(k) < 0) fresh.push(k); why = ''; save(); }); if (me.sent) save(1); box.querySelector('.sbk-x').onclick = function () { bye(); }; box.querySelector('[data-say]').onclick = function () { form([], 'What would make the cards better?'); };
  }
  function go() { paint(); fetch(new URL('sets.json', root)).then(function (r) { return r.json(); }).then(function (d) { crew = (d.sets.filter(function (s) { return s.id === 'feedback'; })[0] || { cards: [] }).cards; var n = document.getElementById('sbk-n'); if (n) n.textContent = crew.length || 'dozens of'; }).catch(function () { }); }
  function show() { if (window.SBCLikes) return go();  var s = document.createElement('script'); s.src = root + 'likes.js?v=2'; s.onload = go; document.head.appendChild(s); }
  box.hidden = true;
  if (answered()) { gone = true; me.done = 1; save(1); sync(); return; }   // answered before: whatever didn't get through goes now
  var seen = false; try { seen = sessionStorage.getItem('sbc-cards-asked') === '1'; } catch (e) { }
  if (!signed() || seen) return show();
  binder({}).then(function (j) { if (j.ok && j.done) { gone = true; me = { on: j.likes || [], tok: j.tok || me.tok, done: 1 }; me.sent = sig(); me.syn = '1' + me.on.slice().sort().join(); keep(); return; } if (j.ok) try { sessionStorage.setItem('sbc-cards-asked', '1'); } catch (e) { } show(); }).catch(show);
})();

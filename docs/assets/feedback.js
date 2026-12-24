/* 📝 Feedback tab for SmallBall.Club pages (sitebar.js loads it): a small tab on the right edge opens the form
   (feedback/) in a panel, tells it which page you're on and takes the screenshot of what's behind the panel.
   The Club Kit has its own copy of this (kit.js fbOpen). Phones use the menu links instead of the tab. */
(function () {
  if (window.SBFeedback || window.parent !== window) return;
  var me = document.currentScript, root = me ? me.src.replace(/assets\/feedback\.js.*$/, '') : '/', site = new URL(root, location.href).origin, panel = null, topic = '', more = {};
  if (location.href.indexOf(root + 'feedback/') === 0) return;
  var st = document.createElement('style');
  st.textContent = '#sbc-fb-tab{position:fixed;right:0;top:46%;z-index:90;transform:rotate(-90deg) translate(0,-100%);transform-origin:100% 0;margin:0;border:0;background:#f4ebd9;color:#0e1b33;font:700 15px/1 Barlow,system-ui,sans-serif;padding:9px 14px 10px;border-radius:10px 10px 0 0;border-bottom:4px solid #c8102e;box-shadow:0 0 16px rgba(0,0,0,.4);cursor:pointer;width:auto;min-height:0}#sbc-fb-tab:hover{background:#fff;padding-bottom:15px}#sbc-fb-tab:focus-visible{outline:3px solid #f2b705}#sbc-fb-rt{position:fixed;right:0;bottom:calc(54% + 9px);z-index:90;box-sizing:border-box;width:250px;padding:12px 12px 10px 14px;background:#0e1b33;color:#f4ebd9;border:2px solid #2a3d66;border-right:0;border-radius:12px 0 0 12px;box-shadow:0 0 16px rgba(0,0,0,.4);font:500 14px/1.35 Barlow,system-ui,sans-serif;text-align:left}#sbc-fb-rt b{display:block;font:700 16px/1.25 Barlow,system-ui,sans-serif;color:#fff;margin:0}#sbc-fb-rt small{display:block;margin:3px 0 0;font:500 14px/1.35 Barlow,system-ui,sans-serif;color:#ffd166}#sbc-fb-rt p{display:flex;flex-wrap:wrap;gap:6px;margin:9px 0 0}#sbc-fb-rt button{margin:0;border:2px solid #2a3d66;background:#16264a;color:#f4ebd9;border-radius:999px;min-height:36px;width:auto;padding:0 11px;font:700 14px/1.1 Barlow,system-ui,sans-serif;cursor:pointer}#sbc-fb-rt button:is([data-r=up],[data-r=down]){width:52px;padding:0;font-size:19px}#sbc-fb-rt button:hover{border-color:#f2b705}#sbc-fb-rt button.on{background:#f2b705;border-color:#f2b705;color:#1b1400}#sbc-fb-rt button:focus-visible{outline:3px solid #f2b705}#sbc-fb-rt input{flex:1 1 90px;min-width:0;width:90px;box-sizing:border-box;height:36px;margin:0;padding:0 10px;border:2px solid #2a3d66;border-radius:8px;background:#fff;color:#111;font:500 16px/1 Barlow,system-ui,sans-serif}#sbc-fb-rt:not(.big){bottom:54%;width:auto;padding:5px 3px 3px;background:#f4ebd9;border:0;border-right:4px solid #c8102e;border-radius:10px 0 0 0;box-shadow:0 0 16px rgba(0,0,0,.4);clip-path:inset(-20px 0 0 -20px)}#sbc-fb-rt:not(.big) button{display:block;width:32px;height:32px;min-height:0;padding:0;border:0;background:none;color:#0e1b33;font-size:19px;line-height:1.25}#sbc-fb-rt:not(.big) button[data-r=show]{height:auto}#sbc-fb-rt:not(.big) button:hover{background:#fff}#sbc-fb-lit{position:fixed;z-index:89;pointer-events:none;box-sizing:border-box;border:3px solid #f2b705;border-radius:14px;box-shadow:0 0 22px rgba(242,183,5,.6)}#sbc-fb-lit[hidden]{display:none}@media(max-width:820px),print{#sbc-fb-tab,#sbc-fb-rt,#sbc-fb-lit{display:none}}' +
    '#sbc-fb{position:fixed;right:0;top:0;bottom:0;z-index:2147483000;width:min(500px,100vw);background:#0e1b33;box-shadow:-12px 0 40px rgba(0,0,0,.5);transition:transform .28s cubic-bezier(.2,.8,.2,1)}#sbc-fb.out{transform:translateX(105%)}#sbc-fb.snap{visibility:hidden;transition:none}#sbc-fb iframe{width:100%;height:100%;border:0;display:block}@media(prefers-reduced-motion:reduce){#sbc-fb{transition:none}}';
  document.head.appendChild(st);
  function say(o) { var f = panel && panel.firstChild; if (f && f.contentWindow) { o.sbfb = 1; f.contentWindow.postMessage(o, site); } }
  function close() { var p = panel; if (!p) return; panel = null; p.className = 'out'; setTimeout(function () { p.remove(); }, 300); tab.focus(); thumbs(); }
  function open(q) {   // q = a question to put on top of the form (a page's own button), or { q, area, likes } from the card pages (cards/ask.js)
    if (panel) return; more = q && Array.isArray(q.likes) ? q : {}; topic = typeof q === 'string' ? q : more.q || ''; panel = document.createElement('div'); panel.id = 'sbc-fb'; panel.className = 'out'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Feedback');
    var f = document.createElement('iframe'); f.title = 'Feedback'; f.src = root + 'feedback/?in=site'; panel.appendChild(f); document.body.appendChild(panel);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (panel) panel.className = ''; }); });
  }
  function snap() {
    var p = panel, ms = null; if (!p) return;
    navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' }).then(function (m) {
      ms = m; p.className = 'snap'; var v = document.createElement('video'); v.muted = true; v.srcObject = m;
      return v.play().then(function () { return new Promise(function (r) { setTimeout(r, 500); }); }).then(function () { var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); say({ do: 'shot', data: c.toDataURL('image/jpeg', .93) }); });
    }).catch(function () { say({ do: 'shot', why: 'No picture taken. You can paste or add one instead.' }); }).then(function () { if (ms) ms.getTracks().forEach(function (t) { t.stop(); }); p.className = ''; });
  }
  addEventListener('message', function (e) {
    var d = e.data; if (!panel || e.source !== panel.firstChild.contentWindow || e.origin !== site || !d || d.sbfb !== 1) return;
    if (d.do === 'ready') say({ do: 'ctx', from: { page: location.href.replace(/#(?!\/).*$/, ''), title: document.title, win: innerWidth + ' × ' + innerHeight }, snap: !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !matchMedia('(pointer:coarse)').matches, topic: topic, area: more.area || '', likes: more.likes, ask: window.SBRate ? SBRate.queue(location.href) : null }), topic = '';
    else if (d.do === 'close') close(); else if (d.do === 'wide') panel.style.width = d.on ? '100vw' : ''; else if (d.do === 'snap') snap();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  var tab = document.createElement('button'); tab.id = 'sbc-fb-tab'; tab.type = 'button'; tab.textContent = '📝 Feedback'; tab.onclick = open; document.body.appendChild(tab);
  // 👍 👎 on the tab (feedback/rate.js knows which page is what). A press opens a short walk: the page as a whole, then its parts, one at a time, each lit up
  // on the page. A vote makes a question go away for good (Slip, Dec 23 and 24); Skip = not this visit. The first vote asks for your owner name right there.
  var at = '', walk = false, fin = 0, tm = 0, held = 0, lit = '', ring = null;
  function nameOf() { try { return localStorage.getItem('sbc-fb-name') || ''; } catch (x) { return ''; } }
  function skips() { try { return JSON.parse(sessionStorage.getItem('sbc-fb-skip') || '[]'); } catch (x) { return []; } }
  function spot(q) { if (!q || !q.h) return null; var h = [].filter.call(document.querySelectorAll('h2,h3'), function (e) { return q.h.test(e.textContent.trim()) && e.getClientRects().length; })[0]; var c = h && h.closest('section,.card'); return !h ? null : c && c.querySelectorAll('h2,h3').length < 3 && c.offsetHeight < innerHeight * 2 ? c : h; }
  function box(e) { var a = e.getBoundingClientRect(), n = /^H[23]$/.test(e.tagName) && e.nextElementSibling, b = n && n.getClientRects().length ? n.getBoundingClientRect() : a; return { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: a.top, bottom: Math.max(a.bottom, b.bottom) }; }   // a heading goes with what is right under it
  function here() { return window.SBRate ? SBRate.queue(location.href).filter(function (q) { return q.w || spot(q); }) : []; }
  function light(q) {
    var e = spot(q); if (!e) { if (ring) ring.remove(); ring = null; lit = ''; return; }
    if (lit !== q.id) { lit = q.id; var b = box(e); if (b.top < 70 || b.bottom > innerHeight - 40) scrollBy({ top: b.top - (b.bottom - b.top > innerHeight * .6 ? 150 : (innerHeight - b.bottom + b.top) / 2), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
    if (!ring) { ring = document.createElement('div'); ring.id = 'sbc-fb-lit'; ring.setAttribute('aria-hidden', 'true'); document.body.appendChild(ring); var me = ring; (function run() { if (ring !== me) return; var t = spot(me.q); if (t) { var r = box(t), T = Math.max(3, r.top - 6), L = Math.max(3, r.left - 6); me.style.cssText = 'left:' + L + 'px;top:' + T + 'px;width:' + (Math.min(innerWidth - 3, r.right + 6) - L) + 'px;height:' + (Math.min(innerHeight - 3, r.bottom + 6) - T) + 'px'; me.hidden = r.bottom < 10 || r.top > innerHeight - 10; } requestAnimationFrame(run); })(); }
    ring.q = q;
  }
  function thumbs() {
    var R = window.SBRate; if (!R) return; var Q = here(), V = R.get().r, sk = skips(), el = document.getElementById('sbc-fb-rt'), left = Q.filter(function (x) { return !V[x.id] && sk.indexOf(x.id) < 0; }), next = left[0], es = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
    var q = walk && (Q.filter(function (x) { return x.id === at && V[at]; })[0] || next), o = q && q.id === at && V[q.id]; if (!q) { walk = false; at = ''; } light(q);
    if (!q && !next && !(fin && Q.length)) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'sbc-fb-rt'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Rate this page'); document.body.appendChild(el);
      var later = function (ms) { clearTimeout(tm); tm = setTimeout(function () { var i = el.querySelector('input'); if (i || (el.matches(':hover') && !fin && held < 4)) { held++; return later(1500); } if (fin) { fin = 0; thumbs(); } else go(); }, ms); };
      var go = function () { clearTimeout(tm); at = ''; held = 0; var r = R.get().r, L = here(), s = skips(); if (!L.some(function (x) { return !r[x.id] && s.indexOf(x.id) < 0; })) { walk = false; fin = 1; later(5000); } thumbs(); };
      var vote = function (id, w, n) { R.set(id, R.tap(w === 'up' || w === 'down' ? null : R.get().r[id], w, n)); R.send(nameOf(), { ed: 'website' }); at = id; held = 0; later(w === 'up' || w === 'down' ? 3500 : 1800); thumbs(); };
      var save = function () { var i = el.querySelector('input'), v = i ? i.value.trim() : ''; if (v.length < 2) { if (i) i.focus(); return; } try { localStorage.setItem('sbc-fb-name', v); } catch (x) { } R.send(v, { ed: 'website' }); later(3500); thumbs(); };
      el.onkeydown = function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); save(); } };
      el.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return; var w = b.dataset.r, id = el.dataset.id, n = el.dataset.n;
        if (!walk) { var q0 = here()[0]; walk = true; fin = 0; if (w !== 'show' && q0) vote(q0.id, w, q0.n); else thumbs(); }
        else if (w === 'next') go(); else if (w === 'name') save(); else if (w === 'x') { clearTimeout(tm); walk = false; at = ''; thumbs(); }
        else if (w === 'skip') { try { sessionStorage.setItem('sbc-fb-skip', JSON.stringify(skips().concat(id))); } catch (x) { } go(); }
        else if (w === 'why') { clearTimeout(tm); walk = false; at = ''; thumbs(); open('What would make ' + n + ' better?'); }
        else vote(id, w, n);
        var f = el.isConnected && (el.querySelector('[data-r="' + w + '"]') || el.querySelector('input,button')); if (f) f.focus({ preventScroll: true });
      };
    }
    var B = function (k, t, l, on) { return '<button type="button" data-r="' + k + '"' + (on ? ' class="on"' : '') + ' title="' + es(l) + '" aria-label="' + es(l) + '">' + t + '</button>'; }; el.dataset.id = q ? q.id : ''; el.dataset.n = q ? q.n : ''; el.className = q || fin ? 'big' : '';
    el.innerHTML = q ? (o ? '<b role="status">' + (o.v === -1 ? '👎' : '👍') + ' Saved: ' + (q.w ? 'the page as a whole' : es(q.d)) + '</b>' + (nameOf().length < 2 ? '<small>Your owner name, so it counts:</small><p><input type="text" maxlength="40" autocomplete="nickname" aria-label="Your owner name">' + B('name', 'Save', 'Save your name') + '</p>' : '<small>Anything to add?</small><p>' + B('use', (o.u ? '✓' : '🔁') + ' Use it a lot', 'I use it a lot', o.u) + (o.v === -1 ? B('why', '📝 Say why', 'Tell us why') : B('fav', (o.f ? '✓' : '⭐') + ' Favorite', 'My favorite', o.f)) + B('next', left.length ? 'Next ›' : 'Done', left.length ? 'Next question' : 'Done') + '</p>')
        : '<b>' + es(R.ask(q)) + '</b><small>' + es(R.about(q)) + (Q.length > 1 ? ' · ' + (Q.indexOf(q) + 1) + ' of ' + Q.length : '') + '</small><p>' + B('up', '👍', 'I like it: ' + q.n) + B('down', '👎', 'Not for me: ' + q.n) + B('skip', 'Skip', 'Not now') + B('x', '✕', 'Stop here. The rest can wait') + '</p>')
      : fin ? '<b role="status">✓ That\'s everything here. Thanks!</b><small>Change a vote any time in 📝 Feedback.</small>'
        : next.w ? B('up', '👍', 'I like this page as a whole') + B('down', '👎', 'This page isn\'t for me') : B('show', '👍<br>👎<br>' + left.length, left.length + ' more to rate here');
  }
  addEventListener('hashchange', function () { at = ''; fin = 0; walk = false; clearTimeout(tm); thumbs(); });
  var rs = document.createElement('script'); rs.src = root + 'feedback/rate.js?v=3'; rs.onload = function () { thumbs(); try { SBRate.send(localStorage.getItem('sbc-fb-name') || '', { ed: 'website' }); } catch (e) { } }; document.head.appendChild(rs);
  window.SBFeedback = { open: open };
})();

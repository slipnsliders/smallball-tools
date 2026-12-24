/* 🎄 The Christmas Rip Party is LIVE strip, on every page (Benton, Dec 24, 2026: "Make sure all parts of website point to everything
   for rip party being LIVE Now"). It follows the ▶ Start / ⏹ Stop switch (cards/fixes/ → the bot's /cards/party), looks again every
   2 minutes, and goes away by itself when the party is stopped or over, so nothing says LIVE after that.
   Loaded by disclaimer.js (so by every page with the site bar) and by its own tag on pages with neither.
   Also, on any page: [data-party-on] shows only while it's on, [data-party-off] only while it isn't.
   Never inside another page's frame, on admin or stream pages, on the Companion (its Party tab has it all), on the Remembered page, or on the kid pages (hit, derby, gift). */
(function () {
  if (window.__sbParty) return; window.__sbParty = 1;
  var me = document.currentScript, root = '/', KEY = 'sbc-party', host = null;
  try { root = new URL('..', me && me.src ? me.src : location.href).href; } catch (_) { }
  var path = location.pathname.replace(new URL(root, location.href).pathname, '/').replace(/index\.html$/, '');
  if (window.parent !== window || /^\/(hit|derby|gift|remembered|sbsnlive|remote|sbsnremote|producer|bookie|cards\/party|cards\/fixes)(\/|$)|\/admin(\/|$)/.test(path)) return;
  function had() { try { var o = JSON.parse(sessionStorage.getItem(KEY) || '{}'); return !!o.on && Date.now() < o.end; } catch (_) { return false; } }
  function strip() {
    host = document.createElement('div'); host.id = 'sbc-party';
    var sh = host.attachShadow({ mode: 'open' });
    var L = [['cards/open/', 'cards/open/#mine', '🎁', 'Rip my free packs', 'Rip packs'], ['sbsnlive/', 'sbsnlive/?tab=party', '📺', 'Watch the party', 'Watch'], ['grab/', 'grab/', '⭐', 'Grab a free card', 'Free card']]
      .filter(function (x) { return path !== '/' + x[0]; });
    sh.innerHTML = '<style>:host{all:initial;display:block;flex:none;width:100%;align-self:stretch;grid-column:1/-1;position:relative;z-index:1}*{box-sizing:border-box}' +
      '.p{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px;padding:10px 14px;background:#1d4a2c;border-top:3px solid #c8102e;border-bottom:3px solid #c8102e;color:#f4ebd9;font:800 20px/1.2 Barlow,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}' +
      '.t{display:flex;align-items:center;gap:10px}.l{flex:none;background:#c8102e;color:#fff;font-weight:900;font-size:15px;letter-spacing:.06em;padding:6px 10px;border-radius:6px}.b{display:flex;gap:8px}' +
      'a{display:block;background:#f2b705;color:#0e1b33;font-size:17px;font-weight:800;text-decoration:none;white-space:nowrap;border-radius:999px;padding:10px 16px}a:hover{background:#ffd23f}a:focus-visible{outline:3px solid #fff;outline-offset:2px}.s{display:none}.t a.n,.t a.n:hover{flex:0 1 auto;white-space:normal;background:none;color:inherit;font-size:inherit;padding:4px 0;border-radius:4px}' +
      '.k{flex:1 0 100%;font-size:17px;font-weight:700;color:#ffe08a}@media(max-width:700px){.k{font-size:15px}.p{padding:9px 8px;font-size:17px}.b{width:100%}a{flex:1 1 0;font-size:15px;padding:11px 4px}.f{display:none}.s{display:inline}.l{font-size:13px;padding:5px 8px}}</style>' +
      '<div class="p" role="region" aria-label="The Christmas Rip Party is live now"><div class="t"><span class="l">LIVE NOW</span>' + (path === '/rips/' ? '<span>🎄 The Christmas Rip Party</span>' : '<a class="n" aria-label="Rip Dashboard: see every rip from the Christmas Rip Party" href="' + root + 'rips/">🎄 <span class="f">Christmas </span>Rip Party: <u>see every rip</u></a>') + '</div><div class="b">' +
      L.map(function (x) { return '<a href="' + root + x[1] + '" aria-label="' + x[3] + '">' + x[2] + ' <span class="f">' + x[3] + '</span><span class="s">' + x[4] + '</span></a>'; }).join('') + '</div><div class="k">🎟 Real SmallBall tickets are hidden in the free packs</div></div>';
    place();
  }
  // under the site's header if it has the site bar, else under the UNOFFICIAL strip; both can arrive after this does
  function place() {
    var a = document.getElementById('sbk-bar') || document.querySelector('.unoff-top') || document.getElementById('sbk-unofficial-top');
    if (a) { if (a.nextElementSibling !== host) a.parentNode.insertBefore(host, a.nextSibling); } else if (document.body.firstChild !== host) document.body.insertBefore(host, document.body.firstChild);
  }
  function show(on) {
    if (on && !host) { strip(); setTimeout(function () { if (host) place(); }, 1500); } else if (!on && host) { host.remove(); host = null; }
    var A = document.querySelectorAll('[data-party-on]'), B = document.querySelectorAll('[data-party-off]'), i;
    for (i = 0; i < A.length; i++) A[i].hidden = !on; for (i = 0; i < B.length; i++) B[i].hidden = !!on;
  }
  function look() {
    fetch('https://smallball-bot.bamafan425.workers.dev/cards/party').then(function (r) { return r.json(); }).then(function (o) {
      if (!o || !o.ok) return; var on = !!o.on && (o.now || Date.now()) < o.end;
      try { sessionStorage.setItem(KEY, JSON.stringify({ on: on, end: o.end })); } catch (_) { }
      show(on);
    }).catch(function () { });
  }
  function go() { if (had()) show(true); look(); setInterval(function () { if (!document.hidden) look(); }, 120000); }
  if (document.body && document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
})();

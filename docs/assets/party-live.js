/* 🎄 The Christmas Rip Party on the website. The LIVE strip at the top of every page came down Dec 26, 2026 (Benton: "Take down the
   Christmas rip party banner on website"); the strip's code is in this file's history if a party ever needs one again.
   What's left: on any page, [data-party-on] shows only while the party is on, [data-party-off] only while it isn't. It follows the
   ▶ Start / ⏹ Stop switch (cards/fixes/ → the bot's /cards/party) and looks again every 2 minutes. The free packs still follow that switch.
   Loaded by disclaimer.js (so by every page with the site bar) and by its own tag on pages with neither. */
(function () {
  if (window.__sbParty) return; window.__sbParty = 1;
  var me = document.currentScript, root = '/', KEY = 'sbc-party';
  try { root = new URL('..', me && me.src ? me.src : location.href).href; } catch (_) { }
  var path = location.pathname.replace(new URL(root, location.href).pathname, '/').replace(/index\.html$/, '');
  if (window.parent !== window || /^\/(hit|derby|gift|remembered|sbsnlive|remote|sbsnremote|producer|bookie|cards\/party|cards\/fixes)(\/|$)|\/admin(\/|$)/.test(path)) return;
  function had() { try { var o = JSON.parse(sessionStorage.getItem(KEY) || '{}'); return !!o.on && Date.now() < o.end; } catch (_) { return false; } }
  function show(on) {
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

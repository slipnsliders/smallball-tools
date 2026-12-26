/* 🚪 The Collector Cards bar: the same row on every card page, so each one leads back to the front door (cards/) and on to the others
   (Benton, Dec 24, 2026: "Make a single front door for cards so they can all go to one spot and get to everywhere", then
   "Back to binder or rip dashboard easy from anywhere in cardsphere").
   Add it to a card page with <script src="…/cards/bar.js?v=4" data-at="rip" defer></script>; data-at = the page's own key below ('' = none).
   It never scrolls away: on a computer it sticks to the top of the window, on phones and tablets it's a row along the bottom.
   A pop-up (<dialog>) covers the whole page, so an open one gets its own copy of the bar in the same place.
   A new card page: add a line to L. window.sbCardsAt("binder") changes which one is lit (the dashboard's packs panel does).
   The Rip button carries a number when things are waiting for you: the page that counts them saves localStorage sbx-cards-todo =
   { n, at } and fires the window event sbx-todo. Nothing saved = no badge.
   For other things on the page: --sbc-top / --sbc-lift = the room the bar takes at the top / bottom. Test: node tools/cards-door-test.mjs */
(function () {
  if (window.__sbCards || window.parent !== window) return; window.__sbCards = 1;
  var me = document.currentScript, root = new URL('.', me.src).href, at = me.dataset.at || '', all = [];
  // [key, address, icon, name, shorter name on phones ('' = computers only, it's one tap away on the front door)]
  var L = [['home', '', '🃏', 'Cards home', 'Home'], ['rip', 'open/#mine', '🎁', 'Rip packs', 'Rip'], ['binder', 'open/#book', '📒', 'My binder', 'Binder'], ['rips', '../rips/', '📊', 'Rip Dashboard', 'Dash'],
    ['trade', 'trade/', '🔁', 'Trade', 'Trade'], ['grab', '../grab/', '⭐', 'Free card', ''], ['sets', 'collections/', '🎯', 'Collections', 'Sets'], ['earned', 'passport/', '🏅', 'Earned', '']];
  var TOP = 54, LOW = 60, small = '(max-width:960px)', safe = 'env(safe-area-inset-bottom,0px)';
  function light(h) { h.shadowRoot.querySelectorAll('a').forEach(function (a) { if (a.dataset.k === at) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
  function todo() { var n = 0; try { n = Math.floor(Number((JSON.parse(localStorage.getItem('sbx-cards-todo') || 'null') || {}).n)) || 0; } catch (e) { }
    all.forEach(function (h) { var a = h.shadowRoot.querySelector('[data-k=rip]'), b = a.querySelector('b'); b.hidden = !(n > 0); b.textContent = n > 99 ? '99+' : n;
      a.href = new URL(n > 0 ? 'open/#waiting' : 'open/#mine', root).href; a.setAttribute('aria-label', 'Rip packs' + (n > 0 ? ', ' + n + ' waiting for you' : '')); }); }
  function make(inDialog) {
    var h = document.createElement('div'); h.id = inDialog ? 'sbc-cards-d' : 'sbc-cards'; var s = h.attachShadow({ mode: 'open' });
    s.innerHTML = '<style>:host{all:initial;display:block;width:100%;flex:none;grid-column:1/-1;z-index:30;position:' + (inDialog ? 'fixed;left:0;right:0' : 'sticky') + ';top:0}*{box-sizing:border-box}' +
      'nav{display:flex;justify-content:center;align-items:center;gap:6px;height:' + TOP + 'px;padding:0 10px;background:#1c1240;border-bottom:2px solid #6a50d0;font:700 16px/1.2 "Space Grotesk",Barlow,system-ui,sans-serif}' +
      'a{display:flex;align-items:center;gap:6px;padding:9px 13px;border-radius:10px;color:#efeaff;text-decoration:none;white-space:nowrap}a:hover{background:#3a2a7a}b{min-width:20px;padding:3px 5px;border-radius:999px;background:#c8102e;color:#fff;font-size:13px;line-height:1;text-align:center}b[hidden]{display:none}a:focus-visible{outline:3px solid #fff;outline-offset:1px}' +
      '.home{background:#ffe066;color:#1a1030}.home:hover{background:#fff0a8}[aria-current]:not(.home){background:#3a2a7a;box-shadow:inset 0 -3px 0 #ffe066}.s{display:none}' +
      '@media' + small + '{:host{position:fixed;left:0;right:0;top:auto;bottom:0;z-index:80}nav{gap:4px;height:calc(' + LOW + 'px + ' + safe + ');padding:0 6px ' + safe + ';border:0;border-top:2px solid #6a50d0}a{flex:1 1 0;position:relative;min-width:0;height:50px;justify-content:center;flex-direction:column;gap:2px;padding:0 2px;font-size:13px}i{font-size:20px}b{position:absolute;top:1px;left:calc(50% + 7px)}.l{display:none}.s{display:inline}.c{display:none}}i{font-style:normal}</style>' +
      '<nav aria-label="Collector Cards">' + L.map(function (x) {
        return '<a data-k="' + x[0] + '" class="' + (x[0] === 'home' ? 'home' : '') + (x[4] ? '' : ' c') + '" href="' + new URL(x[1], root).href + '" aria-label="' + x[3] + '"><i aria-hidden="true">' + x[2] + '</i><span class="l">' + x[3] + '</span><span class="s">' + x[4] + '</span>' + (x[0] === 'rip' ? '<b hidden aria-hidden="true"></b>' : '') + '</a>'; }).join('') + '</nav>';
    all.push(h); light(h); todo(); return h;
  }
  var D = null;   // the copy for pop-ups: moved into whichever one is on top
  function dialogs() {
    var o = document.querySelectorAll('dialog[open]'), d = o[o.length - 1]; if (!d) return;
    if (!D) { D = make(true); D.addEventListener('click', function (e) { var a = e.composedPath()[0].closest('a'), u = a && new URL(a.href); if (u && u.hash && u.pathname === location.pathname) D.parentNode.close(); }); }   // a # link on this same page: out of the pop-up's way
    if (D.parentNode !== d) d.appendChild(D);
  }
  function go() {
    var a = document.querySelector('.top,.hero,main'); if (!a) return;
    var st = document.createElement('style'); st.id = 'sbc-cards-css';
    st.textContent = 'html{--sbc-top:' + TOP + 'px}dialog[open]{top:var(--sbc-top);max-height:calc(100dvh - ' + (TOP + 16) + 'px)!important}' +
      '@media' + small + '{html{--sbc-top:0px;--sbc-lift:' + LOW + 'px}body{padding-bottom:calc(' + LOW + 'px + ' + safe + ')!important}dialog[open]{top:0;bottom:calc(' + LOW + 'px + ' + safe + ');max-height:calc(100dvh - ' + (LOW + 16) + 'px - ' + safe + ')!important}}';
    document.head.appendChild(st); a.parentNode.insertBefore(make(false), a);
    new MutationObserver(function (M) { if (M.some(function (m) { return m.target.tagName === 'DIALOG'; })) dialogs(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
    dialogs();
  }
  ['sbx-todo', 'storage', 'focus'].forEach(function (e) { window.addEventListener(e, todo); });
  window.sbCardsAt = function (k) { at = k; all.forEach(light); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

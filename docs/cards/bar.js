/* 🚪 The Collector Cards bar: the same row on every card page, so each one leads back to the front door (cards/) and on to the others
   (Benton, Dec 24, 2026: "Make a single front door for cards so they can all go to one spot and get to everywhere").
   Add it to a card page with <script src="…/cards/bar.js?v=1" data-at="rip" defer></script>; data-at = the page's own key below.
   It sits just above the page's first big block. The front door itself doesn't carry it. A new card page: add a line to L. */
(function () {
  if (window.__sbCards || window.parent !== window) return; window.__sbCards = 1;
  var me = document.currentScript, root = new URL('.', me.src).href, at = me.dataset.at || '';
  // [key, address, icon, name, shorter name on phones ('' = computers only, it's one tap away on the front door)]
  var L = [['home', '', '🃏', 'Cards home', 'Home'], ['rip', 'open/#mine', '🎁', 'Rip packs', 'Rip'], ['binder', 'open/#book', '📒', 'My binder', 'Binder'], ['trade', 'trade/', '🔁', 'Trade', 'Trade'],
    ['rips', '../rips/', '📊', 'Rip Dashboard', 'Latest'], ['grab', '../grab/', '⭐', 'Free card', ''], ['sets', '#sets', '📚', 'Card sets', '']];
  function go() {
    var h = document.createElement('div'); h.id = 'sbc-cards'; var s = h.attachShadow({ mode: 'open' });
    s.innerHTML = '<style>:host{all:initial;display:block;width:100%;flex:none;grid-column:1/-1}*{box-sizing:border-box}' +
      'nav{display:flex;justify-content:center;gap:6px;padding:7px 10px;background:#1c1240;border-bottom:2px solid #6a50d0;font:700 16px/1.2 "Space Grotesk",Barlow,system-ui,sans-serif}' +
      'a{display:flex;align-items:center;gap:6px;padding:9px 13px;border-radius:10px;color:#efeaff;text-decoration:none;white-space:nowrap}a:hover{background:#3a2a7a}a:focus-visible{outline:3px solid #fff;outline-offset:1px}' +
      '.home{background:#ffe066;color:#1a1030}.home:hover{background:#fff0a8}[aria-current]{background:#3a2a7a;box-shadow:inset 0 -3px 0 #ffe066}.s{display:none}' +
      '@media(max-width:960px){nav{gap:4px;padding:6px}a{flex:1 1 0;flex-direction:column;gap:2px;padding:7px 2px;font-size:13px}i{font-size:20px}.l{display:none}.s{display:inline}.c{display:none}}i{font-style:normal}</style>' +
      '<nav aria-label="Collector Cards">' + L.map(function (x) {
        return '<a class="' + (x[0] === 'home' ? 'home' : '') + (x[4] ? '' : ' c') + '" href="' + new URL(x[1], root).href + '"' + (x[0] === at ? ' aria-current="page"' : '') + ' aria-label="' + x[3] + '"><i aria-hidden="true">' + x[2] + '</i><span class="l">' + x[3] + '</span><span class="s">' + x[4] + '</span></a>'; }).join('') + '</nav>';
    var a = document.querySelector('.top,.hero,main'); if (a) a.parentNode.insertBefore(h, a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

// 🤖 The Sim Cup's own menu, on every page of the mini-site (Benton, Dec 29, 2026: "Sim Cup gets its own mini-site dashboard like small
// ball. stays on SB.club"). Put <script src="nav.js"></script> first in the body. Home, My clubs, Sim Cup Ball, Who's in and Rules are
// parts of ../simcup/ itself (#sign, #ball, #field, #rules); the rest are pages of their own. On phones it's three across.
(function () {
  var me = document.currentScript, root = me.src.replace(/nav\.js.*$/, ''), here = location.pathname.replace(/index\.html$/, '').replace(/.*\/simcup\//, ''), L = [['', 'Home'], ['bracket/', 'Brackets'], ['#sign', 'My clubs'], ['follow/', 'Follow my team'], ['manager/', 'Manager'], ['play/', 'Try a game'], ['#ball', 'Sim Cup Ball'], ['#field', 'Who’s in'], ['results/', 'Record book'], ['#rules', 'Rules'], ['https://www.twitch.tv/SmallBallSportsNetwork', 'Watch']];
  var css = document.createElement('style');
  css.textContent = '.cupnav{background:#071021;border-bottom:2px solid #f2b705}.cupnav>div{max-width:1360px;margin:0 auto;padding:0 16px;display:flex;align-items:stretch;gap:4px}' +
    '.cupnav .cn-b{display:flex;align-items:center;gap:9px;margin-right:auto;padding:6px 0;color:#fff;text-decoration:none;font:400 24px/1 "Alfa Slab One",Rockwell,Georgia,serif;white-space:nowrap}.cupnav .cn-b img{height:40px;width:auto;display:block}' +
    '.cupnav .cn-l{display:flex;align-items:stretch}.cupnav .cn-l a{display:flex;align-items:center;justify-content:center;text-align:center;padding:14px 13px;color:#f4ebd9;text-decoration:none;font:800 20px/1 "Barlow Condensed","Arial Narrow",sans-serif;white-space:nowrap}' +
    '.cupnav .cn-l a:hover{color:#fff;background:#15264a}.cupnav .cn-l a[aria-current]{background:#f2b705;color:#1b1400}.cupnav a:focus-visible{outline:3px solid #fff;outline-offset:-3px}' +
    '@media(max-width:1290px){.cupnav>div{display:block;padding:0 8px}.cupnav .cn-b{justify-content:center;padding:6px 0 2px}.cupnav .cn-b img{height:30px}.cupnav .cn-l{display:grid;grid-template-columns:repeat(3,1fr)}.cupnav .cn-l a{padding:0 2px;min-height:44px;font-size:18px}.cupnav .cn-l a:last-child{grid-column:span 2}}@media(max-width:350px){.cupnav .cn-l a{font-size:16px}}';
  document.head.appendChild(css);
  var n = document.createElement('div'); n.className = 'cupnav'; n.setAttribute('role', 'navigation'); n.setAttribute('aria-label', 'Sim Cup');
  n.innerHTML = '<div><a class="cn-b" href="' + root + '"><img src="' + root + 'img/cup.webp" width="223" height="335" alt="">Sim Cup</a><div class="cn-l">' + L.map(function (x) { return '<a href="' + (/^http/.test(x[0]) ? x[0] : x[0] ? root + x[0] : root) + '" data-to="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div></div>';
  me.parentNode.insertBefore(n, me);
  function on(to) { [].forEach.call(n.querySelectorAll('.cn-l a'), function (a) { if (a.getAttribute('data-to') === to) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
  on(here); window.SimCupNav = on;
})();

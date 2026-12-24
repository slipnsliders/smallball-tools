/* 🃏 "Which cards do you like most?" (Benton, Dec 24, 2026: "Need to find what cards people like most ya know"). One list of the kinds of cards,
   with a picture each, for the feedback form (../feedback/), the ask on the card pages (ask.js) and the count in Slip's log.
   The keys are saved with each report (FB_LIKES in discord-bot/worker.js: same keys, change them together). Never reuse a key. */
(function () {
  if (window.SBCLikes) return;
  var root = new URL('.', document.currentScript.src).href, S = '../realstats/img/s/', P = '../realstats/img/p/';
  // key, name, name in a sentence, a man (sprite) or a picture, background, sticker
  var L = [['own', 'My own men', S + 'swing.png', P + '3.jpg', '🏠'], ['rival', 'Rivals’ men', S + 'windup.png', P + '6.jpg', '🤝'], ['legends', 'Legends set', '', '../lore/art/champions-and-clans.webp', '🏆'],
    ['booth', 'SBSN booth', '', 'img/booth/brock.jpg', '🎙️'], ['fun', 'Funny ones', '', 'img/booth/bigdog.jpg', '🌭'], ['lore', 'SmallBall history', '', '../lore/art/the-boom.webp', '📜'],
    ['classic', 'Our wild games', S + 'high.png', P + '9.jpg', '🎭'], ['hill', 'Hill cards', S + 'sprint.png', P + '7.jpg', '⛰️'], ['shiny', 'Shiny ones', S + 'high.png', 'holo', '✨'],
    ['one', '1 of 1s', S + 'cap.png', 'gold', '💎'], ['career', 'Career cards', S + 'stance.png', P + '10.jpg', '🗂️'], ['prize', 'Real prizes', S + 'clap.png', P + '4.jpg', '🎟️']];
  var BG = { holo: 'linear-gradient(135deg,#ff6ad5,#ffe066,#7cffcb,#94d0ff,#c774e8)', gold: 'linear-gradient(135deg,#1a1a1a,#c9a227 55%,#1a1a1a)' }, by = {};
  L.forEach(function (x) { by[x[0]] = x[1]; });
  var css = '.sbk-lk{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:9px;margin:0;padding:0}.sbk-lk button{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;border-radius:11px;overflow:hidden;background:#fbf4df;border:3px solid #fbf4df;cursor:pointer;box-shadow:0 3px 9px rgba(0,0,0,.35);transition:transform .14s}' +
    '.sbk-lk button:hover{transform:translateY(-3px) rotate(-1deg)}.sbk-lk button:focus-visible{outline:3px solid #fff;outline-offset:2px}.sbk-lk button i{display:block;position:relative;height:74px;background:#1c2f66 center 25%/cover;font-style:normal;border-radius:7px 7px 0 0;overflow:hidden}.sbk-lk button i img{position:absolute;left:50%;bottom:-6px;height:76px;transform:translateX(-50%);image-rendering:pixelated}' +
    '.sbk-lk button i em{position:absolute;right:5px;top:4px;font:normal 20px/1 system-ui;filter:drop-shadow(0 1px 2px #000)}.sbk-lk button b{font:700 14px/1.15 Barlow,system-ui,sans-serif;color:#0e1b33;text-align:center;padding:7px 4px 8px;flex:1;display:grid;place-items:center}' +
    '.sbk-lk button[aria-pressed=true]{border-color:#3fa34d;background:#3fa34d}.sbk-lk button[aria-pressed=true] b{color:#fff}.sbk-lk button[aria-pressed=true]::after{content:"✓";position:absolute;left:6px;top:5px;width:24px;height:24px;border-radius:50%;background:#3fa34d;color:#fff;font:700 16px/24px Barlow,system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff}' +
    '@media(max-width:420px){.sbk-lk{grid-template-columns:repeat(3,1fr);gap:7px}.sbk-lk button b{font-size:13px}}@media(prefers-reduced-motion:reduce){.sbk-lk button{transition:none}}';
  // draws the tiles into box. on = the keys picked, max = how many can be picked (0 = every tap just calls fn)
  function draw(box, on, max, fn) {
    if (!document.getElementById('sbk-lk-css')) { var st = document.createElement('style'); st.id = 'sbk-lk-css'; st.textContent = css; document.head.appendChild(st); }
    box.className = 'sbk-lk'; box.setAttribute('role', 'group'); var u = function (p) { return new URL(p, root).href; };
    box.innerHTML = L.map(function (x) { return '<button type="button" data-lk="' + x[0] + '"' + (max ? ' aria-pressed="' + (on.indexOf(x[0]) >= 0) + '"' : '') + '><i style="background-image:' + (BG[x[3]] || "url('" + u(x[3]) + "')") + '">' + (x[2] ? '<img src="' + u(x[2]) + '" alt="">' : '') + '<em aria-hidden="true">' + x[4] + '</em></i><b>' + x[1] + '</b></button>'; }).join('');
    box.onclick = function (e) {
      var b = e.target.closest('[data-lk]'); if (!b) return; var k = b.dataset.lk, i = on.indexOf(k); if (!max) return fn(k);
      if (i >= 0) on.splice(i, 1); else { on.push(k); if (on.length > max) on.shift(); }   // one more than fits: the oldest pick makes room
      box.querySelectorAll('[data-lk]').forEach(function (t) { t.setAttribute('aria-pressed', on.indexOf(t.dataset.lk) >= 0); }); fn(on);
    };
  }
  window.SBCLikes = { list: L, name: by, draw: draw, MAX: 3 };
})();

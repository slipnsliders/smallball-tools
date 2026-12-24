/* 📝 "What cards do you like most?" on the card pages (Benton, Dec 24, 2026: "Make a specific special feedback card pack for feedback on the cards
   system. And in that spot mention giving feed back all through the club kits give you different packs and you can collect the whole set. Ever growing
   set"). A tap on a picture opens the feedback form (assets/feedback.js) with that one picked.
   Add it to a card page: <div id="sbk-ask"></div> where it goes, and <script src="…/cards/ask.js?v=1" defer></script>.
   The packs: fbPack() in discord-bot/worker.js. The set: scripts/crew-cards.mjs. */
(function () {
  var box = document.getElementById('sbk-ask'), root = new URL('.', document.currentScript.src).href; if (!box || window.parent !== window) return;
  var st = document.createElement('style'), Q = 'Which cards do you like most, and why?', crew = [];
  st.textContent = '#sbk-ask{display:block;margin:30px 0;padding:18px;border-radius:16px;background:#1c2f66;border:2px solid #6db3ff;color:#fff;font:400 16px/1.45 Barlow,system-ui,sans-serif;text-align:left}#sbk-ask *{box-sizing:border-box}#sbk-ask h2{margin:0 0 4px;font:400 24px/1.15 "Alfa Slab One",Bungee,serif;color:#ffe066;text-align:left}#sbk-ask p{margin:0 0 12px;color:#e8f0ff}#sbk-ask p b{color:#fff}' +
    '#sbk-ask .sbk-set{display:flex;align-items:center;gap:18px;margin-top:16px;padding-top:14px;border-top:2px solid #35508f}#sbk-ask .sbk-fan{flex:none;display:flex;padding:6px 0 6px 6px}#sbk-ask .sbk-fan img{display:block;width:118px;height:104px;border-radius:8px;border:3px solid #f2b705;box-shadow:0 5px 12px rgba(0,0,0,.45);object-fit:cover;object-position:top}#sbk-ask .sbk-fan img+img{margin-left:-40px}#sbk-ask .sbk-fan img:nth-child(1){transform:rotate(-7deg)}#sbk-ask .sbk-fan img:nth-child(3){transform:rotate(7deg)}' +
    '#sbk-ask .sbk-set p{margin:0 0 8px}#sbk-ask .sbk-a{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}#sbk-ask .sbk-a button,#sbk-ask .sbk-a a{all:unset;cursor:pointer;color:#ffe066;font-weight:700;text-decoration:underline;padding:8px 0}#sbk-ask .sbk-a :focus-visible{outline:3px solid #fff}@media(max-width:560px){#sbk-ask{padding:14px}#sbk-ask .sbk-set{flex-direction:column;align-items:flex-start;gap:10px}}';
  document.head.appendChild(st); box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Feedback about the cards');
  function form(k, q) { if (window.SBFeedback) SBFeedback.open({ q: q || Q, area: 'cards', likes: k ? [k] : [] }); else location.href = new URL('../feedback/?area=cards' + (k ? '&likes=' + k : '') + '&from=' + encodeURIComponent(location.href), root).href; }
  function paint() {
    var no = false; try { no = localStorage.getItem('sbc-fb-nocards') === '1'; } catch (e) { }   // said no thanks to card packs: just the question
    box.innerHTML = '<h2>Which cards do you like most?</h2><p>Tap one. It helps us pick what to make next.</p><div></div>' +
      '<div class="sbk-set"><div class="sbk-fan" aria-hidden="true">' + [1, 22, 23].map(function (n) { return '<img src="' + new URL('img/crew/fb-' + (n < 10 ? '0' : '') + n + '.webp', root).href + '" alt="" loading="lazy">'; }).join('') + '</div><div>' +
      (no ? '' : '<p>🎁 Say why and you earn the <b>Card Critic pack</b>, with cards no other pack has.</p><p>Every part of the Club Kit has its own card too. Send 📝 Feedback from the trainer, a game or the Hill, and <b>collect the whole set</b>: <span id="sbk-n">' + (crew.length || '') + '</span> cards so far, and it keeps growing. One pack a day.</p>') +
      '<div class="sbk-a"><button type="button" data-say>Something else about the cards</button><a href="' + new URL('./#set=feedback', root).href + '">See the Feedback Crew set</a></div></div></div>';
    SBCLikes.draw(box.children[2], [], 0, form); box.querySelector('[data-say]').onclick = function () { form('', 'What would make the cards better?'); };
  }
  function go() { paint(); fetch(new URL('sets.json', root)).then(function (r) { return r.json(); }).then(function (d) { crew = (d.sets.filter(function (s) { return s.id === 'feedback'; })[0] || { cards: [] }).cards; var n = document.getElementById('sbk-n'); if (n) n.textContent = crew.length || 'dozens of'; }).catch(function () { }); }
  if (window.SBCLikes) go(); else { var s = document.createElement('script'); s.src = root + 'likes.js?v=1'; s.onload = go; document.head.appendChild(s); }
})();

// 🎚 The manager's board: every Sim Cup Ball call as a slider you drag from base to base, with the innings it's on lit up underneath, and one
// "How you manage" slider that moves them all. Benton, Jan 1, 2027: "Really think about how we display the manager dashboard. Right now it's bland
// buttons. Sliders and easy adjustments". Used by manager/ and play/. The calls and their words are calls.js's (load that first); the saved
// values don't change, only how you pick them. Here are just the order on the slider, short names for the stops, and the look.
//   const b = SimDash(element, { value: {steal:'go',...}, on(calls, key, live) {} });  key = null when the big slider moved them all; live = still dragging
//   b.set(calls)  b.note('steal', 'About 4 tries a game')
(function () {
  var C = window.SIM_CALLS, STD = window.SIM_STD;
  // least to most, left to right, with a name short enough to sit under a base on a phone
  var STOPS = { steal: [['no', 'Stay put'], ['late', 'Late, close'], ['pick', 'Pick spots'], ['go', 'Green light']], bunt: [['no', 'Swing away'], ['hit', 'Fast men'], ['std', 'Standard'], ['small', 'Small ball']], ph: [['no', 'None'], ['save', 'The 9th'], ['pit', 'Pitcher'], ['late', 'Late, close']], pr: [['no', 'None'], ['tie', 'Tying run'], ['late', 'Slow men']],
    pen: [['off', 'Starter finishes'], ['close', 'Closer'], ['book', '7th, 8th, 9th'], ['quick', 'Quick hook']], field: [['norm', 'Normal'], ['auto', 'Read it'], ['in', 'Cut off runs']], ibb: [['no', 'Pitch to all'], ['late', 'Big bats, late'], ['more', 'From the 4th']], hand: [['no', 'Ignore it'], ['on', 'Play it']], hr: [['no', 'Never'], ['std', 'One out'], ['more', 'Any chance']] };
  var LIT = { pen: { off: [], close: [9], book: [7, 8, 9], quick: [6, 7, 8, 9] }, hand: { no: [], on: [1, 2, 3, 4, 5, 6, 7, 8, 9] } };
  var GROUPS = [['On the bases', 'slide', ['steal', 'hr', 'pr']], ['At the plate', 'stance', ['bunt', 'ph', 'hand']], ['On the mound', 'windup', ['pen', 'ibb']], ['In the field', 'ready', ['field']]];
  var POSE = 'ready catcher windup stance swing sprint slide clap breather stretch high'.split(' ');
  var STYLE = [['Sit tight', 'Nobody runs, nobody bunts, nobody comes off the bench. Your nine play it straight.', { steal: 'no', bunt: 'no', ph: 'no', pr: 'no', pen: 'off', field: 'norm', ibb: 'no', hr: 'no' }], ['Careful', 'You save your moves for late, close games.', { steal: 'late', bunt: 'hit', ph: 'save', pr: 'tie', pen: 'close', field: 'auto', ibb: 'late', hr: 'no' }],
    ['Standard', 'What a club plays when its owner changes nothing.', STD], ['Bold', 'Run, bunt, and bring in your bullpen from the 7th.', { steal: 'go', bunt: 'small', ph: 'late', pr: 'late', pen: 'book', field: 'auto', ibb: 'late', hr: 'more' }], ['Every trick', 'You’re always up to something.', { steal: 'go', bunt: 'small', ph: 'late', pr: 'late', pen: 'quick', field: 'in', ibb: 'more', hr: 'more' }]];
  var root = document.currentScript.src.replace(/dash\.js.*$/, '');
  var BALL = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='15.5' fill='%23fffdf6' stroke='%23071021' stroke-width='2'/%3E%3Cg fill='none' stroke='%23c8102e' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M8 5.5c5 6.5 5 16.5 0 23M26 5.5c-5 6.5-5 16.5 0 23'/%3E%3Cpath d='M9.5 11l3.4-1.3M10.800 15l3.6-.4M10.800 19l3.6.4M9.5 23l3.4 1.3M24.5 11l-3.4-1.3M23.200 15l-3.6-.4M23.200 19l-3.6.4M24.5 23l-3.4 1.3' stroke-width='1.3'/%3E%3C/g%3E%3C/svg%3E\")";
  var css = document.createElement('style');
  css.textContent = '.sd{--g:#f2b705;--ln:#2a3c66;color:#f4ebd9;font:17px/1.4 Barlow,system-ui,sans-serif}.sd *{box-sizing:border-box;min-width:0}.sd p{margin:0}' +
    '.sd-all{background:#0a1730;border:2px solid var(--g);border-radius:14px;padding:14px 18px 12px;margin:0 0 14px}.sd-all .sd-h b{color:var(--g)}' +
    '.sd-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}.sd-col{display:grid;gap:14px}.sd-box{background:#0e1b33;border:1px solid var(--ln);border-radius:14px;padding:12px 18px 6px}' +
    '.sd-box>h3{display:flex;align-items:center;gap:8px;margin:0;font:400 21px/1.1 "Alfa Slab One",Rockwell,Georgia,serif;color:#fff}.sd-box>h3 i{width:50px;height:50px;margin:-10px 0 -4px -8px;background:url(' + root + 'manager/img/men.png) 0 0/1100% 1800%}' +
    '.sd-c{padding:12px 0 12px}.sd-c+.sd-c{border-top:1px solid #1d2d52}.sd-h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 12px}.sd-h label{font-weight:700;font-size:18px;color:#fff}.sd-h b{font:800 21px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;color:var(--g)}' +
    '.sd-r{position:relative;height:46px}.sd-r::before{content:"";position:absolute;left:17px;right:17px;top:19px;height:8px;border-radius:4px;background:linear-gradient(90deg,var(--g) var(--f),#7a5230 0)}' +
    '.sd-r s{position:absolute;top:15px;left:calc(17px + (100% - 34px)*var(--x));width:16px;height:16px;margin-left:-8px;transform:rotate(45deg);background:#fffdf6;border:2px solid #071021;border-radius:2px}' +
    '.sd-r input{position:absolute;inset:0;width:100%;height:46px;margin:0;padding:0;background:none;-webkit-appearance:none;appearance:none;cursor:grab;touch-action:pan-y}.sd-r input:active{cursor:grabbing}' +
    '.sd-r input::-webkit-slider-runnable-track{background:none;height:46px}.sd-r input::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;margin-top:6px;border:0;border-radius:50%;background:' + BALL + ' center/100%;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55))}' +
    '.sd-r input::-moz-range-track{background:none;height:46px}.sd-r input::-moz-range-thumb{width:34px;height:34px;border:0;border-radius:50%;background:' + BALL + ' center/100%;filter:drop-shadow(0 3px 3px rgba(0,0,0,.55))}' +
    '.sd-r input:focus-visible{outline:3px solid #fff;outline-offset:-2px;border-radius:12px}' +
    '.sd-s{display:flex;gap:0}.sd .sd-s button{flex:2 1 0;background:none;border:0;border-radius:8px;color:#b3bed6;font:600 15px/1.2 Barlow,sans-serif;min-height:40px;padding:2px;cursor:pointer;text-align:center;align-self:start}.sd .sd-s button:first-child{flex-grow:1;text-align:left}.sd .sd-s button:last-child{flex-grow:1;text-align:right}.sd .sd-s button:hover{color:#fff}.sd .sd-s button[aria-pressed=true]{color:#fff;font-weight:700}.sd .sd-s button:focus-visible{outline:3px solid #fff}' +
    '.sd-i{display:flex;gap:3px;margin:8px 0 0;padding:0;list-style:none}.sd-i li{flex:1;text-align:center;font:800 15px/22px "Barlow Condensed","Arial Narrow",sans-serif;color:#8d9ab8;background:#15264a;border-radius:4px}.sd-i li.on{background:var(--g);color:#1b1400}' +
    '.sd-w{margin-top:8px!important;color:#cfd8ee;font-size:16px}.sd-n{color:#fff;font-weight:700;font-size:16px;margin-top:3px!important}.sd-n:empty{display:none}' +
    '@media(max-width:820px){.sd-g{grid-template-columns:minmax(0,1fr)}}@media(max-width:480px){.sd-box,.sd-all{padding-left:14px;padding-right:14px}.sd .sd-s button{font-size:14px}}';
  document.head.appendChild(css);
  var title = {}, opt = {}; C.forEach(function (c) { title[c[0]] = c[1]; opt[c[0]] = {}; c[2].forEach(function (o) { opt[c[0]][o[0]] = o; }); });
  var lit = function (k, v) { if (LIT[k]) return LIT[k][v]; var L = []; opt[k][v][3].forEach(function (b) { for (var n = b[0]; n <= b[1]; n++) L.push(n); }); return L; };
  var at = function (k, v) { for (var i = 0; i < STOPS[k].length; i++) if (STOPS[k][i][0] === v) return i; return 0; };
  // one slider: id, its stops' names. go(i, live)
  function slider(id, names, label, go) {
    var d = document.createElement('div'), last = names.length - 1; d.innerHTML = '<div class="sd-r">' + names.map(function (_, i) { return '<s style="--x:' + i / last + '"></s>'; }).join('') + '<input type="range" id="' + id + '" min="0" max="' + last + '" step="1"></div><div class="sd-s">' + names.map(function (n) { return '<button type="button" tabindex="-1">' + n + '</button>'; }).join('') + '</div>';
    var r = d.querySelector('input'), B = [].slice.call(d.querySelectorAll('button')); r.setAttribute('aria-label', label); r.addEventListener('input', function () { go(+r.value, true); }); r.addEventListener('change', function () { go(+r.value, false); });
    B.forEach(function (b, i) { b.addEventListener('click', function () { go(i, false); r.focus({ preventScroll: true }); }); });
    return { el: d, set: function (i, text) { if (i >= 0 && +r.value !== i) r.value = i; r.setAttribute('aria-valuetext', text); d.firstChild.style.setProperty('--f', (i < 0 ? +r.value : i) / last * 100 + '%'); B.forEach(function (b, n) { b.setAttribute('aria-pressed', n === i); }); } };
  }
  window.SimDash = function (el, o) {
    var v = Object.assign({}, STD, o.value), S = {}, pre = o.id || 'c-', on = function (k, live) { paint(); if (o.on) o.on(Object.assign({}, v), k, live); };
    el.classList.add('sd'); el.innerHTML = '<div class="sd-all"><div class="sd-h"><label for="' + pre + 'all">How you manage</label><b></b></div><div class="here"></div><p class="sd-w"></p></div><div class="sd-g"><div class="sd-col"></div><div class="sd-col"></div></div>';
    var all = el.querySelector('.sd-all'), big = slider(pre + 'all', STYLE.map(function (s) { return s[0]; }), 'How you manage', function (i, live) { Object.assign(v, STYLE[i][2], { hand: v.hand }); on(null, live); }); all.querySelector('.here').replaceWith(big.el);
    GROUPS.forEach(function (g, n) {
      var box = document.createElement('section'); box.className = 'sd-box'; box.innerHTML = '<h3><i style="background-position:' + POSE.indexOf(g[1]) * 10 + '% ' + [0, 9, 4, 14][n] / 17 * 100 + '%"></i>' + g[0] + '</h3>';
      g[2].forEach(function (k) {
        var c = document.createElement('div'); c.className = 'sd-c'; c.dataset.call = k; c.innerHTML = '<div class="sd-h"><label for="' + pre + k + '">' + title[k] + '</label><b></b></div><div class="here"></div><ol class="sd-i" aria-hidden="true">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ol><p class="sd-w"></p><p class="sd-n"></p>';
        var s = slider(pre + k, STOPS[k].map(function (x) { return x[1]; }), title[k], function (i, live) { v[k] = STOPS[k][i][0]; on(k, live); }); c.querySelector('.here').replaceWith(s.el);
        S[k] = { s: s, c: c, b: c.querySelector('b'), li: c.querySelectorAll('li'), w: c.querySelector('.sd-w'), n: c.querySelector('.sd-n') }; box.appendChild(c);
      });
      el.querySelectorAll('.sd-col')[n === 1 || n === 3 ? 1 : 0].appendChild(box);
    });
    function paint() {
      for (var k in S) { var x = opt[k][v[k]], q = S[k], L = lit(k, v[k]); q.s.set(at(k, v[k]), x[1]); q.b.textContent = x[1]; q.w.textContent = x[2]; for (var i = 0; i < 9; i++) q.li[i].className = L.indexOf(i + 1) < 0 ? '' : 'on'; q.c.querySelector('input').dataset.v = v[k]; }
      var st = -1; STYLE.forEach(function (s, i) { if (Object.keys(S).every(function (k) { return k === 'hand' || s[2][k] === v[k]; })) st = i; });
      big.set(st, st < 0 ? 'Your own mix' : STYLE[st][0]); all.querySelector('b').textContent = st < 0 ? 'Your own mix' : STYLE[st][0]; all.querySelector('.sd-w').textContent = st < 0 ? 'You set these yourself. Drag this ball to start over from a ready-made style.' : STYLE[st][1];
    }
    paint();
    return { set: function (c) { v = Object.assign({}, STD, c); paint(); }, get: function () { return Object.assign({}, v); }, note: function (k, t) { S[k].n.textContent = t || ''; } };
  };
})();

// 📣 Share cards for the Sim Cup (Benton, Jan 1, 2027: "What about an easy share cards for owners to show how their teams are doing each night in the sim cup?").
// One picture, 1080 x 1350, drawn in the browser: one club's night, or every club its owner has in the cup. box.js loads this file the first time somebody taps
// a button with data-share="<club>" (one club) or data-share-all="<club>" (all of that owner's clubs). Only games that have aired can be on a card.
// Test: tools/simcup-share-test.mjs
window.SimShare = (function () {
  var API = 'https://smallball-bot.bamafan425.workers.dev', root = document.currentScript ? document.currentScript.src.replace(/share\.js.*$/, '') : '/simcup/', B = window.SimBracket, D, UP, LG = {}, el = null, AT = null, FILE = null, RUN = 0, PIC = {};
  var W = 1080, H = 1350, GOLD = '#f2b705', INK = '#f4ebd9', DIM = '#aab5cd', OK = '#22c55e', SLAB = '"Alfa Slab One",Rockwell,Georgia,serif', COND = '"Barlow Condensed","Arial Narrow",sans-serif', BODY = 'Barlow,system-ui,sans-serif';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(k) { var t = (D.nights || [])[k - 1]; return t ? new Date(t).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }) : 'Night ' + k; }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b || a + 's'); }
  function two(g, id) { return g.a.id === id ? [g.a, g.b] : [g.b, g.a]; }
  function img(u) { return PIC[u] || (PIC[u] = new Promise(function (ok) { var i = new Image(); i.crossOrigin = 'anonymous'; i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = u; setTimeout(function () { ok(i.complete && i.naturalWidth ? i : null); }, 6000); })); }
  function logo(id) { return LG[id] ? img(API + '/logos/' + encodeURIComponent(id) + '.png?v=' + Number(LG[id]) + '&card=1') : Promise.resolve(null); }   // &card=1: its own copy, so a picture the page cached without permission to draw it can't spoil the card
  function aired() { return [1, 2, 3].filter(function (k) { return D.games.some(function (g) { return g.night === k && g.br !== 'X'; }); }); }
  // how a club stood after night k: its games that night (k = 0: the whole weekend), in or out, and its next game if k is the latest night
  function stand(c, k) {
    var last = k || 9, all = D.games.filter(function (g) { return g.br !== 'X' && g.night <= last && (g.a.id === c.id || g.b.id === c.id); }).sort(function (x, y) { return (y.br === 'P') - (x.br === 'P') || x.id - y.id; }), l = 0, pl = false, w = 0, s = B.plan(c.bk, D.in, D, UP || {}), N = aired(), now = !k || k === N[N.length - 1];
    all.forEach(function (g) { var q = two(g, c.id); if (q[0].s > q[1].s) w++; else { l++; if (g.br === 'P') pl = true; } });
    var z = all[all.length - 1], won = z && two(z, c.id)[0].s > two(z, c.id)[1].s, P = now ? (((D.res || {})[c.bk] || {}).places || []).map(String).indexOf(c.id) : -1, champ = P === 0 || (s && won && (z.id === s.GF + 1 || (z.id === s.GF && l === 0))), lost2 = s && z && !won && l > 1 && z.id >= s.GF;
    var o = { c: c, G: all.filter(function (g) { return !k || g.night === k; }), all: all, w: w, l: l, gone: !!(s && s.gone.indexOf(c.id) >= 0) }; o.nw = o.G.filter(function (g) { var q = two(g, c.id); return q[0].s > q[1].s; }).length; o.nl = o.G.length - o.nw;
    if (champ) { o.st = 'CHAMPION'; o.k = 'c'; } else if (o.gone) { o.st = 'NOT IN'; o.k = 'o'; } else if (P > 0 || lost2) { o.st = ['', '2ND PLACE', '3RD PLACE', '4TH PLACE'][lost2 ? 1 : P]; o.k = 'c'; } else if (pl || l > 1) { o.st = 'OUT'; o.k = 'o'; } else { o.k = l ? 'w' : 'g'; o.st = l ? 'STILL IN, ONE LOSS' : 'STILL IN, NO LOSSES'; o.live = true; }
    if (o.live && now && s && z) { var h = won ? 'w' : 'l', m = z.id === s.GF ? { again: 1 } : B.goes(s, z.id, h); if (m && m.again) o.next = 'One more game for the title'; else if (m) { var x = m.src.filter(function (y) { return !(y[h] && y[h].n === z.id); })[0], op = x && B.out(s, x); o.next = day(m.night) + ', ' + m.lab.toLowerCase() + (op && op.n ? ' vs. ' + op.n : ''); } }
    return o;
  }
  function star(o) {   // the club's best bat in those games, from the box scores
    return Promise.all(o.G.filter(function (g) { return g.box; }).map(function (g) { return SimBox.load(g).then(function (b) { return b && (b.men || [])[g.a.id === o.c.id ? 0 : 1]; }); })).then(function (X) {
      if (X.some(function (m) { return !m; })) return ''; var T = {}; X.forEach(function (L) { L.forEach(function (m) { var t = T[m[0]] = T[m[0]] || [0, 0, 0, 0, 0, 0]; [2, 3, 4, 5, 6, 7].forEach(function (i, j) { t[j] += Number(m[i]) || 0; }); }); });
      var v = function (t) { return t[1] + t[2] + 2 * t[3] + 3 * t[4] + t[5]; }, n = Object.keys(T).sort(function (a, b) { return v(T[b]) - v(T[a]); })[0], t = T[n]; if (!t || !t[1]) return '';
      return [n, [t[1] + ' for ' + t[0], t[4] ? plural(t[4], 'homer') : t[3] ? plural(t[3], 'triple') : t[2] ? plural(t[2], 'double') : '', t[5] ? t[5] + ' RBI' : ''].filter(Boolean).join(', ')];
    });
  }
  // drawing
  function pen(cv) {
    var x = cv.getContext('2d'), P = { x: x };
    P.fit = function (t, font, size, max, min) { for (; size > (min || 24); size -= 2) { x.font = font.replace('$', size + 'px'); if (x.measureText(t).width <= max) break; } x.font = font.replace('$', size + 'px'); return size; };
    P.cut = function (t, max) { t = String(t); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trim() + '…'; };
    P.text = function (t, font, size, X, Y, col, max, al, min) { x.textAlign = al || 'left'; x.fillStyle = col; size = P.fit(t, font, size, max || 1e4, min); x.fillText(P.cut(t, max || 1e4), X, Y); return size; };
    P.box = function (X, Y, w, h, r, fill, line) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = 3; x.stroke(); } };
    P.logo = function (c, i, X, Y, d) { if (i) { var s = Math.min(d / i.naturalWidth, d / i.naturalHeight), w = i.naturalWidth * s, h = i.naturalHeight * s; x.drawImage(i, X + (d - w) / 2, Y + (d - h) / 2, w, h); return; } x.beginPath(); x.arc(X + d / 2, Y + d / 2, d / 2, 0, 7); x.fillStyle = 'hsl(' + (Number(c.id) * 47 % 360) + ',45%,38%)'; x.fill(); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '800 ' + Math.round(d * .6) + 'px ' + COND; x.fillText((String(c.n).match(/[A-Za-z0-9]/) || ['?'])[0].toUpperCase(), X + d / 2, Y + d * .72); };
    return P;
  }
  var FS = '400 $ ' + SLAB, FC = '800 $ ' + COND, FB = '500 $ ' + BODY, FX = '700 $ ' + BODY, COL = { g: OK, w: GOLD, o: '#8b98b8', c: GOLD };
  function frame(p, k, art, cup) {
    var x = p.x, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#13264d'); g.addColorStop(1, '#081022'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (art) { var h = 300, s = W / art.naturalWidth; x.imageSmoothingEnabled = false; x.drawImage(art, 0, (art.naturalHeight - h / s) * .6, art.naturalWidth, h / s, 0, 0, W, h); x.imageSmoothingEnabled = true; g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(8,16,34,.80)'); g.addColorStop(.6, 'rgba(10,20,42,.72)'); g.addColorStop(1, '#11224a'); x.fillStyle = g; x.fillRect(0, 0, W, h + 1); }
    if (cup) x.drawImage(cup, 64, 50, 120, 120 * cup.naturalHeight / cup.naturalWidth);
    p.text('WEEKEND SIM CUP ' + D.n, FS, 62, 220, 122, '#fff', 790); p.text(k ? day(k) + ' night' : 'The whole weekend', FC, 54, 220, 190, GOLD, 790);
    x.strokeStyle = GOLD; x.lineWidth = 12; x.strokeRect(20, 20, W - 40, H - 40);
    x.fillStyle = '#2a3c66'; x.fillRect(64, H - 142, W - 128, 3); p.text('smallball.club/simcup', FX, 38, 64, H - 84, '#fff'); p.text('Simulated games run by fans', FB, 28, W - 64, H - 86, DIM, 420, 'right');
  }
  function one(p, o, k, pic, st) {
    var x = p.x, c = o.c, own = B.own(c.id); p.logo(c, pic, 64, 262, 190);
    x.font = '400 64px ' + SLAB; var L = [c.n], max = 740, sz = 64; if (x.measureText(c.n).width > max) { var w = c.n.split(' '), best = 1e9; for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (m < best) { best = m; L = [a, b]; } } L.forEach(function (t) { sz = Math.min(sz, p.fit(t, FS, 64, max, 34)); }); }
    var y = L.length > 1 ? 322 : 346; L.forEach(function (t, i) { p.text(t, FS, sz, 282, y + i * (sz + 6), '#fff', max, 'left', 30); }); y += (L.length - 1) * (sz + 6) + 52; p.text((own ? own + ' · ' : '') + B.names[c.bk], FX, 36, 282, y, DIM, max);
    p.box(64, 490, W - 128, 112, 18, o.k === 'o' ? '#2a3654' : COL[o.k]); p.text(o.st + (o.k === 'c' && o.st === 'CHAMPION' ? '!' : ''), FC, 76, W / 2, 572, o.k === 'o' ? INK : '#0a1326', W - 180, 'center');
    p.text(o.G.length ? (o.nw + '-' + o.nl + (k ? ' on ' + day(k) : ' this weekend')) + (k && o.all.length > o.G.length ? ', ' + o.w + '-' + o.l + ' this weekend' : '') : 'No game ' + (k ? 'on ' + day(k) : 'yet'), FC, 46, 64, 668, '#fff', W - 128);
    var bot = H - 160, foot = (o.next ? 92 : 0) + (st ? 92 : 0), top = 694, n = o.G.length, rh = Math.min(138, (bot - foot - top) / Math.max(1, n)); o.G.forEach(function (g, i) {
      var q = two(g, c.id), w = q[0].s > q[1].s, Y = top + i * rh, h = rh - 10, s = h / 108, lg = Math.max(62 * s, Math.min(40, h * .86)); p.box(64, Y, W - 128, h, Math.min(14, h / 4), '#0c1730'); p.box(64, Y, 84, h, Math.min(14, h / 4), w ? OK : '#33415f'); p.text(w ? 'W' : 'L', FC, lg, 106, Y + h / 2 + lg * .34, w ? '#06240f' : INK, 80, 'center', 10);
      var ow = B.own(q[1].id), sub = (ow ? ow + ' · ' : '') + (g.lab || '') + (k ? '' : ', ' + day(g.night)); if (s > .62) { p.text(q[1].n, FX, 40 * s, 172, Y + h / 2 - 2 * s, '#fff', 640, 'left', 24); p.text(sub, FB, 30 * s, 172, Y + h / 2 + 36 * s, DIM, 640, 'left', 20); } else p.text(q[1].n + (ow ? ' (' + ow + ')' : ''), FX, 34, 172, Y + h / 2 + 12, '#fff', 640, 'left', 24);
      p.text(q[0].s + '-' + q[1].s, FC, lg * 1.16, W - 88, Y + h / 2 + lg * .39, w ? GOLD : DIM, 190, 'right', 20); });
    var Yf = Math.min(bot - foot, top + n * rh) + 8, line = function (a, b) { p.text(a, FC, 30, 64, Yf + 30, GOLD, 300); p.text(b, FX, 36, 64, Yf + 70, '#fff', W - 128, 'left', 26); Yf += 92; };
    if (st) line('BEST BAT', st[0] + ': ' + st[1]); if (o.next) line('NEXT', o.next);
  }
  function many(p, O, k, pics, who) {
    var x = p.x, n = O.length, wn = 0, ls = 0, live = O.filter(function (o) { return o.live; }).length, ch = O.filter(function (o) { return o.st === 'CHAMPION'; }).length; O.forEach(function (o) { wn += o.nw; ls += o.nl; });
    p.text(who ? who + '\'s clubs' : 'My clubs', FS, 72, 64, 328, '#fff', W - 128); p.text(wn + '-' + ls + (k ? ' on ' + day(k) : ' this weekend') + ' · ' + (ch ? plural(ch, 'title') + (live ? ', ' : '') : '') + (live || !ch ? live + ' of ' + n + ' still in' : ''), FC, 50, 64, 392, '#fff', W - 128);
    // heights come from tall(): a card with lots of clubs gets longer instead of smaller print
    // grouped by bracket (Benton, Jan 1, 2027: "All team Share card needs to group by bracket"), top bracket first
    var GR = [4, 3, 2, 1, 6, 5].map(function (b) { return { b: b, O: O.filter(function (o) { return o.c.bk === b; }) }; }).filter(function (g) { return g.O.length; }), cols = n + GR.length * .6 > 9 ? 2 : 1, rows = GR.reduce(function (a, g) { return a + Math.ceil(g.O.length / cols); }, 0), top = 424, hd = 58, gap = 10, cw = (W - 128 - (cols - 1) * 16) / cols, rh = Math.min(132, (H - 152 - top - GR.length * hd) / rows), h = rh - gap, yy = top, AT2 = [];
    GR.forEach(function (g) {
      var a = g.O.filter(function (o) { return o.live; }).length, t = g.O.some(function (o) { return o.st === 'CHAMPION'; }) ? '' : a + ' of ' + g.O.length + ' still in'; x.fillStyle = '#2a3c66'; x.fillRect(64, yy + hd - 10, W - 128, 2); p.text(B.names[g.b], FC, 38, 64, yy + 40, GOLD, 600); if (t) p.text(t, FC, 30, W - 64, yy + 40, DIM, 300, 'right'); yy += hd;
      g.O.forEach(function (o, i) { AT2[O.indexOf(o)] = [64 + (i % cols) * (cw + 16), yy + Math.floor(i / cols) * rh]; }); yy += Math.ceil(g.O.length / cols) * rh;
    });
    O.forEach(function (o, i) {
      var X = AT2[i][0], Y = AT2[i][1], d = Math.min(h - 10, 104), tx = X + 24 + d + 14, col = COL[o.k], sz = Math.min(cols > 1 ? 30 : 42, h * .4), tag = { g: 'IN', w: 'IN, 1 LOSS', o: o.gone ? 'NOT IN' : 'OUT', c: o.st }[o.k];
      p.box(X, Y, cw, h, 12, '#0c1730'); x.save(); p.box(X, Y, cw, h, 12); x.clip(); x.fillStyle = col; x.fillRect(X, Y, 12, h); x.restore(); x.globalAlpha = o.k === 'o' ? .6 : 1; p.logo(o.c, pics[i], X + 24, Y + (h - d) / 2, d); x.globalAlpha = 1;
      x.font = FC.replace('$', sz + 'px'); var tw = x.measureText(tag).width; p.text(o.c.n, FX, sz, tx, Y + h / 2 - sz * .12, o.k === 'o' ? '#c9d2e6' : '#fff', X + cw - tx - 16 - (cols > 1 ? 0 : tw + 20), 'left', 22);
      var r = o.G.map(function (g) { var q = two(g, o.c.id); return (q[0].s > q[1].s ? 'W ' : 'L ') + q[0].s + '-' + q[1].s; }), y2 = Y + h / 2 + sz * .98, mx = X + cw - tx - 16 - (cols > 1 ? tw + 14 : 0); x.font = FC.replace('$', sz + 'px'); var t = r.join('   '); if (!r.length) t = 'No game'; else if (x.measureText(t).width > mx) t = o.nw + '-' + o.nl;
      p.text(t, FC, sz, tx, y2, DIM, mx, 'left', 18); p.text(tag, FC, sz, X + cw - 16, cols > 1 ? y2 : Y + h / 2 + sz * .32, col, 400, 'right', 18); });
  }
  function tall(O) { var C = {}; O.forEach(function (o) { C[o.c.bk] = (C[o.c.bk] || 0) + 1; }); var K = Object.keys(C), cols = O.length + K.length * .6 > 9 ? 2 : 1; return Math.max(1350, 576 + K.length * 58 + 84 * K.reduce(function (a, k) { return a + Math.ceil(C[k] / cols); }, 0)); }
  function clubs(id) {   // this owner's clubs in the cup, the ones still going first
    var L = B.owns(id), X = D.in.filter(function (c) { return c.id === id || L.indexOf(c.id) >= 0; }); return X;
  }
  function make() {
    var run = ++RUN, k = AT.k, cv = el.querySelector('canvas'), c = D.in.filter(function (x) { return x.id === AT.id; })[0], R = { c: 0, g: 1, w: 2, o: 3 }, O = AT.all ? clubs(AT.id).map(function (x) { return stand(x, k); }).sort(function (a, b) { return R[a.k] - R[b.k] || b.c.st - a.c.st; }) : [stand(c, k)]; FILE = null; busy(true);
    var F = document.fonts && document.fonts.load ? Promise.race([Promise.all([FS, FC, FB, FX].map(function (f) { return document.fonts.load(f.replace('$', '40px')); })), new Promise(function (ok) { setTimeout(ok, 4000); })]).catch(function () { }) : 0;
    return Promise.all([F, img(root + 'img/sat.webp'), img(root + 'img/cup.webp'), Promise.all(O.map(function (o) { return logo(o.c.id); })), AT.all ? '' : star(O[0])]).then(function (X) {
      if (run !== RUN) return; H = AT.all ? tall(O) : 1350; cv.height = H; var c2 = document.createElement('canvas'); c2.width = W; c2.height = H; var p = pen(c2); frame(p, k, X[1], X[2]); if (AT.all) many(p, O, k, X[3], B.own(AT.id)); else one(p, O[0], k, X[3][0], X[4]);
      cv.getContext('2d').drawImage(c2, 0, 0); cv.setAttribute('aria-label', 'Share card. ' + O.map(function (o) { return o.c.n + ': ' + o.nw + ' and ' + o.nl + ', ' + o.st.toLowerCase(); }).join('. '));
      return new Promise(function (ok) { c2.toBlob(function (b) { if (run === RUN) { FILE = b && new File([b], ('sim-cup-' + D.n + '-' + (AT.all ? (B.own(AT.id) || 'my') + '-clubs' : c.n) + (k ? '-' + day(k) : '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '') + '.png', { type: 'image/png' }); busy(false); } ok(); }, 'image/png'); });
    }).catch(function () { if (run === RUN) say('The card didn\'t draw. Close this and try again.'); });
  }
  function busy(b) { [].forEach.call(el.querySelectorAll('[data-do]'), function (x) { x.disabled = b; }); say(b ? 'Drawing your card…' : ''); }
  function say(t) { el.querySelector('.sy').textContent = t; }
  function can() { try { return !!(navigator.canShare && FILE && navigator.canShare({ files: [FILE] })); } catch (e) { return false; } }
  var CSS = '.ssh{--e:#2a3c66;box-sizing:border-box;width:min(860px,calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 32px);margin:auto;padding:0;border:2px solid #f2b705;border-radius:16px;background:#0b1428;color:#f4ebd9;font:17px/1.4 Barlow,system-ui,sans-serif;overflow:auto}.ssh::backdrop{background:rgba(3,7,16,.82)}.ssh *{box-sizing:border-box;min-width:0}.ssh .hd{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--e);background:#071021}.ssh h2{flex:1;margin:0;font:400 24px/1.15 "Alfa Slab One",Rockwell,Georgia,serif;color:#fff}' +
    '.ssh .by{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:20px;padding:16px;align-items:start}.ssh canvas{display:block;width:100%;height:auto;max-height:calc(100dvh - 130px);object-fit:contain;border-radius:10px}.ssh fieldset{border:0;margin:0 0 16px;padding:0}.ssh select{font:inherit;width:100%;min-height:46px;padding:8px 10px;border-radius:10px;border:1px solid var(--e);background:#15264a;color:#f4ebd9;color-scheme:dark}.ssh select:focus-visible{outline:3px solid #fff;outline-offset:2px}.ssh :is(legend,label){display:block;font-weight:700;margin:0 0 6px;padding:0}.ssh .rw{display:flex;flex-wrap:wrap;gap:8px}.ssh button{font:inherit;font-weight:700;min-height:46px;margin:0;padding:8px 16px;cursor:pointer;color:#f4ebd9;background:#15264a;border:1px solid var(--e);border-radius:10px}.ssh button:hover{border-color:#7f99d8}.ssh button[aria-pressed=true]{background:#2b63c9;border-color:#2b63c9;color:#fff}.ssh button:disabled{opacity:.5;cursor:default}.ssh button:focus-visible{outline:3px solid #fff;outline-offset:2px}.ssh .dn{display:grid;gap:8px}.ssh .dn .mn{background:#f2b705;border-color:#f2b705;color:#1b1400}.ssh .sy{min-height:24px;margin:10px 0 0;color:#aab5cd}' +
    '@media(max-width:620px){.ssh{width:100vw;height:100dvh;max-height:none;border:0;border-radius:0}.ssh .by{grid-template-columns:minmax(0,1fr);gap:14px;padding:12px}.ssh canvas{max-height:52dvh}.ssh .dn{grid-template-columns:1fr 1fr}.ssh .dn .mn{grid-column:1/3}.ssh fieldset{margin:0 0 12px}}';
  function paint() {
    var N = aired(), K = clubs(AT.id), c = D.in.filter(function (x) { return x.id === AT.id; })[0], ph = false; try { ph = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { }
    var bt = function (a, on, t) { return '<button type="button" ' + a + ' aria-pressed="' + on + '">' + t + '</button>'; }, cp = !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
    var F = []; try { F = (JSON.parse(localStorage.getItem('sbx-sim-follow')) || []).map(String); } catch (e) { } var L = D.in.slice().sort(function (a, b) { return a.n.localeCompare(b.n); }), opt = function (t, X) { return X.length ? '<optgroup label="' + t + '">' + X.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === AT.id ? ' selected' : '') + '>' + esc(x.n) + (B.own(x.id) ? ' (' + esc(B.own(x.id)) + ')' : '') + '</option>'; }).join('') + '</optgroup>' : ''; };
    el.querySelector('.ct').innerHTML = '<fieldset><label for="ssh-c">Club</label><select id="ssh-c">' + opt('Clubs you follow', L.filter(function (x) { return F.indexOf(x.id) >= 0; })) + opt('Every club', L.filter(function (x) { return F.indexOf(x.id) < 0; })) + '</select></fieldset>' + (K.length > 1 ? '<fieldset><legend>Show</legend><div class="rw">' + bt('data-a=""', !AT.all, 'Just this club') + bt('data-a="1"', AT.all, 'All ' + K.length + ' of ' + (B.own(AT.id) ? esc(B.own(AT.id)) + '\'s' : 'this owner\'s') + ' clubs') + '</div></fieldset>' : '') +
      (N.length > 1 ? '<fieldset><legend>Night</legend><div class="rw">' + N.map(function (k) { return bt('data-k="' + k + '"', AT.k === k, day(k)); }).join('') + bt('data-k="0"', !AT.k, 'Whole weekend') + '</div></fieldset>' : '') +
      '<div class="dn">' + (ph ? '<button type="button" class="mn" data-do="share">Share</button>' : '') + '<button type="button" data-do="save"' + (ph ? '' : ' class="mn"') + '>Save picture</button>' + (cp ? '<button type="button" data-do="copy">Copy picture</button>' : '') + '</div><p class="sy" role="status"></p>';
  }
  function act(k) {
    if (!FILE) return; var save = function () { var a = document.createElement('a'), u = URL.createObjectURL(FILE); a.href = u; a.download = FILE.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3e4); say('Saved. Post it anywhere.'); };
    if (k === 'save') save(); else if (k === 'share') { if (!can()) return save(); navigator.share({ files: [FILE] }).catch(function (e) { if (!e || e.name !== 'AbortError') save(); }); }
    else navigator.clipboard.write([new ClipboardItem({ 'image/png': FILE })]).then(function () { say('Copied. Paste it in Discord.'); }, function () { say('This browser won\'t copy pictures. Use Save picture.'); });
  }
  function open(id, all) {
    var X = SimBox.data(); D = X.D; UP = X.UP; if (!D || !D.in || !D.in.some(function (c) { return c.id === id; })) return; var N = aired(); if (!N.length) return;
    if (!el) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('dialog'); el.className = 'ssh'; el.setAttribute('aria-labelledby', 'ssh-t'); el.innerHTML = '<div class="hd"><h2 id="ssh-t">Share card</h2><button type="button" data-x="1" aria-label="Close">✕</button></div><div class="by"><canvas width="' + W + '" height="' + H + '" role="img"></canvas><div class="ct"></div></div>'; document.body.appendChild(el);
      el.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === el) return el.close(); var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-x')) return el.close(); if (b.hasAttribute('data-do')) return act(b.getAttribute('data-do')); var a = b.hasAttribute('data-a') ? 'data-a' : 'data-k', v = b.getAttribute(a); if (a === 'data-a') AT.all = !!v; else AT.k = Number(v); paint(); var f = el.querySelector('[' + a + '="' + v + '"]'); if (f) f.focus(); make(); });
      el.addEventListener('change', function (e) { if (e.target.id !== 'ssh-c') return; AT.id = e.target.value; AT.all = AT.all && clubs(AT.id).length > 1; paint(); el.querySelector('#ssh-c').focus(); make(); }); }
    AT = { id: id, all: !!all && clubs(id).length > 1, k: N[N.length - 1] }; el.querySelector('canvas').getContext('2d').clearRect(0, 0, W, H); paint(); el.showModal(); busy(true);
    return fetch(API + '/logos/index.json').then(function (r) { return r.json(); }).then(function (x) { LG = x || {}; }).catch(function () { }).then(make);
  }
  window.addEventListener('simowners', function () { if (el && el.open) { paint(); make(); } });
  return { open: open };
})();

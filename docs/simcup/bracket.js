// 🏆 The Sim Cup brackets, one copy for the whole mini-site (Benton, Jan 1, 2027: "We need to display each bracket on the Sim cup website more
// prominently once its going for results"). Used by bracket/ (the Brackets page), the top of the Sim Cup home page while a cup is on, and follow/.
// Only reads /simcup/results: games that have aired. SimBracket.board(element, { root, home }) draws it; home: true stays hidden until a game airs.
// Box scores and club windows are box.js. The older rounds fold away, so what's left to play always fits near the front. Tests: tools/simcup-bracket-test.mjs, tools/simcup-follow-test.mjs
window.SimBracket = (function () {
  var API = 'https://smallball-bot.bamafan425.workers.dev', BK = { 4: 'Elite', 3: '8 to 10★', 2: '5 to 7.9★', 1: 'Under 5★', 6: 'Mo Mode Elite', 5: 'Mo Mode 7.9★ and under' }, ORDER = [4, 3, 2, 1, 6, 5];
  // the bracket's shape for so many clubs: every game's number, round, night and the two games its clubs come from (planBracket() in the kit)
  function shape(bk, count, pis) {
    var OFF = bk === 5 ? 800 : bk === 6 ? 900 : (bk - 1) * 200, N = count - pis, straight = N - pis, S = 4, BY = {}, RT = [], i, k, r; while (S < N) S *= 2; var R = Math.log2(S), o = [1];
    while (o.length < S) o = o.reduce(function (a, x) { return a.concat([x, o.length * 2 + 1 - x]); }, []);
    var PI = []; for (i = 0; i < pis; i++) { PI.push({ side: 'P', rd: 0, src: [{ pi: [i, 0] }, { pi: [i, 1] }], n: OFF + 151 + i, night: 1, lab: 'Play-In' }); BY[PI[i].n] = PI[i]; }
    var club = function (s) { return s <= straight ? { seed: s } : s <= N ? { w: PI[s - straight - 1] } : null; }, mk = function (side, rd, a, b) { return { side: side, rd: rd, src: [a, b] }; };
    var win = function (m) { return m.src[0] && m.src[1] ? { w: m } : m.src[0] || m.src[1]; }, lose = function (m) { return m.src[0] && m.src[1] ? { l: m } : null; }, W = [[]], L = [], n = OFF, hi = 1;
    for (i = 0; i < S / 2; i++) W[0].push(mk('W', 0, club(o[i * 2]), club(o[i * 2 + 1])));
    for (r = 1; r < R; r++) { W[r] = []; for (i = 0; i < S >> (r + 1); i++) W[r].push(mk('W', r, win(W[r - 1][i * 2]), win(W[r - 1][i * 2 + 1]))); }
    for (k = 0; k < R - 1; k++) { var c = S >> (k + 2), from = k ? L[2 * k - 1].map(win) : W[0].map(lose); L[2 * k] = []; L[2 * k + 1] = [];
      for (i = 0; i < c; i++) L[2 * k].push(mk('L', 2 * k, from[i * 2], from[i * 2 + 1])); for (i = 0; i < c; i++) L[2 * k + 1].push(mk('L', 2 * k + 1, win(L[2 * k][i]), lose(W[k + 1][k % 2 ? (i + (c >> 1)) % c : c - 1 - i]))); }
    var f1 = mk('F', 0, win(W[R - 1][0]), win(L[2 * R - 3][0])), all = [W[0], L[0]]; for (k = 0; k < R - 1; k++) { all.push(W[k + 1], L[2 * k + 1]); if (L[2 * k + 2]) all.push(L[2 * k + 2]); } all.push([f1]);
    var small = { 2: { W0: 1, L0: 2 }, 3: { W0: 1, L0: 1, W1: 2, L1: 2 }, 4: { W0: 1, L0: 1, W1: 1, L1: 2, L2: 2, W2: 2 } }[R], nl = 2 * R - 2;
    all.forEach(function (rd) { var g = rd.filter(function (m) { return m.src[0] && m.src[1]; }), a = g[0]; if (!a) return;
      hi = Math.max(hi, a.side === 'F' ? 3 : small ? small[a.side + a.rd] || 3 : a.side === 'W' ? (a.rd <= 1 ? 1 : a.rd >= R - 2 ? 3 : 2) : a.rd === 0 ? 1 : a.rd >= 2 * R - 6 ? 3 : 2);
      g.forEach(function (m) { m.n = ++n; m.night = hi; BY[n] = m; m.lab = m.side === 'F' ? 'Grand final' : m.side === 'W' ? (m.rd === R - 1 ? 'Winners final' : m.rd === 0 ? 'Round 1' : m.rd === R - 2 ? 'Winners semifinal' : 'Winners round ' + (m.rd + 1)) : m.rd === nl - 1 ? 'Losers final' : m.rd === nl - 2 ? 'Losers semifinal' : 'Losers round ' + (m.rd + 1); }); });
    return { BY: BY, GF: f1.n, bye: W[0].some(function (m) { return !(m.src[0] && m.src[1]); }) };
  }
  // who gets which seed: the same sum as seeded() and playin() in the private repo's scripts/simcup-field.py (by stars, one owner's clubs kept apart), so change them together. o = a number per owner, off the sign-up list
  function seeds(list) {
    var C = list.map(function (c) { return { id: c.id, n: c.n, s: Math.round(c.st * 10), o: c.o, pi: c.pi }; }), by = function (a, b) { return b.s - a.s || a.id - b.id; }, fold = function (n) { var o = [1]; while (o.length < n) o = o.reduce(function (a, x) { return a.concat([x, o.length * 2 + 1 - x]); }, []); var p = {}; o.forEach(function (x, i) { p[x] = i; }); return p; }, meet = function (p, q) { var r = 0; while (p !== q) { p >>= 1; q >>= 1; r++; } return r; };
    var swap = function (L, i, j) { var x = L[i]; L[i] = L[j]; L[j] = x; };
    function main(L) {
      L.sort(by); var N = L.length, S = 2, lo = 0, hi = 1, T, i, j; while (S < N) S *= 2; var pos = fold(S);
      var clash = function () { var v = 0; for (var i = 0; i < N; i++) for (var j = 0; j < i; j++) if (L[i].o && L[i].o === L[j].o) { var r = meet(pos[i + 1], pos[j + 1]); v += r < 4 ? Math.pow(100, 4 - r) : r === 4 ? 1 : 0; } return v; };
      var best = clash(), moved = true; while (best && moved) { moved = false; T = []; for (lo = 0, hi = 1; lo < N; j = hi * 2, lo = hi, hi = j) for (i = lo; i < Math.min(hi, N); i++) for (j = i + 1; j < Math.min(hi, N); j++) T.push([i, j, Math.abs(L[i].s - L[j].s)]); T.sort(function (a, b) { return a[2] - b[2]; });
        for (i = 0; i < T.length; i++) { swap(L, T[i][0], T[i][1]); var v = clash(); if (v < best) { best = v; moved = true; break; } swap(L, T[i][0], T[i][1]); } }
      return L;
    }
    if (C.length <= 32) return { C: main(C), P: [] };
    var G = C.length - 32, late = C.filter(function (c) { return c.pi; }).sort(by), D0 = main(C.filter(function (c) { return !c.pi; })), P = [], pos = fold(32), i, j, k; if (late.length !== 2 * G) return null; for (i = 0; i < G; i++) P.push([late[i], late[2 * G - 1 - i]]);
    var cost = function () { var W = D0.map(function (c) { return [c.o]; }).concat(P.map(function (p) { return [p[0].o, p[1].o]; })), v = 0; P.forEach(function (p) { if (p[0].o && p[0].o === p[1].o) v += 1e6; });
      for (var i = 0; i < 32; i++) for (var j = Math.max(i + 1, D0.length); j < 32; j++) if (W[i].some(function (x) { return x && W[j].indexOf(x) >= 0; })) v += { 1: 10000, 2: 100, 3: 1 }[meet(pos[i + 1], pos[j + 1])] || 0; return v; };
    var best = cost(), moved = true, T = []; for (k = 1; k < G; k++) for (i = 0; i + k < G; i++) T.push([i, i + k]);
    while (best && moved) { moved = false; for (k = 0; k < T.length && !moved; k++) for (j = 0; j < 2; j++) { var a = P[T[k][0]], b = P[T[k][1]], go = function () { if (j) swap(P, T[k][0], T[k][1]); else { var x = a[1]; a[1] = b[1]; b[1] = x; } }; go(); var v = cost(); if (v < best) { best = v; moved = true; break; } go(); } }
    return { C: D0, P: P };
  }
  // The robot can leave a club out at the lock (no Good Match on file), and the bot's list still has it (first seen Jan 1, 2027: 42 on the list, 41 played).
  // So the field size is checked against the aired games: every winner and loser must turn up where the shape sends them. s.gone = the clubs left out, once it's sure who they are
  function fits(s) {
    for (var n in s.G) { var m = s.BY[n], g = s.G[n], ids = [g.a.id, g.b.id]; if (!m) continue; for (var i = 0; i < m.src.length; i++) { var x = m.src[i], f = s.G[(x.w || x.l || {}).n]; if (f) { var a = f.a.s > f.b.s; if (ids.indexOf(((x.w ? a : !a) ? f.a : f.b).id) < 0) return false; } else if (x.seed && g.a.seed && g.b.seed && g.a.seed !== x.seed && g.b.seed !== x.seed) return false; } } return true;
  }
  function plan(bk, L, D, UP) {
    var n = L.filter(function (c) { return c.bk === bk; }).length; for (var k = 0; k <= 6 && n - k > 3; k++) { var s = plan1(bk, L, D, UP, k); if (s && fits(s)) return s; } return null;
  }
  function plan1(bk, L, D, UP, cut) {   // null when the aired games don't fit: then the page says less instead of guessing
    L = L.filter(function (c) { return c.bk === bk; }); if (L.length < 3) return null; var N = L.length - cut, s = shape(bk, N, cut ? Math.max(0, N - 32) : L.filter(function (c) { return c.pi; }).length / 2); s.G = {};
    var ok = D.games.every(function (g) { if (g.bk !== bk || g.br === 'X') return true; s.G[g.id] = g; var m = s.BY[g.id]; if (g.id === s.GF + 1) return g.br === 'F'; return m && m.side === g.br && (g.br === 'P' || g.br === 'F' || m.rd + 1 === g.rd); });
    // the seeds, worked out from the sign-up list; dropped for good if one aired game has other clubs in it
    var U = {}; (UP.in || []).forEach(function (c) { U[c.id] = c; }); var F = L.map(function (c) { return U[c.id]; }); s.Q = ok && !cut && UP.n === D.n && F.every(function (c) { return c && c.st != null && c.o; }) ? seeds(F) : null;
    if (s.Q) for (var id in s.G) { var m = s.BY[id], g = s.G[id]; if (m && m.src.some(function (x) { var c = x.seed ? s.Q.C[x.seed - 1] : x.pi ? s.Q.P[x.pi[0]][x.pi[1]] : null; return c && c.id !== g.a.id && c.id !== g.b.id; })) { s.Q = null; break; } }
    var H = {}; for (var q in s.G) { H[s.G[q].a.id] = 1; H[s.G[q].b.id] = 1; } var idle = L.filter(function (c) { return !H[c.id]; }); s.gone = cut && idle.length === cut ? idle.map(function (c) { return c.id; }) : [];
    return ok ? s : null;
  }
  function goes(s, n, k) { for (var id in s.BY) if (s.BY[id].src.some(function (x) { return x && x[k] && x[k].n === n; })) return s.BY[id]; return null; }   // the game this one's winner (w) or loser (l) goes to
  function out(s, x) {   // who fills a slot, when it has aired
    var c = !s.Q ? null : x.seed ? s.Q.C[x.seed - 1] : x.pi ? s.Q.P[x.pi[0]][x.pi[1]] : null; if (c) return c;
    var m = x.w || x.l, g = m && s.G[m.n]; if (g) { var a = g.a.s > g.b.s; return (x.w ? a : !a) ? g.a : g.b; }
    if (!m) return { t: 'an opponent we meet on the show' }; var A = m.src.map(function (y) { return out(s, y).n; });
    return { t: (x.w ? 'the winner of ' : 'the loser of ') + (A[0] && A[1] ? A[0] + ' vs. ' + A[1] : 'a ' + m.lab.toLowerCase() + ' game') };
  }

  // whose club it is (Benton, Jan 1, 2027: "Owners name needs to accompany each team as well. On brackets and in live broadcasts"). The same file the show reads:
  // owners/owners.json, where real names are already cut to the first name. Printed as it is; a club that isn't in it, like a legend, gets no owner
  var OWN = {}, TEAMS = {}; if (typeof document !== 'undefined' && document.currentScript) fetch(document.currentScript.src.replace(/simcup\/bracket\.js.*$/, 'owners/owners.json')).then(function (r) { return r.json(); }).then(function (d) { d.owners.forEach(function (o) { var L = (o.teams || []).map(function (t) { return String(t.id); }); L.forEach(function (id) { if (o.n) OWN[id] = o.n; TEAMS[id] = L; }); }); window.dispatchEvent(new Event('simowners')); }).catch(function () { });
  function own(id) { return OWN[id] || ''; }
  function owns(id) { return TEAMS[id] || [String(id)]; }   // every club of the same owner
  function by(id) { return OWN[id] ? ' <small class="own">' + esc(OWN[id]) + '</small>' : ''; }   // after a club's name
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(t) { return new Date(t).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'America/New_York' }); }
  function when(t) { return day(t) + ', ' + new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET'; }
  var CSS = '.sbk{--g:#f2b705;--e:#2a3c66;--p:#0e1b33;--m:#aab5cd;--c:"Barlow Condensed","Arial Narrow",sans-serif;--s:"Alfa Slab One",Rockwell,Georgia,serif;margin:22px 0 0;color:#f4ebd9}.sbk *{box-sizing:border-box;min-width:0}.sbk [hidden]{display:none!important}' +
    '.sbk .top{display:flex;flex-wrap:wrap;align-items:end;gap:10px 24px}.sbk .top>div:first-child{flex:0 1 auto}.sbk .go{margin-left:auto}.sbk .top h1,.sbk .top h2{margin:0;font:400 clamp(32px,4.4vw,52px)/1.05 var(--s);color:#fff}.sbk .top p{margin:8px 0 0;font-size:18px}.sbk .go{display:flex;flex-wrap:wrap;gap:10px}.sbk .go a{padding:12px 20px;border-radius:999px;font-weight:700;text-decoration:none}' +
    '.sbk .tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:18px 0 0}.sbk button{font:inherit;cursor:pointer}.sbk .tabs button{margin:0;min-height:0;text-align:left;border-radius:12px;padding:12px 16px 13px;background:var(--p);border:2px solid var(--e);color:#f4ebd9;font-weight:400;line-height:1.3;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start}.sbk .tabs button:hover{border-color:#5a75b5}.sbk .tabs button[aria-pressed=true]{background:var(--g);border-color:var(--g);color:#1b1400}' +
    '.sbk .tabs b{display:block;font:400 24px/1.1 var(--s);margin:0 0 5px}.sbk .tabs span{display:block;font-size:16px}.sbk .tabs i{display:inline-block;font-style:normal;font-weight:700;font-size:15px;background:#2b63c9;color:#fff;border-radius:6px;padding:0 8px;margin:6px 0 0}' +
    '.sbk h3{margin:26px 0 2px;font:400 26px/1.15 var(--s);color:#fff}.sbk .sub{margin:0 0 12px;color:var(--m)}.sbk .hd{display:flex;flex-wrap:wrap;align-items:end;gap:0 28px}.sbk .more{margin:0 0 12px;min-height:44px;padding:8px 16px;border-radius:999px;background:none;border:1px solid var(--e);color:#f4ebd9;font-weight:700}' +
    '.sbk .bd{display:flex;overflow-x:auto;padding:0 2px 14px}.sbk .bk-rd{flex:1 0 262px;max-width:420px;display:flex;flex-direction:column;padding-right:34px}.sbk .bk-rd:last-child{padding-right:0}.sbk .bk-rd h4{margin:0 0 10px;padding:0 0 7px;border-bottom:3px solid var(--e);font:800 21px/1.1 var(--c);color:#fff}.sbk .bk-rd h4 small{display:block;font:500 15px/1.3 Barlow,system-ui,sans-serif;color:var(--m)}.sbk .bk-rd.now h4{border-color:var(--g)}' +
    '.sbk .col{flex:1;display:flex;flex-direction:column}.sbk .slot{flex:1 1 0;position:relative;display:flex;flex-direction:column}.sbk .cell{flex:1 1 0;position:relative;display:flex;flex-direction:column;justify-content:center;padding:5px 0}' +
    '.sbk .slot.lk2::after{content:"";position:absolute;left:100%;width:17px;top:25%;bottom:25%;border:2px solid #40568c;border-left:0;border-radius:0 8px 8px 0}.sbk .slot.lk1::after{content:"";position:absolute;left:100%;width:17px;top:50%;border-top:2px solid #40568c}.sbk .cell.fed::before{content:"";position:absolute;right:100%;width:17px;top:50%;border-top:2px solid #40568c}' +
    '.sbk .m{background:var(--p);border:1px solid var(--e);border-radius:10px;overflow:hidden}.sbk .m.tbd{background:none;border-style:dashed}.sbk .m p{display:flex;align-items:center;gap:8px;margin:0;padding:3px 11px 3px 8px;height:46px;font-size:16px;line-height:1.2}.sbk .own{font-weight:400;color:var(--m);font-size:15px}.sbk .m .own{display:block;overflow:hidden;text-overflow:ellipsis;font-size:14px}.sbk .bk-me .own{color:#dce7ff}.sbk .ch .own{font-size:20px;color:#f4ebd9}.sbk .m p+p{border-top:1px solid #1d2d52}.sbk .m span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sbk .m em{font-style:normal;flex:none;width:24px;height:24px;border-radius:50%;background:center/contain no-repeat;display:grid;place-items:center;font:800 14px/1 var(--c);color:#fff}.sbk .m b{font:800 21px/1 var(--c);font-variant-numeric:tabular-nums}' +
    '.sbk .lo{color:var(--m)}.sbk .lo em{opacity:.55}.sbk .wi{font-weight:700;color:#fff}.sbk .wi b{color:var(--g)}.sbk .q{color:var(--m);font-size:15px!important}.sbk .bk-me{background:#2b63c9;color:#fff;font-weight:700}.sbk .bk-me.lo{background:#27406f;color:#f4ebd9}.sbk .bk-me.wi b{color:#fff}.sbk .gf .m{border:2px solid var(--g)}' +
    '.sbk .pi{border:2px dashed var(--g);border-radius:14px;padding:14px;margin:20px 0 0}.sbk .pi h3{margin:0;color:var(--g)}.sbk .gs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}' +
    '.sbk .ch{display:flex;align-items:center;gap:16px;margin:20px 0 0;padding:16px 20px;border:2px solid var(--g);border-radius:14px;background:#2a1e06}.sbk .ch img{height:78px;width:auto}.sbk .ch b{display:block;font:400 clamp(26px,4vw,42px)/1.05 var(--s);color:var(--g)}.sbk .ch small{font-size:17px}' +
    '.sbk .sc{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:0 28px}.sbk .sc li{padding:9px 0;border-top:1px solid #1d2d52;line-height:1.35;overflow-wrap:anywhere}.sbk .sc small{display:block;font-size:15px;color:var(--m)}.sbk .sc li:hover b,.sbk [data-club]:hover span{text-decoration:underline}.sbk .sc u{color:var(--g);white-space:nowrap}.sbk .m.dn:hover{border-color:var(--g)}.sbk .fnd{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:18px 0 0}.sbk .mc{display:flex;gap:10px;overflow-x:auto;max-width:100%;padding:3px}.sbk .mc button{flex:none}.sbk .fnd select{font:inherit;max-width:100%;min-height:46px;padding:9px 12px;border-radius:10px;border:1px solid var(--e);background:#15264a;color:#f4ebd9;color-scheme:dark}.sbk .fnd button{margin:0;min-height:46px;text-align:left;line-height:1.2;padding:6px 14px;border-radius:10px;border:1px solid #2b63c9;background:#15264a;color:#fff;font-weight:700}.sbk .fnd button:hover{background:#2b63c9}.sbk .fnd small{display:block;font-weight:400;font-size:15px}.sbk .ft{margin:14px 0 0}.sbk a{color:var(--g)}.sbk .go .one-main,.sbk .go .one-alt{color:inherit}' +
    '.sbk :is(button,a,.bd):focus-visible{outline:3px solid #fff;outline-offset:2px}@media(max-width:620px){.sbk .go{margin:0;flex:1 1 100%}.sbk .tabs{grid-template-columns:1fr 1fr}.sbk .tabs button{padding:10px 12px}.sbk .tabs b{font-size:20px}.sbk .go a{flex:1;text-align:center}.sbk .bk-rd{flex-basis:244px}}';
  function board(el, o) {
    var D = null, UP = null, LG = {}, B = 0, OLD = {}, IDS = [], LAST = false, root = o.root || ''; if (!document.getElementById('sbk-css')) { var st = document.createElement('style'); st.id = 'sbk-css'; st.textContent = CSS; document.head.appendChild(st); } el.className = 'sbk';
    function get(q) { return fetch(API + '/simcup' + q, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (x) { if (!x.ok) throw 0; return x; }); }
    function paren(id) { return own(id) ? ' (' + esc(own(id)) + ')' : ''; }
    function mine(id) { return IDS.indexOf(String(id)) >= 0; }
    function row(c, sc, ot) { return '<p class="' + (mine(c.id) ? 'bk-me ' : '') + (sc == null ? '' : sc > ot ? 'wi' : 'lo') + '" title="' + esc(c.n) + '"' + (sc == null ? ' data-club="' + esc(c.id) + '" role="button" tabindex="0"' : '') + '><em aria-hidden="true" style="' + (LG[c.id] ? 'background-image:url(' + API + '/logos/' + encodeURIComponent(c.id) + '.png?v=' + Number(LG[c.id]) + ')' : 'background-color:hsl(' + (Number(c.id) * 47 % 360) + ' 45% 38%)') + '">' + (LG[c.id] ? '' : esc((String(c.n).match(/[A-Za-z0-9]/) || ['?'])[0].toUpperCase())) + '</em><span>' + esc(c.n) + by(c.id) + '</span>' + (sc == null ? '' : '<b>' + sc + '</b>') + '</p>'; }
    function wait(t) { return '<p class="q"' + (t ? ' title="' + esc(t) + '"><span>' + esc(t) + '</span>' : ' aria-label="To be decided">') + '</p>'; }
    function game(s, m) {
      var g = s.G[m.n]; if (g) return '<div class="m dn" data-g="' + m.n + '"' + SimBox.tap(g) + '>' + row(g.a, g.a.s, g.b.s) + row(g.b, g.b.s, g.a.s) + '</div>'; var n = 0;
      var h = m.src.map(function (x) { var c = out(s, x); if (c.n) { n++; return row(c); } var f = x.w || x.l, A = f ? f.src.map(function (y) { return out(s, y).n; }) : [];
        return wait(m.side === 'F' ? (x.w && x.w.side === 'W' ? 'Winners bracket champion' : 'Losers bracket champion') : x.w && A[0] && A[1] ? A[0] + ' or ' + A[1] : x.l ? 'Loser, ' + x.l.lab.toLowerCase() : ''); }).join(''); return '<div class="m' + (n ? '' : ' tbd') + '" data-g="' + m.n + '">' + h + '</div>';
    }
    function tree(s, k, gone) {   // one side as columns. Each column is cut in slots, one per game of the next round, so games sit right beside the one they feed
      var at = {}, R = []; Object.keys(s.BY).map(Number).sort(function (a, b) { return a - b; }).forEach(function (n) { var m = s.BY[n]; if (k === 'W' ? m.side !== 'W' && m.side !== 'F' : m.side !== k) return; if (!at[m.lab]) { at[m.lab] = { t: m.lab, M: [] }; R.push(at[m.lab]); } at[m.lab].M.push(m); });
      if (k === 'W' && s.G[s.GF + 1]) R.push({ t: 'One more for the title', M: [{ n: s.GF + 1, side: 'F', night: 3, src: [] }] });
      var i = R.findIndex(function (r) { return r.M.some(function (m) { return !s.G[m.n]; }); }), from = Math.min(i < 0 ? R.length : Math.max(0, i - 1), Math.max(0, R.length - 3)), hide = gone ? 0 : from; if (!R.length) return { h: '', hid: 0 };
      var V0 = R.slice(hide), SZ = {}, lo = 1;   // each game's share of the height, worked back from the last round, so uneven brackets line up too
      V0.slice().reverse().forEach(function (r, j, X) { var nx = X[j - 1]; if (nx && r.M[0].side !== 'F') nx.M.forEach(function (m) { var F = m.src.filter(function (x) { return x.w && r.M.indexOf(x.w) >= 0; }); F.forEach(function (x) { SZ[x.w.n] = SZ[m.n] / F.length; }); }); r.M.forEach(function (m) { if (!SZ[m.n]) SZ[m.n] = 1 / r.M.length; lo = Math.min(lo, SZ[m.n]); }); });
      return { hid: from, h: '<div class="bd" data-s="' + k + '" tabindex="0" role="region" aria-label="' + (k === 'W' ? 'Winners' : 'Losers') + ' bracket">' + V0.map(function (r, j, V) {
        var nx = V[j + 1], pv = V[j - 1], cell = function (m) { return '<div class="cell' + (pv && m.src.some(function (x) { return x.w && pv.M.indexOf(x.w) >= 0; }) ? ' fed' : '') + '">' + game(s, m) + '</div>'; }, wide = nx && r.M[0].side !== 'F' ? nx.M.map(function (m) { return m.src.filter(function (x) { return x.w && r.M.indexOf(x.w) >= 0; }).map(function (x) { return x.w; }); }) : r.M.map(function (m) { return [m]; }), ends = !(nx && r.M[0].side !== 'F');
        var t = (D.nights || [])[r.M[0].night - 1], left = r.M.filter(function (m) { return !s.G[m.n]; }).length;
        return '<div class="bk-rd' + (i >= 0 && R[i] === r ? ' now' : '') + (r.M[0].side === 'F' ? ' gf' : '') + '"><h4>' + esc(r.t) + '<small>' + (!left ? 'Done' : t ? (Date.now() > t && Date.now() < t + 5 * 36e5 ? 'Tonight' : day(t)) : '') + '</small></h4><div class="col" style="min-height:' + Math.round(104 / lo) + 'px">' + wide.map(function (X, i) { return '<div class="slot ' + (ends ? '' : X.length > 1 ? 'lk2' : X.length ? 'lk1' : '') + '" style="flex-grow:' + SZ[(ends ? r : nx).M[i].n] * 100 + '">' + X.map(cell).join('') + '</div>'; }).join('') + '</div></div>'; }).join('') + '</div>' };
    }
    function tally(b, s) {   // unbeaten, one loss, out, and the champion, from the aired games
      var C = {}, T = { w: 0, l: 0, all: 0, mine: 0 }, GS = D.games.filter(function (g) { return g.bk === b && g.br !== 'X'; }); D.in.forEach(function (c) { if (c.bk === b && !(s && s.gone.indexOf(c.id) >= 0)) { C[c.id] = 0; T.all++; if (mine(c.id)) T.mine++; } });
      GS.forEach(function (g) { var x = g.a.s > g.b.s ? g.b.id : g.a.id; C[x] = (C[x] || 0) + (g.br === 'P' ? 2 : 1); }); Object.keys(C).forEach(function (k) { if (!C[k]) T.w++; else if (C[k] === 1) T.l++; });
      var P = ((D.res || {})[b] || {}).places; T.champ = P && P[0] ? D.in.filter(function (c) { return c.id === String(P[0]); })[0] : GS.some(function (g) { return g.br === 'F'; }) && T.w + T.l === 1 ? D.in.filter(function (c) { return C[c.id] < 2; })[0] : null; T.n = GS.length; return T;
    }
    function draw() {
      var SP = {}, on = ORDER.filter(function (b) { return D.in.some(function (c) { return c.bk === b; }); }), T = {}, now = Date.now(), N = D.nights || [], live = !LAST && N.some(function (t) { return now > t && now < t + 5 * 36e5; }), next = N.filter(function (t) { return t > now; })[0], any = D.games.length;
      if (o.home && (!any || LAST || D.off)) { el.hidden = true; return; } el.hidden = false; on.forEach(function (b) { SP[b] = plan(b, D.in, D, UP || {}); T[b] = tally(b, SP[b]); });
      if (on.indexOf(B) < 0) { var g = D.games.filter(function (x) { return on.indexOf(x.bk) >= 0; }).sort(function (x, y) { return (y.t || 0) - (x.t || 0); })[0]; B = on.filter(function (b) { return T[b].mine; })[0] || (g && g.bk) || on[0] || 0; }
      var H = o.home ? 'h2' : 'h1', done = on.length && on.every(function (b) { return T[b].champ; }), sc = {}; [].forEach.call(el.querySelectorAll('.bd'), function (x) { sc[x.getAttribute('data-b') + x.getAttribute('data-s')] = x.scrollLeft; });
      var h = '<div class="top"><div><' + H + '>' + (LAST ? 'Last Sim Cup\'s brackets' : done ? 'The final brackets' : live ? 'The brackets, live' : 'The brackets') + '</' + H + '><p>' + (D.off ? 'This Sim Cup was called off.' : !on.length ? 'The brackets go up here once sign-ups close' + (UP && UP.close ? ', ' + when(UP.close) : '') + '. <a href="' + root + 'follow/">See the preview</a> from today\'s sign-ups.' : LAST ? 'Sim Cup ' + D.n + ', start to finish. <a href="' + root + 'follow/">See the preview</a> for the next one.' : live ? 'The show is on now. Scores go up here as each game airs.' : done ? 'Every game has aired.' : next ? 'Next games: ' + when(next) + '. Scores go up as each game airs.' : 'Scores go up as each game airs.') + '</p></div><div class="go">' + (live ? '<a class="one-main" href="https://www.twitch.tv/SmallBallSportsNetwork">Watch on SBSN</a>' : '') + '<a class="one-alt" href="' + root + 'follow/">Follow my team</a></div></div>';
      if (on.length && !D.off) {
        // your clubs, then every club: one tap to its games and box scores
        var mc = IDS.map(function (id) { return D.in.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean).map(function (c) { var G = D.games.filter(function (g) { return g.br !== 'X' && (g.a.id === c.id || g.b.id === c.id); }).sort(function (x, y) { return (y.br === 'P') - (x.br === 'P') || x.id - y.id; }), g = G[G.length - 1], q = g && (g.a.id === c.id ? [g.a, g.b] : [g.b, g.a]); return '<button type="button" data-club="' + esc(c.id) + '">' + esc(c.n) + '<small>' + (g ? 'Last game: ' + (q[0].s > q[1].s ? 'won ' : 'lost ') + q[0].s + '-' + q[1].s : 'No games yet') + '</small></button>'; }).join('');
        h += '<div class="fnd">' + (mc ? '<div class="mc">' + mc + '</div>' : '') + (mc && any ? '<button type="button" data-share-all="' + esc(IDS.filter(function (id) { return D.in.some(function (c) { return c.id === id; }); })[0]) + '">Make a share card</button>' : '') + '<select aria-label="Find a club"><option value="">Find a club\'s games</option>' + on.map(function (b) { return '<optgroup label="' + BK[b] + '">' + D.in.filter(function (c) { return c.bk === b; }).sort(function (x, y) { return x.n.localeCompare(y.n); }).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.n) + paren(c.id) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></div>';
        h += '<div class="tabs" role="group" aria-label="Brackets">' + on.map(function (b) { var t = T[b]; return '<button type="button" data-b="' + b + '" aria-pressed="' + (b === B) + '"><b>' + BK[b] + '</b><span>' + (t.champ ? '🏆 ' + esc(t.champ.n) : !t.n ? t.all + ' clubs' : t.w + ' unbeaten, ' + t.l + ' with one loss') + '</span>' + (t.mine ? '<i>' + t.mine + ' you follow</i>' : '') + '</button>'; }).join('') + '</div>';
        var t = T[B], s = SP[B], GS = D.games.filter(function (g) { return g.bk === B && g.br !== 'X'; });
        if (t.champ) h += '<div class="ch"><img src="' + root + 'img/cup.webp" width="223" height="335" alt=""><div><small>' + BK[B] + ' champion</small><b>' + esc(t.champ.n) + '</b>' + by(t.champ.id) + '</div></div>';
        if (s) {
          var W = tree(s, 'W', OLD[B]), L = tree(s, 'L', OLD[B]), PI = Object.keys(s.BY).map(function (n) { return s.BY[n]; }).filter(function (m) { return m.side === 'P'; }), pOpen = PI.some(function (m) { return !s.G[m.n]; });
          if (PI.length && (pOpen || OLD[B])) h += '<div class="pi"><h3>Play-In</h3><p class="sub">One game to get into the bracket. The loser is out.</p><div class="gs">' + PI.map(function (m) { return game(s, m); }).join('') + '</div></div>';
          h += '<div class="hd"><div><h3>Winners bracket</h3><p class="sub">' + (s.Q && !GS.length ? 'Expected matchups until the first game airs. ' : '') + 'No losses yet. Lose here and you drop down to the losers bracket. Tap a game for its box score.</p></div>' + (W.hid || L.hid || (PI.length && !pOpen) ? '<button type="button" class="more" data-old="1" aria-expanded="' + !!OLD[B] + '">' + (OLD[B] ? 'Hide the earlier rounds' : 'Show the earlier rounds') + '</button>' : '') + '</div>' + W.h.replace('data-s', 'data-b="' + B + '" data-s') + '<h3>Losers bracket</h3><p class="sub">One loss. Lose again and you\'re out. The last club left plays in the grand final.</p>' + L.h.replace('data-s', 'data-b="' + B + '" data-s');
        } else h += '<p class="sub" style="margin-top:20px">We can\'t draw this bracket right now, but here is every score.</p>';
        var X = GS.slice().sort(function (x, y) { return (y.t || 0) - (x.t || 0) || y.id - x.id; }); if (s) X = X.slice(0, 6);
        if (X.length) h += '<h3>' + (s ? 'Latest scores' : 'Scores') + '</h3><ul class="sc">' + X.map(function (g) { var w = g.a.s > g.b.s ? [g.a, g.b] : [g.b, g.a]; return '<li' + SimBox.tap(g) + '><b>' + esc(w[0].n) + ' ' + w[0].s + '</b>' + paren(w[0].id) + ', ' + esc(w[1].n) + ' ' + w[1].s + paren(w[1].id) + '<small>' + esc(g.lab || '') + (g.star ? '. ' + esc(String(g.star).replace(/\.$/, '')) + '.' : '') + ' <u>Box score</u></small></li>'; }).join('') + '</ul>';
        h += '<p class="ft"><a href="' + root + 'results/">Box scores and every game in the record book</a></p>';
      }
      el.innerHTML = h; [].forEach.call(el.querySelectorAll('.bd'), function (x) { x.scrollLeft = sc[x.getAttribute('data-b') + x.getAttribute('data-s')] || 0; });
    }
    var SAW = '', GO = !o.home && /[#&]g=(\d+)/.exec(location.hash), CUP = !o.home && (/[#&]n=(\d+)/.exec(location.hash) || [])[1];
    function load() {
      try { IDS = (JSON.parse(localStorage.getItem('sbx-sim-follow')) || []).map(String); } catch (e) { IDS = []; }
      return Promise.all([get('/results' + (CUP ? '?n=' + CUP : '')), get('').catch(function () { return null; }), fetch(API + '/logos/index.json').then(function (r) { return r.json(); }).catch(function () { return LG; })]).then(function (X) {
        D = X[0]; UP = X[1]; LG = X[2] || {}; LAST = false; D.in = D.in || []; D.games = D.games || [];
        if (D.in.length && CUP && CUP < D.cups) { LAST = true; UP = null; } if (D.in.length || o.home || !(D.n > 1)) return; return get('/results?n=' + (D.n - 1)).then(function (p) { if (p.in && p.in.length && !p.off) { D = p; LAST = true; UP = null; } }).catch(function () { });
      }).then(function () {
        SimBox.use(D, UP); var k = JSON.stringify([D, IDS, LG, Math.floor(Date.now() / 36e5)]); if (k === SAW || (SAW && el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT')) return; SAW = k;   // nothing new: leave the page alone
        if (GO && gameIn(GO[1])) B = gameIn(GO[1]).bk; draw(); if (GO) { SimBox.game(GO[1]); GO = null; }
      }).catch(function () { if (!D && !o.home) el.innerHTML = '<h1>The brackets</h1><p>The games didn\'t load. Refresh in a minute.</p>'; });
    }
    function gameIn(id) { return D.games.filter(function (g) { return g.id === Number(id); })[0]; }
    el.addEventListener('change', function (e) { var v = e.target.value; if (e.target.tagName === 'SELECT' && v) { e.target.value = ''; e.target.blur(); SimBox.club(v); } });
    window.addEventListener('simowners', function () { if (D) draw(); });
    window.addEventListener('simfollow', function (e) { IDS = e.detail; if (D) draw(); });
    el.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.hasAttribute('data-club')) return; var k = b.getAttribute('data-b'); if (k) { B = Number(k); if (!o.home) try { history.replaceState(null, '', '#b=' + k); } catch (x) { } } else OLD[B] = !OLD[B]; draw(); var q = el.querySelector(k ? '[data-b="' + k + '"]' : '[data-old]'); if (q) q.focus({ preventScroll: true }); });
    if (!o.home) { B = Number((/b=(\d)/.exec(location.hash) || [])[1]) || 0; window.addEventListener('hashchange', function () { B = Number((/b=(\d)/.exec(location.hash) || [])[1]) || B; if (D) draw(); }); }
    setInterval(function () { if (!document.hidden) load(); }, 60000); return load();
  }
  return { names: BK, own: own, owns: owns, by: by, shape: shape, seeds: seeds, plan: plan, goes: goes, out: out, board: board };
})();

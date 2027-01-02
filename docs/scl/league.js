// 🎓 smallball.club/scl/: the tabs, and the Standings, Coaches Poll, Brackets and Honors behind them.
// Data: standings.json, rankings.json, brackets.json, honors.json, champions.json = SCL's own public feeds
// (https://scl.smallball.fans/developers/), copied by scripts/scl-schedule.mjs. SCL decides every position, tie, poll and
// award: this file shows them and never works them out. The one count of our own (most titles) says so.
// The page's own script (index.html) gives us schools through window.sclPage. Test: node tools/scl-page-test.mjs
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, P = window.sclPage, esc = P.esc, SITE = 'https://scl.smallball.fans', TABS = ['games', 'standings', 'poll', 'brackets', 'honors', 'schools', 'kit'];
  var NEED = { standings: ['standings'], poll: ['rankings'], brackets: ['brackets', 'standings'], honors: ['honors', 'champions'] }, got = {}, tab = '';
  var link = function (url, words) { return '<a href="' + esc(/^https:\/\/scl\.smallball\.fans\//.test(url || '') ? url : SITE) + '" target="_blank" rel="noopener">' + words + '</a>'; };
  var credit = function (d, url, what) { return '<p class="note lg-from">' + what + ' from the ' + link(url, 'SmallBall College League') + ', which has the final word. Last checked ' + P.when(d.updated) + '.' + (Date.now() - d.updated > 12 * 36e5 ? ' <b>That\'s a while ago, so check SCL\'s site for anything newer.</b>' : '') + '</p>'; };
  var empty = function (h, p) { return '<div class="box lg-empty"><h3>' + h + '</h3><p>' + p + '</p></div>'; };
  var words = function (s) { s = String(s || '').replace(/[-_]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  var mine = function (sid) { return sid && sid === P.mine() ? ' class="lg-me"' : ''; };
  var rec = function (r) { return r ? r.w + '-' + r.l + (r.t ? '-' + r.t : '') : '–'; }, some = function (r) { return !!r && r.w + r.l + r.t > 0; };
  function nameOf(eid) {   // "69:boston-college" -> "Boston College"
    var n = ''; if (!eid) return n;
    ((got.standings || {}).conferences || []).forEach(function (c) { c.teams.forEach(function (t) { if (t.entryId === eid) n = t.schoolName; }); });
    var sid = String(eid).replace(/^\d+:/, ''); return n || P.school(sid) || words(sid);
  }

  var DRAW = {
    standings: function () {
      var d = got.standings, url = SITE + '/competition/results?season=' + d.season, any = d.conferences.some(function (c) { return c.teams.some(function (t) { return some(t.overallRecord); }); }), settle = false;
      if (!d.conferences.length) return empty('No standings yet', 'They show up here as soon as SCL posts them.') + credit(d, url, 'Standings');
      var h = d.conferences.map(function (c) {
        var on = c.teams.some(function (t) { return some(t.overallRecord); }), at = {}; c.teams.forEach(function (t) { at[t.position] = (at[t.position] || 0) + 1; });
        return '<div class="box"><h3>' + esc(c.name) + '</h3><table class="lg-t"><thead><tr><th scope="col"><span class="lg-sr">Place</span></th><th scope="col">School</th><th scope="col">Conf.</th><th scope="col">Overall</th><th scope="col" class="lg-x">Runs</th><th scope="col" class="lg-x">Streak</th></tr></thead><tbody>' + c.teams.map(function (t) {
          var tie = on && t.position && at[t.position] > 1, wait = on && t.reviewRequired; if (wait) settle = true;
          return '<tr' + mine(t.schoolId) + '><td>' + (on && t.position ? (tie ? 'T' : '') + t.position : '–') + (wait ? '*' : '') + '</td><th scope="row">' + P.team({ id: t.clubId, s: t.schoolName }) + '</th><td>' + rec(t.conferenceRecord) + '</td><td>' + rec(t.overallRecord) + '</td><td class="lg-x">' + t.runsFor + '-' + t.runsAgainst + '</td><td class="lg-x">' + (t.playedStreak ? esc(words(t.playedStreak.result).charAt(0)) + t.playedStreak.games : '–') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }).join('');
      return (any ? '' : '<p>No games have counted yet, so everybody starts even.</p>') + '<div class="lg-two">' + h + '</div>' + (settle ? '<p class="note">* SCL is still settling this place.</p>' : '') + credit(d, url, 'Standings');
    },
    poll: function () {
      var d = got.rankings, url = SITE + '/competition/results?season=' + d.season + '#coaches-poll', p = d.poll, wk = p ? p.week : d.rankingWeek, inn = d.rankings.filter(function (r) { return r.ranked; }), out = d.rankings.filter(function (r) { return !r.ranked && r.points > 0; });
      if (!inn.length) return empty('No poll yet', 'SCL\'s owners vote on the best teams once games are played. The first poll shows up here when SCL posts it.') + credit(d, url, 'Coaches Poll');
      var before = d.previousRankingWeek != null || inn.some(function (r) { return r.previousRank != null; });
      return '<h3>' + (wk == null ? 'Latest poll' : 'Week ' + wk + ' poll') + '</h3><div class="box lg-poll"><table class="lg-t"><thead><tr><th scope="col"><span class="lg-sr">Rank</span></th><th scope="col">School</th>' + (before ? '<th scope="col">Move</th>' : '') + '<th scope="col">Points</th></tr></thead><tbody>' + inn.map(function (r) {
        var up = r.previousRank == null ? null : r.previousRank - r.rank;
        return '<tr' + mine(r.schoolId) + '><td>' + r.rank + '</td><th scope="row">' + esc(r.schoolName) + (r.firstPlaceVotes ? ' <span class="note">(' + P.plural(r.firstPlaceVotes, 'first-place vote') + ')</span>' : '') + '</th>' + (before ? '<td>' + (up == null ? 'New' : up > 0 ? 'Up ' + up : up < 0 ? 'Down ' + -up : 'Same') + '</td>' : '') + '<td>' + r.points + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (out.length ? '<p class="note" style="margin-top:10px">Also got votes: ' + out.map(function (r) { return esc(r.schoolName) + ' ' + r.points; }).join(', ') + '.</p>' : '') + (p && p.ballotCount ? '<p class="note">' + P.plural(p.ballotCount, 'ballot') + (p.publishedAt ? ', posted ' + P.when(Date.parse(p.publishedAt)) : '') + '.</p>' : '') + credit(d, url, 'Coaches Poll');
    },
    brackets: function () {
      var d = got.brackets, url = SITE + '/competition/postseason?season=' + d.season;
      if (!d.tournaments.length) return empty('No brackets yet', 'Conference tournaments and the College World Series come after the regular season. Their brackets show up here when SCL sets them.') + credit(d, url, 'Brackets');
      return d.tournaments.map(function (t) {
        var seed = {}, by = {}, M = {}, R = {}; t.seeds.forEach(function (s) { seed[s.entryId] = s.seed; by[s.seed] = s.entryId; }); t.matches.forEach(function (m) { M[m.id] = m; (R[m.round == null ? '' : m.round] = R[m.round == null ? '' : m.round] || []).push(m); });
        var side = function (m, eid, src) {   // S:n = seed n, W:id / L:id = winner / loser of that match
          var k = /^([SWL]):(.+)$/.exec(src || '') || []; if (!eid && k[1] === 'S') eid = by[k[2]];
          var won = eid && m.winnerEntryId === eid;
          return '<li' + (won ? ' class="lg-won"' : '') + '>' + (eid ? (seed[eid] ? '<i>' + seed[eid] + '</i> ' : '') + esc(nameOf(eid)) + (won ? ' <b>won</b>' : '') : '<span class="note">' + (k[1] === 'S' ? 'Seed ' + esc(k[2]) : k[1] && M[k[2]] ? (k[1] === 'W' ? 'Winner' : 'Loser') + ' of ' + esc(M[k[2]].name) : 'To be decided') + '</span>') + '</li>';
        };
        return '<div class="lg-cup"><h3>' + link(t.officialUrl || url, esc(t.name)) + '</h3>' + (t.champion ? '<p class="lg-champ">🏆 ' + esc(P.school(t.champion.schoolId) || nameOf(t.champion.entryId)) + ' won it all</p>' : '') + '<div class="lg-rounds" tabindex="0" role="group" aria-label="' + esc(t.name) + ' bracket">' + Object.keys(R).sort(function (a, b) { return a - b; }).map(function (r) {
          return '<div><h4>' + (r === '' ? 'Games' : 'Round ' + esc(r)) + '</h4>' + R[r].map(function (m) { return '<div class="box"><small>' + esc(m.name) + (m.winsNeeded > 1 ? ', first to ' + m.winsNeeded + ' wins' : '') + '</small><ul>' + side(m, m.leftEntryId, m.leftSource) + side(m, m.rightEntryId, m.rightSource) + '</ul></div>'; }).join('') + '</div>';
        }).join('') + '</div></div>';
      }).join('') + credit(d, url, 'Brackets');
    },
    honors: function () {
      var d = got.honors, c = got.champions, H = {}, A = {}, n = {}, known = c.champions.filter(function (x) { return x.schoolName; });
      d.programHonors.forEach(function (x) { (H[x.honor] = H[x.honor] || []).push(x); }); d.awards.forEach(function (x) { (A[x.week] = A[x.week] || []).push(x); });
      var h = Object.keys(H).map(function (k) { return '<div class="box"><h3>' + esc(words(k)) + '</h3><ul>' + H[k].map(function (x) { return '<li' + mine(x.schoolId) + '>' + esc(x.schoolName) + (x.seed ? ' <span class="note">(seed ' + x.seed + ')</span>' : '') + '</li>'; }).join('') + '</ul></div>'; }).join('') +
        Object.keys(A).sort(function (a, b) { return b - a; }).map(function (w) { return '<div class="box"><h3>Awards, week ' + esc(w) + '</h3><ul>' + A[w].map(function (x) { return '<li><b>' + esc(words(x.award)) + '</b>' + (x.scope ? ' <span class="note">' + esc(words(x.scope)) + '</span>' : '') + '<br>' + (x.winners.map(function (v) { var s = v.schools.map(function (q) { return esc(P.school(q) || q); }).join(', '); return v.nickname ? esc(v.nickname) + (s ? ' (' + s + ')' : '') : s; }).join('; ') || 'No winner') + '</li>'; }).join('') + '</ul></div>'; }).join('');
      known.forEach(function (x) { n[x.schoolName] = (n[x.schoolName] || 0) + 1; });
      var most = Object.keys(n).filter(function (k) { return n[k] > 2; }).sort(function (a, b) { return n[b] - n[a] || a.localeCompare(b); }), gone = c.champions.length - known.length;
      return '<h3>Season ' + esc(d.season) + '</h3>' + (h ? '<div class="grid lg-hon">' + h + '</div>' : empty('No honors yet', 'Conference titles, postseason spots and weekly awards show up here as SCL gives them out.')) +
        '<h3 class="lg-gap">🏆 Past champions</h3>' + (most.length ? '<p>Most titles: ' + most.map(function (k) { return '<b>' + esc(k) + '</b> ' + n[k]; }).join(', ') + '. <span class="note">That\'s our own count' + (gone ? ', and it leaves out the ' + P.plural(gone, 'season') + ' with no champion on record' : '') + '.</span></p>' : '') +
        '<ol class="lg-past">' + c.champions.map(function (x) { return '<li><span class="note">Season ' + esc(x.season) + '</span> ' + (x.schoolName ? P.team({ id: x.clubId, s: x.schoolName }) : '<span class="note">Not known</span>') + '</li>'; }).join('') + '</ol>' + credit(d, SITE + '/hall-of-fame/', 'Honors and past champions');
    }
  };

  function draw() { if (!DRAW[tab]) return; if (NEED[tab].every(function (f) { return got[f]; })) $('lg-' + tab).innerHTML = DRAW[tab](); }
  function load() {   // only what the open tab shows
    var t = tab; if (!DRAW[t]) return; draw();
    Promise.all(NEED[t].map(function (f) { return P.json(f + '.json').then(function (d) { got[f] = d; }); })).then(function () { if (tab === t) draw(); }).catch(function () {
      if (!NEED[t].every(function (f) { return got[f]; })) $('lg-' + t).innerHTML = '<p>This didn\'t load. Try again in a minute, or see it on ' + link(SITE + (t === 'honors' ? '/hall-of-fame/' : t === 'brackets' ? '/competition/postseason' : '/competition/results'), 'SCL\'s site') + '.</p>';
    });
  }
  function show(jump) {
    var h = location.hash.slice(1), sub = h && $(h), t = TABS.indexOf(h) >= 0 ? h : h === 'parks' ? 'schools' : 'games'; if (tab && h === 'how') return;
    document.querySelectorAll('[data-tab]').forEach(function (s) { s.hidden = s.getAttribute('data-tab') !== t; });
    document.querySelectorAll('#lg-tabs a').forEach(function (a) { var on = a.getAttribute('href') === '#' + t; if (on) { a.setAttribute('aria-current', 'page'); a.parentNode.scrollLeft = a.offsetLeft - 60; } else a.removeAttribute('aria-current'); });
    if (t !== tab) { tab = t; load(); }
    if (jump && h) (sub && h === 'parks' ? sub : $('lg-tabs')).scrollIntoView();
  }
  addEventListener('hashchange', function () { show(true); }); P.onpick = draw; show(true);
  setInterval(function () { if (!document.hidden) load(); }, 5 * 60000);
})();

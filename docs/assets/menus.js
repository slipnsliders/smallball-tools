/* SmallBall.Club: the drop-down menus for the top menu. One list, used everywhere:
   - the site bar (assets/sitebar.js) loads this file and calls SBMenus.build() on its own header;
   - pages with their own <nav class="menu"> (home, guides, forums, Clan HQ) get it from front.js / clans.js,
     and it fixes those menus up by itself.
   Each top item turns into a button; a click opens its list. The item's own page is always the first line.
   To add a page to a menu, add a line below: [icon, title, one-line note, path from the site root (or a full https link)].
   Highlights first (Slip, Dec 27: "gotten a little out of control. High notes with sub drop downs where needed"): each
   menu shows its few `high` lines, then every group folded into a sub drop-down (one open at a time). A new line in
   `groups` lands in its sub drop-down by itself. Only add to `high` by taking one out: five at most. */
(function () {
  if (window.SBMenus) return;
  // Site-flow plan (Dec 18, Slip): the top menu is sorted by what you came to do, not by which of our brands runs it.
  // Play · Watch · Stats · Community · Club Kit (red).
  // My SmallBall lives on play.smallball.com (the Club Kit), never in this header.
  // [address, label, class, icon] ('dot' = the red live dot on Watch, 'ball' = the half baseball, half soccer ball on Play), as in Slip's mockup (Dec 18)
  var TOP = [['play/', 'Play', '', 'ball'], ['live/', 'Watch', '', 'dot'], ['stats/', 'Stats', '', '📊'], ['forums/', 'Community', '', '💬'], ['club-kit/', 'Club Kit', 'kit', '🧰'], ['support/', '🐭 Support', 'sup', '']];   // Support: its own button, no menu (Slip, Dec 18)
  // Which top item a page belongs to (longest matching start of its address wins).
  var OWN = {
    'play/': ['hill/', 'fantasy/', 'league/', 'scl/', 'tournaments/', 't/', 'tournament-kit/', 'vault/', 'playoff/', 'brawl/', 'hold-the-hill/', 'fun/', 'hit/', 'coach/', 'derby/', 'soccer/', 'republic/', 'signup/', 'simcup/', 'forum/', 'featured/', 'guides/hill.html', 'guides/tournaments.html'],
    'live/': ['plays/', 'parks/', 'sbsn', 'booth/', 'hottakes/', 'tonight/', 'broadcast-kit/', 'guides/sbsn.html'],
    'stats/': ['realstats/', 'records/', 'history/', 'challenges/', 'honor/', 'owners/', 'sky/', 'archive/'],
    'forums/': ['welcome/', 'clans/', 'cards/', 'rips/', 'grab/', 'lore/', 'inbox/', 'guides/clans.html', 'guides/community.html'],
    'club-kit/': ['update/', 'skins/', 'logos/', 'alerts/', 'app/', 'look/', 'guides/', 'privacy/']
  };
  // high: [address of a line in groups, a shorter title for up top (optional)]. subs: a group's name on its sub drop-down,
  // where the group's own name would be unclear. all: the page that lists everything in the menu.
  // Lines marked 'hub' stay off the drop-down (the Play page and the Club Kit menu still list them).
  var MENUS = {
    'play/': { label: 'Play', high: [['hill/'], ['tournaments/'], ['league/'], ['scl/', 'College League'], ['soccer/']],
      subs: { Leagues: 'More leagues', Tournaments: 'More tournaments' }, all: 'Everything in Play', groups: [
      ['Leagues', [
        ['⛰️', 'Hold the Hill', 'Leaderboard, the Bell, charges', 'hill/'],
        ['🏆', 'Keep the Cup', 'The soccer ladder: sign up, charge, standings', 'cup/'],
        ['🐢', 'Slow Pitch Soccer', 'A tournament every season, open to any club', 'soccer/slowpitch/'],
        ['🗺️', 'The Soccer Republic', 'Find your soccer club a home town', 'republic/'],
        ['⚾', 'Lockout League', 'Series, standings, clubhouses, chat', 'league/'],
        ['📧', 'Lockout League sign-up', 'Sign-ups never close: join any time', 'league/join/', 'hub'],
        ['🏠', 'Team Clubhouses', 'Your squad\'s home and private team chat', 'league/club/', 'hub'],
        ['🗣', 'Series HQ', 'Every series up close, with the chirp board', 'league/series/', 'hub'],
        ['📜', 'Matchup HQ', 'The all-time story between two teams', 'league/matchup/', 'hub'],
        ['💬', 'League Community', 'The whole league\'s chat plus every chirp board', 'league/community/', 'hub'],
        ['🎓', 'SmallBall College League', 'Matchups, schools, claim yours', 'scl/'],
        ['⚽', 'SmallBall Soccer', 'New game, starts January 1: news and old footy', 'soccer/'],
        ['🌐', 'More leagues around SmallBall', 'Run by other groups', 'featured/?k=league'],
        ['➕', 'Submit your league', 'Get it listed here', 'featured/submit/?k=league']]],
      ['Tournaments', [
        ['🏆', 'SBTC tournaments', 'Sign-ups, brackets, champions', 'tournaments/'],
        ['🤖', 'Weekend Sim Cup', 'Simulated, every weekend on SBSN', 'simcup/'],
        ['📝', 'Sign up', 'Enter the next SBTC tournament', 'signup/', 'hub'],
        ['🏈', 'College Football Playoff', 'Dec 18 to Jan 25', 'playoff/'],
        ['🏦', 'Prize Vault', 'Donate a ticket for the winners', 'vault/'],
        ['🗣️', 'Forum Desk', 'Tournament talk and write-ups', 'forum/', 'hub'],
        ['🧰', 'Tournament Kit', 'Run your own bracket', 'tournament-kit/', 'hub'],
        ['🌐', 'Other tournaments', 'Run by other groups', 'featured/?k=tournament'],
        ['➕', 'Submit a tournament', 'Get it listed here', 'featured/submit/?k=tournament']]],
      ['Hill extras', [
        ['🌱', 'The Farm Hill', 'Clubs 7.77★ and under', 'hill/#farm'],
        ['🎰', 'Bet Board', 'Club Bucks in one tap', 'hill/bets/'],
        ['🛒', 'Hill Shop', 'Items in one tap', 'hill/shop/']]],
      ['Just for fun', [
        ['🧢', 'Coaches mode', 'Call the ninth inning for your own club', 'coach/'],
        ['⚾', 'Hit!', 'One button, ten swings, your own men', 'hit/'],
        ['🏆', 'SmallBall Derby', 'One move from each sport, ten tries', 'derby/'],
        ['🎯', 'Hitting Derby', 'Fun modes and leaderboard', 'fun/']]],
      ['How to play', [
        ['🎓', 'How to hold the Hill', 'Join, charge and earn Club Bucks', 'guides/hill.html'],
        ['🎓', 'Lockout League rules', 'How a series works', 'league/#rules'],
        ['🎓', 'How to enter a tournament', 'Sign up and play your match', 'guides/tournaments.html'],
        ['📋', 'Hill feedback', 'Season length, rules, items and new item ideas', 'hill/feedback/', 'hub'],
        ['📋', 'Lockout League feedback', 'Tell us what the League should change', 'league/feedback/', 'hub']]]] },
    'live/': { label: 'Watch', high: [['plays/'], ['https://play.smallball.com/#/sbsn'], ['sbsnlive/'], ['https://www.twitch.tv/smallballsportsnetwork']],
      subs: { SBSN: 'More SBSN' }, groups: [
      ['SBSN', [
        ['📺', 'Community Channel', 'Watch one game together with every kit user, with chat', 'https://play.smallball.com/#/sbsn'],
        ['🎰', 'Live Companion', 'Watch, chat and bet Dingers in one place', 'sbsnlive/'],
        ['🟣', 'Watch on Twitch', 'twitch.tv/smallballsportsnetwork', 'https://www.twitch.tv/smallballsportsnetwork'],
        ['📣', 'Ask for a live broadcast', 'SBSN not on Twitch right now? Say you\'d watch', 'sbsn/want/'],
        ['🎬', 'Plays to watch', 'Wild endings, opened right before the big play', 'plays/'],
        ['🏟', 'Living parks', 'A full-screen tour of the parks that move', 'parks/'],
        ['📈', 'SBSN viewers', 'Channel + Twitch crowd history, goals, share', 'sbsn/viewers/']]],
      ['Be on the show', [
        ['📼', 'Send a clip', 'Your best play could air on SmallBall Tonight', 'tonight/submit/'],
        ['🔥', 'Hot Takes', 'Send a take to be read on SBSN', 'hottakes/'],
        ['🎙️', 'Write for the booth', 'Send lines for Mack and Dewey', 'booth/']]],
      ['How to watch', [
        ['🎓', 'How to bet Dingers', 'Three taps, play money only', 'sbsnlive/guide/'],
        ['📖', 'Watching guide', 'Chat commands, requests and more', 'guides/sbsn.html']]]] },
    'stats/': { label: 'Stats', high: [['realstats/'], ['records/'], ['honor/'], ['owners/']], all: 'Everything in Stats', groups: [['More stats', [
      ['📊', 'SmallBall Real Stats', 'Good-match box scores, players, parks · Season 485 on', 'realstats/'],
      ['⚽', 'Soccer Real Stats', 'Every soccer match: win chance, men, clubs', 'soccer/realstats/'],
      ['📖', 'Record Book', 'Pro League history by hogziller', 'records/'],
      ['🧬', 'Team History', 'Who owned your club before you', 'history/'],
      ['🎖️', 'Honor List', 'Honor and SBPR for every club', 'honor/'],
      ['🌍', 'Around the World', 'Where every club has been, and where nobody has yet', 'challenges/'],
      ['👥', 'Active Owners', 'Every active owner + SmallBall Health', 'owners/'],
      ['📈', 'Owner trends', 'Active and quiet owners, games a day and more, with graphs', 'owners/trends/'],
      ['💤', 'Quiet ProLeague clubs', 'Who has stopped starting games, league by league', 'owners/inactive/'],
      ['🌤', 'Diamond in the Sky', 'Where rookied men play on', 'sky/']]]] },
    'forums/': { label: 'Community', high: [['cards/', 'Collector Cards'], ['clans/', 'Clan HQ'], ['forums/'], ['https://discord.gg/TyuPzcR5mR'], ['https://play.smallball.com/#/sbsn']],
      subs: { 'Collector Cards': 'Packs, trades and sets', 'Clan HQ': 'Your clan', Talk: 'More ways to connect' }, groups: [
      ['Collector Cards', [
        ['🃏', 'Cards home', 'Start here: packs, binder, trades and more', 'cards/'],
        ['🎁', 'Rip my packs', 'Your free packs and your card binder', 'cards/open/#mine'],
        ['📊', 'Rip Dashboard', "Everyone's latest rips, big pulls and trades", 'rips/'],
        ['🏅', 'Cards you earn', 'Your rivalries, countries you beat, King of the Hill and more', 'cards/passport/'],
        ['🔁', 'Trade cards', 'Swap extras with other owners', 'cards/trade/'],
        ['🎯', 'My collections', "Finish your team and the sets: what you have, what's missing", 'cards/collections/'],
        ['📚', 'All the card sets', 'Champions, great owners, lore and more', 'cards/#sets']]],
      ['Clan HQ', [
        ['🛡️', 'All clans', 'Every clan and the heritage spots', 'clans/'],
        ['🪪', 'My Clan', 'Your clan at a glance', 'clans/me/'],
        ['✨', 'Start or claim a clan', 'New clans and old forum clans', 'clans/apply/'],
        ['🔑', 'Clan leaders', 'Sign in to edit your clan', 'clans/edit/'],
        ['🎓', 'Clan guide', 'Join with a code or start one', 'guides/clans.html'],
        ['📋', 'Clan feedback', 'Ideas and problems for Clan HQ', 'clans/feedback/']]],
      ['Talk', [
        ['👋', 'Welcome Wagon', 'The newest owners: say hello, play them a game', 'welcome/'],
        ['📺', 'Community Watch-a-Long', 'Watch a game together with everyone, with chat', 'https://play.smallball.com/#/sbsn'],
        ['🗣️', 'Forums', 'Longer talk, strategy and write-ups', 'forums/'],
        ['💬', 'SmallBall.Club Discord', 'Sign-ups, the Hill, trash talk and help', 'https://discord.gg/TyuPzcR5mR'],
        ['⚾', 'SmallBall Discord', 'The official server of the game itself', 'https://discord.gg/qHekKnNgmc'],
        ['✉️', 'Messages', 'Read and answer other owners on any phone or computer', 'inbox/'],
        ['📜', 'The Timeline', 'SmallBall from 1999 to today, built by you', 'lore/'],
        ['📝', 'Feedback', 'Tell us what to fix or make better', 'feedback/'],
        ['🧭', 'Find the community', 'Where everything is', 'guides/community.html']]]] },
    'club-kit/': { label: 'Club Kit', high: [['club-kit/'], ['alerts/'], ['look/'], ['skins/']],
      subs: { 'The Club Kit': 'Install and update', 'Make it yours': 'More to make it yours' }, groups: [
      ['The Club Kit', [
        ['🧰', 'Get the Club Kit', 'Free add-on for play.smallball.com', 'club-kit/'],
        ['📲', 'Install guide', 'Other browsers, phones and iPads', 'guides/club-kit.html'],
        ['🏪', 'Move to the store version', 'From the old download kit, keeping your clubs', 'guides/store.html'],
        ['⬆️', 'Update on phone or iPad', 'Get the newest version', 'update/']]],
      ['Make it yours', [
        ['🎨', 'My Look', 'Your colors and clan tag on your name and teams, everywhere', 'look/'],
        ['🏟️', 'Skin gallery', 'Ballparks made by players', 'skins/'],
        ['🖌️', 'Logo maker', 'Make a logo for your club', 'logos/maker/'],
        ['📧', 'Email and phone alerts', 'Morning Round-Up, On Deck, Challenged · no Club Kit needed', 'alerts/'],
        ['🏋️', 'Pocket Trainer', 'Your clubs by TP, one tap to train each · Home Screen app', 'pocket/'],
        ['📱', 'iPhone widgets', 'Games due and scores on your Home Screen', 'guides/widgets.html']]],
      ['Help', [
        ['📝', 'Feedback', 'Broken, an idea, or liked it better before', 'feedback/'],
        ['📚', 'All guides', 'Start here', 'guides/']]]] }
  };

  // Drop-down styles. Pages with their own menu get them under ".menu "; the site bar's shadow box gets them bare.
  function css(p) {
    return p + '.dd{position:relative;display:inline-flex}' +
      p + '.ddb{font:inherit;color:#aab5cd;background:none;border:0;padding:9px 11px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;line-height:1;white-space:nowrap}' +
      p + '.ddb:hover,' + p + '.dd.open .ddb{color:#f4ebd9;background:#15264a}' +
      p + '.ddb.kit{color:#fff;background:#c8102e}' + p + '.ddb.kit:hover{background:#e01636}' +
      p + 'a.sup{color:#1a1206!important;background:#f2b705!important;font-weight:700}' + p + 'a.sup:hover,' + p + 'a.sup.on{background:#ffd23a!important}' +
      p + '.ddb.on,' + p + '.ddb[aria-current]{color:#0e1b33;background:#f4ebd9}' +
      p + '.ddb:focus-visible{outline:3px solid #f2b705;outline-offset:3px}' +
      p + '.car{font-size:.75em;opacity:.8}' +
      p + '.ddm{position:absolute;top:calc(100% + 6px);left:0;z-index:60;box-sizing:border-box;width:min(320px,92vw);max-height:calc(100vh - 120px);overflow:auto;overscroll-behavior:contain;background:#0e1b33;border:1px solid #2a3c66;border-radius:12px;padding:6px;box-shadow:0 12px 30px rgba(0,0,0,.45);text-align:left}' +
      p + '.ddm a{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border-radius:8px;color:#f4ebd9;background:none;text-decoration:none;white-space:normal;line-height:1.2;font:600 15px/1.2 Barlow,system-ui,sans-serif}' +
      p + '.tic{font-size:.95em;line-height:1}' + p + '.ldot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#e11d48;box-shadow:0 0 0 2px rgba(225,29,72,.25)}' +
      p + '.tball{display:inline-flex;flex:none;margin:-2px 0}' + p + '.tball img{display:block;width:19px;height:19px}' +
      p + '.ddm a:hover,' + p + '.ddm a:focus-visible,' + p + '.ddm a[aria-current]{background:#15264a;color:#f4ebd9}' +
      p + '.ddm a[aria-current]{box-shadow:inset 3px 0 0 #f2b705}' +
      p + '.ddm .ic{font-size:18px;line-height:1.1;flex:none}' +
      p + '.ddm .ic img{width:22px;height:22px;border-radius:5px;object-fit:contain;background:#fff;display:block}' +
      p + '.ddm .ic .mono{display:grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#2a3c66;color:#f4ebd9;font:700 9px/1 Barlow,system-ui,sans-serif}' +
      p + '.ddm small{display:block;font:400 12.5px/1.3 Barlow,system-ui,sans-serif;color:#aab5cd;margin-top:2px}' +
      p + '.ddm[hidden]{display:none!important}' +
      // sub drop-downs: a full-width row that unfolds its links right under it (same tap or click everywhere)
      p + '.dds{border-top:1px solid #2a3c66}' + p + '.high+.dds{margin-top:6px}' +
      p + '.ddh{box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;margin:0;padding:8px 10px;border:0;border-radius:8px;background:none;color:#f2b705;font:700 15px/1.2 Barlow,system-ui,sans-serif;text-align:left;cursor:pointer}' +
      p + '.ddh:hover,' + p + '.ddh[aria-expanded=true]{background:#15264a}' + p + '.ddh:focus-visible{outline:3px solid #f2b705;outline-offset:-3px}' +
      p + '.ddh .car{transition:transform .15s}' + p + '.ddh[aria-expanded=true] .car{transform:rotate(180deg)}' +
      p + '.ddl{padding:2px 0 8px 8px}' + p + '.ddl[hidden]{display:none!important}' +
      p + '.ddl a{align-items:center;min-height:40px;box-sizing:border-box;font-size:15px}' + p + '.ddl .ic{font-size:16px}' +
      p + '.ddm .dda{justify-content:center;border-top:1px solid #2a3c66;border-radius:0 0 8px 8px;padding:12px 10px;color:#aab5cd}';
  }

  var all = [], spots = [];
  // 🌐 Featured listings Slip put in the menu (📌 on the featured admin page): they go in the
  // "More tournaments" / "More leagues" sub drop-down, with their logo. Read from the bot once per 5 minutes per tab.
  var BOT = 'https://smallball-bot.bamafan425.workers.dev', FEAT_SPOT = { tournament: ['play/', 'Tournaments'], league: ['play/', 'Leagues'] }, feat = null;
  function getFeat(cb) {
    if (feat) return cb(feat);
    try { var c = JSON.parse(sessionStorage.getItem('sbm-feat') || 'null'); if (c && Date.now() - c.at < 300000) { feat = c.d; return cb(feat); } } catch (e) { }
    if (!window.fetch) return;
    fetch(BOT + '/featured/list.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return; feat = d; try { sessionStorage.setItem('sbm-feat', JSON.stringify({ at: Date.now(), d: d })); } catch (e) { } cb(d);
    }).catch(function () { });
  }
  function addFeat(d) {
    spots.forEach(function (sp) {
      if (sp.done) return; sp.done = true;
      var ls = (d[sp.kind] || []).filter(function (l) { return l.nav && !/^https?:\/\/scl\.smallball\.fans(\/|$)/.test(l.link || ''); }).slice(0, 5), doc = sp.doc, before = sp.box.firstChild;
      // SCL has its own line above (scl/), so its featured listing doesn't show twice in the menu.
      // Slip (Dec 18): featured leagues sit beside ours, just above "More leagues around SmallBall"
      for (var n = sp.box.firstChild; n; n = n.nextSibling) if (n.href && n.href.indexOf('featured/?k=' + sp.kind) >= 0) { before = n; break; }
      ls.forEach(function (l) {
        var x = doc.createElement('a'); x.href = sp.root + 'featured/?k=' + l.kind + '#l-' + l.id;
        var i = doc.createElement('span'); i.className = 'ic'; i.setAttribute('aria-hidden', 'true');
        var mono = function () { var m = doc.createElement('span'); m.className = 'mono'; m.textContent = String(l.name || '?').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 3).map(function (w) { return w[0]; }).join('').toUpperCase().slice(0, 3); i.replaceChildren(m); };
        if (l.pic && /^https:/.test(l.pic)) { var im = doc.createElement('img'); im.src = l.pic; im.alt = ''; im.referrerPolicy = 'no-referrer'; im.loading = 'lazy'; im.onerror = mono; i.appendChild(im); } else mono();
        var t = doc.createElement('span'); t.className = 'tx'; t.appendChild(doc.createTextNode(l.name));
        var s = doc.createElement('small'); s.textContent = [l.when, l.stars].filter(Boolean).join(' · ') || (l.org ? 'Run by ' + l.org : ''); t.appendChild(s);
        x.appendChild(i); x.appendChild(t); sp.box.insertBefore(x, before);
      });
    });
  }
  function closeAll(except) { all.forEach(function (f) { if (f !== except) f(false); }); }
  // iPhone Safari scrolls a little when a menu opens (the tapped button slides into view, the address bar moves):
  // that scroll must not shut the menu it just opened.
  var openedAt = 0;
  function scrollClose() { if (isPhone() && Date.now() - openedAt > 700) closeAll(); }
  var bound = false;
  function bindOnce() {
    if (bound) return; bound = true;
    document.addEventListener('click', function (e) { var path = e.composedPath ? e.composedPath() : []; all.forEach(function (f) { if (path.indexOf(f.dd) < 0) f(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') all.forEach(function (f) { if (f.isOpen()) { f(false); f.btn.focus(); } }); });
  }
  var here = location.href.replace(/#.*$/, '').replace(/index\.html(?=$|\?)/, '');

  // nav: the <nav> holding the top links. root: the site's root address (absolute). styleHost: where the styles go
  // (a shadow root, or nothing for the page itself).
  function build(doc, nav, root, styleHost) {
    if (!nav || nav.getAttribute('data-sbm')) return; nav.setAttribute('data-sbm', '1');
    var st = doc.createElement('style'); st.textContent = css(styleHost ? '' : '.menu ');
    (styleHost || doc.head).appendChild(st);
    bindOnce();
    // One top menu everywhere: swap whatever links the page was written with for TOP (the SmallBall button stays last).
    var sbBtn = nav.querySelector('a.sb'), path = here.indexOf(root) === 0 ? here.slice(root.length) : '', mine = '', best = -1;
    Object.keys(OWN).forEach(function (k) { OWN[k].concat([k]).forEach(function (pre) { if (path.indexOf(pre) === 0 && pre.length > best) { best = pre.length; mine = k; } }); });
    Array.prototype.slice.call(nav.children).forEach(function (a) { if (a.tagName === 'A' && a !== sbBtn) nav.removeChild(a); });
    TOP.forEach(function (t) {
      var a = doc.createElement('a'); a.href = root + t[0]; a.textContent = t[1]; if (t[2]) a.className = t[2]; if (t[3]) a.setAttribute('data-ic', t[3]);
      if (t[0] === mine) { a.setAttribute('aria-current', 'page'); a.className = (a.className ? a.className + ' ' : '') + 'on'; }
      nav.insertBefore(a, sbBtn);
    });
    Array.prototype.slice.call(nav.children).forEach(function (a) {
      if (a.tagName !== 'A') return;
      var href = a.href.replace(/[#?].*$/, '').replace(/index\.html$/, '');
      if (href.indexOf(root) !== 0) return;
      var key = href.slice(root.length), M = MENUS[key]; if (!M) return;
      var dd = doc.createElement('span'); dd.className = 'dd';
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'ddb' + (a.className ? ' ' + a.className : '');
      if (a.getAttribute('aria-current')) b.setAttribute('aria-current', 'page');
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-haspopup', 'true');
      if (M.sbsn) { while (a.firstChild) b.appendChild(a.firstChild); } else b.textContent = M.label;
      var ic = a.getAttribute('data-ic');
      if (ic) { var ie = doc.createElement('span'); ie.setAttribute('aria-hidden', 'true'); if (ic === 'dot') ie.className = 'ldot'; else if (ic === 'ball') { ie.className = 'tball'; var bi = doc.createElement('img'); bi.src = root + 'assets/logo/ball.svg?v=1'; bi.alt = ''; bi.width = bi.height = 19; ie.appendChild(bi); } else { ie.className = 'tic'; ie.textContent = ic; } b.insertBefore(ie, b.firstChild); }
      var car = doc.createElement('span'); car.className = 'car'; car.setAttribute('aria-hidden', 'true'); car.textContent = '▾'; b.appendChild(car);
      var m = doc.createElement('div'); m.className = 'ddm'; m.hidden = true; m.setAttribute('role', 'group'); m.setAttribute('aria-label', M.label);
      var hit = false, high = M.high || [], up = high.map(function (h) { return h[0]; }), secs = [];
      // one link; note = show its small line too (highlights), else the note is only a hover title
      var line = function (it, title, note) {
        var x = doc.createElement('a'), ext = /^https?:/.test(it[3]);
        x.href = ext ? it[3] : root + it[3]; if (ext) { x.target = '_blank'; x.rel = 'noopener'; }
        if (!ext && x.href.replace(/#.*$/, '') === here && (it[3].indexOf('#') < 0 || location.hash === it[3].slice(it[3].indexOf('#')))) { x.setAttribute('aria-current', 'page'); hit = true; }
        var i = doc.createElement('span'); i.className = 'ic'; i.setAttribute('aria-hidden', 'true'); i.textContent = it[0];
        var t = doc.createElement('span'); t.className = 'tx'; t.appendChild(doc.createTextNode(title || it[1]));
        if (note) { var s = doc.createElement('small'); s.textContent = it[2]; t.appendChild(s); } else x.title = it[2];
        x.appendChild(i); x.appendChild(t); return x;
      };
      var top = doc.createElement('div'); top.className = 'high'; m.appendChild(top);
      high.forEach(function (h) {
        var it = null; M.groups.forEach(function (g) { g[1].forEach(function (x) { if (!it && x[3] === h[0]) it = x; }); });
        if (it) top.appendChild(line(it, h[1], true));
      });
      M.groups.forEach(function (g) {
        var vis = g[1].filter(function (it) { return it[4] !== 'hub' && up.indexOf(it[3]) < 0; }); if (!vis.length) return;
        var sec = doc.createElement('div'), h = doc.createElement('button'), box = doc.createElement('div'), c = doc.createElement('span');
        sec.className = 'dds'; box.className = 'ddl'; box.hidden = true;
        h.type = 'button'; h.className = 'ddh'; h.textContent = (M.subs && M.subs[g[0]]) || g[0]; h.setAttribute('aria-expanded', 'false');
        c.className = 'car'; c.setAttribute('aria-hidden', 'true'); c.textContent = '▾'; h.appendChild(c);
        vis.forEach(function (it) { box.appendChild(line(it)); });
        Object.keys(FEAT_SPOT).forEach(function (k) { if (FEAT_SPOT[k][0] === key && FEAT_SPOT[k][1] === g[0]) spots.push({ kind: k, box: box, doc: doc, root: root }); });
        var fold = function (on) { box.hidden = !on; h.setAttribute('aria-expanded', on ? 'true' : 'false'); };
        fold.home = !!box.querySelector('[aria-current]');   // the page you are on is in here: starts open
        secs.push(fold);
        h.addEventListener('click', function () {
          var on = box.hidden; secs.forEach(function (f) { f(f === fold && on); });
          // keep the opened part in sight when the menu itself scrolls (never the page)
          if (on) { var mr = m.getBoundingClientRect(), sr = sec.getBoundingClientRect(); if (sr.bottom > mr.bottom) m.scrollTop += Math.min(sr.bottom - mr.bottom + 6, sr.top - mr.top - 6); }
        });
        sec.appendChild(h); sec.appendChild(box); m.appendChild(sec);
      });
      if (M.all) { var ev = doc.createElement('a'); ev.className = 'dda'; ev.href = root + key; ev.textContent = M.all + ' ›'; m.appendChild(ev); }
      if (hit && !b.getAttribute('aria-current')) { b.setAttribute('aria-current', 'page'); b.classList.add('on'); }
      dd.appendChild(b); dd.appendChild(m); a.parentNode.replaceChild(dd, a);
      function show(on) {
        if (on) { closeAll(show); openedAt = Date.now(); }
        m.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); dd.classList.toggle('open', on);
        if (on) {
          secs.forEach(function (f) { f(f.home); }); m.scrollTop = 0;
          m.style.left = '0'; m.style.right = 'auto';
          var r = m.getBoundingClientRect(), w = window.innerWidth;
          if (r.right > w - 8) { m.style.left = 'auto'; m.style.right = '0'; r = m.getBoundingClientRect(); }
          if (r.left < 8) { var d = dd.getBoundingClientRect(); m.style.right = 'auto'; m.style.left = (8 - d.left) + 'px'; }
          m.style.maxHeight = Math.max(240, window.innerHeight - m.getBoundingClientRect().top - 12) + 'px';   // never past the bottom of the screen
          phonePlace(m, nav);
        } else if (m.style.position === 'fixed') { m.style.position = m.style.top = m.style.maxHeight = m.style.width = m.style.maxWidth = ''; }
      }
      show.dd = dd; show.btn = b; show.isOpen = function () { return !m.hidden; };
      all.push(show);
      b.addEventListener('click', function (e) { e.stopPropagation(); show(m.hidden); });
    });
    if (spots.length) getFeat(addFeat);
    swipe(doc, nav, styleHost);
  }

  // 📱 Phones (Slip, Dec 15: one menu row you swipe, "make it more obvious that you should swipe"): under 640px wide
  // the menu is one row that scrolls sideways, with a gold › button on its right end (taps it along, ‹ at the end
  // goes back), a gold bar under it showing where you are, the next button cut off at the edge, and on a browser's
  // first visit the row slides a little and back. The SmallBall button moves up beside the logo. A drop-down opens
  // full width under the row. Computers and iPads (wider than 640px) keep the wrapped menu exactly as it was.
  var PHONE = '(max-width:640px)';
  function isPhone() { return !!(window.matchMedia && matchMedia(PHONE).matches); }
  function phonePlace(m, nav) {
    if (!isPhone()) return;
    var r = nav.getBoundingClientRect(), top = Math.round(r.bottom + 6);
    m.style.position = 'fixed'; m.style.left = '10px'; m.style.right = '10px'; m.style.top = top + 'px'; m.style.width = 'auto'; m.style.maxWidth = 'none';
    m.style.maxHeight = Math.max(200, window.innerHeight - top - 10) + 'px';
  }
  function swipeCss() {
    // Slip's mockup (Dec 18): on every screen the logo and the SmallBall button share the first line and the menu has
    // its own row under them, starting at the left.
    return '.sbm-more,.sbm-fade,.sbm-trk{display:none}' +
      '.sbm-hd{position:relative;display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-start!important;row-gap:12px!important}' +
      '.sbm-row{display:block;position:relative;flex:0 0 100%;width:100%;min-width:0;box-sizing:border-box;order:9}' +
      '.sbm-row>nav{display:flex;flex-wrap:wrap;justify-content:flex-start!important;align-items:center;gap:4px 6px;margin:0!important;width:auto!important;float:none!important}' +
      '.sbm-row>nav>a.sb{display:none!important}' +
      '.sbm-sb2{display:inline-flex;align-items:center;gap:6px;margin-left:auto;padding:9px 12px;border-radius:6px;background:#fff;color:#c8102e;font:800 16px/1 Barlow,system-ui,sans-serif;letter-spacing:.01em;text-decoration:none;box-shadow:inset 0 -3px 0 #1d4ed8;white-space:nowrap}' +
      '.sbm-sb2:hover{background:#f4ebd9}.sbm-sb2 .sm{color:#c8102e}.sbm-sb2 .bl{color:#1d4ed8}.sbm-sb2::after{content:"↗";font-size:.8em;color:#c8102e;margin-left:2px}' +
      '@media ' + PHONE + '{' +
      '.sbm-row{padding-bottom:12px}.sbm-sb2::after{content:none}' +
      '.sbm-row>nav{display:flex;flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;gap:6px!important;padding:2px 64px 2px 0;scrollbar-width:none;overscroll-behavior-x:contain}' +
      '.sbm-row>nav::-webkit-scrollbar{display:none}.sbm-row>nav>*{flex:none}' +
      '.sbm-row>nav>a:not(.kit):not(.on):not([aria-current]),.sbm-row>nav .ddb:not(.kit):not(.on):not([aria-current]){background:#15264a}' +

      '.sbm-fade{display:block;position:absolute;right:0;top:0;bottom:12px;width:88px;background:linear-gradient(90deg,rgba(14,27,51,0),#0e1b33 58%);pointer-events:none;z-index:1}' +
      '.sbm-more{display:grid;place-items:center;position:absolute;right:2px;top:calc(50% - 6px);transform:translateY(-50%);z-index:2;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:#f2b705;color:#0e1b33;font:900 26px/1 Barlow,system-ui,sans-serif;cursor:pointer;box-shadow:0 0 0 3px rgba(242,183,5,.28),0 4px 12px rgba(0,0,0,.45)}' +
      '.sbm-more:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
      '.sbm-trk{display:block;position:absolute;left:0;right:0;bottom:2px;height:3px;border-radius:2px;background:#2a3c66;overflow:hidden}.sbm-trk i{display:block;position:relative;height:100%;border-radius:2px;background:#f2b705}' +
      '.sbm-row.fit .sbm-more,.sbm-row.fit .sbm-fade,.sbm-row.fit .sbm-trk{display:none}.sbm-row.fit>nav{padding-right:0}.sbm-row.end .sbm-fade{opacity:0}' +
      '@keyframes sbmPulse{0%,100%{box-shadow:0 0 0 3px rgba(242,183,5,.28),0 4px 12px rgba(0,0,0,.45)}50%{box-shadow:0 0 0 9px rgba(242,183,5,.12),0 4px 12px rgba(0,0,0,.45)}}' +
      '.sbm-row.hint .sbm-more{animation:sbmPulse 1.2s ease-in-out 3}' +
      '}';
  }
  function swipe(doc, nav, styleHost) {
    if (!nav.parentNode || nav.parentNode.classList.contains('sbm-row')) return;
    var st = doc.createElement('style'); st.textContent = swipeCss(); (styleHost || doc.head).appendChild(st);
    var hd = nav.parentNode, row = doc.createElement('div'); row.className = 'sbm-row';
    hd.classList.add('sbm-hd'); hd.insertBefore(row, nav); row.appendChild(nav);
    var sb = nav.querySelector('a.sb');
    if (sb) { var s2 = sb.cloneNode(true); s2.className = 'sbm-sb2'; hd.insertBefore(s2, row); }   // beside the logo (the header wraps the menu row under both)
    var fade = doc.createElement('span'); fade.className = 'sbm-fade'; fade.setAttribute('aria-hidden', 'true');
    var more = doc.createElement('button'); more.type = 'button'; more.className = 'sbm-more'; more.textContent = '›'; more.setAttribute('aria-label', 'More menus');
    var trk = doc.createElement('span'); trk.className = 'sbm-trk'; trk.setAttribute('aria-hidden', 'true'); var ti = doc.createElement('i'); trk.appendChild(ti);
    row.appendChild(fade); row.appendChild(more); row.appendChild(trk);
    function paint() {
      if (!isPhone()) return;
      var sw = nav.scrollWidth, cw = nav.clientWidth, sl = nav.scrollLeft, fit = sw <= cw + 2, end = sl + cw >= sw - 4;
      row.classList.toggle('fit', fit); row.classList.toggle('end', end);
      more.textContent = end ? '‹' : '›'; more.setAttribute('aria-label', end ? 'Back to the first menus' : 'More menus');
      if (!fit) { ti.style.width = Math.max(12, cw / sw * 100) + '%'; ti.style.left = (sl / sw * 100) + '%'; }
    }
    more.addEventListener('click', function (e) {
      e.stopPropagation(); closeAll();
      var end = nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 4;
      nav.scrollTo({ left: end ? 0 : nav.scrollLeft + Math.round(nav.clientWidth * 0.7), behavior: 'smooth' });
    });
    nav.addEventListener('scroll', function () { paint(); scrollClose(); }, { passive: true });
    window.addEventListener('scroll', scrollClose, { passive: true });
    window.addEventListener('resize', paint);
    setTimeout(function () {
      paint(); if (!isPhone()) return;
      var cur = nav.querySelector('[aria-current]');   // the page you're on is in view
      if (cur) { var cr = cur.getBoundingClientRect(), nr = nav.getBoundingClientRect(); if (cr.right > nr.right - 60) nav.scrollLeft += cr.right - nr.right + 80; paint(); }
      var seen = false; try { seen = localStorage.getItem('sbm-swipe-hint') === '1'; } catch (e) { }
      if (seen || row.classList.contains('fit') || nav.scrollLeft > 0) return;
      try { localStorage.setItem('sbm-swipe-hint', '1'); } catch (e) { }
      row.classList.add('hint');   // first visit on this browser: the row slides a little and back, the › pulses
      setTimeout(function () { nav.scrollTo({ left: 90, behavior: 'smooth' }); }, 700);
      setTimeout(function () { nav.scrollTo({ left: 0, behavior: 'smooth' }); }, 1500);
    }, 300);
  }

  // Pages with their own menu: find the site root from the Club Kit link, then build.
  function auto() {
    Array.prototype.forEach.call(document.querySelectorAll('nav.menu'), function (nav) {
      var k = nav.querySelector('a[href$="club-kit/"]'); if (!k) return;
      build(document, nav, k.href.replace(/club-kit\/$/, ''));
    });
  }
  window.SBMenus = { build: build, menus: MENUS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();

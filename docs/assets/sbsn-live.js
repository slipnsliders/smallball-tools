/* 📺 SBSN live pop-up for SmallBall.Club (Slip, Dec 8 2026: "Similar pop up alert on SmallBall.club for when we're live on Twitch").
   The same switch the Club Kit reads: the bot's /live (switched by On Air / the Producer Desk) plus live/live.json (a scheduled show).
   Dec 13 (Slip: "the pop up might be a little much. Make it a slide out reminder every 6 hours or so"): a small purple card
   slides in from the right edge with the LIVE badge, ▶ Watch & bet (the SBSN Companion) and 📺 Mini, and slides back out by
   itself after 20 s (or ✕). At most once every 6 hours (localStorage sbc-sbsn-seen-rem); Hide for this show ends it for that show.
   Drawn in its own shadow box so a page's styles can't change it. Never on the companion, SBSN or remote pages themselves. */
(function () {
  if (window.__sbcLive) return; window.__sbcLive = 1;
  var me = document.currentScript, root = '';
  try { root = new URL('..', me && me.src ? me.src : location.href).href; } catch (_) { root = '/'; }
  var path = location.pathname.replace(new URL(root).pathname, '/');
  if (/^\/(sbsnlive|sbsn|remote|sbsnremote)(\/|$)/.test(path)) return;
  var BOT = 'https://smallball-bot.bamafan425.workers.dev/live', COMP = root + 'sbsnlive/', SEEN = 'sbc-sbsn-seen', SHUT = 'sbc-sbsn-closed';
  var bot = null, show = null, host = null;
  function get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k) || ''; } catch (_) { return ''; } }
  function put(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (_) {} }
  function state() {
    if (bot && bot.live === true) return { key: 'desk:' + bot.id, title: bot.title || (show && show.title) || '' };
    var d = show; if (!d || (bot && bot.live === false)) return null;
    var s = Date.parse(d.start || ''), e = Date.parse(d.end || '') || s + 3 * 3600e3, now = Date.now();
    if (d.live === true || (d.live !== false && isFinite(s) && now >= s && now < e)) return { key: String(d.start || 'live'), title: d.title || '' };
    return null;
  }
  function hide(key) { put(SEEN, key); put(SEEN + '-at', String(Date.now())); }
  function close() { if (!host) return; var h = host, p = h.shadowRoot && h.shadowRoot.querySelector('.p'); host = null; if (p) { p.classList.add('out'); setTimeout(function () { h.remove(); }, 500); } else h.remove(); }
  function pop(st) {
    if (host || !document.body) return;
    host = document.createElement('div'); host.id = 'sbc-sbsn-live';
    var sh = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var css = document.createElement('style');
    css.textContent = '@keyframes d{0%,100%{opacity:1}50%{opacity:.25}}@keyframes i{from{transform:translateX(105%)}to{transform:translateX(0)}}' +
      '.p{position:fixed;right:0;top:calc(110px + env(safe-area-inset-top,0px));z-index:2147483600;width:min(290px,calc(100vw - 24px));box-sizing:border-box;background:linear-gradient(135deg,#6d28d9 0%,#3b1a78 100%);color:#fff;border-radius:14px 0 0 14px;padding:10px 12px 11px 14px;box-shadow:0 10px 30px rgba(0,0,0,.45);border:1px solid #a78bfa;border-right:0;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left;transform:translateX(0);transition:transform .45s ease;animation:i .45s ease-out}.p.out{transform:translateX(105%)}' +
      '*{box-sizing:border-box}.top{display:flex;align-items:center;gap:8px}.live{flex:none;display:inline-flex;align-items:center;gap:5px;background:#dc2626;color:#fff;font:900 11px/1 system-ui,sans-serif;letter-spacing:.08em;border-radius:5px;padding:4px 6px}' +
      '.live i{width:7px;height:7px;border-radius:50%;background:#fff;animation:d 1.2s infinite}.net{font:800 15px/1.2 system-ui,sans-serif}' +
      '.x{all:unset;margin-left:auto;cursor:pointer;color:#ddd6fe;font-size:16px;line-height:1;padding:2px 4px}.t{margin-top:5px;font-weight:700;font-size:13px;color:#fde68a}' +
      '.b{display:flex;gap:8px;margin-top:9px;align-items:center}.go{flex:1;text-align:center;background:#facc15;color:#1b1300;text-decoration:none;font:800 13px/1 system-ui,sans-serif;border-radius:999px;padding:9px 10px}.go:hover{filter:brightness(1.08)}' +
      '.mi{all:unset;cursor:pointer;text-align:center;color:#fff;font:700 12px/1 system-ui,sans-serif;border-radius:999px;padding:9px 10px;background:rgba(255,255,255,.14);border:1px solid rgba(237,233,254,.5)}.ft{display:flex;justify-content:space-between;gap:8px;margin-top:7px;font-size:11px;color:#c4b5fd}.ft a{color:#e9d5ff}.no{all:unset;cursor:pointer;color:#c4b5fd;font:600 11px/1.2 system-ui,sans-serif;text-decoration:underline}' +
      '@media (prefers-reduced-motion:reduce){.p,.live i{animation:none;transition:none}}';
    var p = document.createElement('div'); p.className = 'p'; p.setAttribute('role', 'status');
    put(SEEN + '-rem', String(Date.now()));
    p.innerHTML = '<div class="top"><span class="live"><i></i>LIVE</span><span class="net">📺 SBSN is live</span><button type="button" class="x" title="Close (it comes back in about 6 hours if SBSN is still live)" aria-label="Close">✕</button></div>' +
      '<div class="t"></div>' +
      '<div class="b"><a class="go" href="' + COMP + '">▶ Watch &amp; bet</a><button type="button" class="mi" title="Watch in a small player you can drag anywhere (starts muted)">📺 Mini</button></div>' +
      '<div class="ft"><span class="tw">or <a href="https://www.twitch.tv/SmallBallSportsNetwork" target="_blank" rel="noopener">Twitch</a></span><button type="button" class="no">Hide for this show</button></div>';
    var t = p.querySelector('.t'); if (st.title) t.textContent = String(st.title).slice(0, 80); else t.remove();
    p.querySelector('.go').addEventListener('click', function () { hide(st.key); });
    p.querySelector('.tw a').addEventListener('click', function () { hide(st.key); close(); });
    p.querySelector('.no').addEventListener('click', function () { hide(st.key); close(); });
    p.querySelector('.mi').addEventListener('click', function () { hide(st.key); close(); miniSet({ k: st.key }); mini(st.key); });
    p.querySelector('.x').addEventListener('click', function () { put(SHUT, st.key, 1); close(); });
    var tuck = 0, arm = function () { clearTimeout(tuck); tuck = setTimeout(function () { put(SHUT, st.key, 1); close(); }, 20000); };
    p.addEventListener('mouseenter', function () { clearTimeout(tuck); }); p.addEventListener('mouseleave', arm); p.addEventListener('focusin', function () { clearTimeout(tuck); }); arm();
    sh.appendChild(css); sh.appendChild(p); document.body.appendChild(host);
  }
  // 📺 Mini player (Slip, Dec 8): a small Twitch player you drag anywhere, opened from the card's 📺 Mini player. Starts muted,
  // follows you to every page while that show is live, remembers where you put it, goes with ✕ or when the show ends.
  // localStorage "sbc-sbsn-mini" {k, x, y}. Twitch needs the player at least 400×300 and no 3D transforms (left/top only).
  var MINI = 'sbc-sbsn-mini', mbox = null;
  function miniGet() { try { return JSON.parse(get(MINI) || '{}') || {}; } catch (_) { return {}; } }
  function miniSet(o) { try { if (o) localStorage.setItem(MINI, JSON.stringify(o)); else localStorage.removeItem(MINI); } catch (_) {} }
  function miniOff() { if (mbox) { mbox.remove(); mbox = null; } }
  function mini(key) {
    if (mbox || !document.body) return;
    var W = function () { return Math.min(400, window.innerWidth - 12); }, H = 330;
    mbox = document.createElement('div'); mbox.id = 'sbc-sbsn-mini';
    var sh = mbox.attachShadow ? mbox.attachShadow({ mode: 'open' }) : mbox, css = document.createElement('style');
    css.textContent = '@keyframes g{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.7)}50%{box-shadow:0 0 0 6px rgba(239,68,68,0)}}' +
      '.m{position:fixed;z-index:2147483500;background:#1e1038;border-radius:12px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 2px #a78bfa;font:13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;text-align:left}' +
      '.bar{display:flex;align-items:center;gap:8px;height:30px;padding:0 6px 0 10px;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none;background:linear-gradient(90deg,#7c3aed,#4c1d95)}' +
      '.lv{background:#dc2626;border-radius:5px;padding:4px 6px;font:900 11px/1 system-ui,sans-serif;letter-spacing:.06em;animation:g 1.6s ease-in-out infinite}.nm{font-weight:800;flex:1}' +
      '.c{color:#ede9fe;text-decoration:none;padding:4px 6px;font-weight:700}.x{all:unset;cursor:pointer;color:#ddd6fe;font-size:17px;line-height:1;padding:4px 6px}' +
      '.v{width:100%;height:300px;background:#000}iframe{border:0;width:100%;height:100%;display:block}@media (prefers-reduced-motion:reduce){.lv{animation:none}}';
    var m = document.createElement('div'); m.className = 'm';
    m.innerHTML = '<div class="bar"><b class="lv">● LIVE</b><span class="nm">SBSN</span><a class="c" href="' + COMP + '" title="Open the SBSN Companion: watch, chat and bet">Chat &amp; bet ↗</a><button type="button" class="x" title="Close the mini player" aria-label="Close">✕</button></div><div class="v"></div>';
    var hosts = [location.hostname, 'smallball.club', 'www.smallball.club', 'slipnsliders.github.io'].filter(function (h, i, a) { return h && a.indexOf(h) === i; });
    var f = document.createElement('iframe');
    f.src = 'https://player.twitch.tv/?channel=smallballsportsnetwork' + hosts.map(function (h) { return '&parent=' + encodeURIComponent(h); }).join('') + '&muted=true&autoplay=true';
    f.title = 'SBSN live on Twitch'; f.allowFullscreen = true; f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
    m.querySelector('.v').appendChild(f);
    function place(x, y) {
      var w = W(); m.style.width = w + 'px';
      x = Math.max(4, Math.min(window.innerWidth - w - 4, isFinite(x) ? x : window.innerWidth - w - 16));
      y = Math.max(4, Math.min(window.innerHeight - 34, isFinite(y) ? y : window.innerHeight - H - 16));
      m.style.left = x + 'px'; m.style.top = y + 'px';
    }
    var m0 = miniGet(); place(+m0.x, +m0.y);
    var bar = m.querySelector('.bar'), drag = null;
    bar.addEventListener('pointerdown', function (e) { if (e.target.closest('a,button')) return; drag = { dx: e.clientX - m.offsetLeft, dy: e.clientY - m.offsetTop }; f.style.pointerEvents = 'none'; try { bar.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    bar.addEventListener('pointermove', function (e) { if (drag) place(e.clientX - drag.dx, e.clientY - drag.dy); });
    function drop() { if (!drag) return; drag = null; f.style.pointerEvents = ''; miniSet({ k: key, x: m.offsetLeft, y: m.offsetTop }); }
    bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop);
    window.addEventListener('resize', function () { if (mbox) place(m.offsetLeft, m.offsetTop); });
    m.querySelector('.x').addEventListener('click', function () { miniSet(null); miniOff(); });
    sh.appendChild(css); sh.appendChild(m); document.body.appendChild(mbox);
  }
  function draw() {
    var st = state();
    if (!st) { close(); miniOff(); return; }
    if (miniGet().k === st.key) mini(st.key); else miniOff();
    var now = Date.now(), hid = get(SEEN) === st.key || now - (+get(SEEN + '-at') || 0) < 12 * 3600e3 || now - (+get(SEEN + '-rem') || 0) < 6 * 3600e3;
    if (hid || get(SHUT, 1) === st.key) { close(); return; }
    pop(st);
  }
  function check() {
    var b = fetch(BOT, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { bot = j && 'live' in j ? j : null; }).catch(function () {});
    var s = fetch(root + 'live/live.json?t=' + Math.floor(Date.now() / 120000), { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) show = j; }).catch(function () {});
    Promise.all([b, s]).then(function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw(); });
  }
  check(); setInterval(function () { if (!document.hidden) check(); }, 120000);
})();

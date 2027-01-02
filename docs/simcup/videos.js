// 📼 Full Sim Cup broadcasts on YouTube (Benton, Jan 2, 2027: "could we add it in to the Sim cup page some how? And easy stand alone page to share for each
// person to watch part 1 2 3 together"). TO ADD A NIGHT: put a line at the top of LIST, and make its page by copying night1/index.html to night2/ (change "Night 1"
// and the date in it). night1/ plays the newest cup's Night 1; an older cup's stays at night1/#cup=1. Never put a score or a winner in here: these pages are for
// people who missed the show. Test: tools/simcup-videos-test.mjs
window.SimVideos = (function () {
  var LIST = [
    { cup: 1, night: 1, day: 'Friday, January 1', parts: ['R6cgAjV78F0', 'CFgpJQahnqA', 'TUZFCYwoeM0'] }
  ], me = document.currentScript, root = me ? me.src.replace(/videos\.js.*$/, '') : '/simcup/';
  function strip(el) {   // the way in on the Sim Cup home page: the newest night, then the other nights of that cup
    var v = LIST[0], more = LIST.filter(function (x) { return x !== v && x.cup === v.cup; }); if (!v) return;
    el.className = 'missed'; el.innerHTML = '<div><h2>Missed Night ' + v.night + '?</h2><p>Watch the whole show, all ' + v.parts.length + ' parts in order. No scores on that page.' + more.map(function (x) { return ' <a href="' + root + 'night' + x.night + '/">Night ' + x.night + ' is here</a>.'; }).join('') + '</p></div><a class="big one-main" href="' + root + 'night' + v.night + '/">Watch Night ' + v.night + '</a>'; el.hidden = false;
  }
  function page(el, night) {
    var cup = Number((/cup=(\d+)/.exec(location.hash) || [])[1]), V = LIST.filter(function (x) { return x.night === night; }), v = V.filter(function (x) { return x.cup === cup; })[0] || V[0], at = 0, pl = null, link = root + 'night' + night + '/' + (v === V[0] ? '' : '#cup=' + v.cup);
    el.innerHTML = '<h1>Sim Cup ' + v.cup + ', Night ' + v.night + '</h1><p class="sub">' + v.day + '. The full show, all ' + v.parts.length + ' parts in order.</p><div class="tv"></div><div class="pts" role="group" aria-label="Parts">' + v.parts.map(function (x, i) { return '<button type="button" data-i="' + i + '">Part ' + (i + 1) + '</button>'; }).join('') + '</div><p class="act"><button type="button" data-send="1">Share this page</button> <span role="status"></span></p>';
    function mark(i) { at = i; [].forEach.call(el.querySelectorAll('[data-i]'), function (b, k) { b.setAttribute('aria-pressed', k === i); }); }
    function put(i, go) {   // YouTube's own playlist: when a part ends the next one starts, even if the script below never loads
      var f = document.createElement('iframe'), rest = v.parts.slice(i + 1); f.title = 'Sim Cup ' + v.cup + ', Night ' + v.night; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = 'https://www.youtube.com/embed/' + v.parts[i] + '?rel=0&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + (rest.length ? '&playlist=' + rest.join(',') : '') + (go ? '&autoplay=1' : ''); var tv = el.querySelector('.tv'); tv.innerHTML = ''; tv.appendChild(f); mark(i); hook(f);
    }
    function hook(f) { if (window.YT && YT.Player) pl = new YT.Player(f, { events: { onStateChange: function (e) { try { var k = v.parts.indexOf(e.target.getVideoData().video_id); if (k >= 0 && k !== at) mark(k); } catch (x) { } } } }); }   // only to light up the part that's playing
    window.onYouTubeIframeAPIReady = function () { var f = el.querySelector('.tv iframe'); if (f) hook(f); };
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-i')) return put(Number(b.getAttribute('data-i')), true); var say = el.querySelector('[role=status]'), copy = function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { say.textContent = 'Link copied'; }, function () { say.textContent = link; }); };
      if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ title: document.title, url: link }).catch(function (x) { if (!x || x.name !== 'AbortError') copy(); }); else copy();
    });
    put(0); var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
  }
  return { LIST: LIST, strip: strip, page: page };
})();

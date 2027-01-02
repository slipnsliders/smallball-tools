/* 🪜 Ladder rows slide from where you last saw them to where they are now (Hold the Hill, Farm Hill, Keep the Cup).
   ladderSlide(list, name, opt): each row carries data-k (its club number). The order you last saw stays in this browser under `name`.
   The page always holds the true order. When the ladder comes into view and something has moved, the rows go back to the old order
   and forward again in one go, before anything is painted, and AutoAnimate draws the slide. Nothing moved = AutoAnimate isn't even fetched.
   Call ladderSlide.stop(list) before redrawing a list. opt.top = the club on top, which is not a row; opt.solid = the row color with nothing showing through. */
(function () {
  var here = (document.currentScript || {}).src || location.href, MS = 480, wait = new WeakMap(), lib;
  var rows = function (el) { return [].slice.call(el.children).filter(function (r) { return r.dataset.k; }); };
  var get = function (n) { try { var v = JSON.parse(localStorage.getItem(n)); return Array.isArray(v) ? v : null; } catch (e) { return null; } };
  var set = function (n, v) { try { localStorage.setItem(n, JSON.stringify(v)); } catch (e) {} };
  var pause = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  function stop(el) { var w = wait.get(el); if (w) { w.off = true; if (w.io) w.io.disconnect(); if (w.aa) w.aa.destroy(); (w.up || []).forEach(function (r) { r.style.position = r.style.zIndex = r.style.backgroundColor = ''; }); wait.delete(el); } }

  async function go(el, name, top, w) {
    var R = rows(el), now = R.map(function (r) { return r.dataset.k; }), was = get(name);
    set(name, (top ? [String(top)] : []).concat(now));   // seen
    if (!was) return;
    var at = function (r) { var i = was.indexOf(r.dataset.k); return i < 0 ? 1e6 : i; };   // a new club comes in from the bottom
    var old = R.slice().sort(function (a, b) { return at(a) - at(b); });   // the rest keep their order (sort is stable)
    if (old.every(function (r, i) { return r === R[i]; }) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var got = await Promise.all([lib = lib || import(new URL('auto-animate.min.js', here).href), pause(450)]);   // a beat to find the ladder first
    await Promise.all(R.map(function (r) { return Promise.all(r.getAnimations().map(function (a) { return a.finished.catch(function () {}); })); }));   // the Hill's own entrance
    if (w.off || !el.isConnected || el.contains(document.activeElement)) return;   // never pull a row from under somebody's keyboard
    var end = R[R.length - 1].nextSibling, put = function (L) { L.forEach(function (r) { el.insertBefore(r, end); }); };
    w.aa = got[0].default(el, { duration: MS, easing: 'cubic-bezier(.3,0,.2,1)' });
    w.aa.disable(); put(old); await null;   // AutoAnimate notes the old places
    w.aa.enable(); put(R);
    w.up = R.filter(function (r, i) { return old.indexOf(r) > i; }); w.up.forEach(function (r) { r.style.cssText += ';position:relative;z-index:2;background-color:' + (w.solid || '#0e1b33'); });   // climbers pass in front, so names never run together
    await pause(MS + 150); if (!w.off) stop(el);   // nothing left running
  }
  window.ladderSlide = function (el, name, opt) {
    if (!el || !rows(el).length || !window.IntersectionObserver || !el.animate) return;
    stop(el); opt = opt || {}; var w = { solid: opt.solid }; wait.set(el, w);
    w.io = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return; w.io.disconnect(); go(el, name, opt.top, w).catch(function () {});
    }, { rootMargin: '0px 0px -25% 0px' });
    w.io.observe(rows(el)[0]);
  };
  window.ladderSlide.stop = stop;
})();

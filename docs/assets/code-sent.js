/* 📱 "We emailed you a code": a page that signs people in by email remembers which address the code went to, because phones often reload a
   page while its owner is in their mail looking the code up, and it used to come back asking for the email again (Jan 2, 2027).
   Kept in this browser only, for the 30 minutes a code works, and gone once they're in. The card pages' copy is docs/cards/pend.mjs.
     var SENT = sbxCodeSent('alerts');   a kind for each sort of code: alerts (the same one the card pages use), sim, sp, league, cfb, clan
     SENT.get() → the address or ''      SENT.set(mail, at)      SENT.at() → whatever was kept with it      SENT.clear()
     SENT.over(error) → true (and forgotten) when the answer says the code ran out: go back to asking for the email
     SENT.show(id) → scrolls that box into view once it's on the page (boxes the page draws late too), unless they're already scrolling
   Load it before the page's own script. Test: node tools/code-sent-test.mjs */
window.sbxCodeSent = function (kind) {
  var KEY = 'sbx-code-to' + (kind && kind !== 'alerts' ? '-' + kind : ''), LIFE = 30 * 60000;
  function read() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.m && Date.now() - o.t < LIFE ? o : null; } catch (e) { return null; } }
  var S = {
    get: function () { return (read() || {}).m || ''; }, at: function () { return (read() || {}).at || ''; },
    set: function (m, at) { try { localStorage.setItem(KEY, JSON.stringify({ m: m, t: Date.now(), at: at })); } catch (e) { } },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) { } },
    over: function (e) { if (!/ran out/i.test(e || '')) return false; S.clear(); return true; },
    show: function (id) {
      var n = 0, off = false, stop = function () { off = true; }, K = ['touchstart', 'wheel', 'keydown', 'mousedown']; K.forEach(function (k) { addEventListener(k, stop, { passive: true, once: true }); });
      var t = setInterval(function () { var x = document.getElementById(id), r = x && x.getClientRects().length; if (r && !off) x.scrollIntoView({ block: 'center' }); if (r || off || ++n > 40) { clearInterval(t); K.forEach(function (k) { removeEventListener(k, stop); }); } }, 250);
    },
  };
  return S;
};

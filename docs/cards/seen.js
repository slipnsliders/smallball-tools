// 👀 card page reach (Benton, Dec 24: "Total folks who have seen cards"): a random id for this browser, sent once a day.
// Nothing personal: no name, club, email or sign-in goes with it. Shown on the card admin page.
(function () {
  try {
    var d = new Date().toISOString().slice(0, 10), p = (document.currentScript && document.currentScript.dataset.p) || 'cards';
    if (localStorage.getItem('sbx-cards-seen-d') === d) return;
    var r = localStorage.getItem('sbx-cards-seen-r');
    if (!/^[0-9a-f]{16}$/.test(r || '')) { var a = new Uint8Array(8); crypto.getRandomValues(a); r = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); localStorage.setItem('sbx-cards-seen-r', r); }
    var body = JSON.stringify({ r: r, p: p }), url = 'https://smallball-bot.bamafan425.workers.dev/cards/seen';
    var sent = navigator.sendBeacon ? navigator.sendBeacon(url, body) : (fetch(url, { method: 'POST', body: body, keepalive: true }), true);
    if (sent) localStorage.setItem('sbx-cards-seen-d', d);
  } catch (e) { }
})();

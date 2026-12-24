// 📺 The Rip Dashboard inside the Club Kit's Community Channel (/rips/?kit, kit.js "chRip"; Benton, Dec 24, 2026: "Comm channel should be
// basically rip dashboard for a few days too"). Shown inside SmallBall's page the browser keeps the card sign-in out, so whatever
// needs it opens on the website in a new tab: ripping, binder, trades, writing in the cards feed (the free cards do that by themselves).
// The site bar and the stream box stay away: the channel has its own (rips.css, .rd-kit). Does nothing on the page itself.
// Test: node tools/rip-channel-test.mjs
if (document.documentElement.classList.contains("rd-kit")) {
  const SITE = "https://smallball.club/rips/", open = (u) => window.open(u, "_blank", "noopener");
  document.addEventListener("click", (e) => {   // first in line, before rip.mjs opens its panel
    const p = e.composedPath(), a = p.find((x) => x.tagName === "A" && x.href), b = p.find((x) => x.dataset && x.dataset.tk);
    if (a) { const u = new URL(a.href); if (u.origin === location.origin && u.pathname === location.pathname && u.hash && !u.searchParams.has("rip")) return; e.preventDefault(); e.stopPropagation(); return void open(a.href); }
    if (b && (b.dataset.tk === "new" || b.dataset.tk === "re")) { e.preventDefault(); e.stopPropagation(); open(SITE + "#talk"); }
  }, true);
}

// 📡 Keeps SmallBall's play-by-play moving (Dec 26, a player: "does the smallcast in top right always get stuck around
// 2nd or 3rd inning?"). SmallBall's player keeps its last 40 plays (window.smallball.log, newest first) and redraws its
// list (#playlog, the newest 12) only when the NUMBER of plays changes. Once 40 are kept the number stops changing, so the
// list freezes for the rest of the game, and with it everything that reads it: SmallCast, the box score up top, the Radio.
// This drops old plays the list doesn't show, so the number keeps moving and SmallBall redraws its own list as usual.
// Runs in the page itself, in every frame with a game. Nothing is sent anywhere and the game is never touched.
(() => {
  if (window.__sbxPlaylog) return; window.__sbxPlaylog = 1;
  if (!/[?&](watch|game)=\d/.test(location.search)) return;
  const SHOWN = 12, FULL = 30, flat = (s) => String(s || "").replace(/\s+/g, "");
  let late = 0;
  setInterval(() => {
    try {
      const e = window.smallball, log = e && e.log; if (!Array.isArray(log) || log.length <= SHOWN) { late = 0; return; }
      if (log.length >= FULL) { log.length = SHOWN + 1; late = 0; return; }
      // The new number can happen to be the one it last drew (after a jump to another inning): if the newest play still
      // isn't on the list two looks in a row, drop one more.
      const top = document.querySelector("#playlog .ev"); if (!top) { late = 0; return; }
      if (flat(top.textContent) === flat((log[0].half || "") + log[0].text)) late = 0;
      else if (++late >= 2) { log.length--; late = 0; }
    } catch (_) {}
  }, 400);
})();

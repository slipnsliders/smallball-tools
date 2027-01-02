// 🚪 What's waiting for a signed-in owner, for the Collector Cards front door (cards/). Same rules as the buttons in drawMine() on the
// Rip page (cards/open/): change them together. M = the bot's answer to POST /cards { do:'me' }. Never names a wrapped card's prize.
const GIFT = ["dt", "lefty", "santa", "park"];
export function waiting(M) {
  const now = M.now, live = now >= M.xmasAt, open = live && !(M.xmasEnd && now >= M.xmasEnd), N = M.xmasN || 5, D = M.drip, done = Object.keys(M.xmas || {}).length, clubs = (M.clubs || []).length;
  const xmas = !open || !clubs ? 0 : Math.max(0, Math.min(N - done, (!D || D.now ? N : (M.xmasOwn || 1) + D.rel) - done)), L = [];
  if (xmas) L.push(xmas + " Christmas pack" + (xmas > 1 ? "s" : ""));
  if (open && !M.legSet) L.push(M.legends ? "Legends set pack" : "Legends pack");
  if (live && (!M.hill || M.hillRe) && M.hillClub) L.push("Hill pack");
  if (M.spkS && !(M.spk || {})[M.spkS] && now >= M.spkAt && now < M.spkAt + 30 * 864e5) L.push("Season " + M.spkS + " pack");
  if (live && !M.drama && clubs) L.push("Drama Gift");
  const W = M.wk && M.wk.on && clubs ? M.wk : null, P = W && W.play;   // 🗓 from January 2: one weekly pack, and one for playing
  if (W && !W.got) L.unshift("Weekly pack");
  const day = M.day && clubs ? M.day : null; if (day && !day.got) L.unshift("Daily pack");   // 🃏 one every day, midnight Eastern
  if (M.riv && clubs && !M.riv.got) L.push("⚔️ Rivalry Pack");   // one a week
  if (P && (P.late || (!P.got && P.n >= P.need))) L.push("Play pack");
  if (live) (M.minis || []).forEach((t) => L.push(t.name + " mini pack"));
  if ((M.fbp || []).length) L.push(M.fbp.length > 1 ? M.fbp.length + " feedback packs" : M.fbp[0].a === "cards" ? "Card Critic pack" : "feedback mini pack");
  for (const c of (M.soc && M.soc.clubs) || []) { if (c.p && !c.kick) L.push("⚽ " + c.n + " Kickoff Pack"); if (c.p && c.cel === 0) L.push("🎉 " + c.n + " Celebrations Pack"); c.d.forEach(() => L.push("⚽ " + c.n + " Matchday Pack")); (c.cd || []).forEach(() => L.push("🎉 " + c.n + " Celebrations Pack")); }   // through the end of Soccer Season 1
  const cards = M.cards || [], prizes = cards.filter((c) => c.g === "tk" && !((M.tk || {})[c.tkid] || {}).red).length + GIFT.filter((g) => M[g] && !M[g].red).length, items = cards.filter((c) => c.kind === "hitem" && c.hi && !c.used).length, n = L.length - (xmas ? 1 : 0) + xmas + Math.max(0, (M.fbp || []).length - 1);
  return {
    packs: L, n, day: day ? { got: day.got, next: day.next } : null,
    next: open && clubs && !xmas && done < N && D && !D.now && D.next > now ? D.next - now : 0,   // ms until the next Christmas pack
    week: W ? { next: W.next, got: W.got, need: P.need, n: P.got ? P.need : P.n } : null,   // the next weekly pack, and good matches so far
    prizes, items, todo: prizes + n + items,   // real tickets not sent or gifted yet · Hill items not used yet · everything (trade offers are added by todo.mjs)
    noClub: !clubs,
  };
}

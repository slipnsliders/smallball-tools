// 📱 "We emailed you a code": remembers which address a sign-in code went to. Phones often reload a page while its owner is over in their
// mail looking the code up, and the page used to come back asking for the email again (a player, Jan 2, 2027). Kept in this browser only,
// for the 30 minutes a code works (Tournament Central's alWeb_), and gone once they're in. Every card page that signs people in uses it:
//   sent.get() → the address or ""    sent.set(mail, at)    sent.at() → what they were doing (the feed's own word)    sent.clear()
//   sent.over(error) → true (and forgotten) when the answer says the code ran out, so the page can go back to asking for the email
// Test: node tools/card-code-test.mjs
const KEY = "sbx-code-to", LIFE = 30 * 60000;
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); return o && o.m && Date.now() - o.t < LIFE ? o : null; } catch { return null; } };
export const sent = {
  get: () => (read() || {}).m || "", at: () => (read() || {}).at || "",
  set: (m, at) => { try { localStorage.setItem(KEY, JSON.stringify({ m, t: Date.now(), at })); } catch { /* private window: remembered until a reload */ } },
  clear: () => { try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } },
  over: (e) => { if (!/ran out/i.test(e || "")) return false; sent.clear(); return true; },
};

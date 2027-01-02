// ⏳ How many things are waiting on a signed-in owner (Benton, Dec 24, 2026: 'Have a "waiting on you tab" with real ticket cards so people
// don't miss'): real tickets to send or gift, packs to rip, Hill items to use and trade offers to answer. The rules for the first three are
// waiting.mjs. The last count is kept in this browser (sbx-cards-todo = { n, prizes, offers, at }) and announced as the window event
// "sbx-todo", so the cards bar or any page can show it.
import { waiting } from "./waiting.mjs?v=10";
import { RELAY } from "./trades.mjs?v=4";
const KEY = "sbx-cards-todo", API = "https://smallball-bot.bamafan425.workers.dev/cards";
const me = () => { try { return JSON.parse(localStorage.getItem("sbx-alerts-me") || "null"); } catch (_) { return null; } };
const ask = (u, b) => fetch(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);
export const last = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) { return null; } };
export function tell(M, offers) {   // M = the bot's binder answer; offers = how many trade offers (null: keep the last number)
  const W = waiting(M), was = last() || {}, of = offers == null ? was.offers || 0 : offers, o = { n: W.todo + of, prizes: W.prizes, packs: W.n, items: W.items, offers: of, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) { /* private window */ } dispatchEvent(new CustomEvent("sbx-todo", { detail: o })); return o;
}
export async function offersNow() { const s = me(); if (!s) return null; const T = await ask(RELAY, { do: "me", e: s.e, k: s.k }); return T && T.ok ? (T.offers || []).filter((o) => o.st === "open" && o.b === T.me).length : null; }
export async function look() { const s = me(); if (!s) return null; const [M, of] = await Promise.all([ask(API, { do: "me", email: s.e, k: s.k }), offersNow()]); return M && M.ok ? tell(M, of) : null; }
// a button that shows the count, on a page that doesn't load the binder itself (the Rip Dashboard)
export function badge(el) {
  const paint = (o) => { el.hidden = !me() || !o; if (!o) return; el.innerHTML = `⏳ Waiting on you${o.n ? ` <b>${o.n}</b>` : ""}`; el.classList.toggle("tix", o.prizes > 0); el.title = o.prizes ? `${o.prizes} real ticket${o.prizes > 1 ? "s" : ""} to send or gift` : ""; };
  let at = 0; const go = () => { if (!document.hidden && Date.now() - at > 60000) { at = Date.now(); look(); } };
  addEventListener("sbx-todo", (e) => paint(e.detail)); addEventListener("storage", (e) => { if (e.key === KEY) paint(last()); });   // the packs panel is its own frame: its count arrives through storage
  paint(last()); go(); setInterval(go, 240000); document.addEventListener("visibilitychange", go);
}

// 📺 The Rip Break shelf (Benton, Dec 26, 2026: "Rip Break should rip packs that then sit in a claimable spot. Exclusives from SBSN."):
// the cards SBSN ripped on the air, waiting for an owner. The list and the claims are the sbsn-live relay's /shelf. Used by the claim
// page (cards/shelf/, short address smallball.club/claim), the Rip Break screen (cards/ripbreak/) and the side panel (cards/onair/).
import { fromSet } from "./want.mjs?v=11";
import { kindOf } from "./party/feed.mjs?v=20";
const RELAY = "https://sbsn-live.bamafan425.workers.dev";
export async function shelfFeed() { try { const r = await fetch(RELAY + "/shelf", { signal: AbortSignal.timeout(8000) }), o = r.ok ? await r.json() : null; return o && o.ok && Array.isArray(o.cards) ? o : null; } catch (_) { return null; } }
export const shelfSend = (b) => fetch(RELAY + "/shelf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach SBSN just now. Try again." }));
// how good a card is on the air, for picking the one the show stops at
export const airRank = (m) => (m.par === "gold" ? 100 : m.kind === "leg" && m.rare === "gold" ? 90 : m.par === "holo" ? 60 : m.par === "ref" ? 40 : m.par === "dog" ? 35 : m.kind === "leg" ? 30 : 10);
export const airKind = (m) => (m.par === "gold" ? "gold" : m.kind === "leg" && m.rare === "gold" ? "special" : m.par === "holo" ? "holo" : "nice");
export const airTitle = (m) => ({ gold: `Gold! ${m.serial ? m.serial + " of 50" : "One of 50"}`, special: "A gold special", holo: "It's a holo", nice: "Best of the pack" })[airKind(m)];
export const airStamp = (m) => (m.air && m.air.n ? `SBSN On Air #${m.air.n}` : "SBSN On Air");
export const airWhat = (m) => [m.n, kindOf(m)].filter(Boolean).join(", ");
// six made-up picks for a rehearsal or a demo: real cards from the sets and one club, never handed out
export async function sampleShelf() {
  const J = (u) => fetch(new URL(u, import.meta.url)).then((r) => r.json()), S = await J("sets.json"), I = await J("packs/486/index.json").catch(() => null), now = Date.now(), L = [];
  const pick = (a) => a.splice(Math.floor(Math.random() * a.length), 1)[0], leg = (id, f) => { const s = (S.sets || []).find((x) => x.id === id); return s ? pick(s.cards.filter((c) => c.no !== "SB-HS" && (!f || f(c)))) && fromSet(pick(s.cards.filter((c) => c.no !== "SB-HS" && (!f || f(c)))), s) : null; };
  L.push(leg("lore", (c) => c.rare === "gold") || leg("lore"), leg("booth"), leg("booth"), leg("legends"));
  try { const clubs = I.c.filter((c) => c[3] >= 9), P = await J(`packs/486/${pick(clubs)[0]}.json`), men = P.men.filter((m) => m.n && !/^(Unnamed$|No\. )/.test(m.n)); for (const par of ["holo", "ref"]) L.push(Object.assign({}, pick(men), { par, club: P.club, season: 486 })); } catch (_) { L.push(leg("legends"), leg("booth")); }
  return { ok: true, now, no: 1, last: now, soon: false, left: 6, demo: true, cards: L.filter(Boolean).slice(0, 6).map((m, i) => ({ i, no: 1, at: now, got: null, card: Object.assign(m, { ed: "onair", mint: 900000 + i, at: new Date(now).toISOString(), air: { at: new Date(now).toISOString().slice(0, 10), n: i + 1 } }) })) };
}

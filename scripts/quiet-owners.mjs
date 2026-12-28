// 👋 Owners we haven't seen lately (Benton, Dec 28 2026: "Maybe need to be able to reach out to owners 'going quiet'"), for the Welcome Wagon
// (smallball.club/welcome/#lately). Player leaders robot, after owner-trends.mjs. No secret: our own files and SmallBall's public owner pages.
//   node scripts/quiet-owners.mjs
// On the list: started games on 5 days or more since the comeback, and none for 4 to 14 days. Why 4 and 14: up to Dec 27, 60% of owners like
// that came back by themselves within a week of a 4-day gap, 38% after 7 days, 20% after 10. Later than two weeks a hello rarely lands.
// docs/welcome/lately.json: owners = the list, back = who started a game again after somebody said hey (from the bot's /welcome, "m" keys).
// Take somebody off for good: add the account number to HIDE in new-owners.mjs. The file is saved only when the list changes.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { HIDE, line } from "./new-owners.mjs"; import { etDay } from "./owner-trends.mjs";
const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs"), OUT = path.join(DOCS, "welcome/lately.json"), BOT = "https://smallball-bot.bamafan425.workers.dev/welcome", DAY = 864e5;
const SKIP = new Set([635596]);   // the Commish
export const PLAYED = 5, FROM = 4, TO = 14;
const readJ = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function seen(days, owners) {   // account -> { n: days they started a game, last: the latest of them }; owners.json knows about today
  const S = {}; for (const d of Object.keys(days).sort()) for (const k of days[d].o) { const s = (S[k] = S[k] || { n: 0 }); s.n++; s.last = d; }
  for (const o of owners) if (o.la && S[o.k]) { const d = etDay(o.la * 1000); if (d > S[o.k].last) S[o.k].last = d; }
  return S;
}
export const pick = (S, today) => Object.keys(S).filter((k) => { const g = gap(S[k].last, today); return S[k].n >= PLAYED && g >= FROM && g <= TO && !HIDE.has(+k) && !SKIP.has(+k); });
export function returned(W, S, was) {   // who came back after a hey; kept 30 days
  const B = Object.fromEntries((was || []).map((b) => [b.k, b]));
  for (const [id, l] of Object.entries(W || {})) { const k = id.slice(1), hey = id[0] === "m" && l.filter((x) => x.da).sort((a, b) => a.da - b.da)[0]; if (hey && S[k] && S[k].last > etDay(hey.da)) B[k] = { k: +k, d: S[k].last, by: l.filter((x) => x.da).map((x) => x.n).join(" and "), at: hey.da, ...(B[k] && B[k].at === hey.da ? { d: B[k].d } : {}) }; }
  return Object.values(B);
}
async function main() {
  const T = readJ(path.join(DOCS, "owners/trends/days.json")), O = readJ(path.join(DOCS, "owners/owners.json")); if (!T || !O) throw new Error("days.json or owners.json is missing");
  if (Date.now() - Date.parse(O.updated_at) > DAY) throw new Error("owners.json is a day old: somebody listed may be back already");
  const today = etDay(Date.now()), S = seen(T.days, O.owners), P = readJ(OUT) || { owners: [], back: [] }, old = new Map(P.owners.map((o) => [String(o.k), o])), list = [];
  const get = async (u) => { for (let t = 0; ; t++) try { const r = await fetch(u, { headers: { accept: "application/json", "user-agent": "SmallBall-Tools quiet owners" }, signal: AbortSignal.timeout(15000) }); if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } catch (e) { if (t > 2) throw e; await new Promise((k) => setTimeout(k, 1500 * (t + 1))); } };
  const card = async (k) => { const d = await get("https://play.smallball.com/owners/" + k), o = d && line(d, null, 0); await new Promise((r) => setTimeout(r, 250)); if (!o) return null; const { d: _, old: __, ...x } = o; return x; };
  for (const k of pick(S, today)) { const w = old.get(k), o = w && w.la === S[k].last ? w : await card(k); if (o) list.push({ ...o, la: S[k].last, dp: S[k].n }); }   // dp = days they played, la = the last one
  let W = null; try { W = (await get(BOT)).w; } catch (e) { console.log("quiet owners: the bot didn't answer, keeping who came back"); }
  const back = []; for (const b of returned(W, S, P.back)) { if (Date.now() - b.at > 30 * DAY) continue; const o = b.cn ? b : await card(b.k); if (o) back.push({ ...b, n: o.n, c: o.c, cn: o.cn }); }
  list.sort((a, b) => (a.la < b.la ? 1 : a.la > b.la ? -1 : b.dp - a.dp)); const N = { v: 1, from: FROM, to: TO, owners: list, back };
  const same = (x) => JSON.stringify([x.owners, x.back]); if (P.v && same(P) === same(N)) return console.log("quiet owners: no change (" + list.length + ")");
  fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), ...N }) + "\n"); console.log(`quiet owners: ${list.length} not seen for ${FROM} to ${TO} days, ${back.length} came back after a hey`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error("quiet owners: " + e.message); process.exit(1); });

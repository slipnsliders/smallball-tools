// 🏟 Living Parks cards (Benton, Dec 29, 2026: "Yeah the living park collection. Anytime someone watches a game at that park"). One card per
// park in docs/skins/live/parks.json, its picture in img/parks/<id>.webp, plus a season ticket at 5, 12 and 20 parks (lv: "s", st: some of its parks).
// Awarded by parkDue in discord-bot/worker.js. m: { p: park id, n: park name, s: what moves there, at, no }.
import { esc } from "./esc.mjs?v=1";
const pic = (p) => new URL("./img/parks/" + String(p).replace(/[^a-z0-9-]/g, "") + ".webp", import.meta.url).href;
const day = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }); };
const nm = (n) => `<div class="lp-nm" style="font-size:${n.length > 24 ? 20 : n.length > 16 ? 23 : 27}px">${esc(n)}</div>`, ft = (m) => `<div class="lp-ft">SmallBall.club · ${m.at ? "I was there " + esc(day(m.at)) : "Living Parks"}${m.no ? " · No. " + esc(m.no) : ""}</div>`;
export function parkFront(m) {
  if (m.lv === "s") return `<div class="cc lp lp-s"><div class="lp-in"><div class="lp-mos">${(m.st || []).slice(0, 6).map((p) => `<i style="background-image:url('${pic(p)}')"></i>`).join("")}</div><div class="lp-top">🎟 Season ticket</div><div class="lp-low">${nm(m.n)}<div class="lp-ln">${esc(m.s)}</div>${ft(m)}</div><div class="cc-shine"></div></div></div>`;
  return `<div class="cc lp"><div class="lp-in"><img class="lp-pic" src="${pic(m.p)}" alt="" draggable="false"><div class="lp-top">🏟 Living park</div><div class="lp-low">${nm(m.n)}<div class="lp-ln">${esc(m.s)}</div>${ft(m)}</div><div class="cc-shine"></div></div></div>`;
}
export function parkBack(m) {
  const s = m.lv === "s", go = s ? "" : ` <a href="https://smallball.club/parks/#${esc(m.p)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">See it move</a>`;
  return `<div class="cb" style="--f1:#2f9e58;--f2:#0f3f2a"><div class="cb-in"><div class="cb-hd"><div class="cb-no" style="font-size:28px">${s ? "🎟" : "🏟"}</div><div><div class="cb-nm">${esc(m.n)}</div><div class="cb-sub">Living Parks</div></div></div>
    <div class="cb-bd"><div class="cb-best"><span class="cb-k">${s ? "The season ticket" : "What moves here"}</span><br>${esc(m.s)}.${go}</div><div class="cb-fact">${s ? "Every park you watch a game at counts." : "You get this card for watching a game at this park with the Club Kit."}</div>${m.no ? `<div class="cb-fact">No. ${+m.no}: ${m.no === 1 ? "the first collector" : "collector number " + (+m.no).toLocaleString("en-US")} to pick this card up.</div>` : ""}<div class="cb-ft">SmallBall.club Collector Cards · Earned, never in packs<br>Can't be traded. Takes no binder room.</div></div></div></div>`;
}
export const PARK_SAMPLE = [{ p: "ocean", n: "Modern Ocean Park", s: "Dolphins jump by the right field wall" }, { p: "homerun", n: "Modern Homerun", s: "Cars, cabs and the train go by" }, { p: "yard", n: "Backyard Wrestling", s: "Dives off the garage, through a table" }, { lv: "s", n: "Road Trip", s: "Games watched at 12 living parks", st: ["ocean", "rough", "league", "monsters", "corn", "alice"] }].map((c) => ({ kind: "earn", ek: "park", ...c }));

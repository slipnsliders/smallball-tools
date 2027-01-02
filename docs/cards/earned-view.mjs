// 🏅 Earned cards: cards nobody can pull from a pack. They live in their own album (B.earn in the bot, the passport page), take no
// binder room and can't be traded. One face and one back per kind (`ek`), drawn on cards/passport/. Add a kind here,
// and in EARN in discord-bot/worker.js. A card: { kind: "earn", ek, id, n, at, no: its number for that card id, ...the kind's fields }.
//   world  🌍 Around the World (Benton, Dec 26, 2026: "special SmallBall cards for beating each country and to go with the race around
//          the world", "You can get a non shiny bland visitor card for visiting"): lv v = played there, no win yet · w = beat a club from
//          there (stamped) · g = gold stamp · j = a journey card (j: its key, st: countries on the suitcase)
//   story, take, film, movie, king  🏅 Moment cards: moments-view.mjs
//   park   🏟 Living Parks: watched a game at a park that moves (docs/skins/live/parks.json); lv s = a season ticket for 5, 12 or 20 parks
//   scl    🎓 College League cards: scl-view.mjs
//   rival  ⚔️ your own rivalries, your side first: rival-view.mjs
import { esc } from "./esc.mjs?v=1";
import { MOMENTS, front, back } from "./moments-view.mjs?v=2";
import { sclFront, sclBack } from "./scl-view.mjs?v=1";
import { parkFront, parkBack } from "./park-view.mjs?v=1";
import { rivalFront, rivalBack } from "./rival-view.mjs?v=1";
const at = (f) => new URL(f, import.meta.url).href, S = "../../realstats/img/s/";
const day = (d) => (d ? new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "");
const zh = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
export const worldArt = (a) => at("./img/world/" + String(a).replace(/[^a-z]/g, "") + ".webp");
// the sky behind each continent's cards
const SKY = { "Africa": ["#f08a24", "#8e2f12"], "Asia": ["#e8475f", "#5b1747"], "Europe": ["#3f86e0", "#16306e"], "North America": ["#1fa9a0", "#0c4756"], "South America": ["#43a83e", "#0f4a35"], "Oceania": ["#27b3e6", "#1b3f8f"], "Antarctica": ["#9fd4ee", "#33608f"] };
const nm = (n) => `<div class="wt-nm${n.length > 24 ? " xs" : n.length > 16 ? " sm" : ""}">${esc(n)}</div>`;
const POSE = ["high", "clap", "cap", "windup", "swing", "sprint", "ready", "set"];
const man = (m, pose) => `<img class="wt-man lz-man" src="${S}${pose}.png"${m.club && m.club.t ? ` data-club="${esc(m.club.t)}"` : ""} alt="" draggable="false">`;
function worldFace(m) {
  const lv = m.lv, c = m.club || {}, g = m.gm, [a, b] = SKY[m.ct] || ["#7a5bd6", "#2b1f5c"], ft = (t) => `<div class="wt-ft">SmallBall.club · 🌍 Around the World${t}</div>`;
  if (lv === "v") return `<div class="cc wt wt-v"><div class="wt-in"><div class="wt-top">Visitor</div><img class="wt-art" src="${worldArt(m.a2)}" alt="" draggable="false">
    ${nm(m.n)}<div class="wt-ln">${esc(c.n || "Your club")} played here. No win yet.</div>${ft("")}</div></div>`;
  if (lv === "j") return `<div class="cc wt wt-g wt-j"><div class="wt-in" style="--a:#f2b705;--b:#6b2a10"><div class="wt-rays"></div><div class="wt-top">🧳 Journey card</div>
    <div class="wt-bag">${(m.st || []).slice(0, 9).map((x, i) => `<img src="${worldArt(x)}" alt="" draggable="false" style="--r:${(zh(x) % 29) - 14}deg">`).join("")}</div>
    <div class="wt-low">${nm(m.n)}<div class="wt-ln">${esc(m.line)}</div>${ft(m.no ? " · No. " + m.no : "")}</div><div class="cc-shine"></div></div></div>`;
  const gold = lv === "g";
  return `<div class="cc wt ${gold ? "wt-g" : "wt-w"}"><div class="wt-in" style="--a:${a};--b:${b}"><div class="wt-rays"></div><div class="wt-top">${gold ? "🥇 Gold stamp" : "🌍 Around the World"}</div>
    <img class="wt-art" src="${worldArt(m.a2)}" alt="" draggable="false"><div class="wt-gnd"></div>${man(m, POSE[zh(m.a2) % POSE.length])}
    <div class="wt-stamp" style="--r:${(zh(m.a2 + "s") % 17) - 14}deg"><b>${gold ? "GOLD" : "BEATEN"}</b><span>${g ? esc(day(g[1])) : "On the books"}</span>${g ? `<span>${+g[3]}–${+g[4]}</span>` : ""}</div>
    <div class="wt-low">${nm(m.n)}<div class="wt-ln">${g ? `${esc(c.n)} beat ${esc(g[2])}` : `${esc(c.n)} won here`}</div>${ft(m.no ? " · No. " + m.no : "")}</div><div class="cc-shine"></div></div></div>`;
}
function worldBack(m) {
  const g = m.gm, c = m.club || {}, box = (k, t) => `<div class="cb-best"><span class="cb-k">${k}</span><br>${t}</div>`;
  const col = m.lv === "v" ? ["#9a9a94", "#5d5d59"] : m.lv === "w" ? SKY[m.ct] || ["#7a5bd6", "#2b1f5c"] : ["#f2b705", "#7a4a00"];
  const body = m.lv === "j" ? box("🧳 The journey", esc(m.line)) + '<div class="cb-fact">Country cards you earned are on the suitcase.</div>'
    : m.lv === "v" ? box("Visited", `<b>${esc(c.n)}</b> played a club from here and didn't win yet.`) + "<div class=\"cb-fact\">Beat any club from here and this turns into the real card.</div>"
    : (g ? box(m.lv === "g" ? "🥇 The gold win" : "🌍 The win", `<b>${esc(c.n)} ${+g[3]}, ${esc(g[2])} ${+g[4]}</b><br>${esc(day(g[1]))} · <a href="https://play.smallball.com/#/games/${+g[0]}" target="_blank" rel="noopener" onclick="event.stopPropagation()">watch it</a>`)
      : box("🌍 The win", `<b>${esc(c.n)}</b> beat a club from here. SmallBall counts it, but not which game it was.`))
      + `<div class="cb-fact">${m.lv === "g" ? "Gold: the other club was a fair match or better." : "Beat a club no more than one star below yours and it turns gold."}</div>`;
  return `<div class="cb" style="--f1:${col[0]};--f2:${col[1]}"><div class="cb-in"><div class="cb-hd"><div class="cb-no wt-no">${m.lv === "j" ? "🧳" : "🌍"}</div><div><div class="cb-nm">${esc(m.n)}</div><div class="cb-sub">${esc(m.ct || "Around the World")}${c.t ? " · Club #" + esc(c.t) : ""}</div></div></div>
    <div class="cb-bd">${body}${m.no ? `<div class="cb-fact">No. ${+m.no}: ${m.no === 1 ? "the first collector" : "collector number " + (+m.no).toLocaleString("en-US")} to pick this card up.</div>` : ""}<div class="cb-ft">SmallBall.club Collector Cards · Earned, never in packs<br>Can't be traded. Takes no binder room.</div></div></div></div>`;
}
const KINDS = { world: [worldFace, worldBack], scl: [sclFront, sclBack], park: [parkFront, parkBack], rival: [rivalFront, rivalBack] }; for (const k of MOMENTS) KINDS[k] = [front, back];
export const earnHtml = (m) => (KINDS[m.ek] || KINDS.world)[0](m);
export const earnBack = (m) => (KINDS[m.ek] || KINDS.world)[1](m);

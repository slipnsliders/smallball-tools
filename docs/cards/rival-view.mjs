// ⚔️ Rivalry cards (Benton, Jan 2, 2027: "Go for rivalry card. Make them for leagues too. Can have rivalry packs"). Two faces, 280×402:
//   the rivalry    two sides and their all-time record; it grows at 10, 25 and 50 games (LV)
//   the big game   the wildest game two rivals have played (rk: "game")
// Both come out of Rivalry Packs: { kind: "leg", set: "Rivalries", rk: "pair" | "game", rv, … }. Your own rivalry is also an earned card on the
// passport: { kind: "earn", ek: "rival", …rv's fields, your side first }. rv = { lg, a, o, w: [a's wins, o's wins], gp: games, lv, since, hot, g }, made by
// scripts/rival-cards.mjs (fields explained there). Names and our own colors and letters only, never a school or MLB logo.
// Styles: rival-view.css (rvc-). Test: node tools/rival-cards-test.mjs
import { esc } from "./esc.mjs?v=1";
const S = new URL("../realstats/img/s/", import.meta.url).href, WEB = "https://smallball.club/realstats/#/rivals";
export const LEAGUE = { club: ["⚔️", "SmallBall rivalry", ""], hill: ["⛰️", "Hold the Hill", "/hill"], farm: ["🌱", "The Farm Hill", "/farm"], sbmlb: ["⚾", "MLB Lockout League", "/sbmlb"], scl: ["🎓", "College League", "/scl"], cfb: ["🏈", "CFB Playoff", "/cfb"] };
export const LV = ["", "Rivals", "Heated rivals", "Bad blood", "All-time rivals"], STEP = [0, 0, 10, 25, 50];
const rv = (m) => m.rv || m, lg = (v) => LEAGUE[v.lg] || LEAGUE.club, hx = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : d);
const fit = (t, a) => a.find(([n]) => String(t).length <= n)[1], ct = (n, w) => `${+n} ${w}${+n === 1 ? "" : "s"}`;
const day = (t) => { const d = new Date(/T/.test(t) ? t : t + "T17:00:00Z"); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }); };
const col = (x, p) => { const c = x.col || []; return `--${p}:${hx(c[0], "#14284f")};--${p}i:${hx(c[1], "#ffffff")};--${p}b:${hx(c[2], "#ffffff")};`; };
const man = (x, pose, side) => `<img class="lz-man rvc-man ${side}" src="${S}${pose}.png"${x.hu ? ` data-hu="${esc(x.hu)}"` : x.t ? ` data-club="${esc(x.t)}"` : ""} alt="" draggable="false">`;
const badge = (x, side) => `<b class="rvc-let ${side}" style="font-size:${fit(x.l || "?", [[2, 30], [3, 25], [4, 20], [9, 15]])}px">${esc(x.l)}</b>`;
const nm = (x) => `<div class="rvc-nm" style="font-size:${fit(x.n, [[12, 21], [17, 18], [24, 15], [34, 12.5], [99, 11]])}px">${esc(x.n)}</div>`;
const lead = (v) => (v.w[0] === v.w[1] ? `All even at ${+v.w[0]}–${+v.w[1]}` : `${v.w[0] > v.w[1] ? v.a.n : v.o.n} leads ${Math.max(...v.w)}–${Math.min(...v.w)}`);
const ft = (m) => `<div class="rvc-ft">SmallBall.club Collector Cards${m.mint ? " · #" + String(m.mint).padStart(4, "0") : ""}</div>`;
const shell = (m, v, cls, top, pic, low) => `<div class="cc rvc rvc-${cls}${m.par ? " par-" + esc(m.par) : ""}" style="${col(v.a, "a")}${col(v.o, "o")}"><div class="rvc-in"><div class="rvc-pic">${pic}</div><div class="rvc-top">${top}</div><div class="rvc-low">${low}${ft(m)}</div><div class="cc-shine"></div></div></div>`;
export function rivalFront(m) {
  const v = rv(m), [ic, name] = lg(v), two = badge(v.a, "l") + badge(v.o, "r");
  if (m.rk === "game" && v.g) { const g = v.g, won = g[2] > g[3];
    return shell(m, v, "game", `${ic} ${esc(name)}`, `${two}${man(v.a, won ? "high" : "breather", "l")}${man(v.o, won ? "breather" : "high", "r")}<span class="rvc-dr">🎭 ${+g[4]}</span>`,
      `<div class="rvc-sc"><b>${+g[2]}</b><i>–</i><b>${+g[3]}</b></div>${nm(v.a)}<div class="rvc-vs">vs</div>${nm(v.o)}<div class="rvc-lv">The big one</div><div class="rvc-ln">${esc(day(g[1]))}</div>`); }
  return shell(m, v, "l" + Math.min(4, Math.max(1, +v.lv || 1)), `${ic} ${esc(name)}`, `${two}${man(v.a, "windup", "l")}${man(v.o, "stance", "r")}<span class="rvc-x">VS</span>`,
    `<div class="rvc-sc"><b>${+v.w[0]}</b><i>–</i><b>${+v.w[1]}</b></div>${nm(v.a)}<div class="rvc-vs">vs</div>${nm(v.o)}<div class="rvc-lv">${LV[v.lv] || LV[1]}</div><div class="rvc-ln">${ct(v.gp, "game")} since ${esc(day(v.since).replace(/, \d+$/, ""))}</div>`);
}
const box = (k, t) => `<div class="cb-best"><span class="cb-k">${k}</span><br>${t}</div>`, fact = (t) => `<div class="cb-fact">${t}</div>`, a = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${t}</a>`;
export function rivalBack(m) {
  const v = rv(m), g = v.g, earn = m.kind === "earn", [ic, name, sub] = lg(v), fan = /scl|cfb|sbmlb/.test(v.lg), up = STEP[+v.lv + 1];
  const big = g ? box("🎭 The big one", `<b>${esc(v.a.n)} ${+g[2]}, ${esc(v.o.n)} ${+g[3]}</b><br>${esc(day(g[1]))} · Drama ${+g[4]} · ${a("https://smallball.club/realstats/#/g/" + +g[0], "box score")}`) : "", rec = box("⚔️ All-time record", `<b>${esc(lead(v))}</b><br>${ct(v.gp, "game")} since ${esc(day(v.since))}${v.hot ? `<br>${ct(v.hot, "game")} with 10 or more Drama` : ""}`);
  return `<div class="cb" style="--f1:${hx((v.o.col || [])[0], "#8e1c2c")};--f2:${hx((v.a.col || [])[0], "#14284f")}"><div class="cb-in"><div class="cb-hd"><div class="cb-no">${ic}</div><div><div class="cb-nm">${esc(v.a.n)} vs ${esc(v.o.n)}</div><div class="cb-sub">${esc(name)}${m.rk === "game" ? " · The big one" : " · " + (LV[v.lv] || LV[1])}</div></div></div>
    <div class="cb-bd">${m.rk === "game" ? big + rec : rec + big}${earn ? fact(up ? `At ${up} games this turns into ${+v.lv === 1 ? "a Heated rivals" : +v.lv === 2 ? "a Bad blood" : "an All-time rivals"} card.` : "As big as a rivalry gets.") : fact(`The record on the day the pack was opened${m.mint ? `. Serial #${+m.mint}` : ""}.`)}<div class="cb-ft">${a(WEB + sub, "See every rivalry")} · SmallBall.club<br>${earn ? "Earned, never traded." : "⚔️ Rivalry Pack"}${fan ? " Fan-made card, not from or endorsed by any team or school." : ""}</div></div></div></div>`;
}
// what the passport shows before you have any
const A = { n: "Your club", l: "YOU", col: ["#14409e", "#ffffff", "#f2b705"], hu: "242,28" }, O = { n: "That one club", l: "UGH", col: ["#9e1420", "#ffffff", "#ffffff"], hu: "240,216" };
export const RIVAL_SAMPLE = [["club", 1, [4, 3]], ["hill", 2, [7, 8]], ["sbmlb", 3, [14, 13]], ["club", 4, [29, 27]]].map(([l, lv, w]) => ({ kind: "earn", ek: "rival", id: "", n: "Your rivalry", lg: l, lv, w, a: A, o: O, since: "2026-12-05" })).map((c) => ({ ...c, gp: c.w[0] + c.w[1] }));

// 🎓 College League cards: earned Collector Cards for clubs that play for a school in the SmallBall College League (Benton, Dec 28, 2026).
// Fan-made: the school's name, letters and colors only. Never a school or SCL logo, and never a word that the league or a school is behind them.
//   k: school (lv 0 signed, 1 to 4 = freshman to senior) · riv (beat a rival) · poll (ranked) · won (won a bracket) · old (champions, seasons 1 to 68)
// Awarded by sclDue in discord-bot/worker.js. Styles: earned-view.css (uc-). Test: node tools/scl-cards-test.mjs
import { esc } from "./esc.mjs?v=1";
const HERE = import.meta.url, S = new URL("../realstats/img/s/", HERE).href, PARK = new URL("img/scl/park.webp", HERE).href, SCL = "https://scl.smallball.fans/";
const YEAR = ["Signing Day", "Freshman", "Sophomore", "Junior", "Senior"], WINS = [0, 0, 5, 12, 20];   // the same steps as SCL_YEARS in worker.js
const hex = (c) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ""), n = parseInt(m ? m[1] : "14284f", 16); return [n >> 16, n >> 8 & 255, n & 255]; }, col = (m) => (m.col || []).concat(["#14284f", "#ffffff", "#ffffff"].slice((m.col || []).length)).map((c) => "#" + hex(c).map((v) => v.toString(16).padStart(2, "0")).join(""));
const lum = (c) => { const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const ink = (c) => (1.05 / (lum(c) + .05) >= (lum(c) + .05) / .0533 ? "#ffffff" : "#14100a");   // white or near black, whichever reads better on c
const mix = (c, k) => "#" + hex(c).map((v) => Math.round(v * k).toString(16).padStart(2, "0")).join("");
// the school's uniform in SmallBall's own hat,uni numbers (recolor() in card-view.mjs): shirt in the school color, cap in the second one
function hsv(c) { const [r, g, b] = hex(c).map((v) => v / 255), n = Math.max(r, g, b), l = n - Math.min(r, g, b); let h = !l ? 0 : n === r ? ((g - b) / l + 6) % 6 : n === g ? 2 + (b - r) / l : 4 + (r - g) / l; return [h / 6, n ? l / n : 0, n]; }
export function kit(m) { const [a, , b] = col(m), [h, s] = hsv(b), [uh, us, uv] = hsv(a), hat = (x, y) => (Math.round(y * 15) << 4) | Math.round(x * 15) % 15;
  if (us > .4 && Math.abs(uh * 7 - Math.round(uh * 7)) > .35) return [hat(uh, us), 56].join(",");   // SmallBall has only 7 shirt hues and no orange: home whites with a school cap
  return [hat(h, s), (Math.round(us * 3) << 6) | (Math.round(uv * 4) << 3) | Math.round(uh * 7) % 7].join(","); }
const css = (m, p = "") => { const [a, , c] = col(m); return `--${p}a:${a};--${p}d:${mix(a, .45)};--${p}i:${ink(a)};--${p}b:${c === "#ffffff" && ink(a) !== "#ffffff" ? mix(a, .3) : c}`; };
const man = (m, pose, x) => `<img class="lz-man uc-man${x ? " " + x : ""}" src="${S}${pose}.png" data-hu="${kit(m)}" alt="" draggable="false">`;
const fit = (t, a) => a.find(([n]) => String(t).length <= n)[1], nm = (t) => `<div class="uc-nm" style="font-size:${fit(t, [[10, 29], [15, 24], [20, 20], [99, 17]])}px">${esc(t)}</div>`;
const day = (t) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }); };
const letters = (m) => m.t || String(m.sn || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 4).toUpperCase(), patch = (m, x) => `<b class="uc-let${x ? " " + x : ""}" style="${css(m)};font-size:${fit(letters(m), [[2, 40], [3, 33], [4, 26], [9, 20]])}px">${esc(letters(m))}</b>`;
const POSE = ["cap", "ready", "stance", "windup", "swing"], FT = '<div class="uc-ft">SmallBall.club Collector Cards · Fan-made</div>';
const shell = (m, cls, top, pic, low) => `<div class="cc uc uc-${cls}" style="${css(m)};--park:url('${PARK}')"><div class="uc-in"><div class="uc-pic">${pic}</div><div class="uc-top">${top}</div><div class="uc-low">${low}${FT}</div><div class="cc-shine"></div></div></div>`;
const who = (m) => `<div class="uc-ln">${esc(m.club)} · Season ${esc(m.s)}</div>`;
const FRONT = {
  school: (m) => shell(m, m.lv ? "y" + m.lv : "sign", m.lv ? "🎓 College ball" : "✍️ Signing Day", patch(m) + man(m, POSE[m.lv || 0]),
    `${nm(m.sn)}<div class="uc-yr">${m.lv ? YEAR[m.lv] : "Signed to play"}</div><div class="uc-pips" aria-label="${m.lv} of 4">${[1, 2, 3, 4].map((i) => `<i${i <= m.lv ? ' class="on"' : ""}></i>`).join("")}</div>${who(m)}`),
  riv: (m) => shell(m, "riv", "🔥 Rivalry win", `<i class="uc-half" style="${css(m.o || {}, "o")}"></i>${patch(m)}${patch(m.o || {}, "r")}${man(m, "high", "l")}${man(m.o || {}, "breather", "r")}`,
    `<div class="uc-sc">${m.gm ? `${+m.gm[2]}–${+m.gm[3]}` : "WIN"}</div>${nm(m.sn)}<div class="uc-ln">beat ${esc((m.o || {}).sn)}${m.gm ? " · " + esc(day(m.gm[1])) : ""}</div>${who(m)}`),
  poll: (m) => shell(m, "poll" + (m.rk === 1 ? " uc-gold" : ""), "📊 Coaches Poll", `<span class="uc-rk">#${+m.rk}</span>${man(m, m.rk === 1 ? "high" : "clap")}`,
    `${nm(m.sn)}<div class="uc-yr">${m.rk === 1 ? "No. 1 in the country" : "Ranked No. " + +m.rk}</div>${who(m)}`),
  won: (m) => shell(m, "won uc-gold", "🏆 Champions", `<i class="uc-rays"></i>${patch(m)}<span class="uc-cup">🏆</span>${man(m, "high")}`,
    `${nm(m.sn)}<div class="uc-yr" style="font-size:${fit(m.ev, [[24, 16], [44, 13], [99, 11]])}px">${esc(m.ev)}</div>${who(m)}`),
  old: (m) => shell(m, "old", "🏛 Past champions", `${patch(m)}${man(m, "cap")}`, `${nm(m.sn)}<div class="uc-yr">Season ${esc(m.s)} champions</div><div class="uc-ln">${esc(m.club)}</div>`),
};
const box = (k, t) => `<div class="cb-best"><span class="cb-k">${k}</span><br>${t}</div>`, fact = (t) => `<div class="cb-fact">${t}</div>`, link = (u, t) => `<a href="${u}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${t}</a>`;
const next = (m) => (m.lv >= 4 ? "Senior year. This card is all grown up." : m.lv ? `At ${WINS[m.lv + 1]} wins this season it becomes ${m.lv === 1 ? "a Sophomore" : m.lv === 2 ? "a Junior" : "a Senior"} card.` : "Play your first league game and it becomes a Freshman card.");
const BACK = {
  school: (m) => box(m.lv ? "🎓 " + YEAR[m.lv] : "✍️ Signing Day", `<b>${esc(m.club)}</b> ${m.lv ? "plays" : "signed to play"} for <b>${esc(m.sn)}</b> in Season ${esc(m.s)}.${m.lv > 1 ? ` This card turned at ${+m.w} wins.` : ""}`) + fact(next(m)) + fact("Freshman: first game played. Sophomore: 5 wins. Junior: 12. Senior: 20. Forfeits don't count, only wins on the field."),
  riv: (m) => box("🔥 The rivalry", `<b>${esc(m.sn)} ${m.gm ? +m.gm[2] : ""}, ${esc((m.o || {}).sn)} ${m.gm ? +m.gm[3] : ""}</b>${m.gm ? `<br>${esc(day(m.gm[1]))}${/^\d+$/.test(m.gm[0]) ? " · " + link("https://play.smallball.com/#/games/" + m.gm[0], "watch it") : ""}` : ""}`) + fact("One card per rival each season, for the first win. The rivals are our own pick, just for fun."),
  poll: (m) => box("📊 The ranking", `<b>${esc(m.sn)}</b> was No. ${+m.rk} in the league's Coaches Poll${m.wk == null ? "" : m.wk ? ", Week " + +m.wk : ", preseason"}, Season ${esc(m.s)}.`) + fact("This card shows your best rank of the season. Climb higher and it changes. Drop and it stays."),
  won: (m) => box("🏆 The title", `<b>${esc(m.sn)}</b> won the <b>${esc(m.ev)}</b> in Season ${esc(m.s)}, with ${esc(m.club)} on the field.`) + fact("Only the club that won it can earn this one."),
  old: (m) => box("🏛 The old days", `Club #${esc(m.c)} won the league in Season ${esc(m.s)}, playing as <b>${esc(m.sn)}</b>.`) + fact(`From the league's ${link(SCL + "hall-of-fame/", "Hall of Fame")}. The club earned it, whoever owned it then.`),
};
export const sclFront = (m) => (FRONT[m.k] || FRONT.school)(m);
export const sclBack = (m) => { const [a] = col(m), dark = ink(a) === "#ffffff" ? a : mix(a, .4); return `<div class="cb" style="--f1:${col(m)[2]};--f2:${dark}"><div class="cb-in"><div class="cb-hd"><div class="cb-no wt-no">🎓</div><div><div class="cb-nm">${esc(m.sn)}</div><div class="cb-sub">${esc(m.club)} · Club #${esc(m.c)}</div></div></div>
  <div class="cb-bd">${(BACK[m.k] || BACK.school)(m)}<div class="cb-ft">Results: ${link(SCL, "SmallBall College League")}. Fan-made card, not from or endorsed by the league or the school.<br>Earned, never in packs. Can't be traded.</div></div></div></div>`; };
// what the passport shows before you have any
const U = { club: "Your club", c: "", s: 69 }, WV = { sn: "West Virginia", t: "WVU", col: ["#002855", "#EAAA00", "#EAAA00"] }, PITT = { sn: "Pittsburgh", t: "PITT", col: ["#003594", "#FFB81C", "#FFB81C"] };
export const SCL_SAMPLE = [{ k: "school", lv: 0, sn: "Your school", t: "YOU", col: ["#6d1f2f", "#ffffff", "#e9c46a"] }, { k: "school", lv: 4, w: 20, ...WV }, { k: "riv", ...WV, o: PITT, gm: ["", "2027-01-20T18:00:00Z", 7, 3] }, { k: "poll", rk: 1, wk: 3, sn: "Tennessee", t: "TENN", col: ["#FF8200", "#FFFFFF", "#58595B"] }, { k: "won", ev: "Your conference tournament", sn: "Boston College", t: "BC", col: ["#8A100B", "#FFFFFF", "#B29D6C"] }].map((c) => ({ kind: "earn", ek: "scl", n: c.sn, ...U, ...c }));

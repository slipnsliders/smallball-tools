// 🏅 Moment cards: earned Collector Cards for things people do around the Club Kit and SBSN (Benton, Dec 26: "Every new feature …
// should be thought of how it can make more cards"; "Yeah all those. Story card should update if they update").
//   story = 📖 Our story · take = 🔥 a Hot Take that aired · film = 🎬 a Long Story Small film · movie = 🎟 a film watched in the trainer · king = 👑 taking the Hill
// front(m) and back(m) return a card's HTML, same 280×402 size as every other card. Styles: earned-view.css (mo-).
// Awarded by EARN in discord-bot/worker.js.
import { FILMS } from "./films.mjs?v=2";
const HERE = import.meta.url, S = new URL("../realstats/img/s/", HERE).href;
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const day = (t, o) => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", Object.assign({ month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" }, o)); };
const num = (m) => (m.no ? " · No. " + esc(m.no) : ""), init = (n) => String(n || "?").replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "SB";
const big = (t, a) => a.find(([n]) => t.length <= n)[1];   // the longer the words, the smaller the letters
export const held = (m) => { const h = Math.max(0, (Date.parse(m.end) - Date.parse(m.took)) / 36e5); return h < 1 ? Math.max(1, Math.round(h * 60)) + " min" : h < 48 ? Math.round(h) + " hour" + (Math.round(h) === 1 ? "" : "s") : Math.floor(h / 24) + " days"; };
const defs = (m) => (m.d ? `${m.d} defense${m.d === 1 ? "" : "s"}` : "No defenses");
const HEAT = ["", "Warm", "Spicy", "Scorching"];
const FT = "SmallBall.club Collector Cards";

const FRONT = {
  king: (m) => `<div class="cc mo mo-king" data-ct="${esc(m.c)}"><div class="mo-in"><div class="mo-top">👑 King of the Hill</div>
    <div class="mo-hill"><i class="mo-rays"></i><i class="mo-mound"></i><img class="lz-man mo-man" src="${S}high.png" data-club="${esc(m.c)}" alt="" draggable="false"><span class="mo-crown">👑</span></div>
    <div class="mo-date">${esc(day(m.took))}</div><div class="mo-nm" style="font-size:${big(String(m.club), [[14, 27], [22, 22], [99, 18]])}px">${esc(m.club)}</div>
    <div class="mo-line">${m.beat ? `Took it from <b>${esc(m.beat)}</b>${m.sc ? ` ${esc(m.sc[0])}–${esc(m.sc[1])}` : ""}` : "The first Ace the Hill ever had"}</div>
    <div class="mo-chips">${m.end ? `<span>⏱ Held it ${held(m)}</span><span>🛡 ${defs(m)}</span>` : "<span>🔴 On the Hill now</span>"}</div>
    <div class="mo-ft">${FT} · ⛰ Hold the Hill${num(m)}</div><div class="cc-shine"></div></div></div>`,
  story: (m) => { const t = m.gone ? "This page is blank for now." : m.q ? `“${m.q}”` : m.nm || m.we; return `<div class="cc mo mo-story" data-ct="${esc(m.c)}"><div class="mo-in"><div class="mo-top">📖 Our story</div>
    <div class="lg-em mono mo-em">${esc(init(m.club))}</div><div class="mo-nm" style="font-size:${big(String(m.club), [[14, 24], [22, 20], [99, 17]])}px">${esc(m.club)}</div>
    <div class="mo-q${m.q && !m.gone ? "" : " long"}">${esc(t)}</div>
    <div class="mo-line">${m.gone ? "Write a new story and it lands here" : m.by ? "Written by " + esc(m.by) : "Written by the owner"}</div><div class="mo-ft">${FT} · 📖 ${m.gone ? "Our story" : "The whole story is on the back"}${num(m)}</div></div></div>`; },
  take: (m) => `<div class="cc mo mo-take"><div class="mo-in"><div class="mo-top">🔥 Hot take · aired</div>
    <div class="mo-say" style="font-size:${big(String(m.t), [[60, 23], [110, 19], [160, 16], [999, 14]])}px">${esc(m.t)}</div>
    <img class="lz-man mo-man" src="${S}clap.png"${m.c ? ` data-club="${esc(m.c)}"` : ""} alt="" draggable="false">
    <div class="mo-heat">${"🌶".repeat(m.heat || 2)} ${HEAT[m.heat || 2]}</div><div class="mo-date">On SBSN ${esc(day(m.aired, { month: "short" }))}</div>
    <div class="mo-line">${m.by ? "Said by <b>" + esc(m.by) + "</b>" : "Said by a fan"}</div><div class="mo-ft">${FT} · 📺 SBSN Hot Takes${num(m)}</div><div class="cc-shine"></div></div></div>`,
  film: (m) => { const f = FILMS[m.f] || { n: m.n }; return `<div class="cc mo mo-film"><div class="mo-in"${f.img ? ` style="--img:url('${new URL("img/films/" + f.img, HERE).href}')"` : ""}>
    <div class="mo-sbsn"><b>SBSN presents</b><span>${esc(f.when)}</span></div><div class="mo-sp"></div>
    <div class="mo-lss">Long Story <i>Small</i></div><div class="mo-nm">${esc(f.n)}</div><div class="mo-line">${esc(f.line)}</div>
    <div class="mo-ft">${FT} · 🎬 Film ${esc(f.no)}${num(m)}</div><div class="cc-shine"></div></div></div>`; },
  movie: (m) => { const f = FILMS[m.f] || { n: m.n }; return `<div class="cc mo mo-movie"><div class="mo-in"${f.night ? ` style="--img:url('${new URL("img/films/" + f.night, HERE).href}')"` : ""}><div class="mo-top">🍿 Movie Night</div>
    <div class="mo-tk"><div class="mo-tk-m"><div class="mo-nm" style="font-size:${big(String(f.n), [[15, 16.5], [30, 15], [99, 13]])}px">${esc(f.n)}</div><div class="mo-line">Seen to the end while training</div><div class="mo-ft">SmallBall.club · ${m.at ? esc(day(m.at, { month: "short" })) : "Collector Cards"}</div></div><div class="mo-tk-s"><span>Admit<br>one</span>${m.no ? `<b>No. ${esc(m.no)}</b>` : ""}</div></div><div class="cc-shine"></div></div></div>`; },
};
const wrap = (f1, f2, ic, nm, sub, body, ft) => `<div class="cb" style="--f1:${f1};--f2:${f2}"><div class="cb-in"><div class="cb-hd"><div class="cb-no">${ic}</div><div><div class="cb-nm">${esc(nm)}</div><div class="cb-sub">${esc(sub)}</div></div></div>
  <div class="cb-bd">${body}<div class="cb-ft">${FT} · ${ft}</div></div></div></div>`;
const no = (m) => (m.no ? `<div class="cb-fact">No. ${esc(m.no)}${m.at ? ", collected " + esc(day(m.at)) : ""}. Earned, never in a pack.</div>` : "");
const BACK = {
  king: (m) => wrap("#c8901c", "#14284f", "👑", "King of the Hill", `${m.club} · #${m.c}`, `<div class="cb-best"><span class="cb-k">The day it happened</span><br>${m.beat ? `<b>${esc(m.club)}</b> beat <b>${esc(m.beat)}</b>${m.sc ? ` ${esc(m.sc[0])}–${esc(m.sc[1])}` : ""} to take the Hill.` : `<b>${esc(m.club)}</b> was the first Ace the Hill ever had.`}<br>${esc(new Date(m.took).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }))} ET${m.g ? ` · <a href="https://play.smallball.com/#/games/${esc(m.g)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">watch it</a>` : ""}</div>
    <div class="cb-best"><span class="cb-k">The reign</span><br>${m.end ? `Held it for <b>${held(m)}</b>. ${defs(m)}.` : "Still on the Hill. When the reign ends, this card fills in how long it lasted and how many defenses it had."}</div>${no(m)}`, "From the Hold the Hill board: smallball.club/hill/"),
  story: (m) => wrap("#c8901c", "#5a3a1c", "📖", m.club, `Our story · #${m.c}`, `${m.gone ? '<div class="cb-best">The story that was here came down. Send a new one from your team page, and this card shows it once it is approved.</div>' : ""}${m.q ? `<div class="cb-best"><b>“${esc(m.q)}”</b></div>` : ""}<div class="mo-tale${String((m.nm || "") + (m.we || "")).length > 420 ? " long" : ""}">${m.nm ? `<span class="cb-k">Where the name comes from</span><p>${esc(m.nm)}</p>` : ""}${m.we ? `<span class="cb-k">Who we are</span><p>${esc(m.we)}</p>` : ""}</div>${String((m.nm || "") + (m.we || "")).length > 420 ? "" : no(m)}`, "This card changes when the club's story does"),
  take: (m) => wrap("#ff6b35", "#7a1408", "🔥", "Hot take", `Aired on SBSN ${day(m.aired)}`, `<div class="cb-best"><span class="cb-k">The take</span><br><b>${esc(m.t)}</b></div>${m.reply ? `<div class="cb-best"><span class="cb-k">The booth says</span><br>${esc(m.reply)}</div>` : ""}<div class="cb-fact">${m.by ? "Said by <b>" + esc(m.by) + "</b>. " : ""}You get this card when your take is read on the air.</div>${no(m)}`, "Send yours: smallball.club/hottakes"),
  film: (m) => { const f = FILMS[m.f] || { n: m.n }; return wrap("#c8102e", "#0a1226", "🎬", f.n, `Long Story Small · Film ${f.no}`, `<div class="cb-best">${esc(f.line)}</div><div class="cb-fact">A true story from SmallBall's past: ${esc(f.when)}.</div><div class="cb-fact">You watched it to the end and caught the card word.</div>${no(m)}`, "Long Story Small, an SBSN Original"); },
  movie: (m) => { const f = FILMS[m.f] || { n: m.n }; return wrap("#fbbf24", "#0a1226", "🍿", "Movie Night", f.n, `<div class="cb-best">The men trained. You watched <b>${esc(f.n)}</b> to the end.</div><div class="cb-fact">${esc(f.line)}</div><div class="cb-fact">On the big screen: a true story from ${esc(f.when)}.</div>${no(m)}`, "Watch while you train, in the Deluxe Trainer"); },
};
export const MOMENTS = Object.keys(FRONT);
export const front = (m) => FRONT[m.ek](m);
export const back = (m) => BACK[m.ek](m);

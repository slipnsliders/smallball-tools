// ⚽🃏 Soccer launch cards (Benton, Jan 2, 2027: "soccer card packs for the first days of the games", "for folks who started a soccer team
// only"). Fronts and backs, 280×402. Card: { kind: "soc", k, cn: club name, cl: letters, c: club number, col: [shirt, shorts], sn: season, par, … } (never a field called s, b or best: the relay drops those)
//   day1   the club's own founding card (since: first match, nth: the nth club to take the pitch)
//   xi     First Eleven: the men who started the club's first match (men: 11 names by place, keeper first; gm)
//   man    one man, with his numbers so far (n, place, t: { p, g, a, sh, ps, st, sv, cs }; d = a matchday card: that day's match, gm)
//   first  a first: f = win | goal | hat | clean (n: the man, gm, by: when, on the match clock)
// gm = [match, day, our goals, their goals, their name]. Public match numbers only, never skills. Men = docs/derby/art/soccer-men.png,
// painted in the club's own two colors by paintMen(). Styles: soccer-view.css (sk-).
import { esc } from "./esc.mjs?v=1";
const HERE = import.meta.url, at = (f) => new URL(f, HERE).href, W = 112, H = 126;
const hx = (c, d) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ""), n = parseInt(m ? m[1] : d, 16); return [n >> 16, n >> 8 & 255, n & 255]; }, str = (a) => "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ink = (c) => (lum(c) < .34 ? "#ffffff" : "#14100a"), cols = (m) => [hx((m.col || [])[0], "1f8f45"), hx((m.col || [])[1], "f4f6fa")];
const css = (m) => { const [a, b] = cols(m); return `--a:${str(a)};--d:${str(a.map((v) => v * .42))};--i:${ink(a)};--b:${str(b)};--bi:${ink(b)}`; };
const day = (d) => { const t = new Date(/T/.test(d) ? d : d + "T17:00:00Z"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }); };
const fit = (t, a) => a.find(([n]) => String(t).length <= n)[1], nm = (t) => `<div class="sk-nm" style="font-size:${fit(t, [[11, 28], [15, 23], [18, 20], [23, 17], [99, 15]])}px">${esc(t)}</div>`;
export const POS = ["Goalkeeper", "Defender", "Defender", "Defender", "Defender", "Midfielder", "Midfielder", "Midfielder", "Midfielder", "Forward", "Forward"];   // only used when the robot hasn't read the club's own shape
const man = (m, p, x = "") => `<canvas class="sk-fig${x}" width="448" height="504" data-p="${p}" data-c="${esc(cols(m).map(str).join())}" aria-hidden="true"></canvas>`;
const zh = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const KEEP = [8, 10, 13, 15], RUN = [1, 3, 4, 5, 6];
const shell = (m, cls, top, pic, low) => `<div class="cc sk sk-${cls}${m.par ? " par-" + m.par : ""}" style="${css(m)}"><div class="sk-in"><div class="sk-pic" style="background-image:url('${at(`img/soccer/${m.sky || "night"}.webp`)}')">${pic}</div><div class="sk-top">${top}</div>
  <div class="sk-low">${low}<div class="sk-ft">SmallBall.club Collector Cards · ⚽ Season ${esc(m.sn)}${m.mint ? " · #" + String(m.mint).padStart(4, "0") : ""}</div></div><div class="cc-shine"></div></div></div>`;
const crest = (m, x = "") => `<b class="sk-crest${x}"><span style="font-size:${fit(m.cl || "FC", [[2, 42], [3, 33], [9, 24]])}px">${esc(m.cl || "FC")}</span></b>`, score = (m) => (m.gm ? `${+m.gm[2]}–${+m.gm[3]}` : ""), who = (m) => `<div class="sk-ln">${esc(m.cn)}</div>`;
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const stats = (m) => { const t = m.t || {}, L = m.place === 0 ? [["Played", t.p], ["Saves", t.sv], ["Clean", t.cs]] : m.place < 5 ? [["Played", t.p], ["Balls won", t.st], ["Passes", t.ps]] : m.place < 9 && !t.g ? [["Assists", t.a], ["Passes", t.ps], ["Balls won", t.st]] : [["Goals", t.g], ["Assists", t.a], ["Shots", t.sh]]; return `<div class="sk-st">${L.map(([k, v]) => `<div><b>${+v || 0}</b>${+v === 1 ? k.replace(/^(Goal|Assist|Shot|Save)s$/, "$1") : k}</div>`).join("")}</div>`; };
const ct = (v, w, s = "s") => `${+v || 0} ${w}${+v === 1 ? "" : s}`;
const FT = { win: ["🥇 First win", 7], goal: ["⚽ First goal", 6], hat: ["🎩 Hat trick", 7], clean: ["🧤 Clean sheet", 15] };
const DOT = [[50, 91], [14, 70], [38, 74], [62, 74], [86, 70], [14, 46], [38, 50], [62, 50], [86, 46], [34, 22], [66, 22]];
const FRONT = {
  day1: (m) => shell(m, "day1", "⚽ Founding club", `<i class="sk-rays"></i>${crest(m, " big")}<span class="sk-nth">${m.nth ? "No. " + +m.nth : "Season " + esc(m.sn)}</span>`, `${nm(m.cn)}<div class="sk-yr">${m.nth ? nth(+m.nth) + " club to play" : "Here from the first season"}</div><div class="sk-ln">${esc(day(m.since || m.at))} · Club #${esc(m.c)}</div>`),
  xi: (m) => shell(m, "xi", "📋 First Eleven", `<div class="sk-pitch">${(m.men || []).slice(0, 11).map((n, i) => `<span style="left:${DOT[i][0]}%;top:${DOT[i][1]}%"><i>${i + 1}</i>${esc(String(n).split(" ").pop())}</span>`).join("")}</div>`, `${nm(m.cn)}<div class="sk-yr">Opening match ${score(m)}</div><div class="sk-ln">vs ${esc(m.gm[4])} · ${esc(day(m.gm[1]))}</div>`),
  man: (m) => shell(m, m.d ? "man sk-md" : "man", m.d ? "📅 Matchday · " + esc(day(m.gm[1]).replace(/,.*/, "")) : "⚽ Season " + esc(m.sn), `${crest(m, " sm")}<span class="sk-no">${m.place + 1}</span>${man(m, (m.place === 0 ? KEEP : RUN)[zh(m.id) % (m.place === 0 ? 4 : 5)])}`, `${nm(m.n)}<div class="sk-ln">${m.place === 0 ? "Goalkeeper · " : ""}${esc(m.cn)}</div>${stats(m)}${m.d ? `<div class="sk-ln sm">${score(m)} vs ${esc(m.gm[4])}</div>` : ""}`),
  first: (m) => shell(m, "first", FT[m.f][0], `<i class="sk-rays"></i>${crest(m, " sm")}${man(m, FT[m.f][1])}<span class="sk-sc">${score(m)}</span>`, `${nm(m.n || m.cn)}<div class="sk-yr">${{ win: "The first win", goal: m.by ? "Scored at " + esc(m.by) : "The club's first", hat: +m.g + " goals in one match", clean: "Nobody got one past him" }[m.f]}</div><div class="sk-ln">${m.f !== "win" ? esc(m.cn) + "<br>" : ""}vs ${esc(m.gm[4])}${m.f !== "win" ? "" : " · " + esc(day(m.gm[1]))}</div>`),
};
export const soccerFront = (m) => (FRONT[m.k] || FRONT.day1)(m);
const box = (k, t) => `<div class="cb-best"><span class="cb-k">${k}</span><br>${t}</div>`, fact = (t) => `<div class="cb-fact">${t}</div>`, rep = (m) => (m.gm && +m.gm[0] ? ` · <a href="https://smallball.club/soccer/realstats/#/match/${+m.gm[0]}" target="_blank" rel="noopener" onclick="event.stopPropagation()">match report</a>` : ""), line = (m) => `<b>${esc(m.cn)} ${+m.gm[2]}, ${esc(m.gm[4])} ${+m.gm[3]}</b><br>${esc(day(m.gm[1]))}${rep(m)}`;
const BACK = {
  day1: (m) => box("⚽ Founding club", `<b>${esc(m.cn)}</b> was here in Soccer Season 1${m.nth ? `, the ${nth(+m.nth)} club to play a league match` : ""}.`) + fact("Only the owner who started the club can pull this one. It can't be made again after Season 1."),
  xi: (m) => box("📋 The first team sheet", line(m)) + fact((m.men || []).map((n, i) => `${i + 1} ${esc(n)}`).join(" · ")),
  man: (m) => { const t = m.t || {}; return box(m.d ? "📅 That match" : "⚽ Season " + esc(m.sn) + " so far", (m.d ? line(m) + "<br>" : "") + `${+t.p || 0} played · ${ct(t.g, "goal")} · ${ct(t.a, "assist")}<br>${ct(t.sh, "shot")} · ${ct(t.ps, "pass", "es")} · ${ct(t.st, "ball")} won${m.place === 0 ? `<br>${ct(t.sv, "save")} · ${ct(t.cs, "clean sheet")}` : ""}`) + fact("Numbers on the day the pack was opened, from SmallBall's own match reports."); },
  first: (m) => box(FT[m.f][0], line(m)) + fact({ win: "A club only gets one first win.", goal: "The club's first goal ever.", hat: "Three or more in one match.", clean: "A whole match without letting one in." }[m.f]),
};
export const soccerBack = (m) => { const [a, b] = cols(m); return `<div class="cb" style="--f1:${str(b)};--f2:${str(a.map((v) => v * .6))}"><div class="cb-in"><div class="cb-hd"><div class="cb-no">⚽</div><div><div class="cb-nm">${esc(m.n || m.cn)}</div><div class="cb-sub">${esc(m.cn)} · ⚽ Club #${esc(m.c)}</div></div></div><div class="cb-bd">${(BACK[m.k] || BACK.day1)(m)}<div class="cb-ft">SmallBall.club Collector Cards<br>${m.d ? "Matchday Pack" : "Kickoff Pack"} · Season ${esc(m.sn)}</div></div></div></div>`; };
// the men: grays take the shirt color, blues (cap, socks) the shorts color, skin and boots stay. Then doubled twice without blur (Scale2x)
let SHEET; const sheet = () => SHEET || (SHEET = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = at("../derby/art/soccer-men.png?v=2"); }));
export async function paintMen(root) {
  const L = [...root.querySelectorAll("canvas.sk-fig:not([data-ok])")]; if (!L.length) return; const im = await sheet();
  for (const c of L) {
    const p = +c.dataset.p, [A, B] = c.dataset.c.split(",").map((v) => hx(v, "ffffff")), t = document.createElement("canvas"); t.width = W; t.height = H; const x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(im, (p % 4) * W, (p >> 2) * H, W, H, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), q = d.data, lift = (C) => (Math.max(...C) < 60 ? C.map((v) => v + 34) : C), a = lift(A), b = lift(B);
    for (let i = 0; i < q.length; i += 4) { if (q[i + 3] < 253) { if (q[i + 3]) q[i + 3] = 255; continue; } const mx = Math.max(q[i], q[i + 1], q[i + 2]), mn = Math.min(q[i], q[i + 1], q[i + 2]), blue = q[i + 2] === mx && mx - mn > 40, gray = mx - mn < 22; if (!blue && !gray) continue; const C = blue ? b : a, k = blue ? Math.min(1.25, mx / 165) : mx / 235; for (let j = 0; j < 3; j++) q[i + j] = Math.min(255, C[j] * k); }
    let s = new Uint32Array(q.buffer.slice(0)), w = W, h = H;
    for (let r = 0; r < 2; r++) { const o = new Uint32Array(w * h * 4), g = (i, j) => s[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const P = g(i, j), U = g(i, j - 1), R = g(i + 1, j), E = g(i - 1, j), D = g(i, j + 1), k = j * 4 * w + i * 2; o[k] = E === U && E !== D && U !== R ? U : P; o[k + 1] = U === R && U !== E && R !== D ? R : P; o[k + w * 2] = D === E && D !== R && E !== U ? E : P; o[k + w * 2 + 1] = R === D && R !== U && D !== E ? D : P; }
      s = o; w *= 2; h *= 2; }
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(s.buffer), w, h), 0, 0); c.dataset.ok = 1;
  }
}

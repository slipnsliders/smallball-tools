// ⚽🃏 Soccer launch cards (Benton, Jan 2, 2027: "soccer card packs for the first days of the games", "for folks who started a soccer team
// only"). Fronts and backs, 280×402. Card: { kind: "soc", k, cn: club name, cl: letters, c: club number, col: [shirt, shorts], sn: season, par, … } (never a field called s, b or best: the relay drops those)
//   day1   the club's own founding card (since: first match, nth: the nth club to take the pitch)
//   xi     First Eleven: the men who started the club's first match (men: 11 names by place, keeper first; gm)
//   man    one man, with his numbers so far (n, place, t: { p, g, a, sh, ps, st, sv, cs }; d = a matchday card: that day's match, gm)
//   first  a first: f = win | goal | hat | clean (n: the man, gm, by: when, on the match clock)
// gm = [match, day, our goals, their goals, their name]. Public match numbers only, never skills. Men = img/soccer/men.png,
// SmallBall's own soccer man, no hat (Benton, Jan 2, 2027: "should probably use the small ball sprites without hats to match"): the 24 poses of the kit's soccer-goals.js,
// painted in the club's own two colors by paintMen(). Styles: soccer-view.css (sk-).
import { esc } from "./esc.mjs?v=1";
const HERE = import.meta.url, at = (f) => new URL(f, HERE).href, W = 64, H = 56;
const hx = (c, d) => { const m = /^#([0-9a-f]{6})$/i.exec(c || ""), n = parseInt(m ? m[1] : d, 16); return [n >> 16, n >> 8 & 255, n & 255]; }, str = (a) => "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ink = (c) => (lum(c) < .34 ? "#ffffff" : "#14100a"), cols = (m) => [hx((m.col || [])[0], "1f8f45"), hx((m.col || [])[1], "f4f6fa")];
const css = (m) => { const [a, b] = cols(m); return `--a:${str(a)};--d:${str(a.map((v) => v * .42))};--i:${ink(a)};--b:${str(b)};--bi:${ink(b)}`; };
const day = (d) => { const t = new Date(/T/.test(d) ? d : d + "T17:00:00Z"); return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }); };
const fit = (t, a) => a.find(([n]) => String(t).length <= n)[1], nm = (t) => `<div class="sk-nm" style="font-size:${fit(t, [[11, 28], [15, 23], [18, 20], [23, 17], [99, 15]])}px">${esc(t)}</div>`;
export const POS = ["Goalkeeper", "Defender", "Defender", "Defender", "Defender", "Midfielder", "Midfielder", "Midfielder", "Midfielder", "Forward", "Forward"];   // only used when the robot hasn't read the club's own shape
// a man's own number: mid, or the end of the card's id (S1-<club>-<man>, S1-<club>-hat-<match>-<man>)
const manNo = (m) => +m.mid || +(/(\d+)$/.exec(m.id || "") || [])[1] || +m.c || 0;
// one man: p = pose; o: up = off the ground, turn = degrees, ball = [across, up] from his feet, in his own dots (5 on the card each), glove = a keeper's white gloves
const man = (m, p, o = {}) => `<canvas class="sk-fig" width="320" height="280" style="height:280px;left:${o.left || 50}%;bottom:${16 + (o.up || 0) * 5}px;image-rendering:pixelated;transform:translateX(-50%) rotate(${o.turn || 0}deg)" data-p="${p}" data-t="${manNo(m) % 4}" data-g="${o.glove ? 1 : ""}" data-b="${o.ball || ""}" data-c="${esc(cols(m).map(str).join())}" aria-hidden="true"></canvas>`;
const zh = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const KEEP = [[4, { up: 13, turn: -12, glove: 1, ball: [20, 6], left: 46 }], [12, { glove: 1, ball: [0, 38] }]], RUN = [16, 17, 19, 20, 23].map((p) => [p, { ball: [17, 0] }]);
const shell = (m, cls, top, pic, low) => `<div class="cc sk sk-${cls}${m.par ? " par-" + m.par : ""}" style="${css(m)}"><div class="sk-in"><div class="sk-pic" style="background-image:url('${at(`img/soccer/${m.sky || "night"}.webp`)}')">${pic}</div><div class="sk-top">${top}</div>
  <div class="sk-low">${low}<div class="sk-ft">SmallBall.club Collector Cards · ⚽ Season ${esc(m.sn)}${m.mint ? " · #" + String(m.mint).padStart(4, "0") : ""}</div></div><div class="cc-shine"></div></div></div>`;
const crest = (m, x = "") => `<b class="sk-crest${x}"><span style="font-size:${fit(m.cl || "FC", [[2, 42], [3, 33], [9, 24]])}px">${esc(m.cl || "FC")}</span></b>`, score = (m) => (m.gm ? `${+m.gm[2]}–${+m.gm[3]}` : ""), who = (m) => `<div class="sk-ln">${esc(m.cn)}</div>`;
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const stats = (m) => { const t = m.t || {}, L = m.place === 0 ? [["Played", t.p], ["Saves", t.sv], ["Clean", t.cs]] : m.place < 5 ? [["Played", t.p], ["Balls won", t.st], ["Passes", t.ps]] : m.place < 9 && !t.g ? [["Assists", t.a], ["Passes", t.ps], ["Balls won", t.st]] : [["Goals", t.g], ["Assists", t.a], ["Shots", t.sh]]; return `<div class="sk-st">${L.map(([k, v]) => `<div><b>${+v || 0}</b>${+v === 1 ? k.replace(/^(Goal|Assist|Shot|Save)s$/, "$1") : k}</div>`).join("")}</div>`; };
const ct = (v, w, s = "s") => `${+v || 0} ${w}${+v === 1 ? "" : s}`;
const FT = { win: ["🥇 First win", 5], goal: ["⚽ First goal", 0], hat: ["🎩 Hat trick", 7], clean: ["🧤 Clean sheet", 12, { glove: 1 }] };
const DOT = [[50, 91], [14, 70], [38, 74], [62, 74], [86, 70], [14, 46], [38, 50], [62, 50], [86, 46], [34, 22], [66, 22]];
const FRONT = {
  day1: (m) => shell(m, "day1", "⚽ Founding club", `<i class="sk-rays"></i>${crest(m, " big")}<span class="sk-nth">${m.nth ? "No. " + +m.nth : "Season " + esc(m.sn)}</span>`, `${nm(m.cn)}<div class="sk-yr">${m.nth ? nth(+m.nth) + " club to play" : "Here from the first season"}</div><div class="sk-ln">${esc(day(m.since || m.at))} · Club #${esc(m.c)}</div>`),
  xi: (m) => shell(m, "xi", "📋 First Eleven", `<div class="sk-pitch">${(m.men || []).slice(0, 11).map((n, i) => `<span style="left:${DOT[i][0]}%;top:${DOT[i][1]}%"><i>${i + 1}</i>${esc(String(n).split(" ").pop())}</span>`).join("")}</div>`, `${nm(m.cn)}<div class="sk-yr">Opening match ${score(m)}</div><div class="sk-ln">vs ${esc(m.gm[4])} · ${esc(day(m.gm[1]))}</div>`),
  man: (m) => shell(m, m.d ? "man sk-md" : "man", m.d ? "📅 Matchday · " + esc(day(m.gm[1]).replace(/,.*/, "")) : "⚽ Season " + esc(m.sn), `${crest(m, " sm")}<span class="sk-no">${m.place + 1}</span>${man(m, ...(m.place === 0 ? KEEP : RUN)[zh(m.id) % (m.place === 0 ? 2 : 5)])}`, `${nm(m.n)}<div class="sk-ln">${m.place === 0 ? "Goalkeeper · " : ""}${esc(m.cn)}</div>${stats(m)}${m.d ? `<div class="sk-ln sm">${score(m)} vs ${esc(m.gm[4])}</div>` : ""}`),
  first: (m) => shell(m, "first", FT[m.f][0], `<i class="sk-rays"></i>${crest(m, " sm")}${man(m, FT[m.f][1], FT[m.f][2])}<span class="sk-sc">${score(m)}</span>`, `${nm(m.n || m.cn)}<div class="sk-yr">${{ win: "The first win", goal: m.by ? "Scored at " + esc(m.by) : "The club's first", hat: +m.g + " goals in one match", clean: "Nobody got one past him" }[m.f]}</div><div class="sk-ln">${m.f !== "win" ? esc(m.cn) + "<br>" : ""}vs ${esc(m.gm[4])}${m.f !== "win" ? "" : " · " + esc(day(m.gm[1]))}</div>`),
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
// the men: dressed with the same sums as the kit's goal celebrations (suit() in soccer-goals.js): grays take the shirt color, blues the shorts color, and four skin tones, an even mix by the man's number
const hsv = (r, g, b) => { const n = Math.max(r, g, b), l = n - Math.min(r, g, b); let h = 0; if (l) { h = r === n ? (g - b) / l : g === n ? 2 + (b - r) / l : 4 + (r - g) / l; h /= 6; if (h < 0) h += 1; } return [h, n ? l / n : 0, n / 255]; };
const rgb = (h, s, v) => [5, 3, 1].map((q) => { const k = (q + (h % 1) * 6) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); });
const BALL = [" www ", "wwkww", "wkwkw", "wwwww", " wkw "];
let SHEET; const sheet = () => SHEET || (SHEET = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = at("img/soccer/men.png"); }));
export async function paintMen(root) {
  const L = [...root.querySelectorAll("canvas.sk-fig:not([data-ok])")]; if (!L.length) return; const im = await sheet();
  for (const c of L) {
    const p = +c.dataset.p, [A, B] = c.dataset.c.split(",").map((v) => hsv(...hx(v, "ffffff"))), f = [.52, .72, 1, 1.18][+c.dataset.t || 0], t = document.createElement("canvas"); t.width = W; t.height = H; const x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(im, (p % 8) * W, (p >> 3) * H, W, H, 0, 0, W, H);
    A[2] = Math.max(A[2], .2); B[2] = Math.max(B[2], .2); const d = x.getImageData(0, 0, W, H), q = d.data, skin = [];   // black kits stay readable at night
    for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; const [h, s, v] = hsv(q[i], q[i + 1], q[i + 2]); let o = null;
      if (s < .07 || (h > .34 && s < .2)) o = rgb(A[0], A[1] * (1 - .25 * Math.max(0, v - .75)), Math.min(1, A[2] * (.25 + .85 * v)));
      else if (h > .58 && h < .7) o = rgb(B[0], B[1], Math.min(1, B[2] * Math.min(1, .35 + v * .95)));
      else if (s > .12 && h < .14) { if (v > .35) skin.push(i); if (f !== 1) o = rgb(h, Math.min(1, s * (f < 1 ? 1.12 : .9)), Math.min(1, v * f)); }
      if (o) q.set(o, i); }
    if (c.dataset.g) { const P = skin.map((i) => [i, i / 4 % W, i / 4 / W | 0]), top = Math.min(...P.map((v) => v[2])), far = Math.max(...P.map((v) => v[1])); for (const [i, X, Y] of P) if (p === 4 ? X > far - 7 && X > 42 : Y < top + 4 && Math.abs(X - W / 2) > 5) for (const k of [0, 4, -4 * W]) if (i + k >= 0 && (k === 0 || !q[i + k + 3])) q.set([246, 246, 240, 255], i + k); }
    x.putImageData(d, 0, 0);
    if (c.dataset.b) { const [bx, by] = c.dataset.b.split(",").map(Number); BALL.forEach((r, j) => [...r].forEach((v, i) => { if (v !== " ") { x.fillStyle = v === "w" ? "#f8f8f4" : "#1b1d24"; x.fillRect(W / 2 + bx + i - 2, H - 5 - by + j, 1, 1); } })); }
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, c.width, c.height); c.dataset.ok = 1;
  }
}

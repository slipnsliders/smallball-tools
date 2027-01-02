// 🎭 Drama page (#/drama) and ⚔️ Rivalries (#/rivals) on SmallBall Real Stats (Benton, Jan 2, 2027: "Drama page explained. All time
// benchmark games for each scale of drama. Most recent dramas. Votes on all time best. Then expand that to rivalries of SmallBall",
// "Each user league could have a rivalry and best game sections"). Reads drama.json and rivals.json (scripts/drama-rivals.mjs, Player
// leaders robot) and, for one pair of clubs, all/clubs/. Votes: the bot's /drama/vote. app.mjs calls dramaPage(R) and rivalsPage(R, parts)
// and lends its helpers in R. Routes: #/rivals · #/rivals/owners · #/rivals/<league> · #/rivals/<league>/<pair> · #/rivals/<club>[/<club>].
// Change this file or stats.mjs = raise the ?v= in app.mjs and index.html together.
import { DRAMA_LEVELS, DRAMA_POINTS, dramaLevel, GLOSS } from "./stats.mjs?v=20270102";

const VOTE_API = "https://smallball-bot.bamafan425.workers.dev/drama/vote";
const day = (at) => new Date(at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });
const long = (at) => new Date(at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric" });
const pl = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const play = (id) => `https://play.smallball.com/games/${id}`;
const gone = (R, t) => { R.view.innerHTML = `<div class="card"><h2>${t}</h2><p class="sub">These numbers didn't load. The robot adds them every half hour, so try again in a few minutes.</p></div>`; };
const ownerTag = (R, t) => { const o = (R.tagsOwn()[t] || {}).o; return `<span class="who">${o ? R.esc(o) + " · " : ""}#${t}</span>`; };
const clubBit = (R, t, names) => `<a href="#/c/${t}">${R.esc(names[t] || "Club")}</a> ${ownerTag(R, t)}`;

// one game as a list line: its score, both clubs, what happened
function gameLine(R, z, names, act, on) {
  const aw = z.a[1] > z.h[1], W = aw ? z.a : z.h, L = aw ? z.h : z.a, as = z.as || ["", ""], tag = (i) => (as[i] ? ` <span class="who">for ${R.esc(as[i])}</span>` : ""), lv = dramaLevel(z.sc);
  return `<li data-g="${z.id}"${on ? ' class="on"' : ""}><span class="n" title="${R.esc(lv[2])}">${z.sc}<small>${lv[1]}</small></span><div class="g"><b>${clubBit(R, W[0], names)}${tag(aw ? 0 : 1)} ${W[1]}, ${clubBit(R, L[0], names)}${tag(aw ? 1 : 0)} ${L[1]}</b><div class="sub">${day(z.at)}${z.stage ? " · " + R.esc(z.stage) : ""}${z.tags.length ? " · " + z.tags.map(R.esc).join(" · ") : ""}</div></div><div class="act">${act || ""}<a class="sharebtn" href="#/g/${z.id}">Box score</a><a class="sharebtn one-watch" href="${play(z.id)}">▶ Watch</a></div></li>`;
}
function lineScore(R, z, names) {
  const n = Math.max(z.a[3].length, z.h[3].length, 9), row = (s, w) => `<tr${w ? ' class="w"' : ""}><td class="l">${clubBit(R, s[0], names)}</td>${Array.from({ length: n }, (_, i) => `<td>${s[3][i] ?? ""}</td>`).join("")}<td class="${w ? "hi" : ""}">${s[1]}</td></tr>`;
  return `<div class="scroll"><table class="dbox" data-sortable="off"><thead><tr><th class="l">${day(z.at)}${z.stage ? " · " + R.esc(z.stage) : ""}</th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join("")}<th>R</th></tr></thead><tbody>${row(z.a, z.a[1] > z.h[1])}${row(z.h, z.h[1] > z.a[1])}</tbody></table></div>`;
}
const parts = (R, z) => `<ul class="dpts">${z.parts.map(([w, n]) => `<li>${R.esc(w)} <b>+${n}</b></li>`).join("")}<li><b>= ${z.sc}</b></li></ul>`;

// ---------- 🎭 Drama ----------
const LV_SAY = { 20: "The ones people still bring up. Everything goes wrong, then right, then wrong again.", 15: "A Classic. Worth watching back even if you know who won.", 10: "A real fight that somebody had to take.", 5: "A good, honest ballgame with a moment that mattered.", 0: "The quiet ones. Most games land here, everybody's included, so nobody's gets named." };
let votes = null, mineG = "", newN = 10, voteN = 10;
const vid = () => { try { let v = localStorage.getItem("rs-vote-id"); if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join(""); localStorage.setItem("rs-vote-id", v); } return v; } catch (_) { return ""; } };
export async function dramaPage(R) {
  const D = await R.J("drama.json"); if (!D || !D.bench) return gone(R, "🎭 Drama");
  try { mineG = localStorage.getItem("rs-vote-g") || ""; } catch (_) {}
  const { esc, n0, pct } = R, N = D.n || {}, top = D.top;
  const lv = DRAMA_LEVELS.map(([lo, ic, nm], i) => {
    const b = D.bench.find((x) => x.lv === lo), hi = i ? DRAMA_LEVELS[i - 1][0] - 1 : 0;
    return `<article class="dlc dl${lo}"><div><h3>${ic} ${nm}<small>${i ? lo + " to " + hi : lo + " and up"}</small></h3><p class="sub">${n0(D.levels[lo])} games, ${pct(D.levels[lo] / (D.games || 1))}</p></div><div class="g"><p style="margin:0">${LV_SAY[lo]}</p>${b ? `<p style="margin:10px 0 4px"><b>What a ${b.sc} looks like</b> · <a href="#/g/${b.id}">box score</a> · <a href="${play(b.id)}">▶ watch</a></p>${lineScore(R, b, N)}${parts(R, b)}` : ""}</div></article>`;
  }).join("");
  R.view.innerHTML = `<div class="dv"><section class="hero"><div><h1>🎭 Drama</h1><p class="sub">One number for how wild a game was. Nearly all of it comes from the line score: how the lead moved and how it ended. Two top clubs or a big stage add a little. ${n0(D.games)} games scored since ${long(D.since)}, exhibitions left out.</p>
  <div class="seg clk" role="group" aria-label="Jump to">${[["lv", "The five levels"], ["pts", "How it adds up"], ["new", "Newest dramas"], ["vote", "🗳 Vote: best ever"]].map(([k, l]) => `<button type="button" data-j="${k}">${l}</button>`).join("")}</div></div></section>
  <section class="card" id="d-lv"><h2>The five levels</h2><p class="sub">Each level with one game that shows it. Benchmarks are picked by hand and stay put.</p><div class="dlv">${lv}</div></section>
  ${top ? `<section class="card"><h2>👑 The highest score so far: ${top.sc}</h2>${lineScore(R, top, N)}${parts(R, top)}<p class="sub"><a href="#/g/${top.id}">Box score</a> · <a href="${play(top.id)}">▶ Watch it</a></p></section>` : ""}
  <section class="card" id="d-pts"><h2>How it adds up</h2><p class="sub">A game collects points for everything on this list that happened in it.</p><div class="scroll"><table class="rvl" data-sortable="off" data-heat="0"><thead><tr><th class="l">What happened</th><th class="l">How it counts</th><th>Points</th></tr></thead><tbody>${DRAMA_POINTS.map(([a, b, c]) => `<tr><td class="l"><b>${esc(a)}</b></td><td class="l">${esc(b)}</td><td class="nb">${esc(c)}</td></tr>`).join("")}</tbody></table></div></section>
  <section class="card" id="d-new"><h2>Newest dramas</h2><p class="sub">The latest games that scored 10 or more, newest first. <a href="#/classics">Each season's full list →</a></p><ol class="dgl" id="dnew"></ol></section>
  <section class="card" id="d-vote"><h2>🗳 The best SmallBall game of all time</h2><p class="sub" id="dvsay">Pick one. You can move your vote whenever you like. Every game here scored 20 or more.</p><ol class="dgl" id="dvl"></ol><p class="sub" id="dvmsg" role="status"></p></section></div>`;
  const $ = (s) => R.view.querySelector(s), more = (left) => (left > 0 ? `<li style="display:block;border:0"><button type="button" class="sharebtn" data-more>Show more (${left} left)</button></li>` : "");
  const drawNew = () => { const el = $("#dnew"); el.innerHTML = D.recent.slice(0, newN).map((z) => gameLine(R, z, N)).join("") + more(D.recent.length - newN); const b = el.querySelector("[data-more]"); if (b) b.addEventListener("click", () => { newN += 15; drawNew(); }); };
  const drawVote = () => {
    const el = $("#dvl"); if (!el) return; const T = (votes && votes.t) || {}, L = D.vote.slice().sort((x, y) => (T[y.id] || 0) - (T[x.id] || 0) || y.sc - x.sc || x.id - y.id), cut = L.slice(0, voteN), me = L.find((z) => String(z.id) === mineG);
    if (me && !cut.includes(me)) cut.push(me);
    el.innerHTML = cut.map((z) => { const on = String(z.id) === mineG, v = T[z.id] || 0; return gameLine(R, z, N, `<b>${votes ? pl(v, "vote") : ""}</b><button type="button" class="sharebtn${on ? " one-main" : ""}" data-v="${z.id}" aria-pressed="${on}">${on ? "✓ Your vote" : "Vote"}</button>`, on); }).join("") + more(L.length - voteN);
    const n = votes ? D.vote.reduce((s, z) => s + (T[z.id] || 0), 0) : 0;
    $("#dvsay").textContent = `Pick one. You can move your vote whenever you like. Every game here scored 20 or more.${votes ? " " + (n ? pl(n, "vote") + " so far." : "No votes yet: yours would be the first.") : ""}`;
    el.querySelectorAll("[data-v]").forEach((b) => b.addEventListener("click", () => cast(b.dataset.v === mineG ? "" : b.dataset.v, el)));
    const m = el.querySelector("[data-more]"); if (m) m.addEventListener("click", () => { voteN += 20; drawVote(); });
  };
  const cast = async (g, el) => {
    const id = vid(), msg = $("#dvmsg"); if (!id) { msg.textContent = "Your browser is blocking storage for this site, so a vote can't be kept."; return; }
    el.querySelectorAll("[data-v]").forEach((b) => { b.disabled = true; }); msg.textContent = "Saving your vote…";
    const r = await fetch(VOTE_API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, g }) }).then((x) => x.json()).catch(() => null);
    if (!r || !r.ok) { msg.textContent = (r && r.error) || "The vote didn't go through. Try again in a minute."; el.querySelectorAll("[data-v]").forEach((b) => { b.disabled = false; }); return; }
    mineG = g; votes = { n: r.n, t: r.t || {} }; try { localStorage.setItem("rs-vote-g", g); } catch (_) {}
    msg.textContent = g ? "Vote saved." : "Vote taken back."; drawVote();
    const b = el.querySelector(`[data-v="${g}"]`); if (b) b.focus();
  };
  drawNew(); drawVote();
  R.view.querySelectorAll("[data-j]").forEach((b) => b.addEventListener("click", () => $("#d-" + b.dataset.j).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })));
  fetch(VOTE_API).then((r) => (r.ok ? r.json() : null)).then((v) => { if (v && v.t) { votes = v; drawVote(); } }).catch(() => {});
}

// ---------- ⚔️ Rivalries ----------
const K = ["a", "b", "n", "aw", "bw", "ar", "br", "close", "hot", "hill", "titles", "last", "best", "run", "long", "first", "key"];
const obj = (r) => Object.fromEntries(K.map((k, i) => [k, r[i]]));
let order = "n", every = false;
const even = (x) => Math.min(x.aw, x.bw) * 4 >= x.n;   // a real rivalry: each side has won at least 1 game in 4
const ORD = { n: ["Most games", (x, y) => y.n - x.n || y.hot - x.hot], even: ["Closest record", (x, y) => Math.abs(x.aw - x.bw) / x.n - Math.abs(y.aw - y.bw) / y.n || y.n - x.n], hot: ["Most high drama", (x, y) => y.hot - x.hot || y.n - x.n] };
const lead = (x, A, B) => (x.aw === x.bw ? `Tied ${x.aw}–${x.bw}` : `${x.aw > x.bw ? A : B} leads ${Math.max(x.aw, x.bw)}–${Math.min(x.aw, x.bw)}`);

function tabs(R, L, cur) {
  const T = [["", "Clubs"], ["owners", "Owners"]].concat(L.map((l) => [l.id, l.icon + " " + l.name]));
  return `<div class="seg clk" role="group" aria-label="Whose rivalries">${T.map(([k, l]) => `<button type="button" data-t="${k}" aria-pressed="${k === cur}">${R.esc(l)}</button>`).join("")}</div>`;
}
const wire = (R) => R.view.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { location.hash = "#/rivals" + (b.dataset.t ? "/" + b.dataset.t : ""); }));

// the four all-time records of a list
function recordCards(R, L, nm, href, sn = nm) {
  if (!L.length) return ""; const by = (f, ok = () => true) => L.filter(ok).sort(f)[0], out = [];
  const put = (t, x, v, s) => { if (x) out.push(`<div class="card"><h3>${t}</h3><p style="margin:8px 0 2px;font-size:20px"><b>${v}</b></p><p style="margin:0">${nm(x.a)} and ${nm(x.b)}</p><p class="sub">${s}${href ? ` · <a href="${href(x)}">every game</a>` : ""}</p></div>`); };
  const m = by(ORD.n[1]); put("Most meetings", m, pl(m.n, "game"), lead(m, sn(m.a), sn(m.b)));
  const big = L.some((x) => x.n >= 10) ? 10 : 1, e = by(ORD.even[1], (x) => x.n >= big); if (e) put("Most even", e, `${e.aw}–${e.bw}`, `${pl(e.close, "game")} decided by a run or two`);
  const h = by(ORD.hot[1], (x) => x.hot); if (h) put("Most high drama", h, pl(h.hot, "high drama game"), `out of ${h.n}`);
  const s = by((x, y) => y.long[1] - x.long[1] || y.n - x.n); put("Longest win streak", s, `${s.long[1]} in a row`, `by ${sn(s.long[0] ? s.b : s.a)}`);
  return `<section class="grid rvr">${out.join("")}</section>`;
}
function table(R, L, nm, o) {
  const has = (k) => L.some((x) => x[k]), S = o.series;
  return `<div class="scroll"><table class="rvl" data-heat="0"><thead><tr><th>#</th><th class="l">Rivals</th><th>Games</th><th class="l">All-time record</th>${S ? "<th>Series</th>" : ""}${R.th("Close")}${R.th("High drama")}${has("titles") ? "<th>Title shots</th>" : ""}<th class="l">Last met</th><th class="l">Wildest game</th></tr></thead><tbody>${L.map((x, i) => `<tr><td>${i + 1}</td><td class="l"><b>${nm(x.a)}</b> <span class="who">vs</span> <b>${nm(x.b)}</b>${o.href ? `<br><a href="${o.href(x)}">Every game →</a>` : ""}</td><td>${x.n}</td><td class="l">${lead(x, (o.sn || nm)(x.a), (o.sn || nm)(x.b))}</td>${S ? `<td class="nb">${(S[x.key] || [0, 0]).join("–")}</td>` : ""}<td>${x.close}</td><td>${x.hot}</td>${has("titles") ? `<td>${x.titles}</td>` : ""}<td class="l nb">${day(x.last[1])}</td><td class="l nb">${x.best && x.best[1] >= 5 ? `<a href="#/g/${x.best[0]}">Drama ${x.best[1]}</a>` : "–"}</td></tr>`).join("")}</tbody></table></div>`;
}
const finder = (R, label) => `<div class="card vsp rv-find"><label for="rvq">${label}</label><input id="rvq" type="search" autocomplete="off" placeholder="Club name or number"><div class="vsug"></div></div>`;
function wireFind(R, names, to) {
  const q = R.view.querySelector("#rvq"), s = q.nextElementSibling, own = R.tagsOwn(), L = Object.entries(names);
  q.addEventListener("input", () => { const v = q.value.trim().toLowerCase(), id = v.replace(/^#/, ""); const hit = v.length < 2 && !/^\d+$/.test(id) ? [] : L.filter(([t, c]) => t === id || String(c[0]).toLowerCase().includes(v) || String((own[t] || {}).o || "").toLowerCase() === v).slice(0, 8);
    s.innerHTML = hit.map(([t, c]) => `<a href="${to(t)}"><span>${R.esc(c[0])}</span><small>${R.esc((own[t] || {}).o || "")} · #${t}</small></a>`).join("") || (v.length < 2 ? "" : '<p class="sub">No club by that name here.</p>'); });
}

export async function rivalsPage(R, p) {
  const V = await R.J("rivals.json"); if (!V || !V.leagues) return gone(R, "⚔️ Rivalries");
  const k = p[0] || "", lg = V.leagues.find((l) => l.id === k);
  if (/^\d+$/.test(k)) return /^\d+$/.test(p[1] || "") ? clubPair(R, V, +k, +p[1]) : oneClub(R, V, +k);
  if (lg) return p[1] ? leaguePair(R, V, lg, p[1]) : leaguePage(R, V, lg);
  const ow = k === "owners", all = (ow ? V.owners : V.clubs).map(obj), L = all.filter((x) => every || even(x)).sort(ORD[order][1]);
  const nm = ow ? (x) => R.esc(x) : (t) => clubBit(R, t, V.n), sn = ow ? nm : (t) => R.esc(V.n[t] || "#" + t), href = ow ? null : (x) => `#/rivals/${x.a}/${x.b}`, seg = (a, l, on) => `<button type="button" ${a} aria-pressed="${on}">${l}</button>`;
  R.view.innerHTML = `<div class="dv"><section class="hero"><div><h1>⚔️ Rivalries</h1><p class="sub">${ow ? "Owners who keep running into each other, with all their clubs added together." : "The clubs that keep running into each other."} Every game since ${long(V.since)} counts, except exhibitions and games between two clubs of the same owner. ${ow ? V.min.owners : V.min.clubs}+ meetings to be listed.</p>${tabs(R, V.leagues, ow ? "owners" : "")}</div></section>
  ${ow ? "" : finder(R, "Find a club's rivals")}
  <h2>All-time records</h2>${recordCards(R, all.filter(even), nm, href, sn)}
  <section class="card"><h2>${ow ? "Owner against owner" : "Club against club"}</h2><p class="sub">${every ? "Every pair that has met enough times, one-sided ones too." : "Only the ones that go both ways: each side has won at least 1 game in 4."}</p>
  <div class="seg clk" role="group" aria-label="Which pairs">${seg('data-e=""', "Real rivalries", !every)}${seg('data-e="1"', "Every pair", every)}</div> <div class="seg clk" role="group" aria-label="Order">${Object.entries(ORD).map(([o, [l]]) => seg(`data-o="${o}"`, l, o === order)).join("")}</div>
  ${table(R, L.slice(0, 50), nm, { href, sn })}${L.length > 50 ? `<p class="sub">Top 50 of ${L.length}.</p>` : ""}</section></div>`;
  wire(R); if (!ow) wireFind(R, await R.names(), (t) => "#/rivals/" + t);
  const again = () => rivalsPage(R, p).then(R.again);
  R.view.querySelectorAll("[data-e]").forEach((b) => b.addEventListener("click", () => { every = !!b.dataset.e; again(); }));
  R.view.querySelectorAll("[data-o]").forEach((b) => b.addEventListener("click", () => { order = b.dataset.o; again(); }));
}

// one user league: its rivalries and its best games
function leaguePage(R, V, l) {
  const L = l.rows.map(obj).sort(ORD[order][1]), nm = (x) => R.esc(x), href = (x) => `#/rivals/${l.id}/${x.key}`, what = { owners: "owners", cities: "cities", schools: "schools" }[l.sides];
  const line = l.credit ? ` The league keeps the official record: <a href="${R.esc(l.credit[1])}">${R.esc(l.credit[0])}</a>. This head-to-head count is ours.` : "";
  R.view.innerHTML = `<div class="dv"><section class="hero"><div><h1>${l.icon} ${R.esc(l.name)} rivalries</h1><p class="sub">${l.n ? `${R.n0(l.n)} games since ${long(l.since)}. ${l.min > 1 ? `The ${what} that have met ${l.min} times or more.` : `Every pair of ${what} that has met.`}` : "No games played yet. Rivalries and best games fill in by themselves once they are."} <a href="../${R.esc(l.web)}">League page →</a>${line}</p>${tabs(R, V.leagues, l.id)}</div></section>
  ${l.next && l.next.length ? `<section class="card"><h2>Rivalry games coming up</h2><div class="scroll"><table class="rvl" data-sortable="off" data-heat="0"><thead><tr><th class="l">Opens</th><th class="l">Matchup</th><th class="l">Part of</th></tr></thead><tbody>${l.next.map(([o, a, b, n]) => `<tr><td class="l nb">${day(o)}</td><td class="l"><b>${nm(a)}</b> vs <b>${nm(b)}</b></td><td class="l">${nm(n)}</td></tr>`).join("")}</tbody></table></div></section>` : ""}
  ${L.length ? `<h2>All-time records</h2>${recordCards(R, L, nm, href)}<section class="card"><h2>Who meets the most</h2><div class="seg clk" role="group" aria-label="Order">${Object.entries(ORD).map(([o, [t]]) => `<button type="button" data-o="${o}" aria-pressed="${o === order}">${t}</button>`).join("")}</div>${table(R, L.slice(0, 50), nm, { href, series: l.series })}</section>` : ""}
  ${l.best.length ? `<section class="card"><h2>🎞 Best games of all time</h2><p class="sub">By <a href="#/drama">Drama score</a>${l.since < V.since ? `, from ${long(V.since)} on: older games have no line score here` : ""}.</p><ol class="dgl">${l.best.map((z) => gameLine(R, z, V.n)).join("")}</ol></section>` : ""}</div>`;
  wire(R); R.view.querySelectorAll("[data-o]").forEach((b) => b.addEventListener("click", () => { order = b.dataset.o; leaguePage(R, V, l); R.again(); }));
}

// two sides, every game between them. G = newest first: [game, date, 0/1 who won, a's runs, b's runs, kind, drama]
function pairPage(R, o) {
  const { x, A, B, G } = o, t = x.n || 1, by = (f) => G.slice().sort(f)[0], close = G.filter((g) => Math.abs(g[3] - g[4]) <= 2).length, big = (s) => by((p, q) => (q[2] === s) - (p[2] === s) || Math.abs(q[3] - q[4]) - Math.abs(p[3] - p[4]));
  const rec = [["🎯", "Close games", x.close ?? close], ["🔥", "Streak now", `${x.run[1]} by ${x.run[0] ? B : A}`], ["🏆", "Longest streak", `${x.long[1]} by ${x.long[0] ? B : A}`]].concat(x.titles ? [["👑", "Title shots", x.titles]] : []);
  const bw = [0, 1].map(big).filter((g, i) => g && g[2] === i), dr = G.some((g) => g[6] >= 5);
  R.view.innerHTML = `<div class="dv"><section class="card"><p class="sub"><a href="${o.back}">⚔️ ${o.backSay}</a></p><div class="rvh"><div><h2>${o.hA}</h2><div class="s">${x.aw}</div></div><div class="v">vs</div><div><h2>${o.hB}</h2><div class="s">${x.bw}</div></div></div><div class="rvb" role="img" aria-label="${x.aw} wins to ${x.bw}"><i style="width:${(100 * x.aw / t).toFixed(1)}%"></i></div>
  <p style="text-align:center;margin:12px 0 0">${pl(x.n, "game")} since ${day(x.first)}. Runs: ${R.n0(x.ar)} to ${R.n0(x.br)}.${x.best && x.best[1] >= 5 ? ` <a href="#/g/${x.best[0]}">Their wildest game scored ${x.best[1]} for drama</a>.` : ""}</p></section>
  <section class="recs rvs">${rec.map(([i, l, v]) => `<div class="rec"><span>${i} ${l}</span><b style="white-space:normal;text-align:right">${v}</b></div>`).join("")}${bw.map((g) => { const sc = `${Math.max(g[3], g[4])}–${Math.min(g[3], g[4])}`; return `<div class="rec"><span>💥 Biggest win, ${g[2] ? B : A}</span><b>${o.old && g[1] < o.old ? sc : `<a href="#/g/${g[0]}">${sc}</a>`}</b></div>`; }).join("")}</section>
  <section class="card"><h2>Every game</h2><p class="sub">Tap a score for the box score.</p>${G.length < x.n ? `<p class="sub">The newest ${G.length} of ${x.n}.</p>` : ""}<div class="scroll"><table class="rvl" data-heat="0"><thead><tr><th class="l">Day</th><th class="l">Winner</th><th class="l">Score</th>${G.some((g) => g[5]) ? '<th class="l">Kind</th>' : ""}${dr ? R.th("Drama") : ""}<th class="l">Game</th></tr></thead><tbody>${G.map((g) => `<tr><td class="l nb">${day(g[1])}</td><td class="l"><b>${g[2] ? B : A}</b></td><td class="l nb">${o.old && g[1] < o.old ? `${Math.max(g[3], g[4])}–${Math.min(g[3], g[4])}` : `<a href="#/g/${g[0]}">${Math.max(g[3], g[4])}–${Math.min(g[3], g[4])}</a>`}</td>${G.some((y) => y[5]) ? `<td class="l">${R.esc(g[5])}</td>` : ""}${dr ? `<td>${g[6] >= 5 ? g[6] : "–"}</td>` : ""}<td class="l nb"><a href="${play(g[0])}">▶ watch</a></td></tr>`).join("")}</tbody></table></div></section></div>`;
}
function leaguePair(R, V, l, key) {
  const r = l.rows.map(obj).find((x) => x.key === key), G = (l.games || {})[key]; if (!r || !G) { location.replace("#/rivals/" + l.id); return; }
  const A = R.esc(r.a), B = R.esc(r.b); pairPage(R, { x: r, A, B, hA: A, hB: B, G, back: "#/rivals/" + l.id, backSay: R.esc(l.name) + " rivalries", old: V.since });
}
// a club's own games from all/clubs/: [game, day, opponent, home, runs, their runs, flags (8 = exhibition), park, stars]
async function gamesOf(R, t) { const f = await R.J("all/clubs/" + (t % 32) + ".json"), c = f && f.c[t]; return c ? { c, days: f.days || [], g: c.g.filter((x) => !(x[6] & 8) && x[4] !== x[5]) } : null; }
async function clubPair(R, V, a, b) {
  const [f, N] = await Promise.all([gamesOf(R, a), R.names()]), g = f ? f.g.filter((x) => x[2] === b) : [], nn = (t) => (N[t] && N[t][0]) || V.n[t] || "Club #" + t;
  const A = R.esc(nn(a)), B = R.esc(nn(b)), head = (t) => `<a href="#/c/${t}">${R.esc(nn(t))}</a><br>${ownerTag(R, t)}`;
  if (!g.length) { R.view.innerHTML = `<div class="dv"><div class="card"><p class="sub"><a href="#/rivals">⚔️ Rivalries</a></p><h2>${A} and ${B} haven't met</h2><p class="sub">No games between them since ${long(V.since)}, exhibitions left out.</p></div></div>`; return; }
  const G = g.map((x) => [x[0], (f.days[x[1]] || "") + "T17:00:00Z", x[4] > x[5] ? 0 : 1, x[4], x[5], "", null]), x = { n: G.length, aw: 0, bw: 0, ar: 0, br: 0, run: [0, 0], long: [0, 0], first: G[0][1] };
  for (const r of G) { r[2] ? x.bw++ : x.aw++; x.ar += r[3]; x.br += r[4]; x.run = x.run[0] === r[2] && x.run[1] ? [r[2], x.run[1] + 1] : [r[2], 1]; if (x.run[1] > x.long[1]) x.long = x.run.slice(); }
  const known = V.clubs.map(obj).find((y) => (+y.a === a && +y.b === b) || (+y.a === b && +y.b === a)); if (known) { x.best = known.best; x.titles = known.titles; }
  pairPage(R, { x, A, B, hA: head(a), hB: head(b), G: G.reverse(), back: "#/rivals", backSay: "Rivalries" });
}
async function oneClub(R, V, t) {
  const [f, N] = await Promise.all([gamesOf(R, t), R.names()]), nn = (f && f.c.n) || (N[t] && N[t][0]) || "Club #" + t, by = new Map(); if (f) for (const x of f.g) { if (!by.has(x[2])) by.set(x[2], []); by.get(x[2]).push(x); }
  const nx = Object.fromEntries(Object.entries(N).map(([k, c]) => [k, c[0]])), L = [...by].sort((x, y) => y[1].length - x[1].length || y[1][y[1].length - 1][0] - x[1][x[1].length - 1][0]);
  R.view.innerHTML = `<div class="dv"><section class="hero"><div><p class="sub"><a href="#/rivals">⚔️ Rivalries</a> · ${ownerTag(R, t)}</p><h1>${R.esc(nn)}</h1><p class="sub">${L.length ? `Who it has met the most since ${long(V.since)}, exhibitions left out. ${pl(f.g.length, "game")} against ${pl(L.length, "club")}.` : "No games found for this club yet."} <a href="#/c/${t}">Club page →</a></p></div></section>${finder(R, "Look up another club")}
  ${L.length ? `<section class="card"><h2>Its opponents</h2><div class="scroll"><table class="rvl" data-heat="0"><thead><tr><th>#</th><th class="l">Opponent</th><th>Games</th><th>Won</th><th>Lost</th><th class="l">Last met</th><th class="l"></th></tr></thead><tbody>${L.slice(0, 30).map(([o, g], i) => { const w = g.filter((x) => x[4] > x[5]).length; return `<tr><td>${i + 1}</td><td class="l"><b>${clubBit(R, o, nx)}</b></td><td>${g.length}</td><td>${w}</td><td>${g.length - w}</td><td class="l nb">${day((f.days[g[g.length - 1][1]] || "")+ "T17:00:00Z")}</td><td class="l nb"><a href="#/rivals/${t}/${o}">Every game →</a></td></tr>`; }).join("")}</tbody></table></div>${L.length > 30 ? `<p class="sub">The 30 met most, of ${L.length}.</p>` : ""}</section>` : ""}</div>`;
  wireFind(R, N, (x) => "#/rivals/" + x);
}

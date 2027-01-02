// ⚽🏟 The soccer Leagues page (Benton, Jan 1 2027: baseball's new Leagues layout on soccer, in the green 2005 look).
// It takes the place of SmallBall's #/season page. That page is only hidden, never changed: if anything can't be read, it comes straight back.
// It shows only what soccer really has: one BigLeague with a league inside it for each star level. There is no ProLeague in soccer yet,
// so nothing goes up or drops, and the page says so. READ ONLY: the same five reads SmallBall's own pages make, and never a POST.
// Only with the kit's 2005 look (soccer-look.js). Off: the button at the bottom of the page, or sbx-features socleagues = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window) return;
  const root = document.documentElement; if (root.hasAttribute("data-sbx-slgon")) return; root.setAttribute("data-sbx-slgon", "");
  const OFF = "sbx-soc-leagues", ST = "sbx-slg:";
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const feat = () => { try { return (JSON.parse(get("sbx-features") || "{}") || {}).socleagues !== false && !((JSON.parse(get("sbx-sport") || "{}") || {}).off || []).includes("socleagues"); } catch (_) { return true; } };   // the switch in the kit's settings
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const n = (v) => (+v || 0).toLocaleString(), num = (v) => +v || 0;

  const CSS = `html[data-sbx-slg] #view { display: none !important; }
#sbx-slg { color: #111; font: 14px/1.4 Arial, Helvetica, sans-serif; padding-bottom: 30px; } #sbx-slg * { box-sizing: border-box; } #sbx-slg p { margin: 0 0 8px; }
#sbx-slg a { color: #990000; font-weight: bold; } #sbx-slg .slg-dr b { color: #fff; } #sbx-slg button { font-family: Arial, Helvetica, sans-serif; cursor: pointer; } #sbx-slg :is(a, button, input):focus-visible { outline: 3px solid #f5b301; outline-offset: 1px; }
#sbx-slg .slg-hd { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin: 18px 0 12px; padding: 14px 20px; border: 1px solid #cedece; border-left: 7px solid #a3101b; border-radius: 8px; background: linear-gradient(90deg, #fff 35%, #f3f7f3); }
#sbx-slg h1 { margin: 0; color: #a3101b; font: bold 27px/1.15 Arial, Helvetica, sans-serif; letter-spacing: 0; text-transform: none; } #sbx-slg .slg-hd > span { color: #1d7a35; font-weight: bold; white-space: nowrap; }
#sbx-slg .slg-qs { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 14px; } #sbx-slg .slg-q { display: inline-block; padding: 8px 13px; border: 1px solid #4b7c4c; border-radius: 4px; background: linear-gradient(#fff, #dbe6dc); color: #1a2266; font: bold 13px/16px Arial, Helvetica, sans-serif; text-decoration: none; }
#sbx-slg .slg-q:hover { background: #fef9c3; } #sbx-slg .slg-q:is(.slg-on, [aria-pressed="true"]) { background: linear-gradient(#62975d, #446041); color: #fff; } #sbx-slg .slg-q.slg-live { background: linear-gradient(#e2343e, #a3101b); color: #fff; } #sbx-slg .slg-q.slg-mine { background: #2b3990; color: #fff; }
#sbx-slg .slg-bx { margin: 0 0 14px; border: 1px solid #5d9a5f; border-radius: 6px 6px 0 0; background: #fff; overflow: hidden; } #sbx-slg .slg-bx > h2 { margin: 0; padding: 5px 10px; border: 0; background: linear-gradient(90deg, #446041, #62975d); color: #fff; font: bold 16px/20px Arial, Helvetica, sans-serif; letter-spacing: 0; text-transform: none; clip-path: none; max-width: none; width: auto; box-shadow: none; } #sbx-slg .slg-bx > h2::before, #sbx-slg .slg-bx > h2::after { display: none; }
#sbx-slg .slg-in { padding: 11px 14px; } #sbx-slg .slg-in > :last-child { margin-bottom: 0; } #sbx-slg .slg-mu { color: #555; font-size: 13px; }
#sbx-slg .slg-ck { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 22px; align-items: center; padding: 10px 14px; } #sbx-slg .slg-ck > b { color: #990000; font-size: 28px; line-height: 1.1; white-space: nowrap; } #sbx-slg .slg-ck > b small { display: block; color: #111; font: 13px Arial, sans-serif; } #sbx-slg .slg-dy { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 2px 12px; margin-bottom: 5px; } #sbx-slg .slg-ck i { display: flex; gap: 3px; } #sbx-slg .slg-ck u { flex: 1; height: 12px; border: 1px solid #5d9a5f; background: #fff; } #sbx-slg .slg-ck u.slg-on { background: #62975d; } #sbx-slg .slg-ck u.slg-now { background: #dc2626; }
#sbx-slg .slg-cf { display: flex; flex-wrap: wrap; border-top: 1px solid #cedece; } #sbx-slg .slg-cf div { flex: 1 1 130px; padding: 7px 10px; background: #f3f7f3; text-align: center; } #sbx-slg .slg-cf div + div { border-left: 1px solid #cedece; } #sbx-slg .slg-cf span { display: block; color: #1a2266; font-size: 13px; } #sbx-slg .slg-cf b { color: #990000; font-size: 17px; }
#sbx-slg .slg-drs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; } #sbx-slg .slg-dr { display: flex; flex-direction: column; justify-content: center; min-height: 76px; width: 100%; padding: 13px 15px; border: 0; border-radius: 10px 10px 0 0; background: #990000; color: #fff; font: 13px/1.4 Arial, Helvetica, sans-serif; text-align: left; text-decoration: none; } #sbx-slg .slg-dr b { display: block; font-size: 19px; } #sbx-slg a.slg-dr { color: #fff; font-weight: normal; } #sbx-slg .slg-dr.slg-pro { background: #2b3990; } #sbx-slg .slg-dr.slg-wor { background: #14632d; } #sbx-slg .slg-dr.slg-bok { background: #7d5aa9; } #sbx-slg .slg-dr:hover { box-shadow: 0 0 0 3px #f5b301; }
#sbx-slg .slg-lg { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 14px; align-items: start; }
#sbx-slg .slg-sc { overflow-x: auto; } #sbx-slg table { width: 100%; border-collapse: collapse; } #sbx-slg th { padding: 0; background: linear-gradient(#a30c0c, #c22a2a 50%, #e54b4b); color: #fff; font: bold 12px Arial, Helvetica, sans-serif; text-align: center; } #sbx-slg th button { width: 100%; min-height: 30px; padding: 6px 7px; border: 0; background: none; color: #fff; font: inherit; font-size: 12px; font-weight: bold; text-align: inherit; white-space: nowrap; } #sbx-slg th > span { display: block; padding: 7px; white-space: nowrap; } #sbx-slg th button:hover { text-decoration: underline; }
#sbx-slg td { padding: 6px 7px; border: 0; background: #fff; color: #111; text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; } #sbx-slg tbody tr:nth-child(even) td { background: #efefef; } #sbx-slg :is(th, td).slg-tl { text-align: left; } #sbx-slg td.slg-tl { min-width: 150px; white-space: normal; overflow-wrap: anywhere; } #sbx-slg td em { color: #555; font: normal 12px Arial, sans-serif; } #sbx-slg td .slg-pts { font-size: 15px; }
#sbx-slg tbody tr.slg-me td { background: #fef9c3; } #sbx-slg tbody tr.slg-top td { background: #ffe9a8; } #sbx-slg tbody tr.slg-top td:first-child, #sbx-slg .slg-kt { box-shadow: inset 5px 0 0 #b8860b; } #sbx-slg tbody tr.slg-me td:first-child, #sbx-slg .slg-km { box-shadow: inset 5px 0 0 #2b3990; } #sbx-slg tbody tr:hover td { background: #e6f5ea; } #sbx-slg .slg-key { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; margin: 0; padding: 9px 12px; border-top: 1px solid #cedece; font-size: 13px; } #sbx-slg .slg-kt, #sbx-slg .slg-km { padding: 2px 8px 2px 12px; background: #ffe9a8; } #sbx-slg .slg-km { background: #fef9c3; }
#sbx-slg .slg-cl { display: flex; align-items: center; gap: 9px; } #sbx-slg .slg-cl > a:first-child { flex: none; text-decoration: none; } #sbx-slg .slg-st { display: inline-block; padding: 0 6px; border-radius: 9px; background: #990000; color: #fff; font: bold 12px/17px Arial, Helvetica, sans-serif; white-space: nowrap; } #sbx-slg .slg-sgk { padding: 0; border: 0; background: none; color: #990000; font-size: 14px; font-weight: bold; text-align: left; text-decoration: underline; }
#sbx-slg .slg-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 9px 10px; border-bottom: 1px solid #cedece; background: #f3f7f3; } #sbx-slg .slg-bar .slg-q { padding: 6px 11px; } #sbx-slg .slg-bar input { flex: 1 1 170px; max-width: 280px; margin-left: auto; padding: 7px 9px; border: 1px solid #5d9a5f; border-radius: 4px; background: #fff; color: #111; font: 14px Arial, sans-serif; }
#sbx-slg ul { margin: 0; padding: 0; list-style: none; } #sbx-slg li { display: flex; align-items: center; gap: 10px; padding: 8px 14px; border-bottom: 1px solid #cedece; } #sbx-slg li:last-child { border: 0; } #sbx-slg li > span:first-of-type { flex: 1; min-width: 0; overflow-wrap: anywhere; } #sbx-slg li small { display: block; color: #555; font-size: 12px; } #sbx-slg li > b { white-space: nowrap; }
#sbx-slg .slg-ch { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; padding: 12px 18px; border: 1px solid #b8860b; border-left: 7px solid #b8860b; background: #ffe9a8; } #sbx-slg .slg-ch b { display: block; font-size: 20px; } #sbx-slg .slg-more { margin: 0; padding: 9px; border-top: 1px solid #cedece; text-align: center; } #sbx-slg .slg-emp { padding: 22px; text-align: center; color: #444; } #sbx-slg .slg-ft { text-align: right; }
#sbx-slgback { margin: 14px 0 0; text-align: right; }
@media (max-width: 1000px) { #sbx-slg .slg-lg { grid-template-columns: minmax(0, 1fr); } #sbx-slg .slg-drs { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 620px) { #sbx-slg .slg-hm { display: none; } #sbx-slg .slg-hd { padding: 11px 13px; } #sbx-slg h1 { font-size: 21px; } #sbx-slg .slg-hd > span { display: none; } #sbx-slg .slg-ck { grid-template-columns: minmax(0, 1fr); gap: 8px; } #sbx-slg td { padding: 6px 5px; } #sbx-slg td.slg-tl { min-width: 118px; } #sbx-slg .slg-q { padding: 10px 12px; } #sbx-slg .slg-non { white-space: normal; } }`;

  // ── reading ── GET only, kept a minute
  const C = {};
  async function read(p, keep = 6e4) {
    const c = C[p]; if (c && Date.now() - c.at < keep) return c.v;
    const r = await fetch("/soccer/api" + p, { credentials: "same-origin", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status));
    const v = await r.json(); C[p] = { at: Date.now(), v }; return v;
  }
  const soft = (p, k) => read(p, k).catch(() => null);

  // ── state ── the view lives in the browser's history, so Back works and SmallBall's own addresses stay as they are
  let D = null, want = null, seq = 0, sort = null, find = "", box = null;
  const route = () => { const m = /^#\/season(?:\/(\d+))?$/.exec(location.hash); return m ? m[1] || "" : null; };
  const view = () => { const s = history.state; return typeof s === "string" && s.startsWith(ST) ? s.slice(ST.length) : "front"; };
  const on = () => feat() && get(OFF) !== "off" && root.classList.contains("sbx-vin");

  // ── pieces ──
  const star = (s) => '<span class="slg-st">' + num(s) + "★</span>";
  const badge = (c) => '<a href="#/club/' + num(c.club_id) + '" tabindex="-1" aria-hidden="true"><span class="crest sm" style="--a:' + esc(c.kit?.shirt) + ";--b:" + esc(c.kit?.shorts) + '"><span>' + esc(c.letters || "") + "</span></span></a>";
  const club = (c) => '<a href="#/club/' + num(c.club_id) + '">' + esc(c.name) + "</a>";
  const by = (c) => c.house ? "house club" : c.owner ? esc(c.owner) : "";
  const gd = (c) => num(c.gf) - num(c.ga), plus = (v) => v > 0 ? "+" + v : v < 0 ? "−" + -v : "0";
  const bx = (t, x) => '<section class="slg-bx"><h2>' + t + "</h2>" + x + "</section>";
  const btn = (v, t, c) => '<button type="button" class="slg-q' + (c ? " slg-" + c : "") + (view() === v ? " slg-on" : "") + '" data-slg="' + v + '">' + t + "</button>";
  const link = (h, t) => '<a class="slg-q" href="' + h + '">' + t + "</a>";
  const mine = () => new Set(((D.me || {}).clubs || []).map((c) => String(c.club_id)));
  const levels = () => [...new Set(D.t.map((c) => num(c.stars)))].sort((a, b) => b - a);
  const league = (s) => D.t.filter((c) => num(c.stars) === s);

  const COLS = [["#", (c) => c._p, ""], ["Club", (c) => String(c.name).toLowerCase(), "slg-tl"], ["P", (c) => num(c.played), "", "Played"], ["W", (c) => num(c.won), "", "Won"], ["D", (c) => num(c.drawn), "", "Drawn"], ["L", (c) => num(c.lost), "", "Lost"], ["GF", (c) => num(c.gf), "slg-hm", "Goals for"], ["GA", (c) => num(c.ga), "slg-hm", "Goals against"], ["GD", gd, "", "Goal difference"], ["Pts", (c) => num(c.pts), "", "Points: 3 a win, 1 a draw"]];
  function table(rows, { cap = 0, sorts = false, stars = true, q = "" } = {}) {   // rows arrive in SmallBall's own order, which is the place
    const own = mine(); let L = rows.map((c, i) => ({ ...c, _p: i + 1 })); const all = L.length;
    if (q) { const k = q.toLowerCase(); L = L.filter((c) => [c.name, c.owner, c.club_id, c.letters].some((x) => String(x ?? "").toLowerCase().includes(k))); }
    if (sorts && sort) { const f = COLS[sort.i][1], s = sort.up ? 1 : -1; L.sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * s || a._p - b._p; }); }
    if (cap) { const head = L.slice(0, cap); L = head.concat(L.slice(cap).filter((c) => own.has(String(c.club_id)))); }   // your own clubs always show
    if (!L.length) return '<p class="slg-emp">' + (all ? "No club by that name here." : D.cur ? "No BigLeague match has been played yet this season. " + '<a href="#/matches">Play one from Matches</a>.' : "No BigLeague match was played.") + "</p>";
    return '<div class="slg-sc"><table><thead><tr>' + COLS.map(([t, , k, tip], i) => '<th class="' + k + '"' + (sorts ? ' aria-sort="' + (sort && sort.i === i ? (sort.up ? "ascending" : "descending") : "none") + '"' : "") + (tip ? ' title="' + tip + '"' : "") + ">" + (sorts ? '<button type="button" data-slgsort="' + i + '">' + t + (sort && sort.i === i ? (sort.up ? " ▲" : " ▼") : "") + "</button>" : "<span>" + t + "</span>") + "</th>").join("") + "</tr></thead><tbody>" +
      L.map((c) => '<tr class="' + (c._p === 1 ? "slg-top" : own.has(String(c.club_id)) ? "slg-me" : "") + '"><td>' + c._p + '</td><td class="slg-tl"><div class="slg-cl">' + badge(c) + "<span>" + club(c) + (stars ? " " + star(c.stars) : "") + "<br><em>" + by(c) + "</em></span></div></td><td>" + n(c.played) + "</td><td>" + n(c.won) + "</td><td>" + n(c.drawn) + "</td><td>" + n(c.lost) + '</td><td class="slg-hm">' + n(c.gf) + '</td><td class="slg-hm">' + n(c.ga) + "</td><td>" + plus(gd(c)) + '</td><td><b class="slg-pts">' + n(c.pts) + "</b></td></tr>").join("") + "</tbody></table></div>";
  }
  const key = (s) => '<p class="slg-key"><span class="slg-kt">' + (s ? "Leads the " + s + "★ league" : D.cur ? "Champions if the season ended now" : "Champions") + '</span><span class="slg-km">Your clubs</span><span class="slg-mu">No club goes up or drops: that comes with the ProLeague.</span></p>';

  function clock() {
    const s = D.s, z = Date.parse(s.closes_at), m = +(/\d+/.exec(s.name || "") || [0])[0], cell = (l, v) => "<div><span>" + l + "</span><b>" + v + "</b></div>";
    let top = "";
    if (D.cur && z) {   // soccer opened at the first moment of 2027, Pacific; later seasons are SmallBall's usual two weeks
      const a = Date.parse(s.opened_at || s.opens_at || "") || (m === 1 ? Date.parse("2027-01-01T08:00:00Z") : z - 14 * 864e5), left = Math.max(0, z - Date.now()), days = Math.max(1, Math.round((z - a) / 864e5)), day = Math.min(days, Math.max(1, Math.floor((Date.now() - a) / 864e5) + 1)), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24;
      top = '<div class="slg-ck"><b>' + (left ? (d ? d + "d " + h + "h" : h + "h " + (Math.floor(left / 6e4) % 60) + "m") : "Any minute") + "<small>until " + (m ? "Season " + (m + 1) : "the season changes") + '</small></b><div><div class="slg-dy"><span>Day <b>' + day + "</b> of " + days + "</span><span>Ends <b>" + new Date(z).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + '</b> your time</span></div><i role="img" aria-label="Day ' + day + " of " + days + '">' + Array.from({ length: days }, (_, i) => '<u class="' + (i + 1 < day ? "slg-on" : i + 1 === day ? "slg-now" : "") + '"></u>').join("") + "</i></div></div>";
    }
    return bx(D.cur ? "Season clock" : esc(s.name) + ", final", top + '<div class="slg-cf">' + cell("BigLeague matches", n(s.big)) + cell("Exhibitions", n(s.exhibitions)) + cell("Clubs in the table", n(D.t.length)) + cell("Star leagues", levels().length) + "</div>");
  }
  function quick() {
    const own = mine(), my = levels().filter((s) => league(s).some((c) => own.has(String(c.club_id)))), live = live_().length;
    return '<nav class="slg-qs" aria-label="Leagues">' + (view() === "front" ? "" : btn("front", "‹ Leagues")) + btn("live", "Live" + (live ? " " + live : ""), "live") + my.map((s) => btn("star" + s, "My " + s + "★ league", "mine")).join("") + btn("table", "Full table") + btn("live:results", "Results") + btn("lists", "Season lists") + btn("honours", "Honors") + link("#/records", "Record book") + link("#/world", "World") + (D.seasons.length > 1 ? btn("past", "Past seasons") : "") + '<a class="slg-q" href="https://smallball.club/cup/" target="_blank" rel="noopener">Keep the Cup</a>' + link("#/library", "Rules") + "</nav>";
  }
  const door = (c, t, x, v, h) => h ? '<a class="slg-dr' + (c && " slg-" + c) + '" href="' + h + '"><b>' + t + "</b>" + x + "</a>" : '<button type="button" class="slg-dr' + (c && " slg-" + c) + '" data-slg="' + v + '"><b>' + t + "</b>" + x + "</button>";
  const doors = () => '<div class="slg-drs">' + door("", "BigLeague", n(D.t.length) + " clubs, " + levels().length + " star league" + (levels().length === 1 ? "" : "s"), "table") + door("pro", "ProLeague", "Not open in soccer yet", "pro") + door("wor", "Leagues of the World", "Clubs by country", "", "#/world") + door("bok", "Record book", "Biggest wins, most goals", "", "#/records") + "</div>";

  function myClubs() {
    const L = (D.me || {}).clubs || []; if (!D.cur || !L.length) return "";
    const rows = L.map((c) => { const i = D.t.findIndex((x) => String(x.club_id) === String(c.club_id)), t = D.t[i], lg = t && league(num(t.stars)); return { c: { ...c, ...t }, t, i, lg, k: t ? lg.indexOf(t) + 1 : 0 }; }).sort((a, b) => (a.t ? a.i : 1e9) - (b.t ? b.i : 1e9));
    return bx("My clubs", '<div class="slg-sc"><table><thead><tr><th class="slg-tl"><span>Club</span></th><th><span>Its star league</span></th><th class="slg-hm"><span>BigLeague</span></th><th><span>W–D–L</span></th><th><span>Pts</span></th><th class="slg-hm" title="Points behind first place in its star league"><span>Behind 1st</span></th></tr></thead><tbody>' +
      rows.map(({ c, t, i, lg, k }) => '<tr><td class="slg-tl"><div class="slg-cl">' + badge(c) + "<span>" + club(c) + " " + star(c.stars) + "</span></div></td>" + (t ? '<td><button type="button" class="slg-sgk" data-slg="star' + num(t.stars) + '">#' + k + " of " + lg.length + '</button></td><td class="slg-hm">#' + (i + 1) + "</td><td>" + [t.won, t.drawn, t.lost].map(num).join("–") + '</td><td><b class="slg-pts">' + n(t.pts) + '</b></td><td class="slg-hm">' + (k === 1 ? "In first" : num(lg[0].pts) - num(t.pts)) + "</td>" : '<td colspan="5" class="slg-non">No BigLeague match yet. <a href="#/matches">Play one</a></td>') + "</tr>").join("") + "</tbody></table></div>");
  }
  function starBox() {
    const own = mine(), L = levels(); if (!L.length) return "";
    return bx("The star leagues", '<div class="slg-sc"><table><thead><tr><th class="slg-tl"><span>League</span></th><th class="slg-tl"><span>In first</span></th><th><span>Pts</span></th><th><span>Clubs</span></th></tr></thead><tbody>' + L.map((s) => { const r = league(s), f = r[0], m = r.filter((c) => own.has(String(c.club_id))).length; return '<tr class="' + (m ? "slg-me" : "") + '"><td><button type="button" class="slg-sgk" data-slg="star' + s + '">' + s + '★ league</button></td><td class="slg-tl"><div class="slg-cl">' + badge(f) + "<span>" + club(f) + "<br><em>" + by(f) + "</em></span></div></td><td><b>" + n(f.pts) + "</b></td><td>" + r.length + "</td></tr>"; }).join("") + '</tbody></table></div><p class="slg-key slg-mu">SmallBall puts each club in the league of its stars.</p>');
  }

  // a match on the air never shows its score here: SmallBall tells the score when the showing is over
  const live_ = () => ((D.air || {}).live || []);
  const side = (m, k) => '<a href="#/club/' + num(m[k + "_id"]) + '">' + esc(m[k + "_name"]) + "</a>";
  const kind = (m) => m.kind === "big" ? "BigLeague" : "Exhibition";
  const onAir = (cap) => { const L = live_(); return L.length ? "<ul>" + L.slice(0, cap || 99).map((m) => "<li><span>" + side(m, "home") + " v " + side(m, "away") + "<small>" + kind(m) + '</small></span><a class="slg-q slg-live" href="#/match/' + num(m.match_id) + '">Watch</a></li>').join("") + "</ul>" : '<p class="slg-emp">' + (D.air ? "Nobody is playing right now." : "Live matches can't be read right now.") + "</p>"; };
  const results = () => { const L = ((D.air || {}).results || []).filter((m) => m.home_goals != null); return L.length ? "<ul>" + L.map((m) => "<li><span>" + side(m, "home") + " v " + side(m, "away") + "<small>" + kind(m) + "</small></span><b>" + num(m.home_goals) + "–" + num(m.away_goals) + '</b><a class="slg-q" href="#/match/' + num(m.match_id) + '">Watch again</a></li>').join("") + "</ul>" : '<p class="slg-emp">No results to show.</p>'; };
  const honours = () => { const L = (D.more || {}).honours || []; return L.length ? "<ul>" + L.map((h) => "<li><span><small>" + esc(h.title) + '</small><a href="#/man/' + num(h.man_id) + '">' + esc(h.name) + "</a><small>" + esc(h.club) + "</small></span><b>" + n(h.n) + " " + esc(String(h.what || "").split(":")[0]) + "</b></li>").join("") + "</ul>" : '<p class="slg-emp">' + (D.more ? "Nobody is in the race yet." : "The honors can't be read right now.") + "</p>"; };
  const LISTS = [["wins", "Most wins", "BigLeague wins"], ["played", "Most played", "Matches of any kind"], ["challenged", "Most challenged", "Matches other clubs asked for"], ["beaten", "Most clubs beaten", "Different clubs beaten"], ["met", "Most clubs met", "Different clubs played"]];
  const lists = () => { const own = mine(); return '<div class="slg-lsts">' + LISTS.map(([k, t, x]) => { const L = ((D.more || {}).lists || {})[k] || []; return bx(t, '<p class="slg-key slg-mu" style="border:0">' + x + "</p>" + (L.length ? "<table><tbody>" + L.map((c, i) => '<tr class="' + (own.has(String(c.club_id)) ? "slg-me" : "") + '"><td>' + (i + 1) + '</td><td class="slg-tl"><div class="slg-cl">' + badge(c) + "<span>" + club(c) + "</span></div></td><td><b>" + n(c.n) + "</b></td></tr>").join("") + "</tbody></table>" : '<p class="slg-emp">Nothing yet.</p>')); }).join("") + "</div>"; };
  const how = () => bx("How the BigLeague works", '<div class="slg-in"><p>Play a club of the <b>same stars</b> as a BigLeague match and it counts here: <b>3 points</b> a win, <b>1</b> a draw. Ties go to goal difference, then goals scored.</p><p class="slg-mu">A result goes in once its live showing is over. Play as many as you like, one at a time.</p></div>');
  const past = () => bx("Past seasons", "<ul>" + D.seasons.map((s) => '<li><span><a href="#/season/' + num(s.season_id) + '">' + esc(s.name) + "</a></span></li>").join("") + "</ul>");

  const TITLE = { front: "Welcome to the Leagues!", table: "The BigLeague", live: "Live matches", "live:results": "Latest results", lists: "Season lists", honours: "The race for the honors", pro: "The ProLeague", past: "Past seasons" };
  function page() {
    const v = view(), s = /^star(\d+)$/.exec(v) ? +v.slice(4) : 0, big = v === "table" || s, t = s ? "The " + s + "★ league" : v === "honours" && !D.cur ? "Season honors" : v === "front" && !D.cur ? esc(D.s.name) : TITLE[v] || TITLE.front;
    let x;
    if (big) { const rows = s ? league(s) : D.t; x = '<section class="slg-bx"><div class="slg-bar"><button type="button" class="slg-q" data-slg="table" aria-pressed="' + !s + '">Everyone</button>' + levels().map((k) => '<button type="button" class="slg-q" data-slg="star' + k + '" aria-pressed="' + (k === s) + '">' + k + "★ league</button>").join("") + '<input type="search" id="sbx-slgq" placeholder="Find a club or owner" aria-label="Find a club or owner" value="' + esc(find) + '"></div><div id="sbx-slgt">' + table(rows, { sorts: true, stars: !s, q: find }) + "</div>" + key(s) + "</section>"; }
    else if (v === "live") x = bx("On the air", onAir()) + bx("Latest results", results());
    else if (v === "live:results") x = bx("Latest results", results());
    else if (v === "lists") x = D.more ? lists() : '<p class="slg-emp">The season lists can\'t be read right now.</p>';
    else if (v === "honours") x = bx(D.cur ? "If the season ended now" : esc(D.s.name), honours());
    else if (v === "past") x = past();
    else if (v === "pro") x = bx("Not open in soccer yet", '<div class="slg-in"><p><b>Soccer has no ProLeague today.</b> SmallBall says baseball\'s ladder of levels, with clubs going up and down at every season change, comes to soccer once there are enough clubs to fill it.</p><p>Until then the BigLeague is the league to win, and each star level has its own league inside it.</p><p><button type="button" class="slg-q" data-slg="table">See the BigLeague</button></p></div>') + starBox();
    else {
      const c = D.t[0], champ = !D.cur && c ? '<div class="slg-ch">' + badge(c) + "<span>🏆 Champions, " + esc(D.s.name) + "<b>" + club(c) + "</b>" + num(c.won) + " won, " + num(c.drawn) + " drawn, " + num(c.lost) + " lost, " + n(c.pts) + " points</span></div>" : "";
      x = champ + clock() + doors() + '<div class="slg-lg"><div>' + myClubs() + bx(D.cur ? "The BigLeague, top 10" : "Final table, top 10", table(D.t, { cap: 10 }) + (D.t.length > 10 ? '<p class="slg-more"><button type="button" class="slg-q" data-slg="table">See all ' + n(D.t.length) + " clubs</button></p>" : "") + key(0)) + "</div><div>" + starBox() + (D.cur ? bx("On the air", onAir(5)) : "") + bx(D.cur ? "The race for the honors" : "Season honors", honours()) + how() + "</div></div>";
    }
    return '<div class="slg-hd"><h1>' + t + "</h1><span>⚽ " + esc(D.s.name) + "</span></div>" + quick() + x + '<p class="slg-ft"><button type="button" class="slg-q" data-slgoff>↩ SmallBall\'s own table</button></p>';
  }

  // ── on and off the page ──
  function css() { if (!document.getElementById("sbx-slg-css")) { const s = document.createElement("style"); s.id = "sbx-slg-css"; s.textContent = CSS + "\n#sbx-slg .slg-lsts { columns: 340px; column-gap: 14px; } #sbx-slg .slg-lsts .slg-bx { display: inline-block; width: 100%; }"; (document.head || root).append(s); } }
  function away() { seq++; want = null; D = null; box?.remove(); box = null; root.removeAttribute("data-sbx-slg"); }
  function back() {   // SmallBall's own page is showing by choice: one button brings this one back
    const v = document.getElementById("view"), b = document.getElementById("sbx-slgback"), go = route() != null && feat() && get(OFF) === "off" && root.classList.contains("sbx-vin");
    if (!go) return void b?.remove(); if (b || !v) return;
    css(); const p = document.createElement("p"); p.id = "sbx-slgback"; p.className = "wrap"; p.innerHTML = '<button type="button" class="btn small">⚽ Club Kit Leagues page</button>'; p.firstChild.onclick = () => { try { localStorage.removeItem(OFF); } catch (_) {} tick(); }; v.before(p);
  }
  function draw() { if (box && D) box.innerHTML = page(); }
  async function load(id) {
    const my = ++seq, v = document.getElementById("view"); css(); D = null;
    if (!box) { box = document.createElement("div"); box.id = "sbx-slg"; box.className = "wrap"; box.addEventListener("click", click); box.addEventListener("input", typed); v.before(box); }
    box.innerHTML = '<p class="slg-emp">Loading the leagues…</p>'; root.setAttribute("data-sbx-slg", "");
    try {
      const [S, me, air] = await Promise.all([read("/season" + (id ? "?season=" + id : "")), soft("/me", 3e5), soft("/on-air")]); if (my !== seq) return;
      if (!S || !S.season || !Array.isArray(S.table)) throw new Error("shape");
      D = { s: S.season, t: S.table, cur: !!S.current, seasons: S.seasons || [], me, air, more: null }; draw();
      const m = await soft("/seasons/" + num(S.season.season_id) + "/more"); if (my !== seq || !D) return; D.more = m; if (document.activeElement?.id !== "sbx-slgq") draw();
    } catch (_) { if (my !== seq) return; box?.remove(); box = null; D = null; root.removeAttribute("data-sbx-slg"); }   // can't read it: SmallBall's page is back. want stays, so it isn't asked again until you return
  }
  function tick() {
    const id = route(), go = id != null && on() && document.getElementById("view");
    if (!go) { if (want != null) away(); } else if (want !== id) { want = id; find = ""; sort = null; load(id); }
    back();
  }
  function click(e) {
    const t = e.target.closest("button"); if (!t) return; const d = t.dataset;
    if (d.slg) { if (d.slg !== view()) { history.pushState(ST + d.slg, "", location.href); sort = null; find = ""; } draw(); scrollTo(0, 0); box.querySelector("h1")?.setAttribute("tabindex", "-1"); box.querySelector("h1")?.focus({ preventScroll: true }); if (/^(live|front)/.test(d.slg)) soft("/on-air").then((a) => { if (D && a && a !== D.air) { D.air = a; draw(); } }); }
    else if (d.slgsort != null) { const i = +d.slgsort, first = i < 2; sort = sort && sort.i === i ? { i, up: !sort.up } : { i, up: first }; grid(); box.querySelector('[data-slgsort="' + i + '"]')?.focus(); }
    else if (d.slgoff != null) { try { localStorage.setItem(OFF, "off"); } catch (_) {} tick(); scrollTo(0, 0); }
  }
  function grid() { const g = document.getElementById("sbx-slgt"), s = /^star(\d+)$/.exec(view()); if (g) g.innerHTML = table(s ? league(+s[1]) : D.t, { sorts: true, stars: !s, q: find }); }
  function typed(e) { if (e.target.id === "sbx-slgq") { find = e.target.value.trim(); grid(); } }
  addEventListener("hashchange", tick); addEventListener("popstate", () => { find = ""; sort = null; if (route() === want) draw(); });
  setInterval(() => { if (!document.hidden) tick(); }, 1000);   // the look switch, and the page arriving late
  tick();
})();

// 🙌 "I want this one" (Benton, Dec 24: "Any time someone's perusing cards they should be able to click and say "ohh I want this one" to
// request trade or show best way to try and pull it"). One window for every page that shows cards:
//   wantBtn(m, cls)        the button's HTML ("" for cards nobody can ask for). Any page that imports this file answers the tap.
//   openWant(m)            opens the window for a card
//   fromSet(c, set)        a checklist card (sets.json) as the same card a pack would hold
// Who has it comes from the trading relay (GET /trade?club=), so binders that only take asks for cards they put up stay out of it.
// Wanted cards are kept on this device (localStorage sbx-card-wants) and, once you're signed in, in your binder too (bot do:'track'), so
// they follow you to any device. They are looked up again when a card page opens.
import { esc, cardHtml, smoothIn, PAR, PRETTY } from "./card-view.mjs?v=22";
import { RELAY, tradeId, whoHas } from "./trades.mjs?v=4";

const HOME = "https://smallball.club/cards/", KEY = "sbx-card-wants", MAX = 30;
const XEND = Date.parse("2027-01-02T05:00:00Z");   // the Christmas Edition ends (bot: CARDS_XMAS_END)
const SPK = Date.parse("2027-01-04T05:00:00Z");   // the Season 486 packs open, after the season closes Sunday, Jan 3 (bot: CARDS_SPK)
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
const call = (b) => fetch(RELAY, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(15000) }).then((r) => r.json()).catch(() => null);

// Special cards and Career cards have no club list of their own, so the bot files them under a made-up club number (same sum as
// cardsBucket() in discord-bot/worker.js: change them together)
export const bucket = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 99999989; return 900000000 + h; };
const special = (m) => !!m.kind, code = (m) => String(m.id || m.no || "");
const places = (m) => (special(m) ? [bucket("s:" + code(m))] : [m.club.t, bucket("c:" + m.club.t)]);
export const canWant = (m) => !!(m && !["gift", "wrap", "tph", "tour"].includes(m.kind) && code(m) && (special(m) || (m.club && Number(m.club.t))));
const keyOf = (m) => (special(m) ? "s:" + code(m) : "m:" + m.club.t + ":" + m.id);
export const fromSet = (c, set) => ({ kind: "leg", set: set.name, no: c.no, id: c.no, n: c.name, line: c.line || "", tag: c.tag || "", img: c.img || "", when: c.when || (c.season ? "Season " + c.season : ""), owner: c.owner || "", rare: c.rare || "base", par: "", game: c.game, drama: c.drama, club: { t: c.club || 0, n: c.clubName || "SmallBall", st: 0 } });

// ---------- how to try to pull it: [title, words, link, button] each, best first ----------
const rip = HOME + "open/#mine";
export function ways(m, now, sets) {
  const L = [], xmas = now < XEND, no = code(m), club = (m.club && m.club.n) || "his club", t = m.club && m.club.t;
  const add = (h, x, u, b) => L.push([h, x, u, b]);
  const wk = (x) => { if (!xmas) add("🗓 Weekly pack", x + " Free, one a week.", rip, "Go to my packs"); }, day = xmas ? "One pack a day." : "One pack a week.";   // the weekly packs start as the Christmas Edition ends (bot: wkPack)
  const dy = (x) => add("🃏 Daily pack", x + " Free, one every day.", HOME + "open/#daily", "Go to my packs");   // bot: wkPack do:'daily'
  if (/HOLO$|-G$/.test(no) || m.par === "one" || m.par === "glizzy") return { L, only: true };
  if (m.air) return { L, note: "This one came in an SBSN On Air pack, stamped with the day it aired, so there is only one like it. A trade is the way." };
  if (m.kind === "bat") { if (xmas) add("🎄 Christmas pack", `It sometimes turns up in ${club}'s Christmas packs, through New Year's Day.`, rip, "Go to my packs"); return { L, gone: !xmas }; }
  if (m.kind === "soc") { if (now < Date.parse("2027-01-12T02:00:00Z")) add("⚽ Soccer packs", "Owners who started a SmallBall Soccer club get a Kickoff Pack and a Celebrations Pack for the club, a Matchday Pack for each day it plays and a Celebrations Pack for each day it scores, through the end of Season 1.", rip, "Go to my packs"); return { L, note: m.k === "day1" ? "Only the owner who started this club can pull its founding card, so a trade is the way." : "" }; }
  if (special(m)) {
    const S = (id) => ((sets || []).find((x) => x.id === id) || { cards: [] }).cards, k = no.slice(0, 2), c = (sets || []).flatMap((x) => x.cards).find((x) => x.no === no) || {}, tags = [c.tag || m.tag || ""].concat(c.tags || []).join(" ");
    const fbk = (x) => add("📝 Feedback packs", x, "https://smallball.club/feedback/?area=" + (c.area || "other"), "Give feedback");
    if (k === "FB") {
      const where = c.sec === "Around the Kit" && c.when !== "Everything else" ? c.when : "";
      if (c.sec === "Card Critics") add("🃏 Card Critic pack", "Send feedback about the cards. The pack always has 2 Feedback Crew cards, one of them a Card Critic you don't have yet.", "https://smallball.club/feedback/?area=cards", "Tell us about the cards");
      else if (c.sec === "Around the Kit") fbk(where ? `Send feedback about this part: ${where}. This is the card you get, if you don't have it yet.` : "Send feedback and pick Something else. This is the card you get, if you don't have it yet.");
      else fbk("It can come in any feedback pack. Feedback about the cards has the best shot, with 2 Feedback Crew cards in every pack.");
      return { L };
    }
    if (k === "LG") { if (xmas) add("🏆 Legends pack", "Every Legends pack deals from the SmallBall Legends set: a Legend Team, two Legend People and a Legend Moment. Everybody gets one, through New Year's Day.", rip, "Go to my packs"); wk("It has a Legends card inside, usually from this set, one you don't have yet first."); dy("One of its 6 cards is a special card, and it can be this one."); if ((c.rare || m.rare || "base") === "base") fbk("Some have one plain Legends, SBSN Booth or Lore card inside. " + day); return { L }; }
    if (k === "HR" || k === "HA" || k === "HI") { add("⛰ Hill pack", `Hill packs carry one ${{ HR: "Hill reign", HA: "Hill record", HI: "Hill item" }[k]} card. You get a pack when your club is on the Hill or the Farm.`, rip, "Go to my packs"); return { L }; }
    if (k === "RV") { add("⚔️ Rivalry Pack", "Two of its 5 cards are your own clubs' rivalries, and the others come from every league. Free, one a week.", rip, "Go to my packs"); return { L }; }
    if (k === "DG") return { L, note: "Only owners whose club played in that game can pull this one, so a trade is your best shot." };
    if (k === "SM") { if (now < SPK + 30 * 864e5) add("📅 Season 486 pack", `Owners whose club played in that game can pull it${now < SPK ? ". The packs open Sunday night, January 3, after the season ends" : ""}.`, rip, "Go to my packs"); return { L }; }
    if (no === "SB-HS") return { L, note: "It's the thank-you card for buying a Hawt Dog on SBSN during the rip party. Otherwise, a trade is the way." };
    if (k === "CH") {
      if (S("champs").filter((x) => String(x.club) === String(c.club || t)).length < 3) return { L, note: "It isn't in any pack yet. Only clubs with 3 or more PL1 titles are in the Legends packs." };
      if (xmas) add("🏆 Legends pack", "Everybody gets one, through New Year's Day. It has champion seasons of 3 legendary clubs, so it takes some luck.", rip, "Go to my packs"); wk("Its Legends card is now and then a champion season."); return { L };
    }
    if (k === "TD" || k === "DU") { if (k === "TD" && /Hill King/.test(tags)) { add("⛰ Hill pack", "Hill packs carry one Hill King card. You get a pack when your club is on the Hill or the Farm.", rip, "Go to my packs"); return { L }; } return { L, note: "It isn't in any pack yet." }; }
    if (["LR", "SB", "GO", "CL", "CG"].includes(k)) {
      if (xmas) add("🎄 Christmas packs", "Each one has 3 special cards, and this can be one of them. Through New Year's Day.", rip, "Go to my packs");
      add("🗂 Career packs", "Each one has 3 special cards too. You can rip " + (xmas ? "up to 10 a day." : "one a day."), HOME + "open/#career", "Pick a Career pack");
      wk(["GO", "CL"].includes(k) ? "Its Legends card can be this one, with some luck." : "It has one SBSN Booth, Lore or Classic Game card inside, one you don't have yet first."); dy("One of its 6 cards is a special card, and it can be this one.");
      if (xmas) add("🏆 Legends pack", `It has one ${{ LR: "Lore", SB: "SBSN Booth", GO: "Great Owner", CL: "Classic Legend", CG: "Classic Game" }[k]} card inside. Everybody gets one pack.`, rip, "Go to my packs");
      if (k === "CG" && /Hill|Farm/.test(tags)) add("⛰ Hill pack", "It carries one Hill or Farm classic. You get a pack when your club is on the Hill or the Farm.", rip, "Go to my packs");
      if ((k === "LR" || k === "SB") && (c.rare || m.rare || "base") === "base") fbk("Some have one plain Legends, SBSN Booth or Lore card inside. " + day);
      return { L };
    }
    return { L, note: "A trade is your best shot at this one." };
  }
  if (xmas) add("🎄 Christmas packs", `Pick ${club} as your own team, or as half of a mix, if it's your club. If it's on your list of rivals, pick it there. Through New Year's Day.`, rip, "Go to my packs");
  wk(`If ${club} is your club, 4 of the 8 cards are your own men, the ones you're missing first. In anybody else's pack he can turn up as a swap-up.`);
  if (!m.car) dy(`If ${club} is your club, he can be one of the 4 own men in it. In anybody else's pack he can turn up as a swap-up.`);
  add("🗂 Career pack", `Rip ${club}'s Career pack to try for his Career card. Anyone can, once per club, and it has 9 of the club's men.`, HOME + "open/#career=" + t, "Go to this pack");
  if (now < SPK + 30 * 864e5) add("📅 Season 486 pack", now < SPK ? `If ${club} is your club, he can be in this one. It opens Sunday night, January 3, after the season ends.` : `If ${club} is your club, he can be in this one.`, now < SPK ? "" : rip, "Go to my packs");
  return { L, shiny: !!m.par };
}

// ---------- the window ----------
const CSS = `button.cwt-b.cwt-b{font:700 16px/1.2 Barlow,"Barlow Condensed",system-ui,sans-serif;min-height:44px;padding:10px 18px;border-radius:999px;border:2px solid #ffe066;background:#ffe066;color:#1a1030;cursor:pointer;pointer-events:auto}
button.cwt-b.cwt-b:hover{background:#fff0a8}button.cwt-b.cwt-mini.cwt-mini{min-height:0;padding:7px 10px;font-size:13px}
.cwt{width:min(560px,calc(100vw - 20px));max-height:calc(100dvh - 24px);overflow:auto;box-sizing:border-box;padding:18px;border:2px solid #ffe066;border-radius:16px;background:#1c1240;color:#fff;font:400 16px/1.45 Barlow,system-ui,sans-serif;text-align:left}
.cwt::backdrop{background:rgba(10,6,24,.8)}.cwt *{box-sizing:border-box}
.cwt h2{font:400 24px/1.15 "Alfa Slab One",Bungee,serif;color:#ffe066;margin:0 0 4px;overflow-wrap:anywhere}.cwt h3{font:700 18px/1.2 Barlow,system-ui,sans-serif;color:#fff;margin:18px 0 6px}
.cwt p{margin:0 0 8px;color:#e8e0ff}.cwt .cwt-top{display:flex;gap:14px;align-items:center}.cwt .cwt-top>div:last-child{min-width:0;flex:1}
.cwt .cwt-cd{flex:none;width:112px;height:161px;overflow:hidden}
.cwt ul{list-style:none;margin:0;padding:0}.cwt li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #4a3a8a;color:#e8e0ff}.cwt li>span{min-width:0;overflow-wrap:anywhere}.cwt li b{color:#fff}@media(max-width:600px){.cwt .cwt-p li{flex-direction:column;align-items:flex-start}}
.cwt a.cwt-a,.cwt button.cwt-a{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:8px 16px;border-radius:12px;border:2px solid #8a72e0;background:none;color:#fff;font:700 16px/1.2 Barlow,system-ui,sans-serif;text-decoration:none;cursor:pointer}
.cwt a.cwt-go,.cwt button.cwt-go{background:#ffe066;border-color:#ffe066;color:#1a1030}.cwt .cwt-a:disabled{opacity:.6;cursor:default}
.cwt .cwt-r{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}.cwt .cwt-l{border:0;background:none;color:#ffe066;font:inherit;text-decoration:underline;cursor:pointer;padding:8px 0;min-height:44px}
.cwt :is(a,button):focus-visible,.cwt-b:focus-visible,.cwt-t :is(a,button):focus-visible{outline:3px solid #fff;outline-offset:2px}
.cwt-t{position:fixed;z-index:30;left:50%;bottom:calc(14px + var(--sbc-lift,0px));transform:translateX(-50%);width:min(520px,calc(100vw - 20px));box-sizing:border-box;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 14px;border:2px solid #ffe066;border-radius:14px;background:#1c1240;color:#fff;font:600 16px/1.35 Barlow,system-ui,sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.5)}
.cwt-t span{flex:1 1 220px;min-width:0;overflow-wrap:anywhere}.cwt-t button{min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid #8a72e0;background:none;color:#fff;font:700 16px/1.2 Barlow,system-ui,sans-serif;cursor:pointer}.cwt-t .cwt-go{background:#ffe066;border-color:#ffe066;color:#1a1030}`;
if (!document.getElementById("cwt-css")) {
  const s = document.createElement("style"); s.id = "cwt-css"; s.textContent = CSS; document.head.append(s);
}
const REG = new Map(); let nReg = 0;
export function wantBtn(m, cls = "") { if (!canWant(m)) return ""; const k = keyOf(m) + "|" + (tradeId(m) || ++nReg); REG.set(k, m); return `<button type="button" class="cwt-b ${cls}" data-cwt="${esc(k)}">🙌 I want this one</button>`; }
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-cwt]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const m = REG.get(b.dataset.cwt); if (m) openWant(m); }, true);

let ACC = null;   // { me, name } of whoever is signed in, asked once per page
const signed = () => LS.get("sbx-alerts-me", null);
export const account = () => { const s = signed(); if (!s || !s.e || !s.k) return Promise.resolve(null); return (ACC = ACC || call({ do: "me", e: s.e, k: s.k }).then((o) => { if (!o || !o.ok) { ACC = null; return null; } return { me: o.me, name: o.name, cards: new Set((o.cards || []).map((c) => c.cid)) }; })); };
let SETS = null; const setsOf = () => (SETS = SETS || fetch(new URL("sets.json", import.meta.url)).then((r) => r.json()).then((d) => d.sets).catch(() => { SETS = null; return []; }));
// everybody who has it: the very card you looked at first, then cards up for trade, then the same kind, then the rest
export async function holders(m) {
  const P = places(m), R = await Promise.all(P.map(whoHas)); if (R.every((x) => !x)) return null;
  const id = tradeId(m), names = {}, list = [], par = m.par || "";
  R.forEach((o, i) => { if (!o) return; Object.assign(names, o.names); for (const x of o.list) if (String(x.m) === code(m)) list.push(Object.assign({ car: i ? 1 : 0, same: x.id === id }, x)); });
  const pt = (x) => (x.same ? 8 : 0) + (x.up ? 4 : 0) + ((x.p || "") === par && !!x.car === !!m.car ? 2 : 0);
  return { list: list.sort((a, b) => pt(b) - pt(a)), names, part: R.some((x) => !x) };
}
export const wants = () => LS.get(KEY, []);
// the list in your binder is the real one once you're signed in: send what's new here (no s yet) and what was dropped here, take back the
// whole list. Nothing is lost if it can't be reached: it goes along the next time.
const DROP = KEY + "-drop", BOT = "https://smallball-bot.bamafan425.workers.dev/cards";
const unwant = (k) => { LS.set(KEY, wants().filter((x) => x.k !== k)); LS.set(DROP, [...new Set(LS.get(DROP, []).concat(k))].slice(-60)); };
export async function syncWants() {
  const s = signed(); if (!s || !s.e || !s.k) return false;
  const add = wants().filter((w) => !w.s).map((w) => ({ k: w.k, m: w.m, at: w.at })), sent = new Set(add.map((w) => w.k)), drop = LS.get(DROP, []).filter((k) => !sent.has(k));
  const o = await fetch(BOT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "track", email: s.e, k: s.k, add, drop }), signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);
  if (!o || !o.ok || !o.track) return false;
  // what was added or dropped here while we asked stays, and goes along the next time
  const here = new Map(wants().map((w) => [w.k, w])), gone = new Set(LS.get(DROP, []).filter((k) => !drop.includes(k))), later = [...here.values()].filter((w) => !w.s && !sent.has(w.k)), has = new Set(later.map((w) => w.k));
  LS.set(DROP, [...gone]); LS.set(KEY, later.concat(o.track.w.filter((w) => !gone.has(w.k) && !has.has(w.k)).map((w) => Object.assign({ k: w.k, m: w.m, at: w.at }, here.get(w.k), { s: 1 }))).slice(0, MAX));
  dispatchEvent(new Event("sbx-wants")); return true;
}
const seenOf = (H) => H.list.map((x) => x.id + (x.up ? "+" : ""));
const kindOf = (x, m) => (x.car ? "Career card" + (x.p ? " · " : "") : "") + (x.p ? (PAR[x.p] || "Shiny") : x.car ? "" : special(m) ? "Special card" : "Regular");
let D = null, CUR = null;
function dlg() {
  if (D) return D; D = document.createElement("dialog"); D.className = "cwt"; D.setAttribute("aria-labelledby", "cwt-h"); document.body.append(D);
  D.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]"); if (a) { if (/\/cards\/open\//.test(a.pathname)) document.querySelectorAll("dialog[open]").forEach((d) => d.close()); return; }   // the Rip Dashboard opens links to the Rip page in its panel
    e.stopPropagation(); if (e.target === D) return D.close(); const b = e.target.closest("[data-cwd]"); if (!b) return; const d = b.dataset.cwd;
    if (d === "x") return D.close();
    if (d === "all") { CUR.all = true; return paint(); }
    if (d === "keep") {
      const k = keyOf(CUR.m); if (CUR.kept) unwant(k); else { LS.set(DROP, LS.get(DROP, []).filter((x) => x !== k)); LS.set(KEY, [{ k, m: slim(CUR.m), seen: CUR.H ? seenOf(CUR.H) : null, at: Date.now() }].concat(wants().filter((w) => w.k !== k)).slice(0, MAX)); }
      CUR.kept = !CUR.kept; dispatchEvent(new Event("sbx-wants")); syncWants(); return paint("keep");
    }
    if (d === "post") return post(b);
    if (d === "list") return listBox();
    if (d === "open") { const w = wants().find((x) => x.k === b.dataset.k); return w && openWant(w.m); }
    if (d === "drop") { unwant(b.dataset.k); dispatchEvent(new Event("sbx-wants")); syncWants(); return listBox(); }
    if (d === "retry") return openWant(CUR.m);
  });
  D.addEventListener("close", () => { D.innerHTML = ""; CUR = null; }); return D;
}
// the card itself, in a shadow root: the checklist and the real cards both use .cc
function pic(m) {
  const el = document.createElement("div"), S = el.attachShadow({ mode: "open" }); el.className = "cwt-cd"; el.setAttribute("aria-hidden", "true");
  S.innerHTML = `<link rel="stylesheet" href="${new URL("card-view.css?v=13", import.meta.url).href}"><style>*{box-sizing:border-box}.p{width:280px;height:402px;transform:scale(.4);transform-origin:0 0;color:#fff}</style><div class="p">${cardHtml(m, m.club || { n: "", t: 0 })}</div>`; smoothIn(S); return el;
}
const slim = (m) => { const c = Object.assign({}, m); ["best", "b", "cr", "tags"].forEach((k) => delete c[k]); return c; };
const label = (m) => (special(m) ? m.n : `${m.n} (${m.club.n})`);
export async function openWant(m) {
  const me = (CUR = { m, kept: wants().some((w) => w.k === keyOf(m)) }); dlg(); paint(); if (!D.open) D.showModal(); D.scrollTop = 0;
  account().then((a) => { if (CUR === me) { me.acc = a; paint(); } });
  const [H, S] = await Promise.all([holders(m), special(m) ? setsOf() : []]); if (CUR !== me) return;
  me.H = H; me.sets = S; me.done = true; paint();
  if (me.kept && H) LS.set(KEY, wants().map((w) => (w.k === keyOf(m) ? Object.assign(w, { seen: seenOf(H) }) : w)));
}
function paint(focus) {
  const { m, H, acc, done } = CUR, one = m.par === "one" || m.par === "glizzy" || /HOLO$|-G$/.test(code(m)), mine = H && acc ? H.list.filter((x) => x.who === acc.me) : [], L = H ? H.list.filter((x) => !acc || x.who !== acc.me) : [], n = CUR.all ? L.length : 5;
  const W = done ? ways(m, Date.now(), CUR.sets) : null, who = (x) => H.names[x.who] || "Collector";
  const has = !done ? '<h3>Who has it</h3><p role="status">Looking through the binders…</p>'
    : !H ? '<h3>Who has it</h3><p role="status">Couldn\'t look in the binders just now.</p><button type="button" class="cwt-a" data-cwd="retry">Try again</button>'
    : L.length ? `<h3>Ask for a trade</h3>${L.some((x) => x.same) ? "" : `<p>${m.car || m.par ? "These are the closest ones we can see." : "These collectors have one."}</p>`}<ul>${L.slice(0, n).map((x, i) => `<li><span><b>${esc(who(x))}</b><br>${esc(kindOf(x, m))}${x.same ? " · the one you tapped" : ""}${x.up ? " · up for trade" : ""}</span><a class="cwt-a ${i ? "" : "cwt-go"}" href="${HOME}trade/#ask=${esc(x.who)}.${esc(x.id)}" aria-label="Ask ${esc(who(x))} for a trade">Ask to trade</a></li>`).join("")}</ul>${L.length > n ? `<button type="button" class="cwt-l" data-cwd="all">Show ${L.length - n} more</button>` : ""}<p>You pick what to offer. They say yes or no.</p>`
    : `<h3>Who has it</h3><p>${mine.length ? "Nobody else has one we can ask for." : "Nobody has one we can ask for right now."} New pulls take about 15 minutes to show here.</p>`;
  const pull = !W ? "" : `<h3>${L.length ? "Or try to pull it" : "Try to pull it"}</h3>${W.only ? "<p>Only one of these exists, so a trade is the only way to get it.</p>" : W.gone ? "<p>Those packs are over and won't come back, so a trade is the only way to get it now.</p>" : ""}${W.note ? `<p>${esc(W.note)}</p>` : ""}
    ${W.L.length ? `<ul class="cwt-p">${W.L.map(([h, x, u, b], i) => `<li><span><b>${esc(h)}</b><br>${esc(x)}</span>${u ? `<a class="cwt-a ${!L.length && !i ? "cwt-go" : ""}" href="${esc(u)}">${esc(b)}</a>` : ""}</li>`).join("")}</ul><p>${W.shiny ? "Shiny versions come up by luck. " : ""}Packs are random, so there's no promise it will be in there.</p>` : ""}`;
  D.innerHTML = `<div class="cwt-top"><div class="cwt-cd" aria-hidden="true"></div><div><h2 id="cwt-h">${esc(special(m) ? m.n : PRETTY(m))}</h2><p>${esc(special(m) ? m.set || "Special card" : m.club.n)}${one ? " · only one exists" : ""}</p>${mine.length ? "<p><b>✓ You already have one.</b></p>" : ""}</div></div>
    ${has}${pull}<h3>Keep an eye out</h3><p>${CUR.kept ? "✓ On your list. When you open a card page here, we'll tell you if another one turns up." : (signed() && signed().k ? "We'll keep it on your list" : "We'll remember it on this device") + " and tell you on the card pages when somebody pulls one or puts one up for trade."}</p>
    <div class="cwt-r"><button type="button" class="cwt-a" data-cwd="keep" aria-pressed="${!!CUR.kept}">${CUR.kept ? "Stop looking for it" : "🔔 Remember I want it"}</button>${CUR.posted ? '<span role="status">✓ Posted in the cards feed.</span>' : acc && acc.name ? '<button type="button" class="cwt-a" data-cwd="post">💬 Post it in the cards feed</button>' : `<a class="cwt-a" href="${HOME}trade/#talk">💬 Ask in the cards feed</a>`}</div>
    ${CUR.err ? `<p role="status">${esc(CUR.err)}</p>` : ""}<div class="cwt-r"><button type="button" class="cwt-a" data-cwd="x">Close</button>${wants().length ? `<button type="button" class="cwt-l" data-cwd="list">Cards I want (${wants().length})</button>` : ""}</div>`;
  D.querySelector(".cwt-cd").replaceWith(CUR.pic = CUR.pic || pic(m)); if (focus) { const b = D.querySelector(`[data-cwd=${focus}]`); if (b) b.focus(); }
}
async function post(b) {
  const me = CUR, s = signed(); if (!s) return; b.disabled = true; me.err = "";
  const o = await call({ do: "post", t: "want", x: `Looking for ${me.m.par && PAR[me.m.par] ? PAR[me.m.par] + " " : ""}${label(me.m)}. Anyone have one to trade?`.slice(0, 280), e: s.e, k: s.k }); if (CUR !== me) return;
  if (o && o.ok) me.posted = true; else me.err = (o && o.error) || "Couldn't reach SmallBall.club. Try again in a minute."; paint();
}
function listBox() {
  CUR = null; const W = wants(); D.innerHTML = `<h2 id="cwt-h">Cards I want</h2>${W.length ? `<ul>${W.map((w) => `<li><span><b>${esc(w.m.n)}</b><br>${esc(special(w.m) ? w.m.set || "Special card" : w.m.club.n)}</span><span class="cwt-r" style="margin:0"><button type="button" class="cwt-a" data-cwd="open" data-k="${esc(w.k)}">Look</button><button type="button" class="cwt-a" data-cwd="drop" data-k="${esc(w.k)}" aria-label="Stop looking for ${esc(w.m.n)}">Remove</button></span></li>`).join("")}</ul>` : "<p>Nothing on your list.</p>"}<div class="cwt-r"><button type="button" class="cwt-a" data-cwd="x">Close</button></div>`; D.scrollTop = 0;
}

// ---------- somebody has one you wanted: looked up when a card page opens, at most every 10 minutes ----------
async function watch() {
  if (Date.now() - LS.get(KEY + "-at", 0) < 600e3) return; LS.set(KEY + "-at", Date.now()); await syncWants();
  const W = wants(); if (!W.length) return;
  const a = await account(), hits = [];
  for (const w of W) { const H = await holders(w.m); if (!H || H.part) continue; if (!w.seen) { w.seen = seenOf(H); continue; } const old = new Set(w.seen), N = H.list.filter((x) => (!a || x.who !== a.me) && !old.has(x.id + (x.up ? "+" : "")) && !(old.has(x.id + "+") && !x.up)); w.seen = seenOf(H); if (N.length) hits.push([w, N[0], H.names[N[0].who] || "A collector"]); }
  const now = new Map(W.map((w) => [w.k, w.seen])); LS.set(KEY, wants().map((w) => (now.has(w.k) ? Object.assign(w, { seen: now.get(w.k) }) : w)));   // the list may have changed in another tab meanwhile
  if (!hits.length) return; const [w, x, who] = hits[0], t = document.createElement("div"); t.className = "cwt-t"; t.setAttribute("role", "status");
  t.innerHTML = `<span>🙌 <b>${esc(who)}</b> ${x.up ? "put up" : "has"} a card you want: <b>${esc(label(w.m))}</b>${hits.length > 1 ? `, and ${hits.length - 1} more on your list turned up` : ""}.</span><button type="button" class="cwt-go">Take a look</button><button type="button">Not now</button>`;
  document.body.append(t); const [go, no] = t.querySelectorAll("button"); no.onclick = () => t.remove(); go.onclick = () => { t.remove(); if (hits.length > 1) { dlg(); listBox(); D.showModal(); } else openWant(w.m); };
}
setTimeout(watch, 2500);

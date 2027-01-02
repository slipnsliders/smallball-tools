// 🃏 The Rip Dashboard (smallball.club/rips/). Everything it knows comes from the same feeds as the SBSN Rip Party board; see index.html.
import { esc, cardHtml, smoothIn } from "../cards/card-view.mjs?v=23";
import { mount } from "../cards/talk.mjs?v=8";
import { booth, wireSwitch, cheerOn } from "../cards/cheer.mjs?v=2";
import { auto } from "../cards/shine.mjs?v=1";
import { openCard as bigCard } from "../cards/card-page.mjs?v=15";
import { badge } from "../cards/todo.mjs?v=5";
import { RELAY, ripFeed, tradeFeed, send, best, isBig, ago, packName, cardLine, whyBig, also } from "../cards/party/feed.mjs?v=21";
auto();   // ✨ rare cards wear their foil
const DEMO = new URLSearchParams(location.search).has("demo"), $ = (id) => document.getElementById(id);
const LS = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
let R = null, T = null, skew = 0, okAt = 0, who = "", shown = 10, packs = [];
const now = () => Date.now() + skew, mineRx = new Set(), reg = new Map();
const num = (n) => (Number(n) || 0).toLocaleString("en-US");
const since = (t) => { const a = ago(t, now()); return a === "just now" ? a : a + " ago"; };
const at = (t) => `<span data-at="${t}">${since(t)}</span>`;
// most kinds of pack arrive marked like a Christmas one; the edition on its cards says what it really was
const ED = { season: "Season pack", day: "Daily pack", week: "Weekly pack", riv: "Rivalry Pack", play: "Play pack", fb: "Feedback mini pack", hill: "Hill pack", mini: "Tournament mini pack", legends: "Legends pack" };
const kind = (p) => { const c = p.cards, e = p.src !== "xmas" || c.some((m) => m.ed === "xmas") ? "" : (c.find((m) => ED[m.ed]) || {}).ed; return c.some((m) => m.car) ? "Career pack" : e ? ED[e] : packName(p); };

// ---------- cards ----------
const keyOf = (m) => [m.mint, m.id, m.at].join("|");
const inner = (m) => `<span>${cardHtml(m, m.club || { n: "", t: 0 })}</span>`;
const zf = () => innerWidth >= 3400 ? 2 : innerWidth >= 2400 ? 1.5 : innerWidth >= 1800 ? 1.2 : 1;   // 📐 bigger cards on big monitors and TVs (rips.css grows the lead card the same way)
function card(m, w, cls = "rd-s") { const k = keyOf(m); reg.set(k, m); return `<button type="button" class="rd-c ${cls}" ${w ? `style="--w:${w}"` : ""} data-card="${esc(k)}" aria-label="${esc(cardLine(m))}, see it big">${inner(m)}</button>`; }

// ---------- drawing: each box is redrawn only when what it shows has changed ----------
const sigs = new Map();
function put(id, html, sig) { const s = sig || html; if (sigs.get(id) === s) return false; sigs.set(id, s); const el = $(id); el.innerHTML = html; smoothIn(el); return true; }
const rx = (p) => `<div class="rd-rx">${["🔥", "😱"].map((e) => `<button type="button" data-rx="${e}" data-id="${esc(p.id)}" aria-pressed="${mineRx.has(p.id + e)}" aria-label="${e === "🔥" ? "Fire" : "Wow"}, ${(p.rx || {})[e] || 0} so far">${e} ${(p.rx || {})[e] || 0}</button>`).join("")}</div>`;
const rxSig = (p) => JSON.stringify([p.id, p.rx, mineRx.has(p.id + "🔥"), mineRx.has(p.id + "😱")]);

function drawTop() {
  const t = (R && R.tot) || {}, stale = okAt && Date.now() - okAt > 45000;
  $("live").hidden = !R || !!R.off || stale;
  $("state").textContent = !R ? "Loading the latest packs…" : stale ? "Lost the connection. Trying again…" : R.off ? "The feed is paused for a moment." : "New packs show up here by themselves as owners rip them.";
  put("tot", !t.packs ? "" : [[t.packs, "packs ripped"], [t.cards, "cards"], [t.people, t.people === 1 ? "collector" : "collectors"], [t.gold, "golds"], [t.holo, "holos"], [t.one, "1 of 1s"]].map(([n, l]) => `<div><dt>${l}</dt><dd>${num(n)}</dd></div>`).join(""));
}
let heroId = "";
function drawHero() {
  const el = $("hero"), p = packs[0];
  if (!p) { el.className = "rd-hero one"; put("hero", `<h2>${R ? "Waiting for the next pack" : "Loading…"}</h2><p class="rd-hint">It could be yours.</p>`); return; }
  const h = p.cards[0], rest = p.cards.slice(1), big = isBig(h), more = also(rest);
  if (!put("hero", card(h, 0, "rd-lead") + `<div><div class="rd-kick">${big ? "🔥 Big pull" : "Newest rip"} · ${at(p.at)}</div><h2>${esc(p.who)}</h2><div class="rd-pull">${esc(cardLine(h))}</div>
    <p class="rd-hint">${esc(big ? whyBig(h) : [p.src !== "leg" && p.club.n, kind(p)].filter(Boolean).join(" · "))}</p>${more ? `<p class="rd-hint">Also in the pack: ${esc(more)}</p>` : ""}${big ? booth(h, p.id) : ""}${rx(p)}</div>${rest.length ? `<div class="rd-row">${rest.map((m) => card(m, 84)).join("")}</div>` : ""}`, rxSig(p) + cheerOn())) return;
  el.className = "rd-hero" + (big ? " hot" : "") + (heroId && heroId !== p.id ? " new" : ""); heroId = p.id;
}
let feedSeen = null;
function drawFeed() {
  const n = new Map(); for (const p of packs) n.set(p.who, (n.get(p.who) || 0) + 1);
  if (who && !n.has(who)) who = "";
  put("who", n.size < 2 ? "" : `<button type="button" class="rd-pill" data-who="" aria-pressed="${!who}">Everyone</button>` + [...n].map(([w, c]) => `<button type="button" class="rd-pill" data-who="${esc(w)}" aria-pressed="${who === w}">${esc(w)} ${c}</button>`).join(""));
  // everyone's list starts after the newest pack, which is the big one on top; the row holds as many cards as there's room for
  const L = who ? packs.filter((p) => p.who === who) : packs.slice(1), V = L.slice(0, shown), W = innerWidth, z = zf(), room = $("feed").clientWidth - (W < 700 ? 0 : 248), k = Math.max(2, 1 + Math.floor((room - (W < 700 ? 92 : 116 * z) - 84) / (W < 700 ? 76 : 84 * z + 8)));
  const old = feedSeen; feedSeen = new Set(packs.map((p) => p.id));
  put("feed", !L.length ? `<p class="rd-hint">${!R ? "Loading…" : packs.length ? "That's the only pack so far." : "No packs yet. Yours could be the first."}</p>` : V.map((p) => `<div class="rd-p${old && !old.has(p.id) ? " new" : ""}"><div><b>${esc(p.who)}</b><small>${esc([p.src !== "leg" && p.club.n, kind(p)].filter(Boolean).join(" · "))}</small><small>${at(p.at)}</small></div>
      <div class="rd-cards">${p.cards.slice(0, k).map((m, i) => card(m, Math.round(z * (i ? (W < 700 ? 68 : 84) : (W < 700 ? 92 : 116))))).join("")}<button type="button" class="rd-more" data-pack="${esc(p.id)}">${p.cards.length > k ? "+" + (p.cards.length - k) + " more" : "See the pack"}</button></div></div>`).join("") + (L.length > shown ? `<button type="button" class="rd-all" data-more>Show ${L.length - shown === 1 ? "1 more pack" : Math.min(10, L.length - shown) + " more packs"}</button>` : ""),
    JSON.stringify([who, shown, k, z, V.map((p) => p.id), L.length]));
}
const li = (m, a, b, r) => `<div class="rd-li">${m ? card(m, Math.round(60 * zf())) : ""}<div><b>${a}</b><small>${b}</small></div>${r || ""}</div>`;
function drawSide() {
  const t = (R && R.tot) || {}, big = (R && R.big) || [], show = (R && R.show) || [];
  put("big", !big.length ? "" : `<h2>🔥 Biggest pulls</h2>` + big.slice(0, 8).map((x) => li(x.card, `${esc(x.who)}: ${esc(cardLine(x.card))}`, `${esc(whyBig(x.card))} · ${at(x.at)}`)).join(""), JSON.stringify(big.map((x) => [x.id, x.who])) + "b");
  put("out", !t.packs ? "" : `<h2>🎯 The rarest card</h2><div class="rd-li"><div><b>🌭 Hawt Dog</b><small>Only 12 will ever exist this season, and any pack can hide one.</small></div><span class="rd-n">${Math.min(t.hawt || 0, 12)} of 12</span></div>`);
  put("show", !show.length ? "" : `<h2>🙌 Showing off</h2>` + show.slice(0, 4).map((s) => li(s.card, `${esc(s.who)}: "${esc((R.lines || [])[s.line] || "Look what I pulled!")}"`, `${esc(cardLine(s.card))} · ${at(s.at)}`)).join(""), JSON.stringify(show.map((x) => [x.id, x.at])) + "s");
  const names = (L) => esc(L.map(cardLine).join(", ")) || "nothing";
  const D = T && !T.off ? T.done.slice(0, 4) : [], U = T && !T.off ? T.up.slice().sort((a, b) => b.at - a.at).slice(0, 4) : [];
  put("trades", !D.length && !U.length ? "" : `<h2>🔁 Trades</h2>` + D.map((d) => li(d.get.concat(d.give).sort((a, b) => best(b) - best(a))[0], `${esc(d.a)} and ${esc(d.b)} traded`, `${names(d.give)} for ${names(d.get)} · ${at(d.at)}`)).join("") + U.map((u) => li(u.card, `${esc(u.who)} put ${esc(u.card.n || cardLine(u.card))} up for trade`, `${u.x ? "Wants: " + esc(u.x) + " · " : ""}${at(u.at)}`)).join("") + `<a class="rd-btn one-alt" style="margin-top:8px" href="https://smallball.club/cards/trade/">Trade cards</a>`, JSON.stringify([D.map((d) => d.at), U.map((u) => [u.at, u.who])]) + "t");
}
function draw() { drawTop(); drawHero(); drawFeed(); drawSide(); tick(); }
function tick() {
  document.querySelectorAll("[data-at]").forEach((e) => { const s = since(+e.dataset.at); if (e.textContent !== s) e.textContent = s; });
}

// ---------- a whole pack, or one card, big ----------
const D = $("dlg");
const X = '<button type="button" class="rd-x" data-x>Close</button>';
function openPack(id) {
  const p = packs.find((x) => x.id === id); if (!p) return; D.className = "rd-dlg";
  D.innerHTML = `<h2>${esc(p.who)}</h2><p>${esc([p.src !== "leg" && p.club.n, kind(p)].filter(Boolean).join(" · "))} · ${at(p.at)}</p><div class="rd-grid">${p.cards.map((m) => card(m, Math.round(150 * zf()))).join("")}</div>${X}`; D.dataset.pack = id; smoothIn(D); if (!D.open) D.showModal(); D.scrollTop = 0;
}
function openCard(k) { const m = reg.get(k); if (m) bigCard(m); }   // everything about one card: ../cards/card-page.mjs. A pack it was opened from stays open underneath
D.addEventListener("click", (e) => {
  if (e.target === D) return D.close();
  const c = e.target.closest("[data-card]"); if (c) return openCard(c.dataset.card);
  if (e.target.closest("[data-x]")) D.close();
});
D.addEventListener("close", () => { D.innerHTML = ""; delete D.dataset.pack; });

if ($("todo") && !document.documentElement.classList.contains("rd-kit")) badge($("todo"));   // ⏳ Waiting on you: real tickets, packs, Hill items and trade offers
wireSwitch($("cheerSw"), () => { if (packs.length) drawHero(); });   // 🎙 Brock and Sam on a big pull
mount($("posts"), { big: (m) => { const k = keyOf(m); reg.set(k, m); openCard(k); } });   // 💬 the cards feed

// smallball.club/grab, the Rip Party's free cards: over since Dec 27. Its links, QR codes and posts still land here, so say so once
if (new URLSearchParams(location.search).has("free") || location.hash === "#free") {
  const el = $("after"); el.hidden = false;
  el.innerHTML = '<h2>The free card grab is over</h2><p class="rd-hint">It ended with the Christmas Rip Party. Cards you claimed are safe in your binder, and any free packs you haven\'t ripped are still yours to open.</p><p class="rd-go"><a class="rd-btn one-main" href="../cards/open/#mine">🎁 Rip my packs</a></p><div id="dog"></div>';
  import("../cards/party/grab.mjs?v=12").then((g) => { const s = document.createElement("style"); s.textContent = g.CSS; document.head.append(s); g.grabBox($("dog"), false, "dog"); }).catch(() => {});
}

// ---------- taps ----------
const vid = () => { let v = LS.get("sbsn-party-v"); if (!/^[a-z0-9]{6,20}$/.test(v)) { v = Array.from({ length: 14 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join(""); LS.set("sbsn-party-v", v); } return v; };   // same visitor id as the Party tab
document.querySelector("main.rd").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.card != null) return openCard(d.card);
  if (d.pack != null) return openPack(d.pack);
  if (d.who != null) { who = d.who; shown = 10; drawFeed(); const n = [...document.querySelectorAll("[data-who]")].find((x) => x.dataset.who === who); if (n) n.focus(); return; }
  if (d.more != null) { shown += 10; return drawFeed(); }
  if (d.rx) {
    const p = packs.find((x) => x.id === d.id), k = d.id + d.rx; if (!p || mineRx.has(k)) return; mineRx.add(k);
    p.rx = Object.assign({}, p.rx, { [d.rx]: ((p.rx || {})[d.rx] || 0) + 1 }); drawHero(); const n = [...document.querySelectorAll("[data-rx]")].find((x) => x.dataset.rx === d.rx); if (n) n.focus();
    if (!DEMO) send({ do: "rx", v: vid(), id: d.id, e: d.rx });
  }
});
addEventListener("rips:look", () => look(0).catch(() => {}));   // rip.mjs: you just finished a pack
let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(drawFeed, 200); });

// ---------- the feeds ----------
// The usual feed has the newest 12 packs. Once a minute the page asks for up to 60, so one busy ripper doesn't push everyone else off.
const many = () => (DEMO ? ripFeed(true) : fetch(RELAY + "/rips?n=60", { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).then((o) => (o && o.ok ? o : null)).catch(() => null));
function take(o, all) {
  if (!o) return; R = o; okAt = Date.now(); if (o.now) skew = o.now - Date.now();
  const N = (o.packs || []).filter((p) => p && p.cards && p.cards.length), ids = new Set(N.map((p) => p.id)), low = N.length ? Math.min(...N.map((p) => p.at)) : Infinity;
  // older packs stay from the last long look; a pack that is gone from the stretch the short one covers was hidden by its owner or Slip
  packs = (o.off || all ? [] : packs.filter((p) => !ids.has(p.id) && p.at < low)).concat(N).sort((a, b) => b.at - a.at);
  if (reg.size > 4000) reg.clear(), sigs.clear();
}
async function look(n) {
  const [r, t] = await Promise.all([n % 10 ? ripFeed(DEMO) : many(), n % 5 ? null : tradeFeed(DEMO)]);
  take(r, !(n % 10)); if (t) T = t; draw();
}
(async () => { for (let n = 0; ; n++) { if (!document.hidden || !n) await look(n).catch((e) => console.error(e)); else n--; await new Promise((r) => setTimeout(r, 6000)); } })();
document.addEventListener("visibilitychange", () => { if (!document.hidden) look(0).catch(() => {}); });
setInterval(tick, 1000);

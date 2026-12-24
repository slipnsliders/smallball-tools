// 🃏 The Rip Dashboard (smallball.club/rips/). Everything it knows comes from the same feeds as the SBSN Rip Party board; see index.html.
import { esc, cardHtml, backHtml, fitBack, smoothIn, FRAME } from "../cards/card-view.mjs?v=12";
import { mount } from "../cards/talk.mjs?v=1";
import { RELAY, ripFeed, tradeFeed, grabFeed, partyGo, send, best, isBig, ago, mmss, packName, cardLine, whyBig, also } from "../cards/party/feed.mjs?v=14";
const DEMO = new URLSearchParams(location.search).has("demo"), $ = (id) => document.getElementById(id);
const LS = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };
let R = null, T = null, G = null, on = false, skew = 0, okAt = 0, who = "", shown = 10, packs = [], tv = false;
const now = () => Date.now() + skew, mineRx = new Set(), reg = new Map();
const num = (n) => (Number(n) || 0).toLocaleString("en-US");
const since = (t) => { const a = ago(t, now()); return a === "just now" ? a : a + " ago"; };
const at = (t) => `<span data-at="${t}">${since(t)}</span>`;
// a career or season pack arrives marked like a Christmas one; its cards say what it really was
const kind = (p) => { const c = p.cards; return c.some((m) => m.car) ? "Career pack" : c.some((m) => m.ed === "season") ? "Season pack" : packName(p); };

// ---------- cards ----------
const keyOf = (m) => [m.mint, m.id, m.at].join("|");
const inner = (m) => `<span>${cardHtml(m, m.club || { n: "", t: 0 })}</span>`;
function card(m, w, cls = "rd-s") { const k = keyOf(m); reg.set(k, m); return `<button type="button" class="rd-c ${cls}" ${w ? `style="--w:${w}"` : ""} data-card="${esc(k)}" aria-label="${esc(cardLine(m))}, see it big">${inner(m)}</button>`; }

// ---------- drawing: each box is redrawn only when what it shows has changed ----------
const sigs = new Map();
function put(id, html, sig) { const s = sig || html; if (sigs.get(id) === s) return false; sigs.set(id, s); const el = $(id); el.innerHTML = html; smoothIn(el); return true; }
const rx = (p) => `<div class="rd-rx">${["🔥", "😱"].map((e) => `<button type="button" data-rx="${e}" data-id="${esc(p.id)}" aria-pressed="${mineRx.has(p.id + e)}" aria-label="${e === "🔥" ? "Fire" : "Wow"}, ${(p.rx || {})[e] || 0} so far">${e} ${(p.rx || {})[e] || 0}</button>`).join("")}</div>`;
const rxSig = (p) => JSON.stringify([p.id, p.rx, mineRx.has(p.id + "🔥"), mineRx.has(p.id + "😱")]);

function drawTop() {
  const t = (R && R.tot) || {}, stale = okAt && Date.now() - okAt > 45000;
  $("live").hidden = !on || stale;
  $("state").textContent = !R ? "Loading the latest packs…" : stale ? "Lost the connection. Trying again…" : R.off ? "The feed is paused for a moment." : on ? "The Christmas Rip Party is on. New packs show up here by themselves." : "Packs show up here by themselves as owners rip them.";
  put("tot", !t.packs ? "" : [[t.packs, "packs ripped"], [t.cards, "cards"], [t.people, t.people === 1 ? "collector" : "collectors"], [t.gold, "golds"], [t.holo, "holos"], [t.one, "1 of 1s"]].map(([n, l]) => `<div><dt>${l}</dt><dd>${num(n)}</dd></div>`).join(""));
}
let heroId = "";
function drawHero() {
  const el = $("hero"), p = packs[0];
  if (!p) { el.className = "rd-hero one"; put("hero", `<h2>${R ? "Waiting for the next pack" : "Loading…"}</h2><p class="rd-hint">It could be yours. Every SmallBall owner gets five free Christmas packs.</p>`); return; }
  const h = p.cards[0], rest = p.cards.slice(1), big = isBig(h), more = also(rest);
  if (!put("hero", card(h, 0, "rd-lead") + `<div><div class="rd-kick">${big ? "🔥 Big pull" : "Newest rip"} · ${at(p.at)}</div><h2>${esc(p.who)}</h2><div class="rd-pull">${esc(cardLine(h))}</div>
    <p class="rd-hint">${esc(big ? whyBig(h) : [p.club.n, kind(p)].filter(Boolean).join(" · "))}</p>${more ? `<p class="rd-hint">Also in the pack: ${esc(more)}</p>` : ""}${rx(p)}</div>${rest.length ? `<div class="rd-row">${rest.map((m) => card(m, 84)).join("")}</div>` : ""}`, rxSig(p))) return;
  el.className = "rd-hero" + (big ? " hot" : "") + (heroId && heroId !== p.id ? " new" : ""); heroId = p.id;
}
let feedSeen = null;
function drawFeed() {
  const n = new Map(); for (const p of packs) n.set(p.who, (n.get(p.who) || 0) + 1);
  if (who && !n.has(who)) who = "";
  put("who", n.size < 2 ? "" : `<button type="button" class="rd-pill" data-who="" aria-pressed="${!who}">Everyone</button>` + [...n].map(([w, c]) => `<button type="button" class="rd-pill" data-who="${esc(w)}" aria-pressed="${who === w}">${esc(w)} ${c}</button>`).join(""));
  // everyone's list starts after the newest pack, which is the big one on top; the row holds as many cards as there's room for
  const L = who ? packs.filter((p) => p.who === who) : packs.slice(1), V = L.slice(0, shown), W = innerWidth, room = $("feed").clientWidth - (W < 700 ? 0 : 248), k = Math.max(2, 1 + Math.floor((room - (W < 700 ? 92 : 116) - 84) / (W < 700 ? 76 : 92)));
  const old = feedSeen; feedSeen = new Set(packs.map((p) => p.id));
  put("feed", !L.length ? `<p class="rd-hint">${!R ? "Loading…" : packs.length ? "That's the only pack so far." : "No packs yet. Yours could be the first."}</p>` : V.map((p) => `<div class="rd-p${old && !old.has(p.id) ? " new" : ""}"><div><b>${esc(p.who)}</b><small>${esc([p.club.n, kind(p)].filter(Boolean).join(" · "))}</small><small>${at(p.at)}</small></div>
      <div class="rd-cards">${p.cards.slice(0, k).map((m, i) => card(m, i ? (W < 700 ? 68 : 84) : (W < 700 ? 92 : 116))).join("")}<button type="button" class="rd-more" data-pack="${esc(p.id)}">${p.cards.length > k ? "+" + (p.cards.length - k) + " more" : "See the pack"}</button></div></div>`).join("") + (L.length > shown ? `<button type="button" class="rd-all" data-more>Show ${L.length - shown === 1 ? "1 more pack" : Math.min(10, L.length - shown) + " more packs"}</button>` : ""),
    JSON.stringify([who, shown, k, V.map((p) => p.id), L.length]));
}
function drawChase() {
  const C = G && G.on && !G.off ? G.cur : null, el = $("chase");
  if (!C) { put("chase", !G || !G.on ? "" : `<h2>⭐ Chase card</h2><p class="rd-hint" style="margin:8px 0 12px">${G.off ? "The free cards are taking a short break." : "The next one is on its way."}</p><a class="rd-btn one-main" href="https://smallball.club/grab/">Get ready to grab it</a>`); return; }
  const got = (i) => C.got.find((g) => g.i === i), c = C.cards[0], g0 = got(0), free = C.cards.filter((_, i) => !got(i)).length;
  put("chase", `<h2>⭐ Chase card</h2><div class="rd-cg">${card(c, 150, "")}<div><div class="rd-pull">${esc(cardLine(c))}</div><p class="rd-hint" style="margin:4px 0 12px">${esc((c.club && c.club.n) || "")}</p>${g0 ? `<p><b>🏆 ${esc(g0.who)} got it</b></p>` : "<p><b>Still up! First tap gets it.</b></p>"}<p class="rd-hint" style="margin-top:12px">Next chase card in</p><div class="rd-cd" data-cd></div></div></div>
    ${C.cards.length > 1 ? `<div class="rd-five">${C.cards.slice(1).map((m, i) => { const g = got(i + 1); return `<div class="${g ? "gone" : ""}">${card(m, 64)}${g ? "🏆 " + esc(g.who) : ""}</div>`; }).join("")}</div>` : ""}
    <a class="rd-btn one-main" href="https://smallball.club/grab/">${free ? `Grab a free card (${free} still up)` : "All claimed. Get ready for the next ones"}</a>`, JSON.stringify([C.id, C.cards.map(keyOf), C.got.map((g) => [g.i, g.who])]));
}
function drawTv() {
  const src = "https://player.twitch.tv/?channel=smallballsportsnetwork&muted=false&autoplay=true" + [...new Set([location.hostname, "smallball.club", "www.smallball.club"])].map((h) => "&parent=" + encodeURIComponent(h)).join("");
  put("tv", !on && !DEMO && !tv ? "" : `<h2>📺 Rip Party on SBSN</h2>${tv ? `<div class="rd-tv"><iframe src="${esc(src)}" title="SBSN live on Twitch" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div><button type="button" class="rd-btn one-alt" data-tv="0">Close the stream</button>` : `<button type="button" class="rd-btn one-watch" data-tv="1" style="border-radius:999px">Watch it right here</button>`}`);
}
const li = (m, a, b, r) => `<div class="rd-li">${m ? card(m, 60) : ""}<div><b>${a}</b><small>${b}</small></div>${r || ""}</div>`;
function drawSide() {
  const t = (R && R.tot) || {}, big = (R && R.big) || [], show = (R && R.show) || [], gift = t.gifts || {};
  put("big", !big.length ? "" : `<h2>🔥 Biggest pulls</h2>` + big.slice(0, 8).map((x) => li(x.card, `${esc(x.who)}: ${esc(cardLine(x.card))}`, `${esc(whyBig(x.card))} · ${at(x.at)}`)).join(""), JSON.stringify(big.map((x) => [x.id, x.who])) + "b");
  // the same rare cards the SBSN board tells people to chase, with the same counts. Surprise gifts stay a surprise: never list them here
  const left = (e, n, of, a, b) => `<div class="rd-li"><div><b>${e} ${a}</b><small>${b}</small></div><span class="rd-n">${Math.min(n, of)} of ${of}</span></div>`;
  put("out", !t.packs ? "" : `<h2>🎯 Found so far</h2>` + left("🌭", t.hawt || 0, 12, "Hawt Dog", "Only 12 will ever exist this season") + left("🎅", t.santa || 0, 10, "Santa Small", "Good for a real Quick Train ticket") + left("🏟", gift.park || 0, 5, "Stadium card", "Good for a real stadium item") + left("🎅", gift.lefty || 0, 3, "Lefty Santa", "A rarer Santa, also good for a ticket"));
  put("show", !show.length ? "" : `<h2>🙌 Showing off</h2>` + show.slice(0, 4).map((s) => li(s.card, `${esc(s.who)}: "${esc((R.lines || [])[s.line] || "Look what I pulled!")}"`, `${esc(cardLine(s.card))} · ${at(s.at)}`)).join(""), JSON.stringify(show.map((x) => [x.id, x.at])) + "s");
  const names = (L) => esc(L.map(cardLine).join(", ")) || "nothing";
  const D = T && !T.off ? T.done.slice(0, 4) : [], U = T && !T.off ? T.up.slice().sort((a, b) => b.at - a.at).slice(0, 4) : [];
  put("trades", !D.length && !U.length ? "" : `<h2>🔁 Trades</h2>` + D.map((d) => li(d.get.concat(d.give).sort((a, b) => best(b) - best(a))[0], `${esc(d.a)} and ${esc(d.b)} traded`, `${names(d.give)} for ${names(d.get)} · ${at(d.at)}`)).join("") + U.map((u) => li(u.card, `${esc(u.who)} put ${esc(u.card.n || cardLine(u.card))} up for trade`, `${u.x ? "Wants: " + esc(u.x) + " · " : ""}${at(u.at)}`)).join("") + `<a class="rd-btn one-alt" style="margin-top:8px" href="https://smallball.club/cards/trade/">Trade cards</a>`, JSON.stringify([D.map((d) => d.at), U.map((u) => [u.at, u.who])]) + "t");
}
function draw() { drawTop(); drawHero(); drawFeed(); drawChase(); drawTv(); drawSide(); tick(); }
function tick() {
  document.querySelectorAll("[data-at]").forEach((e) => { const s = since(+e.dataset.at); if (e.textContent !== s) e.textContent = s; });
  const cd = document.querySelector("[data-cd]"); if (cd && G) cd.textContent = G.next > now() ? mmss(G.next - now()) : "Any moment";
}

// ---------- a whole pack, or one card, big ----------
const D = $("dlg"); let back = null;   // back = the pack a big card was opened from
const X = '<button type="button" class="rd-x" data-x>Close</button>';
function openPack(id) {
  const p = packs.find((x) => x.id === id); if (!p) return; back = null; D.className = "rd-dlg";
  D.innerHTML = `<h2>${esc(p.who)}</h2><p>${esc([p.club.n, kind(p)].filter(Boolean).join(" · "))} · ${at(p.at)}</p><div class="rd-grid">${p.cards.map((m) => card(m, 150)).join("")}</div>${X}`; D.dataset.pack = id; smoothIn(D); if (!D.open) D.showModal(); D.scrollTop = 0;
}
function openCard(k) {
  const m = reg.get(k); if (!m) return; const from = D.open ? D.dataset.pack || null : null, club = m.club || { n: "", t: 0 }, F = FRAME(club.st || 0); let flip = false;
  back = from; D.className = "rd-dlg solo"; const w = Math.min(320, innerWidth - 70);
  const show = (focus) => { D.innerHTML = `<button type="button" class="rd-c rd-one" style="--w:${w};--f1:${F[0]};--f2:${F[1]}" data-flip aria-label="Flip the card">${flip ? `<span>${backHtml(m, club)}</span>` : inner(m)}</button><p style="margin:12px 0 0">Tap the card to flip it</p>${X}`; smoothIn(D); if (!D.open) D.showModal(); fitBack(D); const b = D.querySelector("[data-flip]"); b.onclick = (e) => { if (e.target.closest("a")) return; flip = !flip; show(true); }; if (focus) b.focus(); };
  if (!from) delete D.dataset.pack; show();
}
D.addEventListener("click", (e) => {
  if (e.target === D) { back = null; return D.close(); }
  const c = e.target.closest("[data-card]"); if (c) return openCard(c.dataset.card);
  if (e.target.closest("[data-x]")) { if (back) return openPack(back); D.close(); }
});
D.addEventListener("close", () => { D.innerHTML = ""; delete D.dataset.pack; back = null; });

mount($("posts"), { big: (m) => { const k = keyOf(m); reg.set(k, m); openCard(k); } });   // 💬 the cards feed

// ---------- taps ----------
const vid = () => { let v = LS.get("sbsn-party-v"); if (!/^[a-z0-9]{6,20}$/.test(v)) { v = Array.from({ length: 14 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join(""); LS.set("sbsn-party-v", v); } return v; };   // same visitor id as the Party tab
document.querySelector("main.rd").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.card != null) return openCard(d.card);
  if (d.pack != null) return openPack(d.pack);
  if (d.who != null) { who = d.who; shown = 10; drawFeed(); const n = [...document.querySelectorAll("[data-who]")].find((x) => x.dataset.who === who); if (n) n.focus(); return; }
  if (d.more != null) { shown += 10; return drawFeed(); }
  if (d.tv != null) { tv = d.tv === "1"; return drawTv(); }
  if (d.rx) {
    const p = packs.find((x) => x.id === d.id), k = d.id + d.rx; if (!p || mineRx.has(k)) return; mineRx.add(k);
    p.rx = Object.assign({}, p.rx, { [d.rx]: ((p.rx || {})[d.rx] || 0) + 1 }); drawHero(); const n = [...document.querySelectorAll("[data-rx]")].find((x) => x.dataset.rx === d.rx); if (n) n.focus();
    if (!DEMO) send({ do: "rx", v: vid(), id: d.id, e: d.rx });
  }
});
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
  const [r, t, g, o] = await Promise.all([n % 10 ? ripFeed(DEMO) : many(), n % 5 ? null : tradeFeed(DEMO), grabFeed(DEMO), DEMO ? true : n % 10 ? null : partyGo().catch(() => on)]);
  take(r, !(n % 10)); if (t) T = t; if (g) G = g; if (o != null) on = o; draw();
}
(async () => { for (let n = 0; ; n++) { if (!document.hidden || !n) await look(n).catch((e) => console.error(e)); else n--; await new Promise((r) => setTimeout(r, 6000)); } })();
document.addEventListener("visibilitychange", () => { if (!document.hidden) look(0).catch(() => {}); });
setInterval(tick, 1000);

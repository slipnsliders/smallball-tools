// 🃏 The full card view (Benton, Dec 24: "Need way more options when you click on someone's card to check it out. Card history and provenance
// (start tracking that) and then reactions like fire and dead and baseballs what you think"). Every page that shows cards opens this:
//   openCard(m, { mine, extra })   m = the card. mine: it's in my own binder. extra(el) may add the page's own buttons to el
// History, reactions and comments come from the trading relay (GET /trade?card=<id>, POST do:'rx', do:'post' t:'say'). Until the relay
// answers with them those parts stay away and everything else works. #card=<id> on any of these pages opens that card (the share link).
import { shine, phoneTilt } from "./shine.mjs?v=1";
import { foilOf } from "./foils.mjs?v=1";
import { esc, cardHtml, backHtml, smoothIn, fitBack, FRAME, PRETTY, PAR } from "./card-view.mjs?v=23";
import { RELAY, tradeId } from "./trades.mjs?v=4";
import { canWant, holders, account, openWant } from "./want.mjs?v=12";

const HOME = "https://smallball.club/cards/", RX = [["🔥", "Fire"], ["💀", "Dead"], ["⚾", "Baseball"], ["😱", "Wow"], ["🐐", "Greatest ever"], ["🌭", "Hot dog"]];
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
const vid = () => { let v = ""; try { v = localStorage.getItem("sbsn-party-v") || ""; } catch (_) {} if (!/^[a-z0-9]{6,20}$/.test(v)) { v = Array.from({ length: 14 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join(""); try { localStorage.setItem("sbsn-party-v", v); } catch (_) {} } return v; };   // same visitor id as the dashboard's reactions
const call = (b) => fetch(RELAY, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null);
const story = (id, fresh) => fetch(RELAY + "?card=" + id + (fresh ? "&now=" + Date.now() : ""), { signal: AbortSignal.timeout(12000) }).then((r) => r.json()).then((o) => (o && (o.id === id || o.ok === false) ? o : null)).catch(() => null);
const OFF = "Couldn't reach SmallBall.club. Try again in a minute.";
const when = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
const PACK = { xmas: "a Christmas pack", league: "a Christmas pack", legends: "a Legends pack", season: "a Season pack", career: "a Career pack", sock: "a soccer Kickoff Pack", socd: "a soccer Matchday Pack", socc: "a soccer Celebrations Pack", soce: "a soccer Celebrations Pack", week: "a weekly pack", riv: "a Rivalry Pack", day: "a daily pack", play: "a Play pack", fb: "a feedback mini pack", drama: "a Drama Gift", hill: "a Hill pack", mini: "a tournament mini pack", turnin: "the mini pack for turning in 10 cards" };
const NOBODY = "A private collector", nm = (n) => (n === "" ? NOBODY : n === "Collector" || n == null ? "A collector" : n);

const CSS = `.cvw{width:min(calc(620px + 280px*var(--cvk,1.07)),calc(100vw - 16px));max-width:none;max-height:calc(100dvh - 16px);overflow:auto;box-sizing:border-box;padding:18px;border:2px solid #ffe066;border-radius:16px;background:#1c1240;color:#fff;font:400 16px/1.45 Barlow,system-ui,sans-serif;text-align:left}
.cvw::backdrop{background:rgba(10,6,24,.84)}.cvw *{box-sizing:border-box}
.cvw .cvw-g{display:grid;grid-template-columns:calc(280px*var(--cvk,1.07)) minmax(0,1fr);gap:22px;align-items:start}.cvw .cvw-cd{position:relative}.cvw .cvw-cd>span{position:absolute;left:0;top:0;width:100%;height:100%}.cvw .cvw-l{position:sticky;top:0;text-align:center}
.cvw .cvw-cd{display:block;width:calc(280px*var(--cvk,1.07));height:calc(402px*var(--cvk,1.07));margin:0 auto;padding:0;border:0;background:none;cursor:pointer}.cvw .cvw-cd span{display:block}.cvw h2{font:400 26px/1.15 "Alfa Slab One",Bungee,serif;color:#ffe066;margin:0 44px 2px 0;overflow-wrap:anywhere}
.cvw h3{font:700 18px/1.2 Barlow,system-ui,sans-serif;color:#fff;margin:20px 0 8px}.cvw p{margin:0 0 8px;color:#e8e0ff}.cvw .cvw-s{font-size:15px;color:#cfc6ff}
.cvw .cvw-r{display:flex;flex-wrap:wrap;gap:8px}.cvw .cvw-b{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid #8a72e0;background:none;color:#fff;font:700 16px/1.2 Barlow,system-ui,sans-serif;text-decoration:none;cursor:pointer}
.cvw .cvw-b:hover{border-color:#ffe066}.cvw .cvw-b:disabled{opacity:.6;cursor:default}.cvw .cvw-go{background:#ffe066;border-color:#ffe066;color:#1a1030}.cvw .cwt-b{border-radius:12px;padding:8px 14px}
.cvw .cvw-rx{min-width:62px;justify-content:center;padding:6px 12px;border-radius:999px;font-size:18px}.cvw .cvw-rx b{font-size:16px;margin-left:6px}.cvw .cvw-rx[aria-pressed=true]{background:#4a3a8a;border-color:#ffe066}
.cvw ol,.cvw ul{list-style:none;margin:0;padding:0}.cvw .cvw-h li{position:relative;padding:0 0 14px 26px;color:#e8e0ff}.cvw .cvw-h li::before{content:"";position:absolute;left:4px;top:6px;width:10px;height:10px;border-radius:50%;background:#ffe066}.cvw .cvw-h li:not(:last-child)::after{content:"";position:absolute;left:8px;top:18px;bottom:-4px;width:2px;background:#4a3a8a}
.cvw .cvw-h b,.cvw .cvw-t b{color:#fff}.cvw .cvw-t li{padding:9px 0;border-top:1px solid #4a3a8a;overflow-wrap:anywhere}.cvw .cvw-t li li{padding-left:16px}
.cvw .cvw-f{display:flex;gap:8px;margin-top:8px}.cvw .cvw-f input{flex:1;min-width:0;min-height:44px;padding:8px 12px;border-radius:12px;border:2px solid #8a72e0;background:#120b26;color:#fff;font:400 16px/1.3 Barlow,system-ui,sans-serif}
.cvw .cvw-x{position:sticky;top:0;float:right;z-index:3;width:44px;height:44px;margin:-8px -8px 0 0;border:2px solid #8a72e0;border-radius:50%;background:#1c1240;color:#fff;font:700 20px/1 Barlow,system-ui,sans-serif;cursor:pointer}
.cvw :is(a,button,input):focus-visible{outline:3px solid #fff;outline-offset:2px}.cvw .cvw-e:empty{display:none}.cvw .cvw-e{margin-top:8px}
@media(max-height:480px){.cvw{padding:12px}.cvw .cvw-l>p{display:none}}
@media(max-width:760px) and (min-height:481px){.cvw{padding:14px}.cvw .cvw-g{grid-template-columns:minmax(0,1fr);gap:14px}.cvw .cvw-l{position:static}.cvw h2{margin-right:0}.cvw .cvw-o{display:grid;grid-template-columns:1fr 1fr}.cvw .cvw-o>*{justify-content:center;text-align:center;padding:8px 6px;min-width:0;overflow-wrap:anywhere}.cvw .cvw-o>.cvw-go{grid-column:1/-1}.cvw .cvw-q{flex-wrap:nowrap;gap:5px}.cvw .cvw-rx{flex:1;min-width:0;padding:6px 0;font-size:16px}.cvw .cvw-rx b{margin-left:4px}}`;
if (!document.getElementById("cvw-css")) { const s = document.createElement("style"); s.id = "cvw-css"; s.textContent = CSS; document.head.append(s); }

let D = null, X = null;   // X = the card that's open: { m, id, opt, st: its story, acc, H: who has copies, flip, note }
const $ = (q) => D.querySelector(q);
function dlg() {
  if (D) return D; D = document.createElement("dialog"); D.className = "cvw"; D.setAttribute("aria-labelledby", "cvw-n"); document.body.append(D);
  D.addEventListener("click", async (e) => {
    const a = e.target.closest("a[href]"); if (a) { if (/\/cards\/open\//.test(a.pathname)) document.querySelectorAll("dialog[open]").forEach((d) => d.close()); return; }   // the Rip Dashboard opens links to the Rip page in its panel
    e.stopPropagation(); if (e.target === D) return D.close(); const b = e.target.closest("[data-cv]"); if (!b) return; const d = b.dataset.cv, me = X;
    if (d === "x") return D.close();
    if (d === "flip") return flip();
    if (d === "tip") return tip(b);
    if (d === "rx") return react(b.dataset.e);
    if (d === "want") return openWant(X.m);
    if (d === "share") return share(b);
    if (d === "copies") { X.all = !X.all; return copies(); }
    if (d === "copy") { b.disabled = true; const o = await story(b.dataset.id); if (X !== me) return; if (o && o.c) return openCard(o.c, { st: o }); b.disabled = false; b.textContent = "Couldn't open it"; return; }
    if (d === "say") { const f = $(".cvw-f input"); if (f) { f.focus(); f.scrollIntoView({ block: "center" }); } return; }
    if (d === "del") { b.disabled = true; const s = LS.get("sbx-alerts-me", {}); await call({ do: "del", id: b.dataset.id, e: s.e, k: s.k }); return again(me); }
    if (d === "retry") return again(me);
  });
  D.addEventListener("submit", (e) => { e.preventDefault(); say(); });
  D.addEventListener("close", () => { D.innerHTML = ""; X = null; if (/^#card=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); }); return D;
}
// 📐 the card is as big as the screen has room for, and always whole: beside its facts on a wide or sideways screen, above them on a phone
function sizeUp() {
  if (!D) return; const R = getComputedStyle(document.documentElement), px = (v) => parseFloat(R.getPropertyValue(v)) || 0, w = innerWidth, h = innerHeight - px("--sbc-top") - px("--sbc-lift") - 20;
  const k = h <= 440 ? (h - 28) / 402 : w <= 760 ? Math.min((w - 76) / 280, 1.15, (h - 150) / 402) : Math.min((w - 420) / 280, 2.4, (h - 74) / 402); D.style.setProperty("--cvk", Math.max(0.5, k).toFixed(3));
}
addEventListener("resize", sizeUp);
// the card itself sits in a shadow root: the checklist and the real cards both use .cc
function flip(first) {
  if (!first) X.flip = !X.flip; const m = X.m, club = m.club || { n: "", t: 0, st: 0 }, F = FRAME(club.st || 0), el = $(".cvw-cd"), S = el.firstElementChild.shadowRoot || el.firstElementChild.attachShadow({ mode: "open" });
  S.innerHTML = `<link rel="stylesheet" href="${new URL("card-view.css?v=14", import.meta.url).href}"><style>*{box-sizing:border-box}.p{width:280px;height:402px;transform:scale(var(--cvk));transform-origin:0 0;color:#fff;text-align:left;font:400 16px/1.4 Inter,system-ui,sans-serif;--f1:${F[0]};--f2:${F[1]}}</style><div class="p">${X.flip ? backHtml(m, club) : cardHtml(m, club)}</div>`;
  const fit = () => fitBack(S); smoothIn(S); fit(); if (!X.flip) shine(S); const l = S.querySelector("link"); if (l) l.onload = fit; S.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => e.stopPropagation()));
}
// 📱 tipping the phone: one tap turns it on for every card opened after that
let TIP = false; const touch = () => matchMedia("(pointer:coarse)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches && "DeviceOrientationEvent" in window;
async function tip(b) { b.disabled = true; TIP = await phoneTilt(() => { const r = D && D.open && $(".cvw-cd span"); return r && r.shadowRoot ? r.shadowRoot.querySelector(".cc.sh") : null; }); b.textContent = TIP ? "📱 Tip your phone" : "This phone can't. Drag the card instead."; }
const act = (href, t, cls = "") => `<a class="cvw-b ${cls}" href="${esc(href)}">${t}</a>`, btn = (d, t, cls = "") => `<button type="button" class="cvw-b ${cls}" data-cv="${d}">${t}</button>`;
export async function openCard(m, opt = {}) {
  const f = foilOf(m), me = (X = { m, id: tradeId(m), opt, st: opt.st || null, flip: false, all: false }), club = m.club || {}, sp = !!m.kind;
  dlg(); D.innerHTML = `<button type="button" class="cvw-x" data-cv="x" aria-label="Close">✕</button><div class="cvw-g"><div class="cvw-l"><button type="button" class="cvw-cd" data-cv="flip" aria-label="Flip the card"><span></span></button><p class="cvw-s" style="margin:10px 0 0">${f ? "Drag the card to tilt it. Tap it to flip it." : "Tap the card to flip it"}</p>${f && touch() && !TIP ? btn("tip", "📱 Tilt with my phone") : ""}</div>
    <div><h2 id="cvw-n">${m.kind === "wrap" ? "🧝 Still wrapped" : esc(PRETTY(m))}</h2><p>${m.kind === "wrap" ? "The elves are swapping this one." : esc([sp ? m.set || "" : club.n, m.mint ? "card #" + String(m.mint).padStart(4, "0") : "", sp ? m.when || "" : m.pos || "", f ? f.n + " foil" : ""].filter(Boolean).join(" · "))}</p><div class="cvw-p"></div><div class="cvw-tk"></div><div class="cvw-r cvw-q"></div><div class="cvw-r cvw-o" style="margin-top:12px"></div><div class="cvw-e" role="status"></div><div class="cvw-m"></div><div class="cvw-c"></div><div class="cvw-hh"></div><div class="cvw-tt"></div></div></div>`;
  sizeUp(); flip(true); options(); body(); if (!D.open) D.showModal(); D.scrollTop = 0; $(".cvw-x").focus({ preventScroll: true });
  if (opt.extra) opt.extra($(".cvw-m"));
  if (m.kind === "gift") import("./tickets.mjs?v=6").then((T) => { if (X === me) T.cardPanel($(".cvw-tk"), m, Object.assign({ mine: opt.mine }, opt.ticket)); }).catch(() => {});   // 🎟 a real ticket of yours: send it, gift it or keep it for later
  account().then((a) => { if (X === me) { me.acc = a; options(); talk(); } });
  if (canWant(m)) holders(m).then((H) => { if (X === me) { me.H = H; copies(); } });
  if (me.id && !me.st) again(me);
}
async function again(me) { const o = await story(me.id, me.st && me.st.ok); if (X !== me) return; me.st = o || me.st; me.asked = true; options(); body(); }
const isMine = () => !!(X.opt.mine || (X.acc && X.id && X.acc.cards.has(X.id)));
function body() { rx(); past(); talk(); const s = X.st, p = $(".cvw-p"), h = s && s.ok && s.has; p.innerHTML = !s || !s.ok || s.gift ? "" : s.soon ? "<p>This card isn't settled yet. Its history shows up once it is.</p>" : s.gone ? "<p><b>Retired for good.</b></p>" : `<p>${isMine() ? "✓ It's in your binder." : "Now with <b>" + esc(h ? nm(h.name) : NOBODY) + "</b>."}${s.up ? ` <b>Up for trade</b>${s.x ? ": " + esc(s.x) : ""}.` : ""}</p>`; }
// ---------- everything you can do with it ----------
function options() {
  const { m, id, st } = X, mine = isMine(), s = st && st.ok ? st : null, L = [], t = m.club && Number(m.club.t), swap = id && !["gift", "wrap", "tph"].includes(m.kind) && !(m.tf && !m.tf.lock) && !(m.kind === "hitem" && !m.used);
  if (m.kind === "wrap") { $(".cvw-o").innerHTML = btn("flip", "🔄 Flip it"); return; }
  if (mine && m.kind === "hitem" && !m.used) L.push(act(HOME + "open/", "🎒 Put it in your Hill bag, then you can trade it", "cvw-go"));
  if (mine) { if (swap) L.push(act(HOME + "trade/#up=" + id, "🔁 Put it up for trade", "cvw-go")); if (swap && !m.kind && t && !(X.opt.clubs || []).map(String).includes(String(t))) L.push(act(HOME + "trade/#give=" + id, "🤝 Offer him to his owner")); }
  else { if (s && s.ask) L.push(act(`${HOME}trade/#ask=${s.ask}.${id}`, "🔁 Make an offer", "cvw-go")); if (canWant(m)) L.push(btn("want", "🙌 I want this one", s && s.ask ? "" : "cvw-go")); }
  L.push(btn("flip", "🔄 Flip it")); if (id && s && !s.soon && !s.gift) L.push(btn("share", "🔗 Share this card"), btn("say", "💬 Say something"));
  if (s && s.has && !mine) L.push(act(`${HOME}open/#b${s.has.id}`, `📒 ${esc(s.has.name === "Collector" ? "Their" : s.has.name + "'s")} other cards`));
  if (!m.kind && m.id) L.push(act("https://smallball.club/realstats/#/p/" + m.id, "📊 His real stats")); if (t && (!m.kind || m.game)) L.push(act("https://smallball.club/realstats/#/c/" + t, "🏟 The club"));
  if (m.game) L.push(act("https://smallball.club/realstats/#/g/" + encodeURIComponent(m.game), "📊 Box score")); const g = m.game || (m.best && m.best.g); if (g && !m.kind || m.game) L.push(`<a class="cvw-b" href="https://play.smallball.com/games/${encodeURIComponent(g)}" target="_blank" rel="noopener">📺 Watch ${m.game ? "the" : "his best"} game</a>`);
  const h = L.join(""), o = $(".cvw-o"); if (o.dataset.h !== h) { o.dataset.h = h; o.innerHTML = h; }
}
async function share(b) {
  const u = HOME + "#card=" + X.id, t = `${PRETTY(X.m)} · SmallBall.club Collector Cards`;
  if (navigator.share && matchMedia("(pointer:coarse)").matches) { try { await navigator.share({ title: t, url: u }); } catch (_) {} return; }
  try { await navigator.clipboard.writeText(u); b.textContent = "✓ Link copied"; } catch (_) { $(".cvw-e").textContent = u; }
}
// ---------- other copies ----------
function copies() {
  const C = $(".cvw-c"), H = X.H; if (!H) return; const L = H.list.filter((x) => x.id !== X.id), one = X.m.par === "one" || X.m.par === "glizzy" || /HOLO$|-G$/.test(String(X.m.id));
  if (one || (!L.length && X.id)) { C.innerHTML = one ? "<h3>Copies</h3><p>Only one of these exists.</p>" : ""; return; }
  C.innerHTML = `<h3>${X.id ? "Other copies" : "Who has it"}</h3>${L.length ? `<div class="cvw-r">${L.slice(0, X.all ? 60 : 4).map((x) => `<button type="button" class="cvw-b" data-cv="copy" data-id="${esc(x.id)}">${esc(H.names[x.who] || "Collector")} · ${esc((x.car ? "Career" + (x.p ? " " : "") : "") + (x.p ? PAR[x.p] || "Shiny" : x.car ? "" : "Regular"))}</button>`).join("")}${L.length > 4 ? btn("copies", X.all ? "Show fewer" : `See all ${L.length}`) : ""}</div>` : "<p>Nobody has shown one yet.</p>"}`;
}
// ---------- 🔥 reactions ----------
const mineRx = () => LS.get("sbx-card-rx", {});
function rx() { const s = X.st, Q = $(".cvw-q"), M = mineRx()[X.id] || []; Q.innerHTML = !s || !s.ok || s.soon || !s.rx ? "" : RX.map(([e, n]) => `<button type="button" class="cvw-b cvw-rx" data-cv="rx" data-e="${e}" aria-pressed="${M.includes(e)}" aria-label="${n}, ${s.rx[e] || 0} so far" title="${n}">${e}<b>${s.rx[e] || 0}</b></button>`).join(""); }
async function react(e) {
  const me = X, A = mineRx(), M = A[me.id] || [], on = !M.includes(e), was = Object.assign({}, me.st.rx), put = (L) => { const B = mineRx(); if (L.length) B[me.id] = L; else delete B[me.id]; const K = Object.keys(B); if (K.length > 800) delete B[K[0]]; LS.set("sbx-card-rx", B); };
  const focus = () => { const n = [...D.querySelectorAll("[data-e]")].find((x) => x.dataset.e === e); if (n) n.focus({ preventScroll: true }); };
  put(on ? M.concat(e) : M.filter((x) => x !== e)); me.st.rx = Object.assign({}, was, { [e]: Math.max(0, (was[e] || 0) + (on ? 1 : -1)) }); $(".cvw-e").textContent = ""; rx(); focus();
  const o = await call({ do: "rx", c: me.id, e, on, v: vid() }); if (o && o.ok) me.st.rx = o.rx; else { me.st.rx = was; put(M); } if (X !== me) return; rx(); focus(); if (!(o && o.ok)) $(".cvw-e").textContent = (o && o.error) || OFF;
}
// ---------- 📜 where it came from ----------
function past() {
  const s = X.st, H = $(".cvw-hh"), m = X.m; if (!X.id || m.kind === "gift" || (s && s.soon)) { H.innerHTML = ""; return; }
  if (!s || !s.ok) { H.innerHTML = !X.asked ? "<h3>📜 Card history</h3><p role=\"status\">Looking it up…</p>" : s ? `<h3>📜 Card history</h3><p role="status">Couldn't look it up just now.</p>${btn("retry", "Try again")}` : ""; return; }
  const li = (t, x) => `<li>${x}<br><span class="cvw-s">${esc(when(t))}</span></li>`, b = (n) => `<b>${esc(nm(n))}</b>`, L = [];
  if (!s.known) L.push(li(Date.parse(m.at), "This card was made. We don't have a record of who pulled it."));
  for (const x of s.ev) L.push(li(x.at, x.t === "made" ? "🎁 Dropped in the free cards" : x.t === "grab" ? `🎁 ${b(x.who)} got it from the free cards` : x.t === "elf" ? `🧝 The elves swapped it${x.from != null ? " from " + b(x.from) : ""} to ${b(x.who)}` : x.t === "trade" ? `🔁 Traded${x.from != null ? " from " + b(x.from) : ""} to ${b(x.who)}`
    : x.t === "gone" ? "📚 Turned in for a mini pack and retired for good" : x.src === "early" ? `📒 ${b(x.who)} had it before we started keeping records` : /^keep/.test(x.src) ? `⭐ ${b(x.who)} kept it from a preview pack` : x.src === "gift" ? `🎁 ${b(x.who)} got it as a gift` : `🎴 ${b(x.who)} pulled it${PACK[x.src] ? " from " + PACK[x.src] : ""}`));
  const n = s.ev.filter((x) => /trade|elf/.test(x.t)).length; H.innerHTML = `<h3>📜 Card history</h3><ol class="cvw-h">${L.join("")}</ol>${n || s.gone ? "" : '<p class="cvw-s">It hasn\'t changed hands yet.</p>'}`;
}
// ---------- 💬 what people think ----------
function talk() {
  const s = X.st, T = $(".cvw-tt"); if (!s || !s.ok || s.soon || s.gift || s.gone) { T.innerHTML = ""; return; }
  const was = $(".cvw-f input"), v = was ? was.value : "", f = was && document.activeElement === was, a = X.acc, who = (id) => esc(a && id === a.me ? "You" : nm(s.names[id]));
  T.innerHTML = `<h3>💬 What people think</h3>${s.posts.length ? `<ul class="cvw-t">${s.posts.map((p) => `<li><b>${who(p.who)}</b> ${p.t === "say" ? "" : p.t === "trade" ? "put it up for trade" : "showed it off"}<br>${esc(p.x)}${a && p.who === a.me ? ` <button type="button" class="cvw-b" style="min-height:36px;padding:4px 10px;font-size:15px" data-cv="del" data-id="${esc(p.id)}">Delete</button>` : ""}${p.re.length ? `<ul>${p.re.map((r) => `<li><b>${who(r.who)}</b> ${esc(r.x)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul>` : '<p class="cvw-s">Nothing yet. What do you think of it?</p>'}
    ${a && !a.name ? '<form class="cvw-f" data-nm="1"><input maxlength="20" placeholder="Pick a trading name first" aria-label="Your trading name"><button class="cvw-b cvw-go">Save name</button></form><p class="cvw-s" style="margin-top:6px">Other players see this name on your comments and cards. Then you can write your comment here.</p>' : a ? '<form class="cvw-f"><input maxlength="200" placeholder="Say something about this card" aria-label="Say something about this card"><button class="cvw-b cvw-go">Post</button></form><p class="cvw-s" style="margin-top:6px">It shows here and in the cards feed, with your trading name.</p>' : `<p>${act(HOME + "trade/#mine", "Sign in to comment")}</p>`}<div class="cvw-e cvw-te" role="status"></div>`;
  const i = $(".cvw-f input"); if (i) { i.value = v; if (f) i.focus({ preventScroll: true }); }
}
async function say() {
  const me = X, i = $(".cvw-f input"), b = $(".cvw-f button"), x = i.value.trim(), s = LS.get("sbx-alerts-me", {}); if (!x) return i.focus(); b.disabled = true; $(".cvw-te").textContent = "";
  if ($(".cvw-f").dataset.nm) { const o = await call({ do: "name", x, e: s.e, k: s.k }); if (X !== me) return; b.disabled = false; if (!(o && o.ok)) { $(".cvw-te").textContent = (o && o.error) || OFF; return; } me.acc.name = o.name || x; i.value = ""; talk(); $(".cvw-f input").focus({ preventScroll: true }); return; }
  const o = await call({ do: "post", t: "say", c: me.id, x, e: s.e, k: s.k }); if (X !== me) return; b.disabled = false; if (!(o && o.ok)) { $(".cvw-te").textContent = (o && o.error) || OFF; return; } i.value = ""; await again(me);
}
// ---------- the share link ----------
async function link() { const h = /^#card=(\d+-[0-9a-z]+)$/.exec(location.hash); if (!h) return; const o = await story(h[1]); if (o && o.c) return openCard(o.c, { st: o }); dlg(); D.innerHTML = `<button type="button" class="cvw-x" data-cv="x" aria-label="Close">✕</button><h2 id="cvw-n">Couldn't open that card</h2><p>${o && o.gone ? "It was turned in for a mini pack and retired for good." : "Try the link again in a minute."}</p>`; if (!D.open) D.showModal(); }
addEventListener("hashchange", link); link();

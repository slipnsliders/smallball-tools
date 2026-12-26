// 🚪 The live parts of the Collector Cards front door (cards/index.html): what's waiting for you, the numbers on the doors and the newest
// pulls. Every door is a plain link in the page, so all of them still work if any of this can't be reached.
import { waiting } from "./waiting.mjs?v=6";
import { RELAY as TRADE, moves, withTrades } from "./trades.mjs?v=4";
import { ripFeed, grabFeed, best, cardLine, ago, GIFTS } from "./party/feed.mjs?v=17";
import { build, top, goalClubs } from "./collect.mjs?v=2";
import { cardHtml, smoothIn, esc } from "./card-view.mjs?v=18";
const API = "https://smallball-bot.bamafan425.workers.dev", $ = (s, r = document) => r.querySelector(s), KEY = "sbx-alerts-me", you = $("#you");
const send = (u, body) => fetch(u, { method: "POST", signal: AbortSignal.timeout(20000), headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => null);
const clock = (ms) => new Date(Date.now() + ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const names = (L) => (L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " and " + L[L.length - 1]);
let ME = null, mail = "", timer = 0, last = 0; try { ME = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { /* private window */ }

// ---------- sign in (the same one as the Rip page, the trade forum and SB Alerts) ----------
function signIn(msg, bad) {
  you.innerHTML = `<h2>New here? Start here</h2><ol><li>Sign in with your email. No password.</li><li>Rip your free packs.</li><li>Trade for the men you want.</li></ol>
    <form>${mail ? '<input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6-digit code" aria-label="6-digit code" required><button class="go">Sign in</button>' : '<input name="mail" type="email" autocomplete="email" placeholder="you@gmail.com" aria-label="Your email" required><button class="go">Email me a code</button>'}</form>
    ${msg ? `<p class="sm${bad ? " bad" : ""}" role="status">${esc(msg)}</p>` : ""}<p class="sm">${mail ? '<a href="#" data-back>Use another email</a>' : 'Same sign-in as SB Alerts. Just looking? <a href="open/?practice">Rip practice packs</a>, nothing is saved.'}</p>`;
  const back = $("[data-back]", you); if (back) back.onclick = (e) => { e.preventDefault(); mail = ""; signIn(); };
  $("form", you).onsubmit = async (e) => {
    e.preventDefault(); const v = $("input", you).value.trim(); $("button", you).disabled = true;
    const o = await send(API + "/league/web", mail ? { city: "alerts:", do: "verify", email: mail, code: v } : { city: "alerts:", do: "login", email: v });
    if (!o) return signIn("Couldn't reach SmallBall.club. Try again in a minute.", 1);
    if (!mail) { if (!o.ok) return signIn(o.error || "That didn't work.", 1); mail = v; signIn("Code sent to " + v + "."); return $("input", you).focus(); }
    if (!o.ok || !o.k) return signIn(o.error || "That code didn't work.", 1);
    ME = { e: o.email, k: o.k }; mail = ""; try { localStorage.setItem(KEY, JSON.stringify(ME)); } catch { /* signed in for this visit only */ } mine();
  };
}

// ---------- what's waiting for you ----------
async function mine() {
  if (!ME) return signIn();
  last = Date.now(); clearTimeout(timer);
  const [M, T] = await Promise.all([send(API + "/cards", { do: "me", email: ME.e, k: ME.k }), send(TRADE, { do: "me", e: ME.e, k: ME.k })]);
  if (M && !M.ok && /sign in/i.test(M.error || "")) { ME = null; try { localStorage.setItem(KEY, "null"); } catch { /* fine */ } return signIn(M.error, 1); }
  if (!M || !M.ok) { you.innerHTML = '<h2>Your packs</h2><p>We couldn\'t check your packs just now. They\'re safe, and every button below still works.</p><button class="go" type="button">Try again</button>'; $("button", you).onclick = () => { you.innerHTML = "<p>Checking your packs…</p>"; mine(); }; return; }
  goals(M); earned();
  const W = waiting(M), ok = T && T.ok, offers = ok ? (T.offers || []).filter((o) => o.st === "open" && o.b === T.me).length : 0, cards = ok ? (T.cards || []).length : (M.cards || []).length, li = [];
  if (W.n) li.push(esc(names(W.packs)));
  if (W.next) li.push(`⏳ Next Christmas pack at <b>${clock(W.next)}</b>`);
  if (W.week && W.week.got) li.push(`🗓 Next weekly pack on <b>${new Date(W.week.next).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</b>`);
  if (W.week && W.week.n != null && W.week.n < W.week.need) li.push(`⚾ Play pack: <b>${W.week.n} of ${W.week.need}</b> good matches this week`);
  if (W.prizes) li.push(`🎟 <a href="open/#waiting"><b>${W.prizes} real ticket${W.prizes > 1 ? "s" : ""}</b> to send or gift</a>`);
  if (offers) li.push(`📨 <a href="trade/#offers"><b>${offers} trade offer${offers > 1 ? "s" : ""}</b> to answer</a>`);
  if (W.noClub) li.push('Add your clubs in <a href="../alerts/">SB Alerts</a> to get their packs.');
  const go = W.n || W.prizes ? [W.n ? "open/#mine" : "open/#waiting", W.n ? "Rip them now" : "Send or gift it"] : offers ? ["trade/#offers", "See your offers"] : cards ? ["open/#book", "Open my binder"] : ["open/#mine", "Go to my packs"];
  you.innerHTML = `<h2>${W.n ? `${W.n} pack${W.n > 1 ? "s" : ""} ready to rip` : W.prizes || offers ? "Something's waiting for you" : "You're all caught up"}</h2>${li.length ? "<ul>" + li.map((x) => `<li>${x}</li>`).join("") + "</ul>" : "<p>No packs or offers waiting right now.</p>"}<a class="go" href="${go[0]}">${go[1]}</a>`;
  if (W.n === 1) $(".go", you).textContent = "Rip it now";
  if (W.n || W.next) $("#d-rip").textContent = W.n ? `${W.n} ready for you now` : `Next one at ${clock(W.next)}`;
  $("#d-binder").textContent = cards ? `${cards.toLocaleString("en-US")} card${cards > 1 ? "s" : ""} so far` : "Empty until your first pack";
  if (offers) $("#d-trade").textContent = `${offers} offer${offers > 1 ? "s" : ""} waiting for you`;
  if (W.next) timer = setTimeout(mine, W.next + 4000);
}

// ---------- 🏅 the earned cards door: how many are waiting on the passport page ----------
async function earned() {
  const o = await send(API + "/cards", { do: "earned", email: ME.e, k: ME.k }); if (!o || !o.ok) return; const n = (o.due || []).length, h = Object.keys(o.earn || {}).length;
  if (n) $("#d-earn").innerHTML = `<strong>${n} new</strong> for you to pick up`; else if (h) $("#d-earn").textContent = `${h} earned so far`;
}

// ---------- 🎯 the collections door: the one you follow that's closest to done (or the closest you've started), and ✓ on the checklists ----------
async function goals(M) {
  try {
    const cards = withTrades(M.cards || [], await moves(M.id)), G = (M.track && M.track.g) || [], el = $("#d-goal");
    dispatchEvent(new CustomEvent("sbx-have", { detail: cards.filter((c) => c.kind && c.kind !== "wrap").map((c) => String(c.no || c.id)) }));
    const c = top(await build(cards, [...new Set(cards.map((x) => x.club && String(x.club.t)).filter((t) => (M.clubs || []).map(String).includes(t)))].concat(goalClubs(G))), G, 1)[0];
    if (c && el) { el.innerHTML = `${G.includes(c.id) ? "" : "Closest to done: "}<strong>${esc(c.name)}</strong>, ${c.have} of ${c.total}. ${c.left} to go<span class="gm"><i style="width:${Math.round(c.part * 100)}%"></i></span>`; el.closest("a").href = "collections/#c=" + c.id; }
  } catch { /* the door just keeps its plain words */ }
}

// ---------- the newest pulls: the best card of each of the last few packs. In a shadow root, because this page and the real cards both use .cc ----------
let shown = "";
async function pulls() {
  const o = await ripFeed(); if (!o) return;
  const L = (o.packs || []).filter((p) => p.cards && p.cards.length).slice(0, 4).map((p) => ({ p, c: p.cards.slice().sort((a, b) => best(b) - best(a))[0] })), sec = $("#just"), box = $("#justX");
  if (o.tot && o.tot.packs) $("#d-rips").textContent = `${o.tot.packs.toLocaleString("en-US")} pack${o.tot.packs > 1 ? "s" : ""} ripped so far`;
  sec.hidden = !L.length; if (!L.length || shown === L[0].p.id) return; shown = L[0].p.id;
  const S = box.shadowRoot || box.attachShadow({ mode: "open" });
  S.innerHTML = `<link rel="stylesheet" href="${new URL("card-view.css?v=11", import.meta.url).href}"><style>*{box-sizing:border-box}.g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
    a{color:#efeaff;text-decoration:none;font:15px/1.3 "Space Grotesk",system-ui,sans-serif;min-width:0}a:focus-visible{outline:3px solid #fff;outline-offset:4px}.f{position:relative;max-width:200px;aspect-ratio:280/402;margin-bottom:8px;overflow:hidden;border-radius:10px}.f>div{position:absolute;left:0;top:0;width:280px;height:402px;transform-origin:0 0}
    b{display:block;overflow-wrap:anywhere}.w{color:#cfc6ff}@media(max-width:760px){.g{grid-template-columns:1fr 1fr}.f{max-width:none}}</style>
    <div class="g">${L.map(({ p, c }) => `<a href="${new URL("../rips/", import.meta.url).href}"><div class="f" aria-hidden="true"><div>${cardHtml(c, c.club || p.club || { t: 0, n: "SmallBall", st: 0 })}</div></div><b>${esc(cardLine(c))}</b><span class="w">${esc(p.who)} · ${ago(p.at, o.now)}</span></a>`).join("")}</div>`;
  const RS = new ResizeObserver((E) => E.forEach((x) => { x.target.firstElementChild.style.transform = `scale(${x.target.clientWidth / 280})`; }));
  S.querySelectorAll(".f").forEach((f) => { f.querySelectorAll("a").forEach((a) => a.replaceWith(...a.childNodes)); RS.observe(f); }); smoothIn(S);
}
async function grab() {
  const g = await grabFeed(), C = g && g.on && !g.off && g.cur; if (!C) return;
  const left = C.cards.length - C.got.length; $("#d-grab").textContent = (left > 0 ? `${left} up right now` : "All claimed") + (g.next > g.now ? `, new chase card at ${clock(g.next - g.now)}` : "");
}
if (Date.now() >= GIFTS.to) { const a = $('.more-doors a[href="gifts/"]'); if (a) a.textContent = "🎄 Season of Giving"; }
mine(); pulls(); grab();
setInterval(() => { if (!document.hidden) { pulls(); grab(); } }, 60000);
// back from ripping or trading: look again
const again = () => { if (!document.hidden && ME && Date.now() - last > 15000) mine(); };
document.addEventListener("visibilitychange", again); addEventListener("pageshow", (e) => { if (e.persisted) again(); });

// 💬 The cards feed: show off a pull, say who you're looking for, or put a card up for trade. One feed, shown on the Rip Dashboard
// (docs/rips/) and in Trade talk on the trade page. Benton, Dec 24: "a quick chat that people post and show off their favorite pull so
// far", then "Becomes the main cards feed/trade forum". The posts live in the sbsn-live relay (/trade?feed=1), which reads each card
// from the poster's real binder and runs the words through the bot's filter. Styles: talk.css. Test: node tools/cards-feed-test.mjs
//
//   const F = mount(el, { big, act, mine, signed, posted, more });
//     big(card)   shows a card big (the page's own pop-up)
//     act(body)   optional: the page's own signed-in call to the relay. Left out, the feed signs people in by itself
//     mine()      optional, with act: the page's last do:'me' answer ({ me, name, cards }) or null
//     signed(me)  optional, with act: somebody signed in here just now ({ e, k })
//     more        how many posts to show at first (6)
//     posted()    optional: a new post is up (a for-trade post also puts the card on the board)
//   F.refresh()   look again now        F.stop()   when the element goes away for good
import { esc, cardHtml, smoothIn, RANK, PRETTY } from "./card-view.mjs?v=23";
import { RELAY, tradeId } from "./trades.mjs?v=4";
import { sent } from "./pend.mjs?v=1";
const API = "https://smallball-bot.bamafan425.workers.dev", TRADE = "https://smallball.club/cards/trade/", OFF = "Couldn't reach SmallBall.club. Try again in a minute.";
const KIND = { show: "🔥 Look what I pulled", want: "🔎 Looking for", trade: "🔁 Up for trade", say: "💭 On this card" };
const call = (u, b) => fetch(u, b ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(20000) } : { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") || d; } catch (_) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
const face = (c, w, attr) => `<button type="button" class="ctk-c" style="--w:${w}" ${attr} aria-label="${esc(PRETTY(c) + ", " + ((c.club && c.club.n) || "SmallBall"))}"><span>${cardHtml(c, c.club || { t: 0, n: "SmallBall", st: 0 })}</span></button>`;

export function mount(el, opt = {}) {
  let ME = LS.get("sbx-alerts-me", null), MINE = null, F = null, down = false, kind = "", pick = "", find = "", only = "", shown = opt.more || 6, mail = "", note = "", good = false, reply = "", sig = "", dead = false;
  const open = new Set(), fire = new Set(LS.get("sbx-feed-fire", [])), pics = new Map(), $ = (s) => el.querySelector(s);
  const mine = () => (opt.mine ? opt.mine() : MINE);
  const act = async (b) => {
    if (opt.act) return opt.act(b);
    const o = (await call(RELAY, Object.assign({ e: ME && ME.e, k: ME && ME.k }, b))) || { ok: false, error: OFF };
    if (o.out) { ME = MINE = null; LS.set("sbx-alerts-me", null); } if (o.ok && o.cards) MINE = o; return o;
  };
  el.classList.add("ctk");
  el.innerHTML = `<div class="ctk-new"></div><div class="ctk-top ctk-filt" role="group" aria-label="Show"></div><div class="ctk-list"></div>`;

  // ---------- writing a post: sign in → pick a name → pick a card → say something ----------
  const cardsOf = () => { const M = mine(); return ((M && M.cards) || []).filter((c) => !c.limbo && c.kind !== "wrap" && c.kind !== "tph" && !(kind === "trade" && c.no)).sort((a, b) => RANK(b) - RANK(a)); };
  const idOf = (c) => c.cid || tradeId(c);
  function drawNew(focus) {
    const M = mine(), N = $(".ctk-new"), err = `<div class="${good ? "" : "ctk-err"}" role="status">${esc(note)}</div>`, shut = '<button type="button" class="ctk-b" data-tk="shut">Cancel</button>', box = (h, b) => `<div class="ctk-box"><h3>${h}</h3>${b}</div>`;
    let h = "";
    if (F && F.talkOff) h = '<p class="ctk-sm">The cards feed is closed right now.</p>';
    else if (F && F.off) h = '<p class="ctk-sm">Posting and trading are paused right now. Your cards are safe.</p>';
    else if (!kind) h = `<div class="ctk-top"><button type="button" class="ctk-b ctk-go one-main" data-tk="new" data-tkid="show">🔥 Show off a pull</button><button type="button" class="ctk-b" data-tk="new" data-tkid="want">🔎 Looking for a card</button><button type="button" class="ctk-b" data-tk="new" data-tkid="trade">🔁 Put one up for trade</button></div>${err}`;
    else if (!M && ME && !opt.act) h = box("One moment", `<p>${note ? "" : "Opening your binder…"}</p>${note ? err + `<div class="ctk-row"><button type="button" class="ctk-b ctk-go" data-tk="new" data-tkid="${kind}">Try again</button>${shut}</div>` : ""}`);
    else if (!M) h = box("Sign in first", mail ? `<form data-tk="code"><p>We sent a 6-digit code to ${esc(mail)}.</p><div class="ctk-row"><input inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="6-digit code" aria-label="6-digit code"><button class="ctk-b ctk-go">Sign in</button>${shut}</div>${err}</form>`
      : `<form data-tk="mail"><p>Use the same email as your binder. It's never shown to anyone.</p><div class="ctk-row"><input type="email" autocomplete="email" placeholder="you@gmail.com" aria-label="Your email"><button class="ctk-b ctk-go">Email me a code</button>${shut}</div>${err}</form>`);
    else if (!M.name) h = box("Pick your trading name", `<form data-tk="name"><p>Other collectors see this name on your posts and cards.</p><div class="ctk-row"><input maxlength="20" placeholder="Your SmallBall name" aria-label="Your trading name"><button class="ctk-b ctk-go">Save name</button>${shut}</div>${err}</form>`);
    else if (kind === "reply") h = "";
    else {
      const C = kind === "want" ? [] : cardsOf(), q = find.trim().toLowerCase(), L = C.filter((c) => !q || [PRETTY(c), c.pos, c.club && c.club.n].join(" ").toLowerCase().includes(q)).slice(0, 40);
      if (kind !== "want" && !C.length) h = box("You need a card first", `<p>${kind === "trade" ? "None of your cards can be traded yet." : "Your binder is empty."} Rip a free pack and come back.</p><div class="ctk-row"><a class="ctk-b ctk-go" href="https://smallball.club/cards/open/">Rip a pack</a>${shut}</div>`);
      else {
        if (kind !== "want" && !C.some((c) => idOf(c) === pick)) pick = idOf(C[0]);
        h = box({ show: "Your favorite pull so far", want: "Who are you looking for?", trade: "Which card would you trade?" }[kind], `<form data-tk="post">${kind === "want" ? "" : `${C.length > 8 ? `<input type="search" class="ctk-find" value="${esc(find)}" placeholder="Find a card by man or club" aria-label="Find a card">` : ""}<div class="ctk-pick">${L.map((c) => face(c, 104, `data-tk="pick" data-tkid="${esc(idOf(c))}" aria-pressed="${idOf(c) === pick}"`)).join("") || '<p class="ctk-sm">No cards match.</p>'}</div>`}
          <textarea rows="2" maxlength="${kind === "trade" ? 80 : 280}" aria-label="Your words" placeholder="${{ show: "Say something about it, or just post the card", want: "Any Teton Powder Pigs. I have two golds to swap.", trade: "What would you like for this card?" }[kind]}">${esc(words)}</textarea>
          <div class="ctk-row"><button class="ctk-b ctk-go one-main">Post it</button>${shut}<span class="ctk-sm">${kind === "trade" ? "It stays in your binder until you accept an offer." : ""}</span></div>${err}</form>`);
      }
    }
    const pk = $(".ctk-pick"), x = pk && pk.scrollLeft; N.innerHTML = h; if (x && $(".ctk-pick")) $(".ctk-pick").scrollLeft = x; smoothIn(N);
    if (focus) { const i = N.querySelector(focus === true ? "input:not([type=search]),textarea" : focus); if (i) { i.focus({ preventScroll: true }); if (i.type === "search") i.setSelectionRange(i.value.length, i.value.length); } }
  }
  let words = "";
  async function start(k) {
    kind = k; note = ""; good = false; if (k !== "reply") { pick = find = words = ""; } if (!opt.act && !ME) ME = LS.get("sbx-alerts-me", null);   // signed in on another tab since
    drawNew(true); if (!mine() && (ME || opt.act)) { const o = await act({ do: "me" }); if (!o.ok && !o.out) note = o.error || OFF; else if (o.out && ME) note = o.error || ""; if (mine()) { sig = ""; drawList(); } drawNew(true); ready(); }
  }
  const ready = () => { if (kind === "reply" && mine() && mine().name) { kind = ""; drawNew(); sig = ""; drawList(); const i = $(`[data-tk=reply] input`); if (i) i.focus(); } };
  const signed = () => { const M = mine(); if (M && M.name) return true; start("reply").then(() => { const b = $(".ctk-new"); if (kind) b.scrollIntoView({ block: "center" }); }); return false; };   // a reply or a 🔥 needs a name too

  // ---------- the posts ----------
  function drawFilt() {
    const n = {}; for (const p of (F && F.posts) || []) if (p.t) n[p.t] = (n[p.t] || 0) + 1; if (only && !n[only]) only = "";
    $(".ctk-filt").innerHTML = Object.keys(n).length < 2 ? "" : [["", "Everything"], ["show", "🔥 Pulls"], ["want", "🔎 Looking for"], ["trade", "🔁 For trade"], ["say", "💭 Comments"]].filter(([k]) => !k || n[k]).map(([k, l]) => `<button type="button" class="ctk-b ctk-f" data-tk="only" data-tkid="${k}" aria-pressed="${k === only}">${l}</button>`).join("");
  }
  function drawList() {
    const M = mine(), me = M && M.me, nm = (id) => (id === me ? "You" : (F && F.names[id]) || "Collector"), B = $(".ctk-list");
    const L = ((F && F.posts) || []).filter((p) => !only || p.t === only), s = JSON.stringify([L.slice(0, shown).map((p) => [p.id, p.up, p.re.length, p.lk, p.gone, p.ask, open.has(p.id), fire.has(p.id)]), L.length, me, reply, down, F && F.names, F && F.talkOff, Math.floor(Date.now() / 6e4)]);
    if (s === sig) return; sig = s;
    const typing = $("[data-tk=reply] input"), had = typing ? [typing.value, document.activeElement === typing, typing.selectionStart] : null;
    const del = (p, r) => `<button type="button" class="ctk-l" data-tk="del" data-tkid="${p.id}"${r ? ` data-tkr="${r.id}"` : ""}>Delete</button>`;
    pics.clear(); const w = el.clientWidth < 560 ? 104 : 132;
    B.innerHTML = !F ? `<p class="ctk-sm">${down ? "The feed didn't answer. Trying again…" : "Loading the feed…"}</p>` : F.talkOff ? "" : !L.length ? '<p class="ctk-sm">No posts yet. Show everyone your favorite pull so far.</p>' : L.slice(0, shown).map((p) => {
      const own = p.who === me, all = open.has(p.id) || p.re.length < 4, R = all ? p.re : p.re.slice(-2); if (p.c) pics.set(p.id, p.c);
      return `<article class="ctk-p">${p.c ? face(p.c, w, `data-tk="big" data-tkid="${p.id}"`) : ""}<div><div class="ctk-who">${esc(nm(p.who))} <span>${ago(p.at)}</span></div>${KIND[p.t] ? `<span class="ctk-tag">${KIND[p.t]}${p.c ? ": " + esc(PRETTY(p.c)) : ""}</span>` : ""}${p.x ? `<div class="ctk-say">${esc(p.x)}</div>` : ""}
        ${p.gone ? '<div class="ctk-sm">This card has moved on to another binder.</div>' : ""}<div class="ctk-act"><button type="button" class="ctk-b ctk-fire" data-tk="fire" data-tkid="${p.id}" aria-pressed="${fire.has(p.id)}" aria-label="Fire, ${p.lk || 0} so far">🔥 ${p.lk || 0}</button><button type="button" class="ctk-b" data-tk="re" data-tkid="${p.id}">💬 Reply</button>${p.ask && !own ? `<a class="ctk-b" href="${TRADE}#ask=${p.who}.${esc(p.cid)}">🔁 Make an offer</a>` : ""}${own ? del(p) : ""}</div>
        ${all ? "" : `<button type="button" class="ctk-l" data-tk="all" data-tkid="${p.id}">See all ${p.re.length} replies</button>`}${R.map((r) => `<div class="ctk-re"><b>${esc(nm(r.who))}</b> <span class="ctk-sm">${ago(r.at)}</span>${r.who === me ? del(p, r) : ""}<div>${esc(r.x)}</div></div>`).join("")}
        ${reply === p.id ? `<form data-tk="reply" data-tkid="${p.id}"><div class="ctk-row"><input maxlength="200" placeholder="Reply to ${esc(nm(p.who))}" aria-label="Your reply"><button class="ctk-b ctk-go">Reply</button></div><div class="ctk-err" role="status"></div></form>` : ""}</div></article>`; }).join("") + (L.length > shown ? '<button type="button" class="ctk-b" data-tk="more" style="width:100%">Show more posts</button>' : "");
    smoothIn(B); const i = $("[data-tk=reply] input"); if (i && had) { i.value = had[0]; if (had[1]) { i.focus({ preventScroll: true }); i.setSelectionRange(had[2], had[2]); } }
  }
  let turn = 0;
  async function refresh(fresh) {
    const n = ++turn, o = await call(RELAY + "?feed=1" + (fresh ? "&now=" + Date.now() : "")); if (n !== turn || dead) return;   // a newer look is on its way
    down = !(o && o.ok); if (!down) { const was = F && [F.off, F.talkOff].join(); F = o; if (was !== [o.off, o.talkOff].join() && !(kind && was != null && !o.off && !o.talkOff)) drawNew(); } drawFilt(); drawList();
  }

  // ---------- taps ----------
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-tk]"); if (!b || b.tagName !== "BUTTON") return; const k = b.dataset.tk, id = b.dataset.tkid;
    if (k === "new") return start(id);
    if (k === "shut") { kind = note = mail = ""; sent.clear(); reply = ""; drawNew(); sig = ""; return drawList(); }
    if (k === "pick") { pick = id; el.querySelectorAll("[data-tk=pick]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tkid === pick)); return; }
    if (k === "only") { only = id; shown = opt.more || 6; drawFilt(); drawList(); const n = $(".ctk-f[aria-pressed=true]"); if (n) n.focus(); return; }
    if (k === "more") { shown += 10; return drawList(); }
    if (k === "all") { open.add(id); return drawList(); }
    if (k === "big") { if (opt.big && pics.has(id)) opt.big(pics.get(id)); return; }
    if (k === "re") { reply = reply === id ? "" : id; if (reply && !signed()) return; drawList(); const i = $("[data-tk=reply] input"); if (i) i.focus(); return; }
    if (k === "fire") {
      if (!signed()) return; const p = F.posts.find((x) => x.id === id), on = !fire.has(id); if (!p) return; b.disabled = true; const o = await act({ do: "like", id, on }); b.disabled = false; if (!o.ok) { b.title = o.error || OFF; return; }
      if (on) fire.add(id); else fire.delete(id); LS.set("sbx-feed-fire", [...fire].slice(-300)); p.lk = o.lk; drawList(); const n = el.querySelector(`[data-tk=fire][data-tkid="${id}"]`); if (n) n.focus({ preventScroll: true }); return;
    }
    if (k === "del") { if (b.textContent !== "Tap again to delete") { b.textContent = "Tap again to delete"; return; } b.disabled = true; const o = await act({ do: "del", id, r: b.dataset.tkr }); if (o.ok) return refresh(true); b.disabled = false; b.textContent = o.error || OFF; }
  });
  el.addEventListener("input", (e) => { if (e.target.tagName === "TEXTAREA") words = e.target.value; else if (e.target.classList.contains("ctk-find")) { find = e.target.value; drawNew(".ctk-find"); } });
  el.addEventListener("submit", async (e) => {
    e.preventDefault(); e.stopPropagation(); const f = e.target, k = f.dataset.tk, i = f.querySelector("input:not([type=search]),textarea"), x = i ? i.value.trim() : "", b = f.querySelector("button.ctk-go"), er = f.querySelector(".ctk-err,[role=status]"); if (b.disabled || (!x && k !== "post")) return;
    const fail = (t) => { b.disabled = false; er.className = "ctk-err"; er.textContent = t || OFF; }; b.disabled = true; er.textContent = "";
    if (k === "mail") { const o = await call(API + "/league/web", { city: "alerts:", do: "login", email: x }); if (!o || !o.ok) return fail(o && o.error); mail = x; sent.set(x, kind); note = ""; return drawNew(true); }
    if (k === "code") { const o = await call(API + "/league/web", { city: "alerts:", do: "verify", email: mail, code: x }); if (!o || !o.ok || !o.k) { if (sent.over(o && o.error)) { mail = ""; note = o.error; return drawNew(true); } return fail((o && o.error) || "That code didn't work."); } ME = { e: o.email, k: o.k }; LS.set("sbx-alerts-me", ME); mail = ""; sent.clear(); if (opt.signed) opt.signed(ME); const was = kind; return start(was); }
    if (k === "name") { const o = await act({ do: "name", x }); if (!o.ok) return fail(o.error); note = ""; drawNew(true); sig = ""; drawList(); return ready(); }
    if (k === "reply") { const o = await act({ do: "reply", id: f.dataset.tkid, x }); if (!o.ok) return fail(o.error); reply = ""; open.add(f.dataset.tkid); i.value = ""; return refresh(true); }
    if (k === "post") {
      if (kind === "want" && !x) return fail("Say who you're looking for."); const o = await act(Object.assign({ do: "post", t: kind, x }, kind === "want" ? {} : { c: pick })); if (!o.ok) return fail(o.error);
      kind = words = only = ""; note = "Posted!"; good = true; drawNew(); await refresh(true); if (opt.posted) opt.posted(); setTimeout(() => { if (note === "Posted!") { note = ""; good = false; if (!kind) drawNew(); } }, 6000);
    }
  });
  if (!ME && (mail = sent.get())) kind = sent.at();   // back from looking the code up: the code box is still open
  drawNew(); drawList(); refresh(); if (kind) setTimeout(() => $(".ctk-new").scrollIntoView({ block: "center" }), 300);
  if (!opt.act && ME) act({ do: "me" }).then(() => { sig = ""; drawList(); });   // which posts are yours
  const T = setInterval(() => { if (!document.hidden && el.isConnected) refresh(); }, 15000);
  return { refresh, stop() { dead = true; clearInterval(T); } };
}

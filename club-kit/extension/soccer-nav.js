// ⚽🧭 Baseball's menu and bottom chips on the soccer page (Benton, Jan 1 2027: "navigation menu needs to be the same … Floating chips should be
// similar … Same as baseball just soccerized"). In both kits. kit.js never runs on /soccer, so this file stands alone.
// Menu: My SmallBall · Teams · Training · Matches · Leagues · Community · Shop · SmallBall.club ▾, with baseball's drop-downs (a mouse opens them,
// ↓ on the keyboard too); a click on the word still goes where SmallBall sends it. Phones: one ☰ MENU button. Under the menu: club tabs, season clock, 🌙.
// Chips, bottom right: 📺 Watch Together (or 🔴 SBSN LIVE), 💬 Chat (soccer's own chat), ⚽ Cup. Bottom left: 🧰 Club Kit, 📝 Feedback. They share
// baseball's chip choices (sbx-chips), plus hide.cup. A line is only here if its page is real: no soccer Due Up, ClipBoard page or tournaments yet.
// The Cup chip charges too (Benton, Jan 2): every club you may charge, tap, confirm. That goes to the ladder, never to SmallBall, and never starts a match.
// READ ONLY on SmallBall, with one exception you press yourself: Send in the chat. Chips never sit on a match or a training field.
// Soccer and baseball club numbers overlap: nothing here may read or write a baseball club's store.
// Off: 🧰 Club Kit on the soccer page (sbx-soc-menu / sbx-soc-chips = "off"), or sbx-features socnav / socchips = false.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-socnav")) return; root.setAttribute("data-sbx-socnav", "");
  const RAW = "https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/", BOT = "https://smallball-bot.bamafan425.workers.dev/live", SITE = "https://smallball.club/";
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} };
  const jget = (k) => { try { const v = JSON.parse(get(k) || "null"); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; } };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const $ = (id) => document.getElementById(id), num = (v) => Number(v) || 0;
  const feat = (k) => jget("sbx-features")[k] !== false && ![].concat(jget("sbx-sport").off || []).includes(k);   // the switch in kit.js, or "off" for everyone in docs/soccer/flip.json
  const menuOn = () => get("sbx-soc-menu") !== "off" && feat("socnav"), chipsOn = () => get("sbx-soc-chips") !== "off" && feat("socchips");
  const homes = () => !!root.hasAttribute("data-sbx-shmon") && feat("socmy");   // soccer-home.js is here and its My SmallBall is on
  const logs = () => root.hasAttribute("data-sbx-slogon") && feat("soclog");   // soccer-log.js is here: without it the Training Log's lines stay out of the menu
  const tix = () => root.hasAttribute("data-sbx-stixon") && feat("soctix");   // soccer-tickets.js is here
  const chips = () => { const o = jget("sbx-chips"); return { hide: o.hide && typeof o.hide === "object" ? o.hide : {}, pos: /^(br|bl|tr|tl)$/.test(o.pos) ? o.pos : "br" }; };
  const chipOn = (k) => !chips().hide[k], phone = () => innerWidth <= 700;
  const colour = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#416d43");

  // ── reading ──
  const C = {};
  async function read(p, keep) {
    const c = C[p]; if (c && Date.now() - c.at < keep) return c.v;
    const r = await fetch(location.origin + "/soccer/api" + p, { credentials: "same-origin", signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status));
    const v = await r.json(); C[p] = { at: Date.now(), v }; return v;
  }
  let ME = null, CLUB = {}, SEASON = null, CUP = null, LIVE = false, MENUS = null;
  const at = {}, due = (k, ms) => { if (Date.now() - (at[k] || 0) < ms) return false; at[k] = Date.now(); return true; };
  const signed = () => !!(ME && ME.login && ME.allowed !== false), clubs = () => (signed() && Array.isArray(ME.clubs) ? ME.clubs : []);
  const mine = (id) => clubs().some((c) => String(c.club_id) === String(id)), cur = () => $("pickclub")?.value || (clubs()[0] ? String(clubs()[0].club_id) : "");
  const out = (u) => fetch(u, { cache: "no-cache", credentials: "omit" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  function load() {
    if (document.hidden) return;
    if (due("me", ME ? 3e5 : 3e4)) read("/me", 2e4).then((v) => { ME = v; draw(); }).catch(() => {});
    if (signed() && due("season", SEASON ? 6e5 : 6e4)) read("/season", 3e5).then((v) => { SEASON = v && v.season; draw(); }).catch(() => {});
    if (menuOn()) siteMenus();   // ready before the first time it drops down
    if (due("cup", 12e4)) out(RAW + "cup/board.json").then((v) => { if (v && v.rules) { CUP = v; draw(); } });
    if (due("live", 12e4)) out(BOT).then((v) => { if (v) { LIVE = v.live === true; draw(); } });
  }
  async function teams() {   // stars and TP of your own clubs, for the Teams and Training menus
    await Promise.all(clubs().slice(0, 15).map(async (c) => {
      try { const v = await read("/clubs/" + num(c.club_id), 6e4), m = v.men || []; CLUB[c.club_id] = { stars: num(v.club.stars), tp: m.length ? Math.round(m.reduce((t, x) => t + Math.max(0, Math.min(100, num(x.tp))), 0) / m.length) : null }; } catch (_) {}
    }));
  }
  function siteMenus() {   // the same list (and the same 24-hour copy) as SmallBall.club ▾ in baseball
    if (!MENUS) { const c = jget("sbx-menus2"); if (Array.isArray(c.menus) && c.menus.length) MENUS = c; }
    if (!(MENUS && Date.now() - (MENUS.at || 0) < 864e5) && due("menus", 6e4)) out(RAW + "assets/menus.json").then((d) => { if (d && Array.isArray(d.menus) && d.menus.length) { MENUS = { at: Date.now(), menus: d.menus }; put("sbx-menus2", JSON.stringify(MENUS)); } });
    return (MENUS && MENUS.menus) || ["Play:play/", "Watch:live/", "Stats:stats/", "Community:forums/", "Club Kit:club-kit/"].map((x) => ({ label: x.split(":")[0], home: x.split(":")[1], groups: [] }));
  }

  // ── Keep the Cup ── the public board only. Whether you may charge is the ladder's call, on the club's page (soccer-cup.js) or smallball.club/cup.
  const when = (t) => new Date(t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), clock = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  // One-tap charges on the chip: the ladder itself says who you may charge, through the sign-in Hill charges use (sbx-al). One charge at a time, two taps.
  const CUPAPI = "https://smallball-bot.bamafan425.workers.dev/cup/web", linked = () => { const o = jget("sbx-al"); return o.e && o.k ? o : null; };
  let YOU = null, youAt = 0, youBad = false, asking = false, sure = "", busy = false, said = null;
  const plain = (s) => String(s || "").replace(/^[✅❌]\s*/, "").replace(/<t:(\d+):\w>/g, (_, n) => clock(n * 1000)).replace(/<@\d+>/g, "you").replace(/\*\*|^-# /gm, "").trim();
  async function ladder(body) {
    const L = linked(); if (!L) return null;
    try { const r = await fetch(CUPAPI, { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, email: L.e, k: L.k }), signal: AbortSignal.timeout(60000) }), v = await r.json(); if (v && v.signin) { put("sbx-al", null); YOU = null; } return v; } catch (_) { return null; }
  }
  async function who() {   // only while the card is open, at most once a minute
    if (asking || busy || !linked() || Date.now() - youAt < 6e4) return; youAt = Date.now(); asking = true;
    const r = await ladder({ do: "me" }); asking = false; if (busy) return; youBad = !(r && r.ok && r.state); YOU = youBad ? null : r.state; draw();
  }
  async function charge(no) {
    if (busy) return; busy = true; draw(); const r = await ladder({ do: "charge", no }); busy = false; sure = "";
    if (r && r.state) { YOU = r.state; youAt = Date.now(); } else youAt = 0;
    said = r && r.ok ? { ok: true, no } : { no, text: r ? plain(r.error) || "That didn't work. Try again." : "No answer yet. Look at the ladder before you charge again: it may already be in." };
    if (r && r.ok) { at.cup = 0; load(); } window.dispatchEvent(new Event("sbx-cup-charged")); draw();
  }
  function tapped(v) {   // a button in the Cup card
    const [act, no, me] = v.split("|");
    if (act === "ask") { sure = no; said = null; } if (act === "no") { sure = ""; said = null; } if (act === "yes") { charge(no); return; }
    if (act === "go") { card = ""; said = null; if (me) as(me, "#/club/" + no); else location.hash = "#/club/" + no; }
    draw(); $("sbx-sn-live")?.querySelector(act === "ask" ? '[data-cc^="yes|"],.tq-box a' : '[data-cc^="ask|"]')?.focus({ preventScroll: true });
  }
  function picks(c, me, up, need) {   // what a club of yours can do right now, in the chip's card
    const no = String(c.club_id), cc = (act, t, cls) => '<button type="button" class="' + (cls || "tq-go") + '" data-cc="' + esc(act) + '"' + (busy ? " disabled" : "") + ">" + t + "</button>", web = '<a class="tq-go" href="' + SITE + 'cup/#me" target="_blank" rel="noopener">⚔️ Charge on the website</a>';
    const box = (t, b, ok) => '<div class="tq-box' + (ok ? " tq-ok" : "") + '"><div>' + t + "</div>" + (b ? '<div class="tq-bs">' + b + "</div>" : "") + "</div>";
    const on = !!linked(), you = YOU && YOU.me && String(YOU.me.no) === no ? YOU : null, o = you && you.open;
    if (o && o.status === "Open") { const i = o.mine || o.type === "Final"; return box((said && said.ok ? "✅ <b>Charge is in!</b><br>" : "") + (i ? "Start it by " + esc(clock(o.by)) + " against " + esc(o.club) + ". You need " + need(o.need) + ". On their page, press <b>Play an exhibition</b>." : esc(o.club) + " charged you. They start it by " + esc(clock(o.by)) + "."), cc("go|" + num(o.no) + "|" + num(no), i ? "▶ Go to the match" : "Their club"), i); }
    if (said && said.ok) return box("✅ <b>Charge is in!</b><br>On their page, press <b>Play an exhibition</b>.", cc("go|" + num(said.no) + "|" + num(no), "▶ Go to the match"), true);
    if (on && !YOU && !youBad) return '<div class="tq-sm">Asking the ladder who is free…</div>';
    const L = you ? you.targets || [] : up; let h = "";
    if (!L.length) return you && you.why ? '<div class="tq-sm">' + esc(plain(you.why)) + "</div>" : me.rank === 0 ? '<div class="tq-sm">Everyone is coming for you.</div>' : "";
    for (const t of L) {
      const id = String(num(t.no)), cup_ = num(t.rank) === 0;
      if (sure !== id) { h += '<div class="tq-l tq-tg"><span>' + (cup_ ? "🏆" : "⬆️") + " <b>" + esc(t.club) + "</b><small>" + (cup_ ? "holds the Cup" : "is #" + num(t.rank)) + (you ? " · " + need(t.need) : "") + "</small></span>" + cc("ask|" + id, "⚔️ Charge") + "</div>"; continue; }
      h += !on ? box("<b>One time only: link your SB Alerts sign-in.</b><br>Sign in with your email, then come back to soccer and charge right here.", '<a class="tq-go" href="' + SITE + 'alerts/#kit=1">🔗 Link it</a>' + cc("no", "Not now", "tq-x")) :
        !you ? box(youBad ? "The ladder didn't answer. Try again in a minute, or charge on the website." : "Your SB Alerts sign-in isn't this club's owner on the ladder. Charge on the website, or link the two there.", web + cc("no", "Cancel", "tq-x")) :
        box("<b>Charge " + esc(t.club) + "?</b><br>" + (num(t.need) > 1 ? "Win by " + num(t.need) + " or more" : "Any win") + " takes " + (cup_ ? "the Cup" : "#" + num(t.rank)) + ". You have " + (num(CUP.rules.hours) > 1 ? num(CUP.rules.hours) + " hours" : "an hour") + " to start the match.", cc("yes|" + id, busy ? "Charging…" : "⚔️ Charge") + cc("no", "Cancel", "tq-x"));
    }
    return h + (said && !said.ok ? box(esc(said.text), cc("no", "OK", "tq-x")) : "");
  }
  function cup(tap) {   // tap: the chip's card, with the charge buttons. Without it (My SmallBall) a button only opens their page
    const B = CUP; if (!B || B.phase === "closed") return null;
    const spots = [B.holder ? { ...B.holder, rank: 0 } : null, ...(B.ladder || [])].filter(Boolean), at_ = (r) => (r === 0 ? "holds the Cup" : "is #" + num(r)), need = (n) => (n > 1 ? "win by " + num(n) + " or more" : "any win");
    const rows = [], go = (h, t) => '<a class="tq-go" href="' + esc(h) + '"' + (/^#/.test(h) ? "" : ' target="_blank" rel="noopener"') + ">" + t + "</a>", row = (t, b) => rows.push('<div class="tq-l"><span>' + t + "</span>" + (b || "") + "</div>");
    let n = 0;
    if (B.phase !== "open") {
      const inn = clubs().filter((c) => [...(B.signups || []), ...spots].some((s) => String(s.no) === String(c.club_id)));
      const k = (B.signups || []).length; row(k === 1 ? "One club is in. The next one to sign up plays them for the Cup." : "Sign-ups are open. The first two clubs in play for the first Cup, right away.");   // no blind draw (Benton, Jan 1)
      if (inn.length) inn.forEach((c) => row("<b>" + esc(c.name) + "</b> is in.")); else if (B.phase === "signup") row("None of your clubs is signed up yet.", go(SITE + "cup/" + (cur() ? "?club=" + num(cur()) : "") + "#me", "Sign up"));
      return { n, rows, sign: B.phase === "signup" && !inn.length };
    }
    for (const c of clubs()) {
      const no = String(c.club_id), me = spots.find((s) => String(s.no) === no); if (!me) continue;
      const x = (B.charges || []).find((q) => q.status === "Open" && (String(q.ch.no) === no || String(q.df.no) === no));
      if (x && !(tap && YOU && YOU.open && YOU.me && String(YOU.me.no) === no)) { const i = String(x.ch.no) === no, them = i ? x.df : x.ch; n++; row("<b>" + esc(c.name) + "</b> " + at_(me.rank) + "<br>" + (x.type === "Final" ? "Your match for the first Cup is against " + esc(them.club) + ". Either of you starts it by " + esc(when(x.by)) : i ? "You charged " + esc(them.club) + ": " + need(x.need) + ". Start it by " + esc(clock(x.by)) : esc(them.club) + " charged you. They start it by " + esc(clock(x.by))), go("#/club/" + num(them.no), i || x.type === "Final" ? "▶ Play" : "Their club")); continue; }
      const up = me.rank === 0 ? [] : spots.filter((s) => (s.rank === 0 ? me.rank <= num(B.openTo) : me.rank > s.rank && me.rank - s.rank <= num(B.rules.reach)));
      if (tap) { row("<b>" + esc(c.name) + "</b> " + at_(me.rank)); rows.push(picks(c, me, up, need)); continue; }
      const best = up[0]; row("<b>" + esc(c.name) + "</b> " + at_(me.rank) + (best ? "<br>In reach: " + esc(best.club) + (best.rank === 0 ? ", holding the Cup" : " at #" + num(best.rank)) : me.rank === 0 ? "<br>Everyone is coming for you." : ""), best ? go("#/club/" + num(best.no), "⚔️ Charge") : "");
    }
    if (!rows.length) { row(B.holder ? "<b>" + esc(B.holder.club) + "</b> holds the Cup." : "Nobody holds the Cup yet."); row("None of your clubs is on the ladder.", go(SITE + "cup/" + (cur() ? "?club=" + num(cur()) : "") + "#me", "Sign up")); }
    return { n, rows, sign: false };
  }

  // ── the menus ──
  const it = (h, ic, t, more, cls) => '<a role="menuitem" href="' + esc(h) + '"' + (/^(#|\/soccer)/.test(h) ? "" : ' target="_blank" rel="noopener"') + (cls ? ' class="' + cls + '"' : "") + '><span class="tq-ic">' + ic + '</span><span class="tq-nm">' + esc(t) + "</span>" + (more || "") + "</a>";
  const nd = (act, ic, t, more) => '<a role="menuitem" href="#/' + act.split("|")[0] + '" data-nd="' + esc(act) + '"><span class="tq-ic">' + ic + '</span><span class="tq-nm">' + esc(t) + "</span>" + (more || "") + "</a>";
  const tp = (t) => '<span class="tq-tp">' + esc(t) + "</span>", bd = (n) => (n ? '<span class="tq-b">' + num(n) + "</span>" : ""), hd = (t) => '<div class="tq-hd">' + t + "</div>";
  function club(c, train) {
    const d = CLUB[c.club_id] || {}, k = c.kit || {}, id = num(c.club_id);
    return '<a role="menuitem" href="' + (train ? "#/training" : "#/club/" + id) + '"' + (train ? ' data-tr="' + id + '"' : "") + (String(id) === cur() ? ' class="tq-on"' : "") + '><span class="tq-lg" style="background:linear-gradient(135deg,' + colour(k.shirt) + " 62%," + colour(k.shorts) + ' 62%)">' + esc(String(c.letters || "").slice(0, 3)) + '</span><span class="tq-nm">' + esc(c.name) + "</span>" +
      (d.stars ? '<span class="tq-st">' + d.stars + "★</span>" : "") + (d.tp == null ? "" : '<span class="tq-tp' + (d.tp >= 99 ? ' tq-rd" title="Every man has his full TP">⚡ ' + (train ? "ready" : d.tp + "%") : '" title="Team TP">' + d.tp + "%") + "</span>") + "</a>";
  }
  function html(k, flat) {
    const own = clubs(), x = cup(), cupTag = x ? (x.n ? bd(x.n) : x.sign ? tp("Sign-ups open") : "") : "";
    if (k === "my") return (homes() && signed() ? it("#/my", "⚽", "My SmallBall", tp("Soccer")) + it("#/my/due", "⚡", "Due up", x && x.n ? bd(x.n) : "") : "") + (ME && ME.nick ? it("#/owner/" + encodeURIComponent(ME.nick), "👤", "My owner page", tp("Achievements")) : "") + it("/#/my", "⚾", "My SmallBall", tp("Baseball")) + it("/#/chat/pm", "✉️", "Messages") + it("/#/my/kit", "🧰", "My Club Kit");
    if (k === "club") return '<div class="tq-sx"><input type="search" data-ndq placeholder="🔎 Find any club by name or ID" aria-label="Find a soccer club" autocomplete="off" spellcheck="false"></div><div class="tq-sxr" hidden></div>' + (own.length ? hd("Your soccer clubs") + own.map((c) => club(c)).join("") + "<hr>" : "") + it("#/clubs", "🔭", "All clubs", tp("every club")) + (signed() && own.length < (num(ME.max_clubs) || 3) ? it("#/new", "➕", "Start a club", tp(own.length + " of " + (num(ME.max_clubs) || 3))) : "");
    if (k === "training") return (own.length ? (flat ? hd("🏋️ Train a club") + own.map((c) => club(c, 1)).join("") + "<hr>" : '<div class="tq-sub">' + it("#/training", "🏋️", "Train", own.length > 1 ? '<span class="tq-r">›</span>' : "") + (own.length > 1 ? '<div class="tq-fly">' + hd("Train a club") + own.map((c) => club(c, 1)).join("") + "</div>" : "") + "</div>") : "") + (logs() ? it("#/log", "📊", "Skill Board") + it("#/log/gains", "🏭", "Gains & Loss Factory") + it("#/log/learn", "🧬", "Learn & Forget") : "") + (tix() ? it("#/tickets", "🎟", "Ticket inventory") + (feat("socqd") ? it("#/tickets/quickdraw", "⚡", "QuickDraw QuickTrain") : "") : "") + it("#/lineup", "🧩", "Lineup Builder") + it("#/library", "📖", "Soccer Library", tp("Rules"));
    if (k === "matches") return nd("matches|good", "🔴", "BigLeague", tp("Your stars")) + nd("matches|find", "🎪", "Exhibition", tp("Any club")) + nd("matches|air", "📺", "On the air") + nd("matches|mine", "📜", "History", tp("Your matches"));
    if (k === "season") return it("#/season", "🏆", "All leagues") + nd("season|table", "🔴", "BigLeague", tp("Full table")) + nd("season|userleagues", "🟢", "User Leagues") + nd("season|challenges", "🌍", "Challenges and Achievements") + it(SITE + "cup/", "⚽", "Keep the Cup", cupTag) + it(SITE + "soccer/realstats/", "📊", "Soccer Real Stats");
    if (k === "community") return nd("community|chat", "💬", "Chat", chat.n ? bd(chat.n) : "") + it("/#/chat/pm", "✉️", "Messages") + it("/#/sbsn", "📺", "Community Watch-a-Long", tp("Channel")) + it(SITE + "cards/", "🃏", "Collector Cards", tp("Packs & trades")) + it("/#/hpn", "📰", "Home Plate News") +
      it("https://www.twitch.tv/smallballsportsnetwork", LIVE ? "🔴" : "🟣", "SBSN on Twitch", LIVE ? '<span class="tq-b">LIVE</span>' : "", LIVE ? "tq-live" : "") + it("https://smallball-sports.forumotion.com/", "🗣️", "Forums") + it("https://discord.gg/qHekKnNgmc", "💬", "SmallBall Discord", tp("Official")) + it("https://discord.gg/TyuPzcR5mR", "💬", "SmallBall.Club Discord", tp("Kit & Hill"));
    return "";
  }
  const HI = { play: ["hill/", "league/", "tournaments/", "playoff/", "hill/bets/"], watch: ["sbsnlive/", "https://www.twitch.tv/", "broadcast-kit/"], stats: ["realstats/", "records/", "honor/", "owners/"], community: ["cards/", "forums/", "https://discord.gg/", "clans/", "inbox/"], "club kit": ["club-kit/", "skins/", "alerts/", "guides/"] };
  const url = (p) => (/^https:\/\//.test(p) ? p : SITE + String(p || "").replace(/^\/+/, ""));
  function site(flat) {
    const IC = { play: "⚾", watch: "📺", stats: "📊", community: "💬", "club kit": "🧰" }, L = siteMenus();
    return hd("SmallBall.club") + L.map((m, i) => {
      const key = String(m.label || "").toLowerCase(), all = [].concat(...(m.groups || []).map((g) => g[1] || [])); let hi = (HI[key] || []).map((k) => all.find((x) => x[3] === k || (k.length > 8 && String(x[3]).startsWith(k)))).filter(Boolean); if (!hi.length) hi = all.slice(0, 5);
      const top = it(url(m.home), IC[key] || "•", m.label, flat || !hi.length ? "" : '<span class="tq-r">›</span>');
      return flat || !hi.length ? top : '<div class="tq-sub">' + top + '<div class="tq-fly">' + hd(esc(m.label)) + hi.map((x) => it(url(x[3]), esc(x[0]), x[3] === "cards/" ? "Collector Cards" : x[1])).join("") + "<hr>" + it(url(m.home), "›", "All of " + m.label) + "</div></div>";
    }).join("");
  }
  const body = (k, flat) => (k === "site" ? site(flat) : html(k, flat));

  // ── going places ── only ever a change of address on this page, or a click on the page's own buttons
  function until(f, n = 40) { const v = f(); if (v) return v; if (n > 0) setTimeout(() => until(f, n - 1), 100); }
  const show = (e) => { e.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); return true; };
  function go(act) {
    const [page, spot] = act.split("|");
    if (spot === "chat") { if (signed()) toggle("chat", true); else location.hash = "#/community"; return; }
    location.hash = "#/" + page;
    const h = (re) => () => { const e = [...document.querySelectorAll("#view h2")].find((x) => re.test(x.textContent)); return e && show(e); };
    setTimeout(() => until(spot === "find" ? () => { const q = document.querySelector("#view #q"); if (!q) return; show(q.closest(".find") || q); q.focus({ preventScroll: true }); return true; } : spot === "good" ? h(/^Good matches/) : spot === "air" ? h(/On the air/) : spot === "mine" ? h(/^Your matches/) :
      () => { const b = document.querySelector('#sbx-slg [data-slg="' + spot + '"]'); if (!b) document.querySelector('#sbx-slg [data-slg="front"]')?.click(); else b.click(); return !!b; }), 60);
  }
  function as(id, h) {   // the page's own club picker, then one of its own pages
    const s = $("pickclub"), now = s && s.value; if (s && now !== String(id) && [...s.options].some((o) => o.value === String(id))) { s.value = String(id); s.dispatchEvent(new Event("change", { bubbles: true })); setTimeout(() => { location.hash = h; }, 700); } else location.hash = h;
  }
  function picked(e) {
    const a = e.target.closest("a"); if (!a) return;
    if (a.dataset.nd || a.dataset.tr) { e.preventDefault(); if (a.dataset.tr) as(a.dataset.tr, "#/training"); else go(a.dataset.nd); }
    setTimeout(shut, 0);
  }
  let fT = 0, fN = 0;
  function find(box) {   // SmallBall's own club search, a third of a second after you stop typing
    const q = box.querySelector("[data-ndq]"), r = box.querySelector(".tq-sxr"); if (!q) return;
    const run = async () => {
      const v = q.value.trim(), me = ++fN; if (!v) { r.hidden = true; r.innerHTML = ""; return []; }
      let L = []; try { L = (await read("/clubs?q=" + encodeURIComponent(v) + "&limit=8", 6e4)).clubs || []; } catch (_) {}
      if (me !== fN) return L; r.hidden = false; r.innerHTML = L.slice(0, 8).map((c) => it("#/club/" + num(c.club_id), "⚽", c.name, tp(c.house ? "house club" : c.owner || "#" + num(c.club_id)))).join("") || hd("No club by that name"); return L;
    };
    q.addEventListener("input", () => { clearTimeout(fT); fT = setTimeout(run, 300); });
    q.addEventListener("keydown", async (e) => { if (e.key !== "Enter") return; e.preventDefault(); clearTimeout(fT); const v = q.value.trim(), L = await run(); const hit = /^\d+$/.test(v) ? L.find((c) => String(c.club_id) === v) || { club_id: v } : L.length === 1 ? L[0] : null; if (hit) { location.hash = "#/club/" + num(hit.club_id); shut(); } });
  }

  // ── drop-downs (computers) ──
  let tm = 0;
  function shut() { clearTimeout(tm); $("sbx-sn-drop")?.remove(); $("sbx-sn-sheet")?.remove(); $("sbx-sn-kit")?.remove(); root.classList.remove("sbx-sn-lock"); document.querySelectorAll('[aria-expanded="true"][data-sbx-sn]').forEach((x) => x.setAttribute("aria-expanded", "false")); }
  function open(a, keys) {
    const k = a.dataset.sbxSn, old = $("sbx-sn-drop"); clearTimeout(tm); if (old && old.dataset.k === k) return; shut();
    const h = body(k); if (!h) return;
    const m = document.createElement("div"); m.id = "sbx-sn-drop"; m.className = "sbx-sn-m"; m.dataset.k = k; m.setAttribute("role", "menu"); m.innerHTML = h; a.setAttribute("aria-expanded", "true");
    m.addEventListener("pointerenter", () => clearTimeout(tm)); m.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") later(); }); m.addEventListener("click", picked); find(m);
    m.addEventListener("keydown", (e) => { const L = [...m.querySelectorAll("a,input")].filter((x) => x.getClientRects().length), i = L.indexOf(document.activeElement); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); L[(i + (e.key === "ArrowDown" ? 1 : L.length - 1)) % L.length]?.focus(); } });
    document.body.append(m);
    const r = a.getBoundingClientRect(); m.style.top = Math.round(r.bottom + 6) + "px"; m.style.left = Math.max(8, Math.min(Math.round(r.left), innerWidth - m.offsetWidth - 8)) + "px"; if (r.left + m.offsetWidth + 250 > innerWidth) m.classList.add("tq-lf");
    if (keys) m.querySelector("a,input")?.focus();
    if (/^(club|training)$/.test(k) && due("teams", 3e4)) teams().then(() => { const n = $("sbx-sn-drop"); if (n !== m || m.contains(document.activeElement) || m.querySelector("[data-ndq]")?.value) return; m.innerHTML = body(k); find(m); });
  }
  function later() { clearTimeout(tm); tm = setTimeout(() => { const m = $("sbx-sn-drop"), a = m && document.querySelector('#nav [data-sbx-sn="' + m.dataset.k + '"]'); if (m && !m.matches(":hover") && !(a && a.matches(":hover")) && !m.contains(document.activeElement)) shut(); }, 300); }
  function wire(a, k) {
    if (a.dataset.sbxSn) return; a.dataset.sbxSn = k; a.setAttribute("aria-haspopup", "menu"); a.setAttribute("aria-expanded", "false");
    a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !menuOn()) return; clearTimeout(tm); tm = setTimeout(() => open(a), 120); });
    a.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") later(); });
    a.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" && menuOn()) { e.preventDefault(); open(a, true); } });
    a.addEventListener("click", (e) => { if (k !== "site") return shut(); e.preventDefault(); const was = $("sbx-sn-drop")?.dataset.k === "site"; if (was && e.pointerType !== "mouse") shut(); else open(a, e.detail === 0); });
  }
  const text = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  function nav() {
    const n = $("nav"); if (!n) return; const on = menuOn(), q = (k) => n.querySelector('[data-nav="' + k + '"]'), show_ = on && !n.hidden;
    root.classList.toggle("sbx-sn-menu", show_);
    text(q("club"), on ? "Teams" : "Team"); if (on) text(q("season"), "Leagues");
    for (const k of ["club", "training", "matches", "season", "community"]) if (q(k)) wire(q(k), k);
    let my = $("sbx-sn-my"), st = $("sbx-sn-site");
    if (!on) { my?.remove(); st?.remove(); $("sbx-sn-btn")?.remove(); return; }
    if (!my) { my = document.createElement("a"); my.id = "sbx-sn-my"; my.textContent = "My SmallBall"; wire(my, "my"); } if (n.firstElementChild !== my) n.prepend(my);
    const own = homes() && signed() ? "#/my" : ME && ME.nick ? "#/owner/" + encodeURIComponent(ME.nick) : "#/"; if (my.getAttribute("href") !== own) my.setAttribute("href", own); my.classList.toggle("on", own !== "#/" && (location.hash === own || /^#\/my(\/|$)/.test(location.hash)));
    if (!st) { st = document.createElement("a"); st.id = "sbx-sn-site"; st.href = "#"; st.setAttribute("role", "button"); st.innerHTML = 'SmallBall.club<span class="tq-car">▾</span>'; wire(st, "site"); } if (n.lastElementChild !== st) n.append(st);
    let b = $("sbx-sn-btn"); if (!show_) { b?.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "sbx-sn-btn"; b.textContent = "☰ MENU"; b.setAttribute("aria-haspopup", "dialog"); b.onclick = sheet; }
    const who = $("who"); if (who && who.previousElementSibling !== b) who.before(b);
  }

  // ── ☰ MENU (phones) ──
  function sheet() {
    shut(); const s = document.createElement("div"); s.id = "sbx-sn-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", "Menu");
    const L = [["my", "🏠", "My SmallBall"], ["club", "🧢", "Teams"], ["training", "🏋️", "Training"], ["matches", "⚽", "Matches"], ["season", "🏆", "Leagues"], ["community", "👥", "Community"], ["shop", "🛒", "Shop"], ["site", "🌐", "SmallBall.club"]];
    s.innerHTML = '<div class="tq-top"><b>⚽ SmallBall Soccer</b><button type="button" data-x>✕ Close</button></div>' + L.map(([k, i, t]) => (k === "shop" ? '<a class="tq-row" href="#/shop"><i>' + i + "</i><span>" + t + "</span>›</a>" : '<button type="button" class="tq-row" data-k="' + k + '" aria-expanded="false"><i>' + i + "</i><span>" + t + '</span><em>▾</em></button><div class="sbx-sn-m" hidden></div>')).join("");
    s.addEventListener("click", (e) => {
      if (e.target.closest("[data-x]")) { shut(); $("sbx-sn-btn")?.focus(); return; }
      const b = e.target.closest("[data-k]"); if (b) { const m = b.nextElementSibling, go_ = m.hidden; s.querySelectorAll(".sbx-sn-m").forEach((x) => { x.hidden = true; x.previousElementSibling.setAttribute("aria-expanded", "false"); }); if (go_) { const pages = { club: "club", training: "training", matches: "matches", season: "season", community: "community" }; m.innerHTML = (pages[b.dataset.k] && b.dataset.k !== "season" ? it("#/" + pages[b.dataset.k], "›", b.querySelector("span").textContent + " page") : "") + body(b.dataset.k, true); m.hidden = false; find(m); b.setAttribute("aria-expanded", "true"); } return; }
      if (e.target.closest(".tq-row")) return setTimeout(shut, 0); picked(e);
    });
    document.body.append(s); root.classList.add("sbx-sn-lock"); s.querySelector("[data-x]").focus(); if (due("teams", 3e4)) teams();
  }

  // ── the row under the menu: your clubs, the season clock, day and night ──
  const page = () => (/^#\/training/.test(location.hash) ? "training" : /^#\/match\/\d/.test(location.hash) ? "match" : "");
  const dark = () => root.dataset.theme === "dark" || (!root.dataset.theme && matchMedia("(prefers-color-scheme:dark)").matches);
  function row() {
    const head = document.querySelector("header.top"); let el = $("sbx-sn-row");
    if (!head || !menuOn() || page() || !signed()) { el?.remove(); return; }
    const here = (/^#\/club\/(\d+)/.exec(location.hash) || [])[1] || cur(), left = SEASON && SEASON.closes_at ? Date.parse(SEASON.closes_at) - Date.now() : NaN, d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60;
    const t = '<div class="tq-tabs">' + clubs().map((c) => '<a href="#/club/' + num(c.club_id) + '"' + (String(c.club_id) === here ? ' aria-current="true"' : "") + ">" + esc(c.name) + "</a>").join("") + "</div>" + (left > 0 ? '<a class="tq-clk" href="#/season" title="' + esc(SEASON.name || "Season") + " ends " + esc(when(SEASON.closes_at)) + '">⏳ <span>' + esc(SEASON.name || "Season") + " · </span><b>" + (d ? d + "d " + h + "h" : h + "h " + m + "m") + "</b> left</a>" : "") +
      '<button type="button" data-dn aria-label="' + (dark() ? "Use light colors" : "Use dark colors") + '" title="' + (dark() ? "Light" : "Dark") + '">' + (dark() ? "☀️" : "🌙") + "</button>";
    if (!el) { el = document.createElement("div"); el.id = "sbx-sn-row"; el.className = "wrap"; el.onclick = (e) => { if (e.target.closest("[data-dn]")) { document.querySelector('[data-theme-set="' + (dark() ? "light" : "dark") + '"]')?.click(); setTimeout(draw, 30); } }; }
    if (head.nextElementSibling !== el) head.after(el); if (el.dataset.h !== t) { const f = el.contains(document.activeElement) && document.activeElement.matches("[data-dn]"); el.dataset.h = t; el.innerHTML = t; if (f) el.querySelector("[data-dn]").focus(); }
  }

  // ── 💬 soccer's own chat ── SmallBall's /soccer chat, the one on the Community page. Send is the only thing this file ever sends, and only when you press it.
  const SEEN = "sbx-soc-chat-seen", chat = { on: false, n: 0, last: 0, first: true, busy: false, at: 0, msgs: [], refs: { clubs: {}, matches: {}, drops: {} }, err: "" };
  async function poll(force) {
    if (!signed() || chat.busy || document.hidden || (!chat.on && (!chipsOn() || !chipOn("chat"))) || (!force && Date.now() - chat.at < (chat.on ? 1e4 : 6e4))) return;
    chat.busy = true; chat.at = Date.now();
    try {
      const r = await fetch(location.origin + "/soccer/api/chat?after=" + chat.last, { credentials: "same-origin", signal: AbortSignal.timeout(12000) }); if (!r.ok) return;
      const d = await r.json(); for (const k of ["clubs", "matches", "drops"]) Object.assign(chat.refs[k], (d.refs || {})[k]);
      for (const m of d.messages || []) if (num(m.chat_id) > chat.last) { chat.msgs.push(m); chat.last = num(m.chat_id); } chat.msgs = chat.msgs.slice(-200);
      if (chat.first) { chat.first = false; if (!get(SEEN)) put(SEEN, String(chat.last)); }   // the first time ever, counting starts from now
      count(); paint();
    } catch (_) {} finally { chat.busy = false; draw(); }
  }
  function count() { if (!chat.first && (chat.on || /^#\/community/.test(location.hash)) && chat.last > num(get(SEEN))) put(SEEN, String(chat.last)); const s = num(get(SEEN)); chat.n = chat.first ? 0 : chat.msgs.filter((m) => num(m.chat_id) > s).length; }
  function say(t) {
    const d = /^\[\[drop:(\d+)\]\]$/.exec(t || ""); if (d) { const x = chat.refs.drops[d[1]]; return '<a href="#/community">🎟 ' + (x ? esc(x.title) + (x.claimed_at ? ", gone" : ": grab it on the Community page") : "A free ticket, on the Community page") + "</a>"; }
    return String(t || "").split(/(https?:\/\/[^\s<]+|#\/club\/\d+|#\/match\/\d+)/g).map((v, i) => {
      if (i % 2 === 0) return esc(v); const c = /\/soccer#\/club\/(\d+)$|^#\/club\/(\d+)$/.exec(v), m = /\/soccer#\/match\/(\d+)$|^#\/match\/(\d+)$/.exec(v);
      if (c) { const id = c[1] || c[2]; return '<a href="#/club/' + id + '">⚽ ' + esc(chat.refs.clubs[id]?.name || "Club " + id) + "</a>"; }
      if (m) { const id = m[1] || m[2], g = chat.refs.matches[id]; return '<a href="#/match/' + id + '">' + (g && g.home_name ? esc(g.home_name + " v " + g.away_name) : "Match " + id) + "</a>"; }
      return '<a href="' + esc(v) + '" target="_blank" rel="nofollow noopener ugc">' + esc(v.length > 48 ? v.slice(0, 46) + "…" : v) + "</a>"; }).join("");
  }
  function paint() {
    const w = $("sbx-sn-chat"), l = w && w.querySelector(".tq-msgs"); if (!w) return;
    const sig = chat.last + "|" + chat.msgs.length + "|" + Object.values(chat.refs.drops).filter((x) => x.claimed_at).length + chat.first; if (l.dataset.s !== sig) {
      const low = !l.dataset.s || l.scrollHeight - l.scrollTop - l.clientHeight < 60; l.dataset.s = sig;
      l.innerHTML = chat.msgs.map((m) => '<div class="tq-c"><div><a href="#/owner/' + encodeURIComponent(m.nick || "") + '"><b>' + esc(m.nick || "?") + "</b></a><i>" + esc(Date.parse(m.created_at) ? (Date.now() - Date.parse(m.created_at) < 72e6 ? clock(m.created_at) : new Date(m.created_at).toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + clock(m.created_at)) : "") + "</i></div>" + say(m.body) + "</div>").join("") || '<div class="tq-c">' + (chat.first ? "Loading…" : "Nobody has said anything yet. Be the first.") + "</div>";
      if (low) l.scrollTop = l.scrollHeight;
    }
    text(w.querySelector(".tq-err"), chat.err);
  }
  async function send(w) {
    const i = w.querySelector("input"), b = w.querySelector("form button"), v = i.value.trim(); if (!v || b.disabled) return; b.disabled = true; chat.err = "";
    try {
      const r = await fetch(location.origin + "/soccer/api/chat", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: v }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "SmallBall didn't take that message (" + r.status + ")."); }
      i.value = ""; text(w.querySelector("small"), "280"); await poll(true);
    } catch (e) { chat.err = e instanceof TypeError ? "That didn't go through. Try again." : String(e.message || e); }
    b.disabled = false; paint(); i.focus();
  }
  function chatBox() {
    let w = $("sbx-sn-chat"); if (!chat.on) { w?.remove(); return; } if (w) return;
    w = document.createElement("div"); w.id = "sbx-sn-chat"; w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "Soccer chat");
    w.innerHTML = '<div class="tq-h"><b>💬 Soccer chat</b><a href="#/community">Community page</a><button type="button" data-x aria-label="Close the chat">✕</button></div><div class="tq-msgs" tabindex="0"></div><div class="tq-err" role="status"></div><form><input maxlength="280" placeholder="Say something to everyone in soccer" aria-label="Your message" autocomplete="off" enterkeyhint="send"><small>280</small><button type="submit">Send</button></form>';
    w.querySelector("[data-x]").onclick = () => toggle("chat", false); const i = w.querySelector("input");
    for (const ev of ["keydown", "keyup", "keypress"]) w.addEventListener(ev, (e) => { if (e.key !== "Escape") e.stopPropagation(); });   // typing never reaches the trainer's or the match's keys
    i.oninput = () => text(w.querySelector("small"), String(280 - i.value.length)); w.querySelector("form").onsubmit = (e) => { e.preventDefault(); send(w); };
    document.body.append(w); if (!phone()) i.focus(); paint(); poll(true);
  }

  // ── the chips ──
  let card = "";
  function toggle(k, want) { shut(); if (k === "chat") { chat.on = want ?? !chat.on; if (chat.on) card = ""; chat.err = ""; count(); } else { card = card === k ? "" : k; if (card) chat.on = false; } draw(); }
  const over = (r) => { const e = page() && $(page()); if (!e || e.hidden) return false; const f = e.getBoundingClientRect(); return f.width > 0 && r.left < f.right && r.right > f.left && r.top < f.bottom + 4 && r.bottom > f.top - 4; };
  function bar() {
    let el = $("sbx-sn-live"); const c = chips(), ph = phone(), want = chipsOn(); if (!want) { el?.remove(); return; }
    const x = cup(card === "cup"), list = [], n = (v) => '<span class="tq-n">' + v + "</span>", chip = (k, ic, t, more, h) => list.push(h ? '<a class="tq-p tq-' + k + '" href="' + h + '" target="_blank" rel="noopener"><i>' + ic + "</i><span>" + t + "</span>" + (more || "") + "</a>" : '<button type="button" class="tq-p tq-' + k + '" data-chip="' + k + '" aria-expanded="' + (k === "chat" ? chat.on : card === k) + '"><i>' + ic + "</i><span>" + t + "</span>" + (more || "") + "</button>");
    if (LIVE && !c.hide.live) chip("sbsn", '<u class="tq-dot"></u>', ph ? "LIVE" : "SBSN LIVE", "", "/#/sbsn"); else if (!c.hide.watch) chip("watch", "📺", ph ? "Watch" : "Watch Together", "", "/#/sbsn");
    if (signed() && chipOn("chat")) chip("chat", "💬", "Chat", chat.on ? (ph ? "" : " ▾") : chat.n ? n(chat.n > 99 ? "99+" : chat.n) : "");
    if (x && chipOn("cup")) chip("cup", "⚽", "Cup", card === "cup" ? (ph ? "" : " ▾") : x.n ? n(x.n) : x.sign ? '<span class="tq-su">✍️' + (ph ? "" : " sign-ups") + "</span>" : "");
    if (!x || !chipOn("cup")) card = ""; if (card !== "cup") { sure = busy ? sure : ""; said = null; } else if (CUP.phase === "open" && clubs().length) who();
    const h = (card === "cup" ? '<div class="tq-card" role="status"><div class="tq-l tq-t"><b>⚽ Keep the Cup</b><a href="' + SITE + 'cup/" target="_blank" rel="noopener">📊 Ladder</a><button type="button" data-chip="cup">▁ Hide</button></div>' + x.rows.join("") + "</div>" : "") + '<div class="tq-bar">' + list.join("") + "</div>";
    if (!el) { el = document.createElement("div"); el.id = "sbx-sn-live"; el.onclick = (e) => { const b = e.target.closest("[data-chip]"); const t = e.target.closest("[data-cc]"); if (b) toggle(b.dataset.chip); else if (t) tapped(t.dataset.cc); else if (e.target.closest(".tq-go")) { card = ""; draw(); } }; document.body.append(el); }
    if (el.dataset.h !== h) { const f = el.contains(document.activeElement) && document.activeElement.dataset.chip; const top = el.querySelector(".tq-card")?.scrollTop || 0; el.dataset.h = h; el.innerHTML = h; if (top) { const k = el.querySelector(".tq-card"); if (k) k.scrollTop = top; } if (f) el.querySelector('.tq-bar [data-chip="' + f + '"]')?.focus(); }
    const side = ph ? "b" : c.pos === "bl" ? "br" : c.pos; if (el.dataset.pos !== side) { el.dataset.pos = side; root.dataset.sbxSnPos = side; }
  }
    function left() {
    let el = $("sbx-sn-left"); const fb = chipsOn() && chipOn("fb"), key = (fb ? 1 : 0) + location.hash;
    if (!el) { el = document.createElement("div"); el.id = "sbx-sn-left"; el.innerHTML = '<button type="button" id="sbx-sn-kitb" aria-haspopup="dialog">🧰 Club Kit</button><a id="sbx-sn-fb" target="_blank" rel="noopener" title="Tell us about the soccer kit">📝 Feedback</a>'; el.firstChild.onclick = kitMenu; document.body.append(el); }
    if (el.dataset.k !== key) { el.dataset.k = key; $("sbx-sn-fb").hidden = !fb; $("sbx-sn-fb").href = SITE + "feedback/?from=" + encodeURIComponent(location.origin + "/soccer" + location.hash); }
  }
  function kitMenu() {
    if ($("sbx-sn-kit")) return shut(); shut();
    const c = chips(), m = document.createElement("div"); m.id = "sbx-sn-kit"; m.className = "sbx-sn-m"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Club Kit on soccer");
    const ck = (k, t, v) => '<label><input type="checkbox" data-c="' + k + '"' + (v ? " checked" : "") + "> " + t + "</label>";
    m.innerHTML = hd("🧰 Club Kit on soccer") + clan() + ck("menu", "Drop-down menus and club tabs", get("sbx-soc-menu") !== "off") + ck("chips", "Chips at the bottom", get("sbx-soc-chips") !== "off") + "<hr>" + hd("Which chips") + ck("watch", "📺 Watch Together", !c.hide.watch) + ck("chat", "💬 Chat", !c.hide.chat) + ck("cup", "⚽ Cup", !c.hide.cup) + ck("fb", "📝 Feedback", !c.hide.fb) +
      '<label class="tq-sel">Where <select data-c="pos">' + [["br", "Bottom right"], ["tr", "Top right"], ["tl", "Top left"]].map(([v, t]) => '<option value="' + v + '"' + (c.pos === v ? " selected" : "") + ">" + t + "</option>").join("") + "</select></label><p>Chat, Feedback and where they sit are the same choice in baseball.</p><hr>" + it("/#/my/kit", "⚙️", "All Club Kit settings", tp("Baseball page"));
    m.onchange = (e) => { const k = e.target.dataset.c, v = e.target.checked; if (k === "menu" || k === "chips") put("sbx-soc-" + k, v ? null : "off"); else { const o = jget("sbx-chips"); o.hide = o.hide && typeof o.hide === "object" ? o.hide : {}; if (k === "pos") o.pos = e.target.value; else if (v) delete o.hide[k]; else o.hide[k] = 1; put("sbx-chips", JSON.stringify(o)); } draw(); };
    document.body.append(m); m.querySelector("input").focus({ preventScroll: true });
  }
  function clan() {   // 🛡️ the same My Clan as baseball's 🧰 menu: one login, one clan, both games
    if (!feat("clans")) return ""; const s = jget("sbx-clan"), HQ = "https://slipnsliders.github.io/smallball-tools/clans/";
    return (s.slug && s.mt ? it(HQ + "me/#s=" + encodeURIComponent(s.slug) + (s.owner ? "&o=" + encodeURIComponent(s.owner) : "") + "&t=" + encodeURIComponent(s.mt), "🛡️", "My Clan [" + String(s.tag || "").slice(0, 12) + "]") : it(HQ, "🛡️", "Clan HQ", tp("Clans"))) + "<hr>";
  }
  function clear() {   // off the field: a chip row that would sit on a match or the trainer waits until you scroll past it
    const ph = phone();
    for (const id of ["sbx-sn-live", "sbx-sn-left"]) { const e = $(id); if (!e) continue; const hide = root.classList.contains("sbx-pclose") || (ph && !!page()) || over(e.getBoundingClientRect()); if (e.classList.contains("tq-hide") !== hide) e.classList.toggle("tq-hide", hide); }
    root.classList.toggle("sbx-sn-foot", (!ph || chipsOn()) && !page());
  }

  const CSS = `
.sbx-sn-m :is(span,a,div,input,hr,label,p,select){all:revert;box-sizing:border-box}
.sbx-sn-m{box-sizing:border-box;background:#111a2e;color:#f4ebd9;border:1px solid #2a3c66;border-radius:14px;padding:6px;font:600 14px/1.3 system-ui,sans-serif;text-align:left;letter-spacing:normal;text-transform:none}
#sbx-sn-drop,#sbx-sn-kit{position:fixed;z-index:2147483001;min-width:230px;max-width:340px;box-shadow:0 14px 34px rgba(0,0,0,.35)}
#sbx-sn-kit{left:16px;bottom:66px;max-height:calc(100vh - 90px);overflow:auto}
.sbx-sn-m .tq-hd{font:800 12px/1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#a9b5d6;padding:9px 10px 6px}
.sbx-sn-m a{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:8px;color:#f4ebd9;text-decoration:none;font:600 14px/1.3 system-ui,sans-serif}
.sbx-sn-m a:is(:hover,:focus-visible,.tq-on){background:#1d3466}
.sbx-sn-m :is(a,input,select):focus-visible{outline:2px solid #f5b301;outline-offset:-2px}
.sbx-sn-m .tq-lg{width:28px;height:24px;flex:none;display:grid;place-items:center;border-radius:6px;font:800 12px/1 system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;overflow:hidden}
.sbx-sn-m .tq-ic{width:20px;flex:none;text-align:center}
.sbx-sn-m .tq-nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sbx-sn-m .tq-st{flex:none;font:800 12px system-ui;color:#f5b301}
.sbx-sn-m .tq-tp{flex:none;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 12px system-ui;color:#aab5cd;text-align:right}.sbx-sn-m .tq-tp.tq-rd{color:#4ade80}
.sbx-sn-m .tq-r{flex:none;margin-left:auto;color:#a9b5d6}
.sbx-sn-m .tq-sub{position:relative}.sbx-sn-m .tq-fly{display:none;position:absolute;left:calc(100% - 4px);top:-6px;min-width:240px;background:#0f1730;border:1px solid #2a3c66;border-radius:12px;padding:6px;box-shadow:0 14px 34px rgba(0,0,0,.4)}
.sbx-sn-m .tq-sub:is(:hover,:focus-within)>.tq-fly{display:block}.sbx-sn-m.tq-lf .tq-fly{left:auto;right:calc(100% - 4px)}
.sbx-sn-m .tq-b{flex:none;margin-left:auto;background:#dc2626;color:#fff;border-radius:999px;padding:0 7px;font:800 12px/1.6 system-ui}
.sbx-sn-m a.tq-live{background:#7f1d1d;color:#fff}.sbx-sn-m a.tq-live:hover{background:#991b1b}
.sbx-sn-m hr{border:0;border-top:1px solid #2a3c66;margin:5px 4px}
.sbx-sn-m .tq-sx{padding:4px 4px 2px}.sbx-sn-m .tq-sx input{width:100%;background:#0b1224;color:#f4ebd9;border:1px solid #2a3c66;border-radius:9px;padding:8px 10px;font:600 14px system-ui}.sbx-sn-m .tq-sx input::placeholder{color:#a9b5d6}
.sbx-sn-m .tq-sxr{border-bottom:1px solid #2a3c66;margin:4px 0 2px;padding-bottom:4px}.sbx-sn-m .tq-sxr[hidden]{display:none}
.sbx-sn-m label{display:flex;align-items:center;gap:9px;padding:7px 10px;border-radius:8px;cursor:pointer;color:#f4ebd9;font:600 14px/1.3 system-ui,sans-serif}.sbx-sn-m label:hover{background:#1d3466}.sbx-sn-m input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#f5b301}
.sbx-sn-m select{margin-left:auto;background:#0b1224;color:#f4ebd9;border:1px solid #2a3c66;border-radius:8px;padding:6px 8px;font:600 14px system-ui}.sbx-sn-m p{margin:2px 10px 6px;max-width:270px;color:#aab5cd;font:500 13px/1.4 system-ui}
#nav .tq-car{font-size:.7em;margin-left:3px}
#sbx-sn-btn{display:none}
#sbx-sn-row :is(a,b,span,div,button){all:revert;box-sizing:border-box}
#sbx-sn-row{display:flex;align-items:center;gap:8px;padding-top:8px;font:700 14px/1.2 Arial,Helvetica,sans-serif}
#sbx-sn-row .tq-tabs{display:flex;flex-wrap:wrap;gap:6px;flex:1;min-width:0}
#sbx-sn-row a,#sbx-sn-row button{display:inline-flex;align-items:center;min-height:32px;padding:6px 13px;border:1px solid var(--line,#cedece);border-radius:999px;background:var(--panel,#fff);color:var(--ink,#111);font:700 14px/1.2 Arial,Helvetica,sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer}
#sbx-sn-row a[aria-current]{background:#416d43;border-color:#416d43;color:#fff}#sbx-sn-row :is(a,button):hover{border-color:#416d43}#sbx-sn-row :is(a,button):focus-visible{outline:3px solid #f5b301;outline-offset:1px}
#sbx-sn-row .tq-clk{gap:4px;font-weight:600}#sbx-sn-row .tq-clk b{font-weight:800}#sbx-sn-row button{padding:6px 10px}
#sbx-sn-live :is(a,b,i,u,span,div,button,small,br){all:revert;box-sizing:border-box}
#sbx-sn-live{position:fixed;right:12px;bottom:12px;z-index:2147482990;width:max-content;max-width:calc(100vw - 24px);display:flex;flex-direction:column;align-items:flex-end;gap:8px;font:14px/1.35 system-ui,sans-serif;pointer-events:none}
#sbx-sn-live[data-pos^=t]{top:76px;bottom:auto;flex-direction:column-reverse}#sbx-sn-live[data-pos=tl]{left:12px;right:auto;align-items:flex-start}
#sbx-sn-live>div{pointer-events:auto}:is(#sbx-sn-live,#sbx-sn-left).tq-hide{visibility:hidden}
#sbx-sn-live .tq-bar{display:flex;gap:6px;justify-content:flex-end}
#sbx-sn-live .tq-p{position:relative;display:inline-flex;align-items:center;gap:6px;padding:9px 11px;border:1px solid;border-radius:999px;font:800 14px/1 system-ui,sans-serif;white-space:nowrap;text-decoration:none;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}#sbx-sn-live .tq-p i{font-style:normal}
#sbx-sn-live .tq-watch{background:#0f766e;color:#fff;border-color:#5eead4}#sbx-sn-live .tq-sbsn{background:#dc2626;color:#fff;border-color:#fca5a5}#sbx-sn-live .tq-dot{display:block;width:9px;height:9px;border-radius:50%;background:#fff}
#sbx-sn-live .tq-chat{background:#0b1220;color:#bfdbfe;border-color:#3b82f6}#sbx-sn-live .tq-chat[aria-expanded=true]{background:#1d4ed8}#sbx-sn-live .tq-cup{background:#0b1220;color:#bbf7d0;border-color:#22c55e}#sbx-sn-live .tq-cup[aria-expanded=true]{background:#166534}
#sbx-sn-live .tq-p:hover{filter:brightness(1.15)}:is(#sbx-sn-live,#sbx-sn-left,#sbx-sn-chat,#sbx-sn-sheet) :is(a,button,input,.tq-msgs):focus-visible{outline:3px solid #f5b301;outline-offset:1px}
#sbx-sn-live .tq-n{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#dc2626;color:#fff;font:800 12px/20px system-ui,sans-serif;text-align:center}
#sbx-sn-live .tq-su{position:absolute;top:-12px;right:-2px;padding:2px 6px;border-radius:999px;background:#15803d;color:#fff;font:800 12px/1.2 system-ui,sans-serif;box-shadow:0 0 0 2px #0b1220}
#sbx-sn-live .tq-card{width:min(390px,calc(100vw - 24px));max-height:60vh;overflow:auto;background:linear-gradient(180deg,#166534,#052e16);color:#f4efe2;border-radius:14px;padding:11px 12px 12px 14px;border-left:5px solid #facc15;box-shadow:0 10px 28px rgba(0,0,0,.5)}
#sbx-sn-live .tq-l{display:flex;align-items:center;gap:10px;margin-top:9px}#sbx-sn-live .tq-l>span{flex:1;min-width:0}#sbx-sn-live .tq-t{margin:0}#sbx-sn-live .tq-t b{flex:1;font-size:15px}#sbx-sn-live .tq-t a{color:#fde047;font:700 13px system-ui;text-decoration:none}#sbx-sn-live .tq-t button{border:0;border-radius:999px;padding:6px 9px;background:rgba(0,0,0,.3);color:inherit;font:800 12px/1 system-ui;cursor:pointer}
#sbx-sn-live .tq-go{flex:none;background:#facc15;color:#1b1300;font:800 14px/1 system-ui;border-radius:999px;padding:8px 13px;text-decoration:none}#sbx-sn-live button.tq-go{border:0;cursor:pointer}#sbx-sn-live button:disabled{opacity:.6}
#sbx-sn-live .tq-tg{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.14)}#sbx-sn-live .tq-tg span{overflow-wrap:anywhere}#sbx-sn-live .tq-tg small{display:block;margin-left:22px;font-size:13px;opacity:.85}#sbx-sn-live .tq-sm{margin-top:6px;font-size:13px;opacity:.9}
#sbx-sn-live .tq-box{margin-top:9px;padding:10px 12px;border-radius:12px;background:#0f172a;border:1px solid rgba(250,204,21,.45);color:#f8fafc}#sbx-sn-live .tq-ok{border-color:#4ade80}#sbx-sn-live .tq-bs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:9px}#sbx-sn-live .tq-bs .tq-go{padding:10px 15px}#sbx-sn-live .tq-x{border:0;background:none;color:#cbd5e1;font:700 14px/1 system-ui;padding:10px 8px;cursor:pointer}
#sbx-sn-left{position:fixed;left:16px;bottom:16px;z-index:2147482980;display:flex;gap:8px}
#sbx-sn-left>*{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 15px;border-radius:999px;border:2px solid #fde68a;font:900 14px/1 system-ui,sans-serif;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.35)}#sbx-sn-kitb{background:linear-gradient(135deg,#ca8a04,#facc15);color:#1b1300}#sbx-sn-fb{background:#111a2e;color:#fde68a;border-color:#facc15}#sbx-sn-left>*:hover{filter:brightness(1.1)}#sbx-sn-left>[hidden]{display:none}
html.sbx-sn-foot body{padding-bottom:64px}
@media (max-width:1000px){#sbx-sn-fb{display:none}}
#sbx-sn-chat :is(a,b,i,div,button,small,input,form){all:revert;box-sizing:border-box}
#sbx-sn-chat{position:fixed;right:12px;bottom:60px;z-index:2147483000;width:min(420px,calc(100vw - 24px));height:min(520px,calc(100vh - 140px));display:flex;flex-direction:column;overflow:hidden;background:#0f1830;color:#f1f5f9;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.55),0 0 0 1px #1d4ed8;font:14px/1.45 system-ui,sans-serif}
html[data-sbx-sn-pos^=t] #sbx-sn-chat{top:120px;bottom:auto}html[data-sbx-sn-pos=tl] #sbx-sn-chat{left:12px;right:auto}
#sbx-sn-chat .tq-h{display:flex;align-items:center;gap:10px;padding:10px 12px;background:linear-gradient(90deg,#1d4ed8,#1e3a8a);color:#fff}#sbx-sn-chat .tq-h b{flex:1;font-size:15px}#sbx-sn-chat .tq-h a{color:#dce7ff;font-weight:700;font-size:13px}#sbx-sn-chat .tq-h button{border:0;background:none;color:#fff;font:700 17px/1 system-ui;padding:6px;cursor:pointer}
#sbx-sn-chat .tq-msgs{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:8px 10px;scrollbar-color:#f5b301 #0b1220}
#sbx-sn-chat .tq-c{padding:8px 11px;margin-bottom:7px;border-radius:10px;background:rgba(255,255,255,.06);overflow-wrap:anywhere}#sbx-sn-chat .tq-c i{margin-left:7px;font-style:normal;font-size:12px;color:#9fb0cc}#sbx-sn-chat .tq-c a{color:#fde68a;font-weight:700;text-decoration:none}#sbx-sn-chat .tq-c>div a{color:#93c5fd}#sbx-sn-chat .tq-c a:hover{text-decoration:underline}
#sbx-sn-chat .tq-err{color:#fca5a5;padding:0 12px;font-size:13px}#sbx-sn-chat form{display:flex;align-items:center;gap:7px;padding:8px 10px 10px;border-top:1px solid #1e293b;margin:0}#sbx-sn-chat input{flex:1;min-width:0;padding:10px 12px;border:1px solid #2b6cb0;border-radius:999px;background:#0b1220;color:#fff;font:16px system-ui,sans-serif}#sbx-sn-chat input::placeholder{color:#9fb0cc;font-size:14px}#sbx-sn-chat small{width:26px;text-align:right;font-size:12px;color:#9fb0cc}#sbx-sn-chat form button{border:0;border-radius:999px;padding:11px 15px;background:#f5b301;color:#111;font:800 14px/1 system-ui;cursor:pointer}#sbx-sn-chat form button:disabled{opacity:.5}
#sbx-sn-sheet :is(a,b,i,em,span,div,button){box-sizing:border-box}
#sbx-sn-sheet{position:fixed;inset:0;z-index:2147483100;overflow:auto;overscroll-behavior:contain;padding:12px 12px 90px;background:#0f1730;color:#f4ebd9;font:700 16px/1.2 system-ui,sans-serif}html.sbx-sn-lock body{overflow:hidden}
#sbx-sn-sheet .tq-top{display:flex;align-items:center;justify-content:space-between;padding:4px 4px 10px;font-size:17px}#sbx-sn-sheet .tq-top button{all:unset;cursor:pointer;padding:12px 14px;border-radius:10px;background:#1a2850}
#sbx-sn-sheet .tq-row{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:12px 14px;margin-bottom:7px;border:1px solid #2a3c66;border-radius:12px;background:#16223d;color:#f4ebd9;font:700 16px/1.2 system-ui,sans-serif;cursor:pointer}#sbx-sn-sheet .tq-row span{flex:1}#sbx-sn-sheet .tq-row i,#sbx-sn-sheet .tq-row em{font-style:normal}#sbx-sn-sheet .tq-row[aria-expanded=true]{border-color:#f5b301}
#sbx-sn-sheet .sbx-sn-m{margin:-2px 0 9px}#sbx-sn-sheet .sbx-sn-m[hidden]{display:none}#sbx-sn-sheet .sbx-sn-m a{min-height:46px;font-size:16px}#sbx-sn-sheet .sbx-sn-m input{font-size:16px}
@media (max-width:700px){
html.sbx-sn-menu.sbx-sn-menu header.top nav#nav.main{display:none!important}html.sbx-sn-menu #sbx-sn-btn{all:unset;box-sizing:border-box;order:3;cursor:pointer;min-height:42px;padding:12px 14px;border-radius:9px;background:#416d43;color:#fff;font:800 14px/1.2 system-ui,sans-serif;white-space:nowrap}
html.sbx-sn-menu #sbx-sport~#who>a.btn.ball,html.sbx-sn-menu header.top #who>a.muted{display:none}html.sbx-sn-menu header.top #who select{max-width:100%}
#sbx-sn-row .tq-tabs{display:none}#sbx-sn-row{justify-content:flex-end}#sbx-sn-row :is(a,button){min-height:40px}
#sbx-sn-left{display:none}
#sbx-sn-live{left:0;right:0;top:auto!important;bottom:0;width:auto;max-width:none;align-items:stretch;gap:0;flex-direction:column!important}#sbx-sn-live .tq-card{width:auto;margin:0 8px 8px}
#sbx-sn-live .tq-bar{justify-content:space-around;gap:0;background:#0b1220;border-top:1px solid #2a3c66;padding:0 4px env(safe-area-inset-bottom)}#sbx-sn-live .tq-p,#sbx-sn-live .tq-p[aria-expanded]{flex:1;flex-direction:column;justify-content:center;gap:3px;min-height:54px;padding:5px 2px;border:0;border-radius:0;background:none;color:#f4ebd9;font-size:12px;box-shadow:none}#sbx-sn-live .tq-p[aria-expanded=true]{color:#fde047}#sbx-sn-live .tq-p i{font-size:21px;line-height:1.1}#sbx-sn-live .tq-sbsn{color:#fca5a5}#sbx-sn-live .tq-dot{width:16px;height:16px;margin:3px;background:#ef4444}#sbx-sn-live :is(.tq-n,.tq-su){position:absolute;top:2px;right:calc(50% - 32px)}#sbx-sn-live .tq-su{box-shadow:none}
#sbx-sn-chat{left:8px!important;right:8px!important;top:auto!important;bottom:calc(62px + env(safe-area-inset-bottom))!important;width:auto;height:min(520px,calc(100dvh - 130px))}}
@media print{#sbx-sn-live,#sbx-sn-left,#sbx-sn-chat,#sbx-sn-row{display:none!important}}`;

  function draw() {
    if (!document.body) return; if (!$("sbx-sn-css")) { const s = document.createElement("style"); s.id = "sbx-sn-css"; s.textContent = CSS; (document.head || root).append(s); }
    count(); nav(); row(); bar(); left(); chatBox(); clear();
  }
  const tick = () => { if (document.hidden) return; load(); poll(); draw(); };
  addEventListener("hashchange", () => { shut(); if (phone() || page()) { chat.on = false; card = ""; } draw(); setTimeout(draw, 60); });
  addEventListener("scroll", () => requestAnimationFrame(clear), { passive: true }); addEventListener("resize", () => { if (!phone() && $("sbx-sn-sheet")) shut(); draw(); });
  document.addEventListener("visibilitychange", tick);
  document.addEventListener("pointerdown", (e) => { const t = e.target; if (!(t instanceof Element) || t.closest("#sbx-sn-drop,#sbx-sn-kit,#sbx-sn-sheet,#sbx-sn-kitb,[data-sbx-sn]")) return; shut(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const d = $("sbx-sn-drop"), a = d && d.contains(document.activeElement) && document.querySelector('#nav [data-sbx-sn="' + d.dataset.k + '"]'); if (d || $("sbx-sn-sheet") || $("sbx-sn-kit")) { shut(); if (a) a.focus(); } else if ($("sbx-sn-chat")?.contains(document.activeElement)) { toggle("chat", false); document.querySelector('#sbx-sn-live [data-chip="chat"]')?.focus(); } });
  window.sbxSocNav = { board: () => CUP, cup, as, chat: () => go("community|chat") };   // for soccer-home.js, which shares this file's world and not the page's
  tick(); setInterval(tick, 2000); setInterval(() => { if (!document.hidden && page()) clear(); }, 400);   // the trainer and the match open, grow and go full screen on their own
})();

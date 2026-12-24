// 🎟 The buttons on every real ticket card (Benton, Dec 24, 2026: "Audit process to redeem real card tickets or gift it to other people",
// after a winner couldn't find how to redeem his). One panel, used by the big card view (card-page.mjs) and the ⏳ Waiting on you tab
// (open/): send it to one of my clubs, gift it to another club, or keep it for later. Every choice shows the club's name and asks once
// more, because it can only be answered once. Slip sends each real ticket by hand from smallball.club/vault/admin/.
//   tickets(M)                     every ticket card in a binder (M = the bot's POST /cards { do:'me' }), and how it was answered
//   ticketPanel(el, t, M, { post, done })   post(body) talks to the bot; done(M2) gets the new binder after an answer
//   cardPanel(el, m, opt)          the same for one card, wherever it was opened. Shows nothing unless it's in the viewer's own binder
import { esc } from "./card-view.mjs?v=16";
const API = "https://smallball-bot.bamafan425.workers.dev/cards", OWN = new URL("../owners/owners.json", import.meta.url).href, YEL = 'style="color:#ffe066"';
export const KINDS = {   // the prize cards that come out of packs (bot: CARDS_PRIZE)
  dt: { ic: "🏆", n: "Golden Deluxe Trainer", what: "a real Deluxe Trainer" }, lefty: { ic: "🎅", n: "Lefty Santa Small", what: "a real Quick Train ticket", skill: 1 },
  santa: { ic: "🎅", n: "Santa Small", what: "a real Quick Train ticket", skill: 1 }, park: { ic: "🏟", n: "Stadium", what: "a real SmallBall stadium item" } };
const kindOf = (c) => (c.kind !== "gift" ? "" : c.g === "tk" ? "tk" : KINDS[c.g] ? c.g : "santa");
export function tickets(M) {
  const C = (M && M.cards) || [], L = C.filter((c) => c.g === "tk").map((c) => { const S = (M.tk || {})[c.tkid] || {}; return { key: "tk:" + c.tkid, tk: c.tkid, card: c, ic: c.src === "tour" ? "🏆" : "🎟", name: c.why || "Ticket card", from: c.tour || "", what: c.n, by: c.by || "", red: S.red || null, sent: S.sent || 0 }; });
  for (const g of Object.keys(KINDS)) { const S = M && M[g]; if (S) L.push({ key: "pz:" + g, g, card: C.find((c) => kindOf(c) === g) || null, ic: KINDS[g].ic, name: KINDS[g].n + " No. " + S.no, from: "", what: KINDS[g].what, skill: KINDS[g].skill, red: S.red || null, sent: S.sent || 0 }); }
  return L.sort((a, b) => (a.red ? 1 : 0) - (b.red ? 1 : 0));
}
const CSS = `.tkp{margin:10px 0;padding:14px;border:2px solid #ffe066;border-radius:14px;background:#2a1c5c;color:#fff;font:400 16px/1.45 Barlow,system-ui,sans-serif;text-align:left}
.tkp *{box-sizing:border-box}.tkp p{margin:0 0 10px;color:#fff}.tkp .tkp-h{font-weight:700;font-size:18px;line-height:1.25;color:#ffe066}.tkp .tkp-s{font-size:15px;color:#cfc6ff}.tkp .tkp-e{color:#ffb4b4;font-weight:700}.tkp p:last-child{margin-bottom:0}
.tkp .tkp-r{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.tkp .tkp-r:last-child{margin-bottom:0}
.tkp .tkp-b{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:8px 16px;border-radius:12px;border:2px solid #8a72e0;background:#1c1240;color:#fff;font:700 16px/1.2 Barlow,system-ui,sans-serif;cursor:pointer;text-align:center;overflow-wrap:anywhere;max-width:100%}
.tkp .tkp-b:hover{border-color:#ffe066}.tkp .tkp-b:disabled{opacity:.6;cursor:default}.tkp .tkp-go{background:#ffe066;border-color:#ffe066;color:#1a1030}
.tkp input:not([type=checkbox]),.tkp select{display:block;width:100%;min-height:46px;margin:0 0 10px;padding:8px 12px;border:2px solid #8a72e0;border-radius:12px;background:#120b26;color:#fff;font:400 16px/1.3 Barlow,system-ui,sans-serif}
.tkp label{display:block;margin:0 0 10px}.tkp .tkp-hits{display:grid;gap:6px;margin:0 0 10px}.tkp .tkp-hits .tkp-b{justify-content:space-between;gap:10px;text-align:left}.tkp :is(button,input,select,a):focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(max-width:560px){.tkp .tkp-r{display:grid}}`;
function css() { if (!document.getElementById("tkp-css")) { const s = document.createElement("style"); s.id = "tkp-css"; s.textContent = CSS; document.head.append(s); } }

let CL = null;   // every active club: { id, n, o }
const clubs = () => (CL ? Promise.resolve(CL) : fetch(OWN).then((r) => r.json()).then((o) => (CL = (o.owners || []).flatMap((w) => (w.teams || []).map((t) => ({ id: String(t.id), n: String(t.n), o: String(w.n) }))))).catch(() => []));
const nameOf = (id, t) => { const c = (CL || []).find((x) => x.id === String(id)), k = t && t.card && t.card.club; return c ? c.n : k && String(k.t) === String(id) ? k.n : ""; };
const full = (id, t) => { const n = nameOf(id, t); return n && !/^Club \d+$/.test(n) ? `${n} (#${id})` : `club #${id}`; };
const day = (x) => new Date(x).toLocaleDateString([], { month: "long", day: "numeric" });
const b = (act, txt, cls = "", x = "") => `<button type="button" class="tkp-b ${cls}" data-tkp="${act}"${x}>${txt}</button>`;

// what happened to an answered one, in words (HTML)
export function answered(t) {
  const R = t.red, it = `<b>${esc(R.skill ? "Quick Train: " + R.skill : t.what)}</b>`, dbl = R.dbl ? `<p>➕ You're doubling it: gift a ticket to the Prize Vault (club 1552) or donate on the <a href="https://smallball.club/support/" ${YEL}>Support page</a>, and Slip sends one more to another owner. Thank you!</p>` : "";
  if (R.vault) return `<p class="tkp-h">🏦 Left in the Prize Vault</p><p>You left ${it} for another winner. Thank you!</p>`;
  const to = R.regift ? (R.who ? esc(R.who) : "a random owner") : esc(full(R.to, t)), gift = R.regift || R.gift;
  if (t.sent) return `<p class="tkp-h">✓ Sent${t.sent > 1 ? " " + day(t.sent) : ""}</p><p>${it} went to <b>${to}</b>. It's with that club's tickets in SmallBall.</p>${dbl}`;
  return `<p class="tkp-h">${gift ? "🎁 Your gift is on its way" : "🚚 On its way"}</p><p>${it} is going to <b>${to}</b>. Slip sends every real ticket by hand, so give it a little time. This card says "Sent" once it's done.</p><p class="tkp-s">Wrong club? Tell Slip on <a href="https://discord.gg/TyuPzcR5mR" target="_blank" rel="noopener" ${YEL}>Discord</a> before it's sent.</p>${dbl}`;
}
export function ticketPanel(el, t, M, opt) {
  css(); const box = document.createElement("div"), mine = (M.clubs || []).map(String); box.className = "tkp"; box.dataset.key = t.key; el.replaceChildren(box);
  const q = (s) => box.querySelector(s); let to = null, back = "menu", skill = "";
  const draw = (h, f) => { box.innerHTML = h; const x = f && q(f); if (x) x.focus({ preventScroll: true }); };
  const head = `<p class="tkp-h">🎟 This is a real ticket. Where should it go?</p>`;
  const sk = () => (t.skill ? `<label>Which skill? <select data-tkp-sk><option value="">Pick a skill</option>${(M.qt || []).map((k) => `<option${k === skill ? " selected" : ""}>${esc(k)}</option>`).join("")}</select></label>` : "");
  const S = {
    menu: (f) => draw(`${head}<div class="tkp-r">${b("send", "🎟 Send it to my club", "tkp-go")}${b("gift", "🎁 Gift it to another club")}${b("later", "⏳ Keep it for later")}</div><p class="tkp-s">Pick a club, and Slip sends the real ticket there by hand in SmallBall.${t.by ? ` 💛 Donated by <b>${esc(t.by)}</b>.` : ""}</p>`, f),
    later: () => draw(`<p>⏳ <b>Saved for later.</b> It doesn't run out. It stays in your binder and under <b>Waiting on you</b> until you decide.</p><div class="tkp-r">${b("menu", "I'm ready to decide")}</div>`, "button"),
    send: () => { back = "send"; draw(mine.length ? `<p class="tkp-h">Which of your clubs gets it?</p>${sk()}<div class="tkp-r">${mine.map((c) => b("to", esc(full(c, t)), "", ` data-id="${esc(c)}"`)).join("")}</div><p class="tkp-e" role="alert"></p><div class="tkp-r">${b("menu", "‹ Back")}</div>` : `<p>None of your clubs are on your sign-in yet. Add them in <a href="https://smallball.club/alerts/" ${YEL}>SB Alerts</a>, or type the club's number here.</p><div class="tkp-r">${b("gift", "Type a club number", "tkp-go")}${b("menu", "‹ Back")}</div>`, "[data-id],button"); },
    gift: () => { back = "gift"; draw(`<p class="tkp-h">🎁 Who gets it?</p>${sk()}<input data-tkp-q autocomplete="off" maxlength="60" placeholder="Club number, club or owner name" aria-label="Club number, club or owner name"><div class="tkp-hits"></div><p class="tkp-e" role="alert"></p><div class="tkp-r">${b("menu", "‹ Back")}${b("random", "🎲 A random owner")}${t.tk ? b("vault", "🏦 Leave it in the Prize Vault") : ""}</div>`, "[data-tkp-q]"); },
    sure: () => { const it = esc(skill && t.skill ? "Quick Train: " + skill : t.what);
      draw(`<p class="tkp-h">${to.vault ? `Leave <b>${it}</b> in the Prize Vault for another winner?` : `${to.to && mine.includes(to.to) ? "Send" : "Gift"} ${it} to ${to.regift === "random" ? "a random owner" : esc(to.who || full(to.to, t))}?`}</p>
      ${to.to && !nameOf(to.to, t) ? `<p class="tkp-e">We don't know club #${esc(to.to)}. Check the number before you say yes.</p>` : ""}<p>You can only choose once.</p>${t.g ? `<label><input type="checkbox" data-tkp-dbl> ➕ <b>Double it:</b> I'll donate one too, a ticket to the Prize Vault (club 1552) or money on the Support page, so another owner gets one.</label>` : ""}
      <p class="tkp-e" role="alert"></p><div class="tkp-r">${b("yes", to.vault ? "Yes, leave it" : to.to && mine.includes(to.to) ? "Yes, send it" : "Yes, gift it", "tkp-go")}${b("back", "‹ No, go back")}</div>`, "button"); },
  };
  const err = (x) => { const e = q(".tkp-e[role]"); if (e) e.textContent = x; };
  const go = (x) => { const s = q("[data-tkp-sk]"); if (s) skill = s.value; if (t.skill && !x.vault && !x.regift && !skill) { err("Pick a skill first."); s.focus(); return; } to = x; S.sure(); };
  function hits() {
    const v = q("[data-tkp-q]").value.trim(), H = q(".tkp-hits"), n = v.replace(/^#/, ""), l = v.toLowerCase(); if (!v) { H.innerHTML = ""; return; }
    const L = (CL || []).filter((c) => (/^\d+$/.test(n) ? c.id.startsWith(n) : c.n.toLowerCase().includes(l) || c.o.toLowerCase().includes(l))).sort((x, y) => (y.id === n) - (x.id === n)).slice(0, 6);
    const row = (c) => b("to", `<span>${esc(c.n)}</span><span>#${esc(c.id)}${c.o ? " · " + esc(c.o) : ""}</span>`, "", ` data-id="${esc(c.id)}"`);
    H.innerHTML = L.map(row).join("") + (/^\d{1,9}$/.test(n) ? (L.some((c) => c.id === n) ? "" : b("to", `Use club #${esc(n)}. It's not on our active list.`, "", ` data-id="${esc(n)}"`)) : L.length ? "" : `<p class="tkp-s" style="margin:0">No club by that name. The club's number is in its SmallBall address.</p>${b("who", `Give it to "${esc(v)}" and let Slip find them`)}`);
  }
  box.addEventListener("input", (e) => { if (e.target.matches("[data-tkp-q]")) hits(); });
  box.addEventListener("click", async (e) => {
    e.stopPropagation(); const x = e.target.closest("[data-tkp]"); if (!x) return; const d = x.dataset.tkp;
    if (d === "back") return S[back](); if (d === "to") return go({ to: x.dataset.id }); if (d === "who") return go({ regift: "pick", who: q("[data-tkp-q]").value.trim() }); if (d === "random") return go({ regift: "random" }); if (d === "vault") return go({ vault: 1 });
    if (d !== "yes") return S[d]("button");
    const dbl = q("[data-tkp-dbl]"), body = Object.assign(t.tk ? { do: "tkredeem", tk: t.tk } : { do: "giftredeem", g: t.g }, to, to.to && !mine.includes(to.to) ? { gift: 1 } : {}, t.skill && skill ? { skill } : {}, dbl && dbl.checked ? { dbl: 1 } : {});
    box.querySelectorAll("button").forEach((y) => { y.disabled = true; }); x.textContent = "Sending…";
    const o = await opt.post(body); if (!box.isConnected) return void (o && o.ok && opt.done && opt.done(o));
    if (!o || !o.ok) { box.querySelectorAll("button").forEach((y) => { y.disabled = false; }); x.textContent = "Try again"; return err((o && o.error) || "Couldn't reach SmallBall.club. Nothing was sent. Try again in a minute."); }
    const n = tickets(o).find((y) => y.key === t.key); if (n && n.red) { box.innerHTML = answered(n); box.tabIndex = -1; box.focus({ preventScroll: true }); } if (opt.done) opt.done(o);
  });
  if (t.red) box.innerHTML = answered(t); else S.menu();
  clubs().then(() => { if (!box.isConnected) return; if (t.red) box.innerHTML = answered(t); else if (q("[data-tkp-q]")) hits(); });
}
// ---------- one card, opened anywhere ----------
const me = () => { try { return JSON.parse(localStorage.getItem("sbx-alerts-me") || "null"); } catch (_) { return null; } };
const send = (body) => { const s = me() || {}; return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.assign({ email: s.e, k: s.k }, body)), signal: AbortSignal.timeout(20000) }).then((r) => r.json()).catch(() => null); };
export async function cardPanel(el, m, opt = {}) {
  if (!me() || !kindOf(m)) return; css();
  if (opt.mine) el.innerHTML = '<div class="tkp" role="status">Getting your ticket…</div>';
  const M = opt.me || (await send({ do: "me" })); if (!el.isConnected) return;
  if (!M || !M.ok) { if (!opt.mine) return; el.innerHTML = `<div class="tkp"><p>${esc((M && M.error) || "Couldn't look up your ticket just now. It's safe.")}</p><div class="tkp-r">${b("again", "Try again", "tkp-go")}</div></div>`; el.querySelector("button").onclick = (e) => { e.stopPropagation(); cardPanel(el, m, opt); }; return; }
  const g = kindOf(m), t = tickets(M).find((x) => (g === "tk" ? x.tk && x.tk === m.tkid : x.g === g && x.card && x.card.mint === m.mint)); if (!t) { el.innerHTML = ""; return; }
  ticketPanel(el, t, M, { post: opt.post || send, done: opt.done });
}

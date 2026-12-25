// ✏️ The trading name box. Trading, offers and turn-ins need a name the other players see. When someone without one taps Accept,
// Turn in and so on, this asks for it right there, on top of the page, and the page then finishes what was tapped. (Before Dec 24 a
// tap on Accept only said "Pick the name other collectors will see first", with nowhere to type it.)
//   askName(post, then) → true once the name is saved, false for "Not now". post(name) saves it: answers { ok } or { ok: false, error }.
const CSS = `.cnm{box-sizing:border-box;background:#1c1240;color:#efeaff;border:2px solid #ffe066;border-radius:18px;padding:16px 18px;width:min(480px,96vw);max-height:92dvh;overflow:auto;font:16px/1.45 "Space Grotesk",sans-serif;text-align:left}
.cnm::backdrop{background:rgba(5,2,15,.78)}.cnm *{box-sizing:border-box}.cnm h2{font:22px/1.1 Bungee;color:#ffe066;margin:0 0 4px}.cnm p{margin:8px 0}
.cnm label{display:block;margin:12px 0 7px}.cnm input{background:#120b26;border:1.5px solid #5a46a8;border-radius:12px;color:#fff;padding:10px 12px;font:16px "Space Grotesk",sans-serif;width:100%}.cnm input::placeholder{color:#b8acec}
.cnm-r{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.cnm-e{color:#ff8fa0;margin-top:8px}`;
export const NONAME = "Nothing changed. You need a trading name for that: tap again to add one.";
let D = null, P = null;
export function askName(post, then) {
  if (P) return P;
  if (!D) { const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); D = document.createElement("dialog"); D.className = "cnm"; D.setAttribute("aria-labelledby", "cnmH"); document.body.append(D); }
  return (P = new Promise((done) => {
    let ok = false; const $ = (q) => D.querySelector(q);
    D.innerHTML = `<h2 id="cnmH">What should other players call you?</h2><p>You need a trading name first. ${then || "You only do this once."}</p><form><label for="cnmI">Your trading name</label><input id="cnmI" maxlength="20" placeholder="Your SmallBall name" autocomplete="nickname"><p>Other players see this name on your cards and offers. Your email stays private.</p><div class="cnm-r"><button class="btn">Save and go on</button><button type="button" class="btn alt">Not now</button></div><div class="cnm-e" role="status"></div></form>`;
    const go = $(".btn"), er = $(".cnm-e"), i = $("#cnmI"); $(".alt").onclick = (e) => { e.stopPropagation(); D.close(); };
    D.onclose = () => { P = null; D.innerHTML = ""; done(ok); };
    $("form").onsubmit = async (e) => {
      e.preventDefault(); e.stopPropagation(); const x = i.value.trim(); if (go.disabled) return; if (!x) { er.textContent = "Type a name first."; return i.focus(); }
      go.disabled = true; er.textContent = ""; const o = await post(x); if (!o || !o.ok) { go.disabled = false; er.textContent = (o && o.error) || "Couldn't reach SmallBall.club. Try again in a minute."; return i.focus(); }
      ok = true; D.close();
    };
    D.showModal(); i.focus();
  }));
}

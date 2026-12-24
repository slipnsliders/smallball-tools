// 🎙 Brock and Sam from the SBSN booth cheer on good pulls (Benton, Dec 24, 2026: 'Could brock and Sam make some appearance nudges
// "Ohhh Ahhh" "Nice pull"'). Used by the Rip page (cards/open/, beside or under the card you just flipped) and the Rip Dashboard
// (rips/, on a big pull). They only ever talk about a card that is already face up, have a spot of their own so they never sit on a
// card or a button, make no sound, and say nothing about a wrapped card. Never write odds or "how many are left" into a line.
//   cheer(el, card)  they react to this card in el (nothing for an ordinary card)     hush(el)  clear it
//   booth(card, key) the same as a still strip, for a page that draws its own html    wireSwitch(el, changed)  the on/off switch
// Test: node tools/cheer-test.mjs
const OFF = "sbx-cheer-off", IMG = new URL("img/booth/", import.meta.url).href, F = { talk: 0, rest: 1, wow: 2, proud: 3, laugh: 4 };
export const cheerOn = () => { try { return localStorage.getItem(OFF) !== "1"; } catch (_) { return true; } };
const setOn = (v) => { try { v ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, "1"); } catch (_) {} dispatchEvent(new Event("cheer:switch")); };

// b = Brock (a quarterback who thinks everything is about him), s = Sam (the stats kid). [line, face]
const L = {
  good: { b: [["Nice pull!", "proud"], ["Ohhh, that's a first down!", "laugh"], ["That card has championship DNA.", "proud"], ["Great hands. Almost my hands.", "proud"], ["You flipped that like a two-minute drill.", "talk"], ["Now that's hip rotation.", "proud"], ["I felt that in my rings.", "laugh"], ["Hydrate. Then flip another one.", "talk"], ["Spike it! Wait, don't spike it.", "wow"], ["That's going in the trophy case.", "proud"], ["I called that. Quietly. In my head.", "talk"], ["Moving the chains!", "laugh"]],
    s: [["Nice pull!", "laugh"], ["Ooh, that goes on the clipboard!", "talk"], ["Sample size of one, but wow.", "laugh"], ["The numbers like it. I like it more.", "talk"], ["Hang on, I need a new column.", "proud"], ["Ahhh, look at that!", "wow"], ["My spreadsheet just smiled.", "laugh"], ["Statistically? That's sweet.", "talk"], ["Noted. Underlined. Twice.", "proud"], ["That's above average. Way above.", "laugh"], ["Can I see that one again?", "wow"], ["Writing that down right now.", "proud"]] },
  gold: { b: [["GOLD! Like my cereal box!", "proud"], ["That matches my rings!", "laugh"], ["Go for the gold. And you did.", "proud"]], s: [["Gold! Only fifty of those exist!", "wow"], ["Numbered to fifty. I love numbers!", "laugh"], ["Ooh, check the serial number!", "proud"]] },
  holo: { b: [["So shiny I can see me in it.", "proud"], ["Ohhh, that's a good-looking card.", "laugh"], ["Holo! Is it getting handsome in here?", "proud"]], s: [["Ahhh, the holo!", "wow"], ["It sparkles! That's not even a stat!", "laugh"], ["Tilt it! No, the other way!", "talk"]] },
  dog: { b: [["I don't eat those. I respect them.", "talk"], ["Ohhh, extra mustard!", "laugh"]], s: [["Big Dog is going to want to see this!", "laugh"], ["Hot dog! Literally!", "wow"]] },
  sweater: { b: [["I'd wear that. I'd win in that.", "proud"], ["That's a playoff sweater.", "laugh"]], s: [["My grandma knits that exact one!", "laugh"], ["Ugly score: off the chart!", "proud"]] },
  game: { b: [["Game film! Roll it again!", "proud"], ["I remember that game. I was thinking about me.", "laugh"]], s: [["I kept score of that one!", "proud"], ["I have the box score right here!", "proud"]] },
  brock: { b: [["Hey! That guy's a legend. It's me!", "proud"], ["Best-looking card in the set.", "laugh"]], s: [["He's going to ask you to sign it. To him.", "laugh"]] },
  sam: { b: [["The kid got a card? Good for the kid.", "laugh"]], s: [["That's me! I'm on a card!", "wow"], ["My mom is going to need ten of these.", "laugh"]] },
  one: { b: [["ONE OF ONE! Like me!", "wow"], ["OHHH! Nobody else has that!", "wow"], ["TOUCHDOWN! Wrong sport! TOUCHDOWN!", "wow"]], s: [["AHHH! There is only ONE!", "wow"], ["Sample size: one. ONE!", "wow"], ["I'm out of clipboard! AHHH!", "wow"]] },
  hawt: { b: [["OHHH! HAWT DOG!", "wow"], ["Somebody call Big Dog!", "wow"]], s: [["AHHH! It's HAWT!", "wow"], ["That's a HAWT DOG! A real one!", "wow"]] },
  gift: { b: [["OHHH! That's a real prize!", "wow"], ["That's better than a parade!", "wow"]], s: [["AHHH! Merry Christmas to YOU!", "wow"], ["Real prize! Go redeem it!", "wow"]] },
  star: { b: [["OHHH! What a finish!", "wow"], ["Now THAT'S a fourth quarter!", "wow"]], s: [["AHHH! The Christmas Star!", "wow"], ["It's a star! An actual star!", "wow"]] } };
const BIG = new Set(["one", "hawt", "gift", "star"]);
// what there is to cheer about; "" = an ordinary card (or one the elves still have wrapped)
export const why = (m) => !m || m.kind === "wrap" ? "" : m.kind === "gift" ? "gift" : m.par === "hawt" || m.par === "glizzy" ? "hawt" : m.par === "one" || m.one ? "one" : m.par === "star" ? "star" :
  /^SB-12/.test(m.no || "") ? "brock" : /^SB-05/.test(m.no || "") ? "sam" : m.bonus || m.kind === "bat" ? (m.bonus ? "game" : "good") : m.par === "gold" ? (m.serial ? "gold" : "good") : ["holo", "dog", "sweater"].includes(m.par) ? m.par : m.par === "ref" ? "good" : "";

const bags = {}, last = { who: "s" };
function draw(k, who) {   // every line once before any comes back; the special lines are mixed with the everyday ones
  const id = k + who; let B = bags[id];
  if (!B || !B.length) { B = bags[id] = (BIG.has(k) || k === "good" || k === "brock" || k === "sam" ? L[k][who] : L[k][who].concat(L.good[who].slice().sort(() => Math.random() - 0.5).slice(0, 2))).slice().sort(() => Math.random() - 0.5); }
  return B.pop();
}
const NAME = { b: "Brock", s: "Sam" }, SRC = { b: "brock", s: "sam" };
const one = (who, [t, face], still) => `<div class="chr-one chr-${who}${still ? " still" : ""}"><p class="chr-say"><b>${NAME[who]}</b> ${t}</p><i class="chr-pic" aria-hidden="true" style="background-image:url(${IMG}${SRC[who]}-cheer.webp);--f:${F[face]};--g:${face === "wow" || face === "proud" || face === "laugh" ? F[face] : F.rest}"></i></div>`;
const X = '<button type="button" class="chr-x" data-chr-off aria-label="Turn off Brock and Sam" title="Turn off Brock and Sam">✕</button>';

function style() {
  if (document.getElementById("sbx-cheer-css")) return; const s = document.createElement("style"); s.id = "sbx-cheer-css"; s.textContent = `
.chr{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:4px;width:100%;max-width:460px;height:132px;margin:10px auto 0;overflow:hidden}
.chr-one{display:flex;align-items:flex-end;gap:8px;min-width:0;animation:chrup .4s cubic-bezier(.2,1.4,.4,1) both}.chr-b{flex-direction:row-reverse}
.chr-pic{flex:none;display:block;width:125px;height:104px;background-size:500% 100%;background-position:calc(var(--f)*25%) 0;animation:chrtalk .32s steps(1) 5}
.chr-say{margin:0 0 26px;max-width:200px;padding:8px 12px;border-radius:12px;background:#fff;color:#1a1030;font-size:16px;line-height:1.25;font-weight:700;text-align:left}.chr-say b{display:block;font-size:13px;color:#5a3fb0}
.chr.two .chr-pic{width:96px;height:80px}.chr.two .chr-one{flex:1 1 0;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;height:100%}.chr.two .chr-say{margin:0;padding:4px 9px;font-size:14px;line-height:1.15;text-align:center;max-width:100%}.chr.two .chr-say b{display:none}
.chr .chr-x{position:absolute;right:0;top:0;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;font:700 15px/1 system-ui,sans-serif;text-align:center;cursor:pointer;opacity:.75}.chr .chr-x:hover,.chr .chr-x:focus-visible{opacity:1}
.chr.two .chr-x{top:auto;bottom:4px;right:calc(50% - 18px)}
@keyframes chrup{from{transform:translateY(120px)}}@keyframes chrtalk{50%{background-position:calc(var(--g)*25%) 0}}
@media (min-width:720px),(min-width:600px) and (max-height:420px){.chr.wide{position:absolute;inset:0;max-width:none;width:auto;height:auto;margin:0;pointer-events:none}.chr.wide .chr-one{position:absolute;bottom:16px;width:176px;height:auto;flex-direction:column;align-items:center;gap:6px}
.chr.wide .chr-s{right:calc(50% + 16px + 140px*var(--k,1))}.chr.wide .chr-b{left:calc(50% + 16px + 140px*var(--k,1))}.chr.wide .chr-pic,.chr.wide.two .chr-pic{width:176px;height:146px}.chr.wide .chr-say,.chr.wide.two .chr-say{margin:0;max-width:176px;padding:8px 12px;font-size:16px;line-height:1.25;text-align:center}.chr.wide .chr-say b{display:block}
.chr.wide .chr-x,.chr.wide.two .chr-x{pointer-events:auto;top:auto;bottom:16px;right:max(0px,calc(50% - 230px - 140px*var(--k,1)))}.chr.wide.sam .chr-x{right:auto;left:max(0px,calc(50% - 230px - 140px*var(--k,1)))}}
@media (max-height:420px) and (min-width:600px){.chr.wide .chr-one{bottom:4px;width:150px}.chr.wide .chr-pic,.chr.wide.two .chr-pic{width:104px;height:86px}.chr.wide .chr-say,.chr.wide.two .chr-say{font-size:14px;padding:5px 9px;max-width:150px}.chr.wide .chr-say b{display:none}}
.chr.strip{height:auto;margin:12px 0 0;justify-content:flex-start;max-width:420px;padding-right:40px}.chr.strip .chr-one{animation:none}.chr.strip .chr-pic{width:100px;height:83px;animation:none}.chr.strip .chr-b{flex-direction:row}.chr.strip .chr-one{flex-direction:row-reverse}
@media (max-width:700px){.chr.strip{max-width:none;padding:0}.chr.strip .chr-one{flex-direction:column-reverse;align-items:flex-start;gap:4px}.chr.strip .chr-say{margin:0}.chr.strip .chr-x{top:20px}}
.chr-sw{display:inline-block;font:inherit;font-weight:700;min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid currentColor;background:none;color:inherit;cursor:pointer}
@media (prefers-reduced-motion:reduce){.chr *{animation:none!important}}`; document.head.append(s);
}
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-chr-off]"); if (b) { e.stopPropagation(); setOn(false); } }, true);

export function hush(el) { if (el && el.firstChild) { el.innerHTML = ""; el.classList.remove("two", "sam"); } }
export function ready(el, wide) { if (!el) return; style(); el.className = "chr" + (wide ? " wide" : ""); el.innerHTML = ""; el.hidden = !cheerOn(); if (cheerOn()) Object.values(SRC).forEach((k) => { new Image().src = IMG + k + "-cheer.webp"; }); }   // their spot is kept from the first card, so nothing jumps
export function cheer(el, m) {
  if (!el || !cheerOn()) return; hush(el); const k = why(m); if (!k) return;
  if (BIG.has(k)) { el.classList.add("two"); el.innerHTML = one("s", draw(k, "s")) + one("b", draw(k, "b")) + X; return; }
  const who = k === "brock" ? "b" : k === "sam" ? "s" : last.who === "s" ? "b" : "s"; last.who = who; el.classList.toggle("sam", who === "s"); el.innerHTML = one(who, draw(k, who)) + X;
}
// the same pull always gets the same line, so a page can draw it again and again
export function booth(m, key) {
  const k = why(m); if (!k || !cheerOn()) return ""; style(); let h = 7; for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const who = h % 2 ? "b" : "s", P = L[k][who]; return `<div class="chr strip">${one(who, P[(h >>> 3) % P.length], true)}${X}</div>`;
}
export function wireSwitch(el, changed) {
  if (!el) return; style(); const put = () => { el.innerHTML = `<button type="button" class="chr-sw" role="switch" aria-checked="${cheerOn()}">🎙 Brock and Sam: ${cheerOn() ? "on" : "off"}</button>`; if (changed) changed(cheerOn()); };
  el.addEventListener("click", (e) => { if (e.target.closest("button")) { setOn(!cheerOn()); el.querySelector("button").focus(); } });
  addEventListener("cheer:switch", put); addEventListener("storage", (e) => { if (e.key === OFF) put(); }); put();
}

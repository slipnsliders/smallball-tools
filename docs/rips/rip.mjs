// 🎁 Rip your own packs on the Rip Dashboard (Benton, Dec 24, 2026: 'The "rip" my cards should be done in the rip dashboard now to
// keep everyone on that one page'). The Rip page (../cards/open/) opens in a panel, so there is only one copy of the pack opening:
// sign-in, packs, binder, gifts and practice are all that page's. Every link to it on this page opens the panel instead.
// Address: /rips/?rip, with anything the Rip page understands behind it (?rip&practice, ?rip#book, ?rip#b<binder id>, ?rip#1064).
// Closing hides the panel and keeps it loaded, so a half-opened pack is still there. Test: node tools/rip-here-test.mjs
const PAGE = new URL("../cards/open/", import.meta.url), box = document.getElementById("rip"), root = document.documentElement;
let frame = null, from = null;
const isRip = (u) => /\/cards\/open\/(index\.html)?$/.test(u.pathname) && /^(smallball\.club|www\.smallball\.club)$|^localhost$|^127\./.test(u.hostname);
const mine = (q) => { const p = new URLSearchParams(q); ["rip", "free", "demo"].forEach((k) => p.delete(k)); return p.toString().replace(/=(?=&|$)/g, ""); };   // the part that is the Rip page's own
const here = (q, hash) => location.pathname + "?rip" + (q ? "&" + q : "") + hash;
const isOpen = () => !box.hidden && !box.classList.contains("off");

const half = (d) => !!d.querySelector("#pk, #deck") && d.getElementById("btns").hidden;   // a pack is still being opened: go back to it

function show(q, hash) {
  hash = hash || "#mine";
  if (!frame) {
    box.innerHTML = '<div class="rd-rb"><h2>Rip your packs</h2><button type="button">✕ Close</button></div>'; box.querySelector("button").onclick = close;
    frame = document.createElement("iframe"); frame.title = "Rip your packs"; frame.allow = "clipboard-write; web-share"; frame.dataset.q = q; frame.src = PAGE.href + (q ? "?" + q : "") + hash; frame.onload = settle; box.append(frame);
  } else {
    const w = frame.contentWindow;
    if (frame.dataset.q !== q) { frame.dataset.q = q; w.location.replace(PAGE.href + (q ? "?" + q : "") + hash); }
    else { try { if (w.sbCatchUp) w.sbCatchUp(); if (hash !== "#mine" || !half(w.document)) w.location.replace(w.location.href.replace(/#.*/, "") + hash); } catch (_) { /* still loading */ } }
  }
  box.hidden = false; box.inert = false; box.classList.remove("off"); root.classList.add("rd-ripping"); label(false);
  settle(); frame.focus();
}
// the browser drags this page along when the Rip page jumps to its binder, sometimes a moment late: put the panel back at the top,
// unless you've started scrolling this page yourself
let still = 0;
function settle() { const n = ++still; [0, 80, 300, 900].forEach((ms) => setTimeout(() => { if (n === still && isOpen() && innerWidth > 700) box.scrollIntoView({ block: "start" }); }, ms)); }
["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, () => { still++; }, { passive: true, capture: true }));
function hide() { if (!isOpen()) return; box.classList.add("off"); box.inert = true; root.classList.remove("rd-ripping"); if (from && from.isConnected) from.focus(); }
function close() { const p = location.search.replace(/^\?/, "").split("&").filter((x) => /^(free|demo)\b/.test(x)).join("&"); history.replaceState(null, "", location.pathname + (p ? "?" + p : "")); hide(); }
const label = (done) => { const b = box.querySelector(".rd-rb button"); b.textContent = done ? "See everyone's rips" : "✕ Close"; b.classList.toggle("done", done); };

// a link to the Rip page anywhere on this page (the cards bar's too, which sits in its own little box)
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const a = e.composedPath().find((x) => x.tagName === "A" && x.href); if (!a) return;
  const u = new URL(a.href); if (!isRip(u)) return;
  e.preventDefault(); from = a; const d = a.closest("dialog"); if (d && d.open) d.close();
  const q = mine(u.search); history.pushState(null, "", here(q, u.hash)); show(q, u.hash);
});
const route = () => { if (new URLSearchParams(location.search).has("rip")) show(mine(location.search), location.hash); else hide(); };
addEventListener("popstate", route); route();
addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen() && !document.querySelector("dialog[open]")) close(); });
addEventListener("message", (e) => { if (e.origin !== location.origin || !frame || e.source !== frame.contentWindow || !e.data || e.data.sbRip !== "done") return;
  label(true); [2500, 7000].forEach((ms) => setTimeout(() => dispatchEvent(new Event("rips:look")), ms)); });

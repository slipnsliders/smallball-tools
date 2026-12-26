// 🎮 One list of every kid game, for both pages: the six sports live in docs/derby/, the eight baseball games in docs/hit/.
// tiles() draws the grid (a tap starts that game), tray() is the same grid over a game you're playing, after() is the one that comes next.
// In the Derby a baseball game opens in a frame on the same page (docs/derby/derby.mjs), so nobody ever leaves; on /hit/ by itself a sport opens the Derby.
export const GAMES = [
  ["soccer", "Soccer", "⚽", "derby"], ["basketball", "Basketball", "🏀", "derby"], ["hockey", "Hockey", "🏒", "derby"], ["golf", "Mini golf", "⛳", "derby"], ["football", "Football", "🏈", "derby"], ["baseball", "Baseball", "⚾", "derby"],
  ["hit", "Hit", "💥", "hit"], ["catch", "Catch", "🧤", "hit"], ["pitch", "Pitch", "🎯", "hit"], ["throw", "Throw", "💪", "hit"], ["run", "Run", "🏃", "hit"], ["steal", "Steal", "💨", "hit"], ["mitt", "Mitt", "🥎", "hit"], ["inning", "Full game", "🏟️", "hit"],
].map(([k, name, icon, page]) => ({ k, name, icon, page }));
export const game = (k) => GAMES.find((x) => x.k === k);
// a grown-up can turn games off (hit-par). One they never saw starts on, unless they have turned some off. Same rule as rules in both pages.
export function on(k) { let L = {}; try { L = (JSON.parse(localStorage.getItem("hit-par")) || {}).games || {}; } catch (_) {} const x = game(k), id = x.page === "derby" ? "derby" : k; return id in L ? !!L[id] : Object.values(L).every(Boolean); }
export function after(k) { const L = GAMES.filter((x) => on(x.k) || x.k === k), i = L.findIndex((x) => x.k === k); return L.length > 1 ? L[(i + 1) % L.length] : null; }
export function tiles(box, cur, go) {
  box.classList.add("arc");
  box.replaceChildren(...GAMES.filter((x) => on(x.k)).map((x) => { const b = document.createElement("button"), i = document.createElement("i"), t = document.createElement("small"); b.type = "button"; b.dataset.k = x.k; b.dataset.page = x.page; b.title = x.name; i.textContent = x.icon; i.setAttribute("aria-hidden", "true"); t.textContent = x.name; b.append(i, t); b.setAttribute("aria-pressed", x.k === cur); b.onclick = () => go(x.k); return b; }));
  box.hidden = box.children.length < 2;
}
// the button under Go again: "Next: 🏀 Basketball"
export function nextUp(btn, cur, go) { const x = after(cur); btn.hidden = !x; if (!x) return; btn.textContent = `Next: ${x.icon} ${x.name}`; btn.onclick = () => go(x.k); }
let box = null;
export const paused = () => !!box && box.open;   // the game underneath stands still while the tray is up
export function tray(cur, go) {
  if (!box) { box = document.createElement("dialog"); box.id = "arctray"; box.setAttribute("aria-label", "Pick a game"); const h = document.createElement("h2"), g = document.createElement("div"), k = document.createElement("button"); h.textContent = "Pick a game!"; k.type = "button"; k.className = "one-play"; k.id = "arckeep"; k.textContent = "Keep playing"; k.onclick = () => box.close(); box.append(h, g, k); box.onclick = (e) => { if (e.target === box) box.close(); }; document.querySelector("#game").append(box); }
  tiles(box.children[1], cur, (k) => { box.close(); if (k !== cur) go(k); }); box.showModal();
}

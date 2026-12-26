// 🎮 One list of every kid game, for both pages: the six SmallBall Derby sports (docs/derby/), then one Quick Game of baseball (docs/hit/) with 3, 6 or 9 innings.
// Hitting, pitching, catching, throwing, running, stealing and the catcher's mitt all come up inside the Quick Game (Benton, Dec 26: "Baseball doesn't need
// the individual buttons for each mode. They just all come out in quick games"). Each still works by itself from a link (/hit/?game=catch), it just has no button.
// tiles() draws the menu (a tap starts that game), tray() is the same menu over a game you're playing, after() is the one that comes next.
// In the Derby a baseball game opens in a frame on the same page (docs/derby/derby.mjs), so nobody ever leaves; on /hit/ by itself a sport opens the Derby.
const list = (L) => L.map(([k, name, icon, page]) => ({ k, name, icon, page }));
export const GAMES = list([
  ["soccer", "Soccer", "⚽", "derby"], ["basketball", "Basketball", "🏀", "derby"], ["hockey", "Hockey", "🏒", "derby"], ["golf", "Mini golf", "⛳", "derby"], ["football", "Football", "🏈", "derby"], ["baseball", "Baseball", "⚾", "derby"],
  ["inning", "Quick Game", "🏟️", "hit"],
]), DRILLS = list([["hit", "Hit", "💥", "hit"], ["catch", "Catch", "🧤", "hit"], ["pitch", "Pitch", "🎯", "hit"], ["throw", "Throw", "💪", "hit"], ["run", "Run", "🏃", "hit"], ["steal", "Steal", "💨", "hit"], ["mitt", "Mitt", "🥎", "hit"]]), INNINGS = [3, 6, 9];
export const game = (k) => GAMES.find((x) => x.k === k) || DRILLS.find((x) => x.k === k);
// a grown-up can turn games off (hit-par). One they never saw starts on, unless they have turned some off. Same rule as rules in both pages.
export function on(k) { let L = {}; try { L = (JSON.parse(localStorage.getItem("hit-par")) || {}).games || {}; } catch (_) {} const x = game(k), id = x.page === "derby" ? "derby" : k; return id in L ? !!L[id] : Object.values(L).every(Boolean); }
export function after(k) { const L = GAMES.filter((x) => on(x.k) || x.k === k), i = L.findIndex((x) => x.k === k); if (i < 0) return L.find((x) => x.k === "inning") || L[0] || null; return L.length > 1 ? L[(i + 1) % L.length] : null; }
export function tiles(box, cur, go) {
  box.classList.add("arc");
  const L = GAMES.filter((x) => on(x.k)), sports = L.filter((x) => x.page === "derby"), label = (t) => Object.assign(document.createElement("p"), { className: "arch", textContent: t });
  box.replaceChildren(...sports.map((x) => { const b = document.createElement("button"), i = document.createElement("i"), t = document.createElement("small"); b.type = "button"; b.dataset.k = x.k; b.dataset.page = x.page; b.title = x.name; i.textContent = x.icon; i.setAttribute("aria-hidden", "true"); t.textContent = x.name; b.append(i, t); b.setAttribute("aria-pressed", x.k === cur); b.onclick = () => go(x.k); return b; }));
  if (sports.length) box.prepend(label("SmallBall Derby"));
  if (cur !== "inning" && L.some((x) => x.k === "inning")) {   // in a Quick Game already? Then its own screen has the innings
    const q = document.createElement("div"); q.className = "quick"; q.setAttribute("role", "group"); q.setAttribute("aria-label", "Quick Game of baseball");
    q.append(label("Quick Game: baseball"), ...INNINGS.map((n) => { const b = document.createElement("button"), t = document.createElement("small"); b.type = "button"; b.dataset.k = "inning"; b.dataset.len = n; b.setAttribute("aria-label", n + " innings"); t.textContent = "innings"; b.append(String(n), t); b.onclick = () => go("inning", n); return b; })); box.append(q);
  }
  box.hidden = box.querySelectorAll("button").length < 2;
}
// the button under Go again: "Next: 🏀 Basketball"
export function nextUp(btn, cur, go) { const x = after(cur); btn.hidden = !x; if (!x) return; btn.textContent = `Next: ${x.icon} ${x.name}`; btn.onclick = () => go(x.k); }
let box = null;
export const paused = () => !!box && box.open;   // the game underneath stands still while the tray is up
export function tray(cur, go) {
  if (!box) { box = document.createElement("dialog"); box.id = "arctray"; box.setAttribute("aria-label", "Pick a game"); const h = document.createElement("h2"), g = document.createElement("div"), k = document.createElement("button"); h.textContent = "Pick a game!"; k.type = "button"; k.className = "one-play"; k.id = "arckeep"; k.textContent = "Keep playing"; k.onclick = () => box.close(); box.append(h, g, k); box.onclick = (e) => { if (e.target === box) box.close(); }; document.querySelector("#game").append(box); }
  tiles(box.children[1], cur, (k, n) => { box.close(); if (k !== cur) go(k, n); }); box.showModal();
}

// 🏆 The high score board: everyone's best rounds, one board for each sport and level. T-Ball has none, because nearly every tap scores there.
// Kids play this. A player is a made-up name picked from the two lists below (never typed), only its numbers are sent, and a
// grown-up can turn the board off (hit-par: top = false), which takes the scores down. It starts on (Benton, Dec 26: "Live, but on for everyone"). What is sent: those numbers, the sport, the level, the points and how long the round took. The kid's own name, colors and look never leave the device.
// hit-top = { id, name:[a,c,n], u, best } · id = this device's secret, so only it can change its scores. The other half is derbyTopRoute in discord-bot/worker.js.
const BOT = "https://smallball-bot.bamafan425.workers.dev/derbytop";
export const V = { soccer: 1, basketball: 1, hockey: 1, golf: 1, football: 1, baseball: 1 };   // raise it here and in the bot when a sport's scoring changes: that starts a fresh board
// 40 and 40. Never change the order or take one out: the board keeps the numbers. (The bot checks the counts: DTOP_A, DTOP_C)
export const A = "Turbo Super Mighty Rocket Cosmic Lucky Zippy Bouncy Dizzy Jumbo Tiny Speedy Thunder Sparkly Wacky Jolly Fuzzy Golden Electric Sneaky Snazzy Brave Goofy Wobbly Funky Royal Frosty Sunny Magic Galaxy Zigzag Captain Major Doctor Waffle Pickle Taco Pancake Noodle Popcorn".split(" ");
export const C = "Moose🦌 Penguin🐧 Tiger🐯 Llama🦙 Otter🦦 Panda🐼 Shark🦈 Dragon🐲 Turtle🐢 Koala🐨 Fox🦊 Frog🐸 Lion🦁 Octopus🐙 Unicorn🦄 Dino🦖 Hippo🦛 Giraffe🦒 Raccoon🦝 Sloth🦥 Hedgehog🦔 Bison🦬 Eagle🦅 Owl🦉 Dolphin🐬 Whale🐳 Crab🦀 Lobster🦞 Zebra🦓 Rhino🦏 Kangaroo🦘 Flamingo🦩 Parrot🦜 Duck🦆 Bear🐻 Wolf🐺 Hamster🐹 Bunny🐰 Bee🐝 Gator🐊".split(" ").map((x) => { const at = x.search(/[^A-Za-z]/); return [x.slice(0, at), x.slice(at)]; });
const mem = { get(k, d) { try { const v = JSON.parse(localStorage.getItem("hit-" + k)); return v == null ? d : v; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem("hit-" + k, JSON.stringify(v)); } catch (_) {} } };
const any = (n) => Math.floor(Math.random() * n), roll = () => [any(A.length), any(C.length), 1 + any(99)];
export const on = () => mem.get("par", {}).top !== false, has = (sport, lvl) => sport in V && lvl > 0;
export const words = ([a, c, n]) => `${A[a] || "Super"} ${(C[c] || C[0])[0]} ${n}`, pic = ([, c]) => (C[c] || C[0])[1];
const mine = () => { const m = mem.get("top", {}); if (!m.name) { m.name = roll(); mem.set("top", m); } return m; };
async function ask(o) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try { const r = await fetch(BOT + (typeof o === "string" ? "?b=" + o : ""), { signal: stop.signal, referrerPolicy: "no-referrer", ...(typeof o === "string" ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) }) }); return await r.json(); } catch (_) { return null; } finally { clearTimeout(t); }
}
let held = null, got = null, note = "";   // held = the round just played, so it still counts if the internet comes back or a grown-up turns the board back on
const today = () => new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10);   // the board's day: midnight Eastern
const monday = () => { const d = new Date(Date.now() - 5 * 36e5); return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
async function send() {
  if (!held || !on() || (mem.get("top", {}).gone && !(await leave()))) return null; const m = mine(), h = held; if (!m.id) { m.id = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join(""); mem.set("top", m); }
  const r = await ask({ id: m.id, b: h.b, v: h.v, p: h.p, t: h.t, name: m.name }); if (!r) return null; if (held === h) held = null; if (!r.ok) { note = r.error || ""; return null; }
  const now = mem.get("top", {}); now.u = r.u; now.best = { ...now.best, [h.b]: { d: today(), w: monday(), ...r.best, at: r.me } }; mem.set("top", now); got = null; return r.me;
}
// a round is over: says where it landed ("#3 today!"), or nothing
export async function round(sport, lvl, pts, sec) {
  held = null; if (!has(sport, lvl) || pts < 1) return ""; held = { b: sport + "/" + lvl, v: V[sport], p: pts, t: Math.round(sec) };
  const me = await send(); if (!me) return ""; for (const [k, t] of [["all", "all time"], ["week", "this week"], ["day", "today"]]) if (me[k] && me[k] <= (k === "day" ? 100 : 10)) return `${words(mine().name)}, you're #${me[k]} ${t}!`; return "";
}
// a grown-up turned it off (or starts the whole game over): every score comes down. With no internet it's tried again the next time the Derby opens
export async function leave() { const m = mem.get("top", {}); if (!m.id) return true; m.gone = 1; mem.set("top", m); const r = await ask({ do: "gone", id: m.id }); if (!r || !r.ok) return false; const now = mem.get("top", {}); if (now.id === m.id) mem.set("top", { name: now.name }); got = null; return true; }
export async function sync() { const m = mem.get("top", {}); if (m.id && (m.gone || !on())) await leave(); if (on()) return send(); return null; }

// ── the screen ──
const el = (t, o, ...kids) => { const x = Object.assign(document.createElement(t), o); x.append(...kids); return x; };
let box = null, at = { sport: "soccer", lvl: 1, per: "day" };
export const paused = () => !!box && box.open;
const PER = [["day", "Today"], ["week", "This week"], ["all", "All time"]];
// games = the six sports [{ k, name, icon }], levels = their names, grown = opens the Grown-ups screen
export function open(sport, lvl, { games, levels, grown }) {
  at = { ...at, sport, lvl: Math.max(1, lvl) }; note = ""; got = null;
  if (!box) { box = el("dialog", { id: "top" }); box.setAttribute("aria-labelledby", "toph"); box.onclick = (e) => { if (e.target === box) box.close(); }; document.querySelector("#game").append(box); }
  const draw = () => {
    const m = mine(), was = document.activeElement?.dataset?.f, tab = (f, t, onn, go, small) => { const b = el("button", { type: "button", textContent: t }); b.dataset.f = f; b.setAttribute("aria-pressed", onn); if (small) b.setAttribute("aria-label", small); b.onclick = () => { go(); note = ""; draw(); }; return b; };
    const group = (c, label, L) => { const g = el("div", { className: c }, ...L); g.setAttribute("role", "group"); g.setAttribute("aria-label", label); return g; }, b = at.sport + "/" + at.lvl, G = games.find((g) => g.k === at.sport);
    if (!got || got.b !== b) { got = { b, wait: 1 }; const g = got; ask(b).then((r) => { if (got !== g) return; got = { b, r: r && r.day ? r : null }; if (box.open) draw(); }); }
    const list = el("ol", { className: "tlist" }), say = (t) => list.replaceChildren(el("li", { className: "tnone", textContent: t }));
    if (got.wait) say("Looking up the scores…"); else if (!got.r) say("The board needs the internet. Try again in a bit."); else {
      let L = got.r[at.per].slice(); const my = m.best && m.best[b], p = on() && my && (at.per === "all" || (at.per === "day" ? my.d === today() : my.w === monday())) ? my[at.per] : 0;   // your own score shows right away; the shared list can be a minute behind
      if (p && m.u) { const i = L.findIndex((r) => r.u === m.u); if (i < 0 || L[i].p <= p) { if (i >= 0) L.splice(i, 1); let j = L.findIndex((r) => r.p < p); if (j < 0) j = L.length; if (i >= 0 && i < j) j = i; L.splice(j, 0, { u: m.u, a: m.name[0], c: m.name[1], n: m.name[2], p }); } }
      const spot = L.findIndex((r) => r.u === m.u), tail = spot > 9 ? L[spot] : null; L = L.slice(0, 10); if (tail) L.push(tail);   // below the best ten you still see yourself, with your own place
      if (!L.length) say("Nobody yet. Be the first!"); else list.replaceChildren(...L.map((r, i) => { const w = [r.a, r.c, r.n], me = r.u === m.u; return el("li", { className: (me ? "me " : "") + (i < 3 ? "t" + (i + 1) : "") }, el("b", { textContent: i < 10 ? i + 1 : my.at[at.per] || "·" }), el("i", { textContent: pic(w), ariaHidden: "true" }), el("span", { textContent: words(w) + (me ? " (you)" : "") }), el("strong", { textContent: r.p })); }));
    }
    const shut = el("button", { type: "button", className: "one-alt", textContent: "Close", onclick: () => box.close() }), foot = el("div", { className: "tfoot" });
    if (on()) foot.append(el("p", {}, "On the board you're ", el("b", { textContent: pic(m.name) + " " + words(m.name) })));
    const swap = el("button", { type: "button", className: "one-alt", textContent: "New name" }); swap.dataset.f = "swap";
    swap.onclick = async () => { const m = mine(), old = m.name; m.name = roll(); mem.set("top", m); note = ""; draw(); if (!m.id) return; const r = await ask({ do: "name", id: m.id, name: m.name }); if (!r || !r.ok) { const n = mem.get("top", {}); if (String(n.name) === String(m.name)) { n.name = old; mem.set("top", n); } note = (r && r.error) || "No internet right now. Your old name stays."; } else if (got && got.r) got = null; draw(); };
    const row = el("div", { className: "trow" }); if (on()) row.append(swap); else { const j = el("button", { type: "button", className: "one-main", textContent: "Put me on the board" }); j.dataset.f = "join"; j.onclick = () => { box.close(); grown(); }; row.append(j); }
    foot.append(row, el("p", { className: "fine", role: "status", textContent: note || (on() ? "The game makes up the names. Your real name is never sent." : "A grown-up turned the board off for this device. They can turn it back on.") }));
    box.replaceChildren(el("div", { className: "gtop" }, el("h2", { id: "toph", textContent: "High scores" }), shut), group("tsp", "Which sport", games.map((g) => tab("s" + g.k, g.icon, g.k === at.sport, () => { at.sport = g.k; }, g.name))),
      group("tlv", "Which level", levels.slice(1).map((n, i) => tab("l" + i, n, i + 1 === at.lvl, () => { at.lvl = i + 1; }))), group("tpe", "Since when", PER.map(([k, t]) => tab("p" + k, t, k === at.per, () => { at.per = k; }))), el("h3", { textContent: `${G.name}, ${levels[at.lvl]}` }), list, foot);
    const self = list.querySelector(".me"); if (self) list.scrollTop = self.offsetTop - list.offsetTop - list.clientHeight / 2;   // on a phone the list scrolls: start where you are
    if (was) box.querySelector(`[data-f="${was}"]`)?.focus();
  };
  if (!box.open) box.showModal(); draw();
}

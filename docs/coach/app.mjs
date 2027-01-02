// 🧢 Coaches mode, the page. The odds and rules are in rules.mjs.
import * as R from "./rules.mjs?v=2";
import * as Q from "./jams.mjs?v=1";
const $ = (i) => document.getElementById(i), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const mem = { get: (k) => { try { return JSON.parse(localStorage.getItem("coach-" + k)); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem("coach-" + k, JSON.stringify(v)); } catch (_) { /* private window */ } } };

// ── clubs ──
const J = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.json(); };
const tidy = (s) => String(s || "").replace(/~[^~]*~/g, " ").replace(/[*_~|]+/g, " ").replace(/\s+/g, " ").trim().replace(/^[^\p{L}\p{N}('"]+/u, "");
// Clubs we never pick by ourselves (docs/hit/app.mjs's list and a few more). Anybody can still search for them
const RUDE = /^no name$|fat|beer|lager|\bales?\b|brew|miller li|budweiser|bud light|coors|guinness|amstel|heineken|samuel adams|sam adams|pabst|modelo|bourbon|\brum\b|\bgin\b|cocktail|marlboro|cigar|drunk|booze|whisk|vodka|tequila|wine|weed|bong|stoner|420|69|sex|porn|nude|naked|boob|tit|butt|ass|arse|dick|cock|penis|balls|nut(s|z)|crap|shit|sh1t|piss|poo|fart|turd|damn|hell|bitch|bastard|whore|slut|pimp|fuck|f[*]|suck|wtf|kill|murder|dead|death|blood|gun|bomb|nazi|hitler|devil|satan|drug|crack|cocaine|meth|addict|idiot|stupid|moron|loser|hate|maga|trump|buster/i;
const POS = ["", "P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"], LONG = ["", "the pitcher", "the catcher", "first", "second", "third", "short", "left", "center", "right"];
const HOUSE = { t: 0, n: "The Sandlot Nine", hat: 249, uni: 56, s10: 58, men: [["Pip", 8, "6455"], ["Marlow", 4, "7356"], ["Tuck", 7, "6655"], ["Boomer", 3, "4954"], ["Sully", 5, "5755"], ["Ozzie", 6, "6358"], ["Reed", 9, "5564"], ["Moose", 2, "4665"], ["Lefty Lou", 1, "3255"]].map(([n, pos, r], i) => man(-1 - i, n, pos, r, n === "Lefty Lou" || n === "Tuck" ? 1 : 0)) };
function man(id, n, pos, r, L) { return { id, n, pos, c: +r[0], p: +r[1], a: +r[2], g: +r[3], L }; }
let F = null; const side = [HOUSE, null], seen = new Set();
const stars = (c) => (c.s10 == null ? "" : ((c.s10 + 9) / 10).toFixed(1) + "★");
async function files() {
  const A = "../realstats/all/", [a, b, k, h, q, l] = await Promise.all([J(A + "clubs.json"), J(A + "names.json"), J("../cards/club-colors.json").catch(() => ({ c: {} })), J("../realstats/hands.json").catch(() => ({ l: [] })), J(A + "ratings.json"), J(A + "lineups.json")]);
  F = { name: new Map(b.p.map((r) => [r[0], tidy(r[1])])), left: new Set(h.l), rate: q.m, line: l.c, col: k.c, clubs: Object.entries(a.c).filter(([t]) => l.c[t]).map(([t, r]) => ({ t: +t, n: tidy(r[0]) || "Club " + t, s10: r[3] })) };
  for (const c of F.clubs) c.pow = F.line[c.t].slice(1).reduce((s, id, i) => { const r = F.rate[id] || "5555"; return s + +r[0] + +r[1] + (F.line[c.t][0][i] === "1" ? 3 * r[2] : 0); }, 0);
}
function load(t) {
  const c = F.clubs.find((r) => r.t === +t); if (!c) return null; const L = F.line[c.t], k = F.col[c.t] || [HOUSE.hat, HOUSE.uni];
  return { ...c, hat: k[0], uni: k[1], men: L.slice(1).map((id, i) => man(id, F.name.get(id) || "Player", +L[0][i], F.rate[id] || "5555", F.left.has(id) ? 1 : 0)) };
}
function even() {   // an even match: closest in stars, then closest in what the box scores say
  const y = side[0], s = y.s10 == null ? HOUSE.s10 : y.s10, pow = y.pow ?? 118; let L = [];
  for (let w = 3; L.length < 6 && w < 60; w += 3) L = F.clubs.filter((c) => c.t !== y.t && !seen.has(c.t) && c.s10 != null && Math.abs(c.s10 - s) <= w && F.col[c.t] && c.n.length > 2 && c.n.length < 25 && !RUDE.test(c.n) && !F.line[c.t].slice(1).some((id) => RUDE.test(F.name.get(id) || "")));
  if (!L.length) { if (!seen.size) return null; seen.clear(); return even(); }
  L.sort((a, b) => Math.abs(a.pow - pow) - Math.abs(b.pow - pow)); const c = L[Math.random() * Math.min(6, L.length) | 0]; seen.add(c.t); return load(c.t);
}
let picked = false;   // true once you chose the other club yourself
function use(i, c) { if (!c) return; side[i] = c; if (i === 0) { mem.set("club", c.t); if (!picked) { seen.clear(); side[1] = even(); } } $("q" + i).value = ""; $("f" + i).replaceChildren(); cards(); }
function cards() {
  side.forEach((c, i) => { if (!c) return; $("n" + i).textContent = c.n; $("s" + i).textContent = [stars(c), c.t && "ID " + c.t, i ? (picked ? "Your pick" : "An even match for you") : c.t ? "Your club" : "A made-up club, until you pick yours"].filter(Boolean).join(" · "); $("l" + i).innerHTML = c.men.map((m) => `<li><b>${POS[m.pos]}</b>${esc(m.n)}</li>`).join(""); });
  jamBox(); $("start").disabled = !side[1] || !ready; const u = new URL(location.href); for (const [k, v] of [["club", side[0].t], ["vs", picked && side[1].t], ["play", kind]]) v ? u.searchParams.set(k, v) : u.searchParams.delete(k); history.replaceState(null, "", u);
}
function find(i) {
  const q = $("q" + i).value.trim().toLowerCase(), f = $("f" + i); f.replaceChildren(); const id = (q.match(/^(?:id\s*)?#?\s*(\d+)$/) || q.match(/\/teams?\/(\d+)/) || [])[1];   // "1008", "#1008", or a pasted club link
  if (!F || (q.length < 2 && !id)) return;
  const L = F.clubs.filter((c) => (c.n.toLowerCase().includes(q) || (id && String(c.t).startsWith(id))) && c.t !== side[1 - i]?.t).sort((a, b) => (id ? (b.t === +id) - (a.t === +id) : 0) || b.n.toLowerCase().startsWith(q) - a.n.toLowerCase().startsWith(q) || (b.s10 || 0) - (a.s10 || 0)).slice(0, 6);
  if (!L.length) { f.innerHTML = `<li>${id && side[1 - i]?.t === +id ? "That club is already on the other side." : id ? "No club with that ID has a box score yet." : "No club by that name has a box score yet."}</li>`; return; }
  for (const c of L) { const li = document.createElement("li"); li.innerHTML = `<button type="button"><span>${esc(c.n)}<small>ID ${c.t}</small></span><span>${stars(c)}</span></button>`; li.firstChild.onclick = () => { if (i) picked = true; use(i, load(c.t)); }; f.append(li); }
}
for (const i of [0, 1]) { $("q" + i).oninput = () => find(i); $("q" + i).onkeydown = (e) => { if (e.key === "Enter") $("f" + i).querySelector("button")?.click(); }; }
$("even").onclick = () => { picked = false; const c = even(); if (c) use(1, c); };
const HOW = { both: ["The whole ninth", "Tied. Pitch the top, then hit."], pitch: ["Pitch", "Up 4 to 3. Get three outs."], hit: ["Hit", "Down 4 to 3. Get two runs."] };
let kind = "both", ready = false;
function hows() { $("how").innerHTML = Object.entries(HOW).map(([k, [a, b]]) => `<button class="pick" data-k="${k}" aria-pressed="${k === kind}">${a}<small>${b}</small></button>`).join(""); }
$("how").onclick = (e) => { const b = e.target.closest("button"); if (b) { kind = b.dataset.k; hows(); cards(); } };

// ── the men: SmallBall's own art and recolor (same code as docs/hit/app.mjs) ──
let ART, SHEET; const coats = new Map();
const hsv = (r, g, b) => { const n = Math.max(r, g, b), m = Math.min(r, g, b), s = n ? (n - m) / n : 0; let h = 0; if (s) { const l = n - m, c = (n - r) / l, u = (n - g) / l, d = (n - b) / l; h = r === n ? d - u : g === n ? 2 + c - d : 4 + u - c; h /= 6; if (h < 0) h += 1; } return [h, s, n / 255]; };
const rgb = (h, s, v) => { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return [f(5), f(3), f(1)]; };
function kitPal(pal, hat, uni, skin) {
  const hh = (hat & 15) / 15, hs = (hat >> 4 & 15) / 15, uh = (uni & 7) / 7, us = (uni >> 3 & 7) / 7, ua = (uni >> 6 & 3) / 3, ss = (skin & 3) / 3;
  return pal.map(([r, g, b, a], i) => {
    if (i < 4) return [r, g, b, Math.round(a * .6)];
    const [h, s, v] = hsv(r, g, b), lift = (e, t, n) => Math.min(1, v * (e * (n - t) + t));
    if (s < .07 || (h > .34 && s < .2)) return [...rgb(uh, ua, lift(us, .5, 1.2)), a];
    if (h > .58 && h < .7) return [...rgb(hh, hs, v), a];
    if (a < 255 && h > .2 && h < .4) return [r, g, b, a];
    return [...rgb(h, s, lift(ss, .4, 1.3)), a];
  });
}
function paint(hat, uni, skin) {
  const k = hat + "," + uni + "," + skin; if (coats.has(k)) return coats.get(k);
  const c = document.createElement("canvas"); c.width = ART.w; c.height = ART.h; const x = c.getContext("2d"), im = x.createImageData(ART.w, ART.h), d = im.data, pal = kitPal(ART.pal, hat, uni, skin);
  for (let i = 0; i < SHEET.length; i++) { const q = SHEET[i]; if (q) { const p = pal[q]; d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = p[3]; } }
  x.putImageData(im, 0, 0); if (coats.size > 3) coats.delete(coats.keys().next().value); coats.set(k, c); return c;
}

// ── the field ──
const HOME = [399, 564], E1 = [127, -89], E3 = [-126, -89], MOUND = [399, 480], BASE = [HOME, [526, 475], [399, 388], [273, 475], HOME];
const at = (deg, r) => { const t = deg * Math.PI / 180, a = Math.cos(t) * r, b = Math.sin(t) * r; return [HOME[0] + a * E1[0] + b * E3[0], HOME[1] + a * E1[1] + b * E3[1]]; };
const wall = (d) => 2.72 + .6 * Math.sin(d * Math.PI / 90), mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], way = (a, b) => (Math.round(Math.atan2(b[0] - a[0], a[1] - b[1]) / (Math.PI / 4)) + 8) % 8, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ORD = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"], WHO = [3, 4, 6, 5, 9, 8, 7, 1];   // the drawn fielders' scorebook numbers
const NAMES = { k: "Strikeout", dp: "Double play", go: "Out", lo: "Out", fo: "Out", bb: "Walk", s: "Single", d: "Double", t: "Triple", hr: "Homer" }, HIT = ["s", "d", "t"], REACH = ["bb", "s", "d", "t", "hr"];
const COLS = { hit: { k: "#59637a", dp: "#7c1524", go: "#80502b", bb: "#2c8a4b", s: "#2c8a4b", d: "#1f78b8", t: "#7450c8", hr: "#a87000" }, pitch: { k: "#1f78b8", dp: "#7450c8", go: "#2a7f47", bb: "#80502b", s: "#a8501c", d: "#a83226", t: "#8b2340", hr: "#5f1030" } };
let G = null, heat = [], over = -1, img = {}, ph = "", call = null, film = null, tau = 0, last = 0, win = [30, 100, 740, 500], w = 0, h = 0, dpr = 1, ms = 1, us, them;
const c = $("cv").getContext("2d"), YOU = () => G.T[0], FOE = () => G.T[1], bat = () => (G.half === "hit" ? YOU() : FOE()), glove = () => G.field || (G.half === "hit" ? FOE() : YOU()), M = () => bat().men[G.at], hitting = () => G.half === "hit";
const setNow = () => (hitting() ? R.autoSet(M(), G.b, G.o) : call[2]), val = (x) => G.C.worth(G.at, G.b, G.o, G.r, x), now = () => G.C.value(G.at, G.b, G.o, G.r), pc = (v) => (v > .995 && v < 1 ? "99%" : Math.round(v * 100) + "%");
const name = (x) => (x[0] === "walk" ? "Walk him" : (hitting() ? R.TYPES : R.PITCHES)[x[0]] + " " + R.where(G.half, x)), odds = (x) => G.C.odds(G.at, x, G.b, G.o), reach = (o) => o.slice(5).reduce((a, b) => a + b, 0), lower = (s) => s[0].toLowerCase() + s.slice(1);
const coach = () => (hitting() ? "Nico" : "Dottie Mae"), face = (p) => { $("coach").src = `img/${hitting() ? "nico" : "dottie"}-${p}.webp`; $("coach").alt = coach(); };
let played = 0;
function start() { begin(side[1], (T) => { const g = R.game(kind, ...T); return { kind, C: g.C, bottom: g.bottom, half: g.half, at: kind === "both" || !played ? 0 : Math.random() * 9 | 0, you: g.runs[0], foe: g.runs[1], need: kind === "hit" ? 2 : 0, stop: kind === "pitch" ? 2 : 5 }; }); }
function begin(f, make) {
  const T = [side[0], f].map((s) => R.teamOf(s.men)); G = { T, vs: f, b: 0, o: 0, r: 0, log: [], good: 0, ...make(T) }; played++;
  const y = side[0], same = y.hat === f.hat && y.uni === f.uni; us = paint(y.hat, y.uni, 1); them = same ? paint(0xf5, 8, 2) : paint(f.hat, f.uni, 2);
  $("intro").hidden = $("setup").hidden = true; $("play").hidden = false; call = null; size(); $("play").scrollIntoView({ block: "start" }); ask();
}
function leave() { ph = ""; G = null; $("intro").hidden = $("setup").hidden = false; $("play").hidden = true; scrollTo(0, 0); jamBox(); }
function sb() { $("sb").innerHTML = `<span>${G.kind === "both" && !hitting() ? "Top" : "Bottom"} ${G.inn || "9th"}</span><span>Them<b>${G.foe}</b> &nbsp;You<b>${G.you}</b></span><span>Outs${[0, 1, 2].map((i) => `<i class="${i < G.o ? "o" : ""}"></i>`).join("")}</span><span>Win<b>${pc(G.end ?? G.now?.after ?? now())}</b></span>`; }
const LOOK = { std: "They’re in their normal spots.", left: "They’re shading toward left field.", right: "They’re shading toward right field.", in: "Their infield is in, to cut off the run.", deep: "Their outfield is deep." };
const scout = (m) => (m.p >= 7 && m.c <= 4 ? "Big power, but he swings through a lot." : m.p >= 7 ? "He can hit it out. Careful." : m.c >= 7 ? "He puts everything in play." : m.c <= 3 ? "He misses a lot." : m.p <= 2 ? "Not much power." : "A little of everything.") + (m.L ? " Bats left." : "");
const sk = (L) => `<div class="sk">${L.map(([n, v]) => `<div style="--v:${v * 10 + 10}%">${n}<b>${v + 1}</b></div>`).join("")}</div>`;
function ask() {
  ph = "ask"; $("board").classList.add("asking"); film = null; G.now = null; $("call").textContent = ""; const m = M(), h = hitting(); if (h) call = [call && R.TYPES[call[0]] ? call[0] : "line", -1]; else call = call && R.PITCHES[call[0]] ? [call[0], -1, "std", 0] : ["fast", -1, "std", 0];
  sb(); face("point"); $("top").innerHTML = `<h2>${esc(m.n)} is up, batting ${ORD[G.at]}</h2><p>${h ? LOOK[setNow()] + (m.L ? " He bats left." : "") : scout(m)}${G.twist || ""}</p>` + sk([["Contact", m.c], ["Power", m.p], [h ? "Their pitcher" : "Your pitcher", glove().arm]]);
  $("ty").hidden = !h; $("mound").hidden = h; $("strip").hidden = false;
  if (h) $("ty").innerHTML = Object.entries(R.TYPES).map(([k, n]) => `<button class="pick" data-t="${k}">${n}</button>`).join("");
  else $("mound").innerHTML = `<div><div id="zone"></div><div class="ax">${(m.L ? ["Outside", "Inside"] : ["Inside", "Outside"]).map((x) => `<span>${x}</span>`).join("")}</div></div><div id="throws">${Object.entries(R.PITCHES).map(([k, n]) => `<button class="pick" data-t="${k}">${n}</button>`).join("")}<label>Your fielders<select id="set">${Object.entries(R.SETS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label></div>`;
  if (!h) $("set").onchange = () => pick([call[0], call[1], $("set").value]);
  pick(call);
}
function pick(x) {
  if (ph !== "ask") return; const h = hitting(); call = h || x[0] === "walk" || x[1] < 0 ? x : R.pitchCall(M(), x[0], x[1], x[2]);
  document.querySelectorAll("#ty button,#throws button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === call[0])); if (!h) $("set").value = call[2]; spots(); zone(); told();
  const set = call[1] >= 0;
  $("acts").innerHTML = `<button class="go" id="roll" ${set ? "" : "disabled"}>${set ? "Roll the dice" : h ? "Tap a zone on the field" : "Tap a spot in the zone"}</button><div class="two"><button class="alt" id="ask">Ask ${h ? "Nico" : "Dottie"}</button>${h || G.noWalk ? "" : '<button class="alt" id="bb">Walk him</button>'}</div>`;
  $("roll").onclick = roll; $("ask").onclick = () => { const b = best()[1]; pick(b); $("info").insertAdjacentHTML("beforeend", `<p style="margin-top:6px">${coach()}: “${why(b)}”</p>`); }; if ($("bb")) $("bb").onclick = () => pick(["walk", 4, "std", 0]);
}
const best = () => G.C.best(G.at, G.b, G.o, G.r);
function why(x) {
  const m = M(), n = esc(m.n), q = R.where(G.half, x), t = x[0];
  if (hitting()) return t === "bunt" ? (G.b ? `Bunt it ${q} and move the runner up.` : `Surprise them. Bunt it ${q} and run.`) : t === "fence" ? `${n} has the power. Let him swing for it ${q}.` : t === "fly" ? ((G.b & 4) && G.o < 2 ? `Get it in the air ${q}. Even an out can score the run.` : `Lift it ${q}. He can drive it.`) : t === "ground" ? (setNow() === "in" ? `They’re playing in. Shoot one ${q}.` : `There’s a hole. Put it on the ground ${q}.`) : `Line one ${q}, where they aren’t.`;
  if (t === "walk") return `Don’t let ${n} beat you. Put him on and get the next one.`; const low = x[1] > 5, s = { std: "", left: " Shade left for it.", right: " Shade right for it.", in: " Bring the infield in and cut off the run.", deep: " Play the outfield deep, just in case." }[x[2]];
  return `${R.PITCHES[t]}, ${q}. ${(G.b & 1) && G.o < 2 && low ? "We want the double play ball." : t === "curve" ? "He’ll swing right over it." : t === "change" ? "Get him out in front of it." : low ? "Let him beat it into the ground." : t === "fast" ? "He can’t catch up to that." : "Don’t give him anything to drive."}${s}`;
}
function spots() {
  document.querySelectorAll(".spot").forEach((e) => e.remove()); heat = []; over = -1; $("field").classList.toggle("aim", ph === "ask" && hitting()); if (ph !== "ask" || !hitting()) return; const L = call[0] === "bunt" ? R.BUNTS : R.SPOTS;
  L.forEach((a, i) => { const x = [call[0], i], p = reach(odds(x)), e = document.createElement("button"), q = at(a, call[0] === "bunt" ? (i === 1 ? 1.22 : .74) : 2.2); heat.push(p); e.className = "spot"; e.style.left = (q[0] - win[0]) / win[2] * 100 + "%"; e.style.top = (q[1] - win[1]) / win[3] * 100 + "%"; e.setAttribute("aria-pressed", i === call[1]); e.setAttribute("aria-label", `${name(x)}, ${p} percent hit`); e.innerHTML = `<span>${p}<small>%</small></span>`; e.onclick = () => pick(x); $("field").append(e); });
}
// The zones painted on the grass: one slice per spot, brightest where that kind of ball comes down
const heatOf = (p) => (p >= 45 ? "64,224,112" : p >= 31 ? "255,200,30" : "255,84,56"), cuts = (L) => [90, ...L.slice(1).map((a, i) => (a + L[i]) / 2), 0];
const LAND = { ground: [1.1, 2.3], line: [1.75, 2.4], fly: [2.15, 0], fence: [0, 0], bunt: [.35, 1] };
function slice(a, b, r0, r1) { const q = w / win[2], n = 10, put = (d, r, first) => { const p = at(d, typeof r === "function" ? r(d) : r); c[first ? "moveTo" : "lineTo"]((p[0] - win[0]) * q, (p[1] - win[1]) * q); }; c.beginPath(); for (let i = 0; i <= n; i++) put(a + (b - a) * i / n, r0, !i); for (let i = n; i >= 0; i--) put(a + (b - a) * i / n, r1); c.closePath(); }
function zones(t) {
  const type = call[0], L = type === "bunt" ? R.BUNTS : R.SPOTS, C = cuts(L), far = type === "bunt" ? 1.38 : wall, [r0, r1] = LAND[type], from = type === "fence" ? (d) => wall(d) - .3 : r0, to = type === "fence" ? (d) => wall(d) + .3 : r1 || wall, one = call[1];
  c.lineJoin = "round"; L.forEach((_, i) => {
    const me = i === one, hot = me || (one < 0 && i === over), dim = one >= 0 && !me && i !== over, col = heatOf(heat[i]), a = C[i], b = C[i + 1];
    c.fillStyle = `rgba(${col},${dim ? .08 : hot ? .26 : .15})`; slice(a, b, .12, far); c.fill(); c.fillStyle = `rgba(${col},${dim ? .2 : hot ? .5 : .36})`; slice(a, b, from, to); c.fill();
    c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1; slice(a, b, .12, far); c.stroke();
  });
  if (one >= 0) { c.strokeStyle = "#fff"; c.lineWidth = calm ? 3 : 3 + Math.sin(t * 5) * .8; slice(C[one], C[one + 1], .12, type === "fence" ? to : far); c.stroke(); }
}
const spotAt = (e) => {   // which slice a tap or the mouse is in
  const b = $("cv").getBoundingClientRect(), x = win[0] + (e.clientX - b.left) / b.width * win[2] - HOME[0], y = win[1] + (e.clientY - b.top) / b.height * win[3] - HOME[1], D = E1[0] * E3[1] - E3[0] * E1[1], u = (x * E3[1] - y * E3[0]) / D, v = (E1[0] * y - E1[1] * x) / D, d = Math.atan2(v, u) * 180 / Math.PI, r = Math.hypot(u, v);
  if (r < .1 || d < -6 || d > 96) return -1; const C = cuts(call[0] === "bunt" ? R.BUNTS : R.SPOTS); return cl(C.findIndex((k, i) => i && d >= k) - 1, 0, C.length - 2);
};
$("cv").onclick = (e) => { if (ph !== "ask" || !hitting()) return; const i = spotAt(e); if (i >= 0) pick([call[0], i]); };
$("field").onpointermove = (e) => { over = e.pointerType === "mouse" && ph === "ask" && hitting() ? spotAt(e) : -1; }; $("field").onpointerleave = () => { over = -1; };
function zone() {
  if (hitting()) return; const z = $("zone"), m = M(), t = R.PITCHES[call[0]] ? call[0] : "fast"; z.replaceChildren();
  for (let i = 0; i < 9; i++) { const l = m.L ? (i / 3 | 0) * 3 + 2 - i % 3 : i, x = R.pitchCall(m, t, l, call[2]), p = reach(odds(x)), b = document.createElement("button"); b.style.setProperty("--c", p <= 37 ? "#1f6b3a" : p <= 46 ? "#7a5410" : "#8f2f22"); b.textContent = p + "%"; b.setAttribute("aria-pressed", l === call[1] && t === call[0]); b.setAttribute("aria-label", `${name(x)}, ${p} percent he gets on base`); b.onclick = () => pick(x); z.append(b); }
}
const order = () => (hitting() ? R.OUT.map((_, i) => i) : R.OUT.map((_, i) => 9 - i));   // the bar always runs from worst to best for you
const parts = (o) => { const L = []; for (const i of order()) { const k = ["lo", "fo"].includes(R.OUT[i]) ? "go" : R.OUT[i], e = L.find((x) => x[0] === k); if (e) e[1] += o[i]; else L.push([k, o[i]]); } return L.filter((x) => x[1]); };
const bar = (o, r) => parts(o).map(([k, p]) => `<span style="width:${p}%;background:${COLS[G.half][k]}">${p > 6 ? p : ""}</span>`).join("") + (r == null ? "" : `<em style="left:${r - .5}%"></em>`);
const label = (k, x) => (k === "k" && x[0] === "bunt" ? "Popped up" : NAMES[k]), legend = (o, x) => `<div class="lg">${parts(o).map(([k, p]) => `<span><i style="background:${COLS[G.half][k]}"></i>${label(k, x)} <b>${p}%</b></span>`).join("")}</div>`;
function told() {
  if (call[1] < 0) { $("strip").hidden = true; $("info").innerHTML = `<p>${hitting() ? "Pick a kind of hit. Then tap a zone on the field. The number is his chance of a hit there, and the bright part is where the ball comes down." : "Pick a pitch, then where to put it. The numbers are his chance to get on base, so low is good."}</p>`; return; }
  const o = odds(call); $("strip").hidden = false; $("strip").innerHTML = bar(o); $("info").innerHTML = legend(o, call) + `<p style="margin-top:6px"><b>${name(call)}.</b> Win chance with this call: <b>${pc(val(call))}</b></p>`;
}
function roll() {
  if (ph !== "ask" || call[1] < 0) return; ph = "roll"; const o = odds(call), n = 1 + Math.floor((window.__roll ? window.__roll() : Math.random()) * 100); let s = 0, res = "k"; for (const i of order()) { s += o[i]; if (n <= s) { res = R.OUT[i]; break; } }
  spots(); if ($("park").getBoundingClientRect().top < 0) $("play").scrollIntoView({ block: "start" }); $("ty").hidden = $("mound").hidden = true; $("acts").innerHTML = '<div class="dice"><u id="d1">0</u><u id="d2">0</u><span>Higher is better</span></div>';
  if (call[0] === "walk") { $("strip").hidden = true; $("acts").innerHTML = ""; return go(res, 0, o); }
  const T = calm ? 0 : 1000, t0 = performance.now(), show = (v) => { const q = v === 100 ? "00" : String(v).padStart(2, "0"); $("d1").textContent = q[0]; $("d2").textContent = q[1]; $("strip").innerHTML = bar(o, v); }; let k = -1;
  const spin = () => { const e = performance.now() - t0, j = Math.floor(e / (50 + e * .1)); if (e < T) { if (j !== k) { k = j; show(1 + Math.floor(Math.random() * 100)); } setTimeout(spin, 30); } else { show(n); setTimeout(() => go(res, n, o), calm ? 0 : 350); } }; spin();
}
// Which ball he hit: your own call when you hit, otherwise one that fits the pitch and what happened
function ballOf(res) {
  if (hitting()) return [call[0], (call[0] === "bunt" ? R.BUNTS : R.SPOTS)[call[1]]]; if (res === "k" || res === "bb") return ["line", 45];
  const want = { go: ["ground"], dp: ["ground"], lo: ["line"], fo: ["fly", "fence"], hr: ["fly", "fence"], t: ["line", "fly"], d: ["line", "fly"], s: ["ground", "line"] }[res], L = R.spread(M(), call[0], call[1]).filter(([t, i]) => want.includes(t) && (R.SPOTS[i] < 45) === (call[3] === 1) && (res !== "s" || i % 6)), sum = L.reduce((a, x) => a + x[2], 0); let r = Math.random() * sum;
  for (const [t, i, p] of L) if ((r -= p) <= 0) return [t, R.SPOTS[i]]; return [want[0], call[3] ? 34 : 56];
}
function go(res, n, o) {
  const set = setNow(), [type, a] = ballOf(res), b = best(), v = val(call), r = R.play(res, G.b, G.o, R.flags(G.half, call, set));
  G.now = { res, n, o, r, v, b, a, type, set, call, m: M(), half: G.half, after: now() }; film = shoot(res, type, a, set, r); ph = "film"; tau = calm ? film.end : -1.05; if (calm) done();
}
// The little movie: where the ball goes, who fields it, and everybody's legs
function shoot(res, type, a, set, r) {
  const Fd = R.fielders(set), men = [...Fd.inf.map((f) => at(...f)), ...Fd.of.map((f) => at(...f)), MOUND], near = (g, o) => g.map((f, i) => [Math.abs(f[0] - a), i + o]).sort((x, y) => x[0] - y[0])[0][1], hit = HIT.includes(res), air = type === "fly" || type === "fence", none = res === "k" || res === "bb";
  const f = { res, type, men, who: -1, to: null, D: .5, up: 0, th: [], go: {}, legs: [], end: 1.2 };
  if (!none) {
    if (res === "hr") { f.to = at(a, wall(a) + .42); f.D = 2.3; f.up = 150; }
    else if (type === "bunt") { f.who = a > 60 ? 3 : a < 30 ? 0 : 7; f.to = at(a, hit ? .72 : .55); f.D = hit ? 1.05 : .8; f.up = 4; }
    else if (hit) { f.who = near(Fd.of, 4); const D = res === "s" ? (type === "ground" ? 2.3 : 2.02) : res === "d" ? 2.5 : 2.8, edge = a > 80 || a < 10; f.to = at(edge ? (a > 45 ? 80 : 10) : a, Math.min(D, wall(a) - .16)); f.D = type === "ground" ? 1.5 : type === "line" ? 1.05 : 1.9; f.up = type === "ground" ? 5 : type === "line" ? 26 : 100; }
    else { f.who = air ? near(Fd.of, 4) : near(Fd.inf, 0); const p = men[f.who]; f.to = air ? mix(p, at(a, 2.45), .5) : p; f.D = type === "ground" ? .95 : type === "line" ? .55 : type === "fly" ? 2 : 2.3; f.up = type === "ground" ? 5 : type === "line" ? 22 : 125; }
  }
  const catchAt = f.D + (hit ? .35 : 0), ground = (res === "go" || res === "dp") && (type === "ground" || type === "bunt"); f.got = catchAt; let t = catchAt + .28, p = f.to, t2 = 0, t1 = 0;
  const toss = (b) => { const d = Math.max(.22, dist(p, BASE[b]) / 330); f.th.push({ from: p, to: BASE[b], go: t, in: t + d, b }); t += d + .2; p = BASE[b]; return t - .2; };
  if (ground) { if (res === "dp") t2 = toss(2); if (f.who === 0 && res === "go") { t1 = catchAt + .5; f.go[0] = [BASE[1], t1, 1]; } else { t1 = toss(1); if (f.who !== 0) f.go[0] = [BASE[1], .8]; } if (res === "dp") f.go[f.who === 2 ? 1 : 2] = [BASE[2], t2 - .05]; }
  else if (hit) { toss(2); f.go[a > 45 ? 1 : 2] = [BASE[2], 1.2]; }
  for (const [from, to, x] of r.moves) { const legs = Math.max(0, to - from), wait = air && !hit && res !== "hr" && from ? f.D : 0, X = x ? (from === 0 ? (ground ? t1 : f.D) : t2 || f.D) : 0; f.legs.push({ from, to, x: X, wait, T: Math.max(.1, x ? X + .12 : legs * (res === "hr" ? .72 : res === "bb" ? 1.15 : .95) + (from ? 0 : .25)) }); }
  f.end = res === "k" ? 1 : Math.max(res === "bb" ? 0 : f.D, ...f.th.map((x) => x.in), ...f.legs.map((l) => (l.x ? l.x + .4 : l.wait + l.T))) + .35; return f;
}
function done() {
  const g = G.now, r = g.r, h = g.half === "hit", m = g.m, team = glove(); ph = "told"; $("board").classList.remove("asking"); G.b = r.bases; G.o = r.outs; G.r += r.runs; if (h) G.you += r.runs; else G.foe += r.runs; G.at = (G.at + 1) % 9;
  const cost = g.b[0] - g.v, ok = cost < .025, bunt = g.type === "bunt", safe = REACH.includes(g.res), nice = safe === h; if (ok) G.good++; if (G.jam) { G.pts.push(Q.points(cost)); G.first ||= g.call[0] === "walk" ? "walk" : g.call[0] + "/" + g.call[1]; } G.log.push([m.n, lower(name(g.call)), label(g.res, g.call), h]);
  const half = G.o > 2 || (h ? G.r >= G.need : G.r >= G.stop), swap = half && !h && G.kind === "both" && G.r < G.stop, over = half && !swap;
  if (over) G.end = G.you > G.foe ? 1 : G.you === G.foe ? .5 : 0;
  if (swap) { G.need = G.r + 1; G.C = G.bottom(G.need); G.next = 1; }
  g.after = over ? G.end : swap ? G.C.value(0, 0, 0, 0) : now();
  if (G.jam && !G.practice) jamKeep(over);
  const runs = r.runs && !(g.res === "hr" && r.runs === 1) ? (r.runs > 1 ? `, ${r.runs} score` : g.res === "go" || g.res === "fo" || g.res === "dp" ? ", but a run scores" : ", a run scores") : "";
  $("call").textContent = over && h && G.end === 1 ? "You win it!" : over && !h && G.end === 1 ? "Ballgame!" : label(g.res, g.call) + runs + (safe || g.res === "k" && !bunt ? "!" : "");
  const w = film.who >= 0 ? WHO[film.who] : 0, f = w && team.men.find((q) => q.pos === w), to = f ? ` to ${esc(f.n)} ${w > 6 ? "in " : w > 1 ? "at " : "on "}${w === 1 ? "the mound" : LONG[w]}` : "";
  const did = { k: bunt ? "pops up the bunt" : "strikes out", dp: g.type === "line" ? `lines into two${to}` : `hits into two${to}`, go: `${bunt ? "bunts out" : "grounds out"}${to}`, lo: `lines out${to}`, fo: `flies out${to}`, bb: "walks", s: "singles", d: "doubles", t: "triples", hr: "homers" }[g.res], liked = g.b[1][0] === "walk" ? "walked him" : `gone ${lower(name(g.b[1]))}`;
  const v = ok ? (nice || g.call[0] === "walk" ? "Good call, and it paid off." : "Good call, tough roll. You’d make that one again.").replace("and it paid off", g.call[0] === "walk" ? "take the open base" : "and it paid off") : cost < .07 ? `Fair call. I’d have ${liked}.` : `${nice ? "You got away with one" : h ? "That was a long shot" : "I didn’t love that one"}. I’d have ${liked}.`;
  sb(); face(nice || ok ? "proud" : "point"); $("top").innerHTML = `<h2>${g.n ? `Rolled ${g.n}: ` : ""}${esc(m.n)} ${did}</h2><p>${coach()}: “${v}”</p>`; $("info").innerHTML = g.n ? legend(g.o, g.call) : "";
  $("acts").innerHTML = `<button class="go" id="next">${over ? "See how you did" : swap ? "Go hit" : esc(M().n) + " is up next"}</button>`; $("next").onclick = over ? (G.jam ? jamEnd : end) : () => { if (G.next) { Object.assign(G, { next: 0, half: "hit", at: 0, b: 0, o: 0, r: 0 }); call = null; } ask(); }; $("next").focus({ preventScroll: true });
}
function end() {
  ph = "end"; const e = G.end, s = `${Math.max(G.you, G.foe)} to ${Math.min(G.you, G.foe)}`; $("strip").hidden = true; face(e ? "proud" : "point"); $("top").innerHTML = `<h2>${e === 1 ? `You beat ${esc(G.vs.n)}, ${s}!` : e ? `Tied with ${esc(G.vs.n)}. On to extras!` : `${esc(G.vs.n)} win, ${s}`}</h2><p>Good calls: <b>${G.good} of ${G.log.length}</b>. The dice do the rest.</p>`;
  $("info").innerHTML = `<ul class="log">${G.log.slice(-9).map((l) => `<li><span><b>${esc(l[0])}</b> ${l[1]}</span><b>${l[2]}</b></li>`).join("")}</ul>`; $("acts").innerHTML = '<button class="go" id="again">Play it again</button><button class="alt" id="swap">Change clubs</button>'; $("again").onclick = start; $("swap").onclick = leave;
}
// ── 🧢 Today's Jam ── one spot a day, the same for everybody. Your first try counts; it's kept after every batter, so a closed tab doesn't lose it
const JAMS = "https://smallball-bot.bamafan425.workers.dev/coachjam", FOES = { ...Q.RIVALS, men: Q.RIVALS.men.map(([n, pos, r], i) => man(-20 - i, n, pos, r, n === "Ringo" || n === "Zip" ? 1 : 0)) };
const LET = (p) => p.reduce((a, b) => a + b, 0) / p.length, TWIST = (j) => (j.wind > 1 ? " The wind is blowing out." : j.wind ? " Nothing carries tonight." : "") + (j.noWalk ? " No walking him on purpose." : ""), WON = { hit: ["They held on", "You tied it", "You won it"], pitch: ["They won it", "They tied it", "You got out of it"] };
let jd = Q.today(), crowdOf = {};
const jamRow = () => { const x = mem.get("jam"); return x && x.d === jd ? x : null; }, straight = () => { const s = mem.get("days"); return s && (s.d === jd || s.d === Q.before(jd)) ? s.n : 0; };
const diamond = (b) => `<svg viewBox="0 0 64 50" width="92" height="72" role="img" aria-label="${["", "first", "second", "first and second", "third", "first and third", "second and third", "the bases loaded"][b] ? "Men on " + ["", "first", "second", "first and second", "third", "first and third", "second and third", "all three bases"][b] : "Nobody on"}">${[[46, 30, 1], [32, 16, 2], [18, 30, 4]].map(([x, y, k]) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" transform="rotate(45 ${x} ${y})" fill="${b & k ? "#f2b705" : "#1d4033"}" stroke="#f4ebd9" stroke-width="2"/>`).join("")}</svg>`;
function jamBox() {
  if (!$("jam")) return; jd = Q.today(); const j = Q.jamOf(jd), x = jamRow(), n = Q.number(jd), [hh, mm] = new Intl.DateTimeFormat("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" }).format(Date.now()).split(":").map(Number), left = 1440 - hh * 60 - mm, H = Math.floor(left / 60), days = straight();
  $("jam").innerHTML = `<div class="jm">${diamond(j.b)}<div><p class="jk">Today’s Jam #${n}</p><h2>${j.n}</h2><p>${j.t}</p><p class="js"><b>${j.h ? "You hit" : "You pitch"}</b><b>You ${j.s[0]}, them ${j.s[1]}</b><b>${["Nobody", "One", "Two"][j.o]} out</b></p></div></div>` +
    (x && x.done ? `<p class="jr">Your calls: <b>${Q.grade(x.g)}</b> · ${WON[j.h ? "hit" : "pitch"][x.w]}${days > 1 ? ` · ${days} days straight` : ""}</p><div id="jc"></div>` : "") +
    `<div class="jb"><button class="${x && x.done ? "alt" : "go"}" id="jgo">${x && x.done ? "Play it again for practice" : x ? "Finish today’s jam" : "Play today’s jam"}</button><span>${x && x.done ? "" : side[0].t ? `With ${esc(side[0].n)}. Your first try counts.` : "Find your club below first, or play with the Sandlot Nine. Your first try counts."} New jam in ${H ? H + (H === 1 ? " hour" : " hours") : left + " minutes"}.</span></div>`;
  $("jgo").disabled = !ready; $("jgo").onclick = () => jamStart(!!(x && x.done)); if (x && x.done) { crowd($("jc"), x); jamSend(); }
}
function jamStart(practice) {
  jd = Q.today(); const j = Q.jamOf(jd), x = practice ? null : jamRow(), was = side[0]; if (x && x.club !== was.t) side[0] = load(x.club) || HOUSE;   // finish with the club you started with
  begin(FOES, (T) => { const g = R.jam(j, ...T); return { kind: "jam", jam: j, day: jd, practice, club: side[0].t, C: g.C, half: g.half, field: g.field, stop: g.stop, need: g.stop, at: j.at, b: j.b, o: j.o, you: j.s[0], foe: j.s[1], inn: j.inn, noWalk: j.noWalk, twist: TWIST(j), pts: [], first: "", ...(x && x.st) }; }); side[0] = was;
}
function jamKeep(over) {
  const row = { d: G.day, club: G.club, st: { at: G.at, b: G.b, o: G.o, r: G.r, you: G.you, foe: G.foe, log: G.log, good: G.good, pts: G.pts, first: G.first } };
  if (over) { Object.assign(row, { done: 1, g: Math.round(LET(G.pts)), w: G.end === 1 ? 2 : G.end ? 1 : 0, c: G.first, side: G.half, st: 0 }); const s = mem.get("days"); if (!s || s.d !== G.day) mem.set("days", { d: G.day, n: s && s.d === Q.before(G.day) ? s.n + 1 : 1 }); }
  mem.set("jam", row); if (over) jamSend();
}
let sending = null;
function jamSend() {   // your first call and grade, no name and no club. If it doesn't get through, it goes with the next visit
  const x = mem.get("jam"); if (!x || !x.done || x.sent || sending) return sending; let id = mem.get("me"); if (!id) mem.set("me", id = [...crypto.getRandomValues(new Uint8Array(16))].map((v) => v.toString(16).padStart(2, "0")).join(""));
  return sending = fetch(JAMS, { method: "POST", body: JSON.stringify({ id, d: x.d, side: x.side, c: x.c, w: x.w, g: x.g }) }).then((r) => r.json().then((o) => { if (o.ok) crowdOf[x.d] = o; if (o.ok || r.status === 400) mem.set("jam", { ...x, sent: 1 }); })).catch(() => {}).finally(() => { sending = null; });
}
async function crowd(el, x) {   // how everyone called it
  el.innerHTML = "<p>Counting everyone’s calls…</p>"; await jamSend(); let o = crowdOf[x.d]; if (!o) try { o = await J(JAMS + "?d=" + x.d); if (o.ok) crowdOf[x.d] = o; } catch (_) { /* the bot is out: say so below */ }
  if (!el.isConnected) return; if (!o || !o.ok) { el.innerHTML = "<p>Everyone’s calls didn’t load. Try again in a bit.</p>"; return; } if (o.n < 2) { el.innerHTML = "<p>You’re the first one today. Come back later to see how everyone called it.</p>"; return; }
  const by = {}, name = { ...R.TYPES, ...R.PITCHES, walk: "Walk him" }, mine = x.c.split("/")[0], pct = (v) => Math.round(v / o.n * 100); for (const [k, v] of Object.entries(o.calls)) { const t = k.split("/")[0]; by[t] = (by[t] || 0) + v; }
  const top = Object.entries(o.calls).sort((a, b) => b[1] - a[1])[0][0].split("/"), spot = top[0] === "walk" ? "" : R.where(x.side, [top[0], +top[1]]);
  el.innerHTML = `<p><b>How everyone started</b> (${o.n} coaches)</p><ul class="cr">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([t, v]) => `<li class="${t === mine ? "me" : ""}"><span>${name[t]}${t === mine ? " (you)" : ""}</span><i style="--w:${pct(v)}%"></i><b>${pct(v)}%</b></li>`).join("")}</ul><p>${spot ? `Most common first call: ${lower(name[top[0]])} ${spot}. ` : ""}${pct(o.won)}% ${x.side === "hit" ? "won it" : "got out of it"}. Average grade: ${Q.grade(o.g)}.</p>`;
}
function jamEnd() {
  ph = "end"; const g = Math.round(LET(G.pts)), w = G.end === 1 ? 2 : G.end ? 1 : 0, x = jamRow() || {}, days = straight(), real = !G.practice && x.done; $("strip").hidden = true; face(w || g >= 85 ? "proud" : "point");
  $("top").innerHTML = `<h2>${WON[G.half][w]}, ${G.you} to ${G.foe}${w === 2 ? "!" : ""}</h2><p>${G.practice ? "Practice calls" : "Your calls"}: <b class="gr">${Q.grade(g)}</b> The grade is for your calls. The dice don’t count.${real && days > 1 ? ` <b>${days} days straight.</b>` : ""}</p>`;
  $("info").innerHTML = `<ul class="log">${G.log.slice(-4).map((l) => `<li><span><b>${esc(l[0])}</b> ${l[1]}</span><b>${l[2]}</b></li>`).join("")}</ul><div id="jcr"></div>`; if (x.done) crowd($("jcr"), x);
  $("acts").innerHTML = `${real ? '<button class="go" id="share">Copy my result</button>' : '<button class="go" id="again">Try it again</button>'}<div class="two">${real ? '<button class="alt" id="again">Practice it</button>' : ""}<button class="alt" id="swap">Back to the start</button></div>`;
  $("again").onclick = () => jamStart(true); $("swap").onclick = leave;
  if (real) $("share").onclick = async () => { const t = `🧢 Today's Jam #${Q.number(G.day)}: ${G.jam.n}\nMy calls: ${Q.grade(g)}. ${WON[G.half][w]}.${days > 1 ? ` ${days} days straight.` : ""}\nhttps://smallball.club/coach/`; try { await navigator.clipboard.writeText(t); $("share").textContent = "Copied! Paste it anywhere"; } catch (_) { $("info").insertAdjacentHTML("beforeend", `<textarea readonly rows="3" aria-label="Your result">${esc(t)}</textarea>`); $("info").querySelector("textarea").select(); } };
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && !G && jd !== Q.today()) jamBox(); });
// ── drawing ──
function sp(im, k, n, p) { const a = ART.at[k]; n = cl(Math.floor(n), 0, a.n - 1); const q = w / win[2], z = q * ms, X = (p[0] - win[0]) * q, Y = (p[1] - win[1]) * q; c.drawImage(im, (n % a.c) * a.w, a.y + Math.floor(n / a.c) * a.h, a.w, a.h, Math.round(X - a.ax * z), Math.round(Y - a.ay * z), a.w * z, a.h * z); }
function ball(p, up) { const q = w / win[2], z = q * ms, X = (p[0] - win[0]) * q, Y = (p[1] - win[1]) * q, s = 1 + up / 260; c.fillStyle = "#0007"; c.beginPath(); c.ellipse(X, Y, 2.8 * z, 1.6 * z, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.strokeStyle = "#222"; c.lineWidth = .6 * z; c.beginPath(); c.arc(X, Y - up * q, 2.9 * z * s, 0, 7); c.fill(); c.stroke(); }
const leg = (l, t) => { const u = cl((t - l.wait) / l.T, 0, 1) * Math.max(0, l.to - l.from), i = Math.min(3, l.from + Math.floor(u)); return l.to <= l.from ? [BASE[l.from], 0, 0] : u >= l.to - l.from ? [BASE[l.to], Math.min(3, l.to - 1), 1] : [mix(BASE[i], BASE[i + 1], u - Math.floor(u)), i, 0]; };
function draw(t0) {
  if (!G || !w) return; const k = t0 / 1000, q = w / win[2], t = tau, f = ph === "film" || ph === "told" || ph === "end" ? film : null, h = f ? G.now.half === "hit" : hitting(), A = h ? us : them, B = h ? them : us, L = (f ? G.now.m : M()).L, type = f ? f.type : call[0];
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(img, (win[0] - 30) * 2, (win[1] - 100) * 2, win[2] * 2, win[3] * 2, 0, 0, w, w * win[3] / win[2]);
  if (ph === "ask" && h) zones(k);
  if (ph === "ask" && h && call[1] >= 0) { const a = (type === "bunt" ? R.BUNTS : R.SPOTS)[call[1]], D = type === "bunt" ? .7 : type === "ground" ? 2.2 : type === "line" ? 2.35 : type === "fly" ? 2.6 : wall(a) + .3, E = at(a, D), up = { fly: 95, fence: 140, line: 25 }[type] || 0, C = mix(HOME, E, .5); c.strokeStyle = "#fff"; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = calm ? 0 : -k * 24; c.beginPath(); c.moveTo((HOME[0] - win[0]) * q, (HOME[1] - win[1]) * q); c.quadraticCurveTo((C[0] - win[0]) * q, (C[1] - win[1] - up) * q, (E[0] - win[0]) * q, (E[1] - win[1]) * q); c.stroke(); c.setLineDash([]); c.fillStyle = "#fff"; c.strokeStyle = "#1b1400"; c.lineWidth = 2; c.beginPath(); c.arc((E[0] - win[0]) * q, (E[1] - win[1]) * q, 5, 0, 7); c.fill(); c.stroke(); }
  c.imageSmoothingEnabled = false; const men = [], put = (im, n, fr, p, g) => men.push([p[1], () => { c.globalAlpha = g == null ? 1 : g; sp(im, n, fr, p); c.globalAlpha = 1; }]), idle = calm ? 0 : k * 8, Fd = f ? null : R.fielders(setNow()), P = f ? f.men : [...Fd.inf.map((x) => at(...x)), ...Fd.of.map((x) => at(...x)), MOUND];
  P.forEach((p, i) => {
    let to = null, T = 1, s0 = .2; if (f) { if (i === f.who) { to = f.to; T = f.got; } else if (f.go[i]) { to = f.go[i][0]; T = f.go[i][1]; } if (f.go[i] && i === f.who && t > f.got) { p = f.to; to = f.go[i][0]; s0 = f.got; T = f.go[i][1]; } }
    const u = to ? cl((t - s0) / (T - s0), 0, 1) : 0, pos = to ? mix(p, to, u) : p, th = f && f.th.find((x) => dist(x.from, pos) < 4 && t > x.go - .2 && t < x.go + .45);
    if (th) return put(B, "throw" + way(th.from, th.to), 9 + (t - th.go) * 32, pos);
    if (to && u > 0 && u < 1 && dist(p, to) > 9) { const d = way(p, to); return put(B, "go" + (d % 2 ? d : to[0] > p[0] ? (d === 4 ? 3 : 1) : d === 4 ? 5 : 7), k * 26 % 15, pos); }
    if (f && i === f.who && (type === "ground" || type === "bunt") && t > f.D - .5 && t < f.got + .05) return put(B, "scoop", 8 - (f.got - t) * 14, pos);
    if (f && i === f.who && f.up > 50 && t > f.D - .4 && t < f.D + .3) return put(B, "high", 14 + (t - f.D + .4) * 24, pos);
    if (i === 7 && f && t < .6) return put(B, "pitch", t < -.5 ? cl(50 + (t + .5) * 80, 0, 50) : Math.min(91, 50 + (t + .5) * 60), pos);
    put(B, "stand", (idle + i * 5) % 17, pos);
  });
  put(B, "catcher", f && (f.res === "k" || f.res === "bb") && t > 0 && type !== "bunt" ? 20 : idle % 8, [HOME[0], HOME[1] + 16]);
  if (!f || t < .25) put(A, "swing" + (L ? "L" : ""), !f || t < -.07 || f.res === "bb" ? (f && f.res !== "bb" ? cl(20 + (t + .07) * 30, 0, 20) : calm ? 0 : Math.floor(k * 6) % 8) : type === "bunt" ? 22 : 24 + t * (t < 0 ? 57 : 90), [HOME[0] + (L ? 14 : -14), HOME[1] + 6]);
  if (f) { for (const l of f.legs) { if (!l.from && t < .25) continue; const g = l.x && t > l.x ? 1 - (t - l.x) / .5 : 1; if (g <= 0 || (!l.from && l.to === 0)) continue; const [p, i, end] = leg(l, l.x ? Math.min(t, l.x) : Math.max(0, t)); if (end && l.to === 4 && t > l.wait + l.T + .3) continue; put(A, "go" + [1, 7, 5, 3][i], l.to > l.from && !end && g === 1 && t > l.wait && ph === "film" ? k * 26 % 15 : 0, p, g); } }
  else for (const b of [1, 2, 3]) if (G.b & (1 << (b - 1))) put(A, "lead" + [0, 1, 3, 5][b], calm ? 0 : idle % 18, mix(BASE[b], BASE[b + 1], .08));
  men.sort((a, b) => a[0] - b[0]).forEach((m) => m[1]());
  if (f) { const th = f.th.find((x) => t >= x.go && t < x.in); if (t < 0 && t > -.5) ball(mix(MOUND, [HOME[0], HOME[1] - 4], (t + .5) / .5), 14); else if (f.to && t >= 0 && t < f.D) { const u = t / f.D; ball(mix(HOME, f.to, u), f.up < 10 ? Math.abs(Math.sin(u * 9)) * f.up * (1 - u) + 1 : f.up * 4 * u * (1 - u) + 4 + 8 * (1 - u)); } else if (f.to && f.res !== "hr" && t >= f.D && t < f.got) ball(f.to, 1); else if (th) { const u = (t - th.go) / (th.in - th.go); ball(mix(th.from, th.to, u), 14 + 26 * u * (1 - u)); } }
}
function loop(t) { const d = Math.min(.05, (t - last) / 1000); last = t; if (ph === "film") { tau += d; if (tau >= film.end) { tau = film.end; done(); } } if (ph) draw(t); requestAnimationFrame(loop); }
function size() { w = $("field").clientWidth; if (!w) return; win = w < 520 ? [66, 118, 668, 482] : [30, 100, 740, 500]; h = Math.round(w * win[3] / win[2]); ms = w < 520 ? 1.5 : w < 640 ? 1.25 : 1.1; dpr = Math.min(2, devicePixelRatio || 1); const v = $("cv"); v.width = w * dpr; v.height = h * dpr; v.style.height = h + "px"; if (ph) { spots(); draw(last); } }
$("ty").onclick = (e) => { const b = e.target.closest("button"); if (b) pick([b.dataset.t, (b.dataset.t === "bunt") === (call[0] === "bunt") ? call[1] : -1]); };
$("mound").onclick = (e) => { const b = e.target.closest("#throws button"); if (b) pick([b.dataset.t, call[0] === "walk" ? -1 : call[1], call[2]]); };
$("start").onclick = start;

// ── off we go ──
const par = new URLSearchParams(location.search); if (HOW[par.get("play")]) kind = par.get("play"); hows();
(async () => {
  try {
    const pic = new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = "img/park.jpg"; });
    const [a, b, p] = await Promise.all([J("../hit/men.json?v=5"), fetch("../hit/men.bin?v=5").then((r) => { if (!r.ok) throw new Error("men.bin " + r.status); return r.blob(); }), pic, files()]);
    ART = a; img = p; SHEET = new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); ready = true;
    side[0] = load(par.get("club") || mem.get("club")) || HOUSE; const v = load(par.get("vs")); picked = !!v && v.t !== side[0].t; side[1] = picked ? v : even(); cards();
    new ResizeObserver(size).observe($("field")); requestAnimationFrame((t) => { last = t; loop(t); });
  } catch (e) { console.error(e); $("n0").textContent = "The clubs didn’t load"; $("s0").textContent = "Reload the page to try again."; }
})();

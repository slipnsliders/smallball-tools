// 🎲 Try a game, the page. sim.mjs plays it, clubs.mjs knows who plays, film.mjs draws it. You are always the home club (1).
import * as S from "./sim.mjs?v=1";
import * as K from "./clubs.mjs?v=1";
import { shoot, stage } from "./film.mjs?v=1";
const $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cl = S.clamp;
const mem = { get: (k) => { try { return JSON.parse(localStorage.getItem("simplay-" + k)); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem("simplay-" + k, JSON.stringify(v)); } catch (_) { /* private window */ } } };
const J = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.json(); };
const tidy = (s) => String(s || "").replace(/~[^~]*~/g, " ").replace(/[*_~|]+/g, " ").replace(/\s+/g, " ").trim().replace(/^[^\p{L}\p{N}('"]+/u, "");
const KEYS = window.SIM_CALLS.map((c) => c[0]), pack = (c) => KEYS.map((k, i) => window.SIM_CALLS[i][2].findIndex((o) => o[0] === c[k])).join(""), unpack = (s) => { const o = { ...K.STD }; KEYS.forEach((k, i) => { const x = window.SIM_CALLS[i][2][+(s || "")[i]]; if (x) o[k] = x[0]; }); return o; };
let F = null, me = K.sandlot(), foe = null, kind = "steals", calls = { ...K.STD, ...(mem.get("calls") || {}) }, ST = null, G = null, fore = 0, art = false;

// ---- clubs
const line = (c) => [K.stars(c), c.o && esc(c.o), c.t ? "ID " + c.t : c.made ? "" : "A made-up club, until you pick yours"].filter(Boolean).join(" · ");
function finder(q, f, skip, take) {
  const s = $(q).value.trim().toLowerCase(), box = $(f); box.replaceChildren(); const id = (s.match(/^(?:id\s*)?#?\s*(\d+)$/) || s.match(/\/teams?\/(\d+)/) || [])[1]; if (!F || (s.length < 2 && !id)) return;
  const L = Object.keys(F.line).filter((t) => F.clubs[t] && +t !== skip()).map((t) => [t, tidy(F.clubs[t][0]), F.clubs[t]]).filter(([t, n, c]) => n.toLowerCase().includes(s) || String(c[1] || "").toLowerCase().includes(s) || (id && t.startsWith(id))).sort((a, b) => (id ? (b[0] === id) - (a[0] === id) : 0) || b[1].toLowerCase().startsWith(s) - a[1].toLowerCase().startsWith(s) || (b[2][3] || 0) - (a[2][3] || 0)).slice(0, 6);
  if (!L.length) { box.innerHTML = `<li class="no">${id && +id === skip() ? "That club is already on the other side." : "No club like that has a box score yet."}</li>`; return; }
  for (const [t, n, c] of L) { const li = document.createElement("li"); li.innerHTML = `<button type="button"><span>${esc(n || "Club " + t)}<small>${[c[1] && esc(c[1]), "ID " + t].filter(Boolean).join(" · ")}</small></span><span>${K.stars({ s10: c[3] })}</span></button>`; li.firstChild.onclick = () => { $(q).value = ""; box.replaceChildren(); take(t); }; box.append(li); }
}
$("q").oninput = () => finder("q", "f", () => (foe ? foe.t : 0), (t) => { use(t); });
$("q2").oninput = () => finder("q2", "f2", () => me.t, (t) => { kind = "t" + t; setFoe(); });
for (const [q, f] of [["q", "f"], ["q2", "f2"]]) $(q).onkeydown = (e) => { if (e.key === "Enter") $(f).querySelector("button")?.click(); };
const all = (c) => [...c.men, ...c.bench], legKey = () => "legs" + me.t;
const legs = (s) => { if (!/^\d{13}$/.test(s || "")) return; all(me).forEach((m, i) => { m.s = +s[i]; }); me.men.find((m) => m.pos === 2).t = +s[12]; }, legsOf = (c) => all(c).map((m) => m.s).join("") + c.men.find((m) => m.pos === 2).t;
function use(t, from) { const c = t ? K.real(F, t) : K.sandlot(); if (!c) return; me = c; me.leg0 = legsOf(c); legs(from || mem.get(legKey())); mem.set("club", c.t); if (+kind.slice(1) === c.t) kind = "steals"; if (kind[0] === "e") kind = "even"; club(); setFoe(); }
function club() {
  $("y-n").textContent = me.n; $("y-s").innerHTML = line(me); $("nine").innerHTML = me.men.map((m) => `<li><b>${S.POS[m.pos]}</b>${esc(m.n)}</li>`).join("") + me.bench.map((m) => `<li><b>BN</b>${esc(m.n)}</li>`).join("");
  const row = (i, n, v) => `<label><span>${esc(n)}</span><input type="range" min="1" max="10" value="${v + 1}" data-leg="${i}"><b>${v + 1}</b></label>`; $("legs").innerHTML = all(me).map((m, i) => row(i, m.n, m.s)).join("") + row(12, me.men.find((m) => m.pos === 2).n + "’s throwing arm", me.men.find((m) => m.pos === 2).t);
}
$("legs").oninput = (e) => { const i = +e.target.dataset.leg, v = +e.target.value - 1; e.target.nextElementSibling.textContent = v + 1; if (i === 12) me.men.find((m) => m.pos === 2).t = v; else all(me)[i].s = v; mem.set(legKey(), legsOf(me)); clearTimeout(legs.w); legs.w = setTimeout(() => setFoe(), 250); };
const RUDE = /^no name$|fat|beer|lager|\bales?\b|brew|bud|coors|bourbon|\brum\b|\bgin\b|drunk|booze|whisk|vodka|tequila|wine|weed|bong|stoner|420|69|sex|porn|nude|naked|boob|tit|butt|ass|arse|dick|cock|penis|balls|nut(s|z)|crap|shit|sh1t|piss|poo|fart|turd|damn|hell|bitch|bastard|whore|slut|pimp|fuck|f[*]|suck|wtf|kill|murder|dead|death|blood|gun|bomb|nazi|hitler|devil|satan|drug|crack|cocaine|meth|addict|idiot|stupid|moron|loser|hate|maga|trump|buster/i;
const met = new Set();
function even() { const s = me.s10 ?? 58; let L = []; for (let w = 2; L.length < 8 && w < 80; w += 3) L = Object.keys(F.line).filter((t) => { const c = F.clubs[t]; return c && +t !== me.t && !met.has(t) && c[3] != null && Math.abs(c[3] - s) <= w && F.col[t] && !RUDE.test(c[0]) && !F.line[t].slice(1).some((id) => RUDE.test(F.name.get(id) || "")); }); if (!L.length) return null; const t = L[Math.random() * L.length | 0]; met.add(t); return t; }
function setFoe() {
  let vs = 0; if (/^t\d+$/.test(kind)) vs = kind.slice(1); else if (kind === "even") { vs = even(); if (vs) kind = "e" + vs; else kind = "steals"; } else if (/^e\d+$/.test(kind)) vs = kind.slice(1);
  foe = vs ? K.edge(me, { ...K.real(F, vs), plan: { ...K.STD } }) : K.level(me, K.showcase(kind, me)); shows(); guess(); $("start").disabled = !art; if (!G) where();
}
const mode = () => (kind[0] === "t" && /\d/.test(kind[1]) ? "pick" : /^e\d/.test(kind) ? "even" : kind);
function shows() {
  const L = [...K.SHOWS.map((s) => [s.k, s.t, s.n, s.d]), ["even", "An even club", mode() === "even" ? foe.n : "A real SmallBall club", mode() === "even" ? line(foe) + ". Tap again for another." : "Close to your stars, on standard calls."], ["pick", "Any club", mode() === "pick" ? foe.n : "You choose", mode() === "pick" ? line(foe) : "A friend, a rival, or the next club on your schedule."]];
  const old = document.activeElement && document.activeElement.dataset.show; $("shows").innerHTML = L.map(([k, t, n, d]) => `<button class="show" type="button" data-show="${k}" aria-pressed="${k === mode()}"><canvas width="380" height="208" aria-hidden="true"></canvas><b>${t}</b><i>${esc(n)}</i><span>${d}</span></button>`).join("");
  if (old) $("shows").querySelector(`[data-show="${old}"]`)?.focus({ preventScroll: true }); $("vs").hidden = mode() !== "pick" && !shows.pick; thumbs(); $("who").innerHTML = foe ? `<b>${esc(me.n)}</b> against <b>${esc(foe.n)}</b>` : "";
}
$("shows").onclick = (e) => { const b = e.target.closest("button"); if (!b || !F) return; const k = b.dataset.show; shows.pick = k === "pick"; if (k === "pick") { $("vs").hidden = false; $("q2").focus(); if (mode() !== "pick") return; } else { kind = k; setFoe(); } };
// a little picture for each: one moment of that kind of play, from the same film the replay uses
const POSED = { steals: [{ k: "sb", n: 1, b: 2, bat: 1, fast: 8, res: "ball", mv: [{ from: 1, to: 2 }] }, 1.5, [500, 375]], hbp: [{ k: "hbp", n: 1, mv: [{ from: 0, to: 1 }] }, 1.05, [500, 520]], bunts: [{ k: "bunt", n: 1, type: "bunt", deg: 68, by: 5, res: "sac", mv: [{ from: 0, to: 1, x: 1 }, { from: 1, to: 2 }] }, 1.3, [480, 505]], bench: [{ k: "pen", n: 1 }, 1.0, [585, 490]], power: [{ k: "hr", n: 1, type: "fly", deg: 52, mv: [{ from: 0, to: 4 }] }, 0.98, [500, 520]], even: [{ k: "ball", n: 2, mv: [] }, 0.6, [501, 470]], pick: [{ k: "half", n: 1 }, 1.45, [500, 400]] };
function thumbs() {
  if (!art) return; for (const b of $("shows").children) { const k = b.dataset.show, s = K.SHOWS.find((x) => x.k === k), [e, t, [x, y]] = POSED[k], c = b.querySelector("canvas"), o = thumbs.c ||= document.createElement("canvas"), st = thumbs.s ||= stage(o, art.a, art.s, art.p); if (!st.done) { st.fit(1000); st.done = 1; }
    const them = s ? [s.hat, s.uni] : foe && mode() === k ? [foe.hat, foe.uni] : [245, 9], us = [me.hat, me.uni], they = ["steals", "bunts", "power"].includes(k); st.draw(shoot(e, "std", k === "bunts" ? [1, null, null] : [null, null, null]), t, { bat: they ? them : us, field: they ? us : them, names: {}, calm: true }, 0); const d = o.width / 1000, W = k === "pick" ? 420 : 250, H = W * 208 / 380; c.getContext("2d").drawImage(o, (x - W / 2) * d, (y - H / 2) * d, W * d, H * d, 0, 0, 380, 208); }
}

// ---- the sliders and what they usually do
const plain = () => [[{ at: 0, c: foe.plan }], [{ at: 0, c: calls }]], one = (v) => (v >= 9.95 ? Math.round(v) : v.toFixed(1)), N = (v, a, b) => `${v} ${v === "1.0" ? a : b || a + "s"}`;
const dash = window.SimDash($("dash"), { value: calls, on(c, k, live) { calls = c; mem.set("calls", c); live2.set(c); guess(live ? 300 : 2000); } });
const live2 = window.SimDash($("dash2"), { value: calls, id: "l-", on(c, k, live) { calls = c; mem.set("calls", c); dash.set(c); if (!live) change(); } });
function guess(n = 2000) {
  clearTimeout(guess.w); const id = ++fore; if (!foe) return; let sum = null, from = 1; const step = () => {
    if (id !== fore) return; const o = S.many({ clubs: [foe, me], plans: plain(), games: Math.min(250, n), from }); from += 250 * 7919; if (!sum) sum = o; else { for (const k of ["g", "w", "tie", "rf", "ra"]) sum[k] += o[k]; for (const k in o.n[1]) { sum.n[1][k] += o.n[1][k]; sum.n[0][k] += o.n[0][k]; } }
    told(sum); if (sum.g < n) guess.w = setTimeout(step, 0); else if (n < 2000) guess.w = setTimeout(() => guess(), 400); }; step();
}
function told(o) {
  const a = o.n[1], b = o.n[0], g = o.g, per = (k, x = a) => x[k] / g, win = Math.round((o.w + o.tie / 2) / g * 100), safe = (x) => (x.sbt ? Math.round(x.sb / x.sbt * 100) : 0), many = (v) => (v < 0.05 ? "hardly ever" : v < 0.95 ? `about 1 game in ${Math.max(2, Math.round(1 / v))}` : `${one(v)} a game`);
  $("fore").innerHTML = `<div class="big">${win}%<small>chance to win</small></div><div class="bar" style="--w:${win}%"></div><p>About ${one(o.rf / g)} runs for you, ${one(o.ra / g)} for them. Their side: ${[per("sbt", b) > 0.3 && `${one(per("sbt", b))} steal tries`, per("bunt", b) > 1 && `${one(per("bunt", b))} bunts`, per("pen", b) > 0.5 && "a bullpen", per("hbp", b) > 1 && `${one(per("hbp", b))} of your men hit by pitches`, per("wp", b) > 1 && `${one(per("wp", b))} wild pitches`].filter(Boolean).join(", ") || "nothing fancy"}.</p>`;
  dash.note("steal", a.sbt ? `Against this club: ${N(one(per("sbt")), "try", "tries")} a game, ${safe(a)}% safe` : ""); dash.note("pr", a.pr ? `Used ${many(per("pr"))}` : ""); dash.note("bunt", a.bunt ? `Bunts: ${many(per("bunt"))}` : ""); dash.note("ph", a.ph ? `Used ${many(per("ph"))}` : ""); dash.note("pen", a.pen ? `New arms: ${many(per("pen"))}` : ""); dash.note("ibb", a.ibb ? `Free passes: ${many(per("ibb"))}` : ""); dash.note("field", a.inn ? `Infield in: ${many(per("inn"))}` : "");
}

// ---- the game
const SPEED = [[0.6, "Slow"], [1, "Normal"], [1.8, "Fast"], [3.5, "Faster"], [0, "Big plays"]], BIG = new Set(["sb", "cs", "hbp", "wp", "pb", "bunt", "ph", "pr", "pen", "ibb", "hr", "pick", "home", "dp", "err"]), TAG = { sb: "Steal", cs: "Caught", hbp: "Hit by pitch", wp: "Wild pitch", pb: "Passed ball", bunt: "Bunt", ph: "Pinch hitter", pr: "Pinch runner", pen: "New pitcher", ibb: "Walked him", hr: "Homer", pick: "Picked off", home: "Out at home", dp: "Double play", err: "Error" };
const big = (e) => BIG.has(e.k) || e.sc > 0 || e.k === "over", side = (t) => (t ? me : foe), man = (t, i) => all(side(t))[i], last = (m) => (m ? (/^(big|lefty|slow|noodle|lead|rib|boom|wild|doc|moose)\b/i.test(m.n) || m.n.length < 13 ? m.n : m.n.split(" ").pop()) : "");
const code = () => G.plan.map((p) => (p.at ? p.at + "." : "") + pack(p.c)).join("_");
function where() { const u = new URL(location.href); u.search = ""; if (me.t) u.searchParams.set("club", me.t); u.searchParams.set("vs", mode() === "pick" || mode() === "even" ? foe.t : kind); if (G) { u.searchParams.set("calls", code()); u.searchParams.set("game", G.seed); if (legsOf(me) !== me.leg0) u.searchParams.set("legs", legsOf(me)); } history.replaceState(null, "", u); return u.href; }
function simulate() { G.r = S.play({ clubs: [foe, me], plans: [[{ at: 0, c: foe.plan }], G.plan], seed: G.seed, film: true }); G.log = G.r.log; let how = "std", on = [null, null, null], n = 0; for (const e of G.log) { if (e.k === "up") how = e.how; e.how = how; e.on0 = on; e.n = n++; e.L = e.k === "ph" ? man(e.t, e.who).L : 0; on = e.st.on; } let bat = null, pit = null; for (const e of G.log) { if (e.k === "up") { bat = [e.t, e.who]; pit = [1 - e.t, e.pit]; } e.bat0 = bat; e.pit0 = pit; if (!["ph", "pen"].includes(e.k) && bat) e.L = man(...bat).L; } marks(); }
function begin(seed, plan) {
  G = { seed, plan: plan || [{ at: 0, c: { ...calls } }], i: 0, t: 0, play: true, f: null, done: false, cuts: new Set(), wait: null }; calls = { ...G.plan[G.plan.length - 1].c }; dash.set(calls); live2.set(calls); simulate(); try { window.simScene.load(); } catch (_) { /* no cut scenes on this page */ } $("setup").hidden = true; $("play").hidden = false; $("over").hidden = true; $("lt").textContent = "Change your calls any time"; $("lp").textContent = "A change starts with the next batter."; ST.fit($("cv").parentNode.clientWidth); where(); show(0); playing(true); scrollTo(0, 0); $("play").scrollIntoView({ block: "start" }); say(`First pitch: ${foe.n} at ${me.n}.`);
}
const say = (t) => { $("say").textContent = t; };
// a slider moved during the game: everything so far stays, and the rest is played again with the new call
function change() { if (!G) return; if (G.done) { $("lp").textContent = "Set for your next game."; return; } const at = G.log[G.i].pa + 1; G.plan = G.plan.filter((p) => p.at < at); G.plan.push({ at, c: { ...calls } }); simulate(); where(); $("lp").textContent = "Got it. Your new call starts with the next batter."; }
function marks() { const n = G.log.length - 1; $("scrub").max = n; G.big = G.log.map((e, i) => (big(e) ? i : -1)).filter((i) => i >= 0); $("dots").innerHTML = G.big.map((i) => `<i data-i="${i}" style="left:calc(8px + (100% - 16px)*${(i / n).toFixed(4)})"></i>`).join(""); }
function show(i) { uncut(); G.i = cl(i, 0, G.log.length - 1); G.t = 0; const e = G.log[G.i]; G.f = shoot(e, e.how, e.on0); G.told = false; G.names = names(e); $("call").className = "call"; $("call").children[0].textContent = ""; $("call").children[1].textContent = ""; board(e.k === "half" ? e.st : G.log[G.i - 1]?.st || e.st, e); pbp(); $("scrub").value = G.i; $("scrub").setAttribute("aria-valuetext", `${e.st.top ? "Top" : "Bottom"} of inning ${e.st.inn}`); for (const d of $("dots").children) d.classList.toggle("d", +d.dataset.i <= G.i); if (e.k !== "over") { G.done = false; $("over").hidden = true; } }
function names(e) { const o = {}; if (e.k === "half" || e.k === "over") return o; o.bat = e.bat0 && e.k !== "ph" ? last(man(...e.bat0)) : ""; o.pit = e.pit0 ? last(man(...e.pit0)) : ""; if (["ph", "pr", "pen", "pick", "toss"].includes(e.k)) o.who = last(man(e.t, e.who)); if (e.k === "pen") o.bat = ""; o.run = ["sb", "cs"].includes(e.k) ? last(man(e.t, e.who)) : BIG.has(e.k) || e.k === "hit" || e.k === "bb" ? o.bat : ""; return o; }
const TO = ["", "first", "second", "third", "home"], FLD = ["", "the pitcher", "the catcher", "first", "second", "third", "short", "left", "center", "right"], run = (n) => (n > 1 ? `${n} runs score` : n ? "a run scores" : "");
// the words for what happened: [big letters, one line, hot?]
function tell(e) {
  const m = man(e.t, e.who), n = m ? m.n : "", sc = Array.isArray(e.sc) ? e.sc.length : e.sc || 0, add = sc ? `, ${run(sc)}` : "", fl = { ground: "grounds", line: "lines", fly: "flies" }[e.type], to = e.by ? ` to ${FLD[e.by]}` : "";
  switch (e.k) {
    case "half": return [`${e.st.top ? "Top" : "Bottom"} ${e.st.inn}`, `${side(e.t).n} bat`];
    case "ball": return ["", `Ball ${e.st.b}`]; case "look": return ["", `Strike ${e.st.s}, looking`]; case "miss": return ["", `Strike ${e.st.s}, swinging`]; case "foul": return ["", e.bunt ? "Bunted foul" : "Foul"];
    case "k": return ["Strikeout", `${n} ${e.res === "look" ? "watches strike three" : "swings through it"}`]; case "bb": return ["Walk", `${n} takes first${add}`];
    case "ibb": return ["Walked on purpose", `They’d rather face the next man than ${n}`, 1]; case "hbp": return ["Hit by pitch!", `${n} takes one in the ribs and takes first${add}`, 1];
    case "wp": case "pb": return [e.k === "wp" ? "Wild pitch!" : "Passed ball!", sc ? "It gets away, and a run scores" : `It gets away. ${e.mv.length > 1 ? "Everybody moves" : `The runner moves to ${TO[e.lead]}`} up`.replace(/ to (\w+) up$/, " to $1"), 1];
    case "sb": return ["Stolen base!", `${n} takes ${TO[e.b]}${e.off ? (e.b === 3 ? ". The throw sails, and he scores!" : ". The throw sails, and he goes to third!") : e.close ? ", just under the tag" : ""}`, 1]; case "cs": return ["Caught stealing!", `${e.arm} guns down ${n} at ${TO[e.b]}`, 1];
    case "pick": return ["Picked off!", `${n} leaned too far off ${TO[e.b]}`, 1]; case "toss": return ["", `Throws over to ${TO[e.b]}`]; case "over": return ["Final", ""];
    case "ph": return ["Pinch hitter", `${n} bats for ${e.was}`, 1]; case "pr": return ["Pinch runner", `${n} runs for ${e.was}`, 1]; case "pen": return ["New pitcher", `${n} comes in for ${e.was}`, 1];
    case "bunt": return e.res === "s" ? ["Bunt single!", `${n} beats it out${add}`, 1] : e.res === "sac" ? ["Sacrifice bunt", `${n} moves the runner over`, 1] : e.res === "fc" ? ["Got the lead man", `${n} bunts, and they throw to ${TO[e.at]}`, 1] : ["Bunted out", `${n} is out at first`];
    case "hr": return [sc === 4 ? "Grand slam!" : "Home run!", `${n}, ${sc > 1 ? `a ${sc}-run shot` : "nobody on"}`, 1];
    case "hit": return [{ s: "Single", d: "Double!", t: "Triple!" }[e.res], `${n}${to.replace(" to", e.by > 6 ? " to" : " past")}${add}`, sc]; case "err": return ["Error!", `${n} reaches on a bobble by ${FLD[e.by].replace(/^the /, "the ")}${add}`, 1];
    case "dp": return ["Double play!", `${n} ${fl}${to}${add}`, 1]; case "home": return ["Out at home!", `The infield was in, and it cut off the run`, 1]; case "fc": return ["Force out", `${n} ${fl}${to}${add}`, sc];
    case "out": return [e.sf ? "Sacrifice fly" : "Out", `${n} ${fl} out${to}${e.held ? ". The runner has to stay" : add}`, sc];
  } return ["", ""];
}
function board(s, e) {
  const t = s.top ? 0 : 1, innings = Math.max(9, s.inn), L = [[], []]; let a = 0, b = 0, h = [0, 0], er = [0, 0]; for (let i = 0; i <= G.i; i++) { const x = G.log[i]; if (i === G.i && !G.told && x.k !== "half") break; const k = x.st.top ? 0 : 1; L[k][x.st.inn - 1] = (L[k][x.st.inn - 1] || 0) + (x.st.sc[k] - (k ? b : a)); a = x.st.sc[0]; b = x.st.sc[1]; if (x.k === "hit" || x.k === "hr" || (x.k === "bunt" && x.res === "s")) h[x.t]++; if (x.k === "err" || x.off && x.k === "sb") er[1 - x.t]++; }
  const first = Math.max(1, innings - (innerWidth < 700 ? 8 : 11)), I = []; for (let i = first; i <= innings; i++) I.push(i); const row = (k, n) => `<tr><td class="${k === t ? "now" : ""}">${esc(n)}</td>${I.map((i) => `<td class="${i === s.inn && k === t ? "now" : ""}">${L[k][i - 1] ?? ""}</td>`).join("")}<td class="rhe now">${k ? b : a}</td><td class="rhe">${h[k]}</td><td class="rhe">${er[k]}</td></tr>`;
  const on = s.on, bs = [[46, 27, 0], [29, 10, 1], [12, 27, 2]]; $("sb").innerHTML = `<table><tr><th></th>${I.map((i) => `<th>${i}</th>`).join("")}<th>R</th><th>H</th><th>E</th></tr>${row(0, foe.n)}${row(1, me.n)}</table><div class="cnt"><svg viewBox="0 0 58 40" role="img" aria-label="Runners on: ${on.map((m, i) => (m == null ? "" : TO[i + 1])).filter(Boolean).join(", ") || "none"}">${bs.map(([x, y, i]) => `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" transform="rotate(45 ${x} ${y})" fill="${on[i] != null ? "#f2b705" : "#15264a"}" stroke="#f4ebd9" stroke-width="2"/>`).join("")}</svg><span>${s.top ? "Top" : "Bottom"} ${s.inn}</span><span>${e && ["up", "half"].includes(e.k) ? "0-0" : `${s.b}-${s.s}`}</span><span>Outs${[0, 1, 2].map((i) => `<i class="${i < s.o ? "o" : ""}"></i>`).join("")}</span></div>`;
}
function pbp() {
  const from = G.i, L = []; for (let i = 0; i <= from; i++) { const e = G.log[i]; if (i === from && !G.told) break; if (e.k === "half") L.push(`<li class="h">${e.st.top ? "Top" : "Bottom"} ${e.st.inn}, ${esc(side(e.t).n)}</li>`); else if (!["up", "ball", "look", "miss", "foul", "toss", "over"].includes(e.k)) { const [, x] = tell(e); L.push(`<li class="${big(e) ? "k" : ""}"><button type="button" data-i="${i}">${TAG[e.k] && big(e) ? `<em>${TAG[e.k]}</em>` : ""}${esc(e.k === "k" ? x.replace("watches strike three", "strikes out looking").replace("swings through it", "strikes out") : e.k === "hit" ? { s: "Single: ", d: "Double: ", t: "Triple: " }[e.res] + x : e.k === "bb" ? "Walk: " + x : x)}</button></li>`); } }
  if (L.length === pbp.n && pbp.g === G.r) return; pbp.n = L.length; pbp.g = G.r; $("pbp").innerHTML = L.join(""); $("pbp").scrollTop = 1e6;
}
function next(step = 1) {   // the next thing to watch
  if (G.i >= G.log.length - 1) return finish(); if (step === 1 && !SPEED[+$("spd").value][0]) { const b = G.big.find((i) => i > G.i); return show(b ?? G.log.length - 1); } show(G.i + 1);
}
// ---- cut scenes: ../scenes.js (the cut scene art) shows a close-up right after the play it belongs to, over the field, and the game waits for it.
// Only what really happened in this game, the first of each kind, six at most. No scenes.js on the page = no scenes, and nothing else changes.
const CUT = { bunt: "bunt", sb: "steal", cs: "steal", pick: "pick", hbp: "hbp", wp: "wild", pb: "passed", ibb: "walk", dp: "dp", hr: "hr", pen: "pen", ph: "ph", pr: "pr", home: "slide" };
export function scene(e, before = G && G.log[G.log.indexOf(e) - 1]) {   // before: the thing that happened just ahead of it
  const k = CUT[e.k]; if (!k || (e.k === "bunt" && e.res === "fc")) return null;   // a bunt that got the lead man: no scene shows that
  const b = side(e.t), [hat, uni] = coat(1 - e.t, e.t), bat = { hat: b.hat, uni: b.uni }, fld = { hat, uni }, pen = e.k === "pen", loose = e.k === "wp" || e.k === "pb", up = man(e.t, e.who);
  const m = e.k === "home" ? man(e.t, before ? before.st.on[2] : null) : loose ? man(e.t, e.sc.length ? e.sc[0] : e.on[e.lead - 1]) : up;   // at home it's the man who was on third; on a loose pitch, the man who moved up
  return { k, who: m ? m.n : "", x: e.was || "", to: e.k === "home" ? "home" : TO[loose ? e.lead : e.k === "pr" ? e.base : e.b] || "", out: ["cs", "pick", "home", "dp"].includes(e.k) || (e.k === "bunt" && e.res !== "s"), res: e.k === "bunt" ? { s: "hit", sac: "sac" }[e.res] || "out" : "", slam: e.k === "hr" && e.sc === 4, left: !!(up && up.L), skin: 1, os: 2, kit: pen ? fld : bat, okit: pen ? bat : fld, home: e.t ? "bat" : "field" };
}
function cut(e) {
  const X = window.simScene; if (!X || !X.play || calm || G.cuts.size > 5 || G.cuts.has(CUT[e.k])) return false; const v = scene(e); if (!v) return false; G.cuts.add(v.k); const mine = G.wait = {}, on = () => { if (G && G.wait === mine) { G.wait = null; next(); } };
  Promise.resolve().then(() => X.play($("cv").parentNode, v)).then(on, on); return true;
}
const uncut = () => { if (G && G.wait) { G.wait = null; try { window.simScene.stop(); } catch (_) { /* the game goes on */ } } };
const playing = (on) => { if (!on) uncut(); G.play = on; $("pp").textContent = on ? "Pause" : "Play"; };
function finish() {
  if (G.done) return; G.done = true; playing(false); $("lt").textContent = "Your calls for the next game"; $("lp").textContent = "Change what you like, then play again."; const r = G.r, a = r.n[1], b = r.n[0], [x, y] = r.sc, won = y > x, o = []; const cnt = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + "s"}`;
  o.push(["On the bases", a.sbt ? `Your men stole ${a.sb} of ${a.sbt}.` : "Nobody on your side ran.", b.sbt ? `They stole ${b.sb} of ${b.sbt}.` : ""]); if (a.bunt || b.bunt) o.push(["Bunts", a.bunt ? `You bunted ${a.bunt === 1 ? "once" : a.bunt + " times"}: ${cnt(a.sac, "runner")} moved over, ${cnt(a.bhit, "hit")}.` : "You didn’t bunt.", b.bunt ? `They bunted ${b.bunt === 1 ? "once" : b.bunt + " times"}.` : ""]);
  if (a.ph || a.pr) o.push(["Your bench", [a.ph && cnt(a.ph, "pinch hitter"), a.pr && cnt(a.pr, "pinch runner")].filter(Boolean).join(" and ") + ".", a.prr ? `Your pinch runners scored ${cnt(a.prr, "run")}.` : ""]); if (a.pen || b.pen) o.push(["Bullpens", a.pen ? `You used ${cnt(a.pen, "new arm")}.` : "Your starter went all the way.", b.pen ? `They used ${b.pen}.` : ""]);
  if (a.ibb || b.ibb) o.push(["Walked on purpose", `You did it ${a.ibb === 1 ? "once" : a.ibb + " times"}, they did it ${b.ibb === 1 ? "once" : b.ibb + " times"}.`, ""]); if (b.hbp || a.hbp || b.wp + b.pb || a.wp + a.pb) o.push(["Wild ones", `${cnt(b.hbp, "of your men was", "of your men were")} hit. You hit ${a.hbp} of theirs.`, `${cnt(b.wp + b.pb + a.wp + a.pb, "pitch")} got away.`.replace("pitchs", "pitches")]); if (a.inn) o.push(["Infield in", `You brought it in ${a.inn === 1 ? "once" : a.inn + " times"}.`, a.innOut ? `It cut off ${cnt(a.innOut, "run")} at home.` : ""]);
  const bx = (t) => { const T = r.T[t]; return `<div><h3>${esc(side(t).n)}</h3><div class="scroll"><table><tr><th>Batter</th><th>AB</th><th>R</th><th>H</th><th>HR</th><th>RBI</th><th>BB</th><th>HP</th><th>K</th><th>SB</th></tr>${T.box.map((q, i) => (q.pa || q.r || q.sb || q.cs ? `<tr><td>${esc(T.men[i].n)} <small>${T.men[i].pos ? S.POS[T.men[i].pos] : "Bench"}</small></td><td>${q.ab}</td><td>${q.r}</td><td>${q.h}</td><td>${q.hr}</td><td>${q.rbi}</td><td>${q.bb}</td><td>${q.hbp}</td><td>${q.k}</td><td>${q.sb}</td></tr>` : "")).join("")}</table><table><tr><th>Pitcher</th><th>IP</th><th>H</th><th>R</th><th>BB</th><th>K</th><th>HB</th><th>WP</th><th>Pitches</th></tr>${T.arm.map((q, i) => (q.in ? `<tr><td>${esc(T.men[i].n)}</td><td>${Math.floor(q.o / 3)}.${q.o % 3}</td><td>${q.h}</td><td>${q.r}</td><td>${q.bb}</td><td>${q.k}</td><td>${q.hbp}</td><td>${q.wp}</td><td>${q.pc}</td></tr>` : "")).join("")}</table></div></div>`; };
  $("over").innerHTML = `<h2>${won ? `You win, ${y} to ${x}!` : x === y ? `Called a tie, ${x} to ${y}` : `${esc(foe.n)} win, ${x} to ${y}`}</h2><ul>${o.map(([h, p, q]) => `<li><b>${h}</b>${p} ${q}</li>`).join("")}</ul><div class="acts"><button class="go" id="again">Play another one</button><button class="alt" id="redo">Watch it again</button><button class="alt" id="link">Copy a link to this game</button></div><details><summary>Box score</summary><div class="boxes">${bx(0)}${bx(1)}</div></details>`; $("over").hidden = false; say($("over").querySelector("h2").textContent);
  $("again").onclick = () => begin(roll()); $("redo").onclick = () => { G.cuts.clear(); show(0); playing(true); $("play").scrollIntoView({ block: "start" }); }; $("link").onclick = async () => { const u = where(); try { await navigator.clipboard.writeText(u); $("link").textContent = "Copied"; } catch (_) { prompt("Copy this link", u); } };
}
const roll = () => 1 + Math.floor(Math.random() * 999999);
$("start").onclick = () => begin(roll()); $("leave").onclick = () => { uncut(); G = null; $("play").hidden = true; $("setup").hidden = false; where(); guess(); scrollTo(0, 0); };
$("pp").onclick = () => { if (G.done) { show(0); playing(true); } else playing(!G.play); };
const batter = (d) => { const L = G.log, now = L[G.i].pa; let i = d > 0 ? L.findIndex((e, n) => n > G.i && ["up", "half", "over"].includes(e.k) && (e.pa > now || e.k === "half" || n === L.length - 1)) : L.findLastIndex((e, n) => n < G.i && e.k === "up" && e.pa < now + (L[G.i].k === "up" ? 0 : 1) && n < G.i - 1); if (i < 0) i = d > 0 ? L.length - 1 : 0; show(i); if (i === L.length - 1) { G.t = 99; } };
$("nx").onclick = () => batter(1); $("bk").onclick = () => batter(-1); $("big").onclick = () => { const b = G.big.find((i) => i > G.i); show(b ?? G.log.length - 1); playing(true); }; $("fin").onclick = () => { show(G.log.length - 1); G.told = true; board(G.log[G.i].st); pbp(); finish(); $("over").scrollIntoView({ block: "nearest" }); };
$("scrub").oninput = (e) => { show(+e.target.value); }; $("pbp").onclick = (e) => { const b = e.target.closest("button"); if (b) { show(+b.dataset.i); playing(true); } };
const spd = () => { const [, n] = SPEED[+$("spd").value]; $("spo").textContent = n; $("spd").setAttribute("aria-valuetext", n); mem.set("speed", +$("spd").value); }; $("spd").value = mem.get("speed") ?? 2; $("spd").oninput = spd; spd();
document.addEventListener("keydown", (e) => { if (!G || /INPUT|BUTTON|SUMMARY/.test(e.target.tagName)) return; if (e.key === " ") { e.preventDefault(); $("pp").click(); } else if (e.key === "ArrowRight") $("nx").click(); else if (e.key === "ArrowLeft") $("bk").click(); });
let was = 0; function loop(now) {
  const dt = Math.min(0.05, (now - was) / 1000); was = now; requestAnimationFrame(loop); if (!G || !ST) return; const e = G.log[G.i], f = G.f, hot = big(e), at = f.ball.length && !["ibb"].includes(e.k) ? Math.max(0.95, f.end - 1.1) : 0.15, call = ["hit", "out", "dp", "fc", "err", "home", "bunt", "hr"].includes(e.k) ? Math.max(1.4, f.end - 0.9) : at;
  if (G.play) { const [sp] = SPEED[+$("spd").value], v = (sp || 1.2) * (hot ? Math.min(1, 1.3 / (sp || 1.2)) * 1 : 1) * (f.slow && G.t > f.slow[0] && G.t < f.slow[1] ? 0.45 : 1); G.t += dt * Math.max(v, hot ? 0.6 : 0); }
  const end = f.end + (hot ? 0.9 : ["ball", "look", "miss", "foul", "up", "half"].includes(e.k) ? 0 : 0.5);
  if (!G.told && (G.t >= Math.min(call, f.end) || G.t > 90)) { G.told = true; const [b, s, h] = tell(e); $("call").children[0].textContent = b; $("call").children[1].textContent = s; $("call").className = "call" + (h ? " hot" : ""); if (e.k !== "up") board(e.st, e); pbp(); if (hot) say(b + " " + s); }
  ST.draw(f, calm ? f.end : Math.min(G.t, f.end), { bat: [side(e.t ?? 0).hat, side(e.t ?? 0).uni], field: coat(1 - (e.t ?? 0), e.t ?? 0), names: G.names, calm }, now); if (G.play && !G.wait && G.t >= end && !(hot && cut(e))) next();
}
// a clash: the visitors change, like SmallBall does
function coat(f, b) { const A = side(f), B = side(b); return A.hat === B.hat && A.uni === B.uni ? [0xf5, 8] : [A.hat, A.uni]; }

// ---- off we go
(async () => {
  try {
    const q = new URLSearchParams(location.search), A = "../../realstats/all/", pic = new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = "../manager/img/ballpark.webp"; });
    const [a, b, p, c, n, k, h, r, l, m] = await Promise.all([J("../../hit/men.json?v=5"), fetch("../../hit/men.bin?v=5").then((x) => { if (!x.ok) throw new Error("men.bin " + x.status); return x.blob(); }), pic, J(A + "clubs.json"), J(A + "names.json"), J("../../cards/club-colors.json").catch(() => ({ c: {} })), J("../../realstats/hands.json").catch(() => ({ l: [] })), J(A + "ratings.json"), J(A + "lineups.json"), J("../men.json").catch(() => ({ clubs: {} }))]);
    F = { clubs: c.c, name: new Map(n.p.map((x) => [x[0], tidy(x[1])])), col: k.c, left: new Set(h.l), rate: r.m, line: l.c, men: m.clubs, tidy }; art = { a, s: new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), p }; ST = stage($("cv"), art.a, art.s, art.p);
    const vs = q.get("vs") || "", t = q.get("club") ?? mem.get("club"); if (K.SHOWS.some((s) => s.k === vs)) kind = vs; else if (/^\d+$/.test(vs) && F.line[vs]) kind = "t" + vs; use(t && F.line[t] ? t : 0, q.get("legs"));
    new ResizeObserver(() => { if (G) ST.fit($("cv").parentNode.clientWidth); }).observe($("cv").parentNode); requestAnimationFrame((x) => { was = x; loop(x); });
    if (/^\d{1,9}$/.test(q.get("game") || "")) { const plan = (q.get("calls") || "").split("_").map((s) => { const [x, y] = s.includes(".") ? s.split(".") : [0, s]; return { at: +x || 0, c: unpack(y) }; }); plan[0].at = 0; begin(+q.get("game"), plan); }
  } catch (e) { console.error(e); $("y-n").textContent = "The clubs didn’t load"; $("y-s").textContent = "Reload the page to try again."; }
})();

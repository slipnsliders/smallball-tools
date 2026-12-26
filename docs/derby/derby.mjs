// 🏆 SmallBall Derby (smallball.club/derby/): one sport, one move, ten tries, keep your best.
// This file is the frame: picking, tries, points, the pie and the screen. Each sport is its own file with the same few parts (see soccer.mjs):
//   turn(level) → a new try · down/move/up/key = the touch · step(dt) · draw(canvas, art) · paintField(canvas, view, layer) · view(v) = the screen changed
// A sport tells the frame how a try went with host.done(points, big words, small words), then host.next().
// Best scores are kept in this browser as hit-derby. The only thing that leaves it is a round's score for the high score board, under a made-up name (top.mjs).
import * as K from "./kit.mjs?v=24"; import * as Scene from "./scene.mjs?v=24"; import * as A from "./sound.mjs?v=24"; import * as soccer from "./soccer.mjs?v=24"; import * as basketball from "./basketball.mjs?v=24"; import * as hockey from "./hockey.mjs?v=24"; import * as golf from "./golf.mjs?v=24"; import * as football from "./football.mjs?v=24"; import * as baseball from "./baseball.mjs?v=24";
import * as H from "./home.mjs?v=24"; import * as C from "./cue.mjs?v=24"; import * as Arc from "../assets/arcade.mjs?v=2"; import * as T from "./top.mjs?v=24";
const $ = (id) => document.getElementById(id), { cl, mem } = K;
const SPORTS = { soccer, basketball, hockey, golf, football, baseball }, SOON = [];   // baseball uses the swing from ../hit/swing.mjs
const NAMES = [["T-Ball", "3 to 6"], ["Rookie", "7 to 9"], ["All-Star", "10 to 12"], ["Big League", "13 and up"]];
let sp = soccer, S = soccer.sport, lvl = cl(mem.get("lvl", 1) | 0, 0, 3), scr = "load", dots = [], pts = 0, G = null, began = 0, wantFull = false, V = null, last = 0, test = null, saved = mem.get("derby", { best: {}, taught: {} });
{ const want = new URLSearchParams(location.search).get("sport") || saved.sport; if (Object.hasOwn(SPORTS, want)) { sp = SPORTS[want]; S = sp.sport; } }   // ?sport=basketball opens on that one
const quiet = matchMedia("(prefers-reduced-motion: reduce)"), calmSet = !!mem.get("set", {}).calm, small = matchMedia("(max-width:600px),(max-height:520px)");
const dog = new Image(); dog.src = "../hit/eugene.png?v=1"; Scene.load(["soccer", "basketball", "hockey", "football", "baseball"], () => { if (V) { V.key = ""; size(); } }); const art = { us: null, them: null, dog };
const bestKey = () => (S.board || S.id) + "/" + lvl, count = (n) => n + (n === 1 ? " point" : " points");
const host = { noise: A.play, buzz: (n) => { try { mem.get("set", {}).buzz !== false && navigator.vibrate && navigator.vibrate(n); } catch (_) {} }, say, done, next, ago: (t = performance.now()) => cl((t - last) / 1000, -.05, .05), streak: 0, get calm() { return quiet.matches || calmSet; }, get teach() { return !saved.taught[S.id]; },
  get guide() { return (saved.taught[S.id] | 0) < 3 || cold > 1 ? 2 : lvl < 2 ? 1 : 0; },   // the help on the field: 2 = a hand shows the move (until it has worked three times, and again after two misses in a row), 1 = just the spot for your thumb, 0 = none
  bam(x, y, big) { boom = C.bam(x, y, big, G.clock); } };

function say(a, b) { const [x, y] = $("say").children, was = x.textContent; x.textContent = a || ""; y.textContent = b || ""; $("say").classList.toggle("wow", /[A-Z]{3}/.test(a || "")); if (a && a !== was && !host.calm) { x.classList.remove("punch"); void x.offsetWidth; x.classList.add("punch"); } }
function show(s) { scr = s; $("game").dataset.scr = s; $("start").hidden = s !== "start"; $("topb").hidden = s !== "start"; $("gamesb").hidden = $("stop").hidden = $("score").hidden = s !== "play"; full(); A.murmur(s === "play"); }
function hud() { $("dots").hidden = K.nolimit(); $("dots").replaceChildren(K.pie()); $("pts").textContent = count(pts); const n = Math.min(S.tries - dots.length, Math.ceil(K.tries() / (S.cost || 1))), u = S.unit || "try"; $("left").textContent = n ? n + " " + (n === 1 ? u : u === "try" ? "tries" : u + "s") + " left" : "Last one!"; }
function play() {
  K.fresh(); if (K.tp() <= 0 || !K.allowed || !K.lvls[lvl]) return start();
  dots = []; pts = 0; host.streak = 0; art.us = K.kit(S.bare); art.them = K.other(S.bare); began = Date.now(); say(); hud(); A.set(S.id); A.wake(); show("play"); A.start(); cold = 0; fresh(); $("cv").focus({ preventScroll: true });
}
function fresh() { told = 0; boom = null; const was = S.zoom; if (S.id === "golf" && dots.length && Math.random() < .5) A.birds(); G = S.turn(lvl, dots); G.host = host; if (S.zoom !== was) stepBack(was / S.zoom); if (S.intro) say(...S.intro(dots.length)); else if (host.teach) say("", lvl ? S.hint : S.hint0 || S.hint); }
function done(n, big, note) {
  told = G.clock; const good = n > 0; host.streak = n >= (S.hot || 1) ? host.streak + 1 : 0; const fire = host.streak >= 3; if (fire) n++;
  dots.push(n); pts += n; for (let i = S.cost || 1; i > 0; i--) K.eat(); hud(); if (good && (saved.taught[S.id] | 0) < 3) { saved.taught[S.id] = (saved.taught[S.id] | 0) + 1; mem.set("derby", saved); }
  say(big, good ? (fire ? `${host.streak} in a row! +${n}` : n > 1 ? "+" + n : "") : note); cold = good ? 0 : cold + 1; A.result(n, cold, lvl > 1); if (fire) A.play("chime", cl((host.streak - 3) / 7)); if (good) cheer = 1.2; else groan = 1.1; if (!host.calm && (n > 1 || dots.length === S.tries && good)) Scene.celebrate(V, G.clock, Math.min(5, n));
}
// All-Star and Big League don't make you wait: once you've seen how it went, your next touch starts the next try (and counts as its first touch, unless there's a play to look at first)
function skip() { if (lvl < 2 || !told || G.clock - told < .4 || dots.length >= S.tries || K.tries() <= 0) return true; G.ph = "over"; return next() && G.ph !== "set"; }
function stepBack(k) { size(); if (host.calm || !(k > 1)) return; const r = cv.getBoundingClientRect(); cv.style.transformOrigin = `50% ${((100 - V.y0) * V.z / V.d / r.height) * 100}%`; slide = cv.animate([{ transform: `scale(${k})` }, { transform: "none" }], { duration: 380, easing: "ease-out" }); }
function next() { say(); if (dots.length >= S.tries || K.tries() <= 0) { over(); return false; } fresh(); return true; }
function over() {
  const k = bestKey(), was = saved.best[k] || 0, made = dots.filter(Boolean).length; if (pts > was) { saved.best[k] = pts; mem.set("derby", saved); }
  const sec = (Date.now() - began) / 1000, id = S.id; K.jot(Math.min(300, sec)); A.tune("win"); T.round(id, lvl, pts, sec).then((t) => ranked(t, id)); start(count(pts) + "!", S.recap ? (pts > was ? "A new best! " : "") + S.recap(dots) + (was && pts <= was ? " Best: " + was + "." : "") : pts > was ? "A new best! " + made + " of " + dots.length + " went in." : made + " of " + dots.length + " went in." + (was ? " Best: " + was + "." : ""), S.stars ? S.stars(pts) : made > 7 ? 3 : made > 4 ? 2 : 1);
}
function ranked(t, id) { if (!t || scr !== "start" || S.id !== id || !$("game").classList.contains("won")) return; $("rank").textContent = "🏆 " + t; $("rank").hidden = false; A.play("chime", .6); }   // where the round landed on the shared board
function start(title, note, won = 0) {   // won = 1 to 3 stars, after a round
  $("rank").hidden = true; $("stars").hidden = !won; $("logo").hidden = !!won; $("stars").setAttribute("aria-label", won + " of 3 stars"); [...$("stars").children].forEach((s, i) => s.classList.toggle("got", i < won));
  if (!K.lvls[lvl]) lvl = Math.max(0, K.lvls.indexOf(true)); K.fresh(); G = null; host.streak = 0; say(); show("start"); art.us = K.kit(S.bare); art.them = K.other(S.bare); G = S.turn(lvl); G.host = { ...host, teach: false, guide: 0, calm: host.calm, streak: 0 }; size();
  const nap = K.tp() <= 0, off = !K.allowed, b = saved.best[bestKey()];
  $("title").textContent = title || (off ? "Not right now" : nap ? "Nap time!" : S.title); $("who").textContent = K.me.n; $("who").hidden = !K.me.n; $("picks").textContent = K.me.n ? "My player" : "Make my player"; K.face($("mini"));
  $("whobest").textContent = off ? "A grown-up turned this one off." : (note ? note + " " : "") + (nap ? "Great job today! " + K.wake() : note ? "" : b ? "Best: " + count(b) : S.pitch || "10 tries. How many can you make?");
  $("play").textContent = nap ? "Good night!" : title ? "Go again!" : "Play!"; $("play").disabled = off || nap;
  const t = document.createElement("span"); t.textContent = K.nolimit() ? "Unlimited pie until morning" : nap ? "No pie left" : K.plenty(K.slices()) + " of pie"; $("tps").replaceChildren(...(K.nolimit() ? [t] : [K.pie(), t])); $("rest").hidden = !K.rest();
  $("game").classList.toggle("won", !!won); Arc.tiles($("sports"), S.id, pick); if (won) Arc.nextUp($("next"), S.id, pick); else $("next").hidden = true;
  $("lv").replaceChildren(...NAMES.map(([n, a], i) => { const x = document.createElement("button"), s = document.createElement("small"); x.type = "button"; const pic = document.createElement("i"); pic.textContent = ["🐣", "🧢", "⭐", "🏆"][i]; pic.setAttribute("aria-hidden", "true"); x.append(pic, n, s); s.textContent = a; x.hidden = !K.lvls[i]; x.setAttribute("aria-pressed", i === lvl); x.onclick = () => { lvl = i; mem.set("lvl", i); start(); $("lv").children[i].focus(); }; return x; })); $("lv").style.gridTemplateColumns = `repeat(${K.lvls.filter(Boolean).length},1fr)`;
  $("lvt").textContent = S.LEVELS[lvl].text; if (title) $("play").focus({ preventScroll: true });
}
// ── one place for every game: a tap on a sport starts it here, a baseball game opens in a frame over this page ──
let frame = null, frameOn = false; const where = (q) => { try { const u = new URL(location.href); u.searchParams.delete("sport"); u.searchParams.delete("game"); u.searchParams.delete("go"); u.searchParams.delete("len"); u.searchParams.set(...q); u.hash = ""; history.replaceState(null, "", u); } catch (_) {} };   // a reload comes back to the same game
function pick(k, n) {   // n = how many innings, for a Quick Game
  A.wake(); say(); if (Arc.game(k).page === "hit") { if (navigator.onLine !== false) return ball(k, true, n); if (scr === "play") start(); $("game").classList.add("won"); $("whobest").textContent = Arc.game(k).name + " needs the internet. The six sports don't!"; return; } unball();
  if (S.id !== k) { sp = SPORTS[k]; S = sp.sport; saved.sport = k; mem.set("derby", saved); G = null; V = null; } where(["sport", k]); start(); size(); if ($("rest").hidden) play(); else scrollTo({ top: 0 });   // time for a stretch? Say so first
}
function ball(k, go, n) {
  if (frame) frame.remove(); frame = document.createElement("iframe"); frame.id = "ball"; frame.title = Arc.game(k).name; frame.allow = "autoplay; fullscreen"; frame.src = `../hit/?in=derby&game=${k}${go ? "&go=1" : ""}${n ? "&len=" + n : ""}`; $("game").append(frame); frame.onload = () => { try { frame.contentWindow.focus(); } catch (_) {} };
  G = null; where(["game", k]); frameOn = !!go; show("ball");
}
function unball() { if (!frame) return; frame.remove(); frame = null; frameOn = false; Object.assign(K.me, mem.get("me", {})); lvl = cl(mem.get("lvl", lvl) | 0, 0, 3); K.fresh(); }   // the pie, the player and the level may have changed in there
addEventListener("message", (e) => { if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return; if (e.data.arc && Arc.game(e.data.arc)) pick(e.data.arc, e.data.len); else if (e.data.scr) { frameOn = e.data.scr === "hit"; if (Arc.game(e.data.game)) where(["game", e.data.game]); full(); } });
function mine() {   // your player: a name, colors and a look
  K.face($("face")); if (document.activeElement !== $("mename")) $("mename").value = K.me.n;
  const row = (id, L, cur, pick, col) => $(id).replaceChildren(...L.map(([v, t], i) => { const b = document.createElement("button"); b.type = "button"; b.style.background = col(v); b.setAttribute("aria-label", t); b.setAttribute("aria-pressed", v === cur); b.onclick = () => { pick(v); mine(); $(id).children[i].focus(); }; return b; }));
  row("mehat", K.HATS, K.me.hat, (v) => { K.me.hat = v; K.saveMe(); }, K.hatColor); row("meuni", K.SHIRTS, K.me.uni, (v) => { K.me.uni = v; K.saveMe(); }, K.shirtColor);
  row("meskin", [0, 1, 2, 3].map((i) => [i, "Look " + (i + 1)]), K.me.skin, K.setSkin, (i) => ["#6b4a34", "#a06f4e", "#cf9468", "#f3bd92"][i]);
}
$("mename").oninput = (e) => { K.me.n = e.target.value.trim().slice(0, 14); K.saveMe(); }; $("mename").onkeydown = (e) => { if (e.key === "Enter") e.target.blur(); };

// ── the screen ──
const cv = $("cv"), c = cv.getContext("2d"), field = document.createElement("canvas"); let cheer = 0, groan = 0, told = 0, cold = 0, boom = null, slide = null;   // cold = misses in a row
const wall = () => (S.wall ? S.wall(V) : 54);   // the wall the fans stand behind
function size() {
  const r = $("view").getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d), playing = scr === "play"; if (!W || !H) return;
  const wide = innerWidth >= innerHeight, key = [W, H, playing, wide, S.id, S.zoom].join(); if (V && V.key === key) return; cv.width = W; cv.height = H;
  // room at the top for the score and the big words, so they never cover a man. In a tall view the kick is a longer one
  const top = (playing ? (wide ? (r.height < 420 ? 72 : 122) : r.width > 600 ? 276 : 232) : wide ? 60 : r.height > 150 ? 104 : 8) * d, z0 = wide ? Math.min((H - top) / 205, W / 264) : Math.min(W / 264, (H - top) / 190), far = S.zoom || 1, z = z0 * far, side = !playing && wide ? W * .3 : W / 2;   // far = a sport can step back from the goal (soccer does, after every one you make)
  const y0 = 62 - top / z, y1 = y0 + H / z, x0 = 200 - side / z, by = cl(y1 - (wide ? 36 : 58), 200, 330 + 160 * (1 / far - 1)); V = { key, W, H, d, z, x0, x1: x0 + W / z, y0, y1, by }; S.view(V);
  field.width = W; field.height = H; const k = field.getContext("2d"); k.setTransform(z, 0, 0, z, -x0 * z, -y0 * z); S.paintField(k, V);
}
function draw(dt) {
  if (!V || !G || !art.us) return; cheer = Math.max(0, cheer - dt); groan = Math.max(0, groan - dt); const { z, x0, y0 } = V, sh = host.calm ? 0 : G.shake * 2.2 * z / 2, ox = sh ? Math.sin(G.clock * 71) * sh : 0, oy = sh ? Math.cos(G.clock * 83) * sh : 0;
  c.setTransform(1, 0, 0, 1, ox, oy);  c.drawImage(field, 0, 0);
  c.setTransform(z, 0, 0, z, -x0 * z + ox, -y0 * z + oy); if (S.id !== "golf") Scene.crowd(c, V, wall(), [cheer, groan], G.clock, host.calm, S.id === "soccer" || S.id === "hockey"); S.draw(c, art); Scene.moments(c, V, G.clock); if (boom) C.burst(c, V, boom, G.clock, host.calm);
}
function loop(ms) { const dt = Math.min(.05, (ms - (last || ms)) / 1000); last = ms; if (G && V) { for (let i = 0; i < (Arc.paused() || T.paused() ? 0 : test ? test.fast : 1); i++) if (scr === "play" && G) S.step(dt); else if (G) G.clock += dt; draw(dt); } requestAnimationFrame(loop); }
function full() { const on = wantFull || (scr === "play" && (H.app || small.matches)) || (scr === "ball" && (H.app || (frameOn && small.matches))); $("game").classList.toggle("big", on); document.body.style.overflow = on || H.app ? "hidden" : ""; $("big").hidden = H.app || (scr === "play" && small.matches); $("big").setAttribute("aria-pressed", wantFull); $("big").title = wantFull ? "Small screen" : "Full screen"; $("big").setAttribute("aria-label", "Full screen"); size(); }

// ── touch ──
let finger = null; const spot = (e) => { const r = cv.getBoundingClientRect(); return { x: V.x0 + (e.clientX - r.left) * V.d / V.z, y: V.y0 + (e.clientY - r.top) * V.d / V.z, t: e.timeStamp }; };
cv.addEventListener("pointerdown", (e) => { if (scr !== "play" || finger != null || e.button > 0) return; e.preventDefault(); A.wake(); cv.focus({ preventScroll: true }); finger = e.pointerId; if (slide) slide.cancel(); try { cv.setPointerCapture(finger); } catch (_) {} if (skip()) S.down(spot(e)); });
cv.addEventListener("pointermove", (e) => { if (e.pointerId !== finger || scr !== "play") return; const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const p of L.length ? L : [e]) S.move(spot(p)); });
const lift = (e) => { if (e.pointerId !== finger) return; finger = null; if (scr === "play") S.up(e.type === "pointercancel", e.timeStamp); }; cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
cv.addEventListener("keydown", (e) => { if (scr !== "play") return; if ((e.key === " " || e.key === "Enter") && !e.repeat && !skip()) return e.preventDefault(); if (S.key(e.key)) e.preventDefault(); });
cv.addEventListener("keyup", (e) => { if (scr === "play" && S.lift) S.lift(e.key); });
const scores = () => T.open(S.id, lvl, { games: Arc.GAMES.filter((g) => g.page === "derby"), levels: NAMES.map(([n]) => n), grown: () => $("grown").click() }); $("topb").onclick = $("rank").onclick = scores;
$("play").onclick = play; $("gamesb").onclick = () => Arc.tray(S.id, pick); H.setup(() => { const won = $("game").classList.contains("won"), id = S.id; T.sync().then((me) => { if (me && won) { $("game").classList.add("won"); ranked(me.day ? `You're #${me.day} today!` : "You're on the board!", id); } }); if (scr === "start") start(); }); T.sync(); $("stop").onclick = () => (dots.length ? over() : start()); $("pick").onclick = () => { mine(); $("guys").showModal(); }; $("done").onclick = () => { if (K.me.n) mem.set("man", "me"); $("guys").close(); }; $("guys").onclose = () => start(); $("guys").onclick = (e) => { if (e.target === $("guys")) $("guys").close(); };
const snd = () => { $("snd").setAttribute("aria-pressed", A.on); $("snd").textContent = A.on ? "🔊" : "🔇"; $("snd").title = A.on ? "Sound on" : "Sound off"; $("snd").setAttribute("aria-label", "Sound"); }; $("snd").onclick = () => { A.flip(); snd(); };
$("big").onclick = () => { wantFull = !wantFull; full(); try { if (wantFull) { const r = document.documentElement.requestFullscreen; r && r.call(document.documentElement).catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen(); } catch (_) {} };
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && wantFull) { wantFull = false; full(); } });
const fit = () => { if (!$("game").classList.contains("big")) document.documentElement.style.setProperty("--bar", Math.round($("game").getBoundingClientRect().top + scrollY) + "px"); size(); };
addEventListener("resize", fit); new ResizeObserver(fit).observe(document.body); new ResizeObserver(size).observe($("view"));

if (location.hostname === "localhost") test = globalThis.derbyTest = { fast: 1, get now() { return { G, V, scr, pts, dots, host, slices: K.slices(), tries: K.tries() }; }, kick: soccer.kick, shoot: basketball.shoot, aim: basketball.solve, pull: basketball.pullFor, flick: hockey.shoot, putt: golf.putt, solve: golf.solve, deal: (d) => { const was = S.zoom; G = S.turn(lvl, d); G.host = host; if (S.zoom !== was) stepBack(was / S.zoom); }, hole: (n) => { G = golf.turn(lvl, [], n); G.host = host; say(...S.intro(dots.length)); }, trick: (n) => { G = S.turn(lvl, dots, n); G.host = host; size(); say(...S.intro()); }, pass: football.pass, lead: football.lead, where: football.where, cards: football.cards, bat: baseball.swing, tank: K.setTank };
snd(); fit(); const first = new URLSearchParams(location.search), wantBall = first.get("game");
K.loadMen().then(() => { start(); if (wantBall && Arc.game(wantBall)?.page === "hit" && Arc.on(wantBall)) ball(wantBall, first.has("go"), +first.get("len")); else if (first.has("go") && !H.app) play(); H.splash(K, dog, () => { A.wake(); A.play("chime", 0); }); fit(); requestAnimationFrame(loop); }).catch((e) => { console.error(e); say("Rain delay", "The game didn't load. Reload the page, or try a newer browser."); });

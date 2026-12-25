// 🎁 smallball.club/gift/: a present kids unwrap (bow, paper, lid) with SmallBall Derby inside, the baseball games of smallball.club/hit/ under it, and a plain page for their parents.
// It opens on Christmas morning on the visitor's own clock, unless the grown-up picks "Right now" (or the link ends in ?peek=1).
// Names stay in this browser, the child's most of all. The link carries only who it's from, picked from LIST, and when it opens (#from=grandma&open=now).
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, stage = $("stage"), step = 0, busy = false;
  var OPEN = new Date(2026, 11, 25), peek = /[?&]peek\b/.test(location.search), when = "xmas", ready = function () { return peek || Date.now() >= OPEN || when === "now"; };
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches, LIST = ["Dad", "Mom", "Grandpa", "Grandma", "Uncle", "Aunt", "Brother", "Sister", "Coach"];
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, put = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // who it's from
  var H = new URLSearchParams(location.hash.slice(1)), link = H.get("from"), from = LIST.filter(function (x) { return link && x.toLowerCase() === link.toLowerCase(); })[0] || String(get("gift-from") || "Dad").slice(0, 14);
  function sign() {
    var own = LIST.indexOf(from) < 0; document.querySelectorAll(".from").forEach(function (e) { e.textContent = e.closest("h1") && !own ? from.toLowerCase() : from; });
    $("who").replaceChildren.apply($("who"), LIST.map(function (x) { var b = document.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-pressed", x === from); b.onclick = function () { from = x; $("other").value = ""; put("gift-from", x); sign(); [].forEach.call($("who").children, function (c) { if (c.textContent === x) c.focus(); }); }; return b; }));
  }
  if (LIST.indexOf(from) < 0) $("other").value = from; sign();
  $("other").addEventListener("input", function () { from = this.value.replace(/\s+/g, " ").trim() || "Dad"; put("gift-from", from); sign(); });
  // who it's for (on this device only, never in the link), and when it opens
  var to = String(get("gift-to") || "").slice(0, 14), tag = function () { $("tag").querySelector("b").textContent = to || "You!"; }; $("to").value = to; tag();
  $("to").addEventListener("input", function () { to = this.value.replace(/\s+/g, " ").trim(); put("gift-to", to); tag(); named(); });
  when = (link || H.get("open") ? H.get("open") : get("gift-when")) === "now" ? "now" : "xmas"; if (Date.now() >= OPEN) $("whens").hidden = true;
  [["xmas", "Christmas morning"], ["now", "Right now"]].forEach(function (x) { var b = document.createElement("button"); b.type = "button"; b.textContent = x[1]; b.setAttribute("aria-pressed", x[0] === when); b.onclick = function () { when = x[0]; put("gift-when", when); [].forEach.call($("when").children, function (c) { c.setAttribute("aria-pressed", c === b); }); if (step === 0) wait(); }; $("when").append(b); });
  $("copy").onclick = function () {
    var h = [LIST.indexOf(from) > 0 && "from=" + from.toLowerCase(), when === "now" && "open=now"].filter(Boolean).join("&"), u = location.origin + location.pathname + (h && "#" + h), done = function (ok) { $("copied").textContent = ok ? "Copied!" : u; };
    try { navigator.clipboard.writeText(u).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  };
  $("fb").onclick = function () { if (window.SBFeedback) SBFeedback.open("How did kid mode go?"); else location.href = "../feedback/"; };

  // what's inside: SmallBall Derby first, unless a grown-up turned it off (same rule as the Derby page), and the baseball games under it
  var P = (get("hit-par") || {}).games, derby = !P || ("derby" in P ? P.derby : Object.keys(P).every(function (k) { return P[k]; }));
  if (derby) ["Soccer", "Basketball", "Hockey", "Golf", "Football", "Baseball"].forEach(function (x, i) {
    var a = document.createElement("a"), t = document.createElement("b"); a.href = "../derby/?sport=" + x.toLowerCase(); a.className = "sport"; a.style.backgroundPositionY = i * 20 + "%"; t.textContent = x; a.append(t); a.addEventListener("click", keep); $("games").append(a);
  });
  else { $("go").href = "../hit/"; $("go").textContent = "Play ball!"; $("ta").textContent = "It's your own SmallBall!"; }
  [["Hit", "hit"], ["Catch", "catch"], ["Pitch", "pitch"], ["Throw", "throw"], ["Run", "run"], ["Steal", "steal"], ["Mitt", "mitt"], ["Game", "inning"]].forEach(function (x, i) {
    var a = document.createElement("a"), m = document.createElement("i"); a.href = "../hit/?game=" + x[1]; m.style.backgroundPositionY = -56 * i + "px"; m.style.animationDelay = -i * .13 + "s"; a.append(m, x[0]); a.addEventListener("click", keep); $("mini").append(a);
  });
  // how old: the level the games open on (levels a grown-up turned off aren't offered)
  var L = (get("hit-par") || {}).lvls, lv = get("hit-lvl");
  ["3 to 6", "7 to 9", "10 to 12", "13 and up"].forEach(function (x, i) {
    if (L && !L[i]) return; var b = document.createElement("button"); b.type = "button"; b.textContent = x; b.setAttribute("aria-pressed", lv === i);
    b.onclick = function () { put("hit-lvl", i); [].forEach.call($("age").children, function (c) { c.setAttribute("aria-pressed", c === b); }); }; $("age").append(b);
  });
  // the name goes on their own player in the games, unless they already made one. A present wrapped for another name asks again
  var me = get("hit-me") || {};
  function named() { $("namer").hidden = !!me.n && (!to || to === me.n); $("kid").value = $("namer").hidden ? "" : to; $("one").hidden = !me.n || !to || to === me.n; $("one").textContent = me.n ? "This device keeps one player. " + (to || "") + " would take over " + me.n + "'s player, with the same scores and pie." : ""; } named();
  function keep() { var n = $("kid").value.replace(/\s+/g, " ").trim(); if ($("namer").hidden || !n || n === me.n) return; me = Object.assign({ id: "me", me: 1, hat: 249, uni: 56, L: 0, skin: 1 }, me, { n: n }); put("hit-me", me); put("hit-man", "me"); }
  $("go").addEventListener("click", keep); $("kid").addEventListener("keydown", function (e) { if (e.key === "Enter") { keep(); location.href = $("go").href; } });

  // sounds: paper, a bow and a little tune, made here. The cheer is from Lithodora's SFX pack (credits in hit/sfx/)
  var AC = null, cheer = null;
  function snd(k) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); if (!cheer) { cheer = new Audio("../hit/sfx/cheer.mp3"); cheer.volume = .5; cheer.preload = "auto"; }
      var n = AC.currentTime, tone = function (f, t, d, a) { var o = AC.createOscillator(), v = AC.createGain(); o.type = "triangle"; o.frequency.value = f; v.gain.setValueAtTime(a, n + t); v.gain.exponentialRampToValueAtTime(.001, n + t + d); o.connect(v).connect(AC.destination); o.start(n + t); o.stop(n + t + d); };
      if (k === "rip") { var L = AC.sampleRate * .5 | 0, b = AC.createBuffer(1, L, AC.sampleRate), x = b.getChannelData(0); for (var i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * (Math.random() < .5 + .5 * Math.sin(i / 260) ? 1 : .15) * (1 - i / L); var s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = b; f.type = "highpass"; f.frequency.value = 1400; v.gain.value = .3; s.connect(f).connect(v).connect(AC.destination); s.start(); }
      else if (k === "bow") { tone(660, 0, .12, .18); tone(990, .07, .16, .16); } else if (k === "no") { tone(300, 0, .1, .14); tone(300, .13, .1, .14); }
      else { [523, 659, 784, 1047, 1319].forEach(function (q, i) { tone(q, i * .1, .35, .16); }); cheer.play().catch(function () {}); }
    } catch (e) {}
  }
  function bits(n, cols, ball) { if (calm) return; for (var i = 0; i < n; i++) { var e = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 190; e.className = "pop" + (ball && i % 5 === 0 ? " ball" : ""); if (!/ball/.test(e.className)) e.style.background = cols[i % cols.length]; e.style.setProperty("--x", Math.cos(a) * d + "px"); e.style.setProperty("--y", Math.sin(a) * d - 70 + "px"); e.style.setProperty("--r", Math.random() * 900 - 450 + "deg"); stage.querySelector(".scene").append(e); setTimeout(function (x) { x.remove(); }, 1400, e); } }

  // unwrapping. The drawn present takes over once its picture has loaded; until then, or if it can't, the one drawn in the page is used
  var art = $("art"), reel = 0, frame = function (n) { art.style.backgroundPosition = n % 4 / 3 * 100 + "% " + (n > 3 ? 100 : 0) + "%"; };
  var film = function (L, ms) { clearInterval(reel); if (calm) L = L.slice(-1); frame(L[0]); reel = setInterval(function () { L.shift(); if (L.length) frame(L[0]); if (L.length < 2) clearInterval(reel); }, ms || 110); };   // 0 wrapped, 1 and 2 shaking, 3 bow off, 4 paper off, 5 glowing, 6 pop, 7 open
  var pic = new Image(); pic.onload = function () { frame([0, 3, 4, 7][step]); art.hidden = false; }; pic.src = "box.webp?v=1";
  var HINT = ["Tap the bow!", "Rip the paper!", "Open the box!"];
  function left() { var h = Math.ceil((OPEN - Date.now()) / 36e5); return h > 1 ? "No peeking! " + h + " hours to go" : "No peeking! Almost time"; }
  function wait() { $("hint").textContent = ready() ? HINT[step] || "" : "Opens Christmas morning!"; }
  $("box").onclick = function () {
    if (busy || step > 2) return; stage.classList.remove("hop"); void stage.offsetWidth; stage.classList.add("hop");
    if (!ready()) { snd("no"); film([1, 2, 1, 2, 0]); $("hint").textContent = left(); return; }
    busy = true; step++; film([[], [1, 2, 1, 3], [3, 4], [5, 5, 6, 6, 6, 7]][step], step > 2 ? 150 : 90); stage.dataset.step = step; try { navigator.vibrate && navigator.vibrate(step > 2 ? [30, 40, 60] : 20); } catch (e) {}
    if (step === 1) { snd("bow"); bits(10, ["#f2b705", "#ffd23f"]); } else if (step === 2) { snd("rip"); bits(26, ["#b3152b", "#f8f3e6", "#c9283c"]); } else { snd("ta"); bits(60, ["#f2b705", "#fff", "#c8102e", "#15803d"], true); $("dog").className = "happy"; }
    setTimeout(function () { busy = false; if (step > 2) { $("inside").hidden = false; $("box").disabled = true; $("ta").focus({ preventScroll: true }); var t = stage.getBoundingClientRect().top; if (t < 0 || t > 160) scrollBy({ top: t, behavior: calm ? "auto" : "smooth" }); } else wait(); }, step > 2 ? 900 : 650);
  };
  function wrap() { step = 0; film([0]); stage.dataset.step = 0; $("inside").hidden = true; $("box").disabled = false; $("dog").className = "sit"; stage.classList.remove("hop"); named(); wait(); $("box").focus({ preventScroll: true }); }
  $("again").onclick = wrap;
  $("rewrap").onclick = function () { wrap(); snd("bow"); stage.classList.add("hop"); $("hint").textContent = ready() ? "All wrapped! Hand it over." : "All wrapped until Christmas morning!"; scrollTo({ top: stage.getBoundingClientRect().top + scrollY, behavior: calm ? "auto" : "smooth" }); };
  wait(); if (!ready()) setInterval(function () { if (step === 0 && ready() && $("hint").textContent !== HINT[0]) wait(); }, 2e4);

  // snow
  var cv = $("snow"), c = cv.getContext("2d"), F = Array.from({ length: 70 }, function () { return [Math.random(), Math.random(), 1 + Math.random() * 2.5, Math.random() * 6]; }), last = 0;
  function snow(t) {
    var w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } var dt = Math.min(.05, (t - last) / 1e3 || 0); last = t; c.clearRect(0, 0, w, h); c.fillStyle = "rgba(255,255,255,.8)";
    F.forEach(function (f) { f[1] += dt * (.03 + f[2] * .02); if (f[1] > 1.02) { f[1] = -.02; f[0] = Math.random(); } c.beginPath(); c.arc((f[0] + Math.sin(t / 1400 + f[3]) * .012) * w, f[1] * h, f[2], 0, 7); c.fill(); }); if (!calm) requestAnimationFrame(snow);
  }
  requestAnimationFrame(snow);
})();

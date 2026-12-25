// Derby sounds: made on the spot, plus the crowd clips the baseball games use (Lithodora's SFX pack, credits in ../hit/sfx/CREDITS.md).
import { mem } from "./kit.mjs?v=16";
export let on = mem.get("sound", true); let AC = null, bed = null, loud = null, playing = false;
export const CLIPS = { crowd: .16, homer: .8, roar: .7, cheer: .75, cheer2: .26, yay: .25, claps: .38, claps2: .22, rally: .25, aww: .4, ooh: .28, groan: .22 }, clips = {};
let bus = null, bend = 1, sport = "soccer";   // bend = a little higher or lower each time, so the same hit never sounds quite the same twice
const out = (v) => { if (!bus || bus.context !== AC) { bus = AC.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 5; bus.connect(AC.destination); } v.connect(bus); };   // keeps it all from getting too loud at once
// one of a list, never the one from last time
const lastOf = {}; export function pick(k, L) { const M = L.length > 1 ? L.filter((x) => x !== lastOf[k]) : L; return (lastOf[k] = M[Math.floor(Math.random() * M.length)]); }
function ping(t, f, d, a, type = "triangle", to) { const o = AC.createOscillator(), v = AC.createGain(); f *= bend; if (to) to *= bend; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .6); v.gain.setValueAtTime(a, t); v.gain.exponentialRampToValueAtTime(.001, t + d); out(o.connect(v)); o.start(t); o.stop(t + d + .02); }
function hiss(t, d, f1, a, f2, q = 1.1) { const b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), x = b.getChannelData(0); f1 *= bend; if (f2) f2 *= bend; for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 1.6); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f1, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.value = a; s.connect(f); f.connect(v); out(v); s.start(t); }
export function wake() {   // the first touch turns the sound on: phones ask for that
  if (!on) return false; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (_) { return false; }
  if (!clips.asked) { clips.asked = 1; for (const k in CLIPS) fetch("../hit/sfx/" + k + ".mp3").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => new Promise((y, n) => AC.decodeAudioData(b, y, n))).then((b) => { clips[k] = b; murmur(playing); }).catch(() => {}); }
  return true;
}
const hush = (s, d) => { try { const n = AC.currentTime; s.v.gain.cancelScheduledValues(n); s.v.gain.setTargetAtTime(0, n, d); s.s.stop(n + d * 6); } catch (_) {} };
function clip(k, loop, gain = 1, rate = 1) { const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = clips[k]; s.loop = !!loop; v.gain.value = CLIPS[k] * gain; s.playbackRate.value = rate; s.connect(v); out(v); s.start(); return { s, v }; }
export function murmur(want) { playing = want; const yes = want && on && AC && clips.crowd && !document.hidden; if (yes && !bed) bed = clip("crowd", true, sport === "golf" ? .3 : 1); else if (!yes && bed) { hush(bed, .2); bed = null; } }
document.addEventListener("visibilitychange", () => { if (document.hidden && loud) hush(loud, .05); murmur(playing); });
export function flip() { on = !on; mem.set("sound", on); if (!on && loud) hush(loud, .05); if (on) wake(); murmur(playing); return on; }
const NOISE = {   // p = 0 to 1, how hard
  kick: (n, p) => { ping(n, 190 + 60 * p, .13, .55 + .35 * p, "sine", 48); hiss(n, .03, 1700, .35 + .5 * p); },
  whoosh: (n, p) => hiss(n, .16 + .14 * p, 500, .16 + .2 * p, 2300, 2),
  net: (n, p) => { hiss(n, .34, 3400, .3 + .25 * p, 900, .8); hiss(n + .05, .2, 1500, .2); },
  crack: (n, p) => { hiss(n, .05, 1900, .9 + .4 * p); ping(n, 900, .06, .5, "square", 220); ping(n, 180, .12, .3 + .4 * p, "sine", 70); },
  glove: (n) => { hiss(n, .03, 700, .9); ping(n, 150, .1, .7, "sine", 55); },
  post: (n) => [[830, .7, .3], [1240, .5, .18], [2090, .3, .1]].forEach(([f, d, a]) => ping(n, f, d, a, "sine")),
  whistle: (n) => { for (let i = 0; i < 5; i++) ping(n + i * .035, i % 2 ? 2350 : 2150, .06, .05, "square"); },
  bounce: (n, p) => { ping(n, 130 + 40 * p, .1, .16 + .5 * p, "sine", 60); hiss(n, .02, 900, .1 + .25 * p); },
  rim: (n) => { [[415, .22, .3], [980, .16, .16], [1570, .1, .08]].forEach(([f, d, a]) => ping(n, f, d, a)); hiss(n, .03, 2200, .3); },
  board: (n) => { ping(n, 210, .14, .6, "sine", 90); hiss(n, .05, 1200, .5); },
  putt: (n, p) => { ping(n, 900, .05, .25 + .3 * p, "triangle", 500); hiss(n, .015, 2400, .2 + .3 * p); },
  cup: (n) => [0, .07, .13, .18].forEach((t, i) => ping(n + t, 640 - i * 60, .06, .32 - i * .06, "triangle", 380)),
  slap: (n, p) => { hiss(n, .035, 2600, .5 + .4 * p); ping(n, 260, .07, .4 + .3 * p, "square", 90); },
  puck: (n, p) => { hiss(n, .02, 2000, .15 + .25 * p); ping(n, 420, .04, .12 + .15 * p); },
  skate: (n, p) => hiss(n, .14, 4200, .06 + .16 * p, 2300, 1.6),
  horn: (n, p) => [233, 294, 349].forEach((f) => { ping(n, f, .5 + p, .06 + .05 * p, "sawtooth"); }),
  squeak: (n) => ping(n, 1500, .07, .05, "sine", 2100),
  tick: (n, p) => ping(n, 480 + 420 * p, .05, .1),
  munch: (n) => { hiss(n + .03, .05, 1500, .3); hiss(n + .13, .04, 1100, .2); },
  chime: (n, p) => [0, 1, 2].forEach((i) => ping(n + i * .07, [523, 659, 784][i] * (1 + p * .5), .2, .12)),
  win: (n) => [523, 659, 784, 1047].forEach((f, i) => ping(n + i * .09, f, .2, .07, "square"))
};
// Each sport's own version of a sound. A list means there are a few, and they take turns
const OWN = {
  soccer: {
    kick: [NOISE.kick, (n, p) => { ping(n, 150 + 50 * p, .18, .6 + .3 * p, "sine", 40); hiss(n, .05, 800, .3 + .3 * p); }, (n, p) => { ping(n, 240 + 60 * p, .1, .5 + .3 * p, "sine", 70); hiss(n, .025, 2600, .4 + .4 * p); }],
    glove: [(n) => { hiss(n, .05, 1100, .8); ping(n, 120, .12, .6, "sine", 50); }, (n) => { hiss(n, .03, 1700, .7); hiss(n + .04, .05, 800, .4); ping(n, 170, .08, .5, "sine", 70); }]
  },
  basketball: {
    net: [(n, p) => hiss(n, .3, 5200, .3 + .3 * p, 1500, .9), (n, p) => { hiss(n, .16, 4200, .3 + .2 * p, 2200, 1.2); hiss(n + .1, .22, 3000, .22, 1000); }],
    glove: (n) => { hiss(n, .04, 1500, 1); ping(n, 210, .07, .5, "square", 90); },   // a block: a slap on the ball
    rim: [NOISE.rim, (n) => { [[390, .3, .3], [1110, .2, .14]].forEach(([f, d, a]) => ping(n, f, d, a)); hiss(n, .03, 1800, .25); }, (n) => { [[450, .14, .3], [860, .12, .2], [450, .1, .1]].forEach(([f, d, a], i) => ping(n + i * .045, f, d, a)); }],
    squeak: [NOISE.squeak, (n) => { ping(n, 1750, .05, .05, "sine", 2400); ping(n + .07, 1500, .05, .04, "sine", 2000); }, (n) => ping(n, 2100, .06, .045, "sine", 1600)]
  },
  hockey: {
    slap: [NOISE.slap, (n, p) => { hiss(n, .05, 3400, .5 + .3 * p); ping(n, 330, .05, .4 + .3 * p, "square", 120); }, (n, p) => { hiss(n, .03, 1700, .7 + .3 * p); ping(n, 200, .1, .4 + .3 * p, "triangle", 70); }],
    glove: [(n) => { hiss(n, .06, 480, 1.1); ping(n, 110, .14, .7, "sine", 45); }, (n) => { hiss(n, .025, 1200, .9); ping(n, 170, .08, .6, "sine", 80); }],   // off the big pads, or into the mitt
    net: (n, p) => { ping(n, 1480, .18, .14, "sine"); hiss(n + .02, .26, 2600, .25 + .2 * p, 1100, .8); },
    board: (n) => { ping(n, 95, .3, .8, "sine", 45); hiss(n, .08, 600, .7); hiss(n + .08, .12, 2400, .12); },   // the boards boom
    horn: (n, p) => { if (p < .3) return NOISE.horn(n, p); const b = pick("goalhorn", [110, 98, 123]); for (const [f, a] of [[1, .13], [1.5, .1], [2, .07], [2.52, .05]]) ping(n, b * f, 1.15, a, "sawtooth"); }
  },
  golf: {
    rim: [(n) => { ping(n, 1250, .08, .2, "triangle", 900); hiss(n, .03, 3000, .15); }, (n) => { ping(n, 1050, .06, .2, "triangle"); ping(n + .06, 1300, .05, .12, "triangle"); }],   // round the lip and out
    putt: [NOISE.putt, (n, p) => { ping(n, 1150, .04, .22 + .25 * p, "triangle", 700); hiss(n, .012, 3200, .15 + .25 * p); }],
    cup: [NOISE.cup, (n) => [0, .09, .15].forEach((t, i) => ping(n + t, 560 - i * 70, .08, .32 - i * .07, "triangle", 330)), (n) => { [0, .05, .1, .14, .17].forEach((t, i) => ping(n + t, 720 - i * 50, .05, .28 - i * .04, "triangle", 420)); }]
  },
  football: {
    glove: [(n) => { hiss(n, .05, 520, 1); ping(n, 130, .11, .6, "sine", 60); }, (n) => { hiss(n, .025, 950, .9); hiss(n + .05, .04, 500, .4); ping(n, 160, .08, .5, "sine", 75); }],
    whoosh: (n, p) => { for (let i = 0; i < 6; i++) hiss(n + i * .05, .05, 700 + i * 90, (.1 + .12 * p) * (1 - i / 8), 1300, 2); },   // a spiral flutters
    bounce: (n) => { ping(n, 170, .08, .4, "sine", 80); ping(n + .16, 210, .06, .22, "sine", 110); ping(n + .27, 190, .05, .12, "sine", 100); }
  },
  baseball: {
    crack: [NOISE.crack, (n, p) => { hiss(n, .04, 2500, .9 + .4 * p); ping(n, 1100, .05, .5, "square", 300); ping(n, 210, .1, .3 + .4 * p, "sine", 80); }, (n, p) => { hiss(n, .07, 1400, .9 + .4 * p); ping(n, 720, .07, .5, "square", 180); ping(n, 150, .15, .3 + .4 * p, "sine", 60); }],
    glove: [NOISE.glove, (n) => { hiss(n, .02, 1000, 1); ping(n, 190, .08, .6, "sine", 70); }]
  }
};
export function play(k, p = .5) { if (!wake()) return; try { bend = /^(chime|win|tick)$/.test(k) ? 1 : .93 + Math.random() * .15; const own = (OWN[sport] || {})[k]; (Array.isArray(own) ? pick(sport + k, own) : own || NOISE[k])(AC.currentTime, p); } catch (_) {} bend = 1; }
export function crowd(k, gain = 1) { if (!on || !AC || !clips[k]) return; if (loud) hush(loud, .3); loud = clip(k, false, gain, .95 + Math.random() * .1); }

// ── the little tunes: each sport has its own instrument, and a few tunes for each thing that take turns ──
// Written like a music box: one letter a beat, 0 = the low note, then up a half step at a time (c = one octave up), and a dot rests
const PLAY = {
  drum: (t, f, a) => { ping(t, f, .2, a * 3.4, "sine", f * .55); hiss(t, .03, 1500, a * 1.6); },
  bass: (t, f, a) => { ping(t, f / 2, .2, a * 2, "triangle"); ping(t, f, .07, a * .7, "square"); },
  stick: (t, f, a) => { ping(t, f, .16, a * .55, "square"); ping(t, f * 1.005, .16, a * .4, "sawtooth"); },
  box: (t, f, a) => { ping(t, f * 2, .5, a * 1.1, "sine"); ping(t, f * 8, .08, a * .3, "sine"); },
  brass: (t, f, a) => { ping(t, f, .22, a * .6, "sawtooth"); ping(t, f * 1.5, .2, a * .3, "sawtooth"); hiss(t, .04, 2600, a * 1.3); },
  organ: (t, f, a) => { ping(t, f, .3, a * .8, "sine"); ping(t, f * 2, .3, a * .5, "sine"); ping(t, f * 3, .22, a * .3, "sine"); }
};
const TUNES = {   // great = 2 points, good = 1, miss = the first miss, again = the next ones, up = after three or more: a pick-me-up
  soccer: { ins: "drum", key: 110, beat: .1, start: "0..0..0.7", great: ["0.07.70.c", "00.77.0cc", "0.7.c.7cc"], good: ["0.7.c", "00.7", "7.07c"], miss: ["7..0", "0.0", "5.3.0"], again: ["3.0", "0..3", "7.5"], up: ["0.0.777", "0.3.5.7c", "00.00.7"], win: "0.0.7.7.0077cc" },
  basketball: { ins: "bass", key: 147, beat: .1, start: "0.3.5", great: ["0.35.7ac", "c.a7.ac", "0.c.a.c"], good: ["0.35", "7.ac", "5.7.c"], miss: ["7.6.5", "5.3.0", "a.7"], again: ["3.0", "7..5", "6.5.3"], up: ["0.3.5.7", "0.0.35a", "5.5.7.c"], win: "0.35.70.35.7ac" },
  hockey: { ins: "stick", key: 220, beat: .11, start: "0.7", great: ["0.7.c.7.c", "0.4.7.c.g", "7.7.9.b.c"], good: ["0.4.7", "4.7.c", "7.4.c"], miss: ["4.3.0", "7.3", "5.4"], again: ["0.3", "3..0", "7.5.4"], up: ["0.2.4.7", "0.0.4.7", "4.5.7.c"], win: "0.4.7.4.7.c.7.c.g" },
  golf: { ins: "box", key: 262, beat: .11, start: "7.c", great: ["0479cg", "047c.g.j", "7.9.c.e.g"], good: ["4.7.c", "7.c", "0.4.9"], miss: ["9.7", "7.4", "5.4"], again: ["4.2", "7.9", "2..0"], up: ["0.2.4.7", "4.7.9", "7.9.c"], win: "0.4.7.c.7.c.e.g" },
  football: { ins: "brass", key: 175, beat: .1, start: "0.0", great: ["0.0.0.5.9.c", "5.5.9.c..c", "0.5.7.9.c"], good: ["0.5.9", "5.5.c", "9.c"], miss: ["5.4.0", "4..0", "7.5"], again: ["0.2", "5..4", "2.0"], up: ["0.2.4.5", "0.0.5.5.9", "5.7.9"], win: "0.0.5.5.9.9.c..9.c" },
  baseball: { ins: "organ", key: 196, beat: .11, start: "0.4.7", great: ["0.4.7.9.c", "7.9.b.c.g", "0.5.9.c.h"], good: ["4.7.c", "0.4.9", "7.b.c"], miss: ["4.3.2", "7.6.5", "9.4"], again: ["2.0", "7..4", "5.4.2"], up: ["0.2.4.5.7", "4.4.7.7.c", "0.5.7.9"], win: "0.4.7.c..7.9.b.c" }
};
const VOL = { great: .13, good: .1, miss: .075, again: .06, up: .09, start: .09, win: .12 };
export function tune(k) { if (!wake()) return; const T = TUNES[sport], s = Array.isArray(T[k]) ? pick(sport + k, T[k]) : T[k], at = AC.currentTime + (k === "great" || k === "good" ? .12 : k === "win" ? 0 : .2); try { [...s].forEach((c, i) => { if (c !== ".") PLAY[T.ins](at + i * T.beat, T.key * 2 ** (parseInt(c, 36) / 12), VOL[k]); }); } catch (_) {} return s; }
export function set(id) { if (id === sport) return; sport = id; if (bed) { murmur(false); murmur(true); } }
export function start() { const own = { golf: birds, basketball: () => play("bounce", .6) }[sport]; if (own) own(); else if (sport !== "baseball") play("whistle"); tune("start"); }
export function birds() { if (!wake()) return; const n = AC.currentTime + Math.random() * .3, f = 2300 + Math.random() * 900, k = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < k; i++) ping(n + i * .13, f, .09, .035, "sine", f * pick("bird", [1.25, .8, 1.4])); }
// How a try went. n = points, cold = misses in a row, big = All-Star or Big League. The crowd never groans at little kids, or twice in a row: miss a few and they clap you on
export function result(n, cold, big) {
  const quiet = sport === "golf"; let k, c;
  if (n > 0) { k = n > 1 ? "great" : "good"; c = pick("yes" + k + quiet, quiet ? (n > 1 ? ["cheer", "yay", "cheer2"] : ["claps", "claps2", "yay"]) : n > 1 ? ["homer", "roar", "cheer"] : ["cheer", "cheer2", "yay"]); }
  else { k = cold > 2 ? "up" : cold > 1 ? "again" : "miss"; c = pick("no", cold > 2 ? ["rally", "claps", "claps2"] : cold > 1 ? ["claps2", "claps", ""] : big ? (quiet ? ["ooh", "aww"] : ["ooh", "aww", "groan"]) : ["claps", "claps2"]); }
  if (loud) hush(loud, .3); loud = null; if (c) crowd(c, quiet && n < 2 ? .6 : 1); tune(k); return [k, c];
}

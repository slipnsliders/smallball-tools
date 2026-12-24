// Derby sounds: made on the spot, plus the crowd clips the baseball games use (Lithodora's SFX pack, credits in ../hit/sfx/CREDITS.md).
import { mem } from "./kit.mjs?v=8";
export let on = mem.get("sound", true); let AC = null, bed = null, loud = null, playing = false;
const CLIPS = { crowd: .16, homer: .8, roar: .7, cheer: .75, claps: .38, aww: .4 }, clips = {};
const out = (v) => v.connect(AC.destination);
function ping(t, f, d, a, type = "triangle", to) { const o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d * .6); v.gain.setValueAtTime(a, t); v.gain.exponentialRampToValueAtTime(.001, t + d); out(o.connect(v)); o.start(t); o.stop(t + d + .02); }
function hiss(t, d, f1, a, f2, q = 1.1) { const b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 1.6); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f1, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.value = a; s.connect(f); f.connect(v); out(v); s.start(t); }
export function wake() {   // the first touch turns the sound on: phones ask for that
  if (!on) return false; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (_) { return false; }
  if (!clips.asked) { clips.asked = 1; for (const k in CLIPS) fetch("../hit/sfx/" + k + ".mp3").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => new Promise((y, n) => AC.decodeAudioData(b, y, n))).then((b) => { clips[k] = b; murmur(playing); }).catch(() => {}); }
  return true;
}
const hush = (s, d) => { try { const n = AC.currentTime; s.v.gain.cancelScheduledValues(n); s.v.gain.setTargetAtTime(0, n, d); s.s.stop(n + d * 6); } catch (_) {} };
function clip(k, loop) { const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = clips[k]; s.loop = !!loop; v.gain.value = CLIPS[k]; s.connect(v); out(v); s.start(); return { s, v }; }
export function murmur(want) { playing = want; const yes = want && on && AC && clips.crowd && !document.hidden; if (yes && !bed) bed = clip("crowd", true); else if (!yes && bed) { hush(bed, .2); bed = null; } }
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
export function play(k, p = .5) { if (!wake()) return; try { NOISE[k](AC.currentTime, p); } catch (_) {} }
export function crowd(k) { if (!on || !AC || !clips[k]) return; if (loud) hush(loud, .3); loud = clip(k); }

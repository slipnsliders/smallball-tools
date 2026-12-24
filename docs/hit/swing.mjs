// The baseball swing, shared by the kid games (smallball.club/hit/) and SmallBall Derby. No page and no drawing here.
// off = seconds late when the bat meets the ball (under 0 = early). A flick is a swipe: { a: where it points, -1 to 1, fast: a real rip }.
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const LAG = .07;   // from the tap to the bat meeting the ball
// T = seconds from the pitcher's hand to the plate (0 = a ball on a tee), win = how far off a swing can be and still hit, perf = a sure homer
export const LEVELS = [
  { name: "T-Ball", age: "3 to 6", T: 0, win: 9, perf: 9, text: "The ball sits on a tee. Every swing is a hit." },
  { name: "Rookie", age: "7 to 9", T: 1.7, win: .32, perf: .13, text: "Slow pitches. Swing when the ring turns gold." },
  { name: "All-Star", age: "10 to 12", T: 1.2, win: .22, perf: .075, text: "Faster pitches, and no ring to help." },
  { name: "Big League", age: "13 and up", T: .85, win: .15, perf: .045, text: "Real heat, with change-ups. Good luck, grown-ups." }
];
export const pitchTime = (lvl, rnd = Math.random) => LEVELS[lvl].T * (lvl === 3 && rnd() < .3 ? 1.35 : 1);   // three in ten Big League pitches are change-ups
export const offBy = (t, T) => (T ? t + LAG - T : 0);   // t = seconds since the ball left his hand when the finger swung
export const NEED = 26, RIP = 1;   // a swipe counts once the finger has moved this many screen pixels; faster than RIP pixels a millisecond is a rip
export const flickOf = (dx, dy, ms) => { const d = Math.hypot(dx, dy); return d < NEED ? null : { a: cl(dx / d, -1, 1), fast: d / Math.max(1, ms) > RIP }; };
export const hits = (off, win) => Math.abs(off) <= win;
export const homer = (lvl, off, flick, ease = 1, rnd = Math.random) => (lvl ? Math.abs(off) <= LEVELS[lvl].perf * ease * (flick && flick.fast ? 1.5 : 1) || rnd() < .25 : rnd() < .6);
// where it goes, in radians: 0 = straight up the middle, right of that is over 0. A swipe aims it; with a tap, early is pulled and late goes the other way
export const aimOf = (lvl, off, flick, lefty, rnd = Math.random) => cl(flick ? flick.a * 38 + (rnd() - .5) * 10 : !lvl ? (rnd() - .5) * 60 : off / LEVELS[lvl].win * 34 * (lefty ? -1 : 1) + (rnd() - .5) * 14, -42, 42) * Math.PI / 180;
export const swingAt = (t) => (t < LAG ? 20 + 4 * t / LAG : 24 + (t - LAG) * 80);   // SmallBall's swing pictures: the bat meets the ball at frame 24, then follows through

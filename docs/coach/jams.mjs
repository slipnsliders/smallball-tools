// 🧢 Today's Jam (Benton, Dec 28, 2026): one situation a day, the same for everybody. A new one at midnight Eastern.
// To add one, put it at the END of JAMS (the day's jam is picked by its place in the list). Test: node tools/coach-test.mjs
// h = 1: you hit, 0: you pitch · b = men on base (1 first + 2 second + 4 third) · o = outs · s = [your runs, theirs] · at = who's up in the order (0 to 8)
// Twists: noWalk (you can't walk him on purpose), arm (your pitcher's or theirs, + or -), wind (homers times this), inn (the inning's name)
// When you pitch you need the lead; when you hit you're tied or behind. A tie at the end goes to extra innings.
const J = (n, h, b, o, s, at, t, x) => ({ n, h, b, o, s, at, t, ...x });
export const JAMS = [
  J("Bases loaded, their big man up", 0, 7, 1, [4, 3], 3, "One out, a one-run lead, and nowhere to put Tank."),
  J("The tying run is on third", 1, 4, 1, [2, 3], 2, "One out. A fly ball ties it. A hit might not end it."),
  J("Wind blowing out", 0, 1, 1, [5, 4], 2, "The flags are straight out. Keep it on the ground.", { wind: 1.8 }),
  J("Two on, nobody out", 1, 3, 0, [3, 4], 6, "The bottom of your order is up. Do you play for one or go for two?"),
  J("No free passes", 0, 6, 1, [6, 5], 3, "Second and third, and today you can't walk anybody on purpose.", { noWalk: 1 }),
  J("Down to your last out", 1, 2, 2, [3, 4], 3, "A man on second and your cleanup hitter at the plate."),
  J("Your pitcher is running on fumes", 0, 1, 0, [7, 5], 0, "He has nothing left, and the top of their order is up.", { arm: -4 }),
  J("Tied, man on third", 1, 4, 2, [5, 5], 7, "Two outs, so nothing cheap will do. Just bring him home."),
  J("Second and third, one out", 0, 6, 1, [3, 2], 5, "A single loses it. Do you pull the infield in?"),
  J("Two runs back, two on", 1, 5, 1, [4, 6], 3, "First and third, one out. One swing could win it."),
  J("The speedster leads off", 0, 0, 0, [2, 1], 0, "Three outs to go, a one-run lead, and nobody on yet."),
  J("Twelfth inning", 1, 2, 2, [6, 6], 4, "Two outs already, and your man is still standing on second.", { inn: "12th" }),
  J("Bases loaded, nobody out", 0, 7, 0, [8, 6], 6, "Two runs up. Can you get out of it?"),
  J("Facing their ace", 1, 1, 0, [1, 2], 0, "He has been filthy all night. Find a way.", { arm: 4 }),
  J("First and third", 0, 5, 1, [4, 3], 4, "A ground ball ends it. A fly ball ties it."),
  J("Two outs, nobody on", 1, 0, 2, [0, 1], 3, "Shut out so far, and your best hitter is up."),
  J("Pick your poison", 0, 2, 2, [3, 2], 3, "First base is open. Pitch to Tank, or walk him and face Ringo?"),
  J("The ninth hitter is up", 1, 2, 1, [2, 3], 8, "Man on second, one out, down one. Move him over or go for it?"),
  J("A little jet stream", 1, 1, 1, [3, 5], 2, "The wind is howling out, and you need two just to tie.", { wind: 1.8 }),
  J("Full house, two outs", 0, 7, 2, [5, 4], 2, "One more out. Every ball counts, because a walk ties it."),
  J("Leadoff double", 1, 2, 0, [4, 5], 1, "Bunt him over, or swing away?"),
  J("Thirteenth inning", 0, 2, 0, [9, 8], 7, "They start with a man on second. Hold on.", { inn: "13th" }),
  J("Down three", 1, 7, 1, [2, 5], 3, "Bases loaded, one out. You know what everybody is thinking."),
  J("The three-run cushion", 0, 3, 0, [6, 3], 2, "Two on, nobody out, and the heart of the order is coming."),
  J("Slow roller weather", 1, 3, 1, [1, 1], 5, "The air is heavy and nothing carries tonight.", { wind: .4 }),
  J("No walks, no mercy", 0, 4, 1, [2, 1], 4, "Tying run on third. You have to pitch to him.", { noWalk: 1 }),
  J("Two outs, bases loaded", 1, 7, 2, [6, 7], 6, "Down one. A single wins it."),
  J("Man on first, one-run game", 0, 1, 0, [3, 2], 8, "Will the bottom of their order bunt you to death?"),
  J("Top of the order", 1, 0, 0, [3, 4], 0, "Your leadoff man is up and you're down one. Start something."),
  J("The wall is close today", 0, 3, 2, [6, 5], 3, "Two on, two out, one up, and Tank only needs one.", { wind: 1.5 }),
  J("Their closer is wild tonight", 1, 3, 0, [4, 6], 1, "He's missing his spots. Make him pay.", { arm: -3 }),
  J("Second and third, nobody out", 0, 6, 0, [5, 3], 5, "Give up one if you must. Don't give up two."),
  J("Squeeze time?", 1, 5, 1, [2, 3], 7, "First and third, one out, and the bottom of the order."),
  J("One pitch from the cup", 0, 5, 2, [4, 3], 3, "Championship on the line. First and third, and Tank digs in."),
  J("Fifteenth inning", 1, 3, 1, [7, 7], 2, "Everybody is tired. Two on, one out. Send them home.", { inn: "15th" }),
];
// Who you face in every jam, so everybody has the same problem. Order matters: the notes above name them.
export const RIVALS = { t: -1, n: "The Rally Caps", hat: 240, uni: 24, s10: null, men: [["Zip", 8, "7255"], ["Penny", 4, "7355"], ["Duke", 9, "6656"], ["Tank", 3, "5954"], ["Ringo", 7, "4654"], ["Mags", 5, "6556"], ["Otto", 2, "4445"], ["Slim", 6, "5247"], ["Knuckles", 1, "2165"]] };
export const FIRST = "2026-12-28", DAY = 864e5;
// The Eastern day, summer and winter: "2026-12-29"
export const today = (now = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const number = (day) => Math.max(1, Math.round((Date.parse(day) - Date.parse(FIRST)) / DAY) + 1);
export const jamOf = (day) => JAMS[(number(day) - 1) % JAMS.length];
export const before = (day) => new Date(Date.parse(day) - DAY).toISOString().slice(0, 10);
// Your calls as a grade: how much win chance each one gave up next to the best call. The dice don't count
export const points = (cost) => Math.max(0, Math.min(100, Math.round(100 - cost * 700)));
export const grade = (p) => (p >= 95 ? "A+" : p >= 85 ? "A" : p >= 70 ? "B" : p >= 50 ? "C" : "D");

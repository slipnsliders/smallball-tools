// The picking rules and the words for scripts/plays.mjs. Every sentence is built from facts in the game's own play list;
// nothing here is guessed. The title, story, scene ideas, line and caption never say how the play ends: only `after` does.
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const s = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const WORD = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], word = (n) => WORD[n] || String(n), Cap = (x) => x[0].toUpperCase() + x.slice(1);
export const clubName = (n) => String(n || "").replace(/ \| .*$/, "").replace(/ [-~](XsT|iCy|PvT)[-~]| -\s?SBS -| \((AcA|SBD|DaM|UofA|RIP|XsT)\)| XsT$| TUS$| \(DTSL\)?$/g, "").replace(/\(XsT\)/, "")
  .replace(/\s*[([][^)\]]{1,10}[)\]]?\s*$/, "").replace(/\s*[-~_]\w{2,5}[-~_]\s*/g, " ").replace(/\s+/g, " ").trim();   // clan tags off the end
export const manName = (n) => String(n || "").replace(/^#?\d+\s*[.\-]?\s*(?=\D)/, "").replace(/^[*!~\s]+|[*~\s]+$/g, "").replace(/\s*\(\d+\)$/, "").replace(/(\w{3,})\.$/, "$1").trim() || String(n || "").trim();
// TikTok page: leave out any play whose club, hitter or pitcher name isn't one to say out loud on camera.
const ROUGH = /f+u+c+k|fuk|fck|sh[i1!]t|b[i1!]tch|\bass(es|hole|hat)?\b|a[s$]{2}h|c[o0]ck|dick|p[e3]n[i1]s|puss|vag|cunt|twat|tits?\b|titt|boob|nipple|cum\b|jizz|semen|sperm|porn|sex|horny|slut|whore|hoe\b|hooker|stripper|naked|nude|dildo|anal|anus|butt|fart|poo+p|turd|crap|piss|damn|hell\b|bastard|n[i1]gg|negro|fag|dyke|queer|homo|retard|spic|chink|gook|kike|nazi|hitler|kkk|klan|rape|rapist|molest|pedo|epstein|jihad|terror|osama|bin laden|murder|kill|suicid|genocid|slave|rebel|weed|420|stoner|cocaine|\bcoke|heroin|meth\b|crack|dope|\b69\b|ballz|balls deep|sack\b|wank|bang|blow|suck|milf|thot|jew|muslim|islam|trump|biden|maga|execution|neverland|tuah|massbag/i;
export const cleanName = (...n) => n.every((x) => x && !ROUGH.test(x) && !ROUGH.test(x.replace(/[^a-z0-9]/gi, "")) && !/https?:|www\.|\.com/i.test(x) && x.length <= 32 && /[a-z0-9]/i.test(x));

// Which plays of one read game are worth a video. d = what plays-read.js saved.
export function pick(d) {
  const L = d.plays.filter((e) => e.wu && e.s0), fin = d.sc, out = [], seen = new Set(), worst = [0, 0], low = ["", ""], start = {};
  for (let i = 0; i < L.length; i++) {
    const e = L[i], t = e.t, m = /([TB])(\d+)/.exec(e.h || ""); if (!m) continue;
    const n = +m[2], bot = m[1] === "B", key = m[0]; if (!start[key]) start[key] = e.s0;
    for (const k of [0, 1]) { const dn = e.s0[1 - k] - e.s0[k]; if (dn > worst[k]) { worst[k] = dn; low[k] = `${e.s0[1 - k]} to ${e.s0[k]}`; } }
    if (seen.has(e.pc)) continue;
    const next = L.find((x) => x.wu > e.wu), s1 = next ? next.s0 : fin;
    const base = { pc: e.pc, at: e.wu, t, n, bot, o0: e.o0, bs: e.bs, bx: e.bx, bat: e.who, pit: e.pit, s0: e.s0, fin, inn0: start[key], worst: worst[t], low: low[t], both: worst.slice() };
    const d0 = e.s0[t] - e.s0[1 - t], d1 = s1[t] - s1[1 - t], hr = /homers/i.test(e.x), w = hr ? "" : (/: (base hit|double|triple)/i.exec(e.x) || [])[1];
    if (e.ct && (hr || w)) {
      const said = /\((\d+) runs?\)|(\d+) scored/i.exec(e.x), r = said ? +(said[1] || said[2]) : hr ? 1 : 0;
      if (!r || s1[t] - e.s0[t] !== r) continue;   // an error or a run that didn't count got mixed in: leave it
      seen.add(e.pc);
      const walk = bot && n >= 9 && d0 <= 0 && d1 > 0 && s1[t] === fin[t];
      let pts = walk ? 60 : d0 < 0 && d1 > 0 ? 40 : d0 < 0 && d1 === 0 ? 25 : d0 === 0 ? 25 : 0; if (!pts || n < 7) continue;
      pts += (n >= 9 ? 15 : 0) + (e.o0 === 2 ? 12 : 0) + (hr ? 8 + r * 4 : r * 2) + Math.min(worst[t], 12) * 2 + (n > 9 ? 6 : 0) + (e.s0[0] + e.s0[1] >= 35 ? 6 : 0) + (e.bx[1] >= 4 ? 4 : 0);
      out.push({ ...base, kind: hr ? "hr" : "hit", w, r, s1, walk, pts });
    }
  }
  return out.sort((a, b) => b.pts - a.pts);
}

// 🧤 Great catches: leaping and diving catches, diving stops, and running catches that kept a late lead. Only when SmallBall's own
// next line says the batter (or a runner) was out, and a dive only when a man was really seen diving.
export function gems(d) {
  const L = d.plays.filter((e) => e.wu && e.s0), out = [], seen = new Set();
  for (const g of d.gems) {
    const how = /leaping/.test(g.k) ? "leap" : /diving-catch/.test(g.k) ? "dive" : /diving-stop/.test(g.k) ? "stop" : /running-catch/.test(g.k) ? "run" : ""; if (!how) continue;
    const after = L.filter((x) => x.ct && x.ct <= g.ck && g.ck - x.ct < 9000 && !/foul ball/.test(x.x)), e = after[after.length - 1]; if (!e || seen.has(e.pc)) continue;
    if (!(how === "stop" ? /: (forced|tagged out) at/ : /— (fly|line) out/).test(e.x)) continue;
    if (how === "stop" && !(e.gv && e.gv.dive)) continue;
    const m = /([TB])(\d+)/.exec(e.h || ""); if (!m) continue;
    const n = +m[2], gap = Math.abs(e.s0[0] - e.s0[1]), on = [1, 2, 4].filter((b) => e.bs & b).length;
    if (how === "run" ? !(n >= 8 && gap <= 1 && on >= 2) : !(n >= 5 && gap <= 4)) continue; seen.add(e.pc);
    out.push({ pc: e.pc, at: e.wu, t: e.t, n, bot: m[1] === "B", o0: e.o0, bs: e.bs, bx: e.bx, bat: e.who, pit: e.pit, s0: e.s0, s1: e.s0, fin: d.sc, inn0: e.s0, worst: 0, low: "", both: [0, 0], kind: "glove", how, who: how === "stop" ? e.gv.n : g.who, r: 0, walk: false,
      pts: ({ leap: 30, dive: 32, stop: 26, run: 14 })[how] + Math.min(n, 12) * 2 + on * 4 + (e.o0 === 2 ? 6 : 0) - gap * 4 });
  }
  return out.sort((a, b) => b.pts - a.pts);
}

// One play → what the page shows. used = titles already on the page, so two plays never open the same way.
export function words(p, clubs, used = new Set()) {
  const me = clubName(clubs[p.t]), op = clubName(clubs[1 - p.t]), man = manName(p.bat), pit = manName(p.pit), B = [1, 2, 3].filter((i) => (p.bs >> (i - 1)) & 1), on = B.length;
  const d0 = p.s0[p.t] - p.s0[1 - p.t], down = -d0, tot = p.s0[0] + p.s0[1], hi = Math.max(...p.s0), lo = Math.min(...p.s0), [ab, h, hrs] = p.bx, last = p.bot && p.n >= 9, half = `${p.bot ? "bottom" : "top"} of the ${nth(p.n)}`, big = p.worst >= 5 && p.worst > down;
  const inn = p.s0[p.t] - p.inn0[p.t], lead = `${hi} to ${lo}`;
  let seed = p.pc * 7 + p.at; const rot = (a) => { const k = a.length ? seed++ % a.length : 0; return [...a.slice(k), ...a.slice(0, k)]; };
  const runsWin = down + 1, canWin = last && on + 1 >= runsWin;   // could one swing end it?
  // Title: strongest true thing first
  const T = [];
  if (last && p.o0 === 2 && down > 0) T.push(...(on === 3 ? [`Down ${down}. Last out. Bases loaded.`] : []), `Down ${down}, one out left`, `Last chance for ${me}`);
  if (big) T.push(`Down ${p.worst} earlier. Now ${d0 === 0 ? "it’s tied" : `down ${down}`}.`, `${me} trailed ${p.low}`);
  if (tot >= 40) T.push(`${tot} runs and still not over`);
  if (h >= 4 && h === ab) T.push(`${man} hasn’t missed all day`);
  if (hrs >= 2) T.push(`${man} already has ${word(hrs)} homers`);
  if (p.n >= 11) T.push(`${nth(p.n)} inning. Somebody win this.`);
  if (on === 3) T.push(`Bases loaded for ${man}`);
  if (inn >= 4) T.push(`${Cap(word(inn))} runs in already this inning`);
  if (d0 === 0) T.push(`Tied in the ${nth(p.n)}`, `Tied ${lo}–${lo}. Next run is huge.`);
  T.push(`${man} against ${pit}`, `${me} need ${man} right now`, `${man} steps up in the ${nth(p.n)}`);
  const t = T.find((x) => !used.has(x)) || `${man}, ${half}`;
  // What's going on
  const I = [];
  if (big) I.push(p.worst >= 8 ? `${me} were losing ${p.low}. They came all the way back into this.` : `${me} were down ${p.low} earlier.`);
  else if (p.both[1 - p.t] >= 6) I.push(`${op} were down ${p.both[1 - p.t]} earlier and fought their way back.`);
  if (tot >= 40) I.push(`Yes, that’s a baseball score.`);
  I.push(d0 === 0 ? `It’s ${lo} to ${lo} in the ${half}, ${["nobody out", "one out", "two outs"][p.o0]}, ${on === 3 ? "bases loaded" : on ? `${word(on)} runner${on > 1 ? "s" : ""} on` : "nobody on"}.` : `${I.length ? "Now it’s" : "It’s"} ${lead} in the ${half}, ${["nobody out", "one out", "two outs"][p.o0]}, ${on === 3 ? "bases loaded" : on ? `${word(on)} runner${on > 1 ? "s" : ""} on` : "nobody on"}. ${me} need ${word(down)} to tie${last ? ` and ${word(runsWin)} to win` : ""}.`);
  if (inn >= 3) I.push(`They’ve already scored ${word(inn)} this inning.`);
  I.push(h >= 3 ? `${man} is up, and already has ${word(h)} hits today.` : hrs ? `${man} is up, and already hit ${hrs > 1 ? word(hrs) + " homers" : "a homer"} today.` : ab >= 3 && !h ? `${man} is up, and is 0 for ${ab} today.` : `${man} is up against ${pit}.`);
  // Ways to set the scene
  const how = [];
  if (p.kind === "glove") how.push("Watch the fielders, not the batter. Don’t tell anyone why");
  if (big) how.push(`Start with the comeback: they were down ${p.worst}`);
  if (last && p.o0 === 2 && down > 0) how.push("One more out ends the game. Say that right before the pitch");
  if (on === 3) how.push("Point out the three runners before the pitch");
  if (tot >= 40) how.push("Say the score like it’s football, then say it’s baseball");
  if (h >= 4 && h === ab) how.push(`Build up the perfect day: ${word(h)} at-bats, ${word(h)} hits`);
  if (ab >= 3 && !h && p.kind !== "glove") how.push(`Mention the 0 for ${ab} day. Is this the one?`);
  how.push(...rot([`Pick a side before the pitch: ${me} or ${op}`, "Ask people to comment their guess before the pitch", ...(canWin && down > 0 ? ["Explain that one swing can end it right here"] : []), ...(d0 === 0 && last ? ["Any run ends the game. Explain that first"] : []), "Go quiet and lean in when the pitcher winds up", `Say both names like a TV announcer: ${man} against ${pit}`]));
  // One line to borrow
  const S = [];
  if (big && p.worst >= 7) S.push(`They were down ${p.worst}. Look at the score now.`, `Raise your hand if you’d have turned it off at ${p.low}.`);
  if (last && p.o0 === 2 && down > 0) S.push(`One out left, down ${word(down)}. This is it.`);
  if (on === 3) S.push("Bases loaded. Nowhere to put anybody.");
  if (d0 === 0 && last) S.push(`Tied in the ${nth(p.n)}. Next run wins it.`);
  if (hrs) S.push(`${man} already hit ${hrs > 1 ? word(hrs) : "one"} out today. Would you pitch to ${man}?`);
  S.push(`${man} against ${pit}. Who do you have?`, "Watch this next pitch.");
  const say = S.length > 2 ? rot(S.slice(0, -1))[0] : S[0];
  // How it ends
  const win = p.fin[0] > p.fin[1] ? 0 : 1, wn = clubName(clubs[win]), final = `${Math.max(...p.fin)} to ${Math.min(...p.fin)}`, d1 = p.s1[p.t] - p.s1[1 - p.t], now = `${Math.max(...p.s1)} to ${Math.min(...p.s1)}`;
  const hit = p.kind === "hr" ? (p.r === 4 ? "a grand slam" : p.r === 1 ? "a solo homer" : `a ${word(p.r)}-run homer`) : { "base hit": "a base hit", double: "a double", triple: "a triple" }[(p.w || "").toLowerCase()] + ` that scores ${word(p.r)}`;
  let after = p.kind === "glove" ? `${manName(p.who)} ${({ leap: `makes a leaping catch and robs ${man}`, dive: `makes a diving catch and robs ${man}`, stop: "dives, stops it, and they get the out", run: `runs it down and takes a hit away from ${man}` })[p.how]}.` : `${man} ${p.kind === "hr" || !/base/i.test(p.w) ? "hits" : "gets"} ${hit}${p.walk ? ", and that’s the game" : d1 === 0 ? `, and it’s tied ${p.s1[0]} to ${p.s1[1]}` : `, and ${me} lead ${now}`}.`;
  after += p.walk ? ` A walk-off. ${wn} win ${final}.` : ` ${win === p.t || p.kind === "glove" ? `${wn} win it ${final}.` : `But ${wn} win it in the end, ${final}.`}`;
  const cap = big ? `They were down ${p.worst}. Now it’s ${d0 === 0 ? "tied" : `a ${down}-run game`} in the ${nth(p.n)}.` : last && p.o0 === 2 && down > 0 ? `Down ${down}, one out left. What happens next?` : tot >= 40 ? `${lead}. And no, it’s not football.` : `${d0 === 0 ? "Tied" : `Down ${down}`} in the ${nth(p.n)}${on === 3 ? ", bases loaded" : ""}. Would you pitch to ${man}?`;
  const tags = []; if (p.walk) tags.push("walk"); if (p.kind === "hr" && p.r === 4) tags.push("slam"); if (p.kind === "glove") tags.push("glove"); if (p.n > 9) tags.push("extra"); if (p.kind !== "glove" && down > 0) tags.push("down");
  return { t, when: Cap(half), score: d0 === 0 ? `Tied ${lo}–${lo}` : `${d0 < 0 ? "Down" : "Up"} ${Math.abs(d0)}, ${hi}–${lo}`,
    facts: [["Nobody out", "One out", "Two outs"][p.o0], on === 3 ? "Bases loaded" : on ? `Runner${on > 1 ? "s" : ""} on ${B.map((i) => ["", "1st", "2nd", "3rd"][i]).join(" and ")}` : "Nobody on", ...(ab ? [`${man} is ${h} for ${ab}${hrs ? `, ${s(hrs, "homer")}` : ""}`] : [])],
    info: I.join(" "), how: how.slice(0, 2), say, after, cap, tags, h: p.pts >= 105 ? 5 : p.pts >= 80 ? 4 : 3 };
}

/**
 * 🏆 Keep the Cup: the SmallBall Soccer ladder, soccer's copy of Hold the Hill (Benton, Dec 26, 2026).
 * One ladder, one club holding the Cup, and you charge the clubs above you. The rules are the Hill's; what changes is
 * the winning margins (goals), and no betting, items, Bell or Farm in Season 1.
 *
 * No blind draw and no opening day (Benton, Jan 1): the ladder is the order people signed up in, and the first two clubs play
 * for the first Cup the moment the second one is in (start_).
 *
 * It lives in its OWN Google Sheet with its OWN form, and shares nothing with the baseball Hill: other tabs, other
 * Discord webhooks, other page (docs/cup/). boardPath_ refuses to save anywhere else, so it can never write over the Hill's board.
 *
 * NOTHING GOES OUT until Config LIVE says TRUE. Before that every Discord post only lands on the Posts tab as "Preview",
 * no email is sent and the website board isn't saved. Setup steps: keep-the-cup/README.md. Tests: node tools/cup-test.mjs
 *
 * A charge is a real SmallBall Soccer match: the challenger opens the other club's page and starts an exhibition (any two clubs)
 * or a BigLeague match (same stars only). It starts at once, nobody has to accept, and the score is told when the showing ends.
 * The first match between the two after the charge is the one that counts. Scores come by themselves from a
 * public file of finished matches (Config MATCH_FILE, found_; Benton, Jan 1: "we need auto reporting"). The form is the backup.
 *
 * Like the Hill, everything also works from Discord (buttons and /cup) and with one tap on the website, the alerts app and the
 * Club Kit: doPost takes those from the SmallBall bot (discord-bot/worker.js) and runs the same functions the form does.
 *
 * How it runs: every form, menu click and 5-minute check loads all tabs into one object (load_), changes it, then saves it
 * (save_). A rejected form throws before the save, so it changes nothing.
 */
const VERSION = '0.6';
const ZONE = 'America/Denver';

const TABS = {
  Config: ['Key', 'Value', 'Notes'],
  Players: ['Email', 'Discord', 'DiscordID', 'Owner', 'Club', 'ClubNo', 'Returning', 'Status', 'Rank', 'Joined', 'Wins', 'Draws', 'Losses', 'Low', 'Climb', 'WebEmail'],
  Charges: ['ID', 'Season', 'Type', 'Status', 'Challenger', 'Defender', 'Need', 'Created', 'Deadline', 'MatchNo', 'FirstReport', 'ChallengerSays', 'DefenderSays', 'Notes'],
  Results: ['ID', 'Season', 'Date', 'Type', 'MatchNo', 'Challenger', 'Defender', 'ChallengerGoals', 'DefenderGoals', 'Outcome', 'Source'],
  Reigns: ['Season', 'Email', 'Start', 'End', 'Defenses', 'Points', 'EndedBy'],
  Points: ['Season', 'Day', 'Email', 'Spot', 'Points'],
  Posts: ['Time', 'Where', 'Status', 'Text', 'Tries', 'Art'],
  Log: ['Time', 'Who', 'What', 'Details'],
};

const DEFAULTS = {
  LIVE: ['FALSE', 'TRUE = post to Discord, email rejected forms and save the website board. Anything else = rehearsal: posts only show on the Posts tab'],
  SEASON: [1, 'Season number'],
  SEASON_END: ['2027-02-06 23:59', 'When new charges lock, Mountain time. Charges already made can still be played'],
  TOP_TITLE: ['Cup Holder', 'What the club on top is called'],
  CHARGE_REACH: [3, 'How many spots above you that you can charge'],
  MARGINS: ['1,2,3', 'Goals you must win by when you charge 1, 2, 3 spots up'],
  DRAW_RULE: ['HOLD', 'HOLD = a draw keeps the defender in place; REPLAY = play another match'],
  LOSS_DROP: ['reach', 'Lose a charge and you drop this many spots: reach = as many as you reached up, or a number'],
  MATCH_HOURS: [1, 'Hours to start a charge (like the Hill). Use 3 if MATCH_FILE is OFF, because then the score has to be reported by then too'],
  FINAL_HOURS: [24, 'Hours to play the opening match for the Cup, from the second sign-up'],
  REPORT_WAIT_MINUTES: [25, 'Wait after the challenger reports before the result posts, so the defender can say if the score is wrong'],
  REMATCH_WAIT_HOURS: [24, 'Hours before the same two clubs can meet again'],
  TITLE_OPEN_FIRST: ['4:20', 'Time with no title match before #2 can charge for the Cup too (H:MM)'],
  TITLE_OPEN_STEP: ['4:20', 'After that, time for each further spot (H:MM)'],
  TITLE_OPEN_MAX: [5, 'Title shots open no further down than this spot'],
  TITLE_LOSS_SPOT: [5, 'Lose a title match and you drop to this spot (or one spot, if you were already lower)'],
  TITLE_LOSS_REST_MINUTES: [42, 'Minutes before you can charge again after losing a title match'],
  OLD_HOLDER_SPOT: [3, 'Ladder spot a club drops to when it loses the Cup'],
  DEFENSE_POINTS: [10, 'Points for the first defense of the Cup. Each further defense in a row pays double the one before'],
  DEFENSE_DOUBLE_UNTIL: [6, 'Defense points stop doubling after this many'],
  REVENGE_POINTS: [500, 'Points in one reign that earn a Revenge match if the Cup is lost'],
  REVENGE_HOURS: [12, 'Hours to declare a Revenge match'],
  DAILY_POINTS: ['10,5,4,3,2,2,1,1,1,1,1', 'Points paid once a day for where you sit: the top club, then #1, #2 …'],
  MIN_CLUB_NO: [1000, 'Lowest real soccer club number'],
  PLAY_LINK: ['https://play.smallball.com/soccer#/club/', 'A soccer club\'s page: the club number goes on the end'],
  MATCH_FILE: ['https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/soccer/matches.json', 'Public file of finished soccer matches: charges settle from it by themselves, and the form is the backup. OFF = scores come from the form only'],
  MATCH_SHOW_HOURS: [0.5, 'Only with MATCH_FILE: longest time from pressing the button to the end of the showing (real ones took 12 to 19 minutes). A charge is called off once the file has been read this long after its deadline'],
  MATCH_FILE_PATIENCE_HOURS: [6, 'Only with MATCH_FILE: if the file has stopped updating, a charge goes to the commish this long after its deadline. It is never called off blind'],
  DISCORD_WEBHOOK_URL: ['', 'Webhook for the soccer ladder channel. Never the Hill\'s'],
  HELP_WEBHOOK_URL: ['', 'Webhook for rejected forms (blank = the main one)'],
  BOARD_LINK: ['https://smallball.club/cup/', 'The live board'],
  GITHUB_REPO: ['slipnsliders/smallball-tools', 'Where the board is saved'],
  GITHUB_PATH: ['docs/cup/board.json', 'The board file. Must be inside docs/cup/'],
  FORM_ID: ['', 'Filled in by setup'],
  LADDER_HOUR: [9, 'Once a day after this hour (0 to 23, Mountain time) the whole ladder posts as a picture, if anything changed since the last one. 24 = never'],
  BOT_LINK: ['https://smallball-bot.bamafan425.workers.dev', 'The SmallBall bot, for the Discord buttons and the one-tap website'],
};

const ACT = {
  JOIN: '📝 Sign up my soccer club',
  CHARGE: '⚔️ Charge a club above me',
  REPORT: '📋 Report a score',
  REVENGE: '🔥 Declare a Revenge match',
};
const Q = {
  ACTION: 'What do you want to do?',
  DISCORD: 'Discord username', DISCORD_ID: 'Discord user ID (optional)', OWNER: 'SmallBall owner name',
  CLUB: 'Soccer club name', CLUB_NO: 'Soccer club number', RETURNING: 'Is this a club from the old SmallBall Football?',
  OPPONENT: 'Who are you charging?',
  MATCH_NO: 'Match number', MY_GOALS: 'My goals', THEIR_GOALS: 'Their goals',
  CONFIRM: 'I want the Cup back',
};
const TOP_CHOICE = '🏆 THE CUP';
const OPEN = ['Open', 'Reported', 'Review'];   // a charge that isn't settled yet

// ───────────────────────────── Small helpers ─────────────────────────────

class CupError extends Error { }
function fail_(msg) { throw new CupError(msg); }
function now_() { return new Date(); }
function norm_(v) { return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim(); }
function lc_(v) { return norm_(v).toLowerCase(); }
function num_(v) { const n = Number(v); return isFinite(n) ? n : 0; }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function esc_(v) { return norm_(v).replace(/([*_~`|\\<>\[\]])/g, '\\$1'); }
function plural_(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
function hoursOn_(d, h) { return new Date(new Date(d).getTime() + h * 3600000); }
function hours_(v) { const m = /^(\d+):(\d{2})$/.exec(norm_(v)); return m ? Number(m[1]) + Number(m[2]) / 60 : num_(v); }
function ts_(d) { return '<t:' + Math.floor(new Date(d).getTime() / 1000) + ':f>'; }   // Discord shows each reader their own time
function et_(d) { return Utilities.formatDate(new Date(d), 'America/New_York', "EEE MMM d, h:mm a") + ' ET'; }
function day_(d) { return Utilities.formatDate(d, ZONE, 'yyyy-MM-dd'); }
function when_(v) {
  const s = norm_(v);
  if (!s) return null;
  return isDate_(v) ? v : Utilities.parseDate(s, ZONE, s.length > 10 ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
}
function props_() { return PropertiesService.getScriptProperties(); }

// ───────────────────────────── Loading and saving ─────────────────────────────

function readTab_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) fail_('Missing tab "' + name + '". Run setup from the 🏆 menu.');
  const vals = sh.getDataRange().getValues(), heads = vals[0], rows = [];
  vals.slice(1).forEach(function (r, i) {
    if (r.every(function (v) { return v === '' || v === null; })) return;
    const o = {};
    heads.forEach(function (h, j) { o[h] = r[j]; });
    rows.push({ at: i + 2, was: JSON.stringify(o), o: o });
  });
  return { name: name, sh: sh, heads: heads, meta: rows, rows: rows.map(function (r) { return r.o; }) };
}
// Text goes in behind a ' so Sheets keeps it as typed: a 2-1 score stays a score (not February 1), an 18-digit Discord ID
// keeps every digit, and a club named "=something" is only a name.
function cells_(heads, o) {
  return heads.map(function (h) { const v = o[h]; return v === undefined || v === null ? '' : typeof v === 'string' && v !== '' ? "'" + v : v; });
}
function saveTab_(t) {
  t.meta.forEach(function (m) {
    if (JSON.stringify(m.o) !== m.was) t.sh.getRange(m.at, 1, 1, t.heads.length).setValues([cells_(t.heads, m.o)]);
  });
  t.rows.slice(t.meta.length).forEach(function (o) { t.sh.appendRow(cells_(t.heads, o)); });
}
function config_() {
  const C = {};
  Object.keys(DEFAULTS).forEach(function (k) { C[k] = DEFAULTS[k][0]; });
  readTab_('Config').rows.forEach(function (r) {
    if (!(r.Key in DEFAULTS) || r.Value === '' || r.Value === null) return;
    C[r.Key] = typeof DEFAULTS[r.Key][0] === 'number' ? num_(r.Value) : isDate_(r.Value) ? r.Value : norm_(r.Value);
  });
  C.live = lc_(C.LIVE) === 'true';
  C.end = when_(C.SEASON_END);
  C.title = norm_(C.TOP_TITLE) || 'Cup Holder';
  return C;
}
function load_() {
  const w = { C: config_(), posts: [], logs: [] };
  ['Players', 'Charges', 'Results', 'Reigns', 'Points'].forEach(function (n) { w[n] = readTab_(n); });
  // S = what the ladder has to remember: lastTitle, openTo, revenge {email, need, until}, rests {email: time}, payday, start, closed
  w.S = JSON.parse(props_().getProperty('STATE') || '{}');
  if (w.S.season !== w.C.SEASON) w.S = { season: w.C.SEASON };
  w.S.rests = w.S.rests || {};
  w.C.start = when_(w.S.start ? new Date(w.S.start) : '');   // the moment the second club signed up
  return w;
}
function save_(w) {
  const t = now_();
  w.Players.rows.forEach(function (p) {   // Biggest Climber: lowest spot held, and the most climbed from it
    if (!ranked_(p)) return;
    const r = Number(p.Rank);
    p.Low = p.Low === '' || p.Low === undefined ? r : Math.max(num_(p.Low), r);
    p.Climb = Math.max(num_(p.Climb), p.Low - r);
  });
  Object.keys(w.S.rests).forEach(function (e) { if (new Date(w.S.rests[e]) <= t) delete w.S.rests[e]; });
  ['Players', 'Charges', 'Results', 'Reigns', 'Points'].forEach(function (n) { saveTab_(w[n]); });
  props_().setProperty('STATE', JSON.stringify(w.S));
  const sheet = function (n) { return SpreadsheetApp.getActive().getSheetByName(n); };
  w.logs.forEach(function (l) { sheet('Log').appendRow(cells_(TABS.Log, { Time: t, Who: l[0], What: l[1], Details: l[2] })); });
  w.posts.forEach(function (p) { sheet('Posts').appendRow(cells_(TABS.Posts, { Time: t, Where: p.where, Status: w.C.live ? 'Waiting' : 'Preview', Text: p.text, Tries: 0, Art: p.art ? JSON.stringify(p.art) : '' })); });
}
function log_(w, who, what, details) { w.logs.push([who, what, norm_(details)]); }
// art = what the bot needs to draw this post's picture (see "Pictures" further down). Posts without it are words only.
function post_(w, text, where, art) { w.posts.push({ text: text, where: where || 'ladder', art: art }); }

// Everything that changes the ladder goes through here: one at a time, load, change, save, then tell the world.
function run_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(150000);
  try {
    if (props_().getProperty('COLUMNS') !== VERSION) { columns_(); props_().setProperty('COLUMNS', VERSION); }   // the first run after a new version is pasted in
    const w = load_(), out = fn(w);
    save_(w);
    after_();
    return out;
  } finally { lock.releaseLock(); }
}
// Discord, the form's list and the website. The ladder is already saved, so a problem here is only logged.
function after_() {
  [sendPosts_, refreshForm_, saveBoard_].forEach(function (f) {
    try { f(); } catch (e) { try { SpreadsheetApp.getActive().getSheetByName('Log').appendRow(cells_(TABS.Log, { Time: now_(), Who: 'system', What: 'ERROR', Details: String(e && e.stack || e).slice(0, 500) })); } catch (e2) { } }
  });
}

// ───────────────────────────── The ladder ─────────────────────────────
// Rank 0 holds the Cup; 1, 2, 3 … is the ladder below. Everybody signed up has a spot.

function ranked_(p) { return p.Status === 'Active' && p.Rank !== '' && p.Rank !== null && p.Rank !== undefined; }
function active_(w) { return w.Players.rows.filter(function (p) { return p.Status === 'Active'; }); }
function holder_(w) { return active_(w).find(function (p) { return ranked_(p) && Number(p.Rank) === 0; }); }
function ladder_(w) {
  return active_(w).filter(function (p) { return ranked_(p) && Number(p.Rank) > 0; }).sort(function (a, b) { return a.Rank - b.Rank; });
}
function renumber_(lad) { lad.forEach(function (p, i) { p.Rank = i + 1; }); }
function moveTo_(lad, p, spot) {
  const i = lad.indexOf(p);
  if (i >= 0) lad.splice(i, 1);
  lad.splice(Math.max(0, Math.min(lad.length, spot - 1)), 0, p);
}
// Sign-ups from before 0.5 waited for a draw without a spot: they get one in the order they came
function rank_(w) { active_(w).forEach(function (p) { if (!ranked_(p)) p.Rank = ladder_(w).length + 1; }); }
// A player's Email is who they are everywhere else in the sheet. Someone who joined in Discord has "discord:<their ID>" there;
// WebEmail is the address they linked later, so the form and the website find the same club.
function byEmail_(w, email) {
  const e = lc_(email), is = function (k) { return function (p) { return lc_(p[k]) === e; }; };
  return e ? w.Players.rows.find(is('Email')) || w.Players.rows.find(is('WebEmail')) : undefined;
}
function me_(w, email) {
  const p = byEmail_(w, email);
  if (!p) fail_('You have no club on the ladder yet. Sign up first.');
  if (p.Status !== 'Active') fail_('Your club is ' + lc_(p.Status) + '. Ask the commish.');
  return p;
}
function openFor_(w, p) {
  return w.Charges.rows.find(function (c) { return OPEN.indexOf(c.Status) >= 0 && (lc_(c.Challenger) === lc_(p.Email) || lc_(c.Defender) === lc_(p.Email)); });
}
function titleFight_(w) { return w.Charges.rows.find(function (c) { return c.Type !== 'Ladder' && OPEN.indexOf(c.Status) >= 0; }); }
function reign_(w) { return w.Reigns.rows.filter(function (r) { return !r.End && String(r.Season) === String(w.C.SEASON); }).pop(); }

// A real full name shows as the first name only (Slip's rule), and an email address never shows. When in doubt it cuts:
// Discord usernames have no spaces, so only "The Sweeper" and "Big Al" kinds of names keep more than one word.
function shown_(p) {
  const s = norm_(p.Discord), w = s.split(' ');
  if (/\S@\S+\.\S/.test(s)) return 'Someone';
  return w.length === 1 || /^(the|a|an|el|la|los|team|club)$/i.test(w[0]) ? s : /^(mr|mrs|ms|dr|big|lil|little|old|king|queen|sir|captain|coach)\.?$/i.test(w[0]) ? w.slice(0, 2).join(' ') : w[0];
}
function name_(p) { return '**' + esc_(shown_(p)) + '**'; }
function no_(p) { return '⚽ #' + norm_(p.ClubNo); }
function line_(p) { return name_(p) + ' · ' + esc_(p.Club) + ' · ' + no_(p); }
function auto_(C) { return /^https:/.test(norm_(C.MATCH_FILE)); }
// How to play it: one owner presses the button and the match starts, so only one of them is needed
function how_(C, c, ch, df) {
  const page = function (p) { return '[' + esc_(p.Club).replace(/\\\[|\\\]/g, '') + '](<' + C.PLAY_LINK + norm_(p.ClubNo) + '>)'; };
  const by = ts_(c.Deadline), end = auto_(C) ? 'Start it by ' + by + '. The result posts here by itself after the match has been shown.' : 'When it has been shown, report the score by ' + by + '.';
  return c.Type === 'Final' ? '▶️ Either of you starts it: open ' + page(ch) + ' or ' + page(df) + ' and press **Play an exhibition**. The first match between you counts. ' + end
    : '▶️ ' + tag_(ch) + ', open ' + page(df) + ' and press **Play an exhibition**. It starts right away, and the first match between you after this charge is the one that counts. ' + end;
}
function tag_(p) { return /^\d{15,21}$/.test(norm_(p.DiscordID)) ? '<@' + norm_(p.DiscordID) + '>' : name_(p); }
function label_(p) { return '#' + p.Rank + ' · ' + shown_(p) + ' · ' + norm_(p.Club) + ' · ' + no_(p); }

// ── What you must win by, and who may go for the Cup

function needFor_(C, gap) {
  const m = norm_(C.MARGINS).split(/[\s,]+/).map(Number).filter(function (n) { return n >= 1; });
  return m.length ? m[Math.min(gap, m.length) - 1] : 1;
}
function needTxt_(n) { return n > 1 ? 'win by ' + n + ' or more' : 'any win'; }
function lastTitle_(w) {
  const r = reign_(w), t = new Date(w.S.lastTitle || (r ? r.Start : now_()));
  return w.C.start && w.C.start > t ? w.C.start : t;
}
function openTo_(w) {
  const h = (now_() - lastTitle_(w)) / 3600000, first = hours_(w.C.TITLE_OPEN_FIRST), step = hours_(w.C.TITLE_OPEN_STEP);
  const to = h < first ? 1 : step > 0 ? 2 + Math.floor((h - first) / step + 1e-9) : w.C.TITLE_OPEN_MAX;
  return Math.max(1, Math.min(w.C.TITLE_OPEN_MAX, to));
}
function nextOpen_(w) {
  const to = openTo_(w);
  return to >= w.C.TITLE_OPEN_MAX ? null : hoursOn_(lastTitle_(w), hours_(w.C.TITLE_OPEN_FIRST) + (to - 1) * hours_(w.C.TITLE_OPEN_STEP));
}
function recent_(w, a, b) {   // when these two may meet again, or null
  let last = 0;
  w.Results.rows.forEach(function (r) {
    if (r.Type === 'Final') return;   // the runner-up is #1, the only club allowed a title shot at first, so it may go straight back
    const x = [lc_(r.Challenger), lc_(r.Defender)];
    if (x.indexOf(lc_(a.Email)) >= 0 && x.indexOf(lc_(b.Email)) >= 0) last = Math.max(last, new Date(r.Date).getTime());
  });
  const until = hoursOn_(last, w.C.REMATCH_WAIT_HOURS);
  return last && until > now_() ? until : null;
}
function mustBeOpen_(w) {
  if (!w.C.start) fail_('You are the first one in. Play starts the moment a second club signs up.');
  if (w.S.closed || (w.C.end && now_() >= w.C.end)) fail_('Season ' + w.C.SEASON + ' is over: no new charges.');
}

// ───────────────────────────── Forms ─────────────────────────────

function onCupForm(e) {
  const f = {};
  e.response.getItemResponses().forEach(function (r) { f[r.getItem().getTitle()] = r.getResponse(); });
  submit_(e.response.getRespondentEmail(), f);
}
function submit_(email, f) {
  const act = norm_(f[Q.ACTION]);
  try {
    if (!email) fail_('No verified email came with the form. The commish needs to turn on verified emails.');
    const fn = act === ACT.JOIN ? join_ : act === ACT.CHARGE ? charge_ : act === ACT.REPORT ? report_ : act === ACT.REVENGE ? revenge_ : null;
    if (!fn) fail_('Pick what you want to do first.');
    run_(function (w) { fn(w, email, f); });
    return '';
  } catch (err) {
    const ours = err instanceof CupError;
    const msg = ours ? err.message : 'Something went wrong on our end. The commish can see it in the Log tab.';
    try { run_(function (w) { reject_(w, email, f, act, msg, ours ? '' : String(err && err.stack || err)); }); } catch (e2) { console.error(e2); }
    return msg;
  }
}
function reject_(w, email, f, act, msg, crash) {
  const p = email ? byEmail_(w, email) : null;
  log_(w, email || 'unknown', crash ? 'ERROR' : 'Rejected', act + ': ' + (crash || msg));
  post_(w, '❌ ' + (p ? tag_(p) : '**' + (esc_(shown_({ Discord: f[Q.DISCORD] })) || 'Someone') + '**') + ', that form didn\'t go through. Nothing was changed.\n> ' + esc_(msg), 'help');
  if (w.C.live && email) try { MailApp.sendEmail(email, 'Keep the Cup: your form did not go through', msg + '\n\nNothing was changed. Fix it and send the form again.'); } catch (e) { log_(w, 'system', 'Email error', e); }
}

function join_(w, email, f) {
  const discord = norm_(f[Q.DISCORD]), owner = norm_(f[Q.OWNER]), club = norm_(f[Q.CLUB]), no = norm_(f[Q.CLUB_NO]).replace(/^[#⚽\s]+/, '');
  if (!discord || !owner || !club) fail_('Discord username, owner name and club name are all required.');
  if (!/^\d+$/.test(no) || Number(no) < w.C.MIN_CLUB_NO) fail_('"' + norm_(f[Q.CLUB_NO]) + '" isn\'t a soccer club number. They are numbers from ' + w.C.MIN_CLUB_NO + ' up. Your baseball club number is a different club.');
  if (w.S.closed || (w.C.end && now_() >= w.C.end)) fail_('Season ' + w.C.SEASON + ' is over. Sign up again when the next one is announced.');
  rank_(w);
  const old = byEmail_(w, email), did = norm_(f[Q.DISCORD_ID]).replace(/\D/g, '');
  if (old && old.Status === 'Removed') fail_('The commish took this club off the ladder. Ask them about coming back.');
  const on = old && old.Status === 'Active' && ranked_(old);   // like the Hill: one club per owner, and signing up again swaps it on the same spot
  if (on && openFor_(w, old)) fail_('You have a match to finish first. You can change your club after that.');
  w.Players.rows.forEach(function (p) {
    if (p === old || p.Status !== 'Active') return;
    if (norm_(p.ClubNo) === no) fail_('Soccer club #' + no + ' is already signed up.');
    const both = ' It\'s one club per owner. Is that you? Link your Discord and your email on ' + w.C.BOARD_LINK + ' and use either one.';
    if (did && norm_(p.DiscordID) === did) fail_('That Discord account is already signed up.' + both);
    if (lc_(p.Discord) === lc_(discord)) fail_('That Discord name is already signed up.' + both);
    if (lc_(p.Owner) === lc_(owner)) fail_('That SmallBall owner is already signed up.' + both);
  });
  const was = on ? line_(old) : '';
  const p = old || { Email: email, Joined: now_(), Wins: 0, Draws: 0, Losses: 0, Low: '', Climb: 0 };
  p.Discord = discord; p.Owner = owner; p.Club = club; p.ClubNo = no; p.Status = 'Active';
  p.DiscordID = did || p.DiscordID || '';
  if (!on) p.Rank = ladder_(w).length + 1;
  if (!old) w.Players.rows.push(p);
  log_(w, email, on ? 'Sign-up changed' : 'Sign-up', club + ' #' + no);
  if (on) { if (was !== line_(p)) post_(w, '🔁 ' + was + ' is now ' + line_(p) + ', on the same spot.'); }
  else if (active_(w).length === 1) post_(w, '📝 ' + line_(p) + ' is the first club in.');
  else post_(w, '📝 ' + line_(p) + ' joins the ladder at the bottom, **#' + p.Rank + '**.');
  announce_(w);
  start_(w);
}
// Benton, Jan 1: "Announce the start of the hill as soon as people start signing up!" Once per season, right after the first
// sign-up. A rehearsal shows it on the Posts tab and doesn't use up the real one.
function announce_(w) {
  const C = w.C, mode = C.live ? 'live' : 'rehearsal';
  if (C.start || w.S.announced === 'live' || w.S.announced === mode) return;
  w.S.announced = mode;
  post_(w, '🏆⚽ **KEEP THE CUP IS OPEN!** Season ' + C.SEASON + ' of the SmallBall Soccer ladder has its first club.' +
    '\nIt\'s Hold the Hill, but soccer: one club holds the Cup, and everybody below can come and take it.' +
    '\n⚽ **The next club to sign up plays them for the first Cup, right away.**' + signUp_(C));
}
function signUp_(C) {
  const form = form_(C);
  return '\n📝 **Sign up (one club per owner):** <' + C.BOARD_LINK + '>' + (form ? ' or [the form](<' + form.getPublishedUrl() + '>)' : '');
}
// Benton, Jan 1: "No blind draw needed, just open sign ups, soon as there is two people on the pitch people can start playing."
// #1 and #2 play for the first Cup. Also runs every 5 minutes, so if one of them leaves before it's played, the next club steps in.
function start_(w) {
  const C = w.C, lad = ladder_(w), a = lad[0], b = lad[1];
  if (!b || holder_(w) || w.S.closed || (C.end && now_() >= C.end) || titleFight_(w) || inSeason_(w, 'Reigns').length || openFor_(w, a) || openFor_(w, b)) return;
  const first = !C.start;
  if (first) { C.start = now_(); w.S.start = C.start.toISOString(); }
  const c = newCharge_(w, 'Final', a, b, 1, hoursOn_(now_(), C.FINAL_HOURS));
  log_(w, 'system', 'Opening match', norm_(a.Club) + ' and ' + norm_(b.Club));
  post_(w, (first ? '⚽ **KEEP THE CUP IS ON!** The first two clubs are in, so they play for the first Cup now.' : '⚽ **A new match for the first Cup.**') +
    '\n> ' + line_(a) + '\n> ' + line_(b) + '\n' + tag_(a) + ' ' + tag_(b) + '\n' + how_(C, c, a, b) +
    (first ? '\n⚔️ Everybody else: sign up any time. You start at the bottom and can charge up to ' + C.CHARGE_REACH + ' spots above you right away. ' +
      Array.from({ length: C.CHARGE_REACH }, function (_, i) { return (i + 1) + ' up: ' + needTxt_(needFor_(C, i + 1)); }).join(', ') + '.' + signUp_(C) : ''), '', chargeArt_(w, c, a, b));
}

// Can this club charge anybody at all right now? Says why not by failing.
function mayCharge_(w, me) {
  mustBeOpen_(w);
  const rev = w.S.revenge, rest = w.S.rests[lc_(me.Email)];
  if (me === holder_(w)) fail_('You hold the Cup. You don\'t charge anybody: they come to you.');
  if (openFor_(w, me)) fail_('You already have a match to finish. One charge at a time.');
  if (rest && new Date(rest) > now_()) fail_('You are still recovering from your last title match. You can charge again ' + et_(rest) + '.');
  if (rev && lc_(rev.email) === lc_(me.Email)) fail_('You have a Revenge match waiting. Declare it, or wait for it to run out, before you charge anyone.');
}
// Who that pick means and what the charge needs, or why it isn't allowed
function plan_(w, me, pick) {
  const C = w.C, top = holder_(w), rev = w.S.revenge;
  let opp, type = 'Ladder', need = 1, gap = 0;
  if (pick === TOP_CHOICE || (top && pick.split('⚽ #')[1] === norm_(top.ClubNo))) {
    if (!top) fail_('Nobody holds the Cup yet. The opening match decides it.');
    if (rev) fail_('A Revenge match is pending. Title shots open again once it\'s settled.');
    if (titleFight_(w)) fail_('Someone is already playing for the Cup. Wait for that match to settle.');
    if (me.Rank > openTo_(w)) fail_('Title shots are open to ' + spots_(openTo_(w)) + ' right now, and you are #' + me.Rank + '.' + (nextOpen_(w) ? ' The next spot opens ' + et_(nextOpen_(w)) + '.' : ''));
    opp = top; type = 'Title';
  } else {
    // The club number decides who is meant, so a form opened before the ladder moved still finds the right club.
    opp = ladder_(w).find(function (p) { return norm_(p.ClubNo) === pick.split('⚽ #')[1]; });
    if (!opp) fail_('"' + pick + '" isn\'t on the ladder. Reload the form and pick again.');
    if (opp === me) fail_('You can\'t charge yourself.');
    if (rev && lc_(rev.email) === lc_(opp.Email)) fail_('They can\'t be charged while their Revenge match is pending.');
    gap = me.Rank - opp.Rank;
    if (gap < 1) fail_('You can only charge clubs above you. You are #' + me.Rank + ' and they are #' + opp.Rank + '.');
    if (gap > C.CHARGE_REACH) fail_('You can charge up to ' + C.CHARGE_REACH + ' spots above you. You are #' + me.Rank + ' and they are #' + opp.Rank + '.');
    need = needFor_(C, gap);
  }
  if (openFor_(w, opp)) fail_(shown_(opp) + ' is already in a match. Try again once it\'s settled.');
  const wait = recent_(w, me, opp);
  if (wait) fail_('You two played recently. You can meet again ' + et_(wait) + '.');

  return { opp: opp, type: type, need: need };
}
// Everybody this club can charge this minute, the Cup first
function targets_(w, me) {
  return [holder_(w)].concat(ladder_(w)).filter(Boolean).map(function (p) {
    try { return p === me ? null : plan_(w, me, no_(p)); } catch (e) { if (e instanceof CupError) return null; throw e; }
  }).filter(Boolean);
}
function charge_(w, email, f) {
  const C = w.C, me = me_(w, email);
  mayCharge_(w, me);
  const plan = plan_(w, me, norm_(f[Q.OPPONENT])), opp = plan.opp, type = plan.type, need = plan.need;
  const c = newCharge_(w, type, me, opp, need, hoursOn_(now_(), C.MATCH_HOURS));
  log_(w, email, 'Charge', c.ID + ' ' + type + ' #' + me.Rank + ' → #' + opp.Rank);
  post_(w, (type === 'Title' ? '🏆 **A CHARGE FOR THE CUP!**' : '⚔️ **New charge:** #' + me.Rank + ' goes for #' + opp.Rank) +
    '\n> ⚔️ ' + line_(me) + '\n> 🛡️ ' + line_(opp) + (type === 'Title' ? ' · the ' + esc_(C.title) : '') +
    '\n' + name_(me) + ' needs ' + (need > 1 ? 'to **win by ' + need + ' or more**' : '**any win**') + '. ' + (lc_(C.DRAW_RULE) === 'replay' ? 'A draw means play again.' : 'A draw keeps ' + esc_(shown_(opp)) + ' in place.') +
    '\n' + how_(C, c, me, opp) + '\n🎯 ' + tag_(opp) + ', you\'ve been charged.', '', chargeArt_(w, c, me, opp));
}
function spots_(to) { return to === 1 ? '#1 only' : '#1 to #' + to; }
function newCharge_(w, type, ch, df, need, deadline) {
  const c = { ID: 'K-' + ('000' + (w.Charges.rows.length + 1)).slice(-4), Season: w.C.SEASON, Type: type, Status: 'Open', Challenger: ch.Email, Defender: df.Email,
    Need: need, Created: now_(), Deadline: deadline, MatchNo: '', FirstReport: '', ChallengerSays: '', DefenderSays: '', Notes: '' };
  w.Charges.rows.push(c);
  return c;
}

// The challenger's report is enough: it settles after REPORT_WAIT_MINUTES unless the defender reports a different score first.
function report_(w, email, f) {
  const me = me_(w, email), c = openFor_(w, me);
  if (!c) fail_(auto_(w.C) ? 'You have no match to report. If you just played one, it may have settled by itself already.' : 'You have no match to report. Charge someone first: a match played before the charge doesn\'t count.');
  if (c.Status === 'Review') fail_('This match is with the commish.');
  const no = norm_(f[Q.MATCH_NO]).replace(/^#/, ''), my = norm_(f[Q.MY_GOALS]), their = norm_(f[Q.THEIR_GOALS]);
  if (!/^\d+$/.test(no)) fail_('The match number is the number at the end of the match\'s web address.');
  if (!/^\d{1,2}$/.test(my) || !/^\d{1,2}$/.test(their)) fail_('Goals must be whole numbers.');
  if (w.Results.rows.some(function (r) { return norm_(r.MatchNo) === no; }) || w.Charges.rows.some(function (x) { return x !== c && norm_(x.MatchNo) === no; })) fail_('Match ' + no + ' has already been used. Every charge needs its own match.');
  const ch = byEmail_(w, c.Challenger), df = byEmail_(w, c.Defender), isCh = ch === me, opp = isCh ? df : ch;
  if (c.MatchNo && norm_(c.MatchNo) !== no) {
    toReview_(w, c, 'different match numbers: ' + norm_(c.MatchNo) + ' and ' + no);
    return;
  }
  c.MatchNo = no; c.FirstReport = c.FirstReport || now_(); c.Status = 'Reported';
  const says = isCh ? my + '-' + their : their + '-' + my;   // always challenger first
  if (isCh) c.ChallengerSays = says; else c.DefenderSays = says;
  log_(w, email, 'Report', c.ID + ' match ' + no + ' ' + says);
  if (c.ChallengerSays && c.DefenderSays) {
    if (c.ChallengerSays === c.DefenderSays) settle_(w, c, says, 'both reported');
    else toReview_(w, c, 'the two scores don\'t match');
  } else if (isCh) post_(w, '📋 ' + name_(me) + ' reported the match against ' + name_(opp) + '. The result posts ' + ts_(settleAt_(w, c)) + '. ' + tag_(opp) + ', only report it if the score is wrong. (No score here, so no spoilers.)');
  else post_(w, '📋 ' + name_(me) + ' reported the match against ' + name_(opp) + '. ' + tag_(opp) + ', report it too and it settles right away. Otherwise it settles ' + ts_(settleAt_(w, c)) + '.');
}
// The public file of finished matches: {checked, matches: [[match, home, away, home goals, away goals, kind, started showing, shown until, button pressed], …]}.
// The last one may be missing; showing starts seconds after the button, now and then minutes, so the button time is used when it's there.
// It only holds matches whose showing is over. Any trouble reading it = null, and the form carries on alone.
function matchFile_(C) {
  if (!auto_(C)) return null;
  try {
    const r = UrlFetchApp.fetch(C.MATCH_FILE, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    const d = JSON.parse(r.getContentText()), checked = new Date(d.checked);
    if (!Array.isArray(d.matches) || isNaN(checked)) return null;
    const whole = function (v) { return typeof v === 'number' && v >= 0 && v % 1 === 0; };
    return { checked: checked, list: d.matches.filter(function (m) { return Array.isArray(m) && whole(m[3]) && whole(m[4]) && !isNaN(new Date(m[6])); }) };
  } catch (e) { return null; }
}
// The first match between the two clubs that started after the charge and before its deadline, or null
function found_(w, c, file) {
  const ch = byEmail_(w, c.Challenger), df = byEmail_(w, c.Defender), a = norm_(ch.ClubNo), b = norm_(df.ClubNo);
  const from = new Date(c.Created);
  const pressed = function (x) { const t = new Date(x[8] || ''); return isNaN(t) ? new Date(x[6]) : t; };
  const used = function (no) { return w.Results.rows.some(function (r) { return norm_(r.MatchNo) === no; }); };
  const m = file.list.filter(function (x) {
    const h = norm_(x[1]), v = norm_(x[2]), t = pressed(x);
    return ((h === a && v === b) || (h === b && v === a)) && t >= from && t <= new Date(c.Deadline) && !used(norm_(x[0]));
  }).sort(function (x, y) { return pressed(x) - pressed(y); })[0];
  return m ? { no: norm_(m[0]), score: norm_(m[1]) === a ? m[3] + '-' + m[4] : m[4] + '-' + m[3] } : null;
}
function toReview_(w, c, why) {
  c.Status = 'Review'; c.Notes = why;
  log_(w, 'system', 'Review', c.ID + ': ' + why);
  post_(w, '⚠️ ' + name_(byEmail_(w, c.Challenger)) + ' against ' + name_(byEmail_(w, c.Defender)) + ' needs the commish: ' + why + '.');
}
function settleAt_(w, c) {
  const t = hoursOn_(c.FirstReport, w.C.REPORT_WAIT_MINUTES / 60), dl = new Date(c.Deadline);
  return c.ChallengerSays || t > dl ? t : dl;   // only the defender reported: the challenger has until the deadline
}

function revenge_(w, email) {
  mustBeOpen_(w);
  const me = me_(w, email), r = w.S.revenge, top = holder_(w);
  if (!r || lc_(r.email) !== lc_(me.Email)) fail_('You don\'t have a Revenge match to declare. It takes ' + w.C.REVENGE_POINTS + ' points in one reign.');
  if (r.declared) fail_('You already declared it. Play the match and report it.');
  if (new Date(r.until) < now_()) fail_('The time to declare your Revenge match has run out.');
  if (!top) fail_('Nobody holds the Cup right now. Ask the commish.');
  if (openFor_(w, me) || openFor_(w, top)) fail_('One of you still has a match to finish.');
  r.declared = true;
  const c = newCharge_(w, 'Revenge', me, top, r.need, hoursOn_(now_(), w.C.MATCH_HOURS));
  log_(w, email, 'Revenge', c.ID);
  post_(w, '🔥 **REVENGE!** ' + line_(me) + ' wants the Cup back from ' + line_(top) + ' and must **win by ' + r.need + ' or more**.\n' + how_(w.C, c, me, top) + '\n🎯 ' + tag_(top) + ', you\'ve been called out.', '', chargeArt_(w, c, me, top));
}

// ───────────────────────────── Settling a match ─────────────────────────────

// score is always challenger-defender, like "2-1"
function settle_(w, c, score, source) {
  const C = w.C, s = score.split('-').map(Number), ch = byEmail_(w, c.Challenger), df = byEmail_(w, c.Defender);
  const by = s[0] - s[1], tie = by === 0, need = num_(c.Need) || 1, lad = ladder_(w), extra = [];
  const high = Math.max(s[0], s[1]) + '-' + Math.min(s[0], s[1]);
  let outcome, head, how, plus = {};
  const from = [Number(ch.Rank), Number(df.Rank)];
  const art = function (x) { return Object.assign({ k: 'result', type: c.Type, id: c.ID, title: C.title, s: s, need: need, how: how, from: from, ch: clubArt_(ch), df: clubArt_(df) }, x); };

  if (tie && (c.Type === 'Final' || lc_(C.DRAW_RULE) === 'replay')) {   // nobody holds the Cup yet, so an opening draw has no defender to keep it
    const t = c.Type === 'Final' ? C.FINAL_HOURS : C.MATCH_HOURS;
    record_(w, c, s, 'Draw: play again', source);
    ch.Draws = num_(ch.Draws) + 1; df.Draws = num_(df.Draws) + 1;
    c.Status = 'Open'; c.MatchNo = c.FirstReport = c.ChallengerSays = c.DefenderSays = ''; c.Deadline = hoursOn_(now_(), t);
    post_(w, '🤝 ' + name_(ch) + ' and ' + name_(df) + ' draw ' + score + '. Play it again!\n' + how_(C, c, ch, df), '', art({ how: 'replay' }));
    return;
  }

  if (c.Type === 'Final') {
    const win = by > 0 ? ch : df, lose = by > 0 ? df : ch;
    takeCup_(w, win, lad);
    how = 'first';
    outcome = shown_(win) + ' is the first ' + C.title;
    head = '🏆 **WE HAVE A ' + C.title.toUpperCase() + '!** ' + line_(win) + ' beats ' + line_(lose) + ' ' + high + ' and lifts the first Cup. The ladder is open: come and take it.';
  } else if (c.Type === 'Ladder') {
    const spot = Number(df.Rank), was = Number(ch.Rank);
    if (by >= need && was < spot) {   // another result already moved them past each other
      how = 'above';
      outcome = 'Won, already above: nobody moves';
      head = '📈 ' + name_(ch) + ' beats ' + name_(df) + ' ' + high + ', but had already moved above them. Nobody moves.';
    } else if (by >= need) {
      moveTo_(lad, ch, spot);
      how = 'climb';
      outcome = shown_(ch) + ' takes #' + spot;
      head = '📈 ' + name_(ch) + ' beats ' + name_(df) + ' ' + high + ' and climbs to **#' + spot + '**.';
    } else if (by > 0) {
      how = 'short';
      outcome = 'Won by ' + by + ', needed ' + need + ': nobody moves';
      head = '😤 ' + name_(ch) + ' beats ' + name_(df) + ' ' + high + ' but had to win by **' + need + '**. ' + name_(df) + ' keeps **#' + spot + '** and nobody moves.';
    } else if (tie) {
      how = 'draw';
      outcome = 'Draw: ' + shown_(df) + ' keeps #' + spot;
      head = '🤝 ' + name_(ch) + ' and ' + name_(df) + ' draw ' + score + '. ' + name_(df) + ' keeps **#' + spot + '** and nobody moves.';
    } else {
      how = 'keep';
      const drop = lc_(C.LOSS_DROP) === 'reach' ? Math.max(1, was - spot) : Math.max(0, num_(C.LOSS_DROP));
      moveTo_(lad, ch, Math.min(lad.length, was + drop));
      const fell = lad.indexOf(ch) + 1 - was;
      outcome = shown_(df) + ' keeps #' + spot + (fell > 0 ? ', ' + shown_(ch) + ' drops ' + fell : '');
      head = '🧱 ' + name_(df) + ' keeps **#' + spot + '**, beating ' + name_(ch) + ' ' + high + '.' + (fell > 0 ? ' ' + name_(ch) + ' drops ' + plural_(fell, 'spot') + ' to **#' + (was + fell) + '**.' : '');
    }
    renumber_(lad);
  } else {   // Title or Revenge
    const r = reign_(w), rev = c.Type === 'Revenge';
    if (!r) fail_('Nobody holds the Cup on the Reigns tab. Use "Give the Cup to…" on the 🏆 menu.');
    if (by >= need) {
      const pts = num_(r.Points), defs = num_(r.Defenses);
      r.End = now_(); r.EndedBy = shown_(ch);
      df.Rank = '';
      takeCup_(w, ch, lad);
      moveTo_(lad, df, rev ? 1 : C.OLD_HOLDER_SPOT);
      renumber_(lad);
      w.S.revenge = null;
      how = rev ? 'back' : 'takes'; plus = { defs: defs, pts: pts };
      outcome = shown_(ch) + (rev ? ' takes the Cup back' : ' takes the Cup');
      head = (rev ? '🔥 **REVENGE!** ' : '🏆 **THE CUP CHANGES HANDS!** ') + line_(ch) + ' beats ' + line_(df) + ' ' + high + (rev ? ' and takes the Cup back.' : ' and is the new **' + esc_(C.title) + '**.') +
        ' That ends a reign of ' + plural_(defs, 'defense') + ' and ' + plural_(pts, 'point') + '. ' + name_(df) + ' drops to **#' + df.Rank + '**.';
      if (!rev && pts >= C.REVENGE_POINTS) {
        w.S.revenge = { email: lc_(df.Email), need: by + 1, until: hoursOn_(now_(), C.REVENGE_HOURS).toISOString() };
        extra.push('🔥 ' + tag_(df) + ' earned a **Revenge match**: declare it by ' + ts_(w.S.revenge.until) + ' and win by ' + (by + 1) + ' or more to take the Cup back.');
      }
    } else {
      const n = num_(r.Defenses) + 1, pts = C.DEFENSE_POINTS * Math.pow(2, Math.min(n, C.DEFENSE_DOUBLE_UNTIL) - 1), before = num_(r.Points);
      r.Defenses = n; r.Points = before + pts;
      if (rev) w.S.revenge = null;
      how = 'holds'; plus = { defs: n, pts: pts };
      outcome = (tie ? 'Draw: ' : '') + shown_(df) + ' keeps the Cup (defense ' + n + ', +' + pts + ')';
      head = (tie ? '🤝 ' + name_(ch) + ' and ' + name_(df) + ' draw ' + score + '.' : by > 0 ? '😤 ' + name_(ch) + ' beats ' + name_(df) + ' ' + high + ' but had to win by **' + need + '**.' : '🛡️ ' + name_(df) + ' beats ' + name_(ch) + ' ' + high + '.') +
        ' ' + line_(df) + ' **keeps the Cup**. Defense ' + n + ', **+' + pts + ' points**.';
      if (before < C.REVENGE_POINTS && r.Points >= C.REVENGE_POINTS) extra.push('🔥 ' + name_(df) + ' has passed ' + C.REVENGE_POINTS + ' points this reign, which earns a Revenge match if they lose the Cup.');
      if (!tie) {   // like the Hill: a draw costs the challenger nothing
        const was = Number(ch.Rank);
        moveTo_(lad, ch, Math.max(C.TITLE_LOSS_SPOT, was + 1));
        renumber_(lad);
        const until = hoursOn_(now_(), C.TITLE_LOSS_REST_MINUTES / 60);
        w.S.rests[lc_(ch.Email)] = until.toISOString();
        if (Number(ch.Rank) !== was) extra.push('🩹 ' + name_(ch) + ' drops to **#' + ch.Rank + '** and can charge again ' + ts_(until) + '.');
        else extra.push('🩹 ' + name_(ch) + ' can charge again ' + ts_(until) + '.');
      }
    }
  }
  if (c.Type !== 'Ladder') { w.S.lastTitle = now_().toISOString(); w.S.openTo = 1; }
  if (tie) { ch.Draws = num_(ch.Draws) + 1; df.Draws = num_(df.Draws) + 1; }
  else { const win = by > 0 ? ch : df, lose = by > 0 ? df : ch; win.Wins = num_(win.Wins) + 1; lose.Losses = num_(lose.Losses) + 1; }
  record_(w, c, s, outcome, source);
  c.Status = 'Done';
  post_(w, [head].concat(extra).join('\n'), '', art(plus));
}

// ───────────────────────────── Pictures ─────────────────────────────
// A post only says what happened; the bot draws it and picks the GIF (discord-bot/art/cup.mjs), so a new look or a new GIF
// never needs a new version of this script. No picture, no problem: the words go out on their own.
// Same privacy as the website board: the name people see, the club and its number, never an email or a full name.

function clubArt_(p) { return { name: shown_(p), club: norm_(p.Club), no: norm_(p.ClubNo), rank: Number(p.Rank), w: num_(p.Wins), d: num_(p.Draws), l: num_(p.Losses) }; }
function chargeArt_(w, c, ch, df) {
  return { k: 'charge', type: c.Type, id: c.ID, title: w.C.title, need: num_(c.Need) || 1, replay: c.Type === 'Final' || lc_(w.C.DRAW_RULE) === 'replay' ? 1 : 0, ch: clubArt_(ch), df: clubArt_(df) };
}
// Once a day, like the Hill's ladder post. Nothing new since the last one = no post.
function ladderPost_(w) {
  const C = w.C, t = now_(), day = day_(t), top = holder_(w), lad = ladder_(w);
  if (!top || w.S.ladderDay === day || Number(Utilities.formatDate(t, ZONE, 'H')) < num_(C.LADDER_HOUR)) return;
  w.S.ladderDay = day;
  const r = reign_(w), sum = [top].concat(lad).map(function (p) { return [p.ClubNo, p.Wins, p.Draws, p.Losses].map(num_).join('.'); }).join(' ');
  const mark = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, sum));
  if (w.S.ladderMark === mark) return;
  w.S.ladderMark = mark;
  post_(w, '🪜 **The ladder today.** ' + name_(top) + ' holds the Cup' + (r && num_(r.Defenses) ? ' with ' + plural_(num_(r.Defenses), 'defense') : '') + '. Title shots are open to ' + spots_(Math.max(1, Math.min(openTo_(w), lad.length))) + '.', '', {
    k: 'ladder', title: C.title, top: clubArt_(top), defs: r ? num_(r.Defenses) : 0, pts: r ? num_(r.Points) : 0, to: openTo_(w), n: lad.length, rows: lad.slice(0, 15).map(clubArt_),
    words: lad.slice(0, 5).map(function (p) { return '**#' + p.Rank + '** ' + line_(p); }).join('\n') });
}
// What goes under the words in Discord: the GIF first, then the picture. Anything wrong here = no pictures, never no post.
function embeds_(p) {
  if (!p.Art || !props_().getProperty('BOT_SECRET')) return null;
  try {
    const r = bot_('/cup/art', { art: JSON.parse(p.Art) }), o = r.code === 200 ? JSON.parse(r.text) : {};
    const pics = (o.pics || []).filter(function (u) { return /^https:\/\//.test(u); }).slice(0, 4);
    return pics.length ? pics.map(function (u) { return { color: o.color, image: { url: u } }; }) : null;
  } catch (e) { return null; }
}

function record_(w, c, s, outcome, source) {
  w.Results.rows.push({ ID: c.ID, Season: w.C.SEASON, Date: now_(), Type: c.Type, MatchNo: c.MatchNo, Challenger: c.Challenger, Defender: c.Defender,
    ChallengerGoals: s[0], DefenderGoals: s[1], Outcome: outcome, Source: source });
  log_(w, 'system', 'Result', c.ID + ' ' + s.join('-') + ': ' + outcome + ' (' + source + ')');
}
function takeCup_(w, p, lad) {
  const i = lad.indexOf(p);
  if (i >= 0) lad.splice(i, 1);
  p.Rank = 0;
  renumber_(lad);
  w.Reigns.rows.push({ Season: w.C.SEASON, Email: p.Email, Start: now_(), End: '', Defenses: 0, Points: 0, EndedBy: '' });
  w.S.lastTitle = now_().toISOString(); w.S.openTo = 1;
}

// ───────────────────────────── Every 5 minutes ─────────────────────────────

function cupTick() { run_(tick_); }
function tick_(w) {
  const C = w.C, t = now_();
  const wait = w.Charges.rows.some(function (c) { return OPEN.indexOf(c.Status) >= 0; }), file = wait ? matchFile_(C) : null;
  // With the file, a match can start just before the deadline and still be showing: wait until a later read has come up empty
  const blind = function (c) { return auto_(C) && !(file && file.checked >= hoursOn_(c.Deadline, C.MATCH_SHOW_HOURS)); };
  const late = function (c) { return t >= (blind(c) ? hoursOn_(c.Deadline, C.MATCH_FILE_PATIENCE_HOURS) : new Date(c.Deadline)); };
  w.Charges.rows.forEach(function (c) {
    const f = file && OPEN.indexOf(c.Status) >= 0 ? found_(w, c, file) : null;
    if (f) {   // the match record beats whatever was typed on the form
      c.MatchNo = f.no;
      try { settle_(w, c, f.score, 'match record'); }
      catch (e) { if (!(e instanceof CupError)) throw e; if (c.Status !== 'Review') toReview_(w, c, e.message.replace(/\.$/, '')); }
    }
    else if (c.Status === 'Reported' && settleAt_(w, c) <= t) {
      try { settle_(w, c, c.ChallengerSays || c.DefenderSays, 'one report'); }
      catch (e) { if (!(e instanceof CupError)) throw e; toReview_(w, c, e.message.replace(/\.$/, '')); }   // one stuck match must not stop the rest
    }
    else if (c.Status === 'Open' && late(c)) {
      if (c.Type === 'Final') toReview_(w, c, 'no opening match was found or reported in time');   // somebody has to hold the Cup, so a person decides
      else if (blind(c)) toReview_(w, c, 'the list of finished matches has stopped updating, so nobody can tell if it was played');
      else void_(w, c, auto_(C) ? 'no match was found or reported in time' : 'no score was reported in time');
    }
  });
  if (w.S.revenge && !w.S.revenge.declared && new Date(w.S.revenge.until) <= t) endRevenge_(w, 'ran out');
  rank_(w);
  start_(w);
  if (!C.start) return;
  const over = C.end && t >= C.end;
  if (holder_(w) && !over && !w.S.revenge && !titleFight_(w)) {
    const to = Math.min(openTo_(w), ladder_(w).length);
    if (to > (w.S.openTo || 1)) {
      w.S.openTo = to;
      post_(w, '⏰ **Title shots are open to ' + spots_(to) + '.** Any win takes the Cup. ' + ladder_(w).slice(0, to).map(tag_).join(' '));
    }
  }
  payday_(w);
  if (!over) ladderPost_(w);
  // A few minutes after the end, so the last day's points are in before the awards are worked out
  if (C.end && t >= hoursOn_(C.end, 0.1) && !w.S.closed && !w.Charges.rows.some(function (c) { return OPEN.indexOf(c.Status) >= 0; })) close_(w);
}
function endRevenge_(w, why) {
  const p = byEmail_(w, w.S.revenge.email);
  w.S.revenge = null;
  log_(w, 'system', 'Revenge ' + why, p ? p.Email : '');
  post_(w, '⌛ ' + (p ? name_(p) + '\'s' : 'The') + ' Revenge match ' + why + '. Title shots are open again.');
}
function void_(w, c, why) {
  c.Status = 'Void'; c.Notes = why;
  log_(w, 'system', 'Void', c.ID + ': ' + why);
  post_(w, '🚫 ' + name_(byEmail_(w, c.Challenger)) + ' against ' + name_(byEmail_(w, c.Defender)) + ' is off: ' + why + '. Nobody moves.');
  if (c.Type === 'Revenge' && w.S.revenge) endRevenge_(w, 'is off');
}
function payday_(w) {
  const C = w.C, day = day_(new Date(now_().getTime() - 86400000));
  if (!w.S.payday) { w.S.payday = day; return; }   // first run: pay from today on
  if (w.S.payday >= day) return;
  w.S.payday = day;
  if (day < day_(C.start) || (C.end && day > day_(C.end))) return;
  const pay = norm_(C.DAILY_POINTS).split(/[\s,]+/).map(num_);
  active_(w).filter(ranked_).forEach(function (p) {
    const n = pay[Number(p.Rank)] || 0;
    if (n) w.Points.rows.push({ Season: C.SEASON, Day: day, Email: p.Email, Spot: Number(p.Rank), Points: n });
  });
}

// ───────────────────────────── Season points and awards ─────────────────────────────

function inSeason_(w, tab) { return w[tab].rows.filter(function (r) { return String(r.Season) === String(w.C.SEASON); }); }
function points_(w) {
  const tot = {};
  ['Reigns', 'Points'].forEach(function (n) { inSeason_(w, n).forEach(function (r) { const e = lc_(r.Email); tot[e] = (tot[e] || 0) + num_(r.Points); }); });
  return active_(w).map(function (p) { return { p: p, n: tot[lc_(p.Email)] || 0 }; }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
}
function awards_(w) {
  const out = [], end = w.C.end && now_() > w.C.end ? w.C.end : now_();
  const add = function (icon, name, p, value) { if (p && value) out.push({ icon: icon, name: name, p: p, value: value }); };
  const best = function (list, score) { let top = null, v = 0; list.forEach(function (x) { const s = score(x); if (s > v) { v = s; top = x; } }); return { x: top, v: v }; };
  const top = holder_(w), pts = points_(w)[0], reigns = inSeason_(w, 'Reigns');
  const hrs = function (r) { return Math.max(0, (new Date(r.End || end) - new Date(r.Start)) / 3600000); };
  add('🏆', w.C.title, top, 'Holding the Cup');
  if (pts) add('⭐', 'Most points', pts.p, plural_(pts.n, 'point'));
  let b = best(reigns, hrs);
  if (b.x) add('👑', 'Longest reign', byEmail_(w, b.x.Email), b.v >= 48 ? plural_(Math.floor(b.v / 24), 'day') : plural_(Math.max(1, Math.floor(b.v)), 'hour'));
  b = best(reigns, function (r) { return num_(r.Defenses); });
  if (b.x) add('🛡️', 'Most defenses in one reign', byEmail_(w, b.x.Email), plural_(b.v, 'defense'));
  b = best(active_(w), function (p) { return num_(p.Climb); });
  if (b.x) add('📈', 'Biggest climber', b.x, plural_(b.v, 'spot') + ' up');
  const res = inSeason_(w, 'Results');
  b = best(res, function (r) { return Math.abs(r.ChallengerGoals - r.DefenderGoals); });
  if (b.x) add('💥', 'Biggest win', byEmail_(w, b.x.ChallengerGoals > b.x.DefenderGoals ? b.x.Challenger : b.x.Defender), Math.max(b.x.ChallengerGoals, b.x.DefenderGoals) + '-' + Math.min(b.x.ChallengerGoals, b.x.DefenderGoals));
  const n = {};
  res.forEach(function (r) { if (r.Type !== 'Final' && !/play again/.test(r.Outcome)) n[lc_(r.Challenger)] = (n[lc_(r.Challenger)] || 0) + 1; });
  b = best(Object.keys(n), function (e) { return n[e]; });
  if (b.x) add('⚔️', 'Most charges played', byEmail_(w, b.x), plural_(b.v, 'charge'));
  return out;
}
function close_(w) {
  w.S.closed = true;
  if (w.S.revenge) w.S.revenge = null;
  const top = holder_(w);
  log_(w, 'system', 'Season closed', w.C.SEASON);
  post_(w, '🏁 **Season ' + w.C.SEASON + ' of Keep the Cup is over!**' + (top ? ' ' + line_(top) + ' **kept the Cup**.' : '') + '\n' +
    awards_(w).map(function (a) { return a.icon + ' **' + a.name + ':** ' + esc_(shown_(a.p)) + ' (' + a.value + ')'; }).join('\n'), '',
    { k: 'awards', season: w.C.SEASON, title: w.C.title, top: top ? clubArt_(top) : null, rows: awards_(w).map(function (a) { return { award: a.name, value: a.value, name: shown_(a.p), club: norm_(a.p.Club), no: norm_(a.p.ClubNo) }; }) });
  const r = reign_(w);
  if (r) { r.End = w.C.end; r.EndedBy = 'Season over'; }
}

// ───────────────────────────── Commish menu ─────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🏆 Keep the Cup')
    .addItem('1. Set up the tabs and form', 'setup')
    .addItem('2. Connect the website board', 'adminConnect')
    .addItem('3. Connect the Discord bot', 'adminBot')
    .addItem('4. Post the Discord buttons', 'adminPanel')
    .addSeparator()
    .addItem('Set the score of the selected charge', 'adminScore')
    .addItem('Call off the selected charge', 'adminVoid')
    .addItem('Take the selected club off the ladder', 'adminRemove')
    .addItem('Give the Cup to the selected club', 'adminGive')
    .addItem('Check everything now', 'adminCheck')
    .addItem('Try it with a real match', 'adminTry')
    .addItem('Clear the rehearsal', 'adminClear')
    .addToUi();
}
function ui_(fn) {
  const ui = SpreadsheetApp.getUi();
  try { const m = fn(ui); if (m) ui.alert(m); }
  catch (e) { ui.alert(e instanceof CupError ? e.message : 'Error: ' + e); }
}
function sure_(ui, text) { return ui.alert(text, ui.ButtonSet.YES_NO) === ui.Button.YES; }
function selected_(tab, key) {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getName() === tab ? sh.getActiveRange().getRow() : 0;
  if (row < 2) fail_('Click a row on the ' + tab + ' tab first.');
  return norm_(sh.getRange(row, TABS[tab].indexOf(key) + 1).getValue());
}
function chargeById_(w, id) {
  const c = w.Charges.rows.find(function (x) { return x.ID === id; });
  if (!c || OPEN.indexOf(c.Status) < 0) fail_('That charge is already settled.');
  return c;
}
function adminCheck() { ui_(function () { cupTick(); return 'Checked. See the Posts and Log tabs.'; }); }
function adminScore() {
  ui_(function (ui) {
    const id = selected_('Charges', 'ID'), r = ui.prompt('Score of ' + id, 'Challenger goals first, like 2-1', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    const s = norm_(r.getResponseText());
    if (!/^\d{1,2}-\d{1,2}$/.test(s)) fail_('Type the score like 2-1.');
    run_(function (w) { settle_(w, chargeById_(w, id), s, 'commish'); });
    return id + ' settled ' + s + '.';
  });
}
function adminVoid() {
  ui_(function (ui) {
    const id = selected_('Charges', 'ID');
    if (!sure_(ui, 'Call off ' + id + '? Nobody moves.')) return;
    run_(function (w) { void_(w, chargeById_(w, id), 'called off by the commish'); });
  });
}
function adminRemove() { ui_(function (ui) { const e = selected_('Players', 'Email'); if (sure_(ui, 'Take this club off the ladder? Their open match is called off and everyone below moves up.')) run_(function (w) { remove_(w, e); }); }); }
function adminGive() { ui_(function (ui) { const e = selected_('Players', 'Email'); if (sure_(ui, 'Give the Cup to this club?')) run_(function (w) { give_(w, e); }); }); }
// A rehearsal one person can do: a pretend ladder with two real club numbers and an open charge, settled by the next real match between them
function adminTry() {
  ui_(function (ui) {
    const r = ui.prompt('Try it with a real match', 'Two soccer club numbers, yours first, like 1234 5678. Any other club will do. This erases what is in the rehearsal now.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    return try_(r.getResponseText());
  });
}
function try_(text) {
  const nos = norm_(text).split(/\D+/).filter(Boolean);
  if (nos.length !== 2 || nos[0] === nos[1]) fail_('Type two different club numbers, like 1234 5678.');
  clear_();   // refuses once LIVE is TRUE
  return run_(function (w) {
    [['Holder', '1'], ['Defender', nos[1]], ['Challenger', nos[0]]].forEach(function (x, i) {
      w.Players.rows.push({ Email: 'test' + i + '@rehearsal.invalid', Discord: 'Test' + x[0], Owner: 'Test ' + x[0], Club: 'Test club ' + x[1], ClubNo: x[1], Returning: 'No', Status: 'Active', Rank: i, Joined: now_(), Wins: 0, Draws: 0, Losses: 0, Low: '', Climb: 0 });
    });
    const df = w.Players.rows[1], ch = w.Players.rows[2], c = newCharge_(w, 'Ladder', ch, df, 1, hoursOn_(now_(), w.C.MATCH_HOURS));
    post_(w, '🧪 Rehearsal: ' + line_(ch) + ' charges ' + line_(df) + '.\n' + how_(w.C, c, ch, df));
    return 'Ready. Within the hour, open this page in SmallBall Soccer and press Play an exhibition:\n' + w.C.PLAY_LINK + nos[1] + '\n\nAbout 25 minutes later the result should be on the Results tab.';
  });
}
function adminClear() { ui_(function (ui) { if (sure_(ui, 'Erase every sign-up, charge, result and post from the rehearsal?')) return clear_(); }); }
function clear_() {   // before opening: the test clubs go, and so does everything the ladder remembers about them
  const lock = LockService.getScriptLock();
  lock.waitLock(150000);
  try {
    if (config_().live) fail_('LIVE is TRUE, so this is the real ladder. Nothing was erased.');
    ['Players', 'Charges', 'Results', 'Reigns', 'Points', 'Posts'].forEach(function (n) {
      const sh = SpreadsheetApp.getActive().getSheetByName(n), last = sh.getLastRow();
      if (last > 1) sh.getRange(2, 1, last - 1, TABS[n].length).clearContent();
    });
    ['STATE', 'BOARD_HASH'].forEach(function (k) { props_().deleteProperty(k); });
    after_();
    return 'Cleared. The ladder is empty.';
  } finally { lock.releaseLock(); }
}
function remove_(w, email) {
  const p = me_(w, email), c = openFor_(w, p), had = holder_(w) === p;
  if (c) void_(w, c, name_(p) + ' left the ladder');
  if (w.S.revenge && lc_(w.S.revenge.email) === lc_(email)) endRevenge_(w, 'is off');
  if (had) { const r = reign_(w); if (r) { r.End = now_(); r.EndedBy = 'Left the ladder'; } }
  p.Status = 'Removed'; p.Rank = '';
  renumber_(ladder_(w));
  log_(w, 'commish', 'Removed', p.Club);
  post_(w, '👋 ' + line_(p) + ' leaves the ladder.' + (had ? ' The Cup is waiting for a new owner: the commish will hand it over.' : ''));
}
function give_(w, email) {
  rank_(w);
  const p = me_(w, email), old = holder_(w), f = titleFight_(w);
  if (old === p) fail_('They already hold the Cup.');
  if (f && f.Type === 'Final') { f.Status = 'Void'; f.Notes = 'the commish decided the Cup'; }
  if (openFor_(w, p) || titleFight_(w)) fail_('Settle or call off the open matches with this club and the top club first.');
  const lad = ladder_(w), r = reign_(w);
  if (r) { r.End = now_(); r.EndedBy = 'Commish'; }
  if (old) old.Rank = '';
  w.S.revenge = null;
  takeCup_(w, p, lad);
  if (old) { moveTo_(lad, old, 1); renumber_(lad); }
  log_(w, 'commish', 'Gave the Cup', p.Club);
  post_(w, '🏆 The commish hands the Cup to ' + line_(p) + '.');
}

// ───────────────────────────── Setup and the form ─────────────────────────────

function setup() {
  const ss = SpreadsheetApp.getActive();
  if (ss.getSheetByName('Challenges') || ss.getSheetByName('FarmPlayers')) fail_('This looks like the Hold the Hill sheet. Keep the Cup needs its own new Google Sheet.');
  ss.setSpreadsheetTimeZone(ZONE);
  Object.keys(TABS).forEach(function (n) {
    if (ss.getSheetByName(n)) return;
    const sh = ss.insertSheet(n);
    sh.appendRow(TABS[n]);
    sh.setFrozenRows(1);
  });
  columns_();
  const have = readTab_('Config').rows.map(function (r) { return r.Key; });
  Object.keys(DEFAULTS).forEach(function (k) { if (have.indexOf(k) < 0) ss.getSheetByName('Config').appendRow(cells_(TABS.Config, { Key: k, Value: DEFAULTS[k][0], Notes: DEFAULTS[k][1] })); });
  let form = form_(config_());
  if (!form) {
    form = buildForm_();
    const sh = ss.getSheetByName('Config');
    const at = sh.getDataRange().getValues().findIndex(function (r) { return r[0] === 'FORM_ID'; });
    sh.getRange(at + 1, 2).setValue(form.getId());
  }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['onCupForm', 'cupTick'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onCupForm').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('cupTick').timeBased().everyMinutes(5).create();
  props_().deleteProperty('CHOICES');
  after_();
  ui_(function () { return 'Keep the Cup is set up, in rehearsal mode. The form:\n' + form.getPublishedUrl() + '\n\nNothing goes to Discord or the website until LIVE says TRUE on the Config tab.'; });
}
// A newer version of this script can need a column the sheet doesn't have yet: it goes on the end
function columns_() {
  Object.keys(TABS).forEach(function (n) {
    const sh = SpreadsheetApp.getActive().getSheetByName(n);
    if (!sh) return;
    const have = sh.getDataRange().getValues()[0];
    TABS[n].filter(function (h) { return have.indexOf(h) < 0; }).forEach(function (h, i) { sh.getRange(1, have.length + 1 + i).setValue(h); });
  });
}
function form_(C) { try { return C.FORM_ID ? FormApp.openById(C.FORM_ID) : null; } catch (e) { return null; } }
const JOIN_HELP = 'One club per owner. You start at the bottom of the ladder and can charge right away. New club name, or switching clubs? Send it again and you keep your spot.';
function buildForm_() {
  const C = config_(), form = FormApp.create('Keep the Cup · sign-up and charge form'), SUBMIT = FormApp.PageNavigationType.SUBMIT;
  form.setDescription('The SmallBall Soccer ladder. Sign up your soccer club, charge the clubs above you, and report your scores here.');
  try { form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED); } catch (e) { form.setCollectEmail(true); }
  form.setConfirmationMessage('Got it. Watch the soccer ladder channel in Discord: if something was wrong, it says so there and in your email.');
  form.setShowLinkToRespondAgain(true);
  const act = form.addMultipleChoiceItem().setTitle(Q.ACTION).setRequired(true);
  const text = function (q, must, help) { const i = form.addTextItem().setTitle(q).setRequired(must); if (help) i.setHelpText(help); return i; };
  const whole = FormApp.createTextValidation().requireWholeNumber().setHelpText('A whole number').build();

  const pJoin = form.addPageBreakItem().setTitle(ACT.JOIN).setHelpText(JOIN_HELP);
  text(Q.DISCORD, true);
  text(Q.DISCORD_ID, false, 'Lets the ladder @tag you. In Discord: Settings, Advanced, turn on Developer Mode, then right-click your name and Copy User ID.');
  text(Q.OWNER, true);
  text(Q.CLUB, true);
  text(Q.CLUB_NO, true, 'Your SOCCER club, not your baseball club. Soccer numbers start over at ' + C.MIN_CLUB_NO + ', so the same number can be two different clubs.').setValidation(whole);

  // setGoToPage on a page break says where the page BEFORE it goes, so each one ends the page above it.
  const m = [1, 2, 3].map(function (g) { return g + (g === 1 ? ' spot' : ' spots') + ' up: ' + needTxt_(needFor_(C, g)); }).join('. ');
  const pCharge = form.addPageBreakItem().setTitle(ACT.CHARGE).setHelpText('Charge first, then play: open their club page in SmallBall Soccer and press Play an exhibition (a BigLeague match counts too, if you have the same stars). It starts right away. The first match between you after the charge is the one that counts. ' + m + '. A draw keeps the club above you in place. Lose, and you drop as many spots as you reached. #1 can always charge for the Cup, and more spots open up when nobody does.').setGoToPage(SUBMIT);
  form.addListItem().setTitle(Q.OPPONENT).setChoiceValues([TOP_CHOICE]).setRequired(true);

  const pReport = form.addPageBreakItem().setTitle(ACT.REPORT).setHelpText('Report once the match has been shown to the end. The match number is at the end of the match\'s web address. ' + (auto_(C) ? 'You usually don\'t need this: results post by themselves. Use it if yours hasn\'t shown up an hour after the match ended.' : 'The club that charged reports the score. If you were charged, only report when the score is wrong or they forgot.') + '').setGoToPage(SUBMIT);
  [Q.MATCH_NO, Q.MY_GOALS, Q.THEIR_GOALS].forEach(function (q) { text(q, true).setValidation(whole); });

  const pRev = form.addPageBreakItem().setTitle(ACT.REVENGE).setHelpText('Only for a club that lost the Cup after a reign of ' + C.REVENGE_POINTS + ' points or more. You must win by more goals than you lost by.').setGoToPage(SUBMIT);
  form.addCheckboxItem().setTitle(Q.CONFIRM).setChoiceValues(['Yes']).setRequired(true);

  act.setChoices([act.createChoice(ACT.JOIN, pJoin), act.createChoice(ACT.CHARGE, pCharge), act.createChoice(ACT.REPORT, pReport), act.createChoice(ACT.REVENGE, pRev)]);
  return form;
}
function refreshForm_() {
  const w = load_(), form = form_(w.C);
  if (!form) return;
  if (props_().getProperty('FORM_V') !== '0.5') {   // a form made before 0.5 talks about the draw and asks about old Football clubs
    form.getItems().forEach(function (i) {
      if (i.getTitle() === ACT.JOIN) i.asPageBreakItem().setHelpText(JOIN_HELP);
      if (i.getTitle() === Q.RETURNING) form.deleteItem(i);
    });
    props_().setProperty('FORM_V', '0.5');
  }
  const list = [TOP_CHOICE].concat(ladder_(w).map(label_)), key = JSON.stringify(list);
  if (props_().getProperty('CHOICES') === key) return;
  const item = form.getItems(FormApp.ItemType.LIST).find(function (i) { return i.getTitle() === Q.OPPONENT; });
  if (!item) return;
  item.asListItem().setChoiceValues(list);
  if (key.length < 8500) props_().setProperty('CHOICES', key);
}

// ───────────────────────────── Discord ─────────────────────────────

// Posts wait on the Posts tab until Discord takes them, in order. A post that fails 5 times is skipped, so it can't block the rest.
function sendPosts_() {
  const C = config_();
  if (!C.live) return;
  const t = readTab_('Posts');
  try {
    for (const p of t.rows) {
      if (p.Status !== 'Waiting') continue;
      const url = p.Where === 'help' && C.HELP_WEBHOOK_URL ? C.HELP_WEBHOOK_URL : C.DISCORD_WEBHOOK_URL;
      if (!url) { p.Status = 'No webhook'; continue; }
      if (!sendOne_(url, p)) { p.Tries = num_(p.Tries) + 1; if (p.Tries >= 5) p.Status = 'Failed'; break; }
      p.Status = 'Sent';
    }
  } finally { saveTab_(t); }
}
function sendOne_(url, p) {
  const embeds = embeds_(p);
  let words = '';
  if (!embeds && p.Art) try { words = JSON.parse(p.Art).words || ''; } catch (e) { }   // the few posts where the picture says it all
  let rest = String(p.Text) + (words ? '\n' + words : '') + (p.Where === 'help' ? '' : '\n📊 [The ladder](<' + config_().BOARD_LINK + '>)');
  while (rest) {
    let cut = rest.length > 1900 ? rest.lastIndexOf('\n', 1900) : rest.length;
    if (cut < 1) cut = 1900;
    const body = { username: 'Keep the Cup', content: rest.slice(0, cut), allowed_mentions: { parse: ['users'] } };
    if (embeds && cut >= rest.length) body.embeds = embeds;   // on the last part of a long post
    const r = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body) });
    // Discord sometimes turns Google's servers away: the bot carries the same post instead
    if (r.getResponseCode() >= 300 && !(props_().getProperty('BOT_SECRET') && bot_('/hook', { url: url, body: body }).code < 300)) return false;
    rest = rest.slice(cut).replace(/^\n/, '');
  }
  return true;
}

// ───────────────────────────── The Discord bot and the one-tap website ─────────────────────────────
// The bot (discord-bot/worker.js) has already checked who it is: Discord says which account pressed the button, and the website
// and the alerts app sign in with a code sent to their email. It proves it is the bot with the shared key.

function bot_(path, o) {
  try {
    const r = UrlFetchApp.fetch(config_().BOT_LINK.replace(/\/$/, '') + path, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify(Object.assign({ secret: props_().getProperty('BOT_SECRET') }, o)) });
    return { code: r.getResponseCode(), text: r.getContentText() };
  } catch (e) { return { code: 599, text: String(e) }; }
}
function doPost(e) {
  let out;
  try {
    const p = JSON.parse(e.postData.contents), key = props_().getProperty('BOT_SECRET');
    out = !key || p.secret !== key ? { ok: false, content: '❌ The bot isn\'t connected to the ladder.' } : fromBot_(p);
  } catch (err) {
    try { SpreadsheetApp.getActive().getSheetByName('Log').appendRow(cells_(TABS.Log, { Time: now_(), Who: 'bot', What: 'ERROR', Details: String(err && err.stack || err).slice(0, 500) })); } catch (e2) { }
    out = { ok: false, content: '❌ Something went wrong on our end. Try again in a minute.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function fromBot_(p) {
  const u = p.user || {}, did = p.via === 'web' ? '' : norm_(u.id).replace(/\D/g, ''), act = norm_(p.action);
  if (act === 'ping') return { ok: true, content: 'pong' };
  const known = function (w) { const own = did ? w.Players.rows.filter(function (x) { return norm_(x.DiscordID) === did; }) : [], q = own.find(function (x) { return x.Status === 'Active'; }) || own[0]; return q ? q.Email : did ? 'discord:' + did : lc_(p.email); };
  if (!did && !/^\S+@\S+\.\S+$/.test(lc_(p.email))) return { ok: false, content: '❌ Sign in again.' };
  const f = {};
  if (act === 'join') {
    f[Q.DISCORD] = norm_(did ? u.global_name || u.username : p.name); f[Q.DISCORD_ID] = did; f[Q.OWNER] = p.owner; f[Q.CLUB] = p.club; f[Q.CLUB_NO] = p.no;
    [Q.DISCORD, Q.OWNER, Q.CLUB].forEach(function (q) { f[q] = norm_(f[q]).slice(0, 60); });
  }
  if (act === 'charge') f[Q.OPPONENT] = '⚽ #' + norm_(p.no).replace(/\D/g, '');
  if (act === 'report') { f[Q.MATCH_NO] = p.match; f[Q.MY_GOALS] = p.my; f[Q.THEIR_GOALS] = p.their; }
  const fn = { join: join_, charge: charge_, report: report_, revenge: revenge_, link: link_, code: code_ }[act];
  try {
    if (!fn) { const w = load_(); return Object.assign({ ok: true }, act === 'charge_menu' ? menu_(w, known(w)) : card_(w, known(w), did), { data: state_(w, known(w)) }); }
    return run_(function (w) {
      const email = known(w), said = fn(w, email, act === 'link' || act === 'code' ? p : f, did);
      const text = said || (w.posts[0] ? w.posts[0].text.replace(/\n🎯 [^\n]*$/, '') : 'Done.');   // the 🎯 line is for the club that was charged
      const c = act === 'charge' || act === 'revenge' ? w.Charges.rows[w.Charges.rows.length - 1] : null, page = c ? w.C.PLAY_LINK + norm_(byEmail_(w, c.Defender).ClubNo) : '';
      return { ok: true, content: '✅ ' + text + (w.C.live ? '' : '\n-# 🧪 Rehearsal: this is only a practice run and gets cleared before the real start.'), play: page,
        components: page ? row_([{ type: 2, style: 5, label: '▶ Start the match', url: page }]) : [], data: state_(w, email) };
    });
  } catch (err) {
    if (!(err instanceof CupError)) throw err;
    return { ok: false, content: '❌ ' + err.message };
  }
}
// Discord and email are two ways to be the same person. Discord hands out a short code, and the website takes it from somebody signed in.
function code_(w, email, p, did) {
  if (!did) fail_('Get your code in Discord.');
  const L = w.S.links = w.S.links || {}, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  Object.keys(L).forEach(function (k) { if (L[k].id === did || new Date(L[k].until) < now_()) delete L[k]; });
  let c = ''; while (c.length < 8) c += abc[Math.floor(Math.random() * abc.length)];
  L[c] = { id: did, name: norm_(p.user.global_name || p.user.username).slice(0, 60), until: hoursOn_(now_(), 0.25).toISOString() };
  return 'Your link code is **' + c + '**. Sign in with your email on ' + w.C.BOARD_LINK + ', open **Link Discord**, and type it there in the next 15 minutes. Don\'t share it.';
}
function link_(w, email, p) {
  const L = w.S.links || {}, k = norm_(p.code).toUpperCase(), hit = L[k];
  if (!hit || new Date(hit.until) < now_()) fail_('That code isn\'t right, or it ran out. Press Link my email in Discord for a new one.');
  const mine = byEmail_(w, email), theirs = w.Players.rows.find(function (x) { return x.Status === 'Active' && norm_(x.DiscordID) === hit.id; });
  if (mine && theirs && mine !== theirs) fail_('Your email and your Discord each have their own club on the ladder. Ask the commish to take one off first.');
  if (!mine && !theirs) fail_('Sign up first, here or in Discord. Then link them.');
  delete L[k];
  if (theirs) { if (lc_(theirs.Email) !== lc_(email)) theirs.WebEmail = email; }
  else mine.DiscordID = hit.id;
  log_(w, (mine || theirs).Email, 'Linked', 'Discord and email');
  return 'Linked. Discord and your email are now the same club, ' + line_(mine || theirs) + '.';
}
// What the website and the alerts app show. Only this person sees it, and it never says what an unsettled match ended.
function state_(w, email) {
  const p = byEmail_(w, email), on = p && p.Status === 'Active', c = on ? openFor_(w, p) : null, r = w.S.revenge;
  const out = { live: w.C.live, me: on ? { name: shown_(p), club: norm_(p.Club), no: norm_(p.ClubNo), owner: norm_(p.Owner), rank: ranked_(p) ? Number(p.Rank) : null, linked: !!(p.DiscordID && (p.WebEmail || !/^discord:/.test(p.Email))) } : null,
    targets: [], why: '', open: null, revenge: null, auto: auto_(w.C) };
  if (!on) return out;
  try { mayCharge_(w, p); out.targets = targets_(w, p).map(function (t) { return { no: norm_(t.opp.ClubNo), name: shown_(t.opp), club: norm_(t.opp.Club), rank: Number(t.opp.Rank), need: t.need }; }); if (!out.targets.length) out.why = 'Nobody in your reach is free right now. Look again in a little while.'; }
  catch (e) { if (!(e instanceof CupError)) throw e; out.why = e.message; }
  if (c) {
    const mine = lc_(c.Challenger) === lc_(p.Email), o = byEmail_(w, mine ? c.Defender : c.Challenger);
    out.open = { type: c.Type, mine: mine, need: num_(c.Need), by: new Date(c.Deadline).toISOString(), status: c.Status, name: shown_(o), club: norm_(o.Club), no: norm_(o.ClubNo), play: w.C.PLAY_LINK + norm_(o.ClubNo) };
  }
  if (r && lc_(r.email) === lc_(p.Email) && !r.declared) out.revenge = { need: r.need, until: new Date(r.until).toISOString() };
  return out;
}
function row_(btns) { const out = []; for (let i = 0; i < btns.length && i < 25; i += 5) out.push({ type: 1, components: btns.slice(i, i + 5) }); return out; }
function btn_(id, label, emoji, style) { return { type: 2, style: style || 2, label: label, emoji: { name: emoji }, custom_id: id }; }
function menu_(w, email) {
  const s = state_(w, email);
  if (!s.me) return { content: 'You aren\'t on the ladder yet.', components: row_([btn_('kcup_join', 'Sign up', '📝', 3)]) };
  if (!s.targets.length) return { content: s.why, components: [] };
  return { content: '⚔️ **Who are you charging?** You are #' + s.me.rank + '. Tap one and the charge is on: you get ' + (w.C.MATCH_HOURS === 1 ? 'an hour' : plural_(w.C.MATCH_HOURS, 'hour')) + ' to start the match.',
    components: row_(s.targets.map(function (t) { return btn_('kcup_c:' + t.no, ((t.rank ? '#' + t.rank : 'The Cup') + ' · ' + t.name + ' · ' + t.club).slice(0, 55) + ' · ' + needTxt_(t.need), t.rank ? '⚔️' : '🏆', t.rank ? 1 : 3); })) };
}
function card_(w, email, did) {
  const s = state_(w, email), m = s.me, board = { type: 2, style: 5, label: 'The ladder', url: w.C.BOARD_LINK };
  if (!m) return { content: '🏆 **Keep the Cup**\nYou aren\'t on the ladder yet. Sign up with your soccer club, or if you signed up on the website or the form, link your email.', components: row_([btn_('kcup_join', 'Sign up', '📝', 3), btn_('kcup_link', 'Link my email', '🔗'), board]) };
  const p = byEmail_(w, email), L = ['🏆 **Keep the Cup**', line_(p) + ' · ' + num_(p.Wins) + ' W, ' + num_(p.Draws) + ' D, ' + num_(p.Losses) + ' L', m.rank === 0 ? '👑 You hold the Cup.' : '📍 You are **#' + m.rank + '**.'];
  if (s.open) L.push((s.open.mine ? '⚔️ You charged ' : '🛡️ You are up against ') + esc_(s.open.name) + ' · ' + esc_(s.open.club) + '. ' + (s.open.status === 'Open' ? 'Start it by ' + ts_(s.open.by) + '.' : s.open.status === 'Review' ? 'It is with the commish.' : 'The result is on its way.'));
  else if (s.targets.length) L.push('⚔️ You can charge ' + plural_(s.targets.length, 'club') + ' right now.');
  else if (m.rank) L.push('⏳ ' + esc_(s.why));
  const b = [];
  if (s.revenge) { L.push('🔥 You have a Revenge match: win by ' + s.revenge.need + ' or more. Declare it by ' + ts_(s.revenge.until) + '.'); b.push(btn_('kcup_rev', 'Declare Revenge', '🔥', 4)); }
  if (s.targets.length) b.push(btn_('kcup_charge', 'Charge', '⚔️', 1));
  if (s.open && (s.open.type === 'Final' || s.open.mine) && s.open.status === 'Open') b.push({ type: 2, style: 5, label: 'Their club page', url: s.open.play });
  if (s.open && s.open.status !== 'Review') b.push(btn_('kcup_report', 'Report a score', '📋'));
  if (!s.open) b.push(btn_('kcup_join', 'Change my club', '🔁'));
  if (!m.linked && did) b.push(btn_('kcup_link', 'Link my email', '🔗'));
  return { content: L.join('\n'), components: row_(b.concat([board])) };
}
function adminBot() {
  ui_(function (ui) {
    const ask = function (t, m) { const r = ui.prompt(t, m, ui.ButtonSet.OK_CANCEL); return r.getSelectedButton() === ui.Button.OK ? norm_(r.getResponseText()) : ''; };
    const url = ask('Connect the Discord bot (1 of 2)', 'First: Deploy → New deployment → Web app, "Execute as: Me", "Who has access: Anyone". Then paste the web app address here. It ends in /exec.');
    if (!url) return;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) fail_('That isn\'t the web app address. It starts with https://script.google.com/macros/s/ and ends in /exec.');
    const key = ask('Connect the Discord bot (2 of 2)', 'Paste the shared key. Find it in the tournament sheet: 🏆 Tournament → 🤖 Discord bot keys. It is kept in the script\'s private settings.') || props_().getProperty('BOT_SECRET');
    if (!key) return;
    columns_();
    props_().setProperty('BOT_SECRET', key);
    const r = bot_('/cup/setup', { do: 'link', url: url });
    if (r.code === 200) return 'Connected. The bot reached this sheet.\n\nNext: "Post the Discord buttons" on this menu.';
    return r.code === 403 ? 'The shared key isn\'t right. Copy it again from the tournament sheet.' : 'Not connected: ' + r.text.slice(0, 300);
  });
}
function adminPanel() {
  ui_(function (ui) {
    const C = config_();
    if (!props_().getProperty('BOT_SECRET')) fail_('Connect the Discord bot first.');
    if (!C.DISCORD_WEBHOOK_URL) fail_('Put the soccer channel\'s webhook in DISCORD_WEBHOOK_URL on the Config tab first.');
    if (!sure_(ui, 'Post the Keep the Cup buttons in the soccer ladder channel now?' + (C.live ? '' : '\n\nLIVE is still off, so anything people press is only practice and gets cleared.'))) return;
    const r = bot_('/cup/setup', { do: 'panel', hook: C.DISCORD_WEBHOOK_URL, body: panel_(C) });
    return r.code === 200 ? 'Posted. Pin it so people can find it.' : 'Not posted: ' + r.text.slice(0, 300);
  });
}
function panel_(C) {
  return { embeds: [{ title: '🏆 Keep the Cup', color: 0xf2b705, description: 'The SmallBall Soccer ladder. One club holds the Cup, and everybody below can come and take it.\n\n📝 **Sign up** with your soccer club\n⚔️ **Charge** a club above you, then start the match\n🏆 **My club** shows your spot, your match and Revenge\n\nResults post by themselves. Only you see the bot\'s replies.' }],
    components: row_([btn_('kcup_join', 'Sign up', '📝', 3), btn_('kcup_charge', 'Charge', '⚔️', 1), btn_('kcup', 'My club', '🏆'), btn_('kcup_how', 'How it works', '❓'), { type: 2, style: 5, label: 'The ladder', url: C.BOARD_LINK }]) };
}

// ───────────────────────────── The website board ─────────────────────────────

// Public, so it holds no emails, no owner names and no Discord IDs, and never the score of a match that hasn't been settled.
function board_(w) {
  const C = w.C, t = now_();
  const who = function (p) { return p ? { name: shown_(p), club: norm_(p.Club), no: norm_(p.ClubNo) } : { name: 'Unknown', club: '', no: '' }; };
  const row = function (p) { return Object.assign(who(p), { w: num_(p.Wins), d: num_(p.Draws), l: num_(p.Losses) }); };
  const iso = function (d) { return d ? new Date(d).toISOString() : null; };
  const top = holder_(w), r = reign_(w), form = C.live ? form_(C) : null, on = active_(w);
  return {
    v: 1, updated: t.toISOString(), season: C.SEASON, opens: iso(C.start), closes: iso(C.end), title: C.title,
    phase: w.S.closed ? 'closed' : !C.start ? 'signup' : 'open',
    form: form ? form.getPublishedUrl() : '',
    rules: { reach: C.CHARGE_REACH, margins: Array.from({ length: C.CHARGE_REACH }, function (_, i) { return needFor_(C, i + 1); }), draw: lc_(C.DRAW_RULE), titleMax: C.TITLE_OPEN_MAX, wait: C.REMATCH_WAIT_HOURS, hours: C.MATCH_HOURS, auto: auto_(C) },
    holder: top ? Object.assign(row(top), { since: r ? iso(r.Start) : null, defenses: r ? num_(r.Defenses) : 0, points: r ? num_(r.Points) : 0 }) : null,
    play: C.PLAY_LINK, openTo: top && !w.S.closed ? openTo_(w) : 0, nextOpen: top && !w.S.closed ? iso(nextOpen_(w)) : null,
    signups: C.start ? [] : on.map(who),
    ladder: ladder_(w).map(function (p) { return Object.assign({ rank: Number(p.Rank) }, row(p)); }),
    charges: w.Charges.rows.filter(function (c) { return OPEN.indexOf(c.Status) >= 0; }).map(function (c) { return { type: c.Type, status: c.Status, need: num_(c.Need), by: iso(c.Deadline), ch: who(byEmail_(w, c.Challenger)), df: who(byEmail_(w, c.Defender)) }; }),
    results: inSeason_(w, 'Results').slice(-30).reverse().map(function (x) { return { at: iso(x.Date), type: x.Type, ch: who(byEmail_(w, x.Challenger)), df: who(byEmail_(w, x.Defender)), s: [num_(x.ChallengerGoals), num_(x.DefenderGoals)], text: norm_(x.Outcome) }; }),
    reigns: inSeason_(w, 'Reigns').slice().reverse().map(function (x) { return Object.assign(who(byEmail_(w, x.Email)), { start: iso(x.Start), end: iso(x.End), defenses: num_(x.Defenses), points: num_(x.Points) }); }),
    points: points_(w).slice(0, 10).map(function (x) { return Object.assign(who(x.p), { n: x.n }); }),
    awards: w.S.closed ? awards_(w).map(function (a) { return Object.assign(who(a.p), { icon: a.icon, award: a.name, value: a.value }); }) : [],
  };
}
function boardPath_(C) {
  const p = norm_(C.GITHUB_PATH);
  if (!/^docs\/cup\/[\w-]+\.json$/.test(p)) fail_('GITHUB_PATH must be a .json file inside docs/cup/. The Hill\'s board is not ours to touch.');
  return p;
}
function saveBoard_() {
  const w = load_(), C = w.C, pr = props_(), tok = pr.getProperty('GITHUB_TOKEN');
  if (!C.live || !tok) return false;
  const path = boardPath_(C), snap = board_(w);
  const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(Object.assign({}, snap, { updated: 0 })) + path, Utilities.Charset.UTF_8));
  if (pr.getProperty('BOARD_HASH') === hash) return true;
  const api = 'https://api.github.com/repos/' + C.GITHUB_REPO + '/contents/' + path, headers = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' };
  for (let i = 0; i < 2; i++) {   // someone else's commit can land between the read and the save: read again once
    const g = UrlFetchApp.fetch(api, { headers: headers, muteHttpExceptions: true }), code = g.getResponseCode();
    if (code !== 200 && code !== 404) throw new Error('GitHub read answered ' + code);
    const body = { message: 'Keep the Cup board update', content: Utilities.base64Encode(JSON.stringify(snap), Utilities.Charset.UTF_8) };
    if (code === 200) body.sha = JSON.parse(g.getContentText()).sha;
    const r = UrlFetchApp.fetch(api, { method: 'put', headers: headers, contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true }).getResponseCode();
    if (r === 200 || r === 201) { pr.setProperty('BOARD_HASH', hash); return true; }
    if (r !== 409 && r !== 422) throw new Error('GitHub save answered ' + r);
  }
  return false;
}
function adminConnect() {
  ui_(function (ui) {
    const r = ui.prompt('Connect the website board', 'Paste the GitHub key. It is kept in the script\'s private settings, never in the sheet.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK || !norm_(r.getResponseText())) return;
    props_().setProperty('GITHUB_TOKEN', norm_(r.getResponseText()));
    props_().deleteProperty('BOARD_HASH');
    return config_().live ? (saveBoard_() ? 'Connected. The board is saved.' : 'Saved the key, but the board didn\'t save. See the Log tab.') : 'Key saved. The board starts saving when LIVE says TRUE.';
  });
}

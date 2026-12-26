// 📧 Lockout League emails and SB Alerts' "phone only" (Tournament Central 4.49, 4.56). Runs the real script with a pretend sheet:
// nothing is sent. Run from the repo root: node tools/league-phone-only-test.mjs
import fs from "node:fs"; import vm from "node:vm";
const ctx = vm.createContext({ console, Date, JSON, Math, Utilities: { formatDate: () => "" } });
vm.runInContext(fs.readFileSync("tournament-script/SmallBallTournament.gs", "utf8"), ctx);
const run = (code) => vm.runInContext(code, ctx);
let fails = 0; const ok = (c, what) => { console.log((c ? "✅ " : "❌ ") + what); if (!c) fails++; };
run(`var CFBR, OTHER, UNV, web, AL_LINK, ALR = [], SENT = [], BROKEN = false, REP = { City: 'Atlanta', ClubID: '11', Email: 'Fan@example.com', EmailOK: 'yes', NotifyEmail: 'yes' };
  alTab_ = () => { if (BROKEN) throw new Error('no tab'); return { rows: ALR }; };
  lgCity_ = () => ({ id: 'atl', team: 'Atlanta Braves', city: 'Atlanta' }); lgSend_ = () => {}; log_ = () => {};
  lgKey_ = () => 'k'; lgRepsX_ = () => ({ rows: [REP] }); lgFinalsOn_ = () => true; lgTrial_ = () => false; lgPerDay_ = () => 3; chBox_ = () => ''; chSubs_ = () => ({});
  lgSendMail_ = (to, subj) => { SENT.push(subj); return true; };`);
// how many of each kind of league email go out for this SB Alerts row (null = not signed up) and league switch
const sent = (noMail, league = "yes", broken = false) => run(`(() => {
  LG_AL_ROWS_ = null; BROKEN = ${broken}; REP.NotifyEmail = '${league}'; SENT = [];
  ALR = ${noMail === null ? "[]" : `[{ Email: 'fan@example.com', Clubs: '11', On: 'yes', Push: 'mdcft', NoMail: '${noMail}' }]`};
  const O = lgMailOwners_([REP]);
  lgGameMail_({ Home: 'Atlanta', Away: 'Boston', Start: String(Date.now() - 36e5), Days: '[{}]' }, [REP], [{ gid: '1', t: Date.now(), by: '11', vs: '22', br: 5, vr: 2, side: 'h', ok: 1 }]);
  const game = SENT.length; SENT = [];
  lgFAPost_([{ r: REP, c: { team: 'Atlanta Braves' } }], 0, true);
  return [O.length, O.length && O[0].daily ? 1 : 0, game, SENT.length, lgOwnerNoteList_().length, lgNote2List_().length, lgRepView_(REP).sbaOff ? 1 : 0].join('');
})()`);
const ALL = run("AL_WAYS_");
ok(sent(null) === "1111110", "not in SB Alerts: every league email goes: " + sent(null));
ok(sent("") === "1111110", "SB Alerts with emails on: every league email goes");
ok(sent(ALL.slice(1)) === "1111110", "one kind of email still on: league emails go");
ok(sent(ALL) === "0000001", "phone only: no league email, and the league page is told: " + sent(ALL));
ok(sent([...ALL].reverse().join("")) === "0000001", "the order of the letters doesn't matter");
ok(sent("", "no") === "0000000", "league emails off in the league itself: none");
ok(sent("", "series") === "1001110", "series emails only: no daily or game emails: " + sent("", "series"));
ok(sent(ALL, "yes", true) === "1111110", "Email Alerts tab can't be read: the league's own switch decides");
ok(sent(ALL + "x") === "1111110", "saved from the new page, every other email off: the league's own switch decides");
ok(sent(ALL + "x", "no") === "0000000", "same, league off: none");
// 📧 SB Alerts as the one place (4.56): the page's league and CFB rows, through the real alWeb_
run(`CFBR = { ClubID: '12', Email: 'fan@example.com', EmailOK: 'yes', NotifyEmail: 'yes' }; OTHER = { ClubID: '13', Email: 'else@example.com', EmailOK: 'yes', NotifyEmail: 'yes' }; UNV = { ClubID: '14', Email: 'fan@example.com', EmailOK: '', NotifyEmail: 'yes' };
  BROKEN = false; writeRow_ = () => {}; CacheService = { getScriptCache: () => ({ get: () => null, put() {} }) };
  lgRepsX_ = () => ({ rows: [REP, OTHER, UNV] }); cfbSquads_ = () => ({ rows: [CFBR] });
  web = (p) => alWeb_(Object.assign({ email: 'fan@example.com', k: 'k' }, p));`);
const start = (noMail, on = "yes") => run(`REP.NotifyEmail = CFBR.NotifyEmail = 'yes'; ALR = [{ Email: 'fan@example.com', Clubs: '11', On: '${on}', Push: 'm', NoMail: '${noMail}' }];`);
const save = (prefs, emailOn = true) => run(`(() => { const v = web({ do: 'prefs', emailOn: ${emailOn}, prefs: ${JSON.stringify(JSON.stringify(prefs))} }); return v.ok ? [v.lgMail, v.cfbMail, v.noMail].join('|') : v.error; })()`);
start("-"); ok(save({ _ex: "-", _own: 1 }) === "yes|yes|", "both rows show on");
ok(save({ _ex: "-", _own: 1, _lg: "series" }) === "series|yes|", "league: series emails only"); ok(save({ _ex: "-", _own: 1, _lg: "no", _cfb: "no" }) === "no|no|", "league and CFB off from SB Alerts");
ok(run("REP.NotifyEmail + CFBR.NotifyEmail + OTHER.NotifyEmail + UNV.NotifyEmail") === "nonoyesyes", "only this address's verified rows change");
ok(save({ _ex: ALL, _own: 1, _lg: "yes" }) === "yes|no|" + ALL, "league emails only, all else off");
start(ALL); ok(save({ _ex: ALL.slice(1), _own: 1, _tp: 60 }).startsWith("no|no|"), "phone only from before: the league stays off when something else is saved");
start("-"); ok(save({ _ex: ALL }) === "no|no|" + ALL, "a page from before the update: all off still means all off");
start("-"); ok(run("(() => { const v = web({ do: 'unsub' }); return v.lgMail + v.cfbMail; })()") === "nono", "Unsubscribe from all emails covers both");
start("-"); ok(save({ _ex: "-", _own: 1 }, false).startsWith("no|no|") && run("REP.NotifyEmail") === "yes", "pause everything pauses both and keeps the picks");
run("AL_LINK = (e) => mailPrefs_(LG_MAIL_, e)"); run("LG_AL_ROWS_ = null"); ok(/alerts\/.*go=mail/.test(run("AL_LINK('fan@example.com')")), "league email footer opens SB Alerts for someone who has it"); ok(/league\/join/.test(run("AL_LINK('else@example.com')")), "and the league page for someone who doesn't");
run("SENT = []; lgSendCode_('fan@example.com', '123456', 'x')"); ok(run("SENT.length") === 1, "sign-in codes always go");
console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

// 🧹 Start over and 🔓 Reopen sign-ups (Tournament Central 4.60), run against the real script with stand-ins for Google.
//   node tools/tournament-guards-test.mjs
import fs from 'fs';
import vm from 'vm';
const src = fs.readFileSync(new URL('../tournament-script/SmallBallTournament.gs', import.meta.url), 'utf8');
let bad = 0; const ok = (n, c) => { console.log((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
const NOW = Date.UTC(2026, 11, 26, 2, 18, 20);
function world({ T, start, games = [], down = false, answer = 'YES', minutes = '15', status = 'In', lateGame = null }) {
  const W = { said: [], posts: [], form: null, snaps: 0, cfg: { TOURNEY_NAME: 'Test Cup', START: start, FORM_ID: 'f', FORMAT: 'single', ALLOWED_KINDS: 'big' }, T, rows: [{ ClubID: '1', Club: 'A', Status: 'In' }, { ClubID: '2', Club: 'B', Status: status }], games, asked: 0 };
  const P = {}, B = { YES: 'YES', OK: 'OK' };
  const ui = { ButtonSet: {}, Button: B, alert: (t, m) => { W.said.push(m === undefined ? t : t + '\n' + m); if (m !== undefined) W.asked++; return answer; },
    prompt: () => { W.asked++; if (lateGame) W.games = [lateGame]; return { getSelectedButton: () => 'OK', getResponseText: () => minutes }; } };
  const c = vm.createContext({ console, SpreadsheetApp: { getUi: () => ui }, W,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => P[k] ?? null, setProperty: (k, v) => { P[k] = v; }, deleteProperty: (k) => { delete P[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) }, FormApp: { openById: () => ({ setAcceptingResponses: (x) => { W.form = x; } }) },
    Utilities: { formatDate: (d) => new Date(d).toISOString().slice(0, 16).replace('T', ' ') } });
  vm.runInContext(src, c);
  vm.runInContext(`Date.now=()=>${NOW};
    cfg_=()=>Object.assign({},W.cfg,{SIGNUP_CLOSE:new Date(when_(W.cfg.START)-300000)});when_=(v)=>v instanceof Date?v.getTime():Date.parse(String(v).replace(' ','T')+':00Z');tz_=()=>'UTC';
    setCfg_=(k,v)=>{W.cfg[k]=v};stateGet_=()=>W.T?JSON.parse(JSON.stringify(W.T)):null;stateSet_=(t)=>{W.T=t};entrants_=()=>({rows:W.rows});writeRow_=()=>{};clearRows_=()=>{};
    log_=()=>{};snapshot_=()=>{W.snaps++};post_=(t)=>W.posts.push(t);linksLine_=()=>'';clubGames_=()=>{if(${down})throw new Error('down');return W.games};`, c);
  W.run = (fn) => { vm.runInContext(fn + '()', c); return W; };
  return W;
}
const m = (o) => Object.assign({ id: 'R1M1', label: 'Final', bracket: 'W', a: { club: 1 }, b: { club: 2 }, openAt: NOW - 60000 }, o);
const live = (o) => ({ fmt: 'single', final: 'R1M1', seeds: [], matches: [m(o)] });
const past = '2026-12-26 02:20', game = (o) => Object.assign({ game_id: 9, kind: 'big', away_team_id: 2, home_team_id: 1, finished_at: new Date(NOW - 30000).toISOString() }, o);
let w;
w = world({ T: Object.assign(live({ winner: 1 }), { done: 5 }), start: past }).run('adminResetBracket');
ok('Start over: a finished tournament is untouched, nothing asked', w.T && w.T.done === 5 && !w.asked && !w.snaps && /finished/.test(w.said[0]));
w = world({ T: live({ winner: 1 }), start: past }).run('adminResetBracket');
ok('Start over: names it, counts results, warns about the redraw, then clears', w.T === null && /Test Cup/.test(w.said[0]) && /1 result\b/.test(w.said[0]) && /drawn again within a minute/.test(w.said[0]) && w.form === true);
w = world({ T: live(), start: past, answer: 'NO' }).run('adminResetBracket');
ok('Start over: No changes nothing', w.T && !w.snaps && w.form === null);
w = world({ T: null, start: past }).run('adminResetBracket');
ok('Start over: no bracket yet, nothing to do', !w.asked && /no bracket/.test(w.said[0]));
w = world({ T: Object.assign(live(), { done: 5 }), start: past }).run('adminReopenSignups');
ok('Reopen: a finished tournament is untouched', w.T.done === 5 && !w.asked && !w.posts.length && w.cfg.START === past);
w = world({ T: live({ pend: { gid: '9' } }), start: past }).run('adminReopenSignups');
ok('Reopen: refused once a game is found', w.T && !w.asked && !w.posts.length);
w = world({ T: live(), start: past, games: [game()] }).run('adminReopenSignups');
ok('Reopen: refused for a game the clock has not found yet', w.T && !w.asked && /game 9/.test(w.said[0]));
w = world({ T: live(), start: past, lateGame: game() }).run('adminReopenSignups');
ok('Reopen: refused when a game starts while the box is open', w.T && !w.posts.length && w.cfg.START === past);
w = world({ T: live(), start: past, down: true }).run('adminReopenSignups');
ok('Reopen: refused when SmallBall does not answer', w.T && /didn't answer/.test(w.said[0]));
w = world({ T: live(), start: past, minutes: 'soon' }).run('adminReopenSignups');
ok('Reopen: a bad number changes nothing', w.T && w.cfg.START === past && !w.posts.length);
w = world({ T: live(), start: past, status: 'Alternate', games: [game({ kind: 'exhibition' }), game({ finished_at: new Date(NOW - 9e6).toISOString() })] }).run('adminReopenSignups');
ok('Reopen: clears, 15 min then 5 more to the start, form open, one Discord note', w.T === null && w.cfg.START === '2026-12-26 02:39' && w.form === true && w.posts.length === 1 && /Don't start your games/.test(w.posts[0]));
ok('Reopen: everyone stays in, the Scramble alternate too', w.rows.every((r) => r.Status === 'In'));
w = world({ T: null, start: '2026-12-26 02:30' }).run('adminReopenSignups');
ok('Reopen: before the draw it just keeps sign-ups open longer', w.cfg.START === '2026-12-26 02:39' && w.posts.length === 1 && !/ignore the match posts/.test(w.posts[0]));
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);

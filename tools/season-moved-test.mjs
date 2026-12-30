// 🗓 SmallBall moved the season change: open Slow Pitch sign-ups follow it (Tournament Central 4.72 seasFollow_), against the real script
// with stand-ins for Google.   node tools/season-moved-test.mjs
import fs from 'fs';
import vm from 'vm';
const src = fs.readFileSync(new URL('../tournament-script/SmallBallTournament.gs', import.meta.url), 'utf8');
let bad = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' -> ' + JSON.stringify(x))); if (!c) bad++; };
function run({ now, close, season, T = null, cfg = {} }) {
  const W = { cfg: { REPEAT_SEASON: 'yes', PACE: 'slowpitch', SIGNUP_CLOSE: Date.parse(close), START: Date.parse(close) + 300000, ...cfg }, T, ns: season ? Date.parse(season) : null, log: [] };
  const et = (d, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'longOffset' }).formatToParts(new Date(d)).map((x) => [x.type, x.value]));
    return f === 'yyyy-MM-dd' ? `${p.year}-${p.month}-${p.day}` : f === 'HH:mm' ? `${p.hour}:${p.minute}` : f === 'yyyy-MM-dd HH:mm' ? `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}${p.timeZoneName.replace('GMT', '')}` : p.timeZoneName.replace('GMT', '') || 'Z'; };
  const c = vm.createContext({ console, W, Utilities: { formatDate: (d, z, f) => et(d, f) } });
  vm.runInContext(src, c);
  vm.runInContext(`Date.now=()=>${Date.parse(now)};cfg_=()=>W.cfg;when_=(v)=>typeof v==='number'?v:Date.parse(v);tz_=()=>'America/New_York';setCfg_=(k,v)=>{W.cfg[k]=v};stateGet_=()=>W.T;log_=(a,b,d)=>W.log.push(d);seasonNow_=()=>W.ns?{closes:W.ns}:null;`, c);
  const moved = vm.runInContext('seasFollow_()', c), again = moved && vm.runInContext('seasFollow_()', c);
  return { moved, again, close: new Date(W.cfg.SIGNUP_CLOSE).toISOString(), start: new Date(W.cfg.START).toISOString() };
}
const WAS = '2027-01-02T14:00:00Z', SUN = '2027-01-04T02:00:00Z', NOW = '2026-12-30T21:00:00Z';
let r = run({ now: NOW, close: WAS, season: SUN });
ok('Saturday 9 AM ET moves to Monday 9 AM ET, first round 5 minutes later, once', r.moved && r.again === false && r.close === '2027-01-04T14:00:00.000Z' && r.start === '2027-01-04T14:05:00.000Z', r);
const same = (n, o) => { const x = run(o); ok(n, !x.moved && x.close === new Date(o.close).toISOString(), x); };
same('season not moved: nothing changes', { now: NOW, close: WAS, season: '2027-01-02T02:23:52Z' });
same('new season already started: its close, 2 weeks off, moves nothing', { now: '2027-01-04T03:00:00Z', close: '2027-01-04T14:00:00Z', season: '2027-01-18T02:00:00Z' });
same('season unreadable', { now: NOW, close: WAS, season: null });
same('a close set by hand to another hour stays', { now: NOW, close: '2027-01-02T23:00:00Z', season: SUN });
same('bracket already drawn', { now: NOW, close: WAS, season: SUN, T: { done: 0 } });
same('sign-ups already closed', { now: '2027-01-02T15:00:00Z', close: WAS, season: SUN });
same('not a once-a-season tournament', { now: NOW, close: WAS, season: SUN, cfg: { REPEAT_SEASON: 'no' } });
console.log(bad ? bad + ' failed' : 'All good'); process.exit(bad ? 1 : 0);

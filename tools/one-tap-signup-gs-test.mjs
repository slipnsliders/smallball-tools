// 🏆 The Google side of one-tap sign-ups: Tournament Central spWeb_ (v4.51) and the Hill's hillWebFarm_ (v4.72), with pretend sheets.
// Nothing is sent. Run from the repo root: node tools/one-tap-signup-gs-test.mjs
import fs from "node:fs"; import vm from "node:vm";
let fails = 0; const ok = (c, what, x) => { console.log((c ? "✅ " : "❌ ") + what + (c ? "" : " " + JSON.stringify(x))); if (!c) fails++; };
const load = (f) => { const c = vm.createContext({ console, Date, JSON, Math, Utilities: {}, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) } }); vm.runInContext(fs.readFileSync(f, "utf8").replace(/^const (\w+_) =/gm, "var $1 ="), c); return (s) => vm.runInContext(s, c); };
const tc = load("tournament-script/SmallBallTournament.gs");
tc(`var REG = [], ENT = { a: [], b: [] }, NOWS = '', OWN = { 1: 'o1', 2: 'o1', 3: 'o2', 20: 'o1' };
  slots_ = () => ['a', 'b']; withSlot_ = (s, f) => { const p = NOWS; NOWS = s; try { return f(); } finally { NOWS = p; } };
  cfg_ = () => ({ TOURNEY_NAME: NOWS === 'a' ? 'Minor' : 'Major', MIN_STARS: NOWS === 'a' ? 0 : 0, MAX_STARS: 10, SLUG: NOWS, PACE: 'slowpitch' }); when_ = () => Date.now() + 1e6; stateGet_ = () => null; slugOf_ = () => NOWS;
  props_ = () => ({ getProperty: () => '[]' }); entrants_ = () => ({ rows: ENT[NOWS] }); starsTxt_ = () => ''; starFits_ = () => true; isSlowC_ = () => true; botChannel_ = () => ''; boardUrl_ = () => '';
  sbClub_ = (id) => ({ name: 'Club' + id, lvl: 4 }); sbStarLevel_ = () => 4; ownerOf_ = (id) => OWN[id] || ''; knownPerson_ = (e) => e === 'me@x.com' ? { Discord: 'Slip' } : {}; autoOn_ = () => ({}); autoTab_ = () => ({ rows: [] }); lgKey_ = () => 'k'; log_ = () => {}; post_ = () => {}; snapshot_ = () => {}; writeRow_ = () => {}; esc_ = dn_ = clubTxt_ = String;
  register_ = (s) => { REG.push(Object.assign({ slot: NOWS }, s)); ENT[NOWS].push({ _row: ENT[NOWS].length + 2, ClubID: s.clubId, Club: s.club, Email: s.email, Status: 'In' }); };`);
const go = (act, club, t, email = "me@x.com", clubs = "1") => tc(`(() => { try { return spWeb_('${email}', { Clubs: '${clubs}' }, '${act}', '${club}', '', '${t}'); } catch (e) { return { ok: false, error: String(e.message || e) }; } })()`);
let r = go("spin", "2", "b"); ok(r.ok && r.did && r.did.id === "2" && r.did.t === "b" && r.did.out === true, "a club not on the list, same SmallBall owner: signed up", r);
ok(tc("REG[0].slot") === "b" && tc("REG[0].discord") === "Slip" && tc("REG[0].club") === "Club2", "in the right tournament, under the Discord name we know", tc("REG"));
r = go("spin", "3", "b"); ok(!r.ok && /isn't on your list/.test(r.error), "somebody else's club: refused", r);
r = go("spin", "2", "b"); ok(!r.ok && /already signed up/.test(r.error), "twice: already signed up", r);
go("spin", "2", "a"); r = go("spout", "2", "b"); ok(r.ok && tc("ENT.b[0].Status") === "Withdrawn" && tc("ENT.a[0].Status") === "In", "Undo takes it out of that tournament only", tc("ENT"));
r = go("spout", "2", ""); ok(r.ok && tc("ENT.a[0].Status") === "Withdrawn", "withdraw without a tournament named still works (smallball.club/signup)", r);
r = go("spin", "1", "", "new@y.com"); ok(r.ok && tc("REG[REG.length-1].discord") === "new", "an email we don't know keeps the old fallback name", tc("REG"));
const hh = load("hold-the-hill/HoldTheHill.gs");
hh(`var SUB = null, ROWS = [{ Email: 'me@x.com', Status: 'Active', Discord: 'Slip', DiscordID: '123456789012345678', OwnerID: 'SlipO', ClubID: '9' }]; ownerRows_ = () => ({ rows: ROWS }); farmReady_ = () => true; handleSubmission_ = (s) => { SUB = s; BOT_.posts.push('🆕 joins the Farm'); };`);
const h = hh(`hillBotRun_({ via: 'alerts', action: 'farmjoin', email: 'me@x.com', club: '55', name: 'Dogs' })`);
ok(/^✅/.test(h) && hh("SUB.f[Q.LADDER]") === "🌱 Farm" && hh("SUB.f[Q.CLUB_ID]") === "55" && hh("SUB.f[Q.DISCORD]") === "Slip" && hh("SUB.f[Q.OWNER]") === "SlipO" && hh("SUB.action") === hh("ACTIONS.REGISTER"), "Farm: registered as the owner the Hill knows, on the Farm ladder", hh("SUB"));
let e = ""; try { hh(`hillBotRun_({ via: 'alerts', action: 'farmjoin', email: 'who@x.com', club: '55' })`); } catch (x) { e = x.message; } ok(/📧/.test(e), "Farm: an email that isn't on the Hill is sent to the Master Form", e);
console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

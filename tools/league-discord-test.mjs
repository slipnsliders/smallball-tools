// ⚾ The Lockout League's Discord posts (Tournament Central 4.50): the real script runs a pretend season on a pretend clock, with a
// pretend Discord that keeps and edits messages; every picture it asks for is then drawn by the real bot. Nothing touches the network.
// Run: node tools/league-discord-test.mjs [folder to save the pictures in]
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), save = process.argv[2], read = (f) => fs.readFileSync(path.join(root, f)), MIN = 60000, DAY = 864e5;
const TC = read("tournament-script/SmallBallTournament.gs").toString(), DID = (n) => String(100000000000000000n + BigInt(n)), J = (x) => JSON.parse(JSON.stringify(x)), OPEN = Date.parse("2026-12-17T05:00:00Z");
const CITIES = ["Boston", "The Bronx", "Baltimore", "Toronto", "Seattle", "Sacramento", "Miami", "Denver", "Atlanta", "Cincinnati", "Anaheim", "Twin Cities"];

function world(n, mode = {}) {
  const w = { now: OPEN - 11 * 36e5, msgs: [], pics: [], logs: [], games: [], props: { BOT_SECRET: "s", LEAGUE_CHANNEL: "222222222222222222", LG_PROMO_V: "2", LG_MIDNIGHT_V: "1" }, reps: [], ser: [], mode, cache: {}, cfg: {} };
  class FD extends Date { constructor(...a) { a.length ? super(...a) : super(w.now); } static now() { return w.now; } }
  const resp = (c, b) => ({ getResponseCode: () => c, getContentText: () => JSON.stringify(b) });
  const G = vm.createContext({ console, Date: FD, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in w.props ? w.props[k] : null), setProperty: (k, v) => { w.props[k] = String(v); }, deleteProperty: (k) => { delete w.props[k]; } }) },
    Utilities: { formatDate: (d, z, f) => new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "short" }).format(d), base64Encode: (b) => Buffer.from(b).toString("base64"), computeDigest: (a, s) => [...crypto.createHash("md5").update(s).digest()], DigestAlgorithm: {}, Charset: {} },
    CacheService: { getScriptCache: () => ({ get: (k) => w.cache[k] || null, put: (k, v) => { w.cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() { } }) },
    UrlFetchApp: { fetch: (u, o) => {
      const b = JSON.parse(o.payload); assert.equal(b.secret, "s");
      if (/\/art$/.test(u)) { if (mode.bot === false) return resp(500, "down"); w.pics.push(...b.pics); return resp(200, { ok: true, pics: b.pics.map((_, i) => ({ url: "https://b.test/" + (w.pics.length - b.pics.length + i) + ".png" })) }); }
      assert.match(u, /\/send$/); assert.equal(b.channel_id, w.props.LEAGUE_CHANNEL); assert.ok(b.body.content.length < 2000); (b.body.embeds || []).forEach((e) => assert.ok((e.description || "").length < 4000));
      if (b.message_id) { const m = w.msgs.find((x) => x.id === b.message_id); if (!m || m.deleted) return resp(404, {}); m.edits.push(b.body); m.now = b.body; return resp(200, { id: m.id }); }
      const id = DID(9000 + w.msgs.length); w.msgs.push({ id, first: b.body, now: b.body, edits: [] }); return resp(200, { id });
    } } });
  vm.runInContext(TC, G); w.G = G;
  Object.assign(G, { cfg_: () => w.cfg, log_: (a, b, c) => w.logs.push(b + " " + (c || "")), publishLeague_: () => { }, lgMailTick_: () => { }, lgNote2Tick_: () => { }, lgGameMail_: () => { }, lgLateMail_: () => { }, lgStarsNow_: () => ({}), sbCookie_: () => "", fanName_: (u, f) => f, lgNoMail_: () => true,
    lgReps_: () => ({ rows: w.reps }), lgRepsX_: () => ({ rows: w.reps }), lgSeries_: () => ({ rows: w.ser, sh: { getRange: () => ({ setNumberFormat() { } }) } }), writeRow_: () => { }, appendRow_: (t, r) => { t.rows.push({ ...r }); },
    clubGames_: (id) => w.games.filter((g) => g.away_team_id === Number(id) || g.home_team_id === Number(id)) });
  w.rep = (city, id, more) => w.reps.push({ DiscordID: DID(id), Discord: "Owner" + id, City: city, ClubID: String(id), Club: "Club " + id, Stars: 6, OwnerID: "o" + id, Owner: "Owner" + id, Captain: "yes", Joined: new Date(w.now).toISOString(), ...more });
  CITIES.slice(0, n).forEach((c, i) => w.rep(c, 100 + i)); 
  w.tick = () => { delete w.props.LG_NEXT; G.lgTick_(); }; w.at = (t) => { w.now = t; w.tick(); };
  let gid = 700; w.game = (away, home, ra, rb) => { const g = { game_id: ++gid, away_team_id: Number(away), home_team_id: Number(home), away_runs: ra == null ? null : ra, home_runs: rb == null ? null : rb, kind: "big", finished_at: new Date(w.now).toISOString() }; w.games.push(g); return g; };
  w.club = (city) => w.reps.find((r) => r.City === city).ClubID; w.text = () => JSON.stringify(w.msgs.map((m) => m.now)); w.clean = () => assert.ok(!w.logs.some((l) => /fail|error/i.test(l)), w.logs.join("\n"));
  return w;
}
const all = [];

// ── a whole series: open, a game on the air, days won, a day with no games, final
{ const w = world(12); w.rep("Boston", 150, { DiscordID: "", Discord: "", Owner: "Ann Smith" }); w.rep("Boston", 151, { NotifyDiscord: "no" }); w.tick(); assert.equal(w.ser.length, 6); assert.equal(w.msgs.length, 0, "the draw posts nothing");
  w.at(OPEN + MIN); assert.equal(w.msgs.length, 1, "one post for the whole window"); const m = w.msgs[0]; assert.match(m.first.embeds[0].title, /Series 1 is open/); assert.equal(m.first.content.split(" ").length, 12, "everyone in it is tagged once, not those who said no"); assert.deepEqual(J(w.pics.map((p) => p.rows.length)), [3, 3]); assert.equal(m.first.embeds.length, 2);
  assert.ok(!JSON.stringify(w.pics).includes("Smith"), "first names only"); assert.ok(JSON.stringify(w.pics).includes("Ann 150")); assert.deepEqual(J(w.pics[0].heads), ["THU", "FRI", "SAT", "SUN"]); assert.equal(w.pics[0].chip, "GAME 1 OF 4");
  w.now += 5 * MIN; w.tick(); assert.equal(m.edits.length, 0, "nothing new, nothing sent");
  const s = w.ser[0], a = w.club(s.Away), h = w.club(s.Home), row = () => w.pics.filter((p) => p.k === "league").flatMap((p) => p.rows).filter((r) => r.a.r.includes(a) && r.h.r.includes(h)).at(-1);
  const g = w.game(a, h); w.now += MIN; w.tick(); assert.equal(m.edits.length, 1); assert.equal(m.now.content, ""); assert.deepEqual(J(row().d[0]), { k: "live", s: "", v: "" }, "no score while it airs"); all.push(...w.pics.slice(-2));
  g.away_runs = 5; g.home_runs = 2; w.now += 20 * MIN; w.tick(); assert.deepEqual(J(row().d[0]), { k: "now", s: "a", v: "1-0" }); assert.equal(row().a.w, 0, "a day counts once it's over");
  w.game(h, a, 9, 1); w.now += MIN; w.tick(); assert.equal(row().d[0].v, "1-1");
  w.ser.slice(1).forEach((x, i) => { w.game(w.club(x.Away), w.club(x.Home), i % 2 ? 3 : 7, 5); }); w.now += MIN; w.tick();
  w.at(OPEN + DAY + MIN); assert.equal(w.pics.at(-2).chip, "GAME 2 OF 4"); assert.equal(row().d[0].k, "win"); assert.equal(row().d[0].s, "h", "tied at 1-1: more runs takes it"); assert.equal(row().h.w, 1); assert.equal(w.msgs.length, 1);
  w.ser.forEach((x, i) => { w.game(w.club(x.Away), w.club(x.Home), i % 3 ? 3 : 7, 5); }); w.at(OPEN + DAY + 40 * MIN); w.game(h, a); w.now += MIN; w.tick(); all.push(...w.pics.slice(-2));
  w.at(OPEN + 2 * DAY + MIN); w.at(OPEN + 3 * DAY + MIN); assert.equal(row().d[2].k, "rain"); w.ser.forEach((x) => { w.game(w.club(x.Home), w.club(x.Away), 8, 0); }); w.now += MIN; w.tick();
  // the next window opens at midnight; the old one closes half an hour later
  w.now = OPEN + 4 * DAY - 5 * 36e5; w.tick(); assert.equal(w.ser.length, 12); w.at(OPEN + 4 * DAY + MIN); assert.equal(w.msgs.length, 2); assert.match(w.msgs[1].first.embeds[0].title, /Series 2 is open/); assert.deepEqual(J(w.pics.at(-1).heads), ["MON", "TUE", "WED"]);
  w.at(OPEN + 4 * DAY + 31 * MIN); assert.equal(w.msgs.length, 3, "one final post, not one per series"); assert.match(w.msgs[2].first.embeds[0].title, /Series 1 is in the books/); assert.equal(w.msgs[2].first.content, ""); assert.match(m.now.embeds[0].title, /Series 1 is final/); assert.ok(w.pics.some((p) => p.chip === "FINAL" && p.tone === "DONE"));
  all.push(...w.pics.filter((p) => p.tone === "DONE").slice(-2)); const n = m.edits.length; w.now += 10 * MIN; w.tick(); w.now += 10 * MIN; w.tick(); assert.equal(w.msgs.length, 3); assert.equal(m.edits.length, n); w.clean();
  // somebody deletes the scoreboard: it stays deleted
  w.msgs[1].deleted = 1; const x = w.ser[6]; w.game(w.club(x.Away), w.club(x.Home), 4, 1); w.now += MIN; w.tick(); w.game(w.club(x.Home), w.club(x.Away), 4, 1); w.now += MIN; w.tick(); assert.equal(w.msgs.length, 3); w.clean(); }

// ── a sweep is called out; a series that was already open when 4.50 arrived gets its scoreboard, with nobody tagged
{ const w = world(2); w.tick(); w.ser.forEach((s) => { s.Status = "open"; s.Posted = "yes"; }); w.at(OPEN + 60 * MIN); assert.equal(w.msgs.length, 1); assert.equal(w.msgs[0].first.content, ""); assert.deepEqual(J(w.msgs[0].first.allowed_mentions.parse), []);
  const s = w.ser[0]; for (let d = 0; d < 4; d++) { w.now = OPEN + d * DAY + 2 * 36e5; w.game(w.club(s.Away), w.club(s.Home), 6, 1); w.tick(); } w.at(OPEN + 4 * DAY + 31 * MIN); assert.match(w.text(), /Sweep/); w.clean(); }

// ── newcomers mid-series, and the waiting list
{ const w = world(3); w.tick(); w.at(OPEN + MIN); w.now = OPEN + DAY + 60 * MIN; const inIt = w.ser[0].Home; w.rep(inIt, 200, { Captain: "" }); w.rep("Phoenix", 201); w.rep("Waiting list", 202, { Captain: "", Stars: 9 }); w.tick();
  const t = w.msgs.map((m) => m.first.embeds && m.first.embeds[0].title); assert.ok(t.some((x) => /Newcomers are in/.test(x)), t.join()); assert.ok(t.some((x) => /Off the waiting list/.test(x)), t.join()); const nw = w.msgs.find((m) => /Newcomers/.test(m.first.embeds[0].title)); assert.ok(nw.first.content.includes(DID(200))); assert.ok(nw.first.content.includes(DID(201)));
  const np = w.pics.find((p) => /NEWCOMERS/.test(p.title) && p.rows[0].a).rows[0]; assert.deepEqual(J(np.d.map((d) => d.k)), ["", "now", "", ""], "a new pair has no pill for the days before it joined");
  all.push(...w.pics.filter((p) => /NEWCOMERS|WAITING/.test(p.title))); assert.ok(w.pics.at(-1).rows.length >= 2, "the new pair is on the scoreboard"); w.clean(); }

// ── the bot is down, or pictures are switched off: the words go out as before, once
for (const [mode, cfg] of [[{ bot: false }, {}], [{}, { TEAM_CARDS: "false" }]]) { const w = world(4, mode); w.cfg = cfg; w.tick(); w.at(OPEN + MIN); w.now += 6 * MIN; w.tick(); assert.equal(w.msgs.length, 1); assert.match(w.msgs[0].first.content, /^# ⚾ Series 1 is open/); assert.match(w.msgs[0].first.content, /<@\d+>/); w.at(OPEN + 4 * DAY + 31 * MIN); assert.equal(w.msgs.filter((m) => /^🏁/.test(m.first.content)).length, 2); }
// ── no league channel: nothing is drawn or sent
{ const w = world(4); delete w.props.LEAGUE_CHANNEL; w.tick(); w.at(OPEN + MIN); assert.equal(w.msgs.length + w.pics.length, 0); }

// ── the real bot draws them, with names that try to break the picture
const { default: W } = await import("../discord-bot/worker.js"), ab = (f) => { const b = read("discord-bot/art/" + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, pics = new Map(), kv = new Map();
const env = { SHARED_SECRET: "s", LOGOS: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } }, CLIPVIDS: { head: async (k) => pics.get(k) || null, get: async () => null, put: async (k, v) => { pics.set(k, v); } }, ART_FILES: { wasm: ab("resvg.wasm"), slab: ab("AlfaSlabOne-Regular.ttf"), cond: ab("BarlowCondensed-ExtraBold.ttf") } };
const bad = { k: "league", title: "<b>&", rows: [{ a: { t: ["<X>", '"/><script>', "red", "#12"], n: "A very long <team> name that goes on", r: "Someone 1 · ".repeat(20), w: 4 }, h: {}, d: [{ k: "win", s: "h", v: "10.5-11.5" }, { k: "live", s: "a", v: "2-1" }, null, {}] }, {}], heads: ["MON", "TUE", "WED", "THU"] };
let n = 0; for (const p of [...new Map([...all, bad].map((p) => [JSON.stringify(p), p])).values()]) { const r = await (await W.fetch(new Request("https://b.test/art", { method: "POST", body: JSON.stringify({ secret: "s", pics: [p] }) }), env, { waitUntil() { } })).json(); assert.equal(r.ok, true, r.error); if (save) fs.writeFileSync(path.join(save, String(n).padStart(2, "0") + ".png"), [...pics.values()].at(-1)); n++; }
console.log("League Discord test: all good (" + n + " pictures)");

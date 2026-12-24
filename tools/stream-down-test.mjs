// 🚨 Stream-down alerts: the real relay (sbsn-live/worker.js, every-2-minutes check) talking to the real bot (discord-bot/worker.js),
// with a pretend Twitch, pretend phones and a clock we can move. Nothing is really sent. Run from the repo root: node tools/stream-down-test.mjs
import fs from "fs"; import os from "os"; import path from "path"; import crypto from "crypto"; import { pathToFileURL } from "url";
let clock = Date.parse("2027-01-10T03:00:00Z"); Date.now = () => clock;
const { default: BOT } = await import("../discord-bot/worker.js");
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "down-")), "relay.mjs");
fs.writeFileSync(f, fs.readFileSync("sbsn-live/worker.js", "utf8").replace("import { DurableObject } from 'cloudflare:workers';", "class DurableObject { constructor(c, e) { this.ctx = c; this.env = e; } }"));
const { SbsnLive } = await import(pathToFileURL(f).href);
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const T = { live: false, broken: false, air: false, push: 201, bot: true }, KVS = {}, sent = [], disc = [], mails = [];
globalThis.fetch = async (u, o) => { u = String(u);
  if (u.includes("gql.twitch.tv")) { if (T.broken) return new Response("", { status: 500 }); return Response.json({ data: { user: { followers: { totalCount: 39 }, stream: T.live ? { id: "1", type: "live", viewersCount: 2, title: "SBSN", createdAt: new Date(clock).toISOString() } : null } } }); }
  if (u.includes("push.apple.com")) { sent.push(u); return new Response("", { status: T.push }); }
  if (u.includes("discord.com")) { disc.push(JSON.parse(o.body).embeds[0].title); return Response.json({ id: "1" }); }
  throw new Error("unexpected fetch " + u); };
const KV = { get: async (k) => KVS[k] ?? null, put: async (k, v) => { KVS[k] = v; } };
const benv = { CLANS: KV, SHARED_SECRET: "s", BOT_TOKEN: "t", LOGO_CHANNEL: "1", EMAIL: { send: async (m) => { mails.push(m); return { messageId: "x" }; } } }, cx = { waitUntil() {} };
const OBJ = {}, env = { BOT: { fetch: (u, i) => T.bot ? BOT.fetch(new Request(u, i), benv, cx) : Promise.resolve(new Response("", { status: 500 })) }, LIVE: { idFromName: (n) => n, get: (n) => ({ fetch: (u, i) => obj(n).fetch(new Request(u, i)) }) } };
const obj = (n) => OBJ[n] || (OBJ[n] = (() => { const M = new Map(), S = { get: async (k) => structuredClone(M.get(k)), put: async (k, v) => { M.set(k, structuredClone(v)); }, delete: async (k) => M.delete(k), list: async ({ prefix = "" } = {}) => new Map([...M].filter(([k]) => k.startsWith(prefix))) }; return new SbsnLive({ storage: S, waitUntil() {} }, env); })());
const tick = async (n = 1) => { for (let i = 0; i < n; i++) { clock += 120000; if (T.air) await obj("sbsn").fetch(new Request("https://relay/state", { method: "POST", body: '{"live":true}' })); await obj("room").fetch(new Request("https://relay/vtick")); } };
const E1 = "fan@example.com", log = () => JSON.parse(KVS["pu:" + E1]).log.map((x) => x.t), fresh = () => { sent.length = disc.length = mails.length = 0; const r = JSON.parse(KVS["pu:" + E1]); r.log = []; KVS["pu:" + E1] = JSON.stringify(r); };
const W = async (b, host = "bot.test") => (await BOT.fetch(new Request("https://" + host + "/sbsn/watch", { method: "POST", body: JSON.stringify(b) }), benv, cx)).json();
const e = crypto.createECDH("prime256v1"); e.generateKeys(); const rec = { subs: [{ ep: "https://web.push.apple.com/me", p: e.getPublicKey().toString("base64url"), a: crypto.randomBytes(16).toString("base64url") }], log: [] };

// the switch
ok((await W({ do: "get" })).ok === false && (await W({ key: "no", do: "on", email: E1 })).ok === false, "the switch needs the admin key");
let r = await W({ key: "s", do: "on", email: E1 }); ok(!r.ok && /No phone/.test(r.error), "an email with no phone signed up is refused, with what to do");
KVS["pu:" + E1] = JSON.stringify(rec); r = await W({ key: "s", do: "on", email: " Fan@Example.com " }); ok(r.ok && r.email === E1 && r.sent === 1 && sent.length === 1, "turning it on sends a test right away");
r = await W({ key: "s", do: "test" }); ok(r.sent === 1, "the test button works"); T.push = 400; r = await W({ key: "s", do: "test" }); ok(r.sent === 0 && /400/.test(r.why) && !mails.length, "a refused test says so"); T.push = 201; fresh();
// a normal night
await tick(5); ok(!sent.length, "never live: quiet");
T.live = T.air = true; await tick(3); ok(!sent.length, "going live: quiet");
T.live = false; await tick(); T.live = true; await tick(); ok(!sent.length, "one missed check: quiet");
T.broken = true; await tick(4); T.broken = false; ok(!sent.length, "Twitch not answering: quiet");
T.live = false; await tick(2); ok(log().join() === "🚨 The SBSN stream on Twitch just went off", "two misses in a row: one alert"); await tick(60); ok(sent.length === 1, "still down two hours later: no more alerts");
ok(!disc.length, "nothing in Discord outside the party");
T.live = true; await tick(3); ok(sent.length === 2 && log()[0] === "✅ SBSN is back on Twitch", "back on: one all clear");
T.live = false; await tick(2); ok(sent.length === 3, "a second drop minutes later gets its own alert");
fresh(); await tick(600); T.live = true; await tick(3); ok(!sent.length, "live again the next day: no 'back' alert");
// On Air freezes while Twitch is live
T.air = false; await tick(30); ok(sent.length === 1 && /On Air stopped/.test(log()[0]), "On Air frozen: one alert, not one every half hour");
T.air = true; await tick(3); ok(sent.length === 2 && /On Air is sending/.test(log()[0]), "On Air back: one all clear");
T.air = T.live = false; fresh(); await tick(5); ok(sent.length === 1 && /Twitch just went off/.test(log()[0]), "both stop at once: only the Twitch alert");
// trouble on the way
T.live = T.air = true; await tick(2); fresh(); T.live = false; T.bot = false; await tick(4); ok(!sent.length, "bot down: nothing sent yet"); T.bot = true; await tick(3); ok(sent.length === 1, "bot back: the alert still goes out, once");
T.live = true; await tick(2); fresh(); T.push = 400; T.live = false; await tick(4); ok(mails.length === 1 && mails[0].to === E1 && /went off/.test(mails[0].subject), "phone refused: it comes by email instead, once"); T.push = 201;
// turned off, and the party's Discord post
T.live = true; await tick(2); await W({ key: "s", do: "off" }); fresh(); T.live = false; await tick(4); ok(!sent.length && !mails.length, "switched off: quiet");
clock = Date.parse("2026-12-25T03:00:00Z"); await W({ key: "s", do: "on", email: E1 }); T.live = true; await tick(2); fresh(); T.live = false; await tick(4); ok(sent.length === 1 && disc.length === 1, "during the party: phone and Discord, once each");
ok((await BOT.fetch(new Request("https://bot.test/sbsn/want", { method: "POST", body: '{"down":"twitch"}' }), benv, cx)).status === 403, "nobody on the internet can set off the alert");
console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

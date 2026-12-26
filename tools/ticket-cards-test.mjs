// 🎟 Prizes end to end (real pages, real bot, fake storage): Slip makes a prize link in the payout manager (vault/admin/), the winner answers
// on the link (prize/) or in their card binder (the Rip page), it lands on Slip's send list, ✓ Sent clears it. Also the rules (once only, take back, wrong key,
// donated Christmas tickets kept out of the prize list). Needs Playwright + Chrome. Run: node tools/ticket-cards-test.mjs [screenshot folder]
import fs from "fs"; import os from "os"; import path from "path"; import { createRequire } from "module";
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "tickets-")), rq = createRequire(import.meta.url);
let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const { default: BOT } = await import("../discord-bot/worker.js");
const kv = {}, KV = { get: async (k) => kv[k] ?? null, put: async (k, v) => { kv[k] = v; }, delete: async (k) => { delete kv[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kv).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const cnt = {}, take = (p) => Array.isArray(p.takes) ? { ok: true, starts: p.takes.map((x) => take(x).start) } : ((cnt[p.key] ||= p.floor || 0), p.max && cnt[p.key] + (p.n || 1) > p.max ? { ok: true, start: 0 } : (cnt[p.key] += p.n || 1, { ok: true, start: cnt[p.key] - (p.n || 1) + 1 }));
// one finished tournament and a small vault, with one ticket that came in during the Christmas donation window
const NOW = Date.now(), DON_AT = Date.parse("2026-12-24T12:00:00Z"), SLUG = "test-cup", FAKE = {
  "tournaments/index.json": { list: [{ slug: SLUG, name: "Test Cup", finished: NOW, start: NOW - 9e6, clubs: 4 }] },
  ["t/" + SLUG + "/bracket.json"]: { name: "Test Cup", done: true, entrants: [], champ: { id: 1046, n: "Maple Heights Mustangs", o: "Mike" }, runner: { id: 1395, n: "Bangtan Analysis Unit", o: "Crez" }, out: [{ id: 1046, n: "Maple Heights Mustangs", place: 1 }, { id: 1414, n: "Powhatan Warriors", place: 3 }] },
  "vault/vault.json": { tickets: [{ id: "71", label: "Stadium: World Park", tier: 1, owner: "Fire Ant", at: 1 }, { id: "72", label: "Name Changer", tier: 2, owner: "Slip", at: 1 }, { id: "73", label: "Quick Train: Pitching", tier: 3, owner: "Slip", at: 1 }, { id: "99", label: "DONATED", tier: 1, owner: "Kind Soul", at: DON_AT }] },
  "vault/log.json": { log: [{ id: "50", label: "Balance", tier: 2, owner: "Ann", team: "Aces", at: 1, out: 2e12 / 2 }, { id: "71", label: "Stadium: World Park", tier: 1, owner: "Fire Ant", at: 1 }] },
  "hill/board.json": { season: 1.5, seasonClosed: false, awards: [{ name: "Holiday Ladder Ace", who: "Nobody Yet", club: "Too Early" }] },
  "hill/recap/season-1.json": { season: 1, seasonEnd: "2026-12-21T06:59:00.000Z", ace: { club: "Ajax Assassins", clubId: "643394" }, ladder: [{ club: "Head Hunters", clubId: "748" }], awards: [{ name: "Season 1 Ace", who: "N*S", club: "Ajax Assassins", value: "On the mound" }, { name: "The Bench Clearer Cup", who: "N*S", club: "Ajax Assassins", value: "3821 pts" }, { name: "Longest Reign", who: "Godric", club: "Head Hunters", value: "2 days" }, { name: "Bleacher Vote", who: "", club: "" }] } };
const file = (p) => FAKE[p] ? JSON.stringify(FAKE[p]) : fs.existsSync("docs/" + p) && fs.statSync("docs/" + p).isFile() ? fs.readFileSync("docs/" + p) : null;
globalThis.fetch = async (u, o) => { u = String(u); const m = u.match(/(?:docs|smallball-tools|smallball\.club)\/((?:cards|hill|tournaments|t|realstats|vault)\/[^?]+)/);
  if (m) { const f = file(m[1]); return f ? new Response(f) : new Response("", { status: 404 }); } if (!o || !o.body) return new Response("", { status: 404 });
  const b = JSON.parse(o.body); if (b.via === "cardtake") return Response.json(take(b));
  const C = { win: ["1046", "1008"], thief: ["1046"], run: ["1395"] }[b.k]; return Response.json(C ? { ok: true, email: b.k + "@example.com", clubs: C } : { ok: false, error: "no" }); };
globalThis.caches = { default: { match: async () => null, put: async () => {}, delete: async () => true } };
const benv = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s" }, wait = { waitUntil() {} };
const api = async (p, o) => (await BOT.fetch(new Request("https://bot.test" + p, { method: "POST", body: JSON.stringify(o), headers: { "cf-connecting-ip": "1.1.1.1" } }), benv, wait)).json();
const adm = (o) => api("/cards/fix", { key: "s", ...o }), who = (k, o) => api("/cards", { email: k + "@example.com", k, ...o });

const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const b = await pw.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? {} : { executablePath: "/usr/bin/google-chrome" }), ctx = await b.newContext({ viewport: { width: 1000, height: 1000 } });
await ctx.addInitScript(() => { sessionStorage.setItem("sbclan-admin", "s"); if (!localStorage.getItem("sbx-alerts-me")) localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: "win@example.com", k: "win" })); });
await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url());
  if (u.host === "smallball.club") { let p = decodeURIComponent(u.pathname).slice(1); if (!p || p.endsWith("/")) p += "index.html"; const f = file(p); return f ? r.fulfill({ body: f, contentType: T[p.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
  if (!/^smallball-bot/.test(u.host)) return r.fulfill({ status: 404, body: "", headers: cors }); if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
  const a = await BOT.fetch(new Request(u.href, q.method() === "POST" ? { method: "POST", body: q.postData(), headers: { "cf-connecting-ip": "1.1.1.1" } } : {}), benv, wait); return r.fulfill({ status: a.status, body: Buffer.from(await a.arrayBuffer()), headers: { ...Object.fromEntries(a.headers), ...cors } }); });
const errs = [], open = async (u) => { const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.accept()); await p.goto(u); return p; };
const says = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.body.innerText), re.source).then(() => true, () => false);

ok((await api("/cards/fix", { key: "bad", do: "tkgive", club: "1", what: "x" })).error === "Wrong admin key.", "only Slip's key can give a card");
ok(!(await who("win", { do: "me" })).cards.some((c) => c.g === "tk"), "nobody has a ticket card yet");
const a = await open("https://smallball.club/vault/admin/"); await a.waitForSelector("[data-give]");
const todo = (re) => says(a, re), pay = a.locator("#pay");
ok(await says(a, /Champion's prize · Mike · Maple Heights Mustangs/) && await says(a, /Runner-up prize · Crez · Bangtan/) && await says(a, /Semifinalist prize · .*Powhatan/), "champion, runner-up and semifinalist are listed");
ok(!(await a.content()).includes("DONATED"), "a donated Christmas ticket isn't offered as a prize");
ok(await a.locator(".tksel").first().evaluate((s) => s.selectedOptions[0].text) === "Stadium: World Park (from Fire Ant)", "the champion's row starts on a Tier 1 ticket");
await a.screenshot({ path: OUT + "/give.png", fullPage: true });
await a.locator("[data-give]").first().click(); ok(await a.locator("#wait summary").click().then(() => a.locator("#wait [data-note]").first().waitFor()).then(() => true) && /World Park[\s\S]*not opened yet/.test(await a.locator("#wait").innerText()), "one tap makes the prize link");
ok((await adm({ do: "tkgive", src: "tour", slug: SLUG, club: "1046", why: "Champion's prize", what: "Name Changer", tid: "72" })).error === "That prize already has a card.", "the same prize can't be given twice");
ok(/already on another/.test((await adm({ do: "tkgive", club: "5", what: "Stadium", tid: "71" })).error), "the same ticket can't be on two cards");
ok(!(await who("run", { do: "me" })).cards.some((c) => c.g === "tk"), "another club's owner doesn't get it");

const p = await open("https://smallball.club/cards/open/?solo"); await p.waitForSelector("[data-tko]"); ok(true, "the winner sees a card waiting"); await p.locator("[data-tko]").scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + "/waiting.png" });
await p.click("[data-tko]"); await p.click("#pk"); await p.waitForSelector(".fl.up .tk-nm", { timeout: 9000 }); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + "/opened.png" });
ok(await p.locator(".fl.up").innerText().then((t) => /World Park/i.test(t) && /Test Cup/.test(t) && /Donated by Fire Ant/.test(t)), "the card shows the ticket, the tournament and the donor");
await p.locator('[data-tkp="send"]').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + "/redeem.png" });
const th = await who("thief", { do: "me" }); ok(!th.cards.some((c) => c.g === "tk"), "once it's in a binder nobody else can get it"); ok(!(await who("thief", { do: "tkredeem", tk: "t-test-cup-1046-championsprize", to: "1046" })).ok, "or redeem it");
await p.click('[data-tkp="send"]'); await p.click('.tkp [data-id="1008"]'); ok(await says(p, /You can only choose once/), "a check before it's sent"); await p.click('[data-tkp="yes"]'); ok(await says(p, /On its way/), "the winner redeems it");
ok(!(await who("win", { do: "tkredeem", tk: "t-test-cup-1046-championsprize", to: "1046" })).ok, "only once");
await a.reload(); await a.waitForSelector("#send .pr"); ok(await says(a, /Fix these first 1/) && await says(a, /isn't the club that won it/), "it's on the send list, to check first because it goes to a different owner's club"); await a.screenshot({ path: OUT + "/send.png", fullPage: true });
await a.click("#send [data-fine]"); await a.click("#send summary"); await a.click("#send [data-hand]"); await a.click("#send [data-hand]"); ok(await says(a, /Nothing to send/), "I sent it (two taps) clears it");
let g = await adm({ do: "tkgive", src: "tour", slug: SLUG, club: "1395", clubName: "Bangtan", why: "Runner-up prize", what: "Name Changer", tid: "72" }); const id = g.list[0].id;
ok((await adm({ do: "tkdrop", id })).ok && !(await who("run", { do: "me" })).cards.some((c) => c.g === "tk"), "a card can be taken back before they sign in");
g = await adm({ do: "tkgive", src: "tour", slug: SLUG, club: "1395", clubName: "Bangtan", why: "Runner-up prize", what: "Name Changer", tid: "72" }); ok(g.ok && g.list.some((x) => x.id === id + "-2"), "and given again");
const rn = await who("run", { do: "me" }); ok(rn.cards.filter((c) => c.g === "tk").length === 1 && (await who("run", { do: "me" })).cards.filter((c) => c.g === "tk").length === 1, "it lands once, not on every sign-in");
const rr = await who("run", { do: "tkredeem", tk: id + "-2", regift: "pick", who: "Somebody <b>" }); ok(rr.ok && rr.tk[id + "-2"].red.who === "Somebody b", "it can be regifted by name");
ok((await adm({ do: "tkdrop", id: id + "-2" })).error, "a redeemed card can't be taken back"); ok(!JSON.stringify(await adm({ do: "tkall" })).includes("@"), "no emails on Slip's list");
kv["cards:reg:486:1:aaa"] = JSON.stringify({ at: Date.parse("2026-12-24T01:00:00Z"), who: "aaa", name: "Ann", src: "xmas:1008", cards: [] }); kv["cards:reg:486:2:bbb"] = JSON.stringify({ at: 5, who: "bbb", name: "Old", src: "league:1008", cards: [] });
const pl = await adm({ do: "tkpool" }); ok(pl.list.length === 1 && pl.list[0].club === "1008" && pl.list[0].name === "Ann", "the draw pool lists who ripped a pack, by one of their own clubs");
// 🎁 the prize link: same prize, another door
const card = async (id) => (await adm({ do: "tkall" })).list.find((x) => x.id === id), prize = (c, o) => api("/prize", { c, ...o });
let L = await adm({ do: "tkgive", src: "hill", slug: "season-1", club: "643394", clubName: "Ajax Assassins", why: "Season 1 Ace", tour: "Season 1 Hold the Hill ladder", what: "Quick Train: Pitching", tid: "73", by: "Ann" }); const hid = L.list[0].id, C1 = L.list[0].code;
ok(/^h-season-1-643394/.test(hid) && /^[0-9a-f]{24}$/.test(C1), "a Hill prize gets a private link"); ok((await prize("0".repeat(24), { do: "see" })).gone && (await prize("", { do: "see" })).gone, "a made-up link opens nothing");
const pub = async () => JSON.stringify(await (await BOT.fetch(new Request("https://bot.test/vault"), benv, wait)).json());
ok(!(await pub()).includes(C1) && !JSON.stringify((await who("win", { do: "me" }))).includes(C1), "the link's code is never on a public answer or in a binder");
await prize(C1, { do: "see", peek: 1 }); ok(!(await card(hid)).seen, "Slip's own look isn't counted as opened");
const z = await open("https://smallball.club/prize/#" + C1); await z.waitForSelector("#v"); ok(await says(z, /Ajax Assassins/) && !(await z.locator("main").innerText()).includes("Quick Train"), "the prize page keeps the surprise until they tap"); await z.waitForTimeout(400); await z.screenshot({ path: OUT + "/prize-door.png" });
await z.click("#v"); await z.waitForSelector("#own"); await z.waitForTimeout(700); ok(await says(z, /Quick Train: Pitching/) && await says(z, /Donated by Ann/) && (await card(hid)).seen > 0, "it opens on the ticket, and Slip sees they opened it"); await z.screenshot({ path: OUT + "/prize-open.png", fullPage: true });
await z.fill("#q", "1395"); await z.locator("#hits button").first().click(); ok(await says(z, /to .*\(#1395\)\?/), "another club can be picked, with a check first"); await z.screenshot({ path: OUT + "/prize-sure.png" }); await z.click("#no");
await z.fill("#q", "999999998"); ok(/not on our active list/.test(await z.locator("#hits").innerText()), "a number we don't know says so");
await z.locator("#vlt").click(); await z.click("#yes"); ok(await says(z, /It stays in the Vault/), "or it stays in the Vault"); await z.waitForTimeout(600); await z.screenshot({ path: OUT + "/prize-kept.png", fullPage: true });
ok((await prize(C1, { do: "take", to: "643394" })).done, "one answer per prize"); ok((await adm({ do: "tksent", id: hid })).error, "a kept ticket has nothing to send"); ok(/"73":\{"s":"kept"/.test(await pub()), "the public record says they left it");
const again = await adm({ do: "tkgive", club: "5", clubName: "Next Up", what: "Quick Train: Pitching", why: "Thanks", tid: "73" }); ok(again.ok, "and the ticket is free for someone else"); ok((await adm({ do: "tkagain", id: hid })).error && !/kept/.test(await pub()), "once it's promised again the first winner can't take it back");
const g2 = again.list[0]; ok((await prize(g2.code, { do: "take", to: "abc" })).error && (await prize(g2.code, { do: "take", to: "77" })).ok && (await card(g2.id)).red.to === "77", "a link sends it to any club number");
ok((await adm({ do: "tkagain", id: g2.id })).ok && !(await card(g2.id)).red && (await prize(g2.code, { do: "take", vault: 1 })).ok, "Slip can let them choose again"); await adm({ do: "tkagain", id: g2.id });
const nl = await adm({ do: "tklink", id: g2.id, fresh: 1 }); const nc = nl.list.find((x) => x.id === g2.id).code; ok(nc !== g2.code && (await prize(g2.code, { do: "see" })).gone && (await prize(nc, { do: "see" })).ok, "a new link ends the old one");
// two answers landing at once, before storage shows either: the lock lets one through
const kg = KV.get; KV.get = async (k) => k.startsWith("cards:tkr:") ? null : kg(k); const two = await Promise.all([prize(nc, { do: "take", to: "1" }), prize(nc, { do: "take", vault: 1 })]); KV.get = kg; ok(two.filter((x) => x.ok).length === 1, "two answers at the same moment: only one counts");
// the binder and the link agree
await adm({ do: "tkgive", src: "gift", club: "1395", clubName: "Bangtan", why: "Both doors", what: "Balance" }); const bd = (await adm({ do: "tkall" })).list.find((x) => x.why === "Both doors"); await who("run", { do: "me" });
await prize(bd.code, { do: "take", to: "1414" }); let rb = await who("run", { do: "me" }); ok(rb.tk[bd.id].red.to === "1414" && !(await who("run", { do: "tkredeem", tk: bd.id, to: "1395" })).ok, "answered on the link: the binder shows it and can't answer again");
await adm({ do: "tkagain", id: bd.id }); rb = await who("run", { do: "me" }); ok(!rb.tk[bd.id].red && (await who("run", { do: "tkredeem", tk: bd.id, vault: 1 })).ok && (await prize(bd.code, { do: "see" })).prize.red.vault, "answered in the binder: the link shows it");
// settling old winners in the manager
await a.reload(); await a.waitForSelector("#stats button"); await a.click('[data-t="win"]'); await a.locator('[data-ev="hill|season-1"] summary').click(); const hl = a.locator('[data-ev="hill|season-1"]');
ok(/3 winners/.test(await hl.innerText()) && /N\*S · Ajax Assassins #643394/.test(await hl.innerText()) && !(await a.locator("#hist").innerText()).includes("Too Early"), "the Hill's season awards are in the history, a running season isn't"); await a.screenshot({ path: OUT + "/winners.png", fullPage: true });
await hl.locator("[data-paying]").first().click(); await hl.locator("[data-was]").selectOption("50"); await hl.locator("[data-paid]").click(); await a.waitForFunction(() => /✓ Paid Balance/.test(document.querySelector('[data-ev="hill|season-1"]').innerText.replace(/\s+/g, " "))); ok(/"50":\{"s":"sent","club":"643394"/.test(await pub()), "Already paid fills in the public record too");
await hl.locator('[data-mark="none"]').first().click(); ok(await a.waitForFunction(() => /all settled/.test(document.querySelector('[data-ev="hill|season-1"] summary').innerText)).then(() => true, () => false), "No prize settles the rest"); ok((await api("/vault", { do: "mark", key: "bad", keys: ["hill|x|1|y"], s: "none" })).error === "Wrong admin key.", "only with Slip's key");
await a.fill("#find", "godric"); ok(await a.locator("#hist .tk").count() === 1, "search finds an owner"); await a.fill("#find", ""); await a.click('[data-t="vault"]'); await a.screenshot({ path: OUT + "/vault-tab.png", fullPage: true });
for (const [pg, n] of [[a, "the manager"], [z, "the prize page"]]) { await pg.setViewportSize({ width: 375, height: 800 }); if (pg === a) await a.click('[data-t="do"]'); else { await z.goto("https://smallball.club/prize/?peek=1#" + nc); await z.waitForTimeout(500); } ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + " fits a phone"); await pg.screenshot({ path: OUT + "/phone-" + n.replace(/\W+/g, "-") + ".png", fullPage: true }); }
const k0 = KV.get; KV.get = async (k) => { if (k === "cards:tki") throw new Error("KV down"); return k0(k); }; ok((await who("win", { do: "me" })).ok, "trouble with ticket cards never blocks a sign-in"); KV.get = k0;
await p.setViewportSize({ width: 390, height: 800 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "the Rip page fits a phone");
ok(!errs.length, "no page errors " + errs.join(" | ")); await b.close(); console.log(fails ? "\n" + fails + " failed" : "\nAll good · pictures in " + OUT); process.exit(fails ? 1 : 0);

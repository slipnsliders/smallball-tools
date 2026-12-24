// 🎟 Every kind of real ticket card, from the binder to Slip's send list (real pages, real bot, fake storage), on a phone, an iPad and a
// computer: Send / Gift / Keep on the big card and under ⏳ Waiting on you, one answer only, "Sent" shows once Slip marks it, and Slip is told.
// Needs Playwright + Chrome. Run: node tools/ticket-redeem-test.mjs [screenshot folder]
import fs from "fs"; import os from "os"; import path from "path"; import { createRequire } from "module"; import { execSync } from "child_process";
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "redeem-")), rq = createRequire(import.meta.url); fs.mkdirSync(OUT, { recursive: true });
let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core", execSync("npm root -g").toString().trim() + "/playwright"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const { default: BOT } = await import("../discord-bot/worker.js");
const kv = {}, KV = { get: async (k) => kv[k] ?? null, put: async (k, v) => { kv[k] = v; }, delete: async (k) => { delete kv[k]; }, list: async ({ prefix }) => ({ keys: Object.keys(kv).filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) };
const cnt = {}, take = (p) => Array.isArray(p.takes) ? { ok: true, starts: p.takes.map((x) => take(x).start) } : ((cnt[p.key] ||= p.floor || 0), p.max && cnt[p.key] + (p.n || 1) > p.max ? { ok: true, start: 0 } : (cnt[p.key] += p.n || 1, { ok: true, start: cnt[p.key] - (p.n || 1) + 1 }));
const file = (p) => (p === "hill/board.json" ? "{}" : fs.existsSync("docs/" + p) && fs.statSync("docs/" + p).isFile() ? fs.readFileSync("docs/" + p) : null);
globalThis.fetch = async (u, o) => { u = String(u); const m = u.match(/(?:docs|smallball-tools|smallball\.club)\/((?:cards|hill|tournaments|t|realstats|vault|owners)\/[^?]+)/);
  if (m) { const f = file(m[1]); return f ? new Response(f) : new Response("", { status: 404 }); } if (!o || !o.body) return new Response("", { status: 404 });
  const b = JSON.parse(o.body); if (b.via === "cardtake") return Response.json(take(b)); return Response.json(/^u\d/.test(b.k || "") ? { ok: true, email: b.k + "@example.com", clubs: ["189501", "1125", "1400"] } : { ok: false, error: "no" }); };
globalThis.caches = { default: { match: async () => null, put: async () => {}, delete: async () => true } };
const told = [], env = { CLANS: KV, TOURNEY_URL: "https://tc.test/", SHARED_SECRET: "s", MAIL: null }, wait = { waitUntil(p) { told.push(p); } }, H = { "cf-connecting-ip": "1.1.1.1" };
const api = async (p, o) => (await BOT.fetch(new Request("https://bot.test" + p, { method: "POST", body: JSON.stringify(o), headers: H }), env, wait)).json();
const adm = (o) => api("/cards/fix", { key: "s", ...o }), who = (k, o) => api("/cards", { email: k + "@example.com", k, ...o });
const at = new Date().toISOString(), club = { t: 189501, n: "The Sandlot Bully", st: 5 };
// a binder with one of every ticket card
async function person(k) {
  for (const [src, why, what] of [["tour", "Champion's prize", "Stadium: Homerun stadium"], ["xmas", "Christmas drawing", "Deluxe Trainer"]]) { const g = await adm({ do: "tkgive", src, slug: src === "tour" ? "cup-" + k : "", club: "189501", clubName: club.n, why, tour: src === "tour" ? "SBTC Slow Pitch Major League" : "", what, by: src === "xmas" ? "Fire Ant" : "" }); if (!g.ok) throw new Error(g.error); }
  const M = await who(k, { do: "me" }), B = JSON.parse(kv["cards:" + M.id]), n = 9000 + Number(k.slice(1)) * 10;
  [["santa", "", "Santa Small", "santaNo"], ["lefty", "lefty", "Lefty Santa Small", "leftyNo"], ["dt", "dt", "Golden Deluxe Trainer", "dtNo"], ["park", "park", "Stadium", "parkNo"]].forEach(([b, g, nm, no], i) => { B[b] = { no: 1, at: Date.now() }; B.cards.push(Object.assign({ kind: "gift", id: "X" + i, n: nm, [no]: 1, of: 5, club, ed: "xmas", season: 486, at, mint: n + i }, g ? { g } : {})); });
  B.cards.push({ id: "12345", n: "Joe Regular", pos: "SS", club, season: 486, at, mint: n + 9 }); kv["cards:" + M.id] = JSON.stringify(B); return M.id;
}
const sent = async () => { const o = await adm({ do: "santas" }), t = await adm({ do: "tkall" }); return { santa: o.santas, dt: o.dts, lefty: o.more.lefty.list, park: o.more.park.list, tk: t.list }; };

// ---------- the rules, straight at the bot ----------
const id1 = await person("u1"); let me = await who("u1", { do: "me" }); const tks = Object.keys(me.tk), tour = tks.find((x) => /^t-/.test(x)), xmas = tks.find((x) => x !== tour);
ok(tks.length === 2 && !Object.values(me.tk).some((s) => s.red), "a prize and a donated ticket are in the binder");
for (const g of ["santa", "lefty", "dt", "park"]) {
  const base = { do: "giftredeem", g, skill: "Pitching" };
  ok(!(await who("u1", { ...base, to: "777" })).ok && !(await who("u1", { ...base, to: "0", gift: 1 })).ok, g + ": another club only as a gift, with a real number");
  const get = KV.get; KV.get = async (k) => { const v = await get(k); if (/:r:/.test(k)) return null; return v; };   // storage is slow to show the first answer
  const two = await Promise.all([who("u1", { ...base, to: "1400" }), who("u1", { ...base, to: "777", gift: 1 })]); KV.get = get;
  ok(two.filter((x) => x.ok).length === 1, g + ": two answers at the same moment, only one counts"); ok(!(await who("u1", { ...base, to: "1125" })).ok && !(await who("u1", { ...base, regift: "random" })).ok, g + ": never again after that");
}
{ const B = JSON.parse(kv["cards:" + id1]); delete B.dt.red; kv["cards:" + id1] = JSON.stringify(B); me = await who("u1", { do: "me" }); ok(me.dt.red && me.dt.red.to, "a binder that missed its own answer gets it back, so it can't be redeemed twice"); }
ok((await who("u1", { do: "tkredeem", tk: tour, to: "1400" })).ok && !(await who("u1", { do: "tkredeem", tk: tour, to: "777", gift: 1 })).ok, "prize: redeemed, so it can't be gifted");
ok((await who("u1", { do: "tkredeem", tk: xmas, to: "777", gift: 1 })).tk[xmas].red.gift === 1 && !(await who("u1", { do: "tkredeem", tk: xmas, to: "1400" })).ok, "donated ticket: gifted by club number, so it can't be redeemed");
let S = await sent(); ok(["santa", "dt", "lefty", "park"].every((g) => S[g].length === 1) && S.tk.filter((x) => x.red).length === 2, "all six are on Slip's send list, once each");
await adm({ do: "tksent", id: tour }); await adm({ do: "sent", dt: 1, id: S.dt[0].id }); await adm({ do: "sent", g: "park", id: S.park[0].id }); await adm({ do: "sent", id: S.santa[0].id }); me = await who("u1", { do: "me" });
ok(me.tk[tour].sent && me.dt.sent && me.park.sent && me.santa.sent && !me.lefty.sent, "✓ Sent on Slip's list shows on the card");
await person("u2"); await who("u2", { do: "giftredeem", g: "dt", regift: "pick", who: "Secret Pal" }); const id2 = (await who("u2", { do: "me" })).id;
ok(!(await (await BOT.fetch(new Request("https://bot.test/cards?id=" + id2, { headers: H }), env, wait)).text()).includes("Secret Pal"), "a shared binder never shows who a gift was for");
// Slip is told: by email here, because the fake SB Alerts address has no phone
{ kv["sbsn:watch"] = JSON.stringify({ email: "slip@example.com" }); const mails = [], f0 = globalThis.fetch; globalThis.fetch = async (u, o) => { if (o && /slip@example/.test(String(o.body))) mails.push(String(o.body)); return f0(u, o); }; env.MAILER_KEY = env.RESEND_KEY = env.BREVO_KEY = "x"; env.EMAIL = { send: async (m) => { mails.push(JSON.stringify(m)); } };
  await who("u2", { do: "giftredeem", g: "park", to: "1400" }); await Promise.all(told); globalThis.fetch = f0; console.log("   told:", mails.length, String(mails[0] || "").slice(0, 300)); globalThis.TOLD = mails.length; delete kv["sbsn:watch"]; }

// ---------- the pages ----------
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const b = await pw.chromium.launch(), errs = [];
for (const k of ["u3", "u4", "u5"]) await person(k);   // one at a time: they share the same clubs
async function look(name, k, vp) {
  const ctx = await b.newContext(Object.assign({ deviceScaleFactor: 1 }, vp)), n = name + ": ";
  await ctx.addInitScript((k) => { if (!localStorage.getItem("sbx-alerts-me")) localStorage.setItem("sbx-alerts-me", JSON.stringify({ e: k + "@example.com", k })); localStorage.setItem("sbx-elves-seen", "1"); }, k);
  await ctx.route("**/*", async (r) => { const q = r.request(), u = new URL(q.url());
    if (u.host === "smallball.club") { let p = decodeURIComponent(u.pathname).slice(1); if (!p || p.endsWith("/")) p += "index.html"; const f = file(p); return f ? r.fulfill({ body: f, contentType: T[p.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
    if (!/^smallball-bot/.test(u.host)) return r.fulfill({ status: 404, body: "", headers: cors }); if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    const a = await BOT.fetch(new Request(u.href, q.method() === "POST" ? { method: "POST", body: q.postData(), headers: H } : { headers: H }), env, wait); return r.fulfill({ status: a.status, body: Buffer.from(await a.arrayBuffer()), headers: { ...Object.fromEntries(a.headers), ...cors } }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e) => errs.push(n + e.message)); const tap = (l) => l.click(), shot = (f) => p.screenshot({ path: `${OUT}/${name}-${f}.png` });
  // from the Rip Dashboard: the button with the count opens the tab
  await p.goto("https://smallball.club/rips/"); await p.waitForSelector("#todo:not([hidden]) b"); ok(+(await p.textContent("#todo b")) >= 6, n + "the Rip Dashboard shows how many things are waiting"); await shot("dashboard");
  await tap(p.locator("#todo")); const F = p.frameLocator("#rip iframe"); await F.locator('.sbx-tix').first().waitFor(); ok(await F.locator("#waitX").isVisible() && await F.locator('#mTabs [aria-pressed="true"]').innerText().then((t) => /Waiting on you/.test(t)), n + "the button opens Waiting on you");
  ok(await F.locator(".sbx-tix").count() === 6 && await F.locator("#mineX").isHidden(), n + "all six real tickets are listed, on their own tab"); await p.waitForTimeout(700); await shot("waiting");
  // the binder page by itself
  await p.goto("https://smallball.club/cards/open/?solo#waiting"); await p.waitForSelector(".sbx-tix"); const row = (x) => p.locator(`[data-tix="${x}"]`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + "it fits the screen");
  const small = await p.locator("#waitX .tkp-b, #mTabs button").evaluateAll((L) => L.filter((x) => x.offsetParent && x.offsetHeight < 44).length); ok(!small, n + "every button is big enough to tap");
  await tap(row("pz:santa").locator('[data-tkp="send"]')); await tap(row("pz:santa").locator('[data-id="1400"]')); ok(/Pick a skill/.test(await row("pz:santa").innerText()), n + "Santa asks for a skill first");
  await row("pz:santa").locator("select").selectOption("Running"); await tap(row("pz:santa").locator('[data-id="1400"]')); ok(/Quick Train: Running to The Short Stops \(#1400\)\?/.test(await row("pz:santa").innerText()), n + "it names the ticket and the club before you say yes"); await row("pz:santa").scrollIntoViewIfNeeded(); await shot("sure");
  await tap(row("pz:santa").locator('[data-tkp="yes"]')); await p.waitForFunction(() => /On its way/.test(document.querySelector('[data-tix="pz:santa"]').innerText)); ok(/Tickets you've answered/i.test(await p.locator("#waitX").innerText()), n + "then it says on its way");
  await tap(row("pz:dt").locator('[data-tkp="gift"]')); await row("pz:dt").locator("input").first().fill("1064"); await row("pz:dt").locator("input").first().press("End"); await p.waitForFunction(() => document.querySelector('[data-tix="pz:dt"] [data-id="1064"]')); ok(/Kingdom Keys/i.test(await row("pz:dt").locator('[data-id="1064"]').innerText()), n + "typing a club number shows that club's name"); await row("pz:dt").scrollIntoViewIfNeeded(); await shot("gift");
  await tap(row("pz:dt").locator('[data-id="1064"]')); await tap(row("pz:dt").locator('[data-tkp="yes"]')); await p.waitForFunction(() => /Your gift is on its way/.test(document.querySelector('[data-tix="pz:dt"]').innerText)); ok((await sent()).dt.some((r) => r.to === "1064" && r.gift), n + "a gift to another club is on Slip's list with its number");
  await tap(row("pz:park").locator('[data-tkp="later"]')); ok(/doesn't run out/.test(await row("pz:park").innerText()) && !(await who(k, { do: "me" })).park.red, n + "Keep it for later changes nothing");
  // the big card, from the binder: this is where Cyclops was stuck
  await tap(p.locator('[data-tab2="binder"]')); ok(await p.locator("#mineX").isVisible() && await p.locator("#waitX").isHidden(), n + "the other tab is packs and binder"); const g = p.locator('[data-bk="grid"]'), cv = p.locator(".bk-cv");
  await tap(cv); await tap(g); await p.waitForSelector("#mineB .slot"); await p.waitForTimeout(300);
  const card = p.locator("#mineB .slot", { hasText: /homerun stadium/i }).first(); await card.scrollIntoViewIfNeeded(); await tap(card); await p.waitForSelector('dialog.cvw .tkp [data-tkp="send"]'); ok(true, n + "the big card has Send, Gift and Keep"); await p.waitForTimeout(300); await shot("big-card");
  ok(await p.locator('dialog.cvw [data-tkp="send"]').evaluate((x) => { const r = x.getBoundingClientRect(); return r.right <= innerWidth && r.width > 60; }), n + "and they fit");
  await tap(p.locator('dialog.cvw [data-tkp="send"]')); await tap(p.locator('dialog.cvw [data-id="1400"]')); await tap(p.locator('dialog.cvw [data-tkp="yes"]')); await p.waitForFunction(() => /On its way[\s\S]*The Short Stops/.test(document.querySelector("dialog.cvw .tkp").innerText)); ok(true, n + "sent from the big card"); await shot("big-card-done");
  await tap(p.locator("dialog.cvw .cvw-x")); const reg = p.locator("#mineB .slot", { hasText: /Joe Regular/i }).first(); await tap(reg); await p.waitForTimeout(400); ok(!(await p.locator("dialog.cvw .tkp").count()), n + "an ordinary card has no ticket buttons"); await ctx.close();
}
await Promise.all([look("phone", "u3", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), look("ipad", "u4", { viewport: { width: 1180, height: 820 }, hasTouch: true }), look("computer", "u5", { viewport: { width: 1440, height: 900 } })]);
ok(!errs.length, "no page errors " + errs.join(" | ")); ok(globalThis.TOLD === 1, "Slip is told when somebody redeems");
await b.close(); console.log(fails ? "\n" + fails + " failed" : "\nAll good · pictures in " + OUT); process.exit(fails ? 1 : 0);

// 🎯 The collections page (docs/cards/collections/), how collections are counted (docs/cards/collect.mjs) and the wanted-cards list that
// follows you, with a stand-in bot. Needs Playwright + Chrome. Run from the repo root: node tools/collections-test.mjs [screenshot folder]
import fs from "fs"; import { createRequire } from "module";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const J = (f) => JSON.parse(fs.readFileSync("docs/cards/" + f)), P = J("packs/486/1064.json"), S = J("sets.json").sets, LG = S.find((s) => s.id === "legends"), CH = S.find((s) => s.id === "champs"), at = new Date(Date.now() - 2 * 864e5).toISOString();
let mint = 1; const man = (i, x) => ({ ...P.men[i], b: undefined, wg: undefined, l5: undefined, club: P.club, ed: "xmas", season: 486, mint: mint++, at, ...x }), leg = (s, c) => ({ kind: "leg", set: s.name, no: c.no, id: c.no, n: c.name, line: c.line, img: c.img, rare: c.rare, club: { t: c.club || 0, n: c.clubName || "SmallBall", st: 0 }, mint: mint++, at });
const titles = {}; CH.cards.forEach((c) => { titles[c.club] = (titles[c.club] || 0) + 1; }); const chIn = CH.cards.filter((c) => titles[c.club] >= 3), chOut = CH.cards.find((c) => titles[c.club] < 3);
// 7 men (one twice, one of them a variant), a Career card and a traded-away man that must not count, 3 Legends, 2 champions (one a bonus)
const CARDS = [0, 1, 2, 3, 4, 5, 6].map((i) => man(i, i === 2 ? { par: "ref" } : {})).concat(man(0, { va: "vint" }), man(1, { va: "comic", par: "gold", serial: 4 }), man(8, { car: 1 }), man(9, { mint: 777 }), LG.cards.slice(0, 3).map((c) => leg(LG, c)), leg(CH, chIn[0]), leg(CH, chOut));
const S0 = { track: null, posts: [], down: false, max: false };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", mp4: "video/mp4" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
async function wire(cx) {
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors });
    if (u.host === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (/fonts\.g/.test(u.host)) return r.continue().catch(() => {});
    let b = {}; try { b = JSON.parse(q.postData() || "{}"); } catch { /* a beacon */ }
    if (S0.down) return r.abort();
    if (u.pathname === "/league/web") return J(b.do === "login" ? { ok: true } : b.code === "123456" ? { ok: true, email: "a@b.co", k: "kk" } : { ok: false, error: "That code didn't work." });
    if (u.pathname === "/cards" && q.method() === "POST") { S0.posts.push(b);
      if (b.do === "track") { const t = S0.track = S0.track || { g: [], w: [] }; if (b.goal) { if (S0.max) return J({ ok: false, error: "You can follow up to 40 collections. Drop one first." }); t.g = t.g.filter((x) => x !== b.goal).concat(b.on ? [b.goal] : []); } t.w = (b.add || []).filter((x) => !t.w.some((y) => y.k === x.k)).concat(t.w).filter((x) => !(b.drop || []).includes(x.k)); return J({ ok: true, track: t }); }
      return J({ ok: true, id: "aaaaaaaaaaaa", now: Date.now(), xmasAt: 1, xmasEnd: 4e12, xmas: {}, clubs: ["1064"], cards: CARDS, track: S0.track }); }
    if (u.pathname === "/trade") return J(u.searchParams.has("b") ? { ok: true, out: ["777-" + Date.parse(at).toString(36)], in: [], elf: [] } : { ok: true, me: "aaaaaaaaaaaa", list: [], names: {}, cards: [], offers: [] });
    return r.fulfill({ status: 404, body: "{}", headers: cors }); });
}
const b = await pw.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? {} : { executablePath: "/usr/bin/google-chrome" }), URL0 = "https://smallball.club/cards/collections/";
async function run(name, opt) {
  Object.assign(S0, { track: null, posts: [], down: false, max: false }); const cx = await b.newContext(opt), p = await cx.newPage(), errs = [], n = name + ": "; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000); await wire(cx);
  const pic = async (f, full) => { if (OUT) { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${f}-${name}.png`, fullPage: !!full }); } }, side = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), col = (t) => p.locator(".col", { has: p.locator(".go", { hasText: t }) }).first();
  await p.goto(URL0); await p.waitForSelector(".col"); ok(/0 of 117/.test(await col("SmallBall Legends").innerText()), n + "signed out: every set is there, at zero"); ok((await p.locator(".col", { hasText: "Old School" }).count()) === 0, n + "a set nobody can pull yet isn't a goal"); await pic("out");
  await col("SmallBall Legends").locator(".star").click(); await p.waitForTimeout(200); ok(/keep track/.test(await p.innerText("#main .box")) && !S0.posts.length, n + "following needs a sign-in, and says so");
  await p.fill("#sign input", "a@b.co"); await p.click("#sign button"); await p.waitForSelector("#sign input[name=code]"); await p.fill("#sign input", "1"); await p.click("#sign button"); await p.waitForSelector("#sign ~ .err, .err"); await p.fill("#sign input", "123456"); await p.click("#sign button");
  await p.waitForSelector("text=Pick what you're collecting"); const team = col(P.club.n);
  ok(/7 of 12\b/.test(await team.innerText()) && /5 to go/.test(await team.innerText()), n + "team: 7 of 12 (repeats, a Career card and a traded man don't count)"); ok(/Every look: 9 of/.test(await team.innerText()), n + "every look: 7 plain + 2 variants");
  ok(/3 of 117/.test(await col("SmallBall Legends").innerText()), n + "Legends: 3 of 117"); ok((await col("PL1 Champions").innerText()).includes(`1 of ${chIn.length}`) && /1 bonus/.test(await col("PL1 Champions").innerText()), n + "champions: only cards in packs count, the rest are bonus"); ok(/4 of 12/.test(await col("One of every look").innerText()), n + "looks: vintage, comic, refractor, gold");
  ok((await side()) <= 0, n + "nothing hangs off the side"); await pic("home", 1);
  await team.locator(".star").click(); await p.waitForSelector("h2:has-text(\"What I'm collecting\")"); await p.waitForTimeout(200); ok(S0.track.g[0] === "team:1064", n + "following a team is saved");
  await p.reload(); await p.waitForSelector("h2:has-text(\"What I'm collecting\")"); ok(await p.locator('.star[aria-pressed="true"]').count() === 1, n + "and still there after a reload");
  S0.max = true; await col("SBSN Booth").locator(".star").click(); await p.waitForFunction(() => /Drop one/.test(document.querySelector("#toast").textContent)); await p.waitForTimeout(200); ok(await p.locator('.star[aria-pressed="true"]').count() === 1, n + "refused: the star goes back and it says why"); S0.max = false;
  await col(P.club.n).locator(".go").click(); await p.waitForSelector(".grid .it"); ok(await p.locator(".it .has").count() === 7 && await p.locator(".it.miss").count() === 5, n + "team page: 7 got, 5 missing"); ok(/×2/.test(await p.innerText(".grid")), n + "repeats are counted"); ok((await side()) <= 0, n + "team page fits"); await pic("team");
  await p.click('[data-f="miss"]'); ok(await p.locator(".it").count() === 5, n + "Missing shows only what's missing");
  await p.locator(".it.miss .cwt-b").first().click(); await p.waitForSelector(".cwt[open]"); await p.click('[data-cwd="keep"]'); await p.waitForTimeout(500); ok(S0.track.w.length === 1 && /On your list/.test(await p.innerText(".cwt")), n + "a wanted card is saved to the account"); await p.click('.cwt [data-cwd="x"]');
  await p.click("[data-back]"); await p.waitForSelector("#q"); ok(await p.locator('[data-big^="w"]').count() === 1, n + "and listed under Cards I want");
  await p.evaluate(() => { localStorage.removeItem("sbx-card-wants"); localStorage.removeItem("sbx-card-wants-at"); }); await p.reload(); await p.waitForSelector('[data-big^="w"]'); ok(true, n + "another device gets the list too");
  await p.locator('[data-big^="w"]').click(); await p.waitForSelector(".cwt[open]"); await p.waitForTimeout(400); await p.click('[data-cwd="keep"]'); await p.waitForTimeout(500); ok(S0.track.w.length === 0, n + "taking it off the list takes it off the account"); await p.click('.cwt [data-cwd="x"]');
  await p.fill("#q", "wolfpack"); await p.waitForSelector("#hits button"); await p.locator("#hits button").first().click(); await p.waitForSelector(".it.miss"); ok(/0 of \d+/.test(await p.innerText(".prog")), n + "any club can be a collection"); await p.click("[data-star]"); await p.waitForTimeout(600); await p.click("[data-back]"); await p.waitForSelector("#q"); ok(S0.track.g.length === 2 && await p.locator('.star[aria-pressed="true"]').count() === 2, n + "and it stays on the list");
  await col("One of every look").locator(".go").click(); await p.waitForSelector(".look"); ok(await p.locator(".look").count() === 12, n + "12 looks"); await pic("looks"); await p.goto(URL0 + "#c=set:legends"); await p.waitForSelector(".it.miss"); await pic("legends");
  await p.goto("https://smallball.club/cards/"); await p.waitForSelector("#d-goal .gm"); ok(/7 of 12/.test(await p.innerText("#d-goal")), n + "the front door shows the one closest to done"); await pic("door"); ok((await side()) <= 0, n + "front door fits");
  S0.down = true; await p.goto(URL0 + "?x"); await p.waitForSelector("[data-again]"); ok(/couldn't read your binder/i.test(await p.innerText("#main")), n + "bot down: says so, doesn't pretend you have nothing"); S0.down = false; await p.click("[data-again]"); await p.waitForSelector("h2:has-text(\"What I'm collecting\")"); ok(true, n + "Try again works");
  ok(!errs.length, n + "no page errors " + errs.join(" | ")); await cx.close();
}
await run("computer", { viewport: { width: 1366, height: 860 } }); await run("phone", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await b.close(); console.log(fails ? fails + " failed" : "All good"); process.exit(fails ? 1 : 0);

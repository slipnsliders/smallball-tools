// 🚪 The Collector Cards front door (docs/cards/) and the bar that leads back to it, with stand-in feeds, on a computer and a phone.
// Needs Playwright + Chrome. Run from the repo root: node tools/cards-door-test.mjs [screenshot folder] (ONLY=computer or ONLY=phone runs one size, so both can run at once)
import fs from "fs"; import { createRequire } from "module"; import { waiting } from "../docs/cards/waiting.mjs";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright"]) try { pw = pw || rq(m); } catch { /* next */ }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const t0 = Date.now(), P = JSON.parse(fs.readFileSync("docs/cards/packs/486/1064.json")), MIN = 6e4;
const card = (i, x) => ({ ...P.men[i % P.men.length], b: undefined, club: P.club, ed: "xmas", season: 486, mint: i + 1, at: new Date(t0).toISOString(), ...x });
const base = { ok: true, id: "aaaaaaaaaaaa", now: t0, xmasAt: t0 - 40 * MIN, xmasEnd: t0 + 9e8, xmasN: 5, xmasOwn: 1, clubs: ["1064"], xmas: {}, legends: null, hill: null, hillClub: "", minis: [], miniDone: {}, drama: null, spk: {}, spkS: 486, spkAt: t0 + 9e8, tk: {}, cards: [], kept: {}, guests: [], drip: { rel: 1, now: 0, next: t0 + 20 * MIN } };

// ---------- the counting rules ----------
{ const w = (x) => waiting({ ...base, ...x }); let r = w({});
  ok(r.n === 4 && r.packs[0] === "2 Christmas packs" && !r.next, "40 min in: 2 Christmas packs, Legends and Drama Gift are ready");
  r = w({ xmas: { 1064: 1, "1064~2": 1 }, legends: { n: "x", set: 1 }, legSet: 1, drama: 1 }); ok(r.n === 0 && r.next === 20 * MIN, "all ripped: nothing ready, the next one in 20 min");
  r = w({ drip: { rel: 1, now: 1, next: t0 + 1 } }); ok(r.packs[0] === "5 Christmas packs" && !r.next, "'rip em now' = all 5");
  r = w({ xmasAt: 4e12 }); ok(r.n === 0 && !r.next, "before the party: nothing"); r = w({ xmasEnd: t0 - 1, legends: null }); ok(!r.packs.some((x) => /Christmas|Legends/.test(x)), "after the Christmas Edition: no Christmas or Legends pack");
  r = w({ xmasEnd: t0 - 1, drama: 1, spkAt: t0 - 1 }); ok(r.n === 1 && r.packs[0] === "Season 486 pack", "season pack once it opens"); r = w({ xmasEnd: t0 - 1, drama: 1, spkAt: t0 - 31 * 864e5 }); ok(r.n === 0, "season pack closes after 30 days");
  r = w({ clubs: [] }); ok(r.noClub && !r.packs.some((x) => /Christmas/.test(x)), "no club yet: says so");
  r = w({ santa: { no: 1 }, lefty: { no: 2, red: {} }, cards: [{ g: "tk", tkid: "a" }, { g: "tk", tkid: "b" }], tk: { b: { red: {} } } }); ok(r.prizes === 2, "prize cards: only the ones not redeemed"); }

// ---------- the pages ----------
const S = {}, reset = () => Object.assign(S, { on: true, me: { ...base }, offers: 1, down: false, posts: [] });
const rips = () => ({ ok: true, now: t0, packs: [0, 1, 2, 3, 4].map((k) => ({ id: "p" + k, at: t0 - k * 5 * MIN, src: "xmas", no: 1, n: 12, who: k === 1 ? "Ann <b>X</b>" : "Cal", club: { t: P.club.t, n: P.club.n }, cards: [card(k), card(k + 5, { par: ["gold", "holo", "ref", "sweater", "dog"][k], serial: 7 })] })), big: [], show: [], lines: [], tot: { packs: 22, cards: 171, people: 4 } });
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webp: "image/webp" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
async function wire(cx) {
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors }), b = () => JSON.parse(q.postData() || "{}");
    if (u.host === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain", headers: cors }) : r.fulfill({ status: 404, body: "" }); }
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (/fonts\.g/.test(u.host)) return r.continue().catch(() => {});
    if (q.method() === "POST" && !/seen/.test(u.pathname)) S.posts.push([u.pathname, b()]);
    if (u.pathname === "/cards/party") return J({ ok: true, on: false, packs: S.on, at: t0 - 40 * MIN, end: t0 + 9e8, now: Date.now() });
    if (S.down) return r.abort();
    if (u.pathname === "/league/web") return J(b().do === "login" ? { ok: true } : b().code === "123456" ? { ok: true, email: "a@b.co", k: "kk" } : { ok: false, error: "That code didn't work." });
    if (u.pathname === "/cards" && q.method() === "POST") return J(S.me);
    if (u.pathname === "/trade") return J(q.method() === "POST" ? { ok: true, me: "aaaaaaaaaaaa", clubs: ["1064"], cards: [card(1), card(2), card(3)].map((c) => ({ ...c, cid: "c" + c.mint })), up: [], names: {}, offers: Array.from({ length: S.offers }, (_, i) => ({ id: "o" + i, st: "open", a: "bbbbbbbbbbbb", b: "aaaaaaaaaaaa", give: [], get: [], at: t0 })) } : u.searchParams.has("b") ? { ok: true, out: [], in: [], elf: [] } : { ok: true, names: {}, list: [], done: [], posts: [], out: [], in: [] });
    if (u.pathname === "/rips") return J(rips()); if (u.pathname === "/grabs") return J(S.on ? { ok: true, now: t0, on: true, off: false, next: t0 + 5 * MIN, cur: { id: "g", cards: [1, 2, 3, 4, 5, 6].map((i) => card(i)), got: [{ i: 1, who: "Cal" }] } } : { ok: true, now: t0, on: false });
    return r.abort(); });
}
const b = await pw.chromium.launch({ executablePath: ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), args: ["--no-sandbox"] });
async function run(name, opt) {
  reset(); const cx = await b.newContext(opt), p = await cx.newPage(), errs = [], n = name + ": "; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000); await wire(cx);
  const pic = async (f, full) => { if (OUT) { await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${f}-${name}.png`, fullPage: !!full }); } }, URL0 = "https://smallball.club/cards/", side = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await p.goto(URL0); await p.waitForSelector("#you form"); await p.waitForSelector("#just:not([hidden])"); await pic("door-new");
  const doors = await p.$$eval(".doors a.door:not([hidden]), .more-doors a", (L) => L.map((a) => a.getAttribute("href")));
  ok(doors.length === 10, n + "10 doors, none of them the party's (" + doors.length + ")"); ok(!(await p.content()).includes('href="fixes/'), n + "no door to the admin page");
  const gone = doors.filter((h) => { const u = new URL(h, URL0); return !fs.existsSync("docs" + u.pathname + "index.html"); }); ok(!gone.length, n + "every door leads to a page that exists " + gone);
  ok((await side()) <= 0, n + "nothing hangs off the side");
  ok(await p.locator("#justX a").count() === 4 && /Ann <b>X<\/b>/.test(await p.locator("#justX a").nth(1).textContent()), n + "4 newest pulls, names stay plain text");
  ok(await p.locator("#grid .cc").count() > 20, n + "the card sets are still on the page"); await p.fill("#q", "zzzz"); ok(/No cards match/.test(await p.textContent("#grid")), n + "set search works"); await p.fill("#q", "");
  await p.fill("#you input", "a@b.co"); await p.click("#you .go"); await p.waitForSelector('#you input[name=code]'); await p.fill("#you input", "1"); await p.click("#you .go"); await p.waitForSelector("#you .bad"); ok(/didn't work/.test(await p.textContent("#you")), n + "a wrong code says so");
  await p.fill("#you input", "123456"); await p.click("#you .go"); await p.waitForSelector("#you ul"); const t = await p.textContent("#you");
  ok(/4 packs ready to rip/.test(t) && /1 trade offer/.test(t), n + "signed in: packs and offers waiting"); ok(await p.evaluate(() => JSON.parse(localStorage.getItem("sbx-alerts-me")).k) === "kk", n + "same sign-in as the other pages");
  ok(/3 cards/.test(await p.textContent("#d-binder")) && /22 packs/.test(await p.textContent("#d-rips")), n + "numbers on the doors"); await pic("door-mine", 0);
  ok(S.posts.every(([u, x]) => ["me", "login", "verify"].includes(x.do) || (x.do === "earned" && !x.take)), n + "it only ever looks: nothing is opened, redeemed or traded " + JSON.stringify(S.posts.filter(([u, x]) => !["me", "login", "verify"].includes(x.do))).slice(0, 300));
  S.me = { ...base, xmas: { a: 1, b: 1 }, legends: { n: "x", set: 1 }, legSet: 1, drama: 1 }; S.offers = 0; await p.reload(); await p.waitForSelector("#you ul"); ok(/all caught up/.test(await p.textContent("#you")) && /Next Christmas pack at/.test(await p.textContent("#you")), n + "caught up, with the next pack's time");
  S.me = { ok: false, error: "Sign in again." }; await p.reload(); await p.waitForSelector("#you form"); ok(await p.evaluate(() => localStorage.getItem("sbx-alerts-me")) === "null", n + "an old sign-in asks again");
  // everything down: the doors still work
  await p.evaluate(() => localStorage.setItem("sbx-alerts-me", '{"e":"a@b.co","k":"kk"}')); S.down = true; await p.reload(); await p.waitForSelector("#you button"); ok(/couldn't check/.test(await p.textContent("#you")) && await p.isVisible('.doors a[href="open/#mine"]') && !(await p.isVisible("#just")), n + "feeds down: it says so and the doors stay");
  reset(); S.on = false; await p.evaluate(() => sessionStorage.clear()); await p.reload(); await p.waitForSelector("#you h2"); await p.waitForTimeout(500);
  ok(await p.locator(".doors a.door:visible").count() === 6 && !/LIVE now/.test(await p.innerText("main")), n + "party over: party doors and words are gone"); await pic("door-after"); S.on = true;
  // the bar on every card page, still there at the bottom of the page: My binder and Rip Dashboard always in reach
  const reach = (host) => p.evaluate((q) => { const r = document.querySelector(q).shadowRoot; return ["binder", "rips"].every((k) => { const a = r.querySelector(`[data-k=${k}]`), b = a.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return b.width > 40 && b.height >= 36 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && document.elementFromPoint(x, y) === document.querySelector(q) && a.scrollWidth <= a.clientWidth + 1; }); }, host);
  for (const [path, at] of [["cards/open/?solo", "rip"], ["cards/trade/", "trade"], ["cards/gifts/", ""], ["rips/", "rips"], ["grab/", "rips"], ["cards/open/?solo&practice&s=0", "rip"], ["cards/", "home"], ["feedback/pack/", ""]]) {
    await p.goto("https://smallball.club/" + path); await p.waitForSelector("#sbc-cards nav"); await p.waitForTimeout(500);
    const cur = await p.locator("#sbc-cards a[aria-current]").getAttribute("aria-label", { timeout: 1000 }).catch(() => "");
    ok(await p.locator("#sbc-cards a.home").isVisible() && await p.locator("#sbc-cards a.home").getAttribute("href") === URL0, n + path + " has a way back"); ok(!!cur === !!at, n + path + " marks where you are"); ok((await side()) <= 0, n + path + " nothing hangs off the side"); await pic("bar-" + path.replace(/\W+/g, "-"));
    ok(await reach("#sbc-cards"), n + path + " binder and dashboard in reach at the top"); await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(500); ok(await reach("#sbc-cards"), n + path + " and after scrolling all the way down"); if (/trade|^cards.$/.test(path)) await pic("low-" + path.replace(/\W+/g, "-"));
  }
  await p.evaluate(() => { localStorage.setItem("sbx-cards-todo", '{"n":7,"at":1}'); dispatchEvent(new Event("sbx-todo")); }); const rb = p.locator("#sbc-cards a[data-k=rip]"); ok(await rb.locator("b").innerText() === "7" && /#waiting$/.test(await rb.getAttribute("href")), n + "things waiting: a number on the Rip button"); await pic("badge");
  await p.evaluate(() => { localStorage.removeItem("sbx-cards-todo"); dispatchEvent(new Event("sbx-todo")); }); ok(!(await rb.locator("b").isVisible()) && /#mine$/.test(await rb.getAttribute("href")), n + "nothing waiting: no number");
  // inside a pop-up: a single card, "I want this one", an offer
  const popped = async (what) => { await p.waitForSelector("dialog[open]"); await p.waitForTimeout(700); ok(await reach("#sbc-cards-d"), n + what + ": binder and dashboard in reach inside the pop-up");
    ok(await p.evaluate(() => { const d = document.querySelector("dialog[open]").getBoundingClientRect(), b = document.querySelector("#sbc-cards-d").shadowRoot.querySelector("nav").getBoundingClientRect(); return d.top >= 0 && d.bottom <= innerHeight + 1 && (d.bottom <= b.top + 1 || d.top >= b.bottom - 1); }), n + what + ": the bar covers none of it"); await pic("pop-" + what.replace(/\W+/g, "-")); };
  await p.goto(URL0); await p.locator("#grid .cc").nth(3).waitFor(); await p.evaluate(() => { const d = document.createElement("dialog"); d.id = "tst"; d.innerHTML = "<p>x</p>".repeat(80); document.body.append(d); d.showModal(); }); await popped("a tall pop-up");
  await p.evaluate(() => { document.querySelector("#tst").innerHTML = "<p>new words</p>"; }); await p.waitForTimeout(300); ok(await reach("#sbc-cards-d"), n + "still there when the pop-up redraws itself"); await p.evaluate(() => { document.querySelector("#tst").innerHTML = '<div style="height:2000px">x</div>'; document.querySelector("#tst").scrollTop = 900; }); await p.waitForTimeout(300); ok(await reach("#sbc-cards-d"), n + "and when you scroll inside it");
  await p.goto("https://smallball.club/rips/"); await p.locator(".rd-hero button").first().click(); await popped("a pack on the dashboard");
  await p.locator("#sbc-cards-d a[data-k=rips]").click(); await p.waitForTimeout(400); ok(await p.locator("dialog[open]").count() === 0 && p.url().endsWith("/rips/"), n + "Rip Dashboard in a pop-up on the dashboard just closes it");
  await p.goto(URL0 + "open/#book"); const R = p.frameLocator("#rip iframe"); await R.locator("#mineX .xmas").waitFor(); await p.waitForTimeout(700); ok(/\/rips\/\?rip#book$/.test(p.url()) && await R.locator("#mine").evaluate((m) => { const r = m.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), n + "My binder lands on the binder");
  ok(!errs.length, n + "no page errors " + errs.join(" | ")); await cx.close();
}
if (process.env.ONLY !== "phone") await run("computer", { viewport: { width: 1280, height: 900 } }); if (process.env.ONLY !== "computer") await run("phone", { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
await b.close(); console.log(fails ? `\n${fails} failed` : "\nAll good"); process.exit(fails ? 1 : 0);

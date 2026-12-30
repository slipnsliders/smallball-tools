// 📍 Test: Follow my team (docs/simcup/follow/). Plays pretend tournaments game by game and checks that the page's "next game" is always the one that comes, and that the bracket matches. node tools/simcup-follow-test.mjs [--shots=folder]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
let fail = 0; const ok = (c, n, x) => { console.log((c ? "  ok   " : "  FAIL ") + n + (c || x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) fail++; };
const page = fs.readFileSync(path.join(root, "docs/simcup/follow/index.html"), "utf8"), shape = new Function(page.slice(page.indexOf("function shape("), page.indexOf("var SH = {}")) + ";return shape")();
const H = 36e5, now = Date.now(), nights = [now - 26 * H, now - 2 * H, now + 22 * H];
let F = { ok: true, n: 1, cups: 1, off: false, nights, res: null, in: [], games: [] }, U = { ok: true, n: 1, close: now + 4 * H, in: [], next: null };
const require = createRequire(import.meta.url); let pw;
for (const p of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const br = await pw.chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });

async function run(tag, width, height) {
  const ctx = await br.newContext({ viewport: { width, height } }), errs = [], p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await ctx.route("**/*", async (rt) => {
    const u = new URL(rt.request().url());
    if (u.host === "smallball.club") { const f = path.join(root, "docs", u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); return fs.existsSync(f) ? rt.fulfill({ path: f }) : rt.fulfill({ status: 404 }); }
    if (/fonts\.g/.test(u.host)) return rt.continue().catch(() => {});
    if (u.pathname.startsWith("/simcup")) return rt.fulfill({ json: rt.request().method() === "POST" ? { ...U, mine: ["11", "12"] } : /results/.test(u.pathname) ? F : U, headers: { "access-control-allow-origin": "*" } });
    return rt.abort();
  });
  const url = "https://smallball.club/simcup/follow/", T = (s) => p.innerText(s), side = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const pic = (n) => (shots ? p.screenshot({ path: path.join(shots, "fol-" + tag + "-" + n + ".png"), fullPage: true }) : 0);
  const open = async (ids) => { await p.goto("about:blank"); await p.goto(url + (ids ? "#club=" + ids : "")); await p.waitForFunction(() => !/Loading/.test(document.querySelector("#sub").textContent)); await p.$$eval("details", (L) => L.forEach((x) => { x.open = true; })); await p.waitForTimeout(30); };

  // before the lock
  F = { ...F, in: [], games: [], res: null, nights: [now + 30 * H, now + 54 * H, now + 78 * H] };
  U = { ...U, in: [{ id: "11", n: "Bama <b>Tides", bk: 3 }, { id: "12", n: "Pigs", bk: 4, wait: true }] };
  await open(""); ok(/Next show/.test(await T("#sub")) && !(await p.$(".team")), tag + ": nothing picked yet");
  await p.selectOption("#add", "11"); ok(/Signed up/.test(await T(".team")) && /Bama <b>Tides/.test(await T(".team h2")) && p.url().endsWith("#club=11"), tag + ": a signed-up club before the lock");
  await open("12,99"); ok(/waiting list/.test(await T("#teams")) && /Not signed up/.test(await T("#teams")), tag + ": waiting list, not signed up");
  await p.click("[data-x='99']"); ok((await p.$$(".team")).length === 1, tag + ": remove");
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("sbx-alerts-me", '{"e":"a","k":"b"}'); }); await open(""); await p.waitForSelector(".team");
  ok((await p.$$(".team")).length === 2, tag + ": signed in, your own clubs come up"); await p.evaluate(() => localStorage.clear());

  // whole tournaments: 6 clubs (byes), 13, and 36 (Play-In)
  for (const N of tag === "pc" ? [6, 13, 36] : [36]) {
    const G = Math.max(0, N - 32), s = shape(2, N, G), W = {}, L = {}; let rnd = 7; const r = () => (rnd = (rnd * 48271) % 2147483647) / 2147483647;
    const C = Array.from({ length: N }, (_, i) => ({ id: String(100 + i), n: "Club " + (i + 1) + "!", bk: 2, pi: i >= N - 2 * G || undefined }));
    F = { ...F, in: C, games: [], res: null, nights };
    const who = (x, k, m) => (x.seed ? C[x.seed - 1] : x.w ? W[x.w.n] : x.l ? L[x.l.n] : C[N - 2 * G + ((m.n % 200) - 151) * 2 + k]);
    const order = Object.values(s.BY).sort((a, b) => (b.side === "P") - (a.side === "P") || a.n - b.n), all = C.map((c) => c.id), bad = []; let seen = 0;
    const say = async () => { await open(all.slice(0, 24).join()); return p.$$eval(".team", (X) => Object.fromEntries(X.map((x) => [x.dataset.id, x.innerText]))); };
    const has = (g, c) => g.a.id === c.id || g.b.id === c.id, played = (c) => F.games.some((g) => has(g, c));
    const play = (m, A, B, id = m.n) => { const w = r() < 0.5; F.games.push({ id, bk: 2, br: m.side, rd: m.rd + 1, lab: m.lab, night: m.night, inn: 9, a: { id: A.id, n: A.n, s: w ? 5 : 2 }, b: { id: B.id, n: B.n, s: w ? 2 : 5 } }); W[id] = w ? A : B; L[id] = w ? B : A; };
    const step = Math.ceil(order.length / 12);
    for (let i = 0; i < order.length; i++) {
      const m = order[i], A = who(m.src[0], 0, m), B = who(m.src[1], 1, m), S = i % step === 0 || i > order.length - 4 ? await say() : {};
      for (const [a, b] of [[A, B], [B, A]]) {
        const x = S[a.id]; if (!x || !played(a)) continue; seen++;
        if (!x.toLowerCase().includes("next game: " + m.lab.toLowerCase()) || (played(b) && !x.includes("vs. " + b.n))) bad.push([m.n, m.lab, a.n, b.n, x.slice(0, 260)]);
      }
      if (tag === "phone" && i === 40) { await p.goto("about:blank"); await p.goto(url + "#club=" + all.slice(0, 8).join()); await p.waitForSelector(".team"); ok((await p.$$(".team[open]")).length === 0 && /of 8 clubs still in/.test(await T("#teams")) && (await p.evaluate(() => document.querySelector("#teams").offsetHeight)) < 900, "phone: eight clubs fit in a short list"); await pic("eight");
        const r0 = await T("#rnd h3"); await p.evaluate(() => { const e = document.querySelector("#rnd"), t = (x) => new Touch({ identifier: 1, target: e, clientX: x, clientY: 9 }); e.dispatchEvent(new TouchEvent("touchstart", { touches: [t(300)] })); e.dispatchEvent(new TouchEvent("touchend", { changedTouches: [t(80)] })); }); ok((await T("#rnd h3")) !== r0, "phone: a swipe turns to the next round"); await p.click(".team summary"); ok((await p.$$(".team[open]")).length === 1, "phone: a tap opens a club"); await pic("mid"); ok(await side(), "phone: nothing off the side"); }
      if (tag === "pc" && N === 13 && i === 13) { await open(all.slice(0, 3).join()); await pic("mid"); }
      if (i === Math.floor(order.length / 2)) {   // the bracket: every aired game once, my clubs marked, nothing else named
        await open(all.slice(0, 2).join()); const X = await p.$$eval("#bk .m", (L) => L.map((x) => [x.dataset.g, x.innerText, x.querySelectorAll(".me").length, x.classList.contains("dn")]));
        const board = order.filter((x) => x.side !== "P" || G), done = X.filter((x) => x[3]).length, mine = F.games.filter((g) => all.slice(0, 2).some((id) => g.a.id === id || g.b.id === id)).length;
        ok(X.length === board.length && done === F.games.length && X.filter((x) => x[3] && x[2]).length === mine, `${tag}: ${N} clubs, the bracket has every game and marks my clubs`, [X.length, board.length, done, F.games.length, mine]);
        const go = async (q, a) => { for (const v of await p.$$eval(q + " button", (L, k) => L.map((x) => x.getAttribute(k)), a)) { await p.click(`${q} [${a}="${v}"]`); if (q === "#side") await go("#rnds", "data-r"); else (await p.$$eval("#rnd [data-g]", (L) => L.map((x) => x.dataset.g))).forEach((x) => got.push(x)); } if (q === "#rnds" && !(await p.$("#rnds button"))) (await p.$$eval("#rnd [data-g]", (L) => L.map((x) => x.dataset.g))).forEach((x) => got.push(x)); }, got = [];
        const first = await p.$("#rnd .me"); await go("#side", "data-k"); ok(got.length === board.length && new Set(got).size === got.length && await side(), `${tag}: ${N} clubs, round by round shows every game once`, [got.length, board.length]);
        const inYet = /Next: /.test(await p.innerText("#teams")); ok(!inYet || !!first, `${tag}: ${N} clubs, opens on a round with one of my clubs`);
        if (N === 36) { await p.evaluate(() => { document.querySelectorAll("details").forEach((x) => { x.open = false; }); }); await p.click('#side [data-k="L"]'); await pic("rounds"); await p.evaluate(() => { document.querySelector("#all").open = true; }); await pic("bracket"); ok(await side(), tag + ": the bracket scrolls inside its own box"); }
      }
      play(m, A, B);
    }
    ok(!bad.length && seen > 4, `${tag}: ${N} clubs, the next game is right every time (${seen} looks)`, bad[0]);
    const g = F.games.at(-1), lo = L[g.id], wi = W[g.id], losses = F.games.filter((x) => (x.a.id === lo.id && x.a.s < x.b.s) || (x.b.id === lo.id && x.b.s < x.a.s)).length;
    if (losses === 1) {
      await open([lo.id, wi.id].join()); const t = await T("#teams"); ok((t.match(/One more for the title/g) || []).length === 2, tag + ": one more for the title", t);
      play({ ...s.BY[s.GF], lab: "One more for the title" }, lo, wi, s.GF + 1);
    }
    const z = F.games.at(-1).id; await open([W[z].id, L[z].id].join()); let t = await p.$$eval(".team", (X) => X.map((x) => x.innerText));
    ok(/Champion!/.test(t[0]) && !/Next game/i.test(t.join()) && /Out/.test(t[1]), tag + ": champion and runner-up", t);
    F.res = { 2: { places: [W[z].id, L[z].id, "1", "2"] } }; await open([W[z].id, L[z].id].join()); t = await T("#teams"); ok(/Champion!/.test(t) && /Finished 2nd/.test(t), tag + ": places");
  }
  F.games[5].br = "W"; F.games[5].rd = 9; F.res = null; await open("105"); ok(!/Next game: /i.test(await T("#teams")) && !(await p.$("#bk .m")), tag + ": games that don't fit the bracket: no guessing");
  ok((await side()) && !errs.length, tag + ": no page errors, nothing off the side", errs); await ctx.close();
}
await run("pc", 1280, 900); await run("phone", 390, 844);
await br.close(); console.log(fail ? fail + " failed" : "All good"); process.exit(fail ? 1 : 0);

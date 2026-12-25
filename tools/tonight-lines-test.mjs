// ✅ Tonight's lines: the bot route POST /tonight/ok (put / get / mark) and the phone page docs/tonight/lines/ against it.
// usage: node tools/tonight-lines-test.mjs [screenshot.png]   (storage, Claude and phones are stood in; nothing is sent anywhere)
import path from "path"; import fs from "fs"; import { fileURLToPath, pathToFileURL } from "url"; import { createRequire } from "module";
const here = path.dirname(fileURLToPath(import.meta.url)), docs = path.join(here, "../docs"), shot = process.argv[2] || "";
const W = (await import(pathToFileURL(path.join(here, "../discord-bot/worker.js")).href)).default;
let fails = 0; const ok = (n, c, x) => { console.log((c ? "  ok   " : "  FAIL ") + n + (c ? "" : "  -> " + JSON.stringify(x).slice(0, 500))); if (!c) fails++; };
const store = new Map(), KV = { get: async (k) => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); }, delete: async (k) => { store.delete(k); } }, env = { SHARED_SECRET: "sekrit", CLANS: KV };
const call = async (b) => { const r = await W.fetch(new Request("https://bot.test/tonight/ok", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json", "cf-connecting-ip": "1.2.3.4" } }), env, { waitUntil() {} }); return [r.status, await r.json()]; };
const day = "2026-12-26", cards = [{ k: "123", h: "The upset", seg: "the upset", facts: "Gulls 5, Rockets 4", plain: [["rex", "Gulls beat Rockets, 5 to 4."]], lines: [["rex", "Nobody saw the <b>Gulls</b> coming."]] }, { k: "-77", h: "The Hill Report", facts: "", plain: [["hoss", "A new Ace."]], lines: [["hoss", "There's a new boss on that Hill."]] }, { k: "x y", h: "bad key", lines: [["rex", "no"]] }];
let [st, j] = await call({ key: "nope", do: "get" }); ok("wrong key: 403", st === 403, j);
[st, j] = await call({ key: "sekrit", do: "get" }); ok("nothing yet: an empty night, not an error", st === 200 && j.cards.length === 0, j);
[st, j] = await call({ key: "sekrit", do: "put", day, cards }); ok("put: saved, cleaned, bad card dropped", st === 200 && j.cards === 2 && j.lines === 2 && !/</.test(store.get("tnok:" + day)), j);
[st, j] = await call({ key: "sekrit", do: "get" }); const at = j.at; ok("get: the newest night", j.day === day && j.cards.length === 2 && !Object.keys(j.marks).length, j);
[st, j] = await call({ key: "sekrit", do: "mark", day, at, marks: { 123: "ok", "-77": "no", 999: "ok" } }); ok("mark: only real cards", st === 200 && j.marks["123"] === "ok" && j.marks["-77"] === "no" && !j.marks["999"], j);
[st, j] = await call({ key: "sekrit", do: "mark", day, at: at - 5, marks: { 123: "ok" } }); ok("an old page can't approve new words", st === 409, j);
await call({ key: "sekrit", do: "put", day, cards }); [st, j] = await call({ key: "sekrit", do: "get", day }); ok("new words need a new look", !Object.keys(j.marks).length, j);
// 🌙 /tonight/last: the newest show's YouTube link for the Club Kit
{ const last = async (b, key = "sekrit") => { const r = await W.fetch(new Request("https://bot.test/tonight/last", b ? { method: "POST", body: JSON.stringify(Object.assign({ key }, b)), headers: { "cf-connecting-ip": "1.2.3.4" } } : {}), env, { waitUntil() {} }); return [r.status, await r.json()]; };
  ok("last: nothing yet", (await last())[1].url === ""); ok("last: wrong key", (await last({ do: "put", url: "https://youtu.be/abcdefghijk", day }, "x"))[0] === 403);
  for (const u of ["https://youtu.be/abcdefghijk?si=1", "https://www.youtube.com/watch?v=abcdefghijk&t=4", "https://m.youtube.com/live/abcdefghijk"]) ok("last: takes " + u, (await last({ do: "put", url: u, day, title: "T" }))[1].url === "https://youtu.be/abcdefghijk");
  for (const u of ["https://evil.test/watch?v=abcdefghijk", "https://youtube.com/@sbsn", "javascript:alert(1)"]) ok("last: refuses " + u, (await last({ do: "put", url: u, day }))[0] === 400);
  const g = (await last())[1]; ok("last: anyone can read it", g.day === day && g.url === "https://youtu.be/abcdefghijk", g); await last({ do: "clear" }); ok("last: cleared", (await last())[1].url === ""); }
// the page
const { chromium } = createRequire("/opt/node-tools/node_modules/")("playwright-core"), b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), errs = []; pg.on("pageerror", (e) => errs.push(e.message));
await pg.route("**/*", async (r) => { const u = new URL(r.request().url()); if (u.pathname === "/tonight/ok" && u.hostname.startsWith("smallball-bot")) { const [s, o] = await call(JSON.parse(r.request().postData())); return r.fulfill({ status: s, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) }); } const f = path.join(docs, u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); return u.hostname === "smallball.club" && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" }); });
const open = async () => { await pg.goto("https://smallball.club/tonight/lines/"); await pg.waitForTimeout(400); };
await open(); ok("asks for the key first", await pg.isVisible("#login") && !(await pg.isVisible("#bar")));
await pg.fill("#k", "wrong"); await pg.click("#open"); await pg.waitForTimeout(200); ok("a wrong key says so", /Wrong admin key/.test(await pg.textContent("#msg")));
await pg.fill("#k", "sekrit"); await pg.click("#open"); await pg.waitForTimeout(300); ok("shows the lines", (await pg.locator("section").count()) === 2 && /Nobody saw/.test(await pg.textContent("#list")));
if (shot) await pg.screenshot({ path: shot });
await pg.click("section:nth-child(2) .n"); await pg.waitForTimeout(150); ok("one card on its plain line", JSON.parse(store.get("tnok:" + day + ":m"))["-77"] === "no");
await pg.click("#all"); await pg.waitForTimeout(150); let m = JSON.parse(store.get("tnok:" + day + ":m")); ok("one tap OKs the rest and leaves that one", m["123"] === "ok" && m["-77"] === "no" && /All set/.test(await pg.textContent("#all")), m);
await open(); ok("remembers the key and the marks on this phone", !(await pg.isVisible("#login")) && /All set/.test(await pg.textContent("#all")));
ok("fits a phone", await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok("no page errors", !errs.length, errs);
await b.close(); console.log(fails ? fails + " FAILED" : "all passed"); process.exit(fails ? 1 : 0);

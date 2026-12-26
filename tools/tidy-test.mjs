// 🧹 Tidy Spots, end to end: the bot (private link, pictures, who may see what), the player's page (docs/tidy/) and Slip's log.
// Every host is answered here (pages from docs/, the bot by the real worker.js with a stand-in store); nothing real is touched.
// usage: node tools/tidy-test.mjs [shot-prefix] [before.png after.jpg]
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), [shot, fa, fb] = process.argv.slice(2);
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const store = new Map(), KV = {
  async get(k, t) { const v = store.get(k); return v ? (t === "arrayBuffer" ? v.v.buffer.slice(v.v.byteOffset, v.v.byteOffset + v.v.byteLength) : v.v) : null; },
  async put(k, v, o) { store.set(k, { v, m: o && o.metadata }); }, async delete(k) { store.delete(k); },
  async list({ prefix = "" }) { return { keys: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: store.get(name).m })), list_complete: true }; },
};
const d = fs.mkdtempSync(path.join(os.tmpdir(), "tdw-")); fs.cpSync(path.join(root, "discord-bot"), d, { recursive: true }); fs.writeFileSync(path.join(d, "package.json"), '{"type":"module"}');
const W = (await import(url.pathToFileURL(path.join(d, "worker.js")))).default, env = { CLANS: KV, LOGOS: KV, SHARED_SECRET: "s" };
const bot = (b, ip = "1") => W.fetch(new Request("https://b.test/feedback", { method: "POST", body: JSON.stringify(b), headers: { "cf-connecting-ip": ip } }), env, { waitUntil() {} }), J = async (...a) => (await bot(...a)).json();
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

// ── the bot ──
ok((await bot({ do: "tidy", k: "" })).status === 403 && (await bot({ do: "tidy" })).status === 403, "bot: before a link exists, nothing opens the board");
ok((await bot({ do: "tidylink" }, "9")).status === 403, "bot: only the admin key gets the link");
const link = (await J({ key: "s", do: "tidylink" })).link, k = link.split("#")[1]; ok(/^https:\/\/smallball\.club\/tidy\/#[a-f0-9]{24}$/.test(link) && (await J({ key: "s", do: "tidylink" })).link === link, "bot: the link is made once and stays the same", link);
const good = { do: "send", ty: "tidy", k, area: "trainer", sev: "✂️ Cut off", t: "The skill box words are cut off", name: "Pat Example", pics: [{ k: "before", b64: PNG }, { k: "after", b64: PNG }] };
ok((await bot({ ...good, k: "" })).status === 403 && (await bot({ ...good, k: "0".repeat(24) })).status === 403, "bot: no sending without the link");
ok(/looks now/.test((await J({ ...good, pics: [{ k: "after", b64: PNG }] })).error), "bot: needs a picture of how it looks now");
ok(/PNG or JPG/.test((await J({ ...good, pics: [{ k: "before", b64: "data:image/png;base64," + Buffer.from("<script>alert(1)</script>-----").toString("base64") }] })).error), "bot: a file that isn't a picture is refused");
const s = await J(good); ok(s.ok, "bot: a good spot is saved", s);
const plain = await J({ do: "send", ty: "bug", area: "club", t: "A normal private report", name: "Other Person", pics: [{ k: "full", b64: PNG }] }, "3");
const B = await J({ do: "tidy", k }); ok(B.ok && B.spots.length === 1 && B.spots[0].name === "Pat" && B.spots[0].pics.map((p) => p.k).join() === "before,after", "bot: the board shows the spot, first name only, and no other report", B);
await J({ key: "s", do: "set", id: s.id, note: "PRIVATE NOTE", st: "plan", reply: "Love it" }); const B2 = await J({ do: "tidy", k }); ok(!/PRIVATE NOTE|"tok"|Example|"from"|"disc"/.test(JSON.stringify(B2)) && B2.spots[0].st === "plan" && B2.spots[0].talk[0].t === "Love it", "bot: status and answer show; the private note, token, full name and device don't", B2);
const pc = await bot({ do: "pic", id: s.id, n: 1, k }); ok(pc.status === 200 && pc.headers.get("x-content-type-options") === "nosniff" && (await bot({ do: "pic", id: s.id, n: 0 })).status === 404, "bot: the link opens a spot's pictures, no link doesn't");
ok((await bot({ do: "pic", id: plain.id, n: 0, k })).status === 404, "bot: …and never the pictures of other reports");
const l2 = (await J({ key: "s", do: "tidylink", fresh: 1 })).link; ok(l2 !== link && (await bot({ do: "tidy", k })).status === 403 && (await bot({ do: "pic", id: s.id, n: 0, k })).status === 404 && (await J({ do: "tidy", k: l2.split("#")[1] })).ok, "bot: a new link stops the old one");
const g429 = []; for (let i = 0; i < 32; i++) g429.push((await bot({ ...good, k: l2.split("#")[1] }, "7")).status); ok(g429[29] === 200 && g429[31] === 429, "bot: 30 an hour per address", g429);
for (const x of [...store.keys()]) if (/^fb/.test(x) && x !== "fb:tidycode") store.delete(x);

// ── the pages ──
const mime = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png" }, seen = [];
const route = async (r) => {
  const q = r.request(), u = new URL(q.url()); seen.push(q.url() + " " + (q.headers().referer || ""));
  if (u.host === "smallball-bot.bamafan425.workers.dev") { if (u.pathname !== "/feedback") return r.fulfill({ contentType: "application/json", body: "{}" }); const a = await W.fetch(new Request(q.url(), { method: q.method(), body: q.postData() || undefined, headers: { "cf-connecting-ip": "5" } }), env, { waitUntil() {} }); return r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: Buffer.from(await a.arrayBuffer()) }); }
  if (u.host === "smallball.club") { let f = path.join(root, "docs", u.pathname); if (u.pathname.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ contentType: mime[f.split(".").pop()] || "text/plain", body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: "" }); }
  if (/fonts\.g(oogleapis|static)\.com$/.test(u.host) && shot) return r.continue();
  return r.abort();
};
const L = l2, pic = (f, n) => (f ? { name: n, mimeType: /png$/.test(f) ? "image/png" : "image/jpeg", buffer: fs.readFileSync(f) } : { name: n, mimeType: "image/png", buffer: Buffer.from(PNG.split(",")[1], "base64") });
const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = async (o) => { const c = await br.newContext(Object.assign({ ignoreHTTPSErrors: !!shot }, o)); await c.route("**/*", route); const p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); return p; };
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), snap = async (p, n, full) => { if (shot) { await p.waitForTimeout(700); await p.screenshot({ path: shot + "-" + n + ".png", fullPage: !!full }); } };
const add = async (p, i, f, n) => { const [c] = await Promise.all([p.waitForEvent("filechooser"), p.click(`[data-add="${i}"]`)]); await c.setFiles(pic(f, n)); await p.waitForSelector(`#s${i} img`); };

const no = await page({ viewport: { width: 390, height: 844 } }); await no.goto("https://smallball.club/tidy/"); ok(await no.isVisible("#nolink") && !(await no.isVisible("#app")), "page: without the link there's only a note"); await no.goto("about:blank"); await no.goto(link); await no.waitForSelector("#nolink:not([hidden])"); ok(/stopped working/.test(await no.innerText("#nolink")), "page: an old link says so");

const p = await page({ viewport: { width: 1200, height: 900 } }); await p.goto(L); await p.waitForSelector("#app:not([hidden])"); ok((await p.$$(".td-n")).length === 3, "page: three places to look next"); await snap(p, "empty", true);
await p.click("#send"); ok(/picture of how it looks now/.test(await p.innerText("#err")), "page: asks for the picture first");
await add(p, 0, fa, "a.png"); await add(p, 1, fb, "b.png"); await p.click("#send"); ok(/what should change/i.test(await p.innerText("#err")), "page: then for the note");
await p.fill("#t", "The words on the skill boxes are cut off. Smaller letters and a smaller circle make room."); await p.click('#kind [data-v="✂️ Cut off"]'); await p.click("#send"); ok(/where it is/.test(await p.innerText("#err")), "page: then for the place"); await p.click('#area [data-v="trainer"]'); await p.fill("#name", "Pat Example"); await snap(p, "form", true);
await p.click("#send"); await p.waitForSelector(".td-s"); ok(/Got it/.test(await p.innerText("#news")) && !(await p.$("#s0 img")), "page: sent, thanked, and the form is empty again"); await p.locator(".td-s").scrollIntoViewIfNeeded(); await p.waitForTimeout(500); ok((await p.$$eval(".td-s img", (I) => I.filter((i) => i.naturalWidth).length)) === 2, "page: both pictures show in the list");
await p.click(".td-s [data-n='0']"); ok(await p.evaluate(() => document.getElementById("big").open), "page: a picture opens big"); await p.click('#bt [data-v="1"]'); await p.waitForTimeout(200); ok((await p.getAttribute("#bi", "alt")) === "The tidied version", "page: …and flips to the tidied one"); await snap(p, "big"); await p.click("#bx");

// Slip's side
const a = await page({ viewport: { width: 1280, height: 900 } }); await a.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: "https://smallball.club" }); await a.goto("https://smallball.club/feedback/admin/#tidy"); await a.fill("#k", "s"); await a.click("#go"); await a.waitForSelector("#tl:not([hidden])"); ok((await a.$$(".it")).length === 1, "log: #tidy opens right on the 🧹 list"); await a.waitForTimeout(300);
await a.click("#tlc"); await a.waitForTimeout(200); ok((await a.evaluate(() => navigator.clipboard.readText())) === L, "log: Copy the link copies it", await a.innerText("#tls"));
await a.click(".it"); await a.waitForSelector(".one .pics img[src]"); ok(/Now/.test(await a.innerText(".pics")) && /Tidied/.test(await a.innerText(".pics")) && /everyone with the Tidy Spots link/.test(await a.innerText("#one")), "log: Now and Tidied side by side, and it says who sees the answer"); await snap(a, "log");
await a.fill("#rep", "Great eye. Building this one."); await a.click('#sets [data-v="plan"]'); await a.waitForFunction(() => document.querySelector('#sets .on').dataset.v === "plan"); ok(!a.errs.length, "log: no page errors", a.errs);
await a.click('#ty [data-v="bug"]'); ok(!(await a.isVisible("#tl")), "log: the link box only shows on 🧹 Tidy spots");

await p.goto("about:blank"); await p.goto("https://smallball.club/tidy/"); await p.waitForSelector(".td-s .say"); ok(/1 spot approved/.test(await p.innerText("#news")) && /Approved/.test(await p.innerText(".td-s")) && p.url() === L, "page: comes back without the code, says what's new, and shows the answer", [await p.innerText("#news"), p.url()]);
await p.fill(".td-say input", "Thank you!"); await p.click(".td-say button"); await p.waitForSelector(".say.me"); ok((await J({ key: "s", do: "all" })).rows[0].w === 1, "page: the sender can answer, and Slip's log marks it"); await snap(p, "list", true); ok(await wide(p) <= 0 && !p.errs.length, "page: fits, no errors", [await wide(p), p.errs]);
const m = await page({ viewport: { width: 390, height: 844 }, hasTouch: true }); await m.goto(L); await m.waitForSelector(".td-s"); await add(m, 0, fa, "a.png"); ok(await wide(m) <= 0 && !(await m.$(".td-say")), "phone: fits, and only the sender gets the answer box", await wide(m)); await snap(m, "phone", true); ok(!m.errs.length, "phone: no errors", m.errs);
const code = L.split("#")[1]; ok(!seen.some((x) => x.includes(code)), "the link's code is never in an address that gets sent anywhere"); ok(!fs.readFileSync(path.join(root, "docs/assets/menus.js"), "utf8").includes("tidy/"), "the page is in no menu");
await br.close(); console.log(fail ? "\n" + fail + " FAILED" : "\nAll good"); process.exit(fail ? 1 : 0);

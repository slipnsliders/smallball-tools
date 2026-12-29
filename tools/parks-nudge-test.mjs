// 🏟 Living parks in the kit: the tour line (once), the full-screen tour, and "You earned a card". Stand-in pages, nothing real is touched.
// usage: node tools/parks-nudge-test.mjs [shot folder] [extension folder] [case name]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const ext = path.resolve(process.argv[3] || path.join(root, "club-kit/extension")), shots = process.argv[2] || "", only = process.argv[4];
const PHONE = fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8"), noLogo = !fs.readFileSync(path.join(ext, "kit.js"), "utf8").includes("function logoNudge");
let fail = 0; const now = Date.now(), H = 36e5;
const HOME = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>button{background:#c00;color:#fff;padding:20px;border-radius:0}b{color:green;font-size:22px}a{color:red}</style></head><body style="background:#e5e7eb"><header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">[ZZZ] Aces</option></select></header><main><h1>SmallBall</h1><div class="gp"><div class="gp-acts"><button>Play</button></div></div></main></body></html>`;
const GAME = (w) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title><style>body{margin:0;background:#123;color:#eee}.stage-col{width:${w};margin:0 auto}.stage-wrap{position:relative;aspect-ratio:1160/730;background:#1c9a34}canvas{width:100%;height:100%;display:block}</style></head><body><header class="top" style="height:56px"><select id="who-team"><option value="101">[ZZZ] Aces</option></select></header><div class="wrap"><div class="main"><div class="stage-col"><div class="stage-wrap"><canvas width="1160" height="730"></canvas><div id="stage-ctl"></div></div></div></div></div><div style="height:1200px">stats</div></body></html>`;
async function run(name, o, fn) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "ckqn-")), errs = [];
  const ctx = await pw.chromium.launchPersistentContext(prof, { executablePath: "/usr/bin/google-chrome", headless: true, viewport: o.vp || (o.phone ? { width: 390, height: 800 } : { width: 1400, height: 900 }), isMobile: !!o.phone, hasTouch: !!o.phone, args: o.phone ? ["--no-sandbox"] : [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
  const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + name + ": " + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
  await ctx.route("**/*", async (r) => {
    const q = r.request(), u = q.url(), J = (j) => r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(j) });
    if (u.startsWith("chrome-extension://")) return r.continue();
    const m = u.match(/tonight\/promo\/([\w.-]+)$/); if (m) { const f = path.join(root, "docs/tonight/promo", m[1]); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); }
    if (/img\/santa-small\.svg$/.test(u)) return r.fulfill({ path: path.join(root, "docs/cards/img/santa-small.svg"), contentType: "image/svg+xml" });
    if (/img\/party-fan\.webp$/.test(u)) return r.fulfill({ path: path.join(root, "docs/cards/img/party-fan.webp"), contentType: "image/webp" });
    if (/vault\/log\.json/.test(u)) return J({ log: [{ id: "1", label: "Deluxe Trainer", owner: "RGB", at: Date.UTC(2026, 11, 24) }] });
    if (/\/room\?peek/.test(u)) return J({ n: 3, driver: o.driver ? { name: "Oaf" } : null });
    if (/workers\.dev\/channel/.test(u)) return J({ pick: { id: 5, away: "Mudcats", home: "Aces", live: 1, until: Date.now() + 40 * 60000 } });
    if (/workers\.dev\/live$/.test(u)) return J(o.live ? { live: true, id: o.live(), title: "Test show" } : { live: false });
    if (/clans\/index\.json/.test(u)) return J({ zzz: { slug: "zzz", tag: "ZZZ", status: "open" } });
    if (/hill\/board\.json/.test(u) && o.board) return J(o.board);
    if (/play\.smallball\.com\/teams\/101\/profile/.test(u)) return J({ owner_id: 7, owner_nick: "Tester" });
    if (/play\.smallball\.com\/owners\/7/.test(u)) return J({ nick: "Tester", clubs: [{ team_id: 101, name: "[ZZZ] Aces" }] });
    if (u.startsWith("https://play.smallball.com")) return q.resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: /watch=/.test(u) ? GAME(o.w || "980px") : HOME }) : J({});
    if (u.startsWith("https://smallball.club/parks/")) return r.fulfill({ contentType: "text/html", body: '<body style="background:#123;color:#fff"><h1>tour</h1><button id="x" onclick="parent.postMessage({sbxParks:\'close\'},\'*\')">x</button>' });
    if (u.startsWith("https://smallball.club/cards/passport/")) return r.fulfill({ contentType: "text/html", body: "passport" });
    return r.abort();
  });
  try {
    const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    const go = async (h = "/") => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + h); if (o.phone) await p.addScriptTag({ content: PHONE }); };
    await p.goto("https://play.smallball.com/"); await p.waitForTimeout(300);
    await p.evaluate(([ls, mute]) => { localStorage.clear(); const L = { "sbx-tour-v1": "1", "sbx-xmas-2026": "1", "sbx-grumpy-ad": "1", "sbx-cards-tease": "1", "sbx-cards-party": "1", "sbx-dt-sale": "1", "sbx-seen-version": "9.9.9", "sbx-store-move": JSON.stringify({ never: true }), "sbx-pops": JSON.stringify({ mute }), ...ls }; for (const k in L) localStorage.setItem(k, L[k]); },
      [o.ls || {}, ["new", "tnp", "sbsn", "chn", "want", "chban", "pgt", "cfb", "clan", "logo", "sky", "xmas", "cards", "dtsale", "bb", "film", "simcup", "bcam", "bonly", "mykit", "ezask"].filter((k) => !o.nomute && k !== o.kind)]);
    const get = (id) => p.evaluate((id) => { const e = document.getElementById(id); if (!e) return null; return { lite: e.classList.contains("sbx-lite"), vid: !!e.querySelector("video"), txt: e.textContent, r: e.getBoundingClientRect().toJSON() }; }, id);
    const wait = async (id, ms) => { for (const e = Date.now() + ms; Date.now() < e; ) { const g = await get(id); if (g) { await p.waitForTimeout(800); return get(id); } await p.waitForTimeout(150); } return null; };
    const shot = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, n + ".png") }); };
    await go(o.at); await fn({ p, go, get, wait, shot, ok, phone: o.phone });
    ok(!errs.length, "no page errors", errs);
  } catch (e) { ok(false, String(e.stack).slice(0, 400)); }
  await ctx.close(); fs.rmSync(prof, { recursive: true, force: true });
}
const TOLD = { "sbx-parks-tour": "1" }, SEEN = (o) => ({ "sbx-parks-seen": JSON.stringify(o) });
const cases = [
  ["tour line", { kind: "parks" }, async ({ p, wait, get, go, ok, shot, phone }) => { const c = await wait("sbx-line", 25000); await shot("tour-line" + (phone ? "-phone" : "")); ok(c && c.lite && /The parks are alive/.test(c.txt), "one light line", c); await p.click("#sbx-line .sbx-lite-go"); const f = await wait("sbx-parks", 5000), v = p.viewportSize(); ok(f && f.r.width >= v.width && f.r.height >= v.height, "the button opens the tour, full screen", f && f.r);
    const fr = await (await p.waitForSelector("#sbx-parks iframe")).contentFrame(); await fr.click("#x"); await p.waitForTimeout(400); ok(!(await get("sbx-parks")), "the tour's own ✕ closes it"); await go(); ok(!(await wait("sbx-line", 17000)), "never again"); }],
  ["card line", { kind: "parks", ls: { ...TOLD, ...SEEN({ league: ["2026-12-29", "Modern League Park"] }) } }, async ({ p, wait, ok, shot, go }) => { const c = await wait("sbx-line", 25000); await shot("card-line"); ok(c && /You earned a card/.test(c.txt) && /Modern League Park/.test(c.txt), "names the park", c); const [n] = await Promise.all([p.context().waitForEvent("page", { timeout: 6000 }).catch(() => null), p.click("#sbx-line .sbx-lite-go")]); if (n) await n.waitForLoadState().catch(() => {}); ok(n && /cards\/passport\/#park=league$/.test(n.url()), "opens the passport with that park", n && n.url()); if (n) await n.close(); await go(); ok(!(await wait("sbx-line", 17000)), "told once"); }],
  ["card line on a game page", { kind: "parks", at: "/training?watch=777", vp: { width: 1600, height: 900 }, w: "760px", ls: { ...TOLD, ...SEEN({ ocean: ["2026-12-29", "Modern Ocean Park"], rough: ["2026-12-29", "Rough Seas"] }) } }, async ({ p, wait, ok, shot }) => { const c = await wait("sbx-line", 25000); await shot("game"); const f = await p.evaluate(() => { const r = document.querySelector(".stage-wrap").getBoundingClientRect(); return [r.left, r.bottom]; }); ok(c && /You earned 2 cards/.test(c.txt), "two at once is one line", c); ok(c && (c.r.right <= f[0] + 1 || c.r.top >= f[1] - 1), "off the field", c && [c.r, f]); }],
  ["grumpy", { kind: "parks", ls: { "sbx-features": JSON.stringify({ grumpy: true }), ...SEEN({ league: ["2026-12-29", "Modern League Park"] }) } }, async ({ wait, ok }) => ok(!(await wait("sbx-line", 20000)), "nothing")],
  ["not into cards", { kind: "parks", ls: { ...TOLD, "sbx-features": JSON.stringify({ cardmsg: false }), ...SEEN({ league: ["2026-12-29", "Modern League Park"] }) } }, async ({ wait, ok }) => ok(!(await wait("sbx-line", 20000)), "nothing")],
];
if (!process.argv[3]) cases.push(["phone", { ...cases[0][1], phone: true }, cases[0][2]]);
await Promise.all(cases.filter((c) => !only || c[0] === only).map((c) => run(...c)));
console.log(fail ? fail + " failed" : "all ok"); process.exit(fail ? 1 : 0);

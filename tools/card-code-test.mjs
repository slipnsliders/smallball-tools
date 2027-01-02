// 📱 A phone reloads the page while its owner looks up the sign-in code: every card page must come back asking for the code, not the email.
// Needs Playwright + Chrome. Run from the repo root: node tools/card-code-test.mjs [screenshot folder] (ONLY="trade" runs one page)
import fs from "fs"; import { createRequire } from "module";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = rq(m); break; } catch { /* next */ } }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webp: "image/webp" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const b = await pw.chromium.launch({ executablePath: ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), args: ["--no-sandbox"] });
const CODE = "input[inputmode=numeric]:visible", MAIL = "input[type=email]:visible";
// page, where the sign-in is (a frame on the Rip Dashboard), the box itself, what opens it
const PAGES = [["front door", "cards/", "#you"], ["rip page", "rips/?rip", "#sbxFdSign", "frame"], ["trade", "cards/trade/#mine", "main"], ["passport", "cards/passport/", "#main"], ["collections", "cards/collections/", "#main"], ["cards feed", "rips/", ".ctk-new", "", "[data-tk=new][data-tkid=show]"]];
async function run([name, path, box, frame, opener]) {
  const cx = await b.newContext({ ...pw.devices["iPhone 13"] }), p = await cx.newPage(), errs = [], n = name + ": "; let out = false; p.on("pageerror", (e) => errs.push(e.message)); p.setDefaultTimeout(15000);
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors }); let d = {}; try { d = JSON.parse(q.postData() || "{}"); } catch { /* not ours */ }
    if (u.host === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain" }) : r.fulfill({ status: 404, body: "" }); }
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (u.pathname === "/league/web") return J(d.do === "login" ? { ok: true } : out ? { ok: false, error: "That code ran out. Ask for a new one." } : d.code === "123456" && d.email === "a@b.co" ? { ok: true, email: "a@b.co", k: "kk" } : { ok: false, error: "That code isn't right." });
    if (u.searchParams.has("feed")) return J({ ok: true, posts: [], names: {} });
    if (u.pathname === "/trade" && q.method() === "GET") return J({ ok: true, list: [], names: {}, moves: [] });
    return r.abort(); });
  const S = () => (frame ? p.frameLocator("#rip iframe") : p).locator(box).first(), kept = () => p.evaluate(() => localStorage.getItem("sbx-code-to"));
  const ask = async () => { if (opener) await p.click(opener); await S().locator(MAIL).first().fill("a@b.co"); await S().locator("button:visible", { hasText: "Email me a code" }).first().click(); await S().locator(CODE).first().waitFor(); };
  await p.goto("https://smallball.club/" + path); await ask();
  await p.reload(); const c = S().locator(CODE).first(); await c.waitFor().catch(() => {}); ok(await c.isVisible() && !(await S().locator(MAIL).count()), n + "after a reload it still wants the code");
  ok(/a@b\.co/.test(await S().textContent()), n + "and says where the code went"); await p.waitForTimeout(900);
  const y = await c.boundingBox(), h = p.viewportSize().height; ok(y && y.y >= 0 && y.y + y.height <= h, n + "the code box is on the screen " + (y && Math.round(y.y)) + " of " + h);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + "nothing hangs off the side"); if (OUT) await p.screenshot({ path: `${OUT}/${name.replace(/ /g, "-")}.png` });
  // a wrong address is never a trap
  await S().locator("button:visible, a:visible", { hasText: opener ? "Cancel" : "Use another email" }).first().click(); ok(!(await kept()), n + "can start over with another email"); await ask();
  // a code that ran out goes back to the email
  const go = () => S().locator("button:visible", { hasText: /^Sign in$/ }).first().click();
  out = true; await S().locator(CODE).first().fill("123456"); await go(); await S().locator(MAIL).first().waitFor(); ok(/ran out/.test(await S().textContent()) && !(await kept()), n + "a code that ran out asks for the email again"); out = false;
  if (opener) await S().locator("[data-tk=shut]").click(); await ask(); await p.reload(); await S().locator(CODE).first().waitFor(); await S().locator(CODE).first().fill("123456"); await go();
  await p.waitForFunction(() => /"kk"/.test(localStorage.getItem("sbx-alerts-me") || "")); ok(!(await kept()), n + "the code works after a reload, and the address is forgotten");
  await p.evaluate(() => { localStorage.removeItem("sbx-alerts-me"); localStorage.setItem("sbx-code-to", JSON.stringify({ m: "a@b.co", t: Date.now() - 31 * 6e4, at: "show" })); }); await p.reload();
  await (opener ? p.waitForSelector(opener) : S().locator(MAIL).first().waitFor()); ok(!(await S().locator(CODE).count()), n + "31 minutes later it starts fresh");
  ok(!errs.length, n + "no page errors " + errs.join(" | ").slice(0, 300)); await cx.close();
}
await Promise.all(PAGES.filter((x) => !process.env.ONLY || x[0] === process.env.ONLY).map((x) => run(x).catch((e) => ok(false, x[0] + ": " + e.message.slice(0, 400))))); await b.close(); console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);

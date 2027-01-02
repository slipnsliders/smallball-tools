// 📱 A phone reloads the page while its owner looks up the emailed code: every page outside the card pages that emails one must come back
// asking for the code, not the email (docs/assets/code-sent.js). The card pages: tools/card-code-test.mjs.
// Needs Playwright + Chrome. Run from the repo root: node tools/code-sent-test.mjs [screenshot folder] (ONLY="bet board" runs one page)
import fs from "fs"; import { createRequire } from "module";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let pw; for (const m of ["playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/npm-tools/node_modules/playwright-core"]) { try { pw = rq(m); break; } catch { /* next */ } }
let fails = 0; const ok = (c, w) => { console.log((c ? "✅ " : "❌ ") + w); if (!c) fails++; };
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webp: "image/webp" }, cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const b = await pw.chromium.launch({ executablePath: ["/opt/pw-browsers/chromium", "/usr/bin/google-chrome"].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), args: ["--no-sandbox"] });
const L = JSON.parse(fs.readFileSync("docs/league/league.json")), ser = (L.series || []).find((s) => ["open", "drawn"].includes(s.status)) || {};
// name, page, kind of code, email box, send button, code box, sign-in button, way back ("" = the email box stays), where the sign-in is kept, { set: storage before, first: a tap before }
const two = ["#em", "#b-login", "#code", "#b-code", "#b-again", "sbx-alerts-me"];
const PAGES = [["bet board", "hill/bets/", "", ...two], ["hill shop", "hill/shop/", "", ...two], ["my look", "look/", "", ...two],
  ["sign-up", "signup/", "-sp", "#em", "#b-send", "#code", "#b-code", "", "sbx-signup-me"], ["pocket", "pocket/", "", "#email", "#b-login", "#code", "#b-code", "#b-back", "sbx-pt-me"],
  ["sb alerts", "alerts/", "", "#email2", "#b-login", "#code", "#b-code", "#b-back", "sbx-alerts-me"], ["keep the cup", "cup/", "-sim", "#ct-email", "[data-ct=login]", "#ct-code", "[data-ct=verify]", "[data-ct=back]", "sbx-alerts-me"],
  ["soccer republic", "republic/", "-sim", "#email", "#sign .go", "#code", "#sign .go", "[data-do=email]", "sbx-alerts-me", { first: "[data-do=sign]" }],
  ["slow pitch soccer", "soccer/slowpitch/", "-sim", "#email", "#sign .one-main", "#code", "#sign .one-main", "[data-do=email]", "sbx-alerts-me"],
  ["sim cup", "simcup/#sign", "-sim", "#em", "#b-send", "#code", "#b-code", "#b-back", "sbx-sim-me"], ["sim cup manager", "simcup/manager/", "-sim", "#em", "#b-send", "#code", "#b-code", "#b-back", "sbx-sim-me"],
  ["league community", "league/community/", "-league", "#email", "#send", "#code", "#verify", "#back", "sblg_me"], ["league clubhouse", "league/club/#bos", "-league", "#c-email", "#c-send", "#c-code", "#c-verify", "#c-back", "sblg_me"],
  ["league series", "league/series/#" + ser.id, "-league", "#cb-email", "#cb-send", "#cb-code", "#cb-verify", "#cb-back", "sblg_me"], ["league matchup", "league/matchup/#" + (process.env.MU || "bos-nyy"), "-league", "#cb-email", "#cb-send", "#cb-code", "#cb-verify", "#cb-back", "sblg_me"],
  ["league join", "league/join/", "-league", "#email2", "#b-login", "#code", "#b-code", "#b-back", "sblg_me"], ["cfb playoff", "playoff/", "-cfb", "#c-email", "#c-signin", "#c-num", "#c-verify", "#c-back", "sbx-cfb-me"],
  ["feedback pack", "feedback/pack/#abcdefghij12.0123456789abcdef0123456789abcdef", "", "input[inputmode=email]", ".send", "input[inputmode=numeric]", ".send", "[data-back]", "sbx-alerts-me"],
  ["fantasy", "fantasy/", "", "#em", "#b1", "#cd", "#b2", "#b3", "sbx-alerts-me", { first: "#tabs [data-t=mine]" }], ["daily dugout", "fantasy/daily/", "", "#em", "#b1", "#cd", "#b2", "#b3", "sbx-alerts-me"],
  ["clan hq", "clans/me/", "-clan", "input[type=email]", ".mailbox .go", "input[inputmode=numeric]", ".mailbox .gold", ".mailbox .line", "sbclan-mail"]];
async function run([name, path, kind, mail, send, code, enter, back, me, x = {}]) {
  const cx = await b.newContext({ ...pw.devices["iPhone 13"], serviceWorkers: "block" }), p = await cx.newPage(), errs = [], n = name + ": ", K = "sbx-code-to" + kind; let out = false, in_ = false; p.on("pageerror", (e) => { if (!in_) errs.push(e.message); }); p.setDefaultTimeout(10000);   // in_: signed in with a stand-in answer; what the page draws after that isn't this test's business
  await cx.route("**/*", (r) => { const q = r.request(), u = new URL(q.url()), J = (json) => r.fulfill({ json, headers: cors }); let d = {}; try { d = JSON.parse(q.postData() || "{}"); } catch { /* not ours */ }
    if (u.host === "raw.githubusercontent.com") return r.abort();
    if (u.host === "smallball.club") { let f = "docs" + decodeURIComponent(u.pathname); if (f.endsWith("/")) f += "index.html"; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: T[f.split(".").pop()] || "text/plain" }) : r.fulfill({ status: 404, body: "" }); }
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
    if (u.pathname === "/league/web" && /login|start/.test(d.do)) return J({ ok: true, sent: true });
    if (u.pathname === "/league/web" && d.do === "verify") return J(out ? { ok: false, error: "That code ran out. Ask for a new one." } : d.code === "123456" && d.email === "a@b.co" ? { ok: true, email: "a@b.co", k: "kk" } : { ok: false, error: "That code isn't right." });
    if (u.pathname === "/cup/web" && q.method() === "GET") return J({ open: true }); if (u.pathname === "/soccer-slow") return J({ ok: true, cup: { min: 4, cap: 64, max: 2, next: null, list: [], past: [], on: null }, mine: { list: [], on: [] } }); if (u.pathname === "/republic") return J({ ok: true, clubs: [], mine: [] }); if (u.pathname === "/simcup" && q.method() === "GET") return J({ ok: true, open: true, in: [], mine: [], at: Date.now() + 864e5, close: Date.now() + 36e5, n: 2, from: 2 });
    if (u.host.startsWith("sbsn-live") && q.method() === "POST") return J(d.e ? { ok: false, error: "Not now." } : { ok: true, msgs: [], series: [], seq: 0, rt: 0 });
    return r.abort(); });
  const vis = (s) => p.locator(s + ":visible").first(), kept = () => p.evaluate((k) => localStorage.getItem(k), K), same = back === "";
  const ask = async () => { if (x.first && !(await vis(mail).count())) await p.locator(x.first).first().click(); await vis(mail).fill("a@b.co"); await vis(send).click(); await vis(code).waitFor(); };
  await p.goto("https://smallball.club/" + path); await ask(); await p.reload(); await vis(code).waitFor().catch(() => {});
  ok(await vis(code).count() && (same || !(await vis(mail).count())), n + "after a reload it still wants the code"); await p.waitForTimeout(700);
  const y = await vis(code).boundingBox(), h = p.viewportSize().height; ok(y && y.y >= 0 && y.y + y.height <= h, n + "the code box is on the screen " + (y && Math.round(y.y)) + " of " + h);
  if (same) ok(await vis(mail).inputValue() === "a@b.co", n + "with the address filled in"); else ok(/a@b\.co/.test(await p.evaluate(() => document.body.innerText)), n + "and says where the code went");
  if (OUT) await p.screenshot({ path: `${OUT}/${name.replace(/ /g, "-")}.png` });
  if (!same) { await vis(back).click(); await vis(mail).waitFor(); ok(!(await kept()), n + "can start over with another email"); await ask(); }
  out = true; await vis(code).fill("123456"); await vis(enter).click().catch(() => {}); await p.waitForFunction(() => /ran out/.test(document.body.innerText)); ok(!(await kept()) && !(await vis(code).count()) && await vis(mail).count() === 1, n + "a code that ran out asks for the email again"); out = false;
  await ask(); await p.reload(); await vis(code).waitFor(); in_ = true; await vis(code).fill("123456"); await vis(enter).click({ timeout: 3000 }).catch(() => {});
  await p.waitForFunction((k) => /"kk"/.test(localStorage.getItem(k) || ""), me); ok(!(await kept()), n + "the code works after a reload, and the address is forgotten"); in_ = false;
  await p.evaluate((k) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ m: "a@b.co", t: Date.now() - 31 * 6e4 })); }, K); await p.reload();
  if (x.first) await p.locator(x.first).first().click(); await vis(mail).waitFor(); ok(!(await vis(code).count()), n + "31 minutes later it starts fresh");
  ok(!errs.length, n + "no page errors " + errs.join(" | ").slice(0, 300)); await cx.close();
}
const Q = PAGES.filter((x) => !process.env.ONLY || x[0] === process.env.ONLY); await Promise.all([0, 1, 2, 3, 4].map(async () => { let x; while ((x = Q.shift())) await run(x).catch((e) => ok(false, x[0] + ": " + e.message.slice(0, 300))); }));
await b.close(); console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);

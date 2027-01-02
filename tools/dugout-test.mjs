// 🕺 Dugout dance (club-kit/extension/dugout.js) on SmallBall's real game engine: its own demo game (/training?demo), no account
// and no real game. Checks: nothing before the final, SmallBall's own finish first, winners then losers, the names and the score,
// over the park only, gone by itself, Skip and Esc, no scene for a skip to the end or a game already over, switched off, On Air.
// usage: node tools/dugout-test.mjs [dugout.js] [picture folder]     FF=1 = Firefox. Pages are kept in the temp folder like tools/ballcam-test.mjs.
import fs from "fs"; import os from "os"; import path from "path"; import url from "url"; import { createRequire } from "module"; import { execFileSync } from "child_process";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), C = path.join(os.tmpdir(), "sbx-easy-test"); fs.mkdirSync(C, { recursive: true });
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright"]) { try { pw = createRequire(import.meta.url)(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const get = (u) => { const f = path.join(C, encodeURIComponent(u.slice(8)).slice(0, 180)); if (!fs.existsSync(f)) execFileSync("curl", ["-sf", "-m", "40", "-o", f, u]); return f; };
const html = fs.readFileSync(get("https://play.smallball.com/training?demo"), "utf8"), src = fs.readFileSync(process.argv[2] || path.join(root, "club-kit/extension/dugout.js"), "utf8"), PICS = process.argv[3], FF = !!process.env.FF;
if (PICS) fs.mkdirSync(PICS, { recursive: true });
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (x === undefined ? "" : "  " + JSON.stringify(x))); if (!c) bad++; };
const b = FF ? await pw.firefox.launch() : await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function open({ on = true, init = "", vp = { width: 900, height: 760 }, q = "" } = {}) {
  const c = await b.newContext({ viewport: vp }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message.slice(0, 200)));
  await p.route("**/*", (x) => {
    const u = new URL(x.request().url()); if (/^(data|blob):/.test(u.protocol)) return x.continue();
    if (u.pathname === "/training") return x.fulfill({ contentType: "text/html", body: html });
    if (/^\/(game|img|sprite|msgbar|parks)/.test(u.pathname) && u.hostname.endsWith("smallball.com")) { try { const f = get(u.href); return x.fulfill({ path: f, contentType: f.includes(".json") ? "application/json" : f.includes(".js") ? "text/javascript" : f.includes(".webp") ? "image/webp" : f.includes(".jpg") ? "image/jpeg" : "image/png" }); } catch (_) {} }
    return x.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });
  await p.addInitScript(init + ";" + src);
  await p.goto("https://play.smallball.com/training?demo&watch=0" + q, { waitUntil: "load" }); await p.waitForFunction(() => window.smallball && window.smallballView, null, { timeout: 30000 });
  await p.evaluate((on) => { if (on) document.documentElement.dataset.sbxVdance = "1"; window.N = 0; document.addEventListener("sbx-vdance", () => N++); smallball.seed = 5146; smallball.reset("watch"); }, on);
  return { p, c };
}
// play to just before the last out, let the kit see it running, then end it. jump = straight from the first inning to the end
const finish = (p, jump) => p.evaluate(async (jump) => { const e = smallball, w = (ms) => new Promise((r) => setTimeout(r, ms)); if (!jump) { while (!e.gameOver && !(e.inning >= 9 && e.bso.out === 2)) e.step(16); } await w(2600); const early = !!document.getElementById("sbx-vdance"); let n = 0; while (!e.gameOver) { e.step(16); n += 16; if (!jump && n % 16000 === 0) await w(300); } window.__end = Date.now(); return { early, over: e.gameOver, sc: e.score.slice(), names: [e.teamName(0), e.teamName(1)], n }; }, !!jump);
const look = (p) => p.evaluate(() => { const d = document.getElementById("sbx-vdance"); if (!d) return null; const r = d.getBoundingClientRect(), s = Element.prototype.getBoundingClientRect.call(document.getElementById("stage")), w = document.querySelector(".stage-wrap").getBoundingClientRect(); return { t: Date.now() - __end, who: d.querySelector(".vdn-who b").textContent, sc: d.querySelector(".vdn-sc").textContent, pic: !!d.querySelector("canvas"), sad: d.classList.contains("vdn-sad"), inside: r.left >= w.left - 1 && r.right <= w.right + 1 && r.top >= w.top - 1 && r.bottom <= w.bottom + 1, covers: Math.abs(r.width - Math.min(s.width, w.width)) < 4 && Math.abs(r.height - Math.min(s.height, w.height)) < 4 }; });
const wait = (p, ms) => p.waitForTimeout(ms), gone = (p) => p.evaluate(() => !document.getElementById("sbx-vdance"));
const up = (p, ms = 12000) => p.waitForFunction(() => document.querySelector("#sbx-vdance canvas"), null, { timeout: ms }).then(() => true, () => false);
const hash = (p) => p.evaluate(() => document.querySelector("#sbx-vdance canvas").toDataURL().length + document.querySelector("#sbx-vdance canvas").toDataURL().slice(2000, 9000));
await Promise.all([(async () => {
  const { p, c } = await open(), f = await finish(p); ok(!f.early && f.over, "nothing before the final", f); await wait(p, 3000); ok(await gone(p), "SmallBall's own finish plays first");
  ok(await up(p), "then the winners' dugout"); const w = f.sc[0] > f.sc[1] ? 0 : 1, a = await look(p); ok(a.who === f.names[w] + " win!" && a.sc === Math.max(...f.sc) + "–" + Math.min(...f.sc) && !a.sad, "the winners, with the score", a); ok(a.t > 4300, "not before 4.3 s", a.t); ok(a.inside && a.covers, "over the park's picture and nowhere else");
  const h1 = await hash(p); await wait(p, 700); if (PICS) await p.screenshot({ path: PICS + "/1-winners.png" }); ok((await hash(p)) !== h1, "they move"); await wait(p, 2100); if (PICS) await p.screenshot({ path: PICS + "/2-dance.png" });
  await p.waitForFunction(() => document.querySelector("#sbx-vdance.vdn-sad"), null, { timeout: 9000 }); await wait(p, 900); const l = await look(p); if (PICS) await p.screenshot({ path: PICS + "/3-losers.png" }); ok(l.who === "Not today, " + f.names[1 - w] && l.sc === a.sc, "then the losers", l);
  await p.waitForFunction(() => !document.getElementById("sbx-vdance"), null, { timeout: 9000 }); ok(true, "gone by itself"); await wait(p, 2500); ok((await gone(p)) && (await p.evaluate(() => N)) === 1, "once"); ok(!p.errs.length, "no page errors", p.errs); await c.close();
})(), (async () => {
  const { p, c } = await open({ vp: { width: 390, height: 760 } }); await finish(p); await up(p); await wait(p, 1200); const a = await look(p); if (PICS) await p.screenshot({ path: PICS + "/4-phone.png" }); ok(a && a.inside && a.covers, "phone width: fits the picture", a);
  await p.click("#sbx-vdance .vdn-x"); ok(await gone(p), "Skip puts it away"); await wait(p, 3000); ok(await gone(p), "and it stays away"); await c.close();
  const E = await open(); await finish(E.p); await up(E.p); await E.p.keyboard.press("Escape"); ok(await gone(E.p), "Esc too"); await E.c.close();
})(), (async () => {
  const { p, c } = await open(); await finish(p, true); await wait(p, 6500); ok(await gone(p), "a skip to the end: nothing"); await c.close();
  const S = await open({ on: false }); await finish(S.p); await wait(S.p, 6500); ok(await gone(S.p), "switched off: nothing"); await S.c.close();
  const A = await open({ init: "sessionStorage.setItem('sbx-onair-tab','1');" }); await finish(A.p); await wait(A.p, 6500); ok(await gone(A.p), "On Air: nothing"); await A.c.close();
  const R = await open(); await finish(R.p); await up(R.p); await R.p.evaluate(() => smallball.reset("watch")); await wait(R.p, 700); ok(await gone(R.p), "back into the game: put away"); await R.c.close();
})()]);
await b.close(); console.log(bad ? bad + " failed" : "all ok"); process.exit(bad ? 1 : 0);

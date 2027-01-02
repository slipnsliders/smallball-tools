// ✨ Foils, tilt and confetti on rare cards (docs/cards/foils.mjs, shine.mjs): node tools/card-shine-test.mjs [screenshot folder]
import fs from "fs"; import { createRequire } from "module"; import { FOILS, foilOf, kindOf } from "../docs/cards/foils.mjs";
const rq = createRequire(import.meta.url), OUT = process.argv[2]; let bad = 0; const ok = (c, t) => { console.log((c ? "✅ " : "❌ ") + t); if (!c) bad++; };
const count = (t) => FOILS.filter((f) => f.t === t && !f.from).length;
ok(new Set(FOILS.map((f) => f.id)).size === FOILS.length && FOILS.every((f) => f.n && f.p), FOILS.length + " foils, each with its own id and a name");
// a foil without a from: day changes the look of cards people already have, so these numbers only move on purpose
ok(JSON.stringify(["holo", "ref", "gold", "one", "hawt", "star", "booth", "soccer", "prize"].map(count)) === "[6,4,3,3,1,1,1,1,1]", "no foil was added without its from: day");
const man = (par, mint, x) => ({ id: mint, n: "Test Man", pos: "SS", par, mint, at: "2026-12-28T00:00:00Z", ...x }), got = {};
for (let i = 1; i <= 3000; i++) { const f = foilOf(man("holo", i)); got[f.id] = (got[f.id] || 0) + 1; }
ok(Object.keys(got).length === 6 && Object.values(got).every((n) => n > 400 && n < 600), "holos share their foils evenly " + JSON.stringify(got));
ok(foilOf(man("one", 7)).id === foilOf(man("one", 7)).id && !foilOf(man("", 7)) && !foilOf(man("dog", 7)) && !foilOf(man("sweater", 7)), "a card keeps its foil; plain cards, Hot Dogs and sweaters have none");
ok(["Hill Legends", "Feedback Crew", "PL1 Champions", "Legends"].every((set) => foilOf({ kind: "leg", no: "x1", set, par: "holo" }).t === "holo"), "a set without a foil of its own gets a plain holo");

let pw; for (const m of ["playwright", "/opt/node-tools/node_modules/playwright-core"]) try { pw = pw || rq(m); } catch { /* next */ }
const T = { html: "text/html", mjs: "text/javascript", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };
const b = await pw.chromium.launch(fs.existsSync("/opt/pw-browsers/chromium") ? {} : { executablePath: "/usr/bin/google-chrome" }), errs = [];
const open = async (o) => { const c = await b.newContext(o); await c.route("**/*", (r) => { const u = new URL(r.request().url()); let p = "docs" + decodeURIComponent(u.pathname); if (p.endsWith("/")) p += "index.html";
  if (u.pathname === "/zz/") return r.fulfill({ contentType: "text/html", body: "<!doctype html><link rel=stylesheet href=/cards/card-view.css><body style='background:#120b26;margin:20px'><canvas id=cv style='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'></canvas><div id=g style='display:flex;flex-wrap:wrap;gap:14px'></div>" });
  return u.host === "smallball.club" && fs.existsSync(p) ? r.fulfill({ body: fs.readFileSync(p), contentType: T[p.split(".").pop()] || "text/plain" }) : r.fulfill({ status: 404, body: "" }); });
  const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); return p; };
const fill = (p) => p.evaluate(async () => { const V = await import("/cards/card-view.mjs"), H = await import("/cards/shine.mjs?v=1"), F = await import("/cards/foils.mjs?v=1"), P = await (await fetch("/cards/packs/486/1008.json")).json(); window.H = H;
  H.auto(); const L = ["", "ref", "holo", "gold", "one", "hawt", "star"]; g.innerHTML = L.map((par, i) => `<div class="w" style="width:280px;height:402px">${V.cardHtml({ ...P.men[i], par, ed: "week", mint: 50 + i }, P.club)}</div>`).join("") + `<div style="height:3000px;width:100%"></div>`;
  V.smoothIn(document.body); await new Promise((r) => setTimeout(r, 900)); return [...document.querySelectorAll(".w .cc")].map((c) => !!c.querySelector(".sh-foil")); });
const p = await open({ viewport: { width: 1240, height: 900 } }); await p.goto("https://smallball.club/zz/"); const d = await fill(p);
ok(!d[0] && d.slice(1).every(Boolean), "every rare card on a page is dressed, the plain one isn't " + d.map(Number).join("")); if (OUT) await p.screenshot({ path: OUT + "/shine-wall.png" });
await p.evaluate(() => scrollTo(0, 2500)); await p.waitForTimeout(400); ok(!(await p.locator(".sh-foil").count()), "cards that left the screen take it off again"); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
ok(await p.evaluate(() => { const w = document.querySelectorAll(".w"); return !H.shine(w[0]) && !!(window.cc = H.shine(w[2])) && H.shine(w[2]) === cc; }), "the big card tilts, a plain one doesn't");
const r = await p.locator(".w").nth(2).boundingBox(), ry = () => p.evaluate(() => parseFloat(cc.style.getPropertyValue("--ry")) || 0); await p.mouse.move(r.x + r.width * .9, r.y + 100); await p.waitForFunction(() => Math.abs(parseFloat(cc.style.getPropertyValue("--ry"))) > 8, null, { timeout: 8000 }).catch(() => {}); ok(Math.abs(await ry()) > 8, "it turns toward the mouse: " + await ry() + "°");
await p.mouse.move(r.x + 100, r.y + 800); await p.waitForFunction(() => Math.abs(parseFloat(cc.style.getPropertyValue("--ry"))) < .5, null, { timeout: 8000 }).catch(() => {}); ok(Math.abs(await ry()) < .5, "and comes back level: " + await ry() + "°");
ok(await p.evaluate(() => { H.show(cc); return H.busy(cc) && H.party(cv, cc, { par: "holo" }) && !H.party(cv, cc, { par: "ref" }) && !H.party(cv, cc, { n: "plain" }); }), "a Holo throws confetti, a Refractor and a plain card don't");
const s = await open({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" }); await s.goto("https://smallball.club/zz/"); const q = await fill(s);
ok(q[1] && await s.evaluate(() => { const c = H.shine(document.querySelectorAll(".w")[1]); return !c.classList.contains("tilts") && !H.party(cv, c, { par: "one" }); }), "reduced motion: the foil stays, no tilt, no confetti");
ok(!errs.length, "no page errors " + errs.join(" | ")); await b.close(); console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);

// 🚂 The Soccer Republic's walk-through (docs/republic/tour/): every stop, on a computer and a phone.
// Run: node tools/republic-tour-test.mjs [--shots=folder]   (CH = Chrome, PW = playwright-core if not installed here)
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const docs = path.join(path.dirname(fileURLToPath(import.meta.url)), "../docs"), shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);
const { chromium } = createRequire(process.env.PW || import.meta.url)("playwright-core"), b = await chromium.launch({ executablePath: process.env.CH, args: ["--no-sandbox"] }), TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp" };
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: "reduce" }), bad = []; p.on("pageerror", (e) => bad.push(e.message));
  await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.host !== "t.test") return r.abort(); const f = path.join(docs, u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] || "text/plain" }); if (u.pathname.startsWith("/republic/")) bad.push("missing " + u.pathname); return r.fulfill({ status: 404, body: "" }); });
  await p.goto("http://t.test/republic/tour/"); const heads = [], n = await p.locator("#dots button").count();
  for (let i = 0; i < n; i++) {
    await p.waitForFunction(() => [...document.querySelectorAll("#words img")].every((x) => x.complete)); await p.waitForTimeout(60);
    const o = await p.evaluate(() => ({ h: document.querySelector("#words h1").textContent, side: document.documentElement.scrollWidth - innerWidth, pics: [...document.querySelectorAll("#words img")].map((x) => x.naturalWidth), home: document.getElementById("home").offsetParent ? document.getElementById("home").href : "" }));
    heads.push(o.h); assert.ok(o.side <= 0, o.h + " scrolls sideways"); assert.ok(!o.pics.includes(0), o.h + " has a missing picture"); if (i) assert.ok(o.pics.length, o.h + " has a picture");
    if (shots) await p.screenshot({ path: `${shots}/tour-${w}-${i}.png` }); if (i < n - 1) await p.click("#next"); else assert.equal(o.home, "http://t.test/republic/");
  }
  assert.equal(new Set(heads).size, n); await p.click("#next"); assert.equal(await p.locator("#words h1").textContent(), heads[0], "Ride again starts over"); assert.deepEqual(bad, []); console.log("✓ " + w + " wide: " + n + " stops"); await p.close();
}
await b.close();

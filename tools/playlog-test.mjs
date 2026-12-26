// 📡 playlog.js: SmallBall's play-by-play list (and SmallCast, the box score and the Radio, which read it) must keep
// moving after 40 plays. The stand-in page copies SmallBall's own two rules: keep the newest 40 plays, and redraw the
// list only when the number of plays changes.
//   node tools/playlog-test.mjs
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const src = fs.readFileSync(new URL("../club-kit/extension/playlog.js", import.meta.url), "utf8");
const PAGE = `<!doctype html><div id="playlog"></div><script>
  const e = window.smallball = { log: [], note(t) { this.log.unshift({ half: "T1", text: t }); if (this.log.length > 40) this.log.pop(); } };
  let n0 = 0; const draw = () => { if (e.log.length !== n0) { n0 = e.log.length; document.getElementById("playlog").innerHTML = e.log.slice(0, 12).map((l) => '<div class="ev"><span>' + l.half + "</span>" + l.text + "</div>").join(""); } requestAnimationFrame(draw); }; draw();
</script>`;
const b = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
let bad = 0; const ok = (c, t) => { console.log((c ? "✅ " : "❌ ") + t); if (!c) bad++; };
async function page(fix, url = "https://play.smallball.com/training?watch=1") {
  const p = await b.newPage(); await p.route("**/*", (r) => r.fulfill({ contentType: "text/html", body: PAGE }));
  await p.goto(url); if (fix) await p.evaluate(src); return p;
}
const play = (p, n, ms) => p.evaluate(async ([n, ms]) => { for (let i = 0; i < n; i++) { window.k = (window.k || 0) + 1; smallball.note("play " + window.k); if (ms) await new Promise((r) => setTimeout(r, ms)); } }, [n, ms]);
const top = (p) => p.evaluate(() => [document.querySelector("#playlog .ev").textContent.slice(2), smallball.log[0].text, document.querySelectorAll("#playlog .ev").length]);
const good = async (p) => { await p.waitForTimeout(1500); const [a, c, n] = await top(p); return a === c && n === 12; };

const old = await page(false); await play(old, 60, 30); ok(!(await good(old)), "without the fix the list freezes at 40 plays (the bug)");
const p = await page(true); await play(p, 90, 60); ok(await good(p), "90 plays: the newest one is on the list, 12 shown");
await play(p, 200, 0); ok(await good(p), "200 plays at once (tuning in late): the newest one is on the list");
// a jump to another inning: the list starts over and lands on the very number it last drew
for (const n of [13, 40, 53]) { await p.evaluate(() => { smallball.log = []; }); await play(p, n, 0); ok(await good(p), `a jump that plays ${n} plays at once: the newest one is on the list`); }
const t = await page(true, "https://play.smallball.com/training?team=1"); await play(t, 40, 0); await t.waitForTimeout(900);
ok((await t.evaluate(() => smallball.log.length)) === 40, "the trainer is left alone");
await b.close(); console.log(bad ? `${bad} FAILED` : "All good"); process.exit(bad ? 1 : 0);

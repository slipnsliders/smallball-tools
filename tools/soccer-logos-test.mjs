// ⚽🖼 Soccer club logos: the bot's /soclogos/ (a soccer club and a baseball club with the same number never share a logo), the kit's
// soccer-logos.js on a stand-in soccer page (phone script), and the Logo Maker in soccer mode. Nothing real is touched.
// usage: node tools/soccer-logos-test.mjs
import { createRequire } from "module"; import fs from "fs"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
let bad = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + m + (c ? "" : " -> " + JSON.stringify(x))); if (!c) bad++; };

// ── the bot ──
const { default: W } = await import(path.join(root, "discord-bot/worker.js")), kv = new Map(), posts = [], real = globalThis.fetch;
const LOGOS = { get: async (k, t) => { const v = kv.get(k); return v === undefined ? null : t === "arrayBuffer" ? v.v : v.v; }, getWithMetadata: async (k) => { const v = kv.get(k); return { value: v ? v.v : null, metadata: v ? v.m : null }; }, put: async (k, v, o) => { kv.set(k, { v, m: (o && o.metadata) || null }); }, delete: async (k) => { kv.delete(k); } };
globalThis.fetch = async (u, o) => { posts.push(JSON.parse(o.body.get("payload_json"))); return new Response("{}"); };
const env = { LOGOS, SHARED_SECRET: "s", LOGO_CHANNEL: "1", BOT_TOKEN: "t" }, ctx = { waitUntil: () => {} }, ask = (p, body) => W.fetch(new Request("https://bot.test" + p, body ? { method: "POST", body: JSON.stringify(body) } : {}), env, ctx);
const png = (n) => { const b = Buffer.alloc(40); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(b); b.writeUInt32BE(256, 16); b.writeUInt32BE(256, 20); b[39] = n; return "data:image/png;base64," + b.toString("base64"); };
const last = async (p) => { const r = await ask(p); return r.status === 200 ? new Uint8Array(await r.arrayBuffer())[39] : r.status; };
const bb = await (await ask("/logos/submit", { club: "1008", name: "Base", image: png(1) })).json(), s1 = await (await ask("/soclogos/submit", { club: "1008", name: "Soc", image: png(2) })).json();
ok(bb.ok && s1.ok, "both games take a logo for club 1008", [bb, s1]);
ok((await last("/logos/1008.png")) === 1 && (await last("/soclogos/1008.png")) === 2, "each game keeps its own picture");
await ask("/soclogos/submit", { club: "1010", name: "Only soccer", image: png(3) });
ok(!("1010" in await (await ask("/logos/index.json")).json()) && "1010" in await (await ask("/soclogos/index.json")).json(), "a soccer logo is never on baseball's list");
ok((await last("/logos/1010.png")) === 404, "nor served as baseball's");
ok(/⚽/.test(posts[1].embeds[0].title) && posts[1].embeds[0].url.endsWith("/soccer#/club/1008") && /^logo_rm:1008:/.test(posts[0].components[0].components[0].custom_id) && /^logo_rmsoc:1008:/.test(posts[1].components[0].components[0].custom_id), "the Discord post says soccer and has its own Remove button", posts.map((p) => p.embeds[0]));
await new Promise((r) => setTimeout(r, 5)); await ask("/soclogos/submit", { club: "1008", name: "Soc", image: png(4) });
await ask("/soclogos/remove?key=s&club=1008"); ok((await last("/soclogos/1008.png")) === 2, "Remove puts the older soccer logo back");
await ask("/soclogos/remove?key=s&club=1008"); ok((await last("/soclogos/1008.png")) === 404 && (await last("/logos/1008.png")) === 1, "removing soccer's leaves baseball's alone");
ok((await ask("/soclogos/submit", { club: "1008", image: "data:image/png;base64,aGVsbG8=" })).status === 400 && (await ask("/soclogos/remove?key=x&club=1010")).status === 403, "still turns down a file that isn't a picture, and a wrong key");
globalThis.fetch = real;

// ── the kit ──
const crest = (l, a, b, c = "") => `<span class="crest ${c}" style="--a:${a};--b:${b}"><span>${l}</span></span>`, M = ["BTC", "#1f8f45", "#f4f6fa"], H = ["HRV", "#c8102e", "#ffffff"];
const PAGE = `<!doctype html><meta name="viewport" content="width=device-width"><style>.crest{width:30px;height:30px;display:grid}.clubtop{display:flex}</style><div id="who"><select id="pickclub"><option value="1008">Bluebell Town</option></select></div><main id="view"></main><script>
const C=${JSON.stringify({ me: crest(...M, "lg"), me2: crest(...M, "sm"), him: crest(...H, "sm"), him2: crest(...H, "lg") })};
const go=()=>{const h=location.hash,v=document.getElementById("view");
v.innerHTML=h==="#/club/1008"?'<div class="clubtop">'+C.me+'<div><h1>Bluebell Town <i>x</i></h1></div></div><nav class="subnav"><a class="on" href="#/club/1008">Overview</a></nav>'
:h==="#/club/1014"?'<div class="clubtop">'+C.him2+'<div><h1>Harbor Rovers</h1></div></div><div class="faceoff">'+C.me2+'<em>v</em>'+C.him+'</div>'
:'<table><tr id="r1"><td>'+C.me2+'</td><td><a href="#/club/1008"><b>Bluebell Town</b></a></td></tr><tr id="r2"><td><a class="cnum" href="#/club/1014"><b>1014</b></a></td><td><a id="n2" href="#/club/1014"><b>Harbor Rovers</b></a></td></tr></table><div class="mrow"><a id="l1" href="#/club/1008">'+C.me2+'</a><a id="l2" href="#/club/1014">'+C.him+'</a></div><ul><li id="goal">'+C.him+'</li></ul><p id="lost">'+${JSON.stringify(crest("ZZZ", "#000", "#fff"))}+'</p>';};
addEventListener("hashchange",go);go();</script>`;
const icon = fs.readFileSync(path.join(root, "club-kit/extension/icons/icon-128.png")), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const br = await pw.chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] }), cx = await br.newContext({ ...pw.devices["iPhone 13"], defaultBrowserType: undefined }), sent = [], paths = new Set();
await cx.route("**/*", (r) => { const u = new URL(r.request().url()); if (/^(data|blob):/.test(u.protocol)) return r.continue();
  if (/workers\.dev$/.test(u.hostname)) { paths.add(u.pathname); if (u.pathname.endsWith("index.json")) return r.fulfill({ json: { 1014: 5 }, headers: cors }); if (u.pathname.endsWith("submit")) { if (r.request().method() === "POST") sent.push(r.request().postDataJSON()); return r.fulfill({ json: { ok: true, at: 9 }, headers: cors }); } return r.fulfill({ body: icon, contentType: "image/png", headers: cors }); }
  if (u.hostname === "play.smallball.com") return r.fulfill({ contentType: "text/html", body: PAGE });
  if (u.pathname.endsWith("/logos/maker/")) return r.fulfill({ contentType: "text/html", body: fs.readFileSync(path.join(root, "docs/logos/maker/index.html"), "utf8") });
  return r.abort(); });
const p = await cx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); const js = fs.readFileSync(path.join(root, "club-kit/phone/SmallBall-Club-Kit.user.js"), "utf8");
const at = async (h) => { await p.goto("about:blank"); await p.goto("https://play.smallball.com/soccer" + h); await p.evaluate(js); await p.waitForTimeout(700); }, has = (q) => p.evaluate((q) => !!document.querySelector(q), q);
await p.goto("https://play.smallball.com/soccer"); await p.evaluate(() => localStorage.setItem("sbx-store", JSON.stringify({ sbxLogos: { 1008: "data:image/png;base64,BASEBALL" }, sbxClubs: [1008] })));
await at("#/club/1008"); ok(!(await has(".clubtop .sbx-sl-has")) && await has("#sbx-soclogo"), "baseball's logo for 1008 never shows in soccer, and your club gets the button");
await p.click('[data-sl="open"]'); await p.click('[data-q="1"]'); await p.waitForTimeout(400); ok(await has(".clubtop .sbx-sl-has"), "a quick logo takes the badge's place");
const st = await p.evaluate(() => JSON.parse(localStorage.getItem("sbx-store"))); ok(st.sbxLogos[1008].endsWith("BASEBALL") && /^data:image\/png/.test(st.sbxSocLogos[1008]) && st.sbxClubs[0] === 1008, "saved beside baseball's, which stays as it was");
await p.click('[data-sl="share"]'); ok(!sent.length, "the first tap on Share only asks"); await p.click('[data-sl="share"]'); await p.waitForTimeout(400);
ok(sent.length === 1 && sent[0].club === "1008" && sent[0].name === "Bluebell Town" && await has(".sbx-sl-ok"), "the second shares it", sent.map((s) => s.name)); ok([...paths].every((x) => x.startsWith("/soclogos/")), "only ever talks to the soccer list", [...paths]);
const wp = cx.waitForEvent("page"); await p.click('[data-sl="maker"]'); const mk = await wp; await mk.waitForSelector("#use:not([hidden])"); await mk.waitForTimeout(500);
ok(/Soccer crest/.test(await mk.inputValue("#preset")) && (await mk.inputValue("#text")) === "BTC" && !/baseball/i.test(await mk.innerText("#preset")), "the Logo Maker opens with soccer looks and your letters");
const before = await p.evaluate(() => JSON.parse(localStorage.getItem("sbx-store")).sbxSocLogos[1008]);
await mk.click("#use"); await p.waitForTimeout(500); const kept = () => p.evaluate(() => JSON.parse(localStorage.getItem("sbx-store")).sbxSocLogos[1008]), made = await kept();
ok(made !== before && /^data:image\/png/.test(made), "one tap there puts the finished logo on your soccer club"); await mk.close();
await p.evaluate(() => { const go = (origin, type) => dispatchEvent(new MessageEvent("message", { origin, data: { type, club: "1008", png: "data:image/png;base64,AAAA" } })); go("https://evil.test", "sbx-soc-logo"); go("https://slipnsliders.github.io", "sbx-logo"); });
ok((await kept()) === made, "a picture from anywhere else, or for a baseball club, is ignored");
await at("#/matches"); ok(await has("#r1 .sbx-sl-has") && await has("#l1 .sbx-sl-has") && await has("#l2 .sbx-sl-has"), "badges in rows and match lines are dressed"); ok(await has("#n2 > .sbx-sl-inl") && !(await has(".cnum .sbx-sl-inl")) && !(await has("#r1 .sbx-sl-inl")), "a name with no badge gets a small logo, once a row");
ok(await has("#goal .sbx-sl-has") && !(await has("#lost .sbx-sl-has")), "a badge with no link is matched by letters and colors, an unknown one is left alone");
await p.evaluate(() => { location.hash = "#/club/1014"; }); await p.waitForTimeout(500); ok((await p.evaluate(() => [...document.querySelectorAll(".faceoff .sbx-sl-img")].map((i) => i.src.startsWith("data:")).join())) === "true,false" && !(await has("#sbx-soclogo")), "the face-off has each club's own, and someone else's club has no button");
await p.evaluate(() => localStorage.setItem("sbx-features", JSON.stringify({ logos: false, logoshare: false }))); await p.waitForTimeout(3300); ok(!(await has(".sbx-sl-has")), "the kit's logo switches turn them off");
ok(!errs.length, "no page errors", errs); await br.close();
console.log(bad ? bad + " FAILED" : "All good"); process.exit(bad ? 1 : 0);

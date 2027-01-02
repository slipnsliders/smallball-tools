// ✅ Finish training → 🧩 lineup check (Benton, Dec 28: "the lineup button from finish training doesn't take you to the line up").
// The 2005 team page opens on its 🏠 Club page tab, which hides the lineup: every lineup button must open the Squad tab and land on the builder.
// Trainer → Finish → Next: my lineup → each choice, a club card's 🧢 Lineup button, on a stand-in SmallBall (nothing real is touched).
// usage: node tools/finish-lineup-test.mjs [--ext=folder] [--phone=file.user.js] [--ipad=file.user.js] [--shots=folder]   (one edition per run)
import { createRequire } from "module"; import fs from "fs"; import os from "os"; import path from "path"; import url from "url";
const require = createRequire(import.meta.url);
let pw; for (const p of ["playwright-core", "/opt/npm-tools/node_modules/playwright-core", "/opt/node-tools/node_modules/playwright-core"]) { try { pw = require(p); break; } catch (_) {} }
if (!pw) { console.error("playwright-core not found"); process.exit(2); }
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), arg = (k) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=");
const ext = path.resolve(arg("ext") || path.join(root, "club-kit/extension")), us = arg("phone") || arg("ipad"), code = us && fs.readFileSync(us, "utf8"), shots = arg("shots"), exe = "/usr/bin/google-chrome", tag = arg("phone") ? "phone" : us ? "ipad" : "computer";
let fail = 0; const ok = (c, m, x) => { console.log((c ? "  ok   " : "  FAIL ") + tag + ": " + m + (c || x === undefined ? "" : "  -> " + JSON.stringify(x))); if (!c) fail++; };
const SP = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"], K = ["pitch_skill", "catch_skill", "pass_power", "run_speed", "swing_skill", "swing_power", "contact_odds"], names = "Gus Otis Ray Walt Cleo Hank Mel Ike Bo Teddy Sal Roy".split(" ");
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const club = (id, name) => ({ team_id: id, name, mine: true, owner_id: 5, owner_nick: "Pat", home_park_id: 2, star10: 8, stars: 76, season: 486, team_tp: 1200, team_tp_max: 1200, career_wins: 6, career_games: 10, founded_on: "2025-01-01", record: [{ league_id: 0, wins: 6, losses: 4 }], games: [], history: [], parks: [], inventory: { tickets: [], unlocks: [] }, title_seasons: [], owners: [], trained: {}, roster: names.map((n, i) => ({ player_id: id * 100 + i, slot: i, name: n + " " + "ABCDEFGHIJKL"[i] + ".", tp: 100, mood: 80, skin: 0, pose: "stance", overall: 50 + i, position: SP[i] || null, ...Object.fromEntries(K.map((k) => [k, 30 + Math.floor(rnd() * 60)])) })), field_pos: [0, 1, 2, 3, 4, 5, 6, 7, 8], batting_order: [1, 2, 3, 4, 5, 6, 7, 8, 0] });
const DB = { 101: club(101, "Tin Cans"), 102: club(102, "River Mules") }, SAVES = [];
const head = '<header class="top"><nav id="nav"><a href="#/">Home</a></nav><select id="who-team"><option value="101">Tin Cans</option><option value="102">River Mules</option></select></header>';
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SmallBall</title><style>body{margin:0;background:#0b1220;color:#eee;font:14px sans-serif}td{padding:12px}</style></head><body>${head}<main id="view"></main><script>
const PS=["1B","2B","SS","3B","LF","CF","RF","P","C","B1","B2","B3"],SP=${JSON.stringify(SP)},V=document.getElementById("view");
async function go(){const m=/^#\\/team\\/(\\d+)/.exec(location.hash);if(!m){V.innerHTML="<h1>SmallBall</h1>";return}const id=m[1],d=await(await fetch("/teams/"+id+"/profile")).json();
const by=s=>d.roster.find(p=>p.slot===s),f=PS.slice(0,9).map(k=>by(d.field_pos[SP.indexOf(k)]).player_id),pos=[...f,...d.roster.map(p=>p.player_id).filter(x=>!f.includes(x))].map(String);let ord=d.batting_order.map(k=>String(by(d.field_pos[k]).player_id));const nm=i=>d.roster.find(p=>String(p.player_id)===i).name;
V.innerHTML='<div class="teamhead"><div><h1>'+d.name+'</h1><div class="facts"></div></div><div class="th-side"><div class="th-btns"></div></div></div><h2 class="sec">The squad</h2><div class="scroll"><table class="t squad"><thead><tr><th></th><th>Pos</th><th>Bats</th><th>Name</th></tr></thead><tbody>'+d.roster.map(m=>'<tr class="man" data-pid="'+m.player_id+'"><td></td><td>'+(m.position||"bench")+'</td><td></td><td><b>'+m.name+'</b></td></tr>').join("")+'</tbody></table></div><h2>Recent games</h2><div style="height:900px">games</div><h2>Lineup</h2><div id="t-lineup"><div>'+PS.map((k,i)=>'<label>'+k+' <select data-pos="'+i+'">'+d.roster.map(p=>'<option value="'+p.player_id+'">'+p.name+'</option>').join("")+'</select></label>').join("")+'</div><ol class="order"></ol></div><button id="lu-save">Save</button><span id="lu-msg"></span><h2>Achievements</h2><div style="height:1400px">medals</div>';
const S=[...V.querySelectorAll("select[data-pos]")],sync=()=>{S.forEach((s,i)=>s.value=pos[i]);const o=V.querySelector("ol.order");o.innerHTML=ord.map((x,i)=>'<li><span>'+(i+1)+'</span>'+nm(x)+'<button data-u="'+i+'">▲</button></li>').join("");o.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>{const i=+b.dataset.u;if(i){[ord[i-1],ord[i]]=[ord[i],ord[i-1]];sync()}})};sync();
S.forEach((s,i)=>s.addEventListener("change",()=>{const v=s.value,j=pos.indexOf(v),was=pos[i];pos[i]=v;pos[j]=was;if(i<9&&j>8)ord[ord.indexOf(was)]=v;if(i>8&&j<9)ord[ord.indexOf(v)]=was;sync()}));
V.querySelector("#lu-save").onclick=async()=>{await fetch("/teams/"+id+"/lineup",{method:"POST",body:JSON.stringify({pos:pos.slice(0,9),ord})});V.querySelector("#lu-msg").textContent="Saved"}}
addEventListener("hashchange",go);go();</script></body></html>`;
const DT = `<!doctype html><html><head><title>t</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>${head}<main><div id="dt"><div class="dt-top"><b>Deluxe</b><button>a</button></div><div class="dt-stage" style="height:500px;position:relative"><canvas id="dt-cv" width="300" height="300"></canvas></div></div></main><script>document.documentElement.classList.add("dt-open");window.__sbDt={teamId:101,active:0,boards:null,srv:{fitMax:()=>100,fitLeft:()=>50,card:()=>({mood:80})},men:[1,2,3,4,5,6,7,8,9].map(i=>({pid:10100+i,name:"Man "+i,x:100*i,y:300,sched:{}}))}</script></body></html>`;
const route = async (r) => {
  const q = r.request(), u = new URL(q.url()), j = (d, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(d) }); let m;
  if (u.protocol === "chrome-extension:") return r.continue(); if (u.host !== "play.smallball.com") return r.fulfill({ status: 404, body: "" });
  if (u.pathname === "/account/me") return j({ account: { id: 5, nick: "Tester", email: "" }, teams: [101, 102].map((id) => ({ team_id: id, name: DB[id].name, star10: 8 })) });
  if ((m = /^\/teams\/(\d+)\/profile$/.exec(u.pathname))) return DB[m[1]] ? j(DB[m[1]]) : j({}, 404);
  if ((m = /^\/teams\/(\d+)\/lineup$/.exec(u.pathname))) { const b = JSON.parse(q.postData()), d = DB[m[1]], F = ["1B", "2B", "SS", "3B", "LF", "CF", "RF", "P", "C"], sl = (id) => d.roster.find((p) => String(p.player_id) === id).slot; SAVES.push(+m[1]); d.field_pos = SP.map((k) => sl(b.pos[F.indexOf(k)])); d.batting_order = b.ord.map((id) => d.field_pos.indexOf(sl(id))); return j({ ok: true }); }
  if (u.pathname === "/games/all") return j({ rows: [], more: false });
  if (u.pathname === "/training") return r.fulfill({ contentType: "text/html", body: DT });
  return q.resourceType() === "document" ? r.fulfill({ contentType: "text/html", body: PAGE }) : j({}, 404);
};
const init = () => { try { if (localStorage.getItem("sbx-t0")) return; for (const [k, v] of [["sbx-t0", "1"], ["sbx-tour-v1", "1"], ["sbx-start", "sb"], ["sbx-ease", '{"from":""}'], ["sbx-popmode", "grumpy"], ["sbx-tnpromo-at", String(Date.now())], ["sbx-features", '{"radio":false,"mystart":false}']]) localStorage.setItem(k, v); } catch (_) {} };
let br, ctx; if (us) { br = await pw.chromium.launch({ executablePath: exe, headless: true, args: ["--no-sandbox"] }); const d = pw.devices[tag === "phone" ? "iPhone 13" : "iPad Pro 11"]; ctx = await br.newContext({ ...d, userAgent: d.userAgent.replace(/Chrome\/[\d.]+ /, "") }); }
else ctx = await pw.chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ckfl-")), { executablePath: exe, headless: true, viewport: { width: 1300, height: 950 }, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, "--no-sandbox"] });
await ctx.route("**/*", route); await ctx.addInitScript(init);
const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
const load = async (u) => { await p.goto("about:blank"); await p.goto("https://play.smallball.com" + u); if (us) await p.addScriptTag({ content: code }); };
const FIN = "[data-dtfin],#sbx-finish,[data-stffin],[data-stppfin],[data-atdone],[data-tb=fin],[data-ltb=fin]";
// where the builder is on the screen, and what sits on top of its first line
const at = () => p.evaluate(() => { const b = document.getElementById("sbx-build"); if (!b) return { none: 1, tab: document.documentElement.dataset.sbxTsec }; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + 14); return { hash: location.hash, tab: document.documentElement.dataset.sbxTsec, h: Math.round(r.height), top: Math.round(r.top), seen: !!e && b.contains(e), over: e && (e.id || e.className || e.tagName), vh: innerHeight, five: !!document.getElementById("sbx-tp5"), msg: [...b.querySelectorAll(".msg")].map((x) => x.textContent).join(" ") }; });
const landed = (s, id) => s.hash === "#/team/" + id && s.h > 100 && s.top >= 0 && s.top < s.vh / 3 && s.seen;
const wait = async () => { await p.waitForSelector("#sbx-build", { state: "attached", timeout: 15000 }).catch(() => {}); await p.waitForTimeout(4500); };
await load("/#/team/101"); await p.waitForSelector("#sbx-tp5", { state: "attached", timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1000); let s = await at(); ok(s.five && s.tab === "y05", "opening a club page still starts on the 2005 page", s);
for (const mode of ["edit", "opt", "restore"]) {
  DB[101].field_pos = [0, 1, 2, 3, 4, 5, 6, 7, 8]; DB[101].batting_order = [1, 2, 3, 4, 5, 6, 7, 8, 0]; SAVES.length = 0;
  await p.evaluate(() => { localStorage.removeItem("sbx-pretrain"); sessionStorage.clear(); }); await load("/training?team=101");
  await p.waitForSelector(FIN, { state: "attached", timeout: 20000 }); await p.waitForTimeout(3000); DB[101].field_pos = [0, 1, 2, 3, 4, 7, 6, 5, 8];
  await p.evaluate((q) => document.querySelector(q).click(), FIN); await p.waitForSelector("[data-wnext]", { state: "attached", timeout: 15000 }); await p.evaluate(() => document.querySelector("[data-wnext]").click()); await p.waitForTimeout(300);
  const nav = p.waitForEvent("load", { timeout: 15000 }); await p.evaluate((m) => document.querySelector('[data-wl="' + m + '"]').click(), mode); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /End training/.test(x.textContent) && x.offsetHeight); if (b) b.click(); }).catch(() => {});
  await nav; if (us) await p.addScriptTag({ content: code }); await wait(); s = await at(); ok(landed(s, 101), "Finish training, " + mode + ": lands on the Lineup Builder", s); if (shots) await p.screenshot({ path: path.join(shots, tag + "-" + mode + ".png") });
  if (mode === "restore") ok(SAVES.join() === "101" && DB[101].field_pos.join() === "0,1,2,3,4,5,6,7,8", "restore: the lineup is put back and saved", [SAVES, DB[101].field_pos]); else ok(!SAVES.length, mode + ": nothing saved by itself", SAVES);
}
if (await p.evaluate(() => !!document.querySelector('#sbx-tsec [data-tsec="games"]'))) { await p.evaluate(() => document.querySelector('#sbx-tsec [data-tsec="games"]').click()); await p.waitForTimeout(1500); s = await at(); ok(s.tab === "games", "another tab can still be picked afterwards", s); }
const card = (id) => p.evaluate((id) => { const b = document.createElement("button"); b.dataset.lineup = id; document.body.appendChild(b); b.click(); b.remove(); }, id);
await load("/#/"); await p.waitForTimeout(3000); await card("102"); await wait(); s = await at(); ok(landed(s, 102), "a club card's Lineup button from the home page", s);
await load("/#/team/101"); await p.waitForTimeout(3500); await card("102"); await p.waitForTimeout(1500); await wait(); s = await at(); ok(landed(s, 102), "a club card's Lineup button from another club", s);
await card("102"); await wait(); s = await at(); ok(landed(s, 102), "pressed again on the same club", s);
await p.evaluate(() => { location.hash = "#/team/101"; }); await p.waitForTimeout(5000); s = await at(); ok(s.tab === "y05", "the next club opens on its 2005 page as before", s);
ok(!errs.length, "no page errors", errs); await ctx.close(); if (br) await br.close(); console.log(fail ? fail + " FAILED" : "all good"); process.exit(fail ? 1 : 0);

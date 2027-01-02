// 📡 Keep the Cup: tells the Discord bot the moment a charged match is on (Benton, Jan 2 2027: "Does keep the cup find and announce
// when a match has been started like hold the hill?"). Run by .github/workflows/soccer-matches.yml between its readings: while a
// charge is open it reads SmallBall's "on the air" list once a minute. READ-ONLY on SmallBall. The list's scores are never read or sent.
// The bot (cupLive in discord-bot/worker.js) posts it once. It knows it's really us by GitHub's own signed pass for this workflow.
//   SB_COOKIE=... node scripts/cup-live.mjs --until <unix seconds> [--board <file>] [--base ...] [--bot ...] [--every 60]   (--check: posts nothing, see .github/workflows/cup-live-check.yml)
import fs from "fs"; import { execFileSync } from "child_process";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "https://play.smallball.com"), BOT = arg("bot", "https://smallball-bot.bamafan425.workers.dev"), EVERY = +arg("every", 60) * 1e3, END = +arg("until", 0) * 1e3, FILE = arg("board", "");
const COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, ""), nap = (ms) => new Promise((d) => setTimeout(d, Math.max(0, ms)));
const OPEN = ["Open", "Reported"], FINAL_HOURS = 24;

// Which of these matches on the air belongs to an open charge: the same two clubs, and Play was pressed after the charge was made.
export function pick(board, air) {
  const out = [], rank = (no) => (board.holder && board.holder.no === no ? 0 : (board.ladder || []).find((p) => p.no === no)?.rank ?? null);
  for (const c of board.charges || []) {
    if (!OPEN.includes(c.status) || !c.by) continue;
    const by = Date.parse(c.by), made = by - (c.type === "Final" ? FINAL_HOURS : board.rules?.hours || 1) * 3600e3;
    const m = air.filter((x) => { const h = String(x.home_id), a = String(x.away_id), t = Date.parse(x.created_at || x.show_from); return ((h === c.ch.no && a === c.df.no) || (h === c.df.no && a === c.ch.no)) && t >= made && t <= by; })
      .sort((x, y) => x.match_id - y.match_id)[0];
    if (m) out.push({ match: Number(m.match_id), until: m.show_until, type: c.type, need: c.need, title: board.title, ch: { ...c.ch, rank: rank(c.ch.no) }, df: { ...c.df, rank: rank(c.df.no) } });
  }
  return out;
}
const board = () => { if (FILE) return JSON.parse(fs.readFileSync(FILE, "utf8")); execFileSync("git", ["fetch", "-q", "origin", "main"]); return JSON.parse(execFileSync("git", ["show", "origin/main:docs/cup/board.json"], { encoding: "utf8" })); };
async function onAir() {
  const r = await fetch(BASE + "/soccer/api/on-air", { redirect: "error", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "SmallBall-Tools soccer results", Accept: "application/json", Cookie: COOKIE } });
  if (!r.ok) throw new Error("SmallBall said " + r.status);
  return Object.values(await r.json()).filter(Array.isArray).flat().filter((m) => m && m.match_id != null && m.status !== "failed" && !(Date.parse(m.show_until) <= Date.now()));
}
async function pass() {
  const r = await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL + "&audience=smallball-bot", { headers: { Authorization: "Bearer " + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN } });
  return (await r.json()).value;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  if (!COOKIE) { console.error("No SB_COOKIE."); process.exit(1); }
  if (process.argv.includes("--check")) {   // a health check that posts nothing: can we read the list, and does the bot take our pass?
    const air = await onAir(), b = board(), r = await fetch(BOT + "/cup/live", { method: "POST", headers: { Authorization: "Bearer " + (await pass()) }, body: "{}" });
    console.log(`${air.length} on the air, fields: ${Object.keys(air[0] || {}).join(" ")}. Open charges: ${b.charges.length}. Ours on now: ${pick(b, air).length}. Bot: ${r.status} (400 = it knows us, 403 = it doesn't)`);
    process.exit(r.status === 400 ? 0 : 1);
  }
  const said = new Set();
  do {
    const t = Date.now();
    try {
      const b = board(), open = (b.charges || []).some((c) => OPEN.includes(c.status));
      for (const m of open ? pick(b, await onAir()) : []) {
        if (said.has(m.match)) continue;
        const r = await fetch(BOT + "/cup/live", { method: "POST", headers: { "content-type": "application/json", Authorization: "Bearer " + (await pass()) }, body: JSON.stringify(m), signal: AbortSignal.timeout(40000) }), j = await r.json().catch(() => ({}));
        if (j.ok) said.add(m.match); console.log(`match ${m.match}: ${j.ok ? (j.again ? "already announced" : "announced") : "bot said " + r.status + " " + (j.error || "")}`);
      }
    } catch (e) { console.log("cup: " + e.message); }
    if (t + EVERY >= END) break;
    await nap(t + EVERY - Date.now());
  } while (true);
}

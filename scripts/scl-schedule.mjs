// 🎓 SmallBall College League data robot: copies the league's public feeds (https://scl.smallball.fans/developers/) into
// docs/scl/ for smallball.club/scl/, the Club Kit, SBSN, the Round-Up and Discord, so visitors read our one copy.
//   schedule.json   every game and result + who has which school, in our own short form (explained at game() and schools())
//   standings.json, rankings.json (Coaches Poll), brackets.json, honors.json, champions.json (SCL's /history, seasons 1-68):
//                   SCL's own shape and field names, plus "updated" on top
// SCL stays the official record: anything shown from these credits the SmallBall College League and links to its page. No logos.
// Owner names: only the nicknames in honors.json, through our first-name rule.
// Each feed is a full picture, so its file is replaced whole. A feed that can't be read keeps its last good file.
// "updated" = when we last saved a good reading: on every change, and every 3 hours even when nothing changed.
// usage: node scripts/scl-schedule.mjs [folder]    test: node tools/scl-page-test.mjs
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { shown } from "./history.mjs";
const SITE = "https://scl.smallball.fans", V1 = "/api/v1/", HEAD = { accept: "application/json", "user-agent": "smallball-tools-robot" };
const FRESH = 3 * 3600e3;
const text = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);
const id = (v) => (/^\d{1,12}$/.test(String(v == null ? "" : v)) ? String(v) : "");
const time = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? t : 0; };
const runs = (v) => (Number.isInteger(v) && v >= 0 ? v : null);

// One feed game in our short form: ev/kind/name = its event, n = slot, o/c = window opens/closes, a/h = away/home
// (s school, sid school id, id club), st = status, r = result (o outcome, g SmallBall game id, a/h runs, t first pitch or 0)
export function game(g) {
  const side = (s) => ({ s: text(s && s.schoolName, 60), sid: text(s && s.schoolId, 60), id: id(s && s.clubId) });
  const out = { id: text(g.id, 120), ev: text(g.event && g.event.id, 80), kind: text(g.event && g.event.kind, 30), name: text(g.event && g.event.name, 90), n: runs(g.slot),
    o: time(g.opensAt), c: time(g.closesAt), a: side(g.away), h: side(g.home), st: text(g.status, 30) };
  const r = g.result;
  if (r) out.r = { o: text(r.outcome, 30), g: id(r.gameId), a: runs(r.awayRuns), h: runs(r.homeRuns), t: time(r.firstPitchAt) };
  return out.id && out.o && out.c ? out : null;
}
// n = school, sid = school id, conf = conference, st = claimed | available | reserved, id = club, col = school color (when known)
export function schools(d, col = {}) {
  return d.schools.filter((s) => s && ["claimed", "available", "reserved"].includes(s.status))
    .map((s) => ({ n: text(s.name, 60), sid: text(s.id, 60), conf: text(s.conference, 60), st: s.status, id: s.status === "claimed" ? id(s.club) : "", ...(col[s.id] ? { col: col[s.id] } : {}) }))
    .filter((s) => s.n).sort((a, b) => (a.n < b.n ? -1 : 1));
}
// opens = the season's official opening, which SCL counts its weeks from
export function build(dir, feeds, seasons, col) {
  const all = [...new Set(feeds.map((f) => f.season))];
  if (all.length !== 1 || !Number.isInteger(all[0])) throw new Error("the answers are for different seasons: " + all.join(", "));
  const G = new Map(), lock = dir.rosterLock || {}, me = ((seasons && seasons.seasons) || []).find((s) => s.season === all[0]);
  for (const f of feeds) for (const x of f.games) { const g = game(x); if (g) G.set(g.id, g); }
  return { season: all[0], opens: time(me && me.opensAt), open: dir.registrationOpen === true, locked: lock.status === "locked" && lock.target === all[0],
    schools: schools(dir, col), games: [...G.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)) };
}
// SCL's own answer, with every text made safe and owners' nicknames through our name rule
export function clean(v, k) {
  if (Array.isArray(v)) return v.map((x) => clean(x));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, clean(b, a)]));
  if (typeof v !== "string") return v;
  return k === "nickname" ? shown(text(v, 60)) : text(v, 300);
}
// file, feed, the list it must have
export const FEEDS = [["standings.json", "standings", "conferences"], ["rankings.json", "rankings", "rankings"], ["brackets.json", "brackets", "tournaments"], ["honors.json", "honors", "programHonors"], ["champions.json", "history", "champions"]];
export function good(d, list) {
  if (!d || d.apiVersion !== 1 || d.provider !== "scl" || d.environment || !Array.isArray(d[list])) throw new Error("not the answer we know");
  return d;
}
async function get(p, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(SITE + p, { headers: HEAD, signal: AbortSignal.timeout(20000) });
      if (r.status === 413) return null;   // too many games for one answer
      if (!r.ok) throw new Error("answered " + r.status); return await r.json();
    } catch (e) { if (i >= tries) throw new Error(p + ": " + e.message); await new Promise((ok) => setTimeout(ok, 2000 * i)); }
  }
}
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
export function save(file, next, now = Date.now()) {
  const old = read(file), { updated, ...was } = old || {};
  if (old && JSON.stringify(was) === JSON.stringify(next) && now - updated < FRESH) return false;
  fs.writeFileSync(file, JSON.stringify({ updated: now, ...next }).replace(/([[,])(\{"(?:id|n|season|entryId|schoolId|name)":)/g, "$1\n$2") + "\n");
  return true;
}
async function schedule(dirName) {
  const file = path.join(dirName, "schedule.json"), old = read(file), dir = await get("/api/schools");
  if (!dir || !Array.isArray(dir.schools) || !dir.schools.some((s) => s.status === "claimed")) throw new Error("no claimed schools in the answer");
  let feeds = [await get(V1 + "games")];
  if (!feeds[0]) { feeds = []; for (let w = 1; w <= 8; w++) { const f = await get(V1 + "games?week=" + w); if (!f) throw new Error("week " + w + " is too big"); feeds.push(f); } }
  feeds.forEach((f) => good(f, "games"));
  const col = {}; for (const s of (old && old.schools) || []) if (s.col) col[s.sid] = s.col;
  if (dir.schools.some((s) => s.status === "claimed" && !col[s.id])) try { for (const s of good(await get(V1 + "schools"), "schools").schools) if (/^#[0-9a-f]{6}$/i.test(s.color || "")) col[s.schoolId] = s.color; } catch (e) { console.log("No school colors this time (" + e.message + ")."); }
  const next = build(dir, feeds, good(await get(V1 + "seasons"), "seasons"), col);
  if (old && old.season === next.season && old.games.length && !next.games.length) throw new Error("every game is gone");
  return save(file, next) ? next.games.length + " games" : "";
}
async function main(dirName) {
  const did = [], bad = [];
  const one = async (name, f) => { try { const r = await f(); if (r) did.push(name + (typeof r === "string" ? " (" + r + ")" : "")); } catch (e) { bad.push(name + ": " + e.message); } };
  await one("schedule.json", () => schedule(dirName));
  for (const [file, feed, list] of FEEDS) await one(file, async () => { const { ...d } = clean(good(await get(V1 + feed), list)); return save(path.join(dirName, file), d); });
  console.log(did.length ? "Saved " + did.join(", ") + "." : "No change.");
  if (bad.length) { console.log("Kept the last copy of " + bad.join("; ")); if (bad.length > FEEDS.length) process.exitCode = 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2] || "docs/scl");

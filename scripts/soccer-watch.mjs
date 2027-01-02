// ⚽ Soccer watch robot (Benton, Dec 26 2026: "keep an eye on it soon as it goes live"). Reads SmallBall Soccer's public page about
// every half hour, signed out, and notes in docs/soccer/status.json when its version changes or when it stops saying "invite only".
// smallball.club/soccer/ shows that as its status line and Version tracker. One page read a time, no cookie; it never touches the game's
// own data (/soccer/api needs a sign-in). Writes only when something changed. Run by .github/workflows/soccer-watch.yml.
//   status.json  { v, state: "alpha" | "changed", ver, since (state began), log: [[when, state, version], ...newest first] }
//   node scripts/soccer-watch.mjs [--url https://play.smallball.com/soccer] [--out docs/soccer/status.json]
import fs from "fs";
import { pathToFileURL } from "url";

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };

// The page as text → what it says about itself, or null if this isn't the soccer page (an error page must never count as news)
// Since opening day (v0.9.62) the page keeps its old "invite only" words in its code but tells everyone to start a club, so those words win once the season has begun.
const START = Date.UTC(2027, 0, 1, 8);
export function look(html, now = Date.now()) {
  if (!/<title>[^<]*Soccer[^<]*<\/title>/i.test(html) || html.length < 20000) return null;
  const v = /(?:>|["'`\s])v(\d+\.\d+\.\d+)\s*</.exec(html);
  const open = now >= START && /Everyone can start a club/i.test(html);
  return { state: !open && /invite only/i.test(html) ? "alpha" : "changed", ver: v ? v[1] : "" };
}
export function next(old, now, at) {
  if (!now || (old && old.state === now.state && (old.ver === now.ver || !now.ver))) return null;
  const ver = now.ver || (old && old.ver) || "";
  return { v: 1, state: now.state, ver, since: old && old.state === now.state ? old.since : at, log: [[at, now.state, ver], ...((old && old.log) || [])].slice(0, 50) };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const out = arg("out", "docs/soccer/status.json");
  let old = null; try { old = JSON.parse(fs.readFileSync(out, "utf8")); } catch { }
  const r = await fetch(arg("url", "https://play.smallball.com/soccer"), { signal: AbortSignal.timeout(45000) }).catch((e) => ({ ok: false, status: e.message }));
  if (!r.ok) { console.log("No answer (" + r.status + "). Trying again next time."); process.exit(0); }
  const now = look(await r.text()), s = next(old, now, new Date().toISOString().slice(0, 16) + "Z");
  console.log(now ? `Page says: ${now.state}, version ${now.ver || "?"}` : "That isn't the soccer page. Nothing saved.");
  if (s) { fs.writeFileSync(out, JSON.stringify(s) + "\n"); console.log("Saved."); }
}

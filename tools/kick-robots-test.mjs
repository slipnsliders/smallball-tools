// Test for scripts/kick-robots.sh with a stand-in `gh` (nothing is really started). usage: node tools/kick-robots-test.mjs
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kick-"));
fs.writeFileSync(path.join(dir, "gh"), `#!/usr/bin/env bash
if [ "$1" = api ]; then case "$2" in *pages.yml*) r="$T_PUB";; *path=docs*) r="$T_SAVED";; *player-leaders*) r="$T_LEADERS";; *plays.yml*) r="$T_PLAYS";; *season-snapshot*) r="$T_SNAP";; *) r="$T_STATS";; esac; [ "$r" = fail ] && exit 1; echo "$r"; exit 0; fi
echo "$3" >> "$T_OUT"; [ "$T_NOSTART" = 1 ] && exit 1; exit 0
`, { mode: 0o755 });
let bad = 0;
const ago = (m) => Math.floor(Date.now() / 1000) - m * 60;
function run(name, leaders, stats, want, env = {}) {
  const out = path.join(dir, "out"); fs.writeFileSync(out, "");
  const r = spawnSync("bash", ["scripts/kick-robots.sh"], { encoding: "utf8", env: { ...process.env, PATH: dir + ":" + process.env.PATH, GITHUB_REPOSITORY: "a/b", T_LEADERS: leaders, T_STATS: stats, T_OUT: out, T_PLAYS: `completed ${ago(60)}`, T_SNAP: `completed ${ago(5)}`, T_PUB: `completed ${ago(5)}`, T_SAVED: `${ago(30)}`, ...env } });
  const got = fs.readFileSync(out, "utf8").trim().split("\n").filter(Boolean).join(" ");
  const ok = r.status === 0 && got === want; if (!ok) bad++;
  console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : `: got "${got}" exit ${r.status}\n${r.stdout}${r.stderr}`));
}
run("both late: both start", `completed ${ago(300)}`, `completed ${ago(31)}`, "player-leaders.yml archive.yml");
run("both fresh: nothing", `completed ${ago(5)}`, `completed ${ago(28)}`, "");
run("one going, one queued: nothing", `in_progress ${ago(300)}`, `queued ${ago(300)}`, "");
run("GitHub won't answer for one: the other still starts", "fail", `completed ${ago(60)}`, "archive.yml");
run("never ran / odd answer: nothing", "null null", "", "");
run("start refused: no crash", `completed ${ago(60)}`, `completed ${ago(5)}`, "player-leaders.yml", { T_NOSTART: "1" });
run("plays robot after 3 hours", `completed ${ago(5)}`, `completed ${ago(5)}`, "plays.yml", { T_PLAYS: `completed ${ago(181)}` });
run("season snapshot after 20 minutes", `completed ${ago(5)}`, `completed ${ago(5)}`, "season-snapshot.yml", { T_SNAP: `completed ${ago(21)}` });
const idle = [`completed ${ago(5)}`, `completed ${ago(5)}`];
run("website, a save since the last publish: publish", ...idle, "pages.yml", { T_PUB: `completed ${ago(9)}`, T_SAVED: `${ago(4)}` });
run("website, a save just before it: publish once more", ...idle, "pages.yml", { T_PUB: `completed ${ago(9)}`, T_SAVED: `${ago(10)}` });
run("website, a publish is going and a newer save came: one waits behind it", ...idle, "pages.yml", { T_PUB: `in_progress ${ago(3)}`, T_SAVED: `${ago(1)}` });
run("website, a publish is already waiting: nothing", ...idle, "", { T_PUB: `pending ${ago(1)}`, T_SAVED: `${ago(0)}` });
run("website, GitHub won't say: nothing", ...idle, "", { T_PUB: "fail", T_SAVED: `${ago(1)}` });
run("website, no publish has ever run: nothing", ...idle, "", { T_PUB: "null null", T_SAVED: `${ago(1)}` });
fs.rmSync(dir, { recursive: true });
console.log(bad ? bad + " failed" : "All good"); process.exit(bad ? 1 : 0);

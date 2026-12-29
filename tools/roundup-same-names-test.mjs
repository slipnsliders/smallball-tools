// 🗞 The Morning Round-Up must name the same Ace, Hill spots and league leaders in every section (Benton, Dec 29).
// Runs Tournament Central's own Round-Up code on made-up boards with an SBSN Hill Report and League Update that are a day old.
//   node tools/roundup-same-names-test.mjs [folder to save the two papers in]
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import { fileURLToPath } from "node:url";
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), out = process.argv[2];
const NOW = Date.parse("2026-12-29T09:45:00Z"), RD = Date;
class D extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : any(), apply: () => null });
const team = (id, n, x) => ({ id, n, st: 9, ...x });
const files = {
  "hill/board.json": { reach: 3, seasonName: "Test Ladder", ace: { name: "NewAce", club: "New Club", clubId: "1", rdef: 1, pts: 150, reign: 61, since: "2026-12-28T20:29:09Z" },
    ladder: [{ rank: 1, name: "Top", club: "Top Club", clubId: "3", pts: 9 }, { rank: 2, name: "OldAce", club: "Old Club", clubId: "2", pts: 10 }],
    reigns: [{ n: 61, name: "NewAce", start: "2026-12-28T20:29:09Z", end: "" }, { n: 60, name: "OldAce", end: "2026-12-28T20:29:09Z", endedBy: "NewAce" }],
    farm: { ace: { name: "Farmer", clubId: "4" }, ladder: [] } },
  "owners/owners.json": { season: "Season 486", leagues: { 1: "First" }, opened_at: "2026-12-05T00:00:00Z", closes_at: "2027-01-02T02:00:00Z", owners: [
    { n: "OldAce", teams: [team(2, "Old Club", { pl: [1, 2, 10, "", 9, 5], hill: { k: "hill", ace: 1 } })] },
    { n: "NewAce", teams: [team(1, "New Club", { pl: [1, 1, 10, "", 11, 5], hill: { k: "hill", rk: 3 } })] }] },
};
const card = (o) => ({ type: "card", rows: [], clubs: [], t: NOW - 27 * 36e5, ...o });
let recaps = [card({ fmt: "hill", hill: true, title: "OldAce holds the Hill", lines: ["OldAce holds the Hill, with one defense this reign."], rows: [["♠", "OldAce", "110 pts"]] }),
  card({ fmt: "league", lg: 1, title: "First League: Old Club on top", lines: ["Old Club lead the First League at 9 and 4."] }),
  card({ fmt: "league", lg: 7, title: "Seventh League: Gone on top", lines: ["Gone lead."] }),
  card({ fmt: "tour", tour: "x", title: "Champs win the Cup", lines: ["Final: Champs beat Others."] })];
const c = vm.createContext({ console, Date: D, Logger: { log() {} }, SpreadsheetApp: any(),
  Utilities: { computeDigest: () => [1, 2, 3], DigestAlgorithm: {}, Charset: {}, base64EncodeWebSafe: () => "x", sleep() {}, formatDate: (d, z, f) => {
    if (f === "yyyy-MM-dd") return new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(d);
    if (f === "EEEE") return new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "long" }).format(d);
    return new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "long", month: "long", day: "numeric" }).format(d); } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) }, CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  UrlFetchApp: { fetchAll: (a) => a.map(() => ({ getResponseCode: () => 404, getContentText: () => "" })), fetch: (u) => {
    u = String(u).split("?")[0]; const f = /\/recaps$/.test(u) ? { recaps } : files[Object.keys(files).find((k) => u.endsWith(k))];
    return { getResponseCode: () => f ? 200 : 404, getContentText: () => f ? JSON.stringify(f) : "" }; } } });
vm.runInContext(fs.readFileSync(path.join(R, "tournament-script/SmallBallTournament.gs"), "utf8"), c);
const run = (s) => vm.runInContext(s, c); let bad = 0;
const ok = (t, v) => { console.log((v ? "ok   " : "FAIL ") + t); if (!v) bad++; };
run("var X = ruData_()");
for (const app of [false, true]) {
  const h = run(`ruMail_("a@b.c", X, ["1", "2"], odItems_(X, ["1", "2"], ["1", "2"]), "cwn", ${app}, null)`), t = h.replace(/<[^>]*>/g, " ").replace(/\s+/g, " "), w = app ? "app paper: " : "email: ";
  if (out) fs.writeFileSync(path.join(out, app ? "app.html" : "email.html"), '<meta charset=utf-8><body style="max-width:640px;margin:auto;background:#fbf6e8">' + h);
  ok(w + "news names the current Ace", /New King of the Hill: NewAce/.test(t));
  ok(w + "Hill Report names the same Ace", /NewAce holds the Hill/.test(t) && !/OldAce holds the Hill/.test(t));
  ok(w + "Hill Report says who lost the mound", /took the mound from OldAce on Monday/.test(t));
  ok(w + "your clubs use the current Hill spot", /Hold the Hill #2/.test(t) && !/Hold the Hill #3/.test(t));
  ok(w + "League Update matches the standings", /New Club lead the First League at 11–5, 1 game up on Old Club/.test(t) && !/Old Club on top/.test(t));
  ok(w + "a card we can't check is left out", !/Gone/.test(t));
  ok(w + "tournament results stay", /Champs win the Cup/.test(t));
}
delete files["hill/board.json"]; run("X = ruData_()");
ok("no Hill board: no Hill Report", !run("X.WU").some((x) => x.fmt === "hill"));
process.exit(bad ? 1 : 0);

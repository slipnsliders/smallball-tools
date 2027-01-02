// 🎓 Writes docs/featured/scl-schools.json (letters, colors and rivals of the SmallBall College League's schools) from the
// kit's own tables (SCHOOL_COL, schoolStyle and RIVALS in club-kit/extension/kit.js), so a school looks the same everywhere.
// Plain colors and our own letters, never a logo. Keyed by SCL's school id. After changing a color or a rival in kit.js, run:
//   node tools/scl-schools-json.mjs          (--check only says whether the file is up to date)
import fs from "fs"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), out = path.join(root, "docs/featured/scl-schools.json");
const kit = fs.readFileSync(path.join(root, "club-kit/extension/kit.js"), "utf8");
const cut = (a, b) => { const i = kit.indexOf(a), j = kit.indexOf(b, i); if (i < 0 || j < 0) throw new Error("Not in kit.js: " + a); return kit.slice(i, j + b.length); };
const { SCHOOL_COL, RIVALS, schoolStyle } = new Function(cut("const SCHOOL_COL", "\n") + cut("const RIVALS", "\n") + cut("function schoolStyle", "\n  }\n") + "return { SCHOOL_COL, RIVALS, schoolStyle };")();
const T = { Alabama: "BAMA", Arizona: "ARIZ", "Arizona State": "ASU", Arkansas: "ARK", Auburn: "AUB", BYU: "BYU", Baylor: "BAY", "Boston College": "BC", California: "CAL", Cincinnati: "CIN", Clemson: "CLEM", Colorado: "COLO", Duke: "DUKE", Florida: "FLA", "Florida State": "FSU", Georgia: "UGA", "Georgia Tech": "GT", Houston: "HOU", Illinois: "ILL", Indiana: "IU", Iowa: "IOWA", "Iowa State": "ISU", Kansas: "KU", "Kansas State": "KSU", Kentucky: "UK", LSU: "LSU", Louisville: "LOU", Maryland: "MD", Miami: "MIA", Michigan: "MICH", "Michigan State": "MSU", Minnesota: "MINN", "Mississippi State": "MSST", Missouri: "MIZ", "NC State": "NCST", Nebraska: "NEB", "North Carolina": "UNC", Northwestern: "NU", "Notre Dame": "ND", "Ohio State": "OSU", Oklahoma: "OU", "Oklahoma State": "OKST", "Ole Miss": "MISS", Oregon: "ORE", "Penn State": "PSU", Pittsburgh: "PITT", Purdue: "PUR", Rutgers: "RUTG", SMU: "SMU", "South Carolina": "SCAR", Stanford: "STAN", Syracuse: "SYR", TCU: "TCU", Tennessee: "TENN", Texas: "TEX", "Texas A&M": "TAMU", "Texas Tech": "TTU", UCF: "UCF", UCLA: "UCLA", USC: "USC", Utah: "UTAH", Vanderbilt: "VAN", Virginia: "UVA", "Virginia Tech": "VT", "Wake Forest": "WAKE", Washington: "WASH", "West Virginia": "WVU", Wisconsin: "WIS" };
const slug = (n) => (n === "Miami" ? "miami-fl" : n.toLowerCase().replace(/[^a-z0-9]+/g, "-")), bad = [];
for (const x of RIVALS) { const p = x.split("~"); if (p.length !== 2 || p.some((n) => !SCHOOL_COL.has(n)) || p.slice().sort().join("~") !== x) bad.push(x); }
if (bad.length) { console.error("RIVALS in kit.js: unknown school or not in A to Z order: " + bad.join(", ")); process.exit(1); }
const letters = Object.values(T); if (new Set(letters).size !== letters.length) { console.error("Two schools share the same letters"); process.exit(1); }
const J = {};
for (const n of [...SCHOOL_COL.keys()].filter((n) => T[n]).sort()) {
  const [, bg, bd, fg] = /--sb:(#\w{6});--sc:(#\w{6});--st:(#\w{6})/.exec(schoolStyle(n));
  J[slug(n)] = { n, t: T[n], bg, fg, bd, rivals: [...RIVALS].map((x) => x.split("~")).filter((p) => p.includes(n)).map((p) => slug(p[0] === n ? p[1] : p[0])) };
}
const text = "{\n" + Object.entries(J).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}\n";
if (process.argv.includes("--check")) { const same = fs.existsSync(out) && fs.readFileSync(out, "utf8") === text; console.log(same ? "scl-schools.json is up to date" : "scl-schools.json is out of date: run node tools/scl-schools-json.mjs"); process.exit(same ? 0 : 1); }
fs.writeFileSync(out, text); console.log(Object.keys(J).length + " schools written");

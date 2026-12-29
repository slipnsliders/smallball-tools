// ⚔️ The club buttons on "Challenge as", the "Playing as" pill, the Games page switcher and the Play box, plus the star gap lock and the safe mode
// banner, must keep their styles in every edition (Dec 28: Club Kit 1.440.0 cut them out by accident). usage: node tools/chas-style-test.mjs
import fs from "fs"; import path from "path"; import url from "url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."); let bad = 0;
const need = ["#sbx-chas {", "#sbx-chas .chx-ch", "#sbx-chas button,", "#sbx-chas button.on", "#sbx-chpill {", "#sbx-chpill .chx-pt {", "#sbx-gmsel {", "#sbx-gmsel button[data-chas] {", "#sbx-dlgc {", "#sbx-dlgc button[data-chas] {", "#dlg.sbx-gap #dlg-go {", "#sbx-dlgtoast {", "#sbx-safe {", "main .gp-me.sbx-gms {"];
for (const f of ["club-kit/extension/kit.js", "club-kit/phone/SmallBall-Club-Kit.user.js", "club-kit/ipad/SmallBall-Club-Kit-iPad.user.js"]) { const s = fs.readFileSync(path.join(root, f), "utf8"), miss = need.filter((x) => !s.includes(x)); console.log((miss.length ? "  FAIL " : "  ok   ") + f + (miss.length ? "  missing " + miss.join(" · ") : "")); bad += miss.length; }
process.exit(bad ? 1 : 0);

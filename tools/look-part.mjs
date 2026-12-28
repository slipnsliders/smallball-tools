// 🎨 One Look setting (2005 or Modern): the Leagues button, the 🧰 menu, All settings and My Club Kit all change the same thing, the colors
// sit inside Modern, and the kit's own pages follow day and night. Run by y05-pages-test.mjs --part=look
export default async ({ p, P, ok, wait, go, fits, shots, path, ed }) => {
  const pic = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, n + ".png") }); }, js = (s) => p.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, s);
  const now = () => p.evaluate(() => ({ vin: document.documentElement.classList.contains("sbx-vin"), pre: JSON.parse(localStorage.getItem("sbx-palette") || "{}").preset, own: localStorage.getItem("sbx-y05-look") })), page = () => p.$eval(P, (e) => e.classList.contains("y5m"));
  // someone who picked Modern for the Leagues only, before there was one setting: kept until they press
  await p.evaluate(() => localStorage.setItem("sbx-y05-look", "m")); await go("#/season"); await p.waitForSelector(P + " .y5-doors", { timeout: 15000 }); await wait(1200);
  ok(await page() && (await now()).vin, "an older Modern pick on the Leagues still counts"); await js(P + " [data-y5look]"); await wait(700); let s = await now(); ok(!(await page()) && s.vin && s.own === null, "one press: 2005 everywhere", s);
  await js(P + " [data-y5look]"); await wait(700); s = await now(); ok(await page() && !s.vin && s.pre === "smallball", "one press: Modern everywhere", s); ok(await fits(), "nothing runs off the side");
  // All settings
  const openSet = async () => { await p.evaluate(() => document.dispatchEvent(new CustomEvent("sbx-open-settings", { detail: "" }))); await wait(900); };
  if (!ed) {
    await openSet(); let n = await p.$$eval("#sbx-set #ss-colors [data-look]", (B) => B.map((b) => b.textContent.trim() + b.getAttribute("aria-pressed"))); ok(n.join() === "🕰️ 2005false,✨ Moderntrue", "settings: two looks, Modern picked", n); ok((await p.$$("#ss-colors [data-pal]")).length === 14, "the colors are inside Modern"); await p.evaluate(() => document.querySelector("#ss-colors").scrollIntoView()); await pic("look-set-modern");
    await js('#ss-colors [data-pal="nord"]'); await wait(400); ok((await now()).pre === "nord", "a color set"); await js('#ss-colors [data-look="classic"]'); await wait(500); s = await now(); ok(s.vin && !(await p.$("#ss-colors [data-pal]")), "2005: no color sets", s); await pic("look-set-2005");
    await js('#ss-colors [data-look="smallball"]'); await wait(500); s = await now(); ok(s.pre === "nord" && !s.vin, "Modern remembers your colors", s); await js('#ss-colors [data-pal="smallball"]'); await wait(300);
    ok(!(await p.$('#sbx-set [data-f="vintage"]')), "no switch left for the old look button"); await p.reload(); await wait(4500);
    // the 🧰 menu
    await p.click("#sbx-set-launch"); await wait(500); const it = await p.$('#sbx-kitmenu [data-k="look"]'); if (it) { ok(/Look: Modern/.test(await it.innerText()), "🧰 menu says which look"); await pic("look-menu"); await it.click(); await wait(600); ok((await now()).vin, "🧰 menu: back to 2005"); await p.evaluate(() => { const v = JSON.parse(localStorage.getItem("sbx-palette")); v.preset = "smallball"; localStorage.setItem("sbx-palette", JSON.stringify(v)); }); await p.reload(); await wait(4500); } else ok(false, "🧰 menu has the look");
  }
  // the kit's own pages follow day and night in Modern
  const ink = async () => { await go("#/tickets"); await p.waitForSelector("#sbx-hpage", { timeout: 9000 }); await wait(900); return p.evaluate(() => { const c = getComputedStyle(document.querySelector("#sbx-hpage")).color.match(/[\d.]+/g).map(Number); return (c[0] + c[1] + c[2]) / 3; }); };
  ok((await ink()) < 90, "Modern by day: a kit page is light"); await pic("look-day"); await p.evaluate(() => localStorage.setItem("sb.theme", "dark")); await p.reload(); await wait(4500); ok((await ink()) > 180, "Modern by night: it is dark"); await pic("look-night");
};

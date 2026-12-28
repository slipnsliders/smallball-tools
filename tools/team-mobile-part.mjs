// 📱 The team page, Help, Shop and News on a phone and an iPad, in the 2005 look and in Modern, day and night (used by team-page-2005-test.mjs --phone / --ipad)
export default async function ({ p, T, ok, wait, vis, shot, ed, ME, OPP }) {
  const tag = ed.split(" ")[0].toLowerCase(), go = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await wait(1800); };
  // what runs past the side of the screen and can't be scrolled to
  const off = () => p.evaluate(() => { const W = document.documentElement.clientWidth, slides = (e) => { for (; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX)) return true; return false; };
    return [...document.querySelectorAll("#sbx-tp5 *, #sbx-y05p *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.right > W + 1 && !slides(e.parentElement); }).map((e) => e.tagName + "." + e.className + " " + Math.round(e.getBoundingClientRect().right)).slice(0, 6); });
  const small = () => p.evaluate(() => [...document.querySelectorAll("#sbx-tp5 .tp5-try button, #sbx-tp5 .tp5-go :is(a, button), #sbx-y05p .tp5-try button")].filter((b) => { const r = b.getBoundingClientRect(); return r.height && r.height < 30; }).map((b) => b.textContent.trim().slice(0, 20) + " " + Math.round(b.getBoundingClientRect().height)).slice(0, 6));
  for (const [look, night] of [["classic", 0], ["classic", 1], ["smallball", 0], ["smallball", 1]]) {
    const nm = ed + " " + (look === "classic" ? "2005" : "Modern") + (night ? " night" : "");
    await p.evaluate(([l, n]) => { localStorage.setItem("sbx-pal-2005", "1"); localStorage.setItem("sbx-palette", JSON.stringify({ preset: l })); localStorage.setItem("sb.theme", n ? "dark" : "light"); }, [look, night]);
    await p.evaluate((h) => { location.hash = h; }, "#/team/" + ME); await p.reload(); await p.waitForSelector(T + " .tp5-men", { timeout: 25000 }); await wait(2500);
    ok(await vis(T) && !(await vis("main > .teamhead")) && !(await vis("main table.squad")), nm + ": the team page opens in the new layout"); let o = await off(); ok(!o.length, nm + ": nothing off the side", o); o = await small(); ok(!o.length, nm + ": buttons are easy to tap", o); await shot(tag + "-" + look + night + "-team");
    await go("#/team/" + OPP); o = await off(); ok(await vis(T) && !o.length, nm + ": another club too", o); if (night) continue; await shot(tag + "-" + look + "-opp");
    for (const h of ["library", "shop", "news"]) { await go("#/" + h); o = await off(); ok(await vis("#sbx-y05p") && !o.length, nm + ": " + h, o); await shot(tag + "-" + look + "-" + h); }
  }
  await go("#/team/" + ME); await p.click('#sbx-tsec [data-tsec="squad"]'); await wait(500); ok(!(await vis(T)) && await p.evaluate(() => [...document.querySelectorAll("main > [data-sbxsec=squad]")].some((e) => e.getBoundingClientRect().height > 100)), "the Squad tab is one tap away"); await p.click('#sbx-tsec [data-tsec="y05"]'); await wait(400);
  await p.click(T + " [data-tp5build]"); await wait(400); let o = await off(); ok(!o.length, "🧩 Build my page fits", o); await shot(tag + "-build"); await p.click(T + " [data-tp5build]");
  await p.click(T + " [data-tp5off]"); await wait(900); ok(!(await p.$(T)) && await vis("main > .teamhead") && await vis("#sbx-vin05"), "↩ Today's layout, with a way back"); await shot(tag + "-old"); await p.click("#sbx-vin05"); await wait(900); ok(await vis(T), "↩ New layout");
}

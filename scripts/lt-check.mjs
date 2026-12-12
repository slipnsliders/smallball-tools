// TEMPORARY check (Dec 12): what in a club profile shows training? Prints IDs and numbers only.
const BASE = "https://play.smallball.com", COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const H = { Accept: "application/json", Cookie: COOKIE, "User-Agent": "SmallBall-Tools owners check" };
const j = async (p) => { const r = await fetch(BASE + p, { headers: H }); return r.ok ? r.json() : { err: r.status }; };
for (const id of [654, 8897, 3249, 1064]) {
  const p = await j(`/teams/${id}/profile`);
  const ro = p.roster || [];
  console.log(id, "lt", p.last_trained_at, "passive", JSON.stringify(p.passive_training), "trained", JSON.stringify(p.trained).slice(0, 120), "holiday", p.holiday_until);
  console.log("  overall:", ro.slice(0, 9).map((m) => m.overall).join(" "), "| season keys:", Object.keys(ro[0] && ro[0].season || {}).slice(0, 12).join(","), "| career sample:", JSON.stringify(ro[0] && ro[0].career).slice(0, 120));
  console.log("  player keys:", JSON.stringify(ro[0]).slice(0, 300));
  console.log("  history:", JSON.stringify(p.history).slice(0, 200), "| games:", JSON.stringify(p.games).slice(0, 150), "| met:", JSON.stringify(p.met).slice(0, 100));
}

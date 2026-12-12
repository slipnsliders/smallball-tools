// TEMPORARY check (Dec 12): compare the Team Explorer's last_trained_at with each club's profile. Prints IDs and times only.
const BASE = "https://play.smallball.com", COOKIE = (process.env.SB_COOKIE || "").trim().replace(/^cookie:\s*/i, "");
const H = { Accept: "application/json", Cookie: COOKIE, "User-Agent": "SmallBall-Tools owners check" };
const j = async (p) => { const r = await fetch(BASE + p, { headers: H }); return r.ok ? r.json() : { err: r.status }; };
const ex = await j("/explorer/teams?sort=id&dir=asc&page=0&size=200&set=all&status=active");
const rows = (ex.rows || []).slice(0, 200);
const pick = [654, 55139, 579368].map((id) => rows.find((r) => r.team_id === id) || { team_id: id }).concat(rows.filter((_, i) => i % 9 === 0).slice(0, 20));
for (const id of [654, 55139, 579368]) { const e = await j(`/explorer/teams?sort=id&dir=asc&page=0&size=10&set=all&status=active&q=${id}`); console.log('explorer q', id, JSON.stringify((e.rows || []).filter((r) => r.team_id === id).map((r) => r.last_trained_at))); }
let same = 0, diff = 0;
for (const r of pick) {
  const p = await j(`/teams/${r.team_id}/profile`);
  const keys = Object.keys(p || {}).filter((k) => /train|tp|at$|time/i.test(k));
  const ro = (p.roster || []);
  const tp = ro.map((m) => +m.tp || 0), tpMax = Math.max(0, ...tp);
  const e = r.last_trained_at, q = p.last_trained_at;
  if (e === q) same++; else diff++;
  console.log(r.team_id, "explorer:", e, "| profile:", q, "| server:", p.server_time, "| tp min/med/max:", Math.min(...tp), tp.sort((a, b) => a - b)[tp.length >> 1], tpMax, "| keys:", keys.join(","), "| trained:", JSON.stringify(p.trained || null).slice(0, 80));
  await new Promise((s) => setTimeout(s, 300));
}
console.log("same", same, "diff", diff);
const s0 = (await j("/teams/" + pick[0].team_id + "/profile")); console.log("profile keys:", Object.keys(s0).join(","));
console.log("roster keys:", Object.keys((s0.roster || [])[0] || {}).join(","));

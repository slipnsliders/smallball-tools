(() => {
  const MODES = { 2: ["⛳ The Range", "Topgolf targets at League field", "The Range (League field)"],
                  5: ["⛳ Long Range", "Topgolf targets at World Park", "Long Range (World Park)"],
                  11: ["🎯 Jurassic Darts", "darts 301 at Jurassic Park", "Jurassic Darts"] };

  const TARGETS = {
    2: [[10, 0, 90, 18], [20, -70, 170, 18], [20, 70, 170, 18], [30, -111, 218, 20], [30, 111, 218, 20],
        [40, -52, 243, 18], [40, 52, 243, 18], [50, 0, 272, 16]],
    5: [[10, -140, 205, 24], [10, 140, 215, 24], [20, -70, 245, 22], [20, 70, 245, 22], [30, 0, 255, 20],
        [40, -55, 300, 20], [40, 60, 292, 20], [50, 0, 316, 14]],
  };
  const DARTS = { 11: { nests: [[-112, 198, 14], [130, 210, 14]], cx: 0, cy: 215, r: 60, bull: .10, outer: .20, t0: .45, t1: .58, d0: .85 } };
  const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]; // clockwise from centre field
  function dart(at, b) {
    const dx = at.x - b.cx, dy = at.y - b.cy, f = Math.hypot(dx, dy) / b.r;
    if (f > 1) {
      for (const [x, y, r] of b.nests || []) if (Math.hypot(at.x - x, at.y - y) <= r) return { pts: 25, label: "Raptor nest", ring: 30 };
      return null;
    }
    if (f <= b.bull) return { pts: 50, label: "BULLSEYE", ring: 50 };
    if (f <= b.outer) return { pts: 25, label: "Outer bull", ring: 40 };
    const ang = (Math.atan2(dx, dy) * 180 / Math.PI + 360 + 9) % 360, n = ORDER[Math.floor(ang / 18)];
    if (f >= b.d0) return { pts: n * 2, label: `Double ${n}`, ring: 30 };
    if (f >= b.t0 && f <= b.t1) return { pts: n * 3, label: `Treble ${n}`, ring: 50 };
    return { pts: n, label: `${n}`, ring: 20 };
  }
  const HOMER = 25, WALL = 15;
  const BONUS = { 5: { hr: 100, wall: 30 } }; // per park: { hr, wall } in place of HOMER / WALL
  const COLORS = { 10: "#facc15", 20: "#fb923c", 30: "#38bdf8", 40: "#a78bfa", 50: "#f43f5e" };
  const PARK_COLORS = { 5: { 10: "#ff5a5a", 20: "#ffd83a", 30: "#56f0a0", 40: "#5aa2ff", 50: "#d99bff" } }; // match the skin

  function score(hit, parkId) {
    const pts = hit && hit.path && hit.path.points;
    if (!Array.isArray(pts) || !pts.length) return null;
    const rings = TARGETS[parkId] || [], board = DARTS[parkId];
    let ruling = null, foulAt = null, land = null, wallFly = null;
    for (const p of pts) {
      const a = p && p.action, at = p && p.at;
      if (!a || !at) continue;
      if (a === "FLY_HOMERUN") return { pts: (BONUS[parkId] || {}).hr || HOMER, label: "Home run", at, t: p.t };
      if (!ruling && (a === "FOUL" || a === "FLY_FOUL" || a === "BALL_OUTSIDE")) { ruling = "foul"; foulAt = p; }
      if (!ruling && a === "FAIR") ruling = "fair";
      if (a === "WALL" && !land && !wallFly) wallFly = p;
      if (!land && (at.z || 0) <= 0.5) land = p;
      if (ruling && (land || wallFly)) break;
    }
    if (ruling === "foul") { const f = land || foulAt; return { pts: 0, label: "Foul", at: f.at, t: f.t, miss: true }; }
    if (wallFly) return { pts: (BONUS[parkId] || {}).wall || WALL, label: "Off the wall", at: wallFly.at, t: wallFly.t };
    if (!land) return null;
    const at = land.at;
    if (board) {
      const d = dart(at, board);
      return d ? Object.assign(d, { at, t: land.t }) : { pts: 0, label: "Off the board", at, t: land.t, miss: true };
    }
    for (const [v, x, y, r] of rings) {
      const d = Math.hypot(at.x - x, at.y - y);
      if (d <= r / 3) return { pts: v * 2, label: `Bullseye ${v} ×2`, at, t: land.t, ring: v };
      if (d <= r) return { pts: v, label: `${v} target`, at, t: land.t, ring: v };
    }
    return { pts: 0, label: "Missed the targets", at, t: land.t, miss: true };
  }

  try { window.sbxFunModes = { v: 1, MODES, TARGETS, DARTS, BONUS, score }; } catch (_) {}


})();
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const game = (id) => fetch("/games/" + id, { headers: { Accept: "application/json" } })
    .then((r) => (r.status === 200 ? r.json() : { _status: r.status })).catch(() => ({ _status: 0 }));

  function side(team) {
    return { id: team.id, name: team.name, pts: 0, inPlay: 0, scored: 0, bulls: 0, hr: 0, best: null, legs: 0, left: 301, busts: 0 };
  }

  function summarize(F, parkId, hits, j) {
    const S = [side({ id: j.away_team_id, name: j.away_name }), side({ id: j.home_team_id, name: j.home_name })];
    const darts = !!F.DARTS[parkId];
    for (const [s, res] of hits) {
      if (!res) continue;
      const t = S[s];
      t.inPlay++;
      if (res.pts > 0) t.scored++;
      t.pts += res.pts;
      if (/^bull/i.test(res.label)) t.bulls++;
      if (res.label === "Home run") t.hr++;
      if (!t.best || res.pts > t.best.pts) t.best = { pts: res.pts, label: res.label };
      if (darts && res.pts > 0) {
        if (res.pts > t.left) t.busts++;
        else if (res.pts === t.left) { t.legs++; t.left = 301; }
        else t.left -= res.pts;
      }
    }
    if (!darts) for (const t of S) { delete t.legs; delete t.left; delete t.busts; }
    return S;
  }

  async function scoreGame(id, j) {
    const F = window.sbxFunModes;
    if (!F) throw new Error("range.js (window.sbxFunModes) is not loaded on this page");
    j = j || await game(id);
    if (!j || j._status || j.status !== "final") return { id, skip: "not final" };
    if (!F.MODES[j.park_id]) return null;
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0";
    f.src = "/training?watch=" + id;
    document.body.appendChild(f);
    try {
      let w = null, sb = null;
      for (let i = 0; i < 200; i++) {
        await sleep(100);
        w = f.contentWindow; sb = w && w.smallball;
        if (sb && sb.park && sb.park.id === j.park_id && String(sb.seed) === String(j.seed) && w.document.getElementById("rv-inn")) break;
        sb = null;
      }
      if (!sb) return { id, error: "player did not load" };
      const hits = [];
      let h = sb.hit;
      Object.defineProperty(sb, "hit", {
        configurable: true, get: () => h,
        set: (v) => { h = v; if (v && v.path && v.path.points) hits.push([sb.top ? 0 : 1, F.score(v, j.park_id)]); },
      });
      const b = w.document.createElement("button");
      b.dataset.inn = "99"; b.style.display = "none";
      w.document.getElementById("rv-inn").appendChild(b);
      b.click(); // fast-forward to the end of the game
      for (let i = 0; i < 50 && sb.phase !== "result"; i++) await sleep(100);
      const sc = sb.score || [];
      if (sb.phase !== "result" || sc[0] !== j.away_runs || sc[1] !== j.home_runs)
        return { id, error: `replay ended ${sc.join("-")} (${sb.phase}), official ${j.away_runs}-${j.home_runs}` };
      return {
        id, park: j.park_id, season: j.season_id, kind: j.kind, league: j.league_id,
        at: j.finished_at || j.started_at, runs: [j.away_runs, j.home_runs],
        sides: summarize(F, j.park_id, hits, j),
      };
    } finally { f.remove(); }
  }

  async function run(from, opts = {}) {
    const max = opts.max || 400, gap = opts.gap || 25, par = opts.par || 6, log = opts.log || (() => {});
    const results = [];
    let id = from, misses = 0, looked = 0, pending = null, lastSeen = from - 1;
    const hold = (gid) => { if (pending == null || gid < pending) pending = gid; };
    const recent = (j) => Date.now() - Date.parse(j.requested_at || j.started_at || 0) < 2 * 864e5;
    while (looked < max && misses < gap) {
      const ids = Array.from({ length: par }, (_, i) => id + i);
      const js = await Promise.all(ids.map(game));
      for (let i = 0; i < ids.length; i++) {
        const gid = ids[i], j = js[i];
        looked++;
        if (j._status === 404) { misses++; continue; }
        if (j._status) { hold(gid); log(gid + ": HTTP " + j._status); continue; }
        misses = 0; lastSeen = Math.max(lastSeen, gid);
        if (j.status !== "final") { if (recent(j)) hold(gid); continue; } // still being played: come back later
        if (!window.sbxFunModes.MODES[j.park_id]) continue;
        const r = await scoreGame(gid, j);
        if (r && r.error) hold(gid);
        if (r) { results.push(r); log(gid + ": " + (r.error || r.skip || r.sides.map((s) => s.name + " " + (s.left != null ? s.left + "/" + s.legs + "L" : s.pts)).join(" vs "))); }
      }
      id += par;
    }
    const next = Math.min(pending == null ? Infinity : pending, misses >= gap ? lastSeen + 1 : id);
    return { results, next };
  }

  window.sbxFunScorer = { scoreGame, run, game };
})();

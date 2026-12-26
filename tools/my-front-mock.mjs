// Stand-in answers for the My SmallBall front page (used by tools/my-front-test.mjs, and by the Firefox copy in the project files).
// Names carry <b> tags on purpose: anything the page forgets to escape shows up as a real tag.
export const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SmallBall</title></head><body><header class="top"><a class="logo" href="#/">SmallBall</a><nav id="nav"><a href="#/">Home</a><a href="#/team">Team</a><a href="#/community">Community</a></nav><select id="who-team"><option value="101">Sliders</option><option value="102">Farm Kids</option></select></header><main id="view"><h1>SmallBall home</h1></main></body></html>`;
export const SEED = { "sbx-tour-v1": "1", "sbx-tnpromo-at": String(Date.now()), "sbx-cchat-seen": "2", "sbx-grumpy-ad": "1" };
const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
export function answer(url, S = {}) {   // S.dead = every feed is down; undefined = not found
  const u = new URL(url), p = u.pathname; let m;
  if ((m = p.match(/^\/teams\/(\d+)\/profile$/))) return { name: "Club " + m[1], star10: 8, stars: 76, team_tp: 900, team_tp_max: 1200, roster: [{ position: "P", tp: 90 }], record: [{ league_id: 0, wins: 12, losses: 8, rank: 40 }] };
  if (S.dead) return undefined;
  if (p === "/season") return { season: { name: "Season 486", opened_at: iso(60 * 24 * 7), closes_at: iso(-60 * 24 * 7) } };
  if (p === "/chat") return { messages: [1, 2, 3, 4].map((i) => ({ message_id: i, account_id: 900 + i, nick: "<b>Pal</b> " + i, body: "Hello <b>there</b> " + i, created_at: iso(30 - i) })), refs: { teams: {}, games: {}, drops: {} } };
  if (p === "/hpn/new/latest") return { issue: { issue_id: 77, title: "HPN <b>Daily</b>", sections: [{ story: { lead: true, headline: "Your Men <b>Score</b>" } }] } };
  if (p === "/forum-feed") return { ok: true, topics: ["Who <b>posts</b> next?", "Second", "Third", "Fourth"].map((t, i) => ({ t, u: "https://smallball-sports.forumotion.com/t" + i, c: "Off <b>Topic</b>", at: iso(100 + i) })) };
  if (p === "/cards/party") return { ok: true, on: true, now: Date.now(), at: Date.now() - 36e5 };
  if (p === "/grabs") return { ok: true, on: true, off: false, now: Date.now(), cur: { id: "g1", cards: [{ n: "Comeback <b>King</b>" }, { n: "Two" }], got: [] } };
  if (p === "/trade") return { ok: true, list: [] };
  if (/realstats\/tidbits\.json$/.test(p) || /hill\/board\.json$/.test(p) || /tournaments\/index\.json$/.test(p)) return "file:" + p.replace(/^.*?(?=(realstats|hill|tournaments)\/)/, "");
  if (p === "/league/web") return { ok: true, html: '<h1 id="mine">Good morning</h1><script>top.__ran = 1</script><a href="https://smallball.club/">Play</a>' };
  return undefined;
}
// what the page shows, in plain values
export const look = () => { const e = document.querySelector("#sbx-myfp"); if (!e) return null; const f = e.querySelector("iframe");
  return { ids: [...e.querySelectorAll("[data-piece]")].map((x) => x.dataset.piece), txt: e.textContent, tags: [...e.querySelectorAll("b")].some((b) => /^(Pal|there|Score|posts|King|Daily|Topic)$/.test(b.textContent)), hpn: [...e.querySelectorAll("a")].map((a) => a.getAttribute("href")).filter((h) => /hpn|#\/news/.test(h)),
    rows: document.querySelectorAll("#sbx-my tr[data-acid]").length, over: Math.round(e.getBoundingClientRect().right) - innerWidth, frame: f && f.contentDocument && f.contentDocument.querySelector("#mine") ? f.contentDocument.querySelector("#mine").textContent : "", ran: !!window.__ran, small: [...e.querySelectorAll("*")].filter((x) => x.childNodes.length && [...x.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(x).fontSize) < 12).length }; };
// the 🧰 My Club Kit tab, in plain values
export const lookKit = () => { const e = document.querySelector("#sbx-kt"); if (!e) return null; const q = (x) => [...e.querySelectorAll(x)];
  return { hash: location.hash, ids: q("[data-piece]").map((x) => x.dataset.piece), log: q('[data-piece="kitlog"] .kt-r').length, nw: q(".kt-new").length, places: q('[data-kt^="g:"]').length, rows: q(".kt-p .kt-r").map((x) => x.querySelector("b").textContent), sw: Object.fromEntries(q("[data-kt^='sw:']").map((x) => [x.dataset.kt.slice(3), x.getAttribute("aria-checked") === "true"])), save: (e.querySelector(".kt-save") || {}).textContent || "", undo: !!e.querySelector('[data-kt="undo"]'), front: !!document.querySelector("#sbx-myfp"), txt: e.textContent, over: Math.round(e.getBoundingClientRect().right) - innerWidth, feat: JSON.parse(localStorage.getItem("sbx-features") || "{}"),
    small: q("*").filter((x) => [...x.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(x).fontSize) < 12).length }; };

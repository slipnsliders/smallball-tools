// 🏁 Stock Draft Report: draws data.json (or sample.json with ?sample). Stars stay in this browser and are never sent anywhere.
// Never shown here: a ranking, a projected winner, or advice on which skills win games.
const FULL = ["Pitching", "Catching", "Throwing", "Running", "Bat Skill", "Bat Power", "Bat Contact"], MID = ["Pitch", "Catch", "Throw", "Run", "Skill", "Power", "Contact"], TINY = ["Pit", "Cat", "Thr", "Run", "Ski", "Pow", "Con"];
const LIKE = ["strong pitching", "sure hands", "strong arms", "speed", "men who place the ball", "home run power", "men who make contact"];
const LACK = ["work on the pitching", "live with some errors", "work on the arms", "live with slow legs", "teach placement", "wait for the power", "live with strikeouts"];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), num = (x, d = 1) => (+x || 0).toFixed(d), signed = (x, d = 0) => (x < 0 ? "−" : "+") + Math.abs(+x || 0).toFixed(d);
const root = document.getElementById("sd"), sample = new URLSearchParams(location.search).has("sample"), KEY = sample ? "sbx-stock-want-sample" : "sbx-stock-want";
const when = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
const say = (t) => { root.innerHTML = "<h1>Stock Draft Report</h1><p class='sd-lead' role='status'>" + t + "</p>"; };

let D = null; try { const r = await fetch(sample ? "sample.json" : "data.json", { cache: "no-cache" }); if (r.ok) D = await r.json(); } catch (_) {}
if (!D) say("The report didn't load. Refresh the page to try again.");
else if (D.state !== "open" || !(D.clubs || []).length) say("Nothing to see here yet.");
else show(D);

function show(D) {
  const C = D.clubs, avg = FULL.map((_, k) => C.reduce((a, c) => a + c.sk[k], 0) / C.length), top = Math.max(...C.flatMap((c) => c.sk), 50), has = (id) => C.find((c) => c.id === id);
  let cur = C[0], vs = null, want = []; try { want = (JSON.parse(localStorage.getItem(KEY)) || []).filter(has); } catch (_) {}
  root.innerHTML = `<h1>Stock Draft Report</h1>${D.sample ? '<p class="sd-sample">Sample. Every club and number here is made up.</p>' : ""}
<p class="sd-lead">${C.length} clubs, all given the same training since ${when(D.start)}. They're close in total, with their points in different places. Pick a club to scout it, and star the ones you might want.</p>
<table class="sd-g" id="sd-grid"></table>
<p class="sd-k">Numbers through ${when(D.day)}. Pitching is the average of a club's three pitchers. The other skills average every man. Blue is above the average of these clubs, red is below. Clubs are in A to Z order and aren't ranked.</p>
<section class="sd-club" id="sd-club" aria-live="polite"></section>
<section class="sd-list" id="sd-list" style="margin-top:34px"></section>`;
  const $ = (id) => document.getElementById(id);
  const diff = (c, k) => c.sk[k] - avg[k], order = (c) => FULL.map((_, k) => k).sort((a, b) => diff(c, b) - diff(c, a));
  const fit = (c) => { const o = order(c); return `A good fit if you like ${LIKE[o[0]]} and can ${LACK[o[6]]}.`; };
  function grid() {
    const S = innerWidth < 620 ? TINY : MID;
    $("sd-grid").innerHTML = `<thead><tr><th scope="col">Club</th>${S.map((s, k) => `<th scope="col" title="${FULL[k]}" aria-label="${FULL[k]}">${s}</th>`).join("")}<th scope="col">Avg</th></tr></thead><tbody>` + C.map((c) => `<tr><td class="sd-n"><button type="button" data-club="${+c.id}" aria-pressed="${c === cur}">${want.includes(c.id) ? "★ " : ""}${esc(c.n)}</button></td>` +
      c.sk.map((v, k) => { const d = diff(c, k); return `<td style="background:rgba(${d > 0 ? "74,128,255" : "214,70,62"},${Math.min(0.62, Math.abs(d) / 14).toFixed(2)})">${Math.round(v)}</td>`; }).join("") + `<td class="sd-t">${num(c.avg)}</td></tr>`).join("") + "</tbody>";
  }
  function chart() {
    const s = $("sd-chart"), W = s.clientWidth || 600, H = 270, last = Math.max(1, Math.round((Date.parse(D.draft) - Date.parse(D.start)) / 864e5), ...C.map((c) => c.line.length - 1)), all = C.flatMap((c) => c.line), lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.max(lo + 5, Math.ceil(Math.max(...all) / 5) * 5);
    const X = (d) => 30 + d / last * (W - 40), Y = (v) => H - 26 - (v - lo) / (hi - lo) * (H - 40), P = (c) => c.line.map((v, d) => X(d).toFixed(1) + "," + Y(v).toFixed(1)).join(" ");
    const draw = (c, col, w, o) => `<polyline points="${P(c)}" fill="none" stroke="${col}" stroke-width="${w}" opacity="${o}" stroke-linejoin="round"/>`; let h = "";
    for (let v = lo; v <= hi; v += hi - lo > 20 ? 10 : 5) h += `<path d="M30 ${Y(v)}H${W}" stroke="var(--edge)"/><text x="0" y="${Y(v) + 4}" font-size="14" fill="var(--muted)">${v}</text>`;
    for (let d = 0; d <= last; d += 14) h += `<text x="${X(d)}" y="${H - 4}" font-size="14" text-anchor="${!d ? "start" : X(d) > W - 40 ? "end" : "middle"}" fill="var(--muted)">${d ? "Week " + d / 7 : "Start"}</text>`;
    s.innerHTML = h + C.filter((c) => c !== cur && c !== vs).map((c) => draw(c, "var(--muted)", 1, 0.3)).join("") + (vs ? draw(vs, "var(--gold)", 3, 1) : "") + draw(cur, "#4a80ff", 3.5, 1);
  }
  function club() {
    const c = cur, o = order(c), starred = want.includes(c.id), q = (k) => `${FULL[k]} ${Math.round(c.sk[k])} (${signed(diff(c, k))})`, pick = (L, up) => L.filter((k) => (up ? 1 : -1) * diff(c, k) >= 0.5).map(q).join("<br>") || "Nothing stands out", men = (L, f) => L.map((m) => esc(m.n) + " " + f(m)).join(", ");
    const facts = [[num(c.avg), "average skill now"], [signed(c.perDay, 2), "points a day since the start"], c.slip == null ? null : ["−" + num(c.slip, 2), "points a day slipping away without training"], [`${c.w}–${c.l}`, `against the other clubs, ${signed(c.rd)} runs`], c.miss == null ? null : [c.miss, c.miss === 1 ? "training day missed" : "training days missed"]].filter(Boolean);
    $("sd-club").innerHTML = `<div class="sd-top"><h2>${esc(c.n)}</h2><button type="button" class="sd-w" id="sd-want" aria-pressed="${starred}">${starred ? "★ On your list" : "☆ Might want"}</button></div>
<p>${fit(c)}</p>${c.h ? `<p class="sd-k">Trained by ${esc(c.h)}</p>` : ""}
<div class="sd-men"><p><b>Strengths</b>${pick([o[0], o[1]], true)}</p><p><b>Weaknesses</b>${pick([o[6], o[5]], false)}</p></div>
<div class="sd-f">${facts.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join("")}</div>
<div class="sd-two"><div><h3>Growth since the start</h3><svg id="sd-chart" role="img" aria-label="Average skill by day: ${esc(c.n)} went from ${num(c.line[0])} to ${num(c.line[c.line.length - 1])}"></svg></div>
<div><div class="sd-top" style="margin-bottom:12px"><h3>Skills</h3><select class="sd-s" id="sd-vs" aria-label="Compare with another club"><option value="">Compare with…</option>${C.filter((x) => x !== c).map((x) => `<option value="${+x.id}"${x === vs ? " selected" : ""}>${esc(x.n)}</option>`).join("")}</select></div>
${FULL.map((f, k) => `<div class="sd-r"><span>${f}</span><span class="sd-b${vs ? " sd-c" : ""}"><i style="width:${c.sk[k] / top * 100}%"></i>${vs ? `<u style="width:${vs.sk[k] / top * 100}%"></u>` : `<b style="left:${avg[k] / top * 100}%"></b>`}</span><span>${Math.round(c.sk[k])}${vs ? "/" + Math.round(vs.sk[k]) : ""}</span></div>`).join("")}
<p class="sd-k">${vs ? `Blue is ${esc(c.n)}. Gold is ${esc(vs.n)}.` : "The white line marks the average of these clubs."}</p></div></div>
<div class="sd-men"><p><b>Three pitchers' Pitching, and gain since the start</b>${men(c.arms, (m) => `${m.v} (${signed(m.up)})`)}</p><p><b>Best men</b>${men(c.best, (m) => m.v + " average")}</p>${c.back.length ? `<p><b>Falling behind</b>${men(c.back, (m) => m.v + " average")}</p>` : ""}</div>
<p class="sd-k">One private formula picked the three pitchers, the same way for every club. A new owner can change them.</p>`;
    $("sd-want").onclick = () => { want = starred ? want.filter((i) => i !== c.id) : [...want, c.id]; try { localStorage.setItem(KEY, JSON.stringify(want)); } catch (_) {} draw(); $("sd-want").focus(); };
    $("sd-vs").onchange = (e) => { vs = has(+e.target.value) || null; draw(); $("sd-vs").focus(); };
    chart();
  }
  const list = () => { $("sd-list").innerHTML = "<h2>Your list</h2>" + (want.length ? "<p>In the order you starred them. Only you can see this.</p><ol>" + want.map((i) => `<li><b>${esc(has(i).n)}</b>. ${fit(has(i))}</li>`).join("") + "</ol>" : "<p>Star a club above and it shows up here. Only you can see your list.</p>"); };
  const draw = () => { grid(); club(); list(); };
  $("sd-grid").addEventListener("click", (e) => { const b = e.target.closest("[data-club]"); if (!b) return; cur = has(+b.dataset.club); if (vs === cur) vs = null; draw(); $("sd-grid").querySelector(`[data-club="${cur.id}"]`).focus({ preventScroll: true }); $("sd-club").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });
  let w = 0; addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; grid(); chart(); } });
  draw();
}

// 🎬 Plays one Sim Cup cut scene over an element (cutscenes.js draws it). Used by the one-game Sim Ball simulator (docs/simcup/play/).
//   simScene.load()                      gets the men ready (2.7 MB from play.smallball.com, once). Call it early; it never throws
//   await simScene.play(box, event)      shows the scene over box, 3 to 7 seconds. Resolves true when it played, false at once when it can't. Never throws
//   simScene.stop()                      takes it away now; play() resolves. A tap on the scene does the same
// event: { k, to, out, who, x, skin, os, rs, left, kit, okit, home, res, slam, from }
//   k     bunt (res: sac, hit, out, foul) · steal (to: second, third, home; out) · slide (to, out) · pick (to: first, second) · dp · hbp · wild · passed (to) ·
//         walk (on purpose; ball4: 1 = a plain walk) · k · hr (slam) · stop · dive · wall (res: rob = over the top) · pen · ph · pr (to or from: the base he is on) · brawl (the benches clear; who: the man who was hit)
//   who   the man it is about (dp: the batter. wild, passed: the man who moved up) · x the man he came in for · skin his skin (0 to 3) · os the other man's · rs the runner's, on a wild pitch · fb the first baseman's, on a bunt · left: he bats left-handed
//   kit   { hat, uni } of the club at bat · okit of the club in the field · home: "bat" or "field"
// It shows only what it is told happened. Anything it doesn't know shows nothing.
globalThis.simScene = (() => {
  "use strict";
  const HOST = "https://play.smallball.com", KNOWN = "/game/reels.617f949de3ba.json"; let R = null, now = null;
  const get = async (u) => { const r = await fetch(HOST + u); if (!r.ok) throw new Error(u + " " + r.status); return r; };
  // the file's name changes when SmallBall redraws a man; then its own training page says the new one
  const load = () => R || (R = (async () => { if (!globalThis.sbxCutScenes) throw new Error("cutscenes.js is missing"); let j; try { j = await (await get(KNOWN)).json(); } catch (_) { const u = /\/game\/reels\.[\w-]+\.json/.exec(await (await get("/training")).text()); if (!u) throw new Error("no men"); j = await (await get(u[0])).json(); } return sbxCutScenes.load(j); })().catch((e) => { console.warn("Sim Cup: no cut scenes", e); setTimeout(() => (R = null), 60000); return null; }));
  const BASE = ["first", "second", "third"], FIELD = ["stop", "dive", "wall", "pen"];
  function plan(e) {   // what happened, in cutscenes.js's words, and the line under the title
    const to = e.to, out = !!e.out, call = out ? "Out!" : "Safe!", at = to === "home" ? "at home" : "at " + to, up = to === "home" ? "scores" : "moves up to " + to, bag = ["second", "third", "home"].includes(to);
    switch (e.k) {
      case "bunt": { const say = { sac: "bunts the runner over", hit: "bunts his way on", out: "is out at first", foul: "bunts it foul" }[e.res]; return say && ["bunt", { res: e.res }, say]; }
      case "steal": return bag && ["steal", { to, call }, out ? `is caught stealing ${to}` : `steals ${to}`];
      case "slide": return bag && [to, { call }, `${out ? "is out" : "is safe"} ${at}`];
      case "pick": return (to === "first" || to === "second") && ["pick", { from: BASE.indexOf(to) }, `is picked off ${to}`];
      case "dp": return ["dp", { call: "Out!" }, "hits into it"];
      case "hbp": return ["hbp", {}, "takes first base"];
      case "wild": case "passed": return [e.k, { to }, bag ? up : ""];
      case "walk": return ["walk", { ibb: !e.ball4 }, "takes first base"];
      case "brawl": return ["brawl", {}, "got hit, and both clubs ran in"];
      case "k": return ["k", {}, "goes down swinging"];
      case "hr": return ["hr", { slam: !!e.slam }, e.slam ? "clears the bases" : "hits it out"];
      case "stop": return ["stop", {}, "keeps it in the infield"];
      case "dive": return ["dive", {}, "lays out for it"];
      case "wall": return [e.res === "rob" ? "rob" : "crash", {}, e.res === "rob" ? "takes one back" : "makes the catch at the wall"];
      case "pen": return ["pen", {}, e.x ? `takes over for ${e.x}` : "comes in to pitch"];
      case "ph": return ["ph", {}, e.x ? `hits for ${e.x}` : "comes off the bench to hit"];
      case "pr": { const b = BASE.indexOf(to), from = b >= 0 ? b : Number(e.from) || 0; return ["lead", { stay: 1, from }, e.x ? `runs for ${e.x}` : "comes in to run"]; }
    }
    return null;
  }
  const CSS = `.smsc{position:absolute;inset:0;z-index:5;overflow:hidden;background:#111a33;opacity:0;transition:opacity .18s;cursor:pointer;border-radius:inherit}.smsc.on{opacity:1}.smsc canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
.smsc-t{position:absolute;left:0;right:0;bottom:0;padding:10px 16px 12px;text-align:center;background:linear-gradient(90deg,var(--smsc-c),#0b1226);border-top:4px solid var(--smsc-h);color:#fff;transform:translateY(105%);transition:transform .25s}.smsc.say .smsc-t{transform:none}
.smsc-t b{display:block;font:400 clamp(22px,4.4cqw,40px)/1.1 "Alfa Slab One",serif;text-shadow:0 2px 0 rgba(0,0,0,.45)}.smsc-t span{display:block;margin-top:3px;font:600 clamp(15px,2.2cqw,20px)/1.25 Barlow,sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.6);overflow-wrap:anywhere}
.smsc-s{position:absolute;right:0;top:0;padding:3px 10px;background:#ffd24a;color:#14204a;font:700 14px/1.4 "Barlow Condensed",Barlow,sans-serif;text-transform:uppercase;letter-spacing:.04em}`;
  const stop = () => { if (now) now(false); };
  async function play(box, e) {
    stop(); const P = e && box && box.isConnected && plan(e); if (!P || (globalThis.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return false;
    let gone = false; now = () => { gone = true; }; const reels = await Promise.race([load(), new Promise((r) => setTimeout(r, 1500, null))]); if (gone) return false; now = null; if (!reels || !box.isConnected) return false;
    const U = sbxCutScenes, field = FIELD.includes(e.k), none = { hat: 249, uni: 21 }, kit = e.kit || none, okit = e.okit || { hat: 20, uni: 61 }, skin = Number(e.skin) || 0, os = Number(e.os) || 0, hm = e.home === "field";
    let S; try { S = U.make(P[0], { reels, def: { kit: okit, skin: field ? skin : os }, off: { kit, skin: field ? os : skin }, home: hm ? okit : kit, away: hm ? kit : okit, left: !!e.left, fb: e.fb, rs: Number(e.rs ?? skin) || 0, seed: 1 + Math.floor(Math.random() * 900), ...P[1] }); } catch (x) { console.warn("Sim Cup: cut scene", x); return false; }
    if (!document.getElementById("smsc-css")) { const s = document.createElement("style"); s.id = "smsc-css"; s.textContent = CSS; document.head.append(s); }
    const f = document.createElement("div"), c = document.createElement("canvas"), g = c.getContext("2d"), t = document.createElement("div"), b = document.createElement("b"), l = document.createElement("span"), m = document.createElement("div"), mine = field ? okit : kit, q = U.uniC(mine.uni), w = box.clientWidth || 720, h = box.clientHeight || 405, k = Math.min(2, globalThis.devicePixelRatio || 1);
    c.width = Math.round(w * k); c.height = Math.round(h * k); f.className = "smsc"; f.dataset.k = P[0]; f.style.containerType = "inline-size"; f.style.setProperty("--smsc-c", U.css(q, Math.min(...q) > 110 ? 0.5 : 0.8)); f.style.setProperty("--smsc-h", U.css(U.hatC(mine.hat)));
    t.className = "smsc-t"; t.setAttribute("role", "status"); b.textContent = S.title; l.textContent = e.who && P[2] ? `${e.who} ${P[2]}` : e.who || ""; t.append(b, l); m.className = "smsc-s"; m.textContent = "Simulated game"; f.append(c, t, m);
    return new Promise((done) => {
      let clk = 0, last = 0, over = false; const end = (ok) => { if (over) return; over = true; if (now === end) now = null; f.classList.remove("on"); setTimeout(() => f.remove(), 200); done(ok === true); }; now = end; f.addEventListener("click", (ev) => { ev.stopPropagation(); end(false); });
      const step = (at) => { if (over) return; if (!f.isConnected) return end(false); clk += last ? Math.min(100, at - last) / 1000 : 0; last = at; try { S.draw(g, c.width, c.height, Math.min(clk, S.len)); } catch (x) { console.warn("Sim Cup: cut scene", x); return end(false); } if (clk >= S.callAt) f.classList.add("say"); if (clk >= S.len) return end(true); requestAnimationFrame(step); };
      box.append(f); void f.offsetWidth; f.classList.add("on"); requestAnimationFrame(step);
    });
  }
  return { load, play, stop, plan };
})();

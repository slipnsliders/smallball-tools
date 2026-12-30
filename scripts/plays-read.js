// The play reader for scripts/plays.mjs. It runs inside SmallBall's own watch page (play.smallball.com/training?watch=<game>),
// before the page's scripts. SmallBall's player runs the finished game through in memory (&at= past the last out), and each
// play is written down: its clock, its pitch number, who was up, who was on, the outs, and SmallBall's own words for it.
// Read-only: nothing is sent to SmallBall. The game's plays end up in window.__plays.
(() => {
  let L = [], E = null, W = null, tick = 0;
  // the fielder making the play, seen from his own pose: SmallBall's "diving stop" note can name the man who took the throw
  const GLOVE = /catch\.(?:ground\.(left|right)|(high))$/;
  const gloveMan = (e) => { for (const m of e.defence()) { const g = GLOVE.exec(e.personView(m).reel || ""); if (g) return { n: String(e.card(m.team, m.role).name || ""), dive: !!g[1] }; } return null; };
  const n = (v) => Number(v) || 0;
  const hook = (e) => {
    if (!e || typeof e !== "object" || E === e) return; E = e;
    const note = e.note, reset = e.reset, step = e.step;
    e.reset = function () { L = []; W = null; return reset.apply(this, arguments); };
    e.step = function () {
      const p0 = this.phase, h0 = this.hit, r = step.apply(this, arguments);
      try {
        if (this.phase === "windup" && p0 !== "windup") {
          const h = this.hitter, c = h && this.card(h.team, h.role), b = h && this.box[h.team] && this.box[h.team][h.role], m = this.defence()[7], on = this.onBase || this.bases || [];
          W = { s0: this.score.slice(0, 2).map(n), wu: Math.round(this.clock), pc: n(this.pitchCount), who: c ? String(c.name) : "", t: h ? h.team : 0, o0: this.bso ? n(this.bso.out) : 0,
            pit: m ? String(this.card(m.team, m.role).name) : "", bx: b ? [b.ab, b.h, b.hr, b.bb].map(n) : [0, 0, 0, 0], bs: on.slice(0, 3).reduce((v, x, i) => v | (x ? 1 << i : 0), 0) };
        }
        if (this.hit && !h0 && W) W.ct = Math.round(this.clock);
        if (W && W.ct && !W.gv && this.phase === "play" && (tick = (tick + 1) % 3) === 0) { const g = gloveMan(this); if (g) W.gv = g; }
      } catch (_) {}
      return r;
    };
    e.note = function (t) {
      try {
        const s = String(t || "").replace(/\s+/g, " ").trim();
        if (s && !/^\*\s*FIRST/i.test(s)) L.push({ ck: Math.round(this.clock || 0), h: typeof this.halfLabel === "function" ? String(this.halfLabel()) : "", x: s.slice(0, 160), sc: (this.score || [0, 0]).slice(0, 2).map(n), ...(W || {}) });
      } catch (_) {}
      return note.apply(this, arguments);
    };
  };
  let cur = window.smallball; if (cur) hook(cur);
  try { Object.defineProperty(window, "smallball", { configurable: true, get: () => cur, set: (v) => { cur = v; hook(v); } }); } catch (_) {}
  const t = setInterval(() => {
    if (!E || !E.gameOver || !L.length) return; clearInterval(t);
    let gems = []; try { gems = E.events.all().filter((x) => /catch|diving-stop/.test(String(x.kind))).map((x) => ({ k: String(x.kind), who: String(x.who || ""), ck: Math.round(x.at || 0) })); } catch (_) {}
    window.__plays = { plays: L, gems, sc: E.score.slice(0, 2).map(n) };
  }, 100);
})();

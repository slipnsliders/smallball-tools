  // 🎯 Cages train only their skill, the trainer's side (switch: cages.js). The trainer sends one rep per swing: half to the
  // cage's own skill, the rest to the other two bat skills. With the switch on, a swing for another skill is simply not sent, so it
  // costs no TP and gives no gain. Nothing is added or changed. The diamond and every other station are left alone.
  { const OWN = { power: "swing_power", skill: "swing_skill", contY: "contact_odds" }, on = () => document.documentElement.dataset.sbxLabCagef === "1";
    setInterval(() => { try { const t = dtNow(); if (!t || t.__sbxCagef || !t.__sbxRep || typeof t.rep !== "function") return; const rp = t.rep;
      t.rep = function (man, skill, sid, ...a) { if (OWN[sid] && skill !== OWN[sid] && on()) return; return rp.call(this, man, skill, sid, ...a); }; t.__sbxCagef = true; } catch (_) {} }, 250);
    const def = etaDef; etaDef = function (id, ...a) { return def(id, ...a) * (OWN[id] && on() ? 2 : 1); };   // half the swings count, so the ⏳ clock allows twice the time
  }

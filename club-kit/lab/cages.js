  // 🎯 Cages train only their skill (Benton, Dec 27: "Add in cages for skills only on the lab for my mobile private DT"). Lab only.
  // The Power cage sends only Power, the Skill cage only Bat Skill, the Contact cage only Contact. The holding back happens in
  // cages-bridge.js; this is the switch (🧪 Lab list, and ⚙️ More → Trainer switches). Goals read it too: see split() in goals.js.
  if (LAB) {
    LAB_F.push(["cagef", "🎯 Cages train only their skill: Power cage sends only Power, Skill cage only Bat Skill, Contact cage only Contact. The other swings are held back, so they cost no TP", 1]);
    const pub = () => { const r = document.documentElement, w = labOn("cagef") ? "1" : ""; if ((r.dataset.sbxLabCagef || "") !== w) { if (w) r.dataset.sbxLabCagef = w; else delete r.dataset.sbxLabCagef; } };
    labX.sw = () => '<button type="button" class="mrow" data-dtx="lab-cagef">🎯 Cages train only their skill: <b>' + (labOn("cagef") ? "on" : "off") + "</b></button>";
    document.addEventListener("click", (e) => {
      if (!e.target || !e.target.closest || !e.target.closest('[data-dtx="lab-cagef"]')) return; e.preventDefault(); e.stopPropagation();
      labSet("cagef", labOn("cagef") ? "0" : "1"); pub(); const L = document.getElementById("sbx-dtl"); if (L) L.dataset.sig = ""; try { dtRails(); labHdr(); } catch (_) {}
    }, true);
    pub(); setInterval(pub, 500);
  }

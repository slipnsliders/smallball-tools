// ⚽🏖 Hands soccer-skins.js the pictures for the pitch skin it asks for. They live on the website (docs/skins/soccer/pitch/), the same for every edition.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname) || window.top !== window) return;
  const SKINS = ["beach", "street", "night", "old", "south", "verde"], WEB = ["https://raw.githubusercontent.com/slipnsliders/smallball-tools/main/docs/skins/soccer/pitch/", "https://smallball.club/skins/soccer/pitch/"];
  const from = async (w, f) => { const r = await fetch(w + f); if (!r.ok) throw new Error(f + " " + r.status); return r.blob(); };
  // FileReader, not an ArrayBuffer: Firefox won't let an add-on's script look inside one it fetched on a page
  const b64 = async (f) => { const b = await from(WEB[0], f).catch(() => from(WEB[1], f)); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(b); }); };
  document.addEventListener("sbx-pitch-want", async (e) => {
    const k = String(e.detail); if (!SKINS.includes(k)) return;
    try {
      const [art, mask, page] = await Promise.all([b64(`pitch-${k}.jpg`), b64(`pitch-${k}-mask.png`), b64(`pitch-${k}-page.jpg`)]);
      document.dispatchEvent(new CustomEvent("sbx-pitch-art", { detail: JSON.stringify({ skin: k, art, mask, page }) }));
    } catch (_) { }   // no connection: SmallBall's own pitch stays
  });
  // and soccer-ground.js the two training grounds (docs/skins/soccer/training/)
  document.addEventListener("sbx-ground-want", async (e) => { const k = String(e.detail); if (k !== "st" && k !== "dt") return; try { const art = await b64(`../training/ground-${k}.jpg`); document.dispatchEvent(new CustomEvent("sbx-ground-art", { detail: JSON.stringify({ k, art }) })); } catch (_) { } });
})();

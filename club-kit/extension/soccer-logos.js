// ⚽🖼 Club logos in SmallBall Soccer (Benton, Jan 1 2027: "Logos for teams as well"). The same idea as baseball's logos in kit.js: put one on
// your club, and it takes the place of the round letters badge wherever soccer shows that club. Share it and every Club Kit player sees it.
// ⚠️ Soccer club numbers start at 1000 and are NOT baseball's: #1008 is a different club in each game. So nothing here touches baseball's
// logos: its own storage (sbxSocLogos), its own browser keys (sbx-soc-…) and its own list on the bot (/soclogos/, never /logos/).
// It only reads the page and dresses it. Nothing is sent to SmallBall. The kit's logo switches (logos, logoshare) count here too.
(() => {
  "use strict";
  if (!/^\/soccer(?:\/|$)/.test(location.pathname)) return;
  try { if (window.top !== window) return; } catch (_) { return; }
  const root = document.documentElement; if (root.hasAttribute("data-sbx-soclogo")) return; root.setAttribute("data-sbx-soclogo", "");

  const PX = 256, API = "https://smallball-bot.bamafan425.workers.dev/soclogos/", SHARED_KEY = "sbx-soc-shared", SENT_KEY = "sbx-soc-sent", STORE = "sbxSocLogos", LS_STORE = "sbx-store";
  const MAKER = "https://slipnsliders.github.io/smallball-tools/logos/maker/", MAKER_ORIGIN = "https://slipnsliders.github.io";
  const TOUCH = matchMedia("(pointer: coarse)").matches;
  const jget = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null") || {}; } catch (_) { return {}; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const on = (k) => jget("sbx-features")[k] !== false;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");

  // ── storage ── computers: the add-on's own storage. Phones and iPads: the kit's localStorage box (sbx-store), beside baseball's.
  const ext = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
  let LOGOS = {}, SHARED = jget(SHARED_KEY).logos || {}, ver = 0;
  const changed = () => { ver++; draw(); };
  if (ext) {
    ext.get([STORE], (r) => { LOGOS = (r && r[STORE]) || {}; changed(); });
    chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch[STORE]) { LOGOS = ch[STORE].newValue || {}; changed(); } });
  } else LOGOS = jget(LS_STORE)[STORE] || {};
  function save(id, png) {   // resolves false when the browser has no room
    const next = { ...LOGOS }; if (png) next[id] = png; else delete next[id];
    const done = (ok) => { if (ok) { LOGOS = next; changed(); } return ok; };
    if (!ext) return Promise.resolve(done(jset(LS_STORE, { ...jget(LS_STORE), [STORE]: next })));
    return new Promise((res) => ext.set({ [STORE]: next }, () => res(done(!chrome.runtime.lastError))));
  }

  // ── shared logos ── read at most once an hour
  async function loadShared() {
    const c = jget(SHARED_KEY); if (!on("logoshare") || (c.at && Math.abs(Date.now() - c.at) < 36e5)) return;
    try {
      const r = await fetch(API + "index.json", { cache: "no-store" }); if (!r.ok) return;
      const j = await r.json(); SHARED = j && typeof j === "object" ? j : {};
      jset(SHARED_KEY, { at: Date.now(), logos: SHARED }); changed();
    } catch (_) {}
  }
  const srcOf = (id) => (on("logos") && LOGOS[id]) || (on("logoshare") && SHARED[id] ? API + encodeURIComponent(id) + ".png?v=" + encodeURIComponent(SHARED[id]) : "");
  const sig = (d) => (d ? d.length + ":" + d.slice(-32) : "");
  const isShared = (id) => { const s = jget(SENT_KEY)[id]; return !!s && s.sig === sig(LOGOS[id]) && Number(SHARED[id]) === Number(s.at); };
  async function share(id, name) {
    const png = LOGOS[id], r = await fetch(API + "submit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ club: id, name: name.slice(0, 60), image: png }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || "Couldn't send it right now");
    jset(SENT_KEY, { ...jget(SENT_KEY), [id]: { sig: sig(png), at: j.at } });
    SHARED = { ...SHARED, [id]: j.at }; jset(SHARED_KEY, { at: jget(SHARED_KEY).at || 0, logos: SHARED });
  }

  // ── whose badge is it? ── SmallBall's badge holds only the letters and colors, so the club comes from the link around or beside it.
  const num = (h) => (/^#\/club\/(\d+)$/.exec(h || "") || [])[1] || "";
  const pageClub = () => num(location.hash);
  const playing = () => document.getElementById("pickclub")?.value || num(document.querySelector('#who a[href^="#/club/"]')?.getAttribute("href"));
  const face = (k) => k.getAttribute("style") + "|" + k.textContent.trim();
  function clubOf(k) {
    const a = k.closest("a[href]"); if (a) return num(a.getAttribute("href"));
    const top = k.parentElement; if (!top) return "";
    if (top.classList.contains("clubtop")) return pageClub() || (/^#\/(lineup|training)$/.test(location.hash) ? playing() : "");
    if (top.classList.contains("faceoff")) return top.querySelector(".crest") === k ? playing() : pageClub();
    for (let p = top; p && p.matches("span, small, td, tr, .opp"); p = p.parentElement) {
      const ids = new Set([...p.querySelectorAll('a[href^="#/club/"]')].map((x) => num(x.getAttribute("href"))).filter(Boolean));
      if (ids.size) return ids.size === 1 ? [...ids][0] : "";
    }
    // a badge with no link (a match report's goals): the one club on this page with the same letters and colors
    const same = new Set([...document.querySelectorAll('a[href^="#/club/"] .crest')].filter((x) => face(x) === face(k)).map((x) => num(x.closest("a").getAttribute("href"))));
    return same.size === 1 ? [...same][0] : "";
  }

  function picture(src, cls) { const i = document.createElement("img"); i.className = cls; i.alt = ""; i.decoding = "async"; i.src = src; return i; }
  function dress() {
    document.querySelectorAll(".crest").forEach((k) => {
      if (k.closest("#sbx-soclogo")) return;
      const id = clubOf(k), mark = ver + ":" + id; if (k.dataset.sbxsl === mark) return; k.dataset.sbxsl = mark;
      const src = id && srcOf(id); let i = k.querySelector(".sbx-sl-img");
      if (!src) { i?.remove(); k.classList.remove("sbx-sl-has"); return; }
      if (i && i.getAttribute("src") === src) return; i?.remove();
      i = picture(src, "sbx-sl-img"); i.onload = () => k.classList.add("sbx-sl-has"); i.onerror = () => { i.remove(); k.classList.remove("sbx-sl-has"); };
      k.append(i);
    });
    // lists and tables that show a club by its name alone: a small one before the name
    document.querySelectorAll('tr a[href^="#/club/"], a.chip[href^="#/club/"]').forEach((a) => {
      const id = num(a.getAttribute("href")), mark = ver + ":" + id; if (a.dataset.sbxsl === mark) return; a.dataset.sbxsl = mark;
      a.querySelector(":scope > .sbx-sl-inl")?.remove();
      const tr = a.closest("tr"); if (a.classList.contains("cnum") || a.querySelector(".crest") || (tr && tr.querySelector(".crest")) || !a.textContent.trim()) return;
      const src = srcOf(id); if (!src) return;
      const i = picture(src, "sbx-sl-inl"); i.onerror = () => i.remove(); a.prepend(i);
    });
  }

  // ── making one ──
  // ✂️ a picture on a white box loses the box (copied from kit.js, clearEdgeBackground: change both together)
  function clearEdgeBackground(g, n, x0, y0, w, h) {
    const im = g.getImageData(0, 0, n, n), d = im.data;
    const mn = (i) => Math.min(d[i], d[i + 1], d[i + 2]), sat = (i) => Math.max(d[i], d[i + 1], d[i + 2]) - mn(i);
    const isBg = (i) => d[i + 3] > 0 && mn(i) >= 208 && sat(i) <= 34;
    const x1 = Math.min(n - 1, x0 + w - 1), y1 = Math.min(n - 1, y0 + h - 1);
    const seen = new Uint8Array(n * n), stack = [], border = [];
    for (let x = x0; x <= x1; x++) border.push([x, y0], [x, y1]);
    for (let y = y0 + 1; y < y1; y++) border.push([x0, y], [x1, y]);
    let edge = 0, edgeWhite = 0;
    for (const [x, y] of border) {
      const p = y * n + x, i = p * 4;
      if (d[i + 3] === 0) continue;
      edge++;
      if (isBg(i)) { edgeWhite++; stack.push(p); }
    }
    // corners: a round or rounded-square patch has white corners even when its edges mostly touch the frame
    const cornerWhite = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].filter(([cx, cy]) => { let k = 0; for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) { const x = cx === x0 ? cx + dx : cx - dx, y = cy === y0 ? cy + dy : cy - dy; if (isBg((y * n + x) * 4)) k++; } return k >= 6; }).length;
    if (!edge || (edgeWhite / edge < 0.35 && cornerWhite < 3)) return false;   // not a white box: leave the picture alone
    let changed = false;
    while (stack.length) {
      const p = stack.pop();
      if (seen[p]) continue;
      const i = p * 4;
      if (!isBg(i)) continue;
      seen[p] = 1; d[i + 3] = 0; changed = true;
      const x = p % n, y = (p - x) / n;
      if (x > 0) stack.push(p - 1); if (x < n - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - n); if (y < n - 1) stack.push(p + n);
    }
    if (!changed) return false;
    // soften two rings along the cut: light, greyish edge pixels become see-through in step with how white they are
    for (let ring = 0; ring < 2; ring++) {
      const mark = [];
      for (let p = 0; p < n * n; p++) {
        const i = p * 4;
        if (d[i + 3] === 0 || seen[p]) continue;
        const x = p % n, y = (p - x) / n;
        if (!((x > 0 && seen[p - 1]) || (x < n - 1 && seen[p + 1]) || (y > 0 && seen[p - n]) || (y < n - 1 && seen[p + n]))) continue;
        const m = mn(i);
        if (m < 150 || sat(i) > 70) continue;
        const a = Math.max(0, Math.min(1, (255 - m) / (255 - 150)));
        if (a > 0.02) for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round((d[i + c] - 255 * (1 - a)) / a)));
        d[i + 3] = Math.round(d[i + 3] * a);
        mark.push(p);
      }
      mark.forEach((p) => (seen[p] = 1));
    }
    g.putImageData(im, 0, 0);
    return true;
  }
  async function square(file) {   // any picture, whole, centered in a see-through square
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Couldn't read that picture")); i.src = url; });
      const W = img.naturalWidth || PX, H = img.naturalHeight || PX, box = PX * 0.92, z = Math.min(box / W, box / H), w = Math.max(1, Math.round(W * z)), h = Math.max(1, Math.round(H * z));
      const c = document.createElement("canvas"); c.width = c.height = PX; const g = c.getContext("2d"), x = Math.round((PX - w) / 2), y = Math.round((PX - h) / 2);
      g.imageSmoothingQuality = "high"; g.drawImage(img, x, y, w, h); clearEdgeBackground(g, PX, x, y, w, h); return c.toDataURL("image/png");
    } finally { URL.revokeObjectURL(url); }
  }
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test((v || "").trim()) ? v.trim() : d);
  function soccerBall(g, cx, cy, r, dark) {
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = "#ffffff"; g.fill(); g.clip(); g.fillStyle = g.strokeStyle = dark; g.lineWidth = r * 0.06; g.lineJoin = "round";
    const pent = (x, y, s, a) => { g.beginPath(); for (let i = 0; i < 5; i++) { const t = a + i * Math.PI * 0.4; g.lineTo(x + s * Math.cos(t), y + s * Math.sin(t)); } g.closePath(); g.fill(); };
    pent(cx, cy, r * 0.34, -Math.PI / 2);
    for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * 0.4; g.beginPath(); g.moveTo(cx + r * 0.3 * Math.cos(t), cy + r * 0.3 * Math.sin(t)); g.lineTo(cx + r * 0.72 * Math.cos(t), cy + r * 0.72 * Math.sin(t)); g.stroke(); pent(cx + r * 0.98 * Math.cos(t), cy + r * 0.98 * Math.sin(t), r * 0.34, t + Math.PI); }
    g.restore(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.lineWidth = r * 0.07; g.strokeStyle = dark; g.stroke();
  }
  // ⚡ ready-made crests in the club's own colors, with its own letters
  function quick({ letters, a, b }) {
    const lum = (c) => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)); };
    const far = (c) => (lum(c) > 140 ? "#111111" : "#ffffff"), trim = Math.abs(lum(a) - lum(b)) > 50 ? b : far(a), t = letters || "FC";
    const draw = (fn) => { const c = document.createElement("canvas"); c.width = c.height = PX; const g = c.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; fn(g); return c.toDataURL("image/png"); };
    const text = (g, px, y, col, edge, max = 170) => { const f = (s) => "800 " + s + 'px "Big Shoulders Display", Impact, "Arial Narrow Bold", sans-serif'; g.font = f(px); const w = g.measureText(t).width; if (w > max) g.font = f(Math.floor(px * max / w)); g.lineWidth = px * 0.16; g.strokeStyle = edge; g.strokeText(t, 128, y); g.fillStyle = col; g.fillText(t, 128, y); };
    const shield = (g) => { g.beginPath(); g.moveTo(128, 10); g.quadraticCurveTo(180, 34, 232, 34); g.quadraticCurveTo(238, 176, 128, 246); g.quadraticCurveTo(18, 176, 24, 34); g.quadraticCurveTo(76, 34, 128, 10); g.closePath(); };
    const rim = (g, path) => { for (const [w, c] of [[20, lum(trim) > 200 ? a : trim], [11, trim]]) { path(g); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } };   // a white trim needs a dark edge, or it is lost on a white page
    const frame = (g, path, inside) => { g.save(); path(g); g.fillStyle = a; g.fill(); g.clip(); inside(); g.restore(); rim(g, path); };
    const round = (g) => { g.beginPath(); g.arc(128, 128, 116, 0, 7); g.closePath(); };
    return [
      ["Shield", draw((g) => { frame(g, shield, () => {}); soccerBall(g, 128, 184, 32, "#111111"); text(g, 92, 104, far(a), a); })],
      ["Stripes", draw((g) => { frame(g, shield, () => { g.fillStyle = trim; for (const x of [56, 128, 200]) g.fillRect(x - 18, 0, 36, 256); }); g.fillStyle = a; g.fillRect(24, 78, 208, 84); rim(g, shield); text(g, 84, 122, far(a), a); })],
      ["Roundel", draw((g) => { frame(g, round, () => {}); g.beginPath(); g.arc(128, 128, 84, 0, 7); g.fillStyle = trim; g.fill(); text(g, 92, 132, far(trim), trim, 130); })],
      ["Ball", draw((g) => { soccerBall(g, 128, 128, 112, a === "#ffffff" ? "#111111" : a); text(g, 100, 132, a === "#ffffff" ? "#111111" : a, "#ffffff", 190); })],
    ];
  }
  const prompt = (c) => 'Design a logo for a soccer club called "' + c.name + '". Make it a bold, simple soccer crest: one strong central image that fits the name (a mascot or symbol), inside a shield or circle, using the team colors ' + c.a + " and " + c.b + " plus white. Flat vector style, thick clean outlines, high contrast, no gradients or tiny details, so it still reads at 24 pixels wide. Keep text to the letters " + c.letters + " at most, or no text. Center it with a little padding on a plain white background. Square image, 1024×1024. It must be original: don't copy or imitate any real team's logo.";

  // ── the buttons on your own club's page ──
  // SmallBall's page only shows the Overview / Lineup / Training row on a club of yours
  const mine = (id) => !!id && !!document.querySelector('nav.subnav a.on[href="#/club/' + id + '"]');
  const sentTo = new Set();
  function me(id) {
    const top = document.querySelector(".clubtop"), h = top && top.querySelector("h1"), k = top && top.querySelector(":scope > .crest"); if (!h || !k) return null;
    return { id, name: [...h.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(" ").trim() || "My club", letters: k.querySelector(":scope > span")?.textContent.trim() || "", a: hex(k.style.getPropertyValue("--a"), "#16a34a").toLowerCase(), b: hex(k.style.getPropertyValue("--b"), "#ffffff").toLowerCase() };
  }
  let open = false, say = "";
  function tools() {
    const id = pageClub(), old = document.getElementById("sbx-soclogo"), c = on("logos") && mine(id) && me(id);
    if (!c) { old?.remove(); open = false; say = ""; return; }
    const has = !!LOGOS[id], sh = has && on("logoshare") && isShared(id), key = [id, ver, open, say, sh, on("logoshare")].join("|");
    if (old && old.dataset.key === key) return;
    const el = document.createElement("div"); el.id = "sbx-soclogo"; el.dataset.key = key;
    const btn = (act, t, cls = "") => '<button type="button" class="sbx-sl-b ' + cls + '" data-sl="' + act + '">' + t + "</button>";
    el.innerHTML = '<div class="sbx-sl-row"><button type="button" class="sbx-sl-b" data-sl="open" aria-expanded="' + open + '">🖼️ ' + (has ? "Logo" : "Add a logo") + (open ? " ▴" : " ▾") + "</button>" +
      (has && on("logoshare") ? (sh ? '<span class="sbx-sl-ok">✅ Everyone with the Club Kit sees this logo</span>' : btn("share", "📤 Share with everyone", "sbx-sl-main")) : "") + '<span class="sbx-sl-say" role="status">' + esc(say) + "</span></div>" +
      (open ? '<div class="sbx-sl-box"><div class="sbx-sl-row">' + btn("file", has ? "Change picture" : "Upload a picture") + btn("maker", "🎨 Logo maker") + btn("prompt", "📋 Copy a ChatGPT prompt") + (has ? btn("del", "Remove") : "") + "</div>" +
        '<p class="sbx-sl-p"><b>⚡ Quick logo.</b> Ready-made in your colors, with your letters. Pick one.</p><div class="sbx-sl-grid">' + quick(c).map(([n, u], i) => '<button type="button" class="sbx-sl-q" data-q="' + i + '"><img src="' + u + '" alt=""><span>' + n + "</span></button>").join("") + "</div>" +
        '<p class="sbx-sl-p">Best: a square picture, 256×256 or bigger, one bold shape, on a white or see-through background. Use your own art, or art you may use. No real teams’ logos.</p><textarea class="sbx-sl-t" readonly hidden aria-label="ChatGPT prompt"></textarea></div>' : "") +
      '<input type="file" accept="image/*" hidden aria-label="Choose a logo picture">';
    const note = (t) => { say = t; tools(); }, file = el.querySelector("input");
    const put = async (png, t) => { say = ""; note((await save(id, png)) ? t : "Your browser has no room left to keep a logo."); };
    file.onchange = async () => { const f = file.files && file.files[0]; if (!f) return; try { await put(await square(f), "Your logo is on."); } catch (e) { note(e.message); } };
    let asked = 0;
    el.onclick = async (e) => {
      const q = e.target.closest("[data-q]"), b = e.target.closest("[data-sl]"), act = b && b.dataset.sl;
      if (q) return put(quick(c)[+q.dataset.q][1], "Your logo is on.");
      if (act === "open") { open = !open; return note(""); }
      if (act === "file") return file.click();
      if (act === "del") return put(null, "Your logo is off." + (SHARED[id] ? " The shared one still shows." : ""));
      if (act === "maker") { sentTo.add(id); window.open(MAKER + "?sport=soccer&club=" + id + "&name=" + encodeURIComponent(c.name) + "&letters=" + encodeURIComponent(c.letters) + "&c1=" + encodeURIComponent(c.a) + "&c2=" + encodeURIComponent(c.b), "sbx-soclogomaker"); return; }   // its own tab: baseball's Logo Maker tab belongs to a baseball page
      if (act === "prompt") { const t = el.querySelector(".sbx-sl-t"); try { await navigator.clipboard.writeText(prompt(c)); b.textContent = "✅ Copied. Paste it into ChatGPT"; } catch (_) { t.hidden = false; t.value = prompt(c); t.select(); } return; }
      if (act !== "share") return;
      if (Date.now() - asked > 15000) { asked = Date.now(); b.textContent = "✋ Only a logo you made or may use. Tap again to share"; setTimeout(() => { if (b.isConnected && !b.disabled) b.textContent = "📤 Share with everyone"; }, 15000); return; }
      b.disabled = true; b.textContent = "Sending…";
      try { await share(id, c.name); say = ""; changed(); } catch (x) { asked = 0; b.disabled = false; b.textContent = "⚠️ " + x.message; }
    };
    const f = old && old.contains(document.activeElement) && document.activeElement.dataset.sl;
    if (old) old.replaceWith(el); else document.querySelector(".clubtop").after(el);
    if (f) el.querySelector('[data-sl="' + f + '"]')?.focus();
  }
  // 🎨 the Logo Maker hands the finished picture back here
  addEventListener("message", (e) => {
    const d = e.data; if (e.origin !== MAKER_ORIGIN || !d || d.type !== "sbx-soc-logo") return;
    const id = String(d.club || ""); if (!/^\d{4,12}$/.test(id) || !(sentTo.has(id) || mine(id))) return;
    if (typeof d.png !== "string" || d.png.length > 6e5 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.png)) return;
    save(id, d.png);
  });

  const CSS = `
.crest.sbx-sl-has{background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;position:relative}
.crest>.sbx-sl-img{position:absolute;width:1px;height:1px;opacity:0}
.crest.sbx-sl-has>.sbx-sl-img{position:static;display:block;width:100%;height:100%;object-fit:contain;opacity:1;margin:0;max-width:none}
.crest.sbx-sl-has>span{position:absolute!important;width:1px;height:1px;padding:0!important;overflow:hidden;clip-path:inset(50%)}
.sbx-sl-inl{display:inline-block!important;width:22px;height:22px;object-fit:contain;vertical-align:middle;margin:0 6px 0 0}
#sbx-soclogo{margin:10px 0 4px;color:var(--ink,#111);font:500 14px/1.4 Barlow,system-ui,sans-serif}
#sbx-soclogo *{box-sizing:border-box}
#sbx-soclogo .sbx-sl-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#sbx-soclogo button{all:unset;box-sizing:border-box;cursor:pointer}
#sbx-soclogo .sbx-sl-b{min-height:${TOUCH ? 44 : 34}px;display:inline-flex;align-items:center;padding:6px 14px;border:1px solid var(--line,#cbd5e1);border-radius:999px;background:var(--panel,#fff);color:var(--ink,#111);font:700 14px/1.2 Barlow,system-ui,sans-serif}
#sbx-soclogo .sbx-sl-b:hover{border-color:var(--ink-2,#333)}
#sbx-soclogo .sbx-sl-main{background:#f5b301;border-color:#f5b301;color:#111}
#sbx-soclogo button:focus-visible{outline:3px solid #f5b301;outline-offset:2px}
#sbx-soclogo .sbx-sl-box{margin-top:10px;padding:14px;max-width:640px;border:1px solid var(--line,#cbd5e1);border-radius:12px;background:var(--panel,#fff)}
#sbx-soclogo .sbx-sl-p{margin:12px 0 8px}
#sbx-soclogo .sbx-sl-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#sbx-soclogo .sbx-sl-q{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border:1px solid var(--line,#cbd5e1);border-radius:10px;font:700 13px/1.2 Barlow,system-ui,sans-serif}
#sbx-soclogo .sbx-sl-q:hover{border-color:#f5b301}
#sbx-soclogo .sbx-sl-q img{width:64px;height:64px}
#sbx-soclogo .sbx-sl-t{width:100%;height:110px;font:13px/1.4 system-ui,sans-serif}`;
  function draw() {
    if (!document.getElementById("sbx-soclogo-css")) { const s = document.createElement("style"); s.id = "sbx-soclogo-css"; s.textContent = CSS; (document.head || root).append(s); }
    dress(); tools();
  }
  let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; draw(); }, 80); };
  let sw = ""; const look = () => { const n = on("logos") + "|" + on("logoshare"); if (n !== sw) { sw = n; ver++; } if (!document.hidden) { draw(); loadShared(); } };
  look(); addEventListener("hashchange", () => { open = false; say = ""; soon(); });
  // the page redraws its lists by itself: badges that came back plain are dressed again right away
  const view = document.getElementById("view") || document.body; new MutationObserver(soon).observe(view, { childList: true, subtree: true });
  const who = document.getElementById("who"); if (who) new MutationObserver(soon).observe(who, { childList: true, subtree: true });
  setInterval(look, 3000); document.addEventListener("visibilitychange", look);
})();

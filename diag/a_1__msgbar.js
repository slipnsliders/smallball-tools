/*
 * Commish messages (db/99; Ed, 30 Nov 2026): "If Commish wants to send a line to everyone a banner,
 * just like the game banners appears with the message. click to close, and the message times out
 * and disappears on its own. per setting in the dash."
 *
 * A navy bar like the Live now bar, just above it, with a red COMMISH tag (FOR YOU when it was sent
 * to this owner alone). It stays for the message's seconds, a thin line running down to show how
 * long is left (paused while the pointer is on it), or until its x is clicked. Each browser sees a
 * message once. Asked for on load and every minute, so a message reaches people already here.
 * Loaded on the site and the game page.
 */
(() => {
  if (window.__sbMsgbar) return;
  window.__sbMsgbar = true;
  const css = `
#msgbar{max-width:1088px;width:100%;margin:12px auto 0;display:flex;flex-direction:column;gap:6px}
#msgbar[hidden]{display:none}
.mb-row{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;padding:10px 10px 10px 12px;border-radius:14px;color:#fff;
  background:linear-gradient(120deg,#0f1a3a,#1b2a5c);box-shadow:0 2px 10px rgba(15,26,58,.18);animation:mbIn .35s ease-out}
@keyframes mbIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.mb-row.out{transition:opacity .4s,transform .4s;opacity:0;transform:translateY(-6px)}
.mb-tag{flex:none;font:700 11px/1 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;background:#d7192d;border-radius:999px;padding:6px 10px}
.mb-tag.you{background:#ffd34d;color:#0f1a3a}
.mb-tag.srv{background:#2f7de1;color:#fff}
.mb-text{flex:1;min-width:0;font:600 15px/1.35 "IBM Plex Sans",system-ui,sans-serif;color:#fff;text-decoration:none;overflow-wrap:anywhere}
a.mb-text:hover{text-decoration:underline}
.mb-x{flex:none;background:none;border:0;color:#c9d3ea;font-size:24px;line-height:1;padding:0 6px;cursor:pointer}
.mb-x:hover{color:#fff}
.mb-time{position:absolute;left:0;bottom:0;height:3px;background:#ffd34d;width:100%;transform-origin:left}
.mb-clock{flex:none;font:700 18px/1 "IBM Plex Mono",ui-monospace,monospace;color:#ffd34d;font-variant-numeric:tabular-nums}
.mb-go{flex:none;background:#fff;color:#d7192d;border-radius:999px;padding:7px 16px;font:italic 400 16px/1 Impact,"Anton",sans-serif;text-decoration:none;white-space:nowrap}
.mb-go:hover{background:#d7192d;color:#fff}
@media (max-width:640px){.mb-text{font-size:14px}}`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const KEY = 'sb.msgSeen';
  const seen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const markSeen = (id) => {
    try { const s = seen().filter((x) => x !== id); s.push(id); localStorage.setItem(KEY, JSON.stringify(s.slice(-60))); } catch { /* private mode */ }
    shown.add(id);
  };
  const shown = new Set();   // this page, even when storage is unavailable
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let bar = null, queue = [], showing = null;
  const place = () => {
    if (bar && bar.isConnected) return bar;
    const live = document.getElementById('livebar');
    if (!live) return null;
    bar = document.createElement('div');
    bar.id = 'msgbar'; bar.hidden = true; bar.setAttribute('role', 'status');
    bar.innerHTML = '<div id="mb-nt"></div><div id="mb-msg"></div>';
    live.parentNode.insertBefore(bar, live);
    return bar;
  };
  const slot = (id) => (place() ? document.getElementById(id) : null);
  const refresh = () => { if (bar) bar.hidden = !bar.querySelector('.mb-row'); };

  const next = () => {
    showing = null;
    const m = queue.shift();
    const box = slot('mb-msg');
    if (!m) { if (box) box.innerHTML = ''; refresh(); return; }
    if (!box) return;
    showing = m.message_id;
    // db/104: the game's own messages ("you got a note") come from SB-Server, with a button
    const server = m.sender === 'server';
    const link = m.url && !m.go_label ? `<a class="mb-text" href="${esc(m.url)}">${esc(m.body)}</a>` : `<span class="mb-text">${esc(m.body)}</span>`;
    const go = m.url && m.go_label ? `<a class="mb-go" href="${esc(m.url)}">${esc(m.go_label)} &rsaquo;</a>` : '';
    const tag = server ? '<span class="mb-tag srv">SB-Server</span>'
      : `<span class="mb-tag${m.personal ? ' you' : ''}">${m.personal ? 'For you' : 'Commish'}</span>`;
    box.innerHTML = `<div class="mb-row">${tag}${link}${go}
      <button class="mb-x" type="button" aria-label="Close" title="Close">&times;</button><span class="mb-time"></span></div>`;
    refresh();
    const row = box.firstElementChild, time = row.querySelector('.mb-time');
    const total = Math.max(3, Number(m.show_seconds) || 20) * 1000;
    let left = total, last = performance.now(), paused = false, done = false;
    const close = () => {
      if (done) return; done = true;
      markSeen(m.message_id);
      row.classList.add('out');
      setTimeout(next, 400);
    };
    row.querySelector('.mb-x').addEventListener('click', close);
    row.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => markSeen(m.message_id)));
    row.addEventListener('mouseenter', () => { paused = true; });
    row.addEventListener('mouseleave', () => { paused = false; last = performance.now(); });
    const tick = (now) => {
      if (done) return;
      if (!paused) { left -= now - last; }
      last = now;
      time.style.transform = `scaleX(${Math.max(0, left / total)})`;
      if (left <= 0) close(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // One new team a day (db/100): the owner asked to make one early. The row counts down to the
  // moment, then offers the button. Its x hides it until the next phase (ready), then for good.
  let nt = null, ntTimer = null, skew = 0;
  const NTKEY = 'sb.ntHide';
  const ntHidden = (phase) => { try { return localStorage.getItem(NTKEY) === nt.ready_at + '|' + phase; } catch { return false; } };
  const ntDraw = () => {
    const box = slot('mb-nt'); if (!box) return;
    if (!nt) { box.innerHTML = ''; refresh(); return; }
    const left = new Date(nt.ready_at).getTime() - (Date.now() + skew), phase = left > 0 ? 'wait' : 'ready';
    if (ntHidden(phase)) { box.innerHTML = ''; refresh(); return; }
    if (box.dataset.phase !== phase) {
      box.dataset.phase = phase;
      box.innerHTML = phase === 'wait'
        ? `<div class="mb-row"><span class="mb-tag you">For you</span><span class="mb-text">Your next new team can be made in</span><span class="mb-clock"></span>
            <button class="mb-x" type="button" aria-label="Hide" title="Hide until it's ready">&times;</button></div>`
        : `<div class="mb-row"><span class="mb-tag you">For you</span><span class="mb-text">Your new team is ready to make.</span><a class="mb-go" href="/#/new">Make it now &rsaquo;</a>
            <button class="mb-x" type="button" aria-label="Close" title="Close">&times;</button></div>`;
      box.querySelector('.mb-x').onclick = () => { try { localStorage.setItem(NTKEY, nt.ready_at + '|' + phase); } catch { /* */ } box.dataset.phase = ''; ntDraw(); };
      refresh();
    }
    const clock = box.querySelector('.mb-clock');
    if (clock) {
      const sec = Math.max(0, Math.floor(left / 1000)), h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s2 = sec % 60;
      clock.textContent = `${h}:${String(m).padStart(2, '0')}:${String(s2).padStart(2, '0')}`;
    }
  };
  const ntSet = (v) => {
    const key = v ? v.ready_at : null;
    if (key !== (nt && nt.ready_at)) { const box = slot('mb-nt'); if (box) box.dataset.phase = ''; }
    nt = v;
    clearInterval(ntTimer); ntTimer = nt ? setInterval(ntDraw, 1000) : null;
    ntDraw();
  };

  const poll = async () => {
    try {
      const r = await fetch('/messages', { credentials: 'same-origin' }).then((x) => (x.ok ? x.json() : { messages: [] }));
      if (r.now) skew = new Date(r.now).getTime() - Date.now();
      if ('new_team' in r) ntSet(r.new_team);
      const old = new Set(seen());
      for (const m of r.messages || []) {
        if (old.has(m.message_id) || shown.has(m.message_id) || m.message_id === showing || queue.some((q) => q.message_id === m.message_id)) continue;
        queue.push(m);
      }
      if (!showing && queue.length) next();
    } catch { /* offline: next time */ }
  };
  window.sbMessagesPoll = poll;   // the site asks again straight after a request
  const start = () => { poll(); setInterval(poll, 60_000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

// 🎉 What's behind the play: a painted backdrop for each sport, and a crowd that sits, cheers when you make one and groans when you miss.
// The pictures are in art/. fans.webp = 8 fans across, 3 poses down (sit, cheer, groan). golf.webp = the mini putt pieces, seen from above. people.webp = snacks, camera, flag, drum across, 2 poses down.
import { cl } from "./kit.mjs?v=18";
const pic = (n, then) => { const i = new Image(); i.onload = () => then && then(); i.src = "art/" + n + ".webp?v=1"; return i; }, BACK = {}; let FANS = null, FOLK = null, GOLF = null;
export function load(ids, then) { FANS = pic("fans", then); FOLK = pic("people", then); GOLF = pic("golf", then); for (const id of ids) BACK[id] = pic(id, then); }
const TINT = { basketball: .3, soccer: .12, hockey: .1, football: .05, baseball: .16 };   // how much darker the picture gets, so the ball and the words stand out
// the backdrop, from the top of the screen down to the wall at y = w
export function back(c, v, id, w) {
  const { x0, x1, y0 } = v, im = BACK[id], W = x1 - x0, H = w + 2 - y0; c.fillStyle = "#1b2240"; c.fillRect(x0, y0, W, H); if (!im || !im.naturalWidth) return;
  const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), a = W / k, b = H / k; c.imageSmoothingEnabled = true; c.drawImage(im, (im.naturalWidth - a) / 2, im.naturalHeight - b, a, b, x0, y0, W, H);
  c.fillStyle = `rgba(14,20,44,${TINT[id] || 0})`; c.fillRect(x0, y0, W, H); const g = c.createLinearGradient(0, y0, 0, y0 + H * .55); g.addColorStop(0, "rgba(14,20,44,.5)"); g.addColorStop(1, "rgba(14,20,44,0)"); c.fillStyle = g; c.fillRect(x0, y0, W, H * .55);
}
// two rows behind the wall, or one (few) where the big words sit close above it. mood = [cheer, groan], each counting down to 0 · t = the clock
export function crowd(c, v, w, [cheer, groan], t, calm, few) {
  if (!FANS || !FANS.naturalWidth) return; const fw = FANS.naturalWidth / 8, fh = FANS.naturalHeight / 3, Z = 42, gap = 27; c.save(); c.beginPath(); c.rect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, w - v.y0 + 20); c.clip(); c.imageSmoothingEnabled = true;
  for (const row of [1, 0]) {
    const off = row ? gap / 2 : 0, z = row ? Z * .92 : Z;
    for (let i = Math.floor((v.x0 - 200 - gap) / gap); i <= (v.x1 - 200 + gap) / gap; i++) {
      const r = ((i * 7919 + row * 104729 + 1e6) % 97) / 97, x = 200 + i * gap + off, base = w + (row ? -9 : 9), up = cheer > r * .25, down = !up && groan > r * .2, hop = calm ? 0 : up ? Math.abs(Math.sin(t * (8 + r * 3) + r * 9)) * 6 * cl(cheer * 2) : Math.sin(t * (1.1 + r) + r * 9) * .7;
      // now and then it's a flag or a drum instead of a fan
      if (row && FOLK && FOLK.naturalWidth && (i % 9 + 9) % 9 === 4) { const n = (i % 2 ? 2 : 3), W = FOLK.naturalWidth / 4, H = FOLK.naturalHeight / 2, beat = calm ? 0 : Math.floor(t * (up ? 5 : 1.4) + r) % 2, s = 62; c.drawImage(FOLK, n * W, beat * H, W, H, x - s * W / H / 2, base + 14 - s - hop, s * W / H, s); continue; }
      if (few && row) continue; const k = (i * 3 + row * 5 + 800) % 8, dw = z * fw / fh; c.drawImage(FANS, k * fw, (up ? 1 : down ? 2 : 0) * fh, fw, fh, x - dw / 2, base - z - hop, dw, z);
    }
  }
  c.restore();
}
// ── the mini putt pieces ── where each one is in golf.webp: x, y, width, height
const AT = { mill: [14, 34, 187, 133], blades: [232, 12, 177, 177], castle: [430, 12, 209, 178], spin: [4, 284, 206, 37], log: [232, 278, 177, 51], post: [476, 244, 118, 119], pipe: [690, 242, 119, 123], pond: [34, 406, 147, 198], sand: [232, 416, 178, 179], hill: [432, 406, 207, 197], volcano: [664, 422, 171, 167] }, tints = new Map();
// one piece, w by h, with its middle at (x, y). tint = paint it that color (the pipes, so you can tell which goes where)
export function piece(c, n, x, y, w, h, tint) {
  const [sx, sy, sw, sh] = AT[n]; if (!GOLF || !GOLF.naturalWidth) { c.fillStyle = tint || "#8e99b0"; c.fillRect(x - w / 2, y - h / 2, w, h); return; }   // no picture yet: a plain block, so you still see what's in the way
  c.imageSmoothingEnabled = true; if (!tint) { c.drawImage(GOLF, sx, sy, sw, sh, x - w / 2, y - h / 2, w, h); return; }
  let t = tints.get(n + tint); if (!t) { t = document.createElement("canvas"); t.width = sw; t.height = sh; const k = t.getContext("2d"); k.drawImage(GOLF, sx, sy, sw, sh, 0, 0, sw, sh); k.globalCompositeOperation = "color"; k.fillStyle = tint; k.fillRect(0, 0, sw, sh); k.globalCompositeOperation = "destination-in"; k.drawImage(GOLF, sx, sy, sw, sh, 0, 0, sw, sh); tints.set(n + tint, t); }
  c.drawImage(t, x - w / 2, y - h / 2, w, h);
}

#!/usr/bin/env python3
"""⚽ The Derby's soccer men: cuts the two Gemini sheets (4 x 2 poses on magenta) into docs/derby/art/soccer-men.png.
   python3 -I scripts/derby-soccer-men.py <folder with kicker-raw.png and keeper-raw.png>
Top two rows = the kicker, bottom two = the keeper, 112 x 126 a pose. Every pixel is snapped to one of SmallBall's color groups so
soccer.mjs can paint any club: pure gray = uniform, blue (hue .60 to .68) = cap and socks, the rest = skin.
Alpha 250 = never recolored (boots, the keeper's gloves). Prints where the feet and gloves sit, for POSE in docs/derby/soccer.mjs."""
import colorsys, os, sys
import numpy as np
from PIL import Image
W, H, S = 112, 126, 3
MORE = {(1, 3): (45, 87, 70, 103), (1, 4): (25, 60, 36, 70), (1, 6): (17, 94, 31, 105)}   # gloves that touch his shirt or shorts: x, y, x, y in that pose
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

def blobs(m):
    """connected groups of True pixels, biggest first"""
    seen, out = np.zeros(m.shape, bool), []
    for y, x in zip(*np.where(m)):
        if seen[y, x]: continue
        seen[y, x] = True; todo, got = [(y, x)], []
        while todo:
            a, b = todo.pop(); got.append((a, b))
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < m.shape[0] and 0 <= d < m.shape[1] and m[c, d] and not seen[c, d]: seen[c, d] = True; todo.append((c, d))
        out.append(got)
    return sorted(out, key=len, reverse=True)

sheet = np.zeros((H * 4, W * 4, 4), np.uint8)
for who, name in enumerate(("kicker", "keeper")):
    raw = np.array(Image.open(os.path.join(sys.argv[1], name + "-raw.png")).convert("RGB")).astype(int)
    r, g, b = raw[..., 0], raw[..., 1], raw[..., 2]
    man = ~((np.minimum(r, b) - g > 45) & (abs(r - b) < 90))   # not magenta, nor the pink fringe
    for i in range(8):
        cy, cx = i // 4 * H * S, i % 4 * W * S; out = np.zeros((H, W, 4), np.uint8); kind = np.zeros((H, W), int)   # 1 uniform 2 blue 3 skin 4 boots
        for y in range(H):
            for x in range(W):
                m = man[cy + y * S:cy + y * S + S, cx + x * S:cx + x * S + S]
                if m.sum() < 5: continue
                p = raw[cy + y * S:cy + y * S + S, cx + x * S:cx + x * S + S][m]; h, s, v = colorsys.rgb_to_hsv(*(np.median(p, axis=0) / 255))
                if .53 < h < .74 and s > .35: kind[y, x] = 2; c = colorsys.hsv_to_rgb(.64, s, v)
                elif s < .2 or v < .16: kind[y, x] = 1; c = (v, v, v)
                else: kind[y, x] = 3; c = colorsys.hsv_to_rgb(h, max(s, .22), v)
                out[y, x] = [*(round(q * 255) for q in c), 255]
        for got in blobs(out[..., 3] > 0)[1:]:   # stray specks
            for y, x in got: out[y, x] = 0; kind[y, x] = 0
        ys, xs = np.where(kind > 0); feet = ys.max() + 1; parts = blobs(kind == 1); shirt = parts[0]; mid = np.mean([x for _, x in shirt]); gloves = []
        for got in parts:
            a = np.array(got); v = np.mean([out[y, x, 0] for y, x in got]); near = any(kind[max(0, y - 2):y + 3, max(0, x - 2):x + 3].ravel().tolist().count(2) for y, x in got)
            if v < 95 and got is not shirt:   # boots
                for y, x in got: out[y, x, 3] = 250
            elif who and got is not shirt and near and len(got) > 25 and v > 120:
                for y, x in got: out[y, x, 3] = 250
                gloves.append((len(got), a[:, 1].mean(), a[:, 0].mean()))
        if (who, i) in MORE:
            x0, y0, x1, y1 = MORE[who, i]; box = out[y0:y1, x0:x1]; box[(kind[y0:y1, x0:x1] == 1) & (box[..., 0] > 120), 3] = 250
        sheet[(who * 2 + i // 4) * H:(who * 2 + i // 4) * H + H, i % 4 * W:i % 4 * W + W] = out
        print(name, i, "mid", round(mid), "feet", feet, "gloves", [(n, round(x), round(y)) for n, x, y in gloves])
Image.fromarray(sheet).save(os.path.join(root, "docs/derby/art/soccer-men.png"), optimize=True)

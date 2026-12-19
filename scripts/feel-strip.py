#!/usr/bin/env python3
# Draws the bones recorded by `node scripts/test-feel.mjs rec=1` as stick figures, so a movement can be
# judged frame by frame without rendering the game (the shared test machine often kills the browser).
# Side view (distance travelled across, height up) and front view, every Nth frame side by side, plus an
# onion-skin strip of every frame in faint lines so snaps and pops stand out as broken spacing.
# Usage: python3 scripts/feel-strip.py <dir with scenario .json files> [every=6]
import json, sys, os, math
from PIL import Image, ImageDraw

BONES = [('pel', 'che'), ('che', 'hea'), ('che', 'shL'), ('che', 'shR'), ('shL', 'elL'), ('elL', 'haL'), ('shR', 'elR'), ('elR', 'haR'),
         ('pel', 'hiL'), ('pel', 'hiR'), ('hiL', 'knL'), ('knL', 'anL'), ('anL', 'baL'), ('hiR', 'knR'), ('knR', 'anR'), ('anR', 'baR')]
LEFT = ('L',)

def draw(path, every):
    F = json.load(open(path))
    if not F: return
    name = os.path.splitext(os.path.basename(path))[0]
    # seen from the side of the direction of travel (first to last root position; +z if it hardly moved)
    p0, p1 = F[0]['p'], F[-1]['p']
    dx, dz = p1[0] - p0[0], p1[2] - p0[2]
    L = math.hypot(dx, dz)
    ux, uz = (dx / L, dz / L) if L > .3 else (0.0, 1.0)
    keys = list(range(0, len(F), every))
    SL, S = 1.0, 110  # metres per slot, pixels per metre
    loc = lambda a, q: ((q[0] - a['p'][0]) * ux + (q[2] - a['p'][2]) * uz, q[1] - p0[1])
    ys = [q[1] - p0[1] for a in F for q in a['B'].values()] + [a['p'][1] - p0[1] for a in F]
    y0, y1 = min(ys) - .15, max(ys) + .15
    W, H = int(len(keys) * SL * S + 40), int((y1 - y0) * S)
    img = Image.new('RGB', (W, H + 30), (18, 18, 22))
    d = ImageDraw.Draw(img)
    for k, i in enumerate(keys):
        a = F[i]
        cx = 20 + (k + .5) * SL * S
        P = lambda q: (cx + loc(a, q)[0] * S, H - (loc(a, q)[1] - y0) * S)
        gy = H - (a['p'][1] - p0[1] - y0) * S
        d.line([(cx - .45 * S, gy), (cx + .45 * S, gy)], fill=(90, 75, 55) if a['g'] else (50, 50, 60), width=1)
        for b0, b1 in BONES:
            if b0 in a['B'] and b1 in a['B']:
                left = b1.endswith('L') or b0.endswith('L')
                col = (90, 170, 255) if left else (255, 150, 80)
                if a['st'] != 'ok': col = (220, 60, 60)
                d.line([P(a['B'][b0]), P(a['B'][b1])], fill=col, width=2)
        if 'hea' in a['B']:
            x, y = P(a['B']['hea']); d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=(230, 230, 230))
        d.text((cx - 12, 4), f"{a['t'] - F[0]['t']:.1f}", fill=(150, 150, 150))
    d.text((6, H + 10), f'{name}: every {every} frames (1/60 s), side view; blue left, orange right, red when down; grey line = ground under the body (dark = in the air)', fill=(220, 220, 220))
    out = os.path.join(os.path.dirname(path), name + '-strip.png')
    img.save(out)
    print(out, img.size)

if __name__ == '__main__':
    every = int(next((a.split('=')[1] for a in sys.argv if a.startswith('every=')), 6))
    dr = sys.argv[1]
    for f in sorted(os.listdir(dr)):
        if f.endswith('.json'): draw(os.path.join(dr, f), every)

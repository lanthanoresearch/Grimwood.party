"""Bakes the phone in your hand (scripts/bake-phone-hand.c) into src/js/96h-phone-art.js: one small WebP picture,
the handset (with the light that does not depend on the skin) above the light on the skin; the page multiplies the
second by your own skin colour. Needs gcc, Pillow and numpy; only to change the art.
Usage: python3 scripts/bake-phone-hand.py                 (the real thing, a few minutes)
       python3 scripts/bake-phone-hand.py preview out.png [scale] [samples] [skin 0-7]"""
import base64, io, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
SKINS = [[.46,.31,.23],[.42,.27,.19],[.36,.22,.145],[.30,.175,.11],[.22,.125,.075],[.155,.085,.05],[.10,.055,.034],[.065,.038,.025]]
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055)
def printing(ps=6):
    """what is printed on the keys: the most used ones have lost most of theirs"""
    im = Image.new('L', (232 * ps, 540 * ps), 0); d = ImageDraw.Draw(im); B = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
    f1, f2, f3 = (ImageFont.truetype(B, int(s * ps)) for s in (14, 8.2, 10))
    keys = [('1', '.,?'), ('2', 'abc'), ('3', 'def'), ('4', 'ghi'), ('5', 'jkl'), ('6', 'mno'), ('7', 'pqrs'), ('8', 'tuv'), ('9', 'wxyz'), ('*', '+'), ('0', '_'), ('#', 'aA')]
    wear = {'2': .4, '5': .3, '6': .5, '8': .45, '0': .6}
    for i, (n, l) in enumerate(keys):
        x, y, o = 30 + i % 3 * 60, 364 + i // 3 * 34, 1 - wear.get(n, 0)
        d.text(((x + 16) * ps, (y + 13.5) * ps), n, font=f1, fill=int(235 * o), anchor='mm'); d.text(((x + 36) * ps, (y + 13.8) * ps), l, font=f2, fill=int(165 * o), anchor='mm')
    P = lambda *q: [(x * ps, y * ps) for x, y in q]
    for q in (P((116, 291), (112, 296), (120, 296)), P((116, 345), (112, 340), (120, 340)), P((89, 318), (94, 314), (94, 322)), P((143, 318), (138, 314), (138, 322))): d.polygon(q, fill=150)
    d.arc([39 * ps, 319.5 * ps, 59 * ps, 335.5 * ps], 205, 335, fill=220, width=int(3 * ps)); d.arc([173 * ps, 313.5 * ps, 193 * ps, 329.5 * ps], 25, 155, fill=220, width=int(3 * ps))
    w = sum(d.textlength(ch, font=f3) for ch in 'CORVID') + 5 * 3.5 * ps; x = 116 * ps - w / 2
    for ch in 'CORVID': d.text((x, 277 * ps), ch, font=f3, fill=190, anchor='lm'); x += d.textlength(ch, font=f3) + 3.5 * ps
    return im, ps
def bake(scale, spp, jobs=4):
    with tempfile.TemporaryDirectory() as t:
        exe = os.path.join(t, 'bake'); subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-w', '-o', exe, os.path.join(here, 'bake-phone-hand.c'), '-lm'])
        im, ps = printing(); g = os.path.join(t, 'p.gray'); open(g, 'wb').write(b'%d %d %d\n' % (im.width, im.height, ps) + im.tobytes())
        W, H = round(488 * scale), round(568 * scale); n = jobs * 4; edges = [H * i // n for i in range(n + 1)]; outs = []; todo = list(range(n)); run = []
        while todo or run:
            while todo and len(run) < jobs: i = todo.pop(0); o = os.path.join(t, '%d.raw' % i); outs.append((i, o)); run.append(subprocess.Popen([exe, str(scale), str(spp), str(edges[i]), str(edges[i + 1]), g, o]))
            run.pop(0).wait()
        return np.concatenate([np.fromfile(o, np.float32).reshape(-1, W, 7) for _, o in sorted(outs)])
def over(a, skin, bg=None):
    rgb = a[..., :3] + a[..., 4:7] * np.array(SKINS[skin]); al = a[..., 3:4]; bg = np.array([.006, .008, .009]) if bg is None else bg; return Image.fromarray((srgb(rgb + bg * (1 - al)) * 255 + .5).astype(np.uint8))
if len(sys.argv) > 1 and sys.argv[1] == 'preview':
    a = sys.argv[2:] + [None] * 4; im = bake(float(a[1] or 1), int(a[2] or 1)); np.save(a[0] + '.npy', im); over(im, int(a[3] or 1)).save(a[0]); print('preview', a[0])
else:
    a = np.load(sys.argv[2]) if len(sys.argv) > 2 else bake(2, 9)
    if len(sys.argv) <= 2: np.save(os.path.join(tempfile.gettempdir(), 'phone-hand.npy'), a)
    al = np.clip(a[..., 3:4], 1e-4, 1); vis = al > .002
    top = srgb(np.where(vis, a[..., :3] / al, 0)); skin = srgb(np.where(vis, a[..., 4:7] / al, 0) / 1.6)   # the skin's light can pass 1: stored over 1.6
    h = a.shape[0]; rgba = np.concatenate([np.concatenate([top, al], 2), np.concatenate([skin, np.ones_like(al)], 2)])
    b = io.BytesIO(); Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=84, method=6, alpha_quality=90)
    open(os.path.join(root, 'src/js/96h-phone-art.js'), 'w').write("/* Made by scripts/bake-phone-hand.py: the old phone and the hand that holds it, ray-marched once. The upper half is the\n   handset (and what shines); the lower half is the light on the skin, which 96h-phone.js multiplies by your skin colour. */\nconst PH_ART = 'data:image/webp;base64," + base64.b64encode(b.getvalue()).decode() + "';\n")
    print('src/js/96h-phone-art.js', len(b.getvalue()), 'bytes of picture,', a.shape[1], 'x', h)

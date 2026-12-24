# pack2.py <dir> <name>: the pages of a pack as the game reads them (02d-gear.js), every page filled whole
import sys, os, numpy as np
from PIL import Image
d, name = sys.argv[1:3]; Z = dict(np.load(d + '/pages.npz'))
def fill(a, m):
    L = [(a * m, m)]
    while L[-1][0].shape[0] > 1:
        x, w = L[-1]; h = x.shape[0] // 2; f = lambda z: z.reshape(h, 2, h, 2, -1).sum((1, 3)); L.append((f(x), f(w)))
    x, w = L[-1]; v = x / np.maximum(w, 1e-6)
    for x, w in L[-2::-1]: v = np.repeat(np.repeat(v, 2, 0), 2, 1); v = np.where(w > 0, x / np.maximum(w, 1e-6), v)
    return v
q = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
C, G = [], []
for p in range(len(Z['col'])):
    m = (Z['col'][p].sum(-1, keepdims=True) > 0).astype(np.float32); c = fill(Z['col'][p], m); r = fill(Z['rma'][p], m); n = Z['nor'][p]
    C.append(np.sqrt(np.clip(c * r[..., 2:3] ** .8, 0, 1)))
    G.append(np.concatenate([np.concatenate([n[..., 0], n[..., 1]], 1), np.concatenate([r[..., 0], r[..., 1]], 1)], 0))
q(np.concatenate(C, 0)).save(f'{d}/{name}_c.webp', quality=int(sys.argv[3]) if len(sys.argv) > 3 else 82, method=6); q(np.concatenate(G, 1)).save(f'{d}/{name}_n.webp', quality=74, method=6)
for f in (name + '_c.webp', name + '_n.webp', name + '.bin'): print(f, os.path.getsize(f'{d}/{f}') // 1024, 'KB')

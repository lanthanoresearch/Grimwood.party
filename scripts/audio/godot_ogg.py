#!/usr/bin/env python3
"""Takes the Ogg Vorbis recordings back out of a Godot 4 game pack (index.pck.part0, part1 ...).

  python3 -I scripts/audio/godot_ogg.py <folder with the pack> <folder to write to>

The packets are the original ones, only put back in an Ogg container: nothing is decoded or encoded again."""
import glob, os, struct, sys

SRC, OUT = sys.argv[1:3]
d = b''.join(open(f, 'rb').read() for f in sorted(glob.glob(os.path.join(SRC, 'index.pck.part*'))))
u32 = lambda b, p: struct.unpack('<I', b[p:p + 4])[0]
assert d[:4] == b'GDPC' and u32(d, 4) >= 2, 'not a Godot 4 pack'

CRC = []
for i in range(256):
    r = i << 24
    for _ in range(8): r = ((r << 1) ^ 0x04c11db7) & 0xffffffff if r & 0x80000000 else (r << 1) & 0xffffffff
    CRC.append(r)
def crc(b):
    c = 0
    for x in b: c = ((c << 8) & 0xffffffff) ^ CRC[(c >> 24) ^ x]
    return c

def files():
    base = struct.unpack('<Q', d[24:32])[0]
    p = struct.unpack('<Q', d[32:40])[0] if u32(d, 4) >= 3 else 32 + 64
    n = u32(d, p); p += 4
    for _ in range(n):
        l = u32(d, p); name = d[p + 4:p + 4 + l].rstrip(b'\0').decode(); p += 4 + l
        at, size = struct.unpack('<QQ', d[p:p + 16]); p += 36
        yield name, d[base + at:base + at + size]

def ogg(b):
    """the resource holds an array of pages, each an array of packets (type 30: array, 31: bytes, 48: 64-bit numbers)"""
    p = b.index(b'\x01vorbis') - 24; assert u32(b, p) == 30
    n = u32(b, p + 4) & 0x7fffffff; p += 8; pages = []; gran = None
    for _ in range(n):
        m = u32(b, p + 4) & 0x7fffffff; p += 8; P = []
        for _ in range(m): l = u32(b, p + 4); P.append(b[p + 8:p + 8 + l]); p += 8 + l + (-l) % 4
        pages.append(P)
    while gran is None:
        if u32(b, p) == 48 and u32(b, p + 4) == n: gran = struct.unpack('<%dq' % n, b[p + 8:p + 8 + 8 * n])
        p += 4
    out = b''
    for i, P in enumerate(pages):
        seg = [s for k in P for s in [255] * (len(k) // 255) + [len(k) % 255]]
        h = b'OggS\0' + bytes([(i == 0) * 2 + (i == n - 1) * 4]) + struct.pack('<qIII', gran[i], 1, i, 0) + bytes([len(seg)]) + bytes(seg); body = b''.join(P)
        out += h[:22] + struct.pack('<I', crc(h + body)) + h[26:] + body
    return out

os.makedirs(OUT, exist_ok=True)
for name, b in files():
    if name.endswith('.oggvorbisstr'): f = os.path.basename(name).split('.ogg')[0] + '.ogg'; open(os.path.join(OUT, f), 'wb').write(ogg(b)); print(f)

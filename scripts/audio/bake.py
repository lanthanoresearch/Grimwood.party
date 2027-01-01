#!/usr/bin/env python3
"""Cuts the game's real sounds out of public-domain (CC0) recordings.

  sh scripts/audio/fetch.sh /tmp/sounds && python3 -I scripts/audio/bake.py /tmp/sounds [parts...] [--write]
  needs ffmpeg (with rubberband and libmp3lame), numpy, scipy

Writes assets/audio/<group>.mp3 (many short clips in a row) and src/js/64a-audio-recdata.js (where each clip is, how loud
to play it, whose voice it is). Every clip is brought to the loudness its predecessor in the game had (levels.json: loudest
60 ms and average, weighted for the ear), because how far a noise is heard is part of the game's balance."""
import glob, json, os, re, subprocess, sys, zlib
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = os.path.abspath(sys.argv[1])
SR = 32000
LV = json.load(open(os.path.join(HERE, 'levels.json')))
rng = np.random.default_rng(7)

# ---- reading and shaping ----
_cache = {}
def find(pat):
    f = sorted(glob.glob(os.path.join(SRC, pat), recursive=True))
    if not f: raise SystemExit('no such recording: ' + pat)
    return f
def rd(pat, i=0, ch=None, extra=None):
    """a recording as mono samples (ch: only that channel). extra: ffmpeg filters"""
    f = find(pat)[i]; key = (f, ch, extra)
    if key not in _cache:
        af = ([] if ch is None else ['pan=mono|c0=c%d' % ch]) + ([extra] if extra else [])
        cmd = ['ffmpeg', '-v', 'error', '-i', f] + (['-af', ','.join(af)] if af else []) + ['-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
        _cache[key] = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(float)
    return _cache[key].copy()
def ff(x, af):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).astype(float)
def cut(x, a, b): return x[int(a * SR):int(b * SR)].copy()
def flt(x, lo=None, hi=None, n=2):
    if lo: x = sosfilt(butter(n, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(n, hi, 'lp', fs=SR, output='sos'), x)
    return x
def near(x, f, g):
    """more of what lies above f: small speakers (phones) have nothing below about 300 Hz, there a deep sound would be gone"""
    return x + g * flt(x, f, None, 1)
def rate(x, r):
    """played faster or slower, like a tape: pitch and throat change together (bigger, smaller)"""
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), flt(x, hi=min(15000, 14500 / r)) if r > 1 else x)
def pitch(x, st, tempo=1.0): return ff(x, 'rubberband=pitch=%.5f:tempo=%.4f:formant=preserved:pitchq=quality' % (2 ** (st / 12), tempo))
def denoise(x, db=12, nf=-45): return ff(x, 'afftdn=nr=%g:nf=%g' % (db, nf))
def fade(x, i=.004, o=.03):
    a, b = max(1, int(i * SR)), max(1, int(o * SR)); a = min(a, len(x)); b = min(b, len(x)); x = x.copy()
    x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2; return x
def env(x, w=.01):
    n = max(1, int(w * SR)); c = np.cumsum(np.r_[np.zeros(n), x * x]); return np.sqrt(np.maximum(c[n:] - c[:-n], 0) / n)
def trim(x, on=-34, off=-42, pre=.006, tail=.02):
    """from just before it starts to where it has died away"""
    e = 20 * np.log10(env(x) + 1e-9); m = e.max(); s = np.argmax(e > m + on); q = len(e) - np.argmax(e[::-1] > m + off)
    return x[max(0, s - int((pre + .01) * SR)):min(len(x), q + int(tail * SR))]
def segs(x, thr=-30, gap=.12, least=.08, w=.02):
    """the separate sounds in a recording: louder than thr (dB under the loudest), at least gap apart"""
    e = 20 * np.log10(env(x, w) + 1e-9) > 20 * np.log10(env(x, w).max()) + thr; out = []; i = 0; idx = np.flatnonzero(np.diff(np.r_[0, e.astype(int), 0]))
    for a, b in zip(idx[::2], idx[1::2]):
        if out and a - out[-1][1] < gap * SR: out[-1][1] = b
        else: out.append([a, b])
    return [x[max(0, a - int((w + .008) * SR)):min(len(x), b + int(.03 * SR))].copy() for a, b in out if b - a > least * SR]
def tops(x, n, before, after):
    """the n loudest moments of a long recording"""
    e = env(x, .12); out = []
    for _ in range(n): i = int(np.argmax(e)); out.append(x[max(0, i - int(before * SR)):i + int(after * SR)].copy()); e[max(0, i - int((before + after) * SR)):i + int((before + after) * SR)] = 0
    return out
def mix(*parts):
    """(samples, start in seconds, gain) ..., each first brought to a peak of 1"""
    n = max(int(t * SR) + len(x) for x, t, g in parts); o = np.zeros(n)
    for x, t, g in parts: s = int(t * SR); o[s:s + len(x)] += x / (np.abs(x).max() + 1e-9) * g
    return o
def peakwin(x, before, after):
    i = int(np.argmax(env(x))); return x[max(0, i - int(before * SR)):i + int(after * SR)].copy()
def loop(x, f=1.0):
    """joins end to start without a seam (equal power)"""
    n = int(f * SR); a = np.sin(np.linspace(0, np.pi / 2, n)); y = x[:-n].copy(); y[:n] = x[:n] * a + x[-n:] * a[::-1]; return y
def level(x, w=1.5):
    """evens out a loop: gusts are the game's to make"""
    e = env(np.r_[x, np.zeros(int(w * SR / 2))], w)[int(w * SR / 2):][:len(x)]; return x / (e + e.mean() * .3)

_hp = butter(2, 120, 'hp', fs=SR, output='sos'); _hs = butter(1, 1500, 'hp', fs=SR, output='sos')
def loud(x):
    y = sosfilt(_hp, x); y = y + .6 * sosfilt(_hs, y); n = min(len(y), int(.06 * SR)); c = np.cumsum(np.r_[0, y * y]); return np.sqrt(((c[n:] - c[:-n]) / n).max()), np.sqrt((y * y).mean())

def audible(x, f=400):
    """the loudest 60 ms of what a phone's speaker can play"""
    y = sosfilt(butter(4, f, 'hp', fs=SR, output='sos'), x); n = min(len(y), int(.06 * SR)); c = np.cumsum(np.r_[0, y * y]); return np.sqrt(((c[n:] - c[:-n]) / n).max())
def carry(x, want):
    """a step that a phone can play too: more of what lies above 500 Hz until that is `want` of its loudness, and the first
    hard hundredth of a second pressed a little, so every take can be brought to the same level"""
    y = x
    for g in np.arange(0, 14, .5):
        y = near(x, 500, g)
        if audible(y) >= want * loud(y)[0]: break
    y = np.tanh(y / np.abs(y).max() * 1.6); return y

def weight(x, pts, up=24):
    """a shot in the open is over in a hundredth of a second for a microphone, not for an ear: the wood behind it is brought up
    until it dies away along pts (seconds, dB under full), at most `up` dB"""
    k = np.hanning(int(.03 * SR)); k /= k.sum(); sm = lambda v: np.convolve(np.pad(v, len(k) // 2, 'edge'), k, 'valid')[:len(v)]
    e = np.sqrt(np.maximum(sm(x * x), 1e-12)); e /= e.max(); n = np.arange(len(x)) / SR
    g = np.clip(np.interp(n, [p[0] for p in pts], [p[1] for p in pts]) - 20 * np.log10(e + 1e-4), -8, up)
    return x * 10 ** (sm(g * np.clip((n - .006) / .03, 0, 1)) / 20)
def press(x, want, i=0):
    """a hard first knock pressed until what follows it can be as loud as it has to be: `want` of the peak (i: 0 the loudest moment, 1 all of it)"""
    for g in np.arange(1, 6, .25):
        y = np.tanh(x / np.abs(x).max() * g)
        if loud(y)[i] / np.abs(y).max() >= want: break
    return y

# ---- what goes where ----
G = {}                                        # group -> [(bank, samples, voice or None, loop?)]
def put(group, bank, clips, who=None, lp=False):
    for x in clips: G.setdefault(group, []).append((bank, x, who, lp))
E_ = {'step_%s' % s: 'step_earth' for s in 'leaves needles dirt gravel grass mud'.split()}
TWIN = {**E_, 'snap_big': 'snap', 'chop': 'stab', 'club': 'stab', 'swish': 'step_soft', 'scuff': 'step_soft', 'L_canopy': 'L_leaves', 'rock_hit': 'thud', 'step_metal': 'step_wood', 'pickg': 'pick', 'dry': 'click', 'shellin': 'click', 'leg': 'click', 'flint': 'click', 'tap': 'click', 'foil': 'cloth', 'L_camp': 'L_fire', 'L_torch': 'L_fire', 'mimic_m': 'mimic', 'mimic_f': 'mimic', 'L_flow': 'wa_flow', 'L_rapids': 'wa_rapids', 'L_lap': 'wa_lap', 'snarl': 'lunge', 'shot_rev': 'shot', 'shot_sg': 'shot'}
FIX = {'heart_lub': [.1, .04, .9], 'heart_dub': [.09, .035, .8], 'L_crickets': [.3, .11, .9], 'L_katydid': [.1, .055, .9], 'mu_bed': [.2, .1, .9], 'mu_deep': [.12, .1, .9], 'mu_air': [.13, .06, .9], 'mu_note': [.2, .1, .9], 'mu_near': [.2, .12, .9], 'sting_big': [.26, .1, .9], 'gust': [.32, .15, .9], 'shot_far': [.157, .05, .9], 'br_in': [.24, .1, .8], 'br_out': [.24, .1, .8], 'br_hurt': [.2, .08, .8],
       # the Shrike and the helicopter, as loud as the lab made them (audio-lab-node.mjs)
       'L_heli': [.257, .199, .85], 'L_helif': [.193, .121, .85], 'shscreech': [.617, .387, .95], 'shrattle': [.247, .145, .82], 'shhiss': [.251, .123, .6], 'shyelp': [.504, .274, .93], 'shflap': [.297, .165, .92], 'shwaft': [.257, .155, .7],
       'shfold': [.176, .11, .62], 'shstoop': [.26, .108, .74], 'shcrash': [.3, .1, .95], 'shstep': [.13, .06, .7], 'skcall_f': [.36, .2, .9], 'skcall_m': [.36, .2, .9]}

# steps: how much of its loudness a phone's speaker must be able to play (what lies above 400 Hz)
PHONE = {'step_dirt': .62, 'step_grass': .72, 'step_rock': .62, 'step_wood': .55, 'step_plank': .55, 'step_gravel': .7, 'step_mud': .7, 'step_needles': .62, 'step_splash': .7, 'step_wade': .6}
# by whole scenes (scripts/test-audio.mjs, against the game as it was): the storm's wind weighs more on the ear than the old hiss
TRIM = {'L_wind': .55, 'L_canopy': 1.5, 'gust': .8}

def voices():
    V = lambda x: fade(trim(flt(x, 75)), .003, .04)
    Y = 'oga11/male-gruntyelling-sounds/**/%s.wav'; y = lambda *n: [V(rd(Y % k)) for k in n]
    # man 0: rough, close to the edge
    put('men', 'scream_m', y('yell2', 'yell10', '3yell1', '3yell9', '3yell14'), 0)
    put('men', 'shout_m', y('1yell3', '1yell4', '1yell5'), 0)
    put('men', 'hurt_m', y('1yell9', '1yell10', '1yell14', 'yell13', '3yell4'), 0)
    put('men', 'grunt_m', y('3grunt1', '3grunt3', '3grunt4', '3grunt5'), 0)
    # man 1: long cries of pain
    P = sorted((V(q) for q in segs(rd('oga11/grunts-male-death-and-pain/*.wav'), -36, .35, .2)), key=len)
    L = [q for q in P if len(q) > 1.15 * SR]; M = [q for q in P if .55 * SR < len(q) <= 1.15 * SR]; S = [q for q in P if len(q) <= .75 * SR]
    print('pain cries', [round(len(q) / SR, 2) for q in P])
    put('men', 'scream_m', L[-6:-1], 1); put('men', 'hurt_m', (M + L)[:5], 1); put('men', 'grunt_m', [fade(cut(q, 0, .42), .003, .12) for q in P[:4]], 1); put('men', 'shout_m', L[:2], 1)
    # man 2: lower, shorter
    W = 'oga9/voice-clip-pack-male-adventurer-rpg/**/%s.wav'; w = lambda *n: [V(rd(W % k)) for k in n]
    put('men', 'scream_m', w('death1', 'attackbig0', 'attackbig1') + [V(cut(rd(W % 'death0'), 0, 2.2))], 2); put('men', 'hurt_m', w('hurt0', 'hurt1', 'hurt2', 'hurt4', 'hurt6'), 2)
    put('men', 'grunt_m', w('hurt3', 'hurt7', 'hurt8', 'attack1', 'attack4'), 2); put('men', 'shout_m', w('attackbig5', 'attackbig2'), 2)
    # man 3: a scream from the chest
    D = 'oga10/hurt-death-sound-effect-for-character/**/%d.mp3'; d = lambda *n: [V(rd(D % k)) for k in n]
    put('men', 'scream_m', d(1, 9, 2, 10), 3); put('men', 'hurt_m', d(4, 11, 12, 17, 5), 3)
    put('men', 'grunt_m', [fade(cut(q, 0, .36), .003, .12) for q in d(12, 4, 16)], 3); put('men', 'shout_m', [V(pitch(rd(Y % k), -2.5)) for k in ('1yell3', '1yell5')], 3)
    # woman 0
    N = 'oga8/%s/*.ogg'; f0 = V(rd(N % 'female-scream-1')); gr = segs(rd(N % 'female-hurt-grunts-groans'), -34, .25)
    print('groans', [round(len(q) / SR, 2) for q in gr])
    # (six women, each from a recording of her own; a second take of the same scream is the same woman a little higher or
    # lower, longer or shorter)
    put('women', 'scream_f', [f0, V(pitch(f0, -.9, .78))], 0); put('women', 'hurt_f', [V(q) for q in gr[:6]], 0)
    put('women', 'grunt_f', [fade(cut(V(q), 0, .4), .003, .14) for q in gr[-4:]], 0)
    he = [V(q) for q in segs(rd(N % 'please-help-somebody'), -30, .16, .2)]; print('please', [round(len(q) / SR, 2) for q in he])
    put('women', 'shout_f', he[1:3] + he[4:5] + he[6:8], 0)
    sc = V(rd('Free-SFX/Owlish/**/SCREAM.opus')); put('women', 'scream_f', [sc, V(pitch(sc, -1.2, 1.18))], 1)
    for who, (n, st, te) in enumerate((('shriek_1', -.8, .82), ('shriek_3', .8, 1.2), ('shriek_4', -1, .85)), 2):
        q = V(flt(rd('viy/%s.ogg' % n), 160, 11000)); put('women', 'scream_f', [q, V(pitch(q, st, te))], who)
    q = rd('sued-rs/assets/scream.ogg'); put('women', 'scream_f', [V(fade(cut(q, 0, 1.5), .003, .35)), V(fade(cut(q, 1.35, 3.1), .03, .2))], 5)
    T = 'oga10/female-rpg-voice-starter-pack/**/Type %d/%s.wav'; r = lambda t, *k: [V(rd(T % (t, q))) for q in k]
    put('women', 'hurt_f', r(1, 'damaged1', 'damaged3', 'attack1', 'attack3'), 1); put('women', 'grunt_f', r(1, 'jump1', 'jump2', 'attack2'), 1)
    put('women', 'hurt_f', r(2, 'damaged2', 'damaged3', 'attack1', 'attack2'), 2); put('women', 'grunt_f', r(2, 'jump1', 'jump2', 'attack3'), 2)
    put('women', 'hurt_f', r(3, 'damaged1', 'damaged2', 'attack2', 'jump3'), 3); put('women', 'grunt_f', r(3, 'jump1', 'jump2', 'attack1'), 3)
    put('women', 'shout_f', [V(pitch(q, 1.5)) for q in segs(rd(N % 'female-distressed-no-no-no'), -30, .25)[2:5]], 1)
    put('women', 'shout_f', [V(pitch(q, -2)) for q in segs(rd(N % 'answer-me-0'), -30, .3, .3)[:2] + segs(rd(N % 'come-on-lets-run'), -30, .3, .3)[:1]], 2)
    # breath: the strong ones are breathed out, what lies between is breathed in
    H = 'Free-SFX/Owlish/**/Human/%s.opus'
    for sx, name in (('f', 'breath-female'), ('m', 'breath-male')):
        x = flt(denoise(rd(H % name), 14, -42), 160); e = 20 * np.log10(env(flt(x, 500, 7000), .05) + 1e-9); on = (e > e.max() - 13).astype(int); idx = np.flatnonzero(np.diff(np.r_[0, on, 0]))
        S = [(a, b) for a, b in zip(idx[::2], idx[1::2]) if b - a > .12 * SR]; out = [x[max(0, a - int(.05 * SR)):b + int(.09 * SR)] for a, b in S]; inn = [x[b + int(.05 * SR):c - int(.02 * SR)] for (a, b), (c, d) in zip(S, S[1:]) if .15 * SR < c - b < .75 * SR]
        print(name, len(out), len(inn), round(len(x) / SR, 1)); B = lambda q, hi=7000: fade(flt(q, None, hi), .05, .09); g = 'men' if sx == 'm' else 'women'
        put(g, 'br_out_h_' + sx, [B(q) for q in out[1:6]]); put(g, 'br_in_h_' + sx, [B(q) for q in inn[1:5]])
        put(g, 'br_out_c_' + sx, [B(q, 4500) for q in out[-5:-2]]); put(g, 'br_in_c_' + sx, [B(q, 4500) for q in inn[-4:-1]])
        # panting: breaths that follow each other without a rest, two and a half seconds at most
        W = []; k = 0
        while k < len(S):
            j = k
            while j + 1 < len(S) and S[j + 1][0] - S[j][1] < .8 * SR and S[j + 1][1] - S[k][0] < 2.5 * SR: j += 1
            if j > k: W.append((S[k][0], S[j][1]))
            k = j + 1
        W = sorted(W, key=lambda w: w[0] - w[1])[:3]; print('panting', [round(float(b - a) / SR, 2) for a, b in W])
        put(g, 'pant_' + sx, [fade(x[max(0, a - int(.06 * SR)):b + int(.12 * SR)], .05, .12) for a, b in W])
    sb = flt(denoise(rd(H % 'scared-breathing'), 10, -45), 140); ga = segs(flt(denoise(rd(H % 'gasp1'), 12, -40), 200), -26, .2, .15); oh = flt(rd('oga4/oh-you-scared-me/*.ogg'), 120); fb = flt(rd(H % 'freakedbreath'), 160)
    print('gasps', [round(len(q) / SR, 2) for q in ga])
    ga = [ga[0], fb] + segs(cut(oh, 0, .9), -30)[:1]
    for sx, k in (('f', 1.0), ('m', .8)):
        g = 'men' if sx == 'm' else 'women'; R = lambda q: rate(q, k) if k != 1 else q
        put(g, 'sob_' + sx, [fade(R(cut(sb, .6, 3.1)), .03, .2), fade(R(cut(sb, 4.4, 7.0)), .05, .25), fade(R(cut(sb, 9.7, 12.4)), .03, .2)])
        put(g, 'gasp_' + sx, [fade(trim(R(q)), .01, .06) for q in ga])
        put(g, 'br_in_f_' + sx, [fade(R(cut(sb, a, b)), .04, .06) for a, b in ((2.0, 2.45), (2.8, 3.3), (4.1, 4.5))]); put(g, 'br_out_f_' + sx, [fade(R(cut(sb, a, b)), .04, .08) for a, b in ((2.4, 2.8), (3.7, 4.1), (5.85, 6.25))])
    put('women', 'br_hurt_f', [fade(flt(cut(V(q), 0, .8), None, 3500), .03, .2) for q in gr[1:3]]); put('men', 'br_hurt_m', [fade(flt(cut(q, 0, .8), None, 3000), .03, .25) for q in M[:2]])
    # what it does with the voices of the dead: the right words, the wrong throat
    def wrong(q): lo = rate(q, .5); q = rate(q, .84); return V(flt(mix((q, 0, 1), (flt(lo[:len(q)], None, 900), .02, .5), (rate(q, .985), .014, .45)), 90, 4200))
    hh = segs(rd(N % 'h-hello'), -30, .1, .15); dy = segs(rd(N % 'did-you-hear-that'), -30, .3, .2)
    put('women', 'mimic_f', [wrong(q) for q in hh[-1:] + dy[-1:] + he[1:2] + he[4:5]])
    put('men', 'mimic_m', [wrong(rd('oga11/oh-my-help-me*/**/%s.wav' % n)) for n in ('helpme_1', 'ohmy')] + [wrong(rd(Y % '1yell3'))])

def beast():
    V = lambda x, o=.12: fade(trim(flt(x, 38), -30, -36), .006, o)
    sn = {n: segs(rd('oga10/monster-snarls/%s.ogg' % n), -28, .3, .3) for n in ('monster-snarl-5', 'monster-snarl-attack', 'monster-snarls_0', 'monsters-snarls-3_0')}
    tr = segs(rd('oga10/big-scary-troll-sounds/troll-roars_0.ogg'), -28, .25, .4); idle = segs(rd('oga10/big-scary-troll-sounds/troll-idle-noises_0.ogg'), -28, .15, .6)
    rex = segs(rd('oga9/t-rex-calls/*.mp3'), -30, .3, .8); deep = rd('oga9/cc0-deep-monster-roar/*.wav')
    for n, q in list(sn.items()) + [('troll', tr), ('idle', idle), ('rex', rex)]: print(n, [round(len(s) / SR, 1) for s in q])
    a, s5, s0, s3 = sn['monster-snarl-attack'], sn['monster-snarl-5'], sn['monster-snarls_0'], sn['monsters-snarls-3_0']
    # the big one: a chest far under it, a throat on top that tears
    put('beast', 'roar', [V(near(mix((cut(deep, 0, 3.4), 0, .8), (rate(a[1], .55), .02, .8), (rate(tr[0], .62), .05, .7)), 450, 2.2), .7),
                          V(near(mix((rate(rex[2], .9)[:int(3.2 * SR)], 0, .7), (rate(s5[1], .5), .1, .8), (rate(tr[2], .66), .04, .8)), 450, 2.2), .6),
                          V(near(mix((rate(deep, .86)[:int(3.4 * SR)], 0, .8), (rate(s5[2], .52), .03, .9), (rate(tr[4], .6), .2, .6)), 450, 2.2), .7)])
    put('beast', 'growl', [V(near(flt(cut(rate(q, .56), 0, 2.6), None, 5200), 300, 1.6), .5) for q in s0[:3]])
    put('beast', 'snarl', [V(cut(rate(q, .72), 0, 1.6), .25) for q in s5[2:5]])
    put('beast', 'lunge', [V(cut(rate(q, .7), 0, .8), .2) for q in (a[2], a[5], a[6])])
    put('beast', 'mhurt', [V(near(mix((rate(t, .8), 0, 1), (rate(q, .78), .02, .7)), 400, 1.2), .3) for t, q in ((tr[1], a[0]), (tr[3], a[7]), (tr[5], s5[4]))])
    put('beast', 'mbreath', [V(near(flt(cut(rate(q, .8), .1, 2.7), 60, 3200), 300, 2.5), .5) for q in idle[:4]])
    sf = rd('Free-SFX/Owlish/**/Human/sniff.opus'); u = V(rate(sf, .62)); put('beast', 'sniff', [V(mix((u, 0, 1), (rate(u, 1.08), .42, .8), (u, .8, .7))), V(mix((u, 0, .8), (rate(u, .94), .5, 1)))])
    tv = rd('oga10/tiny-vicious-creature/*.ogg'); put('beast', 'clicks', [V(flt(rate(cut(tv, p, p + .75), .5), 70, 3800), .3) for p in (.1, .65, 1.15)])

def steps():
    ru = [peakwin(flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 250, 6500, 1), .04, .30) for i in (4, 6, 13, 14, 15, 16, 17, 18, 19, 1)]
    lv = [rd('oga11/different-steps*/**/leaves0%d.ogg' % i) for i in (1, 2)]; F = 'Free-SFX/Owlish/**/Footsteps/%s.opus'
    heel = [trim(rd(F % ('hard-footstep%d' % i))) for i in (1, 2, 3, 4)]; run1 = segs(flt(rd(F % 'running-shoes-1'), 50), -20, .1, .03); run2 = segs(flt(rd(F % 'running-shoes-2'), 50), -20, .1, .03)
    wood = tops(flt(denoise(rd('oga10/steps-in-wood-floor/*.wav'), 15, -40), 90), 6, .05, .3); print('runs', len(run1), len(run2), 'wood', len(wood))
    soft = [flt(h, 45, 420) for h in heel]; J = lambda x, o=.09: fade(trim(x, -30, -34, .003), .002, o)
    rnd = lambda x: rate(x, float(rng.uniform(.92, 1.08)))
    put('steps', 'step_leaves', [J(mix((rnd(soft[i % 4]), 0, .55), (rnd(ru[i]), .0, .8), (rnd(lv[i % 2]), .008, .6))) for i in range(8)])
    put('steps', 'step_needles', [J(flt(mix((rnd(soft[i % 4]), 0, .7), (rnd(flt(ru[(i + 3) % 10], None, 3200)), .005, .5), (rnd(run1[2 + i * 2]), 0, .25)), None, 5500)) for i in range(6)])
    put('steps', 'step_dirt', [J(flt(mix((rnd(soft[(i + 1) % 4]), 0, .5), (rnd(run1[3 + i * 2]), 0, .8)), None, 5000)) for i in range(6)])
    sand = segs(flt(rd('oga9/water-splash-and-sand-footsteps/sand*.mp3'), 60), -14, .1, .1); print('sand', len(sand)); fz = [rd('oga11/fantozzis*/**/ogg/*Sand*.ogg', i) for i in range(6)]
    put('steps', 'step_gravel', [J(flt(mix((rnd(soft[i % 4]), 0, .5), (rnd(fz[i]), 0, .8), (rnd(peakwin(sand[1 + i], .05, .28)), 0, .4)), None, 8500)) for i in range(6)])
    gs = segs(flt(rd(F % 'grass_footsteps'), 60), -18, .12, .05) + [rd(F % ('grassy-footstep%d' % i)) for i in (2, 3, 4) if glob.glob(os.path.join(SRC, F % ('grassy-footstep%d' % i)), recursive=True)]; print('grass', len(gs))
    put('steps', 'step_grass', [J(flt(mix((rnd(soft[i % 4]), 0, .4), (peakwin(q, .06, .26), 0, .7), (rnd(flt(ru[(i + 2) % 10], 900, 6000)), .004, .4)), None, 7000)) for i, q in enumerate(gs[:7])])
    put('steps', 'step_mud', [J(flt(mix((rnd(soft[i % 4]), 0, .5), (rd('oga10/25-cc0-mud-sfx/**/mud_%02d.ogg' % n), 0, .8)), None, 6000), .12) for i, n in enumerate((9, 12, 14, 16, 18, 20))])
    put('steps', 'step_rock', [J(mix((rnd(run2[2 + i * 2]), 0, .8), (rnd(heel[i % 4]), 0, .5))) for i in range(6)])
    put('steps', 'step_wood', [J(near(mix((rnd(q), 0, .8), (rnd(heel[i % 4]), 0, .35), (rnd(flt(heel[(i + 2) % 4], 500, 5000)), 0, .3)), 300, 5), .12) for i, q in enumerate(wood[:6])])
    put('steps', 'step_plank', [J(near(mix((rate(q, .8), 0, .9), (rate(heel[(i + 1) % 4], .85), .0, .4), (rnd(flt(heel[(i + 3) % 4], 450, 4000)), 0, .3), (rate(wood[(i + 2) % len(wood)], .95), .09, .3)), 300, 6), .14) for i, q in enumerate(wood[:5])])
    put('steps', 'swish', [J(flt(peakwin(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), .09, .25), 400, 4200), .14) for i in (15, 16, 17, 18)])
    put('steps', 'scuff', [J(flt(ru[i], 300, 3800), .1) for i in (2, 3, 6, 8)])
    # its feet: a weight that lands, and the litter it lands in
    H = 'oga12/37-hitspunches/**/hit%02d.mp3.flac'; low = [trim(flt(rd(H % i), 30, 900), -30, -30) for i in (2, 8, 19, 33, 36)]
    put('steps', 'mstep_r', [fade(trim(mix((rate(low[i], .72), 0, 1), (rate(ru[i], .7), .0, .55), (rate(lv[i % 2], .7), .02, .35)), -30, -34), .002, .15) for i in range(5)])
    put('steps', 'mstep_w', [fade(trim(mix((rate(low[i], .66), 0, .7), (rate(flt(ru[i + 4], None, 3500), .62), .0, .7)), -30, -34), .004, .15) for i in range(4)])

def things():
    K = 'oga12/35-wooden-crackshitsdestructions/**/%s.mp3.flac'; H = 'oga12/37-hitspunches/**/hit%02d.mp3.flac'; T = lambda x, o=.08: fade(trim(x, -30, -36, .002), .001, o)
    ck = lambda n: rd(K % n); hit = lambda n: rd(H % n); ru = lambda i: flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 200, 6500, 1)
    put('things', 'snap', [T(cut(trim(ck(n)), 0, .5), .15) for n in ('crack07', 'crack09', 'crack10', 'crack05')]); put('things', 'snap_big', [T(cut(trim(ck(n)), 0, 1.3), .3) for n in ('crack01', 'crack03', 'crack08')])
    put('things', 'crackb', [T(cut(trim(ck(n)), 0, .7), .2) for n in ('crack04', 'crack08', 'crack06')]); put('things', 'spfall', [T(cut(trim(rd(K % n)), 0, 2.6), .6) for n in ('impactwood05', 'impactwood20')])
    put('things', 'branchfall', [T(flt(mix((cut(trim(ck('crack02')), 0, 1.2), 0, .5), (cut(trim(rd(K % n)), 0, 1.0), .5, .8), (ru(13), .55, .4)), None, 7000), .3) for n in ('impactwood07', 'impactwood13')])
    put('things', 'crunch', [T(flt(rd('oga8/fleshy-bone*/**/*.wav', i), None, 5000)) for i in (0, 3, 5, 7)]); rm = rd('oga8/ripping-into-meat/*.mp3'); rp = tops(rm, 4, .15, .75)
    put('things', 'rip', [T(mix((cut(q, 0, .9), 0, .8), (cut(trim(rd('oga8/fleshy-bone*/**/*.wav', 2 + i)), 0, .5), .05, .5)), .15) for i, q in enumerate(rp)])
    sp = lambda n: rd('oga12/8-wet*/**/impactsplat%02d.mp3.flac' % n)
    put('things', 'stab', [T(mix((cut(trim(hit(h)), 0, .3), 0, .8), (cut(trim(sp(n)), 0, .5), .004, .55))) for h, n in ((17, 3), (33, 4), (36, 7))])
    put('things', 'thud', [T(flt(cut(trim(hit(n)), 0, .5), 40, 5000)) for n in (17, 19, 33, 35)]); put('things', 'club', [T(cut(trim(hit(n)), 0, .5)) for n in (3, 12, 22)])
    put('things', 'chop', [T(mix((cut(trim(ck('crack10')), 0, .25), 0, .7), (cut(trim(hit(n)), 0, .4), .002, .8), (cut(trim(sp(3)), 0, .4), .01, .35))) for n in (6, 11, 14)])
    put('things', 'fall', [T(mix((cut(trim(hit(n)), 0, .5), .05, .8), (peakwin(ru(r), .12, .6), 0, .6), (flt(cut(trim(hit(35)), 0, .4), None, 700), .24, .4)), .2) for n, r in ((8, 13), (2, 14), (19, 4))])
    put('things', 'land', [T(mix((rate(flt(cut(trim(hit(n)), 0, .8), 25, 1500), .6), 0, 1), (rate(peakwin(ru(r), .05, .6), .75), 0, .5), (cut(trim(ck('crack07')), 0, .3), .03, .2)), .3) for n, r in ((2, 14), (8, 13), (36, 4))])
    put('things', 'leap', [T(flt(peakwin(ru(r), .15, .5), 150, 3400), .2) for r in (13, 14, 16)])
    cr = flt(denoise(rd('oga9/tree-creaking/*.flac'), 10, -45), 90, 5000); put('things', 'treecreak', [fade(cut(cr, a, b), .15, .5) for a, b in ((.1, 2.2), (2.2, 4.0), (4.1, 6.4))]); put('things', 'creak', [fade(cut(rate(cr, 1.35), a, a + .8), .03, .2) for a in (.2, .85, 2.1)])
    # guns, recorded in the open among trees: the crack and what the woods send back
    def shot(n, i, d):
        x = rd('oga11/the-free-firearm-sound-library/**/%s.wav' % n); e = env(x, .005); on = np.flatnonzero(e > e.max() * .3); st = [on[0]]
        for o in on:
            if o - st[-1] > SR: st.append(o)
        a = max(0, st[i] - int(.008 * SR)); return x[a:a + int(d * SR)].copy()
    S = lambda x, o=.8: fade(x, .0005, o)
    # pressed, as every gun in a film is: the crack alone is over in a hundredth of a second, the weight is in what follows
    P = lambda x: np.tanh(x / np.abs(x).max() * 3.2)
    put('things', 'shot_rev', [S(flt(P(weight(shot(n, i, 2.0), ((0, 0), (.06, -4), (.2, -9), (.4, -17), (.8, -26), (1.6, -40)))), 30, 8000)) for n, i in (('B_16P', 0), ('B_24P', 1))])
    put('things', 'shot_sg', [S(flt(P(weight(shot(n, i, 2.4), ((0, 0), (.06, -3), (.2, -7), (.4, -14), (.8, -23), (1.6, -36)))), 28, 7500)) for n, i in (('N_26P', 1), ('K_22P', 1))])
    put('things', 'shot_far', [S(flt(shot(n, i, 3.0), 50, 1100), 1.2) for n, i in (('K_17P', 1), ('I_17P', 0))])
    put('things', 'caw', [fade(trim(flt(rd(p), 300)), .005, .05) for p in ('oga10/crow-caw/*.wav', 'oga1/crow/*.ogg', 'animals/animals/crow/*.flac') if glob.glob(os.path.join(SRC, p))]); put('things', 'frog', [fade(trim(flt(rd('oga1/frog-croaks/%s.mp3' % n), 120)), .005, .05) for n in ('croak_01_0', 'croak_03', 'croak_04')])

def gun(n, i, d):
    """the i-th shot of a recording from the firearm library, d seconds from the crack"""
    x = rd('oga11/the-free-firearm-sound-library/**/%s.wav' % n); e = env(x, .005); on = np.flatnonzero(e > e.max() * .3); st = [on[0]]
    for o in on:
        if o - st[-1] > SR * .7: st.append(o)
    a = max(0, st[i % len(st)] - int(.004 * SR)); return x[a:a + int(d * SR)].copy()
def gear():
    """what hands do: guns and shells, straps, paper, a kit for a fire, a stand with a hot sheet over it, a button"""
    K = 'opengameart-kenney-sound-effect/50-rpg-sound-effects/RPGsounds_Kenney/OGG/%s.ogg'; I = 'lav/kenney_impactsounds/Audio/%s_00%d.ogg'; C = 'Free-SFX/Owlish/**/Cloth*/*__blanket-movement-%d.opus'
    k = lambda n, lo=None, hi=7000: flt(rd(K % n), lo, hi); im = lambda n, i, hi=7000: flt(rd(I % (n, i)), None, hi); T = lambda x, o=.05, pre=.002: fade(trim(x, -30, -36, pre), .0015, o); rr = lambda x, a=.94, b=1.06: rate(x, float(rng.uniform(a, b)))
    bl = {n: flt(rd(C % n), 90, 7000) for n in (1, 2, 3, 4, 5, 6)}
    # cloth: thick stuff drawn over itself
    cl = [tops(bl[n], 1, .28, .5)[0] for n in (2, 4, 5, 6)] + tops(bl[1], 2, .3, .5)
    put('gear', 'cloth', [fade(trim(near(mix((rr(q), 0, .8), (peakwin(k('cloth%d' % (1 + i % 4), 120), .1, .4), .06, .45)), 700, 1.4), -30, -34), .02, .12) for i, q in enumerate(cl)])
    put('gear', 'pick', [T(mix((rr(k(a, 90)), 0, .7), (peakwin(bl[b], .05, .22), .02, .45)), .06) for a, b in (('handleSmallLeather', 2), ('cloth2', 4), ('dropLeather', 6), ('handleSmallLeather2', 5))])
    # a gun taken up: leather, the weight of it, something in it that is a little loose
    put('gear', 'pickg', [T(mix((rr(k(a, 90)), 0, .7), (rate(im('impactMetal_light', i, 3200), .62), .07, .4), (k('metalClick', None, 4500)[int(.1 * SR):int(.22 * SR)], .16, .16)), .07) for i, a in enumerate(('handleSmallLeather', 'dropLeather', 'cloth2'))])
    mc = [T(q) for q in segs(k('metalClick', 200, 6500), -28, .03, .012)]; print('clicks', [round(len(q) / SR, 3) for q in mc]); la = T(k('metalLatch', 200, 6000))
    put('gear', 'click', [T(mix((rate(mc[0], r), 0, .8), (rate(mc[-1], r * .85), g, .5)), .02) for r, g in ((.95, .018), (1.05, .015), (1, .02))])
    put('gear', 'dry', [T(mix((rate(la, .62 * r), 0, .8), (rate(im('impactMetal_light', i, 5000), .9 * r), .003, .5)), .04) for i, r in enumerate((1, 1.07))])
    put('gear', 'shellin', [T(mix((rr(peakwin(k('drawKnife3', 200, 4200), .04, .08)), 0, .3), (rate(im('impactMetal_light', i, 4200), .7), .085, .7), (rate(la, .8), .15, .5)), .05) for i in (1, 2, 3)])
    put('gear', 'leg', [T(mix((rate(mc[i % len(mc)], .8), 0, .4), (rate(im('impactMetal_light', i, 5200), .8), .07, .8), (rate(la, .75), .078, .35)), .07) for i in (0, 2, 4)])
    put('gear', 'clang', [T(mix((im('impactMetal_medium', i, 6000), 0, .8), (im('impactPlate_medium', (i + 1) % 5, 5500), .002, .6), (rate(k('metalPot%d' % (1 + i % 3), 300, 4500), .8)[int(.05 * SR):], .004, .2)), .25) for i in (0, 1, 3, 4)])
    put('gear', 'knock', [T(near(mix((im('impactPlank_medium', i), 0, .8), (im('impactWood_medium', (i + 2) % 5), .001, .6), (rate(im('impactWood_light', i), .9), .002, .5)), 600, 3), .1) for i in (0, 1, 2, 3)])
    pa = flt(rd('oga12/scorchers-foley-sounds/paper_rustling.wav'), 350, 6500); pf = lambda n: flt(rd(K % ('bookFlip%d' % n)), 250, 6500)
    put('gear', 'paper', [T(mix((q, 0, .7), (pf(1 + i % 2), .04, .6)), .1, .006) for i, q in enumerate((cut(pa, .12, .72), cut(pa, .9, 1.5), cut(pa, 1.6, 2.2)))])
    fo = near(flt(pa, 700, 7000), 2200, 1); put('gear', 'foil', [T(mix((rate(cut(fo, a, a + .7), r), 0, .8), (peakwin(bl[b], .1, .5), 0, .4)), .12, .006) for a, r, b in ((.3, 1.15, 4), (1.0, 1.22, 2), (1.5, 1.1, 6))])
    kn = [flt(rd(K % ('drawKnife%d' % n)), 600, 7000) for n in (1, 2)]; crk = flt(rd('oga9/fireplace-sound-loop/fire.wav'), 900, 6500)
    put('gear', 'flint', [T(mix((rate(peakwin(q, .05, .1), r), 0, .8), (peakwin(cut(crk, 4 + 3 * i, 7 + 3 * i), .01, .16), .07, .4)), .06) for i, (q, r) in enumerate(((kn[0], 1), (kn[1], 1.1), (kn[0], .92)))])
    put('gear', 'gogdn', [T(mix((rate(mc[0], .8), 0, .35), (rate(la, .7), .06, .8), (rr(peakwin(k('handleSmallLeather', 100), .02, .1)), .055, .3)), .03) for _ in range(2)]); put('gear', 'gogup', [T(mix((rate(mc[-1], 1), 0, .4), (rate(la, .9), .058, .7)), .03) for _ in range(2)])
    # a button: a fingertip on wood
    put('gear', 'tap', [T(flt(rate(im('impactWood_light', i, 3600), 1.35), 180), .03) for i in (0, 2, 4)])
    # a fire that catches, an arm that is swung, somebody caught in its arms
    fl = flt(rd('oga10/catching-fire/*.ogg'), 45, 3000); fi = flt(rd('oga9/fireplace-sound-loop/fire.wav'), 120, 6500)
    put('gear', 'ignite', [fade(mix((near(rate(fl, r), 300, 2), .02, .8), (cut(fi, a, a + 1.25) * np.linspace(.3, 1, int(1.25 * SR)), .02, .5)), .01, .4) for r, a in ((.8, 9), (.92, 12.2))])
    H = 'oga12/37-hitspunches/**/hit%02d.mp3.flac'; J = lambda r: flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % r), 250, 6000, 1)
    put('gear', 'latch', [T(mix((cut(trim(rd(H % h)), 0, .5), 0, .8), (cut(trim(rd(H % g)), 0, .4), .11, .5), (tops(bl[b], 1, .1, .7)[0], .02, .7), (peakwin(J(r), .05, .7), .1, .35)), .25) for h, g, b, r in ((8, 17, 4, 13), (2, 33, 5, 14), (36, 19, 6, 16))])
    hb = flt(rd('oga12/heartbeat-single-sound/*.flac'), 28, 700); hs_ = segs(hb, -22, .05, .03); print('heart', [round(len(q) / SR, 2) for q in hs_])
    i = int(np.argmax(env(hb, .02))); put('gear', 'heart_lub', [fade(near(rate(cut(hb, i / SR - .05, i / SR + .16), r), 90, 1.5), .006, .06) for r in (1, 1.05)]); j = i + int(.2 * SR) + int(np.argmax(env(hb[i + int(.2 * SR):i + int(.7 * SR)], .02))); put('gear', 'heart_dub', [fade(near(rate(cut(hb, j / SR - .04, j / SR + .13), r), 100, 1.5), .006, .06) for r in (1.08, 1.14)])
    # teeth and breath in the cold: a frightened breath that shakes
    sb = flt(denoise(rd('Free-SFX/Owlish/**/Human/scared-breathing.opus'), 10, -45), 260, 5200); tk = T(flt(rate(im('impactWood_light', 1, 5000), 1.9), 900), .01)
    def cold(a, d, f): x = cut(sb, a, a + d); t = np.arange(len(x)) / SR; x = x * (.42 + .58 * np.sin(np.pi * f * t + .4 * np.sin(5 * t)) ** 2); return fade(mix((x, 0, .8), *[(tk, d * .35 + q * .058 * (1 + .1 * rng.uniform(-1, 1)), .1 + .06 * rng.random()) for q in range(5)]), .03, .15)
    put('gear', 'shiv', [cold(2.0, .95, 7.5), cold(4.1, .85, 8.2), cold(5.8, 1.0, 7)])
    # the belt gun: one round of a real one; the trees after the last
    P = lambda x: np.tanh(x / np.abs(x).max() * 2.6)
    put('gear', 'mg', [fade(flt(P(weight(rate(gun(n, i, .5), r), ((0, 0), (.05, -4), (.12, -12), (.25, -24), (.5, -40)))), 34, 7000), .0005, .2) for n, i, r in (('C_29P', 0, .97), ('C_29P', 1, 1), ('C_28P', 0, .95), ('C_28P', 1, 1.02), ('C_27P', 1, .98))])
    put('gear', 'mgend', [fade(flt(near(gun(n, i, 2.1)[int(.09 * SR):], 700, 1.5), 60, 3600), .02, 1.1) for n, i in (('C_29P', 1), ('C_28P', 1))])
    # the flare gun: a hollow thump, the pop of the star far up
    put('gear', 'fthump', [fade(near(flt(P(weight(rate(gun(n, i, 1.6), .72), ((0, 0), (.06, -4), (.2, -12), (.4, -22), (.8, -34), (1.6, -48)))), 40, 1500), 350, 1.2), .0008, .7) for n, i in (('N_26P', 1), ('K_22P', 1))])
    put('gear', 'fpop', [fade(mix((flt(rate(gun('B_16P', 0, 1.0), .85), 90, 2400), 0, .8), (cut(crk, a, a + .9), .05, .25)), .001, .5) for a in (5, 11)])
    bd = flt(rd('oga10/ambient-bird-sounds/*.ogg'), 1200, 8000); q = sorted((x for x in segs(bd, -26, .28, .2) if len(x) < 1.7 * SR), key=lambda x: -np.abs(x).max()); print('birds', [round(len(x) / SR, 2) for x in q[:8]]); put('gear', 'bird', [fade(trim(x, -30, -34), .008, .08) for x in q[:5]])
    # an old bridge: boards that give, beams that groan; ice that cracks underfoot
    cr = flt(denoise(rd('oga9/tree-creaking/*.flac'), 10, -45), 90, 5000)
    put('gear', 'creakb', [T(mix((rate(fade(cut(cr, a, a + .55), .02, .15), 1.7), 0, .7), (rate(im('impactPlank_medium', i, 1800), .8), .05, .25)), .1) for i, a in enumerate((.3, 1.1, 2.5))]); put('gear', 'groanw', [T(flt(rate(fade(cut(cr, a, a + .9), .05, .25), .42), None, 1100), .3) for a in (.4, 4.3)])
    put('gear', 'icec', [T(mix((flt(rate(im('impactGlass_medium', i, 6000), .7), 350), 0, .8), (flt(rate(im('impactPlank_medium', i, 5000), 1.5), 250), .001, .5), (flt(rate(im('impactGlass_light', (i + 2) % 5, 6000), .8), 400), .07, .4)), .1) for i in (0, 1, 3)])
    put('gear', 'rock_hit', [T(near(mix((im('impactMining', i, 5000), 0, .8), (im('impactSoft_medium', i, 1500), 0, .4)), 450, 5), .06) for i in (0, 2, 3)])
    put('gear', 'step_metal', [T(mix((flt(im('impactMetal_heavy', i, 3500), 250), 0, .8), (flt(im('footstep_concrete', i, 4500), 150), 0, .7)), .08) for i in (0, 1, 2, 4)])
    # a deer's hoof in the ground, an arm that swings past, something small in the water, a fire put out
    put('gear', 'hoof', [T(near(mix((rate(im('impactSoft_medium', i, 1200), .95), 0, .9), (rate(im('footstep_grass', i, 5000), 1.1), 0, .6)), 250, 5), .05) for i in (0, 2, 4)])
    put('gear', 'whoosh', [fade(near(cut(rr(bl[b], .8, .9), a, a + .34) * np.sin(np.pi * np.linspace(0, 1, int(.34 * SR))) ** 2, 900, .8), .02, .08) for b, a in ((2, .1), (4, .15), (5, .1))])
    sp = flt(rd('oga11/skippy-fish-water-sound-collection/waterReentry.ogg'), 120, 5000); put('gear', 'plop', [T(rate(peakwin(sp, .01, .3), r), .1) for r in (1.25, 1.5)])
    put('gear', 'snuff', [fade(near(cut(crk, a, a + .75), 1700, .7) * np.exp(-np.linspace(0, 4, int(.75 * SR))), .006, .2) for a in (3, 9)])

def winter():
    F = 'oga12/42-snow-and-gravel-footsteps/**/Corsica_S-Walking_on_snow_covered_gravel_%s.flac'; S_ = 'oga12/41-snow-shoe-steps/**/Corsica_S-Snow_Shoes-%02d.flac'; J = lambda x, o=.1: fade(trim(x, -28, -32, .004), .003, o); rr = lambda x: rate(x, float(rng.uniform(.94, 1.06)))
    cr = [flt(rd('oga11/walking-on-snow-sound/**/%s.ogg' % n), 500, 5600, 1) for n in ('SnowWalk', 'SnowWalk2')]
    put('winter', 'step_snow', [J(flt(mix((rr(flt(rd(S_ % a), 70)), 0, .7), (rr(flt(rd(F % b), 120)), .01, .5), (rr(cr[i % 2]), .0, .35)), None, 6500), .14) for i, (a, b) in enumerate(((6, '05'), (8, '08'), (20, '10'), (28, '07'), (38, '14'), (40, '09'), (34, '06')))])
    put('winter', 'step_ice', [J(mix((rr(flt(rd(F % ('and_ice_%02d' % n)), 90, 7000)), 0, .9), (rr(flt(trim(rd('Free-SFX/Owlish/**/Footsteps/hard-footstep%d.opus' % (1 + i % 4))), 60, 4000)), 0, .3)), .08) for i, n in enumerate((4, 5, 17, 20, 21))])
    W = flt(rd('oga8/storm-arwen-2022/*.flac', ch=0), 700, 5200, 1)
    def slump(a, n): h = cut(W, a, a + .75); u = np.linspace(0, 1, len(h)); return J(mix((h * u ** 1.5 * (1 - u ** 8), 0, .5), (rate(flt(rd(S_ % n), 60, 2600), .6), .5, .9), (rate(flt(rd(S_ % (n + 1)), 60, 2000), .7), .62, .4)), .25)
    put('winter', 'snslump', [slump(92, 20), slump(97, 32), slump(121, 17)])

def water():
    # a creek: single drops and gurgles close by over the wash of a river further off; falls; ripples at a bank
    riv = rd('oga8/park-ambiences/park_ambience_river.wav', extra='atrim=0:60'); tr = flt(rd('Free-SFX/**/*water-trickling.opus'), 180, 9000)
    put('water', 'wa_flow', [loop(level(mix((cut(tr, a, a + 10), 0, .8), (flt(cut(riv, b, b + 10), 220, 3200), 0, .3)), 1.2)) for a, b in ((6, 3), (34, 21))], lp=True)
    rp = flt(rd('audio-ecosystem-sounds-1/audio/compat/rain-rapids-nz.mp3'), 55, 6500, 1)
    put('water', 'wa_rapids', [loop(level(mix((cut(rp, a, a + 10), 0, .8), (flt(cut(riv, a + 9, a + 19), 70, 2400), 0, .5)), 2)) for a in (4, 21)], lp=True)
    vs = flt(rd('oga10/sea-and-river-wave-sounds/*.mp3'), 110, 5200); e = [np.abs(vs[i * SR:(i + 11) * SR]).max() for i in range(0, len(vs) // SR - 11)]; i = int(np.argmin(e)); print('ripples from', i)
    # (small waves that come in one by one)
    q = flt(cut(vs, i, i + 11), None, 2600); e = np.full(len(q), .12); t = 0
    while t < len(q): n = int(rng.uniform(.9, 2.4) * SR); u = np.linspace(0, 1, n)[:len(q) - t]; e[t:t + n] += rng.uniform(.4, 1) * np.sin(np.pi * u ** .6) ** 2; t += int(n * .8)
    put('water', 'wa_lap', [loop(q * e + cut(tr, 20, 31) * .12, 1.5)], lp=True)
    W = 'oga10/40-cc0-water-splash-slime-sfx/**/%s.ogg'; w = lambda n, hi=8000: flt(rd(W % n), 60, hi); J = lambda x, o=.12: fade(trim(x, -32, -36, .003), .002, o)
    s1, s2 = (trim(flt(rd('oga9/water-splash-and-sand-footsteps/splash%d_0.wav' % k), 50, 8500), -30, -38, .003) for k in (1, 2)); boom = lambda x: flt(rate(x, .5), 40, 260); sk = lambda n: flt(rd('oga11/skippy-fish-water-sound-collection/%s.wav' % n), 90, 7000)
    put('water', 'wa_splash', [J(s2, .3), J(w('splash_05'), .2), J(w('splash_12'), .2), J(mix((w('splash_02'), 0, .8), (w('splash_11', 5000), .05, .4)), .25), J(rate(s1, 1.1), .25)])
    put('water', 'wa_plunge', [J(mix((s1, 0, .8), (boom(s1)[:int(.8 * SR)], 0, .7), (w('bubble_01', 2500), .55, .3)), .3), J(mix((rate(s2, .85), 0, .8), (boom(s2)[:int(.9 * SR)], 0, .7), (w('bubble_02', 2500), .5, .35)), .3)])
    put('water', 'wa_wade', [J(rate(w(n, 5000), k), .16) for n, k in (('splash_14', .85), ('splash_02', .9), ('splash_11', 1), ('splash_13', .85))])
    st = segs(sk('swim'), -26, .25, .2); print('strokes', [round(len(q) / SR, 2) for q in st])
    put('water', 'wa_swim', [J(q, .2) for q in st[:2]] + [J(rate(w('splash_07', 3600), .9), .3), J(rate(w('splash_13', 3000), .75), .3)])
    lb = flt(rd(W % 'loop_bubbles_1'), 90, 3000); put('water', 'wa_bubbles', [fade(cut(lb, .2, 1.5), .02, .3), fade(cut(lb, 2.4, 3.8), .02, .3), J(w('bubble_01', 3000))])
    put('water', 'step_splash', [J(cut(trim(q, -32, -36, .003), 0, .42), .14) for q in (w('splash_03'), w('splash_10'), w('splash_12'), w('splash_09'), sk('water'))])
    put('water', 'step_wade', [J(cut(trim(rate(w(n, 4200), .85), -32, -36, .003), 0, .6), .2) for n in ('splash_14', 'splash_06', 'splash_15', 'splash_13')])

def wild():
    V = lambda x, o=.2: fade(trim(x, -34, -34), .01, o); E = 'audio-ecosystem-sounds-1/audio/compat/%s.mp3'
    # a tawny owl (0) or a great horned one (1): one of the two lives in a wood
    ho = flt(denoise(rd('Free-SFX/**/*owl-hoot.opus'), 18, -38), 420, 4200); q = segs(ho, -26, .3, .25); print('hoots', [round(len(x) / SR, 2) for x in q])
    put('wild', 'owl', [V(ho), V(cut(ho, len(ho) / SR * .43, 9))], 0); gh = near(flt(rd('animals/animals/owl/owl.flac'), 160, 2500), 480, 5); put('wild', 'owl', [V(gh), V(rate(gh, .95))], 1)
    fx = segs(flt(denoise(rd(E % 'fox'), 14, -45), 450, 9000), -22, .3, .15); print('fox', [round(len(x) / SR, 2) for x in fx]); put('wild', 'fox', [V(x) for x in sorted(fx, key=len)[-4:]])
    # far off, one howls; or three, one after the other
    wf = flt(rd('animals/animals/wolf/wolf.flac'), 150, 4500); wh = lambda a, b, k: fade(rate(cut(wf, a, b), k), .15, .7)
    put('wild', 'coyote', [V(rate(wf, 1.12), .6), V(rate(cut(wf, 0, 6.2), 1.3), .8), V(mix((rate(wf, 1.22), 0, .8), (wh(0, 7, 1.42), 1.7, .55), (wh(.5, 6, 1.62), 3.1, .4)), .6)])
    for n, k in (('song-thrush', 2), ('song-thrush-2', 1), ('eurasian-wren', 1), ('nightingale-vendee', 2)):
        q = [x for x in segs(flt(denoise(rd(E % n), 12, -45), 1300, 9500), -24, .5, .8)]; q = sorted(q, key=lambda x: abs(len(x) / SR - 2.4)); print(n, [round(len(x) / SR, 2) for x in q[:4]]); put('wild', 'song', [V(fade(cut(x, 0, 3.4), .01, .25)) for x in q[:k]])

def woods():
    # a storm in a real wood, evened out: the game's own wind (31b) is what makes it swell
    W = [rd('oga8/storm-arwen-2022/*.flac', ch=c) for c in (0, 1)]
    put('woods', 'L_wind', [loop(level(flt(cut(W[0], 20, 35), 45, 900, 1))), loop(level(flt(cut(W[1], 62, 77), 45, 900, 1)))], lp=True)
    put('woods', 'L_canopy', [loop(level(near(flt(cut(W[0], 90, 103), 650, 9000, 1), 1800, 4), .6)), loop(level(near(flt(cut(W[1], 118, 131), 650, 9000, 1), 1800, 4), .6))], lp=True)
    rn = lambda i: rd('oga11/rain-loopable/**/%d.ogg' % i)
    put('woods', 'L_rain', [loop(level(flt(cut(rn(1), 2, 13), 120, 9000), .8)), loop(level(flt(cut(rn(3), 4, 15), 120, 9000), .8))], lp=True)
    c = flt(rd('oga11/cricket-sounds/*.wav'), 900, 9000); put('woods', 'L_crickets', [loop(cut(c, 2, 13)), loop(cut(c, 20, 30))], lp=True)
    put('woods', 'L_katydid', [loop(flt(cut(rd('oga1/cicada-sounds/082526-cicadasounds2_0.ogg'), 6, 14), 2200, 9000))], lp=True)
    f = flt(rd('oga9/fireplace-sound-loop/fire.wav'), 60, 10000); put('woods', 'L_camp', [loop(cut(f, 3, 14))], lp=True); put('woods', 'L_torch', [loop(flt(cut(f, 16, 26), 220))], lp=True)
    # thunder out of a real storm; most of its rain, which the game makes itself, is taken off
    st = rd('oga9/rain-long-thunder/*.ogg'); th = lambda a, d, k, hi: rate(near(flt(cut(st, a, a + d), 26, 700) + hi * flt(cut(st, a, a + d), 700, 4500, 1), 150, 1.3), k)
    put('woods', 'thunder', [fade(th(22.4, 6.4, 1, .2), .25, 2.6), fade(th(24.6, 5.8, .9, .2), .3, 2.6)]); put('woods', 'thundc', [fade(th(21.25, 3.1, 1, .9), .003, 1.6), fade(th(21.25, 2.7, .87, 1), .003, 1.6)])
    for k, (c_, a) in enumerate(((0, 44), (1, 140))):
        g = level(flt(cut(W[c_], a, a + 5), 200, 4500, 1), .5); put('woods', 'gust', [g * np.sin(np.linspace(0, np.pi, len(g))) ** 1.5])

def music():
    """One cello, played slowly by a beginner, slowed down further: the grain of a real bow, no synthesizer. Dark D minor
    with the notes that rub against it. The game strings the pieces together as it goes (68-audio-music): no two nights alike"""
    c = lambda n: flt(rd('lav/bb - Novice Cello (Nov 2021)/%s.wav' % n), 40)
    t = np.arange(int(5 * SR)) / SR; room = flt(rng.standard_normal(len(t)) * np.exp(-t * 1.5), 90, 2600, 1); room /= np.sqrt((room ** 2).sum())
    def hall(x, wet=.9, tail=4.0):
        n = len(x) + int(tail * SR); k = 1 << int(np.ceil(np.log2(len(x) + len(room)))); y = np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(room, k), k)[:n]; d = np.zeros(n); d[:len(x)] = x; return d + y * wet
    # a held note: st halftones away from the string it was played on, about d seconds long
    def held(string, take, st, d):
        x = trim(c('%s - Sustain %d' % (string, take)), -26, -26); a = int(.35 * SR); x = x[a:len(x) - a]; want = min(len(x) / SR, 9.0); x = x[:int(want * SR)]
        y = ff(x, 'rubberband=pitch=%.5f:tempo=%.4f:window=long:transients=smooth' % (2 ** (st / 12), len(x) / SR / d)); return y / (env(y, .5)[int(.25 * SR):].max() + 1e-9)
    def swell(notes, d, hi=1500, up=.42):
        n = int(d * SR); o = np.zeros(n)
        for (s_, k_, st, g) in notes: y = held(s_, k_, st, d + .5)[:n]; o[:len(y)] += y * g
        u = np.linspace(0, 1, n); e = np.where(u < up, np.sin(u / up * np.pi / 2) ** 2, np.cos((u - up) / (1 - up) * np.pi / 2) ** 2); return fade(hall(flt(o * e, 42, hi), .8, 3.0), .05, 1.5)
    D2, A2, Bb2, D3, Eb3, F3, G2, Cs3 = ('C2', 1, 2, 1), ('G2', 1, 2, .7), ('G2', 2, 3, .6), ('D3', 1, 0, .45), ('D3', 2, 1, .32), ('D3', 1, 3, .4), ('G2', 2, 0, .6), ('D3', 2, -1, .35)
    D1 = ('C2', 2, -10, 1)
    put('music', 'mu_bed', [swell(q, 9.5) for q in ([D2, A2], [D2, Bb2], [D2, D3, F3], [D2, A2, Eb3], [G2, Bb2, D3], [D2, Cs3])])
    put('music', 'mu_deep', [swell([D1, ('C2', 1, -10, .6)], 10, 420), swell([D1, ('C2', 1, -9, .4)], 10, 420)])
    put('music', 'mu_air', [swell([('A3', k_, st, 1), ('A3', 3 - k_, st + .13, .7)], 7.5, 2400, .5) for k_, st in ((1, 12), (2, 13), (1, 8), (2, 15))])
    P = lambda s_, k_, st: fade(hall(flt(rate(trim(c('%s - Pluck %d' % (s_, k_))), 2 ** (st / 12))[:int(2.2 * SR)], 45, 1900), 1.0, 1.6), .002, 1.2)
    put('music', 'mu_note', [P(*q) for q in (('C2', 1, 2), ('G2', 1, 2), ('G2', 2, 3), ('D3', 1, 0), ('D3', 2, 3), ('D3', 1, 1))])
    # when it is near: a bow that shivers on three notes too close together
    u = np.arange(int(11 * SR)) / SR; sh = sum(held(*q, 11.6)[:len(u)] * g * (.55 + .45 * np.sin(2 * np.pi * r * u + p + 1.5 * np.sin(u * .7 + p))) for q, g, r, p in ((('D3', 1, 0), 1, 7.3, 0), (('D3', 2, 1), .8, 6.6, 2), (('A3', 1, -5), .6, 7.9, 4)))
    put('music', 'mu_near', [loop(hall(flt(sh, 90, 2200), .5, 0)[:len(u)], 1.5)], lp=True)
    Z = lambda s_, k_, st: rate(trim(c('%s - Sforzando %d' % (s_, k_)), -30, -40), 2 ** (st / 12))
    put('music', 'sting', [fade(hall(flt(mix((Z('C2', 1, a), 0, 1), (Z('G2', 1, b), .02, .6), (Z('D3', 1, d), .05, .5)), 40, 2200), .9, 2.5), .003, 1.2) for a, b, d in ((2, 3, 1), (1, 2, 4))])
    put('music', 'sting_big', [fade(hall(flt(mix((Z('C2', 2, -10), 0, 1), (Z('C2', 1, 2), 0, .9), (Z('D3', 2, 1), .01, .6), (Z('A3', 1, 6), .03, .4), (Z('A3', 2, 7), .05, .4)), 35, 3200), 1.0, 3.5), .003, 2)])

# ---- the other monsters ----
def shape(x, *p):
    """loudness along (seconds, factor), bent softly from one to the next"""
    t = np.arange(len(x)) / SR; y = np.zeros(len(x)); P = list(p)
    for (a, u), (b, v) in zip(P, P[1:]): m = (t >= a) & (t < b); q = (t[m] - a) / (b - a); y[m] = u + (v - u) * q * q * (3 - 2 * q)
    y[t < P[0][0]] = P[0][1]; y[t >= P[-1][0]] = P[-1][1]; return x * y
def glide(x, *p):
    """a tape whose speed changes along (seconds of what comes out, speed)"""
    n = int(len(x) / min(v for _, v in p)); v = np.interp(np.arange(n) / SR, [a for a, _ in p], [b for _, b in p]); at = np.cumsum(v); at = at[at < len(x) - 1]; return np.interp(at, np.arange(len(x)), x)
def long(x, d, lo=.6):
    """stretched to about d seconds without a change of pitch"""
    return ff(x, 'rubberband=tempo=%.4f:pitchq=quality:transients=smooth' % max(lo, len(x) / SR / d))
def body(x, f, g, q=5.0, m=(1, 2.02, 3.1, 4.7)):
    """what a hollow thing of that pitch gives back of a sound: an empty trunk, a dry chest"""
    y = x.copy(); e = np.sqrt((x * x).mean())
    for k, a in zip(m, (1, .7, .5, .3)):
        c = f * k; z = sosfilt(butter(1, (c * (1 - .5 / q), c * (1 + .5 / q)), 'bp', fs=SR, output='sos'), x); y += z * a * g * e / (np.sqrt((z * z).mean()) + 1e-9)
    return y
def wood(x, g=.16, n=9, first=.018, last=.17):
    """trunks close by answer a click: a few late, duller, softer copies, never the same twice"""
    o = np.r_[x, np.zeros(int((last + .02) * SR))]; d = flt(x, 300, 2600, 1)
    for t in np.sort(rng.uniform(first, last, n)): s = int(t * SR); k = g * np.exp(-(t - first) * 14) * rng.uniform(.5, 1); o[s:s + len(d)] += d[:len(o) - s] * k
    return o
def bones(x, d, n, at, g=1.0, hi=5200):
    """n small bones knocking, at: how they are strewn over d seconds (0..1 -> 0..1)"""
    B = [flt(trim(rd('oga9/bones-rattle/bones_rattle/%d.ogg' % i)), 250, hi) for i in range(10)]; o = np.zeros(int((d + .4) * SR))
    for u in np.sort(rng.random(n)):
        b = rate(B[rng.integers(10)], rng.uniform(.42, .8)); b = b / np.abs(b).max() * rng.uniform(.25, 1); s = int(at(u) * d * SR); o[s:s + len(b)] += b[:len(o) - s] * g
    return o
SC = 'oga9/%s'; GH = 'oga10/hungry-ghoul/hungry-ghoul_0.ogg'

def pale():
    """The Pale One: a throat no longer than a person's, dry, with hardly any low end. Where the Beast rumbles it wheezes, ticks and
    shrieks. A peacock, a bat, a hungry ghoul and a screech somebody made with her own throat"""
    P = lambda x, o=.15, lo=190, hi=7600: fade(trim(flt(x, lo, hi), -36, -40), .005, o)
    pea = rd('oga11/peacock-scream/*.flac'); bat = [flt(rd('oga9/bat-screeches/bat/flac/bat_0%d.flac' % i), 700) for i in (1, 2, 3)]; gh = flt(rd(GH), 90); ev = segs(flt(rd('oga8/evil-screech-1/*.ogg'), 120), -30, .3, .3); dino = segs(rd('oga9/small-dino*/*.mp3'), -26, .1, .2)
    air = flt(rd('Free-SFX/Owlish/**/Human/scared-breathing.opus'), 350, 6500); gb = flt(rd('oga12/ghost-breath/*.flac'), 300, 6500)
    print('screeches', [round(len(q) / SR, 2) for q in ev], 'dino', [round(len(q) / SR, 2) for q in dino])
    # the shriek: a breath in, up into a cry that rubs against a second one a little beside it, and the throat rattling as the air runs out
    out = []
    # (e, r, g1, w: which screech, how fast; v: how loud each of the three is; dip: where the cry breaks and starts again)
    for k, (e, r, g1, w, v, dip) in enumerate(((0, .50, .54, 1.0, (.8, .95, .42), None), (3, .39, .46, .88, (.45, 1.05, .6), None), (2, .60, .66, 1.12, (1.0, .6, .36), .95))):
        a = glide(pea, (0, r * .72), (.25, r), (1.1, r * 1.06), (2.2, r * .62)); a2 = glide(pea, (0, r * .70), (.35, r * 1.045), (1.3, r * .99), (2.4, r * .55))
        q = ev[e % len(ev)]; b = glide(q, (0, g1), (.6, g1 * 1.12), (2, g1 * .74)); rat = rate(cut(gh, .1, 2.0), 1.12 - .06 * k)
        inh = shape(rate(cut(air, .7, 1.25), w), (0, 0), (.38, 1), (.5, 0)); n = len(a) / SR
        x = mix((inh, 0, .20), (shape(a, (0, 0), (.1, .8), (.5, 1), (n * .8, .8), (n, 0)), .34, v[0]), (shape(fade(a2, .002, .5), (0, 0), (.3, .7), (1.4, 1), (2.6, 0)), .42, .45), (shape(fade(b, .002, .3), (0, 0), (.06, .9), (.7, 1), (2.2, .5)), .36, v[1]), (shape(rat, (0, 0), (.6, .7), (1.7, .3)), 1.35 if dip else 1.7, v[2]))
        if dip: x = shape(x, (0, 1), (dip, 1), (dip + .12, .12), (dip + .22, 1))
        x = np.tanh(near(flt(x, 190, 5600), 1500, .25) / np.abs(x).max() * 1.7); out.append(P(cut(x, 0, 3.35), .75))
    put('pale', 'pshriek', out)
    # in place of a growl: a bat's chatter slowed until each tick is one of a throat, over a ghoul's breath
    T = [rate(cut(bat[1], .88, 1.62), .36), rate(cut(bat[0], .42, .92), .30), np.r_[rate(cut(bat[1], .88, 1.4), .33), rate(cut(bat[2], .85, 1.2), .36)]]
    put('pale', 'pchit', [P(cut(mix((shape(flt(t, 300, 4800), (0, .3), (.7, 1), (len(t) / SR, .5)), 0, 1), (shape(rate(cut(gh, a, a + 2.2), r), (0, 0), (.5, 1), (1.4, .8), (2.1, 0)), 0, .62)), 0, d), .3, 170, 5600) for t, a, r, d in ((T[0], .1, .95, 1.8), (T[1], 5.4, 1.05, 1.7), (T[2], 3.2, 1.0, 2.1))])
    # its breath: thin and shaking in, a stop, and out over something dry
    put('pale', 'pwheeze', [P(cut(mix((shape(rate(cut(air, a, a + .8), .66), (0, 0), (.7, 1), (1.15, 0)), 0, .55), (shape(rate(cut(gb, .5, 1.7), 1.15), (0, 0), (.7, 1), (1.05, 0)), .05, .16), (shape(rate(cut(gh, b, b + 2.4), r), (0, 0), (.18, 1), (.8, .6), (1.75, 0)), 1.28, 1)), 0, 3.0), .4, 240, 4200) for a, b, r in ((.68, 3.05, 1.22), (2.0, 5.3, 1.3), (4.5, .2, 1.18))])
    # hurt: a yelp that breaks
    put('pale', 'pyelp', [P(np.tanh(cut(mix((glide(ev[e], (0, .95), (.1, 1.25 * r), (.9, .8 * r)), 0, 1), (shape(glide(pea, (0, .66 * r), (.12, .82 * r), (.9, .5 * r)), (0, 1), (.4, .7), (1.1, 0)), 0, .6), (shape(rate(cut(gh, 3.2, 4.4), 1.2), (0, 0), (.4, .8), (.9, 0)), .35, .4)), 0, 1.2) * 1.4), .4) for e, r in ((1, 1.0), (0, .9), (2, 1.1))])
    # the clicks it listens to. A tongue against a dry palate: a finger's snap for the hollow of the mouth, a small bone for the edge
    sn = trim(flt(rd('Free-SFX/Owlish/**/Human/click-finger-snap.opus'), 280, 7000)); bn = [flt(trim(rd('oga9/bones-rattle/bones_rattle/%d.ogg' % i)), 500, 6000) for i in range(10)]; hv = [trim(rd('lav/kenney_impactsounds/Audio/impactWood_light_00%d.ogg' % i)) for i in range(5)]
    def tick(r, i, h=.3): return fade(cut(mix((rate(sn, r), .001, 1), (cut(rate(bn[i % 10], r * .95), 0, .05), 0, .5), (flt(rate(hv[i % 5], r * 1.7), 500, 4000), .001, h)), 0, .11), .0008, .06)
    def run(ts, r, h, g=.15):
        o = np.zeros(int((ts[-1][0] + .13) * SR))
        for j, (t, v) in enumerate(ts): x = tick(r * rng.uniform(.95, 1.06), j + int(r * 10), h); s = int(t * SR); o[s:s + len(x)] += x / np.abs(x).max() * v
        return wood(o, g)
    C = lambda x, hi=6200: fade(flt(np.tanh(x / np.abs(x).max() * 1.3), 300, hi), .0008, .06)
    put('pale', 'ptongue', [C(run(ts, r, .4), 3900) for ts, r in ((((0, .8), (.10, 1), (.19, .7)), 1.35), (((0, 1), (.085, .7), (.2, .9), (.285, .75)), 1.28), (((0, .7), (.11, .9), (.19, 1), (.265, .8), (.36, .6)), 1.42), (((0, 1), (.09, .8), (.165, .6)), 1.5))])
    # the click at will: one hard clack and a small one after it (five of them: it can click fast)
    put('pale', 'pclack', [C(run(((0, 1), (t, v)), r, .7, .26), 5600) for t, v, r in ((.13, .42, .88), (.15, .36, .82), (.12, .45, .95), (.14, .3, .86), (.125, .5, .91))])
    # a blow: long arms through the air, and breath between its teeth
    sw = [trim(flt(rd('oga12/swish-bamboo*/swoshes/swosh-%02d.flac' % i), 160), -30, -36) for i in (5, 11, 23, 31)]
    put('pale', 'pslash', [P(cut(mix((rate(q, .52), 0, 1), (shape(cut(rate(d, 1.1), 0, .5), (0, 0), (.06, 1), (.42, 0)), .03, .5), (shape(cut(rate(cut(gh, 3.2, 4.2), 1.35), 0, .55), (0, 0), (.1, 1), (.52, 0)), .05, .35)), 0, .62), .3, 220, 4600) for q, d in ((sw[0], dino[0]), (sw[1], dino[-1]), (sw[2], dino[0][::-1]), (sw[3], dino[-1]))])
    # a bare foot or an open hand: a slap on the ground, the leaves under it, and the claws a moment later
    sl = [cut(trim(flt(rd('oga12/40-wet-towel*/**/wet_towel_on_body-%02d.flac' % i), 90, 4200)), 0, .16) for i in (4, 9, 14, 21, 33)]; lf = [peakwin(flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 350, 6000, 1), .03, .2) for i in (4, 6, 13, 15, 18)]
    cl = lambda i: mix(*[(cut(rate(bn[(i + j) % 10], 1.1), 0, .04), .022 + .011 * j, .5) for j in range(3)])
    put('pale', 'pstep', [fade(mix((sl[i], .004, 1), (flt(lf[i], None, 3600), 0, .42), (flt(cl(i), 900, 4500), .01, .14)), .002, .07) for i in range(5)])
    put('pale', 'pcreep', [fade(flt(mix((rate(lf[i], .8), 0, 1), (flt(cl(i), 900, 4500), .03, .10)), 200, 3400), .02, .08) for i in range(4)])

def skin():
    """The Skinwalker: a huge chest with nothing alive in it. Bears, a gorilla and moans far too slow, through an empty trunk;
    bones that knock; and the change, which is bones breaking and setting"""
    P = lambda x, o=.2, lo=42, hi=4600: fade(trim(flt(x, lo, hi), -36, -40), .006, o)
    go = rd('oga9/gorilla-sounds/**/gorilla_roar.flac'); gs = [rd('oga9/gorilla-sounds/**/gorilla_snarl_0%d.flac' % i) for i in (1, 2, 3, 4)]; be = [rd('oga9/bear-growls/bear/flac/bear_0%d.flac' % i) for i in (1, 2)]
    gm = [rd('oga11/ghost-monster-voice*/**/qubodup-GhostMoan0%d.wav' % i) for i in (1, 2, 3, 4, 5)]; un = [cut(rd('oga10/undead-moans/**/undead-%d.ogg' % i), .05, 2.0) for i in (1, 2, 3)]; zo = rd('oga10/zombie-moans/*.ogg'); wo = rd('oga9/wolf-monster-sound/*.mp3'); gb = flt(rd('oga12/ghost-breath/*.flac'), 90, 4500); gh = rd(GH); tr = segs(rd('oga10/big-scary-troll-sounds/troll-roars_0.ogg'), -28, .25, .4)
    db = [trim(rd('oga8/deep-bone*/deep_breaks/Deep Break %d.wav' % i)) for i in range(1, 11)]; wb = [trim(rd('oga8/fleshy*/wet_breaks/Wet Break %d.wav' % i)) for i in range(1, 11)]; cu = [trim(rd('oga8/crunch-sounds-cucumber/crunch_%d_0.ogg' % i)) for i in range(1, 7)]; ck = rd('oga9/tree-creaking/*.flac'); sq = [trim(rd('oga12/8-wet-squish*/**/impactsplat0%d.mp3.flac' % i)) for i in (2, 3, 5, 7)]
    A = lambda x, d: cut(np.r_[fade(x, .002, min(.5, len(x) / SR * .3)), np.zeros(int(d * SR))], 0, d)
    # the roar: it comes up slowly, a moan that was a person's lies in it, and what is loose inside rattles as the air runs out
    out = []
    for f, a, b, m, r, v, dip in ((92, rate(go, .46), rate(be[1], .42), 0, .62, (1, .8, .55), None), (112, rate(tr[1], .5), rate(be[0], .46), 1, .57, (.6, .7, 1.0), None), (76, rate(gs[3], .40), rate(tr[3], .52), 2, .5, (1, 1, .3), 1.5)):
        u = A(glide(un[m], (0, r * .8), (.8, r * 1.1), (2, r), (3.6, r * .62)), 3.9)
        x = mix((shape(A(a, 3.6), (0, 0), (.35, 1), (2, .9), (3.5, 0)), .12, v[0]), (shape(A(b, 3.4), (0, 0), (.5, 1), (2.4, .8), (3.3, 0)), .25, v[1]), (shape(u, (0, 0), (.7, .8), (1.7, 1), (3.7, 0)), 0, v[2]), (shape(A(rate(gm[2], .85), 4.0), (0, 0), (.4, .7), (2.6, 1), (3.9, 0)), 0, .7), (shape(A(rate(gb, .6), 4.0), (0, 0), (1.4, .6), (3.0, 1), (3.95, 0)), 0, .10))
        if dip: x = shape(x, (0, .75), (dip - .25, .8), (dip, .22), (dip + .35, 1))
        x = body(flt(x, 40, 4200), f, .55); x = mix((np.tanh(x / np.abs(x).max() * 1.8), 0, 1), (bones(x, 1.9, 24, lambda q: q ** .8, 1, 3800), 2.25, .16)); out.append(P(near(cut(x, 0, 4.3), 420, 1.1), .6))
    put('skin', 'skroar', out)
    put('skin', 'skgrowl', [P(near(cut(mix((body(np.tanh(shape(A(x, d), (0, 0), (d * .35, 1), (d, 0)) / np.abs(x).max() * w), f, .5), 0, 1), (shape(A(rate(gm[g], .8), d), (0, 0), (d * .5, 1), (d, 0)), 0, .45), (bones(x, d * .75, 9, lambda q: q, 1, 3600), .15, .10)), 0, d), 350, n), .3) for x, f, g, d, w, n in ((rate(wo, .62), 96, 0, 1.95, 2.4, 4), (rate(gs[1], .55), 88, 3, 2.1, 1.4, 1), (rate(be[0], .46), 104, 1, 2.25, 3, 8))])   # (w, n: the two deep ones would be gone on a phone)
    # its breath: drawn in through an empty trunk, a stop, and out over something loose
    put('skin', 'skrattle', [P(near(cut(mix((body(shape(rate(cut(gb, a, a + 1.1), .74), (0, 0), (1.05, 1), (1.45, 0)), f, 1.6, 7), 0, .42), (body(shape(A(rate(y, r), 1.95), (0, 0), (.22, 1), (1.1, .6), (1.9, 0)), f * .9, .5), 1.62, 1), (bones(gb, 1.6, 15, lambda q: q, 1, 3200), 1.75, .13)), 0, 3.65), 300, 1.3), .5, 60, 3400) for a, y, r, f in ((.4, cut(gh, .1, 2.1), .56, 150), (1.0, cut(zo, 3.7, 6.2), .82, 128), (1.7, cut(gh, 5.3, 7.4), .5, 168))])
    put('skin', 'skhurt', [P(near(cut(mix((flt(q, 60, 5000), 0, .55), (body(np.tanh(A(x, 1.5) / np.abs(x).max() * 1.6), 118, .45), .02, 1), (shape(A(rate(un[m], .72), 1.5), (0, 0), (.1, 1), (1.4, 0)), .03, .5)), 0, 1.5), 400, .9), .45) for q, x, m in ((db[0], rate(be[0], .62), 0), (db[6], rate(gs[2], .6), 1), (db[3], rate(cut(go, 0, 1.0), .6), 2))])
    # the change. Bones go one after the other, sinew creaks as it is drawn over them, something wet gives way, and a throat that is neither
    out = []
    for k, (B, W, C, m) in enumerate((((3, 0, 6, 8, 1), (2, 7), (0, 3), 0), ((7, 5, 2, 9, 4), (4, 0), (1, 4), 1), ((1, 8, 3, 0, 6), (6, 9), (5, 2), 2))):
        L = []; t = .0
        for j, b in enumerate(B): L.append((flt(rate(db[b], rng.uniform(.74, .94)), 55, 6000), t, (.75, .9, 1, .95, .8)[j])); t += rng.uniform(.40, .56)
        L.append((flt(rate(db[(B[0] + 5) % 10], .62), 45, 5200), 2.32, 1.15))
        L += [(flt(wb[W[0]], 80, 5500), .55 + .1 * k, .62), (flt(rate(wb[W[1]], .82), 80, 5000), 1.55 - .08 * k, .7), (flt(rate(cu[C[0]], .72), 160, 5000), .28, .36), (flt(rate(cu[C[1]], .66), 160, 4500), 1.2, .42), (flt(rate(sq[k], .7), 90, 3800), .85 + .2 * k, .4), (flt(rate(sq[k + 1], .62), 90, 3400), 1.95, .42)]
        L += [(shape(flt(rate(cut(ck, 1.1 + k * .1, 2.1 + k * .1), .55), 120, 4500), (0, 0), (.3, 1), (1.4, 1), (1.8, 0)), .5, .34)]
        v = glide(un[m], (0, .5), (.9, .82), (1.4, .66), (2.2, 1.02), (2.9, .74)); v2 = A(rate(be[k % 2], .5), 2.6)
        L += [(shape(flt(A(v, 2.7), 70, 3600), (0, 0), (.5, .5), (1.3, .5), (2.2, 1), (2.42, .2), (2.65, 0)), .1, .27), (shape(flt(v2, 50, 2600), (0, 0), (.6, .6), (2.2, 1), (2.45, 0)), .1, .19)]
        # (the same throat, running backwards into the last break: nothing living swells like that)
        L += [(shape(flt(A(glide(un[(m + 1) % 3], (0, .9), (1.6, .62)), 1.5)[::-1], 90, 3200), (0, 0), (1.0, .35), (1.46, 1), (1.5, 0)), .84, .34)]
        x = mix(*L); x = x[:int(2.95 * SR)]; out.append(P(np.tanh(x / np.abs(x).max() * 1.25), .4, 50, 5600))
    put('skin', 'skturn', out)
    # struck while it looks like a person: a man's grunt that comes from too deep
    gr = [rd('oga11/male-gruntyelling-sounds/**/%s.wav' % n) for n in ('3grunt3', '3grunt4', '3grunt5')]
    put('skin', 'skpain', [P(cut(mix((flt(pitch(trim(g), -3.5, .85), 80, 5000), 0, 1), (shape(A(rate(b, .55), .9), (0, 0), (.06, 1), (.9, 0)), .02, .55), (shape(A(rate(un[i], .5), .9), (0, 0), (.3, 1), (.9, 0)), .05, .4)), 0, .9), .25, 60, 4200) for i, (g, b) in enumerate(zip(gr, (be[0], gs[0], be[1])))])
    # its hum: somebody with their mind elsewhere, until a note slides off, and a second throat below keeps time with it
    hu = flt(rd('oga8/ghostly-humming/*.ogg'), 110, 3800); AT = (.75, 2.0, 5.65, 1.2)
    def tune(N, st, z):
        o = np.zeros(int(2.7 * SR))
        for j, r in enumerate(N):
            q = pitch(cut(hu, AT[j], AT[j] + .75), st + 12 * np.log2(r)); q = cut(q, .08, .68); q = glide(np.r_[q, np.zeros(SR)], (0, .97), (.06, 1), (.24, 1), (.5, z if j == 3 else 1.0))[:int(.6 * SR)]
            q = q / np.abs(q).max(); q = np.tanh(2.2 * (q + .3)) - np.tanh(.66)   # (it was hummed so softly that a phone would play nothing of it: a little more nose)
            q = shape(q, (0, 0), (.08, 1), (.38, .8), (.52, .12), (.6, 0)); k = int((.04 + .52 * j) * SR); o[k:k + len(q)] += q
        return o[:int(2.4 * SR)]
    out = []
    for N, st, z in (((1, 1.122, .943, .75), -6.5, .82), ((1, .891, 1.06, 1.41), -8.5, .85), ((1, 1.19, 1.335, 1.1), -7, .8)):
        q = tune(N, st, z); lo = A(flt(tune([r * .5 for r in N], st, .9), 60, 1400), 2.4); out.append(fade(near(flt(mix((q, 0, 1), (shape(lo, (0, 0), (.8, .2), (1.8, 1), (2.35, .3)), .035, .30)), 80, 3200), 450, 4), .02, .12))
    he = segs(rd('oga8/h-hello/*.ogg'), -30, .12, .15); vo = max(he, key=len); print('hello', [round(len(q) / SR, 2) for q in he])
    # and its call: a voice that says nothing, because it goes the wrong way round
    for st, z, d in ((-8.5, 1.25, .95), (-10.5, .8, 1.2)):
        q = pitch(vo[::-1], st, len(vo) / SR / d * 1.05); q = glide(np.r_[q, np.zeros(SR // 2)], (0, 1), (d * .6, 1), (d, z))[:int(d * SR)]; out.append(fade(flt(mix((shape(q, (0, 0), (.09, 1), (d * .75, 1), (d, 0)), 0, 1), (shape(A(rate(q, .5), d), (0, 0), (d, 1)), .03, .22)), 90, 3600), .015, .16))
    put('skin', 'skhum', out)
    # its weight comes down, and what it does not lift is dragged after
    dg = flt(rd('Free-SFX/Freesound/Foley/*digging*.opus'), 180, 3000); dr = [cut(dg, a, a + .75) for a in (.85, 1.95, 4.3, 6.3, 7.2)]; hit = [rd('oga12/37-hitspunches/**/*%02d*.flac' % i, 0) for i in (2, 6, 11, 14, 20)]; ru = [peakwin(flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 250, 5000, 1), .04, .3) for i in (1, 13, 14, 16, 19)]
    def foot(x): i = int(np.argmax(env(x) > env(x).max() * .5)); return fade(x[max(0, i - int(.006 * SR)):], .003, .01)   # (from where it strikes: a step that comes late limps)
    dg_ = lambda i, d: shape(level(rate(dr[i], .9), .5)[:int(d * SR)], (0, 0), (d * .3, .8), (d * .55, 1), (d, 0))
    put('skin', 'skstep', [fade(mix((rate(flt(cut(foot(hit[i]), 0, .5), 28, 1600), .55), .002, 1), (rate(ru[i][int(.028 * SR):], .72), 0, .5), (dg_(i, .6), .22, .22), (bones(dr[i], .12, 2, lambda q: q, 1, 3000), .03, .10))[:int(.86 * SR)], .003, .12) for i in range(5)])
    put('skin', 'skdrag', [fade(mix((dg_(i, .7), 0, 1), (rate(flt(cut(trim(hit[i]), 0, .3), 40, 900), .6), 0, .25))[:int(.74 * SR)], .012, .12) for i in range(4)])

def more():
    """what the lab alone still made: a flare, wings, a bullfrog, a raccoon, a deer's alarm, paper in the wind"""
    V = lambda x, o=.06, lo=70, hi=None: fade(trim(flt(x, lo, hi)), .003, o)
    # a flare: fire with a hard blast of gas behind it, not a hiss from nowhere
    ig = flt(rd('oga12/flare-ignition/*.flac'), 160, 5200, 1); fi = flt(rd('oga9/fireplace-sound-loop/fire.wav'), 300, 6000); fu = flt(rd('oga10/simple-fuse-sound/*.ogg'), 300, 5000, 1); fl = flt(rd('oga10/catching-fire/*.ogg'), 90, 2600)
    def burn(d, a): # grains of the two real flames, strewn so that nothing repeats
        o = np.zeros(int((d + .5) * SR)); t = 0.0
        while t < d + .1:
            for q, n, g in ((fu, .26, .55), (fl, .30, .8), (cut(ig, .3, .85), .4, .6)):
                s = int(rng.integers(0, max(1, len(q) - int(n * SR)))); z = rate(q[s:s + int(n * SR)], rng.uniform(.78, 1.12)); z = z * np.hanning(len(z)) / (np.sqrt((z * z).mean()) + 1e-9) * g * rng.uniform(.7, 1.2); k = int(t * SR); o[k:k + len(z)] += z[:len(o) - k]
            t += .06
        o = o[int(.15 * SR):int((d + .15) * SR)]; f = cut(fi, a, a + d); return flt(o / np.sqrt((o * o).mean()) + .4 * f / np.sqrt((f * f).mean()), None, 3800, 3)
    fb = burn(6.6, 4); put('more', 'L_flare', [loop(np.tanh(fb / np.sqrt((fb * fb).mean()) * .4), .6)], lp=True); put('more', 'fburn', [shape(burn(1.6, a), (0, 0), (.22, 1), (1.15, 1), (1.6, 0)) for a in (11, 14, 18)])
    put('more', 'fhiss', [fade(mix((shape(burn(3.0, a), (0, 1), (.5, .6), (1.6, .22), (3.0, 0)), .02, 1), (flt(ig, None, 4000), 0, .5 + .2 * k)), .006, .5) for k, a in enumerate((20, 24))])
    # wings: one flap of a big cloth, quick, for each bird of the covey, crowded at first
    bl = [q for i in (1, 2, 3, 4, 5, 6) for q in tops(flt(rd('Free-SFX/Owlish/**/*blanket-movement-%d.opus' % i), 140, 5000), 2, .02, .10)]
    def wings(birds, d, thin):
        o = np.zeros(int((d + .3) * SR))
        for b in range(birds):
            t = rng.uniform(0, .45); f = rng.uniform(9, 13); g0 = rng.uniform(.4, 1); r = rng.uniform(1.1, 1.8)
            while t < d: x = fade(rate(bl[rng.integers(len(bl))], r)[:int(.055 * SR)], .008, .03); k = int(t * SR); o[k:k + len(x)] += x / (np.abs(x).max() + 1e-9) * g0 * np.exp(-t * thin) * rng.uniform(.5, 1); t += rng.uniform(.9, 1.1) / f
        return o
    ru = lambda i: peakwin(flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 400, 6000, 1), .1, .5)
    put('more', 'burstb', [fade(mix((flt(wings(n, 2.4, 1.3), 150, 4500), 0, 1), (ru(a), 0, .35), (ru(b), .18, .25)), .004, .5) for n, a, b in ((5, 4, 15), (4, 6, 17), (6, 13, 18))])
    # paper in the wind: the edge of a map that beats
    pp = [q for f in sorted(find('oga12/scorchers-foley-sounds/**/*aper*')) for q in tops(flt(rd(os.path.relpath(f, SRC)), 220, 4200), 3, .015, .06)]
    def flap(n):
        o = np.zeros(int(1.1 * SR)); t = .01
        for j in range(n): x = fade(mix((pp[rng.integers(len(pp))], 0, .8), (bl[rng.integers(len(bl))][:int(.07 * SR)], 0, 1)), .006, .03); k = int(t * SR); o[k:k + len(x)] += x / np.abs(x).max() * np.sin(np.pi * (j + .7) / (n + .6)) * rng.uniform(.6, 1); t += rng.uniform(.055, .10) * (1 + j * .06)
        return o
    put('more', 'papflap', [V(flap(n), .06, 200, 3800) for n in (5, 6, 7, 8)])
    fr = [trim(flt(rd('oga1/frog-croaks/croak_0%s.mp3' % n), 250, 3800)) for n in ('1_0', '3')]; put('more', 'frogb', [V(near(rate(q, .28)[:int(.95 * SR)], 300, 1.2), .25, 60, 1300) for q in fr] + [V(near(rate(fr[1], .32)[:int(.8 * SR)], 300, 1.2), .2, 60, 1300)])
    ba = [flt(rd('oga9/bat-screeches/bat/flac/bat_0%d.flac' % i), 1500) for i in (1, 2, 3)]; put('more', 'chitter', [V(rate(cut(ba[1], .9, 1.45), .50), .12, 200, 5200), V(rate(cut(ba[0], .44, .88), .46), .12, 200, 5200), V(rate(cut(ba[2], .4, .95), .52), .12, 200, 5200)])
    # the alarm of a deer: air forced through the nose
    H = 'Free-SFX/Owlish/**/Human/%s.opus'; bm = segs(flt(rd(H % 'breath-male'), 300, 6000), -16, .1, .1); sf = trim(flt(rd(H % 'sniff'), 400)); di = segs(rd('oga9/small-dino*/*.mp3'), -26, .1, .2)
    bw = lambda i, r, g: shape(mix((rate(bm[i][int(.03 * SR):], r), 0, 1), (rate(di[0], 1.3), 0, g)), (0, 0), (.012, 1), (.08, .65), (.17, .85), (.38, 0))[:int(.4 * SR)]
    put('more', 'blow', [V(bw(1, 1.35, .30), .06, 350, 4800), V(mix((bw(2, 1.25, .22), 0, 1), (bw(3, 1.3, .2), .56, .8)), .06, 350, 4800), V(bw(3, 1.2, .35), .06, 350, 4800), V(mix((bw(1, 1.3, .2), 0, 1), (bw(2, 1.4, .3), .6, .75)), .06, 350, 4800)])

def shrike():
    """The Shrike: a crow's and a cock's throat in something the size of a horse, a raven's rattle, wings that somebody really swung"""
    E = 'esc50/%s.wav'; V = lambda x, o=.2, lo=90, hi=7000: fade(trim(flt(x, lo, hi), -34, -40), .004, o)
    ca = segs(flt(rd(E % '1-75162-A-9'), 250, 7000), -26, .08, .25); cb = segs(flt(rd(E % '4-188287-A-9'), 300, 7000), -22, .08, .12); cc = segs(flt(rd(E % '4-138344-A-9'), 300, 8000), -22, .08, .12)
    ck = trim(flt(cut(rd(E % '3-154957-A-1'), .30, 2.7), 300, 8000))
    print('crows', [round(len(q) / SR, 2) for q in ca], [round(len(q) / SR, 2) for q in cb], [round(len(q) / SR, 2) for q in cc], 'cock', round(len(ck) / SR, 2))
    # the screech: a cock's long cry at two thirds of its speed, torn by two crows, and the crows again as it ends
    out = []
    for c, r, a, ra, b, rb, d in ((.66, 1, 0, .62, 1, .44, 2.3), (.60, 1, 1, .52, 0, .47, 2.6), (.74, 1, 2, .58, 3, .46, 2.0)):
        k = glide(ck, (0, c * .74), (.22, c * 1.06), (.8, c), (d, c * .66)); k2 = glide(ck, (0, c * .70), (.3, c * 1.02), (1.2, c * 1.045), (d, c * .58))
        x = mix((shape(k, (0, 0), (.06, .9), (.5, 1), (d * .7, .7), (d, 0)), 0, .75), (shape(k2, (0, 0), (.2, .7), (d * .8, .7), (d, 0)), .03, .34), (rate(ca[a % len(ca)], ra), .0, .85), (rate(ca[b % len(ca)], rb), .30, .6), (shape(rate(ca[(b + 2) % len(ca)], rb * .9), (0, 0), (.1, 1), (1, .7)), d * .55, .5))
        out.append(V(np.tanh(near(cut(x, 0, d + .2), 1500, .5) / np.abs(x).max() * 1.9), .45))
    put('shrike', 'shscreech', out)
    # the rattle low in its throat: a caw so slow that every stroke of the voice is one knock, with the bill
    def knocks(d, g): return bones(None, d, g, lambda u: u, 1, 4200)
    put('shrike', 'shrattle', [V(mix((shape(flt(cut(rate(ca[i % len(ca)], r), 0, d), 60, 3600), (0, .2), (.35, 1), (d, .2)), 0, 1), (knocks(d * .8, 7), .05, .28)), .2, 60, 4600) for i, r, d in ((0, .22, 1.35), (1, .19, 1.45), (2, .17, 1.55))])
    air = flt(rd('oga12/ghost-breath/*.flac'), 350, 6500); hb = flt(rd('Free-SFX/Owlish/**/Human/scared-breathing.opus'), 350, 6500)
    put('shrike', 'shhiss', [V(mix((shape(cut(rate(air, r), a, a + 1.7), (0, 0), (.5, 1), (.72, .15), (.95, .9), (1.65, 0)), 0, 1), (flt(rate(ca[3 % len(ca)], .2), 200, 2600)[:int(.9 * SR)], .8, .2)), .25, 250, 6500) for r, a in ((.8, .1), (.7, .6), (.9, 1.1))])
    put('shrike', 'shyelp', [V(mix((glide(q, (0, r), (.08, r * 1.15), (.6, r * .7)), 0, 1), (shape(glide(ck, (0, c), (.12, c * 1.25), (.7, c * .6)), (0, 0), (.02, 1), (.35, .7), (.65, 0)), 0, .7)), .2) for q, r, c in ((cc[0], .52, .52), (cc[1 % len(cc)], .36, .46), (cb[0], .34, .58))])
    # a beat of its wings: big wings swung through the air, and the cloth of a blanket for their skin
    w3 = segs(rd('oga9/large-wings-flap/**/*.flac'), -40, .1, .15); print('wings', [round(len(q) / SR, 2) for q in w3])
    bl = [q for i in (1, 2, 3, 4, 5, 6) for q in tops(flt(rd('Free-SFX/Owlish/**/*blanket-movement-%d.opus' % i), 90, 6000), 2, .06, .30)]
    sk = lambda x, d: shape(x, (0, 0), (.06, 1), (d * .5, .45), (d, 0))[:int(d * SR)]   # (one stroke: it fills, and is past)
    beat = lambda i, r, g, d: fade(near(mix((rate(w3[i % len(w3)], r), 0, 1), (sk(rate(bl[(i * 5 + 1) % len(bl)], r * .9), .30), .0, g), (sk(rate(bl[(i * 3 + 2) % len(bl)], r * .7), .34), .12, g * .4)), 250, 1.6)[:int(d * SR)], .006, .16)
    put('shrike', 'shflap', [beat(i, r, .62, .58) for i, r in ((0, .92), (1, .84), (2, 1.0), (0, .78))]); put('shrike', 'shwaft', [flt(beat(i, r, .25, .62), None, 2600) for i, r in ((1, .74), (2, .68), (0, .8))])
    lt = lambda i, n: mix((rate(bl[i], .9), 0, 1), (rate(bl[i + 1], .8), .14, .9), (rate(bl[i + 2], 1.0), .30, .6), (bones(None, .45, n, lambda u: u, 1, 3800), .05, .30)); put('shrike', 'shfold', [V(lt(i, n)[:int(.7 * SR)], .15, 120, 5000) for i, n in ((0, 4), (4, 5), (8, 4))])
    # the fall: the wind of a real storm, faster and faster
    W = rd('oga8/storm-arwen-2022/*.flac', ch=0)
    put('shrike', 'shstoop', [V(shape(mix((glide(flt(cut(W, a, a + 5), 180, 5000, 1), (0, .55), (1.6, 2.5)), 0, 1), (glide(flt(body(cut(W, a + 6, a + 10), 430, 2.2, 9), 250, 4000), (0, .6), (1.6, 2.4)), 0, .8))[:int(1.62 * SR)], (0, .02), (.8, .4), (1.45, 1), (1.62, 0)), .06, 150, 6000) for a in (20, 46, 66)])
    H = 'oga12/37-hitspunches/**/hit%02d.mp3.flac'; low = [trim(flt(rd(H % i), 30, 1200), -30, -30) for i in (2, 8, 19, 33, 36)]; ru = [peakwin(flt(rd('oga12/20-rustles-dry-leaves/**/rustle%02d.flac' % i), 250, 6500, 1), .04, .5) for i in (4, 13, 17)]
    put('shrike', 'shcrash', [V(near(mix((rate(low[i], .55), 0, 1), (rate(low[i + 1], .7), .09, .6), (sk(rate(bl[i * 3], .8), .4), .0, .6), (sk(rate(bl[i * 3 + 1], .7), .46), .18, .5), (fade(ru[i], .004, .3), .03, .5), (bones(None, .35, 6, lambda u: u, 1, 3800), .02, .3)), 250, 1.2), .25, 40, 6500) for i in range(3)])
    cl = [flt(trim(rd('oga9/bones-rattle/bones_rattle/%d.ogg' % i)), 500, 5200) for i in range(5)]
    put('shrike', 'shstep', [V(mix((rate(low[i], 1.05), 0, 1), (rate(cl[i], .9)[:int(.06 * SR)], .012, .3), (rate(cl[(i + 2) % 5], 1.0)[:int(.05 * SR)], .035, .2), (fade(rate(ru[i % 3], 1.1)[:int(.24 * SR)], .004, .18), 0, .4)), .08, 50, 6500) for i in range(5)])

def field():
    """what is heard of weather and machines: rain on a real roof, a real helicopter near and far, crickets, drops"""
    E = 'esc50/%s.wav'; V = lambda x, o=.06, lo=70, hi=None: fade(trim(flt(x, lo, hi)), .003, o)
    put('field', 'L_roof', [loop(level(flt(rd(E % '2-82367-A-10')[:int(4.95 * SR)], 110, 8500, 1), .5), .7), loop(level(flt(rd(E % '2-73260-A-10')[:int(4.95 * SR)], 110, 8500, 1), .5), .7)], lp=True)
    put('field', 'L_heli', [loop(level(mix((flt(rd(E % '2-188822-D-40')[:int(4.95 * SR)], 60, 7000), 0, 1), (flt(rd(E % '4-175000-C-40')[:int(4.95 * SR)], 40, 2500), 0, .8)), .9), .6)], lp=True)
    put('field', 'L_helif', [loop(level(flt(rd(E % '4-175000-B-40')[:int(4.95 * SR)], 40, 1800), .9), .6)], lp=True)
    one = lambda f, n, lo, hi, d: [fade(q, .01, .08) for q in tops(flt(rd(E % f), lo, hi), n, .05, d)]
    put('field', 'cricket', [fade(q[:int(.9 * SR)], .012, .06) for q in segs(flt(rd(E % '3-162786-A-13'), 1800, 9000), -14, .06, .12)[1:4]] + one('5-210540-A-13', 1, 1800, 9000, .75))
    dp = lambda f, n: [V(q, .05, 200, 7000) for q in tops(flt(rd(E % f), 200, 7000), n, .01, .16)]
    put('field', 'drip', dp('3-156907-A-15', 3) + dp('4-188293-A-15', 3))

def calls():
    """what the Skinwalker calls in the shape of a person: words that people really said, with the same voice a little lower close behind"""
    F = 'oga10/voice-clip-packs-for-visual-novels-and-rpgs/**/%s'; M = 'oga11/male-gruntyelling-sounds/**/%s.wav'
    W = lambda x, g=.22, r=.93: fade(trim(flt(mix((x, 0, 1), (rate(x, r), .012, g)), 110, 7500), -36, -40), .01, .2); low = lambda x, r=.77: rate(x, r)
    one = lambda p: trim(rd(p), -36, -40)
    ph = segs(rd('oga8/please-help-somebody/*.ogg'), -30, .45, .3); print('please', [round(len(q) / SR, 2) for q in ph])
    who, whe = one(F % 'question_words/who1.wav'), one(F % 'question_words/where1.wav'); hi = one(F % 'greetings/hello.wav')
    two = lambda a, b, g: mix((a, 0, 1), (b, len(a) / SR + g, .9))
    put('calls', 'skcall_f', [W(two(hi, who, .35)), W(one('oga8/h-hello/*.ogg')), W(one('oga8/did-you-hear-that/*.ogg')), W(one('oga8/answer-me-0/*.ogg')), W(two(who, whe, .5)), W(ph[0])])
    put('calls', 'skcall_m', [W(two(low(hi), low(who), .35)), W(one(M % '3yell15')), W(two(one(M % '1yell10'), low(who), .45)), W(one(M % 'yell10')), W(low(one('oga8/did-you-hear-that/*.ogg'), .8)), W(two(low(who), low(whe), .5))])

# ---- packing ----
GAP = int(.07 * SR); PAD = int(.06 * SR); MARK = int(.05 * SR)
def pack():
    os.makedirs(os.path.join(ROOT, 'assets/audio'), exist_ok=True); out = {}; tot = 0; rep = []
    for g, L in G.items():
        o = [np.zeros(MARK), np.r_[np.full(8, .9), np.full(8, -.9)], np.zeros(int(.25 * SR))]; pos = sum(map(len, o)); B = {}
        for bank, x, who, lp in L:
            x = np.nan_to_num(x - x.mean()); want = PHONE.get(bank)
            if want: x = carry(x, want)
            T = FIX.get(bank) or FIX.get('_'.join(bank.split('_')[:2])) or LV.get(TWIN.get(bank, bank)); s, l = loud(x); pk = np.abs(x).max()
            if not lp and T[0] / s > 1.2 * T[2] / pk: x = press(x, T[0] / (1.15 * T[2])); s, l = loud(x); pk = np.abs(x).max()
            if lp and bank in ('L_camp', 'L_torch') and T[1] / l > 1.2 * T[2] / pk: x = press(x, T[1] / (1.15 * T[2]), 1); s, l = loud(x); pk = np.abs(x).max()
            k = T[1] / l if lp else T[0] / s
            k = min(k, 1.2 * T[2] / pk); y = x / pk * .8; k *= pk / .8 * TRIM.get(bank, 1)
            if lp: y = np.r_[y[-PAD:], y, y[:PAD]]
            a = pos + (PAD if lp else 0); o += [y, np.zeros(GAP)]; pos += len(y) + GAP
            B.setdefault(bank, []).append([round(a / SR, 4), round(len(x) / SR, 4), round(float(k), 3)] + ([who] if who is not None else []))
            rep.append((g, bank, len(x) / SR, k * .8, s * k * .8 / pk))
        raw = np.concatenate(o + [np.zeros(SR // 10)]).astype(np.float32); f = 'assets/audio/%s.mp3' % g; br = {'woods': '56k', 'music': '32k', 'men': '64k', 'women': '64k', 'pale': '64k', 'skin': '48k', 'more': '56k', 'shrike': '64k', 'field': '56k', 'calls': '48k'}.get(g, '72k'); ar = ['-ar', '24000'] if g == 'music' else []
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *ar, '-c:a', 'libmp3lame', '-b:a', br, '-compression_level', '0', '-map_metadata', '-1', '-fflags', '+bitexact', os.path.join(ROOT, f)], input=raw.tobytes(), check=True)
        n = os.path.getsize(os.path.join(ROOT, f)); tot += n; out[g] = [n, '%08x' % zlib.crc32(open(os.path.join(ROOT, f), 'rb').read()), B]; print('%-7s %5.1f s %5d KB %3d clips' % (g, len(raw) / SR, n // 1024, len(L)))
    print('all %d KB' % (tot // 1024))
    P = os.path.join(ROOT, 'src/js/64a-audio-recdata.js'); L = {g: '  %s: [%d, "%s", %d, {\n' % (g, n, crc, {'music': 12000, 'skin': 12000, 'pale': 16000, 'more': 16000, 'shrike': 16000, 'field': 16000, 'calls': 16000}.get(g, 0)) + ''.join('    %s: %s,\n' % (b, re.sub(r'(?<!\d)0\.', '.', json.dumps(v, separators=(',', ':')))) for b, v in B.items()) + '  }],\n' for g, (n, crc, B) in out.items()}
    if len(sys.argv) > 2:                              # only some parts: a try-out, unless --write puts them in their places in the table
        if '--write' not in sys.argv: return
        old = open(P).read(); L = {**{m[1]: m[0] for m in re.finditer(r'^  (\w+): \[.*?^  \}\],\n', old, re.S | re.M)}, **L}
    js = '/* made by scripts/audio/bake.py: do not edit. Real recordings (who made them: assets/CREDITS.md): for each group its file\'s size and checksum (its version), the\n   rate to decode it at (0: the device\'s) and, for each sound, [start, length, level, whose voice] in seconds */\nconst AU_REC = {\n'
    open(P, 'w').write(js + ''.join(L.values()) + '};\n')

PARTS = [f for f in (voices, beast, steps, things, gear, winter, water, wild, woods, music, pale, skin, more, shrike, field, calls) if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]
for part in PARTS: part()
pack()

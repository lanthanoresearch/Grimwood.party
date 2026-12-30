#!/usr/bin/env python3
"""Cuts the game's real sounds out of public-domain (CC0) recordings.

  sh scripts/audio/fetch.sh /tmp/sounds && python3 -I scripts/audio/bake.py /tmp/sounds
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
FIX = {'heart_lub': [.1, .04, .9], 'heart_dub': [.09, .035, .8], 'L_crickets': [.3, .11, .9], 'L_katydid': [.1, .055, .9], 'mu_bed': [.2, .1, .9], 'mu_deep': [.12, .1, .9], 'mu_air': [.13, .06, .9], 'mu_note': [.2, .1, .9], 'mu_near': [.2, .12, .9], 'sting_big': [.26, .1, .9], 'gust': [.32, .15, .9], 'shot_far': [.157, .05, .9], 'br_in': [.24, .1, .8], 'br_out': [.24, .1, .8], 'br_hurt': [.2, .08, .8]}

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
        raw = np.concatenate(o + [np.zeros(SR // 10)]).astype(np.float32); f = 'assets/audio/%s.mp3' % g; br = {'woods': '56k', 'music': '32k', 'men': '64k', 'women': '64k'}.get(g, '72k'); ar = ['-ar', '24000'] if g == 'music' else []
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *ar, '-c:a', 'libmp3lame', '-b:a', br, '-compression_level', '0', '-map_metadata', '-1', '-fflags', '+bitexact', os.path.join(ROOT, f)], input=raw.tobytes(), check=True)
        n = os.path.getsize(os.path.join(ROOT, f)); tot += n; out[g] = [n, '%08x' % zlib.crc32(open(os.path.join(ROOT, f), 'rb').read()), B]; print('%-7s %5.1f s %5d KB %3d clips' % (g, len(raw) / SR, n // 1024, len(L)))
    print('all %d KB' % (tot // 1024))
    js = '/* made by scripts/audio/bake.py: do not edit. Real recordings (who made them: assets/CREDITS.md): for each group its file\'s size and checksum (its version), the\n   rate to decode it at (0: the device\'s) and, for each sound, [start, length, level, whose voice] in seconds */\nconst AU_REC = {\n'
    for g, (n, crc, B) in out.items(): js += '  %s: [%d, "%s", %d, {\n' % (g, n, crc, 12000 if g == 'music' else 0) + ''.join('    %s: %s,\n' % (b, re.sub(r'(?<!\d)0\.', '.', json.dumps(v, separators=(',', ':')))) for b, v in B.items()) + '  }],\n'
    if len(sys.argv) > 2: return                       # only some groups: a try-out, the table is not written
    open(os.path.join(ROOT, 'src/js/64a-audio-recdata.js'), 'w').write(js + '};\n')

PARTS = [f for f in (voices, beast, steps, things, gear, winter, water, wild, woods, music) if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]
for part in PARTS: part()
pack()

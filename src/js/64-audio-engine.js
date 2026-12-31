/* ===== Audio engine: the mixer, the room you are in, and every sound placed in 3D =====
   Signal flow
     voice: buffer -> gain -> low-pass (air + what is in the way) -> HRTF/equal-power panner -> bus.in
                            \-> send (falls off slower than the direct sound) -> bus.wet
     bus (sfx, voice, amb, bed, music): in -> talk -> duck -> volume (Settings, Audio) -> pre        wet -> volume -> env
     env: the reverbs of the places around you, crossfaded, + a slap echo off cliffs -> pre
     pre -> muffle (dazed, under water) -> AU.m (S.vol; 97-life mutes here) -> tone -> compressor -> limiter -> soft edge -> speakers
   Every sound of the game goes into exactly one bus, never into AU.m itself, so each slider of Settings, Audio (80c) has all of
   its kind and nothing else. For everything that makes its own sound (38c water, 55 modes, 96h phone ...):
     AU.x.sfx: steps, tools, blows, shots, the monster, buttons and notes; AU.x.amb: the woods (animals, thunder, a crack far off);
     AU.x.bed: what goes on and on in the woods (wind, rain, water, a fire); AU.x.mus: the music, the chord over the rim.
     AU.w: the same for what a sound sends to the echo. The bed and the music step back a little while somebody near you talks
     (auDuck, 96e); nothing that tells you something ever does.
   Other files: 64b-audio-rec (recordings), 65-audio-env (where you are, what is in the way, surfaces), 66-audio-amb
   (the night), 67-audio-body (breath, heart, daze), 68-audio-music, 69-audio-tick (sfx() and audioTick()). */

/* quality: phones get fewer voices, fewer HRTF panners, one shorter reverb and a lower rate for the recordings */
const AU_CFG = [
  { voices: 24, hrtf: 4, rays: 1, rooms: 1, irMax: 1.6, emit: 8, rate: 24000 },
  { voices: 56, hrtf: 16, rays: 3, rooms: 2, irMax: 3, emit: 16, rate: 32000 },
];
const auLow = () => Q === QUAL.low;
const auCfg = () => AU_CFG[auLow() ? 0 : 1];
/* the lab's sounds, brought to the loudness each had before this engine (loudest 60 ms, weighted for the ear): how far a
   noise is heard is part of the game's balance, so a better sound must not be a louder one */
const AU_LV = { L_camp: .95, L_canopy: .96, L_torch: .91, bird: .5, branchfall: 1.03, burstb: .96, caw: 1.04, chitter: 1.06, chop: .88, clang: 1.03, click: .83, clicks: .86, cloth: 1.07, club: 1.15, coyote: .97, crackb: 1.05, creak: .93, creakb: 1.06, crunch: .96, drip: 1.11, dry: .74, fall: 1.15, fburn: .95, fhiss: 1.14, flint: .33, foil: 1.15, fox: .96, fpop: 1.15, fthump: 1.11, gasp_f: 1.11, gogup: .68, groanw: .94, growl: 1.04, grunt_f: .91, grunt_m: 1.09, hurt_f: 1.06, hurt_m: 1.07, icec: .91, ignite: .88, latch: .94, leap: 1.15, leg: .51, lunge: 1.09, mbreath: .87, mg: 1.11, mgend: 1.03, mgslow: .91, mhm_f: .96, mhm_m: .94, mhurt: .89, mimic: .95, mstep_r: .8, mstep_w: .71, mu_low: 1.05, murm_f: 1.04, owl: 1.09, pant_f: .97, pant_m: .9, paper: 1.08, pchit: .92, pick: .88, pslash: .96, pstep: .94, ptongue: 1.05, rip: 1.04, rock_hit: 1.03, scream_f: 1.03, scream_m: .96, scuff: .48, shellin: .63, shiv: 1.04, shot_rev: 1.03, shout_m: .96, skdrag: 1.08, skgrowl: 1.05, skhum: .75, skhurt: .87, skpain: 1.15, skrattle: 1.15, skroar: .91, snap: .94, snap_big: .76, sniff: 1.05, snslump: 1.15, snuff: 1.04, sob_f: .97, sob_m: .97, step_dirt: 1.15, step_grass: .53, step_gravel: .87, step_ice: 1.03, step_leaves: 1.04, step_metal: .91, step_mud: .88, step_needles: 1.15, step_plank: 1.03, step_rock: 1.03, step_snow: .94, step_splash: .67, step_wade: .59, step_wood: 1.13, sting: 1.06, swish: .52, tap: .68, thud: 1.04, thunder: 1.15, treecreak: .94, uhuh_f: .84, uhuh_m: .86, whoosh: 1.09, wph: .94 };
/* bus: [the slider it follows (80c), how loud it is when that slider is at normal] */
const AU_BUS = { music: ['volMusic', .4], sfx: ['volSfx', 1], amb: ['volAmb', 1], bed: ['volAmb', 1], voice: ['volSfx', 1] };

function audioInit() {
  const awake = () => { if (typeof LIFE != 'undefined' && LIFE.muted && !LIFE.away && !document.hidden && typeof lifeUnmute == 'function') try { lifeUnmute() } catch (e) { } };
  const res = c => { if (c && c.state != 'running' && c.state != 'closed') try { const p = c.resume && c.resume(); p && p.catch && p.catch(() => { }) } catch (e) { } };
  if (AU.ctx) { res(AU.ctx); auVols(); auRecStart(); return }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try {
    const c = new C(); auBuild(c); res(c);
    awake();                                           // muted (away, or a lost focus) when the first tap came: it starts unmuted
    c.onstatechange = () => { if (c.state == 'running') awake() };   // and so does one that only starts running later
  } catch (e) { AU.ctx = null; return }
  auRecStart();
}
/* the sliders: at once */
function auVols() {
  if (!AU.bus) return; for (const k in AU_BUS) { const v = clamp(+(S[AU_BUS[k][0]] ?? 1) || 0, 0, 1.5), B = AU.bus[k]; if (B.v !== v) { B.v = v; B.vol.gain.value = B.wvol.gain.value = v } }
  if (!(typeof LIFE != 'undefined' && LIFE.muted)) AU.m.gain.value = S.vol;
}
/* somebody near you talks. k: 0 nobody .. 1 right beside you. 4.5 dB, softly in and more softly out */
function auDuck(k) {
  if (!AU.bus || k == AU.dk || k && abs(k - AU.dk) < .1) return; const t = AU.ctx.currentTime, g = pow(10, -4.5 * k / 20);
  for (const n of ['bed', 'music']) for (const q of [AU.bus[n].talk, AU.bus[n].wtalk]) q.gain.setTargetAtTime(g, t, k > AU.dk ? .12 : .5); AU.dk = k;
}
/* the end of the mixer. at: where the limiter starts (dB); back: undoes its fixed make-up gain, (full-scale level after
   it) ^ .6 by the Web Audio specification; knee and span: see auBuild */
const AU_LIM = { at: -2, back: pow(10, -2 * .95 / 20) ** .6, knee: .85, span: 6 };
const auEdge = x => { const a = abs(x), k = AU_LIM.knee, w = .13; return a <= k ? x : Math.sign(x) * (k + w * (a - k) / (a - k + w)) };
/* the whole graph on a context (the tests build it on an OfflineAudioContext) */
function auBuild(c) {
  AU.ctx = c; AU.vs = []; AU.em = new Map(); AU.mov = []; AU.slots = {}; AU.kept = []; AU.thr = new Map(); AU.tick = 0; AU.rayLeft = 0;
  const node = (k, o = {}) => { const n = c['create' + k](); for (const p in o) { if (n[p] && n[p].value !== undefined) n[p].value = o[p]; else n[p] = o[p] } return n };
  AU.node = node;
  const pre = AU.pre = node('Gain'), muff = AU.muff = node('BiquadFilter', { type: 'lowpass', frequency: 20000, Q: .4 }), m = AU.m = node('Gain', { gain: S.vol });
  /* a little off the very top: small speakers and earbuds turn it into hiss */
  const tone = node('BiquadFilter', { type: 'highshelf', frequency: 7000, gain: -2.5 });
  AU.k = tone;             // (55e-cold puts a filter between AU.m and this)
  const k = AU.comp = node('DynamicsCompressor', { threshold: -14, ratio: 4, attack: .004, release: .22 });
  /* a limiter: what the compressor lets through at the start of a roar or a shot is turned down before it reaches the
     ceiling, never cut off (cut-off tops are what makes loud sounds rasp). Browsers raise a compressor's output by a fixed
     amount that follows from its settings; AU_LIM.back takes that away again, so quiet sounds pass unchanged */
  const lim = AU.lim = node('DynamicsCompressor', { threshold: AU_LIM.at, knee: 0, ratio: 20, attack: .001, release: .12 }), back = node('Gain', { gain: AU_LIM.back / AU_LIM.span });
  /* the last few thousandths of a second bend softly. A shaper reads its input from -1 to 1 and cuts off the rest, so the
     signal is made AU_LIM.span times smaller in front of it and the curve covers all of that range: straight up to
     AU_LIM.knee, then flatter and flatter, but nowhere flat */
  const edge = AU.edge = node('WaveShaper'), K = 8193, cv = new Float32Array(K);
  for (let i = 0; i < K; i++) cv[i] = auEdge((i / (K - 1) * 2 - 1) * AU_LIM.span);
  edge.curve = cv;
  pre.connect(muff); muff.connect(m); m.connect(tone); tone.connect(k); k.connect(lim); lim.connect(back); back.connect(edge); edge.connect(c.destination);
  /* the places: reverbs (auRooms) and the slap echo of a cliff. AU.rv: where other files send what should echo */
  const env = AU.env = AU.rv = node('Gain'), envOut = AU.envOut = node('Gain');
  envOut.connect(pre);
  const es = AU.echoIn = node('Gain', { gain: 0 }), dl = AU.echoDl = c.createDelay(4), elp = node('BiquadFilter', { type: 'lowpass', frequency: 1800, Q: .5 }), efb = node('Gain', { gain: .28 }), epn = AU.echoPan = c.createStereoPanner ? c.createStereoPanner() : node('Gain');
  dl.delayTime.value = .5; env.connect(es); es.connect(dl); dl.connect(elp); elp.connect(efb); efb.connect(dl); elp.connect(epn); epn.connect(envOut);
  AU.bus = {}; AU.x = {}; AU.w = {}; AU.vg = {}; AU.vw = {}; AU.dk = 0;
  for (const b in AU_BUS) {
    const B = AU.bus[b] = { in: node('Gain'), talk: node('Gain'), duck: node('Gain', { gain: 1 }), vol: node('Gain'), wet: node('Gain'), wtalk: node('Gain'), wvol: node('Gain'), dk: 0, trim: AU_BUS[b][1] };
    B.in.connect(B.talk); B.talk.connect(B.duck); B.duck.connect(B.vol); B.vol.connect(pre); B.wet.connect(B.wtalk); B.wtalk.connect(B.wvol); B.wvol.connect(env);
    const n = b == 'music' ? 'mus' : b; AU.x[n] = B.in; AU.w[n] = B.wet; AU.vg[n] = B.vol; AU.vw[n] = B.wvol;
  }
  auVols();
  /* the ringing in your ears after a blow (two close tones that beat), past the muffling so it stays clear */
  const ring = AU.ring = node('Gain', { gain: 0 }); ring.connect(m);
  for (const f of [3870, 3925]) { const o = node('Oscillator', { type: 'sine', frequency: f }), g = node('Gain', { gain: .5 }); o.connect(g); g.connect(ring); o.start() }
  /* the browser loads its HRTF filters when the first such panner is made: now, not at the first sound */
  try { AU.hp = node('Panner', { panningModel: 'HRTF' }) } catch (e) { }
  for (const n in AU.raw) toBuf(n);
}

/* ---- reverb: every place's response is made ready once, one at a time while nothing hurries, then only faded ---- */
/* how loud each place answers (the responses all have the same energy) */
const AU_ROOMWET = { open: .5, dense: .45, field: .38, cliff: .66, barn: .8, cabin: .65 };
/* phones have two: outside and inside */
const auRoomOf = n => !auLow() ? n : n == 'barn' || n == 'cabin' ? 'cabin' : 'open';
/* the lab's response at the context's own rate (a convolver insists): the browser resamples it off the main thread */
function auIR(name, done) {
  const c = AU.ctx, a = AU.b['ir_' + name]; if (!a || !a[0]) return false;
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, len = min(a[0].duration, auCfg().irMax);
  let told = 0; const end = b => { if (told) return; told = 1; done(b) };   // (a device that cannot do it: that place has no echo, the others still get theirs)
  try {
    const o = new O(2, max(1, floor(len * c.sampleRate)), c.sampleRate), s = o.createBufferSource(), g = o.createGain();
    s.buffer = a[0]; g.gain.setValueAtTime(1, len * .8); g.gain.linearRampToValueAtTime(0, len); s.connect(g); g.connect(o.destination); s.start();
    o.oncomplete = e => end(e.renderedBuffer); const p = o.startRendering(); p && p.catch && p.catch(() => end(null));
  } catch (e) { setTimeout(end, 0, null) }
  return true;
}
/* w: {place: weight}. The strongest one or two are heard; the others are unplugged, so they cost nothing */
function auRooms(w, dt) {
  const c = AU.ctx, t = c.currentTime, W = {};
  for (const n in w) { const r = auRoomOf(n); W[r] = (W[r] || 0) + w[n] }
  const top = Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, auCfg().rooms), sum = top.reduce((s, e) => s + e[1], 0) || 1;
  /* get the next one ready: what is needed now first */
  if (!AU.irBusy && AU.ctx.state == 'running' | AU.offline) {
    const n = [...top.map(e => e[0]), 'open', 'cabin', ...(auLow() ? [] : ['dense', 'field', 'cliff', 'barn'])].find(n => !AU.slots[n]);
    if (n) AU.irBusy = auIR(n, b => {
      AU.irBusy = 0; if (AU.ctx !== c) return; const s = AU.slots[n] = { name: n, lvl: 0, g: AU.node('Gain', { gain: 0 }), in: AU.node('Gain'), on: 0, off: 0 };
      if (b) { s.cv = c.createConvolver(); s.cv.normalize = false; s.cv.buffer = b; s.in.connect(s.cv); s.cv.connect(s.g); s.g.connect(AU.envOut) }
    });
  }
  for (const n in AU.slots) {
    const s = AU.slots[n], e = top.find(e => e[0] == n), want = e ? e[1] / sum : 0;
    if (want && !s.on) { s.on = 1; AU.env.connect(s.in) }
    s.lvl = damp(s.lvl, want, 1.6, dt); s.off = want ? 0 : s.off + dt;
    if (s.on && s.off > 4) { s.on = 0; try { AU.env.disconnect(s.in) } catch (e) { } }
    if (s.on) s.g.gain.setTargetAtTime(s.lvl * AU_ROOMWET[n], t, .05);
  }
}

/* ---- voices ---- */
/* air and trunks take the highs first: the same curve as always (15 kHz close by, about 5 at 60 m) */
const auAir = d => clamp(15000 * exp(-d / 52), 420, 15000);
const auSetPos = (pn, p, t, tc) => { if (pn.positionX) { if (tc) { pn.positionX.setTargetAtTime(p[0], t, tc); pn.positionY.setTargetAtTime(p[1], t, tc); pn.positionZ.setTargetAtTime(p[2], t, tc) } else { pn.positionX.value = p[0]; pn.positionY.value = p[1]; pn.positionZ.value = p[2] } } else pn.setPosition(p[0], p[1], p[2]) };
/* how much is left of a sound at distance d (what the panner does with it) */
const auFall = (d, ref, roll) => pow(max(d, ref) / ref, -roll);
/* what is loud right beside you is pressed, as a film does it: a third of what goes over full scale. How far a sound carries
   does not change by it, only how hard it hits the ceiling when it is next to your ear */
const auNear = est => est > 1 ? pow(est, -.33) : 1;
/* one of a bank's sounds, not the same one twice in a row: the recordings when they are there, else the lab's.
   A recording is a piece of a longer buffer: {b, off, dur, k: level, w: whose voice}. who: only that person's */
const AU_LAST = {};
function auPick(name, who) {
  let a = AU.rec[name] || AU.b[name]; if (!a || !a.length) return null;
  if (who != null && a[0].w != null) { const n = a[a.length - 1].w + 1, v = (who * 7 + 1) % n; a = a.filter(q => q.w == v) }
  let i = floor(random() * a.length); if (a.length > 1 && a[i] === AU_LAST[name]) i = (i + 1) % a.length;
  return AU_LAST[name] = a[i];
}
/* play a sound.
   o: bus, pos ([x,y,z] or null for in your head), vol, rate, ref (distance at full volume), roll, send, pri (0..5),
      loop, off (start offset), delay (s), pan (-1..1, head-locked only), lp (extra low-pass), hrtf (false = never), raw (not pressed when close: a gun) */
function auPlay(clip, o) {
  const c = AU.ctx; if (!c || !clip) return null;
  const buf = clip.b || clip, off0 = clip.off || 0, dur = clip.dur || buf.duration, rate = o.rate || 1, bus = AU.bus[o.bus || 'sfx'], vol = (o.vol ?? 1) * (clip.k || 1) * bus.trim;
  const cfg = auCfg(), ear = AU.ear || [0, 0, 0], d = o.pos ? dist(o.pos, ear) : 0, ref = o.ref || 2, roll = o.roll ?? 1, est = vol * auFall(d, ref, roll);
  if (!o.loop && est < .002) return null;
  /* full: the quietest, least important one makes room, if this one matters more */
  let live = 0; for (const v of AU.vs) if (!v.dying && !(v.o.loop && !v.pn)) live++;   // (not one that is being cut off already, nor the wind, rain and music that play in your head: they cost next to nothing, and on a windy night they would leave a phone no room for steps and cries)
  if (live >= cfg.voices) {
    let w = null, ws = 1e9; for (const v of AU.vs) { if (v.o.loop || v.dying) continue; const s = (v.o.pri ?? 2) + v.est * 4; if (s < ws) { ws = s; w = v } }
    if (!w || ws > (o.pri ?? 2) + est * 4) return null;
    auStop(w, .03);
  }
  const t = c.currentTime + (o.delay || 0), s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf; s.playbackRate.value = rate;
  if (o.loop) { s.loop = true; if (clip.dur) { s.loopStart = off0; s.loopEnd = off0 + dur } }
  const near = o.loop || o.raw ? 1 : auNear(est); g.gain.value = vol * near; s.connect(g);
  const v = { s, g, o, est, vol, t0: t, end: o.loop ? 1e9 : t + dur / rate, pos: o.pos ? [...o.pos] : null, occ: 1, olp: 20000 };
  let out = g;
  if (o.pos) {
    const lp = v.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .3;
    const oc = auOccOf(o.pos, d); v.occ = oc.g; v.olp = oc.lp;
    lp.frequency.value = min(auAir(d), oc.lp, o.lp || 20000); g.gain.value = vol * oc.g * near;
    const pn = v.pn = c.createPanner(), hr = o.hrtf !== false && d < 60 && AU.vs.reduce((n, x) => n + (x.hr ? 1 : 0), 0) < cfg.hrtf;
    pn.panningModel = hr ? 'HRTF' : 'equalpower'; v.hr = hr;
    pn.distanceModel = 'exponential'; pn.refDistance = ref; pn.rolloffFactor = roll; pn.maxDistance = 1e4;
    auSetPos(pn, o.pos, 0); g.connect(lp); lp.connect(pn); out = pn;
  } else {
    if (o.lp) { const lp = v.lp = c.createBiquadFilter(); lp.type = o.ft || 'lowpass'; lp.Q.value = o.q || .5; lp.frequency.value = o.lp; out.connect(lp); out = lp }
    if (o.pan && c.createStereoPanner) { const p = v.sp = c.createStereoPanner(); p.pan.value = o.pan; out.connect(p); out = p }
  }
  out.connect(bus.in);
  /* the reverb send falls off with the square root of the distance, slower than the sound itself: what is far away
     arrives mostly as its echo in the trees */
  if (o.send !== 0) { const sg = v.sg = c.createGain(); v.wet = o.send ?? .35; sg.gain.value = v.wet * (o.pos ? sqrt(auFall(d, ref, roll)) : .4); g.connect(sg); sg.connect(bus.wet) }
  if (o.loop) s.start(t, off0 + (o.off || 0) * dur); else s.start(t, off0, dur);
  s.onended = () => auFree(v);
  AU.vs.push(v);
  return v;
}
/* a finished sound gives everything back at once, its HRTF filters too (about 100 KB each; the browser's garbage collector
   does not see them, and with ten sounds a second they used to pile up) */
function auFree(v) { const i = AU.vs.indexOf(v); if (i >= 0) AU.vs.splice(i, 1); if (v.hr) try { v.pn.panningModel = 'equalpower' } catch (e) { } for (const k of ['s', 'g', 'lp', 'pn', 'sp', 'sg']) if (v[k]) try { v[k].disconnect() } catch (e) { } }
function auStop(v, f = .05) { if (!v || v.dying) return; v.dying = 1; const t = AU.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, f / 3); v.end = min(v.end, t + f * 2); try { v.s.stop(t + f * 2) } catch (e) { } }
/* a browser that forgets to say that a sound has ended must not use up the places of the others */
function auSweep() { const t = AU.ctx.currentTime - 1; for (const v of [...AU.vs]) if (v.end < t) auFree(v) }
/* the same care for sounds other files make themselves (38c): they are ended when they pile up, and give their filters back.
   When the audio thread cannot keep up its clock falls behind, sounds end later and later, and each one still playing
   slows it further: then the oldest gives way */
const SFXMAX = 64;
function sfxKeep(s, pn) {
  const V = AU.kept || (AU.kept = []), v = { s, end() { const i = V.indexOf(v); if (i >= 0) V.splice(i, 1); if (pn && pn.panningModel == 'HRTF') pn.panningModel = 'equalpower' } };
  V.push(v); s.onended = v.end;
  if (V.length > SFXMAX) { const o = V[0]; try { o.s.stop(); o.s.disconnect() } catch (e) { } o.end() }
}
/* move a sound (what walks, or is carried, while it sounds) */
function auMove(v, p) { if (!v || !v.pn) return; v.pos = [...p]; auSetPos(v.pn, p, AU.ctx.currentTime, .04) }
/* a voice goes with whoever makes it: a roar lasts three seconds, and the creature is twenty metres on by then. It starts
   where the event said and settles on the body (the host's place for it and the one drawn here can differ a little) */
function auFollow(v, e, h) { v.fol = { id: e.id, h, d: dist(v.pos, e.pos) < 6 ? sub(v.pos, e.pos) : [0, h, 0] } }
function auFollows(dt) {
  for (const v of AU.vs) {
    const f = v.fol; if (!f || v.dying) continue;
    const e = auEnt(f.id); if (!e) { v.fol = null; continue }
    f.d = [damp(f.d[0], 0, 5, dt), damp(f.d[1], f.h, 5, dt), damp(f.d[2], 0, 5, dt)];
    const p = add(e.pos, f.d), m = dist(p, v.pos);
    if (m > 20) v.fol = null; else if (m > .02) auMove(v, p);     // (put somewhere else altogether: the sound stays)
    if ((AU.tick + f.id) % 4 == 0) auRefresh(v, .08);
  }
}
/* a sound's level, low-pass and send for where it is now and what is in the way */
function auRefresh(v, tc = .08) {
  if (!v.pn || v.dying) return; const t = AU.ctx.currentTime, d = dist(v.pos, AU.ear);
  v.lp.frequency.setTargetAtTime(min(auAir(d), v.olp, v.o.lp || 20000), t, tc);
  if (!v.o.loop) { v.est = v.vol * auFall(d, v.o.ref || 2, v.o.roll ?? 1); v.g.gain.setTargetAtTime(v.vol * v.occ * (v.o.raw ? 1 : auNear(v.est)), t, tc) }
  if (v.sg) v.sg.gain.setTargetAtTime(v.wet * sqrt(auFall(d, v.o.ref || 2, v.o.roll ?? 1)), t, tc);
}

/* ---- emitters: looping sounds that exist while something keeps asking for them (fires, wind, choruses) ---- */
/* call every tick: auEmit(key, bank, pos|null, vol, opts). What was not asked for this tick fades away */
function auEmit(key, bank, pos, vol, o = {}) {
  let e = AU.em.get(key); const a = AU.rec[bank] || AU.b[bank];
  /* the recording has come while the lab's loop plays: it fades out, the recording in */
  if (e && AU.rec[bank] && !e.rec && !e.swap && AU.tick - e.t0 > 60) { e.swap = 1; AU.em.delete(key); AU.em.set(key + '~' + AU.tick, e); e = null }
  if (!e) {
    if (!(vol >= .002) || !a || !a.length) return null;
    const v = auPlay(o.i != null ? a[o.i % a.length] : a[floor(random() * a.length)], { bus: 'bed', send: .3, pri: 3, ...o, pos, vol: 1, loop: 1, off: random() * .9 });
    if (!v) return null; v.k = v.vol; v.g.gain.value = 0;
    e = { v, key, rec: AU.rec[bank] ? 1 : 0, t0: AU.tick }; AU.em.set(key, e);
  }
  /* silent for now (no rain, no gust): it ends by itself after a few seconds, a phone has few places to give */
  if (!(vol >= .002)) return e;
  e.seen = AU.tick; e.want = vol;
  if (pos && e.v.pn && dist(pos, e.v.pos) > .05) auMove(e.v, pos);
  if (!pos && o.lp && e.v.lp && abs(o.lp - (e.lp || 0)) > 20) { e.lp = o.lp; e.v.lp.frequency.setTargetAtTime(o.lp, AU.ctx.currentTime, .3) }
  if (o.rate && abs(o.rate - (e.rate || 0)) > .01) { e.rate = o.rate; e.v.s.playbackRate.setTargetAtTime(o.rate, AU.ctx.currentTime, .5) }
  return e;
}
function auEmitEnd() {
  const t = AU.ctx.currentTime;
  for (const [k, e] of AU.em) {
    /* how loud it is at this distance is the panner's job; here only the level asked for, times what is in the way */
    const v = e.v, on = e.seen == AU.tick, g = (on ? e.want : 0) * v.k * v.occ;
    if (abs(g - (e.g ?? -1)) > .001 || !on && !e.gone) { e.g = g; v.g.gain.setTargetAtTime(g, t, on ? v.o.tc || .25 : .6) }
    if (v.pn && (AU.tick + (e.t0 & 15)) % 16 == 0) auRefresh(v, .3);
    if (on) e.gone = 0; else if (t - (e.gone || (e.gone = t)) > 3) { auStop(v, .1); AU.em.delete(k) }
  }
}
/* sounds that travel (a gust through the trees, a mosquito past your ear) */
function auMover(v, vel) { if (v) AU.mov.push({ v, vel }) }
function auMovers(dt) {
  if (!AU.mov.length) return; const t = AU.ctx.currentTime;
  AU.mov = AU.mov.filter(m => { if (t > m.v.end || m.v.dying) return false; auMove(m.v, madd(m.v.pos, m.vel, dt)); return true });
}

/* ---- loud, important things push the wind, the rain and the music down for a moment (never what tells you something) ---- */
function auPush(amt, hold = .6, buses = ['bed', 'music']) {
  const t = AU.ctx.currentTime;
  for (const k of buses) {
    const b = AU.bus[k]; if (b.dkT > t && b.dk >= amt) continue;
    b.dk = amt; b.dkT = t + hold; const g = b.duck.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(1 - amt, t, .025); g.setTargetAtTime(1, t + hold, .7);
  }
}

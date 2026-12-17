/* ===== Audio engine: the mixer, the room you are in, and every sound placed in 3D =====
   Signal flow
     voice: buffer -> gain -> low-pass (air + what is in the way) -> HRTF/equal-power panner -> bus.in
                            \-> send (falls off slower than the direct sound) -> bus.wet
     bus (sfx, voice, amb, music): in -> volume -> duck -> pre        wet -> volume -> env
     env: two convolvers (crossfaded between the reverbs of nearby places) + a slap echo off cliffs -> pre
     pre -> muffle (dazed, under water) -> master (S.vol) -> limiter -> soft clip -> speakers
     ear: the ringing after a blow, after the muffle, so it stays sharp
   Other files: 65-audio-env (where you are, what is in the way, surfaces), 66-audio-amb (the night),
   67-audio-body (breath, heart, daze), 68-audio-music, 69-audio-tick (sfx() and audioTick()). */

/* quality: phones get fewer voices, fewer HRTF panners, one convolver and shorter rooms */
const AU_CFG = [
  { voices: 22, hrtf: 3, rays: 2, conv: 1, irMax: 1.8, emit: 7 },
  { voices: 48, hrtf: 14, rays: 6, conv: 2, irMax: 5.2, emit: 14 },
];
const auCfg = () => AU_CFG[typeof Q != 'undefined' && typeof QUAL != 'undefined' && Q === QUAL.low ? 0 : 1];
/* settings, read defensively: the settings screen arrives in a later round */
const auVol = k => { const v = typeof S == 'object' && S ? S[k] : undefined; return typeof v == 'number' && isFinite(v) ? clamp(v, 0, 1.5) : { vol: .9, volMusic: .7, volSfx: 1, volAmb: .9, volVoice: 1 }[k] };
const AU_BUS = { music: 'volMusic', sfx: 'volSfx', amb: 'volAmb', voice: 'volVoice' };

function audioInit() {
  if (AU.ctx) { if (AU.ctx.state != 'running' && AU.ctx.resume) AU.ctx.resume().catch(() => { }); return }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { auBuild(new C({ latencyHint: 'interactive' })); if (AU.ctx.resume) AU.ctx.resume().catch(() => { }) } catch (e) { AU.ctx = null }
}
/* builds the whole graph on a context (the tests build it on an OfflineAudioContext) */
function auBuild(c) {
  AU.ctx = c; AU.vs = []; AU.em = new Map(); AU.mov = []; AU.busy = {}; AU.slots = []; AU.tick = 0;
  const node = (k, o = {}) => { const n = c['create' + k](); for (const p in o) { if (n[p] && n[p].value !== undefined) n[p].value = o[p]; else n[p] = o[p] } return n };
  AU.node = node;
  /* master: muffle -> volume -> limiter -> soft clip */
  const pre = AU.pre = node('Gain'), muff = AU.muff = node('BiquadFilter', { type: 'lowpass', frequency: 20000, Q: .4 }), m = AU.m = node('Gain', { gain: auVol('vol') });
  const lim = AU.lim = node('DynamicsCompressor', { threshold: -4, knee: 2, ratio: 20, attack: .002, release: .14 });
  const clip = node('WaveShaper'), K = 2048, cv = new Float32Array(K);
  for (let i = 0; i < K; i++) { const x = i / (K - 1) * 2 - 1, a = abs(x); cv[i] = a < .85 ? x : Math.sign(x) * (.85 + .15 * Math.tanh((a - .85) / .15)) }
  clip.curve = cv;
  pre.connect(muff); muff.connect(m); m.connect(lim); lim.connect(clip); clip.connect(c.destination);
  /* the environment: reverb slots and the cliff echo */
  const env = AU.env = node('Gain'), envOut = AU.envOut = node('Gain', { gain: 1 });
  envOut.connect(pre);
  const es = AU.echoIn = node('Gain', { gain: 0 }), dl = AU.echoDl = c.createDelay(4), elp = node('BiquadFilter', { type: 'lowpass', frequency: 1800, Q: .5 }), efb = AU.echoFb = node('Gain', { gain: .28 }), epn = AU.echoPan = c.createStereoPanner ? c.createStereoPanner() : node('Gain');
  dl.delayTime.value = .5; env.connect(es); es.connect(dl); dl.connect(elp); elp.connect(efb); efb.connect(dl); elp.connect(epn); epn.connect(envOut);
  /* buses */
  AU.bus = {};
  for (const k in AU_BUS) {
    const b = AU.bus[k] = { in: node('Gain'), vol: node('Gain', { gain: auVol(AU_BUS[k]) }), duck: node('Gain'), wet: node('Gain'), wvol: node('Gain', { gain: auVol(AU_BUS[k]) }), dk: 0 };
    b.in.connect(b.vol); b.vol.connect(b.duck); b.duck.connect(pre); b.wet.connect(b.wvol); b.wvol.connect(env);
  }
  /* the ringing in your ears: two close sines that beat, plus a thin band of noise */
  const ring = AU.ring = node('Gain', { gain: 0 }); ring.connect(m);
  for (const f of [3870, 3925]) { const o = node('Oscillator', { type: 'sine', frequency: f }); const g = node('Gain', { gain: .5 }); o.connect(g); g.connect(ring); o.start() }
  for (const n in AU.raw) toBuf(n);
}

/* ---- reverb: two convolver slots crossfaded toward the mix of places around you ---- */
function auIR(name) {
  const c = AU.ctx, a = AU.b[name]; if (!a || !a.length) return null;
  AU.irc = AU.irc || {}; const max = auCfg().irMax, k = name + max + c.sampleRate;
  if (AU.irc[k]) return AU.irc[k];
  /* resample the lab's 32 kHz response to the context rate (convolvers insist), trimmed for slow devices */
  const s = a[0], r = s.sampleRate / c.sampleRate, n = min(floor(s.length / r) - 2, floor(max * c.sampleRate)), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const x = s.getChannelData(min(ch, s.numberOfChannels - 1)), o = b.getChannelData(ch), tl = floor(n * .85);
    for (let j = 0; j < n; j++) { const q = j * r, i = floor(q); o[j] = (x[i] + (x[i + 1] - x[i]) * (q - i)) * (j > tl ? .5 + .5 * cos((j - tl) / (n - tl) * PI) : 1) }
  }
  return AU.irc[k] = b;
}
/* w: {room: weight}. Keeps the two strongest in the slots; a slot is only re-pointed once it has faded out */
function auRooms(w, dt) {
  const c = AU.ctx, N = auCfg().conv, t = c.currentTime;
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, N);
  const sum = top.reduce((s, e) => s + e[1], 0) || 1;
  for (let i = 0; i < AU.slots.length; i++) if (i >= N) { AU.slots[i].g.gain.setTargetAtTime(0, t, .3) }
  for (const [name] of top) {
    if (AU.slots.some(s => s.name == name)) continue;
    /* a free (silent) slot, or a new one */
    let s = AU.slots.find((s, i) => i < N && !top.some(e => e[0] == s.name) && s.lvl < .02);
    if (!s && AU.slots.length < N) { s = { g: AU.node('Gain', { gain: 0 }), lvl: 0 }; s.g.connect(AU.envOut); AU.slots.push(s) }
    if (!s) continue;
    const ir = auIR('ir_' + name); if (!ir) continue;
    if (s.cv) { try { AU.env.disconnect(s.cv) } catch (e) { } s.cv.disconnect() }
    s.cv = c.createConvolver(); s.cv.normalize = false; s.cv.buffer = ir; AU.env.connect(s.cv); s.cv.connect(s.g); s.name = name;
  }
  for (const s of AU.slots) {
    const e = top.find(e => e[0] == s.name), want = e ? e[1] / sum : 0;
    s.lvl = damp(s.lvl, want, 1.6, dt);
    s.g.gain.setTargetAtTime(s.lvl * (AU_ROOMWET[s.name] || 1), t, .05);
  }
}
/* how loud each place's reverb is (the responses are all unit energy) */
const AU_ROOMWET = { open: .55, dense: .5, field: .42, cliff: .75, barn: .95, cabin: .75 };

/* ---- voices ---- */
/* air takes the highs first: about 8 kHz left at 45 m, 2 kHz at 200 m */
const auAir = d => clamp(16000 / (1 + pow(max(0, d) / 45, 1.2)), 300, 16000);
const auSetPos = (pn, p, t, tc) => { if (pn.positionX) { if (tc) { pn.positionX.setTargetAtTime(p[0], t, tc); pn.positionY.setTargetAtTime(p[1], t, tc); pn.positionZ.setTargetAtTime(p[2], t, tc) } else { pn.positionX.value = p[0]; pn.positionY.value = p[1]; pn.positionZ.value = p[2] } } else pn.setPosition(p[0], p[1], p[2]) };
/* a buffer from a bank, at random (avoiding the one played last when there is a choice) */
function auPick(name) { const a = AU.b[name]; if (!a || !a.length) return null; let i = floor(random() * a.length); if (a.length > 1 && i == AU.last[name]) i = (i + 1) % a.length; AU.last[name] = i; return a[i] }
AU.last = {};
/* play a buffer.
   o: bus, pos ([x,y,z] or null for in your head), vol, rate, ref (distance at full volume), roll, send, pri (0..5),
      loop, off (start offset), delay (s), pan (-1..1, head-locked only), lp (extra low-pass), att (attack s), hrtf (false = never) */
function auPlay(buf, o) {
  const c = AU.ctx; if (!c || !buf) return null;
  const cfg = auCfg(), ear = AU.ear || [0, 0, 0], d = o.pos ? dist(o.pos, ear) : 0, ref = o.ref || 2, est = (o.vol || 1) * min(1, ref / max(ref, d));
  if (!o.loop && est < .0025) return null;
  /* voice limit: steal the quietest, least important one-shot if this one matters more */
  if (AU.vs.length >= cfg.voices) {
    let w = null, ws = 1e9; for (const v of AU.vs) { if (v.o.loop || v.dying) continue; const s = (v.o.pri ?? 2) + 1 + v.est * 4; if (s < ws) { ws = s; w = v } }
    if (!w || ws > (o.pri ?? 2) + 1 + est * 4) return null;
    auStop(w, .03);
  }
  const t = c.currentTime + (o.delay || 0), s = c.createBufferSource();
  s.buffer = buf; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1;
  const g = c.createGain(), vol = o.vol ?? 1;
  if (o.att) { g.gain.setValueAtTime(0, c.currentTime); g.gain.setTargetAtTime(vol, t, o.att) } else g.gain.value = vol;
  s.connect(g);
  const v = { s, g, o, est, vol, t0: t, end: o.loop ? 1e9 : t + buf.duration / (o.rate || 1), pos: o.pos ? [...o.pos] : null, occ: 1, olp: 20000 };
  const bus = AU.bus[o.bus || 'sfx'];
  let out = g;
  if (o.pos) {
    const lp = v.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .5;
    const oc = auOccOf(o.pos); v.occ = oc.g; v.olp = oc.lp;
    lp.frequency.value = min(auAir(d), oc.lp, o.lp || 20000); g.gain.value = o.att ? 0 : vol * oc.g;
    const pn = v.pn = c.createPanner();
    const hr = o.hrtf !== false && d < 45 && AU.vs.filter(x => x.hr).length < cfg.hrtf;
    pn.panningModel = hr ? 'HRTF' : 'equalpower'; v.hr = hr;
    pn.distanceModel = 'inverse'; pn.refDistance = ref; pn.rolloffFactor = o.roll ?? 1; pn.maxDistance = 1e4;
    auSetPos(pn, o.pos, 0);
    g.connect(lp); lp.connect(pn); out = pn;
  } else {
    /* in your head: optional low-pass, optional stereo position */
    if (o.lp) { const lp = v.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .5; lp.frequency.value = o.lp; out.connect(lp); out = lp }
    if (o.pan && c.createStereoPanner) { const p = v.sp = c.createStereoPanner(); p.pan.value = o.pan; out.connect(p); out = p }
  }
  out.connect(bus.in);
  /* the reverb send falls off with the square root of distance, slower than the direct sound,
     so far things arrive mostly as their echo in the trees */
  if (o.send !== 0 && o.bus != 'music') { const sg = v.sg = c.createGain(); sg.gain.value = (o.send ?? .5) * (o.pos ? sqrt(min(1, ref / max(ref, d))) * (o.att ? 1 : v.occ) : .5); g.connect(sg); sg.connect(bus.wet) }
  s.start(t, o.off || 0);
  s.onended = () => auFree(v);
  AU.vs.push(v);
  return v;
}
function auFree(v) { const i = AU.vs.indexOf(v); if (i >= 0) AU.vs.splice(i, 1); try { v.s.disconnect(); v.g.disconnect(); v.lp && v.lp.disconnect(); v.pn && v.pn.disconnect(); v.sp && v.sp.disconnect(); v.sg && v.sg.disconnect() } catch (e) { } }
function auStop(v, f = .05) { if (!v || v.dying) return; v.dying = 1; const t = AU.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, f / 3); try { v.s.stop(t + f * 2) } catch (e) { } }
/* move a voice (things that walk, or are carried, while they sound) */
function auMove(v, p) { if (!v || !v.pn) return; v.pos = [...p]; auSetPos(v.pn, p, AU.ctx.currentTime, .04) }
/* a voice's level, low-pass and send for its current distance and occlusion */
function auRefresh(v, tc = .08) {
  if (!v.pn || v.dying) return; const c = AU.ctx, t = c.currentTime, d = dist(v.pos, AU.ear);
  v.lp.frequency.setTargetAtTime(min(auAir(d), v.olp, v.o.lp || 20000), t, tc);
  if (!v.o.loop) v.g.gain.setTargetAtTime(v.vol * v.occ, t, tc);
  if (v.sg) v.sg.gain.setTargetAtTime((v.o.send ?? .5) * sqrt(min(1, (v.o.ref || 2) / max(v.o.ref || 2, d))) * v.occ, t, tc);
}

/* ---- emitters: looping sounds that exist while something keeps asking for them (fires, water, choruses) ---- */
/* call every tick: auEmit(key, bank, pos|null, vol, opts). Whatever was not asked for this tick fades away */
function auEmit(key, bank, pos, vol, o = {}) {
  let e = AU.em.get(key);
  if (!e) {
    if (vol < .002) return null;
    const a = AU.b[bank]; if (!a || !a.length) return null;
    const buf = a[o.i != null ? o.i % a.length : floor(random() * a.length)];
    const v = auPlay(buf, { bus: 'amb', send: .4, ...o, pos, vol: 0, loop: 1, off: random() * buf.duration * .9, att: 0 });
    if (!v) return null;
    e = { v, vol: 0, key }; AU.em.set(key, e);
  }
  e.seen = AU.tick; e.want = vol;
  if (pos && e.v.pn) { const moved = !e.v.pos || dist(pos, e.v.pos) > .05; if (moved) auMove(e.v, pos) }
  if (!pos && o.lp && e.v.lp && abs(o.lp - (e.lp || 0)) > 20) { e.lp = o.lp; e.v.lp.frequency.setTargetAtTime(o.lp, AU.ctx.currentTime, .3) }
  return e;
}
function auEmitEnd(dt) {
  const t = AU.ctx.currentTime;
  for (const [k, e] of AU.em) {
    const want = e.seen == AU.tick ? e.want : 0, v = e.v;
    e.vol = want;
    /* loudness from distance is the panner's job; here only the level we were asked for, times what is in the way */
    const g = want * (v.pn ? v.occ : 1);
    v.g.gain.setTargetAtTime(g, t, e.seen == AU.tick ? (v.o.tc || .25) : .6);
    if (v.pn && AU.tick % 15 == 0) auRefresh(v, .3);
    if (e.seen != AU.tick && t - (e.gone || (e.gone = t)) > 2.5) { auStop(v, .1); AU.em.delete(k) }
    else if (e.seen == AU.tick) e.gone = 0;
  }
}
/* one-shots that travel (a gust moving through the trees, a mosquito passing your ear) */
function auMover(v, vel) { if (v) AU.mov.push({ v, vel }) }
function auMovers(dt) {
  const t = AU.ctx.currentTime;
  AU.mov = AU.mov.filter(m => { if (t > m.v.end || m.v.dying) return false; auMove(m.v, madd(m.v.pos, m.vel, dt)); return true });
}

/* ---- ducking: loud, important things push the night and the music down for a moment ---- */
function auDuck(amt, hold = .6, buses = ['amb', 'music']) {
  const c = AU.ctx; if (!c) return; const t = c.currentTime;
  for (const k of buses) {
    const b = AU.bus[k]; if (!b) continue;
    const a = k == 'sfx' ? amt * .4 : amt;
    if (b.dkT > t && b.dk >= a) continue;
    b.dk = a; b.dkT = t + hold;
    b.duck.gain.cancelScheduledValues(t); b.duck.gain.setTargetAtTime(1 - a, t, .025); b.duck.gain.setTargetAtTime(1, t + hold, .7);
  }
}

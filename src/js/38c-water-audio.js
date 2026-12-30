/* ===== The sound of the water =====
   Rivers, creeks, ponds and falls are heard where they are: a few positional loops (rapids and falls roar, running
   water babbles, still water laps) follow the nearest audible water from waterFlowSources(), and the water events
   (WATER_EV: splash, wade, swim, plunge, gasp, bubbles) play as one-shots where they happened.
   They are recordings of real water (64a-audio-recdata, group 'water': wa_flow, wa_rapids, wa_lap, wa_splash ...). Until
   those are there, or if they never come, the sounds made here play: shaped noise and bubbles, built once in small pieces
   after the audio context exists. They go out by the game's two ways for them (64-audio-engine AU.x.bed, AU.x.sfx).
   Hook: waterAudioTick(ear) is called once per rendered frame from waterPass (38-water-pass). */

const WAU = { ready: 0, buf: {}, voices: [], bus: null, t: 0 };

/* ---- synthesis (32 kHz mono Float32Arrays) ---- */
const WSR = 32000;
function wauNoise(n, seed) {
  /* pink-ish noise (Paul Kellet's filter) from a seeded generator */
  const o = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, x = (seed * 2654435761) >>> 0 || 1;
  for (let i = 0; i < n; i++) {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;                    /* xorshift: fast and seeded */
    const w = (x >>> 0) / 2147483648 - 1;
    b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
    b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
    o[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
  }
  return o;
}
/* a resonant band-pass (state-variable filter) over x, centre frequency f(i) in Hz, resonance q */
function wauBand(x, f, q) {
  const o = new Float32Array(x.length), fn = typeof f == 'function'; let lo = 0, bp = 0, g = 0;
  for (let i = 0; i < x.length; i++) {
    if (!(i & 63)) g = 2 * sin(PI * min(.24, (fn ? f(i) : f) / WSR));    /* (a sweep moves slowly: retune every 2 ms) */
    const hp = x[i] - lo - bp / q; bp += g * hp; lo += g * bp; o[i] = bp;
  }
  return o;
}
function wauLow(x, f) { const o = new Float32Array(x.length), a = 1 - Math.exp(-TAU * f / WSR); let y = 0; for (let i = 0; i < x.length; i++) { y += (x[i] - y) * a; o[i] = y } return o }
function wauNorm(x, peak) { let m = 1e-6; for (const v of x) m = max(m, abs(v)); const k = peak / m; for (let i = 0; i < x.length; i++) x[i] *= k; return x }
/* a loop that joins seamlessly: the last half second is crossfaded into the start */
function wauLoop(x) {
  const F = floor(WSR * .5), n = x.length - F, o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = x[i];
  for (let i = 0; i < F; i++) { const t = i / F; o[i] = x[i] * sqrt(t) + x[n + i] * sqrt(1 - t) }
  return o;
}
/* a water drop or bubble: a short sine whose pitch rises as the bubble resonates and closes */
function wauBlip(o, at, f0, amp, dur) {
  const n = floor(dur * WSR); let c = 1, s = 0, ca = 1, sa = 0, e = 1;
  const de = Math.exp(-5 / n);
  for (let i = 0; i < n && at + i < o.length; i++) {
    if (!(i & 15)) { const t = i / n, w = TAU * f0 * (1 + 1.4 * t * t) / WSR; ca = cos(w); sa = sin(w) }
    const c2 = c * ca - s * sa; s = s * ca + c * sa; c = c2;          /* the phasor turns by the current pitch */
    o[at + i] += s * amp * e * min(1, i / 30); e *= de;
  }
}
/* built a piece per frame (a generator), so starting the sound never stalls a frame */
function* wauBuild() {
  const R = rng(9137), B = WAU.buf, len = WSR * 4.5;
  /* running water: a soft wash plus a steady babble of little bubbles and drops */
  {
    const x = wauLow(wauNoise(len, 11), 1800); yield;
    const y = wauBand(wauNoise(len, 12), 650, 1.2); yield;
    for (let i = 0; i < len; i++) x[i] = x[i] * .6 + y[i] * .5;
    for (let k = 0; k < 130; k++) wauBlip(x, floor(R() * len), 380 + R() * R() * 1600, .05 + R() * .1, .02 + R() * .05);
    B.flow = wauLoop(wauNorm(x, .5));
  }
  yield;
  /* rapids and falls: a broad roar with a low rumble under it, surging slowly */
  {
    const lo = wauLow(wauNoise(len, 22), 180); yield;
    const m = wauLow(wauNoise(len, 21), 2600); yield;
    let sg = 1;
    for (let i = 0; i < len; i++) { if (!(i & 63)) { const t = i / WSR; sg = .8 + .2 * sin(t * 1.7 + sin(t * .61) * 2) } m[i] = (m[i] * .8 + lo[i] * 2.2) * sg }
    yield;
    for (let k = 0; k < 160; k++) wauBlip(m, floor(R() * len), 500 + R() * 2500, .04 + R() * .05, .015 + R() * .03);
    B.rapids = wauLoop(wauNorm(m, .55));
  }
  yield;
  /* still water lapping at the shore: slow, soft wavelets */
  {
    const x = wauBand(wauNoise(len, 31), 420, .9); yield;
    let t = 0; const env = new Float32Array(len);
    while (t < len) { const d = floor(WSR * (.9 + R() * 1.6)), a = .3 + R() * .7; for (let i = 0; i < d && t + i < len; i++) { const u = i / d; env[t + i] = a * sin(PI * u) ** 2 * (u < .35 ? 1 : Math.exp(-(u - .35) * 3)) } t += d }
    for (let i = 0; i < len; i++) x[i] *= env[i];
    for (let k = 0; k < 40; k++) wauBlip(x, floor(R() * len), 300 + R() * 700, .03 + R() * .04, .03 + R() * .04);
    B.lap = wauLoop(wauNorm(x, .4));
  }
  yield;
  /* one-shots: splashes of three sizes, wading sloshes, swim strokes, a plunge, bubbles */
  const shot = (dur, seed, f, body, blips) => {
    const n = floor(WSR * dur), R2 = rng(seed), x = wauNoise(n, seed);
    const y = wauBand(x, i => f * (1 - .55 * i / n), 1.4), o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / n; o[i] = y[i] * Math.exp(-t * body) * min(1, i / 60) }
    for (let k = 0; k < blips; k++) { const at = floor(n * (.05 + .8 * R2() * R2())); wauBlip(o, at, 500 + R2() * 1800, .05 + R2() * .12, .02 + R2() * .05) }
    return wauNorm(o, .7);
  };
  B.splash = [shot(.7, 41, 1400, 6, 16)]; yield;
  B.splash.push(shot(.9, 42, 1100, 5, 22)); yield;
  B.splash.push(shot(1.3, 43, 800, 4, 30));
  yield;
  yield;
  B.wade = [shot(.45, 51, 900, 7, 6), shot(.5, 52, 1000, 7, 8), shot(.4, 53, 800, 8, 5)];
  B.swim = [shot(.6, 61, 700, 6, 10), shot(.6, 62, 650, 6, 12)];
  B.plunge = [(() => { const a = shot(1.6, 71, 500, 3, 40), lo = wauLow(wauNoise(a.length, 72), 120); for (let i = 0; i < a.length; i++) a[i] += lo[i] * 3 * Math.exp(-i / WSR * 4); return wauNorm(a, .8) })()];
  B.bubbles = [(() => { const n = WSR * 1.2, o = new Float32Array(n); for (let k = 0; k < 18; k++) wauBlip(o, floor(R() * n * .8), 250 + R() * 700, .2 + R() * .3, .03 + R() * .06); return wauNorm(o, .6) })()];
}
function wauToBuf(c, x) { const b = c.createBuffer(1, x.length, WSR); b.getChannelData(0).set(x); return b }

/* ---- playback ---- */
/* HRTF only for one-shots close by: the loops stand for a whole stretch of river (a broad source, no point to place
   precisely), and every HRTF panner costs a convolver (memory and audio-thread time, phones above all) */
function wauPanner(c, ref, roll, hrtf) {
  const p = c.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 400;
  return p;
}
function wauSetPos(p, x, y, z, c) {
  if (p.positionX) { const t = c.currentTime; p.positionX.setTargetAtTime(x, t, .15); p.positionY.setTargetAtTime(y, t, .15); p.positionZ.setTargetAtTime(z, t, .15) }
  else p.setPosition(x, y, z);
}
function wauInit(c) {
  const B = x => x instanceof Float32Array ? wauToBuf(c, x) : x;
  for (const k in WAU.buf) WAU.buf[k] = Array.isArray(WAU.buf[k]) ? WAU.buf[k].map(B) : B(WAU.buf[k]);
  WAU.voices = []; WAU.rec = wauRecs();
  /* two ways out (64-audio-engine): the water itself belongs to the woods; somebody wading, swimming or falling in is a
     sound of the game. A low-pass muffles both while the listener's head is under water */
  const way = to => { const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = .5; g.connect(lp); lp.connect(to); return {g, lp} };
  WAU.ways = [way(AU.x.bed), way(AU.x.sfx)]; WAU.bus = WAU.ways[0].g; WAU.ev = WAU.ways[1].g;
  /* loop voices: two for rushing water, two for running water, one for lapping */
  for (const kind of ['rapids', 'rapids', 'flow', 'flow', 'lap']) {
    const p = wauPanner(c, kind == 'rapids' ? 9 : kind == 'flow' ? 4 : 2.5, kind == 'rapids' ? .9 : 1.1);
    p.connect(WAU.bus); WAU.voices.push({ kind, p, x: null, i: WAU.voices.length, ...wauLoopSrc(c, kind, WAU.voices.length, p) });
  }
  WAU.ready = 1;
}
/* are the recordings there? */
const wauRecs = () => !!AU.rec.wa_flow;
/* one of the loops, silent so far: {s source, g gain, k level of the recording} */
function wauLoopSrc(c, kind, i, p) {
  const R = AU.rec['wa_' + kind], q = R && R[i % R.length], s = c.createBufferSource(), g = c.createGain(), len = q ? q.dur : WAU.buf[kind].duration, off = q ? q.off : 0;
  s.buffer = q ? q.b : WAU.buf[kind]; s.loop = true; s.loopStart = off; if (q) s.loopEnd = off + len;
  s.playbackRate.value = q ? .96 + random() * .08 : .92 + random() * .16; g.gain.value = 0;
  s.connect(g); g.connect(p); s.start(c.currentTime + random() * .05, off + random() * len * .95);
  return { s, g, k: q ? q.k : 1 };
}
/* the recordings have come while the sounds made here play: the one fades into the other, then the made ones are let go */
function wauSwap(c) {
  WAU.rec = true; const t = c.currentTime;
  for (const v of WAU.voices) { v.g.gain.setTargetAtTime(0, t, .5); const s = v.s, g = v.g; s.onended = () => g.disconnect(); s.stop(t + 3); Object.assign(v, wauLoopSrc(c, v.kind, v.i, v.p)) }
  WAU.buf = {}; WAU.t = 0;
}
function wauOne(c, name, x, y, z, vol, ref = 2, d = 0) {
  const q = AU.rec['wa_' + name] ? auPick('wa_' + name) : null, L = WAU.buf[name]; if (!q && !L || vol < .01) return;
  const s = c.createBufferSource(); s.buffer = q ? q.b : L[floor(random() * L.length)]; s.playbackRate.value = .88 + random() * .26;
  const g = c.createGain(); g.gain.value = vol * (q ? q.k : 1);
  const p = wauPanner(c, ref, 1.2, d < 20); wauSetPos(p, x, y, z, c);
  s.connect(g); g.connect(p); p.connect(WAU.ev); q ? s.start(0, q.off, q.dur) : s.start(); sfxKeep(s, p);
}
function waterAudioTick(ear) {
  const c = typeof AU != 'undefined' && AU.ctx;
  if (!c || c.state != 'running' || !AU.m || typeof waterFlowSources != 'function') { WATER_EV.length = min(WATER_EV.length, 32); return }
  if (!WAU.ready) {
    try { if (wauRecs()) wauInit(c); else { WAU.gen = WAU.gen || wauBuild(); if (WAU.gen.next().done) wauInit(c) } } catch (e) { WAU.ready = -1 }
    /* (events wait while the sounds are being made: the newest few are played once they are ready) */
    if (WATER_EV.length > 24) WATER_EV.splice(0, WATER_EV.length - 24);
    return;
  }
  if (WAU.ready < 0) return;
  if (!WAU.rec && wauRecs()) wauSwap(c);
  /* (the volumes apply on the two ways out; the menus are silent) */
  const amb = G.phase == 'menu' ? 0 : 1, sfxv = 1, now = c.currentTime;
  /* head under water: everything heard through the water is muffled and dull */
  const un = max(typeof waterCamUnder == 'function' && waterCamUnder() > .05 ? 1 : 0, typeof G != 'undefined' && G.me ? G.me.under || 0 : 0);
  if (WAU.ways && abs((WAU.un ?? 0) - un) > .01) { WAU.un = un; for (const w of WAU.ways) { w.lp.frequency.setTargetAtTime(un > .5 ? 380 : 20000, now, .08); w.g.gain.setTargetAtTime(un > .5 ? .7 : 1, now, .08) } }
  /* the loops follow the nearest audible water of their kind (refreshed a few times a second) */
  if (now - WAU.t > .25) {
    WAU.t = now;
    const src = waterFlowSources(ear[0], ear[2], 150), used = new Set();
    for (const v of WAU.voices) {
      let best = null;
      for (const q of src) if (!used.has(q) && (q.kind == v.kind || v.kind == 'flow' && q.kind == 'rapids' && q.d < 30)) { best = q; break }
      if (best) used.add(best);
      const want = best ? (v.kind == 'rapids' ? .9 : v.kind == 'flow' ? .55 : .35) * clamp(best.s * 1.6, .15, 1) * amb * v.k : 0;
      if (best) { if (v.x == null || v.g.gain.value < .01) { v.p.positionX ? (v.p.positionX.value = best.x, v.p.positionY.value = best.y + .2, v.p.positionZ.value = best.z) : v.p.setPosition(best.x, best.y + .2, best.z) } else wauSetPos(v.p, best.x, best.y + .2, best.z, c); v.x = best.x }
      v.g.gain.setTargetAtTime(want, now, .6);
    }
  }
  /* the events, where they happened (only those near enough to hear) */
  for (const e of WATER_EV.splice(0, WATER_EV.length)) {
    const d = hypot(e.x - ear[0], e.z - ear[2]); if (d > 90) continue;
    const s = clamp(e.s ?? .5, 0, 3);
    if (e.t == 'splash') wauOne(c, 'splash', e.x, e.y, e.z, min(1.4, .25 + s * .5) * sfxv, 2 + s * 2, d);
    else if (e.t == 'wade') wauOne(c, 'wade', e.x, e.y, e.z, (.15 + s * .5) * sfxv, 1.5, d);
    else if (e.t == 'swim') wauOne(c, 'swim', e.x, e.y, e.z, (.2 + s * .4) * sfxv, 1.5, d);
    else if (e.t == 'plunge') wauOne(c, 'plunge', e.x, e.y, e.z, (.6 + s * .6) * sfxv, 4, d);
    else if (e.t == 'bubbles') wauOne(c, 'bubbles', e.x, e.y, e.z, (.2 + s * .4) * sfxv, 1.2, d);
    else if (e.t == 'gasp' && typeof sfx == 'function') sfx('gasp', [e.x, e.y, e.z], clamp(.5 + s * .5, .3, 1));
  }
}

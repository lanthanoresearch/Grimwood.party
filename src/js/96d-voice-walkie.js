/* ===== The walkie-talkie's voice (owner message 371; docs/work/walkie.md) =====
   Two living people who both have one clipped on (e.pk.walkie, 39o) hear each other from far off, in a night. It is the same voice that
   comes in anyway (96e: straight, or through the server): here it gets a second way to the ears, thin and crackling, from your
   own chest and not from where they stand. Close by there is only the plain voice.
   - vwQ      how well it gets through between two places, 1 clear .. 0 nothing: how far, the hills between, low ground, walls.
              The same for both of them. Some heights of the land, for each person once a second.
   - vwStep   near or far, for one person, every tick (96e vTick): how much of them is heard over the walkie-talkie now (P.wk 0..1)
   - vwCore   the sound itself, on the audio thread: a thin band, a little crushed, crackle under the words, words that drop out
              where it is bad, a click and a breath of hiss as they start and stop. Silence in, silence out.
   scripts/test-walkie.mjs measures all of it. */
const VW = {R: 400 /* metres: ten times a voice */, near: .46, far: .34 /* the plain voice's loudness (voiceNear, walls and all) over and under which it changes: about 16 and 24 m in the open */, fade: .35, vol: .8};
const vwHas = e => !!(e && !e.mon && alive(e) && e.pk && e.pk.walkie);

/* how a place takes and gives: low between higher ground, or shut in */
function vwPlace(p) {
  let m = 0; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; m += terrainH(p[0] + cos(a) * 55, p[2] + sin(a) * 55) } m = m / 6 - p[1];
  const w = vPlace(p), tin = typeof SILOS != 'undefined' && SILOS.some(s => hypot(s.x - p[0], s.z - p[2]) < 3.2 && p[1] < s.y + SILO.H);
  return .42 * smooth(1.5, 11, m) + (w == 'cave' ? .6 : tin ? .35 : w == 'room' ? .08 : 0);
}
function vwQ(a, b) {
  const D = hypot(b[0] - a[0], b[2] - a[2]); if (D >= VW.R * 1.1) return 0;
  /* the highest the land stands over the straight line between their heads */
  let hill = 0; const n = clamp(ceil(D / 30), 3, 13); for (let i = 1; i < n; i++) { const t = i / n; hill = max(hill, terrainH(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t) - a[1] - (b[1] - a[1]) * t) }
  const loss = .1 * (D / VW.R) + .88 * smooth(VW.R * .45, VW.R * 1.08, D) + (.55 * smooth(0, 13, hill) + vwPlace(a) + vwPlace(b)) * smooth(15, 110, D);
  return clamp(1 - loss);
}
const vwPos = e => [e.pos[0], e.pos[1] + 1.4, e.pos[2]];
/* does my voice go out to them over it (96e vSendOne)? */
const vwSends = P => { const a = vEnt(Net.id), b = vEnt(P.id); return vwHas(a) && vwHas(b) && vwQof(P, a, b) > .02 };
/* looked at again once a second, each at a moment of their own */
function vwQof(P, a, b) {
  const now = Date.now(); if (P.wq == null || now > P.wqT) { P.wq = vwQ(vwPos(a), vwPos(b)); P.wqT = now + 850 + Math.random() * 300 }
  return P.wq;
}
/* g: how loud their plain voice is here (before anybody's sliders). Gives how much of them comes over the walkie-talkie, 0..1 */
function vwStep(P, r, g) {
  const e = vEnt(P.id), on = r == 'near' && vwHas(G.me) && vwHas(e), now = VC.ctx.currentTime, dt = clamp(now - (P.wkT ?? now), 0, .2); P.wkT = now;
  if (on) {
    const q = vwQof(P, G.me, e); P.wqs = P.wqs == null || !P.wk ? q : P.wqs + (q - P.wqs) * Math.min(1, dt * 2.5);
    /* (nobody is worse off for having one: where it hardly gets through and the plain voice still does, that one stays) */
    if (now - (P.farT ?? -9) > .7) { const f = g < (P.far ? VW.near : VW.far) && q > .02 && q > g * (P.far ? .7 : 1.1); if (f != !!P.far) { P.far = f; P.farT = now } }
  } else P.far = false;
  P.wk = clamp((P.wk || 0) + (P.far ? 1 : on ? -1 : -3) * dt / VW.fade);
  if (P.wk > 0) { P.wkAt = now; vwOn(P) } else if (P.wn && now - P.wkAt > 8) vwOff(P);
  return P.wk;
}
/* where the one takes over from the other it is no louder than the plain voice was there, and at its full strength once that is
   nearly gone (some 50 m in the open): walking apart, nobody suddenly shouts */
const vwEase = g => .42 + .58 * (1 - smooth(.09, VW.near, g));
/* its way to the ears: behind the leveller, past distance, walls and direction, to where all the voices go */
function vwOn(P) {
  const c = VC.ctx, q = Math.round((P.wqs || 0) * 50) / 50;
  if (!P.wn) {
    let n; const seed = Math.random() * 1e9 | 0;
    if (VC.wOk) try { n = new AudioWorkletNode(c, 'gw-walkie', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: {q, seed}}); n.set = q => n.port.postMessage({q}); n.end = () => n.port.postMessage({end: 1}) } catch (e) { n = null }
    if (!n) {   // no AudioWorklet: the same sums on the page
      const C = new (vwCore())(c.sampleRate, seed); C.q = q; n = c.createScriptProcessor(1024, 1, 1); n.onaudioprocess = e => C.run(e.inputBuffer.getChannelData(0), e.outputBuffer.getChannelData(0)); n.set = q => { C.q = q }; n.end = () => { n.onaudioprocess = null };
    }
    P.wn = n; P.wnQ = q; P.wv = c.createGain(); P.wv.gain.value = 0; n.connect(P.wv); P.wv.connect(VC.bus); P.lev.connect(n);
  } else if (q != P.wnQ) { P.wnQ = q; P.wn.set(q) }
}
function vwOff(P) { const n = P.wn; if (!n) return; P.wn = null; try { P.lev.disconnect(n) } catch (e) {} try { n.disconnect(); P.wv.disconnect() } catch (e) {} n.end() }

function vwCore() {
  const lim = (x, a, b) => x < a ? a : x > b ? b : x;
  return class {
    constructor(sr, seed) {
      this.sr = sr; this.q = 1; this.s = seed >>> 0 || 1; this.z = new Float64Array(24); this.lvl = 0; this.hold = 0; this.open = 0; this.age = 0; this.tail = 0; this.clk = 0; this.hiss = 0; this.v = 0; this.gap = 0; this.next = .3 * sr; this.h = 0; this.hn = 0; this.cr = 0; this.nz = 0; this.wob = 0;
      const bi = (hp, f, Q) => { const w = 2 * Math.PI * f / sr, c = Math.cos(w), a = Math.sin(w) / (2 * Q), d = 1 + a, k = hp ? (1 + c) / 2 : (1 - c) / 2; return [k / d, (hp ? -2 : 2) * k / d, k / d, -2 * c / d, (1 - a) / d] };
      /* 350 to 3000 Hz, before it is crushed and again after */
      this.F = [bi(1, 350, .75), bi(0, 3000, .8), bi(1, 350, .54), bi(1, 370, 1.31), bi(0, 2950, .54), bi(0, 2950, 1.31)];
    }
    rnd() { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
    bq(i, x) { const f = this.F[i], z = this.z, k = i * 2, y = f[0] * x + z[k]; z[k] = f[1] * x - f[3] * y + z[k + 1]; z[k + 1] = f[2] * x - f[4] * y; return y }
    run(x, y) {
      const N = y.length, sr = this.sr; let e = 0; if (x) for (let i = 0; i < N; i++) e += x[i] * x[i];
      e = Math.sqrt(e / N); this.lvl += (e - this.lvl) * (e > this.lvl ? .8 : Math.min(1, N / sr / .05));
      /* somebody speaks: it opens at once, and shuts half a second after the last sound (not with every breath) */
      if (this.lvl > .012) { if (!this.open) { this.open = 1; this.age = 0; this.clk = 1 } this.hold = .5 * sr } else if (this.open && (this.hold -= N) <= 0) { this.open = 0; this.tail = .13 * sr }
      if (!this.open && this.tail <= 0) { y.fill(0); if (this.hiss) { this.z.fill(0); this.hiss = this.v = this.cr = 0 } return }
      const q = this.q, bad = 1 - q, got = lim(q / .22, 0, 1), miss = lim((.78 - q) / .7, 0, 1), miss2 = miss * miss * .55 + miss * .3;   // got: does anything get there at all; miss2: how much of the time is lost
      const loud = .35 + .65 * lim(q / .3, 0, 1), hs = (.010 + .075 * bad * bad) * loud, crP = (5 + 85 * bad) / sr, crA = (.10 + .42 * bad) * loud, bits = 40 - 24 * bad, step = sr / (8800 - 2600 * bad);
      for (let i = 0; i < N; i++) {
        this.age++;
        /* the words that drop out */
        if (--this.next <= 0) { this.gap = !this.gap && this.rnd() < .97; const l = .05 + .17 * this.rnd() + .22 * miss * this.rnd(); this.next = sr * (this.gap ? l : Math.max(.03, l * (1 - miss2) / Math.max(.004, miss2))) }
        const vt = this.gap && miss > 0 ? .02 : got; this.v += (vt - this.v) * (240 / sr);
        let s = x ? this.bq(1, this.bq(0, x[i])) : 0;
        s = Math.tanh(s * 5.5) * .5;
        if ((this.hn += 1) >= step) { this.hn -= step; this.h = Math.round(s * bits) / bits }
        s = this.h * this.v;
        /* hiss and crackle, only while the line is open */
        const ht = this.open ? 1 + (this.gap && miss > 0 ? .9 : 0) : 3.2 * Math.min(1, this.tail / (.03 * sr)); this.hiss += (ht - this.hiss) * (400 / sr);
        s += (this.rnd() * 2 - 1) * hs * this.hiss * 1.7;
        if (this.rnd() < crP) this.cr = (this.rnd() < .5 ? -1 : 1) * crA * (.25 + .75 * this.rnd() * this.rnd());
        s += this.cr * (this.rnd() * 1.2 - .1); this.cr *= 1 - 900 / sr;
        /* the switch: a click as it opens, another as it shuts */
        if (this.clk) { this.clk = 0; this.ck = .5 * loud; this.ckn = 0 } if (!this.open && this.tail-- == Math.floor(.02 * sr)) { this.ck = .38 * loud; this.ckn = 0 }
        if (this.ck > .002) { s += this.ck * Math.sin(this.ckn++ * 2 * Math.PI * 1500 / sr); this.ck *= 1 - 700 / sr }
        s = this.bq(5, this.bq(4, this.bq(3, this.bq(2, s))));
        if (!this.open) s *= lim(this.tail / (.012 * sr), 0, 1);
        y[i] = .62 * Math.tanh(s * 1.35);
      }
    }
  };
}
function voiceWalkieWorklet(Core) {
  class GWWalkie extends AudioWorkletProcessor {
    constructor(o) { super(o); const p = o.processorOptions; this.C = new Core(sampleRate, p.seed); this.C.q = p.q; this.on = true; this.port.onmessage = e => { if (e.data.end) this.on = false; else this.C.q = e.data.q } }
    process(I, O) { this.C.run(I[0] && I[0][0], O[0][0]); return this.on }
  }
  registerProcessor('gw-walkie', GWWalkie);
}
const voiceWalkieSrc = () => '(' + voiceWalkieWorklet + ')((' + vwCore + ')());';

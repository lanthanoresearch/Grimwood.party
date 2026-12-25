/* ===== Every voice equally loud (owner messages 268 and 326) =====
   Microphones differ by 30 dB and nothing in between evens that out. So each person's voice, as it arrives, goes through a
   leveller of its own, and all voices together through a limiter, on the audio thread (AudioWorklets, in the module of the
   mask and the gate, 96d-voice-mask). scripts/test-voice-loud.mjs measures it, on this same code.
   The leveller (gw-level), a decision for every block of 128 samples and no delay at all:
   - how loud the block is for the ear (the K-weighting of ITU-R BS.1770);
   - whether that is speech: near enough to the loudest of the last seconds, and above the room's own steady noise;
   - how loud this person talks: a table of the loudness of their speech over the last seconds, its quiet part left out
     (as BS.1770 does it), so a breath or the first soft sound does not count. Before anything is known it starts from what
     a microphone usually gives, and knows better within the first word; kept for the person, should they connect again;
   - the gain from there to VLEV.to: fast at first, then slowly, and only while they speak: never up in a pause;
   - and pressed a little: a whisper comes up, a shout comes down; what lies far under the speech (hiss, a breath) goes down.
   The limiter (gw-lim), 1.5 ms late: no sample over .74 (the woods come on top of it), whoever shouts and whatever the sliders say. The turn-down begins
   before the peak arrives, so it does not crack.
   No AudioWorklet (an older iPhone): the same sums every 50 ms on the page (vTick), and the browser's own compressor. */
const VLEV = {to: -15, guess: -27, top: .74};
function vLevelCore() {
  const dB = p => 4.342944819 * Math.log(p + 1e-12), lim = (x, a, b) => x < a ? a : x > b ? b : x;
  return class {
    /* to: the loudness wanted; known: the person's own from before, or null */
    constructor(sr, to, guess, known) {
      const T = Math.tan(Math.PI * 1681.97 / sr), Q = .70718, V = 1.58489, B = 1.25872, a = 1 + T / Q + T * T, t = Math.tan(Math.PI * 38.135 / sr), q = .50033, d = 1 + t / q + t * t;
      this.k = [(V + B * T / Q + T * T) / a, 2 * (T * T - V) / a, (V - B * T / Q + T * T) / a, 2 * (T * T - 1) / a, (1 - T / Q + T * T) / a, 2 * (t * t - 1) / d, (1 - t / q + t * t) / d];
      this.z = new Float64Array(4); this.to = to; this.H = new Float64Array(64);   // the table: seconds of speech at -64..-1 dB
      this.L = known == null ? guess : known; this.guess = guess; this.n = 0;
      if (known != null) { this.H[this.bin(known)] = 2; this.n = 2 }
      this.g = lim(to - this.L, -18, 30); this.p = 0; this.q = 0; this.nf = -90; this.top = -60; this.up = 0; this.cut = 0; this.out = Math.pow(10, this.g / 20);
    }
    bin(d) { return lim(Math.round(d) + 64, 0, 63) }
    /* the power of some samples, as the ear weighs them */
    weigh(x) {
      const [b0, b1, b2, a1, a2, c1, c2] = this.k, z = this.z; let z0 = z[0], z1 = z[1], z2 = z[2], z3 = z[3], s = 0;
      for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z0; z0 = b1 * v - a1 * y + z1; z1 = b2 * v - a2 * y; const w = y + z2; z2 = -2 * y - c1 * w + z3; z3 = y - c2 * w; s += w * w }
      z[0] = Math.abs(z0) < 1e-15 ? 0 : z0; z[1] = Math.abs(z1) < 1e-15 ? 0 : z1; z[2] = Math.abs(z2) < 1e-15 ? 0 : z2; z[3] = Math.abs(z3) < 1e-15 ? 0 : z3;
      return s / x.length;
    }
    /* how loud they talk: the mean over the table, then again without what lies 10 dB under that */
    level() {
      const H = this.H, mean = at => { let s = 0, w = 0; for (let i = Math.max(0, at); i < 64; i++) { s += H[i] * Math.pow(10, (i - 64) / 10); w += H[i] } return w ? dB(s / w) : -64 };
      return mean(Math.round(mean(0)) + 54);
    }
    /* e: the power of the last dt seconds. Returns the gain */
    step(e, dt) {
      const k = t => 1 - Math.exp(-dt / t);
      this.p += (e - this.p) * k(.03); this.q += (e - this.q) * k(e > this.q ? .003 : .09);
      const d = dB(this.p), sure = this.n > .4;
      this.nf = d < this.nf ? Math.max(-90, this.nf + (d - this.nf) * k(.15)) : Math.min(-34, this.nf + 3 * dt);
      this.top = Math.max(d, this.top - 3 * dt, sure ? this.L - 10 : -60);
      const talk = d > this.top - 14 && d > this.nf + 6 && d > -54;
      if (talk) {
        const f = Math.exp(-dt / 8); for (let i = 0; i < 64; i++) this.H[i] *= f; this.H[this.bin(d)] += dt; this.n += dt;
        this.L = (this.guess * .06 + this.level() * this.n) / (.06 + this.n);
        const w = lim(this.to - this.L, -18, 30) - this.g, young = this.n < 2;
        this.g += lim(w, -(young ? 300 : 10) * dt, (young ? 60 : 5) * dt);
      }
      /* over the wanted loudness: three fifths of it back. Under it, while they speak: some of it up */
      const over = dB(this.q) + this.g - this.to - 3, low = this.to - 5 - d - this.g;
      this.up += ((talk && sure && low > 0 ? Math.min(8, low * .5) : 0) - this.up) * k(.06);
      const c = Math.max(0, (this.L - 20 - d) * .5); this.cut += (Math.min(sure ? 10 : 0, c) - this.cut) * k(c < this.cut ? .004 : .15);
      return this.out = Math.pow(10, (this.g + (over > 0 ? -over * .6 : this.up) - this.cut) / 20);
    }
  };
}
function voiceLevelWorklet(Core) {
  const SR = typeof sampleRate != 'undefined' ? sampleRate : 48000, Base = typeof AudioWorkletProcessor != 'undefined' ? AudioWorkletProcessor : class {};
  class GWLevel extends Base {
    constructor(o) {
      super(o); const p = o && o.processorOptions || {};
      this.C = new Core(SR, p.to, p.guess, p.known); this.a = this.C.out; this.n = 0; this.on = true;
      if (this.port) this.port.onmessage = e => { if (e.data && e.data.end) this.on = false };   // (a processor lives until it says it is done)
    }
    process(I, O) {
      const x = I[0] && I[0][0], y = O[0] && O[0][0]; if (!y) return this.on;
      if (!x) { y.fill(0); return this.on }
      const C = this.C, N = x.length, g = C.step(C.weigh(x), N / SR), s = (g - this.a) / N; let a = this.a;
      for (let i = 0; i < N; i++) { a += s; y[i] = x[i] * a }
      this.a = g;
      if (this.port && (this.n += N) > SR * .3) { this.n = 0; if (C.n > .3) this.port.postMessage({L: C.L}) }
      return this.on;
    }
  }
  class GWLim extends Base {
    constructor(o) {
      super(o); const p = o && o.processorOptions || {};
      this.top = p.top; this.N = Math.max(8, Math.round(.0015 * SR)); this.d = [new Float32Array(this.N), new Float32Array(this.N)];
      this.m = new Float32Array(this.N).fill(1); this.h = new Float32Array(this.N).fill(1); this.sum = this.N; this.i = 0; this.g = 1; this.up = 1 - Math.exp(-1 / (.09 * SR));
    }
    process(I, O) {
      const a = I[0] || [], b = O[0]; if (!b || !b[0]) return true;
      const L = a[0], R = a[1] || L, N = this.N, D = this.d, m = this.m, h = this.h, y = b[0], z = b[1] || b[0], T = this.top;
      for (let i = 0; i < y.length; i++) {
        const l = L ? L[i] : 0, r = R ? R[i] : 0, p = Math.max(Math.abs(l), Math.abs(r)), j = this.i;
        /* the least gain anything in the window needs, rising again slowly; then its mean over the window: a straight slope
           down that is there when the peak comes out */
        m[j] = p > T ? T / p : 1; let w = 1; if (this.low > 0 || m[j] < 1) { if (m[j] < 1) this.low = N; else this.low--; for (let k = 0; k < N; k++) if (m[k] < w) w = m[k] }
        this.g = Math.min(w, this.g + (1.0001 - this.g) * this.up); this.sum += this.g - h[j]; h[j] = this.g;
        const n = j + 1 == N ? 0 : j + 1, q = Math.min(1, this.sum / N); D[0][j] = l; D[1][j] = r; this.i = n;
        y[i] = D[0][n] * q; if (b[1]) z[i] = D[1][n] * q;
      }
      if (!L && this.g >= 1) this.sum = this.N;   // (no rounding left behind)
      return true;
    }
  }
  if (typeof registerProcessor == 'function') { registerProcessor('gw-level', GWLevel); registerProcessor('gw-lim', GWLim) }
  return {GWLevel, GWLim};
}
const voiceLevelSrc = () => '(' + voiceLevelWorklet + ')((' + vLevelCore + ')());';
/* once: whoever had turned voices, or one person, up because they were too quiet starts at normal again. And game sound that
   was off altogether stays off by its own three sliders: 'Everything' now has the voices in it too */
if (S.mix != 1) {
  S.mix = 1;
  if (S.vc && S.vc.vol > 1) S.vc = {...S.vc, vol: 1};
  for (const k in PPL.m) if (PPL.m[k] && PPL.m[k].vol > 1) delete PPL.m[k].vol;
  if (!S.vol) { S.vol = VOL_ALL; S.volSfx = S.volAmb = S.volMusic = 0 }
  store.set('ppl', PPL.m); store.set('set', S);
}

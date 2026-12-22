/* ===== Voice masking (owner msg 87): no change, a default male voice, or a default female voice =====
   Runs in an AudioWorklet on your own microphone before anything is sent, so the others only ever hear the mask.
   How it works (a phase vocoder with the spectral envelope kept apart):
   - Every 512 samples a 2048-sample window of the voice is analysed (FFT; 256 and 1024 below 32 kHz). The true frequency of each bin comes
     from how its phase moved since the last window.
   - The spectral envelope (the shape the mouth and throat give the voice: its formants) is found by smoothing the
     log spectrum in the cepstrum, and divided out, leaving the fine structure (the pitch and its harmonics).
   - The pitch the speaker usually talks at is followed (autocorrelation, a running median over the last few
     seconds of voiced sound). The fine structure is moved so that this pitch lands on the target voice: about
     110 Hz for the male voice, 205 Hz for the female one. Intonation stays: only the register moves.
   - The envelope is moved too, but less (formants differ by ~15-20% between typical male and female voices, not by
     the pitch ratio), then multiplied back: the result sounds like another person, not like a chipmunk or a slowed
     tape. Overlap-add with a Hann window puts it back together.
   Latency: one window (43 ms at 48 kHz). Cost: three 2048-point FFTs every 10.7 ms, light enough for phones.
   voiceMaskSrc() is the worklet's source; scripts/test-voice-mask.mjs runs the same code in Node. */
function voiceMaskWorklet() {
  /* a 43 ms window at 44.1 or 48 kHz (fine enough to keep low voices' harmonics apart), hop a quarter of it */
  const SR0 = typeof sampleRate != 'undefined' ? sampleRate : 48000, N = SR0 > 32000 ? 2048 : 1024, H = N / 4, M = N / 2, TAU = 2 * Math.PI;
  /* FFTs of real signals, done as half-size complex FFTs (twice as fast) */
  const REV = new Uint16Array(M); for (let i = 0, j = 0; i < M; i++) { REV[i] = j; let b = M >> 1; while (j & b) { j ^= b; b >>= 1 } j |= b }
  const CM = new Float32Array(M / 2), SM = new Float32Array(M / 2); for (let i = 0; i < M / 2; i++) { CM[i] = Math.cos(TAU * i / M); SM[i] = Math.sin(TAU * i / M) }
  const CN = new Float32Array(M + 1), SN = new Float32Array(M + 1); for (let i = 0; i <= M; i++) { CN[i] = Math.cos(TAU * i / N); SN[i] = Math.sin(TAU * i / N) }
  const zr = new Float32Array(M), zi = new Float32Array(M);
  function cfft(inv) {
    for (let i = 0; i < M; i++) { const j = REV[i]; if (j > i) { let t = zr[i]; zr[i] = zr[j]; zr[j] = t; t = zi[i]; zi[i] = zi[j]; zi[j] = t } }
    const sg = inv ? 1 : -1;
    for (let size = 2; size <= M; size <<= 1) {
      const h = size >> 1, step = M / size;
      for (let k = 0; k < h; k++) {
        const c = CM[k * step], sn = sg * SM[k * step];
        for (let a = k; a < M; a += size) {
          const b = a + h, tr = zr[b] * c - zi[b] * sn, ti = zr[b] * sn + zi[b] * c;
          zr[b] = zr[a] - tr; zi[b] = zi[a] - ti; zr[a] += tr; zi[a] += ti;
        }
      }
    }
  }
  /* x (N real samples) -> bins 0..M of its spectrum */
  function rfft(x, Xr, Xi) {
    for (let n = 0; n < M; n++) { zr[n] = x[2 * n]; zi[n] = x[2 * n + 1] }
    cfft(false);
    for (let k = 0; k <= M; k++) {
      const k1 = k % M, k2 = (M - k) % M;
      const Er = (zr[k1] + zr[k2]) * .5, Ei = (zi[k1] - zi[k2]) * .5, Or = (zi[k1] + zi[k2]) * .5, Oi = (zr[k2] - zr[k1]) * .5;
      const wc = CN[k], ws = SN[k];
      Xr[k] = Er + wc * Or + ws * Oi; Xi[k] = Ei + wc * Oi - ws * Or;
    }
  }
  /* bins 0..M -> N real samples (scaled by 1/N, the inverse of rfft) */
  function irfft(Xr, Xi, x) {
    for (let k = 0; k < M; k++) {
      const j = M - k;
      const Er = (Xr[k] + Xr[j]) * .5, Ei = (Xi[k] - Xi[j]) * .5, Dr = (Xr[k] - Xr[j]) * .5, Di = (Xi[k] + Xi[j]) * .5;
      const wc = CN[k], ws = SN[k], Or = Dr * wc - Di * ws, Oi = Dr * ws + Di * wc;
      zr[k] = Er - Oi; zi[k] = Ei + Or;
    }
    cfft(true);
    for (let n = 0; n < M; n++) { x[2 * n] = zr[n] / M; x[2 * n + 1] = zi[n] / M }
  }
  const WIN = new Float32Array(N); for (let i = 0; i < N; i++) WIN[i] = .5 - .5 * Math.cos(TAU * i / N);
  /* overlap-add of Hann analysis and synthesis windows at hop N/4 sums to 1.5 */
  const OLA = 1 / 1.5;
  const TARGET = {m: 110, f: 205};
  class GWMask extends (typeof AudioWorkletProcessor != 'undefined' ? AudioWorkletProcessor : class {}) {
    constructor(o) {
      super(o);
      this.sr = SR0;
      this.mode = (o && o.processorOptions && o.processorOptions.mode) || 'off';
      this.inp = new Float32Array(N); this.out = new Float32Array(N + H); this.cur = 0;
      this.buf = new Float32Array(N); this.re = new Float32Array(M + 1); this.im = new Float32Array(M + 1); this.cr = new Float32Array(M + 1); this.ci = new Float32Array(M + 1);
      this.lastPh = new Float64Array(M + 1); this.sumPh = new Float64Array(M + 1);
      this.mag = new Float32Array(M + 1); this.frq = new Float32Array(M + 1); this.env = new Float32Array(M + 1).fill(1);
      this.sMag = new Float32Array(M + 1); this.sFrq = new Float32Array(M + 1);
      this.f0s = []; this.f0 = 0; this.ratio = 1; this.fr = 1; this.hop = 0;
      /* the samples still to be played: H behind the input */
      this.q = new Float32Array(H); this.qn = 0; this.qp = 0;
      if (this.port) this.port.onmessage = e => { const d = e.data || {}; if (d.mode) this.mode = d.mode };
    }
    /* the speaker's pitch in this window: autocorrelation (from the power spectrum), 70-400 Hz */
    pitch() {
      const re = this.re, im = this.im, cr = this.cr, ci = this.ci, a = this.buf;
      for (let k = 0; k <= M; k++) { cr[k] = re[k] * re[k] + im[k] * im[k]; ci[k] = 0 }
      irfft(cr, ci, a);
      const r0 = a[0]; if (r0 <= 1e-12) return 0;
      const lo = Math.floor(this.sr / 400), hi = Math.min(M - 2, Math.floor(this.sr / 70));
      /* the Hann window tapers the autocorrelation: undo that so long lags are not penalised */
      const norm = l => { const u = l / N; return r0 * ((1 - u) * (2 / 3 + Math.cos(TAU * u) / 3) + Math.sin(TAU * u) / (2 * Math.PI)) * 1.0 };
      let best = 0, bl = 0;
      for (let l = lo; l <= hi; l++) { const v = a[l] / norm(l); if (v > best) { best = v; bl = l } }
      if (best < .45 || !bl) return 0;
      /* prefer the true period over twice or three times it */
      for (const k of [3, 2]) { const l = Math.round(bl / k); if (l >= lo && a[l] / norm(l) > best * .85) { bl = l; break } }
      /* parabolic peak for a finer lag */
      const p = a[bl - 1], q = a[bl], r = a[bl + 1], den = p - 2 * q + r, off = den ? .5 * (p - r) / den : 0;
      return this.sr / (bl + Math.max(-.5, Math.min(.5, off)));
    }
    /* the spectral envelope: the log spectrum smoothed by keeping the low quefrencies of its cepstrum. The cut sits
       below the speaker's pitch period, so the formants are kept and the harmonics are not. */
    envelope() {
      const mag = this.mag, cr = this.cr, ci = this.ci, c = this.buf, env = this.env;
      for (let k = 0; k <= M; k++) { cr[k] = Math.log(mag[k] + 1e-7); ci[k] = 0 }
      irfft(cr, ci, c);
      const L = Math.max(24, Math.min(Math.round(170 * N / 2048), Math.round(.6 * this.sr / (this.f0 || 160))));
      for (let i = L; i <= N - L; i++) c[i] = 0;
      for (let i = 1; i < L; i++) { const w = .5 + .5 * Math.cos(Math.PI * i / L); c[i] *= w; c[N - i] *= w }
      rfft(c, cr, ci);
      for (let k = 0; k <= M; k++) env[k] = Math.exp(cr[k]);
    }
    frame() {
      const re = this.re, im = this.im, expct = TAU * H / N, inp = this.inp, mag = this.mag, frq = this.frq, lastPh = this.lastPh, env = this.env, x = this.buf;
      for (let i = 0; i < N; i++) x[i] = inp[i] * WIN[i];
      rfft(x, re, im);
      let energy = 0;
      for (let k = 0; k <= M; k++) {
        const a = re[k], b = im[k], m = Math.sqrt(a * a + b * b), ph = Math.atan2(b, a);
        let d = ph - lastPh[k] - k * expct; lastPh[k] = ph;
        d -= TAU * Math.round(d / TAU);
        mag[k] = m; frq[k] = k + d / expct;    // in bins
        energy += m * m;
      }
      /* pitch every other window (kept as a running median of voiced windows, about 6 s), the envelope on the others */
      if ((this.hop++ & 1) == 0) {
        if (energy > 1e-3) { const f = this.pitch(); if (f) { this.f0s.push(f); if (this.f0s.length > 280) this.f0s.shift(); const s = Float32Array.from(this.f0s).sort(); this.f0 = s[s.length >> 1] } }
      } else this.envelope();
      const tgt = TARGET[this.mode];
      let want = 1, wantF = 1;
      if (tgt && this.f0 && this.f0s.length > 6) { want = Math.max(.45, Math.min(2.2, tgt / this.f0)); wantF = Math.max(.82, Math.min(1.22, Math.pow(want, .28))) }
      else if (tgt) { want = tgt == 110 ? .8 : 1.35; wantF = tgt == 110 ? .92 : 1.1 }   // before the first estimate: a gentle guess
      /* glide, never jump */
      this.ratio += (want - this.ratio) * .04; this.fr += (wantF - this.fr) * .04;
      const ratio = this.ratio, fr = this.fr;
      /* move the fine structure (the spectrum over its envelope) by the pitch ratio */
      const sM = this.sMag, sF = this.sFrq; sM.fill(0); sF.fill(0);
      for (let k = 0; k <= M; k++) {
        const j = Math.round(k * ratio); if (j > M) break;
        const fine = mag[k] / (env[k] + 1e-9);
        if (fine > sM[j]) sF[j] = frq[k] * ratio;   // the strongest source wins the bin's frequency
        sM[j] += fine;
      }
      /* the envelope, moved by the formant factor, back on; the phases run on */
      const sum = this.sumPh;
      for (let k = 0; k <= M; k++) {
        const xk = k / fr, i0 = Math.floor(xk), t = xk - i0, e = i0 >= M ? env[M] * .3 : env[i0] * (1 - t) + env[i0 + 1] * t;
        const m = sM[k] * e;
        let p = sum[k] + (sF[k] || k) * expct; p -= TAU * Math.floor(p / TAU); sum[k] = p;
        re[k] = m * Math.cos(p); im[k] = m * Math.sin(p);
      }
      im[0] = 0; im[M] = 0;
      irfft(re, im, x);
      const o = this.out;
      for (let i = 0; i < N; i++) o[i] += x[i] * WIN[i] * OLA;
    }
    process(inputs, outputs) {
      const inp = inputs[0] && inputs[0][0], out = outputs[0] && outputs[0][0];
      if (!out) return true;
      if (!inp) { out.fill(0); return true }
      if (this.mode != 'm' && this.mode != 'f') { out.set(inp); this.out.fill(0); this.qn = 0; return true }
      /* collect H new samples, then analyse and synthesise one window, and play out H samples */
      let n = 0;
      while (n < inp.length) {
        const take = Math.min(inp.length - n, H - this.cur);
        this.inp.copyWithin(0, take); this.inp.set(inp.subarray(n, n + take), N - take);
        n += take; this.cur += take;
        if (this.cur == H) {
          this.cur = 0; this.frame();
          /* the first H samples of the output buffer are finished */
          this.q.set(this.out.subarray(0, H)); this.qn = H; this.qp = 0;
          this.out.copyWithin(0, H); this.out.fill(0, N);
        }
      }
      /* play what is ready (one render quantum of 128 at a time; H is several quanta) */
      for (let i = 0; i < out.length; i++) out[i] = this.qp < this.qn ? this.q[this.qp++] : 0;
      return true;
    }
  }
  if (typeof registerProcessor == 'function') registerProcessor('gw-mask', GWMask);
  return GWMask;
}
const voiceMaskSrc = () => '(' + voiceMaskWorklet + ')();';

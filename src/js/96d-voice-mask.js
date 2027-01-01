/* ===== Voice masking (owner msg 87): no change, a default male voice, or a default female voice =====
   Runs in an AudioWorklet on your own microphone before anything is sent, so the others only ever hear the mask.
   How it works (a phase vocoder with the spectral envelope kept apart):
   - Every few milliseconds a window of the voice is analysed (FFT). The true frequency of each bin comes from how its
     phase moved since the last window.
   - The spectral envelope (the shape the mouth and throat give the voice: its formants) is found by smoothing the
     log spectrum in the cepstrum, and divided out, leaving the fine structure (the pitch and its harmonics).
   - The pitch the speaker usually talks at is followed (autocorrelation over 43 ms, a running median over the last
     few seconds of voiced sound). The fine structure is moved so that this pitch lands on the target voice: about
     110 Hz for the male voice, 205 Hz for the female one. Intonation stays: only the register moves.
   - The envelope is moved too, but less (formants differ by ~15-20% between typical male and female voices, not by
     the pitch ratio), then multiplied back: the result sounds like another person, not like a chipmunk or a slowed
     tape. Overlap-add puts it back together.
   Latency (owner msg 100: voice as live as it goes). A plain 2048-sample window held the voice back 43 ms. Now:
   - "Default male" analyses 1024 samples (21 ms at 48 kHz, hop 256): moving a voice down keeps its harmonics apart
     at that size, and it sounds as clean as before.
   - "Default female" keeps the 2048-sample detail that a low voice needs to be moved up cleanly, in a low-delay
     shape: the analysis window rises slowly over the past and falls over only the newest 512 samples, and the sound
     is put back together from the newest 1024 samples of each window alone (a short synthesis window). It adds about
     28 ms, not 43.
   Cost: two to three FFTs every 5.3 ms, light enough for phones. voiceMaskSrc() is the worklet's source;
   scripts/test-voice-mask.mjs runs the same code in Node (and checks the delay). */
function voiceMaskWorklet() {
  const SR0 = typeof sampleRate != 'undefined' ? sampleRate : 48000, TAU = 2 * Math.PI, BIG = SR0 > 32000 ? 2048 : 1024;
  /* FFTs of N real samples, done as half-size complex FFTs (twice as fast) */
  function fftOf(N) {
    const M = N / 2;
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
    return {
      /* x (N real samples) -> bins 0..M of its spectrum */
      rfft(x, Xr, Xi) {
        for (let n = 0; n < M; n++) { zr[n] = x[2 * n]; zi[n] = x[2 * n + 1] }
        cfft(false);
        for (let k = 0; k <= M; k++) {
          const k1 = k % M, k2 = (M - k) % M;
          const Er = (zr[k1] + zr[k2]) * .5, Ei = (zi[k1] - zi[k2]) * .5, Or = (zi[k1] + zi[k2]) * .5, Oi = (zr[k2] - zr[k1]) * .5;
          const wc = CN[k], ws = SN[k];
          Xr[k] = Er + wc * Or + ws * Oi; Xi[k] = Ei + wc * Oi - ws * Or;
        }
      },
      /* bins 0..M -> N real samples (scaled by 1/N, the inverse of rfft) */
      irfft(Xr, Xi, x) {
        for (let k = 0; k < M; k++) {
          const j = M - k;
          const Er = (Xr[k] + Xr[j]) * .5, Ei = (Xi[k] - Xi[j]) * .5, Dr = (Xr[k] - Xr[j]) * .5, Di = (Xi[k] + Xi[j]) * .5;
          const wc = CN[k], ws = SN[k], Or = Dr * wc - Di * ws, Oi = Dr * ws + Di * wc;
          zr[k] = Er - Oi; zi[k] = Ei + Or;
        }
        cfft(true);
        for (let n = 0; n < M; n++) { x[2 * n] = zr[n] / M; x[2 * n + 1] = zi[n] / M }
      }};
  }
  const hann = N => { const w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = .5 - .5 * Math.cos(TAU * i / N); return w };
  const FFTS = {}, fft = N => FFTS[N] || (FFTS[N] = fftOf(N));
  /* the pitch is always found over BIG samples (a Hann window), whatever window the voice itself is moved with */
  const PN = BIG, PM = PN / 2, PW = hann(PN), PF = fft(PN);
  const TARGET = {m: 110, f: 205};
  /* an engine: windows of N samples, put back together from the newest LS (LS == N: plain Hann windows) */
  function engine(N, LS) {
    const M = N / 2, H = LS / 4, F = fft(N), R0 = N - LS;
    let WA, WS, OLA;
    if (LS == N) { WA = WS = hann(N); OLA = 1 / 1.5 }   // Hann analysis and synthesis at hop N/4 sum to 1.5
    else {
      /* half a Hann rising over N - LS/2 samples, half a Hann falling over the last LS/2; synthesis over the newest LS:
         a Hann of length LS divided by the analysis window there, so analysis times synthesis is that short Hann,
         which sums to 2 at hop LS/4 (an unchanged voice comes back exactly) */
      WA = new Float32Array(N); WS = new Float32Array(N); OLA = 1 / 2;
      const PK = N - LS / 2;
      for (let i = 0; i < N; i++) WA[i] = i < PK ? .5 - .5 * Math.cos(Math.PI * i / PK) : .5 + .5 * Math.cos(Math.PI * (i - PK) / (LS / 2));
      for (let i = R0; i < N; i++) WS[i] = (.5 - .5 * Math.cos(TAU * (i - R0) / LS)) / Math.max(WA[i], 1e-4);
    }
    return class Core {
      constructor(mode, was) {
        this.sr = SR0; this.mode = mode;
        this.hist = new Float32Array(Math.max(N, PN)); this.out = new Float32Array(N + H); this.cur = 0;
        this.buf = new Float32Array(Math.max(N, PN)); this.re = new Float32Array(M + 1); this.im = new Float32Array(M + 1);
        this.cr = new Float32Array(Math.max(M, PM) + 1); this.ci = new Float32Array(Math.max(M, PM) + 1);
        this.lastPh = new Float64Array(M + 1); this.sumPh = new Float64Array(M + 1);
        this.mag = new Float32Array(M + 1); this.frq = new Float32Array(M + 1); this.env = new Float32Array(M + 1).fill(1);
        this.sMag = new Float32Array(M + 1); this.sFrq = new Float32Array(M + 1);
        /* the speaker's pitch carries over from the other voice setting */
        this.f0s = was ? was.f0s : []; this.f0 = was ? was.f0 : 0; this.ratio = 1; this.fr = 1; this.hop = 0;
        /* the samples ready to be played */
        this.q = new Float32Array(H); this.qn = 0; this.qp = 0;
      }
      /* the speaker's pitch over the last PN samples: autocorrelation (from the power spectrum), 70-400 Hz */
      pitch() {
        const h = this.hist, x = this.buf, cr = this.cr, ci = this.ci, o = h.length - PN;
        for (let i = 0; i < PN; i++) x[i] = h[o + i] * PW[i];
        PF.rfft(x, cr, ci);
        for (let k = 0; k <= PM; k++) { cr[k] = cr[k] * cr[k] + ci[k] * ci[k]; ci[k] = 0 }
        const a = x; PF.irfft(cr, ci, a);
        const r0 = a[0]; if (r0 <= 1e-12) return 0;
        const lo = Math.floor(this.sr / 400), hi = Math.min(PM - 2, Math.floor(this.sr / 70));
        /* the Hann window tapers the autocorrelation: undo that so long lags are not penalised */
        const norm = l => { const u = l / PN; return r0 * ((1 - u) * (2 / 3 + Math.cos(TAU * u) / 3) + Math.sin(TAU * u) / (2 * Math.PI)) };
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
        F.irfft(cr, ci, c);
        const L = Math.max(24, Math.min(Math.round(170 * N / 2048), Math.round(.6 * this.sr / (this.f0 || 160))));
        for (let i = L; i <= N - L; i++) c[i] = 0;
        for (let i = 1; i < L; i++) { const w = .5 + .5 * Math.cos(Math.PI * i / L); c[i] *= w; c[N - i] *= w }
        F.rfft(c, cr, ci);
        for (let k = 0; k <= M; k++) env[k] = Math.exp(cr[k]);
      }
      frame() {
        const re = this.re, im = this.im, expct = TAU * H / N, mag = this.mag, frq = this.frq, lastPh = this.lastPh, env = this.env, x = this.buf, h = this.hist, o0 = h.length - N;
        for (let i = 0; i < N; i++) x[i] = h[o0 + i] * WA[i];
        F.rfft(x, re, im);
        let energy = 0;
        for (let k = 0; k <= M; k++) {
          const a = re[k], b = im[k], m = Math.sqrt(a * a + b * b), ph = Math.atan2(b, a);
          let d = ph - lastPh[k] - k * expct; lastPh[k] = ph;
          d -= TAU * Math.round(d / TAU);
          mag[k] = m; frq[k] = k + d / expct;    // in bins
          energy += m * m;
        }
        /* the pitch once every PN/2 samples (kept as a running median of voiced windows, about 6 s); the envelope on
           every other window */
        const hop = this.hop++;
        if (hop % Math.max(1, PM / H) == 0) {
          if (energy > 1e-3 * (N / 2048) * (N / 2048)) { const f = this.pitch(); if (f) { this.f0s.push(f); if (this.f0s.length > 280) this.f0s.shift(); const s = Float32Array.from(this.f0s).sort(); this.f0 = s[s.length >> 1] } }
          if (!(hop & 1)) this.envelope();
        } else if (hop & 1 || this.hop < 3) this.envelope();
        const tgt = TARGET[this.mode];
        let want = 1, wantF = 1;
        if (tgt && this.f0 && this.f0s.length > 6) { want = Math.max(.45, Math.min(2.2, tgt / this.f0)); wantF = Math.max(.82, Math.min(1.22, Math.pow(want, .28))) }
        else if (tgt) { want = tgt == 110 ? .8 : 1.35; wantF = tgt == 110 ? .92 : 1.1 }   // before the first estimate: a gentle guess
        /* glide, never jump (the same speed whatever the hop); but start there: every press begins with a new engine, and
           sliding over from your own pitch would let your real voice out at the start of each */
        const gl = hop ? .16 * H / BIG : 1; this.ratio += (want - this.ratio) * gl; this.fr += (wantF - this.fr) * gl;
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
        F.irfft(re, im, x);
        const o = this.out;
        for (let i = R0; i < N; i++) o[i] += x[i] * WS[i] * OLA;
      }
      run(inp, out) {
        /* collect H new samples, then analyse and synthesise one window, and play out H samples */
        let n = 0; const h = this.hist, L = h.length;
        while (n < inp.length) {
          const take = Math.min(inp.length - n, H - this.cur);
          h.copyWithin(0, take); h.set(inp.subarray(n, n + take), L - take);
          n += take; this.cur += take;
          if (this.cur == H) {
            this.cur = 0; this.frame();
            /* the oldest H samples of the synthesis part are finished (no later window reaches them) */
            this.q.set(this.out.subarray(R0, R0 + H)); this.qn = H; this.qp = 0;
            this.out.copyWithin(0, H); this.out.fill(0, N);
          }
        }
        /* play what is ready (one render quantum of 128 at a time; H is a whole number of quanta) */
        for (let i = 0; i < out.length; i++) out[i] = this.qp < this.qn ? this.q[this.qp++] : 0;
      }
    };
  }
  const CORE = {m: engine(BIG / 2, BIG / 2), f: engine(BIG, BIG / 2)};
  class GWMask extends (typeof AudioWorkletProcessor != 'undefined' ? AudioWorkletProcessor : class {}) {
    constructor(o) {
      super(o);
      this.mode = (o && o.processorOptions && o.processorOptions.mode) || 'off'; this.core = null;
      /* {mode}: change the voice; {q}: say how it is going (the speaker's pitch, how far it is moved; for tests) */
      if (this.port) this.port.onmessage = e => { const d = e.data || {}, c = this.core; if (d.end) this.off = true; if (d.mode) this.mode = d.mode; if (d.q) this.port.postMessage({mode: this.mode, f0: c ? c.f0 : 0, n: c ? c.f0s.length : 0, ratio: c ? c.ratio : 1, blocks: this.blocks, cores: this.cores}) };
      this.blocks = 0; this.cores = 0;
    }
    process(inputs, outputs) {
      const inp = inputs[0] && inputs[0][0], out = outputs[0] && outputs[0][0];
      if (!out) return !this.off;
      this.blocks++;
      /* no microphone: silence, and the next one starts clean (the speaker's pitch is remembered) */
      if (!inp) { out.fill(0); this.gone = true; return !this.off }
      if (!CORE[this.mode]) { out.set(inp); if (this.core) this.core = null; return !this.off }
      if (!this.core || this.gone || this.core.mode != this.mode) { this.core = new CORE[this.mode](this.mode, this.core); this.cores++; this.gone = false }
      this.core.run(inp, out);
      return !this.off;
    }
  }
  if (typeof registerProcessor == 'function') registerProcessor('gw-mask', GWMask);
  return GWMask;
}
/* ===== The microphone gate (owner msg 100: voice goes out live, the first syllable included) =====
   Decides, sample by sample on the audio thread, whether your voice goes out: push to talk held, or an open mic
   hearing you speak. Nothing is buffered or held back: the sound passes straight through and only its volume is set.
   - Input 0 is what is sent (after the mask), input 1 is the raw microphone the decision listens to. With a mask the
     raw voice is heard one mask window before the masked one arrives, so the gate is already open for its first sound.
   - Open mic: a 6 ms power follower against the room's own noise level (it drops at once, creeps up slowly, so
     talking on and on never mutes you). The gate opens within 1.5 ms of the first loud sample. A short sound (a key click, a
     bump: loud for less than 70 ms, the follower's tail included) keeps it open only 80 ms; speech keeps it open 450 ms
     past its last loud sound.
   - Push to talk: the main thread posts {ptt}; it takes effect at the next 128 samples (under 3 ms).
   - The echo watch ({ew}): input 2 is what is being played (everyone's voices). If the microphone keeps rising and
     falling with it, your speakers are being heard and the page is told ({echo}, 96e turns the echo-cancel loop on).
     It is here, not in the page, so that a computer too busy to keep the page's timers going (when it is needed most)
     still measures every sound.
   The main thread is told when talking starts and stops, and the level about 20 times a second. It outlives the
   microphone: with none plugged in it only costs a comparison. */
function voiceGateWorklet() {
  class GWGate extends (typeof AudioWorkletProcessor != 'undefined' ? AudioWorkletProcessor : class {}) {
    constructor(o) {
      super(o);
      const p = (o && o.processorOptions) || {}, sr = this.sr = typeof sampleRate != 'undefined' ? sampleRate : 48000;
      this.mode = p.mode || 'ptt'; this.ptt = !!p.ptt; this.en = !!p.en; this.sens = p.sens == null ? .5 : p.sens;
      this.pw = 0; this.floor = .004; this.hold = 0; this.loud = 0; this.g = 0; this.talk = false; this.n = 0; this.peak = 0;
      this.aPw = 1 - Math.exp(-1 / (.006 * sr));        // the power follower: 6 ms
      this.up = 1 / (.0015 * sr);                        // opens in 1.5 ms (a ramp, so no click)
      this.down = Math.exp(-1 / (.06 * sr));             // closes softly (60 ms)
      if (this.port) this.port.onmessage = e => { const d = e.data || {}; for (const k of ['mode', 'ptt', 'en', 'sens', 'ew']) if (k in d) this[k] = d[k]; if ('en' in d) this.talk = null };   // (said anew whenever something changes: with nobody connected the browser lets this stand still, and it woke up believing it had said already that you talk)
      /* the echo watch: the loudness (log) of both sides in steps of 24 ms over the last 6 s, looked at every 2 s */
      this.ew = !!p.ew; this.eB = Math.max(1, Math.round(.024 * sr / 128)); this.eN = Math.round(6 * sr / 128 / this.eB); this.eD = Math.round(.4 * sr / 128 / this.eB);
      this.eo = new Float32Array(this.eN); this.em = new Float32Array(this.eN); this.eReset();
    }
    eReset() { this.ec = 0; this.eAt = 0; this.eb = 0; this.eso = 0; this.esm = 0; this.hits = 0 }
    /* how alike the two run (0..1): the best correlation of the loudness, the microphone up to 0.4 s behind. 0 when
       either side was too quiet, too seldom heard or too even to mean anything. */
    eMatch() {
      const N = this.eN, o = new Float32Array(N), m = new Float32Array(N), LO = Math.log(.018), LM = Math.log(.009);
      let loud = 0, heard = 0, best = 0;
      for (let i = 0; i < N; i++) { const k = (this.eAt + i) % N; o[i] = this.eo[k]; m[i] = this.em[k]; if (o[i] > LO) loud++; if (m[i] > LM) heard++ }
      if (loud < N * .2 || heard < N * .13) return 0;
      for (let d = 0; d <= this.eD; d++) {
        let so = 0, sm = 0, oo = 0, mm = 0, om = 0; const n = N - d;
        for (let i = 0; i < n; i++) { const a = o[i], b = m[i + d]; so += a; sm += b; oo += a * a; mm += b * b; om += a * b }
        const vo = oo / n - (so / n) ** 2, vm = mm / n - (sm / n) ** 2;
        if (vo > .15 && vm > .1) best = Math.max(best, (om / n - so * sm / n / n) / Math.sqrt(vo * vm));
      }
      return best;
    }
    eWatch(det, pl, n) {
      let a = 0, b = 0; if (pl) for (let i = 0; i < n; i++) a += pl[i] * pl[i]; for (let i = 0; i < n; i++) b += det[i] * det[i];
      this.eso += a / n; this.esm += b / n;
      if (++this.eb < this.eB) return;
      const i = this.eAt; this.eo[i] = Math.log(Math.sqrt(this.eso / this.eb) + .003); this.em[i] = Math.log(Math.sqrt(this.esm / this.eb) + .003);
      this.eAt = (i + 1) % this.eN; this.eb = 0; this.eso = 0; this.esm = 0;
      if (++this.ec < this.eN) return;
      this.ec -= Math.round(this.eN / 3);
      const v = this.eScore = this.eMatch(); this.hits = v > .7 ? this.hits + 1 : 0;
      if (this.hits >= 2) { this.eReset(); this.ew = false; if (this.port) this.port.postMessage({echo: v}) }
    }
    process(inputs, outputs) {
      const out = outputs[0] && outputs[0][0]; if (!out) return true;
      const a = inputs[0] && inputs[0][0], det = (inputs[1] && inputs[1][0]) || a, n = out.length, sr = this.sr;
      /* no microphone plugged in and nothing fading out: silence */
      if (!det && !a && !this.g) { out.fill(0); this.pw = 0; this.hold = 0; if (this.talk !== false) { this.talk = false; if (this.port) this.port.postMessage({talk: false}) } return true }
      /* (between presses the microphone is closed: the watch waits and goes on with the next one) */
      if (!this.ew) { if (this.ec || this.eb) this.eReset() } else if (this.en && det) this.eWatch(det, inputs[2] && inputs[2][0], n);
      const open = this.mode == 'open', thr = Math.max(this.floor * 2.6, .025 - .022 * this.sens), thr2 = thr * thr;
      const HOLD = .45 * sr, SHORT = .08 * sr, SPEECH = .07 * sr;
      let pw = this.pw, hold = this.hold, loud = this.loud, g = this.g;
      for (let i = 0; i < n; i++) {
        const x = det ? det[i] : 0; pw += (x * x - pw) * this.aPw;
        if (open && pw > thr2) { loud++; hold = Math.max(hold, loud > SPEECH ? HOLD : SHORT) } else if (hold > 0) hold--; else loud = 0;
        const want = this.en && (open ? hold > 0 : this.ptt);
        g = want ? Math.min(1, g + this.up) : g < 1e-4 ? 0 : g * this.down;
        out[i] = a ? a[i] * g : 0;
      }
      this.pw = pw; this.hold = hold; this.loud = loud; this.g = g;
      /* the room's own noise (as the 50 ms check did before, scaled to this block) */
      const lv = Math.sqrt(pw), k = n / (.05 * sr);
      this.floor = lv < this.floor ? this.floor + (lv - this.floor) * (1 - Math.pow(.85, k)) : Math.min(.03, this.floor * Math.pow(1.0012, k));
      this.peak = Math.max(this.peak, lv);
      const talk = g > 0 && this.en && (open ? hold > 0 : this.ptt);
      if (this.port && talk != this.talk) { this.talk = talk; this.port.postMessage({talk}) }
      if (this.port && (this.n += n) > .05 * sr) { this.port.postMessage({lv: this.peak}); this.n = 0; this.peak = 0 }
      return true;
    }
  }
  if (typeof registerProcessor == 'function') registerProcessor('gw-gate', GWGate);
  return GWGate;
}
/* one module for these, the leveller (96d-voice-level) and the tap for voices through the server (96d-voice-relay); scripts/test-voice-mask.mjs runs the same code in Node */
const voiceMaskSrc = () => '(' + voiceMaskWorklet + ')();(' + voiceGateWorklet + ')();' + voiceLevelSrc() + voiceTapSrc() + voiceWalkieSrc();

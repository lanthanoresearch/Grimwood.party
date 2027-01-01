/* ===== Sound lab =====
   Every sound is synthesized while the game loads, so the game always has sound, at once and offline; real recordings
   take over one by one as they arrive (64b-audio-rec). Voices run through a model of a throat and mouth
   (a digital waveguide), the same for people and the creature (its throat is more than twice as long); footsteps, fire,
   water and leaves are built from thousands of tiny separate grains; rooms and woods are impulse responses made of
   scattered reflections. The lab runs in two workers and hands the results to the audio engine (64-audio-engine).

   The lab is split into parts, each a self-contained function that is also stringified into the workers, so none of them
   may use anything from the game scope:
     soundLab()       helpers and the waveguide (this file)
     labPeople(L)     people and the creature (61-audio-voices)
     labThings(L)     footsteps, impacts, weapons, fire (62-audio-things)
     labNature(L)     the night, wind, rooms and music (63-audio-nature)
     labWild(L)       bridges, wild animals, rain (63b-audio-wild)
     labGear(L)       winter, gear, guns' handling, flares, buttons (63c-audio-gear)
     labHeli(L)       the rescue helicopter (63d-audio-heli)
   The engine that plays them is 64-audio-engine and the files after it. */
function soundLab() {
  const TAU = Math.PI * 2;
  /* the sample rate is switched per job: deep or dull sounds are made at 16 or 8 kHz (less memory, less work).
     Every lab part keeps its own SR in step through onRate */
  let SR = 32000; const subs = [];
  const rate = r => { SR = r; for (const f of subs) f(r) }, onRate = f => { subs.push(f); f(SR) };
  /* deterministic noise: every job reseeds from its name, so output does not depend on which worker made it */
  let sd = 12345;
  const seed = s => { sd = s | 0 };
  const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const rr = (a, b) => a + (b - a) * rnd(), pk = a => a[rnd() * a.length | 0];
  const buf = s => new Float32Array(Math.ceil(s * SR));
  /* smooth keyframes [[t, v], ...] */
  const key = (K, t) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), s = u * u * (3 - 2 * u); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * s }
    return K[K.length - 1][1];
  };
  /* biquad in place: lp hp bp pk (peak) ls hs (shelves) */
  const biq = (x, type, f, q, g = 0) => {
    const w = TAU * Math.min(f, SR * .47) / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = Math.pow(10, g / 40);
    let b0, b1, b2, a0, a1, a2;
    if (type == 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a }
    else if (type == 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a }
    else if (type == 'pk') { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A }
    else if (type == 'ls' || type == 'hs') {
      const s = type == 'ls' ? -1 : 1, B = 2 * Math.sqrt(A) * a;
      b0 = A * ((A + 1) + s * (A - 1) * c + B); b1 = -2 * s * A * ((A - 1) + s * (A + 1) * c); b2 = A * ((A + 1) + s * (A - 1) * c - B);
      a0 = (A + 1) - s * (A - 1) * c + B; a1 = 2 * s * ((A - 1) - s * (A + 1) * c); a2 = (A + 1) - s * (A - 1) * c - B;
    }
    else { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y }
    return x;
  };
  /* state-variable filter whose cutoff can move: f is a number or f(t) (seconds) */
  const svf = (x, f, q = .7, mode = 'bp') => {
    let lo = 0, bp = 0, k = 0; const F = typeof f == 'function' ? f : () => f, d = 1 / q;
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) == 0) k = 2 * Math.sin(Math.PI * Math.min(F(i / SR), SR / 6.5) / SR);
      const hi = x[i] - lo - d * bp; bp += k * hi; lo += k * bp;
      x[i] = mode == 'lp' ? lo : mode == 'hp' ? hi : bp * d;
    }
    return x;
  };
  const peak = x => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m };
  const norm = (x, p = .9) => { const m = peak(x); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= p / m; return x };
  /* scale to an RMS level (for beds and loops, whose peaks say little) */
  const rms = (x, r) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; const v = Math.sqrt(s / x.length) || 1; for (let i = 0; i < x.length; i++) x[i] *= r / v; return peak(x) > .95 ? norm(x, .95) : x };
  const fade = (x, a = .004, b = .03) => { const A = a * SR | 0, B = b * SR | 0; for (let i = 0; i < A && i < x.length; i++) x[i] *= i / A; for (let i = 0; i < B && i < x.length; i++) x[x.length - 1 - i] *= i / B; return x };
  const mix = (o, x, t = 0, g = 1) => { const s = t * SR | 0; for (let i = 0; i < x.length && s + i < o.length; i++) if (s + i >= 0) o[s + i] += x[i] * g; return o };
  const drive = (x, k) => { norm(x, 1); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k); return x };
  const dcb = x => { let p = 0, y = 0; for (let i = 0; i < x.length; i++) { y = x[i] - p + .997 * y; p = x[i]; x[i] = y } return x };
  /* one tiny fracture: a click ringing in a small stiff thing */
  const crack = (o, t, f, d, g) => {
    const s = t * SR | 0, n = d * 6 * SR | 0, w = TAU * f / SR, ph = rnd() * 6, k = Math.exp(-1 / (d * SR)); let e = 1, lp = 0;
    for (let i = 0; i < n && s + i < o.length; i++) { if (s + i < 0) continue; const z = rnd() * 2 - 1; lp += (z - lp) * .6; o[s + i] += g * e * (Math.sin(w * i + ph) * .45 + lp * .75); e *= k }
  };
  /* a struck body with several modes [[f, decay, amp]], plus a little noise at the contact */
  const modes = (o, t, M, g, nz = .3) => {
    for (const [f, d, a] of M) {
      const s = t * SR | 0, n = d * 7 * SR | 0, w = TAU * f / SR, k = Math.exp(-1 / (d * SR)); let e = 1;
      for (let i = 0; i < n && s + i < o.length; i++) { const at = Math.min(1, i / 14); o[s + i] += g * a * e * at * Math.sin(w * i); e *= k }
    }
    if (nz) { const n = .012 * SR | 0, s = t * SR | 0; for (let i = 0; i < n && s + i < o.length; i++) o[s + i] += g * nz * (rnd() * 2 - 1) * Math.exp(-i / (n * .25)) }
  };
  /* an air bubble closing: a sine that rises as it shrinks (Minnaert) */
  const bubble = (o, t, f, d, g, rise = 1.5) => {
    const s = t * SR | 0, n = d * 6 * SR | 0; let ph = 0;
    for (let i = 0; i < n && s + i < o.length; i++) { if (s + i < 0) continue; const u = i / n; ph += TAU * f * (1 + rise * u * u) / SR; o[s + i] += g * Math.sin(ph) * Math.exp(-i / (d * SR)) * Math.min(1, i / 12) }
  };
  /* a low thump into the ground: falling pitch, fast attack */
  const thump = (o, t, f0, d, g, drop = .45) => {
    const s = t * SR | 0, n = d * SR | 0; let ph = 0;
    for (let i = 0; i < n && s + i < o.length; i++) { const u = i / n; ph += TAU * f0 * (1 - drop * u) / SR; o[s + i] += g * Math.sin(ph) * Math.exp(-u * 5) * Math.min(1, i / 40) }
  };
  const noise = (s, k = 0) => { const x = buf(s); let b = 0; for (let i = 0; i < x.length; i++) { const w = rnd() * 2 - 1; if (k) { b += (w - b) * k; x[i] = b * (1 / Math.sqrt(k)) } else x[i] = w } return x };
  const pink = s => { const x = buf(s); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < x.length; i++) { const w = rnd() * 2 - 1; b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; x[i] = (b0 + b1 + b2 + w * .1848) * .25 } return x };
  const brown = s => { const x = buf(s); let b = 0; for (let i = 0; i < x.length; i++) { b = (b + (rnd() * 2 - 1) * .02) * .998; x[i] = b * 8 } return x };
  const envl = (x, K) => { for (let i = 0; i < x.length; i++) x[i] *= key(K, i / SR); return x };
  /* a smooth random wander in 0..1, one value per sample */
  const wander = (n, rate, k = .5) => { const y = new Float32Array(n); let v = .5, t = .5, c = 0; for (let i = 0; i < n; i++) { if (--c <= 0) { c = SR / rate * rr(.5, 1.5) | 0; t = .5 + (rnd() - .5) * 2 * k } v += (t - v) * (rate * 3 / SR); y[i] = v } return y };

  /* ---- the throat: a 1-D waveguide (Kelly-Lochbaum) with a glottal pulse at one end ----
     soft: the folds close with a rounding off instead of a hard edge, and what is rough about it wanders from one pulse to the next
     instead of jumping: a throat, not a buzzer (the monsters' own voices, 69p, 69q) */
  const SH = { a: [.6, .9, .75, .95, 1.9, 2.7, 2.5], A: [.7, 1.2, 1.0, 1.4, 2.8, 3.7, 3.6], e: [.6, 1.4, 1.7, 1.6, 1.3, 1.6, 2.0], i: [.6, 1.7, 2.1, 1.7, .8, .75, 1.6], o: [.6, 1.3, 1.2, 1.0, 1.6, 2.0, .95], u: [.6, 1.5, 1.8, 1.1, 1.5, 1.7, .55], m: [.6, 1.2, 1.4, 1.3, 1.3, 1.2, .14], l: [.6, 1.3, 1.5, 1.5, 1.2, .5, 1.3], r: [.8, 1.0, .45, 1.2, 1.6, 1.8, 1.5] };
  function vox(o) {
    const n = o.len || 33, N = Math.ceil(o.dur * SR), out = new Float32Array(N), R = new Float64Array(n + 1), L = new Float64Array(n + 1), jR = new Float64Array(n + 1), jL = new Float64Array(n + 1), A = new Float64Array(n), D = new Float64Array(n), K = new Float64Array(n + 1);
    const sc = o.wide || 1;
    const shp = t => {
      let i = 0; const S = o.shape; while (i < S.length - 1 && t > S[i + 1][0]) i++;
      const a = SH[S[i][1]], b = SH[(S[i + 1] || S[i])[1]], u = S[i + 1] ? (t - S[i][0]) / (S[i + 1][0] - S[i][0]) : 0, v = Math.max(0, Math.min(1, u)), w = v * v * (3 - 2 * v);
      for (let k = 0; k < n; k++) { const q = k / (n - 1) * 6, j = Math.min(5, q | 0), f = q - j; const da = a[j] + (a[j + 1] - a[j]) * f, db = b[j] + (b[j + 1] - b[j]) * f; D[k] = (da + (db - da) * w) * sc }
    };
    let ph = 0, amp = 1, alt = 0, pr = 1, hp = 0, hx = 0, nb = 0, ph2 = 0, slow = 0, sl2 = 0, prS = 1, amS = 1;
    const soft = o.soft ? 1 : 0, tense = o.tense ?? .6, jit = (o.jit ?? .012) * (soft ? .7 : 1), sh = o.shim ?? .08, dec = 32, sub = Math.round(64000 / SR);
    const val = (v, t, d) => v == null ? d : typeof v == 'number' ? v : key(v, t);
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      if (i % dec == 0) { shp(t); for (let k = 0; k < n; k++) A[k] = Math.max(.004, D[k] * D[k]); for (let k = 1; k < n; k++) K[k] = (A[k - 1] - A[k]) / (A[k - 1] + A[k]); slow += (rnd() - .5) * .1; slow *= .97; sl2 += (rnd() - .5) * .02; sl2 *= .995 }
      const f0 = key(o.f0, t) * (1 + slow * (o.wob ?? .03) + sl2 * (o.wob ?? .03)) * pr, va = key(o.amp, t), br = val(o.breath, t, 0), ro = val(o.rough, t, 0);
      ph += f0 / SR;
      if (ph >= 1) { ph -= 1; alt ^= 1; pr = 1 + (rnd() - .5) * 2 * jit * (1 + ro * 4); amp = (1 + (rnd() - .5) * 2 * sh * (1 + ro * 2)) * (alt ? 1 : 1 - ro * .75); if (ro > .5 && !soft && rnd() < ro * .1) amp *= .2; if (soft) { pr = prS += (pr - prS) * .4; amp = amS += (amp - amS) * .55 } }
      /* Rosenberg-like glottal flow derivative and how open the glottis is (for breath noise) */
      const oq = .78 - .36 * tense, tp = oq * .64, tn = oq - tp; let g = 0, fl = 0;
      if (ph < tp) { g = .5 * Math.PI / tp * Math.sin(Math.PI * ph / tp) * .16; fl = .5 - .5 * Math.cos(Math.PI * ph / tp) }
      else if (ph < oq) { const u = (ph - tp) / tn; g = -.5 * Math.PI / tn * Math.sin(Math.PI * .5 * u) * .16; fl = Math.cos(Math.PI * .5 * u) }
      else if (soft) g = -.5 * Math.PI / tn * .16 * Math.exp((oq - ph) * 26);
      const w = rnd() * 2 - 1; nb += (w - nb) * .45;
      const vo = val(o.voice, t, 1);
      let src = g * amp * vo * (1 - .2 * ro) + nb * (br * (.35 + .65 * fl) + ro * .16 * fl) * 1.1;
      if (o.am) { const m = .5 + .5 * Math.sin(TAU * (ph2 += o.am / SR * (1 + slow * .6))); src *= 1 - o.amd * m * m }
      src *= va;
      for (let st = 0; st < sub; st++) {
        jR[0] = L[0] * .74 + src; jL[n] = R[n - 1] * (-.84);
        for (let k = 1; k < n; k++) { const u = K[k] * (R[k - 1] + L[k]); jR[k] = R[k - 1] - u; jL[k] = L[k] + u }
        for (let k = 0; k < n; k++) { R[k] = jR[k] * .9985; L[k] = jL[k + 1] * .9985 }
      }
      const y = R[n - 1]; hp = .995 * (hp + y - hx); hx = y; out[i] = hp;
    }
    return out;
  }
  const layer = (Ls, d) => { const o = buf(d); for (const [x, t, g] of Ls) mix(o, norm(x, 1), t, g); return o };
  /* crossfade the end of a loop into its start so it repeats without a seam */
  const loopx = (x, s) => { const n = s * SR | 0, N = x.length - n, y = x.slice(0, N); for (let i = 0; i < n; i++) { const u = i / n; y[i] = x[i] * Math.sqrt(u) + x[N + i] * Math.sqrt(1 - u) } return y };

  /* cut the silent tail off one-shots (loops, music and rooms keep their length) */
  const trim = (n, x) => { if (x.ch || /^(L_|mu_|ir_)/.test(n)) return x; const th = peak(x) * 1e-3; let e = x.length; while (e > 1 && Math.abs(x[e - 1]) < th) e--; e = Math.min(x.length, e + (SR * .01 | 0)); return e < x.length ? x.slice(0, e) : x };
  const J = [];
  /* job(name, make(i), count, order, rate): the lab's to-do list. Lower `order` runs first */
  const job = (n, f, c = 1, order = 5, sr = 32000) => { for (let i = 0; i < c; i++) J.push([n, f, i, order, sr]) };
  return { SR, rate, onRate, trim, TAU, seed, rnd, rr, pk, buf, key, biq, svf, peak, norm, rms, fade, mix, drive, dcb, crack, modes, bubble, thump, noise, pink, brown, envl, wander, vox, layer, loopx, J, job };
}
/* jobs are seeded from their name so the result is the same whichever worker makes them */
const labHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 };
const labParts = () => [labPeople, labThings, labNature, labWild, labGear, labPale, labSkin, labShrike, labHeli];
function labAll(parts) {
  const L = soundLab();
  for (const f of parts) f(L);
  L.J.sort((a, b) => a[3] - b[3]);
  return L;
}

/* ---- running the lab: two workers, falling back to slices on the main thread ---- */
const AU = { ctx: null, raw: {}, b: {}, rec: {}, done: 0 };
/* what only a winter night has: made when the first one is wanted (30b), not before */
const WNSND = /^(step_snow|step_ice|snslump)$/;
function labStart(wn) {
  wn = wn ? 1 : 0; const on = AU.started || (AU.started = {}); if (on[wn]) return; on[wn] = 1;
  if (wn) auRecWant('winter');
  const got = new Set(), Ws = [];
  const take = (n, i, x, sr) => { if (got.has(n + ':' + i) || AU.rec[n]) return; got.add(n + ':' + i); x.sr = sr; (AU.raw[n] = AU.raw[n] || [])[i] = x; if (AU.ctx) toBuf(n) };
  const N = wn ? 1 : Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1)), done = () => { if (!wn) AU.done = 1 };
  let left = N, sl = 0;
  /* a recording has arrived: no need to make this one any more */
  (AU.labNo = AU.labNo || []).push(n => { for (const w of Ws) try { w.postMessage(n) } catch (e) { } });
  try {
    const parts = labParts(), head = 'const WNSND=' + WNSND + ',labHash=' + labHash + ';' + [soundLab, ...parts, labAll].map(f => f.toString()).join('\n') + '\n';
    for (let k = 0; k < N; k++) {
      /* one job at a time, with a breath between them in which the worker hears what to skip */
      const src = head + `const L=labAll([${parts.map(f => f.name)}]),J=L.J.filter(j=>+WNSND.test(j[0])==${wn}),no=new Set();onmessage=e=>no.add(e.data);let q=${k};` +
        `const go=()=>{while(q<J.length&&no.has(J[q][0]))q+=${N};if(q>=J.length)return postMessage(0);const[n,f,i,,sr]=J[q];q+=${N};L.rate(sr);L.seed(labHash(n)+i*7919);const x=L.trim(n,f(i));` +
        `postMessage([n,i,x,sr],x.ch?x.ch.map(c=>c.buffer):[x.buffer]);setTimeout(go,0)};go();`;
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url); Ws.push(w);
      w.onmessage = e => { if (e.data) take(...e.data); else { w.terminate(); URL.revokeObjectURL(url); if (!--left) done() } };
      w.onerror = () => { w.terminate(); slow() };
    }
  } catch (e) { slow() }
  /* no workers: make everything here, a slice per frame */
  function slow() {
    if (sl) return; sl = 1;
    const L = labAll(labParts()), J = L.J.filter(j => +WNSND.test(j[0]) == wn); let q = 0;
    const go = () => { const t = performance.now(); while (q < J.length && performance.now() - t < 8) { const [n, f, i, , sr] = J[q++]; if (got.has(n + ':' + i) || AU.rec[n]) continue; L.rate(sr); L.seed(labHash(n) + i * 7919); take(n, i, L.trim(n, f(i)), sr) } if (q < J.length) setTimeout(go, 16); else done() };
    go();
  }
}
/* lab output -> AudioBuffers (once there is a context). The raw arrays are let go once copied. */
function toBuf(n) {
  const c = AU.ctx, r = AU.raw[n] || [], b = AU.b[n] = AU.b[n] || [];
  for (let i = 0; i < r.length; i++) {
    const x = r[i]; if (!x) continue;
    let ch = x.ch || [x], q, sr = x.sr || 32000;
    /* old phones refuse low rates: give them 32 kHz */
    try { q = c.createBuffer(ch.length, ch[0].length, sr) } catch (e) { const k = 32000 / sr; ch = ch.map(a => Float32Array.from({ length: a.length * k | 0 }, (_, j) => { const u = j / k, f = u | 0; return a[f] + ((a[f + 1] ?? a[f]) - a[f]) * (u - f) })); q = c.createBuffer(ch.length, ch[0].length, 32000) }
    ch.forEach((a, k) => q.copyToChannel ? q.copyToChannel(a, k) : q.getChannelData(k).set(a));
    q.k = AU_LV[n] || 1; b.push(q); r[i] = null;
  }
}

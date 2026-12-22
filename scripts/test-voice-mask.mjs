// Tests the voice mask (src/js/96d-voice-mask.js) in Node: the same AudioWorklet code, fed a synthetic voice (a
// glottal pulse train with vibrato through vowel formants), 128 samples at a time like a real audio thread.
//   - "No change" passes the voice through untouched.
//   - A high (female-range) voice through "Default male" comes out near 110 Hz, with its formants lowered a little.
//   - A low (male-range) voice through "Default female" comes out near 205 Hz, with its formants raised a little.
//   - A voice already near the target is changed only a little.
//   - It keeps intonation (a rising voice still rises), keeps the loudness about the same, and runs many times
//     faster than real time.
// Writes before/after WAV files to .shots-voice/ to listen to.
// Usage: node scripts/test-voice-mask.mjs
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000;
const ctx = vm.createContext({sampleRate: SR});   // the context's own Math and typed arrays (the host's are slow to call across)
/* inside a function, so Math and the typed arrays are local names: a vm context's own globals are looked up through a
   slow interceptor, which would make the speed figure below meaningless (an AudioWorklet's globals are plain) */
const Mask = vm.runInContext('(() => { const {Math, Float32Array, Float64Array, Uint16Array, sampleRate} = globalThis;\n' + readFileSync(join(root, 'src/js/96d-voice-mask.js'), 'utf8') + '\n;return voiceMaskWorklet() })()', ctx);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };

/* a voice: pulses at f0(t) through three formant resonators, with a little breath */
function voice(sec, f0, F, seed = 1) {
  const n = sec * SR, x = new Float32Array(n);
  let ph = 0, s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < n; i++) {
    const t = i / SR; ph += f0(t) / SR;
    let g = 0; if (ph >= 1) { ph -= 1; g = 1 }
    x[i] = g + rnd() * .02;
  }
  /* glottal roll-off, then the formants */
  let y = 0; for (let i = 0; i < n; i++) { y = y * .96 + x[i]; x[i] = y }
  const out = new Float32Array(n);
  for (const [f, bw, a] of F) {
    const r = Math.exp(-Math.PI * bw / SR), c = 2 * r * Math.cos(2 * Math.PI * f / SR);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const v = x[i] + c * y1 - r * r * y2; y2 = y1; y1 = v; out[i] += v * a }
  }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= .5 / m;
  /* fade in */
  for (let i = 0; i < 2000; i++) out[i] *= i / 2000;
  return out;
}
function run(x, mode) {
  const p = new Mask({processorOptions: {mode}}), out = new Float32Array(x.length);
  /* CPU time of this thread, not wall time: the machine running the tests is often shared and busy */
  const t0 = process.cpuUsage();
  for (let i = 0; i + 128 <= x.length; i += 128) { const o = [new Float32Array(128)]; p.process([[x.subarray(i, i + 128)]], [o]); out.set(o[0], i) }
  const t = process.cpuUsage(t0);
  return {y: out, ms: (t.user + t.system) / 1000};
}
/* pitch of a stretch (autocorrelation, 60-450 Hz) */
function pitchOf(x, a, b) {
  const s = x.subarray(a, b); let best = 0, bl = 0;
  const e0 = s.reduce((q, v) => q + v * v, 0);
  for (let l = Math.floor(SR / 450); l < SR / 60; l++) { let c = 0; for (let i = 0; i + l < s.length; i++) c += s[i] * s[i + l]; c /= e0 * (1 - l / s.length); if (c > best) { best = c; bl = l } }
  /* prefer the shortest strong period */
  for (let k = 2; k <= 4; k++) { const l = Math.round(bl / k); let c = 0; for (let i = 0; i + l < s.length; i++) c += s[i] * s[i + l]; c /= e0 * (1 - l / s.length); if (c > best * .85) { bl = l; break } }
  return SR / bl;
}
/* spectral centroid between 300 and 4000 Hz (a stand-in for where the formants sit) */
function centroid(x, a, b) {
  const n = 4096; let num = 0, den = 0;
  for (let st = a; st + n <= b; st += n) {
    for (let k = Math.round(300 * n / SR); k < 4000 * n / SR; k++) {
      let re = 0, im = 0; for (let i = 0; i < n; i += 2) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / n), v = x[st + i] * w; re += v * Math.cos(2 * Math.PI * k * i / n); im -= v * Math.sin(2 * Math.PI * k * i / n) }
      const m = re * re + im * im; num += m * k * SR / n; den += m;
    }
  }
  return num / den;
}
const rms = (x, a, b) => Math.sqrt(x.subarray(a, b).reduce((q, v) => q + v * v, 0) / (b - a));
const wav = (path, x) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); writeFileSync(path, b) };
mkdirSync(join(root, '.shots-voice'), {recursive: true});

const A = [[800, 90, 1], [1250, 110, .6], [2600, 160, .25]];      // "ah", a woman's formants a bit higher
const Af = A.map(([f, b, a]) => [f * 1.15, b, a]);
const vib = (f) => t => f * (1 + .02 * Math.sin(2 * Math.PI * 5 * t));
const sec = 4, a = SR * 2, b = SR * 4;

/* no change */
const w = voice(sec, vib(215), Af);
let r = run(w, 'off'); let same = true; for (let i = 0; i < w.length; i++) if (r.y[i] !== w[i]) { same = false; break }
ok(same, '"No change" passes the voice through untouched');

/* a woman's voice -> default male */
r = run(w, 'm'); wav(join(root, '.shots-voice/female-in.wav'), w); wav(join(root, '.shots-voice/female-to-male.wav'), r.y);
let p0 = pitchOf(w, a, a + 9600), p1 = pitchOf(r.y, a, a + 9600), c0 = centroid(w, a, b), c1 = centroid(r.y, a, b);
console.log(`     woman ${p0.toFixed(0)} Hz -> ${p1.toFixed(0)} Hz; centroid ${c0.toFixed(0)} -> ${c1.toFixed(0)} Hz; ${(sec * 1000 / r.ms).toFixed(0)}x real time`);
ok(Math.abs(p1 - 110) < 14, 'a high voice through "Default male" lands near 110 Hz (' + p1.toFixed(0) + ' Hz)');
ok(c1 < c0 * .97 && c1 > c0 * .7, 'its formants move down, but much less than the pitch (' + (c1 / c0).toFixed(2) + 'x)');
ok(Math.abs(Math.log(rms(r.y, a, b) / rms(w, a, b))) < Math.log(2.2), 'loudness stays about the same (' + (rms(r.y, a, b) / rms(w, a, b)).toFixed(2) + 'x)');
/* speed: a warm run (the first one includes compiling), best of three, in CPU time */
const spd = Math.max(...[0, 1, 2].map(() => sec * 1000 / run(w, 'm').ms));
ok(spd > 6, 'runs many times faster than real time, in CPU time (' + spd.toFixed(0) + 'x)');

/* a man's voice -> default female */
const mvox = voice(sec, vib(118), A, 7);
r = run(mvox, 'f'); wav(join(root, '.shots-voice/male-in.wav'), mvox); wav(join(root, '.shots-voice/male-to-female.wav'), r.y);
p0 = pitchOf(mvox, a, a + 9600); p1 = pitchOf(r.y, a, a + 9600); c0 = centroid(mvox, a, b); c1 = centroid(r.y, a, b);
console.log(`     man ${p0.toFixed(0)} Hz -> ${p1.toFixed(0)} Hz; centroid ${c0.toFixed(0)} -> ${c1.toFixed(0)} Hz`);
ok(Math.abs(p1 - 205) < 22, 'a low voice through "Default female" lands near 205 Hz (' + p1.toFixed(0) + ' Hz)');
ok(c1 > c0 * 1.03 && c1 < c0 * 1.4, 'its formants move up, but much less than the pitch (' + (c1 / c0).toFixed(2) + 'x)');

/* a man's voice -> default male: little change */
r = run(mvox, 'm'); p1 = pitchOf(r.y, a, a + 9600);
ok(Math.abs(p1 - 110) < 14 && Math.abs(p1 - p0) < 20, 'a voice already near the target changes only a little (' + p0.toFixed(0) + ' -> ' + p1.toFixed(0) + ' Hz)');

/* intonation: a rising voice still rises */
const rise = voice(sec, t => 180 + 25 * t, Af, 3);
r = run(rise, 'm'); wav(join(root, '.shots-voice/rising-to-male.wav'), r.y);
const e1 = pitchOf(r.y, SR * 2, SR * 2 + 9600), e2 = pitchOf(r.y, SR * 3.6, SR * 3.6 + 9600);
ok(e2 > e1 * 1.05, 'intonation stays: a rising voice still rises (' + e1.toFixed(0) + ' -> ' + e2.toFixed(0) + ' Hz)');

console.log(fails ? `${fails} FAILED` : 'voice mask ok');
process.exit(fails ? 1 : 0);

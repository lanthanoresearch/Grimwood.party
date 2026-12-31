// The sums of the voice that goes through the game's server (src/js/96d-voice-relay.js, vrCore), in plain Node:
// the small coding every browser can do, changing the sample rate piece by piece, cutting speech into pieces with nothing
// sent in silence, and the jitter buffer on a calm line, a bumpy one and after a hiccup.
// Usage: node scripts/test-voice-relay.mjs
import {readFileSync} from 'node:fs';
import {speech} from './lib-sound.mjs';
const src = readFileSync(new URL('../src/js/96d-voice-relay.js', import.meta.url), 'utf8'), C = new Function(src.split('/* the piece that takes your voice')[0] + ';return vrCore()')();
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FAIL  ') + t); if (!c) bad++ };
const snr = (a, b, from = 0) => { let s = 0, e = 0; for (let i = from; i < Math.min(a.length, b.length); i++) { s += a[i] * a[i]; e += (a[i] - b[i]) ** 2 } return 10 * Math.log10(s / e) };
const pieces = (x, n) => Array.from({length: Math.floor(x.length / n)}, (_, i) => x.slice(i * n, i * n + n)), join = L => { const o = new Float32Array(L.reduce((n, a) => n + a.length, 0)); let k = 0; for (const a of L) { o.set(a, k); k += a.length } return o };
const best = (a, b, max) => { let m = -99, at = 0; for (let d = 0; d <= max; d++) { const v = snr(a.subarray(500), b.subarray(500 + d)); if (v > m) { m = v; at = d } } return [m, at] };

{ const v48 = speech(4, -20, 125, 3).x, down = new C.Rate(48000, 16000), v = join(pieces(v48, 128).map(p => down.push(p)));
  ok(Math.abs(v.length - v48.length / 3) < 40, `48 to 16 kHz: ${v.length} samples of ${v48.length}`);
  const st = {p: 0, i: 0}, enc = pieces(v, 320).map(p => C.adpcm(p, st)), dec = join(enc.map(C.unAdpcm));
  ok(enc[0].length == 163, 'a piece of 20 ms is 163 bytes'); const q = snr(v, dec); ok(q > 18, `the small coding: ${q.toFixed(1)} dB over its own noise`);
  const lost = pieces(v, 320).map((p, i) => i == 50 ? new Float32Array(320) : C.unAdpcm(enc[i])); ok(snr(v.subarray(51 * 320), join(lost).subarray(51 * 320)) > 18, 'a lost piece harms no other'); 
  const up = new C.Rate(16000, 48000), back = join(pieces(v, 320).map(p => up.push(p))), low = new C.Rate(48000, 16000), again = low.push(back), [m] = best(v, again, 60); ok(m > 25, `16 to 48 kHz and back, piece by piece: ${m.toFixed(1)} dB, no seams`);
  for (const sr of [44100, 24000, 96000]) { const n = 440, s = Float32Array.from({length: sr}, (_, i) => .5 * Math.sin(2 * Math.PI * n * i / sr)), r = new C.Rate(sr, 48000), y = join(pieces(s, 128).map(p => r.push(p))); let e = 0; for (let i = 2000; i < y.length - 10; i++) e = Math.max(e, Math.abs(y[i + 1] - 2 * Math.cos(2 * Math.PI * n / 48000) * y[i] + y[i - 1])); ok(e < .004 && Math.abs(y.length - 48000 * (s.length - s.length % 128) / sr) < 60, `a tone from ${sr} Hz stays one tone (${e.toFixed(5)})`) } }
{ const x = new Float32Array(48000 * 3); for (let i = 48000; i < 57600; i++) x[i] = .2 * Math.sin(i / 20); for (let i = 57600; i < 96000; i++) x[i] = .0004 * Math.sin(i / 3);
  const got = []; let ends = 0; const cut = new C.Cut(48000, 16000, (p, f) => got.push([p, f]), () => ends++); for (const p of pieces(x, 128)) cut.push(p);
  ok(got.length >= 24 && got.length <= 28, `200 ms of voice, then only hiss with the key held: ${got.length} pieces, not 150`); ok(got.filter(g => g[1]).length == 1 && got[0][1] && ends == 1, 'one beginning, one end'); }
{ /* a line. arrive: when each pair of pieces gets here; what is heard of them and how late */
  const run = arrive => { const L = new C.Line(), late = []; let out = 0, gaps = 0; arrive.forEach((t, i) => { for (const k of [0, 1]) { const at = L.put(t, .02, !i && !k, false); if (at < 0) out++; else { late.push(at - (i * .04 + k * .02)); if (L.gap && i) gaps++ } } }); return {late, out, gaps, L} };
  let r = run(Array.from({length: 500}, (_, i) => i * .04 + .04 + .03)); ok(!r.out && !r.gaps && Math.max(...r.late) < .16, `a calm line: nothing lost, ${Math.round(r.late.at(-1) * 1e3)} ms from being said to being heard (30 of them the line)`);
  let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; let last = 0; r = run(Array.from({length: 500}, (_, i) => last = Math.max(last, i * .04 + .07 + rnd() * .09))); ok(r.gaps < 12 && r.out < 10, `a bumpy one (90 ms): ran dry ${r.gaps} times in 20 s, ${r.out} pieces left out, ${Math.round(r.late.at(-1) * 1e3)} ms`);
  r = run(Array.from({length: 500}, (_, i) => { const t = i * .04 + .07; return t > 4 && t < 5.5 ? 5.5 : t })); const end = r.late.at(-1); ok(end < .4, `after a stop of 1.5 s the voice is ${Math.round(end * 1e3)} ms behind, not 1500`);
  const L = r.L; let t = 20.05, q = 0; for (let i = 0; i < 60; i++, t += .02) if (L.put(t, .02, false, true) < 0) q++; ok(q > 2 && L.at - t < .2, 'and in the next quiet moment it has caught up');
  const F = new C.Line(); let n = 0; for (let t = 0; t < 60; t += .04) for (let k = 0; k < 2; k++) if (F.put(t, .045, true, false) >= 0) n++; ok(F.at - 60 < .5, `somebody whose every piece says it is the first of a stretch gets no queue of their own (${(F.at - 60).toFixed(2)} s)`); }
console.log(bad ? bad + ' failed' : 'voice through the server: sums ok'); process.exit(bad ? 1 : 0);

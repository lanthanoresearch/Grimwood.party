// Runs the sound lab (src/js/60..63c, the monsters' voices in 69p and 69q) in Node, outside the browser: times every job and reports levels.
// Usage: node scripts/audio-lab-node.mjs [filter-regex]
// Used by scripts/test-audio.mjs too (export runLab).
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export function labSource() {
  const files = ['60-audio.js', '61-audio-voices.js', '62-audio-things.js', '63-audio-nature.js', '63b-audio-wild.js', '63c-audio-gear.js'];
  // (of the monsters' own voices only the part for the lab: the rest of those files is for the game)
  const own = [['69p-pale-voice.js', 'labPale'], ['69q-skin-voice.js', 'labSkin'], ['63d-audio-heli.js', 'labHeli'], ['69r-shrike-voice.js', 'labShrike']].map(([f, n]) => { const s = readFileSync(join(root, 'src/js', f), 'utf8'), a = s.indexOf('function ' + n); return s.slice(a, s.indexOf('\n}\n', a) + 3) });
  return [...files.map(f => readFileSync(join(root, 'src/js', f), 'utf8')), ...own].join('\n');
}
export function runLab(filter = null, onJob = null) {
  const src = labSource();
  // only the function declarations are needed: soundLab, labPeople, labThings, labNature, labAll, labHash
  const mk = new Function('navigator', 'Worker', src + '\nreturn {labAll:()=>labAll(labParts()), labHash};');
  const {labAll, labHash} = mk({hardwareConcurrency: 1}, null);
  const L = labAll(), out = {};
  for (const [n, f, i, , sr] of L.J) {
    if (filter && !filter.test(n)) continue;
    L.rate(sr); L.seed(labHash(n) + i * 7919);
    const t = process.cpuUsage().user / 1e3, x = L.trim(n, f(i)), ms = process.cpuUsage().user / 1e3 - t;
    x.sr = sr; (out[n] = out[n] || [])[i] = x;
    if (onJob) onJob(n, i, x, ms);
  }
  return {out, SR: L.SR};
}
// in-place radix-2 FFT
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let l = 2; l <= n; l <<= 1) {
    const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const p = i + k, q = p + l / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const c2 = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = c2 } }
  }
}
export function stats(x, SR) {
  const ch = x.ch || [x];
  let pk = 0, s = 0, n = 0, dc = 0, nan = 0;
  for (const a of ch) for (let i = 0; i < a.length; i++) { const v = a[i]; if (!isFinite(v)) { nan++; continue } pk = Math.max(pk, Math.abs(v)); s += v * v; dc += v; n++ }
  const rms = Math.sqrt(s / n);
  // spectral centroid and the share of energy below 200 Hz, from a few 2048-point frames
  const a = ch[0], N = 2048, frames = Math.min(8, Math.floor(a.length / N));
  let num = 0, den = 0, lo = 0; const bands = [0, 0, 0, 0];
  for (let f = 0; f < frames; f++) {
    const o = Math.floor((a.length - N) * (f + .5) / frames), re = new Float64Array(N), im = new Float64Array(N);
    for (let j = 0; j < N; j++) re[j] = a[o + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / N));
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const m = re[k] * re[k] + im[k] * im[k], hz = k * SR / N; num += m * hz; den += m; if (hz < 200) lo += m; bands[hz < 200 ? 0 : hz < 1000 ? 1 : hz < 4000 ? 2 : 3] += m }
  }
  return {dur: ch[0].length / SR, ch: ch.length, peak: pk, rms, crest: pk / (rms || 1e-9), dc: dc / n, nan, centroid: den ? num / den : 0, low: den ? lo / den : 0, bands: bands.map(b => den ? b / den : 0)};
}
if (process.argv[1] && process.argv[1].endsWith('audio-lab-node.mjs')) {
  const re = process.argv[2] ? new RegExp(process.argv[2]) : null;
  let tot = 0, secs = 0, bytes = 0; const per = {};
  const {SR} = runLab(re, (n, i, x, ms) => {
    tot += ms; const st = stats(x, x.sr); secs += st.dur * st.ch; bytes += st.dur * st.ch * x.sr * 4;
    const p = per[n] = per[n] || {n: 0, ms: 0, dur: 0, peak: 0, rms: 0, cen: 0, nan: 0, sr: x.sr};
    p.n++; p.ms += ms; p.dur += st.dur; p.peak = Math.max(p.peak, st.peak); p.rms += st.rms; p.cen += st.centroid; p.nan += st.nan;
  });
  for (const [n, p] of Object.entries(per)) console.log(n.padEnd(12), String(p.sr / 1000).padStart(2) + 'k', String(p.n).padStart(2), (p.ms.toFixed(0) + 'ms').padStart(8), (p.dur.toFixed(1) + 's').padStart(7), 'pk', p.peak.toFixed(2), 'rms', (p.rms / p.n).toFixed(3), 'cen', (p.cen / p.n).toFixed(0).padStart(5), p.nan ? 'NaN!' : '');
  console.log('total', (tot / 1000).toFixed(1), 's cpu,', secs.toFixed(0), 's of audio,', (bytes / 1e6).toFixed(1), 'MB');
}

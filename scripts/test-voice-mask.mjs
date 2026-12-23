// Tests the voice mask (src/js/96d-voice-mask.js) in Node: the same AudioWorklet code, fed a synthetic voice (a
// glottal pulse train with vibrato through vowel formants), 128 samples at a time like a real audio thread.
//   - "No change" passes the voice through untouched.
//   - A high (female-range) voice through "Default male" comes out near 110 Hz, with its formants lowered a little.
//   - A low (male-range) voice through "Default female" comes out near 205 Hz, with its formants raised a little.
//   - A voice already near the target is changed only a little.
//   - It keeps intonation (a rising voice still rises), keeps the loudness about the same, and runs many times
//     faster than real time.
//   - Every press starts on the masked voice, never on your own (the microphone closes between presses).
//   - It is live (owner msg 100): the masked voice comes out at most ~30 ms behind ("Default male" ~19 ms,
//     "Default female" ~29 ms; a plain 2048 window was 40), and stays clean (as periodic as the voice that went in).
//   - The microphone gate (the same file): opens within 2 ms of the first sound, holds through the gaps between
//     words, closes after them, lets a key click through only briefly, and push to talk acts within one block.
//   - Its echo watch: the others' voices coming back into the microphone are noticed within 10 s of talk (short presses add up); people
//     talking over each other, or taking turns, for 20 minutes are not taken for an echo.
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
const [Mask, Gate] = vm.runInContext('(() => { const {Math, Float32Array, Float64Array, Uint16Array, sampleRate} = globalThis;\n' + readFileSync(join(root, 'src/js/96d-voice-mask.js'), 'utf8') + '\n;return [voiceMaskWorklet(), voiceGateWorklet()] })()', ctx);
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
/* where the formants go, as a mean over a few starting points: how the harmonics' phases happen to fall moves the figure
   of a single run by 10% either way (0.64 to 0.81 for the woman) */
const formants = (x, mode, a, b) => { let s = 0; for (let i = 0; i < 5; i++) s += centroid(run(x.subarray(i * 777), mode).y, a, b - 4096) / 5; return s };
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
let p0 = pitchOf(w, a, a + 9600), p1 = pitchOf(r.y, a, a + 9600), c0 = centroid(w, a, b), c1 = formants(w, 'm', a, b);
console.log(`     woman ${p0.toFixed(0)} Hz -> ${p1.toFixed(0)} Hz; centroid ${c0.toFixed(0)} -> ${c1.toFixed(0)} Hz; ${(sec * 1000 / r.ms).toFixed(0)}x real time`);
ok(Math.abs(p1 - 110) < 14, 'a high voice through "Default male" lands near 110 Hz (' + p1.toFixed(0) + ' Hz)');
ok(c1 < c0 * .97 && c1 > c0 * .65, 'its formants move down, but much less than the pitch (' + (c1 / c0).toFixed(2) + 'x)');
ok(Math.abs(Math.log(rms(r.y, a, b) / rms(w, a, b))) < Math.log(2.2), 'loudness stays about the same (' + (rms(r.y, a, b) / rms(w, a, b)).toFixed(2) + 'x)');
/* speed: a warm run (the first one includes compiling), best of three, in CPU time */
const spd = Math.max(...[0, 1, 2].map(() => sec * 1000 / run(w, 'm').ms));
ok(spd > 6, 'runs many times faster than real time, in CPU time (' + spd.toFixed(0) + 'x)');

/* a man's voice -> default female */
const mvox = voice(sec, vib(118), A, 7);
r = run(mvox, 'f'); wav(join(root, '.shots-voice/male-in.wav'), mvox); wav(join(root, '.shots-voice/male-to-female.wav'), r.y);
p0 = pitchOf(mvox, a, a + 9600); p1 = pitchOf(r.y, a, a + 9600); c0 = centroid(mvox, a, b); c1 = formants(mvox, 'f', a, b);
console.log(`     man ${p0.toFixed(0)} Hz -> ${p1.toFixed(0)} Hz; centroid ${c0.toFixed(0)} -> ${c1.toFixed(0)} Hz`);
/* the microphone closes between presses (96e): every press starts on the masked voice at once. It must not slide there
   from your own pitch: that would let your real voice out at the start of every press */
for (const [who, x, mode, want] of [['woman', w, 'm', 110], ['man', mvox, 'f', 205]]) {
  const p = new Mask({processorOptions: {mode}}), y = new Float32Array(x.length), T = SR * 2;
  for (let i = 0; i + 128 <= x.length; i += 128) {
    if (i >= T && i < T + 128) for (let k = 0; k < 400; k++) p.process([[]], [[new Float32Array(128)]]);   // a second without a microphone
    const o = [new Float32Array(128)]; p.process([[x.subarray(i, i + 128)]], [o]); y.set(o[0], i);
  }
  const f = pitchOf(y, T + SR * .05, T + SR * .15);
  ok(Math.abs(f / want - 1) < .1, `the next press of a ${who} starts on the masked voice (${f.toFixed(0)} Hz over its first tenth of a second)`);
}
/* (the very first press of all: nobody knows the pitch yet, a fair guess straight away) */
for (const [who, x, mode, up] of [['woman', w, 'm', 0], ['man', mvox, 'f', 1]]) {
  const y = run(x, mode).y, f = pitchOf(y, SR * .06, SR * .14), f0 = pitchOf(x, SR * .06, SR * .14);
  ok(up ? f > f0 * 1.15 : f < f0 * .9, `the very first word of a ${who} is masked too (${f0.toFixed(0)} -> ${f.toFixed(0)} Hz)`);
}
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

/* ---------- live: how far behind the masked voice comes out, and how clean it stays ---------- */
/* delay: syllables switched on and off every 100 ms; the shift that best lines up the loudness of input and output */
function delayOf(mode) {
  const x = voice(3, t => 150, [[700, 90, 1], [1200, 110, .5]], 5); for (let i = 0; i < x.length; i++) if (Math.floor(i / SR / .1) % 2) x[i] = 0;
  const y = run(x, mode).y, env = a => { const e = new Float32Array(a.length); let v = 0; for (let i = 0; i < a.length; i++) { v = Math.max(Math.abs(a[i]), v * .995); e[i] = v } return e };
  const ex = env(x), ey = env(y); let best = -1, bl = 0;
  for (let l = 0; l < SR * .08; l += 24) { let c = 0; for (let i = SR; i < 2.8 * SR; i += 8) c += ex[i] * ey[i + l]; if (c > best) { best = c; bl = l } }
  return bl / SR * 1000;
}
/* clean: the best normalised autocorrelation (60-450 Hz) over 40 ms frames, averaged (1 = perfectly periodic) */
function harm(x, a, b) { let tot = 0, n = 0; const L = 1920; for (let s = a; s + L * 2 <= b; s += L) { const f = x.subarray(s, s + L * 2); let e0 = 0; for (let i = 0; i < L; i++) e0 += f[i] * f[i]; let best = 0; for (let l = Math.floor(SR / 450); l < SR / 60; l++) { let c = 0, e1 = 0; for (let i = 0; i < L; i++) { c += f[i] * f[i + l]; e1 += f[i + l] * f[i + l] } c /= Math.sqrt(e0 * e1) + 1e-12; if (c > best) best = c } tot += best; n++ } return tot / n }
const dM = delayOf('m'), dF = delayOf('f');
ok(dM <= 24, '"Default male" is live: the voice comes out ' + dM.toFixed(1) + ' ms behind (was 40)');
ok(dF <= 32, '"Default female" is live: the voice comes out ' + dF.toFixed(1) + ' ms behind (was 38)');
for (const [k, x, m] of [['woman -> male', w, 'm'], ['man -> female', mvox, 'f'], ['man -> male', mvox, 'm'], ['deep man -> female', voice(sec, vib(95), A, 9), 'f']]) {
  const h0 = harm(x, a, b), h1 = harm(run(x, m).y, a, b);
  ok(h1 > .93 && h1 > h0 - .03, `${k} stays clean (periodicity ${h0.toFixed(3)} -> ${h1.toFixed(3)})`);
}

/* ---------- the microphone gate ---------- */
function gate(x, opts, ctl) {
  const g = new Gate({processorOptions: {mode: 'open', en: true, sens: .5, ...opts}}), y = new Float32Array(x.length), msgs = [];
  g.port = {postMessage: d => msgs.push([d, 0])};
  for (let i = 0; i + 128 <= x.length; i += 128) { if (ctl) ctl(g, i); const o = [new Float32Array(128)]; g.process([[x.subarray(i, i + 128)], [x.subarray(i, i + 128)]], [o]); y.set(o[0], i); for (const m of msgs) if (!m[1]) m[1] = i + 128 }
  return {y, msgs};
}
const firstAbove = (y, from, v) => { for (let i = from; i < y.length; i++) if (Math.abs(y[i]) > v) return i; return -1 };
const lastAbove = (y, v) => { for (let i = y.length - 1; i >= 0; i--) if (Math.abs(y[i]) > v) return i; return -1 };
{
  /* a word after silence: a 150 Hz voice switched on at 0.5 s, sharp */
  /* (with the faint noise of a room under it, which alone never opens the gate) */
  let sd = 5; const hiss = () => ((sd = (sd * 16807) % 2147483647) / 2147483647 - .5) * .006;
  const x = new Float32Array(SR * 2), v = voice(2, t => 150, A, 11); for (let i = 0; i < x.length; i++) x[i] = (i >= SR / 2 && i < SR * 1.2 ? v[i] : 0) + hiss();
  ok(lastAbove(gate(x.map((q, i) => i >= SR / 2 && i < SR * 1.2 ? hiss() : q), {}).y, 1e-6) < 0, 'the room\'s faint noise alone never opens the gate');
  const r = gate(x, {});
  /* where the input first reaches half its level, the output must too, within 2 ms */
  const tin = firstAbove(x, 0, .1), tout = firstAbove(r.y, 0, .1);
  ok(tout >= 0 && (tout - tin) / SR * 1000 < 2, 'open mic: the gate lets the first sound of a word through within 2 ms (' + ((tout - tin) / SR * 1000).toFixed(2) + ' ms)');
  const end = lastAbove(r.y, .001) / SR - 1.2;
  ok(end > .35 && end < .6, 'it stays open a little after the word, then closes (' + (end * 1000).toFixed(0) + ' ms after)');
  /* the same word with 200 ms pauses inside it: no holes */
  const x2 = new Float32Array(SR * 2); for (let i = SR / 2; i < SR * 1.5; i++) x2[i] = Math.floor((i - SR / 2) / (SR * .2)) % 2 ? 0 : v[i];
  const y2 = gate(x2, {}).y; let lost = 0; for (let i = SR / 2; i < SR * 1.5; i++) if (Math.abs(x2[i]) > .05 && Math.abs(y2[i] - x2[i]) > .02) lost++;
  ok(lost < SR * .003, 'pauses between words do not cut the next word (' + (lost / SR * 1000).toFixed(1) + ' ms changed)');
  /* a key click (5 ms) opens it only briefly */
  const x3 = new Float32Array(SR).map(hiss); for (let i = SR / 2; i < SR / 2 + 240; i++) x3[i] = (i % 7 < 3 ? .4 : -.4) * (1 - (i - SR / 2) / 240);
  const e3 = lastAbove(gate(x3, {}).y, 1e-3) / SR - .5;
  ok(e3 < .2, 'a key click keeps the gate open only briefly (' + (e3 * 1000).toFixed(0) + ' ms)');
  /* muted: nothing */
  ok(lastAbove(gate(x, {en: false}).y, 1e-6) < 0, 'muted, nothing goes out');
  /* push to talk: closed while speaking, opens on the press within one block */
  const x4 = new Float32Array(SR * 2); for (let i = 0; i < x4.length; i++) x4[i] = v[i % v.length] || .2;
  const press = SR;
  const r4 = gate(x4, {mode: 'ptt'}, (g, i) => { if (i >= press && !g.ptt) g.port.onmessage ? g.port.onmessage({data: {ptt: true}}) : (g.ptt = true) });
  const t4 = firstAbove(r4.y, 0, .01);
  ok(t4 >= press && (t4 - press) / SR * 1000 < 3, 'push to talk: silent until the press, heard within ' + ((t4 - press) / SR * 1000).toFixed(2) + ' ms of it');
  ok(r4.msgs.some(m => m[0].talk === true) && r.msgs.some(m => m[0].talk === false), 'the page is told when talking starts and stops');
}

/* ---------- the echo watch ---------- */
{
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  /* someone talking: syllables of uneven length and loudness, a pause after a few words (noise in that shape is enough
     here: only the loudness counts) */
  const talker = g => { let left = 0, lv = 0, k = 0, e = 0; return () => { if (left-- <= 0) { k++; const on = k % 2; lv = on ? .25 + rnd() * .75 : 0; left = SR * (on ? .08 + rnd() * .2 : rnd() < .2 ? .3 + rnd() * 1.2 : .03 + rnd() * .1) } e += (lv - e) * .002; return e * (rnd() - .5) * g } };
  /* seconds of (microphone, played) made by f; when the watch says echo */
  const watch = (sec, f, held) => {
    const g = new Gate({processorOptions: {mode: 'open', en: true, sens: .5, ew: true}}), out = [new Float32Array(128)]; let at = 0;
    g.port = {postMessage: d => { if (d.echo && !at) at = i * 128 / SR }}; let i = 0;
    for (; i < sec * SR / 128 && !at; i++) { const m = new Float32Array(128), p = new Float32Array(128); for (let k = 0; k < 128; k++) f(m, p, k, i * 128 / SR); if (held) { g.en = held(i * 128 / SR); if (!g.en) m.fill(0) } g.process([[m], [m], [p]], [out]) }
    return at;
  };
  const D = Math.round(.12 * SR), ring = new Float32Array(D); let w = 0, o = talker(.8);
  const t = watch(40, (m, p, k) => { p[k] = o(); m[k] = ring[w] * .4 + (rnd() - .5) * .002; ring[w] = p[k]; w = (w + 1) % D });
  ok(t > 0 && t <= 10.1, 'the others heard by the microphone are noticed after ' + t.toFixed(1) + ' s of talk');
  /* the microphone is closed between presses: short presses add up */
  o = talker(.8); ring.fill(0);
  const t2 = watch(60, (m, p, k) => { p[k] = o(); m[k] = ring[w] * .4 + (rnd() - .5) * .002; ring[w] = p[k]; w = (w + 1) % D }, s => s % 5 < 3);
  ok(t2 > 0 && t2 <= 25, 'also over presses of 3 s with the microphone closed in between (' + t2.toFixed(1) + ' s)');
  o = talker(.8); let u = talker(.6);
  ok(!watch(600, (m, p, k) => { p[k] = o(); m[k] = u() + (rnd() - .5) * .002 }), 'talking over each other for 10 minutes is not taken for an echo');
  o = talker(.8); u = talker(.6);
  ok(!watch(600, (m, p, k, s) => { const mine = s % 7 < 3; p[k] = mine ? 0 : o(); m[k] = (mine ? u() : 0) + (rnd() - .5) * .002 }), 'nor is taking turns');
}

console.log(fails ? `${fails} FAILED` : 'voice mask ok');
process.exit(fails ? 1 : 0);

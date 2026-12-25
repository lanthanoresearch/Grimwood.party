// Every voice loud enough and equally loud, whatever the microphone (owner messages 268 and 326). First the leveller and the
// limiter in plain Node (the very code of the audio thread, src/js/96d-voice-level.js), then the whole chain of the built game
// in a page (playwright), rendered offline against its own wind (scripts/lib-sound.mjs).
// Usage: node scripts/test-voice-loud.mjs [node]     node: without the page
import {readFileSync} from 'node:fs'; import {join} from 'node:path';
import {ROOT, speech, kFilter, loudIn, peakOf, soundPage} from './lib-sound.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FAIL  ') + t); if (!c) bad++ }, n1 = x => x.toFixed(1), SR = 48000;
globalThis.sampleRate = SR;
const M = new Function(readFileSync(join(ROOT, 'src/js/96d-voice-level.js'), 'utf8').split('/* once: whoever')[0] + ';const C=vLevelCore();return {VLEV,C,W:voiceLevelWorklet(C)}')();
const run = (node, ch, outs = 1) => { const N = ch[0].length, o = Array.from({length: outs}, () => new Float32Array(N)); for (let i = 0; i + 128 <= N; i += 128) node.process([ch.map(c => c.subarray(i, i + 128))], [o.map(c => c.subarray(i, i + 128))]); return o };
const level = (x, known) => { const n = new M.W.GWLevel({processorOptions: {to: M.VLEV.to, guess: M.VLEV.guess, known}}); return {y: run(n, [x])[0], C: n.C} };
const limit = ch => run(new M.W.GWLim({processorOptions: {top: M.VLEV.top}}), ch, ch.length);
const L = (x, spans) => loudIn(kFilter([x], SR), SR, spans);
{
  const got = [], first = [];
  for (const db of [-42, -30, -20, -12]) { const s = speech(9, db, 125, 3), {y} = level(s.x), a = L(y, s.words.filter(w => w[0] > 2)), p = L(y, s.pauses.filter(w => w[0] > 2)); got.push(a); first.push(L(y, [s.words[0]])); ok(a - p > 15, `a microphone at ${db} dB: words ${n1(a)}, pauses ${n1(p)} (hiss and breath stay down)`) }
  ok(Math.max(...got) - Math.min(...got) < 3, `after two seconds all of them within 3 dB (${got.map(n1).join(', ')})`);
  ok(Math.max(...first) - Math.min(...first) < 6, `and within 6 dB in the very first words (${first.map(n1).join(', ')})`);
}
{
  const a = speech(6, -26, 125, 3), w = speech(5, -40, 125, 5), sh = speech(5, -7, 125, 6), x = new Float32Array(16 * SR); x.set(a.x); x.set(w.x, 6 * SR); x.set(sh.x, 11 * SR);
  const {y} = level(x), at = (s, t) => s.words.map(q => [q[0] + t, q[1] + t]), n = L(y, a.words), wh = L(y, at(w, 6)), z = limit([y, y])[0];
  ok(wh - n > -11, `a whisper 14 dB under their voice arrives ${n1(n - wh)} dB under it`);
  ok(L(z, at(sh, 11)) - n < 8, `a shout 19 dB over it arrives ${n1(L(z, at(sh, 11)) - n)} dB over it`);
}
{
  const s = speech(5, -10, 125, 8), x = s.x.map(v => v * 4), y = limit([x, x.map(v => v * .5)]), quiet = limit([speech(3, -26, 125, 2).x])[0];
  ok(peakOf(y) <= M.VLEV.top + 1e-3, `far too loud: no sample over ${M.VLEV.top} (${peakOf(y).toFixed(3)})`);
  ok(Math.abs(loudIn(kFilter([y[0]], SR), SR, s.words) - loudIn(kFilter([y[1]], SR), SR, s.words) - 6.02) < .1, 'left and right turned down together');
  ok(Math.abs(L(quiet, [[0, 3]]) - L(speech(3, -26, 125, 2).x, [[0, 3]])) < .05, 'nothing done to what is not too loud');
  const t = new Float32Array(SR); t[1000] = 2; const q = limit([t])[0], late = q.findIndex(v => Math.abs(v) > .1) - 1000; ok(late >= 0 && late / 48 <= 2, `${(late / 48).toFixed(2)} ms late`);
}
{
  const s = speech(3, -36, 125, 3), {y} = level(s.x, -36); ok(Math.abs(L(y, [s.words[0]]) - L(level(speech(3, -20, 125, 3).x, -20).y, [s.words[0]])) < 1.5, 'somebody known from before is right from the first word');
  const h = new Float32Array(8 * SR).map(() => (Math.random() - .5) * .004), {C} = level(h); ok(Math.abs(C.L - M.VLEV.guess) < 4, 'a microphone that only hisses is never turned up');
}
if (process.argv[2] != 'node') {
  const S = await soundPage(), wind = {w: .86}, beside = await S.run({dur: 7, sc: wind, voices: [{db: -30, d: 1.5}]}); ok(!beside.err, 'the chain runs ' + beside.err);
  const got = {}; for (const [db, d] of [[-40, 1.5], [-20, 1.5], [-12, 1.5]]) { const r = await S.run({dur: 6, quiet: 1, voices: [{db, d}]}); if (r.err) { ok(false, r.err); break } got[db + ' ' + d] = r }
  const w = k => got[k].words, near = [w('-40 1.5'), w('-20 1.5'), w('-12 1.5')];
  ok(beside.words - beside.gameIn >= 9, `beside you on a windy night: ${n1(beside.words - beside.gameIn)} dB over the woods (${n1(beside.words)} and ${n1(beside.gameIn)} LUFS)`);
  ok(beside.over == 0, `and no sample over full scale (${beside.sumPk.toFixed(2)})`);
  ok(Math.max(...near) - Math.min(...near) < 3, `three microphones as they arrive: ${near.map(n1).join(', ')} LUFS`);
  const far = [1.5, 10, 25, 50, 90], go = await S.run({dur: 20, quiet: 1, voices: [{db: -20, at: far, each: 4}]}), a = go.at;
  ok(!go.err && a[0] > a[1] + 3 && a[1] > a[2] + 3 && a[2] > a[3] + 3 && a[4] < -60, `walking away, ${far.join(', ')} m: ${a.map(n1).join(', ')} LUFS ${go.err}`);
  const both = await S.run({dur: 6, sc: {w: .95, r: 1, s: 1, wet: 1}, voices: [{db: -12, d: 1.5}, {db: -20, d: 1.5, a: -.6}, {db: -30, d: 2, a: .8}]});
  ok(both.voicePk <= M.VLEV.top + .01 && !both.err, `three people at once in a storm: voices peak at ${both.voicePk.toFixed(2)} ${both.err}`);
  ok(!S.errs.length, 'no errors ' + S.errs.join(' | ')); await S.close();
}
console.log(bad ? bad + ' failed' : 'voices ok'); process.exit(bad ? 1 : 0);

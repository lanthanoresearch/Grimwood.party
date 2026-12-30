/* ===== Notes the game strikes itself: a task done, somebody who joins, an achievement =====
   A struck bowl: each note is a pair of tones a hair apart, so it breathes, its overtones die first, and a soft mallet touches
   it. Made once, kept, and played like every other sound (69: its place in the mixer, the echo of the wood). */
const AU_BELL = {};
/* notes: [frequency, level, when, how long it rings] */
function auBell(key, notes, vol) {
  const c = AU.ctx; if (!auLive() || !AU.bus) return null;
  let b = AU_BELL[key];
  if (!b) {
    const sr = 24000, len = Math.max(...notes.map(n => n[2] + n[3])) + .1, n = len * sr | 0, x = new Float32Array(n);
    for (const [f, a, at, d] of notes) for (const [k, g, q] of [[1, 1, 1], [2.76, .13, .4], [5.4, .035, .18]]) {
      const hz = f * k; if (hz > 5000) continue; const s = at * sr | 0, e = min(n, s + d * q * sr | 0), w = TAU * hz / sr, w2 = TAU * (hz + .5) / sr, fall = -6 / (d * q * sr);
      for (let i = s; i < e; i++) { const t = i - s; x[i] += a * g * min(1, t / (.009 * sr)) * exp(t * fall) * (.6 * sin(w * t) + .4 * sin(w2 * t)) }
    }
    for (const [, a, at] of notes) { let y = 0; const s = at * sr | 0; for (let i = 0; i < .02 * sr && s + i < n; i++) { y += .12 * ((random() * 2 - 1) - y); x[s + i] += y * .18 * a * (1 - i / (.02 * sr)) * min(1, i / 40) } }
    b = AU_BELL[key] = c.createBuffer(1, n, sr); b.getChannelData(0).set(x);
  }
  return auPlay(b, { vol, send: .22, pri: 3, raw: 1 });
}

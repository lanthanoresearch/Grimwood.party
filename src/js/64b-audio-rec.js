/* ===== The real recordings =====
   assets/audio/*.mp3, cut and levelled by scripts/audio/bake.py (public domain; who made them: assets/CREDITS.md). They are
   fetched one after the other once sound is on, the voices first. Until a group is there, or if it never comes, the lab's
   own sound plays: nothing waits for them. The browser decodes them off the main thread; clips are pieces of one long
   buffer, never copied. What a recording replaces is let go again. */
const AU_RECORDER = { on: 0, order: ['men', 'women', 'steps', 'beast', 'things', 'water', 'wild', 'woods', 'music'] };
async function auRecStart() {
  if (AU_RECORDER.on || AU.offline || window.__noRec) return; AU_RECORDER.on = 1;
  /* on a connection that is paid by the megabyte the lab's sounds stay */
  if (navigator.connection && navigator.connection.saveData) return;
  for (const g of AU_RECORDER.order) for (let n = 0; n < 3 && !AU.recOn?.[g]; n++) {
    try { await auRecLoad(g) } catch (e) { await new Promise(r => setTimeout(r, 4000 * (n + 1))) }
  }
}
async function auRecLoad(g) {
  const [size, ver, rate, banks] = AU_REC[g], r = await fetch('assets/audio/' + g + '.mp3?v=' + ver); if (!r.ok) throw 0;
  const raw = await r.arrayBuffer(); if (raw.byteLength != size) throw 0;   // cut off on the way
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, 1, rate || (auLow() && /^(water|wild|woods)$/.test(g) ? 16000 : auCfg().rate));   // (long and dull: a phone keeps them at half the memory)
  auRecTake(g, banks, await new Promise((ok, no) => { const p = o.decodeAudioData(raw, ok, no); p && p.catch && p.catch(no) }));
}
/* a decoder may add some silence in front: the click at .05 s says how much */
function auRecTake(g, banks, b) {
  const x = b.getChannelData(0), sr = b.sampleRate, n = min(x.length, sr * .3 | 0); let i = 0; while (i < n && abs(x[i]) < .3) i++;
  if (i >= n) return; const t0 = i / sr - .05;
  for (const k in banks) {
    AU.rec[k] = banks[k].map(([off, dur, lv, w]) => ({ b, off: off + t0, dur, k: lv, w }));
    AU.labSkip && AU.labSkip(k); if (k != 'L_wind') { delete AU.b[k]; delete AU.raw[k] }
  }
  (AU.recOn || (AU.recOn = {}))[g] = 1;
}

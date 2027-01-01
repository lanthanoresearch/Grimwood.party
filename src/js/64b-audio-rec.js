/* ===== The real recordings =====
   assets/audio/*.mp3, cut and levelled by scripts/audio/bake.py (public domain; who made them: assets/CREDITS.md). They are
   fetched once sound is on, a few at a time, what is heard first at the front: voices, steps, the wood and its weather. Until a group is there, or if it never comes, the lab's
   own sound plays: nothing waits for them. What only a winter night needs comes with the first one (labStart(1)), a
   monster's own voice with the first night that has one of its kind (auRecMon): those come before the rest. The browser
   decodes them off the main thread; clips are pieces of one long buffer, never copied. What a recording replaces is let go again. */
const AU_RECORDER = { on: 0, i: -1, order: ['steps', 'woods', 'men', 'women', 'field', 'beast', 'things', 'gear', 'water', 'wild', 'more', 'music'] };
async function auRecStart() {
  if (AU_RECORDER.on || AU.offline || window.__noRec) return; AU_RECORDER.on = 1;
  /* on a connection that is paid by the megabyte the lab's sounds stay */
  if (navigator.connection && navigator.connection.saveData) return;
  const R = AU_RECORDER, one = async () => { while (R.i + 1 < R.order.length) await auRecTry(R.order[++R.i]) };   // (what is wanted meanwhile comes next)
  await Promise.all(Array.from({length: auLow() ? 2 : 3}, one));
  AU_RECORDER.on = 2;
}
async function auRecTry(g) {
  for (let n = 0; n < 3 && AU_REC[g] && !AU.recOn?.[g]; n++) try { await auRecLoad(g) } catch (e) { await new Promise(r => setTimeout(r, 4000 * (n + 1))) }
}
function auRecWant(g) { const R = AU_RECORDER; if (R.order.includes(g)) return; R.order.splice(R.i + 1, 0, g); if (R.on == 2) { R.i++; auRecTry(g) } }
/* the kinds of monster in this night, by their number (39b); the Beast's is always there */
const AU_MONREC = [, ['pale'], ['skin', 'calls'], ['shrike']];
function auRecMon() { for (const e of G.ents || []) if (e.mon && AU_MONREC[e.mtype]) AU_MONREC[e.mtype].forEach(auRecWant) }
async function auRecLoad(g) {
  const [size, ver, rate, banks] = AU_REC[g], r = await fetch('assets/audio/' + g + '.mp3?v=' + ver); if (!r.ok) throw 0;
  const raw = await r.arrayBuffer(); if (raw.byteLength != size) throw 0;   // cut off on the way
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, want = rate || (auLow() && /^(water|wild|woods|beast|gear)$/.test(g) ? 16000 : auCfg().rate);   // (long and dull: a phone keeps them at half the memory)
  let o; try { o = new O(1, 1, want) } catch (e) { o = AU.ctx }   // (an old browser knows only its own rate)
  auRecTake(g, banks, await new Promise((ok, no) => { const p = o.decodeAudioData(raw, ok, no); p && p.catch && p.catch(no) }));
}
/* a decoder may add some silence in front: the click at .05 s says how much */
function auRecTake(g, banks, b) {
  const x = b.getChannelData(0), sr = b.sampleRate, n = min(x.length, sr * .3 | 0); let i = 0; while (i < n && abs(x[i]) < .3) i++;
  if (i >= n) return; const t0 = i / sr - .05;
  for (const k in banks) {
    AU.rec[k] = banks[k].map(([off, dur, lv, w]) => ({ b, off: off + t0, dur, k: lv, w }));
    for (const f of AU.labNo || []) f(k); delete AU.b[k]; delete AU.raw[k];
  }
  /* the cello plays: the lab's own music has done its part */
  if (g == 'music') for (const k of ['mu_menu', 'mu_mid']) { for (const f of AU.labNo || []) f(k); delete AU.b[k]; delete AU.raw[k] }
  (AU.recOn || (AU.recOn = {}))[g] = 1;
}

/* ===== Settings, Audio: a slider for every kind of sound (owner messages 268 and 326) =====
   100 % is normal: the game as it is meant to sound. 0 is off. What belongs to which slider: 60-audio (auMix) for the game's
   own sounds, 96e for people talking.
   Kept in S: vol (everything; .9 is normal, as it always was), volSfx, volAmb, volMusic (1 is normal), and vc.vol for voices,
   the same number the chat has. All of them stay on this device (they are not in SET_ACC, 80-settings). */
const VOL_ALL = .9;
Object.assign(SET0, {volSfx: 1, volAmb: 1, volMusic: 1});
for (const k of ['volSfx', 'volAmb', 'volMusic']) S[k] = typeof S[k] == 'number' && S[k] >= 0 ? Math.min(1.5, S[k]) : 1;
S.vol = typeof S.vol == 'number' && S.vol >= 0 ? Math.min(1.5 * VOL_ALL, S.vol) : VOL_ALL;
/* key: [name, the most, what it is now, set it, what it does] */
const MIX = {
  all: ['Everything', 1.5, () => S.vol / VOL_ALL, v => S.vol = v * VOL_ALL, 'All of the sound at once.'],
  voice: ['Voices', 2, () => vcs('vol'), v => vcSet('vol', v), 'Other people talking.'],
  sfx: ['Game sounds', 1.5, () => S.volSfx, v => S.volSfx = v, 'Steps, tools, blows, shots, the monster.'],
  amb: ['The woods', 1.5, () => S.volAmb, v => S.volAmb = v, 'Wind, rain, water, insects, animals, fires.'],
  mus: ['Music', 1.5, () => S.volMusic, v => S.volMusic = v, 'Low, uneasy strings under the night.'],
};
/* a slider in percent with a mark where normal is. set: takes the value; done: when it is let go of (a key or a controller
   lets go a moment after its last step) */
function volBar(label, most, val, set, done) {
  const c = el('div', 'srs vol'), w = el('span', 'volw'), i = el('input'), v = el('b'), show = x => { v.textContent = round(x * 100) + '%'; v.classList.toggle('n', abs(x - 1) < .001) };
  let t = 0, held = 0; const end = ms => { clearTimeout(t); if (done) t = setTimeout(done, ms) };
  i.type = 'range'; i.min = 0; i.max = most; i.step = .05; i.value = val; i.setAttribute('aria-label', label); w.style.setProperty('--n', 1 / most); show(+i.value); sldFill(i); sldTick(i, 1);
  i.oninput = () => { set(+i.value); show(+i.value); sldFill(i); sldTick(i); if (!held) end(350) };
  i.onpointerdown = () => { held = 1; clearTimeout(t) }; i.onpointerup = i.onpointercancel = () => { held = 0 }; i.onchange = () => { held = 0; end(0) };
  w.append(i); c.append(w, v); return c;
}
function mixRow(k, hint = true) { const [n, most, get, set, h] = MIX[k]; return setRow(n, volBar(n, most, get(), v => { set(v); saveAll(); mixApply() }, () => mixHear(k)), !hint ? '' : k == 'all' && ageState() != 'a' ? 'All the sound of the game.' : h, 'vl') }
/* (nobody under 18 hears or sees anything of voices) */
const mixKeys = () => Object.keys(MIX).filter(k => k != 'voice' || ageState() == 'a');
function mixRows() {
  return [...mixKeys().map(k => mixRow(k)), btnCtl('Back to normal', 'Set all to 100%', () => { for (const k of mixKeys()) MIX[k][3](1); saveAll(); mixApply(); drawSet() })];
}
function mixApply() { auVols(); if (VC.bus) VC.bus.gain.setTargetAtTime(vVol(), VC.ctx.currentTime, .03) }
/* a short example of just that kind */
function mixHear(k) {
  try { audioInit() } catch (e) {} accMono();
  setTimeout(() => { try {   // (the context may still be starting)
    const c = AU.ctx; if (!c || c.state != 'running' || LIFE.muted) return;
    if (mixHear.s) try { mixHear.s.stop() } catch (e) {} mixHear.s = null;
    /* a piece of one of the game's sounds: [name, which, where to, how loud, seconds] */
    const piece = (n, i, to, vol, len) => { const q = (AU.rec[n] || AU.b[n] || [])[i]; if (!q) return; const b = q.b || q, off = q.off || 0, D = q.dur || b.duration; vol *= q.k || 1; len = Math.min(len, D); const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.4, len * .2)); g.gain.setValueAtTime(vol, t + len * .6); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g); g.connect(to); s.start(t, off + (D > len + 2 ? 2 : 0)); s.stop(t + len + .05); mixHear.s = s };
    if (k == 'all') sfx('knock', null, 1);
    else if (k == 'sfx') { sfx('step', null, 1, {s: 'earth'}); setTimeout(() => sfx('step', null, 1, {s: 'earth'}), 420) }
    else if (k == 'amb') { piece('L_wind', 0, AU.x.amb, .5, 2.2); sfx('owl', null, .8) }
    else if (k == 'mus') piece(AU.rec.mu_bed ? 'mu_bed' : 'wph', 0, AU.x.mus, AU.rec.mu_bed ? .5 : .2, AU.rec.mu_bed ? 4 : 2.6);
    else if (k == 'voice' && vBus()) { VC.bus.gain.value = vVol(); piece('murm_f', 0, VC.bus, .5, 1.1) }
  } catch (e) {} }, AU.ctx && AU.ctx.state == 'running' ? 0 : 90);
}

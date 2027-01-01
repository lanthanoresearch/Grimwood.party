/* ===== The Shrike's voice and its wings (39b-monsters kind 3, docs/work/shrike-body.md) =====
   A bird's throat in something the size of a horse: a screech that tears in two, a dry rattle of the bill for a growl, air drawn in over
   a tongue. Its wings are leather: a beat is a thump of air and a slap of skin, heard from where it is, once for every beat
   (wingOf(m).n, 53g), so it is known by ear from afar that it is up, how hard it flies, and where. In a glide there is only
   the rush; when it falls on somebody, air that screams along its edges, for as long as there is to jump aside.
   labShrike(L) is part of the sound lab (60-audio): it runs in the worker too, so it may use nothing from the game. */
function labShrike(L) {
  const {buf, noise, biq, envl, norm, fade, mix, drive, crack, modes, layer, vox, rr, rnd, job} = L; let SR; L.onRate(r => SR = r);
  const N = (d, k) => noise(d, k), band = (d, f, q, E) => envl(biq(biq(N(d), 'bp', f, q), 'bp', f * rr(.94, 1.06), q), E);
  /* its bill shut on itself: a hollow, woody knock */
  const bill = (o, t, g) => modes(o, t, [[rr(640, 820), .011, 1], [rr(1450, 1800), .006, .7], [rr(2900, 3600), .003, .4]], g, .5);
  /* leather: a slap made of many small cracks */
  const slap = (o, t, d, n, g) => { for (let i = 0; i < n; i++) { const u = Math.pow(rnd(), 1.7); crack(o, t + u * d, rr(260, 2600) * (1 - .4 * u), rr(.0012, .0055), g * (1 - u) * rnd()) } };
  job('shscreech', i => {
    const d = [2.3, 2.7, 1.9][i], b = [610, 540, 690][i];
    const a = vox({dur: d, len: 26, wide: 1.15, f0: [[0, b * .55], [.16, b * 1.55], [.5, b * 1.72], [d * .6, b * 1.38], [d, b * .62]], shape: [[0, 'e'], [.2, 'i'], [d * .6, 'a'], [d, 'e']], amp: [[0, 0], [.07, .8], [.4, 1], [d * .65, .7], [d, 0]], tense: .95, breath: [[0, .4], [.6, .3], [d, 1.3]], rough: [[0, .8], [.3, .25], [d, .9]], jit: .02, am: rr(31, 43), amd: .4});
    const l = vox({dur: d, len: 44, wide: 1.3, f0: [[0, b * .21], [.2, b * .52], [d * .6, b * .43], [d, b * .19]], shape: [[0, 'o'], [.3, 'a'], [d, 'o']], amp: [[0, 0], [.12, .8], [d * .6, .9], [d, 0]], tense: .8, breath: .9, rough: 1, jit: .05, am: rr(17, 24), amd: .7});
    const h = band(d, b * 5.1, 5, [[0, 0], [.1, .8], [.6, 1], [d, 0]]), o = layer([[a, 0, 1], [l, .03, .62], [h, 0, .22]], d + .25); let t = d * .72; while (t < d) { bill(o, t, .10 * rr(.4, 1)); t += rr(.03, .06) }
    return fade(norm(drive(biq(biq(o, 'pk', 2700, .8, 5), 'hp', 130, .7), 1.9), .95), .004, .3);
  }, 3);
  /* the rattle of the bill, low in the throat under it */
  job('shrattle', i => {
    const d = 1.25 + .2 * i, o = buf(d + .1); let t = .03, g = .055; while (t < d - .1) { const u = t / d; bill(o, t, .55 * Math.sin(Math.PI * Math.min(1, u * 1.2 + .08)) * rr(.7, 1)); t += g * rr(.85, 1.15); g = .055 - .026 * Math.sin(Math.PI * u) }
    const x = vox({dur: d, len: 48, wide: 1.3, f0: [[0, 58], [d * .5, 74], [d, 50]], shape: [[0, 'o'], [d, 'u']], amp: [[0, 0], [d * .4, 1], [d, 0]], tense: .5, breath: 1.2, rough: 1, am: rr(20, 27), amd: .8}); mix(o, norm(x, 1), .02, .34);
    return fade(norm(drive(biq(o, 'hp', 90, .7), 1.4), .82), .004, .1);
  }, 3);
  /* air over its tongue: in, and out again with a catch in it */
  job('shhiss', i => { const d = 1.9, a = band(.75, [2300, 2000, 2650][i], 2.2, [[0, 0], [.5, 1], [.75, 0]]), b = band(1.0, [1500, 1300, 1750][i], 1.8, [[0, 0], [.10, 1], [.5, .55], [1.0, 0]]), o = buf(d); mix(o, norm(a, 1), 0, .5); mix(o, norm(b, 1), .82, .8); for (let k = 0; k < 7; k++) bill(o, .9 + k * rr(.05, .09), .06 * rnd()); return fade(norm(biq(o, 'hp', 300, .7), .6), .02, .2) }, 3);
  job('shyelp', i => {
    const d = .85, b = [820, 700, 930][i], a = vox({dur: d, len: 25, wide: 1.1, f0: [[0, b * .9], [.05, b * 1.7], [.22, b * 1.2], [.34, b * 1.45], [d, b * .5]], shape: [[0, 'a'], [.1, 'i'], [d, 'e']], amp: [[0, 0], [.012, 1], [.3, .7], [.4, .8], [d, 0]], tense: .95, breath: .6, rough: .8, jit: .04, am: 47, amd: .35}), l = vox({dur: d, len: 44, wide: 1.2, f0: [[0, b * .22], [.08, b * .4], [d, b * .18]], shape: [[0, 'a'], [d, 'o']], amp: [[0, 0], [.03, 1], [d, 0]], breath: 1, rough: 1});
    return fade(norm(drive(biq(layer([[a, 0, 1], [l, .01, .6]], d + .1), 'hp', 140, .7), 1.8), .93), .002, .2);
  }, 3);
  /* a beat of its wings. The hard ones have the slap of the skin filling in them, the easy ones (shwaft) are nearly all air */
  const beat = hard => { const d = hard ? .55 : .62, o = buf(d), air = biq(biq(N(d), 'lp', hard ? 420 : 300, .7), 'hp', 46, .7); envl(air, hard ? [[0, 0], [.05, .5], [.12, 1], [.22, .5], [d, 0]] : [[0, 0], [.12, .7], [.22, 1], [.38, .4], [d, 0]]); mix(o, norm(air, 1), 0, .85);
    modes(o, .075, [[rr(46, 56), .06, 1], [rr(88, 104), .04, .55]], hard ? .75 : .35, .2); const w = band(d, rr(700, 950), .9, [[0, 0], [.10, .5], [.17, 1], [.34, .2], [d, 0]]); mix(o, norm(w, 1), 0, hard ? .34 : .20); if (hard) slap(o, .085, .13, 60, .34); slap(o, .24, .22, hard ? 26 : 14, .09);
    return fade(norm(drive(o, 1.25), hard ? .92 : .7), .004, .12);
  };
  job('shflap', () => beat(1), 4); job('shwaft', () => beat(0), 3);
  /* it opens them, or shuts them: leather over leather, and the thin bones clicking into place */
  job('shfold', i => { const d = .7, o = buf(d); for (let k = 0; k < 150; k++) { const u = rnd(); crack(o, .02 + u * .52, rr(400, 4200), rr(.0008, .0036), .32 * Math.sin(Math.PI * u) * rnd()) } const s = band(.6, rr(900, 1300), .9, [[0, 0], [.2, 1], [.6, 0]]); mix(o, norm(s, 1), .01, .20); for (let k = 0; k < 4; k++) modes(o, .12 + k * rr(.07, .11), [[rr(900, 1500), .005, 1], [rr(2300, 3300), .003, .5]], .20, .4); return fade(norm(o, .62), .006, .1) }, 3);
  /* the fall */
  job('shstoop', i => {
    const d = 1.6, o = buf(d), x = N(d), y = N(d), S = SR; let p = 0, q = 0, a = 0, b = 0; const f0 = [420, 470, 380][i];
    for (let k = 0; k < x.length; k++) { const u = k / x.length, f = f0 * Math.pow(3.4, u), w = 2 * Math.sin(Math.PI * Math.min(f, S / 7) / S), r = .16; a += w * b; const h = x[k] - a - r * b; b += w * h; const w2 = 2 * Math.sin(Math.PI * Math.min(f * 2.6, S / 7) / S); p += w2 * q; const h2 = y[k] - p - .1 * q; q += w2 * h2; const fl = 1 - .45 * Math.abs(Math.sin(k / S * 2 * Math.PI * (13 + 9 * u))); o[k] = (b * .8 + q * .35 * u) * (.10 + u * u) * fl }
    const l = biq(N(d), 'lp', 260, .7); envl(l, [[0, .05], [1.1, .7], [d, 1]]); norm(o, 1); mix(o, norm(l, 1), 0, .3); return fade(norm(o, .85), .05, .06);
  }, 3);
  /* down it comes: ribs, leather, earth */
  job('shcrash', () => {
    const o = buf(1.3); modes(o, .004, [[rr(38, 46), .11, 1], [rr(74, 90), .07, .8], [rr(150, 190), .03, .5]], 1, .5); slap(o, .004, .10, 90, .6); slap(o, .13, .34, 90, .3); for (let k = 0; k < 5; k++) modes(o, .03 + rnd() * .22, [[rr(420, 800), .010, 1], [rr(1300, 2100), .005, .6]], .26 * rnd(), .5);
    const e = biq(N(.9), 'bp', 520, .6); envl(e, [[0, 1], [.08, .6], [.5, .15], [.9, 0]]); mix(o, norm(e, 1), .005, .34); return fade(norm(drive(o, 1.7), .95), .001, .25);
  }, 3);
  /* a wrist on the ground, and the claws behind it */
  job('shstep', () => { const o = buf(.34), f = rr(74, 96); modes(o, .003, [[f, .032, 1], [f * 2.1, .018, .6], [rr(310, 420), .008, .5]], .7, .4); for (let k = 0; k < 3; k++) modes(o, .018 + k * rr(.012, .022), [[rr(1900, 2700), .0035, 1], [rr(3900, 5200), .002, .5]], .16 * rr(.4, 1), .4); for (let i = 0; i < 36; i++) crack(o, .004 + Math.pow(rnd(), 2) * .16, rr(900, 5200), rr(.0005, .0022), .20 * rnd()); return fade(norm(o, .7), .001, .06) }, 5);
}
Object.assign(SND, {shscreech: ['shscreech', 2.1, 21, .9], shrattle: ['shrattle', 1.05, 6.5, 1.05], shhiss: ['shhiss', .7, 4, 1.25], shyelp: ['shyelp', 1.4, 11, 1], shflap: ['shflap', 1.5, 9, 1], shwaft: ['shwaft', 1.1, 6, 1.1], shfold: ['shfold', .6, 3.5, 1.2], shstoop: ['shstoop', 1.7, 9, .95], shcrash: ['shcrash', 1.5, 9, 1], shstep: ['shstep', .75, 4, 1.15]});
Object.assign(AU_SX, {shscreech: {bus: 'voice', pri: 5, h: 1.8, duck: .4, dh: 1.4, send: .7, echo: 1}, shrattle: {bus: 'voice', pri: 4, h: 1.8, duck: .1, send: .4}, shhiss: {bus: 'voice', h: 1.8}, shyelp: {bus: 'voice', pri: 4, h: 1.8, duck: .2, send: .6, echo: 1}, shflap: {h: 1.6, pri: 3, send: .35}, shwaft: {h: 1.6, pri: 2, send: .2}, shfold: {h: 1, pri: 1}, shstoop: {h: 1, pri: 5, send: .2}, shcrash: {h: 0, pri: 4, send: .5}, shstep: {h: 0}});
Object.assign(AU_RANK, {shhiss: 0});
const SHRIKE_VOICE = {roar: 'shscreech', growl: 'shrattle', mbreath: 'shhiss', sniff: 'shhiss', clicks: 'shrattle', mdown: 'shyelp', mhurt: 'shyelp', mstep: 'shstep'};
/* whose sound is it? As 69q */
{ const f = sfx; sfx = (n, p, v = 1, o = {}) => {
  if (SHRIKE_VOICE[n]) { const e = G.ents && (o.id != null ? G.ents.find(x => x.id === o.id) : p && G.ents.find(x => x.mon && dist2(x.pos, p) < 1)); if (isShrike(e)) { if (n == 'mstep' && SEA.n && o.s == 'snow') f('step', p, .7 * v + .15, {...o, mine: 0}); return f(SHRIKE_VOICE[n], p, n == 'mstep' ? .35 + .65 * v : v, o) } }
  return f(n, p, v, o);
} }
/* its wings, on every page from what they are doing there: each beat as they start down, opening and shutting, the fall and how it ends */
const SHR_HEARD = new WeakMap();
function shrikeWings() {
  for (const e of G.ents) {
    if (!isShrike(e) || e.state == 'dead' || !e.wing) continue; const w = e.wing, h = SHR_HEARD.get(e), me = e === G.me, at = () => { const W = e.rig && e.rig.w, p = W && W.che; return p ? [...p] : add(e.pos, [0, 1.4, 0]) };
    if (h) { const o = {id: e.id};
      const cue = n => hearNote({type: 'snd', n, id: e.id, p: at()});   // (88-hear-cue: for whoever wants to see sounds)
      if (w.air && w.n > h.n && w.k > .2) cue((w.hard || 0) > .35 ? 'shflap' : 'shwaft'); if (w.dive && !h.dive) cue('shstoop');
      if (w.air && w.n > h.n && w.k > .2) sfx((w.hard || 0) > .35 ? 'shflap' : 'shwaft', at(), (.35 + .65 * (w.hard || 0)) * (me ? .45 : 1), o);
      if (w.air != h.air) sfx('shfold', at(), me ? .6 : 1, o); if (w.dive && !h.dive) sfx('shstoop', at(), me ? .5 : 1, o); if (w.stun && !h.stun) sfx('shcrash', [...e.pos], 1, o);
    }
    SHR_HEARD.set(e, {n: w.n, air: w.air, dive: w.dive, stun: w.stun});
  }
}
{ const f = audioTick; audioTick = (...a) => { const r = f(...a); if (AU.ctx && G.ents && G.phase == 'play') fenced('wings', shrikeWings); return r } }

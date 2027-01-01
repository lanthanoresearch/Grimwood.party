/* ===== The Skinwalker's voice (39b-monsters, 53e-skin-form, docs/work/skinwalker.md) =====
   A huge chest with nothing alive in it: the air goes through it as through a hollow trunk, its breath rattles, its bones knock and
   its weight drags. The change is bones breaking and setting. As a person it is silent like one, but for a hum or a short
   call now and then, close by, that is almost right (skhum: no words in it).
   Once fetched they are recordings (assets/audio/skin.mp3: scripts/audio/bake.py, skin()), wanted when one is in the night (64b
   auRecMon). labSkin(L), part of the sound lab (60-audio), makes what plays until then: it runs in the worker too, so it may use
   nothing from the game. */
function labSkin(L) {
  const {buf, noise, biq, envl, norm, fade, mix, drive, crack, modes, layer, rr, rnd} = L;
  /* every take is a little bigger or smaller than the one before (tk); at 16 kHz there is nothing to hiss */
  let tk = 1; const job = (n, f, c) => L.job(n, i => { tk = [1, .9, 1.11, .95, 1.06][i % 5]; return f(i) }, c, 5, 16000), vox = o => biq( L.vox({soft: 1, ...o, f0: o.f0.map(([t, f]) => [t, f * tk]), len: Math.round(o.len / Math.sqrt(tk))}), 'lp', 2500, .6);
  const N = (d, k) => noise(d, k);
  /* a bone goes: a dull knock and a dry split, one after the other */
  const bone = (o, t, g) => { for (let i = 0; i < 2 + rnd() * 5; i++) { const q = t + i * rr(.006, .034); modes(o, q, [[rr(170, 260), .016, .8], [rr(430, 760), .009, 1], [rr(1200, 1900), .005, .7], [rr(2700, 4100), .003, .45]], g * rr(.35, 1), .8); for (let k = 0; k < 7; k++) crack(o, q + rnd() * .018, rr(1100, 4600), .0011, g * .3 * rnd()) } };
  /* loose bones knocking together, small */
  const knock = (o, t, g) => { modes(o, t, [[rr(520, 900), .006, 1], [rr(1500, 2300), .003, .5]], g, .4) };
  /* air through something long and hollow: noise in a few narrow bands that belong together */
  const pipe = (d, f, E, q = 9) => { const o = buf(d); for (const [m, a] of [[1, 1], [2.02, .6], [3.1, .42], [4.9, .2]]) { const x = biq(biq(N(d), 'bp', f * m, q), 'bp', f * m * rr(.98, 1.03), q * .6); mix(o, norm(x, 1), 0, a) } return envl(o, E) };
  job('skroar', i => {
    const d = 3.9, b = [36, 41, 32][i];
    const low = vox({dur: d, len: 74, wide: 1.5, f0: [[0, b * .8], [.35, b * 1.5], [1.3, b * 1.75], [2.6, b * 1.1], [d, b * .55]], shape: [[0, 'u'], [.5, 'o'], [1.4, 'a'], [2.8, 'o'], [d, 'u']], amp: [[0, 0], [.4, .8], [1.2, 1], [2.6, .6], [d, 0]], tense: .5, breath: [[0, 1.2], [1, .5], [d, 1.6]], rough: [[0, .6], [1.2, .3], [d, .9]], jit: .03, wob: .1});
    const up = vox({dur: d, len: 58, wide: 1.25, f0: [[0, b * 1.7], [.7, b * 3.1], [1.6, b * 2.75], [d, b * 1.2]], shape: [[0, 'o'], [1, 'A'], [d, 'u']], amp: [[0, 0], [.6, .6], [1.7, .8], [2.7, .2], [d, 0]], tense: .8, breath: .8, rough: .7, jit: .03, am: rr(17, 23), amd: .55});
    const air = pipe(d, b * 2.6, [[0, 0], [.25, .5], [1.2, 1], [2.7, .8], [d, 0]]);
    const o = layer([[low, 0, 1], [up, .12, .9], [air, 0, .8]], d + .7);
    for (let k = 0; k < 26; k++) knock(o, 2.3 + Math.pow(rnd(), .8) * 1.9, .11 * rr(.3, 1));   // what is loose inside rattles as the air runs out
    return fade(norm(drive(biq(biq(o, 'pk', 520, .6, 9), 'hp', 48, .7), 1.8), .96), .02, .5);
  }, 3);
  job('skgrowl', i => {
    const d = 1.9 + .2 * i, b = rr(27, 33), x = vox({dur: d, len: 70, wide: 1.4, f0: [[0, b], [d * .5, b * 1.3], [d, b * .8]], shape: [[0, 'u'], [d * .5, 'o'], [d, 'm']], amp: [[0, 0], [d * .35, 1], [d, 0]], tense: .4, breath: 1.1, rough: .9, jit: .04, am: rr(9, 13), amd: .6});
    const o = layer([[x, 0, 1], [pipe(d, 92, [[0, 0], [d * .4, 1], [d, 0]]), 0, .5]], d); let t = .15; while (t < d - .3) { knock(o, t, .16 * rr(.3, 1)); t += rr(.03, .16) }
    return fade(norm(drive(biq(o, 'pk', 460, .7, 6), 1.5), .88), .01, .15);
  }, 3);
  /* its breath: drawn in through a dry chest, a stop, and out over something loose */
  job('skrattle', i => {
    const d = 3.7, a = pipe(1.5, [150, 128, 170][i], [[0, 0], [1.1, 1], [1.5, 0]], 5), e = vox({dur: 2, len: 66, wide: 1.3, f0: [[0, 40], [2, 24]], shape: [[0, 'o'], [2, 'u']], amp: [[0, 0], [.25, 1], [2, 0]], voice: .16, breath: 1.6, rough: 1, am: rr(12, 17), amd: .85});
    const o = layer([[a, 0, .5], [e, 1.65, 1]], d); let t = 1.75; while (t < 3.4) { knock(o, t, .22 * rr(.2, 1) * (1 - (t - 1.75) / 2)); t += rr(.045, .10) }
    return fade(norm(biq(o, 'hp', 60, .7), .82), .02, .25);
  }, 3);
  job('skhurt', i => {
    const d = 1.5, b = rr(44, 54), x = vox({dur: d, len: 68, wide: 1.4, f0: [[0, b], [.1, b * 2.1], [.5, b * 1.4], [d, b * .7]], shape: [[0, 'o'], [.12, 'a'], [d, 'u']], amp: [[0, 0], [.03, 1], [.5, .6], [d, 0]], tense: .7, breath: 1, rough: .8, jit: .04});
    const o = layer([[x, .03, 1], [pipe(d, 118, [[0, 0], [.06, 1], [d, 0]]), 0, .6]], d + .1); bone(o, .004, .5); return fade(norm(drive(o, 1.7), .94), .002, .3);
  }, 3);
  /* the change: bones breaking and setting for as long as it takes, hide stretching over them, and air pressed out */
  job('skturn', i => {
    const d = 2.75, o = buf(d + .4); let t = .02 + .04 * i;
    while (t < d - .15) { const u = t / d; bone(o, t, .35 + .65 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * rr(.45, 1)); t += rr(.06, .30) * (u > .3 && u < .75 ? .65 : 1.25) }
    let q = .2; while (q < d - .2) { crack(o, q, rr(380, 2600), rr(.001, .004), .16 * Math.sin(Math.PI * q / d) * rnd()); q += rr(.002, .009) }   // sinew and hide
    const w = biq(biq(N(d), 'bp', 800, .8), 'lp', 2200, .6); envl(w, [[0, 0], [.7, .7], [1.4, 1], [2.2, .5], [d, 0]]); mix(o, norm(w, 1), 0, .10);
    const x = vox({dur: d, len: 56, wide: 1.2, f0: [[0, 38], [.8, 60], [1.5, 47], [2.2, 74], [d, 50]], shape: [[0, 'u'], [1, 'o'], [1.8, 'e'], [d, 'm']], amp: [[0, 0], [.5, .8], [1.2, .5], [1.7, 1], [d, 0]], voice: .6, breath: 1.1, rough: .9, jit: .05}); mix(o, norm(x, 1), .1, .34);
    return fade(norm(drive(o, 1.5), .94), .002, .25);
  }, 3);
  /* struck while it looks like a person: a grunt that comes from too deep */
  job('skpain', i => { const x = vox({dur: .6, len: 34, f0: [[0, 175], [.06, 210], [.6, 82]], shape: [[0, 'a'], [.2, 'o'], [.6, 'm']], amp: [[0, 0], [.02, 1], [.3, .5], [.6, 0]], tense: .5, breath: .6, rough: .5}), y = vox({dur: .9, len: 64, wide: 1.3, f0: [[0, 48], [.1, 58], [.9, 34]], shape: [[0, 'o'], [.9, 'u']], amp: [[0, 0], [.05, 1], [.9, 0]], breath: 1, rough: .8}); const o = layer([[x, 0, .8], [y, .02, .8]], .95); if (i) knock(o, .05, .3); return fade(norm(o, .85), .003, .15) }, 3);
  /* its hum and its call: a person's throat, the tune of someone with their mind elsewhere, and in the wrong place a note slides off,
     a second voice below keeps time with it, or the breath goes in where it should go out */
  job('skhum', i => {
    if (i < 3) {
      const b = [132, 118, 150][i], T = [[1, 1.122, .943, .75], [1, .891, 1.06, 1.41], [1, 1.19, 1.335, 1.1]][i], F = [[0, b]], A = [[0, 0]]; let t = .06; T.forEach((k, j) => { F.push([t, b * k], [t + .42, b * k * (j == 3 ? .84 : 1)]); A.push([t + .07, 1], [t + .4, .75], [t + .5, .12]); t += .52 }); const d = t + .35; A.push([d, 0]);
      const h = vox({dur: d, len: 34, f0: F, shape: [[0, 'm'], [d, 'm']], amp: A, tense: .35, breath: .25, rough: [[0, 0], [t - .6, .05], [d, .7]], jit: .006, wob: .02}), l = vox({dur: d, len: 60, wide: 1.2, f0: F.map(([a, f]) => [a, f * .4985]), shape: [[0, 'm'], [d, 'u']], amp: A, tense: .3, breath: .5, rough: .6});
      return fade(norm(layer([[h, 0, 1], [l, .035, .3]], d), .7), .02, .2);
    }
    const b = i == 3 ? 165 : 140, d = i == 3 ? .95 : 1.25, x = vox({dur: d, len: 34, f0: i == 3 ? [[0, b], [.25, b * 1.32], [.5, b * 1.3], [d, b * 1.78]] : [[0, b * 1.2], [.4, b * 1.2], [.5, b * .84], [d, b * .86]], shape: i == 3 ? [[0, 'e'], [d, 'i']] : [[0, 'a'], [.45, 'o'], [d, 'o']], amp: [[0, 0], [.05, .9], [d * .7, 1], [d, 0]], tense: .5, breath: .35, rough: [[0, .02], [d * .6, .1], [d, .8]], jit: .004, wob: .004});
    const y = vox({dur: d, len: 62, wide: 1.2, f0: [[0, b * .5], [d, b * .47]], shape: [[0, 'o'], [d, 'u']], amp: [[0, 0], [d * .5, .5], [d, 1]], breath: .9, rough: .8});
    return fade(norm(layer([[x, 0, 1], [y, .05, .24]], d + .1), .75), .01, .16);
  }, 5);
  /* its weight comes down, and what it does not lift is dragged after */
  job('skstep', () => {
    const o = buf(.95), f = rr(30, 37); modes(o, .004, [[f, .075, 1], [f * 1.9, .045, .7], [rr(120, 160), .02, .4]], .9, .35); for (let i = 0; i < 90; i++) crack(o, .006 - Math.log(1 - rnd() * .97) * .035, rr(700, 4200), rr(.0006, .003), .26 * Math.pow(rnd(), 2)); if (rnd() < .5) knock(o, rr(.02, .07), .3);
    const s = biq(biq(N(.62), 'bp', rr(600, 900), .7), 'lp', 2600, .6); envl(s, [[0, 0], [.10, .7], [.34, 1], [.62, 0]]); mix(o, norm(s, 1), .22, .13); for (let i = 0; i < 80; i++) crack(o, .24 + rnd() * .55, rr(900, 3800), rr(.0005, .0025), .2 * Math.pow(rnd(), 2));
    return fade(norm(drive(o, 1.4), .9), .002, .1);
  }, 5);
  job('skdrag', () => { const o = buf(.8), s = biq(biq(N(.7), 'bp', rr(650, 1000), .7), 'lp', 2600, .6); envl(s, [[0, 0], [.2, 1], [.7, 0]]); mix(o, norm(s, 1), .02, .22); for (let i = 0; i < 60; i++) crack(o, .02 + rnd() * .65, rr(900, 3800), rr(.0006, .002), .3 * Math.pow(rnd(), 2)); modes(o, .02, [[rr(60, 80), .03, 1]], .3, .1); return fade(norm(o, .6), .01, .1) }, 4);
}
/* name: [what is played, volume, distance at full volume, rolloff] as SND (60-audio) */
Object.assign(SND, {skroar: ['skroar', 2.3, 19, .9], skgrowl: ['skgrowl', 1.2, 7, 1], skrattle: ['skrattle', .85, 5, 1.2], skhurt: ['skhurt', 1.5, 10, 1], skturn: ['skturn', 1.25, 6, 1.2], skpain: ['skpain', .9, 4.5, 1.1], skhum: ['skhum', .42, 2, 1.7], skcall: ['skcall_m', 1.25, 8, 1], skstep: ['skstep', .95, 5, 1.1], skdrag: ['skdrag', .5, 2.6, 1.25]});
/* the rest about them, as AU_SX and AU_RANK (69-audio-tick) say it for the Beast. The change and the hum are not turned down for anything */
Object.assign(AU_SX, {skroar: {bus: 'voice', pri: 5, h: 2.4, duck: .4, dh: 1.6, send: .7, echo: 1}, skgrowl: {bus: 'voice', pri: 4, h: 2.4, duck: .1, send: .5}, skrattle: {bus: 'voice', h: 2.4}, skhurt: {bus: 'voice', pri: 4, h: 2.4, duck: .2, send: .6, echo: 1}, skturn: {pri: 4, h: 1.2, send: .5}, skpain: {bus: 'voice', pri: 3, h: 1.6}, skhum: {bus: 'voice', pri: 3, h: 1.6}, skcall: {bus: 'voice', pri: 4, h: 1.6, send: .6, echo: 1}, skstep: {h: 0}, skdrag: {h: 0, pri: 1}});
Object.assign(AU_RANK, {skrattle: 0, skhum: 1, skcall: 3});
const SKIN_VOICE = {roar: 'skroar', growl: 'skgrowl', mbreath: 'skrattle', sniff: 'skrattle', clicks: 'skrattle', mdown: 'skhurt', mhurt: 'skhurt'};
/* the words of a call: the first six a man's, the rest a woman's */
const SKC = {i: 0};
{ const f = auPick; auPick = (name, who) => { if (name != 'skcall_m') return f(name, who); const a = AU.rec[SKC.i < 6 ? 'skcall_m' : 'skcall_f'] || AU.rec.skcall_m; return a ? a[SKC.i % a.length] : null } }
/* whose sound is it? By the number it came with, or by where it is (as paleSnd) */
{ const f = sfx; sfx = (n, p, v = 1, o = {}) => {
  /* what it calls as a person (53e skinCall): o.s says which words; until the recordings are here it shouts as anybody does */
  if (n == 'skcall') { const e = G.ents && G.ents.find(x => x.id === o.id); if (e) e.callAt = G.t; SKC.i = o.s | 0; if (!auHas('skcall_m')) return f('shout', p, v, {id: o.id}); return f(n, p, v, {...o, s: null}) }
  if (SKIN_VOICE[n] || n == 'mstep') {
    const e = G.ents && (o.id != null ? G.ents.find(x => x.id === o.id) : p && G.ents.find(x => x.mon && dist2(x.pos, p) < 1));
    if (isSkin(e)) { if ((n == 'growl' || n == 'roar' || n == 'mhurt') && skinIs(e)) return;   /* as a person it cries out like one (skinHit) */
      if (n != 'mstep') return f(SKIN_VOICE[n], p, v, o); if (SEA.n && o.s == 'snow') f('step', p, .7 * v + .15, {...o, mine: 0}); return v > .4 ? f('skstep', p, v, o) : f('skdrag', p, max(.5, v * 3), o) }
  }
  return f(n, p, v, o);
} }

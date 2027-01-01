/* ===== The Pale One's voice (39b-monsters, docs/work/monsters.md) =====
   A throat no longer than a person's and half as wide, dry, with hardly any low end: where the Beast rumbles, it wheezes, ticks
   and shrieks. The game goes on asking for a monster's sounds by their usual names (roar, growl, mdown, mbreath, mswing, mstep)
   and says whose they are; for a Pale One paleSnd turns them into its own.
   What it sounds like once the page has fetched them are recordings (assets/audio/pale.mp3: scripts/audio/bake.py, pale()), wanted
   when one of them is in the night (64b auRecMon). labPale(L), part of the sound lab (60-audio), makes what plays until then: it
   runs in the worker too, so it may use nothing from the game. */
function labPale(L) {
  const {buf, noise, biq, envl, norm, fade, mix, drive, crack, modes, layer, rr, rnd} = L;
  /* every take is a little bigger or smaller than the one before (tk); at 16 kHz there is nothing to hiss */
  let tk = 1; const job = (n, f, c) => L.job(n, i => { tk = [1, .9, 1.11, .95, 1.06][i % 5]; return f(i) }, c, 5, 16000), vox = o => biq( L.vox({soft: 1, ...o, f0: o.f0.map(([t, f]) => [t, f * tk]), len: Math.round(o.len / Math.sqrt(tk))}), 'lp', 4300, .6);
  /* one click of a dry tongue */
  const tick = (o, t, g) => { modes(o, t, [[rr(1750, 2300), .0024, 1], [rr(3300, 4300), .0015, .8], [rr(860, 1100), .004, .5]], g, .9); for (let k = 0; k < 5; k++) crack(o, t + rnd() * .006, rr(1900, 5200), .0006, g * .3 * rnd()) };
  /* its scream: up from a rasp into two notes that beat against each other, cracking, then the air running out */
  job('pshriek', i => {
    const d = 2.9, b = [305, 345, 275][i];
    const x = vox({dur: d, len: 32, wide: 1.05, f0: [[0, b * .7], [.18, b * 1.9], [.6, b * 2.45], [1.4, b * 2.15], [2.2, b * 1.5], [d, b * .8]], shape: [[0, 'e'], [.2, 'i'], [.9, 'A'], [1.8, 'e'], [d, 'i']], amp: [[0, 0], [.1, .8], [.5, 1], [2, .8], [d, 0]], tense: 1, breath: [[0, .3], [.5, .1], [1.8, .2], [d, .9]], rough: [[0, .3], [.5, .12], [1.7, .4], [d, .8]], jit: .018, wob: .12, am: rr(38, 46), amd: .4});
    const y = vox({dur: d, len: 47, wide: 1.2, f0: [[0, b * .5], [.5, b * 1.13], [1.6, b * .97], [d, b * .4]], shape: [[0, 'a'], [.6, 'A'], [d, 'a']], amp: [[0, 0], [.4, .6], [1.8, .5], [d, 0]], tense: .95, breath: .35, rough: .5, jit: .03});
    /* the breath drawn in before it, and what rattles in the chest after */
    const w = vox({dur: .5, len: 36, f0: [[0, 90], [.5, 130]], shape: [[0, 'i'], [.5, 'e']], amp: [[0, 0], [.4, 1], [.5, 0]], voice: .04, breath: 1.7, rough: .5});
    const o = layer([[w, 0, .22], [x, .34, 1], [y, .40, .55]], d + .5); for (let k = 0; k < 16; k++) tick(o, 2.5 + k * .045 + rnd() * .02, .10 * (1 - k / 17));
    return fade(norm(biq(drive(biq(o, 'pk', 2100, 1, 4), 1.4), 'hp', 170, .7), .96), .01, .4);
  }, 3);
  /* in place of a growl: ticking low in the throat, faster and faster, over a hiss of breath */
  job('pchit', i => {
    const d = 1.7 + .25 * i, o = buf(d); let t = .03;
    while (t < d - .15) { const u = t / d; modes(o, t, [[rr(1250, 1650), .004, 1], [rr(2700, 3400), .0025, .7], [rr(560, 700), .007, .5]], .55 * Math.sin(Math.PI * Math.min(1, u * 1.2)), .8); t += .018 + .03 * u + rr(0, .022) }
    const h = vox({dur: d, len: 40, f0: [[0, 92], [d * .5, 118], [d, 68]], shape: [[0, 'i'], [d * .5, 'e'], [d, 'i']], amp: [[0, 0], [d * .3, 1], [d, 0]], voice: .22, breath: 1.4, rough: .8, am: 27, amd: .5});
    mix(o, norm(biq(h, 'hp', 420, .7), .6), 0); return fade(norm(o, .85), .004, .12);
  }, 3);
  /* its breath: thin and whistling in, a long shake out */
  job('pwheeze', i => {
    const d = 3.1, a = vox({dur: 1.2, len: 34, f0: [[0, 120], [1.2, 150]], shape: [[0, 'i'], [1.2, 'e']], amp: [[0, 0], [.8, 1], [1.2, 0]], voice: 0, breath: 1.7, rough: .2}), wh = biq(noise(1.2), 'bp', [1850, 2100, 1650][i], 14); envl(wh, [[0, 0], [.7, 1], [1.2, 0]]);
    const b = vox({dur: 1.7, len: 38, f0: [[0, 82], [1.7, 54]], shape: [[0, 'e'], [1.7, 'm']], amp: [[0, 0], [.2, 1], [1.7, 0]], voice: .10, breath: 1.4, rough: .9, am: rr(11, 15), amd: .75});
    return fade(norm(biq(biq(layer([[a, 0, .5], [wh, 0, .22], [b, 1.35, 1]], d), 'hp', 260, .7), 'lp', 4200, .6), .8), .02, .2);
  }, 3);
  /* hurt: a yelp that breaks */
  job('pyelp', i => { const d = 1.25, b = rr(390, 460), x = vox({dur: d, len: 34, f0: [[0, b], [.09, b * 2.3], [.45, b * 1.75], [d, b * .7]], shape: [[0, 'e'], [.1, 'A'], [.55, 'i'], [d, 'e']], amp: [[0, 0], [.025, 1], [.55, .7], [d, 0]], tense: 1, breath: [[0, .2], [.5, .3], [d, .9]], rough: [[0, .2], [.5, .5], [d, .8]], jit: .02, wob: .15}); return fade(norm(biq(drive(x, 1.6), 'hp', 200, .7), .95), .004, .25) }, 3);
  /* the clicks it listens to: three to five, each a little echo of the wood in it */
  job('ptongue', i => { const o = buf(.8); let t = .005; for (let j = 0; j < 3 + i; j++) { const g = rr(.7, 1); tick(o, t, g); for (let k = 1; k < 5; k++) tick(o, t + .021 * k + rnd() * .012, g * .10 / k); t += rr(.075, .12) } return fade(norm(o, .85), .001, .05) }, 3);
  /* the click at will: one hard clack of the tongue and a small one after it, the wood ringing with it */
  job('pclack', i => { const o = buf(.9), f = [1180, 1040, 1320][i]; for (const [t, g] of [[.004, 1], [.13 + .02 * i, .42]]) { tick(o, t, g); modes(o, t, [[f, .011, 1], [f * 1.94, .006, .7], [f * .46, .016, .6]], g * 1.2, .8); for (let k = 1; k < 9; k++) tick(o, t + .032 * k + rnd() * .016, g * .16 / k) } return fade(norm(drive(o, 1.3), .95), .001, .08) }, 3);
  /* a blow: long arms through the air and a hiss between its teeth */
  job('pslash', i => { const d = .62, w = biq(biq(noise(d), 'bp', 900, .9), 'lp', 2600, .6), z = biq(biq(noise(d), 'bp', 2700, 1.2), 'lp', 3800, .6); envl(w, [[0, 0], [.13, 1], [.26, .35], [d, 0]]); envl(z, [[0, 0], [.05, .5], [.15, 1], [.42, 0]]); const h = vox({dur: d, len: 34, f0: [[0, 210], [.16, 390], [d, 180]], shape: [[0, 'e'], [d, 'i']], amp: [[0, 0], [.08, 1], [.34, .4], [d, 0]], voice: .5, breath: 1.2, rough: .9}); return fade(norm(layer([[w, 0, .9], [z, 0, .14], [h, 0, .7]], d), .88), .004, .1) }, 3);
  /* a bare foot or an open hand, and the claws after it: a slap, not a thud (creeping: only the leaves) */
  job('pstep', () => { const o = buf(.36); modes(o, .003, [[rr(118, 150), .02, .8], [rr(330, 420), .009, .6], [rr(820, 1050), .004, .35]], .7, .5); for (let i = 0; i < 46; i++) crack(o, .004 - Math.log(1 - rnd() * .96) * .03, rr(1100, 4600), rr(.0005, .0022), .24 * Math.pow(rnd(), 2)); for (let i = 0; i < 4; i++) modes(o, .024 + i * rr(.006, .013), [[rr(2100, 3300), .0014, 1]], .12, .4); return fade(norm(drive(o, 1.2), .85)) }, 5);
  job('pcreep', () => { const o = buf(.4); for (let i = 0; i < 30; i++) crack(o, .01 + Math.pow(rnd(), 1.3) * .22, rr(1100, 4400), rr(.0006, .002), .3 * Math.pow(rnd(), 2)); modes(o, .02, [[rr(120, 150), .02, 1]], .2, .1); return fade(norm(o, .6)) }, 4);
}
/* name: [what is played, volume, distance at full volume, rolloff] as SND (60-audio) */
Object.assign(SND, {pshriek: ['pshriek', 2.2, 17, .92], pchit: ['pchit', 1.15, 6.5, 1], pwheeze: ['pwheeze', .8, 4.5, 1.2], pyelp: ['pyelp', 1.6, 10, 1], pclick: ['ptongue', .85, 8, 1], pclack: ['pclack', 1.75, 14, .95], pclacks: ['pclack', 1.2, 12, 1], pslash: ['pslash', 1, 5, 1.1], pstep: ['pstep', .62, 3, 1.15], pcreep: ['pcreep', .5, 2.4, 1.25]});
if (!SND.mhurt) SND.mhurt = SND.mdown;
/* the rest about them, as AU_SX and AU_RANK (69-audio-tick) say it for the Beast; its throat is lower down: it stands lower */
Object.assign(AU_SX, {pshriek: {bus: 'voice', pri: 5, h: 1.9, duck: .4, dh: 1.6, send: .7, echo: 1}, pchit: {bus: 'voice', pri: 4, h: 1.9, duck: .1, send: .5}, pwheeze: {bus: 'voice', h: 1.9}, pyelp: {bus: 'voice', pri: 4, h: 1.9, duck: .2, send: .6, echo: 1}, pclick: {bus: 'voice', h: 1.9}, pclack: {bus: 'voice', pri: 4, h: 1.9, send: .45, echo: 1, rate: [1.3, .1]} /* (played quicker: higher, shorter, a hard dry snap) */, /* (more of them in a row: softer, each a little higher or lower, no cliffs answering) */ pclacks: {bus: 'voice', pri: 3, h: 1.9, send: .22, rate: [1.24, .3]}, pslash: {bus: 'voice', pri: 3}, pstep: {h: 0}, pcreep: {h: 0, pri: 1}});
Object.assign(AU_RANK, {pwheeze: 0, pclick: 1});
const PALE_VOICE = {roar: 'pshriek', growl: 'pchit', mbreath: 'pwheeze', sniff: 'pwheeze', clicks: 'pchit', mdown: 'pyelp', mhurt: 'pyelp', sense: 'pclick', mswing: 'pslash'};
/* whose sound is it? By the number it came with, or by where it is */
function paleSnd(n, p, v, id) {
  if (n == 'pclick') return v > 1.95 ? 'pclack' : v > 1.2 ? 'pclacks' : n;   // one at will (53b clickHard)
  if (!PALE_VOICE[n] && n != 'mstep' || !G.ents) return n;
  const e = id != null ? G.ents.find(x => x.id === id) : p && G.ents.find(x => x.mon && dist2(x.pos, p) < 1);
  return !isPale(e) ? n : n == 'mstep' ? v > .4 ? 'pstep' : 'pcreep' : PALE_VOICE[n];
}
{ const f = sfx; sfx = (n, p, v = 1, o = {}) => { const m = paleSnd(n, p, v, o.id); if (n == 'mstep' && m != n && SEA.n && o.s == 'snow') f('step', p, .7 * v + .15, {...o, mine: 0}); return f(m, p, m == 'pcreep' ? max(.5, v * 3) : m == 'pclack' ? 1 : m == 'pclacks' ? v / 2 : v, o) } }

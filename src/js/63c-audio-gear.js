/* ===== Sound lab: winter, handling things, flares, the belt gun, buttons =====
   Snow gives way in little slips under a boot, ice rings; a gun, a kit, a sheet of paper and a pair of goggles each have
   their own small sounds when a hand moves them. Runs inside the lab workers: no game-scope names. */
function labGear(L) {
  const { rnd, rr, buf, biq, svf, norm, fade, mix, drive, crack, modes, thump, noise, brown, envl, job } = L;
  const TAU = L.TAU; let SR; L.onRate(r => SR = r);
  const burst = (o, t, K, f, q, g, type = 'bp') => { const x = biq(noise(K[K.length - 1][0]), type, f, q); envl(x, K); mix(o, x, t, g) };
  /* n soft rolling echoes from the trees: each one duller than the one before */
  const roll = (o, n, t0, d, g0, k, dull) => {
    for (let j = 0; j < n; j++) {
      const t = t0 + Math.pow(rnd(), 1.6) * d, s = t * SR | 0, g = g0 * Math.exp(-t * k) * rnd(), f = Math.max(.03, dull * Math.exp(-t * 1.4)), m = rr(.005, .022) * SR | 0; let l = 0;
      for (let i = 0; i < m && s + i < o.length; i++) { l += ((rnd() * 2 - 1) - l) * f; o[s + i] += l * g * 2.4 * Math.exp(-i / m * 3) }
    }
  };

  /* ---- snow and ice underfoot ---- */
  job('step_snow', i => {
    const o = buf(.62), tt = rr(.13, .19); thump(o, .01, rr(70, 90), .1, .22);
    for (const [t, g, d] of [[.012, 1, rr(.13, .18)], [tt, .75, rr(.12, .17)]]) {
      /* it creaks: grains that lock and slip, slower as the boot settles */
      const n = d * SR | 0, x = noise(d), a = biq(x.slice(), 'bp', rr(560, 820), 1), b = biq(x, 'bp', rr(1500, 2200), 1.1); let m = 0, h = 0, q = 0;
      for (let k = 0; k < n; k++) { const u = k / n; if (k >= q) { q = k + rr(60, 420) * (1.2 - u) | 0; h = Math.pow(rnd(), 1.6) } m += (h - m) * .06; const e = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), .7) * (1 - .35 * u); if ((t * SR | 0) + k < o.length) o[(t * SR | 0) + k] += g * e * (.25 + m) * (a[k] * 1.7 + b[k] * .8) }
      for (let k = 0; k < 26; k++) crack(o, t + rnd() * d, rr(1300, 4200), rr(.0008, .0024), .12 * g * rnd());
    }
    return fade(norm(biq(drive(o, 1.1), 'lp', 7500, .6), .8), .002, .06);
  }, 6, 1);
  job('step_ice', () => {
    const o = buf(.5), tt = rr(.1, .15);
    for (const [t, g] of [[.008, 1], [tt, .6]]) { modes(o, t, [[rr(210, 260), .02, 1], [rr(1150, 1400), .012, .5], [rr(2900, 3500), .006, .25]], .5 * g, .7); for (let i = 0; i < 12; i++) crack(o, t + rnd() * .05, rr(2200, 6500), .0009, .16 * g * rnd()) }
    return fade(norm(o, .8), .001, .05);
  }, 4, 1);
  /* a load of snow slides off a bough: a hush and a soft thump */
  job('snslump', () => {
    const o = buf(1.2); burst(o, 0, [[0, 0], [.12, .35], [.42, .6], [.5, .9], [.75, 0]], rr(1200, 1600), .5, .8);
    burst(o, .46, [[0, 0], [.02, 1], [.12, .5], [.4, 0]], 240, .8, 1.6, 'lp'); thump(o, .47, rr(60, 80), .16, .5); return fade(norm(o, .7), .01, .1);
  }, 3, 3, 24000);

  /* ---- in the hands ---- */
  /* a stiff sheet unfolded: dry crackles, thick at first */
  job('paper', () => { const o = buf(.7); for (let j = 0; j < 18; j++) { const d = rr(.012, .07), w = biq(biq(noise(d), 'bp', rr(1900, 4600), .8), 'hp', 900, .7); envl(w, [[0, 0], [d * .15, 1], [d, 0]]); mix(o, w, .62 * Math.pow(rnd(), 1.4), rr(.25, 1)) } return fade(norm(biq(o, 'lp', 7000, .6), .6), .004, .08) }, 3);
  /* an open sheet in a gust: a few soft slaps of its edge, thick and slowing down, no crackle */
  job('papflap', () => { const o = buf(1); let t = .01; const n = 4 + rnd() * 5 | 0; for (let j = 0; j < n; j++) { const d = rr(.03, .075), a = Math.sin(Math.PI * (j + .7) / (n + .6)) * rr(.6, 1), w = biq(biq(noise(d), 'bp', rr(520, 1100), .6), 'hp', 220, .7); envl(w, [[0, 0], [d * .22, 1], [d, 0]]); mix(o, w, t, a); const q = biq(noise(d * .7), 'bp', rr(1700, 3000), .8); envl(q, [[0, 0], [d * .1, 1], [d * .7, 0]]); mix(o, q, t + .004, a * .22); t += rr(.055, .105) * (1 + j * .06) } return fade(norm(biq(o, 'lp', 4200, .6), .6), .006, .12) }, 4);
  /* goggles swung down in front of the eyes, and up again: the hinge, then the stop */
  for (const [n, f, k] of [['gogdn', 1, 1], ['gogup', 1.24, .75]]) job(n, () => { const o = buf(.2), v = rr(.96, 1.04); modes(o, .004, [[850 * f * v, .007, .35], [1600 * f, .004, .25]], .35, .4); for (let j = 0; j < 5; j++) crack(o, .012 + j * .009, rr(1400, 2200), .0012, .07 * rnd()); modes(o, .062, [[1350 * f * v, .005, 1], [2800 * f, .0025, .6], [4600 * f, .0014, .25]], .9 * k, .7); modes(o, .074, [[560 * f, .009, .7]], .5 * k, .4); return fade(norm(o, .7), .001, .03) }, 2);
  /* a shell pushed home: it slides in, seats, the spring behind it answers */
  job('shellin', () => { const o = buf(.3); burst(o, 0, [[0, 0], [.03, .5], [.08, .25], [.1, 0]], 1700, .9, .3); modes(o, rr(.085, .1), [[rr(240, 290), .018, 1], [rr(900, 1050), .008, .6], [rr(2100, 2500), .004, .3]], .8, .5); modes(o, rr(.15, .18), [[rr(1500, 1700), .005, .5], [rr(3000, 3400), .002, .2]], .4, .3); return fade(norm(o, .7), .002, .05) }, 3, 4);
  /* the hammer falls on nothing */
  job('dry', () => { const o = buf(.18); modes(o, .002, [[rr(1500, 1700), .006, 1], [rr(3100, 3500), .003, .4], [rr(520, 600), .01, .6]], .9, .5); modes(o, .03, [[rr(900, 1000), .006, .4]], .3, .2); return fade(norm(o, .7), .001, .04) }, 2, 4);
  /* steel along a flint: a short scrape, sparks */
  job('flint', () => { const o = buf(.3), d = rr(.07, .11), x = svf(noise(d), t => 2200 + 16000 * t, 1.4); envl(x, [[0, 0], [d * .7, 1], [d, 0]]); mix(o, x, .005, .6); for (let i = 0; i < 24; i++) crack(o, d * .6 + Math.pow(rnd(), 1.5) * .16, rr(2600, 6000), .0008, .3 * rnd()); return fade(norm(biq(o, 'lp', 7500, .6), .7), .003, .05) }, 3, 4);
  /* a leg of a stand folded out and locked */
  job('leg', () => { const o = buf(.3); for (let j = 0; j < 4; j++) crack(o, .004 + j * rr(.012, .02), rr(1500, 2600), .0015, .12); modes(o, rr(.085, .11), [[rr(780, 900), .02, 1], [rr(1900, 2200), .012, .5], [rr(3300, 3700), .005, .2]], .7, .5); return fade(norm(o, .7), .002, .06) }, 3, 4);
  /* a sheet of foil shaken out */
  job('foil', () => { const o = buf(.7); for (let j = 0; j < 46; j++) { const t = .5 * Math.pow(rnd(), 1.1); modes(o, t, [[rr(1200, 2600), .004, 1], [rr(3000, 5200), .002, .5]], .5 * Math.pow(rnd(), 2) * (1 - t), .5) } return fade(norm(biq(o, 'lp', 7000, .6), .6), .004, .1) }, 3, 4);
  /* a button on the screen: a fingertip on wood, nothing more */
  job('tap', () => { const o = buf(.07); modes(o, .001, [[rr(620, 700), .006, 1], [rr(1500, 1700), .003, .35]], .7, .12); return fade(norm(biq(o, 'lp', 4200, .7), .7), .0015, .02) }, 3, 1);

  /* ---- the flare gun and what it fires ---- */
  job('fthump', () => {
    const d = 2, o = buf(d); burst(o, 0, [[0, 1], [.012, .7], [.05, .22], [.22, 0]], 900, .8, 1.3, 'lp'); modes(o, .001, [[rr(84, 92), .1, 1], [134, .075, .7], [212, .05, .4]], 1.2, 0);
    burst(o, 0, [[0, .6], [.05, 0]], 2100, .6, .2); roll(o, 170, .05, 1.5, .1, 2.2, .14); return fade(norm(drive(o, 1.5), 1), 0, .4);
  }, 2, 4);
  job('fhiss', () => {
    const d = 3.2, x = noise(d), y = biq(x.slice(), 'bp', 2100, .8), z = biq(x, 'bp', 3400, 1), o = buf(d); let w = 1, h = 1;
    for (let i = 0; i < o.length; i++) { const t = i / SR; if (i % 420 == 0) h = rr(.75, 1.2); w += (h - w) * .004; o[i] = (y[i] * Math.exp(-t * .9) + z[i] * .5 * Math.exp(-t * 2.2)) * w }
    envl(o, [[0, 0], [.03, 1], [.5, .75], [1.6, .3], [d, 0]]); return fade(norm(biq(o, 'lp', 5200, .6), .85), .005, .5);
  }, 2, 4, 24000);
  job('fpop', () => { const d = 1.3, o = buf(d); burst(o, 0, [[0, 1], [.02, .4], [.16, 0]], 1500, .8, 1, 'lp'); modes(o, .001, [[150, .05, .6], [84, .08, .4]], 1, 0); for (let i = 0; i < 40; i++) crack(o, .04 + rnd() * .9, rr(1800, 6000), rr(.0006, .0024), .28 * Math.pow(rnd(), 2)); roll(o, 60, .05, 1, .12, 2.6, .2); return fade(norm(o, .8), 0, .3) }, 2, 4);
  /* one that burns: a steady rush that spits. The loop, and a short breath of it */
  const flare = d => {
    const x = noise(d), o = biq(x.slice(), 'bp', 2000, .7), a = biq(x.slice(), 'bp', 3900, 1), b = biq(x, 'lp', 420, .7); let w = 1, h = 1;
    for (let i = 0; i < o.length; i++) { if (i % 300 == 0) h = rr(.6, 1.3); w += (h - w) * .006; o[i] = (o[i] + .3 * a[i] + .5 * b[i]) * w } norm(o, .8);
    for (let i = 0; i < d * 15; i++) crack(o, rnd() * d, rr(1800, 5600), rr(.0006, .0024), .3 * Math.pow(rnd(), 2)); return biq(o, 'lp', 5200, .6);
  };
  job('L_flare', () => L.loopx(L.rms(flare(5), .16), .6), 1, 4, 24000);
  job('fburn', () => { const o = flare(1.6); envl(o, [[0, 0], [.22, 1], [1.15, 1], [1.6, 0]]); return fade(norm(o, .75), .05, .1) }, 3, 5, 24000);

  /* ---- the belt gun: a round, the barrels winding up and running down, the last echo ---- */
  job('mg', () => {
    const d = .5, o = buf(d), T0 = .0034, f = rr(.95, 1.05); for (let k = 0; k < .05 * SR; k++) { const u = k / SR / T0; o[k] += (1 - u) * Math.exp(-u) * 1.4 }
    burst(o, 0, [[0, 1], [.012, .75], [.06, .2], [.22, 0]], 3600 * f, .6, 1, 'lp'); modes(o, .001, [[58 * f, .05, 1.1], [118, .03, .7]], 1.1, 0);
    modes(o, rr(.031, .037), [[1300 * f, .006, .3], [2500, .004, .18], [620, .008, .25]], .55, .4); roll(o, 60, .03, .34, .16, 7, .3); return fade(norm(drive(o, 2.2), 1), 0, .12);
  }, 5, 4);
  for (const [n, up] of [['mgspin', 1], ['mgslow', 0]]) job(n, () => {
    const d = up ? .8 : 1.7, o = buf(d), x = biq(noise(d), 'bp', 800, 1); let a = 0, b = 0;
    for (let k = 0; k < o.length; k++) { const t = k / SR, u = up ? 1 - Math.exp(-t * 7) : Math.exp(-t * 1.7), f = 40 + 150 * u; a += TAU * f / SR; b += TAU * f * 4.02 / SR; o[k] = (up ? Math.min(1, t * 14) * Math.min(1, (d - t) * 3) : u) * (.5 * Math.sin(a + .7 * Math.sin(a * 2)) + .22 * Math.sin(b + .4 * Math.sin(a)) + .55 * x[k] * (1 + .5 * Math.sin(a / 2))) * (.35 + .65 * u) }
    return fade(norm(drive(o, 1.2), .7), .006, .15);
  }, 2, 4, 24000);
  job('mgend', () => { const o = buf(2.8); roll(o, 460, .01, 2.3, .3, 1.8, .4); return fade(norm(o, .8), .004, .6) }, 2, 4, 24000);

  /* ---- a near stroke of lightning: the air tears, then the weight of it ---- */
  job('thundc', i => {
    const d = 3.8, o = buf(d); let t = .004; for (let k = 0; k < 80 + 20 * i; k++) { crack(o, t, rr(400, 3800), rr(.003, .014), (.35 + .65 * rnd()) * Math.exp(-t * 3.4)); t += -Math.log(1 - rnd() * .98) * (.002 + .03 * t) }
    const r = biq(noise(d), 'bp', [800, 1150][i % 2], .5); envl(r, [[0, 0], [.006, 1], [.16, .55], [.5, .16], [1.6, .05], [d, 0]]); mix(o, norm(r, .8), 0, .9);
    const b = biq(biq(brown(d), 'lp', [130, 160][i % 2], .7), 'hp', 34, .7); envl(b, [[0, 0], [.05, .5], [.16, 1], [.7, .7], [1.8, .3], [d, 0]]); mix(o, norm(b, 1), 0, 1.1);
    return fade(norm(drive(o, 1.5), .97), .001, .7);
  }, 2, 5, 24000);
  /* a small bird at first light: two or three notes that slide */
  job('bird', i => {
    const o = buf(1.2); let t = .02; const base = rr(2600, 3500), m = 2 + i % 3;
    for (let j = 0; j < m; j++) { const d = rr(.07, .16), n = d * SR | 0, f0 = base * rr(.85, 1.2), f1 = f0 * rr(.75, 1.3), s = t * SR | 0; let ph = 0; for (let k = 0; k < n && s + k < o.length; k++) { const u = k / n; ph += TAU * (f0 + (f1 - f0) * u + 130 * Math.sin(u * 40)) / SR; o[s + k] += Math.sin(ph) * Math.pow(Math.sin(Math.PI * u), 1.4) * rr(.97, 1) } t += d + rr(.04, .13) }
    return fade(norm(o, .7), .004, .05);
  }, 4, 6);
}

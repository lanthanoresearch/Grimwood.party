/* ===== Sound lab: feet, hands, weapons, fire =====
   Footsteps are a heel strike, a roll and a toe push-off, each made of what the surface is made of: dry leaves crackle
   (hundreds of tiny fractures), gravel is stones knocking (fractures that ring a little longer), water is air bubbles
   closing, wood and metal are struck bodies with their own modes. Runs inside the lab workers: no game-scope names. */
function labThings(L) {
  const { rnd, rr, buf, biq, svf, norm, fade, mix, drive, crack, modes, bubble, thump, noise, envl, layer, job } = L;
  const TAU = L.TAU; let SR; L.onRate(r => SR = r);
  /* n fractures spread after t0 with an exponential tail of mean `spread` */
  const grains = (o, t0, spread, n, fLo, fHi, dLo, dHi, g, pw = 3) => { for (let i = 0; i < n; i++) crack(o, t0 - Math.log(1 - rnd() * .98) * spread, rr(fLo, fHi), rr(dLo, dHi), g * Math.pow(rnd(), pw)) };
  const bubbles = (o, t0, spread, n, fLo, fHi, dLo, dHi, g, rise = 1.5) => { for (let i = 0; i < n; i++) bubble(o, t0 - Math.log(1 - rnd() * .98) * spread, rr(fLo, fHi), rr(dLo, dHi), g * Math.pow(rnd(), 2), rise) };
  const burst = (o, t, K, f, q, g, type = 'bp') => { const d = K[K.length - 1][0], x = biq(noise(d), type, f, q); envl(x, K); mix(o, x, t, g) };
  const impulse = (o, t, g, n = 40) => { const s = t * SR | 0; for (let j = 0; j < n && s + j < o.length; j++) o[s + j] += (rnd() * 2 - 1) * g * Math.exp(-j / (n * .25)) };
  const done = (o, k = 1.15, p = .85) => fade(norm(drive(o, k), p), .0015, .05);

  /* ---- footsteps, one bank per surface ---- */
  const S = {
    leaves(o, tt) {
      thump(o, .006, rr(70, 95), .09, .5); thump(o, tt, rr(80, 110), .06, .25);
      grains(o, .006, .03, 120, 1400, 8500, .0004, .0022, .55, 2.6); grains(o, tt, .035, 90, 1400, 8500, .0004, .0022, .45, 2.6);
      burst(o, 0, [[0, 0], [.01, .5], [.05, .25], [tt + .01, .4], [tt + .08, .1], [.4, 0]], 3200, .6, .35);
      if (rnd() < .4) for (let j = 0; j < 3; j++) crack(o, rr(.01, tt + .05), rr(600, 1500), rr(.004, .008), rr(.3, .6));
    },
    needles(o, tt) {
      thump(o, .006, rr(65, 85), .1, .6); thump(o, tt, rr(75, 100), .07, .3);
      grains(o, .006, .03, 55, 2000, 7000, .0004, .0016, .25, 3); grains(o, tt, .03, 40, 2000, 7000, .0004, .0016, .2, 3);
      burst(o, 0, [[0, 0], [.015, .6], [.08, .3], [tt + .02, .5], [.3, 0]], 2200, .5, .5);
      biq(o, 'lp', 7000, .7);
    },
    dirt(o, tt) {
      thump(o, .004, rr(85, 115), .07, .7); thump(o, tt, rr(95, 125), .05, .4);
      grains(o, .004, .015, 35, 1500, 5000, .0003, .001, .3, 3); grains(o, tt, .02, 30, 1500, 5000, .0003, .001, .25, 3);
      burst(o, .004, [[0, 0], [.008, 1], [.04, .2], [.1, 0]], 1100, .8, .25); burst(o, tt, [[0, 0], [.02, .6], [.09, 0]], 1600, .7, .2);
    },
    gravel(o, tt) {
      thump(o, .005, rr(80, 105), .07, .45); thump(o, tt, rr(90, 115), .05, .25);
      for (const t of [.005, tt]) { grains(o, t, .03, 90, 2200, 7000, .0012, .004, .5, 2.2); grains(o, t, .02, 12, 900, 1800, .002, .004, .3, 2) }
      burst(o, 0, [[0, 0], [.01, .5], [.06, .2], [tt + .02, .4], [tt + .12, 0]], 3500, .7, .3);
    },
    grass(o, tt) {
      thump(o, .008, rr(70, 90), .08, .35); thump(o, tt, rr(80, 100), .05, .15);
      const a = svf(noise(.25), t => 2500 + 12000 * t, 1.3); envl(a, [[0, 0], [.02, 1], [.1, .3], [.25, 0]]); mix(o, a, 0, .6);
      const b = svf(noise(.18), t => 3000 + 14000 * t, 1.3); envl(b, [[0, 0], [.02, .7], [.18, 0]]); mix(o, b, tt - .02, .4);
      grains(o, .01, .04, 20, 3000, 8000, .0003, .0009, .15, 3);
    },
    mud(o, tt) {
      thump(o, .006, rr(55, 75), .12, .8);
      bubbles(o, .01, .03, 18, 200, 800, .01, .025, .5, .8);
      burst(o, tt + .06, [[0, 0], [.03, .6], [.1, .2], [.18, 0]], 700, .7, .5, 'lp'); bubbles(o, tt + .07, .05, 22, 300, 1200, .006, .018, .4, 1.6);
    },
    splash(o, tt) {
      thump(o, .004, rr(55, 70), .08, .3);
      burst(o, 0, [[0, 0], [.004, 1], [.04, .3], [.15, 0]], 2500, .7, .7, 'lp');
      bubbles(o, .004, .05, 45, 400, 2500, .005, .02, .7, 1.5); bubbles(o, .1, .12, 30, 1500, 4000, .002, .006, .3, 1.2);
      burst(o, tt, [[0, 0], [.02, .5], [.12, 0]], 1800, .6, .3, 'lp'); bubbles(o, tt, .04, 20, 600, 2200, .004, .014, .4, 1.4);
    },
    wade(o, tt) {
      const s = svf(noise(.6), t => 400 + 2200 * Math.sin(Math.PI * Math.min(1, t / .5)), .9, 'lp'); envl(s, [[0, 0], [.12, 1], [.3, .6], [.6, 0]]); mix(o, s, 0, .9);
      bubbles(o, .05, .15, 60, 300, 2000, .006, .025, .5, 1.2); bubbles(o, .25, .2, 25, 1800, 4500, .002, .005, .25, 1);
    },
    wood(o, tt) {
      modes(o, .01, [[rr(105, 130), .05, 1], [rr(230, 280), .035, .6], [rr(480, 560), .02, .35], [rr(950, 1200), .01, .2]], .6);
      modes(o, tt, [[rr(120, 150), .04, 1], [rr(300, 360), .025, .5], [rr(700, 820), .012, .3]], .3);
      for (let i = 0; i < 14; i++) crack(o, rr(0, .2), rr(1800, 6000), .001, .12 * rnd());
      if (rnd() < .3) { let t = tt + .03; const e = t + .12; while (t < e) { modes(o, t, [[rr(420, 470), .008, 1], [rr(1000, 1100), .005, .5]], .08, .1); t += rr(.01, .018) } }
    },
    rock(o, tt) {
      modes(o, .008, [[rr(170, 210), .012, 1], [rr(820, 980), .006, .5], [rr(2300, 2900), .004, .4]], .5, .8);
      modes(o, tt, [[rr(190, 230), .01, 1], [rr(900, 1100), .005, .4]], .25, .6);
      for (let i = 0; i < 55; i++) crack(o, .01 + rnd() * tt * 1.4, rr(2600, 9500), rr(.0004, .0014), Math.pow(rnd(), 3) * .5);
    },
    metal(o, tt) {
      modes(o, .006, [[rr(130, 160), .06, 1], [rr(410, 470), .04, .7], [rr(980, 1100), .03, .5], [rr(1650, 1900), .02, .4], [rr(2800, 3200), .012, .3]], .7, .5);
      modes(o, tt, [[rr(140, 170), .05, 1], [rr(430, 490), .03, .6], [rr(1700, 1950), .015, .3]], .35, .4);
      for (let i = 0; i < 20; i++) crack(o, rnd() * .2, rr(3000, 8000), .0006, .1 * rnd());
    },
  };
  for (const k in S) job('step_' + k, i => { const o = buf(k == 'wade' ? .75 : .5), tt = rr(.08, .13); S[k](o, tt); return done(o) }, k == 'wade' ? 4 : 6, 1);
  /* the extra scrape of a running foot */
  job('scuff', i => { const o = buf(.2); burst(o, 0, [[0, 0], [.015, 1], [.06, .4], [.16, 0]], rr(1500, 2500), .7, .7); grains(o, .005, .04, 25, 2000, 7000, .0004, .0012, .3, 2.5); return done(o, 1.1, .8) }, 4, 1);
  /* the creature's weight: a deep thud you feel, leaves and twigs crushed flat, claws ticking */
  job('mstep_r', i => {
    const o = buf(.9);
    thump(o, .005, rr(32, 40), .35, 1, .5); thump(o, .01, rr(70, 90), .12, .5);
    modes(o, .006, [[rr(110, 140), .03, 1], [rr(260, 320), .015, .5]], .5, .5);
    grains(o, .01, .06, 260, 900, 7500, .0005, .003, .6, 2.2);
    for (let j = 0; j < 6; j++) crack(o, rr(.01, .15), rr(500, 1400), rr(.004, .008), rr(.3, .7));
    for (let j = 0; j < 3; j++) modes(o, rr(.02, .08), [[rr(2000, 3500), .002, 1]], .2, .3);
    return fade(norm(drive(o, 1.4), .95), .001, .15);
  }, 5, 1);
  job('mstep_w', i => {
    const o = buf(.8);
    thump(o, .005, rr(34, 42), .25, .7, .45); grains(o, .01, .05, 120, 900, 7000, .0005, .0025, .35, 2.4);
    for (let j = 0; j < 2; j++) modes(o, rr(.03, .1), [[rr(2200, 3400), .0018, 1]], .12, .25);
    thump(o, .2, rr(45, 55), .14, .3); grains(o, .2, .04, 60, 1200, 7000, .0005, .002, .25, 2.5);
    return fade(norm(drive(o, 1.2), .85), .001, .15);
  }, 4, 1);
  /* clothes: a long rustle (sitting, binding) and a short swish for each step of a run */
  job('cloth', () => { const o = buf(.8); for (let j = 0; j < 4; j++) { const d = rr(.1, .24), w = biq(biq(noise(d), 'bp', rr(1500, 3600), .7), 'hp', 500, .7); envl(w, [[0, 0], [d * .4, 1], [d, 0]]); mix(o, w, j * .17 + rnd() * .05, rr(.4, 1)) } return fade(norm(o, .6), .01, .08) }, 3, 2, 24000);
  job('swish', () => { const d = rr(.14, .24), o = buf(d + .05), w = svf(noise(d), t => rr(1100, 1600) + 9000 * t, 1.1); envl(w, [[0, 0], [d * .35, 1], [d, 0]]); mix(o, biq(w, 'hp', 600, .7), 0, 1); grains(o, d * .2, d * .3, 30, 3000, 8000, .0003, .0008, .12, 3); return fade(norm(o, .7), .01, .04) }, 5, 1);
  /* your own heart: lub (the valves closing as it squeezes), dub (as it lets go). The engine paces them */
  job('heart_lub', () => { const o = buf(.3); thump(o, 0, rr(42, 50), .14, 1, .35); thump(o, .004, rr(85, 100), .06, .35); return fade(norm(biq(o, 'lp', 300, .7), .9), .002, .05) }, 3, 1, 8000);
  job('heart_dub', () => { const o = buf(.25); thump(o, 0, rr(58, 68), .09, .8, .3); thump(o, .003, rr(115, 130), .04, .3); return fade(norm(biq(o, 'lp', 380, .7), .7), .002, .05) }, 3, 1, 8000);

  /* ---- bodies, wood, things ---- */
  const splat = (o, t, g) => { bubbles(o, t, .08, 26, 280, 1500, .004, .02, g * .5, 1.6); burst(o, t, [[0, 0], [.01, 1], [.08, .35], [.4, 0]], 900, .8, g * .8, 'lp') };
  const bone = (o, t, g) => { for (let i = 0; i < 7; i++) { const q = t + i * rr(.008, .03); modes(o, q, [[rr(420, 700), .007, 1], [rr(1300, 1900), .005, .8], [rr(2900, 4200), .003, .6]], g * rr(.4, 1), .9); for (let k = 0; k < 6; k++) crack(o, q + rnd() * .015, rr(2000, 7000), .0008, g * .4 * rnd()) } };
  const tear = (o, t, d, g) => { let q = t; while (q < t + d) { const a = Math.sin(Math.PI * (q - t) / d); crack(o, q, rr(500, 3800), rr(.001, .005), g * a * rr(.2, .8)); q += rr(.0008, .005) } burst(o, t, [[0, 0], [d * .3, 1], [d, 0]], 1200, .7, g * .5) };
  job('crunch', () => { const o = buf(1.2); bone(o, .01, .9); bone(o, .16, .6); splat(o, .05, .7); return fade(norm(drive(o, 1.6), .95), .001, .2) }, 3, 5, 24000);
  job('rip', () => { const o = buf(1.1); tear(o, 0, .34, .6); bone(o, .24, .7); splat(o, .2, .9); return fade(norm(drive(o, 1.6), .95), .001, .2) }, 3, 5, 24000);
  job('stab', () => { const o = buf(.6); modes(o, 0, [[90, .03, 1], [190, .02, .5]], .8, .4); splat(o, .015, .8); return fade(norm(drive(o, 1.5), .9), .001, .1) }, 3);
  job('thud', () => { const o = buf(.4); modes(o, .002, [[rr(70, 95), .045, 1], [rr(160, 210), .03, .5], [rr(380, 460), .012, .25]], .9, .35); for (let i = 0; i < 22; i++) crack(o, rnd() * .12, rr(1500, 6500), .001, .16 * rnd()); return fade(norm(o, .9), .001, .08) }, 4);
  /* an axe: a sharp bite, the thunk of the body, a faint ring in the head of the blade */
  job('chop', () => { const o = buf(.7); impulse(o, 0, 1.2, 60); modes(o, .001, [[rr(140, 180), .04, 1], [rr(320, 380), .025, .7], [rr(700, 850), .01, .4]], 1, .6); modes(o, .002, [[rr(2700, 3100), .05, .12], [rr(5200, 5800), .03, .06]], .5, 0); splat(o, .01, .5); return fade(norm(drive(o, 1.5), .92), .0005, .15) }, 3);
  /* a club or a crowbar: blunt, low, a crack on top */
  job('club', () => { const o = buf(.5); impulse(o, 0, .8, 30); modes(o, .001, [[rr(75, 95), .05, 1], [rr(170, 210), .03, .6], [rr(420, 520), .012, .3]], 1, .5); for (let i = 0; i < 18; i++) crack(o, rnd() * .03, rr(1200, 5000), .0012, .3 * rnd()); return fade(norm(drive(o, 1.4), .9), .0005, .1) }, 3);
  job('rock_hit', () => { const o = buf(.45); modes(o, .001, [[rr(1300, 1700), .006, 1], [rr(2600, 3300), .004, .7], [rr(4500, 5500), .002, .5]], .8, .6); thump(o, .002, rr(110, 140), .05, .4); grains(o, .004, .03, 40, 2000, 7000, .0005, .0015, .3, 2); return fade(norm(drive(o, 1.2), .9), .0005, .08) }, 4);
  job('knock', () => { const o = buf(.5); modes(o, .002, [[rr(290, 340), .028, 1], [rr(720, 860), .018, .7], [rr(1500, 1800), .009, .45], [rr(140, 170), .03, .6]], .9, .5); return fade(norm(o, .9), .001, .1) }, 3);
  /* a twig underfoot or far off */
  job('snap', () => { const o = buf(.6); modes(o, .004, [[rr(700, 950), .006, 1], [rr(1800, 2500), .004, 1], [rr(260, 340), .014, .6]], 1, 1); for (let i = 0; i < 34; i++) crack(o, .004 + Math.pow(rnd(), 2) * .13, rr(1400, 8000), rr(.0006, .003), .5 * Math.pow(rnd(), 2)); return fade(norm(drive(o, 1.6), .95), .0005, .1) }, 4);
  /* a branch torn off a tree: the wood strains, cracks through, the fibres let go one by one, the twigs on it shake */
  job('snap_big', () => {
    const o = buf(1.6), c0 = rr(.18, .26);
    let t = 0; while (t < c0 - .02) { const u = t / c0; modes(o, t, [[rr(300, 340) * (1 + u * .6), .008, 1], [rr(800, 900) * (1 + u * .4), .005, .5]], .08 + .5 * u * u, .2); t += .011 + rr(0, .006) }
    impulse(o, c0, 1.6, 50); crack(o, c0, rr(1500, 2500), .004, 1.2);
    modes(o, c0, [[rr(650, 800), .012, 1], [rr(1600, 2000), .008, .9], [rr(260, 320), .025, .7], [rr(3500, 4200), .004, .6]], 1.2, 1.2);
    modes(o, c0 + .01, [[rr(90, 120), .06, 1], [rr(180, 220), .04, .5]], .4, 0);
    grains(o, c0 + .005, .08, 220, 1200, 8000, .0005, .003, .6, 2);
    let q = c0 + .05; while (q < c0 + .45) { crack(o, q, rr(500, 2400), rr(.002, .006), rr(.1, .45) * (1 - (q - c0) / .45)); q += rr(.006, .03) }
    burst(o, c0 + .02, [[0, 0], [.05, .4], [.35, .15], [.9, 0]], 3800, .5, .25); grains(o, c0 + .05, .2, 200, 2000, 8000, .0004, .0015, .2, 3);
    return fade(norm(drive(o, 1.5), .95), .003, .25);
  }, 3, 2);
  job('creak', () => { const d = 1.6, o = buf(d); let t = .02; while (t < d - .1) { const u = t / d; modes(o, t, [[rr(430, 470) * (1 + .25 * u), .010, 1], [rr(1020, 1120) * (1 + .2 * u), .007, .6], [rr(1900, 2150), .004, .4]], .35 * Math.sin(Math.PI * u) + .05, .25); t += .011 + .02 * Math.abs(Math.sin(u * 9)) + rr(0, .005) } return fade(norm(o, .8), .004, .1) }, 3, 5, 24000);
  /* a body going down: knees, then the rest, cloth and leaves */
  job('fall', () => { const o = buf(1); thump(o, .01, rr(60, 75), .16, .9); thump(o, .1, rr(50, 65), .2, 1); modes(o, .1, [[rr(90, 120), .04, 1], [rr(200, 260), .02, .5]], .5, .5); grains(o, .02, .12, 160, 1400, 8000, .0005, .002, .4, 2); grains(o, .1, .1, 120, 1400, 8000, .0005, .002, .5, 2); burst(o, .05, [[0, 0], [.05, 1], [.3, .3], [.6, 0]], 2400, .7, .3); return fade(norm(drive(o, 1.4), .95), .001, .15) }, 3, 5, 24000);
  job('land', () => { const o = buf(1.3); thump(o, .004, 31, .5, 1.2, .3); thump(o, .006, 57, .3, .8); thump(o, .07, rr(40, 50), .3, .8); modes(o, .004, [[rr(110, 140), .03, 1], [rr(260, 320), .015, .5]], .6, .5); grains(o, .01, .15, 400, 900, 7500, .0005, .003, .45, 2); return fade(norm(drive(o, 1.8), .98), .001, .25) }, 3, 5, 24000);
  job('latch', () => { const o = buf(1.5); for (let j = 0; j < 4; j++) modes(o, .002 + j * rr(.04, .08), [[rr(120, 160), .03, 1], [rr(420, 520), .016, .6], [rr(1100, 1500), .007, .5]], .8, .8); tear(o, .05, .3, .35); for (let i = 0; i < 150; i++) crack(o, .15 + Math.pow(rnd(), 1.3) * 1.2, rr(2200, 8000), rr(.0004, .0016), .22 * rnd()); return fade(norm(drive(o, 1.5), .95), .001, .3) }, 3, 5, 24000);
  const whoosh = (d, f0, f1, q) => { const x = svf(noise(d), t => f0 + (f1 - f0) * Math.sin(Math.PI * t / d), 1 / q); for (let i = 0; i < x.length; i++) x[i] *= Math.pow(Math.sin(Math.PI * i / x.length), 2); return fade(norm(x, .8), .01, .03) };
  job('whoosh', () => whoosh(.34, 260, rr(1000, 1500), .9), 3);
  job('leap', () => { const o = buf(.8); mix(o, whoosh(.6, 140, 700, .8), 0, .8); thump(o, .005, 40, .3, .8); grains(o, .01, .08, 200, 900, 7000, .0005, .003, .5, 2); return fade(norm(o, .9), .002, .1) }, 3, 5, 24000);
  job('pick', () => { const o = buf(.28); burst(o, 0, [[0, 0], [.03, .6], [.2, 0]], 2400, .8, .5); modes(o, .09, [[240, .012, 1], [620, .008, .6]], .5, .4); return fade(norm(o, .6), .004, .05) }, 3);
  /* a flashlight switch: the spring gives, then the contact */
  job('click', () => { const o = buf(.1); modes(o, .001, [[rr(2500, 2800), .002, 1], [rr(4100, 4500), .0015, .8], [rr(850, 950), .004, .5]], .8, .8); modes(o, rr(.014, .022), [[rr(1800, 2100), .003, .7], [rr(3200, 3600), .002, .4]], .5, .5); return norm(o, .7) }, 3);
  job('ignite', () => { const d = 1.3, x = noise(d, .05), o = buf(d); envl(x, [[0, 0], [.05, .2], [.22, 1], [.6, .5], [d, 0]]); for (let i = 0; i < x.length; i++) x[i] *= 1 + .5 * Math.sin(i / SR * TAU * (23 + 9 * Math.sin(i / SR * 11))); mix(o, biq(x, 'lp', 1100, .7), 0, 1); for (let i = 0; i < 60; i++) crack(o, .08 + rnd() * .9, rr(1600, 7000), rr(.0006, .003), .5 * Math.pow(rnd(), 3)); return fade(norm(o, .85), .01, .3) }, 2, 5, 24000);
  job('snuff', () => { const d = 1.1, x = biq(noise(d), 'hp', 2600, .7); envl(x, [[0, 0], [.03, 1], [.3, .35], [d, 0]]); const o = buf(d); mix(o, x, 0, .6); for (let i = 0; i < 70; i++) crack(o, Math.pow(rnd(), 1.6) * .8, rr(2500, 9000), .0007, .5 * rnd() * rnd()); return fade(norm(o, .7), .004, .2) }, 2, 5, 24000);
  /* the dome, touched: a great sheet of glass, far off and low, and a shimmer over it */
  job('domeh', () => { const o = buf(3.2), f = rr(.97, 1.04); modes(o, .002, [[98 * f, .9, 1], [147.6 * f, .8, .7], [261 * f, .7, .55], [415 * f, .55, .4], [739 * f, .42, .26], [1187 * f, .3, .16], [1976 * f, .2, .1], [3120 * f, .12, .06]], .8, .25); for (let i = 0; i < o.length; i++) o[i] *= 1 + .22 * Math.sin(i / SR * TAU * 5.3) * Math.min(1, i / SR * 2); return fade(norm(o, .8), .003, .9) }, 3);
  job('clang', () => { const o = buf(1); modes(o, .001, [[611, .16, 1], [1423, .11, .7], [2287, .08, .5], [3390, .05, .4], [4720, .03, .3]], .8, .6); return fade(norm(o, .85), .0005, .2) });

  /* ---- guns: the shock wave, the muzzle blast, the first answer from the trunks nearby.
     The far answers (cliffs, the chasm) are added by the engine from where the shot actually was ---- */
  const shot = big => {
    const d = 1.6, o = buf(d), T0 = big ? .0042 : .0028;
    for (let i = 0; i < .06 * SR; i++) { const u = i / SR / T0; o[i] += (1 - u) * Math.exp(-u) * 1.6 }
    const x = noise(.35); envl(x, [[0, 1], [.02, .7], [.09, .2], [.35, 0]]); mix(o, biq(x, 'lp', big ? 3600 : 5600, .6), 0, 1);
    modes(o, .001, [[big ? 46 : 72, .07, 1], [big ? 95 : 140, .035, .6]], 1.1, 0);
    for (let j = 0; j < 260; j++) {
      const t = .02 + Math.pow(rnd(), 1.6) * 1.3, s = t * SR | 0, g = .2 * Math.exp(-t * 2.4) * rnd(), f = Math.max(.04, .5 * Math.exp(-t * 1.5)), n = rr(.004, .02) * SR | 0; let l = 0;
      for (let i = 0; i < n && s + i < o.length; i++) { l += ((rnd() * 2 - 1) - l) * f; o[s + i] += l * g * 2.4 * Math.exp(-i / n * 3) }
    }
    return fade(norm(drive(o, 2.6), 1), 0, .3);
  };
  job('shot_rev', () => shot(0), 2, 2); job('shot_sg', () => shot(1), 2, 2);
  /* a shot heard from far away, or coming back off rock: the highs are gone, the low end rolls */
  job('shot_far', () => {
    const d = 3, o = buf(d); thump(o, 0, rr(55, 70), .25, 1, .3);
    for (let j = 0; j < 40; j++) { const t = Math.pow(rnd(), 1.4) * 2.2, x = biq(noise(.25), 'lp', rr(250, 600), .7); envl(x, [[0, 0], [.02, 1], [.25, 0]]); mix(o, x, t, .5 * Math.exp(-t * 1.4) * rr(.3, 1)) }
    const n = biq(noise(.2), 'lp', 1400, .6); envl(n, [[0, 1], [.03, .5], [.2, 0]]); mix(o, n, 0, .7);
    return fade(norm(o, .9), .001, .6);
  }, 2, 4, 8000);

  /* ---- fire: a low breathing roar, crackles, sap pops. Loops ---- */
  const fire = (d, big) => {
    const o = buf(d), x = noise(d, big ? .015 : .025);
    let m = 1, mt = 1; for (let k = 0; k < x.length; k++) { if (k % 200 == 0) mt = rr(.4, 1.5); m += (mt - m) * .0016; x[k] *= m * (1 + .25 * Math.sin(k / SR * TAU * (4 + 3 * Math.sin(k / SR * .7)))) }
    mix(o, norm(biq(biq(x, 'lp', big ? 380 : 520, .6), 'hp', 70, .7), 1), 0, big ? .3 : .26);
    if (big) { const y = noise(d, .08); mix(o, norm(biq(y, 'lp', 900, .6), 1), 0, .12) }
    const h = biq(noise(d), 'bp', 3200, .8); for (let k = 0; k < h.length; k++) h[k] *= .055 * (.6 + .4 * Math.sin(k / SR * TAU * .9)); mix(o, h, 0, 1);
    let t = 0; const rate = big ? 26 : 18;
    while (t < d) { t += -Math.log(1 - rnd()) / rate; crack(o, t, rr(900, 6500), rr(.0006, .005), .6 * Math.pow(rnd(), 4) + .03); if (rnd() < (big ? .04 : .03)) for (let j = 0; j < 5; j++) crack(o, t + j * rr(.003, .012), rr(700, 3000), .004, .5 * rnd()) }
    if (big) for (let j = 0; j < 3; j++) modes(o, rr(.5, d - .5), [[rr(200, 260), .02, 1], [rr(480, 560), .012, .5]], .15, .3);
    return L.loopx(norm(drive(o, 1.4), .8), 1);
  };
  job('L_torch', () => fire(6.5, 0), 2, 2, 24000);
  job('L_camp', () => fire(9, 1), 1, 3, 24000);
}

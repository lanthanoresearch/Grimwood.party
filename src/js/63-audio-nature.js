/* ===== Sound lab: the night, water, wind, rooms and music =====
   Choruses (crickets, peepers, katydids) and water are written with wrap-around so the loop has no seam.
   Rooms are stereo impulse responses for the convolution reverb: scattered early reflections (trunks, walls),
   a diffuse tail whose highs die first, and for cliffs, discrete returning echoes.
   Runs inside the lab workers: no game-scope names. */
function labNature(L) {
  const { rnd, rr, buf, biq, svf, norm, rms, fade, mix, drive, crack, modes, bubble, thump, noise, pink, brown, envl, vox, layer, loopx, job } = L;
  const TAU = L.TAU; let SR; L.onRate(r => SR = r);
  /* mix with wrap-around: whatever runs past the end comes in at the start */
  const mixw = (o, x, t, g = 1) => { const N = o.length, s = ((t * SR | 0) % N + N) % N; for (let i = 0; i < x.length; i++) o[(s + i) % N] += x[i] * g; return o };
  /* a pure whistle with a pitch contour: birds, owls, frogs */
  const whistle = (d, fK, aK, h2 = .08, h3 = .03, br = 0) => { const x = buf(d); let ph = 0, lp = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * L.key(fK, t) / SR; const w = rnd() * 2 - 1; lp += (w - lp) * .3; x[i] = L.key(aK, t) * (Math.sin(ph) + h2 * Math.sin(2 * ph) + h3 * Math.sin(3 * ph) + br * lp) } return x };

  /* ---- wind ---- */
  /* broad wind in the canopy: five bands whose centres wander, so it surges and sighs */
  job('L_wind', () => { const d = 16, o = buf(d); for (let b = 0; b < 5; b++) { const f = [120, 230, 410, 700, 1150][b], x = noise(d, b < 2 ? .06 : .2); let y = 0, v = 0, m = 0, mt = 0; for (let k = 0; k < x.length; k++) { if (k % 64 == 0) { mt += (rnd() - .5) * .05; mt *= .997; m += (mt - m) * .01 } const ff = f * (1 + m * 1.1), q = .35 + .04 * b, w = 2 * Math.sin(Math.PI * ff / SR); v += w * (x[k] - y - v * q); y += w * v; o[k] += v * [1, .9, .6, .32, .14][b] * (1 + m * 2) } } return loopx(norm(o, .8), 2) }, 2, 2, 16000);
  /* leaves in the canopy: thousands of tiny ticks that swell and fall back */
  job('L_canopy', i => { const d = 12, o = buf(d); for (let k = 0; k < 9000; k++) { const t = rnd() * d, s = .5 + .5 * Math.sin(t * TAU / 6 + i); crack(o, t, rr(1700, 7800), rr(.0005, .002), .1 * Math.pow(rnd(), 2) * (.35 + .65 * s)) } const w = biq(noise(d), 'bp', 3600, .5); for (let k = 0; k < w.length; k++) w[k] *= .035 * (1 + .5 * Math.sin(k / SR * TAU / 3)); mix(o, w, 0, 1); return loopx(norm(o, .7), 1.5) }, 2, 2, 24000);
  /* the chasm breathes: a low hollow moan from far below, a thin whistle over the lip */
  job('L_chasm', () => {
    const d = 14, o = buf(d), x = brown(d);
    const a = svf(x.slice(), t => 70 + 25 * Math.sin(t * TAU / 7), 6, 'bp'), b = svf(x.slice(), t => 140 + 40 * Math.sin(t * TAU / 4.6 + 1), 5, 'bp');
    mix(o, norm(a, 1), 0, .8); mix(o, norm(b, 1), 0, .45);
    const w = svf(pink(d), t => 760 + 140 * Math.sin(t * TAU / 9), 22, 'bp'); for (let k = 0; k < w.length; k++) w[k] *= Math.pow(.5 + .5 * Math.sin(k / SR * TAU / 5.3), 3); mix(o, norm(w, 1), 0, .18);
    return loopx(norm(o, .8), 2);
  }, 1, 3, 8000);
  /* a gust: it comes up through the trees, peaks, and passes */
  job('gust', () => {
    const d = rr(4.5, 6), K = [[0, 0], [d * .3, .55], [d * .5, 1], [d * .75, .45], [d, 0]], o = buf(d);
    const x = svf(pink(d), t => 260 + 760 * L.key(K, t), .8, 'bp'); envl(x, K); mix(o, norm(x, 1), 0, .7);
    const h = biq(noise(d), 'hp', 2400, .6); envl(h, K); mix(o, h, 0, .08);
    for (let k = 0; k < 2600; k++) { const t = rnd() * d; crack(o, t, rr(1700, 7800), rr(.0005, .002), .14 * Math.pow(rnd(), 2) * L.key(K, t)) }
    return fade(norm(o, .85), .2, .6);
  }, 3, 4, 16000);

  /* ---- insects ---- */
  /* a field of crickets: each chirps its own steady rhythm, a few close, many further */
  job('L_crickets', i => {
    const d = 8, o = buf(d);
    for (let c = 0; c < 12; c++) {
      const f = rr(4100, 4900), per = d / (7 + (rnd() * 10 | 0)), off = rnd() * per, np = 3 + (rnd() * 2 | 0), a = c < 3 ? rr(.6, 1) : rr(.12, .4), sp = rr(.018, .026);
      const ch = buf(np * sp + .03); for (let p = 0; p < np; p++) { const s = p * sp * SR | 0, N = .014 * SR | 0; for (let k = 0; k < N; k++) ch[s + k] += Math.sin(TAU * f * k / SR) * Math.pow(Math.sin(Math.PI * k / N), 1.5) }
      if (c >= 3) biq(ch, 'lp', 6000, .7);
      for (let t = off; t < d; t += per) mixw(o, ch, t + rr(-.004, .004), a);
    }
    return rms(o, .12);
  }, 2, 3, 16000);
  job('cricket', () => { const o = buf(1.5), f = rr(4100, 4900), n = 2 + (rnd() * 3 | 0); for (let c = 0; c < n; c++) for (let p = 0; p < 4; p++) { const s = (c * .36 + p * .022) * SR | 0, N = .015 * SR | 0; for (let k = 0; k < N; k++) o[s + k] += Math.sin(TAU * f * k / SR * (1 - .02 * k / N)) * Math.pow(Math.sin(Math.PI * k / N), 1.5) } return norm(o, .6) }, 4, 3, 16000);
  /* katydids: a dry rasp in two or three syllables, high up */
  job('L_katydid', () => {
    const d = 8, o = buf(d);
    for (let c = 0; c < 4; c++) {
      const per = d / (6 + (rnd() * 3 | 0)), off = rnd() * per, f = rr(6500, 8500), a = rr(.3, 1), syl = 2 + (rnd() * 2 | 0);
      const call = buf(syl * .16 + .05); for (let s = 0; s < syl; s++) for (let p = 0; p < 6; p++) { const x = biq(noise(.006), 'bp', f, 3); envl(x, [[0, 0], [.001, 1], [.006, 0]]); mix(call, x, s * .16 + p * .011, 1) }
      for (let t = off; t < d; t += per) mixw(o, call, t, a);
    }
    return rms(o, .1);
  }, 1, 3, 24000);
  /* a mosquito finding your ear */
  job('mosquito', () => { const d = 2.6, o = buf(d); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, f = 560 * (1 + .04 * Math.sin(t * 2.3) + .1 * (t / d - .5)); ph += f / SR; ph -= ph | 0; o[i] = ((ph * 2 - 1) - .4 * Math.sin(TAU * 2 * ph)) * Math.pow(Math.sin(Math.PI * t / d), 2) * (.8 + .2 * Math.sin(t * TAU * 7)) } return fade(norm(biq(biq(o, 'hp', 400, .7), 'lp', 5000, .7), .5), .05, .2) }, 1, 6, 16000);

  /* ---- frogs ---- */
  /* spring peepers: a rising whistle, a dozen frogs out of step */
  job('L_peepers', () => {
    const d = 8, o = buf(d);
    for (let c = 0; c < 14; c++) {
      const f0 = rr(2650, 3000), a = c < 4 ? rr(.5, 1) : rr(.1, .35), per = rr(.6, 1.4), off = rnd() * d;
      for (let t = off; t < off + d; t += per * rr(.92, 1.08)) { const q = rr(.09, .14); mixw(o, whistle(q, [[0, f0], [q, f0 * 1.14]], [[0, 0], [q * .3, 1], [q, 0]], .05, .02), t, a) }
    }
    return rms(biq(o, 'lp', 7000, .7), .1);
  }, 1, 3, 16000);
  /* a green frog plucking its banjo string; a bullfrog saying its name */
  job('frog', i => {
    if (i < 2) { const o = buf(.5), f = rr(160, 230); modes(o, .002, [[f, .05, 1], [f * 2.02, .03, .5], [f * 3.1, .02, .3]], .9, .2); thump(o, .002, f * .5, .08, .3); return fade(norm(biq(biq(o, 'pk', 600, 1, 6), 'lp', 2400, .7), .85), .002, .1) }
    const d = 1.3, x = vox({ dur: d, len: 26, wide: 1.4, f0: [[0, 95], [.3, 108], [.5, 92], [.7, 100], [d, 80]], shape: [[0, 'o'], [.3, 'u'], [.45, 'o'], [.7, 'm'], [d, 'u']], amp: [[0, 0], [.05, 1], [.35, .8], [.45, .1], [.55, 1], [1.1, .7], [d, 0]], voice: 1, tense: .8, breath: .1, rough: .3, am: 30, amd: .5 });
    return fade(norm(biq(x, 'lp', 1500, .7), .85), .01, .15);
  }, 4, 4, 16000);

  /* ---- water ---- */
  /* a creek over stones: thousands of bubbles closing, a low rush under them */
  job('L_creek', () => {
    const d = 8, o = buf(d);
    const N = o.length;
    for (let k = 0; k < 7000; k++) {
      /* one bubble, written straight into the loop with wrap-around */
      const f = 450 * Math.pow(7, rnd()), dd = rr(.003, .02), rise = rr(.4, 2), g = .08 * Math.pow(rnd(), 2), s = rnd() * N | 0, n = dd * 6 * SR | 0, kd = Math.exp(-1 / (dd * SR));
      let ph = 0, e = 1; for (let i = 0; i < n; i++) { const u = i / n; ph += TAU * f * (1 + rise * u * u) / SR; o[(s + i) % N] += g * Math.sin(ph) * e * Math.min(1, i / 12); e *= kd }
    }
    const r = biq(pink(d), 'lp', 380, .6), w = L.wander(r.length, .5, .4); for (let k = 0; k < r.length; k++) r[k] *= .5 + w[k]; mix(o, rms(r, .05), 0, 1);
    const h = biq(noise(d), 'bp', 2600, .6); mix(o, rms(h, .012), 0, 1);
    return rms(o, .14);
  }, 2, 3, 16000);
  /* a pond's edge: small waves, a drip, now and then a plop */
  job('L_pond', () => {
    const d = 8, o = buf(d), x = biq(brown(d), 'lp', 500, .6);
    for (let k = 0; k < x.length; k++) x[k] *= Math.pow(.5 + .5 * Math.sin(k / SR * TAU * .31 + Math.sin(k / SR * TAU * .07) * 2), 2);
    mix(o, rms(x, .05), 0, 1);
    for (let k = 0; k < 40; k++) { const b = buf(.08); bubble(b, 0, rr(900, 2600), rr(.004, .012), 1, rr(.8, 1.6)); mixw(o, b, rnd() * d, rr(.05, .2)) }
    for (let k = 0; k < 3; k++) { const b = buf(.3); bubble(b, 0, rr(300, 500), .03, 1, .6); thump(b, 0, 80, .08, .3); mixw(o, b, rnd() * d, .3) }
    return rms(o, .08);
  }, 1, 3, 16000);

  /* ---- animals far off ---- */
  /* a great horned owl (hoo, hoo-hoo, hoo, hoo) and a barred owl (who cooks for you) */
  job('owl', i => {
    const o = buf(3.2);
    if (i < 2) { const f = [338, 372][i]; for (const [t, l, g] of [[0, .2, .5], [.36, .14, .5], [.6, .62, 1], [1.5, .55, .8]]) mix(o, whistle(l, [[0, f], [l * .5, f * 1.04], [l, f * .96]], [[0, 0], [l * .15, g], [l * .7, g * .8], [l, 0]], .1, .04, .25), t, 1) }
    else { let t = 0; for (const [l, a, b, g] of [[.3, 420, 520, .7], [.25, 470, 560, .8], [.22, 520, 500, .7], [.6, 560, 380, 1], [.3, 420, 520, .7], [.25, 470, 560, .8], [.25, 520, 500, .7], [.9, 600, 330, 1]]) { mix(o, whistle(l, [[0, a], [l * .4, b], [l, b * .9]], [[0, 0], [l * .2, g], [l * .8, g * .7], [l, 0]], .15, .06, .3), t, 1); t += l + .04 } }
    return fade(norm(biq(o, 'lp', 2200, .7), .7), .01, .1);
  }, 3, 4, 16000);
  /* coyotes: one starts to howl, the others answer in yips and wavering cries */
  job('coyotes', () => {
    const d = 5.5, o = buf(d);
    for (let v = 0; v < 4; v++) {
      let t = v * rr(.2, .7);
      while (t < d - .6) {
        if (rnd() < .3) { const l = rr(.7, 1.4), f = rr(520, 820); mix(o, vox({ dur: l, len: 17, f0: [[0, f * .8], [l * .3, f * 1.2], [l * .7, f * 1.1], [l, f * .7]], shape: [[0, 'u'], [l * .4, 'o'], [l, 'u']], amp: [[0, 0], [l * .2, 1], [l * .8, .7], [l, 0]], tense: .85, breath: .3, rough: .3, wob: .25, jit: .03 }), t, rr(.4, .8)); t += l + rr(.05, .3) }
        else { const l = rr(.07, .14), f = rr(750, 1200); mix(o, vox({ dur: l, len: 15, f0: [[0, f * .8], [l * .3, f * 1.25], [l, f * .9]], shape: [[0, 'e'], [l, 'A']], amp: [[0, 0], [l * .2, 1], [l, 0]], tense: .9, breath: .3, rough: .4 }), t, rr(.3, .7)); t += l + rr(.04, .2) }
      }
    }
    return fade(norm(biq(o, 'lp', 4200, .7), .8), .05, .6);
  }, 2, 5, 16000);
  /* a wolf, very far away; in one, a second joins */
  job('wolf', i => {
    const d = 6.5, o = buf(d), w = (t0, b) => vox({ dur: 5.2, len: 22, f0: [[0, 300 * b], [.5, 450 * b], [2.6, 430 * b], [4.2, 395 * b], [5.2, 290 * b]], shape: [[0, 'u'], [.6, 'o'], [4.2, 'o'], [5.2, 'u']], amp: [[0, 0], [.5, 1], [4.2, .8], [5.2, 0]], tense: .7, breath: .25, rough: .1, wob: .06, jit: .008 });
    mix(o, w(0, rr(.95, 1.05)), 0, 1); if (i) mix(o, w(0, rr(1.15, 1.25)), 1.2, .7);
    return fade(norm(biq(o, 'lp', 3000, .7), .8), .05, .5);
  }, 2, 5, 16000);
  /* a trunk leaning in the wind */
  job('treecreak', () => { const d = 3.4, o = buf(d); let t = .05; while (t < d - .2) { const u = t / d; modes(o, t, [[rr(150, 165) * (1 + .12 * Math.sin(u * 4)), .03, 1], [rr(330, 352), .02, .8], [rr(760, 820), .010, .35]], .4 * Math.pow(Math.sin(Math.PI * u), 2), .12); t += .020 + .03 * Math.abs(Math.sin(u * 7)) + rr(0, .006) } return fade(norm(o, .8), .01, .3) }, 3, 4, 16000);
  /* a dead branch letting go high up and coming down through the others */
  job('branchfall', () => { const o = buf(1.8); modes(o, .01, [[rr(105, 130), .05, 1], [rr(230, 280), .035, .6], [rr(480, 560), .02, .35]], .5); for (let i = 0; i < 130; i++) crack(o, Math.pow(rnd(), 1.1) * 1.1, rr(900, 6500), rr(.0008, .004), .4 * Math.pow(rnd(), 2)); thump(o, 1.05, rr(70, 90), .12, .7); for (let i = 0; i < 80; i++) crack(o, 1.05 + Math.pow(rnd(), 2) * .2, rr(1400, 8000), rr(.0005, .002), .4 * Math.pow(rnd(), 2)); return fade(norm(o, .85), .001, .2) }, 2, 4, 24000);
  /* dawn: a robin, a thrush, a sparrow's trill, a chickadee; a crow */
  job('bird', i => {
    const o = buf(3); let t = .05;
    if (i == 0) for (let n = 0; n < 4; n++) { const l = rr(.14, .22), a = rr(1900, 2500), b = a * rr(1.15, 1.4); mix(o, whistle(l, [[0, a], [l * .4, b], [l, a * .95]], [[0, 0], [l * .2, 1], [l, 0]], .12, .03), t, 1); t += l + rr(.05, .12) }
    else if (i == 1) { mix(o, whistle(.45, [[0, 2600], [.45, 2620]], [[0, 0], [.05, 1], [.4, .8], [.45, 0]], .05, .01), t, 1); t += .5; for (let n = 0; n < 7; n++) { const l = .07, f = 3000 + 300 * n + rr(-80, 80); mix(o, whistle(l, [[0, f], [l, f * 1.05]], [[0, 0], [.01, 1], [l, 0]], .06, .01), t, .7 - n * .05); t += .075 } }
    else if (i == 2) { for (let n = 0; n < 2; n++) { const l = .2; mix(o, whistle(l, [[0, 3500], [l, 4300]], [[0, 0], [.03, 1], [l, 0]], .05, .01), t, .8); t += .26 } for (let n = 0; n < 18; n++) { const l = .03; mix(o, whistle(l, [[0, 4800], [l, 4200]], [[0, 0], [.005, 1], [l, 0]], .05, 0), t, .7); t += .05 } }
    else if (i == 3) { mix(o, whistle(.35, [[0, 3950], [.35, 3900]], [[0, 0], [.04, 1], [.3, .9], [.35, 0]], .03, 0), t, 1); mix(o, whistle(.4, [[0, 3420], [.4, 3380]], [[0, 0], [.04, .9], [.35, .8], [.4, 0]], .03, 0), t + .42, 1) }
    else for (let n = 0; n < 3; n++) { const l = rr(.28, .36); mix(o, vox({ dur: l, len: 12, f0: [[0, 480], [l * .3, 560], [l, 420]], shape: [[0, 'a'], [l * .3, 'A'], [l, 'a']], amp: [[0, 0], [.02, 1], [l * .7, .7], [l, 0]], tense: .95, breath: .5, rough: .9, jit: .05 }), t, 1); t += l + rr(.15, .25) }
    return fade(norm(biq(o, 'lp', 9000, .7), .75), .005, .1);
  }, 5, 6, 24000);

  /* ---- rooms: stereo impulse responses, unit energy; the engine sets how much of each you hear ---- */
  const room = o => {
    const d = o.d, ch = [0, 1].map(c => {
      const x = buf(d);
      /* early reflections: each one a short scattered burst, quieter and duller the later it comes */
      for (let k = 0; k < o.er; k++) {
        const t = o.pre + Math.pow(rnd(), o.erc || 1.3) * o.ers, g = o.erg * Math.exp(-t * 6.9 / o.t60) * rr(.3, 1) * (rnd() < .5 ? -1 : 1), n = rr(.001, .004) * SR | 0, s = t * SR | 0, f = Math.max(.08, .9 - t * 3);
        let l = 0; for (let i = 0; i < n && s + i < x.length; i++) { l += ((rnd() * 2 - 1) - l) * f; x[s + i] += l * g * Math.exp(-i / n * 3) }
      }
      /* the diffuse tail */
      const tl = noise(d), on = o.pre + o.ers * .3;
      for (let i = 0; i < tl.length; i++) { const t = i / SR; tl[i] *= o.tg * Math.exp(-t * 6.9 / o.t60) * Math.min(1, Math.max(0, (t - o.pre) / on)) }
      svf(tl, t => o.lp0 * Math.pow(o.lp1 / o.lp0, Math.min(1, t / d)), .7, 'lp');
      mix(x, tl, 0, 1);
      /* echoes coming back off rock: smeared, duller each time */
      for (const [t, g, lp] of o.echo || []) { const e = buf(.12); for (let k = 0; k < 30; k++) { const q = Math.pow(rnd(), 2) * .08, s = q * SR | 0, n = rr(.001, .003) * SR | 0; for (let i = 0; i < n && s + i < e.length; i++) e[s + i] += (rnd() * 2 - 1) * Math.exp(-q * 30) * (rnd() < .5 ? -1 : 1) } biq(e, 'lp', lp, .7); mix(x, e, t + (c ? rr(.004, .015) : 0), g * rr(.8, 1)) }
      for (const [f, q, g] of o.res || []) biq(x, 'pk', f, q, g);
      return biq(x, 'hp', 40, .7);
    });
    let e = 0; for (const x of ch) for (let i = 0; i < x.length; i++) e += x[i] * x[i];
    const k = 1 / Math.sqrt(e / 2 || 1); for (const x of ch) for (let i = 0; i < x.length; i++) x[i] *= k;
    return { ch };
  };
  job('ir_open', () => room({ d: 2.6, pre: .006, er: 70, ers: .2, erg: .5, t60: 1.9, tg: .22, lp0: 6500, lp1: 900 }), 1, 0);
  job('ir_dense', () => room({ d: 1.9, pre: .004, er: 140, ers: .1, erg: .7, t60: 1.25, tg: .25, lp0: 4800, lp1: 700 }), 1, 0);
  job('ir_field', () => room({ d: 2.2, pre: .005, er: 45, erc: .7, ers: .34, erg: .55, t60: 1.2, tg: .12, lp0: 3200, lp1: 700 }), 1, 0);
  job('ir_cliff', () => room({ d: 5, pre: .008, er: 50, ers: .16, erg: .4, t60: 3.4, tg: .16, lp0: 4200, lp1: 450, echo: [[.34, .9, 2600], [.58, .55, 2100], [.93, .5, 1600], [1.38, .32, 1200], [1.95, .22, 900], [2.7, .14, 700]] }), 1, 0);
  job('ir_barn', () => room({ d: 1.5, pre: .003, er: 220, ers: .05, erg: .9, t60: 1.05, tg: .3, lp0: 5000, lp1: 1400, res: [[180, 1.2, 6], [420, 1.4, 4], [900, 1.5, 2]] }), 1, 0);
  job('ir_cabin', () => room({ d: .65, pre: .002, er: 160, ers: .03, erg: .9, t60: .42, tg: .3, lp0: 6000, lp1: 2500, res: [[250, 1.3, 4]] }), 1, 0);

  /* ---- music: drones that rise with the danger, stings, the menu ---- */
  const saws = (d, F, lpK, env = () => 1) => { const o = buf(d); F.forEach((f, v) => { let ph = rnd(), lp = 0, l2 = 0; const r = rr(.05, .13), p0 = rnd() * 6; for (let k = 0; k < o.length; k++) { const t = k / SR; ph += f * (1 + .002 * Math.sin(t * r * TAU * 3 + p0)) / SR; ph -= ph | 0; const s = (ph * 2 - 1) + (rnd() * 2 - 1) * .5; lp += (s - lp) * lpK; l2 += (lp - l2) * lpK * 1.8; o[k] += l2 * (.6 + .4 * Math.sin(t * r * TAU + p0)) * env(t, v) / (1 + v * .25) } }); return o };
  job('mu_low', () => loopx(norm(saws(19, [36.7, 36.95, 55, 73.4, 73.9, 110.3], .028), .8), 3), 1, 4, 8000);
  /* bowed strings a semitone apart, each swelling in its own time */
  job('mu_mid', () => {
    const d = 19, o = buf(d);
    [146.8, 155.6, 220, 233.1].forEach((f, v) => { let ph = rnd(); const p0 = rnd() * 6, r = rr(.06, .1), vr = rr(4.4, 5.1); const x = buf(d); for (let k = 0; k < x.length; k++) { const t = k / SR; ph += f * (1 + .004 * Math.sin(t * TAU * vr)) / SR; ph -= ph | 0; x[k] = ((ph * 2 - 1) + (rnd() * 2 - 1) * .15) * Math.pow(.5 + .5 * Math.sin(t * r * TAU + p0), 2) } biq(x, 'pk', 300, 1.5, 6); biq(x, 'pk', 720, 2, 4); biq(x, 'lp', 1800, .7); mix(o, x, 0, 1 / (1 + v * .3)) });
    return loopx(norm(o, .8), 3);
  }, 1, 4, 16000);
  /* glass and bowed metal, very high and thin */
  job('mu_high', () => {
    const d = 19, o = buf(d);
    [1174.7, 1244.5, 1760, 1864.7, 2489].forEach((f, v) => { const p0 = rnd() * 6, r = rr(.04, .09); for (let k = 0; k < o.length; k++) { const t = k / SR; o[k] += Math.sin(TAU * f * t + Math.sin(t * 2.1 + v)) * Math.pow(.5 + .5 * Math.sin(t * r * TAU + p0), 3) * .25 } });
    const s = svf(noise(d), t => 2200 + 300 * Math.sin(t * TAU / 11), 30, 'bp'); for (let k = 0; k < s.length; k++) s[k] *= Math.pow(.5 + .5 * Math.sin(k / SR * TAU / 7.3), 4); mix(o, norm(s, 1), 0, .25);
    return loopx(norm(o, .7), 3);
  }, 1, 4, 16000);
  /* the chase: a low drum like a big slow heart */
  job('mu_pulse', () => {
    const d = 8, o = buf(d), beat = d / 10;
    for (let n = 0; n < 10; n++) { const h = buf(.6); thump(h, 0, 52, .45, 1, .25); thump(h, 0, 104, .12, .3); const z = biq(noise(.05), 'lp', 260, .7); envl(z, [[0, 1], [.05, 0]]); mix(h, z, 0, .4); mixw(o, h, n * beat, n % 2 ? .6 : 1); if (n % 2 == 0) mixw(o, h, n * beat + .22, .45) }
    return norm(biq(o, 'lp', 900, .7), .85);
  }, 1, 4, 8000);
  job('sting', i => { const d = 2.6, o = buf(d); for (let v = 0; v < 9; v++) { const f = [58, 61.5, 116, 123, 233, 247, 466, 494, 523][v] * (i ? 1.06 : 1); let ph = rnd(), lp = 0; for (let k = 0; k < d * SR; k++) { const t = k / SR, e = Math.pow(Math.min(1, t / .55), 3) * Math.exp(-Math.max(0, t - .6) * 1.8); ph += f * (1 + .004 * Math.sin(t * TAU * (5 + v * .3)) + .0015 * (rnd() - .5)) / SR; ph -= ph | 0; const s = (ph * 2 - 1) + (rnd() * 2 - 1) * .25; lp += (s - lp) * (.05 + .22 * e); o[k] += lp * e * .3 } } modes(o, .58, [[41, .35, 1.5], [67, .2, .8]], 1, .2); return fade(norm(drive(o, 1.6), .9), .02, .5) }, 2, 3, 16000);
  /* the first time you see it: everything at once, a hit in the chest, metal screaming */
  job('sting_big', () => {
    const d = 4.2, o = buf(d);
    for (let v = 0; v < 10; v++) { const f = [36.7, 38.9, 73.4, 77.8, 146.8, 155.6, 293.7, 311.1, 587.3, 622.3][v]; let ph = rnd(), lp = 0; for (let k = 0; k < d * SR; k++) { const t = k / SR, e = Math.min(1, t / .08) * Math.exp(-t * .9); ph += f * (1 + .006 * Math.sin(t * TAU * (5.5 + v * .4))) / SR; ph -= ph | 0; lp += ((ph * 2 - 1) - lp) * (.03 + .3 * e); o[k] += lp * e * .25 } }
    thump(o, 0, 38, .9, 2, .3); const n = biq(noise(.4), 'lp', 1200, .6); envl(n, [[0, 1], [.4, 0]]); mix(o, n, 0, .8);
    const s = svf(noise(d), t => 1800 + 2400 * Math.exp(-t * .6), 25, 'bp'); envl(s, [[0, 0], [.05, 1], [1.8, .35], [d, 0]]); mix(o, norm(s, 1), 0, .4);
    return fade(norm(drive(o, 1.8), .95), .002, .8);
  }, 1, 3, 16000);
  /* a bowed steel bowl with water moving in it */
  job('wph', i => { const d = 6, o = buf(d), B = [[311, 447, 683, 941, 1259, 1741], [277, 401, 619, 907, 1187, 1607], [233, 369, 571, 823, 1103, 1511], [349, 521, 767, 1051, 1399, 1873]][i]; for (const f of B) { const a = rr(.3, 1) / Math.sqrt(f / 300), t0 = rr(0, .25), dc = rr(1.1, 2.6), be = rr(.015, .06) * (rnd() < .5 ? -1 : 1), bw = rr(.3, .9); let ph = rnd() * 6; for (let k = 0; k < d * SR; k++) { const t = k / SR - t0; if (t < 0) continue; const e = (1 - Math.exp(-t / (.02 + .5 * (i % 2)))) * Math.exp(-t / dc); ph += TAU * f * (1 + be * Math.sin(t * bw * TAU + f) * (1 - Math.exp(-t * .8)) * .6) / SR; o[k] += a * e * Math.sin(ph) * (1 + .25 * Math.sin(t * TAU * (5.2 + i))) } } const w = biq(noise(d), 'bp', B[2], 6); envl(w, [[0, 0], [.3, .4], [1.6, .1], [d, 0]]); mix(o, w, 0, .3); return fade(norm(o, .75), .02, 1.2) }, 3, 5, 16000);
  /* the menu: a low, patient chord under the woods */
  job('mu_menu', () => loopx(norm(biq(saws(22, [73.4, 73.7, 110, 174.6, 220.4, 329.6], .02, (t, v) => v > 3 ? Math.pow(.5 + .5 * Math.sin(t * TAU / 11 + v), 2) : 1), 'lp', 900, .6), .7), 4), 1, 4, 8000);
}

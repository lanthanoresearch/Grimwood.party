/* ===== Sound lab and engine: the helicopter =====
   Two loops of our own making: near, every blade slapping past over the turbine's whine and the wash of air; far, only the low beat that
   carries over the woods, so you hear it long before you see it, and from where. Both come from where it is (HV.S, 54i), a little
   higher as it comes and lower as it goes. labHeli runs inside the lab workers: no game-scope names in it. */
function labHeli(L) {
  const { rnd, rr, buf, biq, norm, mix, noise, drive, job } = L, TAU = L.TAU; let SR; L.onRate(r => SR = r);
  /* 12 beats a second, four blades that are not quite alike, everything a whole number of times in the loop: no seam */
  const beats = (d, f) => { for (let k = 0; k < d * 12; k++) f(k / 12, [1, .82, .94, .74][k % 4]) };
  const wrap = (o, i, v) => { const n = o.length; o[((i % n) + n) % n] += v };
  const slap = (o, t, g, f0, dec, len) => { const s = t * SR | 0; for (let i = 0; i < len * SR; i++) { const u = i / SR; wrap(o, s + i, g * Math.exp(-u / dec) * Math.min(1, u * 420) * Math.sin(TAU * (f0 * u + f0 * .018 * (1 - Math.exp(-u * 60))))) } };
  const steady = (d, f) => L.loopx(f(noise(d + .5)), .5);
  job('L_heli', () => {
    const d = 4, o = buf(d);
    beats(d, (t, g) => { slap(o, t, g, 74, .030, .16); slap(o, t + .004, .5 * g, 151, .017, .09); const s = (t + .001) * SR | 0, n = .055 * SR | 0; let l = 0, h = 0; for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; l += (x - l) * .34; h += (l - h) * .06; wrap(o, s + i, (l - h) * .9 * g * Math.sin(Math.PI * Math.min(1, i / n * 1.6)) * Math.exp(-i / n * 2.4)) } });
    norm(o, .8);
    /* the wash: air that swells with every blade */
    const w = norm(steady(d, x => biq(biq(x, 'lp', 1500, .6), 'hp', 170, .6)), 1); for (let i = 0; i < w.length; i++) w[i] *= .55 + .45 * Math.cos(TAU * (i / SR * 12 - .1)); mix(o, w, 0, .22);
    /* the turbine and the gears: a thin bundle of tones that beat slowly */
    for (const [f, g, m] of [[1184, .030, .5], [1191.5, .024, .25], [2368, .016, .75], [3110, .009, .5], [596, .022, .25], [298, .03, .5]]) for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += g * Math.sin(TAU * f * t) * (.8 + .2 * Math.sin(TAU * m * t)) }
    return norm(drive(o, 1.5), .85);
  }, 1, 4, 16000);
  job('L_helif', () => {
    const d = 4, o = buf(d); beats(d, (t, g) => { slap(o, t, g, 62, .036, .2); slap(o, t + .012, .35 * g, 118, .02, .1) });
    const w = norm(steady(d, x => biq(x, 'lp', 260, .7)), 1); mix(o, w, 0, .12); for (let i = 0; i < o.length; i++) o[i] *= .82 + .18 * Math.sin(TAU * i / SR / 4 * 2);
    return norm(biq(o, 'lp', 420, .6), .85);
  }, 1, 4, 8000);
}
/* every frame, with the sounds that go on (69 audioTick) */
function heliSound(dt, ear) {
  const V = HV.S; if (!V || G.phase == 'menu' || G.phase == 'res') return; const p = V.H.p, d = dist(p, ear), W = wxAt(); if (d > 1500) return;
  const v = V.H.v || [0, 0, 0], u = mul(sub(ear, p), 1 / max(1, d)), rate = clamp(1 / (1 - dot(v, u) / 343), .86, 1.16), air = 1 - .45 * clamp(max(W.r, W.s || 0)), fade = V.loud ?? 1;
  auEmit('heliN', 'L_heli', p, 1.05 * smooth(420, 110, d) * fade, {bus: 'sfx', ref: 20, roll: 1.25, send: .3, pri: 4, rate, tc: .2});
  auEmit('heliF', 'L_helif', p, 1.25 * air * smooth(1500, 900, d) * smooth(14, 70, d) * fade, {bus: 'sfx', ref: 95, roll: .95, send: .55, pri: 4, rate, tc: .35});
  if (d < 45 && AU.tick % 20 == 0) auPush(.35 * smooth(45, 20, d) * fade, .8);
}

/* ===== What stands at the places of tonight's tasks (docs/work/doing-things.md) =====
   A box of odds and ends to go through, the radio, a generator, a gas valve, a telephone junction, a beacon, a lid half dug out:
   what the hands of whoever is at it work on (11d DOK.mode). Laid out from the plan of the night, which every page has, so all
   see the same without a word about it over the net; it stands there before the task comes up and after it is done.
   Nothing here can be bumped into or picked up. */
const TKH = {tkTray: .07, tkRadio: .06, tkGen: .22, tkPhone: .06, tkValve: .24, tkBeacon: .10, tkDig: .03};
const tkKind = x => {
  const w = x.w || ''; if (x.k == 'piece') return null;
  if (x.k == 'search') return 'tkTray';
  if (x.k != 'fix' && x.k != 'call') return null;
  if (/valve/.test(w)) return 'tkValve'; if (/telephone/.test(w)) return 'tkPhone'; if (/beacon/.test(w)) return 'tkBeacon'; if (/dig/.test(w)) return 'tkDig';
  if (/engine|car|truck/.test(w)) { const r = x.ri && reg(x.ri[0], x.ri[1]); return r && r.t == 'wreck' ? null : 'tkGen' }   // (at the old car they work on the car)
  return /radio|help/.test(w) ? 'tkRadio' : 'tkGen';
};
/* the thing of one task: which, where it stands, what it stands on when the place has nothing there, and how high the hands are */
function tkOf(x) {
  if (x.th !== undefined) return x.th; const m = tkKind(x); if (!m || !x.p) return x.th = null;
  const r = x.ri && reg(x.ri[0], x.ri[1]), b = surf(x.p[0], x.p[2], x.p[1] + .02), H = TKH[m], gap = x.p[1] - b - H, up = gap > .06 ? gap : 0, yaw = r ? r.yaw || 0 : hsh(round(x.p[0]), round(x.p[2]), 41) * TAU;
  return x.th = {m, p: [x.p[0], b + up, x.p[2]], q: qY(yaw), y: b + up + H, st: up ? {m: up > .6 ? 'tkDrum' : 'tkBox', p: [x.p[0], b - .02, x.p[2]], q: qY(yaw), s: [1, up + .02, 1]} : null, key: m + round(x.p[0] * 4) + '_' + round(x.p[2] * 4)};
}
function taskThings(cam, LC, parts, props) {
  if (!props || !G.mp || !G.mp.S) return; const S = G.mp.S, n = S.length, seen = new Set();
  for (let i = max(0, G.md.st - 6); i < n; i++) for (let j = 0; j < (S[i].T || []).length; j++) {
    const x = S[i].T[j]; if (dist2(x.p, cam) > 70) continue; const t = tkOf(x); if (!t || seen.has(t.key)) continue; seen.add(t.key); tkMesh(t.m); if (t.st) tkMesh(t.st.m);
    props.push({m: t.m, p: t.p, q: t.q, ts: 1}); if (t.st) props.push({m: t.st.m, p: t.st.p, q: t.st.q, s: t.st.s, ts: 1});
    if (t.m == 'tkValve') { const a = x.wv || (i < G.md.st || i == G.md.st && G.md.d[j] ? 4 : 0), c = cos(a / 2), s = sin(a / 2); props.push({m: 'tkWheel', p: add(t.p, [0, .24, 0]), q: [0, s, 0, c], ts: 1}) }
    if (t.m == 'tkBeacon' && (i < G.md.st || i == G.md.st && G.md.d[j])) { const f = max(0, sin(T0 * 3.2)) ** 6, p = add(t.p, [0, .21, 0]); LC.push({p: add(p, [0, .15, 0]), c: [26 * f, 2.6 * f, 1.4 * f], r: 22, i: 900 + i}); parts.push({p, s: .07 + dist(p, cam) * .004, t: 0, c: [9 * f, .7 * f, .3 * f, 1]}) }
  }
}
/* made one kind at a time, when it first comes near */
const tkMesh = m => { if (!MS[m]) TKM[m == 'tkWheel' ? 'tkValve' : m](rng(77)) };
const TKM = (() => {
  const I = 26, ST = 20, W = L.PLANK, can = (m, x, y, z, r, h, l) => m.tube([[x, y, z], [x, y + h, z]], [r, r], 9, l, {cap: l});
  return {
  /* an open crate: slats round it, and in it what somebody left: cloth, tins, a bottle, a coil of rope, papers */
  tkTray: R => { const m = new Mesh(); box(m, [0, .01, 0], [.19, .01, .25], I3, W, {us: .7});
    for (const s of [-1, 1]) { box(m, [s * .198, .05, 0], [.010, .042, .258], I3, W, {us: .8, ou: R()}); box(m, [0, .05, s * .256], [.206, .042, .010], I3, W, {us: .8, ou: R()}) }
    box(m, [-.07, .045, .10], [.105, .028, .095], rotYXZ(.25, .05, .06), 28); box(m, [-.055, .072, .115], [.080, .010, .072], rotYXZ(.5, 0, .05), 29);
    can(m, .10, .02, -.12, .036, .075, ST); can(m, .125, .02, .06, .030, .060, 12); can(m, .02, .02, -.17, .032, .058, ST); m.tube([[-.13, .045, -.20], [-.10, .047, -.06], [-.09, .048, -.02], [-.085, .049, .02]], [.030, .030, .013, .012], 9, 21, {cap: 21});
    const ring = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 2; ring.push([.02 + cos(a) * (.055 + .004 * sin(i)), .060 + .006 * i / 13, -.04 + sin(a) * .055]) } m.tube(ring, ring.map(() => .008), 5, 23, {}); box(m, [.10, .064, .16], [.060, .003, .045], rotYXZ(.4, .1, 0), 29); MS.tkTray = m.build() },
  /* the radio: a steel case on its back, its deck of dials and fuses up, a whip aerial, a lead over the side */
  tkRadio: R => { const m = new Mesh(); box(m, [0, .024, 0], [.125, .024, .180], I3, I); box(m, [0, .050, 0], [.112, .003, .166], I3, ST);
    for (const x of [-.05, 0, .05]) { m.tube([[x, .058, -.02], [x, .058, .03]], [.0085, .0085], 7, 29, {cap: ST}); for (const z of [-.024, .034]) box(m, [x, .056, z], [.011, .006, .005], I3, ST) }
    for (const [x, z, r] of [[-.06, .115, .026], [.045, .115, .020], [-.055, -.105, .020], [.055, -.105, .026]]) { can(m, x, .052, z, r, .014, 21); box(m, [x, .068, z + r * .5], [.002, .002, r * .45], I3, 29) }
    for (const s of [-1, 1]) m.tube([[s * .125, .03, -.06], [s * .150, .045, -.04], [s * .150, .045, .04], [s * .125, .03, .06]], [.006, .006, .006, .006], 5, I, {});
    m.tube([[.105, .05, .165], [.107, .30, .175], [.115, .62, .20]], [.005, .003, .0015], 5, I, {}); can(m, .105, .048, .165, .012, .03, 21);
    m.tube([[-.125, .02, .12], [-.17, .008, .14], [-.20, .006, .07], [-.18, .006, -.02]], [.005, .005, .005, .005], 5, 21, {}); MS.tkRadio = m.build() },
  /* a small generator: an iron frame, the motor in it with its ribs, the tank, the silencer, bolts round the head */
  tkGen: R => { const m = new Mesh(); for (const x of [-.17, .17]) { m.tube([[x, .014, -.24], [x, .014, .24]], [.012, .012], 7, I, {cap: I}); m.tube([[x, .014, -.21], [x, .16, -.21], [x, .19, -.18], [x, .19, .18], [x, .16, .21], [x, .014, .21]], [.011, .011, .011, .011, .011, .011], 7, I, {}) }
    for (const z of [-.21, .21]) m.tube([[-.17, .10, z], [.17, .10, z]], [.010, .010], 6, I, {}); box(m, [0, .085, -.02], [.115, .06, .13], I3, ST); m.tube([[0, .09, .10], [0, .09, .195]], [.085, .080], 14, 12, {cap: 12});
    for (let i = 0; i < 4; i++) can(m, 0, .142 + i * .020, -.02, .098, .010, ST); can(m, 0, .13, -.02, .078, .150, I); can(m, 0, .275, -.02, .045, .018, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; can(m, cos(a) * .088, .218, -.02 + sin(a) * .088, .011, .020, ST) }
    m.tube([[.12, .10, -.10], [.150, .11, -.10], [.155, .13, .02], [.152, .13, .12]], [.014, .020, .032, .030], 9, 12, {cap: 12}); m.tube([[-.10, .05, .19], [-.16, .02, .26], [-.12, .008, .31], [-.02, .006, .30]], [.007, .007, .007, .007], 5, 21, {}); MS.tkGen = m.build() },
  /* the telephone line's junction: an open box with a drum of wire in it, ends sticking out */
  tkPhone: R => { const m = new Mesh(); box(m, [0, .012, 0], [.13, .012, .17], I3, W, {us: .9}); for (const s of [-1, 1]) { box(m, [s * .124, .036, 0], [.006, .024, .17], I3, ST); box(m, [0, .036, s * .165], [.128, .024, .006], I3, ST) }
    const c = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 5; c.push([cos(a) * .062, .028 + .034 * i / 60, .05 + sin(a) * .062]) } m.tube(c, c.map(() => .0058), 5, 23, {}); can(m, 0, .024, .05, .026, .046, W);
    for (let i = 0; i < 4; i++) { const x = -.075 + i * .05; can(m, x, .024, -.10, .013, .036, 29); m.tube([[x, .062, -.10], [x * 1.1, .080, -.06], [x * .7, .066, -.01]], [.0035, .0035, .0035], 4, i & 1 ? 12 : 21, {}) }
    for (const s of [-1, 1]) m.tube([[s * .05, .03, s * .165], [s * .10, .02, s * .24], [s * .06, -.02, s * .34], [s * .12, -.10, s * .40]], [.006, .006, .006, .006], 5, 21, {}); MS.tkPhone = m.build() },
  /* a gas pipe that comes up and goes down again, a valve on it; its wheel turns */
  tkValve: R => { const m = new Mesh(); m.tube([[0, .0, .22], [0, .045, .20], [0, .06, .14], [0, .06, -.14], [0, .045, -.20], [0, .0, -.22]], [.032, .032, .032, .032, .032, .032], 10, 12, {}); for (const z of [-.085, .085]) m.tube([[0, .06, z - .012], [0, .06, z + .012]], [.060, .060], 12, I, {cap: I});
    m.tube([[0, .06, 0], [0, .13, 0], [0, .15, 0]], [.052, .044, .026], 12, 12, {cap: 12}); m.tube([[0, .14, 0], [0, .262, 0]], [.011, .011], 8, ST, {cap: ST}); MS.tkValve = m.build();
    const w = new Mesh(), P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU; P.push([cos(a) * .13, 0, sin(a) * .13]) } w.tube(P, P.map(() => .0115), 7, 47, {}); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; w.tube([[0, .004, 0], [cos(a) * .125, 0, sin(a) * .125]], [.010, .008], 6, 47, {}) } w.tube([[0, -.012, 0], [0, .014, 0]], [.024, .022], 10, 47, {cap: 47}); MS.tkWheel = w.build() },
  /* a beacon: a squat steel box with a lamp under a guard */
  tkBeacon: R => { const m = new Mesh(); box(m, [0, .045, 0], [.15, .045, .15], I3, 12); box(m, [0, .094, 0], [.135, .006, .135], I3, I); m.tube([[0, .10, 0], [0, .16, 0], [0, .205, 0], [0, .225, 0]], [.062, .060, .044, .012], 14, 25, {cap: 25});
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = cos(a), s = sin(a); m.tube([[c * .078, .10, s * .078], [c * .078, .18, s * .078], [c * .045, .236, s * .045], [0, .248, 0]], [.0045, .0045, .0045, .0045], 5, I, {}); can(m, c * .105, .098, s * .105, .010, .014, ST) } MS.tkBeacon = m.build() },
  /* a lid coming out of the ground, loose earth all round it */
  tkDig: R => { const m = new Mesh(); box(m, [0, .0, 0], [.17, .030, .115], rotYXZ(.3, .03, .04), W, {us: .8}); for (const x of [-.10, .10]) box(m, [x * cos(.3), .012, -x * sin(.3)], [.014, .026, .118], rotYXZ(.3, .03, .04), I);
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + R() * .3, d = .21 + .17 * R(), s = (.075 + .05 * R()) * (1.25 - 1.3 * abs(d - .27)), [v, f] = icosphere(1), b = m.n; v.forEach(p => { const q = 1 + .55 * n3(p[0] * 2.3 + i, p[1] * 2.3, p[2] * 2.3); m.vt([cos(a) * d + p[0] * s * q, -.02 + p[1] * s * .52 * q, sin(a) * d + p[2] * s * q], p, p[0] * .3 + i * .3, p[2] * .3, .22 + .20 * smooth(-.4, .6, p[1]), 0, L.DIRT) }); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) } MS.tkDig = m.build() },
  /* what they stand on where the place has no table: a crate, or an oil drum beside the old car (one high, set to the height needed) */
  tkBox: R => { const m = new Mesh(); for (const x of [-1, 1]) for (const z of [-1, 1]) box(m, [x * .19, .5, z * .245], [.018, .5, .018], I3, W, {us: .8, ou: R()}); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = .17 + i * .32; box(m, [s * .208, y, 0], [.008, .13, .262], I3, W, {us: .8, ou: R()}); box(m, [0, y, s * .262], [.200, .13, .008], I3, W, {us: .8, ou: R()}) } box(m, [0, .985, 0], [.216, .015, .270], I3, W, {us: .7}); MS.tkBox = m.build() },
  tkDrum: () => { const d = new Mesh(); d.tube([[0, 0, 0], [0, .33, 0], [0, .345, 0], [0, .36, 0], [0, .65, 0], [0, .665, 0], [0, .68, 0], [0, .985, 0], [0, 1, 0]], [.27, .27, .282, .27, .27, .282, .27, .27, .276], 18, 12, {cap: 12}); MS.tkDrum = d.build() },
  };
})();

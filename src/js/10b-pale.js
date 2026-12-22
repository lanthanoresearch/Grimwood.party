/* ===== The Pale One's body (39b-monsters): white, skinny, nearly blind, all ears and teeth =====
   Sculpted on the Beast's skeleton (MJ, the same bones and lengths), so every animation, climb, leap, grab and
   ragdoll of the rig works unchanged; only the flesh differs. It is starved thin: a narrow ribcage with every
   rib showing, a knotted spine, bony shoulder blades, hips and knees, rope-thin limbs and long clawed fingers.
   Its head is a long smooth skull with no real eyes (two small filmed-over ones sunk deep), great ragged ear
   membranes swept back, and a lipless mouth that splits the face back to the jaw hinge, full of needle teeth.
   No fur: the hide is wet, bluish-white and veined (13-charshader, the pale flag in its palette). */
function paleBody() {
  const {p, c, m} = prims(), J = MJ;
  /* pelvis: narrow, the hip bones jutting */
  c([0, 1.04, 0], [0, 1.12, -.02], .125, .115, 0, 0, .05, {s: [1.22, 1, .82]});
  m([.13, 1.13, .03], [.165, 1.06, .01], .034, .028, 0, 0, .03);
  /* waist: sucked in under the ribs */
  c([0, 1.17, -.02], [0, 1.38, -.03], .092, .112, 1, 0, .06, {s: [1.08, 1, .78]});
  /* ribcage: a narrow barrel with the ribs standing out of it, front and back */
  c([0, 1.43, -.04], [0, 1.76, -.05], .175, .2, 2, 0, .07, {s: [1.04, 1, .82]});
  for (let i = 0; i < 7; i++) {
    const y = 1.73 - i * .052, w = .17 - abs(i - 2.5) * .006, fr = .135 - i * .006, r = .016 - i * .0006;
    m([.035, y + .02, fr], [w, y - .015, .02], r, r, 2, 0, .016);
    m([w, y - .015, .02], [w - .03, y + .01, -.14], r, r * .9, 2, 0, .016);
  }
  c([0, 1.74, .135], [0, 1.5, .115], .022, .016, 2, 0, .02);                    // the breastbone
  /* the spine: a row of knuckles from the tail up into the neck */
  for (let i = 0; i < 13; i++) {
    const y = 1.08 + i * .07, z = -.15 - .09 * sin(min(1, i / 7) * PI * .5) + (i > 8 ? (i - 8) * .045 : 0) - (i < 3 ? .02 : 0);
    c([0, y, z], [0, y + .012, z - .03], .03, .013, i < 3 ? 0 : i < 5 ? 1 : 2, 0, .022);
  }
  /* shoulder blades, collarbones, the stringy neck */
  m([.11, 1.8, -.15], [.22, 1.6, -.16], .055, .035, 2, 0, .04, {s: [1, 1, .55]});
  m([.05, 1.9, -.06], [.36, 1.83, -.05], .062, .07, 2, 0, .06);                // the shoulder girdle: cords from neck to shoulder
  m([.04, 1.83, .07], [.32, 1.81, .01], .022, .02, 2, 0, .03);                  // collarbones under the skin
  c([0, 1.8, -.05], [0, 1.96, .06], .07, .058, 2, 0, .05);
  m([.035, 1.84, .05], [.035, 1.98, .14], .017, .013, 3, 0, .02);
  /* arms: bone and cord */
  m(J.shL, [.47, 1.77, -.03], .08, .066, 5, 0, .05);
  m([.46, 1.76, -.03], J.elL, .058, .044, 5, 0, .04);
  m([.5, 1.64, .02], [.6, 1.4, -.03], .044, .034, 5, 0, .035);
  m([.5, 1.62, -.09], [.62, 1.36, -.12], .04, .03, 5, 0, .035);
  m(J.elL, J.elL, .058, .058, 6, 0, .03);
  m([.675, 1.25, -.13], [.69, 1.29, -.2], .028, .006, 6, 0, .02);            // a spur of bone at the elbow
  m(J.elL, J.wrL, .052, .036, 6, 0, .035);
  m([.71, 1.12, .02], [.81, .7, .045], .022, .016, 6, 0, .018);
  m(J.wrL, J.wrL, .042, .042, 7, 0, .02);
  /* hands: a thin palm and four long fingers with hooked claws, and a thumb */
  m(J.wrL, J.haL, .042, .05, 7, 0, .03);
  for (let i = 0; i < 4; i++) {
    const z = -.05 + i * .066, f = i == 0 ? .85 : 1, a = [.885, .41, z], b = [.93, .27, z + (i - 1.5) * .014 + .02],
      d = [.915, .14 + (i == 0 ? .03 : 0), z + (i - 1.5) * .022 + .05], e = [.88, .03 + (i == 0 ? .03 : 0), z + (i - 1.5) * .026 + .1];
    m(a, b, .024 * f, .02 * f, 7, 0, .01); m(b, b, .022 * f, .022 * f, 7, 0, .008); m(b, d, .019 * f, .016 * f, 7, 0, .008); m(d, e, .015 * f, .0014, 7, 11, .004);
  }
  m([.84, .5, .1], [.82, .36, .2], .024, .02, 7, 0, .015); m([.82, .36, .2], [.79, .24, .25], .017, .0014, 7, 11, .004);
  /* legs: knobbed knees, cord-thin shins, long feet with long toes */
  m(J.hiL, [.225, .82, .07], .095, .07, 11, 0, .06);
  m([.225, .82, .07], J.knL, .07, .052, 11, 0, .04);
  m(J.knL, J.knL, .062, .062, 12, 0, .025);
  m(J.knL, [.255, .43, -.02], .05, .045, 12, 0, .03);
  m([.255, .43, -.02], J.anL, .045, .03, 12, 0, .03);
  m([.25, .26, -.15], [.25, .21, -.135], .035, .03, 13, 0, .025);
  m(J.anL, [.26, .07, .07], .035, .04, 13, 0, .025);
  for (let i = 0; i < 4; i++) {
    const x = .2 + i * .04, q = (i - 1.5) * .026;
    m([x, .055, .08], [x + q, .035, .2], .022, .017, 13, 0, .012); m([x + q, .035, .2], [x + q * 1.3, .01, .29], .014, .0015, 13, 11, .004);
  }
  return p;
}
function paleHead() {
  const {p, c, m} = prims(), H = 4, W = 17;
  /* a stringy neck into the base of the skull */
  c([0, 1.99, -.05], [0, 2.17, 0], .062, .055, 3, 0, .04);
  m([.035, 2.0, .0], [.045, 2.16, .1], .016, .013, 3, 0, .02);
  /* the skull: a long, smooth dome swollen at the back, a faint ridge down the middle */
  c([0, 2.3, -.09], [0, 2.28, .07], .1, .085, H, 0, .05, {s: [.74, 1, 1]});
  c([0, 2.385, -.08], [0, 2.37, .06], .011, .009, H, 0, .035);
  /* a gaunt, almost human face with nothing where the eyes should be: a heavy brow over smooth hollows */
  c([0, 2.255, .1], [0, 2.235, .15], .066, .052, H, 0, .04, {s: [.9, 1, 1]});
  m([.048, 2.282, .156], [.006, 2.29, .172], .019, .018, H, 0, .03);
  /* the sockets: deep pits (their own shadow darkens them), with what is left of an eye far back in each, a small milky bead */
  m([.044, 2.248, .19], [.042, 2.25, .205], .026, .026, H, 0, .022, {sub: 1});
  m([.041, 2.25, .158], [.041, 2.25, .158], .0052, .0052, H, 8, .004);
  /* cheekbones over sunken cheeks */
  m([.062, 2.24, .135], [.072, 2.232, .07], .02, .017, H, 0, .02);
  m([.062, 2.2, .125], [.062, 2.195, .07], .022, .022, H, 0, .035, {sub: 1});
  /* no nose to speak of: a flat bridge and two slits */
  c([0, 2.25, .2], [0, 2.218, .21], .014, .016, H, 0, .02);
  m([.009, 2.212, .224], [.015, 2.224, .2], .0075, .0065, H, 0, .006, {sub: 1});
  /* the upper jaw: a wide, lipless grin that runs back nearly to the ears */
  c([0, 2.19, .175], [0, 2.185, .09], .034, .05, H, 0, .03, {s: [1.25, .55, 1]});
  m([.07, 2.18, .06], [.072, 2.17, .05], .018, .018, H, 0, .02);
  m([.01, 2.172, .183], [.058, 2.172, .07], .012, .012, H, 12, .01);            // gums, just inside the teeth
  /* the lower jaw on its own bone: narrow, long chin, the same grin below */
  m([.068, 2.172, .05], [.048, 2.105, .14], .015, .013, W, 0, .03);
  m([.048, 2.105, .14], [.016, 2.095, .195], .014, .012, W, 0, .03);
  c([0, 2.095, .195], [0, 2.088, .19], .015, .015, W, 0, .02);
  c([0, 2.112, .12], [0, 2.105, .17], .02, .013, W, 12, .01);
  /* needle teeth all along the grin, uneven, top and bottom */
  for (let i = 0; i < 11; i++) {
    const t = i / 10, x = .006 + .056 * t, z = .2 - .13 * t - .02 * t * t, l = (i % 3 == 0 ? .042 : i % 2 ? .026 : .034) * (1 - t * .45);
    m([x, 2.174, z], [x * 1.02, 2.174 - l * 1.25, z + .006], .0068, .0008, H, 11, .002);
    const z2 = .19 - .12 * t, l2 = (i % 3 == 1 ? .036 : .024) * (1 - t * .4);
    m([.006 + .05 * t, 2.102 + .012 * t, z2], [.006 + .05 * t, 2.102 + .012 * t + l2 * 1.25, z2 + .005], .0062, .0008, W, 11, .002);
  }
  /* ears: thin ragged membranes laid back along the skull, ridged like a bat's, catching every sound */
  for (const [y, z, l, r, u] of [[2.29, .04, .2, .042, .05], [2.25, .03, .16, .034, .0], [2.215, .02, .1, .024, -.03]]) {
    m([.07, y, z], [.115, y + u, z - l], r, r * .3, H, 0, .02, {s: [.28, 1, 1]});
    m([.074, y + .004, z - .02], [.112, y + u + .004, z - l * .9], .006, .003, H, 0, .01);   // a cartilage rib along it
  }
  /* placed on the head joint (a little smaller than the Beast's head) */
  const h = MJ.hea, f = 1.08, t = v => [v[0] * f + h[0], (v[1] - 2.2) * f + h[1], (v[2] - .09) * f + h[2]];
  for (const q of p) { q.a = t(q.a); q.b = t(q.b); q.ra *= f; q.rb *= f; q.k *= f }
  return p;
}
/* the meshes a monster is drawn with: the Beast's or the Pale One's (built in buildCharacters, 12-human) */
const monMeshes = e => isPale(e) && MS.pale ? MS.pale : MS.beast || {b: MS.mon, h: MS.monH, bd: MS.monD, hd: MS.monHD};
/* The Pale One's head (11-rig, pose2): it hunts by ear, so the head never rests. Standing or creeping it holds
   still for a moment, then jerks to a new angle and tilts, the way a blind thing turns an ear to the woods; when a
   sound starts near it (87c-echo's waves, which every player has), the head snaps toward it. Running it steadies.
   Returns [yaw, pitch, roll] to add to the head's turn; the state lives on the rig. */
function paleTwitch(e, R, dt) {
  if (e.state == 'dead' || e.state == 'down') return [0, 0, 0];
  /* seen from its own eyes (first person) the head keeps almost still: the view must not jerk about */
  const sp = R.sp || 0, calm = (1 - smooth(2.5, 6, sp)) * (e.fpv ? .12 : 1);
  R.ptT = (R.ptT ?? 0) - dt;
  /* a fresh sound close by: turn the near ear to it */
  let snd = null;
  if (typeof ECHO != 'undefined') for (const q of ECHO.r) if (q.k != 2 && T0 - q.t0 < .35 && T0 >= q.t0 && dist(q.p, e.pos) < q.R * 1.2 && q !== R.ptS) { snd = q; break }
  if (snd) {
    R.ptS = snd;
    const a = wrapA(atan2(snd.p[0] - e.pos[0], snd.p[2] - e.pos[2]) - (e.yaw || 0));
    R.ptY = clamp(a, -1.1, 1.1); R.ptR = (a > 0 ? -.45 : .45); R.ptP = -.08; R.ptT = .9 + random() * .8; R.ptK = 30;
  } else if (R.ptT <= 0) {
    /* nothing new: hold, then jerk to another listening angle (now and then a long, slow tilt instead) */
    const slow = random() < .25;
    R.ptT = slow ? 1.4 + random() * 1.6 : .3 + random() * 1.1;
    R.ptY = (random() - .5) * .9; R.ptR = (random() - .5) * (slow ? 1.1 : .7); R.ptP = (random() - .5) * .3; R.ptK = slow ? 4 : 22;
  }
  const k = R.ptK || 20;
  R.pty = damp(R.pty || 0, (R.ptY || 0) * calm, k, dt);
  R.ptp = damp(R.ptp || 0, (R.ptP || 0) * calm, k, dt);
  R.ptr = damp(R.ptr || 0, (R.ptR || 0) * calm, k * .8, dt);
  /* a tremor that never stops, finer while it listens */
  const c = R.clk, tr = .018 + .02 * calm;
  return [R.pty + sin(c * 23.1) * tr * .6, R.ptp + sin(c * 17.3 + 1) * tr * .5, R.ptr + sin(c * 13.7 + 2) * tr];
}

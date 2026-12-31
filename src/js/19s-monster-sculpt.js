/* ===== The Pale One: the sculpt =====
   The second monster (owner messages 88, 177): white, starved, long-limbed and bare. A narrow ribcage with every rib
   standing out under stretched hide, a sunken belly, hip bones, the spine's knobs and the shoulder blades; a long sinewy
   neck; a long bald skull with a narrow muzzle whose lips have shrunk back off the gums, so the whole row of long, uneven
   teeth shows; deep sockets with small white eyes far back in them; tall thin ears that stand up and listen. Thin arms with
   a point of bone at each elbow and tendons down the forearms, huge long-fingered hands with black claws; thighs hardly thicker
   than the bone, a raised hock, long clawed toes. A few long white hairs hang from its scalp and down its spine.
   Everything is distance-field parts on the 18-bone rig (bones: see 10-characters.js), laid out round the first monster's
   joints (MJ) and then drawn in to its own (PALEJ, paleFit) at 1/MK of its living size. Each part carries:
     fur  how much hair roots here: 0 none .. 1 (only the scalp, the nape and the spine have any)
     tg   a skin tag for the shader: 1 sinew/tendon, 2 bone close under tight skin, 6 claw (black horn)
   monMesh meshes the parts on a grid (surface nets) and takes normals, occlusion and weights from the
   same grid, so a sculpt of a few hundred parts still builds quickly. */

/* its joints: narrower in the shoulders and hips than the first one's, longer in the leg and in the arm. The head's place
   is the same (the face in 19m-monster-shader.js is measured from it) */
const PALEJ = {pel: [0, 1.17, 0], spi: [0, 1.33, -.02], che: [0, 1.61, -.04], nec: [0, 1.93, .03], hea: [0, 2.02, .16], shL: [.305, 1.81, -.03], elL: [.52, 1.17, -.1], wrL: [.62, .49, .02], haL: [.66, .32, .05], hiL: [.145, 1.14, 0], knL: [.2, .65, .14], anL: [.2, .24, -.1], baL: [.208, .05, .1]};
for (const k of Object.keys(PALEJ)) if (k.endsWith('L')) PALEJ[k.slice(0, -1) + 'R'] = [-PALEJ[k][0], PALEJ[k][1], PALEJ[k][2]];
/* the parts, laid out round MJ, moved to PALEJ and made thinner. A limb's part goes with the bone it is on (each end by how far
   along that bone it lies); the trunk is drawn out in height and in at the sides */
const PALE_THIN = [.8, .7, .84, .72, 1, .66, .74, .86, .66, .74, .86, .62, .74, .9, .62, .74, .9];
function paleFit(p) {
  const A = MJ, B = PALEJ, SP = ['pel', 'spi', 'che', 'nec'];
  const limb = (P, a, b) => { const u = sub(A[b], A[a]), t = clamp(dot(sub(P, A[a]), u) / dot(u, u)); return add(P, mix3(sub(B[a], A[a]), sub(B[b], A[b]), t)) };
  const LB_ = {5: ['shL', 'elL'], 6: ['elL', 'wrL'], 7: ['wrL', 'haL'], 11: ['hiL', 'knL'], 12: ['knL', 'anL'], 13: ['anL', 'baL']};
  const spine = P => { let i = 0; while (i < 2 && P[1] > A[SP[i + 1]][1]) i++; const y0 = A[SP[i]][1], y1 = A[SP[i + 1]][1], t = (P[1] - y0) / (y1 - y0), d = [B[SP[i]][1] - y0, B[SP[i + 1]][1] - y1]; return P[1] + lerp(d[0], d[1], clamp(t)) };
  for (const q of p) {
    const b = q.bone, r = b > 7 && b < 11 || b > 13 && b < 17, base = r ? b - 3 : b, mir = v => r ? [-v[0], v[1], v[2]] : v;
    const to = v => {
      if (LB_[base]) return mir(limb(mir(v), ...LB_[base]));
      if (b == 3) return v;   // the neck stays under the head
      const k = q.kx || (b == 0 ? .8 : b == 1 ? .78 : lerp(.84, .74, smooth(.2, .34, abs(v[0]))));
      return [v[0] * k, spine(v), v[2] > 0 || b != 2 ? v[2] * .88 : v[2]];
    };
    q.a = to(q.a); if (q.b) q.b = to(q.b);
    const k = q.mat == 11 ? 1 : q.fix || PALE_THIN[b] || 1; q.ra *= k; q.rb *= k; q.fur = q.hair || 0;
  }
  return p;
}

/* local helpers: a part, mirrored or not (prims() from 10-characters.js maps left bones to right) */
function monParts() {
  const {p, c, m} = prims();
  const P = (a, b, ra, rb, bone, mat, k, o) => c(a, b, ra, rb, bone, mat, k, o || {});
  const M = (a, b, ra, rb, bone, mat, k, o) => m(a, b, ra, rb, bone, mat, k, o || {});
  return {p, P, M};
}

function monsterBody() {
  const {p, P, M} = monParts(), J = MJ;

  /* ---- pelvis, belly, ribcage ---- */
  P([0, 1.02, -.01], [0, 1.12, -.03], .14, .15, 0, 0, .08, {s: [.92, 1, .8], fur: .8});
  M([.15, 1.19, .06], [.2, 1.09, .07], .016, .014, 0, 0, .06, {fix: 1, tg: 2});              // hip bones under the skin
  P([0, 1.14, -.02], [0, 1.42, -.045], .15, .16, 1, 0, .09, {s: [1.12, 1, .72]});             // a sunken belly, drawn in under the ribs
  P([0, 1.47, -.045], [0, 1.72, -.06], .205, .235, 2, 0, .1, {s: [1.16, 1, .84], fur: .8});         // the ribcage
  /* ribs: arcs round the cage from the spine to the breastbone, the lower ones floating short of it */
  for (let i = 0; i < 7; i++) {
    const y0 = 1.765 - i * .05, front = .5 + (i > 3 ? (i - 3) * .28 : 0), rx = .268 + .022 * sin(i / 6 * PI), rz = .2 + .006 * sin(i / 6 * PI);
    const at = th => [rx * sin(th) + .004, y0 + .085 * (th / 2.7) ** 1.3, -.05 + rz * cos(th)];
    const n = 5;
    for (let k = 0; k < n; k++) {
      const t0 = front + (2.7 - front) * k / n, t1 = front + (2.7 - front) * (k + 1) / n;
      M(at(t0), at(t1), k ? .0125 : .008, .0125, 2, 0, .012, {fix: 1, tg: 2, kx: .91});
    }
  }
  P([0, 1.5, .155], [0, 1.77, .15], .016, .02, 2, 0, .03, {fur: .75});                    // the breastbone
  M([.07, 1.79, .12], [.26, 1.8, .045], .032, .026, 2, 0, .05, {fur: .85});                            // stringy chest muscle, high and flat
  M([.025, 1.835, .11], [.33, 1.85, .0], .019, .017, 2, 0, .03, {fur: .7});             // collarbones
  /* the hunched back: a hump of muscle behind the neck, shoulder blades and lats */
  P([0, 1.79, -.13], [0, 1.96, -.06], .14, .1, 2, 0, .08, {hair: .8});
  M([.04, 1.985, -.05], [.34, 1.84, -.05], .062, .04, 2, 0, .06, {});                         // the trapezius, sloping down off the neck
  M([.13, 1.82, -.2], [.21, 1.58, -.235], .045, .034, 2, 0, .035, {fix: 1, tg: 2}); M([.13, 1.83, -.2], [.3, 1.84, -.13], .022, .02, 2, 0, .03, {fix: 1, tg: 2});   // the shoulder blades stand off its back
  M([.2, 1.72, -.1], [.17, 1.42, -.085], .085, .05, 2, 0, .07, {fur: .85});
  /* the spine's knobs, along the back's own surface */
  const back = (y, x = 0) => { let z = -.6; for (let it = 0; it < 40; it++) { const d = sdAll(p, x, y, z); if (d < .001) break; z += d * .9 } return z };
  for (let i = 0; i < 15; i++) {
    const y = 1.1 + i * .058, z = back(y), b = y < 1.2 ? 0 : y < 1.45 ? 1 : y < 1.9 ? 2 : 3, r = .02 + .007 * smooth(1.3, 1.7, y);
    P([0, y, z + .01], [0, y + .015, z - .02], r, r * .55, b, 0, .015, {fix: 1.1, hair: y > 1.3 ? .72 : 0, tg: 2});
  }
  /* old wounds: three parallel gashes raked across the left shoulder and back, one across the right ribs */
  for (let i = 0; i < 3; i++) {
    const a = [.11 + i * .04, 1.93 - i * .025, -.1 - i * .03], b = [.31 + i * .035, 1.74 - i * .035, -.15 - i * .02];
    a[2] = back(a[1], a[0]) + .012; b[2] = back(b[1], b[0]) + .012;
    P(a, b, .009, .007, 2, 0, .01, {sub: 1});
  }
  P([-.2, 1.64, .14], [-.27, 1.5, .06], .009, .007, 2, 0, .01, {sub: 1});

  /* ---- neck ---- */
  P([0, 1.86, -.04], [0, 2.0, .1], .078, .062, 3, 0, .05, {hair: .7});
  M([.034, 1.835, .1], [.05, 1.99, .135], .02, .016, 3, 0, .03, {fur: .75, tg: 1});                 // cords down the throat
  P([0, 1.9, .118], [0, 1.94, .136], .022, .022, 3, 0, .03, {fur: .4, tg: 2});

  /* ---- arms ---- */
  M([.37, 1.82, .01], [.44, 1.74, .0], .05, .052, 5, 0, .05, {fur: .9});                          // a round, low shoulder rolled forward
  M([.44, 1.8, -.03], [.665, 1.27, -.09], .066, .05, 5, 0, .05, {fur: .9});
  M([.48, 1.68, .02], [.62, 1.38, -.025], .048, .034, 5, 0, .04, {fur: .7});
  M([.47, 1.72, -.095], [.63, 1.36, -.14], .054, .034, 5, 0, .04, {fur: .95});
  M([.665, 1.26, -.13], [.68, 1.2, -.158], .048, .034, 6, 0, .03, {fur: .5, tg: 2});              // the elbow
  M([.68, 1.225, -.15], [.69, 1.31, -.235], .024, .006, 6, 0, .014, {fur: 0, tg: 2});              // the bone pushes out behind it
  M([.68, 1.22, -.08], [.81, .665, .01], .056, .036, 6, 0, .045, {fur: .65});
  M([.69, 1.17, -.035], [.765, .92, -.005], .05, .03, 6, 0, .04, {fur: .45});
  M([.7, 1.17, -.125], [.775, .92, -.068], .044, .026, 6, 0, .04, {fur: .9});
  for (let i = 0; i < 3; i++) M([.745 + .008 * i, .96, -.045 + .034 * i], [.815 + .004 * i, .67, -.006 + .015 * i], .012, .01, 6, 0, .012, {fur: .3, tg: 1});
  M([.81, .665, .012], [.835, .585, .025], .043, .045, 7, 0, .03, {fur: .25, tg: 2});              // wrist
  M([.835, .585, .03], [.872, .43, .055], .047, .05, 7, 0, .03, {s: [.72, 1, 1.28], fur: 0});       // a long flat palm
  /* four long fingers: knuckles, three joints, a black hooked claw */
  for (let i = 0; i < 4; i++) {
    const z = -.04 + i * .062, sp = (i - 1.5) * .014, f = i == 0 ? .86 : i == 3 ? .9 : 1, L = i == 1 || i == 2 ? 1 : .9;
    const a = [.884, .418, z], b = [.912, .418 - .12 * L, z + sp + .012], d = [.902, b[1] - .1 * L, z + sp * 1.6 + .03], e = [.876, d[1] - .085 * L, z + sp * 2 + .05];
    M([.846, .555, .03 + (i - 1.5) * .024], a, .026, .026 * f, 7, 0, .02, {fur: 0});                 // the bone in the palm that carries it
    M(a, a, .03 * f, .03 * f, 7, 0, .012, {fur: 0, tg: 2});
    M(a, b, .024 * f, .02 * f, 7, 0, .012, {fur: 0});
    M(b, b, .024 * f, .024 * f, 7, 0, .01, {fur: 0, tg: 2});
    M(b, d, .02 * f, .017 * f, 7, 0, .01, {fur: 0});
    M(d, d, .019 * f, .019 * f, 7, 0, .008, {fur: 0, tg: 2});
    M(d, e, .017 * f, .015 * f, 7, 0, .008, {fur: 0});
    const c1 = [e[0] - .008, e[1] - .045, e[2] + .006], c2 = [e[0] - .03, e[1] - .085, e[2] + .01];
    M(e, c1, .014 * f, .009 * f, 7, 11, .006, {tg: 6}); M(c1, c2, .009 * f, .0015, 7, 11, .004, {tg: 6});
  }
  /* the thumb, set low and long */
  { const a = [.842, .52, .095], b = [.83, .41, .17], d = [.812, .31, .21], e = [.79, .24, .225];
    M(a, b, .026, .021, 7, 0, .015, {fur: 0}); M(b, b, .023, .023, 7, 0, .01, {fur: 0, tg: 2}); M(b, d, .02, .017, 7, 0, .01, {fur: 0});
    M(d, e, .015, .008, 7, 11, .006, {tg: 6}); M(e, [.775, .2, .23], .008, .0015, 7, 11, .004, {tg: 6}) }

  /* ---- legs: furred thighs over thin bony shins and a raised hock ---- */
  M([.12, 1.05, -.04], [.16, .96, -.05], .07, .065, 11, 0, .06, {fur: .8});   // a lean haunch, no round seat
  M([.16, 1.03, 0], [.245, .66, .11], .082, .07, 11, 0, .06, {fur: .9});
  M([.21, .98, .1], [.245, .72, .168], .08, .062, 11, 0, .06, {fur: .9});
  M([.2, .95, -.07], [.24, .7, .02], .07, .055, 11, 0, .05, {fur: .9});
  M([.25, .63, .178], [.25, .605, .18], .043, .043, 12, 0, .03, {fur: .45, tg: 2});               // kneecap
  M([.25, .585, .16], [.25, .27, -.055], .032, .028, 12, 0, .03, {fur: .45, tg: 2});               // the shin's edge
  M([.247, .655, .105], [.25, .55, .07], .062, .062, 12, 0, .05, {fur: .7});                       // the hollow of the knee: thigh and calf stay one leg when it bends
  M([.245, .69, .06], [.25, .5, .02], .04, .036, 12, 0, .05, {fur: .7});
  M([.25, .57, .06], [.25, .4, -.03], .064, .034, 12, 0, .05, {fur: .9});                          // calf, high and tight
  M([.25, .4, -.055], [.25, .265, -.145], .019, .017, 12, 0, .02, {fur: .3, tg: 1});              // the tendon to the hock
  M([.25, .27, -.115], [.25, .225, -.17], .034, .02, 13, 0, .03, {fur: .1, tg: 2});                // hock: a long heel bone
  M([.25, .25, -.17], [.25, .34, -.215], .018, .006, 13, 0, .012, {fur: 0, tg: 2});           // and a point of bone off the hock
  M([.25, .39, -.035], [.25, .27, -.095], .03, .036, 12, 0, .03, {fur: .3});                       // skin between shin and tendon (no gap to see through)
  M(J.anL, [.255, .18, -.06], .048, .046, 13, 0, .03, {fur: .1});
  M([.255, .18, -.06], [.26, .06, .075], .046, .042, 13, 0, .04, {s: [1.22, 1, 1], fur: .04});     // a long sloping foot: it walks on its toes
  for (let i = 0; i < 4; i++) {
    const x = .2 + i * .04, q = (i - 1.5) * .024, L = i == 0 ? .8 : 1, a = [x, .058, .08], b = [x + q, .042, .08 + .085 * L], d = [x + q * 1.4, .03, .08 + .155 * L];
    M(a, b, .025, .02, 13, 0, .014, {fur: 0}); M(b, b, .021, .021, 13, 0, .01, {fur: 0, tg: 2}); M(b, d, .019, .015, 13, 0, .01, {fur: 0});
    const c1 = [d[0] + q * .2, .012, d[2] + .04], c2 = [d[0] + q * .3, -.004, d[2] + .065];
    M(d, c1, .013, .008, 13, 11, .006, {tg: 6}); M(c1, c2, .008, .0015, 13, 11, .004, {tg: 6});
  }
  /* a gash across the right thigh */
  P([-.13, .93, .17], [-.26, .79, .16], .014, .011, 14, 0, .014, {sub: 1});

  return paleFit(p);
}

/* the head, sculpted around the head joint (H: offsets from MJ.hea); the lower jaw is bone 17 */
function monsterHead() {
  const {p, P, M} = monParts(), h0 = MJ.hea, H = (x, y, z) => [x + h0[0], y + h0[1], z + h0[2]], hb = 4, jw = 17, rnd = rng32(77);
  /* the neck stub the head grows from, under the body's own neck */
  P(H(0, -.14, -.17), H(0, -.02, -.04), .07, .062, 3, 0, .05, {hair: .7});
  /* a long low skull, the back of it heavy */
  P(H(0, .112, -.1), H(0, .096, .04), .086, .068, hb, 0, .06, {s: [.86, 1, 1], hair: .62});   // (drawn out behind: too long for a person's, bald but for a few hairs)
  P(H(0, .075, -.14), H(0, .035, -.115), .056, .046, hb, 0, .05, {hair: .9});
  P(H(0, .19, -.09), H(0, .164, .055), .01, .007, hb, 0, .03, {tg: 2});                    // a ridge down the crown
  /* heavy brows hanging over deep sockets, the eyes far back in them */
  M(H(.016, .082, .112), H(.066, .076, .086), .0165, .014, hb, 0, .045, {tg: 2});
  P(H(0, .072, .116), H(0, .06, .148), .018, .016, hb, 0, .02, {fur: .05});
  M(H(.05, .046, .138), H(.05, .05, .098), .0285, .024, hb, 0, .012, {sub: 1});
  M(H(.05, .049, .087), H(.05, .049, .087), .0165, .0165, hb, MON_EYE, .001);
  /* hard cheekbones running back to the ears, hollow cheeks under them */
  M(H(.054, .022, .1), H(.078, .032, .02), .0115, .0085, hb, 0, .05, {s: [1, .8, 1], tg: 2});   // (a fat bare bar back to the ear read as a sausage)
  M(H(.066, -.006, .09), H(.074, -.002, .025), .021, .018, hb, 0, .02, {sub: 1});
  M(H(.09, .068, .045), H(.09, .068, .045), .012, .012, hb, 0, .03, {sub: 1});                       // sunken temples
  /* a narrow muzzle: hide drawn tight over bone. The nose has rotted away: where it was, a raw dark hole into
     the skull, as on a bare skull */
  P(H(0, .028, .1), H(0, .01, .262), .047, .016, hb, 0, .04, {s: [.86, .82, 1], fur: .02});
  P(H(0, .064, .128), H(0, .05, .17), .014, .012, hb, 0, .016, {fur: 0, tg: 2});
  M(H(.016, .046, .175), H(.012, .022, .25), .008, .006, hb, 0, .012, {fur: 0, tg: 2});      // the bone either side of the hole
  M(H(.009, .046, .196), H(.007, .03, .232), .0055, .0068, hb, 0, .006, {sub: 1});            // two ragged slits
  /* the lips have shrunk back off the gums: a ridge of dark wet gum along the whole muzzle */
  M(H(.033, -.004, .1), H(.016, -.002, .262), .011, .0085, hb, MON_GUM, .01);
  P(H(0, -.003, .085), H(0, -.006, .24), .029, .017, hb, MON_GUM, .01);                                  // the palate
  /* upper teeth: long, uneven, crowded at the front; fangs at the corners of the snout */
  const teeth = (side, upper) => {
    const n = upper ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y0 = upper ? -.01 : -.036;
      const base = upper ? mix3(H(.013, y0, .262), H(.039, y0, .1), t) : mix3(H(.011, y0, .232), H(.031, y0, .115), t);
      if (!upper && i == 5 && side > 0 || upper && i == 6 && side < 0) continue;   // gaps where teeth have gone
      const fang = i == 1, Lr = fang ? (upper ? .07 : .052) : (upper ? .022 : .017) + (upper ? .03 : .024) * rnd() * (1 - .45 * t);
      const dir = norm([.4 * (rnd() - .4), upper ? -1 : 1, (.3 + .25 * (1 - t)) * (upper ? 1 : -.2) + (rnd() - .5) * .55]);
      const tip = madd(base, dir, Lr), r = fang ? .0075 : .0042 + .002 * rnd();
      P([base[0] * side, base[1] + (upper ? .006 : -.006), base[2]], [tip[0] * side, tip[1], tip[2]], r, .0008, upper ? hb : jw, 11, .001);
      if (upper && i == 0) {   // a second, crooked row crowding in behind the front teeth
        const b2 = madd(base, [-.006, 0, -.012], 1), t2 = madd(b2, norm([-.2, -1, .1]), Lr * .6);
        P([b2[0] * side, b2[1] + .006, b2[2]], [t2[0] * side, t2[1], t2[2]], r * .8, .0008, hb, 11, .001);
      }
    }
  };
  teeth(1, 1); teeth(-1, 1); teeth(1, 0); teeth(-1, 0);
  /* the lower jaw: a narrow bony mandible, gums, a tongue lying in it */
  M(H(.054, -.022, -.004), H(.031, -.052, .15), .02, .016, jw, 0, .025, {fur: .6});
  M(H(.031, -.052, .15), H(.009, -.057, .238), .016, .014, jw, 0, .02, {fur: .02});
  P(H(0, -.059, .232), H(0, -.057, .244), .015, .014, jw, 0, .02, {fur: 0, tg: 2});
  M(H(.03, -.034, .12), H(.012, -.039, .232), .0115, .0095, jw, MON_GUM, .01);
  P(H(0, -.046, .05), H(0, -.042, .19), .021, .013, jw, MON_GUM, .02);
  /* skin under the jaw down into the throat (the neck's bone, so it stretches as the jaw drops) */
  P(H(0, -.05, -.03), H(0, -.062, .09), .036, .022, 3, 0, .03, {});
  /* jaw muscles, and strings of flesh across the back of the gape that stretch as it opens */
  M(H(.066, .012, .02), H(.062, -.012, .035), .017, .015, hb, 0, .02, {tg: 1});
  M(H(.062, -.012, .035), H(.057, -.035, .04), .015, .014, jw, 0, .02, {tg: 1});
  for (let i = 0; i < 3; i++) {
    const z = .085 + i * .022, x = .046 - i * .004;
    M(H(x, -.001, z), H(x + .001, -.019, z + .002), .0042, .0038, hb, MON_GUM, .003);
    M(H(x + .001, -.019, z + .002), H(x, -.036, z + .004), .0038, .0042, jw, MON_GUM, .003);
  }
  /* wide thin ears that stand out from the skull and turn to every sound: a sail of skin on a stiff front edge, hollow
     toward you; the edges are nicked, and there is a bite out of the right one. (sail: s squeezes a part about its first
     end, its other end too, so that end is laid out further) */
  const sail = (a, b, ra, rb, k, o) => { const s = [1, 1, .3]; M(H(...a), H(b[0], b[1], a[2] + (b[2] - a[2]) / s[2]), ra, rb, hb, 0, k, {s, ...o}) };
  M(H(.066, .085, -.03), H(.092, .12, -.045), .022, .022, hb, 0, .022, {});
  sail([.088, .118, -.045], [.128, .185, -.066], .036, .043, .016);
  sail([.128, .185, -.066], [.192, .29, -.092], .042, .005, .012);
  M(H(.072, .115, -.03), H(.112, .215, -.056), .0085, .007, hb, 0, .012, {tg: 2}); M(H(.112, .215, -.056), H(.194, .297, -.09), .007, .0045, hb, 0, .01, {tg: 2});
  M(H(.104, .14, -.022), H(.138, .21, -.05), .02, .017, hb, 0, .012, {sub: 1});
  M(H(.178, .2, -.07), H(.178, .2, -.07), .009, .009, hb, 0, .004, {sub: 1}); M(H(.152, .15, -.06), H(.152, .15, -.06), .007, .007, hb, 0, .004, {sub: 1});
  P(H(-.186, .243, -.08), H(-.186, .243, -.08), .014, .014, hb, 0, .004, {sub: 1});
  /* an old scar down the left side of the muzzle into the gum */
  P(H(.04, .07, .17), H(.035, .005, .215), .006, .005, hb, 0, .006, {sub: 1});
  for (const q of p) q.fur = q.hair || 0;
  /* the face pulled in shorter than it was laid out (MON_ZC), then the whole head a size up round its joint
     (the shader's face positions use the same MON_HS) */
  const sc = v => { let z = v[2] - h0[2]; if (z > .1) z = .1 + (z - .1) * MON_ZC; return [h0[0] + (v[0] - h0[0]) * MON_HS, h0[1] + (v[1] - h0[1]) * MON_HS, h0[2] + z * MON_HS] };
  for (const q of p) { q.a = sc(q.a); q.b = sc(q.b); q.ra *= MON_HS; q.rb *= MON_HS; q.k *= MON_HS }
  return p;
}

/* the monster's vertices: position, normal + occlusion, material + coat + tag, weights, bones (the people's mesh has more: HUMV) */
const KITV = 28;
function monVAO(vtx, idx) {
  const va = gl.createVertexArray(); gl.bindVertexArray(va);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, vtx, gl.STATIC_DRAW);
  const at = (l, n, t, nm, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, nm, KITV, o) };
  at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 16); at(7, 4, gl.UNSIGNED_BYTE, true, 20);
  gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, KITV, 24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null); return va;
}

/* every mesh of the monster: the coarse sculpt (fur shells, shadows, distance), a finer one for close up, and
   its teeth, claws and spurs on a grid of their own, fine enough that each tooth is sharp and stands apart */
/* the sculpt takes a phone seconds, and it is made while the game runs: a slice at a time, a frame drawn in between */
let sculptT = 0;
/* the night needs it and it is not there yet (a slow phone at the end of the sunset, somebody who comes in late): longer slices, never an unseen monster for long */
const sculptMs = () => MS.pale || MS.skin || MS.shr || !G ? 12 : G.phase == 'play' ? 250 : G.phase == 'cut' && G.ct > CUTL - 5 ? 60 : 12;
const sculptDue = () => performance.now() - sculptT > sculptMs() && !document.hidden;
const sculptRest = () => new Promise(r => setTimeout(() => { sculptT = performance.now(); r() }, 0));
/* first: called when there is enough to draw (the coarse sculpt and claws); the fine ones for close up come after */
async function monsterBuild(first) {
  sculptT = performance.now(); MS.monD = MS.monHD = MS.monK = MS.monKH = null;
  const body = monsterBody(), head = monsterHead(), K = q => q.mat == 11 || q.mat == MON_EYE;/* the eyes too: carved out of the head's own coarse grid they were jagged lumps with a broken pupil */
  const bodyS = body.filter(q => !K(q)), headS = head.filter(q => !K(q));
  const LB = monLumpBody, LH = monLumpHead;
  MS.mon = await monMesh(bodyS, Q.res * 1.5, .1, false, LB); MS.monH = await monMesh(headS, Q === QUAL.high ? .0085 : .0105, .1, false, LH);
  /* keratin: one small grid per bone (the mouth, each hand, each foot, the spurs), merged into one mesh */
  const groups = new Map();
  for (const q of [...body, ...head].filter(K)) { const g = q.mat == MON_EYE ? 'eye' : q.bone == 17 ? 4 : q.bone; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(q) }
  const res = Q === QUAL.low ? .006 : Q === QUAL.med ? .0042 : .0035;
  const merge = async (prs, r = res, eye) => {
    const parts = []; for (const pr of prs) parts.push(await monMesh(pr, r, .015, true)); if (eye) parts.push(await monMesh(eye, min(r, .0055), .015, true));
    let nv = 0, ni = 0; for (const m of parts) { nv += m.nv; ni += m.idx.length }
    const bytes = new Uint8Array(nv * KITV), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, i = 0; for (const m of parts) { bytes.set(m.bytes, v * KITV); for (const k of m.idx) idx[i++] = k + v; v += m.nv }
    return {va: monVAO(bytes, idx), n: ni, t: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT};
  };
  const eyes = r => merge([groups.get(4)], r, groups.get('eye'));
  const rest = [...groups.keys()].filter(g => g != 4 && g != 'eye').map(g => groups.get(g));
  /* far off and into shadows: the same keratin a few times coarser (a fang or claw is a few pixels there) */
  MS.monKc = await merge(rest, res * 2.6); MS.monKHc = await eyes(res * 2.6);
  if (first) first();
  MS.monKH = await eyes(res);   // teeth: hidden with the head in its own first-person view
  MS.monK = await merge(rest);
  if (Q !== QUAL.low) {
    const D = await monMesh(bodyS, Q.res * (Q === QUAL.high ? .95 : 1.1), .1, false, LB), H = await monMesh(headS, Q === QUAL.high ? .0062 : .0075, .1, false, LH);
    if (first) for (const m of [D, H]) m.G = m.grad = null;   // (the grids are only for the hair to grow against)
    MS.monD = D; MS.monHD = H;
  }
}

/* a smooth 3-D value noise (0..1) for the sculpt's lumps */
function monN3(x, y, z) {
  const ix = floor(x), iy = floor(y), iz = floor(z), u = x - ix, v = y - iy, w = z - iz, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), sw = w * w * (3 - 2 * w);
  const h = (i, j, k) => { let n = Math.imul(ix + i, 73856093) ^ Math.imul(iy + j, 19349663) ^ Math.imul(iz + k, 83492791); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296 };
  const l = (j, k) => lerp(h(0, j, k), h(1, j, k), su);
  return lerp(lerp(l(0, 0), l(1, 0), sv), lerp(l(0, 1), l(1, 1), sv), sw);
}
/* lumps and knots on the sculpt's surface (gristle, bone and old scar under the hide), so no part reads as a clean
   capsule of clay: added to the field near the surface. The head's are finer, and leave the eyes and their lids alone */
const monLumpBody = (x, y, z) => (monN3(x * 9, y * 9, z * 9) - .5) * .014 + (monN3(x * 26 + 5, y * 26, z * 26) - .5) * .006;
const monLumpHead = (x, y, z) => {
  const hx = abs(x) / MON_HS, hy = (y - 2.02) / MON_HS, hz = (z - .16) / MON_HS, m = smooth(.024, .042, hypot(hx - .05, hy - .05, hz - .09));
  const mouth = smooth(.03, .0, abs(hy + .025)) * smooth(.06, .1, hz);   // (the gums stay smooth along the teeth)
  return m * (1 - .7 * mouth) * ((monN3(x * 38, y * 38, z * 38) - .5) * .007 + (monN3(x * 90 + 3, y * 90, z * 90) - .5) * .003);
};

/* parts -> a skinned mesh (the KITV layout of sdfMesh), with fur (cM.y) and a skin tag (cM.z) per vertex.
   Normals and occlusion come from the grid itself (not from the parts again, which made big sculpts slow). */
async function monMesh(pr, res, pad = .1, noVAO = false, lump = null) {
  /* the field on a grid: every part only over its own box */
  let lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const q of pr) {
    const s = q.s || [1, 1, 1], b = q.b || q.a; q.lo = []; q.hi = [];
    for (let k = 0; k < 3; k++) {
      const e = max(q.ra, q.rb) * s[k], B = q.a[k] + (b[k] - q.a[k]) * s[k];
      q.lo[k] = min(q.a[k], B) - e - q.k * .5 - .01; q.hi[k] = max(q.a[k], B) + e + q.k * .5 + .01;
      if (!q.sub) { lo[k] = min(lo[k], q.lo[k]); hi[k] = max(hi[k], q.hi[k]) }
    }
  }
  lo = lo.map(v => v - pad); hi = hi.map(v => v + pad);
  const N = hi.map((v, k) => ceil((v - lo[k]) / res) + 1), [nx, ny, nz] = N, sy = nx, sz = nx * ny;
  const g = new Float32Array(nx * ny * nz).fill(.2);
  for (const q of pr) {
    const a = [0, 1, 2].map(k => max(0, floor((q.lo[k] - lo[k]) / res) - 2)), b = [0, 1, 2].map(k => min(N[k] - 1, ceil((q.hi[k] - lo[k]) / res) + 2));
    for (let z = a[2]; z <= b[2]; z++) { if (sculptDue()) await sculptRest(); for (let y = a[1]; y <= b[1]; y++) {
      let i = (z * ny + y) * nx + a[0];
      for (let x = a[0]; x <= b[0]; x++, i++) {
        const e = sdPrim(q, lo[0] + x * res, lo[1] + y * res, lo[2] + z * res);
        g[i] = q.sub ? -smin(-g[i], e, q.k) : smin(g[i], e, q.k);
      }
    } }
  }
  if (lump) for (let z = 0, i = 0; z < nz; z++) { if (sculptDue()) await sculptRest(); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) if (abs(g[i]) < .016) g[i] += lump(lo[0] + x * res, lo[1] + y * res, lo[2] + z * res) }
  /* trilinear field and gradient anywhere inside the grid */
  const G = (x, y, z) => {
    const fx = clamp((x - lo[0]) / res, 0, nx - 1.001), fy = clamp((y - lo[1]) / res, 0, ny - 1.001), fz = clamp((z - lo[2]) / res, 0, nz - 1.001);
    const ix = floor(fx), iy = floor(fy), iz = floor(fz), u = fx - ix, v = fy - iy, w = fz - iz, i = (iz * ny + iy) * nx + ix;
    const c00 = lerp(g[i], g[i + 1], u), c10 = lerp(g[i + sy], g[i + sy + 1], u), c01 = lerp(g[i + sz], g[i + sz + 1], u), c11 = lerp(g[i + sy + sz], g[i + sy + sz + 1], u);
    return lerp(lerp(c00, c10, v), lerp(c01, c11, v), w);
  };
  const grad = (x, y, z) => { const e = res * .75; return norm([G(x + e, y, z) - G(x - e, y, z), G(x, y + e, z) - G(x, y - e, z), G(x, y, z + e) - G(x, y, z - e)]) };
  /* surface nets */
  const id = new Int32Array(nx * ny * nz).fill(-1), vs = [], ix = [];
  for (let z = 0; z < nz - 1; z++) { if (sculptDue()) await sculptRest(); for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x; let m = 0;
    for (let c = 0; c < 8; c++) if (g[i + (c & 1) + (c >> 1 & 1) * sy + (c >> 2) * sz] < 0) m |= 1 << c;
    if (!m || m == 255) continue;
    let n = 0, X = 0, Y = 0, Z = 0;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b)) {
      const d = c | b; if ((m >> c & 1) == (m >> d & 1)) continue;
      const u = g[i + (c & 1) + (c >> 1 & 1) * sy + (c >> 2) * sz], w = g[i + (d & 1) + (d >> 1 & 1) * sy + (d >> 2) * sz], t = u / (u - w);
      X += (c & 1) + (b == 1 ? t : 0); Y += (c >> 1 & 1) + (b == 2 ? t : 0); Z += (c >> 2) + (b == 4 ? t : 0); n++;
    }
    id[i] = vs.length; vs.push([lo[0] + (x + X / n) * res, lo[1] + (y + Y / n) * res, lo[2] + (z + Z / n) * res]);
  } }
  const q4 = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d) };
  for (let z = 1; z < nz - 1; z++) { if (sculptDue()) await sculptRest(); for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x, s = g[i] < 0;
    if (s != g[i + 1] < 0) q4(id[i], id[i - sy], id[i - sy - sz], id[i - sz], !s);
    if (s != g[i + sy] < 0) q4(id[i], id[i - sz], id[i - sz - 1], id[i - 1], !s);
    if (s != g[i + sz] < 0) q4(id[i], id[i - 1], id[i - 1 - sy], id[i - sy], !s);
  } }
  /* vertices: weights from the nearest part of each bone, material from the nearest part, fur blended over
     the nearby parts, tags from the nearest tagged part (or a carving part the point lies on) */
  const n = vs.length, B = new ArrayBuffer(n * KITV), f = new Float32Array(B), i8 = new Int8Array(B), u8 = new Uint8Array(B), FW = KITV / 4;
  const add_ = pr.filter(q => !q.sub), subs = pr.filter(q => q.sub), w = new Float32Array(BN), fur = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!(i & 63) && sculptDue()) await sculptRest();
    const P = vs[i], [x, y, z] = P; let best = 9, mat = 0, bq = null; w.fill(9);
    const ds = [];
    for (const q of add_) {
      if (x < q.lo[0] - .05 || x > q.hi[0] + .05 || y < q.lo[1] - .05 || y > q.hi[1] + .05 || z < q.lo[2] - .05 || z > q.hi[2] + .05) continue;
      const d = sdPrim(q, x, y, z); ds.push(d, q);
      if (d < best) { best = d; mat = q.mat; bq = q } if (d < w[q.bone]) w[q.bone] = d;
    }
    let tg = bq && bq.tg || 0;
    for (const q of subs) {
      if (x < q.lo[0] || x > q.hi[0] || y < q.lo[1] || y > q.hi[1] || z < q.lo[2] || z > q.hi[2]) continue;
      if (sdPrim(q, x, y, z) < .006) { if (q.mat == MON_GUM) mat = MON_GUM; if (q.tg) tg = q.tg }
    }
    /* fur: a soft blend over the parts near the surface here */
    let fw = 0, fs = 0;
    for (let k = 0; k < ds.length; k += 2) { const q = ds[k + 1]; if (q.mat != 0) continue; const e = exp(-(ds[k] - best) / .02); fw += e; fs += e * (q.fur ?? 1) }
    fur[i] = mat == 0 && fw > 0 ? fs / fw : 0;
    const N = grad(x, y, z);
    /* occlusion: how open the space is a little way out from the surface */
    const o1 = G(x + N[0] * .03, y + N[1] * .03, z + N[2] * .03) / .03, o2 = G(x + N[0] * .07, y + N[1] * .07, z + N[2] * .07) / .07;
    const ao = clamp(.3 + .7 * min(1, (o1 * .5 + o2 * .5)));
    f[i * FW] = x; f[i * FW + 1] = y; f[i * FW + 2] = z; const o = i * KITV;
    for (let k = 0; k < 3; k++) i8[o + 12 + k] = N[k] * 127; i8[o + 15] = ao * 127;
    u8[o + 16] = mat; u8[o + 17] = round(clamp(fur[i]) * 255); u8[o + 18] = tg; u8[o + 19] = 255;
    const s = []; for (let k = 0; k < BN; k++) if (w[k] < 9) s.push([exp(-(w[k] - best) / .016), k]); s.sort((a, b) => b[0] - a[0]);
    let t = 0; for (let k = 0; k < 4; k++) t += s[k] ? s[k][0] : 0;
    let sum = 0; for (let k = 0; k < 4; k++) { const q = s[k] ? round(s[k][0] / t * 255) : 0; u8[o + 20 + k] = q; sum += q; u8[o + 24 + k] = s[k] ? s[k][1] : 0 } u8[o + 20] += 255 - sum;
  }
  const big = n > 65535, idx = big ? new Uint32Array(ix) : new Uint16Array(ix);
  return {va: noVAO ? null : monVAO(u8, idx), n: ix.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bytes: u8, idx, nv: n, fur, G, grad};
}

/* ===== Goggles as they are worn (docs/work/gear-rules.md) =====
   A pair of goggles is three parts: a head band that lies on whatever this head has on it (hair, a beanie, a sack, a
   hood), a mount on the forehead, and the goggles themselves on a hinge, which stand off the face, or the mask on it,
   by a finger's breadth. gogSeat measures the head of a look for that; nothing here is placed by eye. With a helmet on,
   the mount sits on the helmet's front and there is no band.
   Lengths are metres in the head's own space, from the head joint (39f headProps puts them on the body). */

/* a block with rounded edges: c its middle, h half its size, r the radius of the edges, R turns it */
function rbox(m, c, h, r, layer, R = I3, seg = 3) {
  const b = m.n, NU = 4 * (seg + 1), NV = 2 * (seg + 1);
  for (let j = 0; j < NV; j++) for (let i = 0; i <= NU; i++) {
    /* the corners' angles come twice, once for each side they join: between the two lies the flat face */
    const q = i % NU, s = floor(q / (seg + 1)), a = (s + (q % (seg + 1)) / seg) * PI / 2;
    const t = floor(j / (seg + 1)), e = (t - 1 + (j % (seg + 1)) / seg) * PI / 2;
    const n = [cos(e) * cos(a), sin(e), cos(e) * sin(a)], g = [s == 0 || s == 3 ? 1 : -1, t ? 1 : -1, s < 2 ? 1 : -1];
    const p = [0, 1, 2].map(k => g[k] * (h[k] - r) + n[k] * r);
    m.vt(add(c, m3v(R, p)), m3v(R, n), i / NU, j / NV, 1, 0, layer);
  }
  for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NU; i++) { const k = b + j * (NU + 1) + i; m.i.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2) }
  /* top and bottom: the four corners */
  for (const [j, f] of [[0, 1], [NV - 1, 0]]) { const o = b + j * (NU + 1), k = seg + 1, q = [o, o + k, o + 2 * k, o + 3 * k]; f ? m.i.push(q[0], q[1], q[2], q[0], q[2], q[3]) : m.i.push(q[0], q[2], q[1], q[0], q[3], q[2]) }
}
/* something turned on a lathe: pr is [along, radius] pairs from back to front along z; a pair given twice is an edge */
function lathe(m, c, pr, sides, layer, R = I3) {
  const b = m.n, N = pr.length;
  for (let j = 0; j < N; j++) {
    const same = (a, b) => a && b && abs(a[0] - b[0]) + abs(a[1] - b[1]) < 1e-6;
    let A = pr[j - 1], B = pr[j + 1]; if (!A || same(A, pr[j])) A = pr[j]; if (!B || same(B, pr[j])) B = pr[j];
    const dz = B[0] - A[0], dr = B[1] - A[1], l = hypot(dz, dr) || 1;
    for (let i = 0; i <= sides; i++) { const a = i / sides * TAU, n = [cos(a) * dz / l, sin(a) * dz / l, -dr / l]; m.vt(add(c, m3v(R, [cos(a) * pr[j][1], sin(a) * pr[j][1], pr[j][0]])), m3v(R, n), i / sides, j / N, 1, 0, layer) }
  }
  for (let j = 0; j < N - 1; j++) { if (abs(pr[j][0] - pr[j + 1][0]) + abs(pr[j][1] - pr[j + 1][1]) < 1e-6) continue; for (let i = 0; i < sides; i++) { const k = b + j * (sides + 1) + i; m.i.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1) } }
}
/* a lens: a shallow dome of dark glass, bulging towards +z */
const lens = (m, c, r, h, R) => lathe(m, c, [[0, r], [h * .4, r * .82], [h * .75, r * .55], [h * .95, r * .25], [h, .0002]], 20, 26, R);

/* the goggles themselves. The origin is between the eyes, on the plane they stand off the face by; the hinge is at
   GOG_HINGE. nvg: two tubes side by side under a bridge; thg: one square camera with one big eye, set to the side; duo: the two tubes with a small heat camera above */
const GOG_HINGE = [0, .063, .021];
function gogBody(k) {
  const m = new Mesh(), H = GOG_HINGE;
  if (k == 'nvg' || k == 'duo') {
    for (const s of [-1, 1]) {
      const c = [s * .0325, 0, 0];
      /* the rubber cup at the eye, the barrel with its focus ring, the knurled objective, the glass sunk into it */
      lathe(m, c, [[-.001, .0145], [-.001, .0205], [.004, .0215], [.012, .0185], [.016, .0175]], 22, 24);
      lathe(m, c, [[.012, .0185], [.034, .0185], [.034, .0185], [.034, .0205], [.034, .0205], [.041, .0205], [.041, .0205], [.041, .0185], [.041, .0185], [.05, .0185], [.054, .0215], [.054, .0215], [.07, .022], [.0715, .021], [.0715, .021], [.0715, .0178], [.0715, .0178], [.064, .0172]], 22, 22);
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; rbox(m, add(c, [cos(a) * .0217, sin(a) * .0217, .062]), [.0012, .0017, .0055], .0006, 24, rotYXZ(0, 0, a), 1) }
      lens(m, [c[0], 0, .063], .0174, .0042);
      lathe(m, c, [[.0045, .014], [.004, .0002]], 16, 26);
      /* the arm from the bridge down to each tube */
      rbox(m, [s * .024, .0225, .029], [.0105, .0065, .0085], .003, 22);
    }
    rbox(m, [0, .0275, .029], [.026, .0075, .0115], .0035, 22);
    rbox(m, [.031, .029, .029], [.0055, .0052, .0052], .002, 22); lathe(m, [-.03, .0285, .029], [[-.0045, .0002], [-.0045, .0055], [-.0045, .0055], [.0045, .0055], [.0045, .0055], [.0045, .0002]], 12, 22, rotYXZ(PI / 2, 0, 0));
    if (k == 'duo') {
      /* both in one: over the two tubes a small heat camera with a big eye of its own, in a bright steel collar */
      rbox(m, [0, .0385, .049], [.0225, .0145, .0125], .004, 22); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) rbox(m, [s * .0232, .031 + i * .005, .049], [.0014, .0013, .0095], .0005, 22, I3, 1);
      lathe(m, [0, .0385, 0], [[.060, .0128], [.066, .0128], [.066, .0128], [.066, .0138], [.0665, .0142], [.074, .0142], [.0745, .0138], [.0745, .0118], [.0745, .0118], [.070, .0112]], 24, 20); lens(m, [0, .0385, .0695], .0114, .0042);
      for (const s of [-1, 1]) lathe(m, [s * .0325, 0, 0], [[.0545, .0216], [.0545, .0224], [.0575, .0224], [.0575, .0216]], 22, 20);
    }
  } else {
    /* the rubber hood that keeps the picture's light off the face, the camera's body with ribs that shed its warmth */
    rbox(m, [0, -.001, .005], [.053, .0275, .0075], .007, 24);
    rbox(m, [0, 0, .031], [.047, .0255, .02], .005, 22);
    for (let i = 0; i < 5; i++) rbox(m, [-.0475, -.012 + i * .006, .031], [.0022, .0014, .015], .0006, 22, I3, 1);
    /* the big eye: a square-shouldered collar, the barrel, glass that is nearly a mirror */
    rbox(m, [.0135, 0, .053], [.0265, .0235, .0045], .0035, 22);
    lathe(m, [.0135, 0, 0], [[.055, .0225], [.063, .0225], [.063, .0225], [.063, .0208], [.063, .0208], [.07, .0208], [.0745, .0238], [.0745, .0238], [.0865, .0244], [.088, .0232], [.088, .0232], [.088, .0205], [.088, .0205], [.078, .0195]], 26, 22);
    lens(m, [.0135, 0, .077], .0197, .0065);
    /* a small day camera beside it and the switch */
    lathe(m, [-.029, .008, 0], [[.05, .0082], [.0575, .0082], [.0575, .0082], [.0575, .0062], [.0575, .0062], [.055, .0058]], 14, 22); lens(m, [-.029, .008, .0545], .006, .0016);
    rbox(m, [-.029, -.0125, .0515], [.0085, .0042, .0025], .0016, 24);
    rbox(m, [0, .0285, .031], [.019, .006, .013], .003, 22);
  }
  /* up to the hinge: two flat arms, a pin through them */
  for (const s of [-1, 1]) rbox(m, [s * .0085, (.03 + H[1]) / 2 + .001, (.028 + H[2]) / 2], [.0021, (H[1] - .03) / 2 + .0065, .0062], .0018, 20, rotYXZ(0, atan2(.028 - H[2], .03 - H[1]) + PI, 0), 2);
  lathe(m, H, [[-.0145, .0002], [-.0145, .0045], [-.0145, .0045], [.0145, .0045], [.0145, .0045], [.0145, .0002]], 12, 22, rotYXZ(PI / 2, 0, 0));
  return m;
}
/* the pair as a thing lying in the woods or in a picture: goggles, mount and a loose band */
function gogItem(k) {
  const m = gogBody(k), H = GOG_HINGE, o = {fz: H[2] - .016, hz: H[2], my: H[1]};
  o.ring = a => [sin(a) * .083, H[1] - .012 - .016 * (1 - cos(a)) / 2, -.09 + cos(a) * (.09 + o.fz)];
  gogBand(m, o); return m;
}
/* the mount and the band into m. ring(a): where the band lies at angle a (0 in front), top(t): over the crown, front to
   back; both on the surface, the band's own thickness is added here */
function gogBand(m, o) {
  const y = o.my, zf = o.fz, zh = o.hz;
  /* a padded plate on the forehead, the block that carries the hinge */
  rbox(m, [0, y - .004, zf + .003], [.0215, .0175, .0045], .004, 24); rbox(m, [0, y - .002, zf + .008], [.0165, .0135, .003], .0025, 22);
  rbox(m, [0, y, (zf + .009 + zh) / 2], [.0056, .0075, max(.003, (zh - zf - .009) / 2 + .003)], .0025, 22);
  if (!o.ring) return;
  const strip = (P, up, w, closed) => {
    /* webbing: a flat strip with rounded edges and a sewn seam along each side */
    const N = P.length, S = [[-1, 0, 0], [-.92, 1, -.6], [-.5, 1.12, 0], [.5, 1.12, 0], [.92, 1, .6], [1, 0, 1]], b = m.n;
    for (let i = 0; i < N; i++) { const q = P[(i + 1) % N], r = P[(i - 1 + N) % N], d = norm(sub(closed || i < N - 1 ? q : P[i], closed || i ? r : P[i])), u0 = up(i), n = norm(cross(u0, d)), u = norm(cross(d, n));
      for (const [x, h, s] of S) m.vt(add(add(P[i], mul(u, x * w)), mul(n, h * .0026)), norm(add(mul(n, 1 - .6 * abs(s)), mul(u, s))), i * .3, x, 1, 0, 24) }
    for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < S.length - 1; k++) { const a = b + i * S.length + k, c = b + (i + 1) % N * S.length + k; m.i.push(a, c, a + 1, a + 1, c, c + 1) }
  };
  const R = []; for (let i = 0; i < 48; i++) R.push(o.ring(i / 48 * TAU));
  strip(R, () => [0, 1, 0], .0125, 1);
  if (o.top) { const T = []; for (let i = 0; i <= 18; i++) T.push(o.top(i / 18)); strip(T, () => [-1, 0, 0], .009) }
  /* the ratchet at the back that tightens it, and the buckles at the temples */
  const B = o.ring(PI); rbox(m, [0, B[1], B[2] - .006], [.021, .0135, .006], .004, 22); lathe(m, [0, B[1], B[2] - .011], [[0, .0095], [.006, .0095], [.006, .0095], [.0065, .0085], [.0065, .0002]], 14, 22, rotYXZ(PI, 0, 0));
  for (const s of [-1, 1]) { const p = o.ring(s * 1.05), q = o.ring(s * 1.15), d = norm(sub(q, p)), o2 = norm(cross(d, [0, s, 0])), up = max(0, ...[-.2, -.13, -.07, .07, .13, .2].map(u => dot(sub(o.ring(s * (1.05 + u)), p), o2)));/* flat, over what the band is bent round */ rbox(m, add(p, mul(o2, .003 + up)), [.0035, .0155, .0105], .0022, 22, rotYXZ(atan2(d[0], d[2]), 0, 0), 2) }
}

/* ---------- where it all sits on this head ---------- */
const GOGS = new Map();
/* the shape goggles have to go round: the look's head kit and hair, or a helmet on top */
const gogKey = (A, helm) => [helm ? 1 : 0, A.f | 0, helm ? 0 : A.hat | 0, A.hair | 0, ghHood(A) ? 1 : 0, A.sx ? 1 : 0].join();
/* the points of the bare head goggles can touch (above the mouth), and how much of each is under hair */
const gogHead = [];
function gogHeadPts(fem) {
  if (gogHead[fem]) return gogHead[fem];
  const C = HUM.cpu, f = new Float32Array(C.vtx.buffer, C.vtx.byteOffset, HUM.nv * 11), i8 = new Int8Array(C.vtx.buffer, C.vtx.byteOffset, HUM.nv * 44), L = [], h = HJ.hea, mo = new Int16Array(C.mor.buffer, C.mor.byteOffset), m = (i, a) => fem ? mo[i * 15 + a] * 1e-4 : 0;   // (a woman's head is another shape: 13-charshader uMorph.x)
  for (let i = 0; i < HUM.nv; i++) { const y = f[i * 11 + 1]; if (y > HUMLAND.eyeY - .06 && abs(f[i * 11]) < .12) L.push(f[i * 11] - h[0] + m(i, 0), y - h[1] + m(i, 1), f[i * 11 + 2] - h[2] + m(i, 2), smooth(-.003, .012, i8[i * 44 + 31] * HUMF)) }
  return gogHead[fem] = new Float32Array(L);
}
/* the goggles on their seat, u of the way up (0 down, 1 up): [where their origin is, how they are turned] */
function gogPose(S, u) { const R = rotYXZ(0, -GOG_UP * u, 0); return [add([0, S.my - .012 * u, lerp(S.hz, S.uz, u)], m3v(R, mul(GOG_HINGE, -1))), R] }
/* the outline of a pair, turned up, from the side: [height, how far back] pairs from the hinge (both kinds, roughly) */
const gogBack = (() => { let L; return () => { if (L) return L; const R = rotYXZ(0, -GOG_UP, 0), b = new Map(); for (const k of ['nvg', 'thg']) { const v = gogBody(k).v; for (let i = 0; i < v.length; i += 12) { if (v[i + 1] > .034) continue; const q = m3v(R, sub([v[i], v[i + 1], v[i + 2]], GOG_HINGE)), y = round(q[1] / .012); b.set(y, min(b.get(y) ?? 9, q[2])) } } return L = [...b].map(([y, z]) => [y * .012, z]) } })();
/* {fz: how far forward the forehead (or the helmet) comes at the mount, hz: the hinge, z: the plane of the goggles, uz: the hinge when they are up,
   mesh: mount and band}. A few milliseconds once per kind of head, kept */
function gogSeat(A, helm) {
  const k = gogKey(A, helm); let s = GOGS.get(k); if (s) return s;
  const P = gogHeadPts(A.sx ? 1 : 0), pr = helm ? kitPrims({...A, hat: 0}) : kitPrims(A), h = HJ.hea, ey = HUMLAND.eyeY - h[1], wrapped = pr.some(q => q.wr != null), hair = hairOf(helm ? {...A, hat: 0} : A)[0];
  const mid = [0, ey + .02, -.045];
  /* how far the head and all it wears reach from point c in direction d */
  const reach = (c, d, w = .009, top = .2, snug = 0) => {
    let r = 0;
    for (let i = 0; i < P.length; i += 4) { const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2], t = x * d[0] + y * d[1] + z * d[2]; if (t < 0 || x * x + y * y + z * z - t * t > w * w) continue; r = max(r, t + hair * P[i + 3]) }
    /* cloth wound round the head, a balaclava or a hood lies further out than the shapes it is made from (14b, 14e) */
    r += snug ? (wrapped ? .006 : hair ? .0012 : 0) : .0022 + (wrapped ? .0085 : hair ? .0014 : 0) + (!helm && A.f == 4 ? .003 : 0);
    if (pr.length) for (let t = top; t > r;) { const q = kitUnwarp(c[0] + d[0] * t + h[0], c[1] + d[1] * t + h[1], c[2] + d[2] * t + h[2]), e = sdAll(pr, q[0], q[1], q[2]); if (e < .001) { r = t + (snug ? .0012 : .0045 + (!helm && (A.hat == 3 || ghHood(A)) ? .003 : 0)); break } t -= max(.001, e * .6) }
    if (helm) { /* the helmet: a ball a little longer than wide (39k), its rim a little out */ const o = [0, .142, -.016]; for (let t = top; t > r; t -= .002) { const p = sub(madd(c, d, t), o); if (p[1] > -.02 && hypot(p[0] / .106, p[1] / .115, p[2] / .127) < 1) { r = t; break } } }
    return r;
  };
  const my = helm ? .163 : ey + GOG_HINGE[1] - .004, F = (x, y) => reach([x, y, 0], [0, 0, 1], .008);
  s = {my, fz: 0, eye: 0};
  for (const x of [-.014, 0, .014]) for (const y of [-.012, .004]) s.fz = max(s.fz, F(x, my + y));
  /* the eyes' side: a bridge of the nose or a mask's glass, wherever the goggles would touch */
  for (const x of [-.045, -.03, -.015, 0, .015, .03, .045]) for (const y of [-.02, -.008, .008, .02]) s.eye = max(s.eye, F(x, ey + y));
  /* the goggles hang from the hinge, level with the eyes; both the face and the mount leave them room */
  s.y = my - GOG_HINGE[1]; s.z = max(s.eye + .004, s.fz + .0135 - GOG_HINGE[2]); s.hz = s.z + GOG_HINGE[2];
  /* turned up they lean on whatever is above the mount: the forehead, a beanie, the helmet */
  const lean = gogBack(), y0 = min(...lean.map(q => q[0])), y1 = max(...lean.map(q => q[0])), Y = [];
  for (let i = 0; i <= 8; i++) { const y = my - .012 + lerp(y0, y1, i / 8); Y.push(max(...[-.045, -.015, .015, .045].map(x => F(x, y)))) }
  s.uz = max(...lean.map(([y, z]) => { const t = (y - y0) / (y1 - y0) * 8, i = floor(t); return max(Y[i], Y[min(8, i + 1)]) - z })) + .002;
  const m = new Mesh();
  if (!helm) {
    const n = 48, r = [], yOf = a => my - .006 - .03 * (1 - cos(a)) / 2;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; /* (as wide as the webbing is) */ r.push(max(...[-.013, 0, .0155].map(y => reach([0, yOf(a) + y, mid[2]], [sin(a), 0, cos(a)])))) }
    /* webbing is pulled tight: it spans hollows and only touches what stands out */
    const at = i => [sin(i / n * TAU) * r[(i + n) % n], cos(i / n * TAU) * r[(i + n) % n]];
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) for (const w of [2, 4]) { const [ax, az] = at(i - w), [bx, bz] = at(i + w), a = i / n * TAU, dx = sin(a), dz = cos(a), den = dx * (bz - az) - dz * (bx - ax); if (abs(den) > 1e-6) r[i] = max(r[i], (ax * (bz - az) - az * (bx - ax)) / den) }
    s.ring = a => { const q = ((a / TAU % 1 + 1) % 1) * n, i = floor(q), t = q - i, v = lerp(r[i % n], r[(i + 1) % n], t) + .0012; return [sin(a) * v, yOf(a), mid[2] + cos(a) * v] };
    s.top = t => { const a = lerp(.16, PI - .32, t), v = T[round(t * 18)] + .0012; return [0, mid[1] + sin(a) * v, mid[2] + cos(a) * v] };
    const T = []; for (let i = 0; i <= 18; i++) { const a = lerp(.16, PI - .32, i / 18); T.push(reach(mid, [0, sin(a), cos(a)], .012, .24, 1)) }
    for (let k = 0; k < 2; k++) for (let i = 1; i < 18; i++) T[i] = max(T[i], (T[i - 1] + T[i + 1]) / 2);
  }
  gogBand(m, s); s.mesh = m.build(); s.m = 'gog' + k; MS[s.m] = s.mesh;
  GOGS.set(k, s); return s;
}

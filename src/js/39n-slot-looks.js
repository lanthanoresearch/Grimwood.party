/* ===== What you carry, seen on the body (39m-slots; docs/work/slots.md rule 8) =====
   Everything hangs on the bones themselves: the belt on the hips, the back on the chest. So it lies right however somebody stands, runs,
   crouches, crawls or lies dead, and goes round with them. Each kind has its own place at the belt, and none is anybody else's.
   Places are given on the resting body (metres; x to their left, z ahead): a, how far round from the belly (degrees, left positive),
   y how high, g the way it points, out how far off the clothes its middle is. */
const HANGS = {
  revolver: {a: -90, y: .975, g: [0, -1, .10], out: .020, m: 'revolver', at: [0, .02, .02]},
  flaregun: {a: 90, y: .985, g: [0, -1, .10], out: .016, m: 'flaregun', at: [0, .038, .03]},
  knife: {a: -124, y: .985, g: [0, -1, -.05], out: .012, m: 'knife', at: [0, 0, .03]},
  flash: {a: -152, y: .985, g: [0, 1, 0], out: .026, m: 'flash', at: [0, 0, .02]},
  flare: {a: 122, y: 1.0, g: [0, 1, 0], out: .017, m: 'flare', at: [0, 0, 0]},
  med: {a: 180, y: .985, g: [1, 0, 0], out: .030, m: 'med', at: [0, 0, 0]},
  tq: {a: -28, y: .985, g: [1, 0, 0], out: .016, m: 'tqr', at: [0, 0, 0]},
  decoy: {a: -56, y: .985, g: [0, 1, 0], out: .034, m: 'decoy', at: [0, 0, 0]},
  ammo: {a: 48, y: .985, g: [1, 0, 0], out: .026, m: 'rounds', at: [0, 0, 0]},
  map: {a: 8, y: .985, g: [0, 1, 0], out: .018, m: 'map', at: [0, 0, 0]},
  fkit: {a: 20, y: .985, g: [0, 1, 0], out: .030, m: 'fkit', at: [0, 0, 0]},
};
/* the hips at the belt as they are drawn, every 15 degrees from the belly to the back (measured: scripts/shots-slots.mjs says when a
   thing goes into them), and the back; HIPOL, BACKOL: what each coat adds */
const HIPR = [.150, .152, .162, .180, .195, .201, .194, .180, .162, .140, .115, .105, .102], HIPOL = [0, 0, .010, .008, .008, .010, 0, .012, .014], BACKZ = .100, BACKOL = [0, .088, .026, .014, .014, .015, .088, .012, .030];
const buildOf = ap => morphOf(ap)[1] || 0;
const hipR = (a, b, ol) => { const q = min(11.99, abs(wrapA(a)) / PI * 12), i = floor(q); return lerp(HIPR[i], HIPR[i + 1], q - i) + HIPOL[ol] + (b > 0 ? b * (.066 + .02 * cos(a)) : b * .028) };
/* a thing on bone b: p and g on the resting body, up the way its own top looks */
function boneAt(e, b, p, g, up) {
  const B = e.rig.B, o = b * 16, d = v => [0, 1, 2].map(i => B[o + i] * v[0] + B[o + 4 + i] * v[1] + B[o + 8 + i] * v[2]);
  return {p: add(d(p), [B[o + 12], B[o + 13], B[o + 14]]), q: dirQ(norm(d(g)), norm(d(up)))};
}
/* the belt, and over it only what is worn there: under a poncho or a cloak it is out of sight */
function beltProps(e, P, props) {
  const ap = apOn(e) || AP0, ol = ap.ol | 0, L = handI(e) ? 1 : -1; if (ol == 1 || ol == 6) return;   // (L: a left-handed person has it all the other way round)
  const p = e.pk, b = buildOf(ap), at = a => { const r = hipR(a, b, ol); return [sin(a) * r, 0, cos(a) * r] };
  const hang = (k, o = {}) => {
    const H = HANGS[k], a = L * (H.a + (o.da || 0)) * PI / 180, t = sub(at(a + .2), at(a - .2)), n = norm([-t[2], 0, t[0]]), m = MS[o.m || H.m]; if (!m) return;
    const c = add(at(a), [n[0] * H.out, H.y, n[2] * H.out]), g = norm(H.g[0] ? [n[2], 0, -n[0]] : [H.g[0] + n[0] * .04, H.g[1], H.g[2]]), up = H.g[0] ? n : mul(cross(g, n), L), q = dirQM(g, up), s = o.s || 1;
    const T = boneAt(e, 0, sub(c, mul(m3v(q, H.at), s)), g, up); props.push({m: o.m || H.m, ...T, s: [s, s, s], ts: 1}); return T;
  };
  for (const t of e.hip || []) hang(t.k, t.k == 'decoy' ? {s: .8} : {});
  const w = waitsOn(e); if (w && SMALLT[w.k]) hang(w.k);
  if (fgHas(e)) { hang('flaregun', {m: 'fholster', s: .92}); if (!(e.fh && e.fh.k == 'flaregun')) { hang('flaregun', {s: .92}); if (fgN(e)) hang('flaregun', {m: 'fgs' + min(3, fgN(e)), s: .92}) } }
  for (let i = 0; i < min(3, hfN(e)); i++) hang('flare', {da: i * 13, s: .9});
  if (p.fkit > 0 && !(e.tool && e.tool.k == 'fkit' && !e.fh)) hang('fkit', {s: .82});   // (out in the hand while it is used, 54d)
  if (p.med > 0) hang('med', {s: .8});
  if (pkTq(e) > 0) hang('tq', {s: .9});
  if (p.rv > 0 || p.sg > 0) hang('ammo', {m: p.sg > 0 ? 'shells' : 'rounds', s: .9});
}
/* the main weapon while something else has the hands: from the belt, or the phone (96h) */
const waitsOn = e => e.fh || e.rig.phD > .9 && e.tool ? e.tool : e.wt;
/* across the back, flat on it: over the left shoulder, and a second one over the right (a left-handed person: the other way round) */
const BACKG = {fork: [.30, .95, 0], spear: [.30, .95, 0]}, BACKM = {shotgun: .10, rifle: .10, lmg: .06, axe: .06, fork: .12, spear: .12, machete: 0, bar: 0, bat: 0};
function backProps(e, props) {
  /* (a stick waiting while the fire kit is being used is in the hands, 54d) */
  const w = waitsOn(e), hide = w && w.k == 'stick' && e.use && e.use.k == 'mkfire' && !e.use.b, L = [e.back, w && !hide && (LONGT[w.k] || w.k == 'stick') ? w : null], ap = apOn(e) || AP0, L_ = handI(e) ? 1 : -1; let n = 0;
  for (const t of L) {
    if (!t) continue; const m = MS[t.k]; if (!m) continue;
    const sd = n ? -L_ : L_, g0 = BACKG[t.k] || [.52, .85, 0], g = norm([g0[0] * sd, g0[1], -.04]), B = m.bb || m.box && {lo: m.box[0], hi: m.box[1]} || {lo: [-.03, -.05, -.4], hi: [.03, .05, .6]}, flat = B.hi[0] - B.lo[0] <= B.hi[1] - B.lo[1] + .004;
    /* its thin side to the back */
    const bk = [0, 0, -1], up = flat ? mul(cross(g, bk), L_) : bk, q = dirQM(g, up), thick = (flat ? B.hi[0] - B.lo[0] : B.hi[1] - B.lo[1]) / 2, mid = mul(add(B.lo, B.hi), .5);
    const b = buildOf(ap), z = -(BACKZ + BACKOL[ap.ol | 0] + (b > 0 ? .032 : .026) * b + thick + .004 + n * .055);
    const T = boneAt(e, 2, sub([.02 * sd, 1.27 + (BACKM[t.k] || 0), z], m3v(q, mid)), g, up); props.push({m: t.k, ...T, ts: 1}); n++;
  }
}
function carriedProps(e, P, props) {
  if (!e.mon && P.pel) armorProps(e, props);   // (39p)
  if (e.mon || !e.pk || !P.pel || !e.rig.B || e === CAMV.hide) return;
  beltProps(e, P, props); backProps(e, props); walkieProps(e, props);
}

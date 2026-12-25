/* ===== A body is a thing in the way (owner message 248) =====
   Whoever lies dead (or knocked down) is stepped on and over, never walked through:
   - the feet stand on the body where it is, part by part (the rig asks surf() for the ground under each foot: 11-rig);
   - the hips rise a little and come down again over a stride, and it is slower going (moveBody, 40-sim). That rise is a soft
     hump round the body, so nothing is ever a wall: nobody is stopped, thrown up or pushed aside by one, in a doorway either;
   - at a run a foot now and then catches on it (RISK, 42b), a stumble mostly;
   - one body comes to lie on another (41-ragdoll).
   The shape is the one that blows and shots go by (88o: PARTS between the joints of the body as it lies), with thicknesses.
   It is worked out once for a body at rest, and only for people within a few steps of one: surf.bod holds those bodies while
   somebody's feet are placed and is null for all else that asks where the ground is (things, water, the AI, the camera).
   The host tells everybody how each body came to rest ('lay'), so that all step over the same one. */
const BODF = {
  part: {head: .095, torso: .125, 0: .045, 1: .045, 2: .07, 3: .07},   // how thick each part is
  reach: .34, up: .8, most: .3,                                        // the hump under the hips: how far out, how much of it, how high at most
  slow: .4, trip: 11,                                                 // slower on top of it; the chance of a trip, against that of a slope (RISK)
};
/* the bodies there are to step on, and the shape of one: [[A, B, radius], ...], its middle and how far it reaches */
let bodT = null, bodL = [];
const bodyLies = h => { if (h.mon || h.out || h.left || h.kst && h.state != 'dead') return 0; const r = h.rig && h.rig.rag; if (!r || r.lost || r.fly) return 0; return h.state == 'dead' ? (r.sleep || r.hit > .3) && !(h.wL != null && h.wL - h.pos[1] > .5) : h.state == 'down' && h.lie != null && !(h.gp > .03) && r.hit > .3 };
function bodyShape(h) {
  const r = h.rig.rag, P = h.rig.w, s = h._bs; if (s && s.r === r && (s.t === G.t || s.z && r.sleep)) return s;
  const k = h.rig.k || 1, f = k * (1 + .35 * clamp(h.fat || 0, -.6, 1)), C = [];
  for (const [n, a, b] of PARTS) { if (typeof n == 'number' && !h.limb[n] || n == 'head' && h.headless || h.torn && n == 'torso' && a == 'pel') continue; if (P[a] && P[b]) C.push([P[a], P[b], BODF.part[n] * (n == 'head' ? k : f)]) }
  if (P.shL && P.shR) C.push([P.shL, P.shR, .085 * f]); if (P.hiL && P.hiR) C.push([P.hiL, P.hiR, .1 * f]);
  const c = [(P.pel[0] + P.che[0]) / 2, 0, (P.pel[2] + P.che[2]) / 2]; let R = 0, y0 = 1e9, y1 = -1e9;
  for (const [a, b, q] of C) for (const p of [a, b]) { R = max(R, hypot(p[0] - c[0], p[2] - c[2]) + q); y0 = min(y0, p[1] - q); y1 = max(y1, p[1] + q) }
  return h._bs = {id: h.id, r, t: G.t, z: r.sleep, C, c, R, y0, y1};
}
/* the bodies within a step of e, or null (most of the night: one look down a short list) */
function bodiesBy(e, m = 1.2) {
  if (bodT !== G.t) { bodT = G.t; bodL = G.ents ? G.ents.filter(bodyLies) : [] }
  let L = null;
  for (const h of bodL) {
    if (h === e || !h.rig.rag || !h.rig.w || !h.rig.w.pel || e.mon && h.state != 'dead') continue; const s = bodyShape(h);
    if (hypot(s.c[0] - e.pos[0], s.c[2] - e.pos[2]) > s.R + m || s.y0 > e.pos[1] + 1 || s.y1 < e.pos[1] - 1.2) continue; (L = L || []).push(s);
  }
  return L;
}
/* how high the ground is with the bodies in surf.bod on it (h: without them). y: from how high it is asked.
   surf.bodM: 0 a foot or a hand, the body as it is; 1 the hips, the soft hump; else (a slack body coming down) only what its
   parts are over the middle of already: what lies half inside is never thrown out */
function bodyTop(x, z, y, h) {
  const M = surf.bodM; let o = h;
  for (const s of surf.bod) {
    if (hypot(x - s.c[0], z - s.c[2]) > s.R + .4) continue;
    for (const [a, b, r] of s.C) {
      const X = b[0] - a[0], Z = b[2] - a[2], t = clamp(((x - a[0]) * X + (z - a[2]) * Z) / (X * X + Z * Z || 1)), d = hypot(x - a[0] - X * t, z - a[2] - Z * t), q = a[1] + (b[1] - a[1]) * t;
      if (M === 1) { if (d > r + BODF.reach || q > y + .75 || q + r < h + .02) continue; o = max(o, h + min(BODF.most, q + r - h) * BODF.up * smooth(r + BODF.reach, r * .4, d)) }
      else if (d < r && q < (M ? y - M : y + .3)) o = max(o, q + sqrt(r * r - d * d));
    }
  }
  return o;
}
/* the feet: moveBody for the place of the whole person, Rig.update for each foot, and for a slack body on another */
const bodWith = (L, m, f) => { const b = surf.bod, q = surf.bodM; surf.bod = L; surf.bodM = m; try { return f() } finally { surf.bod = b; surf.bodM = q } };
{ const f = moveBody;
  moveBody = (e, wx, wz, spd, acc, dt) => {
    const L = e.wsw || e.state == 'tree' ? null : bodiesBy(e); if (!L) { e.onB = 0; return f(e, wx, wz, spd, acc, dt) }
    return bodWith(L, 1, () => { const h = terrainH(e.pos[0], e.pos[2]); e.onB = e.ground ? clamp((bodyTop(e.pos[0], e.pos[2], e.pos[1], h) - h) / .16) : 0; return f(e, wx, wz, spd * (1 - BODF.slow * e.onB * (e.mon ? .4 : 1)), acc, dt) });
  } }
{ const f = Rig.prototype.update;
  Rig.prototype.update = function (e, dt, S) {
    layStep(e, this, dt);
    if (S !== surf) return f.call(this, e, dt, S);
    const slack = e.state == 'dead' || e.state == 'down', L = e.state == 'held' || e.state == 'pinned' || e.state == 'tree' || slack && this.rag && this.rag.sleep ? null : bodiesBy(e, slack ? .6 : 1.2);
    if (!L) f.call(this, e, dt, S);
    /* (a stomp: the sole goes down into the one it is meant for, 46c stompFoot) */
    else { const a = e.anim, Z = slack ? L.filter(s => s.z) : a && a.n == 'stomp' ? L.filter(s => s.id !== a.vid) : L; bodWith(Z.length ? Z : null, slack ? .35 * (this.k || 1) : 0, () => f.call(this, e, dt, S)) }
    layTell(e, this);
  } }
/* host: a foot caught on somebody lying there. Only at a run, and seldom */
{ const f = slopeFoot;
  slopeFoot = (e, dt) => {
    f(e, dt); if (!(e.onB > .4) || e.sfT > 0 || e.state != 'ok' || !e.ground || e.mon) return;
    const v = hypot(e.vel[0], e.vel[2]), ft = footingOf(e); if (random() > RISK.k * BODF.trip * smooth(3, 5, v) * slipK(e) * v * dt) return;
    e.sfT = RISK.wait; e.tripT = max(e.tripT || 0, 2); emit('snd', {n: 'grunt', p: e.pos, id: e.id});
    if (random() < .3 / ft) fall(e, 'trip');
    else { e.stum = 1; e.bal = min(.9, (e.bal || 0) + .5); e.balA = atan2(e.vel[0], e.vel[2]) }
  } }

/* ---------- where it came to rest is the same for everybody ----------
   Every page lets a body fall by itself. The host says once how it lies in the end; the others' settles into just that, no
   faster than a body slides. Struck or pushed again, it starts anew. */
function layTell(e, g) {
  if (!G.host || e.state != 'dead' || !g.rag || solo()) return; const r = g.rag;
  if (!r.sleep) r.told = 0; else if (!r.told && !r.lost && G.phase == 'play') { r.told = 1; const b = bodyJoints(e, e.pos); if (b) emit('lay', {h: e.id, p: v2(e.pos), b: bodyJoints(e, v2(e.pos))}) }
}
function layGo(ev) {
  const e = !G.host && G.ents.find(x => x.id == ev.h), r = e && e.rig && e.rig.rag; if (!r || e.state != 'dead' || !Array.isArray(ev.b) || ev.b.length != RAGK.length * 3 || !ev.b.every(fin) || !fin3(ev.p)) return;
  const k = e.rig.k || 1, to = {}, from = {}; let m = 0, i = 0;
  for (const q of RAGK) { from[q] = [...r.p[q]]; to[q] = [0, 1, 2].map(j => ev.p[j] / k + ev.b[i++] / 1e3); m = max(m, dist(from[q], to[q]) * k) }
  if (m < .02) return; r.lg = {from, to, t: 0, len: m > 6 ? 0 : clamp(m / 1.1, .35, 3)}; r.sleep = 1; e.frozen = 0;
}
/* the bones of the limbs from the trunk outward, and what hangs on the end of each */
const LAY_LIMB = [], LAY_REST = {};
for (const S of ['L', 'R']) for (const C of [['sh', 'el', 'wr', 'ha'], ['hi', 'kn', 'an', 'ba']]) for (let i = 1; i < 4; i++) { LAY_LIMB.push([C[i - 1] + S, C[i] + S]); LAY_REST[C[i] + S] = C.slice(i).map(q => q + S) }
function layStep(e, g, dt) {
  const r = g.rag, L = r && r.lg; if (!L) return; if (!r.sleep || e.state != 'dead') { r.lg = null; return }
  L.t += dt; const u = L.len ? smooth(0, 1, L.t / L.len) : 1; for (const q of RAGK) { const a = mix3(L.from[q], L.to[q], u); r.p[q] = a; r.o[q] = [...a]; r.pp[q] = [...a] }
  /* a hand or a shin that ends up pointing the other way swings round there: straight across, it shrank to nothing half way */
  if (u < 1) for (const [a, b] of LAY_LIMB) { const A = r.p[a], B = r.p[b], d = sub(B, A), l = len(d), n = lerp(dist(L.from[a], L.from[b]), dist(L.to[a], L.to[b]), u); if (l < 1e-4) continue; const c = mul(d, n / l - 1); for (const q of LAY_REST[b]) { r.p[q] = add(r.p[q], c); r.o[q] = [...r.p[q]]; r.pp[q] = [...r.p[q]] } }
  r.still = 0; if (u >= 1) { r.lg = null; r.still = 1 }
}
/* what lies on a body that is moved wakes with it */
const bodyWake = ev => { const h = G.ents.find(x => x.id == ev.h), s = h && h.rig && h.rig.rag && h.rig.w.pel && bodyShape(h); if (s) for (const e of G.ents) if (e !== h && e.state == 'dead' && e.rig && e.rig.rag && e.rig.w.pel && !e.rig.rag.lost && hypot(e.rig.w.pel[0] - s.c[0], e.rig.w.pel[2] - s.c[2]) < s.R + .5) { e.frozen = 0; e.stir = G.t + 4; e.rig.rag.sleep = 0; e.rig.rag.calm = 0 } };
{ const f = fxHook; fxHook = e => { if (e.type == 'lay') return layGo(e); f(e); if (e.type == 'bhit') bodyWake(e) } }

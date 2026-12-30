/* ===== Breaking a real branch off a tree =====
   Only the branches the world actually draws (branchesNear / breakBranch in 23-branches) can be taken.
   Press E near one: walk up to it, reach, close the hands round it, pull with visible effort until it
   snaps, and come away holding a stick. Host-authoritative; e.brb is sent to clients for the rig.

   e.brb = {id, g:[x,y,z] grab point, dir:[x,y,z] along the branch, th thickness, ph phase, t time in phase,
            sp:[x,z] where to stand, len seconds of pulling}
   phases: 0 walk to it, 1 reach and grip, 2 pull until it breaks */

const BRK_REACH = 2.6;

/* the nearest branch this person could break off right now, or null */
function branchFor(e) {
  if (e.mon || e.state != 'ok' || e.tool || e.wt || arms(e) == 0 || e.carry || e.seat) return null;
  const L = branchesNear(add(e.pos, [0, 1.5, 0]), BRK_REACH);
  for (const b of L) {
    const dy = b.pos[1] - e.pos[1];
    if (dy > .95 * sizeOf(e) && dy < 2.05 * sizeOf(e) && b.h < 2.4 * sizeOf(e)) return b;   // (what two raised hands reach)
  }
  return null;
}

/* where along it to take hold: the part nearest to this person that their hands reach, not some fixed place */
function brkGrab(e, b) {
  let g = null, bc = 1e9;
  for (let t = .26; t < .8; t += .04) {
    const p = branchPt(b, t), h = (p[1] - e.pos[1]) / sizeOf(e); if (h < .9 || h > 2.05) continue;
    const c = hypot(p[0] - e.pos[0], p[2] - e.pos[2]) + abs(t - .5) * .5 + abs(h - 1.35) * .35; if (c < bc) { bc = c; g = {p, t} }
  }
  return g || {p: branchPt(b, .45), t: .45};
}
/* where to stand: straight in from where one is, an arm's bend off; only somebody right at its tip or against the trunk goes a
   little to the side */
function brkStandPoint(e, b, g) {
  const d = norm([b.dir[0], 0, b.dir[2]]); let u = [e.pos[0] - g[0], 0, e.pos[2] - g[2]]; const l = hypot(u[0], u[2]); u = l > .05 ? mul(u, 1 / l) : [-d[2], 0, d[0]];
  const al = u[0] * d[0] + u[2] * d[2]; let sd = u[0] * -d[2] + u[2] * d[0]; if (abs(al) > .75) { sd = sd >= 0 ? 1 : -1; const a = al > 0 ? .6 : -.45; u = norm([-d[2] * sd * .8 + d[0] * a, 0, d[0] * sd * .8 + d[2] * a]) }
  const off = clamp(l, .34, .46) * sizeOf(e), p = collide([g[0] + u[0] * off, e.pos[1], g[2] + u[2] * off], .3);
  return [p[0], p[2]];
}

function brkStart(e, b) {
  const G_ = brkGrab(e, b), th = b.of ? branchR(b, G_.t) : b.thick || .04;
  /* thicker wood takes longer; strength and two hands help */
  const len = (1.0 + (b.thick || .04) * 22) / strOf(e) * (arms(e) < 2 ? 1.6 : 1) * (1 + .5 * injuryOf(e));
  const g = [...G_.p], d = [...b.dir];
  e.brb = {id: b.id, g, dir: d, g0: [...g], d0: [...d], base: [...b.base], th, ph: 0, t: 0, sp: brkStandPoint(e, b, g), len, vr: stickFrom(b), bd: 0, ax: [0, 0, 1]};
  e.use = null;
}
const brr = a => (random() - .5) * 2 * a;
/* v turned by a round the axis u */
const turnV = (v, u, a) => { const c = cos(a), s = sin(a), k = dot(u, v) * (1 - c); return add(add(mul(v, c), mul(cross(u, v), s)), mul(u, k)) };
/* pulled down and towards whoever pulls, it gives a little, springs, and gives more until it goes. The hands hold it all the
   while, so the place they hold moves with it; everybody's screen bends the drawn branch by the same turn (brkBent) */
function brkBend(e, B) {
  const k = clamp(B.t / B.len), w = B.t * 2 * PI / .75, u = norm([e.pos[0] - B.g0[0], 0, e.pos[2] - B.g0[2]]);
  B.ax = norm(cross(B.d0, norm([u[0] * .55, -.85, u[2] * .55])));
  B.bd = smooth(0, .3, B.t) * (.05 + .13 * k * k + (.018 + .03 * k) * (1 - cos(w)) * .5);
  B.g = add(B.base, turnV(sub(B.g0, B.base), B.ax, B.bd)); B.dir = turnV(B.d0, B.ax, B.bd);
}
/* what the body shows of it. Another player's comes over the wire in steps: its clock runs on between them and the hold glides, so the arms do not go up in jerks */
function brkView(e, rig, dt) {
  const B = e.brb, V = rig.bE; if (!V || V.id != B.id || V.ph != B.ph) return rig.bE = {...B, t: min(B.t, dt), bt: -1, rm: V && V.id == B.id ? V.rm : 0, g: V && V.id == B.id ? V.g : B.g, bd: V && V.id == B.id ? V.bd : B.bd};
  if (dt > 0 && B.t === V.bt) V.rm = 1;
  const k = V.rm ? 1 - exp(-18 * dt) : 1; V.bt = B.t; V.t += dt; V.t += abs(B.t - V.t) > .3 ? B.t - V.t : (B.t - V.t) * (V.rm ? 1 - exp(-8 * dt) : 1);
  V.g = mix3(V.g, B.g, k); V.bd = lerp(V.bd || 0, B.bd || 0, k); V.dir = B.dir; V.ax = B.ax; V.th = B.th; return V;
}
/* the turn of a branch somebody is pulling at, for drawing it; null if nobody is */
function brkBent(b) {
  for (const e of G.ents) { const B = e.brb; if (B && B.ph == 2 && B.bd && B.id == b.id) { const V = e.rig && e.rig.bE, h = (V && V.id == B.id && V.ph == 2 && V.rm ? V.bd : B.bd) / 2, s = sin(h), [x, y, z] = B.ax, a = [x * s, y * s, z * s, cos(h)], q = b.q;
    return [a[3] * q[0] + a[0] * q[3] + a[1] * q[2] - a[2] * q[1], a[3] * q[1] - a[0] * q[2] + a[1] * q[3] + a[2] * q[0], a[3] * q[2] + a[0] * q[1] - a[1] * q[0] + a[2] * q[3], a[3] * q[3] - a[0] * q[0] - a[1] * q[1] - a[2] * q[2]] } }
  return null;
}
/* the fallen end comes to lie along the ground: whichever end is down first stops, the other goes on over */
function branchLies(d, g, dt) {
  const [x, y, z, w] = d.q, X = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], l = d.s[0], ex = d.p[0] + X[0] * l, ez = d.p[2] + X[2] * l, ge = terrainH(ex, ez) + .04, ey = d.p[1] + X[1] * l;
  if (d.p[1] > g + .02 && ey > ge) return;
  const want = norm([ex - d.p[0] || .01, ge - g, ez - d.p[2]]), ax = cross(X, want), k = min(1, dt * 14);
  d.w = add(mul(d.w, 1 - k), mul(ax, 9 * k + 4 * dt)); if (ey < ge) d.p[1] += min(ge - ey, 3 * dt);
  if (len(ax) > .06 && d.t < 4) { d.v[0] += .004; d.rest = 0 }
}
/* it has come off (the 'rk' event, for everyone): the outer end drops where it was, with bits of bark; its stump stays (23) */
function branchFalls(ev) {
  const k = rkey(ev); let b = null; solids(ev.x, ev.z, 4, c => { for (const q of [...(c.br || []), ...(c.stb || [])]) if (q.id == k) b = q }); if (!b) return;
  const p = branchPt({of: b}, .55), l = b.len * .5;
  bit('brt' + b.kind, p, [...b.q], [l, l, l], [b.dir[0] * .5 + brr(.3), -.3, b.dir[2] * .5 + brr(.3)], [brr(1.2), brr(.8), brr(1.6)], 60);
  for (let i = 0; i < 9; i++) part({p: add(branchPt({of: b}, .1 + random() * .3), [brr(.06), brr(.06), brr(.06)]), v: [brr(1), .3 + random() * .9, brr(1)], g: 5, life: .7 + random() * .5, s: .012 + random() * .016, gr: 0, t: 3, c: [.20, .15, .10, .9]});
}

function brkStop(e) { e.brb = null }

/* each step while breaking a branch; returns the move input to use instead of the player's */
function brkStep(e, I, dt) {
  const B = e.brb;
  /* (what the other pages know of it is not enough to go on with: a new host lets go of the branch) */
  if (e.state != 'ok' || GONE.has(B.id) || e.tool || arms(e) == 0 || !B.g0 || !B.sp) { brkStop(e); return null }
  /* pushing hard in another direction lets go */
  const wl = hypot(I.mx || 0, I.mz || 0);
  if (wl > .6 && (B.ph > 0 || B.t > .3)) {
    const to = [B.sp[0] - e.pos[0], B.sp[1] - e.pos[2]];
    if (B.ph > 0 || (I.mx * to[0] + I.mz * to[1]) < 0) { brkStop(e); return null }
  }
  B.t += dt;
  const face = () => { e.yaw = dampA(e.yaw, atan2(B.g[0] - e.pos[0], B.g[2] - e.pos[2]), 7, dt) };
  if (B.ph == 0) {
    const dx = B.sp[0] - e.pos[0], dz = B.sp[1] - e.pos[2], d = hypot(dx, dz);
    if (d < .1 || (d < .3 && B.t > .6) || B.t > 4) {
      if (d > .6) { brkStop(e); return null }
      B.ph = 1; B.t = 0;
      return [0, 0];
    }
    if (d < .9) face();
    const s = min(1, d * 2.2) / max(d, 1e-3);
    return [dx * s, dz * s];
  }
  face();
  if (B.ph == 1) {
    /* reach up, hands close round the wood */
    if (B.t > .5) { B.ph = 2; B.t = 0; emit('snd', {n: 'creak', p: B.g}); emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .6}) }
    return [0, 0];
  }
  /* pull: effort sounds, the wood creaks, then it goes */
  const k0 = floor((B.t - dt) / .75), k1 = floor(B.t / .75);
  if (k1 != k0) emit('snd', {n: random() < .6 ? 'grunt' : 'creak', p: random() < .6 ? e.pos : B.g, id: e.id, v: .55});
  brkBend(e, B);
  if (B.t >= B.len) {
    breakBranch(B.id);
    e.tool = {id: G.nid++, k: 'stick', vr: B.vr}; refreshHold(e);
    emit('snd', {n: 'snap', p: B.g, v: 1});
    /* it gives all at once: a step back */
    e.balA = e.yaw + PI; e.bal = (e.bal || 0) + .28 + .25 * min(1, B.th * 12);
    brkStop(e);
  }
  return [0, 0];
}

/* ===== Running into trees (owner message 189) =====
   Into a trunk at a run: the head hits it. You reel back a step or two with a hand to your forehead, ears ringing, and for
   a few seconds everything swims and blurs. Already dazed, you go down. A low branch met at a run puts you on your
   back (196: nearly always); only its thin tip whips across the face, slows you and snaps off. Ducking under it, or walking, is
   always fine. The AI watches where it goes: it only sometimes gets caught.
   The host decides and tells everyone with a 'bonk' event {id, s: how hard 0..1, l: 1 for a branch}. */
const BONK = {v: 3.7, br: 4.1, thick: .0225, len: 3.2};

/* the head meets a trunk. n: away from it, vn: how fast into it. Returns false when it was only a shoulder */
function bonk(e, n, vn) {
  if (e.mon || e.state != 'ok' || vn < (e.dz > .55 ? 2.7 : BONK.v) || !e.ground || (e.bkN || 0) > G.t || e.wsw) return false;
  let tree = 0; treesNear(e.pos[0], e.pos[2], t => { const x = t.x - e.pos[0], z = t.z - e.pos[2], l = hypot(x, z) || 1; if (l < (t.r || .3) + 1.1 && -(x * n[0] + z * n[1]) / l > .55) tree = 1 });
  if (!tree) return false;
  if (e.ai && random() > .2) return false;
  const s = clamp((vn - BONK.v) / 2), again = (e.dz || 0) > .55;
  e.bkN = G.t + 1.6; cancelAct(e);
  e.vel[0] = n[0] * (1.5 + s); e.vel[2] = n[1] * (1.5 + s); e.wv = [0, 0]; e.dis = max(e.dis || 0, .8);
  e.dz = max(e.dz || 0, .62 + .25 * s); e.fl = 1; e.hurtT = G.t; if (e.life > 12) { e.life -= 2 + 3 * s; e.lastHow = 'limb' } if (random() < .3 + .5 * s) noseBleed(e, .25 + .3 * s);
  emit('snd', {n: 'knock', p: add(e.pos, [0, 1.6 * sizeOf(e), 0]), v: 1}); emit('snd', {n: 'bump', p: e.pos, v: 1, id: e.id}); emit('snd', {n: 'hurt', p: e.pos, id: e.id});
  emit('bonk', {id: e.id, s: .55 + .45 * s});
  if (again) { fall(e, 'limb'); e.fallK = [n[0] * 2, .2, n[1] * 2] }
  else { e.balA = atan2(n[0], n[1]); e.bal = min(.92, max(e.bal || 0, .66 + .2 * s)) }
  return true;
}

/* a branch the world draws (23-branches) across a body between two heights: {b, t: how far out along it} */
function brHit(x, z, y0, y1) {
  let h = null;
  solids(x, z, 2.6, c => {
    for (const b of c.br) {
      const dx = b.dir[0] * b.len, dz = b.dir[2] * b.len, L = dx * dx + dz * dz; if (L < .05) continue;
      const t = ((x - b.base[0]) * dx + (z - b.base[2]) * dz) / L; if (t < .08 || t > .86) continue;
      const y = b.base[1] + b.dir[1] * b.len * t; if (y < y0 || y > y1 || GONE.has(b.id)) continue;
      if (hypot(x - b.base[0] - dx * t, z - b.base[2] - dz * t) < .24) h = {b, t};
    }
  });
  return h;
}
/* each step of someone on their feet: what is at head height? */
function branchStep(e) {
  if (!e.ground || e.lmb > G.t || e.prone || e.state != 'ok') return;
  const size = sizeOf(e), top = (1.74 - .42 * e.rig.crouch) * size, y = e.pos[1], v = hypot(e.vel[0], e.vel[2]);
  const big = limbHit(e.pos[0], y + top - .34, y + top + .06, e.pos[2]), br = big || v < 2.6 ? null : brHit(e.pos[0], e.pos[2], y + top - .42, y + top + .04);
  if (!big && !br) return;
  e.lmb = G.t + 1;
  if (e.ai && v > 3.6 && random() > .2) return;   // (it saw it in time)
  const at = add(e.pos, [0, top - .1, 0]), thick = big ? 1 : br.b.th * (1 - .7 * br.t), fast = v > (big ? 3.6 : BONK.br);
  if (fast && thick > (big ? 0 : BONK.thick)) {
    e.vel[0] *= .3; e.vel[2] *= .3; e.wv = [0, 0];
    if (e.life > 12) e.life -= 4; e.lastHow = 'limb'; e.hurtT = G.t; e.dz = max(e.dz || 0, .7 + .4 * injuryOf(e));
    emit('snd', {n: 'knock', p: at}); emit('snd', {n: 'hurt', p: e.pos, id: e.id}); emit('bonk', {id: e.id, s: .8, l: 1});
    /* the head stops, the legs run on: over backwards */
    fall(e, 'limb'); e.fallK = [-sin(e.yaw) * 2.2, .2, -cos(e.yaw) * 2.2];
  } else if (br && v > 3.2) {
    e.vel[0] *= .62; e.vel[2] *= .62; e.bmp = 1; e.bms = random() < .5 ? 1 : -1; e.fl = max(e.fl || 0, .5); e.dz = max(e.dz || 0, .24);
    emit('snd', {n: 'rustle', p: at, v: 1}); if (G.host && br.b.th < .052) { breakBranch(br.b.id); emit('snd', {n: 'snap', p: at, v: .8}) }
  } else { e.bmp = max(e.bmp || 0, .7); emit('snd', {n: 'rustle', p: at, v: .6}) }
}

/* --- how it looks and sounds, on every screen --- */
const BKV = {t: -99, s: 0};
{ const f = fxHook; fxHook = e => {
  if (e.type != 'bonk') return f(e);
  const h = G.ents.find(q => q.id == e.id); if (!h || h.bkT > G.t - 1) return;
  h.bkT = G.t; h.bkS = e.s;
  if (h === G.me) { BKV.t = T0; BKV.s = e.s; FX.shake = max(FX.shake, .55 + .35 * e.s); bonkRing(e.s) }
} }
/* 1 as it happens, then down to nothing over about three seconds: the worst of it in the first one and a half */
const bonkNow = () => { const a = T0 - BKV.t; return a < 0 || a > BONK.len ? 0 : BKV.s * smooth(BONK.len, .9, a) * smooth(0, .05, a) };
/* the ears ring */
function bonkRing(s) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
  const t = c.currentTime, g = c.createGain(); g.connect(AU.m);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028 * s, t + .08); g.gain.exponentialRampToValueAtTime(.0004, t + 3);
  for (const [f, k] of [[3120, 1], [3163, .6], [4710, .25]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f; q.gain.value = k; o.connect(q); q.connect(g); o.start(t); o.stop(t + 3.05) }
}
/* the body: the head snaps back, then it is held, bent over, a hand to the forehead. {back, bend, hand} */
Rig.prototype.bonkPose = function (e) {
  const a = G.t - (e.bkT ?? -99); if (!(a >= 0 && a < 3) || e.state != 'ok') return null;
  return {back: smooth(0, .07, a) * smooth(.42, .12, a) * e.bkS, bend: smooth(.14, .5, a) * smooth(3, 1.7, a) * e.bkS, hand: smooth(.14, .46, a) * smooth(2.7, 1.9, a)};
};

/* ===== The Shrike: its wings (39b-monsters kind 3, docs/work/shrike.md) =====
   wingOf(m) is what it is doing, the same on every page: these rules write it, its body, its voice and its view read it.
     air    1 while its wings carry it (taking off, hovering, going anywhere, falling on somebody); 0 on foot, and in a plain leap
     k      0 its wings folded, 1 wide open: goes to air in the time MTYPES fly.off or fly.land says
     dive   1 while it falls on somebody (air is 1 too); from: how high over the ground it began, metres; at: whom, their number, or null
     stun   1 while it lies there helpless after a miss (the host has how much longer: left)
     hit    1 from being struck out of the air until it is on the ground
     perch  0, or what it sits on: 1 a tree top, 2 a roof, 3 a post
     ld     1 while it comes down by itself to land
     fl     1 while its player beats its wings (the ability button)
     tan    1 while it is out of hand in the air: a wing in the helicopter's rope, or its wind (54k)
     t      seconds since any of these changed
     b, n, hard   its beat: b 0 to 1 through one beat (the wings start down at 0, are lowest at .5), n how many so far, hard how hard it
            works, 0 (gliding, folded) to 1. A beat's sound and the push on its body belong to n going up
   How fast it goes and climbs is m.vel, where it looks m.look and m.pitch, whom it carries m.vic while m.state is 'hold', as for
   every kind. */
const wing0 = () => ({air: 0, k: 0, dive: 0, from: 0, at: null, stun: 0, left: 0, hit: 0, perch: 0, ld: 0, fl: 0, tan: 0, t: 9, b: 0, n: 0, hard: 0});
const wingOf = m => m.wing || (m.wing = wing0());
/* change any of them: shrikeSet(m, {air: 1}) */
function shrikeSet(m, o) { const w = wingOf(m); for (const k in o) if (w[k] !== o[k]) { w[k] = o[k]; if (k != 'left' && k != 'fl') w.t = 0 } return w }
/* its clocks: the same on the host and on every page between its words */
function wingStep(m, dt) {
  const w = wingOf(m), F = MTYPES[3].fly, up = m.vel[1], go = hypot(m.vel[0], m.vel[2]); w.t += dt;
  w.k = w.air ? min(1, w.k + dt / F.off) : max(0, w.k - dt / F.land);
  const want = !w.air || w.dive ? 0 : w.k < 1 || w.fl || m.flT > 0 ? 1 : clamp(.6 + .4 * clamp(up / F.up, -1, 1) - .38 * smooth(F.walk * .6, F.run, go));
  w.hard = damp(w.hard, want, 4, dt);
  /* slow and heavy (owner message 399): the harder it works the deeper the beat, hardly the quicker. A beat that has begun is
     finished; gliding, it holds them out */
  if (w.hard > .12 || w.b > 0) { const b = w.b + dt * (.62 + .5 * w.hard); if (b >= 1) { w.b = w.hard > .12 ? b - 1 : 0; w.n += w.hard > .12 ? 1 : 0 } else { if (!w.b) w.n++; w.b = b } }
}

/* ---------- what stops it in the air ----------
   Trunks, walls, roofs, ropes and rocks as they stop anybody. And the crown of every living tree, a solid thing to wings: it slides
   round them and over them, it does not come down through one. Bare trees are only their trunks. */
const flyMid = 1.3;   // the middle of its body over its feet
const crownR = t => t.H * .12, crowned = t => t.sp != null && !(TREES[t.sp] && TREES[t.sp].dead) && t.H > 6;
/* p (its middle) pushed out of the crowns it is in, or null; the push's direction */
function crownPush(p, rad) {
  let N = null; treesNear(p[0], p[2], t => {
    if (!crowned(t)) return; const lo = (TREES[t.sp].lo ?? .4) * .9, R = crownR(t) + rad, h = t.H * (1 - lo) / 2 + rad * .6, dx = p[0] - t.x, dz = p[2] - t.z, dy = p[1] - t.y - t.H * (1 + lo) / 2, q = (dx * dx + dz * dz) / (R * R) + dy * dy / (h * h);
    if (q >= 1) return; const n = norm([dx / (R * R) + 1e-4, dy / (h * h), dz / (R * R)]), k = (1 - sqrt(q)) * (n[1] * n[1] > .5 ? h : R) + .01;
    for (let i = 0; i < 3; i++) p[i] += n[i] * k; if (!N || n[1] > N[1]) N = n;
  }); return N;
}
/* over somebody's head: 2 a roof, or anything else solid, 1 a tree's crown, 0 the open sky */
function coverOver(p) {
  const a = add(p, [0, 1.9, 0]); if (sweep(a, add(a, [0, 9, 0]), .2) < 1) return 2;
  let c = 0; treesNear(p[0], p[2], t => { if (crowned(t) && hypot(t.x - p[0], t.z - p[2]) < crownR(t) + .5) c = 1 }); return c;
}
/* is there nothing between a and b that would stop it on its way down */
function flyClear(a, b, rad = .5) {
  const n = ceil(dist(a, b) / 1.1); for (let i = 1; i < n; i++) if (crownPush(mix3(a, b, i / n), rad * .5)) return false;
  return sweep(a, b, rad * .6) >= 1;
}
/* under a roof (inside a building's four walls and below its boards) */
function flyRoofed(p) { const r = structAt(p[0], p[2]), B = r && HOUSE[r.t]; if (!B) return false; const [u, w] = toLoc(r, p[0], p[2]); return abs(u) < B.w && abs(w) < B.l && !roofOpen(r, u, w) && p[1] < r.h + roofLine(B, u) - .2 }
/* what is under its feet there: the ground or a roof, or the top of the water */
const flyFloor0 = p => { const s = surf(p[0], p[2], p[1] + .4), L = terrainH(p[0], p[2]) < s - .3 ? null : waterAt(p[0], p[2]); return L != null && L > s ? L : s };
/* ---------- out past the end of the world (owner message 445) ----------
   Its player can fly on over the drop, far out into the open. Nothing holds them at the edge; the air only gets heavy when they are a
   kilometre out. In Hunt it is not far: there the others come for the monster, and it must not be able to wait out there for
   the morning. An AI one stays over the land. Out there it is as high as it is over the last of the land it left, and it can go below that as well. */
const FLYO = {far: 1000, hunt: 90, soft: 60, low: 60};
const flyFar = () => modeId() == 'hunt' ? FLYO.hunt : FLYO.far;
/* how far past the lip (0: the last of the ground), and how high the land is there, the nearest to p */
const flyOut = p => { const e = rimDist(p[0], p[2]); return e > -14 ? rimJ(p[0], p[2], e) : e };
function flyLip(p, j) { const d = hypot(p[0], p[2]), k = (d - max(0, j) - 6) / d; return terrainH(p[0] * k, p[2] * k) }
const flyFloor = p => { const j = flyOut(p); return j > 1.5 ? flyLip(p, j) - FLYO.low : flyFloor0(p) };
/* carried out there by one that flies, or flying: they have not fallen */
const flyHolds = e => isShrike(e) ? !!wingOf(e).air : e.by != null && (e.state == 'held' || e.state == 'pinned') && G.ents.some(m => m.id == e.by && isShrike(m) && wingOf(m).air);
const deepAt = p => { const L = waterAt(p[0], p[2]); return L != null && L - surf(p[0], p[2], p[1] + .4) > 1.1 };

/* ---------- going through the air ----------
   The same on the host and on its own player's page: where it is asked to go it goes, at once; nothing asked, it hangs there. o: how
   fast (run, up), v: a way it must go instead (a swoop), high: how far over the ground at most.
   I.fd: its player's (88t): which way, up and down as well, 0 to 1. It goes where they look or pull, and swings into it and out of
   it softly; I.fl or I.q beats the wings: faster, and it climbs (owner message 399). An AI says mx, mz, jumpHeld and crouch.
   What it met is told in the answer: floor (its feet are on something), top (it is on the top of a crown), hit (something solid) */
/* full speed: what its player asks for; an AI one only flies as fast as that over the tops of the trees */
const flyFast = (m, I) => { const F = MTYPES[3].fly; return I.fd || m.human ? F.run : lerp(F.low, F.run, smooth(13, 24, m.pos[1] - terrainH(m.pos[0], m.pos[2]))) };
function flyMove(m, I, dt, o = {}) {
  const F = MTYPES[3].fly, w = wingOf(m), sl = (m.slow > 0 ? .8 : 1) * (1 - .4 * clamp(m.stag || 0)); let x = I.mx || 0, z = I.mz || 0; const l = hypot(x, z); if (l > 1) { x /= l; z /= l }
  const sp = (o.run ?? (I.run ? flyFast(m, I) : F.walk)) * sl, soft = I.fd && !o.v ? I.fd : null, off = w.k < 1, fast = soft && I.run && !o.run ? 1 : 0, down = soft ? !off && soft[1] < (fast ? -.15 : -.35) : I.crouch || w.ld, up = I.jumpHeld;
  m.flT = I.fd && (I.q || I.fl) ? .6 : max(0, (m.flT || 0) - dt); w.fl = m.flT > 0 ? 1 : 0;
  let want = o.v || soft && flyAsk(m, I, o, sl) || [x * sp, up && !down ? (o.up ?? F.up) * sl : down && !up ? -(o.down ?? F.down) : 0, z * sp];
  const j = flyOut(m.pos), far = w.far = I.fd || m.human ? 1 : 0;
  /* (how high it is: over the land, also where that has just ended under it, and far out over the land it left) */
  const fl = j > -1 ? max(flyFloor0(m.pos), lerp(hFeat(m.pos[0], m.pos[2], 1), flyLip(m.pos, j), smooth(0, 12, j))) : flyFloor0(m.pos), hl = m.pos[1] - fl, h = hl + (far ? FLYO.low * smooth(3, 16, j) : 0), high = (o.high ?? F.high) + h - hl; want = [...want];
  /* a wind it cannot fly against (54k): no faster through it than wings can beat there, and what speed it came in with goes too, the sooner the worse it blows */
  if (o.wd) { const l = len(want), k = 1 - o.wk; want = add(mul(want, k * min(1, lerp(l, 11, clamp(o.wk * 2)) / (l || 1))), o.wd) }
  if (!o.v) {
    if (want[1] > 0) want[1] *= clamp((high - h) / 3); else if (h > high + .5) want[1] = -min(F.up, h - high);
    /* close over the ground it keeps its feet off it, uphill too; coming down it comes down softly */
    if (!down && h < .9) want[1] = max(want[1], min(F.up + 1, (.9 - h) * 6)); else if (down && !fast) want[1] = max(want[1], -1.6 - h * 2.2);   // (at full speed nobody brakes for its player: message 402)
  }
  if (far && j > 1.5) want[1] = max(want[1], -max(0, h - 1) * 1.6, h < 0 ? min(F.up, -h * 2) : -99);   // (how deep it goes out there: no ground to land on)
  if (soft && off) want[1] = max(want[1], 4 * (1 - w.k));   // (taking off: up first)
  /* the end of the world is as far as an AI one goes; for its player the air gets heavy far out */
  if (far) { const over = j - flyFar() + FLYO.soft; if (over > 0) { const r = hypot(m.pos[0], m.pos[2]) || 1, nx = m.pos[0] / r, nz = m.pos[2] / r, out = want[0] * nx + want[2] * nz, most = F.run * (1 - over / FLYO.soft) * .6; if (out > most) { want[0] -= nx * (out - most); want[2] -= nz * (out - most) } } }
  else if (j > -8) { const r = hypot(m.pos[0], m.pos[2]) || 1, nx = m.pos[0] / r, nz = m.pos[2] / r, out = want[0] * nx + want[2] * nz, most = -(j + 2) * 1.5; if (out > most) { want[0] -= nx * (out - most); want[2] -= nz * (out - most) } }
  /* half a metre to a stop from its fastest: F.drift. Getting up to speed takes a wing beat */
  const v0 = hypot(m.vel[0], m.vel[2]), v1 = hypot(want[0], want[2]), kh = F.low / F.drift; const gu = (o.wk || 0) * 7, a = 1 - exp(-(gu + (soft ? v1 > .3 ? 2.9 : 2.7 : v1 < v0 || v0 > 3 ? kh : 9)) * dt), b = 1 - exp(-(soft ? lerp(10, 3.4, clamp(h / 5)) : abs(want[1]) < abs(m.vel[1]) ? 16 : 8) * dt);
  m.vel[0] += (want[0] - m.vel[0]) * a; m.vel[2] += (want[2] - m.vel[2]) * a; m.vel[1] += (want[1] - m.vel[1]) * b;
  const r = flyGo(m, dt, down); r.down = down; r.fast = fast; return r;
}
/* how fast, which way, for its player: full speed level, quicker going down, slower going up; a beat carries it up and on, also
   with nothing else asked: then it goes where they look */
function flyAsk(m, I, o, sl) {
  const F = MTYPES[3].fly, d = I.fd, l = min(1, len(d)), k = smooth(0, .3, m.flT), L = I.ad || aimDir(m), y = l > .01 ? d[1] / l : 0;
  const v = mul(d, ((o.run ?? (I.run ? F.run : F.glide)) + (o.run ? 0 : F.beat * k)) * (1 - .35 * max(0, y) * (1 - k) + .4 * max(0, -y)) * sl), u = k * (1 - l) * sl;
  v[0] += L[0] * 6 * u; v[1] += (L[1] * 6 + 2.5) * u + max(0, v[1]) * .35 * k; v[2] += L[2] * 6 * u; v[1] = min(v[1], (o.up ?? lerp(F.up, F.soar, k)) * sl); return v;
}
const flySlip = (p, free) => { for (const R of [.5, 1, 1.7, 2.4]) for (let i = 0; i < 12; i++) { const x = sin(i * PI / 6) * R, z = cos(i * PI / 6) * R, t = [p[0] + x, p[1], p[2] + z]; if (free(p, t) && free(t, [t[0], t[1] - .9, t[2]])) return [x, z, R] } return null };
function flyGo(m, dt, down) {
  const r = {floor: 0, top: 0, hit: 0, bang: 0, leaf: 0}, n = clamp(ceil(len(m.vel) * dt / .3), 1, 12), d = dt / n, C = p => add(p, [0, flyMid, 0]), rad = .75;
  const free = (a, b) => sweep(C(a), C(b), rad) >= 1 && !flyRoofed(b), cut = i => { r.bang = hypot(r.bang, m.vel[i]); m.vel[i] = 0 };   // (bang, leaf: how fast it went into something hard, or into a crown)
  for (let i = 0; i < n; i++) {
    const p = m.pos, stuck = !free(p, add(p, [0, .03, 0])), q = add(p, mul(m.vel, d)); let g = q;
    /* (never held fast: already inside something, it is let out of it) */
    if (!stuck && !free(p, q)) {
      r.hit = 1; const s = [[q[0], p[1], q[2]], [p[0], q[1], p[2]], [q[0], q[1], p[2]], [p[0], q[1], q[2]], [q[0], p[1], p[2]], [p[0], p[1], q[2]]].find(s => dist(s, p) > 1e-4 && free(p, s)); g = s || [...p];
      if (abs(g[0] - q[0]) > 1e-5) cut(0); if (abs(g[1] - q[1]) > 1e-5) cut(1); if (abs(g[2] - q[2]) > 1e-5) cut(2);
    }
    /* (coming down right over an eave: it is too wide to go by and has nothing to stand on, so it slips off outwards) */
    if (down && !stuck && g[1] == p[1] && q[1] < p[1] && dist2(g, p) < 1e-3) { const o = flySlip(p, free); if (o) { const k = min(1, 2.6 * d / o[2]); g = [p[0] + o[0] * k, p[1], p[2] + o[1] * k] } }
    const c = C(g); collide.far = 1; collide(c, rad); collide.far = 0; if (collide.n && !collide.thin) { r.hit = 1; const k = collide.n, vn = m.vel[0] * k[0] + m.vel[2] * k[1]; if (vn < 0) { r.bang = max(r.bang, -vn); m.vel[0] -= k[0] * vn; m.vel[2] -= k[1] * vn } }
    const N = crownPush(c, .7); if (N) { const vn = dot(m.vel, N); if (vn < 0) { if (N[1] < .75) r.leaf = max(r.leaf, -vn); m.vel = madd(m.vel, N, -vn) } r.crown = 1; if (N[1] > .75) r.top = 1 }
    m.pos[0] = c[0]; m.pos[1] = c[1] - flyMid; m.pos[2] = c[2];
    /* (falling on somebody or carried on by its speed, neither: 21-layout rimJ, 0 where the land ends) */
    if (wingOf(m).far) { const a = m.pos[0], b = m.pos[2]; rimClear(m.pos, .9); if (a != m.pos[0] || b != m.pos[2]) r.hit = 1 }   // (below the land it keeps off the face of the rock: 21c)
    else { const j = flyOut(m.pos); if (j > -1 && m.pos[1] > hFeat(m.pos[0], m.pos[2], 1) - 1) { const l = hypot(m.pos[0], m.pos[2]), k = (l - min(j + 1, .6)) / l; m.pos[0] *= k; m.pos[2] *= k; r.hit = 1 } }
    const s = flyOut(m.pos) > 1.5 ? -1e9 : flyFloor0(m.pos); if (m.pos[1] <= s + .04) { m.pos[1] = s; r.floor = 1; if (m.vel[1] < 0) { r.v = -m.vel[1]; m.vel[1] = 0 } if (down) break }
  }
  m.ground = false; return r;
}
/* flown into a tree or a wall at speed (owner message 400): its wings fold, it is thrown back and falls, over and over, to the ground,
   and the fall hurts as well (fallHurt below). v: how fast */
function flyCrash(m, v, v0) {
  const w = wingOf(m); if (m.state == 'hold') monRelease(m, G.ents.find(x => x.id == m.vic), 'free'); m.life = max(1, m.life - m.maxLife * clamp((v - 4) * .022, 0, .3)); m.anim = null; m.qAtk = 0; m.cd = .5; m.blood = min(1, (m.blood || 0) + .1);
  m.vel = [m.vel[0] * .4 - v0[0] * .18, min(1.5, m.vel[1] * .4), m.vel[2] * .4 - v0[2] * .18]; m.wv = [m.vel[0], m.vel[2]]; m.ground = false; m.fallY = m.pos[1]; m.flT = 0; shrikeSet(m, {air: 0, dive: 0, at: null, perch: 0, ld: 0, fl: 0, stun: 0, hit: 1});
  const p = add(m.pos, [0, 1.2, 0]); emit('snd', {n: 'crackb', p, v: 1}); emit('snd', {n: 'rustle', p, v: 1}); emit('snd', {n: 'mdown', p: m.pos, id: m.id});
}
const flyBang = r => { const [a, b] = MTYPES[3].fly.crash; return r.bang > a ? r.bang : r.leaf > b ? r.leaf : 0 };
/* its body goes where it looks, on the spot or on its way */
function flyTurn(m, dt) { m.yaw = dampA(m.yaw, m.look, 9, dt) }

/* ---------- up and down ---------- */
/* why it cannot take off here, in a word or two; '' when it can, ' ' when there is nothing to say */
function flyNo(m) {
  if (!monSightOn(m)) return 'Not tonight.'; const w = wingOf(m);
  if (w.stun || w.hit || m.state == 'down' || m.state == 'kill' || !alive(m)) return ' ';
  if (m.wsw) return 'Not in water.';
  if (m.anim && !['lift', 'claw'].includes(m.anim.n) || m.tool && bigCarry(m.tool.k)) return m.tool ? 'Your hands are full.' : ' ';
  const c = add(m.pos, [0, flyMid, 0]); if (flyRoofed(m.pos) || sweep(c, add(c, [0, 2.6, 0]), .55) < 1) return 'No room here.';
  return '';
}
function flyOff(m) {
  if (m.state == 'tree') { setState(m, 'ok'); m.tree = null } if (m.state == 'ok') m.anim = null; if (m.tool) dropItem(m, 'tool');
  m.qFly = 0; m.charge = 0; m.qAtk = 0; m.leapT = 0; m.wd = 0; m.crouch = false; m.liftY = null; m.vel[1] = max(m.vel[1], 4.6); m.ground = false; shrikeSet(m, {air: 1, perch: 0, ld: 0, dive: 0});
}
/* its feet are down: on foot from here on */
function flyDown(m, perch = 0) {
  shrikeSet(m, {air: 0, dive: 0, ld: 0, perch}); m.ground = true; m.vel[1] = 0; m.wv = [m.vel[0], m.vel[2]]; m.landed = 0; m.fallY = m.pos[1]; m.offEdge = 0; m.leapT = 0; m.liftY = null; m.noLatch = .4; m.land = max(m.land || 0, .25);
}
/* what it can sit on here, its feet a little above it: {p, k} */
function perchAt(m, top) {
  if (top) { let b = null, bd = 2.2; treesNear(m.pos[0], m.pos[2], t => { if (!crowned(t)) return; const T = [t.x, t.y + t.H * .97, t.z], d = dist2(T, m.pos); if (d < bd && m.pos[1] > T[1] - 2.5) { bd = d; b = T } }); if (b) return {p: b, k: 1} }
  const r = structAt(m.pos[0], m.pos[2]); if (r && r.t == 'lamp') { const T = [r.x, r.h + 4.45, r.z]; if (dist2(T, m.pos) < 1.3 && abs(m.pos[1] - T[1]) < 1.4) return {p: T, k: 3} } return null;
}

/* ---------- its step (host) ---------- */
/* what every creature's step begins with (40-sim monsterStep), for when it is not on its feet */
function flyHead(m, I, dt) {
  m.jm = I.jm; monLeak(m, dt); m.st += dt; m.cd = max(0, m.cd - dt); m.blood = max(0, m.blood - dt * .16); m.slow = max(0, m.slow - dt); m.stag = max(0, m.stag - dt * 3); m.pain = max(0, m.pain - dt * 11);
  m.jaw = damp(m.jaw || 0, m.roarT > 0 ? .9 : m.anim && m.anim.n == 'claw' ? .7 : 0, 9, dt); m.roarT = max(0, (m.roarT || 0) - dt); monRegen(m, dt); monFright(m, dt);
  m.pow = 0; m.eye = damp(m.eye, 0, 6, dt); m.look = I.yaw; m.pitch = I.pitch; m.aimO = I.ao; m.aimD = I.ad; m.at = I.at || null; if (I.canc) monCancel(m);
  m.hs = max(0, (m.hs || 0) - dt); if (m.anim) { m.anim.t += dt * (m.anim.sp || 1) * (m.hs > 0 ? .15 : 1); if (m.anim.t > m.anim.len) m.anim = null }
  m.carry = null; m.carryBig = false; m.wd = 0; m.wr = 0; m.wL = null; m.wsw = 0; m.crouch = false; m.charge = 0; m.landed = 0; m.fallY = m.pos[1];
}
const flyIdle = I => ({...IDLE, yaw: I.yaw, pitch: I.pitch, ao: I.ao, ad: I.ad});
function airStep(m, I, dt) {
  if (I.fd === 0) I = {...I, fd: [0, 0, 0], jumpHeld: 0, crouch: 0};   // (their page does not know yet that it is up)
  const w = wingOf(m), F = MTYPES[3].fly; flyHead(m, I, dt); if (!alive(m)) return;
  if (m.tool) dropItem(m, 'tool');
  if (I.fd) { if ((I.q || I.fl) && w.dive && w.t > .25 && m.pos[1] - flyFloor(m.pos) > 7) { shrikeSet(m, {dive: 0, at: null}); m.cd = .6 } }/* (it opens its wings again, if there is still room) */ else if (I.q) { if (w.ld) shrikeSet(m, {ld: 0}); else if (!w.dive) shrikeSet(m, {ld: 1}) } else if (w.ld && I.jump) shrikeSet(m, {ld: 0});
  if (w.dive) { flyDive(m, dt); monCombatStep(m, flyIdle(I), dt); return }
  if (m.state == 'hold') { airHold(m, I, dt); monCombatStep(m, flyIdle(I), dt); return }
  flyTurn(m, dt); const v0 = [...m.vel], sw = airReach(m, dt), r = flyMove(m, sw ? {...I, crouch: 0} : I, dt, sw ? {v: sw} : {}), down = r.down, bang = flyBang(r);
  if (bang && !r.floor) { flyCrash(m, bang, v0); return }
  if (r.crown && len(m.vel) > 3 && !(m.brT2 > G.t)) { m.brT2 = G.t + .8; emit('snd', {n: 'rustle', p: add(m.pos, [0, 1, 0]), v: 1}) }
  if (flyRoofed(m.pos)) { flyDown(m); m.ground = false; return }   // (never under a roof: it folds them)
  if (down) { const p = perchAt(m, r.top); if (p) { m.anim = null; m.sit = p.p; flyDown(m, p.k); return } }
  /* at full speed into the ground, or deep water: over it goes, hurt and dazed */
  if (r.floor && down && r.fast) { const v = hypot(r.v || 0, .6 * hypot(v0[0], v0[2])); if (v > F.crash[0]) { flyCrash(m, v, v0); return } }
  if (r.floor && down) {
    if (deepAt(m.pos)) { if (w.ld) shrikeSet(m, {ld: 0}); m.pos[1] += .3 } else { flyDown(m, surf(m.pos[0], m.pos[2], m.pos[1] + .3) > terrainH(m.pos[0], m.pos[2]) + 1.8 ? 2 : 0); emit('snd', {n: 'land', p: m.pos, v: .5, id: m.id}); return }
  }
  airBlows(m, I, dt);
  if (I.roar && m.roarT <= 0) { m.roarT = 1.6; emit('snd', {n: 'roar', p: m.pos, id: m.id}); monRoar(m) }
}
/* on a tree top or a post: it sits there and looks round until it goes */
function perchStep(m, I, dt) {
  const w = wingOf(m); flyHead(m, I, dt); if (!alive(m)) return; const T = m.sit || m.pos, k = 1 - exp(-9 * dt);
  for (let i = 0; i < 3; i++) m.pos[i] += (T[i] - m.pos[i]) * k; m.vel = [0, 0, 0]; m.wv = [0, 0]; m.ground = true; if (abs(wrapA(m.look - m.yaw)) > .5) m.yaw = dampA(m.yaw, m.look, 5, dt);
  if (I.atk && m.cd <= 0) { const h = m.pos[1] - flyFloor(m.pos); if (h > MTYPES[3].fly.crush[0]) { shrikeSet(m, {perch: 0, air: 1}); if (!diveAt(m, I)) shrikeSet(m, {air: 0, perch: w.perch || 1}); return } }
  if ((I.q || I.jump || I.jumpHeld || hypot(I.mx || 0, I.mz || 0) > .3) && w.t > .35) { if (monSightOn(m)) flyOff(m); else { shrikeSet(m, {perch: 0}); m.ground = false } }
  if (I.roar && m.roarT <= 0) { m.roarT = 1.6; emit('snd', {n: 'roar', p: m.pos, id: m.id}); monRoar(m) }
  monCombatStep(m, flyIdle(I), dt);
}
{ const f = monsterStep; monsterStep = (m, I, dt) => {
  if (!isShrike(m)) return f(m, I, dt); const w = wingOf(m), was = m.vel[1], y0 = m.pos[1]; wingStep(m, dt); m.rfS = 1e9;
  if (!alive(m)) { if (w.air || w.dive || w.stun || w.hit || w.perch) shrikeSet(m, {air: 0, dive: 0, stun: 0, hit: 0, perch: 0, ld: 0}); return f(m, I, dt) }
  if (w.air && (m.state == 'ok' || m.state == 'hold') && !monAsleep()) return airStep(m, I, dt);
  if (w.air) shrikeSet(m, {air: 0, dive: 0, ld: 0});
  w.fl = 0; m.flT = 0;
  /* its button pressed in the middle of a blow, or just as it has sat down: kept for a moment, not lost */
  if (I.q) m.qFly = G.t + .9; else if (m.qFly > G.t && !w.stun && !w.hit) I = {...I, q: 1};
  if (w.perch && w.perch != 2 && m.state == 'ok') return perchStep(m, I, dt);
  if (w.stun) { w.left = (w.left > 0 ? w.left : max(dt, MTYPES[3].fly.miss - w.t)) - dt;/* (the second: a page that has just taken over the night) */ if (w.left <= 0 || m.state != 'ok') shrikeSet(m, {stun: 0, left: 0}) }
  if (w.hit && (m.wsw || m.state == 'down')) shrikeSet(m, {hit: 0});
  const idle = w.stun || w.hit;
  if (I.q && !idle && !monAsleep() && !flyNo(m)) { flyOff(m); return airStep(m, {...I, q: 0}, dt) }
  /* on foot as any of them; a long fall it brakes with its wings, and it comes down on whoever is there */
  m.fT = m.ground ? m.pos[1] : max(m.fT ?? y0, m.pos[1]); const top = m.fT;
  if (!m.ground && m.vel[1] < (w.hit ? -17 : -13)) m.vel[1] = w.hit ? -17 : -13;
  f(m, idle ? flyIdle(I) : {...I, q: 0}, dt); m.pow = 0;
  if (w.perch == 2 && (!m.ground || hypot(m.vel[0], m.vel[2]) > .6)) shrikeSet(m, {perch: 0});
  if (m.ground && was < -1 && m.landT === G.t || w.hit && m.ground) {
    if (w.hit) { shrikeSet(m, {hit: 0}); if (m.state == 'ok') { m.downT = 1.7; m.fallK = [m.vel[0] * .3, 0, m.vel[2] * .3]; setState(m, 'down'); m.deadDir = 1; m.anim = null; emit('snd', {n: 'land', p: m.pos, v: 1}) } }
    else if (m.state == 'ok' && top - m.pos[1] > MTYPES[3].fly.crush[0]) crushUnder(m, top - m.pos[1]);
  }
} }
/* its own landings cost it nothing; struck out of the air the ground takes a little */
{ const f = fallHurt; fallHurt = (e, v, b) => { if (!isShrike(e)) return f(e, v, b); if (wingOf(e).hit && v > 7) e.life = max(1, e.life - e.maxLife * min(.09, (v - 7) * .009)); return false } }
/* the lightest of them: a roof or a silo it sits on bears it (88m-roof, 88p-reach), without a creak */
{ const f = roofBreak; roofBreak = (r, u, w, m) => m && isShrike(m) ? false : f(r, u, w, m) }
{ const f = siloCave; siloCave = (P, m) => m && isShrike(m) ? false : f(P, m) }
/* struck hard in the air it falls */
{ const f = hurtMon; hurtMon = (m, d, ...a) => {
  if (!isShrike(m)) return f(m, d, ...a); const w = wingOf(m), up = w.air || w.perch && w.perch != 2, v = m.vic, st = m.state; f(m, d, ...a);
  if (!up) return; if (!alive(m)) { shrikeSet(m, {air: 0, dive: 0, perch: 0, ld: 0}); return }
  if (d < MTYPES[3].fly.struck && m.pain < MTYPES[3].fly.struck * 1.6 && m.state != 'down') return;
  if (m.state == 'hold') monRelease(m, G.ents.find(x => x.id == v), 'free'); if (m.state == 'down') setState(m, 'ok');
  m.anim = null; m.pain = 0; m.vel = [m.vel[0] * .5, min(-1, m.vel[1] * .4), m.vel[2] * .5]; m.wv = [m.vel[0], m.vel[2]]; m.ground = false; m.fallY = m.pos[1]; shrikeSet(m, {air: 0, dive: 0, perch: 0, ld: 0, stun: 0, hit: 1}); emit('snd', {n: 'mdown', p: m.pos, id: m.id});
} }

/* ---------- its own player's page moves it the same way before the host has said so (72-netsync) ---------- */
{ const f = nsMonMove; nsMonMove = (m, I, dt) => {
  if (!isShrike(m)) return f(m, I, dt); const w = wingOf(m);
  if (!w.air) { if (!m.ground && m.vel[1] < -13) m.vel[1] = -13; return f(m, I, dt) }
  m.look = I.yaw ?? m.look; flyTurn(m, dt); m.charge = 0; flyMove(m, I, dt) } }
{ const f = nsCanPredict; nsCanPredict = e => { if (!f(e)) return false; if (!isShrike(e)) return true; const w = wingOf(e); return !(w.dive || w.stun || w.hit || w.perch && w.perch != 2 || w.air && e.anim && !e.anim.hit && e.anim.tg != null) } }

/* ---------- over the network ----------
   wg: one small number (1 air, 2 dive, 4 stunned, 8 struck, 16 and 32 what it sits on, 64 landing, 128 beating its wings, 256 out of hand), or while it falls on somebody [that, from, at];
   nothing at all while it is on foot. Sent only when it changes; the clocks run on every page by themselves */
const wingBits = w => (w.air ? 1 : 0) | (w.dive ? 2 : 0) | (w.stun ? 4 : 0) | (w.hit ? 8 : 0) | (w.perch & 3) << 4 | (w.ld ? 64 : 0) | (w.fl ? 128 : 0) | (w.tan ? 256 : 0);
{ const f = packEnt; packEnt = e => { const o = f(e); if (isShrike(e)) { const w = wingOf(e), b = wingBits(w); if (b) o.wg = w.dive ? [b, round(w.from), w.at ?? -1] : b } return o } }
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (!isShrike(e)) return;
  const g = o.wg, A = Array.isArray(g), b = (A ? g[0] : g) | 0;
  const w = shrikeSet(e, {air: b & 1, dive: b >> 1 & 1, stun: b >> 2 & 1, hit: b >> 3 & 1, perch: b >> 4 & 3, ld: b >> 6 & 1, fl: b >> 7 & 1, tan: b >> 8 & 1, from: A ? +g[1] || 0 : 0, at: A && g[2] >= 0 ? g[2] : null}); e.dvF = null; if (full) { w.k = w.air; w.t = 9 } } }
/* on every page but the host's, between two words from it */
{ const f = nsFrame; nsFrame = (dt, I) => { f(dt, I); if (!G.host) for (const e of G.ents) if (isShrike(e)) wingStep(e, dt) } }

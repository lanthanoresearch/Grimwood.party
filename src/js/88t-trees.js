/* ===== Trees that fall (owner messages 298, 301) =====
   An axe goes through any trunk in time, half a minute to a minute for most, quicker with every hand that helps (a machete only through a
   thin one). The creature can bring down only what is dead and weak (messages 382 to 384), with a charge or a heavy blow, twice at least; a
   living tree it shakes, no more.
   One list for the night says how deep each trunk is cut and which are down (TREEF); the chunks (20-world) leave out a tree that is down, so
   climbing, birds, sight, sound, footing and the ways of the computer's people and creature all know. What lies there is a log like
   the others (22c natSolid): walked on, hidden behind, in the way.
   The host says where a tree falls and how it comes to rest; the fall itself is the same sum on every page (treeSwing).
   Events: {type: 'tree', k: 'c' a blow | 'f' it goes | 's' only shaken | 'x' an old one is cleared away}. For who comes late: treesPack (in spansPack).
   The pictures are in 88ta-tree-looks. */
const TREEF = {of: null, cut: new Map(), fell: new Map(), max: 44}, TREEHC = .62;   /* (how high a trunk is cut, before its size) */
function treesOf() { if (TREEF.of !== PROPS) { treeLooksFree(); TREEF.of = PROPS; TREEF.cut = new Map(); TREEF.fell = new Map() } return TREEF }
const treeKey = t => t.i + '_' + t.j;
/* (20-world chunk) is this one down? how deep is it cut? */
const treeGone = t => TREEF.of === PROPS && TREEF.fell.size > 0 && TREEF.fell.has(treeKey(t));
const treeCutOf = t => TREEF.of === PROPS && TREEF.cut.size > 0 && TREEF.cut.get(treeKey(t)) || null;
/* blows of an axe it takes (one every second and a third or so), and what the creature has to put into it (both fists are 3 to 5) */
const treeBlows = t => clamp(31 + (t.r - .22) * 140, 11, 85) * (TREES[t.sp].dead ? .85 : 1), treeTough = t => 90 * pow(t.r, 2.15);
/* dead, and so thin, so far over or so rotten that it would go? */
const treeWeak = t => { const T = TREES[t.sp]; return !!T.dead && (t.r < .2 || hypot(t.tl || 0, t.tm || 0) > .16 || hsh(t.i, t.j, 613) < .3) };
/* the creature's charge or heavy blow: never more than so much at once, so it always cracks and leans first */
const TREEHIT = .55;
/* no more than a shake */
function treeShake(t, p) { emit('tree', {k: 's', i: t.i, j: t.j, p: r2(p)}) }
/* the computer's creature does it seldom, and only when somebody stands where it would fall */
function treeReason(m, t) {
  const A = m.ai; if (!A) return true; if (A.tfK == treeKey(t) && G.t < A.tfT) return true; if (G.t < (A.tfN || 0)) return false; const d = dirOf(m.yaw);
  if (!hunters().some(h => { if (!alive(h)) return false; const x = h.pos[0] - t.x, z = h.pos[2] - t.z, a = x * d[0] + z * d[2]; return a > 1.5 && a < t.H * .8 && abs(x * d[2] - z * d[0]) < 2 })) return false;
  A.tfN = G.t + 60; if (r01() > .3) return false; A.tfK = treeKey(t); A.tfT = G.t + 9; return true;
}
const treeThin = .12;   /* the thickest a machete goes through */

/* ---------- blows (host) ---------- */
/* the trunk in front of this body, its bark within so far of it */
function treeFront(e, reach, cos_ = .62) {
  const f = dirOf(e.mon ? e.yaw : aimYaw(e)); let b = null, bs = 1e9; treesNear(e.pos[0], e.pos[2], t => {
    if (t.i == null || abs(t.y - e.pos[1]) > 1.6) return; const dx = t.x - e.pos[0], dz = t.z - e.pos[2], l = hypot(dx, dz) || 1, c = (dx * f[0] + dz * f[2]) / l; if (l - t.r > reach || c < cos_) return; const s = l - t.r + (1 - c) * 3; if (s < bs) { bs = s; b = t }
  }); return b && !wallCut(add(e.pos, [0, 1.1, 0]), [b.x, e.pos[1] + 1.1, b.z]) ? b : null;
}
/* so much of its strength is gone, by a blow that went the way (dx, dz) */
function treeHurt(t, q, dx, dz, by, ax) {
  if (!G.host || G.phase != 'play') return false; const T = treesOf(), k = treeKey(t); if (T.fell.has(k)) return false; const o = T.cut.get(k), a = o && o.d > .12 ? o.a : r2(atan2(-dx, -dz)), d = min(1, (o ? o.d : 0) + q), c = {k: 'c', i: t.i, j: t.j, a, d: round(d * 1e3) / 1e3, x: ax ? 1 : 0};
  treeCutIs(c); emit('tree', c); const p = [t.x, t.y + 1, t.z]; noiseMade(p, ax ? 85 : 60, 'steps', {g: 'tree' + k, by}); if (WIL.s) WIL.q.push({p, r: ax ? 60 : 50});
  if (d >= 1) treeFell(t, a + PI, ax ? .05 : .5, by); return d >= 1;
}
function treeCutIs(c) {
  const T = treesOf(), k = c.i + '_' + c.j; if (T.fell.has(k)) return; let o = T.cut.get(k); if (!o) { const t = treeAt(c.i, c.j); if (!t) return; T.cut.set(k, o = {t, a: c.a, d: 0}) }
  o.a = c.a; o.d = c.d; o.at = G.t; o.x = c.x; o.n = 1; const ch = chunks.get(floor(o.t.x / CH) * 4096 + floor(o.t.z / CH)); if (ch) for (const t of ch.trees) if (t.i == c.i && t.j == c.j) t.cu = o;
}
/* a trunk is in the way of a blow: whoever stands behind it is not struck. With an axe or a machete the tree is meant, too, when the
   blow points more at it than at them: two people at one trunk do not cut each other down. (The dot asks the same: 87-aim-dot) */
{ const f = meleePick; meleePick = (e, W) => {
  const H = f(e, W); if (!H || H.mon || e.mon) return H; const t = treeFront(e, W.r * reachOf(e) - .75); if (!t) return H;
  const a = aimYaw(e), x = H.pos[0] - e.pos[0], z = H.pos[2] - e.pos[2], r = hypot(x, z) || 1, X = t.x - e.pos[0], Z = t.z - e.pos[2], l = hypot(X, Z) || 1; if (l >= r) return H;
  return abs(x * Z - z * X) / r < t.r + .1 || (W === WPN.axe || W === WPN.machete) && (X * sin(a) + Z * cos(a)) / l >= (x * sin(a) + z * cos(a)) / r ? null : H;
} }
/* an axe or a machete that meets nobody goes into the wood */
{ const f = melee; melee = e => {
  const k = e.tool && e.tool.k; if (G.host && (k == 'axe' || k == 'machete') && !e.anim.jab) { const t = treeFront(e, WPN[k].r * reachOf(e) - .75), N = t ? null : snagFront(e, 1.6); if ((t || N) && !meleePick(e, WPN[k])) {
    const s = strOf(e) * (e.anim.bad ? .45 : 1) * (e.tired ? .5 : e.en < 25 ? .75 : 1) * (.9 + random() * .2), p = e.pos, X = t || N, r = X.r; if (k == 'machete' && r > treeThin) { emit('snd', {n: 'knock', p: [X.x, e.pos[1] + 1, X.z], v: .8}); return }
    const m = k == 'machete' ? .4 : 1; if (N) snagHurt(N, s * m / treeBlows({r, sp: 2})); else treeHurt(t, s * m / treeBlows(t), t.x - p[0], t.z - p[2], e.id, 1); return
  } if (!meleePick(e, WPN[k]) && wallHack(e, k)) return } else if (G.host && k == 'bar' && !e.anim.jab && !meleePick(e, WPN[k]) && wallHack(e, k)) return; f(e);
} }
/* the creature: a swipe only shakes a trunk; both fists or a boulder (88h wallBlow) are a heavy blow */
{ const f = wallBlow; wallBlow = (m, reach, pow, v) => {
  f(m, reach, pow, v); if (!G.host || m.pos[1] > 1e4) return; const t = treeFront(m, reach - .35, .55); if (!t) { const N = snagFront(m, reach); if (N) { m.hbN = 1; if (pow >= 3) snagHurt(N, min(TREEHIT, pow / treeTough(N))) } return }
  m.hbN = 1; const d = dirOf(m.yaw); if (pow >= 3 && treeWeak(t) && treeReason(m, t)) treeHurt(t, min(TREEHIT, pow / treeTough(t)), d[0], d[2], m.id); else treeShake(t, min(1, pow / 4));
} }
/* a charge straight into a trunk (40-sim moveBody): it stops the creature, whatever it does to the tree. Brushing past is nothing */
function treeRun(m, n, vn) {
  if (!G.host || !m.ground || m.state != 'ok' || vn < 6 || !monShown(m) || G.t < (m.trT || 0) || vn < .8 * hypot(m.vel[0], m.vel[2])) return; let t = null, bd = 1.3; treesNear(m.pos[0], m.pos[2], q => { const x = q.x - m.pos[0], z = q.z - m.pos[2], l = hypot(x, z), d = l - q.r; if (q.i != null && d < bd && -(x * n[0] + z * n[1]) / (l || 1) > .5) { bd = d; t = q } }); if (!t) return;
  /* (it has to come at it again from a few steps off: leaning into it at a run is no charge) */ if (m.trL && !m.trL[2]) return; m.trL = [m.pos[0], m.pos[2], 0];
  m.trT = G.t + .8; if (treeWeak(t) && treeReason(m, t)) treeHurt(t, min(TREEHIT, 3.4 / treeTough(t)), -n[0], -n[1], m.id); else treeShake(t, 1);
}

/* ---------- which way, and how it comes to rest (host) ---------- */
/* what the trunk comes down on: the ground, stones, a car; a light one stays on a roof */
const treeBed = (x, z, light) => surf(x, z, light ? 1e4 : terrainH(x, z) + 1.4);
const treeBase = (t, F) => { const T = trunkOf(t), a = trunkAtY(T, t.y + TREEHC * t.s), k = trunkAt(T, a); F.T = T; F.a0 = a; F.B = k.c; F.R = k.r; F.t = t; return F };
/* its middle line above the cut, [point, radius], turned by th about the hinge and moved by o */
function treeLine(F, th, o) { const T = F.T, d = [sin(F.y), 0, cos(F.y)], q = [d[2] * sin(th / 2), 0, -d[0] * sin(th / 2), cos(th / 2)], L = []; for (let i = -1; i < T.p.length; i++) { if (i >= 0 && T.a[i] <= F.a0 + .05) continue; const p = i < 0 ? F.B : T.p[i], r = i < 0 ? F.R : T.r[i]; L.push([add(add(F.B, o), qTurn(q, sub(p, F.B))), r]) } return L }
/* where the foot of it ends up: off the stump, on the ground before it */
function treeFoot(F) { const d = [sin(F.y), 0, cos(F.y)], k = F.R * 1.15 + .12, x = F.B[0] + d[0] * k, z = F.B[2] + d[2] * k; return [d[0] * k, min(0, terrainH(x, z) + F.R * .92 - F.B[1]), d[2] * k] }
function treeRest(F, light) {
  const o = treeFoot(F), up = TREES[F.t.sp].dead ? 0 : .12; let th = .85; const n = trunkOf(F.t).p.length;
  for (let q = .87; q < 2.05; q += .025) { const L = treeLine(F, q, o); let hit = 0; for (let i = 1; i < L.length && !hit; i++) for (const f of [.25, .5, .75, 1]) { const p = mix3(L[i - 1][0], L[i][0], f), r = lerp(L[i - 1][1], L[i][1], f); if (hypot(p[0] - F.B[0] - o[0], p[2] - F.B[2] - o[2]) < 1.2) continue; if (p[1] - r * .62 - up * smooth(.3, .7, i / n) < treeBed(p[0], p[2], light) - .09) { hit = 1; break } } if (hit) break; th = q }
  return r3_(th);
}
const r3_ = v => round(v * 1e3) / 1e3;
/* what stands in the way of a fall toward y: [how bad, thin trunks it takes along, the thick one it would lodge in] */
function treeWay(t, y, F, mon) {
  const L = t.H * .86, dx = sin(y), dz = cos(y), S = new Set(), thin = []; let stop = null, sd = 1e9;
  for (let s = 0; s <= L; s += TS * .9) treesNear(t.x + dx * s, t.z + dz * s, q => {
    if (S.has(q) || q.i == t.i && q.j == t.j) return; S.add(q); const x = q.x - t.x, z = q.z - t.z, al = x * dx + z * dz, la = abs(x * dz - z * dx); if (al < .6 || al > L || la > q.r + F.R * max(.35, 1 - al / t.H) + .08) return;
    if (q.r < F.R * .5 && q.H < t.H || q.H < 5 && q.r < F.R * .8) mon && !TREES[q.sp].dead ? 0/* (it bends away) */ : thin.push([al, q]); else if (al < sd) { sd = al; stop = q } });
  for (let s = 1.5; s < min(L, sd); s += .6) { const x = t.x + dx * s, z = t.z + dz * s, h = terrainH(x, z), P = propsAt(x, z).find(P => !BREAKS[P.k] && (P.k == 'silo' ? hypot(P.x - x, P.z - z) < SILO.R + F.R : PT[P.k].r > 1.5 && propHit([x, h + 1.7, z], F.R))); if (P) { sd = s; stop = P; break } }
  const B = thin.filter(q => q[0] < sd).sort((a, b) => a[0] - b[0]).slice(0, 3); return {c: B.length * .12 + (stop ? 2.4 - 1.4 * sd / L : 0), thin: B, stop, sd};
}
function treeFell(t, yaw, w, by, tilt, deep = 0) {
  if (!G.host) return null; const T = treesOf(), k = treeKey(t); if (T.fell.has(k)) return null; const F = treeBase(t, {}), mon = !!G.ents.find(q => q.id == by && q.mon); let b = null, bs = 1e9;
  /* a little to this side or that, if a thick trunk stands right in the way */
  for (const o of [0, .1, -.1, .2, -.2, .32, -.32, .46, -.46, .6, -.6, .78, -.78]) { const W = treeWay(t, yaw + o, F, mon), c = W.c + abs(o) * 1.3; if (c < bs) { bs = c; b = {o, W} } }
  F.y = r3_(wrapA(yaw + b.o)); const light = F.R < .15; let th, h = 0; if (b.W.stop) { h = 1; const o = treeFoot(F), s = b.W.sd - F.R; th = r3_(max(.7, atan2(s, min(.42 * (b.W.stop.H || 9), s * .5) - F.B[1] - o[1] + t.y))); th = min(th, treeRest(F, light)) } else th = treeRest(F, light);
  const e = {k: 'f', i: t.i, j: t.j, y: F.y, t: r3_(G.t), h: th, w: r2(w), l: h ? 1 : 0}; treeGoes(e); const N = T.fell.get(k); if (N) { N.by = by; N.thin = b.W.thin; N.deep = deep; N.hit = new Set(); treeWarn(N) } emit('tree', e); return N;
}
/* the computer's people see it come and step aside; so does its creature, if it is quick enough */
function treeWarn(F) {
  const d = [sin(F.y), cos(F.y)]; for (const e of G.ents) if (e.ai && alive(e) && e.state == 'ok') { const x = e.pos[0] - F.B[0], z = e.pos[2] - F.B[2], al = x * d[0] + z * d[1], la = x * d[1] - z * d[0]; if (al < -.5 || al > F.t.H + 2 || abs(la) > 2.6 || e.mon && r01() < .45) continue;
    const a = F.y + (la >= 0 ? 1 : -1) * PI / 2; if (e.mon) { e.ai.unst = 1.1; e.ai.ua = a } else { e.ai.gone = G.t + 2.4; e.ai.ga = a; e.ai.hide = 0; emit('snd', {n: 'gasp', p: e.pos, id: e.id}) } }
}

/* ---------- down it comes (every page) ---------- */
/* it is no tree any more from this moment */
function treeGoes(v) {
  const T = treesOf(), k = v.i + '_' + v.j; if (T.fell.has(k)) return; const t = treeAt(v.i, v.j); if (!t) return; const c = T.cut.get(k), F = treeBase(t, {key: k, y: v.y, t0: v.t, h: v.h, w0: v.w, l: v.l, st: 1, ca: c ? c.a : v.y + PI, ax: v.w < .3 ? 1 : 0, sw: [0, .03 + v.w * .12, v.w], v}); if (c) treeFineFree(c); T.cut.delete(k); T.fell.set(k, F); F.o = treeFoot(F);
  /* how long it takes, by the same steps as it falls */
  { const s = [0, .03 + v.w * .12, v.w]; while (s[1] < F.h && s[0] < 12) treeSwing(F, s); F.Tn = s[0]; F.vn = s[2] }
  const ch = chunks.get(floor(t.x / CH) * 4096 + floor(t.z / CH)), me = b => !(b.tree && b.tree.i == t.i && b.tree.j == t.j); if (ch) { const n = ch.tc.findIndex(q => q && q.i == t.i && q.j == t.j); if (n >= 0) ch.tc[n] = null; ch.trees = ch.trees.filter(q => q.i != t.i || q.j != t.j); for (const q of ['limbs', 'br', 'stb']) if (ch[q]) ch[q] = ch[q].filter(me) }
  bakeDirty(t.x, t.z); WIL.gone = -1; if (G.t > v.t + F.Tn - .3) treeLies(F, 1); else treeGoFx(F);   /* (who comes later finds it lying) */
}
/* a falling pole: slow at first, then all at once. s: [time, angle from upright, how fast it turns] */
const TREEDT = 1 / 60;
function treeSwing(F, s) { s[2] += 14.7 / (F.t.H * .8) * sin(s[1]) * TREEDT; s[2] *= 1 - .1 * TREEDT; s[1] += s[2] * TREEDT; s[0] += TREEDT }
/* {th, o}: how it stands or lies just now */
function treePose(F) {
  if (F.st > 1) { const t = G.t - F.t0 - F.Tn; return {th: F.h - (t < 1.2 && t > 0 && !F.quiet ? abs(sin(t * 7)) * .02 * exp(-t * 4) * min(2, F.vn) : 0), o: F.o} }
  const t = min(G.t - F.t0, F.Tn), s = F.sw; if (s[0] > t + .2) { s[0] = 0; s[1] = .03 + F.w0 * .12; s[2] = F.w0 } while (s[0] < t && s[1] < F.h) treeSwing(F, s); const th = min(F.h, s[1]), q = smooth(.8, 1, th / F.h); return {th, o: mul(F.o, q), w: s[2]};
}
function treeStep() {
  const T = TREEF; if (T.of !== PROPS || !T.fell.size) return; for (const F of T.fell.values()) if (F.st == 1) { const P = treePose(F), t = G.t - F.t0; if (G.host) treeHits(F, P, t); if (t >= F.Tn) treeLies(F) }
}
/* who is under it (host) */
const treeTall = e => e.mon ? (e.state == 'ok' ? 2.7 : 1) : e.state == 'ok' && !e.prone ? (e.crouch ? 1.1 : 1.75) * sizeOf(e) : .45;
function treeHits(F, P, t) {
  const d = [sin(F.y), cos(F.y)], L = treeLine(F, P.th, P.o), O = add(F.B, P.o), al = L.map(q => (q[0][0] - O[0]) * d[0] + (q[0][2] - O[2]) * d[1]); F.hit = F.hit || new Set();
  /* whoever climbs in it comes down with it */
  if (t > .5) for (const m of G.ents) if (m.mon && m.state == 'tree' && m.tree && !m.tree.wl && abs(m.tree.x - F.t.x) < .02 && abs(m.tree.z - F.t.z) < .02) { const h = m.pos[1] - F.t.y; setState(m, 'ok'); m.ground = false; m.noLatch = 1.5; m.vel = [d[0] * min(6, h * .5), 1, d[1] * min(6, h * .5)]; m.wv = [m.vel[0], m.vel[2]]; m.trF = {h, by: F.by, t: G.t + 5}; F.hit.add(m.id); emit('snd', {n: 'growl', p: m.pos, id: m.id}) }
  /* one that sits on its top takes wing (53g) */
  if (t > .5) for (const m of G.ents) if (m.mon && alive(m) && isShrike(m) && m.sit && wingOf(m).perch == 1 && abs(m.sit[0] - F.t.x) < .02 && abs(m.sit[2] - F.t.z) < .02) { m.sit = null; flyOff(m); F.hit.add(m.id); emit('snd', {n: 'growl', p: m.pos, id: m.id}) }
  while (F.thin && F.thin.length && F.deep < 4) { const [s, q] = F.thin[0]; let y = 1e9; for (let i = 1; i < L.length; i++) if (al[i] >= s) { y = L[i][0][1]; break } if (y > q.y + q.H * .62) break; F.thin.shift(); treeFell(q, F.y + (random() - .5) * .3, max(.6, P.w * .8), F.by, 0, F.deep + 1) }
  if (F.t0 + F.Tn - G.t < .12 && !F.brk) { F.brk = 1; treeSmash(F) }
  if (P.th < .45) return; const T_ = TREES[F.t.sp], cw = (T_.dead ? .8 : T_.f ? 1.6 : (T_.w || 2) * .45) * F.t.s;
  for (const e of G.ents) {
    if (e.out || e.away || !alive(e) || F.hit.has(e.id) || e.state == 'held' || e.state == 'tree') continue; const x = e.pos[0] - O[0], z = e.pos[2] - O[2], a = x * d[0] + z * d[1]; let la = x * d[1] - z * d[0]; if (a < .5 || abs(la) > cw + 1.8) continue; let i = 1; while (i < L.length && al[i] < a) i++; if (i >= L.length) continue;
    const f = clamp((a - al[i - 1]) / (al[i] - al[i - 1] || 1)), lt = q => (q[0][0] - O[0]) * d[1] - (q[0][2] - O[2]) * d[0], c = lerp(lt(L[i - 1]), lt(L[i]), f)/* (trunks bend) */, y = lerp(L[i - 1][0][1], L[i][0][1], f), r = lerp(L[i - 1][1], L[i][1], f), v = P.w * hypot(a, y - O[1]), wide = r + (e.mon ? .65 : .27); la -= c; const in_ = abs(la) < wide; if (!in_ && !(abs(la) < cw && a > F.t.H * .4)) continue;
    if (y - r > e.pos[1] + treeTall(e) || y + r < e.pos[1] - .3) continue; F.hit.add(e.id); treeHit(F, e, in_ ? max(9, 14 * v * min(3, r / .2)) : 5 + random() * 8, d, la < 0 ? -1 : 1, in_, c);
  }
}
function treeHit(F, e, D, d, s, trunk, c) {
  const by = G.ents.find(q => q.id == F.by && q !== e), n = [d[1] * s, -d[0] * s]; emit('snd', {n: 'thud', p: e.pos, v: 1});
  if (e.mon) { if (!trunk) return; hurtMon(e, clamp(D * .9, 18, 240), by && !by.mon ? by : null, 'throw'); if (!alive(e)) return; if (e.state == 'ok' || e.state == 'tree') { e.anim = null; e.charge = 0; e.fallK = [n[0] * 2, -.3, n[1] * 2]; setState(e, 'down'); e.deadDir = 1; e.downT = 2 + min(1.2, D / 120); emit('snd', {n: 'mdown', p: e.pos, id: e.id}) } treeClear(F, e, n, c); return }
  D *= .85 + random() * .3; if (by && !by.mon) { if (ffOn()) { friendly(by, e); e.killer = by.id } else e.killer = null; if (D >= e.life) wrongDone(by, e, e.life, true) } else e.killer = null; e.lastMon = by && by.mon ? by.id : null;
  cancelAct(e); e.fl = 1; e.hurtT = G.t; e.lastHow = 'tree'; e.life -= D; e.fallK = [n[0] * 1.2 + d[0] * .5, -.6, n[1] * 1.2 + d[1] * .5]; if (trunk && D > 14) emit('blood', {p: e.pos, r: min(.6, D / 160)});
  if (e.life <= 0) { emit('snd', {n: 'crunch', p: e.pos, v: 1}); killH(e, 'tree'); return } const K = e.fallK; e.dz = max(e.dz || 0, min(1.4, D / 40)); if (e.state == 'ok') { fall(e, 'hit'); e.fallK = K } emit('snd', {n: D > 25 ? 'scream' : 'hurt', p: e.pos, id: e.id, v: .9}); if (trunk && D > 28 && random() < .6) breakLimb(e, floor(random() * 4)); if (trunk) treeClear(F, e, n, c);
}
/* nobody ends up in the wood: beside the trunk */
function treeClear(F, e, n, c = 0) { const O = F.B, x = e.pos[0] - O[0], z = e.pos[2] - O[2], la = abs(x * cos(F.y) - z * sin(F.y) - c), k = F.R + (e.mon ? .8 : .38) - la; if (k > 0) { const p = clearOf([e.pos[0] + n[0] * k, e.pos[1] + .3, e.pos[2] + n[1] * k], .3, 1); e.pos[0] = p[0]; e.pos[2] = p[2]; e.pos[1] = max(e.pos[1], terrainH(p[0], p[2])) } }
/* what is light under it breaks: furniture outside, fences, a car's roof; a heavy trunk goes through a house (host) */
function treeSmash(F) {
  const L = treeLine(F, F.h, F.o), d = [sin(F.y), cos(F.y)], by = G.ents.find(q => q.id == F.by), S = new Set(), n = 22; let house = null, last = null;
  for (let i = 0; i <= n; i++) {
    const q = i / n * (L.length - 1), j = min(L.length - 2, floor(q)), p = mix3(L[j][0], L[j + 1][0], q - j), r = lerp(L[j][1], L[j + 1][1], q - j); if (r < .05) break;
    for (const P of [...propsAt(p[0], p[2])]) if (!S.has(P) && BREAKS[P.k] && P.y > p[1] - 3 && smashGap(P, p[0], P.y + .5, p[2], 9) < r + .15) { S.add(P); smashHurt(P, 40 * r, d[0], d[1], 3, by && by.mon ? by : null) }
    if (r > .1) { const f = {pos: [p[0], p[1], p[2]], id: 0}; carBlow(f, p, r + .2, 9, d[0], d[1], 3) }
    const s = structAt(p[0], p[2]), B = s && HOUSE[s.t]; if (!B || F.R < .15) { last = null; continue } const [u, w] = toLoc(s, p[0], p[2]), in_ = abs(u) < B.w && abs(w) < B.l; if (!in_ && !(last && last[0] === s)) { last = [s, p]; continue }
    house = s; if (last && last[0] === s) { const h = wallMet(last[1], p); if (h) wallHurt(null, h, 99, d[0], d[1], 4) } if (in_ && !roofOpen(s, u, w)) roofBreak(s, u, w, null); last = [s, p];
  }
  if (house) { const W = wallOf(house); if (W) W.hvy = (W.hvy || 0) + min(.4, F.R * F.t.H * .035); downCheck(house, by && by.mon ? by.id : 0) }
  /* and the low branches of the trees it brushes past */
  let m = 0; for (let i = 1; i < L.length && m < 5; i++) for (const b of branchesNear(L[i][0], 1.7)) if (m < 5 && b.tree && !treeGone(b.tree)) { m++; const [x, z] = b.id.split('_').map(v => v / 20); emit('rk', {x, z}); takeRock(x, z) }
}
/* it lies: a log from now on */
function treeLies(F, quiet) {
  if (F.st > 1) return; F.st = 2; F.quiet = quiet; const L = treeLine(F, F.h, F.o), t = F.t; F.logs = []; let i = 0; const S_ = TREES[t.sp], crown = !S_.dead && !(S_.f && SEA.n == WINTER);/* (nobody sees through green boughs) */
  /* straight pieces, each as thick as the trunk is there; the thin top is only twigs */
  while (i < L.length - 1 && L[i][1] > .062) { let j = i + 1; while (j < L.length - 1 && L[j][1] > L[i][1] * .74 && dist(L[i][0], L[j][0]) < 6) j++; const a = L[i][0], b = L[j][0], l = hypot(b[0] - a[0], b[2] - a[2]); if (l > .3) F.logs.push({x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, l, r: L[i][1], yaw: atan2(b[0] - a[0], b[2] - a[2]), a: [...a], b: [...b], fe: 1, cw: crown && i >= L.length * .4 ? .8 : 0}); i = j }
  /* and the stump is something to step up on */
  { const r = F.R * 1.05, y = F.B[1] - r, [x, , z] = F.B; natSolid({x, z, l: r, r, yaw: 0, a: [x, y, z - r * .5], b: [x, y, z + r * .5], fe: 1, sb: 1}, 1) }
  for (const l of F.logs) { natSolid(l, 1); bakeDirty(l.x, l.z) } bakeDirty(t.x, t.z); WIL.gone = -1;
  if (!quiet) treeLandFx(F, L); if (!G.host || quiet) return;
  const E = L[L.length - 1][0]; noiseMade([t.x, t.y + 1, t.z], 170, 'steps', {g: 'treef' + F.key, by: F.by}); if (WIL.s) WIL.q.push({p: mix3(F.B, E, .5), r: 110});
  /* who had just stepped there anyway stands beside it, not in it */
  for (const e of G.ents) if (!e.out && alive(e)) for (const l of F.logs) if (spSeg(l, e.pos[0], e.pos[2]) < l.r * .95 && e.pos[1] < lerp(l.a[1], l.b[1], .5) + l.r * .4) { const c = ((l.a[0] + l.b[0]) / 2 - F.B[0]) * cos(F.y) - ((l.a[2] + l.b[2]) / 2 - F.B[2]) * sin(F.y), s = (e.pos[0] - F.B[0]) * cos(F.y) - (e.pos[2] - F.B[2]) * sin(F.y) < c ? -1 : 1; treeClear(F, e, [cos(F.y) * s, -sin(F.y) * s], c); break }
  for (const e of G.ents) if (e.ai) { e.ai.stT = 0; if (e.ai.pt) e.ai.pt = null }
  treesLimit();
}
/* so many lie about; past that the oldest goes, where nobody is near to see it */
function treesLimit() { const T = TREEF, L = [...T.fell.values()].filter(F => F.st == 2); if (L.length <= T.max) return; for (const F of L) if (!G.ents.some(e => !e.out && dist2(e.pos, F.B) < 60)) { const e = {k: 'x', i: F.t.i, j: F.t.j}; treeClean(e); emit('tree', e); return } }
function treeClean(v) { const F = treesOf().fell.get(v.i + '_' + v.j); if (!F || F.st > 2) return; F.st = 3; treeFineFree(F); for (const l of F.logs || []) { for (const c of RCHUNK.values()) { const i = c.ends.indexOf(l); if (i >= 0) c.ends.splice(i, 1) } for (const c of chunks.values()) if (c.clogs) c.clogs = c.clogs.filter(o => o !== l); bakeDirty(l.x, l.z) } F.logs = [] }

/* does a trunk that lies there hide b from a? (20-world rayTree) */
function treeHides(a, b) {
  if (TREEF.of !== PROPS || !TREEF.fell.size) return false; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], D2 = dx * dx + dz * dz || 1e-6;
  for (const F of TREEF.fell.values()) { if (F.st != 2) continue; const q = clamp(((F.B[0] - a[0]) * dx + (F.B[2] - a[2]) * dz) / D2); if (hypot(a[0] + dx * q - F.B[0], a[2] + dz * q - F.B[2]) > F.t.H + 2) continue;
    for (const l of F.logs) { const lx = l.b[0] - l.a[0], lz = l.b[2] - l.a[2], den = dx * lz - dz * lx; if (abs(den) < 1e-6) continue; const ex = l.a[0] - a[0], ez = l.a[2] - a[2], u = (ex * lz - ez * lx) / den, v = (ex * dz - ez * dx) / den; if (u < .02 || u > .98 || v < 0 || v > 1) continue; const h = a[1] + dy * u - lerp(l.a[1], l.b[1], v); if (h < max(l.r * .92, l.cw) && h > -l.r - .3/* (grass and twigs close the gap under it) */) return true } }
  return false;
}
/* the creature that fell out of its tree (host) */
function treeDrop(m) { const o = m.trF; if (!o) return; if (G.t > o.t || m.state == 'dead' || m.state == 'tree') { m.trF = null; return } if (!m.ground) return; m.trF = null; const by = G.ents.find(q => q.id == o.by); hurtMon(m, clamp(o.h * 13, 20, 170), by && !by.mon ? by : null, 'throw'); if (alive(m) && m.state == 'ok') { m.anim = null; m.charge = 0; m.fallK = [m.vel[0] * .3, .2, m.vel[2] * .3]; setState(m, 'down'); m.deadDir = 1; m.downT = 2.4 } }

/* ---------- the dead trees that lean over the water (22c): cut, or beaten by the creature; no push takes them down any more ---------- */
function snagFront(e, reach) { const f = dirOf(e.mon ? e.yaw : aimYaw(e)); for (const N of NATS) if (N.k == 'snag' && !N.st) { const dx = N.x - e.pos[0], dz = N.z - e.pos[2], l = hypot(dx, dz) || 1; if (l - N.r < reach && abs(N.y - e.pos[1]) < 1.6 && (dx * f[0] + dz * f[2]) / l > .55) return N } return null }
function snagHurt(N, q) { if (N.st) return; N.pu = (N.pu || 0) + q; N.cd = r2(min(1, N.pu)); emit('snag', {i: N.id, p: N.pu > .7 ? 2 : 1, c: N.cd}); emit('snd', {n: 'chop', p: [N.x, N.y + 1, N.z], v: 1}); noiseMade([N.x, N.y + 1, N.z], 80, 'steps', {g: 'snag' + N.id}); if (N.pu >= 1) { emit('snag', {i: N.id}); natGo(N) } }

/* ---------- into the rest of the game ---------- */
const treesPack = () => { const T = TREEF; return T.of !== PROPS ? [] : [...[...T.cut.values()].map(c => [c.t.i, c.t.j, c.a, c.d]), ...[...T.fell.values()].map(F => [F.t.i, F.t.j, F.y, F.t0, F.h, F.w0, F.l || 0, F.st == 3 ? 1 : 0, r2(F.ca)])] };
function treesUnpack(L) {
  for (const q of L || []) { if (q.length < 6) treeCutIs({i: q[0], j: q[1], a: q[2], d: q[3]}); else { const [i, j, y, t, h, w, l, x, ca] = q; if (treesOf().fell.has(i + '_' + j)) { if (x) treeClean({i, j}); continue } treeCutIs({i, j, a: ca, d: .9}); treeGoes({i, j, y, t, h, w, l}); if (x) treeClean({i, j}) } }
}
{ const f = spansPack; spansPack = () => { const o = f(), L = treesPack(), N = NATS.filter(N => N.k == 'snag' && !N.st && N.cd).map(N => [N.id, N.cd]); if (L.length || N.length) { if (o[4] === undefined) o[4] = 0; o[5] = L; if (N.length) o[6] = N } return o } }
{ const f = spansUnpack; spansUnpack = X => { f(X); treesUnpack(X && X[5]); for (const [i, c] of X && X[6] || []) if (NATS[i]) NATS[i].cd = NATS[i].pu = c } }
{ const f = fxHook; fxHook = e => { if (e.type == 'tree') { if (e.k == 's') return treeShakeFx(e); if (e.k == 'c') { if (!G.host) treeCutIs(e); treeCutFx(e) } else if (!G.host) e.k == 'f' ? treeGoes(e) : treeClean(e); return } return f(e) } }
{ const f = simStep; simStep = (dt, I) => { f(dt, I); fenced('trees fall', treeStep) } }
{ const f = spansFx; spansFx = dt => { f(dt); if (!G.host) treeStep(); fenced('trees', treesFx, dt) } }
{ const f = monsterStep; monsterStep = (m, I, dt) => { f(m, I, dt); treeDrop(m); const L = m.trL; if (L && hypot(m.pos[0] - L[0], m.pos[2] - L[1]) > 3) L[2] = 1 } }

/* ---------- a creature up in a tree that is being cut (messages 384: nowhere to hide) ---------- */
const treeMine = m => m.state == 'tree' && m.tree && !m.tree.wl;
/* the computer's: it hears and feels it, looks down at them, and most times leaves in time: over to another trunk, or down on whoever chops */
function treeNerve(m, A, I) {
  if (!treeMine(m)) { A.tn_ = null; return } let c = null, fall = 0; for (const o of TREEF.cut.values()) if (abs(o.t.x - m.tree.x) < .02 && abs(o.t.z - m.tree.z) < .02) c = o; for (const F of TREEF.fell.values()) if (F.st == 1 && abs(F.t.x - m.tree.x) < .02 && abs(F.t.z - m.tree.z) < .02) fall = 1; if (!c && !fall) { A.tn_ = null; return }
  const N = A.tn_ || (A.tn_ = {at: .25 + r01() * .95, d0: c ? c.d : 0, to: null}); if (!fall && c.d - N.d0 < N.at * (1 - N.d0)) return;
  if (!N.to) { let b = null, bs = 1e9; for (let k = 0; k < 16; k++) { const a = r01() * TAU, R = 6 + r01() * 8; treesNear(m.pos[0] + sin(a) * R, m.pos[2] + cos(a) * R, q => { const D = hypot(q.x - m.pos[0], q.z - m.pos[2]); if (q.H < 11 || q.r < .2 || D < 4.5 || D > 14 || abs(q.x - m.tree.x) + abs(q.z - m.tree.z) < .1) return; const s = abs(D - 8) + r01() * 3; if (s < bs) { bs = s; b = q } }) }
    const h = hunters().filter(alive).sort((a, b) => dist2(a.pos, m.pos) - dist2(b.pos, m.pos))[0]; N.b = b && r01() < .65 ? b : null; const B = N.b && trunkOf(N.b); N.to = B ? trunkAt(B, min(B.top - .5, trunkAtY(B, m.pos[1] - 1.5))).c : h ? [...h.pos] : add(m.pos, [6, -4, 0]); N.t = G.t }
  const x = N.to[0] - m.pos[0], z = N.to[2] - m.pos[2]; I.fw = I.sd = I.atk = I.crouch = 0; I.yaw = A.wy = atan2(x, z); I.pitch = A.wp = N.b ? .12 : -.1; if (G.t - N.t > .25) { I.jump = 1; if (N.b) { A.hop = G.t + 2; A.ct = N.b; A.up = .2 } else { A.mode = 'strike'; A.mt = 0; A.pl = G.t } A.tn_ = null }
}
{ const f = monAI; monAI = (m, A, I, dt) => { f(m, A, I, dt); if (treeMine(m)) treeNerve(m, A, I) } }

/* Hunt: the computer's people and a creature in a tree. Guns are 50-ai's own (they shoot it); an axe goes to the trunk; everybody else keeps out of the way of its fall */
function huntTree(e, A, I) {
  if (!modeOf().howl || e.state != 'ok' || bleeding(e) || e.use || e.act || e.wsw || e.tool && e.tool.ammo > 0 || e.fh) return false; const T_ = A.tm && G.ents.find(m => m.id == A.tm.id);
  if (!(A.tmN > G.t)) { A.tmN = G.t + .35; for (const m of monsters()) if (alive(m) && treeMine(m) && dist2(m.pos, e.pos) < 50) { const c = [...TREEF.cut.values()].some(o => abs(o.t.x - m.tree.x) + abs(o.t.z - m.tree.z) < .05 && G.t - o.at < 6); if (c || canSee(e, m) || A.threat && A.threat.id == m.id && G.t - A.threat.t < 3) A.tm = {id: m.id, t: G.t} } }
  if (!T_ || !alive(T_) || !treeMine(T_) || G.t - A.tm.t > 15) return false; const t = T_.tree, L = hunters().filter(h => h !== e && alive(h) && h.state == 'ok' && h.tool && h.tool.k == 'axe' && hypot(h.pos[0] - t.x, h.pos[2] - t.z) < 3), d = hypot(e.pos[0] - t.x, e.pos[2] - t.z); A.hide = 0; A.wp = .5;
  if (e.tool && e.tool.k == 'axe') {
    /* room for each round the trunk, all from the same half, so that nobody stands where it comes down */
    if (L.length > 3) return false; const base = L.length ? atan2(L[0].pos[0] - t.x, L[0].pos[2] - t.z) : atan2(e.pos[0] - t.x, e.pos[2] - t.z), k = L.filter(h => h.id < e.id).length, a = L.length ? A.tma ?? (A.tma = base + [0, 1, -1, 1.7][min(3, max(1, L.length))]) : (A.tma = base), S_ = [t.x + sin(a) * (t.r + .68), t.y, t.z + cos(a) * (t.r + .68)]; A.why = 'chop';
    if (d > t.r + 1.15 || dist2(S_, e.pos) > .9 && d > t.r + .95) { go(e, I, d > 4 ? [t.x + sin(a) * 2, t.y, t.z + cos(a) * 2] : S_, d > 9 && e.en > 30 ? 1 : 0, .35); if (d < 2.4) { const x = S_[0] - e.pos[0], z = S_[2] - e.pos[2], l = hypot(x, z) || 1; I.mx = x / l * .7; I.mz = z / l * .7 } } else { I.mx = I.mz = 0 }
    A.wy = atan2(t.x - e.pos[0], t.z - e.pos[2]); A.wp = -.1; if (d < t.r + 1.2 && abs(wrapA(A.wy - I.yaw)) < .35 && e.en > 14) I.atk = 1; return true;
  }
  A.tma = null; /* behind those who chop, else a good way off, and looking up */
  const b = L[0] ? atan2(L[0].pos[0] - t.x, L[0].pos[2] - t.z) + (e.id % 2 ? .5 : -.5) : atan2(e.pos[0] - t.x, e.pos[2] - t.z), R = 9.5, P = [t.x + sin(b) * R, t.y, t.z + cos(b) * R]; A.why = 'clear'; if (dist2(P, e.pos) > 2) go(e, I, P, dist2(P, e.pos) > 12 && e.en > 30 ? 1 : 0, 1); A.wy = atan2(t.x - e.pos[0], t.z - e.pos[2]);
  if (e.tool && e.tool.k == 'rock' && d < 14 && canSee(e, T_)) { const h = T_.pos[1] + 1.5 - e.pos[1] - 1.5; A.wp = atan2(h, d) + d * .022; if (abs(wrapA(A.wy - I.yaw)) < .1) I.thr = 1 } return true;
}
{ const f = humAI; humAI = (e, A, I, dt) => { if (alive(e) && huntTree(e, A, I)) return; f(e, A, I, dt) } }

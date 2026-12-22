/* ===== Buildings in play: doors, the creature breaking in, wreckage, hiding, dragging furniture (world-buildings.md) =====
   The host's simulation changes a building's state and tells everyone with a 'bd' event; every client plays the
   splinters, dust, glass and falling boards itself. Joiners get the state in the full state (70-net, BD). */

/* --- doors: v 1 open, 0 shut (the leaf swings there in bldFx; the way is open or shut at once) --- */
function bldDoor(B, i, v) { if (B.st.dr[i] == v) return; B.st.dr[i] = v; bldDirty(B) }
/* --- breaking --- */
function bldBreak(B, i, dir, quiet) {
  const S = B.st, o = B.P.ops[i]; if (!o || S.br[i]) return;
  S.br[i] = 1; S.hp[i] = 0; if (o.t == 'door') { S.dr[i] = 0; S.da[i] = 0 }
  bldDirty(B); if (typeof bakeDirty == 'function') bakeDirty(B.x, B.z);
  if (!quiet) bldBreakFx(B, o, dir);
}
function bldRoofBreak(B, i, quiet) {
  const S = B.st; if (S.rf[i]) return;
  S.rf[i] = 1; S.rhp[i] = 0; bldDirty(B); if (typeof bakeDirty == 'function') bakeDirty(B.x, B.z);
  if (!quiet) bldRoofFx(B, B.P.rf[i]);
}
function furBreak(f, dir, quiet) {
  if (f.br) return;
  f.br = 1; f.hp = 0; bldDirty(f.B);
  for (const e of G.ents || []) if (e.hide && e.hide.f === f) bldUnhide(e, 1);
  if (!quiet) furBreakFx(f, dir);
}
/* --- wreckage: boards that fly, tumble and stay where they land; splinters and dust --- */
const BDEB = {max: 260};
function bldDebris(B, p, v, s, lay) {
  if (!B) return;
  const d = {p: [...p], v: [...v], s, a: [random() * TAU, (random() - .5) * 2, (random() - .5) * 2], w: [(random() - .5) * 9, (random() - .5) * 9, (random() - .5) * 9], rest: 0, sd: random(), q: [0, 0, 0, 1], m: lay ? MS['bdeb' + lay] : null};
  d.q = m3q(rotYXZ(...d.a));
  B.deb.push(d);
  let n = 0; for (const b of BLD.list) n += b.deb.length;
  if (n > BDEB.max) { const old = BLD.list.reduce((a, b) => b.deb.length > a.deb.length ? b : a); old.deb.shift() }
}
function bldFx(dt) {
  clothTick(dt);
  for (const B of BLD.list) {
    /* doors swing to where they are wanted */
    const S = B.st;
    for (const o of B.P.doors) { const t = S.dr[o.id], a = S.da[o.id]; if (a != t) S.da[o.id] = abs(t - a) < .01 ? t : damp(a, t, o.dk == 'slide' ? 3 : 5, dt) }
    if (S.shk) for (const k in S.shk) { S.shk[k] -= dt; if (S.shk[k] <= 0) delete S.shk[k] }
    for (const d of B.deb) {
      if (d.rest) continue;
      d.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * dt;
      for (let k = 0; k < 3; k++) d.a[k] += d.w[k] * dt;
      const h = surf(d.p[0], d.p[2], d.p[1] + .3) + d.s[1] * .5;
      if (d.p[1] < h) {
        d.p[1] = h;
        if (d.v[1] < -2.5) { d.v[1] *= -.25; d.v[0] *= .5; d.v[2] *= .5; d.w = d.w.map(w => w * .4); if (random() < .3) sfx('thud', d.p, .25) }
        else { d.rest = 1; d.a[1] = round(d.a[1] / PI) * PI + (random() - .5) * .15; d.a[2] = round(d.a[2] / PI) * PI + (random() - .5) * .15 }
      }
      d.q = m3q(rotYXZ(...d.a));
    }
  }
}
const splinters = (p, n, c = [.2, .16, .12, 1], sp = 3.5) => { for (let i = 0; i < n; i++) part({p: madd(p, [random() - .5, random() - .5, random() - .5], .4), v: [(random() - .5) * sp, random() * sp * .7, (random() - .5) * sp], g: 9, life: .6 + random() * .8, s: .012 + random() * .03, t: 4, c, gr: .02}) };
const dust = (p, n, r = .6) => { for (let i = 0; i < n; i++) part({p: madd(p, [random() - .5, random() * .5, random() - .5], r * 2), v: [(random() - .5) * .8, .2 + random() * .5, (random() - .5) * .8], g: -.05, life: 1.6 + random() * 1.8, s: .35 + random() * .4, t: 3, c: [.16, .14, .12, .28], gr: .6}) };
function bldOpP(B, o, y) { const W = B.P.walls[o.wi], [x, z] = bW(B, o.p[0], o.p[1]); return [x, B.y + y, z] }
function bldBreakFx(B, o, dir) {
  const W = B.P.walls[o.wi], P = B.P, mid = (min(o.ty, 2.4) + (o.t == 'win' ? o.y0 : 0)) / 2, c = bldOpP(B, o, mid);
  /* which way the wreckage goes: the way the blow went, else into the room */
  const n = bDir(B, W.n), into = dir ? norm([dir[0], 0, dir[2]]) : [-n[0], 0, -n[1]], wd = bDir(B, W.d);
  const lay = P.mat == 'stone' ? 'S' : P.mat == 'metal' ? 'M' : '';
  const k = o.t == 'win' ? 5 : 12;
  for (let i = 0; i < k; i++) {
    const s = (random() - .5) * 2 * o.tw, y = (o.t == 'win' ? o.y0 : .2) + random() * (min(o.ty, 2.4) - (o.t == 'win' ? o.y0 : .2));
    const p = [c[0] + wd[0] * s, B.y + y, c[2] + wd[1] * s], sp = 3 + random() * 4;
    bldDebris(B, p, [into[0] * sp + (random() - .5) * 2, 1 + random() * 2.5, into[2] * sp + (random() - .5) * 2], lay == 'S' ? [.3, .22, .25] : [.18 + random() * .12, .025, .5 + random() * .7], lay);
  }
  splinters(c, o.t == 'win' ? 20 : 40); dust(c, P.mat == 'stone' ? 10 : 5, .7);
  if (o.t == 'win' && !o.glassless && !o.board) { for (let i = 0; i < 26; i++) part({p: madd(c, [random() - .5, random() - .5, random() - .5], .5), v: [into[0] * 4 + (random() - .5) * 3, random() * 2.5, into[2] * 4 + (random() - .5) * 3], g: 9, life: .7 + random() * .6, s: .02 + random() * .03, t: 4, c: [.45, .5, .55, .85], gr: .02}); sfx('glass', c, 1) }
  sfx('splinter', c, 1); sfx('crunch', c, .6);
}
function bldRoofFx(B, q) {
  const [x, z] = bW(B, q.u, q.w), y = B.y + (bldRoofY({P: B.P, st: {rf: []}}, q.u, q.w, 0) ?? B.P.h);
  for (let i = 0; i < 8; i++) { const [px, pz] = bW(B, q.u + (random() - .5) * q.hu * 2, q.w + (random() - .5) * q.hw * 2); bldDebris(B, [px, y - .2, pz], [(random() - .5) * 2, -1 - random() * 2, (random() - .5) * 2], [.2 + random() * .15, .025, .5 + random() * .6], B.P.rmat == 'tin' ? 'M' : '') }
  splinters([x, y, z], 40); dust([x, y - .8, z], 14, q.hu); sfx('splinter', [x, y, z], 1); sfx('crunch', [x, y, z], .8);
}
function furBreakFx(f, dir) {
  const p = [f.x, f.y + .5, f.z], d = dir || [0, 0, 0];
  for (let i = 0; i < 5; i++) bldDebris(f.B, add(p, [(random() - .5) * .8, random() * .6, (random() - .5) * .8]), [d[0] * 3 + (random() - .5) * 3, 1 + random() * 2, d[2] * 3 + (random() - .5) * 3], [.06 + random() * .1, .04, .4 + random() * .5], f.T.wl == MAT.METAL || f.T.wl == MAT.IRON ? 'M' : '');
  splinters(p, 30, f.T.wl == MAT.HAY ? [.4, .33, .15, 1] : undefined); dust(p, 4, .5);
  sfx(f.T.wl == MAT.METAL || f.T.wl == MAT.IRON ? 'clang' : f.T.wl == MAT.HAY ? 'rip' : 'splinter', p, 1);
}

/* how high above its feet the creature's claws reach someone: rearing up, it drags people down off a hunting stand,
   a porch roof or a car (nowhere up a few metres is safe); otherwise its usual reach (40-sim strike, 46 monTarget) */
const monUp = h => h.ground && h.state != 'tree' && h.pos[1] - terrainH(h.pos[0], h.pos[2]) > 1.8 ? 4.1 : 2.6;
/* --- the creature's blows ---
   A blow that has nobody to land on (or a wall between) goes into what is in front of it: a door, a window, a
   weak spot, a piece of furniture, the roof under its feet. pw: how hard (a claw 1, a boulder 2) */
function bldWall(m, H) { return bldRay(add(m.pos, [0, 1.5, 0]), add(H.pos, [0, H.prone || H.hide ? .3 : 1, 0]), 0) != null }
function bldTarget(m, reach = 1.5) {
  const f = dirOf(m.yaw), F = [m.pos[0] + f[0] * 1.25, m.pos[1] + 1.2, m.pos[2] + f[2] * 1.25];
  let best = null, bd = reach;
  for (const B of bldsAt(m.pos[0], m.pos[2])) {
    const P = B.P, S = B.st, [u, w] = bL(B, F[0], F[2]), y = F[1] - B.y;
    if (abs(u) > B.R + 2 || abs(w) > B.R + 2) continue;
    for (const o of P.br) {
      if (S.br[o.id]) continue;
      const W = P.walls[o.wi], c = (u - W.a[0]) * W.d[0] + (w - W.a[1]) * W.d[1], nn = (u - W.a[0]) * W.n[0] + (w - W.a[1]) * W.n[1];
      const y0 = o.t == 'win' ? o.y0 : 0, y1 = o.t == 'weak' ? o.y1 : o.y1;
      const dc = max(0, abs(c - o.c) - o.hw), dy = max(0, y0 - y, y - y1 - .3), d = hypot(dc, nn, dy * .6);
      if (d < bd) { bd = d; best = {B, k: 'op', i: o.id} }
    }
    /* the roof under its feet */
    if (m.pos[1] > B.y + P.h - .4) P.rf.forEach((q, i) => {
      if (S.rf[i]) return; const [mu, mw] = bL(B, m.pos[0], m.pos[2]), d = max(0, abs(mu - q.u) - q.hu) + max(0, abs(mw - q.w) - q.hw);
      if (d < bd) { bd = d; best = {B, k: 'rf', i} }
    });
    for (const fu of B.fur) {
      if (fu.br || !fu.hp) continue;
      const [a, b] = fL(fu, F[0], F[2]), bx = fu.T.box[0], d = hypot(max(0, abs(a - bx[0]) - bx[2]), max(0, abs(b - bx[1]) - bx[3]), max(0, (fu.y + .2 - B.y) - y - 1.2));
      if (d < bd) { bd = d; best = {B, k: 'fu', i: fu.id} }
    }
  }
  return best;
}
function bldStrike(m, pw = 1) {
  const T = bldTarget(m, pw > 1 ? 1.9 : 1.5); if (!T) return clSlash(m);
  const {B} = T, S = B.st, f = dirOf(m.yaw);
  const hp = T.k == 'op' ? (S.hp[T.i] -= pw) : T.k == 'rf' ? (S.rhp[T.i] -= pw) : (B.fur[T.i].hp -= pw);
  emit('bd', {k: 'hit', b: B.id, t: T.k, i: T.i, d: [f[0], 0, f[2]], br: hp <= 0 ? 1 : 0});
  m.ate = G.t;
  return true;
}
/* everyone's view of a 'bd' event */
function bldEv(e) {
  if (e.k == 'cl') { const C = CL.list[e.c]; if (C) clTear(C, e.p, .42); return }   /* cloth torn by the creature (26-cloth) */
  const B = BLD.list[e.b]; if (!B) return;
  const S = B.st, host = G.host;
  if (e.k == 'hit') {
    if (e.t == 'op') { const o = B.P.ops[e.i]; if (e.br) { if (!S.br[e.i]) bldBreak(B, e.i, e.d) } else { (S.shk || (S.shk = {}))[e.i] = .3; const c = bldOpP(B, o, 1.1); splinters(c, 10); sfx(o.t == 'win' && !o.glassless ? 'glass' : 'thud', c, o.t == 'win' ? .45 : 1); sfx('knock', c, .9); if (o.t == 'win' && !o.board && !o.glassless) S.crk = (S.crk || 0) | 1 << e.i } }
    else if (e.t == 'rf') { if (e.br) bldRoofBreak(B, e.i); else { const q = B.P.rf[e.i], [x, z] = bW(B, q.u, q.w); splinters([x, B.y + B.P.h, z], 12); sfx('creak', [x, B.y + B.P.h, z], 1); sfx('thud', [x, B.y + B.P.h, z], .8) } }
    else { const f = B.fur[e.i]; if (!f) return; if (e.br) furBreak(f, e.d); else { f.shk = .3; splinters([f.x, f.y + .6, f.z], 10); sfx('thud', [f.x, f.y + .5, f.z], 1) } }
    return;
  }
  if (e.k == 'dr') { bldDoor(B, e.i, e.v); sfx('door', bldOpP(B, B.P.ops[e.i], 1), 1); if (!e.v) setTimeout(() => sfx('knock', bldOpP(B, B.P.ops[e.i], 1), .5), 350) }
  if (e.k == 'fm' && !host) { const f = B.fur[e.i]; if (f) { furMoveTo(f, e.x, e.z, e.y); bldDirty(B) } }
  if (e.k == 'hd' && !host) { const h = G.ents.find(x => x.id == e.id); if (h) h.hide = e.s ? bldSpotOf(e.s) : null }
}

/* --- hiding places ---
   indoors: under beds, tables and desks, in wardrobes, lockers, closets and the confessional, behind pews and bales.
   Outdoors (22-props, hide): hollow logs, small caves, rock overhangs, thickets, outhouses, under a trailer or porch.
   s: a spot's key, so the same one can be named over the network */
function bldHideSpots(x, z, r) {
  const out = [];
  for (const B of bldsAt(x, z)) {
    if (hypot(B.x - x, B.z - z) > B.R + r) continue;
    for (const h of furHides(B)) { h.s = 'f' + B.id + '.' + h.f.id; out.push(h) }
    /* under a trailer (it stands on blocks), under a high porch */
    const P = B.P;
    if (P.k == 'trailer') for (const w of [-2.2, 1.4]) { const sd = P.stoop.s == 'r' ? -1 : 1, [px, pz] = bW(B, sd * (P.w - .55), w); out.push({B, p: [px, terrainH(px, pz) + .02, pz], yaw: B.yaw + (sd > 0 ? -PI / 2 : PI / 2), pose: 'prone', cov: .82, k: 'trailer', s: 'u' + B.id + '.' + w, under: 1}) }
    /* under a porch on posts, wherever the ground falls away enough under it to crawl in (a cabin on a slope) */
    if (P.porch && P.porch.mat != 'stone') for (const u of [P.w * .5, -P.w * .5]) { const [px, pz] = bW(B, u, P.l + P.porch.d * .5); if (B.y + P.fl - terrainH(px, pz) < .4) continue; out.push({B, p: [px, terrainH(px, pz) + .02, pz], yaw: B.yaw, pose: 'prone', cov: .8, k: 'porch', s: 'p' + B.id + (u < 0 ? 'l' : ''), under: 1}) }
  }
  if (typeof propHides == 'function') for (const h of propHides(x, z, r)) out.push(h);
  return out.filter(h => hypot(h.p[0] - x, h.p[2] - z) < r);
}
function bldSpotOf(s) { const c = s[0]; if (c == 'o' || c == 't' || c == 'c') return propSpotOf(s); const b = parseInt(s.slice(1)); const B = BLD.list[b]; return B && bldHideSpots(B.x, B.z, B.R + 2).find(h => h.s == s) || null }
const HIDE_TXT = {bed: 'Hide under the bed', bunk: 'Hide under the bunk', table: 'Crawl under the table', tablec: 'Hide under the table', desk: 'Crawl under the desk', bench: 'Crawl under the workbench', wagon: 'Crawl under the cart', pew: 'Lie down behind the pew',
  hlog: 'Crawl into the hollow log', ditch: 'Lie down in the ditch', outhouse: 'Hide in the outhouse', shelter: 'Crawl under the rock', thicket: 'Crawl into the thicket', tent: 'Crawl into the tent',
  wardrobe: 'Hide in the wardrobe', locker: 'Hide in the locker', closet: 'Hide in the closet', confess: 'Hide in the confessional', trailer: 'Crawl under the trailer', porch: 'Crawl under the porch'};
/* is someone free to tuck in there now? (one person a spot) */
const spotFree = (h, e) => !G.ents.some(x => x !== e && x.hide && x.hide.s == h.s);
function bldHideFor(e) {
  if (e.state != 'ok' || e.drag) return null;
  const f = dirOf(e.look); let best = null, bd = 1.5;
  for (const h of bldHideSpots(e.pos[0], e.pos[2], 2.2)) {
    const v = sub(h.p, e.pos), d = hypot(v[0], v[2]); if (abs(v[1]) > 1.1 || !spotFree(h, e)) continue;
    const s = d - (d > .4 ? (v[0] * f[0] + v[2] * f[2]) / d * .5 : .5);
    if (s < bd) { bd = s; best = h }
  }
  return best;
}
function bldHide(e, h) {
  e.hide = {...h, t: G.t, f: h.f || null}; e.seat = null; e.crouch = h.pose == 'crouch'; e.prone = h.pose == 'prone';
  e.pos = [...h.p]; e.vel = [0, 0, 0];
  emit('bd', {k: 'hd', b: h.B ? h.B.id : -1, id: e.id, s: h.s});
  emit('snd', {n: h.pose == 'stand' ? 'creak' : 'cloth', p: e.pos});
}
function bldUnhide(e, forced) {
  const h = e.hide; if (!h) return; e.hide = null;
  /* out the way you went in: in front of the piece */
  const out = madd(h.p, dirOf(h.yaw), h.out ?? (h.pose == 'stand' ? .75 : h.under ? .9 : .7));
  out[1] = surf(out[0], out[2], out[1] + 1);
  const p = [...out]; collide(p, .3); e.pos = p;
  if (forced && h.pose == 'prone') e.prone = true;
  emit('bd', {k: 'hd', b: h.B ? h.B.id : -1, id: e.id, s: null});
  if (h.pose == 'stand') emit('snd', {n: 'door', p: e.pos, v: .6});
}

/* your view while tucked in: from inside the piece, a little back from its opening, at the height you are lying or
   crouching, looking where you look but only as far round as the opening lets you see (85-fx camFor); the piece's
   own frame (doors, the underside of a bed, leaves, rock) is drawn over the view by 43c-hide-view */
function bldHideCam(e, D) {
  const h = e.hide, out = h.out ?? (h.pose == 'stand' ? .75 : h.under ? .9 : .7), f = dirOf(h.yaw);
  const o = madd(h.p, f, out * (h.pose == 'stand' ? .4 : h.k == 'thicket' ? 0 : .2)); o[1] = h.p[1] + (h.pose == 'prone' ? .22 : h.pose == 'crouch' ? .72 : 1.5);
  return [o, hvClampDir(h, D)];
}
/* --- E near a building: doors, hiding, dragging --- */
function bldInteract(e) {
  if (e.mon) return null;
  if (e.hide) return {a: 'bunhide', t: .25, s: 'Come out'};
  if (e.drag) return {a: 'bdrag', t: 0.01, s: 'Let go of the ' + furName(e.drag.f)};
  const h = bldHideFor(e); if (h) return {a: 'bhide', h, t: .55, s: HIDE_TXT[h.k] || 'Hide here', p: h.p};
  const d = bldDoorFor(e); if (d) return {a: 'bdoor', d, t: .18, s: d.B.st.dr[d.o.id] > .5 ? 'Close the door' : 'Open the door', p: d.c};
  const f = bldDragFor(e); if (f) return {a: 'bdrag', f, t: .3, s: 'Drag the ' + furName(f), p: [f.x, f.y + .6, f.z]};
  return null;
}
const furName = f => ({tablec: 'table', confess: 'confessional', bunk: 'bunk bed'})[f.k] || f.k;
function bldDoorFor(e) {
  const f = dirOf(e.look); let best = null, bd = 1.7;
  for (const B of bldsAt(e.pos[0], e.pos[2])) for (const o of B.P.doors) {
    if (B.st.br[o.id]) continue;
    const c = bldOpP(B, o, 1), v = sub(c, e.pos), d = hypot(v[0], v[2]); if (abs(v[1] - 1) > 1.3) continue;
    const fc = d < .3 ? 1 : (v[0] * f[0] + v[2] * f[2]) / d; if (fc < .2) continue;
    if (d - fc * .3 < bd) { bd = d - fc * .3; best = {B, o, c} }
  }
  return best;
}
function bldDragFor(e) {
  const f = dirOf(e.look); let best = null, bd = 1.0;
  const B = bldNear(e.pos[0], e.pos[2], .5); if (!B) return null;
  for (const fu of B.fur) {
    if (!fu.T.mv || fu.br || G.ents.some(x => x.hide && x.hide.f === fu)) continue;
    const [a, b] = fL(fu, e.pos[0], e.pos[2]), bx = fu.T.box[0], d = hypot(max(0, abs(a - bx[0]) - bx[2]), max(0, abs(b - bx[1]) - bx[3]));
    const v = [fu.x - e.pos[0], fu.z - e.pos[2]], fc = (v[0] * f[0] + v[1] * f[2]) / (hypot(...v) || 1);
    if (fc > .3 && d < bd) { bd = d; best = fu }
  }
  return best;
}
function bldUse(e, x) {
  if (x.a == 'bunhide') bldUnhide(e);
  else if (x.a == 'bhide') { if (spotFree(x.h, e)) bldHide(e, x.h) }
  else if (x.a == 'bdoor') { const {B, o} = x.d, v = B.st.dr[o.id] > .5 ? 0 : 1; bldDoor(B, o.id, v); emit('bd', {k: 'dr', b: B.id, i: o.id, v}) }
  else if (x.a == 'bdrag') {
    if (e.drag) { e.drag = null; return }
    const f = x.f, [a, b] = fL(f, e.pos[0], e.pos[2]);
    e.drag = {f, a, b, d: hypot(f.x - e.pos[0], f.z - e.pos[2]), dy: wrapA(f.yaw - e.yaw)};
    emit('snd', {n: 'creak', p: e.pos});
  }
}
/* the piece follows the one dragging it, scraping along the floor; walls stop it */
function bldDragStep(e, dt) {
  const D = e.drag, f = D.f, B = f.B;
  if (e.state != 'ok' || f.br || !alive(e)) { e.drag = null; return }
  const dir = dirOf(e.yaw), t = [e.pos[0] + dir[0] * D.d, e.pos[2] + dir[2] * D.d], yaw = e.yaw + D.dy;
  const dx = t[0] - f.x, dz = t[1] - f.z, l = hypot(dx, dz);
  if (l > 1.6) { e.drag = null; return }
  const sp = min(l, dt * (f.T.mv > 1 ? 1.1 : 2)), nx = f.x + dx / (l || 1) * sp, nz = f.z + dz / (l || 1) * sp, ny = dampA(f.yaw, yaw, 3, dt);
  const ox = f.x, oz = f.z, oy = f.yaw;
  furMoveTo(f, nx, nz, ny);
  if (!bldFurFits(B, f)) { furMoveTo(f, ox, oz, oy); return }
  if (hypot(f.x - ox, f.z - oz) > .005) {
    bldDirty(B); D.n = (D.n || 0) + dt;
    if (D.n > .45) { D.n = 0; emit('snd', {n: 'bump', p: [f.x, f.y, f.z], v: .7}) }
    D.tx = (D.tx || 0) + dt; if (D.tx > .15) { D.tx = 0; emit('bd', {k: 'fm', b: B.id, i: f.id, x: +f.x.toFixed(2), z: +f.z.toFixed(2), y: +f.yaw.toFixed(3)}) }
  }
}
/* a piece stays inside the walls and off the other pieces */
function bldFurFits(B, f) {
  const bx = f.T.box[0], P = B.P;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) {
    const [x, z] = fW(f, bx[0] + a * bx[2], bx[1] + b * bx[3]), [u, w] = bL(B, x, z);
    if (!bldIn(B, u, w, .02)) return false;
  }
  for (const s of bldPieces(B)) if (s[8] == -1 && s[4] < 1) {
    /* an inner wall: no corner across it */
    const X = s[2] - s[0], Z = s[3] - s[1];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = fW(f, bx[0] + a * bx[2], bx[1] + b * bx[3]), [u, w] = bL(B, x, z), t = clamp(((u - s[0]) * X + (w - s[1]) * Z) / (X * X + Z * Z)); if (hypot(u - s[0] - X * t, w - s[1] - Z * t) < s[7] + .02) return false }
  }
  for (const g of B.fur) if (g !== f && !g.br && hypot(g.x - f.x, g.z - f.z) < .3 + min(bx[2], bx[3]) + min(g.T.box[0][2], g.T.box[0][3])) return false;
  return true;
}

/* --- every step, for everyone (40-sim simStep) --- */
function bldPre(e, I) {
  if (!BLD.list.length) return I;
  if (e.hide) {
    /* tucked in: you can look about, not walk. Pushing to move brings you out */
    if (hypot(I.mx || 0, I.mz || 0) > .5 && !e.ai) { e.hmv = (e.hmv || 0) + 1; if (e.hmv > 8) { bldUnhide(e); e.hmv = 0; return I } } else e.hmv = 0;
    return {...I, mx: 0, mz: 0, jump: 0, jumpHeld: 0, run: 0, dodge: 0, stance: e.hide.pose == 'prone' ? 2 : e.hide.pose == 'crouch' ? 1 : 0};
  }
  /* indoors the creature has to stoop */
  if (e.mon && e.state == 'ok') { const B = bldInside(e.pos); if (B) { const [u, w] = bL(B, e.pos[0], e.pos[2]); if (bldCeil(B, u, w) < 3.3 && !I.crouch) return {...I, crouch: 1} } }
  if (e.drag) return {...I, run: 0, stance: 0};
  return I;
}
function bldPost(e, dt) {
  if (!BLD.list.length) return;
  if (e.hide) {
    if (!alive(e) || e.state == 'held' || e.state == 'down' || e.state == 'dead') { e.hide = null; return }
    e.pos = [...e.hide.p]; e.vel = [0, 0, 0]; e.yaw = e.hide.yaw + PI; e.ground = true;
  }
  if (e.drag) bldDragStep(e, dt);
  /* the creature's weight on a rotten patch of roof: it creaks, then gives */
  if (e.mon && e.ground && G.host) {
    for (const B of bldsAt(e.pos[0], e.pos[2])) {
      const [u, w] = bL(B, e.pos[0], e.pos[2]); if (e.pos[1] < B.y + B.P.h - .3) continue;
      B.P.rf.forEach((q, i) => {
        if (B.st.rf[i] || abs(u - q.u) > q.hu + .3 || abs(w - q.w) > q.hw + .3) return;
        const k = 'rw' + B.id + '.' + i; e[k] = (e[k] || 0) + dt * (e.landed > 6 ? 9 : 1);
        if (e[k] > .25 && !e[k + 'c']) { e[k + 'c'] = 1; emit('bd', {k: 'hit', b: B.id, t: 'rf', i, br: 0}) }
        if (e[k] > 1.1) { B.st.rhp[i] = 0; emit('bd', {k: 'hit', b: B.id, t: 'rf', i, br: 1}) }
      });
    }
  }
}
/* a full state's buildings, applied when joining (70-net) */
function bldFull(L) { for (const B of BLD.list) bldReset(B); bldApply(L) }
/* --- sight (53-sense senseSee): null = no say, else how well v sees h ---
   Walls and shut doors hide people completely (sound still carries: 53-sense hearing). Someone tucked into a
   hiding place is seen only close by, by luck, and less the better the place; a light of their own or moving
   gives them away. */
function bldSee(v, h, d, fc) {
  const eye = add(v.pos, [0, v.mon ? (v.crouch ? 2 : 2.6) : v.crouch ? 1.1 : 1.6, 0]);
  if (h.hide) {
    /* the creature has found them: it knows where they are, whatever is in the way */
    if (v.mon && h.hide.found && G.t - h.hide.found < 12) return 1.2;
    const own = h.lt && h.lt.lit, cov = h.hide.cov * (own ? .35 : 1) * (hypot(h.vel[0], h.vel[2]) > .5 ? .6 : 1);
    /* (a faint glimpse would add up over time to a sure sighting: too faint counts as nothing, like senseSee) */
    /* how close it has to be to make them out at all: right up to a poor hiding place, never into a good one
       (under a bed, in a wardrobe or a hollow log only searching finds them: 50b-bldg-ai) */
    const near = 6 * (1 - cov), wall = bldRay(eye, add(h.pos, [0, h.hide.pose == 'prone' ? .25 : 1.2, 0]), 1) != null && !own;
    const k = wall ? (d < min(1.6, near) && fc > .3 ? .5 : 0) : d < near ? (fc > .3 ? 1.2 : .4) : d < 12 && fc > .3 && cov < .6 ? .5 : 0;
    const v_ = (1 - cov) * k;
    return v_ < .1 ? 0 : v_;
  }
  if (d > 40) return null;
  return bldRay(eye, add(h.pos, [0, h.prone ? .3 : 1.1, 0]), 1) != null && bldRay(eye, add(h.pos, [0, h.prone ? .2 : 1.6, 0]), 1) != null ? 0 : null;
}

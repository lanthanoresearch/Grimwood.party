/* ===== Buildings: plans, placement, state and the solid geometry everyone collides with (world-buildings.md) =====
   Every building is made from a PLAN (one per kind and variant, shared by all buildings of that variant):
   - a footprint (half sizes w across, l deep; the front, with the main door, faces +l), wall height h, roof top;
   - walls: straight runs with openings (doors, windows, weak spots, open frames and gaps);
   - roof spots: holes already open and rotten patches that give way;
   - furniture (25-furn.js) and a porch.
   A BUILDING is a placed plan (position, yaw, floor height) plus its state: which openings are torn open, which
   doors stand open, which roof spots are broken, and its furniture where it has been moved to.
   Nothing gets through a wall. People walk through doors; the creature (radius .8, about 2.5 m crouched) needs an
   opening torn wide and high, so it breaks in: doors, windows and weak spots tear open into a hole it fits through,
   and rotten roof patches give way under it. Every building has at least one such way in (scripts/test-buildings.mjs).
   Coordinates: local (u, w) with the same frame as toW/toLoc in 20-world (yaw about +y, front = +w). */

const BLD = {list: [], grid: new Map(), cell: 12, plans: {}, ver: 0};
/* opening kinds: door (a door in a frame; open, closed or torn out), frame (an open doorway with no door), win
   (a window), weak (rotten boards or a loose wall section: solid until torn), gap (always open: ruins, the barn's
   missing boards) */
const BLD_TORN = {door: 1, frame: 1, win: 1, weak: 1};
/* how many blows each takes from the creature's claws (a boulder counts double) */
const BLD_HP = {door: 3, frame: 2, win: 2, weak: 2, roof: 2};
/* the size of a hole the creature fits through: half width and top (from the floor) */
const BLD_MON = {hw: 1.15, top: 2.55, rad: .65};

/* ---------- plans ---------- */
/* side: f(ront, +w) r(ight, +u) b(ack, -w) l(eft, -u); at: position along the side (u for f/b, w for l/r) */
function bpWalls(P) {
  const {w, l} = P, gab = P.roof == 'gable', shed = P.roof == 'shed';
  /* height of a wall's top at local (u, w): gable ends rise to the ridge, a shed roof slopes front to back */
  const top = (u, z) => gab ? P.h + (P.top - P.h) * max(0, 1 - abs(u) / w) : shed ? lerp(P.h, P.top, (z + l) / (2 * l)) : P.h;
  const W = [[-w, l, w, l, 'f'], [w, l, w, -l, 'r'], [w, -l, -w, -l, 'b'], [-w, -l, -w, l, 'l']];
  P.walls = W.map(([a0, a1, b0, b1, s]) => {
    const len = hypot(b0 - a0, b1 - a1), d = [(b0 - a0) / len, (b1 - a1) / len];
    return {a: [a0, a1], b: [b0, b1], len, d, n: [-d[1], d[0]], s, th: P.th, top, ext: 1, h: P.wh ? P.wh[s] : null};
  });
}
/* an opening on a side: c is its centre along the wall from the wall's start */
function bpOp(P, t, s, at, o = {}) {
  const wi = 'frbl'.indexOf(s), W = P.walls[wi];
  const c = s == 'f' ? at + P.w : s == 'r' ? P.l - at : s == 'b' ? P.w - at : at + P.l;
  const def = {door: {hw: .5, y0: 0, y1: 2.08}, frame: {hw: .5, y0: 0, y1: 2.1}, win: {hw: .45, y0: .95, y1: 1.85}, weak: {hw: .8, y0: 0, y1: 1.6}, gap: {hw: .6, y0: 0, y1: 2}}[t];
  const op = {id: P.ops.length, wi, t, c, ...def, ...o};
  const hc = W.top(...bpAt(W, c));
  op.tw = o.tw ?? max(BLD_MON.hw, op.hw);
  op.ty = o.ty ?? min(hc - .02, max(BLD_MON.top + .05, op.y1));
  op.hp = BLD_HP[t] || 0;
  op.p = bpAt(W, c);
  P.ops.push(op);
  return op;
}
/* an interior wall (a partition) from a to b with its own openings */
function bpInner(P, a, b, h) {
  const len = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  P.walls.push({a, b, len, d, n: [-d[1], d[0]], s: 'i', th: .05, top: () => h, ext: 0, h: null});
  return P.walls.length - 1;
}
function bpInnerOp(P, wi, t, c, o = {}) {
  const W = P.walls[wi], def = {frame: {hw: .48, y0: 0, y1: 2.05}, door: {hw: .48, y0: 0, y1: 2.05}}[t];
  const op = {id: P.ops.length, wi, t, c, ...def, ...o};
  op.tw = o.tw ?? BLD_MON.hw; op.ty = o.ty ?? min(W.top(0, 0) - .02, BLD_MON.top + .05); op.hp = BLD_HP[t] || 0; op.p = bpAt(W, c);
  P.ops.push(op); return op;
}
const bpAt = (W, c) => [W.a[0] + W.d[0] * c, W.a[1] + W.d[1] * c];

/* The kinds. Sizes are half sizes in metres; every room is big enough for the crouching creature once it is in. */
const BKIND = {
  /* a log cabin: front porch, a door, windows, a stone chimney, a bed, a table and chairs, a wardrobe, a stove */
  cabin(v) {
    const P = {k: 'cabin', w: 2.9, l: 3.4, h: 2.7, top: 4.55, roof: 'gable', rmat: 'shingle', mat: 'log', th: .15, fl: .3, ops: [], rf: [], furn: []};
    bpWalls(P);
    const m = v ? -1 : 1;
    bpOp(P, 'door', 'f', -.7 * m, {dk: 'plank'});
    bpOp(P, 'win', 'f', 1.6 * m, {hw: .5});
    bpOp(P, 'win', v ? 'l' : 'r', -.6, {hw: .55});
    bpOp(P, 'win', 'b', -1.1 * m, {hw: .45, board: 1});
    bpOp(P, 'weak', v ? 'r' : 'l', -1.9, {hw: .85, y1: 1.4});            /* rotten bottom logs at the back corner */
    P.rf.push({u: 1.3 * m, w: -1.5, hu: .95, hw: 1.0, open: v ? 1 : 0}); /* a rotten patch (fallen in on variant 1) */
    P.porch = {d: 1.9, mat: 'plank', roof: 1, rail: 1};
    P.chim = {s: v ? 'r' : 'l', at: .4};
    P.line = [[m * (P.w + 2.6), -2.6], [m * (P.w + 2.6), 2.4]];            /* a washing line on the far side from the chimney (26-cloth) */
    P.furn = [['bed', 1.85 * m, -2.25, PI / 2 * m], ['table', -1.45 * m, .55, 0], ['chair', -1.45 * m, 1.35, PI], ['chair', -.6 * m, .6, -PI / 2 * m],
      ['wardrobe', -2.35 * m, -2.55, PI / 2 * m], ['stove', (v ? 2.25 : -2.3), .9 + 0, (v ? -1 : 1) * PI / 2], ['shelf', 2.45 * m, .2, -PI / 2 * m], ['crate', .6 * m, -2.85, .2]];
    return P;
  },
  /* a plank tool shed with a tin roof sloping to the back */
  shed(v) {
    const P = {k: 'shed', w: 1.75, l: 2.25, h: 2.6, top: 3.05, roof: 'shed', rmat: 'tin', mat: 'board', th: .07, fl: .12, ops: [], rf: [], furn: []};
    bpWalls(P);
    bpOp(P, 'door', 'f', 0, {hw: .6, dk: 'plank', y1: 2.15});
    bpOp(P, 'win', v ? 'l' : 'r', .3, {hw: .38, y0: 1.15, y1: 1.75});
    bpOp(P, 'weak', 'b', v ? .5 : -.5, {hw: .9, y1: 1.7});
    P.rf.push({u: v ? -.5 : .5, w: -.6, hu: .85, hw: .8, open: 0});
    P.furn = [['bench', 0, -1.75, 0], ['shelf', v ? 1.45 : -1.45, .4, (v ? -1 : 1) * PI / 2], ['crate', v ? -1.1 : 1.1, 1.2, .3], ['barrel', v ? -1.25 : 1.25, -.6, 0]];
    return P;
  },
  /* a big plank barn: wide sliding doors (open, the creature walks in), a side door, high windows, hay and stalls */
  barn(v) {
    const P = {k: 'barn', w: 4.8, l: 7.0, h: 3.7, top: 7.1, roof: 'gable', rmat: 'tin', mat: 'barn', th: .07, fl: .04, ops: [], rf: [], furn: []};
    bpWalls(P);
    bpOp(P, 'door', 'f', 0, {hw: 1.75, y1: 3.1, dk: 'slide', ty: 3.4});
    bpOp(P, 'door', v ? 'l' : 'r', 2.6, {hw: .5, dk: 'plank'});
    bpOp(P, 'gap', v ? 'r' : 'l', -1.6, {hw: .62, y0: .1, y1: 1.9});      /* missing boards: a person slips through */
    bpOp(P, 'weak', 'b', v ? -2 : 2, {hw: .95, y1: 2.2});
    for (const s of ['l', 'r']) for (const at of [-4.2, 0]) if (!(s == (v ? 'r' : 'l') && at == 0)) bpOp(P, 'win', s, at, {hw: .5, y0: 2.3, y1: 3.1});
    bpOp(P, 'win', 'b', v ? 2 : -2, {hw: .45, y0: 2.3, y1: 3.1});
    P.rf.push({u: 2.2, w: -2.6, hu: 1.1, hw: 1.3, open: 1}, {u: -2.4, w: 1.8, hu: 1.0, hw: 1.2, open: 0});
    P.furn = [['hay', -3.6, -5.4, 0], ['hay', -3.6, -4.1, .1], ['hay', -2.4, -5.5, -.1], ['hay', -3.5, -4.8, 0, 1], ['stall', 3.7, -4.5, -PI / 2], ['stall', 3.7, -1.6, -PI / 2],
      ['bench', -4.2, 1.6, PI / 2], ['chest', -4.15, -.6, PI / 2], ['crate', 2.2, 4.6, .4], ['barrel', 3.9, 5.6, 0], ['wagon', -2.2, 3.6, .15]];
    return P;
  },
  /* a little white chapel: double doors, tall windows, a belfry on the ridge, pews, an altar and a confessional */
  church(v) {
    const P = {k: 'church', w: 3.7, l: 7.4, h: 4.3, top: 8.4, roof: 'gable', rmat: 'shingle', mat: 'clap', paint: 43, th: .12, fl: .45, ops: [], rf: [], furn: []};
    bpWalls(P);
    bpOp(P, 'door', 'f', 0, {hw: .95, y1: 2.6, dk: 'double', ty: 3.2});
    bpOp(P, 'door', 'b', v ? 2.4 : -2.4, {hw: .48, dk: 'plank'});
    for (const s of ['l', 'r']) for (const at of [-4.4, -1.4, 1.6, 4.6]) bpOp(P, 'win', s, at, {hw: .5, y0: 1.25, y1: 3.4, arch: 1, ty: 3.7});
    bpOp(P, 'weak', v ? 'l' : 'r', -6.1, {hw: .9, y1: 1.4, ty: 2.9});
    P.rf.push({u: v ? -1.6 : 1.6, w: -3.2, hu: 1.1, hw: 1.2, open: 1}, {u: v ? 1.8 : -1.8, w: 2.8, hu: 1, hw: 1.1, open: 0});
    P.porch = {d: 1.5, mat: 'stone', roof: 0, rail: 0};
    P.belfry = {w: 5.6};
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P.furn.push(['pew', s * 1.85, 4.8 - i * 1.55, PI]);
    P.furn.push(['altar', 0, -6.1, 0], ['confess', v ? -2.9 : 2.9, -5.6, (v ? 1 : -1) * PI / 2], ['lectern', v ? 1.6 : -1.6, -5, PI]);
    return P;
  },
  /* a forest ranger station: green clapboard, a porch with a rail, a back room with bunks, lockers, a radio desk */
  ranger(v) {
    const P = {k: 'ranger', w: 3.1, l: 3.9, h: 2.85, top: 4.35, roof: 'gable', rmat: 'tin', mat: 'clap', paint: 42, th: .12, fl: .55, ops: [], rf: [], furn: []};
    bpWalls(P);
    const m = v ? -1 : 1;
    bpOp(P, 'door', 'f', .9 * m, {dk: 'panel'});
    bpOp(P, 'win', 'f', -1.4 * m, {hw: .62});
    bpOp(P, 'win', 'l', 1.2, {hw: .5}); bpOp(P, 'win', 'r', 1.2, {hw: .5});
    bpOp(P, 'win', v ? 'r' : 'l', -2.4, {hw: .45});
    bpOp(P, 'door', 'b', -1.6 * m, {dk: 'panel'});
    /* the back room: a partition across the building with an open doorway */
    const wi = bpInner(P, [-P.w, -1.0], [P.w, -1.0], P.h);
    bpInnerOp(P, wi, 'frame', P.w + 1.4 * m);
    P.rf.push({u: -1.3 * m, w: -2.6, hu: .9, hw: .9, open: 0});
    P.porch = {d: 2.0, mat: 'plank', roof: 1, rail: 1};
    P.flag = 1;
    P.furn = [['desk', -2.35 * m, 2.6, PI / 2 * m], ['chair', -1.75 * m, 2.6, -PI / 2 * m], ['table', .8 * m, .4, 0], ['chair', .8 * m, -.35, 0], ['locker', 2.7 * m, .2, -PI / 2 * m], ['locker', 2.7 * m, -.45, -PI / 2 * m],
      ['bunk', 2.2 * m, -2.55, PI / 2 * m], ['bed', -2.3 * m, -2.6, -PI / 2 * m], ['stove', -2.6 * m, .2, PI / 2 * m], ['crate', .4 * m, -3.3, 0]];
    return P;
  },
  /* an old trailer home up on blocks: thin metal walls, curtains, a bed at the end, a dinette, a closet */
  trailer(v) {
    const P = {k: 'trailer', w: 1.45, l: 4.6, h: 2.72, top: 2.9, roof: 'flat', rmat: 'metal', mat: 'metal', th: .08, fl: .62, ops: [], rf: [], furn: []};
    bpWalls(P);
    const s = v ? 'l' : 'r', m = v ? -1 : 1;
    bpOp(P, 'door', s, 1.6, {hw: .45, dk: 'metal', y1: 2.0});
    bpOp(P, 'win', 'f', 0, {hw: .7, y0: 1.05});
    bpOp(P, 'win', s, -1.4, {hw: .55, curtain: 1}); bpOp(P, 'win', s, 3.4, {hw: .4, curtain: 1});
    bpOp(P, 'win', v ? 'r' : 'l', .2, {hw: .7, curtain: 1}); bpOp(P, 'win', v ? 'r' : 'l', -3.1, {hw: .45, curtain: 1});
    bpOp(P, 'weak', 'b', 0, {hw: .95, y1: 1.4, ty: 2.62});                /* the back wall panel hangs loose */
    P.rf.push({u: 0, w: .5, hu: .5, hw: .55, open: 0, vent: 1});
    P.stoop = {s, at: 1.6};
    P.line = [[-m * (P.w + 2.4), -3.2], [-m * (P.w + 2.4), 1.6]];
    P.furn = [['bed', 0, -3.55, 0], ['closet', -.85 * m, -2.1, PI / 2 * m], ['table', -.85 * m, 3.4, PI / 2 * m], ['couch', -1.0 * m, .6, PI / 2 * m], ['counter', 1.05 * m, -.6, -PI / 2 * m]];
    return P;
  },
  /* the stone ruin of a burnt house: broken walls of different heights, no roof, a chimney still standing */
  ruin(v) {
    const P = {k: 'ruin', w: 3.4, l: 4.4, h: 2.6, top: 2.6, roof: 'none', mat: 'stone', th: .28, fl: .08, ops: [], rf: [], furn: [], wh: {f: 2.3, r: 1.5, b: 2.6, l: 1.1}};
    bpWalls(P);
    const m = v ? -1 : 1;
    bpOp(P, 'gap', 'f', -.4 * m, {hw: 1.2, y0: 0, y1: 9});
    bpOp(P, 'gap', 'r', 1.5 * m, {hw: 1.3, y0: .35, y1: 9});
    bpOp(P, 'gap', 'l', -1.2, {hw: 1.6, y0: 0, y1: 9});
    bpOp(P, 'win', 'b', 1.3 * m, {hw: .45, y0: 1.1, y1: 9, glassless: 1});
    bpOp(P, 'gap', 'b', -2.0 * m, {hw: .7, y0: .5, y1: 9});
    P.chim = {s: 'b', at: -.3 * m, burnt: 1};
    P.furn = [['rubble', 1.6 * m, -1.4, .3], ['rubble', -1.8 * m, 2.6, 1.2], ['table', -1.2 * m, -2.4, .25, 1], ['beam', .4, .8, .7]];
    return P;
  },
};
const BKINDS = Object.keys(BKIND);
/* plans are built once (two variants of each kind) */
function bldPlan(k, v) {
  const key = k + v;
  if (BLD.plans[key]) return BLD.plans[key];
  const P = BKIND[k](v);
  P.key = key; P.v = v;
  P.br = P.ops.filter(o => BLD_TORN[o.t]);
  /* solid extras: the chimney, the flagpole [u, w, half u, half w, y0, y1] */
  P.box = [];
  if (P.chim) {
    const W = P.walls['frbl'.indexOf(P.chim.s)], s = P.chim.s, at = P.chim.at, c = s == 'f' ? at + P.w : s == 'r' ? P.l - at : s == 'b' ? P.w - at : at + P.l;
    const p = [W.a[0] + W.d[0] * c + W.n[0] * (W.th + .32), W.a[1] + W.d[1] * c + W.n[1] * (W.th + .32)];
    P.box.push([p[0], p[1], abs(W.d[0]) * .5 + abs(W.n[0]) * .32, abs(W.d[1]) * .5 + abs(W.n[1]) * .32, -1, P.top + .8]);
  }
  if (P.flag) { P.flagAt = [P.w + 1.4, 7.0, P.l + P.porch.d + 1.3]; P.box.push([P.w + 1.4, P.l + P.porch.d + 1.3, .06, .06, -1, 7.2]) }
  /* washing line posts: a T at each end of the line (the line sits about 2 m over the ground) */
  if (P.line) { P.lineY = 2.0 - P.fl; for (const [u, w] of P.line) P.box.push([u, w, .06, .06, -1, P.lineY + .1]) }
  P.doors = P.ops.filter(o => o.t == 'door');
  /* the radius that holds it all (porch and eaves included) */
  P.R = hypot(P.w + .8, P.l + (P.porch ? P.porch.d + .6 : .8));
  return BLD.plans[key] = P;
}

/* ---------- placing buildings ---------- */
const BLD_SITE = {cabin: 8, barn: 13, shed: 6, church: 13, ranger: 9, trailer: 8, ruin: 9};
/* buildings of the night: one at every building site, and outbuildings beside some of them */
function bldPlace(sites) {
  BLD.list = []; BLD.grid = new Map(); BLD.ver++;
  for (const r of sites) {
    if (!BKIND[r.t]) continue;
    const v = hsh(r.i, r.j, 140) < .5 ? 0 : 1;
    bldAdd(r.t, v, r.x, r.z, r.yaw, r);
    /* a homestead: a shed behind the cabin, a shed by the barn, a trailer's tool shed */
    const P = bldPlan(r.t, v), q = hsh(r.i, r.j, 141);
    if ((r.t == 'cabin' || r.t == 'barn' || r.t == 'trailer' || r.t == 'ranger') && q < .6) {
      const s = q < .3 ? 1 : -1, [x, z] = toW(r, s * (P.w + 4.2), -P.l - 1.5 - hsh(r.i, r.j, 142) * 2.5);
      if (!WR || rimDist(x, z) < -20) bldAdd('shed', hsh(r.i, r.j, 143) < .5 ? 0 : 1, x, z, r.yaw + (hsh(r.i, r.j, 144) - .5) * .5 + (s < 0 ? 0 : PI / 2), r);
    }
  }
  if (BLD.warm) for (const B of BLD.list) bldMeshes(B.P);
}
function bldAdd(k, v, x, z, yaw, site) {
  const P = bldPlan(k, v), c = cos(yaw), s = sin(yaw);
  const B = {id: BLD.list.length, k, P, x, z, yaw, c, s, site, w: P.w, l: P.l, h: P.h, top: P.top, R: P.R};
  /* the floor sits just above the highest ground under the walls; the foundation goes down to the lowest */
  let hi = -1e9, lo = 1e9;
  for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const [X, Z] = bW(B, u * P.w, w * P.l), y = terrainH(X, Z); hi = max(hi, y); lo = min(lo, y) }
  B.y = hi + P.fl; B.lo = lo;
  bldReset(B);
  BLD.list.push(B);
  const r = P.R + 1, n = BLD.cell;
  for (let i = floor((x - r) / n); i <= floor((x + r) / n); i++) for (let j = floor((z - r) / n); j <= floor((z + r) / n); j++) {
    const key = i * 65536 + j; let a = BLD.grid.get(key); if (!a) BLD.grid.set(key, a = []); a.push(B);
  }
  return B;
}
/* the state of a building at the start of a night: nothing broken, doors shut (a few left open), furniture in place */
function bldReset(B) {
  const P = B.P;
  B.st = {br: new Uint8Array(P.ops.length), hp: P.ops.map(o => o.hp), dr: new Float32Array(P.ops.length), da: new Float32Array(P.ops.length), rf: new Uint8Array(P.rf.length), rhp: P.rf.map(() => BLD_HP.roof)};
  for (const o of P.doors) if (hsh(B.id, o.id, 150) < (o.dk == 'slide' ? .55 : .3)) { B.st.dr[o.id] = 1; B.st.da[o.id] = 1 }
  P.rf.forEach((q, i) => { if (q.open) B.st.rf[i] = 1 });
  B.fur = typeof furPlace == 'function' ? furPlace(B) : [];
  B.deb = [];
  bldDirty(B);
}
const bW = (B, u, w) => [B.x + u * B.c + w * B.s, B.z - u * B.s + w * B.c];          /* local -> world */
const bL = (B, x, z) => { const X = x - B.x, Z = z - B.z; return [X * B.c - Z * B.s, X * B.s + Z * B.c] };  /* world -> local */
const bDir = (B, d) => [d[0] * B.c + d[1] * B.s, -d[0] * B.s + d[1] * B.c];          /* local direction -> world */
function bldNear(x, z, m = 0) {
  const a = BLD.grid.get(floor(x / BLD.cell) * 65536 + floor(z / BLD.cell));
  if (!a) return null;
  for (const B of a) { const [u, w] = bL(B, x, z); if (abs(u) < B.w + m && abs(w) < B.l + m) return B }
  return null;
}
/* is (x,z) on a building's footprint, porch included, within margin m? (trees, undergrowth and props keep off) */
function bldFoot(x, z, m = 0) {
  for (const B of bldsAt(x, z)) {
    const [u, w] = bL(B, x, z), P = B.P, ex = P.porch ? P.porch.d + .6 : P.stoop ? 0 : 0, sx = P.stoop ? 1.1 : 0;
    if (abs(u) < P.w + .5 + m + (P.stoop && Math.sign(u) == (P.stoop.s == 'r' ? 1 : -1) ? sx : 0) && w > -P.l - .5 - m && w < P.l + .5 + m + ex) return B;
    if (P.flag && hypot(u - P.flagAt[0], w - P.flagAt[2]) < .5 + m) return B;
    if (P.line && abs(u - P.line[0][0]) < .7 + m && w > P.line[0][1] - .5 - m && w < P.line[1][1] + .5 + m) return B;
  }
  return null;
}
/* the floor under (x,z) if it is in a building, else def */
function bldFloorAt(x, z, def) { const B = bldNear(x, z, .1); return B ? B.y + .02 : def }
/* places to leave things in a building: tops of tables, benches, shelves, desks, crates, counters, the altar */
function bldSpots(B) {
  const out = [];
  for (const f of B.fur) {
    const T = f.T; if (!T.top || f.k == 'bed' || f.k == 'hay' || f.k == 'rubble' || f.k == 'couch') continue;
    const b = T.box[0], [x, z] = fW(f, (hsh(B.id, f.id, 171) - .5) * b[2], (hsh(B.id, f.id, 172) - .5) * b[3] * .8);
    out.push([x, f.y + T.top + .03, z]);
  }
  /* and the floor by the walls */
  for (let i = 0; i < 4; i++) { const [x, z] = bW(B, (hsh(B.id, i, 173) - .5) * (B.w - .6) * 2, (hsh(B.id, i, 174) - .5) * (B.l - .6) * 2); out.push([x, B.y + .05, z]) }
  return out;
}
function bldLootAt(r, k) { const B = BLD.list.find(b => b.site === r); if (!B) return [r.x, r.h + .1, r.z]; const S = bldSpots(B); return [...S[k % S.length]] }
/* what lies about in a building: the same odds the old barn and cabin had, a few more in the bigger buildings */
function bldLoot(r, it, q, inner) {
  const B = BLD.list.find(b => b.site === r); if (!B) return;
  const S = bldSpots(B); let n = 1;
  const put = (k, o) => { const p = S[n++ % S.length]; it(k, [...p], o) };
  const t = r.t;
  if (t == 'barn') { it('fork', bldLootAt(r, 2), {lean: 1, yaw: r.yaw + PI / 2}); put('bar'); if (inner || q(1) < .18) put('shotgun', {ammo: 2}); if (q(2) < .5) put('flash'); if (q(7) < .75) put('tq'); if (q(8) < .16) put('helm') }
  else if (t == 'cabin' || t == 'ranger') { put('flash'); if (q(1) < .65) put('tq'); if (q(2) < .5) put('bar'); if (q(3) < .3) put('helm'); if (q(4) < (t == 'ranger' ? .45 : .28)) put('shotgun', {ammo: 2}); if (t == 'ranger' && q(5) < .3) put('revolver', {ammo: 6}) }
  else if (t == 'shed') { put(q(1) < .5 ? 'axe' : 'bar'); if (q(2) < .5) put('flash'); if (q(3) < .35) put('tq') }
  else if (t == 'church') { put('flash'); put('stick'); if (q(1) < .6) put('tq'); if (q(2) < .25) put('revolver', {ammo: 6}) }
  else if (t == 'trailer') { put('flash'); if (q(1) < .5) put('tq'); if (q(2) < .3) put('revolver', {ammo: 6}); if (q(3) < .3) put('bar') }
  else if (t == 'ruin') { put('stick'); if (q(1) < .5) put('bar'); if (q(2) < .3) put('axe') }
  /* a paper map of the area (88-paper-map): always at a ranger station, sometimes in a cabin or a trailer */
  if (t == 'ranger' || (t == 'cabin' || t == 'trailer') && q(11) < .2) put('pmap');
}
/* buildings whose bounding circle may touch (x,z) within r */
function bldsAt(x, z) { return BLD.grid.get(floor(x / BLD.cell) * 65536 + floor(z / BLD.cell)) || [] }
const bldIn = (B, u, w, m = 0) => abs(u) < B.w - B.P.th - m && abs(w) < B.l - B.P.th - m;
/* the building someone is inside, or null */
function bldInside(p) { const B = bldNear(p[0], p[2]); if (!B) return null; const [u, w] = bL(B, p[0], p[2]); return bldIn(B, u, w) && p[1] > B.y - .6 && p[1] < B.y + B.h ? B : null }

/* ---------- the solid parts, rebuilt whenever something breaks or a door moves ----------
   pieces: [u0, w0, u1, w1, y0, y1, see, th, op]: a vertical slab along the wall between heights y0..y1 (from the
   floor); see = sight and shots pass (a window pane); op = the opening it belongs to (-1 wall) */
function bldDirty(B) { B.pc = null; B.rev = (B.rev || 0) + 1; B.drawRev = -1 }
function bldPieces(B) {
  if (B.pc) return B.pc;
  const P = B.P, S = B.st, out = [];
  P.walls.forEach((W, wi) => {
    const ops = P.ops.filter(o => o.wi == wi).map(o => {
      const torn = S.br[o.id], hw = torn ? o.tw : o.t == 'weak' ? 0 : o.hw;
      return {o, torn, c0: o.c - hw, c1: o.c + hw};
    }).filter(q => q.c1 > q.c0).sort((a, b) => a.c0 - b.c0);
    const seg = (c0, c1, y0, y1, see = 0, op = -1, th = W.th) => {
      if (c1 - c0 < .01 || y1 - y0 < .01) return;
      const a = bpAt(W, c0), b = bpAt(W, c1);
      out.push([a[0], a[1], b[0], b[1], y0, y1, see, th, op]);
    };
    /* a run of plain wall: split so its height follows the gable or the slope */
    const wallRun = (c0, c1) => {
      const n = max(1, ceil((c1 - c0) / 1.2));
      for (let i = 0; i < n; i++) { const a = c0 + (c1 - c0) * i / n, b = c0 + (c1 - c0) * (i + 1) / n, m = bpAt(W, (a + b) / 2); seg(a, b, -.4, W.h ?? W.top(m[0], m[1])) }
    };
    let c = 0;
    for (const q of ops) {
      wallRun(c, q.c0);
      const o = q.o, m = bpAt(W, o.c), H = W.h ?? W.top(m[0], m[1]);
      if (q.torn) { seg(q.c0, q.c1, -.4, o.t == 'door' || o.t == 'frame' ? 0 : .18, 0, o.id); seg(q.c0, q.c1, o.ty, H, 0, o.id) }
      else {
        seg(q.c0, q.c1, -.4, o.y0, 0, o.id); seg(q.c0, q.c1, o.y1, H, 0, o.id);
        if (o.t == 'door' && S.dr[o.id] < .5) seg(q.c0, q.c1, o.y0, o.y1, 0, o.id, .05);          /* the shut door */
        if (o.t == 'win') seg(q.c0, q.c1, o.y0, o.y1, o.board ? 0 : 1, o.id, .04);                 /* the pane (or boards) */
      }
      c = max(c, q.c1);
    }
    wallRun(c, W.len);
  });
  for (const [u, w, hu, hw, y0, y1] of P.box) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) out.push([u + a * hu, w + b * hw, u + c * hu, w + d * hw, y0, y1, 0, .02, -1]);
  return B.pc = out;
}
/* roof surface height (local, from the floor) at (u, w), or null where there is no roof (none, or a hole) */
function bldRoofY(B, u, w, holes = 1) {
  const P = B.P, ov = .45;
  if (P.roof == 'none' || abs(u) > P.w + ov || abs(w) > P.l + ov) return null;
  if (holes) for (let i = 0; i < P.rf.length; i++) { const q = P.rf[i]; if (B.st.rf[i] && abs(u - q.u) < q.hu && abs(w - q.w) < q.hw) return null }
  if (P.roof == 'gable') return P.h + (P.top - P.h) * (1 - abs(u) / P.w) + .14;
  if (P.roof == 'shed') return lerp(P.h, P.top, (w + P.l) / (2 * P.l)) + .1;
  return P.h + .12;
}
/* the underside of the roof above (u, w) inside, from the floor: where heads and the creature's back stop */
function bldCeil(B, u, w) { const y = bldRoofY(B, u, w, 0); return y == null ? 1e9 : y - .32 }

/* ---------- queries the rest of the game calls ---------- */
/* push a ball (feet p, radius rad) out of walls, shut doors and furniture. The body's height comes from its size:
   the creature (rad > .6) stands about 2.5 m when it has to crouch, people 1.7 m. Lips under ~.45 m are stepped over. */
function bldCollide(p, rad, n) {
  const Bs = bldsAt(p[0], p[2]); if (!Bs.length) return 0;
  let hit = 0;
  for (const B of Bs) {
    let [u, w] = bL(B, p[0], p[2]);
    if (abs(u) > B.R + rad || abs(w) > B.R + rad) continue;
    const y = p[1] - B.y, H = rad > .6 ? BLD_MON.top - .1 : 1.62, ch0 = u, cw0 = w, rw = rad > .6 ? BLD_MON.rad : rad;   /* the creature squeezes its shoulders through */
    let ch = 0;
    for (const s of bldPieces(B)) {
      if (s[4] >= y + H || s[5] <= y + (rad > .6 ? .9 : .45)) continue;   /* lips are stepped over */
      const X = s[2] - s[0], Z = s[3] - s[1], t = clamp(((u - s[0]) * X + (w - s[1]) * Z) / (X * X + Z * Z)), e = u - s[0] - X * t, f = w - s[1] - Z * t, D = hypot(e, f), R = rw + s[7];
      if (D < R) { if (D > 1e-4) { u += e / D * (R - D); w += f / D * (R - D) } else { u += -Z / hypot(X, Z) * R; w += X / hypot(X, Z) * R } ch = 1 }
    }
    if (ch) { const q = bW(B, u, w); p[0] = q[0]; p[2] = q[1] }
    if (typeof furCollide == 'function' && furCollide(B, p, rad, y, H)) { [u, w] = bL(B, p[0], p[2]); ch = 1 }
    if (ch) { hit = 1; if (n) { const dl = [u - ch0, w - cw0], d = hypot(dl[0], dl[1]); if (d > 1e-4) { const wd = bDir(B, [dl[0] / d, dl[1] / d]); n.n = wd; n.thin = 0 } } }
  }
  return hit;
}
/* the highest floor, porch, roof or furniture top under (x,z) that someone at height y can stand on */
function bldSurf(x, z, y, h) {
  const Bs = bldsAt(x, z); bldSurf.kind = null; if (!Bs.length) return h;
  for (const B of Bs) {
    const [u, w] = bL(B, x, z), P = B.P;
    if (abs(u) > B.R || abs(w) > B.R) continue;
    let t = null;
    /* the floor (and the stone or plank under the walls) */
    if (abs(u) < P.w + .05 && abs(w) < P.l + .05) t = B.y;
    /* porch deck and its step, the stoop of a trailer */
    const pc = P.porch;
    if (pc && abs(u) < P.w + .05 && w > P.l && w < P.l + pc.d) t = B.y - .02;
    if (pc && abs(u) < 1.0 && w >= P.l + pc.d && w < P.l + pc.d + .55) t = max(t ?? -1e9, lerp(B.y, terrainH(x, z), .5));
    if (P.stoop) { const sd = P.stoop.s == 'r' ? 1 : -1, d = u * sd - P.w; if (d > 0 && d < 1.0 && abs(w - P.stoop.at) < .65) t = d < .5 ? B.y - .02 : B.y - .32 }
    if (t != null && y > t - .7 && t > h) { h = t; bldSurf.kind = P.mat == 'stone' || pc && pc.mat == 'stone' && w > P.l ? 'rock' : 'wood' }
    /* the roof, for whoever is up on it */
    const ry = bldRoofY(B, u, w);
    if (ry != null && y > B.y + ry - .7 && B.y + ry > h) { h = B.y + ry; bldSurf.kind = P.rmat == 'shingle' ? 'wood' : 'metal' }
    if (typeof furSurf == 'function') { const f = furSurf(B, x, z, y, h); if (f > h) { h = f; bldSurf.kind = 'wood' } }
  }
  return h;
}
/* does a ball at p of radius rad touch a wall, the roof or a big piece of furniture? (cameras, sight samples) */
function bldHit(p, rad) {
  for (const B of bldsAt(p[0], p[2])) {
    const [u, w] = bL(B, p[0], p[2]), y = p[1] - B.y;
    if (abs(u) > B.R + rad || abs(w) > B.R + rad || y < -1 || y > B.P.top + 1.5) continue;
    for (const s of bldPieces(B)) {
      if (y < s[4] - rad || y > s[5] + rad) continue;
      const X = s[2] - s[0], Z = s[3] - s[1], t = clamp(((u - s[0]) * X + (w - s[1]) * Z) / (X * X + Z * Z));
      if (hypot(u - s[0] - X * t, w - s[1] - Z * t) < rad + s[7]) return true;
    }
    const ry = bldRoofY(B, u, w);
    if (ry != null && abs(y - ry + .07) < rad + .1) return true;
    if (typeof furHit == 'function' && furHit(B, p, rad)) return true;
  }
  return false;
}
/* the first wall, shut door or roof on the straight line a-b: its fraction along the line, or null.
   Window panes let sight through; furniture big enough to hide behind blocks (25-furn furRay). */
function bldRay(a, b, see = 1) {
  let best = null;
  const dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz;
  for (const B of BLD.list) {
    /* quick reject: the building's circle against the line */
    const t0 = L2 ? clamp(((B.x - a[0]) * dx + (B.z - a[2]) * dz) / L2) : 0;
    if (hypot(a[0] + dx * t0 - B.x, a[2] + dz * t0 - B.z) > B.R + .5) continue;
    const [ua, wa] = bL(B, a[0], a[2]), [ub, wb] = bL(B, b[0], b[2]), ya = a[1] - B.y, yb = b[1] - B.y;
    const du = ub - ua, dw = wb - wa;
    for (const s of bldPieces(B)) {
      if (see && s[6]) continue;
      const X = s[2] - s[0], Z = s[3] - s[1], den = du * Z - dw * X;
      if (abs(den) < 1e-9) continue;
      const t = ((s[0] - ua) * Z - (s[1] - wa) * X) / den, q = ((s[0] - ua) * dw - (s[1] - wa) * du) / den;
      if (t <= .002 || t >= .998 || q < 0 || q > 1) continue;
      const y = ya + (yb - ya) * t;
      if (y > s[4] && y < s[5] && (best == null || t < best)) {
        best = t;
        /* the wall's face toward a, in the world (46c wallHit pushes reaching limbs back along it) */
        const l = hypot(X, Z) || 1; let nu = Z / l, nw = -X / l; if ((ua - s[0]) * nu + (wa - s[1]) * nw < 0) { nu = -nu; nw = -nw }
        const d = bDir(B, [nu, nw]); bldRay.n = [d[0], 0, d[1]];
      }
    }
    /* the roof: march the line through the footprint (roofs are not flat planes once they have holes) */
    if (B.P.roof != 'none') {
      const n = 24; let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = ua + du * t, w = wa + dw * t, y = ya + (yb - ya) * t;
        const ry = abs(u) < B.P.w + .45 && abs(w) < B.P.l + .45 ? bldRoofY(B, u, w) : null;
        const sd = ry == null ? null : y - ry;
        if (sd != null && prev != null && sd * prev < 0 && t > .01 && t < .99) { if (best == null || t < best) { best = t; bldRay.n = [0, 0, 0] } break }
        prev = sd;
      }
    }
    if (typeof furRay == 'function') { const f = furRay(B, a, b); if (f != null && (best == null || f < best)) { best = f; bldRay.n = [0, 0, 0] } }
  }
  return best;
}
/* where to stand to go in or out through an opening: [outside point, inside point] (world), lined up on it */
function bldDoorPts(B, o, d0 = 1.6, d1 = 1.4) {
  const W = B.P.walls[o.wi], n = W.n;
  /* an inner wall: its two sides are both 'inside'; the normal still says which is which */
  const out = bW(B, o.p[0] + n[0] * d0, o.p[1] + n[1] * d0), inn = bW(B, o.p[0] - n[0] * d1, o.p[1] - n[1] * d1);
  return [[out[0], B.y, out[1]], [inn[0], B.y, inn[1]]];
}
/* can a body of radius rad pass through this opening as things stand? */
function bldPass(B, o, rad) {
  const S = B.st, torn = S.br[o.id], mon = rad > .6;
  if (o.t == 'weak' && !torn) return false;
  if (o.t == 'win' && !torn) return false;
  const hw = torn ? o.tw : o.hw, top = torn ? o.ty : o.y1, sill = torn ? (o.t == 'door' || o.t == 'frame' ? 0 : .18) : o.y0;
  if (sill > .42) return false;
  if (o.t == 'door' && !torn && S.dr[o.id] < .5 && !mon) return 'shut';   /* a person opens it */
  if (o.t == 'door' && !torn && S.dr[o.id] < .5) return false;
  return hw > (mon ? BLD_MON.rad : rad) + B.P.th + .02 && top > (mon ? BLD_MON.top - .1 : 1.7);
}
/* the building's state as a small array, for joiners (70-net full state) */
function bldState() {
  return BLD.list.map(B => { const S = B.st; return [B.id, [...S.br], [...S.dr].map(v => v > .5 ? 1 : 0), [...S.rf], typeof furState == 'function' ? furState(B) : 0] }).filter(q => q[1].some(Boolean) || q[2].some(Boolean) || q[3].some(Boolean) || q[4]);
}
function bldApply(L) {
  if (!L) return;
  for (const [id, br, dr, rf, fu] of L) {
    const B = BLD.list[id]; if (!B) continue;
    br.forEach((v, i) => { if (v && !B.st.br[i]) bldBreak(B, i, null, 1) });
    dr.forEach((v, i) => { B.st.dr[i] = B.st.da[i] = v });
    rf.forEach((v, i) => { if (v && !B.st.rf[i]) bldRoofBreak(B, i, 1) });
    if (fu && typeof furApply == 'function') furApply(B, fu);
    bldDirty(B);
  }
}

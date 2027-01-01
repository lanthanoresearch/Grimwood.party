/* ===== The night kept as it ended (docs/work/end-of-night.md, owner messages 125 and 70) =====
   When a night is over nothing is posed, moved or cleaned for the results: the bodies stay in the pose and the place
   they came to rest in, with the blood, the parts that were torn off and the things that were dropped. The living stay
   where they were and only breathe and look about.
   Bodies are ragdolls, and every page works its own out, so no two pages have quite the same ones. The host therefore
   writes down how everything lies once it has stopped moving (keptPack: about half a KB a body) and sends that once
   ('rest'); every page, the host's own too, lays its bodies by that record (keptApply). The same record goes into the
   history of nights, where the world is made again from the night's seed and the bodies from the record (keptBuild). */
const KEPT = {K: null, t: 0, made: 1, at: 0};
const KEPT_NIGHTS = 14;   // the latest nights that keep their bodies on this device; older ones keep the map

/* ---------- the end of the night (startRise) ---------- */
/* where everyone alive stood: the sunrise turns and walks them about (92 riseCam), the results put them back */
function keptStart() {
  if (KEPT.at != (G.R && G.R.at)) KEPT.K = null;   // (the host's record can be here before our own sunrise starts)
  KEPT.t = 0; KEPT.at = G.R && G.R.at; KEPT.made = KEPT.K ? 1 : 0; KEPT.laid = 0;
  for (const e of G.ents) { e.kept = 0; e.end = {p: [...e.pos], y: e.yaw} }
}
/* every frame of the sunrise and the results, until the record is made or has arrived. It is laid out once the results
   are there: during the sunrise the living turn and walk, and nothing may jump while someone is looking at it */
function keptTick(dt) {
  if (!G.ents || G.phase != 'rise' && G.phase != 'res' || RS.hist) return;
  if (KEPT.made) { if (!KEPT.laid && G.phase == 'res' && keptApply(KEPT.K)) KEPT.laid = 1; return }
  KEPT.t += dt;
  const D = G.ents.filter(e => e.state == 'dead' && !e.out && !e.frozen);
  if (G.host) {
    /* the sim has stopped, but a current still has whoever is in it (46-water-body): their place goes along with them,
       and once the picture is elsewhere they drift faster than time, so they too have come to rest when it is looked at */
    const t0 = performance.now(), far = e => G.phase == 'res' || !RISE.C || dist2(e.pos, RISE.C) > 60;
    for (const e of D) {
      if (rimOver(e.pos)) { keptOver(e); continue }
      waterDead(e, dt);
      for (let i = 0; KEPT.t > 1 && far(e) && i < 4 && performance.now() - t0 < 5 && wDrift(e); i++) { waterDead(e, .033); e.rig.update(e, .033, surf) }
    }
    if ((!D.length || KEPT.t > 8 || keptLong(D)) && KEPT.t > .4) { for (const e of D) keptSink(e); keptHave(keptPack()); keptSend() }
  }
  /* the host's word never came (it left as the night ended, or an older build): this page keeps what it has itself */
  else if (KEPT.t > 14) keptHave(keptPack());
}
function keptHave(K) { KEPT.K = K; KEPT.made = 1; KEPT.laid = 0; KEPT.at = K.at; fenced('night kept', keptSave, G.R || RS.R, K) }
/* bodies a strong current will not let go of: given up on after about 15 s more of drifting, wherever they are by then */
function keptLong(D) { for (const e of D) e.drT = (e.drT || 0) + 1; return KEPT.t > 2.5 && D.every(e => e.drT > 90) }
/* over the edge of the world: they went on falling, out of anyone's sight. Down there at once, body and all */
const KEPT_DEEP = 180, keptGone = e => e.state == 'dead' && rimOver(e.pos, 25) > 0;
function keptOver(e) {
  const y = rimBy(e.pos[0], e.pos[2]).y - KEPT_DEEP, g = e.rig, r = g.rag, k = g.k || 1; if (e.over) return; e.over = 1; e.pos[1] = y;
  if (r) { const d = [0, 1, 2].map(i => e.pos[i] / k - r.p.pel[i]); for (const q of RAGK) for (const p of [r.p, r.pp, r.o]) p[q] = add(p[q], d) }
}
/* still afloat when time was up: down onto the bed, where the dead end up */
function keptSink(e) {
  const g = e.rig, r = g.rag; if (!r || e.over) return; const k = g.k || 1; let gap = 9;
  for (const q of RAGK) { const a = r.p[q]; gap = min(gap, a[1] - r.rad[q] - terrainH(a[0] * k, a[2] * k) / k) }
  if (gap > .02 && gap < 9) for (const q of RAGK) { r.p[q][1] -= gap; r.pp[q][1] -= gap; r.o[q][1] -= gap }
}

/* ---------- the record ---------- */
const kMM = v => round(v * 1e3);
/* bones of a torn-off part that are worth writing down: [bone, bone] */
const KEPT_GIB = {head: [4, 17], 0: [6, 7], 1: [9, 10], 2: [12, 13], 3: [15, 16]};
/* a fallen body's 22 joints, in mm from p (in the rig's own scale, as the ragdoll keeps them); 0 for one with none */
function bodyJoints(e, p) {
  const r = e.rig && e.rig.rag; if (!r) return 0;
  const k = e.rig.k || 1, b = [];
  for (const q of RAGK) for (let i = 0; i < 3; i++) b.push(kMM(r.p[q][i] - p[i] / k));
  return b;
}
/* cut limbs and heads where they lie */
function gibsPack() {
  /* (the bones carry the person's height as a scale: taken out here, put back in keptThings) */
  const quat = (B, b) => { const o = b * 16, l = hypot(B[o], B[o + 1], B[o + 2]) || 1; return m3q([B[o], B[o + 1], B[o + 2], B[o + 4], B[o + 5], B[o + 6], B[o + 8], B[o + 9], B[o + 10]].map(v => v / l)).map(kMM) };
  return G.gibs.filter(g => g.it && KEPT_GIB[g.gib == 'head' ? 'head' : g.only]).map(g => {
    const k = g.gib == 'head' ? 'head' : g.only, own = G.ents.find(e => e.ap === g.ap), B = g.rig.B;
    return [own ? own.id : 0, k, ...v2(g.pos), ...KEPT_GIB[k].flatMap(b => [...quat(B, b), ...[0, 1, 2].map(i => kMM(B[b * 16 + 12 + i] - r2(g.pos[i])))])];
  });
}
function keptPack() {
  const rows = new Set([...(G.R || RS.R || {P: []}).P.map(p => p.id)]);
  const E = G.ents.filter(e => !e.out).map(e => {
    const l = e.end && alive(e) ? e.end : {p: e.pos, y: e.yaw}, o = {i: e.id, s: e.state, p: v2(l.p), y: r2(l.y)}, put = (k, v) => { if (v) o[k] = v };
    const r = e.rig.rag;
    if (r && e.state != 'ok' && e.state != 'crawl') o.b = bodyJoints(e, o.p);
    put('go', r2(e.gore || 0)); put('ns', r2(e.nos || 0)); put('cx', r2(e.chr || 0)); put('tl', itWire(e.tool));
    if (e.mon) { o.m = 1; put('mt', e.mtype); put('sk', e.skin); if (skinIs(e) && e.form) o.dp = e.dis;/* a Skinwalker walks on as the person it was (53e) */ o.f = round(e.life); o.ml = e.maxLife; if (isShrike(e) && alive(e)) put('wa', wingOf(e).air ? 4 : wingOf(e).perch);/* in the air, or what it sits on (53g) */ if (e.state == 'tree') Object.assign(o, {tree: e.tree, tr: e.tr, cl: e.climb, cp: e.cp, ta: e.ta}); return o }
    o.lb = e.limb.map(v => v ? 1 : 0); o.w = e.wound.map(r2); o.bk = e.brk.map(v => v ? 1 : 0); o.f = round(e.life);
    put('lt', itWire(e.lt)); put('nv', itWire(e.nvg)); put('hm', itWire(e.helm)); put('ar', itWire(e.amr)); put('bs', itWire(e.back)); put('wt', itWire(e.wt)); if (e.hip && e.hip.length) o.hp = e.hip.map(itWire); if (loopsOf(e) || wkOn(e)) o.pk = {...e.pk}; put('be', e.belt); put('sv', e.sleeve); put('bn', e.bnd && e.bnd.some(v => v) && e.bnd); put('hl', e.headless ? 1 : 0); put('to', e.torn); put('tg', e.tagAt && [...e.tagAt, e.tagA || 0]); put('c', e.crouch ? 1 : 0); put('pn', e.prone ? 1 : 0); put('se', e.seat); put('aw', e.away ? 1 : 0); put('hw', e.how);
    /* a body that has no line in the results (someone who left and came back as somebody new, 94c-leave) */
    if (!rows.has(e.id)) o.x = {n: e.name, ap: e.ap};
    return o;
  });
  const P = gibsPack();
  return {v: 1, at: (G.R || RS.R || {}).at, t: round(G.t), E, P, B: G.blood.map(b => [...v2(b.p), r2(b.r * (1 - .95 * (b.ws || 0)))])/* what the rain has washed away is gone (31b) */.filter(b => b[3] > .02).slice(-90), D: [...(G.chg || [])].map(([i, v]) => [i, v ? (({v: _, ...o}) => o)(itWire(v)) : null]), R: [...GONE], C: campsLit(), MF: mfKeep()};
}
/* once, to everyone in the game */
function keptSend() { if (!solo() && LB.host && KEPT.K) { Net.send('rest', {K: KEPT.K}); for (const w of KEPT.wait || []) endShare(...w); KEPT.wait = null } }

/* ---------- laying everything as the record has it ---------- */
/* a record from the network or from this device's storage: is it one? */
const keptOK = K => !!(K && typeof K == 'object' && K.v == 1 && Array.isArray(K.E) && K.E.length <= 40 && K.E.every(o => o && Array.isArray(o.p) && o.p.length == 3 && o.p.every(isFinite) && (!o.b || Array.isArray(o.b) && o.b.length == RAGK.length * 3 && o.b.every(isFinite))));
/* the night that is still in memory: only how things lie changes, by millimetres on the host's page. A few bodies a
   frame while the map covers them, so the results open without a hitch; true once everything is laid */
function keptApply(K) {
  if (!keptOK(K)) return true;
  if (KEPT.q == null || KEPT.of !== K) { KEPT.q = 0; KEPT.of = K }
  /* at least four bodies a frame: on a slow machine the results never open with some bodies still in their old pose */
  for (let t0 = performance.now(), n = 0; KEPT.q < K.E.length && (n < 4 || performance.now() - t0 < 5); n++) { const o = K.E[KEPT.q++], e = G.ents.find(e => e.id == o.i); if (e && !!e.mon == !!o.m) keptLay(e, o) }
  if (KEPT.q < K.E.length) return false;
  KEPT.q = null; keptThings(K);
  if (typeof endKept == 'function') endKept();
  return true;
}
/* a night from the history (or one this page was not in): everyone made again from the results and the record */
function keptBuild(R, K) {
  G.gibs = []; G.blood = []; FX.parts = []; G.chg = new Map();
  if (!keptOK(K)) { G.ents = []; return }
  G.ents = K.E.map(o => {
    let e;
    if (o.m) { e = mkMonster({id: o.i, mtype: mtypeOf(o), pos: [...o.p], yaw: o.y, life: o.f || 1, maxLife: o.ml || 100, skin: o.sk || 0}); if (o.dp && isSkin(e)) Object.assign(e, {form: 1, fm: 1, dis: cleanAp(o.dp)}); if (o.wa && isShrike(e)) Object.assign(wingOf(e), o.wa == 4 ? {air: 1, k: 1} : {perch: o.wa}); Object.assign(e, {tree: o.tree, tr: o.tr, climb: o.cl, cp: o.cp, ta: o.ta}) }
    else {
      const p = R.P.find(p => p.id == o.i) || {n: o.x && o.x.n, ap: o.x && o.x.ap};
      e = mkHunter({id: o.i, ap: cleanAp(p.ap), name: p.n, pos: [...o.p], yaw: o.y}); e.lt = null;
      Object.assign(e, {lt: o.lt || null, nvg: flareIn(o.nv) || null, helm: o.hm || null, amr: flareIn(o.ar) || null, back: o.bs || null, wt: o.wt || null, hip: o.hp || [], ...(o.pk ? {pk: {...o.pk}} : {}), belt: o.be || 0, sleeve: o.sv || 0, life: o.f || 0, crouch: !!o.c, prone: !!o.pn, seat: o.se || null, away: !!o.aw, how: o.hw});
      kitSoon(e.ap);
    }
    e.look = e.yaw; e.vel = [0, 0, 0]; e.tool = o.tl || null; e.state = o.s; e.end = {p: [...o.p], y: o.y};
    if (!e.mon) refreshHold(e);
    keptLay(e, o); return e;
  });
  /* the things of that night: what was picked up, put down, thrown or knocked over */
  for (const [i, v] of K.D || []) if (!v || Array.isArray(v.p)) { putItem(i, v); G.chg.set(i, v) }
  for (const k of K.R || []) { const [x, z] = String(k).split('_').map(v => v / 20); if (isFinite(x + z)) takeRock(x, z) }
  campsApply(K.C); mfKept(K.MF); keptThings(K);
}
function keptLay(e, o) {
  const moved = dist(e.pos, o.p) > .05 || e.rig.first;
  e.pos = [...o.p]; e.vel = [0, 0, 0]; e.gore = o.go || 0; e.nos = +o.ns || 0; e.chr = o.cx || 0; e.brn = 0; e.anim = null;
  if (o.lb) { e.limb = [...o.lb]; e.brk = [...o.bk]; e.wound = [...o.w]; e.bnd = Array.isArray(o.bn) ? [...o.bn] : null; e.cut = o.lb.map(v => v ? 0 : 1); e.headless = o.hl || 0; e.torn = o.to || null; if (e.torn) e.tornG = 1; e.tagAt = Array.isArray(o.tg) && o.tg.length == 4 && o.tg.every(isFinite) ? o.tg.slice(0, 3) : null; e.tagA = o.tg ? o.tg[3] : 0 }
  if (!o.b) { if (moved) keptStand(e, o.y); return }
  e.state = o.s; bodyLay(e, o.p, o.b);
  e.brA = 0;   // (no breath in it yet: keptBreath)
  e.kept = 1;
  /* its place is where it lies: what a camera, a light or a mark on the map goes by */
  const c = e.rig.w.pel; if (c && e.state == 'dead') e.pos = [c[0], min(c[1], max(o.p[1], surf(c[0], c[2], c[1] + .3))), c[2]];
}
/* a body laid exactly as joints say, asleep: nothing falls again */
function bodyLay(e, p, b) {
  const st = e.state, g = e.rig;
  /* a rig that has never been posed: stand it up once, the ragdoll needs the scale and the joints to start from */
  if (!g.P.pel || g.first) { e.state = 'ok'; for (let i = 0; i < 2; i++) g.update(e, .033, surf); e.state = st }
  const k = g.k || 1;
  if (!g.rag) g.ragStart({pos: mul(e.pos, 1 / k), vel: [0, 0, 0]});
  const r = g.rag; let i = 0;
  for (const q of RAGK) { const a = [0, 1, 2].map(j => p[j] / k + b[i++] / 1e3); r.p[q] = a; r.o[q] = [...a]; r.pp[q] = [...a] }
  r.sleep = 1; r.still = 9; r.calm = 1; g.mix = 0; g.first = 0; g.clk = 0; g.ws = null;
  e.deadT = 20; e.frozen = 1;
  keptPose(e); for (let n = 0; n < 12; n++) keptPose(e, .1);   // (the fingers ease into their curl)
}
/* the bones from the joints as they are, with no physics in between (41 ragStep would start the water pushing again) */
function keptPose(e, dt = .033) { const g = e.rig; g.ragStep = g.ragWrite; try { g.update(e, dt, surf) } finally { delete g.ragStep } }
/* alive and on their feet (or crawling): back where they stood as it ended */
function keptStand(e, yaw) {
  if (e.state != 'crawl' && e.state != 'tree' && alive(e)) e.state = 'ok';
  Object.assign(e, {st: 0, act: null, use: null, useP: null, brb: null, an: null, ground: e.state != 'tree', vel: [0, 0, 0], charge: 0, roarT: 0, jaw: 0, stum: 0, bmp: 0, fl: 0});
  if (e.away) return;   // (someone cut off stands as they stood, 94c-leave)
  e.yaw = yaw; e.look = yaw; e.rig.first = 1;
}
/* blood, torn-off parts */
function keptThings(K) {
  if (Array.isArray(K.B)) G.blood = K.B.filter(b => Array.isArray(b) && b.every(isFinite)).slice(0, 110).map(b => ({p: [b[0], b[1], b[2]], r: b[3], k: 1}));
  if (!Array.isArray(K.P)) return;
  G.gibs = K.P.slice(0, 160).map(a => {
    const k = a[1], L = KEPT_GIB[k], own = G.ents.find(e => e.id == a[0]); if (!L || !own || a.length != 5 + 7 * L.length || !a.slice(2).every(isFinite)) return null;
    const pos = a.slice(2, 5), rig = new Rig(false), B = rig.B, bk = keptK(own) * (k == 'head' ? own.rig.hs || 1 : 1) /* (heads have a size of their own, 39c) */; rig.P = {};
    L.forEach((b, j) => { const q = a.slice(5 + j * 7, 9 + j * 7), l = hypot(...q) || 1, R = keptQM(q.map(v => v / l)), o = b * 16; for (let c = 0; c < 3; c++) { B[o + c * 4] = R[c * 3] * bk; B[o + c * 4 + 1] = R[c * 3 + 1] * bk; B[o + c * 4 + 2] = R[c * 3 + 2] * bk; B[o + 12 + c] = pos[c] + a[9 + j * 7 + c] / 1e3 } B[o + 15] = 1 });
    /* every other bone goes with the nearest of these: the skin at the cut hangs on them a little */
    for (let b = 0; b < 18; b++) if (!L.includes(b)) B.copyWithin(b * 16, L[0] * 16, L[0] * 16 + 16);
    for (let b = 18; b < BN; b++) B.copyWithin(b * 16, L[1] * 16, L[1] * 16 + 16);
    if (k == 0 || k == 1) { rig.rag = {}; for (let n = 0; n < 12; n++) rig.fingers({state: 'dead', hold: []}, .1); rig.rag = null }
    return {name: own.name, rig: {B}, pos, ap: own.ap, only: k == 'head' ? -1 : k, gib: k == 'head' ? 'head' : 'limb', gore: .8, state: 'dead', mon: false, rest: 1, it: {k: k == 'head' ? '_head' : k < 2 ? '_arm' : '_leg', p: [...pos], v: [0, 0, 0], d: [0, 1, 0]}};
  }).filter(Boolean);
}
const keptK = e => e.rig.k || 1;
/* a unit quaternion as the 3x3 the bones are written in (columns first) */
const keptQM = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];

/* ---------- while the results show ---------- */
/* the living: they breathe (the rig does that), look about in the first light, and someone lying hurt still breathes */
function keptLive(dt) {
  for (const e of G.ents) {
    if (e.out || e.state == 'dead' || e.away) continue;
    if (e.kept) { keptBreath(e); continue }
    const y0 = e.end ? e.end.y : e.yaw, s = e.id * 1.7;
    e.look = dampA(e.look ?? y0, y0 + .5 * sin(T0 * .21 + s) * sin(T0 * .083 + s * 2), 1.4, dt); e.pitch = .05 * sin(T0 * .31 + s);
    if (e.mon) e.eye = damp(e.eye || 0, .25 + .12 * sin(T0 * .6), 2, dt);
  }
}
function keptBreath(e, a = .006 * sin(T0 * 1.7 + e.id)) {
  const r = e.rig.rag; if (!r) return; const d = a - (e.brA || 0); e.brA = a;
  for (const [q, w] of [['che', 1], ['shL', .8], ['shR', .8], ['nec', .5], ['spi', .5]]) { r.p[q][1] += d * w; r.pp[q][1] += d * w }
  keptPose(e, .016);
}

/* ---------- the history of nights ---------- */
/* The list of nights ('hist') stays light, because it is read and written whole at every night's end. The paths and the
   record of how everything lay are kept beside it, one entry a night ('kn_' + when it ended), for the latest nights. */
const keptKey = R => 'kn_' + R.at;
function keptSave(R, K) {
  if (!R || !R.at || RS.hist) return;
  const L = (store.get('kn', []) || []).filter(at => at != R.at); L.unshift(R.at);
  for (const at of L.splice(KEPT_NIGHTS)) store.del('kn_' + at);
  store.set('kn', L); store.set(keptKey(R), {K, tr: [...R.P, ...R.M].map(p => p.tr || 0), lvs: R.P.map(p => p.lvs || 0)});
}
/* a night's end goes on the list without its paths (they are in the entry beside it) */
const keptLight = R => ({...R, P: R.P.map(({tr, lvs, ...p}) => p), M: R.M.map(({tr, ...m}) => m)});
function keptLoad(R) {
  const x = store.get(keptKey(R), null); if (!x) return null;
  if (Array.isArray(x.tr)) [...R.P, ...R.M].forEach((p, i) => { if (Array.isArray(x.tr[i])) p.tr = x.tr[i] });
  if (Array.isArray(x.lvs)) R.P.forEach((p, i) => { if (Array.isArray(x.lvs[i])) p.lvs = x.lvs[i] });
  return keptOK(x.K) ? x.K : null;
}
/* "Forget all of them" (90-menu-ui) */
function keptForget() { for (const at of store.get('kn', []) || []) store.del('kn_' + at); store.del('kn') }
/* the host's record arrives: laid out by keptTick once the results are there */
Net.on.rest = m => {
  if (LB.host || LB.hostId && m.from != LB.hostId || !keptOK(m.K)) return;
  if (m.R) { endGuest(m); return }   // (let back in on the results: the whole night comes with it, 92e)
  if (G.phase != 'rise' && !(G.phase == 'play' && G.winner) && !(G.phase == 'res' && !RS.hist)) return;
  if (G.R && G.R.at != m.K.at) return;
  keptHave(m.K);
};

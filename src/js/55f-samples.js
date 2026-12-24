/* ===== Objectives: the samples are carried (docs/work/drops.md, owner messages 227 to 230) =====
   "Make sure that when you're collecting things that you actually have to carry them. Like somebody has to carry them."
   Every place holds one sample case, some of them shut away until the work there is done. All of them have to lie in the drop
   zone: open ground near the start, red flares and red smoke on it (and room for a helicopter). When the last one is
   there the night is won, whoever is or is not there to see it (message 230).
   One case goes on the back: a little slower, and you can still run and fight. The second fills your hands: no running, no
   swinging, no shooting, and from the third on you hardly get along. One press puts down what is in your way. Knocked down, grabbed or
   killed, everything falls where you are. A case cannot be lost: out of deep water it comes ashore, and from over the edge
   it turns up where it came from.
   The host's, in G.md, by number of the job (all of it in modeWire): op 1 when the work there is done, cr who has
   it on them, cs where it lies when it is not where it began, br who took it last, d 1 when it is in. */
const DZ = {r: 6.5, pad: 5};
const smpArr = () => { const D = G.md; D.op ||= []; D.cr ||= []; D.cs ||= []; D.br ||= []; return D };
const handsOnHip = id => { const e = G.ents.find(h => h.id === id); if (e) refreshHold(e) };   // (what they held hangs at the belt while both hands are full)
const smpOut = (x, i) => !x.t || !!(G.md.op && G.md.op[i]);
/* how many cases somebody has on them; from two on both hands are full */
const loadOf = e => { const C = G.md && G.md.cr; if (!C || !e || e.mon || !jobsOf()) return 0; let n = 0; for (const c of C) if (c === e.id) n++; return n };
const handsFull = e => loadOf(e) > 1;
const LOAD_WALK = [1, .9, .7, .5, .35, .3, .27, .25, .23], loadWalk = e => LOAD_WALK[loadOf(e)] || LOAD_WALK[8];
const smpPos = (x, i) => G.md.cs && G.md.cs[i] || x.h;
/* what they want to do with their hands full: walk. A swing or a shot does not come (hunterStep, and the guest's own legs in 72-netsync) */
function fullHands(e, I) {
  if ((I.atk || I.thr || I.aim) && e === G.me && !(e.fhT > T0)) { e.fhT = T0 + 6; const k = dropKey(); say('Your hands are full.' + (k ? ' ' + k + ' puts the cases down.' : ''), 3) }
  return {...I, run: 0, atk: 0, thr: 0, aim: 0};
}
const dropKey = () => DEV == 'touch' ? '' : DEV == 'pad' ? padName(padMap().drop) : keyName(S.keys.drop);
/* lying about, free to take */
const smpLies = (x, i) => !G.md.d[i] && !(G.md.cr && G.md.cr[i]) && smpOut(x, i);

/* ---------- where ---------- */
/* the drop zone: the most open, flattest dry ground close to where everybody starts */
function dropSpot(rnd, J) {
  let b = null, bs = -1e9;
  for (let t = 0; t < 90; t++) {
    const a = rnd() * TAU, r = 26 + rnd() * 40, x = -4 + cos(a) * r, z = sin(a) * r; if (!spotOK(x, z, 0, 2.2) || J.some(j => hypot(j.p[0] - x, j.p[2] - z) < 24)) continue;
    const h = terrainH(x, z); let s = -r * .05, n = 0;
    for (let k = 0; k < 12; k++) { const A = k * TAU / 12, R = k % 2 ? 4.5 : 8, X = x + cos(A) * R, Z = z + sin(A) * R; s -= abs(terrainH(X, Z) - h) * 1.6; if (waterAt(X, Z) != null || rimDist(X, Z) > -20) s -= 20; if (propHit([X, terrainH(X, Z) + .6, Z], .5)) s -= 3 }
    treesNear(x, z, q => { if (hypot(q.x - x, q.z - z) < 8) n++ }); s -= n * 1.5; if (!dryLine(-4, 0, x, z)) s -= 12;
    if (s > bs) { bs = s; b = [x, h, z] }
  }
  return b || [-14, terrainH(-14, 0), 0];
}
/* where a case stands at its place: on the bench where the job is, or on the ground beside it */
function caseSpot(k, p, r) {
  const inside = r && /barn|cabin|house/.test(r.t) && k != 'fire';
  if (k == 'case') return [p[0], surf(p[0], p[2], p[1] + .3), p[2]];
  /* (indoors: beside the thing, toward the middle of the room) */
  if (inside) { const a0 = atan2(r.x - p[0], r.z - p[2]); for (const R of [.7, .5]) for (let i = 0; i < 7; i++) { const a = a0 + (i % 2 ? -1 : 1) * ceil(i / 2) * .5, x = p[0] + sin(a) * R, z = p[2] + cos(a) * R, y = surf(x, z, p[1] + .3); if (y > r.h - .1 && abs(y - p[1]) < 1.1) return [x, y, z] } return [p[0], surf(p[0], p[2], p[1] + .3), p[2]] }
  for (const R of [1.3, 1.7]) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + atan2(p[2], p[0]) + PI, x = p[0] + cos(a) * R, z = p[2] + sin(a) * R, y = surf(x, z, p[1] + .3); if (abs(y - p[1]) < .7 && !propHit([x, y + .3, z], .2)) return [x, y, z] }
  return [p[0] + 1.3, surf(p[0] + 1.3, p[2], p[1] + .3), p[2]];
}
/* the k-th case that came in: two rows at the side of the drop zone, the middle stays free */
const dropSlot = k => { const Z = jobsOf().Z, x = Z[0] + DZ.pad - .45 * floor(k / 4), z = Z[2] - .9 + .6 * (k % 4); return [x, surf(x, z, terrainH(x, z) + .3), z, 0] };
/* a case let go of at (x,z): there, or where nobody could get at it any more, the nearest place where they can */
function caseRest(x, y, z, home) {
  const bad = (x, z) => nowhere(x, z) || rimDist(x, z) > -3 || (w => w != null && w - terrainH(x, z) > .8)(waterAt(x, z));
  if (!bad(x, z)) { const h = surf(x, z, y + .5); return [x, h, z] }
  for (let R = 2; R < 60 && !nowhere(x, z); R += 2) for (let k = 0; k < 14; k++) { const a = k * TAU / 14 + R, X = x + cos(a) * R, Z = z + sin(a) * R; if (!bad(X, Z) && sigOK(X, Z, .5) && rimDist(X, Z) < -6) return [X, terrainH(X, Z), Z] }
  return [...home];
}

/* ---------- taking, putting down, bringing in (host; the prompts on every page) ---------- */
function smpAct(e, S) {
  if (loadOf(e) && dist2(S.Z, e.pos) < DZ.r - .5 && abs(S.Z[1] - e.pos[1]) < 3) return {a: 'smpin', t: .7, s: loadOf(e) > 1 ? 'Hold to put the sample cases down here' : 'Hold to put the sample case down here', p: S.Z};
  const f = dirOf(e.look); let b = null, bd = 1.9;
  S.T.forEach((x, i) => { if (!smpLies(x, i)) return; const p = smpPos(x, i), d = dist2(p, e.pos); if (d < bd && abs(p[1] - e.pos[1]) < 1.9 && (d < .8 || ((p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2]) / d > .1)) { bd = d; b = {a: 'smp', i, t: .7, s: loadOf(e) ? 'Hold to take this sample case too' : 'Hold to take the sample case', p: [p[0], p[1] + .25, p[2]]} } });
  /* (another thing on the ground that you look at more: that one) */
  if (b && !e.ai && G.items.some(i => !i.fly && i.k != 'boulder' && dist2(i.p, e.pos) < 2 && abs(i.p[1] - e.pos[1]) < 2 && lookOff(e, i.p) < lookOff(e, b.p) - .12)) return null;
  return b;
}
function smpTake(e, i) {
  const S = jobsOf(), x = S && S.T[i], D = smpArr(); if (!x || G.winner || e.state != 'ok' || !smpLies(x, i) || dist2(smpPos(x, i), e.pos) > 3) return;
  D.cr[i] = e.id; D.br[i] = e.id; D.cs[i] = null; emit('snd', {n: 'pick', p: e.pos}); modeSend({e: 'smpt', i, by: e.id});
}
/* put down n of them (all: 9), the ones in the hands first */
function smpPut(e, n = 9, soft = 1) {
  const S = jobsOf(), D = S && smpArr(); if (!S) return 0;
  const L = D.cr.map((c, i) => c === e.id ? i : -1).filter(i => i >= 0).slice(-n); if (!L.length) return 0;
  const f = add(e.pos, [0, soft ? .5 : 1, 0]); let P = e.pos; if (!P.every(Number.isFinite)) P = S.Z;
  L.forEach((i, k) => {
    const a = e.yaw + (soft ? 0 : 2) + (k % 2 ? -1 : 1) * ceil(k / 2) * .7, R = .75 + .3 * floor(k / 5), r = caseRest(P[0] + sin(a) * R, P[1], P[2] + cos(a) * R, S.T[i].h);
    D.cr[i] = null; D.cs[i] = [...v2(r), r2(a)];
  });
  emit('snd', {n: soft ? 'drop' : 'thud', p: e.pos}); modeSend({e: 'smpd', L, f: v2(f), by: e.id}); return L.length;
}
/* the work at a place is done: the case there can be taken */
function workDone(e, i) {
  const D = smpArr(), x = jobsOf().T[i]; if (D.op[i]) return false;
  D.op[i] = 1; (D.by ||= [])[i] = e ? e.id : 0; modeSend({e: 'work', i, by: e ? e.id : 0}); return true;
}
/* the host, every step: whoever is down, held, gone or swimming loses what they carry; what lies in the drop zone is in */
function smpStep(S) {
  const D = smpArr();
  for (const id of new Set(D.cr.filter(c => c))) {
    const e = G.ents.find(h => h.id === id);
    if (!e) { D.cr.forEach((c, i) => { if (c === id) { D.cr[i] = null; D.cs[i] = null } }); modeSend({e: 'smpd', L: [], by: 0}); continue }
    if (e.state != 'ok' || !alive(e) || e.kst || e.left || e.away) smpPut(e, 9, 0); else if (e.wsw && loadOf(e) > 1) smpPut(e, loadOf(e) - 1, 0);
  }
  S.T.forEach((x, i) => {
    const p = D.cs[i]; if (!p || D.d[i] || D.cr[i] || dist2(p, S.Z) > DZ.r || abs(p[1] - S.Z[1]) > 4) return;
    D.cs[i] = v2(dropSlot(jobsDone())); D.d[i] = 1; modeSend({e: 'smpi', i, by: D.br[i] || 0});
  });
}

/* ---------- what everybody is told ---------- */
function smpFx(ev) {
  if (ev.by) handsOnHip(ev.by);
  const S = jobsOf(), me = G.me, D = G.md, by = G.ents.find(h => h.id == ev.by), mine = by && by === me, who = mine ? 'You' : by ? cleanName(by.name) || 'Someone' : 'Someone', x = S && S.T[ev.i], on = me && !me.mon && alive(me);
  if (!S) return;
  const mv = D.mv ||= {};
  if (ev.e == 'smpd') for (const i of ev.L || []) mv[i] = {f: ev.f, t: T0};
  if (ev.e == 'smpi') mv[ev.i] = {f: add(S.Z, [0, .6, 0]), t: T0};
  if (ev.e == 'work' && x) { modeTone('find', ev.i); if (on) say(who + ' ' + x.d + '. The sample case there can be taken now.', 5) }
  if (ev.e == 'smpt') {
    if (mine) { const n = loadOf(me), k = dropKey();
      if (n == 1) say('Bring it to the red smoke near where you started.', 5);
      else if (n == 2) say('Both hands are full: no running, no fighting. ' + (k ? k + ' puts it down.' : 'The button for putting things down frees them.'), 6);
      else if (n == 3) say('Too heavy to get far with. Somebody could help you.', 5) }
  }
}

/* ---------- AI people ---------- */
/* nothing left to fetch: beside the nearest one who carries, two of them to one at most */
function smpGuard(e, I) {
  const C = [...new Set((G.md.cr || []).filter(c => c && c !== e.id))].map(id => G.ents.find(h => h.id === id)).filter(h => h && alive(h)).sort((a, b) => dist2(a.pos, e.pos) - dist2(b.pos, e.pos))[0]; if (!C) return false;
  if (hunters().filter(h => h !== e && h.ai && alive(h) && h.ai.gd === C.id && h.ai.gdt > G.t - 2).length > 1) return false;
  const A = e.ai, a = C.yaw + PI + (e.id % 2 ? .8 : -.8), T = [C.pos[0] + sin(a) * 2.4, C.pos[1], C.pos[2] + cos(a) * 2.4], d = dist2(T, e.pos); A.gd = C.id; A.gdt = G.t; A.why = 'escort';
  if (d > 1.2) go(e, I, T, d > 9 && e.en > 20, .8); return true;
}
function smpCarry(e, S, A, I, face) {
  const d = dist2(S.Z, e.pos); A.why = 'carry';
  if (d > 4.2) { go(e, I, S.Z, d > 25 && e.en > 35 && !handsFull(e), 3); return true }
  face(S.Z, .3); const q = interact(e); if (q && q.a == 'smpin') useOn(e, I); return true;
}
/* somebody who goes with you takes one as well when there is one right there, and puts it down in the drop zone */
function smpFollow(e, A, I, face) {
  const S = jobsOf(); if (!S || G.winner || !arms(e)) return false;
  if (loadOf(e)) return dist2(S.Z, e.pos) < 26 ? smpCarry(e, S, A, I, face) : false;
  let b = -1, bd = 9; S.T.forEach((x, i) => { if (smpLies(x, i)) { const d = dist2(smpPos(x, i), e.pos); if (d < bd && !hunters().some(h => h !== e && h.use && h.use.k == 'smp' && dist2(h.pos, smpPos(x, i)) < 2.2)) { bd = d; b = i } } });
  if (b < 0) return false;
  const p = smpPos(S.T[b], b); A.why = 'task'; if (bd > 1.3) go(e, I, p, 0, .9); else { face(p, .2); const q = interact(e); if (q && q.a == 'smp') useOn(e, I); else return false } return true;
}

/* ---------- what it looks like ---------- */
/* the case: a flat hard case with metal edges, a handle and two catches, a white label with a red stripe */
function smpMesh() {
  if (MS.smp) return;
  const m = new Mesh(), Y = .165;
  box(m, [0, Y, 0], [.215, .148, .068], I3, L.PAINT, {us: 1.1});
  for (const s of [-1, 1]) { box(m, [s * .213, Y, 0], [.007, .153, .073], I3, 26); box(m, [0, Y + s * .147, 0], [.219, .007, .073], I3, 26) }
  box(m, [0, Y, 0], [.2175, .1505, .004], I3, 26);                                                   // the seam all round
  for (const s of [-1, 1]) { box(m, [s * .12, Y + .152, 0], [.02, .012, .03], I3, 26); box(m, [s * .12, .012, 0], [.03, .012, .05], I3, 20) }
  m.tube([[-.075, Y + .15, 0], [-.07, Y + .192, 0], [-.045, Y + .205, 0], [.045, Y + .205, 0], [.07, Y + .192, 0], [.075, Y + .15, 0]], [.008, .009, .011, .011, .009, .008], 7, 20, {ur: 1});
  for (const s of [-1, 1]) { box(m, [.03, Y + .02, s * .0695], [.085, .055, .0016], I3, L.BIRCH, {us: 2}); box(m, [.03, Y - .012, s * .0713], [.085, .011, .0012], I3, 21) }
  MS.smp = m.build();
}
const qYaw = a => qY(a);
/* the ones that lie about, and those that are in */
function smpLights(S, cam, parts, props) {
  const D = G.md, mv = D.mv || {};
  S.T.forEach((x, i) => {
    if (D.cr && D.cr[i] || !D.d[i] && !smpOut(x, i)) return;
    let p = smpPos(x, i); const yaw = p[3] ?? i * 1.3, d = dist(p, cam), m = mv[i]; if (d > 90) return;
    if (m && T0 - m.t < .4) { const u = clamp((T0 - m.t) / .35); p = [lerp(m.f[0], p[0], u), lerp(m.f[1], p[1], u * u), lerp(m.f[2], p[2], u)] }
    if (props) { smpMesh(); props.push({m: 'smp', p, q: qYaw(yaw), ts: 1}) }
    /* a small blue light on it that blinks slowly */
    if (!D.d[i] && d < 60) { const b = smooth(.75, 1, sin(T0 * 2.6 + i)); if (b > 0) parts.push({p: add(p, [0, .36, 0]), s: .035 + d * .004, t: 0, c: [.5 * b, 1.3 * b, 3 * b, 1]}) }
  });
}
/* on somebody: the first on the back, the second by its handle in the hand, the others piled on the first */
function smpHeld(e, props) {
  const n = loadOf(e), P = e.rig.w; if (!n || !P || !P.che || !P.pel) return; smpMesh();
  const f = norm([P.fw[0], 0, P.fw[2]]), up = norm(sub(P.che, P.pel)), k = sizeOf(e), y = atan2(f[0], f[2]);
  if (!(e === CAMV.hide)) for (let j = 0, b = 0; j < n; j++) { if (j == 1) continue; const col = floor(b / 3), row = b % 3; b++; props.push({m: 'smp', p: add(madd(madd(P.che, f, -(.2 + .15 * col) * k), up, (-.3 + .315 * row) * k), [0, 0, 0]), q: m3q(basisUp(up, f)), ts: 1}) }
  if (n > 1) { const H = okL(e, 1) ? P.haR : P.haL; if (H) props.push({m: 'smp', p: add(H, [0, -.37, 0]), q: qYaw(y + PI / 2), ts: 1}); if (e.tool) phBelt(e, okL(e, 1) ? 1 : 0, P, props) }
}
/* (a case upright along the back: its height along the spine, its flat side to it) */
const basisUp = (u, f) => { const x = norm(cross(u, f)), z = norm(cross(x, u)); return [...x, ...u, ...z] };
/* the drop zone: red flares on the ground round a free middle, the column of smoke over them */
function dropLights(S, cam, LC, parts, dt) {
  const Z = S.Z, d = dist(Z, cam); flareSigns(Z, d, cam, parts, LC, 5);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .5, x = Z[0] + cos(a) * DZ.r, z = Z[2] + sin(a) * DZ.r; groundFlare([x, terrainH(x, z) + .1, z], d, k, k % 2 ? null : LC, parts, dt, 960 + k) }
}

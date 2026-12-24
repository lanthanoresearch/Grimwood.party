/* ===== Objectives: all of them at once (docs/work/drops.md, owner messages 227 to 230) =====
   "They all exist. They don't pop up in a certain order." As many places as the host chose (setup.goals, 1 to 8) stand in
   the woods from the first second, each with something to do and a signal of its own: a lamp on the ground and a can of blue
   smoke beside it. Anybody does any of them, in any order, several at a time.
   A place that is done keeps its smoke until somebody puts the signal out at the lamp (a few seconds held). That is a
   thing of its own: before or after, it never does or undoes the job, and it is out for everybody and for good. Leave
   them all burning and you no longer know which is which; or split up, forget the signals and be quick.
   The night is one stage of the kind 'jobs' (55-modes): S.T is the list, G.md.d[i] is 1 when it is finished, G.md.by[i] who
   did the work, G.md.sg[i] 1 when its signal is out.
   What each of them holds is a sample case, some of them shut away until the work there is done, and all of them have to be
   carried to the drop zone: 55f-samples. There d[i] is 1 when the case is in, and op[i] when the work is done.
   setup.mis says that the host plays by these rules. A host with the page from before has no such thing in its setup: then
   the old chain of stages is played (modePlan), on every page alike. The list itself goes with every 'mode' event and in the
   full state (modeWire: J), so pages of different versions never disagree about what is where. */
const JOBS = {
  /* n: in the list, w: after 'Hold to', d: who did what, t: seconds, at: at which kind of place ('' is out in the woods) */
  case: {n: 'Take the sample case', w: 'take the sample case', d: 'took the sample case', t: 0, at: /./},
  box: {n: 'Dig up the box', w: 'dig up the box', d: 'dug up the box', t: 8, at: /^$|camp/},
  crate: {n: 'Break open the crate', w: 'break open the crate', d: 'broke open the crate', t: 6, loud: 1, at: /^$|barn|wreck/},
  gen: {n: 'Fix the generator', w: 'fix the generator', d: 'fixed the generator', t: 8, loud: 1, at: /barn|cabin|house/},
  valve: {n: 'Close the gas valve', w: 'close the gas valve', d: 'closed the gas valve', t: 6, at: /barn|cabin|house/},
  line: {n: 'Mend the telephone line', w: 'mend the telephone line', d: 'mended the telephone line', t: 8, at: /^$|lamp/},
  beacon: {n: 'Start the beacon', w: 'start the beacon', d: 'started the beacon', t: 7, loud: 1, at: /^$|lamp/},
  /* (a burning torch does it in a moment, 54-fires; without one there are matches with the wood, so it can always be done) */
  fire: {n: 'Light the campfire', w: 'light the campfire', d: 'lit the campfire', t: 8, at: /camp/},
};
const JOB_WORK = ['box', 'crate', 'gen', 'valve', 'line', 'beacon', 'fire'];
/* the kind of place, and no more than that: which barn it is, you find out by looking */
const JOB_IN = {barn: 'in a barn', cabin: 'in a cabin', house: 'in a house', wreck: 'by an old car', lamp: 'by a lamp post', camp: 'at a campsite'};
const jobsOf = () => { const S = G.mp && G.mp.S[0]; return S && S.k == 'jobs' ? S : null };
const jobsDone = () => { const S = jobsOf(); return S ? S.T.filter((x, i) => G.md.d[i]).length : 0 };
const jobsLeft = () => { const S = jobsOf(); return S ? S.T.length - jobsDone() : 0 };
const sigOut = i => !!(G.md && G.md.sg && G.md.sg[i]);

/* ---------- where they are (every page alike, from the night's seed) ---------- */
/* an open spot in the woods, away from the others */
function jobOpen(rnd, J) {
  const R = clamp(WR * .4, 240, 420);
  let last = null;
  for (let t = 0; t < 260; t++) {
    const a = rnd() * TAU, r = lerp(90, R, sqrt(rnd())), x = cos(a) * r, z = sin(a) * r, gap = 130 * (1 - t / 260);
    if (J.some(j => hypot(j.p[0] - x, j.p[2] - z) < gap) || !spotOK(x, z)) continue;
    last = [x, terrainH(x, z) + .1, z]; if (t > 150 || dryLine(0, 0, x, z)) return last;
  }
  return last || openFar(rnd, 90);
}
/* flat, dry, empty ground close to something that stands there (spotOK keeps ten metres off every camp and lamp post) */
function sigOK(x, z, cl, r) {
  if (r && r.t == 'camp') { const [u, w] = toLoc(r, x, z); if (abs(u) < 1.7 && abs(w) < 1.8) return false }
  const h = terrainH(x, z); if (rimDist(x, z) > -40 || waterAt(x, z) != null || abs(terrainH(x + 1, z) - h) > .6 || abs(terrainH(x, z + 1) - h) > .6 || surf(x, z, h + 3) > h + .15 || propHit([x, h + .5, z], cl * .6)) return false;
  let t = 0; treesNear(x, z, q => { if (hypot(q.x - x, q.z - z) < (q.r || .4) + cl) t = 1 }); return !t;
}
/* where the lamp and the smoke stand: beside a building, never inside it; outdoors a few steps from the job, so that the two
   are never in each other's way under your hand */
function sigSpot(p, r) {
  const big = r && /barn|cabin|house/.test(r.t), c = big ? [r.x, r.z] : [p[0], p[2]], a0 = big ? atan2(-r.z, -r.x) : atan2(-p[2], -p[0]);
  for (const cl of [1.2, .5]) for (const R of big ? [r.R + 2.5, r.R + 4, r.R + 1.5] : [4.4, 5.4, 3.6]) for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? -1 : 1) * ceil(k / 2) * TAU / 12, x = c[0] + cos(a) * R, z = c[1] + sin(a) * R;
    if (sigOK(x, z, cl, r)) return [x, terrainH(x, z), z];
  }
  const R = big ? r.R + 2.5 : 4.4, x = c[0] + cos(a0) * R, z = c[1] + sin(a0) * R; return [x, terrainH(x, z), z];
}
/* the night's jobs: about half of them simply hold a case, the others want work first; no kind of work twice until all have
   been. Places as far from each other as they go, those reached on dry land first */
function jobPlan(s, rnd, P) {
  const n = setGoals(s), J = [], dry = modePlaces.k && modePlaces.k.W;
  const deck = JOB_WORK.map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]), nc = n == 1 ? rnd() < .5 ? 1 : 0 : round(n / 2);
  const K = [...Array(n - nc)].map((_, i) => deck[i % deck.length]).concat(Array(nc).fill('case'));
  for (let k of K) {
    const open = JOBS[k].at.test('') || k == 'case';
    let r = null, bs = -1e9;
    if (!open || rnd() < .6) for (const q of P) {
      if (!JOBS[k].at.test(q.t) || J.some(j => j.r === q)) continue;
      const d = J.reduce((m, j) => min(m, hypot(j.p[0] - q.x, j.p[2] - q.z)), 1e9), v = min(d, 260) + (dry && dry.get(q) ? 120 : 0) + min(hypot(q.x, q.z), 120) - 2 * max(0, hypot(q.x, q.z) - 380) + rnd() * 80 - (d < 45 ? 1e3 : 0);
      if (v > bs) { bs = v; r = q }
    }
    if (r && bs < -400) r = null;
    if (!r && !open) k = 'box';   // (no such building in these woods, or all taken: something out in the open instead)
    const p = r ? k == 'fire' ? fireP(r) : taskAt(r) : jobOpen(rnd, J);
    J.push({k, r, p, s: sigSpot(p, r), h: caseSpot(k, p, r)});
  }
  /* (in the list they stand in no order that would tell where they are) */
  return J.map(j => [rnd(), j]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
}
/* the list as it goes over the network, and back */
const jobRow = j => [j.k, ...v2(j.p), ...v2(j.s), j.r ? j.r.i : null, j.r ? j.r.j : null, ...v2(j.h)];
function jobStage(J) {
  const T = J.map(a => {
    const k = JOBS[a[0]] ? a[0] : 'case', r = a[7] != null ? reg(a[7], a[8]) : null; if (k == 'fire' && r) r.cold = 1;
    return {...JOBS[k], k: 'job', j: k, p: [a[1], a[2], a[3]], sg: [a[4], a[5], a[6]], h: [9, 10, 11].every(k => Number.isFinite(a[k])) ? [a[9], a[10], a[11]] : [a[1], a[2], a[3]], ri: r ? [r.i, r.j] : null, nm: r && PLACE_NM[r.t] || 'the clearing', in: r && JOB_IN[r.t] || 'out in the woods'};
  });
  return {k: 'jobs', T, J, need: T.length};
}
const jobsPlan = (s, rnd, P) => { const J = jobPlan(s, rnd, P); return {...jobStage(J.map(jobRow)), Z: v2(dropSpot(rnd, J))} };
/* a page whose own list is not the host's (another version of the game): the host's it is */
function jobsTake(J, Z) {
  if (!Array.isArray(J) || !G.mp || !J.every(a => Array.isArray(a) && typeof a[0] == 'string' && a.slice(1, 7).every(Number.isFinite))) return;
  const S = jobsOf(); if (!Array.isArray(Z) || !Z.every(Number.isFinite)) Z = S && S.Z || [-14, terrainH(-14, 0), 0];
  if (S && JSON.stringify(S.J) == JSON.stringify(J) && JSON.stringify(S.Z) == JSON.stringify(Z)) return;
  G.mp.S = [{...jobStage(J), Z}];
}

/* ---------- doing them (host; the prompts on every page) ---------- */
function jobAct(e, S) {
  let b = smpAct(e, S), bd = 2.3; if (b) return b;
  S.T.forEach((x, i) => { const d = dist2(x.p, e.pos); if (!G.md.d[i] && !smpOut(x, i) && d < bd && abs(x.p[1] - e.pos[1]) < 2.2) { bd = d; b = {a: 'mode', i, st: G.md.st, t: x.j == 'fire' && e.lt && e.lt.k == 'torch' && e.lt.lit ? 2.4 : x.t, s: 'Hold to ' + x.w, p: x.p} } });
  return b;
}
/* the lamp: only when there is no job to do right here (interact in 40-sim asks for the jobs first), and never in the way of
   something on the ground that you look at */
function sigAct(e, it) {
  const S = jobsOf(); if (!S || G.winner) return null;
  for (let i = 0; i < S.T.length; i++) {
    const p = S.T[i].sg; if (sigOut(i)) continue;
    const d = dist2(p, e.pos); if (d > 1.9 || abs(p[1] - e.pos[1]) > 2) continue;
    const f = dirOf(e.look); if (d > .6 && ((p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2]) / d < .35) continue;
    const t = [p[0], p[1] + .3, p[2]]; if (it && !e.ai && lookOff(e, it.p) < lookOff(e, t)) return null;
    return {a: 'sig', i, t: 3, s: 'Hold to put out the signal', p: t};
  }
  return null;
}
function sigDo(e, x) {
  const D = G.md, S = jobsOf(); if (!S || !S.T[x.i] || sigOut(x.i)) return;
  (D.sg ||= [])[x.i] = 1; emit('snd', {n: 'snuff', p: S.T[x.i].sg}); modeSend({e: 'sig', i: x.i, by: e.id});
}
function jobDo(e, i) {
  const S = jobsOf(), D = G.md, x = S && S.T[i]; if (!x || smpOut(x, i) || D.d[i] || G.winner || !workDone(e, i)) return;
  if (x.j == 'fire') { const r = x.ri && reg(x.ri[0], x.ri[1]); if (campCold(r)) { campSet(r); emit('camp', {i: r.i, j: r.j}); emit('snd', {n: 'ignite', p: x.p}) } }
  if (x.loud && e) { emit('snd', {n: 'shout', p: e.pos, id: e.id}); e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }   // it hears it: the circle on its map closes in
}
/* the host, every step: a campfire lit with a torch counts as well */
function jobsStep(S) {
  S.T.forEach((x, i) => { if (x.j != 'fire' || smpOut(x, i) || !x.ri) return; const r = reg(x.ri[0], x.ri[1]); if (r && r.lit === G.setup) jobDo(G.ents.find(h => h.id == r.litBy), i) });
  smpStep(S);
}

/* ---------- in words ---------- */
const jobNum = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n] || String(n);
const jobsSay = n => (n == 1 ? 'One sample case tonight, under the blue smoke. Bring it to the red smoke near here.' : jobNum(n) + ' sample cases tonight, in any order, each under blue smoke. Bring them all to the red smoke near here.');
/* one is in: who brought it, and how many are left */
function jobFx(ev) {
  const S = jobsOf(), me = G.me, x = S && S.T[ev.i], left = jobsLeft(), by = G.ents.find(h => h.id == ev.by), who = by ? by === me ? 'You' : cleanName(by.name) || 'Someone' : 'Someone';
  if (!x) return;
  const t = left ? jobNum(left) + ' left.' : 'That was the last one.';
  modeTone('done');
  if (me && me.mon) say('They brought a sample in. ' + t, 4); else say(who + ' brought in a sample case. ' + t, 5);
}
/* the pause screen: the whole list, what is done and what is not */
function jobList() {
  const S = jobsOf(), at = $('pinfo'); let L = $('pjobs'); if (!at) return;
  if (!S || !G.me || G.me.mon) { if (L) L.hidden = true; return }
  if (!L) { L = el('ul'); L.id = 'pjobs'; at.after(L) }
  L.hidden = false; L.textContent = '';
  for (const q of jobRows()) { const b = el('li', q.d ? 'dn' : ''); b.append(el('i'), el('span', null, q.n), el('small', null, q.t)); L.append(b) }
}
/* one line for every place: n what, t how it stands (never more than the kind of place), d 1 when it is in */
function jobRows() {
  return jobsOf().T.map((x, i) => {
    const D = G.md, d = !!D.d[i], c = !d && D.cr && D.cr[i], h = c && G.ents.find(h => h.id === c);
    return {n: x.n, d, t: d ? 'brought in' : c ? h === G.me ? 'you have the case' : (h && cleanName(h.name) || 'somebody') + ' has the case' : D.cs && D.cs[i] ? 'the case was put down on the way' : smpOut(x, i) && x.t ? 'done, the case is still there' : x.in};
  });
}
/* the results: who did which */
const jobsDid = p => { const c = p.sb ? 'brought in ' + (p.sb == 1 ? 'a sample case' : p.sb + ' sample cases') : '', L = (p.jb || []).filter(k => JOBS[k]).map(k => JOBS[k].d), n = {}; for (const d of L) n[d] = (n[d] || 0) + 1; const t = Object.entries(n).map(([d, c]) => c > 1 ? d + ' (' + c + ')' : d).concat(c || []).join(', '); return t ? t[0].toUpperCase() + t.slice(1) : '' };

/* ---------- AI people ----------
   Everyone who can goes for a job of their own: the nearest one nobody has yet; a second one joins only when every job
   has somebody. Each keeps theirs until it is done, or until it takes so long that they cannot be getting there. */
let JOB_CREW = null;
function jobFor(e, S) {
  let C = JOB_CREW; if (!C || C.md !== G.md) C = JOB_CREW = {md: G.md, by: new Map(), bad: new Map()};
  const able = h => h && h.ai && alive(h) && !h.out && !h.fw && !h.kst && (h.state == 'ok' || G.t - (h.ai.mcd || G.t) < 20);
  for (const [id, q] of C.by) { const h = G.ents.find(h => h.id == id); if (h && h.state == 'ok' && h.ai) h.ai.mcd = G.t; if (!able(h) || G.md.d[q.i] || G.md.cr && G.md.cr[q.i]) C.by.delete(id) }
  const c = C.by.get(e.id);
  /* (it finds no way there, time and again: another one) */
  if (c && e.ai.nogo !== c.ng) { c.ng = e.ai.nogo; if (e.ai.nogo > G.t - 1 && ++c.nn > 6) c.u = 0 }
  if (c) { if (G.t < c.u) return c.i; C.bad.set(e.id + '_' + c.i, G.t + 150); C.by.delete(e.id) }
  let b = -1, bs = 1e9;
  S.T.forEach((x, i) => {
    if (G.md.d[i] || G.md.cr && G.md.cr[i]) return; const at = smpOut(x, i) ? smpPos(x, i) : x.p, n = [...C.by.values()].filter(q => q.i == i).length; if (n > 1) return;
    /* (somebody real is at it already) */
    if (hunters().some(h => h.own && !h.ai && alive(h) && dist2(h.pos, at) < 8)) return;
    const v = dist2(at, e.pos) + n * 400 + (C.bad.get(e.id + '_' + i) > G.t ? 900 : 0); if (v < bs) { bs = v; b = i }
  });
  if (b >= 0) C.by.set(e.id, {ng: e.ai.nogo, nn: 0, i: b, u: G.t + 60 + dist2(smpOut(S.T[b], b) ? smpPos(S.T[b], b) : S.T[b].p, e.pos) * 1.4});
  return b;
}
/* Use, let go of for a moment after the last thing it did: a new one only begins with a new press */
const useOn = (e, I) => { if (e.use || !e.usedE) I.use = 1 };
function jobsAI(e, S, A, I, face) {
  /* they have the case and nobody is about: the signal can go out on the way */
  const s = A.sgo;
  if (s) {
    const x = S.T[s.i];
    if (s.md !== G.md || !x || sigOut(s.i) || G.t > s.u || !jobQuiet(e, x)) A.sgo = null;
    else if (G.md.cr && G.md.cr[s.i] === e.id) { A.why = 'signal'; if (dist2(x.sg, e.pos) > 1.25) go(e, I, x.sg, 0, 1); else { face(x.sg, .2); const q = interact(e); if (q && q.a == 'sig') useOn(e, I); else if ((s.n = (s.n || 0) + 1) > 90) A.sgo = null } return true }
  }
  if (loadOf(e)) return smpCarry(e, S, A, I, face);
  if (!arms(e)) return false;
  const i = jobFor(e, S); if (i < 0) return smpGuard(e, I);
  const x = S.T[i], out = smpOut(x, i), at = out ? smpPos(x, i) : x.p, d = dist2(at, e.pos); A.why = 'task';
  if (out) {
    /* (as soon as it is in reach: what it lies beside may keep them a step away) */
    if (d < 1.85) { face(at, .3); const q = interact(e); if (q && q.a == 'smp') { useOn(e, I); if (!G.md.cs[i] && e.use && e.use.k == 'smp' && e.use.t > e.use.len - .3) A.sgo = {i, md: G.md, u: G.t + 25}; return true } }
    if (d > .7) go(e, I, at, d > 30 && e.en > 30, .6);
    return true;
  }
  if (d > (x.j == 'fire' ? 1.9 : 1.6)) { go(e, I, x.p, d > 30 && e.en > 30, x.j == 'fire' ? 1.4 : 1.1); return true }
  face(x.p, .3); const q = interact(e); if (q && (q.a == 'mode' || q.a == 'kindle')) useOn(e, I);
  return true;
}
/* nobody near who might want it burning, and no reason to hurry off */
const jobQuiet = (e, x) => !(e.ai.threat && G.t - e.ai.threat.t < 40) && !hunters().some(h => h !== e && alive(h) && !h.out && dist2(h.pos, x.sg) < 30);

/* ---------- the monster's AI ----------
   It sees the smoke like everybody else: now and then, when it knows nothing better, it goes and looks round one of them. It
   goes by the signals that still burn, not by who is there or what is done, so a signal put out is one place less */
function jobCurio(m, A, I) {
  const S = jobsOf(); if (!S) return false;
  let g = A.jc;
  if (!g || g.md !== G.md) {
    if (A.jcM !== G.md) { A.jcM = G.md; A.jcN = G.t + 40 + r01() * 60 }
    if (G.t < A.jcN) return false;
    A.jcN = G.t + (70 + r01() * 80) * [1.7, 1.25, 1, .8][hardOf()];
    const L = S.T.map((x, i) => [x, i]).filter(([x, i]) => !sigOut(i) && i !== A.jcL && dist2(x.sg, m.pos) < 380).sort((a, b) => dist2(a[0].sg, m.pos) - dist2(b[0].sg, m.pos)).slice(0, 3);
    if (!L.length) return false;
    const [x, i] = L[floor(r01() * L.length)], a = r01() * TAU; A.jcL = i;
    g = A.jc = {md: G.md, p: [x.sg[0] + cos(a) * 11, x.sg[1], x.sg[2] + sin(a) * 11], q: x.sg, u: G.t + 25 + dist2(x.sg, m.pos) / 3};
  }
  const D = dist2(g.p, m.pos); A.why = 'smoke';
  if (g.w == null && D > 4 && G.t < g.u && !(A.nogo > G.t - .1)) { go(m, I, g.p, D > 60, 3); I.crouch = D < 30 ? 1 : 0; A.wy = atan2(I.mx, I.mz) + sin(A.mt * .9 + A.idx) * .5; A.wp = -.05; return true }
  g.w ??= G.t; I.mx = I.mz = 0; I.crouch = 1; A.wy = atan2(g.q[0] - m.pos[0], g.q[2] - m.pos[2]) + sin((G.t - g.w) * 1.1) * 1.2; A.wp = -.1;
  if (G.t - g.w > 6) A.jc = null;
  return true;
}

/* ---------- what stands there ---------- */
/* the signal: a squat lamp on the ground that shines straight up into the smoke, and the can the smoke comes out of */
function sigMeshes() {
  if (MS.sigOn) return;
  for (const [k, glass] of [['sigOn', 27], ['sigOff', 26]]) {
    const m = new Mesh();
    m.tube([[0, -.03, 0], [0, .03, 0], [0, .05, 0]], [.2, .2, .13], 14, 26, {ur: 1, cap: 26});            // the foot
    m.tube([[0, .05, 0], [0, .1, 0], [0, .24, 0], [0, .27, 0]], [.09, .13, .17, .175], 16, 26, {ur: 1});   // the housing
    m.tube([[0, .235, 0], [0, .25, 0]], [.15, .15], 16, glass, {ur: 1, cap: glass});                      // the glass
    m.tube([[-.17, .2, 0], [-.24, .24, 0], [-.24, .33, 0], [0, .36, 0], [.24, .33, 0], [.24, .24, 0], [.17, .2, 0]], [.011, .011, .011, .011, .011, .011, .011], 5, 26, {ur: 1});   // the handle over it
    m.tube([[.42, -.04, .1], [.42, .02, .1], [.42, .2, .1], [.42, .215, .1], [.42, .23, .1]], [.06, .062, .062, .045, .018], 12, L.PAINT, {ur: 1, cap: 26});   // the smoke can
    MS[k] = m.build();
  }
}
/* what there is to work on, plain and small; an O at the end: how it looks when the work is done (the lid off, the flap open) */
function jobMeshes() {
  if (MS.jgen) return;
  const mk = (k, f) => { const m = new Mesh(); f(m); MS[k] = m.build() }, tilt = (a, y = 0) => { const c = cos(a), s = sin(a), C = cos(y), S_ = sin(y); return [C, 0, -S_, S_ * s, c, C * s, S_ * c, -s, C * c] };
  /* a small generator in its frame: engine, tank, silencer, the pull cord */
  mk('jgen', m => {
    for (const s of [-1, 1]) { m.tube([[-.34, .02, s * .2], [.34, .02, s * .2]], [.014, .014], 6, 26, {ur: 1}); for (const x of [-.33, .33]) m.tube([[x, .02, s * .2], [x, .5, s * .2]], [.014, .014], 6, 26, {ur: 1}); m.tube([[-.33, .5, s * .2], [.33, .5, s * .2]], [.014, .014], 6, 26, {ur: 1}) }
    for (const x of [-.33, .33]) m.tube([[x, .5, -.2], [x, .5, .2]], [.014, .014], 6, 26, {ur: 1});
    box(m, [-.1, .19, 0], [.17, .14, .13], I3, L.RUST, {us: 1.4}); box(m, [.17, .17, 0], [.1, .11, .11], I3, 26); box(m, [0, .43, 0], [.28, .06, .16], I3, L.PAINT, {us: 1.2});
    m.tube([[.02, .48, .05], [.02, .515, .05]], [.035, .035], 10, 26, {ur: 1, cap: 26}); m.tube([[-.12, .19, .13], [-.12, .19, .165]], [.085, .08], 14, 20, {ur: 1, cap: 20}); m.tube([[.28, .13, .02], [.4, .13, .02]], [.04, .04], 9, L.RUST, {ur: 1, cap: L.RUST});
  });
  /* a gas bottle with its tap and a hose that hisses */
  mk('jvalve', m => {
    m.tube([[0, 0, 0], [0, .03, 0], [0, .62, 0], [0, .72, 0], [0, .77, 0]], [.13, .14, .14, .1, .04], 16, L.PAINT, {ur: 2, cap: L.PAINT}); m.tube([[0, .76, 0], [0, .86, 0]], [.022, .02], 8, 26, {ur: 1, cap: 26});
    m.tube([[0, .86, 0], [0, .885, 0]], [.055, .055], 10, 26, {ur: 1, cap: 26}); m.tube([[.02, .81, 0], [.1, .81, .02], [.2, .6, .06], [.24, .2, .1], [.34, .02, .16], [.6, .015, .1]], [.013, .012, .012, .012, .012, .012], 6, 20, {ur: 1});
  });
  /* a nailed crate */
  const crate = (m, open) => {
    const w = .36, h = .27, d = .27, t = .014;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y = .09 + i * .18; box(m, [0, y, s * d], [w, .083, t], I3, L.PLANK, {us: 1, ou: i * .3}); box(m, [s * w, y, 0], [t, .083, d], I3, L.PLANK, {us: 1, ou: i * .3 + .1}) }
    for (const s of [-1, 1]) for (const q of [-1, 1]) box(m, [s * (w - .03), .27, q * (d + .02)], [.035, .27, .01], I3, L.PLANK, {us: 1, ou: .5});
    box(m, [0, .02, 0], [w - .01, .012, d - .01], I3, L.PLANK, {us: 1});
    for (let i = 0; i < 3; i++) open ? box(m, [.62 + i * .1, .03 + .012 * i, -.2 + i * .19], [w, .012, .083], tilt(.06 * i, .5 - i * .55), L.PLANK, {us: 1, ou: i * .2}) : box(m, [0, .55, -.18 + i * .18], [w + .015, .012, .083], I3, L.PLANK, {us: 1, ou: i * .2});
  };
  mk('jcrate', m => crate(m, 0)); mk('jcrateO', m => crate(m, 1));
  /* fresh earth with a corner of a chest in it; then the chest dug free, its lid thrown back */
  const mound = (m, r, h, x, z) => m.tube([[x, -.1, z], [x, h * .35, z], [x, h * .75, z], [x, h, z]], [r, r * .82, r * .5, r * .12], 13, L.DIRT, {ur: 2, cap: L.DIRT, flare: (t, a) => 1 + .13 * sin(a * 3 + x * 5) + .07 * sin(a * 7)});
  mk('jbox', m => { mound(m, .62, .2, 0, 0); box(m, [.12, .13, .05], [.24, .12, .16], tilt(.35, .4), L.PLANK, {us: 1}); m.tube([[-.75, .02, .5], [.1, .1, .75]], [.018, .017], 7, L.OAK, {ur: 1, cap: L.RINGS}); box(m, [.24, .11, .79], [.13, .006, .09], tilt(.1, .2), 26) });
  mk('jboxO', m => { mound(m, .4, .24, -.62, .1); for (const s of [-1, 1]) { box(m, [0, .1, s * .2], [.3, .14, .014], I3, L.PLANK, {us: 1}); box(m, [s * .3, .1, 0], [.014, .14, .2], I3, L.PLANK, {us: 1}) } box(m, [0, .005, 0], [.3, .01, .2], I3, L.PLANK, {us: 1}); box(m, [0, .36, -.27], [.3, .014, .18], tilt(1.25), L.PLANK, {us: 1}); m.tube([[-.2, .02, .6], [.65, .06, .5]], [.018, .017], 7, L.OAK, {ur: 1, cap: L.RINGS}) });
  /* the telephone line: a short post with a junction box, the wire torn from it */
  mk('jline', m => { m.tube([[0, -.3, 0], [0, 1.15, 0]], [.055, .05], 9, L.OAK, {ur: 1, vs: .5, cap: L.RINGS}); box(m, [0, .85, .075], [.1, .14, .04], I3, 26); box(m, [.13, .84, .12], [.09, .13, .006], tilt(0, 1.1), 26); m.tube([[0, .72, .08], [.05, .4, .15], [.2, .08, .25], [.5, .02, .3], [.95, .015, .2]], [.008, .008, .008, .008, .008], 5, 20, {ur: 1}); m.tube([[-.03, .72, .08], [-.12, .3, .16], [-.3, .03, .2], [-.8, .015, .4]], [.008, .008, .008, .008], 5, 20, {ur: 1}) });
  /* the beacon: a radio on a tripod, its aerial, and a red cap that glows once it runs */
  mk('jbeacon', m => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .3; m.tube([[cos(a) * .3, -.05, sin(a) * .3], [cos(a) * .05, .72, sin(a) * .05]], [.012, .012], 6, 26, {ur: 1}) } box(m, [0, .82, 0], [.15, .11, .09], I3, L.PAINT, {us: 1.3}); box(m, [0, .82, .092], [.12, .08, .004], I3, 20); m.tube([[.11, .93, 0], [.11, 1.75, 0]], [.006, .003], 5, 26, {ur: 1}); m.tube([[-.06, .93, 0], [-.06, .99, 0]], [.035, .03], 10, 21, {ur: 1, cap: 21}) });
}
const JOB_MESH = {gen: ['jgen', 'jgen'], valve: ['jvalve', 'jvalve'], crate: ['jcrate', 'jcrateO'], box: ['jbox', 'jboxO'], line: ['jline', 'jline'], beacon: ['jbeacon', 'jbeacon']};
/* everything at one place that can be seen: the lantern of a job still to do, and its signal */
const SIGF = {rise: 4.2, gone: 26};   // (how fast the last of the smoke goes up after it is put out: as taskSigns lets it rise, 55g)
function jobLights(S, cam, LC, parts, props, dt = 0) {
  if (S.Z) { dropLights(S, cam, LC, parts, dt); smpLights(S, cam, parts, props) }
  S.T.forEach((x, i) => {
    const D = G.md, done = D.d[i] || (x.t ? smpOut(x, i) : D.cr && D.cr[i] || D.cs && D.cs[i]), out = sigOut(i), ds = dist(x.sg, cam), id = i * 7;
    if (!done && x.j != 'fire') {
      const Ln = lanternAt(x), d = dist(x.p, cam), f = .82 + .18 * sin(T0 * 3.1 + i * 2) * sin(T0 * 11 + i), p = Ln.L, g = smooth(4, 30, d);
      if (props && d < 90) { lanternMeshes(); props.push({m: Ln.in ? 'mlanF' : 'mlanS', p: Ln.p, q: Ln.q, ts: 1}) }
      if (d < 120) LC.push({p: add(p, [0, .05, 0]), c: [12 * f, 7.5 * f, 3.4 * f], r: 15, i: id});
      if (d < 260) parts.push({p, s: .05 + d * .0055, t: 0, c: [2.2 * f * (.25 + .75 * g), 1.3 * f * (.25 + .75 * g), .55 * f * (.25 + .75 * g), 1]});
    }
    /* the thing to work on; a generator shakes a little once it runs, a beacon blinks red */
    const M = JOB_MESH[x.j];
    if (M && props) {
      const d = dist(x.p, cam), on = smpOut(x, i), y = x.gy ??= surf(x.p[0], x.p[2], x.p[1] + .3), sh = on && x.j == 'gen' ? .004 * sin(T0 * 90) : 0;
      if (d < 90) { jobMeshes(); props.push({m: M[on ? 1 : 0], p: [x.p[0], y + sh, x.p[2]], q: qY(i * 2.1 + .4), ts: 1}) }
      if (on && x.j == 'beacon' && frac(T0 * .7) < .3 && d < 120) { const a = i * 2.1 + .4; parts.push({p: [x.p[0] - cos(a) * .06, y + 1, x.p[2] + sin(a) * .06], s: .05 + d * .003, t: 0, c: [3.5, .3, .15, 1]}) }
    }
    if (props && ds < 90) { sigMeshes(); props.push({m: out ? 'sigOff' : 'sigOn', p: x.sg, q: qY(i * 1.7), ts: 1}) }
    if (!out) { taskSigns(x.sg, ds, cam, parts, LC, i, 0); if (ds < 60) parts.push({p: [x.sg[0], x.sg[1] + .27, x.sg[2]], s: .16, t: 0, c: [1.2, 2.6, 5.2, 1]}); return }
    /* put out: nothing new comes up, and the last of the column goes on rising and is gone */
    const t = G.t - ((D.sgT || 0)[i] ?? -99); if (t > SIGF.gone) return;
    const q = []; taskSigns(x.sg, ds, cam, q, [], i, 0);
    for (const s of q) if (s.t == 3) { const y = s.p[1] - x.sg[1] - .4 - t * SIGF.rise; if (y > 0) { s.c[3] *= smooth(0, 6, y); parts.push(s) } }
  });
}

/* ===== Objectives: the pieces of a recorder (docs/work/modes.md, owner messages 227 to 230, 289 and 383) =====
   The story in a sentence: a research station out here went silent; its recorder is in pieces, one under each blue smoke, and
   whoever gets them all together can hear what it recorded. "It ends whenever everybody has all the pieces."
   - As many objectives as the host chose (setup.goals, 2 to 10), all of them there from the first second. Anybody does any of
     them, in any order, several at a time. No two of a night give the same piece.
   - The work gives whoever did it the piece. They are small: nobody walks slower for them. Whoever dies or leaves the game lets
     theirs fall: they lie there, blue smoke rises from them, anybody picks them up. None is ever lost (pcRest).
   - Won the moment all of them are in the hands of living people, wherever those are: nothing has to be brought anywhere.
   - Each has a smoke can. It goes on smoking when the work is done, until somebody puts it out by hand at the can (PC_SM seconds).
     Only then can it be put out: else one person could hide all that is left from the others.
   The night is one stage of the kind 'jobs' (55-modes): S.T has the objectives (0 to n-1) and after them, in the same order, the
   pieces that have fallen (k 'piece', where they lie). In G.md, the host's, sent as 'mode' events and in the full state:
     d[i] 1 done (of a piece: 1 while it does NOT lie about)    cr[i] who has the piece (or had it last)
     cs[i] where it lies, null while somebody has it            sm[i] 1 the smoke is out           by[i] who did the work
   Everybody makes the same list from the night's seed. setup.pcs says that the host plays by these rules; without it (a host
   with the page from before) modePlan still makes the chain of stages it had. */
const PC_SM = 2, PC_TAKE = .7;
/* one kind of work for every piece. k, w, t, loud: as any task (55-modes); at: the kinds of place it can be at ('' is out in the woods) */
const PC_KIND = {
  find:   {k: 'search', t: 3, at: /^$|barn|cabin|house|wreck|camp/, pc: 'tape'},
  take:   {k: 'search', t: 1.2, at: /./, pc: 'mic', w: 'take the microphone'},
  box:    {k: 'fix', t: 8, at: /^$|camp/, pc: 'card', w: 'dig up the box'},
  gen:    {k: 'fix', t: 8, loud: 1, at: /^$|barn|cabin|house/, pc: 'power', w: 'fix the generator'},
  valve:  {k: 'fix', t: 7, at: /barn|cabin|house/, pc: 'board', w: 'close the gas valve'},
  line:   {k: 'fix', t: 8, at: /^$|lamp|cabin|barn/, pc: 'prog', w: 'mend the telephone line'},
  beacon: {k: 'fix', t: 7, loud: 1, at: /^$|lamp/, pc: 'aerial', w: 'start the beacon'},
  radio:  {k: 'fix', t: 7, at: /cabin|house|barn/, pc: 'recv', w: 'take the radio apart'},
  car:    {k: 'fix', t: 7, at: /wreck/, pc: 'batt', w: 'take the battery out of the car'},
  /* (a burning torch does it in a moment; without one there are matches with the wood, so it can always be done) */
  fire:   {k: 'fire', t: 8, at: /camp/, pc: 'code', w: 'light the campfire'},
};
const PC_NM = {tape: 'the tape', mic: 'the microphone', card: 'the memory card', power: 'the power pack', board: 'the circuit board', prog: 'the program', aerial: 'the aerial', recv: 'the receiver', batt: 'the battery', code: 'the code book'};
const pcS = () => { const S = G.mp && G.mp.S[0]; return S && S.k == 'jobs' ? S : null };
const pcN = () => { const S = pcS(); return S ? S.n : 0 };
const pcDone = () => { const S = pcS(); let n = 0; if (S) for (let i = 0; i < S.n; i++) if (G.md.d[i]) n++; return n };
/* how many the living have on them */
const pcHeld = i => { const D = G.md; if (!D.d[i] || D.cs[i]) return null; const h = G.ents.find(h => h.id === D.cr[i]); return h && !h.mon && alive(h) && !h.kst ? h : null };
const pcHave = () => { let n = 0; for (let i = 0; i < pcN(); i++) if (pcHeld(i)) n++; return n };
const pcArr = D => { for (const k of ['cr', 'cs', 'sm', 'by']) if (!Array.isArray(D[k])) D[k] = []; return D };

/* ---------- where they are (every page alike, from the night's seed) ---------- */
/* an open spot in the woods, away from the others */
function pcOpen(rnd, J) {
  const R = clamp(WR * .4, 240, 420); let last = null;
  for (let t = 0; t < 260; t++) {
    const a = rnd() * TAU, r = lerp(90, R, sqrt(rnd())), x = cos(a) * r, z = sin(a) * r, gap = 130 * (1 - t / 260);
    if (J.some(j => hypot(j.p[0] - x, j.p[2] - z) < gap) || !spotOK(x, z)) continue;
    last = [x, terrainH(x, z) + .1, z]; if (t > 150 || dryLine(0, 0, x, z)) return last;
  }
  if (last) return last; const p = openFar(rnd, 90); p[1] += .1; return p;
}
/* flat, dry, empty ground close to something that stands there (spotOK keeps ten metres off every camp and lamp post) */
function pcGround(x, z, cl, r) {
  if (nowhere(x, z)) return false;
  if (r && r.t == 'camp') { const [u, w] = toLoc(r, x, z); if (abs(u) < 1.7 && abs(w) < 1.8) return false }
  const h = terrainH(x, z); if (rimDist(x, z) > -40 || waterAt(x, z) != null || abs(terrainH(x + 1, z) - h) > .6 || abs(terrainH(x, z + 1) - h) > .6 || surf(x, z, h + 3) > h + .15 || propHit([x, h + .5, z], cl * .6)) return false;
  let t = 0; treesNear(x, z, q => { if (hypot(q.x - x, q.z - z) < (q.r || .4) + cl) t = 1 }); return !t;
}
/* where the smoke can stands: beside a building, never inside it; outdoors a few steps from the work, so that the two are
   never in each other's way under your hand */
function pcCan(p, r) {
  const big = r && /barn|cabin|house/.test(r.t), c = big ? [r.x, r.z] : [p[0], p[2]], a0 = big ? atan2(-r.z, -r.x) : atan2(-p[2], -p[0]);
  for (const cl of [1.2, .5]) for (const R of big ? [r.R + 2.5, r.R + 4, r.R + 1.5] : [4.4, 5.4, 3.6]) for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? -1 : 1) * ceil(k / 2) * TAU / 12, x = c[0] + cos(a) * R, z = c[1] + sin(a) * R;
    if (pcGround(x, z, cl, r)) return [x, terrainH(x, z), z];
  }
  const R = big ? r.R + 2.5 : 4.4, x = c[0] + cos(a0) * R, z = c[1] + sin(a0) * R; return [x, terrainH(x, z), z];
}
/* the night's objectives: as many kinds as there are objectives, at places as far from each other as they go, those reached on
   dry land first. A kind whose place is not in these woods is another one out in the open instead, with the same piece */
function pcPlan(s, rnd, P) {
  const n = setGoals(s), J = [], dry = new Map(), isDry = q => { if (!dry.has(q)) dry.set(q, dryLine(0, 0, q.x, q.z)); return dry.get(q) };
  const K = Object.keys(PC_KIND).map(k => [rnd(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, n);
  for (const k0 of K) {
    let k = k0, r = null, bs = -1e9; const open = PC_KIND[k].at.test('') || k == 'take';
    if (!open || rnd() < .6) for (const q of P) {
      if (!PC_KIND[k].at.test(q.t) || J.some(j => j.r === q)) continue;
      const d = J.reduce((m, j) => min(m, hypot(j.p[0] - q.x, j.p[2] - q.z)), 1e9), v = min(d, 260) + min(hypot(q.x, q.z), 120) - 2 * max(0, hypot(q.x, q.z) - 380) + rnd() * 80 - (d < 45 ? 1e3 : 0);
      if (v + 120 > bs) { const w = v + (isDry(q) ? 120 : 0); if (w > bs) { bs = w; r = q } }
    }
    if (r && bs < -400) r = null;
    if (!r && !open) k = 'box';
    const p = r ? k == 'fire' ? fireP(r) : taskAt(r) : pcOpen(rnd, J); if (k == 'fire') r.cold = 1;
    J.push({j: k, pc: PC_KIND[k0].pc, r, p, sg: pcCan(p, r)});
  }
  const T = J.map(j => { const {at, pc, ...o} = PC_KIND[j.j]; return {...o, j: j.j, pc: j.pc, w: j.j == 'take' ? 'take ' + PC_NM[j.pc] : o.w, p: j.p, sg: j.sg, ri: j.r ? [j.r.i, j.r.j] : null, nm: j.r ? PLACE_NM[j.r.t] || 'there' : 'the crate', jb: 1} });
  return {k: 'jobs', n, T: T.concat(T.map((x, i) => ({k: 'piece', i, pc: x.pc, p: [...x.p], sg: [...x.p], nm: PC_NM[x.pc]}))), need: 1e9, say: 'Do the work there and its piece is yours. Then put the smoke out by hand, or leave it.'};
}
/* where the fallen ones lie, into S.T (after every change, on every page) */
function pcSync() {
  const S = pcS(), D = G.md; if (!S || !D) return; pcArr(D);
  for (let i = 0; i < S.n; i++) { const c = D.d[i] && D.cs[i], x = S.T[S.n + i]; D.d[i] = D.d[i] ? 1 : 0; D.d[S.n + i] = c ? 0 : 1; if (c && (x.p[0] !== c[0] || x.p[1] !== c[1] || x.p[2] !== c[2])) { x.p = [c[0], c[1], c[2]]; x.sg = x.p } }
}

/* ---------- doing them (host; the prompts on every page) ---------- */
function pcAct(e, S) {
  const D = G.md, near = (p, R) => { const d = dist2(p, e.pos); return d < R && abs(p[1] - e.pos[1]) < 2.2 ? d : 99 }; let b = null, bd = 9;
  for (let i = 0; i < S.T.length; i++) {
    if (D.d[i]) continue; const x = S.T[i], d = near(x.p, x.k == 'piece' ? 1.9 : 2.3); if (d > bd) continue; bd = d;
    b = {a: 'mode', i, st: D.st, p: x.p, t: x.k == 'piece' ? PC_TAKE : x.k == 'fire' && e.lt && e.lt.k == 'torch' && e.lt.lit ? 2.4 : x.t, s: x.k == 'piece' ? 'Hold to pick up ' + PC_NM[x.pc] : 'Hold to ' + (x.w || 'search ' + x.nm)};
  }
  if (b) return b;
  for (let i = 0; i < S.n; i++) {
    if (!D.d[i] || D.sm[i]) continue; const p = S.T[i].sg, d = near(p, 1.9); if (d > 9) continue;
    const f = dirOf(e.look); if (d > .7 && ((p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2]) / d < .3) continue;
    const t = [p[0], p[1] + .2, p[2]];
    /* (never in the way of something on the ground that you look at more) */
    if (!e.ai && G.items.some(q => !q.fly && q.k != 'boulder' && dist2(q.p, e.pos) < 2 && abs(q.p[1] - e.pos[1]) < 2 && lookOff(e, q.p) < lookOff(e, t))) return null;
    return {a: 'mode', i, sm: 1, t: PC_SM, s: 'Hold to put out the smoke', p: t};
  }
  return null;
}
function pcDo(e, x) {
  const S = pcS(), D = G.md, T = S && S.T[x.i]; if (!T || G.winner) return;
  if (x.sm) { if (T.k == 'piece' || !D.d[x.i] || D.sm[x.i]) return; D.sm[x.i] = 1; emit('snd', {n: 'snuff', p: T.sg}); modeSend({e: 'smo', i: x.i, by: e.id}); return }
  if (D.d[x.i]) return;
  if (T.k == 'piece') { const i = T.i; D.cr[i] = e.id; D.cs[i] = null; pcSync(); emit('snd', {n: 'pick', p: e.pos}); modeSend({e: 'pct', i, by: e.id}); return }
  if (T.k == 'fire') { const r = T.ri && reg(T.ri[0], T.ri[1]); if (campCold(r)) { campSet(r); r.litBy = e.id; emit('camp', {i: r.i, j: r.j}); emit('snd', {n: 'ignite', p: T.p}) } }
  if (T.loud) { emit('snd', {n: 'shout', p: e.pos, id: e.id}); e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }   // it hears it: the circle on its map closes in
  pcGot(x.i, e);
}
/* the work at i is done: whoever did it has the piece (nobody there any more: it lies there) */
function pcGot(i, e) {
  const D = G.md, S = pcS(); if (D.d[i]) return;
  D.d[i] = 1; D.by[i] = e ? e.id : 0; D.cr[i] = e ? e.id : 0; D.cs[i] = e ? null : v2(pcRest(...S.T[i].sg, S.T[i].sg)); pcSync();
  if (e) { e.gd = (e.gd || 0) + 1; emit('snd', {n: 'pick', p: e.pos}) } helpDid(e); modeSend({e: 'pcg', i, by: e ? e.id : 0});
}
/* let go of at (x,z): there, or, where nobody could get at it any more, the nearest place where they can */
function pcRest(x, y, z, home) {
  const bad = (x, z) => nowhere(x, z) || rimDist(x, z) > -3 || (w => w != null && w - terrainH(x, z) > .8)(waterAt(x, z));
  if (!bad(x, z)) { const h = surf(x, z, y + .5); return [x, h - y > -2.5 && h - terrainH(x, z) < 2.2 ? h : max(h, terrainH(x, z)), z] }
  if (nowhere(x, z)) return [...home];
  for (let R = 2; R < 60; R += 2) for (let k = 0; k < 14; k++) { const a = k * TAU / 14 + R, X = x + cos(a) * R, Z = z + sin(a) * R; if (!bad(X, Z) && pcGround(X, Z, .5) && rimDist(X, Z) < -6) return [X, terrainH(X, Z), Z] }
  return [...home];
}
/* the host, every step */
function pcStep(S) {
  const D = pcArr(G.md), F = {};
  for (let i = 0; i < S.n; i++) {
    if (!D.d[i]) { const x = S.T[i]; if (x.k == 'fire' && x.ri) { const r = reg(x.ri[0], x.ri[1]); if (r && r.lit === G.setup) { const h = ent(r.litBy); pcGot(i, h && !h.mon && alive(h) ? h : null) } } continue }
    if (D.cs[i]) continue;
    const h = G.ents.find(h => h.id === D.cr[i]);
    if (h && !h.mon && alive(h) && !h.left) { if (h.pos.every(Number.isFinite)) (D.at ||= {})[h.id] = h.pos; continue }   // (not over the net: where they are everybody sees)
    (F[D.cr[i] || 0] ||= []).push(i);
  }
  for (const id in F) {
    const L = F[id], h = G.ents.find(h => h.id == id), p = h && !h.mon && h.pos.every(Number.isFinite) ? h.pos : D.at && D.at[id] || null;
    L.forEach((i, k) => { const home = S.T[i].sg, a = i * 2.4, q = p || home, R = L.length > 1 || p ? .55 + .12 * k : .3; D.cs[i] = v2(pcRest(q[0] + sin(a) * R, q[1], q[2] + cos(a) * R, home)); (D.ct ||= {})[i] = G.t });
    pcSync(); if (p) emit('snd', {n: 'drop', p}); modeSend({e: 'pcd', L, by: +id || 0});
  }
}
/* nobody real is in the woods any more and the AI people have found nothing for four minutes: one of them gets a rough idea (sixty metres out)
   of the nearest place left, so that a night never goes on for ever (once a second, 55h knowStep) */
function pcHelpEnd(H) {
  const S = pcS(), D = G.md; if (!S || HELP.in || G.t - HELP.la < 240 || D.nud > G.t) return;
  const L = H.filter(h => h.ai && h.state == 'ok'), T = S.T.filter((x, i) => !D.d[i]); if (!L.length || T.some(x => L.some(h => knowsTask(h, x)))) return;
  let b = null, bd = 1e9; for (const x of T) for (const h of L) { const d = dist2(h.pos, x.p); if (d < bd) { bd = d; b = [h, x] } }
  if (b) { knowGuess(knowOf(b[0]), b[1], 60, 0); D.nud = G.t + 100 }
}
/* won: the living have all of them */
const pcAll = () => { const n = pcN(); return n > 0 && pcHave() == n };

/* ---------- in words ---------- */
const pcCount = () => pcHave() + ' of ' + pcN();
const pcGoal = mon => mon ? 'They are after the pieces of a recorder, one under each blue smoke. Stop them.' : 'The lost station\'s recorder is in ' + pcN() + ' pieces, one under each blue smoke. Get them all.';
const pcHow = () => 'Look for blue smoke. At each one there is something to do, and then a piece of the recorder is yours. In any order, and it helps to split up. When the living have all ' + pcN() + ', you have won. Whoever falls drops theirs: pick them up. A smoke burns on until somebody puts it out by hand.';
function pcFx(ev) {
  const S = pcS(); if (!S) return;
  const me = G.me, by = ev.by && G.ents.find(h => h.id == ev.by), mine = !!by && by === me, who = mine ? 'You' : by ? cleanName(by.name) || 'Someone' : 'Someone', has = mine ? ' have ' : ' has ', nm = i => S.T[i] ? PC_NM[S.T[i].pc] : 'a piece', D = G.md;
  if (ev.e == 'smo') { (D.smT ||= {})[ev.i] = G.t; if (mine) say('The smoke is out.', 2.5); return }
  if (!me) return; const n = pcCount() + '.';
  if (ev.e == 'pcd') { const L = ev.L || []; if (!L.length) return; const w = L.length == 1 ? nm(L[0]) : L.length == 2 ? nm(L[0]) + ' and ' + nm(L[1]) : L.length + ' pieces'; say(w[0].toUpperCase() + w.slice(1) + (L.length > 1 ? ' lie' : ' lies') + ' where ' + (mine ? 'you' : who) + ' fell, under blue smoke. ' + n, 6); return }
  if (ev.e == 'pcg') modeTone('done'); else modeTone('find', ev.i);
  if (me.mon) { say('They have ' + n, 3); return }
  if (ev.e == 'pcg' && !by) { say(nm(ev.i)[0].toUpperCase() + nm(ev.i).slice(1) + ' lies under a blue smoke. ' + n, 5); return }
  /* (the first time it says that the smoke is theirs to put out) */
  const tip = ev.e == 'pcg' && mine && !D.smo && pcHave() < S.n ? ' Put the smoke out, or leave it.' : ''; if (tip) D.smo = 1;
  say(who + has + nm(ev.i) + '. ' + n + tip, tip ? 5.5 : 4);
}
/* the pause screen: every piece and how it stands; never where */
function pcRows() {
  const S = pcS(), D = G.md, cap_ = t => t[0].toUpperCase() + t.slice(1);
  return S.T.slice(0, S.n).map((x, i) => { const h = pcHeld(i); return {n: cap_(PC_NM[x.pc].replace(/^the /, '')), d: h ? 1 : 0, t: h ? h === G.me ? 'You have it' : (cleanName(h.name) || 'Somebody') + ' has it' : D.d[i] ? 'Fell to the ground' : cap_(x.k == 'search' && x.j == 'find' ? 'search a place' : x.w)} });
}
function pcList() {
  const at = $('pinfo'), S = pcS(); let L = $('ppcs'); if (!at) return;
  if (!S || !G.me || G.me.mon) { if (L) L.hidden = true; return }
  if (!L) { L = el('ul'); L.id = 'ppcs'; at.after(L) }
  const R = pcRows(), k = JSON.stringify(R); L.hidden = false; if (L.k === k) return; L.k = k; L.textContent = '';
  for (const q of R) { const b = el('li', q.d ? 'dn' : ''); b.append(el('b', null, q.n), el('small', null, q.t)); L.append(b) }
}
/* the results */
const pcAllN = n => n == 2 ? 'Both pieces' : 'All ' + n + ' pieces';
function pcEnd(R, line) {
  const n = R.md.gn, g = R.md.gd, m = R.P.length, s = R.P.filter(p => p.ok).length;
  if (!line) return R.w == 'set' ? 'The recorder is whole' : R.w == 'lost' && s ? 'Pieces were still missing' : null;
  if (R.w == 'set') return pcAllN(n) + ' in ' + clk(R.t) + '. The station can be heard again' + (m > 1 && s < m ? ', by the ' + s + ' of ' + m + ' who lived.' : '.');
  if (R.w == 'monster') return 'They found ' + g + ' of ' + n + ' pieces before ' + (R.M.length > 1 ? 'the monsters' : 'it') + ' got them all.';
  if (R.w == 'lost') return (s ? 'Time was up with ' : 'Nobody was left, with ') + g + ' of ' + n + ' pieces found.';
  return null;
}

/* ---------- AI people (how they find them: 55h; whose work it is: 55i) ---------- */
/* may AI person e do i now? (helpMay asks, when somebody real is or was among the hunted) */
function pcMay(e, S, x, i) {
  /* what somebody dropped: a player close by takes it themselves if they want it */
  if (x.k == 'piece') return !HELP.in || G.t - ((G.md.ct || {})[x.i] || 0) > 20;
  if (!HELP.in) return G.t - (HELP.la > HELP.gone ? HELP.la : HELP.gone) > (HELP.la > HELP.gone ? 25 : HELP_T.gone[hardOf()]);   // (nobody real left: slowly on, one after the other)
  if (HELP.me > 0 && HELP.ai <= HELP.me || (HELP.mT > 0 || HELP.far > 150) && HELP.aT <= HELP.mT || HELP.ownI === i || (HELP.near.get(i) || 0) >= HELP_T.near) return true;
  if (e.fw && dist2(e.pos, x.p) < 35) { const p = ent(e.fw); return !!p && !(p.use && p.use.k == 'mode') && dist2(p.pos, x.p) < 35 && ((HELP.near.get(i) || 0) > 2 || dist2(p.pos, x.p) > 7 && G.t - HELP.la > 25) }
  if (G.t - HELP.t0 > HELP_T.left[hardOf()] && HELP.own < helpShare()) { HELP.own++; HELP.ownI = i; return true }
  return false;
}
/* the smoke: whoever just did the work puts it out before they go on, unless something is after them; and one that somebody left
   burning a while ago is put out in passing, when no player is about who might be on the way there for it */
const pcQuiet = e => !(e.ai.threat && G.t - e.ai.threat.t < 30);
function pcSmokeAI(e, S, A, I, face) {
  if (e.use && !A.smg || !pcQuiet(e)) { A.smg = null; return false }
  const D = G.md; let g = A.smg;
  if (g && (g.md !== D || D.sm[g.i] || G.t > g.u)) { if (g.md === D && !D.sm[g.i]) A.smN = G.t + 60; g = A.smg = null }
  if (!g && !(A.smN > G.t)) {
    A.smN = G.t + .7;
    for (let i = 0; i < S.n && !g; i++) {
      if (!D.d[i] || D.sm[i]) continue; const d = dist2(S.T[i].sg, e.pos), own = D.by[i] === e.id;
      if (d > (own ? 30 : 13) || abs(S.T[i].sg[1] - e.pos[1]) > 5) continue;
      if (!own && ((A.smO ||= {})[i] ||= G.t) > G.t - 20) continue;
      if (hunters().some(h => h !== e && (h.ai ? h.ai.smg && h.ai.smg.i === i : alive(h) && dist2(h.pos, S.T[i].sg) < 9))) continue;
      g = A.smg = {i, md: D, u: G.t + 14 + d};
    }
  }
  if (!g) return false;
  const p = S.T[g.i].sg; A.why = 'smoke'; if (dist2(p, e.pos) > 1.35) go(e, I, p, 0, 1); else { face(p, .2); const q = interact(e); if (q && q.sm && q.i === g.i) I.use = e.usedE && !e.use ? 0 : 1 }
  return true;
}

/* ---------- what stands there ---------- */
/* the smoke can: a squat tin on a foot with a ring to pull; with the lid shut when it is out */
function pcMeshes() {
  if (MS.pcOn) return;
  for (const [k, on] of [['pcOn', 1], ['pcOff', 0]]) {
    const m = new Mesh();
    m.tube([[0, -.03, 0], [0, .015, 0], [0, .03, 0]], [.15, .15, .10], 14, 26, {ur: 1, cap: 26});
    m.tube([[0, .03, 0], [0, .27, 0], [0, .285, 0]], [.085, .085, .074], 16, L.PAINT, {ur: 1, cap: on ? 20 : 26});
    for (const y of [.085, .225]) m.tube([[0, y - .006, 0], [0, y + .006, 0]], [.0885, .0885], 16, 26, {ur: 1});
    if (on) { m.tube([[0, .28, 0], [0, .30, 0]], [.045, .04], 12, 27, {ur: 1, cap: 27}); m.tube([[.09, .27, .0], [.17, .30, .0], [.23, .25, 0]], [.05, .052, .05], 12, 26, {ur: 1, cap: 26}) }
    else { m.tube([[0, .283, 0], [0, .315, 0], [0, .32, 0]], [.091, .091, .07], 16, 26, {ur: 1, cap: 26}); m.tube([[-.03, .32, 0], [-.025, .35, 0], [.025, .35, 0], [.03, .32, 0]], [.006, .006, .006, .006], 5, 26, {ur: 1}) }
    MS[k] = m.build();
  }
  /* a piece: a flat hard case with metal edges, a handle and a white label */
  const m = new Mesh(), Y = .075; box(m, [0, Y, 0], [.125, .068, .085], I3, L.PAINT, {us: 1.1});
  for (const s of [-1, 1]) { box(m, [s * .124, Y, 0], [.005, .072, .089], I3, 26); box(m, [s * .07, Y + .01, .087], [.014, .016, .006], I3, 26) }
  box(m, [0, Y + .012, 0], [.127, .003, .087], I3, 26); box(m, [0, Y + .0695, -.01], [.07, .0012, .045], I3, L.BIRCH, {us: 2});
  m.tube([[-.045, Y, .088], [-.042, Y - .002, .118], [.042, Y - .002, .118], [.045, Y, .088]], [.006, .007, .007, .006], 6, 20, {ur: 1}); MS.pcCase = m.build();
}
const PC_GONE = 24;   // (how long the last of the smoke goes on rising after it is put out)
function pcLights(S, cam, LC, parts, props, look) {
  const D = pcArr(G.md), lh = look ? hypot(look[0], look[2]) : 0;
  /* a column that is behind the camera or well to its side is not made at all: there can be ten (look: where the camera looks) */
  const seen = (p, d) => !(lh > .55 && d > 60) || ((p[0] - cam[0]) * look[0] + (p[2] - cam[2]) * look[2]) / lh > d * .25 - 55;
  for (let i = 0; i < S.T.length; i++) {
    const x = S.T[i], pc = x.k == 'piece', open = !D.d[i], ds = dist(x.sg, cam);
    if (pc) {
      if (!open) continue;
      if (props && ds < 80) { pcMeshes(); props.push({m: 'pcCase', p: x.p, q: qY(i * 1.3), ts: 1}) }
      if (seen(x.sg, ds)) taskSigns(x.sg, ds, cam, parts, LC, i, 0); continue;
    }
    if (open) {   /* the lantern at the work */
      const Ln = lanternAt(x), d = dist(x.p, cam), f = .82 + .18 * sin(T0 * 3.1 + i * 2) * sin(T0 * 11 + i), p = Ln.L, g = smooth(4, 30, d);
      if (d < 260) { if (props && d < 90) { lanternMeshes(); props.push({m: Ln.in ? 'mlanF' : 'mlanS', p: Ln.p, q: Ln.q, ts: 1}) }
        if (d < 120) LC.push({p: add(p, [0, .05, 0]), c: [12 * f, 7.5 * f, 3.4 * f], r: 15, i: i * 7});
        parts.push({p, s: .05 + d * .0055, t: 0, c: [2.2 * f * (.25 + .75 * g), 1.3 * f * (.25 + .75 * g), .55 * f * (.25 + .75 * g), 1]}) }
    }
    const out = D.sm[i]; if (props && ds < 80) { pcMeshes(); props.push({m: out ? 'pcOff' : 'pcOn', p: x.sg, q: qY(i * 1.7), ts: 1}) }
    if (!seen(x.sg, ds)) continue; if (!out) { taskSigns(x.sg, ds, cam, parts, LC, i, 0); continue }
    /* put out: nothing new comes up, and the last of the column rises and is gone */
    const t = G.t - ((D.smT || 0)[i] ?? -99); if (t > PC_GONE || t < 0) continue;
    const q = []; taskSigns(x.sg, ds, cam, q, [], i, 0); for (const s of q) if (s.t == 3) { const y = s.p[1] - x.sg[1] - .4 - t * 4.2; if (y > 0) { s.c[3] *= smooth(0, 6, y); parts.push(s) } }
  }
}

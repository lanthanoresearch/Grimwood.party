/* ===== Game modes (docs/work/modes.md, owner message 88) =====
   Every night is played in one mode, set up in the lobby (setup.mode):
   - classic  Last man standing (called Classic once): no dawn. When only so many are left (setup.last), they have won;
              killing the monster wins it for everyone alive.
   - night    Survive the night: dawn ends it, or killing the monster does. In winter the cold gets into you away from fire.
              If the host turns on "It comes back later", a killed monster returns a minute later, far away (default off).
              Nobody can join once the night is on.
   - hunt     Hunt the monster: kill it before dawn. One life each unless the host gives more (55e-lives). Dawn: they failed.
   - reach    Escape: red flares burn out in the woods, as far away as the host chose (setup.flares); reach them and you
              are out. Nobody joins mid-night (it is a race).
   - obj      Objectives: as many as were chosen, all of them there from the start, in any order, each with a piece of the lost
              station's recorder; won when the living have all of them (55f-pieces). A host with the page from before that
              (no setup.pcs) plays them one after the other, the last a longer job with a way out: modePlan still knows how.
   - roam     The public game (never chosen in the lobby): tasks keep coming, you come back when you die, the night
              never ends, people come and go.
   The plan (where every task is) is made from the night's seed on every machine alike; only progress (G.md) is the
   host's, sent as 'mode' events and in the full state. The monsters start far from the hunters, and can be held
   asleep for a while (setup.wake, in seconds). */
/* (d0: the same in a night without a monster; one: the mode needs one: 55b setMon) */
const MODES = {
  classic: {n: 'Last man standing', t: 'Outlast them', d: 'No dawn is coming. Outlast the others, or kill it together.', d0: 'No dawn is coming, and nothing hunts you. Walk the woods as long as you like.', own: 'last', late: 'half', lateT: 'Until half the people are gone.'},
  night: {n: 'Survive the night', t: 'Until morning', d: 'Survive until dawn, or kill it. Killing it ends the night unless the host lets it come back. Nobody joins once it starts.', d0: 'Only dawn ends it. Nobody joins once it starts.', own: 'len', late: 0, cold: 1},
  hunt: {n: 'Hunt the monster', t: 'Kill it', d: 'Kill it before the night is over. Every so often it howls, and you hear where it is.', own: 'len', late: 1, re: 9, howl: 1, one: 1},
  reach: {n: 'Escape', t: 'Get out', d: 'Red flares burn out in the woods. Wait there until the helicopter sees you and picks you up. Nobody joins once it starts.', own: 'flares', late: 0},
  obj: {n: 'Objectives', t: 'Deliver every piece', d: 'A lost station\'s recorder is in pieces, one under each blue smoke. Bring them all to red flares, where a helicopter lets a canister down for them.', own: 'goals', late: 1, lateT: 'Until the last piece.'},
  roam: {n: 'Open woods', t: 'Always on', d: 'Tasks keep coming. Die and you come back. Join any time.', late: 1, re: 10, monRe: 40, pub: 1},
};
const MODE_LIST = ['classic', 'night', 'hunt', 'reach', 'obj'];
const LENS = [2, 5, 10, 15, 20, 25, 30, 45, 60, 120];   // minutes (only for modes with a length: 55b-mode-rules)
const WAKES = [0, 30, 60, 180, 240, 300];                  // seconds the monsters sleep at the start
const WAKE_NEAR = 5;                                        // wakes if a player comes within 5 m (about 16 ft)
const modeId = s => { s = s || G.setup; return s && MODES[s.mode] ? s.mode : 'classic' };
const modeOf = s => MODES[modeId(s)];
const lenTxt = m => !m ? 'No limit' : m < 60 ? m + ' min' : m == 60 ? '1 hour' : m / 60 + ' hours';
const wakeTxt = s => !s ? 'At once' : s < 60 ? s + ' s later' : s / 60 + ' min later';
const monAsleep = () => !!(G.setup && G.setup.wake > 0 && !(G.md && G.md.wk) && G.t < G.setup.wake);
/* does a killed monster come back? Open woods always; Survive the night only when the host turned it on (setup.monBack).
   Default: no - killing it ends the night and the players win. */
/* m: that one (its own word, 39bb, else the night's); nobody: any of them */
const monReturnOn = m => modeId() == 'roam' || modeId() == 'night' && (m ? !!(mxV(m, 'b') ?? (G.setup && G.setup.monBack)) : monsters().length ? monsters().some(monReturnOn) : !!(G.setup && G.setup.monBack));
const monReturnWait = () => modeId() == 'night' ? 60 : 40;
/* may someone new come into the night that is on? (host; anyone coming back to their own person always may)
   Never into a win that is already made (lateRuleOK, 55b-mode-rules). */
function modeLateOK() { const M = modeOf(); if (!M.late && !pubEndT()) return false;   // (the public game always takes people in, 55d-public)
  return lateRuleOK() }
const PLACE_NM = {barn: 'the barn', cabin: 'the cabin', house: 'the farmhouse', wreck: 'the old car', lamp: 'the lamp post', camp: 'the campsite'};

/* ---------- where things are ---------- */
/* a spot a person or the creature can stand on: not in water, a building, a prop (a hay bale, a fence, a car), a
   trunk, near the rim or on a cliff. cl: how much room round it from trunks (the creature's camera is a few metres
   behind it: its first view must not be a trunk or a bale filling the screen) */
function spotOK(x, z, far = 0, cl = 1) {
  if (rimDist(x, z) > -60 || structAt(x, z)) return false;
  for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (waterAt(x + a, z + b) != null) return false;
  const h = terrainH(x, z); if (abs(terrainH(x + 1.5, z) - h) > .9 || abs(terrainH(x, z + 1.5) - h) > .9) return false;
  if (far) for (const m of G.ents) if (m.mon && alive(m) && hypot(m.pos[0] - x, m.pos[2] - z) < far) return false;
  if (propHit([x, h + .8, z], cl + .2)) return false;
  let t = 0; treesNear(x, z, q => { if (hypot(q.x - x, q.z - z) < (q.r || .4) + cl) t = 1 }); return !t;
}
/* a place for a monster plenty far from the hunters (who start by the overlook at the middle), the same on every machine: when 55k finds none */
function farSpot(seed, k, avoid = []) {
  const h = codeSeed(String(seed) + 'far'), R0 = clamp(WR * .3, 220, 360);
  /* (and, for the first tries, not sitting on the way out: the flares are the hunters' to reach) */
  for (let t = 0; t < 80; t++) {
    const a = (h % 6283) / 1000 + k * 2.4 + t * .61, r = R0 * (1 - (t % 4) * .07), x = cos(a) * r, z = sin(a) * r;
    if (spotOK(x, z, 0, t < 40 ? 3 : 1) && (t >= 40 || camClear(x, z)) && (t >= 60 || !avoid.some(p => hypot(p[0] - x, p[2] - z) < 170))) return [x, z];
  }
  return null;
}
/* the creature at (x,z) facing the middle: its camera, 3-5 m behind it, sees past it, not into a trunk */
function camClear(x, z) {
  const r = hypot(x, z) || 1;
  for (const k of [2.2, 3.6, 5]) { const cx = x + x / r * k, cz = z + z / r * k; let t = 0; treesNear(cx, cz, q => { if (hypot(q.x - cx, q.z - cz) < (q.r || .4) + 1.3) t = 1 }); if (t) return false }
  return true;
}
/* the places tasks can be at (houses, barns, old cars, lamps, camps), nearest first, within reach of the start */
function modePlaces(seed) {
  const K = modePlaces.k || (modePlaces.k = {}); if (K.seed === seed && K.R === REGL && K.n == REGL.length && K.L) return K.L.slice();
  const maxR = clamp(WR * .45, 260, 520), rnd = rng(codeSeed(String(seed) + 'pl'));
  /* the places reached from the start without crossing a river come first (AI and people alike get there) */
  const L = REGL.filter(r => r.S && rimDist(r.x, r.z) < -90 && hypot(r.x, r.z) > 40 && hypot(r.x, r.z) < maxR).map(r => [r, rnd() + (dryLine(0, 0, r.x, r.z) ? 0 : 1)]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  Object.assign(K, {seed, L, R: REGL, n: REGL.length}); return L.slice();
}
/* no water on the straight way from (x0,z0) to (x1,z1), looked at every 3 m */
function dryLine(x0, z0, x1, z1) {
  const d = hypot(x1 - x0, z1 - z0), n = ceil(d / 3);
  for (let i = 1; i < n; i++) { const t = i / n; if (waterAt(lerp(x0, x1, t), lerp(z0, z1, t)) != null) return false }
  return true;
}
/* a task's spot at a place: by the workbench in a barn, the table in a cabin, the driver's door of a car */
function taskAt(r) {
  const o = r.t == 'barn' ? [2.6, -3.4, .5] : r.t == 'house' ? [-2.95, 2.0, .98] : r.t == 'cabin' ? [-1.5, -1.2, .78] : r.t == 'wreck' ? [1.35, .3, .8] : r.t == 'lamp' ? [1.2, 1.4, .5] : [2.2, 1.2, .4];
  const [x, z] = toW(r, o[0], o[1]); return [x, r.h + o[2], z];
}
/* an open spot far out (a flare to reach), seeded, minR to maxR from the middle */
function openFar(rnd, minR, from = null, maxR = clamp(WR * .5, 280, 560)) {
  const f = from || [0, 0];
  /* the first 150 tries also want a way there that crosses no river, from the start or from where the last task was
     (and, from a task, a walk of 120-380 m: far enough to be a run, not across the whole map) */
  for (let t = 0; t < 200; t++) {
    const a = rnd() * TAU, r = lerp(minR, maxR, rnd()), x = cos(a) * r, z = sin(a) * r, df = hypot(x - f[0], z - f[1]);
    if (spotOK(x, z) && (t >= 150 || dryLine(f[0], f[1], x, z)) && (!from || t >= 100 || df > 120 && df < 380)) return [x, terrainH(x, z), z];
  }
  return [cos(1) * minR, terrainH(cos(1) * minR, sin(1) * minR), sin(1) * minR];
}
const tk = (k, p, nm, o = {}) => ({k, p, nm, ...o});
const placeTk = (k, r, o) => tk(k, taskAt(r), PLACE_NM[r.t] || 'there', {ri: [r.i, r.j], ...o});
/* the helicopter (54h) comes only where every page knows it: an older page in the game, or an older host, and the flares are the way out by themselves as they were */
const heliNight = s => !(s && s.opt && s.opt.dens >= 1 && s.opt.dens < 3);
/* the plan for this night: stages of tasks (all done, or 'need' of them, moves on) */
function modePlan(s) {
  const id = modeId(s), rnd = rng(codeSeed(String(s.seed) + 'plan')), P = modePlaces(s.seed), S = [];
  const take = n => P.splice(0, n);
  const flares = (minR, say, esc, from, maxR) => ({k: 'reach', T: [tk('reach', openFar(rnd, minR, from, maxR), 'the flares')], need: esc ? 1e9 : 1, esc, say: esc && !heliNight(s) ? 'Red flares are burning out in the woods. Reach them and you are out.' : say});
  if (id == 'reach') { const [, r0, r1, w] = FLARES[setFlares(s)]; S.push(flares(r0, 'Red flares are burning ' + w + '. A helicopter is searching for you: wait at the flares until it sees you.', 1, null, r1)); /* (one place, the owner's message 403: it was up to three) */ }
  if (id == 'obj' && s.goals && s.pcs) S.push(pcPlan(s, rnd, P));
  else if (id == 'obj') {   /* (a host from before 55f) */
    /* as many objectives as were chosen: single jobs first, then the longer one that ends with the way out */
    let end = null;
    if (s.goals) { const n = clamp(round(+s.goals) || 4, 1, 8); end = goalEnd(n, rnd(), P.length, P.filter(r => r.t == 'camp').length); const keep = P.splice(0, end[0] == 'fires' ? 0 : end[1] == 4 ? 6 : 0), keepC = end[0] == 'fires' ? P.filter(r => r.t == 'camp').slice(0, 2) : []; for (const r of keepC) P.splice(P.indexOf(r), 1); goalJobs(n - end[1], rnd, P, S); P.unshift(...keep, ...keepC) }
    const camps = P.filter(r => r.t == 'camp' && !r.cold), sc = end ? end[0] : camps.length >= 2 && rnd() < .34 ? 'fires' : P.length < 3 ? 'flares' : rnd() < .5 || P.length < 5 ? 'truck' : 'radio';
    if (sc == 'flares') S.push(flares(400, 'Red flares are burning far out in the woods. Wait there until the helicopter sees you.', 1));
    else if (sc == 'radio') {
      const L = take(5), has = L.map((_, i) => i < 3).sort(() => rnd() - .5);
      S.push({k: 'search', T: L.map((r, i) => placeTk('search', r, {t: 3.2, has: has[i] ? 1 : 0})), need: min(3, L.length), say: 'The radio needs three fuses. Search the places with a lantern burning: some are empty.', what: 'fuse'});
      const R = P.find(r => r.t == 'cabin' || r.t == 'house') || take(1)[0] || L[0]; if (P.includes(R)) P.splice(P.indexOf(R), 1);
      S.push({k: 'fix', T: [placeTk('fix', R, {t: 7, w: 'fit the fuses into the radio'})], need: 1, say: 'You have the fuses. Fit them into the radio at ' + PLACE_NM[R.t] + '.'});
      S.push({k: 'call', T: [placeTk('call', R, {t: 5, w: 'call for help', loud: 1})], need: 1, say: 'The radio works. Call for help. It will hear you.'});
      S.push({k: 'wait', w: 75, say: 'Someone answered. They are coming. Hold out.'});
      S.push(flares(200, 'They are coming. Get to the flares and wait until the helicopter sees you.', 1, [R.x, R.z]));
    } else if (sc == 'truck') {
      const R = P.find(r => r.t == 'wreck') || take(1)[0]; if (R && P.includes(R)) P.splice(P.indexOf(R), 1);
      const L = take(4), has = L.map((_, i) => i < 2).sort(() => rnd() - .5);
      /* the old car at the wreck could still run; anywhere else it is a truck left there */
      const car = !R || R.t == 'wreck', V = car ? 'the old car' : 'the truck at ' + PLACE_NM[R.t], veh = car ? 'car' : 'truck', cap_ = t => t[0].toUpperCase() + t.slice(1);
      S.push({k: 'search', T: L.map((r, i) => placeTk('search', r, {t: 3.2, has: has[i] ? 1 : 0})), need: min(2, L.length), say: cap_(V) + ' could still run. It needs fuel and a battery. Search the places with a lantern burning.', what: 'part'});
      if (R) {
        S.push({k: 'fix', T: [placeTk('fix', R, {t: 9, w: 'fix the ' + veh})], need: 1, say: 'You have what it needs. Fix ' + V + '.'});
        S.push({k: 'call', T: [placeTk('call', R, {t: 4, w: 'start the engine', loud: 1, eng: 1})], need: 1, say: 'Start the engine. It will hear it.'});
        S.push({k: 'board', T: [placeTk('board', R, {})], w: 30, veh, say: 'The engine is running. Everyone to the ' + veh + ': it leaves in thirty seconds.'});
      }
    } else {
      const C = camps.slice(0, 3); for (const r of C) { r.cold = 1; P.splice(P.indexOf(r), 1) }
      S.push({k: 'fire', T: C.map(r => tk('fire', fireP(r), PLACE_NM.camp, {ri: [r.i, r.j]})), need: C.length, say: 'Light the signal fires at the dark campsites. You need a burning torch: torches catch at any fire or lamp.'});
      S.push({k: 'wait', w: 90, say: 'The fires are burning. Someone will see them. Hold out.'});
      S.push(flares(220, 'They are here. Get to the flares and wait until the helicopter sees you.', 1));
    }
    s.sc = sc;
  }
  return {S, P, rnd, seed: s.seed};
}
/* the public game: one task after another, made from the seed and how many are done (the same on every machine) */
function roamStage(mp, n) {
  const r_ = rng(codeSeed(String(mp.seed) + 'roam' + n)), P = modePlaces(mp.seed), k = floor(r_() * 4);
  const pick = m => { const L = []; for (let i = 0; i < 40 && L.length < m && P.length; i++) { const r = P[floor(r_() * P.length)]; if (!L.includes(r)) L.push(r) } return L };
  if (k == 0 && P.length >= 3) { const L = pick(3), hi = floor(r_() * L.length); return {k: 'search', T: L.map((r, i) => placeTk('search', r, {t: 3, has: i == hi ? 1 : 0})), need: 1, say: 'Supplies were left at one of the places with a lantern burning. Find them.', what: 'sup'} }
  if (k == 1 && P.length) { const r = pick(1)[0]; return {k: 'fix', T: [placeTk('fix', r, {t: 8, w: 'fix the generator', loud: 1})], need: 1, say: 'Get the generator at ' + PLACE_NM[r.t] + ' going. It will hear it.'} }
  if (k == 2) { const p = openFar(r_, 90); return {k: 'reach', T: [tk('reach', p, 'the flares')], need: 1, say: 'Someone lit flares out in the woods. Check them.'} }
  const camp = P.find(r => r.t == 'camp' && hsh(r.i, r.j, 77) >= .7);
  if (camp) return {k: 'fire', T: [tk('fire', fireP(camp), PLACE_NM.camp, {ri: [camp.i, camp.j]})], need: 1, say: 'Light the cold campfire. You need a burning torch.'};
  const p = openFar(r_, 80); return {k: 'reach', T: [tk('reach', p, 'the flares')], need: 1, say: 'Someone lit flares out in the woods. Check them.'};
}
const curStage = () => { const D = G.md, P = G.mp; if (!D || !P) return null; if (modeId() == 'roam') while (P.S.length <= D.st) P.S.push(roamStage(P, P.S.length)); return P.S[D.st] || null };

/* ---------- the start of a night (every machine, from startMatch) ---------- */
function modeStart(s) {
  G.inf = !(s.len > 0); if (G.inf) G.len = 1e7;
  G.md = {st: 0, d: [], wt: 0, out: {}, dn: {}, sc: 0, wk: 0, gn: 0};
  G.mp = modePlan(s);
  /* Survive the night in winter: every campsite has its fire going (the night is spent going from one to the next) */
  if (coldOn() && coldHard()) for (const r of REGL) if (r.t == 'camp') campSet(r);
  pcSync();
  /* nobody is listening for the noise you make */
  if (noMon()) for (const x of G.mp.S) if (x.say) x.say = x.say.replace(/ It will hear (it|you)\./, '');
  /* where each monster starts: anywhere, drawn anew every night (55k) */
  let k = 0; const at = [], exits = G.mp.S.filter(x => x.k == 'reach' || x.k == 'board').flatMap(x => x.T.map(t => t.p));
  for (const m of G.ents) if (m.mon) { const q = monStart(s, k, G.mp.S, at) || farSpot(s.seed, k, exits); k++; if (q) { at.push(q); m.pos = [q[0], terrainH(q[0], q[1]), q[1]]; m.yaw = m.look = atan2(-q[0], -q[1]); m.sp0 = [q[0], q[1]] /* (where it began: 55j) */ } }
  /* a stage that starts with a timer (none at the start, but the public game's next task) */
  for (const e of G.ents) e.cold = e.frz = e.wet = e.wk = e.wkA = 0; coldFx(0);
}
/* the words at the start, when the sunset is over (85: replaces 'Stay alive until dawn.') */
function modeIntro() {
  const me = G.me, id = modeId(); if (!me) return;
  const w = G.setup.wake > 0 ? (monsters().length > 1 ? ' They wake in ' : ' It wakes in ') + (G.setup.wake < 60 ? G.setup.wake + ' seconds.' : G.setup.wake / 60 + (G.setup.wake == 60 ? ' minute.' : ' minutes.')) : '';
  clearTimeout(modeIntro.t); modeIntro.t = setTimeout(() => modeTell(1), 5200);
  if (me.mon) { say(G.setup.wake > 0 ? 'You are asleep. You can look around, but not move.' : goalOf(me), 4.5); return }
  say(goalOf(me) + w, 5);
}
/* what this game is about for whoever you are, in one line: said at the start, and always there in the pause screen */
function goalOf(me) {
  const id = modeId();
  if (me.mon && noHum()) return 'No humans tonight. The woods are yours.';
  if (me.mon) return id == 'hunt' ? 'Survive' + (G.inf ? '' : ' until dawn') + '. The hunters are after you, and every so often you howl: they hear where you are. Keep moving.' : pcS() ? pcGoal(1) : id == 'reach' || id == 'obj' ? 'They are trying to get out. Stop them.' : id == 'roam' ? 'Hunt them. They keep coming.' : 'Kill them all before ' + (id == 'night' ? 'morning' : G.inf ? 'they kill you' : 'dawn') + '.';
  if (id == 'classic' && pubEndT()) return noMon() ? 'Stay alive until the time is up.' : 'Stay alive until the time is up, or kill it together. Die and you come back.';
  return ((noMon() && introAlone(id)) || {classic: G.inf ? !lastN() ? 'Kill it before it kills you.' : lastN() == 1 ? 'Stay alive. The last one standing wins.' : 'Stay alive. The last ' + lastN() + ' standing win.' : 'Stay alive until dawn.', night: 'Stay alive until morning.' + (coldOn() ? ' Stay near fire.' : ''), hunt: 'Find it and kill it before the night is over. Listen for its howl.', reach: 'Find red flares and wait there until the helicopter sees you.', obj: pcS() ? pcGoal() : !G.setup.goals ? 'Find out what needs doing.' : goalsOf() == 1 ? 'Do what it takes to get out.' : 'Do all ' + goalsOf() + ' objectives to get out.', roam: 'The open woods. Tasks keep coming.'}[id] || 'Stay alive until dawn.');
}
/* the same in a night without a monster: only where the words speak of it ('' for the rest) */
const introAlone = id => id == 'classic' && G.inf ? !lastN() ? 'Nothing is out there tonight. The woods are yours.' : (lastN() == 1 ? 'The last one standing wins.' : 'The last ' + lastN() + ' standing win.') + (coldOn() ? ' It only gets colder, so stay near fire.' : ' Nothing is out there tonight.') : '';
/* say what the current task is: at its start (1), or as a reminder with where it is from here */
function modeTell(start) {
  const S = curStage(), me = G.me; if (!S || !me || G.winner || G.phase != 'play') return;
  if (noHum() || S.k == 'jobs' && (me.mon || !start)) return;   // (55f: its own words)
  if (me.mon) { if (start && S.say && S.k != 'wait') say(S.k == 'reach' ? 'They are heading for the flares.' : S.k == 'board' ? 'They are leaving in the ' + (S.veh || 'truck') + '.' : 'They are ' + ({search: 'searching the places', fix: 'fixing something', call: 'making noise', fire: 'lighting fires'}[S.k] || 'up to something') + '. Your map shows where.', 4); return }
  if (!alive(me)) return;
  let t = start ? S.say : '';
  if (S.k == 'wait') t = t || 'Hold out. ' + max(0, ceil(G.md.wt - G.t)) + ' seconds.';
  if (t) modeNote(t, start ? 11 : 7);
}
const openTasks = S => (S.T || []).filter((x, i) => !G.md.d[i]);
/* ---------- the host, every step of the night ---------- */
function modeStep(dt) {
  const D = G.md, M = modeOf(); if (!D || G.phase != 'play' || G.winner) return;
  if (G.setup.wake > 0 && !D.wk) {
    let up = G.t >= G.setup.wake;
    /* it wakes early when a player comes near it (about 10-20 feet) */
    if (!up) for (const m of monsters()) if (alive(m)) for (const h of hunters()) if (alive(h) && !h.away && !h.left && dist2(h.pos, m.pos) < WAKE_NEAR) { up = true; break }
    /* nor does it sleep on when it is struck */
    if (!up) up = monsters().some(m => m.hitT > 0 && G.t - m.hitT < 1);
    if (up) { D.wk = 1; modeSend({e: 'wake'}); for (const m of monsters()) if (alive(m)) { sleepUp(m); emit('snd', {n: 'roar', p: m.pos, id: m.id}) } }
  }
  fenced('knowing', knowStep);   // what everybody has seen and been told (55h)
  if (coldOn()) for (const h of hunters()) if (alive(h)) coldStep(h, dt);
  /* the dead come back while they have lives left (55e), somewhere else: not those who left the game, and someone disconnected
     when they are here again (94c-leave) */
  if (livesOn()) for (const h of hunters()) if (h.state == 'dead' && !h.away && comingBack(h) && G.t - (h.deadAt ?? G.t) > livesWait()) respawnH(h);
  pubHurry(hunters());
  if (monReturnOn()) for (const m of monsters()) if (monReturnOn(m) && m.state == 'dead' && !m.left && !m.away) { m.deadAt ??= G.t; if (G.t - m.deadAt > monReturnWait()) respawnM(m) }
  if (M.howl) huntHowls();
  fenced('helicopter', heliStep, dt);   // 54h
  const S = curStage(); if (!S) return;
  if (S.k == 'jobs') { pcStep(S); return }
  let ch = 0;
  if (S.k == 'fire') S.T.forEach((x, i) => { const r = reg(x.ri[0], x.ri[1]); if (!D.d[i] && r && r.lit === G.setup) { D.d[i] = 1; ch = 1; helpDid(ent(r.litBy)); modeSend({e: 'done', i}) } });
  if (S.k == 'reach' && !(S.esc && heliNight(G.setup)))/* (a way out: the helicopter takes them, 54h) */ for (const h of hunters()) {
    if (!alive(h) || h.kst || h.state == 'held') continue;
    S.T.forEach((x, i) => { if (dist2(x.p, h.pos) < 6) { if (!D.d[i]) { D.d[i] = 1; ch = 1; h.gd = (h.gd || 0) + 1; helpDid(h); modeSend({e: 'done', i, by: h.id}) } if (S.esc) escape(h) } });
  }
  if ((S.k == 'wait' || S.k == 'board') && !D.wt) D.wt = G.t + S.w;
  if ((S.k == 'wait' || S.k == 'board') && G.t >= D.wt) {
    if (S.k == 'board') {
      const on = hunters().filter(h => alive(h) && !h.kst && dist2(h.pos, S.T[0].p) < 12);
      /* nobody at it: nobody drives it away. The engine dies and has to be started again (the night goes on) */
      if (!on.length) { D.st--; D.d = []; D.wt = 0; modeSend({e: 'stall'}); return }
      for (const h of on) escape(h);
    }
    stageNext(); return;
  }
  if (ch && D.d.filter(v => v == 1).length >= S.need) stageNext();
}
/* Hunt: every 38-52 s each monster howls, and everyone hears where it is (its place goes on the hunters' HUD and
   is where the AI hunters head). The first howl comes 25-35 s after it wakes. */
function huntHowls() {
  if (monAsleep()) return;
  for (const m of monsters()) {
    if (!alive(m)) continue;
    if (m.hwN == null) { m.hwN = G.t + 25 + random() * 10; (G.md.hn ||= {})[m.id] = round(m.hwN) }
    if (G.t >= m.hwN && monShown(m)/* (not as a person: 53e) */) { m.hwN = G.t + 38 + random() * 14; (G.md.hn ||= {})[m.id] = round(m.hwN); huntHeard(m, 1) }
  }
}
/* the hunters know where it is now: it howled (1), or it was hit (0, no sound) */
function huntHeard(m, loud) {
  G.md.hk = {p: m.pos.map(v => round(v)), t: round(G.t), id: m.id};
  if (loud) emit('snd', {n: 'roar', p: m.pos, id: m.id});
  modeSend({e: loud ? 'howl' : 'mark', id: m.id});
}
function stageNext() { const D = G.md; D.st++; D.d = []; D.wt = 0; if (modeId() == 'roam') D.sc++; const S = curStage(); if (S && (S.k == 'wait' || S.k == 'board')) D.wt = G.t + S.w; modeSend({e: 'stage'}) }
/* the host tells everyone (and itself, through fxHook) */
function modeSend(o) { emit('mode', {...o, m: modeWire()}) }
/* (Objectives, 55f: a page from before knows only stages: past the last one it shows nothing rather than something wrong) */
const modeWire = () => { const D = G.md || {}, S = pcS(); return {...(S ? {pc: [D.cr, D.cs, D.sm, D.by, D.dl].map(a => [...(a || [])])} : {}), st: S ? 99 : D.st, d: [...(D.d || [])], wt: round((D.wt || 0) * 10) / 10, out: {...D.out}, dn: {...D.dn}, sc: D.sc, wk: D.wk, hk: D.hk || null, hn: D.hn || null, ...(D.kl ? {kl: D.kl} : {}), ...(D.hl ? {hl: heliWire(D.hl)} : {})} };
function modeApply(w) {
  if (!w || typeof w != 'object') return;
  const D = G.md || (G.md = {});
  Object.assign(D, {st: +w.st || 0, d: Array.isArray(w.d) ? w.d : [], wt: +w.wt || 0, out: w.out || {}, dn: w.dn || {}, sc: +w.sc || 0, wk: +w.wk || 0, hk: w.hk && Array.isArray(w.hk.p) ? w.hk : null, hn: w.hn && typeof w.hn == 'object' ? w.hn : null, kl: w.kl && typeof w.kl == 'object' ? w.kl : null, hl: heliTold(w.hl)});
  if (pcS()) { D.st = 0; const A = Array.isArray(w.pc) ? w.pc : []; ['cr', 'cs', 'sm', 'by', 'dl'].forEach((k, i) => { D[k] = Array.isArray(A[i]) ? A[i] : [] }); D.cs = D.cs.map(c => Array.isArray(c) && c.length > 2 && c.every(Number.isFinite) ? c : null); pcSync() }
  for (const e of G.ents) if (D.out[e.id] && !e.out) { e.out = +D.out[e.id] || 1 }
}

/* ---------- things to do at a task (hunters: Use) ---------- */
function modeAct(e) {
  const S = curStage(); if (!S || !S.T || G.winner) return null;
  if (S.k == 'jobs') return pcAct(e, S);
  for (let i = 0; i < S.T.length; i++) {
    const x = S.T[i]; if (G.md.d[i] || !/search|fix|call/.test(x.k)) continue;
    if (dist2(x.p, e.pos) < 2.3 && abs(x.p[1] - e.pos[1]) < 2.2) {
      const s = x.k == 'search' ? 'Hold to search ' + x.nm : 'Hold to ' + x.w;
      return {a: 'mode', i, st: G.md.st, t: x.t, s, p: x.p};
    }
  }
  return null;
}
/* the host: a task held long enough */
function modeDo(e, x) {
  if (pcS()) return pcDo(e, x);
  const S = curStage(), D = G.md; if (!S || !S.T || D.d[x.i] || x.st != null && x.st != D.st) return;   // (the task moved on while they held Use)
  const T = S.T[x.i]; if (!T) return; helpDid(e);
  if (T.k == 'search') {
    /* (never a search that cannot be finished: when the places left are fewer than what is still missing, it is here) */
    const left = S.T.filter((q, i) => !D.d[i]).length, miss = S.need - D.d.filter(v => v == 1).length, has = T.has || left <= miss;
    D.d[x.i] = has ? 1 : 2; if (has) e.gd = (e.gd || 0) + 1; modeSend({e: has ? 'found' : 'empty', i: x.i, by: e.id});
  }
  else { D.d[x.i] = 1; e.gd = (e.gd || 0) + 1; modeSend({e: 'done', i: x.i, by: e.id}) }
  if (T.loud) { emit('snd', {n: 'shout', p: e.pos, id: e.id}); e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }   // it hears it: the circle on its map closes in
  if (D.d.filter(v => v == 1).length >= S.need) stageNext();
}

/* ---------- getting out, coming back ---------- */
function escape(h) {
  if (h.out) return;
  h.out = max(.01, G.t); G.md.out[h.id] = max(1, round(G.t));
  cancelAct(h); h.use = h.act = null; h.vel = [0, 0, 0];
  modeSend({e: 'esc', id: h.id});
  /* out of the woods: the person leaves the world (the night goes on for the others) */
  h.pos = [h.pos[0], -400, h.pos[2]];
}
/* someone who died with a life left comes back somewhere else in the woods */
function respawnSpot() {
  const S = modePlaces(G.setup.seed), H = hunters().filter(h => alive(h) && !h.out);
  for (let t = 0; t < 60; t++) {
    const near = t < 30 && S.length ? S[floor(random() * S.length)] : null, far = t < 45 ? 70 : 40;
    const a = random() * TAU, r = near ? 14 + random() * 22 : 40 + random() * clamp(WR * .35, 180, 380);
    const x = (near ? near.x : 0) + cos(a) * r, z = (near ? near.z : 0) + sin(a) * r;
    if (spotOK(x, z, far)) { const g = H.sort((a, b) => dist2(a.pos, [x, 0, z]) - dist2(b.pos, [x, 0, z]))[0]; return {p: [x, terrainH(x, z), z], yaw: g ? atan2(g.pos[0] - x, g.pos[2] - z) : random() * TAU} }
  }
  return lateSpot();
}
function replaceEnt(old, e) {
  radarKeep(old, e);
  const i = G.ents.indexOf(old); if (i >= 0) G.ents[i] = e; else G.ents.push(e);
  /* a new body starts with free hands: what the old one held down (a stick, a crouch) would walk this one off by itself */
  if (G.me === old) { G.me = e; IN.yaw = e.look; IN.pitch = 0; handsOff(1) /* (86d) */ }
  if (G.host) inDrop(e.id);   // nor does what their page last sent as they died
  if (CAMV.who == old.id) CAMV.who = null;
  if (typeof NSY != 'undefined') { NSY.A && NSY.A.delete(e.id); if (G.host) NSY.full = 1 }
}
function respawnH(h) {
  const S_ = respawnSpot(), d = {id: h.id, own: h.own, name: h.name, ap: h.ap};
  const e = mkLate(d, S_.p, S_.yaw); e.late = 0;
  Object.assign(e, {away: h.away, afk: h.afk, left: h.left, sd: h.sd, sh: h.sh, wl: h.wl, gd: h.gd});
  if (h.ai) e.ai = mkHumAI(e.id);
  livesOver(h, e);
  G.md.dn[h.id] = (G.md.dn[h.id] || 0) + 1;
  replaceEnt(h, e);
  modeSend({e: 'resp', id: e.id, d: {...d, ap: outAp(d.ap)}, o: packEnt(e)});
}
/* keep: only somewhere else, with the life and the wounds it has (94f-pub-role) */
function respawnM(m, keep) {
  const H = hunters().filter(h => alive(h) && !h.out);
  let q = monBack(H);   // (55k)
  q = q || farSpot(G.setup.seed + random(), 0) || [200, 0];
  const e = mkMonster({id: m.id, mtype: m.mtype, mx: m.mx, own: m.own, name: m.name, skin: m.skin, pos: [q[0], terrainH(q[0], q[1]), q[1]], yaw: atan2(-q[0], -q[1]), life: keep ? m.life : m.maxLife, maxLife: m.maxLife});
  e.look = e.yaw; e.away = m.away; e.afk = m.afk; if (keep) e.gore = m.gore; roleKeep(m, e); if (m.ai) e.ai = mkMonAI(m.skin || 0, e);
  replaceEnt(m, e);
  modeSend({e: 'mresp', id: e.id, d: {own: m.own, name: m.name, skin: m.skin, mtype: m.mtype || undefined, mx: m.mx}, o: packEnt(e)});
  if (!keep) emit('snd', {n: 'roar', p: e.pos, id: e.id});
}

/* ---------- AI hunters help (50-ai: after gear, before their crew) ---------- */
/* the two who go for each of this stage's tasks: chosen once, nearest first, and kept until one can no longer go (dead,
   gone, down for 20 s, following a friend), then the next nearest takes that place; each goes to the nearest task it
   is one of the two for. (Chosen afresh each frame by straight-line distance, the pair changed hands whenever the two
   had to walk away from it round a river to its bridge, and the new pair walked back the other way: Objectives
   stalled for whole nights with everyone going back and forth.) */
let MODE_CREW = null;
function modeCrew(S, T, e) {
  const able = h => h && h.ai && alive(h) && !h.out && !h.fw && h.state == 'ok';
  let C = MODE_CREW;
  if (!C || C.md !== G.md || C.S !== S) C = MODE_CREW = {md: G.md, S, by: {}, u: {}};
  const H = hunters(), byId = new Map(H.map(h => [h.id, h]));
  const keep = id => { const h = byId.get(id); if (able(h)) { h.ai.mcd = 0; return true } if (!h || !alive(h) || h.out || h.fw || !h.ai) return false; h.ai.mcd = h.ai.mcd || G.t; return G.t - h.ai.mcd < 20 };
  /* (Objectives, 55f: many at once. One each, a second only when there are hands to spare) */
  const two = S.k != 'jobs' || H.filter(able).length >= 2 * T.length ? 2 : 1;
  let best = null, bd = 1e18;
  for (const [x, i] of T) {
    /* (Objectives: whoever does not get there in good time lets somebody else try, and tries another one) */
    const jb = S.k == 'jobs', late = id => { const k = i + '|' + id, u = C.u[k]; return jb && u && G.t > u && (G.t < u + 150 || (C.u[k] = 0, false)) };
    const ids = C.by[i] = (C.by[i] || []).filter(id => keep(id) && !late(id));
    if (ids.length < two) for (const h of H.filter(h => able(h) && !ids.includes(h.id) && knowsTask(h, x) && !(S.k == 'jobs' && Object.entries(C.by).some(([k, L]) => +k !== i && !G.md.d[k] && L.includes(h.id))) && !late(h.id)).sort((a, b) => dist2(a.pos, x.p) - dist2(b.pos, x.p))) { if (ids.length >= two) break; ids.push(h.id); if (jb) C.u[i + '|' + h.id] = G.t + 90 + dist2(h.pos, x.p) * 1.3 }
    if (ids.includes(e.id)) { const d = dist2(x.p, e.pos); if (d < bd) { bd = d; best = [x, i, d] } }
  }
  return best;
}
/* is this one of those who do what the night asks for now? */
const modeOnCrew = e => { const C = MODE_CREW; return !!C && C.md === G.md && C.S === curStage() && Object.values(C.by).some(L => L.includes(e.id)) };
function modeAI(e, A, I, face, scan, dt) {
  const S = curStage(), M = modeOf(); if (!G.md || G.winner) return false;
  /* the cold: to a lit campfire in good time (a fire can be 400 m off: they set out at half cold), and stay until warm;
     with a burning torch, a dark campfire much nearer is lit instead */
  if (coldOn() && coldHard()) {
    const c = e.cold || 0; if (c > .45) A.warm = 1; else if (c < .06 || c < .35 && isLit(e.lt) && e.lt.fuel > 40) A.warm = 0;
    if (A.warm) {
      const lit = nearFire(e.pos, 900), dark = e.lt && e.lt.k == 'torch' && e.lt.lit ? nearFire(e.pos, 260, 0) : null;
      const dl = lit ? hypot(lit.x - e.pos[0], lit.z - e.pos[2]) : 1e9, b = dark && hypot(dark.x - e.pos[0], dark.z - e.pos[2]) < dl - 100 ? dark : lit;
      /* any other fire that is nearer (55e WARMS) */
      const w = nearWarm(e.pos, 900); if (w && (!b || hypot(w[0] - e.pos[0], w[2] - e.pos[2]) < hypot(b.x - e.pos[0], b.z - e.pos[2]) - 8)) { A.why = 'warm'; if (dist2(w, e.pos) > 2.8) go(e, I, w, c > .7 && e.en > 25, 2.2); else face(w, .2); return true }
      /* no fire they would live to reach: inside somewhere, and stay there (it gets no worse) */
      const far = b ? hypot(b.x - e.pos[0], b.z - e.pos[2]) : 1e9, q = far / 3.2 > (1 - c) * COLD.hardT ? coldRoof(e.pos, min(far, 500)) : null;
      if (q) { const p = [q.x, q.h, q.z]; A.why = 'warm'; if (dist2(p, e.pos) > 1.6) go(e, I, p, c > .7 && e.en > 25, 1.2); else { face(p, 1); coldHop(e, A, I) } return true }
      if (b) {
        const p = fireP(b); A.why = 'warm';
        if (b === dark) { if (dist2(p, e.pos) > 1.9) go(e, I, p, c > .7 && e.en > 25, 1.4); else { face(p, .1); I.use = 1 } return true }
        const [x, z] = toW(b, 2.9, 2.4); if (hypot(x - e.pos[0], z - e.pos[2]) > 1.5) go(e, I, [x, p[1], z], c > .7 && e.en > 25, 1); else face(p, .2); return true;
      }
    }
  }
  if (M.howl) return huntAI(e, A, I, face, scan);
  if (!S || !S.T || S.k == 'wait') return false;
  if (S.k == 'jobs' && (pcSmokeAI(e, S, A, I, face) || pcBringAI(e, S, A, I, face, scan))) return true;
  /* only what they know of (55h): until then they search with their crew (51-team). One somebody else has emptied meanwhile stays worth the walk until
     they get there or hear of it. And only what is theirs to do (55i) */
  const K = knowOf(e), T = S.T.map((x, i) => [x, i]).filter(([x, i]) => !x.dp && (!G.md.d[i] || G.md.d[i] == 2 && !K.E.has(kpK(x.p))) && K.T.has(kpK(x.p)) && helpMay(e, S, x, i)); if (!T.length) return false;
  /* who goes: everyone for a way out, the nearest two for anything else (a lone bot never does all of it while you wait) */
  const all = S.k == 'board' || S.k == 'reach' && S.esc;
  let tgt = T.map(([x, i]) => [x, i, dist2(x.p, e.pos)]).sort((a, b) => a[2] - b[2])[0];
  if (!all) {
    if (!(tgt = modeCrew(S, T, e))) return false;
    if (S.k == 'fire' && !(e.lt && e.lt.k == 'torch' && e.lt.lit)) return false;   // 50-ai's own wants find them a flame first
  }
  /* where they think it is: right once they have seen it */
  const kind = S.k == 'jobs' ? tgt[0].k : S.k;
  const x0 = tgt[0], q0 = K.T.get(kpK(x0.p)), x = q0.sure ? x0 : {...x0, p: q0.p}; A.why = 'task'; if (!q0.sure) knowMiss(K, x0, e, dt); if (!q0.sure && dist2(x.p, e.pos) < 4) { scan(); return true }
  if (S.k == 'fire') { if (dist2(x.p, e.pos) > 1.9) go(e, I, x.p, tgt[2] > 30 && e.en > 30, 1.4); else { face(x.p, .1); I.use = 1 } return true }
  if (S.k == 'reach' || S.k == 'board') { const P = S.esc && heliTo(e) || x.p; if (dist2(P, e.pos) > 3) go(e, I, P, tgt[2] > 25 && e.en > 25, 2); else scan(); return true }
  if (dist2(x.p, e.pos) > (kind == 'fire' ? 1.9 : 1.6)) { go(e, I, x.p, tgt[2] > 30 && e.en > 30, kind == 'fire' ? 1.4 : 1.1); return true }
  face(x.p, .3); const q = interact(e); if (q && q.a == 'mode') I.use = e.usedE && !e.use ? 0 : 1; return true;   /* (let go and take hold again: the next job can be at the same place) */
}

/* Hunt: the AI hunters go after it. Where one of them last saw it; else where it last howled, then searching round
   there; else sweeping the woods. Each keeps a few metres off the others' line so they come in as a loose group, and
   they run while it is far. (The fighting itself is 50-ai's, made bolder in Hunt.) */
function huntAI(e, A, I, face, scan) {
  const th = A.threat, hk = G.md.hk, o = A.off || 0;
  let p = null, why = 'hunt';
  if (th && G.t - th.t < 15) p = th.p;
  else if (hk && G.t - hk.t < 150) {
    /* on the way to the howl, then a search round it: a new spot within 35 m when one is reached */
    if (!A.hs_ || A.hs_.t !== hk.t) A.hs_ = {t: hk.t, p: hk.p, at: G.t};
    if (dist2(A.hs_.p, e.pos) < 6 || G.t - A.hs_.at > 40) { const a = random() * TAU, r = 10 + random() * 25; A.hs_ = {t: hk.t, p: [hk.p[0] + cos(a) * r, hk.p[1], hk.p[2] + sin(a) * r], at: G.t} }
    p = A.hs_.p;
  } else {
    if (!A.hw_ || dist2(A.hw_.p, e.pos) < 8 || G.t - A.hw_.at > 70) { const a = random() * TAU, r = 40 + random() * clamp(WR * .3, 120, 260); A.hw_ = {p: [cos(a) * r, 0, sin(a) * r], at: G.t} }
    p = A.hw_.p; why = 'sweep';
  }
  const d = dist2(p, e.pos), q = d > 12 ? [p[0] + cos(o) * 4, p[1], p[2] + sin(o) * 4] : p;
  A.why = why; go(e, I, [q[0], terrainH(q[0], q[2]), q[2]], d > 35 && e.en > 35, 1.2);
  scan();
  return true;
}

/* ---------- what everyone sees and hears ---------- */
/* events from the host (and the host's own, through fxHook) */
function modeFx(ev) {
  const was = G.md ? {...G.md} : null;
  if (!G.host && ev.m) modeApply(ev.m);
  const me = G.me, by = ev.by != null && G.ents.find(x => x.id == ev.by), byN = by ? (by === me ? 'You' : cleanName(by.name)) : 'Someone';
  switch (ev.e) {
    case 'wake': if (me) say(me.mon ? 'You are awake. Hunt.' : 'Something woke up out there.', 4); break;
    case 'found': { const S = curStage(), n = G.md.d.filter(v => v == 1).length; modeTone('find', ev.i); if (S && S.k == 'search') say(byN + ' found ' + ({fuse: 'a fuse', part: n == 1 ? 'a can of fuel' : 'a battery', sup: 'the supplies', pack: 'the pack', keys: 'the keys'}[S.what] || 'something') + '.' + (S.need > 1 ? ' ' + n + ' of ' + S.need + '.' : ''), 3.5); break }
    case 'empty': mapEmpty(ev.i, ev.by); if (by === me) { say('Nothing here.', 2.5); realNo(me) } break;
    case 'done': modeTone('done'); if (by && by !== me) toast(byN + ' did it'); break;
    case 'esc': { const S0 = curStage(), h = G.ents.find(x => x.id == ev.id); if (h) h.out = h.out || 1; modeTone('out'); if (h === me) { if (S0 && S0.k == 'board') say('You got out.', 5) }/* (by helicopter: 54j says it) */ else if (h) toast(cleanName(h.name) + ' got out'); break }
    case 'resp': if (!G.host) { const old = G.ents.find(x => x.id == ev.id), e = mkLate(ev.d, ev.o.p, +ev.o.y || 0); e.late = 0; if (old) { lifeKeep(old, e); replaceEnt(old, e) } else G.ents.push(e); unpack(ev.o, 1) }
      { const e = G.ents.find(x => x.id == ev.id); if (e && e === G.me) say('You are back, somewhere else.', 3.5) } break;
    case 'mresp': if (!G.host) { const old = G.ents.find(x => x.id == ev.id), e = mkMonster({id: ev.id, mtype: mtypeOf(ev.d), mx: mxClean(ev.d.mx), own: ev.d.own, name: ev.d.name, skin: ev.d.skin, pos: [...ev.o.p], yaw: +ev.o.y || 0}); if (old) { e.maxLife = old.maxLife; replaceEnt(old, e) } else G.ents.push(e); unpack(ev.o, 1) }
      if (me) say(me.mon ? 'You are back. Hunt.' : modeId() == 'night' ? 'It is not dead. It is out there again.' : 'It came back.', 4); break;
    case 'howl': {
      const m = G.ents.find(x => x.id == ev.id), hk = G.md.hk; if (!me || !hk) break;
      if (me.mon) { if (m === me) say('You howled. They heard where you are.', 3.5); break }
      break;   /* (the howl itself tells you: 88-hear-cue shows it to those who cannot hear) */
    }
    case 'pcg': case 'pct': case 'pcd': case 'pcv': case 'smo': pcFx(ev); break;
    case 'hurry': if (G.setup && G.setup.pub && +ev.end > 0) G.setup.pub.end = +ev.end; say('Somebody got out. The next game starts in ' + ceil(pubLeft() / 60) + ' minutes.', 6); break;
    case 'stall': if (me && !me.mon) modeNote('Nobody was at the ' + ((curStage() && curStage().veh) || 'truck') + '. The engine died. Start it again.', 9); else if (me) say('They missed their ride. The engine died.', 4); break;
  }
  /* a new task: say so (and how far it is), with a low bell */
  if (was && G.md && (G.md.st != was.st) && ev.e != 'stall') { modeTone('stage'); setTimeout(() => modeTell(1), 900) }
}
/* reminders now and then (where the current task is from here); the cold on this page */
function modeTick(dt) {
  modeHud(dt); coldFx(dt);
  if (G.phase != 'play' || !G.md) return;
  /* the monster player waiting to wake: a countdown */
  const me = G.me; if (me && me.mon && monAsleep()) { const s = ceil(G.setup.wake - G.t); if (s != modeTick.s) { modeTick.s = s; say('You wake in ' + floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 1.5, 1/* (its own display: also in realistic mode, 86f) */) } }
}
/* what to do now, or what just happened: a line at the bottom for a few seconds, then it is gone */
function modeNote(t, s = 5) { say(t, min(s, 6)) }
/* Nothing about the game stays on the screen while you play (owner message 238): what it is about is said at the start, and the
   pause screen has it all (modePause). Only when you are out of the woods or dead there is a line that says so. */
function modeHud(dt) {
  let o = $('mobj');
  const me = G.me, M = modeOf(), live = !!(me && !me.mon && G.phase == 'play' && !G.winner && G.md), st = !live ? '' : me.out ? 'out' : !alive(me) && comingBack(me) ? 'dead' : '';
  if (paused && G.phase == 'play' && (modeHud.p = (modeHud.p || 0) + dt) > (ROUGH.g ? .07 : .5)/* (the count of people glitches: 88x) */) { modeHud.p = 0; pauseInfo() }
  if (!o) {
    if (!st) return;
    o = document.createElement('div'); o.id = 'mobj';
    o.innerHTML = '<b></b><span><em></em></span>';
    $('hud').append(o);
  }
  if (o.hidden == !!st) o.hidden = !st;
  if (!st) return;
  modeHud.t = (modeHud.t || 0) + dt; if (modeHud.t < .2 && o.dataset.st == st) return; modeHud.t = 0;
  if (o.dataset.st != st) { o.dataset.st = st; o.classList.remove('new'); void o.offsetWidth; o.classList.add('new') }
  const left = hunters().filter(h => alive(h) && !h.kst).length;
  o.querySelector('b').textContent = st == 'out' ? 'You got out' : 'You died';
  o.querySelector('em').textContent = st == 'out' ? left ? 'Waiting for the others · ' + left + ' still in the woods' : 'Everyone is out of the woods' : 'Back in ' + max(1, ceil(livesWait() - (me.deadT || 0))) + ' s, somewhere else' + (livesTxt(me) ? ' · ' + livesTxt(me) : '');
}
/* the pause screen: which game this is, what it is about and how it stands */
function pauseInfo() {
  const a = MODES[modeId()].n, b = modePause() + ' Nothing stops while you are in here.';
  const g = $('pgoal'), t = G.me ? G.me.out ? 'You got out. Wait for the others.' : goalOf(G.me) : ''; if (g.textContent != t) g.textContent = t;
  pcList();
  if ($('pt').textContent != a) $('pt').textContent = a; roughPut($('pinfo'), b);
  carryShow(G.me);
}
/* (the host) Hunt: a hit tells everyone where it is, now and then */
function modeHit(ev) {
  const me = G.me; hitFrom(ev); if (!me || !G.md) return; const m = G.ents.find(x => x.id == ev.id);
  if (G.host && !me.mon && modeOf().howl && m && alive(m) && (!G.md.hk || G.t - G.md.hk.t > 6)) huntHeard(m, 0);
}
/* ---------- the lanterns at the tasks ----------
   An old storm lantern left at every place to search or fix: outdoors it hangs from a crooked stake knocked into the
   ground beside the spot (its arm reaching over it), indoors it stands on the floor. Glass, wire guard, cap and bail. */
function stormLantern(m, x, y, z, hang) {
  const I = 26, G_ = 27;
  if (hang) m.tube([[x - .068, y + .21, z], [x - .04, y + .29, z], [x, y + .315, z], [x + .04, y + .29, z], [x + .068, y + .21, z]], [.006, .006, .006, .006, .006], 4, I, {ur: 1});   // the bail it hangs by
  else m.tube([[x - .07, y + .2, z], [x - .045, y + .27, z], [x, y + .29, z], [x + .045, y + .27, z], [x + .07, y + .2, z]], [.006, .006, .006, .006, .006], 4, I, {ur: 1});
  m.tube([[x, y + .262, z], [x, y + .235, z], [x, y + .205, z]], [.016, .052, .07], 10, I, {ur: 1, cap: I});        // the cap
  m.tube([[x, y + .205, z], [x, y + .17, z], [x, y + .1, z], [x, y + .055, z]], [.048, .062, .066, .05], 10, G_, {ur: 1, cap: G_});   // the glass, lit
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .4, c = cos(a) * .072, d = sin(a) * .072; m.tube([[x + c * .8, y + .205, z + d * .8], [x + c, y + .13, z + d], [x + c * .85, y + .055, z + d * .85]], [.004, .004, .004], 4, I, {ur: 1}) }
  m.tube([[x, y + .055, z], [x, y + .03, z], [x, y, z]], [.06, .074, .07], 10, I, {ur: 1, cap: I});                // the fuel tank below
}
function lanternMeshes() {
  if (MS.mlanS) return;
  const s = new Mesh();
  /* a split stake of dead wood, leaning a little, an iron arm nailed on near the top, a hook at its end */
  s.tube([[0, -.35, 0], [.015, .6, .01], [.03, 1.25, .02], [.045, 1.62, .03]], [.05, .046, .042, .036], 7, L.OAK, {ur: 1, vs: .4, cap: L.RINGS});
  s.tube([[.03, 1.5, .03], [.17, 1.56, .03], [.33, 1.58, .03], [.4, 1.575, .03]], [.013, .012, .011, .01], 5, 26, {ur: 1});
  s.tube([[.03, 1.38, .03], [.12, 1.47, .03], [.2, 1.56, .03]], [.009, .009, .008], 4, 26, {ur: 1});
  s.tube([[.4, 1.575, .03], [.4, 1.545, .03], [.39, 1.53, .03]], [.006, .006, .005], 4, 26, {ur: 1});
  stormLantern(s, .4, 1.215, .03, 1);
  MS.mlanS = s.build();
  const f = new Mesh(); stormLantern(f, 0, 0, 0, 0); MS.mlanF = f.build();
}
/* where a task's lantern goes (once per task): the stake a metre out from the spot, away from the middle of the place
   (off the car's door, the bench, the tent), its arm reaching back over the spot; indoors, on the floor by it */
function lanternAt(x) {
  if (x.lan) return x.lan;
  const r = x.ri && reg(x.ri[0], x.ri[1]), inside = r && (r.t == 'barn' || r.t == 'cabin' || r.t == 'house') && x.k != 'fire';
  if (inside) { const [u, w] = toW(r, ...(r.t == 'barn' ? [2.6, -2.7] : [-.9, -1.2])); return x.lan = {in: 1, p: [u, r.h + .02, w], q: qY(r.yaw || 0), L: [u, r.h + .15, w]} }
  let dx = 1, dz = 0;
  /* (a campfire is off to one side of the camp's lean-to: out from the middle is away from the tent too) */
  if (r) { const vx = x.p[0] - r.x, vz = x.p[2] - r.z, l = hypot(vx, vz); if (l > .4) { dx = vx / l; dz = vz / l } }
  const k = x.k == 'fire' ? 1.5 : .95, sx = x.p[0] + dx * k, sz = x.p[2] + dz * k, y = surf(sx, sz, terrainH(sx, sz) + .3);
  /* local +x (the arm) turned to point back at the spot: qY(a) takes x to (cos a, 0, -sin a) */
  const a = atan2(dz, -dx), c = cos(a), sn = sin(a), loc = (u, v, w) => [sx + c * u + sn * w, y + v, sz - sn * u + c * w];
  return x.lan = {p: [sx, y, sz], q: qY(a), L: loc(.4, 1.36, .03)};
}
/* lights at the tasks: the lanterns, and red flares where the way out is (seen from far off) */
/* red flares burning at x: two on the ground, their light, sparks and smoke (i: which of several, id: of its lights) */
function flareSpot(x, i, d, cam, LC, parts, dt, id) {
  flareSigns(x.p, d, cam, parts, LC, i);
  for (let k = 0; k < 2; k++) {
    const p = add(x.p, [k ? 1.6 : -1.2, .18, k ? .9 : -.6]), f = (.75 + .25 * sin(T0 * 23 + k * 3) * sin(T0 * 7.7 + k)) * 1.1;
    if (!x.dp || d < 260) LC.push({p: add(p, [0, .7, 0]), c: [78 * f, 8.5 * f, 3.6 * f], r: 58, i: id + k});
    parts.push({p, s: .16 + d * .009, t: 0, c: [5 * f, .5 * f, .18 * f, 1]});
    parts.push({p, s: .05 + d * .002, t: 0, c: [14 * f, 4 * f, 2 * f, 1]});
    if (d < 70 && random() < dt * 18) part({p: add(p, [0, .05, 0]), v: [(random() - .5) * .8, 1 + random() * 1.4, (random() - .5) * .8], g: 2.4, life: .5 + random() * .5, s: .01 + random() * .01, t: 2, c: [12, 2.2, .6, 1]});
    if (d < 120 && random() < dt * 3) part({p: add(p, [0, .3, 0]), v: [.15, .8 + random() * .4, .08], life: 3.5, s: .35, gr: .5, t: 3, c: [.06, .012, .01, .28]});
  }
}
function modeLights(cam, LC, parts, dt, props, look) {
  if (G.phase != 'play' || !G.md) return;
  const S = curStage(); taskThings(cam, LC, parts, props); if (!S || !S.T) return;
  if (S.k == 'jobs') { pcLights(S, cam, LC, parts, props, look); return }
  S.T.forEach((x, i) => {
    if (G.md.d[i]) return;
    const d = dist(x.p, cam), id = i * 7 + G.md.st * 13;
    if (x.k == 'reach') return flareSpot(x, i, d, cam, LC, parts, dt, id);
    /* the lantern: its mesh near enough to be seen, its warm light, and a soft glow that carries far through the trees */
    const Ln = lanternAt(x), f = .82 + .18 * sin(T0 * 3.1 + i * 2) * sin(T0 * 11 + i), p = Ln.L;
    if (props && d < 90) { lanternMeshes(); props.push({m: Ln.in ? 'mlanF' : 'mlanS', p: Ln.p, q: Ln.q, ts: 1}) }
    LC.push({p: add(p, [0, .05, 0]), c: [12 * f, 7.5 * f, 3.4 * f], r: 15, i: id});
    const g = smooth(4, 30, d);   // close up the glass itself is the light; the halo is for far away
    parts.push({p, s: .05 + d * .0055, t: 0, c: [2.2 * f * (.25 + .75 * g), 1.3 * f * (.25 + .75 * g), .55 * f * (.25 + .75 * g), 1]});
    /* (over the place, not inside it: the smoke and the beam stand beside a building's door) */
    const sg = taskSg(x);
    taskSigns(sg, dist(sg, cam), cam, parts, LC, i, x.k == 'fire');
    if (g > .05) parts.push({p, s: .03 + d * .0012, t: 0, c: [9 * f * g, 6 * f * g, 3 * f * g, 1]});
  });
}
/* the monster's map: where they are trying to go (its advantage, like the rest of its HUD) */
function modeMap(c, P, H) {
  const S = curStage(); if (!S || !S.T) return;
  S.T.forEach((x, i) => {
    if (G.md.d[i] && x.k != 'call') return;
    let [u, v] = P(x.p); const d = hypot(u, v), lim = H - 16; if (d > lim) { u *= lim / d; v *= lim / d }
    if (x.k == 'reach' || x.k == 'board') { c.strokeStyle = 'rgba(255,70,40,.95)'; c.lineWidth = 3; c.beginPath(); c.arc(u, v, 9, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,70,40,.9)'; c.beginPath(); c.arc(u, v, 3.5, 0, TAU); c.fill() }
    else { c.fillStyle = 'rgba(240,190,90,.9)'; c.strokeStyle = 'rgba(20,14,8,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(u, v - 8); c.lineTo(u + 7, v); c.lineTo(u, v + 8); c.lineTo(u - 7, v); c.closePath(); c.fill(); c.stroke() }
  });
}
/* the clock line on the monster's HUD and in the pause screen */
function modeClock() {
  const id = modeId(), S = curStage();
  if (id == 'roam') return (G.md.sc || 0) + (G.md.sc == 1 ? ' task done' : ' tasks done');
  if (S && (S.k == 'wait' || S.k == 'board') && G.md.wt) return max(0, ceil(G.md.wt - G.t)) + ' s until ' + (S.k == 'board' ? 'the ' + (S.veh || 'truck') + ' leaves' : 'help comes');
  /* Hunt, the monster's own HUD: when it howls next (they will hear where it is) */
  const me = G.me, hn = id == 'hunt' && me && me.mon && G.md.hn && G.md.hn[me.id], hw = hn && hn > G.t ? 'Howl in ' + ceil(hn - G.t) + ' s · ' : '';
  if (G.inf) { const p = pubEndT() ? clk(pubLeft()) + ' left' : ''; return hw + (id == 'classic' ? pubEndT() ? '' : roughTxt(lastLeft(), 'still standing') : pcS() ? pcCount() + (pcAir() ? ' delivered' : ' pieces') : id == 'obj' && G.setup.goals ? goalsDone() + ' of ' + goalsOf() + ' done' : p ? '' : 'No time limit') + (p && id != 'reach' && !(id == 'classic' && pubEndT()) ? ' · ' : '') + p }
  const t = max(0, G.len - G.t), h = floor(t / 3600);
  return hw + (h ? h + ':' + String(floor(t % 3600 / 60)).padStart(2, '0') : floor(t / 60)) + ':' + String(floor(t % 60)).padStart(2, '0') + (hw ? '' : ' until dawn');
}
/* the pause screen's line: the time, who is left, and what has to be done */
function modePause() {
  const id = modeId(), H = hunters(), S = curStage(), alive_ = H.filter(alive).length, out = H.filter(h => h.out).length;
  let t = G.inf ? (id == 'roam' ? 'The open woods. ' + modeClock() + '.' : id == 'classic' && lastN() ? '' : pcS() ? pcCount() + (pcAir() ? ' delivered.' : ' pieces.') : id == 'obj' && G.setup.goals ? goalsDone() + ' of ' + goalsOf() + ' objectives done.' : 'No time limit.') : ceil(max(0, G.len - G.t) / 60) + ' minutes until dawn.';
  t += (t ? ' ' : '') + roughTxt(alive_, 'of ' + H.length + ' people', H.filter(h => alive(h) && (h.out || h.left)).length) + ' ' + (livesOn() ? 'up' : 'alive') + (out ? ', ' + out + ' got out' : '') + '.';
  if (G.me && !G.me.mon && !G.me.out && livesTxt(G.me)) t += ' You: ' + livesTxt(G.me) + '.';
  if (S && S.k != 'jobs' && G.me && !G.me.mon) { /* what is to be done now, all of it: never which way or how far */ const n = S.need > 1 && S.T ? G.md.d.filter(v => v == 1).length : 0; t = (S.say || '') + (n ? ' ' + n + ' of ' + S.need + ' so far.' : '') + ' ' + t }
  return t;
}
/* the results (92-cutscenes): what the night was, in its own words */
const monWon = R => /^(monster|time|lost)$/.test(R.w);
function modeHead(R) {
  const id = R.md && R.md.m; if (!id) return null;
  if (R.md.pc) { const t = pcEnd(R); if (t) return t }
  if (R.w == 'last') return R.P.filter(p => p.ok).length > 1 ? 'Last ones standing' : 'Last one standing';
  if (id == 'hunt' && R.w == 'monster') return (R.M.length > 1 ? 'They' : 'It') + ' hunted them down';
  if (id == 'classic') return R.w == 'lost' ? 'The night had you all' : null;
  return ({esc: 'They got out', time: R.M.length > 1 ? 'The monsters got away' : 'The monster got away', lost: id == 'night' ? 'The night had you all' : 'Nobody got out', people: id == 'hunt' ? 'They hunted ' + (R.M.length > 1 ? 'them all' : 'it') + ' down' : null, dawn: id == 'night' ? 'Morning' : null}[R.w]) || null;
}
function modeLine(R) {
  const id = R.md && R.md.m; if (!id) return null;
  if (R.md.pc) { const t = pcEnd(R, 1); if (t) return t }
  if (R.w == 'last') { const W = R.P.filter(p => p.ok).map(p => cleanName(p.n) || 'Someone'), l = W.pop() || 'Someone'; return (W.length ? W.join(', ') + ' and ' + l : l) + ' outlasted everyone, after ' + clk(R.t) + '.' }
  if (R.w == 'lost' && !R.M.length && R.P.every(p => !p.ok)) return 'Nothing hunted them, and still nobody was left after ' + clk(R.t) + '.';
  if (id == 'classic') return null;
  const o = R.P.filter(p => p.out).length, n = R.P.length, dn = R.P.reduce((a, p) => a + (p.dn || (p.ok ? 0 : 1)), 0);
  if (R.w == 'esc') return (id == 'obj' && R.md.gn > 1 ? (R.md.gn == 2 ? 'Both' : 'All ' + R.md.gn) + ' objectives done. ' : '') + o + ' of ' + n + (o == 1 ? ' made it out in ' : ' made it out in ') + clk(R.t) + '.';
  if (R.w == 'monster' && id == 'obj' && R.md.gn) return R.md.gd + ' of ' + R.md.gn + ' objectives done before ' + (R.M.length > 1 ? 'the monsters' : 'it') + ' got them all.';
  if (R.w == 'monster' && id == 'hunt') return 'Nobody was left to hunt ' + (R.M.length > 1 ? 'them' : 'it') + ' after ' + clk(R.t) + '.';
  if (R.w == 'time') return (R.M.length > 1 ? 'They lived through the night.' : 'It lived through the night.') + (dn ? ' The hunters died ' + dn + (dn == 1 ? ' time.' : ' times.') : '');
  if (R.w == 'lost') return id == 'night' ? 'Everyone who was really there was dead after ' + clk(R.t) + '.' : R.len ? 'Dawn came and nobody had got out.' : 'Time was up and nobody had got out.';
  if (R.w == 'people' && id == 'hunt') return 'It took ' + clk(R.t) + ' and ' + dn + (dn == 1 ? ' death.' : ' deaths.');
  if (R.w == 'dawn' && id == 'night') { const s = R.P.filter(p => p.ok).length; return s + (s == 1 ? ' person' : ' people') + ' lived to see the morning.' }
  return null;
}
/* added to the night's result (40-sim) */
function modeResult(out) {
  const D = G.md || {}; out.md = {m: modeId(), sc: D.sc || 0, st: D.st || 0, len: G.inf ? 0 : G.len, last: G.setup && G.setup.last, gn: G.setup && G.setup.goals ? goalsOf() : 0, gd: goalsDone(), pc: pcS() ? pcAir() ? 2 : 1 : undefined};
  if (G.inf) out.len = 0;
  for (const p of out.P) {
    const h = G.ents.find(x => x.id == p.id); if (!h) continue;
    if (h.out) { p.out = max(1, round(h.out)); p.ok = 1; p.how = ''; p.lf = max(1, round(h.life)) }
    if (out.w == 'last' && comingBack(h)) { p.ok = 1; p.how = ''; p.at = 0; p.lf = 1 }   // (dead for the moment when the time was up)
    const dn = (D.dn && D.dn[h.id] || 0) - (h.dn0 || 0) + ((h.state == 'dead' || h.kst) && livesOn() ? 1 : 0); if (dn > 0) p.dn = dn;
    if (h.lvs && h.lvs.length) p.lvs = livesPack(h.lvs);   // (the ways of the lives before: 92b)
  }
}
/* the host decides whether the night is over (40-sim, after every step); false: the usual rules */
function modeEnd() {
  const id = modeId(), H = hunters(), M = monsters(), dead = M.length && !M.some(alive), bad = M.length ? 'monster' : 'lost' /* a night without a monster is won by none */, live = H.filter(inIt), out = H.filter(h => h.out).length, up = !G.inf && G.t >= G.len || pubUp(), over = pubDone(H);   // (over: the public game, everyone really there is done)
  /* only monsters tonight: nobody to win against. Until the time is up, or they have killed each other */
  if (noHum()) { if (dead && !monReturnOn() || up) endGame('quiet'); return true }
  /* Last man standing: no more than so many are left (55b lastN), and they have won */
  if (id == 'classic') { const n = G.inf && !pubEndT() ? lastN(H) : 0;/* (the public game: the clock ends it, and everybody plays till then) */ if (live.length && !dead && (n && live.length <= n || up && G.inf || over)) { endGame('last'); return true } if (M.length) { if (!pubEndT()) return false; if (dead) endGame('people'); return true/* (everybody dead at once: they come back) */ } if (!live.length) endGame('lost'); else if (up) endGame('dawn'); return true }
  if (id == 'roam') return true;
  if (id == 'night') { if (dead && !monReturnOn()) { endGame('people'); return true } if (!live.length) endGame(bad); else if (up) endGame('dawn'); else if (over) endGame('lost'); return true }
  if (id == 'hunt') { if (dead) endGame('people'); else if (!live.length || over) endGame(bad); else if (up) endGame('time'); return true }
  /* Objectives: won the moment the living have all the pieces, whoever has died on the way (55f) */
  if (pcS()) { if (pcAll()) endGame('set'); else if (dead) endGame('people'); else if (!live.length) endGame(bad); else if (up || over) endGame('lost'); return true }
  /* Escape, and Objectives as they were */
  const P = G.mp, done = P && G.md.st >= P.S.length && P.S.length;
  if (dead) endGame('people');
  else if (!live.length || done && out || over || allDone(H)) endGame(out ? 'esc' : bad);
  else if (up && !heliBusy()/* (whoever hangs on the rope still gets out) */) endGame(out ? 'esc' : 'lost');
  return true;
}

/* ---------- sounds made here (no files): a low bell for a task, a soft knock for news ---------- */
function modeTone(k, v) {
  const P = {stage: [[98, 1], [147, .5], [196, .35], [293, .18]], done: [[131, .8], [196, .45], [262, .25]], find: [[220, .5], [330, .3], [440, .15]], out: [[147, .7], [220, .5], [294, .35], [440, .2]], join: [[392, .5], [523, .32], [784, .12]], leave: [[330, .45], [247, .3], [196, .2]]}[k] || [[196, .5]];
  const news = k == 'join' || k == 'leave', L = news ? 1.1 : 3.2;
  auBell(k, P.map(([f, a], i) => [f * (1 + i * .0035), a, news ? i * .07 : 0, L * (1 - .1 * i)]), news ? .16 : .22);
}

/* ===== The Skinwalker: taking the shape of a person, and back (docs/work/skinwalker.md; owner messages 342 to 345) =====
   What it is stands in 39b-monsters (kind 2). Its button is Change shape. m.form is what it wants to be: 0 itself, 1 a
   person; m.fm how far it has got, 0 to 1; m.dis its size as a person, in the form of a player's look (e.ap). All three go over the network with it.
   As a person it is one for every rule: from the middle of the change on it is moved, sized, heard and hit as people are,
   by the very code that moves people (skinMan is it, seen as one). It strikes as a person does, with bare hands or with
   something it picked up, and runs half as fast as the beast. What only the beast has (its claws, its grab, its leap, its
   roar, its grip on a trunk) is not there.
   Nothing on a hunter's screen tells it from anybody else far off, and nothing lies about it either. */
const SKW = {
  t: 2.5,       // seconds the change takes, each way
  run: 3.9,     // how fast it runs as a person, m/s
  slow: .5,     // and how slowly it goes while it changes, against its walk
  hear: 25,     // how far off the change is heard, metres
  hurt: .28,    // a blow that staggers it this much (m.stagV) throws it out of a person's shape; so do smaller ones that add up to
  pain: 60,     // this much
  stop: .6,     // seconds a blow holds up the change back into itself
  wait: 2,      // seconds after a blow before it can take a person's shape again
  call: 4,      // as a person: seconds from one call of its own (Roar) to the next
  hum: [40, 45], // as a person: seconds from one hum or call to the next, at least and up to so many more
  hit: 1.9,     // how much harder than a person it hits while it looks like one
  toss: 3.2,    // and how fast whoever it throws goes, m/s
  life: 66      // a person this well neither limps nor drags: what every rule for people is told about its health, at least
};
/* the things it picks up as a person: only what one hits with or throws, never a gun */
const SKW_HOLD = new Set(['stick', 'rock', 'bar', 'fork', 'axe', 'knife', 'machete', 'spear', 'bat']);
/* does it stand there as a person: the body it has for walls, water, blows, eyes and ears */
const skinIs = e => !!e && e.mtype === 2 && !!e.mon && (e.fm || 0) >= .5;
/* anything but wholly itself */
const skinHeld = e => isSkin(e) && ((e.fm || 0) > 0 || !!e.form);
const skinBusy = e => isSkin(e) && (e.form ? (e.fm || 0) < 1 : (e.fm || 0) > 0);
/* a creature as its victims meet it: not one that walks about as a person */
const monShown = m => !skinIs(m);
/* where to aim at a monster: y, or the chest of the person it is */
const monMid = (m, y) => skinIs(m) ? 1.2 : y;

/* ---------- the person ----------
   The creature seen as a person: what only people have is kept here (SKW_OWN), everything else is its own (where it is, how it
   stands, what it holds, what its arms are doing), so all that is written for people works on it as it is. */
const SKW_OWN = new Set(['of', 'mon', 'mtype', 'ap', 'rig', 'life', 'maxLife', 'limb', 'wound', 'brk', 'cut', 'belt', 'sleeve', 'pk', 'lt', 'nvg', 'helm', 'amr', 'hat', 'back', 'hip', 'wt', 'fh', 'ob', 'hold',
  'name', 'own', 'ai', 'human', 'dis', 'en', 'tired', 'seat', 'lad', 'offs', 'by', 'vic', 'kst', 'ask', 'brb', 'headless', 'torn', 'killer', 'lastMon', 'cold', 'warm', 'chr', 'brn', 'sore', '_hs', '_hsk', 'fat', 'dz', 'daze',
  'bt', 'rush', 'ank', 'willF', 'tag', 'tagAt', 'tagA', 'nt', 'tm', 'esc', 'sk', 'thr', 'skin', 'jaw', 'carry', 'lie', 'gy', 'go', 'gp', 'gf', 'gtr', 'show', 'man']);
const SKW_BARE = () => ({mon: false, mtype: 0, limb: [1, 1, 1, 1], wound: [0, 0, 0, 0], brk: [0, 0, 0, 0], cut: [0, 0, 0, 0], belt: 0, sleeve: 0, pk: {}, lt: null, nvg: null, helm: null, amr: null, back: null, hip: [], wt: null, fh: null,
  hold: [null, null], name: '', own: null, ai: null, dis: 0, en: 100, tired: false, dz: 0, daze: 0, skin: 0});
/* its looks without the quick legs or the bad footing that may go with them: it moves and hits as anybody does */
const skinPlain = a => ({...a, sp: 2, str: 2, ey: 2, tg: 2, sta: 2, ft: 5});
function skinSelf(e) {
  if (Object.prototype.hasOwnProperty.call(e, 'man')) return e.man;
  const own = SKW_BARE(), base = e.man && e.man.of !== e ? e.man : null; own.of = e; own.rig = base ? base.rig : new Rig(false); if (base) own.hold = base.hold;
  let from = null, plain = null;
  const ap = () => { const a = e.dis || AP0; if (a !== from) { from = a; plain = skinPlain(a) } return plain };
  const p = new Proxy(own, {
    get: (o, k) => k == 'ap' ? ap() : k == 'life' ? max(SKW.life, 100 * clamp(e.life / (e.maxLife || 1))) : SKW_OWN.has(k) ? o[k] : e[k],
    /* hurt as a person can be (a fall, a wall): as much life goes, never the last of it */
    set: (o, k, v, r) => { if (r !== p) Object.defineProperty(r, k, {value: v, writable: true, configurable: true, enumerable: true})/* (something made from it: the rig's own scaled one) */; else if (k == 'life') { const d = max(SKW.life, 100 * clamp(e.life / (e.maxLife || 1))) - v; if (d > 0 && G.host && !NSY.mute) e.life = max(1, e.life - d) } else if (k == 'ap' || k == 'of') 0; else if (SKW_OWN.has(k)) o[k] = v; else e[k] = v; return true },
    has: (o, k) => k in o || k in e, deleteProperty: (o, k) => { if (SKW_OWN.has(k)) delete o[k]; else delete e[k]; return true }
  });
  Object.defineProperty(e, 'man', {value: p, writable: true, configurable: true, enumerable: false}); return p;
}
const skinMan = e => skinIs(e) ? skinSelf(e) : null;
/* whoever it is right now: its person, else itself */
const skinNow = e => skinIs(e) ? skinSelf(e) : e;
/* run f with everybody in the night as the body they have */
function skinSeen(f) { const L = G.ents; if (!L.some(skinIs)) return f(); G.ents = L.map(skinNow); try { return f() } finally { G.ents = L } }
/* every page, every frame: the person's bones are posed from the start of the change on, so they stand properly by its middle */
function skinRig(e, dt) {
  if (!isSkin(e) || !((e.fm || 0) > 0)) return; const p = skinSelf(e), R = e.rig; refreshHold(p); p.fat = p.ap.b || 0;
  /* its body keeps a person's bones of its own (11g SkinRig: hum, posed as hu): those are the ones, and what it holds is in their hands */
  if (R && R.hum) { p.rig = R.hum; if (R.hu && R.hu.tool !== p.tool) { R.hu.tool = p.tool; refreshHold(R.hu) } if (!R.hum.w.pel) p.rig.update(p, dt, surf); return }
  p.rig.update(p, dt, surf);
}

/* what it looks like: always the same dead figure without clothes (19wm), so what is kept here only gives it a person's size and
   what every rule for people asks for; an older page, which would dress it, dresses it in the dullest things there are */
const SKIN_AP = {sx: 0, h: 1, b: 0, sk: 6, hair: 0, hc: 0, beard: 0, f: 0, hat: 0, tc: 5, top: 0, c1: 11, pc: 7, bc: 0, ol: 0, oc: 0, sc: 0, sh: 0, gl: 0, sg: 0, fg: 0, hp: 0, pg: 0, bo: 0};
const skinLook = () => cleanAp({...AP0, ...SKIN_AP});

/* ---------- changing ---------- */
/* why it cannot change now, in a word or two; '' when it can, ' ' when there is nothing to say */
function skinNo(m) {
  if (!monSightOn(m)) return 'Not tonight.';
  if (skinBusy(m)) return ' ';
  if (m.state == 'tree') return 'Not up here.';
  if (m.state == 'hold' || m.state == 'kill') return 'Let go first.';
  if (m.state != 'ok') return 'Get up first.';
  if (m.wsw || (m.wd || 0) > .9) return 'Not in water.';
  if (!m.ground || m.charge > 0 || m.jp > 0) return 'Not in the air.';
  if (m.inT || m.und) return 'No room here.';
  if (m.anim || m.roarT > .2 || m.ov || m.act || m.lad) return 'Not now.';
  if (!m.form && m.fcN > G.t) return 'You are hurt.';
  return '';
}
/* what it had begun as the other one is dropped */
function skinClean(m) { m.qAtk = 0; m.charge = 0; m.aq = 0; m.jp = 0; m.act = null; m.use = null; m.ov = null; if (m.state != 'kill' && m.state != 'hold') m.anim = null;/* (what it does with somebody in its hands goes on) */ m.crouch = false; m.prone = false; m.pr0 = false; m.getup = 0 }
function skinTurn(m, to) {
  if (m.tool) dropItem(m, 'tool');
  if (to) { m.dis = skinLook(); const p = skinSelf(m); Object.assign(p, SKW_BARE(), {rig: p.rig}) }
  skinClean(m); m.form = to; emit('snd', {n: 'skturn', p: m.pos, id: m.id, v: 1});
}
/* a blow takes it out of it: a change into a person stops and goes back, one into itself is held up, and a hard one throws it out
   of a person's shape */
function skinHit(m) {
  if (!skinHeld(m)) return; const as = skinIs(m);
  if (as) { m.stum = max(m.stum || 0, .5); m.fl = 1; emit('snd', {n: 'skpain', p: m.pos, id: m.id, v: .8}) }
  if (!alive(m)) { m.form = 0; skinClean(m); return }
  m.fcN = G.t + SKW.wait;
  if (!m.form) { m.fcH = SKW.stop; return }
  if (m.fm < 1 || (m.stagV || 0) >= SKW.hurt || m.pain >= SKW.pain || m.state != 'ok') { if (m.tool) dropItem(m, 'tool'); skinClean(m); m.form = 0; emit('snd', {n: 'skturn', p: m.pos, id: m.id, v: .9}) }
}
{ const f = hurtMon; hurtMon = (m, ...a) => { if (m && m.of) m = m.of; const l = m.life; f(m, ...a); if (isSkin(m) && m.life < l) skinHit(m) } }
{ const f = burnMon; burnMon = (m, k, dt) => { const t = m.brT; f(m, k, dt); if (isSkin(m) && m.brT !== t) skinHit(m) } }   // so does fire
/* how far the change has come: the same on the host and on every page between its words */
const skinStepF = (m, dt) => { const g = m.form ? 1 : 0, f = m.fm = m.fm || 0; if (m.fcH > 0) { m.fcH -= dt; return } if (f != g) m.fm = g > f ? min(g, f + dt / SKW.t) : max(g, f - dt / SKW.t) };
/* the shape's own clock, and its button (host) */
function skinTick(m, I, dt) {
  if (m.skT === G.t) return; m.skT = G.t;   // (once a step: hurt or dead as a person it goes on by the creature's rules, below)
  const can = alive(m) && !monAsleep();
  if (I.q && can && !skinNo(m)) skinTurn(m, m.form ? 0 : 1);
  if (I.roar && can && skinIs(m) && !skinBusy(m)) skinCall(m);
  if (m.form && (!alive(m) || m.state == 'down' || m.state == 'kill')) { m.form = 0; skinClean(m) }
  const was = m.fm || 0; skinStepF(m, dt); if (was < .5 != m.fm < .5) { const a = m.tool; skinClean(m); m.tool = a; if (m.fm >= .5) { m.stag = 0; m.wv = [m.vel[0], m.vel[2]] } }
  m.pow = 0;
  /* now and then, as a person, a hum or a short call that is not quite right (69q): heard only close by */
  if (skinHeld(m) && can) { m.humT = (m.humT ?? 14 + random() * 20) - dt; if (m.humT <= 0) { m.humT = SKW.hum[0] + random() * SKW.hum[1]; if (m.ai && random() < .6 && hunters().every(h => !alive(h) || dist2(h.pos, m.pos) > 10)) skinCall(m); else emit('snd', {n: 'skhum', p: add(m.pos, [0, 1.5, 0]), id: m.id, v: 1}) } }
}
/* it calls out as a person would (its Roar in that shape): "Hello? ... Who?", "Did you hear that?", "Answer me". Which words, and whose voice, goes with the
   sound (v counts for loudness only, s is the number), so everybody hears the same. Now and then it is a woman's voice, whatever the body is */
function skinCall(m) {
  if (G.t - (m.callAt ?? -99) < SKW.call) return; m.callAt = G.t; let i; do i = floor(random() * 6) + (random() < .3 ? 6 : 0); while (i === m.callI); m.callI = i;
  emit('snd', {n: 'skcall', p: [...m.pos], id: m.id, v: 1, s: i});
}
/* what its player (or its head) asks for while it is changing: only to walk and look */
const skinIdle = I => ({...I, run: 0, atk: 0, ah: 0, grab: 0, gh: 0, f: 0, thr: 0, dodge: null, roar: 0, use: 0, jumpHeld: 0, jump: 0, g: 0, q: 0, crouch: 0, stance: 0, h: 0, x: 0, n: 0});
/* and as a person: what a person can ask for, without what needs a light, a friend or a phone */
const skinAsk = I => ({mx: I.mx, mz: I.mz, yaw: I.yaw, pitch: I.pitch, fw: I.fw, sd: I.sd, at: I.at, fp: I.fp, jm: I.jm, run: I.run, atk: I.atk, thr: I.thr, use: I.use, jump: I.jump, g: I.g, canc: I.canc, stance: I.stance ?? (I.crouch ? 1 : 0), h: 0});

/* ---------- its step ---------- */
/* coming out of the person beside a wall, its body is suddenly so wide that the wall pushes it a metre aside: it goes there as it grows,
   never in one frame */
function skinGrow(m, p0, dt) { if (m.form || !((m.fm || 0) > .1)) return; const x = m.pos[0] - p0[0], z = m.pos[2] - p0[2], l = hypot(x, z), c = 4.5 * dt; if (l > c) { m.pos[0] = p0[0] + x * c / l; m.pos[2] = p0[2] + z * c / l } }
{ const f = monsterStep; monsterStep = (m, I, dt) => {
  if (!isSkin(m)) return f(m, I, dt);
  skinTick(m, I, dt); if (!skinHeld(m)) return f(m, {...I, q: 0}, dt);
  m.noLatch = max(m.noLatch || 0, .3); const p0 = [...m.pos]; f(m, skinIdle(I), dt); skinGrow(m, p0, dt);
} }
/* as a person (40-sim simStep, in place of the creature's step) */
function skinStep(m, I, dt) {
  skinTick(m, I, dt); if (!alive(m) || m.state != 'ok') return monsterStep(m, {...I, q: 0}, dt);
  monLeak(m, dt); m.blood = max(0, m.blood - dt * .16); m.slow = max(0, m.slow - dt); m.stag = max(0, m.stag - dt * 3); m.pain = max(0, m.pain - dt * 11); m.roarT = 0; m.jaw = 0; m.eye = damp(m.eye, 0, 6, dt); m.hs = 0; m.usedR = 0;
  if (!monAsleep()) { monRegen(m, dt); monFright(m, dt) } if (!alive(m)) return;
  m.carry = m.tool ? m.tool.k : null; m.carryBig = false;
  const p = skinSelf(m); p.en = max(p.en, 40); p.tired = false; p.own = null;   // (it does not get out of breath: only a blow costs it any)
  hunterStep(p, skinBusy(m) ? skinIdle(I) : skinAsk(I), dt); m.bal = min(m.bal || 0, .3); p.dz = 0;
}
/* its own player's page moves it the same way before the host has said so (72-netsync) */
{ const f = nsMonMove; nsMonMove = (m, I, dt) => {
  if (!skinHeld(m)) return f(m, I, dt);
  if (!skinIs(m)) { m.charge = 0; const p0 = [...m.pos]; f(m, skinIdle(I), dt); return skinGrow(m, p0, dt) }
  if (typeof m.dis != 'number') { const l = m.dis; m.dis = 0; m.skD = l } const l = m.skD; m.dis = l; const p = skinSelf(m); p.dis = m.skd || 0; p.en = 60; p.tired = false;
  nsHunMove(p, skinBusy(m) ? skinIdle(I) : skinAsk(I), dt); m.skd = p.dis } }
{ const f = nsCanPredict; nsCanPredict = e => f(e) && !(skinIs(e) && e.ov) }
/* how fast: a run is SKW.run whoever it looks like, a walk is anybody's; both slower while it changes or is hurt */
function skinMul(e, run) {
  const m = e.of; if (!m) return skinHeld(e) ? SKW.slow : 1; if (skinBusy(m)) return SKW.slow;
  return (run ? SKW.run / heroStatsOf(e).speed.total : 1) * (m.slow > 0 ? .8 : 1) * (1 - .45 * clamp(m.stag));
}
{ const f = wadeMul; wadeMul = (e, run) => f(e, run) * (isSkin(e) || e.of ? skinMul(e, run) : 1) }
/* a person of its kind does not trip over its own feet, freeze, drown or bleed out as one: what a fall would be is a stumble */
{ const f = fall; fall = (e, why) => { if (!e.of) return f(e, why); e.stum = max(e.stum || 0, .8); e.bal = 0 } }
{ const f = killH; killH = (h, how, dir) => { if (!h.of) return f(h, how, dir); if (h.of.form) { h.of.form = 0; skinClean(h.of) } } }
/* what only a creature's body does */
{ const f = monTreeCatch; monTreeCatch = (m, ...a) => skinHeld(m) ? undefined : f(m, ...a) }
{ const f = trample; trample = m => skinHeld(m) ? undefined : f(m) }
{ const f = monBumble; monBumble = (m, dt, run) => f(m, dt, skinHeld(m) ? 0 : run) }
/* shoulder to shoulder it is one of them */
{ const f = bodies; bodies = (e, dt) => skinSeen(() => f(e, dt)) }
/* nobody is frightened of somebody (46d-screams): the scream comes when they know (53f-skin-ai), or see it happen */
{ const f = monFright; monFright = (m, dt) => {
  if (!skinIs(m)) return f(m, dt);
  for (const h of hunters()) if (alive(h) && !h.away && h.scrAt != null && G.t >= h.scrAt) { h.scrAt = null; scream(h, 1) } } }

/* ---------- its hands ---------- */
/* what it can do here as a person: get over a fence, break off a branch, take something to hit with */
function skinInteract(p) {
  if (p.state != 'ok' || p.ov) return null; const R = 2.1; let it = null, bd = 1e9;
  if (jOk(p, 'take')) for (const i of G.items) {
    if (i.fly || i.s || !SKW_HOLD.has(i.k) || abs(i.p[1] - p.pos[1]) > 2.2) continue; const d = dist2(i.p, p.pos); if (d >= R) continue;
    const c = d + .8 * (d < .3 ? 0 : abs(wrapA(atan2(i.p[0] - p.pos[0], i.p[2] - p.pos[2]) - p.look))); if (c < bd) { bd = c; it = i }
  }
  if (it) return {a: 'take', it, t: 0, s: 'Take ' + (NAMES[it.k] || 'it')};
  const lo = jOk(p, 'take') ? looseFor(p, 1.15) : null; if (lo) return {a: 'rock', r: lo, t: 0, s: lo.loose == 3 ? 'Take stick' : 'Take rock'};
  const o = jOk(p, 'over') ? overFor(p, sin(p.look), cos(p.look), .7) : null; return o ? {a: 'over', o, t: 0, s: 'Climb over'} : null;
}
{ const f = interact; interact = e => { const p = e.of ? e : skinMan(e); return p ? skinBusy(p.of) ? null : skinInteract(p) : f(e) } }
{ const f = takeItem; takeItem = (e, it) => {
  if (!e.of) return f(e, it); if (!SKW_HOLD.has(it.k)) return false; if (e.tool) dropItem(e, 'tool');
  G.items = G.items.filter(x => x !== it); G.dirty.set(it.id, null); it.fly = 0; it.lean = 0; it.q = null; it.stuck = 0; delete it.o; delete it.thr; e.tool = it; refreshHold(e); emit('snd', {n: 'pick', p: e.pos, id: e.of.id}); return true;
} }
/* who its blow lands on: only the hunted, as far off as a person reaches */
{ const f = meleePick; meleePick = (e, W) => {
  if (!e.of) return f(e, W); const d0 = dirOf(aimYaw(e)), R = W.r; let b = null, bs = 1e9;
  for (const h of hunters()) {
    if (!alive(h) || h.kst || h.state == 'held' || h.state == 'pinned') continue; const v = sub(h.pos, e.pos), r = hypot(v[0], v[2]); if (r > R * .82 || abs(v[1]) > 1.8) continue;
    const c = r > .3 ? (v[0] * d0[0] + v[2] * d0[2]) / r : 1; if (c < .82) continue; const s = e.at ? (1 - c) * 6 + r * .3 : r; if (s < bs && blowFree(e, h)) { bs = s; b = h }
  }
  return b;
} }
/* the ways it kills as a person, in the words of the results (46c MON_DIE) */
for (const k of ['none', ...SKW_HOLD]) MON_DIE['sk_' + k] = k == 'none' ? 'Beaten to death' : 'Struck down with ' + (k == 'axe' ? 'an ' : 'a ') + NAMES[k];
function skinBlow(p) {
  const m = p.of, t = p.tool, k = t && WPN[t.k] ? t.k : 'none', W = WPN[k], f = dirOf(aimYaw(p)), H = meleePick(p, W); if (!H) return;
  H.fallK = mul(f, 1.6); const ran = hypot(H.vel[0], H.vel[2]) > 2.8 || (H.skB || 0) > G.t;
  emit('snd', {n: EDGED[k] ? 'stab' : 'thud', p: H.pos}); blowTo(H, W.d * SKW.hit, m, 'sk_' + k);
  /* there is more behind it than a person has: who runs, or still reels from the blow before, is thrown a few feet (owner message 426) */
  if (alive(H) && H.state == 'ok' && canStand(H)) { if (ran) { fall(H, 'hit'); H.vel = add(mul(f, SKW.toss), [0, 1.7, 0]); H.ground = false; if (H.state == 'down') H.fallK = add(mul(f, 1.8), [0, .4, 0]) } else { H.vel = add(mul(H.vel, .3), mul(f, 2)); H.stum = max(H.stum || 0, 1.1); H.skB = G.t + 2 } }
  if (alive(H) && BONEBR[k] && random() < .4) breakLimb(H, floor(random() * 4));
}
{ const f = melee; melee = e => e.of ? nsLagged(e.of, () => skinBlow(e)) : f(e) }
/* what it throws is meant for people */
{ const f = launch; launch = e => { f(e); if (e.of) for (const it of G.items) if (it.by == e.of.id && it.thr == 1) it.thr = 2 } }

/* ---------- over the network ----------
   fo what it wants to be, fm how far it has got, dp what it looks like, ac what its hands are busy with (a fence it is
   getting over goes with every body: 88-crossings packCross) */
{ const f = packEnt; packEnt = e => { const o = f(e); if (skinHeld(e)) { Object.assign(o, {fo: e.form ? 1 : 0, fm: round((e.fm || 0) * 50) / 50, dp: e.dis}); if (skinIs(e)) { o.ac = packAct(e) || undefined } } return o } }
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (!isSkin(e)) return;
  const fm = clamp(+o.fm || 0); e.form = o.fo ? 1 : 0; if (o.dp && typeof o.dp == 'object') { const k = JSON.stringify(o.dp); if (k != e.disK) { e.disK = k; e.dis = cleanAp(o.dp) } }
  const q = fm - (e.fm || 0); if (full || abs(q) > .4) e.fm = fm; else if (abs(q) > .05) e.fm = clamp((e.fm || 0) + q * .25);/* (held up by a blow: it comes back to the host's word, it does not jump) */ if (skinIs(e)) { e.act = o.ac || null } else e.act = null } }
/* on every page but the host's, between two words from it */
{ const f = nsFrame; nsFrame = (dt, I) => { f(dt, I); if (!G.host) for (const e of G.ents) if (isSkin(e)) skinStepF(e, dt) } }

/* ===== The Skinwalker: taking the shape of a person, and back (docs/work/skinwalker.md; owner messages 342, 343) =====
   What it is stands in 39b-monsters (kind 2). Its button is Change shape. m.form is what it wants to be: 0 itself, 1 a
   person; m.fm how far it has got, 0 to 1; m.dis what it looks like as a person, an appearance like any player's (e.ap).
   All three go over the network with it (packEnt), so everybody sees the same person.
   While it changes, and for as long as it is not wholly itself again, it cannot strike, grab, leap, climb or roar, and it
   goes at half its speed. From the middle of the change on it has a person's body: as wide, as tall, as heavy in its steps,
   and that is what a blow or a bullet has to meet.
   It is as cold as the woods round it in either shape. Nothing on a hunter's screen gives it away from afar, and nothing
   lies about it either: it has no name tag, no light and nothing in its hands. */
const SKF = {
  t: 1.5,       // seconds the change takes
  back: .7,     // ...and when a blow throws it back
  slow: .5,     // its speed as a person, against its own
  hear: 25,     // how far off the change is heard, metres
  hurt: .28,    // a blow that staggers it this much (m.stagV) throws it back; so do smaller ones that add up to
  pain: 60,     // this much
  wait: 4,      // seconds after such a blow before it can change again
  hop: 4.4,     // a person's jump
  said: 45      // seconds before the same hint is given again
};
/* does it stand there as a person: the body it has for walls, water, shots, eyes and ears */
const skinIs = e => !!e && e.mtype === 2 && !!e.mon && (e.fm || 0) >= .5;
/* anything but itself: what it may do then (skinIn) */
const skinHeld = e => isSkin(e) && ((e.fm || 0) > 0 || !!e.form);
/* a creature as its victims meet it: not one that walks about as a person */
const monShown = m => !skinIs(m);

/* ---------- the person ----------
   Everything that draws or measures a person wants a whole one: this is the creature seen as one (its own place, speed and
   state, read through), with a person's rig and nothing in its hands */
function skinMan(e) {
  if (!skinIs(e)) return null; return skinSelf(e);
}
function skinSelf(e) {
  let p = e.man; if (p) return p;
  const h = mkHunter0({}); p = Object.create(e);
  for (const k in h) if (!['pos', 'vel', 'yaw', 'look', 'pitch', 'ground', 'state', 'st', 'crouch', 'seed'].includes(k)) p[k] = h[k];
  Object.assign(p, {of: e, id: e.id + 5000, own: null, name: '', lt: null, belt: 0, sleeve: 0, ai: null, prone: false, mtype: 0, tag: null});
  Object.defineProperty(p, 'ap', {get: () => e.dis || AP0, configurable: true});
  Object.defineProperty(p, 'life', {get: () => 100 * clamp(e.life / (e.maxLife || 1)), configurable: true});
  Object.defineProperty(p, 'gore', {get: () => e.gore || 0, configurable: true});
  Object.defineProperty(e, 'man', {value: p, writable: true, configurable: true, enumerable: false}); return p;
}
/* whose joints count right now: {rig, ...} */
const skinBody = e => skinMan(e) || e;
/* every page, every frame: its rig is posed from the start of the change on, so it stands properly by the middle of it */
function skinRig(e, dt) { if (!isSkin(e) || !((e.fm || 0) > 0)) return; const p = skinSelf(e); p.fat = p.ap.b || 0; p.rig.update(p, dt, surf) }

/* what it looks like: a hunter dressed for the season, drawn anew each time it changes, and never one of those who are here.
   Its face is bare: whoever comes close enough can see what is wrong with it */
function skinLook() {
  for (let i = 0; i < 20; i++) {
    let a = aiAp(); if (SEA.n == WINTER) a = winterAp(a); a = {...outAp(a), f: 0, bo: 0, hp: 0, gn: undefined}; const k = JSON.stringify(cleanAp(a));
    if (!G.ents.some(h => !h.mon && h.ap && (JSON.stringify(cleanAp(h.ap)) == k || h.ap.top == a.top && h.ap.tc == a.tc && h.ap.hat == a.hat && h.ap.hair == a.hair))) return cleanAp(a);
  }
  return cleanAp(aiAp());
}

/* ---------- changing ---------- */
/* why it cannot change now, in a word or two, or '' */
function skinNo(m) {
  if (!monSightOn()) return 'Not tonight.';
  if (m.fm > 0 && m.fm < 1) return ' ';
  if (m.state == 'tree') return 'Not up here.';
  if (m.state == 'hold' || m.state == 'kill') return 'Let go first.';
  if (m.state != 'ok') return 'Get up first.';
  if (m.wsw || (m.wd || 0) > .9) return 'Not in water.';
  if (!m.ground || m.charge > 0) return 'Not in the air.';
  if (m.anim || m.roarT > .2) return 'Not now.';
  if (!m.form && m.fcN > G.t) return 'Not yet.';
  return '';
}
function skinTurn(m, to) {
  if (to && m.tool) dropItem(m, 'tool');
  if (to) m.dis = skinLook();
  m.form = to; m.fk = 0; m.qAtk = 0; m.charge = 0; emit('snd', {n: 'skturn', p: m.pos, id: m.id, v: 1});
}
/* a blow takes it out of it: a change into a person stops, and one that staggers it as a person throws it back */
function skinHit(m) {
  if (!isSkin(m) || !skinHeld(m)) return;
  if (!alive(m)) { m.form = 0; m.fk = 1; return }
  if (m.form && (m.fm < 1 || (m.stagV || 0) >= SKF.hurt || m.pain >= SKF.pain || m.state != 'ok')) { m.form = 0; m.fk = 1; emit('snd', {n: 'skturn', p: m.pos, id: m.id, v: .8}) }
  if (!m.form) m.fcN = G.t + SKF.wait;
}
{ const f = hurtMon; hurtMon = (m, ...a) => { f(m, ...a); skinHit(m) } }
/* how far the change has come: the same on the host and on every page between its words */
const skinStepF = (m, dt) => { const g = m.form ? 1 : 0, f = m.fm || 0; if (f != g) m.fm = g > f ? min(g, f + dt / SKF.t) : max(g, f - dt / (m.fk || m.state != 'ok' ? SKF.back : SKF.t)) };

/* what its player (or its head) asks for, while it is not itself: walking, looking, a person's jump and stooping */
function skinIn(m, I) {
  if (!skinHeld(m)) return I;
  return {...I, atk: 0, ah: 0, grab: 0, gh: 0, f: 0, thr: 0, dodge: null, roar: 0, use: 0, jumpHeld: 0, jump: 0, g: 0, q: 0, hop: (m.fm || 0) >= 1 && (I.jump || I.jumpHeld) && !(m.hopN > (NSY.ct || G.t)) ? 1 : 0};
}
function skinHop(m, I, now) { if (I.hop && m.ground && !m.wsw && m.state == 'ok') { m.hopN = now + .55; m.vel = [m.vel[0], SKF.hop, m.vel[2]]; m.ground = false; return true } return false }
{ const f = monsterStep; monsterStep = (m, I, dt) => {
  if (!isSkin(m)) return f(m, I, dt);
  if (I.q && alive(m) && !monAsleep() && !skinNo(m)) skinTurn(m, m.form ? 0 : 1);
  if (!alive(m) || m.state == 'down') { if (m.form) { m.form = 0; m.fk = 1 } }
  const was = m.fm || 0; skinStepF(m, dt); if (was < 1 && m.fm >= 1) m.look0 = G.t; if (was > 0 && !(m.fm > 0)) m.fk = 0;
  if (!skinHeld(m)) { m.pow = 0; return f(m, {...I, q: 0}, dt) }
  m.pow = 0; m.qAtk = 0; m.charge = 0; m.noLatch = max(m.noLatch || 0, .3); const J = skinIn(m, I);
  if (J.hop && !(m.hopN > G.t) && skinHop(m, J, G.t)) emit('snd', {n: 'jump', p: m.pos, id: m.id});
  f(m, J, dt);
} }
/* its own player's page moves it the same way before the host has said so (72-netsync) */
{ const f = nsMonMove; nsMonMove = (m, I, dt) => {
  if (!isSkin(m) || !skinHeld(m)) return f(m, I, dt);
  const J = skinIn(m, I); m.charge = 0; if (J.hop) skinHop(m, J, NSY.ct); f(m, J, dt) } }
const skinSlow = e => isSkin(e) && skinHeld(e) ? SKF.slow : 1;
{ const f = wadeMul; wadeMul = (e, run) => f(e, run) * skinSlow(e) }
/* what only a creature's body does: nothing of it with a person's */
{ const f = monTreeCatch; monTreeCatch = (m, ...a) => skinHeld(m) ? undefined : f(m, ...a) }
{ const f = monWallBody; monWallBody = m => skinIs(m) ? undefined : f(m) }
{ const f = trample; trample = m => skinIs(m) ? undefined : f(m) }
{ const f = monBumble; monBumble = (m, dt, run) => f(m, dt, skinIs(m) ? 0 : run) }
/* a person's steps, from a person's feet */
{ const f = footsteps; footsteps = (e, dt) => {
  if (!skinIs(e)) return f(e, dt); const R = skinSelf(e).rig, a = floor(R.ph * 2); if (!R.P.mv || a == e.fa) return; e.fa = a; if (!e.ground) return;
  const v = hypot(e.vel[0], e.vel[2]); emit('snd', {n: 'step', p: e.pos, v: e.crouch ? .16 : v > 3 ? 1 : .5, s: SEA.n ? winStep(e) : e.kind, id: e.id}) } }
/* nobody is frightened of somebody (46d-screams): the scream comes when they know (53f-skin-ai), or see it happen */
{ const f = monFright; monFright = (m, dt) => {
  if (!skinIs(m)) return f(m, dt);
  for (const h of hunters()) if (alive(h) && !h.away && h.scrAt != null && G.t >= h.scrAt) { h.scrAt = null; scream(h, 1) } } }

/* ---------- over the network ---------- */
{ const f = packEnt; packEnt = e => { const o = f(e); if (isSkin(e) && (e.form || e.fm > 0)) Object.assign(o, {fo: e.form ? 1 : 0, fm: round((e.fm || 0) * 20) / 20, fk: e.fk ? 1 : o.fk, da: e.dis}); return o } }
{ const f = unpack; unpack = (o, full) => { f(o, full); const e = G.ents.find(x => x.id == o.i); if (!isSkin(e)) return;
  const fm = +o.fm || 0; e.form = o.fo ? 1 : 0; if (o.da && JSON.stringify(o.da) != e.disK) { e.disK = JSON.stringify(o.da); e.dis = cleanAp(o.da) } e.fmN = fm; if (full || !e.form && !fm || abs((e.fm || 0) - fm) > .25) e.fm = fm } }
/* on every page but the host's, between two words from it */
{ const f = nsFrame; nsFrame = (dt, I) => { f(dt, I); for (const e of G.ents) if (isSkin(e)) skinStepF(e, dt) } }

/* ---------- for whoever plays it ---------- */
const SKIN_TRY = ['atk', 'f', 'thr', 'roar', 'dodge'];
/* called with every reading of its controls (85 logic) */
function skinTell(me, I) {
  if (!isSkin(me) || !I) return; const T = me.skT || (me.skT = {});
  const tell = (k, t, s = SKF.said) => { if (!(T[k] > T0)) { T[k] = T0 + s; say(t, 3) } };
  if (I.q && alive(me)) { const w = monAsleep() ? '' : skinNo(me); if (w.trim()) say(w, 1.6); else if (!w && !me.form) tell('c', 'The change can be heard.') }
  else if (skinHeld(me) && SKIN_TRY.some(k => I[k])) tell('a', 'Change back first.', 3);
  const p = (me.fm || 0) >= 1; if (p && !T.p0) tell('p', 'From afar you look like a person.'); T.p0 = p;
}

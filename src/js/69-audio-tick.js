/* ===== Sound events and the per-frame audio update =====
   sfx(name, pos, vol, opts) is what the game calls (85-fx turns the sim's 'snd' events into it; menus call it directly).
   audioTick(dt, state) runs once a frame from 85-fx: listener, rooms, what is in the way, the night, your body, music. */

/* name: [bank, volume, distance at full volume (m), rolloff]. How far each noise of the game carries: part of its balance */
const SND = {
  icec: ['icec', .7, 5, 1.15], creakb: ['creakb', .5, 2.6, 1.2], groanw: ['groanw', 1.1, 5, 1.1],
  crackb: ['crackb', 1.1, 5, 1.1], spfall: ['spfall', 2, 9, 1], hoof: ['hoof', .30, 4, 1.15], deerhurt: ['deerhurt', .7, 8, 1], deerfall: ['deerfall', .8, 4, 1.15],
  blow: ['blow', .55, 9, 1], burstb: ['burstb', .95, 8, 1], caw: ['caw', .5, 22, .85], frog: ['frog', .16, 6, 1.05],
  frogb: ['frogb', .24, 8, 1], plop: ['plop', .34, 5, 1.1], coyote: ['coyote', .34, 60, .7],
  song: ['song', .10, 14, .9], chitter: ['chitter', .4, 6, 1.1], thunder: ['thunder', 2.6, 70, .55],
  drip: ['drip', .3, 2.5, 1.3], step: ['step_leaves', .5, 2, 1.25], mstep: ['mstep_r', 1, 3.2, 1.15],
  land: ['land', 1.5, 5, 1.1], latch: ['latch', 1.1, 5, 1.1], leap: ['leap', .9, 4, 1.1],
  whoosh: ['whoosh', .4, 2.4, 1.3], mswing: ['lunge', 1.2, 5, 1.1], growl: ['growl', 1.5, 7, 1],
  roar: ['roar', 2.4, 16, .95], sense: ['sniff', .8, 5, 1.15], mdown: ['mhurt', 1.8, 10, 1],
  scream: ['scream', 1.5, 10, 1], shout: ['shout', .85, 6, 1.1], hurt: ['hurt', .95, 6, 1.1],
  gasp: ['gasp', .5, 4, 1.2], limp: ['br_out_c', .7, 3, 1.2], pant: ['pant', .42, 3, 1.3], sob: ['sob', .55, 5, 1.15], grunt: ['grunt', .55, 4, 1.2],
  rip: ['rip', 1.3, 5, 1.1], tear: ['rip', 1.5, 5, 1.1], crunch: ['crunch', 1.4, 5, 1.1], stab: ['stab', 1, 4, 1.15],
  thud: ['thud', .7, 4, 1.15], knock: ['knock', .9, 7, 1], clang: ['clang', .7, 5, 1.1], dome: ['domeh', .8, 7, 1], snap: ['snap', 1, 8, 1],
  creak: ['creak', .45, 3, 1.2], pick: ['pick', .35, 2, 1.4], cloth: ['cloth', .35, 2, 1.4],
  click: ['click', .35, 2, 1.4], load: ['click', .28, 1.8, 1.55], hiss: ['snuff', .6, 3, 1.05],
  ignite: ['ignite', .7, 3, 1.2], snuff: ['snuff', .5, 3, 1.2], fall: ['fall', .9, 4, 1.15],
  jump: ['cloth', .3, 2, 1.4], shot: ['shot_rev', 2.6, 18, .85], mimic: ['mimic', .85, 9, 1],
  owl: ['owl', .34, 22, .8], twig: ['snap', .5, 10, 1], cricket: ['cricket', .05, 9, .9], fox: ['fox', .5, 30, .8],
  treecreak: ['treecreak', .55, 12, .95], branchfall: ['branchfall', .7, 14, .95],
  mbreath: ['mbreath', .75, 4.5, 1.25], clicks: ['clicks', .85, 7, 1.05], sniff: ['sniff', .8, 5, 1.15],
  bump: ['thud', .35, 2.5, 1.3], rustle: ['swish', .7, 2.5, 1.3],
  yes: ['mhm', .5, 3.5, 1.25], no: ['uhuh', .52, 3.5, 1.25], talk: ['murm', .48, 3.5, 1.25], shiv: ['shiv', .6, 3.6, 1.3],
  paper: ['paper', .32, 1.6, 1.4], papflap: ['papflap', .30, 1.5, 1.45], gogdn: ['gogdn', .4, 2.2, 1], gogup: ['gogup', .4, 2.2, 1], snslump: ['snslump', .42, 5, 1.1],
  fthump: ['fthump', 1.7, 26, 1], fhiss: ['fhiss', .85, 16, 1], fpop: ['fpop', 1.1, 60, .7], fburn: ['fburn', .55, 3.2, 1.25],
  mg: ['mg', 1.75, 20, .82], mgend: ['mgend', .95, 20, .8], mgspin: ['mgspin', .42, 7, 1.1], mgslow: ['mgslow', .36, 7, 1.1],
  thundc: ['thundc', 2.8, 90, .5], bird: ['bird', .16, 6, .8],
  gust: ['gust', .5, 14, .8], sting: ['sting', .5, 1, 1], sting_big: ['sting_big', .55, 1, 1], wph: ['wph', .13, 1, 1],
};
/* the rest about them. bus: whose volume slider; pri: 0..5, who gives way when there are too many; h: height of the source
   above the position (1.2 unless given); send: how much goes to the echo of the place; duck: how far the night draws back
   for it; echo: it comes back off cliffs; vo: a person's voice (_m or _f by their body) */
const AU_SX = {
  scream: { vo: 1, pri: 4, duck: .25, send: .6, echo: 1 }, shout: { vo: 1, pri: 3, send: .5 }, hurt: { vo: 1, pri: 3 }, gasp: { vo: 1 }, limp: { vo: 1, pri: 3 }, pant: { vo: 1, pri: 1 }, sob: { vo: 1 }, grunt: { vo: 1 }, yes: { vo: 1 }, no: { vo: 1 }, talk: { vo: 1 },
  growl: { bus: 'voice', pri: 4, h: 2.6, duck: .1, send: .5 }, roar: { bus: 'voice', pri: 5, h: 2.6, duck: .4, dh: 1.6, send: .7, echo: 1 },
  mswing: { bus: 'voice', pri: 3 }, sense: { bus: 'voice' }, sniff: { bus: 'voice' }, mdown: { bus: 'voice', pri: 4, duck: .2, send: .6, echo: 1 },
  mbreath: { bus: 'voice', h: 2.6 }, clicks: { bus: 'voice' }, mimic: { bus: 'voice', pri: 3, send: .5 },
  dome: { pri: 2, h: 0, send: .8 }, land: { pri: 3, h: 0, send: .4 }, latch: { pri: 3 }, rip: { pri: 3 }, tear: { pri: 3 }, crunch: { pri: 3 }, stab: { pri: 3 }, snap: { pri: 3, send: .5 }, fall: { pri: 3, h: .3 },
  spfall: { pri: 4, send: .6, h: 0 }, crackb: { pri: 3 }, groanw: { pri: 3 }, icec: { h: 0 }, hoof: { h: 0, pri: 1 }, whoosh: { pri: 1 }, creak: { pri: 1 }, pick: { pri: 1 }, cloth: { pri: 1 }, bump: { pri: 1 }, rustle: { pri: 1, h: .6 }, jump: { pri: 1 },
  owl: { bus: 'amb', pri: 1, send: .6 }, coyote: { bus: 'amb', pri: 1, send: .8 }, fox: { bus: 'amb', pri: 1, send: .7 }, song: { bus: 'amb', pri: 1 }, caw: { bus: 'amb', pri: 1, send: .5 },
  frog: { bus: 'amb', pri: 1, h: 0 }, frogb: { bus: 'amb', pri: 1, h: 0 }, twig: { bus: 'amb', pri: 1, send: .5, h: .1 }, cricket: { bus: 'amb', pri: 0, h: .1 }, drip: { bus: 'amb', pri: 0, h: .1 },
  thunder: { bus: 'amb', pri: 4, send: 0 }, thundc: { bus: 'amb', pri: 4, send: 0 }, bird: { bus: 'amb', pri: 1 },
  mg: { pri: 4, raw: 1, send: .3, dh: .5, duck: .3 }, mgend: { pri: 3, send: .5 }, fthump: { pri: 4, send: .5, duck: .15 }, fpop: { pri: 3, send: .5 }, fhiss: { pri: 2 }, paper: { pri: 1 }, papflap: { pri: 0 }, gogdn: { pri: 3 }, gogup: { pri: 3 }, snslump: { h: .2 }, shiv: { pri: 1 },
  treecreak: { bus: 'amb', pri: 1 }, branchfall: { bus: 'amb', pri: 1 }, gust: { bus: 'amb', pri: 0, h: 0, send: .1 },
  /* (k: the music is turned down by default, a fright is not) */
  sting: { bus: 'music', pri: 5, send: 0, k: 1.6 }, sting_big: { bus: 'music', pri: 5, send: 0, k: 1.6 }, wph: { bus: 'music', pri: 1, send: .3, rate: [.7, .5] },
};
/* how loud each surface is underfoot, relative to the others */
const AU_STEPV = { leaves: 1, needles: .85, dirt: .9, gravel: 1, grass: .8, mud: .9, splash: .5, wade: .25, wood: 1, plank: 1, rock: .85, metal: .9, snow: 1, ice: .9 };
/* running (or being rendered offline by the tests) */
const auLive = () => AU.ctx && (AU.ctx.state == 'running' || AU.offline);
const auEnt = id => id == null ? null : G.ents.find(e => e.id === id);

/* how loud something is for the one who plays: sharp ears bring it closer (88-hear-cue), rain and wind drown what is far, a
   calm carries it; the AI hears by the same weather (31b wxEar). Returns [level, distance as it seems] */
function auHeard(n, p, mine) {
  if (mine || !p) return [mine ? 1 + .7 * wxAt().calm : 1, 0];
  const er = earFor(n), d = dist(p, AU.ear || p) / er;
  return [(er == 1 ? 1 : er * sqrt(er)) * (n == 'thunder' ? 1 : lerp(1, wxEar(p), smooth(1.5, 16, d))), d];
}
/* small things a hand does share a few names in the game ('click', 'cloth', 'pick', 'load'): what is really being handled is
   seen here, by who stands there and what they are at. The place, the loudness and what the AI hears stay the event's own */
const AU_HAND = new Set(['click', 'cloth', 'pick', 'load', 'twig', 'thud', 'clang']);
function auHand(n, p, o) {
  if (!AU_HAND.has(n)) return null;
  if (!p) return n == 'click' || n == 'load' ? 'tap' : null;            // a button on the screen
  let e = auEnt(o.id); if (!e) { let bd = 2.2; for (const q of G.ents) { if (q.mon || !alive(q)) continue; const d = dist(q.pos, p); if (d < bd) { bd = d; e = q } } }
  if (!e || e.mon) return null; const u = e.use && e.use.k, t = e.tool && e.tool.k, gun = k => LONGG[k] || k == 'revolver' || k == 'lmg' || k == 'flaregun';
  if (n == 'load') return 'shellin';
  if (u == 'setup' && (n == 'click' || n == 'cloth')) return n == 'click' ? 'leg' : 'foil';
  if (u == 'mkfire') return n == 'click' ? 'flint' : null;
  if (n == 'click') return gun(t) && !(e.lt && e.lt.k == 'flash') ? 'dry' : null;
  if (n == 'pick') return gun(t) ? 'pickg' : null;                      // the weight of a gun in the hand
  return null;
}
function sfx(n, p, v = 1, o = {}) {
  if (!auLive() || !AU.bus || !(v > 0)) return null;
  const D = SND[n]; if (!D) return null;
  const mine = !!o.mine;
  if (n == 'pant' && mine) return null;            /* your own breathing is paced by 67-audio-body */
  const [k, d] = auHeard(n, p, mine); if (d > (n == 'step' ? 55 : n == 'mstep' ? 90 : 260)) return null;
  if (n == 'step') return auStep(D, p, v * k, v, d, o);
  if (n == 'mstep') return auMStep(D, p, v * k, v, d, o);
  if (n == 'shot') return auShot(D, p, v * k, d, o);
  const X = AU_SX[n] || {}; let vol = D[1] * v * k * (X.k || 1), bank = auHand(n, p, o), rate = X.rate ? X.rate[0] + random() * X.rate[1] : .94 + random() * .12, who;
  if (bank == 'tap') vol *= .8; if (!bank || !auHas(bank)) bank = D[0];
  /* it calls with the voice of someone it has killed */
  if (n == 'mimic' && AU.rec.mimic_m) bank += '_' + auSex(auEnt(o.id) || { id: o.id });
  /* (somebody who comes up for air: the event says only where, 38c) */
  if (X.vo && o.id == null && p) { let bd = 2.5; for (const e of G.ents) { if (e.mon) continue; const q = dist2(e.pos, p); if (q < bd) { bd = q; o = { ...o, id: e.id } } } }
  if (X.vo) { who = o.id || 0; bank += '_' + auSex(auEnt(o.id) || { id: who }); rate = .93 + ((who * 37) % 11) * .0135 + random() * .025 }
  /* one owl lives in a wood: a tawny one or a horned one, all night */
  else if (n == 'owl') who = (WIL.seed || 0) & 1;
  else if (n == 'snap' && v >= 1) bank = 'snap_big';
  else if (n == 'stab' || n == 'thud') bank = auWeapon(p) || bank;
  const h = X.h ?? 1.2, pos = p && !mine ? [p[0], p[1] + h, p[2]] : null;
  /* whose throat it is (an event that does not say: the creature right there) */
  const own = X.vo ? auEnt(o.id) : X.bus == 'voice' && p ? n != 'mimic' && auEnt(o.id) || G.ents.find(e => e.mon && dist2(e.pos, p) < 5) : null;
  if (own && !auThroat(n, own.id)) return null;
  const s = auPlay(auPick(bank, who), { bus: o.k || X.bus || (X.vo ? 'voice' : 'sfx'), pos, vol, rate, ref: D[2], roll: D[3], send: X.send ?? .35, pri: X.pri ?? 2, raw: X.raw });
  if (s && own) { s.rank = AU_RANK[n] ?? 4; AU.thr.set(own.id, s); if (pos) auFollow(s, own, h) }
  if (s && X.duck) auPush(X.duck * min(1, D[2] * 2.5 / max(D[2], d)), X.dh || .8);
  if (s && X.echo && pos) auEchoes(bank, pos, vol, { bus: 'voice', ref: D[2], rate, who });
  return s;
}
/* one throat each. Rank: breathing 0, a grunt or a gasp 1, a cry or a call 2, a scream 3. What matters more cuts off what
   is going on; breath waits for silence, so ten 'pant' events are one person panting, not five. The creature's roars and
   growls never cut each other off (they tell where it is); only its breath and its sniffing wait. True: say it */
const AU_RANK = { pant: 0, sob: 0, shiv: 0, mbreath: 0, sniff: 1, sense: 1, clicks: 1, grunt: 1, gasp: 1, yes: 1, no: 1, talk: 1, hurt: 2, shout: 2, scream: 3 };
function auThroat(n, id) {
  const T = AU.thr.get(id), now = AU.ctx.currentTime, k = AU_RANK[n] ?? 4; if (!auTalks(id, .25)) return true;
  if (k == 0 || k == 1 && T.rank > 1) return false;
  if (k == 4) return true;
  if (k > T.rank || now - T.t0 > (k == T.rank ? .35 : .9)) { auStop(T, .09); return true }
  return false;
}
/* still making a sound for more than s seconds */
const auTalks = (id, s = .1) => { const T = AU.thr.get(id); return !!T && !T.dying && T.end - AU.ctx.currentTime > s };
/* what hit somebody: the weapon of the nearest person in the middle of a swing decides the sound (nobody swings: a fall, something thrown) */
function auWeapon(p) {
  if (!p) return null; let b = null, bd = 4.5;
  for (const e of G.ents) { if (e.mon || !e.tool || !(e.anim && e.anim.n == 'stab')) continue; const d = dist2(e.pos, p); if (d < bd) { bd = d; b = e.tool.k } }
  return b == 'axe' ? 'chop' : b == 'bar' || b == 'stick' || b == 'bat' ? 'club' : b == 'rock' ? 'rock_hit' : null;
}
/* a footstep: what it lands on, how fast; clothes move with it. v: how loud in all, v0: how hard they step */
const auHas = n => { const a = AU.rec[n] || AU.b[n]; return !!(a && a.length) };
function auStep(D, p, v, v0, d, o) {
  let s = auSurface(p, o.s); if (!auHas('step_' + s)) s = 'needles'; const mine = !!o.mine, crouch = v0 < .3, run = v0 > .75;
  const vol = D[1] * v * (crouch ? 1.8 : 1) * (AU_STEPV[s] || 1) * (mine ? .38 : 1), rate = (crouch ? .93 : 1) * (.93 + .14 * random()), pos = mine || !p ? null : [p[0], p[1] + .05, p[2]];
  const O = { pos, vol, rate, ref: D[2], roll: D[3], send: mine ? .1 : .3, pri: mine ? 3 : 1, lp: crouch ? 3600 : 0 }, r = auPlay(auPick('step_' + s), O);
  if (d < 14 && !crouch) {
    if (run && !/splash|wade|plank|metal/.test(s)) auPlay(auPick('scuff'), { ...O, vol: vol * .22, delay: .06 + .03 * random(), send: 0, pri: 0 });
    if (run || random() < .25) auPlay(auPick('swish'), { ...O, pos: pos && add(pos, [0, .9, 0]), vol: vol * (run ? .2 : .1), send: 0, pri: 0 });
  }
  return r;
}
/* the creature's foot: a thud you feel, and whatever it lands in. Creeping it is as quiet as it always was */
function auMStep(D, p, v, v0, d, o) {
  const mine = !!o.mine, run = v0 > .4, pos = mine || !p ? null : [p[0], p[1] + .05, p[2]], s = auSurface(p, o.s), vol = D[1] * v * (mine ? .42 : 1);
  const O = { pos, vol, rate: .93 + .14 * random(), ref: D[2], roll: D[3], send: .35, pri: 3 }, r = auPlay(auPick(run ? 'mstep_r' : 'mstep_w'), O);
  if (/splash|plank|wood|gravel|snow|ice/.test(s)) auPlay(auPick('step_' + s), { ...O, vol: vol * (s == 'snow' ? run ? .5 : 1.6 : .5), rate: .62 + .1 * random(), pri: 2 });
  return r;
}
/* a gunshot: the crack where you are, the forest answering, the cliffs and the chasm answering late */
function auShot(D, p, v, d, o) {
  /* (close by it is pressed against the ceiling, as loud as it can be without breaking) */
  const mine = !!o.mine, far = d > 140, vol = D[1] * v * (1 + .35 * smooth(40, 4, d)), pos = mine || !p ? null : [p[0], p[1] + 1.2, p[2]];
  const s = auPlay(auPick(far ? 'shot_far' : o.sg ? 'shot_sg' : 'shot_rev'), { pos, vol, ref: D[2], roll: D[3], send: .6, pri: 5, raw: 1, rate: (o.rf ? .80 : .96) + .08 * random() });
  if (!s) return null;
  if (o.rf) auPlay(auPick('shot_far'), { pos, vol: vol * .8, ref: D[2] * 1.6, roll: D[3] * .8, send: .8, pri: 4, raw: 1, rate: 1.12 + .06 * random() });   // (a sharper crack on top, and it carries further)
  auPush(.6 * min(1, 60 / max(20, d)), 1.4); auEchoes('shot_far', p, vol * .6, { ref: D[2] });
  if (d < 5 && G.me && !G.me.mon) AUB.ring = min(1, AUB.ring + (o.sg ? .3 : .2));
  return s;
}

/* ---- per frame ---- */
let auOccI = 0;
function auOccTick(n) {
  /* re-check what is in the way for sounds that last: a few rays a frame, round robin */
  const L_ = AU.vs.filter(v => v.pn && !v.dying && (v.o.loop || v.end - AU.ctx.currentTime > .6));
  for (let k = 0; k < min(n, L_.length); k++) {
    const v = L_[auOccI++ % L_.length], oc = auOcc(AU.ear, v.pos);
    v.occ = damp(v.occ, oc.g, 3, .3); v.olp = oc.lp; auRefresh(v, .15);
  }
}
function auListener(ear, fwd) {
  const l = AU.ctx.listener, t = AU.ctx.currentTime;
  let r = cross(fwd, [0, 1, 0]); r = len(r) < .01 ? [1, 0, 0] : norm(r); const up = cross(r, fwd);
  if (l.positionX) {
    const S3 = (a, v) => a.setTargetAtTime(v, t, .012);
    S3(l.positionX, ear[0]); S3(l.positionY, ear[1]); S3(l.positionZ, ear[2]);
    S3(l.forwardX, fwd[0]); S3(l.forwardY, fwd[1]); S3(l.forwardZ, fwd[2]); S3(l.upX, up[0]); S3(l.upY, up[1]); S3(l.upZ, up[2]);
  } else { l.setPosition(ear[0], ear[1], ear[2]); l.setOrientation(fwd[0], fwd[1], fwd[2], up[0], up[1], up[2]) }
}
/* S_: ear (listener position), fwd (camera forward), time, torch, dread, live, mons (live creatures in play, or null) */
function audioTick(dt, S_) {
  if (!auLive() || !AU.bus) return;
  dt = min(dt, .1); AU.tick++;
  const cfg = auCfg(), ear = S_.ear, fwd = norm(S_.fwd || [0, 0, 1]); AU.rayLeft = cfg.rays * 2; AU.ear = [...ear];
  auListener(ear, fwd);
  AU.probeT = (AU.probeT || 0) - dt; if (AU.probeT <= 0) { AU.probeT = .25; auProbe(ear) }
  auRooms(AUE.w, dt); auEcho(dt, ear, fwd); auOccTick(cfg.rays);
  /* the menus are silent, and so are the lobby and the wait between two games: what still sounds dies away (auEmitEnd) */
  if (G.phase == 'menu' && !S_.live) { if (!AU.hushed) { AU.hushed = 1; AUA.tt = undefined; AUM.st = -1e9; for (const v of [...AU.vs]) if (!v.o.loop && (v.o.bus == 'music' || v.o.bus == 'amb')) auStop(v, .9) } }
  else { AU.hushed = 0; auAmbience(dt, ear, S_.mons, S_); auMusic(dt, ear, fwd, S_) }
  auBody(dt, G.me, S_.dread, S.fp); auMonsterSelf(dt, G.me);
  if (S_.live) auCreature(dt, ear, S_.mons);
  fenced('helicopter sound', heliSound, dt, ear);   // 63d
  auEmitEnd(); auMovers(dt); auFollows(dt); if (AU.tick % 64 == 0) { auSweep(); auRecMon() }
}

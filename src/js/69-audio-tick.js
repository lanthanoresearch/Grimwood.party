/* ===== Sound events and the per-frame audio update =====
   sfx(name, pos, vol, opts) is what the game calls (85-fx turns sim 'snd' events into it; menus call it directly).
   audioTick(dt, state) runs once a frame from 85-fx: listener, rooms, occlusion, the night, your body, music. */

/* name -> b: bank, v: volume, ref: distance at full volume (m), bus, pri (0..5, for voice stealing), h: height of the
   mouth/source above the position, send: reverb, duck: how much it pushes the night and music down,
   echo: bank for discrete echoes off cliffs, max: farthest it can be heard (m), vo: a person's voice (_m/_f bank) */
const AU_SND = {
  scream: { b: 'scream', vo: 1, v: 1.5, ref: 10, bus: 'voice', pri: 4, duck: .3, send: .7, echo: 'scream', max: 900 },
  shout: { b: 'shout', vo: 1, v: .85, ref: 6, bus: 'voice', pri: 3, send: .55 },
  hurt: { b: 'hurt', vo: 1, v: .95, ref: 6, bus: 'voice', pri: 3 },
  gasp: { b: 'gasp', vo: 1, v: .5, ref: 4, bus: 'voice', pri: 2 },
  pant: { b: 'pant', vo: 1, v: .42, ref: 3, bus: 'voice', pri: 1 },
  sob: { b: 'sob', vo: 1, v: .55, ref: 5, bus: 'voice', pri: 2 },
  grunt: { b: 'grunt', vo: 1, v: .55, ref: 4, bus: 'voice', pri: 2 },
  growl: { b: 'growl', v: 1.5, ref: 7, bus: 'voice', pri: 4, h: 2.4, duck: .12, send: .7, max: 700 },
  roar: { b: 'roar', v: 2.4, ref: 16, bus: 'voice', pri: 5, h: 2.4, duck: .45, dh: 1.6, send: .8, echo: 'roar', max: 3000 },
  howl: { b: 'howl', v: 2.2, ref: 30, bus: 'voice', pri: 4, h: 2.4, duck: .15, dh: 2, send: .9, echo: 'howl', max: 4000 },
  snarl: { b: 'snarl', v: 1.3, ref: 4, bus: 'voice', pri: 4, h: 2.2, duck: .2, send: .5 },
  mswing: { b: 'lunge', v: 1.2, ref: 5, bus: 'voice', pri: 3, h: 2 },
  sense: { b: 'sniff', v: .8, ref: 5, bus: 'voice', h: 2.2 },
  sniff: { b: 'sniff', v: .8, ref: 5, bus: 'voice', h: 0 },
  mdown: { b: 'mhurt', v: 1.8, ref: 10, bus: 'voice', pri: 4, h: 1.8, duck: .2, echo: 'mhurt', send: .7, max: 1500 },
  mbreath: { b: 'mbreath', v: .75, ref: 4.5, bus: 'voice', pri: 2, h: 0, send: .4 },
  clicks: { b: 'clicks', v: .85, ref: 7, bus: 'voice', pri: 2, h: 0 },
  mimic: { b: 'mimic', v: .85, ref: 9, bus: 'voice', pri: 3, send: .6, h: 2.2 },
  land: { b: 'land', v: 1.5, ref: 5, pri: 3, h: 0, send: .5 },
  latch: { b: 'latch', v: 1.1, ref: 5, pri: 3 },
  leap: { b: 'leap', v: .9, ref: 4, pri: 2, h: .5 },
  whoosh: { b: 'whoosh', v: .4, ref: 2.4, pri: 1 },
  rip: { b: 'rip', v: 1.3, ref: 5, pri: 3 }, tear: { b: 'rip', v: 1.5, ref: 5, pri: 3 },
  crunch: { b: 'crunch', v: 1.4, ref: 5, pri: 3 },
  stab: { b: 'stab', v: 1, ref: 4, pri: 3 }, thud: { b: 'thud', v: .7, ref: 4, pri: 2 },
  chop: { b: 'chop', v: 1.1, ref: 4, pri: 3 }, club: { b: 'club', v: .9, ref: 4, pri: 3 }, rock_hit: { b: 'rock_hit', v: .7, ref: 4, pri: 2 },
  knock: { b: 'knock', v: .9, ref: 7, pri: 2, h: 1.6 }, clang: { b: 'clang', v: .7, ref: 5, pri: 2 },
  snap: { b: 'snap', v: 1, ref: 8, pri: 3, h: 1.8, send: .6 },
  creak: { b: 'creak', v: .45, ref: 3, pri: 1, h: 1.6 }, pick: { b: 'pick', v: .35, ref: 2, pri: 1, h: .8 },
  cloth: { b: 'cloth', v: .35, ref: 2, pri: 1 }, click: { b: 'click', v: .4, ref: 2, pri: 2, h: 1.2 },
  ignite: { b: 'ignite', v: .7, ref: 3, pri: 2 }, snuff: { b: 'snuff', v: .5, ref: 3, pri: 2 },
  fall: { b: 'fall', v: 1, ref: 4, pri: 3, h: .3 }, jump: { b: 'swish', v: .4, ref: 2, pri: 1 },
  bump: { b: 'thud', v: .35, ref: 2.5, pri: 1 }, rustle: { b: 'swish', v: .6, ref: 2.5, pri: 1, h: .6 },
  owl: { b: 'owl', v: .45, ref: 25, bus: 'amb', pri: 1, send: .8, h: 0, max: 1500 },
  coyotes: { b: 'coyotes', v: .55, ref: 40, bus: 'amb', pri: 1, send: .95, h: 1, max: 3000 }, fox: { b: 'coyotes', v: .5, ref: 40, bus: 'amb', send: .95, max: 3000 },
  wolf: { b: 'wolf', v: .55, ref: 60, bus: 'amb', pri: 1, send: .95, h: 1, max: 3000 },
  twig: { b: 'snap', v: .4, ref: 10, bus: 'amb', pri: 1, send: .6, h: 0 },
  cricket: { b: 'cricket', v: .05, ref: 9, bus: 'amb', pri: 0 },
  treecreak: { b: 'treecreak', v: .5, ref: 12, bus: 'amb', pri: 1, send: .5, h: 0 },
  branchfall: { b: 'branchfall', v: .7, ref: 14, bus: 'amb', pri: 1, send: .6, h: 0 },
  frog: { b: 'frog', v: .5, ref: 8, bus: 'amb', pri: 1, send: .5, h: 0 },
  bird: { b: 'bird', v: .45, ref: 15, bus: 'amb', pri: 1, send: .5, h: 0 },
  mosquito: { b: 'mosquito', v: .2, ref: .6, bus: 'amb', pri: 1, send: .05, h: 0 },
  gust: { b: 'gust', v: .8, ref: 14, bus: 'amb', pri: 1, send: .4, h: 0, max: 200 },
  sting: { b: 'sting', v: .9, bus: 'music', pri: 5 }, sting_big: { b: 'sting_big', v: 1, bus: 'music', pri: 5 },
  wph: { b: 'wph', v: .12, bus: 'music', pri: 1 },
};
/* the old table, in the old form [bank, volume, ref, rolloff]: other code may still register sounds here */
const SND = {};
/* how loud each surface is underfoot, relative to the others */
const AU_STEPV = { leaves: 1, needles: .8, dirt: .85, gravel: 1, grass: .7, mud: .9, splash: 1, wade: 1.1, wood: 1, rock: .8, metal: .85 };
/* running (or being rendered offline by the tests) */
const auLive = () => AU.ctx && (AU.ctx.state == 'running' || AU.offline);
const auEnt = id => id == null ? null : G.ents.find(e => e.id === id);

function sfx(n, p, v = 1, o = {}) {
  if (!auLive() || !(v > 0)) return null;
  if (n == 'step') return auStep(p, v, o);
  if (n == 'mstep') return auMStep(p, v, o);
  if (n == 'shot') return auShot(p, o);
  if (n == 'pant' && o.mine) return null;          /* your own breathing is paced by 67-audio-body */
  const D = AU_SND[n] || (SND[n] && { b: SND[n][0], v: SND[n][1], ref: SND[n][2] }); if (!D) return null;
  let bank = D.b, rate = 1 + (random() - .5) * .1, vol = D.v * v;
  if (D.vo) { const e = auEnt(o.id); bank += '_' + auSex(e || { id: o.id }); rate = .93 + (((o.id || 0) * 37) % 10) * .016 + random() * .05 }
  if (n == 'snap' && v >= 1) { bank = 'snap_big'; vol = 1.2 }
  if (n == 'stab' || n == 'thud') { const k = auWeapon(p); if (k) { bank = k; vol *= 1.1 } }
  const mine = o.mine || o.me, ear = AU.ear || p || [0, 0, 0];
  const pos = p && !mine ? [p[0], p[1] + (D.h ?? 1.2), p[2]] : null, d = pos ? dist(pos, ear) : 0;
  if (pos && d > (D.max || 400)) return null;
  const vv = auPlay(auPick(bank), { bus: D.bus || 'sfx', pos, vol: vol * (mine ? .6 : 1), rate, ref: D.ref || 2, send: D.send ?? .45, pri: D.pri ?? 2 });
  if (vv && D.duck) auDuck(D.duck * min(1, (D.ref || 2) * 2.5 / max(D.ref || 2, d)), D.dh || .8);
  if (vv && D.echo && pos) auEchoes(D.echo, pos, vol, { bus: D.bus, ref: D.ref, rate });
  if (vv && (n == 'roar' || n == 'snarl') && pos && d < 6 && G.me && !G.me.mon) AUB.ring = min(1, AUB.ring + .15);
  return vv;
}
/* what hit the creature: the nearest person's weapon decides the sound */
function auWeapon(p) {
  if (!p) return null; let b = null, bd = 4.5;
  for (const e of G.ents) { if (e.mon || !e.tool) continue; const d = dist2(e.pos, p); if (d < bd) { bd = d; b = e.tool.k } }
  return b == 'axe' ? 'chop' : b == 'bar' || b == 'stick' ? 'club' : b == 'rock' ? 'rock_hit' : null;
}
/* a footstep: what it lands on, how heavy, how fast; clothes move with it */
function auStep(p, v, o) {
  const e = auEnt(o.id), s = auSurface(p, o.s), mine = !!o.mine, crouch = v < .3, run = v > .75;
  const b = e && e.ap ? e.ap.b || 0 : 0, ear = AU.ear || p, d = mine ? 0 : dist(p, ear);
  if (d > 60) return null;
  const vol = (crouch ? .2 : run ? .75 : .45) * (1 + .15 * b) * (AU_STEPV[s] || 1) * (mine ? .55 : 1);
  const rate = (crouch ? .93 : 1) * (1 - .05 * b) * (.94 + .12 * random()), pos = mine ? null : [p[0], p[1] + .05, p[2]];
  const v0 = auPlay(auPick('step_' + s), { bus: 'sfx', pos, vol, rate, ref: 1.6, send: .3, pri: mine ? 3 : 1, lp: crouch ? 3600 : 0 });
  if (d < 14) {
    if (run && s != 'splash' && s != 'wade') auPlay(auPick('scuff'), { bus: 'sfx', pos, vol: vol * .32, delay: .06 + .03 * random(), rate, ref: 1.6, send: .2, pri: 0 });
    if (run || random() < .25) auPlay(auPick('swish'), { bus: 'sfx', pos: pos && add(pos, [0, .9, 0]), vol: vol * (run ? .3 : .12), delay: .01, ref: 1.4, send: .1, pri: 0, rate: .9 + .2 * random() });
  }
  return v0;
}
/* the creature's foot: a thud you feel, and whatever it lands in */
function auMStep(p, v, o) {
  const mine = !!o.mine, run = v > .4, ear = AU.ear || p, d = mine ? 0 : dist(p, ear);
  if (d > 140) return null;
  const pos = mine ? null : [p[0], p[1] + .05, p[2]], s = auSurface(p, o.s), vol = (run ? 1.25 : .7) * (mine ? .45 : 1);
  const v0 = auPlay(auPick(run ? 'mstep_r' : 'mstep_w'), { bus: 'sfx', pos, vol, rate: .9 + .15 * random(), ref: 3.5, send: .45, pri: 3 });
  if (s == 'splash' || s == 'wade' || s == 'wood' || s == 'gravel') auPlay(auPick('step_' + s), { bus: 'sfx', pos, vol: vol * .9, rate: .62 + .1 * random(), ref: 3, send: .4, pri: 2 });
  return v0;
}
/* a gunshot: the crack where you are, the forest answering, the cliffs and the chasm answering late */
function auShot(p, o) {
  const mine = !!o.mine, ear = AU.ear || p, d = mine ? 0 : dist(p, ear);
  const far = d > 140, bank = far ? 'shot_far' : o.sg ? 'shot_sg' : 'shot_rev';
  const vol = far ? 2.2 : 2.6, pos = mine ? null : [p[0], p[1] + 1.3, p[2]];
  const v0 = auPlay(auPick(bank), { bus: 'sfx', pos, vol: mine ? 1.6 : vol, ref: 18, send: .8, pri: 5, rate: .96 + .08 * random() });
  if (v0) {
    auDuck(.6 * min(1, 60 / max(20, d)), 1.4, ['amb', 'music', 'voice']);
    auEchoes('shot_far', p, vol * 1.4, { ref: 18 });
    if (d < 5 && G.me && !G.me.mon) AUB.ring = min(1, AUB.ring + (o.sg ? .45 : .32));
  }
  return v0;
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
function auSettings() {
  const t = AU.ctx.currentTime, mv = auVol('vol');
  if (mv !== AU.mv) { AU.mv = mv; AU.m.gain.setTargetAtTime(mv, t, .05) }
  for (const k in AU_BUS) { const b = AU.bus[k], x = auVol(AU_BUS[k]); if (x !== b.v) { b.v = x; b.vol.gain.setTargetAtTime(x, t, .05); b.wvol.gain.setTargetAtTime(x, t, .05) } }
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
  const cfg = auCfg(); AU.rayLeft = cfg.rays * 2;
  auSettings();
  const ear = S_.ear, fwd = norm(S_.fwd || [0, 0, 1]); AU.ear = [...ear]; AU.fwd = fwd;
  auListener(ear, fwd);
  AU.probeT = (AU.probeT || 0) - dt; if (AU.probeT <= 0) { AU.probeT = .25; auProbe(ear) }
  auRooms(AUE.w, dt); auEcho(dt, ear, fwd);
  auOccTick(cfg.rays);
  const me = G.me, mons = S_.mons || null;
  const live = G.phase == 'play' || G.phase == 'over' ? G.ents.filter(e => e.mon && alive(e)) : G.phase == 'menu' ? G.ents.filter(e => e.mon) : null;
  auAmbience(dt, ear, S_.time || 0, live);
  auMusic(dt, me, ear, fwd, mons);
  auBody(dt, me, max(AUM.ten, S_.dread || 0), ear, typeof S == 'object' && S && S.fp);
  auMonsterSelf(dt, me);
  auCreature(dt, me, ear, mons);
  auEmitEnd(dt); auMovers(dt);
}
/* sound can only start after a touch, click or key; the first one anywhere starts it (the menu has its night too) */
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { if (!window.__T) audioInit() }, { once: true, capture: true, passive: true });
/* hidden tab: stop the sound card; back: start it again */
document.addEventListener('visibilitychange', () => { const c = AU.ctx; if (!c) return; if (document.hidden) { if (c.state == 'running') { AU.sus = 1; c.suspend() } } else if (AU.sus) { AU.sus = 0; c.resume() } });

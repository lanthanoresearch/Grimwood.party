/* ===== Music, stingers and the creature's voice in the woods =====
   No tune: drones that rise with the danger. A low bed is always under the night, a bowed cluster comes in when it is
   close, glass and bowed metal above that, a slow drum when it is coming for you. The first time you see it, a sting.
   The creature breathes and clicks when it is near, snarls when it closes in, and now and then calls from far away. */
const AUM = { ten: 0, seen: 0, seenT: -1e9, first: 0, sT: 0, mb: 0, callT: 70, growlT: 20, snarlT: 0, wph: 25, match: null, menuT: 8, menuCall: 40 };

/* can you see it right now? (in front of you, near enough to make out or eyes alight, nothing solid between) */
function auSees(ear, fwd, m) {
  const h = add(m.pos, [0, 1.6, 0]), v = sub(h, ear), d = len(v);
  if (d > 80 || dot(v, fwd) / d < .55) return false;
  if (d > 30 && !(m.eye > .35) && !(m.pow > 0)) return false;
  return !(typeof rayTree == 'function' && rayTree(ear, h, .1));
}
function auMusic(dt, me, ear, fwd, mons) {
  const c = AU.ctx, now = c.currentTime, menu = G.phase == 'menu', np = auNightP(), lf = auLife(np);
  if (G.setup !== AUM.match) { AUM.match = G.setup; AUM.first = 0; AUM.seenT = -1e9; AUM.ten = 0; AUM.callT = 60 + random() * 40 }
  /* tension: how near it is, whether it is coming, whether you can see it */
  let ten = 0, chase = 0;
  AUM.sT -= dt;
  if (me && !me.mon && alive(me) && mons) for (const m of mons) {
    const d = dist(m.pos, me.pos), sp = hypot(m.vel[0], m.vel[2]), to = norm(sub(me.pos, m.pos)), app = (m.vel[0] * to[0] + m.vel[2] * to[2]);
    let t = smooth(75, 6, d) * (sp > 4 ? 1 : .55) + (app > 3 && d < 45 ? .25 : 0);
    if (AUM.sT <= 0 && d < 80 && auSees(ear, fwd, m)) { AUM.seen = now; t += .3 }
    else if (now - AUM.seen < 2) t += .3;
    ten = max(ten, t); if (app > 4 && d < 30) chase = max(chase, smooth(30, 8, d));
  }
  if (AUM.sT <= 0) AUM.sT = .25;
  if (me && me.mon && alive(me)) for (const h of G.ents) if (!h.mon && alive(h)) { const d = dist(h.pos, me.pos); ten = max(ten, smooth(40, 8, d) * .55); if (d < 18 && hypot(h.vel[0], h.vel[2]) > 3) chase = max(chase, .6) }
  ten = clamp(ten);
  AUM.ten += (ten - AUM.ten) * (ten > AUM.ten ? 1 - exp(-dt * 1.2) : 1 - exp(-dt * .12));
  const T_ = AUM.ten;
  /* the first sight of it this night, and again after it has been gone a while */
  if (AUM.seen == now) {
    if (!AUM.first) { AUM.first = 1; sfx('sting_big'); auDuck(.55, 1.6) }
    else if (now - AUM.seenT > 40) { sfx('sting'); auDuck(.35, 1) }
    AUM.seenT = now;
  }
  /* drones */
  const M = (k, bank, v) => auEmit(k, bank, null, v, { bus: 'music', send: 0, tc: 1.2 });
  if (menu) { M('mMenu', 'mu_menu', .32); M('mLow', 'mu_low', .08) }
  else {
    M('mMenu', 'mu_menu', G.phase == 'res' ? .22 : 0);
    M('mLow', 'mu_low', G.phase == 'res' ? .03 : .05 + .1 * lf.late + .42 * T_);
    M('mMid', 'mu_mid', .5 * smooth(.25, .7, T_));
    M('mHigh', 'mu_high', .32 * smooth(.45, .85, T_));
    M('mPulse', 'mu_pulse', .6 * smooth(.6, .95, T_) * max(.4, chase));
  }
  /* a bowl of water bowed somewhere in the dark */
  AUM.wph -= dt;
  if (AUM.wph <= 0 && (G.phase == 'play' || menu)) { AUM.wph = lerp(70, 18, T_) * (.6 + .8 * random()); sfx('wph', null, .5 + .9 * T_ + .3 * lf.late) }
}
/* the creature heard, not seen */
function auCreature(dt, me, ear, mons) {
  if (G.phase == 'menu') return auMenuThing(dt, ear);
  if (!mons || !mons.length) return;
  AUM.mb -= dt; AUM.callT -= dt * (1 + .8 * auLife(auNightP()).late); AUM.growlT -= dt; AUM.snarlT -= dt;
  for (const m of mons) {
    if (m.mine || m === me) continue;
    const d = dist(m.pos, ear), sp = hypot(m.vel[0], m.vel[2]), head = add(m.pos, [0, 2.4, 0]);
    /* near: it breathes, sniffs, clicks */
    if (AUM.mb <= 0 && d < 28) sfx(d < 20 && random() < .22 ? 'clicks' : random() < .15 ? 'sniff' : 'mbreath', head, m.ai && m.ai.mode == 'prowl' ? .6 : 1);
    /* closing in fast: lips back */
    if (AUM.snarlT <= 0 && d < 10 && sp > 3.5) { AUM.snarlT = 5 + random() * 4; sfx('snarl', head) }
    /* stalking slowly out there */
    if (AUM.growlT <= 0 && d > 14 && d < 40 && sp < 2.5) { AUM.growlT = 18 + random() * 22; if (random() < .6) sfx('growl', head, .7) }
    /* far away, it calls */
    if (AUM.callT <= 0 && d > 70) { AUM.callT = 70 + random() * 90; sfx('howl', head, 1) }
  }
  if (AUM.mb <= 0) AUM.mb = 2.9 + random() * 1.6;
  if (AUM.growlT <= 0) AUM.growlT = 8;
  if (AUM.callT <= 0) AUM.callT = 20;
}
/* on the main menu: something moves out there between the trees */
function auMenuThing(dt, ear) {
  AUM.menuT -= dt; AUM.menuCall -= dt;
  const m = G.ents.find(e => e.mon);
  if (AUM.menuT <= 0) {
    AUM.menuT = 9 + random() * 16;
    const p = m ? add(m.pos, [0, 2, 0]) : auAround(ear, 20, 40, 1.5), r = random();
    sfx(r < .35 ? 'mbreath' : r < .6 ? 'twig' : r < .8 ? 'clicks' : 'growl', p, r < .6 ? .8 : .55);
  }
  if (AUM.menuCall <= 0) { AUM.menuCall = 45 + random() * 50; sfx('howl', auAround(ear, 220, 380, 4), .9) }
}

/* ===== Your own body: breathing, heartbeat, a ringing head, muffled hearing =====
   Breathing is paced breath by breath: open-mouthed when running or spent, shaky when afraid, through the nose in a calm,
   a groan on the way out when badly hurt, held when you crouch in hiding with the creature near.
   The heart comes up under it when fear, exertion or injury get high. A hard blow muffles everything and leaves a ring.
   Fear is the same measure of the creature's nearness the picture uses (S_.dread), so it tells no more than that does. */
const AUB = { next: 0, hnext: 0, ex: 0, fear: 0, hurt: 0, dz: 0, ring: 0, under: 0, deadT: 0, mb: 0 };

/* which voice someone has: by their body (gear.js and 24-looks: ap.sx, 0 man .. 1 woman), without one a steady pick from the id */
const auSex = e => { const a = e && e.ap; return a && a.sx != null ? a.sx > .5 ? 'f' : 'm' : ((e && e.id || 0) * 7) % 3 ? 'm' : 'f' };
const auDaze = e => e ? clamp(e.daze ?? min(1, e.dz || 0)) : 0;
/* head under water: the same answer the picture and the water's own sounds use */
const auHeadUnder = e => waterCamUnder() > .05 || e && (e.under || 0) > .5 ? 1 : 0;

function auBody(dt, me, fear, firstPerson) {
  const c = AU.ctx, now = c.currentTime;
  const play = G.phase == 'play' || G.phase == 'over';
  const ok = play && me && !me.mon && alive(me);
  /* what the body is going through */
  const v = me ? hypot(me.vel[0], me.vel[2]) : 0, emax = me && !me.mon ? enMax(me) : 100;
  const spent = me && me.en != null ? 1 - clamp(me.en / emax) : 0;
  const ex = ok ? clamp(max(v > 4.2 ? .8 : v > 1.6 ? .3 : 0, spent * 1.15 - .1, me.tired ? 1 : 0, me.climb || me.hg ? .6 : 0)) : 0;
  AUB.ex += (ex - AUB.ex) * (ex > AUB.ex ? 1 - exp(-dt * .35) : 1 - exp(-dt * .07));
  AUB.fear += ((ok ? fear : 0) - AUB.fear) * (fear > AUB.fear ? 1 - exp(-dt * 2) : 1 - exp(-dt * .12));
  const lmax = me && !me.mon ? maxLife(me) : 100;
  AUB.hurt = ok ? clamp(1 - me.life / lmax) : 0;
  const dz = me && alive(me) ? auDaze(me) : 0;
  /* a sudden jump in daze is a blow to the head: it rings */
  if (dz - AUB.dz > .3) AUB.ring = min(1, AUB.ring + (dz - AUB.dz) * 1.5);
  AUB.dz = dz;
  AUB.ring *= exp(-dt / (2.2 + 5 * dz));
  AU.ring.gain.setTargetAtTime(.03 * pow(AUB.ring, 1.4) * AU.bus.sfx.v, now, .05);
  /* muffled: dazed, under water, or just died */
  const under = me && alive(me) ? auHeadUnder(me) : 0;
  AUB.deadT = me && !alive(me) && play ? AUB.deadT + dt : 0;
  let f = 20000 * pow(550 / 20000, pow(dz, .6));
  if (under) f = min(f, 380);
  if (AUB.deadT > 0) f = min(f, lerp(700, 20000, smooth(1.5, 6, AUB.deadT)));
  AU.muff.frequency.setTargetAtTime(f, now, under ? .03 : .12);
  AU.pre.gain.setTargetAtTime(under ? .6 : 1 - .25 * dz, now, .1);
  if (!ok || under) { AUB.next = max(AUB.next, now + .3); AUB.hnext = max(AUB.hnext, now); return }

  /* ---- breathing (not while you cry out) ---- */
  if (auTalks(me.id)) AUB.next = max(AUB.next, AU.thr.get(me.id).end + .1);
  const sx = auSex(me), hide = me.crouch && AUB.fear > .45 && AUB.ex < .4;
  const I = max(AUB.ex, AUB.fear * .75, AUB.hurt * .55, dz * .5);
  /* at rest you do not hear yourself, unless everything else is silent */
  const calm = wxAt().calm, heard = max(smooth(.18, .4, I), calm > .5 ? .6 * calm : 0);
  if (now >= AUB.next - .05 && heard < .02) AUB.next = now + .5;
  else if (now >= AUB.next - .05) {
    const kind = AUB.ex > .42 ? 'h' : AUB.fear > .45 ? 'f' : 'c';
    let period = lerp(4.4, 1.0, pow(I, .8)) * (hide ? 1.7 : 1) * (.92 + .16 * random());
    const bi = auPick('br_in_' + kind + '_' + sx, me.id), bo = auPick(AUB.hurt > .55 && random() < .45 ? 'br_hurt_' + sx : 'br_out_' + kind + '_' + sx, me.id);
    if (bi && bo) {
      const vol = heard * (kind == 'h' ? .15 + .24 * AUB.ex : kind == 'f' ? .17 : .08 + .05 * I) * (hide ? .45 : 1) * (firstPerson ? 1.15 : 1);
      const Lin = bi.dur || bi.duration, Lout = bo.dur || bo.duration, rin = clamp(Lin / (period * .42), 1, 1.3), t0 = max(now, AUB.next) - now;
      auPlay(bi, { bus: 'voice', vol, rate: rin * (.97 + .06 * random()), delay: t0, send: .12, pri: 4, lp: kind == 'c' ? 2600 : 6000 });
      const tout = t0 + Lin / rin * .92 + (hide ? .5 : .02);
      const rout = clamp(Lout / (period * .55), 1, 1.3);
      auPlay(bo, { bus: 'voice', vol: vol * (kind == 'c' ? .9 : 1.05), rate: rout * (.97 + .06 * random()), delay: tout, send: .12, pri: 4, lp: kind == 'c' ? 2200 : 6000 });
      period = max(period, (tout - t0) + Lout / rout + .1);
    }
    AUB.next = max(AUB.next, now) + period;
  }
  /* ---- the heart ---- */
  const hl = smooth(.35, .95, max(AUB.fear, AUB.hurt * .85, AUB.ex * .6, dz * .6));
  if (hl > .02 && now >= AUB.hnext - .05) {
    const bpm = 62 + 78 * max(AUB.fear, AUB.ex * .8) + 30 * AUB.hurt + 15 * dz, per = 60 / bpm, t0 = max(now, AUB.hnext) - now;
    auPlay(auPick('heart_lub'), { bus: 'sfx', vol: .5 * hl, delay: t0, send: 0, pri: 4 });
    auPlay(auPick('heart_dub'), { bus: 'sfx', vol: .34 * hl, delay: t0 + clamp(.37 - bpm * .0011, .17, .3), send: 0, pri: 4 });
    AUB.hnext = max(AUB.hnext, now) + per;
  } else if (hl <= .02) AUB.hnext = now;
}
/* playing the creature: its own breath when it runs hard */
function auMonsterSelf(dt, me) {
  if (!me || !me.mon || !alive(me) || G.phase != 'play') return;
  AUB.mb -= dt; const v = hypot(me.vel[0], me.vel[2]);
  if (AUB.mb <= 0 && v > 5) { AUB.mb = 2.6 + random(); auPlay(auPick(isPale(me) ? 'pwheeze' : isShrike(me) ? 'shhiss' : 'mbreath'), { bus: 'voice', vol: .2, send: .1, rate: .95 + .1 * random(), pri: 3 }) }
}

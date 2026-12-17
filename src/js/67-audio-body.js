/* ===== Your own body: breathing, heartbeat, a ringing head, muffled hearing =====
   Breathing is paced breath by breath: calm through the nose, open-mouthed when running or spent, shaky when afraid,
   a groan on the way out when badly hurt, held when you crouch in hiding with the creature near.
   The heart comes up under it when fear, exertion or injury get high. A hard blow muffles everything and leaves a ring.
   Reads G.me.daze (0..1, falls back to dz), life, en defensively: the gameplay stream owns those. */
const AUB = { next: 0, hnext: 0, ex: 0, fear: 0, hurt: 0, dz: 0, ring: 0, under: 0, wasUnder: 0, deadT: 0, mb: 0 };

/* which voice someone has: the body type if the character has one, otherwise a stable pick from the id */
function auSex(e) {
  const a = e && e.ap;
  if (a) { if (a.sex != null) return a.sex ? 'f' : 'm'; if (a.fem != null) return a.fem ? 'f' : 'm'; if (a.bt != null) return a.bt > .5 ? 'f' : 'm' }
  return ((e && e.id || 0) * 7) % 3 ? 'm' : 'f';
}
const auDaze = e => e ? clamp(e.daze ?? min(1, e.dz || 0)) : 0;
const auHeadUnder = (e, ear) => {
  if (e && (e.uw || e.under || e.headUnder || e.submerged)) return 1;
  if (!ear || typeof waterAt != 'function') return 0;
  const w = waterAt(ear[0], ear[2]); return w != null && ear[1] < w - .05 ? 1 : 0;
};

function auBody(dt, me, fear, ear, firstPerson) {
  const c = AU.ctx, now = c.currentTime;
  const play = G.phase == 'play' || G.phase == 'over';
  const ok = play && me && !me.mon && alive(me);
  /* what the body is going through */
  const v = me ? hypot(me.vel[0], me.vel[2]) : 0, emax = me && typeof enMax == 'function' ? enMax(me) : 100;
  const spent = me && me.en != null ? 1 - clamp(me.en / emax) : 0;
  const ex = ok ? clamp(max(v > 4.2 ? .8 : v > 1.6 ? .3 : 0, spent * 1.15 - .1, me.tired ? 1 : 0, me.climb || me.hg ? .6 : 0)) : 0;
  AUB.ex += (ex - AUB.ex) * (ex > AUB.ex ? 1 - exp(-dt * .35) : 1 - exp(-dt * .07));
  AUB.fear += ((ok ? fear : 0) - AUB.fear) * (fear > AUB.fear ? 1 - exp(-dt * 2) : 1 - exp(-dt * .12));
  const lmax = me && typeof maxLife == 'function' && !me.mon ? maxLife(me) : (me && me.maxLife) || 100;
  AUB.hurt = ok ? clamp(1 - me.life / lmax) : 0;
  const dz = me && alive(me) ? auDaze(me) : 0;
  /* a sudden jump in daze is a blow to the head: it rings */
  if (dz - AUB.dz > .1) AUB.ring = min(1, AUB.ring + (dz - AUB.dz) * 1.5);
  AUB.dz = dz;
  AUB.ring *= exp(-dt / (2.2 + 5 * dz));
  AU.ring.gain.setTargetAtTime(.055 * pow(AUB.ring, 1.4), now, .05);
  /* muffled: dazed, under water, or just died */
  const under = me && alive(me) ? auHeadUnder(me, ear) : 0;
  if (AUB.wasUnder && !under && ok) sfx('gasp', null, 1.2, { id: me.id, me: 1 });
  AUB.wasUnder = under;
  AUB.deadT = me && !alive(me) && play ? AUB.deadT + dt : 0;
  let f = 20000 * pow(550 / 20000, pow(dz, .6));
  if (under) f = min(f, 380);
  if (AUB.deadT > 0) f = min(f, lerp(700, 20000, smooth(1.5, 6, AUB.deadT)));
  AU.muff.frequency.setTargetAtTime(f, now, under ? .03 : .12);
  AU.pre.gain.setTargetAtTime(under ? .6 : 1 - .25 * dz, now, .1);
  if (!ok || under) { AUB.next = max(AUB.next, now + .3); AUB.hnext = max(AUB.hnext, now); return }

  /* ---- breathing ---- */
  const sx = auSex(me), hide = me.crouch && AUB.fear > .45 && AUB.ex < .4;
  const I = max(AUB.ex, AUB.fear * .75, AUB.hurt * .55, dz * .5);
  if (now >= AUB.next - .05) {
    const kind = AUB.ex > .42 ? 'h' : AUB.fear > .45 ? 'f' : 'c';
    let period = lerp(4.4, 1.0, pow(I, .8)) * (hide ? 1.7 : 1) * (.92 + .16 * random());
    const bi = auPick('br_in_' + kind + '_' + sx), bo = auPick(AUB.hurt > .55 && random() < .45 ? 'br_hurt_' + sx : 'br_out_' + kind + '_' + sx);
    if (bi && bo) {
      const vol = (kind == 'h' ? .2 + .3 * AUB.ex : kind == 'f' ? .2 : .085 + .05 * I) * (hide ? .45 : 1) * (firstPerson ? 1.15 : 1);
      const rin = clamp(bi.duration / (period * .42), 1, 1.3), t0 = max(now, AUB.next) - now;
      auPlay(bi, { bus: 'voice', vol, rate: rin * (.97 + .06 * random()), delay: t0, send: .12, pri: 4, lp: kind == 'c' ? 2600 : 6000 });
      const tout = t0 + bi.duration / rin * .92 + (hide ? .5 : .02);
      const rout = clamp(bo.duration / (period * .55), 1, 1.3);
      auPlay(bo, { bus: 'voice', vol: vol * (kind == 'c' ? .9 : 1.05), rate: rout * (.97 + .06 * random()), delay: tout, send: .12, pri: 4, lp: kind == 'c' ? 2200 : 6000 });
      period = max(period, (tout - t0) + bo.duration / rout + .1);
    }
    AUB.next = max(AUB.next, now) + period;
  }
  /* ---- the heart ---- */
  const hl = smooth(.3, .9, max(AUB.fear, AUB.hurt * .85, AUB.ex * .6, dz * .6));
  if (hl > .02 && now >= AUB.hnext - .05) {
    const bpm = 62 + 78 * max(AUB.fear, AUB.ex * .8) + 30 * AUB.hurt + 15 * dz, per = 60 / bpm, t0 = max(now, AUB.hnext) - now;
    auPlay(auPick('heart_lub'), { bus: 'sfx', vol: .75 * hl, delay: t0, send: 0, pri: 4 });
    auPlay(auPick('heart_dub'), { bus: 'sfx', vol: .5 * hl, delay: t0 + clamp(.37 - bpm * .0011, .17, .3), send: 0, pri: 4 });
    AUB.hnext = max(AUB.hnext, now) + per;
  } else if (hl <= .02) AUB.hnext = now;
}
/* playing the creature: its own breath when it runs hard */
function auMonsterSelf(dt, me) {
  if (!me || !me.mon || !alive(me) || G.phase != 'play') return;
  AUB.mb -= dt; const v = hypot(me.vel[0], me.vel[2]);
  if (AUB.mb <= 0 && v > 5) { AUB.mb = 2.6 + random(); auPlay(auPick('mbreath'), { bus: 'voice', vol: .28, send: .2, rate: .95 + .1 * random(), pri: 3 }) }
}

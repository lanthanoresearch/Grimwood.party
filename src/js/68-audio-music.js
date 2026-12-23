/* ===== Music, stingers and the creature near you =====
   A quiet, uneasy track under the night, strung together as it goes so it never repeats and never becomes a tune: slow
   swells of a bowed cello, long rests, now and then a plucked note or a thin high one. When danger is near the swells
   come closer together and a bow shivers on three notes that rub. In a calm even the music holds its breath.
   Danger is S_.dread (how near the creature is, 34 m to 5 m), the measure the picture uses too: the music never tells
   more than you could already see and feel. Until its recordings are there, or without them, the lab's low drone plays. */
const AUM = { ten: 0, sT: 0, seen: 0, st: -1e9, wph: 20, mb: 0, match: null, menuT: 14, bed: 1.5, deep: 14, air: 26, note: 18, pair: 0 };

/* can you see it right now? (in front of you, near enough to make out, nothing solid between) */
function auSees(ear, fwd, m) {
  const h = add(m.pos, [0, 1.6, 0]), v = sub(h, ear), d = len(v);
  return d < 34 && dot(v, fwd) / d > .6 && !rayTree(ear, h, .1);
}
function auMusic(dt, ear, fwd, S_) {
  const now = S_.time, menu = G.phase == 'menu', hunt = G.me && !G.me.mon && alive(G.me) && S_.mons;
  if (G.setup !== AUM.match) { AUM.match = G.setup; AUM.seen = 0; AUM.ten = 0 }
  AUM.ten = damp(AUM.ten, S_.dread, S_.dread > AUM.ten ? 1.2 : .25, dt);
  /* the first time you see it this night, one big sting; later a smaller one when it comes close again */
  AUM.sT -= dt;
  if (hunt && !AUM.seen && AUM.sT <= 0) { AUM.sT = .3; if (S_.mons.some(m => !m.mine && auSees(ear, fwd, m))) { AUM.seen = 1; AUM.st = now + 38; sfx('sting_big'); auDuck(.4, 1.4) } }
  if (S_.dread > .45 && !(AUM.st > now)) { AUM.st = now + 38; sfx('sting') }
  /* in a storm it plays up a little, or nobody would know it is there; it stays well under the wind */
  const lift = 1 + .8 * smooth(.35, .9, wxAt().w + .4 * wxAt().r);
  const M = (k, bank, v) => auEmit(k, bank, null, v * lift, { bus: 'music', send: 0, tc: 1.2 }), T_ = AUM.ten, play = !!AU.rec.mu_bed;
  M('mLow', 'mu_low', (play ? .04 : .07) + (play ? .3 : .45) * T_);
  if (!play) { M('mMenu', 'mu_menu', menu || G.phase == 'res' ? .3 : 0); M('mMid', 'mu_mid', .3 * smooth(.25, .7, T_)) }
  else if (auVol('volMusic') > 0) {
    M('mNear', 'mu_near', .75 * smooth(.35, .85, T_));
    const hush = 1 - .8 * smooth(.3, .8, wxAt().calm) * (1 - T_), P = (bank, v, pan, o) => auPlay(auPick(bank), { bus: 'music', send: 0, pri: 3, vol: v * hush * lift, pan: (random() * 2 - 1) * pan, ...o });
    /* one timer for each kind of piece; less often in a night than in the menu, more often with danger */
    const due = (k, lo, hi) => { AUM[k] -= dt * (1 + T_); if (AUM[k] > 0) return false; AUM[k] = lo + random() * (hi - lo); return true };
    if (due('bed', 8, 13)) { P('mu_bed', .5 + .4 * T_, .35); if (!menu && random() < .4 - .4 * T_) AUM.bed += 6 + random() * 12 }
    if (due('deep', 26, 52)) P('mu_deep', .6 + .4 * T_, .1);
    if (due('air', 24, 60)) P('mu_air', .4 + .4 * T_, .7);
    if (due('note', 16, 46)) { P('mu_note', .5, .4); AUM.pair = random() < .5 ? 1.7 + random() * 1.6 : 0 }
    if (AUM.pair > 0 && (AUM.pair -= dt) <= 0) P('mu_note', .36, .5);
  }
  AUM.wph -= dt;
  if (AUM.wph <= 0 && S_.live) { AUM.wph = lerp(75, 16, S_.dread) * (.6 + .8 * random()); sfx('wph', null, .4 + S_.dread) }
}
/* the creature breathes, and you hear it before you see it */
function auCreature(dt, ear, mons) {
  AUM.mb -= dt; if (!mons || AUM.mb > 0) return; AUM.mb = 2.9 + random() * 1.6;
  for (const m of mons) { const d = dist(m.pos, ear); if (d < 26 && !m.mine) sfx(d < 20 && random() < .22 ? 'clicks' : random() < .15 ? 'sniff' : 'mbreath', m.pos, m.ai && m.ai.mode == 'prowl' ? .55 : 1) }
}
/* on the main menu: something moves out there between the trees */
function auMenuThing(dt, ear) {
  AUM.menuT -= dt; if (AUM.menuT > 0) return; AUM.menuT = 14 + random() * 22;
  const m = G.ents.find(e => e.mon), r = random(); sfx(r < .45 ? 'twig' : r < .75 ? 'mbreath' : 'clicks', m ? m.pos : auAround(ear, 20, 40, 1), .6);
}

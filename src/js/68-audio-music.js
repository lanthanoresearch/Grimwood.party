/* ===== Music, stingers and the creature near you =====
   No tune: drones that rise with the danger, a sting when it comes close or shows itself, water bowed in a bowl
   somewhere in the dark. Danger is S_.dread (how near the creature is, 34 m to 5 m), the measure the picture uses too:
   the music never tells more than you could already see and feel. */
const AUM = { ten: 0, sT: 0, seen: 0, st: -1e9, wph: 20, mb: 0, match: null, menuT: 14 };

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
  const M = (k, bank, v) => auEmit(k, bank, null, v, { bus: 'music', send: 0, tc: 1.2 }), T_ = AUM.ten;
  M('mMenu', 'mu_menu', menu || G.phase == 'res' ? .2 : 0);
  M('mLow', 'mu_low', .05 + .3 * T_);
  M('mMid', 'mu_mid', .22 * smooth(.25, .7, T_));
  M('mHigh', 'mu_high', .1 * smooth(.5, .9, T_));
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

/* ===== Warmth: how well a person keeps warm (owner message 270) =====
   ins, one number: 1 for an average person in a shirt and trousers. What they wear, how much of them there is, and the points
   they put in Warmth multiply it. The cold (55e) goes by it, and the character screen shows it as the minutes this person can stand
   still out in an ordinary winter night until they are chilled through, from the same function (coldRate).
   A body makes some heat of its own: someone who loses less than that never gets cold, and needs no fire. It takes warm
   clothes, a heavy body and points together, or nearly; in a shirt nobody has it.
   Cold is only in winter, so in all other months none of this does anything. */
const WARMTH = {
  own: .28,                                        // what the body makes up for, as a share of what an average person loses
  pt: .16,                                         // a point in Warmth
  heavy: .3, thin: .2, tall: .04, small: .08,      // the ends of the sliders
  /* what each piece adds, in the order of APN (10-characters) */
  ol: [0, .1, .28, .3, .14, .5, .45, .04],         // poncho, ghillie suit, hunting jacket, rain shell, wool coat, thermal cloak, vest
  hat: [0, .12, .03, .11, .04, .2, .01, .03, .03], // beanie, cap, hood, wide brim, trapper hat, hard hat, bucket hat, cap
  f: [0, .04, .03, .05, .1, 0, 0, .01, .04, .05],
  sh: [0, -.04, .1, -.22],                         // trail runners, hiking boots, barefoot
  gl: [0, .05, .1, .03], sc: [0, .1], top: [.12, 0, .24, .03],
  /* a burning torch is a small fire (owner message 280). What it gives, in the same measure as coldRate: 1 is what an average
     person loses. In the hand all of it; to whoever stands right beside the one who holds it, and from one stuck in the ground or lying there, a share */
  torch: 3.2, beside: .4, lying: .8, flare: .5,
  calm: 1.08, snow: 1.3,                           // the weather of an ordinary winter night, and one with steady snow and wind
};
const warmWear = a => 1 + ['ol', 'hat', 'f', 'sh', 'gl', 'sc', 'top'].reduce((s, k) => s + (WARMTH[k][a[k] | 0] || 0), 0);
const warmBody = ap => { const {t, b} = bodyOf(ap), W = WARMTH; return (1 + (b > 0 ? W.heavy : W.thin) * b) * (1 + (t > 0 ? W.tall : W.small) * t) };
const warmPts = ap => 1 + WARMTH.pt * featOf(ap, 'wm');
/* how fast the cold gets into somebody: 1 an average person in still air, 0 or less never. x: the weather, wet clothes */
const coldRate = (ins, x = 1) => (x / ins - WARMTH.own) / (1 - WARMTH.own);
/* the minutes on the character screen; 99: all night, whatever the length, even while it snows */
const WARM_ALL = 99;
const warmMin = ins => { const r = coldRate(ins, WARMTH.calm); return coldRate(ins, WARMTH.snow) <= 0 ? WARM_ALL : r <= 0 ? WARM_ALL - 1 : min(WARM_ALL - 1, COLD.t / 60 / r) };
/* the line in heroStats (39-stats); ins goes with it, for the woods */
function warmStat(d, ap) {
  ap = ap || AP0; const a = ap.op ? wornAp(ap) : ap, p = warmPts(ap), b = p * warmBody(ap), ins = b * warmWear(a), M = [1, p, b, ins].map(warmMin);
  return {...d, base: M[0], feat: M[1] - M[0], body: M[2] - M[1], kit: M[3] - M[2], total: M[3], ins};
}
const insOf = e => heroStatsOf(e).warm.ins;
/* AI people going out on a winter night have dressed for it, most of them, and some are the kind that never gets cold */
function winterAp(ap, r = random) {
  const o = {...ap}, pk = a => a[floor(r() * a.length)];
  if (![2, 3, 5, 6].includes(o.ol) && r() < .75) o.ol = pk([3, 5, 5]);
  if (![1, 3, 5].includes(o.hat) && r() < .65) o.hat = pk([1, 1, 5]);
  if (o.gl != 2 && r() < .5) o.gl = 2; if (r() < .4) o.sc = 1; if (o.sh == 3) o.sh = 0; if (r() < .45) o.top = 2; if (o.sh == 0 && r() < .4) o.sh = 2;
  for (let n = pk([0, 0, 0, 1, 1, 2]); n > 0; n--) { const k = FEAT.map(f => f[0]).filter(k => k != 'wm').reduce((m, k) => o[k] >= o[m] ? k : m, 'sp'); o[k]--; o.wm = (o.wm || 0) + 1 }
  return cleanAp(o);
}
/* anybody made up by chance is dressed for the month that is set up */
const forMonth = ap => seaOf(SET.opt) == WINTER ? winterAp(ap) : ap;

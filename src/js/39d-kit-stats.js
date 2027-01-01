/* ===== The stats of what you carry and wear (owner message 108: no card says what a thing does, the stats show it) =====
   Everything a choice in the character screen changes in the woods has to show in a number, or nobody could find it out:
   in "Your stats" if it changes the person (what they wear), on the card of the thing itself if it is a number of the
   thing (in: 'thing'; a gun's range, how long a light lasts: 93c-thing-card), because a gun found in the woods is
   exactly as good as the one you start with. 39-stats has the body's numbers; here are the ones that come from things: how hard and how far you
   hit, what a gun does and holds, how long a light lasts and how far off it shows you, how you see in the dark, the heat decoy
   and bandaging. Each is read from the very number the game uses (40-sim, 39b-gear, 46c, 53-sense), never a copy.
   scripts/test-show-stats.mjs plays every option and fails when one that changes the game moves no stat. */
/* lo: less of it is better; top: a full bar (metres, minutes, seconds... as the unit says) */
const KIT_STATS = [
  {k: 'night', name: 'Night sight', unit: 'm', fmt: 0, top: 60},
  {k: 'hit', in: 'thing', name: 'Hit', unit: '', fmt: 0, top: 60},
  {k: 'far', in: 'thing', name: 'Reach', unit: 'm', fmt: 1, top: 4},
  {k: 'shot', in: 'thing', name: 'Gun hit', unit: '', fmt: 0, top: 300},
  {k: 'range', in: 'thing', name: 'Gun reach', unit: 'm', fmt: 0, top: 100},
  {k: 'mag', in: 'thing', name: 'Gun holds', unit: '', fmt: 0, top: 6},
  {k: 'from', in: 'thing', name: 'Light shows', unit: 'm', fmt: 0, top: 130, lo: 1},
  {k: 'glow', in: 'thing', name: 'Light lasts', unit: 'min', fmt: 1, top: 6},
  {k: 'lure', in: 'thing', name: 'Decoy lasts', unit: 'min', fmt: 1, top: 2},
  {k: 'ties', in: 'thing', name: 'Bandages', unit: '', fmt: 0, top: 6},
  {k: 'tie', in: 'thing', name: 'Bandage time', unit: 's', fmt: 1, top: 10, lo: 1},
];
STAT_DEF.push(...KIT_STATS);
/* how long tying off your own wound takes (40-sim useStep), and how many wounds each thing can dress: your belt and a
   sleeve one each, a tourniquet one, a first-aid kit every wound you have */
const TIE_T = {own: 8.5, tq: 4.5, med: 5.5}, TIES = {own: 2, tq: 1, med: 4};
/* what a swing with this (or with nothing) does to the creature, before strength; and how far a gun's shot counts */
const hitMon = k => MON_MELEE[k] ?? WPN[k].d;
const GUN_R = {revolver: 70, shotgun: 26, rifle: 900};
/* how far round a torch, and how far down a flashlight's beam, somebody can be made out by it (53-sense senseLight) */
const LIGHT_R = {torch: 12, flash: 32};
/* adds them to a person's stats (39-stats heroStats). kit: CARRY keys. The body counts here too: eyesight in how far you
   make someone out, strength in the blow, the length of the arms in how far it gets, careful hands in how long a bandage takes */
function kitStats(out, ap, kit) {
  const st = k => out[k].total / 100, eyes = st('sight'), str = st('strength'), arms = st('reach'), hands = st('hands');
  const put = (k, base, total) => { out[k] = {...KIT_STATS.find(d => d.k == k), base, feat: 0, body: 0, kit: total - base, total} };
  const has = k => kit.includes(k), sim = kit.map(k => CARRY_TO[k] || k);
  /* what the Attack button swings: a decoy is set down and a map opened instead, so with one in hand it is still your fists */
  const w = sim.find(k => WPN[k] && k != 'decoy' && k != 'tq' && k != 'map') || 'none', gun = GUNS[w], light = sim.find(k => LIGHTK[k]);
  put('night', nightReach(0), nightReach(has('nvg'), light, eyes));
  /* the blow: with a gun too, because you set out with it empty and swing it until you find something to load it with.
     What it does once it is loaded stands on lines of its own */
  put('hit', hitMon('none'), hitMon(w) * str);
  put('far', WPN.none.r, WPN[w].r * arms);
  put('shot', 0, gun ? MON_GUN[w] : 0);
  put('range', 0, gun ? GUN_R[w] : 0);
  put('mag', 0, gun ? gun.cap : 0);
  put('from', 0, light ? lightSeen(light) : 0);
  put('glow', 0, (light == 'torch' ? TORCH_T : light ? FLASH_T : 0) / 60);
  put('lure', 0, has('decoy') ? DECOY_T / 60 : 0);
  put('ties', TIES.own, TIES.own + (has('tq') ? TIES.tq : 0) + (has('med') ? TIES.med : 0));
  put('tie', TIE_T.own, (has('med') ? TIE_T.med : has('tq') ? TIE_T.tq : TIE_T.own) / hands);
}

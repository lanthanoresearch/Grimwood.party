// Owner requests: no player HUD at all; right item names in gameplay (a bat is a bat, not a stick); every physical
// thing has its own 3D picture (test-thing-pics); items differ in real stats (hockey mask protects more, bats and guns
// show their damage); and walking noise is a clear category where barefoot is quietest and weight matters.
// Node only. Usage: node scripts/build.mjs && node scripts/test-item-detail.mjs
import {bootNode} from './lib-node-game.mjs';
import {readFileSync, readdirSync} from 'node:fs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const g = await bootNode({bare: true}), E = g.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`));
const html = readFileSync('src/html/body.html', 'utf8');
ok(!/id="pst"/.test(html) && !/id="php"|id="pnp"|id="plh"/.test(html), 'no player HUD elements in the page');
const hudRefs = readdirSync('src/js').filter(f => f.endsWith('.js')).filter(f => /['"]#?pst['"]|\$\('pst'\)|pstS/.test(readFileSync('src/js/' + f, 'utf8')));
ok(!hudRefs.length, 'no player HUD code left' + (hudRefs.length ? ': ' + hudRefs.join(', ') : ''));
ok(/"#pst/.test(readFileSync('src/css/main.css', 'utf8')) === false, 'no player HUD styles left');
ok(!/id="noiseBox"/.test(html) && /id="stats"/.test(html) && /id="thS"/.test(html), 'the stats panel keeps only its walking-noise row (no extra section) and the thing card has a stats box');

const r = J(`(() => {
  const o = {};
  o.names = { bat: NAMES.bat, stick: NAMES.stick, knife: NAMES.knife, machete: NAMES.machete, spear: NAMES.spear, flaregun: NAMES.flaregun };
  o.apBat = APN.st[9]; o.wordBat = THWORD.st[9]; o.carryBat = CARRY.bat && CARRY.bat.name;
  o.cardBat = thingShown(wornAp(cleanAp({...AP0, st: 9})), 'held', 'st');
  o.monBat = monDieTxt('mb_bat'); o.monStick = monDieTxt('mb_stick');
  const card = (f, i, tab) => { const T = thingShown(wornAp(cleanAp({...AP0, [f]: i})), tab, f); return { n: T.n, stats: thingStats(T) } };
  o.bat = card('st', 9, 'held'); o.stick = card('st', 2, 'held'); o.axe = card('st', 14, 'held');
  o.revolver = card('hp', 1, 'held'); o.shotgun = card('hp', 2, 'held'); o.flaregun = card('bo', 1, 'belt');
  o.mask = card('f', 2, 'mask'); o.bandana = card('f', 1, 'mask'); o.helmet = card('sg', 2, 'head');
  o.barefoot = card('sh', 3, 'feet'); o.boots = card('sh', 0, 'feet');
  const noiseOfAp = ap => heroStats(wornAp(cleanAp({...AP0, ...ap})), []).by.noise.total;
  o.shoeNoise = [0, 1, 2, 3].map(i => noiseOfAp({ sh: i }));
  const kitNoise = kit => heroStats(cleanAp(AP0), kit).by.noise.total;
  o.kitNoise = { none: kitNoise(['none']), bat: kitNoise(['bat']), heavy: kitNoise(['bat', 'shotgun', 'axe']) };
  o.statName = STAT_DEF.find(d => d.k == 'noise').name;
  o.words = [70, 95, 120].map(v => noiseWord(v));
  o.guard = { mask: heroStats(wornAp(cleanAp({...AP0, f: 2})), []).by.guard.total, bandana: heroStats(wornAp(cleanAp({...AP0, f: 1})), []).by.guard.total };
  /* head gear grouping and compatibility */
  const HF = lookFields().find(f => f.k == 'hat'), FF = lookFields().find(f => f.k == 'f');
  o.headExtra = (HF.more || []).flatMap(([k, a]) => a.map(i => k + i));
  o.maskList = (FF.list || []);
  o.headTab = tabKeys('head');
  o.beanieThenBalaclava = cleanAp(putOn(cleanAp({...AP0, hat: 1}), 'f', 4));
  o.balaclavaThenBeanie = cleanAp(putOn(cleanAp({...AP0, f: 4}), 'hat', 1));
  o.offForHat = takesOff(cleanAp({...AP0, f: 4}), 'hat', 1);
  o.sackHelmet = cleanAp(putOn(cleanAp({...AP0, f: 9}), 'sg', 2));
  o.gogMask = cleanAp({...AP0, f: 3, fg: 1});
  o.gogBandana = null; o.gogBandana = cleanAp(putOn(cleanAp({...AP0, fg: 1}), 'f', 1));
  /* gas mask: more wind and slower to tire */
  const gas = heroStats(wornAp(cleanAp({...AP0, f: 3})), []).by, bare = heroStats(wornAp(cleanAp(AP0)), []).by;
  o.stam = { gas: gas.stamina.total, bare: bare.stamina.total, breath: wearOf(cleanAp({...AP0, f: 3})).breath, bareBreath: wearOf(cleanAp(AP0)).breath };
  o.gasCard = card('f', 3, 'head').stats;
  o.gasHead = thingShown(wornAp(cleanAp({...AP0, f: 3})), 'head', null).n;
  o.balaclavaHead = thingShown(wornAp(cleanAp({...AP0, f: 4})), 'head', null).n;
  /* giant coat renders with the other long coats */
  o.giantWear = wearOf(cleanAp({...AP0, ol: 8}));
  return o;
})()`);

ok(r.names.bat === 'bat' && r.names.stick === 'stick', 'a bat is called a bat and a stick is a stick');
ok(r.apBat === 'Bat' && r.wordBat === 'Bat' && r.carryBat === 'Bat' && r.cardBat.n === 'Bat', 'the bat is named Bat in the choices, the carry list and the card');
ok(/with (a )?bat$/.test(r.monBat) && !/stick/.test(r.monBat) && /with (a )?stick$/.test(r.monStick), 'a death by a bat says bat, not stick (' + r.monBat + ')');
ok(r.names.knife === 'hunting knife' && r.names.machete === 'machete' && r.names.spear === 'spear' && r.names.flaregun === 'flare gun', 'knife, machete, spear and flare gun have their right names');

const has = (card, label) => card.stats.find(s => s.l === label), val = (card, label) => (has(card, label) || {}).v;
ok(val(r.bat, 'Damage') === '28', 'the bat card shows its real damage (28): ' + JSON.stringify(r.bat.stats));
ok(+val(r.axe, 'Damage') > +val(r.bat, 'Damage') && +val(r.bat, 'Damage') > +val(r.stick, 'Damage'), 'a bat hits harder than a stick and softer than an axe');
ok(val(r.revolver, 'Shot damage') === '140' && val(r.revolver, 'Holds') === '6', 'the revolver card shows its gun damage and rounds: ' + JSON.stringify(r.revolver.stats));
ok(val(r.shotgun, 'Shot damage') === '260' && +val(r.shotgun, 'Shot damage') > +val(r.revolver, 'Shot damage'), 'the shotgun card shows its bigger gun damage');
ok(val(r.flaregun, 'Damage') === '6' && val(r.flaregun, 'Flares') === '3', 'the flare gun card shows its damage and flares');
ok(r.flaregun.stats.some(s => s.l === 'Weight'), 'the flare gun card shows its weight');
ok(val(r.bat, 'Weight') === '2.2 lb' && r.bat.stats.some(s => s.l === 'Walking noise'), 'the bat card shows weight and walking noise');
ok(r.mask.stats.some(s => s.l === 'Protection') && r.guard.mask > r.guard.bandana + 10, 'the hockey mask gives a little more protection than a bandana (' + r.guard.mask.toFixed(1) + '% vs ' + r.guard.bandana.toFixed(1) + '%)');
ok(r.helmet.stats.some(s => s.l === 'Protection') && r.mask.stats.some(s => s.l === 'Protection'), 'helmet and hockey mask show protection on their cards');
ok(/^−13%$/.test(val(r.barefoot, 'Walking noise') || ''), 'barefoot shows it is quieter than the baseline (' + val(r.barefoot, 'Walking noise') + ')');
ok(r.statName === 'Walking noise' && r.words.join() === 'Quiet,Steady,Loud', 'walking noise is its own named stat with clear words');
const sn = r.shoeNoise, minShoe = Math.min(...sn);
ok(sn[3] === minShoe && sn[3] < sn[0] && sn[3] < sn[1] && sn[3] < sn[2], 'barefoot is the quietest of all footwear (' + sn.map(v => v.toFixed(1)).join(' / ') + ')');
ok(r.kitNoise.heavy > r.kitNoise.bat && r.kitNoise.bat > r.kitNoise.none, 'a heavier load is louder (' + JSON.stringify(r.kitNoise) + ')');
ok(r.guard.mask > 10, 'hockey mask protection is stronger than before (12%+)');
ok(r.headExtra.join() === 'f2,f3,f4,f9' && !r.maskList.some(i => [2,3,4,9].includes(i)), 'hockey mask, gas mask, balaclava and sack are in the Head tab, not the Mask tab');
ok(r.headTab.includes('f') && r.headTab.includes('hat'), 'the Head tab edits the whole-head masks too');
ok(!r.beanieThenBalaclava.hat && r.beanieThenBalaclava.f === 4 && r.balaclavaThenBeanie.hat === 1 && !r.balaclavaThenBeanie.f, 'a beanie and a balaclava/sack/hockey/gas mask never go together');
ok(r.offForHat && r.offForHat[0] === 'f' && r.offForHat[1] === 4, 'picking a beanie over a balaclava says which thing it does not work with');
ok(r.sackHelmet.f === 0 && r.sackHelmet.sg === 2, 'the sack still does not go under a helmet');
ok(r.gogMask.f === 0 && r.gogMask.fg === 1 && r.gogBandana.f === 1 && r.gogBandana.fg === 0, 'goggles clash with a gas mask (owner message 471) and with a bandana');
ok(r.stam.gas > r.stam.bare + 5 && r.stam.breath < r.stam.bareBreath, 'the gas mask gives more stamina and slower breathing (' + r.stam.gas.toFixed(0) + ' vs ' + r.stam.bare.toFixed(0) + ')');
ok(r.gasCard.some(s => s.l === 'Stamina') && r.gasHead === 'Gas mask' && r.balaclavaHead === 'Balaclava', 'the gas mask card shows its stamina and the head tab shows the mask on the card');
ok(r.giantWear && r.giantWear.stam === 1 && r.giantWear.breath === 1, 'the giant coat has its own coat stats');
await g.close(); if (g.errs && g.errs.length) { console.log('errors:', g.errs.slice(0, 3)); fails++ }
console.log(fails ? `${fails} failed` : 'item detail ok'); process.exit(fails ? 1 : 0);

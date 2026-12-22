// Monster life and damage (owner msg 93): Normal monster around 700 life, Weak/Tough/Ridiculous from game setup,
// hands do almost nothing, a stick very little, heavy tools real harm, guns a ton. Node only (no browser).
// Usage: node scripts/test-monster-life.mjs
import {nodeNight} from './lib-node-sim.mjs';
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };
const lives = [];
for (const t of [0, 1, 2, 3]) {
  const N = nodeNight({role: 'h', pre: `SET.max=2;SET.mon=1;SET.opt={...SET.opt,tough:${t}}`, seed: 7});
  lives.push(N.E(`monsters()[0].maxLife`));
  if (t == 1) {
    const r = N.E(`(()=>{const m=monsters()[0],h=hunters()[0],out={};m.ai=null;
      const one=(k)=>{m.life=m.maxLife;m.state='ok';m.hitT=-99;h.tool=k=='none'?null:{k,id:9e6};h.lt=null;const L=m.life;const W=WPN[k];
        hurtMon(m,(MON_MELEE[k]??W.d)*strOf(h),h,k);return L-m.life};
      for(const k of ['none','stick','bar','fork','axe'])out[k]=one(k);
      m.life=m.maxLife;const L=m.life;hurtMon(m,260,h,'shotgun');out.shotgun=L-m.life;m.life=m.maxLife;m.state='ok';hurtMon(m,140,h,'revolver');out.revolver=L-m.life;
      return out})()`);
    console.log('  damage per hit on Normal:', JSON.stringify(r));
    check(r.none < 4, 'bare hands do almost nothing');
    check(r.stick < 10, 'a stick does very little');
    check(r.axe > 30 && r.axe < 80, 'an axe does real harm');
    check(r.shotgun >= 200, 'a close shotgun blast does a ton');
    check(r.revolver >= 100, 'a revolver shot does a lot');
    check(Math.ceil(lives[1] / r.shotgun) <= 4 && Math.ceil(lives[1] / r.revolver) <= 6, 'a full revolver or a few shotgun blasts can kill a Normal monster');
  }
}
console.log('  life by toughness (Weak, Normal, Tough, Ridiculous):', lives.join(', '));
check(lives[1] >= 600 && lives[1] <= 820, 'Normal monster life is about 600-800 (with the small group bonus)');
check(lives[0] < lives[1] && lives[1] < lives[2] && lives[2] < lives[3], 'toughness setting changes life in order');
console.log(fails ? `FAIL: ${fails}` : 'all ok'); process.exit(fails ? 1 : 0);

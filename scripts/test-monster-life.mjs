// Monster life and damage (owner msg 93): Normal monster around 700 life, Weak/Tough/Ridiculous from game setup,
// hands do almost nothing, a stick very little, heavy tools real harm, guns a ton. Node only (no browser).
// Usage: node scripts/test-monster-life.mjs
import {nodeNight} from './lib-node-sim.mjs';
/* the kinds differ in life (39b-monsters): everything here is held against the Beast's */
const lf = {p: .8, s: 850 / 700, f: 450 / 700}[process.env.MK] || 1;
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
    check(Math.ceil(lives[1] / lf / r.shotgun) <= 4 && Math.ceil(lives[1] / lf / r.revolver) <= 6, 'a full revolver or a few shotgun blasts can kill a Normal monster');
    /* the same spread for things thrown at it and for blows from in its hands (40-sim MON_THROW, struggle); guns
       fired for real (fire(), aimed at its body from 6 m) and point blank from in its hands */
    const x = N.E(`(()=>{const m=monsters()[0],h=hunters()[0],out={};m.ai=null;h.ai=null;
      const reset=()=>{m.life=m.maxLife;setState(m,'ok');m.anim=null;m.hitT=-99;m.gang={};m.vic=null};
      for(const k of ['stick','rock','bar','axe']){reset();const L=m.life;hurtMon(m,MON_THROW[k],h,'throw');out['thrown '+k]=+(L-m.life).toFixed(1)}
      /* fired for real: stand 6 m in front of it and aim at its chest */
      for(const k of ['revolver','shotgun']){reset();h.state='ok';h.pos=add(m.pos,[0,0,6]);h.pos[1]=m.pos[1];h.look=PI;h.yaw=PI;h.pitch=atan2(1.9-1.45,6);h.lt=null;h.tool={id:9e6+1,k,ammo:2};refreshHold(h);const L=m.life;fire(h);out['fired '+k]=+(L-m.life).toFixed(1)}
      /* from in its hands: a stick to the face, then a revolver */
      for(const k of ['stick','revolver']){reset();h.tool={id:9e6+2,k,ammo:k=='revolver'?6:undefined};h.lt=null;refreshHold(h);setState(m,'hold');m.vic=h.id;h.by=m.id;setState(h,'held');h.swc=0;h.sc=0;const L=m.life;struggle(h,{...IDLE,atk:1},1/30);out['in its hands '+k]=+(L-m.life).toFixed(1);m.vic=null;h.by=null;setState(h,'ok');setState(m,'ok')}
      out.worldRevolvers=G.items.filter(i=>i.k=='revolver').map(i=>i.ammo);
      return out})()`);
    console.log('  thrown, fired, from in its hands:', JSON.stringify(x));
    check(x['thrown stick'] <= r.stick && x['thrown rock'] < r.bar && x['thrown bar'] < r.bar && x['thrown axe'] < r.axe, 'a thrown thing does no more than the same thing swung (a thrown stick is still very little)');
    check(x['fired revolver'] >= 100 && x['fired shotgun'] >= 200, 'guns fired at it do a ton (the real shot, not a number in a test)');
    check(x['in its hands stick'] < 6 && x['in its hands revolver'] >= r.revolver, 'from in its hands a stick does very little, a gun as much as ever');
    check(!x.worldRevolvers.length || x.worldRevolvers.every(a => a == 6), 'revolvers lying in the woods hold 6 rounds (owner message 83)');
    /* it heals, but slowly and only when left alone: wounds from one fight are still there for the next one */
    const h_ = N.E(`(()=>{const m=monsters()[0],h=hunters()[0];m.ai=null;h.ai=null;h.pos=add(m.pos,[200,0,0]);h.pos[1]=terrainH(h.pos[0],h.pos[2]);
      m.life=m.maxLife;setState(m,'ok');m.anim=null;m.hitT=-99;m.gang={};const M=m.maxLife,at={};let t=0;
      const run=s=>{for(let i=0;i<s*20;i++){T0+=.05;G.t+=.05;monRegen(m,.05)}t+=s};
      hurtMon(m,${300 * lf},h,'shotgun');at.hit=m.life;run(20);at.s20=m.life;run(40);at.s60=m.life;
      /* a second fight a minute later: 300 more */hurtMon(m,${300 * lf},h,'shotgun');at.second=m.life;run(240);at.s300=m.life;return {M,...at}})()`);
    console.log('  healing (alone, nobody near):', JSON.stringify(h_));
    check(h_.s20 == h_.hit, 'no healing for the first 20 s after a wound');
    check(h_.s60 < h_.M - 150 * lf, 'a minute after a 300 wound it is still badly hurt (the next fight starts from there)');
    check(h_.second < h_.M - 450 * lf, 'two fights a minute apart add up');
    check(h_.s300 >= h_.M - .5, 'left alone long enough it fills all the way back up (owner message 64)');
  }
}
console.log('  life by toughness (Weak, Normal, Tough, Ridiculous):', lives.join(', '));
check(lives[1] >= 600 * lf && lives[1] <= 820 * lf, `Normal monster life is about ${600 * lf}-${800 * lf} (with the small group bonus)`);
check(lives[0] < lives[1] && lives[1] < lives[2] && lives[2] < lives[3], 'toughness setting changes life in order');
console.log(fails ? `FAIL: ${fails}` : 'all ok'); process.exit(fails ? 1 : 0);

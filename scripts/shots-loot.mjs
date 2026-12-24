// Pictures of what lies about (src/js/39c-loot.js): inside a farmhouse, a cabin and a barn, at a wreck, a camp and a lamp, out in the
// forest, at Normal and at A lot. Usage: node scripts/shots-loot.mjs [out] [levels=2,4] [places=house,cabin,barn,wreck,camp,lamp,wild] [night]
// PX=840 a bigger picture; CLOSE=12 looks at that many things at each place from close by instead
import {boot} from './lib-gp.mjs';
const [, , out = '.shots-loot', lvs = '2,4', places = 'house,cabin,barn,wreck,camp,lamp,wild', night] = process.argv;
const round_ = Math.round, CLOSE = +(process.env.CLOSE || 0);
const g = await boot({out, w: +(process.env.PX || 420), h: round_(+(process.env.PX || 420) / 1.4), day: !night, quality: 'low', seed: 11, pre: `SET.max=2;SET.mon=1;SET.fill=false;SET.opt={...SET.opt,nb:3,map:1,...Object.fromEntries(['nw','na','nm','ng','nl'].map(k=>[k,${+lvs.split(',')[0]}]))}`}), {E} = g;
await E(`{const m=G.ents.find(e=>e.mon);m.ai=null;m.pos=[800,terrainH(800,0),0];G.me.stun=0}0`);
const V = {   /* eye (side, height, forward) and what it looks at, in the building's own frame */
  house: [[[1.2, 1.7, 4.3], [-3.2, .8, 1.2]], [[-3.0, 1.75, 1.1], [3.2, .7, 2.9]], [[.1, 1.7, -4.4], [-3.0, .5, -2.4]], [[3.2, 1.7, -4.4], [1.2, .7, -1.2]], [[-.3, 1.7, 9.6], [.2, .8, 4.9]]],
  cabin: [[[.1, 1.7, 2.9], [-1.4, .5, -1.8]], [[-.2, 1.7, 2.6], [1.9, .5, -1.6]], [[.3, 1.7, -2.9], [.1, .4, 2.6]]],
  barn: [[[0, 1.8, 6.0], [2.7, .4, -3.4]], [[1.2, 1.8, 3.5], [-3.6, .5, -3.4]], [[.6, 1.8, -5.6], [-3.8, .5, 4.0]], [[-1, 1.8, -5.2], [4.2, .5, 3.4]]],
  wreck: [[[3.4, 1.8, 2.6], [0, .7, -.2]], [[-2.8, 1.8, -3.4], [.2, .7, 0]]], camp: [[[1.2, 1.8, 5.2], [2.4, .2, .6]], [[.4, 1.1, 3.6], [0, .1, -.4]]], lamp: [[[3.6, 1.8, 3.4], [.4, .2, .2]], [[-2.4, 1.8, 2.6], [1.0, .2, .2]]],
};
for (const lv of lvs.split(',')) {
  await E(`{const o={...G.setup.opt,nw:${lv},na:${lv},nm:${lv},ng:${lv},nl:${lv}};ITEMS=[...LOOT_B];itemsFor(o);G.items=ITEMS;}0`);
  for (const t of places.split(',')) {
    if (t == 'wild') {
      const n = await E(`(()=>{window.__w=G.items.filter(i=>i.id>LOOT_ID&&!structAt(i.p[0],i.p[2])&&!propsAt(i.p[0],i.p[2]).length&&hypot(i.p[0],i.p[2])<450).slice(0,4);return __w.length})()`);
      for (let i = 0; i < n; i++) { await E(`(()=>{const it=__w[${i}],a=(()=>{let b=0,bs=-1;for(let k=0;k<16;k++){const a=k/16*TAU,v=sweep(add(it.p,[0,.3,0]),[it.p[0]+sin(a)*2.6,it.p[1]+1.5,it.p[2]+cos(a)*2.6],.15);if(v>bs){bs=v;b=a}}return b})();const e=G.me;e.pos=[it.p[0]+sin(a)*5,0,it.p[2]+cos(a)*5];e.pos[1]=surf(e.pos[0],e.pos[2],500);const c=[it.p[0]+sin(a)*2.6,it.p[1]+1.5,it.p[2]+cos(a)*2.6],D=norm(sub(it.p,c));CAMV.force=[c,D,.95];return 0})()`); await g.tick(3); console.log(await E(`__w[${i}].k+' '+__w[${i}].p.map(v=>v.toFixed(1))`)); await g.shot(`${t}-${lv}-${i}`) }
      continue;
    }
    if (CLOSE) {
      /* the eye over the thing, on the side where there is most room, as somebody would bend over it */
      const n = await E(`(()=>{const r=REGL.filter(r=>r.t=='${t}'&&rimDist(r.x,r.z)<-40).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],s=toW(r,0,16);G.me.pos=[s[0],surf(s[0],s[1],500),s[1]];window.__c=G.items.filter(i=>i.id>LOOT_ID&&hypot(i.p[0]-r.x,i.p[2]-r.z)<r.R).slice(0,${CLOSE}).map(i=>{let b=null,bs=-1;for(let k=0;k<16;k++){const a=k/16*TAU,q=[i.p[0]+sin(a)*1.25,i.p[1]+.75,i.p[2]+cos(a)*1.25],v=sweep(add(i.p,[0,.25,0]),q,.12);if(v>bs){bs=v;b=q}}return[i,b,i.k+' '+toLoc(r,i.p[0],i.p[2]).map(v=>v.toFixed(2))+' y '+(i.p[1]-r.h).toFixed(2)+' room '+bs.toFixed(1)]});return __c.length})()`);
      for (let i = 0; i < n; i++) { console.log(t, lv, i, await E(`(()=>{const[it,c,s]=__c[${i}];CAMV.force=[c,norm(sub(it.p,c)),.9];return s})()`)); await g.tick(i ? 2 : 6); await g.shot(`${t}-${lv}-c${i}`) }
      continue;
    }
    for (const [i, [c, q]] of V[t].entries()) {
      const s = await E(`(()=>{const r=REGL.filter(r=>r.t=='${t}'&&rimDist(r.x,r.z)<-40).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];if(!r)return'none';const P=v=>{const w=toW(r,v[0],v[2]);return[w[0],r.h+v[1],w[1]]},c=P([${c}]),D=norm(sub(P([${q}]),c)),e=G.me,s=toW(r,0,16);e.pos=[s[0],surf(s[0],s[1],500),s[1]];CAMV.force=[c,D,1.15];return G.items.filter(i=>hypot(i.p[0]-r.x,i.p[2]-r.z)<r.R).map(i=>i.k+' '+toLoc(r,i.p[0],i.p[2]).map(v=>v.toFixed(1))+' '+(i.p[1]-r.h).toFixed(2)).join(' | ')})()`);
      await g.tick(i ? 2 : 6); if (!i) console.log(t, lv, s); await g.shot(`${t}-${lv}-${i}`);
    }
  }
}
await g.close(); process.exit(process.exitCode || 0);

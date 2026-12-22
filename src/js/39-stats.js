/* ===== Stats: one place that turns a person's feats and what they carry into numbers =====
   The simulation (40-sim) and the character screen (90-menu-ui) both read from here, so what the
   menu shows is exactly what happens in the woods.
   Feats are points you ADD on top of a base: ap[k] is 0..5, 2 is "average", so the bonus is ap[k]-2.
   Each stat: {k, name, unit, base, feat, kit, total} so the UI can show base + your points + your kit. */
const STAT_DEF=[
 {k:'speed',name:'Run speed',unit:'m/s',feat:'sp',fmt:1},
 {k:'stamina',name:'Stamina',unit:'%',feat:'sta',fmt:0},
 {k:'health',name:'Toughness',unit:'%',feat:'tg',fmt:0},
 {k:'strength',name:'Strength',unit:'%',feat:'str',fmt:0},
 {k:'sight',name:'Eyesight',unit:'%',feat:'ey',fmt:0},
 {k:'footing',name:'Footing',unit:'%',feat:'ft',fmt:0},
 {k:'noise',name:'Noise',unit:'%',feat:null,fmt:0},
 /* what you wear (39b-gear): how easy you are to see, how bright in heat sight, and the chance a bite is turned aside */
 {k:'seen',name:'Easy to see',unit:'%',feat:null,fmt:0},
 {k:'heat',name:'Heat you give off',unit:'%',feat:null,fmt:0},
 {k:'guard',name:'Protection',unit:'%',feat:null,fmt:0},
];
/* what carrying a thing does to you. mass in kg; spd/sta are multipliers; noise adds to how far you are heard */
const CARRY={
 none:{name:'Nothing',mass:0,spd:1.14,sta:1,noise:0},
 torch:{name:'Torch',mass:.9,spd:1,sta:1,noise:.05,light:1},
 stick:{name:'Stick',mass:.8,spd:1,sta:1,noise:0},
 rock:{name:'Rock',mass:1.6,spd:.98,sta:.97,noise:0},
 flashlight:{name:'Flashlight',mass:.4,spd:1,sta:1,noise:0,light:1},
 lamp:{name:'Lantern',mass:1.2,spd:.99,sta:1,noise:.05,light:1},
 axe:{name:'Axe',mass:1.8,spd:.97,sta:.96,noise:.05},
 club:{name:'Bat',mass:1.0,spd:.99,sta:.99,noise:0},
 revolver:{name:'Revolver',mass:1.1,spd:.99,sta:1,noise:0},
 shotgun:{name:'Shotgun',mass:3.4,spd:.93,sta:.92,noise:.08},
 boulder:{name:'Boulder',mass:30,spd:.45,sta:.6,noise:.2},
 fork:{name:'Pitchfork',mass:2.2,spd:.97,sta:.95,noise:.03},
 bar:{name:'Crowbar',mass:1.5,spd:.99,sta:.98,noise:0},
 tq:{name:'Tourniquet',mass:.1,spd:1,sta:1,noise:0},
 med:{name:'First-aid kit',mass:.5,spd:1,sta:1,noise:0},
 decoy:{name:'Heat decoy',mass:.7,spd:1,sta:1,noise:0},
 nvg:{name:'Night vision goggles',mass:.6,spd:1,sta:1,noise:0},
 helm:{name:'Helmet',mass:1.1,spd:.995,sta:.99,noise:0},
};
/* item kinds in the simulation that go by another name here */
const CARRY_OF={flash:'flashlight'};
/* the start-kit choice in the character screen (APN.st order) */
const START_KIT=['torch','none','stick','rock','flashlight','revolver','shotgun','decoy'];
const featOf=(ap,k)=>((ap||AP0)[k]??2)-2;
/* Body size (balance.md): height ap.h (.92..1.08) and build ap.b (-1 lean .. 1 thick) shape the stats a little, never
   more than about 8% at the slider ends and nothing at the middle, so no shape is a trap.
   Thicker: stronger and tougher, harder to knock down, but a little slower, heavier on the stamina and louder.
   Taller: a longer stride (a little faster), sees a little further over the grass, but a little less sure-footed
   and a little less strong than the same build shorter. Shorter and lighter: nimbler and quieter, less strong.
   Returned as multipliers per stat (1 = no change). */
const bodyOf=ap=>({t:clamp((((ap||AP0).h??1)-1)/.08,-1,1),b:clamp((ap||AP0).b??0,-1,1)});
function bodyMul(ap){const{t,b}=bodyOf(ap),c=x=>clamp(x,.92,1.08)/* both sliders at their ends still stay within 8% */;return{
 speed:c(1+.04*t-.045*b),
 stamina:c(1-.05*b+.01*t),
 health:c(1+.05*b+.01*t),
 strength:c(1+.075*b-.035*t),
 sight:c(1+.03*t),
 footing:c(1-.065*t+.02*b),
 noise:c(1+.04*t+.045*b)}}
/* kit: array of CARRY keys being carried (hands + belt). Returns {list:[stat...], by:{k:stat}}.
   Each stat: base (an average person), feat (what the feats add), body (what height and build add), kit (what is carried and worn), total */
function heroStats(ap,kit=[],bare){
 const ks=kit.length?kit:['none'],held=ks.filter(k=>k!='none'),c=[...(!held.length||ks.includes('none')?[CARRY.none]:[]),...held.map(k=>CARRY[k]||CARRY.stick)];
 const spdK=c.reduce((m,x)=>m*x.spd,1),staK=c.reduce((m,x)=>m*x.sta,1),noiseK=c.reduce((s,x)=>s+x.noise,0);
 const f=k=>featOf(ap,k),out={},B=bodyMul(ap);
 /* K: what the kit and the clothes make of the number with feats and body */
 const mk=(d,base,withFeat,K)=>{const withBody=withFeat*(B[d.k]??1),total=K(withBody);return{...d,base,feat:withFeat-base,body:withBody-withFeat,kit:total-withBody,total}};
 /* clothes and shoes (39b-gear wearOf); bare: as if in the base shirt and trousers (the character screen splits kit from clothes) */
 const W=bare?{spd:1,foot:1,noise:0,see:1,heatAll:1,head:0,neck:0}:wearOf(ap||AP0),hm=kit.includes('helm');
 const run0=5.5;out.speed=mk(STAT_DEF[0],run0,run0*(1+f('sp')*.017),x=>x*spdK*W.spd);
 const en0=100;out.stamina=mk(STAT_DEF[1],en0,en0*(1+f('sta')*.07),x=>x*staK);
 out.health=mk(STAT_DEF[2],100,100*(1+f('tg')*.065),x=>x);
 out.strength=mk(STAT_DEF[3],100,100*(1+f('str')*.055),x=>x);
 out.sight=mk(STAT_DEF[4],100,100*(1+f('ey')*.08),x=>x);
 out.footing=mk(STAT_DEF[5],100,100*(1+f('ft')*.07),x=>x*W.foot);
 out.noise=mk(STAT_DEF[6],100,100,x=>x*max(.5,1+noiseK+W.noise));
 out.seen=mk(STAT_DEF[7],100,100,x=>x*W.see*(c.some(q=>q.light)?1.05:1));
 out.heat=mk(STAT_DEF[8],100,100,x=>x*W.heatAll);
 /* the chance a killing bite at the head is turned aside, exactly as the creature's finish rolls it (39b biteGuard, 46c scarfSave) */out.guard=mk(STAT_DEF[9],0,0,()=>100*(bare?(hm?HELM_SAVE:0):biteGuard(ap,1,hm)));
 return{list:STAT_DEF.map(d=>out[d.k]),by:out};
}
/* what a person in the woods is carrying, as CARRY keys */
const kitOfEnt=e=>{const k=e.tool||e.lt?[]:['none'];for(const s of['tool','lt','nvg','helm','back'])if(e[s]&&e[s].k)k.push(CARRY_OF[e[s].k]||e[s].k);return k};
/* the stats of a person as they are right now (cached until their feats or kit change) */
function heroStatsOf(e){const kit=kitOfEnt(e),key=kit.join()+'|'+(e.ap?FEAT.map(f=>e.ap[f[0]]).join()+'|'+e.ap.h+'|'+e.ap.b+'|'+wearKey(e.ap):'');if(e._hsk!==key){e._hsk=key;e._hs=heroStats(e.ap,kit).by}return e._hs}
/* the monster has every stat at the top, without limits: endless stamina and night sight, the fastest and the strongest */
const MONSTER_STATS={stamina:Infinity,nightSight:Infinity,speedMul:1,allMax:true,life:700,run:8.6,walk:2.35,strength:1.6,footing:1.1};

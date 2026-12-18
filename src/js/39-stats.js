/* ===== Stats: one place that turns a person's feats and what they carry into numbers =====
   The simulation (40-sim) and the character screen (90-menu-ui) both read from here, so what the
   menu shows is exactly what happens in the woods.
   Feats are points you ADD on top of a base: ap[k] is 0..5, 2 is "average", so the bonus is ap[k]-2.
   Each stat: {k, name, unit, base, feat, kit, total} so the UI can show base + your points + your kit. */
const STAT_DEF=[
 {k:'speed',name:'Run speed',unit:'m/s',feat:'sp',fmt:1},
 {k:'stamina',name:'Stamina',unit:'',feat:'sta',fmt:0},
 {k:'health',name:'Toughness',unit:'',feat:'tg',fmt:0},
 {k:'strength',name:'Strength',unit:'%',feat:'str',fmt:0},
 {k:'sight',name:'Eyesight',unit:'%',feat:'ey',fmt:0},
 {k:'footing',name:'Footing',unit:'%',feat:'ft',fmt:0},
 {k:'noise',name:'Noise',unit:'%',feat:null,fmt:0},
 {k:'heat',name:'Heat signature',unit:'%',feat:null,fmt:0},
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
 nvg:{name:'Night vision goggles',mass:.6,spd:1,sta:1,noise:0},
 helm:{name:'Helmet',mass:1.1,spd:.995,sta:.99,noise:0},
};
/* item kinds in the simulation that go by another name here */
const CARRY_OF={flash:'flashlight'};
/* the start-kit choice in the character screen (APN.st order) */
const START_KIT=['torch','none','stick','rock'];
const featOf=(ap,k)=>((ap||AP0)[k]??2)-2;
/* kit: array of CARRY keys being carried (hands + belt). Returns {list:[stat...], by:{k:stat}} */
function heroStats(ap,kit=[]){
 const ks=kit.length?kit:['none'],held=ks.filter(k=>k!='none'),c=[...(!held.length||ks.includes('none')?[CARRY.none]:[]),...held.map(k=>CARRY[k]||CARRY.stick)];
 /* an outfit worn over everything (ghillie suit, thermal poncho: 16w-wear.js) counts like kit */
 if(typeof OUTFIT_STATS!='undefined'&&ap&&OUTFIT_STATS[ap.ov|0])c.push(OUTFIT_STATS[ap.ov|0]);
 const spdK=c.reduce((m,x)=>m*x.spd,1),staK=c.reduce((m,x)=>m*x.sta,1),noiseK=c.reduce((s,x)=>s+x.noise,0);
 const f=k=>featOf(ap,k),out={};
 const mk=(d,base,withFeat,withKit)=>({...d,base,feat:withFeat-base,kit:withKit-withFeat,total:withKit});
 const run0=5.5;out.speed=mk(STAT_DEF[0],run0,run0*(1+f('sp')*.017),run0*(1+f('sp')*.017)*spdK);
 const en0=100;out.stamina=mk(STAT_DEF[1],en0,en0*(1+f('sta')*.07),en0*(1+f('sta')*.07)*staK);
 out.health=mk(STAT_DEF[2],100,100*(1+f('tg')*.065),100*(1+f('tg')*.065));
 out.strength=mk(STAT_DEF[3],100,100*(1+f('str')*.055),100*(1+f('str')*.055));
 out.sight=mk(STAT_DEF[4],100,100*(1+f('ey')*.08),100*(1+f('ey')*.08));
 out.footing=mk(STAT_DEF[5],100,100*(1+f('ft')*.07),100*(1+f('ft')*.07));
 out.noise=mk(STAT_DEF[6],100,100,100*(1+noiseK));
 const ht=typeof heatPct=='function'?heatPct({...(ap||AP0),ov:0}):100,ht2=typeof heatPct=='function'?heatPct(ap||AP0):100;out.heat=mk(STAT_DEF[7],ht,ht,ht2);
 return{list:STAT_DEF.map(d=>out[d.k]),by:out};
}
/* what a person in the woods is carrying, as CARRY keys */
const kitOfEnt=e=>{const k=e.tool||e.lt?[]:['none'];for(const s of['tool','lt','nvg','helm'])if(e[s]&&e[s].k)k.push(CARRY_OF[e[s].k]||e[s].k);return k};
/* the stats of a person as they are right now (cached until their feats or kit change) */
function heroStatsOf(e){const kit=kitOfEnt(e),key=kit.join()+'|'+(e.ap?FEAT.map(f=>e.ap[f[0]]).join()+'|'+(e.ap.ov|0):'');if(e._hsk!==key){e._hsk=key;e._hs=heroStats(e.ap,kit).by}return e._hs}
/* the monster has every stat at the top, without limits: endless stamina and night sight, the fastest and the strongest */
const MONSTER_STATS={stamina:Infinity,nightSight:Infinity,speedMul:1,allMax:true,life:900,run:8.6,walk:2.35,strength:1.6,footing:1.1};

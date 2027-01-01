/* ===== Stats: one place that turns a person's feats and what they carry into numbers =====
   The simulation (40-sim) and the character screen (90-menu-ui) both read from here, so what the
   menu shows is exactly what happens in the woods.
   Feats are points you ADD on top of a base: ap[k] is 0..5, 2 is "average" (0 in Warmth: 10 featMid), so the bonus is ap[k]-2.
   Each stat: {k, name, unit, base, feat, kit, total}. The ones that come from things you carry are in 39d-kit-stats. */
const STAT_DEF=[
 /* the body and the head. in: a number the woods use that is not on the panel, because another line shows what comes of
    it in a unit people know (39d-kit-stats): eyesight in Night sight; 'thing' is a number of what you hold or carry, which the
    card of that thing shows and never you (93c-thing-card) */
 {k:'speed',name:'Run speed',unit:'m/s',feat:'sp',fmt:1},
 {k:'stamina',name:'Stamina',unit:'%',feat:'sta',fmt:0},
 {k:'health',name:'Toughness',unit:'%',feat:'tg',fmt:0},
 {k:'strength',name:'Strength',unit:'%',feat:'str',fmt:0},
 {k:'sight',name:'Eyesight',unit:'%',feat:'ey',fmt:0,in:'night'},
 {k:'footing',name:'Footing',unit:'%',feat:'ft',fmt:0},
 /* how long you stand still out in a winter night until you are chilled through (39w, 55e) */
 {k:'warm',name:'Winter warmth',unit:'min',feat:null,fmt:0},
 /* Wits: how far off you hear the creature, how steady you stay when scared, how quick your hands are at careful work */
 {k:'hearing',name:'Hearing',unit:'%',feat:null,fmt:0},
 {k:'calm',name:'Nerve',unit:'%',feat:null,fmt:0},
 {k:'hands',name:'Hand speed',unit:'%',feat:null,fmt:0},
 {k:'reach',name:'Arm reach',unit:'%',feat:null,fmt:0},
 /* how well bushes, grass, logs and rocks cover a body of your size */
 {k:'hide',name:'Hiding',unit:'%',feat:null,fmt:0},
 {k:'noise',name:'Walking noise',unit:'%',feat:null,fmt:0},
 /* the body and what you wear (39b-gear): how easy you are to see, how bright in heat sight, and what it keeps from you: claws, sharp ground, a bite to the head */
 {k:'seen',name:'Easy to see',unit:'%',feat:null,fmt:0},
 {k:'heat',name:'Body heat',unit:'%',feat:null,fmt:0},
 {k:'guard',name:'Protection',unit:'%',feat:null,fmt:0},
];
const DEF=Object.fromEntries(STAT_DEF.map(d=>[d.k,d]));
/* what one feat point is worth (2 is average, so a feat runs from two below to three above) */
/* (sta: a table, because the points above average have to be felt: 11 seconds of running for the average person, 14, 18 and 21 with one, two and three points more. Owner message 222) */
const STA_PT=[.84,.92,1,1.3,1.6,1.9];
const FEAT_K={sp:.022,tg:.075,str:.07,ey:.09,ft:.08};
/* every kilo beside the heaviest thing you carry, wherever it hangs, takes this much of your run (owner message 327: the more you carry
   the slower you are, about a quarter with everything; strong people less) */
const LOADK=.023;
/* what carrying a thing does to you. mass in kg; spd/sta are multipliers; noise adds to how far you are heard */
const CARRY={
 none:{name:'Nothing',mass:0,spd:1.14,sta:1,noise:0},
 /* hands full of nothing in particular: what the character screen shows a person with, apart from the thing they hold */
 you:{name:'',mass:0,spd:1,sta:1,noise:0},
 torch:{name:'Torch',mass:.9,spd:1,sta:1,noise:.05,light:1},
 stick:{name:'Stick',mass:.8,spd:1,sta:1,noise:0},
 rock:{name:'Rock',mass:1.6,spd:.98,sta:.97,noise:0},
 flashlight:{name:'Flashlight',mass:.4,spd:1,sta:1,noise:0,light:1},
 lamp:{name:'Lantern',mass:1.2,spd:.99,sta:1,noise:.05,light:1},
 axe:{name:'Axe',mass:1.8,spd:.97,sta:.96,noise:.05},
 club:{name:'Bat',mass:1.0,spd:.99,sta:.99,noise:0},
 revolver:{name:'Revolver',mass:1.1,spd:.99,sta:1,noise:0},
 shotgun:{name:'Shotgun',mass:3.4,spd:.93,sta:.92,noise:.08},
 rifle:{name:'Marksman rifle',mass:3.6,spd:.93,sta:.92,noise:.08},
 boulder:{name:'Boulder',mass:30,spd:.45,sta:.6,noise:.2},
 fork:{name:'Pitchfork',mass:2.2,spd:.97,sta:.95,noise:.03},
 bar:{name:'Crowbar',mass:1.5,spd:.99,sta:.98,noise:0},
 tq:{name:'Tourniquet',mass:.1,spd:1,sta:1,noise:0},
 med:{name:'First-aid kit',mass:.5,spd:1,sta:1,noise:0},
 fkit:{name:'Fire kit',mass:.2,spd:1,sta:1,noise:0},
 walkie:{name:'Walkie-talkie',mass:.3,spd:1,sta:1,noise:0},
 decoy:{name:'Heat decoy',mass:.7,spd:1,sta:1,noise:0},
 map:{name:'Map of the area',mass:.1,spd:1.12,sta:1,noise:0},/* (as light as empty hands, and only when it is all there is in them) */
 mapb:{name:'Map of the area',mass:.1,spd:1,sta:1,noise:0},/* on the belt, or with something in the other hand: what is in the hands decides */
 nvg:{name:'Night vision goggles',mass:.6,spd:1,sta:1,noise:0},
 thg:{name:'Heat vision goggles',mass:.8,spd:1,sta:1,noise:0},
 duo:{name:'Night and heat goggles',mass:.9,spd:1,sta:1,noise:0},
 armor:{name:'Body armour',mass:16,spd:.82,sta:.7,noise:.25},/* (39p: it soaks up blows, and this is the price) */
 helm:{name:'Helmet',mass:1.1,spd:.995,sta:.99,noise:0},
 flare:{name:'Flare',mass:.2,spd:1,sta:1,noise:0},
 flaregun:{name:'Flare gun',mass:.8,spd:1,sta:1,noise:0},
};
/* item kinds in the simulation that go by another name here */
const CARRY_OF={flash:'flashlight'};
/* the start-kit choice in the character screen (APN.st order) */
const START_KIT=['torch','none','stick','rock','flashlight','revolver','shotgun','decoy','knife','bat','machete','bar','spear','fork','axe','map','rifle'];
const featOf=(ap,k)=>((ap||AP0)[k]??featMid(k))-featMid(k);
/* ---------- the body: height, build and wits (docs/work/body-build.md, owner messages 105-106) ----------
   ap.h  height as the rig's scale; what counts everywhere is the TRUE height, tallOf(ap): 1 is 1.76 m (5'9"), and it
         runs from 4'9" to 6'9" for everybody (a woman's rig is drawn at FEM_K of its size, 12-human, so her ap.h is
         that much larger for the same height).
   ap.b  build, -1 thin .. 1 thick.   ap.wi  wits, -1 unwary .. 1 sharp.   0 (or missing) is average and changes nothing.
   BODY_K: what each END of a slider does to each stat, as a share (.1 = 10% more), growing evenly from the middle.
   Every end gives something and costs something, so no shape is simply better; a hard body (very short above all)
   gets extra feat points instead (bodyPts). Balance is measured by scripts/test-builds.mjs. */
const TALL_SPAN=.173;
const BODY_K={
 /*         tall  short   thick  thin    quick  slow */
 speed:   [ .05, -.17,   -.07,   .04,    0,     0  ],
 stamina: [ 0,   -.05,   -.12,   .09,   -.09,   .07],
 health:  [ .04, -.10,    .14,  -.12,   -.08,   .08],
 strength:[ .03, -.17,    .18,  -.13,   -.10,   .10],
 sight:   [ .06, -.05,    0,     0,      0,     0  ],
 footing: [-.09,  .05,    .05,  -.02,    0,     0  ],
 hearing: [ 0,    0,      0,     0,      .35,  -.28],
 calm:    [ 0,    0,      0,     0,      .35,  -.28],
 hands:   [ 0,    0,      0,     0,      .28,  -.22],
 reach:   [ .14, -.15,    0,     0,      0,     0  ],
 noise:   [ .09, -.18,    .12,  -.10,    0,     0  ],
 seen:    [ .12, -.22,    .10,  -.08,    0,     0  ],
 hide:    [-.22,  .45,   -.10,   .10,    0,     0  ],
 heat:    [ .12, -.20,    .25,  -.18,    0,     0  ],
};
/* a woman's body (docs/work/gear-rules.md): clearly slower, less strong and less sure-footed than a man's of the same
   height and build, and far less body heat to be seen by. No extra feat points make up for it. The heat helps
   against a creature that sees heat (it finds her at about half the distance), and does nothing against one that cannot.
   Measured by scripts/test-builds.mjs set=alone and set=women */
const FEM_B={speed:.84,strength:.72,footing:.8,heat:.32};
/* the true height of a person, 1 = 1.76 m; and the ap.h that gives it to this body */
const femOf=ap=>(ap&&ap.sx>.5?FEM_K:1);
const tallOf=ap=>((ap||AP0).h??1)*femOf(ap),hOfTall=(k,ap)=>k/femOf(ap);
const clampH=(h,ap)=>hOfTall(clamp(h*femOf(ap),1-TALL_SPAN,1+TALL_SPAN),ap);
/* how big a person is in the world (eye height, reach of a blow, what covers them...); the creature has its own numbers */
const sizeOf=e=>e.mon?1:tallOf(e.ap);
/* how much of the body model's heavy (above 0) or thin (below) shape is drawn for a build: past half way the slider goes
   beyond the model's own ends (which are only a few centimetres round the waist), so a heavy person is plainly heavy.
   A look saved before wits existed was drawn with the slider's value as it is: oldB finds the build that looks the same */
const SHAPE_B=.7,/* (12b-build-shape SHAPE_END is 1 + this) */shapeB=ap=>{const b=clamp((ap&&ap.b)||0,-1,1);return b*(1+SHAPE_B*abs(b))};
const oldB=v=>(v<0?-1:1)*(sqrt(1+4*SHAPE_B*abs(v))-1)/(2*SHAPE_B);
const bodyOf=ap=>{ap=ap||AP0;return{t:clamp((tallOf(ap)-1)/TALL_SPAN,-1,1),b:clamp(ap.b??0,-1,1),w:clamp(ap.wi??0,-1,1)}};
/* multipliers per stat (1 = no change), kept per look because the simulation asks many times a frame */
const BODYC=new WeakMap();
function bodyMul(ap){ap=ap||AP0;let c=BODYC.get(ap);if(c&&c.h===ap.h&&c.b===ap.b&&c.w===ap.wi&&c.x===ap.sx)return c.m;
 const{t,b,w}=bodyOf(ap),m={};
 for(const k in BODY_K){const K=BODY_K[k];m[k]=(1+(t>0?K[0]*t:-K[1]*t)+(b>0?K[2]*b:-K[3]*b)+(w>0?K[4]*w:-K[5]*w))*(ap.sx>.5?FEM_B[k]??1:1)}
 BODYC.set(ap,{h:ap.h,b:ap.b,w:ap.wi,x:ap.sx,m});return m}
/* ---------- feat points ----------
   Twelve for an average person. A body that makes the night harder gets one or two more, one that makes it easier
   has one or two fewer. PTS_K: how hard each end of each slider is; the sum is rounded and stays within two. */
const PTS_K={short:2.3,tall:-1.3,thin:.6,thick:-.8,slow:.8,quick:-.9};
function bodyPts(ap){const{t,b,w}=bodyOf(ap);return clamp(round((t<0?-t*PTS_K.short:t*PTS_K.tall)+(b<0?-b*PTS_K.thin:b*PTS_K.thick)+(w<0?-w*PTS_K.slow:w*PTS_K.quick)),-2,2)||0}
const ptsOf=ap=>FPTS+bodyPts(ap),ptsUsed=ap=>FEAT.reduce((s,f)=>s+(ap[f[0]]??featMid(f[0])),0);
/* more points spent than this body gets: they are taken back one at a time from the highest feat (the last of equals).
   The host does this to whatever it is sent, and the character screen shows it with the same rule. Changes ap itself. */
function trimFeats(ap,max=ptsOf(ap)){for(let n=ptsUsed(ap);n>max;n--){let k=FEAT[0][0];for(const f of FEAT)if(ap[f[0]]>=ap[k])k=f[0];ap[k]--}return ap}
/* kit: array of CARRY keys being carried (hands + belt). Returns {list:[stat...], by:{k:stat}}.
   Each stat: base (an average person), feat (what the feats add), body (what height and build add), kit (what is carried and worn), total */
function heroStats(ap,kit=[]){
 const ks=kit.length?kit:['none'],held=ks.filter(k=>k!='none'),c=[...(!held.length||ks.includes('none')?[CARRY.none]:[]),...held.map(k=>CARRY[k]||CARRY.stick)];
 const staK=c.reduce((m,x)=>m*x.sta,1),massK=c.reduce((s,x)=>s+(x.mass||0),0),noiseK=c.reduce((s,x)=>s+x.noise,0);
 const f=k=>featOf(ap,k),out={},B=bodyMul(ap);
 /* strong people are slowed less by what they carry, weak ones more */
 const strK=B.strength*(1+f('str')*FEAT_K.str),moreK=massK-(ks.includes('you')?0:c.reduce((m,x)=>max(m,x.mass||0),0))/* (on the character screen they hold something already) */,load=c.reduce((m,x)=>m*(x.spd<1?1-(1-x.spd)/strK:x.spd),1)*max(.6,1-moreK*LOADK/strK/max(1,strK));
 /* K: what the kit and the clothes make of the number with feats and body */
 const mk=(d,base,withFeat,K)=>{const withBody=withFeat*(B[d.k]??1),total=K(withBody);return{...d,base,feat:withFeat-base,body:withBody-withFeat,kit:total-withBody,total}};
 /* clothes and shoes (39b-gear wearOf) */
 const W=wearOf(ap||AP0);
 const run0=5.5;out.speed=mk(DEF.speed,run0,run0*(1+f('sp')*FEAT_K.sp),x=>x*load*W.spd);
 const en0=100;out.stamina=mk(DEF.stamina,en0,en0*STA_PT[clamp(round(f('sta'))+2,0,5)],x=>x*staK*W.stam);
 out.health=mk(DEF.health,100,100*(1+f('tg')*FEAT_K.tg),x=>x);
 out.strength=mk(DEF.strength,100,100*(1+f('str')*FEAT_K.str),x=>x);
 out.sight=mk(DEF.sight,100,100*(1+f('ey')*FEAT_K.ey),x=>x*W.lens);
 out.footing=mk(DEF.footing,100,100*(1+f('ft')*FEAT_K.ft),x=>x*W.foot);
 out.warm=warmStat(DEF.warm,ap);/* 39w */
 out.hands=mk(DEF.hands,100,100,x=>x*W.hand);
 for(const k of['hearing','calm','reach','hide'])out[k]=mk(DEF[k],100,100,x=>x);
 out.noise=mk(DEF.noise,100,100,x=>x*max(.5,1+noiseK+W.noise+min(.3,massK*.02)));/* heavier loads are heard further */
 out.seen=mk(DEF.seen,100,100,x=>x*W.see);
 out.heat=mk(DEF.heat,100,100,x=>x*W.heatAll);
 /* claws, the feet and a bite to the head in one number (39h-wear-guard) */out.guard=mk(DEF.guard,0,0,()=>guardOf(W.claw,W.feet,biteGuard(ap,kit.includes('helm'),0)));
 /* what the things in your hands, on your head and on your belt do, with this body (39d-kit-stats) */
 kitStats(out,ap,kit);
 return{list:STAT_DEF.map(d=>out[d.k]),by:out};
}
/* what a person in the woods is carrying, as CARRY keys */
const kitOfEnt=e=>{const k=e.tool||e.lt?[]:['none'];for(const s of['tool','lt','nvg','helm','back','wt','amr'])if(e[s]&&e[s].k)k.push(e[s].k=='map'?s=='tool'&&!e.lt?'map':'mapb':CARRY_OF[e[s].k]||e[s].k);for(const t of e.hip||[])k.push(t.k=='map'?'mapb':CARRY_OF[t.k]||t.k);return k};
/* the stats of a person as they are right now (cached until their feats or kit change) */
function heroStatsOf(e){const kit=[...kitOfEnt(e),...pouchOf(e)],key=kit.join()+'|'+(e.ap?FEAT.map(f=>e.ap[f[0]]).join()+'|'+e.ap.h+'|'+e.ap.b+'|'+e.ap.wi+'|'+e.ap.sx+'|'+wearKey(apOn(e)):'');if(e._hsk!==key){e._hsk=key;e._hs=heroStats(apOn(e),kit).by}return e._hs}
/* the monster has every stat at the top, without limits: endless stamina and night sight, the fastest and the strongest */
const MONSTER_STATS={stamina:Infinity,nightSight:Infinity,speedMul:1,allMax:true,life:700,run:8.6,walk:2.35,strength:1.6,footing:1.1};
/* what is in the pouches on the belt of a person in the woods, as CARRY keys (beside kitOfEnt) */
const pouchOf=e=>{const p=e.pk,k=[];if(!p)return k;for(const[c,n]of[['med',p.med],['tq',p.tq],['fkit',p.fkit>0?1:0],['walkie',p.walkie?1:0],['flaregun',p.fg!=null?1:0],['flare',p.hf]])for(let i=0;i<(n|0);i++)k.push(c);return k};

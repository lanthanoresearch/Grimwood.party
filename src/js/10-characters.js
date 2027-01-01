/* Characters: sculpted from distance fields, skinned, then driven by foot-planting IK (no canned walk cycle) */
const BN=48,MK=1.42;/* bones: the 18 below, then 15 finger bones per hand (18..32 left, 33..47 right) *//* monster is sculpted at 2.45 m and lives at 1.42x: about twice a person */
/* people's joints: placeholders until the baked body (assets/models/human.bin) replaces them at boot */
const HJ={pel:[0,.96,0],spi:[0,1.08,-.005],che:[0,1.28,-.01],nec:[0,1.5,-.02],hea:[0,1.585,0],shL:[.185,1.44,-.015],elL:[.335,1.19,-.025],wrL:[.45,.965,.015],haL:[.488,.89,.028],hiL:[.095,.93,0],knL:[.105,.505,.02],anL:[.112,.095,-.02],baL:[.12,.028,.115]};
const HUG=.6;const MJ={pel:[0,1.08,0],spi:[0,1.26,-.02],che:[0,1.58,-.04],nec:[0,1.93,.03],hea:[0,2.02,.16],shL:[.43,1.82,-.03],elL:[.68,1.23,-.09],wrL:[.83,.60,.02],haL:[.88,.43,.05],hiL:[.185,1.05,0],knL:[.25,.60,.14],anL:[.25,.23,-.10],baL:[.26,.05,.10]};
for(const J of[HJ,MJ])for(const k of Object.keys(J))if(k.endsWith('L'))J[k.slice(0,-1)+'R']=[-J[k][0],J[k][1],J[k][2]];
/* bones: 0 pel 1 spi 2 che 3 nec 4 hea | 5 uaL 6 faL 7 haL | 8 9 10 R | 11 thL 12 shL 13 ftL | 14 15 16 R | 17 jaw */
function prims(){const p=[],c=(a,b,ra,rb,bone,mat,k=.03,o={})=>{p.push({a,b,ra,rb,bone,mat,k,...o})},m=(a,b,ra,rb,bone,mat,k,o)=>{c(a,b,ra,rb,bone,mat,k,o);const f=v=>[-v[0],v[1],v[2]];c(f(a),f(b),ra,rb,bone>=11&&bone<17||bone>=5&&bone<11?bone+3:bone,mat,k,o)};return{p,c,m}}
/* mats: 0 skin 1 jacket 2 pants 3 boots 4 glove 5 hat 6 hair 7 shirt 8 eye 9 belt 10 lips 11 tooth/claw 12 dark flesh */
/* the monster is sculpted in 19s-monster-sculpt.js */
/* what a person looks like. Every field is a small number so it travels well */
const SKINC=[[.46,.31,.23],[.42,.27,.19],[.36,.22,.145],[.30,.175,.11],[.22,.125,.075],[.155,.085,.05],[.10,.055,.034],[.065,.038,.025]];
const HAIRC=[[.012,.01,.009],[.045,.028,.018],[.09,.05,.026],[.2,.13,.06],[.12,.045,.018],[.16,.15,.145],[.36,.34,.32],[.03,.07,.09]];
const CLOTH=[[.17,.030,.022],[.026,.042,.028],[.030,.055,.11],[.022,.030,.048],[.035,.085,.055],[.042,.038,.040],[.12,.075,.03],[.10,.10,.10],[.30,.28,.24],[.13,.05,.02],[.07,.025,.07],[.02,.02,.022]];
const TROU=[[.035,.05,.085],[.06,.05,.038],[.03,.035,.045],[.055,.047,.036],[.03,.03,.035],[.05,.055,.03],[.10,.085,.06],[.015,.015,.017]];
/* feats: 12 points over six things, 0 to 5 in each. Every point is a small nudge, never a different class of person */
const FEAT=[['sp','Speed'],['str','Strength'],['ey','Eyesight'],['tg','Toughness'],['sta','Stamina'],['ft','Footing']],FPTS=12,featMid=k=>2;/* (no feat points in warmth any more: it comes from clothes, 39w) */
/* the base outfit is a shirt and trousers; everything else is optional and off to start (owner msgs 83-84, docs/work/gear.md):
   b build, h height, wi wits (what they do and how far they go: 39-stats BODY_K)
   ol outer layer, oc its colour (OUTC), sc scarf, sh shoes; sg 2 a helmet (instead of a hat), fg goggles (instead of
   something on the face); st the ordinary thing in the hands, hp the gun, pg 1 the gun rather than the ordinary thing;
   so and bo on the belt: for when you are hurt, and to pull out (39e-wear-rules) */
const AP0={sx:0,so:0,sp:2,str:2,ey:2,tg:2,sta:2,ft:2,st:0,b:0,h:1,wi:0,sk:1,hair:2,hc:1,beard:0,f:0,hat:0,tc:5,top:1,c1:0,pc:0,bc:0,ol:0,oc:0,sc:0,sh:0,gl:0,sg:0,fg:0,hp:1,pg:0,bo:0,lh:0};/* (lh 1: left-handed. A page from before does not know it and shows a right-handed person) */
const APN={st:['Torch','Nothing','Stick','Rock','Flashlight','Revolver (empty)','Shotgun (empty)','Heat decoy','Hunting knife','Bat','Machete','Crowbar','Spear','Pitchfork','Axe','Map of the area','Marksman rifle (empty)'],so:['Nothing','Tourniquet','First-aid kit','Fire kit','Walkie-talkie'],ol:['Nothing','Rain poncho','Ghillie suit','Hunting jacket','Rain shell','Wool coat','Thermal cloak','Hi-vis vest','Giant coat'],sc:['No scarf','Scarf'],sh:['Work boots','Trail runners','Hiking boots','Barefoot'],gl:['Bare hands','Work gloves','Wool gloves','Fingerless gloves'],sg:['None','Night vision goggles','Helmet','Heat vision goggles'],fg:['None','Night vision goggles','Heat vision goggles'],hp:['None','Revolver (empty)','Shotgun (empty)','','Marksman rifle (empty)'],pg:['Standard equipment','My gun'],bo:['Nothing','Flare gun','Flares','Heat decoy','Map of the area'],hair:['Shaved','Buzz cut','Short','Long','Ponytail','Messy','Bun','Curly','Bob','Swept back'],beard:['None','Moustache','Beard','Long beard'],f:['Bare','Bandana','Hockey mask','Gas mask','Balaclava','Glasses','Sunglasses','Dust goggles','Bandana and shades','Sack'],hat:['None','Beanie','Cap','Hood','Wide brim','Trapper hat','Hard hat','Bucket hat','Cap, backwards'],top:['Work jacket','Flannel','Sweater','Camouflage']};
const APM={lh:2,sk:8,hc:8,tc:12,c1:12,pc:8,bc:12,oc:9};
/* whatever comes in (an old save, another player) becomes a legal person: every value in range, missing ones average,
   no more feat points than this body gets (39-stats ptsOf, trimFeats). sx: 0 a man's body .. 1 a woman's (the body's
   morph); no facial hair on a woman's */
/* which hair goes with which body (owner message 174): no shaved head or buzz cut for a woman, nothing really long for a
   man (his ponytail is a short one: 17-hair). hairFit: the nearest one that does */
const HAIR_NOT=[[3],[0,1]],hairOK=(sx,h)=>!HAIR_NOT[sx>.5?1:0].includes(h),hairFit=(sx,h)=>hairOK(sx,h)?h:sx>.5?2:9;
function cleanAp(a){a=apNow(picksOf(a));const o={...AP0};if(a&&typeof a=='object')for(const k in AP0){const v=a[k]==null?NaN:+a[k];if(!isFinite(v)){if(k=='h')o.h=hOfTall(1,o);continue}o[k]=k=='b'||k=='wi'?clamp(v,-1,1):k=='sx'?clamp(v,0,1):k=='h'?clampH(v,o):FEAT.some(f=>f[0]==k)?clamp(round(v),0,5):clamp(floor(v),0,(APN[k]?APN[k].length:APM[k])-1)}if(a&&a.wi==null&&o.b)o.b=oldB(o.b);/* saved before wits: the same shape as it had (39-stats) */if(o.sx>.5)o.beard=0;o.hair=hairFit(o.sx,o.hair);return trimFeats(onePerKind(o))}
/* the hand somebody works with (owner message 457: right-handed, unless they say they are not, and then everything is the other way
   round). 0 the left, 1 the right, as everywhere. What they carry goes into it, a light into the other one (40-sim refreshHold).
   workI: the one that does the work right now, the other one when that arm is broken or gone */
const handI=e=>e&&e.ap&&e.ap.lh?0:1,workI=e=>{const i=handI(e);return okL(e,i)?i:1-i};
const feat=(e,k)=>((e.ap||AP0)[k]??2)-2;/* -2 .. +3 */
/* a random body with its feats: people are mostly near average (women a little shorter), far ends are rare and a very
   short person rarest of all; wide: for the character screen's own dice, where unusual people are welcome */
function randBody(r=random,wide=0,sx=0){
 const bell=()=>(r()+r()+r()-1.5)/1.5,q=r();
 let t=(sx>.5?-.2:.05)+bell()*(wide?1:.62);if(!wide){if(q<.012)t=-.75-r()*.25;else if(q>.965)t=.6+r()*.4;else t=max(t,-.62)}
 const o={sx,h:hOfTall(1+TALL_SPAN*clamp(t,-1,1),{sx}),b:clamp(bell()*(wide?1.25:.95),-1,1),wi:clamp(bell()*(wide?1.25:.9),-1,1)};
 for(const f of FEAT)o[f[0]]=0;
 for(let n=ptsOf(o);n>0;){const k=FEAT[floor(r()*6)][0];if(o[k]<5){o[k]++;n--}}return o}
function randAp(r=random,wide=0){const i=n=>floor(r()*n),pk=a=>a[i(a.length)],sx=r()<.4?1:0;return cleanAp({...randBody(r,wide,sx),st:pk([0,0,0,0,2,1]),sk:i(8),hair:pk(APN.hair.map((_,h)=>h).filter(h=>hairOK(sx,h))),hc:i(7),beard:pk([0,0,1,2,2,3]),f:pk([0,0,0,1,1,2,3,4,5,6,7,8,9]),hat:pk([0,0,0,1,1,2,3,4,5,6,7,8]),tc:i(12),top:i(4),c1:i(12),pc:i(8),bc:i(12),ol:pk([0,0,0,0,1,1,2,3,3,4,5,5,6,7]),oc:pk([0,0,1,2,3,4,5,8,6]),sc:r()<.3?1:0,sh:pk([0,0,1,2,...(wide?[3]:[])]),gl:pk([0,0,0,1,2,3]),...(wide?{hp:pk([1,1,2,4]),sg:r()<.14?2:0,fg:pk([0,0,0,0,0,0,1,2]),st:pk([0,1,2,3,4,8,9,10,11,12,13,14]),pg:r()<.5?1:0,so:pk([0,1,2]),bo:pk([0,1,2,3])}:{hp:1,pg:0})})}
/* an AI person: as plain as they have always been (no helmet, goggles or gun unless the night is a hunt), and now and then one
   has something on the belt to pull out */
const aiAp=(r=random)=>{const a=randAp(r),h=hsh(a.sk*13+a.hair*7+(a.hc|0),a.tc*5+a.top,(a.h*1000)|0);if(h<.15)a.bo=1+floor(hsh(a.sk,a.hair*7+a.tc,91)*3);return a};
const palCache=new Map();function palOf(A){const k=JSON.stringify(A);let p=palCache.get(k);if(p)return p;const t=mul(CLOTH[A.tc],.8);p=new Float32Array([...SKINC[A.sk],...CLOTH[A.c1],...TROU[A.pc],.05,.033,.022,.04,.034,.028,...t,...HAIRC[A.hc],...CLOTH[A.bc].map(v=>v*.75),.6,.6,.6,.03,.024,.02,.30,.11,.09,.5,.45,.35,.02,.01,.01,.42,.40,.36,...(A.f==9?[.17,.13,.08]:[.024,.026,.023]),...(A.hat==6?[.42,.27,.03]:[.12,.125,.11])]);/* one entry per look ever drawn (a slider dragged in the character screen makes dozens): kept to a few hundred */if(palCache.size>=256)palCache.clear();palCache.set(k,p);return p}
/* warms the kit (hats, masks, hair pieces) for a look; see 14-kit.js */
/* a person's worn things, ready before they are first drawn (the coarse kit: 14-kit.js) */const headOf=A=>kitLo(A);
/* ---- rig ---- */
const LIMB={5:['shL','elL'],6:['elL','wrL'],7:['wrL','haL'],8:['shR','elR'],9:['elR','wrR'],10:['wrR','haR'],11:['hiL','knL'],12:['knL','anL'],13:['anL','baL'],14:['hiR','knR'],15:['knR','anR'],16:['anR','baR']};
function ik(a,t,l1,l2,pole){let d=sub(t,a),D=len(d);const m=(l1+l2)*.998;if(D>m){d=mul(d,m/D);D=m}D=max(D,abs(l1-l2)+.02);const u=norm(d),c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);let p=sub(pole,mul(u,dot(pole,u)));p=norm(p);return[add(a,add(mul(u,l1*c),mul(p,l1*sqrt(max(0,1-c*c))))),add(a,mul(u,D))]}

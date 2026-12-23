/* Characters: sculpted from distance fields, skinned, then driven by foot-planting IK (no canned walk cycle) */
const BN=48,MK=1.42;/* bones: the 18 below, then 15 finger bones per hand (18..32 left, 33..47 right) *//* monster is sculpted at 2.45 m and lives at 1.42x: about twice a person */
/* people's joints: placeholders until the baked body (assets/models/human.bin) replaces them at boot */
const HJ={pel:[0,.96,0],spi:[0,1.08,-.005],che:[0,1.28,-.01],nec:[0,1.5,-.02],hea:[0,1.585,0],shL:[.185,1.44,-.015],elL:[.335,1.19,-.025],wrL:[.45,.965,.015],haL:[.488,.89,.028],hiL:[.095,.93,0],knL:[.105,.505,.02],anL:[.112,.095,-.02],baL:[.12,.028,.115]};
const HUG=.6;const MJ={pel:[0,1.08,0],spi:[0,1.26,-.02],che:[0,1.58,-.04],nec:[0,1.93,.03],hea:[0,2.02,.16],shL:[.43,1.82,-.03],elL:[.68,1.23,-.09],wrL:[.83,.60,.02],haL:[.88,.43,.05],hiL:[.185,1.05,0],knL:[.25,.60,.14],anL:[.25,.23,-.10],baL:[.26,.05,.10]};
for(const J of[HJ,MJ])for(const k of Object.keys(J))if(k.endsWith('L'))J[k.slice(0,-1)+'R']=[-J[k][0],J[k][1],J[k][2]];
/* bones: 0 pel 1 spi 2 che 3 nec 4 hea | 5 uaL 6 faL 7 haL | 8 9 10 R | 11 thL 12 shL 13 ftL | 14 15 16 R | 17 jaw */
function prims(){const p=[],c=(a,b,ra,rb,bone,mat,k=.03,o={})=>{p.push({a,b,ra,rb,bone,mat,k,...o})},m=(a,b,ra,rb,bone,mat,k,o)=>{c(a,b,ra,rb,bone,mat,k,o);const f=v=>[-v[0],v[1],v[2]];c(f(a),f(b),ra,rb,bone>=11&&bone<17||bone>=5&&bone<11?bone+3:bone,mat,k,o)};return{p,c,m}}
/* mats: 0 skin 1 jacket 2 pants 3 boots 4 glove 5 hat 6 hair 7 shirt 8 eye 9 belt 10 lips 11 tooth/claw 12 dark flesh */
function monsterBody(){const{p,c,m}=prims(),J=MJ;
 c([0,1.06,0],[0,1.16,-.02],.19,.19,0,0,.08,{s:[1.2,1,.95]});c([0,1.2,.01],[0,1.42,.02],.205,.225,1,0,.09,{s:[1.1,1,.95]});c([0,1.5,-.02],[0,1.76,-.05],.27,.30,2,0,.1,{s:[1.2,1,.92]});
 for(let i=0;i<3;i++)m([.05,1.2+i*.1,.205+i*.012],[.11,1.21+i*.1,.19+i*.012],.05,.045,1,0,.02);
 m([.11,1.66,.21],[.31,1.76,.13],.125,.11,2,0,.04);m([.2,1.36,-.1],[.36,1.68,-.1],.10,.15,2,0,.08);m([.08,1.95,-.06],[.34,1.9,-.06],.14,.15,2,0,.08);m([.1,1.8,-.2],[.28,1.6,-.2],.1,.1,2,0,.07);
 for(let i=0;i<9;i++){const y=1.15+i*.095,z=-.19-.11*sin(min(1,i/6)*PI*.5)+(i>6?(i-6)*.05:0);c([0,y,z],[0,y+.01,z-.035],.04,.018,i<2?1:2,0,.03)}
 m(J.shL,[.46,1.80,-.03],.185,.18,5,0,.07);m([.45,1.78,-.03],[.60,1.42,-.06],.15,.135,5,0,.06);m([.52,1.62,.04],[.60,1.42,.0],.095,.09,5,0,.05);m([.53,1.62,-.12],[.63,1.36,-.15],.10,.08,5,0,.05);m([.60,1.42,-.06],J.elL,.125,.11,5,0,.05);m([.70,1.24,-.16],[.70,1.24,-.16],.05,.05,6,0,.04);
 m(J.elL,[.735,1.02,-.04],.125,.155,6,0,.05);m([.74,1.06,.04],[.78,.84,.03],.10,.08,6,0,.05);m([.735,1.02,-.04],J.wrL,.15,.088,6,0,.05);for(let i=0;i<3;i++)m([.70+i*.035,1.08,.07-i*.09],[.80,.68,.05-i*.045],.028,.018,6,0,.03);
 m(J.wrL,J.haL,.092,.10,7,0,.04,{});m([.87,.43,-.02],[.88,.41,.14],.06,.058,7,0,.03);for(let i=0;i<4;i++){const z=-.045+i*.066,f=i==0?.85:1,a=[.885,.41,z],b=[.925,.29*1,z+(i-1.5)*.012+.02],d=[.905,.19+(i==0?.03:0),z+(i-1.5)*.02+.05],e=[.875,.09+(i==0?.03:0),z+(i-1.5)*.022+.085];m(a,b,.039*f,.034*f,7,0,.015);m(b,d,.035*f,.028*f,7,0,.008);m(d,e,.026*f,.0016,7,11,.004)}m([.84,.50,.10],[.82,.37,.19],.042,.033,7,0,.02);m([.82,.37,.19],[.80,.26,.235],.028,.0016,7,11,.004);
 m(J.hiL,[.225,.82,.07],.165,.135,11,0,.08);m([.21,.9,-.08],[.23,.75,-.02],.10,.08,11,0,.06);m([.225,.82,.07],J.knL,.135,.085,11,0,.05);m([.25,.61,.2],[.25,.59,.2],.045,.045,11,0,.03);m(J.knL,[.255,.43,-.02],.085,.095,12,0,.03);m([.255,.43,-.02],J.anL,.09,.052,12,0,.04);
 m([.25,.24,-.15],[.25,.2,-.13],.05,.05,13,0,.03);m(J.anL,[.26,.08,.06],.055,.062,13,0,.03);for(let i=0;i<4;i++){const x=.2+i*.04,q=(i-1.5)*.024;m([x,.06,.08],[x+q,.04,.19],.036,.026,13,0,.018);m([x+q,.04,.19],[x+q*1.3,.012,.26],.021,.002,13,11,.004)}
 c([0,1.82,-.04],J.hea,.17,.125,2,0,.08);return p}
function monsterHead(){const{p,c,m}=prims(),H=4,W=17;
 c([0,2.0,-.02],[0,2.17,.03],.11,.085,3,0,.04);m([.04,2.33,.05],[.09,2.28,.02],.03,.035,H,0,.04);
 c([0,2.29,.05],[0,2.27,.13],.098,.085,H,0,.05,{s:[.84,1,1.1]});c([0,2.235,.17],[0,2.2,.29],.062,.042,H,0,.05,{s:[.95,.9,1]});m([.03,2.292,.19],[.082,2.275,.12],.03,.028,H,0,.025);m([.062,2.22,.14],[.06,2.2,.07],.02,.024,H,0,.03);
 m([.045,2.252,.222],[.047,2.252,.215],.024,.026,H,12,.012,{sub:1});m([.044,2.251,.192],[.044,2.251,.192],.0145,.0145,H,8,.001);m([.012,2.222,.325],[.014,2.215,.315],.008,.009,H,12,.006,{sub:1});
 c([0,2.165,.19],[0,2.15,.27],.034,.028,H,12,.02,{sub:1});
 m([.05,2.175,.09],[.043,2.09,.15],.02,.018,W,0,.02);m([.043,2.09,.15],[.018,2.06,.285],.018,.014,W,0,.02);c([0,2.062,.285],[0,2.065,.28],.018,.018,W,0,.015);c([0,2.085,.15],[0,2.07,.25],.026,.018,W,12,.015);
 for(let i=0;i<7;i++){const t=i/6,x=.009+.038*t,z=.318-.15*t,l=(i%2?.032:.05)*(1-t*.45);m([x,2.178+.004*t,z],[x*.95,2.178-l,z+.004],.0052,.0007,H,11,.003);const z2=.288-.13*t,l2=(i%2?.04:.027)*(1-t*.4);m([.006+.034*t,2.075+.016*t,z2],[.006+.033*t,2.075+.016*t+l2,z2+.004],.0048,.0007,W,11,.003)}
 
 m([.08,2.27,.04],[.125,2.31,-.04],.018,.004,H,0,.01,{s:[.5,1,1]});const h=MJ.hea,f=1.24,t=v=>[(v[0])*f+h[0],(v[1]-2.2)*f+h[1],(v[2]-.09)*f+h[2]];const zz=v=>v[2]>.165?[v[0]*(1+min(.22,(v[2]-.165)*1.6)),v[1],.165+(v[2]-.165)*.6]:v;for(const q of p){q.a=zz(q.a);q.b=zz(q.b);if(q.mat==11)q.ra*=1.35;q.a=t(q.a);q.b=t(q.b);q.ra*=f;q.rb*=f;q.k*=f}return p}
/* what a person looks like. Every field is a small number so it travels well */
const SKINC=[[.46,.31,.23],[.42,.27,.19],[.36,.22,.145],[.30,.175,.11],[.22,.125,.075],[.155,.085,.05],[.10,.055,.034],[.065,.038,.025]];
const HAIRC=[[.012,.01,.009],[.045,.028,.018],[.09,.05,.026],[.2,.13,.06],[.12,.045,.018],[.16,.15,.145],[.36,.34,.32],[.03,.07,.09]];
const CLOTH=[[.17,.030,.022],[.026,.042,.028],[.030,.055,.11],[.022,.030,.048],[.035,.085,.055],[.042,.038,.040],[.12,.075,.03],[.10,.10,.10],[.30,.28,.24],[.13,.05,.02],[.07,.025,.07],[.02,.02,.022]];
const TROU=[[.035,.05,.085],[.06,.05,.038],[.03,.035,.045],[.055,.047,.036],[.03,.03,.035],[.05,.055,.03],[.10,.085,.06],[.015,.015,.017]];
/* feats: 12 points over six things, 0 to 5 in each. Every point is a small nudge, never a different class of person */
const FEAT=[['sp','Speed'],['str','Strength'],['ey','Eyesight'],['tg','Toughness'],['sta','Stamina'],['ft','Footing']],FPTS=12;
/* the base outfit is a shirt and trousers; everything else is optional and off to start (owner msgs 83-84, docs/work/gear.md):
   b build, h height, wi wits (what they do and how far they go: 39-stats BODY_K)
   ol outer layer, oc its colour (OUTC), sc scarf, sh shoes; sg, fg, op, hp, bp: the power items picked for the head, the
   face, over the shirt, the hands and the belt (39e-wear-rules) */
const AP0={sx:0,so:0,sp:2,str:2,ey:2,tg:2,sta:2,ft:2,st:0,b:0,h:1,wi:0,sk:1,hair:2,hc:1,beard:0,f:0,hat:0,tc:5,top:1,c1:0,pc:0,bc:0,ol:0,oc:0,sc:0,sh:0,gl:0,sg:0,fg:0,op:0,hp:0,bp:0};
const APN={st:['Torch','Nothing','Stick','Rock','Flashlight','Revolver (empty)','Shotgun (empty)','Heat decoy'],so:['Nothing','Tourniquet','First-aid kit'],ol:['Nothing','Rain poncho','Ghillie suit','Hunting jacket','Rain shell','Wool coat','Thermal cloak','Hi-vis vest'],sc:['No scarf','Scarf'],sh:['Work boots','Trail runners','Hiking boots','Barefoot'],gl:['Bare hands','Work gloves','Wool gloves','Fingerless gloves'],sg:['None','Night vision goggles','Helmet','Heat vision goggles'],fg:['None','Night vision goggles','Heat vision goggles'],op:['None','Ghillie suit','Thermal cloak'],hp:['None','Revolver (empty)','Shotgun (empty)','Heat decoy'],bp:['None','First-aid kit'],hair:['Shaved','Buzz cut','Short','Long','Ponytail','Messy'],beard:['None','Moustache','Beard','Long beard'],f:['Bare','Bandana','Hockey mask','Gas mask','Balaclava','Glasses','Sunglasses','Dust goggles','Bandana and shades','Sack'],hat:['None','Beanie','Cap','Hood','Wide brim','Trapper hat','Hard hat','Bucket hat','Cap, backwards'],top:['Work jacket','Flannel','Sweater','Camouflage']};
const APM={sk:8,hc:8,tc:12,c1:12,pc:8,bc:12,oc:9};
/* whatever comes in (an old save, another player) becomes a legal person: every value in range, missing ones average,
   no more feat points than this body gets (39-stats ptsOf, trimFeats). sx: 0 a man's body .. 1 a woman's (the body's
   morph); no facial hair on a woman's */
function cleanAp(a){a=picksOf(a);const o={...AP0};if(a&&typeof a=='object')for(const k in AP0){const v=a[k]==null?NaN:+a[k];if(!isFinite(v)){if(k=='h')o.h=hOfTall(1,o);continue}o[k]=k=='b'||k=='wi'?clamp(v,-1,1):k=='sx'?clamp(v,0,1):k=='h'?clampH(v,o):FEAT.some(f=>f[0]==k)?clamp(round(v),0,5):clamp(floor(v),0,(APN[k]?APN[k].length:APM[k])-1)}if(a&&a.wi==null&&o.b)o.b=oldB(o.b);/* saved before wits: the same shape as it had (39-stats) */if(o.sx>.5)o.beard=0;return trimFeats(splitPicks(o))}
const feat=(e,k)=>((e.ap||AP0)[k]??2)-2;/* -2 .. +3 */
/* a random body with its feats: people are mostly near average (women a little shorter), far ends are rare and a very
   short person rarest of all; wide: for the character screen's own dice, where unusual people are welcome */
function randBody(r=random,wide=0,sx=0){
 const bell=()=>(r()+r()+r()-1.5)/1.5,q=r();
 let t=(sx>.5?-.2:.05)+bell()*(wide?1:.62);if(!wide){if(q<.012)t=-.75-r()*.25;else if(q>.965)t=.6+r()*.4;else t=max(t,-.62)}
 const o={sx,h:hOfTall(1+TALL_SPAN*clamp(t,-1,1),{sx}),b:clamp(bell()*(wide?1.25:.95),-1,1),wi:clamp(bell()*(wide?1.25:.9),-1,1)};
 for(const f of FEAT)o[f[0]]=0;
 for(let n=ptsOf(o);n>0;){const k=FEAT[floor(r()*6)][0];if(o[k]<5){o[k]++;n--}}return o}
function randAp(r=random,wide=0){const i=n=>floor(r()*n),pk=a=>a[i(a.length)],sx=r()<.4?1:0;return cleanAp({...randBody(r,wide,sx),st:pk([0,0,0,0,2,1]),sk:i(8),hair:i(6),hc:i(7),beard:pk([0,0,1,2,2,3]),f:pk([0,0,0,1,1,2,3,4,5,6,7,8,9]),hat:pk([0,0,0,1,1,2,3,4,5,6,7,8]),tc:i(12),top:i(4),c1:i(12),pc:i(8),bc:i(12),ol:pk([0,0,0,0,1,1,2,3,3,4,5,5,6,7]),oc:pk([0,0,1,2,3,4,5,8,6]),sc:r()<.3?1:0,sh:pk([0,0,1,2,...(wide?[3]:[])]),gl:pk([0,0,0,1,2,3]),...(wide?{sg:pk([0,0,2]),fg:pk([0,0,0,1,2]),hp:pk([0,0,0,1,2,3]),bp:pk([0,0,1])}:{})})}
const palCache=new Map();function palOf(A){const k=JSON.stringify(A);let p=palCache.get(k);if(p)return p;const t=mul(CLOTH[A.tc],.8);p=new Float32Array([...SKINC[A.sk],...CLOTH[A.c1],...TROU[A.pc],.05,.033,.022,.04,.034,.028,...t,...HAIRC[A.hc],...CLOTH[A.bc].map(v=>v*.75),.6,.6,.6,.03,.024,.02,.30,.11,.09,.5,.45,.35,.02,.01,.01,.42,.40,.36,...(A.f==9?[.17,.13,.08]:[.024,.026,.023]),...(A.hat==6?[.42,.27,.03]:[.12,.125,.11])]);/* one entry per look ever drawn (a slider dragged in the character screen makes dozens): kept to a few hundred */if(palCache.size>=256)palCache.clear();palCache.set(k,p);return p}
/* warms the kit (hats, masks, hair pieces) for a look; see 14-kit.js */
/* a person's worn things, ready before they are first drawn (the coarse kit: 14-kit.js) */const headOf=A=>kitLo(A);
/* ---- rig ---- */
const LIMB={5:['shL','elL'],6:['elL','wrL'],7:['wrL','haL'],8:['shR','elR'],9:['elR','wrR'],10:['wrR','haR'],11:['hiL','knL'],12:['knL','anL'],13:['anL','baL'],14:['hiR','knR'],15:['knR','anR'],16:['anR','baR']};
function ik(a,t,l1,l2,pole){let d=sub(t,a),D=len(d);const m=(l1+l2)*.998;if(D>m){d=mul(d,m/D);D=m}D=max(D,abs(l1-l2)+.02);const u=norm(d),c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);let p=sub(pole,mul(u,dot(pole,u)));p=norm(p);return[add(a,add(mul(u,l1*c),mul(p,l1*sqrt(max(0,1-c*c))))),add(a,mul(u,D))]}

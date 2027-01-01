/* World: seeded region modules stitched together, streamed as 64 m chunks.
   The land itself (rim, cliffs, water, trails) is shaped in 21-layout; props live in 22-props. */
const WORLD_R=1150;/* radius of the playable disc, to the cliff rim */
const REG=150,CH=64,TC=14,TS=CH/TC,WR=WORLD_R;
const edgeD=(x,z)=>hypot(x,z);
/* region types: tree density d, species s (indices into TREES, repeats weight them), rock factor rk, clearing radius clr.
   Most of the forest is dead: snags, bare trees and pine skeletons, with fewer living trees between them. */
const RT={pine:{d:.5,s:[0,0,1,10,10,14,9,11,2,12,5,4]},old:{d:.44,s:[4,4,0,10,3,9,11,14,2]},dead:{d:.46,s:[2,3,10,14,9,11,12,13,13,2]},
 thicket:{d:.62,s:[1,6,5,10,14,13,9,0]},birch:{d:.52,s:[7,7,13,13,7,2,12,1]},mixed:{d:.5,s:[0,1,7,8,10,13,9,14,2,11]},fir:{d:.58,s:[5,5,1,10,14,11,6]},
 rocks:{d:.3,s:[0,10,9,12,2,11],rk:3},field:{d:.03,s:[3,13,12],clr:50},barn:{d:.4,s:[0,1,10,7,13],clr:36},wreck:{d:.42,s:[0,1,2,10],clr:11},
 lamp:{d:.45,s:[0,10,1,14],clr:10},camp:{d:.45,s:[0,1,7,10],clr:10},cabin:{d:.5,s:[0,1,10,7,14],clr:9},house:{d:.42,s:[4,3,10,7,14],clr:15},over:{d:.45,s:[0,10,1,14,6],clr:16},
 /* open country (Meadows, Mixed, Farmland): wide tall-grass clearings, and thin scrub woods between them */
 meadow:{d:.07,s:[3,13,12,7,0],clr:58},scrub:{d:.17,s:[7,7,13,0,3,12,1]}};
/* The five maps of game setup (opt.map): which regions the woods are made of, how thick the trees grow (td) and how
   often a glade opens up (gl: lower is more often). Places (barns, cabins, wrecks, lamps, camps) are on every map;
   how many is the Objects option (opt.obj 0-3: Few, Normal, Many, Lots), as a share of all regions. */
const MAP_KIND=[
 {n:'Deep Forest',bag:w=>[...w,...w,...w,'thicket','fir','fir','old'],td:1.1,gl:.74},
 {n:'Woodland',bag:w=>[...w,...w,'field','field','scrub'],td:1,gl:.62},
 {n:'Meadows',bag:w=>[...w.slice(0,4),...Array(10).fill('scrub'),...Array(14).fill('meadow'),'field','field','field'],td:.72,gl:.42},
 {n:'Mixed',bag:w=>[...w,...Array(5).fill('scrub'),...Array(7).fill('meadow'),'field','field','field'],td:1,gl:.55},
 {n:'Farmland',bag:w=>[...w,...Array(13).fill('field'),'barn','barn','barn','scrub','scrub','scrub','meadow','meadow'],td:.92,gl:.6}];
const PLACE_SHARE=[.07,.12,.22,.34];
/* the same lands as they are now (setups with 39c amounts; a setup from before makes the woods it always made). Measured
   with scripts/survey-lands.mjs: Woodland has real clearings, Meadows are open, Farmland is fields. ck: how much wider the
   open ones are; pd: how thick the trees stand round the places and at the start, against a wood's (you start in the open on
   Meadows and Farmland, not in the same forest on every land); w: what the strips with nothing built are made of */
const MAP_KIND2=[MAP_KIND[0],
 {n:'Woodland',bag:w=>[...w,...w,'field','field','field','field','meadow','meadow','meadow','scrub','scrub'],td:.95,gl:.54,ck:1.1},
 {n:'Meadows',bag:w=>[...w.slice(0,3),...Array(7).fill('scrub'),...Array(22).fill('meadow'),'field','field'],td:.66,gl:.4,ck:1.36,pd:.12,w:'scrub'},
 {n:'Mixed',bag:w=>[...w,...Array(5).fill('scrub'),...Array(11).fill('meadow'),'field','field','field','field'],td:1,gl:.53,ck:1.2,pd:.6},
 {n:'Farmland',bag:w=>[...w.slice(0,9),...Array(17).fill('field'),'scrub','scrub','meadow','meadow'],td:.92,gl:.58,ck:1.4,pd:.3,w:'scrub'}];
let MAPK=MAP_KIND[1];
/* the radius a region keeps clear of trees */
const clrOf=r=>r.xs?r.clr:RT[r.t].clr*(r.S||r.wa/* a place never built: 20g */?1:MAPK.ck||1);
let regs=new Map(),REGL=[],ITEMS=[];
/* the land: hills and the overlook (hRaw), cliffs, water and the rim (hFeat in 21-layout) */
function baseH(x,z){return hFeat(x,z)}
function reg(i,j){return regs.get(i*1000+j)}
function buildRegions(land=1,map=1,obj=land,nb=null,dens=0,gv=dens/* how things stand on their ground: 22g */){regs=new Map();XS.on=XS.v=0;STAND.v=gv>=2?1:0;PADS=new Map();REGL=[];const n=ceil((WR+250)/REG);
 /* (dens 3: the land is the one of Normal, whatever the amount is; the amount comes after it: 20g) */const amt=nb;if(dens>2){land=LAND1;nb=LANDNB}
 /* wild woods far outnumber places: you can walk a long way before you find anything */
 const wild=['pine','pine','fir','old','old','dead','dead','thicket','birch','mixed','mixed','fir','birch','pine','old','rocks','dead','mixed'],plc=['barn','wreck','lamp','camp','cabin'];
 const v2=nb!=null,pls=v2?nb?NB_KIND[map]||NB_KIND[1]:['camp']:plc;
 MAPK=(v2?MAP_KIND2:MAP_KIND)[map]||MAP_KIND[1];const base=MAPK.bag(wild),sh=v2?NB_SHARE[nb]:PLACE_SHARE[clamp(obj|0,0,3)],np=max(1,round(sh*base.length/(1-sh)));
 const bag=[...base];for(let k=0;k<np;k++)bag.push(pls[k%pls.length]);
 const ring=[];for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){let t=bag[floor(hsh(i,j,11)*bag.length)];const r={i,j,t,x:(i+(hsh(i,j,12)-.5)*.5)*REG,z:(j+(hsh(i,j,13)-.5)*.5)*REG,yaw:hsh(i,j,14)*TAU};if(!i&&!j){r.t='over';r.x=r.z=0}regs.set(i*1000+j,r);REGL.push(r);if(max(abs(i),abs(j))==1)ring.push(r)}
 /* the first ring always has loot worth walking to; west stays wild for the sunset view */
 const w=ring.filter(r=>r.i>-1||r.j).sort((a,b)=>hsh(a.i,a.j,15)-hsh(b.i,b.j,15));(v2?NB_RING[nb]:land==0?['cabin','wreck','lamp','camp']:land==2?['barn','wreck','lamp','cabin','camp','cabin']:['barn','wreck','lamp','cabin','camp']).forEach((t,k)=>w[k].t=t);const wt=MAPK.w||'pine';reg(-1,0).t=wt;
 /* two rings out there is nothing built: the first walk is through the woods */
 for(const r of REGL){const k=max(abs(r.i),abs(r.j));if(k==2&&RT[r.t].clr&&r.t!='field'&&r.t!='meadow'&&!dens/* (with places added everywhere, 20c, they may stay) */&&hsh(r.i,r.j,16)<.6)r.t=MAPK.w||(hsh(r.i,r.j,17)<.5?'dead':'pine');if(rimDist(r.x,r.z)>-130&&RT[r.t].clr)r.t=wt;r.S=/barn|wreck|lamp|camp|cabin/.test(r.t);if(r.S)r.R=r.t=='barn'?13:r.t=='cabin'?8:6}farmhouses(map);
 const fld=v2&&map==4;if(fld)fieldHome(ring);buildLayout(land,dens);if(dens>2){const L=REGL.filter(r=>r.S);landSettle(L);landFirst(L,dens);landLess(amt)}if(dens)densePlaces(map,amt,dens);/* and many more places (20c) */fieldsBuild(fld);/* real fields (20b) */for(const r of REGL)if(r.S&&!r.xs)r.h=r.h0??hFeat(r.x,r.z);
 ITEMS=[];let id=0;const loc=(r,x,z,y)=>{const c=cos(r.yaw),s=sin(r.yaw);return[r.x+x*c+z*s,r.h+y,r.z-x*s+z*c]};const it=(k,p,o={})=>ITEMS.push({id:id++,k,p,yaw:hsh(id,3,5)*TAU,...o});
 const nv=REGL.filter(r=>r.S&&r.t!='lamp'&&hypot(r.x,r.z)>200&&hypot(r.x,r.z)<620).sort((a,b)=>hsh(a.i,a.j,90)-hsh(b.i,b.j,90))[0];if(nv)it('nvg',nv.t=='barn'?loc(nv,-2.4,-5.2,.65):nv.t=='wreck'?loc(nv,.1,-.8,.78):loc(nv,.3,-.4,.08));
 const inner=r=>max(abs(r.i),abs(r.j))==1;let gun=0;
 for(const r of REGL){const q=k=>hsh(r.i,r.j,40+k);if(r.t=='barn'){it('fork',loc(r,-3.9,-2,.95),{lean:1,yaw:r.yaw+PI/2});it('bar',loc(r,2.9,-3.9,.5));if(inner(r)||q(1)<.18)it('shotgun',loc(r,2.9,-3,.52),{ammo:2});if(q(2)<.5)it('flash',loc(r,3,-4.7,.53));if(q(7)<.75)it('tq',loc(r,2.75,-2.5,.5));if(q(8)<.16)it('helm',loc(r,3.2,-2.4,.52))}
  if(r.t=='wreck'){it('flash',loc(r,-.28,.1,.76));if(q(3)<.6)it('bar',loc(r,.5,-3.1,.05));if(q(4)<.1)it('revolver',loc(r,.28,.1,.76),{ammo:6});if(q(7)<.7)it('tq',loc(r,.3,-.1,.74));if(q(8)<.12)it('helm',loc(r,.2,-.85,.76))}
  if(r.t=='camp'){it('stick',loc(r,1.5,1.7,.42));it('axe',loc(r,3.9,1.3,.42));if(q(7)<.5)it('tq',loc(r,-.3,.5,.06));if(q(9)<.5)it('torch',loc(r,1.9,2.1,.06),{fuel:300,lit:0});if(inner(r)&&!gun++||q(5)<.15)it('revolver',loc(r,.2,.3,.1),{ammo:6})}
  if(r.t=='lamp'){it('stick',loc(r,1.1,1.1,.06));if(q(6)<.3)it('bar',loc(r,1.6,.95,.48))}
  if(r.t=='cabin'){it('flash',loc(r,-1.7,-1.5,.79));if(q(1)<.65)it('tq',loc(r,-1.9,-.8,.78));if(q(2)<.5)it('bar',loc(r,-1.6,-.6,.79));if(q(3)<.3)it('helm',loc(r,1.7,-1.6,.6));if(q(4)<.28)it('shotgun',loc(r,1.75,-2.3,.56),{ammo:2});else if(q(4)<.5)it('rifle',loc(r,1.75,-2.3,.56),{ammo:5})}
  if(edgeD(r.x,r.z)<WR-70)for(let k=0;k<(r.xs?1:5);k++){const x=r.x+(q(10+k)-.5)*REG,z=r.z+(q(20+k)-.5)*REG;if(!dens||!siteOpen(x,z,-2)&&waterAt(x,z)==null/* (what floats is worked on in every step) */)it('stick',[x,terrainH(x,z)+.06,z])}};buildProps(rng((SEED*40503+17)>>>0),land,REGL.filter(r=>r.S));farmLoot();if(PADS.size)for(const i of ITEMS)if(i.k=='stick'&&PADS.has(fgk(i.p[0],i.p[2]))&&structAt(i.p[0],i.p[2])==null)i.p[1]=terrainH(i.p[0],i.p[2])+.06;rasterMask()}
/* match options: which finds exist, and how many */
function applyOpts(o){o=o||{};const G_={shotgun:'guns',rifle:'guns',revolver:'guns',fork:'heavy',axe:'heavy',machete:'heavy',spear:'heavy',bat:'heavy',knife:'heavy',flash:'flash',tq:'med',nvg:'nvg',helm:'helm',bar:'heavy'};ITEMS=ITEMS.filter(i=>!(G_[i.k]&&o[G_[i.k]]===false));const a=o.amt??1;if(a==0)ITEMS=ITEMS.filter(i=>!G_[i.k]||hsh(i.id,1,91)<.5);
 if(a>=2){const S=REGL.filter(r=>r.S),add_=[];let id=20000;const K=['flash','tq','bar','axe','fork','revolver','helm','shotgun','tq','flash'];for(const r of S){for(let k=0;k<(a==3?5:2);k++){const n=K[floor(hsh(r.i,r.j,95+k)*K.length)];if(o[G_[n]]===false)continue;const[x,z]=toW(r,(hsh(r.i,r.j,97+k)-.5)*3.4,r.t=='barn'?2.5-k*1.6:r.t=='cabin'?-.2+k*.5:r.t=='wreck'?-3.2-k*.5:-2.6-k*.6);add_.push({id:id++,k:n,p:[x,r.h+.07,z],yaw:hsh(id,2,3)*TAU,...(n=='revolver'?{ammo:6}:n=='shotgun'?{ammo:2}:{})})}}ITEMS.push(...add_)}}
/* a place that is not in any world (Infinity, or so far off that a whole number and the next are the same): the lookups below count
   from cell to cell round it and would never come to an end, and the page with them (owner messages 214, 216). There is
   nothing there; whoever is there is brought back (88j mendEnt) */
const NOWHERE=1e6,nowhere=(x,z)=>!(abs(x)+abs(z)<NOWHERE);
function terrainH(x,z){if(nowhere(x,z))return 0;let h=baseH(x,z);if(XS.on){h=siteH(x,z,h);return PADS.size?padH(x,z,h):h}const i=round(x/REG),j=round(z/REG);for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){const r=reg(a,b);if(r&&r.S){const d=hypot(x-r.x,z-r.z);if(d<r.R+16)h=lerp(h,r.h,1-smooth(r.R,r.R+16,d))}}return PADS.size?padH(x,z,h):h}
function regionAt(x,z){if(nowhere(x,z))return[reg(0,0),1e9];const wx=x+26*n2(x/48,z/48+50),wz=z+26*n2(x/48+50,z/48);const i=round(wx/REG),j=round(wz/REG);let b=null,D=1e9;for(let q=j-1;q<=j+1;q++)for(let p=i-1;p<=i+1;p++){const r=reg(p,q);if(!r)continue;const d=hypot(wx-r.x,wz-r.z);if(d<D){D=d;b=r}}return[b||reg(0,0),D]}
const SP=TREES;
function treeAt(i,j){const x=(i+.5+(hsh(i,j,1)-.5)*.82)*TS,z=(j+.5+(hsh(i,j,2)-.5)*.82)*TS;const d0=hypot(x,z);if(d0<17)return null;
 const e=rimDist(x,z),ln=rimLean(i,j,x,z,e);/* a few dead ones lean out over the drop (21b) */if(e>-12&&!ln)return null;/* nothing tall blocks the sky at the rim */
 if(FLD.on&&!ln){const q=fieldTree(i,j,x,z);if(q!==undefined)return q}/* rows of trees, open fields (20b) */
 if(x<0&&x>-92&&abs(z)<-x*.5+7)return null;/* sunset window */
 if(maskAt(x,z,3)>.45||XS.on&&siteClear(x,z)||waterAt(x,z)!=null)return null;/* trails, the road, water and props stay open */if(ln){const s=ln[0],T_=TREES[ln[1]];return{x,z,y:terrainH(x,z)-.1,s,sp:ln[1],a:ln[2],tl:ln[3],tm:0,r:T_.r*s,H:T_.H*s,i,j}}
 const[r]=regionAt(x,z);let R=RT[r.t];if(FLD.on&&R.clr&&!r.S&&!r.wa)R=RT.mixed;/* a wood left between the fields */let den=(R.d+.2*n2(x/38+4,z/38))*MAPK.td*(r.S||r.wa||r.t=='over'?MAPK.pd??1:1);if(R.clr){const d=hypot(x-r.x,z-r.z)+6*n2(x/16,z/16),cl=clrOf(r);if(d<cl)return null;if(r.t=='field'&&d<cl+16)den=.3}
 if(e>-70)den*=.35+.65*smooth(-40,-70,e);
 if(n2(x/55+80,z/55)>MAPK.gl)return null;/* glades */if(n2(x/23+9,z/23+40)>.7)return null;if(hsh(i,j,3)>den)return null;if(XS.v>3&&onFace(x,z))return null;/* none out of the face of a cliff (22i) */
 let sp=R.s[floor(hsh(i,j,4)*R.s.length)];if(e>-70&&TREES[sp].H>14)sp=hsh(i,j,10)<.5?9:12;/* only low snags near the edge */
 const s=.70+.62*pow(hsh(i,j,5),1.4),T_=TREES[sp];if(e>-44&&domeTab(domeLine().R,atan2(z,x))-d0<T_.H*s+1.4)return null;/* none so near the dome (21e) that it touches it, not even when it falls */return{x,z,y:terrainH(x,z),s,sp,a:hsh(i,j,6)*TAU,tl:(hsh(i,j,7)-.5)*(hsh(i,j,9)<.06||T_.dead?.5:.1),tm:(hsh(i,j,8)-.5)*(hsh(i,j,9)<.06||T_.dead?.5:.1),r:T_.r*s,H:T_.H*s,i,j}}
const chunks=new Map();let chunkClock=0;
function chunk(cx,cz){const k=cx*4096+cz;let c=chunks.get(k);if(c){c.use=chunkClock;return c}
 c={cx,cz,use:chunkClock,tc:new Array(TC*TC).fill(null),trees:[],rocks:[],logs:[],gl:null,lod:-1,ymin:1e9,ymax:-1e9,props:PCH.get(k)||[]};
 for(let j=0;j<TC;j++)for(let i=0;i<TC;i++){const t=treeAt(cx*TC+i,cz*TC+j);if(t&&!treeGone(t)/* (88t) */){t.cu=treeCutOf(t);c.tc[j*TC+i]=t;c.trees.push(t);c.ymin=min(c.ymin,t.y);c.ymax=max(c.ymax,t.y+t.H)}}
 for(const p of c.props){c.ymin=min(c.ymin,p.y);c.ymax=max(c.ymax,p.y+PT[p.k].r*2.5)}
 const r=rng((hsh(cx,cz,30)*4e9)>>>0);const ox=cx*CH,oz=cz*CH;const[rg]=regionAt(ox+32,oz+32);
 /* where loose things may lie: not on trails, water, props, buildings or over the rim */
 const ok=(x,z,m)=>{if(rimDist(x,z)>-4-m||FLD.on&&fieldAt(x,z).k||lootAt(x,z,m*1.4+.35,1)/* never on top of something to find (39c-loot) */)return 0;if(hypot(x,z)<14||x<0&&x>-30&&abs(z)<9)return 0;if(maskAt(x,z,0)>.2||maskAt(x,z,2)>.2||waterAt(x,z)!=null||spNear(x,z,m)||natNear(x,z,m))return 0;for(const p of propsAt(x,z))if(hypot(p.x-x,p.z-z)<PT[p.k].r+m+.5)return 0;if(holeNear(x,z,m+.5))return 0;if(XS.on)return!siteOpen(x,z,m);const[g]=regionAt(x,z);return!(g.S&&hypot(x-g.x,z-g.z)<g.R+3+m)};
 /* (dens 2: one that is left out, for a house or a thing that lies there, changes nothing about the others: 20g) */const sm=XS.v>2;
 const nr=floor((RT[rg.t].rk||1)*(4+r()*6));for(let i=0;i<nr;i++){const x=ox+r()*CH,z=oz+r()*CH,big=r();const s=big<.14?1.5+r()*1.7:big<.45?.7+r()*.8:.22+r()*.45;const k=[s*(.8+.5*r()),s*(.6+.4*r()),s*(.8+.5*r())],yw=r()*TAU,v=floor(r()*3),y0=sm?r():0;if(!ok(x,z,s)||XS.v>3&&onFace(x,z))continue;c.rocks.push({x,z,y:terrainH(x,z)-k[1]*(.12+.25*(sm?y0:r())),k,yaw:yw,v,c:cos(yw),s:sin(yw)})}
 /* outcrops and the rubble under cliffs: big boulders in clusters */
 for(const C of ROCKC){if(C.x+C.r+8<ox||C.x-C.r-8>ox+CH||C.z+C.r+8<oz||C.z-C.r-8>oz+CH)continue;const q=rng(C.seed);for(let i=0;i<C.n;i++){const a=q()*TAU,d=sqrt(q())*C.r,x=C.x+cos(a)*d,z=C.z+sin(a)*d,s=C.s*(i?.6+q()*1.1:1.4+q()*.8);const k=[s*(.9+.5*q()),s*(.55+.45*q()),s*(.9+.5*q())],yw=q()*TAU,v=floor(q()*3),y0=sm?q():0;if(floor(x/CH)!=cx||floor(z/CH)!=cz||rimDist(x,z)>-6||waterAt(x,z)!=null||spNear(x,z,max(k[0],k[2]))||lootAt(x,z,max(k[0],k[2])*1.1+.3,1))continue;c.rocks.push({x,z,y:terrainH(x,z)-k[1]*(.22+.2*(sm?y0:q())),k,yaw:yw,v,c:cos(yw),s:sin(yw),big:1});c.ymax=max(c.ymax,terrainH(x,z)+k[1])}}
 const nl=r()*4+(rg.t=='dead'?4:1)|0;for(let i=0;i<nl;i++){const x=ox+r()*CH,z=oz+r()*CH,l=4+r()*8,rd=.16+r()*.34*(l/10),yw=r()*TAU;if(!ok(x,z,l/2)||RT[rg.t].clr>30)continue;const dx=sin(yw)*l/2,dz=cos(yw)*l/2,ya=terrainH(x-dx,z-dz)+rd*.62,yb=terrainH(x+dx,z+dz)+rd*.62,ym=terrainH(x,z)+rd*.4;const lift=max(0,ym-(ya+yb)/2);if(abs(ya-yb)>l*.5||STAND.v&&logOff(x-dx,ya+lift,z-dz,x+dx,yb+lift,z+dz,rd))continue;c.logs.push({x,z,l,r:rd,yaw:yw,a:[x-dx,ya+lift,z-dz],b:[x+dx,yb+lift,z+dz]})}
 const ns=r()*3|0;for(let i=0;i<ns;i++){const x=ox+r()*CH,z=oz+r()*CH,s=.5+r()*.55,h=.5+r()*.6,a0=sm?r():0;if(ok(x,z,1)&&RT[rg.t].d>.1)c.rocks.push({x,z,y:terrainH(x,z),k:[s,h,s],yaw:(sm?a0:r())*6,v:3,c:1,s:0,st:1})}
 /* some trees keep a thick branch at head height: duck, or it will put you on your back */c.limbs=[];for(const t of c.trees){if(t.r<.22||t.sp==1||t.sp==5||t.sp==12||hsh(t.i,t.j,61)>.13)continue;const a=hsh(t.i,t.j,62)*TAU,l=1.5+hsh(t.i,t.j,63)*1.5,h=1.42+hsh(t.i,t.j,64)*.35,TK=trunkOf(t),tq=trunkAt(TK,trunkAtY(TK,t.y+h))/* on the real trunk, however it leans and bends (45-climb) */,x=tq.c[0]+sin(a)*tq.r*.7,z=tq.c[2]+cos(a)*tq.r*.7,ex=x+sin(a)*l,ez=z+cos(a)*l;const y=max(terrainH(x,z),terrainH(ex,ez))+h;if(y-min(terrainH(x,z),terrainH(ex,ez))>2.3)continue;const b={x,y,z,a,l,ex,ez,tree:t};b.id=rkey({x:(x+ex)/2,z:(z+ez)/2});if(!GONE.has(b.id))c.limbs.push(b)}
 /* rocks, logs and stepping stones in the rivers (35-rivers) */{const w=riverChunk(cx,cz);if(w){for(const q of w.rocks){c.rocks.push(q);c.ymax=max(c.ymax,q.y+q.k[1]);c.ymin=min(c.ymin,q.y)}for(const l of w.logs)c.logs.push(l);if(w.ends.length)c.clogs=[...c.logs,...w.ends]}}
 rimChunk(c);/* the broken lip of the cliff at the end of the world (21b-rim) */
 c.br=treeBranches(c);
 c.rocks=c.rocks.filter(q=>!GONE.has(rkey(q)));chunks.set(k,c);return c}
const GONE=new Set(),rkey=r=>round(r.x*20)+'_'+round(r.z*20);
/* removes a rock, or a branch (branch ids are keys of the same form), here and in every client: see breakBranch */
function takeRock(x,z){const k=rkey({x,z});GONE.add(k);const c=cAt(x,z);c.rocks=c.rocks.filter(q=>rkey(q)!=k);looseDrop(k,x,z);dropBranch(k,x,z);bakeDirty(x,z)}
const cAt=(x,z)=>chunk(floor(x/CH),floor(z/CH));
function treesNear(x,z,f){if(nowhere(x,z))return;const i=floor(x/TS),j=floor(z/TS);for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){const cx=floor(a/TC),cz=floor(b/TC),t=chunk(cx,cz).tc[(b-cz*TC)*TC+a-cx*TC];if(t)f(t)}}
function solids(x,z,R,f){if(nowhere(x,z)||!(R<1e4))return;const a=floor((x-R)/CH),b=floor((x+R)/CH),c=floor((z-R)/CH),d=floor((z+R)/CH);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)f(chunk(i,j))}
function limbHit(x,y0,y1,z){/* branch crossing a body between two heights */let h=null;solids(x,z,3.2,c=>{for(const b of c.limbs){if(b.y<y0||b.y>y1)continue;const dx=b.ex-b.x,dz=b.ez-b.z,t=((x-b.x)*dx+(z-b.z)*dz)/(b.l*b.l);if(t<.04||t>.92)continue;if(hypot(x-b.x-dx*t,z-b.z-dz*t)<.27){h=b;h.t=t}}});return h}
/* places to sit: [x, y, z, facing] */
function seatNear(p,R){const c=[],r=structAt(p[0],p[2]);if(r){const S_=r.t=='lamp'?[[1.58,.44,-.15,-PI/2],[1.58,.44,.55,-PI/2]]:r.t=='camp'?[[3.65,.42,1.36,PI],[4.25,.42,1.2,PI]]:[];for(const s of S_){const[x,z]=toW(r,s[0],s[2]);c.push([hypot(x-p[0],z-p[2]),[x,r.h+s[1],z,r.yaw+s[3]]])}}
 propSeats(p,R,c);let b=null,bd=R;for(const[d,s]of c)if(d<bd&&!(typeof G!='undefined'&&G.ents.some(e=>e.seat&&e.seat[0]==s[0]&&e.seat[2]==s[2]))){bd=d;b=s}return b}
function structAt(x,z){if(nowhere(x,z))return null;if(XS.on)return siteWithin(x,z,11);const i=round(x/REG),j=round(z/REG);for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){const r=reg(a,b);if(r&&r.S&&hypot(x-r.x,z-r.z)<11)return r}return null}
const HOUSE={barn:BARN,cabin:CABIN,house:FARMH};
const toLoc=(r,x,z)=>{const c=cos(r.yaw),s=sin(r.yaw),X=x-r.x,Z=z-r.z;return[X*c-Z*s,X*s+Z*c]},toW=(r,x,z)=>{const c=cos(r.yaw),s=sin(r.yaw);return[r.x+x*c+z*s,r.z-x*s+z*c]};
/* is there room under this log here (its underside at u)? */
const logGap=(l,x,z,u)=>u>terrainH(x,z)+.1;
/* highest walkable surface; y = feet height (roofs and tops only count when you are above them) */
/* (surf.lie: for somebody lying there, the height of the ground they are on; what stands higher than they can crawl over is beside them, never under them: 42d lieOver) */
function surf(x,z,y){let h=terrainH(x,z),kind='earth';/* down a well or a pit: its bottom (22h; surf.nh: for the creatures, too big for it; 2: for their feet, which go in to the knee) */if(surf.nh!=1){const b=holeFloor(x,z,y,h);if(b!=null)h=surf.nh?max(b,h-.7):b}const h0=h;solids(x,z,4,c=>{for(const r of c.rocks){const dx=x-r.x,dz=z-r.z;if(dx*dx+dz*dz>max(r.k[0],r.k[2])**2)continue;const u=(dx*r.c-dz*r.s)/r.k[0],w=(dx*r.s+dz*r.c)/r.k[2],q=u*u+w*w;if(r.st){if(q<1.1){const t=r.y+r.k[1]*.93;if(t>h&&!lieOver(t,h0)){h=t;kind='wood'}}continue}if(q<.93){const t=r.y+r.k[1]*.93*sqrt(1-q/.93*.96);if(t>h&&!lieOver(t,h0)){h=t;kind='rock'}}}
  for(const l of c.clogs||c.logs){const dx=l.b[0]-l.a[0],dz=l.b[2]-l.a[2],t=((x-l.a[0])*dx+(z-l.a[2])*dz)/(l.l*l.l);if(t<0||t>1)continue;const d=hypot(x-l.a[0]-dx*t,z-l.a[2]-dz*t),R=l.r*(1-.25*t);if(d<R){const m=lerp(l.a[1],l.b[1],t),q=m+sqrt(R*R-d*d);if(l.fe&&m-R>y+1.9)continue;/* (a felled tree that hangs in another, high over them: 88t) *//* (a body lying under a log is not on it: surf.und, 41-ragdoll logsOver) */if(surf.und!=null&&m>y+surf.und&&logGap(l,x,z,m-R)||lieOver(q,h0))continue;if(q>h){h=q;kind='wood'}}}});
 const s=structAt(x,z);if(s){const[u,w]=toLoc(s,x,z);if(s.t=='wreck'){const c=carStand(u,w,carThing&&y<s.h+1.55,carG(s)),t=s.h+c;if(c!=null&&!(lowOf()<1&&y<s.h+.6)&&t>h&&!lieOver(t,h)){h=t;kind='metal'}}
  const H_=HOUSE[s.t];if(H_&&abs(u)<H_.w+.25&&abs(w)<H_.l+.25){const t=s.h+H_.top-(H_.top-H_.h)*abs(u)/H_.w+.08-roofSag(s,u,w);if(y>t-.7&&t>h&&!roofOpen(s,u,w)){h=t;kind='wood'}if(s.t=='cabin'){if(s.h+.04>h){h=s.h+.04;kind='wood'}}else if(H_.fl&&abs(u)<H_.w+.06&&abs(w)<H_.l+.06&&s.h+H_.fl>h){h=s.h+H_.fl;kind='wood'}for(const[t,x,z,X,Z,top,un]of boxR(s))if(t==s.t&&top<1.3&&!(un&&(lowOf()<1?y<s.h+top-.12:y+lowOf()<s.h+un))&&abs(u-x)<X+.02&&abs(w-z)<Z+.02&&y>s.h+top-.32&&s.h+top>h&&!lieOver(s.h+top,h)){h=s.h+top;kind='wood'}}
  if(s.ru){const t=s.h+ruinTop(s,u,w);if(t>h){h=t;kind='wood'}}/* what is left of a house (88u) */
  if(s.t=='house'&&abs(u)<3.75&&w>4.85&&w<7.02){const p=s.h+farmPorchY(w)+.02;if(y>p-.5&&p>h){h=p;kind='wood'}else if(y>s.h-.35&&s.h+.16>h){h=s.h+.16;kind='wood'}}else if(s.t=='house'&&w>=7.02&&w<7.32&&abs(u)<.85&&y>s.h-.35&&s.h+.06>h){h=s.h+.06;kind='wood'}
  if(s.t=='camp'&&carThing&&abs(u)<1.12&&abs(w)<1.22&&tentUp(s)){/* what is thrown at the tent slides off its cloth */const t=s.h+tentRoof(u);if(y>t-.3&&t>h)h=t}}
 h=propSurf(x,z,y,h);if(propSurf.kind)kind=propSurf.kind;else if(kind=='earth'){const wl=waterAt(x,z);if(wl!=null&&wl>h){kind='water';/* a frozen pond, for whoever is on top of it (20e) */if(SEA.n&&y>wl-.4&&iceHolds(x,z,WAo)){h=wl+.02;kind='ice'}}}
 surf.kind=kind;/* somebody's feet: over the bodies that lie there (88p) */if(surf.bod)h=bodyTop(x,z,y,h);return h}
/* the walls as lines in the building's own frame; holes: [side, from z, to z] in the side walls. What is open to the eye is open to walk through (test-gaps) */
const segOf=(B,holes=[])=>{const S=[[-B.w,-B.l,B.w,-B.l],[-B.w,B.l,-B.door,B.l],[B.door,B.l,B.w,B.l]];for(const s of[-1,1]){let z=-B.l;for(const h of holes.filter(h=>h[0]==s).sort((a,b)=>a[1]-b[1])){S.push([s*B.w,z,s*B.w,h[1]]);z=h[2]}S.push([s*B.w,z,s*B.w,B.l])}return S};
/* (and the leaves of their doors, standing open) */const barnSeg=[...segOf(BARN,[[-1,1.05,2.45],...BARN_HOLES]),[-3.3,6.95,-2.05,6.95],[1.93,7.56,3.3,6.78]],cabinSeg=[...segOf(CABIN),[-.8,3.52,-1.12,3.86]],SEG={barn:barnSeg,cabin:cabinSeg,house:FARMH_SEG};
/* horizontal collision: slide around trunks, walls, posts */
/* young trees in the undergrowth are small, but they are still in the way */
function sapsNear(x,z,f){const a=floor(x/TL),b=floor(z/TL);for(const i of x-a*TL<.7?[a,a-1]:a*TL+TL-x<.7?[a,a+1]:[a])for(const j of z-b*TL<.7?[b,b-1]:b*TL+TL-z<.7?[b,b+1]:[b]){const t=tile(i,j);if(!t.sap)t.sap=t.o.filter(o=>o[0]==5||o[0]==8);for(const o of t.sap)f(o)}}
const BOXES=[['wreck',0,0,CAR.w,CAR.l,.92,CARUN],['wreck',1.13,.60,.2,.1,.95,CARUN],['wreck',1.5,.43,.2,.1,.95,CARUN],/* (its open door) */...CAR_WHEELS.map(([x,z,X,Z])=>['wreck',x,z,X,Z,.7]),['lamp',1.65,.2,.24,.85,.85],
 /* what stands in the barn and the cabin (02-meshes draws it): the posts that hold up the roof, table and hay; bed, table, stool, stove
    and its pipe. [building, x, z, half width, half length, top, room under it if any]. You stop at them; what is low enough can be jumped onto (surf) */
 ...[-4.48,0,4.48].flatMap(x=>[-6.45,0,6.45].filter(z=>x||z<1).map(z=>['barn',x,z,.11,.11,3.3])),['barn',2.9,-3.6,.8,1.6,.5,.4],...BARN_HAY.map(([x,y,z])=>['barn',x,z,.54,.42,y+.27]),
 ['cabin',1.75,-2.2,.72,.95,.66,.42],['cabin',-1.8,-1.2,.55,.85,.75,.66],['cabin',-1.2,.4,.18,.18,.42],['cabin',2.2,1.9,.27,.27,1.1],['cabin',2.2,1.9,.1,.1,4],...FARMH_BOX];
/* the same test for a hand, a foot or a fallen body, in the creature's own scale */
/* (only a real push is written back: p*k/k is not always p to the last bit, and a ragdoll reads any change as a collision that eats its speed) */
const clearOf=(p,r,k)=>{const l0=collide.low;collide.low=r*k;const w=collide([p[0]*k,p[1]*k,p[2]*k],r*k);collide.low=l0;const x=w[0]/k,z=w[2]/k;if(abs(x-p[0])>1e-7||abs(z-p[2])>1e-7){p[0]=x;p[2]=z}return p};
function collide(p,rad){collide.n=null;if(rad<.5&&rad>.2)sapsNear(p[0],p[2],o=>{const dx=p[0]-o[1],dz=p[2]-o[3],d=hypot(dx,dz),R=.05+o[4]*.2+rad*.6;if(d<R&&d>1e-4&&p[1]<o[2]+2){p[0]=o[1]+dx/d*R;p[2]=o[3]+dz/d*R;collide.n=[dx/d,dz/d];collide.thin=1}});treesNear(p[0],p[2],t=>{if(p[1]>t.y+t.H*.6)return;const dx=p[0]-t.x,dz=p[2]-t.z,d=hypot(dx,dz),R=t.r*1.05+rad;if(d<R&&d>1e-4){p[0]=t.x+dx/d*R;p[2]=t.z+dz/d*R;collide.n=[dx/d,dz/d];collide.thin=t.r<.13}});
 const s=structAt(p[0],p[2]);if(s){let[u,w]=toLoc(s,p[0],p[2]),ch=0;if(SEG[s.t]&&p[1]<s.h+HOUSE[s.t].h-.4)for(const[a,b,c,d]of segR(s)){const X=c-a,Z=d-b,t=clamp(((u-a)*X+(w-b)*Z)/(X*X+Z*Z)),e=u-a-X*t,f=w-b-Z*t,D=hypot(e,f),th=s.t=='cabin'?.15:s.t=='house'?.10:.06,R=th+(t>0&&t<1||abs(a+X*t)>HOUSE[s.t].w-.01&&abs(b+Z*t)>HOUSE[s.t].l-.01?rad:/* the edge of a doorway or a hole: shoulders turn, and only the body itself has to clear it (a door more than a metre wide let you through in its middle third) */rad>.35?rad*.78:min(rad,.2));if(D<R&&D>1e-4){u+=e/D*(R-D);w+=f/D*(R-D);ch=1}}
  if(s.t=='lamp'){const D=hypot(u,w),R=rad+.12;if(D<R&&D>1e-4){u*=R/D;w*=R/D;ch=1}}/* solid boxes: you stop at their sides unless you are already up on them */for(const[t,x,z,X,Z,top,un]of boxR(s))if(t==s.t&&p[1]<s.h+top-.3&&!(carThing&&t=='wreck')&&!(un&&p[1]+lowOf()<s.h+un+(lowOf()<1?.04:0))){const a=u-x,b=w-z,r=min(rad,.45),px=X+r-abs(a),pz=Z+r-abs(b);if(px>0&&pz>0){if(px<pz)u+=(a<0?-1:1)*px;else w+=(b<0?-1:1)*pz;ch=1}}if(ch){const q=toW(s,u,w),x=q[0]-p[0],z=q[1]-p[2],d=hypot(x,z);if(d>1e-4){collide.n=[x/d,z/d];collide.thin=0}p[0]=q[0];p[2]=q[1]}}
 propCollide(p,rad,collide);holeCollide(p,rad);/* (22h) */
 /* past the rim there is only the drop; this bound is far out over the chasm */const D_=hypot(p[0],p[2]),M_=WORLD_R+90;if(D_>M_){p[0]*=M_/D_;p[2]*=M_/D_}return p}
function rayTree(a,b,rad=0){/* is the line blocked by a trunk / wall / hill */const D=dist(a,b),n=ceil(D/2.6);let hit=null,ht=1;for(let i=0;i<=n;i++){const t=i/n,p=mix3(a,b,t);if(terrainH(p[0],p[2])>p[1]+.1)return{t,hill:1};if(i&&i<n&&propHit(p,0))return{t,prop:1};treesNear(p[0],p[2],q=>{const dx=b[0]-a[0],dz=b[2]-a[2],L2=dx*dx+dz*dz||1,u=clamp(((q.x-a[0])*dx+(q.z-a[2])*dz)/L2);if(hypot(a[0]+dx*u-q.x,a[2]+dz*u-q.z)<q.r+rad&&u<ht&&u>.02&&u<.98){ht=u;hit={t:u,tree:q}}});if(hit)return hit}return treeHides(a,b)?{t:.5,log:1}:null}
/* camera sweep: how far can a small ball travel from a to b before it touches anything solid? (sweep.thru: logs do not count) */
function sweep(a,b,rad){const D=dist(a,b);if(D<.02)return 1;const n=max(2,ceil(D/.14));let pu=null,pw=0,pr=null,py=a[1];/* (from inside the tent its cloth is no wall to the eye that is in there) */const rA=structAt(a[0],a[2]),inT=sweep.cloth||rA&&rA.t=='camp'&&(q=>abs(q[0])<1.1&&abs(q[1])<1.2&&a[1]-rA.h<tentRoof(q[0]))(toLoc(rA,a[0],a[2]));for(let i=0;i<=n;i++){const t=i/n,p=mix3(a,b,t);let hit=p[1]<terrainH(p[0],p[2])+rad*.8||propHit(p,rad);if(!hit)treesNear(p[0],p[2],q=>{const h=p[1]-q.y;if(h<q.H*.8&&hypot(p[0]-q.x,p[2]-q.z)<(h<1.2?q.r*(1+.45*(1-h/1.2)):trunkR(max(0,h),q.H,q.r))+rad)hit=true});
  if(!hit)solids(p[0],p[2],3.5,c=>{for(const r of c.rocks){const dx=p[0]-r.x,dz=p[2]-r.z,m=max(r.k[0],r.k[2])+rad;if(dx*dx+dz*dz>m*m)continue;const u=(dx*r.c-dz*r.s)/(r.k[0]+rad),w=(dx*r.s+dz*r.c)/(r.k[2]+rad),v=(p[1]-r.y)/(r.k[1]+rad);if(u*u+w*w+v*v<.96)hit=true}if(!sweep.thru)for(const l of c.clogs||c.logs){const dx=l.b[0]-l.a[0],dy=l.b[1]-l.a[1],dz=l.b[2]-l.a[2],q=clamp(((p[0]-l.a[0])*dx+(p[1]-l.a[1])*dy+(p[2]-l.a[2])*dz)/(dx*dx+dy*dy+dz*dz));if(hypot(p[0]-l.a[0]-dx*q,p[1]-l.a[1]-dy*q,p[2]-l.a[2]-dz*q)<l.r+rad)hit=true}});
  const r=hit?null:structAt(p[0],p[2]);if(r&&!(sweep.car&&r.t=='wreck')){const[u,w]=toLoc(r,p[0],p[2]),y=p[1]-r.h,B=HOUSE[r.t];if(B){if(y<B.h+.1)for(const[x0,z0,x1,z1]of segR(r)){const X=x1-x0,Z=z1-z0,q=clamp(((u-x0)*X+(w-z0)*Z)/(X*X+Z*Z));if(hypot(u-x0-X*q,w-z0-Z*q)<rad+(r.t=='cabin'?.16:r.t=='house'?.11:.06))hit=true}if(r.t=='house'?farmSweep(u,w,y,rad,r):holeSweep(r,u,w,y,rad))hit=true;for(const[t,x,z,X,Z,top,un]of boxR(r))if(t==r.t&&abs(u-x)<X+rad&&abs(w-z)<Z+rad&&y<top+rad&&!(un&&y<un-rad*.5))hit=true;if(r.t!='house'&&y>LINTEL[r.t]&&y<B.h+.1&&abs(u)<B.door+.1&&abs(w-B.l)<rad+.1)hit=true;if(abs(u)<B.w+.4&&abs(w)<B.l+.45){const ry=B.top-(B.top-B.h)*abs(u)/B.w;if(abs(y-ry)<rad+.12&&!roofOpen(r,u,w))hit=true;if(y>B.h&&y<ry&&abs(abs(w)-B.l)<rad+.1)hit=true}}
   if(r.ru&&ruinHit(r,u,w,y,rad))hit=true;if(r.t=='wreck'&&carIn(u,y,w,rad,carG(r)))hit=true;if(r.t=='lamp'&&(hypot(u,w)<.1+rad&&y<4.4||abs(u-1.65)<.25+rad&&abs(w-.2)<.9+rad&&y<.9+rad))hit=true;if(r.t=='camp'&&!inT&&abs(u)<1.15+rad&&abs(w)<1.25+rad&&y<tentRoof(u)+rad&&tentUp(r))hit=true}
  if(hit)return max(0,(i-1)/n)}return 1}
/* terrain meshes */
const GI={};function gridIndex(n){if(GI[n])return GI[n];const a=[],w=n+3;for(let z=0;z<n+2;z++)for(let x=0;x<n+2;x++){const i=z*w+x;a.push(i,i+w,i+1,i+1,i+w,i+w+1)}const b=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(a),gl.STATIC_DRAW);return GI[n]={b,n:a.length}}
function terrainMesh(c,n){const w=n+3,st=CH/n,W=w+2,ox=c.cx*CH,oz=c.cz*CH,H=new Float32Array(W*W);
 for(let j=0;j<W;j++)for(let i=0;i<W;i++)H[j*W+i]=terrainH(ox+(i-2)*st,oz+(j-2)*st);const rm=c.rim?rimGround(ox,oz,st,W,H):null;/* where the land ends (21c) */
 const SN=SEA.n==WINTER?snowGrid(ox,oz,st,W,H):null;/* the snow lies on top (20c) */
 /* vertex: position, normal, baked ambient occlusion (trees, rocks and props darken the ground around them) */
 const B=new ArrayBuffer(w*w*(SN?17:16)),f=new Float32Array(B,0,w*w*4),b=new Int8Array(B),ub=new Uint8Array(B);let lo=1e9,hi=-1e9;
 const near=[];solids(ox+32,oz+32,40,q=>{for(const t of q.trees)near.push([t.x,t.z,t.r,t.H,TREES[t.sp].dead?.45:1]);for(const r of q.rocks)if(r.k[0]>.5)near.push([r.x,r.z,max(r.k[0],r.k[2])*.9,-r.k[1],1])});
 for(const p of c.props){const T=PT[p.k];near.push([p.x,p.z,T.r*.75,-T.r*.6,1])}
 const grid=new Map();for(const q of near){const gk=floor(q[0]/8)*4096+floor(q[1]/8);let a=grid.get(gk);if(!a)grid.set(gk,a=[]);a.push(q)}
 const aoAt=(x,z)=>{let o=0;const gx=floor(x/8),gz=floor(z/8);for(let J=gz-1;J<=gz+1;J++)for(let I=gx-1;I<=gx+1;I++){const a=grid.get(I*4096+J);if(!a)continue;for(const[tx,tz,r,H,k]of a){const d=hypot(x-tx,z-tz);if(H>0){/* a tree: dark at the foot, a soft pool under the crown */o+=.55*exp(-max(0,d-r)*2.2)+.32*k*exp(-d*d/(H*H*.022+1))}else o+=.6*exp(-max(0,d-r)*1.6)*min(1,-H)}}return clamp(1-o,.3,1)};
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i,sk=i==0||j==0||i==w-1||j==w-1;const ci=clamp(i,1,w-2),cj=clamp(j,1,w-2),Q=(cj+1)*W+ci+1;let y=H[Q],x=ox+(ci-1)*st,z=oz+(cj-1)*st;if(rm){const v=rm(ci+1,cj+1,x,z,y);if(v)[x,y,z]=v}
  f[k*4]=x;f[k*4+1]=sk?y-st*1.2-(c.rim?14:.5):y;f[k*4+2]=z;lo=min(lo,y);hi=max(hi,y);
  const N=norm([H[Q-1]-H[Q+1],2*st,H[Q-W]-H[Q+W]]);b[k*16+12]=N[0]*127;b[k*16+13]=N[1]*127;b[k*16+14]=N[2]*127;ub[k*16+15]=aoAt(x,z)*255;if(SN)ub[w*w*16+k]=min(255,SN[Q]*400)}
 if(c.gl){gl.deleteVertexArray(c.gl.va);gl.deleteBuffer(c.gl.vb)}const va=gl.createVertexArray(),vb=gl.createBuffer(),ix=gridIndex(n);gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,B,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,12);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.UNSIGNED_BYTE,true,16,15);if(SN){gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,1,w*w*16)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix.b);gl.bindVertexArray(null);c.gl={va,vb,n:ix.n};c.lod=n;c.lo=lo;c.hi=hi}
/* undergrowth tiles */
const tiles=new Map(),TL=16;
function tile(tx,tz){const k=tx*8192+tz;let t=tiles.get(k);if(t){t.use=chunkClock;return t}const r=rng((hsh(tx,tz,60)*4e9)>>>0),o=[];const n=15,c=TL/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=tx*TL+(i+r())*c,z=tz*TL+(j+r())*c,a=r(),b=r(),yw=r()*TAU,d=n2(x/13+7,z/13),e=n2(x/22,z/22+30);let ty=-1,s=1;const[g]=a<.9?regionAt(x,z):[reg(0,0)];const st=structAt(x,z);if(st){const[u,w]=toLoc(st,x,z),sk=HOUSE[kindWas(st)];if(sk&&abs(u)<sk.w+.4&&abs(w)<sk.l+.4||kindWas(st)=='house'&&abs(u)<4.9&&w>-6.3&&w<8.4||st.t=='wreck'&&abs(u)<1.1&&abs(w)<2.4||st.t=='camp'&&hypot(u-1,w)<3)continue}
  const open=RT[g.t].clr>30&&!FLD.on,fg=FLD.on?fieldGrow(x,z,a,b):undefined;if(fg===0)continue;if(fg){ty=fg[0];s=fg[1]}else if(open){if(a<.85){ty=1;s=.9+b*1.1}}else if(XS.v>2&&g.t=='scrub'&&a>.075&&a<.62&&e>-.35){/* (between the clearings of open country it is grass too, only lower and with gaps: 20g) */ty=1;s=.6+b*.9}else if(d>.12&&a<.5){ty=0;s=.42+b*.55}else if(e>.05&&a<.62){ty=1;s=.5+b*.6}else if(a<.04){ty=2;s=.6+b*.7}else if(a>.965){ty=3;s=1}else if(a>.945){ty=4;s=.045+b*b*.17}else if(a>.915&&g.t!='dead'){if(r()>.28)continue;/* young spruce are rare now, and kept small */ty=b<.5?5:8;s=b<.5?.05+b*.22:.12+b*.18}else if(a>.90){ty=6;s=.8+b*.8}else if(a>.855||g.t=='thicket'&&a>.80){ty=7;s=.45+b*.5}else if(a<.075){ty=2;s=.5+b*.5}
  if(ty<0||lootAt(x,z,ty==1?.3:ty==5||ty==8?.8:.5))continue;/* (nothing grows over what lies there to be found) */const re=rimDist(x,z);if(re>-2||waterAt(x,z)!=null)continue;/* towards the rim the green gives way to loose stone */if(re>-34&&hsh(round(x*50),round(z*50),170)<smooth(-32,-13,re)){if(b>.34)continue;ty=4;s=.04+b*.7}{const mk=maskAt(x,z,0)+maskAt(x,z,2),cl=maskAt(x,z,3);if(mk>.7||mk>.3&&ty!=1||cl>.55&&ty!=1&&ty!=0&&ty!=3)continue}let cl=0;for(const p of propsAt(x,z))if(hypot(p.x-x,p.z-z)<PT[p.k].clear*(ty==1||ty==0?.6:1))cl=2;if(cl||holeNear(x,z,ty==1||ty==0?.3:1.2))continue;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<t.r+.25)cl=1});if(cl&&ty!=0)continue;if((ty==3||ty==4)&&GONE.has(rkey({x,z})))continue;/* somebody took it (23b) */const y=terrainH(x,z);const h=.4,nx=(terrainH(x-h,z)-terrainH(x+h,z))/(2*h),nz=(terrainH(x,z-h)-terrainH(x,z+h))/(2*h);/* nothing grows out of a rock face */if(hypot(nx,nz)>1.25)continue;const R=m3m(basis(ty==5||ty==8?[0,1,0]:[nx,1,nz],[sin(yw),0,cos(yw)]),I3),q=m3q(R);o.push([ty,x,y-(ty==4?s*.2:ty==3?-.016:.02)-(ty==3?0:min(.2,.34*max(0,hypot(nx,nz)-.25)*s))/* on a steep side its foot is in the ground, not over it */,z,s,q,b])}
 if(FLD.on)fieldTile(tx,tz,o);t={o,use:chunkClock};tiles.set(k,t);return t}


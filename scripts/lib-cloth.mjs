// Shared by the clothes test (test-outfit-fit) and the clothes pictures (shots-cloth): the game's own poses captured from
// its frames, a look's meshes built as the game builds them, and what the vertex shader does to them (13-charshader).
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {skin} from './lib-body-raster.mjs';

/* a person driven through the game's own frames, bone matrices copied at chosen moments: __poses(ap, few).
   few: only the poses of the test's short round (SHORT_POSES), in a third of the time */
export const SHORT_POSES = ['stand', 'run11', 'crouch', 'torch', 'crawl19', 'swim29', 'dead35', 'held19'];
export const POSES_JS = `window.__poses=(ap,few)=>{const h=G.me;h.ap=ap;h.lt=null;h.tool=null;refreshHold(h);if(window.__away==null){window.__away=1;window.__home=[...h.pos];
  for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}}
  const fresh=()=>{G.phase='play';G.winner=null;G.t=min(G.t,G.len*.3);Object.assign(h,{state:'ok',frozen:0,deadT:0,torn:null,st:0,life:maxLife(h),vel:[0,0,0],ground:true,crouch:0,prone:false,wsw:0,aim:false,kst:0,by:null,use:null,act:null,seat:null,limb:[1,1,1,1],cut:[0,0,0,0],wound:[0,0,0,0]});h.pos=[...__home];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.rig=new Rig(false);h.rig.first=1;h.anim=null;h.grabT=0;h.esc=0;WB.fake=null;IN.yaw=0;IN.pitch=-.1;IN.st=0;INM.prone=0;INM.taps=[];IN.d={}};fresh();
  /* the rest pose itself: the clothes are built on it */
  const I=new Float32Array(h.rig.B.length);for(let b=0;b<I.length/16;b++){I[b*16]=I[b*16+5]=I[b*16+10]=I[b*16+15]=1}
  const out=[{n:'rest',B:I}],snap=n=>out.push({n,B:Float32Array.from(h.rig.B),torn:h.torn?1:0}),run=(d,f,every,name)=>{for(let i=0;i<f;i++){IN.d=d;T0+=1/30;h.life=max(h.life,20);logic(1/30);if(every&&i%every==every-1)snap(name+i)}};
  run({},45,0);snap('stand');
  if(!few)run({fwd:1},36,12,'walk');
  run({fwd:1,run:1},few?12:42,6,'run');
  run({},20,0);run({crouch:1},30,0);snap('crouch');if(!few)run({crouch:1,fwd:1},24,8,'crouchwalk');run({},30,0);
  h.lt={id:9e5,k:'torch',on:1};refreshHold(h);run({},20,0);snap('torch');if(!few)run({fwd:1,run:1},21,7,'torchrun');h.lt=null;refreshHold(h);
  if(!few){h.tool={id:9e5+1,k:'shotgun',ammo:2};refreshHold(h);run({},10,0);for(let i=0;i<20;i++){h.aim=true;IN.d={aim:1};T0+=1/30;logic(1/30)}snap('aim');h.tool=null;h.aim=false;refreshHold(h)}
  fresh();IN.st=2;run({},60,0);snap('prone');run({fwd:1},few?20:40,10,'crawl');
  fresh();WB.fake=(x,z)=>{const b=terrainH(x,z);return{L:b+2.6,b,d:2.6,vx:0,vz:0,spd:0,turb:0,kind:'pool'}};run({},60,0);snap(h.wsw?'tread':'inwater');run({fwd:1},few?30:40,10,h.wsw?'swim':'wade');
  /* in the creature's hands, knocked down, dead: ragdolls */
  if(!few){fresh();run({},10,0);h.state='down';h.downT=3;run({},45,9,'down')}
  fresh();run({fwd:1,run:1},20,0);h.state='dead';h.deadAt=G.t;h.life=0;for(let i=0;i<(few?36:60);i++){T0+=1/30;h.rig.update?0:0;logic(1/30);if(i%12==11)snap('dead'+i)}
  fresh();run({},10,0);{const m=G.ents.find(e=>e.role=='m'||e.mon||e.rig&&e.rig.mon);if(m){const home=[...m.pos];
    /* (it stands there a moment first: put down and made to grab in the same frame, its hands are still where it came from) */
    for(let i=0;i<24;i++){Object.assign(m,{pos:[h.pos[0],h.pos[1],h.pos[2]+1.3],vel:[0,0,0],ai:null,state:'ok',anim:null,yaw:PI});T0+=1/30;logic(1/30)}monSeize(m,h);
    for(let i=0;i<(few?20:40)&&h.state=='held';i++){T0+=1/30;h.life=20;logic(1/30);if(i%10==9)snap('held'+i)}m.vic=null;m.state='ok';m.pos=home}}
  fresh();run({},5,0);return out};0`;

/* a look: its meshes and its cut body, built exactly as the game builds them: __look(ap, fine) */
export const LOOK_JS = `window.__look=(ap,fine)=>{const holes=ap=>{const pr=kitPrims(ap),wr=pr.some(q=>q.wr!=null);if(!wr&&!faceCloth(ap))return null;const s=pr.filter(q=>q.sub),mk=pr.filter(q=>q.wr!=null).every(q=>q.mask||q.strap),F=OUTF.F||(()=>{const q=humFactsG();let r;while(!(r=q.next()).done);return r.value})(),H=new Uint8Array(F.nv);
    for(let i=0;i<F.nv;i++){const p=kitUnwarp(F.P[i*3],F.P[i*3+1],F.P[i*3+2]);if(HUM.cpu.vtx[i*HUMV+16]||s.some(q=>sdPrim(q,p[0],p[1],p[2])<.012)||mk&&abs(atan2(p[0],p[2]+.015))>1.15)H[i]=1}
    /* cloth over the face (14g): what is not under it, or lies along its edge, may be seen */
    if(faceCloth(ap)){const U=new Uint8Array(F.nv),q=faceClothUnder(F,ap,U);while(!q.next().done);const D=(()=>{const q=covDepth(F,U,.03);let r;while(!(r=q.next()).done);return r.value})();for(let i=0;i<F.nv;i++)if(!wr||!H[i])H[i]=U[i]&&D[i]>.012?0:wr&&!H[i]&&F.P[i*3+1]>FC.y?0:1}return H};OUTF.dl=Infinity;const o=hasOutfit(ap)?(()=>{const q=outfitGen(ap,fine);let r;while(!(r=q.next()).done);return r.value})():null;
  const c=cutBodyOf(ap,o,fine),k=kitAny(ap,kitPrims(ap))?sdfMesh(kitPrims(ap),fine?kitRes():KIT_RESC,kitWarp,ap):null;
  return{o:o&&o.cpu,c:c&&c.cpu,lods:c&&c.lods,inner:c&&c.inner,kind:o&&o.cov&&o.cov.under,wm:[...kitPrims(ap).filter(q=>q.wr!=null).map(q=>q.mat),25,26,27],l0:c?c.l0:0,l1:c?c.l1:3,k:k&&k.cpu,hole:holes(ap),hair:hairOf(ap),cover:coverOf(ap)}};0`;

/* every kind of body the character screen can make: the average ones, and the ends of height and build. t: how tall, as
   the slider's place (-1 shortest, 4'9" .. 1 tallest, 6'9"); without it the size is the rig's own (h: 1) */
const STRONG = {str: 5, sp: 1, ey: 1, tg: 1, sta: 1, ft: 1};   // (a strong body the points allow: cleanAp takes back what is too much)
export const BODIES = [['man', {sx: 0, b: 0}], ['woman', {sx: 1, b: 0}], ['heavyman', {sx: 0, b: 1, ...STRONG}], ['heavywoman', {sx: 1, b: 1}], ['thinwoman', {sx: 1, b: -1, str: 0}], ['thinman', {sx: 0, b: -1}],
  ['tallheavyman', {sx: 0, b: 1, t: 1, ...STRONG}], ['shortheavywoman', {sx: 1, b: 1, t: -1}], ['tallthinwoman', {sx: 1, b: -1, t: 1}], ['shortthinman', {sx: 0, b: -1, t: -1, str: 0}]];
/* the look of a body, wearing A: what the game makes of what the screen sends it */
export const apOf = (g, B, A = {}) => g.E(`(()=>{const{t,...B}=${JSON.stringify({...A, ...B})},a={...AP0,...B};if(t!=null)a.h=hOfTall(1+TALL_SPAN*t,a);return cleanAp(a)})()`);
/* the shape drawn for a look (12b-build-shape morphOf: uMorph), as lib-body-raster's skin takes it. blink: uBlink */
export async function morphW(g, ap, blink = 0) {
  const [m, bell, fem] = await g.E(`(()=>[morphOf(${JSON.stringify(ap)}),[BELLY.y,BELLY.s,BELLY_TIP],FEM_SHAPE])()`);
  return {w: [m[0], Math.max(m[1], 0), Math.max(-m[1], 0), m[3], blink], y: m[1], z: m[2], bell: [...bell], fem};
}
/* a body's captured poses, kept in dir (they take the longest to make; delete them when the rig changes) */
export async function posesOf(g, bn, B, dir, few = false) {
  const pf = dir && `${dir}/${bn}.json`;
  if (pf && existsSync(pf)) return JSON.parse(readFileSync(pf)).map(p => ({...p, B: Float32Array.from(p.B)}));
  const P = await g.E(`__poses(cleanAp(${JSON.stringify(await apOf(g, B))}),${few})`);
  if (pf) { mkdirSync(dir, {recursive: true}); writeFileSync(pf, JSON.stringify(P.map(p => ({...p, B: [...p.B]})))) }
  return P;
}

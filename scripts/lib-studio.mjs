// A small studio for looking at people, hands and monsters: the built page's own character code (rig, meshes, shaders,
// lights, tone curve) without the forest, sound or menus, so a picture takes seconds on a busy machine.
//   import {studio} from './lib-studio.mjs';
//   const s = await studio({root, q: 'high', res: 256});
//   await s.shot('out.png', [{ap: 'sx:1,hair:4', yaw: .4, at: 'head', d: .7, w: 300, h: 380, ...}, ...], {cols: 4});
// A shot: ap (look fields), mon (skin), state/anim/hold set by `pre` (an expression with e = the person), frames (rig steps),
//   at ('head', 'haL', 'haR', any joint, or a height), off [x,y,z], yaw/pitch of the camera round it, d distance, fov,
//   light: studio | torch | moon | day | flash, fp: 1 (through the person's own eyes), ex: exposure.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');

const BOOT = `
window.__E=s=>eval(s);
window.__ready=(async()=>{
  let t0=performance.now();const TL=n=>{console.warn('  '+n+' '+((performance.now()-t0)/1000).toFixed(1)+' s');t0=performance.now()};const tick=()=>Promise.resolve();
  Q=QUAL[window.__SQ||'high'];
  if(!initGL($('c')))throw Error('no webgl2');
  try{reseed(7)}catch(e){}
  /* no forest: flat empty ground */
  for(const f of ['terrainH=()=>0','groundH=()=>0','baseH=()=>0','treesNear=()=>[]','propsAt=()=>[]','branchesNear=()=>[]','waterAt=()=>null','collide=p=>p','terrainN=()=>[0,1,0]'])try{eval(f)}catch(x){}
  await bakeTextures(window.__STEX||128,tick);
  TL('textures');PR={st:prog(SVS,SFS,''),stD:prog(SVS,SFS,'DEPTH')};
  MS.rock=[0,1,2].map(i=>[rockMesh(i*7+3,2).build(),rockMesh(i*7+3,2).build()]);
  const tryM=(k,f)=>{try{MS[k]=f()}catch(e){console.warn('no mesh',k,e.message)}};
  tryM('fork',()=>forkMesh().build());tryM('torch',()=>torchMesh().build());tryM('flash',()=>flashMesh().build());tryM('bar',()=>barMesh().build());tryM('stick',()=>clubMesh().build());
  tryM('revolver',()=>revolverMesh().build());tryM('shotgun',()=>shotgunMesh().build());tryM('axe',()=>axeMesh().build());tryM('tq',()=>tqMesh().build());tryM('helm',()=>helmMesh().build());tryM('armor',()=>armorItemMesh().build());
  try{Object.assign(MS,gearMeshes())}catch(e){}
  for(const k of ['nvg','thg','duo']){tryM(k,()=>gogItem(k).build());tryM(k+'B',()=>gogBody(k).build())}
  tryM('wreck',()=>carMesh().build());tryM('camp',()=>campMesh().build());
  try{Object.assign(MS,beltGunMeshes())}catch(e){}
  MS.rock1=MS.rock[1][1];
  instB=gl.createBuffer();
  try{sbInit()}catch(e){}
  if(!MASKTEX)MASKTEX=tex2(4,4,gl.RGBA8,{mips:1});
  SH.sun=tex2(256,256,gl.DEPTH_COMPONENT24,{cmp:1});SH.sunF=fbo([],SH.sun);SH.tor=tex2(512,512,gl.DEPTH_COMPONENT24,{cmp:1});SH.torF=fbo([],SH.tor);
  if(window.__NOMON){try{beastBuild=async()=>{}}catch(x){}monsterBuild=async()=>{};monsterExtras=()=>{}}/* people only: the sculpt is most of the wait */
  TL('meshes');await buildCharacters(tick);
  TL('chars');Object.assign(G,{t:10,ents:[],items:[],dirty:new Map(),nid:100,phase:'menu',setup:null});
  return 1;
})();
window.__SHOT=o=>{
  const T0_=performance.now();
  if(typeof KITQ!='undefined')KITQ.now=1;
  /* the person (kept between shots with keep:1) */
  let e=window.__e;
  if(!o.keep||!e){
    e=o.mon!=null?mkMonster({id:1,skin:o.mon,mtype:o.pale?1:0,eye:o.eye||0}):mkHunter0({id:2,ap:cleanAp(eval('({'+(o.raw?'':window.__BASE||'')+(o.ap||'')+'})')),name:'Robin Hale'});
    window.__e=e;if(!e.mon){e.lt=null;e.tool=null}
    e.pos=[0,0,0];e.vel=[0,0,0];e.yaw=e.look=0;e.pitch=o.lookp??-.04;
  }
  G.ents=[e];G.me=e;
  FP=o.fp?1:0;CAMV.hide=o.fp?e:null;
  if(o.pre)eval(o.pre);
  if(!e.mon)refreshHold(e);
  const n=o.frames??(o.keep?1:24);
  for(let i=0;i<n;i++){G.t+=1/30;if(o.each)eval(o.each);e.rig.update(e,1/30,()=>0)}
  const W=e.rig.w,k=o.dpr||1,w=(o.w||300)*k|0,h=(o.h||380)*k|0;
  let t=o.at=='head'||o.at==null?add(W.hea,[0,.06,0]):typeof o.at=='number'?[0,o.at,0]:[...W[o.at]];if(o.off)t=add(t,o.off);
  const y=o.yaw||0,p=o.pitch||0,D=[-sin(y)*cos(p),-sin(p),-cos(y)*cos(p)];
  let cam=madd(t,D,-(o.d||.75)),dir=D;
  if(o.fp){cam=add(W.hea,o.eye3||[0,.1,.1]);const q=o.fpp??-.5,yy=o.fpy||0;dir=[sin(yy)*cos(q),sin(q),cos(yy)*cos(q)]}
  const fov=o.fp?(o.fov||1.1):(o.fov||.36);
  const view=M4.look(cam,add(cam,dir),[0,1,0]),proj=M4.persp(tan(fov/2)*w/h*NEARK,tan(fov/2)*NEARK,.03,60),VP=M4.mul(proj,view);
  /* the light */
  const LP=new Float32Array(32),LC=new Float32Array(24),LD=new Float32Array(32).fill(-2);
  const c=e.mon?2.6:1.55,sc=e.mon?1.7:1;
  const sets={
    studio:{amU:[.05,.055,.07],amD:[.03,.024,.02],L:[[[-1.5*sc,c+.75,2.3*sc],9*sc,[15*sc*sc,8.2*sc*sc,3.6*sc*sc]],[[1.6*sc,c+.5,-1.6*sc],8*sc,[3.2*sc,4.4*sc,7.5*sc]],[[1.9*sc,1,1.8*sc],8*sc,[1.7*sc,1.25*sc,.9*sc]]]},
    torch:{amU:[.012,.016,.026],amD:[.006,.006,.008],L:[[[-.45,c-.1,.75*sc],9,[6*sc,2.9*sc,1.05*sc]]]},
    moon:{amU:[.03,.04,.06],amD:[.01,.012,.018],sun:[.35,.6,.45],sunC:[.32,.42,.62],L:[]},
    day:{amU:[.75,.8,.9],amD:[.4,.38,.34],sun:[-.45,.7,.55],sunC:[2.2,2.05,1.8],L:[]},
    flash:{amU:[.012,.016,.026],amD:[.006,.006,.008],L:[[madd(cam,[0,1,0],-.15),12,[9,8.4,7.2]]]},
  };
  const S=sets[o.light||'studio'];S.L.forEach(([q,r,cc],i)=>{LP.set([...q,r],i*4);LC.set(cc,i*3)});
  const LU={uNR:0,uCam:cam,uSunD:norm(S.sun||[0,1,0]),uSunC:S.sunC||[0,0,0],uAmU:S.amU,uAmD:S.amD,uNL:S.L.length,uLP:LP,uLC:LC,uLD:LD,uTL:-1,uTS:0,uSM:VP,uTM:VP,uShT:T(SH.sun,3),uToT:T(SH.tor,4),uTime:G.t,uSunS:0,
    ...sbUniforms(false),uMk:T(MASKTEX,8),uMW:MASK_W,uA:T(TA,0,gl.TEXTURE_2D_ARRAY),uN:T(TN,1,gl.TEXTURE_2D_ARRAY),uNo:T(TNoise,2),uVP:VP,uFl:1};
  /* moon and day with no shadow map: carry the sun as a far lamp */
  if(S.sun){const q=norm(S.sun),i=S.L.length;LP.set([...madd(t,q,30),1e4],i*4);LC.set(S.sunC.map(v=>v*901),i*3);LU.uNL=i+1}
  frameNo++;
  const F=portTarget(w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,F.ms||F.read);gl.viewport(0,0,w,h);
  const bg=o.bg||(o.light=='day'?[.35,.4,.45,1]:[.012,.014,.02,1]);gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  ST.tri=0;const td=performance.now();
  if(!o.only)drawChars(PR.ch,VP,null,LU,cam,[e]);if(typeof tagDraw=='function'&&!o.notag)tagDraw(VP,LU,cam,[e],null,1.6);gl.finish();const tdr=performance.now()-td;
  /* what the hands hold */
  const props=[...(o.props||[])];if(!o.nohold&&!o.only)try{heldProps(e,props)}catch(x){console.warn('held',x.message)}
  if(props.length){gl.useProgram(PR.st.p);setU(PR.st,{...LU,...wxU(),uPap:T(mapTex(),14),uWsp:T(mapSpotTex(),13),uFR:0,uTreeS:0,uBend:0,uMoss:0,uWd:WXN.uW});
    for(const p of props){const m=MS[p.m];if(!m){console.warn('no mesh '+p.m);continue}iN=0;const all=p.many||[[p.p,p.q,p.s]];for(const[c,r,s]of all)push(c[0],c[1],c[2],1,r,...(s||[1,1,1]),p.sd??.4);gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,IF*all.length),gl.DYNAMIC_DRAW);drawI(m,0,all.length)}}
  if(F.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.read);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,F.out);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);
  PORT.tm=PORT.tm||prog(FSV,PORT_TM);fsq(PORT.tm,{uC:T(F.col,0),uEx:o.ex||1.6});
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,F.px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').putImageData(new ImageData(F.px,w,h),0,0);
  cv._t=[performance.now()-T0_|0,tdr|0,ST.tri|0,gl.getError()];return cv};
window.__SHEET=(L,o)=>{const cs=L.map(s=>{const c=__SHOT({...o.all,...s});c._n=s.n||'';return c});const cols=o.cols||4,rows=[];for(let i=0;i<cs.length;i+=cols)rows.push(cs.slice(i,i+cols));
  const W=max(...rows.map(r=>r.reduce((a,c)=>a+c.width,0))),H=rows.reduce((a,r)=>a+max(...r.map(c=>c.height)),0),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);
  let y=0;for(const r of rows){let x=0;for(const c of r){g.drawImage(c,x,y);g.fillStyle='#ff6';g.font='12px sans-serif';g.fillText(c._n,x+4,y+13);x+=c.width}y+=max(...r.map(c=>c.height))}
  return [cv.toDataURL('image/png'),cs.map(c=>c._n+' '+c._t.join('/')).join(', ')]};
`;

export async function studio({root = resolve(new URL('..', import.meta.url).pathname), q = 'high', res = 128, base = '', mon = 1} = {}) {
  const html = readFileSync(resolve(root, 'index.html'), 'utf8'), near = 1;
  const i = html.lastIndexOf('window.__ready=boot()'); if (i < 0) throw Error('no boot call in index.html');
  const page = resolve(root, `.studio-${process.pid}.html`);
  writeFileSync(page, html.slice(0, i) + BOOT.replaceAll('NEARK', '1') + html.slice(html.indexOf('\n', i)));
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
  const p = await b.newPage({viewport: {width: 64, height: 64}}); p.setDefaultTimeout(600000);
  const errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERROR', e.message) });
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text())) { console.log(m.type(), m.text().slice(0, 600)) } });
  await p.addInitScript(([q, res, base, mon]) => { window.__T = 1; window.__SQ = q; window.__STEX = res; window.__BASE = base; window.__NOMON = !mon }, [q, res, base, mon]);
  const t0 = Date.now();
  await p.goto('file://' + page); rmSync(page);
  for (let i = 0; !await p.evaluate(() => !!window.__ready); i++) { if (errs.length || i > 600) { await b.close(); throw Error('page did not start: ' + errs.join('; ')) } await new Promise(r => setTimeout(r, 1000)) }
  await p.evaluate(() => window.__ready);
  console.log('studio up in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  return {
    p, errs, E: s => p.evaluate(s => window.__E(s), s),
    async shot(file, list, o = {}) {
      const [u, info] = await p.evaluate(([l, o]) => window.__SHEET(l, o), [list, o]);
      writeFileSync(file, Buffer.from(u.split(',')[1], 'base64')); console.log(file, '\n ', info);
    },
    close: () => b.close(),
  };
}

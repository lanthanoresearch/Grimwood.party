// What is worn on a head goes together (docs/work/gear-rules.md): every hat, face, hair style and hood with a bare
// head, goggles down, goggles up and a helmet, on several heads. The shapes themselves are measured against each other:
// how far the goggles and their band sink into the hat, the mask, the hair or the skin, and how far a mask or the hair
// comes out through a helmet. What cannot fit is not allowed at all (39e-wear-rules NOT_WITH), and is measured too, to
// see that the rule is needed. Node only, about a minute. Usage: node scripts/test-worn-pairs.mjs [table]
import {bootNode} from './lib-node-game.mjs';
const G = await bootNode({bare: true}), J = s => JSON.parse(G.ev(`JSON.stringify(${s})`)), table = process.argv.includes('table'), only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5);
G.ev(`window.__raw={};{const b=Mesh.prototype.build;Mesh.prototype.build=function(){window.__last={v:this.v.slice(),n:this.n};const r=b.call(this)||{};return r}}
/* the head of a look: its own points with everything that shapes it (sex, build, strength), as the shader moves them */
window.__head=A=>{const C=HUM.cpu,f=new Float32Array(C.vtx.buffer,C.vtx.byteOffset,HUM.nv*11),i8=new Int8Array(C.vtx.buffer,C.vtx.byteOffset,HUM.nv*44),mo=new Int16Array(C.mor.buffer,C.mor.byteOffset),W=morphOf(A),hr=hairOf(A)[0],h=HJ.hea,L=[];
  const k=[W[0],Math.max(W[1],0),Math.max(-W[1],0),W[3]];
  for(let i=0;i<HUM.nv;i++){const y=f[i*11+1];if(y<HUMLAND.eyeY-.05||Math.abs(f[i*11])>.12)continue;const q=[0,1,2].map(a=>f[i*11+a]+k.reduce((s,w,m)=>s+w*mo[i*15+m*3+a],0)*1e-4),g=smooth(-.003,.012,i8[i*44+31]*HUMF)*hr;
    const n=norm([q[0],0*(q[1]-h[1]-.1),q[2]-h[2]+.045]);L.push([q[0]-h[0]+n[0]*g*.8,q[1]-h[1],q[2]-h[2]+n[2]*g*.8])}return L};
window.__bin2=L=>{const m=new Map();for(const p of L){const k=p.map(v=>Math.floor(v/.012)).join();if(!m.has(k))m.set(k,[]);m.get(k).push(p)}return m};
/* how deep a point outside-facing at n lies inside the head: the head's points round it that stand further out */
window.__deep=(B,p)=>{let d=0;const c=[0,.12,-.045],v=sub(p,c),r=len(v),q=mul(v,1/r),k=p.map(x=>Math.floor(x/.012));let nr=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){const L=B.get([k[0]+a,k[1]+b,k[2]+e].join());if(L)for(const o of L){const w=sub(o,c),t=dot(w,q),s2=dot(w,w)-t*t;if(s2<.006*.006)d=Math.max(d,t-r)}}return d};
/* worn: {sink: deepest part of the goggles inside hat, mask, hair or skin; from: which} in mm */
window.__gog=(ap,up,helm)=>{const A=ap,h=HJ.hea,pr=kitPrims(helm?{...A,hat:0}:A),B=__bin2(__head(A));GOGS.clear();const S=gogSeat(A,helm),band=__last;GOGS.clear();
  let worst=0,at='',n=0;const look=(p,part)=>{const q=kitUnwarp(p[0]+h[0],p[1]+h[1],p[2]+h[2]),k=pr.length?-sdAll(pr,q[0],q[1],q[2]):0,s=__deep(B,p),d=Math.max(k,s);if(d>.001)n++;if(d>worst){worst=d;at=part+(k>s?' in the kit':' in the head')+' at '+p.map(v=>(v*100).toFixed(1))}};
  /* the band: its outer face only (the inner one is pressed on the head) */
  const V=band.v;for(let i=0;i<band.n;i++){const p=[V[i*12],V[i*12+1],V[i*12+2]],m=[V[i*12+3],V[i*12+4],V[i*12+5]];if(dot(m,sub(p,[0,.12,-.045]))/len(sub(p,[0,.12,-.045]))>.6)look(p,'band')}
  const b=gogBody(A.fg==2?'thg':'nvg'),[o,R]=gogPose(S,up?1:0);/* (turned up, the bracket's arms slide back into the mount) */for(let i=0;i<b.n;i+=2)if(!up||b.v[i*12+1]<.034)look(add(o,m3v(R,[b.v[i*12],b.v[i*12+1],b.v[i*12+2]])),'goggles');
  return{sink:worst*1000,at,n}};
/* a helmet (39k-helmet on 39f headProps): how far the mask, the hair or the head comes out through its shell, down to
   the edge, and up through the lip that flares out over the brow */
window.__helm=A0=>{const A=apOn({ap:A0,helm:{k:'helm'}}),h=HJ.hea,pr=kitPrims({...A,hat:0}),o=HELM.at,H=__head({...A,hat:0});let w=0,at='';
  const shell=d=>1/Math.hypot(d[0]/HELM.r[0],d[1]/HELM.r[1],d[2]/HELM.r[2]),ins=p=>{const q=kitUnwarp(p[0]+h[0],p[1]+h[1],p[2]+h[2]);return sdAll(pr,q[0],q[1],q[2])<0};
  const say=(e,t,p)=>{if(e>w){w=e;at=t+' '+p.map(x=>(x*100).toFixed(1))}};
  for(const p of H){const v=sub(p,o),r=len(v),d=mul(v,1/r);if(v[1]<helmRim(Math.atan2(v[0],v[2]))+.001)continue;say(r-shell(d),'hair or skin',p)}
  if(pr.length)for(let i=0;i<72;i++){const a=i/72*TAU,e0=Math.asin(helmRim(a)/HELM.r[1]);
    for(let j=0;j<=20;j++){const el=e0+.01+j/20*(PI/2-e0-.01),d=[sin(a)*cos(el),sin(el),cos(a)*cos(el)],R=shell(d);for(let t=R+.03;t>R;t-=.001){const p=madd(o,d,t);if(ins(p)){say(t-R,'mask',p);break}}}
    const L=[[sin(a)*HELM.r[0]*cos(e0),helmRim(a),cos(a)*HELM.r[2]*cos(e0)],...HELM.lip.map((_,j)=>helmLip(a,j))];
    for(let j=0;j<6;j++){const t=j/5*(L.length-1),k=Math.min(L.length-2,Math.floor(t)),b=mix3(L[k],L[k+1],t-k);for(let y=.02;y>.0005;y-=.001){const p=add(o,add(b,[0,y,0]));if(ins(p)){say(y,'mask through the lip',p);break}}}}
  return{sink:w*1000,at}};0`);
const N = J('({hat:APN.hat,f:APN.f,hair:APN.hair})');
const HEADS = [['man', {sx: 0}], ['woman', {sx: 1}], ['heavy man', {sx: 0, b: 1, str: 5}], ['thin woman', {sx: 1, b: -1, str: 0}]];
let fails = 0, n = 0, worst = {}; const ok = (c, s) => { n++; if (!c) { fails++; console.log('  FAIL ' + s) } };
const LIMIT = {band: 1.2, helm: 1};
const base = {hat: 0, f: 0, hair: 1, ol: 0, sc: 0, beard: 0};
const looks = []; const add = (what, o) => looks.push([what, {...base, ...o}]);
for (let h = 0; h < N.hair.length; h++) add('hair ' + (N.hair[h] || h), {hair: h});
for (let i = 1; i < N.hat.length; i++) for (const f of [0, 1, 4, 5]) if (i != 0) add(`${N.hat[i]} + ${N.f[f]}`, {hat: i, f});
for (let f = 1; f < N.f.length; f++) for (const hat of [0, 1, 8]) add(`${N.f[f]}${hat ? ' + ' + N.hat[hat] : ''}`, {f, hat});
add('ghillie hood', {ol: 2}); add('ghillie hood + hockey mask', {ol: 2, f: 2}); add('ghillie + beanie', {ol: 2, hat: 1});
const HD = table ? HEADS : HEADS.slice(0, 3);
for (const [hn, hd] of HD) for (const [what, o] of looks) {
  if (only && !what.includes(only)) continue;
  const a = JSON.stringify({...o, ...hd}), no = J(`(()=>{const A=cleanAp(${a});const no=(b,k)=>(NOT_WITH.find(r=>r.off==k&&clash(r,b))||{}).why||'',g={...A,fg:1},h={...A,sg:2};return [no(g,'hat')||no(g,'f'),no(h,'f')]})()`);
  if (hn != 'man' && !table && o.hat && o.f && o.f != 4) continue;
  for (const up of [0, 1]) { const r = J(`__gog(cleanAp({...${a},fg:1}),${up},false)`), w = up ? 'up' : 'down'; if (table) console.log(`${hn} ${what} goggles ${w}: ${r.sink.toFixed(1)} mm ${r.n} ${no[0] ? '(' + no[0] + ')' : ''} ${r.sink > 1 ? r.at : ''}`); if (!no[0]) { ok(r.sink <= LIMIT.band, `${hn}, ${what}, goggles ${w}: ${r.sink.toFixed(1)} mm inside, ${r.n} points, ${r.at}`); worst[w] = Math.max(worst[w] || 0, r.sink) } }
  if (!no[1]) { const r = J(`__helm(cleanAp({...${a},sg:2,hat:0}))`); if (table) console.log(`${hn} ${what} helmet: ${r.sink.toFixed(1)} mm ${r.at}`); ok(r.sink <= LIMIT.helm, `${hn}, ${what}, helmet: ${r.at} comes ${r.sink.toFixed(1)} mm out through it`); worst.helmet = Math.max(worst.helmet || 0, r.sink) }
}
/* the check sees what it is there for: a helmet pulled down over a gas mask's eyepieces must be noticed */
{ const r = J(`(()=>{HELM.at[1]-=.014;try{return __helm(cleanAp({...${JSON.stringify(base)},f:3,sg:2}))}finally{HELM.at[1]+=.014}})()`); ok(r.sink > 2, `a helmet pulled down over a gas mask is not noticed (${r.sink.toFixed(1)} mm)`) }
/* the rule itself, wherever a look comes from: nothing that cannot be worn together gets into the woods */
for (let i = 0; i < 400; i++) {
  const r = J(`(()=>{const a=randAp(Math.random,1),w=wornAp(a),bad=NOT_WITH.some(r=>clash(r,w)),c=wornAp(cleanAp({...a,sg:2,hat:3})),d=wornAp(cleanAp({...a,sg:2,fg:1,hat:4,f:3}));return{bad,hat:c.hat,two:[d.sg,d.fg,d.f,d.hat].join()}})()`);
  /* whole-head masks (gas mask f3 here) now go on the head with hats, and goggles fit over them: helmet, goggles, gas mask, no hat */
  if (r.bad || r.hat || r.two != '2,1,3,0') { ok(false, 'a random look wears what cannot go together: ' + JSON.stringify(r)); break }
}
ok(true, '');
console.log(`  ${n} pairs measured; deepest: ${Object.entries(worst).map(([k, v]) => k + ' ' + v.toFixed(1) + ' mm').join(', ')}`);
await G.close(); console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);

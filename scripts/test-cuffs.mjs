// The trouser legs over every kind of footwear (src/js/14g-feet.js), measured in Node on several bodies, thin to heavy:
// the piece below the calf starts where the body's own leg ends (no step, no gap), and no part of a boot comes out
// through it. First it proves it would notice: with the cloth 12 mm tighter a boot must come through.
// Usage: node scripts/build.mjs && node scripts/test-cuffs.mjs
import {bootNode} from './lib-node-game.mjs';
const G = await bootNode({bare: true}), J = s => JSON.parse(G.ev(`JSON.stringify(${s})`));
let fails = 0; const ok = (c, s) => { console.log((c ? '  ok   ' : '  FAIL ') + s); if (!c) fails++ };
G.ev(`window.__cuff=(sh,A,tight=0)=>{const L=legRings(),NA=L.NA,W=morphOf(A),k=[W[0],Math.max(W[1],0),Math.max(-W[1],0),W[3]],C={...CUFFS[sh],L:CUFFS[sh].L.map(([y,d,s])=>[y,d-tight,s])},o=obFeet(),b=obFeet();
  cuffInto(o,C);if(sh!=SH_BARE)shoeInto(b,SHOES[sh],true);
  /* each ring as a body of this shape has it: height and radius by angle */
  const mv=(p,m)=>p.map((v,a)=>v+k.reduce((s,w,q)=>s+w*(m?m[q*3+a]:0),0)*1e-4),R=[];
  for(let j=0;j<C.L.length;j++){const r=[];for(let q=0;q<NA;q++){const i=j*NA+q,p=mv([o.p[i*3],o.p[i*3+1],o.p[i*3+2]],o.mX.get(i));r.push([p[1],Math.hypot(p[0]-L.c[0],p[2]-L.c[1])])}R.push(r)}
  /* the seam: the body's own surface at the height it is cut at, against the cloth there */
  const S=L.body(CUFF_Y),se=[];for(let q=0;q<NA;q++){if(!S.at[q])continue;const f=q/NA*TAU,p=mv([L.c[0]+Math.sin(f)*S.r[q],CUFF_Y,L.c[1]+Math.cos(f)*S.r[q]],sliceMor(S.at[q],1)),r=Math.hypot(p[0]-L.c[0],p[2]-L.c[1]);
    const [y0,r0]=R[1][q],[y1,r1]=R[2][q],t=clamp((y0-p[1])/(y0-y1));se.push(lerp(r0,r1,t)-r)}
  /* boot points where cloth hangs over them: how far out through it. Where trousers go inside a boot, its collar has to be outside */
  let out=0,at='',n=0,tuck=9;const hem=j=>R[j];
  for(let i=0;i<b.mat.length;i++){if(b.mat[i]==FMAT.cord||b.mat[i]==FMAT.knit)continue;const p=[b.p[i*3],b.p[i*3+1],b.p[i*3+2]],a=((Math.atan2(p[0]-L.c[0],p[2]-L.c[1])/TAU+1)%1)*NA,q=Math.floor(a)%NA,u=a-Math.floor(a),r=Math.hypot(p[0]-L.c[0],p[2]-L.c[1]);
    for(let j=1;j<R.length-1;j++){const P=x=>[lerp(R[x][q][0],R[x][(q+1)%NA][0],u),lerp(R[x][q][1],R[x][(q+1)%NA][1],u)],[y0,r0]=P(j),[y1,r1]=P(j+1);if(!(p[1]<=y0&&p[1]>y1))continue;const c=lerp(r0,r1,(y0-p[1])/(y0-y1));n++;
      if(C.L[j+1][2]>=1)tuck=Math.min(tuck,r-c);else if(!C.L[j][2]&&r-c>out){out=r-c;at=p.map(v=>(v*100).toFixed(1)).join(' ')}}}
  return{step:[Math.min(...se)*1000,Math.max(...se)*1000],out:out*1000,at,n,tuck:tuck*1000}};0`);
const has = J('!!FOOT&&!!HUM'); ok(has, 'the feet and the body are there'); if (!has) process.exit(1);
const BODIES = {man: {}, 'thin man': {b: -1}, 'heavy man': {b: 1}, woman: {sx: 1}, 'thin woman': {sx: 1, b: -1}, 'heavy woman': {sx: 1, b: 1}}, NAME = ['work boots', 'runners', 'hiking boots', 'barefoot'];
ok(J(`__cuff(0,cleanAp({...AP0}),.012)`).out > 1, 'cloth 12 mm tighter would be noticed');
for (let sh = 0; sh < 4; sh++) {
  const w = {step: 0, out: 0, tuck: 9, at: '', n: 0};
  for (const [n, a] of Object.entries(BODIES)) {
    const r = J(`__cuff(${sh},cleanAp({...AP0,...${JSON.stringify(a)}}))`), s = Math.max(-r.step[0], r.step[1]);
    if (s > w.step) w.step = s; if (r.out > w.out) { w.out = r.out; w.at = n + ' at ' + r.at } w.tuck = Math.min(w.tuck, r.tuck); w.n += r.n;
  }
  ok(w.step < 2.5 && w.out < 1 && (sh != 2 || w.tuck > 0), `${NAME[sh]}: the cloth begins ${w.step.toFixed(1)} mm from the body's at most; ${sh == 3 ? '' : `the boot comes ${w.out.toFixed(1)} mm out through it ${w.at}`}${sh == 2 ? `, its collar stands ${w.tuck.toFixed(1)} mm clear of the cloth in it` : ''} (${w.n} points)`);
}
console.log(fails ? `FAILED (${fails})` : 'all ok'); process.exit(fails ? 1 : 0);

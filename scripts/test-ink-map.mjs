// The map in ink (36c-ink-map.js): any stretch of woods at any size, without the results screen: ink only, the same every time, and
// everything on it where it really is. Usage: node scripts/test-ink-map.mjs
import {boot} from './lib-gp.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', t) };
const g = await boot({out: '.shots-gp/ink', role: 'h', w: 640, h: 400, day: false, seed: 4}), {E} = g;
await E(`window.__ink=(V,w,h,u)=>{const C=inkMap(V,w,h,u),d=C.getContext('2d').getImageData(0,0,w,h).data;return {C,d,at:(x,z,r)=>{const k=w/V.w,X=(x-V.x0)*k,Y=(z-V.z0)*k;let n=0,m=0;for(let j=round(Y-r);j<=Y+r;j++)for(let i=round(X-r);i<=X+r;i++)if(i>=0&&j>=0&&i<w&&j<h){m++;n+=d[(j*w+i)*4+3]>90}return m?n/m:-1}}};0`);
const s = JSON.parse(await E(`(()=>{const V={x0:-300,z0:-300,w:600,h:600},A=__ink(V,600,600,1.6),B=__ink(V,600,600,1.6),S=__ink({x0:-40,z0:-40,w:80,h:50},320,200,1.4);let col=0,ink=0,same=1;for(let i=0;i<A.d.length;i+=4){if(A.d[i+3]>30){ink++;if(max(A.d[i],A.d[i+1],A.d[i+2])>90)col++}if(A.d[i+3]!=B.d[i+3])same=0}
 const P=REGL.filter(r=>/cabin|barn|farm|house/.test(r.k||r.kind||r.t||'')&&abs(r.x)<270&&abs(r.z)<270),p=P.map(r=>A.at(r.x,r.z,9)),T=[],O=[],av=L=>L.reduce((a,b)=>a+b,0)/L.length;for(const t of TRAILS)for(const q of t.pts||t.p||t)if(q&&abs(q[0])<280&&abs(q[1])<280){T.push(A.at(q[0],q[1],1));for(const o of [9,-9])O.push(A.at(q[0]+o,q[1]+o*.4,1))}
 return JSON.stringify({w:A.C.width,h:A.C.height,sw:S.C.width,sh:S.C.height,ink:ink/(A.d.length/4),col,same,p,t:T.length,on:av(T),off:av(O),reg:Object.keys(REGL[0]||{}).join(),tr:JSON.stringify(TRAILS[0]).slice(0,80)})})()`));
console.log(JSON.stringify(s));
ok(s.w == 600 && s.h == 600 && s.sw == 320 && s.sh == 200, 'any area, any size'); ok(s.ink > .04 && s.ink < .4, 'ink on it, and paper left'); ok(s.col == 0, 'nothing but black'); ok(s.same, 'the same land is the same map');
ok(s.p.length && s.p.every(v => v > .3), 'every building where it stands'); ok(s.t > 40 && s.on > s.off * 1.5, `the trails where they run (${s.on.toFixed(2)} ink on them, ${s.off.toFixed(2)} beside)`);
/* (how the sheet looks wet is in the shader now, 36d: test-map-item) */
await g.close(); console.log(bad ? bad + ' failed' : 'the map in ink ok'); process.exit(bad || process.exitCode ? 1 : 0);

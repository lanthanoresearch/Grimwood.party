// Where the AI team goes over a night (docs/work/ai.md): one browser.
//  1. a whole night simulated in the page (12 people, the player wandering), every AI's path drawn on a map of the land
//     (one colour per group; the player white, the creature red), saved as ai-map.png
//  2. overhead views of the groups at a few moments, in daylight so the people can be seen, saved as ai-top-*.png
// Usage: node scripts/shots-ai-team.mjs [outDir] [--secs 420] [--pre "SET.max=12;SET.mon=1"]
import {boot} from './lib-gp.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const out = args[0] && !args[0].startsWith('--') ? args[0] : '.shots-ai';
const secs = +(arg('--secs') || 420), pre = arg('--pre') || 'SET.max=12;SET.mon=1;SET.opt.hard=1;SET.opt.comp=1;SET.len=12';

const g = await boot({out, role: 'h', w: 900, h: 600, day: true, pre});
const {E} = g;
/* the player wanders (walks a while, stops a while); the creature keeps its distance for the first part so the groups form */
await E(`paused=false;G.howNext=0;window.__W={wt:0,go:0,a:0};readInput=e=>{const W=__W,I={...IDLE,yaw:e.look,pitch:0};if(!(W.wt>G.t)){W.wt=G.t+10+random()*15;W.go=!W.go;W.a=random()*TAU}if(W.go){for(let k=0;k<12;k++){const x=e.pos[0]+sin(W.a)*12,z=e.pos[2]+cos(W.a)*12;if(!worldAvoid(x,z)&&!wBad(e,x,z)&&rimDist(x,z)<-80)break;W.a+=.5}I.mx=sin(W.a);I.mz=cos(W.a);I.yaw=W.a}return I};
window.__P=[];window.__rec=()=>{for(const e of G.ents){const c=!e.mon&&e.ai&&crewOf(e);__P.push([+G.t.toFixed(1),e.id,e.mon?-1:e===G.me?0:c?c.id:99,+e.pos[0].toFixed(1),+e.pos[2].toFixed(1),alive(e)?1:0])}};0`);
const tops = [];
for (let t = 0; t < secs; t += 2) {
  await E(`for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}__rec();0`);
  if ([120, 240, 360].includes(t + 2) && t + 2 <= secs) {
    /* look down on each group from above */
    const C = await E(`JSON.stringify(CREW.L.map(c=>{const M=c.m.map(id=>G.ents.find(x=>x.id==id)).filter(Boolean);return{id:c.id,n:M.length,g:c.g&&c.g.k,p:[M.reduce((a,h)=>a+h.pos[0],0)/M.length,M.reduce((a,h)=>a+h.pos[1],0)/M.length,M.reduce((a,h)=>a+h.pos[2],0)/M.length]}}))`);
    for (const c of JSON.parse(C)) {
      if (!c.n) continue;
      await E(`CAMV.force=[[${c.p[0] - 9},${c.p[1] + 16},${c.p[2] - 9}],norm([9,-16,9]),.55];0`);
      await E(`for(let i=0;i<3;i++)draw(1/30);0`);
      const f = await g.shot(`ai-top-${t + 2}s-crew${c.id}-${c.g}-${c.n}`);
      tops.push(f);
    }
    await E(`CAMV.force=null;0`);
  }
}
/* the map: land shaded by height, water blue, structures, then the paths */
const png = await E(`(()=>{const P=__P,W=900,H=600;const xs=P.map(p=>p[3]),zs=P.map(p=>p[4]);let x0=Math.min(...xs)-40,x1=Math.max(...xs)+40,z0=Math.min(...zs)-40,z1=Math.max(...zs)+40;const s=Math.min(W/(x1-x0),H/(z1-z0));
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');const im=c.createImageData(W,H);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+i/s,z=z0+j/s,h=terrainH(x,z),q=wQ&&wQ(x,z),k=(j*W+i)*4;const v=40+((h*3)%60+60)%60*.4+h*.6;if(q&&q.L-h>.15){im.data[k]=30;im.data[k+1]=60;im.data[k+2]=120}else{im.data[k]=v*.55;im.data[k+1]=v*.75;im.data[k+2]=v*.5}im.data[k+3]=255}
 c.putImageData(im,0,0);const X=x=>(x-x0)*s,Z=z=>(z-z0)*s;
 for(const r of REGL)if(r.S&&r.x>x0&&r.x<x1&&r.z>z0&&r.z<z1){c.fillStyle=HOUSE[r.t]?'#d8b070':r.t=='camp'||r.t=='lamp'?'#ffcc33':'#999';c.fillRect(X(r.x)-4,Z(r.z)-4,8,8);c.fillStyle='#fff';c.font='11px sans-serif';c.fillText(r.t,X(r.x)+6,Z(r.z)+4)}
 const col=k=>k==-1?'#ff3030':k==0?'#ffffff':'hsl('+((k*67)%360)+',90%,60%)';
 const by=new Map();for(const p of P){if(!by.has(p[1]))by.set(p[1],[]);by.get(p[1]).push(p)}
 for(const L of by.values()){for(let i=1;i<L.length;i++){if(!L[i][5])break;c.strokeStyle=col(L[i][2]);c.lineWidth=L[i][2]==0?2.5:1.6;c.globalAlpha=.85;c.beginPath();c.moveTo(X(L[i-1][3]),Z(L[i-1][4]));c.lineTo(X(L[i][3]),Z(L[i][4]));c.stroke()}const e=L[L.length-1];c.globalAlpha=1;c.fillStyle=col(e[2]);c.beginPath();c.arc(X(e[3]),Z(e[4]),e[5]?4:2.5,0,7);c.fill()}
 c.fillStyle='#fff';c.font='14px sans-serif';c.fillText('${secs} s: AI paths by group (colour), player white, creature red. '+Math.round(1/s*100)+' m per 100 px',10,20);
 return cv.toDataURL('image/png')})()`);
const {writeFileSync} = await import('node:fs');
writeFileSync(`${g.out}/ai-map.png`, Buffer.from(png.split(',')[1], 'base64'));
console.log('map', `${g.out}/ai-map.png`);
console.log(await E(`JSON.stringify({t:Math.round(G.t),crews:CREW.L.map(c=>[c.id,c.m.length,c.g&&c.g.k]),dead:hunters().filter(h=>!alive(h)).length})`));
await g.close();

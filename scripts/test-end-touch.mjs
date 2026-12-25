// The map of the night under real fingers on a phone (owner messages 222, 275): two fingers bring it closer, one moves it, a
// double tap shows the whole night again, every X stays on its place, a row of the list still goes to its body, and the ground
// is drawn. Usage: node scripts/test-end-touch.mjs [390x780 | 844x390] [folder for pictures]
import fs from 'fs';
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const [w,h]=(process.argv[2]||'390x780').split('x').map(Number),out=process.argv[3];if(out)fs.mkdirSync(out,{recursive:true});
const g=await boot({w,h,day:false,seed:4,quality:'low',touch:1,pre:'SET.max=9;SET.mon=1'}),{E,p}=g,wait=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',t)};
await E(END_SCENE);await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');G.ents.forEach(e=>{e.ai=null});__end.make({});0`);await E(`__end.over('dawn')`);for(let i=0;i<60&&await E('G.phase')=='rise';i++)await E('__end.rise(10)');
for(let i=0;i<400&&!await E('!!NMAP.land');i++)await wait(50);const run=n=>E(`for(let i=0;i<${n};i++){T0+=1/30;stageCam(1/30)}0`);await run(10);await wait(500);
const pic=async n=>out&&fs.writeFileSync(out+'/'+w+'-'+n+'.png',await p.screenshot({type:'png'}));await pic('1-map');
const c=await p.context().newCDPSession(p),T=(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))}),V=async()=>JSON.parse(await E(`JSON.stringify([EN.V.k/EN.V0.k,EN.V.wx,EN.V.wz,EN.V.k,EN.mode])`));
const F=JSON.parse(await E('JSON.stringify(EN.V0.F)')),cx=F.x+F.w/2,cy=F.y+F.h/2,a=await V();ok(a[4]=='map','the map is there');
/* the land is really drawn (it is ink on paper now, 36c): in every part of the frame there is ink, and nowhere is it one black page */
for(let i=0;i<400&&await E('NMAP.land')!=2;i++)await wait(50);const gr=JSON.parse(await E(`(()=>{const C=$('enM'),F=EN.V.F,S=C.width/(EN.V.W*(1+2*NM_OVER)),X=(F.x+EN.V.W*NM_OVER)*S,Y=(F.y+EN.V.H*NM_OVER)*S,W=F.w*S,H=F.h*S,o=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++){const d=C.getContext('2d').getImageData(X+W*i/3|0,Y+H*j/3|0,W/3|0,H/3|0).data;let k=0;for(let q=0;q<d.length;q+=4)if(d[q+3]>90&&d[q]<110)k++;o.push(k/(d.length/4))}return JSON.stringify(o)})()`));ok(gr.every(v=>v>.01&&v<.6),'the land is drawn, in every part of it: '+gr.map(v=>(v*100).toFixed(0)).join()+' % ink');
/* two real fingers apart */
await T('touchStart',[[cx-20,cy],[cx+20,cy]]);for(let i=1;i<=8;i++){await T('touchMove',[[cx-20-i*9,cy],[cx+20+i*9,cy]]);await wait(16)}await T('touchEnd',[]);const b=await V();ok(b[0]>2,'two fingers bring it closer: '+b[0].toFixed(2)+' times');await pic('2-moving');
await wait(700);await run(3);for(let i=0;i<200&&!await E(`$('enM').inkV&&$('enM').inkV.k===EN.V.k`);i++)await wait(50);ok(await E(`$('enM').inkV.k===EN.V.k`),'and the land there is drawn finer');await pic('3-close');
/* one finger moves it as far as the finger goes */
await T('touchStart',[[cx,cy]]);for(let i=1;i<=8;i++){await T('touchMove',[[cx-i*8,cy-i*5]]);await wait(16)}await T('touchEnd',[]);const d=await V();ok(Math.abs((d[1]-b[1])*d[3]-64)<10&&Math.abs((d[2]-b[2])*d[3]-40)<10,'a finger moves it with it: '+((d[1]-b[1])*d[3]).toFixed(0)+', '+((d[2]-b[2])*d[3]).toFixed(0)+' px');await wait(500);
const m=JSON.parse(await E(`JSON.stringify(EN.L.filter(q=>q.mk&&!(q.mk.hidden&&(q.sx<EN.V.F.x||q.sy<EN.V.F.y||q.sx>EN.V.F.x+EN.V.F.w||q.sy>EN.V.F.y+EN.V.F.h))/* (one that lies outside now is not shown) */).map(q=>[parseFloat(q.mk.style.left)-EN.V.X(q.at[0]),parseFloat(q.mk.style.top)-EN.V.Y(q.at[1])]))`));ok(m.every(q=>Math.abs(q[0])<1&&Math.abs(q[1])<1),'every X stays on its place');/* the grid's letters along its edge stand over the squares they name, pushed aside too (314) */
const lt=async t=>{const L=JSON.parse(await E(`JSON.stringify((()=>{const V=EN.V,F=V.F,B=$('enM').parentElement.getBoundingClientRect(),inv=(f,p)=>(p-f(0))/(f(1)-f(0));return [...$('enG').children].filter(b=>!b.hidden).map(b=>{const x=b.className=='x',p=parseFloat(b.style[x?'left':'top'])+(x?F.x:F.y),w=inv(x?V.X:V.Y,p),n=x?gridOf(w,0):gridOf(0,w),r=b.getBoundingClientRect();return [b.textContent,x?n[0]:n.slice(1),r.height>8&&r.left>=0&&r.right<=innerWidth&&r.top>=0]})})())`));ok(L.length>1&&L.every(q=>q[0]==q[1]&&q[2]),t+': every letter and number at the edge is over its square ('+L.map(q=>q[0]).join(' ')+')')};
await lt('near and moved');await pic('4-moved');
/* a double tap goes back to the whole night */
for(let i=0;i<2;i++){await T('touchStart',[[cx,cy]]);await wait(30);await T('touchEnd',[]);await wait(60)}await wait(400);const e=await V();ok(e[0]<1.01,'a double tap shows the whole night again');await lt('the whole night');await wait(400);ok(await E(`$('enM')===EN.ink0&&$('enM').inkV===EN.V0&&EN.ik==null&&$('enM').width>9`),'and its drawing is there at once, whole');
/* the list scrolls, a row still flies there, and the map button comes back */
await p.tap('#tbl .rw >> nth=1');await run(80);ok(await E('EN.mode')=='look','a tap on a row still goes there');await pic('5-look');await p.tap('#enB');await run(80);ok(await E('EN.mode')=='map','and the Map button back');await wait(400);await pic('6-back');
console.log(g.errs.slice(0,3).join('\n'),bad?bad+' FAILED':'ALL GOOD');await g.close();process.exit(bad?1:0);

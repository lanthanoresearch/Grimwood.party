/* Posts, furniture and doors in the barn and the cabin (owner message 194), in Node.
   1 what is drawn at body height stops a person: the real meshes against collide(); 2 walking and running at each thing from
   eight sides never goes into it; 3 the AI people still get in to what lies on the tables and out again, the creature in and out of the barn. */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}); let bad = 0;
const need = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
const J = c => JSON.parse(g.ev(`JSON.stringify(${c})`));
g.ev(`for(const e of G.ents){e.__ai=e.ai;e.ai=null;if(e!==G.me){e.pos=[e.mon?300:200+e.id*4,0,260];e.pos[1]=terrainH(e.pos[0],e.pos[2])}}
window.__go=(e,p)=>{Object.assign(e,{state:'ok',st:0,vel:[0,0,0],wv:[0,0],en:100,tired:false,bal:0,dz:0,bkN:0,lmb:0,crT:0,use:null,act:null,anim:null,ground:true,pos:[...p]});if(!e.mon)e.life=100;if(e.rig.rag)e.rig.rag=null;e.rig.first=1;G.over=0;return 0};
window.__run=n=>{for(let i=0;i<n;i++){T0+=1/60;G.t0=G.t0;logic(1/60)}return 0};0`);
for (const t of ['barn', 'cabin']) {
  const S = `REGL.filter(r=>r.t=='${t}'&&r.h!=null).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0]`; if (J(`!${S}`)) { console.log('no ' + t); continue }
  g.ev(`window.__s=${S};0`);
  /* 1: the mesh cut at three heights; every spot whose middle is within a hand of something drawn must push you away */
  const open = J(`(()=>{const s=__s,B=HOUSE[s.t],m=s.t=='barn'?barnMesh():cabinMesh(),V=m.v,K=12,seg=[];for(const y of[.35,.7,1.1,1.5])for(let i=0;i<m.i.length;i+=3){const P=[0,1,2].map(k=>{const q=m.i[i+k]*K;return[V[q],V[q+1],V[q+2]]}),c=[];for(let k=0;k<3;k++){const a=P[k],b=P[(k+1)%3];if((a[1]-y)*(b[1]-y)<0){const f=(y-a[1])/(b[1]-a[1]);c.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])}}if(c.length==2)seg.push(c)}
    const bad=[];for(let u=-B.w-.637;u<=B.w+.6;u+=.1)for(let w=-B.l-.437;w<=B.l+1.5;w+=.1){let d=9;for(const[a,b]of seg){const X=b[0]-a[0],Z=b[1]-a[1],f=clamp(((u-a[0])*X+(w-a[1])*Z)/(X*X+Z*Z||1));d=min(d,hypot(u-a[0]-X*f,w-a[1]-Z*f))}if(d>.1||abs(abs(u)-B.w)<.14&&abs(w)<B.l)continue;const q=toW(s,u,w),p=collide([q[0],s.h+.04,q[1]],.3);if(hypot(p[0]-q[0],p[2]-q[1])<.03)bad.push([+u.toFixed(2),+w.toFixed(2)])}return bad})()`);
  need(open.length < 1, `${t}: everything drawn at body height stops you (${open.length} open spots ${JSON.stringify(open.slice(0, 12))})`);
  /* 2 */
  const T = J(`BOXES.filter(b=>b[0]=='${t}')`); let worst = 0, at = '';
  for (const [, x, z, X, Z, top] of T) for (let a = 0; a < 8; a++) for (const run of [0, 1]) {
    const d = J(`(()=>{const s=__s,a=${a}*PI/4+.2,R=${Math.max(X, Z)}+.9,B=HOUSE[s.t],u=${x}+sin(a)*R,w=${z}+cos(a)*R;if(abs(u)>B.w-.5||abs(w)>B.l-.5||BOXES.some(b=>b[0]==s.t&&abs(u-b[1])<b[3]+.3&&abs(w-b[2])<b[4]+.3))return 0;const q=toW(s,u,w),c=toW(s,${x},${z}),e=G.me;__go(e,[q[0],s.h+.04,q[1]]);IN.yaw=e.yaw=e.look=atan2(c[0]-q[0],c[1]-q[1]);IN.pitch=0;IN.st=0;let m=0;for(let i=0;i<22;i++){IN.d=${run ? '{fwd:1,run:1}' : '{fwd:1}'};for(let k=0;k<3;k++){__aim();T0+=1/60;logic(1/60)}if(e.state!='ok')break;const[b,v]=toLoc(s,e.pos[0],e.pos[2]);if(e.pos[1]<s.h+${top}-.32)m=max(m,min(${X}-abs(b-(${x})),${Z}-abs(v-(${z}))))}IN.d={};return m})()`);
    if (d > worst) { worst = d; at = `${x},${z}` }
  }
  need(worst < .02, `${t}: walking and running at ${T.length} things from all sides never goes into one (${(worst * 100).toFixed(0)} cm ${at})`);
  /* 3 */
  const R = J(`(()=>{const s=__s,B=HOUSE[s.t],e=hunters().find(h=>h!==G.me),out=[];const G_=G.me;G_.pos=[toW(s,0,60)[0],0,toW(s,0,60)[1]];G_.pos[1]=terrainH(G_.pos[0],G_.pos[2]);
   const goals=s.t=='barn'?[[2.9,-3.9],[3.2,-2.4],[2.75,-2.5],[-2.4,-5.2],[-3.9,-2]]:[[-1.7,-1.5],[-1.6,-.6],[1.7,-1.6],[1.75,-2.3]];
   const walk=(a,b,stop,sec)=>{const p=toW(s,...a),q=toW(s,...b);__go(e,[p[0],surf(p[0],p[1],s.h+.3),p[1]]);e.ai=mkHumAI(3);const T=[q[0],s.h,q[1]];for(let i=0;i<sec*30;i++){const I={...IDLE,yaw:e.look};e.ai.unst=max(0,(e.ai.unst||0)-1/30);e.ai.stT=(e.ai.stT||0)-1/30;go(e,I,T,0,.4);G.t+=1/30;hunterStep(e,I,1/30);if(dist2(e.pos,T)<stop)return i/30}return-1};
   for(const o of goals){out.push(['in',o,walk([3,B.l+6],o,1.9,25)]);out.push(['out',o,walk([o[0]*.5,o[1]>0?o[1]:min(o[1]+2.6,1.5)],[-6,-B.l-5],1.5,40)])}e.ai=null;return out})()`);
  const lost = R.filter(r => r[2] < 0); need(!lost.length, `${t}: the AI people get in to what lies there and out again (${R.length - lost.length} of ${R.length}; slowest ${Math.max(...R.map(r => r[2])).toFixed(0)} s) ${JSON.stringify(lost)}`);
}
console.log(bad ? `indoors: ${bad} FAILED` : 'indoors ok'); process.exit(bad ? 1 : 0);

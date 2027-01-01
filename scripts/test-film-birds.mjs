// What flies in the films goes on flying (owner message 378): through the sunset before the night, on into the night, and
// through the sunrise after it. Every bird and bat is measured each frame: where it is and how its wings stand.
// Usage: node scripts/test-film-birds.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const SEEDS = ['BIRD3', 'BIRD4', 'BIRD9'];   // (woods with an open place for the bats round the start)
for (const sea of [0, 1]) {
  const g = await bootNode({role: 'h', seed: 11 + sea, pre: `SET.opt=seaPick(SET.opt,${sea})`});
  /* steps the page as the frame loop does; for each kind and number: the way it went and its wing, frame by frame */
  g.ev(`window.__fly=(n,cam)=>{const O={n:0,seen:0,still:0,wing:0,jump:0,pop:0,k:{},v:[1e9,0]};let L=window.__L||{};for(let i=0;i<n;i++){T0+=1/30;const c=cam&&cam(1/30);if(c){CAMV.pos=c.cam;CAMV.D=c.D}else if(G.me)CAMV.pos=add(G.me.pos,[0,1.7,0]);logic(1/30);const M={};
    for(const k of ['bird','crow','bat','owlf']){const l=WLF.list[k]||[],m=l.length/12;for(let j=0;j<m;j++){const p=l.slice(j*12,j*12+3),w=l[j*12+8],s=l[j*12+3],a=k+j,q=L[a];M[a]=[p,w];O.n++;O.k[k]=(O.k[k]||0)+1;
      const v=sub(p,CAMV.pos),d=len(v);if(c&&dot(v,c.D)/d>1/hypot(1,c.fov*1.4))O.seen++;
      if(q&&k!='owlf'){const u=dist(p,q[0])*30;O.v=[min(O.v[0],u),max(O.v[1],u)];if(u<.4)O.still++;if(u>60)O.jump++;if(abs(w-q[1])<1e-4)O.wing++}
      else if(!q&&k=='bat'&&s>.4)O.pop++}}L=M}window.__L=L;return JSON.stringify(O)};0`);
  const say = r => `${JSON.stringify(r.k)}, in the picture ${r.seen}, ${r.v[0].toFixed(1)}..${r.v[1].toFixed(1)} m/s, still ${r.still}, wings still ${r.wing}, out of nowhere ${r.pop}, leaps ${r.jump}`;
  const fine = r => !r.still && r.wing < r.n * .02 && !r.jump && !r.pop;
  for (const sd of SEEDS) {
    const tag = (sea ? 'winter ' : 'summer ') + sd + ': ';
    g.ev(`__L=null;loadWorld('${sd}',G.setup.opt);G.setup={...G.setup,seed:'${sd}'};G.inf=false;G.len=900;G.phase='cut';G.ct=0;G.t=.05;G.winner=null;G.R=null;for(const e of G.ents){e.ai=null;e.vel=[0,0,0]}cutStart(G.setup);0`);
    let r = JSON.parse(g.ev('__fly(404,cutCam)')); ok(r.seen > 60 && (sea || r.k.bat > 0) && fine(r), tag + 'the sunset: ' + say(r));
    r = JSON.parse(g.ev('__fly(90,null)')); ok(g.ev('G.phase') == 'play' && (sea || r.n > 0) && fine(r), tag + 'and on into the night: ' + say(r));
    /* the night ends while crows are on their way over */
    g.ev(`G.t=G.len-1;WLF.crows=[{k:1,t:G.t-8,a:1,n:5,q:Array(12).fill(.5),c:null}];__L=null;G.winner='dawn';startRise();0`);
    r = JSON.parse(g.ev('__fly(240,riseCam)')); ok(r.k.crow > 0 && fine(r), tag + 'the sunrise: ' + say(r));
  }
  if (g.errs.length) { bad++; console.log('FAIL ' + String(g.errs[0]).slice(0, 300)) }
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

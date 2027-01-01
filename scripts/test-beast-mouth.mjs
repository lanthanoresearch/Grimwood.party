// The Beast's head (owner message 393: "Its mouth looks dislocated"): in Node, from the parts of its sculpt and the bones of
// its rig: at rest the lower teeth stand just under the upper ones, wide open they are well apart, no part of the neck
// comes between them however it stoops, and what the shader calls its eyes is where the eyes are.
import {bootNode} from './lib-node-game.mjs';
let fail = 0; const ok = (c, m, x) => { console.log(c ? 'ok  ' : 'FAIL', m, c || x == null ? '' : JSON.stringify(x)); if (!c) fail++ };
const g = await bootNode({role: 'h', seed: 5, pre: `SET.mk='b';`}), J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
g.ev(`window.__bm=(jaw,walk)=>{const m=monsters()[0];m.mtype=0;m.ai=null;m.state='ok';m.jaw=jaw;m.vel=walk?[sin(m.yaw)*3,0,cos(m.yaw)*3]:[0,0,0];let r=m.rig;for(let i=0;i<20;i++){m.jaw=jaw;m.anim=null;r.update(m,1/30,(x,z)=>m.pos[1])}
 const B=r.B,at=(b,v)=>skinAt(B,b,v),up=[],lo=[],Rh=r.w.Rh,hea=r.w.hea,loc=p=>m3v(m3t(Rh),sub(p,hea));
 for(const q of beastHead()){if(q.mat==11&&q.bone==4)up.push(loc(at(4,q.a)));if(q.mat==11&&q.bone==17)lo.push(loc(at(17,q.a)))}
 const fr=a=>a.reduce((x,y)=>y[2]>x[2]?y:x),U=fr(up),L=fr(lo);
 let neck=-9;for(const q of beastBody())if(q.b[1]>1.8&&(q.bone==2||q.bone==3)&&abs(q.b[0])<.01&&q.b[1]>1.9){const p=loc(at(q.bone,q.b));neck=max(neck,p[2]+q.rb)}
 return {gap:U[1]-L[1],fore:L[2]-U[2],neck,teeth:min(...up.map(v=>v[2]))}};0`);
const rest = J('return __bm(0,0)'), roar = J('return __bm(1,0)'), run = J('return __bm(0,1)');
ok(rest.gap > .02 && rest.gap < .1, 'at rest the teeth nearly meet', rest);
ok(Math.abs(rest.fore) < .07, 'the lower jaw stands under the upper one', rest);
ok(roar.gap > rest.gap + .08 && roar.gap < .34, 'a roar opens it wide, not off its hinges', roar);
ok(rest.neck < rest.teeth + .03 && run.neck < run.teeth + .03, 'the neck stays behind the teeth, standing and running', {rest, run});
const e = J(`const q=beastHead().find(q=>q.mat==8);return q.a`), src = J(`return beastFS()`), c = /abs\(vR\.x\)-([\d.]+),vR\.y-([\d.]+),vR\.z-([\d.]+)/.exec(src).slice(1).map(Number);
ok(Math.hypot(Math.abs(e[0]) - c[0], e[1] - c[1], e[2] - c[2]) < .01, 'its eyes glow where its eyes are', {e, c});
console.log(fail ? fail + ' FAILED' : 'ALL GOOD'); process.exit(fail ? 1 : 0);

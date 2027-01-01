// A tap at a thing that starts and ends between two frames (a phone that stutters) still picks it up; held or slow it does as before, once;
// and the same at the host, when the input with the tap is replaced before the game saw it (owner message 473). Node, no browser.
// Usage: node scripts/test-quick-tap.mjs
import {nodeNight} from './lib-node-sim.mjs';
const S = nodeNight({role: 'h', seed: 'TAP1', pre: `SET.fill=false;SET.max=2;SET.mon=1;SET.mode='classic';SET.opt.dark=0`}), E = s => S.E(s), J = s => JSON.parse(E(`JSON.stringify(${s})`));
let bad = 0; const ok = (v, w, i) => { console.log((v ? 'ok   ' : 'FAIL ') + w + (v ? '' : ' ' + JSON.stringify(i))); if (!v) bad++ };
E(`globalThis.__put=()=>{const e=G.me;e.tool=null;e.act=null;e.use=null;e.usedE=0;e.dis=0;e.hg=0;G.items=G.items.filter(i=>dist2(i.p,e.pos)>6);const a=e.look,x=e.pos[0]+sin(a)*.8,z=e.pos[2]+cos(a)*.8,it={id:G.nid=(G.nid||9e5)+1,k:'bar',p:[x,surf(x,z,e.pos[1]+1),z],yaw:0};G.items.push(it);IN.yaw=e.look;IN.pitch=-.7;e.pitch=-.7;refreshHold(e);return it.id};
globalThis.__run=(n,I)=>{for(let i=0;i<n;i++){const q=I?I(i):readInput(G.me);simStep(1/30,{[G.me.id]:q})}};globalThis.__has=()=>G.me.tool?G.me.tool.k:'';for(const m of monsters()){m.pos=[m.pos[0]+300,m.pos[1],m.pos[2]]}G.phase='play';paused=false;0`);
console.log('     playing, asleep, paused:', E(`JSON.stringify([playing(),G.phase,!!paused])`));
const go = (what, s) => { E('__put();0'); const seen = J(`(()=>{const x=interact(G.me);return x&&x.a})()`); E(s + ';0'); const t = J('__has()'); ok(t == 'bar', what, [seen, t]) };
go('a tap within one frame', `actDown(1);actUp();__run(40)`);
go('a tap of two frames', `actDown(1);__run(2);actUp();__run(40)`);
go('held down', `actDown(1);__run(40);actUp();__run(4)`);
E(`__put();actDown(0,'help');actUp('help');__run(40);0`); ok(J('__has()') == '', 'a button for something else does not pick it up', J('__has()'));
go('at the host: the tap replaced before the game saw it', `const e=G.me,I0=u=>({mx:0,mz:0,yaw:e.look,pitch:-.7,use:u,...(u?{us:1}:{})});G.rin[e.id]={};nsUseIn(e,I0(1),1);nsUseIn(e,I0(0),2);__run(40,i=>{const r=G.rin[e.id];if(i==1)nsUseIn(e,I0(0),3);const q={...G.rin[e.id]};for(const k of EDGE)G.rin[e.id][k]=0;return q})`);
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

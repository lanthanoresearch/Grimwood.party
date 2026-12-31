// How the Shrike finishes somebody (46f-ways-to-kill, 46g-shrike-moves; docs/work/shrike-body.md): each way as a strip of moments on
// an empty floor, in the game's own rules, and what it does with a trunk, a club and a body.
// Usage: node scripts/build.mjs && node scripts/shots-shrike-ends.mjs [out=.shots-shrike-ends] [only=spear,...] [n=8] [cols=4] [a=1.2: from where] [q=med] [cw=420 ch=380]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
import {run} from './shots-shrike.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', 8), COLS = +arg('cols', 4), CW = +arg('cw', 420), CH = +arg('ch', 380), A = +arg('a', 1.2), out = arg('out', '.shots-shrike-ends');
const g = await boot({out, role: 'h', w: 320, h: 200, day: false, quality: arg('q', 'med'), seed: 11, pre: `SET.mon=1;SET.mk='f';SET.wake=0`});
await run(g, ['none']);
await g.E(`(()=>{globalThis.M_=monsters()[0];const H=hunters().filter(h=>h!==G.me);globalThis.V_=H[0];globalThis.O_=H[1]||H[0];M_.ai=null;for(const h of H)h.ai=null;
  globalThis.put=(e,x,z)=>{e.pos=[x,terrainH(x,z),z];e.vel=[0,0,0]};
  globalThis.B_=(()=>{const p=G.me.pos;let b,bs=1e9;for(let i=0;i<900;i++){const x=p[0]+(i%30-15)*7,z=p[2]+(floor(i/30)-15)*7;if(hypot(x-p[0],z-p[2])<25||structAt(x,z)||waterAt(x,z)!=null)continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z-3)<9)c++});const s=c*3+abs(terrainH(x,z+8)-terrainH(x,z-3))*2+abs(terrainH(x+4,z)-terrainH(x-4,z));if(s<bs){bs=s;b=[x,z]}}return b})();
  globalThis.go_=(n,J={},K={})=>{for(let i=0;i<n;i++){T0+=1/60;const I={...IDLE,yaw:0,pitch:0,...K};simStep(1/60,{[G.me.id]:{...IDLE},[M_.id]:{...I,...J}});grips();for(const e of G.ents){if(e.state=='dead'&&e.frozen)continue;e.rig.update(e,1/60,surf)}J={}}};
  globalThis.fresh=(gs,x=B_[0],z=B_[1])=>{for(const e of [V_,O_]){setState(e,'ok');Object.assign(e,{life:100,how:null,limb:[1,1,1,1],cut:[0,0,0,0],brk:[0,0,0,0],wound:[0,0,0,0],headless:0,torn:0,tornG:0,kst:0,gore:0,dz:0,stun:0,by:null,an:null,anH:0,grabT:0,frozen:0,taken:0,deadT:0,flyT:0,flyA:0,lastHow:null,lastMon:null,scarfT:1,helm:0,prone:false,deadDir:1});e.rig.rag=null}
    setState(M_,'ok');Object.assign(M_,{anim:null,cd:0,vic:null,fatal:false,stag:0,pain:0,life:M_.maxLife,fnT:0,vd:null,topY:null,yaw:0,look:0,at:null,kvWant:null,tool:null,gore:0,wing:null});put(M_,x,z);put(V_,x,z+1.9);put(O_,x+40,z);put(G.me,x-40,z);V_.yaw=V_.look=gs=='b'?0:PI;go_(20);if(gs=='l'){fall(V_,'trip');go_(60);V_.pos=[x,V_.pos[1],z+1.6]}};
  globalThis.shot_=(a=${A},h=1.6,half=.36,d=5.6,lt='studio')=>{const p=add(M_.pos,[0,0,.55]),L=__LT[lt];for(const q of L.L){q[0]=[...q[0]];q[0][1]+=M_.pos[1]}const o=add(p,[sin(a)*d,h,cos(a)*d]),P=__pic([M_,V_,...(globalThis.X_||[])],lt,o,add(p,[0,1.15,0]),half,${CW},${CH});for(const q of L.L)q[0][1]-=M_.pos[1];return P};return 0})()`);
const save = (name, d) => { writeFileSync(`${g.out}/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', name) };
const want = arg('only', '').split(',').filter(Boolean), on = n => !want.length || want.includes(n);
const BY = JSON.parse(await g.E(`JSON.stringify([END_BY[3]||{f:[],b:[],l:[]},Object.fromEntries(Object.keys(ENDS).map(k=>[k,[ENDS[k].len,ENDS[k].mv]]))])`)), side = {}, T0 = +arg('t0', .3), T1_ = +arg('t1', 0);
for (const s in BY[0]) for (const w of BY[0][s]) side[w] = s;
for (const w of new Set([...Object.keys(side), ...want.filter(w => BY[1][w])])) {
  if (!on(w)) continue; const s = side[w] || arg('gs', 'f'), len = BY[1][w][0], T1 = T1_ || len - .15; await g.E(`window.__c=[];fresh('${s}');monSeize(M_,V_);V_.gs='${s}';go_(50);const E0_=waysOf(M_)['${s}'];M_.ai={hp:{w:'${w}'}};monFinish(M_,V_,0);M_.ai=null;0`);
  for (let i = 0; i < N; i++) { const t = T0 + (T1 - T0) * i / (N - 1);
    await g.E(`for(let i=0;i<260&&M_.state=='kill'&&M_.anim.t<${t}||i<0;i++)go_(1);if(M_.state!='kill')go_(12);__c.push([shot_(),'${w} '+(M_.anim?M_.anim.t:9).toFixed(2)+' '+M_.state+' '+V_.state]);0`) }
  save(w, await g.E(`__sheet(__c,${COLS},${CW},${CH})`));
}
/* other things: [set up, then [frames, what is pressed] for each picture] */
const act = async (name, js, L, sh = 'shot_()') => { if (!on(name)) return; await g.E(`window.__c=[];${js};0`); for (const [n, J] of L) await g.E(`go_(${n},${J || '{}'});__c.push([${sh},'${name} '+(M_.anim?M_.anim.n+' '+M_.anim.t.toFixed(2):'')+' '+M_.state+' '+V_.state]);0`); save(name, await g.E(`__sheet(__c,${COLS},${CW},${CH})`)) };
await act('dash', `fresh('f');monSeize(M_,V_);go_(50);M_.anim={n:'slam',t:0,len:1.1,dash:[M_.pos[0],M_.pos[1]+1.3,M_.pos[2]+2.4],dw:'dashTree'}`, [[8], [8], [5], [6], [5], [6], [8], [10]]);
await act('club', `fresh('f');M_.tool={id:G.nid++,k:'stick'};go_(20)`, [[1, '{atk:1}'], [6], [6], [6], [6], [6], [8], [10]]);
await act('body', `fresh('l');killH(V_,'claw');go_(60);bodySeize(M_,V_)`, [[12], [20], [30], [30, '{mz:1}'], [30, '{thr:1}'], [12], [8], [10]]);
await act('bodyair', `fresh('l');killH(V_,'claw');go_(60);bodySeize(M_,V_);go_(60);flyOff(M_)`, [[20], [30], [30], [30], [20], [1, '{atk:1}'], [12], [20]], `(()=>{const y=M_.pos[1];M_.pos[1]-=0;return shot_(${A},.6,.5,8)})()`);
console.log('oops', await g.E(`typeof OOPS=='object'?JSON.stringify(OOPS).slice(0,1500):''`), g.errs.slice(0, 5)); await g.close(); process.exit(0);

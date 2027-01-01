// The marksman rifle (owner message 456): five rounds, a little more than the handgun, hits as far as you can see, the eye goes down behind the barrel, nearer, with a dot; a tap fires without that (485); no light from it (486). Usage: node scripts/test-rifle.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/rifle', role: 'h', w: 480, h: 270, day: false, quality: 'low', seed: 5, pre: "SET.max=4;SET.mon=1;SET.wake=0;"}), E = g.E, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
let bad = 0; const ok = (c, t, v) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : ' ' + JSON.stringify(v))) };
await E(`for(const e of G.ents)e.ai=null;window.__m=monsters()[0];solidRay=()=>null;window.give=(k,n)=>{const e=G.me;e.tool={id:9001,k,ammo:n};e.lt=null;e.state='ok';e.prone=e.crouch=false;e.vel=[0,0,0];e.cd=0;refreshHold(e)};
window.shoot=(k,d,aim)=>{give(k,5);const e=G.me,m=__m;m.state='ok';m.life=m.max||m.life;e.pos=[0,300,0];m.pos=[0,300,d];m.yaw=0;updRig&&0;const c=[];let hit=0;const h0=hurtMon;hurtMon=(q,v)=>{hit=v};const mr=monRay;try{for(let i=0;i<40;i++){hit=0;e.aim=!!aim;e.azT=aim?1:0;e.cd=0;e.tool.ammo=5;const o=add(e.pos,[0,eyeY(e,1.45),0]),t=[0,300+1.6,d],D=norm(sub(t,o));aimFrom=()=>D;monRay=(q,O,DD,r)=>{const s=(d-O[2])/DD[2],p=madd(O,DD,s);return[hypot(p[0],p[1]-301.6)<.6,s]};fire(e);c.push(hit)}}finally{hurtMon=h0;monRay=mr}return c};window.updRig=null;0`);
const pct = a => a.filter(v => v > 0).length / a.length, mid = a => { const b = a.filter(v => v > 0).sort((x, y) => x - y); return b[b.length >> 1] || 0 };
const af = await J(`typeof aimFrom`); ok(af == 'function', 'aimFrom', af);
const near = await J(`shoot('rifle',20,1)`), far = await J(`shoot('rifle',300,1)`), rv = await J(`shoot('revolver',20,1)`), rvf = await J(`shoot('revolver',300,1)`), hip = await J(`shoot('rifle',60,0)`);
ok(pct(far) > .9, 'aimed and standing still it hits at 300 m', pct(far)); ok(pct(rvf) == 0, 'a revolver does not', pct(rvf)); ok(pct(hip) < .7, 'from the hip it is wild', pct(hip));
const a = mid(near), b = mid(rv); ok(a >= b && a < b * 1.4, 'it does what the handgun does and a little more', [a, b]); ok(mid(far) == a || Math.abs(mid(far) / a - 1) < .35, 'as hard far away', [mid(far), a]);
ok(await J(`GUNS.rifle.cap==5&&AMMO_FOR.rrounds=='rifle'&&gunKit(4)=='rifle'&&LONGT.rifle==1`), 'five in the magazine, rounds of its own, in the loadouts, carried on the back');
/* the eye behind the barrel */
await E(`give('rifle',5);G.me.pos=[0,terrainH(0,0),0];0`);
const sc = await J(`(()=>{const e=G.me,o=[];SCP.k=0;SCP.on=0;const go=(n,aim)=>{for(let i=0;i<n;i++){T0+=.033;IN.aimOn=aim?1:0;e.aim=aim;o.f=scopeFov(e,.66)}};G.phase='play';go(3,false);const f0=o.f,F=[];for(let i=0;i<25;i++){go(1,true);F.push(o.f)}const r={f0,f1:o.f,on:SCP.on,fp:fpNow(e),turn:scopeTurn(),t:F.findIndex(f=>f<o.f*1.02)*.033,jump:max(...F.map((f,i)=>i?F[i-1]-f:f0-f))/(f0-o.f),own:aimView(e)};go(25,false);r.off=SCP.on;r.f2=o.f;
  for(let i=0;i<25;i++){T0+=.033;IN.aimOn=0;e.aim=true;o.f=scopeFov(e,.66)}r.tap=[SCP.on,o.f,aimView(e)];e.tool.ammo=0;e.anim=null;go(25,true);r.empty=SCP.on;give('revolver',6);go(25,true);r.rv=SCP.on;r.rvv=aimView(e);return r})()`);
ok(sc.on == 1 && sc.fp && sc.f0 / sc.f1 > 2 && sc.f0 / sc.f1 <= 3, 'aim held: the eye behind the barrel, two to three times as near', sc); ok(sc.t >= .2 && sc.t <= .5 && sc.jump < .25, 'in a quarter to half a second, without a jump', [sc.t, sc.jump]); ok(sc.turn < .5, 'and you turn slower in it', sc.turn);
ok(!sc.off && Math.abs(sc.f2 - sc.f0) < .01 && !sc.empty && !sc.rv && sc.rvv == 1, 'let go, out of rounds or with another gun: the ordinary view', sc); ok(!sc.tap[0] && Math.abs(sc.tap[1] - sc.f0) < .01 && !sc.tap[2], 'the gun up for a shot without aiming: nothing comes nearer', sc.tap);
/* played: a tap on Fire, then aim held and a shot */
await E(`give('rifle',5);G.me.pos=[0,terrainH(0,0),0];IN.rmb=0;IN.aimOn=0;INM.aim=0;0`); await g.tick(8); await E(`window.__z=[1,0];IN.e.atk=1;0`);
for (let i = 0; i < 24; i++) { await g.tick(1); await E(`__z[0]=min(__z[0],SCP.k?0:1);__z[1]=max(__z[1],SCP.on);0`) }
const tap = await J(`({n:G.me.tool.ammo,z:__z})`); ok(tap.n == 4 && tap.z[0] == 1 && !tap.z[1], 'a tap on fire shoots and does not zoom', tap);
const light = `(()=>({ad:+(WX.adapt||1).toFixed(3),ex:env.ex,n:FX.lights.length}))()`; await E(`window.__T=1;WX.settle=1;WX.force=1;S.fp=true;0`)/* (eyes get used to the dark by themselves, zoom or not: here they are settled, and no cloud passes) */; await g.tick(30); const l0 = await J(light); await E(`IN.rmb=1;0`); await g.tick(24); const l1 = await J(light), held = await J(`({on:SCP.on,k:SCP.k})`);
ok(held.on == 1 && held.k == 1, 'aim held, played: behind the barrel', held); ok(l1.n <= l0.n && Math.abs(l1.ex / l0.ex - 1) < .05, 'and no light comes with it', [l0, l1]);
await E(`IN.e.atk=1;0`); await g.tick(6); const shotk = await J(`({n:G.me.tool.ammo,on:SCP.on,g:G.me.rig.w.grR||G.me.rig.w.grL,D:CAMV.D})`); ok(shotk.n == 3 && shotk.on == 1 && Math.hypot(...shotk.g.map((v, i) => v - shotk.D[i])) < .2, 'a shot kicks a little, the view stays clear', shotk); await E(`IN.rmb=0;0`);
/* by touch: one button, held it aims, let go it fires */
await E(`S.fp=false;IN.rmb=0;IN.aimOn=0;INM.aim=0;give('rifle',5);G.me.pos=[0,terrainH(0,0),0];0`); await g.tick(30);
const touch = async n => { await E(`window.__z=0;window.__s=null;{const o=emit;window.__o=window.__o||o;emit=(k,v)=>{if(k=='shot'){const e=G.me;__s={az:e.azT,d:v.d,to:aimFrom(e,add(e.pos,[0,1.45,0]))}}return __o(k,v)}}IN.touchUse=1;useDown();0`);
  for (let i = 0; i < n; i++) { await g.tick(1); await E(`__z=max(__z,SCP.k);0`) } const k = await E('SCP.k'); await E(`useUp();IN.touchUse=0;0`); for (let i = 0; i < 24; i++) { await g.tick(1); await E(`__z=max(__z,SCP.k);0`) } return {k, ...await J(`({z:__z,s:__s,n:G.me.tool.ammo})`)} };
const tt = await touch(3), th = await touch(30); await E(`emit=__o;0`);
ok(tt.n == 4 && tt.z == 0, 'by touch a tap fires and does not zoom', tt); ok(th.n == 3 && th.k == 1 && th.s && th.s.az > .2, 'held it zooms in, and let go the shot is an aimed one', th);
/* the loadout: picked as your gun, a night starts with it in your hands, five in it (owner message 463) */
const st = await J(`(()=>{const o={...G.setup.opt},r={};const A=cleanAp({...AP0,hp:4,pg:1,st:0});r.ap=[A.hp,A.pg];r.st=START_KIT[wornAp(A,o).st];r.hunt=START_KIT[wornAp(cleanAp({...AP0,hp:4,pg:0}),{...o,hunt:1}).st];r.pic=THPIC.of.includes('rifle');r.old=cleanAp({...AP0,hp:2,pg:1}).hp;return r})()`);
ok(st.ap[0] == 4 && st.ap[1] == 1 && st.st == 'rifle' && st.hunt == 'rifle' && st.pic && st.old == 2, 'picked in the loadout you start with it, in a hunt too', st);
ok(await J(`/marksman rifle/.test(NAMES.rifle)`), 'on the ground it says what it is');
/* over the wire, and a loadout */
ok(await J(`(()=>{const v={k:'rifle',ammo:4};const a=JSON.parse(JSON.stringify(v));flareOut(a);flareIn(a);return a.k=='rifle'&&a.ammo==4})()`), 'goes to the others and comes back as what it is');
await g.tick(4); ok(g.errs.length == 0, 'no errors', g.errs.slice(0, 3)); console.log(bad ? bad + ' failed' : 'ALL GOOD'); await g.close(); process.exit(bad ? 1 : 0);

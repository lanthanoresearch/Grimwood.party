// The marksman rifle (owner message 456): five rounds, a little more than the handgun, hits as far as you can see, a glass with a dot. Usage: node scripts/test-rifle.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/rifle', role: 'h', w: 480, h: 270, day: false, quality: 'low', seed: 5, pre: "SET.max=4;SET.mon=1;SET.wake=0;"}), E = g.E, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
let bad = 0; const ok = (c, t, v) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : ' ' + JSON.stringify(v))) };
await E(`for(const e of G.ents)e.ai=null;window.__m=monsters()[0];solidRay=()=>null;window.give=(k,n)=>{const e=G.me;e.tool={id:9001,k,ammo:n};e.lt=null;e.state='ok';e.prone=e.crouch=false;e.vel=[0,0,0];e.cd=0;refreshHold(e)};
window.shoot=(k,d,aim)=>{give(k,5);const e=G.me,m=__m;m.state='ok';m.life=m.max||m.life;e.pos=[0,300,0];m.pos=[0,300,d];m.yaw=0;updRig&&0;const c=[];let hit=0;const h0=hurtMon;hurtMon=(q,v)=>{hit=v};const mr=monRay;try{for(let i=0;i<40;i++){hit=0;e.aim=!!aim;e.cd=0;e.tool.ammo=5;const o=add(e.pos,[0,eyeY(e,1.45),0]),t=[0,300+1.6,d],D=norm(sub(t,o));aimFrom=()=>D;monRay=(q,O,DD,r)=>{const s=(d-O[2])/DD[2],p=madd(O,DD,s);return[hypot(p[0],p[1]-301.6)<.6,s]};fire(e);c.push(hit)}}finally{hurtMon=h0;monRay=mr}return c};window.updRig=null;0`);
const pct = a => a.filter(v => v > 0).length / a.length, mid = a => { const b = a.filter(v => v > 0).sort((x, y) => x - y); return b[b.length >> 1] || 0 };
const af = await J(`typeof aimFrom`); ok(af == 'function', 'aimFrom', af);
const near = await J(`shoot('rifle',20,1)`), far = await J(`shoot('rifle',300,1)`), rv = await J(`shoot('revolver',20,1)`), rvf = await J(`shoot('revolver',300,1)`), hip = await J(`shoot('rifle',60,0)`);
ok(pct(far) > .9, 'aimed and standing still it hits at 300 m', pct(far)); ok(pct(rvf) == 0, 'a revolver does not', pct(rvf)); ok(pct(hip) < .7, 'from the hip it is wild', pct(hip));
const a = mid(near), b = mid(rv); ok(a >= b && a < b * 1.4, 'it does what the handgun does and a little more', [a, b]); ok(mid(far) == a || Math.abs(mid(far) / a - 1) < .35, 'as hard far away', [mid(far), a]);
ok(await J(`GUNS.rifle.cap==5&&AMMO_FOR.rrounds=='rifle'&&gunKit(4)=='rifle'&&LONGT.rifle==1`), 'five in the magazine, rounds of its own, in the loadouts, carried on the back');
/* the glass */
await E(`give('rifle',5);G.me.pos=[0,terrainH(0,0),0];0`);
const sc = await J(`(()=>{const e=G.me,o=[];SCP.k=0;SCP.on=0;const go=(n,aim)=>{for(let i=0;i<n;i++){T0+=.033;e.aim=aim;o.f=scopeFov(e,.66)}};G.phase='play';go(3,false);const f0=o.f;go(25,true);const r={f0,f1:o.f,on:SCP.on,fp:fpNow(e),vis:!!SCP.el&&!SCP.el.hidden,turn:scopeTurn()};go(25,false);r.off=SCP.on;r.f2=o.f;e.tool.ammo=0;e.anim=null;go(25,true);r.empty=SCP.on;give('revolver',6);go(25,true);r.rv=SCP.on;return r})()`);
ok(sc.on == 1 && sc.fp && sc.vis && Math.abs(sc.f0 / sc.f1 - 3) < .2, 'aiming, the eye goes to the glass: three times as near', sc); ok(sc.turn < .5, 'and you turn slower in it', sc.turn); ok(!sc.off && Math.abs(sc.f2 - sc.f0) < .01 && !sc.empty && !sc.rv, 'let go, out of rounds or with another gun: the ordinary view', sc);
/* the loadout: picked as your gun, a night starts with it in your hands, five in it (owner message 463) */
const st = await J(`(()=>{const o={...G.setup.opt},r={};const A=cleanAp({...AP0,hp:4,pg:1,st:0});r.ap=[A.hp,A.pg];r.st=START_KIT[wornAp(A,o).st];r.hunt=START_KIT[wornAp(cleanAp({...AP0,hp:4,pg:0}),{...o,hunt:1}).st];r.pic=THPIC.of.includes('rifle');r.old=cleanAp({...AP0,hp:2,pg:1}).hp;return r})()`);
ok(st.ap[0] == 4 && st.ap[1] == 1 && st.st == 'rifle' && st.hunt == 'rifle' && st.pic && st.old == 2, 'picked in the loadout you start with it, in a hunt too', st);
ok(await J(`/marksman rifle/.test(NAMES.rifle)`), 'on the ground it says what it is');
/* over the wire, and a loadout */
ok(await J(`(()=>{const v={k:'rifle',ammo:4};const a=JSON.parse(JSON.stringify(v));flareOut(a);flareIn(a);return a.k=='rifle'&&a.ammo==4})()`), 'goes to the others and comes back as what it is');
await g.tick(4); ok(g.errs.length == 0, 'no errors', g.errs.slice(0, 3)); console.log(bad ? bad + ' failed' : 'ALL GOOD'); await g.close(); process.exit(bad ? 1 : 0);

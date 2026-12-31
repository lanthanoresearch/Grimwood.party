/* Owner message 310: a bullet in the head does far more than one in the body; legs and arms cost hardly any life at once and never kill
   by themselves, people or creature; only the bleeding they leave can. Node. */
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const t0 = Date.now(), g = await bootNode({role: 'h', seed: 5}), E = g.ev; console.log(`     started in ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
E(`{const e=G.me,m=monsters()[0],h=hunters().find(x=>x!==e);for(const o of G.ents){o.ai=null;if(o!==e&&o!==m&&o!==h)o.pos=[o.pos[0]+500,0,o.pos[2]]}globalThis.__m=m;globalThis.__h=h;
let w=null;for(let q=0;q<4000&&!w;q++){const x=G.me.pos[0]+(q%64-32)*2,z=G.me.pos[2]+((q/64|0)-32)*2,y=terrainH(x,z);let fine=!waterInfo(x,z);for(let k=2;k<=10&&fine;k+=2)if(abs(terrainH(x,z+k)-y)>.5)fine=false;if(fine&&solidRay([x,y+1.4,z],[0,0,1],11)==null&&solidRay([x,y+.7,z],[0,0,1],11)==null)w=[x,y,z]}globalThis.__w=w;
const pose=o=>{const P=o.rig.w,D=sub(o.pos,o.__p0||o.pos);return P};
globalThis.__set=(o,q)=>{const p=[w[0],0,w[2]+q];p[1]=terrainH(p[0],p[2]);const d=sub(p,o.pos);for(const k of Object.keys(o.rig.w)){const v=o.rig.w[k];if(Array.isArray(v)&&v.length==3&&typeof v[0]=='number')o.rig.w[k]=add(v,d)}o.pos=p;o.vel=[0,0,0];o.state='ok';o.anim=null};
globalThis.__shot=(o,gun,q,part)=>{e.pos=[...w];e.vel=[0,0,0];e.state='ok';e.pitch=0;__set(o,q);const P=o.rig.w,to=part=='head'?add(P.hea,m3v(P.Rh,o.mon?mul([0,.05,.12],MK):[0,.1,.08])):part=='chin'?add(P.hea,m3v(P.Rh,[0,.02,.09])):part=='crown'?add(P.hea,m3v(P.Rh,[0,.17,.02])):part=='chest'?mix3(P.che,P.nec,.35):part=='body'?mix3(P.spi||P.pel,P.che,.6):part=='leg'?mix3(P.knL,P.anL,.3):mix3(P.elL,P.wrL,.4);e.tool={id:78,k:gun,ammo:9};e.lt=null;e.at=[...to];const l=o.life;const R=Math.random;fire(e);return +(l-o.life).toFixed(1)}}0`);
ok(E(`!!__w&&!!__h`), 'a clear place to shoot across');
const mean = (o, gun, q, part, n = 24) => E(`{const r=[];for(let i=0;i<${n};i++){const o=${o};o.life=o.maxLife||(o.mon?700:100);o.wound=o.wound&&[0,0,0,0];o.brk=o.brk&&[0,0,0,0];o.leak=0;o.kst=null;r.push(__shot(o,'${gun}',${q},'${part}'))}r.sort((a,b)=>a-b);r[r.length>>1]}`);
for (const [gun, body] of [['revolver', 140], ['shotgun', 260]]) {
  const r = Object.fromEntries(['head', 'body', 'arm', 'leg'].map(p => [p, mean('__m', gun, 5, p)])); console.log('     creature, ' + gun + ' from 5 m:', JSON.stringify(r));
  ok(r.head >= r.body * 1.8, `${gun}: its head costs it about twice its body`); ok(r.leg > 0 && r.leg <= r.body * .25 && r.arm <= r.body * .4, `${gun}: its legs and arms cost it little`);
}
for (const tough of [0, 1, 2, 3]) for (const gun of ['revolver', 'shotgun']) { const r = JSON.parse(E(`{G.setup.opt={...G.setup.opt,tough:${tough}};const m=__m;m.leak=0;m.state='ok';m.life=m.maxLife=monLife();const L=m.life;let n=0,first=null;while(alive(m)&&n<60){__shot(m,'${gun}',3,'head');n++;if(n==1)first=[alive(m),+(m.life/L).toFixed(2)]}JSON.stringify([L,first,n])}`)); ok(r[1][0] && r[1][1] <= .9 && r[2] > 1, `a creature of ${r[0]} life, ${gun} in the head from 3 m: ${Math.round(r[1][1] * 100)} % left after one, dead after ${r[2]}`) }
E(`G.setup.opt={...G.setup.opt,tough:1};__m.state='ok';__m.life=__m.maxLife=700;0`);
E(`__m.pos=[__m.pos[0]+400,0,__m.pos[2]];0`);
/* (the revolver wanders a little: about nine in ten at 6 m) */
for (const gun of ['revolver', 'shotgun', 'lmg']) { const n = E(`{let k=0;for(let i=0;i<60;i++){const h=__h;h.life=100;h.kst=null;h.headless=0;${gun == 'lmg' ? "shotPerson(h,'head',85,G.me,false)" : `__shot(h,'${gun}',6,'head')`};if(!alive(h))k++}k}`); ok(n >= 46, `${gun}: a person aimed at in the head from 6 m is dead at once, ${n} of 60`) }
for (const [part, want] of [['chin', 1], ['crown', 1], ['chest', 0]]) { const n = E(`{let k=0;for(let i=0;i<20;i++){const h=__h;h.life=100;h.kst=null;h.headless=0;__shot(h,'revolver',5,'${part}');if(!alive(h))k++}k}`); ok(want ? n >= 17 : n <= 1, `a person aimed at in the ${part} from 5 m: ${n} of 20 dead at once`) }
{ const n = E(`{const m=__m;let k=0;for(let i=0;i<24;i++){m.state='ok';m.life=m.maxLife=700;m.yaw=i*TAU/24;m.leak=0;const P=m.rig.w;/* (its head out at the side of it) */const D=[sin(m.yaw)*.75,0,cos(m.yaw)*.75],h0=P.hea;__set(m,6);P.hea=add([m.pos[0],P.hea[1],m.pos[2]],D);const l=__shot(m,'revolver',6,'head');if(l>250)k++;P.hea=h0}k}`); ok(n >= 23, `its head leaning .75 m out, any way: ${n} of 24 shots at it count as the head`) }
const mn = E(`{const m=__m;m.state='ok';m.life=700;m.leak=0;let n=0;while(alive(m)&&n<200){__shot(m,'revolver',5,'leg');n++}JSON.stringify([n,alive(m),m.life,m.leak])}`); console.log('     200 leg shots in one go:', mn); ok(JSON.parse(mn)[1] === true, 'leg shots alone never drop the creature');
const bl = E(`{const m=__m;m.state='ok';m.life=60;m.leak=80;let t=0;while(alive(m)&&t<60){monLeak(m,1/20);t+=1/20}JSON.stringify([+t.toFixed(1),alive(m)])}`); console.log('     bleeding from 60 life:', bl); ok(JSON.parse(bl)[1] === false, 'but it can bleed to death');
const p = {head: mean('__h', 'revolver', 5, 'head', 8), body: mean('__h', 'revolver', 5, 'body'), leg: mean('__h', 'revolver', 5, 'leg')}; console.log('     person, revolver:', JSON.stringify(p));
ok(p.head >= 95, 'a person shot in the head is dead'); ok(p.body > 60 && p.body < 100, 'the body: badly hurt'); ok(p.leg > 0 && p.leg <= 20, 'a leg: little at once');
const pl = E(`{const h=__h;h.life=100;h.wound=[0,0,0,0];h.brk=[0,0,0,0];let n=0;for(;n<30&&alive(h);n++){__shot(h,'revolver',5,'leg')}JSON.stringify([n,alive(h),+h.life.toFixed(1),h.wound])}`); console.log('     30 leg shots at a person:', pl);
const P = JSON.parse(pl); ok(P[1] && P[2] > 0, 'leg shots alone never kill a person'); ok(P[3][2] > .3, 'and the leg bleeds');
await g.close(); if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0]) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

// Pictures of the two things that happen to a person whose player goes (94c-leave), for looking at: contact sheets of the
// collapse of someone who leaves the game (standing, walking, crouched, sitting, swimming, the monster), frame by frame,
// and of people who are disconnected, seconds apart (they must look the same in every frame).
// Usage: node scripts/shots-leave.mjs [outDir] [only=name,name]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-leave'); mkdirSync(out, {recursive: true});
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 420, height: 420}});
p.setDefaultTimeout(300000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 300000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
/* a hosted night with two others in it, by day so everything shows; nobody else about */
await E(`window.DAY=1;S.tut=1;Net.tr=()=>{};LB.host=true;LB.solo=false;LB.code='TKAB';LB.key='k';LB.in=1;reseed(3);
  LB.players=[{id:Net.id,pid:'dme',name:'Me',ap:ME.ap,role:'h'},{id:'p2',pid:'a2',name:'Mara',ap:randAp(),role:'h'},{id:'p3',pid:'a3',name:'Rook',ap:randAp(),role:'m'}];
  SET.mon=1;SET.who='pick';SET.pick=['a3'];SET.fill=false;SET.max=4;SET.mode='classic';SET.len=30;SET.wake=0;SET.opt={...SET.opt,map:1};startNight();Net.room='TKAB';
  for(let i=0;i<80&&G.phase!='play';i++){G.ct=CUTL;logic(.05)}0`);
await E(`document.querySelectorAll('.scr,#hud,#touch,#toasts,#toast,#msg,#ach,#skip').forEach(x=>x.style.visibility='hidden');0`);
const V = n => `G.ents.find(e=>e.name=='${n}')`;
/* s seconds of the night with Mara's and Rook's pages sending (or not: go) */
const run = (s, I = {}, go = '') => E(`for(let i=0;i<${Math.round(s * 30)};i++){for(const[n,f]of[['Mara','p2'],['Rook','p3']]){const e=G.ents.find(e=>e.name==n);if(n!='${go}'&&e&&e.own)Net.on.in({from:f,eid:e.id,I:{...IDLE,yaw:e.look,pitch:e.pitch,...(n=='${I.who || 'Mara'}'?${JSON.stringify(I)}:{})},c:G.t,q:(window.__q=(window.__q||0)+1)})}logic(1/30)}0`);
const sheet = async (name, T, act, who = 'Mara', d = 3.1, h = .55) => {
  await E(`(()=>{const e=${V(who)},y=e.yaw+1.1,D=norm([-Math.sin(y),-.5,-Math.cos(y)]);window.__c=[madd(add(e.pos,[0,${h},0]),D,-${d}),D,.62];return 0})()`);
  const L = []; let t = 0, first = 1;
  for (const u of T) {
    if (u > t) await run(u - t, {}, act == 'left' ? '' : who); t = u;
    await E(`CAMV.force=window.__c;draw(1/30);0`);
    L.push([u, (await p.screenshot()).toString('base64')]);
    if (first) { first = 0; await E(act == 'left' ? `Net.on.bye({from:'${who == 'Mara' ? 'p2' : 'p3'}',code:'TKAB'})` : `Net.on.bye({from:'${who == 'Mara' ? 'p2' : 'p3'}',code:'TKAB',drop:1})`) }
  }
  const q = await b.newPage({viewport: {width: 1290, height: Math.ceil(L.length / 3) * 430 + 10}});
  await q.setContent(`<body style="margin:5px;background:#111;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(3,420px);gap:8px">${L.map(([u, x]) => `<div style="position:relative;height:420px"><img src="data:image/png;base64,${x}"><b style="position:absolute;left:8px;top:6px">${u} s</b></div>`).join('')}</body>`);
  await q.waitForTimeout(400); await q.screenshot({path: `${out}/${name}.png`}); await q.close();
  console.log('shot', name, await E(`JSON.stringify((e=>({s:e.state,how:e.how,ai:!!e.ai,away:!!e.away,gore:e.gore}))(${V(who)}))`), 'blood', await E('G.blood.length'));
  await E('CAMV.force=null;0');
};
/* a fresh start for each: Mara alive again in the open, the monster far off */
const fresh = async (who = 'Mara') => {
  await E(`(()=>{const o=${V('Mara')},k=${V('Rook')};const s=o.home||(o.home=[...G.me.pos]);const S=[s[0],0,s[2]];G.me.pos=[s[0]-30,0,s[2]-30];G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);S[1]=terrainH(S[0],S[2]);
    const e=mkHunter({id:o.id,own:'p2',name:'Mara',ap:o.ap,pos:S,yaw:.4,look:.4});e.home=s;e.tool={id:41000+(window.__n=(window.__n||0)+1),k:'axe'};refreshHold(e);replaceEnt(o,e);
    const M=[s[0]+90,0,s[2]+90];if('${who}'=='Rook'){M[0]=s[0]+12;M[2]=s[2]-8}M[1]=terrainH(M[0],M[2]);const m=mkMonster({id:k.id,own:'p3',name:'Rook',skin:k.skin,pos:M,yaw:.4,life:600,maxLife:600});m.look=.4;replaceEnt(k,m);
    G.pids={dme:G.me.id,a2:o.id,a3:k.id};G.winner=null;LB.players=[{id:Net.id,pid:'dme',name:'Me'},{id:'p2',pid:'a2',name:'Mara'},{id:'p3',pid:'a3',name:'Rook'}];G.setup.ents.forEach(d=>{d.left=0;if(d.name=='Mara')d.own='p2';if(d.name=='Rook')d.own='p3'});G.blood=[];return 0})()`);
  await run(.6);
};
const FALL = [0, .15, .3, .5, .8, 1.2, 2, 3.5, 6], STILL = [0, 1, 2, 3, 6, 10];
const J = {
  'left-standing': async () => { await fresh(); await sheet('left-standing', FALL, 'left') },
  'left-walking': async () => { await fresh(); await run(1.5, {mx: 1, mz: .3, fw: 1}); await sheet('left-walking', FALL, 'left') },
  'left-crouched': async () => { await fresh(); await run(1.5, {stance: 1}); await sheet('left-crouched', FALL, 'left') },
  'frozen-standing': async () => { await fresh(); await sheet('frozen-standing', STILL, 'drop') },
  'frozen-running': async () => { await fresh(); await run(1.5, {mx: 1, mz: .3, fw: 1, run: 1}); await sheet('frozen-running', STILL, 'drop', 'Mara', 5) },
  'frozen-crouched': async () => { await fresh(); await run(1.5, {stance: 1}); await sheet('frozen-crouched', STILL, 'drop') },
  'frozen-lying': async () => { await fresh(); await run(3, {stance: 2}); await sheet('frozen-lying', STILL, 'drop') },
  'frozen-monster': async () => { await fresh('Rook'); await sheet('frozen-monster', STILL, 'drop', 'Rook', 6, 1.1) },
  /* (last: with its only monster gone the night ends) */
  'left-monster': async () => { await fresh('Rook'); await sheet('left-monster', FALL, 'left', 'Rook', 6, 1.1) },
};
for (const k in J) if (!only.length || only.includes(k)) await J[k]();
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log('shots ok');

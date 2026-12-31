// Which deaths the host's page reports as a kill by a real player on your own side (94l-boot, owner message 361): shots,
// blows, thrown things, a flare, bleeding to death from a teammate's wound; never the monster (played or not), the AI, a
// fall, the cold, a fire, water or your own doing, nor when the switches or friendly fire say no. In Node, no browser.
// Usage: node scripts/test-boot-kills.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 7});
let fails = 0; const ok = (c, t, x) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++ };
g.ev(`G.phase='play';Net.kind='online';globalThis.__sent=[];Net.send=(t,o={})=>{__sent.push({t,...JSON.parse(JSON.stringify(o))})};LB.solo=false;G.host=LB.host=true;LB.in=1;LB.code=Net.room='TEST';G.setup.solo=false;G.setup.code='TEST';0`);
/* H: Ada, two more real people and an AI; each case starts them well again */
g.ev(`{const H=hunters();globalThis.H=H;H.forEach((h,i)=>{if(i<3){h.ai=null;delete(G.setup.ents.find(d=>d.id==h.id)||{}).ai;h.own=[Net.id,'pb','pc'][i];G.pids[i?'d'+'bc'[i-1]+'pid0001':myPid()]=h.id}});G.ents.forEach(e=>{if(e.mon)e.ai=null});
  globalThis.kill=(f)=>{for(const h of H){h.state='ok';h.life=100;h.kst=0;h.killer=null;h.lastMon=null;h.lastHow=null;h.wound=[0,0,0,0];h.limb=[1,1,1,1];h.wby=null;h.headless=0;h.hurtT=0;h.off=h.out=0}G.winner=null;G.setup.opt={...G.setup.opt,ff:true};__sent=[];f(H,monsters()[0]);return JSON.stringify(__sent.filter(m=>m.t=='slew').map(m=>[m.v.p,m.k.p]))}}0`);
const by = async (f, want, t) => { const r = (() => { try { return g.ev(`kill((H,M)=>{${f}})`) } catch (e) { return 'error ' + e.message } })(); ok(r == JSON.stringify(want), t, r) }, YES = [['dbpid0001', 'dcpid0001']];
ok(g.ev(`H.length>=4&&!H[3].own&&aiIsBot(H[3].id)`), 'three people and an AI in the night');
await by(`shotPerson(H[1],'torso',400,H[2])`, YES, 'shot dead'); await by(`shotPerson(H[1],'head',400,H[2])`, YES, 'shot in the head'); await by(`H[1].killer=H[2].id;blowTo(H[1],400,H[2],'m_axe')`, YES, 'cut down'); await by(`H[1].killer=H[2].id;blowTo(H[1],400,H[2],'t_axe')`, YES, 'hit by something thrown'); await by(`H[1].killer=H[2].id;blowTo(H[1],400,H[2],'burn')`, YES, 'a flare');
await by(`shotPerson(H[1],2,30,H[2]);H[1].life=0;killH(H[1],'bledL')`, YES, 'bled to death from the shot of a teammate');
await by(`shotPerson(H[1],2,30,H[2]);H[2].own=null;H[2].left=1;delete G.pids.dcpid0001;G.pids['-dcpid0001']=H[2].id;H[1].life=0;killH(H[1],'bledL');H[2].left=0;H[2].own='pc';delete G.pids['-dcpid0001'];G.pids.dcpid0001=H[2].id`, YES, 'the same, and whoever shot them had left the game by then');
await by(`shotPerson(H[1],2,30,H[2]);wound(H[1],0);H[1].killer=null;H[1].life=0;killH(H[1],'bled')`, [], 'bled from that and from the monster: nobody\'s'); await by(`shotPerson(H[1],2,30,H[2]);shotPerson(H[1],3,30,H[0]);H[1].life=0;killH(H[1],'bled')`, [], 'bled from the shots of two people: nobody\'s');
await by(`shotPerson(H[1],2,30,H[2]);blowTo(H[1],400,M,'claw')`, [], 'shot by a teammate, then killed by the monster: the monster\'s'); await by(`blowTo(H[1],400,M,'claw')`, [], 'the monster'); await by(`M.own='pz';blowTo(H[1],400,M,'claw')`, [], 'a monster that somebody plays'); await by(`shotPerson(H[1],'torso',400,H[3])`, [], 'an AI teammate');
await by(`shotPerson(H[3],'torso',400,H[2])`, [], 'an AI killed by a person: nobody to ask'); for (const h of ['fell', 'cold', 'burn', 'drowned', 'left']) await by(`H[1].killer=H[2].id;H[1].life=0;killH(H[1],'${h}')`, [], h + ': no kill'); await by(`H[1].killer=H[1].id;blowTo(H[1],400,H[1],'t_axe')`, [], 'by their own doing');
await by(`G.winner='dawn';shotPerson(H[1],'torso',400,H[2])`, [], 'after the night is decided'); await by(`G.setup.opt={...G.setup.opt,ff:false};H[1].killer=H[2].id;blowTo(H[1],400,H[2],'m_axe')`, [], 'friendly fire off'); await by(`G.setup.opt={...G.setup.opt,ff:true,boot:false};shotPerson(H[1],'torso',400,H[2])`, [], '"Boot whoever kills you" off'); await by(`G.setup.opt={...G.setup.opt,ff:true,boot:false,autob:true};shotPerson(H[1],'torso',400,H[2])`, YES, 'off, but killers are booted by themselves');
/* the Skinwalker somebody plays, while it looks like a person: hit by its hand, by what it holds, by what it threw, and after a scratch from a teammate */
const SK = `Object.assign(M,{own:'pz',mtype:2,form:1,fm:1,dis:{...AP0}});const p=skinSelf(M);p.pos=[...H[1].pos];p.pos[2]-=.9;p.look=p.yaw=0;H[1].life=1;`, EK = `;const d=H[1].state;Object.assign(M,{own:null,mtype:0,form:0,fm:0,tool:null});if(d!='dead')throw Error('alive')`;
await by(SK + `skinBlow(p)` + EK, [], 'a Skinwalker that somebody plays, as a person: the monster\'s'); await by(SK + `M.tool={k:'axe',id:9001};shotPerson(H[1],2,5,H[2]);H[1].life=1;skinBlow(p)` + EK, [], 'the same with an axe, after a shot of a teammate');
await by(SK + `H[1].killer=H[2].id;blowTo(H[1],400,M,'t_rock')` + EK, [], 'and with a rock it threw');
ok(!g.errs?.length, 'no errors', g.errs);
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);

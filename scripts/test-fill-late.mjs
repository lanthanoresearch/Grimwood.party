// Bots fill the empty places, or people may join mid-game: never both (owner message 299). The setup says so, the open
// games list says so, and the host really turns a newcomer away (they are in for the next night); whoever was in the night still comes
// back to their person, and the public game stays open. Whole game in Node.
// Usage: node scripts/build.mjs && node scripts/test-fill-late.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const g = await bootNode({role: 'h', seed: 5}), E = g.ev;
E(`window.__s=[];Net.send=(t,m)=>{__s.push({t,...m});return 1};0`);
const night = (fill, late, pub = 0) => E(`(()=>{paused=false;G.phase='menu';LB.solo=false;hostGame(1);LB.solo=false;Object.assign(SET,{mode:'hunt',max:6,mon:1,who:'ai',fill:${fill},late:${late},len:20});LB.code='ABCD';LB.pub=${pub};startNight();for(let i=0;i<60&&G.phase!='play';i++){G.phase=='cut'&&(G.ct=1e3);T0+=.1;logic(.1)}${pub ? 'G.setup.pub={n:1,end:800};' : ''}__s.length=0;return G.phase})()`);
const join = id => E(`(()=>{__s.length=0;Net.on.join({from:'${id}',pid:'dev${id}xx',name:'Newcomer',role:'h',dn:DENS_V});return __s.map(m=>m.t+(m.why?':'+m.why:'')).join()})()`);
ok(night('false', 'true') == 'play', 'a night without bots, joining on'); ok(E(`lobCfg().late`) === true, '  the list says it can be joined'); let r = join('n1'); ok(!/hold/.test(r) && E(`G.ents.some(e=>e.own=='n1')`), '  and somebody new is in: ' + r.slice(0, 60));
ok(night('true', 'true') == 'play', 'the same with bots in the empty places'); ok(E(`lobCfg().late`) === false, '  the list says not now'); r = join('n2'); ok(/hold:next/.test(r) && !E(`G.ents.some(e=>e.own=='n2')`), '  somebody new waits for the next night: ' + r);
E(`{const h=hunters().find(h=>h!==G.me);h.own='n3';h.ai=null;h.away=1;G.pids.devn3xx=h.id}0`); r = join('n3'); ok(!/hold/.test(r), '  whoever was in it comes back to their person: ' + r.slice(0, 60));
ok(night('true', 'true', 1) == 'play' && E('lateSet()') === true, 'the public game, full of bots, stays open'); r = join('n4'); ok(!/hold/.test(r) && E(`G.ents.some(e=>e.own=='n4')`), '  and somebody new is in: ' + r.slice(0, 60));
E(`LB.pub=0;G.phase='menu';hostGame(0);Object.assign(SET,{mode:'hunt',fill:true,late:true});lobbyUI();0`); ok(E(`lateOn({late:true,fill:true})===false&&lateOn({late:true,fill:false})&&!lateOn({late:false,fill:false})&&lateOn({pub:1,fill:true})`), 'the rule in every combination');
E(`SET.fill=true;SET.late=true;lateFlip();0`); ok(E('SET.late') === true, 'its switch does nothing while bots fill'); E(`SET.fill=false;lateFlip();0`); ok(E('SET.late') === false, '  and works again without them');
await g.close(); if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0]) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

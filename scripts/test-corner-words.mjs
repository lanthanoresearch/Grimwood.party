/* Owner message 308: what is on the belt and the back stands in words in a corner only if the setting is on, which it is not at first;
   the circle of where a shotgun scatters is there only while aiming. Node. */
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const g = await bootNode({role: 'h', seed: 4}), E = g.ev;
ok(E('SET0.kitw===false&&S.kitw===false'), 'off at first'); ok(E(`SET_ACC.indexOf('kitw')<0`), 'kept on the device it was set on');
E(`{const e=G.me;e.pk={...e.pk,med:1,tq:2};e.lt=null;e.back=null;e.tool={id:77,k:'shotgun',ammo:2};refreshHold(e)}0`);
E(`gearHud(G.me,true);0`); ok(E('kitrS') == '', 'nothing in the corner'); E(`S.kitw=true;gearHud(G.me,true);0`); ok(/^Belt: first-aid kit, tourniquet \(2\)$/.test(E('kitrS')), 'switched on: ' + E('kitrS')); E(`S.realistic=true;gearHud(G.me,true);0`); ok(E('kitrS') == '', 'never with Realistic on'); E(`S.realistic=false;S.kitw=false;0`);
E(`{const e=G.me;CAMV.pos=[e.pos[0],e.pos[1]+1.7,e.pos[2]];CAMV.D=[0,0,1];CAMV.rt=[1,0,0];CAMV.up=[0,1,0];CAMV.hx=1;CAMV.hy=.6}0`);
ok(E(`G.me.aim=false;!aimPoint(G.me).ring`), 'the shotgun held: no circle'); ok(E(`G.me.aim=true;aimPoint(G.me).ring>=.95`), 'aimed: the circle');
await g.close(); if (g.errs.length) { bad++; console.log('FAIL ' + g.errs[0]) } console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

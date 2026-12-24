/* Someone coming back must find the night as it was (owner msg 178): the dead lie where they lay (a body torn in two used
   to stand up and fall again) and cut limbs are still there. Builds the night again the way a rejoin does (fullState,
   applyFull) and compares. Usage: node scripts/build.mjs && node scripts/test-bodies-back.mjs */
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
let chromium; try { ({chromium} = createRequire(import.meta.url)('playwright')) } catch { ({chromium} = createRequire('/opt/node22/lib/node_modules/x.js')('playwright')) }
const page = fileURLToPath(new URL('../index.html', import.meta.url));
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 640, height: 360}}); p.setDefaultTimeout(200000);
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() == 'error' && errs.push(m.text().slice(0, 200)));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto('file://' + page); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const T0_ = Date.now(), at = t => console.log('  .. ' + t + ' ' + ((Date.now() - T0_) / 1000 | 0) + ' s', errs.slice(0, 2).join(' | '));
at('page ready');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
await E(`S.tut=1;SET.fill=true;SET.max=5;SET.mon=1;SET.role='h';SET.soloWho='ai';SET.opt.wx=0;hostGame(1);$('bGo').click();0`);
for (let i = 0; i < 90 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
for (let i = 0; i < 10; i++) await E(`T0+=.05;logic(.05);0`);
await E(`{for(const m of G.ents)if(m.mon){m.ai=null;m.pos=[m.pos[0]+60,m.pos[1],m.pos[2]+60]}
  const H=G.ents.filter(e=>!e.mon&&e!==G.me),A=H[0],B=H[1];window.__A=A.id;window.__B=B.id;
  for(const e of[A,B])for(let i=0;i<6;i++)e.rig.update(e,1/30,surf);
  A.torn=[0,-.02,0];killH(A,'half',-1);A.torn=[0,-.02,0];A.tornG=1;
  addGib({id:B.id,part:0,p:[...B.pos],d:[1,2,0]});B.limb[0]=0;B.cut=B.limb.map(v=>v?0:1);
  for(let i=0;i<150;i++){T0+=1/30;A.deadT=(A.deadT||0)+1/30;A.rig.update(A,1/30,surf);for(const g of G.gibs)if(g.it)g.pos=[...g.pos]}
  A.frozen=1}0`);
for (let i = 0; i < 25; i++) await E(`T0+=.05;logic(.05);0`);
at('bodies down');
const look = () => E(`{const A=G.ents.find(e=>e.id==window.__A);JSON.stringify({pel:A.rig.w.pel,che:A.rig.w.che,cut:A.rig.w.cut||null,torn:!!A.torn,state:A.state,gibs:G.gibs.filter(g=>g.it).length})}`).then(JSON.parse);
const a = await look();
ok(a.state == 'dead' && a.torn, 'torn in two and dead');
ok(a.gibs >= 1, 'a cut arm lies on the ground (' + a.gibs + ')');
/* (a page that comes back builds everything anew: nothing it had is left) */
await E(`{const f=JSON.parse(JSON.stringify(fullState()));G.gibs=[];for(const e of G.ents)e.frozen=0;applyFull(f)}0`);
/* what a page does next: the rigs run, frozen ones are left alone */
await E(`{const A=G.ents.find(e=>e.id==window.__A);for(let i=0;i<30;i++){T0+=1/30;if(!A.frozen)A.rig.update(A,1/30,surf)}}0`);
const c = await look(), d = (x, y) => !x || !y ? 99 : Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
ok(c.state == 'dead' && c.torn, 'still dead and still in two after coming back');
ok(d(a.pel, c.pel) < .06, 'hips where they lay (moved ' + d(a.pel, c.pel).toFixed(3) + ' m)');
ok(a.cut && d(a.cut, c.cut) < .06, 'the legs turned the way they lay (owner msg 215; moved ' + d(a.cut, c.cut).toFixed(3) + ' m)');
ok(d(a.che, c.che) < .06, 'chest where it lay (moved ' + d(a.che, c.che).toFixed(3) + ' m)');
ok(c.gibs == a.gibs, 'cut limbs still there (' + c.gibs + ')');
/* dead and watching the others: nothing between the camera and them is cut away (owner message 180) */
await E(`{const me=G.me;me.lastHow='claw';killH(me,'claw',1);me.deadT=3;CAMV.force=null}0`);
for (let i = 0; i < 3; i++) await E(`{G.me.deadT=3;T0+=.05;draw(.05)}0`);
const w = await E(`JSON.stringify({w:watching(),see:!!CAMV.see,near:CAMV.nearR,name:$('spName').textContent,who:CAMV.who!=G.me.id})`).then(JSON.parse);
ok(w.w && !w.see && w.near < 1.2, 'watching: nothing is cut away to show them ' + JSON.stringify(w));
/* the next one: their name, nothing about how they are */
for (let i = 0; i < 2; i++) await E(`{specGo(1);G.me.deadT=3;T0+=.05;draw(.05)}0`);
const n = await E(`{const e=G.ents.find(x=>x.id==CAMV.who);JSON.stringify({other:e.id!=G.me.id,shown:!$('spName').hidden,text:$('spName').textContent,see:!!CAMV.see,want:e.mon?monName(e.skin||0,2):cleanName(e.name)})}`).then(JSON.parse);
ok(n.other && n.shown && n.text == n.want && !n.see, 'another one: only their name is shown ' + JSON.stringify(n));
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
await b.close();
console.log(bad ? 'bodies back: ' + bad + ' FAILED' : 'bodies back ok'); process.exit(bad ? 1 : 0);

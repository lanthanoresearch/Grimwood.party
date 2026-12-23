// Nothing on the screen touches or covers anything else in a night (docs/work/clear-screen.md): every mode, as a hunted
// person and as the monster, in every state worth a word on the screen (a task's note, a howl, a prompt, on the ground,
// the phone out, bleeding, dead, out of the woods, asleep), on six screens, touch and not, both text sizes, with every
// setting that shows something turned on. Every pair of visible boxes is measured, and every box against the screen's
// edge; nothing runs out of its own box; the big words stand in the middle and a prompt stays low; and what you carry is
// nowhere unless it was asked for, in the words of the real prompts too (WORDS). No picture is drawn.
// Usage: node scripts/build.mjs && node scripts/test-clear-screen.mjs [dev=touch|kb] [mode=hunt,...] [shots=1]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const shots = arg('shots', ''), out = resolve(arg('out', join(root, '.shots-clear-screen'))); if (shots) mkdirSync(out, {recursive: true});
const SIZES = arg('size', '640x360,844x390,915x412,360x740,1280x720,1920x1080').split(',').map(s => s.split('x').map(Number));
const devs = arg('dev', 'touch,kb').split(','), only = arg('mode', '').split(',').filter(Boolean), onlySt = arg('state', '').split(',').filter(Boolean);
let fails = 0, n = 0, waits = {};
const ok = (c, what) => { n++; if (!c) { fails++; console.log('FAIL ' + what) } };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});

const START = (mode, role) => `S.fp=0;IN.d={};if(G.phase!='menu'){paused=false;menuScene()}SET.role='${role}';SET.soloWho=SET.role=='m'?'me':'ai';hostGame(1);SET.mode='${mode}';SET.len=20;SET.wake=0;if(!window.__c0)window.__c0=castNight;castNight=()=>{const r=window.__c0();r.setup.seed='qa1';return r};lobbyUI();$('bGo').click();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;document.body.classList.remove('cine');G.setup.solo=false;LB.solo=false;
  Net.kind='online';Net.id='me1';for(const e of G.ents)if(e===G.me)e.own='me1';Net.room=LB.code='K7QX';LB.in=true;LB.players=[{id:'me1',name:'You'},{id:'p2',name:'Hollis',fc:'ABCDEF'},{id:'p3',name:'Marrow',fc:'GHJKMN'}];VC.live=true;for(const m of monsters())if(m!==G.me)m.ai=null;0`;
/* back to a plain moment of the night, then what this state adds. __f: a frame of the HUD (no picture) */
const PLAIN = `$('toast').hidden=true;$('achT').hidden=true;ACHP.q=[];$('stall').hidden=true;hostWatch=()=>{};coach.on=0;$('tip').hidden=true;$('msg').style.opacity=0;PLC_L.find(q=>q.id=='msg').off=0;PLC_L.find(q=>q.id=='msg').was=0;phPop();PH.st='down';$('ph').hidden=true;PH.slide=1;modeNote.n=null;monBar.u=0;clearTimeout(modeIntro.t);clearTimeout(say.t);interact=__int;groundInfo=__gi;ASKUI.msg=null;G.setup.wake=0;VC.talk=false;VC.micAsk=null;$('rot').hidden=true;$('mwC').hidden=true;$('mwC').classList.remove('on');MW.hold=1;
  Object.assign(G.me,{state:'ok',life:80,deadT:0,out:0,use:null,act:null,tool:__tool,pk:{rv:18,sg:7,med:2,tq:1},back:{k:'shotgun',ammo:2},rl:1});G.winner=null;G.phase='play';`;
const LONG = `say('Everyone still in it is disconnected. The night ends in 12 minutes unless they come back.',99);`;
const NOTE = `modeNote('The radio needs three fuses. Search the places with a lantern burning: some are empty.',99);`;
const PR = `interact=()=>({a:'ask',s:'Hollis the Unlucky — flashlight · Hold to ask for it · Tap: follow me'});`;   // the longest there is
const H = {
  plain: ``,
  task: NOTE + PR,
  howl: `if(G.md){G.md.hk={p:[40,0,60],t:G.t-2};modeNote('The second monster howled.',99)};monBar.u=T0+99;` + PR,
  words: LONG + NOTE + PR + `toast('Hollis got out',99);if(!TOUCH)torchCue();`,
  chat: `VC.talk=true;$('phP').hidden=true;PH.st='down';phPop('Hollis','I hear something behind the cabin, by the old car. Do not go that way');phPop('Marrow','stay low, it went north');` + NOTE,
  cards: `ACHP.showing=0;achToast(ACH_BY.t_kill);achToastNext();coach.start();coach.tick(.1);$('stall').textContent='Still waiting for the host. If they do not come back, someone else takes over the game.';$('stall').hidden=false;` + NOTE,
  ground: `groundInfo=()=>({k:'wait',u:.4});` + NOTE + LONG,
  leg: `groundInfo=()=>({k:'leg',why:'leg'});monBar.u=T0+99;`,
  phone: `phOpen('up');` + NOTE + PR + LONG,
  'phone-ground': `phOpen('up');groundInfo=()=>({k:'ready'});`,
  joined: `mwCardFill([{k:'n',n:'Hollis the Unlucky'},{k:'n',n:'Marrow'}]);$('mwC').hidden=false;$('mwC').classList.add('on');` + NOTE + PR,
  turn: `if(TOUCH){$('rot').hidden=false;$('rot').style.opacity=1}` + NOTE,
  mic: `VC.ptt=true;VC.micAsk=1;` + PR,
  dead: `G.me.state='dead';G.me.deadT=4;G.me.life=0;say('You are dead.',99);toast('Hollis got out',99);`,
  out: `G.me.out=1;say('You got out.',99);`,
};
H['dead-away'] = H.dead + `DLOG.open=false;`;
const CH = `if(!CHAT.L.length)for(const[i,n,x]of[['p2','Hollis','I hear something behind the cabin, by the old car'],['p3','Marrow','stay low, it went north along the river'],['p2','Hollis','coming to you'],['p3','Marrow','there is a light in the barn, somebody has a torch going in there'],['p2','Hollis','that is me']])chatAdd({id:i,name:n,x,k:'all'});DLOG.dead=true;`;
for (const k of ['dead', 'dead-away']) H[k] = CH + 'DLOG.open=true;' + H[k];
const M = {
  plain: ``,
  words: LONG + `toast('Hollis got out',99);interact=()=>({a:'grab',s:'Take the boulder in both hands'});`,
  hold: `G.me.state='hold';G.me.tool=null;`,
  asleep: `G.setup.wake=G.t+100;say('You wake in 1:40',99);`,
  cards: `ACHP.showing=0;achToast(ACH_BY.t_kill);achToastNext();coach.start();coach.tick(.1);$('stall').textContent='Still waiting for the host.';$('stall').hidden=false;`,
  dead: `G.me.state='dead';G.me.deadT=4;G.me.life=0;say('The other one stopped moving too.',99);`,
};
const CASES = [['classic', 'h', H], ['hunt', 'h', H], ['reach', 'h', {plain: H.plain, task: H.task, words: H.words, out: H.out}], ['obj', 'h', {plain: H.plain, words: H.words, dead: H.dead}], ['night', 'h', {words: H.words, howl: H.howl, dead: H.dead}], ['roam', 'h', {words: H.words, dead: H.dead}], ['classic', 'm', M], ['hunt', 'm', {plain: M.plain, words: M.words, dead: M.dead}]];

const MEASURE = `(()=>{const vis=e=>{if(!e||e.hidden||!e.getClientRects().length)return false;const c=getComputedStyle(e);return c.visibility!='hidden'&&+c.opacity>.04};
  const ids=['map','mst','mobj','dlog','dlogT','kitr','mlb','gup','gnd','pr','stall','msg','tip','phP','vT','tcue','nc','achT','toast','mwC','rot','pz','chT','vB','bSkip','askh','chQ','chF'],B=[],bad=[],wait=[];
  for(const id of ids){const e=$(id);if(e&&e.classList.contains('scrw')&&!e.hidden&&(id!='pr'||$('prt').textContent))wait.push(id);if(!vis(e)||id=='pr'&&!$('prt').textContent&&$('use').hidden||id=='chF'&&!e.childElementCount)continue;const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;B.push([id,r.left,r.top,r.right,r.bottom]);
    if(id!='map'&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3)&&!/^(pz|chT|vB|achT|dlog|phP|mwC)$/.test(id))bad.push(id+' runs out of its box '+e.scrollWidth+'x'+e.scrollHeight+' in '+e.clientWidth+'x'+e.clientHeight)}
  for(const e of document.querySelectorAll('#touch .tb'))if(vis(e)&&!e.classList.contains('phoff')){const r=e.getBoundingClientRect();B.push(['button '+e.getAttribute('aria-label'),r.left,r.top,r.right,r.bottom])}
  {const e=$('stk');if(TOUCH&&S.stick=='fixed'&&vis(e)){const r=e.getBoundingClientRect();B.push(['stick',r.left,r.top,r.right,r.bottom])}}
  if(!$('ph').hidden&&PH.st!='down'){const g=phGeo();B.push(['phone',g.x+g.Wd*.14,g.y+10,g.x+g.Wd*.86,innerHeight])}
  for(let i=0;i<B.length;i++){const a=B[i];if(a[0]!='phone'&&(a[1]<-1||a[2]<-1||a[3]>innerWidth+1||a[4]>innerHeight+1))bad.push(a[0]+' runs off the screen '+a.slice(1).map(Math.round));
    for(let j=i+1;j<B.length;j++){const c=B[j];if(a[1]<c[3]-.5&&a[3]>c[1]+.5&&a[2]<c[4]-.5&&a[4]>c[2]+.5)bad.push(a[0]+' and '+c[0]+' '+a.slice(1).map(Math.round)+' / '+c.slice(1).map(Math.round))}}
  /* the ring that shows where sounds come from, against every box (it is round) */
  if(S.hear){const R=$('hud').style.getPropertyValue('--ring'),q=parseFloat(R)/2*.88,X=innerWidth/2,Y=innerHeight/2;for(const a of B){const d=Math.hypot(Math.max(a[1]-X,X-a[3],0),Math.max(a[2]-Y,Y-a[4],0));if(d<q-1&&a[0]!='rot'&&a[0]!='phone')bad.push(a[0]+' is over the ring of sounds')}}
  return JSON.stringify({bad,wait,ids:B.map(x=>x[0]),off:$('chT').disabled&&!$('chT').hidden,msg:(B.find(b=>b[0]=='msg')||[]).slice(1),pr:(B.find(b=>b[0]=='pr')||[]).slice(1),kit:$('kitr')&&!$('kitr').hidden?$('kitr').textContent:'',all:document.body.innerText.slice(0,0)})})()`;

/* the words of the real prompts, with nothing stubbed: they say what you can do and what lies there, never what is in your
   hands, on your belt or on your back (owner, message 133) */
const CARRIED = /belt|sleeve|\bback\b|pouch|pocket|your (light|torch|flashlight|gun)|first-aid|tourniquet|decoy|shotgun|revolver|\baxe\b/i;
async function words(E, dev, p) {
  await p.setViewportSize({width: 844, height: 390}); await E(START('hunt', 'h'));
  await E(`{const me=G.me;let done=0;for(let k=20;k<900&&!done;k++){const a=k*2.4,x=cos(a)*k*.5,z=sin(a)*k*.5;if(!spotOK(x,z,0,4)||REGL.some(r=>hypot(r.x-x,r.z-z)<25))continue;let c=true;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const r of chunk(floor(x/CH)+i,floor(z/CH)+j).rocks||[])if(hypot(r.x-x,r.z-z)<3.5)c=false;if(c){me.pos=[x,terrainH(x,z),z];done=1}}
    interact=__int;groundInfo=__gi;window.__clean=()=>{const me=G.me;G.items=G.items.filter(i=>dist2(i.p,me.pos)>7);for(const h of hunters())if(h!==me){h.ai=null;h.pos=[me.pos[0]+90,0,me.pos[2]+30];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.wound=h.wound.map(()=>0)}ASKUI.msg=null;modeNote.n=null;Object.assign(me,{state:'ok',life:80,use:null,act:null,tool:null,lt:null,back:null,belt:0,sleeve:0,pk:{rv:0,sg:0,med:0,tq:0},wound:me.wound.map(()=>0)});return me};
    window.__mate=()=>{const me=G.me,h=hunters().find(x=>x!==me),f=dirOf(me.look);h.pos=[me.pos[0]+f[0]*1.1,0,me.pos[2]+f[2]*1.1];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.belt=h.sleeve=0;h.wound[0]=.8};
    window.__say=()=>{refreshHold(G.me);S.pick=true;S.carry=false;hud(.1);return $('prt').textContent}}0`);
  const T = `me.lt={id:9001,k:'torch',fuel:TORCH_T,lit:1};`;
  for (const [name, js, want] of [
    ['a shotgun on the back, an axe and a torch, nothing in reach', T + `me.tool={id:9002,k:'axe'};me.back={k:'shotgun',ammo:2};`, ''],
    ['a heat decoy in hand', `me.tool={id:9002,k:'decoy'};`, ''],
    ['bleeding, a first-aid kit', `me.pk.med=1;me.back={k:'shotgun',ammo:2};me.wound[1]=.8;`, 'treat'],
    ['bleeding, a tourniquet on the belt', `me.pk.tq=1;me.wound[1]=.8;`, 'treat'],
    ['bleeding, a tourniquet in hand', `me.tool={id:9002,k:'tq'};me.wound[1]=.8;`, 'treat'],
    ['bleeding, a belt', `me.belt=1;me.wound[1]=.8;`, 'treat'],
    ['somebody bleeding, a first-aid kit', `me.pk.med=1;__mate();`, 'treat'],
    ['somebody bleeding, a tourniquet on the belt', `me.pk.tq=1;__mate();`, 'treat'],
    ['somebody bleeding, a tourniquet in hand', `me.tool={id:9002,k:'tq'};__mate();`, 'treat'],
    ['somebody bleeding, your sleeve', `me.sleeve=1;__mate();`, 'treat'],
    ['a low torch by a fire', `me.lt={id:9001,k:'torch',fuel:5,lit:0};{const q=[me.pos[0]+.8,0,me.pos[2]+.8];q[1]=terrainH(q[0],q[2]);G.items.push({id:9003,k:'torch',p:q,lit:1,fuel:TORCH_T,y:0})}`, 'flame'],
    ['a two-handed thing on the ground, a torch in hand', T + `{const f=dirOf(me.look),q=[me.pos[0]+f[0],0,me.pos[2]+f[2]];q[1]=terrainH(q[0],q[2]);G.items.push({id:9003,k:'fork',p:q,y:0})}`, 'both hands'],
  ]) {
    const s = await E(`(()=>{const me=__clean();${js}return __say()})()`);
    ok(!CARRIED.test(s) && (want ? s.includes(want) : !s), `${dev} words, ${name}: ${JSON.stringify(s)}`);
  }
  /* no words for it, but the action is there: held, the gun comes off your back; and nothing on the button says so */
  const r = JSON.parse(await E(`(()=>{const me=__clean();me.tool={id:9002,k:'axe'};me.back={k:'shotgun',ammo:2};__say();const hot=!!(TOUCH&&TB.act&&TB.act.classList.contains('hot'));actDown(1);IN.at-=600;for(let i=0;i<14;i++){T0+=.05;logic(.05)}actUp();return JSON.stringify({tool:G.me.tool&&G.me.tool.k,back:!!G.me.back,hot})})()`));
  ok(r.tool == 'shotgun' && !r.back && !r.hot, `${dev} words: held with nothing in reach, the gun is in your hands ${JSON.stringify(r)}`);
  console.log(dev, 'words read,', fails, 'wrong so far');
}

for (const dev of devs) {
  const mob = dev == 'touch';
  const ctx = await b.newContext({viewport: {width: 844, height: 390}, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1});
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^\[fenced|failed|hud:/.test(m.text())) errs.push(m.text()) });
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}') });
  await p.goto('file://' + join(root, 'index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000}); await p.evaluate(() => window.__ready);
  await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  if (mob) await E(`setDev('touch',1);0`); else await E(`setDev('kb',1);0`);
  await E(`Net.send=()=>{};S.tut=1;vTick=()=>{};window.__int=interact;window.__gi=groundInfo;0`);
  for (const [mode, role, ST] of CASES) {
    if (only.length && !only.includes(mode)) continue;
    await E(START(mode, role));
    await E(`window.__tool=G.me.mon?null:{id:9999,k:'revolver',ammo:4};0`);
    for (const [st, js] of Object.entries(ST)) {
      if (onlySt.length && !onlySt.includes(st)) continue;
      /* settings: as they come (what you carry is nowhere); then everything on, and the large text too */
      for (const all of [0, 1, 2]) for (const [w, h] of SIZES) {
        await p.setViewportSize({width: w, height: h});
        const tag = `${dev} ${mode}/${role} ${st} ${w}x${h} ${['as it comes', 'everything on', 'everything on, large text'][all]}`;
        const r = await E(`try{S.pick=true;S.carry=${!!all};S.hear=${!!all};S.txt=${all == 2 ? 2 : 1};S.stick=${all ? `'fixed'` : `'float'`};S.x=${all ? `{drop:1,throw:1,light:1,bind:1,view:1,roar:1}` : '{}'};S.size=${all == 2 ? 1.5 : 1};vcSet('pop',${!!all});vcSet('mode','tap');accApply();
          ${PLAIN}buildTouch();${js}
          dlogTick();chatButtons();vMeUI();for(let i=0;i<3;i++){T0+=.25;G.t+=.01;hud(.25);if(G.md)modeHud(.25);fenced('coach',dt=>coach.tick(dt),.01);if(PH.st!='down'){PH.last=performance.now()-400;phFrame(performance.now())}}PLC.dirty=true;scrTick();scrPlace();${MEASURE}}catch(e){'ERR '+e.message+e.stack}`);
        if (r.startsWith('ERR')) { ok(false, tag + ' ' + r); continue }
        const q = JSON.parse(r);
        ok(!q.bad.length, tag + ': ' + q.bad.slice(0, 6).join(' | '));
        ok(all && !/dead|out/.test(st) && role == 'h' ? /Revolver.*4 \/ 6/.test(q.kit) : !q.kit, tag + ': the list of what you carry: ' + JSON.stringify(q.kit));
        if (q.msg.length && !(all == 2 && w == 640) && !/ground|phone/.test(st)/* (their panel, or the phone, has the middle) */) ok(Math.abs((q.msg[0] + q.msg[2]) / 2 - w / 2) < (w == 640 ? 20 : 14), tag + ': the big words stand in the middle ' + q.msg.map(Math.round));
        if (q.pr.length && (w > h || !/phone/.test(st)) && !(all == 2 && w == 640)/* (the buttons, half as big again, leave no room low down) */) ok(q.pr[1] > h * .4, tag + ': the prompt stays low ' + q.pr.map(Math.round));
        if (role == 'h') ok(q.ids.includes('dlog') == (st == 'dead') && q.ids.includes('dlogT') == (st == 'dead-away') && (dev != 'touch' || !/dead/.test(st) || q.off), tag + ': the chat to read is there for the dead, and the chat button is off');
        if (role == 'h' && !/dead/.test(st) && mode != 'classic') ok(q.ids.includes('mobj'), tag + ': the task is there');
        if (role == 'm' && st != 'dead') ok(q.ids.includes('map') && q.ids.includes('mst'), tag + ': the monster\'s map and life are there');
        ok(!q.wait.some(id => /^(msg|pr|gnd|gup|mobj|kitr|map|mst|mlb|dlog)$/.test(id)), tag + ': no room for ' + q.wait);
        for (const id of q.wait) (waits[id] = waits[id] || []).push(tag);
        if (shots && all == +arg('set', 1)) { await p.screenshot({path: join(out, `${dev}-${mode}${role}-${st}-${w}.png`), timeout: 120000}) }
      }
    }
    console.log(dev, mode, role, 'measured,', fails, 'wrong so far');
  }
  if (!only.length || only.includes('words')) await words(E, dev, p);
  ok(!errs.length, dev + ' errors: ' + errs.slice(0, 5).join(' | '));
  await ctx.close();
}
await b.close();
for (const id in waits) console.log('no room for', id, waits[id].length + ' times, e.g.', waits[id].slice(0, 3).join('; '));
console.log(fails ? fails + ' of ' + n + ' FAILED' : 'clear screen ok, ' + n + ' checks');
process.exit(fails ? 1 : 0);

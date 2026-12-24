// Pictures of names in the game itself (docs/work/names.md): the tags people wear, by the light one has, and a dead one's
// tag held up to be read; names above heads; the prompt at a person.
// Usage: node scripts/shots-names.mjs [out=dir] [q=med] [only=tag,look,close,prompt,heads,dead,set]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'tag,look,close,prompt,heads,dead,set').split(',');
const g = await boot({out: arg('out', '.shots-names'), pre: arg('pre', ''), w: 1280, h: 720, day: false, quality: arg('q', 'med'), seed: 5});
g.logic = n => g.E(`for(let i=0;i<${n};i++){__aim();T0+=1/30;logic(1/30)}0`);
const V = (w, h) => g.p.setViewportSize({width: w, height: h});
/* everybody else and the monster far off; me with a flashlight; Bo a few steps ahead, facing me */
await g.E(`(()=>{const me=G.me,A=hunters().filter(h=>h!==me);window.__bo=A[0];window.__sam=A[1];window.__boai=__bo.ai;__bo.name='Bo Lindqvist';__sam.name='Samantha Q';me.name='Robin';
  for(const m of monsters()){m.pos=[me.pos[0]+190,0,me.pos[2]+60];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai=null}
  A.forEach((h,i)=>{h.ai=null;h.ia=1;h.pos=[me.pos[0]-80-i*4,0,me.pos[2]-50];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0]});
  me.tool=null;me.lt={id:777,k:'flash',lit:1};refreshHold(me);G.items=G.items.filter(i=>dist2(i.p,me.pos)>5);
  window.__put=(h,d,s,turn)=>{const f=dirOf(IN.yaw),r=[f[2],0,-f[0]];h.pos=add(madd(me.pos,f,d),mul(r,s||0));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=IN.yaw+PI+(turn||0);h.vel=[0,0,0];h.pitch=0;h.lt=h.tool=null;refreshHold(h)};
  me.look=me.yaw;IN.yaw=me.yaw;IN.pitch=-.12;S.pick=true;return 0})()`);
if (only.includes('tag')) {
  await g.E(`S.fp=true;__put(__bo,2,.1);0`); await g.logic(20); await g.tick(3); await g.shot('tag-2m-flash');
  await g.E(`__put(__bo,1.1,.1);IN.pitch=-.2;0`); await g.logic(20); await g.tick(2); await g.shot('tag-1m-flash');
  await g.E(`G.me.lt={id:778,k:'torch',lit:1,fuel:300};refreshHold(G.me);__put(__bo,2,.1);S.fp=false;0`); await g.logic(20); await g.tick(3); await g.shot('tag-2m-torch-3p');
}
if (only.includes('look')) {
  for (const [fp, w, h, n] of [[1, 1280, 720, 'fp'], [0, 1280, 720, '3p'], [0, 390, 844, 'phone']]) {
    await V(w, h);
    await g.E(`(()=>{const me=G.me;S.fp=${!!fp};me.lt={id:777,k:'flash',lit:1};refreshHold(me);window.__d=G.ents.filter(h=>!h.mon&&h!==me&&h!==__bo&&alive(h))[0];__d.name='Samantha Q';__put(__d,1.3,0,.6);IN.pitch=-.3;return 0})()`);
    await g.logic(8); await g.E(`killH(__d,'neck',1);0`); await g.logic(70);
    await g.E(`(()=>{const p=__d.rig.w.che;IN.yaw=atan2(p[0]-G.me.pos[0],p[2]-G.me.pos[2]);IN.pitch=-.65;G.items=G.items.filter(i=>dist2(i.p,G.me.pos)>4);return 0})()`); await g.logic(12); await g.tick(2);
    await g.shot('look-' + n + '-0'); await g.E('IN.d.act=1;0'); await g.logic(16); await g.tick(1, .03);
    /* (the lifting runs on the clock of the page) */
    await new Promise(r => setTimeout(r, 900)); await g.tick(2, .03); await g.logic(16); await g.tick(1); await new Promise(r => setTimeout(r, 500)); await g.tick(1); await g.shot('look-' + n + '-1');
    console.log(n, await g.E(`JSON.stringify([G.me.use,G.me.fnd,TAG.look,TAG.n])`));
    await g.E(`IN.d={};TAG.look=null;__d.pos[0]+=60;__d.out=1;0`); await g.logic(4);
  }
  await V(1280, 720);
}
/* what the page itself measures: inside the screen, under the place of the name (or over somebody on the ground), and nothing at the bottom */
const place = () => g.E(`(()=>{const q=$('atp'),r=q.getBoundingClientRect(),w=ATP.who&&askProject(headTop(ATP.who));return JSON.stringify({o:q.style.opacity,t:q.innerText.replace(/\\n/g,' '),r:[r.left,r.top,r.right,r.bottom].map(round),head:w&&w.map(round),low:$('prt').textContent,bar:!$('use').hidden,W:innerWidth,H:innerHeight})})()`);
const see = async n => { await g.tick(1, .02); await new Promise(r => setTimeout(r, 200)); for (let i = 0; i < 8; i++) await g.E('frameNo++;NAH.t-=.09;for(const n of NAH.L.values()){n.at-=.2;n.since-=.2}namesHud();ATP.t-=.09;atHud();0'); const q = JSON.parse(await place()); const ok = +q.o > .9 && q.r[0] >= 0 && q.r[1] >= 0 && q.r[2] <= q.W && q.r[3] <= q.H && !q.low && !q.bar; if (!ok) process.exitCode = 1; console.log(ok ? 'ok  ' : 'BAD ', n, JSON.stringify(q)); await g.shot(n) };
const names = async n => { for (let i = 0; i < 14; i++) await g.E(`frameNo++;NAH.t-=.08;for(const n of NAH.L.values()){n.at-=.2;n.since-=.2}namesHud();ATP.t-=.08;atHud();0`); await g.shot(n); console.log(n, await g.E(`JSON.stringify([...NAH.L.values()].map(n=>[n.el.textContent,n.o,n.el.style.fontSize,round(n.x),round(n.y)]))`)) };
if (only.includes('close')) {
  /* as the game ships: two people at 2, 5 and 9 m, by the light of a torch and by the moon alone */
  const dev = d => g.E(`DEV='${d}';if(TOUCH!=${d == 'touch'}){TOUCH=${d == 'touch'};buildTouch();$('touch').hidden=$('pz').hidden=!TOUCH}0`);
  await g.E(`(()=>{S.heads='close';S.fp=false;IN.pitch=-.06;const A=G.ents.filter(h=>!h.mon&&h!==G.me&&alive(h));window.__b=A[1]===__bo?A[0]:A[1];__b.name='Samantha Q';return 0})()`);
  for (const [w, h, d] of [[1280, 720, 'kb'], [844, 390, 'touch'], [390, 844, 'touch']]) {
    await V(w, h); await dev(d);
    for (const l of ['torch', 'moon']) for (const [d1, s1, d2, s2] of w == 1280 ? [[2, -.7, 5, -2.4], [5, -1, 9, -3.4], [2.2, -1.3, 2.6, -.4]] : [[2, -.5, 5, -1.6]]) {
      await g.E(`G.me.lt=${l == 'torch' ? "{id:791,k:'torch',lit:1,fuel:300}" : 'null'};refreshHold(G.me);ASKUI.msg=null;__put(__bo,${d1},${s1});__put(__b,${d2},${s2});0`); await g.logic(4); await g.tick(2); await names('close-' + l + '-' + w + '-' + d1 + '-' + d2);
    }
  }
  await V(1280, 720); await dev('kb');
}
if (only.includes('heads')) {
  await g.E(`(()=>{S.heads='always';S.pick=false;S.fp=false;IN.pitch=-.05;const A=G.ents.filter(h=>!h.mon&&h!==G.me&&alive(h)&&!h.out);A.forEach((h,i)=>{__put(h,3.5+i*2.6,[.6,-1.6,2.6,-3.4,5,-6][i%6]*(1+i*.12));h.lt={id:950+i,k:i%2?'flash':'torch',lit:1,fuel:200};refreshHold(h);h.crouch=i==2});return 0})()`);
  await g.logic(3); await g.tick(2); await names('heads-always'); await g.E(`S.heads='off';S.pick=true;0`);
}
if (only.includes('prompt')) {
  await g.E(`S.heads='close';ASKUI.msg=null;0`);
  await g.E(`(()=>{const A=G.ents.filter(h=>!h.mon&&h!==G.me);A.forEach((h,i)=>{h.lt=h.tool=null;h.crouch=0;refreshHold(h);if(h!==__bo){h.pos=[G.me.pos[0]-90-i*3,0,G.me.pos[2]-60];h.pos[1]=terrainH(h.pos[0],h.pos[2])}});G.me.lt={id:779,k:'torch',lit:1,fuel:300};refreshHold(G.me);IN.pitch=-.12;return 0})()`);
  const dev = d => g.E(`DEV='${d}';if(TOUCH!=${d == 'touch'}){TOUCH=${d == 'touch'};buildTouch();$('touch').hidden=$('pz').hidden=!TOUCH}0`);
  for (const [d, w, h] of [['kb', 1280, 720], ['pad', 1280, 720], ['touch', 844, 390], ['touch', 390, 844]]) {
    await V(w, h); await dev(d); const n = d + '-' + w;
    await g.E(`S.fp=false;IN.d={};__bo.fw=null;__bo.state='ok';__bo.wound=[0,0,0,0];__bo.lt=null;refreshHold(__bo);__put(__bo,1.7,.85);__bo.ai=__boai;0`); await g.logic(2); await see('prompt-follow-' + n);
    if (d == 'kb') { await g.E(`S.fp=true;0`); await g.tick(2); await see('prompt-eyes-' + n); await g.E(`S.fp=false;0`) }
    await g.E(`__put(__bo,1.6,.8);__bo.tool={id:801,k:'axe'};refreshHold(__bo);0`); await g.logic(2); await see('prompt-ask-' + n);
    if (d != 'pad') { await g.E(`__bo.ai=null;IN.d.act=1;0`); await g.logic(12); await see('prompt-hold-' + n); await g.E('IN.d={};__bo.ai=null;G.me.use=null;0'); await g.logic(8) }
    await g.E(`__bo.tool=null;refreshHold(__bo);__put(__bo,1.6,.8);__bo.ai=null;askStart(__bo,G.me,'lt');0`); await see('prompt-asked-' + n); await g.E('askEnd(G.me,0);G.items=G.items.filter(i=>dist2(i.p,G.me.pos)>4);0');
    if (d == 'kb' || w == 844) { await g.E(`__put(__bo,1.4,.5);setState(__bo,'ok');fall(__bo,'');0`); await g.logic(75); await g.E(`{const p=tagBodyPos(__bo),f=dirOf(IN.yaw);G.me.pos=[p[0]-f[0]*1.2,0,p[2]-f[2]*1.2];G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);__bo.gwait=9}0`); await g.logic(2); await see('prompt-down-' + n) }
  }
}
if (only.includes('dead')) {
  /* four who died, in other clothes, two women and two men: the tag lies on the cloth, the steel tag where it slid to */
  await g.E(`S.fp=false;IN.pitch=-.3;G.me.lt={id:792,k:'torch',lit:1,fuel:300};refreshHold(G.me);KITQ.now=1;window.__D=G.ents.filter(h=>!h.mon&&h!==G.me&&alive(h)).slice(0,4);0`);
  for (const [i, ap] of [[0, 'sx:1,hair:3,ol:0,top:1'], [1, 'sx:0,ol:3'], [2, 'sx:1,hair:4,ol:5'], [3, 'sx:0,ol:7']]) {
    await g.E(`(()=>{const h=__D[${i}];h.ap=cleanAp({...h.ap,sc:0,bk:0,${ap}});h.name=['Samantha Q','Bo Lindqvist','Ines Okafor','Tom'][${i}];window.__h=h;return 0})()`);
    /* (on their back: another try if they end up on their face; with 15 s to bleed no pool hides the cloth) */
    for (let k = 0; k < 5; k++) {
      await g.E(`(()=>{let h=__h;if(h.state=='dead'){const n=mkHunter0({id:8000+${i * 10}+${k},ap:h.ap,name:h.name});n.ai=null;n.ia=1;G.ents[G.ents.indexOf(h)]=n;h=__h=__D[${i}]=n}__put(h,1.5,0,${i});return 0})()`); await g.logic(6);
      await g.E(`{const f=dirOf(__h.yaw);__h.vel=[-f[0]*3,1,-f[2]*3];killH(__h,'bled');}0`); await g.logic(90);
      const up = await g.E(`(()=>{const S=tagSeatOf(__h,__h.ap);return S&&S.pend?tagSkin(__h.rig.B,S.pend,0,0)[4]:-9})()`); console.log('dead', i, 'chest up', up); if (up > .35) break;
    }
    for (const [n, d, p] of [['1', 1, -1.1], ['2.5', 2.5, -.7]]) { await g.camAt(`add(tagBodyPos(__D[${i}]),[0,.05,0])`, i * .9 + 2.2, d, .6, p); await g.tick(2); await g.shot('dead-' + i + '-' + n + 'm') }
    await g.camFree(); await g.E(`__D[${i}].pos[0]+=60;__D[${i}].out=1;0`); await g.logic(2);
  }
  await g.E('KITQ.now=0;0');
}
if (only.includes('set')) for (const [w, h] of [[1280, 720], [844, 390], [390, 844]]) {
  await V(w, h); await g.E(`openSet('game');$('set').style.visibility='';0`); await g.E(`(document.querySelector('#set [aria-label="Names above heads"]')||document.body).scrollIntoView({block:'center'});0`); await g.shot('set-' + w);
}
await g.close();

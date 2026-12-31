// Every control of every screen, reached and used with nothing but keys, and with nothing but a controller, and always a
// way out again (owner message 338; docs/work/any-input.md). On each screen (lib-screens) the focus goes from where it
// starts to every enabled control with the game's own moves, presses it (what it would do is held back, so that the
// screen stays), turns the sliders and steppers, and then goes back until the main menu or the night is there.
// With skips=1 it also says when a move goes past something that lies right beside the control it left ("skips").
// Usage: node scripts/test-walk-use.mjs [size=desk|side|up] [dev=keys,pad] [only=set,lobby] [skips=1] [from=n to=n]
import {navBoot} from './lib-nav.mjs';
import {SCREENS, RESET} from './lib-screens.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const size = arg('size', 'desk'), devs = arg('dev', 'keys,pad').split(','), only = arg('only', '').split(',').filter(Boolean), from = +arg('from', 0), to = +arg('to', 999);
const [w, h, touch] = {desk: [1280, 720, false], side: [844, 390, true], up: [390, 844, true]}[size];
let fails = 0; const T0 = Date.now(), ok = (c, m) => { if (!c) fails++; console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + m) };

/* in the page. dev: 'keys' or 'pad' */
const WALKER = dev => window.__E(`(async()=>{
  const dev='${dev}',bad=[],zz=ms=>new Promise(r=>setTimeout(r,ms)),nm=e=>!e?'nothing':(e.id||(e.getAttribute('aria-label')||e.textContent||e.placeholder||e.tagName).trim().replace(/\\s+/g,' ').slice(0,34));
  const KEY={Down:'ArrowDown',Up:'ArrowUp',Left:'ArrowLeft',Right:'ArrowRight',go:'Enter',back:'Escape'},BTN={Down:13,Up:12,Left:14,Right:15,go:0,back:1},D={Down:[0,1],Up:[0,-1],Right:[1,0],Left:[-1,0]};
  /* one press. An untrusted Enter does not press a button by itself: done here, as the browser does */
  const press=k=>{ if(dev=='pad'){const b=__pad.buttons[BTN[k]];Object.assign(b,{pressed:true,value:1});padPoll(.016);Object.assign(b,{pressed:false,value:0});padPoll(.016);return}
    const t=document.activeElement,e=new KeyboardEvent('keydown',{code:KEY[k],key:KEY[k],bubbles:true,cancelable:true}),free=t.dispatchEvent(e);
    if(k=='go'&&free&&t.matches('button,a[href],summary'))t.click(); t.dispatchEvent(new KeyboardEvent('keyup',{code:KEY[k],key:KEY[k],bubbles:true})) };
  navMode(dev=='pad'?'pad':'kb'); setDev(dev=='pad'?'pad':'kb'); NV.fresh=0; navKeep(); await zz(90); NV.fresh=0;
  let T=navKeep(); if(!T)return JSON.stringify({bad:['no screen on top'],n:0,moves:0});
  const start=document.activeElement,L=T.list,left=new Set(L),fail=new Set; let moves=0,lost=0,still=0;
  if(L.length&&!L.includes(start))bad.push('starts on nothing');
  /* pressing is seen and held back (window.__held: the listener is there before the game's own) */
  __held.on=true; __held.at=null;
  const steps=e=>e.closest('.step')?.querySelector('.sa')?.getClientRects().length;
  const next=(cur,L)=>{ NV.ax=NV.axEl=null; const was=new Map([[cur,'']]),Q=[cur]; while(Q.length){const e=Q.shift();for(const d in D){const[x,y]=D[d];if(x&&(e.type=='range'||e._arrow||steps(e)))continue;let t=navFind(e,L,x,y);if(!t)continue;t=navInto(t,e,y);if(was.has(t))continue;const f=was.get(e)||d;was.set(t,f);if(left.has(t)&&!fail.has(t))return[f,t];Q.push(t)}}return null };
  const use=e=>{ __held.at=null; let r='';
    if(e.type=='range'){ const v=e.value,ev=[];const f=()=>ev.push(1);e.addEventListener('input',f); press(+v<+(e.max===''?100:e.max)?'Right':'Left'); e.removeEventListener('input',f); r=ev.length?'':'does not turn'; if(e.value!=v){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))} NV.slid=null; return r }
    if(e._arrow||e._hold)return '';
    if(steps(e)){ press('Right'); if(!__held.at)return 'its arrows do nothing'; __held.at=null }
    press('go');
    if(OSK.on){ oskClose(); return '' }
    const p=document.querySelector('.navpick'); if(p){ p.remove(); navKeep(); return '' }
    if(navText(e))return dev=='keys'?'':'no keyboard for it';
    if(e.getAttribute('role')=='tab'&&e.getAttribute('aria-selected')=='true')return '';
    return __held.at&&(e.contains(__held.at)||__held.at.contains(e))?'':'pressing it does nothing (' + nm(__held.at) + ')' };
  const pos=()=>{let s='';for(const e of T.root.querySelectorAll('*'))if(e.scrollTop)s+=e.scrollTop+' ';return s+T.root.scrollTop};
  for(let guard=0;guard<L.length*14+500;guard++){
    T=navKeep(); const cur=document.activeElement; if(!T||!T.list.includes(cur)){bad.push('the focus is lost after '+moves+' moves: '+nm(cur));break}
    if(left.has(cur)){ left.delete(cur); const r=use(cur); if(r)bad.push(nm(cur)+': '+r); if(document.activeElement!==cur&&cur.isConnected)navFocus(cur,true) }
    if(!left.size)break; const n=next(document.activeElement,T.list);
    /* (from here, scrolled as it is, no way is seen: as a player would, all the way up, or down) */
    if(!n){ if(++lost>2){
      /* or from another one it has been on already, one real press away */
      let hit=0; for(const m of T.list){ if(left.has(m)||hit)continue; navFocus(m,true); for(const d in D){const[x,y]=D[d];if(x&&(m.type=='range'||m._arrow||steps(m)))continue;NV.ax=NV.axEl=null;let t=navFind(m,T.list,x,y);if(t&&left.has(t=navInto(t,m,y))){press(d);moves++;if(document.activeElement===t){hit=1;break}navFocus(m,true)}} }
      if(!hit)break; continue }
      for(let k=0,st=0;k<300&&st<3;k++){const a=document.activeElement,sy=pos();press(lost%2?'Up':'Down');moves++;await zz(1);const b=document.activeElement;if(left.has(b)&&T.list.includes(b)){left.delete(b);const r=use(b);if(r)bad.push(nm(b)+': '+r);if(b.isConnected&&document.activeElement!==b)navFocus(b,true)}st=b===a&&pos()==sy?st+1:0} continue }
    const a=document.activeElement,sy=pos(); press(n[0]); moves++;
    if(document.activeElement===a){ const same=pos()==sy; n[1]._try=(n[1]._try||0)+1; still=same?still+1:0; if(still>8||n[1]._try>400){fail.add(n[1])} await zz(1) } else still=0 
  }
  for(const e of left)if(e.isConnected&&!e.disabled&&navShown(e))bad.push('not reached: '+nm(e));
  /* moves that go past what lies right there */
  const sk=[]; for(const e of L){ if(!e.isConnected||!navShown(e))continue; navFocus(e,true); NV.ax=null; const c=e.getBoundingClientRect(),M=navTop().list; for(const d in D){const[x,y]=D[d];if(x&&(e.type=='range'||e._arrow||steps(e)))continue; let t=navFind(e,M,x,y);if(!t)continue;t=navInto(t,e,y);const q=t.getBoundingClientRect();
    /* far off to the side of where it should be */ { const gx=max(0,q.left-c.right,c.left-q.right),gy=max(0,q.top-c.bottom,c.top-q.bottom); if(y?gx>innerWidth*.22:gy>innerHeight*.3)sk.push(nm(e)+' '+d+' jumps to '+nm(t)+' '+[gx,gy].map(round)) }
    for(const o of M){ if(o===e||o===t||o.contains(e)||e.contains(o)||t.closest('.seg,[role=tablist],[role=radiogroup]')?.contains(o)||!navBox(o,e))continue; const r=o.getBoundingClientRect(),ov=y?min(r.right,c.right)-max(r.left,c.left):min(r.bottom,c.bottom)-max(r.top,c.top),need=(y?min(r.width,c.width):min(r.height,c.height))*.5; if(ov<need)continue;
      const near=y>0?r.top-c.bottom:y<0?c.top-r.bottom:x>0?r.left-c.right:c.left-r.right,far=y>0?r.bottom<=q.top+2:y<0?r.top>=q.bottom-2:x>0?r.right<=q.left+2:r.left>=q.right-2;
      if(near>=-2&&far){ sk.push(nm(e)+' '+d+' goes to '+nm(t)+', past '+nm(o)); break } } } }
  __held.on=false;
  navFocus(L.includes(start)&&start.isConnected?start:navFirst(navTop().list),true);
  /* and out: back, one step at a time. A question on the way (leave the game?) is answered with its main button */
  const home=()=>G.phase=='menu'?!$('menu').hidden&&MENU.mode=='home'&&navTop()?.screen==$('menu'):G.phase=='play'&&!paused&&!navUi(); let b=0,seen=0;
  for(;b<14&&!home()&&!(!$('warn').hidden)&&$('load').hidden;b++){ const q=DLG.on&&[...$('dlgR').children].find(e=>e.matches('.big')&&!e.disabled); if(q&&++seen>1){navFocus(q,true);press('go')}else press('back'); await zz(30) }
  if(!home()&&$('warn').hidden)bad.push('no way out: '+(navTop()?.screen.id||'?')+' '+(DLG.on?$('dlgT').textContent:''));
  return JSON.stringify({bad,sk,n:L.length,moves,b,start:nm(start)})})()`);

const g = await navBoot({w, h, touch}), {E, p} = g;
await p.evaluate(() => { window.__padOn = true });
await E(`Net.send=()=>{};S.tut=1;S.calm=1;for(const t of ['pointerdown'])0;0`);
let all = 0, mv = 0; const S_ = SCREENS.slice(from, to).filter(([n]) => !only.length || only.some(o => n == o || n.startsWith(o + '-')));
for (const [n, js] of S_) for (const dev of devs) {
  let r; try { await E(RESET); await E(js + ';0'); await p.waitForTimeout(30); r = JSON.parse(await p.evaluate(WALKER, dev)) } catch (e) { r = {bad: [e.message.split('\n').slice(0, 2).join(' ')], n: 0, sk: []}; await E('__held.on=false;0').catch(() => 0) }
  all += r.n; mv += r.moves || 0;
  ok(!r.bad.length, `${size} ${dev} ${n}: ${r.n} controls in ${r.moves} moves, from "${r.start}", out in ${r.b}` + r.bad.slice(0, 12).map(b => '\n        ' + b).join('') + (arg('skips', '') ? (r.sk || []).slice(0, 12).map(b => '\n        (skips) ' + b).join('') : ''));
}
ok(!g.errs.length, size + ': no page errors' + (g.errs.length ? ': ' + [...new Set(g.errs)].slice(0, 5).join(' | ') : ''));
console.log(`${all} controls, ${mv} moves`); await g.close();
console.log(fails ? fails + ' failed' : 'walk-use ok'); process.exit(fails ? 1 : 0);

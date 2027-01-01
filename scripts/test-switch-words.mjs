// A switch says what goes for it as it stands, never both ways at once, and the words change with it (owner message 422). And the end map is one drawing at every zoom.
//   node scripts/test-switch-words.mjs
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const g = await boot({out: '.shots-gp/sw', role: 'h', w: 1280, h: 720, day: false, quality: 'low', seed: 3, pre: 'SET.max=6;SET.mon=1;'}), {E} = g, wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const r = JSON.parse(await E(`(()=>{const o=[],say=b=>(b.querySelector('small')||{}).textContent||'';window.ageMinor=()=>false;
  for(const [t] of setTabs()){setTab=t;try{drawSet()}catch(e){o.push([t,'threw '+e.message,'',1]);continue}const n=$('pane').querySelectorAll('.tog.sr').length;
    for(let i=0;i<n;i++){const q=()=>$('pane').querySelectorAll('.tog.sr')[i];let b=q();if(!b||b.disabled||/Notifications on this|Full screen/.test(b.textContent))continue;const nm=b.querySelector('.srl').firstChild.textContent,a=say(b);b.click();b=[...$('pane').querySelectorAll('.tog.sr')].find(x=>x.querySelector('.srl').firstChild.textContent==nm);if(!b)continue;const c=say(b);b.click();o.push([t+': '+nm,a,c])}}
  for(const b of document.querySelectorAll('small[data-on]')){const t=b.closest('.tog');t.setAttribute('aria-pressed','true');togSay(t);const a=b.textContent;t.setAttribute('aria-pressed','false');togSay(t);o.push(['setup: '+t.id,a,b.textContent])}
  return JSON.stringify(o)})()`));
const both = s => /\b(on|off): |\bturn it (on|off)|\bwhen (on|off)\b|(^|\. )off, /i.test(s);
for (const [n, a, c, e] of r) if (e || both(a) || both(c) || a && a == c && !/More button|phone|Sound|microphone/i.test(n)) ok(false, `${n}: "${a}" / "${c}"`);
ok(r.length > 25, `${r.length} switches looked at, ${r.filter(q => q[1] && q[1] != q[2]).length} with words that change`);
await E(END_SCENE); await E(`__end.make({dead:3,mdead:0})`); await E(`__end.over('dawn')`); for (let i = 0; i < 60 && await E('G.phase') == 'rise'; i++) { await E('__end.rise(8);0'); await wait(30) }
for (let i = 0; i < 400 && await E('NMAP.land') != 2; i++) await wait(50);
/* how big things are drawn, next to how near the map is */
await E(`window.__st=[];{const f=inkStain;inkStain=(c,x,y,r,...a)=>{if(c.canvas.id=='enY')__st.push(r/EN.V.k);return f(c,x,y,r,...a)}}endDraw();0`);
const at = async z => { await E(`endWhole();__st.length=0;endZoom(${z},EN.V0.F.x+EN.V0.F.w/2,EN.V0.F.y+EN.V0.F.h/2);clearTimeout(EN.zt);endDraw();0`); return JSON.parse(await E(`JSON.stringify([EN.V.k,EN.V.pu/EN.V.k,__st[0]||0])`)) };
const A = await at(1), B = await at(2.5), C = await at(.6); ok(B[0] / A[0] > 2.4 && Math.abs(B[1] / A[1] - 1) < .001 && Math.abs(C[1] / A[1] - 1) < .001, `strokes and trees: the same size on the paper at ${[A, B, C].map(q => q[0].toFixed(2)).join(', ')} px a metre`);
ok([B, C].every(q => !q[2] || !A[2] || Math.abs(q[2] / A[2] - 1) < .001) && (A[2] || B[2]), 'the blood too');
/* the crosses are ink: no buttons, and no bigger when somebody's row is lit */
ok(await E(`(()=>{const m=[...document.querySelectorAll('.enm')],w=()=>m.map(b=>b.querySelector('svg').getBoundingClientRect().width.toFixed(1)).join();endWhole();endMarks();const a=w();endHi(EN.L.find(q=>q.mk).i);const b=w();endHi(-1);return m.length&&a==b&&m.every(b=>getComputedStyle(b).pointerEvents=='none')&&m.every(b=>parseFloat(b.style.getPropertyValue('--ew'))<40)})()`), 'the crosses: small, never bigger when lit, and nothing to press');
/* the right stick of a controller pushes the map, and the list beside it stays */
ok(await E(`(()=>{const a=EN.V.wx,g={buttons:Array.from({length:17},()=>({value:0,pressed:false}))};endZoom(3,300,300);const x=EN.V.wx;endPad([],[],g,[0,0],[1,0],.1);return endPushes()&&EN.V.wx!=x})()`), 'the right stick is the map\'s alone');
await g.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

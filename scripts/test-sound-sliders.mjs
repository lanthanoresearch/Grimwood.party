// The sliders in Settings, Audio (80c-sound-mix.js): every sound the game makes hangs on exactly one of them, 0 is silent and
// leaves the rest alone, 100 % is the sound the game always had, "Back to normal", and settings from before (playwright).
// Usage: node scripts/test-sound-sliders.mjs [folder of another build: at normal the game sounds as loud as that one]
import {readdirSync, readFileSync} from 'node:fs'; import {join} from 'node:path';
import {ROOT, soundPage} from './lib-sound.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FAIL  ') + t); if (!c) bad++ }, n2 = x => x.toFixed(2);
{ /* nobody goes round the mixer: only the audio engine (60 to 69) connects to the master or the echo, only the mixer and the voices to the speakers */
  const by = readdirSync(join(ROOT, 'src/js')).flatMap(f => { const s = readFileSync(join(ROOT, 'src/js', f), 'utf8'); return [...s.matchAll(/connect\((AU\.m|AU\.rv)\)/g)].filter(() => !/^6\d\w?-audio/.test(f)).map(() => f) });
  ok(!by.length, 'nothing goes round the mixer ' + by.join(' '));
}
const scene = {dur: 3.2, from: .5, sc: {w: .86, r: .6, wet: 1}, torch: 1.6, dread: .6, snd: [[.6, 'step', [1.5, 0, -1.5], 1, {s: 'earth'}], [1, 'roar', [9, 0, -5], 1, {}], [1.6, 'thunder', [30, 9, 9], 1, {}], [2, 'owl', [14, 3, 2], 1, {}], [2.4, 'shot', null, 1, {mine: 1}]]};
const S = await soundPage(ROOT, {init: `try{localStorage.setItem('gw_set',JSON.stringify({vol:.7,vc:{vol:1.7}}));localStorage.setItem('gw_ppl',JSON.stringify({a:{vol:1.9,n:'A',mv:1},b:{vol:.4}}))}catch(e){}`}), E = S.E;
const old = await E(`JSON.stringify([S.vol,vcs('vol'),PPL.m.a.vol??null,PPL.m.a.mv,PPL.m.b.vol,S.volSfx,S.volAmb,S.volMusic,S.mix])`);
ok(old == '[0.7,1,null,1,0.4,1,1,1,1]', 'settings from before: voices turned up start at normal once, the rest stays ' + old);
await E(`MIX.all[3](1);0`);
/* each sound through sfx(): which sliders it can reach on its way out */
const way = JSON.parse(await E(`(()=>{audioInit();const real=AudioNode.prototype.connect,ed=new Map();AudioNode.prototype.connect=function(to,...a){if(to instanceof AudioNode){if(!ed.has(this))ed.set(this,[]);ed.get(this).push(to)}return real.call(this,to,...a)};const R={};
  const kind=n=>{for(const k of['sfx','amb','mus'])if(n===AU.x[k]||n===AU.w[k]||n===AU.vg[k])return k;return n===AU.x.bed||n===AU.w.bed?'amb':n===AU.x.voice||n===AU.w.voice?'sfx':n===AU.m||n===AU.rv||n===AU.ctx.destination?'ROUND':null};
  try{for(const n of Object.keys(SND))for(const p of[null,[AU.ear?AU.ear[0]+9:9,0,0]]){ed.clear();AU.vs.length=0;AU.thr.clear();sfx(n,p,1,{});const s=new Set();for(const L of ed.values())for(const t of L){const k=kind(t);if(k)s.add(k)}(R[n]=R[n]||[]).push([...s].join('+'))}}finally{AudioNode.prototype.connect=real}return JSON.stringify(R)})()`));
const odd = Object.entries(way).filter(([n, v]) => v.some(x => !['sfx', 'amb', 'mus'].includes(x)) || new Set(v).size > 1);
ok(Object.keys(way).length > 40 && !odd.length, `${Object.keys(way).length} sounds, each on one slider ` + JSON.stringify(odd));
ok(['step', 'mstep', 'roar', 'scream', 'shot', 'thud', 'knock'].every(n => !way[n] || way[n][0] == 'sfx'), 'steps, blows, shots and the monster are game sounds');
/* the sound itself */
const norm = `for(const k of['all','sfx','amb','mus'])MIX[k][3](1)`, go = (set, o) => S.run({...scene, set: norm + ';' + set, ...o});
const g = await E(`JSON.stringify([AU.m.gain.value,...Object.values(AU.vg).map(n=>n.gain.value),...Object.values(AU.vw).map(n=>n.gain.value),AU.x.bed.gain.value,AU.x.mus.gain.value])`);
const all = await go(''), again = await go(''); ok(Math.abs(all.game - again.game) < .02 && !all.err, `measured twice the same (${all.game.toFixed(3)}, ${again.game.toFixed(3)} LUFS) ${all.err}`);
{ const menu = await go('', {live: false, snd: []}); ok(menu.game < -70, `between rounds nothing loops in the menu (${n2(menu.game)} LUFS)`) }
const only = {sfx: {quiet: 1, snd: scene.snd.filter(s => ['step', 'roar', 'shot'].includes(s[1]))}, amb: {dread: 0, snd: []}};
for (const [k, o] of Object.entries(only)) {
  const other = k == 'sfx' ? 'MIX.amb[3](0);MIX.mus[3](0)' : 'MIX.sfx[3](0);MIX.mus[3](0)', a = await go('', o), off = await go(`MIX.${k}[3](0)`, o), rest = await go(other, o), half = await go(`MIX.${k}[3](.5)`, o);
  if (k == 'sfx') ok(off.game < -90, `${k} at 0 is silent (${n2(off.game)})`); else ok(off.game < a.game - 15, `${k} at 0: ${n2(a.game)} -> ${n2(off.game)} (what is left is the music)`);
  if (k == 'sfx') ok(Math.abs(rest.game - a.game) < .02, `the other sliders do not touch it (${n2(rest.game - a.game)} dB)`);
  ok(half.game < a.game - 2, `half of it is quieter (${n2(half.game - a.game)} dB)`);
}
{ const none = await go('MIX.sfx[3](0);MIX.amb[3](0);MIX.mus[3](0)'), zero = await go('MIX.all[3](0)'); ok(none.game < -90 && zero.game < -90, `all three at 0, or Everything at 0: silent (${n2(none.game)}, ${n2(zero.game)})`) }
{ const v = {dur: 4, quiet: 1, from: .5, snd: [], voices: [{db: -22, d: 2}]}, a = await go(`S.vc={...S.vc,vol:1}`, v), off = await go(`S.vc={...S.vc,vol:0}`, v), al = await go(`S.vc={...S.vc,vol:1};MIX.all[3](0)`, v), o = await go(`S.vc={...S.vc,vol:1};MIX.sfx[3](0);MIX.amb[3](0);MIX.mus[3](0)`, v);
  ok(a.words > -35 && off.words < -90 && al.words < -90 && Math.abs(o.words - a.words) < .05, `voices: ${n2(a.words)}, at 0 ${n2(off.words)}, Everything at 0 ${n2(al.words)}, the others at 0 ${n2(o.words)} ${a.err}`) }
if (process.argv[2]) {
  const T = await soundPage(process.argv[2]), set = `S.vol=.9`;
  for (const [n, o] of [['all of it', scene], ['calm', {dur: 5, sc: {w: .14, f: .2}}], ['a storm', {dur: 5, sc: {w: .95, r: 1, s: 1, wet: 1}}], ['steps and shots', {...scene, ...only.sfx}]]) { const a = await S.run({...o, set: norm}), b = await T.run({...o, set}); ok(Math.abs(a.game - b.game) < .1 && Math.abs(a.gamePk - b.gamePk) < .02, `at normal, ${n}: ${n2(a.game)} here, ${n2(b.game)} there (LUFS)`) }
  await T.close();
}
/* the page itself */
await S.p.setViewportSize({width: 390, height: 844});
const ui = JSON.parse(await E(`(()=>{for(const k in MIX)MIX[k][3](1);setTab='sound';openSet();drawSet();const I=[...document.querySelectorAll('#pane .vl input')];const R={n:I.map(i=>i.getAttribute('aria-label')+' '+i.value+'/'+i.max),h:Math.min(...I.map(i=>i.getBoundingClientRect().height)),w:Math.min(...I.map(i=>i.getBoundingClientRect().width))};
  I.forEach((i,k)=>{i.value=k==1?2:.25;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'))});R.set=[S.vol,vcs('vol'),S.volSfx,S.volAmb,S.volMusic].map(x=>+x.toFixed(3));R.gain=[AU.vg.sfx.gain.value,AU.vg.amb.gain.value,AU.vg.mus.gain.value];
  [...document.querySelectorAll('#pane button')].find(b=>/100%/.test(b.textContent)).click();R.back=[S.vol,vcs('vol'),S.volSfx,S.volAmb,S.volMusic];R.txt=[...document.querySelectorAll('#pane .vl b')].map(b=>b.textContent);return JSON.stringify(R)})()`));
ok(ui.n.join() == 'Everything 1/1.5,Voices 1/2,Game sounds 1/1.5,The woods 1/1.5,Music 1/1.5', 'the five sliders: ' + ui.n.join(', '));
ok(ui.h >= 44 && ui.w >= 200, `big enough for a thumb on a phone (${ui.w} x ${ui.h})`);
ok(ui.set.join() == '0.225,2,0.25,0.25,0.25' && ui.gain.join() == '0.25,0.25,0.25', 'moving them does it at once ' + ui.set + ' | ' + ui.gain);
ok(ui.back.join() == '0.9,1,1,1,1' && ui.txt.every(t => t == '100%'), 'Back to normal: ' + ui.back);
ok(JSON.parse(g).every(x => Math.abs(x - 1) < 1e-6 || Math.abs(x - .9) < 1e-6), 'normal is gains of 1 ' + g);
ok(!S.errs.length, 'no errors ' + S.errs.join(' | ')); await S.close();
console.log(bad ? bad + ' failed' : 'sliders ok'); process.exit(bad ? 1 : 0);

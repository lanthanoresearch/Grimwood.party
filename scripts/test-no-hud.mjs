/* Owner messages 238-240: people have nothing about the game on their screen while they play, the creature has its tools, the pause
   screen says what it is about, and a creature that lives through the hunt gets away. node scripts/test-no-hud.mjs */
import {boot} from './lib-gp.mjs';
import {mkdirSync} from 'fs';
const out = process.argv[2] || 'shots/nohud'; mkdirSync(out, {recursive: true});
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
/* (the pictures are for a person to look at; a slow software renderer must not fail the checks) */
const shot = async (page, n) => { try { await page.shot(n, 30000) } catch (e) { console.log('(no screenshot ' + n + ': ' + e.message.split('\n')[0] + ')') } };
/* advance game time without drawing every frame (the checks read the HUD only at the end of the set); one real drawn tick still runs the HUD */
const settle = async (page, frames) => { if (frames > 1) await page.logic(frames - 1, 1 / 30); await page.tick(1, 1 / 30) };
for (const role of ['h', 'm']) {
  const g = await boot({out, role, w: 844, h: 390, day: true, seed: 5}), E = g.E;
  const seen = () => E(`[...$('hud').children].filter(x=>!x.hidden&&getComputedStyle(x).display!='none'&&+getComputedStyle(x).opacity>.05&&(x.textContent.trim()||x.tagName=='CANVAS')&&x.getBoundingClientRect().width>0).map(x=>x.id+':'+x.textContent.trim().slice(0,60))`);
  for (const [mode, st] of [['classic', 'G.setup.last=0'], ['classic', 'G.setup.last=1'], ['hunt', ''], ['night', ''], ['reach', ''], ['obj', '']]) {
    await E(`{G.setup.mode='${mode}';${st};modeStart(G.setup);G.t=30;$('msg').style.opacity=0;clearTimeout(say.t);clearTimeout(modeIntro.t);0}`);
    await settle(g, 14); await E(`clearTimeout(modeIntro.t);clearTimeout(say.t);$('msg').style.transition='none';$('msg').style.opacity=0;0`); await settle(g, 2);
    const L = (await seen()).filter(x => !/^(pr|msg):/.test(x));
    if (role == 'h') ok(L.length == 1 && /^pst:.*Life/.test(L[0]), `${mode} ${st}: a person sees their own life, wind and clock, and no clutter (${L.join(' | ')})`);
    else ok(L.some(x => /^map/.test(x)) && L.some(x => /^mst:.*Life/.test(x)), `${mode} ${st}: the creature keeps its radar, its life and its clock (${L.join(' | ')})`);
    await E('togglePause(true)'); const p = await E(`[$('pt').textContent,$('pgoal').textContent,$('pinfo').textContent]`); ok(p[1].length > 8 && !/ m away|\d+ m\b/.test(p.join()), `  paused: ${p.join(' / ')}`);
    if (mode == 'hunt' || mode == 'obj') { await E("$('pause').style.visibility='visible';0"); await new Promise(r => setTimeout(r, 900)); await shot(g, role + '-pause-' + mode) } await E('togglePause(false)');
  }
  await g.tick(1, 1e-4); await shot(g, role + '-play');
  if (role == 'm') {
    const r = await E(`{const m=G.me,y=atan2(...(D=>[D[0],D[2]])(CAMV.D||dirOf(m.look)));const f=[m.pos[0]-cos(y)*8,m.pos[1],m.pos[2]+sin(y)*8];fxHook({type:'hitm',p:[...m.pos],d:10,id:m.id,from:f});0}`); await g.tick(1, 1e-3);
    const a = await E(`(()=>{const p=$('hitf')&&$('hitf').children[0];return p?[+p.style.opacity,+(p.getAttribute('transform').match(/-?[\\d.]+/)||[0])[0]]:null})()`); ok(a && a[0] > .8 && Math.abs(a[1] - 90) < 12, `hit from the right: an arrow on the right (${a})`); await shot(g, 'm-hit');
    await E(`{G.setup.mode='hunt';modeStart(G.setup);G.inf=false;G.len=600;endGame('time');0}`); await new Promise(r => setTimeout(r, 5700)); for (let i = 0; i < 20 && !(await E(`!!$('capT').textContent`)); i++) await g.tick(1, 1 / 3);
    ok(await E(`!!RISE.mon&&/got away/.test($('capT').textContent)`), 'the hunt is over and it lives: ' + await E(`$('capT').textContent+' / '+$('capS').textContent`)); await shot(g, 'm-away');
  }
  await g.close?.(); await g.b?.close?.();
}
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

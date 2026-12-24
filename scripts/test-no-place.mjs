// Somebody, or something, whose place is nowhere (Infinity, no number, a million million metres off) never holds the page: the
// night goes on, they are back where they last were, and the results come (owner messages 214, 216; 88j-mend, 20-world nowhere).
// The whole game in Node; each case in a process of its own, because the failure is one that never comes back.
// Usage: node scripts/test-no-place.mjs
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const me = fileURLToPath(import.meta.url), one = process.argv[2], VAL = ['Infinity', '-Infinity', 'NaN', '1e18'], CASE = {
  'the lookups': v => `for(const p of [[${v},0],[0,${v}],[${v},${v}]]){terrainH(...p);regionAt(...p);treesNear(...p,()=>{});solids(...p,4,()=>{});solids(0,0,Math.abs(${v}),()=>{});structAt(...p);structNear(...p,9);surf(p[0],p[1],1)}0`,
  'a living person': v => `const h=hunters()[1];h.pos=[${v},5,${v}]`, 'the dead': v => `const h=hunters()[2];killH(h,'fell',1);for(let i=0;i<20;i++){T0+=1/30;logic(1/30)}h.pos=[${v},5,0]`,
  'the monster': v => `monsters()[0].pos=[0,3,${v}]`, 'you': v => `G.me.pos=[${v},1,0]`, 'a speed': v => `hunters()[1].vel=[${v},0,0];monsters()[0].vel=[0,0,${v}]`,
  'a thing in the air': v => `G.items.push({id:987654,k:'rock',p:[${v},4,0],d:[0,1,0],v:[1,1,1],fly:1,w:3})`, 'a thing on the ground': v => `G.items.push({id:987655,k:'axe',p:[${v},0,${v}],d:[1,0,0]})`,
};
if (one) {
  const {bootNode} = await import('./lib-node-game.mjs'), {END_SCENE} = await import('./lib-end-night.mjs');
  const g = await bootNode({role: 'h', seed: 5, pre: 'SET.max=7;SET.mon=1'}); g.ev(END_SCENE);
  g.ev(`for(let i=0;i<10;i++){T0+=1/30;logic(1/30)}0`);
  for (const v of VAL) {
    console.log(v); g.ev(`{${CASE[one](v)}}0`); g.ev(`for(let i=0;i<25;i++){T0+=1/30;logic(1/30);stageCam(1/30)}0`);
    const lost = g.ev(`G.ents.filter(e=>!e.pos.every(v=>v-v===0)||Math.hypot(e.pos[0],e.pos[2])>1300).map(e=>e.id).join()`); if (lost) { console.log('still nowhere: ' + lost); process.exit(1) }
  }
  const p = (g.ev(`__end.over('dawn')`), g.ev('__end.rise()')); console.log(p); process.exit(p == 'res' ? 0 : 1);
}
let bad = 0;
for (const c in CASE) {
  const r = spawnSync(process.execPath, [me, c], {timeout: 900000, encoding: 'utf8'}), ok = r.status === 0; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', c + (ok ? '' : r.error ? ': the page would hang, at ' + r.stdout.trim().split('\n').pop() : ': ' + (r.stdout + r.stderr).trim().slice(-300)));
}
console.log(bad ? bad + ' failed' : 'nobody nowhere holds the page: ok'); process.exit(bad ? 1 : 0);

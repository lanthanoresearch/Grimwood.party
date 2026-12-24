// What cannot be worn together never is (src/js/39j-one-or-other.js, owner message 168): the later choice stays and the other
// comes off with a short line; old saved people are put right the same way each time; people made at random have no clash and
// wear colours that go together. Node only, a few seconds. Usage: node scripts/test-wear-pairs.mjs
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({bare: true, quality: 'low'}), bad = [];
const R = await g.E(`(()=>{const bad=[],say=new Set(),F=['hat','f','sg','hair','beard','sc','ol'],clash=o=>ONE_OR_OTHER.filter(([a,b])=>wearsIt(o,a)&&wearsIt(o,b)&&!(a[0]=='sg'&&'fg' in AP0)).length;let n=0;
  /* every two choices, picked in both orders */
  for(const a of F)for(const b of F)if(a!=b)for(let i=1;i<APN[a].length;i++)for(let j=1;j<APN[b].length;j++){
    const o={...AP0,[a]:i};wearSettle(o,[a]);if(o[a]!=i)bad.push('alone: '+APN[a][i]);o[b]=j;const off=wearSettle(o,[b]);n++;
    if(o[b]!=j)bad.push('the later choice came off: '+APN[b][j]+' after '+APN[a][i]);
    if(clash(o))bad.push('still both: '+APN[a][i]+' and '+APN[b][j]);
    if(!!off.length!=(o[a]!=i))bad.push('not said: '+APN[a][i]+' with '+APN[b][j]);
    if(off.length)say.add(wearOffSay(off));
    const c=cleanAp({...AP0,[a]:i,[b]:j}),d=cleanAp(c);if(clash(c))bad.push('a saved person: '+APN[a][i]+' and '+APN[b][j]);if(JSON.stringify(c)!=JSON.stringify(d))bad.push('not the same twice');if(!c[a]&&!c[b])bad.push('both came off: '+APN[a][i]+' and '+APN[b][j]);
  }
  /* the random ones */
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const seen={};
  for(let k=0;k<4000;k++){const o=randAp(r,k&1);if(clash(o))bad.push('random person '+k);
    if(!COLOUR_SETS.some(S=>S.c1.includes(o.c1)&&S.pc.includes(o.pc)&&S.x.includes(o.tc)&&S.x.includes(o.bc)&&S.oc.includes(o.oc)))bad.push('random colours '+k);
    for(const f of ['c1','pc','oc','tc','bc','hat','f','ol','hair'])(seen[f]=seen[f]||new Set()).add(o[f])}
  for(const [f,m] of [['c1',CLOTH.length],['pc',TROU.length],['oc',OUTC.length],['hat',APN.hat.length],['f',APN.f.length],['ol',APN.ol.length],['hair',APN.hair.length]])if(seen[f].size<m)bad.push('random people never have '+f+' '+[...Array(m).keys()].filter(i=>!seen[f].has(i)));
  for(const S of COLOUR_SETS)for(const [k,m] of [['c1',CLOTH.length],['pc',TROU.length],['x',CLOTH.length],['oc',OUTC.length]])if(S[k].some(i=>!(i>=0&&i<m)))bad.push('no such colour');
  return {bad:bad.slice(0,20),nb:bad.length,n,say:[...say]}})()`);
await g.close();
console.log(R.say.join('; ')); for (const b of R.bad) console.log('  ' + b);
console.log(R.nb ? `FAIL ${R.nb}` : `ok: ${R.n} pairs in both orders, 4000 random people`); process.exit(R.nb ? 1 : 0);

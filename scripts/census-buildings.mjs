const {nodeSim}=await import(process.cwd()+'/scripts/lib-node-sim.mjs');
const S = nodeSim({seed: 'QA1', land: 1, ai: 0});
const E = S.ev, J = S.json;
for (const obj of [0, 1, 2, 3]) { const seen = {}; let tot = 0;
for (let i = 0; i < 16; i++) { const map = i % 5;
  E(`loadWorld('S${i}X${obj}',{map:${map},obj:${obj}});0`);
  const k = J(`[...new Set(BLD.list.map(b=>b.k))]`); k.forEach(x => seen[x] = (seen[x] || 0) + 1); tot += J('BLD.list.length');
}
console.log('obj', obj, 'worlds containing kind (of 16):', JSON.stringify(seen), 'avg buildings', tot / 16); }

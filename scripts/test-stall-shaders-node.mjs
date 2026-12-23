// Freeze test (fast, Node, no browser): the shader programs the water passes make on first use (under water, spray,
// waterfalls, waterfall mist) are already made when a night has loaded. Made on first use, each one compiled and
// linked in the middle of the frame of the first dive, splash or waterfall in view: a blocking driver call of tens
// to hundreds of ms on a phone. scripts/test-stall-shaders.mjs checks the same end to end in a browser (heavier).
// Usage: node scripts/test-stall-shaders-node.mjs
import {nodeNight} from './lib-node-sim.mjs';
const N = nodeNight({role: 'h', pre: 'SET.max=2;SET.mon=1', seed: 3});
const r = JSON.parse(N.E(`JSON.stringify({water:!!WW.on,under:!!WW.pu,spray:!!WW.psp,falls:!!WW.pfall,mist:!!WW.pmist})`));
console.log('after the night loaded:', JSON.stringify(r));
if (!r.water) { console.log('FAIL: the water was not set up'); process.exit(1) }
const miss = Object.entries(r).filter(([k, v]) => !v).map(([k]) => k);
if (miss.length) { console.log(`FAIL: program(s) for ${miss.join(', ')} not made while the night loaded (compiled mid-night on first use)`); process.exit(1) }
console.log('ok: the water programs are made while the night loads');

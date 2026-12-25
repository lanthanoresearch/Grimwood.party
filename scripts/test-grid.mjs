// The grid of the map and of the phone (owner message 314; src/js/36f-grid.js, 96h-phone.js): ten by ten squares over the sheet, the same for
// everybody; every square's name leads back to its piece of the world; the letters and numbers on the sheet stand over the squares they
// name; the phone keeps to a square while you stand on its edge, says nothing finer, comes out with nobody to write to, and never for the
// creature. In Node. Usage: node scripts/test-grid.mjs
import {nodeSim} from './lib-node-sim.mjs';
import {readFileSync, readdirSync} from 'node:fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const S = nodeSim({seed: 'GRID', land: 1, monsters: 1, hunters: 2}), {ev, json} = S;
/* names */
const N = json(`[...Array(100).keys()].map(n=>{const nm=gridNm(n%10,n/10|0),b=gridBox(nm),x=(b[0]+b[2])/2,z=(b[1]+b[3])/2;return {nm,b,mid:gridOf(x,z),in:[[b[0]+.01,b[1]+.01],[b[2]-.01,b[1]+.01],[b[0]+.01,b[3]-.01],[b[2]-.01,b[3]-.01]].map(p=>gridOf(...p))}})`);
ok(new Set(N.map(q => q.nm)).size == 100 && N[0].nm == 'A1' && N[99].nm == 'J10' && N.every(q => /^[A-J]([1-9]|10)$/.test(q.nm)), 'a hundred squares, A1 to J10');
ok(N.every(q => q.mid == q.nm && q.in.every(v => v == q.nm)), 'every square leads back to its piece of the world, up to its corners');
const m = json('GRID_M'); ok(Math.abs(m - 244) < .5, `a square is ${m} m wide`);
ok(json('[gridOf(-INK_SHEET,-INK_SHEET),gridOf(INK_SHEET,-INK_SHEET),gridOf(-INK_SHEET,INK_SHEET),gridOf(INK_SHEET,INK_SHEET),gridOf(-9e3,0)[0],gridOf(9e3,0)[0]]').join() == 'A1,J1,A10,J10,A,J', 'its corners and edges, and whatever lies past them');
ok(json('WORLD_R') < json('INK_SHEET'), 'all the woods lie on it'); ok(json('[gridOf(-4.2,0),gridOf(0,-1),gridOf(1,0),gridOf(NaN,0),gridBox("K1"),gridBox("A11"),gridBox("")]').join() == 'E6,F5,F6,,,,', 'the start is on E6; nonsense is no square');
{ const w = json(`(()=>{for(let i=0;i<60000;i++){const x=(random()-.5)*2000,z=(random()-.5)*2000;if(hypot(x,z)<1100&&waterAt(x,z)!=null)return [gridOf(x,z),gridNm(gridAt(x),gridAt(z)),gridBox(gridOf(x,z)),x,z]}return null})()`); ok(w && w[0] == w[1] && w[3] >= w[2][0] && w[3] <= w[2][2] && w[4] >= w[2][1] && w[4] <= w[2][3], 'water has its square like the land (' + (w && w[0]) + ')') }
/* the same on another page and in another night of the same or other woods: it hangs on nothing but the place */
ok(JSON.stringify(nodeSim({seed: 'ELSE', land: 2, monsters: 1, hunters: 1}).json('[[10,20],[-700,333],[1100,-5]].map(p=>gridOf(...p))')) == JSON.stringify(json('[[10,20],[-700,333],[1100,-5]].map(p=>gridOf(...p))')), 'the same for host, guest, a late joiner and any saved night');
/* on the sheet, whole and brought near */
ev(`globalThis.__g=(V,n,u)=>{const cv={width:n,height:n},c={canvas:cv,save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){}};const k=n/V.w;return [gridRule(c,(-INK_SHEET-V.x0)*k,(-INK_SHEET-V.z0)*k,2*INK_SHEET*k,u).map(q=>({t:q[0],x:q[1],y:q[2],w:q[3],far:q[5]})),k,gridH(2*INK_SHEET*k,u)]};0`);
for (const [V, n, t] of [['MAP_V', 1024, 'the whole sheet'], ['MAP_V', 2048, 'the whole sheet, large'], ['{x0:-1300,z0:-1300,w:900,h:900}', 900, 'a corner brought near']]) {
  const [L, k, h] = json(`__g(${V},${n},${n / 420})`), v = json(V), W = n;
  const right = L.every(q => { const x = v.x0 + (q.x + q.w / 2) / k, z = v.z0 + (q.y + h / 2) / k, nm = json(`gridOf(${x},${z})`); return /[A-J]/.test(q.t) ? nm[0] == q.t : nm.slice(1) == q.t });
  const B = L.map(q => [q.x, q.y, q.w, h]), over = B.some((a, i) => B.some((b, j) => j > i && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]));
  ok(L.length == 40 && right && !over, `${t}: every letter and number stands over the squares it names, none on another`);
}
/* the phone */
ev(`globalThis.__walk=P=>{let s='',o=[];for(const [x,z] of P){s=gridKeep(s,x,z);o.push(s)}return o};0`);
{ const e = json('gridBox("F6")')[0], f = json(`__walk([[${e}-20,100],[${e}-1,100],[${e}+2,100],[${e}-2,100],[${e}+6,100],[${e}+3,100],[${e}+12,100],[${e}+3,100],[${e}-4,100],[${e}-12,100]])`); ok(f.join() == 'E6,E6,E6,E6,E6,E6,F6,F6,F6,E6', `standing on a line it does not go to and fro (${f})`) }
ok(json('[gridKeep("A1",900,900),gridKeep("",900,900),gridKeep("E6",NaN,0)]').join() == 'I9,I9,E6', 'and far off it is at once the right one');
{ const r = json(`(()=>{const me=G.me,o=[];me.pos=[300,0,300];PH.sq='';PH.t=0;phGps(1);o.push(PH.sq);me.pos=[900,0,300];PH.t=1;phGps();o.push(PH.sq);PH.t=5;phGps();o.push(PH.sq);const M=G.ents.find(e=>e.mon);G.me=M;phGps(1);o.push(PH.sq);o.push(phCan());PH.st='down';phOpen('up');o.push(PH.st);G.me=me;return o})()`); ok(r[0] == 'G7' && r[1] == 'G7' && r[2] == 'I7', `it is looked up every few seconds (${r.slice(0, 3)})`); ok(r[3] === '' && !r[4] && r[5] == 'down', 'nothing for the creature: it has no phone') }
/* nowhere else a word of it: only the sheet, the end map's edge and the phone use the grid */
{ const d = new URL('../src/js/', import.meta.url), f = readdirSync(d).filter(n => /\bgrid(Of|Keep|Nm|Rule|At)\(/.test(readFileSync(new URL(n, d), 'utf8'))); ok(f.join() == '36c-ink-map.js,36f-grid.js,96h-phone.js', `only the sheet and the phone say it (${f})`) }
console.log(bad ? bad + ' failed' : 'the grid: ok'); process.exit(bad ? 1 : 0);

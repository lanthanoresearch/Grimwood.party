// The count of people left gives no death away (owner message 480). Node only.
// Usage: node scripts/test-rough-left.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, s, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s + (x === '' ? '' : '  ' + JSON.stringify(x))) };
const g = await bootNode({role: 'm', seed: 3}), J = async s => JSON.parse(await g.E(`JSON.stringify(${s})`));
const r = await J(`(()=>{const o={},H=()=>hunters().filter(h=>h!==G.me),T=()=>roughLeft(),go=s=>{for(let i=0;i<s*5;i++){G.t+=.2;roughTick()}};G.t=100;ROUGH.key=null;roughTick();const n=H().length;o.n=n;o.a=T();o.txt=roughTxt(n,'still standing');
 const V=H();V.slice(0,3).forEach(h=>{h.life=0;h.state='dead'});roughTick();o.now=T();go(1.5);o.soon=T();go(5.7);o.mid=T();o.midTxt=roughTxt(n-3,'still standing');const t0=G.t;let c=0;while(T()[1]>n-3&&c++<400)go(.2);o.done=[T(),G.t-100];go(5);o.end=[T(),roughTxt(n-3,'still standing')];
 const h=V[3];h.life-=40;roughTick();o.h0=T();let wid=0;for(let i=0;i<150;i++){go(.2);if(T()[0]<T()[1])wid++}o.hurt=[wid,T()];
 V[4].out=true;roughTick();o.out=T();return o})()`);
ok(r.a[0] == r.n && r.a[1] == r.n && /^\d+ still/.test(r.txt), 'at first a plain number', r.txt); ok(r.now.join() == r.a.join() && r.soon.join() == r.a.join(), 'three killed: nothing changes at that moment', r.soon);
ok(r.mid[0] == r.n - 3 && r.mid[1] == r.n && /^Roughly \d+ to \d+ still/.test(r.midTxt), 'some seconds later it is only rough', r.midTxt); ok(r.done[0].join() == [r.n - 3, r.n - 3].join() && r.done[1] <= 31 && r.done[1] > 12 && /^\d+ still/.test(r.end[1]), 'within half a minute one plain number again', r.end);
ok(r.hurt[0] > 15 && r.hurt[1].join() == r.end[0].join(), 'somebody badly hurt who lives makes it rough too, and then it is as before', r.hurt); ok(r.out[1] == r.n - 4, 'who gets out is no secret', r.out);
console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);

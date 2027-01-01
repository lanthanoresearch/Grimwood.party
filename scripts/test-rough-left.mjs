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
ok(r.mid[0] == r.n - 3 && r.mid[1] == r.n && /^\x01\d+,\d+,\d+,[\d.]+,\d+\x01 still/.test(r.midTxt), 'some seconds later it cannot make up its mind', r.midTxt); ok(r.done[0].join() == [r.n - 3, r.n - 3].join() && r.done[1] <= 31 && r.done[1] > 12 && /^\d+ still/.test(r.end[1]), 'within half a minute one plain number again', r.end);
ok(r.hurt[0] > 15 && r.hurt[1].join() == r.end[0].join(), 'somebody badly hurt who lives makes it rough too, and then it is as before', r.hurt); ok(r.out[1] == r.n - 4, 'who gets out is no secret', r.out);
/* the number that glitches (483): every one it could be comes up, never another, and it settles on the right one */
const q = await J(`(()=>{let o;for(let tr=0;tr<6;tr++){G.t+=900;for(const h of hunters()){h.life=100;h.state='idle';h.out=false}ROUGH.key=null;roughTick();const H=hunters().filter(h=>h!==G.me&&alive(h)),n=ROUGH.P.size;H.slice(0,3).forEach(h=>{h.life=0;h.state='dead'});
 const seen=[],U=[];let bad=0,ch=[0,0],last=0,c=0;while(c++<3000){G.t+=1/60;roughTick();const t=roughTxt(99,'left'),m=/^\\x01(\\d+),(\\d+),(\\d+),([\\d.]+)/.exec(t);if(!m){if(seen.length&&G.t>o0())break;continue}const[,v,a,b,u]=m.map(Number);if(v<a||v>b)bad++;if(!seen.includes(v))seen.push(v);U.push(u);if(v!=last){ch[u<.5?0:1]++;last=v}}
 function o0(){return 0}o={n,seen:seen.sort((a,b)=>a-b),bad,ch,u0:U[0],u1:U[U.length-1],end:roughTxt(99,'left'),len:U.length/60};if(seen.length>3)break}return o})()`);
ok(q.seen.length > 3 && !q.bad, 'it glitches between all it could be, and no other', q); ok(q.u0 < .1 && q.u1 > .8 && q.end == q.n - 3 + ' left', 'gets clearer, and stays on the right one', q.end);
/* the people get the same one, and are sure sooner (484) */
const t = await J(`(()=>{const run=()=>{let m=0;for(let i=0;i<12;i++){G.t+=900;for(const h of hunters()){h.life=100;h.state='idle';h.out=false}ROUGH.key=null;roughTick();const h=hunters().find(h=>h!==G.me&&alive(h)),n=ROUGH.P.size;const t0=G.t;h.life=0;h.state='dead';let c=0,g=0;while(c++<400){G.t+=.1;roughTick();const s=roughTxt(99,'left');if(s[0]=='\\x01')g=1;if(!s.startsWith('\\x01')&&parseInt(s)==n-1)break}m=max(m,G.t-t0);if(!g)m=999}return m};
 const mon=run(),was=G.me;const H=hunters().find(h=>alive(h)&&h!==was);G.me=H;H.life=100;const own=(()=>{const hs=hunters;let m=0;for(let i=0;i<12;i++){G.t+=900;for(const h of hs()){h.life=100;h.state='idle';h.out=false}ROUGH.key=null;roughTick();const h=hs().find(h=>h!==G.me),n=ROUGH.P.size,t0=G.t;h.life=0;h.state='dead';let c=0,g=0;while(c++<400){G.t+=.1;roughTick();const s=roughTxt(99,'left');if(s[0]=='\\x01')g=1;if(s[0]!='\\x01'&&parseInt(s)==n-1)break}m=max(m,G.t-t0);if(!g)m=999}return m})();G.me=was;return{mon,own}})()`);
ok(t.mon <= 28.3 && t.mon > 14, 'a monster is sure within half a minute', t.mon); ok(t.own <= 11.5 && t.own > 4, 'the people within about 11 seconds, and it glitches for them too', t.own);
console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); process.exit(bad ? 1 : 0);

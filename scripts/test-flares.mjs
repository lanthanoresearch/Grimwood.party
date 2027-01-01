// Escape: the host chooses how far away the flares are (setup.flares, 55b-mode-rules). In Node, without a browser:
// - over 12 seeds on every land, each choice gives a clearly longer walk from where people start than the one before,
//   measured along a way on foot (a search over the ground: round deep water, walls and drops, over bridges and fords);
// - every place is on dry, level, open ground and can be reached on foot;
// - a game from before the choice existed gets the very spot it always had; public games keep the normal distance;
// - the choice is in the saved setup, in what guests are sent and in the night, and a new host keeps it;
// - somebody who only walks and jogs gets to the farthest ones, and out.
// Usage: node scripts/test-flares.mjs [seeds=12]
import {nodeWorld} from './lib-node-world.mjs';
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what, got) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (got !== undefined ? '   (' + got + ')' : '')); if (!c) fails++ };
const NS = +(process.argv[2] || 12), W = nodeWorld(), E = W.ev;
E(`gl=document;
/* the ground at a point for somebody on foot: its height, or null where they cannot stand (deeper than the hips, a building) */
window.__gr=(x,z)=>{const h=surf(x,z,terrainH(x,z)+1.2),L=waterAt(x,z);if(L!=null&&L-h>.85)return null;if(rimDist(x,z)>-12)return null;const s=structAt(x,z);if(s&&HOUSE[s.t])return null;return h};
/* the shortest way on foot, on a grid of 4 m (A star): its length in metres, 0 when there is none */
window.__walk=(x1,z1)=>{const C=4,K=(i,j)=>(i+400)*1000+j+400,g=new Map(),H=new Map(),hy=(i,j)=>{const k=K(i,j);let v=H.get(k);if(v===undefined){v=__gr(i*C,j*C);H.set(k,v)}return v},ti=Math.round(x1/C),tj=Math.round(z1/C),B=[];
 const put=(f,i,j,d)=>{let n=B.length;B.push([f,i,j,d]);while(n){const p=n-1>>1;if(B[p][0]<=B[n][0])break;[B[p],B[n]]=[B[n],B[p]];n=p}},pop=()=>{const r=B[0],l=B.pop();if(B.length){B[0]=l;let n=0;for(;;){let c=2*n+1;if(c>=B.length)break;if(c+1<B.length&&B[c+1][0]<B[c][0])c++;if(B[n][0]<=B[c][0])break;[B[c],B[n]]=[B[n],B[c]];n=c}}return r};
 const e=(i,j)=>hypot(i-ti,j-tj);g.set(K(0,0),0);put(e(0,0),0,0,0);let n=0;while(B.length&&n++<2e5){const[,i,j,d]=pop();if(i==ti&&j==tj)return d*C;if(d>g.get(K(i,j)))continue;const h=hy(i,j);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const l=hypot(a,b),y=hy(i+a,j+b);if(y==null||h!=null&&abs(y-h)>l*C*.9||__gr((i+a/2)*C,(j+b/2)*C)==null)continue;const q=d+l,k=K(i+a,j+b);if(q<(g.get(k)??1e9)){g.set(k,q);put(q+e(i+a,j+b),i+a,j+b,q)}}}return 0};0`);
const LN = JSON.parse(E('JSON.stringify(Object.values(FLARES).map(f=>f[0]))')), all = [[], [], [], []];
let old = 0, bad = [], n = 0;
for (let land = 0; land < 5; land++) {
  const D = [[], [], [], []];
  for (let s = 0; s < NS; s++) {
    const seed = 'FL' + land + s;
    const r = JSON.parse(E(`(()=>{const o={...SET_DEF.opt,map:${land}};loadWorld('${seed}',o);const S=f=>({seed:'${seed}',mode:'reach',opt:o,len:0,ents:[],...f}),at=f=>modePlan(S(f)).S[0].T[0].p,was=(()=>{const id=rng(codeSeed('${seed}plan'));return openFar(id,400)})();
      return JSON.stringify({old:at({}).join()==was.join()&&at({flares:2}).join()==was.join()&&at({flares:'x'}).join()==was.join(),L:[1,2,3,4].map(f=>{const p=at({flares:f});return{p,r:hypot(p[0],p[2]),w:__walk(p[0],p[2]),ok:spotOK(p[0],p[2])&&waterAt(p[0],p[2])==null&&abs(p[1]-terrainH(p[0],p[2]))<.01&&rimDist(p[0],p[2])<-60&&!structAt(p[0],p[2])}})})})()`));
    old += r.old; n++;
    r.L.forEach((q, i) => { D[i].push(q.w); all[i].push(q.w); if (!q.ok || !q.w) bad.push(`${seed} ${LN[i]} ${q.p.map(Math.round)} ${q.w ? 'spot' : 'no way'}`) });
  }
  console.log('     ' + E(`MAP_TYPES[${land}][0]`) + ', metres to walk: ' + D.map((L, i) => LN[i] + ' ' + Math.round(Math.min(...L)) + '-' + Math.round(Math.max(...L))).join(', '));
}
ok(!bad.length, `all ${n * 4} places stand on dry open ground and can be walked to`, bad.slice(0, 6).join('; ') || undefined);
ok(old == n, 'a game without the choice, or with nonsense in it, has the very spot it always had; so has Normal', old + ' of ' + n);
const mid = L => [...L].sort((a, b) => a - b)[L.length >> 1], lo = (L, q) => [...L].sort((a, b) => a - b)[Math.floor(L.length * q)];
for (let i = 1; i < 4; i++) ok(mid(all[i]) > mid(all[i - 1]) + 180 && lo(all[i], .05) > lo(all[i - 1], .9), `${LN[i]} is clearly further than ${LN[i - 1]}`, Math.round(mid(all[i - 1])) + ' m, then ' + Math.round(mid(all[i])) + ' m');

/* ---------- the setup ---------- */
const g = await bootNode({role: 'h', seed: 5}), F = g.ev, J = s => JSON.parse(F(`JSON.stringify(${s})`));
ok(F(`MODES.reach.own`) == 'flares' && F(`setFlares({})`) == 2 && F(`setFlares({flares:9})`) == 2 && F('SET_DEF.flares') == 2, 'the choice belongs to Escape; missing or nonsense is Normal');
ok(F(`SET.mode='reach';SET.flares=4;lobCfg().flares`) == 4 && F('castNight().setup.flares') == 4, 'guests are sent it with the setup, and the night has it');
ok(F(`PRESET_KEYS.includes('flares')&&presetOf().flares`) == 4 && F(`presetSum(presetOf())`).includes('flares very far'), 'saved setups keep it and say it', F('presetSum(presetOf())'));
ok(F(`pubOn(3);SET.flares`) == 2, 'public games keep the normal distance');
ok(F(`ownTxt({mode:'reach'})+'|'+ownTxt({mode:'reach',flares:1})+'|'+ownTxt({mode:'classic',flares:4,last:1})`) == '|flares near|last one wins', 'in a few words, and only in Escape');

/* ---------- a night with the farthest: an AI hunter left alone gets there and out ---------- */
F(`pubOff();paused=false;G.phase='menu';LB.solo=false;SET.soloWho='ai';hostGame(1);Object.assign(SET,{mode:'reach',flares:4,max:4,mon:1,wake:0});startNight();for(let i=0;i<60&&G.phase!='play';i++){G.ct=CUTL;T0+=.05;logic(.05)}for(const m of monsters()){m.ai=null;m.pos=[-m.pos[0]*2,m.pos[1],-m.pos[2]*2]}0`);
/* (with a real player in the woods they wait near the flares for them: 55i-help. Nobody real left: they go by themselves, once they have found them) */
const far = F('dist2(curStage().T[0].p,G.me.pos)'); F(`G.me.life=0;setState(G.me,'dead');0`); let t = 0, out = 0; for (; t < 1500 && !out; t += 10) { F(`for(let i=0;i<200&&!G.winner;i++){T0+=.05;logic(.05)}0`); out = F(`hunters().filter(h=>h.out).length`) }
ok(far > 850 && out, `flares ${Math.round(far)} m away: the first one is out after ${t} s, and the night has no end that comes before (${F('G.inf') ? 'no length' : F('G.len') + ' s'})`);
console.log(fails ? fails + ' FAILED' : 'flares ok');
process.exit(fails ? 1 : 0);

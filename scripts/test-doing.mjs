// Everything people do with their hands (docs/work/doing-things.md; src/js/11d-doing.js), in Node, no browser. Each action is walked through
// from the first moment until they stand again, and looked at every step: the hands are where the work is, no joint jumps from one step to the
// next, limbs keep their length, nobody sinks into the ground, the eyes are not in their own chest; then broken off halfway; and then the same
// with a tall and a small person, on a slope, crouched, with one arm, with a torch, at 20 steps a second, and on another player's page.
// part=cut: in the middle of each a new host takes over, the rig is made anew, they die, are knocked over, or the one they help dies.
// Usage: node scripts/test-doing.mjs [only=decoy,fire] [part=walk|bodies|odd|peer|cut]   (part: split for a slow machine) [v=1]
import {bootNode} from './lib-node-game.mjs';
import {NAMES, prepare} from './lib-doing.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', NAMES.join(',')).split(','), part = arg('part', 'all'), V = +arg('v', 0);
let bad = 0, n = 0; const ok = (t, c, x = '') => { n++; if (!c) bad++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t + (x === '' ? '' : '   ' + x)) };
const T = await bootNode({role: 'h', seed: 11, pre: 'SET.max=3;SET.mon=1'}), {E} = T; await prepare(T);
/* one action from start to end. stop: break off at this share of the way. Returns the worst of everything seen */
await E(`{const JS=['pel','che','hea','shL','shR','elL','elR','wrL','wrR','haL','haR','knL','knR','anL','anR'];
 DG.watch=(name,o={})=>{const dt=o.dt||1/60;DG.start(name,o);const h=G.me,R={what:name,seen:0,reach:0,rj:'',acc:0,aj:'',vel:0,vj:'',len:0,low:9,eye:9,far:0,n:0,late:0};let P0=null,V0=null,after=0,L0=null;
  for(let i=0;i<60/dt&&after<1.6;i++){const u=DG.u(),cut=o.stop!=null&&(R.cut||u>=o.stop&&u<2);if(cut)R.cut=1;DG.step(dt,cut);if(o.cl)DG.peer(dt);const e=o.cl?DG.pe:h,W=e.rig.w,D=e.rig.DO;if(!W||!W.haL)continue;
   const base=name=='sit'?[0,0,0]:e.pos,P={};for(const j of JS)P[j]=sub(W[j],base);const D1=D&&D.k,b=DG.busy();if(b)R.seen=1;if(DG.end||cut)after+=dt;
   if(D&&D.on&&D.S)for(let q=0;q<2;q++){const H=D.H[q],s=D.S.h&&D.S.h[q];if(!s||!H.p||H.w<.97||D.t<.5&&D.k!='take'||len(H.v)>.5)continue;/* (on the way from one place to the next) */const g=mul(H.p,D.sc),a=H.tip?madd(W['ha'+(q?'R':'L')],W['gr'+(q?'R':'L')],DO_TIP):W['ha'+(q?'R':'L')],d=dist(a,g);R.n++;if(d>.06)R.off=(R.off||0)+1;if(d>R.reach){R.reach=d;R.rj=D.k+(q?'R':'L')+' '+D.u.toFixed(2)}R.sum=(R.sum||0)+d}
   if(P0&&V0&&i>3){for(const j of JS){const v=mul(sub(P[j],P0[j]),1/dt),a=len(sub(v,V0[j]))*dt;if(a>R.acc){R.acc=a;R.aj=j+' '+(D1||'-')+' '+DG.u().toFixed(2)}const l=len(v);if(l>R.vel){R.vel=l;R.vj=j+' '+(D1||'-')+' '+DG.u().toFixed(2)}V0[j]=v}}else if(P0)V0=Object.fromEntries(JS.map(j=>[j,mul(sub(P[j],P0[j]),1/dt)]));P0=P;
   for(const[s1,s2,s3]of[['shL','elL','wrL'],['shR','elR','wrR'],['hiL','knL','anL'],['hiR','knR','anR']])for(const[a,b,L]of[[s1,s2],[s2,s3]]){const r=e.rig.J,k=e.rig.k||1,l=dist(W[a],W[b]),l0=dist(r[a],r[b])*k;R.len=max(R.len,abs(l-l0))}
   for(const j of['haL','haR','knL','knR','anL','anR','elL','elR'])R.low=min(R.low,W[j][1]-terrainH(W[j][0],W[j][2]));
   if(o.fp&&CAMV.eo&&D&&D.w>.3){const eye=add(h.pos,CAMV.eo),c=W.che;/* in front of or above the chest */const v=sub(eye,c),f=m3v(W.Rc||e.rig.P.Rc,[0,0,1]),up=m3v(W.Rc||e.rig.P.Rc,[0,1,0]);R.eye=min(R.eye,max(dot(v,f),dot(v,up)-.12))}
  }
  R.u=DG.u();R.w=(o.cl?DG.pe:h).rig.DO?(o.cl?DG.pe:h).rig.DO.w:0;R.st=h.state;return JSON.stringify(R)};
 /* another player's page: the person rebuilt 15 times a second from what goes over the wire */
 DG.pe=null;DG.pt=0;
 DG.peer=dt=>{const h=G.me;DG.pt-=dt;if(!DG.pe||DG.pid!==DG.n+DG.t0){DG.pid=DG.n+DG.t0;DG.pe=Object.assign(Object.create(null),h,{rig:new Rig(0),real:h});DG.pe.id=h.id;DG.pt=0}
  const p=DG.pe;if(DG.pt<=0){DG.pt=1/15;const w=JSON.parse(JSON.stringify({use:packUse(h),act:packAct(h),useP:h.useP||null,pos:h.pos,vel:h.vel,yaw:h.yaw,look:h.look,pitch:h.pitch,anim:h.anim,brb:h.brb,state:h.state,crouch:h.crouch,nvg:h.nvg,helm:h.helm,fh:h.fh,pk:h.pk,tool:h.tool,lt:h.lt,wt:h.wt,back:h.back,hip:h.hip,seat:h.seat||null}));DG.pw=w;p.use=w.use||null;p.act=w.act||null;for(const k of['useP','state','crouch','nvg','helm','fh','pk','tool','lt','wt','back','hip','anim','brb','seat'])p[k]=w[k];p.vel=w.vel}
  p.pos=[...h.pos];p.yaw=h.yaw;p.look=h.look;p.pitch=h.pitch;p.ground=h.ground;p.life=h.life;p.limb=h.limb;p.wound=h.wound;p.ap=h.ap;refreshHold(p);p.rig.update(p,dt,surf)};
}0`);
const go = (name, o = {}) => E(`DG.watch('${name}',${JSON.stringify(o)})`).then(JSON.parse);
/* what may be: metres. (what is thrown or snapped off is quick on purpose) */
const FAST = {feed: .08, throw: .18, branch: .14, sit: .13, take: .10, takehigh: .10, takebelt: .10, takeback: .10, load: .10, drop: .12, snuff: .09, swapbelt: .09, swapback: .09, give: .09, recv: .09, flare: .09, goggles: .10};
const judge = (t, r, o = {}) => {
  if (!r.seen && o.may) return;   // (not something one hand, or a full one, can do)
  ok(t + ': it happens', r.seen, r.st); if (r.n) ok(t + ': the hands are on it', r.reach < (o.reach || (r.what == 'load' ? .085 : .075)) || (r.off || 0) < r.n * .04 && r.sum / r.n < .03 || o.loose && r.sum / r.n < .07 /* (somebody short, or on a hillside, just gets there); (a moment while they change over) */, `${(r.reach * 100).toFixed(1)} cm (${r.rj}), off it ${Math.round(100 * (r.off || 0) / r.n)} % of the time, ${(100 * r.sum / r.n).toFixed(1)} on average`);
  ok(t + ': nothing jumps', r.acc < Math.max(o.acc || .075, FAST[r.what] || 0), `${(r.acc * 100).toFixed(1)} cm (${r.aj})`);
  ok(t + ': limbs keep their length', r.len < .012, (r.len * 100).toFixed(2) + ' cm'); ok(t + ': nothing sinks into the ground', r.low > (o.may ? -.065 : -.045), (r.low * 100).toFixed(1) + ' cm');
  ok(t + ': stands again', r.w < .02 || r.what == 'tag', 'w ' + r.w.toFixed(2)); if (o.fp) ok(t + ': the eyes are out of the chest', r.eye > .02, (r.eye * 100).toFixed(1) + ' cm');
};
if (part == 'all' || part == 'walk') for (const k of only) { judge(k, await go(k)); const r = await go(k, {fp: 1, pitch: -.6}); judge(k + ', own eyes', r, {fp: 1, reach: .09}); for (const s of [.2, .55, .85]) judge(`${k}, broken off at ${Math.round(s * 100)} %`, await go(k, {stop: s})) }
if (part == 'all' || part == 'bodies') for (const k of only) for (const [t, ap] of [['tall', {h: 1}], ['small', {h: 0}], ['big', {b: 1, sx: 1}]]) judge(k + ', ' + t, await go(k, {ap}), {acc: .09, reach: .085, loose: t == 'small'});
if (part == 'all' || part == 'odd') for (const k of only) for (const [t, o] of [['on a slope', {slope: 1}], ['crouched', {crouch: 1}], ['with one arm', {left: 1}], ['with a torch', {lt: 'torch'}], ['at 20 steps a second', {dt: 1 / 20}]]) judge(k + ', ' + t, await go(k, o), {may: o.left || o.lt, loose: o.slope, acc: o.dt ? .60 : k == 'branch' && o.crouch ? .16 : k == 'swapback' && o.lt ? .125 /* (straight up past the shoulder from down there) */ : .075, reach: o.dt ? .10 /* (a step is 50 ms there: a hand on its way is seen that much behind) */ : .08});
if (part == 'all' || part == 'peer') for (const k of only) judge(k + ', to others', await go(k, {cl: 1}), {reach: .08});
if (part == 'all' || part == 'cut') {
  await E(`DG.fin=()=>{const pr=[];for(const e of G.ents){const W=e.rig.w;for(const j in W)if(Array.isArray(W[j])&&!W[j].every(isFinite))return e.id+' '+j;if(e.state!='dead')heldProps(e,pr);else if(e.bnd)doBands(e,pr)}for(const p of pr)for(const v of[...p.p,...p.q,...(p.s||[])])if(!isFinite(v))return'prop '+p.m;return''};
   DG.cut=(n,how)=>{DG.start(n,{});let i=0,x='';while(DG.u()<.5&&i++<900)DG.step(1/60);const h=G.me;if(how=='host')applyFull(JSON.parse(JSON.stringify(fullState())));else if(how=='rig')h.rig=new Rig(0);else if(how=='dies')killH(h,'bled');else if(how=='falls'||how=='up')fall(h,'trip');else if(DG.f){DG.frz=null;killH(DG.f,'bled')}
    for(let k=0;k<90;k++){if(how=='up'&&k==30)setState(h,'ok');/* (and is up again at once) */DG.raw(1/60,k<60&&how!='up'/* (or they pick up what they dropped) */?1:0);x=x||DG.fin()}const D=h.rig.DO;return JSON.stringify({x,left:h.state=='ok'?h.rig.DO.k&&!h.use?1:0:D?1:0})};0`);
  for (const k of only) for (const how of ['host', 'rig', 'dies', 'falls', 'up', 'partner']) { const n0 = T.errs.length, r = JSON.parse(await E(`DG.cut('${k}','${how}')`)); ok(`${k}, ${how}: nothing breaks`, !r.x && !r.left && T.errs.length == n0, r.x + ' ' + r.left + ' ' + T.errs.slice(n0, n0 + 1).join('').slice(0, 200)) }
  /* what was tied is known to whoever comes in later and to a new host, and stays on the dead */
  for (const [k, who, b] of [['tieleg', 'G.me', 1], ['treatarm', 'DG.f', 3], ['med', 'DG.f', 2]]) { const r = JSON.parse(await E(`(()=>{DG.start('${k}',{});let i=0;while(DG.u()<2&&i++<1500)DG.step(1/60);applyFull(JSON.parse(JSON.stringify(fullState())));for(let j=0;j<5;j++)DG.raw(1/60,0);const e=${who},p=[],q=[];doBands(e,p);killH(e,'bled');for(let j=0;j<30;j++)DG.raw(1/60,0);doBands(e,q);return JSON.stringify([Math.max(...e.bnd||[0]),p.length,q.length])})()`)); ok(`${k}: the band stays, for a newcomer and on the dead`, r[0] == b && r[1] > 7 && r[2] > 7, r.join()) }
}
console.log(bad ? `${bad} of ${n} failed` : `all ${n} passed`); await T.close(); process.exit(bad ? 1 : 0);

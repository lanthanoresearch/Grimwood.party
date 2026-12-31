// What the AI can see (docs/work/ai.md, owner message 71), measured in Node (scripts/lib-node-sim.mjs):
//  1. detection distances: how far off the creature (its own eyes, then its heat sight), a hunter, and a hunter with
//     night-vision goggles notice someone, by the light on them (dark night, clear moon, their own torch, by a lamp),
//     their posture (standing, walking, crouched, lying) and cover (open ground, tall grass)
//  2. hide and seek: one person hiding (still, no light, lying in cover) and the creature that has only its map;
//     hiding must work for a while, and the creature must find them in the end
// Prints tables; exits non-zero when the numbers are out of the expected ranges.
// Usage: node scripts/test-ai-sight.mjs [--only dist|hide] [--seeds n]
import {nodeNight} from './lib-node-sim.mjs';
import {night} from './lib-ai-sample.mjs';

const args = process.argv.slice(2), arg = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1] };
const only = arg('--only'), seeds = +(arg('--seeds') || 6);
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++ };

/* ---------- 1. detection distances ---------- */
if (!only || only == 'dist') {
  const N = nodeNight({role: 'h', pre: 'SET.max=3;SET.mon=1;SET.len=900', seed: 3});
  const E = N.E;
  /* a spot on open ground with tall grass, and one on open ground without, both with long clear sight lines */
  E(`globalThis.__S={
    find(want){for(let k=0;k<4000;k++){const a=random()*TAU,r=40+random()*(WORLD_R-200),x=cos(a)*r,z=sin(a)*r;if(worldAvoid(x,z)||waterAt(x,z)!=null||structNear(x,z,30))continue;const p=[x,terrainH(x,z),z];
      const c=senseCover(p,.45);if(want=='grass'?c<.8:c>.05)continue;if(senseSky(p)<.95)continue;
      /* a direction with a clear line out to 110 m */
      for(let j=0;j<16;j++){const b=j/16*TAU;let ok=1;for(let d=10;d<=110&&ok;d+=10){const q=[x+sin(b)*d,0,z+cos(b)*d];q[1]=terrainH(q[0],q[2]);if(waterAt(q[0],q[2])!=null||!los(add(q,[0,1.6,0]),add(p,[0,.35,0])))ok=0}if(ok)return{p,b}}}return null},
    /* plain clothes: what someone happens to wear changes how warm and how visible they are (39b-gear), and this measures the senses */
    plain:{ol:0,hat:0,f:0,sc:0,sh:0},dress(o){Object.assign(this.t.ap,this.plain,o||{});return heatAllOf(this.t)},
    setup(){const H=hunters();this.t=H[0];this.dress();this.v=H[1];this.m=monsters()[0];for(const e of G.ents){e.ai=null;e.vel=[0,0,0]}for(const h of H)if(h.lt){h.lt.lit=0}G.items=G.items.filter(i=>i.k!='torch'||!i.lit);this.lamp=null},
    put(S,cond,post,who,d){const t=this.t,p=S.p;t.pos=[...p];t.crouch=post=='crouch';t.prone=post=='prone';t.state='ok';t.seat=null;t.vel=post=='walk'?[sin(S.b+1.5)*1.4,0,cos(S.b+1.5)*1.4]:[0,0,0];
      t.lt=cond=='torch'?{k:'torch',lit:1,fuel:200,id:9e5}:null;t.nvg=null;WX.force=cond=='moon'?1:cond=='dark'?0:.3;/* clear, overcast, some moon: 31-weather */
      PLIGHTS.length=this.np;if(cond=='lamp')PLIGHTS.push({x:p[0]+3,y:p[1],z:p[2]+3,k:'lamppost'});
      SENSE.L.clear();
      const V=who=='hunter'||who=='nvg'?this.v:this.m;for(const e of [this.v,this.m])e.pos=[0,-500,0];
      const q=[p[0]+sin(S.b)*d,0,p[2]+cos(S.b)*d];q[1]=terrainH(q[0],q[2]);V.pos=q;V.look=V.yaw=S.b+PI;V.pitch=0;V.crouch=0;
      V.nvg=who=='nvg'?{k:'nvg',id:9e5+1}:null;if(V.mon){V.pow=who=='heat'?1:0;V.eye=V.pow}
      return senseSee(V,t)}};
  __S.np=PLIGHTS.length;0`);
  const spots = {open: E(`__S.find('open')`), grass: E(`__S.find('grass')`)};
  console.log('\n== detection distances (m at which they are noticed within a second or two)');
  if (!spots.open || !spots.grass) { check(false, 'found test spots'); }
  else {
    E(`__S.setup();0`);
    const conds = ['dark', 'moon', 'torch', 'lamp'], posts = ['stand', 'walk', 'crouch', 'prone'], whos = ['monster', 'heat', 'hunter', 'nvg'];
    const R = {};
    for (const who of whos) {
      console.log(`  ${who.padEnd(8)} ` + conds.map(c => posts.map(p => (c + '/' + p).padStart(13)).join('')).join('').slice(0, 0));
      for (const cov of ['open', 'grass']) for (const c of conds) {
        const row = [];
        for (const p of posts) {
          let far = 0;
          for (let d = 2; d <= 120; d += 2) { const v = E(`__S.put(${JSON.stringify(spots[cov])},'${c}','${p}','${who}',${d})`); if (v >= .2) far = d }
          row.push(far); R[`${who}/${cov}/${c}/${p}`] = far;
        }
        console.log(`    ${(cov + ' ' + c).padEnd(12)} ` + posts.map((p, i) => `${p} ${String(row[i]).padStart(3)}`).join('  '));
      }
    }
    const r = k => R[k];
    check(r('hunter/open/dark/stand') <= 12, `a hunter sees a standing person in the dark only close by (${r('hunter/open/dark/stand')} m)`);
    check(r('hunter/open/moon/stand') >= 20 && r('hunter/open/moon/stand') <= 55, `under a clear moon, out to a few dozen metres (${r('hunter/open/moon/stand')} m)`);
    check(r('hunter/open/torch/stand') >= 80, `a torch is seen from far off (${r('hunter/open/torch/stand')} m)`);
    check(r('hunter/open/lamp/stand') >= 40, `someone under a lamp is seen well (${r('hunter/open/lamp/stand')} m)`);
    check(r('monster/grass/moon/prone') <= 6, `lying still in tall grass hides you from its eyes even under the moon (${r('monster/grass/moon/prone')} m)`);
    check(r('monster/open/moon/prone') < r('monster/open/moon/stand') * .6, 'lying down is much harder to see than standing');
    check(r('monster/open/moon/walk') >= r('monster/open/moon/stand'), 'moving is easier to see than keeping still');
    if (process.env.MK == 'p') check(r('heat/open/dark/stand') <= r('monster/open/dark/stand') + 6, `its sight shows sounds: a silent body in the dark is no plainer than to its eyes (${r('heat/open/dark/stand')} m)`);
    else if (process.env.MK == 's') check(R['heat/open/dark/stand'] === R['monster/open/dark/stand'] && r('monster/open/dark/stand') > r('hunter/open/dark/stand'), `it has no other sight, and its own is better than a person's (${r('monster/open/dark/stand')} m in the dark)`);
    else {
      check(r('heat/open/dark/stand') >= 40, `its heat sight finds a warm body in the dark (${r('heat/open/dark/stand')} m)`);
      check(r('heat/grass/dark/prone') < r('heat/open/dark/prone'), 'cover still helps against heat sight');
      /* warm clothes hide body heat: the same person in a wool coat is found from less far */
      const reach = o => { E(`__S.dress(${JSON.stringify(o)})`); let far = 0; for (let d = 2; d <= 120; d += 2) if (E(`__S.put(${JSON.stringify(spots.open)},'dark','stand','heat',${d})`) >= .2) far = d; return far };
      const plain = reach({}), coat = reach({ol: 5}); E('__S.dress();0');
      check(coat < plain && coat > 10, `warm clothes hide some of your heat, not all (${plain} m plain, ${coat} m in a coat)`);
    }
    check(r('nvg/open/dark/stand') > r('hunter/open/dark/stand') * 2, 'night-vision goggles see much further in the dark');
  }
}

/* ---------- 2. hide and seek ---------- */
if (!only || only == 'hide') {
  console.log('\n== hide and seek: one person lying still in cover without a light, the creature knows only its map');
  const found = [];
  for (let s = 0; s < seeds; s++) {
    const g = night({role: 'h', pre: 'SET.max=2;SET.mon=1;SET.opt.hard=1;SET.len=900', me: 'idle', seed: 100 + s});
    /* the hider: somewhere with cover 25-45 m from the creature; the creature has no idea where (its map only) */
    const ok = g.E(`(()=>{const h=G.me,m=monsters()[0];h.ai=null;if(h.lt)h.lt.lit=0;h.lt=null;WX.force=.3;
      for(let k=0;k<3000;k++){const a=random()*TAU,r=60+random()*(WORLD_R-200),x=cos(a)*r,z=sin(a)*r;if(worldAvoid(x,z)||waterAt(x,z)!=null||structNear(x,z,25))continue;const p=[x,terrainH(x,z),z];if(senseCover(p,.45)<.55)continue;
        h.pos=p;h.vel=[0,0,0];h.prone=1;h.crouch=0;const b=random()*TAU,d=25+random()*20;m.pos=[x+sin(b)*d,0,z+cos(b)*d];m.pos[1]=surf(m.pos[0],m.pos[2],500);
        m.ai=mkMonAI(0);m.ai.rest=0;return 1}return 0})()`);
    if (!ok) { console.log('  no spot'); continue }
    /* the hider never moves: hold them prone and still */
    g.E(`readInput=e=>({...IDLE,yaw:e.look,pitch:0,stance:2});0`);
    let t = -1;
    for (let k = 0; k < 600 && t < 0; k++) {
      g.run(1, 2);
      t = g.E(`(()=>{const m=monsters()[0],K=m.ai.know.get(G.me.id);return K&&K.q==2&&G.t-K.t<.5?G.t:-1})()`);
      if (g.E('G.winner||0')) break;
    }
    const st = g.E(`JSON.stringify({d:+dist(monsters()[0].pos,G.me.pos).toFixed(0),mode:monsters()[0].ai.mode})`);
    console.log(`  seed ${100 + s}: ${t < 0 ? 'never found in 600 s' : 'found after ' + t.toFixed(0) + ' s'} ${st}`);
    found.push(t);
  }
  const ok = found.filter(t => t >= 0).sort((a, b) => a - b), med = ok[ok.length >> 1];
  check(found.length && ok.length >= found.length - 1, `the creature finds people who never move (${ok.length}/${found.length})`);
  check(med > 25, `hiding works for a while (median ${med && med.toFixed(0)} s before it finds them)`);
}
console.log(fails ? `\nFAIL: ${fails}` : '\nall sight checks pass');
if (fails) process.exitCode = 1;

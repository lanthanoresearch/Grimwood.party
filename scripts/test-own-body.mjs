// Your own body in first person must never look broken: many states, moments, looks and builds, drawn in Node from the
// skinned body itself (lib-own-body.mjs). Fails when the picture holds the back side of your own skin or clothes, when
// the near plane cuts into the body, when a part of you fills the view ahead, or when looking down shows no body.
// Usage: node scripts/test-own-body.mjs [role=h|m] [only=stand,run] [quick=1] [builds=man,woman] [v=1]
//        raw=1 draws it the old way (the head cut off, nothing closed): the check must fail then.
import {bootOwn} from './lib-own-body.mjs';
import {STATES} from './own-body-states.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), RAW = +arg('raw', 0), V = +arg('v', 0), W = 96, H = 54;
const LOOKS = [[-.05, 0], [-.8, 0], [-1.42, 0], [.5, 0], [-.6, 1], [-.6, -1], [-1.2, .6], [-1.2, -.6]];
const BUILDS = {h: {man: 'sx:0,h:1,b:0', woman: 'sx:1,h:.94,b:0', heavy: 'sx:0,h:1.02,b:1', thin: 'sx:0,h:1.08,b:-1'}, m: {monster: ''}};
/* the other builds: the states where the shape of the body matters most */
const CORE = ['stand', 'run', 'crouch', 'prone', 'crawl', 'down', 'swing-axe', 'reload', 'swim', 'no-left-arm'];
/* which states show your own chest or legs when you look straight down (not: flat on the ground, or thrown about) */
const SEES = {h: ['stand', 'walk', 'run', 'back', 'crouch', 'crouch-walk', 'hurt', 'wade', 'no-left-arm', 'no-right-arm', 'aim-shotgun', 'aim-revolver', 'reload', 'torch'], m: ['stand', 'walk', 'gallop', 'crouch', 'hurt']};
const LIM = {back: .003, near: .004, ahead: .3, min: .07};
let n = 0; const bad = [];
for (const R of arg('role', '') ? [arg('role', '')] : ['h', 'm']) {
  const g = await bootOwn({role: R});
  const bs = Object.keys(BUILDS[R]).filter(b => !arg('builds', '') || arg('builds', '').split(',').includes(b));
  for (const b of bs) {
    if (BUILDS[R][b]) g.E(`G.me.ap={...G.me.ap,${BUILDS[R][b]}};0`);
    for (const s of STATES[R]) {
      if (ONLY.length ? !ONLY.includes(s.n) : b != bs[0] && !CORE.includes(s.n)) continue;
      if (+arg('quick', 0) && !CORE.includes(s.n)) continue;
      for (const [pitch, side] of LOOKS) {
        if (s.lock && side) continue;   /* the view is the head's own there: looking aside changes nothing */
        g.reset(s.held || null, s.held == 'torch' ? 'lt' : 'tool'); g.run(`IN.pitch=${pitch};${s.go || ''}`);
        const at = s.at || [s.f || 16]; let i = 0;
        for (const x of at) {
          for (; i < x; i++) { if (s.each) g.run(s.each); if (!s.lock) g.run(`IN.pitch=${pitch};IN.yaw=wrapA(${s.turn ?? 0}+${side}*1.5)`); g.frame(1, W / H) }
          const p = g.look({W, H, lod: 1, raw: RAW}), why = [];
          if (p.back > LIM.back) why.push(`back faces ${(p.back * 100).toFixed(1)}%`);
          if (p.near > LIM.near) why.push(`cut by the near plane ${(p.near * 100).toFixed(1)}%`);
          if (p.min < LIM.min) why.push(`only ${(p.min * 100).toFixed(1)} cm away`);
          if (pitch == -.05 && !s.lock && p.own > LIM.ahead) why.push(`fills ${(p.own * 100).toFixed(0)}% of the view ahead`);
          if (pitch == -1.42 && SEES[R].includes(s.n) && p.own < .03) why.push(`no body in view looking down (${(p.own * 100).toFixed(1)}%)`);
          n++; const at_ = `${b} ${s.n} look ${pitch}/${side} frame ${x}`;
          if (why.length) { bad.push(at_); console.log('FAIL ' + at_ + ': ' + why.join(', ')) }
          else if (V) console.log(`ok ${at_} own ${(p.own * 100).toFixed(0)}% closest ${p.min.toFixed(2)}`);
        }
      }
    }
  }
  await g.close();
}
console.log(bad.length ? `own body: ${bad.length} of ${n} views broken` : `own body ok (${n} views)`);
process.exit(bad.length ? 1 : 0);

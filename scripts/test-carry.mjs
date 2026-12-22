// Carrying what you hold low, medium or high (48b-carry), in Node without a browser:
// - poses: every kind of thing at every height, standing and walking, from outside and in first person, on the game's own
//   body mesh: nothing goes through the body, the holding palm and the second palm are on the handle, no end is in the
//   ground; from height to height it moves smoothly; crouched and on a slope too;
// - the three heights really differ, nothing hangs in the middle of your own view;
// - the control: keys, the wheel, the controller, the touch button; one thing in hand and two; how it is remembered;
// - everyone else sees it (snapshot there and back), AI people keep their own way.
// Pictures of the same: probe-carry.mjs. Usage: node scripts/test-carry.mjs [only=pose,ctl,net] [kinds=axe,rifle] [verbose=1]
import {bootNode} from './lib-node-game.mjs';
import {loadBody, fit, placeItem, sub, dot, cross, norm, len, KINDS, ALONE, HOLD, STATE} from './lib-held-view.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const V = arg('verbose', '') == '1', ONLY = arg('only', ''), want = s => !ONLY || ONLY.split(',').includes(s);
let oks = 0, fails = 0; const check = (ok, m) => { if (!ok || V) console.log((ok ? 'ok   ' : 'FAIL ') + m); ok ? oks++ : fails++ };
const g = await bootNode({role: 'h'}); await g.E(ALONE);
const step = (n, inp = '') => g.E(`for(let i=0;i<${n};i++){T0+=1/30;${inp}__aim();logic(1/30)}0`);
const state = async () => JSON.parse(await g.E(STATE));
const LV = ['low', 'medium', 'high'];

if (want('pose')) {
  const body = loadBody(), kinds = arg('kinds', KINDS.join(',')).split(',');
  for (const k of kinds) for (const fp of [0, 1]) {
    const ax = [], top = [];
    for (const lv of [0, 1, 2]) {
      await g.E(HOLD(k, lv, {fp})); await step(30);
      const m = {deep: 0, at: '', right: 0, off: 0, tip: 9, mid: 0};
      /* standing, then a walk (three moments of the stride) */
      for (let q = 0; q < 4; q++) {
        if (q) await step(9, 'IN.d.fwd=1;');
        const st = await state(), f = fit(body, st); if (!f) { m.deep = 9; break }
        if (f.deep > m.deep) { m.deep = f.deep; m.at = f.at + (q ? ' walking' : '') } m.right = Math.max(m.right, f.right); m.off = Math.max(m.off, f.off); m.tip = Math.min(m.tip, f.tip);
        if (!q) {
          const it = placeItem(st.its[0]), a = it.w.reduce((x, p) => p[1] > x ? p[1] : x, -9) - st.pos[1]; top.push(a); ax.push(sub(st.J.haR, st.J.che));
          if (fp) { const e = [st.J.hea[0] + .08 * Math.sin(st.yaw), st.J.hea[1] + .1, st.J.hea[2] + .08 * Math.cos(st.yaw)], F = [Math.sin(st.yaw), 0, Math.cos(st.yaw)], R = norm(cross(F, [0, 1, 0])); m.mid = it.w.filter(p => { const d = sub(p, e), z = dot(d, F); return z > .1 && Math.abs(dot(d, R)) / z < .35 && Math.abs(d[1]) / z < .3 }).length / it.w.length }
        }
      }
      const n = `${k} ${LV[lv]}${fp ? ' (first person)' : ''}`;
      check(m.deep < .04, `${n}: clear of the body (${(m.deep * 100).toFixed(1)} cm in at ${m.at || 'nowhere'})`);
      check(m.right < .03, `${n}: in the palm (${(m.right * 100).toFixed(1)} cm)`);
      check(m.off < .055, `${n}: second palm on it (${(m.off * 100).toFixed(1)} cm)`);
      check(m.tip > .015, `${n}: clear of the ground (${m.tip.toFixed(2)} m)`);
      if (fp) check(m.mid < .05, `${n}: the middle of your view is free (${(m.mid * 100).toFixed(0)}%)`);
    }
    check(top[2] > top[0] + (k == 'tq' || k == 'rock' ? .25 : .3) && len(sub(ax[0], ax[1])) > .07 && len(sub(ax[1], ax[2])) > .07, `${k}${fp ? ' (first person)' : ''}: three different heights (top of it ${top.map(x => x.toFixed(2))} m)`);
  }
  /* from height to height it glides: no frame moves the hand further than a quick arm would; low and high, crouched */
  for (const k of ['rifle', 'axe', 'knife', 'fork'].filter(k => kinds.includes(k))) {
    await g.E(HOLD(k, 0)); await step(30); let last = null, big = 0, n = 0, lastL = null, bigL = 0;
    for (const lv of [1, 2, 0]) { await g.E(`CQ.lv['${k}']=${lv};0`); for (let i = 0; i < 24; i++) { await step(1); const J = (await state()).J, p = sub(J.haR, J.che), l = sub(J.haL, J.che); if (last) { big = Math.max(big, len(sub(p, last))); bigL = Math.max(bigL, len(sub(l, lastL))) } last = p; lastL = l; n++ } }
    check(big < .16 && bigL < .2, `${k}: glides from height to height (at most ${(big * 100).toFixed(0)} and ${(bigL * 100).toFixed(0)} cm a frame)`);
    for (const lv of [0, 1, 2]) { await g.E(HOLD(k, lv, {crouch: 1})); await step(40); const f = fit(body, await state()); check(f.tip > .01 && f.deep < .05 && f.off < .06, `${k} ${LV[lv]}, crouched: clear of the ground and the body (${f.tip.toFixed(2)} m, ${(f.deep * 100).toFixed(1)} cm at ${f.at})`) }
  }
  /* a gun comes up onto the aim from every height, both hands on it, and goes back where it was */
  for (const k of ['rifle', 'revolver'].filter(k => kinds.includes(k))) for (const lv of [0, 1, 2]) {
    await g.E(HOLD(k, lv, {ammo: 1})); await step(30); const a = (await state()).J; await step(15, 'IN.rmb=1;'); const s = await state(), f = fit(body, s), it = placeItem(s.its[0]);
    const d = norm(sub(it.w.reduce((x, p) => len(sub(p, s.J.haR)) > len(sub(x, s.J.haR)) ? p : x, s.J.haR), s.J.haR)); await g.E('IN.rmb=0;0'); await step(40); const b = (await state()).J;
    check(Math.abs(d[1]) < .35 && f.off < .06 && !(s.free > .5), `${k} from ${LV[lv]}: up on the aim with both hands (${d[1].toFixed(2)}, ${(f.off * 100).toFixed(1)} cm)`);
    check(len(sub(sub(a.haR, a.che), sub(b.haR, b.che))) < .06, `${k} from ${LV[lv]}: goes back to where it was`);
  }
  /* a light in one hand, a weapon in the other: both move on their own */
  await g.E(HOLD('hatchet', 2, {light: 'torch', ltLv: 0})); await step(40); let s = await state(); const lh = s.hold[0] && s.hold[0].r == 'light' ? 'haL' : 'haR', th = lh == 'haL' ? 'haR' : 'haL';
  check(s.J[th][1] > s.J[lh][1] + .4, `hatchet high with the torch low (${(s.J[th][1] - s.pos[1]).toFixed(2)}, ${(s.J[lh][1] - s.pos[1]).toFixed(2)} m)`);
  const fl = []; for (const lv of [0, 1, 2]) { await g.E(HOLD('', 0, {light: 'flash', ltLv: lv})); await step(40); s = await state(); fl.push(s.J[lh][1] - s.pos[1]) }
  check(fl[1] > fl[0] + .1 && fl[2] > fl[1] + .2, `flashlight: hip, chest, beside the head (${fl.map(x => x.toFixed(2))} m)`);
}

if (want('ctl')) {
  const lv = k => g.E(`carryLevel('${k}')`), kb = (t, on) => g.E(`bindTok('kb','${t}',${on});0`), pad = (t, on) => g.E(`bindTok('pad','${t}',${on});0`);
  const tap = async (f, t) => { await f(t, 1); await step(1); await f(t, 0); await step(1) };
  /* a hold: the clock of the control is moved on */
  const hold = async (f, t, n = 1) => { await f(t, 1); for (let i = 0; i < n; i++) { await g.E(`CQ.down&&(CQ.down.t-=900);0`); await step(1) } await f(t, 0); await step(1) };
  const seq = async (k, f, n) => { const o = []; for (let i = 0; i < n; i++) { await f(); o.push(await lv(k)) } return o.join() };
  await g.E(`S.torch='side';0`);
  for (const [n, f, t] of [['T', kb, 'KeyT'], ['D-pad right', pad, 'b15']]) {
    await g.E(HOLD('axe', 1)); check(await seq('axe', () => tap(f, t), 3) == '2,0,1', `${n} steps an axe up and round`);
    await g.E(HOLD('', 1, {light: 'torch', ltLv: 1})); check(await seq('torch', () => tap(f, t), 3) == '2,0,1', `${n} steps a torch, as before`);
    await g.E(HOLD('hatchet', 1, {light: 'torch', ltLv: 1})); await tap(f, t); check(await lv('torch') == 2 && await lv('hatchet') == 1, `${n} with both hands full: a tap moves the light`);
    await hold(f, t); check(await lv('torch') == 2 && await lv('hatchet') == 2, `${n} held: moves the weapon, not the light`);
    await hold(f, t, 2); check(await lv('hatchet') == 1 && await lv('torch') == 2, `${n} held on: goes on stepping the weapon`);
  }
  await g.E(HOLD('rifle', 1)); check(await seq('rifle', () => tap(kb, 'WU'), 2) == '2,2' && await seq('rifle', () => tap(kb, 'WD'), 3) == '1,0,0', 'the wheel steps a rifle up and down and stops at the ends');
  await g.E(HOLD('hatchet', 1, {light: 'torch', ltLv: 1})); await tap(kb, 'WU'); check(await lv('torch') == 2 && await lv('hatchet') == 1, 'the wheel moves the light');
  await kb('KeyT', 1); await tap(kb, 'WD'); await tap(kb, 'WD'); const w0 = await lv('hatchet'); await tap(kb, 'WU'); await tap(kb, 'WU'); await kb('KeyT', 0); check(w0 == 0 && await lv('hatchet') == 2 && await lv('torch') == 2, 'the wheel with T held moves the weapon, both ways');
  await kb('KeyT', 1); await g.E('bindFree();0'); await step(2); check(await lv('torch') == 2 && await lv('hatchet') == 2, 'the window losing focus while T is down moves nothing');
  /* remembered for each kind, for the night; the setting is where it starts */
  await g.E(HOLD('axe', 1)); await tap(kb, 'KeyT'); await g.E(`G.me.tool={id:G.nid++,k:'knife'};refreshHold(G.me);0`); await step(2); await tap(kb, 'WD'); await g.E(`G.me.tool={id:G.nid++,k:'axe'};refreshHold(G.me);0`); await step(2);
  check(await lv('axe') == 2 && await lv('knife') == 0 && await lv('pan') == 1, 'each kind keeps its own height'); check(await g.E('G.me.cw') == 2, 'the host has it');
  await g.E(`S.torch='low';carryReset();0`); check(await lv('axe') == 0 && await lv('torch') == 0, 'the setting is where everything starts'); await g.E(`S.torch='side';carryReset();0`);
  await g.E(`CQ.lv.axe=2;CQ.key='another night';0`); check(await lv('axe') == 1, 'a new night starts from the setting again');
  /* empty hands, a creature: nothing to move */
  await g.E(HOLD('', 1)); await tap(kb, 'KeyT'); check(await g.E('JSON.stringify(CQ.lv)') == '{}', 'empty hands: nothing happens');
  /* the touch button: tap, swipe, rest on it for the weapon */
  await g.E(`(()=>{const H={};window.__tm=null;const s0=setTimeout;setTimeout=f=>{window.__tm=f;return 1};
   window.__b={classList:{s:new Set(),add(x){this.s.add(x)},remove(x){this.s.delete(x)},contains(x){return this.s.has(x)},toggle(){}},addEventListener:(n,f)=>H[n]=f,dataset:{},style:{setProperty(){}},setAttribute(){},hidden:true};carryTouchBtn(__b);
   window.__touch=(y1,rest)=>{H.pointerdown({clientY:100});if(rest&&__tm)__tm();const a=__b.classList.contains('alt');H.pointerup({clientY:y1});return a?1:0};return 0})()`);
  const touch = (y, r) => g.E(`__touch(${y},${r ? 1 : 0})`);
  await g.E(HOLD('bat', 1)); check(await seq('bat', () => touch(100), 3) == '2,0,1' && await seq('bat', () => touch(40), 2) == '2,2' && await seq('bat', () => touch(160), 3) == '1,0,0', 'touch: tap steps up and round, a swipe up or down');
  await g.E(HOLD('hatchet', 1, {light: 'torch', ltLv: 1})); await touch(100); check(await lv('torch') == 2 && await lv('hatchet') == 1, 'touch, both hands full: a tap moves the light');
  check(await touch(160, 1) == 1 && await lv('hatchet') == 0 && await lv('torch') == 2, 'touch: resting on the button moves the weapon');
  const hud = async s => { await g.E(HOLD(...s)); await g.E('carryTouchHud(__b,G.me);0'); return g.E(`__b.hidden?'-':__b.dataset.ic`) };
  check([await hud(['', 1]), await hud(['', 1, {light: 'torch'}]), await hud(['', 1, {light: 'flash'}]), await hud(['axe', 1]), await hud(['revolver', 1])].join() == '-,torchlv,flashlv,carrylv,carrylv', 'touch: the button is there for whatever you hold, and says what');
  /* swings, throws and shots are theirs, whatever the height; a raised weapon comes down a touch sooner */
  const sw = []; for (const l of [0, 1, 2]) { await g.E(HOLD('axe', l)); await step(5); sw.push(await g.E(`(()=>{const m=G.me;m.cd=0;attack(m,{});return m.anim?m.anim.len:0})()`)); await g.E('G.me.anim=null;0') }
  check(sw[0] == sw[1] && sw[2] < sw[1] && sw[2] > sw[1] * .93, `a raised axe comes down a touch sooner (${sw.map(x => x.toFixed(2))} s)`);
}

if (want('net')) {
  await g.E(HOLD('rifle', 2, {light: ''})); await step(3);
  const r = JSON.parse(await g.E(`(()=>{const m=G.me,o=packEnt(m,1),q=JSON.parse(JSON.stringify(o));return JSON.stringify({cw:q.cw,th:q.th,has:'cw' in q})})()`));
  check(r.cw == 2, `the height is in the snapshot (${JSON.stringify(r)})`);
  /* someone else, at a height that came over the net; and an AI person with none of their own */
  const o = JSON.parse(await g.E(`(()=>{const e=G.ents.find(x=>!x.mon&&x!==G.me),R={},o=[];for(const [k,cw] of [['axe',0],['axe',2],['axe',undefined],['knife',undefined]]){e.cw=cw;delete R.cyS;o.push(carryAt(R,e,k,.03))}return JSON.stringify(o)})()`));
  check(o.join() == '0,2,1,0', `others are seen at the height they hold it; AI people carry it the easy way (${o})`);
}
await g.close();
console.log(`${oks} ok, ${fails} failed`); process.exitCode = fails ? 1 : 0;

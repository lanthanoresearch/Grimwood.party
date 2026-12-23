// The words that come up in a night (docs/work/simple-ui.md): one at a time, in one place. Plays the start, a death and
// the end of a night in every mode, as one of the hunted and as the monster, with a clock of its own (a night takes
// seconds), and looks every tenth of a second at what stands on the screen in big letters: the sunset card, the line
// of the night, the words at sunrise. Fails when
//   - two of them are up together,
//   - the same words come twice in a row,
//   - a line has more than 7 words, two sentences or a full stop,
//   - words are taken away before they could be read (under 1.5 s).
// Usage: node scripts/test-announce.mjs [classic,hunt,...] [list]    (after build.mjs)
import {openUI} from './lib-ui.mjs';
const only = (process.argv[2] || '').split(',').filter(x => x && x != 'list'), list = process.argv.includes('list');
/* a clock that stands still until it is moved: performance.now and every setInterval and setTimeout of the page */
const clock = () => {
  const now0 = performance.now.bind(performance), si = setInterval, st = setTimeout, ct = clearTimeout, ci = clearInterval;
  const C = window.__C = {on: 0, t: 0, I: new Map(), O: new Map(), n: 1e6};
  performance.now = () => C.on ? C.t : now0();
  window.setInterval = (f, ms, ...a) => { const id = si((...x) => { if (!C.on) f(...x) }, ms, ...a); C.I.set(id, {f: () => f(...a), ms: ms || 10, at: 0}); return id };
  window.clearInterval = id => { C.I.delete(id); ci(id) };
  window.setTimeout = (f, ms, ...a) => { if (!C.on || typeof f != 'function') return st(f, ms, ...a); const id = ++C.n; C.O.set(id, {f: () => f(...a), at: C.t + (ms || 0)}); return id };
  window.clearTimeout = id => { if (!C.O.delete(id)) ct(id) };
  const ra = requestAnimationFrame; window.requestAnimationFrame = f => C.on ? window.setTimeout(() => f(C.t), 16) : ra(f);
  C.start = () => { C.t = now0(); C.on = 1; for (const i of C.I.values()) i.at = C.t + i.ms };
  C.go = ms => { C.t += ms; for (const i of [...C.I.values()]) if (C.t >= i.at) { i.at = C.t + i.ms; i.f() } for (const [k, o] of [...C.O]) if (C.t >= o.at) { C.O.delete(k); o.f() } };
};
const U = await openUI({init: clock}), {p, E} = U, bad = [];
/* what stands there now: [where, words] */
const SEE = `(()=>{const L=[],v=(id,q)=>{const e=$(id);if(e&&!e.hidden&&(!q||q(e)))L.push([id,(id=='end'?e.innerText.replace(/\\s*\\n+\\s*/g,' / '):[...e.children].map(c=>c.textContent.trim()).filter(Boolean).join(' / ')).trim()])};
  v('mwC',e=>e.classList.contains('on'));v('msg',e=>+e.style.opacity>0&&e.textContent);v('cap',e=>$('capT').textContent&&e.classList.contains('on'));v('end');return L})()`;
await p.evaluate(() => window.__C.start());
for (const mode of ['classic', 'night', 'hunt', 'reach', 'obj', 'roam']) for (const role of ['h', 'm']) {
  if (only.length && !only.includes(mode) || mode == 'roam' && role == 'm') continue;
  const name = mode + (role == 'm' ? ' (monster)' : '');
  try {
    await E(`if(G.phase!='menu'){paused=false;LB.solo=true;Net.kind='off';toMenu()}annClear();window.__L=[];
      SET.role='${role}';SET.soloWho='${role == 'm' ? 'me' : 'ai'}';hostGame(1);SET.mode='${mode}';SET.len=20;SET.wake=0;lobbyUI();$('bGo').click();0`);
    /* dt a step; what is seen goes to a list: [where, words, from, to] */
    const run = (sec, js = '') => p.evaluate(([sec, js, see]) => { const L = window.__E('window.__L'), out = [];
      for (let i = 0; i < sec * 10; i++) { window.__C.go(100); window.__E(`tick(.1);${js}`); const S = window.__E(see), t = window.__C.t / 1000;
        for (const [w, x] of S) { const o = L.findLast(o => o.w == w); if (o && o.x == x && t - o.b < .25) o.b = t; else L.push({w, x, a: t, b: t}) }
        if (S.length > 1 && !S.some(s => s[0] == 'end')) out.push(S.map(s => s.join(': ')).join('  +  ')) }
      return [...new Set(out)] }, [sec, js, SEE]);
    const two = [];
    two.push(...await run(14));
    for (let i = 0; i < 4 && await E(`G.phase`) == 'cut'; i++) two.push(...await run(3));
    if (await E(`G.phase`) != 'play') { bad.push(`${name}: the night did not begin (${await E(`G.phase`)})`); continue }
    if (await E(`!$('how').hidden`)) { await E(`closeHow(0);0`) }
    await E(`paused=false;0`); two.push(...await run(12));
    /* one of them dies */
    await E(`{const h=hunters().find(h=>h!==G.me&&alive(h));h&&killH(h,'claw')}0`); two.push(...await run(5));
    /* the end: dawn; without one, the last one standing, or everyone dead */
    await E(role == 'm' ? `for(const h of hunters())if(alive(h))killH(h,'claw');0` : mode == 'roam' ? '0' : `if(!G.inf)G.t=Math.max(G.t,G.len-1);else for(const h of hunters())if(alive(h)&&('${mode}'!='classic'||h!==G.me))killH(h,'claw');0`); two.push(...await run(mode == 'roam' ? 4 : 26));
    const L = await E(`window.__L`), end = await E(`G.phase`);
    if (list) for (const o of L) console.log(`${name.padEnd(20)} ${(o.b - o.a).toFixed(1).padStart(5)} s  ${o.w.padEnd(4)} ${o.w == 'end' ? o.x.slice(0, 60) : o.x}`);
    for (const t of new Set(two)) bad.push(`${name}: two at once: ${t}`);
    const T = L.filter(o => o.w != 'end');
    T.forEach((o, i) => {
      const [big, small = ''] = o.x.split(' / '), n = T[i + 1];
      if (i && T[i - 1].x == o.x) bad.push(`${name}: twice in a row: ${o.x}`);
      for (const t of [big, small]) if (t.split(/\s+/).length > 7 || /[a-z][.] |\.$/.test(t)) bad.push(`${name}: too long: ${t}`);
      if (o.b - o.a < 1.4 && n && !/ died/.test(o.x) && !/^You wake in/.test(o.x) && n.a - o.b < .3) bad.push(`${name}: gone too soon (${(o.b - o.a).toFixed(1)} s): ${o.x}`);
    });
    if (!T.length) bad.push(`${name}: nothing was said`);
    if (mode != 'roam' && !(mode == 'hunt' && role == 'm') && end == 'play') bad.push(`${name}: the night did not end`);
    console.error(name, end);
  } catch (e) { bad.push(`${name}: ${String(e.message || e).split('\n')[0]}`) }
}
bad.push(...U.errs.map(e => 'page error: ' + e)); await U.close();
if (bad.length) { console.log([...new Set(bad)].join('\n')); console.log(new Set(bad).size + ' to fix'); process.exit(1) }
console.log('announcements ok');

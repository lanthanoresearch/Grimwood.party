// Pictures of everything people do (docs/work/doing-things.md): each action at 0, 25, 50, 75 and 100 percent and while getting up again,
// from outside and through their own eyes, on one sheet per action.
// Usage: node scripts/shots-doing.mjs out=DIR [only=decoy,fire] [view=out|fp|both] [at=0,.25,.5,.75,.97,after] [ap='{"sx":1}'] [lt=torch]
//        [plain=1: in Node, plain colours, quick (lib-draw-node)] [slope=1] [crouch=1] [yaw=2.2] [d=2.6] [w=300 h=340] [night=1] [q=low]
import {mkdirSync} from 'node:fs';
import {NAMES, prepare} from './lib-doing.mjs';
import {execFileSync} from 'node:child_process';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-doing'), only = arg('only', NAMES.join(',')).split(','), view = arg('view', 'both'), W = +arg('w', 330), H = +arg('h', 380), at = arg('at', '0.03,.25,.5,.75,.97,after').split(',');
const SHEET = `
import sys
from PIL import Image,ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[(f,Image.open(f).convert('RGB')) for f in sys.argv[4:]];h=round(I[0][1].height*w/I[0][1].width)
S=Image.new('RGB',((w+4)*c,(h+4)*((len(I)+c-1)//c)));d=ImageDraw.Draw(S)
for k,(f,i) in enumerate(I):
  x,y=k%c*(w+4),k//c*(h+4);S.paste(i.resize((w,h),Image.LANCZOS),(x,y));d.text((x+4,y+4),f.split('/')[-1][:-4],fill=(255,255,0))
S.save(o,quality=88)`;
const plain = +arg('plain', 0), pre = 'SET.max=3;SET.mon=1' + arg('pre', '');
const T = plain ? await (await import('./lib-node-game.mjs')).bootNode({role: 'h', seed: 11, pre}) : await (await import('./lib-gp.mjs')).boot({out, quality: arg('q', 'low'), w: W, h: H, day: false, seed: 11, pre}), {E, p, camAt} = T;
if (plain) { mkdirSync(out, {recursive: true}); T.out = out; T.draw = await (await import('./lib-draw-node.mjs')).drawer(T) }
await prepare(T);
if (!plain) await E(`document.head.append(Object.assign(document.createElement('style'),{textContent:'body>*:not(canvas){visibility:hidden!important}'}));WXN.force={r:0,w:.2,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};window.DAY=${arg('night', '') ? 0 : 1};
 ${arg('night', '') ? '' : `{const f=setEnv;setEnv=(a,b,c)=>{f(a,b,c);env.lightD=norm([.5,.75,.45]);env.lightC=[1.5,1.4,1.25];env.lightI=1;env.amU=[.42,.44,.5];env.amD=[.24,.22,.2];env.ex=1.0;env.fd=.002}}`}0`);
const opt = {ap: JSON.parse(arg('ap', 'null')) || undefined, lt: arg('lt', '') || undefined, slope: +arg('slope', 0), crouch: +arg('crouch', 0), left: +arg('left', 0), pitch: arg('pitch', '') ? +arg('pitch') : undefined, gun: arg('gun', '') || undefined, fap: JSON.parse(arg('fap', 'null')) || undefined};
const yaws = arg('yaw', '1.0,2.5').split(',').map(Number), D = +arg('d', 2.5);
for (const n of only) {
  const files = [], rows = [...(view == 'fp' ? [] : yaws), ...(view == 'out' ? [] : ['fp'])];
  for (const r of rows) {
    let s = ''; try { s = await E(`DG.start('${n}',${JSON.stringify({...opt, fp: r == 'fp' ? 1 : 0})})`) } catch (e) { console.log(n, 'could not be set up:', e.message.split('\n')[0]); break }
    if (r === rows[0]) console.log(n, s);
    for (const a of at) {
      const u = await E(a == 'after' ? `{let i=0;while(DG.u()<2&&i++<600)DG.step(1/30);for(let j=0;j<${+arg('aft', 9)};j++)DG.step(1/30)}DG.u()` : `{let i=0;while(DG.u()<${+a}&&i++<600)DG.step(1/30)}DG.u()`);
      const f = `${T.out}/${n}-${r}-${a}.png`, at0 = `add(G.me.pos,[sin(G.me.yaw)*.35,${arg('y', '.75')},cos(G.me.yaw)*.35])`, yw = r == 'fp' ? 0 : +(await E('G.me.yaw')) + r;
      if (plain) {
        const c = JSON.parse(await E(`JSON.stringify(${at0})`)), P = -.22, v = [Math.sin(yw) * Math.cos(P), Math.sin(P), Math.cos(yw) * Math.cos(P)];
        await T.draw.shot(f, r == 'fp' ? {own: 1, w: W, h: H} : {from: c.map((x, i) => x - v[i] * D), at: c, fov: .5, w: W, h: H, cloth: +arg('cloth', 0)});
      } else {
        if (r != 'fp') await camAt(at0, yw, D, .62, -.22); else await E('CAMV.force=null;0');
        await E('tick(.0001);tick(.0001);0'); await p.screenshot({path: f, timeout: 180000});
      }
      files.push(f);
    }
  }
  if (files.length) execFileSync('python3', ['-c', SHEET, `${T.out}/${n}.jpg`, String(at.length), String(+arg('cell', 250)), ...files]);
}
await T.close();

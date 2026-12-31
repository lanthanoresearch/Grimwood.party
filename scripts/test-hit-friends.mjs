/* Hitting your own (owner messages 199, 200, 204, 207 to 209): with every weapon, with friendly fire on and off, on an AI
   teammate and on another player, by the host and by a guest. Nobody may vanish: every number of theirs stays a number,
   nobody jumps, and with friendly fire off nothing at all happens to them. It also checks the view of somebody who comes back from being away. node scripts/test-hit-friends.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
for (const ff of [true, false]) for (const who of ['host', 'guest']) for (const ai of [1, 0]) {
  const out = [], S = nodeSim({seed: 9, land: 1, ai: 1, monsters: 1, hunters: 3, rand: 3}), E = S.ev;
  E(`G.setup.solo=false;G.setup.opt={...G.setup.opt,ff:${ff}};G.t=40;Net.send=()=>{};monAI=()=>{};{const L=hunters(),A=${who == 'host' ? 'G.me' : 'L.find(e=>e!==G.me)'},B=L.find(e=>e!==G.me&&e!==A);
    A.ai=null;if(A!==G.me)A.own='r2';if(!${ai}){B.ai=null;B.own='r3'}for(const e of G.ents)if(e!==A&&e!==B){e.pos=[e.pos[0]+90,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
    const at=[...A.pos],H=globalThis.HF={A,B,L,inp:{},why:'',lp:null,life:0};
    H.arm=k=>{for(const e of [A,B]){e.life=100;e.state='ok';e.st=0;e.anim=null;e.act=null;e.bl=0;e.limb&&e.limb.fill&&e.limb.fill(1);if(e.wounds)e.wounds.length=0;if(e.ai){e.ai.gone=0;e.ai.ga=undefined;e.ai.mad=null;e.ai.wr=null}}A.pos=[...at];const o={id:9001,k,ammo:GUNS[k]?2:0,lit:1,fuel:200};A.tool=A.lt=null;if(k=='flash'||k=='torch')A.lt=o;else if(k)A.tool=o;refreshHold(A);H.why=''};
    H.near=()=>{B.pos=add(A.pos,mul(dirOf(A.look),.9));B.pos[1]=terrainH(B.pos[0],B.pos[2]);B.vel=[0,0,0];H.lp=null;H.life=B.life};
    const f=simStep;simStep=(dt,I)=>{if(A!==G.me)A.vt=G.t-.1;I[A.id]={...IDLE,yaw:A.look,pitch:-.05,...H.inp};if(!B.ai)I[B.id]={...IDLE,yaw:B.look};f(dt,I)};
    H.chk=()=>{for(const e of [A,B]){if(![...e.pos,...e.vel,e.yaw,e.look,e.pitch,e.life].every(x=>x-x===0))H.why=H.why||'place '+(e.ai?'AI':'player');if(e.ai&&e.ai.gone>G.t&&!(e.ai.ga-e.ai.ga===0))H.why=H.why||'runs nowhere';for(const x of e.rig.B)if(x!==x){H.why=H.why||'body';break}}const l=H.lp;if(l&&hypot(B.pos[0]-l[0],B.pos[2]-l[2])>(B.state=='ok'?1.2:2))H.why=H.why||'jump';H.lp=[...B.pos]}}0`);
  for (const k of ['', 'bar', 'axe', 'flash', 'torch', 'shotgun', 'revolver']) {
    try {
      E(`HF.arm('${k}');0`);
      for (let i = 0; i < 3; i++) {
        E(`HF.near();nsHist();HF.inp=${i == 2 ? '{thr:1}' : '{atk:1}'};0`); S.step(1); E('HF.inp={};0');
        for (let q = 0; q < 40; q++) { S.step(1); E('nsHist();HF.chk();0') }
        if (!ff) E("if(!alive(HF.B)||HF.B.life<HF.life-.5)HF.why=HF.why||'hurt';0");
      }
      for (let q = 0; q < 60; q++) { S.step(1); E('HF.chk();0') }
    } catch (x) { E(`HF.why=HF.why||${JSON.stringify(String(x).slice(0, 90))};0`) }
    const w = E('HF.why'); if (w) out.push((k || 'bare hands') + ': ' + w);
  }
  ok(!out.length, `friendly fire ${ff ? 'on' : 'off'}, ${who} hits ${ai ? 'an AI teammate' : 'another player'}${out.length ? ' >> ' + out.join('; ') : ''}`);
}
/* somebody who was away for a moment gets their view back where it was (it crept up into a black sky) */
{ const S = nodeSim({seed: 9, land: 1, ai: 1, monsters: 1, hunters: 3, rand: 3}), E = S.ev;
  const v = E(`(()=>{Net.send=()=>{};const I={...IDLE,yaw:1,pitch:.1};IN.yaw=1;IN.pitch=.1;G.me.away=1;G.me.look=.7;G.me.pitch=1.1;for(let i=0;i<90;i++){I.yaw=IN.yaw;I.pitch=IN.pitch;try{nsSendIn(I,1/60)}catch(e){}}const a=[IN.yaw,IN.pitch];G.me.away=0;return JSON.stringify(a)})()`);
  const [y, p] = JSON.parse(v); ok(Math.abs(p) < .3 && y === y, 'back from away: the view does not creep up (' + v + ')'); }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);

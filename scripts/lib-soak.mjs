// Soaks whole solo nights of the game in Node (scripts/lib-node-sim.mjs: the sim, rigs, ragdolls, water, AI; no
// browser) hunting for exceptions thrown from logic(): in the browser the frame loop asks for the next frame before it
// runs logic() and draw(), so an exception that repeats every frame is a frozen screen (nothing after it runs).
// The harness wraps logic() itself (the game is not changed) and records every exception once, with its stack, the
// frame and game time it first happened, how many frames it happened on and its longest run of frames in a row.
// Scripted chaos on top of the AI: people and monsters handed random input (every key, every stance, every item use),
// dropped into every kind and depth of water, off heights and steep ground, onto trees; monsters latched to trunks,
// set beside people to grab, carry, throw and kill; people knocked down, wounded, limbs broken, killed; items handed out
// and thrown; teammates asked for items; fires lit; people joining and leaving mid-night.
// Usage: const g = soakNight({role:'m', map:2, mon:2, max:8, seed:5}); g.run(120); g.errs() -> [{w,msg,stack,f,t,n,run}]
import {nodeNight} from './lib-node-sim.mjs';
import {bootNode} from './lib-node-game.mjs';

export const CHAOS = String.raw`
globalThis.__SK = {
  E: new Map(), f: 0, F: new Map(), nextC: 0, joins: 0, last: null, chaosOn: 1, log: [],
  rec(e, w) {
    const st = String(e && e.stack || e), top = st.split('\n').slice(1, 3).join(' | ');
    const k = w + ':' + String(e && e.message) + ':' + top;
    let r = this.E.get(k);
    if (!r) { r = {w, msg: String(e && e.message || e), stack: st.split('\n').slice(0, 8).join('\n'), f: this.f, t: +G.t.toFixed(2), n: 0, run: 0, cur: 0, lastF: -9, ctx: this.last}; this.E.set(k, r) }
    r.n++; r.cur = r.lastF == this.f - 1 ? r.cur + 1 : 1; r.lastF = this.f; r.run = max(r.run, r.cur);
  },
  /* places worth dropping someone: water of every kind and depth, steep ground, trees, camps */
  survey() {
    const W = {}, C = [], T = [], K = [];
    for (let x = -WORLD_R; x < WORLD_R; x += 7) for (let z = -WORLD_R; z < WORLD_R; z += 7) {
      if (rimDist(x, z) > -25) continue;
      const q = waterInfo(x, z);
      if (q) { const b = q.kind + (q.d < .5 ? '-shallow' : q.d < 1.4 ? '-mid' : '-deep') + (q.spd > 1.6 ? '-fast' : ''); (W[b] ||= []).length < 60 && W[b].push([x, q.L, z]); continue }
      const s = slopeAt(x, z); if (hypot(s[0], s[1]) > .9 && C.length < 200) C.push([x, terrainH(x, z), z]);
    }
    for (const r of REGL) if (r.t == 'camp') K.push(r);
    this.W = W; this.C = C; this.K = K; this.Wk = Object.keys(W);
    return {water: Object.fromEntries(this.Wk.map(k => [k, W[k].length])), cliffs: C.length, camps: K.length};
  },
  pick: a => a[floor(random() * a.length)],
  put(e, p, dy = 0) { e.pos = [p[0], (dy ? p[1] + dy : surf(p[0], p[2], p[1] + 2)), p[2]]; e.vel = [0, 0, 0]; e.ground = !dy; if (e.state == 'tree') { e.state = 'ok'; e.tree = null } },
  /* random input for one person or monster, every key and stance, held a while */
  fuzz(e, s) {
    if (!(s.dt > G.t)) { s.dt = G.t + .3 + random() * 2; s.a = random() * TAU; s.m = random() < .75 ? random() : 0; s.run = random() < .4; s.st = random() < .2 ? floor(random() * 3) : 0; s.use = random() < .25; s.aim = random() < .15; s.cr = random() < .2 }
    const I = {...IDLE, yaw: e.look + (random() - .5) * .6, pitch: clamp((e.pitch || 0) + (random() - .5) * .3, -1.2, 1.2)};
    I.mx = sin(s.a) * s.m; I.mz = cos(s.a) * s.m; I.fw = s.m; I.sd = 0; I.run = s.run ? 1 : 0;
    for (const k of ['atk', 'thr', 'jump', 'f', 'g', 'x', 'n', 'q', 'roar']) if (random() < .025) I[k] = 1;
    I.use = s.use ? 1 : 0; I.jumpHeld = random() < .1 ? 1 : 0; I.h = random() < .03 ? 1 : 0; I.aim = s.aim ? 1 : 0;
    if (e.mon) { I.crouch = s.cr ? 1 : 0; const D = aimDir(e); I.ao = add(e.pos, [0, 3.2, 0]); I.ad = D; if (random() < .01) I.dodge = dirOf(random() * TAU) }
    else { I.stance = s.st; I.th = floor(random() * 3); I.fp = random() < .5 ? 1 : 0 }
    return I;
  },
  /* the people with a chaos plan this moment get its input instead of their AI */
  inputs() {
    for (const [id, s] of this.F) {
      const e = G.ents.find(x => x.id == id);
      if (!e || !(s.until > G.t)) { if (e && s.ai) e.ai = s.ai; this.F.delete(id); continue }
      if (e === G.me) continue;
      G.rin[id] = this.fuzz(e, s);
    }
  },
  plan(e, secs) { const o = this.F.get(e.id), s = {until: G.t + secs, ai: o ? o.ai : e.ai}; e.ai = null; this.F.set(e.id, s) },
  near(e, R = 6) { return G.ents.filter(o => o !== e && alive(o) && dist(o.pos, e.pos) < R) },
  chaos() {
    if (!this.chaosOn || this.end || G.t < this.nextC) return;
    this.nextC = G.t + .4 + random() * 1.6;
    const L = G.ents.filter(alive), e = this.pick(L.length ? L : G.ents);
    if (!e) return;
    const H = hunters(), M = monsters();
    const acts = [
      ['fuzz', () => { this.plan(e, 2 + random() * 8) }],
      ['water', () => { const k = this.pick(this.Wk || []); if (k) { this.put(e, this.pick(this.W[k]), random() < .4 ? 2 + random() * 6 : 0); return k } }],
      ['cliff', () => { if (this.C && this.C.length) this.put(e, this.pick(this.C), random() < .5 ? 3 + random() * 10 : 0) }],
      ['drop', () => { this.put(e, e.pos, 6 + random() * 22); e.vel = [(random() - .5) * 8, -random() * 4, (random() - .5) * 8] }],
      ['tree', () => { let t = null; treesNear(e.pos[0], e.pos[2], q => { if (q.sp != null && !t) t = q }); if (!t) return; if (e.mon && e.state == 'ok') { const T = trunkOf(t); e.pos = [t.x + 1.2, terrainH(t.x, t.z), t.z]; const f = findTree(e, 2.5); if (f) { latch(e, f); return 'latch' } } else this.put(e, [t.x + .7, 0, t.z]) }],
      ['hurt', () => { if (e.mon) hurtMon(e, 20 + random() * 200, this.pick(H), 'axe'); else blowTo(e, 5 + random() * 60, random() < .5 ? this.pick(M) : null, 'claw') }],
      ['down', () => { if (!e.mon) { if (random() < .5) fall(e, random() < .5 ? 'trip' : 'hit'); else { setState(e, 'down'); e.ground = false } } else { setState(e, 'down') } }],
      ['limb', () => { if (!e.mon) { const i = floor(random() * 4); random() < .5 ? breakLimb(e, i) : wound(e, i) } }],
      ['kill', () => { if (!e.mon && random() < .35) killH(e, this.pick(['claw', 'fell', 'drown', 'shot', 'head', 'half', 'neck', 'bled'])); else if (e.mon && random() < .08) hurtMon(e, e.life + 5, null, 'axe') }],
      ['item', () => { if (e.mon) return; const k = this.pick(['torch', 'flash', 'stick', 'rock', 'bar', 'fork', 'axe', 'revolver', 'shotgun', 'tq', 'nvg', 'helm']);
        const it = {id: G.nid++, k, p: add(e.pos, [0, .1, 0]), yaw: random() * TAU, ...(k == 'revolver' || k == 'shotgun' ? {ammo: 1 + floor(random() * 3)} : {}), ...(k == 'torch' ? {fuel: 300, lit: random() < .5 ? 1 : 0} : {})};
        G.items.push(it); if (canUse(e)) takeItem(e, it); return k }],
      ['throw', () => { if (!e.mon && e.tool && canUse(e)) { throwTool(e) } else if (e.mon) { const i = G.items.find(i => !i.fly && dist(i.p, e.pos) < 20); if (i) { this.put(e, i.p); this.plan(e, 3) } } }],
      ['grab', () => { const m = e.mon ? e : this.pick(M), h = e.mon ? this.pick(H.filter(alive)) : e; if (!m || !h || !alive(m) || !alive(h)) return; const a = random() * TAU; m.pos = [h.pos[0] + sin(a) * 2, 0, h.pos[2] + cos(a) * 2]; m.pos[1] = surf(m.pos[0], m.pos[2], h.pos[1] + 2); m.yaw = m.look = atan2(h.pos[0] - m.pos[0], h.pos[2] - m.pos[2]); if (m.state == 'tree') setState(m, 'ok'); }],
      ['ask', () => { if (e.mon || !alive(e)) return; const o = H.find(h => h !== e && alive(h) && !h.mon); if (!o) return; const a = random() * TAU; this.put(e, [o.pos[0] + sin(a) * 1.2, 0, o.pos[2] + cos(a) * 1.2]); e.look = e.yaw = atan2(o.pos[0] - e.pos[0], o.pos[2] - e.pos[2]); try { const sl = random() < .5 ? 'tool' : 'lt'; if (typeof askStart == 'function' && askable(e, o)) askStart(e, o, sl) } catch (x) { __SK.rec(x, 'chaos-ask') } }],
      ['fire', () => { if (e.mon || !this.K || !this.K.length) return; const r = this.pick(this.K), p = fireP(r); this.put(e, [p[0] + 1.3, 0, p[2]]); if (e.lt) e.lt.lit = 1; this.plan(e, 3) }],
      ['up', () => { if (!e.mon && (e.state == 'down' || e.state == 'crawl')) { this.plan(e, 4) } }],
      ['join', () => { if (this.joins > 6 || G.ents.length >= 12 || G.winner) return; this.joins++; G.pids ||= {}; lateJoin({id: 'late' + this.joins, pid: 'dlate' + this.joins, name: 'Late ' + this.joins, ap: ME.ap}); const n = G.ents[G.ents.length - 1]; if (random() < .6) n.ai = mkHumAI(n.id); return n.id }],
      ['leave', () => { const o = this.pick(G.ents.filter(x => x !== G.me)); if (!o) return; o.own = null; o.away = true; o.left = true; o.ai = o.mon ? mkMonAI(0) : mkHumAI(o.id); return o.id }],
      ['unEnt', () => { const o = this.pick(G.ents.filter(x => x !== G.me && x.late)); if (!o) return; unEnt(o.id); return o.id }],
    ];
    const w = [6, 3, 2, 2, 3, 2, 2, 1.5, 1, 2, 1, 2, 1, 1, 1.5, .5, .5, .3];
    let r = random() * w.reduce((a, b) => a + b, 0), i = 0; while (r > w[i]) r -= w[i++];
    const [name, f] = acts[i];
    this.last = name + ':' + e.id + (e.mon ? 'M' : 'h') + ':' + e.state + '@' + G.t.toFixed(1);
    let out; try { out = f() } catch (x) { this.rec(x, 'chaos-' + name) }
    this.log.push(this.last + (out ? '=' + out : '')); if (this.log.length > 30) this.log.shift();
  },
  /* view modes for the draw: first or third person, the monster's night sight, quality is per night */
  views() {
    if (!(this.vT > G.t)) { this.vT = G.t + 3 + random() * 6; S.fp = random() < .5; const m = G.me; if (m && m.mon && random() < .5) { m.pow = m.pow > 0 ? 0 : 1 } }
  },
  run(secs, dt, dr) {
    let g = 0, lim = round(secs / dt), after = 0;
    while (g++ < lim) {
      this.f++; T0 += dt;
      try { this.chaos(); this.inputs(); if (dr) this.views() } catch (x) { this.rec(x, 'harness') }
      try { logic(dt) } catch (x) { this.rec(x, 'logic') }
      if (dr) try { draw(dt) } catch (x) { this.rec(x, 'draw') }
      (this.ph ||= {})[G.phase] = 1;
      /* the end as the page plays it: the sunrise (it waits 5.5 s of real time in the page, cut short here), then the
         results; drawn too with the draw on. Then the caller starts the next night (again). */
      if (G.winner && !this.end) this.end = {f: 0, w: G.winner};
      if (this.end) {
        const e = this.end; e.f++;
        if (e.f == round(1 / dt)) G.endAt = performance.now() - 6000;
        if (G.phase == 'res') e.r = (e.r || 0) + 1;
        if ((e.r || 0) > 3 / dt || e.f > (dr ? 40 : 4) / dt) { this.end = null; this.ends = (this.ends || 0) + 1; return e.w }
      }
    }
    return 'ok';
  },
  /* the next night, as the results screen's Again would start it */
  again() {
    this.F.clear(); this.joins = 0; this.end = null;
    const r = castNight(); G.pids = r.pids; startMatch(r.setup); paused = false; G.howNext = 0;
    return G.phase;
  },
  out() { return [...this.E.values()].map(({cur, lastF, ...r}) => r) },
};
`;

/* the soak in a game already loaded into E (lib-node-sim's nodeNight, or lib-node-game's bootNode with drawing) */
function install(E, {me = 'ai', chaos = 1, draw = 0} = {}) {
  E(CHAOS + ';0');
  /* the game fences each piece of a frame (00-core oops/fenced: skipped, logged once, the frame goes on); every one
     that is caught there counts here as the exception it is */
  E(`if(typeof oops=='function'&&!oops.soak){const o=oops;oops=(k,x)=>{__SK.rec(x,'fenced '+k);return o(k,x)};oops.soak=1}0`);
  /* the player's own person: an AI, or chaos input (idle between) */
  E(`readInput=e=>{const s=__SK.F.get(e.id);return s?__SK.fuzz(e,s):{...IDLE,yaw:e.look,pitch:e.pitch||0}};0`);
  const setup = () => {
    /* the first night's how-to-play card pauses the game: close it */
    E(`paused=false;G.howNext=0;__SK.chaosOn=${chaos ? 1 : 0};0`);
    if (me == 'ai') E(`{const m=G.me;if(m)m.ai=m.mon?mkMonAI(0):mkHumAI(m.id)}0`);
    return JSON.parse(E('JSON.stringify(__SK.survey())'));
  };
  const sv = setup();
  return {
    E, survey: sv,
    /* secs of frames; a night that ends runs 3 s of its end, then the next night starts */
    run: (secs, dt = 1 / 30) => { const r = E(`__SK.run(${secs},${dt},${draw ? 1 : 0})`); if (r != 'ok') { E('__SK.again()'); setup() } return r },
    errs: () => JSON.parse(E('JSON.stringify(__SK.out())')),
    state: () => E(`JSON.stringify({t:+G.t.toFixed(1),ph:G.phase,w:G.winner,n:G.ents.length,alive:G.ents.filter(alive).length,f:__SK.f,ends:__SK.ends||0,phases:Object.keys(__SK.ph||{}).join()})`),
    log: () => JSON.parse(E('JSON.stringify(__SK.log)')),
  };
}
export const preOf = ({map = 1, obj = 1, mon = 1, max = 6, hard = 1, comp = 1, len = 20}) => `SET.max=${max};SET.mon=${mon};SET.len=${len};SET.opt={...SET.opt,map:${map},nb:${obj + 1},hard:${hard},comp:${comp}}`;
/* logic only: fast */
export function soakNight(o = {}) {
  const N = nodeNight({role: o.role || 'h', seed: o.seed ?? 1, pre: preOf(o)});
  return install(N.E, o);
}
/* logic and the whole draw (camera, lights, HUD, sound, the renderer's JavaScript; WebGL itself is a stub) */
export async function soakDraw(o = {}) {
  /* built at low quality (the higher ones wait on timers that never fire in Node), then drawn at the one asked for:
     the draw's JavaScript reads Q every frame (how many lights, trees near and far, the terrain grid, multisampling) */
  const g = await bootNode({role: o.role || 'h', seed: o.seed ?? 1, quality: 'low', day: false, pre: preOf(o)});
  g.ev(`Q=QUAL['${o.quality || 'low'}'];0`);
  return install(g.ev, {...o, draw: 1});
}

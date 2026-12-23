// Achievements: the table is sound, and the real game paths unlock them (host notes from the simulation, the
// night's events, looking at your own person, the end of the night), as a hunter and as the monster.
// Also checks the toast shows and queues, the counters and progress, and that nothing is unlocked twice.
// Usage: node scripts/test-ach.mjs [outDir]     (needs: node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-ach-test';
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };

for (const role of ['h', 'm']) {
  const g = await boot({out, role, w: 844, h: 390, pre: 'SET.max=5'});
  const {E} = g;
  const step = (n = 10, dt = 1 / 30) => E(`for(let i=0;i<${n};i++){T0+=${dt};logic(${dt});achTick(${dt})}0`);
  const has = id => E(`achHas('${id}')`);
  await step(20);
  if (role == 'h') {
    /* --- the table --- */
    const T = await E(`(()=>{const ids=new Set(),bad=[];for(const a of ACH){if(ids.has(a.id))bad.push('dup '+a.id);ids.add(a.id);if(!ACH_IC[a.ic])bad.push('icon '+a.id);if(!ACH_CATS.some(c=>c[0]==a.cat))bad.push('cat '+a.id);if(!/^[A-Za-z0-9_.-]{1,40}$/.test(a.id))bad.push('id '+a.id);if(/\\{/.test(achDesc(a)))bad.push('desc '+a.id);if(a.c&&!a.n)bad.push('n '+a.id)}return {n:ACH.length,bad,cats:ACH_CATS.map(c=>[c[0],ACH.filter(a=>a.cat==c[0]).length])}})()`);
    console.log('achievements:', T.n, JSON.stringify(T.cats));
    ok(T.n >= 80 && T.n <= 250, '80-250 achievements (' + T.n + ')');
    ok(!T.bad.length, 'every entry has a unique id, an icon, a category, words: ' + T.bad.join(', '));
    ok(await E(`achDesc(ACH_BY.n_walk1)`) == 'Walk 1.0 mi in the woods.', 'distances in imperial by default: ' + await E(`achDesc(ACH_BY.n_walk1)`));
    ok(await E(`S.units='met';const d=achDesc(ACH_BY.n_walk1);S.units='imp';d`) == 'Walk 1.6 km in the woods.', 'and metric when chosen');
    /* the profiles page's view of them */
    ok(await E(`typeof achInfo('d_head').icon=='string'&&/^<svg/.test(achInfo('d_head').icon)&&achTotal()==ACH.length`), 'achInfo / achTotal / achMine for profiles');

    /* --- a hunter's night --- */
    const others = await E(`hunters().filter(h=>h!==G.me).length`);
    console.log('other hunters', others);
    /* the host notes using things (40-sim doUse): kindle, treat someone, bind yourself, light a torch */
    await E(`doUse(G.me,{a:'kindle'});0`); ok(await has('t_kindle'), 'lighting a campfire (doUse kindle) unlocks Keeper of the Flame');
    await E(`const o=hunters().find(h=>h!==G.me);o.belt=1;doUse(G.me,{a:'treat',h:o});0`); ok(await has('t_treat'), 'binding someone else (doUse treat)');
    await E(`G.me.belt=1;doUse(G.me,{a:'self'});0`); ok(await has('s_selfbind'), 'binding your own wound (doUse self)');
    ok(!(await has('t_treat5')), 'counted ones wait for their number');
    /* hurting and killing the monster (40-sim hurtMon) */
    await E(`hurtMon(monsters()[0],20,G.me,'shotgun');0`);
    ok(await has('t_hit') && await has('t_shoot'), 'shooting the monster: Fight Back, Good Shot');
    ok(await E(`achVal('mdmg')`) == 20, 'damage counted toward Thorn in Its Side: ' + await E(`achVal('mdmg')`));
    ok(await E(`ACHP.q.length>0||!$('achT').hidden`), 'the toast is showing / queued');
    await g.p.waitForTimeout(300);
    await E(`G.me.pos=[...monsters()[0].pos];G.me.pos[0]+=4;0`); await step(1); g.tick(1);
    await g.shot('toast-play-h');
    /* the pause screen has its own Achievements button, opening the same page over the night */
    await E(`togglePause(true);for(const id of ['pause','ach'])$(id).style.visibility='';0`);
    ok(await E(`!$('bAchP').hidden&&!!$('bAchP').offsetParent`), 'pause screen: Achievements button');
    await g.shot('pause-h');
    await E(`$('bAchP').click();0`); await g.p.waitForTimeout(250);
    ok(await E(`!$('ach').hidden`), 'pause: the button opens the page');
    await g.shot('pause-ach-h');
    await E(`navStep();0`); ok(await E(`$('ach').hidden&&!$('pause').hidden`), 'Back from the page returns to the pause screen');
    await E(`$('bAchP').click();togglePause(false);0`); await g.p.waitForTimeout(450);
    ok(await E(`$('ach').hidden`), 'resuming the night closes the page');
    /* giving (52-ask's answer) */
    await E(`emit('askr',{a:hunters().find(h=>h!==G.me).id,b:G.me.id,ok:1,k:'torch'});0`); ok(await has('t_give'), 'giving something that was asked for');
    /* where you are: the rim, a long way from the start */
    await E(`const a=.3,R=rimR(Math.cos(a)*1000,Math.sin(a)*1000)-4;G.me.pos=[Math.cos(a)*R,G.me.pos[1],Math.sin(a)*R];achTick(.3);0`);
    ok(!await has('e_rim'), 'at the rim: the look first, the word of it later');
    /* they look out over it for a while, and then turn away */
    await E(`RSK.seen=5;for(const w of [1,-1]){CAMV.D=[Math.cos(.3)*w,0,Math.sin(.3)*w];for(let i=0;i<30;i++)achTick(.3)}0`);
    ok(await has('e_rim') && await has('e_far'), 'reaching the rim: The End of the World, Far From Home');
    ok(await E(`achVal('rims')`) == 1, 'one side of the rim counted');
    /* walking counts on foot (not a teleport) */
    const w0 = await E(`achVal('walk')`);
    await E(`for(let i=0;i<40;i++){G.me.pos[0]-=1;G.me.ground=true;achTick(.26)}0`);
    await E(`ACHS.slow=99;achTick(.26);0`);
    ok(await E(`achVal('walk')`) - w0 >= 35, 'walking adds up: ' + (await E(`achVal('walk')`) - w0) + ' m');
    /* a teammate's death is not yours */
    await E(`const o=hunters().find(h=>h!==G.me&&alive(h));killH(o,'claw');0`);
    ok(!(await has('d_claw')), 'someone else dying is not your death');
    /* your death: the cause, early in the night, counted */
    await E(`killH(G.me,'head');0`);
    ok(await has('d_head'), 'losing your head: Heads Up');
    ok(await E(`achVal('deaths')`) == 1 && await E(`achVal('dkinds')`) == 1, 'deaths counted');
    /* the night ends: results */
    await E(`endGame('monster');0`);
    ok(await has('n_1') && await E(`achVal('nights')`) == 1, 'a night played: Into the Woods');
    ok(!(await has('s_1')), 'no survival while dead');
    await E(`emit('end',{w:'monster',R:result('monster')});0`);
    ok(await E(`achVal('nights')`) == 1, 'the end of a night counts once');
    /* unlocking twice does nothing */
    ok(await E(`achGet('d_head')`) === false, 'nothing unlocks twice');
    /* kept on the device */
    await g.p.waitForTimeout(600);
    ok(await E(`JSON.parse(localStorage.getItem('gw_ach')).d_head>0`), 'stored on the device');
    /* from another device of the account: merged quietly */
    const q0 = await E(`ACHP.q.length`);
    await E(`achFromServer({ok:1,ach:{e_swim:Date.now()-1e6,bogus_id:5}});0`);
    ok(await has('e_swim') && !(await E(`'bogus_id' in ACHS.got`)) && await E(`ACHP.q.length`) == q0, 'another device\'s unlocks merge without a toast; unknown ids ignored');
  } else {
    /* --- the monster's night --- */
    ok(await E(`G.me.mon`), 'playing the monster');
    /* two kills close together, at its feet */
    await E(`const H=hunters().filter(alive);H[0].pos=[G.me.pos[0]+1.5,G.me.pos[1],G.me.pos[2]];killH(H[0],'stomp');0`);
    ok(await has('m_1') && await has('m_stomp'), 'a kill as the monster: First Taste, Stomp');
    await E(`G.t+=5;const H=hunters().filter(alive);H[0].pos=[G.me.pos[0]-2,G.me.pos[1],G.me.pos[2]];killH(H[0],'ram');0`);
    ok(await has('m_double') && await has('m_ram'), 'two within twenty seconds: Two for One');
    ok(await E(`achVal('kills')`) == 2, 'kills counted: ' + await E(`achVal('kills')`));
    /* a death far away (someone fell somewhere else) is not yours */
    await E(`const H=hunters().filter(alive);if(H[0]){H[0].pos=[G.me.pos[0]+300,G.me.pos[1],G.me.pos[2]];killH(H[0],'fell')}0`);
    ok(await E(`achVal('kills')`) == 2, 'a fall far away is not your kill');
    /* up a tree */
    await E(`G.me.state='tree';achTick(.3);G.me.state='ok';achTick(.3);G.me.state='tree';achTick(.3);G.me.state='ok';achTick(.3);0`);
    ok(await has('m_climb') && await E(`achVal('climbs')`) == 2, 'climbing trees counted: ' + await E(`achVal('climbs')`));
    /* throwing a shotgun at someone (40-sim itemsStep: something thrown hit a person) */
    await E(`emit('ach',{id:G.me.id,k:'th',it:'shotgun',t:hunters()[0].id});0`);
    ok(await has('m_gun'), 'a shotgun thrown at someone: Wrong End');
    await E(`for(const h of hunters())if(alive(h))killH(h,'claw');0`);
    await step(2);
    ok(await E(`!!G.winner`), 'the night is decided: ' + await E(`G.winner`));
    ok(await has('m_sweep'), 'nobody left: Clean Sweep');
    ok(await has('n_1'), 'a night played');
    ok(!(await has('t_hit')), 'the monster earns no hunter achievements');
    await g.p.waitForTimeout(400); await g.tick(1);
    await g.shot('toast-play-m');
  }
  await g.close();
  if (g.errs.length) { fails++; console.log('page errors', g.errs) }
}
console.log(fails ? fails + ' FAILED' : 'achievements ok');
process.exit(fails ? 1 : 0);

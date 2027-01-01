/* ===== What each control really does (owner message 103: 'make sure you show what controls are merged into the same
   function so players can wisly chose which they want separated to their own controls') =====
   One control often does several jobs, depending on what you hold or face. JOBS is the whole list, read from the code
   (docs/work/controls.md has it as a table). Settings, Controls shows each control's jobs, and any of them can be
   given a control of its own, on the keyboard and mouse and on a controller:
     S.sep[job] = 1  the job has its own control. On a device where that control is still empty the shared control
                     keeps doing it, so nothing is ever lost by accident
     S.sep[job] = 2  the shared control never does it, even there (asked for on purpose, after a warning)
   On a touch screen every button keeps all its jobs (the extra buttons are in Settings, Controls, Touch).
   Fields: of  the shared control        own the job's own control: an action made for it, or one that is in the list anyway
           r   who has it: h people, m the monster, a everyone       s, n, w  short name, name, when
           need  a night cannot really be played without it: leaving it with no control warns first
           fix   part of what the control is; it stays there       dev  only on these devices */
const JOBS = [
  /* Use */
  {id: 'fire', of: 'use', own: 'oFire', r: 'h', need: 1, s: 'Fire a gun', n: 'Fire the gun in your hands', w: 'Empty, it is a club.'},
  {id: 'swing', of: 'use', own: 'oSwing', r: 'h', need: 1, s: 'Swing or bash', n: 'Swing or bash with what you hold', w: 'Every weapon, tool, stick and empty gun.'},
  {id: 'toss', of: 'use', own: 'oToss', r: 'h', s: 'Throw a rock or flare', n: 'Throw the rock or the burning flare you hold', w: 'Aim throws it too.'},
  {id: 'sheet', of: 'use', own: 'oMap', r: 'h', s: 'Open a map', n: 'Open the map you hold, and fold it again', w: 'With a map of the area in your hands.'},
  {id: 'punch', of: 'use', own: 'oPunch', r: 'h', s: 'Punch', n: 'Punch, or jab with your torch or flashlight', w: 'With nothing else in your hands.'},
  {id: 'hlight', of: 'use', own: 'light', r: 'h', s: 'Light (hold)', n: 'Held down with only a light: flashlight on or off, torch out', w: 'Light does this at once.'},
  {id: 'chop', of: 'use', fix: 1, r: 'h', s: 'Cut down a tree', n: 'Cut down a tree with an axe', w: 'Stand before the trunk and keep swinging: half a minute or more, less with every friend who helps. It falls away from you. A machete only does for a thin one.'},
  {id: 'claw', of: 'use', own: 'oClaw', r: 'm', need: 1, s: 'Claws', n: 'Strike with your claws', w: 'Again for a combo, hold to smash, at a gallop a barge, a stomp on someone on the ground.'},
  {id: 'club', of: 'use', own: 'oClub', r: 'm', s: 'Club', n: 'Club with what you hold', w: 'With anything in your fist.'},
  {id: 'slam', of: 'use', own: 'oSlam', r: 'm', s: 'Slam', n: 'Slam down who you hold', w: 'With someone in your hands.'},
  {id: 'wriggle', of: 'use', fix: 1, r: 'h', s: 'Fight back', n: 'Fight back while the monster has you', w: 'Other buttons do it too, and moving helps.'},
  /* Aim */
  {id: 'sight', of: 'aim', own: 'oSight', r: 'h', need: 1, s: 'Aim a gun', n: 'Aim the gun in your hands', w: 'Run or Cancel lowers it.'},
  {id: 'athrow', of: 'aim', own: 'oThrow', r: 'a', need: 1, s: 'Throw', n: 'Aim a throw, let go to throw', w: 'Anything you can hold, a gun only when it is empty. The monster throws people too. With a control of its own you can throw a loaded gun.'},
  {id: 'mgrab', of: 'aim', own: 'grab', r: 'm', s: 'Grab', n: 'Grab someone, with empty hands', w: 'Grab does this at once.'},
  /* Cancel */
  {id: 'callof', of: 'cancel', fix: 1, r: 'a', s: 'Call it off', n: 'Call off what you are holding back', w: 'A throw, a leap or a smash. Nothing goes off, nothing is used up.'},
  {id: 'lower', of: 'cancel', fix: 1, r: 'h', s: 'Lower a gun', n: 'Stop aiming a gun', w: 'Run does it too.'},
  /* Pick up */
  {id: 'take', of: 'act', own: 'oTake', r: 'a', need: 1, s: 'Pick up', n: 'Pick up what is in front of you', w: 'Weapons, lights, rounds, rocks; for the monster boulders and furniture too.'},
  {id: 'help', of: 'act', own: 'oHelp', r: 'h', need: 1, s: 'Help someone', n: 'Tie off a friend\'s wound, or help them up', w: 'Hold it beside someone who is bleeding or was knocked down.'},
  {id: 'flame', of: 'act', own: 'oFlame', r: 'h', need: 1, s: 'Light a fire', n: 'Light a torch or a campfire', w: 'Hold it by a flame, or with a lit torch by a cold one.'},
  {id: 'mkfire', of: 'act', own: 'oMkfire', r: 'h', s: 'Make a fire', n: 'Use the fire kit to make a fire, or feed one', w: 'Take the fire kit off your belt and hold it with a stick: the stick is broken in half and lit. A lit torch and a stick do it too.'},
  {id: 'climb', of: 'act', own: 'oClimb', r: 'a', need: 1, s: 'Climb', n: 'Climb a tree or a ladder in front of you', w: 'With empty hands.'},
  {id: 'finish', of: ['act', 'grab'], own: 'oFinish', r: 'm', s: 'Finish them', n: 'Finish who you hold', w: 'With someone in your hands.'},
  {id: 'ask', of: 'act', own: 'ask', r: 'h', s: 'Ask for a thing', n: 'Ask a teammate for what they carry', w: 'Hold it in front of them. A short press does it for the light of a teammate the game plays.'},
  {id: 'team', of: 'act', own: 'oTeam', r: 'h', s: 'Follow or Unfollow', n: 'Have a teammate the game plays follow you, or not', w: 'Hold it in front of them.'},
  {id: 'tag', of: 'act', own: 'oTag', r: 'h', s: 'Look at a tag', n: 'Look at the name tag of someone dead, and tell the others', w: 'Hold it beside them.'},
  {id: 'give', of: 'act', fix: 1, r: 'h', s: 'Hand it over', n: 'Give a teammate what they ask you for', w: 'Only while they ask.'},
  {id: 'task', of: 'act', fix: 1, r: 'h', s: 'The night\'s jobs', n: 'Do what the night asks for', w: 'In the ways to play that have things to do.'},
  {id: 'branch', of: 'act', own: 'oBranch', r: 'h', s: 'Break a branch', n: 'Break a branch off a tree', w: 'When nothing else is near.'},
  {id: 'over', of: 'act', own: 'oOver', r: 'h', s: 'Climb over', n: 'Climb over a fence or onto a car', w: 'Running into a fence takes you over it too.'},
  {id: 'sit', of: 'act', own: 'oSit', r: 'h', s: 'Sit down', n: 'Sit down by a fire or on a bench', w: 'When nothing else is near.'},
  {id: 'tent', of: 'act', own: 'oTent', r: 'h', s: 'Put up a tent', n: 'Put a fallen tent back up', w: 'Hold it beside one.'},
  {id: 'decoy', of: 'act', own: 'oDecoy', r: 'h', s: 'Set up a decoy', n: 'Set up a heat decoy', w: 'Hold it with one off your belt in your hands, or beside one that is half done.'},
  {id: 'self', of: 'act', own: 'bind', r: 'h', need: 1, s: 'Tie your wound (hold)', n: 'Held with nothing near: tie off your own wound', w: 'Tie off your wound does this at once.'},
  {id: 'tapdrop', of: 'act', own: 'drop', r: 'a', dev: ['pad'], s: 'Put it down (tap)', n: 'Tapped with nothing near: put down what you hold', w: 'Drop does this at once.'},
  /* Jump */
  {id: 'hop', of: 'jump', fix: 1, r: 'h', s: 'Jump', n: 'Jump', w: ''},
  {id: 'getup', of: 'jump', own: 'oGetup', r: 'h', need: 1, s: 'Get up', n: 'Get up when you are on the ground', w: 'Keep pressing to push harder.'},
  {id: 'leap', of: 'jump', fix: 1, r: 'm', s: 'Leap', n: 'Hold to load a leap, let go to fly', w: 'Kept down in the air, you catch a trunk. On a tree, leap off it.'},
  /* Run */
  {id: 'sprint', of: 'run', fix: 1, r: 'a', s: 'Run', n: 'Run; the monster gallops', w: ''},
  {id: 'runstop', of: 'run', fix: 1, r: 'h', s: 'Stop aiming', n: 'Stop aiming, then run', w: 'Always. Cancel does it too.'},
  /* Crouch */
  {id: 'low', of: 'crouch', fix: 1, r: 'a', s: 'Crouch', n: 'Crouch, and stand up again', w: 'The monster creeps, slower and quieter.'},
  {id: 'lie', of: 'crouch', own: 'prone', r: 'h', s: 'Lie down', n: 'Once more: lie down flat', w: 'Lie down or get up does this at once.'},
  {id: 'letgo', of: 'crouch', own: 'oLetgo', r: 'm', s: 'Let go of a tree', n: 'Let go of the tree you are on', w: ''},
  ...(MTYPES[3].soon ? [] : [{id: 'flyup', of: 'jump', fix: 1, r: 'm', s: 'Fly up', n: 'In the air: up', w: 'The Shrike, for as long as you hold it.'}, {id: 'flydn', of: 'crouch', fix: 1, r: 'm', s: 'Fly down', n: 'In the air: down, and onto the ground', w: 'The Shrike, for as long as you hold it.'}]),
  /* Drop */
  {id: 'dhand', of: 'drop', fix: 1, r: 'a', s: 'Put it down', n: 'Put down what is in your hands', w: 'Says no when a teammate asks for it.'},
  {id: 'dlight', of: 'drop', own: 'dropl', r: 'h', s: 'Put your light down', n: 'With only a light: put the light down', w: 'Drop your light does this at once.'},
  {id: 'mrel', of: 'drop', own: 'oRelease', r: 'm', s: 'Let them go', n: 'Let go of who you hold, alive', w: ''},
  /* Light */
  {id: 'flash', of: 'light', own: 'oFlash', r: 'h', s: 'Flashlight', n: 'Flashlight on or off', w: ''},
  {id: 'snuff', of: 'light', own: 'oSnuff', r: 'h', s: 'Put a torch out', n: 'Put your torch out', w: 'You need another flame to light it again.'},
  /* Belt and Back (39m-slots, 86d-belt-pick). Belt is the action 'flare' in what people have saved: their flare key became it */
  {id: 'belt', of: 'flare', fix: 1, r: 'h', s: 'Take it off your belt', n: 'Take out what you used last, or put it away', w: 'Hold it to choose: the flare gun, flares, the fire kit, a decoy, a flashlight, a handgun or a knife.'},
  {id: 'back', of: 'sback', fix: 1, r: 'h', s: 'Swap', n: 'Swap what you hold with what is on your back', w: 'With empty hands it comes into them; with nothing on your back, what you hold goes there.'},
  /* Goggles and helmet */
  {id: 'nvg', of: 'head', fix: 1, r: 'h', s: 'Take off goggles', n: 'Take off night goggles', w: 'Switching them on and off has a control of its own.'},
  {id: 'helm', of: 'head', own: 'oHelm', r: 'h', s: 'Take off a helmet', n: 'Take off a helmet, then body armour', w: 'Once the goggles are off. With empty hands Drop takes armour off too.'},
];
const JOB = Object.fromEntries(JOBS.map(j => [j.id, j]));
/* the actions made for jobs that had none: only there, and only listed, once you ask for one */
const JOB_ACTS = JOBS.filter(j => /^o[A-Z]/.test(j.own || '')).map(j => ({id: j.own, n: j.n, c: j.r, k: [], p: [], job: j.id}));

const jobOf = j => [].concat(j.of);
/* a control's jobs on a device (Settings shows them) */
const jobsOf = (a, dev) => JOBS.filter(j => (!j.dev || j.dev.includes(dev)) && jobOf(j).includes(a));
/* does the job have a filled control of its own on this device */
const jobOwn = (j, dev) => !!j.own && dev != 'touch' && bindsOf(dev, j.own).some(Boolean);
/* does the shared control do this job right now, on this device (the one in use if not said) */
function jobHere(id, dev = DEV) {
  const m = S.sep && S.sep[id]; if (!m || !JOB[id] || dev == 'touch') return true;/* (a job of before that is no more: sling, tq) */
  return m != 2 && !jobOwn(JOB[id], dev);
}
/* the control that does a job, by name, for prompts */
const jobAct = id => { const j = JOB[id]; return !j.fix && !jobHere(id) ? j.own : jobOf(j)[0] };
const jobLbl = id => bindLbl(jobAct(id));

/* --- jobs of the Pick up control are worked out by whoever runs the night (40-sim interact), so the input says which
   of them it may do: I.jm, one bit each; left out when it may do all of them --- */
const JBIT = {help: 1, flame: 2, take: 4, ask: 8, team: 16, sit: 32, branch: 64, climb: 128, finish: 256, tent: 512, sling: 1024, task: 2048, push: 4096, tag: 8192, over: 16384, decoy: 32768, mkfire: 65536}, JALL = 131071;
const jOk = (e, id) => e.jm == null || !!(e.jm & JBIT[id]);
/* which job something interact() offers is */
const JFOR = {treat: 'help', help: 'help', tag: 'tag', tell: 'tag', over: 'over', relight: 'flame', lightit: 'flame', kindle: 'flame', take: 'take', rock: 'take', mtake: 'take', mrock: 'take', mhurl: 'take', ask: 'ask', team: 'team', sit: 'sit', branch: 'branch', pitch: 'tent', setup: 'decoy', mkfire: 'mkfire', feed: 'mkfire', sling: 'sling', mode: 'task', ladder: 'climb'};
/* what the Pick up controls held down now may do together (IN.jd: 'act' and the jobs' own controls) */
function jobMask(d = IN.jd) {
  if (!d || !d.size) return JALL;
  let m = 0;
  for (const c of d) if (c == 'act') { for (const j in JBIT) if (jobHere(j)) m |= JBIT[j] } else m |= JBIT[c] || 0;
  return m;
}
/* what would these jobs do here */
function interactAs(e, m) { const o = e.jm; e.jm = m == JALL ? undefined : m; try { return interact(e) } finally { e.jm = o } }

/* the job Use would do now (K: 85 useKind) */
const useJob = (e, K) => e.mon ? (e.state == 'hold' ? 'slam' : e.tool ? 'club' : 'claw') : K == 'gun' ? 'fire' : K == 'throw' ? 'toss' : K == 'aid' ? 'tq' : mapHeld(e) ? 'sheet' : e.tool ? 'swing' : 'punch';

/* a job's own control went down and came up (81-binds actOn / actOff). true: it was one */
function jobOn(id) {
  const e = G.me;
  switch (id) {
    case 'fire': case 'swing': case 'toss': case 'sheet': case 'punch': case 'tq': case 'claw': case 'club': case 'slam': IN.touchUse = 0; useDown(id); return true;
    case 'sight': case 'athrow': aimDown(id); return true;
    case 'getup': if (e && /down|crawl/.test(e.state)) { IN.e.jump = 1; IN.d.jump = 1 } return true;
    case 'letgo': if (e && e.state == 'tree') IN.d.letgo = 1; return true;
    case 'mrel': if (e && e.state == 'hold') IN.e.g = 1; return true;
    case 'flash': case 'snuff': if (e && e.lt && (e.lt.k == 'flash') == (id == 'flash')) IN.e.f = 1; return true;
    case 'helm': if (e && !e.nvg) IN.e.n = 1; return true;
  }
  if (JBIT[id]) { actDown(0, id); return true }
  return false;
}
function jobOff(id) {
  if (JBIT[id]) return actUp(id);
  switch (id) {
    case 'sight': case 'athrow': aimUp(); break;
    case 'getup': IN.d.jump = 0; break;
    case 'letgo': IN.d.letgo = 0; break;
    case 'flash': case 'snuff': case 'helm': case 'mrel': break;
    default: useUp();
  }
}

/* giving a job its own control, and putting it back */
function jobSplit(id, mode = 1) { S.sep = {...(S.sep || {}), [id]: mode}; saveAll() }
function jobMerge(id) {
  const s = {...(S.sep || {})}; delete s[id]; S.sep = s;
  /* an action made only for this job goes with it, on every device */
  const o = JOB[id].own;
  if (ACT[o] && ACT[o].job) { for (const k of ['kb', 'pb']) if (S[k] && S[k][o]) { const q = {...S[k]}; delete q[o]; S[k] = q } bindSync() }
  saveAll();
}

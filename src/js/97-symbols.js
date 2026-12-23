/* ===== Symbols, and "what is this" =====
   One drawn set for everything a player chooses or watches (24 x 24, one line weight, round ends; the same IC map as the
   buttons use), and one table that gives each thing its symbol and one short plain line about it.
   - WHAT: the name on the row -> [symbol, line]. A row made by Settings (setRow, togCtl) or written in body.html
     (a .f or .tog) gets both from its name, so a thing looks and reads the same wherever it is.
   - The line is never written on the page. A small "?" beside the name shows it: point at it, or tap it. With a
     keyboard: the ? key (or F1) on the thing you are on; with a controller: Y. Screen readers get it with the control
     (aria-describedby). */
Object.assign(IC, {
  crown: '<path d="M4.5 17.5 3.5 8l5 3.6L12 5.5l3.5 6.1 5-3.6-1 9.5z"/>',
  /* the game */
  mode: '<circle cx="12" cy="12" r="8.5"/><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z"/>',
  map: '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.3 2"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z"/>',
  one: '<circle cx="12" cy="7.5" r="3.6"/><path d="M4.8 20.5c.9-4 3.7-6.3 7.2-6.3s6.3 2.3 7.2 6.3"/>',
  dead: '<path d="M12 3.5c-4 0-7 2.9-7 6.9 0 2.2 1 3.8 2.5 4.8v3.3h9v-3.3c1.5-1 2.5-2.6 2.5-4.8 0-4-3-6.9-7-6.9z"/><path d="M9.3 10.8h.01M14.7 10.8h.01" stroke-width="2.8"/><path d="M10.2 18.5v2M13.8 18.5v2"/>',
  exit: '<path d="M13 4H5v16h8"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
  enter: '<path d="M11 4h8v16h-8"/><path d="M3.5 12H14M10.5 8.5 14 12l-3.5 3.5"/>',
  cold: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
  tool: '<path d="M14.5 6.5a4 4 0 0 1 5-3l-2.3 2.7.6 2 2 .6 2.2-2.3a4 4 0 0 1-5.4 4.5L8.5 19.2a2.1 2.1 0 0 1-3-3L13.8 9a4 4 0 0 1 .7-2.5z"/>',
  /* the monster and the AI */
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  skill: '<path d="M4.5 17a8.5 8.5 0 1 1 15 0"/><path d="m12 14 4-5"/><path d="M12 14h.01" stroke-width="3"/>',
  ai: '<rect x="5" y="8" width="14" height="11" rx="2.5"/><path d="M12 8V4.5M2.5 12.5v3M21.5 12.5v3M9.5 16h5"/><path d="M9.3 12.3h.01M14.7 12.3h.01M12 4h.01" stroke-width="2.6"/>',
  wake: '<path d="M4 9h6l-6 7.5h6M13.5 5H19l-5.5 6.5H19"/>',
  heat: '<path d="M7 20c-2.5-2.7 2-4.3 0-8s1-5 0-8M12 20c-2.5-2.7 2-4.3 0-8s1-5 0-8M17 20c-2.5-2.7 2-4.3 0-8s1-5 0-8"/>',
  /* what there is in the woods */
  house: '<path d="M3.5 11.5 12 4.5l8.5 7M6 9.6v10.9h12V9.6"/><path d="M10 20.5V15h4v5.5"/>',
  crate: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9.5h16M10 13h4"/>',
  ammo: '<path d="M6 20.5V9.5C6 7 7 5 8.2 3.5 9.5 5 10.5 7 10.5 9.5v11zM6 16.5h4.5M13.5 20.5V9.5C13.5 7 14.5 5 15.8 3.5 17 5 18 7 18 9.5v11zM13.5 16.5H18"/>',
  bag: '<path d="M6 20.5V11a6 6 0 0 1 12 0v9.5z"/><path d="M9.5 5.5V4.2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.3M6 14.5h12M10.5 14.5v2.5h3v-2.5"/>',
  shotgun: '<path d="M2 11h15l2-1h3v2h-3l-1 1H9l-2 1-3 4H2l2-5H2z"/>',
  revolver: '<path d="M3 9h12l1-2h3v3l-2 1v1H9l-1 2-1 4H4l1-5H3zM9 12v2.5h2.5L12 12"/>',
  fork: '<path d="M12 21V10M7 3.5V7c0 2 1.5 3 5 3s5-1 5-3V3.5M12 3.5V10"/>',
  axe: '<path d="M5 20.5 15.5 10"/><path d="M13.2 5.2c2.6-1.2 5.3-.7 7 1.3-2.2.6-3.3 2.2-3.2 4.8-2.2-1.2-3.8-3.4-3.8-6.1z"/>',
  bar: '<path d="M6 20.5 16 7c1.2-1.6 3.3-1.3 3.5.7l.2 1.5M6 20.5l-1.5-1"/><path d="m16 7-2.2-1.5"/>',
  flash: '<path d="M8 3h8v3.5L14 10v10a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V10L8 6.5zM8 6.5h8M12 13.5V16"/>',
  tq: '<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M12 5v14M9 7l6 10"/>',
  helm: '<path d="M4 15.5V13a8 8 0 0 1 16 0v2.5zM3 15.5h18v2.5H3zM12 5v5"/>',
  nvg: '<circle cx="7.5" cy="13" r="4"/><circle cx="16.5" cy="13" r="4"/><path d="M11.5 13h1M4 10l2-4.5h3L10 10M20 10l-2-4.5h-3L14 10"/>',
  decoy: '<circle cx="12" cy="5" r="2.2"/><path d="M8.5 9h7l1 6h-1.6l-.4 6h-5l-.4-6H7.5z"/><path d="M4 9v4M20 9v4"/>',
  /* settings */
  res: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
  fps: '<path d="M3.5 6.5v11l8-5.5zM12.5 6.5v11l8-5.5z"/>',
  cube: '<path d="M12 3.5 19.5 7.5v9L12 20.5l-7.5-4v-9z"/><path d="M4.5 7.5 12 11.5l7.5-4M12 11.5v9"/>',
  far: '<path d="M2.5 19 9 7l4 7 2.5-4L21.5 19z"/><path d="M4 4.5h.01" stroke-width="2.4"/>',
  shadow: '<circle cx="9.5" cy="8" r="4.5"/><path d="M6 20.5c0-2 3-3.5 7.5-3.5s7.5 1 7.5 2-4 1.5-8 1.5z"/><path d="M9.5 12.5V17"/>',
  edge: '<path d="M4 19V15h4v-4h4V7h4V4h4"/><path d="M8.5 20C13 18.5 18.5 13 20 8.5"/>',
  shade: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M14.5 7h3.800M14.5 11h5.5M14.5 15h4.700"/>',
  mask: '<path d="M4 7c5-2 11-2 16 0 0 7-3 12-8 12S4 14 4 7z"/><path d="M7.5 11c1-.8 2.300-.8 3 0M13.5 11c1-.8 2.300-.8 3 0M9.5 15c1.5 1 3.5 1 5 0"/>',
  swap: '<path d="M4 8.5h14l-3.200-3.200M20 15.5H6l3.200 3.200"/>',
  ruler: '<path d="M4 16.5 16.5 4 20 7.5 7.5 20z"/><path d="m7.5 13 1.8 1.8M10.5 10l2.3 2.3M13.5 7l1.8 1.8"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  turn: '<rect x="3" y="9" width="18" height="10" rx="2"/><path d="M8 5.5c2.5-2 6-2 8 0M16.5 2.8v3h-3"/>',
  ear: '<path d="M7.5 9a5 5 0 0 1 10 .3c0 3.7-3 4.2-3.7 7-.5 2-1.6 3.7-3.5 3.7A2.8 2.8 0 0 1 7.5 17"/><path d="M10.5 9.5a2 2 0 0 1 4 0c0 1.7-2 1.8-2 3.7"/>',
  shake: '<rect x="7.5" y="5" width="9" height="14" rx="1.5"/><path d="M4.5 8v8M1.8 10v4M19.5 8v8M22.2 10v4"/>',
  text: '<path d="M3 18.5 8 5.5l5 13M4.8 14h6.4M14.5 18.5l3-8 3 8M15.6 15.8h3.8"/>',
  calm: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.3 2.8 7.3 7 9 4.2-1.7 7-4.7 7-9V6z"/>',
  tap: '<path d="M10 13.5V7.2a1.6 1.6 0 0 1 3.2 0v5l4 .9a2.3 2.3 0 0 1 1.8 2.6l-.7 4.8h-7.3L7 15.7a1.5 1.5 0 0 1 2.3-1.9l.7.7z"/><path d="M7.4 9.3a4.6 4.6 0 1 1 8.4 0"/>',
  look: '<circle cx="12" cy="12" r="2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M10 5l2-2 2 2M10 19l2 2 2-2M5 10l-2 2 2 2M19 10l2 2-2 2"/>',
  flip: '<path d="M8 20V4M4.5 7.5 8 4l3.5 3.5M16 4v16M12.5 16.5 16 20l3.5-3.5"/>',
  touch: '<path d="M9.5 13V6a1.7 1.7 0 0 1 3.4 0v5l4.3 1.2a2 2 0 0 1 1.4 2.3L17.5 20.5h-6L7 15.5a1.5 1.5 0 0 1 2.5-1.5z"/><path d="M7.5 8.5a4 4 0 1 1 7.4 0"/>',
  kbd: '<rect x="2.5" y="6.5" width="19" height="11.5" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01" stroke-width="2"/><path d="M7.5 14.3h9"/>',
  move: '<path d="M12 3.5v17M3.5 12h17M9.5 6 12 3.5 14.5 6M9.5 18l2.5 2.5 2.5-2.5M6 9.5 3.5 12 6 14.5M18 9.5l2.5 2.5-2.5 2.5"/>',
  stick: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
  adv: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  spark: '<path d="M4 15.5 9 10l3.5 3L20 5.5M15.5 5.5H20V10"/><path d="M4 20h16"/>',
  leaf: '<path d="M5 19C5 10 10 5 19.5 4.5 19.5 14 14 19 8 18M5 20.5 13 11.5"/>',
  bulb2: '<path d="M9 17.5c0-2.5-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5-3 7.5zM9.5 20.5h5"/>',
  blur: '<circle cx="12" cy="12" r="3.5"/><path d="M12 5.5h.01M12 18.5h.01M5.5 12h.01M18.5 12h.01M7.4 7.4h.01M16.6 7.4h.01M7.4 16.6h.01M16.6 16.6h.01" stroke-width="2.2"/>',
  save: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 4v5h6V4M9 20v-6h6v6"/>',
  back2: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
  hourglass: '<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"/>',
  trophy: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5c0 3 1.2 4.6 3.4 5M16.5 6h3c0 3-1.2 4.6-3.4 5M12 14v3.5M8.5 20.5h7l-1-3h-5z"/>',
  face: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 10h.01M15 10h.01" stroke-width="2.6"/>',
  hair: '<path d="M5 20c-1.5-8 0-16 7-16s8.5 8 7 16M8 20v-8c3 0 5-1.2 6-3 .4 1.6 1 2.4 2 3v8"/>',
  hat: '<path d="M3 16.5c3 1.5 15 1.5 18 0M6 15.5C6 9 8 5.5 12 5.5s6 3.5 6 10"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.5"/><path d="M12 16.9h.01" stroke-width="2.4"/>',
});
/* a game mode's symbol, its colour-free picture everywhere it is named */
const MODE_IC = {classic: 'claw', night: 'cold', hunt: 'aim', reach: 'exit', obj: 'tool', roam: 'tree'};
const ITEM_IC = {rounds: 'ammo', shells: 'ammo', torch: 'flame', med: 'aid'};
const TAB_IC = {body: 'stand', face: 'face', hair: 'hair', clothing: 'shirt', kit: 'bag', feats: 'spark'};

/* the name of a thing -> its symbol, and one short line about it */
const WHAT = {
  /* setting up a game */
  'Mode': ['mode', 'What you play for tonight'],
  'Map': ['map', 'The kind of woods you play in'],
  'Players': ['friends', 'Places in the game, monster included'],
  'Monster': ['claw', 'Who hunts the others'],
  'You play as': ['claw', 'Hunted, or the one hunting'],
  'You want to be': ['claw', 'Your wish counts when it is drawn'],
  'Time': ['clock', 'How long the night lasts'],
  'Who can join': ['globe', 'Anyone, or only people with the code'],
  /* its advanced options */
  'Monster health': ['heart', 'How much it takes to kill it'],
  'Monster skill': ['skill', 'How well an AI monster hunts'],
  'Monsters': ['claw', 'How many hunt you'],
  'Wakes up': ['wake', 'A head start before the hunt'],
  'Heat sight': ['heat', 'The monster sees warm bodies glow'],
  'Fill with AI': ['ai', 'AI players take the empty places'],
  'AI player skill': ['skill', 'How well AI players survive'],
  'Friendly fire': ['hit', 'Players can hurt each other'],
  'Join mid-game': ['enter', 'Friends can come in after sunset'],
  'Watch the monster': ['eye', 'The dead can follow the monster too'],
  'Start with': ['bag', 'What people may carry in'],
  'Darkness': ['moon', 'How little you see without a light'],
  'Buildings': ['house', 'Houses, barns, old cars and camps'],
  'Items': ['crate', 'How much there is to find'],
  'Ammunition': ['ammo', 'How many bullets there are to find'],
  'Game name': ['pen', 'What others see when they join'],
  /* Settings: Game */
  'View': ['view', 'See your body, or see through your eyes'],
  'Pickup hints': ['grab', 'Says when you can take or use something'],
  'How to play': ['help', 'The goal and the controls'],
  'Units': ['ruler', 'Feet and miles, or metres'],
  'Torch height': ['torchlv', 'How high you carry a torch'],
  /* Graphics and Display */
  'Quality': ['gfx', 'Better looks, or a faster game'],
  'Detail': ['cube', 'Textures and models'],
  'Resolution': ['res', 'How sharp the picture is'],
  'Frame rate limit': ['fps', 'Lower saves battery and heat'],
  'Keep it smooth': ['spark', 'Less sharp for a moment when it slows down'],
  'Detail distance': ['far', 'How far trees stay detailed'],
  'Ground plants': ['leaf', 'How far ferns and bushes grow'],
  'Lights at once': ['bulb2', 'Torches and lamps lit together'],
  'Shadow detail': ['shadow', 'How sharp shadows are'],
  'Smooth edges': ['edge', 'Cleaner branches and leaves'],
  'Contact shadows': ['shade', 'Soft shade where things touch the ground'],
  'Depth of field': ['blur', 'Soft background in the menus'],
  'Brightness': ['sun', 'Dark, but you should still see the trees'],
  'Full screen': ['full', 'While you play'],
  'Turn sideways': ['turn', 'While you play'],
  /* Audio */
  'Volume': ['snd', 'Everything you hear'],
  'Test sound': ['snd', 'A knock on wood'],
  'Mono sound': ['ear', 'Both ears hear everything'],
  /* Controls */
  'Look speed': ['look', 'How fast the camera turns'],
  'Flip up and down': ['flip', 'Push up to look down'],
  'Hold to run': ['run', 'Off: tap once to run'],
  'Tap to crouch': ['crouch', 'Off: hold to crouch'],
  'Hold to aim': ['aim', 'Off: tap once to aim'],
  'Play with': ['pad', 'Auto follows what you touch'],
  'Layout': ['pad', 'Ready-made controls'],
  'Move buttons': ['move', 'Put each button where you want it'],
  'Show the thumb stick': ['stick', 'It works hidden too'],
  'Button visibility': ['eye', 'Fainter shows more of the woods'],
  /* the keys and buttons */
  'Swing, fire or throw': ['hit', ''], 'Aim or grab': ['aim', ''], 'Pick up, climb, help': ['grab', ''], 'Forward': ['move', ''], 'Back': ['move', ''], 'Left': ['move', ''], 'Right': ['move', ''],
  'Run': ['run', ''], 'Jump': ['jump', ''], 'Crouch': ['crouch', ''], 'Light, or grab': ['flame', ''], 'Light, or see in the dark': ['flame', ''], 'See in the dark': ['eye', ''],
  'Drop item': ['drop', ''], 'Drop light': ['drop', ''], 'Goggles or helmet off': ['helm', ''], 'Phone': ['phone', ''], 'Menu': ['menu', ''],
  'Drop': ['drop', ''], 'Throw': ['throw', ''], 'Light': ['flame', ''], 'Stop bleeding': ['aid', ''], 'Roar': ['roar', ''],
  /* Accessibility */
  'Camera shake': ['shake', 'Lower it if it makes you dizzy'],
  'Family friendly names': ['shield', 'Hides rude words in names'],
  'Show sounds': ['ear', 'An arc on the side the monster was heard'],
  'Text size': ['text', 'Bigger words everywhere'],
  'Less motion': ['calm', 'Screens change without sliding'],
  /* Notifications */
  'Notifications': ['bell', 'Reach you with the game closed'],
  'Test notification': ['bell', 'Sends you one now'],
  'Friend invites': ['mail', 'A friend asks you into their game'],
  'Friend requests': ['addp', 'Someone wants to be friends'],
  'Friends playing': ['tree', 'A friend starts a game'],
  'Friends online': ['friends', 'A friend opens the game'],
  'Achievement cards': ['trophy', 'A small card when you unlock one'],
  'Achievement bell': ['bell', 'A soft bell with each card'],
  /* Account */
  'Your profile': ['user', 'What other players see'],
  'Another phone or computer': ['phone', 'A code that signs you in there'],
  'Another account': ['swap', 'Sign in with its code'],
  'Recovery code': ['key', ''],
  /* Voice and chat */
  'Your age': ['user', ''], 'Are you 18 or older?': ['user', ''], 'I am under 18': ['user', ''],
  'Game chat': ['chat', ''],
  'New messages in a night': ['phone', 'Your phone lifts when someone writes'],
  'New messages in the lobby': ['chat', 'They show over the lobby'],
  'Phone key': ['kbd', 'Takes out your phone in a night'],
  'Messages from friends': ['mail', ''],
  'Voice chat': ['spk', 'Hear and talk to people near you'],
  'How you talk': ['mic', 'Hold a key, tap it, or always on'],
  'Talk key': ['kbd', 'Lets the others hear you'],
  'Mic sensitivity': ['mic', 'Higher picks up quieter speech'],
  'Your voice': ['mask', 'Others hear this voice, not yours'],
  'Hear yourself': ['ear', 'Speak, then hear it as others do'],
  'Voice volume': ['spk', 'How loud other players are'],
  'Voices in the lobby': ['friends', 'Everyone hears everyone there'],
  'Echo cancelling': ['spkx', 'Turn it off only with headphones'],
};

/* ---------- a row gets its symbol and its "?" ---------- */
let whN = 0;
function whatRow(row, lab, name, tip) {
  const w = WHAT[name], t = tip || w && w[1] || '';
  if (w && !lab.querySelector('.sy')) { const i = el('span', 'sy'); i.innerHTML = svg(w[0]); i.setAttribute('aria-hidden', 'true'); lab.prepend(i) }
  if (!t) return row;
  let q = lab.querySelector('.wh');
  if (!q) { q = el('span', 'wh', '?'); q.setAttribute('aria-hidden', 'true'); lab.append(q) }
  row.dataset.what = t; row.dataset.n = name;
  /* the same line for a screen reader, with the control itself */
  const c = row.matches('button') ? row : row.querySelector('.seg,input,button');
  if (c) { let d = row.querySelector('.whd'); if (!d) { d = el('span', 'whd'); d.id = 'whd' + ++whN; d.hidden = true; lab.append(d) } d.textContent = t; c.setAttribute('aria-describedby', d.id) }
  return row;
}
/* the rows written in body.html: their name is the first text in them */
function whatPage(root) {
  for (const r of root.querySelectorAll('.f,.tog')) { const l = r.querySelector(':scope>span'); if (l && !l.querySelector('.sy')) whatRow(r, l, l.textContent.trim()) }
}
/* a choice with its own symbol: modes, who can join, items */
function symBtn(b, ic) { if (b && !b.querySelector('.sy') && IC[ic]) { const i = el('span', 'sy'); i.innerHTML = svg(ic); i.setAttribute('aria-hidden', 'true'); b.prepend(i) } return b }

/* facts in a row, each with its symbol: [symbol, words, what the number counts (screen readers)] */
function chipLine(e, L) {
  e.textContent = ''; e.classList.add('facts');
  for (const [ic, t, w] of L) { const c = el('span', 'fact'); c.innerHTML = svg(ic); c.append(el('span', null, t)); if (w) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', t + ' ' + w) } e.append(c) }
  return e;
}
/* How to play: what a control does; a tap on the words says the rest */
function howTxt(t, w) {
  if (!w) return el('span', null, t);
  const b = el('button', 'hwt whb', null); b.type = 'button'; b.append(el('span', null, t)); whatRow(b, b, '', w); return b;
}

/* ---------- the line itself: one small card, near the "?" ---------- */
const WH = {el: null, at: null, pin: 0};
{ const p = el('div', 'whp'); p.id = 'whP'; p.hidden = true; p.setAttribute('role', 'tooltip'); document.body.append(p); WH.el = p;
  const k = el('div', 'whk'); k.id = 'whK'; k.hidden = true; k.setAttribute('aria-hidden', 'true'); document.body.append(k); WH.key = k }
function whShow(row, pin) {
  const q = row.querySelector('.wh') || row, p = WH.el;
  if (!row.dataset.what || !row.getClientRects().length) return;
  p.textContent = row.dataset.what; p.hidden = false; WH.at = row; WH.pin = pin ? 1 : 0;
  const b = q.getBoundingClientRect(), g = q.className == 'wh' ? (b.height - 18) / 2 : 0, r = {left: b.left, width: b.width, top: b.top + g, bottom: b.bottom - g}, w = p.offsetWidth, h = p.offsetHeight, up = r.top - h - 10 > 6;
  p.style.left = clamp(r.left + r.width / 2 - w / 2, 8, max(8, innerWidth - w - 8)) + 'px';
  p.style.top = (up ? r.top - h - 9 : r.bottom + 9) + 'px'; p.classList.toggle('dn', !up);
}
function whHide() { if (!WH.at) return; WH.at = null; WH.pin = 0; WH.el.hidden = true }
const whRow = t => t && t.closest && t.closest('[data-what]');
/* a "?" sits inside switches too: its tap is its own, never the switch's */
addEventListener('click', e => {
  const q = e.target.closest && e.target.closest('.wh,.whb');
  if (q) { e.preventDefault(); e.stopImmediatePropagation(); const r = whRow(q); if (WH.at == r && WH.pin) whHide(); else if (r) whShow(r, 1); return }
  whHide();
}, true);
addEventListener('pointerover', e => { if (e.pointerType != 'mouse' || WH.pin) return; const q = e.target.closest && e.target.closest('.wh'); if (q) whShow(whRow(q)); else whHide() });
addEventListener('scroll', whHide, true); addEventListener('resize', whHide);
/* ? or F1: about the thing you are on */
function whAsk() { if (WH.at) { whHide(); return true } const r = whRow(document.activeElement); if (!r) return false; whShow(r, 1); return true }
addEventListener('keydown', e => {
  if (e.key == 'Escape' && WH.at) { e.preventDefault(); e.stopImmediatePropagation(); whHide(); return }
  if ((e.key == '?' || e.key == 'F1') && !(e.target.matches && e.target.matches('input[type=text],textarea')) && whAsk()) { e.preventDefault(); e.stopImmediatePropagation() }
}, true);
addEventListener('focusin', () => { if (WH.at && whRow(document.activeElement) != WH.at) whHide(); whKey() });
addEventListener('focusout', () => setTimeout(whKey, 0));
/* the button that shows it, in the corner, while you move about with keys or a controller */
function whKey() {
  const a = document.activeElement, r = whRow(a), k = WH.key; let on = !!r && DEV != 'touch';
  try { on = on && (DEV == 'pad' || a.matches(':focus-visible')) } catch (e) { on = false }
  k.hidden = !on; if (on) { const b = DEV == 'pad' ? 'Y' : '?'; if (k.dataset.b != b) { k.dataset.b = b; k.textContent = ''; k.append(el('b', null, b), el('span', null, 'What is this')) } }
}

/* (setting up a game keeps its live look for now: its rows get their symbols with the new setup screen, by calling
   whatPage(root) on them; the lines are ready in WHAT) */

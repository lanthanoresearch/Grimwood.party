/* ===== A picture of everything there is to pick (docs/work/gear-rules.md, owner messages 144 and 145) =====
   Pictures first: every choice on the character screen shows the thing itself, with one short word under it. They are
   drawn by the game's own renderer beforehand (scripts/bake-thing-pics.mjs: run it again when a thing's shape changes)
   and lie side by side in one small file, so a page of them is there at once and costs a frame nothing. What is worn is
   shown on a grey figure, so that only the thing itself stands out.
   THPIC: what is in the file, in order, row by row. */
const THPIC = {v: 'e8338e', w: 144, h: 108, cols: 8, of: [
  'hat0', 'hat1', 'hat2', 'hat3', 'hat4', 'hat5', 'hat6', 'hat7', 'hat8', 'helm',
  'f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'nvg', 'thg', 'sc0', 'sc1',
  'top0', 'top1', 'top2', 'top3', 'ol0', 'ol1', 'ol2', 'ol3', 'ol4', 'ol5', 'ol6', 'ol7',
  'gl0', 'gl1', 'gl2', 'gl3', 'sh0', 'sh1', 'sh2', 'sh3',
  'torch', 'flashlight', 'stick', 'rock', 'revolver', 'shotgun', 'rifle', 'decoy', 'tq', 'med',
  'hair0', 'hair1', 'hair2', 'hair3', 'hair4', 'hair5', 'hair6', 'hair7', 'hair8', 'hair9', 'beard0', 'beard1', 'beard2', 'beard3',
  'knife', 'bat', 'machete', 'bar', 'spear', 'fork', 'axe', 'map', 'fkit', 'flaregun', 'flare', 'ol8', 'walkie',
]};
/* what somebody can have on their belt to pull out, by a look's bo (item kinds) */
const BELT_OUT = [null, 'flaregun', 'flare', 'decoy', 'map'];
/* which of them shows choice i of field f ('' for none at all: a plain sign) */
function picKeyOf(f, i) {
  if (GEAR_ON[f]) return GEAR_ON[f][i] || '';
  if (f == 'hp') return gunKit(i);
  if (f == 'bo') return BELT_OUT[i] || '';
  if (f == 'st') return START_KIT[i] == 'none' ? 'gl0' : START_KIT[i];
  if (f == 'so') return BELT_KIT[i] || '';
  return f + i;
}
/* one short word for each: the full name is on the card, and read out */
const THWORD = {
  hat: ['None', 'Beanie', 'Cap', 'Hood', 'Wide brim', 'Trapper', 'Hard hat', 'Bucket', 'Backwards'], sg: ['None', '', 'Helmet', ''],
  f: ['Bare', 'Bandana', 'Hockey', 'Gas mask', 'Balaclava', 'Glasses', 'Shades', 'Dust', 'Outlaw', 'Sack'], fg: ['None', 'Night', 'Heat'], sc: ['None', 'Scarf'],
  top: ['Work', 'Flannel', 'Sweater', 'Camo'], ol: ['Nothing', 'Poncho', 'Ghillie', 'Hunting', 'Rain shell', 'Wool coat', 'Cloak', 'Hi-vis', 'Giant coat'],
  gl: ['Bare', 'Work', 'Wool', 'Fingerless'], sh: ['Work', 'Runners', 'Hiking', 'Barefoot'], st: ['Torch', 'Nothing', 'Stick', 'Rock', 'Flashlight', 'Revolver', 'Shotgun', 'Decoy', 'Knife', 'Bat', 'Machete', 'Crowbar', 'Spear', 'Pitchfork', 'Axe'],
  hp: ['', 'Revolver', 'Shotgun', '', 'Rifle'], so: ['Nothing', 'Tourniquet', 'First aid', 'Fire kit', 'Walkie'], bo: ['Nothing', 'Flare gun', 'Flares', 'Decoy', 'Map'], beard: ['None', 'Moustache', 'Beard', 'Long'],
};
const NONE_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M6.7 17.3 17.3 6.7"/></svg>';
/* the picture as an element; a sign when there is no such thing. All pictures share one background (--things) */
function picEl(key, cls = 'tpc') {
  const p = el('span', cls), i = THPIC.of.indexOf(key); p.setAttribute('aria-hidden', 'true');
  if (i < 0) { p.classList.add('non'); p.innerHTML = NONE_IC; return p }
  const c = THPIC.cols, r = ceil(THPIC.of.length / c); picLoad();
  p.style.backgroundSize = c * 100 + '% ' + r * 100 + '%'; p.style.backgroundPosition = picAt(i);
  return p;
}
const picAt = i => { const c = THPIC.cols, r = ceil(THPIC.of.length / c); return (i % c) / (c - 1) * 100 + '% ' + floor(i / c) / (r - 1) * 100 + '%' };
/* the sheet is asked for once, as the first of all files (boot, 90-menu-ui), and unpacked beforehand: a page of pictures is
   there when it is opened, whatever else is still on its way. Until then every picture is a quiet empty tile of its own size
   (:root without .pics). Lost on the way, it is asked for again */
function picLoad(n = 0) {
  if (picLoad.on || typeof Image == 'undefined') return; picLoad.on = 1;
  const file = location.protocol == 'file:', url = 'assets/ui/things.webp' + (file ? '' : '?v=' + THPIC.v), root = document.documentElement;
  const show = u => new Promise((ok, no) => {
    const im = picLoad.im = new Image(); im.onerror = no; im.src = u;   // (held on to: it stays unpacked)
    im.onload = () => { const there = () => { root.style.setProperty('--things', `url("${u}")`); root.classList.add('pics'); ok() }; im.decode ? im.decode().then(there, there) : there() };
  });
  /* (as a blob of the page's own: a picture by its address is asked for again once the service worker has taken over) */
  (file ? show(url) : Promise.resolve().then(() => fetch(url, {priority: 'high'})).then(r => r.ok ? r.blob() : Promise.reject()).then(b => show(URL.createObjectURL(b))))
    .catch(() => { picLoad.on = 0; if (n < 6) setTimeout(() => picLoad(n + 1), 1500 * (n + 1)) });
}
/* a choice as a button: its picture and its word, the full name for whoever has the page read out */
function picBtn(f, i, name) {
  const b = el('button', 'kc pk'), k = picKeyOf(f, i), w = (THWORD[f] || [])[i] || name;
  const bar = picEl(THPIC.of[0], 'bar'); bar.style.visibility = 'hidden';   // (its place is always there: nothing on the page comes and goes)
  b.append(picEl(k), el('b', w.length > 8 ? 'lg' : null, w), bar); b.title = name; b.setAttribute('aria-label', name); b.dataset.i = i;
  return b;
}
/* the small picture in the corner of a greyed choice: what it does not go with ('' takes it away) */
function picBar(b, key) {
  if ((b.dataset.bar || '') == key) return;
  b.dataset.bar = key; const o = b.querySelector('.bar'), i = THPIC.of.indexOf(key);
  if (i >= 0) o.style.backgroundPosition = picAt(i); o.style.visibility = i >= 0 ? '' : 'hidden';
}

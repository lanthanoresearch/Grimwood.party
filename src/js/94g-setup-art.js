/* ===== Setting up a game: every choice is a button with a picture (docs/work/setup-tiles.md, owner messages 142 to 145) =====
   One place for the drawings. The markup keeps its plain rows (<div class="seg" id="sWx"> with a <button data-v> each);
   setupArt() turns every row of the setup and of Advanced options into tiles: the picture first, then the name (.tn).
   A row that has no drawings here becomes plain chips, so a new row needs one line in setupArtList() and nothing else.
   How the tiles look: src/css/setup4-tiles.css. Lines take the button's colour, .e is ember, .f is filled, .ef both. */
const artSvg = (d, w = 24, h = 24, c = 'ti') => `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${d}</svg>`;

/* ---------- pieces used in several drawings ---------- */
/* a fir: its tip at (x, b - h), three skirts of branches */
const artFir = (x, b, h) => { const r = n => n.toFixed(1), w = h * .21; return `M${r(x)} ${r(b - h)}l${r(w * .55)} ${r(h * .34)}h${r(-w * .2)}l${r(w * .5)} ${r(h * .3)}h${r(-w * .22)}l${r(w * .52)} ${r(h * .36)}H${r(x - w * 1.15)}l${r(w * .52)} ${r(-h * .36)}h${r(-w * .22)}l${r(w * .5)} ${r(-h * .3)}h${r(-w * .2)}z` };
const artFirs = (b, L) => L.map(([x, h]) => artFir(x, b, h)).join('');
/* a full moon with its dark plains, in a ring of light (never rays: that is the sun) */
const artFullMoon = '<circle class="gh" cx="12" cy="12" r="10.600" stroke-width="1.200"/><circle class="f" cx="12" cy="12" r="7.400" stroke-width="0"/><g fill="#1a1712" opacity=".34"><circle cx="9.600" cy="9.500" r="2" stroke-width="0"/><circle cx="14.800" cy="11.600" r="1.400" stroke-width="0"/><circle cx="10.800" cy="14.800" r="1.700" stroke-width="0"/><circle cx="15.200" cy="15.400" r=".9" stroke-width="0"/></g>';
/* goggles that see in the dark: two tubes on an arm from the forehead, a strap to the sides; what they see glows in the
   lenses (gl: green for night vision, ember for heat) */
const artTubes = (gl, e) => `<path d="M12 9.200V4.500M8.500 4.500h7M2.300 11.500l2-.7M21.700 11.500l-2-.7M10.900 14h2.200"/><path d="M4.300 10.800q0-1.600 1.500-1.600h2.700q1.500 0 1.500 1.600M14 10.800q0-1.600 1.500-1.600h2.700q1.500 0 1.500 1.600"/><circle cx="7.200" cy="14.500" r="4.300"/><circle cx="16.800" cy="14.500" r="4.300"/><g fill="${gl}" stroke="${gl}" stroke-width=".8"><circle cx="7.200" cy="14.500" r="2"/><circle cx="16.800" cy="14.500" r="2"/></g>${e || ''}`;
/* somebody standing, feet at (x, y) */
const artMan = (x, y, s, c = 'f') => `<g class="${c}" transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-15" r="3"/><path d="M-2.200 0-3-5.500l-1.500-.3V-10q0-1.700 1.700-1.700h5.600Q4.500-11.700 4.500-10v4.200L3-5.500 2.200 0z"/></g>`;
/* the thing in the trees: long arms, high shoulders, two lit eyes */
const artMon = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="f" stroke-width="0" d="M12 1.800c2.100 0 3.400 1.600 3.300 3.800-.1 1.300-.5 2.300-1.100 3.100 3.300.4 5.500 1.500 6.300 4.400.7 2.800.4 5.500 1.200 8.700l-1.500-1.500-.3 2-1.200-2-1 1.500c.1-3.400-.2-5.600-1-7.400-.3 2.500-.7 5-.4 8h-2.500l-.7-4.500h-2.200l-.7 4.500H7.700c.3-3-.1-5.500-.4-8-.8 1.800-1.100 4-1 7.400l-1-1.500-1.200 2-.3-2-1.500 1.500c.8-3.200.5-5.900 1.200-8.700.8-2.900 3-4 6.300-4.400-.6-.8-1-1.800-1.100-3.100C8.600 3.400 9.900 1.800 12 1.800z"/><path class="e" stroke="#e8692b" stroke-width="1.700" d="m9.900 4.700 1.200.9M14.100 4.700l-1.200.9"/></g>`;
/* the Pale One: starved and bent, arms down to its shins, and nothing in its eye holes */
const artPale = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#e9eef0" fill="#e9eef0"><path stroke-width="0" d="M12.400 1.400c1.800 0 2.900 1.400 2.700 3.300-.2 1.900-1.200 3.500-2.500 3.500s-2.500-1.600-2.700-3.500c-.1-1.900.8-3.300 2.500-3.300zM9.600 8.700c1.600-.7 4.200-.7 5.800 0l-.9 4.300-.7 2.500h-2.700l-.7-2.500z"/><path fill="none" stroke-width="1.250" d="M9.800 9.300 7 13.200l-.8 5.300M15.200 9.300l2.800 3.900.8 5.300M11.400 15l-1.500 3.600.5 3.900H8.700M13.500 15l1.500 3.600-.5 3.900h1.700"/><path fill="none" stroke-width=".75" d="M6.200 18.300l-1.400 2.900M6.200 18.300l-.2 3.300M6.200 18.300l1 2.900M18.800 18.300l1.400 2.900M18.800 18.300l.2 3.300M18.800 18.300l-1 2.900"/><g fill="#14110d" stroke-width="0"><ellipse cx="11.400" cy="4.100" rx=".75" ry=".95"/><ellipse cx="13.700" cy="4.100" rx=".75" ry=".95"/><ellipse cx="12.550" cy="6.500" rx=".55" ry=".85"/></g></g>`;
/* the Skinwalker: a huge dead thing, humped, its skull hung low between its shoulders, its ribs bare */
const artSkin = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#c9b99f" stroke-width="0" d="M12 2.300c3.200-.8 6.200.4 7.700 2.900 1.500 2.400 1.700 5.200 1.900 8 .2 2.600.9 5 .8 8.300l-1.200-1.300-.6 1.800-1-1.700-1 1.300c.2-3-.4-5.400-1.500-7.600-.2 2.900.5 5.400.4 8.200h-3.700l-.6-4.300h-2.400l-.6 4.300H6.500c-.1-2.800.6-5.300.4-8.200-1.100 2.200-1.700 4.600-1.500 7.600l-1-1.300-1 1.700-.6-1.800-1.200 1.300c-.1-3.300.6-5.700.8-8.300.2-2.800.4-5.600 1.900-8C5.800 2.700 8.800 1.500 12 2.300z"/><path fill="none" stroke="#1a1712" stroke-width="1" stroke-linecap="round" d="M8 13.200c1.300.9 2.200 1.200 3.200 1.200M16 13.200c-1.300.9-2.200 1.200-3.200 1.200M8.300 15.400c1.200.7 2 .9 2.900.9M15.700 15.400c-1.200.7-2 .9-2.900.9"/><path fill="#ece4d2" stroke="#1a1712" stroke-width=".7" d="M12 4.600c1.900 0 3 1.200 2.900 2.900-.1 1.300-.9 1.800-1.100 2.900-.2 1.200-.7 2.200-1.800 2.200s-1.600-1-1.800-2.200c-.2-1.100-1-1.600-1.100-2.900C9 5.800 10.100 4.600 12 4.600z"/><g fill="#1a1712" stroke-width="0"><circle cx="10.700" cy="7.500" r=".85"/><circle cx="13.300" cy="7.500" r=".85"/></g></g>`;
/* the Shrike: torn wings on bare finger bones, and a carrion bird's skull hung low before them, its hooked beak open on needles */
const artShrike = (x = 0, y = 0, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#77707f" stroke-width="0" d="M9.700 7.300C8.800 4.800 6.600 2.300 3.700.700c.5 1.500.5 2.700.1 3.900C2.700 5.800 1.200 7.100.400 8.900c1-.3 1.700-.2 2.300.3-.9 2.200-1.500 4.700-1.300 7.700.7-1.100 1.400-1.700 2.200-1.800-.2 2.300.1 4.700 1.100 7.300.3-1.600.9-2.700 1.700-3.300.4.900.7 1.800.7 3 .9-2.600 2.100-4.900 3.100-6.300h3.600c1 1.400 2.200 3.700 3.100 6.300 0-1.200.3-2.100.7-3 .8.6 1.400 1.700 1.700 3.300 1-2.600 1.300-5 1.100-7.300.8.100 1.500.7 2.200 1.800.2-3-.4-5.500-1.300-7.700.6-.5 1.300-.6 2.300-.3-.8-1.800-2.300-3.100-3.400-4.300-.4-1.200-.4-2.400.1-3.900-2.900 1.600-5.100 4.100-6 6.600z"/><path fill="none" stroke="#2a262e" stroke-width=".65" stroke-linecap="round" d="M8.700 7.900C7.500 6.100 6 4.300 4.500 2.900M8.500 8.500C6.200 8 4 8 2 8.500M8.500 9.200c-2.400 1.100-4.400 3.100-6 5.600M8.800 10c-1.900 2.500-3.200 5.800-3.700 9.400M15.300 7.900c1.200-1.800 2.700-3.600 4.200-5M15.500 8.500c2.300-.5 4.500-.5 6.500 0M15.500 9.200c2.400 1.100 4.400 3.100 6 5.600M15.200 10c1.900 2.500 3.200 5.800 3.700 9.400"/><path fill="#ddd5c2" stroke="#15120e" stroke-width=".6" stroke-linejoin="round" d="M12 3.300c2.300 0 3.900 1.200 4.300 3-.2 1.500-1 2.300-1.900 3.100-.5 1.600-.6 3.200-.8 4.800l-.3 2.100-.8-.6-.1 4.900c-.1 1.100-.2 1.900-.4 2.700-.2-.8-.3-1.600-.4-2.700l-.1-4.900-.8.600-.3-2.100c-.2-1.600-.3-3.200-.8-4.800-.9-.8-1.700-1.600-1.900-3.100.4-1.800 2-3 4.300-3z"/><path fill="#15120e" stroke-width="0" d="M8.500 6.100l2.900 1.500c-.1 1.100-.6 1.700-1.300 1.700-.9 0-1.500-1.300-1.600-3.200zM15.500 6.100l-2.900 1.500c.1 1.100.6 1.700 1.300 1.700.9 0 1.500-1.300 1.600-3.200zM11.600 10.600l-.3 1.900.5-.3zM12.400 10.600l.3 1.900-.5-.3z"/><path fill="none" stroke="#15120e" stroke-width=".4" d="M10.700 13.200h.7M10.800 14.300h.6M12.600 13.200h.7M12.600 14.300h.6"/><path fill="#6b1710" stroke-width="0" d="M11.600 18h.8l-.1 2.200c-.1.900-.2 1.600-.3 2.200-.1-.6-.2-1.300-.3-2.200z"/><g fill="#dff1ff" stroke-width="0"><circle cx="10.250" cy="7.900" r=".42"/><circle cx="13.750" cy="7.900" r=".42"/></g></g>`;
/* each kind's own picture, by its letter (39b MTYPES) */
const MON_ART = {b: artMon, p: artPale, s: artSkin, f: artShrike};
const monArt = k => k == 'r' ? ACH_IC.dice : (MON_ART[k] || artMon)();
/* a setup's monsters in small: which kinds, how many (the dice when it is drawn) */
const mkArt = c => mcKinds(c).map(k => artSvg(monArt(k), 24, 24, 'pi')).join('');
/* nothing out there: only where it would stand, struck through */
const ART_NOMON = `<g opacity=".38">${artMon()}</g><path class="e" stroke-width="2.200" d="M4 4l16 16"/>`;
/* a pile of crates: how much there is, at a glance (none, 1, 3, 6, 10) */
const artPile = n => { if (!n) return '<path stroke-dasharray="2.200 2.600" d="M8 13.500h8v7H8z"/>';
  const k = [0, 7, 6.4, 5.8, 5.6][n], h = [0, 7, 6.2, 5.6, 4.9][n]; let d = ''; for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) d += `M${(12 - (n - r) * k / 2 + i * k + .4).toFixed(1)} ${(20.5 - r * h - h + .4).toFixed(1)}h${k - .8}v${h - .8}h${-(k - .8)}z`; return `<path class="f" stroke-width="0" d="${d}"/>` };

/* ---------- the five modes ---------- */
const MODE_ART = {
  classic: `<path d="M5 33h46" opacity=".5"/><g class="gh">${artMan(8, 33, .95, '')}${artMan(18, 33, .95, '')}${artMan(38, 33, .95, '')}${artMan(48, 33, .95, '')}</g>${artMan(28, 33, 1.5, 'ef')}`,
  night: `<g class="e"><path class="ef" d="M18 30a10 10 0 0 1 20 0z"/><path d="M28 15.500V9M17.500 19.500l-4.300-4.600M38.500 19.500l4.300-4.600"/></g><path class="f dm" stroke-width="0" d="${artFirs(33, [[5, 17], [11, 23], [16, 14], [41, 15], [46, 24], [52, 16]])}"/><path d="M3 33h50"/>`,
  hunt: `${artMon(14.300, 6, 1.14)}<g class="e"><circle cx="28" cy="18" r="16"/><path d="M28 0v6M28 32v4M10 18h6M40 18h6"/></g>`,
  reach: `<path class="f dm" stroke-width="0" d="${artFirs(33, [[5, 26], [12, 31], [18, 20], [38, 20], [44, 31], [51, 26]])}"/><path opacity=".7" d="M19 34c3.500-4 5.700-7 7-11M37 34c-3.500-4-5.700-7-7-11"/><g class="e"><path class="ef" d="M28 10.500c.5 2.300 3 3.500 3 6.300a3 3 0 0 1-6 0c0-1.500 1.200-2.400 1.700-3.500z"/><path d="M28 6V3M21.500 9l-2-2.200M34.500 9l2-2.200"/></g>`,
  obj: `<path d="M16 6h24v28H16zM23 6V3h10v3"/><g class="e" stroke-width="2.200"><path d="m20 13 2 2 3.500-4M20 21l2 2 3.500-4"/></g><path d="M29.500 13.500H36M29.500 21.500H36M29.500 29H36M20.500 27.500h3.500v3h-3.500z"/>`,
};

/* ---------- the five lands: the moon, a far wood, a nearer one, and what stands in front ---------- */
const LAND_SKY = (mx, my, r = 6) => `<circle cx="${mx}" cy="${my}" r="${r * 2.3}" fill="#e9e0c6" opacity=".09"/><circle cx="${mx}" cy="${my}" r="${r * 1.6}" fill="#e9e0c6" opacity=".1"/><circle cx="${mx}" cy="${my}" r="${r}" fill="#e9e0c6"/>`;
const artRow = (n, x0, x1, h0, h1, k) => Array.from({length: n}, (_, i) => [x0 + (x1 - x0) * i / (n - 1) + (i * 7 * k % 5) - 2, h0 + (h1 - h0) * ((i * 37 * k % 11) / 10)]);
const artGrass = (x0, x1, b, h, st) => { let d = ''; for (let x = x0, i = 0; x < x1; x += st, i++) { const t = h * (.6 + (i * 5 % 7) / 12), l = (i * 3 % 5) - 2; d += `M${x} ${b}q${(l * .2).toFixed(1)}-${(t * .6).toFixed(1)} ${l}-${t.toFixed(1)}` } return d };
const artHouse = (x, b, s = 1) => `<g transform="translate(${x} ${b}) scale(${s})"><path class="l3" d="M-9 0v-9l9-7 9 7V0z"/><path class="l4" d="M-11-8 0-17 11-8"/><path class="ef" stroke-width="0" d="M-5-7h4v4h-4zM2-7h4v7H2z"/></g>`;
const LAND_ART = [
  `${LAND_SKY(84, 13, 5.5)}<path class="l1" d="${artFirs(52, artRow(17, -2, 122, 26, 38, 1))}M0 50h120v16H0z"/><path class="l2" d="${artFirs(60, artRow(11, 2, 118, 38, 50, 3))}M0 58h120v8H0z"/><path class="l3" d="${artFirs(68, [[4, 58], [20, 50], [34, 40], [88, 42], [102, 54], [117, 60]])}"/><path class="mist" d="M34 62c10-4 20-4 26 0s18 3 28-1v5H34z"/>`,
  `${LAND_SKY(60, 14)}<path class="l1" d="${artFirs(50, artRow(15, -2, 122, 14, 24, 2))}M0 48q60-6 120 0v18H0z"/><path class="l2" d="M0 57q60-8 120 0v9H0z"/>${artHouse(62, 56, .95)}<path class="l4" d="M69 38c-2-3 2-4 0-8"/><path class="l3" d="${artFirs(67, [[3, 50], [16, 58], [30, 40], [94, 42], [106, 58], [118, 48]])}"/>`,
  `${LAND_SKY(34, 16, 7.500)}<path class="l1" d="M0 44q24-9 52-3t68-5v30H0z${artFirs(42, [[100, 11], [106, 14], [112, 10]])}"/><path class="l2" d="M0 53q34-7 66-2t54-4v19H0z"/><path class="l2" d="M85.500 53c.8-6 .5-9 .5-12h2.500c0 4 .2 7 1 12z"/><path class="l2" d="M87 24c7 0 11 4 11 9s-5 9-11 9-11-4-11-9 4-9 11-9z"/><path class="l4" d="${artGrass(2, 120, 66, 17, 4.200)}"/><path class="l3s" d="${artGrass(0, 120, 66, 12, 2.900)}"/>`,
  `${LAND_SKY(74, 14)}<path class="l1" d="${artFirs(48, artRow(8, -2, 56, 18, 28, 2))}M0 46q60-6 120 0v20H0z"/><path class="l2" d="M0 54q70-6 120-1v13H0z"/><path class="riv" d="M70 49c-8 3 5 5-4 8s-8 4-16 9h26c0-5 4-6 6-9s-8-4-8-8z"/><path class="l3" d="${artFirs(67, [[3, 56], [16, 48], [29, 56], [42, 36]])}"/><path class="l4" d="${artGrass(86, 120, 66, 15, 4)}"/>${artHouse(104, 53, .62)}`,
  `${LAND_SKY(26, 14)}<path class="l1" d="M0 46q60-7 120-1v21H0z${artFirs(46, [[4, 13], [10, 17], [16, 12], [112, 15], [118, 12]])}"/><g transform="translate(82 49)"><path class="l3" d="M-17 0v-14l6-9H11l6 9V0z"/><path class="l4" d="M-19-13.500l7-11H12l7 11M-6 0v-11H6V0M-6-11 6 0M6-11-6 0"/><path class="ef" stroke-width="0" d="M-2.500-19h5v4h-5z"/></g><path class="l2" d="M0 52q60-5 120-1v15H0z"/><path class="l4" d="M44 66 56 51M58 66l4-15M72 66l-3-15M86 66 76 51M100 66 83 51M114 66 90 51"/><path class="l4" d="M0 52h42M0 57h40M5 48v14M17 48v14M29 48v14M40 48v13"/>`,
].map(d => artSvg(d, 120, 66, 'land').replace('<svg', '<svg preserveAspectRatio="xMidYMax slice"'));
const landArt = i => LAND_ART[i] || LAND_ART[1];
/* the three ways in on the Play page, in the same woods: a camp with room round its fire, two on the path to a lit house, houses all over the valley */
const artFire = (x, b, s = 1) => `<g transform="translate(${x} ${b}) scale(${s})"><circle cy="-6" r="19" fill="#e8692b" opacity=".13"/><circle cy="-5" r="11" fill="#e8692b" opacity=".2"/><path class="ef" stroke-width="0" d="M0-15c.8 4 5.500 6 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2 1.100-3.300 2.100-4.500.4 1.500 1 2.200 1.800 2.400C-2-9.500-1.600-12.500 0-15z"/><path class="l4" stroke-width="1.600" d="M-7 1 7-1.500M-7-1.500 7 1"/></g>`;
const PLAY_ART = {
  cCreate: `${LAND_SKY(92, 12, 5)}<path class="l1" d="${artFirs(48, artRow(16, -2, 122, 16, 28, 2))}M0 46h120v20H0z"/><path class="l2" d="${artFirs(55, [[4, 40], [16, 46], [27, 34], [96, 36], [107, 46], [118, 40]])}M0 54q60-5 120 0v12H0z"/><path class="l3" d="M22 60 38 37l16 23z"/><path class="l4" d="m36.500 34.500 18 25.500M39.500 34.500 21.500 60"/><path fill="#e8692b" opacity=".5" d="m38 44 5.500 16h-11z"/>${artFire(72, 59, .95)}<g fill="#e9e0c6" opacity=".9">${artMan(90, 61, 1.05, '')}</g>`,
  cJoin: `${LAND_SKY(28, 13, 5.500)}<path class="l1" d="${artFirs(48, artRow(16, -2, 122, 16, 27, 3))}M0 46h120v20H0z"/><path class="l2" d="M0 53q60-7 120 0v13H0z"/><path class="riv" opacity=".35" d="M83 53c-9 3-2 5-14 7s-20 3-26 6h22c8-3 14-4 20-6s2-4 4-7z"/>${artHouse(88, 54, 1.25)}<path class="l4" d="M97 31c-2-3 2-4 0-8"/><path class="l3" d="${artFirs(67, [[3, 52], [15, 60], [109, 44], [119, 56]])}"/><g fill="#e9e0c6" opacity=".9">${artMan(46, 63, 1.1, '')}${artMan(56, 61, 1, '')}</g>`,
  cOpen: `${LAND_SKY(60, 12, 5.500)}<path class="l1" d="M0 40q28-12 58-3t62-6v35H0z${artFirs(40, [[6, 15], [13, 20], [21, 13], [98, 14], [106, 20], [114, 15]])}"/>${artHouse(41, 40, .5)}${artHouse(80, 39, .55)}<path class="l2" d="M0 52q36-9 68-1t52-4v19H0z"/>${artHouse(24, 53, .85)}${artHouse(98, 52, .8)}${artFire(62, 57, .62)}<path class="l3" d="${artFirs(68, [[3, 44], [12, 32], [109, 34], [118, 48]])}M0 62q60-5 120 0v4H0z"/>`,
};

/* ---------- symbols (the achievements' and the hands' own drawings where there is one already) ---------- */
const setupArtList = () => { const A = ACH_IC, K = KIT_IC, S = d => artSvg(d), wide = (d, w = 36) => artSvg(d, w, 24, 'ti wide');
  const run = '<circle cx="14.500" cy="4.200" r="2.100"/><path d="M7 10.500l4.300-2.700 3.200 1.700 1.300 3 3.200.8M11.300 8l-1.600 5.300 4 2.700-.4 5.500M9.600 13.500l-1.800 3.700-4.300.6"/>';
  const cloud = '<path d="M7 14a4 4 0 0 1 .4-8 5 5 0 0 1 9.400 1.300A3.400 3.400 0 0 1 17 14z"/>', no = '<path class="e" d="M4 4l16 16"/>';
  const star = (x, y) => `<path class="ef" stroke-width=".6" d="M${x} ${y - 3}l.9 2 2.200.2-1.700 1.400.5 2.100-1.900-1.100-1.900 1.100.5-2.100-1.700-1.400 2.200-.2z"/>`;
  const bot = x => `<circle cx="10" cy="8.500" r="3.500"/><path d="M3.500 20.500c.8-3.900 3.300-6 6.500-6s5.700 2.100 6.500 6"/>${x}`;
  const people = n => wide(Array.from({length: n}, (_, i) => artMan(18 + (i - (n - 1) / 2) * 11, 21.500, 1.05)).join(''));
  const claws = n => S(Array.from({length: n}, (_, i) => { const x = 12 + (i - (n - 1) / 2) * 5.500; return `<path class="e" stroke-width="2.400" d="M${x - 1.2} 4c2 4.500 2.600 10 1.400 16"/>` }).join(''));
  const flare = (x, s, T) => wide((T.length ? `<path class="f dm" stroke-width="0" d="${artFirs(18, T)}"/>` : '') + `<path stroke-width="1.900" stroke-dasharray=".1 3.200" d="M9 21.500H${x}"/>${artMan(4.800, 22, .95)}<g class="e" transform="translate(${x} 22) scale(${s})"><path class="ef" d="M0-10.500c.6 2.600 3.400 4 3.400 7.100a3.400 3.400 0 0 1-6.800 0c0-1.700 1.300-2.700 1.900-4z"/><path d="M0-15.500v-2.300M-5.200-13l-1.600-1.700M5.200-13l1.600-1.700"/></g>`);
  /* the two seasons: the sun, a snowflake */
  const seaArt = [S('<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'), S('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>')];
  const pile = [0, 1, 2, 3, 4].map(n => S(artPile(n)));
  const L = {
    sMode: Object.fromEntries(Object.entries(MODE_ART).map(([k, d]) => [k, artSvg(d, 56, 36, 'ti mode')])),
    sMap: LAND_ART,
    sLast: [, people(1), people(2), people(3)],
    /* somebody, the way, and the flare at its end: further and smaller, with more woods in between */
    sFlares: [, flare(16.500, 1.15, []), flare(22.500, .95, [[13.500, 8]]), flare(27.500, .8, [[12, 9], [18.500, 7]]), flare(32, .62, [[11, 10], [17, 8.500], [22.500, 7], [27, 5.500]])],
    sAll: {...pile, x: S(A.gear || '<path d="M5 7h14M5 12h14M5 17h14"/><circle class="ef" cx="9" cy="7" r="2"/><circle class="ef" cx="15" cy="12" r="2"/><circle class="ef" cx="8" cy="17" r="2"/>')},
    sRole: {h: S(run), e: S(A.dice), m: S(artMon())},
    /* alone the same three say what you play as: Hunted, Monster, Either */
    sWho: {rand: S(A.dice), me: S(A.person).replace('"ti"', '"ti fr"') + S(artMon()).replace('"ti"', '"ti al"'), ai: S('<rect x="6" y="6" width="12" height="12" rx="2.500"/><path d="M9.500 6V3M14.500 6V3M9.500 21v-3M14.500 21v-3M6 9.500H3M6 14.500H3M21 9.500h-3M21 14.500h-3"/><path class="ef" d="M9.200 11h1.300M13.500 11h1.300" stroke-width="2.200"/>').replace('"ti"', '"ti fr"') + S(run).replace('"ti"', '"ti al"')},
    sMon: [S(ART_NOMON), S(artMon()), wide(artMon(0, 2.500, .88) + artMon(15.500, 2.500, .88)), wide(artMon(0, 3.500, .84) + artMon(14, 3.500, .84) + artMon(28, 3.500, .84), 48)],
    sTough: [claws(1), claws(2), claws(3), S(A.skull)],
    /* less and less moon */
    sDark: [S(artFullMoon), S('<path class="f" d="M18.500 14.200A7.300 7.300 0 1 1 9.600 5a6 6 0 0 0 8.900 9.200z"/>'), S('<path class="f" stroke-width=".6" d="M14 4.800a7.500 7.500 0 1 0 0 14.400 7.220 7.220 0 1 1 0-14.400z"/>'), S('<circle cx="12" cy="12" r="7.500" fill="#000" stroke-dasharray="2 3.200" opacity=".75"/>')],
    sSea: seaArt,
    sWx: [S('<path d="M4 9a5 5 0 0 1 9-3M13 2v4H9M20 15a5 5 0 0 1-9 3M11 22v-4h4"/>'), S('<path d="M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500zM17 3.500v3M15.500 5h3M20.500 9v2M19.500 10h2"/>'), S(cloud + '<path class="e" d="M8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>'), S('<path d="M7 13a4 4 0 0 1 .4-8 5 5 0 0 1 9.400 1.300A3.400 3.400 0 0 1 17 13"/><path class="e" d="M12.500 11l-3 5h4l-2.500 5"/>'), S('<path d="M4 8h11M18 8h2M4 12h3M10 12h10M4 16h9M16 16h4M7 20h9"/>'), S(cloud + '<path class="e" stroke-width="2.200" d="M8 17.500v.01M12.500 17v.01M17 17.500v.01M10 21v.01M15 21v.01"/>'), S('<path d="M3 8h10.500a2.500 2.500 0 1 0-2.400-3.200M3 12h15.500a2.700 2.700 0 1 1-2.600 3.500"/><path class="e" stroke-width="2.200" d="M4 16.500v.01M9 16v.01M6.500 20v.01M12 19.500v.01M20 7v.01M17.500 20.500v.01"/>')],
    /* people seen from above: together, spread, all over */
    sSpr: [S('<circle class="ef" stroke-width="0" cx="12" cy="12" r="1.900"/><circle class="f" stroke-width="0" cx="8" cy="9.5" r="1.900"/><circle class="f" stroke-width="0" cx="16" cy="9.5" r="1.900"/><circle class="f" stroke-width="0" cx="8.5" cy="15" r="1.900"/><circle class="f" stroke-width="0" cx="15.5" cy="15" r="1.900"/>'), S('<circle class="ef" stroke-width="0" cx="12" cy="12" r="1.900"/><circle class="f" stroke-width="0" cx="6" cy="7" r="1.900"/><circle class="f" stroke-width="0" cx="18" cy="7" r="1.900"/><circle class="f" stroke-width="0" cx="6.5" cy="17.5" r="1.900"/><circle class="f" stroke-width="0" cx="17.5" cy="17.5" r="1.900"/>'), S('<circle class="ef" stroke-width="0" cx="12" cy="13" r="1.600"/><circle class="f" stroke-width="0" cx="2.5" cy="4" r="1.600"/><circle class="f" stroke-width="0" cx="21.5" cy="3" r="1.600"/><circle class="f" stroke-width="0" cx="3" cy="20.5" r="1.600"/><circle class="f" stroke-width="0" cx="21" cy="21" r="1.600"/>')],
    sComp: [S(bot('<path class="e" d="M17 4.500a2.200 2.200 0 1 1 3 2c-.7.4-.9.8-.9 1.700M19.100 11h.01"/>')), S(bot('')), S(bot('<path class="ef" d="m19 3 1 2.300 2.500.2-1.900 1.600.6 2.400-2.200-1.300-2.200 1.300.6-2.400-1.900-1.600 2.500-.2z"/>'))],
    /* how many of the legendary things lie out there: struck out, then one to four marks (40b MG_ODDS has their order) */
    sLeg: Object.fromEntries(MG_ODDS.map(([v], n) => [v, S('<path d="m12 2.200 2.300 4.900 5.300.7-3.900 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.900-3.700 5.300-.7z"/>' + (n ? [0, 1, 2, 3].map(i => `<rect class="${i < n ? 'ef' : 'gh'}" x="${3.3 + i * 4.600}" y="19.500" width="3.200" height="2.600" rx=".7" stroke-width=".8"/>`).join('') : no))])),
    /* one, two, three, five people; no end of them */
    sLives: {...Object.fromEntries([1, 2, 3, 5].map(n => [n, wide(Array.from({length: n}, (_, i) => artMan((n > 3 ? 4.5 : 6) + i * (n > 3 ? 8.300 : 11), 21.500, n > 3 ? .85 : 1)).join(''), (n > 3 ? 9 : 12) + (n - 1) * (n > 3 ? 8.300 : 11))])), 0: S('<path class="e" stroke-width="2.200" d="M12 12c-2-2.700-3.600-4-5.500-4a4 4 0 0 0 0 8c1.900 0 3.500-1.300 5.500-4s3.600-4 5.500-4a4 4 0 0 1 0 8c-1.900 0-3.500-1.300-5.500-4z"/>')},
    /* what people start with: anything (a gun and a torch), no guns, their gun (either one), one light or a flare gun, nothing at all: an empty hand */
    sKit: {0: wide(`<g transform="translate(0 1)">${K.revolver}</g><g transform="translate(15.500 0)">${K.torch}</g>`), 1: wide(`<g transform="translate(0 1)"><g class="gh">${K.revolver}</g>${no}</g><g transform="translate(15.500 0)">${K.torch}</g>`), 5: S(K.none), 6: S(K.torch), 7: S(K.flashlight), 8: S(IC.signal), 9: wide(`<g transform="translate(0 -4)">${K.revolver}</g><g transform="translate(13 7)">${K.shotgun}</g>`)},
  };
  for (const [k] of AMTS) L['s_' + k] = pile;
  return L };
/* the Gatling gun: six barrels in two bands, its body, a grip and the belt that feeds it */
const MG_IC = '<path d="M10 8.500h11.500M10 11h11.500M10 13.500h11.500M13.500 7.500v7M19 7.500v7M10 6.500v9H4v-9zM4 9H2M6.500 6.500V4h3M5.500 15.500 4.500 20h2.700l1-4.500"/>';
/* the small symbol in front of a row's name, and in front of a switch; by the id of the row's choice or of the switch */
const setupMarks = () => ({sLen: ACH_IC.hourglass, sMax: ACH_IC.people, sGoals: ACH_IC.flag, sFlares: ACH_IC.flame, sWake: ACH_IC.moon, s_nb: ACH_IC.cabin, s_nw: ACH_IC.axe, s_na: ITEM_ART.rounds, s_nm: ACH_IC.cross, s_ng: ACH_IC.helmet, s_nl: KIT_IC.flashlight,
  tFill: '<circle cx="9" cy="8.500" r="3.300"/><path d="M3 20c.7-3.600 3-5.600 6-5.600s5.300 2 6 5.600"/><path class="e" d="M18.500 6v6M15.500 9h6"/>', tLate: ACH_IC.door, tMonBack: '<path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700"/><path d="M19.800 3v4.300h-4.300"/><path class="e" d="M9.300 12.300l2 2 3.600-4"/>', tSec: '<path d="M3 10.500c2.400 3.400 5.400 5 9 5s6.600-1.600 9-5"/><path d="m5.800 13.600-1.700 2.200M12 15.500v2.900M18.200 13.600l1.700 2.200"/>', tFF: ACH_IC.aim, tFFM: ACH_IC.claw || ACH_IC.aim, tBoot: '<circle cx="9" cy="8.500" r="3.300"/><path d="M3 20c.7-3.600 3-5.600 6-5.600s5.300 2 6 5.600"/><path class="e" d="M16.500 6.500l5 5M21.500 6.500l-5 5"/>', tAutob: ACH_IC.hourglass, sLives: ACH_IC.cross, sLeg: MG_IC, tSpec: ACH_IC.eye, tMnv: ACH_IC.flame});
/* ---------- the things to find ---------- */
const ITEM_ART = {
  fshell: '<rect x="6" y="5" width="5" height="11" rx="1"/><path class="f" d="M5.500 16h6v3h-6z"/><rect x="13.500" y="5" width="5" height="11" rx="1"/><path class="f" d="M13 16h6v3h-6z"/>', flare: '<path d="m5 19 8-8 2 2-8 8zM11 13l2 2"/><path class="ef" d="M17.500 3.500l.6 2.400 2.400.6-2.400.6-.6 2.400-.6-2.400-2.400-.6 2.400-.6z"/>',
  fork: '<path d="M5 20.500 13.500 12M10.500 9c-.7 2 0 3.600 1.500 5 1.400.900 2.700.9 4.300.2M10.500 9l4.300-5M13.500 12l4.800-5.200M16.300 14.200l4.700-4.300"/>',
  knife: '<path d="M3.500 20.500 9 15M7.800 13.700l3 3M9.300 14.700 18.500 5c1.500-1.500 2.500-1.500 2.500-1.500s0 3.500-2.500 6.500l-7.200 6.200z"/>',
  machete: '<path d="M3 21l5-5M6.800 14.800l2.600 2.600M8.200 15.800 17.500 4c2.800-1.200 4.300 1.500 3 4L10 17.200z"/>',
  spear: '<path d="M3 21 16 8M14.500 9.500 16 5l5-2-2 5-4.500 1.500zM13.800 11.800l-1.600-1.600"/>',
  bat: '<path d="M3.200 19.600l1.200 1.200M4 20 9.500 13.800 16.500 4.800c1.200-1.600 3.300-1.400 4 .1.500 1 .2 2.200-.8 3L10.700 15 4 20zM7.700 14.200l2.200 2.200"/>',
  bar: '<path d="M4.500 21 15.500 6.500c1.300-1.700 3.800-1.300 4.200.7l.3 1.600M4.500 21l-1.300-2.400M4.500 21l2.700-.4M17.800 5.400 19 8.700"/>',
  rounds: '<path d="M4 20.500v-9c0-2.500.8-4.200 2-5.500 1.200 1.300 2 3 2 5.500v9zM10 20.500v-9c0-2.500.8-4.200 2-5.500 1.200 1.300 2 3 2 5.500v9zM16 20.500v-9c0-2.500.8-4.200 2-5.500 1.200 1.300 2 3 2 5.500v9z"/><path class="e" d="M4 11.500h4M10 11.500h4M16 11.500h4"/>',
  rrounds: '<path d="M5 20.500V9l1.700-5L8.400 9v11.500zM10.300 20.500V9L12 4l1.700 5v11.500zM15.600 20.500V9l1.700-5L19 9v11.500z"/>',
  shells: '<path d="M5 20.500V6.500c0-1 .7-1.500 1.500-1.500h2c.8 0 1.500.5 1.500 1.500v14zM14 20.500V6.500c0-1 .7-1.500 1.500-1.500h2c.8 0 1.500.5 1.500 1.500v14z"/><path class="e" d="M5 16h5M14 16h5"/>',
  /* a leg with a strap round it, and the rod that twists the strap tight */
  tq: '<path d="M7.500 2v19h13c0-2.900-2-4.200-6-4.800V2"/><path class="f" stroke-width="0" d="M5.300 5.800h11.400v6.400H5.300z"/><path class="e" stroke-width="2.600" d="M2.500 9h17"/>',
  /* a small fire on two logs */
  fkit: '<path d="M4 21 20 17.500M4 17.500 20 21"/><path class="f" d="M12 3c.6 3 4.500 4.800 4.500 8.700a4.500 4.500 0 0 1-9 0c0-1.700.9-2.700 1.700-3.700.3 1.200.8 1.800 1.500 2C10.300 7.500 10.500 5 12 3z"/>',
  walkie: '<path d="M7 8.500h10v12.500H7zM9.500 8.500V2.500M14 8.500V6.500h1.500v2"/><path class="e" d="M9.500 15h5M9.500 17.500h5"/><path class="f" d="M9.500 10.500h5v2.300h-5z"/>',
  nvg: artTubes('#9fd873'), thg: artTubes('var(--em)'),
  duo: artTubes('#9fd873') + '<circle cx="12" cy="6.500" r="2.300" fill="var(--em)" stroke="var(--em)"/>',
  /* a breast plate with its shoulders */
  lmg: MG_IC,
  armor: '<path d="M8 4.500c1 1.600 2.300 2.300 4 2.300s3-.7 4-2.300l2.200 1.300c-.5 2.500 0 4.700.3 6.700.3 2.500-.5 5-1.500 7-1.600.7-3.300 1-5 1s-3.400-.3-5-1c-1-2-1.800-4.500-1.500-7 .3-2 .8-4.200.3-6.700z"/><path class="e" d="M6.500 14.500q5.500 1.800 11 0M7 17.500q5 1.500 10 0"/><path d="M5.800 5.800 2.500 8v5l3 .5M18.200 5.800 21.500 8v5l-3 .5"/>',
};
for (const k of ['knife', 'machete', 'spear', 'bat', 'bar', 'fork']) KIT_IC[k] = ITEM_ART[k];/* (the start list, 93-customize) */ KIT_IC.axe = '<path d="M6 21 15 6M12.500 4.500c2.500-1.500 5.500-.5 7.500 2-1.500.3-3.500 1.500-4.500 3.500l-4.500-2.700z"/>';
const itemArt = k => artSvg(ITEM_ART[k] || {shotgun: KIT_IC.shotgun, rifle: KIT_IC.rifle, revolver: KIT_IC.revolver, axe: ACH_IC.axe, flash: KIT_IC.flashlight, torch: KIT_IC.torch, med: ACH_IC.cross, helm: ACH_IC.helmet, decoy: KIT_IC.decoy, map: KIT_IC.map}[k] || ACH_IC.star);

/* ---------- rows into tiles ---------- */
/* the name a choice goes by (its picture and the small line under it left out) */
const tileName = b => { if (!b) return ''; const n = b.querySelector('.tn'); return n ? n.textContent : (b.firstChild || b).textContent };
const tileRename = (b, t) => { const n = b.querySelector('.tn') || b.firstChild; if (n.textContent != t) n.textContent = t };
function tileUp(g, A) {
  g.classList.replace('seg', 'tl'); g.classList.add(A ? g.id == 'sMap' ? 'pic' : 'sym' : 'num');
  for (const b of g.querySelectorAll('button[data-v]')) {
    const sm = b.querySelector('small'), n = el('span', 'tn', [...b.childNodes].filter(c => c != sm).map(c => c.nodeType == 1 && c.tagName == 'svg' ? '' : c.textContent).join('').trim());
    b.textContent = ''; b.type = 'button'; if (A && A[b.dataset.v]) b.innerHTML = A[b.dataset.v]; b.append(n); if (sm) b.append(sm);
  }
}
function setupArt() {
  if (setupArt.on) return; setupArt.on = 1; partHeads();   // (94h-setup-parts)
  const L = setupArt.L = setupArtList(), M = setupMarks();
  for (const k in PLAY_ART) $(k).querySelector('.cpic').innerHTML = artSvg(PLAY_ART[k], 120, 66, 'land').replace('<svg', '<svg preserveAspectRatio="xMidYMax slice"');
  { const a = $('amts').querySelector('.amtw'); if (!a) $('amts').insertAdjacentHTML('afterbegin', '<div class="f amth" aria-hidden="true"><span></span><div class="amtw">' + AMT_N.map(n => '<span>' + n + '</span>').join('') + '</div></div>') }   // the words of the five amounts once, over their columns
  for (const g of document.querySelectorAll('#hostOnly .seg,#advO .seg,#roleRow .seg,#psec .seg')) {
    tileUp(g, L[g.id]);
    const n = g.parentNode.querySelector(':scope>span'); if (n && M[g.id]) n.insertAdjacentHTML('afterbegin', artSvg(M[g.id], 24, 24, 'tm'));
  }
  for (const t of document.querySelectorAll('#hostOnly .tog,#advO .tog,#psec .tog')) if (M[t.id]) t.insertAdjacentHTML('afterbegin', artSvg(M[t.id], 24, 24, 'tm'));
}
/* drawn once, when the page has loaded and before anyone can get here (lobbyUI asks too, for a page that opens in a lobby) */
setTimeout(setupArt);

/* ---------- the people in the lobby: what somebody is or wants to be, as a symbol with its word ----------
   Where there is no room for the words (a narrow list, or five people and more: .many in ui-play2-lobby.css) the symbol stays: a runner, dice,
   the monster; and a crown on the host. k: h, e, m. */
function lobMark(k, words, c) {
  const s = el('span', c); if (!words) return s;
  s.innerHTML = (setupArt.L || (setupArt.L = setupArtList())).sRole[k].replace('"ti"', '"pi"'); s.append(el('span', 'tx', words)); s.title = words; return s;
}
function lobHost() { const h = el('small', 'hst'); h.innerHTML = artSvg(ACH_IC.crown, 24, 24, 'pi'); h.append(el('span', 'tx', 'host')); h.title = 'Host'; return h }

/* ---------- the night as it is set up, in one picture (two columns only: beside the choices, above Start) ----------
   The land under tonight's moon and weather, the mode, and the few numbers that matter; on a big screen also what is set
   under Advanced options (.tnr), as symbols. */
/* a land under a night's moon and weather: .sky with data-d and data-w round it (setup4-tiles.css) */
const skyArt = map => landArt(map).replace('xMidYMax slice', 'xMidYMax meet') + '<i></i>';
function toniteUI(c, o, max, who) {
  const T = $('tonite'), map = o.map ?? 1, dark = o.dark ?? 1, wx = o.wx | 0, sea = seaOf(o), k = [map, dark, wx, sea].join(), A = setupArt.L;
  if (T.dataset.k != k) {
    T.dataset.k = k; T.dataset.d = dark; T.dataset.w = wx; T.dataset.s = sea ? 'w' : ''; T.classList.add('sky');
    T.innerHTML = '<div class="tnp">' + skyArt(map) + '</div><div class="tnt"><b></b><span></span><span></span></div><div class="tnr"></div>';
  }
  const M = MODES[c.mode] || MODES.classic, n = setMon(c), L = T.querySelectorAll('.tnt>*');
  const say = [M.n, [ownTxt(c), (MAP_TYPES[map] || MAP_TYPES[1])[0]].filter(Boolean).join(' · ').replace(/^./, x => x.toUpperCase()), max + ' players · ' + monTxt(n)];
  say.forEach((t, i) => { if (L[i].textContent != t) L[i].textContent = t });
  /* the night, the weather, how much there is, the bots: read from the tiles themselves */
  const am = amtAll(amtUp({...o})), R = [['Night', 'sDark', dark], ['Season', 'sSea', sea], ['Weather', 'sWx', wx], ['Gear', 'sAll', am], ['Bots', 'sComp', o.comp ?? 1]], rk = R.map(r => r[2]).join(), B = T.querySelector('.tnr');
  if (B.dataset.k != rk) { B.dataset.k = rk; B.innerHTML = ''; for (const [t, id, v] of R) { const d = el('div'); d.innerHTML = (A[id] || {})[v] || ''; const w = el('span', null, tileName($(id).querySelector(`[data-v="${v}"]`))); w.prepend(el('small', null, t)); d.append(w); B.append(d) } }
}

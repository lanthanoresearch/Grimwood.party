/* ===== The month, and the season it is in =====
   One choice in the game's setup (opt.mo, beside the weather), the same for every player and for whoever joins late
   (docs/work/seasons.md). 1..12 a month, 0 the real date (the host's page writes today's month into opt.md when the game
   is made: moStamp), nothing: July, the woods as they always were. seaSet() reads it at the very start of making a world
   (loadWorld, 90-menu-ui); everything that looks, sounds or plays differently asks season() and keeps no choice of its own.
     December, January, February: WINTER. Snow, bare trees, ice, tracks, breath, and the cold (55-modes).
     June, July, August: SUMMER, and SEA.b is null: exactly the summer programs and meshes, at no cost.
     The months between are SUMMER in everything that plays (no cold, no snow, no ice) and only look different: SEA.b
     (19b-between).
   The woods stand in the same places all year: trunks, rocks, houses, water and ground heights are the same numbers. */
const SUMMER = 0, WINTER = 1, MO_DEF = 7;
const SEA = {n: SUMMER, m: MO_DEF, b: null, names: ['Summer', 'Winter'],
  mo: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  /* the weathers each season has (WX_NAMES in 31b): what the setup shows, and all it lets through */
  wx: [[0, 1, 2, 3, 4], [0, 1, 5, 6, 2, 4]],
  /* the same weather under its winter name */
  wxn: [{}, {2: 'Sleet', 4: 'Icy fog'}]};
const season = () => SEA.n;
/* the month a setup names: 1..12 (0: the real date) */
const moPick = o => o && +o.mo >= 0 && +o.mo <= 12 && o.mo != null ? +o.mo | 0 : MO_DEF;
const moOf = o => moPick(o) || clamp(+(o && o.md) | 0, 0, 12) || new Date().getMonth() + 1;
/* the setup as it is played: with the real date, the month it was made in stays with it, whoever joins and whenever */
const moStamp = o => moPick(o) ? o : {...o, md: new Date().getMonth() + 1};
const moSea = m => m == 12 || m < 3 ? WINTER : SUMMER;
const seaOf = o => moSea(moOf(o));
/* the month in words where it is worth a word: not for the usual one */
const moSay = o => moPick(o) == MO_DEF ? '' : SEA.mo[moOf(o) - 1];
/* a weather this season has, else Changing */
const seaWx = (sea, wx) => SEA.wx[sea].includes(+wx) ? +wx : 0;
const seaWxName = (sea, wx) => SEA.wxn[sea][wx] || WX_NAMES[wx] || WX_NAMES[0];
/* the setup with this month in it: the weather follows, so nobody plans a thunderstorm in the snow */
const moSet = (o, mo) => { const p = {...o, mo}; delete p.md; p.wx = seaWx(seaOf(p), o.wx | 0); return p };
/* the season of the world about to be made */
function seaSet(m) { SEA.m = m; SEA.n = moSea(m); SEA.b = SEA.n ? null : BETW[m] || null; ICE.on = SEA.n; iceReset(); WILS[4].k = SEA.n ? 'fox' : 'coon'/* raccoons sleep through it (34) */ }

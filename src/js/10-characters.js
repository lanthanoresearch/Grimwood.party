/* Characters: sculpted from distance fields, skinned, then driven by foot-planting IK (no canned walk cycle) */
const BN=48,MK=1.42;/* bones: the 18 below, then 15 finger bones per hand (18..32 left, 33..47 right) *//* monster is sculpted at 2.45 m and lives at 1.42x: about twice a person */
/* people's joints: placeholders until the baked body (assets/models/human.bin) replaces them at boot */
const HJ={pel:[0,.96,0],spi:[0,1.08,-.005],che:[0,1.28,-.01],nec:[0,1.5,-.02],hea:[0,1.585,0],shL:[.185,1.44,-.015],elL:[.335,1.19,-.025],wrL:[.45,.965,.015],haL:[.488,.89,.028],hiL:[.095,.93,0],knL:[.105,.505,.02],anL:[.112,.095,-.02],baL:[.12,.028,.115]};
const HUG=.6;const MJ={pel:[0,1.08,0],spi:[0,1.26,-.02],che:[0,1.58,-.04],nec:[0,1.93,.03],hea:[0,2.02,.16],shL:[.43,1.82,-.03],elL:[.68,1.23,-.09],wrL:[.83,.60,.02],haL:[.88,.43,.05],hiL:[.185,1.05,0],knL:[.25,.60,.14],anL:[.25,.23,-.10],baL:[.26,.05,.10]};
for(const J of[HJ,MJ])for(const k of Object.keys(J))if(k.endsWith('L'))J[k.slice(0,-1)+'R']=[-J[k][0],J[k][1],J[k][2]];
/* bones: 0 pel 1 spi 2 che 3 nec 4 hea | 5 uaL 6 faL 7 haL | 8 9 10 R | 11 thL 12 shL 13 ftL | 14 15 16 R | 17 jaw */
function prims(){const p=[],c=(a,b,ra,rb,bone,mat,k=.03,o={})=>{p.push({a,b,ra,rb,bone,mat,k,...o})},m=(a,b,ra,rb,bone,mat,k,o)=>{c(a,b,ra,rb,bone,mat,k,o);const f=v=>[-v[0],v[1],v[2]];c(f(a),f(b),ra,rb,bone>=11&&bone<17||bone>=5&&bone<11?bone+3:bone,mat,k,o)};return{p,c,m}}
/* mats: 0 skin 1 jacket 2 pants 3 boots 4 glove 5 hat 6 hair 7 shirt 8 eye 9 belt 10 lips 11 tooth/claw 12 dark flesh */
function monsterBody(){const{p,c,m}=prims(),J=MJ;
 c([0,1.06,0],[0,1.16,-.02],.19,.19,0,0,.08,{s:[1.2,1,.95]});c([0,1.2,.01],[0,1.42,.02],.205,.225,1,0,.09,{s:[1.1,1,.95]});c([0,1.5,-.02],[0,1.76,-.05],.27,.30,2,0,.1,{s:[1.2,1,.92]});
 for(let i=0;i<3;i++)m([.05,1.2+i*.1,.205+i*.012],[.11,1.21+i*.1,.19+i*.012],.05,.045,1,0,.02);
 m([.11,1.66,.21],[.31,1.76,.13],.125,.11,2,0,.04);m([.2,1.36,-.1],[.36,1.68,-.1],.10,.15,2,0,.08);m([.08,1.95,-.06],[.34,1.9,-.06],.14,.15,2,0,.08);m([.1,1.8,-.2],[.28,1.6,-.2],.1,.1,2,0,.07);
 for(let i=0;i<9;i++){const y=1.15+i*.095,z=-.19-.11*sin(min(1,i/6)*PI*.5)+(i>6?(i-6)*.05:0);c([0,y,z],[0,y+.01,z-.035],.04,.018,i<2?1:2,0,.03)}
 m(J.shL,[.46,1.80,-.03],.185,.18,5,0,.07);m([.45,1.78,-.03],[.60,1.42,-.06],.15,.135,5,0,.06);m([.52,1.62,.04],[.60,1.42,.0],.095,.09,5,0,.05);m([.53,1.62,-.12],[.63,1.36,-.15],.10,.08,5,0,.05);m([.60,1.42,-.06],J.elL,.125,.11,5,0,.05);m([.70,1.24,-.16],[.70,1.24,-.16],.05,.05,6,0,.04);
 m(J.elL,[.735,1.02,-.04],.125,.155,6,0,.05);m([.74,1.06,.04],[.78,.84,.03],.10,.08,6,0,.05);m([.735,1.02,-.04],J.wrL,.15,.088,6,0,.05);for(let i=0;i<3;i++)m([.70+i*.035,1.08,.07-i*.09],[.80,.68,.05-i*.045],.028,.018,6,0,.03);
 m(J.wrL,J.haL,.092,.10,7,0,.04,{});m([.87,.43,-.02],[.88,.41,.14],.06,.058,7,0,.03);for(let i=0;i<4;i++){const z=-.045+i*.066,f=i==0?.85:1,a=[.885,.41,z],b=[.925,.29*1,z+(i-1.5)*.012+.02],d=[.905,.19+(i==0?.03:0),z+(i-1.5)*.02+.05],e=[.875,.09+(i==0?.03:0),z+(i-1.5)*.022+.085];m(a,b,.039*f,.034*f,7,0,.015);m(b,d,.035*f,.028*f,7,0,.008);m(d,e,.026*f,.0016,7,11,.004)}m([.84,.50,.10],[.82,.37,.19],.042,.033,7,0,.02);m([.82,.37,.19],[.80,.26,.235],.028,.0016,7,11,.004);
 m(J.hiL,[.225,.82,.07],.165,.135,11,0,.08);m([.21,.9,-.08],[.23,.75,-.02],.10,.08,11,0,.06);m([.225,.82,.07],J.knL,.135,.085,11,0,.05);m([.25,.61,.2],[.25,.59,.2],.045,.045,11,0,.03);m(J.knL,[.255,.43,-.02],.085,.095,12,0,.03);m([.255,.43,-.02],J.anL,.09,.052,12,0,.04);
 m([.25,.24,-.15],[.25,.2,-.13],.05,.05,13,0,.03);m(J.anL,[.26,.08,.06],.055,.062,13,0,.03);for(let i=0;i<4;i++){const x=.2+i*.04,q=(i-1.5)*.024;m([x,.06,.08],[x+q,.04,.19],.036,.026,13,0,.018);m([x+q,.04,.19],[x+q*1.3,.012,.26],.021,.002,13,11,.004)}
 c([0,1.82,-.04],J.hea,.17,.125,2,0,.08);return p}
function monsterHead(){const{p,c,m}=prims(),H=4,W=17;
 c([0,2.0,-.02],[0,2.17,.03],.11,.085,3,0,.04);m([.04,2.33,.05],[.09,2.28,.02],.03,.035,H,0,.04);
 c([0,2.29,.05],[0,2.27,.13],.098,.085,H,0,.05,{s:[.84,1,1.1]});c([0,2.235,.17],[0,2.2,.29],.062,.042,H,0,.05,{s:[.95,.9,1]});m([.03,2.292,.19],[.082,2.275,.12],.03,.028,H,0,.025);m([.062,2.22,.14],[.06,2.2,.07],.02,.024,H,0,.03);
 m([.045,2.252,.222],[.047,2.252,.215],.024,.026,H,12,.012,{sub:1});m([.045,2.25,.186],[.045,2.25,.186],.0125,.0125,H,8,.001);m([.012,2.222,.325],[.014,2.215,.315],.008,.009,H,12,.006,{sub:1});
 c([0,2.165,.19],[0,2.15,.27],.034,.028,H,12,.02,{sub:1});
 m([.05,2.175,.09],[.043,2.09,.15],.02,.018,W,0,.02);m([.043,2.09,.15],[.018,2.06,.285],.018,.014,W,0,.02);c([0,2.062,.285],[0,2.065,.28],.018,.018,W,0,.015);c([0,2.085,.15],[0,2.07,.25],.026,.018,W,12,.015);
 for(let i=0;i<7;i++){const t=i/6,x=.009+.038*t,z=.318-.15*t,l=(i%2?.032:.05)*(1-t*.45);m([x,2.178+.004*t,z],[x*.95,2.178-l,z+.004],.0052,.0007,H,11,.003);const z2=.288-.13*t,l2=(i%2?.04:.027)*(1-t*.4);m([.006+.034*t,2.075+.016*t,z2],[.006+.033*t,2.075+.016*t+l2,z2+.004],.0048,.0007,W,11,.003)}

 /* a heavy brow that hides the eyes in shadow, hollow cheeks under hard cheekbones, a ridge down the skull */
 m([.016,2.279,.228],[.09,2.272,.194],.02,.016,H,0,.016);m([.06,2.222,.2],[.088,2.228,.14],.013,.011,H,0,.014);m([.05,2.206,.185],[.05,2.206,.185],.016,.016,H,0,.012,{sub:1});
 c([0,2.335,.1],[0,2.33,-.03],.018,.014,H,0,.03);
 m([.08,2.27,.04],[.125,2.31,-.04],.018,.004,H,0,.01,{s:[.5,1,1]});const h=MJ.hea,f=1.24,t=v=>[(v[0])*f+h[0],(v[1]-2.2)*f+h[1],(v[2]-.09)*f+h[2]];const zz=v=>v[2]>.165?[v[0]*(1+min(.22,(v[2]-.165)*1.6)),v[1],.165+(v[2]-.165)*.6]:v;for(const q of p){q.a=zz(q.a);q.b=zz(q.b);if(q.mat==11)q.ra*=1.35;q.a=t(q.a);q.b=t(q.b);q.ra*=f;q.rb*=f;q.k*=f}return p}
/* ===== What a person looks like =====
   ME.ap / e.ap is a flat object of small numbers (it travels over the network and into storage).
   AP0 holds the defaults, APN the names of every choice, APM the size of every colour palette,
   cleanAp() sanitizes anything (old saves, network data), randAp() makes a random person, and
   LOOK_FIELDS describes every field for the character screen (the menu builds its UI only from it).
   Body and face sliders drive the MakeHuman morphs (16-body.js); clothing fields pick garments that
   the body build dresses (also 16-body.js); hair styles become hair cards (17-hair.js). */
const SKINC = [[.46, .31, .23], [.42, .27, .19], [.36, .225, .155], [.29, .18, .125], [.21, .13, .088], [.15, .09, .062], [.10, .06, .042], [.066, .041, .03]];   // (darker tones less orange: never plastic)
const HAIRC = [[.012, .01, .009], [.045, .028, .018], [.09, .05, .026], [.2, .13, .06], [.12, .045, .018], [.16, .15, .145], [.36, .34, .32], [.03, .07, .09], [.30, .19, .085], [.075, .06, .05]];
const CLOTH = [[.17, .030, .022], [.026, .042, .028], [.030, .055, .11], [.022, .030, .048], [.035, .085, .055], [.042, .038, .040], [.12, .075, .03], [.10, .10, .10], [.30, .28, .24], [.13, .05, .02], [.07, .025, .07], [.02, .02, .022], [.16, .11, .035], [.055, .075, .085]];
const TROU = [[.035, .05, .085], [.06, .05, .038], [.03, .035, .045], [.055, .047, .036], [.03, .03, .035], [.05, .055, .03], [.10, .085, .06], [.015, .015, .017], [.075, .075, .07]];
const LEATHER = [[.10, .055, .028], [.045, .028, .018], [.018, .016, .015], [.16, .10, .05], [.055, .05, .045], [.12, .085, .055]];
const RUBBER = [[.03, .045, .03], [.018, .018, .02], [.14, .09, .02], [.09, .02, .015]];
/* eye colours as the iris shows them (dark brown, brown, hazel, green, grey, blue, light blue, amber) */
const IRIS = [[.032, .016, .007], [.055, .028, .012], [.07, .05, .02], [.035, .055, .03], [.06, .065, .07], [.03, .05, .085], [.07, .1, .14], [.1, .06, .015]];
const EYEC_SW = [[.16, .08, .03], [.26, .14, .06], [.34, .25, .1], [.18, .3, .15], [.32, .34, .36], [.15, .25, .45], [.35, .5, .7], [.5, .3, .07]];
/* feats: 12 points over six things, 0 to 5 in each. Every point is a small nudge, never a different class of person */
const FEAT = [['sp', 'Speed'], ['str', 'Strength'], ['ey', 'Eyesight'], ['tg', 'Toughness'], ['sta', 'Stamina'], ['ft', 'Footing']], FPTS = 12;
const AP0 = {
  sp: 2, str: 2, ey: 2, tg: 2, sta: 2, ft: 2, st: 0,
  /* body */ sx: 0, ht: 0, bw: 0, mu: 0, ag: .15, sk: 1,
  /* face */ hs: 0, jw: 0, cb: 0, br: 0, ns: 0, nw: 0, es: 0, lp: 0, er: 0, ec: 1,
  /* hair */ hair: 2, hl: 0, hc: 1, bc: -1, beard: 0,
  /* clothing */ hat: 1, tc: 5, f: 1, sf: 1, sc: 0, top: 1, tpt: 1, c1: 0, c2: 11, jk: 0, jc: 6, gl: 0, glc: 0, pt: 0, pc: 0, bt: 0, btc: 0, ov: 0, oc: 0,
  /* derived (kept for older code): rig scale and build */ h: 1, b: 0,
};
const APN = {
  st: ['A torch', 'Nothing (you run faster)', 'A stick', 'A rock'],
  hs: ['Average', 'Oval', 'Round', 'Long', 'Square', 'Triangle', 'Heart', 'Diamond'],
  hair: ['Shaved', 'Buzz cut', 'Short', 'Long', 'Ponytail', 'Messy', 'Bun', 'Curly', 'Bob', 'Swept back'],
  beard: ['None', 'Moustache', 'Beard', 'Long beard', 'Stubble', 'Goatee'],
  f: ['Bare', 'Bandana', 'Hockey mask', 'Gas mask', 'Balaclava', 'Glasses', 'Sunglasses', 'Goggles', 'Bandana and shades', 'Sack'],
  sf: ['None', 'Scarf', 'Scarf, over the face'],
  hat: ['None', 'Beanie', 'Cap', 'Hood', 'Wide brim', 'Trapper hat', 'Hard hat', 'Bucket hat', 'Cap, backwards'],
  top: ['Work jacket', 'Flannel shirt', 'Sweater', 'Field jacket', 'T-shirt', 'Hoodie', 'Long-sleeve tee', 'Fleece'],
  tpt: ['Plain', 'Plaid', 'Stripes', 'Camouflage', 'Check'],
  jk: ['None', 'Denim jacket', 'Down vest', 'Leather jacket', 'Rain shell', 'Field coat'],
  gl: ['None', 'Work gloves', 'Knit gloves', 'Fingerless gloves'],
  pt: ['Work trousers', 'Jeans', 'Cargo trousers', 'Joggers', 'Shorts'],
  bt: ['Work boots', 'Hiking boots', 'Rubber boots', 'Trainers'],
  ov: ['None', 'Ghillie suit', 'Thermal poncho'],
  oc: ['Forest', 'Dead leaves', 'Swamp'],
};
/* colour fields: how many choices each palette has */
const APM = {sk: SKINC.length, hc: HAIRC.length, bc: HAIRC.length, ec: IRIS.length, tc: CLOTH.length, sc: CLOTH.length, c1: CLOTH.length, c2: CLOTH.length, jc: CLOTH.length, glc: LEATHER.length, pc: TROU.length, btc: LEATHER.length};
/* sliders: [min, max]; everything else is a whole-number choice */
const APR = {sx: [0, 1], ht: [-1, 1], bw: [-1, 1], mu: [-1, 1], ag: [0, 1], jw: [-1, 1], cb: [-1, 1], br: [-1, 1], ns: [-1, 1], nw: [-1, 1], es: [-1, 1], lp: [-1, 1], er: [-1, 1], hl: [-1, 1]};
const isFem = A => (A.sx || 0) > .5;
/* bodies: how tall the default male and female bodies stand (cm), for the height readout */
const heightCm = A => round(176 * (1 - .074 * (A.sx || 0)) * (1 + .055 * (A.ht || 0)));
/* heights read in feet and inches unless the Units setting (S.units == 'm') asks for metric */
const metricUnits = () => typeof S == 'object' && S && S.units == 'm';
function heightText(A) {
  const cm = heightCm(A); if (metricUnits()) return cm + ' cm';
  const inch = round(cm / 2.54); return floor(inch / 12) + "'" + (inch % 12) + '"';
}

function cleanAp(a) {
  const o = {...AP0}, src = a && typeof a == 'object' ? a : {};
  for (const k in AP0) {
    const v = +src[k];
    if (src[k] == null || !isFinite(v)) continue;
    if (APR[k]) o[k] = round(clamp(v, APR[k][0], APR[k][1]) * 100) / 100;
    else if (FEAT.some(f => f[0] == k)) o[k] = clamp(round(v), 0, 5);
    else if (k == 'bc') o[k] = clamp(floor(v), -1, APM.bc - 1);
    else if (APN[k] || APM[k]) o[k] = clamp(floor(v), 0, (APN[k] ? APN[k].length : APM[k]) - 1);
  }
  /* older saves: height and build were 'h' (a scale) and 'b'; bandana colour was 'bc' (now eyebrows) */
  if (src.ht == null && isFinite(+src.h)) o.ht = round(clamp((+src.h - 1) / .055, -1, 1) * 100) / 100;
  if (src.bw == null && isFinite(+src.b)) o.bw = round(clamp(+src.b, -1, 1) * 100) / 100;
  if (src.tpt == null && src.top != null) o.tpt = o.top == 1 ? 1 : o.top == 3 ? 3 : 0;
  if (src.sc == null && src.bc != null && src.ec == null) { o.sc = clamp(floor(+src.bc) || 0, 0, APM.sc - 1); o.bc = -1 }
  o.h = round((1 + .055 * o.ht) * 1000) / 1000;
  o.b = o.bw;
  let n = FEAT.reduce((s, f) => s + o[f[0]], 0);
  for (const f of FEAT) while (n > FPTS && o[f[0]] > 0) { o[f[0]]--; n-- }
  return o;
}
const feat = (e, k) => ((e.ap || AP0)[k] ?? 2) - 2; /* -2 .. +3 */

function randAp(r = random) {
  const i = n => floor(r() * n), pk = a => a[i(a.length)], g = (s = 1) => (r() + r() + r() - 1.5) * .8 * s;
  const F_ = [0, 0, 0, 0, 0, 0];
  for (let n = 0; n < FPTS;) { const j = i(6); if (F_[j] < 5) { F_[j]++; n++ } }
  const fem = r() < .5, sx = fem ? clamp(.85 + r() * .3, 0, 1) : clamp(r() * .12 - .02, 0, 1);
  const top = i(APN.top.length);
  return cleanAp({
    sp: F_[0], str: F_[1], ey: F_[2], tg: F_[3], sta: F_[4], ft: F_[5], st: pk([0, 0, 0, 0, 2, 1]),
    sx, ht: g(), bw: g(.9), mu: g(.8), ag: clamp(r() * r() * .9, 0, 1), sk: i(SKINC.length),
    hs: pk([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]), jw: g(.7), cb: g(.7), br: g(.6), ns: g(.7), nw: g(.7), es: g(.6), lp: g(.7), er: g(.6), ec: i(IRIS.length),
    hair: fem ? pk([2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 8, 9]) : pk([0, 1, 1, 2, 2, 2, 3, 4, 5, 5, 7, 9]), hl: g(), hc: i(HAIRC.length), bc: pk([-1, -1, -1, i(HAIRC.length)]),
    beard: fem ? 0 : pk([0, 0, 1, 2, 2, 3, 4, 4, 5]),
    hat: pk([0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8]), tc: i(CLOTH.length), f: pk([0, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 1, 9]), sf: pk([0, 1, 1, 2]), sc: i(CLOTH.length),
    top, tpt: top == 1 ? pk([1, 1, 4]) : top == 3 ? 3 : pk([0, 0, 0, 0, 2, 1]), c1: i(CLOTH.length), c2: i(CLOTH.length),
    jk: pk([0, 0, 0, 0, 1, 2, 3, 4, 5]), jc: i(CLOTH.length), gl: pk([0, 0, 0, 1, 1, 2, 3]), glc: i(LEATHER.length),
    pt: pk([0, 0, 1, 1, 2, 3, 4]), pc: i(TROU.length), bt: pk([0, 0, 1, 1, 2, 3]), btc: i(LEATHER.length),
    ov: r() < .07 ? 1 : r() < .06 ? 2 : 0, oc: i(3),
  });
}

/* Every appearance field, described for the character screen. type: choice | slider | colour.
   cam frames the camera (face, body, feet, hands); when() hides fields that do not apply. */
const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + abs(round(v * 100)) + '%';
const LOOK_FIELDS = [
  {k: 'sx', name: 'Body', group: 'body', type: 'slider', min: 0, max: 1, step: .01, cam: 'body', fmt: v => v < .2 ? 'Male' : v > .8 ? 'Female' : 'In between'},
  {k: 'ht', name: 'Height', group: 'body', type: 'slider', min: -1, max: 1, step: .01, cam: 'body', fmt: v => heightText({...(typeof ME == 'object' ? ME.ap : AP0), ht: v})},
  {k: 'bw', name: 'Build', group: 'body', type: 'slider', min: -1, max: 1, step: .01, cam: 'body', fmt: v => v < -.35 ? 'Thin' : v > .35 ? 'Heavy' : 'Average'},
  {k: 'mu', name: 'Muscle', group: 'body', type: 'slider', min: -1, max: 1, step: .01, cam: 'body', fmt: signed},
  {k: 'ag', name: 'Age', group: 'body', type: 'slider', min: 0, max: 1, step: .01, cam: 'face', fmt: v => round(20 + v * 50) + ' years'},
  {k: 'sk', name: 'Skin tone', group: 'body', type: 'colour', opts: SKINC, cam: 'face'},

  {k: 'hs', name: 'Head shape', group: 'face', sub: 'Head', type: 'choice', opts: APN.hs, cam: 'face'},
  {k: 'jw', name: 'Jaw', group: 'face', sub: 'Head', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'cb', name: 'Cheekbones', group: 'face', sub: 'Head', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'br', name: 'Brow', group: 'face', sub: 'Head', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'es', name: 'Eye size', group: 'face', sub: 'Eyes', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'ec', name: 'Eye colour', group: 'face', sub: 'Eyes', type: 'colour', opts: EYEC_SW, names: ['Dark brown', 'Brown', 'Hazel', 'Green', 'Grey', 'Blue', 'Light blue', 'Amber'], cam: 'face'},
  {k: 'ns', name: 'Nose size', group: 'face', sub: 'Nose and mouth', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'nw', name: 'Nose width', group: 'face', sub: 'Nose and mouth', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'lp', name: 'Lips', group: 'face', sub: 'Nose and mouth', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},
  {k: 'er', name: 'Ears', group: 'face', sub: 'Nose and mouth', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: signed},

  {k: 'hair', name: 'Hair', group: 'hair', sub: 'Hair', type: 'choice', opts: APN.hair, cam: 'face'},
  {k: 'hl', name: 'Length', group: 'hair', sub: 'Hair', type: 'slider', min: -1, max: 1, step: .01, cam: 'face', fmt: v => v < -.35 ? 'Shorter' : v > .35 ? 'Longer' : 'Medium', when: ap => ap.hair >= 2},
  {k: 'hc', name: 'Hair colour', group: 'hair', sub: 'Hair', type: 'colour', opts: HAIRC, cam: 'face'},
  {k: 'bc', name: 'Eyebrows', group: 'hair', sub: 'Eyebrows', type: 'colour', opts: HAIRC, none: 'Same as hair', cam: 'face'},
  {k: 'beard', name: 'Facial hair', group: 'hair', sub: 'Facial hair', type: 'choice', opts: APN.beard, cam: 'face', when: ap => !isFem(ap)},

  {k: 'hat', name: 'Hat', group: 'clothing', sub: 'Head', type: 'choice', opts: APN.hat, cam: 'face'},
  {k: 'tc', name: 'Hat colour', group: 'clothing', sub: 'Head', type: 'colour', opts: CLOTH, cam: 'face', when: ap => ap.hat > 0},
  {k: 'f', name: 'Glasses and masks', group: 'clothing', sub: 'Head', type: 'choice', opts: APN.f, cam: 'face'},
  {k: 'sf', name: 'Scarf', group: 'clothing', sub: 'Head', type: 'choice', opts: APN.sf, cam: 'face'},
  {k: 'sc', name: 'Scarf and bandana colour', group: 'clothing', sub: 'Head', type: 'colour', opts: CLOTH, cam: 'face', when: ap => ap.sf > 0 || ap.f == 1 || ap.f == 8},
  {k: 'top', name: 'Top', group: 'clothing', sub: 'Top', type: 'choice', opts: APN.top, cam: 'body'},
  {k: 'tpt', name: 'Pattern', group: 'clothing', sub: 'Top', type: 'choice', opts: APN.tpt, cam: 'body'},
  {k: 'c1', name: 'Top colour', group: 'clothing', sub: 'Top', type: 'colour', opts: CLOTH, cam: 'body'},
  {k: 'c2', name: 'Pattern colour', group: 'clothing', sub: 'Top', type: 'colour', opts: CLOTH, cam: 'body', when: ap => ap.tpt == 1 || ap.tpt == 2 || ap.tpt == 4},
  {k: 'jk', name: 'Jacket', group: 'clothing', sub: 'Jacket', type: 'choice', opts: APN.jk, cam: 'body'},
  {k: 'jc', name: 'Jacket colour', group: 'clothing', sub: 'Jacket', type: 'colour', opts: CLOTH, cam: 'body', when: ap => ap.jk > 0 && ap.jk != 3},
  {k: 'gl', name: 'Gloves', group: 'clothing', sub: 'Hands', type: 'choice', opts: APN.gl, cam: 'hands'},
  {k: 'glc', name: 'Glove colour', group: 'clothing', sub: 'Hands', type: 'colour', opts: LEATHER, cam: 'hands', when: ap => ap.gl > 0},
  {k: 'pt', name: 'Trousers', group: 'clothing', sub: 'Legs', type: 'choice', opts: APN.pt, cam: 'body'},
  {k: 'pc', name: 'Trouser colour', group: 'clothing', sub: 'Legs', type: 'colour', opts: TROU, cam: 'body'},
  {k: 'bt', name: 'Boots', group: 'clothing', sub: 'Feet', type: 'choice', opts: APN.bt, cam: 'feet'},
  {k: 'btc', name: 'Boot colour', group: 'clothing', sub: 'Feet', type: 'colour', opts: LEATHER, cam: 'feet'},

  {k: 'ov', name: 'Outfit', group: 'clothing', sub: 'Outfit', type: 'choice', opts: APN.ov, cam: 'body',
    help: ap => ap.ov == 1 ? 'Shaggy strips that melt into the forest and hide some of your heat. Heavy and noisy.' : ap.ov == 2 ? 'An insulated poncho with a foil lining: hides most of your body heat from the creature. Bulky and crinkly.' : ''},
  {k: 'oc', name: 'Ghillie colours', group: 'clothing', sub: 'Outfit', type: 'choice', opts: APN.oc, cam: 'body', when: ap => ap.ov == 1},

  {k: 'st', name: 'You start with', group: 'kit', type: 'choice', opts: APN.st, cam: 'hands'},
];

/* the palette the shaders read (uPal): 0 skin 1 top 2 trousers 3 boots 4 gloves 5 hat 6 hair 7 scarf/bandana
   8 pattern colour 9 rubber/sole 10 jacket 11 eyebrows 12 dark lens 13 mask 14 mask straps 15 hard hat */
const palCache = new Map();
function palOf(A) {
  const k = [A.sk, A.c1, A.c2, A.pc, A.btc, A.bt, A.glc, A.gl, A.tc, A.hc, A.bc, A.sc, A.jc, A.jk, A.f, A.hat, A.ov, A.oc].join();
  let p = palCache.get(k); if (p) return p;
  const c = (P, i) => P[clamp(i | 0, 0, P.length - 1)];
  const boot = A.bt == 2 ? c(RUBBER, A.btc) : A.bt == 3 ? mul(c(CLOTH, [8, 7, 11, 2, 0, 5][A.btc] ?? 8), 1) : c(LEATHER, A.btc);
  /* (a denim jacket is indigo whatever colour is picked: the colour picks its wash, rinse to stonewash, or black) */
  const jac = A.jk == 3 ? [.03, .022, .018] : A.jk == 1 ? [[.028, .045, .09], [.016, .024, .052], [.055, .075, .115], [.02, .02, .024]][(A.jc | 0) % 4] : c(CLOTH, A.jc);
  p = new Float32Array([...c(SKINC, A.sk), ...c(CLOTH, A.c1), ...c(TROU, A.pc), ...boot, ...(A.gl == 2 ? mul(c(LEATHER, A.glc), 1.3) : c(LEATHER, A.glc)), ...mul(c(CLOTH, A.tc), .8), ...c(HAIRC, A.hc),
    ...mul(c(CLOTH, A.sc), .75), ...c(CLOTH, A.c2), .03, .024, .02, ...jac, ...(A.bc >= 0 ? c(HAIRC, A.bc) : c(HAIRC, A.hc)), .02, .01, .01, .42, .40, .36,
    ...(A.f == 9 ? [.085, .068, .045] : [.024, .026, .023]), ...(A.hat == 6 ? [.42, .27, .03] : [.12, .125, .11])]);
  /* under a ghillie suit: a drab base layer in the scheme's colour */
  if ((A.ov | 0) == 1) { const g = [[.04, .045, .025], [.07, .05, .03], [.035, .038, .024]][clamp(A.oc | 0, 0, 2)]; p.set(g, 3); p.set(mul(g, .8), 6); p.set(mul(g, .9), 30) }
  palCache.set(k, p); if (palCache.size > 200) palCache.delete(palCache.keys().next().value);
  return p;
}
const irisOf = A => IRIS[clamp((A.ec ?? 1) | 0, 0, IRIS.length - 1)];
/* warms the kit (hats, masks, hair pieces) for a look; see 14-kit.js */
const headOf = A => kitOf(A);
/* ---- rig ---- */
const LIMB={5:['shL','elL'],6:['elL','wrL'],7:['wrL','haL'],8:['shR','elR'],9:['elR','wrR'],10:['wrR','haR'],11:['hiL','knL'],12:['knL','anL'],13:['anL','baL'],14:['hiR','knR'],15:['knR','anR'],16:['anR','baR']};
function ik(a,t,l1,l2,pole){let d=sub(t,a),D=len(d);const m=(l1+l2)*.998;if(D>m){d=mul(d,m/D);D=m}D=max(D,abs(l1-l2)+.02);const u=norm(d),c=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1);let p=sub(pole,mul(u,dot(pole,u)));p=norm(p);return[add(a,add(mul(u,l1*c),mul(p,l1*sqrt(max(0,1-c*c))))),add(a,mul(u,D))]}

/* ===== The phone in your hand (owner msg 94) =====
   In a night, game chat is a worn old mobile phone held in your hand at the side of the screen: a chunky handset of
   our own design (the "Corvid", graphite plastic, a small amber-lit screen, a cracked corner, rubber keys). The game
   never pauses: you see the woods past it and can walk while it is up.
   - It moves: sways with walking and more with running, bobs with breathing, shakes when you are hurt or the monster
     is near, lags behind the look, slides up when opened and down when put away.
   - Messages are bubbles on its little screen; what you type shows on it (a phone's own keyboard types into it).
   - Opening it: the chat key (Enter, 96b) types at once; Enter sends and keeps it up so you can walk and read; Enter
     again types; Esc puts it away. Touch: the chat button types (system keyboard), the soft keys close or send, a
     tap on the screen types again. Controller: View (Back/Share) takes it out with ready-made texts; the d-pad
     picks, A sends, B puts it away; the sticks still move and look.
   - A line that comes in while it is down: the phone lifts into view for a few seconds with a short quiet beep.
   - Lit, it is a very dim light: the AI monster's eyes count it (53-sense senseLight, G.phLit), and everyone sees a
     faint glow at your hands ('phl' messages, relayed by the server to the game).
   - Monsters have no phone (chatMon, 96b). In the lobby and on the results chat is the panel (96f).
   DOM and CSS only (one transform a frame while it is in view; nothing at all while it is put away). */
const PH = {st: 'down', slide: 1, sv: 0, peekT: 0, idleT: 0, sel: 0, t: 0, step: 0, yawP: null, pitP: null, lag: [0, 0], lagV: [0, 0], hurt: 0, fear: 0, life: null, key: '', raf: 0, last: 0, buzz: 0, lit: 0, sentLit: 0, litAt: 0, geo: null};
/* ready-made texts for a controller (no keyboard to type with) */
const PH_QUICK = ['Over here!', 'Help me!', 'I see it!', 'Run!', 'Where are you?', 'On my way.', 'Found something.', 'Stay together.', 'I\'m hurt.', 'Behind you!'];
/* the handset's drawing: everything in one viewBox; the lit screen (real text) sits over the window at LCD */
const PH_VB = [-56, -24, 344, 640], PH_LCD = [30, 58, 172, 192];   // viewBox x, y, w, h; the LCD: x, y, w, h
/* ---------- the hand that holds it ----------
   Your right hand: the palm behind the phone, four fingertips curled round its left edge (knuckles, creases, nails),
   the thumb over the keys from the heel of the hand at the right. Drawn in your own skin tone (phSkin sets the colours
   from your look), lit warm from the screen above and falling off into the dark below. */
/* a tapered limb along a smooth curve (a quadratic from a through b to c), radius ra..rb..rc, round at both ends */
function phLimb(a, b, c, ra, rb, rc, n = 16) {
  const L = [], R = [], P = t => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]] };
  const D = t => { const u = 1 - t, d = [2 * u * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), 2 * u * (b[1] - a[1]) + 2 * t * (c[1] - b[1])], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l] };
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = P(t), d = D(t), r = t < .5 ? ra + (rb - ra) * t * 2 : rb + (rc - rb) * (t * 2 - 1);
    L.push([p[0] - d[1] * r, p[1] + d[0] * r]); R.push([p[0] + d[1] * r, p[1] - d[0] * r]);
  }
  const f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1), k = .552;
  /* a round end: two quarter circles from one side round the tip to the other */
  const cap = (s, e, p, d, r) => { const tip = [p[0] + d[0] * r, p[1] + d[1] * r], n_ = [s[0] - p[0], s[1] - p[1]];
    return 'C' + f([s[0] + d[0] * r * k, s[1] + d[1] * r * k]) + ' ' + f([tip[0] + n_[0] * k, tip[1] + n_[1] * k]) + ' ' + f(tip) +
      'C' + f([tip[0] - n_[0] * k, tip[1] - n_[1] * k]) + ' ' + f([e[0] + d[0] * r * k, e[1] + d[1] * r * k]) + ' ' + f(e) };
  const d1 = D(1), d0 = D(0).map(v => -v);
  return 'M' + L.map(f).join('L') + cap(L[n], R[n], c, d1, rc) + 'L' + R.slice().reverse().map(f).join('L') + cap(R[0], L[0], a, d0, ra) + 'Z';
}
/* a point along that curve, and the way it runs there */
const phAt = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]] };
const PH_HAND = (() => {
  /* to scale: the handset is 45 mm across (232 units), a finger about 16 mm thick, a thumb 19 mm */
  const F = [   // fingers, index to little: the knuckle (left, round the side of the phone), the bend at the edge, the tip on the face; thickness
    {k: [-36, 326], m: [-8, 332], t: [2, 338], r: 33},
    {k: [-40, 389], m: [-8, 394], t: [3, 399], r: 34},
    {k: [-36, 449], m: [-8, 453], t: [0, 457], r: 31},
    {k: [-30, 501], m: [-8, 503], t: [-3, 505], r: 26}];
  let back = '', front = '';
  /* behind the phone: the wrist and the sleeve below it, the palm and the heel of the thumb past its right edge,
     the edge of the palm past its left side under the little finger */
  back += `<path d="M40 560C10 548 -24 540 -36 556C-40 600 -30 640 -20 700H360C360 620 352 540 336 490C320 440 290 390 240 360Z" style="fill:url(#pgHP)"/>`;
  back += `<path d="M-30 668C60 652 230 650 380 664L390 720H-36Z" style="fill:var(--hs)"/><path d="M-28 672C70 658 230 656 376 668" fill="none" style="stroke:var(--hs2)" stroke-width="6" stroke-linecap="round"/>`;
  /* from the little finger up: each finger's shadow falls on the plastic, the glass and the finger below it */
  F.slice().reverse().forEach((f, ri) => {
    const i = F.length - 1 - ri;
    front += `<path d="${phLimb([f.k[0] + 5, f.k[1] + 10], [f.m[0] + 5, f.m[1] + 10], [f.t[0] + 7, f.t[1] + 10], f.r, f.r, f.r * .82)}" fill="#000" fill-opacity=".55" filter="url(#pgBl)"/>`;
    const d = phLimb(f.k, f.m, f.t, f.r, f.r * .96, f.r * .8);
    front += `<g class="phf"><path d="${d}" style="fill:url(#pgHF);stroke:var(--h3)" stroke-opacity=".7" stroke-width="1.6"/><path d="${d}" fill="url(#pgHS)"/>`;
    /* the knuckle: a highlight on its top and two soft wrinkles where it bends */
    const kn = phAt(f.k, f.m, f.t, .14);
    front += `<path d="M${kn[0] - 6} ${kn[1] - f.r * .72}q7 -3 14 0" fill="none" style="stroke:var(--h0)" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>`;
    front += `<path d="M${kn[0] + 4} ${kn[1] - f.r * .42}q-2 ${f.r * .3} 0 ${f.r * .55}M${kn[0] + 9} ${kn[1] - f.r * .36}q-1.6 ${f.r * .26} 0 ${f.r * .48}" fill="none" style="stroke:var(--h3)" stroke-opacity=".32" stroke-width="1" stroke-linecap="round"/>`;
    /* where the finger bends over the edge onto the glass, a crease */
    const m = phAt(f.k, f.m, f.t, .6);
    front += `<path d="M${m[0] - 1} ${m[1] - f.r * .78}q-3.5 ${f.r * .78} 1 ${f.r * 1.5}" fill="none" style="stroke:var(--h3)" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"/>`;
    /* the nail, short and a little worn, its pale free edge at the tip */
    const nx = f.t[0] + f.r * .42, ny = f.t[1] - f.r * .04, nw = f.r * .62, nh = f.r * .42, a = Math.atan2(f.t[1] - f.m[1], f.t[0] - f.m[0]) * 180 / Math.PI;
    front += `<g transform="rotate(${a.toFixed(1)} ${nx} ${ny})"><rect x="${nx - nw * .62}" y="${ny - nh}" width="${nw}" height="${nh * 2}" rx="${nh * .9}" style="fill:var(--hn)" fill-opacity=".9"/>` +
      `<path d="M${nx - nw * .62 + 2} ${ny - nh * .7}q-2.4 ${nh * .7} 0 ${nh * 1.4}" fill="none" style="stroke:var(--h3)" stroke-opacity=".5" stroke-width="1"/>` +
      `<path d="M${nx + nw * .2} ${ny - nh * .78}q3 ${nh * .78} 0 ${nh * 1.56}" fill="none" stroke="#fff6ea" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M${nx - nw * .5} ${ny - nh * .55}h${nw * .6}" stroke="#fff" stroke-opacity=".22" stroke-width="1.1" stroke-linecap="round"/></g>`;
    /* the top of each finger catches the screen's light */
    const h0 = phAt(f.k, f.m, f.t, .3), h1 = phAt(f.k, f.m, f.t, .78);
    front += `<path d="M${h0[0]} ${h0[1] - f.r * .8}Q${(h0[0] + h1[0]) / 2} ${(h0[1] + h1[1]) / 2 - f.r * .98} ${h1[0]} ${h1[1] - f.r * .72}" fill="none" style="stroke:var(--h0)" stroke-opacity="${.5 - i * .08}" stroke-width="1.8" stroke-linecap="round"/></g>`;
  });
  /* the thumb: from the heel of the hand (it wraps the right edge of the phone) up over the keys, the tip on the pad */
  const A = [334, 610], B = [268, 432], C = [188, 338], f1 = v => v.toFixed(1);
  front += `<path d="${phLimb([A[0] + 8, A[1] + 14], [B[0] + 8, B[1] + 14], [C[0] + 10, C[1] + 12], 62, 42, 34)}" fill="#000" fill-opacity=".55" filter="url(#pgBl)"/>`;
  const td = phLimb(A, B, C, 62, 41, 33);
  front += `<g class="pht"><path d="${td}" style="fill:url(#pgHT);stroke:var(--h3)" stroke-opacity=".7" stroke-width="1.6"/><path d="${td}" fill="url(#pgHS2)"/>`;
  /* along the thumb: u is the way it points at t, v across it (toward the screen side, up and left) */
  const frame = t => { const p = phAt(A, B, C, t), q = phAt(A, B, C, Math.min(1, t + .02)), o = phAt(A, B, C, Math.max(0, t - .02)), d = [q[0] - o[0], q[1] - o[1]], l = Math.hypot(d[0], d[1]); const u = [d[0] / l, d[1] / l]; return {p, u, v: [u[1], -u[0]]} };
  const pt = (F_, a, b) => f1(F_.p[0] + F_.u[0] * a + F_.v[0] * b) + ' ' + f1(F_.p[1] + F_.u[1] * a + F_.v[1] * b);
  /* the joint in the middle of the thumb: a fold across it, and a fainter one beside it */
  const J = frame(.68);
  front += `<path d="M${pt(J, 0, 32)}Q${pt(J, 7, 0)} ${pt(J, 0, -30)}" fill="none" style="stroke:var(--h3)" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>`;
  front += `<path d="M${pt(J, -9, 24)}Q${pt(J, -3, 4)} ${pt(J, -8, -18)}" fill="none" style="stroke:var(--h3)" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>`;
  /* its edge toward the screen catches the light */
  const E0 = frame(.3), E1 = frame(.62), E2 = frame(.93);
  front += `<path d="M${pt(E0, 0, 50)}Q${pt(E1, 0, 38)} ${pt(E2, 0, 29)}" fill="none" style="stroke:var(--h0)" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;
  /* the thumbnail, along the thumb near its tip, a little to the lit side */
  const N = frame(.97), a = Math.atan2(N.u[1], N.u[0]) * 180 / Math.PI, nc = N.p.map((v, i) => v + N.u[i] * 10 + N.v[i] * 3);
  front += `<g transform="rotate(${f1(a)} ${f1(nc[0])} ${f1(nc[1])})"><rect x="${f1(nc[0] - 20)}" y="${f1(nc[1] - 15)}" width="38" height="30" rx="14" style="fill:var(--hn)" fill-opacity=".92"/>` +
    `<path d="M${f1(nc[0] - 17)} ${f1(nc[1] - 11)}q-4 11 0 22" fill="none" style="stroke:var(--h3)" stroke-opacity=".5" stroke-width="1.4"/>` +
    `<path d="M${f1(nc[0] + 12)} ${f1(nc[1] - 12)}q5 12 0 24" fill="none" stroke="#fff6ea" stroke-opacity=".35" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M${f1(nc[0] - 14)} ${f1(nc[1] - 8)}h20" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round"/></g></g>`;
  const defs = `<linearGradient id="pgHF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--h0)"/><stop offset=".42" style="stop-color:var(--h1)"/><stop offset="1" style="stop-color:var(--h2)"/></linearGradient>
<linearGradient id="pgHS" x1="-56" x2="30" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".55" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<linearGradient id="pgHT" x1="230" y1="340" x2="300" y2="560" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--h0)"/><stop offset=".3" style="stop-color:var(--h1)"/><stop offset="1" style="stop-color:var(--h2)"/></linearGradient>
<linearGradient id="pgHS2" x1="190" y1="320" x2="330" y2="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<linearGradient id="pgHP" x1="0" y1="380" x2="0" y2="700" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--h1)"/><stop offset=".35" style="stop-color:var(--h2)"/><stop offset="1" style="stop-color:var(--h3)"/></linearGradient>`;
  return {back, front, defs};
})();
/* the hand's colours from your look: your skin tone (and the colour of your top for the sleeve), lit by the screen */
function phSkin() {
  const ap = (G.me && G.me.ap) || (typeof ME != 'undefined' && ME.ap) || AP0, key = ap.sk + '/' + ap.c1;
  if (PH.skinK == key) return; PH.skinK = key;
  const c = SKINC[ap.sk] || SKINC[1], cl = CLOTH[ap.c1] || CLOTH[0];
  const rgb = (v, m = [1, 1, 1], k = 1) => 'rgb(' + v.map((x, i) => Math.round(255 * Math.pow(Math.min(1, x * m[i] * k * 1.25), 1 / 2.2))).join() + ')';
  const nail = c.map((x, i) => x + ([.62, .5, .46][i] - x) * .45);
  const B = $('phB').style;
  B.setProperty('--h0', rgb(c, [1.2, .96, .7], .78));   // lit by the screen
  B.setProperty('--h1', rgb(c, [.95, .74, .55], .34));
  B.setProperty('--h2', rgb(c, [1, .88, .82], .1));         // falling off into the dark
  B.setProperty('--h3', rgb(c, [1, .85, .8], .035));
  B.setProperty('--hn', rgb(nail, [1.12, .95, .8], .5));
  B.setProperty('--hs', rgb(cl, [1, 1, 1], .55));
  B.setProperty('--hs2', rgb(cl, [1, 1, 1], .25));
}
function phSvg() {
  const keys = [['1', '.,?'], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', '+'], ['0', '⎵'], ['#', '⇧']];
  /* worn keys: the most pressed ones have lost most of their print */
  const wear = {'2': .35, '5': .25, '6': .5, '8': .4, '0': .55};
  let K = '';
  keys.forEach(([n, l], i) => {
    const c = i % 3, r = Math.floor(i / 3), x = 30 + c * 60, y = 364 + r * 34, o = 1 - (wear[n] || 0);
    K += `<rect x="${x}" y="${y}" width="52" height="27" rx="12" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M${x + 8} ${y + 3.5}h36" stroke="#6d7172" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`;
    K += `<text x="${x + 17}" y="${y + 18.5}" font-size="13" fill="#c9c6bc" fill-opacity="${.75 * o}" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif" font-weight="700">${n}</text><text x="${x + 37}" y="${y + 18}" font-size="8" fill="#a9a69d" fill-opacity="${.6 * o}" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif">${l}</text>`;
  });
  /* scuffs on the plastic: short pale scratches and a chipped corner */
  const scr = [[8, 120, 22, 116], [206, 300, 214, 318], [12, 330, 6, 352], [150, 18, 176, 14], [40, 486, 58, 490], [196, 452, 204, 470], [178, 330, 188, 334]];
  let Sc = scr.map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke="#cfd2cf" stroke-opacity=".16" stroke-width="1"/>`).join('');
  return `<svg class="phv" viewBox="${PH_VB.join(' ')}" aria-hidden="true"><defs>
<linearGradient id="pgB" x1="0" x2="1"><stop offset="0" stop-color="#121314"/><stop offset=".1" stop-color="#2e3132"/><stop offset=".5" stop-color="#222526"/><stop offset=".9" stop-color="#1a1c1d"/><stop offset="1" stop-color="#0b0c0c"/></linearGradient>
<linearGradient id="pgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
<linearGradient id="pgK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4f50"/><stop offset="1" stop-color="#2a2d2e"/></linearGradient>
<radialGradient id="pgN" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#55595a"/><stop offset="1" stop-color="#222526"/></radialGradient>
<clipPath id="pgC"><rect x="0" y="0" width="232" height="540" rx="38"/></clipPath>
<filter id="pgNz" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .9" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .78  0 0 0 0 .78  0 0 0 0 .74  .9 0 0 0 -.5"/><feComposite operator="in" in2="SourceGraphic"/></filter>
<filter id="pgBl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
${PH_HAND.defs}
</defs>
${PH_HAND.back}
<path d="M150 -14h46a8 8 0 0 1 8 8v14h-62v-14a8 8 0 0 1 8-8z" fill="#1d1f20" stroke="#0a0b0b" stroke-width="2"/>
<rect x="0" y="0" width="232" height="540" rx="38" fill="url(#pgB)" stroke="#0a0b0b" stroke-width="3"/>
<rect x="0" y="0" width="232" height="540" rx="38" fill="url(#pgT)"/>
<rect x="0" y="0" width="232" height="540" rx="38" filter="url(#pgNz)" opacity=".2"/>
<path d="M4 96V38A34 34 0 0 1 38 4h52M228 440v62a34 34 0 0 1-34 34h-40" fill="none" stroke="#8d918d" stroke-opacity=".22" stroke-width="2.2" stroke-dasharray="14 3 22 5 9 4"/>
<rect x="7" y="7" width="218" height="526" rx="32" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.5"/>
<rect x="${PH_LCD[0] - 22}" y="${PH_LCD[1] - 24}" width="${PH_LCD[2] + 44}" height="${PH_LCD[3] + 48}" rx="26" fill="none" stroke="#ffb45c" stroke-opacity=".07" stroke-width="10" filter="url(#pgBl)"/>
<path d="M232 470l-10 34 -16 4 6 -22z" fill="#5a5e5e" fill-opacity=".5"/>
${Sc}
<rect x="88" y="26" width="56" height="7" rx="3.5" fill="#0b0c0c"/><g fill="#2a2d2e">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${96 + i * 8}" cy="29.5" r="1.3"/>`).join('')}</g>
<circle cx="190" cy="30" r="3" fill="#1a0d06" stroke="#000" stroke-width=".8"/><circle cx="190" cy="30" r="1.6" class="phled"/>
<rect x="${PH_LCD[0] - 10}" y="${PH_LCD[1] - 12}" width="${PH_LCD[2] + 20}" height="${PH_LCD[3] + 24}" rx="14" fill="#070807" stroke="#000" stroke-width="2"/>
<rect x="${PH_LCD[0] - 10}" y="${PH_LCD[1] - 12}" width="${PH_LCD[2] + 20}" height="${PH_LCD[3] + 24}" rx="14" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="1"/>
<text x="116" y="278" font-size="10" fill="#9da1a0" fill-opacity=".45" text-anchor="middle" font-family="ui-sans-serif,Arial,sans-serif" letter-spacing="3.5" font-weight="700">CORVID</text>
<path d="M26 292q4-6 14-6h28q6 0 6 6v4q0 6-8 7l-30 4q-10 1-10-8z" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/>
<path d="M206 292q-4-6-14-6h-28q-6 0-6 6v4q0 6 8 7l30 4q10 1 10-8z" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/>
<circle cx="116" cy="318" r="33" fill="url(#pgN)" stroke="#0c0d0d" stroke-width="2"/><circle cx="116" cy="318" r="14" fill="#2f3233" stroke="#0c0d0d" stroke-width="1.5"/>
<g fill="#9fa3a2" fill-opacity=".45"><path d="M116 290l-4 5h8z"/><path d="M116 346l-4-5h8z"/><path d="M88 318l5-4v8z"/><path d="M144 318l-5-4v8z"/></g>
<rect x="24" y="314" width="50" height="22" rx="11" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M41 325c3-5 13-5 16 0" stroke="#6fa06a" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<rect x="158" y="314" width="50" height="22" rx="11" fill="url(#pgK)" stroke="#0c0d0d" stroke-width="1.4"/><path d="M175 323c3 5 13 5 16 0" stroke="#b25a4a" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/>
${K}
${PH_HAND.front}
</svg>`;
}
/* the crack in the glass, over the lit screen, from a knock at its top right corner */
const PH_CRACK = `<svg class="phx" viewBox="0 0 172 192" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#1d0f05" stroke-opacity=".45" stroke-width="2.2"/>
<path d="M172 6L150 20L139 17L121 34L108 31M150 20L146 41L131 52L127 70M139 17L133 4M146 41L163 52L172 50M121 34L118 46" stroke="#fff6e0" stroke-opacity=".7" stroke-width=".8"/>
<path d="M161 0l-3 11 6 4z" fill="#fff4d8" fill-opacity=".18" stroke="none"/></g></svg>`;
{
  const R = el('div', 'ph'); R.id = 'ph'; R.hidden = true;
  R.innerHTML = '<div class="phm" id="phM"><div class="phb" id="phB">' + phSvg() +
    '<div class="phs" id="phS"><div class="phst"><i class="phsig" id="phSig"><b></b><b></b><b></b><b></b></i><span class="phop">GRIMNET</span><span id="phClk">21:00</span><i class="phbat"><b></b><b></b></i></div>' +
    '<div class="phh" id="phH">Messages</div><button type="button" class="phw" id="phW" hidden></button><div class="phl" id="phL" role="log" aria-live="polite" aria-label="Game chat"></div><ol class="phq" id="phQ" hidden></ol>' +
    '<form class="phc" id="phC" autocomplete="off"><textarea id="phI" rows="1" maxlength="' + CHAT_MAX + '" enterkeyhint="send" spellcheck="true" aria-label="Write a message to everyone in this game"></textarea><span class="phn" id="phN"></span></form>' +
    '<div class="phsk"><button type="button" id="phK1">Back</button><button type="button" id="phK2">Write</button></div>' + PH_CRACK + '<i class="phgl"></i></div>' +
    '</div></div>';
  /* just before the touch controls: lifted (z-index) over them while held up, but a glance lies under them (social3-phone.css) */
  const T = $('touch'); if (T) T.before(R); else document.body.append(R);
  /* a focused input inside would scroll its box to show itself: the phone places itself, never scrolled */
  R.addEventListener('scroll', () => { R.scrollTop = 0; R.scrollLeft = 0 });
}
const phNight = () => chatNight() && G.phase == 'play' && !G.winner;
/* can the phone be out right now: a night, playing, someone to chat with, no menu over the game */
function phCan() {
  return phNight() && !chatWhy() && typeof playing == 'function' && playing() && !paused && $('pause').hidden && $('set').hidden && $('how').hidden && !DLG.on && $('chP').hidden;
}
/* take it out: 'type' (typing at once), 'up' (held, reading), 'peek' (lifted for a moment by a new line) */
function phOpen(st) {
  const why = chatWhy(); if (why) { toast(why, 4); return }
  if (!phCan()) return;
  audioInit && audioInit();
  const was = PH.st;
  PH.st = st; PH.idleT = 0; CHAT.unread = 0; PH.upAt = performance.now();
  if (was == 'down' || was == 'peek') { phBeep('open'); if (typeof IN != 'undefined' && st == 'type') IN.d = {} }
  phWake(); phDraw();   // shown and drawn first: a hidden input cannot take the focus (nor bring up a phone's keyboard)
  if (st == 'type') { const i = $('phI'); if (document.activeElement != i) i.value = PH.draft || ''; i.focus({preventScroll: true}); IN.d = {}; phDraw() }
  else $('phI').blur();
  chatButtons();
}
function phClose() {
  if (PH.st == 'down') return;
  const typed = $('phI').value; PH.draft = typed;
  PH.st = 'down'; PH.thread = null; $('phI').blur(); phBeep('close'); phWake(); chatButtons();
}
/* a line came in (or went out): true when the phone shows it (in a night), so the fading lines stay away */
function phLine(l) {
  if (!phNight() || chatMon()) return false;
  if (!l.me) {
    phBeep('in');
    const B = $('phB'); B.classList.remove('new'); void B.offsetWidth; B.classList.add('new');   // the little light blinks
    if (PH.st == 'down' && vcs('feed') && phCan()) { PH.st = 'peek'; PH.peekT = 5.5; PH.upAt = performance.now(); PH.buzz = 1; phWake(); CHAT.unread = 0; if (DEV == 'pad' && typeof rumble == 'function') rumble(.25, 120); else if (DEV == 'touch' && S.shake && navigator.vibrate) try { navigator.vibrate(35) } catch (e) {} }
    else if (PH.st == 'peek') { PH.peekT = Math.max(PH.peekT, 4); PH.buzz = 1 }
    else if (PH.st != 'down') PH.buzz = .5;
  }
  if (PH.st != 'down') CHAT.unread = 0;
  phDraw();
  return true;
}
/* ---------- the screen ---------- */
const phClock = () => {
  /* 21:00 at nightfall, 05:30 at dawn */
  const k = G.len ? clamp(G.t / G.len) : 0, m = Math.round(21 * 60 + k * 510) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
function phDraw() {
  const L = $('phL'); if (!L || $('ph').hidden && PH.st == 'down') return;
  /* the game's messages, or a friend's private (end to end encrypted) messages that came in during the night (96c) */
  const th = PH.thread, f = th && typeof frById == 'function' && frById(th), fn = th ? cleanName(f && f.name) || 'A friend' : '';
  const dead = !th && chatDead();
  const lines = th ? dmThread(th).slice(-24).map(l => ({...l, id: l.me ? 'me' : th, name: fn, k: 'dm'})) : CHAT.L.slice(-24);
  $('phH').textContent = th ? fn + ' (private)' : dead ? 'The dead only' : 'Messages';
  $('phH').classList.toggle('dead', dead);
  $('phH').classList.toggle('dm', !!th);
  /* while you read the game's messages, a private one waiting shows as a line you can open */
  const wait = !th && typeof DM != 'undefined' ? Object.keys(DM.unread || {}).find(id => DM.unread[id] > 0) : null, wf = wait && frById(wait);
  const W = $('phW'); W.hidden = !wait; if (wait) { W.dataset.id = wait; W.textContent = 'New from ' + (cleanName(wf && wf.name) || 'a friend') + ' >' }
  const k = (th || '') + '|' + lines.map(l => (l.n || l.at) + l.st).join() + '|' + lines.length;
  if (k != PH.key) {
    PH.key = k; L.textContent = '';
    if (!lines.length) L.append(el('p', 'phe', th ? 'Write to ' + fn + '. Only they can read it.' : 'No messages yet.'));
    let last = '';
    for (const l of lines) {
      const b = el('div', 'phm1' + (l.me ? ' me' : '') + (l.k == 'dead' ? ' dead' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
      if (!l.me && l.id != last) b.append(el('b', null, l.name + (l.k == 'dead' ? ' (dead)' : '')));
      last = l.id;
      b.append(el('span', null, chatText(l)));
      if (l.st == 'err') b.append(el('small', null, l.err || 'Not sent.'));
      if (th && !l.me) b.classList.add('dm');
      L.append(b);
    }
    L.scrollTop = L.scrollHeight;
  }
  /* the controller's ready-made texts, or the line being typed */
  const pad = DEV == 'pad' && PH.st == 'up';
  const Q = $('phQ'); Q.hidden = !pad;
  if (pad) {
    if (Q.childElementCount != PH_QUICK.length) { Q.textContent = ''; PH_QUICK.forEach(t => Q.append(el('li', null, t))) }
    [...Q.children].forEach((li, i) => li.classList.toggle('on', i == PH.sel));
    const on = Q.children[PH.sel]; if (on) on.scrollIntoView({block: 'nearest'});
  }
  $('phC').hidden = pad;
  const typing = PH.st == 'type', v = $('phI').value;
  $('phC').classList.toggle('on', typing);
  $('phI').placeholder = typing ? (dead ? 'To the dead...' : 'Write a message') : DEV == 'touch' ? 'Tap to write' : 'Press ' + keyName(chatKey()) + ' to write';
  $('phN').textContent = typing ? Array.from(v).length + '/' + CHAT_MAX : '';
  if (PH.fitV != v + '|' + typing) { PH.fitV = v + '|' + typing; phFit() }
  const pn = DEV == 'pad' ? i => padName(i) + ' ' : () => '';   // on a controller, which button does it
  $('phK1').textContent = pn(1) + (PH.st == 'type' || th ? 'Back' : 'Close');
  $('phK2').textContent = pad ? pn(0) + 'Send' : typing ? 'Send' : 'Write';
  $('phB').classList.toggle('pad', pad);
}
/* the status bar: the clock of the night, fewer bars deep in the woods */
function phStatus() {
  const c = phClock(); if ($('phClk').textContent != c) $('phClk').textContent = c;
  const me = G.me, d = me ? Math.hypot(me.pos[0], me.pos[2]) : 0, n = clamp(4 - Math.floor(d / 140), 1, 4);
  const S = $('phSig'); if (S.dataset.n != n) { S.dataset.n = n; [...S.children].forEach((b, i) => b.classList.toggle('off', i >= n)) }
}
/* ---------- sending ---------- */
function phSend(text) {
  if (PH.thread) {   // a private message to a friend (sealed on this device, 96c)
    const id = PH.thread; Promise.resolve(dmSend(id, text)).then(w => { if (w) phErr(w) });
    phBeep('send'); PH.draft = ''; return true;
  }
  const why = chatSend(text);
  if (why) { phErr(why); return false }
  phBeep('send'); PH.draft = ''; return true;
}
function phErr(why) {
  const L = $('phL'); const p = el('p', 'pherr', why); L.append(p); L.scrollTop = L.scrollHeight; PH.key = '';
  $('phB').classList.remove('no'); void $('phB').offsetWidth; $('phB').classList.add('no'); phBeep('err');
}
$('phC').onsubmit = e => {
  e.preventDefault();
  const i = $('phI');
  if (!i.value.trim()) { phOpen('up'); return }
  if (phSend(i.value)) { i.value = ''; phOpen(DEV == 'touch' ? 'type' : 'up') }   // on a phone the keyboard stays for the next line
};
$('phI').addEventListener('keydown', e => {
  if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); phClose(); return }
  /* the line wraps over several lines like an old phone's, but Enter sends it (Shift+Enter too: one line per text) */
  if (e.key == 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); $('phC').requestSubmit(); return }
  if (!e.repeat && !/Enter|Backspace|Delete|Arrow/.test(e.code) && e.key.length == 1) phBeep('key');
  e.stopPropagation();
});
$('phI').addEventListener('input', e => {
  const i = $('phI');
  /* a phone's keyboard may put its Enter in as a line break: that sends */
  if (/[\r\n]/.test(i.value)) { i.value = i.value.replace(/[\r\n]+/g, ' ').trim(); if (e.inputType == 'insertLineBreak' || e.inputType == 'insertParagraph') { $('phC').requestSubmit(); return } }
  PH.idleT = 0; PH.draft = i.value; phDraw();
});
/* the box grows with what you write, up to four lines, then scrolls */
function phFit() {
  const i = $('phI'); if (!i) return;
  i.style.height = 'auto';
  const lh = parseFloat(getComputedStyle(i).lineHeight) || 16;
  i.style.height = Math.min(i.scrollHeight, lh * 4 + 2) + 'px';
}
/* the system keyboard went away (or a click elsewhere): still held, no longer typing */
$('phI').addEventListener('blur', () => setTimeout(() => { if (PH.st == 'type' && document.activeElement != $('phI')) { PH.st = 'up'; phDraw() } }, 120));
$('phI').addEventListener('focus', () => { if (PH.st != 'type' && phCan()) { PH.st = 'type'; IN.d = {}; phDraw() } });
$('phK1').onclick = () => { if (PH.thread && PH.st != 'type') phThread(null); else if (PH.st == 'type' && PH.thread) { $('phI').blur(); PH.st = 'up'; phDraw() } else phClose() };
$('phW').onclick = () => phThread($('phW').dataset.id);
/* open a friend's private messages on the phone (null: back to the game's) */
function phThread(id) {
  PH.thread = id || null; PH.key = ''; PH.idleT = 0;
  if (id && typeof dmRead == 'function') dmRead(id);
  phDraw();
}
/* a friend's private message came in during the night (96c dmGot): on the phone, not a card over the game.
   False when the phone cannot show it (a monster, a menu up, game chat closed to you): the card shows it then */
function phDm(id) {
  if (!phNight() || chatMon() || !phCan()) return false;
  if (PH.st == 'down' || PH.st == 'peek') { phThread(id); PH.st = 'peek'; PH.peekT = 6; PH.upAt = performance.now(); PH.buzz = 1; phWake() }
  else if (PH.thread == id) { if (typeof dmRead == 'function') dmRead(id); PH.buzz = .5 }
  else PH.buzz = .5;   // reading the game's: the waiting line shows it
  phBeep('in'); phDraw(); return true;
}
$('phK2').onclick = () => { if (DEV == 'pad' && PH.st == 'up') phSend(PH_QUICK[PH.sel]); else if (PH.st == 'type' && $('phI').value.trim()) $('phC').requestSubmit(); else phOpen('type') };
$('phL').onclick = () => { if (PH.st != 'type') phOpen('type') };
/* keys while it is held (not typing): Enter types, Esc puts it away (before the pause screen takes Esc) */
addEventListener('keydown', e => {
  if (PH.st == 'down' || PH.st == 'type' || e.repeat) return;
  const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (e.code == 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); phClose() }
}, true);
/* the controller: View takes it out or puts it away; while it is up, the d-pad, A and B are the phone's */
let phPadB = [];
function phPad(B, was) {
  const P = i => B[i] && !was[i];
  if (P(padMap().phone)) { if (PH.st == 'down' || PH.st == 'peek') phOpen('up'); else phClose(); return PH.st != 'down' }
  if (PH.st == 'down' || PH.st == 'peek') return false;
  if (PH.st == 'up') {
    if (P(12)) { PH.sel = (PH.sel + PH_QUICK.length - 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(13)) { PH.sel = (PH.sel + 1) % PH_QUICK.length; PH.idleT = 0; phBeep('key'); phDraw() }
    if (P(0)) { phSend(PH_QUICK[PH.sel]); PH.idleT = 0 }
    if (P(1)) { if (PH.thread) phThread(null); else phClose() }
  }
  return true;
}

/* ---------- beeps: short and quiet, like an old handset's ---------- */
function phBeep(k) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
  const now = c.currentTime, out = c.createGain(); out.gain.value = k == 'key' ? .035 : .07; out.connect(AU.m);
  const tone = (f, t0, d, type = 'square') => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(1, now + t0 + .004); g.gain.setValueAtTime(1, now + t0 + d - .01); g.gain.linearRampToValueAtTime(0, now + t0 + d);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;   // a tiny speaker
    o.connect(g); g.connect(lp); lp.connect(out); o.start(now + t0); o.stop(now + t0 + d + .02);
  };
  if (k == 'key') tone(1400 + Math.random() * 120, 0, .03);
  else if (k == 'in') { tone(1318, 0, .07); tone(1760, .1, .09) }
  else if (k == 'send') { tone(1046, 0, .05); tone(1568, .07, .07) }
  else if (k == 'open') tone(1174, 0, .045);
  else if (k == 'close') tone(784, 0, .05);
  else if (k == 'err') { tone(392, 0, .09); tone(330, .11, .12) }
  setTimeout(() => out.disconnect(), 600);
}

/* ---------- where it sits and how it moves ---------- */
/* the size and resting place, from the visible part of the page (the system keyboard takes some of it) */
function phGeo() {
  const vv = window.visualViewport, W = innerWidth, V = vv ? vv.height : innerHeight, top0 = vv ? vv.offsetTop : 0;
  const typingTouch = PH.st == 'type' && DEV == 'touch' && V < innerHeight * .8;
  /* the lit screen: about a third of the height (never too small to read), the handset no wider than 60% */
  let lcdH = typingTouch ? V * .82 : clamp(V * .26, 150, 300);
  let s = Math.min(lcdH / PH_LCD[3], W * .58 / 232);
  lcdH = PH_LCD[3] * s;
  const H = PH_VB[3] * s, Wd = PH_VB[2] * s;
  /* the screen's bottom edge rests above the bottom, with the soft keys showing */
  const lcdBot = typingTouch ? top0 + V - 6 : top0 + V - Math.max(64, V * .2);
  const y = lcdBot - (PH_LCD[1] + PH_LCD[3] - PH_VB[1]) * s;
  const portrait = W < V;
  /* on a touch screen held sideways it keeps clear of the column of buttons at the right edge (attack, light, drop) */
  const x = portrait ? W - Wd * .86 : DEV == 'touch' ? W - Wd * .86 - Math.max(96, W * .12) : W - Wd - W * .045;
  return {s, H, Wd, x, y, V: top0 + V, lcdH};
}
function phWake() {
  const R = $('ph');
  phSkin();   // your own hand, in your skin tone
  if (PH.st != 'down') R.hidden = false;
  if (!PH.raf) { PH.last = performance.now(); PH.raf = requestAnimationFrame(phFrame) }
}
/* a little noise that is smooth in time (sums of sines) */
const phN = (t, a) => Math.sin(t * 1.7 + a) * .5 + Math.sin(t * 2.9 + a * 2.1) * .3 + Math.sin(t * 5.3 + a * .7) * .2;
function phFrame(now) {
  PH.raf = 0;
  /* real time: a slow frame (a busy phone) moves everything by the time that really passed, never in slow motion */
  const dt = Math.min(.5, Math.max(0, (now - PH.last) / 1000)); PH.last = now; PH.t += dt;
  const R = $('ph'), M = $('phM'), was = PH.st;
  /* put it away when a menu comes up or the night ends */
  if (PH.st != 'down' && !phCan()) { PH.st = 'down'; $('phI').blur() }
  /* using what is in your hands (a swing, a shot, aiming) puts it away: your hand goes back to it */
  if ((PH.st == 'up' || PH.st == 'peek') && typeof IN != 'undefined' && (IN.ut > PH.upAt || IN.rmb)) phClose();
  if (PH.st == 'peek') { PH.peekT -= dt; if (PH.peekT <= 0) PH.st = 'down' }
  if (PH.st == 'up' && DEV != 'pad') { PH.idleT += dt; if (PH.idleT > 30) PH.st = 'down' }
  if (PH.st != was) chatButtons();
  /* the springs (the slide, and the lag behind the look) in small steps, so a long frame never overshoots */
  const want = PH.st == 'down' ? 1 : PH.st == 'peek' ? .34 : 0;
  const yaw = IN.yaw, pit = IN.pitch;
  let dy = PH.yawP == null ? 0 : wrapA(yaw - PH.yawP), dp = PH.pitP == null ? 0 : pit - PH.pitP; PH.yawP = yaw; PH.pitP = pit;
  const kx = clamp(-dy / Math.max(dt, .008) * 9, -60, 60), ky = clamp(dp / Math.max(dt, .008) * 9, -40, 40);
  for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, j = 0; j < n; j++) {
    PH.sv += ((want - PH.slide) * 140 - PH.sv * 19) * h; PH.slide += PH.sv * h;   // 0 up, 1 out of sight: lifts with a little overshoot, drops with weight
    for (const [i, k] of [[0, kx], [1, ky]]) { PH.lagV[i] += ((k - PH.lag[i]) * 60 - PH.lagV[i] * 12) * h; PH.lag[i] += PH.lagV[i] * h }
  }
  if (PH.st == 'down' && PH.slide > .99 && Math.abs(PH.sv) < .05) { PH.slide = 1; PH.sv = 0; R.hidden = true; phLit(0); phTouchClear(false); document.body.classList.remove('phpk'); return }
  R.hidden = false;
  const g = PH.geo = phGeo(), me = G.me;
  /* calm (Settings, Accessibility): it still slides up and down, but barely sways, never shakes or buzzes */
  const calm = !!S.calm, cm = calm ? .2 : 1;
  /* walking and running: the hand swings with each step */
  let sp = 0, run = 0;
  if (me && alive(me)) { sp = Math.hypot(me.vel[0], me.vel[2]); run = clamp((sp - 3.2) / 2.5) }
  const mv = clamp(sp / 3.2);
  PH.step += dt * (sp > .3 ? 4.4 + sp * .9 : 0);
  /* hurt: a jolt when life drops; fear: a tremble that grows as the monster comes near */
  if (me) { if (PH.life != null && me.life < PH.life - .5) PH.hurt = Math.min(1.4, PH.hurt + .5 + (PH.life - me.life) * .04); PH.life = me.life }
  PH.hurt = Math.max(0, PH.hurt - dt * 1.6);
  let fear = 0;
  if (me && alive(me) && G.ents) for (const m of G.ents) if (m.mon && alive(m)) { const d = dist(m.pos, me.pos); fear = Math.max(fear, clamp(1 - (d - 4) / 26)) }
  PH.fear += (fear * fear - PH.fear) * Math.min(1, dt * 2);
  const s = g.s, t = PH.t, st = PH.step;
  const amp = (.5 + .5 * mv + run * .9) * s * cm;
  let x = Math.sin(st) * 7 * amp * mv + PH.lag[0] * s * .6 * cm;
  let y = Math.abs(Math.cos(st)) * 9 * amp * mv - 4 * amp * mv + Math.sin(t * 1.55) * 2.2 * s * cm + PH.lag[1] * s * .5 * cm;
  let rz = -4.5 + (Math.sin(st) * 1.6 * mv * (1 + run) + Math.sin(t * 1.55 + 1) * .35 + PH.lag[0] * .045) * cm;
  let ry = PH.lag[0] * .16 * cm, rx = 4 - PH.lag[1] * .12 * cm;
  /* the tremble (fear) and the jolt (hurt) */
  const tr = calm ? 0 : PH.fear * 2.6 + PH.hurt * 7;
  if (tr > .01) { x += phN(t * 9, 1) * tr * s; y += phN(t * 10, 4) * tr * s; rz += phN(t * 8, 7) * tr * .45 }
  /* a new line: the handset buzzes */
  if (PH.buzz > 0) { PH.buzz = Math.max(0, PH.buzz - dt * 2.2); if (!calm) { x += Math.sin(t * 95) * 2.2 * PH.buzz * s; rz += Math.sin(t * 80) * .8 * PH.buzz } }
  /* off the bottom while it slides; a little turn as it comes up */
  y += PH.slide * (g.V - g.y + 30);
  rz += PH.slide * 9; rx += PH.slide * 10;
  M.style.cssText = `width:${g.Wd.toFixed(1)}px;height:${g.H.toFixed(1)}px;--fs:${Math.max(11, 12.2 * s).toFixed(1)}px;transform:translate3d(${(g.x + x).toFixed(1)}px,${(g.y + y).toFixed(1)}px,0) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
  /* a glance (a line came in) lies under the touch buttons and takes none of them; held up, it puts aside the ones it covers */
  const pk = PH.st == 'peek';
  if (document.body.classList.contains('phpk') != pk) document.body.classList.toggle('phpk', pk);
  if (PH.st != was || Math.floor(PH.t * 4) != Math.floor((PH.t - dt) * 4)) { phStatus(); phTouchClear(DEV == 'touch' && !pk && PH.slide < .9) }
  /* lit: held up (2, the body raises it, 11-rig) or only glanced at (1) */
  phLit(PH.slide < .6 ? (PH.st == 'up' || PH.st == 'type' ? 2 : 1) : 0);
  PH.raf = requestAnimationFrame(phFrame);
}
/* on a touch screen the buttons the phone lies over are put aside while it is out (the stick and the rest stay) */
function phTouchClear(on) {
  const T = $('touch'); if (!T) return;
  const r = on ? $('phB').getBoundingClientRect() : null;
  for (const b of T.querySelectorAll('.tb')) {
    let hit = false;
    /* the handset itself: from 16% to 84% of its box across (the box also holds the hand) */
    if (r) { const q = b.getBoundingClientRect(), L = r.left + r.width * .14, Rt = r.left + r.width * .86; hit = q.right > L && q.left < Rt && q.bottom > r.top + 10 && q.top < r.bottom }
    if (b.classList.contains('phoff') != hit) b.classList.toggle('phoff', hit);
  }
}
/* ---------- a lit phone is a very dim light in the woods ---------- */
/* for the AI monster (53-sense senseLight reads G.phLit) and a glow everyone sees at the hands */
G.phLit = G.phLit || {};
/* on: 0 put away, 1 lit for a glance (a line came in), 2 held up to read or type (the body raises it) */
function phLit(on) {
  if (!G.me || !phNight() || G.me.mon) on = 0;
  if (G.me) { if (on) G.phLit[G.me.id] = {t: performance.now(), up: on == 2}; else delete G.phLit[G.me.id] }
  /* tell the others when it changes, and every few seconds while it stays lit */
  const now = performance.now();
  if (Net.kind == 'online' && chatGame() && G.me && (on != PH.sentLit || on && now - PH.litAt > 3000)) { PH.sentLit = on; PH.litAt = now; Net.send('phl', {e: G.me.id, on}) }
}
Net.on.phl = m => {
  if (!G.ents || !phNight()) return;
  const e = G.ents.find(e => e.id == m.e && e.own == m.from); if (!e || e.mon) return;
  if (m.on) G.phLit[e.id] = {t: performance.now(), up: m.on == 2}; else delete G.phLit[e.id];
};
/* who has a lit phone now (a lit one not heard of for 5 s is put away) */
function phLitOn(e) { const l = G.phLit && G.phLit[e.id]; return !!l && performance.now() - l.t < 5000 && alive(e) && !e.mon }
/* ... and holds it up in front of them: the rig raises it (11-rig, rig.phK) and the hand holds a phone (phProp) */
function phUpOn(e) { return phLitOn(e) && G.phLit[e.id].up }
/* the hand it is in: the one without the light (the right, unless the light is in it) */
function phHand(e) { const h = e.hold || []; return h[1] && h[1].r == 'light' ? 0 : 1 }
/* the phone itself in that hand, for everyone to see (85 heldProps): a small dark handset, its screen to the face */
function phProp(e, props, P) {
  if (e.mon || !(e.rig.phK > .5) || e === CAMV.hide) return;
  const i = phHand(e), H = P['ha' + (i ? 'R' : 'L')], g = P['gr' + (i ? 'R' : 'L')]; if (!H || !g || !P.hea) return;
  if (!MS.phone) MS.phone = phMesh().build();
  /* up the hand's grip; the screen turned to the eyes */
  let z = norm(sub(P.hea, H)); z = norm(madd(z, g, -dot(z, g)));
  const x = cross(g, z), p = madd(madd(H, g, .035), z, .018);
  props.push({m: 'phone', p, q: m3q([...x, ...g, ...z]), ts: 1});
  e.phP = p;   // where its glow is (below)
}
function phMesh() {
  const m = new Mesh();
  box(m, [0, 0, 0], [.024, .055, .0095], I3, 26);                // the graphite shell
  box(m, [0, .018, .0096], [.0185, .021, .0012], I3, 25);         // the lit screen
  box(m, [0, -.03, .0096], [.018, .018, .0008], I3, 24);          // the keys, dark
  box(m, [.013, .062, 0], [.004, .009, .004], I3, 26);            // the stub of the aerial
  return m;
}
/* the faint glow at their hands, each frame (FX.lights is read by the renderer) */
const PHG = new Map();
setInterval(() => {
  if (typeof G == 'undefined' || !G.ents || !phNight() || typeof FX == 'undefined') { PHG.clear(); return }
  for (const e of G.ents) {
    if (!phLitOn(e)) { PHG.delete(e.id); continue }
    const y = e.yaw || 0, p = e.rig && e.rig.phK > .5 && e.phP ? e.phP.slice() : [e.pos[0] + Math.sin(y) * .32, e.pos[1] + (e.state == 'crawl' || e.state == 'down' ? .35 : 1.18), e.pos[2] + Math.cos(y) * .32];
    let L = PHG.get(e.id);
    if (!L || !FX.lights.includes(L)) { L = {p, c: [1.5, 1.05, .5], r: 4.5, t: .2}; FX.lights.push(L); PHG.set(e.id, L) }
    L.p = p; L.t = .2;
  }
}, 100);

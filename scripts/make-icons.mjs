// Draws the app icons with a headless browser: a "GW" monogram in the game's title typeface, carved out of the
// night over a moonlit dead forest, with the creature's eyes in the dark.
// Usage: node scripts/make-icons.mjs [variant]     (writes icons/*.png; variant for previews: a|b|c)
import {createRequire} from 'node:module';
import {writeFileSync, readFileSync, mkdirSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
const fonts = readFileSync('src/css/fonts.css', 'utf8');
const variant = process.argv[2] || 'a';
const preview = process.argv.includes('--preview');
const b = await chromium.launch(), p = await b.newPage();
await p.setContent(`<style>${fonts}</style><div style="font-family:GW">GW</div><div style="font-family:GWT">GW</div>`);
await p.evaluate(() => Promise.all([document.fonts.load('400 100px GW'), document.fonts.load('400 100px GWT')]));
const sizes = preview ? [['preview-' + variant + '.png', 512, 0]] :
  [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 1], ['apple-touch-icon.png', 180, 0], ['favicon-32.png', 32, 0], ['favicon-64.png', 64, 0]];
mkdirSync('icons', {recursive: true});
for (const [name, S, mask] of sizes) {
  const data = await p.evaluate(([S, mask, V]) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), u = S / 512;
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const small = S <= 64;
    // night sky: deep blue-green, lighter behind the moon
    const bg = g.createRadialGradient(330 * u, 150 * u, 10 * u, 256 * u, 256 * u, 420 * u);
    bg.addColorStop(0, '#2a3a3c'); bg.addColorStop(.35, '#121b1b'); bg.addColorStop(1, '#040606');
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    // moon with halo
    if (!small) {
      const mx = 372 * u, my = 104 * u;
      const h = g.createRadialGradient(mx, my, 20 * u, mx, my, 150 * u); h.addColorStop(0, 'rgba(220,225,210,.22)'); h.addColorStop(1, 'rgba(220,225,210,0)');
      g.fillStyle = h; g.fillRect(0, 0, S, S);
      g.fillStyle = '#e9e6d6'; g.beginPath(); g.arc(mx, my, 40 * u, 0, 7); g.fill();
      g.fillStyle = 'rgba(150,150,135,.35)'; for (const [dx, dy, rr] of [[-12, -8, 9], [10, 6, 6], [-4, 14, 5], [14, -14, 4]]) { g.beginPath(); g.arc(mx + dx * u, my + dy * u, rr * u, 0, 7); g.fill(); }
    }
    // dead forest silhouettes, far (lighter) to near (black)
    const tree = (x, w, col, top) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(x - w, 530 * u); g.lineTo(x - w * .4, top * u); g.lineTo(x + w * .4, top * u); g.lineTo(x + w, 530 * u); g.fill();
      g.strokeStyle = col; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const y = (top + 20 + r() * 300) * u, s = r() < .5 ? -1 : 1, l = (30 + r() * 80) * u; g.lineWidth = (2 + r() * 6) * u;
        g.beginPath(); g.moveTo(x, y); const ex = x + s * l, ey = y - (15 + r() * 45) * u; g.quadraticCurveTo(x + s * l * .5, y - 4 * u, ex, ey); g.stroke();
        g.lineWidth *= .5; g.beginPath(); g.moveTo(x + s * l * .6, y - 10 * u); g.lineTo(x + s * l * (.75 + r() * .3), y - (40 + r() * 30) * u); g.stroke(); }
    };
    if (!small) {
      for (const [x, w] of [[120, 9], [200, 7], [300, 8], [420, 10], [470, 7]]) tree(x * u, w * u, '#18211f', 40 + r() * 120);
      for (const [x, w] of [[40, 22], [490, 26]]) tree(x * u, w * u, '#070a09', -20);
    }
    // ground mist
    const m = g.createLinearGradient(0, 360 * u, 0, 512 * u); m.addColorStop(0, 'rgba(150,170,160,0)'); m.addColorStop(1, 'rgba(150,170,160,.22)');
    g.fillStyle = m; g.fillRect(0, 300 * u, S, 220 * u);
    // the monogram
    const fam = V === 'b' ? 'GWT' : 'GW';
    // size the monogram to a fixed width, so it never runs off the edge
    const want = (mask ? 330 : small ? 500 : 400) * u;
    g.font = `400 100px ${fam}`; const fs = 100 * want / g.measureText('GW').width;
    g.font = `400 ${fs}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const ty = (small ? 330 : mask ? 340 : 350) * u, tx = 256 * u;
    // The title colours: "Grimwood" is bone white, "Party" is ember orange. G takes the first, W the second.
    // Each letter: soft drop shadow, a thick dark outline, a thin bright rim in the other letter's colour,
    // then the gradient face, weathered with speckles (on its own layer so the sky stays clean).
    g.textAlign = 'left';
    const wG = g.measureText('G').width, wW = g.measureText('W').width, gap = -.02 * fs, x0 = tx - (wG + wW + gap) / 2;
    const L = [{ch: 'G', x: x0, face: ['#fbf4e4', '#e6dac0', '#a8977a'], rim: '#e8692b'},
      {ch: 'W', x: x0 + wG + gap, face: ['#ffae74', '#e8692b', '#9a3a14'], rim: '#f2ead8'}];
    const ol = (small ? 3 : 13) * u, rim = (small ? 1.2 : 4.5) * u;
    const lay = document.createElement('canvas'); lay.width = lay.height = S; const k = lay.getContext('2d');
    k.font = g.font; k.textBaseline = 'alphabetic'; k.lineJoin = 'round'; k.miterLimit = 2;
    for (const l of L) { k.save(); k.shadowColor = 'rgba(0,0,0,.95)'; k.shadowBlur = 26 * u; k.shadowOffsetY = 9 * u; k.lineWidth = ol * 2; k.strokeStyle = '#050403'; k.strokeText(l.ch, l.x, ty); k.restore(); }
    for (const l of L) { k.lineWidth = ol * 2; k.strokeStyle = '#0d0907'; k.strokeText(l.ch, l.x, ty); }
    for (const l of L) { k.lineWidth = rim * 2 + 2 * u; k.strokeStyle = l.rim; k.strokeText(l.ch, l.x, ty); }
    for (const l of L) { const fg = k.createLinearGradient(0, ty - fs * .78, 0, ty + fs * .02); fg.addColorStop(0, l.face[0]); fg.addColorStop(.5, l.face[1]); fg.addColorStop(1, l.face[2]); k.fillStyle = fg; k.fillText(l.ch, l.x, ty); }
    if (!small) {
      // weathering and a moonlit top edge, only where the letters are
      k.save(); k.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 1100; i++) { k.fillStyle = `rgba(35,22,14,${.06 + r() * .28})`; k.beginPath(); k.arc(r() * S, (120 + r() * 300) * u, (.6 + r() * 2.4) * u, 0, 7); k.fill(); }
      const hl = k.createLinearGradient(0, ty - fs * .8, 0, ty - fs * .45); hl.addColorStop(0, 'rgba(255,255,245,.35)'); hl.addColorStop(1, 'rgba(255,255,245,0)'); k.fillStyle = hl; k.fillRect(0, 0, S, S);
      k.restore();
    }
    g.drawImage(lay, 0, 0);
    // eyes in the dark beneath the letters
    const eyes = (cx, cy, sc) => { for (const ex of [-1, 1]) { const x = cx + ex * 26 * u * sc, y = cy;
      const e = g.createRadialGradient(x, y, 0, x, y, 40 * u * sc); e.addColorStop(0, 'rgba(255,200,140,1)'); e.addColorStop(.1, 'rgba(240,90,30,.95)'); e.addColorStop(.35, 'rgba(200,40,10,.3)'); e.addColorStop(1, 'rgba(200,40,10,0)');
      g.fillStyle = e; g.beginPath(); g.arc(x, y, 40 * u * sc, 0, 7); g.fill();
      g.fillStyle = '#fff0d8'; g.beginPath(); g.ellipse(x, y, 8 * u * sc, 4.5 * u * sc, ex * -.2, 0, 7); g.fill(); } };
    if (!small) eyes(256 * u, (mask ? 412 : 428) * u, mask ? .85 : 1);
    // thin frame for the non-maskable icon
    if (!mask && !small) { g.strokeStyle = 'rgba(232,105,43,.55)'; g.lineWidth = 6 * u; g.strokeRect(14 * u, 14 * u, 484 * u, 484 * u); }
    return c.toDataURL('image/png').split(',')[1];
  }, [S, mask, variant]);
  writeFileSync('icons/' + name, Buffer.from(data, 'base64')); console.log('icons/' + name);
}
await b.close();

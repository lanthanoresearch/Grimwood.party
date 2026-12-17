// Draws the app icons (dark woods, two eyes) with a headless browser. Usage: node scripts/make-icons.mjs
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage();
const sizes = [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['icon-maskable-512.png', 512, 1], ['apple-touch-icon.png', 180, 0]];
for (const [name, S, mask] of sizes) {
  const data = await p.evaluate(([S, mask]) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), u = S / 512;
    const bg = g.createRadialGradient(256 * u, 210 * u, 10 * u, 256 * u, 260 * u, 380 * u);
    bg.addColorStop(0, '#1d2a22'); bg.addColorStop(.55, '#0b110d'); bg.addColorStop(1, '#030504');
    g.fillStyle = bg; g.fillRect(0, 0, S, S);
    // moon
    g.fillStyle = 'rgba(230,226,210,.9)'; g.beginPath(); g.arc(360 * u, 128 * u, 34 * u, 0, 7); g.fill();
    g.fillStyle = 'rgba(230,226,210,.08)'; g.beginPath(); g.arc(360 * u, 128 * u, 70 * u, 0, 7); g.fill();
    // trees: dead trunks with branches
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const tree = (x, w, shade) => { g.fillStyle = shade; g.beginPath(); g.moveTo(x - w, 520 * u); g.lineTo(x - w * .35, -10); g.lineTo(x + w * .35, -10); g.lineTo(x + w, 520 * u); g.fill();
      g.strokeStyle = shade; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const y = (60 + r() * 300) * u, s = r() < .5 ? -1 : 1; g.lineWidth = (2 + r() * 5) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (40 + r() * 70) * u, y - (20 + r() * 50) * u); g.stroke(); } };
    tree(70 * u, 26 * u, '#060908'); tree(450 * u, 30 * u, '#050706'); tree(165 * u, 14 * u, '#0a0f0c'); tree(330 * u, 12 * u, '#0a0f0c');
    // ground mist
    const m = g.createLinearGradient(0, 380 * u, 0, 512 * u); m.addColorStop(0, 'rgba(120,140,130,0)'); m.addColorStop(1, 'rgba(120,140,130,.18)'); g.fillStyle = m; g.fillRect(0, 380 * u, S, 140 * u);
    // eyes
    for (const ex of [222, 290]) { const e = g.createRadialGradient(ex * u, 290 * u, 0, ex * u, 290 * u, 46 * u); e.addColorStop(0, 'rgba(255,190,120,1)'); e.addColorStop(.12, 'rgba(232,105,43,.95)'); e.addColorStop(.4, 'rgba(200,60,20,.25)'); e.addColorStop(1, 'rgba(200,60,20,0)'); g.fillStyle = e; g.beginPath(); g.arc(ex * u, 290 * u, 46 * u, 0, 7); g.fill();
      g.fillStyle = '#ffe2b8'; g.beginPath(); g.ellipse(ex * u, 290 * u, 11 * u, 6 * u, ex < 256 ? .18 : -.18, 0, 7); g.fill(); }
    if (!mask) { /* rounded corners look handled by OS; keep full bleed */ }
    return c.toDataURL('image/png').split(',')[1];
  }, [S, mask]);
  writeFileSync('icons/' + name, Buffer.from(data, 'base64')); console.log('icons/' + name);
}
await b.close();

// Draws the small monochrome badge Android shows in the status bar for the game's notifications (icons/badge-96.png):
// the app icon (make-icons.mjs) in one colour: dead trees, the moon, "GW" in the title typeface and the eyes, white on
// transparent (Android uses only its shape). Owner message 398.
// Usage: node scripts/make-badge.mjs
import {createRequire} from 'node:module';
import {writeFileSync, readFileSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
const fonts = readFileSync('src/css/fonts.css', 'utf8');
const b = await chromium.launch(), p = await b.newPage();
await p.setContent(`<style>${fonts}</style><div style="font-family:GW">GW</div>`);
await p.evaluate(() => document.fonts.load('400 100px GW'));
const data = await p.evaluate(() => {
  const S = 96, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  const poly = a => { g.beginPath(); a.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill() };
  const br = (w, ...q) => { g.lineWidth = w; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[2], q[3], q[4], q[5]); g.stroke() };
  const cut = f => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over' };
  /* the moon, with a bough before it */
  g.beginPath(); g.arc(57, 17, 15.5, 0, 7); g.fill();
  const bough = k => br(4.2 + k, 90, 27, 74, 27, 58, 13); cut(() => bough(5)); bough(0); br(3, 88, 16, 80, 14, 77, 3);
  /* a bare trunk at either side */
  poly([[1, 95], [5, 1], [11.5, 1], [15, 95]]); poly([[81, 95], [84.5, 1], [91, 1], [95, 95]]);
  br(4, 9, 27, 21, 25, 31, 7); br(3, 21, 22, 30, 23, 38, 17); br(3.2, 8, 15, 16, 11, 19, 1);
  /* the letters before all that, with a gap round them, and the eyes */
  cut(() => g.fillRect(0, 32.5, 96, 8));
  g.font = '400 100px GW'; const fs = 100 * 90 / g.measureText('GW').width, x = 48, y = 57.5;
  g.font = `400 ${fs}px GW`; g.textAlign = 'center'; g.textBaseline = 'middle';
  cut(() => { g.lineWidth = 8; g.strokeText('GW', x, y); g.fillText('GW', x, y) }); g.fillText('GW', x, y); g.lineWidth = .9; g.strokeText('GW', x, y);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(48 + s * 11, 85.5, 6, 4, s * -.12, 0, 7); g.fill() }
  return c.toDataURL('image/png').split(',')[1];
});
writeFileSync('icons/badge-96.png', Buffer.from(data, 'base64'));
console.log('wrote icons/badge-96.png');
await b.close();

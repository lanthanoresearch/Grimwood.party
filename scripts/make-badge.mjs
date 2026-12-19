// Draws the small monochrome badge Android shows in the status bar for the game's notifications (icons/badge-96.png):
// the "GW" monogram in the title typeface, white on transparent (Android uses only its shape).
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
  /* the monogram as wide as the badge allows (a little margin), sitting on the optical middle */
  g.font = '400 100px GW'; const fs = 100 * (S * .9) / g.measureText('GW').width;
  g.font = `400 ${fs}px GW`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText('GW', S / 2, S * .57);
  return c.toDataURL('image/png').split(',')[1];
});
writeFileSync('icons/badge-96.png', Buffer.from(data, 'base64'));
console.log('wrote icons/badge-96.png');
await b.close();

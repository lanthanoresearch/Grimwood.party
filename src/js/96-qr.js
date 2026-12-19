/* ===== QR codes =====
   qrSvg(text): an SVG of a QR code for text (a link to sign in on another device). Byte mode, error correction
   level M, versions 1 to 10 (up to 213 bytes), the mask with the lowest penalty. Follows ISO/IEC 18004; the
   layout of blocks, alignment patterns and penalties is the same as Project Nayuki's reference encoder. */
const QR_ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], QR_BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];   // level M, versions 1-10
/* codewords in a version, data and error correction together */
function qrRaw(v) { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36 } return floor(r / 8) }
/* Reed-Solomon over GF(256), polynomial 0x11D */
function qrMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x } return z & 255 }
function qrDivisor(deg) { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = qrMul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1] } root = qrMul(root, 2) } return r }
function qrRem(data, div) { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= qrMul(c, f)) } return r }
function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  for (; v <= 10; v++) { const cap = qrRaw(v) - QR_ECC[v - 1] * QR_BLOCKS[v - 1]; if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break }
  if (v > 10) return null;
  const nb = QR_BLOCKS[v - 1], ec = QR_ECC[v - 1], raw = qrRaw(v), dataLen = raw - ec * nb;
  /* the bit stream: mode (byte), count, the bytes, terminator, padding */
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1) };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  put(0, min(4, dataLen * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < dataLen * 8; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  /* blocks with their error correction, interleaved */
  const short = nb - raw % nb, sLen = floor(raw / nb), div = qrDivisor(ec), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + sLen - ec + (i < short ? 0 : 1)); k += d.length; const e = qrRem(d, div); if (i < short) d.push(0); blocks.push(d.concat(e)) }
  const words = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i != sLen - ec || j >= short) words.push(b[i]) });
  /* the fixed patterns */
  const N = v * 4 + 17, M = [...Array(N)].map(() => new Array(N).fill(0)), F = [...Array(N)].map(() => new Array(N).fill(false));
  const set = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = true };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 == 0); set(i, 6, i % 2 == 0) }
  const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = max(abs(dx), abs(dy)), X = x + dx, Y = y + dy; if (X >= 0 && X < N && Y >= 0 && Y < N) set(X, Y, d != 2 && d != 4) } };
  finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
  if (v >= 2) {
    const na = floor(v / 7) + 2, step = floor((v * 8 + na * 3 + 5) / (na * 4 - 4)) * 2, pos = [6];
    for (let p = N - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if (i == 0 && j == 0 || i == 0 && j == na - 1 || i == na - 1 && j == 0) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(pos[i] + dx, pos[j] + dy, max(abs(dx), abs(dy)) != 1);
    }
  }
  const format = mask => {
    const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);   // level M is 00
    const b = ((d << 10) | r) ^ 0x5412, g = i => ((b >>> i) & 1) != 0;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, g(i));
    for (let i = 8; i < 15; i++) set(8, N - 15 + i, g(i));
    set(8, N - 8, true);
  };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) != 0, a = N - 11 + i % 3, c = floor(i / 3); set(a, c, bit); set(c, a, bit) } }
  /* the data, in the zigzag */
  let i = 0;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right == 6) right = 5;
    for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) == 0, y = up ? N - 1 - vert : vert;
      if (!F[y][x] && i < words.length * 8) { M[y][x] = (words[i >>> 3] >>> (7 - (i & 7))) & 1; i++ }
    }
  }
  /* the mask with the lowest penalty */
  const MASKS = [(x, y) => (x + y) % 2 == 0, (x, y) => y % 2 == 0, (x, y) => x % 3 == 0, (x, y) => (x + y) % 3 == 0, (x, y) => (floor(x / 3) + floor(y / 2)) % 2 == 0,
    (x, y) => x * y % 2 + x * y % 3 == 0, (x, y) => (x * y % 2 + x * y % 3) % 2 == 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 == 0];
  const apply = k => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASKS[k](x, y)) M[y][x] ^= 1 };
  let best = 0, bp = 1e9;
  for (let k = 0; k < 8; k++) { apply(k); format(k); const p = qrPenalty(M); if (p < bp) { bp = p; best = k } apply(k) }
  apply(best); format(best);
  return M;
}
function qrPenalty(M) {
  const N = M.length; let p = 0, dark = 0;
  const line = get => { let run = 1, q = 0, hist = []; for (let i = 0; i < N; i++) { const c = get(i); if (i && c == get(i - 1)) { run++; if (run == 5) q += 3; else if (run > 5) q++ } else run = 1 }
    /* finder-like 1:1:3:1:1 with four light on a side */
    const s = Array.from({length: N}, (_, i) => get(i)).join('');
    for (const pat of ['10111010000', '00001011101']) { let k = s.indexOf(pat); while (k >= 0) { q += 40; k = s.indexOf(pat, k + 1) } }
    return q };
  for (let y = 0; y < N; y++) p += line(x => M[y][x]);
  for (let x = 0; x < N; x++) p += line(y => M[y][x]);
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = M[y][x]; if (c == M[y][x + 1] && c == M[y + 1][x] && c == M[y + 1][x + 1]) p += 3 }
  for (const r of M) for (const c of r) dark += c;
  return p + floor(abs(dark * 20 - N * N * 10) / (N * N)) * 10;
}
/* dark modules on light, with the four-module quiet zone */
function qrSvg(text) {
  const M = qrMatrix(text); if (!M) return '';
  const N = M.length, q = 4; let d = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (M[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
  return '<svg viewBox="0 0 ' + (N + q * 2) + ' ' + (N + q * 2) + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#f4efe4"/><path d="' + d + '" fill="#0b0d0b"/></svg>';
}

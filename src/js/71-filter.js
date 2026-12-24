/* ===== Text limits and the family-friendly display filter =====
   limitText(s, n): what any typed text is cut down to before it is sent, shown or stored: no control or
   zero-width characters, runs of whitespace collapsed, trimmed, at most n characters.
   cleanText(s): what other people's names look like on YOUR screen, cleanChat(s) what they write in chat: two switches
   (S.ff and S.ffc, owner msg 151), both on unless turned off. With one on, strong profanity shows as dashes; slurs and
   hate terms show as dashes for everybody, always. The filter only changes what the viewer sees, not what is sent.
   Detection sees through letter/number swaps, repeats, separators between letters, Unicode look-alikes,
   accents, full-width letters and zero-width characters, and finds words inside other words, with an
   allowlist of innocent words that contain a blocked fragment (the Scunthorpe problem).
   The word lists are base64 so this file stays readable. Entries ending in "=" only count as a whole word
   (plus endings like -s, -ed, -ing); the rest are also caught inside longer words. */
const NAME_MAX = 14, TITLE_MAX = 24, CHAT_MAX = 160;
const FF_BLOCK = 'bmlnZ2VyLG5pZ2dhLG5pZ2dhaCxuaWdndWgsbmlnZyxuaWdsZXQsa2lrZSx3ZXRiYWNrLHJhZ2hlYWQsdG93ZWxoZWFkLGppZ2Fib28semlwcGVyaGVhZCxwaWNrYW5pbm55LGdvbGxpd29nLHNwZWFyY2h1Y2tlcixqdW5nbGVidW5ueSxwb3JjaG1vbmtleSxjaGluZ2Nob25nLHNhbmRuaWdnZXIsamV3Ym95LG5hemksaGl0bGVyLGtrayxzaWVnaGVpbCx3aGl0ZXBvd2VyLGdhc3RoZWpld3MsaGVpbD0sZmFnZ290LGZhZz0sZmFncz0scmV0YXJkLHRyYW5ueT0sZHlrZT0sZnVjayxmdWssZmNrPSxmY3VrLHBodWNrLGZ2Y2ssc2hpdCxjdW50LGFzc2hvbGUsYXJzZWhvbGUsYml0Y2gsYmFzdGFyZCx3aG9yZSxzbHV0LHR3YXQsd2Fuayxjb2Nrc3Vja2VyLGRpY2toZWFkLGNvY2s9LHB1c3N5PSxjdW09LGppenosZGlsZG8scmFwZT0scmFwaXN0LHBpc3MscHJpY2s9LHBvcm4sYW5hbD0scGVuaXMsdmFnaW5hLHRpdHM9LHRpdHRpZXMsYXNzPSxhcnNlPSxib2xsb2NrcyxiZWxsZW5kLHNrYW5rLGNvb249LHNwaWM9LGNoaW5rPSxnb29rPSxwYWtpPSxiZWFuZXI9LHdvcD0sZGFnbz0sZ3lwcG89LG1vdGhlcmZ1Y2tlcg==';
const FF_ALLOW = 'c2N1bnRob3JwZSxuaWdnbGUsbmlnZ2xpbmcsbmlnZ2xlZCxuaWdnbGVzLG5pZ2dhcmQsbmlnZ2FyZGx5LHNuaWdnZXIsc25pZ2dlcmVkLHNuaWdnZXJpbmcsc2hpaXRha2Usc2hpdGFrZSx0aGVyYXBpc3QsdGhlcmFwaXN0cyxyZXRhcmRhbnQscmV0YXJkYXRpb24sc3dhbmssc3dhbmt5LGZ1a3VzaGltYSxwZW5pc3RvbmUscGlzc2Fycm8sY29ja3RhaWwscGVhY29jayxoYW5jb2NrLGNvY2twaXQsYW5hbHlzaXMsdGl0YW4sc3BpY2UsYXNzYXNzaW4sY2xhc3MscGFzcyxncmFzcyxiYXNzLGdsYXNzLG1hc3MsY2xhc3NpYyxhc3Npc3QsYXNzdW1lLHNjcmFwZSxncmFwZSxkcmFwZSxjdW1pbixjdWN1bWJlcixkb2N1bWVudCxjaXJjdW1zdGFuY2UsYWNjdW11bGF0ZSxhcnNlbmFsLGFyc2VuaWMsbmF6aXIsZGlja2VucyxoZWxsbyxzaGVsbCxidXR0ZXIsYnV0dG9uLHB1c3N5Y2F0LHNjdW1iYWcsc3BpY3ksc3BpY2VyLHNwaWNpZXIsY29ja3ksY29ja2VyLHdhbmtlbCxhc2hrZW5hemksYXNoa2VuYXppbSxiYWNrY291bnRyeSxoZWxsLGhlbGxzLGhlbGxpc2gsaGVsbGVy';

/* invisible and control characters: C0/C1 controls, soft hyphen, joiners, bidi controls, fillers, variation selectors, tags */
const FF_INVIS = /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202F\u205F-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB]|\uDB40[\uDC00-\uDDEF]/g;
function limitText(s, n = NAME_MAX) {
  let t = String(s ?? '').replace(/[\t\n\r\v\f\u2028\u2029]/g, ' ').replace(FF_INVIS, '').replace(/[<>]/g, '');
  t = t.replace(/(\p{M}{2})\p{M}+/gu, '$1');            // no towers of stacked accents
  t = t.replace(/\s+/g, ' ').trim();
  const a = Array.from(t);
  return a.length > n ? a.slice(0, n).join('').trim() : t;
}

/* look-alike letters (Cyrillic, Greek, small caps, symbols) to the Latin letter they imitate */
const FF_HOMO = (() => {
  const m = {}, add = (from, to) => { for (let i = 0; i < from.length; i++) m[from[i]] = to[i] };
  add('авекмнорстухѕіјһԁԛԝёїɡ', 'abekmhopctyxsijhdqweig');
  add('αβγδεζηικμνοπρστυχωςϲ', 'abydezniknvonpotuxwcc');
  add('ᴀʙᴄᴅᴇɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢ', 'abcdeghijklmnoprstuvwyz');
  add('ı¡€£¢ƒ', 'iieecf');
  m['ß'] = 'ss'; m['æ'] = 'ae'; m['œ'] = 'oe'; m['ø'] = 'o'; m['đ'] = 'd'; m['ł'] = 'l'; m['ħ'] = 'h';
  return m;
})();
/* number and symbol swaps people use for letters */
const FF_LEET = {'0': 'o', '1': 'i', '2': 'z', '3': 'e', '4': 'a', '5': 's', '6': 'b', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i', '|': 'l', '+': 't', '(': 'c', '<': 'c', '[': 'c', '{': 'c', '¿': 'i'};
/* a letter in a pattern also matches the letters it is commonly swapped with */
const FF_CLS = {i: '[il]', l: '[li]', u: '[uv]', v: '[vu]'};
const ffPat = w => w.split('').map(c => (FF_CLS[c] || c) + '+').join('');
const FF_SUFFIX = /^(s|es|z|ed|d|ing|in|er|ers|y|ie|ies|ish|ty|o|os)?$/;
/* where the slurs and hate terms are in the list (the rest is swearing): those stay hidden with the switches off */
const FF_HATE = [33, 71, 80];
let FF_LISTS = null;
function ffLists() {
  if (FF_LISTS) return FF_LISTS;
  const dec = b => (typeof atob == 'function' ? atob(b) : Buffer.from(b, 'base64').toString()).split(',').filter(Boolean);
  FF_LISTS = {
    block: dec(FF_BLOCK).map((w, i) => { const word = w.endsWith('='); const k = w.replace('=', ''); return {k, word, hate: i < FF_HATE[0] || i >= FF_HATE[1] && i < FF_HATE[2], re: new RegExp(ffPat(k), 'y')} }),
    allow: dec(FF_ALLOW).map(k => new RegExp(k.split('').map(c => c + '+').join(''), 'g')),
  };
  return FF_LISTS;
}
/* turns text into a plain a-z skeleton; for every skeleton letter, which character of the text it came from
   and which "word" (run without separators) it belongs to */
/* symbols only stand in for a letter next to letters: "a$$" and "@ss" yes, but a closing "!" or a bracket is punctuation */
const FF_SYM_AFTER = '!¿(<[{', FF_SYM_BOTH = '|+';
function ffSkeleton(chars) {
  let sk = '', at = [], tok = [], t = 0, gap = true;
  const base = chars.map(ch => Array.from(ch.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()).map(c => FF_HOMO[c] ?? c).join(''));
  const isL = i => i >= 0 && i < base.length && /[a-z0-9@$]/.test(base[i]);
  chars.forEach((ch, i) => {
    const f = base[i];
    let out = '';
    for (const d of f) {
      if (FF_SYM_AFTER.includes(d) && !isL(i + 1)) continue;
      if (FF_SYM_BOTH.includes(d) && !(isL(i - 1) && isL(i + 1))) continue;
      const l = FF_LEET[d] ?? d; if (l >= 'a' && l <= 'z') out += l;
    }
    if (!out) { if (!gap) { t++; gap = true } return }
    gap = false;
    for (const c of out) { sk += c; at.push(i); tok.push(t) }
  });
  return {sk, at, tok};
}
/* the bare filter, always on; returns the text with each offending span replaced by dashes */
function ffFilter(s, hateOnly) {
  const chars = Array.from(String(s ?? ''));
  if (!chars.length) return '';
  const {sk, at, tok} = ffSkeleton(chars), L = ffLists(), n = sk.length, hit = new Uint8Array(chars.length);
  const tokStart = i => i == 0 || tok[i - 1] != tok[i];
  const mark = (a, b) => { for (let i = at[a]; i <= at[b]; i++) hit[i] = 1 };
  for (const e of L.block) {
    if (hateOnly && !e.hate) continue;
    for (let i = 0; i < n; i++) {
      e.re.lastIndex = i; const m = e.re.exec(sk); if (!m) continue;
      let b2; const a = i, b = i + m[0].length - 1, one = tok[a] == tok[b];
      /* the rest of the word after the match may only be a plain ending (s, ed, ing...) for whole-word entries */
      let end = b; while (end < n - 1 && tok[end + 1] == tok[b]) end++;
      const tail = sk.slice(b + 1, end + 1);
      /* inside one word: innocent if an allowlisted word around it covers it (scunthorpe, cumin, spicy) */
      if (one) {
        let ws = a; while (ws > 0 && tok[ws - 1] == tok[a]) ws--;
        const word = sk.slice(ws, end + 1);
        let safe = false;
        for (const r of L.allow) { r.lastIndex = 0; let q; while ((q = r.exec(word))) { if (ws + q.index <= a && ws + q.index + q[0].length - 1 >= b) { safe = true; break } } if (safe) break }
        if (safe) continue;
      }
      if (!one || e.word) {
        // spread over several "words" (f u c k) or whole-word only: must start a word and end one
        if (!tokStart(a) || !FF_SUFFIX.test(tail)) continue;
        mark(a, end); i = end; continue;
      }
      if (FF_SUFFIX.test(tail)) b2 = end; else b2 = b;
      mark(a, b2); i = b2;
    }
  }
  /* hate numbers written as digits */
  const plain = chars.map(c => { const q = c.normalize('NFKC'); return q.length == 1 ? q : '_' }).join(''), num = /(^|[^0-9])(1\D{0,2}4\D{0,2}8\D{0,2}8)(?![0-9])/g;
  let m; while ((m = num.exec(plain))) for (let i = m.index + m[1].length; i < m.index + m[0].length; i++) hit[i] = 1;
  return chars.map((c, i) => hit[i] && !/\s/.test(c) ? '-' : c).join('');
}
/* other people's text as you should see it */
const familyOn = () => typeof S == 'undefined' || !S || S.ff !== false;
function cleanText(s, n = 200) { const t = limitText(s, n); return ffFilter(t, !familyOn()) }
/* chat has a switch of its own; whoever had the one old switch off keeps both off (80-settings) */
const chatCleanOn = () => typeof S == 'undefined' || !S || (S.ffc ?? S.ff) !== false;
function cleanChat(s, n = 200) { const t = limitText(s, n); return ffFilter(t, !chatCleanOn()) }
const cleanName = s => cleanText(s, NAME_MAX), cleanTitle = s => cleanText(s, TITLE_MAX);

/* ===== Personal details never go out in chat (owner msg 87) =====
   piiFind(s) -> null, or {k, why}: the first personal detail found in what someone is about to send, where k is
   'phone' (seven or more digits in a row, also typed as words or with spaces, dots and dashes between them; covers
   card numbers, ID numbers and IP addresses), 'email', 'address' (a street address or a postcode), 'link' (web
   addresses), or 'contact' (a handle on another app: "add me on snap", "@someone", name#1234).
   The page checks before sending (game chat, and friend messages before they are encrypted); the server checks
   game chat again (server/chat.js loads this file). Not foolproof, and it does not try to be: it stops the easy
   ways and most of the tricks (spelled-out digits, spaced letters, "at" and "dot"). */
const PII_WHY = {phone: 'a phone number or another long number', email: 'an email address', address: 'a home address', link: 'a web link', contact: 'a way to reach someone on another app'};
const PII_NUM = {zero: '0', oh: '0', o: '0', none: '', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12'};
const PII_TLD = 'com|net|org|io|gg|co|me|tv|xyz|app|dev|ly|be|uk|us|ca|de|fr|ru|au|info|biz|link|site|online|club|live|edu|gov|to|cc|ai|ws|top|fun|shop|store|onion';
const PII_DOMAIN = new RegExp('\\b[a-z0-9-]{2,}\\.(?:[a-z0-9-]+\\.)*(?:' + PII_TLD + ')(?![a-z0-9])');
const PII_APPS = 'snap\\s*chat|snap|sc|insta\\s*gram|insta|ig|discord|disc|dc|tik\\s*tok|tt|whats\\s*app|wa|telegram|tg|kik|facebook|fb|messenger|twitter|twt|reddit|steam|xbox|xbl|psn|playstation|skype|wechat|line|signal|roblox|twitch|youtube|yt|threads|bereal|venmo|cash\\s*app|paypal|email|mail|number|cell|phone|mobile';
function piiFind(s) {
  const raw = String(s ?? '');
  if (!raw.trim()) return null;
  /* one plain lowercase copy: look-alikes and full-width letters to ASCII, accents off, invisible characters out */
  let t = Array.from(raw.normalize('NFKC').replace(FF_INVIS, '')).map(c => { const b = c.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); return FF_HOMO[b] ?? b }).join('');
  t = t.replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\uff0e\u3002\u2024]/g, '.').replace(/[\uff20\uFE6B]/g, '@');
  /* letters typed apart ("j o h n", "5 5 5") are joined for the checks below */
  const joined = t.replace(/\b([a-z0-9@.])\s(?=[a-z0-9@.]\b)/g, '$1');
  const hit = k => ({k, why: PII_WHY[k]});
  for (const u of [t, joined]) {
    /* "at" and "dot" written out, with or without brackets */
    const e = u.replace(/\s*[([{<]\s*(at|@)\s*[)\]}>]\s*|\s+at\s+(?=[a-z0-9-]+\s*(\.|dot|\(dot\)|\[dot\])|gmail|yahoo|hotmail|outlook|icloud|aol|proton|gmx|live\b|msn)/g, '@')
      .replace(/\s*[([{<]\s*(dot|\.)\s*[)\]}>]\s*|\s+dot\s+/g, '.').replace(/\s*@\s*/g, '@').replace(/\s*\.\s*(?=[a-z])/g, '.');
    if (/[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/.test(e)) return hit('email');
    if (/[a-z0-9._%+-]+@(gmail|g\s*mail|yahoo|hotmail|outlook|icloud|aol|proton(mail)?|gmx|live|msn|ymail|me)\b/.test(e)) return hit('email');
    /* web addresses (the game's own is fine) */
    const nl = e.replace(/(https?:\/\/)?(www\.)?grimwood\.party\S*/g, ' ');
    if (/\bhttps?:\/\/|\bwww\.[a-z0-9-]/.test(nl) || PII_DOMAIN.test(nl)) return hit('link');
  }
  /* long numbers: digits and number words in a row, with separators between them */
  const tok = t.replace(/[^a-z0-9@#]+/g, ' ').trim().split(' ');
  let run = '', best = '';
  for (const w of tok) {
    const d = /^\d+$/.test(w) ? w : Object.hasOwn(PII_NUM, w) && !((w == 'o' || w == 'oh') && !run) ? PII_NUM[w] : null;
    if (d != null) { run += d; if (run.length > best.length) best = run } else run = '';
  }
  if (best.length >= 7) return hit('phone');
  /* a digit with letters swapped in (O for 0, l for 1) inside a long number: 555-O1O1-222 */
  const swapped = t.replace(/(?<=\d[\s.-]?)[oO](?=[\s.-]?[\dO])|(?<=\d[\s.-]?)[lI|](?=[\s.-]?\d)/g, m => /[oO]/.test(m) ? '0' : '1');
  if ((swapped.match(/\d/g) || []).length >= 7 && /\d[\d\s().+\-\/]{8,}\d/.test(swapped)) return hit('phone');
  /* street addresses: a house number, up to four words, and a street word */
  if (/\b\d{1,6}[a-z]?\s+(?:[a-z0-9.'-]+\s+){0,4}(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|place|pl|terrace|ter|circle|cir|highway|hwy|parkway|pkwy|crescent|cres|close|grove|gardens|square|sq|trail|trl|pike|alley|row|mews)\b\.?/.test(t)) return hit('address');
  if (/\b(apt|apartment|suite|unit|flat|po box|p\.o\. box)\s*#?\s*\d+/.test(t)) return hit('address');
  if (/\b(i live|my house|my address|address is|i stay)\b[^.!?]{0,30}\b\d{1,6}\b/.test(t)) return hit('address');
  /* postcodes: UK (SW1A 1AA), Canada (K1A 0B1); US ZIP only next to a state or "zip" */
  if (/\b[a-z]{1,2}\d[a-z\d]?\s+\d(?!am\b|pm\b|nd\b|rd\b|th\b|st\b)[a-z]{2}\b/.test(t)) return hit('address');
  if (/\b[a-z]\d[a-z]\s?\d[a-z]\d\b/.test(t)) return hit('address');
  if (/\b(zip|postcode|post code|postal code|zip code)\b[^a-z]{0,6}\w+/.test(t)) return hit('address');
  /* handles on other apps */
  const apps = new RegExp('\\b(' + PII_APPS + ')\\b');
  if (apps.test(t) && /\b(add|follow|dm|msg|message|text|call|hmu|hit me up|my|me on|is|im|i'?m|username|user|handle|@|:)/.test(t) && /\b(add|follow|dm|msg|message|text|call|hmu|hit me up|my|me on|username|user|handle)\b|@\w|:\s*\w/.test(t)) {
    /* "my phone died", "my email" alone are not a handle: there has to be something that looks like one */
    if (/@[a-z0-9_.]{3,}|\b(add|follow|dm|msg|text|hmu|hit me up)\b.{0,12}\b(me|on)\b|\b(is|:)\s*[a-z0-9_.]*\d[a-z0-9_.]*\b|(snap|insta|ig|discord|tiktok|kik|telegram|whats\s*app|steam|xbox|psn|roblox|twitch)\b[^a-z0-9]{0,3}(is|:|@)?\s*[a-z0-9_.]{3,}/.test(t) && !/\b(no|not|dont|don't|never)\b.{0,10}\b(add|follow|dm|text)\b/.test(t)) return hit('contact');
  }
  if (/(^|\s)@[a-z0-9_.]{3,}/.test(t)) return hit('contact');
  if (/\b[a-z0-9_.]{2,32}#\d{4}\b/.test(t)) return hit('contact');
  return null;
}

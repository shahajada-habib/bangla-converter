// Bijoy (SutonnyMJ / *MJ ANSI) <-> Unicode Bangla. No dependencies; runs in browser and Node.
(function (root) {
  'use strict';

  const nukta = s => s.replace(/ড়/g, 'ড়').replace(/ঢ়/g, 'ঢ়').replace(/য়/g, 'য়');
  const C = '[ক-হৎড়ঢ়য়]';
  const CLUSTER = `${C}(?:‍?্${C})*`;

  // "glyph unicode" pairs. Verified against the SutonnyMJ glyph chart.
  const table = text => nukta(text).trim().split(/\s+/);
  const pairs = list => {
    const out = [];
    for (let i = 0; i < list.length; i += 2) out.push([list[i], list[i + 1]]);
    return out;
  };

  // Independent letters, digits, signs: one to one in both directions.
  const BASIC = pairs(table(`
    A অ B ই C ঈ D উ E ঊ F ঋ G এ H ঐ I ও J ঔ
    K ক L খ M গ N ঘ O ঙ P চ Q ছ R জ S ঝ T ঞ U ট V ঠ W ড X ঢ Y ণ Z ত _ থ \` দ a ধ b ন
    c প d ফ e ব f ভ g ম h য i র j ল k শ l ষ m স n হ o ড় p ঢ় q য় r ৎ s ং t ঃ u ঁ
    0 ০ 1 ১ 2 ২ 3 ৩ 4 ৪ 5 ৫ 6 ৬ 7 ৭ 8 ৮ 9 ৯ | । \\ ॥ $ ৳ Ò “ Ó ” Ô ‘ Õ ’ Ñ —`));

  // Full conjunct ligatures.
  const LIG = pairs(table(`
    ° ক্ক ± ক্ট ² ক্ষ্ম ³ ক্ত ´ ক্ম µ ক্র ¶ ক্ষ · ক্স ¹ গ্ন º গ্দ » গ্ধ ¼ ঙ্ক ½ ঙ্গ ¾ জ্জ À জ্ঝ Á জ্ঞ
    Â ঞ্চ Ã ঞ্ছ Ä ঞ্জ Å ঞ্ঝ Æ ট্ট Ç ড্ড È ণ্ট É ণ্ঠ Ë ত্ত Ì ত্থ Î ত্র Ï দ্দ Ð ণ্ড × দ্ধ Ø দ্ব Ù দ্ম
    Ú ন্ঠ Û ন্ড Ü ন্ধ Ý ন্স Þ প্ট ß প্ত à প্প á প্স â ব্জ ã ব্দ ä ব্ধ å ভ্র ç ম্ফ é ল্ক ê ল্গ ë ল্ট ì ল্ড
    í ল্প î ল্ফ ð শ্চ ñ শ্ছ ò ষ্ণ ó ষ্ট ô ষ্ঠ õ ষ্ফ ö স্খ ÷ স্ট ù স্ফ ý হ্ন þ হ্ম`));

  // Glyphs only needed when reading Bijoy.
  const DECODE_EXTRA = pairs(table(`
    ÿ ক্ষ ¸ গু ï শু û হু ü হৃ
    v া w  x ী y ু z ু – ু æ ু ~ ূ ‚ ূ ƒ ূ „ ৃ … ৃ †  ‡  ˆ  ‰  Š ৗ
    ©  ¨ ্য ª ্র « ্র Ö ্র & ্
    ^ ্ব ¡ ্ব ¦ ্ব Ÿ ্ব ¢ ্ভ £ ্ভ্র ¥ ্ম § ্ম ¬ ্ল ø ্ল ­ ্ল œ ্ন è ্ণ ú ্প
    Í ্ত ¿ ্ত্র ‘ ্তু ’ ্থ ‹ ্ক Œ ্ক্র
    • ঙ্ ” চ্ ˜ দ্ ™ দ্ š ন্ › ন্ ¤ ম্ ® ষ্ ¯ স্ — ড়্`));

  const DECODE = new Map([...BASIC, ...LIG, ...DECODE_EXTRA]);

  // Some sources deliver Windows-1252 bytes 0x80-0x9F as control characters.
  const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ';
  const KEEP = /((?:https?:\/\/|www\.)[^\s|]+|[A-Za-z0-9._+-]+@[A-Za-z0-9-]+\.[A-Za-z.]{2,})/;

  function decodeChunk(input) {
    let s = '';
    for (let ch of input) {
      const code = ch.charCodeAt(0);
      if (code >= 0x80 && code <= 0x9F) ch = CP1252[code - 0x80];
      s += DECODE.has(ch) ? DECODE.get(ch) : ch;
    }
    s = s.replace(/্্/g, '্')
      .replace(/র্য/g, 'র‍্য') // i + ya-phala is ra + ya-phala, not reph
      .replace(new RegExp(`(${CLUSTER}্?)([া-ৄৗঁংঃ]*)`, 'g'), 'র্$1$2')
      .replace(//g, 'র্')
      .replace(new RegExp(`([-])(${CLUSTER}্?)`, 'g'), '$2$1')
      .replace(//g, 'ি').replace(//g, 'ে').replace(//g, 'ৈ')
      .replace(/([া-ৄ])(্[যরব])/g, '$2$1')
      .replace(/([ঁংঃ])([া-ৌৗ])/g, '$2$1')
      .replace(/ে া/g, 'ো').replace(/ো/g, 'ো').replace(/ৌ/g, 'ৌ')
      .replace(/অা/g, 'আ');
    return s;
  }

  const toUnicode = text => String(text).split(KEEP).map((part, i) => (i % 2 ? part : decodeChunk(part))).join('');

  // ---------- Unicode -> Bijoy ----------
  const ENCODE = new Map(BASIC.map(([g, u]) => [u, g]));
  [['আ', 'Av'], ['া', 'v'], ['ী', 'x'], ['ৗ', 'Š'], ['্', '&'], ['–', 'Ñ'], ['…', '...'], ['‌', ''], ['‍', '']]
    .forEach(([u, g]) => ENCODE.set(u, g));
  const LIGS = new Map(LIG.map(([g, u]) => [u.replace(/্/g, ''), g]));

  const HALF = { 'ঙ': '•', 'চ': '”', 'দ': '˜', 'ন': '›', 'ম': '¤', 'ষ': '®', 'স': '¯', 'ড়': '—' };
  const full = c => ENCODE.get(c) || c;

  // Dependent (subscript / side) form of c when it follows consonant p.
  function post(c, p) {
    switch (c) {
      case 'ব': return 'সমনষ'.includes(p) ? '^' : 'লশগ'.includes(p) ? '¦' : 'বধহ'.includes(p) ? 'Ÿ' : '¡';
      case 'ল': return 'পবলশস'.includes(p) ? 'ø' : '¬';
      case 'ম': return 'সমষ'.includes(p) ? '§' : '¥';
      case 'ন': return 'œ';
      case 'ণ': return 'è';
      case 'য': return '¨';
      case 'র': return 'পগশ'.includes(p) ? 'Ö' : p === 'ফ' ? '«' : 'ª';
      case 'ভ': return p === 'দ' || p === 'ম' ? '¢' : null;
      case 'ত': return p === 'স' || p === 'ন' ? 'Í' : null;
      case 'থ': return p === 'স' || p === 'ন' ? '’' : null;
      case 'ক': return p === 'স' || p === 'ষ' ? '‹' : null;
      case 'প': return 'মষস'.includes(p) ? 'ú' : null;
      default: return null;
    }
  }

  function halfOf(c, next) {
    if (c === 'দ' && next === 'ভ') return '™';
    if (c === 'ন' && (next === 'ত' || next === 'থ')) return 'š';
    // na + na / ma / ya ... are written with a full na and a subscript.
    if (c === 'ন' && 'নমযবরল'.includes(next)) return null;
    return HALF[c] || null;
  }

  function cluster(cons) {
    const n = cons.length;
    if (n === 1) return full(cons[0]);
    const key = cons.join('');
    if (LIGS.has(key)) return LIGS.get(key);
    const last = cons[n - 1];
    const prev = cons[n - 2];

    // longest ligature prefix followed only by phalas
    for (let k = n - 1; k >= 2; k--) {
      const head = LIGS.get(cons.slice(0, k).join(''));
      if (head && cons.slice(k).every((c, i) => 'যরবলমনণ'.includes(c) && post(c, cons[k + i - 1]))) {
        return head + cons.slice(k).map((c, i) => post(c, cons[k + i - 1])).join('');
      }
    }
    if (last === 'য') return cluster(cons.slice(0, -1)) + '¨';
    if (n > 2 && prev === 'ত' && last === 'র') {
      const h = halfOf(cons[n - 3], 'ত');
      if (h) return (n > 3 ? cluster(cons.slice(0, -2)).replace(/&?$/, '') : h) + '¿';
    }
    if (last === 'র') {
      const h = n > 2 && halfOf(cons[0], cons[1]);
      if (h) return h + cluster(cons.slice(1));
      return cluster(cons.slice(0, -1)) + post('র', prev);
    }
    const first = cons[0];
    const h = halfOf(first, cons[1]);
    if (h) {
      const rest = cons.slice(1);
      if (rest.join('') === 'ভর') return h + '£';
      const side = post(rest[0], first);
      if (side && !LIGS.has(rest.join(''))) {
        return h + side + rest.slice(1).map((c, i) => post(c, rest[i]) || '&' + full(c)).join('');
      }
      return h + cluster(rest);
    }
    // trailing phala on whatever comes before
    const tail = post(last, prev);
    if (tail) return cluster(cons.slice(0, -1)) + tail;
    return full(first) + '&' + cluster(cons.slice(1));
  }

  function syllable(cl, hasant, vowel, startsWord) {
    let reph = '';
    if (/^র্./.test(cl)) { reph = '©'; cl = cl.slice(2); }
    const cons = cl.replace(/‍/g, '').split('্');
    let body = cluster(cons);
    const only = cons.length === 1 ? cons[0] : '';
    const end = cons[cons.length - 1];
    let pre = '';
    let after = '';
    switch (vowel) {
      case 'ি': pre = 'w'; break;
      case 'ে': pre = startsWord ? '†' : '‡'; break;
      case 'ৈ': pre = startsWord ? 'ˆ' : '‰'; break;
      case 'ো': pre = startsWord ? '†' : '‡'; after = 'v'; break;
      case 'ৌ': pre = startsWord ? '†' : '‡'; after = 'Š'; break;
      case 'ু':
        if (only === 'গ' && !reph) body = '¸';
        else if (only === 'শ' && !reph) body = 'ï';
        else if (only === 'হ' && !reph) body = 'û';
        else if (end === 'র') after = 'æ';
        else if (end === 'ত' && body.endsWith('Í')) body = body.slice(0, -1) + '‘';
        else after = only === 'ক' || only === 'ফ' || body.endsWith('‹') ? 'z' : 'y';
        break;
      case 'ূ': after = end === 'র' ? 'ƒ' : '~'; break;
      case 'ৃ':
        if (only === 'হ' && !reph) body = 'ü';
        else after = end === 'ক' || end === 'ফ' ? '…' : '„';
        break;
      default: after = vowel ? ENCODE.get(vowel) || vowel : '';
    }
    // u / uu / ri belong under the base letter, so they go before a ya-phala
    if (body.endsWith('¨') && /^[yz~„…]$/.test(after)) { body = body.slice(0, -1); after += '¨'; }
    return pre + body + reph + (hasant ? '&' : '') + after;
  }

  const SYLLABLE = new RegExp(`(${CLUSTER})(‍?্‌?)?(ে[াৗ]|[া-ৄেৈৗ])?`, 'g');
  const prepare = s => nukta(s).replace(/ো/g, 'ো').replace(/ৌ/g, 'ৌ').replace(/অা/g, 'আ');

  function encodeChunk(text) {
    const s = prepare(text);
    let out = '';
    let at = 0;
    const plain = part => { for (const ch of part) out += ENCODE.has(ch) ? ENCODE.get(ch) : ch; };
    for (const m of s.matchAll(SYLLABLE)) {
      plain(s.slice(at, m.index));
      const before = s[m.index - 1] || '';
      out += syllable(m[1], m[2], m[3], !/[ঁ-য়‌‍]/.test(before));
      at = m.index + m[0].length;
    }
    plain(s.slice(at));
    return out;
  }

  // Text that must keep a normal (English) font next to Bijoy text.
  const LATIN = /([A-Za-z0-9À-ɏ@#$&\\^_`|~]+(?:[ .,:;'\/+=?%()-]+[A-Za-z0-9@#$&_]+)*)/;
  const bijoySegments = text => String(text).split(LATIN)
    .map((part, i) => ({ latin: i % 2 === 1, text: i % 2 ? part : encodeChunk(part) }))
    .filter(seg => seg.text);
  const toBijoy = text => bijoySegments(text).map(seg => seg.text).join('');

  // ---------- Clean-up ----------
  function fixUnicode(text) {
    return nukta(String(text))
      .replace(/([া-্ঁ-ঃ])\1+/g, '$1')
      .replace(new RegExp(`(^|[^ঁ-য়‌‍])([িেৈোৌ])(${CLUSTER})`, 'gm'), '$1$3$2')
      .replace(/([ঁংঃ])([া-ৌৗ])/g, '$2$1')
      .replace(/ো/g, 'ো').replace(/ৌ/g, 'ৌ')
      .replace(/অা/g, 'আ')
      .replace(/([^ \t\n]) +([।,;?!])/g, '$1$2')
      .replace(/([^ \t\n])[ \t]{2,}/g, '$1 ');
  }
  const fixBijoy = text => toBijoy(fixUnicode(toUnicode(text)));

  const api = { toUnicode, toBijoy, bijoySegments, fixUnicode, fixBijoy };
  // Set both: a bundler sees module.exports and supplies a module object of its own.
  root.BanglaConverter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);

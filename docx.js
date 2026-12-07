// Converts the text inside a .docx and keeps its formatting. Browser only, no libraries.
(function () {
  'use strict';
  const { toUnicode, bijoySegments } = window.BanglaConverter;
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const UNICODE_FONT = 'Kalpurush';
  const BIJOY_FONT = 'SutonnyMJ';

  // ---------- zip ----------
  const CRC = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc32 = bytes => {
    let c = 0xFFFFFFFF;
    for (const b of bytes) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

  function readZip(buffer) {
    const view = new DataView(buffer);
    let end = buffer.byteLength - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054B50) end--;
    if (end < 0) throw new Error('not-docx');
    let at = view.getUint32(end + 16, true);
    const entries = [];
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      const method = view.getUint16(at + 10, true);
      const crc = view.getUint32(at + 16, true);
      const size = view.getUint32(at + 20, true);
      const rawSize = view.getUint32(at + 24, true);
      const nameLen = view.getUint16(at + 28, true);
      const local = view.getUint32(at + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLen));
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      entries.push({ name, method, crc, rawSize, data: new Uint8Array(buffer, start, size) });
      at += 46 + nameLen + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    return entries;
  }

  const readText = async e => new TextDecoder().decode(e.method === 8 ? await pipe(e.data, new DecompressionStream('deflate-raw')) : e.data);

  async function writeText(entry, text) {
    const bytes = new TextEncoder().encode(text);
    entry.crc = crc32(bytes);
    entry.rawSize = bytes.length;
    entry.method = 8;
    entry.data = await pipe(bytes, new CompressionStream('deflate-raw'));
  }

  function writeZip(entries) {
    const parts = [];
    const central = [];
    let offset = 0;
    for (const e of entries) {
      const name = new TextEncoder().encode(e.name);
      const head = (len, sig) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); return v; };
      const common = (v, at) => {
        v.setUint16(at, 20, true); v.setUint16(at + 2, 0x0800, true); v.setUint16(at + 4, e.method, true);
        v.setUint32(at + 8, 0x00210000, true); // 1980-01-01
        v.setUint32(at + 10, e.crc, true); v.setUint32(at + 14, e.data.length, true);
        v.setUint32(at + 18, e.rawSize, true); v.setUint16(at + 22, name.length, true);
      };
      const local = head(30, 0x04034B50);
      common(local, 4);
      const dir = head(46, 0x02014B50);
      dir.setUint16(4, 20, true);
      common(dir, 6);
      dir.setUint32(42, offset, true);
      parts.push(local.buffer, name, e.data);
      central.push(dir.buffer, name);
      offset += 30 + name.length + e.data.length;
    }
    const size = central.reduce((n, p) => n + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ---------- word xml ----------
  const kids = (el, name) => [...el.children].filter(c => c.namespaceURI === W && c.localName === name);
  const kid = (el, name) => (el ? kids(el, name)[0] : undefined);
  const attr = (el, name) => (el ? el.getAttributeNS(W, name) : null);
  const fontOf = rPr => { const f = kid(rPr, 'rFonts'); return attr(f, 'ascii') || attr(f, 'hAnsi'); };
  const parse = xml => new DOMParser().parseFromString(xml, 'application/xml');

  // Font a run inherits from its styles when it names none itself.
  function fontResolver(stylesDoc) {
    const styles = new Map();
    let fallback = null;
    let defaultParagraph = null;
    if (stylesDoc) {
      for (const s of stylesDoc.getElementsByTagNameNS(W, 'style')) {
        styles.set(attr(s, 'styleId'), s);
        if (attr(s, 'type') === 'paragraph' && attr(s, 'default') === '1') defaultParagraph = attr(s, 'styleId');
      }
      const def = stylesDoc.getElementsByTagNameNS(W, 'rPrDefault')[0];
      fallback = fontOf(kid(def, 'rPr'));
    }
    const fromStyle = id => {
      for (let depth = 0; id && depth < 20; depth++) {
        const s = styles.get(id);
        if (!s) break;
        const font = fontOf(kid(s, 'rPr'));
        if (font) return font;
        id = attr(kid(s, 'basedOn'), 'val');
      }
      return null;
    };
    return run => {
      const rPr = kid(run, 'rPr');
      let p = run.parentNode;
      while (p && p.localName !== 'p') p = p.parentNode;
      const pStyle = attr(kid(kid(p, 'pPr'), 'pStyle'), 'val') || defaultParagraph;
      return fontOf(rPr) || fromStyle(attr(kid(rPr, 'rStyle'), 'val')) || fromStyle(pStyle) || fallback || '';
    };
  }

  const isTextOnly = run => [...run.children].every(c => ['rPr', 't', 'lastRenderedPageBreak'].includes(c.localName));
  const textOf = run => kids(run, 't').map(t => t.textContent).join('');
  const styleKey = run => {
    const rPr = kid(run, 'rPr');
    return rPr ? [...rPr.children].filter(c => !['lang', 'noProof'].includes(c.localName)).map(c => new XMLSerializer().serializeToString(c)).join('') : '';
  };

  function setText(run, text) {
    const old = kids(run, 't');
    const t = run.ownerDocument.createElementNS(W, 'w:t');
    t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    t.textContent = text;
    if (old.length) run.replaceChild(t, old[0]); else run.appendChild(t);
    old.slice(1).forEach(n => run.removeChild(n));
  }

  function setFont(run, font) {
    const doc = run.ownerDocument;
    let rPr = kid(run, 'rPr');
    if (!rPr) rPr = run.insertBefore(doc.createElementNS(W, 'w:rPr'), run.firstChild);
    let f = kid(rPr, 'rFonts');
    if (!f) {
      const style = kid(rPr, 'rStyle');
      f = rPr.insertBefore(doc.createElementNS(W, 'w:rFonts'), style ? style.nextSibling : rPr.firstChild);
    }
    ['asciiTheme', 'hAnsiTheme', 'cstheme', 'eastAsiaTheme', 'hint'].forEach(a => f.removeAttributeNS(W, a));
    ['ascii', 'hAnsi', 'cs', 'eastAsia'].forEach(a => f.setAttributeNS(W, 'w:' + a, font));
    // Unicode Bangla is "complex script": it takes its size and weight from the *Cs properties.
    if (font === UNICODE_FONT) {
      for (const [from, to] of [['sz', 'szCs'], ['b', 'bCs'], ['i', 'iCs']]) {
        const src = kid(rPr, from);
        if (src && !kid(rPr, to)) {
          const copy = doc.createElementNS(W, 'w:' + to);
          if (attr(src, 'val') !== null && src.hasAttributeNS(W, 'val')) copy.setAttributeNS(W, 'w:val', attr(src, 'val'));
          rPr.insertBefore(copy, src.nextSibling);
        }
      }
    } else {
      kids(rPr, 'cs').forEach(n => rPr.removeChild(n));
    }
  }

  function convertPart(doc, resolve, direction) {
    // Decide every run's font before changing anything.
    const runs = [...doc.getElementsByTagNameNS(W, 'r')];
    const wanted = new Set(runs.filter(r => {
      if (!kids(r, 't').length) return false;
      return direction === 'u' ? /MJ\b|SutonnyMJ/i.test(resolve(r)) : /[ঀ-৿]/.test(textOf(r));
    }));

    // Word splits words across runs; join neighbours that look the same.
    for (const run of runs) {
      if (!wanted.has(run) || !run.parentNode || !isTextOnly(run)) continue;
      const key = styleKey(run);
      let next = run.nextElementSibling;
      while (next) {
        if (next.localName === 'proofErr') { const after = next.nextElementSibling; next.remove(); next = after; continue; }
        if (!wanted.has(next) || !isTextOnly(next) || styleKey(next) !== key) break;
        setText(run, textOf(run) + textOf(next));
        const after = next.nextElementSibling;
        next.remove();
        next = after;
      }
    }

    let count = 0;
    for (const run of wanted) {
      if (!run.parentNode) continue;
      count++;
      if (direction === 'u') {
        for (const t of kids(run, 't')) {
          t.textContent = toUnicode(t.textContent);
          t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
        }
        setFont(run, UNICODE_FONT);
        continue;
      }
      // Unicode -> Bijoy: English pieces must stay in their own font, so split the run.
      const pieces = [];
      for (const child of [...run.children]) {
        if (child.localName === 'rPr') continue;
        if (child.localName === 't') {
          for (const seg of bijoySegments(child.textContent)) pieces.push(seg);
        } else pieces.push({ node: child });
      }
      for (const piece of pieces) {
        const copy = run.cloneNode(false);
        const rPr = kid(run, 'rPr');
        if (rPr) copy.appendChild(rPr.cloneNode(true));
        if (piece.node) copy.appendChild(piece.node);
        else {
          setText(copy, piece.text);
          if (!piece.latin) setFont(copy, BIJOY_FONT);
        }
        run.parentNode.insertBefore(copy, run);
      }
      run.remove();
    }
    return count;
  }

  async function convertDocx(buffer, direction) {
    const entries = readZip(buffer);
    const find = name => entries.find(e => e.name === name);
    if (!find('word/document.xml')) throw new Error('not-docx');
    const styles = find('word/styles.xml');
    const resolve = fontResolver(styles ? parse(await readText(styles)) : null);
    let count = 0;
    for (const entry of entries) {
      if (!/^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/.test(entry.name)) continue;
      const doc = parse(await readText(entry));
      const changed = convertPart(doc, resolve, direction);
      if (changed) {
        await writeText(entry, new XMLSerializer().serializeToString(doc));
        count += changed;
      }
    }
    return { blob: writeZip(entries), count };
  }

  window.convertDocx = convertDocx;
})();

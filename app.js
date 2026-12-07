(function () {
  'use strict';
  const { toUnicode, toBijoy, bijoySegments, fixUnicode, fixBijoy } = window.BanglaConverter;
  const $ = id => document.getElementById('bfc-' + id);
  const app = document.querySelector('.bfc');
  // A page in another language passes its own text in data-text.
  const T = Object.assign({
    stats: 'অক্ষর :chars · শব্দ :words · বাক্য :sentences · অনুচ্ছেদ :paragraphs',
    foundBijoy: 'বিজয়ের লেখা পাওয়া গেছে — ইউনিকোডে কনভার্ট করা হলো',
    foundUnicode: 'ইউনিকোড লেখা পাওয়া গেছে — বিজয়ে কনভার্ট করা হলো',
    copyFailed: 'কপি করা যায়নি',
    copied: 'কপি হয়েছে',
    copiedRich: 'কপি হয়েছে — এখন Word-এ পেস্ট করুন',
    noRich: 'এই ব্রাউজারে ফরম্যাটসহ কপি হয় না, "কপি" ব্যবহার করুন',
    empty: 'বক্সে কোনো লেখা নেই',
    fixed: 'ভাঙা কার-চিহ্ন ও বাড়তি স্পেস ঠিক করা হলো',
    noFont: 'এই কম্পিউটারে SutonnyMJ নেই, তাই বিজয় বক্সে কোড দেখাবে (কনভার্ট ঠিকই হবে)',
    voice: '🎙 ভয়েস',
    stop: '■ থামান',
    voiceNote: 'আপনার কণ্ঠ ব্রাউজারের স্পিচ সার্ভিসে পাঠানো হয়',
    micDenied: 'মাইক্রোফোনের অনুমতি দিন',
    voiceFailed: 'ভয়েস টাইপিং চালু হয়নি: ',
    converting: 'কনভার্ট হচ্ছে…',
    noBijoyInFile: 'ফাইলে বিজয় (MJ ফন্ট) লেখা পাওয়া যায়নি',
    noUnicodeInFile: 'ফাইলে ইউনিকোড বাংলা পাওয়া যায়নি',
    wrongType: 'শুধু .docx বা .txt ফাইল দিন (.doc হলে Word থেকে .docx করে নিন)',
    downloaded: 'কনভার্ট করা ফাইল ডাউনলোড হয়েছে',
    badFile: 'ফাইলটা কনভার্ট করা যায়নি। এটা সঠিক .docx বা .txt কি না দেখুন।',
    stacked: '⇅ উপরে-নিচে',
    sideBySide: '⇆ পাশাপাশি',
  }, JSON.parse(app.dataset.text || '{}'));
  const locale = document.documentElement.lang === 'en' ? 'en-US' : 'bn-BD';
  const uni = $('uni');
  const bij = $('bij');
  const status = $('status');
  let source = 'uni'; // the box the user wrote in last
  let backup = null;

  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode or full */ } },
  };

  function say(message, isError) {
    status.textContent = message;
    status.classList.toggle('error', !!isError);
    clearTimeout(say.timer);
    say.timer = setTimeout(() => { status.textContent = ''; }, 4000);
  }

  function stats() {
    for (const [pane, box] of [['uni', uni], ['bij', bij]]) {
      const text = box.value;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const sentences = (text.match(pane === 'uni' ? /[^।?!.\n]+[।?!.]*/g : /[^|?!.\n]+[|?!.]*/g) || []).filter(s => s.trim()).length;
      const paragraphs = text.split(/\n+/).filter(p => p.trim()).length;
      const num = n => n.toLocaleString(locale);
      document.querySelector(`[data-pane="${pane}"] .stats`).textContent =
        T.stats.replace(':chars', num([...text].length)).replace(':words', num(words)).replace(':sentences', num(sentences)).replace(':paragraphs', num(paragraphs));
    }
  }

  function sync(from) {
    source = from;
    if (from === 'uni') bij.value = toBijoy(uni.value);
    else uni.value = toUnicode(bij.value);
    stats();
    store.set('bfc-source', source);
    store.set('bfc-text', from === 'uni' ? uni.value : bij.value);
  }

  uni.addEventListener('input', () => {
    // Bijoy text pasted into the Unicode box: move it where it belongs.
    if (/[†‡ˆ‰¨©ª¯š]/.test(uni.value) && !/[ঀ-৿]/.test(uni.value)) {
      bij.value = uni.value;
      sync('bij');
      say(T.foundBijoy);
    } else sync('uni');
  });
  bij.addEventListener('input', () => {
    const v = bij.value;
    const bn = (v.match(/[ঀ-৿]/g) || []).length;
    const latin = (v.match(/[A-Za-z]/g) || []).length;
    if (bn && (latin === 0 || bn > latin * 3)) {
      // Unicode text pasted into the Bijoy box: move it where it belongs.
      uni.value = v;
      sync('uni');
      say(T.foundUnicode);
    } else if (bn) {
      // Bijoy keyboard that sends some keys (often a kar) as Unicode:
      // turn the stray Unicode letters into Bijoy codes in place, keep the caret.
      const pos = bij.selectionStart;
      const atEnd = pos === v.length;
      const fixed = toBijoy(toUnicode(v));
      bij.value = fixed;
      const np = atEnd ? fixed.length : Math.max(0, Math.min(fixed.length, pos + fixed.length - v.length));
      bij.setSelectionRange(np, np);
      sync('bij');
    } else sync('bij');
  });

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function copy(box) {
    try { await navigator.clipboard.writeText(box.value); }
    catch { box.select(); if (!document.execCommand('copy')) return say(T.copyFailed, true); }
    say(T.copied);
  }

  async function copyRich() {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = bijoySegments(uni.value).map(s =>
      `<span style="font-family:'${s.latin ? 'Times New Roman' : 'SutonnyMJ'}'">${esc(s.text).replace(/\n/g, '<br>')}</span>`).join('');
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([`<meta charset="utf-8"><div style="white-space:pre-wrap">${html}</div>`], { type: 'text/html' }),
        'text/plain': new Blob([bij.value], { type: 'text/plain' }),
      })]);
      say(T.copiedRich);
    } catch { say(T.noRich, true); }
  }

  document.querySelectorAll('[data-act]').forEach(button => button.addEventListener('click', () => {
    const pane = button.closest('[data-pane]').dataset.pane;
    const box = pane === 'uni' ? uni : bij;
    if (!box.value) return say(T.empty, true);
    switch (button.dataset.act) {
      case 'copy': return copy(box);
      case 'rich': return copyRich();
      case 'save': return download(new Blob(['﻿' + box.value], { type: 'text/plain;charset=utf-8' }), pane === 'uni' ? 'unicode.txt' : 'bijoy.txt');
      case 'fix':
        box.value = pane === 'uni' ? fixUnicode(box.value) : fixBijoy(box.value);
        sync(pane);
        return say(T.fixed);
    }
  }));

  $('clear').addEventListener('click', () => {
    if (!uni.value && !bij.value) return;
    backup = { uni: uni.value, bij: bij.value, source };
    uni.value = bij.value = '';
    sync(source);
    $('undo').hidden = false;
  });
  $('undo').addEventListener('click', () => {
    uni.value = backup.uni;
    bij.value = backup.bij;
    sync(backup.source);
    $('undo').hidden = true;
  });

  $('raw').addEventListener('change', e => bij.classList.toggle('raw', e.target.checked));
  // Without the font installed the Bijoy box would look like random letters anyway.
  const probe = () => {
    const ctx = document.createElement('canvas').getContext('2d');
    return ['monospace', 'serif'].some(base => {
      ctx.font = `40px ${base}`;
      const plain = ctx.measureText('Avwg evsjv').width;
      ctx.font = `40px SutonnyMJ, ${base}`;
      return ctx.measureText('Avwg evsjv').width !== plain;
    });
  };
  if (!probe()) say(T.noFont, true);

  // ---------- layout: side by side or one above the other ----------
  if ($('layout')) {
    const panes = app.querySelector('.bfc-panes');
    const btn = $('layout');
    const setLayout = (l) => {
      const stacked = l === 'stacked';
      panes.classList.toggle('stacked', stacked);
      btn.textContent = stacked ? T.sideBySide : T.stacked;
      btn.setAttribute('aria-pressed', String(stacked));
    };
    setLayout(store.get('bfc-layout') || 'side');
    btn.addEventListener('click', () => {
      const next = panes.classList.contains('stacked') ? 'side' : 'stacked';
      setLayout(next);
      store.set('bfc-layout', next);
    });
  }

  // ---------- theme ----------
  // Only the standalone page has the button; inside a site the site decides the colours.
  if ($('theme')) {
    const setTheme = t => { document.documentElement.dataset.theme = t; };
    setTheme(store.get('bfc-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    $('theme').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(next);
      store.set('bfc-theme', next);
    });
  }

  // ---------- voice typing (the browser's speech service does the recognition) ----------
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voice = $('voice');
  let recognition = null;
  if (!Speech) { voice.hidden = true; $('voiceLang').hidden = true; }
  voice.title = T.voiceNote;
  voice.addEventListener('click', () => {
    if (recognition) return recognition.stop();
    recognition = new Speech();
    recognition.lang = $('voiceLang').value;
    recognition.continuous = true;
    recognition.onresult = event => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (!event.results[i].isFinal) continue;
        const said = event.results[i][0].transcript.trim();
        const at = uni.selectionStart;
        const gap = at && !/\s$/.test(uni.value.slice(0, at)) ? ' ' : '';
        uni.setRangeText(gap + said, at, uni.selectionEnd, 'end');
        sync('uni');
      }
    };
    recognition.onerror = e => say(e.error === 'not-allowed' ? T.micDenied : T.voiceFailed + e.error, true);
    recognition.onend = () => { recognition = null; voice.classList.remove('on'); voice.textContent = T.voice; };
    recognition.start();
    voice.classList.add('on');
    voice.textContent = T.stop;
  });

  // ---------- files ----------
  async function handle(file) {
    if (!file) return;
    const direction = $('direction').value;
    const suffix = direction === 'u' ? '-unicode' : '-bijoy';
    try {
      if (/\.docx$/i.test(file.name)) {
        say(T.converting);
        const { blob, count } = await window.convertDocx(await file.arrayBuffer(), direction);
        if (!count) return say(direction === 'u' ? T.noBijoyInFile : T.noUnicodeInFile, true);
        download(blob, file.name.replace(/\.docx$/i, suffix + '.docx'));
      } else if (/\.txt$/i.test(file.name)) {
        const text = await file.text();
        const out = direction === 'u' ? toUnicode(text) : toBijoy(text);
        download(new Blob(['﻿' + out.replace(/^﻿/, '')], { type: 'text/plain;charset=utf-8' }), file.name.replace(/\.txt$/i, suffix + '.txt'));
      } else return say(T.wrongType, true);
      say(T.downloaded);
    } catch (error) {
      console.error(error);
      say(T.badFile, true);
    }
  }
  $('file').addEventListener('change', e => { handle(e.target.files[0]); e.target.value = ''; });
  const drop = $('drop');
  // Stop the browser from opening a file dropped outside the drop zone.
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => e.preventDefault());
  drop.addEventListener('dragover', () => drop.classList.add('over'));
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { drop.classList.remove('over'); handle(e.dataTransfer.files[0]); });

  // ---------- restore the last text ----------
  const saved = store.get('bfc-text');
  if (saved) {
    const from = store.get('bfc-source') === 'bij' ? 'bij' : 'uni';
    (from === 'uni' ? uni : bij).value = saved;
    sync(from);
  } else stats();
})();

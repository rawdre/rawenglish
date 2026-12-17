/* Raw English Books — core: data, storage, speech, helpers. v1.0.0
 * Book content is English-only by rule. Only UI chrome is bilingual (via RawLang.t).
 */
(() => {
  'use strict';

  const BOOK_IDS = ['book1', 'book2', 'book3'];
  const SEEN_KEY = 'rawbooks_seen_v1';
  const KIND_ORDER = ['verbs', 'vocab', 'expressions'];
  const SLOW_RATE = 0.7;
  const NORMAL_RATE = 1;

  /* ---------- tiny helpers ---------- */
  const t = (pt, en) => (window.RawLang ? window.RawLang.t(pt, en) : pt);

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------- data ---------- */
  const cache = new Map();

  function loadBook(id) {
    if (!BOOK_IDS.includes(id)) return Promise.reject(new Error('Unknown book: ' + id));
    if (cache.has(id)) return cache.get(id);
    const p = fetch(`data/${id}.json?v=1.0.0`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} loading ${id}`);
        return r.json();
      })
      .then(normalizeBook)
      .catch((err) => {
        cache.delete(id);
        throw err;
      });
    cache.set(id, p);
    return p;
  }

  const loadAll = () => Promise.all(BOOK_IDS.map(loadBook));

  /** Turns the raw JSON into a book with stable item keys and expanded review lessons. */
  function normalizeBook(raw) {
    const lessons = (raw.lessons || []).map((l) => ({ ...l }));
    const byN = new Map(lessons.map((l) => [l.n, l]));
    const decorate = (lesson, kind) => (lesson[kind] || []).map((it) => ({
      ...it,
      kind,
      label: kind === 'expressions' ? it.text : it.word,
      key: `${kind}|${String(kind === 'expressions' ? it.text : it.word).toLowerCase()}`,
      examples: Array.isArray(it.examples) ? it.examples : []
    }));

    lessons.forEach((l) => KIND_ORDER.forEach((k) => { l[k] = decorate(l, k); }));
    lessons.forEach((l) => {
      if (!l.review || !Array.isArray(l.reviewOf)) return;
      KIND_ORDER.forEach((k) => {
        const seen = new Set();
        l[k] = l.reviewOf.flatMap((n) => (byN.get(n) ? byN.get(n)[k] : []))
          .filter((it) => (seen.has(it.key) ? false : seen.add(it.key)));
      });
    });

    const unique = new Map();
    lessons.filter((l) => !l.review).forEach((l) => KIND_ORDER.forEach((k) => {
      l[k].forEach((it) => { if (!unique.has(it.key)) unique.set(it.key, it); });
    }));
    return { ...raw, lessons, uniqueKeys: [...unique.keys()] };
  }

  const lessonItems = (lesson) => KIND_ORDER.flatMap((k) => lesson[k] || []);
  const findLesson = (book, n) => book.lessons.find((l) => String(l.n) === String(n));

  /* ---------- progress (seen words) ---------- */
  function seenSet(bookId) {
    const all = readJSON(SEEN_KEY, {});
    return new Set(Array.isArray(all[bookId]) ? all[bookId] : []);
  }

  function markSeen(bookId, key) {
    const all = readJSON(SEEN_KEY, {});
    const list = Array.isArray(all[bookId]) ? all[bookId] : [];
    if (list.includes(key)) return false;
    writeJSON(SEEN_KEY, { ...all, [bookId]: [...list, key] });
    return true;
  }

  function percent(keys, seen) {
    if (!keys.length) return 0;
    const n = keys.filter((k) => seen.has(k)).length;
    return Math.round((n / keys.length) * 100);
  }

  const bookProgress = (book) => percent(book.uniqueKeys, seenSet(book.id));
  const lessonProgress = (book, lesson) => percent(lessonItems(lesson).map((i) => i.key), seenSet(book.id));

  /* ---------- speech ---------- */
  const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  let voice = null;
  const PREFERRED = ['Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Samantha', 'Microsoft Zira'];

  function pickVoice() {
    if (!synth) return null;
    const voices = synth.getVoices() || [];
    const us = voices.filter((v) => /^en[-_]US$/i.test(v.lang));
    const pref = PREFERRED.map((name) => us.find((v) => v.name.includes(name))).find(Boolean);
    voice = pref || us[0] || voices.find((v) => /^en/i.test(v.lang)) || null;
    return voice;
  }

  if (synth) {
    pickVoice();
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', pickVoice);
    else synth.onvoiceschanged = pickVoice;
  }

  const canSpeak = () => Boolean(synth && typeof window.SpeechSynthesisUtterance === 'function');

  function speak(text, slow) {
    if (!canSpeak()) {
      toast(t('Áudio indisponível neste navegador.', 'Audio is not available in this browser.'));
      return false;
    }
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/\s—\s/g, '. '));
      u.lang = 'en-US';
      u.rate = slow ? SLOW_RATE : NORMAL_RATE;
      const v = voice || pickVoice();
      if (v) u.voice = v;
      u.onerror = (e) => {
        if (e && e.error && e.error !== 'interrupted' && e.error !== 'canceled') {
          toast(t('Não foi possível tocar o áudio.', 'Could not play the audio.'));
        }
      };
      synth.speak(u);
      return true;
    } catch (err) {
      toast(t('Não foi possível tocar o áudio.', 'Could not play the audio.'));
      return false;
    }
  }

  /* ---------- links ---------- */
  const IMAGE_CONTEXT = {
    can: 'soda can', watch: 'wrist watch', fall: 'fall season autumn', check: 'restaurant check bill',
    bill: 'restaurant bill', quarter: 'quarter coin', glasses: 'eyeglasses', board: 'classroom board',
    file: 'office file folder', play: 'theater play', change: 'coins change money', order: 'restaurant order',
    light: 'light color', dark: 'dark color', key: 'door key', box: 'cardboard box', ring: 'gold ring',
    rare: 'rare steak', medium: 'medium steak', 'well done': 'well done steak', cards: 'playing cards',
    coach: 'airplane coach seat', interest: 'bank interest rate', deal: 'business deal handshake',
    cab: 'taxi cab', field: 'soccer field', picture: 'photo picture', game: 'soccer game', rose: 'rose flower',
    ice: 'ice cubes', letter: 'mail letter', store: 'store shop', date: 'calendar date'
  };

  function imageUrl(item) {
    const raw = item.label.replace(/[()]/g, '').trim();
    const lower = raw.toLowerCase();
    let q = IMAGE_CONTEXT[lower] || raw;
    if (item.kind === 'verbs' && !IMAGE_CONTEXT[lower]) q = `${raw.split(/\s*\/\s*/)[0].replace(/^to\s+/i, '')} verb action`;
    return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
  }

  function tutorUrl(item, sentence) {
    const s = sentence || item.examples[0] || item.label;
    return `../app/?practice=${encodeURIComponent(s)}&word=${encodeURIComponent(item.label)}`;
  }

  /** Highlights the target word (and its forms) inside an example sentence. Returns safe HTML. */
  function highlight(sentence, item) {
    const parts = [item.label];
    if (item.forms) parts.push(...item.forms.split(/\s*[–/-]\s*/));
    const alts = [...new Set(parts
      .flatMap((p) => p.split(/\s*\/\s*/))
      .map((p) => p.replace(/^to\s+/i, '').replace(/[().…]/g, '').trim())
      .filter((p) => p.length > 1 || /^i$/i.test(p)))]
      .sort((a, b) => b.length - a.length)
      .map(escRe);
    const safe = esc(sentence);
    if (!alts.length) return safe;
    const re = new RegExp(`\\b(${alts.join('|')})(s|es|ies|ed|d|ing)?\\b`, 'gi');
    return safe.replace(re, '<mark>$&</mark>');
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  window.RawBooks = {
    BOOK_IDS, KIND_ORDER, t, esc, readJSON, writeJSON,
    loadBook, loadAll, lessonItems, findLesson,
    seenSet, markSeen, bookProgress, lessonProgress,
    canSpeak, speak, imageUrl, tutorUrl, highlight, toast
  };
})();

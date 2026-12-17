/* Raw English Books — flashcards with a simple Leitner spaced-repetition queue. v1.0.0
 * Front: the word. Back: forms + example sentences + listen + pictures. Never a translation.
 */
(() => {
  'use strict';
  const B = window.RawBooks;
  const { t, esc } = B;

  const SRS_KEY = 'rawbooks_srs_v1';
  const DAY = 24 * 60 * 60 * 1000;
  const BOX_DAYS = [0, 1, 3, 7, 14, 30];
  const AGAIN_GAP = 3; // card comes back after this many other cards
  const KIND_LABEL = { verbs: 'Verb', vocab: 'Vocabulary', expressions: 'Express Yourself' };

  let session = null;

  /* ---------- SRS storage ---------- */
  function srsFor(bookId) {
    const all = B.readJSON(SRS_KEY, {});
    return all[bookId] && typeof all[bookId] === 'object' ? all[bookId] : {};
  }

  function saveCard(bookId, key, card) {
    const all = B.readJSON(SRS_KEY, {});
    const book = all[bookId] && typeof all[bookId] === 'object' ? all[bookId] : {};
    B.writeJSON(SRS_KEY, { ...all, [bookId]: { ...book, [key]: card } });
  }

  function dueItems(bookId, items, now) {
    const srs = srsFor(bookId);
    return items
      .map((it) => ({ it, card: srs[it.key] || { b: 0, d: 0 } }))
      .filter(({ card }) => card.d <= now)
      .sort((a, b) => a.card.d - b.card.d)
      .map(({ it }) => it);
  }

  /* ---------- session ---------- */
  function start(book, lesson, root, forceAll) {
    const items = B.lessonItems(lesson);
    const queue = forceAll ? [...items] : dueItems(book.id, items, Date.now());
    session = { book, lesson, root, queue, flipped: false, done: 0, knew: 0, total: queue.length };
    paint();
  }

  function answer(knew) {
    if (!session || !session.flipped) return;
    const [item, ...rest] = session.queue;
    const prev = srsFor(session.book.id)[item.key] || { b: 0, d: 0 };
    if (knew) {
      const b = Math.min(prev.b + 1, BOX_DAYS.length - 1);
      saveCard(session.book.id, item.key, { b, d: Date.now() + BOX_DAYS[b] * DAY });
      session = { ...session, queue: rest, done: session.done + 1, knew: session.knew + 1, flipped: false };
    } else {
      saveCard(session.book.id, item.key, { b: 0, d: Date.now() });
      const pos = Math.min(AGAIN_GAP, rest.length);
      const queue = [...rest.slice(0, pos), item, ...rest.slice(pos)];
      session = { ...session, queue, flipped: false };
    }
    paint();
    const target = session.root.querySelector('.fc-card, .fc-done .btn');
    if (target) target.focus();
  }

  function flip() {
    if (!session || !session.queue.length || session.flipped) return;
    session = { ...session, flipped: true };
    B.markSeen(session.book.id, session.queue[0].key);
    paint();
    const knew = session.root.querySelector('[data-fc="knew"]');
    if (knew) knew.focus();
  }

  /* ---------- rendering ---------- */
  function header() {
    const { book, lesson } = session;
    return `<nav class="bk-wrap crumbs" aria-label="${esc(t('Navegação', 'Breadcrumb'))}">
        <a href="#/">${t('Estante', 'Bookshelf')}</a><span aria-hidden="true">/</span>
        <a href="#/b/${esc(book.id)}">${esc(book.title)}</a><span aria-hidden="true">/</span>
        <a href="#/b/${esc(book.id)}/l/${esc(lesson.n)}">${esc(lesson.title)}</a><span aria-hidden="true">/</span>
        <span aria-current="page">Flashcards</span>
      </nav>`;
  }

  function backFace(item) {
    const ex = item.examples.map((s, i) => `<li><p>${B.highlight(s, item)}</p>
      <button type="button" class="icon-btn" data-fc-say="${i}" aria-label="${esc(t('Ouvir frase', 'Play sentence'))} ${i + 1}">🔊</button></li>`).join('');
    return `${item.forms ? `<p class="sheet-forms">${esc(item.forms)}</p>` : ''}
      <ul class="sheet-examples">${ex}</ul>
      <a class="fc-img" href="${esc(B.imageUrl(item))}" target="_blank" rel="noopener noreferrer">🖼️ ${t('Ver imagens', 'See pictures')}<span class="sr-only"> (${t('abre em nova aba', 'opens in a new tab')})</span></a>`;
  }

  function cardView() {
    const item = session.queue[0];
    const pos = session.done + 1;
    const pct = session.total ? Math.round((session.done / session.total) * 100) : 0;
    return `<div class="fc-top">
        <h1 class="display fc-title" tabindex="-1">${esc(session.lesson.title)} <em class="serif">flashcards</em></h1>
        <p class="fc-count"><b>${Math.min(pos, session.total)}</b> / ${session.total}</p>
      </div>
      <div class="meter meter--fc" aria-hidden="true"><span style="width:${pct}%"></span></div>
      <div class="fc-stage">
        <div class="fc-card${session.flipped ? ' is-flipped' : ''}" ${session.flipped ? '' : 'role="button" tabindex="0"'} data-fc="flip"
          aria-label="${esc(session.flipped ? item.label : `${item.label} — ${t('toque para virar', 'tap to flip')}`)}">
          <p class="eyebrow">${KIND_LABEL[item.kind]}</p>
          <p class="fc-word">${esc(item.label)}</p>
          <button type="button" class="icon-btn fc-say" data-fc="say" aria-label="${esc(t('Ouvir palavra', 'Play word'))}">🔊</button>
          ${session.flipped ? `<div class="fc-back">${backFace(item)}</div>`
            : `<p class="fc-hint">${t('Lembra de uma frase? Toque para virar.', 'Can you think of a sentence? Tap to flip.')}</p>`}
        </div>
      </div>
      <div class="fc-actions">
        ${session.flipped
          ? `<button type="button" class="btn btn-ghost-ink" data-fc="again">↺ ${t('De novo', 'Again')}</button>
             <button type="button" class="btn btn-lime" data-fc="knew">✓ ${t('Eu sabia', 'I knew it')}</button>`
          : `<button type="button" class="btn btn-ink" data-fc="flip">${t('Virar cartão', 'Flip card')}</button>`}
      </div>
      <p class="fc-keys">${t('Teclado: Espaço vira · 1 de novo · 2 eu sabia', 'Keyboard: Space flips · 1 again · 2 I knew it')}</p>`;
  }

  function doneView() {
    const { book, lesson, total, knew } = session;
    const msg = total
      ? t(`Sessão completa! Você revisou ${total} cartões.`, `Session complete! You reviewed ${total} cards.`)
      : t('Nada para revisar agora — volte amanhã ou pratique tudo de novo.', 'Nothing due right now — come back tomorrow or practice everything again.');
    return `<div class="fc-done">
        <img src="../assets/mascot.webp" alt="" width="120" height="120">
        <h1 class="display" tabindex="-1">${total ? t('Mandou bem!', 'Nice work!') : t('Tudo em dia!', 'All caught up!')}</h1>
        <p class="lead">${esc(msg)}${total ? ` (${knew}/${total})` : ''}</p>
        <div class="fc-actions">
          <button type="button" class="btn btn-lime" data-fc="all">⚡ ${t('Praticar tudo de novo', 'Practice everything again')}</button>
          <a class="btn btn-ghost-ink" href="#/b/${esc(book.id)}/l/${esc(lesson.n)}">${t('Voltar à lição', 'Back to the lesson')}</a>
        </div>
      </div>`;
  }

  function paint() {
    const body = session.queue.length ? cardView() : doneView();
    session.root.innerHTML = `${header()}<section class="bk-wrap fc" aria-live="polite">${body}</section>`;
  }

  /* ---------- events (delegated on the view root) ---------- */
  function onClick(e) {
    if (!session) return;
    const el = e.target.closest('[data-fc], [data-fc-say]');
    if (!el) return;
    if (el.dataset.fcSay !== undefined) {
      e.stopPropagation();
      B.speak(session.queue[0].examples[Number(el.dataset.fcSay)]);
      return;
    }
    const act = el.dataset.fc;
    if (act === 'say') { e.stopPropagation(); B.speak(session.queue[0].label); }
    else if (act === 'flip') flip();
    else if (act === 'knew') answer(true);
    else if (act === 'again') answer(false);
    else if (act === 'all') start(session.book, session.lesson, session.root, true);
  }

  function onKey(e) {
    if (!session || !document.contains(session.root.querySelector('.fc')) || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if ((e.key === ' ' || e.key === 'Enter') && e.target.dataset && e.target.dataset.fc === 'flip' && tag !== 'button') {
      e.preventDefault();
      flip();
    } else if (e.key === ' ' && tag !== 'button' && tag !== 'a') {
      e.preventDefault();
      flip();
    } else if (e.key === '1') answer(false);
    else if (e.key === '2') answer(true);
  }

  function mount(book, lesson, root) {
    if (!root.dataset.fcBound) {
      root.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);
      root.dataset.fcBound = '1';
    }
    start(book, lesson, root, false);
  }

  function refresh() {
    if (session && document.contains(session.root.querySelector('.fc'))) paint();
  }

  function stop() { session = null; }

  window.RawBooksPractice = { mount, refresh, stop };
})();

/* Raw English Books — views: library, book (lesson list), lesson reader. v1.0.0 */
(() => {
  'use strict';
  const B = window.RawBooks;
  const { t, esc } = B;

  const NUMERALS = { book1: 'One', book2: 'Two', book3: 'Three' };
  const LEVEL_PT = { Beginner: 'Iniciante', Elementary: 'Básico', 'Pre-intermediate': 'Pré-intermediário' };
  const SECTION = {
    verbs: { title: 'Verbs', kicker: () => t('Ações da lição', 'This lesson’s actions') },
    vocab: { title: 'Vocabulary', kicker: () => t('Palavras do dia a dia', 'Everyday words') },
    expressions: { title: 'Express Yourself', kicker: () => t('Frases prontas para usar', 'Ready-to-use chunks') }
  };

  const levelLabel = (level) => t(LEVEL_PT[level] || level, level);

  function progressBar(pct, label) {
    return `<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(label)}">
      <span style="width:${pct}%"></span></div>`;
  }

  /* ---------- library ---------- */
  function cover(book, tag) {
    const pct = B.bookProgress(book);
    const lessons = book.lessons.length;
    const words = book.uniqueKeys.length;
    return `<${tag} class="cover cover--${esc(book.id)}" href="#/b/${esc(book.id)}">
      <span class="cover-spine" aria-hidden="true"></span>
      <span class="cover-top">
        <span class="cover-brand"><img src="../assets/logo-raw.png" alt="" width="46" height="30">Raw English</span>
        <span class="cover-level">${esc(levelLabel(book.level))}</span>
      </span>
      <span class="cover-title"><span class="cover-book">Book</span><em class="serif">${esc(NUMERALS[book.id] || '')}</em></span>
      <span class="cover-grammar">${esc(book.grammar || '')}</span>
      <span class="cover-foot">
        <span class="cover-meta">${lessons} ${t('lições', 'lessons')} · ${words} ${t('itens', 'items')}</span>
        <span class="cover-pct"><b>${pct}%</b> ${t('visto', 'seen')}</span>
        ${progressBar(pct, t('Progresso', 'Progress'))}
      </span>
    </${tag}>`;
  }

  function library(books) {
    return `<section class="hero-lib bk-wrap">
      <div class="hero-copy">
        <p class="eyebrow">${t('Livros originais · André Raw', 'Original books · André Raw')}</p>
        <h1 class="display" tabindex="-1">${t('Seus livros,', 'Your books,')} <em class="serif">${t('agora vivos.', 'now alive.')}</em></h1>
        <p class="lead">${t('Toque numa palavra para ouvir, ver imagens e frases reais. Sem tradução — você aprende inglês em inglês.',
          'Tap a word to hear it, see pictures and real sentences. No translation — you learn English in English.')}</p>
      </div>
      <img class="hero-mascot" src="../assets/mascot.webp" alt="" width="180" height="180">
    </section>
    <section class="bk-wrap shelf" aria-label="${esc(t('Estante', 'Bookshelf'))}">
      ${books.map((b) => cover(b, 'a')).join('')}
    </section>
    <section class="bk-wrap how">
      <h2 class="h3">${t('Como usar', 'How to use it')}</h2>
      <ol class="how-steps">
        <li><b>1</b><span>${t('Escolha o livro e a lição da sua aula.', 'Pick your book and the lesson from class.')}</span></li>
        <li><b>2</b><span>${t('Toque nas palavras: ouça, veja imagens, leia exemplos.', 'Tap words: listen, see pictures, read examples.')}</span></li>
        <li><b>3</b><span>${t('Pratique com flashcards até saber tudo.', 'Practice with flashcards until you know it all.')}</span></li>
      </ol>
    </section>`;
  }

  /* ---------- book (lesson list) ---------- */
  function lessonRow(book, l) {
    const pct = B.lessonProgress(book, l);
    const plural = (n, word) => (n ? `${n} ${word}${n === 1 ? '' : 's'}` : '');
    const counts = [
      plural(l.verbs.length, 'verb'),
      plural(l.vocab.length, 'word'),
      plural(l.expressions.length, 'expression')
    ].filter(Boolean).join(' · ');
    return `<li><a class="lesson-row${l.review ? ' is-review' : ''}" href="#/b/${esc(book.id)}/l/${esc(l.n)}">
      <span class="lr-n" aria-hidden="true">${String(l.n).padStart(2, '0')}</span>
      <span class="lr-main">
        <span class="lr-title">${esc(l.title)}${l.review ? ' <i class="badge">Review</i>' : ''}</span>
        <span class="lr-focus serif">${esc(l.focus || '')}</span>
        <span class="lr-counts">${esc(counts)}</span>
      </span>
      <span class="lr-pct"><b>${pct}%</b>${progressBar(pct, `${l.title} — ${t('progresso', 'progress')}`)}</span>
    </a></li>`;
  }

  function book(b) {
    const pct = B.bookProgress(b);
    return `<nav class="bk-wrap crumbs" aria-label="${esc(t('Navegação', 'Breadcrumb'))}">
        <a href="#/">${t('Estante', 'Bookshelf')}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(b.title)}</span>
      </nav>
      <section class="bk-wrap book-head book-head--${esc(b.id)}">
        <div>
          <p class="eyebrow">${esc(levelLabel(b.level))} · ${esc(b.grammar || '')}</p>
          <h1 class="display" tabindex="-1">Book <em class="serif">${esc(NUMERALS[b.id] || '')}</em></h1>
        </div>
        <div class="book-stat"><b>${pct}%</b><span>${t('do livro visto', 'of the book seen')}</span>${progressBar(pct, t('Progresso do livro', 'Book progress'))}</div>
      </section>
      <section class="bk-wrap">
        <ol class="lesson-list">${b.lessons.map((l) => lessonRow(b, l)).join('')}</ol>
      </section>`;
  }

  /* ---------- lesson reader ---------- */
  function itemButton(item, idx, seen) {
    const isSeen = seen.has(item.key);
    const seenTxt = isSeen ? `<span class="sr-only"> (${t('visto', 'seen')})</span>` : '';
    if (item.kind === 'verbs') {
      return `<button type="button" class="verb-card${isSeen ? ' is-seen' : ''}" data-item="${idx}">
        <span class="vc-word">${esc(item.label)}</span>
        ${item.forms ? `<span class="vc-forms">${esc(item.forms)}</span>` : ''}
        <span class="vc-ex">${B.highlight(item.examples[0] || '', item)}</span>${seenTxt}
      </button>`;
    }
    if (item.kind === 'expressions') {
      return `<button type="button" class="expr${isSeen ? ' is-seen' : ''}" data-item="${idx}">
        <span class="expr-q serif" aria-hidden="true">“</span><span class="expr-t">${esc(item.label)}</span>${seenTxt}
      </button>`;
    }
    return `<button type="button" class="chip${isSeen ? ' is-seen' : ''}" data-item="${idx}">${esc(item.label)}${seenTxt}</button>`;
  }

  function section(kind, items, offset, seen) {
    if (!items.length) return '';
    const meta = SECTION[kind];
    const cls = { verbs: 'verb-grid', vocab: 'chip-cloud', expressions: 'expr-list' }[kind];
    return `<section class="ls ls--${kind}" aria-labelledby="ls-${kind}">
      <header class="ls-head">
        <h2 id="ls-${kind}">${meta.title}</h2>
        <p class="ls-kicker">${esc(meta.kicker())} · ${items.length}</p>
      </header>
      <div class="${cls}">${items.map((it, i) => itemButton(it, offset + i, seen)).join('')}</div>
    </section>`;
  }

  function lesson(b, l) {
    const seen = B.seenSet(b.id);
    const pct = B.lessonProgress(b, l);
    let offset = 0;
    const sections = B.KIND_ORDER.map((k) => {
      const html = section(k, l[k], offset, seen);
      offset += l[k].length;
      return html;
    }).join('');
    const idx = b.lessons.indexOf(l);
    const prev = b.lessons[idx - 1];
    const next = b.lessons[idx + 1];
    return `<nav class="bk-wrap crumbs" aria-label="${esc(t('Navegação', 'Breadcrumb'))}">
        <a href="#/">${t('Estante', 'Bookshelf')}</a><span aria-hidden="true">/</span>
        <a href="#/b/${esc(b.id)}">${esc(b.title)}</a><span aria-hidden="true">/</span>
        <span aria-current="page">${esc(l.title)}</span>
      </nav>
      <section class="bk-wrap lesson-head">
        <p class="eyebrow">${esc(b.title)} · ${esc(levelLabel(b.level))}${l.review ? ' · Review' : ''}</p>
        <h1 class="display" tabindex="-1">${esc(l.title)}</h1>
        <p class="lesson-focus serif">${esc(l.focus || '')}</p>
        <div class="lesson-actions">
          <a class="btn btn-lime" href="#/b/${esc(b.id)}/l/${esc(l.n)}/practice">⚡ ${t('Praticar com flashcards', 'Practice with flashcards')}</a>
          <span class="lesson-pct"><b>${pct}%</b> ${t('visto', 'seen')}</span>
        </div>
        <p class="hint">${t('Toque em qualquer palavra para ouvir, ver imagens e exemplos.', 'Tap any word to listen, see pictures and examples.')}</p>
      </section>
      <div class="bk-wrap lesson-body" id="lesson-body">${sections}</div>
      <nav class="bk-wrap pager" aria-label="${esc(t('Lições', 'Lessons'))}">
        ${prev ? `<a class="btn btn-ghost-ink" href="#/b/${esc(b.id)}/l/${esc(prev.n)}">← ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a class="btn btn-ink" href="#/b/${esc(b.id)}/l/${esc(next.n)}">${esc(next.title)} →</a>` : ''}
      </nav>`;
  }

  function error(msg) {
    return `<section class="bk-wrap empty">
      <h1 class="display" tabindex="-1">${t('Ops!', 'Oops!')}</h1>
      <p class="lead">${esc(msg)}</p>
      <a class="btn btn-ink" href="#/">${t('Voltar à estante', 'Back to the bookshelf')}</a>
    </section>`;
  }

  window.RawBooksViews = { library, book, lesson, error };
})();

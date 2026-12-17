/* Raw English Books — router + glue. v1.0.0
 * Routes: #/  ·  #/b/<bookId>  ·  #/b/<bookId>/l/<n>  ·  #/b/<bookId>/l/<n>/practice
 */
(() => {
  'use strict';
  const B = window.RawBooks;
  const V = window.RawBooksViews;
  const Sheet = window.RawBooksSheet;
  const Practice = window.RawBooksPractice;
  const view = document.getElementById('view');

  let current = { name: null, book: null, lesson: null };
  let renderToken = 0;

  function parse(hash) {
    const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    if (parts[0] !== 'b' || !parts[1]) return { name: 'library' };
    if (parts[2] !== 'l' || !parts[3]) return { name: 'book', bookId: parts[1] };
    return { name: parts[4] === 'practice' ? 'practice' : 'lesson', bookId: parts[1], n: parts[3] };
  }

  function focusHeading() {
    const h = view.querySelector('h1');
    if (h) h.focus({ preventScroll: true });
  }

  function bindLesson(book, lesson) {
    const items = B.lessonItems(lesson);
    const body = view.querySelector('#lesson-body');
    if (!body) return;
    body.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-item]');
      if (!btn) return;
      Sheet.open(book, items, Number(btn.dataset.item), btn, (item) => {
        const idx = items.indexOf(item);
        const node = body.querySelector(`[data-item="${idx}"]`);
        if (node) node.classList.add('is-seen');
      });
    });
  }

  async function render(opts) {
    const keepScroll = opts && opts.keepScroll;
    const token = ++renderToken;
    const route = parse(location.hash);
    Sheet.close();
    try {
      if (route.name === 'library') {
        const books = await B.loadAll();
        if (token !== renderToken) return;
        Practice.stop();
        view.innerHTML = V.library(books);
        current = { name: 'library' };
      } else {
        const book = await B.loadBook(route.bookId);
        if (token !== renderToken) return;
        if (route.name === 'book') {
          Practice.stop();
          view.innerHTML = V.book(book);
          current = { name: 'book', book };
        } else {
          const lesson = B.findLesson(book, route.n);
          if (!lesson) throw new Error(B.t('Lição não encontrada.', 'Lesson not found.'));
          current = { name: route.name, book, lesson };
          if (route.name === 'practice') {
            Practice.mount(book, lesson, view);
          } else {
            Practice.stop();
            view.innerHTML = V.lesson(book, lesson);
            bindLesson(book, lesson);
          }
        }
      }
    } catch (err) {
      if (token !== renderToken) return;
      const unknown = /Unknown book/.test(String(err && err.message));
      view.innerHTML = V.error(unknown
        ? B.t('Livro não encontrado.', 'Book not found.')
        : B.t('Não foi possível carregar o livro. Verifique sua conexão.', 'Could not load the book. Check your connection.'));
      current = { name: 'error' };
    }
    if (!keepScroll) {
      window.scrollTo(0, 0);
      focusHeading();
    }
  }

  window.addEventListener('hashchange', () => render());

  // UI language changed: re-render chrome (book content stays English).
  document.addEventListener('rawlang', () => {
    if (!current.name) return;
    if (current.name === 'practice') { Practice.refresh(); return; }
    if (Sheet.isOpen() && current.name === 'lesson') {
      view.innerHTML = V.lesson(current.book, current.lesson);
      bindLesson(current.book, current.lesson);
      Sheet.refresh();
      return;
    }
    render({ keepScroll: true });
  });

  render();
})();

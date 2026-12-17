/* Raw English Books — word sheet (bottom sheet on mobile, side panel on desktop). v1.0.0 */
(() => {
  'use strict';
  const B = window.RawBooks;
  const { t, esc } = B;
  const KIND_LABEL = { verbs: 'Verb', vocab: 'Vocabulary', expressions: 'Express Yourself' };

  const state = { book: null, items: [], index: -1, opener: null, onSeen: null };
  let els = null;

  function getEls() {
    if (els) return els;
    els = {
      sheet: document.getElementById('sheet'),
      scrim: document.getElementById('sheet-scrim'),
      body: document.getElementById('sheet-body'),
      close: document.getElementById('sheet-close')
    };
    els.close.addEventListener('click', close);
    els.scrim.addEventListener('click', close);
    els.body.addEventListener('click', onBodyClick);
    document.addEventListener('keydown', onKey);
    return els;
  }

  const isOpen = () => Boolean(els && !els.sheet.hidden);

  function render() {
    const item = state.items[state.index];
    if (!item) return;
    const total = state.items.length;
    const examples = item.examples.map((s, i) => `<li>
        <p>${B.highlight(s, item)}</p>
        <button type="button" class="icon-btn" data-say="${i}" aria-label="${esc(t('Ouvir frase', 'Play sentence'))} ${i + 1}">🔊</button>
      </li>`).join('');
    getEls().body.innerHTML = `
      <p class="eyebrow">${KIND_LABEL[item.kind]} · ${state.index + 1}/${total}</p>
      <h2 id="sheet-word" class="sheet-word">${esc(item.label)}</h2>
      ${item.forms ? `<p class="sheet-forms">${esc(item.forms)}</p>` : ''}
      <div class="sheet-actions">
        <button type="button" class="btn btn-ink" data-act="say">🔊 ${t('Ouvir', 'Listen')}</button>
        <button type="button" class="btn btn-ghost-ink" data-act="slow">🐢 ${t('Devagar', 'Slow')}</button>
        <a class="btn btn-ghost-ink" href="${esc(B.imageUrl(item))}" target="_blank" rel="noopener noreferrer">🖼️ ${t('Ver imagens', 'See pictures')}<span class="sr-only"> (${t('abre em nova aba', 'opens in a new tab')})</span></a>
      </div>
      ${examples ? `<h3 class="sheet-sub">${t('Exemplos', 'Examples')}</h3><ul class="sheet-examples">${examples}</ul>` : ''}
      <a class="btn btn-lime sheet-tutor" href="${esc(B.tutorUrl(item))}">🤖 ${t('Treinar no Tutor IA', 'Practice with the AI Tutor')}</a>
      <div class="sheet-nav">
        <button type="button" class="btn btn-ghost-ink" data-act="prev" ${state.index === 0 ? 'disabled' : ''}>← ${t('Anterior', 'Previous')}</button>
        <button type="button" class="btn btn-ghost-ink" data-act="next" ${state.index === total - 1 ? 'disabled' : ''}>${t('Próxima', 'Next')} →</button>
      </div>`;
    if (B.markSeen(state.book.id, item.key) && typeof state.onSeen === 'function') state.onSeen(item);
  }

  function onBodyClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;
    const item = state.items[state.index];
    if (btn.dataset.say !== undefined) {
      B.speak(item.examples[Number(btn.dataset.say)]);
      return;
    }
    const act = btn.dataset.act;
    if (act === 'say') B.speak(item.label);
    else if (act === 'slow') B.speak(item.label, true);
    else if (act === 'prev' || act === 'next') go(act === 'next' ? 1 : -1);
  }

  function go(delta) {
    const nextIdx = state.index + delta;
    if (nextIdx < 0 || nextIdx >= state.items.length) return;
    state.index = nextIdx;
    render();
    const focusTarget = els.body.querySelector(`[data-act="${delta > 0 ? 'next' : 'prev'}"]:not([disabled])`) || els.close;
    focusTarget.focus();
  }

  function focusables() {
    return [...els.sheet.querySelectorAll('button:not([disabled]), a[href]')].filter((n) => n.offsetParent !== null);
  }

  function onKey(e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'Tab') {
      const list = focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  function open(book, items, index, opener, onSeen) {
    getEls();
    Object.assign(state, { book, items, index, opener: opener || document.activeElement, onSeen });
    render();
    els.scrim.hidden = false;
    els.sheet.hidden = false;
    document.body.classList.add('sheet-open');
    requestAnimationFrame(() => {
      els.scrim.classList.add('on');
      els.sheet.classList.add('on');
      els.close.focus();
    });
  }

  function close() {
    if (!isOpen()) return;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    els.sheet.classList.remove('on');
    els.scrim.classList.remove('on');
    document.body.classList.remove('sheet-open');
    els.sheet.hidden = true;
    els.scrim.hidden = true;
    const opener = state.opener;
    if (opener && document.contains(opener)) opener.focus();
  }

  /** Re-render chrome in the current language without changing the open item. */
  function refresh() {
    if (isOpen()) render();
  }

  window.RawBooksSheet = { open, close, refresh, isOpen };
})();

/* RAW English — shared PT/EN language toggle with SVG flags.
 * Usage on any page:
 *   1. Put PT text in the HTML as usual and mark translatable nodes with data-i18n="key".
 *      Attributes: data-i18n-attr="placeholder:key1;aria-label:key2".
 *   2. Define window.RAW_I18N = { key: 'English text (may contain trusted inline HTML)' } BEFORE this script.
 *   3. Optional: <div data-lang-toggle></div> where the toggle should render; otherwise it floats top-right.
 *   4. Listen to `document.addEventListener('rawlang', e => e.detail.lang)` to re-render dynamic UI.
 * Choice is shared across pages via localStorage('raw_lang') and ?lang=en|pt.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'raw_lang';
  const FLAG_BR = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="3" fill="#229e45"/><path d="M14 3 25 10 14 17 3 10z" fill="#f8e509"/><circle cx="14" cy="10" r="4.2" fill="#2b49a3"/><path d="M10 9.3c2.6-.6 5.6-.2 7.9 1.2" stroke="#fff" stroke-width=".8" fill="none"/></svg>';
  const FLAG_US = '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="3" fill="#fff"/><g fill="#b22234"><rect y="0" width="28" height="1.54"/><rect y="3.08" width="28" height="1.54"/><rect y="6.15" width="28" height="1.54"/><rect y="9.23" width="28" height="1.54"/><rect y="12.31" width="28" height="1.54"/><rect y="15.38" width="28" height="1.54"/><rect y="18.46" width="28" height="1.54"/></g><rect width="12" height="10.77" fill="#3c3b6e"/><g fill="#fff"><circle cx="2.2" cy="2" r=".55"/><circle cx="5.2" cy="2" r=".55"/><circle cx="8.2" cy="2" r=".55"/><circle cx="3.7" cy="4" r=".55"/><circle cx="6.7" cy="4" r=".55"/><circle cx="9.7" cy="4" r=".55"/><circle cx="2.2" cy="6" r=".55"/><circle cx="5.2" cy="6" r=".55"/><circle cx="8.2" cy="6" r=".55"/><circle cx="3.7" cy="8" r=".55"/><circle cx="6.7" cy="8" r=".55"/><circle cx="9.7" cy="8" r=".55"/></g></svg>';

  const STYLE = `
    .lang-switch{display:inline-flex;gap:4px;padding:4px;border-radius:999px;background:rgba(11,22,38,.55);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
    .lang-switch.floating{position:fixed;top:16px;right:16px;z-index:1000}
    .lang-switch button{display:inline-flex;align-items:center;justify-content:center;width:40px;height:32px;border:0;border-radius:999px;background:transparent;cursor:pointer;opacity:.55;transition:opacity .2s,background .2s,transform .2s}
    .lang-switch button svg{width:24px;height:17px;border-radius:3px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}
    .lang-switch button:hover{opacity:.9}
    .lang-switch button[aria-pressed="true"]{opacity:1;background:rgba(255,255,255,.18)}
    .lang-switch button:focus-visible{outline:2px solid #c5f23a;outline-offset:2px}
  `;

  function readInitial() {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (fromUrl === 'en' || fromUrl === 'pt') return fromUrl;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'pt') return saved;
    } catch (e) { /* storage blocked */ }
    return 'pt';
  }

  let current = readInitial();
  const dict = () => window.RAW_I18N || {};

  function translateNode(el, lang) {
    const key = el.dataset.i18n;
    if (el.dataset.pt === undefined) el.dataset.pt = el.innerHTML;
    if (lang === 'en' && dict()[key] !== undefined) el.innerHTML = dict()[key];
    else el.innerHTML = el.dataset.pt;
  }

  function translateAttrs(el, lang) {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s && s.trim());
      if (!attr || !key) return;
      const store = `pt${attr.replace(/[^a-z]/gi, '')}`;
      if (el.dataset[store] === undefined) el.dataset[store] = el.getAttribute(attr) || '';
      el.setAttribute(attr, lang === 'en' && dict()[key] !== undefined ? dict()[key] : el.dataset[store]);
    });
  }

  function apply(lang) {
    current = lang;
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
    document.querySelectorAll('[data-i18n]').forEach((el) => translateNode(el, lang));
    document.querySelectorAll('[data-i18n-attr]').forEach((el) => translateAttrs(el, lang));
    if (dict().__title && lang === 'en') {
      if (!document.documentElement.dataset.ptTitle) document.documentElement.dataset.ptTitle = document.title;
      document.title = dict().__title;
    } else if (document.documentElement.dataset.ptTitle) {
      document.title = document.documentElement.dataset.ptTitle;
    }
    document.querySelectorAll('.lang-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.dispatchEvent(new CustomEvent('rawlang', { detail: { lang } }));
  }

  function set(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    apply(lang);
  }

  function buildToggle() {
    const wrap = document.createElement('div');
    wrap.className = 'lang-switch';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Idioma / Language');
    [['pt', 'Português', FLAG_BR], ['en', 'English', FLAG_US]].forEach(([code, label, flag]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = code;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', String(code === current));
      b.innerHTML = flag;
      b.addEventListener('click', () => set(code));
      wrap.appendChild(b);
    });
    return wrap;
  }

  function mount() {
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.appendChild(style);
    const slots = document.querySelectorAll('[data-lang-toggle]');
    if (slots.length) slots.forEach((slot) => slot.appendChild(buildToggle()));
    else document.body.appendChild(Object.assign(buildToggle(), { className: 'lang-switch floating' }));
    apply(current);
  }

  window.RawLang = {
    get: () => current,
    set,
    t: (pt, en) => (current === 'en' ? en : pt),
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

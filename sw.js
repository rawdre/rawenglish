/* RAW English site service worker — network-first for pages, cache-first for static assets.
 * Scope "/" ; /app/ keeps its own worker (more specific scope wins there). */
const VERSION = 'raw-site-v2.3.1';
const PRECACHE = [
  '/',
  '/index.html',
  '/assets/site.css?v=2.2.1',
  '/assets/site.js?v=2.3.0',
  '/assets/leads.js?v=2.3.1',
  '/assets/lang.js?v=2.2.1',
  '/assets/i18n-index.js?v=2.2.1',
  '/assets/mascot.js?v=2.3.0',
  '/assets/pwa.js?v=2.2.1',
  '/assets/logo-raw.png',
  '/assets/mascot.webp',
  '/assets/hero-poster.webp',
];

/* Books work fully offline once installed. */
const BOOKS_PRECACHE = [
  '/books/',
  '/books/books.css?v=1.0.0',
  '/books/books.js?v=1.0.0',
  '/books/js/core.js?v=1.0.0',
  '/books/js/views.js?v=1.0.0',
  '/books/js/sheet.js?v=1.0.0',
  '/books/js/practice.js?v=1.0.0',
  '/books/data/book1.json',
  '/books/data/book2.json',
  '/books/data/book3.json',
  '/assets/lang.js?v=2.2.0',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(PRECACHE).then(() => c.addAll(BOOKS_PRECACHE).catch(() => { /* books optional */ })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('raw-site-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts, Formspree, WhatsApp: straight to network
  if (url.pathname.startsWith('/app/') || url.pathname.startsWith('/pipeline/')) return; // tutor + pipeline manage themselves

  const isStatic = /\.(css|js|webp|png|jpg|svg|mp4|woff2?)$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok && res.status === 200 && !url.pathname.endsWith('.mp4')) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('/')))
  );
});

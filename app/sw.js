/* Raw English Tutor v2 — network-first pages, cache-first static assets (versioned). Never caches the API. */
const VERSION = 'raw-tutor-v2.1.0';
const STATIC = /\.(css|js|webp|png|mp3|mp4)(\?|$)/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (STATIC.test(req.url)) {
    event.respondWith(caches.open(VERSION).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && res.status === 200) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  event.respondWith(fetch(req).catch(() => caches.match(req)));
});

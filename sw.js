// Offline support. Bump VERSION on every deploy so installed phones pick up the new build.
const VERSION = 'pp-v4';
const FILES = ['./', 'index.html', 'style.css', 'i18n.js', 'app.js', 'data.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Try the network for fresh files, but never make the user wait more than 3 s:
// on a weak signal the saved copy is served instead. With no signal at all, the saved copy loads at once.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req, { ignoreSearch: true })
      || (req.mode === 'navigate' ? await cache.match('index.html') : undefined);
    const network = fetch(req).then(r => {
      if (r && r.ok) cache.put(req, r.clone());
      return r;
    });
    if (!cached) return network.catch(() => cache.match('index.html'));
    const timeout = new Promise(res => setTimeout(() => res(cached), 3000));
    return Promise.race([network.catch(() => cached), timeout]);
  })());
});

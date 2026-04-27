const CACHE_VERSION = 'yume-v1.0';
const CACHE_NAME = `${CACHE_VERSION}-cache`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const PRECACHE_URLS = ['/', '/index.html', '/manifest.json'];

const NETWORK_ONLY = [
  /\.firebaseio\.com/, /firestore\.googleapis\.com/,
  /api\.open-meteo\.com/, /translate\.googleapis\.com/,
  /\/\.netlify\/functions\//
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(err => console.warn('[SW] precache fail:', err))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => !k.startsWith(CACHE_VERSION)).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.protocol.startsWith('http')) return;
  if (NETWORK_ONLY.some(p => p.test(request.url))) return;

  if (request.mode === 'navigate' || request.destination === 'document') {
    e.respondWith(
      fetch(request)
        .then(res => { const c = res.clone(); caches.open(RUNTIME_CACHE).then(ca => ca.put(request, c)); return res; })
        .catch(() => caches.match(request).then(c => c || caches.match('/')))
    );
    return;
  }

  e.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') {
          const c = res.clone();
          caches.open(RUNTIME_CACHE).then(ca => ca.put(request, c));
        }
        return res;
      }).catch(() => {
        if (request.destination === 'image')
          return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>', { headers: { 'Content-Type': 'image/svg+xml' } });
      });
    })
  );
});

const CACHE_NAME = 'sms-mobile-v2';
const ASSETS_TO_CACHE = [
  './mobile.html',
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&family=Inter:wght@500;600;700;800&display=swap',
  'https://cdn.jsdelivr.net/npm/remixicon@4.2.0/fonts/remixicon.css'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // Let API, Supabase REST API & Google AI Studio calls bypass cache
  if (
    e.request.method !== 'GET' ||
    e.request.url.includes('/api/') ||
    e.request.url.includes('supabase.co') ||
    e.request.url.includes('googleapis.com')
  ) {
    return;
  }

  // Network-first for HTML pages so clients always get the latest update when online
  const isHtml =
    e.request.mode === 'navigate' ||
    e.request.url.endsWith('.html') ||
    e.request.url.endsWith('/mobile') ||
    e.request.url.endsWith('/mobile/');

  if (isHtml) {
    e.respondWith(
      fetch(e.request)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
          }
          return networkRes;
        })
        .catch(() => caches.match(e.request).then((res) => res || caches.match('./mobile.html')))
    );
    return;
  }

  // Cache-first for static assets (icons, fonts, css)
  e.respondWith(
    caches.match(e.request).then((res) => {
      return res || fetch(e.request).catch(() => caches.match('./mobile.html'));
    })
  );
});


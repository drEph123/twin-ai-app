// Twin AI - Service Worker
// Caches the app shell so Twin opens instantly even on a dodgy connection.
// Note: live data (chat, emails, calendar, YouTube) always needs network -
// only the app shell itself is cached for offline-ish loading.

const CACHE_NAME = 'twin-shell-v1';
const SHELL_FILES = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests for the app shell itself.
  // Everything else (API calls, Supabase, Google, YouTube) goes straight to network.
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isShellRequest = SHELL_FILES.some((f) => url.pathname === f || url.pathname === '/');

  if (isShellRequest) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, response.clone()));
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});

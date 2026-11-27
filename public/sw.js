/**
 * ExpertHub Service Worker (sw.js)
 * Implements stale-while-revalidate caching for static app shell assets
 * and network-first fallback for read-only public API endpoints.
 */
const CACHE_NAME = 'experthub-shell-v1';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/manifest.json',
  '/js/07-realtime.js',
  '/js/07-i18n.js',
  '/js/07-keyboard-shortcuts.js',
  '/js/07-telemetry.js',
  '/js/components/modal-manager.js',
  '/js/components/toast.js',
  '/js/components/error-boundary.js',
  '/js/components/confirm-dialog.js',
  '/js/components/empty-state.js',
  '/js/components/data-table.js',
  '/js/components/filter-bar.js',
  '/js/components/file-uploader.js',
  '/js/components/rich-editor.js',
  '/js/components/onboarding-tour.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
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
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authenticated mutations, auth endpoints, or WebSocket upgrades
  if (url.pathname.startsWith('/api/auth') || url.pathname.startsWith('/socket.io')) {
    return;
  }

  // Network-first for API GET requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-while-revalidate for static assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});

/* Club Legacy — Offline-Capable Service Worker (Scope-Safe for Root & GitHub Pages Subpath) */
const CACHE_NAME = 'club-legacy-app-v4';

function scopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).toString();
}

const PRECACHE_REL_PATHS = [
  'offline.html',
  'manifest.webmanifest',
  'icon.svg',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
  'apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_REL_PATHS.map((p) => scopedUrl(p))))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('club-legacy-app-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  const relPath = url.pathname.slice(scopePath.length);
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/__/') ||
    url.pathname.startsWith('/.well-known/') ||
    relPath.startsWith('src/') ||
    relPath.startsWith('@') ||
    relPath.startsWith('node_modules/') ||
    relPath === 'sw.js'
  ) {
    return;
  }

  // Always fetch fresh HTML navigations; fall back to offline page only when disconnected
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        return (await caches.match(scopedUrl('offline.html'))) || Response.error();
      })
    );
    return;
  }

  // Static image/icon/manifest assets: network-first with cache fallback
  if (/\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || Response.error()))
    );
  }
});

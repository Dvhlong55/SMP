const CACHE_NAME = 'smp-cache-v327';
const urlsToCache = [
  '/',
  '/index.html',
  '/home.html',
  '/pages/toanhoc.html',
  '/pages/khampha.html',
  '/pages/nonmath.html',
  '/pages/forum.html',
  '/pages/profile.html',
  '/pages/roadmap.html',
  '/pages/saved.html',
  '/pages/vetoi.html',
  '/pages/auth.html',
  '/pages/notifications.html',
  '/pages/roadmap-to-hop.html',
  '/core/data/roadmap-to-hop.js',
  '/core/css/shared.css',
  '/core/css/post.css',
  '/core/js/shared.js',
  '/core/js/layout.js',
  '/core/js/sidebar-data.js',
  '/core/js/post-layout.js',
  '/core/js/comment.js',
  '/core/image/favicon.png',
  '/core/image/favicon-192.png',
  '/core/image/favicon-512.png',
  '/core/image/image_49b1a4.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

const STATIC_EXT_RE = /\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?|ttf|json)(\?.*)?$/i;

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.pathname.includes('/api/') || url.origin !== self.location.origin) return;
  if (!event.request.url.startsWith('http')) return;

  // Static assets (CSS/JS/Fonts/Images/JSON): Stale-While-Revalidate for instant loads
  if (STATIC_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(cache =>
        cache.match(event.request).then(cached => {
          const networkFetch = fetch(event.request)
            .then(response => {
              if (response && response.status === 200 && response.type === 'basic') {
                cache.put(event.request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // HTML navigations: Network-First with cache fallback
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        }
        return response;
      })
      .catch(error =>
        caches.match(event.request).then(cached => {
          if (cached) return cached;
          throw error;
        })
      )
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(clients.claim());
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      )
    )
  );
});

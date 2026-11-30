const APP_VERSION = 'pujan-v1.1.6';
const CACHE_NAME = `pujan-cache-${APP_VERSION}`;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './pujans/list.js',
  './pujans/abhishek.js',
  './pujans/shikshapatri.js'
];

async function getAllAssets() {
  const set = new Set(CORE_ASSETS);
  try {
    const res = await fetch('./pujans/list.js', { cache: 'no-store' });
    if (res && res.ok) {
      const code = await res.text();
      const matches = [...code.matchAll(/file\s*:\s*['"]([^'"]+)['"]/g)];
      matches.forEach((m) => set.add('./' + m[1].replace(/^\.\//, '')));
    }
  } catch (e) {}
  return [...set];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    getAllAssets().then((assets) =>
      caches.open(CACHE_NAME).then((cache) => cache.addAll(assets))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('pujan-cache-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => getAllAssets().then((assets) =>
      caches.open(CACHE_NAME).then((cache) => cache.addAll(assets))
    ))
     .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});

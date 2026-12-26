importScripts('./pujans/list.js');

const APP_VERSION = 'pujan-v2.20.0';
const CACHE_NAME = `pujan-cache-${APP_VERSION}`;

const PUJAN_FILES = (self.PUJAN_LIST || []).map((item) => './' + item.file.replace(/^\.?\//, ''));

const CORE_ASSETS = [
  './',
  './index.html',
  './images/poojan-banner.jpg',
  ...(self.PUJAN_LIST || []).map(({ id }) => `./images/${id}.jpg`),
  './manifest.json',
  './pujans/list.js',
  './pujans/villages.js',
  './icon-192.png',
  './icon-512.png',
  './fonts/BhujmandirHari.ttf',
  './fonts/BhujmandirHari-Bold.ttf',
  ...PUJAN_FILES
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS.map(asset => new Request(asset, { cache: 'reload' }))))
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
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
    return;
  }

  event.respondWith(
    fetch(event.request, event.request.mode === 'navigate' ? { cache: 'no-cache' } : {})
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return (await caches.match('./index.html')) || Response.error();
        }
        return Response.error();
      })
  );
});

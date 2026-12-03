const CACHE = 'haidou-v1';
const RUNTIME = 'haidou-runtime-v1';
const API_HOSTS = ['op.gg', 'qt.qq.com', 'ddragon.leagueoflegends.com'];
const IMAGE_HOSTS = ['opgg-static.akamaized.net', 'ddragon.leagueoflegends.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const core = [
        './',
        './index.html',
        './manifest.webmanifest',
        './data/names.json',
        './data/items.json',
        './data/spells.json',
        './data/opgg-tiers-fallback.json',
        './icons/icon.svg',
        './icons/icon-192.png',
        './icons/icon-512.png',
      ];
      await Promise.allSettled(core.map((url) => cache.add(url)));

      // 把构建后的带 hash 的 JS/CSS 也缓存下来，首次访问后即可离线打开。
      try {
        const res = await fetch('./index.html', { cache: 'no-cache' });
        const html = await res.text();
        const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
          .map((match) => new URL(match[1], self.location).href)
          .filter((url) => url.startsWith(self.location.origin));
        await Promise.allSettled([...new Set(urls)].map((url) => cache.add(url)));
      } catch {
        // 离线安装时忽略
      }

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE && key !== RUNTIME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, cacheName = RUNTIME) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.status === 200) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request, cacheName = RUNTIME) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && (response.status === 200 || response.type === 'opaque')) {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(networkFirst(request, CACHE));
      return;
    }
    if (url.pathname.includes('/data/')) {
      event.respondWith(networkFirst(request, CACHE));
      return;
    }
    event.respondWith(
      caches.match(request).then((cached) => cached || cacheFirst(request, CACHE)),
    );
    return;
  }

  if (API_HOSTS.some((host) => url.hostname.endsWith(host))) {
    event.respondWith(networkFirst(request, RUNTIME));
    return;
  }

  if (IMAGE_HOSTS.some((host) => url.hostname.endsWith(host))) {
    event.respondWith(cacheFirst(request, RUNTIME));
  }
});

// Bump the cache version when the guide or its bundled maps change.
const PREFIX = 'osaka-station-guide-offline-';
const CACHE = 'osaka-station-guide-offline-v1';
const base = self.registration.scope;
const absolute = path => new URL(path, base).href;
const shell = absolute('index.html');
const assets = new Set([
  "assets/favicon-32.png",
  "assets/icon-192.png",
  "assets/apple-touch-icon.png",
  "manifest.webmanifest",
  "assets/osaka-umeda-plan.webp?v=20261223",
  "assets/osaka-station-exits.webp",
  "assets/izumi-exits.webp",
  "assets/diamor-exits.webp",
  "assets/icon-512.png"
].map(absolute));
const entryPaths = new Set([new URL(base).pathname, new URL(shell).pathname]);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([shell, ...assets].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys())
      .filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== new URL(base).origin) return;

  if (request.mode === 'navigate' && entryPaths.has(url.pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) return response;
        return (await (await caches.open(CACHE)).match(shell)) || response;
      } catch {
        return (await (await caches.open(CACHE)).match(shell)) || Response.error();
      }
    })());
  } else if (assets.has(url.href)) {
    event.respondWith((async () => {
      return (await (await caches.open(CACHE)).match(request)) || fetch(request);
    })());
  }
});

const SHELL_CACHE = 'nghe-an-pwa-shell-v3';
const APP_SHELL = ['./', './icons/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith('nghe-an-pwa-') && key !== SHELL_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        const shell = await cache.match('./');
        if (!shell) throw new Error('The offline PWA shell is not cached.');
        return shell;
      }),
    );
    return;
  }

  if (
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    url.pathname.endsWith('.webmanifest')
  ) {
    event.respondWith(cacheFirst(request));
  }
});

async function cacheFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function precacheAppShell() {
  const manifestUrl = new URL('./.vite/manifest.json', self.registration.scope);
  const response = await fetch(manifestUrl);
  if (!response.ok) {
    throw new Error(
      `Could not load the PWA build manifest: HTTP ${response.status}`,
    );
  }

  const manifest = await response.json();
  const assetPaths = Object.values(manifest).flatMap((entry) => [
    entry.file,
    ...(entry.css || []),
    ...(entry.assets || []),
  ]);
  const urls = [
    ...APP_SHELL.map((path) => new URL(path, self.registration.scope).href),
    ...assetPaths.map((path) => new URL(path, self.registration.scope).href),
  ];
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll([...new Set(urls)]);
}

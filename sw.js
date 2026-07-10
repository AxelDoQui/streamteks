'use strict';

const CACHE = 'superstreaming-v10';
const APP_SHELL = [
  '.',
  'index.html',
  'styles.css',
  'app.js',
  'config.json',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/platforms/netflix.png',
  'icons/platforms/prime.png',
  'icons/platforms/disney.png',
  'icons/platforms/hbo.png',
  'icons/platforms/youtube.png',
  'icons/platforms/twitch.png',
  'icons/platforms/spotify.png',
  'icons/platforms/crunchyroll.png',
  'icons/platforms/appletv.png',
  'icons/platforms/movistar.png',
  'icons/platforms/filmin.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate para el mismo origen: responde al instante desde
// cache (rapido/offline) y, en paralelo, baja la version fresca y actualiza la
// cache para la proxima carga. Asi las actualizaciones SI se propagan (a la
// siguiente carga online), en vez de quedarse congelado como con cache-first.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  // ignoreSearch en navegaciones: "/?open=netflix" (jump list / barra lateral)
  // debe casar con la "/" precacheada para funcionar tambien sin conexion.
  const matchOpts = request.mode === 'navigate' ? { ignoreSearch: true } : undefined;
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(request, matchOpts).then((cached) => {
        const fresh = fetch(request)
          .then((resp) => {
            if (resp && resp.ok) cache.put(request, resp.clone());
            return resp;
          })
          .catch(() => cached);
        return cached || fresh;
      })
    )
  );
});

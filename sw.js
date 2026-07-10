'use strict';

const CACHE = 'superstreaming-v7';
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

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});

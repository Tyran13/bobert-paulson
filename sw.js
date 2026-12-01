'use strict';
// Cache Storage is shared by every Pages project on USERNAME.github.io.
// Include this worker's scope so updating Bobert cannot delete another site's cache.
const CACHE_PREFIX = `bobert-shell:${self.registration.scope}:`;
const CACHE = `${CACHE_PREFIX}v3`;
const ASSETS = ['./','./index.html','./styles.css','./engine.js','./app.js','./manifest.webmanifest','./icons/avatar.svg','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new URL(path, self.registration.scope).href))));
  // Updates wait until old tabs close, keeping each open page on one shell version.
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    try { return await fetch(event.request); }
    catch (error) {
      // Only the app's entry points get an offline fallback, not arbitrary 404s.
      const entry = new URL('./', self.registration.scope);
      if (event.request.mode === 'navigate' && [entry.pathname, `${entry.pathname}index.html`].includes(url.pathname)) {
        return cache.match(new URL('./index.html', self.registration.scope).href);
      }
      throw error;
    }
  }));
});

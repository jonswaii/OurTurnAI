/* Our Turn AI: lets the ship open like an app and load without a connection.
   Always tries the network first so updates show up right away, and falls back to the saved copy when offline.
   Only this site's own files are saved. Talking to Amari, ship codes and crews always go to the network. */
const CACHE = 'otai-v1';
const SHELL = ['/', '/index.html', '/babble.js', '/amari-chat.js', '/play.js', '/sound.js', '/ship.js', '/vendor/three.module.min.js', '/fonts/fonts.css', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => { })); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/audio/')) return; // music streams straight from the site
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('/index.html') : undefined)).then(m => m || Response.error())));
});

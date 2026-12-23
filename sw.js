/* Our Turn AI: lets the ship open like an app and load without a connection.
   Always tries the network first so updates show up right away, and falls back to the saved copy when offline.
   Only this site's own files are saved. Talking to Amari, ship codes and crews always go to the network. */
const CACHE = 'otai-v21';
const SHELL = ['/', '/index.html', '/babble.js', '/amari-chat.js', '/play.js', '/life.js', '/reef.js', '/sound.js', '/ship.js', '/vendor/three.module.min.js', '/fonts/fonts.css', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => { })); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/audio/') || u.pathname.startsWith('/voice/')) return; // music and Amari's voice stream straight from the site (phones ask for audio in pieces)
  if (u.pathname === '/version.json') return; // always straight from the site
  // skip the phone's own short-term cache too, so a new build shows up on the very next open
  const live = r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(new Request(r, { cache: 'no-cache' }));
  e.respondWith(live.then(res => {
    if (res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('/index.html') : undefined)).then(m => m || Response.error())));
});

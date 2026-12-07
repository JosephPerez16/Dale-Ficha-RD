const CACHE = 'dale-ficha-v5', FILES = ['./', './index.html', './style.css', './script.js', './manifest.webmanifest', './assets/logo.webp', './assets/favicon.ico', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/dominicana-icons/bandera.svg', './assets/dominicana-icons/domino.svg', './assets/dominicana-icons/platano.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('dale-ficha-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin)
        return;
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});

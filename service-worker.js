/* Service worker : met en cache uniquement l'application (fichiers publics).
   Jamais de données personnelles : elles restent chiffrées dans le stockage local de l'appareil.
   Les appels vers Google Apps Script ne passent pas par le cache. */
const VERSION = 'notre-cap-v1.0.0';
const SHELL = ['./', 'index.html', 'offline.html', 'manifest.json', 'css/style.css', 'js/app.js', 'js/config.js', 'js/data.js', 'js/ui.js', 'js/storage.js', 'js/sync.js', 'js/guided.js', 'js/crud.js', 'js/planning.js', 'js/mandala.js', 'js/dashboard.js', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;             // Apps Script et autres origines : réseau direct
  if (req.mode === 'navigate') {                                                   // pages : réseau d'abord, repli sur le cache puis sur la page hors connexion
    e.respondWith(fetch(req).then(r => { caches.open(VERSION).then(c => c.put('index.html', r.clone())); return r; }).catch(() => caches.match('index.html').then(r => r || caches.match('offline.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => { const net = fetch(req).then(r => { if (r.ok) caches.open(VERSION).then(c => c.put(req, r.clone())); return r; }).catch(() => hit); return hit || net; }));
});

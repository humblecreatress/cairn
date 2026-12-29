/* Hors ligne : réseau d'abord, copie locale en secours. */
const C = 'cairn-9', F = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icone-192.png', ...['icones', 'guide', 'exos', 'data', 'moteur', 'corps', 'app', 'vendor/three.min', 'avatar-data', 'avatar', 'piece', 'guide3d'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; const u = new URL(e.request.url); if (u.origin !== location.origin && !u.host.startsWith('fonts.')) return;
  e.respondWith(fetch(e.request, u.origin === location.origin ? { cache: 'no-cache' } : {}).then(r => { const k = r.clone(); if (r.ok || r.type === 'opaque') caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });

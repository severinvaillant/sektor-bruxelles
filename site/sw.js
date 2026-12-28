// Garde l'app utilisable quand le réseau vacille : réseau d'abord, copie locale sinon.
const C = 'sektor-4';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['/', '/style.css', '/app.js', '/commun.js', '/plan.js', '/jeux.js', '/capture.js', '/mj.js', '/bilan.js', '/lieux.js', '/extras.js', '/lib/maplibre-gl.js', '/lib/maplibre-gl.css', '/lib/qrcode.mjs', '/fonts/bc700.woff2', '/fonts/b400.woff2', '/fonts/b600.woff2']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== 'tuiles').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.hostname === 'tiles.openfreemap.org') { e.respondWith(caches.open('tuiles').then(async c => { const m = await c.match(e.request); if (m) return m; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; })); return; }
  if (u.origin !== location.origin || u.pathname.startsWith('/audio/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('/'))));
});

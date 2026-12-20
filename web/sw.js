/* VORVIX – jednoduchá offline vrstva: aplikácia sa načíta aj pri slabom signáli, údaje idú vždy zo siete */
const V = 'vx-7';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'manifest.webmanifest', 'img/logo-light.png', 'img/logo-dark.png', 'icons/icon-192.png',
  'vendor/supabase.js', 'vendor/jspdf.umd.min.js', 'vendor/html2canvas.min.js',
  'js/util.js', 'js/i18n.js', 'js/data.js', 'js/week.js', 'js/admin.js', 'js/sheets.js', 'js/monter.js', 'js/main.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* sieť najprv (aktuálna verzia), pri výpadku z vyrovnávacej pamäte */
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});

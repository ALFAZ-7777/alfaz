/* Service worker Alfaz Sistem.
   Fail app: rangkaian dahulu (sentiasa versi terbaru), cache jika tiada internet.
   Skrip Firebase (versi tetap): cache dahulu. Data (Firestore/Auth) tidak disentuh. */
const CACHE = 'alfaz-sistem-v180';
const SHELL = ['./', 'index.html', 'online.js', 'mc.js', 'firebase-config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png', 'icons/logo.png', 'pwa.js', 'ui.js', 'pdf.js', 'shop.js', 'cash.js', 'zakat.js', 'closing.js', 'mleave.js', 'waste.js', 'kos.js', 'surat.js', 'hr.js', 'kaunter.js', 'hr3.js', 'sop.js', 'home.js', 'lupa.js', 'ot.js', 'empform.js', 'bank.js', 'todo.js', 'bills.js', 'skin.js', 'portal.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Skrip Firebase dari gstatic: versi tetap, cache dahulu
  if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // Halaman (navigasi): terus ke rangkaian, cache hanya jika tiada internet
  if (req.mode === 'navigate') {
    // no-cache: sentiasa semak versi terbaru dengan pelayan (elak cache GitHub Pages 10 minit)
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  // Fail app: rangkaian dahulu
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});

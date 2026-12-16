// HH Book Center - service worker: makes the app open and work with no internet.
const CACHE_NAME = 'hh-book-center-v11';
const LOCAL = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];
// Libraries loaded from the internet. They are saved once so the app can start offline.
const CDN = [
  'https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/8.10.0/firebase-database.js',
  'https://www.gstatic.com/firebasejs/8.10.0/firebase-auth.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.17.5/xlsx.full.min.js',
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Manrope:wght@400;500;600;700&display=swap'
];
const cdnOk = (u) => ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(u.hostname) ||
  (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.all([
      ...LOCAL.map((u) => cache.add(u).catch(() => {})),
      ...CDN.map((u) => fetch(new Request(u, { mode: 'no-cors' })).then((r) => cache.put(u, r)).catch(() => {}))
    ]))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
  );
  self.clients.claim();
});

const offlineReply = () => new Response('Offline - Page not available', { status: 503, headers: { 'Content-Type': 'text/plain' } });

// this site's own files: network first (so updates arrive), but fall back to the saved copy when offline or the network is slow
function networkFirst(req) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done && r) { done = true; resolve(r); } };
    const fromCache = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : null));
    const timer = setTimeout(() => fromCache().then(finish), 4000);
    fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
      }
      clearTimeout(timer); finish(res);
    }).catch(() => { clearTimeout(timer); fromCache().then((hit) => { if (!hit) { finish(offlineReply()); } else finish(hit); }); });
  });
}

// libraries / fonts: saved copy first (instant + works offline), refreshed quietly in the background
function cacheFirst(req) {
  return caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => hit || offlineReply());
    return hit || net;
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/.netlify/')) return;      // never cache the config API
    event.respondWith(networkFirst(req));
  } else if (cdnOk(url)) {
    event.respondWith(cacheFirst(req));
  }                                                           // everything else (Firebase data, login, photos) is left alone
});

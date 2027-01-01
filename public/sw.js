// Abre o app sem internet. Página: rede primeiro. Arquivos com hash: cache primeiro.
const CACHE = 'op90-v2';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const guardar = (r, chave) => {
    if (r.ok && !r.redirected) {
      const copia = r.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(chave, copia)));
    }
    return r;
  };
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => guardar(r, '/')).catch(() => caches.match('/')));
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request).then((r) => guardar(r, e.request))));
  }
});

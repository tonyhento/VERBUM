/* VERBUM web: permite abrir sem internet depois da primeira visita.
   Páginas: rede primeiro. Arquivos com código no nome (nunca mudam): guardados na primeira vez. */
const CACHE = 'verbum-__VERSAO__';
const ARQUIVOS = /*__ARQUIVOS__*/ [];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['/app/', ...ARQUIVOS]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('verbum-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === '/app/retorno.html') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/app/')));
    return;
  }
  if (!url.pathname.startsWith('/app/_expo/') && !url.pathname.startsWith('/app/assets/')) return;
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((r) => {
          if (r.ok) {
            const copia = r.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)));
          }
          return r;
        }),
    ),
  );
});

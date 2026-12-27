// Guarda as telas do aluno para abrir sem internet. Nao guarda dados: so paginas estaticas, scripts e fontes.
// Registrado com ?v=<versao do build>; versao nova baixa tudo de novo e apaga a anterior.
const CACHE = 'if-app-' + new URL(self.location.href).searchParams.get('v');
const PAGES = ['/', '/offline', '/aluno', '/aluno/treino', '/aluno/treino/resumo', '/aluno/imediato', '/aluno/atividades', '/aluno/explorar',
  '/aluno/explorar/ver', '/aluno/exercicios', '/aluno/exercicios/ver', '/aluno/corpo', '/aluno/rotinas/editar'];

self.addEventListener('install', (event) => event.waitUntil((async () => {
  const cache = await caches.open(CACHE), files = new Set();
  const get = async (url) => { const r = await fetch(url, { cache: 'reload' }); if (!r.ok) throw new Error(`${r.status} ${url}`); await cache.put(url, r.clone()); return r; };
  await Promise.all(PAGES.map(async (page) => {
    for (const [file] of (await (await get(page)).text()).matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) files.add(file);
  }));
  await Promise.all([...files].map(async (file) => {
    const r = await get(file);
    if (new URL(file, self.location.origin).pathname.endsWith('.css'))
      for (const [, font] of (await r.text()).matchAll(/url\(["']?([^"')]+latin-wght[^"')]+\.woff2)/g)) await get(new URL(font, new URL(file, self.location.origin)).pathname);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('if-app-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

// Rede que nao responde em 3 s: usa a copia, e pelos proximos 30 s quase nao espera mais.
let slowUntil = 0;
const slow = () => new Promise((_, no) => setTimeout(() => { slowUntil = Date.now() + 30_000; no(new Error('rede lenta')); }, Date.now() < slowUntil ? 300 : 3000));

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith((async () => (await caches.match(request)) ?? fetch(request))());
  } else if (url.pathname.startsWith('/exercicios/')) { // desenhos: guarda os que ja foram vistos
    event.respondWith((async () => {
      const copy = await caches.match(request); if (copy) return copy;
      const r = await fetch(request); if (r.ok) await (await caches.open(CACHE)).put(request, r.clone());
      return r;
    })());
  } else if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE), copy = await cache.match(url.pathname);
      try {
        const r = await (copy ? Promise.race([fetch(request), slow()]) : fetch(request));
        return copy && r.status >= 500 ? copy : r;
      } catch { return copy ?? (await cache.match('/offline')) ?? Response.error(); }
    })());
  } else if (request.headers.get('RSC') && PAGES.includes(url.pathname)) {
    // troca de tela: se a rede nao responde, o erro faz o Next abrir a pagina inteira, que sai da copia
    event.respondWith(Promise.race([fetch(request), slow()]).catch(() => Response.error()));
  }
});

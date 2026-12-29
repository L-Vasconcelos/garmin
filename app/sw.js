// Guarda o app e as fontes no aparelho para funcionar sem internet. Mude VERSAO a cada publicação.
const VERSAO = 'raia-10';
const ARQ = ['./','index.html','app.css','app.js','telas.js','telas-ajustar.js','regras.js','plano.js','ajustes.js','montador.js','porcoes.js','perfil.js','saude.js','garmin.js','copia.js','assistente.js','vendor/anthropic.js','dados-treino.js','dados-dieta.js','manifest.webmanifest','icones/icone-180.png','icones/icone-192.png','icones/icone-512.png'];
const FONTE = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSAO);
  await c.addAll(ARQ.map(a => new Request(a, { cache:'reload' })));
  try {
    const r = await fetch(FONTE);
    if (r.ok) {
      await c.put(FONTE, r.clone());
      const u = [...(await r.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.allSettled(u.map(x => c.add(x)));
    }
  } catch {}
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('raia-') && k !== VERSAO) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSAO), g = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreVary:true });
    if (g) return g;
    const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r;
  })());
});

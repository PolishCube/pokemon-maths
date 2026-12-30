// Keep this installation independent from the other PolishCube games.
const prefix = 'pokemon-maths:'+self.registration.scope+':';
const cacheName = prefix + 'v16';
const files = [
  './updates.js','./update.html','./park-life.js','./park-wings.js','./park-terrain.js','./park-trees.js','./art/park-details.svg',
  './','./index.html','./manifest.webmanifest','./style.css','./app.js','./game.js','./roster.js','./park.js','./hints.js','./features.css','./art/park.webp','./sprites.js','./frames.js',
  './art/fredoka-500.woff2','./art/fredoka-600.woff2','./art/fredoka-700.woff2','./art/kanto-red-green.webp','./art/meadow.webp','./art/coast.webp','./art/peak.webp','./art/routes.webp',
  './art/icon-180.png','./art/icon-192.png','./art/icon-512.png'
];
// addAll replaces the listed files in one batch. A failed request leaves
// the previous offline game intact, including during a manual refresh.
async function downloadGame() {
  const cache = await caches.open(cacheName);
  await cache.addAll(files.map(file =>
    new Request(new URL(file, self.registration.scope), {cache:'reload'})));
}

self.addEventListener('install', event => {
  event.waitUntil(downloadGame().then(() => self.skipWaiting()));
});

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (event.data !== 'refresh-game' || !port || !event.source?.url?.startsWith(self.registration.scope)) return;
  event.waitUntil(downloadGame().then(
    () => port.postMessage('refreshed'),
    () => port.postMessage('failed')
  ));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async()=>{
    const cache = await caches.open(cacheName);
    const hit = await cache.match(request,{ignoreSearch:true});
    if (!hit) return fetch(request);
    // Cache Storage owns the offline copy. Prevent a second copy in the
    // browser's memory cache from outliving a same-version repair.
    const headers = new Headers(hit.headers);
    headers.set('Cache-Control', 'no-store');
    if (headers.has('Content-Encoding')) {
      headers.delete('Content-Encoding');
      headers.delete('Content-Length');
    }
    return new Response(hit.body, {headers});
  })());
});

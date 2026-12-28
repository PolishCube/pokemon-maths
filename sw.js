// Keep this installation independent from the other PolishCube games.
const prefix = 'pokemon-maths:'+self.registration.scope+':';
const cacheName = prefix + 'v5';
const files = [
  './','./index.html','./manifest.webmanifest','./style.css','./app.js','./game.js','./roster.js','./park.js','./hints.js','./features.css','./art/park.webp','./sprites.js','./frames.js',
  './art/fredoka-500.woff2','./art/fredoka-600.woff2','./art/fredoka-700.woff2','./art/kanto-red-green.webp','./art/meadow.webp','./art/coast.webp','./art/peak.webp','./art/routes.webp',
  './art/icon-180.png','./art/icon-192.png','./art/icon-512.png'
];
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})));
    await self.skipWaiting();
  })());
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
    return (await cache.match(request,{ignoreSearch:true})) || fetch(request);
  })());
});

// Lets the web app open offline. The page itself always comes from the network when there is one; pictures come from the copy kept here.
const V = 'l3dgr-b70b63299f', FILES = ['./', 'presets.json', 'manifest.webmanifest', 'icon-192.png', 'bg.jpg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('l3dgr-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font) || /\.mp4$/.test(u.pathname)) return;
  const keep = r => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(e.request.mode === 'navigate' ? './' : e.request, copy))); } return r; };
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request, { cache:'no-cache' }).then(keep).catch(() => caches.match('./')));
  else e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(keep)));
});

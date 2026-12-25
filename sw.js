// FatiBillets — service worker : rend l'application installable et garde une copie du site pour un affichage sans connexion.
// Fichiers versionnés (« ?v=… » : scripts, style) : servis directement depuis la copie — leur contenu ne change jamais
// pour une même version, et chaque mise en ligne change le numéro. Chargement quasi instantané dès la 2e visite.
// Tout le reste (page d'accueil, images du site) : le réseau d'abord, la copie seulement si Internet est coupé.
// Seuls les fichiers du site sont gardés : jamais les données Supabase ni les paiements.
const CACHE = 'fatibillets-v68';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './logo.png', './icon-192.png']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (r, res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // Liens partagés et leur aperçu (api/apercu.js) : toujours le réseau, jamais de copie.
  if (/^\/(api|e|vote|classement|ceremonie|candidat|cagnotte|inscription|lieu|organisateur|compagnie)\//.test(u.pathname)) return;
  if (u.searchParams.has('p')) { e.respondWith(fetch(r).catch(() => caches.match('./index.html'))); return; }
  if (u.searchParams.has('v') && u.pathname !== '/sw.js') {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => keep(r, res))));
    return;
  }
  e.respondWith(fetch(r).then(res => keep(r, res))
    .catch(() => caches.match(r, { ignoreSearch: false }).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});

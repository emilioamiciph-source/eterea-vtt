/* ============================================================
   Eterea VTT — service worker

   Regola: quando c'è rete si prende sempre la copia fresca; la cache
   serve solo a far partire l'app quando la rete manca.

   La versione precedente faceva il contrario (cache prima, rete poi) e
   i file dell'app hanno nomi fissi: dopo una pubblicazione i dispositivi
   continuavano a usare la copia vecchia, e l'app sembrava rotta solo
   online. Da qui in avanti la cache non può più mascherare un
   aggiornamento.
   ============================================================ */
const VERSIONE = 'eterea-v5';
const GUSCIO = ['./', './index.html', './manifest.webmanifest',
                './icone/icona-192.png', './icone/icona-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSIONE)
      .then((c) => c.addAll(GUSCIO))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => k !== VERSIONE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'aggiorna') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Supabase (accesso, partite, tempo reale) non va mai messo in cache
  if (/supabase/.test(url.hostname)) return;

  // tutto il resto: prima la rete, la cache come rete di sicurezza
  e.respondWith(dallaRetePoiCache(req));
});

function salva(req, res) {
  if (res && res.ok && res.type !== 'opaque') {
    caches.open(VERSIONE).then((c) => c.put(req, res)).catch(() => {});
  }
}

async function dallaRetePoiCache(req) {
  try {
    const res = await fetch(req);
    salva(req, res.clone());
    return res;
  } catch (err) {
    const inCache = await caches.match(req, { ignoreSearch: true });
    if (inCache) return inCache;
    // senza rete e senza copia: per una navigazione si apre comunque l'app
    if (req.mode === 'navigate') {
      const guscio = await caches.match('./index.html') || await caches.match('./');
      if (guscio) return guscio;
    }
    throw err;
  }
}

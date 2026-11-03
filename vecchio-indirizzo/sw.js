/* ============================================================
   Il service worker del vecchio indirizzo, che si toglie di mezzo.

   Sui telefoni dove l'app era installata da tavolo.etereagdr.com c'è
   ancora il service worker di allora, con la sua copia dell'app per
   quando manca la rete. Il browser, controllando gli aggiornamenti,
   trova questo al suo posto: svuota la cache e si cancella. Da lì in
   poi tavolo.etereagdr.com è solo la pagina che rimanda al tavolo
   nuovo, anche senza rete.
   ============================================================ */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(chiavi.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister()),
  );
});
